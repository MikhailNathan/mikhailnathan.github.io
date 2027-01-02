// What the server sends ten times a second, played back smoothly: a little in the past for everybody else, and right away for your own feet.
import { RUN, BODY, TILES, CORE, SIDES, costOf, hpOf, reachOf, TREES, SPOT, POND, CAP, WALLS, settle, unpack } from '../shared/bayanihan.js';
const { min, max, hypot, atan2, sin, cos, PI } = Math, DELAY = .15, turn = (a, b, k) => a + atan2(sin(b - a), cos(b - a)) * k;
export function createWorld(say) {
  let snaps = [], head = 0, view = null, mine = -1, sent = 0, trail = [], fx = [], order = ''; const seen = { dead: new Map(), guests: new Map() }, me = { x: 0, y: 0, a: PI / 2, moving: false, ready: false };
  const W = { me, team: [], dead: [], guests: [], stick: { x: 0, y: 0 }, last: null, hold: () => false, loading: () => false };
  W.setView = (v, id) => { view = W.view = v; W.mine = mine = v.order.indexOf(id); if (order !== v.order.join()) { order = v.order.join(); W.team.length = 0; snaps = []; } if (!me.ready && mine >= 0) { me.x = v.p[id].x; me.y = v.p[id].y; me.ready = true; } };
  W.frame = buf => { const f = unpack(buf); f.at = performance.now(); snaps.push(f); if (snaps.length > 12) snaps.shift(); W.last = f; for (const e of f.fx) fx.push({ e, t: f.t, at: f.at }); if (snaps.length === 1 || Math.abs(f.t - head) > 1.5) head = f.t - DELAY; };
  W.step = dt => {
    const f = W.last; if (!f) return []; const target = f.t - DELAY; head = min(f.t, head + dt * max(0, min(2, 1 + (target - head) * 2.2)));
    let a = snaps[0], b = f; for (let i = snaps.length - 1; i >= 0; i--) if (snaps[i].t <= head) { a = snaps[i]; b = snaps[min(snaps.length - 1, i + 1)]; break; } const k = b.t > a.t ? max(0, min(1, (head - a.t) / (b.t - a.t))) : 1;
    for (const kind of ['dead', 'guests']) { const was = new Map(a[kind].map(q => [q[0], q])), S = seen[kind], out = []; for (const q of b[kind]) { const p = was.get(q[0]) || q, x = p[1] + (q[1] - p[1]) * k, y = p[2] + (q[2] - p[2]) * k; let o = S.get(q[0]); const to = kind === 'dead' ? q[3] : hypot(q[1] - p[1], q[2] - p[2]) > .03 ? atan2(q[2] - p[2], q[1] - p[1]) : o?.stood > .3 ? -PI / 2 : o?.a ?? PI; if (!o) S.set(q[0], o = { id: q[0], a: to, walk: 0, stood: 0, x, y }); const v = hypot(x - o.x, y - o.y); o.walk += v; o.v = v / max(dt, .001); o.stood = v > .002 ? 0 : o.stood + dt; o.x = x; o.y = y; o.a = turn(o.a, to, min(1, dt * 9)); o.q = q; o.on = head; out.push(o); } for (const [id, o] of S) if (o.on !== head) S.delete(id); W[kind] = out; }
    b.p.forEach((q, i) => { const p = a.p[i] || q, o = W.team[i] ||= { x: q[0], y: q[1], a: q[2], walk: 0 }, x0 = o.x, y0 = o.y; if (i !== mine) { o.x = p[0] + (q[0] - p[0]) * k; o.y = p[1] + (q[1] - p[1]) * k; if (hypot(q[0] - p[0], q[1] - p[1]) > 3) { o.x = q[0]; o.y = q[1]; } o.a = turn(o.a, q[2], min(1, dt * 12)); o.moving = !!q[5]; o.walk += min(.5, hypot(o.x - x0, o.y - y0)); } const n = f.p[i] || q; o.hp = n[3]; o.down = n[4]; o.bag = n[6]; o.back = n[7]; o.built = n[8]; }); W.team.length = f.p.length;
    if (mine >= 0 && me.ready && f.p[mine]) own(dt, f); const now = performance.now(), hits = fx.filter(e => e.t <= head + .02 || now - e.at > 350); if (hits.length) fx = fx.filter(e => !hits.includes(e)); return hits.map(h => h.e);
  };
  function own(dt, f) {
    const q = f.p[mine], o = W.team[mine], still = f.h || view.winner || q[4]; let { x, y } = W.stick, l = hypot(x, y); if (l > 1) { x /= l; y /= l; l = 1; } const x0 = me.x, y0 = me.y; me.moving = false;
    if (q[4]) { me.x += (q[0] - me.x) * min(1, dt * 8); me.y += (q[1] - me.y) * min(1, dt * 8); }
    if (!still) for (let left = dt; left > 1e-6;) { const d = min(left, 1 / 60); left -= d; if (l > .12) { me.a = turn(me.a, atan2(y, x), min(1, d * 14)); me.x += x * RUN * d; me.y += y * RUN * d; me.moving = true; } settle(me, BODY, f.walls, f.own, true); }
    const now = performance.now(); trail.push([now, me.x, me.y]); while (trail.length && now - trail[0][0] > 1200) trail.shift(); const off = min(...trail.map(([, a, b]) => hypot(a - q[0], b - q[1]))); // the server only disagrees when it did not believe a step
    if (off > 6) { me.x = q[0]; me.y = q[1]; trail = []; } else if (off > .9) { me.x += (q[0] - me.x) * min(1, dt * 7); me.y += (q[1] - me.y) * min(1, dt * 7); }
    if (now - sent > 90) { sent = now; say({ t: 'in', x: +me.x.toFixed(3), y: +me.y.toFixed(3), a: +me.a.toFixed(2), ...(W.hold() && { h: 1 }), ...(W.loading() && { l: 1 }) }); }
    if (o) { o.walk += min(.5, hypot(me.x - x0, me.y - y0)); Object.assign(o, { x: me.x, y: me.y, a: me.a, moving: me.moving }); }
  }
  return W;
}
// What would help most right now: one short sentence and the place. Only a hint, nobody has to.
export function goal(f, me, bag = '', cap = CAP, built = '') {
  const n = k => [...bag].filter(x => x === k).length, full = bag.length >= cap, near = l => l.reduce((a, b) => (hypot(a.x - me.x, a.y - me.y) <= hypot(b.x - me.x, b.y - me.y) ? a : b)), stove = f.own.ihawan && f.g2[0] < f.g[0] ? SPOT.grill2 : SPOT.grill;
  if (f.ph === 'night') { const i = f.walls.findIndex((h, i) => h >= 0 && h < hpOf(i, f.own) * .6); return i >= 0 && f.wood ? { text: 'Stand still by the damaged fence to mend it', x: WALLS[i].x * .84, y: WALLS[i].y * .84 } : { text: 'Keep the dead away from the fire', x: 0, y: 0 }; }
  const trees = TREES.filter((_, i) => f.trees[i]), bare = !f.own.bakod && f.left < 90, left = k => costOf(k, f.own) - (f.paid[k] || 0);
  if (f.ph === 'lost') return null;
  // First what matters most, then what guards tonight's side, and always something you can pay in full
  const can = k => k !== built && (f.own[k] || 0) < (CORE.includes(k) ? 1 : 2) && costOf(k, f.own) && (TILES[k].of === 'wood' ? f.wood + n('w') - (k === 'bakod' ? 0 : 10) : f.money) >= left(k), all = Object.keys(TILES).filter(can), ready = all.find(k => CORE.includes(k)) || all.find(k => !f.own[k] && f.sides?.includes(TILES[k].side)) || all.find(k => !f.own[k]) || all[0];
  if (ready) { const T = TILES[ready], at = hypot(T.x - me.x, T.y - me.y) < reachOf(ready), up = f.own[ready]; return { text: at ? `Stand still: ${T.name} is being built` : up ? `You can make ${T.name} stronger. Go to its square` : `You can build ${T.name}. Go to its square`, x: T.x, y: T.y }; }
  if (bare && trees.length && !full && !n('p')) return { text: 'The north side is open. Chop wood for Bakod', ...near(trees) };
  if (n('p')) return { text: 'Bring the food to the counter', x: SPOT.counter.x, y: SPOT.counter.y }; if (n('f') && (full || hypot(me.x - POND.x, me.y - POND.y) > 5.5)) return { text: 'Put the fish on the grill', x: stove.x, y: stove.y + 1.2 }; if (n('w') && full) return { text: 'Bring the wood to the fire', x: 0, y: 1.2 };
  if (f.cash >= 15) return { text: 'Pick up the money', x: SPOT.cash.x, y: SPOT.cash.y }; const out = f.g[1] >= 4 ? SPOT.grill : f.g2[1] >= 4 ? SPOT.grill2 : null; if (out && !bag) return { text: 'Take the grilled fish', x: out.x, y: out.y + 1.2 };
  if (trees.length && (n('w') || (!n('f') && (!f.own.bakod || f.wood < 8) && f.g[0] > 5))) return { text: 'Chop wood for the fence', ...near(trees) };
  return { text: 'Catch fish at the pond', x: POND.x + POND.a + .7, y: POND.y };
}
