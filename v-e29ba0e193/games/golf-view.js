// Where the camera of Golf-golfan stands. Only numbers in here, so the tests can try it without a picture. Places are those of the hole: x to the right, y up, z towards you.
const { sin, cos, tan, min, max, hypot, exp, atan2, PI } = Math, RAD = PI / 180;
export const fovOf = (W, H) => (W < H * .8 ? 60 : 48), NEAR = 2.4, FAR = 13;
const smooth = f => (f = max(0, min(1, f)), f * f * (3 - 2 * f)), turnTo = (a, b, f) => a + atan2(sin(b - a), cos(b - a)) * f;
// Is this spot inside something: a house, or the wall under a raised piece of the course?
export function within(P, x, y, z) {
  for (const b of P.blocks) if (hypot(b[0] - x, b[1] - z) < b[2]) return true; if (y < P.ground(x, z) + .45) return true;
  for (const [pts, at] of P.legs) { if (typeof at !== 'function') continue; let odd = false; for (let i = 0, j = pts.length - 1; i < pts.length; j = i++) { const a = pts[i], b = pts[j]; if (a[1] > z !== b[1] > z && x < (b[0] - a[0]) * (z - a[1]) / (b[1] - a[1]) + a[0]) odd = !odd; } if (odd && at(x, z) > y - .35) return true; } return false;
}
// Does a rail or a block stand between the ball and the camera? tri: the triangles of the hole, part: 1 for rails, 4 for blocks. Only what is close to the ball can hide it.
export function hider(tri, part) {
  let near = [], cx = 1e9, cz = 1e9; const list = []; for (let i = 0; i < part.length; i++) if (part[i] === 1 || part[i] === 4) list.push(i * 9);
  return (a, b) => {
    if (hypot(a[0] - cx, a[2] - cz) > .3) { cx = a[0]; cz = a[2]; near = list.filter(i => min(tri[i], tri[i + 3], tri[i + 6]) < cx + 2.6 && max(tri[i], tri[i + 3], tri[i + 6]) > cx - 2.6 && min(tri[i + 2], tri[i + 5], tri[i + 8]) < cz + 2.6 && max(tri[i + 2], tri[i + 5], tri[i + 8]) > cz - 2.6); }
    const dx = b[0] - a[0], dy = b[1] - a[1], dz = b[2] - a[2];
    for (const i of near) {
      const ux = tri[i + 3] - tri[i], uy = tri[i + 4] - tri[i + 1], uz = tri[i + 5] - tri[i + 2], vx = tri[i + 6] - tri[i], vy = tri[i + 7] - tri[i + 1], vz = tri[i + 8] - tri[i + 2], px = dy * vz - dz * vy, py = dz * vx - dx * vz, pz = dx * vy - dy * vx, det = ux * px + uy * py + uz * pz; if (det > -1e-9 && det < 1e-9) continue;
      const sx = a[0] - tri[i], sy = a[1] - tri[i + 1], sz = a[2] - tri[i + 2], u = (sx * px + sy * py + sz * pz) / det; if (u < 0 || u > 1) continue; const qx = sy * uz - sz * uy, qy = sz * ux - sx * uz, qz = sx * uy - sy * ux, w = (dx * qx + dy * qy + dz * qz) / det; if (w < 0 || u + w > 1) continue; const t = (vx * qx + vy * qy + vz * qz) / det; if (t > .001 && t < 1) return true;
    }
    return false;
  };
}
/* createEye() gives step(view, place, W, H, safe, dt) -> { p, to, ox, oy }: where the camera is, what it looks at, and by how many pixels the middle of the picture moves, so that the ball is in the middle of the free space.
 * view: { mode: 'ball' behind a ball, 'whole' the whole hole from above, 'fly' along the hole from the flag back to the start; yaw, pitch, dist; at: [x, y, z]; f: how far a flight is, 0 to 1 } */
