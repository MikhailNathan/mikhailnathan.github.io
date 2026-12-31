/* Poker in Casa Suwerte (Texas Hold'em without a limit): which hand is worth how much, what it is called, who gets which pot. The server, the page and the tests share it.
 * A card is 0 to 51: rank = c % 13 (0 is the ace), suit = floor(c / 13). Here the ace is the highest: high(c) is 0 for a two and 12 for an ace. */
export const SMALL = 5, BIG = 10, UNIT = 5, BUY = [100, 200]; // the blinds, the smallest cap, and what you bring: one of these or everything you have
export const high = c => (c % 13 + 12) % 13;
const ONE = ['two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten', 'jack', 'queen', 'king', 'ace'], MANY = ONE.map(w => (w === 'six' ? 'sixes' : w + 's')), Big = w => w[0].toUpperCase() + w.slice(1);
export const KINDS = ['High card', 'One pair', 'Two pairs', 'Three of a kind', 'Straight', 'Flush', 'Full house', 'Four of a kind', 'Straight flush', 'Royal flush'];
/* The list, best first, each with an example. */
const of = t => t.split(' ').map(q => 'dsch'.indexOf(q.at(-1)) * 13 + ['A', '2', '3', '4', '5', '6', '7', '8', '9', '10', 'J', 'Q', 'K'].indexOf(q.slice(0, -1)));
export const LIST = [[9, 'Ten to ace, one suit', of('10h Jh Qh Kh Ah')], [8, 'Five in a row, one suit', of('5s 6s 7s 8s 9s')], [7, 'Four the same', of('9d 9s 9c 9h Kd')], [6, 'Three the same and a pair', of('Kd Ks Kh 4c 4d')], [5, 'Five of one suit', of('2d 6d 9d Jd Ad')], [4, 'Five in a row', of('5c 6d 7s 8h 9c')], [3, 'Three the same', of('7d 7s 7h 2c Jd')], [2, 'Two times two the same', of('Kd Ks 4h 4c 9s')], [1, 'Two the same', of('Qd Qs 3h 8c 10d')], [0, 'The highest card counts', of('Ah 9c 6d 4s 2h')]];
const row = m => { for (let h = 12; h > 3; h--) if ((m >> (h - 4) & 31) === 31) return h; return (m & 0x100f) === 0x100f ? 3 : -1; }; // five in a row in a set of ranks: its highest card. The ace also counts below the two
/* What the best five of 2 to 7 cards are worth: a number, more is better, the same is a tie. kind * 16^5, then the ranks that decide, in order. */
const cnt = new Uint8Array(13), sm = new Uint16Array(4), sn = new Uint8Array(4);
export function worth(cards) {
  cnt.fill(0); sm.fill(0); sn.fill(0); let m = 0, fl = -1; for (let i = 0; i < cards.length; i++) { const c = cards[i], h = (c % 13 + 12) % 13, s = c / 13 | 0; cnt[h]++; m |= 1 << h; sm[s] |= 1 << h; if (++sn[s] === 5) fl = s; }
  if (fl >= 0) { const r = row(sm[fl]); if (r >= 0) return (r === 12 ? 9 : 8) * 1048576 + r * 65536; }
  let four = -1, three = -1, two = -1, two2 = -1; for (let h = 12; h >= 0; h--) { const n = cnt[h]; if (n < 2) continue; if (n === 4) { if (four < 0) four = h; else if (two < 0) two = h; } else if (n === 3 && three < 0) three = h; else if (two < 0) two = h; else if (two2 < 0) two2 = h; }
  const pack = (kind, a, b, more, from) => { let v = kind * 16 + a, left = 4; if (b >= 0) { v = v * 16 + b; left--; } for (let h = 12; h >= 0 && more > 0; h--) if (from >> h & 1 && h !== a && h !== b) { v = v * 16 + h; more--; left--; } return v * 16 ** left; };
  if (four >= 0) return pack(7, four, -1, 1, m); if (three >= 0 && two >= 0) return pack(6, three, two, 0, m); if (fl >= 0) { let v = 5, n = 5; for (let h = 12; n; h--) if (sm[fl] >> h & 1) { v = v * 16 + h; n--; } return v; }
  const r = row(m); if (r >= 0) return 4 * 1048576 + r * 65536; if (three >= 0) return pack(3, three, -1, 2, m); if (two >= 0) return two2 >= 0 ? pack(2, two, two2, 1, m) : pack(1, two, -1, 3, m);
  let v = 0, n = 5; for (let h = 12; h >= 0 && n; h--) if (m >> h & 1) { v = v * 16 + h; n--; } return v * 16 ** n;
}
/* Rare Hand Bonus: what the house adds when a hand like this wins the showdown, by kindOf(): straight, flush, full house, four of a kind, straight flush, royal flush. Fixed amounts, and only for a pot of at least RAREPOT in which somebody bet or raised, so checking small pots down together brings next to nothing. At least one of the winner's own cards must be in it. Nothing is taken out of the pot. */
export const RARE = { 4: 20, 5: 30, 6: 50, 7: 200, 8: 1000, 9: 2500 }, RAREPOT = 100;
export function rareFor(all, bold, mine, board, sharing = 1) { const w = worth([...mine, ...board]), n = RARE[kindOf(w)]; return n && bold && all >= RAREPOT && board.length === 5 && w > worth(board) ? { k: kindOf(w), n: Math.floor(n / sharing) } : null; }
export const kindOf = w => Math.floor(w / 1048576), digit = (w, i) => Math.floor(w / 16 ** (4 - i)) % 16;
/* The hand in words. */
export function words(w) { const a = digit(w, 0), b = digit(w, 1); return [() => `High card: ${ONE[a]}`, () => `A pair of ${MANY[a]}`, () => `Two pairs: ${MANY[a]} and ${MANY[b]}`, () => `Three ${MANY[a]}`, () => `Straight up to the ${ONE[a]}`, () => `Flush, highest card: ${ONE[a]}`, () => `Full house: ${MANY[a]} and ${MANY[b]}`, () => `Four ${MANY[a]}`, () => `Straight flush up to the ${ONE[a]}`, () => 'Royal flush'][kindOf(w)](); }
/* Which five of the cards make that hand. */
export function five(cards) { if (cards.length < 6) return [...cards]; const w = worth(cards), n = cards.length, q = []; const go = i => { if (q.length === 5) return worth(q) === w; for (let k = i; k < n; k++) { q.push(cards[k]); if (go(k + 1)) return true; q.pop(); } return false; }; go(0); return q; }

/* The pots. put: what everybody put in during the hand, live: who can still win. The main pot first, then the side pots; what folded people put in belongs to the pots it reached, and anything above goes to the last one. */
export function pots(put, live) {
  const steps = [...new Set(live.map(p => put[p] || 0))].filter(n => n).sort((a, b) => a - b), all = Object.values(put), out = []; let from = 0;
  steps.forEach((to, i) => { const top = i === steps.length - 1 ? Infinity : to; let n = 0; for (const x of all) n += Math.max(0, Math.min(x, top) - from); out.push({ n, who: live.filter(p => put[p] >= to) }); from = to; }); return out;
}
/* Who gets what of one pot: equal shares in caps of 5, and the odd caps one by one to the first seats left of the button (order). */
export function share(n, winners, order) { const got = {}, w = order.filter(p => winners.includes(p)), each = Math.floor(n / UNIT / w.length) * UNIT; let odd = n - each * w.length; for (const p of w) { got[p] = each + Math.min(UNIT, odd); odd -= Math.min(UNIT, odd); } return got; }
