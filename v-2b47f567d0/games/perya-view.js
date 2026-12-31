// Where Perya's camera stands. Only numbers, so the 3D stage, the simple view and the tests all use the same ones.
// A shot is a list of points that must be seen: the field, whoever stands at its far edge, and what the minigame is about. fit() finds the closest place from which they
// all fit in the free part of the screen, between the words, the buttons and the list of players. perya.js measures that part, so nothing important ends up behind a sign.
import { MINIS, MAN, camOf, W as WIDE, H as DEEP } from '../shared/perya.js';
const { sin, cos, tan, PI, min, max, abs, exp, log } = Math, RAD = PI / 180;
export const FOV = 26, HEAD = 2.1; // HEAD: how tall somebody is, hat included
const box = ([x, x2, y, y2, z, z2]) => [x, x2].flatMap(a => [y, y2].flatMap(b => [z, z2].map(c => [a, b, c])));
// What sticks out of the field: Lolo in his chair, the dice on their stand, the bottles at the back.
const MORE = { lolo: [[-2.4, -6.2, 3.6], [2.4, -6.2, 3.6]], kulay: [[-3.2, -5.3, 2.7], [3.2, -5.3, 2.7]], hagis: [[-4.6, -6.2, 2], [4.6, -6.2, 2]], sako: [[-4.9, 6.5, 0], [4.9, 6.5, 0]], palayok: [[0, -5, 2.6]], tinikling: [[0, 0, 2]], sipa: [[0, 0, 3.1]], banggaan: [[0, -4.2, 2.1]], palosebo: [[0, 0, 10.9]], walis: [[0, 0, 2]] };
export function shotOf(is, n) { // tilt: from how steep to how steep it may look down
  const c = camOf(is, n), b = c.box, full = !MINIS[is].cam || MINIS[is].cam.tilt > 50, low = MINIS[is].field && full; return { at: [0, 0, 0], tilt: full ? [34, low ? 58 : 60] : [c.tilt, c.tilt], pts: [...box(b), ...(full ? [[b[0] + .4, b[2] + .4, HEAD * MAN], [b[1] - .4, b[2] + .4, HEAD * MAN]] : []), ...(is === 'palosebo' ? [[b[0], 1.1, 0], [b[1], 1.1, 0]] : []), ...(MORE[is] || [])] };
}
// Palosebo: the poles are far too high to show whole and big. The camera climbs along and shows everybody, with a good piece of pole above them; the arrow at the edge says where the top is.
export function follow(W) {
  if (W.is !== 'palosebo' || W.finale) return null; const l = W.people.filter(p => !p.out).map(p => max(0, p.z)); if (!l.length) return null; const low = min(...l), tall = min(10.9, max(5.2, Math.ceil(max(...l) - low + 4))), b = camOf(W.is, W.people.length).box, at = max(0, min(10.9 - tall, low - .9));
  return { key: `climb${tall}`, at: [0, 0, at], shot: { tilt: [10, 10], pts: [...box([b[0], b[1], 0, 0, 0, tall]), [b[0], 1.1, 0], [b[1], 1.1, 0]] } };
}
// On the board: a part of the map around one place, or all of it.
export const NEAR = { tilt: [50, 50], pts: box([-5.2, 5.2, -5.4, 3.6, 0, 0]).concat([[-1, -4.6, HEAD], [1, -4.6, HEAD]]) }, wholeMap = (x, y, top) => ({ at: [0, 0, 0], tilt: [50, 62], pts: box([-x, x, -y, y, 0, 0]).concat([[-x + 1, -y, top], [x - 1, -y, top]]) });

