'use strict';
// Un día entero y lo que se apunta en él: lo personal, lo común de cada grupo y lo del calendario del móvil. Usa lo de app.js y juntos-ui.js.
/** Dentro de Fuda lo personal son las notas del día; fuera, se queda en este navegador. */
const PROPIO = !A || !!A.cosa, delMes = d => d.slice(0, 7);
const comunes = () => grupos.filter(g => !g.fuera && J.meta(g).c !== 'vehiculo');
/** De dónde sale cada cosa, con su nombre y su color. */
const ORIGEN = { yo: ['Personal', '#d9d9de'], movil: ['Calendario del móvil', '#8f8f98'] };
const nombreDe = s => ORIGEN[s]?.[0] || J.nombre(grupos.find(g => g.id === s) || {});
const colorOrigen = s => S.vista.c['de:' + s] || ORIGEN[s]?.[1] || ['#f08a24', '#80d4d9', '#f59ac0'][Math.max(0, comunes().findIndex(g => g.id === s)) % 3];
const origenes = () => [PROPIO && 'yo', ...comunes().map(g => g.id), A && (S.vista.n.movil || Object.values(delMovil).some(l => l.some(e => e.de))) && 'movil'].filter(Boolean);

/** Todo lo apuntado ese día. El índice se rehace cuando algo cambia. */
function apuntadoDe(k) {
  if (!indice) {
    indice = {}; const pon = (c, src, clave, mas) => { (indice[c.d] ||= []).push({ ...c, src, clave, ...mas }); };
    for (const g of grupos) if (!g.fuera) for (const [id, c] of Object.entries(g.cosas)) if ((c.o?.t === 'tarea' || c.o?.t === 'evento') && c.o.d) pon(c.o, g.id, g.id + ':' + id, { g: J.nombre(g), grupo: g, id });
    for (const l of Object.values(delMovil)) for (const e of l) e.de ? pon(e, 'movil', e.de) : pon(e, 'yo', 'yo:' + (e.id || e.x));
    if (!A) for (const e of S.propias || []) pon(e, 'yo', 'yo:' + e.id);
    for (const l of Object.values(indice)) l.sort((a, b) => !!a.ok - !!b.ok || (a.h || '~').localeCompare(b.h || '~'));
  }
  return indice[k] || [];
}
/** Lo que se ve en el calendario, con los filtros y sin lo ocultado. */
const eventosDe = k => { const V = S.vista; return apuntadoDe(k).filter(c => !V.o[c.clave] && !V.n[c.src] && (c.t === 'evento' ? V.e : V.t && (V.h || !c.ok))); };

/** Las tareas y eventos de este móvil para un mes. Los manda la app cuando los tiene. */
function pedir(mes, otra) { if (A?.eventos && (otra || !pedidos.has(mes))) { pedidos.add(mes); A.eventos(mes); } }
window.eventosDelMovil = (mes, l) => { const nuevo = !delMovil[mes]; delMovil[mes] ||= []; if (nuevo && !l.length) return; if (JSON.stringify(delMovil[mes]) === JSON.stringify(l)) return; delMovil[mes] = l; indice = null; rehacerMes(mes); verOtraVez(); };

/** Guarda o quita algo personal. [c].id dice cuál, si ya estaba. */
function personal(op, c, viejo) {
  if (A) { if (!A.cosa(JSON.stringify({ op, id: c.id || '', t: c.t, x: c.x, d: c.d, h: c.h || '', ok: !!c.ok, ...(op === 'pon' && c.q !== undefined && { q: c.q }) }))) { avisar('No se ha podido guardar en la nota.'); return false; } for (const m of new Set([c.d, viejo?.d || c.d].map(delMes))) pedir(m, true); return true; }
  const l = S.propias ||= [], i = l.findIndex(e => e.id === c.id); if (op === 'quita') { if (i >= 0) l.splice(i, 1); } else { const { t, x, d, h, n, ok, q } = c, e = { id: c.id || G.azar(9), t, x, d, h, n, ok: !!ok, ...(q && { q }) }; if (i >= 0) l[i] = e; else l.push(e); }
  guardar(); pintar(); return true;
}
const marcarCosa = c => c.src === 'yo' ? personal('marca', { ...c, ok: !c.ok }) : cambia(c.grupo, () => G.poner(c.grupo, c.id, { ...c.grupo.cosas[c.id].o, ok: !c.ok }));
function ocultar(c) {
  const V = S.vista, ya = V.o[c.clave]; if (ya) delete V.o[c.clave]; else V.o[c.clave] = 1; guardarVista(); pintar();
  avisar(ya ? 'Se vuelve a ver en el calendario.' : (c.src === 'movil' ? 'Oculto en el calendario, también los días en que se repite.' : 'Oculto en el calendario, solo para ti.') + ' Con el mismo botón vuelve.');
}
const OJO = 'M2.1 12.3a1 1 0 0 1 0-.7 10.75 10.75 0 0 1 19.8 0 1 1 0 0 1 0 .7 10.75 10.75 0 0 1-19.8 0M12 9a3 3 0 1 0 0 6 3 3 0 0 0 0-6', TACHADO = OJO + 'M3 3l18 18';

