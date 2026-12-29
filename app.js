'use strict';
// Turnos: la misma página en Android (dentro de Tareas), en el iPhone y en el PC. Dentro de Tareas los datos son notas de Obsidian; fuera, se quedan en este navegador.
const N = Nucleo, A = window.Android, MESES = ['Enero', 'Febrero', 'Marzo', 'Abril', 'Mayo', 'Junio', 'Julio', 'Agosto', 'Septiembre', 'Octubre', 'Noviembre', 'Diciembre'];
const DIAS = ['domingo', 'lunes', 'martes', 'miércoles', 'jueves', 'viernes', 'sábado'];
const ACENTOS = [['Rojo Kappa', '#e0484f'], ['Bermellón', '#e2342a'], ['Naranja', '#f08a24'], ['Oro', '#d9a441'], ['Jade', '#4fae7b'], ['Agua', '#80d4d9'], ['Azul', '#3b8ff0'], ['Hueso', '#d9d9de']];
const COLORES = ['#80d4d9', '#d9a441', '#4fae7b', '#c58af0', '#f08a24', '#3b8ff0', '#f59ac0'];
const $ = s => document.querySelector(s);
/** Elemento con texto seguro: lo que escriben otros nunca entra como HTML. */
function h(tag, at = {}, ...hijos) {
  const e = document.createElement(tag);
  for (const [k, v] of Object.entries(at)) if (k.startsWith('on')) e.addEventListener(k.slice(2), v); else if (k === 'css') e.style.cssText = v; else if (v != null && v !== false) e.setAttribute(k, v === true ? '' : v);
  e.append(...hijos.flat().filter(x => x != null && x !== false)); return e;
}

// En el iPhone, Safari y la app de la pantalla de inicio guardan cada uno lo suyo, y Safari borra lo que no se abre en unos días.
const IPHONE = !A && /iPhone|iPad|iPod/.test(navigator.userAgent) && !navigator.standalone;
let S = { yo: '', gente: {}, ocultos: [], tema: 'glass', color: '#e0484f' }, ym, pincel = 'ver', sel = null, vista = 'turnos', modo = 'todos';
const hoy = () => N.iso(new Date());
const mio = () => S.gente[S.yo];

function cargar() {
  if (A) {
    const d = JSON.parse(A.leer()); S.yo = d.yo; S.tema = d.tema; S.color = d.color; S.opaco = d.opaco; S.ocultos = d.ocultos || []; S.gente = {}; if (d.error) avisar(d.error);
    for (const [f, md] of Object.entries(d.archivos)) S.gente[f] = N.leer(md, f);
  } else {
    let d = null; try { d = JSON.parse(localStorage.getItem('turnos')); } catch (e) { }
    if (d) { S = { ...S, ...d }; for (const k in S.gente) S.gente[k] = N.leer(S.gente[k], k); }
  }
  if (S.yo && !mio()) S.gente[S.yo] = { nombre: S.yo, tipos: N.TIPOS(), dias: {}, resto: [] };
}
/** Guarda lo de una persona (o solo los ajustes, sin nombre). */
function guardar(quien) {
  if (quien === S.yo && J.activo()) setTimeout(poner, 1500);
  if (A) { A.ajustes(S.yo, JSON.stringify(S.ocultos)); if (quien && !A.guardar(quien, N.escribir(S.gente[quien]))) { avisar('La nota ha cambiado fuera de aquí o no se puede guardar. Se ha vuelto a leer.'); cargar(); pintar(); } return; }
  const g = {}; for (const k in S.gente) g[k] = N.escribir(S.gente[k]);
  try { localStorage.setItem('turnos', JSON.stringify({ yo: S.yo, ocultos: S.ocultos, tema: S.tema, color: S.color, gente: g })); } catch (e) { avisar('El navegador no deja guardar.'); }
}
// Con una hoja abierta, lo que está fuera de ella queda debajo: el aviso va dentro. Cuanto más largo, más tiempo se ve.
let reloj; const AVISO = $('#aviso'); function avisar(t) { const d = $('#hoja'); (d.open ? d : document.body).append(AVISO); AVISO.textContent = t; AVISO.classList.add('ver'); clearTimeout(reloj); reloj = setTimeout(() => AVISO.classList.remove('ver'), Math.max(3500, t.length * 70)); }
// Dentro de Tareas, «vh» puede valer cero y la hoja salía aplastada: se usa el alto de verdad, también con el teclado abierto.
const medir = () => { if (innerHeight > 0) document.documentElement.style.setProperty('--alto', innerHeight + 'px'); }; addEventListener('resize', medir); medir();

