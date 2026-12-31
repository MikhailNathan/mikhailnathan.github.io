// The property board on the 3D table: a painted board, eight small pieces, buildings, dice and two decks.
// Knows the squares, not the rules: show(view, previous) works out what to move.
import * as T from '../vendor/three.module.js';
import { canvas, texture, strokes, ellipse } from './art.js';
import { V, sin, cos, PI, min, max, abs, std, once, mesh } from './kit.js';
import { BOARD, GROUP_COLOR } from '../shared/mono-board.js';

/* ---------- where things are. One unit (U) is the width of a normal square; corners are 1.6 units. ---------- */
const SIDE = 1.42, U = SIDE / 12.2, TOPY = .016, INK = '#2a2028', CREAM = '#f1e3c4', SEA = '#1f4a50';
const cell = i => i <= 10 ? [11 - i, 11] : i <= 20 ? [1, 21 - i] : i <= 30 ? [i - 19, 1] : [11, i - 29];
const mid = n => n === 1 ? .8 : n === 11 ? 11.4 : n + .1, corner = i => i % 10 === 0, sideOf = i => Math.floor(i / 10) % 4;
const TURN = [0, -PI / 2, PI, PI / 2]; // turns a square's own "outwards" (+z) to the side of the board it is on
// A point in square i, in units: x along the edge, z outwards.
const spot = (i, x, z, y = TOPY) => { const [c, r] = cell(i), a = corner(i) ? 0 : TURN[sideOf(i)]; return V((mid(c) - 6.1 + x * cos(a) + z * sin(a)) * U, y, (mid(r) - 6.1 - x * sin(a) + z * cos(a)) * U); };
// Where the k-th of n pieces stands on a square, and how big it can be without touching the next one.
function slot(i, k, n, jailed) {
  const grid = (cols, gap, cx, cz, s) => { const rows = Math.ceil(n / cols), row = Math.floor(k / cols), inRow = min(cols, n - row * cols); return [cx + (k % cols - (inRow - 1) / 2) * gap, cz + (row - (rows - 1) / 2) * gap, s]; };
  let q;
  if (i === 10 && jailed) q = n === 1 ? [.2, -.2, 1.7] : n <= 4 ? grid(2, .58, .2, -.2, 1.1) : grid(3, .37, .2, -.2, .7);
  else if (i === 10) { const gap = n > 4 ? .34 : .54, d = (k + .5 - n / 2) * gap; q = [d < 0 ? -.56 : -.56 + d, d < 0 ? .56 + d : .56, n > 4 ? .62 : n > 1 ? .9 : 1.05]; }
  else if (corner(i)) q = n === 1 ? [0, .1, 1.8] : n <= 4 ? grid(2, .74, 0, .05, 1.4) : grid(3, .5, 0, 0, .95);
  else q = n === 1 ? [0, .2, 1.65] : n === 2 ? [0, k * .66 - .1, 1.25] : n <= 4 ? grid(2, .49, 0, .2, .93) : [(k % 2 - .5) * .49, .2 + (Math.floor(k / 2) - (Math.ceil(n / 2) - 1) / 2) * (n > 6 ? .3 : .4), n > 6 ? .57 : .76];
  return { at: spot(i, q[0], q[1]), s: q[2] };
}