// ---- La hoja de un día ----
let dia = null;
function verDia(k) {
  sel = k; marcarSel(); const caja = h('div', { class: 'jornada' }), pie = h('div', { class: 'pie' });
  const car = deslizar(caja, { vecino: d => dia ? carta(N.mas(dia.k, d)) : h('div'), pasa: d => { dia.k = sel = N.mas(dia.k, d); const f = N.fecha(sel); if (f.getMonth() !== ym[1] || f.getFullYear() !== ym[0]) { ym = [f.getFullYear(), f.getMonth()]; pintar(); } else marcarSel(); pie.replaceChildren(...botonesDia(sel)); $('#hoja').scrollTop = 0; } });
  hoja(caja, pie); dia = { k, car, pie }; car.poner(carta(k)); pie.replaceChildren(...botonesDia(k));
}
/** Si el día está abierto y algo ha cambiado, se pone al día sin cerrarlo. */
function verOtraVez() { if (dia && $('#hoja').open && !enMano) { dia.car.poner(carta(dia.k)); dia.pie.replaceChildren(...botonesDia(dia.k)); } }
const botonesDia = k => [h('div', { class: 'fila' }, [['evento', 'Añadir evento'], ['tarea', 'Añadir tarea']].map(([t, s]) => boton(s, () => fichaCosa({ d: k, t }), 'btn pri ancho'))),
  h('div', { class: 'fila', css: 'margin-top:8px' }, boton('Cambiar turno', () => fichaDia(k, true)), k >= hoy() && AVISA && boton('Avisos', () => fichaAvisosDia(k)), boton('Cerrar', cerrar))];
