'use strict';
// Turnos: la misma página en Android (dentro de Tareas), en el iPhone y en el PC. Dentro de Tareas los datos son notas de Obsidian; fuera, se quedan en este navegador.
const N = Nucleo, A = window.Android, MESES = ['Enero', 'Febrero', 'Marzo', 'Abril', 'Mayo', 'Junio', 'Julio', 'Agosto', 'Septiembre', 'Octubre', 'Noviembre', 'Diciembre'];
const DIAS = ['domingo', 'lunes', 'martes', 'miércoles', 'jueves', 'viernes', 'sábado'];
const ACENTOS = [['Rojo Kappa', '#e0484f'], ['Bermellón', '#e2342a'], ['Naranja', '#f08a24'], ['Oro', '#d9a441'], ['Jade', '#4fae7b'], ['Agua', '#80d4d9'], ['Azul', '#3b8ff0'], ['Hueso', '#d9d9de']];
const COLORES = ['#80d4d9', '#d9a441', '#4fae7b', '#c58af0', '#f08a24', '#3b8ff0', '#f59ac0'];
const TCOL = [['Hueso', '#ececee'], ['Rojo', '#e0484f'], ['Naranja', '#f08a24'], ['Oro', '#d9a441'], ['Jade', '#4fae7b'], ['Agua', '#80d4d9'], ['Azul', '#3b8ff0'], ['Violeta', '#c58af0'], ['Rosa', '#f59ac0'], ['Gris', '#55555d']];
const $ = s => document.querySelector(s);
/** Elemento con texto seguro: lo que escriben otros nunca entra como HTML. */
function h(tag, at = {}, ...hijos) {
  const e = document.createElement(tag);
  for (const [k, v] of Object.entries(at)) if (k.startsWith('on')) e.addEventListener(k.slice(2), v); else if (k === 'css') e.style.cssText = v; else if (v != null && v !== false) e.setAttribute(k, v === true ? '' : v);
  e.append(...hijos.flat(Infinity).filter(x => x != null && x !== false)); return e;
}

// En el iPhone, Safari y la app de la pantalla de inicio guardan cada uno lo suyo, y Safari borra lo que no se abre en unos días.
const IPHONE = !A && /iPhone|iPad|iPod/.test(navigator.userAgent) && !navigator.standalone;
const APP = A ? 'Turnos' : 'Ban';
let S = { yo: '', gente: {}, ocultos: [], tema: 'glass', color: '#e0484f', vista: {} }, ym, pincel = '', edita = false, pasos = [], trazo = null, sel = null, vista = 'turnos', modo = 'todos';
// Lo apuntado, por días; lo de este móvil, por meses, y los meses ya pedidos: ver dia.js.
let indice = null, delMovil = {}, pedidos = new Set();
const hoy = () => N.iso(new Date());
const mio = () => S.gente[S.yo];

/** Qué se ve en el calendario: festivos (f), semanas (w), eventos (e), tareas (t), las hechas (h) y días libres a la vez (l). Además, los colores (c), los festivos añadidos a mano (x), lo que se ha quitado con los filtros (n) y cada cosa ocultada (o). */
const conVista = v => ({ f: true, w: true, e: true, t: v?.e ?? true, h: false, l: true, ...v, c: { ...v?.c }, x: { ...v?.x }, n: { ...v?.n }, o: { ...v?.o } });
const guardarVista = () => { if (A?.vista) A.vista(JSON.stringify(S.vista)); else guardar(); };
let crudo = '';
function cargar(leido) {
  pedidos.clear(); indice = null;
  if (A) {
    crudo = leido || A.leer(); const d = JSON.parse(crudo); S.yo = d.yo; S.tema = d.tema; S.color = d.color; S.opaco = d.opaco; S.ocultos = d.ocultos || []; S.vista = d.vista; S.gente = {}; if (d.error) avisar(d.error);
    for (const [f, md] of Object.entries(d.archivos)) S.gente[f] = N.leer(md, f);
  } else {
    let d = null; try { d = JSON.parse(localStorage.getItem('turnos')); } catch (e) { }
    if (d) { S = { ...S, ...d }; for (const k in S.gente) S.gente[k] = N.leer(S.gente[k], k); }
  }
  S.vista = conVista(S.vista);
  if (S.yo && !mio()) S.gente[S.yo] = { nombre: S.yo, tipos: N.TIPOS(), dias: {}, resto: [] };
}
/** Guarda lo de una persona (o solo los ajustes, sin nombre). */
function guardar(quien) {
  if (quien === S.yo && J.activo()) setTimeout(poner, 1500);
  if (A) { A.ajustes(S.yo, JSON.stringify(S.ocultos)); if (quien && !A.guardar(quien, N.escribir(S.gente[quien]))) { avisar('La nota ha cambiado fuera de aquí o no se puede guardar. Se ha vuelto a leer.'); cargar(); pintar(); } return; }
  const g = {}; for (const k in S.gente) g[k] = N.escribir(S.gente[k]);
  try { localStorage.setItem('turnos', JSON.stringify({ yo: S.yo, ocultos: S.ocultos, tema: S.tema, color: S.color, alarmas: S.alarmas, alarmasDia: S.alarmasDia, vista: S.vista, propias: S.propias, avisos: S.avisos, gente: g })); } catch (e) { avisar('El navegador no deja guardar.'); }
}
// Con una hoja abierta, lo que está fuera de ella queda debajo: el aviso va dentro. Cuanto más largo, más tiempo se ve.
let reloj; const AVISO = $('#aviso'); function avisar(t) { const d = $('#hoja'); (d.open ? d : document.body).append(AVISO); AVISO.textContent = t; AVISO.classList.add('ver'); clearTimeout(reloj); reloj = setTimeout(() => AVISO.classList.remove('ver'), Math.max(3500, t.length * 70)); }
// Dentro de Tareas, «vh» puede valer cero y la hoja salía aplastada: se usa el alto de verdad, también con el teclado abierto.
const medir = () => { if (innerHeight > 0) document.documentElement.style.setProperty('--alto', innerHeight + 'px'); }; addEventListener('resize', medir); medir();

