/* Perya: what touches what. One place for all 24 minigames, used by the server, by your own screen (so you feel a hit at once), by the view of the hit areas and by the tests.
 * move() does one step of one person: walk, get out of each other's way, and see what hit them on the way. `see` is what that person had on their screen at that moment:
 *   see.p  everybody: { i, x, y, z, a, vx, vy, act, st, down, ret, out, done, n }   see.th  loose things: { id, k, x, y, z, a, s }
 * see.deep: how far into each other two people have to be before it counts, a centimetre or two, so rounding never decides.
 * It gives back what happened: [{ ev, why, by, heart, ... }]. strike() has already changed speed, balance and safety of p; hearts and points are the server's business. t and miss: when it was and by how much, for when several people go out at once.
 * Things that only depend on the clock are judged by the person's own clock, over the whole step, so nothing is skipped and nothing hits late. In doubt it is a miss. */
import { MINIS, MAN, BODY_R, HIT, DOWN, UP, STEP, BALL, CAR, JEEP, hotR, PATIN, TUMBA, WALIS, SAKO, PALO, drive, fence, ground, broom, arms, cowY, topAt, nutZ, callAt, water, roofR, stageR, poles, trackAt, TRACK, napping, plunge, sizeOf, TOSS, HUES, bottleX, potsAt } from './perya.js';
const { PI, sin, cos, min, max, hypot, atan2, abs, sign } = Math, wrap = a => atan2(sin(a), cos(a)), clamp = (x, a, b) => max(a, min(b, x)), mix = (a, b, k) => a + (b - a) * k;
/* ---------- shapes ---------- */
export function nearest(x, y, x1, y1, x2, y2) { const dx = x2 - x1, dy = y2 - y1, l = dx * dx + dy * dy, k = l ? clamp(((x - x1) * dx + (y - y1) * dy) / l, 0, 1) : 0, X = x1 + dx * k, Y = y1 + dy * k; return [X, Y, hypot(x - X, y - Y)]; } // the closest point of a line, and how far it is
export const STONE = .36, BREAD = .85, TOMATO = .5, COW = .36, GRAB = .7, PICK = .7, COIN = .6, SPLASH = 1.6, ARM = .7 * MAN, PALM = .46 * MAN, GUARD = { body: .3 * MAN, hand: .1 * MAN, reach: 1.12 * MAN };
// The parts of a guard that tag you: always the body, the arms along the line while they stand or shuffle, the arm that reaches out. Winding up and getting back they have only their body.
// How far somebody's hands are from you: their arms are straight ahead when they shove or dash. PALM is the hand and you together.
export const hands = (q, p) => nearest(p.x, p.y, q.x, q.y, q.x + cos(q.a) * ARM, q.y + sin(q.a) * ARM)[2], reached = (q, p, deep = 0) => hands(q, p) < PALM - deep || hypot(p.x - q.x, p.y - q.y) < BODY_R * 2 + .03 - deep;
export const guardParts = o => { const l = [[o.x, o.y, o.x, o.y, GUARD.body]]; if (o.s < 2) l.push([o.x - PATIN.arm, o.y, o.x + PATIN.arm, o.y, GUARD.hand]); else if (o.s === 3) l.push([o.x, o.y, o.x + cos(o.a) * GUARD.reach, o.y + sin(o.a) * GUARD.reach, GUARD.hand]); return l; };
const jeepEnds = p => [[p.x + cos(p.a) * JEEP.half, p.y + sin(p.a) * JEEP.half], [p.x - cos(p.a) * JEEP.half, p.y - sin(p.a) * JEEP.half]];
function touch(car, p, q, R) { // which way the other one is, and how deep they are in each other
  if (!car) { let dx = q.x - p.x, dy = q.y - p.y, d = hypot(dx, dy); if (d < .01) { dx = p.i < q.i ? .01 : -.01; dy = 0; d = .01; } return [dx / d, dy / d, R - d]; }
  const [a, b] = jeepEnds(p), [c, e] = jeepEnds(q); let best = null; for (const [pt, l, s] of [[a, [c, e], 1], [b, [c, e], 1], [c, [a, b], -1], [e, [a, b], -1]]) { const [X, Y, d] = nearest(...pt, ...l[0], ...l[1]); if (!best || d < best[2]) best = [(X - pt[0]) * s, (Y - pt[1]) * s, d]; } const d = max(.01, best[2]); return d < .02 ? [cos(p.a + PI / 2), sin(p.a + PI / 2), R] : [best[0] / d, best[1] / d, R - d];
}

