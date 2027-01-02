/* Golf-golfan: what the server and the screens both need to know. How a ball rolls, bounces, drops and bumps.
 * The server runs step() for everybody. Your own screen runs the very same step(), so your ball leaves at once and nothing has to be corrected later.
 * Places are in metres: x to the right, y up, z towards you. One tick is 1/60 of a second, worked out in SUB small parts so that nothing fast can skip through a wall.
 * What you see is what hits you: the ground, rails and walls of a hole are one list of triangles (golf-kit.js), and the picture is drawn from that same list.
 * Things that move are boxes, cylinders and balls whose place only depends on the clock: pose(). */
const { PI, sin, cos, min, max, hypot, abs, sqrt, floor, round, fround } = Math;
export const TICK = 1 / 60, SUB = 4, DT = TICK / SUB, R = .13, CUP = .34 /* a cup is about two and a half balls wide, like a real one */, FAST = 18, MOST = 24;
export const REST = 0, ROLL = 1, IN = 2, OUT = 3, PIPE = 4, GONE = 5; // what a ball is doing. GONE: finished without the cup, or somebody who left

/* ---------- what things are made of. e: how much of a hit comes back, mu and drag: how quickly a ball slows down on it ---------- */
export const MAT = {
  grass: { e: .42, mu: .85, drag: .2 }, wood: { e: .74, mu: .7, drag: .18 }, stone: { e: .66, mu: .75, drag: .2 }, ice: { e: .5, mu: .1, drag: .03 }, sand: { e: .08, mu: 5.2, drag: 1.1 }, mud: { e: .12, mu: 3.2, drag: .8 },
  bumper: { e: 1, kick: 4.6, mu: .5, drag: .1 }, spring: { e: 1, kick: 6.4, mu: .5, drag: .1 }, metal: { e: .8, mu: .45, drag: .1 }, cup: { e: .2, mu: 2, drag: .4 },
};
for (const k in MAT) MAT[k].k = k;
export const GRAVITY = { moon: 3.4, normal: 11, heavy: 19 }, BOUNCE = { dead: .45, normal: 1, wild: 1.3 };

/* ---------- things to pick up, when the room plays with them ---------- */
export const ITEMS = [null,
  { id: 'talon', name: 'Talon', icon: '🦗', text: 'Your next shot hops into the air. Good for low walls and gaps.' },
  { id: 'bakal', name: 'Bakal', icon: '⚓', text: 'Iron ball for one shot: you push others far, and nobody moves you.' },
  { id: 'magnet', name: 'Magnet', icon: '🧲', text: 'For one shot the hole pulls you in when you come close.' },
  { id: 'multo', name: 'Multo', icon: '👻', text: 'For one shot you pass through moving things and other balls.' },
  { id: 'bawi', name: 'Bawi', icon: '↩️', text: 'Take back your last shot: back to where you were, one stroke less.' }];
const HOP = 1, IRON = 2, PULL = 3, GHOST = 4, BACK = 5;

/* ---------- a ball: only numbers, all of them kept as 32 bits, so that the copy sent over the internet is exactly the same ball ---------- */
export const FIELDS = ['x', 'y', 'z', 'vx', 'vy', 'vz', 'sx', 'sy', 'sz', 'px', 'py', 'pz', 'st', 'k', 'q', 'n', 'own', 'by', 'gh', 'pw', 'it', 'slow', 't0', 'pn', 'sq'];
// s: the last place it lay still. p: the one before, for Bawi, with pn strokes then. k: a clock. q: which pipe, or 1 when it rolled on for ever and comes back for nothing. n: strokes. own: it moves because you hit it. by: who bumped it last, plus one.
// gh: passes through other balls until it is clear of them. pw: what the shot under way can do. it: what you are holding. slow: how long it has hardly moved. t0: when it started to move. sq: it was squeezed, and for that many ticks moving things let it through
export const newBall = (x, y, z) => { const b = Object.fromEntries(FIELDS.map(k => [k, 0])); b.x = b.sx = b.px = fround(x); b.y = b.sy = b.py = fround(y); b.z = b.sz = b.pz = fround(z); return b; };
export const copyWorld = w => ({ t: w.t, seed: w.seed, b: w.b.map(b => ({ ...b })), g: [...w.g] });
export const newWorld = (C, n, seed = 1, shift = 0) => ({ t: 0, seed, b: Array.from({ length: n }, (_, i) => newBall(...C.tees[(i + shift) % C.tees.length])), g: C.gifts.map(() => 0) }); // g: when each present is back