function vestir() {
  const r = document.documentElement; r.dataset.t = S.tema; r.style.setProperty('--a', S.color); if (S.opaco != null) r.style.setProperty('--opaco', S.opaco + '%');
  const l = [1, 3, 5].map(i => parseInt(S.color.slice(i, i + 2), 16) / 255).map(v => v <= .03928 ? v / 12.92 : ((v + .055) / 1.055) ** 2.4); const y = .2126 * l[0] + .7152 * l[1] + .0722 * l[2];
  r.style.setProperty('--ta', (y + .05) / .0537 >= 1.05 / (y + .05) ? '#0c0c0e' : '#fff');
}
// Nadie sale con un color parecido al tuyo.
const colorDe = n => { const v = c => [1, 3, 5].map(i => parseInt(c.slice(i, i + 2), 16)), a = v(S.color), l = COLORES.filter(c => v(c).reduce((s, x, i) => s + Math.abs(x - a[i]), 0) > 130); return l[Object.keys(S.gente).filter(k => k !== S.yo).sort().indexOf(n) % l.length]; };
const visibles = () => Object.keys(S.gente).filter(k => k !== S.yo && !S.ocultos.includes(k)).sort();
const nombreTipo = (p, c) => { const t = p.tipos[c]; return t ? t.n + (t.h ? ', ' + t.h : '') : c; };
const largo = d => { const f = N.fecha(d); return `${DIAS[f.getDay()]} ${f.getDate()} de ${MESES[f.getMonth()].toLowerCase()}`; };
const letra = c => h('span', { class: 'let ' + c, 'aria-hidden': 'true' }, c);