/* ---------- the painted board ---------- */
const PX = 2048, u = PX / 12.2;
const ICON = { // small drawings in a 100 x 100 box
  rail(g) { g.fillStyle = '#35545e'; g.beginPath(); g.roundRect(20, 12, 60, 62, 16); g.fill(); g.fillStyle = CREAM; g.beginPath(); g.roundRect(28, 24, 44, 22, 5); g.fill(); g.fillStyle = '#e0a33a'; for (const x of [34, 66]) { g.beginPath(); g.arc(x, 59, 5.5, 0, 7); g.fill(); } g.strokeStyle = '#35545e'; g.lineWidth = 6; g.beginPath(); g.moveTo(32, 76); g.lineTo(18, 94); g.moveTo(68, 76); g.lineTo(82, 94); g.moveTo(24, 87); g.lineTo(76, 87); g.stroke(); },
  bulb(g) { g.fillStyle = '#e0a33a'; g.beginPath(); g.arc(50, 40, 27, 0, 7); g.fill(); g.fillRect(38, 58, 24, 14); g.fillStyle = INK; g.fillRect(38, 74, 24, 5); g.fillRect(41, 82, 18, 5); g.strokeStyle = CREAM; g.lineWidth = 4; g.beginPath(); g.moveTo(42, 62); g.lineTo(40, 40); g.lineTo(50, 48); g.lineTo(60, 40); g.lineTo(58, 62); g.stroke(); },
  drop(g) { for (const [x, y, s, c] of [[50, 6, 1, '#3c86a8'], [76, 48, .5, '#6fb0c6']]) { g.fillStyle = c; g.beginPath(); g.moveTo(x, y); g.bezierCurveTo(x + 40 * s, y + 46 * s, x + 32 * s, y + 82 * s, x, y + 82 * s); g.bezierCurveTo(x - 32 * s, y + 82 * s, x - 40 * s, y + 46 * s, x, y); g.fill(); } },
  chance(g) { g.fillStyle = '#c9562b'; g.save(); g.translate(50, 44); for (let i = 0; i < 4; i++) { g.rotate(PI / 2); g.beginPath(); g.moveTo(0, 0); g.bezierCurveTo(-34, -14, -20, -44, 0, -28); g.bezierCurveTo(20, -44, 34, -14, 0, 0); g.fill(); } g.restore(); g.strokeStyle = '#c9562b'; g.lineWidth = 5; g.beginPath(); g.moveTo(50, 46); g.quadraticCurveTo(54, 76, 70, 92); g.stroke(); }, // a lucky clover
  chest(g) { g.fillStyle = '#3f6f9e'; g.beginPath(); g.moveTo(14, 32); g.lineTo(86, 32); g.lineTo(78, 88); g.lineTo(22, 88); g.fill(); g.strokeStyle = CREAM; g.lineWidth = 3; for (const y of [46, 60, 74]) { g.beginPath(); g.moveTo(18, y); g.lineTo(82, y); g.stroke(); } g.strokeStyle = '#3f6f9e'; g.lineWidth = 7; g.beginPath(); g.arc(50, 32, 25, PI, 0); g.stroke(); }, // a basket
  tax(g) { g.lineWidth = 3; g.strokeStyle = INK; g.fillStyle = '#e0a33a'; for (let i = 0; i < 4; i++) { g.beginPath(); g.ellipse(50 + (i % 2) * 5, 80 - i * 15, 30, 13, 0, 0, 7); g.fill(); g.stroke(); } },
  go(g) { g.fillStyle = '#c9562b'; g.beginPath(); g.moveTo(4, 50); g.lineTo(44, 14); g.lineTo(44, 34); g.lineTo(96, 34); g.lineTo(84, 50); g.lineTo(96, 66); g.lineTo(44, 66); g.lineTo(44, 86); g.fill(); },
  parking(g) { g.strokeStyle = '#7d5a3c'; g.lineWidth = 7; g.beginPath(); g.moveTo(16, 92); g.quadraticCurveTo(26, 50, 18, 20); g.moveTo(84, 92); g.quadraticCurveTo(74, 50, 82, 20); g.stroke(); g.fillStyle = '#c9562b'; g.beginPath(); g.moveTo(21, 46); g.quadraticCurveTo(50, 96, 79, 46); g.quadraticCurveTo(50, 74, 21, 46); g.fill(); g.strokeStyle = '#3f7a4e'; g.lineWidth = 6; for (const x of [18, 82]) for (const a of [-2.7, -2, -1.1, -.4]) { g.beginPath(); g.moveTo(x, 20); g.quadraticCurveTo(x + cos(a) * 14, 20 + sin(a) * 16, x + cos(a) * 24, 28 + sin(a) * 8); g.stroke(); } }, // a hammock
  lock(g) { g.strokeStyle = '#5b6b73'; g.lineWidth = 10; g.beginPath(); g.arc(50, 40, 22, PI, 0); g.stroke(); g.fillStyle = '#5b6b73'; g.beginPath(); g.roundRect(18, 40, 64, 50, 8); g.fill(); g.fillStyle = CREAM; g.beginPath(); g.arc(50, 60, 8, 0, 7); g.fill(); g.fillRect(46, 62, 8, 16); },
};
const icon = (g, k, x, y, s) => { g.save(); g.translate(x - s / 2, y - s / 2); g.scale(s / 100, s / 100); g.lineCap = g.lineJoin = 'round'; ICON[k](g); g.restore(); };
function words(g, text, x, y, wide, size, weight = 800) { // one or two lines, as large as fits; returns the height used
  const lines = text.includes(' ') ? [text.slice(0, text.indexOf(' ')), text.slice(text.indexOf(' ') + 1)] : [text]; g.textAlign = 'center'; g.textBaseline = 'middle'; g.font = `${weight} 100px Brico, sans-serif`;
  const s = min(size, wide / max(...lines.map(l => g.measureText(l).width)) * 100); g.font = `${weight} ${s}px Brico, sans-serif`; lines.forEach((l, i) => g.fillText(l, x, y + (i - (lines.length - 1) / 2) * s * .92)); return lines.length * s * .92;
}
function skyline(g, x, y, w, h, color, seed) { // a little town, different for every street
  const r = () => (seed = (seed * 16807) % 2147483647) / 2147483647; g.fillStyle = color; g.beginPath();
  for (let a = x; a < x + w - 4;) { const b = min(x + w - a, w * (.14 + r() * .14)), t = h * (.35 + r() * .5), kind = r() * 4 | 0; g.rect(a, y - t, b, t); if (kind === 1) { g.moveTo(a, y - t); g.lineTo(a + b / 2, y - t - b * .8); g.lineTo(a + b, y - t); } else if (kind === 2) { g.moveTo(a, y - t); g.arc(a + b / 2, y - t, b / 2, PI, 0); } else if (kind === 3) g.rect(a + b * .4, y - t - b * .6, b * .2, b * .6); a += b + 1; }
  g.fill();
}
const paint = () => canvas(PX, PX, (g, W) => {
  g.fillStyle = CREAM; g.fillRect(0, 0, W, W); strokes(g, W, W, 9000, 16, 6, () => 0);
  /* the middle: a night sea with routes between ports */
  const a = 1.6 * u, m = W - 2 * a, C = W / 2; g.save(); g.beginPath(); g.rect(a, a, m, m); g.clip(); g.fillStyle = SEA; g.fillRect(a, a, m, m);
  g.strokeStyle = '#ffffff0d'; g.lineWidth = 4; for (let y = a; y < a + m; y += 34) { g.beginPath(); for (let x = a; x <= a + m; x += 20) g.lineTo(x, y + sin(x * .035 + y) * 6); g.stroke(); }
  for (const [x, y, s, k] of [[430, 520, 150, 3], [1590, 600, 170, 5], [520, 1500, 190, 8], [1520, 1480, 150, 13], [1040, 420, 90, 21]]) { g.fillStyle = '#d9b26a'; g.beginPath(); for (let i = 0; i <= 24; i++) { const t = i / 24 * PI * 2, r = s * (.7 + .2 * sin(t * 2 + k) + .1 * sin(t * 5 + k * 2)); g.lineTo(x + cos(t) * r, y + sin(t) * r * .72); } g.closePath(); g.fill(); g.strokeStyle = '#f1e3c4'; g.lineWidth = 6; g.stroke(); g.fillStyle = '#4f7f56'; g.beginPath(); g.ellipse(x, y, s * .42, s * .27, .3, 0, 7); g.fill(); }
  g.strokeStyle = '#f1e3c4aa'; g.lineWidth = 6; g.setLineDash([4, 20]); g.lineCap = 'round'; for (const [p, c, q] of [[[430, 520], [760, 250], [1040, 420]], [[1040, 420], [1400, 300], [1590, 600]], [[1590, 600], [1800, 1050], [1520, 1480]], [[1520, 1480], [1000, 1800], [520, 1500]], [[520, 1500], [260, 1000], [430, 520]]]) { g.beginPath(); g.moveTo(...p); g.quadraticCurveTo(...c, ...q); g.stroke(); } g.setLineDash([]);
  g.save(); g.translate(C, C + 190); g.strokeStyle = '#f1e3c455'; g.lineWidth = 5; for (const r of [292, 270]) { g.beginPath(); g.arc(0, 0, r, 0, 7); g.stroke(); } for (let i = 0; i < 16; i++) { const l = i % 4 ? i % 2 ? 90 : 170 : 258; g.save(); g.rotate(i * PI / 8); g.fillStyle = i % 4 ? '#f1e3c433' : '#e0a33a77'; g.beginPath(); g.moveTo(0, -l); g.lineTo(20, 0); g.lineTo(-20, 0); g.fill(); g.restore(); } g.restore();
  g.fillStyle = '#c9562b'; g.beginPath(); g.moveTo(560, 640); g.lineTo(1488, 610); g.lineTo(1450, 700); g.lineTo(1488, 790); g.lineTo(560, 820); g.lineTo(598, 730); g.fill(); g.save(); g.translate(C, 716); g.rotate(-.032); g.fillStyle = '#fff4dc'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.font = '800 132px Brico, sans-serif'; g.fillText('LARO TAYO!', 0, 6); g.restore();
  g.restore();
  /* the squares, all upright so they read from my seat */
  BOARD.forEach((q, i) => {
    const [c, r] = cell(i), big = corner(i), s = sideOf(i), across = !big && s % 2, w = (c === 1 || c === 11 ? 1.6 : 1) * u, h = (r === 1 || r === 11 ? 1.6 : 1) * u, x = mid(c) * u - w / 2, y = mid(r) * u - h / 2, b = q.group ? .4 * u : 0;
    let L = x, R = x + w, A = y, B = y + h; // the free part of the square, without the colour band
    if (b) { g.fillStyle = GROUP_COLOR[q.group]; if (across) { g.fillRect(s === 1 ? R - b : L, y, b, h); s === 1 ? R -= b : L += b; } else { g.fillRect(x, s ? B - b : A, w, b); s ? B -= b : A += b; } g.fillStyle = INK; across ? g.fillRect((s === 1 ? R : L) - 2, y, 4, h) : g.fillRect(x, (s ? B : A) - 2, w, 4); }
    const X = (L + R) / 2, Y = (A + B) / 2, wide = R - L - 14; g.fillStyle = INK;
    if (q.kind === 'street') { const n = words(g, q.name, X, A + (q.name.includes(' ') ? 48 : 34), wide, 52); skyline(g, L + 14, B - (across ? 60 : 72), wide - 14, max(0, (B - A) - n - (across ? 84 : 96)), GROUP_COLOR[q.group] + '66', 77 + i * 991); g.fillStyle = INK; words(g, String(q.price), X, B - (across ? 32 : 40), wide, 60); /* names and prices as big as the square allows: they have to be read across the table */ }
    else if (!big) { const k = { rail: 'rail', util: q.name[0] === 'W' ? 'drop' : 'bulb', tax: 'tax', card: q.deck }[q.kind]; if (across) { icon(g, k, L + 62, Y, 96); g.fillStyle = INK; words(g, q.name, L + 185, Y - (q.price || q.amount ? 28 : 0), 148, 46); if (q.price || q.amount) words(g, String(q.price || q.amount), L + 185, B - 32, 142, 56); } else { words(g, q.name, X, A + 50, wide, 46); icon(g, k, X, Y + (q.price || q.amount ? 0 : 26), 100); g.fillStyle = INK; if (q.price || q.amount) words(g, String(q.price || q.amount), X, B - 40, wide, 60); } }
    else if (q.kind === 'jail') { // a cell in the inner corner, a path round it for visitors
      const z = 1.2 * u, jx = R - z; g.fillStyle = '#7a8288'; g.fillRect(jx, A, z, z); g.fillStyle = '#4a5157'; g.fillRect(jx, A, z, 16); g.fillRect(jx, A + z - 16, z, 16); for (let k = 0; k < 6; k++) g.fillRect(jx + k * (z - 12) / 5, A, 12, z); g.fillStyle = INK; words(g, 'Visiting', jx + z / 2, B - .2 * u, z, 36); g.save(); g.translate(L + .2 * u, A + z / 2); g.rotate(-PI / 2); words(g, 'Just', 0, 0, z, 36); g.restore();
      g.fillStyle = '#f1e3c4ee'; g.fillRect(jx + 50, A + 18, z - 100, 46); g.fillStyle = INK; words(g, 'Jail', jx + z / 2, A + 42, z, 42);
    } else { const [k, sub] = { go: ['go', 'Collect 200'], parking: ['parking', ''], gotojail: ['lock', ''] }[q.kind]; words(g, q.kind === 'go' ? 'GO' : q.name, X, A + (q.kind === 'go' ? 56 : 54), wide, q.kind === 'go' ? 92 : 50); icon(g, k, X, Y + 34, 132); g.fillStyle = INK; if (sub) { g.font = '800 34px Brico, sans-serif'; g.fillText(sub, X, B - 28); } }
    g.strokeStyle = INK; g.lineWidth = 4; g.strokeRect(x, y, w, h);
  });
  g.lineWidth = 10; g.strokeRect(5, 5, W - 10, W - 10); g.strokeRect(a, a, m, m);
});

