'use strict';
// Qué se ve en el calendario: gente, eventos, festivos y semanas. Usa lo de app.js.
const llave = (on, dice, f) => h('button', { role: 'switch', 'aria-checked': String(on), 'aria-label': dice, onclick: f }, h('span', { class: 'int', css: 'display:block' }));
function fichaVista() {
  const V = S.vista, cambia = f => () => { f(); guardarVista(); pintar(); fichaVista(); }, y = $('#hoja').open ? $('#hoja').scrollTop : 0;
  const it = (t, s, k) => h('div', { class: 'it' }, h('div', {}, t, h('small', {}, s)), llave(V[k], t, cambia(() => { V[k] = !V[k]; })));
  const gente = Object.keys(S.gente).filter(k => k !== S.yo).sort().map(k => {
    const on = !S.ocultos.includes(k), fila = h('div', { class: 'fila', hidden: true, css: 'padding:4px 0 12px' }, COLORES.map(c => h('button', { class: 'col', css: '--c:' + c, 'aria-label': (TCOL.find(x => x[1] === c) || ['Color'])[0], 'aria-pressed': String(colorDe(k) === c), onclick: cambia(() => { V.c[k] = c; }) })));
    return [h('div', { class: 'it' }, on && h('button', { class: 'col', css: '--c:' + colorDe(k), 'aria-label': 'Color de la franja de ' + k, onclick: () => { fila.hidden = !fila.hidden; } }), h('div', {}, k, h('small', {}, hasta(S.gente[k]))), h('button', { class: 'red', 'aria-label': 'Quitar a ' + k, onclick: () => quitar(k) }, '×'),
      llave(on, 'Ver los turnos de ' + k, () => { S.ocultos = on ? [...S.ocultos, k] : S.ocultos.filter(x => x !== k); guardar(); pintar(); fichaVista(); })), fila];
  });
  const ocultas = Object.keys(V.o).length, de = origenes().map(s => { const fila = h('div', { class: 'fila', hidden: true, css: 'padding:4px 0 12px' }, ['#d9d9de', '#8f8f98', ...COLORES].map(c => h('button', { class: 'col', css: '--c:' + c, 'aria-label': (TCOL.find(x => x[1] === c) || ['Color'])[0], 'aria-pressed': String(colorOrigen(s) === c), onclick: cambia(() => { V.c['de:' + s] = c; }) })));
    return [h('div', { class: 'it' }, h('button', { class: 'col', css: '--c:' + colorOrigen(s), 'aria-label': 'Color de ' + nombreDe(s), onclick: () => { fila.hidden = !fila.hidden; } }), h('div', {}, nombreDe(s), h('small', {}, s === 'yo' || s === 'movil' ? 'Solo lo ves tú' : 'Lo ve todo el grupo')), llave(!V.n[s], 'Ver ' + nombreDe(s), cambia(() => { if (V.n[s]) delete V.n[s]; else V.n[s] = 1; }))), fila]; });
  hoja(h('h2', {}, 'Qué se ve'), gente.length > 0 && h('div', { class: 'panel', css: 'margin-bottom:12px' }, gente.flat()),
    h('div', { class: 'panel' }, it('Eventos', 'Con hora o de todo el día', 'e'), it('Tareas', 'Lo que está por hacer', 't'), V.t && it('Tareas hechas', 'Salen tachadas', 'h'), it('Festivos', 'Comunidad de Madrid y los que añadas', 'f'), it('Número de semana', 'Al lado del lunes', 'w'), it('Días libres a la vez', 'Se marcan en claro cuando libráis todos', 'l')),
    de.length > 0 && [h('h2', {}, 'Personal y común'), h('div', { class: 'panel' }, de.flat())], ocultas > 0 && [h('h2', {}, 'Ocultos'), h('div', { class: 'panel' }, h('div', { class: 'it' }, h('div', {}, ocultas === 1 ? 'Has ocultado 1 cosa' : `Has ocultado ${ocultas} cosas`, h('small', {}, 'Para una sola, abre su día y toca el ojo')), h('button', { class: 'btn', onclick: cambia(() => { V.o = {}; }) }, 'Mostrar todo')))],
    h('div', { class: 'fila', css: 'margin-top:14px' }, h('button', { class: 'btn ancho', onclick: () => fichaFestivos() }, 'Ver festivos'), h('button', { class: 'btn pri ancho', onclick: cerrar }, 'Hecho'))); $('#hoja').scrollTop = y;
}
/** Los del año que se está viendo, y los dos de cada municipio, que se añaden a mano. */
function fichaFestivos() {
  const a = ym[0], x = S.vista.x, l = Object.entries({ ...N.festivos(a), ...Object.fromEntries(Object.entries(x).filter(([d]) => d.startsWith(a + '-'))) }).sort(), [l1, d] = campo('Día', { type: 'date' }), [l2, n] = campo('Nombre', { maxlength: 40, placeholder: 'Fiesta local' });
  hoja(h('h2', {}, 'Festivos de ' + a), !N.decreto(a) && h('p', { class: 'nota' }, 'De este año solo están los de fecha fija y Semana Santa: los traslados se saben cuando sale el decreto.'),
    h('div', { class: 'panel' }, l.map(([k, t]) => h('div', { class: 'it' }, h('div', {}, t, h('small', {}, largo(k) + (k in x ? '. Añadido a mano' : ''))), k in x && h('button', { class: 'red', 'aria-label': 'Quitar ' + t, onclick: () => { delete x[k]; guardarVista(); pintar(); fichaFestivos(); } }, '×')))),
    h('h2', {}, 'Añadir uno local'), h('p', { class: 'nota' }, 'Cada municipio tiene dos al año.'), l1, l2, h('div', { class: 'fila', css: 'margin-top:14px' }, h('button', { class: 'btn ancho', onclick: () => fichaVista() }, 'Volver'), h('button', { class: 'btn pri ancho', onclick: () => {
      if (!N.esDia(d.value)) return d.focus(); x[d.value] = n.value.replace(/\s+/g, ' ').trim() || 'Fiesta local'; guardarVista(); pintar(); fichaFestivos(); avisar('Añadido.');
    } }, 'Añadir')));
}