/* The camera looks at `mid` from d metres away, tilted down. see() gives the place of a point in pixels from the middle of the picture, before it is moved by ox and oy. */
export const see = (v, h, [x, y, z]) => { const s = sin(v.tilt * RAD), c = cos(v.tilt * RAD), f = h / 2 / tan(FOV / 2 * RAD), dy = y - v.mid[1], dz = z - v.mid[2], far = v.d - dz * s - dy * c; return [(x - v.mid[0]) / far * f, (dy * s - dz * c) / far * f, far]; };
const bounds = l => { let a = 1e9, b = -1e9, c = 1e9, d = -1e9; for (const [x, y] of l) { a = min(a, x); b = max(b, x); c = min(c, y); d = max(d, y); } return [a, b, c, d]; };
const middle = pts => { const l = [0, 1, 2].map(i => [min(...pts.map(p => p[i])), max(...pts.map(p => p[i]))]); return l.map(([a, b]) => (a + b) / 2); };
export function fit(shot, w, h, safe) {
  const W = max(80, w - safe.left - safe.right), H = max(80, h - safe.top - safe.bottom), mid = middle(shot.pts); let best = null;
  for (let tilt = shot.tilt[1]; tilt >= shot.tilt[0]; tilt -= 2) {
    const v = { mid, tilt, d: 0 }; let lo = 2, hi = 320; for (let i = 0; i < 26; i++) { v.d = (lo + hi) / 2; const l = shot.pts.map(p => see(v, h, p)), [a, b, c, d] = bounds(l); if (l.every(p => p[2] > 1) && b - a <= W && d - c <= H) hi = v.d; else lo = v.d; }
    v.d = hi; if (!best || v.d < best.d * .985) best = v;
  }
  const [a, b, c, d] = bounds(shot.pts.map(p => see(best, h, p))); return { ...best, mid: mid.map((m, i) => m + shot.at[i]), ox: (a + b) / 2 - (safe.left + W / 2 - w / 2), oy: (c + d) / 2 - (safe.top + H / 2 - h / 2) };
}
export const place = (v, w, h, p) => { const [x, y] = see(v, h, p); return [w / 2 + x - v.ox, h / 2 + y - v.oy]; }; // where a point is on the screen
// The simple view looks from very far away, so nothing gets smaller with the distance. k: pixels for a metre.
export function fitFlat(shot, w, h, safe) {
  const W = max(80, w - safe.left - safe.right), H = max(80, h - safe.top - safe.bottom); let best = null; for (let tilt = shot.tilt[1]; tilt >= shot.tilt[0]; tilt -= 2) { const s = sin(tilt * RAD), c = cos(tilt * RAD), [a, b, u, v] = bounds(shot.pts.map(([x, y, z]) => [x, y * s - z * c])), k = min(W / (b - a), H / (v - u)); if (!best || k > best.k * 1.015) best = { tilt, k, cx: (a + b) / 2, cy: (u + v) / 2 }; }
  const { tilt, k } = best, s = sin(tilt * RAD), c = cos(tilt * RAD), [x, y, z] = shot.at; return { tilt, k, ox: safe.left + W / 2 - (best.cx + x) * k, oy: safe.top + H / 2 - (best.cy + y * s - z * c) * k };
}
// Glides from one place to the next instead of jumping. With reduced motion it jumps, and does not follow every step.
export function createGlide(calm) {
  let v = null, was = ''; const mix = (a, b, k) => a + (b - a) * k; return (to, dt, cut, key = '') => { const same = key === was; was = key; if (!v || cut || calm && !same) return v = { ...to, mid: to.mid && [...to.mid] }; if (calm) { if (to.mid && Math.hypot(to.mid[0] - v.mid[0], to.mid[1] - v.mid[1]) > 2.4 || !to.mid) return v = { ...to, mid: to.mid && [...to.mid] }; return v; }
    const k = 1 - exp(-dt * 4.2); if (to.mid) { v.mid = v.mid.map((m, i) => mix(m, to.mid[i], k)); v.d = exp(mix(log(v.d), log(to.d), k)); } else v.k = exp(mix(log(v.k), log(to.k), k)); v.tilt = mix(v.tilt, to.tilt, k); v.ox = mix(v.ox, to.ox, k); v.oy = mix(v.oy, to.oy, k); return v; };
}
export const SAFE = { top: 74, bottom: 26, left: 8, right: 8 }; // until the page has been measured
// The eye of a picture: works out the shot when something changes and glides there. look: on the board, { key, shot, at }.
export function createEye(flat, calm) {
  const glide = createGlide(calm); let key = '', rel = null, was = ''; return (is, n, look, w, h, safe, dt) => {
    const k = JSON.stringify([is, n, look?.key, w, h, safe]); if (k !== key) { key = k; rel = (flat ? fitFlat : fit)({ ...(look ? look.shot : shotOf(is, n)), at: [0, 0, 0] }, w, h, safe); } const at = look?.at || [0, 0, 0], cut = is !== was || dt > .5; was = is; const s = sin(rel.tilt * RAD), c = cos(rel.tilt * RAD);
    return glide(flat ? { ...rel, ox: rel.ox - at[0] * rel.k, oy: rel.oy - (at[1] * s - at[2] * c) * rel.k } : { ...rel, mid: rel.mid.map((m, i) => m + at[i]) }, dt, cut, `${look?.key}`);
  };
}
