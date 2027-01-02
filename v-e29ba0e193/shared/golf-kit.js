/* Builds a hole out of simple parts. Everything ends up in one list of triangles: the ball rolls on it and the picture is drawn from it, so they can never disagree.
 * Used while a hole is described (golf-courses.js):
 *   floor(points, y, more)      a flat piece of ground. points go round it as [x, z]; a third entry of 1 means no rail between the point before and this one. y can be a rule (x, z) => height for a straight slope.
 *                               more: { cup: true (the hole is in this piece), holes: [points], rail: height or 0, mat }
 *   ribbon(line, more)          a strip along a line of [x, y, z] points: ramps, bends, bridges. more: { w: width, rail: [left, right], bank: how far it leans, mat, hold: draw no legs }
 *   ramp(a, b, w, more)         a ribbon from a to b that starts and ends level. bend(x, z, r, from, to, y0, y1, w, more): a round one, angles in degrees, 0 is to the right and 90 is towards you
 *   loop(x, y, z, dir, r, w, shift)   a looping. dir in degrees like a shot (0 is away from you)
 *   mound(x, z, y, r, h, more)  a smooth hill on a floor; top: which part of it is flat, hollow: leaves that part out, for a floor of its own. box, post, wedge: solid things that stand still
 *   mover({...})                something that moves, see pose() in golf.js. zone({...}): sand, mud, ice, boost, wind. pipe, gift, deco: see below
 * finish() sorts the triangles into squares of one metre, so that a ball only looks at the few around it. */
import { R, CUP, MAT } from './golf.js';
const { PI, sin, cos, min, max, hypot, abs, floor, atan2, ceil, sqrt } = Math, RAD = PI / 180, RAIL = .34, THICK = .2, SKIRT = .5;
export const MATS = Object.keys(MAT);

/* ---------- a flat shape with holes in it, cut into triangles ---------- */
const area = p => { let a = 0; for (let i = 0; i < p.length; i++) { const q = p[(i + 1) % p.length]; a += p[i][0] * q[1] - q[0] * p[i][1]; } return a / 2; }, turnOf = (a, b, c) => (b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0]);
const inside = (p, a, b, c) => turnOf(a, b, p) >= -1e-9 && turnOf(b, c, p) >= -1e-9 && turnOf(c, a, p) >= -1e-9;
export function cut(outer, holes = []) {
  let P = area(outer) < 0 ? [...outer].reverse() : [...outer]; const H = holes.map(h => (area(h) > 0 ? [...h].reverse() : [...h])).sort((a, b) => max(...b.map(p => p[0])) - max(...a.map(p => p[0])));
  for (const h of H) { // joined to the outline by a slit that crosses nothing
    let best = null; h.forEach((p, i) => P.forEach((q, j) => { const d = hypot(p[0] - q[0], p[1] - q[1]); if (best && d >= best.d) return; const hits = l => l.some((a, k) => { const b = l[(k + 1) % l.length]; if ([a, b].some(e => e[0] === p[0] && e[1] === p[1] || e[0] === q[0] && e[1] === q[1])) return false; return turnOf(p, q, a) * turnOf(p, q, b) < 0 && turnOf(a, b, p) * turnOf(a, b, q) < 0; }); if (hits(P) || H.some(hits)) return; const o = P[(j + P.length - 1) % P.length], n = P[(j + 1) % P.length], wide = turnOf(o, q, n) > 0; if (wide ? !(turnOf(o, q, p) > 0 && turnOf(q, n, p) > 0) : turnOf(o, q, p) <= 0 && turnOf(q, n, p) <= 0) return; best = { d, i, j }; }));
    if (!best) throw new Error('a hole in a floor does not fit'); P = [...P.slice(0, best.j + 1), ...h.slice(best.i), ...h.slice(0, best.i + 1), ...P.slice(best.j)];
  }
  const out = [], idx = P.map((_, i) => i); let guard = 0;
  while (idx.length > 3 && guard++ < 5000) {
    let best = -1, score = -1; for (let i = 0; i < idx.length; i++) { const a = P[idx[(i + idx.length - 1) % idx.length]], b = P[idx[i]], c = P[idx[(i + 1) % idx.length]], t = turnOf(a, b, c); if (t <= 1e-9) continue; if (idx.some(k => { const p = P[k]; return !(p[0] === a[0] && p[1] === a[1] || p[0] === b[0] && p[1] === b[1] || p[0] === c[0] && p[1] === c[1]) && inside(p, a, b, c); })) continue; const l = max(hypot(a[0] - b[0], a[1] - b[1]), hypot(b[0] - c[0], b[1] - c[1]), hypot(a[0] - c[0], a[1] - c[1])), q = t / (l * l); if (q > score) { score = q; best = i; } }
    if (best < 0) { best = idx.findIndex((_, i) => abs(turnOf(P[idx[(i + idx.length - 1) % idx.length]], P[idx[i]], P[idx[(i + 1) % idx.length]])) < 1e-9); if (best < 0) throw new Error('a floor crosses itself'); idx.splice(best, 1); continue; }
    out.push([P[idx[(best + idx.length - 1) % idx.length]], P[idx[best]], P[idx[(best + 1) % idx.length]]]); idx.splice(best, 1);
  }
  if (idx.length === 3 && turnOf(...idx.map(i => P[i])) > 1e-9) out.push(idx.map(i => P[i])); return out;
}
// Points on a round corner or a circle, for floor(). open: no rail along it.
export const arc = (x, z, r, a, b, n = max(3, ceil(abs(b - a) / 12)), open = 0) => Array.from({ length: n + 1 }, (_, i) => { const t = (a + (b - a) * i / n) * RAD; return [x + cos(t) * r, z + sin(t) * r, ...(open && i ? [1] : [])]; });
export const ring = (x, z, r, n = 28) => arc(x, z, r, 0, 360, n).slice(0, -1);
export const rect = (x0, z0, x1, z1) => [[x0, z0], [x1, z0], [x1, z1], [x0, z1]];

