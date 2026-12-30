// Lo que no depende de la pantalla: leer y escribir los turnos, compartirlos y pasarlos a un calendario.
// El formato .md es el mismo que lee la app Tareas de Android (Turnos.kt): si cambia aquí, cambia allí.
(function (raiz) {
  const TIPOS = () => ({ M: { n: 'Mañana', h: '6:00 a 14:00' }, T: { n: 'Tarde', h: '14:00 a 22:00' }, N: { n: 'Noche', h: '22:00 a 6:00' } });
  const dos = n => String(n).padStart(2, '0');
  const iso = d => d.getFullYear() + '-' + dos(d.getMonth() + 1) + '-' + dos(d.getDate());
  const fecha = s => { const [a, m, d] = s.split('-').map(Number); return new Date(a, m - 1, d, 12); };
  const mas = (s, n) => { const d = fecha(s); d.setDate(d.getDate() + n); return iso(d); };
  const esDia = s => /^\d{4}-\d{2}-\d{2}$/.test(s) && iso(fecha(s)) === s;

  // Horas solo para un día, y color de un tipo: «2026-12-12 M 10:00 a 15:00» y «M: Mañana, 6:00 a 14:00 #80d4d9 descanso 30» (minutos que no se cuentan).
  const HORAS = /^\d{1,2}:\d{2} a \d{1,2}:\d{2}$/, COLOR = /^#[0-9a-f]{6}$/;
  /** Las horas de ese día: las suyas, o las de su turno. */
  const hora = (p, d) => (p.horas || {})[d] || (p.tipos[p.dias[d]] || {}).h || '';
  /** El segundo turno de un día, { c, h }. Sus horas: las suyas o las de su tipo. */
  const segundo = (p, d) => { const q = (p.dos || {})[d]; return q && p.dias[d] ? { c: q.c, h: q.h || (p.tipos[q.c] || {}).h || '' } : null; };
  /** Pone el turno de un día, con horas propias si las trae. Sin turno, queda libre. [y] es el segundo turno: sin decir nada se conserva si el primero no cambia, y vacío lo quita. */
  function pon(p, d, c, h, y) { p.horas ||= {}; p.dos ||= {}; if (y === undefined ? p.dias[d] !== c : true) delete p.dos[d]; if (c && y && p.tipos[y.c]) p.dos[d] = { c: y.c, h: HORAS.test(y.h) && y.h !== p.tipos[y.c].h ? y.h : '' }; if (c) p.dias[d] = c; else delete p.dias[d]; if (c && h && HORAS.test(h) && h !== (p.tipos[c] || {}).h) p.horas[d] = h; else delete p.horas[d]; }

  function leer(md, nombre) {
    const p = { nombre: nombre || '', tipos: {}, dias: {}, horas: {}, dos: {}, notas: {}, rotas: [], resto: [] }, ico = {};
    for (const l of String(md).split(/\r?\n/)) {
      let m;
      if ((m = l.match(/^# Turnos de (.+)$/))) { if (!p.nombre) p.nombre = m[1].trim(); }
      else if ((m = l.match(/^(\d{4}-\d{2}-\d{2}) (\p{L})(?: (\d{1,2}:\d{2} a \d{1,2}:\d{2}))?\s*$/u)) && esDia(m[1])) { p.dias[m[1]] = m[2].toUpperCase(); if (m[3]) p.horas[m[1]] = m[3]; }
      else if ((m = l.match(/^(\p{L}): ([^,]+?)(?:, (.*?))?(?: (#[0-9a-f]{6}))?(?: descanso (\d{1,3}))?$/u))) p.tipos[m[1].toUpperCase()] = { n: m[2].trim(), h: (m[3] || '').trim(), ...(m[4] && { c: m[4] }), ...(Number(m[5]) && { b: Number(m[5]) }) };
      // Lo de aquí abajo una versión anterior no lo entiende, pero lo conserva tal cual.
      else if ((m = l.match(/^(\d{4}-\d{2}-\d{2}) \+ (\p{L})(?: (\d{1,2}:\d{2} a \d{1,2}:\d{2}))?\s*$/u)) && esDia(m[1])) p.dos[m[1]] = { c: m[2].toUpperCase(), h: m[3] || '' };
      else if ((m = l.match(/^Icono (\p{L}): ([a-z]+)\s*$/u))) ico[m[1].toUpperCase()] = m[2];
      else if ((m = l.match(/^Rotación ([^:]+): ([\p{L}.]{1,90})\s*$/u))) p.rotas.push({ n: m[1].trim(), s: m[2].toUpperCase() });
      else if ((m = l.match(/^Puesta (\d{4}-\d{2}-\d{2}) (\d{4}-\d{2}-\d{2}): ([\p{L}.]{1,90})\s*$/u)) && esDia(m[1]) && esDia(m[2])) p.puesta = { de: m[1], a: m[2], s: m[3].toUpperCase() };
      else if ((m = l.match(/^Nota (\d{4}-\d{2}-\d{2}): (.+)$/)) && esDia(m[1])) p.notas[m[1]] = m[2].trim().split(' // ').join('\n');
      else if (l.trim()) p.resto.push(l);
    }
    if (!Object.keys(p.tipos).length) p.tipos = TIPOS();
    for (const c in ico) if (p.tipos[c]) p.tipos[c].i = ico[c];
    for (const d in p.dos) if (!p.dias[d]) delete p.dos[d];
    return p;
  }
  function escribir(p) {
    const t = Object.entries(p.tipos).map(([c, x]) => `${c}: ${x.n}${x.h ? ', ' + x.h : ''}${x.c ? ' ' + x.c : ''}${x.b ? ' descanso ' + x.b : ''}`);
    t.push(...Object.entries(p.tipos).filter(([, x]) => x.i).map(([c, x]) => `Icono ${c}: ${x.i}`), ...(p.rotas || []).map(r => `Rotación ${r.n}: ${r.s}`), ...(p.puesta ? [`Puesta ${p.puesta.de} ${p.puesta.a}: ${p.puesta.s}`] : []));
    const d = Object.keys(p.dias).sort().flatMap(k => { const q = (p.dos || {})[k]; return [`${k} ${p.dias[k]}${(p.horas || {})[k] ? ' ' + p.horas[k] : ''}`, ...(q ? [`${k} + ${q.c}${q.h ? ' ' + q.h : ''}`] : [])]; }), n = Object.keys(p.notas || {}).sort().map(k => `Nota ${k}: ${p.notas[k].split(/\s*\n\s*/).filter(Boolean).join(' // ')}`);
    return [`# Turnos de ${p.nombre}`, ...t, '', ...d, ...(n.length ? ['', ...n] : []), ...(p.resto && p.resto.length ? ['', ...p.resto] : [])].join('\n') + '\n';
  }

  const a64 = s => btoa(String.fromCharCode(...new TextEncoder().encode(s))).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
  const de64 = s => new TextDecoder().decode(Uint8Array.from(atob(s.replace(/-/g, '+').replace(/_/g, '/')), c => c.charCodeAt(0)));
  /** Desde el primer día del mes pasado hasta el último turno puesto, un año como mucho. */
  function codigo(p, hoy) {
    const h = fecha(hoy); const desde = iso(new Date(h.getFullYear(), h.getMonth() - 1, 1, 12));
    const ult = Object.keys(p.dias).sort().pop() || desde; let c = '';
    for (let d = desde, i = 0; d <= ult && i < 400; d = mas(d, 1), i++) c += p.dias[d] || '.';
    const x = Object.fromEntries(Object.entries(p.horas || {}).filter(([d]) => d >= desde && d <= ult && p.dias[d]).sort()), y = Object.fromEntries(Object.entries(p.dos || {}).filter(([d]) => d >= desde && d <= ult && p.dias[d]).sort().map(([d, q]) => [d, q.h ? [q.c, q.h] : [q.c]]));
    return a64(JSON.stringify({ v: 1, n: p.nombre, t: Object.entries(p.tipos).map(([k, x]) => [k, x.n, x.h, ...(x.c || x.b || x.i ? [x.c || ''] : []), ...(x.b || x.i ? [x.b || 0] : []), ...(x.i ? [x.i] : [])]), d: desde, c, ...(Object.keys(x).length && { x }), ...(Object.keys(y).length && { y }) }));
  }
  /** Lo que llega de otra persona no es de fiar: se comprueba todo y se recorta. */
  function descifrar(s) {
    const m = String(s).match(/(?:#t=|RONIN-TURNOS:)?([A-Za-z0-9_-]{20,})\s*$/); if (!m) return null;
    try {
      const o = JSON.parse(de64(m[1])); const corto = (x, n) => String(x == null ? '' : x).replace(/[\r\n]+/g, ' ').trim().slice(0, n);
      if (o.v !== 1 || !esDia(o.d) || typeof o.c !== 'string' || o.c.length > 400 || !Array.isArray(o.t)) return null;
      const p = { nombre: limpio(corto(o.n, 30)), tipos: {}, dias: {}, horas: {}, dos: {}, notas: {}, rotas: [], resto: [], desde: o.d }; if (!p.nombre) return null;
      for (const [k, n, h, q, b, i] of o.t.slice(0, 12)) if (/^\p{L}$/u.test(k)) p.tipos[k.toUpperCase()] = { n: corto(n, 20).replace(/,/g, ' ') || k, h: corto(h, 24), ...(COLOR.test(q) && { c: q }), ...(Number.isInteger(b) && b > 0 && b <= 600 && { b }), ...(typeof i === 'string' && /^[a-z]{2,12}$/.test(i) && { i }) };
      [...o.c].forEach((c, i) => { if (/^\p{L}$/u.test(c)) p.dias[mas(o.d, i)] = c.toUpperCase(); });
      for (const [d, h] of Object.entries(o.x || {}).slice(0, 400)) if (p.dias[d] && HORAS.test(h)) p.horas[d] = h;
      for (const [d, q] of Object.entries(o.y || {}).slice(0, 400)) if (p.dias[d] && Array.isArray(q) && p.tipos[q[0]]) p.dos[d] = { c: q[0], h: HORAS.test(q[1]) ? q[1] : '' };
      return p;
    } catch (e) { return null; }
  }
  /** Lo nuevo de alguien sobre lo que ya había: se conserva lo anterior a lo que trae. */
  function juntar(ya, p) { const de = (o = {}) => Object.fromEntries(Object.entries(o).filter(([d]) => d < p.desde)); return { nombre: p.nombre, tipos: p.tipos, dias: { ...de(ya?.dias), ...p.dias }, horas: { ...de(ya?.horas), ...p.horas }, dos: { ...de(ya?.dos), ...p.dos }, notas: ya?.notas || {}, rotas: ya?.rotas || [], resto: ya ? ya.resto : [] }; }
  /** Nombre que vale como nombre de archivo en cualquier sistema y en Obsidian. */
  const limpio = s => String(s).replace(/[\\/:*?"<>|#^[\]\n\r]/g, ' ').replace(/\s+/g, ' ').replace(/^[. ]+|[. ]+$/g, '').slice(0, 30);

  const entre = (a, b) => Math.round((fecha(b) - fecha(a)) / 864e5);
  /** Qué toca ese día en una rotación que empieza en `de`: una letra, o nada si es libre. */
  const tocaRota = (s, de, d) => { const n = [...s], c = n[((entre(de, d) % n.length) + n.length) % n.length]; return c === '.' ? '' : c; };
  /** Qué cambiaría al poner una rotación. Un día se ha tocado a mano si no es lo que puso la última vez. */
  function verRota(p, s, de, a, respeta = true) {
    const cambian = [], fijos = [], u = p.puesta;
    for (let d = de, i = 0; d <= a && i < 800; d = mas(d, 1), i++) { const c = tocaRota(s, de, d), ya = p.dias[d] || '', propio = !!(p.horas || {})[d] || !!(p.dos || {})[d]; if (c === ya && (respeta || !propio)) continue;
      if (respeta && u && d >= u.de && d <= u.a && ya !== tocaRota(u.s, u.de, d)) fijos.push(d); else cambian.push([d, c]); }
    return { cambian, fijos };
  }

  // Son pocas y se piden cientos de veces por pantalla: se recuerdan.
  const vistas = new Map();
  const horas = h => { let v = vistas.get(h); if (v === undefined) { const m = String(h).match(/(\d{1,2}):(\d{2})\D+(\d{1,2}):(\d{2})/); v = m ? m.slice(1).map(Number) : null; if (vistas.size > 500) vistas.clear(); vistas.set(h, v); } return v; };
  /** Archivo .ics con hora local, que entienden el Calendario del iPhone y el de Google. */
  function ics(p, desde) {
    const e = s => String(s).replace(/[\\;,]/g, x => '\\' + x).replace(/\n/g, ' '); const q = s => s.replace(/-/g, '');
    const l = ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//93 Ronins//Turnos//ES'];
    for (const d of Object.keys(p.dias).sort()) {
      if (d < desde) continue; const s = segundo(p, d);
      for (const [c, x, n] of [[p.dias[d], hora(p, d), ''], ...(s ? [[s.c, s.h, '-2']] : [])]) { const t = p.tipos[c] || { n: c, h: '' }, h = horas(x);
      l.push('BEGIN:VEVENT', `UID:${q(d)}${n}-${encodeURIComponent(p.nombre)}@turnos.93ronins`, `DTSTAMP:${q(d)}T000000Z`);
      if (h) { const fin = h[2] * 60 + h[3] <= h[0] * 60 + h[1] ? mas(d, 1) : d; l.push(`DTSTART:${q(d)}T${dos(h[0])}${dos(h[1])}00`, `DTEND:${q(fin)}T${dos(h[2])}${dos(h[3])}00`); }
      else l.push(`DTSTART;VALUE=DATE:${q(d)}`, `DTEND;VALUE=DATE:${q(mas(d, 1))}`);
      l.push(`SUMMARY:${e(t.n)} · ${e(p.nombre)}`, 'END:VEVENT'); }
    }
    return l.concat('END:VCALENDAR').join('\r\n') + '\r\n';
  }
  /** Se sabe algo de ese día: está entre su primer y su último turno puesto. */
  const sabe = (p, d) => { let a = false, b = false; for (const k in p.dias) { if (k <= d) a = true; if (k >= d) b = true; if (a && b) return true; } return false; };
  /** Ratos en los que trabaja ese día, en minutos, contando la noche que viene de ayer. null si no se sabe. */
  function ocupado(p, d) {
    if (!sabe(p, d)) return null; const r = [];
    for (const [k, x] of [[mas(d, -1), -1440], [d, 0]]) for (const q of p.dias[k] ? [hora(p, k), segundo(p, k)?.h].filter(z => z != null) : []) { const h = horas(q); if (!h) { if (x) continue; return null; } const a = h[0] * 60 + h[1]; let b = h[2] * 60 + h[3]; if (b <= a) b += 1440; if (b + x > 0) r.push([Math.max(0, a + x), Math.min(1440, b + x)]); }
    return r;
  }
  /** Ratos de una hora o más en que todos libran, desde las 7:00 hasta medianoche. null si de alguien no se sabe. */
  function libres(ps, d) {
    const l = []; for (const p of ps) { const o = ocupado(p, d); if (!o) return null; l.push(...o); }
    const r = []; let t = 420; for (const [a, b] of l.sort((x, y) => x[0] - y[0])) { if (a - t >= 60) r.push([t, a]); t = Math.max(t, b); } if (1440 - t >= 60) r.push([t, 1440]); return r;
  }
  /** Minutos trabajados con esas horas, sin el descanso de su turno. null si no tiene horas. */
  function minutos(x, t) { const h = horas(x); if (!h) return null; let m = h[2] * 60 + h[3] - h[0] * 60 - h[1]; if (m <= 0) m += 1440; const b = (t || {}).b || 0; return b < m ? m - b : m; }
  /** Lo trabajado entre dos días, los dos incluidos. Una noche cuenta entera en el día en que empieza. `sin`: turnos sin horas. */
  function suma(p, desde, hasta) { let m = 0, sin = 0; for (const [d, c] of Object.entries(p.dias)) if (d >= desde && d <= hasta) { const x = minutos(hora(p, d), p.tipos[c]); if (x == null) sin++; else m += x; const s = segundo(p, d); if (s) { const y = minutos(s.h, p.tipos[s.c]); if (y == null) sin++; else m += y; } } return { m, sin }; }
  /** Todo lo de un informe: turnos y minutos de cada tipo, y días de cada clase. `fies` son los festivos y `mas` las demás personas, para los días libres a la vez. */
  function informe(p, desde, hasta, fies = {}, mas_ = []) {
    const r = { tipos: {}, m: 0, sin: 0, trabaja: 0, libres: 0, juntos: 0, festivos: 0, finde: 0, noches: 0 }, k = Object.keys(p.dias).sort(), ini = desde > k[0] ? desde : k[0], fin = hasta < k[k.length - 1] ? hasta : k[k.length - 1]; if (!k.length) return r;
    for (let d = ini; d <= fin; d = mas(d, 1)) {
      if (!p.dias[d]) { r.libres++; if (mas_.length && mas_.every(q => sabe(q, d) && !q.dias[d])) r.juntos++; continue; }
      const s = segundo(p, d); let noche = false; r.trabaja++; if (fies[d]) r.festivos++; if ([0, 6].includes(fecha(d).getDay())) r.finde++;
      for (const [c, x] of [[p.dias[d], hora(p, d)], ...(s ? [[s.c, s.h]] : [])]) { const m = minutos(x, p.tipos[c]), v = horas(x), t = r.tipos[c] ||= { n: 0, m: 0 }; t.n++; if (m == null) r.sin++; else { t.m += m; r.m += m; } if (v && v[2] * 60 + v[3] <= v[0] * 60 + v[1]) noche = true; } if (noche) r.noches++;
    } return r;
  }
  /** El turno que mejor encaja con unas horas: el que las tiene iguales, o el que empieza más cerca. */
  function tipoPara(p, x) {
    const h = horas(x); let mejor = Object.keys(p.tipos)[0], dist = Infinity;
    for (const [c, t] of Object.entries(p.tipos)) { const v = horas(t.h); if (!v || !h) continue; if (String(v) === String(h)) return c; const a = Math.abs(v[0] * 60 + v[1] - h[0] * 60 - h[1]), q = Math.min(a, 1440 - a); if (q < dist) { dist = q; mejor = c; } }
    return mejor;
  }
  /** Una alarma por línea, «2027-01-11 05:00 Mañana», para lo que queda por sonar en [dias] días. Regla: { c, m } son minutos antes de entrar, { c, a } una hora fija y { c, no } ninguna. sueltos: { día: [horas, o fecha y hora] }, que mandan sobre las de su turno. */
  function alarmas(p, reglas, ahora, sueltos = {}, cuantos = 45) {
    const d0 = iso(ahora), r = []; const dos = x => String(x).padStart(2, '0');
    for (let i = 0; i <= cuantos; i++) { const d = mas(d0, i), c = p.dias[d], h = String(hora(p, d)).match(/(\d{1,2})(?:[:.h](\d{2}))?/), da = x => { if (x > ahora) r.push(`${iso(x)} ${dos(x.getHours())}:${dos(x.getMinutes())} ${c ? p.tipos[c]?.n || c : 'Alarma'}`); };
      if (sueltos[d]) { for (const a of sueltos[d]) { const o = a.slice(-5), x = fecha(a.length > 5 ? a.slice(0, 10) : suenaEl(p, d, a)); x.setHours(...o.split(':').map(Number), 0, 0); da(x); } continue; }
      if (!c) continue;
      for (const q of reglas) { if (q.c !== c || q.no) continue; const x = fecha(d); if (q.a) x.setHours(...q.a.split(':').map(Number), 0, 0); else { if (!h) continue; x.setHours(+h[1], +(h[2] || 0) - q.m, 0, 0); }
        da(x); } }
    return [...new Set(r)].sort();
  }
  /** Entrando de madrugada, una hora de la noche es de la víspera. */
  function suenaEl(p, d, a) { const h = String(hora(p, d)).match(/\d{1,2}/); return h && +h[0] < 6 && +a.slice(0, 2) >= 18 ? mas(d, -1) : d; }
  /** Avisos de una tarea, como en la nota: «aviso 30 min, alarma 1 d 20:00». null si no hay nada dicho y [] si es «sin aviso». antes va en minutos; con a, la hora es esa y antes son días enteros. */
  function avisosLeer(s) { if (!s) return null; if (s === 'sin aviso') return []; const r = s.split(', ').map(p => { const m = p.match(/^(aviso|alarma)(?: (\d{1,5}) (min|h|d))?(?: (\d{1,2}:\d{2}))?$/); return m && { al: m[1] === 'alarma', antes: (Number(m[2]) || 0) * { h: 60, d: 1440, min: 1 }[m[3] || 'min'], ...(m[4] && { a: m[4].padStart(5, '0') }) }; }); return r.every(Boolean) ? r : null; }
  const avisosTexto = l => !l ? '' : !l.length ? 'sin aviso' : [...new Set(l.map(q => (q.al ? 'alarma' : 'aviso') + (!q.antes ? '' : q.antes % 1440 === 0 ? ` ${q.antes / 1440} d` : q.antes % 60 === 0 ? ` ${q.antes / 60} h` : ` ${q.antes} min`) + (q.a ? ' ' + q.a : '')))].join(', ');
  /** Cuándo suena uno; null si no tiene hora de la que partir. */
  function avisoCuando(d, h, q) { if (!q.a && !h) return null; const x = fecha(d), [a, b] = (q.a || h).split(':').map(Number); x.setHours(a, b, 0, 0); if (q.a) x.setDate(x.getDate() - q.antes / 1440); else x.setMinutes(x.getMinutes() - q.antes); return x; }
  /** Domingo de Pascua de ese año. */
  function pascua(a) { const g = a % 19, c = Math.floor(a / 100), h = (c - Math.floor(c / 4) - Math.floor((8 * c + 13) / 25) + 19 * g + 15) % 30, i = h - Math.floor(h / 28) * (1 - Math.floor(29 / (h + 1)) * Math.floor((21 - g) / 11)), j = (a + Math.floor(a / 4) + i + 2 - c + Math.floor(c / 4)) % 7, l = i - j, m = 3 + Math.floor((l + 40) / 44); return iso(new Date(a, m - 1, l + 28 - 31 * Math.floor(m / 4), 12)); }
  // Lo que cambia cada año según el decreto de la Comunidad de Madrid: qué se quita y qué se pone. Los dos locales de cada municipio se añaden a mano.
  const DECRETO = { 2026: [['11-01', '12-06'], { '11-02': 'Todos los Santos', '12-07': 'Día de la Constitución' }], 2027: [['05-02', '08-15'], { '03-19': 'San José', '08-16': 'Asunción de la Virgen' }] };
  /** Festivos de la Comunidad de Madrid, { día: nombre }. De un año sin decreto apuntado, los de fecha fija y Semana Santa. */
  function festivos(a) {
    const r = {}, p = pascua(a), [no, si] = DECRETO[a] || [[], {}];
    for (const [d, n] of Object.entries({ '01-01': 'Año Nuevo', '01-06': 'Reyes', '05-01': 'Día del Trabajo', '05-02': 'Comunidad de Madrid', '08-15': 'Asunción de la Virgen', '10-12': 'Fiesta Nacional', '11-01': 'Todos los Santos', '12-06': 'Día de la Constitución', '12-08': 'Inmaculada Concepción', '12-25': 'Navidad', ...si })) if (!no.includes(d)) r[a + '-' + d] = n;
    r[mas(p, -3)] = 'Jueves Santo'; r[mas(p, -2)] = 'Viernes Santo'; return r;
  }
  /** Número de semana, de lunes a domingo: la primera del año es la que tiene su primer jueves. */
  function numSemana(d) { const j = mas(d, 3 - (fecha(d).getDay() + 6) % 7); return 1 + Math.floor(Math.round((fecha(j) - fecha(j.slice(0, 4) + '-01-01')) / 864e5) / 7); }
  const N = { avisosLeer, avisosTexto, avisoCuando, festivos, decreto: a => a in DECRETO, numSemana, suenaEl, alarmas, minutos, suma, tipoPara, hora, pon, HORAS, sabe, libres, TIPOS, iso, fecha, mas, esDia, leer, escribir, codigo, descifrar, limpio, segundo, juntar, entre, tocaRota, verRota, informe, ics, horas };
  if (typeof module !== 'undefined') module.exports = N; else raiz.Nucleo = N;
})(this);
