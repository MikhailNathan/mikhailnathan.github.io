/* The hall of Casa Suwerte as numbers: where everything stands, what you cannot walk through, the chairs, and how to get from one place to another.
 * The server, the page, the bots and the tests all use this one plan. x to the right, z towards the entrance, in metres. A new table only needs a line in PLACES. */
const { hypot, sin, cos, PI, min, max, abs, floor, sqrt } = Math;
export const HALL = { x: 12, back: -8.6, front: 8.6, high: 4.3 }, BODY = .27, PACE = 3.1, JUMP = { up: 3.7, down: 10.5, top: .66 }, START = [0, 5]; // BODY: how wide somebody is, PACE: metres a second, JUMP: how fast up, what pulls down, how high at most
/* open: it can be played. soon: the place is kept free, with a rug and a small sign. */
export const PLACES = {
  bj: { name: 'Blackjack', x: -6.3, z: -3.5, open: true, say: 'Get closer to 21 than the dealer' }, cg: { name: 'Color Game', x: 6.3, z: -3.5, open: true, say: 'Three dice, six colors' },
  rl: { name: 'Roulette', x: 0, z: .4, open: true, say: 'Where will the ball stop?' }, pk: { name: 'Poker', x: -6.3, z: 4, open: true, say: 'Against each other' }, bc: { name: 'Baccarat', x: 6.3, z: 4, open: true, say: 'Player, Banker or a tie' }, sl: { name: 'Slot machines', x: -11, z: 0, open: true, say: 'Three reels, small bets' }, mb: { name: 'Pitong Buwan', x: -11, z: 6.1, open: true, say: 'Falling pictures, moons, free spins' },
};
export const OPEN = Object.keys(PLACES).filter(k => PLACES[k].open);
/* The chairs of a half-round table: angles from the middle of the front. The front stays free: there you look over the table when you play. The two nearest to it are only used when the rest is full. */
export const A = 1.62, B = 1.22, SEATS = [58, -58, 82, -82, 106, -106, 32, -32].map(a => a * PI / 180);
/* The first two friends at a table sit left and right of the dealer: whoever looks over the table from the front has the other one in the picture, on a phone too. BY: how their chairs stand there, [to the side, back]. */
const PK = [150, -150, 122, -122, 82, -82, 58, -58].map(a => a * PI / 180), BY = [[.95, -1.34], [1.78, -.93]], byDealer = (k, i) => (k === 'pk' ? BY[i >> 1] : i === 4 || i === 5 ? [.9, -1.34] : undefined);
export const seatsOf = k => (k === 'pk' ? PK : SEATS);
/* The slot machines stand in a row along the west wall, each with a stool. */
export const ROW = { n: 6, gap: 1.2, wall: -11.55, stool: -10.62 }, BIG = { stool: -10.2, step: -9.5, edge: -9.95, half: 1.75, n: 2, gap: 1.9 }, bigZ = i => PLACES.mb.z + (i - (BIG.n - 1) / 2) * BIG.gap, wallside = k => k === 'sl' || k === 'mb', chairs = k => (k === 'mb' ? BIG.n : k === 'sl' ? ROW.n : SEATS.length), rowZ = i => PLACES.sl.z + (i - (ROW.n - 1) / 2) * ROW.gap;
export const seatAt = (k, i) => { if (k === 'mb') return { x: BIG.stool, z: bigZ(i), a: -PI / 2 }; if (k === 'sl') return { x: ROW.stool, z: rowZ(i), a: -PI / 2 }; const p = PLACES[k], a = seatsOf(k)[i] ?? 0, by = byDealer(k, i); if (by) { const [x, z] = by, s = i % 2 ? -1 : 1; return { x: p.x + x * s, z: p.z + z, a: Math.atan2(-x * s * .8, -z) }; } return { x: p.x + sin(a) * (A + .52), z: p.z + cos(a) * (B + .52), a: Math.atan2(-sin(a) * (A + .5), -cos(a) * (B + .5)) }; }; // a: which way you look, 0 is towards +z
export const stepAt = (k, i) => { if (k === 'mb') return { x: BIG.step, z: bigZ(i) }; if (k === 'sl') return { x: ROW.stool + .72, z: rowZ(i) }; const p = PLACES[k], by = byDealer(k, i), a = by && k !== 'pk' ? PK[i - 4] : seatsOf(k)[i] ?? 0, m = by ? .1 : 0; return { x: p.x + sin(a) * (A + 1.28 + m), z: p.z + cos(a) * (B + 1.2 + m) }; }; // where you stand before you sit down
/* Where you stand when you got up: in front of the table, where you looked at it from while you played. Not beside your chair, which may be next to the dealer. a: towards the table. Everybody has a place of their own there. */
export const upAt = (k, i) => { if (wallside(k)) return { ...stepAt(k, i), a: -PI / 2 }; const p = PLACES[k], r = first(k).indexOf(i), w = (r % 2 ? 1 : -1) * Math.ceil(r / 2) * .2, /* the first one in the middle, the others beside them */ x = p.x + sin(w) * (A + 1.3), z = p.z + cos(w) * (B + 1.22); return { x, z, a: Math.atan2(p.x - x, p.z - z) }; };
/* What stands in the way: [x, z, half width, half depth, round]. Round ones are ovals. */
export const THINGS = [
  ...OPEN.filter(k => !wallside(k)).map(k => [PLACES[k].x, PLACES[k].z - .06, A + .95, B + .89, 1]), [(BIG.edge - HALL.x) / 2, PLACES.mb.z, (HALL.x + BIG.edge) / 2, BIG.half], [-11.18, PLACES.sl.z, .84, ROW.n * ROW.gap / 2], [-(HALL.x + 10.34) / 2, 3.4, (HALL.x - 10.34) / 2, 2.4],
  ...Object.keys(PLACES).filter(k => !PLACES[k].open && !wallside(k)).map(k => [PLACES[k].x, PLACES[k].z, .3, .3, 1]), // the little signs
  [0, -7.35, 1.62, 1.22], // the bar and its stools
  [-6.3, -8.3, .95, .32], [7.7, -8.25, .5, .38], [11.2, -1.2, .82, 1.15], [-3.1, -8.3, .28, .34], [3.1, -8.3, .28, .34], [-11.6, -8.2, .46, .46], [11.6, -8.2, .46, .46], [-(HALL.x + 11.14) / 2, (HALL.front + 5.6) / 2, (HALL.x - 11.14) / 2, (HALL.front - 5.6) / 2], [11.6, 8.2, .46, .46], [2.3, 8.35, .22, .3], [-10.3, -6, .95, .95, 1], [10.3, -5.9, .95, .95, 1],
  [11.6, 3.2, .42, .8], [-6.3, 8.3, .95, .3], [6.3, 8.3, .95, .3],
];
/* Pushes a point out of everything. Gives back the same point when it is free. */
export function clear(x, z, r = BODY) {
  for (let n = 0; n < 8; n++) { let moved = false; x = max(-HALL.x + r, min(HALL.x - r, x)); z = max(HALL.back + r, min(HALL.front - r, z));
    for (const [cx, cz, w, d, round] of THINGS) { const dx = x - cx, dz = z - cz; if (abs(dx) >= w + r || abs(dz) >= d + r) continue;
      if (round) { const a = w + r, b = d + r, k = hypot(dx / a, dz / b); if (k >= 1) continue; if (k < 1e-6) { z = cz + b; moved = true; continue; } if (k < .8) { x = cx + dx / k * 1.0002; z = cz + dz / k * 1.0002; moved = true; continue; } const nx = dx / (a * a), nz = dz / (b * b), l = hypot(nx, nz), far = (1 - k) * k / l + 1e-4; x += nx / l * far; z += nz / l * far; moved = true; }
      else { const px = min(max(x, cx - w), cx + w), pz = min(max(z, cz - d), cz + d), ox = x - px, oz = z - pz, l = hypot(ox, oz); if (l >= r) continue; if (l > 1e-6) { x = px + ox / l * r; z = pz + oz / l * r; } else if (w - abs(dx) < d - abs(dz)) x = cx + (dx < 0 ? -1 : 1) * (w + r); else z = cz + (dz < 0 ? -1 : 1) * (d + r); moved = true; } }
    if (!moved) break; } return [x, z];
}
export const free = (x, z, r = BODY) => { const [a, b] = clear(x, z, r); return hypot(a - x, b - z) < 1e-6; };
/* A step for somebody who walks: small enough that nobody jumps through a thing, and they slide along it. */
export function walk(p, x, z) { const n = max(1, Math.ceil(hypot(x - p.x, z - p.z) / .12)), sx = (x - p.x) / n, sz = (z - p.z) / n; for (let i = 0; i < n; i++) [p.x, p.z] = clear(p.x + sx, p.z + sz); return p; }
/* The place that somebody can use from where they stand. */
export const REACH = 1.15; export function near(x, z, far = REACH) { let best = null, at = 1e9; for (const k of OPEN) { const p = PLACES[k], d = k === 'mb' ? hypot(max(0, x - BIG.edge), max(0, abs(z - p.z) - BIG.half)) : k === 'sl' ? hypot(max(0, x + 10.34), max(0, abs(z - p.z) - ROW.n * ROW.gap / 2)) : (hypot((x - p.x) / (A + .87), (z - p.z + .06) / (B + .83)) - 1) * (B + .83); if (d < far && d < at) { at = d; best = k; } } return best; }
/* The chair for somebody: at a table the free one where the others see them best in their picture, first both sides near the dealer. bot: they leave those two free as long as they can, and take the nearest of the rest. At the slot machines the nearest. */
const BEST = [4, 5, 2, 3, 0, 1, 6, 7], first = k => (k === 'pk' ? [0, 1, 2, 3, 4, 5, 6, 7] : BEST);
export function seatFor(k, taken, x, z, bot = false) { if (!wallside(k)) { const free = first(k).filter(i => !taken.includes(i)); if (!bot) return free[0]; const rest = free.filter(i => !first(k).slice(0, 2).includes(i) && (k === 'pk' || i < 6)); if (k === 'pk' && rest.length) return rest[0]; taken = Array.from({ length: SEATS.length }, (_, i) => i).filter(i => !(rest.length ? rest : free).includes(i)); }
 const list = Array.from({ length: chairs(k) }, (_, i) => i).filter(i => !taken.includes(i)), good = list.filter(i => i < 6), pick = good.length ? good : list; if (x === undefined) return pick[0]; return pick.sort((a, b) => { const p = seatAt(k, a), q = seatAt(k, b); return hypot(p.x - x, p.z - z) - hypot(q.x - x, q.z - z); })[0]; }

