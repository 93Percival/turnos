'use strict';
// Plantillas: los tipos de turno y las rotaciones con nombre. Usa lo de app.js e iconos.js.
let plantilla = 'turnos';
const irPlantillas = q => { plantilla = q; vista = 'plantillas'; edita = false; pintar(); scrollTo(0, 0); };
const HECHAS = [['Vacaciones', 'palmera', '#80d4d9'], ['Curso', 'birrete', '#c58af0'], ['Médico', 'medico', '#f59ac0'], ['Guardia', 'telefono', '#f08a24']];

function vistaPlantillas() {
  const yo = mio(), tipos = Object.entries(yo.tipos);
  const chips = h('div', { class: 'fila ver', role: 'group', 'aria-label': 'Qué plantillas' }, [['turnos', 'Turnos'], ['rotas', 'Rotaciones']].map(([k, t]) => h('button', { class: 'chip ancho' + (plantilla === k ? ' on' : ''), 'aria-pressed': String(plantilla === k), onclick: () => { plantilla = k; pintar(); } }, t)));
  return [h('div', { class: 'cab' }, h('h1', {}, 'Plantillas'), h('button', { class: 'red', 'aria-label': 'Ajustes', onclick: ajustes }, '⚙')), pestanas(), h('section', { class: 'todo' }, chips, plantilla === 'turnos'
    ? [h('div', { class: 'panel' }, tipos.map(([c, t]) => h('button', { class: 'it', onclick: () => fichaTipo(c) }, redondo(c, t), h('div', {}, t.n, h('small', {}, [t.h || 'Sin horas', t.b && `${t.b} min de descanso`].filter(Boolean).join(', '))), h('span', { class: 'gris', 'aria-hidden': 'true' }, '›')))),
      tipos.length < 12 ? h('button', { class: 'btn pri', css: 'width:100%;margin-top:12px', onclick: () => fichaTipo() }, 'Añadir turno') : h('p', { class: 'nota' }, 'Hay 12 turnos, que es el máximo.')]
    : [yo.rotas.length ? yo.rotas.map((r, i) => h('div', { class: 'panel rota' }, h('b', {}, r.n), h('small', { class: 'nota' }, cuentaRota(yo, r.s)), tira(yo, r.s), h('div', { class: 'fila', css: 'margin-top:12px' }, boton('Editar', () => fichaRota(i)), boton('Ver y aplicar', () => aplicarRota(r), 'btn pri ancho'))))
      : h('div', { class: 'panel' }, h('div', {}, 'Guarda aquí los días que se te repiten y ponlos de golpe en el calendario.'), h('p', { class: 'nota' }, 'Puedes copiarlos de los turnos que ya tienes puestos.')),
      yo.rotas.length < 12 && h('button', { class: 'btn' + (yo.rotas.length ? '' : ' pri'), css: 'width:100%;margin-top:12px', onclick: () => fichaRota() }, 'Añadir rotación')])];
}
/** Un turno en un círculo, con su número debajo si lo lleva. */
const redondo = (c, t, n) => { const e = c ? letra(c, t) : h('span', { class: 'let nadie', 'aria-hidden': 'true' }, '–'); e.classList.add('red-o'); return n ? h('span', { class: 'num' }, e, h('small', {}, n)) : e; };
const tira = (p, s) => h('div', { class: 'tira', role: 'img', 'aria-label': [...s].map(c => p.tipos[c]?.n || 'Libre').join(', ') }, [...s].map((c, i) => redondo(c === '.' ? '' : c, p.tipos[c], i + 1)));
function cuentaRota(p, s) { const n = {}; for (const c of s) n[c] = (n[c] || 0) + 1; return [`${s.length} días`, ...Object.keys(p.tipos).filter(c => n[c]).map(c => `${p.tipos[c].n} ${n[c]}`), n['.'] && `Libre ${n['.']}`].filter(Boolean).join(', '); }