function vestir() {
  const r = document.documentElement; r.dataset.t = S.tema; r.style.setProperty('--a', S.color); if (S.opaco != null) r.style.setProperty('--opaco', S.opaco + '%');
  r.style.setProperty('--ta', tinta(S.color));
}
/** Letra clara u oscura, la que mejor se lea encima de ese color. */
const tinta = c => { const l = [1, 3, 5].map(i => parseInt(c.slice(i, i + 2), 16) / 255).map(v => v <= .03928 ? v / 12.92 : ((v + .055) / 1.055) ** 2.4), y = .2126 * l[0] + .7152 * l[1] + .0722 * l[2]; return (y + .05) / .0537 >= 1.05 / (y + .05) ? '#0c0c0e' : '#fff'; };
// Nadie sale con un color parecido al tuyo.
const colorDe = n => { if (S.vista.c[n]) return S.vista.c[n]; const v = c => [1, 3, 5].map(i => parseInt(c.slice(i, i + 2), 16)), a = v(S.color), l = COLORES.filter(c => v(c).reduce((s, x, i) => s + Math.abs(x - a[i]), 0) > 130); return l[Object.keys(S.gente).filter(k => k !== S.yo).sort().indexOf(n) % l.length]; };
const visibles = () => Object.keys(S.gente).filter(k => k !== S.yo && !S.ocultos.includes(k)).sort();
const nombreTipo = (p, c, d) => { const t = p.tipos[c], x = d ? N.hora(p, d) : t?.h; return (t ? t.n : c) + (x ? ', ' + x : ''); };
/** Todo lo que se trabaja ese día, dicho. */
const diTurno = (p, d) => { const s = N.segundo(p, d); return p.dias[d] ? nombreTipo(p, p.dias[d], d) + (s ? ' y ' + (p.tipos[s.c]?.n || s.c) + (s.h ? ', ' + s.h : '') : '') : N.sabe(p, d) ? 'Libre' : ''; };
const largo = d => { const f = N.fecha(d); return `${DIAS[f.getDay()]} ${f.getDate()} de ${MESES[f.getMonth()].toLowerCase()}`; };
const LIBRE = '#e0484f', SERIE = { M: '#4fae7b', T: '#d9a441', N: '#4a68d8' }, OTROS = ['#f08a24', '#80d4d9', '#c58af0', '#a8a8af', '#3b8ff0'];
/** El color de un turno: el elegido, o uno fijo según su letra. */
const deTipo = (c, t) => t?.c || SERIE[c] || OTROS[c.charCodeAt(0) % OTROS.length];
/** El icono de un turno: el elegido, o el de siempre para mañana, tarde y noche. */
const iconoDe = t => ICONOS[t?.i] ? t.i : t && !t.i ? [[/ma[ñn]ana/i, 'amanecer'], [/tarde/i, 'sol'], [/noche/i, 'luna']].find(([r]) => r.test(t.n))?.[1] : null;
const letra = (c, t) => { const z = deTipo(c, t), i = iconoDe(t), e = h('span', { class: 'let' + (i ? ' ico' : ''), css: `background:${z};color:${tinta(z)}`, 'aria-hidden': 'true' }, i ? trazos(ICONOS[i][1]) : c); return e; };
/** Un icono de línea. */
function trazos(d) { const n = 'http://www.w3.org/2000/svg', s = document.createElementNS(n, 'svg'), p = document.createElementNS(n, 'path'); for (const [k, v] of Object.entries({ viewBox: '0 0 24 24', width: 22, height: 22, fill: 'none', stroke: 'currentColor', 'stroke-width': 1.75, 'stroke-linecap': 'round', 'stroke-linejoin': 'round', 'aria-hidden': 'true' })) s.setAttribute(k, v); p.setAttribute('d', d); s.append(p); return s; }

