/* What every tool does to the dirt, and how belts find their way. The server decides with this, and your own screen runs the same thing at once so nothing lags behind your hand.
 * All dirt sits in blocks of small whole numbers: leaves in chunk c are block c, grime is GRIME + c, the skin of thing i is SKIN + i, the litter that is still there is LITTER_AT. */
import { X0, Z0, CW, CH, CELL, CHUNK, NX, NZ, KINDS, AREAMAP, AREAS, A_ID, OBJECTS, TREES, DECOR, DECOR_R, TRASH, STATION, GRIMY, OFF, GRASS, PATH, WOOD, WATER, ROAD, BED, PLAZA, RINK, HEAP, PILE, PACK, SCOOP, LEVELS, hash, blotch, ix, iz, cx, cz, inside, lake } from './linis.js';
const { abs, min, max, floor, hypot, sin, cos, atan2, PI, ceil, round } = Math;
export const GRIME = 1000, SKIN = 2000, LITTER_AT = 3000, SIZE = CHUNK * CHUNK, chunkOf = (i, j) => (j >> 4) * NX + (i >> 4), slot = (i, j) => (j & 15) * CHUNK + (i & 15);

/* ---------- a field: the blocks with a way to read and change one cell ---------- */
export function fieldOn(b, touch = () => {}) {
  const get = (base, i, j) => { const q = b[base + chunkOf(i, j)]; return q ? q[slot(i, j)] : 0; };
  const put = (base, i, j, v) => { const id = base + chunkOf(i, j), q = b[id]; if (!q) return false; q[slot(i, j)] = v; touch(id); return true; };
  return { b, touch, leaf: (i, j) => get(0, i, j), grime: (i, j) => get(GRIME, i, j), setLeaf: (i, j, v) => put(0, i, j, v), setGrime: (i, j, v) => put(GRIME, i, j, v) };
}

/* ---------- how dirty everything is at the start. scale(chunk, what) is less than one when a park goes on from earlier ---------- */
const LITTERED = { walk: 1.1, landing: .5, lake: .3, south: .62, rose: .6, north: .62, play: .7, rink: 1.15 };
let shade; // how many leaves the trees drop on each cell
const falls = () => { if (!shade) { shade = new Float32Array(CW * CH); for (const t of TREES) { const r = t.crown * t.s * 1.25; for (let j = max(0, iz(t.z - r)); j <= min(CH - 1, iz(t.z + r)); j++) for (let i = max(0, ix(t.x - r)); i <= min(CW - 1, ix(t.x + r)); i++) { const d = hypot(cx(i) - t.x, cz(j) - t.z); if (d < r) shade[j * CW + i] += (t.k === 'broad' ? 1.5 : t.k === 'pine' ? 1 : 1.15) * (1 - d / r); } } } return shade; };
export function dirtAt(i, j, much = 1) { // [leaves, grime] in a fresh park
  const n = j * CW + i, k = KINDS()[n], a = AREAMAP()[n], x = cx(i), z = cz(j); if (a < 0) return [0, 0]; const drop = falls()[n], id = AREAS[a].id;
  if (k === WATER) { const edge = max(0, 1 + lake(x, z) / 7), scum = max(0, blotch(x / 5, z / 5, 31) - .38 + edge * .25) * 1.1 + drop * .5, alg = max(0, blotch(x / 7, z / 7, 32) * 1.25 - .26 + edge * .35) * 9; return [min(9, floor((scum * LITTERED.lake * 1.6) * much + hash(i, j, 33))), min(LEVELS.algae, floor(alg * min(1.3, much) + hash(i, j, 34) * .6))]; }
  const patch = .35 + 1.3 * blotch(x / 3.2, z / 3.2, 21), base = { [GRASS]: .62, [PATH]: .42, [WOOD]: .34, [PLAZA]: .36, [RINK]: .5, [BED]: .5 }[k] || 0, l = min(9, floor((base + drop) * patch * LITTERED[id] * much + hash(i, j, 22)));
  let g = 0; if (GRIMY.has(k)) { const m = blotch(x / 4.1, z / 4.1, 23) * .65 + blotch(x / 1.3, z / 1.3, 24) * .35 + min(.18, drop * .1); g = max(0, min(LEVELS.grime, floor((m - .36) * 22 * min(1.3, much)))); } return [l, g];
}
export const skinOf = (o, much = 1) => Array.from({ length: o.cells }, (_, c) => { const [A] = o.skin, a = c % A, h = floor(c / A), m = blotch(a / A * 5 + o.i * 7, h * .8, 25) * .7 + hash(c, o.i, 26) * .3; return max(1, min(LEVELS.grime, round((2 + m * 8 - h * .15) * min(1.2, .4 + .6 * much)))); });
export function openArea(b, a, { much = 1, scale = () => 1, trash = null, skin = null } = {}) { // fills in the blocks of one area
  const A = AREAMAP(); for (let j = 0; j < CH; j++) for (let i = 0; i < CW; i++) if (A[j * CW + i] === a) { const c = chunkOf(i, j), s = slot(i, j); const L = b[c] ??= Array(SIZE).fill(0), G = b[GRIME + c] ??= Array(SIZE).fill(0); let [l, g] = dirtAt(i, j, much); const kl = scale(c, 0, a), kg = scale(c, 1, a); if (kl < 1) l = floor(l * kl + hash(i, j, 41) * (kl > 0 ? .99 : 0)); if (kg < 1) g = hash(i >> 1, j >> 1, 42) < kg ? g : 0; L[s] = l; G[s] = g; }
  b[LITTER_AT] ??= Array(TRASH.length).fill(0); TRASH.forEach((t, i) => { if (t[3] === a) b[LITTER_AT][i] = trash ? +!!trash(i) : 1; }); for (const o of OBJECTS) if (o.area === a) { const k = skin ? skin(o.i) : 1; b[SKIN + o.i] = k > 0 ? skinOf(o, much).map((v, c) => (hash(c, o.i, 43) < k ? v : 0)) : Array(o.cells).fill(0); }
}