/* ---------- where a moving thing is at t seconds: its middle, and how far it has turned round one axis ---------- */
const ease = f => (f = max(0, min(1, f)), f * f * (3 - 2 * f));
// go: 'spin' turns, 'swing' turns to and fro, 'slide' goes to and fro along d, 'pass' goes from -d to d and starts again (where nobody can be), 'gate' waits, opens along d, waits, closes. every: seconds for one round. ph: where in the round it starts, 0 to 1
export function pose(m, t, o = {}) {
  const f = t / m.every + (m.ph || 0); o.x = m.x; o.y = m.y; o.z = m.z; o.a = m.a || 0; o.ax = m.ax || 'y'; let k = 0;
  if (m.go === 'spin') o.a += f * 2 * PI * (m.back ? -1 : 1); else if (m.go === 'swing') o.a += m.wide * sin(f * 2 * PI); else if (m.go === 'slide') k = sin(f * 2 * PI); else if (m.go === 'pass') k = (f - floor(f)) * 2 - 1; else if (m.go === 'gate') { const q = f - floor(f), s = m.shut ?? .35, w = m.move ?? .12; k = q < s ? 0 : q < s + w ? ease((q - s) / w) : q < 1 - w ? 1 : 1 - ease((q - 1 + w) / w); }
  if (k) { o.x += m.d[0] * k; o.y += m.d[1] * k; o.z += m.d[2] * k; } return o;
}
const out3 = [0, 0, 0], in3 = [0, 0, 0];
const toLocal = (o, x, y, z, r) => { x -= o.x; y -= o.y; z -= o.z; const c = cos(o.a), s = sin(o.a); if (o.ax === 'y') { r[0] = c * x - s * z; r[1] = y; r[2] = s * x + c * z; } else if (o.ax === 'x') { r[0] = x; r[1] = c * y + s * z; r[2] = -s * y + c * z; } else { r[0] = c * x + s * y; r[1] = -s * x + c * y; r[2] = z; } return r; };
export const toWorld = (o, x, y, z, r) => { const c = cos(o.a), s = sin(o.a); if (o.ax === 'y') { r[0] = c * x + s * z; r[1] = y; r[2] = -s * x + c * z; } else if (o.ax === 'x') { r[0] = x; r[1] = c * y - s * z; r[2] = s * y + c * z; } else { r[0] = c * x - s * y; r[1] = s * x + c * y; r[2] = z; } r[0] += o.x; r[1] += o.y; r[2] += o.z; return r; };

