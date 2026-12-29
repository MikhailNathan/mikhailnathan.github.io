/* The menus answer the mouse: letters of the title hop out of the way, and a game card leans toward the cursor. Mouse only, and not with reduced motion. */
const calm = matchMedia('(prefers-reduced-motion: reduce)'); let letters = [], card = null;
const put = (e, v) => { if (e.at !== v) { e.at = v; e.style.transform = v; } };
const level = () => { if (card) { card.style.transform = ''; card = null; } };
addEventListener('pointermove', e => {
  if (e.pointerType !== 'mouse' || calm.matches) return;
  const t = document.querySelector('.home .wonk, .show .wonk');
  if (t) {
    if (letters.of !== t) { letters = [...t.querySelectorAll('i')]; letters.of = t; }
    const r = t.getBoundingClientRect(), size = parseFloat(getComputedStyle(t).fontSize), near = Math.abs(e.clientX - (r.left + r.right) / 2) < r.width / 2 + size && Math.abs(e.clientY - (r.top + r.bottom) / 2) < r.height / 2 + size;
    if (near) t.classList.add('hops'); // after that the letters move softly
    const at = near && letters.map(i => { let x = i.offsetWidth / 2, y = i.offsetHeight / 2; for (let p = i; p && p !== t; p = p.offsetParent) { x += p.offsetLeft; y += p.offsetTop; if (p.offsetParent && !t.contains(p.offsetParent)) { x -= t.offsetLeft; y -= t.offsetTop; break; } } return [r.left + x, r.top + y]; });
    letters.forEach((i, k) => { const far = near ? Math.hypot(at[k][0] - e.clientX, at[k][1] - e.clientY) / size : 9, up = Math.max(0, 1 - far); put(i, up ? `translateY(${(-.16 * up).toFixed(3)}em) scale(${(1 + .1 * up).toFixed(3)})` : ''); });
  }
  const c = e.target.closest?.('.poster:not(:disabled)'); if (c !== card) { level(); card = c; }
  if (c) { const r = c.getBoundingClientRect(), x = (e.clientX - r.left) / r.width - .5, y = (e.clientY - r.top) / r.height - .5; c.style.transform = `perspective(600px) translateY(-3px) rotateX(${(-y * 13).toFixed(1)}deg) rotateY(${(x * 13).toFixed(1)}deg)`; }
}, { passive: true });
addEventListener('pointerdown', level, { passive: true }); document.documentElement.addEventListener('pointerleave', level);