/* ---------- small sculptures: many simple parts baked into one mesh with painted corners ---------- */
function bake(parts) {
  const pos = [], nor = [], col = [], c = new T.Color(), M = new T.Matrix4(), Q = new T.Quaternion();
  for (const [geo, color, at = [0, 0, 0], rot = [0, 0, 0], size = 1] of parts) {
    const g = (geo.index ? geo.toNonIndexed() : geo.clone()).applyMatrix4(M.compose(V(...at), Q.setFromEuler(new T.Euler(...rot)), typeof size === 'number' ? V(size, size, size) : V(...size))); c.set(color);
    pos.push(...g.attributes.position.array); nor.push(...g.attributes.normal.array); for (let i = 0; i < g.attributes.position.count; i++) col.push(c.r, c.g, c.b);
  }
  const out = new T.BufferGeometry(); for (const [k, v] of [['position', pos], ['normal', nor], ['color', col]]) out.setAttribute(k, new T.Float32BufferAttribute(v, 3)); return out;
}
const box = (w, h, d) => new T.BoxGeometry(w, h, d), tube = (a, b, h, n = 20) => new T.CylinderGeometry(a, b, h, n), orb = (n = 18) => new T.SphereGeometry(1, n, n * .7 | 0), lathe = (p, n = 24) => new T.LatheGeometry(p.map(q => new T.Vector2(...q)), n);
function soft(w, h, d, r, n = 5) { // a box with round edges
  const g = new T.BoxGeometry(w, h, d, n, n, n), p = g.attributes.position, o = g.attributes.normal, a = V(), b = V();
  for (let i = 0; i < p.count; i++) { a.fromBufferAttribute(p, i); b.set(max(r - w / 2, min(w / 2 - r, a.x)), max(r - h / 2, min(h / 2 - r, a.y)), max(r - d / 2, min(d / 2 - r, a.z))); a.sub(b).normalize(); o.setXYZ(i, a.x, a.y, a.z); b.addScaledVector(a, r); p.setXYZ(i, b.x, b.y, b.z); }
  return g;
}
const gores = (n, top, end, colors) => Array.from({ length: n }, (_, i) => [new T.SphereGeometry(1, 4, 14, i * PI * 2 / n, PI * 2 / n, top, end), colors[i % 2]]);
const DARK = '#2b2530', PALE = '#fbf0d8', GOLD = '#e2b04a';
// Each piece is about 1 wide and stands on a round foot. It faces +x, the way it walks.
const PIECES = [
  c => [[soft(.94, .34, .46, .07), c, [0, .4, 0]], [soft(.66, .3, .44, .06), c, [-.12, .64, 0]], [soft(.74, .07, .52, .03), PALE, [-.12, .82, 0]], ...[-.34, -.12, .1].map(x => [box(.16, .15, .46), DARK, [x, .67, 0]]), [box(.02, .16, .34), DARK, [.215, .67, 0]], [box(.96, .05, .475), PALE, [0, .44, 0]], [box(.03, .16, .26), '#cfd3d6', [.475, .36, 0]], ...[-1, 1].flatMap(s => [[orb(10), GOLD, [.47, .42, s * .18], [0, 0, 0], .05], [tube(.12, .12, .1), DARK, [.28, .2, s * .2], [PI / 2, 0, 0]], [tube(.12, .12, .1), DARK, [-.28, .2, s * .2], [PI / 2, 0, 0]], [tube(.05, .05, .11), '#cfd3d6', [.28, .2, s * .2], [PI / 2, 0, 0]], [tube(.05, .05, .11), '#cfd3d6', [-.28, .2, s * .2], [PI / 2, 0, 0]]]), [box(.4, .06, .3), GOLD, [-.16, .88, 0]]], // jeepney
  c => [[lathe([[0, .1], [.3, .1], [.46, .17], [.47, .19], [.28, .14], [0, .14]]), PALE], [lathe([[0, .14], [.18, .14], [.22, .2], [.33, .44], [.36, .74], [.33, .74], [.3, .46], [.2, .24], [0, .22]]), c], [tube(.325, .32, .02), '#4a2a1a', [0, .66, 0]], [new T.TorusGeometry(.14, .042, 10, 20, PI * 1.25), c, [-.36, .5, 0], [0, 0, PI * .37]]], // coffee cup
  c => [[tube(.05, .08, .26), PALE, [0, .18, 0]], [orb(22), c, [.04, .56, 0], [0, 0, .12], [.42, .28, .19]], [new T.ConeGeometry(.24, .34, 14), c, [-.4, .52, 0], [0, 0, -PI / 2 + .12], [1, 1, .32]], [new T.ConeGeometry(.16, .3, 10), PALE, [-.02, .86, 0], [0, 0, .7], [1, 1, .24]], ...[-1, 1].flatMap(s => [[orb(10), PALE, [.27, .64, s * .125], [0, 0, 0], .062], [orb(8), DARK, [.295, .645, s * .165], [0, 0, 0], .034], [new T.ConeGeometry(.09, .2, 8), PALE, [-.02, .5, s * .2], [s * .7, 0, 1.9], [1, 1, .35]]])], // fish
  c => [[lathe([[0, .08], [.24, .08], [.31, .34], [.36, .34], [.36, .43], [.29, .43], [.28, .38], [0, .38]]), PALE], [new T.CapsuleGeometry(.17, .5, 6, 16), c, [0, .74, 0]], ...[[1, .72], [-1, .6]].flatMap(([s, y]) => [[new T.CapsuleGeometry(.075, .16, 4, 10), c, [s * .23, y, 0], [0, 0, PI / 2]], [new T.CapsuleGeometry(.075, .2, 4, 10), c, [s * .33, y + .13, 0]]]), [orb(10), GOLD, [0, 1.17, 0], [0, 0, 0], [.1, .06, .1]], ...[0, 1, 2, 3, 4, 5].map(i => [tube(.012, .012, .62, 5), PALE, [cos(i * PI / 3 + .3) * .165, .74, sin(i * PI / 3 + .3) * .165]])], // cactus in a pot
  c => { const s = new T.Shape(); for (let i = 0; i < 10; i++) s.lineTo(sin(i * PI / 5) * (i % 2 ? .19 : .46), cos(i * PI / 5) * (i % 2 ? .19 : .46)); s.closePath(); return [[tube(.035, .06, .3), GOLD, [0, .2, 0]], [new T.ExtrudeGeometry(s, { depth: .1, bevelEnabled: true, bevelSize: .03, bevelThickness: .05, bevelSegments: 2 }), c, [0, .72, -.05]], [new T.TorusGeometry(.47, .022, 8, 40), GOLD, [0, .72, 0]], [tube(.13, .13, .24), PALE, [0, .72, 0], [PI / 2, 0, 0]], [tube(.07, .07, .27), GOLD, [0, .72, 0], [PI / 2, 0, 0]], ...[-1, 1].map(k => [new T.ConeGeometry(.07, .22, 8), PALE, [k * .3, .28, 0]])]; }, // star lantern
  c => [[tube(.022, .028, .98, 10), '#8a6242', [0, .56, 0]], ...gores(10, 0, PI * .42, [c, PALE]).map(([g, k]) => [g, k, [0, .6, 0], [0, 0, 0], [.5, .48, .5]]), [orb(10), GOLD, [0, 1.09, 0], [0, 0, 0], .045], [lathe([[0, .24], [.4, .07], [0, .07]], 20), GOLD]], // parasol on a heap of sand
  c => [[soft(.86, .56, .36, .07), c, [0, .4, 0]], ...[-.25, .25].map(x => [soft(.08, .58, .38, .02), PALE, [x, .4, 0]]), [new T.TorusGeometry(.13, .032, 8, 18, PI), DARK, [0, .68, 0]], ...[-.25, .25].map(x => [box(.1, .08, .02), GOLD, [x, .5, .195]]), [tube(.1, .1, .02), GOLD, [.05, .36, .185], [PI / 2, 0, 0]]], // suitcase
  c => [[soft(.28, .22, .28, .04), '#9a6b3c', [0, .2, 0]], [box(.3, .04, .3), PALE, [0, .3, 0]], ...[[1, 1], [1, -1], [-1, 1], [-1, -1]].map(([x, z]) => [tube(.012, .012, .26, 5), DARK, [x * .14, .42, z * .14]]), ...gores(10, 0, PI, [c, PALE]).map(([g, k]) => [g, k, [0, .88, 0], [0, 0, 0], [.4, .44, .4]]), [tube(.17, .13, .1), c, [0, .5, 0]]], // balloon
];
const pieceGeo = (k, color) => once(`piece${k}${color}`, () => bake([[lathe([[0, 0], [.48, 0], [.5, .03], [.47, .08], [0, .1]], 28), DARK], [new T.TorusGeometry(.475, .03, 6, 32), color, [0, .055, 0], [PI / 2, 0, 0]], ...PIECES[k % 8](color)]));
const paintM = () => once('bakedM', () => std('#fff', .42, { vertexColors: true, side: T.DoubleSide }));
const houseGeo = () => once('houseG', () => bake([[box(.026, .026, .026), '#fff3d6', [0, .013, 0]], [new T.CylinderGeometry(.0001, .0215, .014, 4), '#b8402a', [0, .033, 0], [0, PI / 4, 0]], [box(.007, .012, .001), '#5a3a26', [0, .006, .0134]], [box(.005, .012, .005), '#8f4a33', [.007, .036, 0]]]));
const hotelGeo = () => once('hotelG', () => bake([[box(.082, .044, .034), '#1f6f78', [0, .022, 0]], [box(.03, .064, .036), '#267f89', [0, .032, 0]], [box(.088, .005, .04), GOLD, [0, .046, 0]], [box(.036, .005, .042), GOLD, [0, .066, 0]], ...[-.032, -.022, .022, .032].flatMap(x => [.014, .03].map(y => [box(.006, .008, .036), '#ffe2a0', [x, y, 0]])), [box(.012, .016, .038), '#ffe2a0', [0, .008, 0]], [tube(.0012, .0012, .026, 5), DARK, [0, .08, 0]], [box(.014, .008, .001), '#c4502e', [.007, .089, 0]]]));

