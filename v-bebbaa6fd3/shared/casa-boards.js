/* The games of Casa Suwerte where you put caps on a cloth and then watch: roulette and baccarat. What you can bet on, what it pays and what the house keeps, for the server, the page and the bots.
 * Roulette has one zero. Baccarat has no commission: every win pays the same number of caps back, only a Banker win with 6 pays half. So the caps always come out whole. */
import { rank } from './cards.js';
import { times } from './casa-kidlat.js';
export const WHEEL = [0, 32, 15, 19, 4, 21, 2, 25, 17, 34, 6, 27, 13, 36, 11, 30, 8, 23, 10, 5, 24, 16, 33, 1, 20, 14, 31, 9, 22, 18, 29, 7, 28, 12, 35, 3, 26]; // the order of the numbers round the wheel
const REDS = [1, 3, 5, 7, 9, 12, 14, 16, 18, 19, 21, 23, 25, 27, 30, 32, 34, 36]; export const tint = n => (n === 0 ? 'green' : REDS.includes(n) ? 'red' : 'black');
const all = Array.from({ length: 36 }, (_, i) => i + 1), pick = f => all.filter(f);
/* Every bet: a name, the numbers it covers. It pays 36 / how many - 1 times your bet, and you keep the bet. */
export const ROULETTE = {
  ...Object.fromEntries([0, ...all].map(n => ['n' + n, { name: `${n}`, on: [n] }])), red: { name: 'Red', on: REDS }, black: { name: 'Black', on: pick(n => !REDS.includes(n)) }, even: { name: 'Even', on: pick(n => n % 2 === 0) }, odd: { name: 'Odd', on: pick(n => n % 2) }, low: { name: '1 to 18', on: pick(n => n < 19) }, high: { name: '19 to 36', on: pick(n => n > 18) },
  ...Object.fromEntries([1, 2, 3].flatMap(k => [['d' + k, { name: ['1 to 12', '13 to 24', '25 to 36'][k - 1], on: pick(n => Math.ceil(n / 12) === k) }], ['c' + k, { name: `Column ${k}`, on: pick(n => n % 3 === k % 3) }]])),
};
/* On the lines between numbers: two, three, four or six at once. The key is the numbers themselves, smallest first. */
const lines = [[0, 1], [0, 2], [0, 3], [0, 1, 2], [0, 2, 3], [0, 1, 2, 3]]; for (const n of all) { if (n % 3) lines.push([n, n + 1]); if (n < 34) lines.push([n, n + 3]); if (n % 3 && n < 34) lines.push([n, n + 1, n + 3, n + 4]); if (n % 3 === 1) { lines.push([n, n + 1, n + 2]); if (n < 34) lines.push([n, n + 1, n + 2, n + 3, n + 4, n + 5]); } }
export const LINES = Object.fromEntries(lines.map(l => ['x' + l.join('-'), { name: l.length > 4 ? `${l[0]} to ${l.at(-1)}` : `${l.slice(0, -1).join(', ')} and ${l.at(-1)}`, on: l }])); Object.assign(ROULETTE, LINES);
export const pays = k => 36 / ROULETTE[k].on.length - 1;
/* Baccarat: cards count their number, tens and pictures count 0, and only the last digit of the sum counts. Closest to 9 wins. */
export const worth = c => (rank(c) >= 9 ? 0 : rank(c) + 1), nine = cards => cards.reduce((a, c) => a + (c >= 0 ? worth(c) : 0), 0) % 10;
export const SIDES = { player: { name: 'Player', pays: 1 }, tie: { name: 'Tie', pays: 8 }, banker: { name: 'Banker', pays: 1 } };
/* Who takes a third card. Nobody decides anything here: these are the fixed rules of the game. third: the Player's third card, if there is one */
export const playerDraws = (p, b) => nine(p) < 6 && nine(b) < 8;
export function bankerDraws(p, b) { const n = nine(b); if (nine(p.slice(0, 2)) > 7 || n > 6) return false; if (p.length < 3) return n < 6; const t = worth(p[2]); return n < 3 || n === 3 && t !== 8 || n === 4 && t > 1 && t < 8 || n === 5 && t > 3 && t < 8 || n === 6 && (t === 6 || t === 7); }
export const side = (p, b) => (nine(p) > nine(b) ? 'player' : nine(p) < nine(b) ? 'banker' : 'tie');
/* The cards whose lightning counts for a bet: those of the side you bet on, for a tie those of both. */
export const glow = (r, k) => (k === 'tie' ? [...r.player, ...r.banker] : r[k]);
/* What a finished board gives back for a bet, with the bet in it. */
export const RULES = {
  rl: { keys: Object.keys(ROULETTE), back: (k, n, r) => (ROULETTE[k].on.includes(r.n) ? n * (pays(k) + 1) : 0) },
  bc: { keys: Object.keys(SIDES), back: (k, n, r) => { const w = side(r.player, r.banker); if (w === 'tie') return k === 'tie' ? n + n * 8 * times(glow(r, k), r.bolts) : n; if (k !== w) return 0; const won = n * times(glow(r, k), r.bolts); return n + (k === 'banker' && nine(r.banker) === 6 ? Math.floor(won / 2) : won); } },
};
/* What the house keeps of every bet in the long run. test/casa-boards.test.js counts it again. */
/* Baccarat: whoever bets on Player and on Banker in the same round gets the classic pay, without lightning, for all bets of that round. So nobody can win without a risk. */
export const both = bets => (bets?.player || 0) > 0 && (bets?.banker || 0) > 0, plain = (bets, r) => (both(bets) ? { ...r, bolts: [] } : r);
export const KEEPS = { rl: 1 / 37, bc: { player: .0124, banker: .0146, tie: .1444 } };
