// Golf-golfan on your own screen. The whole hole is played here with the same physics as on the server, so your ball leaves the moment you let go.
// Ten times a second the server sends the hole exactly as it is. From there this file plays forward to now, with every shot it knows, yours included while the server has not seen it yet. If something turned out differently, the ball slides to its true place instead of jumping.
import { FIELDS, REST, ROLL, IN, OUT, PIPE, GONE, TICK, step, copyWorld, optionsOf } from '../shared/golf.js';
import { hole } from '../shared/golf-courses.js';
const { max, min, abs, hypot, exp, floor } = Math, text = new TextDecoder(), N = FIELDS.length, ONCE = new Set(['in', 'out', 'home', 'gift', 'pop', 'pipe', 'squash', 'stuck', 'back']); // things that count: told even when we only hear of them afterwards
export function createWorld(send) {
  let v = null, me = '', snaps = [], mine = [], w = null, was = [], C = null, o = null, now = 0, lead = 0, edge = -1, told = new Set(), off = [], known = new Map(), out = [], sentAt = 0, next = 1, no = [], seats = [], crew = [];
  const W = { C: null, no: 1, t: 0, me: -1, balls: [], gifts: [], items: false, aim: null, cam: { mode: 'whole', yaw: 0, pitch: .4, dist: 6, at: [0, 0, 0], f: 0 }, seat: -1, left: 0, held: false, k: -1, phase: '', hold: () => false, tick: 0, ball: null };
  const say = (k, i, ...a) => { const t = w.t, key = `${k}${i}:${w.b[i]?.n}`; if (ONCE.has(k)) { if (told.has(key)) return; told.add(key); } else if (t <= edge || k === 'shot') return; out.push([k, seats[i] ?? -1, ...a.map((x, q) => (k === 'bump' && q === 0 || k === 'home' && q === 1 ? (k === 'home' ? (x ? seats[x - 1] ?? -1 : -1) : seats[x] ?? -1) : x))]); };
  const reset = () => { snaps = []; mine = []; w = null; was = []; edge = -1; told = new Set(); off = []; known = new Map(); out = []; now = lead = 0; no = []; W.ball = null; W.balls = []; };
  W.setView = (view, id) => { v = view; me = id; crew = v.order; C = hole(v.list[v.h], v.big); W.C = C; W.no = v.h + 1; W.items = v.o.items; o = optionsOf(v.o); seats = v.seats.map(q => crew.indexOf(q)); W.seat = v.seats.indexOf(me); W.me = crew.indexOf(me); if (W.k !== v.no) { W.k = v.no; reset(); } };
  W.frame = buf => {
    const a = buf instanceof ArrayBuffer ? buf : buf.buffer.slice(buf.byteOffset, buf.byteOffset + buf.byteLength), d = new DataView(a), n = d.getUint16(0, true), f = JSON.parse(text.decode(new Uint8Array(a, 2, n))); if (!v || f.k !== v.no) return; W.left = f.l; W.leftAt = performance.now(); W.held = !!f.h; W.phase = f.ph; const F = new Float32Array(a, 2 + n + (4 - (2 + n) % 4) % 4, f.n * N), b = Array.from({ length: f.n }, (_, i) => Object.fromEntries(FIELDS.map((k, q) => [k, F[i * N + q]])));
    f.at = performance.now(); f.w = { t: f.t, seed: f.seed, b, g: f.g }; if (snaps.length && f.t < snaps.at(-1).t) return; snaps.push(f); while (snaps.length > 14) snaps.shift(); const target = f.t; if (snaps.length === 1) { now = target; lead = 0; }
    for (const s of f.sh) if (!known.has(s[6])) { known.set(s[6], s); const own = s[6].startsWith(me + ':') && mine.some(x => s[6] === `${me}:${x.id}`); if (!own && w && !s[5]) out.push(['shot', seats[s[1]] ?? -1, s[3], ...place(s[1])]); }
    for (const [id, why, t] of f.no) if (!no.includes(id)) { no.push(id); const x = mine.find(q => `${me}:${q.id}` === id); if (x) { mine = mine.filter(q => q !== x); out.push(['refused', W.me, why]); } } mine = mine.filter(x => !known.has(`${me}:${x.id}`)); again();
  };
  const place = i => { const b = w?.b[i]; return b ? [b.x, b.y, b.z] : [0, 0, 0]; }, list = f => [...f.sh.map(s => ({ t: s[0], i: s[1], a: s[2], p: s[3], use: s[4], back: s[5] })), ...mine.map(x => ({ t: x.t, i: x.i, a: x.a, p: x.p, use: x.use, back: x.back }))].sort((a, b) => a.t - b.t);
  function again() { // play forward from the newest picture that is not younger than a shot of ours it does not have yet
    const last = snaps.at(-1), need = min(...mine.map(x => x.t), last.t); let f = last; for (let i = snaps.length - 1; i >= 0 && f.t > need; i--) f = snaps[i]; const seen = shown(), fresh = copyWorld(f.w), shots = list(last); w = fresh; const to = max(floor(now), f.t); was = w.b.map(b => ({ x: b.x, y: b.y, z: b.z })); W.shots = shots; while (w.t < to) one(shots); edge = max(edge, w.t - 1);
    const here = look(); seen.forEach((p, i) => { const q = here[i]; if (!p || !q || p.st !== q.st) { off[i] = [0, 0, 0]; return; } const e = [p.x - q.x, p.y - q.y, p.z - q.z], l = hypot(...e); off[i] = l > 5 || l < 1e-4 ? [0, 0, 0] : e; });
  }
  const one = shots => { was = w.b.map(b => ({ x: b.x, y: b.y, z: b.z })); step(C, w, o, shots, say); };
  const look = () => (w ? w.b.map((b, i) => { const a = was[i] || b, k = min(1, max(0, now - w.t + 1)), far = abs(a.x - b.x) + abs(a.z - b.z) + abs(a.y - b.y) > 1.2; return far ? { x: b.x, y: b.y, z: b.z, st: b.st } : { x: a.x + (b.x - a.x) * k, y: a.y + (b.y - a.y) * k, z: a.z + (b.z - a.z) * k, st: b.st }; }) : []), shown = () => look().map((p, i) => ({ ...p, x: p.x + (off[i]?.[0] || 0), y: p.y + (off[i]?.[1] || 0), z: p.z + (off[i]?.[2] || 0) }));
  // Hits your ball. Gives back whether it could.
  W.shoot = (a, p, use = false, back = false) => { const i = W.seat, b = w?.b[i]; if (!b || b.st !== REST || v.phase !== 'play' || W.held || !back && b.n >= v.limit) return false; const x = { id: `${W.k}.${next++}.${floor(performance.now() % 1e5)}`, n: b.n, t: w.t, i, a, p, use, back }; mine.push(x); pulse(true, x); W.shots = list(snaps.at(-1)); if (!back) out.push(['shot', W.me, p, ...place(i)]); return true; };
  function pulse(force, x) { const t = performance.now(); if (!force && t - sentAt < 300) return; sentAt = t; const s = x || mine[0]; send({ t: 'in', k: W.k, ...(W.hold() && { h: 1 }), ...(s && { s: { id: s.id, n: s.n, t: s.t, a: s.a, p: s.p, use: s.use, back: s.back } }) }); }
  // Moves everything on by dt seconds. Returns what happened since the last time: [what, who (place in the order), ...]
  W.step = dt => {
    pulse(false); const f = snaps.at(-1); if (!f || !w) { const q = out; out = []; return q; } const t = performance.now(); if (!W.held) { let want = -1; for (const s of snaps) want = max(want, s.t + min(30, (t - s.at) / 1000 / TICK)); const gap = want - now; now = abs(gap) > 40 ? want : now + dt / TICK * (1 + max(-.12, min(.12, gap * .03))); } // never runs away from the server, and never jumps
    const shots = W.shots || list(f); let n = 0; while (w.t <= now && n++ < 12) one(shots); if (n > 11) now = w.t; edge = max(edge, w.t - 1); const k = exp(-dt * 9); for (const e of off) if (e) for (let c = 0; c < 3; c++) e[c] *= k;
    const P = shown(); W.t = max(0, now) * TICK; W.tick = w.t; W.gifts = w.g.map(g => w.t >= g); W.balls = crew.map(() => null); w.b.forEach((b, i) => { const c = seats[i]; if (c >= 0) W.balls[c] = { ...P[i], st: b.st, k: b.k, n: b.n, it: b.it, pw: b.pw, gh: b.gh, own: b.own, vx: b.vx, vy: b.vy, vz: b.vz, speed: b.st === ROLL ? hypot(b.vx, b.vy, b.vz) : 0, hide: b.st === PIPE || b.st === GONE }; }); W.ball = w.b[W.seat] || null; const q = out; out = []; return q;
  };
  return W;
}
export { REST, ROLL, IN, OUT, PIPE, GONE };