/* ---------- dice: opposite faces add up to seven ---------- */
const DIE = .064, UPS = [null, V(0, 1, 0), V(0, 0, 1), V(1, 0, 0), V(-1, 0, 0), V(0, 0, -1), V(0, -1, 0)], PIPS = [[], [[0, 0]], [[1, 1], [-1, -1]], [[0, 0], [1, 1], [-1, -1]], [[1, 1], [-1, -1], [1, -1], [-1, 1]], [[0, 0], [1, 1], [-1, -1], [1, -1], [-1, 1]], [[1, 1], [-1, -1], [1, -1], [-1, 1], [1, 0], [-1, 0]]];
const dieGeo = () => once('dieG', () => { const parts = [[soft(1, 1, 1, .15, 8), '#fff6e2']], q = new T.Quaternion(), e = new T.Euler(); for (let n = 1; n < 7; n++) for (const [x, y] of PIPS[n]) { q.setFromUnitVectors(V(0, 0, 1), UPS[n]); e.setFromQuaternion(q); const p = V(x * .24, y * .24, .502).applyQuaternion(q); parts.push([new T.CircleGeometry(n === 1 ? .15 : .095, 16), n === 1 ? '#c4502e' : DARK, p.toArray(), [e.x, e.y, e.z]]); } return bake(parts); });