/** Lo que hay en pantalla en la pestaña Turnos: quién, el carril de los meses y los trozos que cambian al pasar de mes. */
let mesa = null;
function pintar() {
  if (trazo) return; indice = null; if (enMano) { pendiente = true; return; } vestir(); const app = $('#app'); mesa = null;
  if (vista === 'comida' && (S.yo || A)) { app.replaceChildren(...vistaComida().flat().filter(Boolean)); return; }
  if (!S.yo) { app.replaceChildren(bienvenida()); return; }
  if (vista === 'juntos') { app.replaceChildren(...vistaJuntos().flat().filter(Boolean)); return; }
  const otra = { informes: vistaInformes, plantillas: vistaPlantillas, anio: vistaAnio }[vista]; if (otra) { app.replaceChildren(...otra().flat(Infinity).filter(Boolean)); return; }
  const yo = mio(), ven = visibles(), mo = !ven.length ? 'yo' : modo === 'yo' || ven.includes(modo) ? modo : 'todos';
  const juntos = mo === 'todos' && !edita, quien = mo === 'todos' || mo === 'yo' ? yo : S.gente[mo], otros = juntos ? ven : [];
  const puedo = quien === yo || !!permiso(mo), de = quien === yo ? S.yo : mo; if (!puedo && edita) { edita = false; pasos = []; } if (edita && pincel && !quien.tipos[pincel]) pincel = Object.keys(quien.tipos)[0];
  const punto = (c, t, x = '') => h('span', {}, h('u', { class: x, css: '--c:' + c }), t), carril = h('div', { class: 'panel mesa' });
  const cal = h('section', {}, carril, !edita && !S.vista.n.turnos && h('div', { class: 'ley' }, Object.entries(quien.tipos).map(([c, t]) => punto(deTipo(c, t), t.n)), punto(LIBRE, 'Libre'), otros.map(o => punto(colorDe(o), o, 'franja'))));
  const chips = [...Object.entries(quien.tipos), ['', { n: 'Libre' }]], cuentas = h('div'), titulo = h('button', { class: 'titulo', 'aria-label': 'Ver el año entero', onclick: () => { if (edita) return; vista = 'anio'; pintar(); scrollTo(0, 0); } });
  mesa = { origenes: origenes().length, yo, quien, otros, juntos, ven, de, titulo, cuentas, gente: juntos ? [[S.yo, 'Yo'], ...ven.map(o => [o, o])] : [[de, de]] };
  mesa.car = deslizar(carril, { vecino: d => { const f = new Date(ym[0], ym[1] + d, 1); return unMes(f.getFullYear(), f.getMonth()); }, pasa: d => { const f = new Date(ym[0], ym[1] + d, 1); ym = [f.getFullYear(), f.getMonth()]; sel = null; ponerMes(); luego(contar); }, libre: () => !edita });
  cal.append(!puedo ? h('p', { class: 'nota', css: 'margin:14px 6px 0' }, `Solo puedes ver sus turnos. Para cambiarlos, ${mo} tiene que darte permiso en Juntos.`)
    : edita ? h('div', { class: 'barra' },
      h('div', { class: 'fila', role: 'group', 'aria-label': 'Qué se pone al tocar un día' }, chips.map(([c, t]) => h('button', { class: 'chip' + (pincel === c ? ' on' : ''), 'aria-pressed': String(pincel === c), onclick: () => { pincel = c; pintar(); } }, h('u', { class: 'pt', css: '--c:' + (c ? deTipo(c, t) : LIBRE) }), t.n))),
      h('div', { class: 'fila', css: 'margin-top:10px' }, h('button', { class: 'btn ancho', disabled: !pasos.length, onclick: deshacer }, 'Deshacer'), h('button', { class: 'btn pri ancho', onclick: () => { edita = false; pasos = []; pintar(); } }, 'Hecho')))
    : h('div', { class: 'edi' }, quien === yo && (A?.alarmas || EN_IPHONE) && h('button', { class: 'btn', css: 'width:100%;margin-bottom:8px', onclick: () => A ? A.alarmas() : fichaAlarmas() }, 'Alarmas de cada turno'), h('button', { class: 'btn', css: 'width:100%', onclick: () => { const [uno] = limites(), H = hoy(); semana(de, sel || (delMes(H) === delMes(uno) ? H : uno)); } }, 'Horas de la semana'), h('p', { class: 'nota' }, 'Desliza para pasar de mes y toca un día para verlo entero o añadir algo. Si lo mantienes pulsado, cambias su turno.')));
  if (edita) cal.prepend(h('p', { class: 'nota pista-nota' }, `Elige un turno abajo y toca los días${quien === yo ? '' : ' de ' + mo}, o arrastra el dedo por varios.`));
  else { cal.append(cuentas); cal.prepend(...[filtros()].filter(Boolean)); contar(); }
  const lado = !edita && h('section', {},
    h('h2', {}, 'Añadir turnos'), A ? h('p', { class: 'nota', css: 'margin:0 6px' }, 'Desde una captura, un PDF o un Excel: abajo, en Ajustes › Añadir turnos.') : h('div', { class: 'panel' }, h('p', { class: 'nota', css: 'margin-top:0' }, 'Desde una captura del mes en otra app, como Supershift. La foto no sale de este aparato y antes de guardar lo revisas.'), h('button', { class: 'btn pri', css: 'width:100%', onclick: elegirCaptura }, 'Elegir captura')),
    h('div', { class: 'fila', css: 'margin-top:12px' }, h('button', { class: 'btn ancho', onclick: compartir }, 'Compartir los míos'), h('button', { class: 'btn ancho', onclick: () => pegar() }, 'Añadir a alguien')));
  const ver = !edita && ven.length > 0 && h('div', { class: 'fila ver', role: 'group', 'aria-label': 'De quién es el calendario' }, [['todos', ven.length === 1 ? 'Los dos' : 'Todos'], ['yo', 'Yo'], ...ven.map(o => [o, o])].map(([k, t]) => h('button', { class: 'chip' + (mo === k ? ' on' : ''), 'aria-pressed': String(mo === k), onclick: () => { modo = k; edita = false; pasos = []; pintar(); } }, t))); if (ver) cal.prepend(ver);
  mesa.ahora = h('button', { class: 'ahora', onclick: irHoy }, 'Hoy');
  const flota = !edita && h('div', { class: 'flota' }, mesa.ahora, puedo && h('button', { class: 'lapiz', 'aria-label': quien === yo ? 'Pintar turnos' : 'Pintar los turnos de ' + mo, onclick: () => { edita = true; sel = null; pasos = []; pincel = Object.keys(quien.tipos)[0]; pintar(); } }, trazos('M21.2 6.8a1 1 0 0 0-4-4L3.8 16.2a2 2 0 0 0-.5.8l-1.3 4.4a.5.5 0 0 0 .6.6l4.4-1.3a2 2 0 0 0 .8-.5zM15 5l4 4')),
    (PROPIO || comunes().length > 0) && h('button', { class: 'lapiz mas', 'aria-label': 'Añadir evento o tarea', onclick: () => fichaCosa({ d: sel || (delMes(hoy()) === delMes(limites()[0]) ? hoy() : limites()[0]) }) }, trazos('M12 5v14M5 12h14')));
  app.replaceChildren(...[h('div', { class: 'cab' }, h('h1', {}, titulo), h('button', { class: 'red flecha', 'aria-label': 'Mes anterior', onclick: () => mover(-1) }, '‹'), h('button', { class: 'red flecha', 'aria-label': 'Mes siguiente', onclick: () => mover(1) }, '›'), !edita && h('button', { class: 'red', 'aria-label': 'Buscar', onclick: () => fichaBuscar() }, trazos(DIBUJOS.buscar)), !edita && h('button', { class: 'red', 'aria-label': 'Qué se ve', onclick: fichaVista }, trazos('M21 4h-7M10 4H3M21 12h-9M8 12H3M21 20h-5M12 20H3M14 2v4M8 10v4M16 18v4')), !edita && h('button', { class: 'red', 'aria-label': 'Ajustes', onclick: ajustes }, '⚙')), ...(!edita ? [pestanas()] : []), cal, lado, flota].filter(Boolean));
  ponerMes(); mesa.car.poner(unMes(...ym)); verOtraVez();
}
/** El primer y el último día del mes que se ve. */
const limites = () => [new Date(ym[0], ym[1], 1, 12), new Date(ym[0], ym[1] + 1, 0, 12)].map(N.iso);
function ponerMes() { const [a, m] = ym, H = new Date(); mesa.titulo.replaceChildren(MESES[m], ...(a !== H.getFullYear() ? [h('small', {}, ' ' + a)] : [])); mesa.ahora.hidden = a === H.getFullYear() && m === H.getMonth(); pedir(delMes(limites()[0])); }
function contar() { if (mesa && !edita) mesa.cuentas.replaceChildren(...contador(mesa.gente).filter(Boolean)); }
/** Han llegado cosas de un mes: cambia solo su cuadrícula. Si traen un origen nuevo, hace falta su filtro y se rehace todo. */
function rehacerMes(mes) {
  if (!mesa || trazo) return; if (enMano) { pendiente = true; return; } if (origenes().length !== mesa.origenes) return pintar();
  if (mes === delMes(limites()[0])) mesa.car.poner(unMes(...ym)); else mesa.car.olvidar();
}
/** La cuadrícula de un mes, con sus gestos. */
function unMes(a, m) {
  const { yo, quien, otros, juntos, ven, de } = mesa, V = S.vista, H = hoy(), uno = N.iso(new Date(a, m, 1, 12)), hueco = (N.fecha(uno).getDay() + 6) % 7, n = new Date(a, m + 1, 0).getDate(), turnos = edita || !V.n.turnos, fies = V.f ? { ...N.festivos(a), ...V.x } : {}; pedir(delMes(uno));
  const rej = h('div', { class: 'rej cal' }, [...'LMXJVSD'].map(x => h('span', {}, x)), Array.from({ length: hueco }, (_, i) => h('span', { class: 'nada' }, !i && V.w && h('s', {}, N.numSemana(uno)))));
  const celda = k => {
    const lun = (N.fecha(k).getDay() + 6) % 7, libran = turnos && juntos && ven.length > 0 && V.l && [yo, ...otros.map(o => S.gente[o])].every(p => N.sabe(p, k) && !p.dias[k]), ev = eventosDe(k), caben = ev.length > 3 ? 2 : 3;
    const di = p => diTurno(p, k), nota = yo.notas?.[k];
    const dice = [largo(k), fies[k], di(quien), libran && 'Libráis a la vez', ...otros.map(o => di(S.gente[o]) && `${o}: ${di(S.gente[o])}`), nota && 'Con nota', ...ev.map(e => `${e.x}, ${nombreDe(e.src)}`)].filter(Boolean).join('. ');
    return h('button', { class: 'dia' + (k === H ? ' hoy' : '') + (k === sel ? ' sel' : '') + (lun > 4 ? ' finde' : '') + (fies[k] ? ' fiesta' : '') + (nota ? ' nota-dia' : ''), 'aria-label': dice, 'data-d': k, onclick: e => tocar(k, e) }, h('i', {}, Number(k.slice(8))), V.w && lun === 0 && h('s', { 'aria-hidden': 'true' }, N.numSemana(k)),
      h('span', { class: 'filas', 'aria-hidden': 'true' }, turnos && (libran ? h('u', { class: 'todos' }, h('b', {}, otros.length > 1 ? 'Todos' : 'Los dos')) : [bloque(quien, k), ...otros.slice(0, 2).map(o => bloque(S.gente[o], k, colorDe(o)))].flat()), ev.slice(0, caben).map(e => h('em', { class: (e.src === 'yo' || e.src === 'movil' ? 'per' : 'com') + (e.t === 'tarea' ? ' tar' : '') + (e.ok ? ' ya' : ''), css: '--c:' + colorOrigen(e.src) }, e.x)), ev.length > caben && h('em', { class: 'mas' }, `y ${ev.length - caben} más`)));
  };
  for (let d = 1; d <= n; d++) rej.append(celda(N.iso(new Date(a, m, d, 12)))); for (let i = (hueco + n) % 7; i && i < 7; i++) rej.append(h('span', { class: 'nada' }));
  gestos(rej, de, celda); if (edita) rej.classList.add('pinta'); return rej;
}
/** Un turno en su día: la entrada encima y la salida debajo. El de otra persona lleva su franja al lado. Sin horas, su nombre. */
function bloque(p, k, franja) {
  if (!p.dias[k] && !N.sabe(p, k)) return null; const s = N.segundo(p, k);
  const uno = (c, q) => { const t = p.tipos[c], x = c && N.horas(q), z = c ? deTipo(c, t) : LIBRE, f = i => String(x[i]).padStart(2, '0') + ':' + String(x[i + 1]).padStart(2, '0');
  return h('u', { class: franja ? 'otra' : '', css: `--c:${z};--k:${tinta(z)}` + (franja ? ';--f:' + franja : '') }, h('b', {}, !c ? 'Libre' : x ? f(0) : t?.n || c), x && h('small', {}, f(2))); };
  return s ? [uno(p.dias[k], N.hora(p, k)), uno(s.c, s.h)] : uno(p.dias[k], N.hora(p, k));
}
const hasta = p => { const u = Object.keys(p.dias).sort().pop(); return u ? 'Hasta el ' + largo(u).replace(/^\S+ /, '') : 'Sin turnos'; };
function mover(d) { if (mesa) mesa.car.ir(d); }
function irHoy() { const f = new Date(), d = (f.getFullYear() - ym[0]) * 12 + f.getMonth() - ym[1]; if (Math.abs(d) === 1) return mover(d); ym = [f.getFullYear(), f.getMonth()]; sel = null; pintar(); }
/** Resalta el día abierto sin rehacer el mes. */
function marcarSel() { for (const e of document.querySelectorAll('.cal .sel')) e.classList.remove('sel'); $(`.cal [data-d="${sel}"]`)?.classList.add('sel'); luego(contar); }
let pulsado = false;
function tocar(k, e) {
  // Editando, los días se ponen al apoyar el dedo; aquí solo llega el teclado.
  if (edita) { if (e.detail === 0) { empezar(e.currentTarget); acabar(); } return; }
  if (pulsado) { pulsado = false; return; } verDia(k);
}
/** Escribe varios días de alguien: los míos aquí, y los de otro por el grupo. */
function aplicar(n, l) { for (const [d, c, x, y] of l) N.pon(S.gente[n], d, c, x, y); if (n === S.yo) guardar(n); else return cambiarle(n, l); }
function empezar(b) { trazo = { ...b.parentNode.gesto, antes: {}, c: pincel }; marcar(b); }
function marcar(b) {
  const k = b.dataset.d, p = S.gente[trazo.n]; if (k in trazo.antes) return; trazo.antes[k] = [p.dias[k] || '', (p.horas || {})[k] || '', p.dos?.[k] || null]; N.pon(p, k, trazo.c);
  const x = trazo.celda(k); b.className = x.className; b.setAttribute('aria-label', x.getAttribute('aria-label')); b.replaceChildren(...x.childNodes);
}
function acabar() {
  const { n, antes, c } = trazo, l = Object.entries(antes).filter(([, [a, x]]) => a !== c || x); trazo = null;
  if (l.length) { pasos.push([n, l.map(([d, [a, x, y]]) => [d, a, x, y])]); aplicar(n, l.map(([d]) => [d, c, ''])); } pintar();
}
function deshacer() { const u = pasos.pop(); if (u) aplicar(...u); pintar(); }
/** Editando, el dedo pinta días. Sin editar, mantener pulsado abre la ficha del día. */
function gestos(rej, n, celda) {
  rej.gesto = { n, celda }; let t = 0, x0 = 0, y0 = 0; const nada = () => clearTimeout(t);
  rej.addEventListener('pointerdown', e => {
    const b = e.target.closest('.dia'); if (!b || e.button) return; x0 = e.clientX; y0 = e.clientY; pulsado = false;
    if (edita) { if (trazo) return; if (b.hasPointerCapture?.(e.pointerId)) b.releasePointerCapture(e.pointerId); empezar(b); trazo.id = e.pointerId; const sigue = v => { if (v.pointerId !== trazo?.id) return; const p = Math.ceil(Math.hypot(v.clientX - x0, v.clientY - y0) / 12) || 1; for (let i = 1; i <= p; i++) { const o = document.elementFromPoint(x0 + (v.clientX - x0) * i / p, y0 + (v.clientY - y0) * i / p)?.closest('.dia'); if (o && rej.contains(o)) marcar(o); } x0 = v.clientX; y0 = v.clientY; }, fin = v => { if (v.pointerId !== trazo?.id) return; removeEventListener('pointermove', sigue); removeEventListener('pointerup', fin); removeEventListener('pointercancel', fin); acabar(); }; addEventListener('pointermove', sigue); addEventListener('pointerup', fin); addEventListener('pointercancel', fin); return; }
    nada(); t = setTimeout(() => { pulsado = true; fichaDia(b.dataset.d); }, 480);
  });
  rej.addEventListener('pointermove', e => { if (Math.hypot(e.clientX - x0, e.clientY - y0) > 10) nada(); }); for (const v of ['pointerup', 'pointercancel', 'pointerleave']) rej.addEventListener(v, nada);
  rej.addEventListener('contextmenu', e => e.preventDefault());
}
/** Un solo día: qué turno y, si hace falta, sus propias horas. */
function fichaDia(k, vuelve) {
  const otros = visibles().filter(o => permiso(o)); let n = modo !== 'yo' && otros.includes(modo) ? modo : S.yo, c, c2 = '', av, caja = h('div');
  const [l1, a] = campo('Entra', { type: 'time', onchange: () => av?.pinta() }), [l2, b] = campo('Sale', { type: 'time' }), [l3, a2] = campo('Entra', { type: 'time' }), [l4, b2] = campo('Sale', { type: 'time' }), pone = (x, i = a, j = b) => { const v = N.horas(x); i.value = hhmm(v, 0); j.value = hhmm(v, 2); };
  const chip = (t, on, f, x) => h('button', { class: 'chip' + (on ? ' on' : ''), 'aria-pressed': String(on), onclick: f }, x, t), de = x => { n = x; c = S.gente[n].dias[k] || ''; pone(N.hora(S.gente[n], k)); const s = N.segundo(S.gente[n], k); c2 = s?.c || ''; pone(s?.h, a2, b2); av = n === S.yo && AVISA && k >= hoy() ? editorTurno(k, () => c ? a.value : '', () => !!c) : null; pinta(); };
  const pinta = () => { const p = S.gente[n]; caja.replaceChildren(...[otros.length > 0 && h('div', { class: 'fila', role: 'group', 'aria-label': 'De quién', css: 'margin-bottom:12px' }, [[S.yo, 'Yo'], ...otros.map(o => [o, o])].map(([o, t]) => chip(t, n === o, () => de(o)))),
    h('div', { class: 'fila', role: 'group', 'aria-label': 'Turno' }, Object.entries(p.tipos).map(([q, t]) => chip(t.n, c === q, () => { c = q; pone(t.h); pinta(); }, letra(q, t))), chip('Libre', !c, () => { c = c2 = ''; pinta(); }), !Object.values(p.tipos).some(t => t.n === 'Extra') && n === S.yo && chip('Otro horario', false, () => { const q = [...'EXOZYWVUKJHGFDBACILMNPQRST'].find(x => !p.tipos[x]); if (!q) return avisar('No quedan letras libres. Quita algún turno en Plantillas.'); p.tipos[q] = { n: 'Extra', h: '' }; c = q; pone(''); pinta(); a.focus(); })),
    c && h('div', { class: 'horas' }, l1, l2), c && h('p', { class: 'nota' }, 'Si cambias las horas, valen solo para este día.'),
    c && (c2 ? h('div', {}, h('h2', {}, 'Segundo turno'), h('div', { class: 'fila', role: 'group', 'aria-label': 'Segundo turno' }, Object.entries(p.tipos).map(([q, t]) => chip(t.n, c2 === q, () => { c2 = q; pone(t.h, a2, b2); pinta(); }, letra(q, t))), chip('Quitar', false, () => { c2 = ''; pinta(); })), h('div', { class: 'horas' }, l3, l4), n === S.yo && AVISA && h('p', { class: 'nota' }, 'La alarma del turno es la del primero. Para el segundo, añade un aviso aquí abajo.'))
      : h('button', { class: 'btn', css: 'width:100%;margin-top:10px', onclick: () => { c2 = Object.keys(p.tipos).find(q => q !== c) || c; pone(p.tipos[c2]?.h, a2, b2); pinta(); } }, 'Añadir un segundo turno')), av?.caja].filter(Boolean)); av?.pinta(); }; de(n);
  hoja(h('h2', {}, largo(k)[0].toUpperCase() + largo(k).slice(1)), caja, h('div', { class: 'fila', css: 'margin-top:14px' }, h('button', { class: 'btn ancho', onclick: () => vuelve ? verDia(k) : cerrar() }, 'Cancelar'), h('button', { class: 'btn pri ancho', onclick: () => {
    if (c && !a.value !== !b.value) return avisar('Pon la hora de entrada y la de salida.'); if (c && a.value && a.value === b.value) return avisar('La entrada y la salida son la misma hora.'); if (c && c2 && (!a2.value !== !b2.value || a2.value && a2.value === b2.value)) return avisar('Revisa las horas del segundo turno.'); const avs = av; if (avs && avs.leer() === undefined) return;
    const de2 = (i, j) => i.value ? [i, j].map(q => q.value.replace(/^0/, '')).join(' a ') : '', x = c ? de2(a, b) : ''; cerrar(); aplicar(n, [[k, c, x === (S.gente[n].tipos[c] || {}).h ? '' : x, c && c2 ? { c: c2, h: de2(a2, b2) } : null]]); const bien = !avs || avs.guarda(); pintar(); if (avs?.nueva) { fichaAlarmas(); avisar('Guardada. Mándalas ahora al Reloj.'); } else if (vuelve && bien) verDia(k);
  } }, 'Guardar')));
}

