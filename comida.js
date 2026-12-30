'use strict';
// Comida: la semana, la compra, lo que hay en casa y las recetas. Los datos son notas de Obsidian dentro de Fuda y se quedan en el navegador fuera; si se elige un grupo, van también cifrados a él.
const Q = ComidaNucleo, NARANJA = '#e8a33d';
let K = null, parte = 'semana', dia0 = '', abierto = '', tocados = new Set(), guardando = null;
const conf = () => K.conf, cosasDe = t => Q.deTipo(K.cosas, t), gentes = () => conf().gente || 1;

let crudaComida = '';
function cargarComida(leido) {
  let e = null, notas = {}; if (A && !A.comida) { K ||= { cosas: {}, base: {}, g: '', ult: {}, conf: {} }; return; }
  try { if (A) { const d = JSON.parse(leido || A.comida()); crudaComida = JSON.stringify(d.archivos); if (d.error) { avisar(d.error); K ||= { cosas: {}, base: {}, g: '', ult: {}, conf: {}, roto: true }; K.roto = true; return; } notas = d.archivos; e = d.estado && JSON.parse(d.estado); } else e = JSON.parse(localStorage.getItem('comida')); } catch (x) { console.warn(x); }
  K = { cosas: {}, base: {}, g: '', ult: {}, conf: {}, ...e }; for (const id in K.cosas) { const o = Q.limpiar(id, K.cosas[id]); if (o) K.cosas[id] = o; else delete K.cosas[id]; }
  if (A) { fundir(notas); if (tocados.size) guardarComida(); else avisosComida(); }
}
/** Lo que ha cambiado en las notas desde la última vez entra aquí como si se hubiera tocado en la pantalla. Una nota que falta se vuelve a escribir: no borra nada. */
function fundir(notas) {
  for (const f of new Set([...Object.keys(K.ult), ...Object.keys(notas)])) { if (notas[f] === K.ult[f]) continue; if (notas[f] == null) { tocados.add(f); delete K.ult[f]; continue; }
    const a = Q.leer(f, K.ult[f] || ''), n = Q.leer(f, notas[f]); K.ult[f] = notas[f]; for (const id of new Set([...Object.keys(a), ...Object.keys(n)])) if (Q.archivoDe(id) === f && !Q.igual(a[id], n[id])) ponComida(id, Q.mezclar(a[id] || null, K.cosas[id] || null, n[id] || null)); }
}
/** Pone una cosa aquí. Con [suyo], viene del grupo y no hay que mandarla. */
function ponComida(id, o, suyo) {
  o = Q.limpiar(id, o); const ya = K.cosas[id] || null; if (Q.igual(o, ya)) return false; if (K.g && !suyo && !(id in K.base)) K.base[id] = ya;
  if (o) K.cosas[id] = o; else delete K.cosas[id]; tocados.add(Q.archivoDe(id)); guardando ||= setTimeout(guardarComida, 0); return true;
}
function guardarComida() {
  clearTimeout(guardando); guardando = null; if (K.roto) return avisar('No se puede guardar: no se lee la carpeta de las notas.');
  if (!A) { try { localStorage.setItem('comida', JSON.stringify(K)); tocados.clear(); } catch (e) { avisar('El navegador no deja guardar.'); } }
  else {
    for (let v = 0; v < 3 && tocados.size; v++) { const van = [...tocados]; tocados.clear(); let otra = false; for (const f of van) { const md = Q.escribir(f, K.cosas); if (md === K.ult[f]) continue; if (A.comidaGuardar(f, md, K.ult[f] ?? '')) K.ult[f] = md; else { tocados.add(f); otra = true; } } if (otra) { const d = JSON.parse(A.comida()); if (d.error) break; fundir(d.archivos); } }
    if (tocados.size) avisar('No se ha podido guardar en las notas. Se probará otra vez.'); clearTimeout(guardando); guardando = null; A.comidaEstado(JSON.stringify(K)); avisosComida();
  }
}
/** Un cambio hecho con el dedo: se ve ya, se guarda y se manda. */
let mandar1; function toca(f) { f(); guardarComida(); pintar(); if (K.g) { clearTimeout(mandar1); mandar1 = setTimeout(poner, 1200); } }
const turnoDe = (p, d) => p && p.dias[d] ? N.hora(p, d) : '';
let puedeAvisar = true; function avisosComida() { if (A?.comidaAvisos) puedeAvisar = A.comidaAvisos(JSON.stringify(conf().avisa === false ? [] : Q.avisos(K.cosas, d => turnoDe(mio(), d), new Date(), conf().hora || '21:00'))); }

/** Iguala esto con el grupo elegido. Si los dos han tocado lo mismo, se juntan. */
async function sincronizarComida(g) {
  if (!K || g.id !== K.g) return; let toco = false;
  for (const [id, c] of Object.entries(g.cosas)) if (Q.TIPOS.includes(id.split('-')[0]) && !(id in K.base)) toco = ponComida(id, c.o, true) || toco;
  try {
    for (const id of Object.keys(K.base)) for (let v = 0; v < 3; v++) {
      const m = K.cosas[id] || null, s = Q.limpiar(id, g.cosas[id]?.o), x = Q.limpiar(id, Q.mezclar(K.base[id], m, s)); if (!Q.igual(x, m)) { ponComida(id, x, true); toco = true; } K.base[id] = s; if (Q.igual(x, s)) { delete K.base[id]; break; }
      try { await G.poner(g, id, x, true); if (K.g !== g.id) return; if (Q.igual(K.cosas[id], x)) delete K.base[id]; else K.base[id] = x; break; } catch (e) { if (e.status !== 409 || v === 2) throw e; }
    }
  } finally { await J.guardar(g); guardarComida(); if (toco && vista === 'comida' && !$('#hoja').open) pintar(); }
}
function compartirCon(id) { K.g = id; K.base = {}; if (id) { const g = grupos.find(x => x.id === id); for (const k in K.cosas) if (!g.cosas[k]?.o) K.base[k] = null; if (!conf().gente) conf().gente = Math.min(g.gente.length, 9); } guardarComida(); pintar(); poner(); }

// Piezas.
const chipsC = (l, v, f, n) => h('div', { class: 'fila', role: 'group', 'aria-label': n }, l.map(([k, t]) => h('button', { class: 'chip' + (v === k ? ' on' : ''), 'aria-pressed': String(v === k), onclick: () => f(k) }, t)));
const interruptor = (t, s, on, f) => h('div', { class: 'it' }, h('div', {}, t, s && h('small', {}, s)), h('button', { role: 'switch', 'aria-checked': String(on), 'aria-label': t, onclick: f }, h('span', { class: 'int', css: 'display:block' })));
const marca = (on, n, f) => h('button', { class: 'ck', role: 'checkbox', 'aria-checked': String(!!on), 'aria-label': n, onclick: f }, on ? '✓' : '');
const area = (t, v, n, alto) => { const i = h('textarea', { rows: alto, maxlength: n }); i.value = v; return [h('label', {}, t, i), i]; };
const cerca = d => { const n = Q.faltan(hoy(), d); return n < -1 ? `Hace ${-n} días` : n === -1 ? 'Ayer' : n === 0 ? 'Hoy' : n === 1 ? 'Mañana' : n < 15 ? `${n} días` : corto(d); };
const elGrupo = () => K.g && grupos.find(g => g.id === K.g);

