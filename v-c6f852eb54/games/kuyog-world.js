// What the server sends ten times a second, played back smoothly: a little in the past for everything else, and right away for your own feet.
import { ARENAS, FOES, WEAPONS, RUN, BODY, LEAP, LEAP_TIME, settle, statsOf } from '../shared/kuyog.js';
import { decode } from './kuyog-codec.js';
const { min, max, hypot, atan2, sin, cos, PI, abs } = Math, DELAY = .15;
export const turn = (a, b, k) => a + atan2(sin(b - a), cos(b - a)) * k;
export function createWorld(say) {
  let snaps = [], head = 0, view = null, mine = -1, st = null, sent = 0, trail = [], leap = null, fx = [], order = []; const seen = new Map(), shots = new Map(), aims = new Map() /* which way a late monster aims, as the server has it */, me = { x: 0, y: 0, a: -PI / 2, moving: false, ready: false }, team = [];
  const stick = { x: 0, y: 0, special: false }, W = { me, team, stick, things: [], t: 0, last: null, arena: 'sementeryo', frozen: false, hold: () => false };
  W.setView = (v, id) => { view = v; W.arena = v.arena; W.mine = mine = v.order.indexOf(id); st = mine >= 0 ? statsOf(v.p[id].gear, v.p[id].up) : null; W.st = st; if (order.join() !== v.order.join()) { order = v.order; team.length = 0; snaps = []; } if (!me.ready && mine >= 0) { me.x = v.p[id].x; me.y = v.p[id].y; me.ready = true; } };
  W.frame = buf => { const f = decode(buf); f.at = performance.now(); snaps.push(f); if (snaps.length > 12) snaps.shift(); W.last = f; for (const e of f.fx) { if (e[0] === 'shot') shots.set(e[1], { id: e[1], i: e[2], x: e[3], y: e[4], a: e[5], t: e[6], star: e[7] || 0 }); else if (e[0] === 'end') { const o = shots.get(e[1]); if (o) o.far = hypot(e[2] - o.x, e[3] - o.y); } else if (e[0] === 'aim') { if (aims.size > 60) aims.clear(); aims.set(e[3], e[4]); } fx.push({ e, t: f.t, at: f.at }); } if (snaps.length === 1 || abs(f.t - head) > 1.5) head = f.t - DELAY; };
  // Moves everything on by dt seconds. Returns what happened since the last time.
  W.step = dt => {
    const f = W.last; if (!f) return []; const target = f.t - DELAY; head = min(f.t, head + dt * max(0, min(2, 1 + (target - head) * 2.2))); W.t = head;
    let a = snaps[0], b = f; for (let i = snaps.length - 1; i >= 0; i--) if (snaps[i].t <= head) { a = snaps[i]; b = snaps[min(snaps.length - 1, i + 1)]; break; } const k = b.t > a.t ? max(0, min(1, (head - a.t) / (b.t - a.t))) : 1;
    const out = []; for (const [id, q] of b.things) { const p = a.things.get(id), o = seen.get(id) || { a: 0, born: head, fresh: true }; if (o.k !== q.k) { o.k = q.k; o.fresh = true; o.born = head; }
      const x = p ? p.x + (q.x - p.x) * k : q.x, y = p ? p.y + (q.y - p.y) * k : q.y; if (p) { const dx = q.x - p.x, dy = q.y - p.y; if (hypot(dx, dy) > .03) { const to = atan2(dy, dx); o.a = o.fresh ? to : turn(o.a, to, min(1, dt * 10)); o.fresh = false; } o.v = hypot(dx, dy) / max(.05, b.t - a.t); } else o.v = 0;
      if (q.flag & 2) { if (o.aim === undefined) { const near = b.p.filter(p => !p[5]).sort((m, n) => hypot(m[0] - x, m[1] - y) - hypot(n[0] - x, n[1] - y))[0]; o.aim = aims.has(id) ? aims.get(id) : near ? atan2(near[1] - y, near[0] - x) : o.a; } o.a = o.aim; } else if (o.aim !== undefined) { o.aim = undefined; aims.delete(id); } // winding up: it goes for whoever is nearest at that moment, as in games/kuyog.js
      o.id = id; o.x = x; o.y = y; o.flag = q.flag; o.star = q.star; o.on = head; seen.set(id, o); out.push(o); }
    if (a !== b && head < b.t) for (const id of a.things.keys()) { const o = seen.get(id); if (o && FOES[o.k] && !b.things.has(id)) { o.on = head; o.v = 0; out.push(o); } } // it stands until the moment it falls, so nothing blinks out
    bullets(out); for (const [id, o] of seen) if (o.on !== head && !b.things.has(id)) seen.delete(id); W.things = out;
    b.p.forEach((q, i) => { const p = a.p[i] || q, o = team[i] ||= { x: q[0], y: q[1], a: q[2] }; o.x = p[0] + (q[0] - p[0]) * k; o.y = p[1] + (q[1] - p[1]) * k; if (hypot(q[0] - p[0], q[1] - p[1]) > 3) { o.x = q[0]; o.y = q[1]; } o.a = turn(o.a, q[2], min(1, dt * 12)); o.moving = !!q[8]; const n = f.p[i] || q; o.hp = n[3]; o.full = n[4]; o.help = n[5]; o.rest = n[6]; o.safe = !!n[7]; o.back = n[9]; o.id = order[i]; });
    if (mine >= 0 && me.ready && f.p[mine]) own(dt, f); const now = performance.now(), hits = fx.filter(e => e.t <= head + .02 || now - e.at > 350); if (hits.length) fx = fx.filter(e => !hits.includes(e)); return hits.map(h => h.e);
  };
  // Bullets fly straight and always equally fast, so where they are is known at every moment. Yours leave from where you see yourself, a little ahead of the rest, and that difference is gone after MEET metres.
  const FAST = WEAPONS.riple.speed, MEET = 9;
  function bullets(out) {
    for (const [id, o] of shots) {
      const d = (head - o.t) * FAST; if (d < 0) continue; if (d > (o.far ?? 45)) { shots.delete(id); continue; }
      if (!o.off) { const l = hypot(me.x - o.x, me.y - o.y); o.off = o.i === mine && me.ready && l < 1.5 ? [me.x - o.x, me.y - o.y] : [0, 0]; o.turn = atan2(sin(o.a) - o.off[1] / MEET, cos(o.a) - o.off[0] / MEET); }
      const k = max(0, 1 - d / MEET); out.push({ id, k: 'riple', star: o.star, flag: 0, x: o.x + cos(o.a) * d + o.off[0] * k, y: o.y + sin(o.a) * d + o.off[1] * k, a: k ? o.turn : o.a });
    }
  }
  function own(dt, f) {
    const q = f.p[mine], o = team[mine], still = f.l !== undefined || f.h || view.winner || q[5] > 0; W.frozen = !!still; let x = stick.x, y = stick.y, l = hypot(x, y); if (l > 1) { x /= l; y /= l; l = 1; }
    if (q[5] > 0) { me.x += (q[0] - me.x) * min(1, dt * 8); me.y += (q[1] - me.y) * min(1, dt * 8); } me.moving = false;
    if (!still) {
      for (let left = dt; left > 1e-6;) { const d = min(left, 1 / 60); left -= d; // in small steps, so a slow device never jumps through a rock
        if (leap) { const v = LEAP / LEAP_TIME * min(d, leap.left); me.x += cos(leap.a) * v; me.y += sin(leap.a) * v; leap.left -= d; if (leap.left <= 0) leap = null; }
        else if (l > .12) { me.a = turn(me.a, atan2(y, x), min(1, d * 16)); me.x += x * (st?.run || RUN) * d; me.y += y * (st?.run || RUN) * d; me.moving = true; }
        settle(ARENAS[W.arena], me, BODY);
      }
    }
    // the server only disagrees when it did not believe a step, or when it walked for you while you were away
    const now = performance.now(); trail.push([now, me.x, me.y]); while (trail.length && now - trail[0][0] > 1200) trail.shift(); const off = min(...trail.map(([, a, b]) => hypot(a - q[0], b - q[1])));
    if (off > 6) { me.x = q[0]; me.y = q[1]; trail = []; } else if (off > .9) { me.x += (q[0] - me.x) * min(1, dt * 7); me.y += (q[1] - me.y) * min(1, dt * 7); }
    if (now - sent > 90) { sent = now; const s = stick.special && !still ? 1 : 0; if (s) { stick.special = false; if (q[6] <= 0 && view.p[order[mine]].move === 'pounce') leap = { a: me.a, left: LEAP_TIME }; } else if (still) stick.special = false; say({ t: 'in', x: +me.x.toFixed(3), y: +me.y.toFixed(3), a: +me.a.toFixed(2), ...(s && { s }), ...(W.hold() && { h: 1 }) }); }
    if (o) Object.assign(o, { x: me.x, y: me.y, a: me.a, moving: me.moving }); me.o = o;
  }
  return W;
}
