'use strict';
// La parte «Juntos»: tareas, eventos y fichas compartidas, y quién tiene acceso. Usa lo de app.js.
const J = Juntos, G = Grupo; let grupos = [], cual = null, trayendo = null;
const web = () => A ? A.base() : location.origin + location.pathname, ahora = () => grupos.find(g => g.id === cual) || grupos[0];
const bien = async f => { try { return await f(); } catch (e) { console.warn(e); avisar(e.message || 'Algo ha fallado.'); return null; } };
// De uno en uno: lo que se cambia mientras se trae lo de los demás no se pierde.
let cola = Promise.resolve(); const turno = f => { const r = cola.then(f); cola = r.catch(() => {}); return r; };
const cambia = (g, f) => turno(() => bien(async () => { try { return await f() ?? true; } finally { await J.guardar(g); pintar(); } }));
const pie = (...b) => h('div', { class: 'fila', css: 'margin-top:14px' }, b);
const boton = (t, f, c = 'btn ancho') => h('button', { class: c, onclick: f }, t);
const corto = d => largo(d).replace(/^\S+ /, '');

function pestanas() { return h('div', { class: 'pes', role: 'group', 'aria-label': 'Parte' }, [['turnos', 'Calendario', 'calendario'], ['informes', 'Informes', 'informes'], ['plantillas', 'Plantillas', 'plantillas'], !A && ['comida', 'Comida', 'comida'], J.activo() && ['juntos', 'Juntos', 'juntos']].filter(Boolean).map(([k, t, i]) => { const on = vista === k || k === 'turnos' && vista === 'anio'; return h('button', { class: on ? 'on' : '', 'aria-pressed': String(on), onclick: () => { vista = k; pintar(); scrollTo(0, 0); if (k === 'juntos') poner(); } }, trazos(DIBUJOS[i]), h('span', {}, t)); })); }

function vistaJuntos() {
  const cab = h('div', { class: 'cab' }, h('h1', {}, 'Juntos'), h('button', { class: 'red', 'aria-label': 'Ajustes', onclick: ajustes }, '⚙')), g = ahora();
  if (!g) return [cab, pestanas(), h('div', { class: 'panel', css: 'margin-top:16px' }, h('div', {}, 'Un calendario con otras personas: tareas, eventos, turnos y fichas de vehículo.'), h('p', { class: 'nota' }, 'Lo que se comparte va cifrado. Solo lo leen quienes están dentro.'), pie(A && boton('Crear un grupo', crearGrupo, 'btn pri ancho'), boton('Unirme con un enlace', () => pegar(), A ? 'btn ancho' : 'btn pri ancho')))];
  const m = J.meta(g), coche = m.c === 'vehiculo', cosas = Object.entries(g.cosas).filter(([, c]) => c.o).map(([id, c]) => ({ id, ...c }));
  return [cab, pestanas(),
    h('div', { class: 'fila', css: 'margin:14px 0' }, grupos.map(x => h('button', { class: 'chip' + (x === g ? ' on' : ''), 'aria-pressed': String(x === g), onclick: () => { cual = x.id; pintar(); } }, J.nombre(x))), boton('+', () => A ? hoja(h('h2', {}, 'Otro grupo'), pie(boton('Crear uno', crearGrupo, 'btn pri ancho'), boton('Unirme', () => pegar())), pie(boton('Cancelar', cerrar))) : pegar(), 'chip')),
    g.fuera ? h('div', { class: 'panel' }, 'Ya no tienes acceso a este grupo.', pie(boton('Quitarlo de aquí', () => dejar(g)))) : coche ? ficha(g, cosas) : lista(g, cosas),
    !g.fuera && gente(g)];
}

