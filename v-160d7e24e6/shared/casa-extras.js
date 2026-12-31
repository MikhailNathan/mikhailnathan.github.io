/* The small extras of Casa Suwerte besides the lightning cards (casa-kidlat.js), all under the same option of the room. Each is drawn after the bets are shut (Lucky Pull: with the pull), never looks at a bet and costs nothing.
 * They count the winnings, not the bet itself, which comes back once as always. The server draws, the page and the tests count with the same functions.
 *   Lucky Pull, the three old slot machines: now and then a pull counts more, told when the reels start.
 *   Hot Color, the Color Game: in some rounds one color counts more. And three dice of the same color count twice, for everybody who bet on it.
 *   Lucky Number, roulette: in some rounds one number counts more, only for a bet on exactly that number.
 * At the Color Game and at roulette somebody can bet on everything at once and lose hardly anything. So these two stay below 100, with the Pabitin's part in it: test/casa-extras.test.js. */
import { KEYS } from './casa.js';
const pick = (l, dice) => { let n = dice(l.reduce((a, [, w]) => a + w, 0)); for (const [x, w] of l) if ((n -= w) < 0) return x; return l[0][0]; };
export const PULL = { every: 16, times: [[2, 60], [3, 25], [5, 12], [10, 3]] }, HOT = { rounds: 2, of: 5, times: [[2, 78], [3, 15], [4, 4], [5, 3]] }, TRIPLE = 2, NUMBERS = { rounds: 1, of: 3, times: [[2, 60], [3, 25], [5, 12], [10, 3]] }; // [what, how often out of 100]
export const LINGER = 500; // these stand a little longer than the cards, in ms, on top of showing() in casa-kidlat.js
export const more = (bet, got, x) => (got > bet && x > 1 ? bet + (got - bet) * x : got);
/* dice(n): a whole number from 0 to n - 1. */
export const pulled = dice => (dice(PULL.every) ? 1 : pick(PULL.times, dice)), hot = dice => (dice(HOT.of) < HOT.rounds ? [{ c: KEYS[dice(6)], x: pick(HOT.times, dice) }] : []);
export const numbers = dice => (dice(NUMBERS.of) < NUMBERS.rounds ? [{ c: dice(37), x: pick(NUMBERS.times, dice) }] : []);
export const timesOf = (bolts, c) => bolts?.find(b => b.c === c)?.x ?? 1;
/* How many times its bet a color wins. bolts: what hot() drew; three: whether three of the same count twice, that is with the extras on. */
export function color(k, dice, bolts, three) { const n = dice.filter(d => d === k).length; return n * timesOf(bolts, k) * (three && n === 3 ? TRIPLE : 1); }
/* What comes back of every 100 bet in the long run with the extras on. test/casa-extras.test.js counts it from the tables above. */
export const BACK = { sl: 103, cg: 98, rl: 99 };