/* ---------- the nearest contact. hit holds the deepest one found: the way out (nx, ny, nz), how deep, and what it is ---------- */
const hit = { d: 0, nx: 0, ny: 0, nz: 0, mat: null, m: null, qx: 0, qy: 0, qz: 0 };
function near(qx, qy, qz, px, py, pz, r, mat, m) { const dx = px - qx, dy = py - qy, dz = pz - qz, d2 = dx * dx + dy * dy + dz * dz; if (d2 >= r * r || d2 < 1e-12) return; const d = sqrt(d2), deep = r - d; if (deep <= hit.d) return; hit.d = deep; hit.nx = dx / d; hit.ny = dy / d; hit.nz = dz / d; hit.mat = mat; hit.m = m; hit.qx = qx; hit.qy = qy; hit.qz = qz; }
function triangles(C, x, y, z) {
  const list = C.grid.get((floor(x) + 512) * 1024 + floor(z) + 512); if (!list) return; const T = C.tri;
  for (let n = 0; n < list.length; n++) {
    const i = list[n], k = i * 9, ax = T[k], ay = T[k + 1], az = T[k + 2], q = i * 3, side = (x - ax) * C.nor[q] + (y - ay) * C.nor[q + 1] + (z - az) * C.nor[q + 2]; if (side > R || side < -R) continue; // too far from its plane
    const bx = T[k + 3] - ax, by = T[k + 4] - ay, bz = T[k + 5] - az, cx = T[k + 6] - ax, cy = T[k + 7] - ay, cz = T[k + 8] - az, px = x - ax, py = y - ay, pz = z - az, d1 = bx * px + by * py + bz * pz, d2 = cx * px + cy * py + cz * pz; let u, v;
    if (d1 <= 0 && d2 <= 0) u = v = 0; else {
      const bb = bx * bx + by * by + bz * bz, bc = bx * cx + by * cy + bz * cz, cc = cx * cx + cy * cy + cz * cz, d3 = d1 - bb, d4 = d2 - bc, d5 = d1 - bc, d6 = d2 - cc;
      if (d3 >= 0 && d4 <= d3) { u = 1; v = 0; } else if (d6 >= 0 && d5 <= d6) { u = 0; v = 1; } else {
        const vc = d1 * d4 - d3 * d2, vb = d5 * d2 - d1 * d6, va = d3 * d6 - d5 * d4; if (vc <= 0 && d1 >= 0 && d3 <= 0) { u = d1 / (d1 - d3); v = 0; } else if (vb <= 0 && d2 >= 0 && d6 <= 0) { u = 0; v = d2 / (d2 - d6); } else if (va <= 0 && d4 - d3 >= 0 && d5 - d6 >= 0) { v = (d4 - d3) / (d4 - d3 + d5 - d6); u = 1 - v; } else { const s = 1 / (va + vb + vc); u = vb * s; v = vc * s; } }
    }
    near(ax + bx * u + cx * v, ay + by * u + cy * v, az + bz * u + cz * v, x, y, z, R, C.mats[C.mat[i]], null);
  }
}
function movers(C, poses, x, y, z) {
  for (let i = 0; i < C.movers.length; i++) {
    const m = C.movers[i], o = poses[i], far = m.rad + R; if (abs(x - o.x) > far || abs(z - o.z) > far || abs(y - o.y) > far) continue; const l = toLocal(o, x, y, z, in3), lx = l[0], ly = l[1], lz = l[2];
    for (const s of m.parts) {
      const X = lx - s.x, Y = ly - s.y, Z = lz - s.z; let qx, qy, qz, deep = 0;
      if (s.k === 'box') { qx = max(-s.w, min(s.w, X)); qy = max(-s.h, min(s.h, Y)); qz = max(-s.d, min(s.d, Z)); if (qx === X && qy === Y && qz === Z) { const a = s.w - abs(X), b = s.h - abs(Y), c = s.d - abs(Z); if (a <= b && a <= c) { deep = a; qx = X < 0 ? -s.w : s.w; } else if (c <= b) { deep = c; qz = Z < 0 ? -s.d : s.d; } else { deep = b; qy = Y < 0 ? -s.h : s.h; } } }
      else if (s.k === 'cyl') { const r = hypot(X, Z), f = r > s.r ? s.r / r : 1; qx = X * f; qz = Z * f; qy = max(-s.h, min(s.h, Y)); if (f === 1 && qy === Y) { const a = s.r - r, b = s.h - abs(Y); if (a <= b) { deep = a; const g = r > 1e-6 ? s.r / r : 0; qx = g ? X * g : s.r; qz = Z * g; } else { deep = b; qy = Y < 0 ? -s.h : s.h; } } }
      else { const r = hypot(X, Y, Z) || 1e-6; if (r <= s.r) deep = s.r - r; qx = X * s.r / r; qy = Y * s.r / r; qz = Z * s.r / r; }
      const w = toWorld(o, qx + s.x, qy + s.y, qz + s.z, out3); if (!deep) { near(w[0], w[1], w[2], x, y, z, R, C.kind(m.mat), m); continue; }
      const dx = w[0] - x, dy = w[1] - y, dz = w[2] - z, d = hypot(dx, dy, dz) || 1e-6; if (deep + R > hit.d) { hit.d = deep + R; hit.nx = dx / d; hit.ny = dy / d; hit.nz = dz / d; hit.mat = C.kind(m.mat); hit.m = m; hit.qx = w[0]; hit.qy = w[1]; hit.qz = w[2]; } // its middle is inside: out by the shortest way
    }
  }
}
export const inZone = (z, x, y, zz) => { if (y < z.y - .5 || y > z.y + .9) return false; const dx = x - z.x, dz = zz - z.z; if (z.r) return dx * dx + dz * dz < z.r * z.r; const c = cos(z.a || 0), s = sin(z.a || 0); return abs(c * dx - s * dz) < z.w && abs(s * dx + c * dz) < z.d; };

