// What the server sends ten times a second, played back smoothly. Everybody else is shown a moment in the past; you move at once.
// Your own steps are worked out here with the same drive() the server uses. Each one has a number. When the server says how far it got, the steps it has not used yet are done again from there.
import { MINIS, STEP, FIELDS, W as WIDE, H as DEEP, SAKO, TRACK, drive, turn, rushAt, water } from '../shared/perya.js';
const { min, max, abs, hypot, round } = Math, DELAY = .15, text = new TextDecoder(), mix = (a, b, k) => a + (b - a) * k;
export function createWorld(say) {
  let snaps = [], pending = [], pred = null, prev = null, acc = 0, seq = 0, sent = 0, close = 0, fx = [], order = [], view = null, mine = -1, head = 0; const err = { x: 0, y: 0, z: 0 }, seen = new Map();
  const stick = { x: 0, y: 0, down: false, tap: false }, W = { stick, people: [], th: [], o: {}, g: {}, t: 0, now: 0, no: -1, last: null, me: null, playing: false, tense: 0, dusk: 0, hold: () => false };
  const reset = k => { W.no = k; snaps = []; pending = []; pred = prev = null; acc = 0; fx = []; W.people = []; W.th = []; seen.clear(); err.x = err.y = err.z = 0; stick.tap = false; W.tense = W.dusk = 0; W.cart = null; };
  W.setView = (v, id) => { view = v; mine = v.order.indexOf(id); W.is = v.is; W.g = v.g || {}; if (order.join() !== v.order.join()) { if (order.length) reset(W.no); order = v.order; } };
  W.frame = buf => {
    const f = JSON.parse(text.decode(new Uint8Array(buf))); f.at = performance.now(); if (f.k !== W.no) reset(f.k); W.last = f; if (f.t === undefined) return; snaps.push(f); if (snaps.length > 10) snaps.shift(); for (const e of f.fx) if (fx.length < 90) fx.push({ e, t: f.t, at: f.at }); if (snaps.length === 1 || abs(f.t - head) > 1.5) head = f.t - DELAY;
    if (f.me && view && view.no === f.k) back(f);
  };
  function back(f) { // start again from what the server says, and redo the steps it does not know yet
    const p = Object.fromEntries(FIELDS.map((k, i) => [k, f.me[i]])), ack = f.me[FIELDS.length], was = pred && look(); while (pending.length && pending[0][3] <= ack) pending.shift(); if (pending.length > 20) pending = []; prev = { ...p }; pred = p;
    pending.forEach((i, k) => { prev = { ...pred }; drive(W.is, pred, i, STEP, W.g, f.o, f.t + (k + 1) * STEP); }); if (was) { err.x = err.y = err.z = 0; const now = look(); for (const k of ['x', 'y', 'z']) { err[k] = was[k] - now[k]; if (abs(err[k]) > 4.6) err[k] = 0; } }
  }
  const look = () => { const k = min(1, acc / STEP); return { x: mix(prev.x, pred.x, k) + err.x, y: mix(prev.y, pred.y, k) + err.y, z: mix(prev.z, pred.z, k) + err.z, a: turn(prev.a, pred.a, k) }; };
  const between = (a, b, k) => (b.t > a.t ? max(0, min(1, (k - a.t) / (b.t - a.t))) : 1);
  // Moves everything on by dt seconds. Returns what happened since the last time.
  W.step = dt => {
    const f = W.last, now = performance.now(), mayMove = !!f && !!view && view.no === W.no && !f.h && (view.phase === 'play' || view.test), ownRow = f?.p?.[mine], live = mayMove && !!f.me && ownRow && !(ownRow[4] & 12); W.playing = live; const local = [];
    if (live && pred) {
      acc = min(acc + dt, STEP * 4); const out = []; while (acc >= STEP) { acc -= STEP; const i = [round(stick.x * 100) / 100, round(stick.y * 100) / 100, stick.down || stick.tap ? 1 : 0, ++seq], was = { ...pred }; stick.tap = false; pending.push(i); out.push(i); prev = was; drive(W.is, pred, i, STEP, W.g, f.o, f.t + pending.length * STEP); if (pred.vz > 2.5 && was.vz <= 0) local.push(['jump']); if (pred.ac > was.ac) local.push(['act', MINIS[W.is].move.act || MINIS[W.is].move.type]); if (pred.cd > .9 && was.cd <= 0 && MINIS[W.is].move.type === 'kick') local.push(['dropped']); }
      if (out.length) { sent = now; say({ t: 'in', k: W.no, i: out, ...(W.hold() && { h: 1 }) }); } const off = hypot(err.x, err.y, err.z), fade = off > 1e-4 ? max(Math.exp(-dt * 11), 1 - 14 * dt / off) : 0; for (const k of ['x', 'y', 'z']) err[k] *= fade; // quickly, but never faster than a real push would move you
    } else { pending = []; acc = 0; stick.tap = false; if (now - sent > 400) { sent = now; say({ t: 'in', k: W.no, i: [], ...(W.hold() && { h: 1 }) }); } }
    if (!f || f.t === undefined || !snaps.length || !view || view.no !== W.no) return []; const want = f.t - DELAY; head = min(f.t, head + dt * max(0, min(2, 1 + (want - head) * 2.2))); W.t = head;
    if (live && pred) { const to = f.t + pending.length * STEP + acc; W.now += dt; W.now += (to - W.now) * min(1, dt * 5); if (abs(to - W.now) > .5) W.now = to; } else W.now += (head - W.now) * min(1, dt * 12) + dt * (abs(head - W.now) < .4 ? 1 : 0), abs(head - W.now) > .5 && (W.now = head); // your own clock runs ahead of the others by the length of your line
    let a = snaps[0], b = f; for (let i = snaps.length - 1; i >= 0; i--) if (snaps[i].t <= head) { a = snaps[i]; b = snaps[min(snaps.length - 1, i + 1)]; break; } const k = between(a, b, head);
    b.p.forEach((q, i) => { const p = a.p[i] || q, o = W.people[i] ||= { a: q[3], i }; const jump = hypot(q[0] - p[0], q[1] - p[1]) > 2.4, m = jump ? 1 : k; o.id = order[i]; o.x = mix(p[0], q[0], m); o.y = mix(p[1], q[1], m); o.z = mix(p[2], q[2], m); o.a = turn(o.a, q[3], min(1, dt * 14)); const n = f.p[i] || q, s = n[4]; o.stun = !!(s & 1); o.act = !!(s & 2); o.out = !!(s & 4); o.done = !!(s & 8); o.moving = !!(q[4] & 16); o.safe = !!(s & 32); o.n = n[5]; o.lives = n[6]; o.q = mix(p[7], q[7], q[7] > p[7] && W.is === 'sipa' ? 1 : k); o.u = q[8]; o.own = false; });
    const me = W.people[mine]; W.me = me || null; if (me && live && pred) { Object.assign(me, look()); me.stun = pred.st > 0; me.act = pred.ac > 0; me.moving = hypot(pred.vx, pred.vy) > .35; me.q = mix(prev.q, pred.q, pred.q > prev.q && W.is === 'sipa' ? 1 : min(1, acc / STEP)); me.u = pred.u; me.cd = pred.cd; me.own = true; }
    const was = new Map(a.th.map(o => [o[0], o])); W.th = b.th.map(q => { const p = was.get(q[0]) || q, m = hypot(q[2] - p[2], q[3] - p[3]) > 3 ? 1 : k; return { id: q[0], k: q[1], x: mix(p[2], q[2], m), y: mix(p[3], q[3], m), z: mix(p[4], q[4], m), a: turn(p[5], q[5], m), s: q[6] }; });
    W.o = f.o; if (f.o.cart) { W.cart ||= [...f.o.cart]; for (const i of [0, 1, 2]) W.cart[i] += (f.o.cart[i] - W.cart[i]) * min(1, dt * 12); }
    const hits = fx.filter(e => e.t <= (e.e[1] === mine && live ? f.t : head) + .02 || now - e.at > 400); if (hits.length) fx = fx.filter(e => !hits.includes(e)); for (const h of [...hits]) if (h.e[0] === 'near' && h.e[1] !== mine) { if (now - close < 700) hits.splice(hits.indexOf(h), 1); else close = now; } for (const { e } of hits) if (e[0] === 'out' && W.people[e[1]]) launch(W.people[e[1]], e); for (const p of W.people) if (p.fly) soar(p, dt); W.tense += (tension() - W.tense) * min(1, dt * 1.6); W.dusk = view.phase === 'play' ? min(1, W.dusk + max(0, ending() - W.dusk) * min(1, dt * .5)) : max(0, W.dusk - dt * .5); return [...local, ...hits.map(h => h.e)];
  };
  // Whoever is knocked out flies off, turning over, on your own screen only. Those who fell off the edge just keep falling.
  function launch(p, [, , x, y, vx = 0, vy = 0, z = 0]) { const d = hypot(vx, vy), r = hypot(x, y) || 1, [a, b] = d > .6 ? [vx / d, vy / d] : [x / r, y / r], fell = z < -.5; p.fly = { x, y, z: fell ? z : max(z, .3), vx: a * (fell ? 1 : min(7, 3.5 + d * .5)), vy: b * (fell ? 1 : min(7, 3.5 + d * .5)), vz: fell ? -8 : 9.5, turn: 0, spin: (a < 0 ? -1 : 1) * (fell ? 4 : 11), t: 0, fell }; }
  function soar(p, dt) { const f = p.fly, slow = W.people.filter(q => !q.out).length < 2 ? .55 : 1; dt *= slow; f.t += dt; f.vz -= 17 * dt; f.x += f.vx * dt; f.y += f.vy * dt; f.z += f.vz * dt; f.turn += f.spin * dt; if (f.z < 0 && f.vz < 0 && !f.fell && abs(f.x) < WIDE && abs(f.y) < DEEP) { f.z = 0; f.vz *= -.35; f.vx *= .5; f.vy *= .5; f.spin *= .4; } if (!p.out || f.t > 1.7) p.fly = null; } // the last one falls in slow motion
  // How close it is, 0 to 1. ending() is for the last stretch: the light slowly closes in with it, only ever down, so it never pulses. tension() also has the short thrills in between, for the heartbeat.
  function ending() {
    if (view.phase !== 'play') return 0; const M = MINIS[W.is], l = W.people.filter(p => !p.out && !p.done), n = W.people.length, t = W.now; if (M.kind === 'most') return t > rushAt(W.is) ? 1 : 0;
    if (M.kind === 'race') return max(0, ...W.people.map(p => (p.done ? 1 : W.is === 'palosebo' ? p.z / 8.6 : W.is === 'karera' ? (p.n + 1) / TRACK.laps : W.is === 'sako' ? p.q / SAKO.far : p.q / 19))) >= .75 ? 1 : 0;
    return n > 2 ? (l.length < 3 ? 1 : 0) : W.g.hearts && l.some(p => p.lives < 2) ? 1 : t > M.time * .6 ? .7 : 0;
  }
  const tension = () => (view.phase !== 'play' ? 0 : max(ending(), W.is === 'palayok' && W.o.up || W.is === 'kulay' && W.o.lock ? .8 : W.is === 'baha' && water(W.g, W.now) > 0 ? .7 : W.is === 'kamote' ? max(0, ...(W.o.hot || []).map(h => 1 - h[1] * 1.6)) : W.is === 'lolo' ? .5 : 0));
  return W;
}