// For the drawing: two jeeps, and which way and how far they stand in each other.
export const jammed = (p, q) => touch(true, p, q, JEEP.r * 2);

/* ---------- people against people ---------- */
function people(c, ev) {
  const { id, p, was, see, me, dt, t1: t, g } = c, M = MINIS[id].move, hard = id === 'banggaan', car = M.type === 'car', R = hard ? BALL * 2 : car ? JEEP.r * 2 : BODY_R * 2; if (p.z < -.5 || p.ret || id === 'palayok' && g.home && ['look', 'hop'].includes(potsAt(g, t))) return;
  const l = [...see.p.slice(me + 1), ...see.p.slice(0, me)].filter(q => q && !q.out && !q.done && !q.ret && abs(q.z - p.z) < 1.2 * MAN); p.i = me; // from the next one round to the one before: in a crowd nobody is always the last to be pushed
  const pushed = (q, nx, ny) => { // how much of it each of the two takes: whoever walks into somebody is held up, whoever is walked into gives way a little
    const mine = p.vx * nx + p.vy * ny, theirs = q.vx * nx + q.vy * ny, a = max(0, mine), b = max(0, -theirs); return [mine - theirs, hard || car ? .5 : (a + .3) / (a + b + .6)]; };
  // two that run into each other lose the speed they had towards each other. A jeep that is bumped from behind is hardly pushed on
  const meet = (q, nx, ny, r) => { const [close, share] = pushed(q, nx, ny); if (close <= 0) return; if (!hard && !car) { p.vx -= nx * close * share; p.vy -= ny * close * share; return; }
    const warm = max(0, min(1, (t - 4) / 24)), k = hard ? .6 + .34 * warm : nx * cos(p.a) + ny * sin(p.a) < -.5 ? .2 : .62; p.vx -= nx * close * k; p.vy -= ny * close * k; if (close > 1.6) ev.push({ ev: 'bump', by: q.i, x: p.x + nx * r / 2, y: p.y + ny * r / 2, v: close }); if (q.act && !(p.ac > 0)) { if (hard) { const v = 1 + 1.8 * warm; p.vx -= nx * v; p.vy -= ny * v; } else if (p.st <= 0 && p.safe <= t && close > 1.2) { p.st = .8; p.safe = t + 2.4; ev.push({ ev: 'spin', why: 'car', by: q.i }); } } };
  const met = new Set(), wide = q => (q.down ? R * .75 : R);
  for (const q of l) { // on the way: both move at the same time, so they stop where they meet, however fast they are. A jeep is given as it stands when the step ends, everybody else as they stood when it began
    const r = wide(q), mx = p.x - was.x, my = p.y - was.y, gap = k => touch(car, { x: was.x + mx * k, y: was.y + my * k, a: p.a, i: me }, { x: q.x + q.vx * dt * (car ? k - 1 : k), y: q.y + q.vy * dt * (car ? k - 1 : k), a: q.a, i: q.i }, r); if (hypot(mx - q.vx * dt, my - q.vy * dt) < .03 || gap(0)[2] > -.005) continue;
    let k = 0; for (let n = 1; n <= 8 && !k; n++) if (gap(n / 8)[2] > 0) k = n / 8; if (!k) continue; let lo = k - 1 / 8; for (let n = 0; n < 5; n++) { const m = (lo + k) / 2; if (gap(m)[2] > 0) k = m; else lo = m; } const [nx, ny] = gap(lo), rest = max(0, (mx * nx + my * ny) * (1 - lo)); p.x = was.x + mx - nx * rest; p.y = was.y + my - ny * rest; meet(q, nx, ny, r); met.add(q.i); if (car) fence(M, p);
  }
  const leave = {}; for (let go = 0, again = 1; go < (car ? 8 : 4) && again; go++) { again = 0; for (const q of l) { const r = wide(q), [nx, ny, deep] = touch(car, p, q, r); if (deep < -.02 || met.has(q.i)) continue; if (deep > .001) { const mine = leave[q.i] ??= car ? deep * .5 : deep * .6 * (1 - pushed(q, nx, ny)[1]); if (deep > mine + .001) { again = 1; p.x -= nx * (deep - mine); p.y -= ny * (deep - mine); fence(M, p); } } if (!go) meet(q, nx, ny, r); } } // and those who are in each other already step apart
  if (M.act !== 'shove' && M.act !== 'splash' && !M.bump || p.free > t) return; // somebody's shove, as you saw it: their hands have to be on you
  for (const q of l) { if (!q.act || q.st) continue; const dx = p.x - q.x, dy = p.y - q.y, d = hypot(dx, dy) || .01, a = atan2(dy, dx); if (M.act === 'splash' ? d > SPLASH - c.deep : !reached(q, p, c.deep) || abs(wrap(a - q.a)) > 1.05) continue; const v = (M.push || M.bump || 3.6) * (1 + .3 * min(1, t / MINIS[id].time)); p.vx = p.vx * .3 + cos(a) * v; p.vy = p.vy * .3 + sin(a) * v; p.st = max(p.st, M.bump ? .14 : .3); p.free = t + .8; ev.push({ ev: 'shove', by: q.i }); break; }
}

