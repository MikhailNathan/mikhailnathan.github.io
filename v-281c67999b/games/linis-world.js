// Clean Baguio on your own screen: what the server sends, played back smoothly, and your own hands worked out here at once so that nothing lags.
// The dirt is kept twice: S is what the server said last, W.F is what you see. A cell you just touched keeps your own answer for a moment, then the server's counts.
import { OBJECTS, TRASH, FINDS, SORTS, LEAF_TOOLS, WASH_TOOLS, NET_TOOLS, KINDS, WATER, AREAS, AREAMAP, A_ID, START, CW, CH, stride, wetAt, runOf, holdOf, reachOf, hash } from '../shared/linis.js';
import { GRIME, SKIN, LITTER_AT, openArea, chunkOf, fieldOn, sweep, scoop, packUp, wash, skim, unpack, nearStation, beltMap, tile } from '../shared/linis-sim.js';
const { min, max, hypot, atan2, sin, cos, abs, PI, exp } = Math, DELAY = .14, KEEP = 700, td = new TextDecoder();
export const turn = (a, b, k) => a + atan2(sin(b - a), cos(b - a)) * k;

export function decode(buf) {
  const u = buf instanceof Uint8Array ? buf : new Uint8Array(buf), n = u[0] | u[1] << 8, f = JSON.parse(td.decode(u.subarray(2, 2 + n))); f.blocks = []; let at = 2 + n; while (at < u.length) { const b = unpack(u, at); f.blocks.push(b); at = b.at; } return f;
}

