// The poker table of Casa Suwerte: five places for the board, a deck, a button that goes round, two cards and a bet for everybody, and the pots. What is dealt and who wins is told by the server; here it slides, lies and turns.
//   places(a, tall): where somebody's cards, bet and button lie. On a wide screen in front of their chair, on a phone in two rows above the board, in the same order round the table, so everybody stays in the picture.
import * as T from '../vendor/three.module.js';
import { V, mesh, std, sin, cos, PI, min, abs, clamp, once } from './kit.js';
import { canvas, texture } from './art.js';
import { makeCard } from './character.js';
import { Cards, Caps, Weld, MAT, ring, spot, FONT, PX, X, Z, A, B, CW, CH } from './casa-kit.js';
import { change } from '../shared/casa.js';
const DECK = V(.12, .05, -.62), SIDE = V(.88, 0, .4), TRAY = V(-.8, .02, -.5), DEG = 180 / PI;
const WIDE = { board: { z: -.02, s: 1.25, gap: .285 }, mine: { x: 0, z: .77, s: 1.42, gap: .3 }, bet: V(0, 0, .4), button: V(-.5, 0, .7), pot: (i, n) => V((n > 1 ? -.36 : -.2) + i * .34, 0, -.36), others: .95 }, TALL = { board: { z: .39, s: 1.45, gap: .32 }, mine: { x: 0, z: .89, s: 1.6, gap: .335 }, bet: V(-.6, 0, .84), button: V(-.8, 0, .66), pot: i => V(.56 + (i % 2) * .21, 0, .84 + (i > 1 ? .16 : 0)), others: .78 };
const CELL = { 150: [1, -.56], 122: [2, -.56], 82: [2, -.13], 58: [1, -.13] }; // on a phone: column from the middle, row
export function places(a, tall) {
  if (tall) { const d = Math.round(a * DEG), [c, z] = CELL[abs(d)] || [1, -.17], x = (d < 0 ? -1 : 1) * (c - .5) * .48; return { cards: V(x - .065, 0, z), bet: V(x + .18, 0, z + .05), button: V(x + .18, 0, z - .1), tag: V(x, .01, z + .2), turn: 0 }; }
  const near = { 150: [[.62, -.55], [.68, -.26], [.98, -.64]], 122: [[1.16, -.33], [.98, -.1], [1.44, -.13]] }[Math.round(abs(a) * DEG)]; if (near) { const at = ([x, z]) => V(a < 0 ? -x : x, 0, z); return { cards: at(near[0]), bet: at(near[1]), button: at(near[2]), turn: 0 }; } // beside the dealer
  const p = spot(a, .75), q = spot(a, abs(a) < .7 ? .46 : .53), s = a > 0 ? 1 : -1; return { cards: p, bet: q, button: spot(a + (abs(a) < .7 ? s : -s) * .24, .66), turn: clamp(-a * .16, -.24, .24) };
}
const frames = () => once('pkFrames', () => std('#ffffff', 1, { transparent: true, depthWrite: false, map: texture(canvas(1480, 340, g => { g.strokeStyle = '#d9bd80'; g.fillStyle = '#d9bd80'; g.lineWidth = 5; g.textAlign = 'center'; g.textBaseline = 'middle'; g.font = `800 40px ${FONT}`; ['FLOP', 'FLOP', 'FLOP', 'TURN', 'RIVER'].forEach((t, i) => { const x = 740 + (i - 2) * 285; g.globalAlpha = .8; g.beginPath(); g.roundRect(x - 122, 5, 244, 330, 18); g.stroke(); g.globalAlpha = .55; g.fillText(t, x, 172); }); })) }));
export class Table {
  static config = { cloth: '#23364a', leather: '#43261c', who: { animal: 'dachshund', outfit: 'vest', jacket: '#8a5a1f', hat: 'none', glasses: 'none', specs: 'round', neck: 'bow' }, wide: [2.5, 2.4, 1.06, -.2, 50], tall: [4.15, 1.5, .8, -.34, 69] };
  static print(g) { g.strokeStyle = '#c9a86a'; for (const [k, w, o] of [[.9, 5, .8], [.875, 2, .5]]) { g.lineWidth = w; g.globalAlpha = o; g.beginPath(); for (let i = 0; i <= 90; i++) { const a = -1.98 + 3.96 * i / 90; g[i ? 'lineTo' : 'moveTo'](X(sin(a) * A * k), Z(cos(a) * B * k)); } g.stroke(); } g.globalAlpha = 1; void PX; }
  constructor(group, kit) {
    this.kit = kit; this.g = group; this.at = {}; this.had = {}; this.rings = {}; this.cards = new Cards(group, { calm: kit.calm, turned: kit.turned, shoe: DECK.clone().setY(.07), tray: TRAY.clone(), dealt: to => kit.work('deal', to, .3) }); this.caps = new Caps(group, { calm: kit.calm });
    const w = new Weld(), deck = this.deck = new T.Group(); group.add(deck); for (let i = 0; i < 6; i++) w.box(MAT.paint(), CW, .007, CH, sin(i * 4) * .002, .004 + i * .0075, 0, { c: i % 2 ? '#a69b88' : '#8f8574', edge: 0 }); w.into(deck); const top = makeCard(null, CW, CH); top.position.y = .05; top.rotation.set(-PI / 2, 0, 0); top.rotateY(PI); deck.add(top);
    const p = new T.PlaneGeometry(1.48, .34); p.rotateX(-PI / 2); this.frames = mesh(p, frames(), group, V(0, .0005, 0)); this.frames.castShadow = false;
    const D = canvas(128, 128, g => { g.fillStyle = '#f4ecd8'; g.fillRect(0, 0, 128, 128); g.strokeStyle = '#7d2036'; g.lineWidth = 6; g.beginPath(); g.arc(64, 64, 52, 0, 7); g.stroke(); g.fillStyle = '#7d2036'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.font = `800 25px ${FONT}`; g.fillText('DEALER', 64, 66); }), face = std('#d8d2c6', .4, { map: texture(D) }), side = std('#d8cba8', .4), c = new T.CylinderGeometry(.074, .076, .02, 48);
    this.button = mesh(c, [side, face, side], group, V(0, .012, -.3)); this.button.visible = false; this.button.rotation.y = PI / 2; this.goal = V(); this.home = null;
  }
  // The place of somebody. Who gets up in the middle of a hand is remembered, so their caps stay where they lay.
  place(p, tall) { if (this.kit.front(p)) { const L = tall ? TALL : WIDE; return (this.at[p] = { me: true, cards: V(L.mine.x, 0, L.mine.z), bet: L.bet, button: L.button, turn: 0 }); } const a = this.kit.spotOf(p); if (a !== undefined) return (this.at[p] = places(a, tall)); return this.at[p]; }
  show(all, me, first) {
    const v = all.pk, { cards, caps, kit } = this, tall = kit.tall(), L = tall ? TALL : WIDE, calm = kit.calm || first, id = v.round, who = v.who || []; cards.calm = caps.calm = calm; cards.begin(); caps.begin(); const deck = tall ? SIDE : DECK; this.deck.position.set(deck.x, 0, deck.z); this.deck.scale.setScalar(tall ? .6 : 1); cards.shoe.set(deck.x, .07, deck.z); this.frames.position.z = L.board.z; this.frames.scale.set(L.board.gap / .285, 1, L.board.s / 1.25);
    const many = ((v.phase === 'pay' ? v.res : v.pots) || []).length, pot = i => L.pot(i, many), bank = pot(0);
    (v.board || []).forEach((c, i) => { const last = i === v.board.length - 1, late = i > 2 && last || v.hot; cards.lay(`${id}:b:${i}`, c, V((i - 2) * L.board.gap, .007, L.board.z), 0, { scale: L.board.s, slow: !late ? 0 : c < 0 ? (last ? 2 : 0) : v.hot && i === 4 ? 3 : 2 }); if (c >= 0 && this.known(`${id}:b:${i}`) === false && this.told !== `${id}:${i}`) { this.told = `${id}:${i}`; kit.work('turn', V((i - 2) * L.board.gap, 0, L.board.z), .7); } });
    for (const p of who) {
      const at = this.place(p, tall); if (!at) continue; const list = v.cards[p] || [], open = v.shown.includes(p) || !!v.turned?.includes(p), mine = at.me, s = mine ? L.mine.s : open ? (tall ? 1.15 : 1.25) : L.others, gap = mine ? L.mine.gap : open ? CW * s * 1.02 : CW * s * .55;
      list.forEach((c, i) => { const o = (i - .5) * gap, t = mine ? 0 : at.turn; cards.lay(`${id}:${p}:${i}`, c, V(at.cards.x + cos(t) * o, .007 + i * .0025, at.cards.z - sin(t) * o + (tall && open && !mine && at.cards.z < -.4 ? .04 : 0)), t, { scale: s }); });
      const n = v.bets[p] || 0, less = n && n < (this.had[p] || 0); caps.set(`b:${id}:${p}`, change(n), at.bet.x, at.bet.z, { from: kit.home(p), to: less ? kit.home(p) : bank }); this.had[p] = n; if (n && !tall) kit.pin(`bet:${p}`, V(at.bet.x, .05, at.bet.z - .03), mine ? 'right' : 'up'); else if (n && mine) kit.pin(`bet:${p}`, V(at.bet.x, .02, at.bet.z + .09), 'mid');
    }
    // the pots; when somebody has won, their share lies in front of them, and then goes to their place
    if (v.phase === 'pay') v.res.forEach((t, i) => { for (const [p, n] of Object.entries(t.got)) { const at = this.at[p]; if (!at || !n) continue; const q = V(at.bet.x + (tall ? 0 : (i % 3) * .14 * (at.bet.x > 0 ? -1 : 1)), 0, at.bet.z); caps.set(`w:${id}:${i}:${p}`, change(n), q.x, q.z, { from: pot(i), to: kit.home(p), wait: i * .7, y: tall ? i * .06 : 0 }); } });
    else (v.pots || []).forEach((t, i) => { if (!t.n) return; const q = pot(i); caps.set(`pot:${id}:${i}`, change(t.n), q.x, q.z, { from: calm ? undefined : q.clone(), wait: .4 }); if (!tall) kit.pin(`pot:${i}`, V(q.x + .075, .03, q.z), 'right'); else if (!i) kit.pin('pot:0', V(L.pot(0).x + .1, .02, L.pot(0).z + .12), 'mid'); });
    if (v.phase === 'pay' && this.paid !== id) { this.paid = id; if (!first) for (const p of Object.keys(v.won)) { const at = this.at[p]; if (at) kit.work('pay', at.bet, .8); if (!kit.front(p) && v.shown.length) kit.play(p, 'cheer'); } }
    // names and stacks: over the heads on a wide screen, at the cards on a phone
    if (tall) for (const p of v.sits || []) if (!kit.front(p)) { const at = this.place(p, true); const big = v.shown?.includes(p) || v.turned?.includes(p); if (at?.tag) kit.pin(`who:${p}`, big ? V(at.tag.x, at.tag.y, at.tag.z + (at.cards.z < -.4 && v.sits.length < 4 ? .13 : .06)) : at.tag, 'mid'); }
    if (tall && (v.shown?.length || v.turned?.length)) this.button.visible = false; /* the hand is over, and here the open cards need the room */ else if (v.btn && this.at[v.btn]) { this.goal.copy(this.at[v.btn].button).setY(.012); if (!this.home || calm) this.button.position.copy(this.goal); this.home = true; this.button.visible = true; } else if (!v.btn && this.home && !this.at[this.last]) this.button.visible = false; if (v.btn) this.last = v.btn;
    for (const p in this.rings) this.rings[p].userData.on = 0; if (v.turn && this.at[v.turn]) { const m = kit.front(v.turn), r = (this.rings[m ? 'me' : 'they'] ??= ring(this.g, .09, .106)), at = this.at[v.turn].bet; r.position.set(at.x, .003, at.z); r.userData.on = m ? .95 : .7; r.userData.left = m && v.left !== null ? v.left / 1000 : null; }
    cards.end(); caps.end(); cards.calm = caps.calm = kit.calm;
  }
  tick(dt) {
    this.cards.tick(dt); this.caps.tick(dt); if (this.button.visible && !this.kit.calm) { const d = this.button.position.distanceTo(this.goal); if (d > .001) this.button.position.lerp(this.goal, min(1, dt * 3)); }
    for (const r of Object.values(this.rings)) { const u = r.userData; r.material.opacity += ((u.on || 0) - r.material.opacity) * min(1, dt * 5); r.visible = r.material.opacity > .01; if (u.left != null) { u.left -= dt; r.share(clamp(u.left / 15, 0, 1)); } else r.share(1); }
  }
  known(id) { return this.cards.known(id); }
  cell() { return null; }
}