function pintar() {
  vestir(); const app = $('#app');
  if (!S.yo) { app.replaceChildren(bienvenida()); return; }
  if (vista === 'juntos') { app.replaceChildren(...vistaJuntos().flat().filter(Boolean)); return; }
  const yo = mio(), ven = visibles(), mo = !ven.length ? 'yo' : modo === 'yo' || ven.includes(modo) ? modo : 'todos';
  const juntos = mo === 'todos', quien = juntos || mo === 'yo' ? yo : S.gente[mo], [a, m] = ym, primero = new Date(a, m, 1, 12), hueco = (primero.getDay() + 6) % 7, n = new Date(a, m + 1, 0).getDate(), otros = juntos ? ven : [], H = hoy();
  const rej = h('div', { class: 'rej' }, [...'LMXJVSD'].map(x => h('span', {}, x)), Array.from({ length: hueco }, () => h('span')));
  for (let d = 1; d <= n; d++) {
    const k = N.iso(new Date(a, m, d, 12)), c = quien.dias[k], libran = juntos && [yo, ...otros.map(o => S.gente[o])].every(p => N.sabe(p, k) && !p.dias[k]), q = otros.filter(o => S.gente[o].dias[k]);
    const dice = [largo(k), c && nombreTipo(quien, c), libran && 'Libráis a la vez', ...q.map(o => `${o}: ${nombreTipo(S.gente[o], S.gente[o].dias[k])}`)].filter(Boolean).join('. ');
    rej.append(h('button', { class: 'dia' + (k === H ? ' hoy' : '') + (k === sel ? ' sel' : '') + (juntos ? ' dos' : '') + (libran ? ' libran' : ''), 'aria-label': dice, 'data-d': k, onclick: () => tocar(k) }, h('i', {}, d),
      juntos ? h('span', { class: 'filas', 'aria-hidden': 'true' }, libran ? h('em', {}, 'Libres') : [[S.yo, 'var(--a)'], ...otros.slice(0, 2).map(o => [o, colorDe(o)])].map(([o, x]) => { const p = S.gente[o], t = p.dias[k]; return h('u', { class: t ? '' : 'nada', css: '--c:' + x }, t ? entra(p, t) : ''); })) : c && letra(c)));
  }
  const cal = h('section', {}, h('div', { class: 'panel' },
    h('div', { class: 'mes' }, h('button', { class: 'red', 'aria-label': 'Mes anterior', onclick: () => mover(-1) }, '‹'), h('b', {}, MESES[m] + (a === new Date().getFullYear() ? '' : ' ' + a)), h('button', { class: 'red', 'aria-label': 'Mes siguiente', onclick: () => mover(1) }, '›')), rej),
    h('div', { class: 'ley' }, juntos ? h('span', {}, h('u', { css: '--c:var(--a)' }), 'Yo') : Object.entries(quien.tipos).map(([c, t]) => h('span', {}, letra(c), t.n)), otros.map(o => h('span', {}, h('u', { css: '--c:' + colorDe(o) }), o))),
    sel && detalle(sel));
  const puedo = quien === yo || permiso(mo); if (!puedo || pincel && pincel !== 'ver' && !quien.tipos[pincel]) pincel = 'ver';
  const op = [['ver', 'Ver'], ...Object.entries(quien.tipos).map(([c, t]) => [c, t.n]), ['', 'Libre']];
  const lado = h('section', {}, h('h2', {}, quien === yo ? 'Al tocar un día' : 'Al tocar un día de ' + mo), !puedo ? h('p', { class: 'nota', css: 'margin:0 6px' }, `Solo puedes ver sus turnos. Para cambiarlos, ${mo} tiene que darte permiso en Juntos.`) : h('div', { class: 'fila', role: 'group', 'aria-label': 'Qué se pone al tocar un día' }, op.map(([c, t]) => h('button', { class: 'chip' + (pincel === c ? ' on' : ''), 'aria-pressed': String(pincel === c), onclick: () => { pincel = c; if (c !== 'ver') sel = null; pintar(); } }, t))),
    h('h2', {}, 'Añadir turnos'), A ? h('p', { class: 'nota', css: 'margin:0 6px' }, 'Desde una captura, un PDF o un Excel: abajo, en Ajustes › Añadir turnos.') : h('div', { class: 'panel' }, h('p', { class: 'nota', css: 'margin-top:0' }, 'Desde una captura del mes en otra app, como Supershift. La foto no sale de este aparato y antes de guardar lo revisas.'), h('button', { class: 'btn pri', css: 'width:100%', onclick: elegirCaptura }, 'Elegir captura')),
    h('h2', {}, 'Quién se ve'), h('div', { class: 'panel' }, h('div', { class: 'it' }, h('div', {}, 'Mis turnos', h('small', {}, 'Siempre a la vista'))),
      Object.keys(S.gente).filter(k => k !== S.yo).sort().map(k => { const on = !S.ocultos.includes(k);
        return h('div', { class: 'it' }, h('div', {}, 'Turnos de ' + k, h('small', {}, hasta(S.gente[k]))), h('button', { class: 'red', 'aria-label': 'Quitar a ' + k, onclick: () => quitar(k) }, '×'),
          h('button', { role: 'switch', 'aria-checked': String(on), 'aria-label': 'Ver los turnos de ' + k, onclick: () => { S.ocultos = on ? [...S.ocultos, k] : S.ocultos.filter(x => x !== k); guardar(); pintar(); } }, h('span', { class: 'int', css: 'display:block' }))); })),
    h('div', { class: 'fila', css: 'margin-top:12px' }, h('button', { class: 'btn pri ancho', onclick: compartir }, 'Compartir los míos'), h('button', { class: 'btn ancho', onclick: () => pegar() }, 'Añadir a alguien')));
  const ver = ven.length > 0 && h('div', { class: 'fila ver', role: 'group', 'aria-label': 'De quién es el calendario' }, [['todos', ven.length === 1 ? 'Los dos' : 'Todos'], ['yo', 'Yo'], ...ven.map(o => [o, o])].map(([k, t]) => h('button', { class: 'chip' + (mo === k ? ' on' : ''), 'aria-pressed': String(mo === k), onclick: () => { modo = k; pincel = 'ver'; pintar(); } }, t))); if (ver) cal.prepend(ver);
  app.replaceChildren(h('div', { class: 'cab' }, h('h1', {}, 'Turnos'), h('button', { class: 'red', 'aria-label': 'Ajustes', onclick: ajustes }, '⚙')), ...(J.activo() ? [pestanas()] : []), cal, lado);
}
/** La hora a la que entra, o su letra si no tiene horas. */
const entra = (p, c) => { const x = N.horas((p.tipos[c] || {}).h); return x ? x[0] + (x[1] ? ':' + String(x[1]).padStart(2, '0') : ' h') : c; };
const hasta = p => { const u = Object.keys(p.dias).sort().pop(); return u ? 'Hasta el ' + largo(u).replace(/^\S+ /, '') : 'Sin turnos'; };
function detalle(k) {
  const f = [[S.yo, 'Yo'], ...visibles().map(o => [o, o])].map(([o, t]) => { const p = S.gente[o], c = p.dias[k]; return h('div', { class: 'it' }, c ? letra(c) : h('span', { class: 'let', css: 'background:none' }), h('div', {}, t, h('small', {}, c ? nombreTipo(p, c) : 'Libre'))); }).concat(eventosDe(k).map(e => h('div', { class: 'it' }, h('span', { class: 'let', 'aria-hidden': 'true' }, '·'), h('div', {}, e.x, h('small', {}, [e.h && 'A las ' + e.h, e.g].filter(Boolean).join(', '))))));
  const v = visibles(), l = v.length > 0 && N.libres([mio(), ...v.map(o => S.gente[o])], k), t = x => Math.floor(x / 60) + ':' + String(x % 60).padStart(2, '0');
  if (l) f.push(h('div', { class: 'it' }, h('span', { class: 'let libre', 'aria-hidden': 'true' }, '✓'), h('div', {}, v.length === 1 ? 'Libres los dos' : 'Libres todos', h('small', {}, l.length ? l.map(([a, b]) => `De ${t(a)} a ${t(b)}`).join('. ') : 'Ningún rato entre las 7:00 y medianoche'))));
  return h('div', {}, h('h2', {}, largo(k)[0].toUpperCase() + largo(k).slice(1)), h('div', { class: 'panel' }, f));
}
function mover(d) { const f = new Date(ym[0], ym[1] + d, 1); ym = [f.getFullYear(), f.getMonth()]; sel = null; pintar(); }
function tocar(k) {
  if (pincel === 'ver') sel = sel === k ? null : k; else if (modo !== 'yo' && modo !== 'todos' && S.gente[modo] && !S.ocultos.includes(modo)) return cambiarle(modo, k, pincel); else { if (pincel) mio().dias[k] = pincel; else delete mio().dias[k]; guardar(S.yo); }
  pintar(); $(`[data-d="${k}"]`)?.focus({ preventScroll: true });
}