/* ---------- things that hurt ---------- */
// c.at(t): where p was at that moment. c.sweep(f): looks at several moments of the step and gives the first hit.
const passed = (c, t) => t > c.t0 && t <= c.t1, away = (x, y, v) => { const d = hypot(x, y) || 1; return { vx: x / d * v, vy: y / d * v }; };
export const HARM = {
  tinikling(c) { for (const t of c.g.claps) if (passed(c, t)) { const z = c.at(t).z; if (z < .13) return { why: 'clap', st: .35, safe: .45, t, miss: .13 - z }; if (z < .25) c.near(t); } },
  baha(c) { for (const [, wet, , hue, r] of c.g.calls) { const t = wet + .3; if (!passed(c, t)) continue; const q = c.at(t), [x, y] = c.g.roofs.find(o => o[2] === hue), d = hypot(q.x - x, q.y - y); if (d > r + .15) return { why: 'water', t, miss: d - r, st: .5, safe: 1.6, place: [cos(c.me * 2.4) * .75, sin(c.me * 2.4) * .75, 0] }; if (d > r - .15) c.near(t); } },
  pandesal(c) { for (const [t, x, y, k] of c.g.items) if (k === 2 && passed(c, t)) { const q = c.at(t), dx = q.x - x, dy = q.y - y, d = hypot(dx, dy); if (d < STONE + HIT) return { why: 'stone', heart: 0, down: 1, ...away(dx, dy, 3.4) }; if (d < STONE + HIT + .35) c.near(t); } },
  walis(c) { return c.sweep((q, t) => { const v = (broom(c.g, t + .01) - broom(c.g, t - .01)) / .02, r = hypot(q.x, q.y); if (!v || r < WALIS.from || r > WALIS.len + .1) return; const at = atan2(q.y, q.x), a = broom(c.g, t); for (let k = 0; k < arms(c.g, t); k++) { const d = wrap(at - a - k * PI); if (abs(d) > .8 || abs(sin(d)) * r > .13 + HIT / 2) continue; if (q.z > WALIS.up) { if (q.z < WALIS.up + .07) c.near(Math.floor(t * 2)); return; } const s = sign(v) * (3.4 + min(1.4, abs(v) * .4)); return { why: k ? 'broom2' : 'broom', down: 1, vx: -sin(at) * s, vy: cos(at) * s }; } }); },
  palosebo(c) { for (const n of c.g.nuts) if (nutZ(n, c.t0) > c.was.z + MAN && nutZ(n, c.t1) <= c.p.z + MAN && c.p.z >= .6 && !c.p.d) { if (c.p.b && c.p.st <= 0) return { why: 'coconut', heart: 0, st: .5, safe: 0, nut: 1 }; if (c.t1 - c.p.u < .22) c.near(n); } },
  luksong(c) { for (const k of c.g.cows) { if (abs(cowY(k, c.t1) - 2.6) > 1.2) continue; const h = c.sweep((q, t) => { if (abs(cowY(k, t) - 2.6) > COW) return; if (q.z < k[1] * .92 - .03) return { why: 'cow', t: k[0], miss: k[1] - q.z, down: 1, safe: DOWN + .35, vy: 3 }; if (q.z < k[1] * .92 + .1) c.near(k[0]); }); if (h) return h; } },
  tumba(c) { const can = c.see.th.find(o => o.k === 'can'), G = c.see.p[c.o.guard]; if (!can || can.s !== 1 || !G || c.o.calm || c.o.guard === c.me || G.st || c.p.y > TUMBA.line - .15) return; if (hypot(G.x - c.p.x, G.y - c.p.y) < TUMBA.reach - c.deep) return { ev: 'tag', why: 'guard', by: G.i, heart: 0, down: 1, ...away(c.p.x - G.x, c.p.y - G.y, 2) }; },
  patintero(c) { if (c.p.ret || abs(c.p.y) > PATIN.end) return; let gap = 9, who = null; const h = c.sweep(q => { for (const o of c.see.th) if (o.k === 'guard' && abs(o.y - q.y) < 1.7) for (const [x, y, x2, y2, r] of guardParts(o)) { const d = nearest(q.x, q.y, x, y, x2, y2)[2] - r - HIT; if (d < gap) { gap = d; who = o; } if (d < -c.deep) return { ev: 'tag', why: 'guard', by: -1, heart: 0, down: 1, vx: 0, vy: -sign(c.p.q) * 1.8, ret: 100 - sign(c.p.q) * PATIN.start }; } }); if (h) return h; if (gap < .16 && abs(who.y - c.p.y) < .4) c.near(who.id + Math.floor(c.t1 / 1.5)); },
  trumpo(c) { for (const o of c.g.tops) { if (c.t1 < o[0] - .2 || c.t0 > o[0] + 6) continue; const h = c.sweep((q, t) => { if (t < o[0]) return; const [x, y] = topAt(o, t), d = hypot(q.x - x, q.y - y) - o[5] * .92 - HIT; if (d < 0) return { why: 'top', down: 1, ...away(q.x - x, q.y - y, 4.2) }; if (d < .2) c.near(o[0]); }); if (h) return h; } },
  lolo(c) { const t = c.t1, p = c.p; if (p.ret || p.st > 0 || napping(c.g, t) !== 2 || napping(c.g, t - .27) !== 2) return; const v = hypot(p.vx, p.vy); if (v > .5) { const n = c.see.p[c.me]?.n; return { ev: 'caught', why: 'lolo', heart: 0, st: .7, safe: 1.2, vx: 0, vy: 0, ret: 100 + (n ? max(-4.2, p.y - 2.4) : min(5, p.y + 2.4)) }; } if (v > .06 && napping(c.g, c.t0 - .27) !== 2) c.near(t); },
  sako(c) { if (c.p.q < SAKO.far && c.p.q - SAKO.barrel(c.t1) < .35) return { ev: 'flat', why: 'barrel', heart: 9, safe: 9 }; },
  sipa(c) { if (c.p.cd > 0 && c.was.cd <= 0) return { why: 'drop', st: 0, safe: 0 }; },
  kamote(c) { for (const [i, left] of c.o.hot || []) { const q = c.see.p[i]; if (i !== c.me && q && !(c.o.hot || []).some(h => h[0] === c.me) && hypot(q.x - c.p.x, q.y - c.p.y) < hotR(left) - c.deep && abs(q.z - c.p.z) < .8) return { ev: 'pass', by: i, only: 'server' }; } },
};
const tomato = c => { for (const o of c.see.th) if (o.k === 'tomato' && passed(c, o.s)) { const q = c.at(o.s), dx = q.x - o.x, dy = q.y - o.y; if (hypot(dx, dy) < TOMATO + HIT && q.z < 1) return { ev: 'squash', why: 'tomato', heart: 0, st: .4, safe: .5, ...away(dx, dy, 2.6) }; } };
export function strike(p, h, t) {
  if (h.down) p.down = p.st = DOWN; if (h.st) p.st = max(p.st, h.st); if (h.vx !== undefined) p.vx = h.vx; if (h.vy !== undefined) p.vy = h.vy; if (h.nut) { p.vz = -1; p.q *= .85; } if (h.ret) p.ret = h.ret; if (h.down || h.place) { p.ac = 0; if (h.why === 'cow') p.q = 0; } if (h.place) { [p.x, p.y, p.z] = h.place; p.vx = p.vy = p.vz = 0; } const s = h.safe ?? (h.down ? DOWN + UP : .8); if (s) p.safe = max(p.safe, t + s);
}
/* One step of one person. i: their input, with the time at the end of the step in i[4]. */
export function move(id, p, i, dt, see, g, o, me) {
  const t1 = i[4], t0 = min(t1, max(p.now, t1 - dt * 2)), was = { x: p.x, y: p.y, z: p.z, cd: p.cd }, ev = [], c = { id, p, was, dt, t0, t1, see, deep: see.deep || 0, g, o, me, at: t => { const k = t1 > t0 ? clamp((t - t0) / (t1 - t0), 0, 1) : 1; return { x: mix(was.x, p.x, k), y: mix(was.y, p.y, k), z: mix(was.z, p.z, k) }; }, near: key => { ev.push({ ev: 'near', key }); }, sweep: f => { for (let k = 1; k <= 4; k++) { const t = mix(t0, t1, k / 4), h = f(c.at(t), t); if (h) return h; } } };
  drive(id, p, i, dt, g, o, t1); const type = MINIS[id].move.type; if (type === 'walk' || type === 'car' || type === 'rail') people(c, ev); p.now = max(p.now, t1); if (t1 <= t0) return ev;
  if (p.safe <= t1 || id === 'sipa' || id === 'kamote') { const h = HARM[id]?.(c); if (h) { if (h.only !== 'server') strike(p, h, t1); ev.splice(0, ev.length, ...ev.filter(e => e.ev !== 'near'), { ev: 'hit', by: -1, heart: 1, ...h }); } } if (TOSS.includes(id) && p.safe <= t1) { const h = tomato(c); if (h) { strike(p, h, t1); ev.push({ by: -1, ...h }); } } return ev;
}