function vistaComida() {
  if (!K) cargarComida(); const g = elGrupo(), otro = !K.g && !conf().solo && grupos.find(x => !x.fuera && Object.entries(x.cosas).some(([id, c]) => c.o && Q.TIPOS.includes(id.split('-')[0])));
  const sub = g ? (g.fuera ? 'Ya no tienes acceso al grupo' : 'Compartida con ' + J.nombre(g)) : 'Solo en este aparato';
  return [h('div', { class: 'cab' }, h('h1', {}, 'Comida', h('small', { class: 'sub' }, sub)), h('button', { class: 'red', 'aria-label': 'Ajustes de Comida', onclick: ajustesComida }, '⚙')), !A && pestanas(),
    h('div', { class: 'cuatro', role: 'group', 'aria-label': 'Qué se ve' }, [['semana', 'Semana'], ['compra', 'Compra'], ['casa', 'En casa'], ['recetas', 'Recetas']].map(([k, t]) => h('button', { class: 'chip' + (parte === k ? ' on' : ''), 'aria-pressed': String(parte === k), onclick: () => { parte = k; pintar(); scrollTo(0, 0); } }, t))),
    otro && h('div', { class: 'panel', css: 'margin-top:14px' }, `${J.nombre(otro)} ya comparte la comida.`, pie(boton('Ahora no', () => { conf().solo = true; guardarComida(); pintar(); }), boton('Usarla', () => compartirCon(otro.id), 'btn pri ancho'))),
    { semana: verSemana, compra: verCompra, casa: verCasa, recetas: verRecetas }[parte]()];
}