function hoja(...c) { const d = $('#hoja'); d.replaceChildren(...c.flat(Infinity).filter(Boolean)); if (!d.open) d.showModal(); d.scrollTop = 0; }
const cerrar = () => $('#hoja').close();
const campo = (t, at) => { const i = h('input', { type: 'text', autocomplete: 'off', ...at }); return [h('label', {}, t, i), i]; };

function bienvenida() {
  const [l, i] = campo('¿Cómo te llamas? Así te verán los demás.', { maxlength: 30 });
  const ir = () => { const n = N.limpio(i.value); if (!n) return i.focus(); S.yo = n; if (!mio()) S.gente[n] = { nombre: n, tipos: N.TIPOS(), dias: {}, resto: [] }; guardar(n); pintar(); recibir(); };
  i.addEventListener('keydown', e => { if (e.key === 'Enter') ir(); });
  return h('section', {}, h('div', { class: 'cab' }, h('h1', {}, 'Turnos')), h('div', { class: 'panel' }, l, h('button', { class: 'btn pri', css: 'width:100%', onclick: ir }, 'Empezar'), h('p', { class: 'nota' }, A ? 'Se guarda como una nota en tu carpeta.' : 'Se guarda solo en este aparato. Sin cuentas.'), IPHONE && h('p', { class: 'nota' }, 'Antes de empezar: toca Compartir y «Añadir a pantalla de inicio», y ábrela desde ahí. Si no, Safari puede borrar tus turnos.')));
}

