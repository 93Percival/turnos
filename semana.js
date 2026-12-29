'use strict';
// Las horas de toda la semana en una hoja, y el contador de horas. Usa lo de app.js.
const lunes = d => N.mas(d, -((N.fecha(d).getDay() + 6) % 7)), dura = m => Math.floor(m / 60) + ' h' + (m % 60 ? ' ' + m % 60 : '');
const breve = d => Number(d.slice(8)) + ' ' + MESES[d.slice(5, 7) - 1].slice(0, 3).toLowerCase();
const hhmm = (v, i) => v ? String(v[i]).padStart(2, '0') + ':' + String(v[i + 1]).padStart(2, '0') : '';

/** Siete días con entrada y salida. Hasta «Guardar» no cambia nada, aunque se pase de semana. */
function semana(n, dia) {
  const p = S.gente[n], puesto = {}; let l0 = lunes(dia), va = dia;
  const de = d => puesto[d] ||= (c => { const v = c && N.horas(N.hora(p, d)); return { c, a: hhmm(v, 0), b: hhmm(v, 2) }; })(p.dias[d] || '');
  const texto = f => f.c && f.a && f.b ? [f.a, f.b].map(x => x.replace(/^0/, '')).join(' a ') : '', igual = (x, y) => String(N.horas(x)) === String(N.horas(y));
  const pone = (d, c, x) => { const v = c && N.horas(x); puesto[d] = { c, a: hhmm(v, 0), b: hhmm(v, 2) }; };
  // Las últimas horas usadas, y detrás las de sus turnos.
  const usadas = []; for (const [c, x] of [...Object.keys(p.dias).sort().reverse().slice(0, 60).map(d => [p.dias[d], N.hora(p, d)]), ...Object.entries(p.tipos).map(([c, t]) => [c, t.h])]) if (N.horas(x) && usadas.length < 8 && !usadas.some(u => u[0] === c && igual(u[1], x))) usadas.push([c, x]);
  const cab = h('div', { class: 'mes' }), lista = h('div', { class: 'sem' }), chips = h('div', { class: 'fila', role: 'group', 'aria-label': 'Horas para el día marcado' }), total = h('p', { class: 'nota', 'aria-live': 'polite' });
  const suma = () => { let m = 0; for (let i = 0; i < 7; i++) { const f = de(N.mas(l0, i)); m += N.minutos(texto(f), p.tipos[f.c]) || 0; } total.textContent = 'Total de la semana: ' + dura(m) + '.'; };
  const sigue = () => { if (va < N.mas(l0, 6)) va = N.mas(va, 1); pinta(); }, ir = x => { l0 = N.mas(l0, x); va = l0; pinta(); };
  const marca = d => { va = d; for (const e of lista.children) e.classList.toggle('va', e.dataset.s === d); };
  function pinta() {
    cab.replaceChildren(h('button', { class: 'red', 'aria-label': 'Semana anterior', onclick: () => ir(-7) }, '‹'), h('b', {}, breve(l0) + ' a ' + breve(N.mas(l0, 6))), h('button', { class: 'red', 'aria-label': 'Semana siguiente', onclick: () => ir(7) }, '›'));
    lista.replaceChildren(...Array.from({ length: 7 }, (_, i) => {
      const d = N.mas(l0, i), f = de(d), dice = largo(d), cl = Object.keys(p.tipos);
      const cambia = () => { f.a = a.value; f.b = b.value; if (!f.a && !f.b) f.c = ''; else if (!f.c && f.a && f.b) f.c = N.tipoPara(p, f.a + ' a ' + f.b); const q = boton(); e.replaceChild(q, e.firstChild.nextSibling); suma(); };
      const a = h('input', { type: 'time', value: f.a, 'aria-label': 'Entra el ' + dice, onchange: cambia }), b = h('input', { type: 'time', value: f.b, 'aria-label': 'Sale el ' + dice, onchange: cambia });
      const boton = () => h('button', { class: 'tip', 'aria-label': `Turno del ${dice}: ${f.c ? p.tipos[f.c]?.n || f.c : 'Libre'}. Cambiar`, onclick: () => { const o = ['', ...cl], c = o[(o.indexOf(f.c) + 1) % o.length]; pone(d, c, p.tipos[c]?.h); va = d; pinta(); lista.children[i].querySelector('.tip').focus(); } }, f.c ? letra(f.c, p.tipos[f.c]) : h('span', { class: 'let duda', 'aria-hidden': 'true' }, '–'));
      const e = h('div', { class: d === va ? 'va' : '', 'data-s': d, onpointerdown: () => marca(d), onfocusin: () => marca(d) }, h('span', {}, DIAS[(i + 1) % 7].slice(0, 3), h('b', {}, Number(d.slice(8)))), boton(), a, b); return e;
    }));
    chips.replaceChildren(...usadas.map(([c, x]) => h('button', { class: 'chip', onclick: () => { pone(va, c, x); sigue(); } }, letra(c, p.tipos[c]), x.replace(/:00/g, ''))), h('button', { class: 'chip', onclick: () => { pone(va, '', ''); sigue(); } }, 'Libre')); suma();
  } pinta();
  hoja(h('h2', {}, n === S.yo ? 'Horas de la semana' : 'Semana de ' + n), cab, h('p', { class: 'nota' }, 'Toca unas horas y se ponen en el día marcado, que pasa al siguiente. También puedes escribirlas en cada día.'), chips, lista, total,
    h('button', { class: 'btn', css: 'width:100%;margin-top:4px', onclick: () => { for (let i = 0; i < 7; i++) puesto[N.mas(l0, i)] = { ...de(N.mas(l0, i - 7)) }; pinta(); } }, 'Copiar la semana anterior'),
    h('div', { class: 'fila', css: 'margin-top:10px' }, h('button', { class: 'btn ancho', onclick: cerrar }, 'Cancelar'), h('button', { class: 'btn pri ancho', onclick: () => {
      const l = []; for (const [d, f] of Object.entries(puesto).sort()) {
        const mal = !f.a !== !f.b ? 'falta la entrada o la salida' : f.a && f.a === f.b ? 'la entrada y la salida son la misma hora' : ''; if (mal) { l0 = lunes(d); va = d; pinta(); return avisar(`El ${largo(d)}: ${mal}.`); }
        const x = texto(f); if (f.c !== (p.dias[d] || '') || (x && !igual(x, N.hora(p, d)))) l.push([d, f.c, igual(x, p.tipos[f.c]?.h) ? '' : x]);
      }
      cerrar(); if (l.length) { const f = N.fecha(l[0][0]); ym = [f.getFullYear(), f.getMonth()]; sel = null; aplicar(n, l); pintar(); avisar(l.length === 1 ? 'Guardado un día.' : `Guardados ${l.length} días.`); }
    } }, 'Guardar')));
}