/* ---------- one ball, one small part of a tick ---------- */
const sv = [0, 0, 0], p0 = {}, p1 = {};
// Under a foot, or between a jeepney and a wall: it shoots out sideways and is let through until it is free.
function squeeze(C, b, m, t, i, say) { const o = pose(m, t, p0), dx = b.x - o.x, dz = b.z - o.z, l = hypot(dx, dz), c = l > .05 ? dx / l : 1, s = l > .05 ? dz / l : 0, v = max(4.5, hypot(b.vx, b.vz) * .6); b.vx = c * v; b.vz = s * v; b.vy = max(0, b.vy); b.sq = 24; b.slow = 0; say('squash', i, b.x, b.y, b.z); }
function drive(C, b, o, t, poses, w, i, say) {
  const g = o.g, ghost = b.pw === GHOST || b.sq > 0; let pressed = 0, ux = b.vx, uy = b.vy, uz = b.vz, floorMat = null, fx = 0, fy = 0, fz = 0, sx = 0, sy = 0, sz = 0;
  b.vy -= g * DT; b.x += b.vx * DT; b.y += b.vy * DT; b.z += b.vz * DT;
  for (let n = 0; n < 6; n++) {
    hit.d = 1e-7; triangles(C, b.x, b.y, b.z); if (!ghost && C.movers.length) movers(C, poses, b.x, b.y, b.z); if (hit.d <= 1e-7) break;
    let { nx, ny, nz } = hit; const { m, mat } = hit;
    if (m && ny < -.02) { const l = hypot(nx, nz); if (l < .55) { squeeze(C, b, m, t, i, say); break; } nx /= l; nz /= l; ny = 0; hit.d /= l; } if (m) pressed = max(pressed, n && hit.d); /* moving things push along the ground, never into it */ b.x += nx * hit.d; b.y += ny * hit.d; b.z += nz * hit.d; sv[0] = sv[1] = sv[2] = 0;
    if (m) { // how fast that spot of it moves
      const l = toLocal(pose(m, t, p0), hit.qx, hit.qy, hit.qz, in3), a = l[0], c = l[1], d = l[2]; toWorld(pose(m, t + .004, p1), a, c, d, out3); sv[0] = (out3[0] - hit.qx) / .004; sv[1] = (out3[1] - hit.qy) / .004; sv[2] = (out3[2] - hit.qz) / .004;
    }
    const rx = b.vx - sv[0], ry = b.vy - sv[1], rz = b.vz - sv[2], vn = rx * nx + ry * ny + rz * nz;
    if (vn < 0) {
      const ax = ux - sv[0], ay = uy - sv[1], az = uz - sv[2], un = ax * nx + ay * ny + az * nz, sp = hypot(ax, ay, az);
      if (!mat.kick && -un < .24 * sp) { // along a slope or a bend: it follows the surface and keeps its speed
        const tx = rx - vn * nx, ty = ry - vn * ny, tz = rz - vn * nz, s2 = tx * tx + ty * ty + tz * tz, f = un < 0 && s2 > .04 ? sqrt((s2 + un * un) / s2) : 1; b.vx = tx * f + sv[0]; b.vy = ty * f + sv[1]; b.vz = tz * f + sv[2];
      } else {
        const wall = abs(ny) < .5, e = min(.96, mat.e * o.bounce), back = mat.kick ? max(mat.kick, -vn * mat.e) : -vn < (wall ? .12 : .75) ? 0 : -vn * e, k = back - vn; b.vx += nx * k; b.vy += ny * k; b.vz += nz * k; if (-vn > .8 || mat.kick) say('knock', i, -vn, mat.kick ? 2 : wall ? 1 : 0, hit.qx, hit.qy, hit.qz, m?.look || mat.k);
      }
      ux = b.vx; uy = b.vy; uz = b.vz;
    }
    if (ny > .35) { floorMat = mat; fx = nx; fy = ny; fz = nz; sx = sv[0]; sy = sv[1]; sz = sv[2]; }
  }
  if (pressed > .05) for (const m of C.movers) { hit.d = .06; movers(C, poses, b.x, b.y, b.z); if (hit.m && hit.d > .06) squeeze(C, b, hit.m, t, i, say); break; } // caught between something that moves and a wall
  // the ground slows it down, and a patch of sand, ice or a boost arrow does its own thing
  let slowdown = floorMat; for (const z of C.zones) if (inZone(z, b.x, b.y - R, b.z)) {
    if (z.k === 'wind') { b.vx += z.vx * DT; b.vy += (z.vy || 0) * DT; b.vz += z.vz * DT; } else if (floorMat && z.k === 'boost') { const v = b.vx * z.vx + b.vz * z.vz; if (v < z.v * o.push) { b.vx += z.vx * 34 * DT; b.vz += z.vz * 34 * DT; if (v < z.v * .5 && b.k <= 0) { say('boost', i, b.x, b.y, b.z); b.k = .4; } } slowdown = MAT.metal; } else if (floorMat) slowdown = MAT[z.k] || slowdown;
  }
  if (slowdown) { const rx = b.vx - sx, ry = b.vy - sy, rz = b.vz - sz, sp = hypot(rx, ry, rz); if (sp > 0) { const f = min(1, (slowdown.mu + slowdown.drag * sp) * DT / sp); b.vx -= rx * f; b.vy -= ry * f; b.vz -= rz * f; } b.touch = hypot(b.vx - sx, b.vy - sy, b.vz - sz); b.flat = fy; b.on = sx || sy || sz ? 1 : 0; } else { b.touch = 9; const sp = hypot(b.vx, b.vy, b.vz); if (sp > MOST) { b.vx *= MOST / sp; b.vy *= MOST / sp; b.vz *= MOST / sp; } }
  if (b.pw === PULL && C.cup) { const dx = C.cup.x - b.x, dz = C.cup.z - b.z, d = hypot(dx, dz); if (d < 2.6 && d > .02 && abs(b.y - C.cup.y) < 1) { b.vx += dx / d * 7 * DT; b.vz += dz / d * 7 * DT; } }
}