function lista(g, cosas) {
  const H = hoy(), l = cosas.filter(c => c.o.t === 'tarea' || c.o.t === 'evento'), orden = (a, b) => (a.o.d || '').localeCompare(b.o.d || '') || (a.o.h || '~').localeCompare(b.o.h || '~');
  const viva = c => c.o.t === 'tarea' ? !c.o.ok : c.o.d >= H, van = l.filter(viva).sort(orden), no = l.filter(c => !viva(c)).sort((a, b) => orden(b, a)).slice(0, 15);
  const fila = c => h('div', { class: 'it' }, c.o.t === 'tarea' ? h('button', { class: 'ck', role: 'checkbox', 'aria-checked': String(!!c.o.ok), 'aria-label': c.o.x, onclick: () => cambia(g, () => G.poner(g, c.id, { ...c.o, ok: !c.o.ok })) }, c.o.ok ? '✓' : '') : h('span', { class: 'let T', 'aria-hidden': 'true' }, Number(c.o.d.slice(8))),
    h('button', { class: 'txt' + (c.o.ok ? ' ya' : ''), onclick: () => editar(g, c) }, c.o.x, h('small', {}, [c.o.d && (c.o.d === H ? 'Hoy' : c.o.d < H && !c.o.ok ? 'Desde el ' + corto(c.o.d) : largo(c.o.d)), c.o.h && 'a las ' + c.o.h, c.o.n, J.quien(g, c.por)].filter(Boolean).join(', '))));
  return h('section', {}, h('div', { class: 'panel' }, van.length ? van.map(fila) : h('div', { class: 'nota' }, 'Nada pendiente. Añade una tarea o un evento.')), pie(boton('Añadir', () => editar(g), 'btn pri ancho')), no.length > 0 && [h('h2', {}, 'Hecho y pasado'), h('div', { class: 'panel' }, no.map(fila))]);
}
function editar(g, c) {
  const o = c?.o || { t: 'tarea', x: '', d: '', h: '', n: '' }; let t = o.t;
  const [l1, x] = campo('Qué', { value: o.x, maxlength: 120 }), [l2, d] = campo('Día', { type: 'date', value: o.d || '' }), [l3, hh] = campo('Hora (si tiene)', { type: 'time', value: o.h || '' }), [l4, n] = campo('Nota', { value: o.n || '', maxlength: 300 });
  const tipos = h('div', { class: 'fila', css: 'margin-bottom:10px' }), pinta = () => tipos.replaceChildren(...[['tarea', 'Tarea'], ['evento', 'Evento']].map(([k, s]) => h('button', { class: 'chip' + (t === k ? ' on' : ''), 'aria-pressed': String(t === k), onclick: () => { t = k; if (k === 'evento' && !d.value) d.value = hoy(); pinta(); } }, s))); pinta();
  hoja(h('h2', {}, c ? 'Cambiar' : 'Añadir a ' + J.nombre(g)), tipos, l1, l2, l3, l4, pie(c && boton('Borrar', () => { cerrar(); cambia(g, () => G.poner(g, c.id, null)); }, 'btn'), boton('Cancelar', cerrar), boton('Guardar', () => {
    const texto = x.value.replace(/\s+/g, ' ').trim(); if (!texto) return x.focus(); if ((t === 'evento' || hh.value) && !d.value) { avisar('Pon también el día.'); return d.focus(); }
    cerrar(); cambia(g, () => G.poner(g, c?.id || 'c' + G.azar(9), { ...o, t, x: texto, d: d.value, h: hh.value, n: n.value.trim(), ok: t === 'tarea' && !!o.ok }));
  }, 'btn pri ancho')));
}