function hoja(...c) { dia = null; const d = $('#hoja'); d.replaceChildren(...c.flat(Infinity).filter(Boolean)); if (!d.open) d.showModal(); d.scrollTop = 0; }
const cerrar = () => $('#hoja').close();
const campo = (t, at) => { const i = h('input', { type: 'text', autocomplete: 'off', ...at }); return [h('label', {}, t, i), i]; };

function bienvenida() {
  const [l, i] = campo('¿Cómo te llamas? Así te verán los demás.', { maxlength: 30 });
  const ir = () => { const n = N.limpio(i.value); if (!n) return i.focus(); S.yo = n; if (!mio()) S.gente[n] = { nombre: n, tipos: N.TIPOS(), dias: {}, resto: [] }; guardar(n); pintar(); recibir(); };
  i.addEventListener('keydown', e => { if (e.key === 'Enter') ir(); });
  return h('section', {}, h('div', { class: 'cab' }, h('h1', {}, APP)), h('div', { class: 'panel' }, l, h('button', { class: 'btn pri', css: 'width:100%', onclick: ir }, 'Empezar'), h('p', { class: 'nota' }, A ? 'Se guarda como una nota en tu carpeta.' : 'Se guarda solo en este aparato. Sin cuentas.'), IPHONE && h('p', { class: 'nota' }, 'Antes de empezar: toca Compartir y «Añadir a pantalla de inicio», y ábrela desde ahí. Si no, Safari puede borrar tus turnos.')));
}

