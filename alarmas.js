'use strict';
// Alarmas de cada turno en el iPhone. Una página no puede poner alarmas: se las pasa a un atajo de la app Atajos, que las crea en Reloj.
const ATAJO = 'Alarmas Fuda', EN_IPHONE = !A && /iPhone|iPad|iPod/.test(navigator.userAgent);
const RATOS = [[0, 'Al entrar'], [30, '30 min antes'], [45, '45 min antes'], [60, '1 h antes'], [90, '1 h 30 min antes'], [120, '2 h antes']];
const enlaceAtajo = l => 'shortcuts://run-shortcut?name=' + encodeURIComponent(ATAJO) + '&input=text&text=' + encodeURIComponent(l.join('\n'));
/** Un turno sin tocar lleva una alarma una hora antes; quitarlas todas se recuerda con «no». */
const reglasAlarmas = () => { const t = mio().tipos, r = (S.alarmas || []).filter(x => t[x.c]); return [...r, ...Object.keys(t).filter(c => !r.some(x => x.c === c)).map(c => ({ c, m: 60 }))]; };
const listaAlarmas = () => N.alarmas(mio(), reglasAlarmas(), new Date(), S.alarmasDia || {});
/** La alarma de un día suelto. */
function fichaAlarmaDia(k) {
  if (A) return A.alarmaDia(k);
  const yo = mio(), c = yo.dias[k], x = N.horas(N.hora(yo, k)), ya = (S.alarmasDia || {})[k], caja = h('div', {}); let como = ya ? ya.length ? 'otra' : 'no' : c ? 'turno' : 'otra';
  const l = ya?.length ? [...ya] : [x ? String((x[0] + 23) % 24).padStart(2, '0') + ':' + String(x[1]).padStart(2, '0') : '07:00'];
  const ver = () => caja.replaceChildren(h('div', { class: 'fila', role: 'group', 'aria-label': 'Alarma de este día' }, [c && ['turno', 'La de su turno'], ['otra', 'Otra hora'], ['no', 'Ninguna']].filter(Boolean).map(([q, t]) => h('button', { class: 'chip' + (como === q ? ' on' : ''), 'aria-pressed': String(como === q), onclick: () => { como = q; ver(); } }, t))),
    ...(como === 'otra' ? [...l.map((a, i) => h('div', { class: 'alar', css: 'margin-top:10px' }, h('input', { type: 'time', css: 'flex:1', value: a, 'aria-label': 'Suena a las', onchange: e => { if (e.target.value) l[i] = e.target.value; ver(); } }), l.length > 1 && h('button', { class: 'red', 'aria-label': 'Quitar esta alarma', onclick: () => { l.splice(i, 1); ver(); } }, '×'))), l.some(a => N.suenaEl(yo, k, a) !== k) && h('p', { class: 'nota' }, 'Las de la noche suenan la víspera.'), l.length < 4 && h('button', { class: 'btn', css: 'width:100%', onclick: () => { l.push(l[l.length - 1]); ver(); } }, 'Otra alarma')].filter(Boolean) : []));
  ver(); hoja(h('h2', {}, 'Alarma de este día'), h('p', { class: 'nota' }, largo(k) + ', ' + (c ? nombreTipo(yo, c, k) : 'libre') + '. Vale solo para este día.'), caja, h('div', { class: 'fila', css: 'margin-top:14px' }, h('button', { class: 'btn ancho', onclick: cerrar }, 'Cancelar'), h('button', { class: 'btn pri ancho', onclick: () => {
    const d = S.alarmasDia = Object.fromEntries(Object.entries(S.alarmasDia || {}).filter(([q]) => q >= N.mas(hoy(), -1) && q !== k)); if (como === 'otra') d[k] = [...new Set(l)].sort(); else if (como === 'no' && c) d[k] = [];
    guardar(); cerrar(); pintar(); fichaAlarmas(); avisar('Guardada. Mándalas ahora al Reloj.');
  } }, 'Guardar')));
}
function fichaAlarmas() {
  const yo = mio(), R = reglasAlarmas(), caja = h('div', {});
  const lineas = listaAlarmas, guarda = () => { S.alarmas = R; guardar(); };
  const fila = (r, i) => { const n = yo.tipos[r.c].n, f = h('select', { 'aria-label': `Alarma de ${n}`, onchange: e => { if (e.target.value === 'fija') { r.a = '07:00'; delete r.m; } else { r.m = +e.target.value; delete r.a; } ver(); } },
      RATOS.map(([m, t]) => h('option', { value: m, selected: r.m === m }, t)), h('option', { value: 'fija', selected: !!r.a }, 'Hora fija'));
    return h('div', { class: 'alar' }, f, r.a && h('input', { type: 'time', value: r.a, 'aria-label': `Hora de la alarma de ${n}`, onchange: e => { if (e.target.value) r.a = e.target.value; ver(true); } }), h('button', { class: 'red', 'aria-label': `Quitar esta alarma de ${n}`, onclick: () => { R.splice(R.indexOf(r), 1); if (!R.some(x => x.c === r.c)) R.push({ c: r.c, no: true }); ver(); } }, '×')); };
  const pie = h('div', {});
  const ver = solo => { guarda(); if (!solo) caja.replaceChildren(...Object.entries(yo.tipos).flatMap(([c, t]) => { const l = R.filter(r => r.c === c && !r.no); return [h('h2', {}, t.n + (t.h ? ', ' + t.h : '')), ...l.map(fila), l.length < 4 && h('button', { class: 'btn', css: 'width:100%', onclick: () => { const q = R.findIndex(r => r.c === c && r.no); if (q >= 0) R.splice(q, 1); R.push({ c, m: l.length ? 30 : 60 }); ver(); } }, l.length ? 'Otra alarma' : 'Poner alarma')].filter(Boolean); }));
    const l = lineas(); pie.replaceChildren(h('p', { class: 'nota' }, l.length ? `${l.length === 1 ? 'Hay 1 alarma' : `Hay ${l.length} alarmas`} en los próximos 45 días. La primera, ${largo(l[0].slice(0, 10))} a las ${l[0].slice(11, 16)}.` : 'No hay ninguna en los próximos 45 días.'),
      l.length > 0 && h('button', { class: 'btn pri', css: 'width:100%', onclick: () => { location.href = enlaceAtajo(l); } }, 'Mandar al Reloj del iPhone')); if (!l.length) pie.lastChild?.remove?.(); };
  hoja(h('h2', {}, 'Alarmas de cada turno'), h('p', { class: 'nota' }, 'Mándalas otra vez cuando cambies tus turnos o estas horas.'), caja, pie, h('button', { class: 'btn', css: 'width:100%;margin-top:8px', onclick: guiaAtajo }, 'Preparar el iPhone, solo la primera vez')); ver();
}
function guiaAtajo() {
  const pasos = l => h('ol', { class: 'pasos' }, l.map(x => h('li', {}, x)));
  hoja(h('h2', {}, 'Preparar el iPhone'), h('p', { class: 'nota' }, 'Una página no puede poner alarmas en el iPhone, pero la app Atajos sí, aunque solo para las 24 horas siguientes. Por eso hay un atajo que guarda tu lista y, cada noche, pone las del día siguiente.'),
    h('h2', {}, '1. El atajo'), pasos([`En Atajos, toca + y ponle de nombre «${ATAJO}», tal cual.`, 'Añade «Si» y elige que la «Entrada del atajo» tenga algún valor.', 'Dentro del «Si», añade «Guardar archivo»: guarda la «Entrada del atajo» como fuda.txt, sin preguntar dónde y sobrescribiendo.',
      'Debajo de «Si no», añade «Obtener archivo» (fuda.txt) y «Dividir texto» por líneas nuevas.', 'Añade «Repetir con cada uno» y, dentro, «Obtener fechas de la entrada» con el elemento repetido.', 'Dentro también, un «Si»: la fecha está entre la fecha actual y la fecha actual más 24 horas.', 'Y dentro de ese «Si», «Crear alarma» con esa fecha como hora. Guarda el atajo.']),
    h('h2', {}, '2. Que se haga solo'), pasos(['En Atajos, abre Automatización y toca +.', 'Elige «Hora del día», las 21:00, cada día, y «Ejecutar inmediatamente».', `Elige el atajo «${ATAJO}».`]),
    h('p', { class: 'nota' }, 'El primer día, después de mandar la lista, toca el atajo una vez para poner ya las de las próximas 24 horas. Las alarmas que ya han sonado se quedan apagadas en Reloj: bórralas cuando quieras.'),
    h('button', { class: 'btn pri', css: 'width:100%', onclick: fichaAlarmas }, 'Volver a las alarmas'));
}