function carta(k) {
  const V = S.vista, p = mio(), fi = V.f && { ...N.festivos(Number(k.slice(0, 4))), ...V.x }[k], v = visibles(), l = v.length > 0 && N.libres([p, ...v.map(o => S.gente[o])], k), hm = x => Math.floor(x / 60) + ':' + String(x % 60).padStart(2, '0');
  const suyo = (o, t) => { const q = S.gente[o], c = q.dias[k]; return h('div', { class: 'it' }, c ? letra(c, q.tipos[c]) : h('span', { class: 'let', css: 'background:' + (N.sabe(q, k) ? LIBRE : 'none') }), h('div', {}, t, h('small', {}, diTurno(q, k) || 'Sin turnos puestos'))); };
  const nota = p.notas?.[k];
  const cosas = apuntadoDe(k), parte = s => { const de = cosas.filter(c => c.src === s); return de.length > 0 && [h('h2', { class: 'origen', css: '--c:' + colorOrigen(s) }, nombreDe(s), h('small', {}, s === 'yo' ? 'Solo lo ves tú' : s === 'movil' ? 'Solo lo ves tú, se cambia en tu app de calendario' : 'Lo ve todo el grupo')), h('div', { class: 'panel' }, de.map(fila))]; };
  const fila = c => { const no = V.o[c.clave], texto = [c.x, h('small', {}, [c.t === 'evento' ? 'Evento' : 'Tarea', c.h ? 'a las ' + c.h : c.t === 'evento' && 'todo el día', c.src === 'movil' && c.g, c.n, AVISA && resumenAviso(c)].filter(Boolean).join(', '))], cls = 'txt' + (c.ok ? ' ya' : '');
    return h('div', { class: 'it' + (no ? ' no' : '') }, c.t === 'tarea' ? h('button', { class: 'ck', role: 'checkbox', 'aria-checked': String(!!c.ok), 'aria-label': c.x, onclick: () => marcarCosa(c) }, c.ok ? '✓' : '') : h('span', { class: 'cuando', css: '--c:' + colorOrigen(c.src), 'aria-hidden': 'true' }),
      c.src === 'movil' && !A?.ponerAviso ? h('div', { class: cls }, texto) : h('button', { class: cls, onclick: () => c.src === 'movil' ? fichaAvisoMovil(c) : fichaCosa(c) }, texto), h('button', { class: 'red', 'aria-pressed': String(!!no), 'aria-label': (no ? 'Volver a mostrar ' : 'Ocultar ') + c.x, onclick: () => ocultar(c) }, trazos(no ? TACHADO : OJO))); };
  const flecha = (d, t) => h('button', { class: 'red', 'aria-label': t, onclick: () => dia.car.ir(d) }, d < 0 ? '‹' : '›'), [sem, ...resto] = largo(k).split(' ');
  return h('div', { class: 'carta' }, h('div', { class: 'cab' }, flecha(-1, 'Día anterior'), h('h2', {}, sem[0].toUpperCase() + sem.slice(1), h('small', {}, [resto.join(' '), k === hoy() && 'hoy', fi && 'festivo: ' + fi].filter(Boolean).join(', '))), flecha(1, 'Día siguiente')),
    h('div', { class: 'panel' }, suyo(S.yo, 'Yo'), v.map(o => suyo(o, o)), l && h('div', { class: 'it' }, h('span', { class: 'let libre', 'aria-hidden': 'true' }, '✓'), h('div', {}, v.length === 1 ? 'Libres los dos' : 'Libres todos', h('small', {}, l.length ? l.map(([a, b]) => `De ${hm(a)} a ${hm(b)}`).join('. ') : 'Ningún rato entre las 7:00 y medianoche'))),
      h('div', { class: 'it' }, h('span', { class: 'let', css: 'background:none;color:var(--t2)', 'aria-hidden': 'true' }, trazos(DIBUJOS.nota)), h('button', { class: 'txt' + (nota ? '' : ' gris'), onclick: () => fichaNota(k) }, nota ? [h('span', { class: 'parrafo' }, nota), h('small', {}, 'Nota del día, solo la ves tú')] : 'Añadir una nota del día'))),
    ...['yo', ...comunes().map(g => g.id), 'movil'].flatMap(s => parte(s) || []), !cosas.length && h('p', { class: 'nota', css: 'margin:14px 6px 0' }, 'Nada apuntado. Desliza para ver el día siguiente.'));
}