async function compartir() {
  const c = N.codigo(mio(), hoy()), base = A ? A.base() : location.protocol.startsWith('http') ? location.origin + location.pathname : '';
  const texto = base ? base + '#t=' + c : 'RONIN-TURNOS:' + c;
  if (A) return A.compartir('Mis turnos. ' + (base ? '' : 'Cópialo entero y pégalo en Ban, «Añadir a alguien»:\n') + texto);
  if (navigator.share) { try { await navigator.share(base ? { title: 'Mis turnos', url: texto } : { text: texto }); return; } catch (e) { if (e.name === 'AbortError') return; } }
  try { await navigator.clipboard.writeText(texto); avisar('Copiado. Pégalo en un mensaje.'); } catch (e) { hoja(h('h2', {}, 'Copia este enlace'), h('textarea', { rows: 5, readonly: true }, texto), h('button', { class: 'btn', onclick: cerrar }, 'Cerrar')); }
}
function pegar(s = '') {
  const t = h('textarea', { rows: 4, 'aria-label': 'Enlace o código' }); t.value = s;
  hoja(h('h2', {}, 'Añadir a alguien'), h('p', { class: 'nota' }, 'Pega el enlace o el código que te haya mandado. Si ya la tienes, se actualiza.'), t,
    h('div', { class: 'fila', css: 'margin-top:12px' }, h('button', { class: 'btn ancho', onclick: cerrar }, 'Cancelar'), h('button', { class: 'btn pri ancho', onclick: () => { const u = G.leerEnlace(t.value); u && J.activo() ? entrar(u, t.value.trim()) : sumar(N.descifrar(t.value)); } }, 'Añadir')));
}
/** Enseña quién es antes de guardar nada. */
function sumar(p) {
  if (!p) return avisar('Eso no es un código de turnos.');
  if (p.nombre === S.yo) return avisar('Son los tuyos: compártelos con otra persona.');
  const ya = S.gente[p.nombre];
  hoja(h('h2', {}, (ya ? 'Actualizar a ' : 'Añadir a ') + p.nombre), h('p', { class: 'nota' }, `${Object.keys(p.dias).length} días con turno. ${hasta(p)}.`), IPHONE && h('p', { class: 'nota' }, 'Si ya tienes la página en la pantalla de inicio, cancela, copia el enlace del mensaje y pégalo allí, en «Añadir a alguien».'),
    h('div', { class: 'fila', css: 'margin-top:12px' }, h('button', { class: 'btn ancho', onclick: cerrar }, 'Cancelar'), h('button', { class: 'btn pri ancho', onclick: () => {
      S.gente[p.nombre] = N.juntar(ya, p); S.ocultos = S.ocultos.filter(x => x !== p.nombre); guardar(p.nombre); cerrar(); pintar(); avisar('Guardado.');
    } }, ya ? 'Actualizar' : 'Añadir')));
}
function quitar(k) {
  hoja(h('h2', {}, '¿Quitar a ' + k + '?'), h('p', { class: 'nota' }, 'Se borran sus turnos de aquí. Para dejar de verlos sin borrarlos, usa el interruptor.'),
    h('div', { class: 'fila', css: 'margin-top:12px' }, h('button', { class: 'btn ancho', onclick: cerrar }, 'Cancelar'), h('button', { class: 'btn pri ancho', onclick: () => { if (A && !A.borrar(k)) { cerrar(); return avisar('No se ha podido borrar.'); } delete S.gente[k]; S.ocultos = S.ocultos.filter(x => x !== k); guardar(); cerrar(); pintar(); } }, 'Quitar')));
}
/** Un enlace compartido llega en la parte de la dirección que nunca se manda al servidor. */
function recibir() { const m = location.hash, u = J.activo() && G.leerEnlace(m); if (!S.yo || !u && !m.startsWith('#t=')) return; const todo = location.href; history.replaceState(null, '', location.pathname + location.search); u ? entrar(u, todo) : sumar(N.descifrar(m)); }

