'use strict';
// Avisos y alarmas a medida de una tarea, un evento o un turno. En Fuda los pone la app; en el iPhone solo hay alarmas, por el atajo de alarmas.js; en otro navegador, nada.
const AVISA = !!A?.ponerAviso || EN_IPHONE, MAX_AVISOS = 4;
const ANTES = [[0, 'A su hora'], [5, '5 min antes'], [10, '10 min antes'], [15, '15 min antes'], [30, '30 min antes'], [60, '1 hora antes'], [120, '2 horas antes'], [1440, '1 día antes'], [2880, '2 días antes'], [10080, '1 semana antes']];
const UNIDADES = [[1, 'minutos'], [60, 'horas'], [1440, 'días']], VISPERAS = [[0, 'El mismo día'], [1, 'El día antes'], [2, '2 días antes'], [3, '3 días antes'], [7, '1 semana antes'], [14, '2 semanas antes'], [30, '30 días antes']];
const hm2 = x => [Math.floor(x / 60), x % 60].map(v => String(v).padStart(2, '0')).join(':'), enMin = s => { const [a, b] = s.split(':').map(Number); return a * 60 + b; };
const comoAvisa = () => { try { return JSON.parse(A.avisos()); } catch (e) { return {}; } };
/** «30 min antes», «el día antes a las 20:00». */
const diceAviso = (q, h) => { if (q.a) return (q.antes ? (VISPERAS.find(v => v[0] * 1440 === q.antes)?.[1] || q.antes / 1440 + ' días antes').toLowerCase() + ' ' : '') + 'a las ' + q.a; return q.antes ? ANTES.find(v => v[0] === q.antes)?.[1] || (q.antes % 1440 === 0 ? q.antes / 1440 + ' días antes' : q.antes % 60 === 0 ? q.antes / 60 + ' horas antes' : h && q.antes < 1440 && enMin(h) >= q.antes ? 'a las ' + hm2(enMin(h) - q.antes) : q.antes + ' min antes') : h ? 'a las ' + h : 'a su hora'; };
/** El aviso de algo ya apuntado, tal como se guarda. */
const avisoDe = c => (c.src === 'yo' ? c.q : A ? A.aviso?.(c.clave) : (S.avisos || {})[c.clave]) || '';
const resumenAviso = c => { const l = N.avisosLeer(avisoDe(c)); return !l ? '' : !l.length ? 'sin aviso' : l.map(q => (q.al ? 'alarma ' : 'aviso ') + diceAviso(q, c.h)).join(' y '); };

/**
 * El apartado «Aviso» de una ficha. [cuando]() da { d, h }: el día y la hora de lo que se está apuntando. [l] es lo guardado: null, lo de siempre; [], ninguno.
 * leer() devuelve lo mismo que [l], o undefined si algo está mal, y ya lo ha dicho.
 */
