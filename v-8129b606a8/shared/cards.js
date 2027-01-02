/* One deck of ordinary playing cards for every game of the casino, drawn here and not copied from any other deck.
 * A card is a number from 0 to 51: rank = c % 13 (0 is the ace), suit = floor(c / 13). -1 lies face down. The page uses cardHtml(), the 3D table paintCard() on a canvas. */
export const RANKS = ['A', '2', '3', '4', '5', '6', '7', '8', '9', '10', 'J', 'Q', 'K'], SUITS = ['diamonds', 'spades', 'clubs', 'hearts'];
export const rank = c => c % 13, suit = c => SUITS[Math.floor(c / 13)], red = c => c >= 39 || c < 13, INK = c => (red(c) ? '#c22a22' : '#191a22');
export const SUIT = {
  hearts: 'M50 90C22 66 7 50 7 32A22 22 0 0 1 50 25 22 22 0 0 1 93 32C93 50 78 66 50 90Z', diamonds: 'M50 5Q65 31 85 50 65 69 50 95 35 69 15 50 35 31 50 5Z',
  spades: 'M50 7C69 33 93 45 93 64A19.500 19.500 0 0 1 56 73C57 83 61 89 67 93H33C39 89 43 83 44 73A19.500 19.500 0 0 1 7 64C7 45 31 33 50 7Z', clubs: 'M50 6A20 20 0 0 1 66 38A20 20 0 1 1 56 67C57 79 61 88 67 93H33C39 88 43 79 44 67A20 20 0 1 1 34 38A20 20 0 0 1 50 6Z' };
const NAMES = { A: 'ace', J: 'jack', Q: 'queen', K: 'king' };
export const cardName = c => (c < 0 ? 'face down' : `${NAMES[RANKS[rank(c)]] || RANKS[rank(c)]} of ${suit(c)}`);
export const cardHtml = (c, cls = '') => (c < 0 ? `<i class="pcard back ${cls}" role="img" aria-label="face down"></i>` : `<i class="pcard ${red(c) ? 'red' : ''} ${cls}" role="img" aria-label="${cardName(c)}"><b>${RANKS[rank(c)]}</b><svg viewBox="0 0 100 100"><path d="${SUIT[suit(c)]}" fill="currentColor"/></svg></i>`);