/* ---------- belts: tiles of one metre ---------- */
export const TW = CW / 2, TH = CH / 2, tile = (x, z) => floor(z - Z0) * TW + floor(x - X0), tx = t => X0 + t % TW + .5, tz = t => Z0 + floor(t / TW) + .5, onMap = (x, z) => x > X0 && z > Z0 && x < X0 + TW && z < Z0 + TH;
export const nearStation = (x, z, r = 1.7) => abs(x - STATION.x) < STATION.w + r && abs(z - STATION.z) < STATION.d + r;
let solid; // 1: something stands there, 2: water, 3: outside
const ground = () => { if (!solid) { solid = new Uint8Array(TW * TH); const K = KINDS(); for (let t = 0; t < TW * TH; t++) { const x = tx(t), z = tz(t), i = (t % TW) * 2, j = floor(t / TW) * 2, all = [0, 1, CW, CW + 1].map(d => K[j * CW + i + d]); solid[t] = all.includes(OFF) ? 3 : all.includes(WATER) ? 2 : TREES.some(q => hypot(q.x - x, q.z - z) < q.r + .45) || DECOR.some(([k, a, b]) => hypot(a - x, b - z) < DECOR_R[k] + .35) || OBJECTS.some(o => hypot(o.x - x, o.z - z) < o.r + .35) || nearStation(x, z, .2) ? 1 : 0; } } return solid; };
const areaOfTile = t => AREAMAP()[floor(t / TW) * 2 * CW + (t % TW) * 2], opened = (list, t) => { const a = areaOfTile(t); return a === -1 || (a >= 0 && list.includes(a)); };
// The cheapest way from tile `from`: goal(t) says when it is there. Straight lines win over many corners.
export function path(list, from, goal, { wet = 0, taken = null, turns = 5 } = {}) {
  const S = ground(), N = TW * TH, best = new Int32Array(N * 4).fill(1e9), prev = new Int32Array(N * 4).fill(-1), D = [1, TW, -1, -TW], queue = []; const push = (c, n) => (queue[c] ??= []).push(n);
  const can = t => t >= 0 && t < N && S[t] !== 3 && S[t] !== 1 && (S[t] !== 2 || wet) && opened(list, t) && !taken?.has(t); if (!can(from)) return null; for (let d = 0; d < 4; d++) { best[from * 4 + d] = 0; push(0, from * 4 + d); }
  for (let c = 0; c < queue.length; c++) for (const n of queue[c] || []) { if (best[n] !== c) continue; const t = n >> 2, d = n & 3; if (goal(t)) { const out = []; for (let k = n; k >= 0; k = prev[k]) if (out.at(-1) !== k >> 2) out.push(k >> 2); return out.reverse(); }
    for (let e = 0; e < 4; e++) { if ((e ^ d) === 2) continue; const u = t + D[e]; if (abs((u % TW) - (t % TW)) > 1 || !can(u)) continue; const q = c + 4 + (S[u] === 2 ? wet : 0) + (e === d ? 0 : turns), m = u * 4 + e; if (q < best[m]) { best[m] = q; prev[m] = n; push(q, m); } } }
  return null;
}
// The shortest way on foot, around the lake and around whatever stands there.
let seen, back, wave, stamp = 0;
export function trail(list, from, goal) {
  const S = ground(), N = TW * TH; seen ??= new Int32Array(N); back ??= new Int32Array(N); wave ??= new Int32Array(N); stamp++; let a = 0, b = 0; wave[b++] = from; seen[from] = stamp; back[from] = -1;
  while (a < b) { const t = wave[a++]; if (goal(t)) { const out = []; for (let k = t; k >= 0; k = back[k]) out.push(k); return out.reverse(); } const x = t % TW; for (const d of (x + a) & 1 ? [1, -1, TW, -TW] : [TW, -TW, 1, -1]) { const u = t + d; if (u < 0 || u >= N || abs(u % TW - x) > 1 || seen[u] === stamp || S[u] || !opened(list, u)) continue; seen[u] = stamp; back[u] = t; wave[b++] = u; } } return null;
}
export function beltMap(lines) { const at = new Map(); for (const l of lines) l.path.forEach((t, k) => at.set(t, [l, k])); return at; }
const beside = (t, f) => [1, -1, TW, -TW].some(d => abs(((t + d) % TW) - (t % TW)) <= 1 && f(t + d));
// A new belt from a spot, by way of the bends you asked for, to the nearest belt or the station. null: no way through.
export function route(list, lines, at, via = []) {
  const map = beltMap(lines), taken = new Set(map.keys()); let from = at, all = []; for (const v of via) { const p = path(list, from, t => t === v, { wet: 5, taken }); if (!p) return null; for (const t of p.slice(0, -1)) taken.add(t); all.push(...p.slice(0, -1)); from = v; }
  const end = t => nearStation(tx(t), tz(t), 1.01) || beside(t, u => map.has(u)), p = path(list, from, end, { wet: 5, taken }); if (!p) return null; all.push(...p); const last = all.at(-1), to = nearStation(tx(last), tz(last), 1.01) ? null : [1, TW, -1, -TW].map(d => map.get(last + d)).filter(Boolean).sort((a, b) => b[1] - a[1])[0];
  return { path: all, to: to ? [to[0].id, to[1]] : null };
}
export const beltPrice = (p, each) => p.reduce((n, t) => n + (ground()[t] === 2 ? 2 : 1), 0) * each, wetTile = t => ground()[t] === 2;
export function beltLeft(lines, l, k) { let n = 0; for (let i = 0; l && i < 99; i++) { n += l.path.length - k; if (!l.to) return n; k = l.to[1]; const id = l.to[0]; l = lines.find(q => q.id === id); } return n; } // metres still to go from tile k of line l