export function createWorld(say) {
  const S = {}, B = {}, mine = new Map(), changed = new Set(), me = { x: START.x, z: START.z, a: 0, v: 0, ready: false }, team = [], crew = []; let snaps = [], head = 0, view = null, idx = -1, sent = 0, first = true, seen = 0, trail = [], fx = [], map = new Map(), beltKey = '', busy = 0, busyAt = 0;
  const now = () => performance.now(), touch = id => { changed.add(id); if (acting) mine.set(id, now()); }; let acting = false;
  const F = fieldOn(B, touch), W = { me, team, crew, F, B, changed, t: 0, last: null, view: null, up: {}, stick: { x: 0, z: 0 }, use: false, tool: 0, aim: { x: 0, z: 0 }, hold: () => false, wet: false, sack: 0, full: 0, belts: map, busy: 0 };
  // Parts that are still closed: the server says nothing about them, so their dirt is worked out here, only to be seen over the fence.
  let shut = null, shutKey = ''; const veil = (id, q) => { q = q.slice(); if (id < SKIN && shut) { const l = shut.cells[id % GRIME]; if (l) for (const n of l) q[n] = shut.b[id][n]; } else if (id === LITTER_AT && shut) TRASH.forEach((t, i) => { if (!view.open.includes(t[3])) q[i] = shut.b[id][i]; }); return q; };
  function closed() {
    const k = view.open.join(); if (k === shutKey) return; shutKey = k; const list = AREAS.map((_, i) => i).filter(i => !view.open.includes(i)), b = {}, cells = {}, A = AREAMAP(); for (const a of list) openArea(b, a, {}); for (let j = 0; j < CH; j++) for (let i = 0; i < CW; i++) if (list.includes(A[j * CW + i])) (cells[chunkOf(i, j)] ??= []).push((j & 15) * 16 + (i & 15)); shut = { b, cells };
    for (const id in b) if (!S[id] && (+id >= SKIN || cells[+id % GRIME])) { B[id] = b[id].slice(); changed.add(+id); }
  }
  W.setView = (v, id) => { view = W.view = v; W.up = v.up; closed(); W.mine = idx = v.order.indexOf(id); if (team.length !== v.order.length) { team.length = 0; snaps = snaps.slice(-1); } const k = JSON.stringify(v.belts.map(l => l.id)); if (k !== beltKey) { beltKey = k; map = W.belts = beltMap(v.belts); } };
  W.frame = buf => {
    const f = decode(buf); if (W.last && f.f <= W.last.f) return; f.at = now(); snaps.push(f); if (snaps.length > 10) snaps.shift(); W.last = f; seen = f.f; for (const e of f.fx) fx.push({ e, t: f.t, at: f.at });
    for (const { id, q: got } of f.blocks) { const q = S[id] = veil(id, got); if (mine.has(id) && f.at - mine.get(id) < KEEP) { mine.set(id, max(mine.get(id), f.at - KEEP + 350)); if (!B[id]) B[id] = q.slice(); } else { B[id] = q.slice(); mine.delete(id); changed.add(id); } }
    if (snaps.length === 1 || abs(f.t - head) > 1.5) head = f.t - DELAY; const p = f.p[idx]; if (!me.ready && p) { me.x = p[0]; me.z = p[1]; me.a = p[2]; me.ready = true; }
    W.bag = f.b || []; W.sack = W.bag.reduce((n, v) => n + v, 0); W.full = f.m || holdOf(W.up); W.cash = f.c;
  };
  // Moves everything on by dt seconds. Returns what happened since the last time.
  W.step = dt => {
    const f = W.last; if (!f) return []; const T = now(), target = f.t - DELAY; head = min(f.t, head + dt * max(0, min(2, 1 + (target - head) * 2.2))); W.t = head;
    for (const [id, at] of mine) if (T - at > KEEP) { mine.delete(id); if (S[id]) { B[id] = S[id].slice(); changed.add(id); } } // your own guess has had its time
    let a = snaps[0], b = f; for (let i = snaps.length - 1; i >= 0; i--) if (snaps[i].t <= head) { a = snaps[i]; b = snaps[min(snaps.length - 1, i + 1)]; break; } const k = b.t > a.t ? max(0, min(1, (head - a.t) / (b.t - a.t))) : 1, far = (p, q) => hypot(p[0] - q[0], p[1] - q[1]) > 3;
    b.p.forEach((q, i) => { const p = a.p[i] && !far(a.p[i], q) ? a.p[i] : q, o = team[i] ||= { x: q[0], z: q[1], a: q[2] }; o.x = p[0] + (q[0] - p[0]) * k; o.z = p[1] + (q[1] - p[1]) * k; o.a = turn(o.a, q[2], min(1, dt * 12)); o.on = !!(q[3] & 1); o.tool = q[3] >> 1; o.aim = q[6] !== undefined ? { x: q[4], z: q[5], o: q[6], u: q[7], v: q[8] } : { x: q[4], z: q[5] }; o.wet = wetAt(o.x, o.z); });
    crew.length = b.h.length; b.h.forEach((q, i) => { const p = a.h[i] && Math.abs(a.h[i][1] - q[1]) < 3 ? a.h[i] : q, o = crew[i] ||= { a: q[3] }; o.k = q[0]; o.x = p[1] + (q[1] - p[1]) * k; o.z = p[2] + (q[2] - p[2]) * k; o.a = turn(o.a, q[3], min(1, dt * 8)); o.on = q[4]; o.load = q[5]; });
    if (idx >= 0 && me.ready && view && !view.winner) own(dt, f); const hits = fx.filter(e => e.t <= head + .03 || T - e.at > 350); if (hits.length) fx = fx.filter(e => !hits.includes(e)); return hits.map(h => h.e);
  };
  function own(dt, f) {
    const q = f.p[idx], o = team[idx], T = now(); let { x, z } = W.stick, l = hypot(x, z), still = W.hold(); if (l > 1) { x /= l; z /= l; l = 1; } const ride = W.up.leaf === 3 && W.tool === 0 && !W.wet, v = runOf(W.up, ride) * (W.use && !ride ? .9 : 1), x0 = me.x, z0 = me.z;
    if (!still && l > .1) for (let left = dt; left > 1e-6;) { const d = min(left, 1 / 60); left -= d; stride(view.open, me, me.x + x * v * d, me.z + z * v * d); }
    const way = dt ? hypot(me.x - x0, me.z - z0) / dt : 0; me.v = way; W.wet = me.wet = wetAt(me.x, me.z);
    if (!still) { if (W.use && W.tool !== 0) me.a = turn(me.a, atan2(W.aim.z - me.z, W.aim.x - me.x), min(1, dt * 14)); else if (l > .1) me.a = turn(me.a, atan2(z, x), min(1, dt * 12)); else if (W.use && W.point) me.a = turn(me.a, atan2(W.aim.z - me.z, W.aim.x - me.x), min(1, dt * 10)); }
    // the server only disagrees when it did not believe a step
    trail.push([T, me.x, me.z]); while (trail.length && T - trail[0][0] > 1300) trail.shift(); let off = 1e9; for (const [, a, b] of trail) off = min(off, hypot(a - q[0], b - q[1])); if (off > 6) { me.x = q[0]; me.z = q[1]; trail = []; } else if (off > 1) { me.x += (q[0] - me.x) * min(1, dt * 6); me.z += (q[1] - me.z) * min(1, dt * 6); }
    const on = W.use && !still, room = () => max(0, W.full - W.sack), p = me; acting = true; let did = 0;
    const env = { list: view.open, take: (k, n) => { const m = min(n, Math.floor(room())); W.sack += m; return m; }, belt: (a, b) => map.has(tile(a, b)), station: (a, b) => nearStation(a, b, .5), muck: () => {} };
    // twenty times a second, like the server, so a fast screen does not sweep faster
    busyAt += dt; while (busyAt >= .05) { busyAt -= .05; if (busyAt > .3) busyAt = 0; if (on && W.tool === 0 && !W.wet) { did += sweep(F, p, LEAF_TOOLS[W.up.leaf || 0], env); if ((W.up.leaf || 0) < 3) packUp(F, p, env, .05); } else if (on && W.tool === 1 && W.up.wash) did += wash(F, p, WASH_TOOLS[W.up.wash], W.aim, .05, view.open).off; else if (on && W.tool === 2 && view.open.includes(A_ID.lake) && room() >= 1) did += skim(F, p, NET_TOOLS[W.up.net || 0], W.aim, env, .05); if (!on && !W.wet && T - (W.offAt || 0) < 6000) did += scoop(F, p, env, .05) ? .01 : 0; } acting = false; if (on) W.offAt = T;
    busy += ((did > 0 ? 1 : 0) - busy) * min(1, dt * 8); W.busy = busy;
    if (T - sent > 95) { sent = T; const m = { t: 'in', x: +me.x.toFixed(3), z: +me.z.toFixed(3), a: +me.a.toFixed(3), on: on ? 1 : 0, w: W.tool, k: seen }; if (first) { m.full = 1; first = false; } if (W.aim.o !== undefined) Object.assign(m, { o: W.aim.o, u: +W.aim.u.toFixed(3), v: +W.aim.v.toFixed(3) }); else Object.assign(m, { ax: +W.aim.x.toFixed(2), az: +W.aim.z.toFixed(2) }); say(m); }
    if (o) Object.assign(o, { x: me.x, z: me.z, a: me.a, on, tool: W.tool, aim: W.aim, wet: W.wet });
  }
  W.again = () => { first = true; };

  /* ---------- questions the screen asks ---------- */
  W.dirtOf = i => { const q = B[SKIN + i]; if (!q) return 0; let n = 0; for (const v of q) n += v; return n; };
  W.lit = i => !!B[LITTER_AT]?.[i];
  // Where the water should go when you do not point yourself: the nearest dirty thing in front of you, else the dirtiest bit of ground.
  W.auto = () => {
    const c = cos(me.a), s = sin(me.a), T = W.tool === 1 ? WASH_TOOLS[W.up.wash || 1] : NET_TOOLS[W.up.net || 0], reach = T.reach; if (W.tool === 1) {
      let best = null, top = 1e9; for (const o of OBJECTS) { const dx = o.x - me.x, dz = o.z - me.z, d = hypot(dx, dz) - o.r; if (d > reach || !view.open.includes(o.area)) continue; const f = (dx * c + dz * s) / (hypot(dx, dz) || 1); if (f < .1) continue; const n = W.dirtOf(o.i); if (n < 1) continue; const k = d + (1 - f) * 3; if (k < top) { top = k; best = o; } }
      if (best) { const q = B[SKIN + best.i], [A] = best.skin; let cell = 0, m = -1; const lx = me.x - best.x, lz = me.z - best.z, ct = cos(best.turn), st = sin(best.turn), side = (atan2(lx * st + lz * ct, lx * ct - lz * st) / (2 * PI) + .5) * A; q.forEach((v, i) => { if (!v) return; const da = abs(((i % A) + .5 - side + A * 1.5) % A - A / 2), k = v / 9 - da * .9 - (i === W.cell ? -.4 : 0); if (m === -1 || k > m) { m = k; cell = i; } }); W.cell = cell; return { x: best.x, z: best.z, o: best.i, u: ((cell % A) + .5) / A, v: (Math.floor(cell / A) + .5) / best.skin[1] }; }
    }
    let bx = me.x + c * min(reach, 1.7), bz = me.z + s * min(reach, 1.7), top = 0; for (let r = .8; r <= reach; r += .6) for (let q = -4; q <= 4; q++) { const a = me.a + q * .2, x = me.x + cos(a) * r, z = me.z + sin(a) * r, i = Math.floor((x + 106) * 2), j = Math.floor((z + 40) * 2), water = KINDS()[j * CW + i] === WATER; if (water !== (W.tool === 2)) continue; const n = (F.grime(i, j) + (W.tool === 2 ? F.leaf(i, j) * 1.4 : 0)) * (1 - abs(q) * .1) - r * .3; if (n > top) { top = n; bx = x; bz = z; } } return { x: bx, z: bz };
  };
  W.reach = () => reachOf(W.up); return W;
}