function elegirCaptura() { const i = h('input', { type: 'file', accept: 'image/*', hidden: true }); i.addEventListener('change', () => { if (i.files[0]) leerCaptura(i.files[0]); i.remove(); }); document.body.append(i); i.click(); }
async function leerCaptura(f) {
  const p = h('p', { class: 'nota', role: 'status' }, 'La primera vez tarda un poco más, porque baja el lector (unos 5 MB).'); let sigue = true;
  hoja(h('h2', {}, 'Leyendo la captura'), p, h('button', { class: 'btn', onclick: () => { sigue = false; cerrar(); } }, 'Cancelar'));
  try {
    const { l, ancho } = await Captura.palabras(f, x => { p.textContent = `Leyendo, ${Math.round(x * 100)} %`; }); if (!sigue) return;
    const r = Captura.leer(l, mio().tipos, hoy(), ancho); if (!r) throw new Error('No encuentro un mes con turnos en esa imagen. Tiene que verse el mes entero, con los números de los días.'); revisar(r);
  } catch (e) { console.warn(e); if (sigue) hoja(h('h2', {}, 'No he podido leerla'), h('p', { class: 'nota' }, e.message || 'Prueba con otra captura.'), h('div', { class: 'fila' }, h('button', { class: 'btn ancho', onclick: cerrar }, 'Cerrar'), h('button', { class: 'btn pri ancho', onclick: () => { cerrar(); elegirCaptura(); } }, 'Elegir otra'))); }
}
/** Lo leído, para corregirlo tocando cada día. Hasta «Guardar» no cambia nada. */
function revisar(r) {
  const claves = Object.keys(r.tipos).filter(c => mio().tipos[c] || Object.values(r.dias).includes(c)), nuevos = claves.filter(c => !mio().tipos[c]), nombres = Object.fromEntries(nuevos.map(c => [c, h('input', { type: 'text', maxlength: 20, value: r.tipos[c].n, 'aria-label': 'Nombre del turno de ' + r.tipos[c].h })]));
  const caja = h('div'), cuenta = h('p', { class: 'nota' }), pinta = () => {
    const n = new Date(r.a, r.m + 1, 0).getDate(), hueco = (new Date(r.a, r.m, 1, 12).getDay() + 6) % 7, ir = d => { const f = new Date(r.a, r.m + d, 1); r.a = f.getFullYear(); r.m = f.getMonth(); pinta(); };
    caja.replaceChildren(h('div', { class: 'mes' }, r.dudoso && h('button', { class: 'red', 'aria-label': 'Mes anterior', onclick: () => ir(-1) }, '‹'), h('b', {}, MESES[r.m] + ' ' + r.a), r.dudoso && h('button', { class: 'red', 'aria-label': 'Mes siguiente', onclick: () => ir(1) }, '›')),
      h('div', { class: 'rej' }, [...'LMXJVSD'].map(x => h('span', {}, x)), Array.from({ length: hueco }, () => h('span')), Array.from({ length: n }, (_, i) => { const d = i + 1, c = r.dias[d]; return h('button', { class: 'dia', 'aria-label': `${d}, ${c ? nombreTipo(r, c) : c === '' ? 'Libre' : 'sin leer'}`, onclick: () => { const o = [...claves, '']; r.dias[d] = o[(o.indexOf(c ?? '') + 1) % o.length]; pinta(); caja.querySelectorAll('.dia')[i].focus(); } }, h('i', {}, d), c ? letra(c) : c == null && h('span', { class: 'let duda', 'aria-hidden': 'true' }, '?')); })));
    const v = Object.entries(r.dias).filter(([d]) => d <= n), falta = n - v.length; cuenta.textContent = `Toca un día para cambiarlo. ${v.filter(x => x[1]).length} con turno y ${v.filter(x => !x[1]).length} libres.` + (falta ? ` Los marcados con «?» no los he leído y se quedan como los tenías.` : '');
  }; pinta();
  hoja(h('h2', {}, 'Revisa el mes'), r.dudoso && h('p', { class: 'nota' }, 'No he podido leer qué mes es. Ponlo con las flechas.'), caja, cuenta, nuevos.length > 0 && [h('h2', {}, 'Turnos nuevos'), nuevos.map(c => h('div', { class: 'it' }, letra(c), h('div', {}, nombres[c], h('small', {}, r.tipos[c].h))))],
    h('div', { class: 'fila', css: 'margin-top:14px' }, h('button', { class: 'btn ancho', onclick: cerrar }, 'Cancelar'), h('button', { class: 'btn pri ancho', onclick: () => {
      const yo = mio(), n = new Date(r.a, r.m + 1, 0).getDate(); for (const c of nuevos) if (Object.values(r.dias).includes(c)) yo.tipos[c] = { n: nombres[c].value.replace(/,/g, ' ').trim() || r.tipos[c].n, h: r.tipos[c].h };
      for (const [d, c] of Object.entries(r.dias)) if (d <= n) { const k = N.iso(new Date(r.a, r.m, d, 12)); if (c !== (yo.dias[k] || '')) N.pon(yo, k, c); }
      ym = [r.a, r.m]; sel = null; guardar(S.yo); cerrar(); pintar(); avisar('Guardado.');
    } }, 'Guardar')));
}

