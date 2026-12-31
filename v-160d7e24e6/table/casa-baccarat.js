// The baccarat table of Casa Suwerte: two card places, three betting fields, a shoe. Which cards come and who wins is told by the server; here they slide, lie and turn.
//   layout(tall): where everything lies, { hand: { player, banker }, bet: { player, tie, banker }, ... }. On a phone the same places closer together, so the fields stay large enough for a thumb.
import * as T from '../vendor/three.module.js';
import { V, mesh, min, once } from './kit.js';
import { canvas, texture } from './art.js';
import { Cards, Caps, makeShoe, makeDiscards, makeRack, FONT, PX } from './casa-kit.js';
import { change } from '../shared/casa.js';
import { SIDES, RULES, side } from '../shared/casa-boards.js';
const KEYS = Object.keys(SIDES), HANDS = ['player', 'banker'], RACK = V(0, .05, -.66), SMALL = .8, INK = { player: '#1d3a6b', tie: '#174a35', banker: '#6e211f' };
// cards: where their middle lies, their size and how far apart. row: from the far edge of a field to its word, what it pays, the note, the caps of the others (two rows) and your own caps. lean: a word further to the middle, clear of the names at the edge. tag: how far in front of your caps the amount is written (0: beside them).
const LAY = {
  false: { hand: { player: { x: -.47, z: -.2, w: .88, h: .52 }, banker: { x: .47, z: -.2, w: .88, h: .52 } }, bet: { player: { x: -.66, z: .43, w: .78, h: .6 }, tie: { x: 0, z: .43, w: .5, h: .6 }, banker: { x: .66, z: .43, w: .78, h: .6 } }, cards: -.255, size: 1.25, gap: .27, word: .012, lean: 1, shoe: [1.13, -.42], step: .108, font: [84, 46, 36, 56], row: [.08, .175, .24, .3, .39, .52], tag: 0 },
  true: { hand: { player: { x: -.3, z: -.31, w: .585, h: .42 }, banker: { x: .3, z: -.31, w: .585, h: .42 } }, bet: { player: { x: -.4, z: .29, w: .385, h: .74 }, tie: { x: 0, z: .29, w: .385, h: .74 }, banker: { x: .4, z: .29, w: .385, h: .74 } }, cards: -.36, size: 1.02, gap: .185, word: -.15, lean: .6, shoe: [.47, -.635], step: .088, font: [60, 38, 36, 42], row: [.07, .15, .21, .305, .405, .535], tag: .115 },
};
export const layout = tall => LAY[!!tall];
const Z0 = -.56, Z1 = .92, WIDE = 2.2;
const sheet = tall => canvas(WIDE * PX, (Z1 - Z0) * PX, g => {
  const L = layout(tall), X = x => (x + WIDE / 2) * PX, Z = z => (z - Z0) * PX, box = (q, fill, r) => { g.beginPath(); g.roundRect(X(q.x - q.w / 2), Z(q.z - q.h / 2), q.w * PX, q.h * PX, r); g.fillStyle = fill; g.fill(); g.strokeStyle = '#e6cd96'; g.lineWidth = 5; g.stroke(); }, word = (t, x, z, size, c = '#fff2d2') => { g.fillStyle = c; g.font = `800 ${size}px ${FONT}`; g.fillText(t, X(x), Z(z)); };
  g.textAlign = 'center'; g.textBaseline = 'middle';
  for (const k of HANDS) { const q = L.hand[k]; box(q, '#120c1a4d', 20); word(k.toUpperCase(), q.x * L.lean, L.word, L.font[3], '#f0d9a0'); }
  for (const k of KEYS) { const q = L.bet[k], z = q.z - q.h / 2; box(q, INK[k], 26); word(SIDES[k].name, q.x, z + L.row[0], L.font[0]); word(`pays ${SIDES[k].pays} to 1`, q.x, z + L.row[1], L.font[1]); if (k === 'banker') word(tall ? 'with 6: half' : 'a win with 6: half', q.x, z + L.row[2], L.font[2]); }
  if (tall) word('Closest to 9 wins', 0, .8, 44, '#d9bd84');
});
// A thin frame round the card place that won.
const frame = (parent, q) => { const s = new T.Shape(), hole = new T.Path(), r = (p, w, h, c) => { const x = -w / 2, y = -h / 2; p.moveTo(x + c, y); p.lineTo(x + w - c, y); p.quadraticCurveTo(x + w, y, x + w, y + c); p.lineTo(x + w, y + h - c); p.quadraticCurveTo(x + w, y + h, x + w - c, y + h); p.lineTo(x + c, y + h); p.quadraticCurveTo(x, y + h, x, y + h - c); p.lineTo(x, y + c); p.quadraticCurveTo(x, y, x + c, y); }; r(s, q.w + .016, q.h + .016, .04); r(hole, q.w - .012, q.h - .012, .03); s.holes.push(hole); const m = new T.Mesh(new T.ShapeGeometry(s, 8).rotateX(-Math.PI / 2), new T.MeshBasicMaterial({ color: new T.Color('#ffd873').multiplyScalar(.82), transparent: true, opacity: 0, depthWrite: false })); m.position.set(q.x, .003, q.z); m.renderOrder = 2; m.visible = false; parent.add(m); return m; };