/** Horas de la semana, del mes y del año que se están viendo. */
function contador(gente) {
  const [a, m] = ym, H = hoy(), uno = N.iso(new Date(a, m, 1, 12)), fin = N.iso(new Date(a, m + 1, 0, 12)), w = lunes(sel || (H >= uno && H <= fin ? H : uno));
  const partes = [[w === lunes(H) ? 'Esta semana' : 'Semana del ' + Number(w.slice(8)), w, N.mas(w, 6)], [MESES[m], uno, fin], [String(a), a + '-01-01', a + '-12-31']];
  return [h('h2', {}, 'Horas'), h('div', { class: 'panel' }, gente.map(([n, t]) => {
    const p = S.gente[n], s = partes.map(([, d, e]) => N.suma(p, d, e)), k = Object.keys(p.dias).filter(d => d.startsWith(a + '-')).sort()[0], sin = s[2].sin;
    return h('div', { class: 'cuenta' }, gente.length > 1 && h('b', {}, t), h('div', { class: 'tres' }, partes.map(([q, d, e], i) => h('div', {}, h('small', {}, q), h('strong', {}, dura(s[i].m)), H >= d && H < e && h('small', {}, 'Hasta hoy', h('br'), dura(N.suma(p, d, H).m))))),
      k > a + '-01-07' && h('p', { class: 'nota' }, `El año cuenta desde el ${corto(k)}, el primer turno apuntado.`), sin > 0 && h('p', { class: 'nota' }, sin === 1 ? 'Hay 1 turno sin horas en el año: no se cuenta.' : `Hay ${sin} turnos sin horas en el año: no se cuentan.`));
  })), gente.some(([n]) => n === S.yo) && h('button', { class: 'btn', css: 'width:100%;margin-top:10px', onclick: descansos }, 'Restar mis descansos')];
}
function descansos() {
  const p = mio(), l = Object.entries(p.tipos).map(([c, t]) => { const [e, i] = campo(`${t.n}${t.h ? ', ' + t.h : ''}`, { type: 'number', min: 0, max: 600, inputmode: 'numeric', value: t.b || 0 }); return [c, e, i]; });
  hoja(h('h2', {}, 'Mis descansos'), h('p', { class: 'nota' }, 'Minutos que no cuentan como trabajados en cada turno. Con 0 se cuenta todo.'), l.map(x => x[1]), h('div', { class: 'fila', css: 'margin-top:14px' }, h('button', { class: 'btn ancho', onclick: cerrar }, 'Cancelar'), h('button', { class: 'btn pri ancho', onclick: () => {
    if (l.some(([, , i]) => !(Number(i.value) >= 0 && Number(i.value) <= 600))) return avisar('Pon entre 0 y 600 minutos.');
    for (const [c, , i] of l) { const b = Math.round(Number(i.value)); if (b) p.tipos[c].b = b; else delete p.tipos[c].b; } guardar(S.yo); cerrar(); pintar();
  } }, 'Guardar')));
}