// La semana.
function verSemana() {
  const H = hoy(); dia0 ||= H; const fin = N.mas(dia0, 6), f = d => Number(d.slice(8)), mes = d => MESES[+d.slice(5, 7) - 1].toLowerCase(); abierto ||= H;
  const falta1 = Q.falta(K.cosas, dia0 < H ? H : dia0, fin, gentes()).filter(x => !x.ya && !x.casa);
  return h('section', {}, h('div', { class: 'mes', css: 'margin-top:12px' }, h('button', { class: 'red', 'aria-label': 'Semana anterior', onclick: () => { dia0 = N.mas(dia0, -7); pintar(); } }, '‹'), h('b', {}, dia0.slice(5, 7) === fin.slice(5, 7) ? `Del ${f(dia0)} al ${f(fin)} de ${mes(fin)}` : `${f(dia0)} ${mes(dia0).slice(0, 3)} al ${f(fin)} ${mes(fin).slice(0, 3)}`), h('button', { class: 'red', 'aria-label': 'Semana siguiente', onclick: () => { dia0 = N.mas(dia0, 7); pintar(); } }, '›')),
    dia0 !== H && h('button', { class: 'btn', css: 'width:100%;margin-bottom:10px', onclick: () => { dia0 = abierto = H; pintar(); } }, 'Volver a hoy'),
    Array.from({ length: 7 }, (_, i) => tarjetaDia(N.mas(dia0, i))),
    pie(boton('Foto de la pizarra', fotoPizarra, 'btn pri ancho'), boton(falta1.length ? `Falta comprar (${falta1.length})` : 'Qué falta comprar', () => fichaFalta(dia0 < H ? H : dia0, fin))));
}
/** Las casillas que tocan ese día, por hora: comida y cena siempre, el tupper de noche si hay turno, y lo demás si se quiere o está puesto. */
function casillas(d) {
  const p = K.cosas['plan-' + d] || {}, yo = mio(), z = Q.momentos(turnoDe(yo, d)), otros = visibles().map(n => [n, Q.momentos(turnoDe(S.gente[n], d))]);
  return Object.keys(Q.MOM).filter(k => p[k] || k === 'comida' || k === 'cena' || (k === 'tupper' && z.tupper) || (conf().extras || []).includes(k)).map(k => ({ k, x: p[k] || '', ok: (p.ok || []).includes(k), h: z[k]?.h ?? 1560, lleva: !!z[k]?.lleva, otros: otros.filter(([, m]) => m[k]?.lleva).map(([n]) => n) })).sort((a, b) => a.h - b.h || (a.k === 'cena') - (b.k === 'cena'));
}
function tarjetaDia(d) {
  const H = hoy(), yo = mio(), c = yo?.dias[d], t = c && yo.tipos[c], on = abierto === d, n = Q.delDia(K.cosas, d), saca = Q.descongelar(K.cosas, d), F = N.fecha(d), m = conf().meta || {}, tres = [['k', 'kcal', ''], ['p', 'proteína', ' g'], ['a', 'azúcar', ' g']];
  return h('div', { class: 'panel diac' + (d === H ? ' hoy' : ''), 'data-dia': d },
    h('button', { class: 'cu', 'aria-expanded': String(on), 'aria-label': largo(d) + (on ? ', menos' : ', más'), onclick: () => { abierto = on ? '-' : d; pintar(); } }, h('b', {}, DIAS[F.getDay()].slice(0, 3)), String(F.getDate())),
    h('div', {}, h('div', { class: 'nota' }, t ? 'Turno de ' + t.n.toLowerCase() + (on ? `, ${N.hora(yo, d)}` : '') : yo && N.sabe(yo, d) ? 'Libre' : d === H ? 'Hoy' : largo(d).replace(/^\S+ /, '')),
      casillas(d).map(q => h('div', { class: 'mom' }, h('button', { class: 'txt' + (q.ok ? ' ya' : ''), onclick: () => fichaComida(d, q.k) }, h('i', {}, Q.MOM[q.k] + (on ? ' ' + Q.aHora(q.h) : '')), q.x === Q.NADIE ? h('em', {}, 'Nada previsto') : q.x || h('em', {}, 'Sin decidir'), q.x !== Q.NADIE && (q.lleva || q.otros.length > 0) && h('small', { class: 'tup' }, 'Tupper' + (q.lleva && !q.otros.length ? '' : ` para ${Q.junta([...(q.lleva ? ['ti'] : []), ...q.otros])}`))), q.x && q.x !== Q.NADIE && d <= H && marca(q.ok, `${Q.MOM[q.k]} hecha`, () => comido(d, q.k)))),
      saca.map(x => h('div', { class: 'nar' }, `En el congelador: ${x.x.toLowerCase()}.` + (d > H ? ' A la nevera la noche antes.' : ''), h('button', { class: 'chip', onclick: () => mover1(x.id, 'nevera') }, 'Ya está en la nevera'))),
      on && n.n > 0 && [h('div', { class: 'tres', css: 'margin-top:10px' }, tres.map(([k, s, u]) => h('div', {}, h('strong', {}, String(Math.round(n[k])).replace(/\B(?=(\d{3})+$)/g, '.') + u), h('small', {}, s + (m[k] ? ` de ${m[k]}` : ''))))), h('p', { class: 'nota' }, 'Aproximado, una ración de cada plato.' + (n.sin.length ? ` Sin contar del todo: ${Q.junta(n.sin)}.` : ''))]));
}
function ponPlan(d, k, x) { const p = K.cosas['plan-' + d] || { t: 'plan' }; ponComida('plan-' + d, { ...p, [k]: x, ok: (p.ok || []).filter(q => q !== k || x === p[k]) }); }
function fichaComida(d, k) {
  const p = K.cosas['plan-' + d] || {}, [l, i] = campo('Qué', { value: p[k] === Q.NADIE ? '' : p[k] || '', maxlength: 120, placeholder: 'Lentejas, tortilla y ensalada…' }), H = hoy(), v = new Set(), s = [];
  const mete = (x, n) => { const c = Q.clave(x); if (!v.has(c) && s.length < 12) { v.add(c); s.push([x, n]); } };
  cosasDe('casa').filter(o => o.r).sort((a, b) => (Q.caduca(a) || '9').localeCompare(Q.caduca(b) || '9')).forEach(o => mete(o.x, `${Q.coma(Q.cuantas(o))} en ${o.l === 'nevera' ? 'la nevera' : 'el congelador'}`)); cosasDe('receta').forEach(o => mete(o.x)); cosasDe('plan').sort((a, b) => b.id.localeCompare(a.id)).forEach(o => { for (const q of ['comida', 'cena', 'tupper']) if (o[q] && o[q] !== Q.NADIE) mete(o[q]); });
  const guarda = () => toca(() => ponPlan(d, k, i.value)), hay = p[k] && p[k] !== Q.NADIE, rec = hay && !Q.recetasDe(K.cosas, p[k]).length;
  hoja(h('h2', {}, `${Q.MOM[k]} del ${largo(d)}`), l, s.length > 0 && h('div', { class: 'fila', css: 'margin:12px 0' }, s.map(([x, n]) => h('button', { class: 'chip sug', onclick: () => { i.value = x; } }, x, n && h('small', {}, n)))),
    p[k] !== Q.NADIE && h('button', { class: 'btn', css: 'width:100%;margin:4px 0', onclick: () => { cerrar(); toca(() => ponPlan(d, k, Q.NADIE)); } }, 'Nada previsto ese día'),
    hay && [h('button', { class: 'btn', css: 'width:100%;margin-top:4px', onclick: () => { cerrar(); fichaRaciones(p[k]); } }, 'He cocinado: guardar raciones'), h('button', { class: 'btn', css: 'width:100%;margin-top:8px', onclick: () => { const c = Q.recetasDe(K.cosas, p[k])[0]; fichaReceta(c || { x: p[k] }); } }, rec ? 'Escribir su receta' : 'Ver la receta')],
    pie(p[k] && boton('Vaciar', () => { i.value = ''; cerrar(); guarda(); }, 'btn'), boton('Cancelar', cerrar), boton('Guardar', () => { cerrar(); guarda(); }, 'btn pri ancho')));
}
/** Marcar una comida gasta sus raciones, si las había. Si se ha cocinado, pregunta qué ha sobrado. */
function comido(d, k) {
  const p = K.cosas['plan-' + d], ya = (p.ok || []).includes(k); let dice = '', hecho = false;
  toca(() => { ponComida('plan-' + d, { ...p, ok: ya ? p.ok.filter(q => q !== k) : [...(p.ok || []), k] }); if (ya) return;
    for (const x of Q.platos(p[k])) { const id = ['nevera', 'congelador'].map(l => `casa-${l}-${Q.clave(x)}`).find(i => K.cosas[i]?.r); if (id) { const o = Q.sacar(K.cosas[id], gentes()); ponComida(id, o); dice = o ? `Quedan ${Q.coma(Q.cuantas(o))} de ${o.x.toLowerCase()}.` : `Se han acabado las raciones de ${x.toLowerCase()}.`; return; } }
    hecho = true; });
  if (!hecho) return dice && avisar(dice); const c = Q.recetasDe(K.cosas, p[k]).find(c => c.r > gentes());
  if (c || Q.gasto(K.cosas, p[k], gentes()).length) fichaRaciones(p[k], c ? c.r - gentes() : 0, !c, c);
}
/** Al cocinar: qué ha sobrado, y qué se ha gastado de lo que había en casa. Con [solo], únicamente lo gastado. */
function fichaRaciones(plato, n = 0, solo, de) {
  const g = Q.gasto(K.cosas, plato, gentes()).map(o => ({ ...o, v: !o.n ? 'queda' : o.n >= o.hay ? 'fin' : 'menos' })), caja = h('div', { class: 'panel' });
  const pintaG = () => caja.replaceChildren(...g.map(o => h('div', { class: 'it' }, h('div', {}, o.x, h('small', {}, `Hay ${Q.coma(o.hay)}`), chipsC([['queda', 'Aún queda'], ...(o.n && o.n < o.hay ? [['menos', `Quitar ${Q.coma(o.n)}`]] : []), ['fin', 'Se acabó']], o.v, v => { o.v = v; pintaG(); }, 'Qué ha pasado con ' + o.x))))); pintaG();
  const gasta = () => { for (const o of g) { const y = K.cosas[o.id]; if (!y || o.v === 'queda') continue; ponComida(o.id, o.v === 'fin' ? null : Q.sacar(y, o.n)); if (o.v === 'fin') meteCompra(o.de); } }, parteG = g.length > 0 && [h('h2', {}, 'De lo que había en casa'), caja, h('p', { class: 'nota' }, 'Lo que se acaba pasa a la lista de la compra.')];
  if (solo) return hoja(h('h2', {}, '¿Qué has gastado?'), caja, h('p', { class: 'nota' }, 'Lo que se acaba pasa a la lista de la compra.'), pie(boton('Nada', cerrar), boton('Guardar', () => { cerrar(); toca(gasta); }, 'btn pri ancho')));
  const c = de || Q.recetasDe(K.cosas, plato)[0], [l1, x] = campo('Plato', { value: c?.x || plato, maxlength: 80 }), [l2, a] = campo('A la nevera', { type: 'number', min: 0, max: 50, value: Math.min(n, 2), inputmode: 'numeric' }), [l3, b] = campo('Al congelador', { type: 'number', min: 0, max: 50, value: Math.max(n - 2, 0), inputmode: 'numeric' });
  hoja(h('h2', {}, '¿Qué ha sobrado?'), l1, h('div', { class: 'horas' }, l2, l3), h('p', { class: 'nota' }, 'En raciones. En la nevera se cuentan 3 días y en el congelador, un mes.'), parteG, pie(boton('Nada', cerrar), boton('Guardar', () => { const y = Q.nombre(x.value); if (!y) return x.focus(); cerrar(); toca(() => { gasta(); if (+a.value > 0) meteCasa(y, 'nevera', +a.value, { r: true }); if (+b.value > 0) meteCasa(y, 'congelador', +b.value, { r: true }); }); }, 'btn pri ancho')));
}
function fichaFalta(a, b) {
  const l = Q.falta(K.cosas, a, b, gentes()).filter(x => !x.ya), van = new Set(l.filter(x => !x.casa));
  const caja = h('div', { class: 'panel' }), pinta = () => caja.replaceChildren(...l.map(x => h('div', { class: 'it' }, marca(van.has(x), x.x, () => { van.has(x) ? van.delete(x) : van.add(x); pinta(); }), h('div', {}, x.x + (x.q ? ', ' + x.q : ''), h('small', {}, `Para ${x.de}` + (x.casa ? `. En casa hay «${x.casa}»` : '')))))); pinta();
  const sin = [...new Set(cosasDe('plan').filter(p => p.id.slice(5) >= a && p.id.slice(5) <= b).flatMap(p => Object.keys(Q.MOM).filter(k => p[k] && p[k] !== Q.NADIE && !(p.ok || []).includes(k) && !Q.recetasDe(K.cosas, p[k]).length && !Q.hay(K.cosas, p[k]).length).map(k => p[k])))];
  hoja(h('h2', {}, 'Para lo que has planeado'), l.length ? caja : h('p', { class: 'nota' }, 'No falta nada de lo que tiene receta.'), sin.length > 0 && h('p', { class: 'nota' }, `Sin receta, no sé qué llevan: ${Q.junta(sin.slice(0, 6))}.`), pie(boton('Cerrar', cerrar), l.length > 0 && boton('A la compra', () => { cerrar(); toca(() => { for (const x of van) ponComida('compra-' + Q.clave(x.x), { x: x.x, q: x.q, de: x.de }); }); avisar(`${van.size} ${van.size === 1 ? 'cosa' : 'cosas'} en la lista.`); }, 'btn pri ancho')));
}

