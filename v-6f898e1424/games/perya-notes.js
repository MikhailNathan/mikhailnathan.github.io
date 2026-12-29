// What the things on Perya's board are: point at one with the mouse, or tap or hold it. This only reads, it never moves or uses anything.
import { board, far, BIG, ITEMS, SPACES, FEW, BAG } from '../shared/perya-board.js';
const { abs, min, max, hypot } = Math, n1 = (n, w) => `${n} ${w}${n === 1 ? '' : 's'}`;
/* Everything there is to point at, the small things on top first: { id, is, x, y, z, r: how wide around, h: how high }. places: the stores, tents and stops beside the spaces, which only the 3D view has. */
export function spots(W, v, places = []) {
  const b = v.b, M = board(b.map), l = []; W.people.forEach(p => { if (p.x < 90) l.push({ id: 'who' + p.id, is: 'who', p: p.id, x: p.x, y: p.y, z: p.z, r: .55, h: 2 }); });
  if (W.tala) l.push({ id: 'tala', is: 'tala', x: W.tala[0], y: W.tala[1], z: W.tala[2] + .75, r: .6, h: 1.1 }); for (const t of b.traps) { const s = M.spaces[t.n]; l.push({ id: 'trap' + t.n, is: 'trap', by: t.by, x: s.x + .38, y: s.y + .32, z: s.z + .1, r: .3, h: .3 }); }
  M.spaces.forEach((s, i) => l.push({ id: 'space' + i, is: 'space', i, x: s.x, y: s.y, z: s.z + .16, r: .7, h: 0 })); for (const o of places) l.push({ ...o, id: 'by' + o.i, is: 'space' }); M.stand.forEach(([k, x, y, r, h], i) => l.push({ id: 'big' + i, is: 'big', k, x, y, z: 0, r: r * .9, h })); return l;
}
// The one under a point of the screen. reach: how far beside it a finger may be.
export function pick(list, project, px, py, reach = 0) {
  let near = null, d = reach; for (const o of list) { const [x, y] = project(o.x, o.y, o.z), r = abs(project(o.x + o.r, o.y, o.z)[0] - x); if (o.h) { const top = project(o.x, o.y, o.z + o.h)[1]; if (abs(px - x) <= r && py >= top && py <= y + r * .4) return o; } else { const k = hypot((px - x) / r, (py - y) / (r * .8)); if (k <= 1) return o; const far = hypot(px - x, py - y) - r; if (far < d) { d = far; near = o; } } } return near;
}
// Where its note goes: [x, top, bottom] on the screen.
export const edge = (o, project) => { const [x, y] = project(o.x, o.y, o.z), r = abs(project(o.x + o.r, o.y, o.z)[0] - x); return [x, o.h ? project(o.x, o.y, o.z + o.h)[1] : y - r * .8, y + r * .8]; };

const SAY = { b: () => 'You get 3 coins.', T: () => 'You get 3 coins.', r: (M, b) => (b.kind ? 'You lose a few coins, or an item.' : 'You lose coins or an item, or you give coins to whoever is last.'), i: () => `You get an item. Your bag holds ${BAG}.`, s: () => 'You can buy an item here as you walk by.', g: M => `${M.ride} takes you to the other ⇄ space.`, k: (M, b) => (b.kind ? 'You lose a few coins, or an item.' : 'He takes some of your coins, or even a tala.'), w: (M, b) => (b.kind ? 'You swap places or bags with somebody.' : 'You swap places, coins or bags with somebody.') };
/* { title, icon, color, lines }. Two short lines: what it is, and what happens. names: (player) => the name to show. */
export function note(o, v, me, name) {
  const b = v.b, M = board(b.map), seat = b.pos[me] !== undefined, way = i => { if (!seat) return ''; const n = far(M, b.pos[me], i, b.wet); return n === 0 ? 'You are here.' : n < 99 ? `${n1(n, 'space')} ahead of you.` : ''; }, items = p => (b.bag[p] || []).map(k => `${ITEMS[k].icon} ${ITEMS[k].name}`).join(', '), cost = `It costs ${b.price} coins, then it moves.`;
  if (o.is === 'who') return { title: name(o.p), icon: '', who: o.p, lines: [`★ ${b.tala[o.p]} tala, ${n1(b.coins[o.p], 'coin')}. ${items(o.p) ? '' : 'No items.'}`.trim(), items(o.p), b.slow.includes(o.p) ? 'Rolls the slow dice next.' : ''] };
  if (o.is === 'tala') return { title: 'Tala', icon: '★', color: '#c98a00', lines: [`The most tala win. ${cost}`, b.star === null ? '' : way(b.star)] }; if (o.is === 'coins') return { title: 'Coins', icon: '●', color: '#c98a00', lines: [`${b.price} coins buy a tala, a few buy an item.`, 'With as many tala, more coins win.'] };
  if (o.is === 'trap') return { title: 'Coin trap', icon: ITEMS.patibong.icon, lines: [o.by === me ? 'Yours. Whoever else walks past pays you 10 coins.' : `Set by ${name(o.by)}. Whoever walks past pays 10 coins.`] }; if (o.is === 'item') return { title: ITEMS[o.k].name, icon: ITEMS[o.k].icon, lines: [ITEMS[o.k].text] };
  if (o.is === 'round') return { title: `Round ${v.round} of ${b.most}`, icon: '', lines: ['Everybody rolls once, then comes a minigame.', `In the last ${FEW} rounds coins count double.`] }; if (o.is === 'big') return { title: BIG[o.k][2], icon: '', lines: [BIG[o.k][3]] };
  const s = M.spaces[o.i], k = s.k, twice = b.late && 'bT'.includes(k); return { title: SPACES[k][0], icon: SPACES[k][1], color: SPACES[k][2], lines: [twice ? 'You get 6 coins, twice the usual.' : SAY[k](M, b), s.low ? (b.wet ? 'Closed, the tide is high.' : 'High tide closes this path.') : '', o.i === b.star ? `The tala is here. ${cost}` : '', way(o.i)] };
}