const euros = c => (c / 100).toFixed(2).replace('.', ',') + ' €', km = n => String(n).replace(/\B(?=(\d{3})+$)/g, '.') + ' km';
function ficha(g, cosas) {
  const f = cosas.find(c => c.o.t === 'ficha')?.o, a = cosas.filter(c => c.o.t === 'apunte'), R = x => Array.isArray(x) ? x : [];
  if (!f) return h('div', { class: 'panel nota' }, 'La ficha todavía no ha llegado.');
  const it = (t, s, v) => h('div', { class: 'it' }, h('div', {}, String(t), s && h('small', {}, s)), v && h('b', {}, v)), parte = (t, l) => l.length > 0 && [h('h2', {}, t), h('div', { class: 'panel' }, l)];
  return h('section', {}, h('div', { class: 'panel' }, it(f.nombre, [f.matricula, f.km > 0 && km(f.km)].filter(Boolean).join(', '))), pie(boton('Añadir trabajo, problema o nota', () => apuntar(g), 'btn pri ancho')),
    parte('Enviado, falta que lo reciba', a.map(c => it(c.o.x, [{ trabajo: 'Trabajo', problema: 'Problema', nota: 'Nota' }[c.o.q], J.quien(g, c.por)].join(', '), c.o.e && euros(c.o.e)))),
    parte('Lo que toca', R(f.toca).map(([n, s]) => it(n, '', s))), parte('Problemas', R(f.problemas).filter(p => !p[2]).map(([d, x]) => it(x, corto(d)))), parte('Notas', R(f.notas).map(([d, x]) => it(x, corto(d)))),
    parte('Historial', R(f.historial).slice(0, 60).map(([d, x, e, k]) => it(x, [corto(d), k && km(k)].filter(Boolean).join(', '), e && euros(e)))));
}
function apuntar(g) {
  let q = 'problema'; const [l1, x] = campo('Qué', { maxlength: 200 }), [l2, d] = campo('Día', { type: 'date', value: hoy() }), [l3, e] = campo('Euros (si quieres)', { inputmode: 'decimal' }), [l4, k] = campo('Kilómetros (si quieres)', { inputmode: 'numeric' }), extra = h('div', {}, l3, l4);
  const tipos = h('div', { class: 'fila', css: 'margin-bottom:10px' }), pinta = () => { extra.hidden = q !== 'trabajo'; tipos.replaceChildren(...[['trabajo', 'Trabajo'], ['problema', 'Problema'], ['nota', 'Nota']].map(([v, s]) => h('button', { class: 'chip' + (q === v ? ' on' : ''), 'aria-pressed': String(q === v), onclick: () => { q = v; pinta(); } }, s))); }; pinta();
  hoja(h('h2', {}, 'Añadir a la ficha'), tipos, l1, l2, extra, pie(boton('Cancelar', cerrar), boton('Enviar', () => {
    const t = x.value.replace(/\s+/g, ' ').trim(), c = Math.round(Number(e.value.replace(/\./g, '').replace(',', '.')) * 100), n = Number(k.value.replace(/\D/g, '')); if (!t) return x.focus(); if (!N.esDia(d.value)) return d.focus(); if (q === 'trabajo' && e.value && !(c > 0)) { avisar('Revisa los euros.'); return e.focus(); }
    cerrar(); cambia(g, () => G.poner(g, 'a' + G.azar(9), { t: 'apunte', q, x: t, d: d.value, ...(q === 'trabajo' && c > 0 && { e: c }), ...(q === 'trabajo' && n > 0 && { km: n }) }));
  }, 'btn pri ancho')));
}