/* ---------- the tools ---------- */
const dice = Math.random, some = v => { const f = floor(v); return f + (dice() < v - f); };
const around = (x, z, r, f) => { for (let j = max(0, iz(z - r)); j <= min(CH - 1, iz(z + r)); j++) for (let i = max(0, ix(x - r)); i <= min(CW - 1, ix(x + r)); i++) { const d = hypot(cx(i) - x, cz(j) - z); if (d <= r) f(i, j, d); } };
/* Sweeping pushes leaves ahead of you into a pile. env: { list: open areas, belt(x, z), station(x, z) say who takes them there, take(kind, n) puts things in the sack and says how many fitted } */
export function sweep(F, p, T, env) {
  const c = cos(p.a), s = sin(p.a), R = T.far + T.wide, K = KINDS(), A = AREAMAP(), hit = []; let left = T.push, moved = 0;
  around(p.x + c * T.far * .5, p.z + s * T.far * .5, R, (i, j) => { const n = F.leaf(i, j); if (!n || K[j * CW + i] === WATER) return; const dx = cx(i) - p.x, dz = cz(j) - p.z, f = dx * c + dz * s, q = -dx * s + dz * c; if (f < (T.ride ? -.9 : .05) || f > T.far || abs(q) > (T.blow ? .55 + f * .3 : T.wide / 2)) return; hit.push([f, q, i, j, n]); });
  hit.sort((a, b) => b[0] - a[0]);
  for (const [f, q, i, j, n] of hit) {
    if (left <= 0) break; let m = min(n, left); if (T.ride) { m = env.take('leaf', m); if (m) { F.setLeaf(i, j, n - m); moved += m; } continue; } if (T.blow && f > .8 && dice() < .45) continue;
    const g = T.blow ? min(T.far + .3, f + .75) : T.far + .3, w = q * (T.blow ? .97 : .82), x = p.x + c * g - s * w, z = p.z + s * g + c * w; left -= m;
    if (env.belt?.(x, z, m) || env.station?.(x, z, m)) { F.setLeaf(i, j, n - m); moved += m; continue; }
    let I = ix(x), J = iz(z); if (I === i && J === j) continue; if (!inside(I, J)) continue; const a = A[J * CW + I]; if (a < 0 || !env.list.includes(a) || K[J * CW + I] === WATER) continue;
    let have = F.leaf(I, J); if (have >= HEAP) { const o = dice() < .5 ? 1 : -1; I = ix(x - s * o * .6); J = iz(z + c * o * .6); if (!inside(I, J) || !env.list.includes(A[J * CW + I]) || K[J * CW + I] === WATER) continue; have = F.leaf(I, J); }
    m = min(m, HEAP - have); if (m <= 0) continue; if (F.setLeaf(I, J, have + m)) { F.setLeaf(i, j, n - m); moved += m; }
  }
  return moved;
}
// Letting go next to a pile puts it in your sack.
export function scoop(F, p, env, dt) {
  let top = 0, got = 0, left = 260 * dt; let near = []; const K = KINDS(), look = (x, z, r) => around(x, z, r, (i, j) => { const n = K[j * CW + i] === WATER ? 0 : F.leaf(i, j); if (n > 1) { near.push([n, i, j]); top = max(top, n); } }); look(p.x + cos(p.a) * .6, p.z + sin(p.a) * .6, SCOOP); if (top < PILE) { const was = near; near = []; look(p.x, p.z, 2.8); near = near.filter(q => q[0] >= PILE); if (!near.length) near = was; } /* a pile you left a step behind you counts too */ if (top < PILE && !(p.sc > 0)) return 0; p.sc = top >= PILE ? .5 : p.sc - dt; near.sort((a, b) => b[0] - a[0]);
  for (const [n, i, j] of near) { if (left <= 0) break; const m = env.take('leaf', min(n, ceil(left))); if (!m) break; left -= m; got += m; F.setLeaf(i, j, n - m); } return got;
}
// While you sweep: a heap in front of you that is big enough goes into the sack too, so holding the button is all you need.
export function packUp(F, p, env, dt) {
  if (!((p.pk = (p.pk || 0) - dt) > 0)) { const K = KINDS(); let top = 0; around(p.x + cos(p.a) * 1.1, p.z + sin(p.a) * 1.1, .9, (i, j) => { if (K[j * CW + i] !== WATER) top = max(top, F.leaf(i, j)); }); if (top < PACK) return 0; p.pk = .3; } return scoop(F, p, env, dt);
}
// Washing takes dirt off where the water lands. aim: { x, z } on the ground, or { o, u, v } on a thing, u around it and v up, both 0 to 1.
export function wash(F, p, T, aim, dt, list) {
  let off = 0, hard = 0; const less = (g, k) => { const v = T.power * dt * k * (g > 6 && !T.hard ? .22 : 1); if (g > 6 && !T.hard) hard++; return min(g, some(v)); };
  if (aim.o !== undefined) { const o = OBJECTS[aim.o], q = F.b[SKIN + aim.o]; if (!o || !q || hypot(o.x - p.x, o.z - p.z) > T.reach + o.r + 1) return { off, hard }; const [A, H] = o.skin; let any = false; for (let c = 0; c < q.length; c++) if (q[c]) { const a = c % A, h = floor(c / A), da = abs(((a + .5) / A - aim.u + 1.5) % 1 - .5) * PI * 2 * o.r, dh = abs((h + .5) / H - aim.v) * o.h, d = hypot(da, dh) / (T.r + .25); if (d < 1) { const n = less(q[c], 1.25 - d * .7); if (n) { q[c] -= n; off += n; any = true; } } } if (any) F.touch(SKIN + aim.o); return { off, hard }; }
  if (hypot(aim.x - p.x, aim.z - p.z) > T.reach + .8) return { off, hard }; const ux = aim.x - p.x, uz = aim.z - p.z, l = hypot(ux, uz) || 1;
  around(aim.x, aim.z, T.r, (i, j, d) => { const g = F.grime(i, j), n = KINDS()[j * CW + i] === WATER ? 0 : F.leaf(i, j); if (g && KINDS()[j * CW + i] !== WATER) { const m = less(g, 1.2 - .6 * d / T.r); if (m) { F.setGrime(i, j, g - m); off += m; } }
    if (n && dice() < .35) { const I = ix(cx(i) + ux / l * .7), J = iz(cz(j) + uz / l * .7), a = inside(I, J) ? AREAMAP()[J * CW + I] : -2; if (a >= 0 && list.includes(a) && KINDS()[J * CW + I] !== WATER && F.leaf(I, J) + n <= HEAP && F.setLeaf(I, J, F.leaf(I, J) + n)) F.setLeaf(i, j, 0); } });
  return { off, hard };
}
export function skim(F, p, T, aim, env, dt) {
  let got = 0; if (hypot(aim.x - p.x, aim.z - p.z) > T.reach + .8) return 0;
  around(aim.x, aim.z, T.r, (i, j, d) => { if (KINDS()[j * CW + i] !== WATER) return; const n = F.leaf(i, j), g = F.grime(i, j); if (n && dice() < T.power * dt) { const m = env.take('gunk', n); if (m) { F.setLeaf(i, j, n - m); got += m; } } if (g) { const m = min(g, some(T.power * dt * .8 * (1.2 - .6 * d / T.r))); if (m) { F.setGrime(i, j, g - m); got += m * .2; env.muck?.(m); } } }); return got;
}

