'use strict';
// El año entero, buscar, la nota de un día y la hoja para imprimir. Usa lo de app.js y dia.js.
let verLibres = false;
function vistaAnio() {
  const ven = visibles(), quien = ven.includes(modo) ? modo : S.yo, p = S.gente[quien], carril = h('div'), titulo = h('h1', {}, String(ym[0])), chip = (on, t, f) => h('button', { class: 'chip' + (on ? ' on' : ''), 'aria-pressed': String(on), onclick: f }, t);
  const car = deslizar(carril, { vecino: d => unAnio(ym[0] + d, p, ven), pasa: d => { ym = [ym[0] + d, ym[1]]; sel = null; titulo.textContent = ym[0]; }, libre: () => true }); car.poner(unAnio(ym[0], p, ven));
  return [h('div', { class: 'cab' }, titulo, h('button', { class: 'red', 'aria-label': 'Año anterior', onclick: () => car.ir(-1) }, '‹'), h('button', { class: 'red', 'aria-label': 'Año siguiente', onclick: () => car.ir(1) }, '›'), h('button', { class: 'red', 'aria-label': 'Buscar', onclick: () => fichaBuscar() }, trazos(DIBUJOS.buscar)), h('button', { class: 'red', 'aria-label': 'Guardar o imprimir', onclick: () => fichaPapel('anio') }, trazos(DIBUJOS.imprimir))), pestanas(),
    h('section', { class: 'todo' }, ven.length > 0 && h('div', { class: 'fila ver', role: 'group', 'aria-label': 'De quién' }, [['yo', 'Yo'], ...ven.map(o => [o, o])].map(([k, t]) => chip(!verLibres && (k === 'yo' ? quien === S.yo : quien === k), t, () => { modo = k; verLibres = false; pintar(); })), chip(verLibres, ven.length === 1 ? 'Libres los dos' : 'Libres todos', () => { verLibres = true; pintar(); })),
      carril, h('div', { class: 'ley' }, verLibres ? h('span', {}, h('u', { css: '--c:#ececee' }), 'Libráis a la vez') : [...Object.entries(p.tipos).map(([c, t]) => h('span', {}, h('u', { css: '--c:' + deTipo(c, t) }), t.n)), h('span', {}, h('u', { css: '--c:none;box-shadow:inset 0 0 0 1px var(--t2)' }), 'Libre')], h('span', {}, h('u', { css: '--c:none;border-bottom:2px solid var(--a);border-radius:0' }), 'Festivo')),
      h('p', { class: 'nota', css: 'margin:12px 6px 0' }, 'Toca un mes para abrirlo.'))];
}
/** Doce meses en pequeño. El color es el del turno; con dos turnos, medio y medio. */
function unAnio(a, p, ven) {
  const H = hoy(), fies = { ...N.festivos(a), ...S.vista.x }, k = Object.keys(p.dias).sort(), ini = k[0], fin = k[k.length - 1], todos = [S.yo, ...ven].map(n => S.gente[n]);
  return h('div', { class: 'anio' }, MESES.map((m, i) => {
    const n = new Date(a, i + 1, 0).getDate(), hueco = (new Date(a, i, 1, 12).getDay() + 6) % 7; let con = 0;
    const dias = Array.from({ length: n }, (_, j) => { const d = `${a}-${String(i + 1).padStart(2, '0')}-${String(j + 1).padStart(2, '0')}`, c = p.dias[d], s = c && N.segundo(p, d), z = c && deTipo(c, p.tipos[c]), y = s && deTipo(s.c, p.tipos[s.c]), l = verLibres && todos.every(q => N.sabe(q, d) && !q.dias[d]); if (verLibres ? l : c) con++;
      const f = verLibres ? l ? 'background:#ececee;color:#0c0c0e' : '' : z ? `background:${y ? `linear-gradient(135deg,${z} 50%,${y} 50%)` : z};color:${tinta(z)}` : ''; return h('i', { class: (d === H ? 'hoy ' : '') + (fies[d] ? 'fi ' : '') + (!z && !verLibres && d >= ini && d <= fin ? 'li' : ''), css: f }, j + 1); });
    dias[0].style.gridColumn = hueco + 1; const dice = verLibres ? con === 1 ? '1 día libre a la vez' : `${con} días libres a la vez` : con === 1 ? '1 día con turno' : `${con} días con turno`;
    return h('button', { class: 'mini', 'aria-label': `${m} de ${a}, ${dice}`, onclick: () => { ym = [a, i]; sel = null; vista = 'turnos'; pintar(); scrollTo(0, 0); } }, h('b', { class: a + '-' + String(i + 1).padStart(2, '0') === delMes(H) ? 'es' : '' }, m), h('span', { class: 'mm', 'aria-hidden': 'true' }, dias));
  }));
}

