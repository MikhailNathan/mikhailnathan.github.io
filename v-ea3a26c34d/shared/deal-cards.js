// The 106-card deck, used by server (rules) and browser (drawing). A card's id is its index here.
import { BOARD, GROUP_COLOR } from './mono-board.js';
export const SETS = { // rent[n-1] = rent with n cards; the last entry is the full set
  brown: { name: 'Brown', v: 1, rent: [1, 2] }, sky: { name: 'Sky', v: 1, rent: [1, 2, 3] }, pink: { name: 'Pink', v: 2, rent: [1, 2, 4] },
  orange: { name: 'Orange', v: 2, rent: [1, 3, 5] }, red: { name: 'Red', v: 3, rent: [2, 3, 6] }, yellow: { name: 'Yellow', v: 3, rent: [2, 4, 6] },
  green: { name: 'Green', v: 4, rent: [2, 4, 7] }, blue: { name: 'Blue', v: 4, rent: [3, 8] },
  rail: { name: 'Stations', v: 2, rent: [1, 2, 3, 4] }, util: { name: 'Utilities', v: 2, rent: [1, 2] },
};
for (const k in SETS) SETS[k].hex = GROUP_COLOR[k] || { rail: '#3a4348', util: '#8fa67c' }[k];
export const COLORS = Object.keys(SETS);
export const ACTIONS = {
  passgo: ['Pass Go', '🏁', 'Draw 2 more cards.'], breaker: ['Deal Breaker', '💔', 'Steal a complete set from someone.'],
  no: ['Just Say No', '🙅', 'Cancel an action played against you. Kept in hand until then, and does not use up a play.'],
  sly: ['Sly Deal', '🦊', 'Steal one property that is not in a complete set.'], forced: ['Forced Deal', '🔄', 'Swap one of your properties for one that is not in a complete set.'],
  debt: ['Debt Collector', '🧾', 'Make one player pay you 5M.'], birthday: ["It's My Birthday", '🎂', 'Everyone pays you 2M.'],
  house: ['House', '🏠', 'Add to a complete set: rent +3M. Not on stations or utilities.'], hotel: ['Hotel', '🏨', 'Add to a complete set with a house: rent +4M.'],
  double: ['Double the Rent', '✖️2', 'Play together with a rent card. Uses one play.'],
};
export const CARDS = [];
const add = (n, c) => { while (n--) CARDS.push({ id: CARDS.length, ...c }); };
for (const [n, v] of [[6, 1], [5, 2], [3, 3], [3, 4], [2, 5], [1, 10]]) add(n, { kind: 'money', v, name: v + 'M' });
for (const q of BOARD) { const color = q.group || q.kind; if (q.price) add(1, { kind: 'prop', colors: [color], v: SETS[color].v, name: q.name }); }
for (const [n, a, b, v] of [[1, 'blue', 'green', 4], [1, 'green', 'rail', 4], [1, 'sky', 'rail', 4], [1, 'sky', 'brown', 1], [2, 'pink', 'orange', 2], [2, 'red', 'yellow', 3], [1, 'rail', 'util', 2]])
  add(n, { kind: 'wild', colors: [a, b], v, name: 'Wild' });
add(2, { kind: 'wild', any: true, colors: COLORS, v: 0, name: 'Any colour' });
for (const [act, n, v] of [['breaker', 2, 5], ['no', 3, 4], ['sly', 3, 3], ['forced', 3, 3], ['debt', 3, 3], ['birthday', 3, 2], ['passgo', 10, 1], ['house', 3, 3], ['hotel', 2, 4], ['double', 2, 1]])
  add(n, { kind: 'act', act, v, name: ACTIONS[act][0] });
for (const p of [['blue', 'green'], ['red', 'yellow'], ['pink', 'orange'], ['sky', 'brown'], ['rail', 'util']]) add(2, { kind: 'rent', colors: p, v: 1, name: 'Rent' });
add(3, { kind: 'rent', any: true, colors: COLORS, v: 3, name: 'Any rent' });

/* A set on the table: { color, cards: [ids], house: id|null, hotel: id|null } */
export const isProp = id => ['prop', 'wild'].includes(CARDS[id].kind);
export const real = set => set.cards.some(id => !CARDS[id].any); // "any colour" wilds need a real card next to them
export const full = set => set.cards.length === SETS[set.color].rent.length && real(set);
export const rentOf = set => (real(set) ? SETS[set.color].rent[set.cards.length - 1] + (set.house != null ? 3 : 0) + (set.hotel != null ? 4 : 0) : 0);
export const bestRent = (p, color) => Math.max(0, ...p.sets.filter(s => s.color === color).map(rentOf));
export const worth = ids => ids.reduce((n, id) => n + CARDS[id].v, 0);
export const payable = p => [...p.bank, ...p.sets.flatMap(s => [...s.cards, s.house, s.hotel])].filter(id => id != null && CARDS[id].v);