/* ---------- two balls that touch ---------- */
function bump(a, b, i, j, o, w, say) {
  const dx = b.x - a.x, dy = b.y - a.y, dz = b.z - a.z, d2 = dx * dx + dy * dy + dz * dz; if (d2 >= 4 * R * R) return false; if (a.gh || b.gh || a.pw === GHOST || b.pw === GHOST) return true; const d = sqrt(d2) || 1e-6, nx = d2 ? dx / d : 1, ny = dy / d, nz = dz / d, deep = 2 * R - d, ma = a.pw === IRON ? 9 : 1, mb = b.pw === IRON ? 9 : 1, A = mb / (ma + mb), B = ma / (ma + mb);
  a.x -= nx * deep * A; a.y -= ny * deep * A; a.z -= nz * deep * A; b.x += nx * deep * B; b.y += ny * deep * B; b.z += nz * deep * B; const v = (b.vx - a.vx) * nx + (b.vy - a.vy) * ny + (b.vz - a.vz) * nz; if (v >= 0) return true;
  const k = -(1 + (o.hit === 'soft' ? .1 : .9)) * v * (o.hit === 'soft' ? .55 : 1); a.vx -= nx * k * A; a.vy -= ny * k * A; a.vz -= nz * k * A; b.vx += nx * k * B; b.vy += ny * k * B; b.vz += nz * k * B;
  for (const [c, from] of [[a, j], [b, i]]) { if (c.st === REST) { c.st = ROLL; c.own = 0; c.slow = 0; c.t0 = w.t; c.pw = c.pw === IRON ? IRON : 0; } c.by = from + 1; c.slow = 0; } if (-v > .25) say('bump', i, j, -v, (a.x + b.x) / 2, (a.y + b.y) / 2, (a.z + b.z) / 2); return true;
}

export const speedOf = p => FAST * (.035 + .965 * max(0, min(1, p)) ** 1.8); // how fast a ball leaves, for a pull from 0 to 1. Small pulls can be measured out finely
// Hits a ball that lies still: angle in the ground, 0 is away from you (towards -z) and it grows to the right. Gives back whether it could.
export function shoot(w, i, angle, power, use, say = () => {}) {
  const b = w.b[i]; if (!b || b.st !== REST) return false; const v = speedOf(power); b.px = b.x; b.py = b.y; b.pz = b.z; b.pn = b.n; b.sx = b.x; b.sy = b.y; b.sz = b.z; if (!b.n) b.gh = 1; b.n++; b.st = ROLL; b.own = 1; b.by = 0; b.slow = 0; b.k = 0; b.t0 = w.t; b.pw = 0;
  if (use && b.it && b.it !== BACK) { b.pw = b.it; b.it = 0; } b.vx += sin(angle) * v; b.vz += -cos(angle) * v; if (b.pw === HOP) { b.vy = sqrt(2 * 11 * 1.15); say('hop', i); } say('shot', i, power, b.x, b.y, b.z); return true;
}
export function takeBack(w, i, say = () => {}) { const b = w.b[i]; if (!b || b.st !== REST || b.it !== BACK || b.pn >= b.n) return false; b.it = 0; b.x = b.sx = b.px; b.y = b.sy = b.py; b.z = b.sz = b.pz; b.n = b.pn; b.gh = 1; say('back', i); return true; }

