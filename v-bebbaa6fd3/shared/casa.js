/* Casa Suwerte: cards, colours and sums that the server, the page and the bots share. No page needed here.
 * The cards themselves are in cards.js. */
export { RANKS, SUITS, rank, suit, red } from './cards.js';
import { rank } from './cards.js';
export const points = c => (rank(c) === 0 ? 11 : Math.min(10, rank(c) + 1));
export function value(cards) { let n = 0, aces = 0; for (const c of cards) if (c >= 0) { n += points(c); if (rank(c) === 0) aces++; } while (n > 21 && aces) { n -= 10; aces--; } return { n, soft: aces > 0 }; }
export const natural = cards => cards.length === 2 && cards.every(c => c >= 0) && value(cards).n === 21;
export const HANDS = 4, canSplit = (h, n = 1) => n < HANDS && h.cards.length === 2 && points(h.cards[0]) === points(h.cards[1]) && !(h.split && rank(h.cards[0]) === 0), canDouble = h => h.cards.length === 2 && !(h.split && rank(h.cards[0]) === 0);
/* The Color Game: six colours, each also with a shape of its own, three dice. */
export const COLORS = { pula: ['Red', '#d23b2e'], dilaw: ['Yellow', '#f0b91f'], berde: ['Green', '#2f9a55'], asul: ['Blue', '#2c6fd0'], rosas: ['Pink', '#e673a8'], puti: ['White', '#f4efe2'] }, KEYS = Object.keys(COLORS);
export const SHAPES = { pula: 'M50 14 86 80H14Z', dilaw: 'M50 10 61 38 92 39 67 58 76 88 50 70 24 88 33 58 8 39 39 38Z', berde: 'M20 20H80V80H20Z', asul: 'M50 14A36 36 0 1 1 49.9 14Z', rosas: 'M50 86C8 56 10 20 34 20 44 20 50 30 50 36 50 30 56 20 66 20 90 20 92 56 50 86Z', puti: 'M50 10 88 50 50 90 12 50Z' };
export const CHIPS = [10, 20, 50, 100, 500, 1000], MOST = 0, TOP = 1e9; // MOST: the highest bet in one round, 0 is no limit. TOP: what a table can hold at all, so that every sum stays exact
export const mostOf = n => n || TOP;
/* Every cap that can lie on a table, with its colour. You bet with CHIPS; the small ones and those above 1000 only come when an amount is changed, so that a stack stays low and still counts exactly. */
export const CAPS = { 1: '#8d8478', 5: '#d9c9a0', 10: '#2f8a58', 20: '#2f6fb0', 50: '#c8402f', 100: '#6a4585', 500: '#26262e', 1000: '#d2801c', 5000: '#ad3f79', 10000: '#2b8f98', 50000: '#7b4a2a', 100000: '#5d7a24', 500000: '#3d3a8c', 1e6: '#a8841c', 5e6: '#7a1f2b', 1e7: '#17564a', 5e7: '#8d4fb0', 1e8: '#1d5f8f', 5e8: '#9a5a10', 1e9: '#111111' }, WORTH = Object.keys(CAPS).map(Number).sort((a, b) => b - a);
export const short = n => (n >= 1e9 ? `${n / 1e9}B` : n >= 1e6 ? `${n / 1e6}M` : n >= 5000 ? `${n / 1000}K` : `${n}`); // what stands on a cap
export const total = caps => (caps || []).reduce((a, b) => a + b, 0);
export function change(n) { const o = []; n = Math.floor(n || 0); for (const w of WORTH) while (n >= w && o.length < 200) { n -= w; o.push(w); } return o; } // the fewest caps for an amount
export const stack = caps => { if (caps.length <= 6) return caps; const l = change(total(caps)); return l.length > 10 ? l.slice(0, 10) : l; }; // what you see there: the caps you put down, changed for larger ones when the stack gets too high to read. Of a very long row only the ten largest; the number beside it is always exact
/* The odds, worked out and not guessed. Color Game: of the 216 throws a colour is missing in 125, shows once in 75, twice in 15 and three times in 1. test/casa.test.js counts them again. */
export const ODDS = { color: { hit: 91 / 216, edge: 17 / 216 }, black: .005 }; // black: playing by the book, see the test
/* The usual best move ("by the book") for six decks and a dealer who stands on every 17. The bots and the Tip button use it. up: the points of the dealer's open card */
export function book(h, up, { split = true, double = true } = {}) {
  const v = value(h.cards), p = points(h.cards[0]), d2 = double && canDouble(h), s = split && canSplit(h);
  if (s && (p === 11 || p === 8 || (p === 9 && up !== 7 && up < 10) || ((p === 7 || p === 2 || p === 3) && up <= 7) || (p === 6 && up <= 6) || (p === 4 && (up === 5 || up === 6)))) return 'split';
  if (v.soft) { if (v.n >= 19) return 'stand'; if (v.n === 18) return d2 && up >= 3 && up <= 6 ? 'double' : up >= 9 ? 'hit' : 'stand'; return d2 && up >= ({ 17: 3, 16: 4, 15: 4, 14: 5, 13: 5 }[v.n] ?? 99) && up <= 6 ? 'double' : 'hit'; }
  if (v.n >= 17) return 'stand'; if (v.n >= 13) return up <= 6 ? 'stand' : 'hit'; if (v.n === 12) return up >= 4 && up <= 6 ? 'stand' : 'hit';
  if (d2 && ((v.n === 11 && up <= 10) || (v.n === 10 && up <= 9) || (v.n === 9 && up >= 3 && up <= 6))) return 'double'; return 'hit';
}
