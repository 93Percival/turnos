'use strict';
// Informes: horas por turno y clases de día en una semana, un mes, un año o entre dos fechas. Usa lo de app.js y semana.js.
const inf = { p: 'mes', d: '', q: '', de: '', a: '' };
function rangoInforme() {
  const d = inf.d ||= hoy(), a = d.slice(0, 4), f = N.fecha(d); if (inf.p === 'semana') { const l = lunes(d); return [l, N.mas(l, 6), `${breve(l)} a ${breve(N.mas(l, 6))}`]; }
  if (inf.p === 'mes') return [a + d.slice(4, 7) + '-01', N.iso(new Date(f.getFullYear(), f.getMonth() + 1, 0, 12)), `${MESES[f.getMonth()]} ${a}`]; if (inf.p === 'anio') return [a + '-01-01', a + '-12-31', a];
  inf.a ||= hoy(); inf.de ||= inf.a.slice(0, 4) + '-01-01'; return [inf.de, inf.a, `${breve(inf.de)} ${inf.de.slice(0, 4)} a ${breve(inf.a)} ${inf.a.slice(0, 4)}`];
}
const pasaInforme = n => { const f = N.fecha(inf.d); inf.d = inf.p === 'semana' ? N.mas(inf.d, 7 * n) : N.iso(inf.p === 'mes' ? new Date(f.getFullYear(), f.getMonth() + n, 1, 12) : new Date(f.getFullYear() + n, 0, 1, 12)); pintar(); };