// ---- Buscar ----
const llano = s => String(s).normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
let halla = null;
/** Lo que hay en las notas de días que la página no ha pedido. Lo manda la app. */
window.encontrado = (q, l) => halla?.(q, l);
function fichaBuscar() {
  const caja = h('div', { 'aria-live': 'polite' }), i = h('input', { type: 'text', autocomplete: 'off', enterkeyhint: 'search', maxlength: 60, placeholder: 'Un evento, una tarea, un turno, un festivo…', 'aria-label': 'Buscar', oninput: () => { clearTimeout(t); t = setTimeout(busca, 180); } }); let t = 0, extra = [], pedido = '';
  const H = hoy(), ir = d => { const f = N.fecha(d); ym = [f.getFullYear(), f.getMonth()]; vista = 'turnos'; pintar(); verDia(d); };
  const busca = () => { const q = llano(i.value.trim()); if (q.length < 2) return caja.replaceChildren(h('p', { class: 'nota' }, 'Escribe al menos dos letras.')); if (A?.buscar && pedido !== q) { pedido = q; extra = []; A.buscar(q); }
    apuntadoDe(H); const va = s => s && llano(s).includes(q), r = [], ya = new Set();
    for (const e of [...Object.values(indice || {}).flat(), ...extra]) { const k = e.d + '|' + e.t + '|' + (e.h || '') + '|' + e.x; if ((va(e.x) || va(e.n)) && !ya.has(k)) { ya.add(k); r.push([e.d, e.x, [e.t === 'evento' ? 'Evento' : e.ok ? 'Tarea hecha' : 'Tarea', e.h && 'a las ' + e.h, e.src !== 'yo' && e.src && nombreDe(e.src)].filter(Boolean).join(', ')]); } }
    for (const [d, n] of Object.entries(mio().notas || {})) if (va(n)) r.push([d, n.length > 90 ? n.slice(0, 90) + '…' : n, 'Nota del día']);
    for (const a of [Number(H.slice(0, 4)), Number(H.slice(0, 4)) + 1]) for (const [d, n] of Object.entries({ ...N.festivos(a), ...S.vista.x })) if (d.startsWith(a) && d >= H && va(n)) r.push([d, n, 'Festivo']);
    for (const n of [S.yo, ...visibles()]) { const p = S.gente[n]; for (const [c, tt] of Object.entries(p.tipos)) if (va(tt.n)) for (const d of Object.keys(p.dias).filter(d => d >= H && (p.dias[d] === c || p.dos?.[d]?.c === c)).sort().slice(0, 4)) r.push([d, 'Turno de ' + tt.n.toLowerCase(), n === S.yo ? 'Mío' : 'De ' + n]); }
    const van = r.filter(x => x[0] >= H).sort((x, y) => x[0].localeCompare(y[0])), antes = r.filter(x => x[0] < H).sort((x, y) => y[0].localeCompare(x[0]));
    const fila = ([d, x, s]) => h('button', { class: 'it', onclick: () => ir(d) }, h('div', {}, x, h('small', {}, [d === H ? 'Hoy' : largo(d) + (d.slice(0, 4) === H.slice(0, 4) ? '' : ' de ' + d.slice(0, 4)), s].join('. ')))), trozo = (n, l) => l.length > 0 && [h('h2', {}, n), h('div', { class: 'panel' }, l.slice(0, 30).map(fila)), l.length > 30 && h('p', { class: 'nota' }, `Hay ${l.length - 30} más. Escribe algo más largo.`)];
    caja.replaceChildren(...(r.length ? [trozo('Desde hoy', van), trozo('Antes', antes)].flat().filter(Boolean) : [h('p', { class: 'nota' }, 'No hay nada con eso.')])); };
  halla = (q, l) => { if (q === pedido && caja.isConnected) { extra = l; busca(); } };
  hoja(h('h2', {}, 'Buscar'), i, caja, pie(boton('Cerrar', cerrar))); i.focus();
}

