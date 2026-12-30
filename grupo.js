// Grupos compartidos: cifra aquí y habla con el servicio. Lo usan la página y el aviso de fondo; Grupo.kt hace lo mismo en Android.
(function (raiz) {
  const b64 = b => btoa(Array.from(new Uint8Array(b), x => String.fromCharCode(x)).join('')).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
  const de64 = s => Uint8Array.from(atob(s.replace(/-/g, '+').replace(/_/g, '/')), c => c.charCodeAt(0));
  const azar = n => b64(crypto.getRandomValues(new Uint8Array(n))), bytes = s => new TextEncoder().encode(s);
  const hash = async s => b64(await crypto.subtle.digest('SHA-256', bytes(s)));
  const clave = k => crypto.subtle.importKey('raw', de64(k), 'AES-GCM', false, ['encrypt', 'decrypt']);
  // El dato va atado a su grupo y a su sitio: el servicio no puede cambiar uno por otro.
  async function cifrar(g, sitio, o) { const iv = crypto.getRandomValues(new Uint8Array(12)), c = new Uint8Array(await crypto.subtle.encrypt({ name: 'AES-GCM', iv, additionalData: bytes(g.id + '|' + sitio) }, await clave(g.k), bytes(JSON.stringify(o)))); const t = new Uint8Array(12 + c.length); t.set(iv); t.set(c, 12); return b64(t); }
  async function abrir(g, sitio, s) { try { const t = de64(s); return JSON.parse(new TextDecoder().decode(await crypto.subtle.decrypt({ name: 'AES-GCM', iv: t.slice(0, 12), additionalData: bytes(g.id + '|' + sitio) }, await clave(g.k), t.slice(12)))); } catch (e) { return null; } }

  let base = ''; const G = { azar, hash, cifrar, abrir, ponerBase: b => { base = b.replace(/\/$/, ''); } };
  async function pedir(metodo, ruta, llave, cuerpo) {
    if (!base) throw Object.assign(new Error('Compartir todavía no está activado'), { status: 0 });
    let r; try { r = await fetch(base + ruta, { method: metodo, headers: { ...(llave && { authorization: 'Bearer ' + llave }), ...(cuerpo && { 'content-type': 'application/json' }) }, body: cuerpo && JSON.stringify(cuerpo) }); } catch (e) { throw Object.assign(new Error('Sin conexión'), { status: 0 }); }
    const o = await r.json().catch(() => ({})); if (!r.ok) throw Object.assign(new Error(o.error || 'El servicio no responde'), { status: r.status, cosa: o.cosa }); return o;
  }
  G.info = () => pedir('GET', '/');
  G.dueno = async llave => { await pedir('POST', '/dueno', null, { hash: await hash(llave) }); };
  /** El nombre propio solo se puede cifrar cuando ya se sabe el grupo: al crear se cifra atado a «nuevo». */
  G.crear = async (dueno, nombre) => { const g = { k: azar(32), llave: azar(32), rev: 0, cosas: {}, gente: [], admin: true }; const r = await pedir('POST', '/g', dueno, { hash: await hash(g.llave), nombre: await cifrar({ id: '', k: g.k }, 'nombre', nombre) }); return { ...g, id: r.g, yo: r.yo }; };
  G.invitar = async (g, web) => { const t = azar(18); await pedir('POST', `/g/${g.id}/invitar`, g.llave, { hash: await hash(t) }); return `${web}#unir=${g.id}.${t}.${g.k}`; };
  G.sinInvitaciones = g => pedir('DELETE', `/g/${g.id}/invitar`, g.llave);
  G.leerEnlace = s => { const m = String(s).match(/#unir=([\w-]{16})\.([\w-]{24})\.([\w-]{43})/); return m && { id: m[1], t: m[2], k: m[3] }; };
  G.unir = async (e, nombre) => { const g = { id: e.id, k: e.k, llave: azar(32), rev: 0, cosas: {}, gente: [], admin: false }; const r = await pedir('POST', '/unir', null, { invitacion: e.t, hash: await hash(g.llave), nombre: await cifrar({ id: '', k: g.k }, 'nombre', nombre) }); if (r.g !== e.id) throw new Error('Esa invitación no es de este grupo'); return { ...g, yo: r.yo }; };
  /** Trae lo nuevo y lo mezcla en [g]. Devuelve lo que han cambiado los demás. */
  G.traer = async g => {
    const cambios = []; for (let mas = true; mas;) {
      const r = await pedir('GET', `/g/${g.id}?desde=${g.rev}`, g.llave); mas = r.mas; g.yo = r.yo; g.gente = await Promise.all(r.gente.map(async m => ({ id: m.id, nombre: String(await abrir({ id: '', k: g.k }, 'nombre', m.nombre) || 'Alguien').slice(0, 40), admin: m.admin, cuando: m.cuando, visto: m.visto }))); g.admin = g.gente.some(m => m.id === g.yo && m.admin);
      for (const c of r.cosas) { const antes = g.cosas[c.id], o = c.blob && await abrir(g, c.id, c.blob); if (c.blob && !o) { g.rev = Math.max(g.rev, c.rev); continue; } g.cosas[c.id] = { rev: c.rev, por: c.por, cuando: c.cuando, o: o || null }; g.rev = Math.max(g.rev, c.rev); if (c.por !== g.yo && (o || antes?.o)) cambios.push({ id: c.id, por: c.por, antes: antes?.o || null, o: o || null }); }
    } return cambios;
  };
  /** Guarda una cosa; con null la borra. Si otra persona la cambió antes, falla y deja puesta la suya. */
  G.poner = async (g, id, o, callado) => {
    try { const r = await pedir('PUT', `/g/${g.id}/i/${id}`, g.llave, { base: g.cosas[id]?.rev || 0, blob: o ? await cifrar(g, id, o) : null, callado }); g.cosas[id] = { rev: r.rev, por: g.yo, cuando: Date.now(), o }; }
    catch (e) { if (e.cosa) g.cosas[id] = { rev: e.cosa.rev, por: e.cosa.por, cuando: e.cosa.cuando, o: e.cosa.blob ? await abrir(g, id, e.cosa.blob) : null }; throw e; }
  };
  G.quitar = (g, m) => pedir('DELETE', `/g/${g.id}/m/${m}`, g.llave);
  G.borrar = g => pedir('DELETE', `/g/${g.id}`, g.llave);
  /** Lee una foto con el servicio, que no la guarda. A diferencia de lo demás, no puede ir cifrada. */
  G.mirar = (g, que, imagen) => pedir('POST', `/g/${g.id}/mirar`, g.llave, { que, imagen });
  G.avisos = (g, endpoint) => pedir('PUT', `/g/${g.id}/push`, g.llave, { endpoint });
  if (typeof module !== 'undefined') module.exports = G; else raiz.Grupo = G;
})(typeof self !== 'undefined' ? self : this);
