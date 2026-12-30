// Lo que no depende de la pantalla en Comida: las notas, juntar cambios, los turnos, la compra, lo que hay en casa y los tiques.
// Todo son cosas sueltas con nombre fijo: plan-<día>, compra-<qué>, casa-<sitio>-<qué>, receta-<qué> y prod-<código>. Son las mismas en las notas, en este aparato y en un grupo.
(function (raiz) {
  const N = typeof module !== 'undefined' ? require('./nucleo.js') : raiz.Nucleo;
  const MOM = { almuerzo: 'Almuerzo', comida: 'Comida', merienda: 'Merienda', cena: 'Cena', tupper: 'En el trabajo' };
  const SITIOS = { nevera: 'Nevera', congelador: 'Congelador', despensa: 'Despensa' };
  const SECC = ['Fruta y verdura', 'Carne y pescado', 'Lácteos y huevos', 'Pan', 'Despensa', 'Congelados', 'Bebida', 'Limpieza e higiene', 'Otros'];
  const TIPOS = ['plan', 'compra', 'casa', 'receta', 'prod'];

  const llano = s => String(s).toLowerCase().normalize('NFD').replace(/\p{M}/gu, '');
  /** Lo que identifica a una cosa: sin tildes, mayúsculas ni plurales. «Limones» y «limón» son lo mismo. */
  const clave = s => (llano(s).replace(/[^a-z0-9]+/g, ' ').trim().split(' ').map(p => p.length > 3 ? p.replace(/s$/, '').replace(/e$/, '') : p).join('-').slice(0, 44).replace(/-+$/, '')) || 'x' + [...String(s)].slice(0, 6).map(c => c.codePointAt(0).toString(36)).join('');
  const linea = (s, n = 80) => String(s ?? '').replace(/\s+/g, ' ').trim().slice(0, n).trim();
  /** Nombre que se puede escribir en una nota sin que se confunda con lo que va detrás. */
  const nombre = s => { const x = linea(String(s ?? '').replace(/[()[\]:#*]/g, ' ')).replace(/^[-–—•.,\s]+/, ''); return x && x[0].toUpperCase() + x.slice(1); };
  const num = s => { const n = Number(String(s ?? '').replace(',', '.')); return Number.isFinite(n) ? n : 0; };
  const red = (n, d = 1) => Math.round(n * 10 ** d) / 10 ** d, coma = n => String(red(n, 2)).replace('.', ',');
  const NUT = [['k', 'kcal'], ['p', 'proteína'], ['a', 'azúcar'], ['g', 'grasa'], ['s', 'sal']];
  const nut = o => { const r = {}; for (const [k] of NUT) if (o && o[k] != null && Number.isFinite(+o[k]) && +o[k] >= 0 && +o[k] < 20000) r[k] = red(+o[k], 2); return Object.keys(r).length ? r : null; };
  const nutTexto = o => NUT.filter(([k]) => o[k] != null).map(([k, n]) => k === 'k' ? `${coma(o[k])} kcal` : `${coma(o[k])} g ${n}`).join(', ');
  const nutLeer = s => { const r = {}; for (const [k, n] of NUT) { const m = llano(s).match(new RegExp('(\\d+(?:[.,]\\d+)?) ?' + (k === 'k' ? 'kcal' : 'g (?:de )?' + llano(n)))); if (m) r[k] = num(m[1]); } return nut(r); };

  // Los catorce que hay que declarar en la Unión Europea, como los llama Open Food Facts.
  const ALER = { milk: 'leche', gluten: 'gluten', eggs: 'huevo', nuts: 'frutos de cáscara', peanuts: 'cacahuetes', soybeans: 'soja', fish: 'pescado', crustaceans: 'crustáceos', molluscs: 'moluscos', celery: 'apio', mustard: 'mostaza', 'sesame-seeds': 'sésamo', lupin: 'altramuces', 'sulphur-dioxide-and-sulphites': 'sulfitos' };
  const alergenos = l => { const v = new Set((Array.isArray(l) ? l : []).map(x => String(x).replace(/^en:/, '')).map(x => ALER[x] || x)); return Object.values(ALER).filter(x => v.has(x)); };
  /** Una raya en la pizarra: ese día no hay nada previsto, que no es lo mismo que estar sin decidir. */
  const NADIE = '-', nadaPlan = s => /^\s*(?:[-–—]+|nada(?: previsto)?)\s*\.?\s*$/i.test(String(s ?? ''));

  /** Deja cada cosa como la escribiría su nota. Lo de otros, y lo escrito a mano, no es de fiar. */
  function limpiar(id, o) {
    if (!o || typeof o !== 'object') return null; const [t] = id.split('-');
    if (t === 'plan') { const d = id.slice(5), r = { t: 'plan' }; if (!N.esDia(d)) return null; for (const k in MOM) { const x = nadaPlan(o[k]) ? NADIE : linea(o[k], 120); if (x) { r[k] = x; if (x !== NADIE && (o.ok || []).includes?.(k)) (r.ok ||= []).push(k); } } return Object.keys(r).length > 1 ? r : null; }
    const x = nombre(o.x); if (!x) return null;
    if (t === 'compra') return { t, x, s: SECC.includes(o.s) ? o.s : seccion(x), ...(linea(o.q, 30) && { q: linea(String(o.q).replace(/[()]/g, ' '), 30) }), ...(linea(o.de, 60) && { de: linea(String(o.de).replace(/[()]/g, ' '), 60) }), ...(o.ok && { ok: true }) };
    if (t === 'casa') { const l = Object.keys(SITIOS).find(s => id.startsWith(`casa-${s}-`)); if (!l) return null;
      const lo = (Array.isArray(o.lo) ? o.lo : []).slice(0, 30).map(q => ({ n: Math.min(red(num(q?.n), 2), 9999), ...(N.esDia(String(q?.d)) && { d: q.d }), ...(N.esDia(String(q?.c)) && { c: q.c, ...(q.v && { v: 1 }) }) })).filter(q => q.n > 0).sort((a, b) => (a.c || '9').localeCompare(b.c || '9') || (a.d || '').localeCompare(b.d || ''));
      return lo.length ? { t, x, l, lo, ...(o.r && { r: true }), ...(/^\d{8,14}$/.test(o.e) && { e: o.e }) } : null; }
    if (t === 'receta') { const i = (Array.isArray(o.i) ? o.i : []).map(s => linea(s, 80)).filter(Boolean).slice(0, 40), n = nut(o.n); return { t, x, r: Math.min(Math.max(Math.round(num(o.r)) || 1, 1), 50), i, ...(n && { n }), ...(String(o.c || '').trim() && { c: String(o.c).replace(/\r/g, '').split('\n').map(s => s.replace(/^\s*(#+|-)\s*/, '').trimEnd()).filter(s => s.trim()).join('\n').slice(0, 4000) }) }; }
    if (t === 'prod' && /^prod-\d{8,14}$/.test(id)) { const n = nut(o.n); return { t, x, ...(linea(o.m, 40) && { m: linea(String(o.m).replace(/[()]/g, ' '), 40) }), ...(n && { n }), ...(alergenos(o.al).length && { al: alergenos(o.al) }), ...(o.ml && { ml: true }) }; }
    return null;
  }
  const orden = o => Array.isArray(o) ? o.map(orden) : o && typeof o === 'object' ? Object.fromEntries(Object.keys(o).sort().map(k => [k, orden(o[k])])) : o;
  const igual = (a, b) => JSON.stringify(orden(a || null)) === JSON.stringify(orden(b || null));
  /** Junta dos cambios hechos a la vez sobre lo mismo: manda lo mío en lo que yo he tocado, y lo suyo en el resto. */
  function mezclar(antes, mio, suyo) {
    if (igual(antes, mio)) return suyo || null; if (igual(antes, suyo) || igual(mio, suyo) || !mio || !suyo) return mio || (igual(antes, suyo) ? null : suyo) || null;
    const r = {}; for (const k of new Set([...Object.keys(mio), ...Object.keys(suyo)])) { const v = igual(antes?.[k], mio[k]) ? suyo[k] : mio[k]; if (v !== undefined) r[k] = v; }
    // Lo comido se marca casilla a casilla.
    if (r.t === 'plan') { const A = antes?.ok || [], M = mio.ok || [], S = suyo.ok || []; r.ok = Object.keys(MOM).filter(k => r[k] && (A.includes(k) ? M.includes(k) && S.includes(k) : M.includes(k) || S.includes(k))); if (!r.ok.length) delete r.ok; }
    return r;
  }

  // Las notas.
  const archivoDe = id => id.startsWith('plan-') ? 'Plan ' + id.slice(5, 12) : { compra: 'Compra', casa: 'En casa', receta: 'Recetas', prod: 'Productos' }[id.split('-')[0]];
  const DIAS = ['Domingo', 'Lunes', 'Martes', 'Miércoles', 'Jueves', 'Viernes', 'Sábado'], alfa = (a, b) => a[1].x.localeCompare(b[1].x, 'es');
  function escribir(f, cosas) {
    const l = Object.entries(cosas).filter(([id, o]) => o && archivoDe(id) === f), r = [];
    if (f.startsWith('Plan ')) { r.push('# Comidas ' + f.slice(5)); for (const [id, o] of l.sort((a, b) => a[0].localeCompare(b[0]))) { const d = id.slice(5); r.push('', `## ${d} ${DIAS[N.fecha(d).getDay()]}`); for (const k in MOM) if (o[k]) r.push(`- [${(o.ok || []).includes(k) ? 'x' : ' '}] ${MOM[k]}: ${o[k]}`); } }
    else if (f === 'Compra') { r.push('# Compra'); for (const s of SECC) { const q = l.filter(([, o]) => o.s === s).sort(alfa); if (q.length) r.push('', '## ' + s, ...q.map(([, o]) => `- [${o.ok ? 'x' : ' '}] ${o.x}${o.q ? ` (${o.q})` : ''}${o.de ? ` (para ${o.de})` : ''}`)); } }
    else if (f === 'En casa') { r.push('# En casa'); for (const s in SITIOS) { const q = l.filter(([, o]) => o.l === s).sort(alfa); if (q.length) r.push('', '## ' + SITIOS[s], ...q.flatMap(([, o]) => o.lo.map(y => `- ${o.x}: ${coma(y.n)}${o.r ? ' raciones' : ''}${y.d ? ', desde ' + y.d : ''}${y.c ? `, hasta ${y.v ? '~' : ''}${y.c}` : ''}${o.e ? ', código ' + o.e : ''}`))); } }
    else if (f === 'Recetas') { r.push('# Recetas'); for (const [, o] of l.sort(alfa)) r.push('', '## ' + o.x, `Raciones: ${o.r}`, ...(o.n ? [`Cada ración: ${nutTexto(o.n)}`] : []), ...o.i.map(i => '- ' + i), ...(o.c ? ['', o.c] : [])); }
    else { r.push('# Productos', '', 'Por 100 g o 100 ml. Datos de Open Food Facts (ODbL).', ''); for (const [id, o] of l.sort(alfa)) r.push(`- ${id.slice(5)}: ${o.x}${o.m ? ` (${o.m})` : ''}${o.ml ? ' [ml]' : ''}${o.n ? '. ' + nutTexto(o.n) : ''}${o.al ? '. Alérgenos: ' + o.al.join(', ') : ''}`); }
    return r.join('\n') + '\n';
  }
  function leer(f, md) {
    const r = {}, pon = (id, o) => { const x = limpiar(id, o); if (x) r[id] = x; }; let z = '', rec = null; const fin = () => { if (rec) pon('receta-' + clave(rec.x), { ...rec, c: rec.c.join('\n') }); rec = null; };
    for (const l of String(md).split(/\r?\n/)) {
      let m; if ((m = l.match(/^## +(.+?)\s*$/))) { fin(); z = m[1]; if (f === 'Recetas') rec = { x: z, r: 1, i: [], c: [] }; continue; }
      if (f.startsWith('Plan ')) { const d = z.slice(0, 10), k = (m = l.match(/^\s*[-*] (?:\[(.)\] )?([^:]+): *(.+)$/)) && Object.keys(MOM).find(k => llano(MOM[k]) === llano(m[2].trim())); if (k && N.esDia(d)) { const o = r['plan-' + d] || {}; pon('plan-' + d, { ...o, [k]: o[k] ? o[k] + ' y ' + m[3] : m[3], ok: [...(o.ok || []), ...(m[1] && m[1] !== ' ' ? [k] : [])] }); } }
      else if (f === 'Compra') { if ((m = l.match(/^\s*[-*] (?:\[(.)\] )?([^(]+?)\s*(?:\((?!para )([^()]*)\))?\s*(?:\(para ([^()]*)\))?\s*$/))) pon('compra-' + clave(nombre(m[2])), { x: m[2], q: m[3], de: m[4], s: z, ok: !!m[1] && m[1] !== ' ' }); }
      else if (f === 'En casa') { const s = Object.keys(SITIOS).find(k => SITIOS[k] === z); if (s && (m = l.match(/^\s*[-*] ([^:]+?)(?:: *(.*))?$/))) { const id = `casa-${s}-${clave(nombre(m[1]))}`, q = m[2] || '', c = q.match(/hasta (~?)(\d{4}-\d\d-\d\d)/); pon(id, { ...(r[id] || {}), x: r[id]?.x || m[1], r: r[id]?.r || /^[\d.,]+ raci/.test(q), e: r[id]?.e || q.match(/código (\d+)/)?.[1], lo: [...(r[id]?.lo || []), { n: num(q.match(/^\d+(?:[.,]\d+)?/)?.[0]) || 1, d: q.match(/desde (\d{4}-\d\d-\d\d)/)?.[1], c: c?.[2], v: c?.[1] }] }); } }
      else if (f === 'Recetas') { if (!rec) continue; if ((m = l.match(/^Raciones: *(\d+)/i))) rec.r = +m[1]; else if (/^Cada ración:/i.test(l)) rec.n = nutLeer(l); else if ((m = l.match(/^\s*[-*] +(.+)$/))) rec.i.push(m[1]); else if (l.trim()) rec.c.push(l); }
      else if ((m = l.match(/^\s*[-*] (\d{8,14}): *([^([]+?)(?: \(([^()]*)\))?( \[ml\])?(?:\. (?=\d)(.*?))?(?:\. Alérgenos: (.*))?$/))) pon('prod-' + m[1], { x: m[2], m: m[3], ml: !!m[4], n: m[5] && nutLeer(m[5]), al: m[6] && m[6].split(',').map(s => s.trim()) });
    } fin(); return r;
  }

  // La semana según el turno.
  const aMin = s => { const m = String(s || '').match(/^(\d{1,2}):(\d{2})$/); return m ? +m[1] * 60 + +m[2] : null; }, aHora = m => { m = ((m % 1440) + 1440) % 1440; return Math.floor(m / 60) + ':' + String(m % 60).padStart(2, '0'); };
  /** Las comidas de un día con ese horario de trabajo: a qué hora y si toca llevársela. Se come al salir, o antes de entrar; si no cabe, tupper. */
  function momentos(horas) {
    const h = N.horas(horas), r = { almuerzo: { h: 600 }, comida: { h: 900 }, merienda: { h: 1080 }, cena: { h: 1260 } }; if (!h) return r; const a = h[0] * 60 + h[1]; let b = h[2] * 60 + h[3]; if (b <= a) b += 1440;
    const dentro = m => m >= a && m < b;
    if (dentro(600)) r.almuerzo.lleva = true; if (dentro(1080)) r.merienda.lleva = true;
    if (dentro(900)) r.comida = a >= 720 ? { h: a - 60 } : b <= 960 ? { h: b + 30 } : { h: 840, lleva: true };
    if (a >= 1200 && a <= 1380) r.cena = { h: a - 90 }; else if (dentro(1260)) r.cena = { h: Math.min(1260, Math.max(a + 240, 1080)), lleva: true };
    if (dentro(1560)) r.tupper = { h: 1560, lleva: true };
    return r;
  }

  // La compra.
  const REGLAS = [
    ['Congelados', 'congelad|helado|hielo|guisant.* cong|varitas'],
    ['Limpieza e higiene', 'papel|servilleta|bolsa|film|aluminio|detergente|lavavaj|suaviz|lejia|fregar|estropajo|bayeta|limpia|cepillo|champu|gel |gel$|jabon|desodor|afeit|cuchilla|maquinilla|dient|dental|compresa|tampon|panal|pañal|toallit|crema (de )?(mano|corpo|solar)|ambientador|insectic|pastillas|escoba|fregona|kleenex|panuel|colonia'],
    ['Bebida', 'agua|cervez|vino|refresco|cola|zumo|bebida|tonica|gaseosa|cafe|infusion|te verde|manzanilla$'],
    ['Lácteos y huevos', 'leche|yogur|queso|huevo|mantequilla|margarina|nata|batido|kefir|skyr|cuajada|natilla|flan|postre|mozzarella|requeson|feta'],
    ['Carne y pescado', 'pollo|pavo|carne|ternera|cerdo|lomo|filete|hamburgues|salchich|chorizo|jamon|bacon|beicon|panceta|morcilla|pechuga|muslo|contramuslo|costilla|picada|cordero|conejo|albondig|fuet|salami|mortadel|salmon|merluza|bacalao|gamba|langostino|pescado|pescad|calamar|sepia|pulpo|lubina|dorada|trucha|rape|emperador|surimi|boqueron|mejillon|sardinas? fresc|atun fresc'],
    ['Despensa', 'tomate (frito|triturado|bote|lata)|aceite|arroz|pasta|macarron|espagueti|fideo|noqui|gnocchi|tallarin|lasana|harina|azucar|sal$|sal |vinagre|lentej|garbanz|alubia|judias? (blanca|pinta|roja)|atun|conserva|lata|galleta|cereal|avena|chocolate|cacao|colacao|nocilla|nutella|miel|mermelad|caldo|sopa|especia|piment(on|a)|curry|oregano|mayonesa|ketchup|mostaza|salsa|frutos secos|nuez|nueces|almendr|cacahuete|patatas fritas|snack|aceituna|levadura|pan rallado|maiz|leche condensada|proteina|soja|cuscus|quinoa|membrillo|turron|sardina|mejillones'],
    ['Pan', 'pan$|pan |barra|molde|tortilla(s)? (de )?(trigo|maiz)|fajita|bollo|croissant|cruasan|magdalena|tosta|bimbo|pita|bizcocho|empanad'],
    ['Fruta y verdura', 'fruta|verdura|patata|cebolla|ajo|tomate|lechuga|ensalada|zanahoria|pimiento|calabac|berenjena|pepino|espinaca|acelga|brocoli|coliflor|judia|champinon|seta|puerro|apio|calabaza|remolacha|manzana|platano|naranja|mandarina|limon|lima|pera|uva|fresa|kiwi|melon|sandia|pina|melocoton|cereza|ciruela|aguacate|mango|granada|arandano|frambuesa|perejil|cilantro|albahaca|jengibre|rucula|canonigo|boniato|espar']].map(([s, r]) => [s, new RegExp('(^|[^a-z])(' + r + ')')]);
  const seccion = x => { const s = llano(x).replace(/ñ/g, 'n'); return (REGLAS.find(([, r]) => r.test(s)) || ['Otros'])[0]; };
  const UN = { g: ['g', 1], gr: ['g', 1], gramos: ['g', 1], kg: ['g', 1000], kilo: ['g', 1000], kilos: ['g', 1000], ml: ['ml', 1], cl: ['ml', 10], l: ['ml', 1000], litro: ['ml', 1000], litros: ['ml', 1000] };
  /** «400 g de lentejas» → { x: 'Lentejas', n: 400, u: 'g' }; «2 huevos» → { x: 'Huevos', n: 2, u: '' }. */
  function cantidad(s) { const m = linea(s).match(/^(\d+(?:[.,]\d+)?|½|medi[oa]|una?|dos|tres)\s*(gramos|gr|g|kilos?|kg|ml|cl|litros?|l)?(?=\s)\s*(?:de )?(.+)$/i); if (!m) return { x: nombre(s), n: 0, u: '' }; const n = { '½': .5, medio: .5, media: .5, un: 1, una: 1, dos: 2, tres: 3 }[m[1].toLowerCase()] ?? num(m[1]), u = UN[(m[2] || '').toLowerCase()]; return { x: nombre(m[3]), n: n * (u ? u[1] : 1), u: u ? u[0] : '' }; }
  const cuanto = (n, u) => !n ? '' : u && n >= 1000 ? `${coma(n / 1000)} ${u === 'g' ? 'kg' : 'l'}` : `${coma(n)}${u ? ' ' + u : ''}`;
  /** Lo escrito de una vez: «leche x6, huevos y 2 kg de patatas». */
  const trocear = s => String(s).split(/[,;\n]+| y (?=\d|[a-záéíóúñ]+(?:$|,))/i).map(x => x.trim()).filter(Boolean).map(x => { const m = x.match(/^(.+?)\s*[x×]\s*(\d+)$/i); if (m) return { x: nombre(m[1]), q: m[2] }; const c = cantidad(x); return { x: c.x, q: cuanto(c.n, c.u) }; }).filter(c => c.x);
  /** Los platos de una casilla: «Tortilla y ensalada» o «Pavo + arroz». */
  const platos = s => [...new Set([s, ...String(s).split(/\s*(?:\+|,| y | con )\s*/)].map(x => x.trim()).filter(Boolean))];
  const deTipo = (cosas, t) => Object.entries(cosas).filter(([id, o]) => o && id.startsWith(t + '-')).map(([id, o]) => ({ id, ...o }));
  /** La receta de una casilla: la que se llama igual, o las de sus partes. */
  const recetasDe = (cosas, s) => { const l = platos(s), f = x => cosas['receta-' + clave(x)]; return f(l[0]) ? [f(l[0])] : l.slice(1).map(f).filter(Boolean); };
  const hay = (cosas, x) => Object.keys(SITIOS).map(l => cosas[`casa-${l}-${clave(x)}`]).filter(Boolean);
  /** Lo que hay en casa que lleva ese nombre dentro, como «Leche entera 1 l» para «leche». Las raciones hechas no son ingredientes. */
  const parecido = (cosas, x) => { const c = '-' + clave(x) + '-'; return deTipo(cosas, 'casa').find(o => !o.r && ('-' + clave(o.x) + '-').includes(c))?.x || ''; };
  const cuantas = o => o.lo.reduce((s, q) => s + q.n, 0);
  /** Lo que falta para cocinar lo planeado entre dos días. Lo que ya está hecho en raciones, en casa o en la lista no se pide. */
  function falta(cosas, desde, hasta, gente = 1) {
    const r = new Map(), hechas = {}; for (const o of deTipo(cosas, 'casa')) if (o.r) hechas[clave(o.x)] = (hechas[clave(o.x)] || 0) + cuantas(o);
    for (const p of deTipo(cosas, 'plan').sort((a, b) => a.id.localeCompare(b.id))) { const d = p.id.slice(5); if (d < desde || d > hasta) continue;
      for (const k in MOM) { if (!p[k] || (p.ok || []).includes(k)) continue; for (const c of recetasDe(cosas, p[k])) { const q = clave(c.x); if ((hechas[q] || 0) >= gente) { hechas[q] -= gente; continue; }
        // Al cocinar salen todas las raciones de la receta: las que sobran cubren las siguientes veces.
        const veces = Math.ceil((gente - (hechas[q] || 0)) / c.r); hechas[q] = (hechas[q] || 0) + veces * c.r - gente;
        for (const i of c.i) { const y = cantidad(i), z = clave(y.x), v = r.get(z) || { x: y.x, n: 0, u: y.u, de: [] }; if (v.u === y.u) v.n += y.n * veces; if (!v.de.includes(c.x)) v.de.push(c.x); r.set(z, v); } } } }
    return [...r.entries()].map(([z, v]) => ({ x: v.x, q: cuanto(v.n, v.u), de: v.de.slice(0, 2).join(' y ').toLowerCase(), casa: parecido(cosas, v.x), ya: !!cosas['compra-' + z] })).sort((a, b) => !!a.casa - !!b.casa || a.x.localeCompare(b.x, 'es'));
  }

  /** Lo que hay en casa de lo que lleva un plato, con lo que se habrá gastado: [n] si se cuenta por unidades, 0 si no se sabe. */
  function gasto(cosas, plato, gente = 1) {
    const r = [], casa = deTipo(cosas, 'casa').filter(o => !o.r); for (const c of recetasDe(cosas, plato)) for (const i of c.i) {
      const y = cantidad(i), k = '-' + clave(y.x) + '-', o = casa.filter(o => ('-' + clave(o.x) + '-').includes(k)).sort((a, b) => a.x.length - b.x.length || (caduca(a) || '9').localeCompare(caduca(b) || '9'))[0]; if (!o || r.some(q => q.id === o.id)) continue;
      const hay = cuantas(o), n = y.u ? 0 : Math.min(red(y.n * Math.ceil(gente / c.r), 2), hay); r.push({ id: o.id, x: o.x, de: y.x, hay, n }); } return r;
  }

  // Lo que hay en casa. Plazos orientativos, en días, desde que entra: solo valen si no se pone la fecha del envase.
  const PLAZOS = [['pescad|merluza|salmon|gamba|langostino|bacalao|lubina|dorada', 2, 90], ['picada|hamburgues|albondig', 2, 90], ['pollo|pavo|ternera|cerdo|filete|lomo|carne|pechuga|muslo|conejo|cordero', 3, 180], ['jamon|chorizo|salchich|bacon|beicon|fuet|mortadel|salami', 14, 60], ['yogur|kefir|skyr|natilla|flan|cuajada|postre', 21, 0], ['huevo', 21, 0], ['queso|mozzarella|feta|requeson', 14, 90], ['nata|mantequilla', 21, 90], ['lechuga|ensalada|espinaca|rucula|canonigo|champinon|seta|fresa|frambuesa|arandano|aguacate', 5, 180], ['tomate|pimiento|calabac|pepino|berenjena|brocoli|coliflor|judia|platano|uva|pera|melocoton|fruta|verdura', 8, 240], ['zanahoria|manzana|naranja|mandarina|limon|kiwi|puerro|col', 20, 240], ['pan', 4, 60]].map(([r, a, b]) => [new RegExp('(^|[^a-z])(' + r + ')'), a, b]);
  /** Un plato hecho dura tres días en la nevera y un mes en el congelador. En la despensa no se supone nada. */
  function plazo(x, l, racion) { if (l === 'despensa') return 0; if (racion) return l === 'nevera' ? 3 : 30; const s = llano(x), p = seccion(x) === 'Despensa' ? null : PLAZOS.find(([r]) => r.test(s)); return p ? (l === 'nevera' ? p[1] : p[2]) : l === 'congelador' ? 90 : 0; }
  const sitioDe = x => ({ 'Congelados': 'congelador', 'Carne y pescado': 'nevera', 'Lácteos y huevos': /leche/.test(llano(x)) && !/fresca/.test(llano(x)) ? 'despensa' : 'nevera', 'Fruta y verdura': /patata|cebolla|ajo|platano|calabaza|boniato/.test(llano(x)) ? 'despensa' : 'nevera' })[seccion(x)] || 'despensa';
  const lote = (x, l, n, hoy, racion, c) => { const p = plazo(x, l, racion); return { n: n || 1, d: hoy, ...(c ? { c } : p ? { c: N.mas(hoy, p), v: 1 } : {}) }; };
  const meter = (o, x, l, q, mas = {}) => ({ t: 'casa', ...(o || { x, l, lo: [] }), ...mas, lo: [...(o?.lo || []), q] });
  /** Quita [n], empezando por lo que antes caduca. null si no queda nada. */
  function sacar(o, n = 1) { const lo = []; for (const q of o.lo) { const v = Math.min(q.n, n); n = red(n - v, 2); if (q.n - v > .001) lo.push({ ...q, n: red(q.n - v, 2) }); } return lo.length ? { ...o, lo } : null; }
  const caduca = o => o.lo.map(q => q.c).filter(Boolean).sort()[0] || '';
  const faltan = (hoy, d) => Math.round((N.fecha(d) - N.fecha(hoy)) / 864e5);
  /** Platos de ese día que solo están en el congelador. */
  function descongelar(cosas, d) { const p = cosas['plan-' + d], r = []; if (p) for (const k in MOM) if (p[k] && !(p.ok || []).includes(k)) for (const x of platos(p[k])) { const o = cosas['casa-congelador-' + clave(x)]; if (o && !cosas['casa-nevera-' + clave(x)] && !r.some(y => y.x === o.x)) r.push({ x: o.x, k, id: 'casa-congelador-' + clave(x) }); } return r; }
  const pronto = (cosas, hoy, dias = 3) => deTipo(cosas, 'casa').filter(o => caduca(o) && faltan(hoy, caduca(o)) <= dias).sort((a, b) => caduca(a).localeCompare(caduca(b)));
  const junta = l => l.length < 2 ? l.join('') : l.slice(0, -1).join(', ') + ' y ' + l[l.length - 1], min1 = s => s[0].toLowerCase() + s.slice(1);
  /** Un aviso por noche, solo si hay algo que hacer para el día siguiente: { cuando: 'AAAA-MM-DD HH:MM', titulo, texto }. */
  function avisos(cosas, turno, ahora, hora = '21:00', dias = 7) {
    const r = [], H = N.iso(ahora); for (let i = 0; i < dias; i++) { const d = N.mas(H, i), m = N.mas(d, 1), h = N.horas(turno(d)); let t = aMin(hora) ?? 1260;
      // Si a esa hora trabaja, una hora antes de entrar.
      if (h) { const a = h[0] * 60 + h[1]; let b = h[2] * 60 + h[3]; if (b <= a) b += 1440; if (t >= a - 60 && t < b) t = Math.max(a - 60, 0); }
      const l = [], c = descongelar(cosas, m); if (c.length) l.push(`Pasa a la nevera: ${junta(c.map(x => min1(x.x)))}`);
      const p = cosas['plan-' + m], z = momentos(turno(m)), ll = p ? Object.keys(MOM).filter(k => p[k] && p[k] !== NADIE && z[k]?.lleva && !(p.ok || []).includes(k)).map(k => min1(p[k])) : []; if (ll.length) l.push(`Tupper: ${junta(ll)}`);
      const g = deTipo(cosas, 'casa').filter(o => caduca(o) === m); if (g.length) l.push(`Mañana caduca: ${junta(g.slice(0, 4).map(o => min1(o.x)))}`);
      const cuando = `${d} ${aHora(t).padStart(5, '0')}`; if (l.length && cuando > `${H} ${aHora(ahora.getHours() * 60 + ahora.getMinutes()).padStart(5, '0')}`) r.push({ cuando, titulo: 'Para mañana', texto: l.join('. ') }); }
    return r;
  }

  // Calorías. Por 100 g y en crudo salvo que se diga: [qué, kcal, proteína, azúcar, gramos de una unidad]. Son valores corrientes, redondeados.
  const TABLA = [['patatas? fritas?', 530, 6, 1], ['patata', 77, 2, .8, 150], ['boniato', 86, 1.6, 4.2, 200], ['cebolla', 40, 1.1, 4.2, 120], ['ajo', 149, 6.4, 1, 5], ['tomate frito', 75, 1.5, 7], ['tomate', 18, .9, 2.6, 120], ['lechuga|ensalada|canonigo|rucula', 15, 1.4, .8, 300], ['zanahoria', 41, .9, 4.7, 70], ['pimiento', 28, 1, 4.2, 150], ['calabacin', 17, 1.2, 2.5, 250], ['berenjena', 25, 1, 3.5, 300], ['pepino', 15, .7, 1.7, 250], ['espinaca', 23, 2.9, .4], ['brocoli', 34, 2.8, 1.7, 400], ['coliflor', 25, 1.9, 1.9, 700], ['champinon|seta', 22, 3.1, 2], ['puerro', 61, 1.5, 3.9, 150], ['judias? verde', 31, 1.8, 3.3], ['guisante', 81, 5.4, 5.7], ['maiz', 86, 3.3, 6.3], ['calabaza', 26, 1, 2.8], ['aguacate', 160, 2, .7, 150], ['manzana', 52, .3, 10, 180], ['platano', 89, 1.1, 12, 120], ['naranja', 47, .9, 9, 180], ['mandarina', 53, .8, 11, 80], ['limon', 29, 1.1, 2.5, 80], ['pera', 57, .4, 10, 170], ['fresa', 32, .7, 4.9], ['arandano', 57, .7, 10], ['kiwi', 61, 1.1, 9, 80], ['uva', 69, .7, 15],
    ['pechugas? de pollo|pollo', 120, 22, 0, 180], ['pavo', 110, 23, 0], ['ternera|carne picada|carne', 200, 20, 0], ['lomo|cerdo|filete', 145, 21, 0, 120], ['hamburguesa', 230, 18, .5, 120], ['chorizo', 455, 24, 1, 60], ['jamon serrano', 240, 31, 0], ['jamon|fiambre', 110, 19, 1], ['bacon|beicon|panceta', 420, 15, 0], ['salchicha', 280, 12, 1, 50], ['salmon', 200, 20, 0, 150], ['merluza|bacalao|lubina|dorada', 85, 17, 0, 150], ['atun', 115, 25, 0, 60], ['gamba|langostino', 90, 19, 0], ['huevo', 143, 12.6, .7, 58], ['clara', 52, 11, .7, 33],
    ['leche condensada', 325, 8, 55], ['leche desnatada', 35, 3.4, 4.9], ['leche', 55, 3.2, 4.8], ['yogur griego', 115, 5, 4, 125], ['yogur|skyr|kefir', 60, 4, 5, 125], ['queso fresco|requeson', 110, 12, 3], ['mozzarella', 250, 18, 1, 125], ['queso', 370, 25, .5], ['mantequilla', 740, .7, .6], ['nata', 300, 2.3, 3.2], ['aceite', 890, 0, 0], ['mayonesa', 700, 1, 1.5],
    ['arroz', 355, 7, .2], ['espagueti|macarron|pasta|fideo|tallarin', 355, 12.5, 3], ['gnocchi|noqui', 150, 4, 1], ['harina', 345, 10, .5], ['avena', 375, 13.5, 1], ['pan rallado', 370, 12, 5], ['tortillas?|fajita', 310, 8, 3, 60], ['pan', 260, 9, 3, 60], ['lentejas? cocid', 95, 7.5, .5], ['lenteja', 340, 24, 2], ['garbanzos? cocid', 130, 7.5, .8], ['garbanzo', 360, 20, 6], ['alubias?|judias? (blanca|roja|pinta)', 335, 21, 3], ['cuscus', 360, 12.5, 1], ['quinoa', 365, 14, 3], ['azucar', 400, 0, 100], ['miel', 310, .4, 80], ['chocolate', 540, 6, 45], ['cacao', 380, 7, 70], ['nocilla|nutella', 540, 6, 56], ['nuez|nueces|almendra', 620, 18, 4], ['cacahuete', 580, 26, 5], ['proteina', 380, 78, 5, 30], ['pizza', 250, 11, 3.5, 350]].map(([r, ...v]) => [new RegExp('(^|[^a-z])(' + r + ')'), ...v]);
  /** Por ración: lo escrito a mano manda. Si no, se suma lo que tiene cantidad, y [sin] dice lo que no se ha podido contar. */
  function nutricion(c) {
    if (c.n) return { ...c.n, sin: [] }; const r = { k: 0, p: 0, a: 0, sin: [] }; let algo = false;
    for (const i of c.i) { const q = cantidad(i), s = llano(q.x), t = TABLA.find(([x]) => x.test(s)), g = q.u ? q.n : t && q.n && t[4] ? q.n * t[4] : 0; if (!t || !g) { if (!/^(sal|agua|especia|pimienta|oregano|perejil|laurel|ajo)/.test(s)) r.sin.push(q.x); continue; } algo = true; r.k += t[1] * g / 100; r.p += t[2] * g / 100; r.a += t[3] * g / 100; }
    return algo ? { k: Math.round(r.k / c.r), p: Math.round(r.p / c.r), a: Math.round(r.a / c.r), sin: r.sin } : null;
  }
  /** Lo del día, contando una ración de cada plato. [sin] son los platos de los que no se sabe nada, o no todo. */
  function delDia(cosas, d) { const p = cosas['plan-' + d], r = { k: 0, p: 0, a: 0, n: 0, sin: [] }; if (p) for (const k in MOM) if (p[k] && p[k] !== NADIE) { const l = recetasDe(cosas, p[k]).map(nutricion); if (!l.length || l.some(x => !x || x.sin.length)) r.sin.push(p[k]); for (const x of l) if (x) { r.n++; r.k += x.k || 0; r.p += x.p || 0; r.a += x.a || 0; } } return r; }

  // Los tiques: una línea por producto, con el precio al final.
  const NADA = /\b(total|subtotal|iva|base|cuota|tarjeta|efectivo|cambio|entrega|importe|ahorro|descuento|dto|cupon|puntos|socio|cliente|ticket|tique|factura|fecha|hora|caja|cajer|operacion|autoriz|telefono|tel|nif|cif|gracias|devolucion|visa|mastercard|redondeo|bolsa|promocion|oferta|saldo|unidades|articulos?|p\.?v\.?p|pagar|pagado|a cuenta)\b/;
  const PRECIO = /(?:^|\s)(-?\d{1,4}[.,]\d{2})\s*(?:€|eur)?\s*[a-c*]?\s*$/i;
  const bonito = s => { const x = linea(s).toLowerCase(); return x && x[0].toUpperCase() + x.slice(1); };
  function tique(texto, hoy) {
    const l = [], f = String(texto).match(/\b(\d{2})[/.-](\d{2})[/.-](\d{4}|\d{2})\b/); let d = f && `${f[3].length === 2 ? '20' + f[3] : f[3]}-${f[2]}-${f[1]}`; if (!d || !N.esDia(d) || d > hoy || faltan(d, hoy) > 60) d = hoy;
    for (const s of String(texto).split(/\r?\n/)) {
      let t = linea(s, 120), m; const v = t.match(/^(\d+[.,]\d{3})\s*kg\s*[x×*]/i) || t.match(/^(\d{1,3})\s*(?:ud|uds|un)?\s*[x×*]\s*\d+[.,]\d{2}/i);
      // «3 x 0,85» o «0,534 kg x 2,99» en su propia línea: es del producto de antes.
      if (v && l.length) { const z = t.slice(t.search(/[x×*]/)).replace(/^[x×*]\s*[\d.,]+\s*(€|eur)?(\/\w+)?/i, '').replace(PRECIO, '').trim(); if (!/[a-z]{3}/i.test(z)) { const u = l[l.length - 1]; if (/kg/i.test(v[0])) u.q = cuanto(num(v[1]) * 1000, 'g'); else u.n = +v[1]; continue; } }
      if (!(m = t.match(PRECIO)) || num(m[1]) <= 0) continue; t = t.slice(0, m.index).trim(); t = t.replace(/\s+-?\d{1,4}[.,]\d{2}\s*(€|eur)?$/i, '').trim();
      let n = 1, c = t.match(/^(\d{1,2})\s*(?:ud|uds|un)?\s*[x×*]?\s+(?=\D)/i); if (c) { n = +c[1] || 1; t = t.slice(c[0].length); }
      t = t.replace(/^\d{6,14}\s+/, '').replace(/\s+[x×]\s*(\d{1,2})$/i, (_, k) => { n = +k; return ''; });
      if (NADA.test(llano(t)) || (t.match(/\p{L}/gu) || []).length < 3) continue;
      const q = t.match(/(?:^|\s)(\d+(?:[.,]\d+)?)\s*(kg|g|gr|ml|cl|l)\.?$/i); if (q) t = t.slice(0, q.index).trim() || t;
      l.push({ x: nombre(bonito(t)), n, q: q ? cuanto(num(q[1]) * UN[q[2].toLowerCase()][1], UN[q[2].toLowerCase()][0]) : '', e: num(m[1]) });
    }
    return { d, l: l.filter(p => p.x) };
  }
  const esTique = s => /\b(total|iva|ticket|tique|factura simplificada)\b/.test(llano(s)) && tique(s, N.iso(new Date())).l.length >= 2;
  /** Las palabras sueltas de un lector, en renglones de izquierda a derecha. */
  function renglones(ps) { const r = []; for (const p of [...ps].sort((a, b) => a.y + a.h / 2 - b.y - b.h / 2)) { const c = p.y + p.h / 2, z = r.find(z => Math.abs(z.c - c) < Math.min(z.h, p.h) * .6); if (z) { z.l.push(p); z.c = (z.c * (z.l.length - 1) + c) / z.l.length; } else r.push({ c, h: p.h, l: [p] }); } return r.sort((a, b) => a.c - b.c).map(z => z.l.sort((a, b) => a.x - b.x).map(p => p.s).join(' ')).join('\n'); }
  /** La fecha de un envase: «CONS. PREF. 12/01/27», «14 ENE 2027» o «03.2027». La más lejana, que la otra suele ser la de envasado. */
  function fechaEnvase(s, hoy) {
    const M = ['ene', 'feb', 'mar', 'abr', 'may', 'jun', 'jul', 'ago', 'sep', 'oct', 'nov', 'dic'], t = llano(s), r = [], ano = a => a.length === 2 ? '20' + a : a, da = (a, m, d) => { const x = `${ano(a)}-${String(m).padStart(2, '0')}-${String(d).padStart(2, '0')}`; if (N.esDia(x) && faltan(hoy, x) > -30 && faltan(hoy, x) < 3700) r.push(x); };
    for (const m of t.matchAll(/(?<!\d)(\d{1,2})\s?[/.\- ]\s?(\d{1,2})\s?[/.\- ]\s?(20\d\d|\d\d)(?!\d)/g)) da(m[3], m[2], m[1]);
    for (const m of t.matchAll(/(?<!\d)(\d{1,2})\s?[/.\- ]?\s?(ene|feb|mar|abr|may|jun|jul|ago|sep|oct|nov|dic)[a-z]*\.?\s?[/.\- ]?\s?(20\d\d|\d\d)(?!\d)/g)) da(m[3], M.indexOf(m[2]) + 1, m[1]);
    if (!r.length) for (const m of t.matchAll(/(?<![\d/.])(0[1-9]|1[0-2])\s?[/.-]\s?(20\d\d)(?!\d)/g)) da(m[2], m[1], new Date(+m[2], +m[1], 0).getDate());
    return r.sort().pop() || '';
  }

  /** Lo que devuelve el lector de la pizarra, comprobado. Los números de día se ponen en las fechas más cercanas a hoy. */
  function pizarra(o, hoy) {
    const dias = [], ds = (Array.isArray(o?.dias) ? o.dias : []).slice(0, 14).map(x => ({ n: Math.round(num(x?.dia)), comida: linea(x?.comida, 120), cena: linea(x?.cena, 120) })).filter(x => x.n >= 1 && x.n <= 31), nada = s => /^[-–—_./\s]*$/.test(s) ? '' : nombre(s);
    // El primero, el más cercano a hoy; los demás, los que siguen.
    let d = null; for (const x of ds) { if (!d) { for (let i = 0; i <= 25 && !d; i++) for (const k of [i, -i]) { const y = N.mas(hoy, k); if (+y.slice(8) === x.n && k >= -10) { d = y; break; } } } else { let y = N.mas(d, 1), i = 0; while (+y.slice(8) !== x.n && i++ < 31) y = N.mas(y, 1); d = y; } if (!d) break; dias.push({ d, comida: nada(x.comida), cena: nada(x.cena) }); }
    const v = new Set(), compra = (Array.isArray(o?.compra) ? o.compra : []).slice(0, 60).flatMap(s => trocear(linea(s))).filter(c => { const k = clave(c.x); if (v.has(k)) return false; v.add(k); return true; });
    return { dias, compra };
  }

  const C = { MOM, SITIOS, SECC, TIPOS, NUT, llano, clave, nombre, linea, num, coma, cuanto, cantidad, trocear, platos, limpiar, igual, mezclar, archivoDe, escribir, leer, momentos, aHora, aMin, seccion, deTipo, recetasDe, hay, cuantas, falta, plazo, sitioDe, lote, meter, sacar, caduca, faltan, descongelar, pronto, avisos, nutricion, delDia, nut, nutTexto, tique, esTique, renglones, fechaEnvase, pizarra, junta, gasto, alergenos, NADIE, nadaPlan };
  if (typeof module !== 'undefined') module.exports = C; else raiz.ComidaNucleo = C;
})(typeof self === 'undefined' ? globalThis : self);