const L = .385, R = .615, M = .5, two = y => [[L, y], [R, y]];
const PIPS = [[], [[M, .17], [M, .83]], [[M, .17], [M, .5], [M, .83]], [...two(.17), ...two(.83)], [...two(.17), ...two(.83), [M, .5]], [...two(.17), ...two(.5), ...two(.83)], [...two(.17), ...two(.5), ...two(.83), [M, .335]], [...two(.17), ...two(.5), ...two(.83), [M, .335], [M, .665]], [...two(.17), ...two(.39), ...two(.61), ...two(.83), [M, .5]], [...two(.17), ...two(.39), ...two(.61), ...two(.83), [M, .28], [M, .72]]];
const fill = (g, d, x, y, s, c) => { g.save(); g.translate(x, y); g.scale(s / 100, s / 100); g.translate(-50, -50); g.fillStyle = c; g.fill(new Path2D(d)); g.restore(); };
// Jack, queen and king: half a figure, and the same half again upside down. All coordinates in a box of 100 wide and 100 high.
function court(g, r, c) {
  const gold = '#e2ab3a', robe = red(c) ? '#b8322a' : '#27457f', trim = red(c) ? '#27457f' : '#b8322a', hair = ['#8a5a2c', '#4a2c1c', '#d9d2c4'][r - 10], P = (d, f) => { g.fillStyle = f; g.fill(new Path2D(d)); g.stroke(new Path2D(d)); }; g.lineWidth = 2; g.strokeStyle = '#191a22'; g.lineJoin = 'round';
  if (r === 11) P('M30 30C24 52 26 72 34 82H66C74 72 76 52 70 30Z', hair); P('M8 100C10 78 24 72 40 68H60C76 72 90 78 92 100Z', robe); P('M38 67H62L56 100H44Z', gold); P('M8 100C9 90 13 83 19 79L30 100ZM92 100C91 90 87 83 81 79L70 100Z', trim); for (const y of [76, 85, 94]) { g.fillStyle = trim; g.beginPath(); g.arc(50, y, 2.6, 0, 7); g.fill(); }
  if (r !== 11) P('M31 34C28 48 30 58 35 64H65C70 58 72 48 69 34Z', hair); P('M34 36C34 60 40 70 50 70 60 70 66 60 66 36Z', '#f1cfa6'); if (r === 12) P('M34 50C34 72 42 82 50 84 58 82 66 72 66 50 62 58 57 58 50 57 43 58 38 58 34 50Z', hair); if (r === 11) P('M33 38C40 38 48 34 50 30 52 34 60 38 67 38 66 24 58 20 50 20 42 20 34 24 33 38Z', hair);
  g.fillStyle = '#191a22'; for (const x of [43, 57]) { g.beginPath(); g.ellipse(x, 46, 2.2, 3, 0, 0, 7); g.fill(); } g.beginPath(); g.moveTo(50, 47); g.lineTo(48, 54); g.lineTo(51, 54); g.stroke(); g.fillStyle = '#b8322a'; g.beginPath(); g.ellipse(50, 60, 4.6, 1.9, 0, 0, 7); g.fill();
  if (r === 10) { P('M29 34C28 20 40 14 54 15 66 16 73 24 71 34 58 28 42 28 29 34Z', trim); P('M64 20C70 8 82 2 92 4 90 14 82 22 68 26Z', gold); } else P(r === 12 ? 'M28 34 24 10 37 21 50 5 63 21 76 10 72 34C58 29 42 29 28 34Z' : 'M31 30 28 13 40 21 50 9 60 21 72 13 69 30C58 25 42 25 31 30Z', gold); if (r > 10) for (const [x, y] of r === 12 ? [[24, 9], [50, 4], [76, 9]] : [[28, 12], [50, 8], [72, 12]]) { g.fillStyle = trim; g.beginPath(); g.arc(x, y + 2, 3.4, 0, 7); g.fill(); g.stroke(); }
}
export function paintCard(g, w, h, c) {
  const ink = INK(c), r = rank(c), d = SUIT[suit(c)]; g.fillStyle = '#fcf9f1'; g.fillRect(0, 0, w, h); g.strokeStyle = '#cfc6b4'; g.lineWidth = w * .012; g.strokeRect(w * .012, w * .012, w * .976, h - w * .024);
  const half = up => { g.save(); if (!up) { g.translate(w, h); g.rotate(Math.PI); } g.fillStyle = ink; g.textAlign = 'center'; g.textBaseline = 'alphabetic'; g.font = `800 ${w * .32}px Brico, sans-serif`; g.save(); g.translate(w * .152, h * .19); if (r === 9) g.scale(.72, 1); g.fillText(RANKS[r], 0, 0); g.restore(); fill(g, d, w * .152, h * .285, w * .2, ink);
    if (r > 9) { const x = w * .29, bw = w * .42, y = h * .1, bh = h * .4; g.save(); g.beginPath(); g.rect(x, y, bw, bh); g.clip(); g.fillStyle = '#f7e7bf'; g.fillRect(x, y, bw, bh); g.translate(x + bw / 2, y + bh); const s = bh / 100; g.scale(s, s); g.translate(-50, -100); court(g, r, c); g.restore(); } g.restore(); };
  half(true); half(false);
  if (r > 9) { g.strokeStyle = ink; g.lineWidth = w * .01; g.strokeRect(w * .29, h * .1, w * .42, h * .8); g.beginPath(); g.moveTo(w * .29, h * .5); g.lineTo(w * .71, h * .5); g.stroke(); } else if (!r) fill(g, d, w / 2, h / 2, w * .46, ink); else for (const [x, y] of PIPS[r]) { g.save(); g.translate(x * w, y * h); if (y > .5) g.rotate(Math.PI); fill(g, d, 0, 0, w * .19, ink); g.restore(); }
}