// La compra.
function meteCompra(x, q, de) { const id = 'compra-' + Q.clave(x), y = K.cosas[id]; ponComida(id, { ...(y || {}), x: y && !y.ok ? y.x : x, q: q || (y && !y.ok ? y.q : ''), de: de || y?.de, ok: false }); }
function verCompra() {
  const l = cosasDe('compra').sort((a, b) => a.x.localeCompare(b.x, 'es')), van = l.filter(c => !c.ok), ya = l.filter(c => c.ok), i = h('input', { type: 'text', id: 'nueva', maxlength: 300, placeholder: 'Leche x6, huevos, 2 kg de patatas', 'aria-label': 'Añadir a la compra', enterkeyhint: 'done' });
  const mete = () => { const t = Q.trocear(i.value); if (!t.length) return i.focus(); toca(() => t.forEach(c => meteCompra(c.x, c.q))); $('#nueva').focus(); }; i.addEventListener('keydown', e => { if (e.key === 'Enter') { e.preventDefault(); mete(); } });
  const fila = c => h('div', { class: 'it' }, marca(c.ok, c.x, () => toca(() => ponComida(c.id, { ...c, ok: !c.ok }))), h('button', { class: 'txt' + (c.ok ? ' ya' : ''), onclick: () => fichaCompra(c) }, c.x + (c.q ? ', ' + c.q : ''), !c.ok && c.de && h('small', { class: 'gris' }, 'Para ' + c.de)));
  return h('section', {}, h('div', { class: 'mete' }, i, boton('Añadir', mete, 'btn pri')), !l.length && h('div', { class: 'panel nota', css: 'margin-top:14px' }, 'La lista está vacía. Escribe varias cosas separadas por comas, o sácalas de la semana.'),
    Q.SECC.map(s => { const q = van.filter(c => c.s === s); return q.length > 0 && [h('h2', {}, s), h('div', { class: 'panel' }, q.map(fila))]; }).flat(), ya.length > 0 && [h('h2', {}, `Ya en el carro (${ya.length})`), h('div', { class: 'panel' }, ya.map(fila))],
    pie(ya.length > 0 && boton('He terminado', () => revisarCompra('Ya en casa', ya.map(c => ({ ...Q.cantidad((c.q || '') + ' ' + c.x), x: c.x, n: /^\d+$/.test(c.q || '') ? +c.q : 1, q: /^\d+$/.test(c.q || '') ? '' : c.q, compra: c.id })), hoy()), 'btn pri ancho'), boton('Leer un tique', fotoTique)));
}
function fichaCompra(c) {
  let s = c.s; const [l1, x] = campo('Qué', { value: c.x, maxlength: 80 }), [l2, q] = campo('Cuánto (si quieres)', { value: c.q || '', maxlength: 30 }), caja = h('div', { css: 'margin-top:12px' }), pinta = () => caja.replaceChildren(chipsC(Q.SECC.map(k => [k, k]), s, k => { s = k; pinta(); }, 'Sección')); pinta();
  hoja(h('h2', {}, 'Cambiar'), l1, l2, caja, pie(boton('Borrar', () => { cerrar(); toca(() => ponComida(c.id, null)); }, 'btn'), boton('Cancelar', cerrar), boton('Guardar', () => { const n = Q.nombre(x.value); if (!n) return x.focus(); cerrar(); toca(() => { const id = 'compra-' + Q.clave(n); if (id !== c.id) ponComida(c.id, null); ponComida(id, { ...c, x: n, q: q.value, s }); }); }, 'btn pri ancho')));
}

// Lo que hay en casa.
function meteCasa(x, l, n, mas = {}, c) { const id = `casa-${l}-${Q.clave(x)}`; ponComida(id, Q.meter(K.cosas[id], x, l, Q.lote(x, l, n, mas.d || hoy(), mas.r, c), { ...(mas.r && { r: true }), ...(mas.e && { e: mas.e }) })); }
function mover1(id, l) { const o = K.cosas[id]; if (!o) return; toca(() => { const n = Q.cuantas(o), de = o.lo.map(q => q.c).filter(Boolean).sort()[0]; ponComida(id, null);
  // Al descongelar quedan dos días; al congelar se cuenta de nuevo. Lo demás guarda su fecha.
  meteCasa(o.x, l, n, { r: o.r, e: o.e }, o.l === 'congelador' ? N.mas(hoy(), 2) : l === 'congelador' ? undefined : de); }); }
