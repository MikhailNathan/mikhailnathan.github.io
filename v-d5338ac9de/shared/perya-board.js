/* Perya's boards and items: what the server and the screens both need to know.
 * A board is made of lanes. A lane is a line of points with rounded corners, and one letter for every space on it. The first lane goes round and round; the others leave it at space `from` and come back at space `to`.
 * Letters: b coins, r unlucky, i an item, s shop, g a ride to the other g, k Kontrabida, w swap wheel, T coins, and a place where the tala can stand. */
const { hypot, min, max, floor } = Math;
export const SPACES = {
  b: ['Lucky', '+', '#2f74d0', 'You get 3 coins.'], T: ['Lucky', '+', '#2f74d0', 'You get 3 coins.'], r: ['Malas', '!', '#d8432f', 'Something goes wrong.'], i: ['Item', '?', '#2f9a58', 'You get an item.'], s: ['Sari-sari store', '₱', '#e08a1e', 'Buy an item as you walk by.'],
  g: ['Ride', '⇄', '#14a3a8', 'It takes you to the other stop.'], k: ['Kontrabida', '✖', '#5b2f86', 'The Kontrabida takes coins, or even a tala.'], w: ['Swap wheel', '↻', '#d0569a', 'You swap something with somebody.'],
};
export const BOARDS = {
  plaza: { name: 'The plaza', icon: '🎡', text: 'The ferris wheel carries you across.', ride: 'The ferris wheel', lanes: [
    { pts: [[0, 5], [-3.9, 5], [-3.9, -5], [3.9, -5], [3.9, 5]], k: 'biTbrgbTisbkbTribbwTrbgbTsbrbTib' }, { from: 7, to: 25, pts: [[-1.4, 1.5], [1.4, 1.5]], k: 'brTwib', lift: .7 }, { from: 16, to: 34, pts: [[0, -3.4]], k: 'iTrb' }] },
  beach: { name: 'The beach', icon: '🏖️', text: 'Every third round the tide covers the sandbar.', ride: 'The bangka', sea: .34, lanes: [
    { pts: [[0, 5], [-3.9, 5], [-3.9, 1.6], [-2.7, .2], [-3.9, -1.4], [-3.9, -5], [3.9, -5], [3.9, -1.4], [2.7, .2], [3.9, 1.6], [3.9, 5]], k: 'bTbirbgTbskbTbibwTbribTgsrbTbkbib' }, { from: 7, to: 26, pts: [[-1, .3], [1, .5]], k: 'bbTi', low: true }, { from: 14, to: 20, pts: [[-1.3, -2.6], [1.3, -2.6]], k: 'iTrbi', low: true }] },
  palengke: { name: 'The palengke', icon: '🧺', text: 'Prices change every round, the tala as well.', ride: 'The tricycle', prices: true, lanes: [
    { pts: [[0, 5], [-3.9, 5], [-3.9, -5], [3.9, -5], [3.9, 5]], k: 'bsTbrbgbTibskbTrbiwbTbsgbTrbikTb' }, { from: 6, to: 26, pts: [[-1, 2.4], [1, 2.4]], k: 'sbTrib' }, { from: 11, to: 21, pts: [[-1, -2], [1, -2]], k: 'bTsbkb' }] },
};
export const BIDS = Object.keys(BOARDS);