/* ---------- finding the way, for the bots: a grid of half a metre, and then straight where nothing is in between ---------- */
const G = .4, NX = Math.ceil(HALL.x * 2 / G), NZ = Math.ceil((HALL.front - HALL.back) / G), cx = i => -HALL.x + (i + .5) * G, cz = j => HALL.back + (j + .5) * G; let grid = null;
const cells = () => (grid ||= Array.from({ length: NX * NZ }, (_, n) => free(cx(n % NX), cz(floor(n / NX)), BODY + .1)));
export function sees(ax, az, bx, bz) { const n = Math.ceil(hypot(bx - ax, bz - az) / .1); for (let i = 1; i < n; i++) if (!free(ax + (bx - ax) * i / n, az + (bz - az) * i / n, BODY + .04)) return false; return true; }
const cellOf = (x, z) => { const g = cells(); let best = -1, at = 1e9; const i0 = floor((x + HALL.x) / G), j0 = floor((z - HALL.back) / G); for (let j = j0 - 3; j <= j0 + 3; j++) for (let i = i0 - 3; i <= i0 + 3; i++) if (i >= 0 && j >= 0 && i < NX && j < NZ && g[j * NX + i]) { const d = hypot(cx(i) - x, cz(j) - z); if (d < at) { at = d; best = j * NX + i; } } return best; };
export function route(ax, az, bx, bz) {
  if (sees(ax, az, bx, bz)) return [[bx, bz]]; const g = cells(), from = cellOf(bx, bz), to = cellOf(ax, az); if (from < 0 || to < 0) return []; const back = new Int32Array(NX * NZ).fill(-2), queue = [from]; back[from] = -1;
  for (let h = 0; h < queue.length && back[to] === -2; h++) { const n = queue[h], i = n % NX, j = floor(n / NX); for (const [a, b] of [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [1, -1], [-1, 1], [-1, -1]]) { const x = i + a, y = j + b, m = y * NX + x; if (x < 0 || y < 0 || x >= NX || y >= NZ || !g[m] || back[m] !== -2 || a && b && (!g[j * NX + x] || !g[y * NX + i])) continue; back[m] = n; queue.push(m); } }
  if (back[to] === -2) return []; const all = []; for (let n = to; n >= 0; n = back[n]) all.push([cx(n % NX), cz(floor(n / NX))]); all.push([bx, bz]); const out = []; let x = ax, z = az, i = 0; while (i < all.length) { let j = min(all.length - 1, i + 14); while (j > i && !sees(x, z, ...all[j])) j--; out.push(all[j]); [x, z] = all[j]; i = j + 1; } return out;
}
/* Nice places to stop for a moment: a drink, a look at a picture, at the music, or over somebody's shoulder. a: what you look at. */
export const SPOTS = [[-1.3, -5.7, 0, -8], [1.2, -5.7, 0, -8], [7.7, -7.2, 7.7, -9], [-3.2, -6.9, -4, -9], [3.4, -6.9, 4, -9], [9.6, 1.3, 11.8, -1], [0, 5.2, 0, 0], [-9.2, 8.1, -12, 6], [9.7, 6.7, 12, 6], [-2.9, -.9, -6, -3.5], [2.9, -.9, 6, -3.5], [-8.6, -.2, -11, 0], [2.3, 3.6, 0, .4], [-2.6, 3.1, 0, .4]];