const lineaCasa = o => { const c = Q.caduca(o), n = Q.cuantas(o); return h('button', { class: 'it', onclick: () => fichaCasa(o.id) }, h('div', {}, o.x + (o.r || n !== 1 ? `, ${Q.coma(n)}${o.r ? (n === 1 ? ' ración' : ' raciones') : ''}` : ''), h('small', {}, [parte === 'casa' && o.donde && Q.SITIOS[o.l], c ? `${o.lo.find(q => q.c === c).v ? 'aprox. hasta' : 'caduca'} el ${corto(c)}` : o.lo[0].d && 'desde el ' + corto(o.lo[0].d)].filter(Boolean).join(', ').replace(/^./, x => x.toUpperCase()))), c && Q.faltan(hoy(), c) < 15 && h('span', { class: Q.faltan(hoy(), c) <= 3 ? 'nar' : 'gris' }, cerca(c))); };
function verCasa() {
  const l = cosasDe('casa').sort((a, b) => (Q.caduca(a) || '9').localeCompare(Q.caduca(b) || '9') || a.x.localeCompare(b.x, 'es')), p = Q.pronto(K.cosas, hoy());
  return h('section', {}, !l.length && h('div', { class: 'panel nota', css: 'margin-top:14px' }, 'Se llena sola al terminar la compra o al leer un tique. También puedes añadir cosas sueltas.'), p.length > 0 && [h('h2', {}, 'Gastar pronto'), h('div', { class: 'panel', css: 'border-color:' + NARANJA + '88' }, p.map(o => lineaCasa({ ...o, donde: true })))],
    Object.entries(Q.SITIOS).map(([k, t]) => { const q = l.filter(o => o.l === k && !p.some(x => x.id === o.id)); return q.length > 0 && [h('h2', {}, `${t} (${q.length})`), h('div', { class: 'panel' }, q.map(lineaCasa))]; }).flat(),
    pie(boton('Añadir', () => fichaMeter(), 'btn pri ancho'), boton('Código de barras', pedirCodigo)));
}
function fichaCasa(id) {
  const o = K.cosas[id]; if (!o) return cerrar(); const pr = o.e && K.cosas['prod-' + o.e], cambiaLote = (i, q) => { toca(() => ponComida(id, { ...o, lo: o.lo.map((y, j) => j === i ? q : y).filter(Boolean) })); fichaCasa(id); };
  hoja(h('h2', {}, o.x), h('p', { class: 'nota', css: 'margin-top:0' }, Q.SITIOS[o.l] + (pr?.m ? ', ' + pr.m : '')),
    h('div', { class: 'panel' }, o.lo.map((q, i) => h('div', { class: 'it lote' }, h('button', { class: 'red', 'aria-label': 'Uno menos', onclick: () => cambiaLote(i, q.n > 1 ? { ...q, n: q.n - 1 } : null) }, '−'), h('b', {}, Q.coma(q.n)), h('button', { class: 'red', 'aria-label': 'Uno más', onclick: () => cambiaLote(i, { ...q, n: q.n + 1 }) }, '+'), h('input', { type: 'date', value: q.c || '', 'aria-label': 'Caduca', onchange: e => cambiaLote(i, { n: q.n, d: q.d, ...(N.esDia(e.target.value) && { c: e.target.value }) }) }), h('small', { css: 'width:100%' }, [q.d && 'Desde el ' + corto(q.d), q.v ? 'plazo aproximado' : q.c ? 'fecha del envase' : 'sin fecha'].filter(Boolean).join(', '))))),
    (pr?.n || pr?.al) && tablaNut(pr), pie(...Object.entries(Q.SITIOS).filter(([k]) => k !== o.l).map(([k, t]) => boton(k === 'congelador' ? 'Al congelador' : 'A la ' + t.toLowerCase(), () => { cerrar(); mover1(id, k); }))),
    pie(boton('Se ha acabado', () => { cerrar(); toca(() => ponComida(id, null)); }), !o.r && boton('Acabado, a la compra', () => { cerrar(); toca(() => { ponComida(id, null); meteCompra(o.x); }); })), pie(boton('Cerrar', cerrar, 'btn pri ancho')));
}
const tablaNut = p => h('div', { css: 'margin-top:20px' }, p.n && h('h2', {}, `Por 100 ${p.ml ? 'ml' : 'g'}`), p.n && h('div', { class: 'panel' }, [['k', 'Calorías', ' kcal'], ['p', 'Proteínas', ' g'], ['a', 'Azúcares', ' g'], ['g', 'Grasas', ' g'], ['s', 'Sal', ' g']].filter(([k]) => p.n[k] != null).map(([k, t, u]) => h('div', { class: 'it' }, h('div', {}, t), h('span', {}, Q.coma(p.n[k]) + u)))), p.al && h('p', {}, `Alérgenos: ${Q.junta(p.al)}.`), h('p', { class: 'nota' }, 'Datos de Open Food Facts, puestos por voluntarios. ' + (p.al ? 'Puede faltar alguno: ' : 'Si tienes alergias, ') + 'mira siempre el envase.'));
/** Meter una cosa en casa, a mano o con lo que diga su código. */
function fichaMeter(o = {}) {
  let l = o.l || 'nevera', r = !!o.r, tocado = !!o.l; const [l1, x] = campo('Qué', { value: o.x || '', maxlength: 80 }), [l2, n] = campo('Cuántas', { type: 'number', min: 0.1, step: 'any', value: o.n || 1, inputmode: 'decimal' }), [l3, c] = campo('Caduca (si lo sabes)', { type: 'date', value: o.c || '' }), caja = h('div', { css: 'margin-top:12px' });
  const pinta = () => caja.replaceChildren(chipsC(Object.entries(Q.SITIOS), l, k => { l = k; tocado = true; pinta(); }, 'Dónde'), interruptor('Es un plato hecho', 'Se cuenta en raciones', r, () => { r = !r; pinta(); }), h('p', { class: 'nota' }, c.value ? '' : (p => p ? `Sin fecha, se cuentan ${p} días desde hoy, aproximado.` : 'Sin fecha, no avisará.')(Q.plazo(x.value, l, r))));
  x.addEventListener('input', () => { if (!tocado && x.value) l = Q.sitioDe(x.value); pinta(); }); c.addEventListener('input', pinta); if (o.x && !tocado) l = Q.sitioDe(o.x); pinta();
  hoja(h('h2', {}, o.e ? 'Producto' : 'Añadir a casa'), o.dice && h('p', { class: 'nota' }, o.dice), l1, h('div', { class: 'horas', css: 'margin-top:0' }, l2, l3), h('button', { class: 'btn', css: 'width:100%;margin-top:10px', onclick: async () => { const f = await elegirFoto(true); if (!f) return; avisar('Leyendo la fecha…'); const d = await bien(async () => Q.fechaEnvase(await leerTexto(f), hoy())); if (d) { c.value = d; pinta(); avisar('Pone ' + largo(d).replace(/^\S+ /, '') + ' de ' + d.slice(0, 4) + '. Compruébalo.'); } else if (d === '') avisar('No veo ninguna fecha. Acércate más o ponla a mano.'); } }, 'Foto de la fecha'), caja, (o.prod?.n || o.prod?.al) && tablaNut(o.prod),
    pie(boton('Cancelar', cerrar), boton('Guardar', () => { const y = Q.nombre(x.value); if (!y) return x.focus(); if (!(Q.num(n.value) > 0)) return n.focus(); cerrar(); toca(() => { if (o.prod) ponComida('prod-' + o.e, { ...o.prod, x: y }); meteCasa(y, l, Q.num(n.value), { r, e: o.e }, N.esDia(c.value) ? c.value : undefined); const q = 'compra-' + Q.clave(y); if (K.cosas[q]?.ok) ponComida(q, null); }); }, 'btn pri ancho')));
}
function pedirCodigo() {
  if (A?.codigo) return A.codigo(); const [l, i] = campo('Número debajo de las barras', { inputmode: 'numeric', maxlength: 14 });
  hoja(h('h2', {}, 'Código de barras'), l, pie(boton('Cancelar', cerrar), boton('Buscar', () => { const e = i.value.replace(/\D/g, ''); if (e.length < 8) return i.focus(); codigoLeido(e); }, 'btn pri ancho')));
}
/** Busca el producto por su código. Lo ya visto no se vuelve a pedir. */
window.codigoLeido = async e => {
  if (!/^\d{8,14}$/.test(e)) return avisar('No he leído el código. Prueba otra vez.'); const ya = K.cosas['prod-' + e]; if (ya) return fichaMeter({ x: ya.x, e, prod: ya }); avisar('Buscando el producto…'); let p = null, dice = '';
  try { const c = new AbortController(), t = setTimeout(() => c.abort(), 12000), r = await fetch(`https://world.openfoodfacts.org/api/v2/product/${e}.json?fields=product_name,product_name_es,brands,nutriments,nutrition_data_per,quantity,allergens_tags`, { signal: c.signal, referrerPolicy: 'no-referrer', credentials: 'omit' }); clearTimeout(t); if (r.status !== 404) { if (!r.ok) throw 0; p = (await r.json()).product || null; } if (!p) dice = 'Ese código no está en Open Food Facts. Pon el nombre y se quedará guardado.'; } catch (x) { dice = 'No se ha podido buscar, sin conexión o sin respuesta. Pon el nombre a mano.'; }
  const m = p?.nutriments || {}, x = Q.nombre(p?.product_name_es || p?.product_name || ''), n = Q.nut({ k: m['energy-kcal_100g'], p: m.proteins_100g, a: m.sugars_100g, g: m.fat_100g, s: m.salt_100g }); if (p && !x) dice = 'Está en Open Food Facts, pero sin nombre. Ponlo tú.';
  fichaMeter({ x, e, dice, prod: { t: 'prod', x: x || 'Producto', m: String(p?.brands || '').split(',')[0], ...(n && { n }), al: Q.alergenos(p?.allergens_tags), ml: /\d\s*(ml|cl|l)\b/i.test(p?.quantity || '') } });
};