const hace = t => { const m = Math.round((Date.now() - t) / 60000); return m < 5 ? 'Ahora' : m < 60 ? `Hace ${m} min` : m < 1440 ? `Hace ${Math.round(m / 60)} h` : 'El ' + corto(N.iso(new Date(t))); };
function gente(g) {
  const coche = J.meta(g).c === 'vehiculo';
  return h('section', {}, h('h2', {}, 'Quién está'), h('div', { class: 'panel' }, g.gente.map(m => h('div', { class: 'it' }, h('div', {}, m.id === g.yo ? m.nombre + ' (tú)' : m.nombre, h('small', {}, [m.admin && 'Administra', m.id !== g.yo && 'Visto: ' + hace(m.visto).toLowerCase()].filter(Boolean).join('. '))), g.admin && m.id !== g.yo && boton('Quitar', () => echar(g, m), 'btn'))),
    !coche && h('div', { class: 'it' }, h('div', {}, 'Pasar mis turnos', h('small', {}, 'Se actualizan solos para el grupo')), h('button', { role: 'switch', 'aria-checked': String(!!g.turnos), 'aria-label': 'Pasar mis turnos al grupo', onclick: () => cambia(g, () => { g.turnos = !g.turnos; return misTurnos(g); }) }, h('span', { class: 'int', css: 'display:block' })))),
    !coche && g.turnos && g.gente.length > 1 && [h('h2', {}, 'Quién puede cambiar mis turnos'), h('div', { class: 'panel' }, g.gente.filter(m => m.id !== g.yo).map(m => { const on = (g.edita || []).includes(m.id); return h('div', { class: 'it' }, h('div', {}, m.nombre, h('small', {}, on ? 'Puede cambiarlos. Te llega un aviso' : 'Solo los ve')), h('button', { role: 'switch', 'aria-checked': String(on), 'aria-label': `${m.nombre} puede cambiar mis turnos`, onclick: () => cambia(g, () => { g.edita = [...(g.edita || []).filter(x => x !== m.id), ...(on ? [] : [m.id])]; return misTurnos(g); }) }, h('span', { class: 'int', css: 'display:block' }))); }))],
    pie(g.admin && boton('Invitar', () => invitar(g), 'btn pri ancho'), !A && 'PushManager' in window && Notification.permission !== 'granted' && boton('Avisarme de los cambios', activarAvisos, 'btn pri ancho'), boton(g.admin ? 'Borrar grupo' : 'Salir', () => hoja(h('h2', {}, g.admin ? '¿Borrar el grupo?' : '¿Salir del grupo?'), h('p', { class: 'nota' }, g.admin ? 'Se borra para todos y no se puede recuperar.' : 'Para volver te tendrán que invitar otra vez.'), pie(boton('Cancelar', cerrar), boton(g.admin ? 'Borrar' : 'Salir', () => { cerrar(); bien(async () => { await (g.admin ? G.borrar(g) : G.quitar(g, g.yo)); await dejar(g); }); }, 'btn pri ancho'))), 'btn')),
    !A && !('PushManager' in window) && IPHONE && h('p', { class: 'nota' }, 'Para recibir avisos en el iPhone: Compartir, «Añadir a pantalla de inicio», y entra desde ahí.'));
}
const dejar = async g => { await J.olvidar(g.id); grupos = grupos.filter(x => x !== g); pintar(); };
const echar = (g, m) => hoja(h('h2', {}, `¿Quitar a ${m.nombre}?`), h('p', { class: 'nota' }, 'Deja de ver el grupo y sus cambios desde ahora. Lo que ya vio, lo ha visto. Las invitaciones sin usar también se anulan.'), pie(boton('Cancelar', cerrar), boton('Quitar', () => { cerrar(); cambia(g, async () => { await G.quitar(g, m.id); await G.traer(g); }); }, 'btn pri ancho')));

