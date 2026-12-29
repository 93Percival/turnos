// Saca los turnos de la captura de otra app (Supershift y parecidas): un mes en cuadrícula. Nunca guarda nada solo.
// La cuenta de la cuadrícula es la misma que la de Cuadrante.kt, en la app Tareas: si cambia aquí, cambia allí.
(function (raiz) {
  const N = raiz.Nucleo || require('./nucleo.js'), MESES = ['enero', 'febrero', 'marzo', 'abril', 'mayo', 'junio', 'julio', 'agosto', 'septiembre', 'octubre', 'noviembre', 'diciembre'];
  const medio = l => l.length ? [...l].sort((a, b) => a - b)[l.length >> 1] : null, llano = s => s.trim().toLowerCase().normalize('NFD').replace(/\p{M}/gu, '');
  const HORA = /^\D{0,1}(\d{1,2})[:.](\d{2})\D{0,1}$/, RANGO = /(\d{1,2})[:.](\d{2})\D{1,5}(\d{1,2})[:.](\d{2})/, bien = (h, m) => h < 25 && m < 60, min = l => l ? [l[0] * 60 + l[1], l[2] * 60 + l[3]] : null;
  /** «19:00» encima de «1:00» es un turno de 19:00 a 1:00. */
  function rangos(ps) {
    const r = [], usada = new Set(), horas = ps.map(p => ({ p, m: p.s.match(HORA) })).filter(x => x.m && bien(+x.m[1], +x.m[2])).sort((a, b) => a.p.cy - b.p.cy);
    for (const p of ps) { const m = p.s.match(RANGO); if (m && bien(+m[1], +m[2]) && bien(+m[3], +m[4])) r.push({ cx: p.cx, cy: p.cy, h: [+m[1], +m[2], +m[3], +m[4]] }); }
    for (const a of horas) { if (usada.has(a)) continue; const b = horas.find(b => b !== a && !usada.has(b) && Math.abs(a.p.cx - b.p.cx) < a.p.w * .6 && b.p.cy - a.p.cy > a.p.h * .5 && b.p.cy - a.p.cy < a.p.h * 2.6); if (b) { usada.add(a); usada.add(b); r.push({ cx: a.p.cx, cy: a.p.cy, h: [+a.m[1], +a.m[2], +b.m[1], +b.m[2]] }); } }
    return r;
  }
  /** El turno que ya tiene esas horas, o uno nuevo. */
  function tipo(tipos, h) {
    const q = min(h), l = Object.entries(tipos).map(([c, t]) => [c, min(N.horas(t.h))]).filter(x => x[1]), cerca = (a, b) => { const d = Math.abs(a - b) % 1440; return Math.min(d, 1440 - d); };
    const ya = l.find(([, t]) => t[0] === q[0] && t[1] === q[1]) || l.find(([, t]) => cerca(t[0], q[0]) <= 30 && cerca(t[1], q[1]) <= 60); if (ya) return ya[0];
    const c = [...'ABCDEFGHIJKOPQRSUVWXYZ'].find(c => !tipos[c]); if (!c) return null; const s = (a, b) => a + ':' + String(b).padStart(2, '0');
    tipos[c] = { n: 'Turno de ' + s(h[0], h[1]), h: s(h[0], h[1]) + ' a ' + s(h[2], h[3]) }; return c;
  }
  /** Dónde está cada día, aunque falten números: se prueban las siete maneras de empezar el mes y gana la que cuadra con más números. */
  function cuadricula(ps, ancho) {
    const n = ps.filter(p => /^\d{1,2}$/.test(p.s) && +p.s >= 1 && +p.s <= 31).map(p => ({ n: +p.s, cx: p.cx, cy: p.cy, h: p.h }));
    const dx = [], dy = []; for (const a of n) for (const b of n) { if (b.n === a.n + 1 && Math.abs(b.cy - a.cy) < a.h && b.cx > a.cx) dx.push(b.cx - a.cx); if (b.n === a.n + 7 && Math.abs(b.cx - a.cx) < a.h * 1.5 && b.cy > a.cy) dy.push(b.cy - a.cy); }
    const X = medio(dx), Y = medio(dy); if (!X || !Y) return [];
    return [0, 1, 2, 3, 4, 5, 6].map(o => {
      const c = n.map(p => ({ ...p, c: (p.n - 1 + o) % 7, f: Math.floor((p.n - 1 + o) / 7) })), x0 = medio(c.map(p => p.cx - p.c * X)), y0 = medio(c.map(p => p.cy - p.f * Y));
      const v = new Set(c.filter(p => Math.abs(p.cx - x0 - p.c * X) < X * .3 && Math.abs(p.cy - y0 - p.f * Y) < Y * .3).map(p => p.n)).size;
      // Si el número va en una esquina, el centro de la casilla sale del ancho de la imagen.
      const m = ancho ? (ancho - 6 * X) / 2 : x0; return { o, v, X, Y, x0: Math.abs(m - x0) < X * .6 ? m : x0, y0 };
    }).sort((a, b) => b.v - a.v);
  }
  function leer(palabras, tipos0, hoy, ancho) {
    const ps = palabras.filter(p => p.s.trim()).map(p => ({ ...p, s: p.s.trim(), cx: p.x + p.w / 2, cy: p.y + p.h / 2 })), tipos = structuredClone(tipos0), H = N.fecha(hoy), l = cuadricula(ps, ancho), g = l[0];
    if (!g || g.v < 10) return null;
    const texto = llano(ps.map(p => p.s).join(' ')), mm = texto.match(new RegExp('\\b(' + MESES.join('|') + ')\\b(?:(?: de)? (20\\d\\d))?')); let a = H.getFullYear(), m = H.getMonth(), dudoso = !mm;
    // El mes empieza en la columna que toca, contando desde el lunes o desde el domingo.
    const casa = (a, m) => { const d = new Date(a, m, 1, 12).getDay(); return [(d + 6) % 7, d].some(o => l.find(x => x.o === o).v >= g.v * .8); };
    if (mm) { m = MESES.indexOf(mm[1]); if (mm[2]) a = +mm[2]; else { const s = m - H.getMonth(); a += s < -6 ? 1 : s > 6 ? -1 : 0; if (!casa(a, m)) a = [a - 1, a + 1].find(x => casa(x, m)) ?? a; } }
    else for (let i = 0; i < 12; i++) { const d = new Date(H.getFullYear(), H.getMonth() + i, 1, 12); if (casa(d.getFullYear(), d.getMonth())) { a = d.getFullYear(); m = d.getMonth(); break; } }
    const tope = new Date(a, m + 1, 0).getDate(), casilla = p => { const c = Math.round((p.cx - g.x0) / g.X), f = Math.floor((p.cy - g.y0) / g.Y + .15), d = f * 7 + c - g.o + 1; return c >= 0 && c < 7 && f >= 0 && d >= 1 && d <= tope ? d : 0; };
    const dias = {}, pon = (d, c, k) => { if (d && (!dias[d] || dias[d][1] > k)) dias[d] = [c, k]; };
    for (const r of rangos(ps)) { const d = casilla(r), c = d && tipo(tipos, r.h); if (c) pon(d, c, 0); }
    for (const p of ps) { const s = llano(p.s); if (s === 'libre' || s === 'descanso') { pon(casilla(p), '', 1); continue; } for (const [c, t] of Object.entries(tipos0)) if (llano(t.n) === s) pon(casilla(p), c, 1); else if (p.s === c) pon(casilla(p), c, 2); }
    if (!Object.keys(dias).length) return null;
    return { tipos, a, m, dudoso, dias: Object.fromEntries(Object.entries(dias).map(([d, x]) => [d, x[0]])) };
  }

  /** La letra clara sobre fondo oscuro se lee mucho mejor del revés. */
  async function preparar(f) {
    const u = URL.createObjectURL(f); try {
      const i = new Image(); i.src = u; await i.decode(); const z = Math.min(1600 / i.naturalWidth, 4000 / i.naturalHeight, i.naturalWidth < 900 ? 2 : 1), c = document.createElement('canvas'); c.width = Math.round(i.naturalWidth * z); c.height = Math.round(i.naturalHeight * z);
      const t = c.getContext('2d', { willReadFrequently: true }); t.drawImage(i, 0, 0, c.width, c.height); const d = t.getImageData(0, 0, c.width, c.height), p = d.data; let s = 0;
      for (let k = 0; k < p.length; k += 4) { const v = p[k] * .3 + p[k + 1] * .59 + p[k + 2] * .11; p[k] = v; s += v; } const oscura = s / (p.length / 4) < 128;
      for (let k = 0; k < p.length; k += 4) { const v = oscura ? 255 - p[k] : p[k]; p[k] = p[k + 1] = p[k + 2] = v; p[k + 3] = 255; } t.putImageData(d, 0, 0); return c;
    } finally { URL.revokeObjectURL(u); }
  }
  /** Lee la imagen en el propio aparato. La primera vez baja el lector, unos 5 MB. */
  async function palabras(f, dice) {
    const c = await preparar(f); if (!raiz.Tesseract) await new Promise((si, no) => { const s = document.createElement('script'); s.src = 'ocr/tesseract.min.js'; s.onload = si; s.onerror = () => no(new Error('No se ha podido bajar el lector. Prueba con conexión.')); document.head.append(s); });
    const b = new URL('ocr/', location.href).href, w = await Promise.race([raiz.Tesseract.createWorker('spa', 1, { workerPath: b + 'worker.min.js', corePath: b + 'tesseract-core-simd-lstm.wasm.js', langPath: b.replace(/\/$/, ''), workerBlobURL: false, cacheMethod: 'none', logger: m => { if (m.status === 'recognizing text') dice(m.progress); } }), new Promise((_, no) => setTimeout(() => no(new Error('El lector tarda demasiado. Mira la conexión y prueba otra vez.')), 90000))]);
    try { await w.setParameters({ tessedit_pageseg_mode: '11' }); const r = await w.recognize(c, {}, { blocks: true, text: false }); return { ancho: c.width, l: (r.data.blocks || []).flatMap(b => b.paragraphs).flatMap(p => p.lines).flatMap(l => l.words).map(x => ({ s: x.text, x: x.bbox.x0, y: x.bbox.y0, w: x.bbox.x1 - x.bbox.x0, h: x.bbox.y1 - x.bbox.y0 })) }; } finally { w.terminate(); }
  }
  const C = { leer, palabras }; if (typeof module !== 'undefined') module.exports = C; else raiz.Captura = C;
})(typeof self === 'undefined' ? globalThis : self);