function vistaInformes() {
  const ven = visibles(); if (inf.q && !ven.includes(inf.q)) inf.q = ''; const quien = inf.q || S.yo, p = S.gente[quien], [de, a, titulo] = rangoInforme(), H = hoy();
  const fies = {}; for (let y = Number(de.slice(0, 4)); y <= Number(a.slice(0, 4)) && y < Number(de.slice(0, 4)) + 5; y++) Object.assign(fies, N.festivos(y)); Object.assign(fies, S.vista.x);
  const resto = [S.yo, ...ven].filter(n => n !== quien).map(n => S.gente[n]), r = N.informe(p, de, a, fies, resto), tipos = Object.entries(r.tipos).sort((x, y) => y[1].m - x[1].m || y[1].n - x[1].n), tope = Math.max(1, ...tipos.map(([, t]) => t.m));
  const chip = (on, t, f) => h('button', { class: 'chip' + (on ? ' on' : ''), 'aria-pressed': String(on), onclick: f }, t), pone = o => () => { Object.assign(inf, o); pintar(); };
  const guardados = S.vista.i || [], igual = g => g.p === inf.p && (g.q || '') === inf.q && (g.p !== 'fechas' || g.de === inf.de && g.a === inf.a), este = guardados.find(igual), dato = (n, t) => h('div', { class: 'it' }, h('div', {}, t), h('b', {}, n)), hasta_ = H >= de && H < a && N.informe(p, de, H).m, sabido = Object.keys(p.dias).sort();
  const [l1, i1] = campo('Desde', { type: 'date', value: inf.de, onchange: () => { if (N.esDia(i1.value)) pone({ de: i1.value, a: inf.a < i1.value ? i1.value : inf.a })(); } }), [l2, i2] = campo('Hasta', { type: 'date', value: inf.a, onchange: () => { if (N.esDia(i2.value)) pone({ a: i2.value, de: inf.de > i2.value ? i2.value : inf.de })(); } });
  return [h('div', { class: 'cab' }, h('h1', {}, 'Informes'), h('button', { class: 'red', 'aria-label': 'Ajustes', onclick: ajustes }, '⚙')), pestanas(), h('section', { class: 'todo' },
    guardados.length > 0 && h('div', { class: 'filtros', role: 'group', 'aria-label': 'Mis informes' }, guardados.map(g => h('button', { class: 'suyo' + (g === este ? ' es' : ''), onclick: pone({ p: g.p, q: g.q || '', d: H, ...(g.p === 'fechas' && { de: g.de, a: g.a }) }) }, g.n))),
    h('div', { class: 'fila cuatro', role: 'group', 'aria-label': 'Periodo' }, [['semana', 'Semana'], ['mes', 'Mes'], ['anio', 'Año'], ['fechas', 'Fechas']].map(([k, t]) => chip(inf.p === k, t, pone({ p: k })))),
    ven.length > 0 && h('div', { class: 'fila', role: 'group', 'aria-label': 'De quién', css: 'margin-top:10px' }, [['', 'Yo'], ...ven.map(n => [n, n])].map(([k, t]) => chip(inf.q === k, t, pone({ q: k })))),
    inf.p === 'fechas' ? h('div', { class: 'horas' }, l1, l2) : h('div', { class: 'mes', css: 'margin:14px 0 0' }, h('button', { class: 'red', 'aria-label': 'Anterior', onclick: () => pasaInforme(-1) }, '‹'), h('b', { 'aria-live': 'polite' }, titulo), h('button', { class: 'red', 'aria-label': 'Siguiente', onclick: () => pasaInforme(1) }, '›')),
    h('h2', {}, 'Horas por turno'), h('div', { class: 'panel' }, tipos.length ? [h('div', { class: 'barras' }, tipos.map(([c, t]) => h('div', { class: 'ba' }, redondo(c, p.tipos[c]), h('div', {}, h('div', { class: 'ti' }, h('span', {}, p.tipos[c]?.n || c, h('small', {}, t.n === 1 ? ' 1 turno' : ` ${t.n} turnos`)), h('b', {}, t.m ? dura(t.m) : '–')), h('div', { class: 'ra', 'aria-hidden': 'true' }, h('u', { css: `width:${Math.round(t.m / tope * 100)}%;background:${deTipo(c, p.tipos[c])}` })))))),
      h('div', { class: 'total' }, h('span', {}, 'Total'), h('strong', {}, dura(r.m))), hasta_ !== false && h('p', { class: 'nota' }, `Hasta hoy, ${dura(hasta_)}.`), r.sin > 0 && h('p', { class: 'nota' }, r.sin === 1 ? 'Hay 1 turno sin horas: no se cuenta.' : `Hay ${r.sin} turnos sin horas: no se cuentan.`)] : h('p', { class: 'nota', css: 'margin:4px' }, 'No hay turnos puestos en estos días.')),
    tipos.length > 0 && [h('h2', {}, 'Días'), h('div', { class: 'panel' }, dato(r.trabaja, 'Trabajados'), dato(r.libres, 'Libres'), resto.length > 0 && dato(r.juntos, resto.length === 1 ? 'Libres los dos' : 'Libres todos'), dato(r.festivos, 'Festivos trabajados'), dato(r.finde, 'De fin de semana trabajados'), dato(r.noches, 'Noches')), (sabido[0] > de || sabido[sabido.length - 1] < a) && h('p', { class: 'nota', css: 'margin:10px 6px 0' }, `Solo cuenta del ${corto(sabido[0])} al ${corto(sabido[sabido.length - 1])}, que es lo que hay puesto.`)],
    h('div', { class: 'fila', css: 'margin-top:14px' }, este ? boton('Quitar este informe', () => { S.vista.i = guardados.filter(g => g !== este); guardarVista(); pintar(); }) : guardados.length < 10 && boton('Guardar este informe', () => fichaInforme(titulo)), quien === S.yo && boton('Restar mis descansos', descansos)))];
}
function fichaInforme(titulo) {
  const t = { semana: 'Semana', mes: 'Mes', anio: 'Año', fechas: titulo }[inf.p], [l, i] = campo('Nombre', { maxlength: 30, value: t + (inf.q ? ' de ' + inf.q : '') });
  hoja(h('h2', {}, 'Guardar este informe'), h('p', { class: 'nota' }, inf.p === 'fechas' ? 'Queda arriba, con estas mismas fechas.' : 'Queda arriba y se abre siempre por el día de hoy.'), l, pie(boton('Cancelar', cerrar), boton('Guardar', () => { S.vista.i = [...(S.vista.i || []), { n: i.value.trim() || t, p: inf.p, ...(inf.q && { q: inf.q }), ...(inf.p === 'fechas' && { de: inf.de, a: inf.a }) }]; guardarVista(); cerrar(); pintar(); }, 'btn pri ancho')));
}