function editorAvisos({ l, cuando, serie, turno }) {
  const solo = !A, info = A ? comoAvisa() : {}, nombre = solo ? 'alarma' : 'aviso', caja = h('div', { class: 'avisos' });
  // Lo que no cuadra con los minutos de la lista se eligió como una hora.
  const fila = q => q.a ? { al: q.al, m: 'hora', dd: q.antes / 1440, a: q.a, n: 1, u: 1440 } : ANTES.some(v => v[0] === q.antes) ? { al: q.al, m: q.antes, n: 45, u: 1, dd: 0, a: '' } : q.antes % 60 && q.antes > 90 && cuando().h ? { al: q.al, m: 'hora', dd: Math.ceil(Math.max(0, q.antes - enMin(cuando().h)) / 1440), a: hm2((enMin(cuando().h) - q.antes % 1440 + 1440) % 1440), n: 45, u: 1 }
    : { al: q.al, m: 'otro', n: q.antes / (q.antes % 1440 === 0 ? 1440 : q.antes % 60 === 0 ? 60 : 1), u: q.antes % 1440 === 0 ? 1440 : q.antes % 60 === 0 ? 60 : 1, dd: 0, a: '' };
  const F = (l || []).map(fila); let elegido = !l ? 'serie' : l.length ? 'otra' : 'no'; const va = () => elegido === 'serie' && !serie() ? 'no' : elegido;
  const nueva = () => F.length ? { ...F[F.length - 1] } : cuando().h ? { al: solo || !!turno, m: turno ? 60 : 30, n: 45, u: 1, dd: 0, a: '' } : { al: solo, m: 'hora', dd: 0, a: '09:00', n: 1, u: 1440 };
  /** Lo elegido en una fila, como se guarda; un texto si no vale. */
  const saca = f => { const { h } = cuando(), al = solo || f.al; if (f.m === 'hora') { if (!/^\d\d:\d\d$/.test(f.a)) return 'Pon a qué hora quieres el ' + nombre + '.'; if (!h) return { al, antes: f.dd * 1440, a: f.a }; const m = f.dd * 1440 + enMin(h) - enMin(f.a); return m < 0 ? 'Esa hora es después de que empiece. Elige una anterior o un día antes.' : { al, antes: m }; }
    if (f.m !== 'otro') return { al, antes: f.m }; const m = Math.round(Number(f.n) * f.u); return Number(f.n) > 0 && m <= 43200 ? { al, antes: m } : 'Pon cuánto antes, como mucho 30 días.'; };
  const elige = (etq, v, l, f) => h('select', { 'aria-label': etq, onchange: e => { const x = e.target.value; f(isNaN(x) ? x : Number(x)); pinta(); } }, l.map(([k, t]) => h('option', { value: k, selected: k === v }, t)));
  const chip = (on, t, f, cl = '') => h('button', { class: 'chip' + cl + (on ? ' on' : ''), 'aria-pressed': String(on), onclick: () => { f(); pinta(); } }, t);
  const suena = f => { const q = saca(f), { d, h } = cuando(); if (typeof q === 'string' || !N.esDia(d)) return typeof q === 'string' ? q : ''; const x = N.avisoCuando(d, h, q), k = N.iso(x), dice = largo(k); return (x <= new Date() ? 'Ya ha pasado: ' : solo || q.al ? 'Sonará el ' : 'Te avisará el ') + dice + ' a las ' + hm2(x.getHours() * 60 + x.getMinutes()); };
  function pinta() {
    const { d, h: hora } = cuando(); const como = va(); if (como === 'otra' && !F.length) F.push(nueva());
    if (!hora) for (const f of F) if (f.m !== 'hora') Object.assign(f, { dd: f.m === 'otro' ? 0 : Math.round(f.m / 1440), m: 'hora', a: f.a || '09:00' });
    const donde = turno ? info.turnos : info.donde, al = como === 'otra' && F.some(f => solo || f.al);
    caja.replaceChildren(...[h('h2', {}, solo ? 'Alarma' : 'Aviso o alarma'), h('div', { class: 'fila', role: 'group', 'aria-label': 'Aviso' }, serie() && chip(como === 'serie', serie(), () => { elegido = 'serie'; }), chip(como === 'no', solo ? 'Ninguna' : 'Ninguno', () => { elegido = 'no'; }), chip(como === 'otra', 'Elegir', () => { elegido = 'otra'; })),
      ...(como === 'otra' ? F.map((f, i) => h('div', { class: 'panel avi' }, (!solo || F.length > 1) && h('div', { class: 'fila' }, !solo && [chip(!f.al, 'Notificación', () => { f.al = false; }, ' ancho'), chip(f.al, 'Alarma', () => { f.al = true; }, ' ancho')], F.length > 1 && h('button', { class: 'red', 'aria-label': 'Quitar ' + (solo ? 'esta alarma' : 'este aviso'), onclick: () => { F.splice(i, 1); pinta(); } }, '×')),
        hora && h('div', { class: 'alar' }, elige('Cuándo', f.m, [...(turno ? ANTES.map(([k, t]) => [k, k ? t.replace('antes', 'antes de entrar') : 'Al entrar']) : ANTES), ['otro', 'Otro tiempo antes'], ['hora', 'A una hora concreta']], x => { f.m = x; if (x === 'hora' && !f.a) f.a = hm2(Math.max(0, enMin(hora) - 60)); })),
        f.m === 'otro' && h('div', { class: 'alar' }, h('input', { type: 'number', inputmode: 'numeric', min: 1, value: f.n, 'aria-label': 'Cuánto antes', onchange: e => { f.n = e.target.value; pinta(); } }), elige('Unidad', f.u, UNIDADES, x => { f.u = x; })),
        f.m === 'hora' && h('div', { class: 'alar' }, elige('Qué día', f.dd, VISPERAS.some(v => v[0] === f.dd) ? VISPERAS : [...VISPERAS, [f.dd, f.dd + ' días antes']], x => { f.dd = x; }), h('input', { type: 'time', value: f.a, 'aria-label': 'A qué hora', onchange: e => { f.a = e.target.value; pinta(); } })),
        h('p', { class: 'nota', 'aria-live': 'polite' }, suena(f)))) : []),
      como === 'otra' && F.length < MAX_AVISOS && h('button', { class: 'btn', css: 'width:100%;margin-top:8px', onclick: () => { F.push(nueva()); pinta(); } }, solo ? 'Otra alarma' : 'Añadir otro aviso'),
      como !== 'no' && !solo && info.puede === false && h('p', { class: 'nota' }, 'Fuda no tiene permiso para avisar en este móvil. Dáselo en Ajustes.'),
      al && h('p', { class: 'nota' }, solo ? 'Al guardar, mándala al Reloj del iPhone. El iPhone no deja a una página programar notificaciones.' : donde === 'TOKEI' ? 'La alarma suena con Tokei. Allí eliges el tono, la vibración y si suena en el móvil, en el reloj o en los dos.' : `La alarma suena en ${donde === 'TOKEI' ? 'Tokei' : donde || 'Fuda'}.`),
      al && donde === 'TOKEI' && A.abrirTokei && h('button', { class: 'btn', css: 'width:100%;margin-top:8px', onclick: () => A.abrirTokei() }, 'Abrir Tokei')].filter(Boolean));
  }
  pinta();
  return { caja, pinta, leer: () => { const como = va(); if (como === 'serie') return null; if (como === 'no') return []; const r = F.map(saca), mal = r.find(q => typeof q === 'string'); if (mal) return void avisar(mal); return r; } };
}