function ajustes() {
  const yo = mio();
  hoja(h('h2', {}, 'Ajustes'), h('div', { class: 'fila' }, h('button', { class: 'btn ancho', onclick: () => { cerrar(); irPlantillas('turnos'); } }, 'Mis turnos'), h('button', { class: 'btn ancho', onclick: () => { cerrar(); irPlantillas('rotas'); } }, 'Mis rotaciones')),
    h('h2', {}, 'Guardar o imprimir'), h('p', { class: 'nota' }, 'El mes o el año en una hoja, para guardarla en PDF o mandarla.'), h('button', { class: 'btn', onclick: () => fichaPapel() }, 'Hacer la hoja'),
    h('h2', {}, 'Calendario del móvil'), h('p', { class: 'nota' }, 'Un archivo con tus turnos desde hoy, para abrirlo con el calendario. Si luego cambias algo, hay que pasarlo otra vez.'), h('button', { class: 'btn', onclick: () => archivo('turnos.ics', N.ics(yo, hoy())) }, 'Pasar al calendario'),
    !A && [h('h2', {}, 'Aspecto'), h('div', { class: 'fila' }, [['classic', 'Clásico'], ['glass', 'Glass'], ['ronin', 'Ronin']].map(([k, t]) => h('button', { class: 'chip' + (S.tema === k ? ' on' : ''), 'aria-pressed': String(S.tema === k), onclick: () => { S.tema = k; guardar(); pintar(); ajustes(); } }, t))),
      h('div', { class: 'fila', css: 'margin-top:14px;gap:14px' }, ACENTOS.map(([t, c]) => h('button', { class: 'col', css: '--c:' + c, 'aria-label': t, 'aria-pressed': String(S.color === c), onclick: () => { S.color = c; guardar(); pintar(); ajustes(); } })))],
    h('h2', {}, 'Acerca de'), h('p', { class: 'nota' }, APP + ' 1.11 · S3V3N · 93 Ronins. Letras: Space Grotesk y Noto Serif JP (OFL). Iconos: Lucide (ISC). QR: Kazuhiko Arase (MIT). Lector: Tesseract.js (Apache 2.0).'), h('button', { class: 'btn', css: 'width:100%;margin-top:6px', onclick: cerrar }, 'Cerrar'));
}
function archivo(n, s) {
  if (A) return A.archivo(n, s);
  const u = URL.createObjectURL(new Blob([s], { type: 'text/calendar' })), a = h('a', { href: u, download: n }); document.body.append(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(u), 60000);
}