// Recetas.
const resumenNut = n => n ? `${Math.round(n.k || 0)} kcal, ${Math.round(n.p || 0)} g de proteína y ${Math.round(n.a || 0)} g de azúcar` : '';
function verRecetas() {
  const l = cosasDe('receta').sort((a, b) => a.x.localeCompare(b.x, 'es'));
  return h('section', {}, h('div', { class: l.length ? 'panel' : 'panel nota', css: 'margin-top:14px' }, l.length ? l.map(c => { const n = Q.nutricion(c); return h('button', { class: 'it', onclick: () => fichaReceta(c) }, h('div', {}, c.x, h('small', {}, `${c.r} ${c.r === 1 ? 'ración' : 'raciones'}` + (n ? `, unas ${Math.round(n.k)} kcal cada una` : '')))); }) : 'Con las recetas, la lista de la compra se hace sola y se calculan las calorías. Basta con el nombre y los ingredientes.'), pie(boton('Nueva receta', () => fichaReceta(), 'btn pri ancho')));
}
function fichaReceta(c = {}) {
  const [l1, x] = campo('Nombre', { value: c.x || '', maxlength: 80 }), [l2, r] = campo('Raciones que salen', { type: 'number', min: 1, max: 50, value: c.r || gentes(), inputmode: 'numeric' }), [l3, i] = area('Ingredientes, uno por línea', (c.i || []).join('\n'), 3000, 6), [l4, p] = area('Cómo se hace (si quieres)', c.c || '', 4000, 4); i.placeholder = '400 g de lentejas\n2 zanahorias\n1 chorizo'; const kc = [['k', 'kcal'], ['p', 'Proteína, g'], ['a', 'Azúcar, g']].map(([k, t]) => [k, ...campo(t, { inputmode: 'decimal', value: c.n?.[k] != null ? Q.coma(c.n[k]) : '' })]), nota = h('p', { class: 'nota' });
  const hecha = () => { const n = {}; for (const [k, , e] of kc) if (e.value.trim()) n[k] = Q.num(e.value); return Q.limpiar('receta-x', { x: x.value || 'x', r: r.value, i: i.value.split('\n'), c: p.value, n }); };
  const cuenta = () => { const o = hecha(), n = Q.nutricion({ ...o, n: null }); nota.textContent = !o.i.length ? 'Pon cantidades y se calcula lo que lleva cada ración.' : n ? `Cada ración, aproximado: ${resumenNut(n)}.` + (n.sin.length ? ` Sin contar: ${Q.junta(n.sin.slice(0, 5))}.` : '') : 'Con cantidades («400 g de lentejas») se calcula lo que lleva cada ración.'; }; i.addEventListener('input', cuenta); r.addEventListener('input', cuenta); cuenta();
  hoja(h('h2', {}, c.id || c.t ? 'Receta' : 'Nueva receta'), l1, l2, l3, nota, l4, h('details', {}, h('summary', {}, 'Poner yo las calorías de cada ración'), h('div', { class: 'tres' }, kc.map(k => k[1]))),
    pie((c.id || c.t) && boton('Borrar', () => { cerrar(); toca(() => ponComida('receta-' + Q.clave(c.x), null)); }, 'btn'), boton('Cancelar', cerrar), boton('Guardar', () => { const n = Q.nombre(x.value); if (!n) return x.focus(); cerrar(); toca(() => { if (c.t && Q.clave(c.x) !== Q.clave(n)) ponComida('receta-' + Q.clave(c.x), null); ponComida('receta-' + Q.clave(n), { ...hecha(), x: n }); }); }, 'btn pri ancho')));
}