/* ---------- working out where every space is ---------- */
const round = (p, shut) => { let q = p; for (let n = 0; n < 3; n++) { const o = []; for (let i = 0; i < q.length - (shut ? 0 : 1); i++) { const a = q[i], b = q[(i + 1) % q.length]; if (shut || i) o.push([a[0] * .75 + b[0] * .25, a[1] * .75 + b[1] * .25]); else o.push(a); if (shut || i < q.length - 2) o.push([a[0] * .25 + b[0] * .75, a[1] * .25 + b[1] * .75]); else o.push(b); } q = o; } return q; };
function along(p, shut) { const l = [0]; const all = shut ? [...p, p[0]] : p; for (let i = 1; i < all.length; i++) l.push(l[i - 1] + hypot(all[i][0] - all[i - 1][0], all[i][1] - all[i - 1][1])); const full = l.at(-1); return f => { const d = f * full; let i = 1; while (i < l.length - 1 && l[i] < d) i++; const k = (d - l[i - 1]) / (l[i] - l[i - 1] || 1); return [0, 1].map(x => all[i - 1][x] + (all[i][x] - all[i - 1][x]) * k); }; }
const made = {};
export function board(id) { // { spaces: [{ x, y, z, k, to: [where you can go], low, lane }], tala: [where it can stand], rides, links }
  if (made[id]) return made[id]; const B = BOARDS[id], S = []; let base = 0;
  for (const [n, L] of B.lanes.entries()) { const shut = !n, len = L.k.length, p = shut ? L.pts : [[S[L.from].x, S[L.from].y], ...L.pts, [S[L.to]?.x ?? 0, S[L.to]?.y ?? 0]], at = along(round(p, shut), shut); [...L.k].forEach((k, i) => { const f = shut ? i / len : (i + 1) / (len + 1), [x, y] = at(f); S.push({ x, y, z: L.low ? .02 : (B.sea || 0) + (L.lift ? L.lift * min(1, 5 * f * (1 - f)) : 0), k, to: [shut ? (i + 1) % len : i < len - 1 ? base + i + 1 : L.to], low: !!L.low, lane: n }); }); if (!shut) S[L.from].to.push(base); base += len; }
  const list = k => S.map((s, i) => i).filter(i => S[i].k === k); return made[id] = { ...B, id, spaces: S, tala: list('T'), rides: list('g'), links: S.flatMap((s, i) => s.to.map(j => [i, j])) };
}
export const ways = (M, i, wet) => { const l = M.spaces[i].to.filter(j => !(wet && M.spaces[j].low)); return l.length ? l : M.spaces[i].to; }; // the sandbar is closed at high tide
export function far(M, a, b, wet) { // how many spaces from a to b, always forward
  if (a === b) return 0; const seen = new Set([a]); let l = [a], d = 0; while (l.length && d++ < 99) { l = l.flatMap(i => ways(M, i, wet)).filter(j => !seen.has(j) && seen.add(j)); if (l.includes(b)) return d; } return 99;
}

/* ---------- items ---------- */
// aim: whom or what you pick with it. mean: it takes something from somebody (off in a friendly game). self: it works by itself, at the right moment.
export const ITEMS = {
  doble: { name: 'Double dice', icon: '🎲', price: 5, often: 4, text: 'Roll two dice this turn.' }, pili: { name: 'Pick a number', icon: '🔢', price: 8, often: 3, aim: 'number', text: 'Walk exactly as far as you like, 1 to 10.' },
  pagong: { name: 'Pagong dice', icon: '🐢', price: 4, often: 3, aim: 'who', text: 'Somebody rolls only 1 to 3 next turn.' }, palit: { name: 'Palit pwesto', icon: '🔀', price: 9, often: 2, aim: 'who', text: 'Swap places with somebody.' },
  patibong: { name: 'Coin trap', icon: '🪤', price: 4, often: 3, mean: true, text: 'Whoever walks past here pays you 10 coins.' }, magnet: { name: 'Magnet', icon: '🧲', price: 7, often: 3, mean: true, text: 'Everybody you walk past gives you 5 coins.' },
  dukot: { name: 'Dukot', icon: '🧤', price: 7, often: 2, mean: true, aim: 'bag', text: 'Take an item out of somebody\'s bag.' }, kwitis: { name: 'Kwitis', icon: '🎆', price: 15, often: 1, text: 'Fly to 3 spaces before the tala, then roll.' },
  anting: { name: 'Anting-anting', icon: '🛡️', price: 6, often: 3, self: true, text: 'Stops the next bad thing. Works by itself.' }, tawad: { name: 'Tawad', icon: '🏷️', price: 9, often: 1, self: true, text: 'Your next tala is half price, by itself.' },
};
export const ITEM = Object.keys(ITEMS), BAG = 3, TALA = 20, FEW = 3; // items in a bag, coins for a tala, the last rounds that count double
export const LENGTHS = { t3: ['First to 3 tala', 15], b8: ['8 rounds', 8], b10: ['10 rounds', 10], b12: ['12 rounds', 12], b15: ['15 rounds', 15] };
export const AWARDS = { laro: ['Minigame champion', 'won the most minigames', '🏆'], lakad: ['Long walker', 'walked the most spaces', '👣'], malas: ['Unluckiest', 'landed on the most Malas spaces', '🌧️'], gamit: ['Handy', 'used the most items', '🧰'] };
export const BONUS = [['coins', '15 coins', '🪙', 'Yours at once.'], ['kwitis', 'A Kwitis', '🎆', ITEMS.kwitis.text], ['tawad', 'A Tawad', '🏷️', ITEMS.tawad.text]];
export const PRIZE = [8, 5, 4, 3, 2, 1, 1, 1]; // coins for a place in a minigame
export const rank = (b, list) => [...list].sort((p, q) => b.tala[q] - b.tala[p] || b.coins[q] - b.coins[p]); // tala first, then coins
export const HOP = .34; // seconds for one space