/** La app Tareas la llama al volver a primer plano: la carpeta puede haber cambiado. */
window.refrescar = () => { if (!$('#hoja').open) { cargar(); cargarComida(); pintar(); poner(); } };
/** Vuelve a mirar las notas y solo rehace la página si algo ha cambiado. */
function ponerAlDia() {
  if (!A || $('#hoja').open || trazo || enMano) return; const d = A.leer(), c = A.comida?.(), otro = d !== crudo, come = c && !tocados.size && !guardando && JSON.stringify(JSON.parse(c).archivos) !== crudaComida; if (otro) cargar(d); if (come) cargarComida(c); if (otro || come) pintar(); if (vista === 'turnos' && mesa) for (const i of [-1, 0, 1]) pedir(delMes(N.iso(new Date(ym[0], ym[1] + i, 1, 12))), true);
}
/** La app cambia de parte sin recargar la página. Primero se ve lo que había y luego se mira si hay algo nuevo. */
window.irA = q => {
  if ($('#hoja').open) cerrar(); const antes = vista, pinta = q === 'pintar' && S.yo; if (q === 'comida') vista = 'comida'; else if (vista === 'comida' || pinta) vista = 'turnos'; const editaba = edita; edita = false; if (pinta) { edita = true; modo = 'yo'; pasos = []; pincel = Object.keys(mio().tipos)[0]; }
  if (antes !== vista || editaba !== edita) { pintar(); scrollTo(0, 0); } if (q === 'comida') { const t = A.pendiente?.(); if (t) recibirComida(t); } clearTimeout(alDia); alDia = setTimeout(() => { ponerAlDia(); if (Date.now() - traido > 30000) poner(); }, 300);
};
let alDia;
$('#hoja').addEventListener('close', () => { dia = null; document.body.append(AVISO); });
// Solo cierra si el dedo se apoyó fuera: al soltar tras abrirla con un toque largo, no.
let apoyo = null; addEventListener('pointerdown', e => { apoyo = e.target; }, true); $('#hoja').addEventListener('click', e => { if (e.target.id === 'hoja' && apoyo === e.target) cerrar(); });
{ const d = new Date(); ym = [d.getFullYear(), d.getMonth()]; }
cargar();
window.addEventListener('hashchange', recibir);
window.addEventListener('storage', e => { if (e.key === 'turnos' || e.key === 'comida') refrescar(); });
if (!A && 'serviceWorker' in navigator && location.protocol === 'https:') navigator.serviceWorker.register('sw.js');