async function compartir() {
  const c = N.codigo(mio(), hoy()), base = A ? A.base() : location.protocol.startsWith('http') ? location.origin + location.pathname : '';
  const texto = base ? base + '#t=' + c : 'RONIN-TURNOS:' + c;
  if (A) return A.compartir('Mis turnos. ' + (base ? '' : 'Cópialo entero y pégalo en Turnos, «Añadir a alguien»:\n') + texto);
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
  hoja(h('h2', {}, (ya ? 'Actualizar a ' : 'Añadir a ') + p.nombre), h('p', { class: 'nota' }, `${Object.keys(p.dias).length} días con turno. ${hasta(p)}.`), IPHONE && h('p', { class: 'nota' }, 'Si ya tienes Turnos en la pantalla de inicio, cancela, copia el enlace del mensaje y pégalo allí, en «Añadir a alguien».'),
    h('div', { class: 'fila', css: 'margin-top:12px' }, h('button', { class: 'btn ancho', onclick: cerrar }, 'Cancelar'), h('button', { class: 'btn pri ancho', onclick: () => {
      // Lo anterior a lo que trae el código se conserva.
      const antes = ya ? Object.fromEntries(Object.entries(ya.dias).filter(([d]) => d < p.desde)) : {};
      S.gente[p.nombre] = { nombre: p.nombre, tipos: p.tipos, dias: { ...antes, ...p.dias }, resto: ya ? ya.resto : [] }; S.ocultos = S.ocultos.filter(x => x !== p.nombre); guardar(p.nombre); cerrar(); pintar(); avisar('Guardado.');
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
      for (const [d, c] of Object.entries(r.dias)) if (d <= n) { const k = N.iso(new Date(r.a, r.m, d, 12)); if (c) yo.dias[k] = c; else delete yo.dias[k]; }
      ym = [r.a, r.m]; sel = null; guardar(S.yo); cerrar(); pintar(); avisar('Guardado.');
    } }, 'Guardar')));
}