// ---- Un tipo de turno ----
function fichaTipo(c) {
  const yo = mio(), t = yo.tipos[c] || { n: '', h: '' }, v = N.horas(t.h), H = v ? [hhmm(v, 0), hhmm(v, 2)] : ['', '']; let color = t.c || '', icono = t.i || '', tocado = false;
  const [l1, n] = campo('Nombre', { value: t.n, maxlength: 20, oninput: () => pinta() }), [l2, a] = campo('Entra', { type: 'time', value: H[0], onchange: () => { tocado = true; } }), [l3, b] = campo('Sale', { type: 'time', value: H[1], onchange: () => { tocado = true; } }), [l4, d] = campo('Descanso que no cuenta, en minutos', { type: 'number', min: 0, max: 600, inputmode: 'numeric', value: t.b || 0 });
  const libre = c || [...'EXOZYWVUKJHGFDBACILMNPQRST'].find(x => !yo.tipos[x]), muestra = h('div', { class: 'muestra' }), colores = h('div', { class: 'fila', role: 'group', 'aria-label': 'Color' }), iconos = h('div', { class: 'iconos', role: 'group', 'aria-label': 'Icono' });
  const nuevo = () => ({ n: n.value.replace(/[,\s]+/g, ' ').trim(), c: color, i: icono });
  const pinta = () => { muestra.replaceChildren(redondo(libre, nuevo())); const z = deTipo(libre, { c: color });
    colores.replaceChildren(...[['Automático', ''], ...TCOL].map(([q, x]) => h('button', { class: 'col', css: '--c:' + (x || 'transparent'), 'aria-label': q, 'aria-pressed': String(color === x), onclick: () => { color = x; pinta(); } }, x ? '' : 'A')));
    iconos.replaceChildren(...[['', 'Automático'], ...Object.entries(ICONOS).map(([k, [q]]) => [k, q])].map(([k, q]) => h('button', { 'aria-label': q, 'aria-pressed': String(icono === k), css: icono === k ? `background:${z};color:${tinta(z)}` : '', onclick: () => { icono = k; pinta(); } }, k ? trazos(ICONOS[k][1]) : 'A'))); }; pinta();
  const usos = c ? Object.values(yo.dias).filter(x => x === c).length + Object.values(yo.dos).filter(x => x.c === c).length : 0;
  hoja(h('h2', {}, c ? 'Cambiar ' + t.n : 'Añadir turno'), !c && h('div', { class: 'fila', css: 'margin-bottom:10px' }, HECHAS.filter(([q]) => !Object.values(yo.tipos).some(x => x.n === q)).map(([q, i, x]) => h('button', { class: 'chip', onclick: () => { n.value = q; icono = i; color = x; pinta(); } }, q))),
    h('div', { class: 'cabt' }, muestra, l1), h('div', { class: 'horas' }, l2, l3), h('p', { class: 'nota' }, c && usos ? 'Las horas cambian en todos los días con este turno, menos en los que tengan las suyas.' : 'Sin horas, el día sale con su nombre, como en unas vacaciones.'), l4, h('h2', {}, 'Color'), colores, h('h2', {}, 'Icono'), iconos,
    c && (A?.alarmas || EN_IPHONE) && h('button', { class: 'btn', css: 'width:100%;margin-top:16px', onclick: () => { if (A) { cerrar(); A.alarmas(); } else fichaAlarmas(); } }, 'Alarmas de cada turno'),
    pie(c && Object.keys(yo.tipos).length > 1 && boton('Borrar', () => borra(), 'btn'), boton('Cancelar', cerrar), boton('Guardar', () => {
      const q = nuevo(); if (!q.n) return n.focus(); if (!a.value !== !b.value) return avisar('Pon la hora de entrada y la de salida, o ninguna.'); if (a.value && a.value === b.value) return avisar('La entrada y la salida son la misma hora.');
      const m = Math.round(Number(d.value)); if (!(m >= 0 && m <= 600)) return avisar('El descanso va de 0 a 600 minutos.');
      yo.tipos[libre] = { n: q.n, h: tocado ? a.value ? [a, b].map(i => i.value.replace(/^0/, '')).join(' a ') : '' : t.h, ...(color && { c: color }), ...(icono && { i: icono }), ...(m && { b: m }) }; guardar(S.yo); cerrar(); pintar();
    }, 'btn pri ancho')));
  function borra() {
    hoja(h('h2', {}, `¿Borrar ${t.n}?`), h('p', { class: 'nota' }, usos ? `Está puesto en ${usos === 1 ? 'un día, que se queda libre' : usos + ' días, que se quedan libres'}.` : 'No está puesto en ningún día.'), pie(boton('Cancelar', () => fichaTipo(c)), boton('Borrar', () => {
      delete yo.tipos[c]; for (const k in yo.dos) if (yo.dos[k].c === c) delete yo.dos[k]; for (const k in yo.dias) if (yo.dias[k] === c) { const s = N.segundo(yo, k); N.pon(yo, k, s?.c || '', s?.h, null); }
      for (const r of yo.rotas) r.s = r.s.split(c).join('.'); if (yo.puesta) yo.puesta.s = yo.puesta.s.split(c).join('.'); guardar(S.yo); cerrar(); pintar();
    }, 'btn pri ancho')));
  }
}