function crearGrupo() {
  const [l, i] = campo('Nombre del grupo', { maxlength: 40, placeholder: 'Casa, Trabajo…' });
  hoja(h('h2', {}, 'Crear un grupo'), l, h('p', { class: 'nota' }, 'Solo tú podrás invitar y quitar gente.'), pie(boton('Cancelar', cerrar), boton('Crear', async e => {
    const n = i.value.replace(/\s+/g, ' ').trim(); if (!n) return i.focus(); const b = e.currentTarget; b.disabled = true;
    await turno(() => bien(async () => { const k = A.dueno(); await G.dueno(k); const g = await G.crear(k, S.yo); grupos.push(g); cual = g.id; await J.guardar(g); await G.poner(g, 'meta', { t: 'meta', n, c: 'calendario' }, true); await G.traer(g); await J.guardar(g); cerrar(); pintar(); })); b.disabled = false;
  }, 'btn pri ancho')));
}
const invitar = g => bien(async () => {
  const u = await G.invitar(g, web()), q = qrcode(0, 'M'); q.addData(u); q.make(); const n = q.getModuleCount(), c = h('canvas', { class: 'qr', role: 'img', 'aria-label': 'Código QR de la invitación' }), z = Math.ceil(620 / (n + 8)); c.width = c.height = z * (n + 8); const p = c.getContext('2d'); p.fillStyle = '#fff'; p.fillRect(0, 0, c.width, c.height); p.fillStyle = '#000'; for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) if (q.isDark(y, x)) p.fillRect((x + 4) * z, (y + 4) * z, z, z);
  hoja(h('h2', {}, 'Invitar a ' + J.nombre(g)), c, h('p', { class: 'nota' }, 'Que lo lea con la cámara, en iPhone o Android, o mándale el enlace. Vale para una persona y caduca en 7 días. Mándalo solo a quien quieras dentro.'), pie(boton('Cerrar', cerrar), boton('Mandar enlace', () => mandar(u, 'Te invito a «' + J.nombre(g) + '»'), 'btn pri ancho')));
});
async function mandar(u, t) {
  if (A) return A.compartir(t + ': ' + u); if (navigator.share) try { return await navigator.share({ title: t, url: u }); } catch (e) { if (e.name === 'AbortError') return; }
  try { await navigator.clipboard.writeText(u); avisar('Copiado. Pégalo en un mensaje.'); } catch (e) { avisar('No se ha podido copiar.'); }
}
/** Mirar el enlace no gasta la invitación: solo se usa al tocar Entrar. */
function entrar(e, enlace) {
  if (grupos.some(g => g.id === e.id && !g.fuera)) { cerrar(); vista = 'juntos'; cual = e.id; pintar(); return avisar('Ya estás en ese grupo.'); }
  hoja(h('h2', {}, 'Te han invitado a un grupo'), h('p', { class: 'nota' }, `Entrarás como ${S.yo}. Los demás verán tu nombre y cuándo has entrado.`), IPHONE && h('p', { class: 'nota' }, 'En el iPhone, mejor desde la pantalla de inicio: toca Compartir, «Añadir a pantalla de inicio», ábrela ahí, y en Juntos pega este enlace.'),
    pie(boton('Cancelar', cerrar), IPHONE && boton('Copiar enlace', () => mandar(enlace, 'Invitación')), boton('Entrar', async ev => { const b = ev.currentTarget; b.disabled = true; await turno(() => bien(async () => { const g = await G.unir(e, S.yo); grupos = [...grupos.filter(x => x.id !== g.id), g]; cual = g.id; vista = 'juntos'; await J.guardar(g); await G.traer(g); await J.guardar(g); suyos(g); cerrar(); pintar(); if (Notification?.permission === 'granted') await activarAvisos(); })); b.disabled = false; }, 'btn pri ancho')));
}

async function activarAvisos() {
  await bien(async () => {
    if (await Notification.requestPermission() !== 'granted') throw new Error('Sin permiso no puede avisar. Se cambia en los ajustes del teléfono.');
    const { push } = await G.info(); if (!push) throw new Error('Los avisos todavía no están listos.'); const r = await navigator.serviceWorker.ready;
    const s = await r.pushManager.getSubscription() || await r.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: push }); for (const g of grupos) if (!g.fuera) await G.avisos(g, s.endpoint); avisar('Te avisará de los cambios.');
  }); pintar();
}

