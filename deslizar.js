'use strict';
// Pasar de mes o de día siguiendo el dedo. La hoja de antes y la de después ya están hechas a los lados: al mover solo cambia «transform».
/** Con el dedo puesto no se rehace la página: se deja apuntado y se hace al soltar. */
let enMano = false, pendiente = false;
const QUIETO = matchMedia('(prefers-reduced-motion: reduce)');
const luego = f => window.requestIdleCallback ? requestIdleCallback(f, { timeout: 500 }) : setTimeout(f, 80);
/** [vecino] hace la hoja de un lado (-1 o 1), [pasa] se entera de que se ha pasado, [libre] dice si ahora se puede. */
function deslizar(caja, { vecino, pasa, libre = () => true }) {
  let actual = h('div'), lados = {}, x0 = 0, y0 = 0, id = null, cogido = false, movido = false, x = 0, base = 0, v = 0, antes = 0, tiempo = 0, fin = null;
  const pista = h('div', { class: 'pista' }, actual), llevar = n => { pista.style.transform = n ? `translate3d(${n}px,0,0)` : ''; };
  caja.classList.add('carril'); caja.append(pista);
  const preparar = () => { for (const d of [-1, 1]) if (!lados[d]) pista.append(lados[d] = h('div', { class: 'vecino', css: `left:${d * 100}%`, inert: true }, vecino(d))); };
  const olvidar = () => { for (const d in lados) lados[d].remove(); lados = {}; luego(() => { if (caja.isConnected && !fin && !cogido) preparar(); }); };
  const suelta = () => { enMano = false; if (pendiente) { pendiente = false; pintar(); } };
  /** Termina de pasar hacia ese lado, o vuelve a su sitio con 0. */
  function ir(d, prisa = 0) {
    if (fin) fin(); if (d) preparar(); const w = caja.clientWidth, n = d && lados[d], alto = caja.clientHeight, otro = n ? Math.max(n.offsetHeight, parseFloat(getComputedStyle(actual).minHeight) || 0) : alto, ms = QUIETO.matches ? 0 : Math.max(140, Math.min(260, prisa ? (w - Math.abs(x)) / prisa : 260)); enMano = true;
    const acaba = () => { clearTimeout(reloj); fin = null; pista.style.transition = caja.style.transition = caja.style.height = ''; if (n) { actual.remove(); n.className = ''; n.style.left = ''; n.inert = false; actual = n; delete lados[d]; } llevar(0); x = 0; enMano = false; if (n) { pasa(d); olvidar(); } suelta(); };
    let reloj = 0; fin = acaba; if (!ms) return acaba();
    if (otro !== alto) { caja.style.height = alto + 'px'; caja.offsetHeight; caja.style.transition = `height ${ms}ms ease-out`; caja.style.height = otro + 'px'; }
    pista.style.transition = `transform ${ms}ms cubic-bezier(.2,.75,.3,1)`; if (!x) pista.offsetWidth; llevar(-d * w); if (!d && !x) return acaba(); reloj = setTimeout(acaba, ms + 20);
  }
  caja.addEventListener('pointerdown', e => { if (fin) fin(); movido = false; if (e.pointerType === 'mouse' || !e.isPrimary || !libre()) { id = null; return; } id = e.pointerId; x0 = e.clientX; y0 = e.clientY; cogido = false; v = 0; antes = x0; tiempo = e.timeStamp; });
  caja.addEventListener('pointermove', e => {
    if (e.pointerId !== id) return; const dx = e.clientX - x0;
    if (!cogido) { if (Math.abs(dx) < 8 || Math.abs(dx) < Math.abs(e.clientY - y0) * 1.2) return; preparar(); cogido = movido = enMano = true; base = dx; }
    const t = e.timeStamp - tiempo; if (t > 0) { v = .6 * (e.clientX - antes) / t + .4 * v; antes = e.clientX; tiempo = e.timeStamp; } x = dx - base; llevar(x);
  });
  const deja = ok => e => { if (e.pointerId !== id) return; id = null; if (!cogido) return; cogido = false; if (e.timeStamp - tiempo > 90) v = 0; const w = caja.clientWidth, d = x < 0 ? 1 : -1; ir(ok && (Math.abs(x) > w * .3 || Math.abs(v) > .3 && v * x > 0 && Math.abs(x) > 12) ? d : 0, Math.abs(v)); };
  caja.addEventListener('pointerup', deja(true)); caja.addEventListener('pointercancel', deja(false));
  // Lo que se ha arrastrado no cuenta como tocar.
  caja.addEventListener('click', e => { if (movido) { movido = false; e.stopPropagation(); e.preventDefault(); } }, true);
  return { ir, olvidar, poner: (...c) => { actual.replaceChildren(...c.filter(Boolean)); olvidar(); } };
}