// ---- La nota de un día ----
function fichaNota(k) {
  const yo = mio(), t = h('textarea', { rows: 5, maxlength: 500, 'aria-label': 'Nota del ' + largo(k) }); t.value = yo.notas?.[k] || '';
  const guarda = s => { yo.notas ||= {}; if (s) yo.notas[k] = s; else delete yo.notas[k]; guardar(S.yo); pintar(); verDia(k); };
  hoja(h('h2', {}, 'Nota del ' + corto(k)), h('p', { class: 'nota' }, A ? 'Solo la ves tú. Se guarda en tu nota de turnos y no se comparte.' : 'Solo la ves tú. Se queda en este aparato y no se comparte.'), t, pie(yo.notas?.[k] && boton('Borrar', () => guarda(''), 'btn'), boton('Cancelar', () => verDia(k)), boton('Guardar', () => guarda(t.value.split('\n').map(x => x.replace(/\s+/g, ' ').trim()).filter(Boolean).join('\n')), 'btn pri ancho'))); t.focus();
}

// ---- La hoja para guardar en PDF o imprimir ----
function fichaPapel(q = 'mes') {
  let cosas = false, quienes = [S.yo]; const caja = h('div'), ven = visibles();
  const pinta = () => { const chip = (on, t, f) => h('button', { class: 'chip' + (on ? ' on' : ''), 'aria-pressed': String(on), onclick: () => { f(); pinta(); } }, t);
    caja.replaceChildren(...[h('div', { class: 'fila', role: 'group', 'aria-label': 'Qué' }, chip(q === 'mes', `${MESES[ym[1]]} ${ym[0]}`, () => { q = 'mes'; }), chip(q === 'anio', `${ym[0]} en una hoja`, () => { q = 'anio'; }), chip(q === 'meses', `${ym[0]} mes a mes`, () => { q = 'meses'; })),
      ven.length > 0 && h('div', { class: 'fila', role: 'group', 'aria-label': 'De quién', css: 'margin-top:10px' }, chip(quienes.length === 1 && quienes[0] === S.yo, 'Yo', () => { quienes = [S.yo]; }), ven.map(o => chip(quienes.length === 1 && quienes[0] === o, o, () => { quienes = [o]; })), chip(quienes.length > 1, ven.length === 1 ? 'Los dos' : 'Todos', () => { quienes = [S.yo, ...ven]; })),
      q !== 'anio' && h('div', { class: 'it', css: 'margin-top:8px' }, h('div', {}, 'Poner mis eventos, tareas y notas', h('small', {}, 'Quien reciba la hoja los verá')), llave(cosas, 'Poner mis eventos, tareas y notas', () => { cosas = !cosas; pinta(); }))].filter(Boolean)); }; pinta();
  hoja(h('h2', {}, 'Guardar o imprimir'), caja, h('p', { class: 'nota' }, A ? 'Se abre la ventana de imprimir del móvil. Elige «Guardar como PDF».' : IPHONE || EN_IPHONE ? 'Se abre la ventana de imprimir. Para guardarla, amplía la hoja con dos dedos y toca Compartir.' : 'Se abre la ventana de imprimir. Elige «Guardar como PDF».'), pie(boton('Cancelar', cerrar), boton('Continuar', async () => { if (cosas && A?.eventos) await traerMeses(q === 'mes' ? [ym[1]] : MESES.map((_, i) => i)); papel(q, quienes, cosas); cerrar(); const n = `Turnos ${q === 'mes' ? MESES[ym[1]].toLowerCase() + ' ' : ''}${ym[0]}`; if (A) return A.imprimir ? A.imprimir(n, q !== 'anio') : avisar('Hace falta actualizar Fuda.'); const t = document.title; document.title = n; setTimeout(() => { print(); document.title = t; }, 60); }, 'btn pri ancho')));
}
/** Los eventos de los meses que aún no se habían pedido a la app. Con mucho en el móvil tarda un poco; como mucho se esperan seis segundos. */
async function traerMeses(l) {
  const f = l.map(i => `${ym[0]}-${String(i + 1).padStart(2, '0')}`); for (const m of f) pedir(m); if (f.every(m => delMovil[m])) return; avisar('Buscando los eventos…');
  for (let i = 0; i < 60 && !f.every(m => delMovil[m]); i++) await new Promise(r => setTimeout(r, 100)); indice = null; if (!f.every(m => delMovil[m])) avisar('No han llegado todos los eventos. Revisa la hoja.');
}
function papel(q, quienes, cosas) {
  const [a, m0] = ym, ps = quienes.map(n => S.gente[n]), fies = { ...N.festivos(a), ...S.vista.x };
  const turno_ = (p, d) => { const c = p.dias[d], s = N.segundo(p, d); return c ? [[c, N.hora(p, d)], ...(s ? [[s.c, s.h]] : [])].map(([x, hh]) => h('u', { css: '--c:' + deTipo(x, p.tipos[x]) }, h('b', {}, (ps.length > 1 ? p.nombre + ': ' : '') + (p.tipos[x]?.n || x)), hh && h('small', {}, hh))) : N.sabe(p, d) ? h('u', { class: 'li' }, h('b', {}, (ps.length > 1 ? p.nombre + ': ' : '') + 'Libre')) : null; };
  const dia_ = i => (i + 7) % 7, mes = m => { const n = new Date(a, m + 1, 0).getDate(), hueco = dia_(new Date(a, m, 1, 12).getDay() - 1); return h('div', { class: 'pmes' + (hueco + n > 35 ? ' seis' : '') }, ['Lunes', 'Martes', 'Miércoles', 'Jueves', 'Viernes', 'Sábado', 'Domingo'].map(x => h('span', {}, x)), Array.from({ length: hueco }, () => h('div')), Array.from({ length: n }, (_, j) => { const d = N.iso(new Date(a, m, j + 1, 12)); return h('div', { class: 'pd' + (fies[d] ? ' fi' : '') }, h('i', {}, j + 1, fies[d] && h('small', {}, fies[d])), ps.map(p => turno_(p, d)).flat(), cosas && [...eventosDe(d).map(e => h('em', {}, (e.h ? e.h + ' ' : '') + e.x)), mio().notas?.[d] && h('em', {}, mio().notas[d])]); })); };
  const anio = () => ps.map(p => h('section', {}, ps.length > 1 && h('h3', {}, p.nombre), h('div', { class: 'panio' }, MESES.map((x, i) => { const n = new Date(a, i + 1, 0).getDate(), l = Array.from({ length: n }, (_, j) => { const d = N.iso(new Date(a, i, j + 1, 12)), c = p.dias[d], z = c && deTipo(c, p.tipos[c]); return h('i', { class: fies[d] ? 'fi' : '', css: z ? `background:${z};color:${tinta(z)}` : '' }, j + 1); }); l[0].style.gridColumn = dia_(new Date(a, i, 1, 12).getDay() - 1) + 1; return h('div', {}, h('b', {}, x), h('div', { class: 'mm' }, l)); })), h('p', { class: 'pley' }, Object.entries(p.tipos).map(([c, t]) => h('span', {}, h('u', { css: '--c:' + deTipo(c, t) }), t.n + (t.h ? ', ' + t.h : ''))))));
  const titulo = t => h('h1', {}, t, h('small', {}, quienes.join(' y ')));
  $('#papel').replaceChildren(h('style', {}, `@page{size:A4 ${q === 'anio' ? 'portrait' : 'landscape'};margin:9mm}`), 
    ...(q === 'anio' ? [titulo(String(a)), ...anio()] : (q === 'mes' ? [m0] : MESES.map((_, i) => i)).map(i => h('div', { class: 'hoja-mes' }, titulo(`${MESES[i]} ${a}`), mes(i)))));
}
