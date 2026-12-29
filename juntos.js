// Grupos en este aparato: dónde se guardan y cómo se cuentan los cambios. Lo usan la página y el aviso de fondo.
(function (raiz) {
  const A = raiz.Android, G = raiz.Grupo;
  const SERVICIO = 'https://ronin-compartir.ronin-compartir.workers.dev'; G.ponerBase(raiz.SERVICIO_PRUEBA || SERVICIO);
  const db = () => new Promise((si, no) => { const r = indexedDB.open('juntos', 1); r.onupgradeneeded = () => r.result.createObjectStore('g', { keyPath: 'id' }); r.onsuccess = () => si(r.result); r.onerror = () => no(r.error); });
  const con = async (modo, f) => { const d = await db(); try { return await new Promise((si, no) => { const t = d.transaction('g', modo), r = f(t.objectStore('g')); t.oncomplete = () => si(r.result); t.onerror = t.onabort = () => no(t.error); }); } finally { d.close(); } };
  const J = {
    activo: () => !!(raiz.SERVICIO_PRUEBA || SERVICIO),
    todos: async () => A ? JSON.parse(A.grupos()) : con('readonly', s => s.getAll()),
    guardar: async g => { if (A) { if (!A.grupo(g.id, JSON.stringify(g))) throw new Error('No se ha podido guardar en este móvil'); } else await con('readwrite', s => s.put(g)); },
    olvidar: async id => { if (A) A.grupo(id, ''); else await con('readwrite', s => s.delete(id)); },
    meta: g => g.cosas.meta?.o || {},
    nombre: g => String(J.meta(g).n || 'Grupo').slice(0, 40),
    quien: (g, id) => g.gente.find(m => m.id === id)?.nombre || 'Alguien',
    /** Un cambio, en una frase. Devuelve null si no merece aviso. */
    dice(g, c) {
      const o = c.o || c.antes, q = J.quien(g, c.por), t = '«' + String(o.x || '').slice(0, 60) + '»';
      if (o.t === 'tarea' || o.t === 'evento') return !c.o ? `${q} ha quitado ${t}` : !c.antes ? `${q} ha añadido ${t}${J.cuando(o)}` : c.o.ok && !c.antes.ok ? `${q} ha hecho ${t}` : `${q} ha cambiado ${t}${J.cuando(o)}`;
      if (o.t === 'turnos') return c.o && c.o.c !== c.antes?.c ? `${q} ha ${c.antes ? 'cambiado' : 'compartido'} sus turnos` : null;
      if (o.t === 'cambio') return c.o && o.p === g.yo && (g.edita || []).includes(c.por) ? `${q} ha cambiado tu turno del ${Number(o.d.slice(8))}/${Number(o.d.slice(5, 7))}: ${o.c ? String(o.n || o.c).slice(0, 20) : 'libre'}` : null;
      if (o.t === 'ficha') return c.o ? `Hay cambios en ${String(o.nombre).slice(0, 30)}` : null;
      return null;
    },
    cuando: o => (o.d ? ', el ' + Number(o.d.slice(8)) + '/' + Number(o.d.slice(5, 7)) : '') + (o.h ? ' a las ' + o.h : ''),
    /** Lo nuevo de todos los grupos. Un grupo del que te han quitado se queda, marcado. */
    async traer() {
      const r = []; for (const g of await J.todos()) { if (g.fuera) continue; const antes = JSON.stringify(g); try { const n = await G.traer(g); for (const c of n) { const x = J.dice(g, c); if (x) r.push({ g, x }); } } catch (e) { if (e.status === 403) g.fuera = true; else if (e.status !== 0) throw e; } if (JSON.stringify(g) !== antes) { const ya = (await J.todos()).find(x => x.id === g.id); if (ya && ya.rev <= g.rev) await J.guardar({ ...g, turnos: ya.turnos, edita: ya.edita }); } }
      return r;
    }
  };
  raiz.Juntos = J;
})(self);