// ---- Añadir y cambiar ----
/** Un evento o una tarea. Al añadir se elige si es personal o de un grupo; por defecto, personal, para no compartir nada sin querer. */
function fichaCosa(c) {
  const nueva = !c.x; let t = c.t || 'evento', s = c.src || (PROPIO ? 'yo' : comunes()[0]?.id); const sitios = [PROPIO && 'yo', ...comunes().map(g => g.id)].filter(Boolean);
  const [l1, x] = campo('Qué', { value: c.x || '', maxlength: 120 }), [l2, d] = campo('Día', { type: 'date', value: c.d || hoy(), onchange: () => av?.pinta() }), [l3, hh] = campo('Hora (si tiene)', { type: 'time', value: c.h || '', onchange: () => av?.pinta() }), [l4, n] = campo('Nota', { value: c.n || '', maxlength: 300 }), arriba = h('div');
  const serie = () => { if (!hh.value) return A ? '' : null; if (!A) return null; const m = comoAvisa().antes || 0; return 'Notificación ' + (m ? ANTES.find(v => v[0] === m)?.[1] || m + ' min antes' : 'a su hora'); };
  const av = AVISA ? editorAvisos({ l: nueva ? null : N.avisosLeer(avisoDe(c)), cuando: () => ({ d: d.value, h: hh.value }), serie }) : null;
  const pinta = () => { const chip = (on, txt, f, css) => h('button', { class: 'chip' + (on ? ' on' : ''), 'aria-pressed': String(on), onclick: () => { f(); pinta(); } }, css && h('u', { class: 'pt', css }), txt);
    arriba.replaceChildren(h('div', { class: 'fila', role: 'group', 'aria-label': 'Tipo' }, chip(t === 'evento', 'Evento', () => { t = 'evento'; }), chip(t === 'tarea', 'Tarea', () => { t = 'tarea'; })),
      ...(nueva && sitios.length > 1 ? [h('div', { class: 'fila', role: 'group', 'aria-label': 'Quién lo ve', css: 'margin-top:10px' }, sitios.map(q => chip(s === q, nombreDe(q), () => { s = q; }, '--c:' + colorOrigen(q))))] : []),
      h('p', { class: 'nota' }, s === 'yo' ? A ? 'Solo lo ves tú. Se guarda en tu nota del día.' : 'Solo lo ves tú. Se queda en este aparato.' + (av ? '' : ' En este navegador no avisa.') : `Lo ve todo el grupo ${nombreDe(s)}.` + (av ? ' El aviso es solo tuyo.' : ''))); l4.hidden = s === 'yo' && !!A; }; pinta();
  const guarda = otra => { const texto = x.value.replace(/\s+/g, ' ').trim(); if (!texto) return x.focus(); if (!N.esDia(d.value)) { avisar('Pon también el día.'); return d.focus(); }
    const v = av?.leer(); if (av && v === undefined) return; const q = av ? hh.value ? A ? N.avisosTexto(v) : v?.length ? N.avisosTexto(v) : '' : v?.length ? N.avisosTexto(v) : '' : undefined;
    const o = { t, x: texto, d: d.value, h: hh.value, n: n.value.trim(), ok: t === 'tarea' && !!c.ok };
    if (s === 'yo') { if (!personal('pon', { ...o, id: c.id, q }, c)) return; } else { const g = c.grupo || grupos.find(q => q.id === s); if (!g) return avisar('Ese grupo ya no está.'); const id = c.id || 'c' + G.azar(9), k = g.id + ':' + id; if (av && q !== avisoDe({ clave: k })) { if (!A) { S.avisos = { ...S.avisos, [k]: q }; if (!q) delete S.avisos[k]; guardar(); } else if (!A.ponerAviso(k, q)) return avisar('No se ha podido guardar el aviso.'); } cambia(g, () => G.poner(g, id, { ...(c.id && g.cosas[c.id]?.o), ...o })); }
    if (otra) { fichaCosa({ d: d.value, t, src: s }); avisar('Guardado. Apunta el siguiente.'); } else if (EN_IPHONE && q && !o.ok) { sel = d.value; fichaAlarmas(); avisar('Guardada. Mándala ahora al Reloj.'); } else verDia(d.value); };
  const vuelve = () => c.d ? verDia(c.d) : cerrar();
  hoja(h('h2', {}, nueva ? 'Añadir' : t === 'evento' ? 'Cambiar evento' : 'Cambiar tarea'), arriba, l1, l2, l3, l4, av?.caja, pie(!nueva && boton('Borrar', () => { if (c.src === 'yo') personal('quita', c); else cambia(c.grupo, () => G.poner(c.grupo, c.id, null)); verDia(c.d); }, 'btn'), boton('Cancelar', vuelve), boton('Guardar', () => guarda(false), 'btn pri ancho')), nueva && h('div', { class: 'fila', css: 'margin-top:8px' }, boton('Guardar y añadir otro', () => guarda(true))));
}

// ---- Filtros rápidos, encima del calendario ----
function filtros() {
  const V = S.vista, l = [['turnos', 'Turnos', S.color], ...origenes().map(s => [s, s === 'movil' ? 'Móvil' : nombreDe(s), colorOrigen(s)])]; if (l.length < 2) return null;
  return h('div', { class: 'filtros', role: 'group', 'aria-label': 'Filtros' }, l.map(([s, t, c]) => h('button', { 'aria-pressed': String(!V.n[s]), css: '--c:' + c, onclick: () => { if (V.n[s]) delete V.n[s]; else V.n[s] = 1; guardarVista(); pintar(); } }, h('u'), t)));
}