/** Los avisos propios de un día de turno, con su fecha y su hora: [{ en: '2026-12-30T05:00', s: true si es notificación }], o null si valen los de siempre. */
const avisosDia = k => { if (A) try { return JSON.parse(A.avisosDia(k)); } catch (e) { return null; } const l = (S.alarmasDia || {})[k]; return l ? l.map(a => ({ en: a.length > 5 ? a.replace(' ', 'T') : N.suenaEl(mio(), k, a) + 'T' + a })) : null; };
/** El mismo apartado para un turno. [horas]() da la hora de entrada, si se trabaja. */
function editorTurno(k, horas, hay) {
  const ya = avisosDia(k), base = horas(); const l = ya && ya.map(q => { const a = q.en.slice(11, 16), dd = Math.round((N.fecha(k) - N.fecha(q.en.slice(0, 10))) / 864e5), m = base && dd * 1440 + enMin(base) - enMin(a); return base && m >= 0 ? { al: !q.s, antes: m } : { al: !q.s, antes: Math.max(0, dd) * 1440, a }; });
  const e = editorAvisos({ l, turno: true, cuando: () => ({ d: k, h: horas() }), serie: () => hay() && 'Los de su turno' });
  /** Guarda si ha cambiado algo. false: hay algo mal. */
  e.guarda = () => { const v = e.leer(); if (v === undefined) return false; const h = horas(), n = v && (v.length || hay()) ? v.map(q => { const x = N.avisoCuando(k, h, q); return { en: N.iso(x) + 'T' + hm2(x.getHours() * 60 + x.getMinutes()), s: !q.al }; }) : null; if (JSON.stringify(n) === JSON.stringify(ya)) return true;
    if (A) { if (!A.ponerAvisosDia(k, JSON.stringify(n))) { avisar('No se han podido guardar los avisos.'); return false; } return true; }
    const d = S.alarmasDia = Object.fromEntries(Object.entries(S.alarmasDia || {}).filter(([q]) => q >= N.mas(hoy(), -1) && q !== k)); if (n) d[k] = n.map(q => q.en.replace('T', ' ')).sort(); guardar(); e.nueva = !!n?.length; return true; };
  return e;
}
/** Solo los avisos de un día, sin tocar el turno. */
function fichaAvisosDia(k) {
  const yo = mio(), c = yo.dias[k], x = c && N.horas(N.hora(yo, k)), e = editorTurno(k, () => x ? hm2(x[0] * 60 + x[1]) : '', () => !!c);
  hoja(h('h2', {}, 'Avisos de este día'), h('p', { class: 'nota' }, largo(k) + ', ' + (c ? nombreTipo(yo, c, k) : 'libre') + '. Valen solo para este día.'), e.caja, pie(boton('Cancelar', () => verDia(k)), boton('Guardar', () => { if (!e.guarda()) return; if (e.nueva) { fichaAlarmas(); avisar('Guardada. Mándalas ahora al Reloj.'); } else { verDia(k); avisar('Guardado.'); } }, 'btn pri ancho')),
    A?.alarmas && h('button', { class: 'btn', css: 'width:100%;margin-top:8px', onclick: () => A.alarmas() }, 'Alarmas de cada turno'));
}
/** Los de algo del calendario del móvil: aquí no se cambia nada más. */
function fichaAvisoMovil(c) {
  const e = editorAvisos({ l: N.avisosLeer(A.aviso(c.clave)), cuando: () => c, serie: () => 'Como en Ajustes' });
  hoja(h('h2', {}, c.x), h('p', { class: 'nota' }, 'El evento se cambia en tu app de calendario. El aviso, aquí.'), e.caja, pie(boton('Cancelar', () => verDia(c.d)), boton('Guardar', () => { const v = e.leer(); if (v === undefined) return; if (!A.ponerAviso(c.clave, N.avisosTexto(v))) return avisar('No se ha podido guardar el aviso.'); pedir(delMes(c.d), true); verDia(c.d); }, 'btn pri ancho')));
}
/** Las alarmas de tareas y eventos para el Reloj del iPhone, como las de los turnos. */
function alarmasCosas() {
  apuntadoDe(hoy()); const ya = new Date(), fin = N.mas(hoy(), 45), r = [];
  for (const l of Object.values(indice)) for (const c of l) if (!c.ok) for (const q of N.avisosLeer(avisoDe(c)) || []) { const x = q.al && N.avisoCuando(c.d, c.h, q); if (x && x > ya && N.iso(x) <= fin) r.push(`${N.iso(x)} ${hm2(x.getHours() * 60 + x.getMinutes())} ${c.x.replace(/\s+/g, ' ')}`); }
  return r;
}
