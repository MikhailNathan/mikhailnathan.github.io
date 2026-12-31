/* Pitong Buwan, "Seven Moons": the big machine of Casa Suwerte. In the old story the Bakunawa, a sea dragon, swallowed the moons one by one until people beat their pots and it let the last one go.
 * Six columns of five pictures. Eight or more of the same anywhere win, vanish, and new ones fall down; every further win in the same spin counts more. Four moons bring free spins.
 * The server draws which pictures fall (deal), before anything is shown. Page and server then work out the same spin from them (play), so what you see is what is paid. */
export const COLS = 6, ROWS = 5, MOON = 8, NEED = 8, MOONS = 4, AGAIN = 3, FREE = 7, MORE_FREE = 3, MOST_FREE = 16, CEIL = 200, LONG = 30; // LONG: after so many wins a spin ends in any case
export const SIGNS = [
  { name: 'Sarimanok', w: 10, pay: [20, 50, 200] }, { name: 'Tikbalang', w: 10, pay: [15, 30, 100] }, { name: 'Amulet', w: 11, pay: [13, 20, 60] }, { name: 'Gong', w: 12, pay: [12, 15, 40] },
  { name: 'Lamp', w: 15, pay: [12, 14, 25] }, { name: 'Sampaguita', w: 18, pay: [12, 13, 18] }, { name: 'Leaf', w: 19, pay: [11, 12, 15] }, { name: 'Firefly', w: 24, pay: [2, 3, 5] }, { name: 'Moon', w: 3 },
]; // w: how often it falls, pay: tenths of the bet for 8 or 9, 10 or 11, and 12 or more
export const STEPS = [1, 2, 3, 4], NIGHT = [2, 3, 4, 5]; // what the first, second, third and every further win of a spin counts: in a paid spin, and in a free one
const ALL = SIGNS.reduce((a, s) => a + s.w, 0), pick = dice => { let r = dice(ALL); for (let i = 0; ; i++) if ((r -= SIGNS[i].w) < 0) return i; };
export const tier = n => (n >= 12 ? 2 : n >= 10 ? 1 : 0);
/* One spin worked out. cols: six strings of digits, the lowest picture first, everything that falls into that column. more(c): gives another picture when the string is used up.
 * -> steps [{ grid: six lists, wins: [{ s, n, pay }], times }], the last one without wins; pay in tenths of the bet; moons that lie there at the end */