const cardM = (deck, back) => once('mono' + deck + back, () => std('#a8a295', .5, { map: texture(canvas(200, 296, (g, w, h) => { const c = deck === 'chance' ? '#e8b27a' : '#a9c8de'; g.fillStyle = back ? c : '#fbf3e0'; g.fillRect(0, 0, w, h); g.strokeStyle = back ? CREAM : c; g.lineWidth = 12; g.beginPath(); g.roundRect(16, 16, w - 32, h - 32, 14); g.stroke(); icon(g, deck, w / 2, back ? h / 2 : 104, back ? 130 : 110); if (!back) { g.fillStyle = '#2a202855'; for (let i = 0; i < 4; i++) g.fillRect(46, 188 + i * 18, i === 3 ? 60 : 108, 7); } })) }));

/* ---------- the board on the table ---------- */
// each(dt): called with every picture, before the pieces move. owner: { color(p), letter(p) }.
export function createBoard(T3, each) {
  const { group, TOP, where } = T3.kit, calm = T3.calm; group.clear();
  for (const o of group.parent.children) if (o.children.some(c => c.isInstancedMesh && c.count === 40)) o.userData.snack = true; // the bowl of nuts stands where the board goes
  T3.kit.showProps(false);
  const root = new T.Group(); group.add(root); root.position.y = .001;
  const top = once('monoTop', () => { const t = texture(paint()); t.anisotropy = 8; return std('#b4ada2', .7, { map: t }); }), edge = once('monoEdge', () => std('#3b231a', .5));
  mesh(once('monoBox', () => new T.BoxGeometry(SIDE + .02, TOPY - .001, SIDE + .02)), edge, root, V(0, (TOPY - .001) / 2, 0)); const face = mesh(once('monoFace', () => new T.PlaneGeometry(SIDE, SIDE).rotateX(-PI / 2)), top, root, V(0, TOPY, 0)); face.castShadow = false;
  const many = (geo, mat, n, cast) => { const m = new T.InstancedMesh(geo, mat, n); m.count = 0; m.frustumCulled = false; m.castShadow = cast; m.receiveShadow = true; root.add(m); return m; };

  /* owner colours and mortgages lie on the squares like thin film */
  const film = (key, draw) => once(key, () => new T.MeshStandardMaterial({ map: texture(canvas(100, 160, draw)), roughness: .8, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2 })), sheetG = once('monoSheet', () => new T.PlaneGeometry(U, U * 1.6).rotateX(-PI / 2));
  const owned = many(sheetG, film('monoOwn', (g, w, h) => { g.fillStyle = '#ffffff4d'; g.fillRect(3, 40, w - 6, h - 43); g.fillStyle = '#fff'; g.fillRect(3, h - 17, w - 6, 14); g.fillRect(3, 40, 7, h - 43); g.fillRect(w - 10, 40, 7, h - 43); }), 28, false);
  const mort = many(sheetG, film('monoMort', (g, w, h) => { g.fillStyle = '#26222b8c'; g.fillRect(2, 2, w - 4, h - 19); g.beginPath(); g.rect(2, 2, w - 4, h - 19); g.clip(); g.strokeStyle = '#26222bb0'; g.lineWidth = 9; for (let x = -h; x < w; x += 26) { g.beginPath(); g.moveTo(x, h); g.lineTo(x + h, 0); g.stroke(); } }), 28, false); mort.renderOrder = 1;
  const houses = many(houseGeo(), paintM(), 32, true), hotels = many(hotelGeo(), paintM(), 12, true);
  const born = new Map(); let own = {}, colorOf = () => '#fff', dirty = false; // born: how long each thing has been on the board, for the drop
  // Whose place is it? A round sign with the owner's letter stands on the outside of the square, on the edge of the board: never only a colour, and never over a name or a piece.
  const flags = new Map(), flagG = once('monoFlag', () => new T.PlaneGeometry(1, 1).rotateX(-PI / 2)); let letterOf = () => '';
  const flagM = (c, l) => once('monoFlag' + c + l, () => new T.MeshBasicMaterial({ transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -3, map: texture(canvas(96, 96, g => { for (const [r, f] of [[46, INK], [41, '#fff'], [35, c]]) { g.fillStyle = f; g.beginPath(); g.arc(48, 48, r, 0, 7); g.fill(); } g.fillStyle = '#fff'; g.strokeStyle = INK; g.lineWidth = 9; g.lineJoin = 'round'; g.font = '800 50px Brico, sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.strokeText(l, 48, 51); g.fillText(l, 48, 51); })) }));
  function flag(i, by) { let m = flags.get(i); if (!m) { m = mesh(flagG, null, root, spot(i, 0, 1.13, .003), .66 * U); m.castShadow = m.receiveShadow = false; flags.set(i, m); } m.visible = !!by; if (by) m.material = flagM(colorOf(by), letterOf(by)); }
  const Q = new T.Quaternion(), M = new T.Matrix4(), UPV = V(0, 1, 0), tint = new T.Color();
  function lay(dt) {
    dirty = false; const n = { owned: 0, mort: 0, houses: 0, hotels: 0 }, live = new Set(), age = (k, time) => { live.add(k); const t = min(1, (born.get(k) ?? 0) + dt / time); born.set(k, t); if (t < 1) dirty = true; return t; };
    const set = (m, key, i, x, z, y, s) => m.setMatrixAt(n[key]++, M.compose(spot(i, x, z, TOPY + y), Q.setFromAxisAngle(UPV, TURN[sideOf(i)]), V(s, s, s)));
    for (const k in own) {
      const i = +k, o = own[k], c = colorOf(o.by), t = age(`o${i}${o.by}`, .35); owned.setColorAt(n.owned, tint.set(c)); set(owned, 'owned', i, 0, 0, .0006 + (1 - t) ** 2 * .12, 1 + (1 - t) ** 2 * .5);
      if (o.mort) set(mort, 'mort', i, 0, 0, .001, 1);
      const drop = t => abs(cos(t * PI * 2.5)) * (1 - t) ** 2 * .3;
      if (o.h === 5) set(hotels, 'hotels', i, 0, -.58, drop(age(`h${i}`, .9)), 1); else for (let b = 0; b < o.h; b++) set(houses, 'houses', i, (b - 1.5) * .238, -.6, drop(age(`b${i}${b}`, .8)), 1);
    }
    for (const i of flags.keys()) if (!own[i]) flag(i, null); for (const k in own) flag(+k, own[k].by);
    for (const k of born.keys()) if (!live.has(k)) born.delete(k);
    for (const [key, m] of Object.entries({ owned, mort, houses, hotels })) { m.count = n[key]; m.instanceMatrix.needsUpdate = true; if (m.instanceColor) m.instanceColor.needsUpdate = true; }
  }

  /* two decks, and the card that was just drawn */
  const DECK = { chance: V(-.36, 0, .13), chest: V(.36, 0, .13) }, cw = .13, ch = .19, slab = once('monoSlab', () => new T.BoxGeometry(cw, .02, ch)), leaf = once('monoLeaf', () => new T.PlaneGeometry(cw, ch).rotateX(-PI / 2));
  for (const d in DECK) { const g = new T.Group(); g.position.copy(DECK[d]).setY(TOPY); g.rotation.y = d === 'chance' ? .12 : -.12; root.add(g); mesh(slab, once('monoPaper', () => std('#e6dcc6', .8)), g, V(0, .01, 0)); mesh(leaf, cardM(d, true), g, V(0, .0205, 0)).castShadow = false; }
  const drawn = new T.Group(); root.add(drawn); drawn.visible = false; const front = mesh(leaf, cardM('chance', false), drawn), rear = mesh(leaf, cardM('chance', true), drawn, null, null, [PI, 0, 0]); front.castShadow = false; let cardT = 1, cardKey = null, cardDeck = 'chance';
  function showCard(c, now) { cardKey = c?.n ?? null; drawn.visible = !!c; if (!c) return; cardDeck = c.deck; front.material = cardM(c.deck, false); rear.material = cardM(c.deck, true); cardT = now || calm ? 1 : 0; placeCard(); }
  function placeCard() { const e = 1 - (1 - cardT) ** 3, a = DECK[cardDeck]; drawn.position.set(a.x * (1 - e), TOPY + .022 * (1 - e) + .002 + sin(e * PI) * .2, a.z * (1 - e) + .425 * e); drawn.rotation.set(0, (1 - e) * 1.2 - .05, (1 - e) * PI); drawn.scale.setScalar(1 + .1 * e); }

  /* dice */
  const dice = [0, 1].map(() => { const m = mesh(dieGeo(), paintM(), root, null, DIE); m.visible = false; return { m, end: new T.Quaternion(), axis: V(1, 0, 0), a: V(), b: V(), t: 1 }; }); let diceIn = null, landed = null;
  const support = q => { const e = M.makeRotationFromQuaternion(q).elements; return (abs(e[1]) + abs(e[5]) + abs(e[9])) * DIE / 2; };
  function aimDice(nums, n) { nums.forEach((k, i) => { const d = dice[i], r = s => ((sin((n * 7 + i * 3 + s) * 12.9898) * 43758.5453) % 1 + 1) % 1 - .5; d.end.setFromAxisAngle(UPV, r(1) * 1.5).multiply(new T.Quaternion().setFromUnitVectors(UPS[k], UPV)); d.b.set((i ? .085 : -.085) + r(2) * .05, 0, .16 + r(3) * .1); d.m.visible = true; d.t = 1; poseDie(d); }); }
  function poseDie(d) { const e = 1 - (1 - d.t) ** 2, left = (1 - d.t) ** 1.6; d.m.quaternion.setFromAxisAngle(d.axis, -left * 15).multiply(d.end); d.m.position.lerpVectors(d.a, d.b, e); d.m.position.y = TOPY + support(d.m.quaternion) + d.a.y * (1 - d.t) ** 2 * abs(cos(d.t * PI * 3.2)); }
  function throwDice(from) { diceIn = null; dice.forEach((d, i) => { d.a.copy(root.worldToLocal(from.clone())); d.a.x += i * .07 - .035; d.axis.set(d.b.z - d.a.z, 0, d.a.x - d.b.x).normalize(); if (d.axis.lengthSq() < .5) d.axis.set(1, 0, 0); d.t = i * -.06; d.m.visible = true; }); }

  /* the pieces: each has a queue of walks, so quick updates play one after another */
  const men = new Map(), ring = mesh(once('monoRing', () => new T.RingGeometry(.034, .042, 36).rotateX(-PI / 2)), once('monoRingM', () => new T.MeshBasicMaterial({ color: '#fff3d0', transparent: true, opacity: .9, depthWrite: false })), root); ring.castShadow = ring.receiveShadow = false; ring.renderOrder = 2; ring.visible = false;
  const SIZE = .056, facing = i => PI - Math.floor(i / 10) * PI / 2;
  const home = (m, all) => { const same = all.filter(x => x.sq === m.sq && !x.gone && !!x.jail === !!m.jail); return slot(m.sq, same.indexOf(m), same.length, m.jail); };
  function step(m, dt, all) {
    if (m.gone) { m.fade = max(0, m.fade - dt * 1.6); m.mesh.scale.setScalar(SIZE * m.fade + 1e-5); m.mesh.rotation.z = (1 - m.fade) * 1.4; m.mesh.visible = m.fade > 0; return; }
    const leg = m.q[0];
    if (leg) {
      if (leg.wait > 0 || leg.hold?.()) { leg.wait -= dt; return; }
      if (!leg.from) { leg.from = m.mesh.position.clone(); leg.t = 0; const next = leg.path[0]; m.sq = next; m.jail = leg.path.length === 1 && leg.jail; const busy = all.some(x => x !== m && x.sq === next), h = leg.path.length > 1 ? { at: spot(next, 0, corner(next) ? .3 : busy ? .62 : .2), s: busy ? 1 : 1.4 } : home(m, all); leg.to = h.at; leg.s0 = m.mesh.scale.x; leg.s1 = h.s * SIZE; leg.far = leg.from.distanceTo(leg.to); }
      leg.t = min(1, leg.t + dt / (leg.far > U * 2.2 ? .75 : .17) * (1 + .6 * (m.q.length - 1))); const e = leg.t;
      m.mesh.position.lerpVectors(leg.from, leg.to, leg.far > U * 2.2 ? e * e * (3 - 2 * e) : e); m.mesh.position.y += (leg.far > U * 2.2 ? .3 : .05) * 4 * e * (1 - e); m.mesh.scale.setScalar(leg.s0 + (leg.s1 - leg.s0) * e); turnTo(m, facing(m.sq), dt * 14);
      if (e === 1) { leg.from = null; leg.path.shift(); if (!leg.path.length) { m.q.shift(); leg.end?.(); } }
    } else { const h = home(m, all), k = 1 - Math.exp(-dt * 9); m.mesh.position.lerp(h.at, k); m.mesh.scale.setScalar(m.mesh.scale.x + (h.s * SIZE - m.mesh.scale.x) * k); turnTo(m, facing(m.sq), k); }
  }
  function turnTo(m, a, k) { const d = ((a - m.mesh.rotation.y) % (2 * PI) + 3 * PI) % (2 * PI) - PI; m.mesh.rotation.y += d * min(1, k); }
  function snap(m) { m.q = []; m.sq = m.end.sq; m.jail = m.end.jail; const all = [...men.values()], h = home(m, all); m.mesh.position.copy(h.at); m.mesh.scale.setScalar(h.s * SIZE); m.mesh.rotation.set(0, facing(m.sq), 0); }
  const walk = (a, b) => { const p = [], n = (b - a + 40) % 40; if (n > 12) return [b]; for (let i = 1; i <= n; i++) p.push((a + i) % 40); return p; };

  let settledCb = null, frame = 0, outline = '', onOutline = null;
  const moving = () => !!diceIn || dice.some(d => d.t < 1) || [...men.values()].some(m => m.q.length);
  function tick(dt) {
    const all = [...men.values()];
    if (diceIn && (diceIn.t -= dt) <= 0) throwDice(diceIn.from());
    let was = dice.some(d => d.t < 1); if (was) { for (const d of dice) { d.t = min(1, d.t + dt / .95); poseDie({ ...d, t: max(0, d.t) }); } if (!dice.some(d => d.t < 1)) { landed?.(); landed = null; } }
    for (const m of all) step(m, dt, all);
    if (cardT < 1) { cardT = min(1, cardT + dt / .7); placeCard(); }
    if (dirty) lay(dt);
    const now = men.get(turn); ring.visible = !!now && !now.gone; if (now) { ring.position.set(now.mesh.position.x, TOPY + .0015, now.mesh.position.z); ring.scale.setScalar(now.mesh.scale.x / SIZE); }
    if (settledCb && !moving()) { const f = settledCb; settledCb = null; f(); }
    if (onOutline && !(frame++ % 20)) { const h = SIDE / 2, p = [[-h, -h], [h, -h], [h, h], [-h, h]].map(([x, z]) => { const s = where(V(x, TOP + .02, z)); return `${Math.round(s.x / 8) * 8}px ${Math.round(s.y / 8) * 8}px`; }).join(','); if (p !== outline) onOutline(outline = p); }
  }
  let turn = null; T3.kit.onTick(dt => { each?.(dt); tick(dt); });

  /* ----- what changed since the last view? ----- */
  function show(v, was, { color, letter = () => '', throwFrom, delay = 0, onDice, onCard }) {
    colorOf = color; letterOf = letter; turn = v.winner || v.turn;
    const jump = calm || !was || v.order.join() !== was.order.join() || v.rolls < was.rolls || v.rolls > was.rolls + 1, rolled = !jump && v.rolls === was.rolls + 1;
    if (!was || jump && v.order.join() !== [...men.keys()].join()) { for (const m of men.values()) m.mesh.removeFromParent(); men.clear(); v.order.forEach((p, k) => { const g = mesh(pieceGeo(k, color(p)), paintM(), root); g.userData.p = p; men.set(p, { mesh: g, q: [], end: {}, fade: 1 }); }); }
    v.order.forEach((p, k) => { const m = men.get(p), g = pieceGeo(k, color(p)); if (m.mesh.geometry !== g) m.mesh.geometry = g; });
    if (rolled) { const late = [...men.values()].filter(m => m.q.length); for (const m of late) snap(m); aimDice(v.dice, v.rolls); if (landed) landed = null; landed = onDice; diceIn = { t: delay, from: throwFrom }; if (!delay) throwDice(throwFrom()); }
    else if (jump) { diceIn = landed = null; if (v.rolls) aimDice(v.dice, v.rolls); else for (const d of dice) { d.m.visible = false; d.t = 1; } if (calm) onDice?.(); }
    const newCard = (v.card?.n ?? null) !== cardKey, reveal = () => { showCard(v.card, jump); onCard?.(); }; let told = !newCard;
    for (const p of v.order) {
      const m = men.get(p), x = v.p[p], to = { sq: x.pos, jail: x.jail > 0 };
      if (x.out) { if (!m.gone) { m.gone = true; m.q = []; if (jump) m.fade = 0; } continue; }
      if (m.gone) { m.gone = false; m.fade = 1; m.mesh.visible = true; m.end = to; snap(m); continue; }
      const from = m.end; m.end = to; if (jump) continue;
      if (rolled && p === was.turn) {
        const o = was.p[p], sum = v.dice[0] + v.dice[1], twin = v.dice[0] === v.dice[1], land = (o.pos + sum) % 40, hold = () => !!diceIn || dice.some(d => d.t < 1);
        if (o.jail && !twin && o.jail < 3 && x.jail) continue; // still locked up
        if (x.jail && !o.jail && twin && was.doubles === 2) { m.q.push({ path: [10], jail: true, hold, wait: .3 }); continue; } // three doubles in a row
        const there = land === to.sq && !to.jail; m.q.push({ path: walk(o.pos, land), jail: false, hold, wait: .12, end: newCard ? reveal : null }); told = true;
        if (!there) { const back = (land - to.sq + 40) % 40; m.q.push({ path: to.jail ? [10] : back <= 3 ? Array.from({ length: back }, (_, i) => (land - 1 - i + 40) % 40) : walk(land, to.sq), jail: to.jail, wait: newCard ? 1.1 : .35 }); }
      } else if (from.sq !== to.sq || from.jail !== to.jail) m.q.push({ path: from.sq === to.sq ? [to.sq] : walk(from.sq, to.sq), jail: to.jail, wait: 0 });
      if (m.q.length > 4) snap(m);
    }
    if (jump) for (const m of men.values()) if (!m.gone) snap(m);
    if (!told) reveal();
    if (!was || jump) for (const k in v.own) { born.set(`o${k}${v.own[k].by}`, 1); born.set(`h${k}`, 1); for (let b = 0; b < 4; b++) born.set(`b${k}${b}`, 1); }
    own = v.own; lay(0);
  }
  return { show, moving, whenStill(f) { settledCb = f; if (!moving()) { settledCb = null; f(); } }, outline(f) { onOutline = f; outline = ''; } };
}