function ajustes() {
  const yo = mio(), filas = Object.entries(yo.tipos).map(([c, t]) => tipo(c, t)), caja = h('div', {}, filas);
  function tipo(c = '', t = { n: '', h: '' }) { return h('div', { class: 'tipo' }, h('input', { type: 'text', maxlength: 1, value: c, 'aria-label': 'Letra' }), h('input', { type: 'text', maxlength: 20, value: t.n, 'aria-label': 'Nombre' }), h('input', { type: 'text', maxlength: 24, value: t.h, placeholder: '6:00 a 14:00', 'aria-label': 'Horas' })); }
  const primero = Object.keys(yo.dias).sort().pop() || hoy(); const [l1, desde] = campo('Primer día del ciclo', { type: 'date', value: N.mas(primero, -6) }), [l2, dias] = campo('Cuántos días dura', { type: 'number', min: 1, max: 90, value: 7, inputmode: 'numeric' }), [l3, fin] = campo('Repetir hasta', { type: 'date', value: N.mas(hoy(), 90) });
  hoja(h('h2', {}, 'Mis tipos de turno'), caja, h('div', { class: 'fila' }, h('button', { class: 'btn', onclick: () => { if (caja.children.length < 12) caja.append(tipo()); } }, 'Otro tipo'), h('button', { class: 'btn pri', onclick: () => {
      const t = {}; for (const f of caja.children) { const [c, n, x] = [...f.children].map(i => i.value.trim()); if (/^\p{L}$/u.test(c)) t[c.toUpperCase()] = { n: (n || c).replace(/,/g, ' '), h: x }; }
      if (!Object.keys(t).length) return avisar('Hace falta al menos uno, con su letra.'); yo.tipos = t; if (!t[pincel]) pincel = 'ver'; guardar(S.yo); cerrar(); pintar();
    } }, 'Guardar tipos')),
    h('h2', {}, 'Repetir un ciclo'), h('p', { class: 'nota' }, 'Copia esos días, también los libres, uno detrás de otro. Cambia lo que ya hubiera después.'), l1, l2, l3, h('button', { class: 'btn', onclick: () => {
      const n = Number(dias.value); if (!N.esDia(desde.value) || !N.esDia(fin.value) || !(n >= 1 && n <= 90)) return avisar('Revisa las fechas.');
      yo.dias = N.repetir(yo.dias, desde.value, n, fin.value); guardar(S.yo); cerrar(); pintar(); avisar('Repetido hasta el ' + largo(fin.value).replace(/^\S+ /, '') + '.');
    } }, 'Repetir'),
    h('h2', {}, 'Calendario del móvil'), h('p', { class: 'nota' }, 'Un archivo con tus turnos desde hoy, para abrirlo con el calendario. Si luego cambias algo, hay que pasarlo otra vez.'), h('button', { class: 'btn', onclick: () => archivo('turnos.ics', N.ics(yo, hoy())) }, 'Pasar al calendario'),
    !A && [h('h2', {}, 'Aspecto'), h('div', { class: 'fila' }, [['classic', 'Clásico'], ['glass', 'Glass'], ['ronin', 'Ronin']].map(([k, t]) => h('button', { class: 'chip' + (S.tema === k ? ' on' : ''), 'aria-pressed': String(S.tema === k), onclick: () => { S.tema = k; guardar(); pintar(); ajustes(); } }, t))),
      h('div', { class: 'fila', css: 'margin-top:14px;gap:14px' }, ACENTOS.map(([t, c]) => h('button', { class: 'col', css: '--c:' + c, 'aria-label': t, 'aria-pressed': String(S.color === c), onclick: () => { S.color = c; guardar(); pintar(); ajustes(); } })))],
    h('h2', {}, 'Acerca de'), h('p', { class: 'nota' }, 'Turnos 1.4 · S3V3N · 93 Ronins. Letras: Space Grotesk y Noto Serif JP (OFL). QR: Kazuhiko Arase (MIT). Lector: Tesseract.js (Apache 2.0).'), h('button', { class: 'btn', css: 'width:100%;margin-top:6px', onclick: cerrar }, 'Cerrar'));
}
function archivo(n, s) {
  if (A) return A.archivo(n, s);
  const u = URL.createObjectURL(new Blob([s], { type: 'text/calendar' })), a = h('a', { href: u, download: n }); document.body.append(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(u), 60000);
}

/** La app Tareas la llama al volver a primer plano: la carpeta puede haber cambiado. */
window.refrescar = () => { if (!$('#hoja').open) { cargar(); pintar(); poner(); } };
$('#hoja').addEventListener('close', () => document.body.append(AVISO));
$('#hoja').addEventListener('click', e => { if (e.target.id === 'hoja') cerrar(); });
{ const d = new Date(); ym = [d.getFullYear(), d.getMonth()]; }
cargar();
window.addEventListener('hashchange', recibir);
window.addEventListener('storage', e => { if (e.key === 'turnos') refrescar(); });
if (!A && 'serviceWorker' in navigator && location.protocol === 'https:') navigator.serviceWorker.register('sw.js');