export class Table {
  static config = { cloth: '#3a2a50', leather: '#33222c', who: { animal: 'shihtzu', outfit: 'terno', jacket: '#1f6b66', hat: 'gumamela', glasses: 'none', neck: 'none' }, wide: [2.7, 1.9, .93, -.21, 47], tall: [3.24, 1.5, .8, -.36, 56.5] };
  static print() {} // the cloth has two pictures, one for a wide screen and one for a phone: sheet()
  constructor(group, kit) {
    this.kit = kit; this.g = group; const calm = this.calm = kit.calm;
    this.cards = new Cards(group, { calm, turned: kit.turned, shoe: V(1, .1, -.4), tray: V(-1, .07, -.4), dealt: to => kit.work('deal', to, .5) });
    this.mine = new Caps(group, { calm }); this.little = new T.Group(); this.little.scale.setScalar(SMALL); group.add(this.little); this.others = new Caps(this.little, { calm });
    this.shoe = makeShoe(group, 1, -.4); this.tray = makeDiscards(group, -1, -.4); makeRack(group, 0, RACK.z, .58);
    this.sheet = mesh(new T.PlaneGeometry(WIDE, Z1 - Z0), new T.MeshStandardMaterial({ transparent: true, roughness: .97, metalness: 0, color: '#cfc9be', depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2 }), group, V(0, .0005, (Z0 + Z1) / 2), 1, [-Math.PI / 2, 0, 0]); this.sheet.castShadow = false; this.sheet.receiveShadow = true; this.sheet.renderOrder = 1;
    this.frames = {}; for (const up of [false, true]) this.frames[up] = Object.fromEntries(HANDS.map(k => [k, frame(group, LAY[up].hand[k])])); this.seen = {}; this.won = []; this.#turnTo(kit.tall());
  }
  #turnTo(tall) { if (this.up === !!tall) return; this.up = !!tall; const [x, z] = layout(tall).shoe, m = this.sheet.material; m.map = once('casaBaccarat' + this.up, () => { const t = texture(sheet(tall)); t.anisotropy = 8; return t; }); m.needsUpdate = true; this.shoe.position.set(x, 0, z); this.tray.position.set(-x, 0, z); for (const q of [this.shoe, this.tray]) q.scale.setScalar(tall ? .7 : 1); this.cards.shoe.set(x, .1, z); this.cards.tray.set(-x, .07, z); }
  cell(k, tall) { return layout(tall).bet[k] || null; }
  known(id) { return this.cards.known(id); }
  show(v, me, first) {
    const c = v.bc, kit = this.kit; this.last = [v, me]; this.#turnTo(kit.tall()); const L = layout(this.up); this.cards.begin(); this.cards.bolts = c.bolts; this.mine.begin(); this.others.begin();
    for (const k of HANDS) { const l = c[k] || [], q = L.hand[k], gap = L.gap; l.forEach((card, i) => { const id = `${c.round}:${k}:${i}`, to = V(q.x + (i - (l.length - 1) / 2) * (l.length < 3 ? gap * 1.08 : gap), .004 + i * .002, L.cards), last = l.length - 1, next = c.hot && card < 0 && i === last && (k === 'banker' || c.banker[1] >= 0); /* only the card that decides comes slowly */  if (card >= 0 && this.seen[id] === false && !first) kit.work('turn', to, i ? 1 : .6); this.seen[id] = card >= 0; this.cards.lay(id, card, to, 0, { scale: L.size, slow: next ? 2 : 0 }); }); kit.pin(k, V(q.x, .01, q.z - q.h / 2 + .012), 'up'); }
    for (const id in this.seen) if (!id.startsWith(c.round + ':')) delete this.seen[id];
    // the caps: your own in front, a little larger, the others behind them. What a win pays lies down beside your bet, for the others on top of theirs
    const done = c.phase === 'pay', w = done ? side(c.player, c.banker) : null, n0 = {}, away = p => (!kit.front(p) && kit.spotOf(p) === undefined ? RACK : kit.home(p));
    for (const p of Object.keys(c.bets || {}).sort()) for (const k of KEYS) {
      const n = c.bets[p][k]; if (!n) continue; const q = L.bet[k], z0 = q.z - q.h / 2, got = done ? RULES.bc.back(k, n, c) : n, list = c.caps[p]?.[k] || change(n), own = p === me, set = own ? this.mine : this.others, s = own ? 1 : SMALL, S1 = V0 => V(V0.x / s, V0.y / s, V0.z / s); let x, z;
      if (own) { x = q.x - (L.tag ? .066 : .13); z = z0 + L.row[5]; } else { const i = n0[k] = (n0[k] ?? -1) + 1, per = Math.floor((q.w - .01) / L.step); x = q.x + (i % per - (min(per, 7) - 1) / 2) * L.step; z = z0 + L.row[i < per ? 4 : 3]; }
      set.set(`${p}:${k}`, got ? list : [], x / s, z / s, { from: S1(away(p)), to: S1(got ? away(p) : RACK), wait: got ? 0 : .25 });
      if (done && got > n) set.set(`w:${p}:${k}`, change(got - n).slice(0, 8), (x + (own ? .132 : 0)) / s, z / s, { y: own ? 0 : min(6, list.length) * .0205, from: S1(RACK), to: S1(away(p)), wait: .35, tidy: false });
      if (own) kit.pin('my:' + k, L.tag ? V(got > n ? q.x : x, .01, z + L.tag) : V(x + (done && got > n ? .205 : .07), .02, z), L.tag ? 'mid' : 'right');
    }
    this.won = done ? (w === 'tie' ? HANDS : [w]) : []; this.cards.end(); this.mine.end(); this.others.end(); if (first) for (let i = 0; i < 2; i++) { this.cards.tick(9); this.mine.tick(9); this.others.tick(9); }
  }
  tick(dt) {
    if (this.last && this.up !== !!this.kit.tall()) this.show(...this.last, true); this.cards.tick(dt); this.mine.tick(dt); this.others.tick(dt);
    for (const up of [false, true]) for (const k of HANDS) { const m = this.frames[up][k], on = up === this.up && this.won.includes(k) ? .9 : 0, o = m.material; o.opacity = this.calm || up !== this.up ? on : o.opacity + (on - o.opacity) * min(1, dt * 2.5); m.visible = o.opacity > .01; }
  }
}
