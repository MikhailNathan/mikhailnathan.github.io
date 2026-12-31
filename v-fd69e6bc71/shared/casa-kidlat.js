/* Kidlat (lightning) at Casa Suwerte: after the bets are shut, one to five cards are drawn, rank and suit, and each gets a multiplier. A hand that wins with such a card in it wins that many times as much; the bet itself comes back once, as always.
 * It costs nothing and changes no other pay. Several such cards in one hand multiply each other, up to CEIL. The server draws, the page and the tests count with the same functions. */
export const COUNTS = [[1, 65], [2, 22], [3, 9], [4, 3], [5, 1]], TIMES = [[2, 82], [3, 13], [5, 4], [10, 1]], CEIL = 20; // [what, how often out of 100]
const pick = (l, dice) => { let n = dice(l.reduce((a, [, w]) => a + w, 0)); for (const [x, w] of l) if ((n -= w) < 0) return x; return l[0][0]; };
/* dice(n): a whole number from 0 to n - 1. */
export function strike(dice) { const out = [], n = pick(COUNTS, dice); while (out.length < n) { const c = dice(52); if (!out.some(b => b.c === c)) out.push({ c, x: pick(TIMES, dice) }); } return out; }
/* The lightning cards that lie in a hand, and how many times its winnings they make. */
export const hits = (cards, bolts) => (bolts?.length ? cards.filter(c => c >= 0).map(c => bolts.find(b => b.c === c)).filter(Boolean) : []);
export const times = (cards, bolts) => Math.min(CEIL, hits(cards, bolts).reduce((a, b) => a * b.x, 1));
/* A card in two or three signs, and a hand's lightning in words: "8♥ x3" or "8♥ x3, K♠ x2, together x6". */
export const sign = c => 'A 2 3 4 5 6 7 8 9 10 J Q K'.split(' ')[c % 13] + '♦♠♣♥'[Math.floor(c / 13)] + '\uFE0E';
export const say = (list, x) => `${list.map(([c, n]) => `${sign(c)} x${n}`).join(', ')}${list.length > 1 ? `, together x${x}` : ''}`;
/* What comes back of every 100 bet in the long run with lightning on, with the usual best moves at blackjack. test/casa-kidlat.test.js counts it again. */
export const BACK = { bj: 105, player: 103, banker: 103, tie: 102 };
/* How long they are shown before the first card is dealt, in ms: the first, each next one, and the end. Never more than two steps a second; four or five cards come in pairs, so nobody waits longer for them. */
export const SHOW = { lead: 150, each: 500, rest: 200 }, stepOf = (i, n) => (n > 3 ? i >> 1 : i), appears = (i, n) => SHOW.lead + SHOW.each * stepOf(i, n), showing = bolts => (bolts?.length ? appears(bolts.length - 1, bolts.length) + SHOW.each + SHOW.rest : 0);