// ---- Una rotación ----
function fichaRota(i, s0, n0) {
  const yo = mio(), r = yo.rotas[i], dias = [...(s0 ?? r?.s ?? '')]; let en = null;
  const [l1, n] = campo('Nombre', { value: n0 ?? r?.n ?? '', maxlength: 30, placeholder: 'Mi rotación' }), lista = h('div', { class: 'tira' }), cuenta = h('p', { class: 'nota', 'aria-live': 'polite' });
  const pone = c => { if (en != null) { dias[en] = c; en = en + 1 < dias.length ? en + 1 : null; } else if (dias.length < 90) dias.push(c); else return avisar('El máximo son 90 días.'); pinta(); };
  const pinta = () => { lista.replaceChildren(...dias.map((c, k) => h('button', { class: k === en ? 'va' : '', 'aria-pressed': String(k === en), 'aria-label': `Día ${k + 1}: ${yo.tipos[c]?.n || 'Libre'}`, onclick: () => { en = en === k ? null : k; pinta(); } }, redondo(c === '.' ? '' : c, yo.tipos[c], k + 1))));
    cuenta.textContent = en != null ? `Elige qué toca el día ${en + 1}.` : dias.length ? cuentaRota(yo, dias.join('')) + '. Toca un día para cambiarlo.' : 'Toca los turnos en el orden en que te tocan.'; };
  const chips = h('div', { class: 'fila', role: 'group', 'aria-label': 'Turno para añadir' }, [...Object.entries(yo.tipos), ['.', { n: 'Libre' }]].map(([c, t]) => h('button', { class: 'chip', onclick: () => pone(c) }, c === '.' ? null : letra(c, t), t.n)));
  pinta();
  hoja(h('h2', {}, r ? 'Cambiar rotación' : 'Añadir rotación'), l1, lista, cuenta, chips,
    h('div', { class: 'fila', css: 'margin-top:10px' }, boton('Quitar día', () => { if (en != null) { dias.splice(en, 1); en = null; } else dias.pop(); pinta(); }), boton('Copiar de mis turnos', () => copiarRota(i, dias.join(''), n.value))),
    pie(r && boton('Borrar', () => { hoja(h('h2', {}, `¿Borrar ${r.n}?`), h('p', { class: 'nota' }, 'Los turnos que ya están en el calendario se quedan.'), pie(boton('Cancelar', () => fichaRota(i)), boton('Borrar', () => { yo.rotas.splice(i, 1); guardar(S.yo); cerrar(); pintar(); }, 'btn pri ancho'))); }, 'btn'), boton('Cancelar', cerrar), boton('Guardar', () => {
      if (dias.length < 2 || dias.every(c => c === '.')) return avisar('Pon al menos dos días, y que alguno tenga turno.');
      const q = { n: n.value.replace(/[:\s]+/g, ' ').trim() || 'Mi rotación', s: dias.join('') }; if (r) yo.rotas[i] = q; else yo.rotas.push(q); guardar(S.yo); cerrar(); pintar();
    }, 'btn pri ancho')));
}
function copiarRota(i, s, n) {
  const yo = mio(), k = Object.keys(yo.dias).sort(), [l1, d] = campo('Primer día', { type: 'date', value: yo.puesta?.de || k.find(x => x >= limites()[0]) || hoy(), onchange: () => pinta() }), [l2, m] = campo('Cuántos días dura', { type: 'number', min: 2, max: 90, inputmode: 'numeric', value: Math.max(2, s.length || 7), oninput: () => pinta() }), muestra = h('div');
  const lee = () => { const x = Math.round(Number(m.value)); return N.esDia(d.value) && x >= 2 && x <= 90 ? Array.from({ length: x }, (_, j) => yo.dias[N.mas(d.value, j)] || '.').join('') : ''; };
  const pinta = () => { const q = lee(); muestra.replaceChildren(...(q ? [tira(yo, q), h('p', { class: 'nota' }, cuentaRota(yo, q) + '.')] : [])); }; pinta();
  hoja(h('h2', {}, 'Copiar de mis turnos'), h('p', { class: 'nota' }, 'Los días sin turno cuentan como libres.'), h('div', { class: 'horas' }, l1, l2), muestra, pie(boton('Volver', () => fichaRota(i, s, n)), boton('Usar estos días', () => { const q = lee(); if (!q) return avisar('Revisa el día y cuántos son, de 2 a 90.'); fichaRota(i, q, n); }, 'btn pri ancho')));
}
/** Antes de cambiar nada se dice qué va a cambiar. */
function aplicarRota(r) {
  const yo = mio(), u = yo.puesta?.s === r.s ? yo.puesta : null, muestra = h('div', { 'aria-live': 'polite' }); let respeta = true;
  const [l1, d] = campo('Empieza', { type: 'date', value: u?.de || hoy(), onchange: () => pinta() }), [l2, a] = campo('Hasta', { type: 'date', value: u && u.a > hoy() ? u.a : hoy().slice(0, 4) + '-12-31' > N.mas(hoy(), 60) ? hoy().slice(0, 4) + '-12-31' : Number(hoy().slice(0, 4)) + 1 + '-12-31', onchange: () => pinta() });
  const mal = () => !N.esDia(d.value) || !N.esDia(a.value) ? 'Pon los dos días.' : a.value < d.value ? 'El último día es anterior al primero.' : N.entre(d.value, a.value) > 799 ? 'Como mucho, algo más de dos años de una vez.' : '';
  const pinta = () => { const m = mal(); if (m) return muestra.replaceChildren(h('p', { class: 'nota' }, m)); const { cambian, fijos } = N.verRota(yo, r.s, d.value, a.value, respeta), pisa = cambian.filter(([k]) => yo.dias[k]).length;
    muestra.replaceChildren(h('div', { class: 'panel', css: 'margin-top:12px' }, h('div', { class: 'it' }, h('div', {}, cambian.length ? `Cambian ${cambian.length} días` : 'No cambia ningún día', h('small', {}, pisa ? `${pisa} ya tenían otro turno y se sustituyen` : 'Ninguno tenía otro turno'))), h('div', { class: 'it' }, h('div', {}, 'Respetar los que toqué a mano', h('small', {}, fijos.length ? `${fijos.length} días se quedan como están` : yo.puesta ? 'Ahora no hay ninguno' : 'Se sabe a partir de la primera vez que apliques una rotación')), llave(respeta, 'Respetar los que toqué a mano', () => { respeta = !respeta; pinta(); }))),
      h('h2', {}, 'Los primeros días'), h('div', { class: 'tira' }, Array.from({ length: Math.min(14, N.entre(d.value, a.value) + 1) }, (_, j) => { const k = N.mas(d.value, j), c = N.tocaRota(r.s, d.value, k); return redondo(c, yo.tipos[c], Number(k.slice(8))); }))); }; pinta();
  hoja(h('h2', {}, 'Poner ' + r.n), h('p', { class: 'nota' }, 'El día en que empieza es el día 1 de la rotación.'), h('div', { class: 'horas' }, l1, l2), muestra, pie(boton('Cancelar', cerrar), boton('Aplicar', () => {
    const m = mal(); if (m) return avisar(m); const antes = N.escribir(yo), { cambian } = N.verRota(yo, r.s, d.value, a.value, respeta); for (const [k, c] of cambian) N.pon(yo, k, c, '', null); yo.puesta = { de: d.value, a: a.value, s: r.s };
    guardar(S.yo); const f = N.fecha(d.value > hoy() ? d.value : hoy()); ym = [f.getFullYear(), f.getMonth()]; sel = null; vista = 'turnos'; modo = visibles().length ? modo : 'yo'; pintar();
    hoja(h('h2', {}, 'Rotación puesta'), h('p', { class: 'nota' }, `${cambian.length === 1 ? 'Ha cambiado un día' : `Han cambiado ${cambian.length} días`}, hasta el ${corto(a.value)} de ${a.value.slice(0, 4)}.`), pie(boton('Deshacer', () => { S.gente[S.yo] = N.leer(antes, S.yo); guardar(S.yo); cerrar(); pintar(); avisar('Todo como estaba.'); }), boton('Hecho', cerrar, 'btn pri ancho')));
  }, 'btn pri ancho')));
}