// Fotos: la pizarra y los tiques.
const elegirFoto = (camara, tipos = 'image/*') => new Promise(si => { const i = h('input', { type: 'file', accept: tipos, ...(camara && { capture: 'environment' }) }); i.addEventListener('change', () => si(i.files[0] || null)); i.addEventListener('cancel', () => si(null)); i.click(); });
const b64 = f => new Promise((si, no) => { const r = new FileReader(); r.onload = () => si(String(r.result).split(',')[1]); r.onerror = () => no(new Error('No se puede abrir ese archivo')); r.readAsDataURL(f); });
const esperan = {}; window.textoLeido = (id, s, error) => { const e = esperan[id]; delete esperan[id]; if (e) error ? e.no(new Error(error)) : e.si(s); };
const enRenglones = s => Array.isArray(s) ? Q.renglones(s) : s;
/** El texto de una foto o un PDF, en renglones. No sale del aparato. */
async function leerTexto(f) {
  if (A?.texto) { const d = await b64(f); return enRenglones(await new Promise((si, no) => { const id = G.azar(6); esperan[id] = { si, no }; A.texto(id, f.type || '', d); })); }
  if (/pdf/.test(f.type)) throw new Error('Aquí no se leen PDF. Haz una captura del tique y elige la captura.'); return Q.renglones((await Captura.palabras(f, p => avisar(`Leyendo, ${Math.round(p * 100)} %`))).l);
}
async function reducir(f, lado = 1600) { const u = URL.createObjectURL(f); try { const i = new Image(); i.src = u; await i.decode(); const z = Math.min(1, lado / Math.max(i.naturalWidth, i.naturalHeight)), c = h('canvas'); c.width = Math.round(i.naturalWidth * z); c.height = Math.round(i.naturalHeight * z); c.getContext('2d').drawImage(i, 0, 0, c.width, c.height); return c.toDataURL('image/jpeg', .82).split(',')[1]; } catch (e) { throw new Error('No se puede abrir esa foto'); } finally { URL.revokeObjectURL(u); } }
const deDonde = (t, nota, f, pdf) => hoja(h('h2', {}, t), h('p', { class: 'nota' }, nota), pie(boton('Hacer foto', async () => { const x = await elegirFoto(true); if (x) f(x); }, 'btn pri ancho'), boton(pdf ? 'Elegir archivo' : 'Elegir foto', async () => { const x = await elegirFoto(false, pdf && A ? 'image/*,application/pdf' : 'image/*'); if (x) f(x); })), pie(boton('Cancelar', cerrar)));
function fotoPizarra() {
  const g = elGrupo() || grupos.find(x => !x.fuera && J.meta(x).c !== 'vehiculo'); if (!g) return hoja(h('h2', {}, 'Foto de la pizarra'), h('p', { class: 'nota' }, 'La letra a mano la lee tu servicio de compartir, y solo para quien está en un grupo. Crea uno o únete en Turnos › Juntos.'), pie(boton('Cerrar', cerrar)));
  deDonde('Foto de la pizarra', 'La foto va sin cifrar a tu servicio en Cloudflare, que la lee y no la guarda. Que no salga nadie. Luego lo revisas antes de guardar.', async f => { hoja(h('h2', {}, 'Leyendo la pizarra…'), h('p', { class: 'nota' }, 'Puede tardar medio minuto.'), pie(boton('Cancelar', cerrar)));
    const r = await bien(async () => Q.pizarra((await G.mirar(g, 'pizarra', await reducir(f))).leido, hoy())); if (!r) return cerrar(); if (!r.dias.length && !r.compra.length) { cerrar(); return avisar('No he entendido la pizarra. Prueba más de cerca y sin reflejos.'); } if ($('#hoja').open) revisarPizarra(r); });
}
/** Lo leído, para corregirlo. Nada se guarda hasta aceptar; lo que ya había distinto se avisa. */
function revisarPizarra(r) {
  const dias = r.dias.flatMap(x => ['comida', 'cena'].map(k => { const ya = K.cosas['plan-' + x.d]?.[k]; return { d: x.d, k, x: x[k] || 'Nada', va: !!x[k] || !ya, ya: ya === Q.NADIE ? 'Nada' : ya }; })), compra = r.compra.map(c => ({ ...c, va: true, ya: K.cosas['compra-' + Q.clave(c.x)] && !K.cosas['compra-' + Q.clave(c.x)].ok }));
  const fila = (o, s) => { const i = h('input', { type: 'text', value: o.q ? `${o.x}, ${o.q}` : o.x, maxlength: 120, 'aria-label': s, oninput: () => { o.x = i.value; o.q = ''; o.escrito = true; } }), c = marca(o.va, 'Guardar ' + s, () => { o.va = !o.va; c.setAttribute('aria-checked', o.va); c.textContent = o.va ? '✓' : ''; }); return h('div', { class: 'it' }, c, h('div', {}, h('small', {}, s), i)); };
  hoja(h('h2', {}, 'Esto he leído'), h('p', { class: 'nota' }, 'Corrige lo que esté mal. Nada se guarda hasta que lo confirmes.'), dias.length > 0 && [h('h2', {}, 'Plan'), h('div', { class: 'panel' }, dias.map(o => fila(o, `${largo(o.d)}, ${Q.MOM[o.k].toLowerCase()}` + (o.ya && Q.clave(o.ya) !== Q.clave(o.x) ? `. Ahora pone «${o.ya}»` : ''))))], compra.length > 0 && [h('h2', {}, 'Compra'), h('div', { class: 'panel' }, compra.map(o => fila(o, o.ya ? 'Ya estaba en la lista' : Q.seccion(o.x))))],
    pie(boton('Cancelar', cerrar), boton('Guardar', () => { cerrar(); toca(() => { for (const o of dias) if (o.va) ponPlan(o.d, o.k, Q.nombre(o.x) && o.x); for (const o of compra) if (o.va) for (const c of o.escrito ? Q.trocear(o.x) : [o]) meteCompra(Q.nombre(c.x), c.q); }); if (dias[0]) { dia0 = dias[0].d < hoy() ? dias[0].d : hoy(); pintar(); } avisar('Guardado.'); }, 'btn pri ancho')));
}
function fotoTique() { deDonde('Leer un tique', A ? 'Una foto, una captura o el PDF. Se lee en este móvil. También puedes compartir el PDF desde BM+ con Fuda.' : 'Una foto o una captura. Se lee en este aparato, no sale de él.', async f => { hoja(h('h2', {}, 'Leyendo el tique…'), h('p', { class: 'nota' }, 'Un momento.')); const s = await bien(() => leerTexto(f)); if (s == null) return cerrar(); recibirComida(s); }, true); }
/** El texto de un tique, leído aquí o compartido con Fuda. */
window.recibirComida = s => { if (!s) return; if (s[0] === '[') s = enRenglones(JSON.parse(s)); const t = Q.tique(s, hoy()); if (!t.l.length) { cerrar(); return avisar('No he encontrado productos en ese tique.'); } vista = 'comida'; parte = 'casa'; pintar(); revisarCompra('Tique del ' + corto(t.d), t.l, t.d); };
/** El producto de la lista al que se refiere una línea: el que se llama igual, o el que va dentro del nombre del tique. */
const enLista = x => { const c = '-' + Q.clave(x) + '-'; return cosasDe('compra').filter(o => c.includes('-' + Q.clave(o.x) + '-')).sort((a, b) => b.x.length - a.x.length)[0]?.id; };
/** Lo comprado, para decir dónde va antes de guardarlo. Lo de limpieza no se apunta en casa, pero sí se tacha. */
function revisarCompra(titulo, l, d) {
  l = l.map(p => { const s = Q.seccion(p.x); return { ...p, l: Q.sitioDe(p.x), va: s !== 'Limpieza e higiene' && s !== 'Otros', raro: s === 'Otros', compra: p.compra || enLista(p.x) }; }); const caja = h('div');
  const pinta = () => caja.replaceChildren(...l.map(p => { const i = h('input', { type: 'text', value: p.x, maxlength: 80, 'aria-label': 'Producto', onchange: () => { p.x = i.value; if (p.raro) { p.l = Q.sitioDe(p.x); p.va = p.raro = false; p.va = true; p.compra ||= enLista(p.x); } pinta(); } }), z = Q.plazo(p.x, p.l);
    return h('div', { class: 'it rev' }, marca(p.va, 'Guardar ' + p.x, () => { p.va = !p.va; pinta(); }), h('div', {}, i, h('small', { class: p.raro ? 'nar' : '' }, [p.n > 1 && `${p.n} unidades`, p.q, p.raro ? 'No sé qué es: ponle nombre' : p.va && (z ? `unos ${z} días` : 'sin fecha'), p.compra && !titulo.startsWith('Ya') && `tacha «${K.cosas[p.compra]?.x}»`].filter(Boolean).join(', ')), p.va && chipsC(Object.entries(Q.SITIOS), p.l, k => { p.l = k; pinta(); }, 'Dónde va'))); })); pinta();
  hoja(h('h2', {}, titulo), h('p', { class: 'nota' }, 'Marca lo que quieres apuntar en casa y dónde va. Los plazos son aproximados.'), h('div', { class: 'panel' }, caja), pie(boton('Cancelar', cerrar), boton('Guardar', () => { cerrar(); toca(() => { for (const p of l) { const x = Q.nombre(p.x); if (p.va && x) meteCasa(p.q ? `${x}, ${p.q}` : x, p.l, p.n || 1, { d }); if (p.compra) ponComida(p.compra, null); } }); parte = 'casa'; pintar(); avisar('Guardado en casa.'); }, 'btn pri ancho')));
}