/* ---------- blocks on the wire: nothing, half bytes or whole bytes ---------- */
export function pack(id, q) { let top = 0; for (const v of q) if (v > top) top = v; const n = q.length, how = !top ? 0 : top < 2 ? 3 : top < 16 ? 1 : 2, len = [0, ceil(n / 2), n, ceil(n / 8)][how], out = new Uint8Array(5 + len); out[0] = id & 255; out[1] = id >> 8; out[2] = how; out[3] = n & 255; out[4] = n >> 8; if (how === 1) for (let i = 0; i < n; i++) out[5 + (i >> 1)] |= q[i] << (i & 1) * 4; else if (how === 2) out.set(q, 5); else if (how === 3) for (let i = 0; i < n; i++) out[5 + (i >> 3)] |= q[i] << (i & 7); return out; }
export function unpack(u, at) { const id = u[at] | u[at + 1] << 8, how = u[at + 2], n = u[at + 3] | u[at + 4] << 8, q = new Uint8Array(n); at += 5; for (let i = 0; i < n && how; i++) q[i] = how === 1 ? u[at + (i >> 1)] >> (i & 1) * 4 & 15 : how === 2 ? u[at + i] : u[at + (i >> 3)] >> (i & 7) & 1; return { id, q, at: at + [0, ceil(n / 2), n, ceil(n / 8)][how] }; }