export function createEye(calm = false) {
  let now = null, mode = '', from = null, k = 1, reach = 0, up = 0; const at = [0, 0, 0]; let seen = false;
  const orbit = (a, yaw, pitch, d) => { const c = cos(pitch) * d; return [a[0] - sin(yaw) * c, a[1] + sin(pitch) * d, a[2] + cos(yaw) * c]; };
  function behind(v, P, dt, snap) {
    const e = snap ? 1 : 1 - exp(-dt * (hypot(v.at[0] - at[0], v.at[1] - at[1], v.at[2] - at[2]) > 6 ? 5 : 14)); for (let i = 0; i < 3; i++) at[i] += (v.at[i] - at[i]) * e; const a = [at[0], at[1] + .22, at[2]]; let best = -9, long = 0, rise = 0; const ball = [at[0], at[1] - .08, at[2]];
    if (v.free) { /* the player holds the camera: only come closer when a house is in the way */ up = 0; long = v.dist; for (let d = .8; d < v.dist; d += .1) if (within(P, ...orbit(a, v.yaw, v.pitch, d))) { long = d; break; } } else for (const r of [0, .16, .34, .55, .8, .95]) { const pitch = min(1.35, v.pitch + r); let d = .8; for (; d < v.dist; d += .4) { const p = orbit(a, v.yaw, pitch, d); if (within(P, ...p)) break; } d = min(v.dist, d); const clear = !P.hides?.(ball, orbit(a, v.yaw, pitch, d)), worth = clear ? d : d - 4; if (worth > best + .3) { best = worth; long = d; rise = r; } if (clear && d >= min(v.dist, 3.2) * .95) break; }
    const s = snap ? 1 : 1 - exp(-dt * 5); reach += (max(1.3, long) - reach) * s; up += (rise - up) * s; v.up = up; return { p: orbit(a, v.yaw, min(1.35, v.pitch + up), reach), to: a };
  }
  function whole(v, P, W, H, safe) { // far enough away that all of it fits between the words
    const R = P.box, w = max(80, W - safe.l - safe.r), h = max(80, H - safe.t - safe.b), f = fovOf(W, H) * RAD / 2, pitch = 1.02, cx = (R.x0 + R.x1) / 2, cz = (R.z0 + R.z1) / 2, L = R.z1 - R.z0, B = R.x1 - R.x0, side = B > L * 1.15 && W > H || L > B * 1.15 && W > H * 1.1, yaw = side ? -PI / 2 * .999 : 0, across = (side ? L : B) / 2 + .8, along = (side ? B : L) / 2 + .8;
    const need = max(along * (sin(pitch) + .12) / (tan(f) * h / H) + along * cos(pitch), across / (tan(f) * w / H) + along * cos(pitch) * .8); return { p: orbit([cx, 0, cz], yaw + (v.spin || 0), pitch, need), to: [cx, 0, cz] };
  }
  // The way through the hole as one smooth bend with a place every few centimetres, worked out once for each hole.
  const glides = new WeakMap(), glide = way => { let g = glides.get(way); if (g) return g; g = []; for (let i = 1; i < way.length; i++) { const a = way[i - 1], b = way[i], n = max(1, Math.round(hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2]) / .15)); for (let k = i > 1 ? 1 : 0; k <= n; k++) g.push([0, 1, 2].map(c => a[c] + (b[c] - a[c]) * k / n)); } for (let q = 0; q < 3; q++) g = g.map((p, i) => { const w = min(9, i, g.length - 1 - i), s = [0, 0, 0]; for (let k = -w; k <= w; k++) for (let c = 0; c < 3; c++) s[c] += g[i + k][c]; return s.map(x => x / (2 * w + 1)); }); glides.set(way, g); return g; };
  let raise = 0;
  function flight(v, P, dt, tall) { const way = glide(P.way), n = way.length, len = [0]; for (let i = 1; i < n; i++) len.push(len[i - 1] + hypot(way[i][0] - way[i - 1][0], way[i][1] - way[i - 1][1], way[i][2] - way[i - 1][2])); const point = s => { s = max(0, min(len[n - 1], s)); let i = 1; while (i < n - 1 && len[i] < s) i++; const f = (s - len[i - 1]) / (len[i] - len[i - 1] || 1), a = way[i - 1], b = way[i]; return [0, 1, 2].map(c => a[c] + (b[c] - a[c]) * f); };
    const g = smooth(v.f), s = len[n - 1] * (1 - g), c = point(s + .8), b = point(s - 1.4), a = point(s - 4), yaw = atan2(point(s + 2.2)[0] - point(s - 2.6)[0], -(point(s + 2.2)[2] - point(s - 2.6)[2])); const first = !seen; up = turnTo(up, yaw, !seen ? 1 : 1 - exp(-dt * 2.2)); seen = true; const p = orbit(c, up, .62 + (tall ? .14 : .04), (6.6 - g * 1.2) * (tall ? 1.5 : 1)), over = max(0, P.ground(p[0], p[2]) + 1.5 - p[1]); raise = first ? over : raise + (over - raise) * (1 - exp(-dt * 3)); p[1] += raise; return { p, to: [(c[0] * 2 + b[0]) / 3, (c[1] * 2 + b[1]) / 3 + .2, (c[2] * 2 + b[2]) / 3], a }; }
  return function step(v, P, W, H, safe, dt) {
    if (v.mode !== mode) { from = now && !v.cut ? { p: [...now.p], to: [...now.to] } : null; k = from ? 0 : 1; mode = v.mode; if (mode === 'fly') seen = false; else if (mode === 'ball') { up = 0; reach = v.dist; for (let i = 0; i < 3; i++) at[i] = v.at[i]; } } const first = !now || v.cut;
    const to = mode === 'whole' ? whole(v, P, W, H, safe) : mode === 'fly' ? (calm ? whole(v, P, W, H, safe) : flight(v, P, dt, H > W)) : behind(v, P, dt, first); if (first || calm) k = 1; if (k < 1) { k = min(1, k + dt / .7); const e = smooth(k); for (const q of ['p', 'to']) to[q] = to[q].map((x, i) => from[q][i] + (x - from[q][i]) * e); }
    now = { p: to.p, to: to.to, ox: (safe.r - safe.l) / 2, oy: (safe.b - safe.t) / 2 }; if (mode === 'ball') now.oy += (H - safe.t - safe.b) * .06 * 0; return now;
  };
}