/* ---------- to look at: everything that touches, as flat shapes with a height. kind: hurt, safe (where nothing can happen to you), take (what you can pick up), body ----------
 * circle { x, y, r }, capsule { x, y, x2, y2, r }, box { x, y, w, h }, ring { x, y, r } (only the edge counts). z0 to z1: how low and how high. */
export function areas(W) {
  const { is, g, o = {}, th = [], people: P = [], now: T } = W, M = MINIS[is]?.move, l = [], add = (k, kind, s) => l.push({ k, kind, z0: 0, z1: .1, ...s }); if (!M) return l; const car = M.type === 'car', hard = is === 'banggaan';
  for (const p of P) { if (!p || p.out || p.done) continue; if (car) { const [a, b] = jeepEnds(p); add('capsule', 'body', { x: a[0], y: a[1], x2: b[0], y2: b[1], r: JEEP.r, z1: .5 * CAR, who: p.i }); continue; } const z = max(0, p.z); add('circle', 'body', { x: p.x, y: p.y, r: hard ? BALL : BODY_R, z0: z, z1: z + (hard ? BALL * 2 : 1.7 * MAN), who: p.i }); if (HARM[is] && !hard) add('circle', 'hit', { x: p.x, y: p.y, r: HIT, z0: z, z1: z + 1.5 * MAN, who: p.i }); if (p.act && M.act === 'shove') add('capsule', 'hurt', { x: p.x, y: p.y, x2: p.x + cos(p.a) * ARM, y2: p.y + sin(p.a) * ARM, r: PALM - HIT, z0: z + .8 * MAN, z1: z + 1.2 * MAN, who: p.i }); }
  const has = k => Array.isArray(g?.[k]);
  if (is === 'tinikling' && has('claps')) { const { gap } = poles(g, T), n = max(6, P.length * 1.2 + .8); for (const s of [-1, 1]) add('capsule', 'hurt', { x: -n / 2, y: s * gap, x2: n / 2, y2: s * gap, r: .085, z1: .13 }); }
  if (is === 'baha' && has('roofs')) { const c = callAt(g, T); for (const [x, y, h] of g.roofs) add('circle', c && T < c[2] && c[3] === h ? 'safe' : 'body', { x, y, r: roofR(g, T), z0: .4, z1: .5 }); }
  if (hard) add('ring', 'safe', { x: 0, y: 0, r: stageR(T) });
  if (is === 'pandesal' && has('items')) for (const [t, x, y, k] of g.items) if (t > T && t < T + 1.6) add('circle', k === 2 ? 'hurt' : 'take', { x, y, r: k === 2 ? STONE : BREAD - HIT, z1: k === 2 ? 1 : .1 });
  if (is === 'walis' && has('turns')) for (let k = 0; k < arms(g, T); k++) { const a = broom(g, T) + k * PI; add('capsule', 'hurt', { x: cos(a) * WALIS.from, y: sin(a) * WALIS.from, x2: cos(a) * WALIS.len, y2: sin(a) * WALIS.len, r: .13, z0: .05, z1: WALIS.up }); }
  if (is === 'palosebo' && has('nuts')) for (const n of g.nuts) if (T > n && nutZ(n, T) > 0) for (const p of P) add('circle', 'hurt', { x: p.x, y: .2, r: .27, z0: nutZ(n, T) - .2, z1: nutZ(n, T) + .2 });
  if (is === 'luksong' && has('cows')) for (const c of g.cows) { const y = cowY(c, T); if (abs(y) < 7) for (const p of P) if (!p.out) add('box', 'hurt', { x: p.x, y, w: .6, h: COW * 2, z1: c[1] * .92 - .03 }); }
  if (is === 'patintero') for (const q of th) if (q.k === 'guard') for (const [x, y, x2, y2, r] of guardParts(q)) add('capsule', 'hurt', { x, y, x2, y2, r, z0: r === GUARD.hand ? .85 * MAN : 0, z1: (r === GUARD.hand ? 1.1 : 1.6) * MAN });
  if (is === 'tumba') { const G = P[o.guard], can = th.find(q => q.k === 'can'); if (G) add('circle', can?.s === 1 ? 'hurt' : 'body', { x: G.x, y: G.y, r: TUMBA.reach - HIT, z0: .8 * MAN, z1: MAN, who: G.i }); for (const q of th) add('circle', 'take', { x: q.x, y: q.y, r: q.k === 'can' ? .24 : PICK - HIT }); }
  if (is === 'trumpo' && has('tops')) for (const q of g.tops) if (T > q[0] && T < q[0] + 5) { const [x, y] = topAt(q, T); add('circle', 'hurt', { x, y, r: q[5] * .92, z1: q[5] * 1.4 }); }
  if (is === 'sako') add('box', 'hurt', { x: 0, y: SAKO.y(SAKO.barrel(T) + .35, T) + .5, w: 9.5, h: 1, z1: 1.8 });
  if (is === 'barya') for (const q of th) add('circle', 'take', { x: q.x, y: q.y, r: COIN - HIT }); if (is === 'biik') for (const q of th) add('circle', 'take', { x: q.x, y: q.y, r: GRAB - HIT, z1: .7 });
  if (is === 'kamote') for (const [i, left] of o.hot || []) { const p = P[i]; if (p) add('circle', 'hurt', { x: p.x, y: p.y, r: hotR(left), z0: .6 * MAN, z1: 1.1 * MAN, who: i }); }
  if (is === 'hari' && o.cart) add('circle', 'safe', { x: o.cart[0], y: o.cart[1], r: o.cart[2], z0: .3, z1: .4 }); if (is === 'kulay' && has('pads')) for (const [x, y] of g.pads) add('box', 'safe', { x, y, w: 2.7, h: 3.2 });
  if (is === 'hagis' && has('b')) for (const b of g.b) { const x = bottleX(b, T); if (abs(x) < 5) add('box', 'take', { x, y: b[1], w: .96, h: .3, z0: .4, z1: 1.2 }); }
  if (is === 'karera') for (const s of [-1, 1]) for (let i = 0; i < 160; i += 4) { const e = q => { const [x, y, , a] = TRACK.pts[q % 160], f = s * TRACK.wide / 2; return [x - sin(a) * f, y + cos(a) * f]; }, [x, y] = e(i), [x2, y2] = e(i + 4); add('capsule', 'wall', { x, y, x2, y2, r: 0, z1: .3 }); }
  for (const q of th) if (q.k === 'tomato' && q.s > T) add('circle', 'hurt', { x: q.x, y: q.y, r: TOMATO, z1: 1 }); return l;
}
