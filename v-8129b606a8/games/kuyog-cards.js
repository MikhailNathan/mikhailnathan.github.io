/* Kuyog: what a card really changes, from what to what, and what is coming from outside the screen. No page needed, so the tests can run it. */
import { WEAPONS, PASSIVES, TAGS, FOES, MAXW, MAXP, more, statsOf, weaponOf, setsOf } from '../shared/kuyog.js';
const { min, max, round, hypot, atan2, cos, sin, abs, PI } = Math, one = x => String(round(x * 10) / 10), m = x => `${one(x)} m`;
const COUNT = { itak: 'Blades', molotov: 'Bottles', laser: 'Beams', kandila: 'Candles', santelmo: 'Flames', riple: 'Bullets', tesla: 'Shocks', trumpo: 'Tops', kwitis: 'Rockets', lambat: 'Nets' };
// Up to `most` lines [what, before, after]. l: the level the card gives. before is null for something new.
export function changes(k, l, gear, up = {}, most = 3) {
  if (PASSIVES[k]) {
    const at = n => statsOf({ w: {}, p: n ? { [k]: n } : {} }, k === 'puso' ? up : {}), a = at(l - 1), b = at(l), pc = x => `+${round((x - 1) * 100)}%`, base = at(0);
    const [name, f] = { bilang: ['Extra pieces', s => `+${s.n}`], bilis: ['Attack speed', s => pc(s.fast)], laki: ['Reach', s => pc(s.area)], tagal: ['Lasting time', s => pc(s.last)], lakas: ['Damage', s => pc(s.dmg)], takbo: ['Running speed', s => pc(s.run / base.run)], magnet: ['Pick-up distance', s => pc(s.reach / base.reach)], puso: ['Your health', s => String(s.hp)], swerte: ['Double hits', s => `${round(s.crit * 100)}%`], kalasag: ['Hurt you take', s => (s.armor === 1 ? 'all' : `-${round((1 - s.armor) * 100)}%`)] }[k];
    return [[name, f(a), f(b)]];
  }
  const w = WEAPONS[k]; if (!w || !gear.w[k]) return []; const next = { w: { ...gear.w, [k]: l }, p: gear.p }, a = weaponOf(k, gear, statsOf(gear, up)), b = weaponOf(k, next, statsOf(next, up)), out = [], add = (name, x, y) => { if (x !== y) out.push([name, x, y]); };
  if (COUNT[k]) add(COUNT[k], String(a.n), String(b.n)); if (w.jumps) add(k === 'riple' ? 'Goes through' : 'Jumps', String(a.jumps), String(b.jumps)); add('Damage', String(round(a.dmg)), String(round(b.dmg))); if (w.area) add('Reach', m(a.area), m(b.area)); add('Fires every', `${one(a.cd)} s`, `${one(b.cd)} s`); return out.slice(0, most);
}
// The line below a card: what it goes together with. `good`: it fits what you already have.
export function match(k, l, gear) {
  const w = WEAPONS[k], T = w || PASSIVES[k]; if (!T || l > MAXW && w) return null; const n = setsOf(gear)[T.tag] || 0, own = w ? gear.w[k] : gear.p[k], t = TAGS[T.tag];
  if (w && gear.p[w.with]) return { good: true, with: w.with, text: `Goes with your ${PASSIVES[w.with].name}` }; const x = !w && Object.keys(gear.w).find(x => WEAPONS[x].with === k); if (x) return gear.w[x] === MAXW + 1 && l <= MAXP && more(gear) ? { good: true, with: x, text: l === MAXP ? `Unlocks the final form of ${WEAPONS[x].big}` : `At level ${MAXP}: final form of ${WEAPONS[x].big}` } : { good: true, with: x, text: own ? `Goes with your ${WEAPONS[x].name}` : `Completes your ${WEAPONS[x].name}` };
  if (!own && (n === 1 || n === 3)) return { good: true, text: `${n + 1} ${t.name}: ${n === 1 ? t.two : t.four}` }; return w ? { with: w.with, text: `Pairs with ${PASSIVES[w.with].name}` } : null;
}
// Arrows at the edge: what is outside the picture and matters. on(x, y): is that place in the picture? Returns [{ id, kind, text, x, y, bad }], the worst first.
export function threats(things, my, on, { boss, bossAt, hurt = false } = {}) {
  const out = [], far = Array.from({ length: 8 }, () => ({ n: 0, x: 0, y: 0 })); let big = false;
  for (const o of things) {
    const F = FOES[o.k]; if (!F && o.k !== 'chest' && !(hurt && o.k === 'food') || on(o.x, o.y)) { if (F?.boss) big = true; continue; }
    if (F?.boss) { big = true; out.push({ id: 'boss', kind: 'boss', text: 'Boss', x: o.x, y: o.y, bad: 4 }); } else if (o.k === 'ginang') { if (o.flag & 8) out.push({ id: 'g' + o.id, kind: 'lady', text: 'After you', x: o.x, y: o.y, bad: 3 }); }
    else if (F && o.flag & 1) out.push({ id: 'e' + o.id, kind: 'elite', text: 'Big one', x: o.x, y: o.y, bad: 2 }); else if (F) { const s = far[round(atan2(o.y - my.y, o.x - my.x) / PI * 4 + 8) % 8]; s.n++; s.x += o.x; s.y += o.y; }
    else out.push({ id: o.k + o.id, kind: o.k, text: o.k === 'chest' ? 'Chest' : 'Food', x: o.x, y: o.y, bad: 0, d: hypot(o.x - my.x, o.y - my.y) });
  }
  if (boss && !big && bossAt && !on(...bossAt)) out.push({ id: 'boss', kind: 'boss', text: 'Boss', x: bossAt[0], y: bossAt[1], bad: 4 });
  far.map((s, i) => ({ ...s, i })).filter(s => s.n >= 6).sort((a, b) => b.n - a.n).slice(0, 2).forEach(s => out.push({ id: 's' + s.i, kind: 'swarm', text: 'Many', x: s.x / s.n, y: s.y / s.n, bad: 1 }));
  const food = out.filter(o => o.kind === 'food').sort((a, b) => a.d - b.d).slice(1); return out.filter(o => !food.includes(o)).sort((a, b) => b.bad - a.bad).slice(0, 5);
}
// Where the line from the middle (cx, cy) to (x, y) leaves the box: that is where the arrow stands. Returns [x, y, angle].
export function border(x, y, cx, cy, [l, t, r, b]) { const dx = x - cx, dy = y - cy, a = atan2(dy, dx), k = min(abs(cos(a)) < 1e-6 ? 1e9 : ((cos(a) > 0 ? r : l) - cx) / cos(a), abs(sin(a)) < 1e-6 ? 1e9 : ((sin(a) > 0 ? b : t) - cy) / sin(a)); return [cx + cos(a) * max(0, k), cy + sin(a) * max(0, k), a]; }
// How far a monster that is winding up will come, or its shots, in metres, and how wide: painted on the floor in front of it. The third one: which ways, if more than straight ahead. As in brain() in games/kuyog.js.
export const lane = o => (!(o.flag & 2) ? null : FOES[o.k]?.boss ? [7, 1.4] : { tikbalang: [8.5, .7], tiyanak: [4.4, .5], nars: [8, .32], sigbin: [4.6, .4], pasatsat: [6.4, .5], salamin: [6.5, .26, [-.6, -.3, 0, .3, .6]], tiktik: [6.5, .3, [-.36, 0, .36]], pugot: [3.2, .26, Array.from({ length: 10 }, (_, i) => (i + .5) / 10 * PI * 2)] }[o.k] || null);
/* The colours of every weapon: as it is, as its big version and as its final form. */
export const GLOW = {
  kidlat: ['#8ab8ff', '#b45cff', '#ffc62e'], tesla: ['#8ab8ff', '#3affc8', '#ff4fd0'], laser: ['#ff2038', '#ff8a1c', '#24d4ff'],
  molotov: ['#ff7a24', '#3f8cff', '#c04aff'], gasolina: ['#ff7a24', '#3f8cff', '#c04aff'], buga: ['#ff6a1c', '#3f8cff', '#c04aff'],
  lagari: ['#c8ccd0', '#ffb02e', '#ff3a24'], itak: ['#ffd9a0', '#ffc23a', '#ff5a24'], riple: ['#ff9a3a', '#3ae0ff', '#ff4fd0'],
  kandila: ['#ffb060', '#fff0b0', '#58b4ff'], asin: ['#f2f0e8', '#ffd45a', '#7af0ff'], santelmo: ['#5ad0ff', '#6aff7a', '#d05aff'],
  trumpo: ['#e0a050', '#ffc23a', '#ff5a8a'], kwitis: ['#ff9a5a', '#ffd45a', '#6affb0'], gangsa: ['#d8a040', '#ffc25a', '#5af0d8'], lambat: ['#8ab8ff', '#4affc0', '#c07aff'],
};