const chance = (seed, a, b) => { let h = Math.imul(seed ^ a * 374761393, 668265263) ^ b * 1274126177; h = Math.imul(h ^ h >>> 13, 1274126177); return ((h ^ h >>> 16) >>> 0) / 4294967296; };
const poses = [];
/* One tick for everybody. C: the hole from golf-kit.js. o: { g, bounce, hit: 'on' | 'soft' | 'off', cost: strokes for going out, items }. shots: [{ t, i, a, p, use }], the ones whose t is now are played.
 * say(kind, ball, ...) is told what happens: shot, hop, back, knock, bump, boost, pipe, pop, in, out, home, gift. */
export function step(C, w, o, shots = [], say = () => {}) {
  for (const s of shots) if (s.t === w.t) { if (s.back) takeBack(w, s.i, say); else shoot(w, s.i, s.a, s.p, s.use, say); }
  for (let q = 0; q < SUB; q++) {
    const t = (w.t + q / SUB) * TICK; for (let i = 0; i < C.movers.length; i++) poses[i] = pose(C.movers[i], t, poses[i] || {});
    for (let i = 0; i < w.b.length; i++) { const b = w.b[i]; if (b.st === ROLL) drive(C, b, o, t, poses, w, i, say); else if (b.st === REST && C.movers.length && !b.sq) { hit.d = 1e-4; movers(C, poses, b.x, b.y, b.z); if (hit.d > 1e-4) { b.st = ROLL; b.own = 0; b.by = 0; b.slow = 0; b.t0 = w.t; } } }
    if (o.hit !== 'off') for (let i = 0; i < w.b.length; i++) for (let j = i + 1; j < w.b.length; j++) { const a = w.b[i], b = w.b[j]; if (a.st > ROLL || b.st > ROLL || a.st + b.st === 0 && !(a.gh || b.gh)) continue; bump(a, b, i, j, o, w, say); }
  }
  for (let i = 0; i < w.b.length; i++) {
    const b = w.b[i]; if (b.k > 0) b.k = max(0, b.k - TICK); if (b.sq > 0) b.sq--;
    if (b.gh && !w.b.some((c, j) => j !== i && c.st <= ROLL && hypot(c.x - b.x, c.y - b.y, c.z - b.z) < 2 * R + .02)) b.gh = 0;
    if (b.st === ROLL) {
      const cup = C.cup, flatD = cup ? hypot(b.x - cup.x, b.z - cup.z) : 9;
      if (cup && flatD < cup.r && b.y < cup.y - .1 && b.y > cup.y - 1.2) { b.st = IN; b.n = max(1, b.n); /* knocked in before your first shot: that counts as one */ b.vx = b.vy = b.vz = 0; b.x = cup.x; b.z = cup.z; b.y = cup.y - cup.deep + R; b.pw = 0; say('in', i, b.n, cup.x, cup.y, cup.z); }
      else if (b.y < C.low) { b.st = OUT; b.k = 1.1; b.q = 0; say('out', i, b.x, C.low, b.z, b.own); }
      else {
        for (let k = 0; k < C.pipes.length; k++) { const p = C.pipes[k]; if (hypot(b.x - p.a[0], b.y - p.a[1], b.z - p.a[2]) < p.r) { b.st = PIPE; b.q = k; b.k = p.time; say('pipe', i, k); break; } }
        if (b.st === ROLL) { b.slow = b.touch < .085 && b.flat > .8 && !b.on ? b.slow + 1 : 0; if (b.slow >= 9) { b.st = REST; b.pw = 0; b.by = 0; b.slow = 0; b.vx = b.vy = b.vz = 0; b.sx = b.x; b.sy = b.y; b.sz = b.z; say('rest', i); } else if (w.t - b.t0 > 60 * 24) { b.st = OUT; b.k = .4; b.q = 1; say('stuck', i); } }
      }
      if (o.items && b.st === ROLL && !b.it) for (let k = 0; k < C.gifts.length; k++) { const g = C.gifts[k]; if (w.t >= w.g[k] && hypot(b.x - g[0], b.y - g[1] - .25, b.z - g[2]) < .62) { b.it = 1 + floor(chance(w.seed, k * 31 + i, w.t) * 5); w.g[k] = w.t + 60 * 9; say('gift', i, k, b.it); break; } }
    } else if (b.st === OUT && b.k <= 0) { const free = !b.own || b.q; if (!b.own && !b.by) { b.sx = b.px; b.sy = b.py; b.sz = b.pz; } /* a jeepney pushed it off: back one spot further, or it would be pushed again */ b.x = b.sx; b.y = b.sy; b.z = b.sz; b.vx = b.vy = b.vz = 0; b.st = REST; b.pw = 0; b.gh = 1; if (!free) b.n += o.cost; else if (b.q) b.n = b.pn; say('home', i, free ? 0 : o.cost, b.by, b.q); b.by = 0; b.q = 0; }
    else if (b.st === PIPE && b.k <= 0) { const p = C.pipes[b.q]; b.x = p.b[0]; b.y = p.b[1]; b.z = p.b[2]; b.vx = p.v[0]; b.vy = p.v[1]; b.vz = p.v[2]; b.st = ROLL; b.gh = 1; b.slow = 0; b.q = 0; say('pop', i, b.x, b.y, b.z); }
    for (const k of FIELDS) b[k] = fround(b[k]);
  }
  w.t++; return w;
}
export const quiet = w => w.b.every(b => b.st !== ROLL && b.st !== OUT && b.st !== PIPE);