export function kit() {
  const S = { tri: [], nor: [], uv: [], mat: [], part: [], movers: [], zones: [], pipes: [], gifts: [], deco: [], tees: [], cup: null, legs: [], posts: [], way: [], low: -1.2 };
  // part says what a triangle is for the picture: 0 ground, 1 rail, 2 side of the ground, 3 cup, 4 a solid thing, 5 underside
  const push = (a, b, c, mat, part, na, nb, nc) => { const ux = b[0] - a[0], uy = b[1] - a[1], uz = b[2] - a[2], vx = c[0] - a[0], vy = c[1] - a[1], vz = c[2] - a[2]; let n = [uy * vz - uz * vy, uz * vx - ux * vz, ux * vy - uy * vx]; const l = hypot(...n); if (l < 1e-9) return; n = n.map(x => x / l); S.tri.push(...a, ...b, ...c); S.nor.push(...(na || n), ...(nb || n), ...(nc || n)); S.mat.push(MATS.indexOf(mat)); S.part.push(part); };
  const quad = (a, b, c, d, mat, part, n) => { push(a, b, c, mat, part, ...(n ? [n[0], n[1], n[2]] : [])); push(a, c, d, mat, part, ...(n ? [n[0], n[2], n[3]] : [])); };
  // A rail along points that already have a height. out: which side is outside, as [x, z] for every point.
  const railing = (pts, outs, h, mat, closed) => { const n = pts.length, last = closed ? n : n - 1, I = i => pts[i % n], O = i => [pts[i % n][0] + outs[i % n][0] * THICK, pts[i % n][1], pts[i % n][2] + outs[i % n][1] * THICK], up = (p, d) => [p[0], p[1] + d, p[2]];
    for (let i = 0; i < last; i++) { const a = I(i), b = I(i + 1), c = O(i), d = O(i + 1); quad(a, b, up(b, h), up(a, h), mat, 1); quad(up(a, h), up(b, h), up(d, h), up(c, h), mat, 1); quad(up(c, h), up(d, h), up(d, -SKIRT), up(c, -SKIRT), mat, 1); } if (!closed) for (const [i, s] of [[0, 1], [n - 1, 0]]) { const a = I(i), c = O(i); if (s) quad(up(a, -SKIRT), up(a, h), up(c, h), up(c, -SKIRT), mat, 1); else quad(up(c, -SKIRT), up(c, h), up(a, h), up(a, -SKIRT), mat, 1); } };
  const K = {
    S,
    floor(points, y = 0, { cup = null, holes = [], rail = RAIL, mat = 'grass', side = 'wood', walls = 0 } = {}) {
      const at = typeof y === 'function' ? y : () => y, P = area(points) < 0 ? flipped(points) : points, cuts = [...holes]; if (cup) { const r = cup[2] || S.cupR || CUP, cy = at(cup[0], cup[1]), deep = .48; S.cup = { x: cup[0], z: cup[1], y: cy, r, deep }; const N = 28, c = ring(cup[0], cup[1], r, N); cuts.push(c); for (let i = 0; i < N; i++) { const a = c[i], b = c[(i + 1) % N]; quad([a[0], cy, a[1]], [b[0], cy, b[1]], [b[0], cy - deep, b[1]], [a[0], cy - deep, a[1]], 'cup', 3); push([a[0], cy - deep, a[1]], [cup[0], cy - deep, cup[1]], [b[0], cy - deep, b[1]], 'cup', 3); } }
      for (const [a, b, c] of cut(P, cuts)) push([a[0], at(a[0], a[1]), a[1]], [c[0], at(c[0], c[1]), c[1]], [b[0], at(b[0], b[1]), b[1]], mat, 0); // seen from above
      edges(P, at, rail, side, 1); for (const h of holes) { const q = h.some(p => p[2]) || !h.rail ? h : h; if (h.rail) edges(area(q) > 0 ? flipped(q) : q, at, h.rail, side, 1); else edges(area(q) > 0 ? flipped(q) : q, at, 0, side, 1); }
      S.legs.push([P, at]); return K;
    },
    ribbon(line, { w = 2.4, rail = [RAIL, RAIL], bank = 0, mat = 'grass', side = 'wood', closed = false, up = null } = {}) {
      const n = line.length, F = line.map((p, i) => { const a = line[max(0, i - 1)], b = line[min(n - 1, i + 1)], e = i ? line[n - 3] : line[2], end = (i === 0 || i === n - 1) && n > 2 && hypot(b[0] - a[0], b[2] - a[2]) > 1e-6, m = i ? a : b, turn = end ? (i ? 1 : -1) * atan2(...(i ? [a[0] - e[0], a[2] - e[2], b[0] - a[0], b[2] - a[2]] : [b[0] - a[0], b[2] - a[2], e[0] - m[0], e[2] - m[2]]).reduce((q, x, j, v) => (j ? q : [v[0] * v[3] - v[1] * v[2], v[0] * v[2] + v[1] * v[3]]), 0)) / 2 : 0 /* the first and the last edge lie square to a curve, or there would be a crack to the next piece */, dx = (b[0] - a[0]) * cos(turn) - (b[2] - a[2]) * sin(turn), dz = (b[0] - a[0]) * sin(turn) + (b[2] - a[2]) * cos(turn), l = hypot(dx, dz) || 1e-6, W = (typeof w === 'function' ? w(i / (n - 1)) : w) / 2, k = typeof bank === 'function' ? bank(i / (n - 1)) : bank, rx = -dz / l, rz = dx / l; return { l: [p[0] - rx * W, p[1] + k * W, p[2] - rz * W], r: [p[0] + rx * W, p[1] - k * W, p[2] + rz * W], o: [rx, rz] }; }); // left and right as you go along it
      const N = F.map((f, i) => { const a = F[max(0, i - 1)], b = F[min(n - 1, i + 1)], u = [f.r[0] - f.l[0], f.r[1] - f.l[1], f.r[2] - f.l[2]], v = [b.l[0] + b.r[0] - a.l[0] - a.r[0], b.l[1] + b.r[1] - a.l[1] - a.r[1], b.l[2] + b.r[2] - a.l[2] - a.r[2]], c = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]], l = hypot(...c) || 1; return c.map(x => x / l); }), M = 3, mix = (f, k) => [0, 1, 2].map(c => f.l[c] + (f.r[c] - f.l[c]) * k), dn = p => [p[0], p[1] - SKIRT, p[2]];
      for (let i = 0; i < n - 1; i++) { for (let k = 0; k < M; k++) quad(mix(F[i], k / M), mix(F[i], (k + 1) / M), mix(F[i + 1], (k + 1) / M), mix(F[i + 1], k / M), mat, 0, [N[i], N[i], N[i + 1], N[i + 1]]); for (const [s, h] of [['l', rail[0]], ['r', rail[1]]]) if (!h) { const a = F[i][s], b = F[i + 1][s]; if (s === 'l') quad(a, b, dn(b), dn(a), side, 2); else quad(b, a, dn(a), dn(b), side, 2); } }
      if (rail[0]) railing(F.map(f => f.l), F.map(f => [-f.o[0], -f.o[1]]), rail[0], side); if (rail[1]) railing(F.map(f => f.r).reverse(), F.map(f => f.o).reverse(), rail[1], side); S.legs.push([line, w]); return K;
    },
    ramp(a, b, w = 2.4, more = {}) { const n = more.n || max(8, ceil(hypot(b[0] - a[0], b[2] - a[2]) * 3)), e = more.jump ? f => f * f * (more.jump === 1 ? 1 : 3 - 2 * f) : f => f * f * (3 - 2 * f); return K.ribbon(Array.from({ length: n + 1 }, (_, i) => { const f = i / n; return [a[0] + (b[0] - a[0]) * f, a[1] + (b[1] - a[1]) * e(f), a[2] + (b[2] - a[2]) * f]; }), { ...more, w }); },
    bend(x, z, r, from, to, y0 = 0, y1 = y0, w = 2.4, more = {}) { const n = max(6, ceil(abs(to - from) / 7)), lean = more.bank || 0, s = to > from ? -1 : 1; return K.ribbon(Array.from({ length: n + 1 }, (_, i) => { const f = i / n, a = (from + (to - from) * f) * RAD; return [x + cos(a) * r, y0 + (y1 - y0) * (more.even ? f : f * f * (3 - 2 * f)), z + sin(a) * r]; }), { ...more, w, bank: f => s * -lean * sin(min(1, min(f, 1 - f) * 4) * PI / 2) }); }, // leans inwards, level at both ends
    loop(x, y, z, dir, r = 1.7, w = 1.3, shift = 1.7) { // up, over, and down again a little to the side
      const a = dir * RAD, fx = sin(a), fz = -cos(a), rx = cos(a), rz = sin(a), n = 56, F = Array.from({ length: n + 1 }, (_, i) => { const f = i / n, t = f * 2 * PI, s = shift * (f - sin(t) / (2 * PI)), u = sin(t) * r, h = (1 - cos(t)) * r, px = x + fx * u + rx * s, pz = z + fz * u + rz * s; return { l: [px - rx * w / 2, y + h, pz - rz * w / 2], r: [px + rx * w / 2, y + h, pz + rz * w / 2], n: [-fx * sin(t), cos(t), -fz * sin(t)] }; }), up = (p, m, d) => [p[0] + m[0] * d, p[1] + m[1] * d, p[2] + m[2] * d], side = (p, d) => [p[0] + rx * d, p[1], p[2] + rz * d];
      for (let i = 0; i < n; i++) { const A = F[i], B = F[i + 1]; quad(A.l, A.r, B.r, B.l, 'metal', 0, [A.n, A.n, B.n, B.n]); quad(up(A.r, A.n, -.1), up(A.l, A.n, -.1), up(B.l, B.n, -.1), up(B.r, B.n, -.1), 'metal', 5, [A.n, A.n, B.n, B.n].map(v => v.map(q => -q)));
        for (const [s, d] of [['l', -1], ['r', 1]]) { const a0 = A[s], b0 = B[s], a1 = side(a0, d * .09), b1 = side(b0, d * .09), h = .26; const q = (p1, p2, p3, p4) => (d < 0 ? quad(p1, p2, p3, p4, 'metal', 1) : quad(p2, p1, p4, p3, 'metal', 1)); q(a0, b0, up(b0, B.n, h), up(a0, A.n, h)); q(up(a0, A.n, h), up(b0, B.n, h), up(b1, B.n, h), up(a1, A.n, h)); q(up(a1, A.n, h), up(b1, B.n, h), up(b1, B.n, -.1), up(a1, A.n, -.1)); } } return K;
    },
    mound(x, z, y, r, h, { mat = 'grass', top = 0, hollow = false } = {}) { const N = 32, M = 9, f = q => { const k = max(0, min(1, (q - top) / (1 - top))); return h * (1 - k * k * (3 - 2 * k)); }, Q = j => (hollow ? top + (1 - top) * j / M : j / M), at = (i, j) => { const q = Q(j), a = i / N * 2 * PI; return [x + cos(a) * q * r, y + f(q) + .002, z + sin(a) * q * r]; }, nor = (i, j) => { const q = Q(j), a = i / N * 2 * PI, s = (f(max(0, q - .01)) - f(min(1, q + .01))) / (.02 * r), l = hypot(1, s); return [cos(a) * s / l, 1 / l, sin(a) * s / l]; }; for (let i = 0; i < N; i++) for (let j = 0; j < M; j++) { const a = at(i, j), b = at(i + 1, j), c = at(i + 1, j + 1), d = at(i, j + 1), q = [nor(i, j), nor(i + 1, j), nor(i + 1, j + 1), nor(i, j + 1)]; if (j || hollow) push(a, b, c, mat, 0, q[0], q[1], q[2]); push(a, c, d, mat, 0, q[0], q[2], q[3]); } return K; },
    // A solid block. x, z: its middle, y: its foot, w, h, d: its size, turned by a degrees
    box(x, y, z, w, h, d, a = 0, mat = 'wood') { const c = cos(a * RAD), s = sin(a * RAD), p = (X, Y, Z) => [x + c * X * w / 2 + s * Z * d / 2, y + Y * h, z - s * X * w / 2 + c * Z * d / 2]; const v = [p(-1, 0, 1), p(1, 0, 1), p(1, 0, -1), p(-1, 0, -1), p(-1, 1, 1), p(1, 1, 1), p(1, 1, -1), p(-1, 1, -1)]; for (const [i, j, k, l] of [[0, 1, 5, 4], [1, 2, 6, 5], [2, 3, 7, 6], [3, 0, 4, 7], [4, 5, 6, 7], [3, 2, 1, 0]]) quad(v[i], v[j], v[k], v[l], mat, 4); return K; },
    post(x, y, z, r, h, mat = 'bumper', n = 22) { S.posts.push({ x, y, z, r, h, mat }); const q = (i, Y) => [x + cos(i / n * 2 * PI) * r, y + Y, z + sin(i / n * 2 * PI) * r], m = i => [cos(i / n * 2 * PI), 0, sin(i / n * 2 * PI)]; for (let i = 0; i < n; i++) { quad(q(i + 1, 0), q(i, 0), q(i, h), q(i + 1, h), mat, 4, [m(i + 1), m(i), m(i), m(i + 1)]); push([x, y + h, z], q(i + 1, h), q(i, h), mat, 4); } return K; },
    // A block with a slanted top: low at the near end, h high at the far end
    wedge(x, y, z, w, h, d, a = 0, mat = 'wood') { const c = cos(a * RAD), s = sin(a * RAD), p = (X, Y, Z) => [x + c * X * w / 2 + s * Z * d / 2, y + Y * h, z - s * X * w / 2 + c * Z * d / 2], A = p(-1, 0, 1), B = p(1, 0, 1), C = p(1, 0, -1), D = p(-1, 0, -1), E = p(1, 1, -1), G = p(-1, 1, -1); quad(A, B, E, G, mat, 4); quad(C, D, G, E, mat, 4); push(B, C, E, mat, 4); push(D, A, G, mat, 4); return K; },
    /* Something that moves. parts are { k: 'box', x, y, z, w, h, d } (half sizes), { k: 'cyl', x, y, z, r, h } (h half) or { k: 'ball', x, y, z, r }, seen from its middle. look: how it is drawn, exactly this big. */
    mover(m) { const parts = m.parts.map(p => ({ x: 0, y: 0, z: 0, ...p })); S.movers.push({ mat: 'wood', every: 4, ...m, ...(m.wide && { wide: m.wide * RAD }), a: (m.a || 0) * RAD, parts, rad: max(...parts.map(p => hypot(p.x, p.y, p.z) + (p.k === 'box' ? hypot(p.w, p.h, p.d) : p.k === 'cyl' ? hypot(p.r, p.h) : p.r))) }); return K; },
    zone(z) { S.zones.push({ y: 0, ...z, ...(z.a !== undefined && { a: z.a * RAD }) }); return K; },
    // Arrows on the ground that push a ball to at least v. dir like a shot, in degrees.
    boost(x, z, dir, { y = 0, w = .7, d = .7, v = 9 } = {}) { const a = dir * RAD; S.zones.push({ k: 'boost', x, z, y, w, d, a: -a, vx: sin(a), vz: -cos(a), v }); return K; },
    pipe(a, b, dir, { r = .42, time = .9, v = 4, up = 0, look = 'pipe' } = {}) { S.pipes.push({ a, b, r, time, v: [sin(dir * RAD) * v, up, -cos(dir * RAD) * v], dir, look }); return K; },
    gift(x, y, z) { S.gifts.push([x, y, z]); return K; }, deco(k, x, y, z, o = {}) { S.deco.push({ k, x, y, z, ...o }); return K; },
    // Where everybody starts: rows of up to four, wide enough apart to hit without touching.
    tee(x, z, y = 0, dir = 0) { const a = dir * RAD; S.tees = []; for (const row of [0, 1]) for (const i of [-.5, .5, -1.5, 1.5]) S.tees.push([x + cos(a) * i * .52 - sin(a) * row * .62, y + R, z + sin(a) * i * .52 + cos(a) * row * .62]); return K; },
    way(...p) { S.way = p.map(q => (q.length === 2 ? [q[0], 0, q[1]] : q)); return K; }, low(y) { S.low = y; return K; },
  };
  const flipped = p => { const n = p.length, o = []; for (let i = 0; i < n; i++) { const a = p[(n - i) % n], b = p[(n - i + 1) % n]; o.push([a[0], a[1], ...(b?.[2] ? [1] : [])]); } return o; }; // the no-rail mark belongs to the stretch before a point
  function edges(P, at, h, side) {
    const n = P.length, dir = i => { const a = P[i], b = P[(i + 1) % n], l = hypot(b[0] - a[0], b[1] - a[1]) || 1; return [(b[1] - a[1]) / l, -(b[0] - a[0]) / l]; }, on = i => h > 0 && !P[(i + 1) % n][2], pt = i => [P[i % n][0], at(P[i % n][0], P[i % n][1]), P[i % n][1]], dn = p => [p[0], p[1] - SKIRT, p[2]];
    const out = i => { const a = on((i + n - 1) % n) ? dir((i + n - 1) % n) : null, b = on(i) ? dir(i) : null; if (!a || !b) return a || b; const k = 1 + a[0] * b[0] + a[1] * b[1], m = min(2.2, 1 / max(.2, k)); return [(a[0] + b[0]) * m, (a[1] + b[1]) * m]; };
    for (let i = 0; i < n; i++) if (!on(i)) { const a = pt(i), b = pt(i + 1); quad(b, a, dn(a), dn(b), side, 2); }
    let first = 0; while (first < n && on(first)) first++; if (first === n) { const p = Array.from({ length: n }, (_, i) => pt(i)), o = p.map((_, i) => out(i)); railing(p, o, h, side, true); return; }
    for (let i = 0; i < n; i++) { const s = (first + i) % n; if (!on(s) || on((s + n - 1) % n)) continue; const p = [], o = []; let j = s; do { p.push(pt(j)); o.push(out(j % n)); j++; } while (on((j - 1) % n) && j - s <= n); railing(p, o, h, side); }
  }
  return K;
}
export function finish(K, o = {}) {
  const S = K.S, n = S.mat.length, tri = Float64Array.from(S.tri), nor = new Float64Array(n * 3), grid = new Map(), pad = R + .02;
  for (let i = 0; i < n; i++) { const k = i * 9, a = tri.subarray(k, k + 3), b = tri.subarray(k + 3, k + 6), c = tri.subarray(k + 6, k + 9), u = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], v = [c[0] - a[0], c[1] - a[1], c[2] - a[2]], m = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]], l = sqrt(m[0] ** 2 + m[1] ** 2 + m[2] ** 2); for (let j = 0; j < 3; j++) nor[i * 3 + j] = m[j] / l;
    const x0 = floor(min(a[0], b[0], c[0]) - pad), x1 = floor(max(a[0], b[0], c[0]) + pad), z0 = floor(min(a[2], b[2], c[2]) - pad), z1 = floor(max(a[2], b[2], c[2]) + pad), at = abs(nor[i * 3 + 1]) > .05;
    for (let x = x0; x <= x1; x++) for (let z = z0; z <= z1; z++) { // leave out squares that the triangle does not really come near
      if (at) { const e = [a, b, c]; let far = false; for (let q = 0; q < 3 && !far; q++) { const p = e[q], r = e[(q + 1) % 3], o3 = e[(q + 2) % 3], ex = r[2] - p[2], ez = -(r[0] - p[0]), L = hypot(ex, ez) || 1, side = (o3[0] - p[0]) * ex + (o3[2] - p[2]) * ez < 0 ? 1 : -1, d = side * ((x + .5 - p[0]) * ex + (z + .5 - p[2]) * ez) / L; if (d > .7072 + pad) far = true; } if (far) continue; }
      const key = (x + 512) * 1024 + z + 512; if (!grid.has(key)) grid.set(key, []); grid.get(key).push(i); } }
  const left = []; { let s = 0; for (let i = S.way.length - 2; i >= 0; i--) { const a = S.way[i], b = S.way[i + 1]; s += hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2]); left[i] = s; } } const mats = MATS.map(k => MAT[k]);
  return { ...S, tri, nor, shade: Float32Array.from(S.nor), mat: Uint8Array.from(S.mat), part: Uint8Array.from(S.part), grid, mats, left, kind: k => MAT[k] };
}