/** Mis turnos van al grupo solo cuando han cambiado. */
async function misTurnos(g) {
  const id = 'turnos-' + g.yo, c = g.turnos ? N.codigo(mio(), hoy()) : null, ya = g.cosas[id]?.o, e = (g.edita || []).filter(x => g.gente.some(m => m.id === x)); if ((ya?.c || null) === c && (!c || String(ya.e || '') === String(e))) return;
  await G.poner(g, id, c && { t: 'turnos', c, e });
}
/** El segundo turno de un cambio: sin decir nada, el que hubiera; con 0, ninguno. */
const otroTurno = o => Array.isArray(o.y) ? { c: String(o.y[0]), h: o.y[1] } : o.y === undefined ? undefined : null;
/** En qué grupo me deja esa persona cambiar sus turnos. */
const permiso = n => { for (const g of grupos) if (!g.fuera) for (const [id, c] of Object.entries(g.cosas)) if (c.o?.t === 'turnos' && id === 'turnos-' + c.por && Array.isArray(c.o.e) && c.o.e.includes(g.yo) && N.descifrar(c.o.c)?.nombre === n) return { g, id: c.por }; return null; };
/** Le cambia un día. Se ve ya aquí y su aparato lo apunta al abrirse. */
const cambiarle = (n, l) => { const x = permiso(n); if (!x) return avisar(n + ' ya no te deja cambiar sus turnos.'); return cambia(x.g, async () => { try { for (const [i, [d, c, h, y]] of l.entries()) await G.poner(x.g, `cambio-${x.id}-${d}`, { t: 'cambio', p: x.id, d, c, ...(h && { h }), ...(y !== undefined && { y: y ? [y.c, y.h || ''] : 0 }), n: [S.gente[n].tipos[c]?.n, h].filter(Boolean).join(', ') }, i < l.length - 1); } finally { suyos(x.g); } }); };
/** Lo que me han cambiado otros, si les he dado permiso. Primero se publican mis turnos y luego se quita el recado. */
async function recados(g) {
  const l = Object.entries(g.cosas).filter(([id, c]) => c.o?.t === 'cambio' && c.o.p === g.yo && id === `cambio-${g.yo}-${c.o.d}`); if (!l.length) return; let toca = false;
  for (const [, c] of l) if (g.turnos && (g.edita || []).includes(c.por) && N.esDia(c.o.d) && (!c.o.c || mio().tipos[c.o.c])) { N.pon(mio(), c.o.d, c.o.c, c.o.h, otroTurno(c.o)); toca = true; }
  if (toca) guardar(S.yo); await misTurnos(g); for (const [id] of l) await G.poner(g, id, null, true).catch(e => { if (e.status !== 409) throw e; });
}
/** Los turnos que pasan los demás se ven en la pestaña Turnos como los de cualquiera. */
function suyos(g) {
  for (const [id, c] of Object.entries(g.cosas)) if (c.o?.t === 'turnos' && id === 'turnos-' + c.por && c.por !== g.yo) {
    const p = N.descifrar(c.o.c); if (!p || p.nombre === S.yo) continue; const ya = S.gente[p.nombre], n = N.juntar(ya, p);
    // Lo que se le ha cambiado y su aparato aún no ha apuntado.
    for (const x of Object.values(g.cosas)) if (x.o?.t === 'cambio' && x.o.p === c.por && Array.isArray(c.o.e) && c.o.e.includes(x.por) && N.esDia(x.o.d)) if (!x.o.c || p.tipos[x.o.c]) N.pon(n, x.o.d, x.o.c, x.o.h, otroTurno(x.o));
    if (!ya || N.escribir(ya) !== N.escribir(n)) { S.gente[p.nombre] = n; guardar(p.nombre); }
  }
}
/** Todo lo que se ve, para no rehacer la página si no ha cambiado nada. */
let traido = 0; const huella = () => JSON.stringify([grupos, Object.values(S.gente).map(N.escribir), K?.cosas]);
/** Trae lo de los demás y manda lo mío. Solo una vez a la vez. */
const poner = () => trayendo ||= turno(async () => {
  if (!J.activo() || !S.yo) return; traido = Date.now(); const antes = huella(); try { const n = await J.traer(); grupos = (await J.todos()).map(g => { const ya = grupos.find(x => x.id === g.id); return ya ? Object.assign(ya, g) : g; }); for (const g of grupos) if (!g.fuera) { suyos(g); await recados(g); await sincronizarComida(g); if (g.turnos || g.cosas['turnos-' + g.yo]?.o) { await misTurnos(g); await J.guardar(g); } } if (n.length && !document.hidden) avisar(n.length === 1 ? n[0].x : `${n[0].x} y ${n.length - 1} más`); if (huella() !== antes) { indice = null; if (!$('#hoja').open || dia) pintar(); } } catch (e) { console.warn(e); }
}).finally(() => { trayendo = null; });
(async () => { grupos = await J.todos().catch(() => []); if (location.hash === '#juntos') { history.replaceState(null, '', location.pathname); vista = 'juntos'; }
  if (A && location.search === '?comida') { vista = 'comida'; if (A.pendiente) recibirComida(A.pendiente()); } pintar(); recibir(); poner(); })();
document.addEventListener('visibilitychange', () => { if (!document.hidden) { ponerAlDia(); poner(); } });
setInterval(() => { if (!document.hidden) poner(); }, 60000);