/* ---------- how far it still is to the hole, along the way the hole is meant to be played ---------- */
export function toGo(C, x, y, z) {
  const W = C.way; let best = 1e9; for (let i = 0; i < W.length - 1; i++) { const a = W[i], b = W[i + 1], dx = b[0] - a[0], dy = b[1] - a[1], dz = b[2] - a[2], l2 = dx * dx + dy * dy + dz * dz, f = max(0, min(1, ((x - a[0]) * dx + (y - a[1]) * dy + (z - a[2]) * dz) / l2)), off = hypot(x - a[0] - dx * f, (y - a[1] - dy * f) * 2.5, z - a[2] - dz * f), d = C.left[i] - sqrt(l2) * f + off * 1.15; if (d < best) best = d; } return best;
}
// Which way to look from here: at the next bend of that way.
export function ahead(C, x, y, z) {
  const W = C.way; let best = 1e9, at = 0, f0 = 0; for (let i = 0; i < W.length - 1; i++) { const a = W[i], b = W[i + 1], dx = b[0] - a[0], dy = b[1] - a[1], dz = b[2] - a[2], l2 = dx * dx + dy * dy + dz * dz, f = max(0, min(1, ((x - a[0]) * dx + (y - a[1]) * dy + (z - a[2]) * dz) / l2)), off = hypot(x - a[0] - dx * f, (y - a[1] - dy * f) * 2.5, z - a[2] - dz * f) - i * .01; if (off < best) { best = off; at = i; f0 = f; } }
  let k = at + 1; while (k < W.length - 1 && hypot(W[k][0] - x, W[k][2] - z) < 1.6) k++; return Math.atan2(W[k][0] - x, -(W[k][2] - z));
}
export const optionsOf = o => ({ g: GRAVITY[o.gravity] || GRAVITY.normal, bounce: BOUNCE[o.bounce] || 1, hit: ['on', 'soft', 'off'].includes(o.hit) ? o.hit : 'on', cost: o.water === false ? 0 : 1, items: !!o.items, push: min(1.35, max(.8, sqrt((GRAVITY[o.gravity] || GRAVITY.normal) / GRAVITY.normal))) }); // push: boost arrows are stronger when everything is heavier
export const DEAD = 16; // pixels
// How hard a pull is: nothing inside a small circle, so that you can still change your mind, and everything at a third of the screen.
export const pullOf = (dx, dy, w, h) => { const d = hypot(dx, dy), L = max(96, min(190, min(w, h) * .33)); return { p: d < DEAD ? 0 : min(1, (d - DEAD) / (L - DEAD)), a: Math.atan2(-dx, dy) }; };
