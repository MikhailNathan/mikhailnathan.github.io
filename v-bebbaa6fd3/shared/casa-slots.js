/* The slot machines of Casa Suwerte: three reels with the same 16 pictures each, every place on a reel equally likely. What you see above and below the line is really what lies there: nothing is arranged to look like "almost".
 * Every machine plays by the same table; only the pictures differ. pays: how many times your bet you get, the bet is in it. */
export const REEL = [4, 3, 4, 2, 1, 4, 3, 2, 4, 0, 3, 4, 1, 2, 4, 3]; // the pictures in their order: 0 is the rarest (1 of 16), 4 the most common (6 of 16)
export const PAY = [200, 80, 25, 14, 5], PAIR = 1; // three the same; the most common picture on the first two reels gives your bet back
export const THEMES = [
  { name: 'Pista', color: '#a5352c', signs: ['Parol', 'Jeepney', 'Drum', 'Flags', 'Balloon'] },
  { name: 'Palengke', color: '#2f7a4c', signs: ['Mango', 'Fish', 'Eggplant', 'Calamansi', 'Chili'] },
  { name: 'Dagat', color: '#27609a', signs: ['Pearl', 'Turtle', 'Bangka', 'Starfish', 'Shell'] },
];
export const themeOf = i => THEMES[i % 3];
/* stops: where the three reels stand. How many times the bet comes back. */
export function reward(stops) { const [a, b, c] = stops.map(i => REEL[i]); return a === b && b === c ? PAY[a] : a === 4 && b === 4 ? PAIR : 0; }
/* The odds, counted over all 4096 ways the reels can stop (test/casa-slots.test.js counts them again): what comes back, how often there is a win of more than the bet, and how often just the bet. */
export const SLOT = { back: 3851 / 4096, win: 316 / 4096, even: 360 / 4096 };