export function play(cols, free = false, more = null) {
  const heap = cols.map(c => [...c].map(Number)), next = heap.map(() => ROWS), get = (c, i) => (heap[c][i] ??= more ? more(c) : 0), grid = heap.map((_, c) => Array.from({ length: ROWS }, (_, r) => get(c, r))), steps = [], by = free ? NIGHT : STEPS; let pay = 0;
  for (let n = 0; ; n++) {
    const many = Array(9).fill(0); for (const c of grid) for (const s of c) many[s]++; const times = by[Math.min(n, by.length - 1)], wins = []; if (n < LONG) for (let s = 0; s < MOON; s++) if (many[s] >= NEED) wins.push({ s, n: many[s], pay: SIGNS[s].pay[tier(many[s])] * times });
    steps.push({ grid: grid.map(c => [...c]), wins, times }); if (!wins.length) return { steps, pay, moons: many[MOON], cols: heap.map(h => h.join('')) }; for (const w of wins) pay += w.pay; const gone = new Set(wins.map(w => w.s)); grid.forEach((c, i) => { const stay = c.filter(s => !gone.has(s)); while (stay.length < ROWS) stay.push(get(i, next[i]++)); grid[i] = stay; });
  }
}
/* Everything one bet brings: the paid spin and its free ones. dice(n): a fair number from 0 to n - 1. -> { spins: [cols], pay: tenths of the bet, at most CEIL times the bet } */
export function deal(dice) { const spins = []; let pay = 0, left = 1; for (let i = 0; i < left; i++) { const r = play(Array(COLS).fill(''), i > 0, () => pick(dice)); spins.push(r.cols); pay += r.pay; if (!i && r.moons >= MOONS) left += FREE; else if (i && r.moons >= AGAIN) left = Math.min(1 + MOST_FREE, left + MORE_FREE); if (pay >= CEIL * 10) { pay = CEIL * 10; break; } } return { spins, pay }; }
export const won = (bet, pay) => Math.floor(bet * pay / 10);
/* The caps of this machine, two small ones with them. Below 10 a win can end in a part of a tansan: that part is drawn, 0.3 is one more tansan 3 times out of 10, so a small bet brings back just as much over time. */
export const BETS = [1, 5, 10, 20, 50, 100, 500, 1000], paid = (bet, pay, dice) => won(bet, pay) + (bet < 10 && dice(10) < bet * pay % 10 ? 1 : 0);
/* How long the page takes, in ms: the server pays when it is over. more: when free moons bring more free spins. */
export const PACE = { spin: 720, win: 1050, fall: 650, last: 450, night: 2200, more: 1300, between: 350, end: 500, none: 130 }; // none: instead of last, between and end when a spin won nothing. The pictures fall just as fast in every spin, so nobody sees the result before they lie
const empty = (r, more) => r.steps.length < 2 && !more, lastOf = (r, more) => PACE.spin + (r.steps.length - 1) * (PACE.win + PACE.fall) + (empty(r, more) ? PACE.none : PACE.last);
/* All spins of one bet, worked out, with the moment each one starts; the last number of starts is the end. grew[i]: how many free spins the moons of spin i brought. */
export function replay(spins) { const runs = spins.map((c, i) => play(c, i > 0)), starts = [0], grew = []; let left = 1; runs.forEach((r, i) => { const was = left; if (!i && r.moons >= MOONS) left += FREE; else if (i && r.moons >= AGAIN) left = Math.min(1 + MOST_FREE, left + MORE_FREE); const last = i === runs.length - 1; grew.push(last ? 0 : left - was); starts.push(starts[i] + lastOf(r, grew[i]) + (empty(r, grew[i]) ? PACE.none : last ? PACE.end : grew[i] ? (i ? PACE.more : PACE.night) : PACE.between)); }); return { runs, starts, grew }; }
export const clock = spins => replay(spins).starts;
/* What the page shows t ms after the pull. part: drop (new pictures come), win (step k wins), fall (the rest comes down), rest, moons (free spins were won), end. at: how far into that part, pay: tenths of the bet won so far, of: free spins known by now. */
export function where({ runs, starts, grew }, t) {
  let i = runs.length - 1; while (i > 0 && t < starts[i]) i--; const r = runs[i], n = r.steps.length - 1; let q = Math.max(0, t - starts[i]), part = 'drop', k = 0; if (q >= PACE.spin) { q -= PACE.spin; k = Math.min(n, Math.floor(q / (PACE.win + PACE.fall))); q -= k * (PACE.win + PACE.fall); if (k < n) { part = q < PACE.win ? 'win' : 'fall'; if (part === 'fall') q -= PACE.win; } else { part = t >= starts.at(-1) ? 'end' : q < PACE.last ? 'rest' : grew[i] ? 'moons' : 'rest'; if (part === 'moons') q -= PACE.last; } }
  let pay = 0; for (let j = 0; j < i; j++) pay += runs[j].pay; const upto = part === 'drop' ? 0 : part === 'win' || part === 'fall' ? k + 1 : n; for (let j = 0; j < upto; j++) for (const w of r.steps[j].wins) pay += w.pay; let of = 0; for (let j = 0; j < i + (part === 'moons' || part === 'end' ? 1 : 0); j++) of += grew[j]; return { i, k, part, at: q, pay: Math.min(pay, CEIL * 10), of, grid: r.steps[k].grid, wins: r.steps[k].wins, times: r.steps[k].times, moons: r.moons };
}
/* Counted over 20 million games; test/casa-moons.test.js counts it again. Of every 100 bet so much comes back; of 100 games so many bring more than the bet, less than the bet, nothing; and free spins come once in so many games. */
export const ODDS = { back: 96, more: 26, less: 14, nothing: 60, free: 90 };