function ajustesComida() {
  const c = conf(), otra = () => { guardarComida(); pintar(); ajustesComida(); }, van = grupos.filter(g => !g.fuera && J.meta(g).c !== 'vehiculo'), m = c.meta || {}, metas = [['k', 'kcal'], ['p', 'Proteína, g'], ['a', 'Azúcar, g']].map(([k, t]) => [k, ...campo(t, { inputmode: 'numeric', value: m[k] || '' })]), [lh, hh] = campo('A qué hora', { type: 'time', value: (c.hora || '21:00').padStart(5, '0') });
  for (const [k, , i] of metas) i.addEventListener('change', () => { c.meta = { ...c.meta, [k]: Math.round(Q.num(i.value)) || undefined }; guardarComida(); pintar(); }); hh.addEventListener('change', () => { if (hh.value) { c.hora = hh.value; guardarComida(); } });
  hoja(h('h2', {}, 'Con quién'), chipsC([['', 'Solo yo'], ...van.map(g => [g.id, J.nombre(g)])], K.g, k => { c.solo = !k; compartirCon(k); ajustesComida(); }, 'Con quién se comparte'), h('p', { class: 'nota' }, van.length ? 'El plan, la compra, lo que hay en casa y las recetas van cifrados al grupo. El objetivo de calorías no se comparte.' : `Para compartirla, crea un grupo o únete a uno en ${A ? 'Turnos › ' : ''}Juntos.`),
    h('h2', {}, 'Cuántos coméis'), chipsC([1, 2, 3, 4, 5, 6].map(n => [n, String(n)]), gentes(), n => { c.gente = n; otra(); }, 'Cuántos coméis'), h('p', { class: 'nota' }, 'Para calcular la compra y las raciones que se gastan.'),
    h('h2', {}, 'Qué más se planea'), h('div', { class: 'panel' }, ['almuerzo', 'merienda'].map(k => interruptor(Q.MOM[k], '', (c.extras || []).includes(k), () => { c.extras = (c.extras || []).includes(k) ? c.extras.filter(x => x !== k) : [...(c.extras || []), k]; otra(); }))),
    A ? [h('h2', {}, 'Aviso de la noche'), h('div', { class: 'panel' }, interruptor('Avisar de lo de mañana', 'Qué descongelar, qué tupper preparar y qué caduca', c.avisa !== false, () => { c.avisa = c.avisa === false; otra(); })), c.avisa !== false && [puedeAvisar === false && h('p', { class: 'nar' }, 'Fuda no tiene permiso para avisar. Dáselo en la pestaña Ajustes, en Avisos.'), lh, h('p', { class: 'nota' }, 'Solo suena si hay algo que hacer. Si a esa hora trabajas, una hora antes de entrar.')]] : h('p', { class: 'nota' }, 'El aviso de la noche solo lo da Fuda en Android. Aquí lo verás en la semana.'),
    h('h2', {}, 'Tu objetivo diario'), h('div', { class: 'tres' }, metas.map(x => x[1])), h('p', { class: 'nota' }, 'Si lo pones, sale junto a lo del día. Se queda en este aparato.'), pie(boton('Cerrar', cerrar, 'btn pri ancho')));
}
cargarComida();
