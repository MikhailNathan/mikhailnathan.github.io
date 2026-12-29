/* Perya's boards and items: what the server and the screens both need to know.
 * A board is made of lanes. A lane is a line of points [x, y, height] with rounded corners, and one letter for every space on it. The first lane goes round and round; the others leave it at space `from` and come back at space `to`.
 * bridge: the lane stands on legs instead of on a hill. low: the tide covers it. x and y: how far the ground reaches.
 * Letters: b coins, r unlucky, i an item, s shop, g a ride to the other g, k Kontrabida, w swap wheel, T coins, and a place where the tala can stand.
 * stand: the big things on the map, [what, x, y, how many times its size]. board() adds how wide around and how high they are. They may not hide a space; the tests check it with hides(). */
const { hypot, min, max, abs } = Math;
export const SPACES = {
  b: ['Lucky', '+', '#2f74d0', 'You get 3 coins.'], T: ['Lucky', '+', '#2f74d0', 'You get 3 coins.'], r: ['Malas', '!', '#d8432f', 'Something goes wrong.'], i: ['Item', '?', '#2f9a58', 'You get an item.'], s: ['Sari-sari store', '₱', '#e08a1e', 'Buy an item as you walk by.'],
  g: ['Ride', '⇄', '#14a3a8', 'It takes you to the other stop.'], k: ['Kontrabida', '✖', '#5b2f86', 'The Kontrabida takes coins, or even a tala.'], w: ['Swap wheel', '↻', '#d0569a', 'You swap something with somebody.'],
};
// The big things: how wide around, how high, and what it says when you point at one.
export const BIG = {
  wheel: [1.5, 3.7, 'Ferris wheel', 'The ride of this board. The ⇄ spaces take you across with it.'], carousel: [1.5, 2.3, 'Carousel', 'Just for show. Nothing happens here.'], bandstand: [1.45, 2.4, 'Bandstand', 'The town band plays here. Just for show.'], fountain: [1.25, 1.3, 'Fountain', 'Just for show. Make a wish.'], slide: [1.35, 1.9, 'Playground', 'Just for show.'],
  jeep: [1.55, 1.35, 'Jeepney', 'Full, as always. Just for show.'], kubo: [1.3, 2.2, 'Bahay kubo', 'A nipa hut on stilts. Just for show.'], bangka: [1.4, 1.2, 'Bangka', 'The ride of this board. The ⇄ spaces take you across with it.'], payong: [1.2, 1.9, 'Beach umbrella', 'Just for show.'], parola: [.9, 3.7, 'Lighthouse', 'It watches over the beach. Just for show.'], castle: [1.1, 1.2, 'Sand castle', 'Just for show, until high tide.'],
  ihaw: [1.05, 1.7, 'Ihaw-ihaw', 'Barbecue on the grill. Just for show.'], stalls: [1.5, 1.7, 'Market stalls', 'Just for show. You buy items at a ₱ space.'], prutas: [1.5, 1.7, 'Fruit stand', 'Just for show. You buy items at a ₱ space.'], tricycle: [1.2, 1.5, 'Tricycle', 'The ride of this board. The ⇄ spaces take you across with it.'], isda: [1.2, 1.6, 'Fish stall', 'Fresh catch on ice. Just for show.'], halo: [.95, 1.8, 'Halo-halo cart', 'Just for show, sadly.'],
};
export const BOARDS = {
  plaza: { name: 'The plaza', icon: '🎡', text: 'The ferris wheel carries you across. Stairs and a bridge cut the corners.', ride: 'The ferris wheel', x: 16.2, y: 17.2, lanes: [
    { pts: [[0, 13.59, 0], [-12.73, 13.59, 0], [-13.59, 5.5, 0], [-9.12, 1.03, 0], [-13.24, -4.47, 1.35], [-12.38, -13.59, 2.56], [0, -14.45, 2.56], [12.38, -13.59, 2.56], [13.24, -4.47, 1.35], [9.12, 1.03, 0], [13.59, 5.5, 0], [12.73, 13.59, 0]], k: 'biTbrsbbTigbrbTbkbiTsbrbTbwbiTgbrTbsibkbTr' },
    { from: 8, to: 29, bridge: true, pts: [[-5.16, 0.34, 1.89], [5.16, 0.34, 1.89]], k: 'brwTib' }, { from: 19, to: 45, bridge: true, pts: [[0, -9.63, 2.29], [0, -4.47, 2.03]], k: 'iTbrs' }],
    stand: [['wheel', -7.1, -6.5, 2.1], ['carousel', 5, -8, 2.1], ['bandstand', -7.3, 9, 2.1], ['fountain', -0.5, 5.5, 2.1], ['jeep', 7, 10, 1.7], ['slide', -2.6, -1.5, 1.4], ['halo', 6, 4, 1.4], ['ihaw', -3.2, -11.3, 1.3], ['jeep', 13, 1.5, 1.1]] },
  beach: { name: 'The beach', icon: '🏖️', text: 'Every third round the tide covers the sandbars.', ride: 'The bangka', sea: .34, x: 16.2, y: 17.2, lanes: [
    { pts: [[0, 13.76, 0], [-12.38, 13.76, 0], [-13.59, 7.57, 0], [-8.94, 3.78, 0], [-8.6, -1.38, 0], [-13.42, -5.16, 0.27], [-12.73, -13.42, 0.68], [-2.75, -14.45, 1.08], [5.16, -11.7, 2.03], [12.73, -13.76, 2.84], [13.59, -5.16, 1.76], [8.94, -1.03, 0.27], [9.29, 4.82, 0], [13.59, 8.26, 0], [12.38, 13.76, 0]], k: 'bTbirbsTbgbTkrbTibwTbrbTibsTbrkTbibTgsbTrbkiTb' },
    { from: 9, to: 33, pts: [[-3.1, 2.41, 0], [3.1, 2.75, 0]], k: 'bTiibTb', low: true }, { from: 13, to: 29, pts: [[-6.88, -8.43, 0], [5.16, -6.71, 0]], k: 'iTbriTbi', low: true }],
    stand: [['kubo', -6.8, 10, 2.1], ['bangka', 0, -2.3, 1.7], ['payong', 0.9, 8.5, 1.9], ['castle', 4.4, 0.2, 1.5], ['parola', 9.6, -8.9, 1.5], ['ihaw', 7.6, 10.7, 1.7], ['payong', -13, 1.1, 1.5], ['kubo', -4, -10.4, 1.5], ['castle', 12.9, 1.7, 1.3]] },
  palengke: { name: 'The palengke', icon: '🧺', text: 'Prices change every round, the tala as well. The upper floor has the stairs in the middle.', ride: 'The tricycle', prices: true, x: 16.2, y: 17.2, lanes: [
    { pts: [[0, 13.76, 0], [-12.73, 13.76, 0], [-13.42, 5.16, 0], [-6.71, 3.61, 0], [-6.88, -2.75, 0], [-13.42, -4.82, 1.22], [-12.38, -13.76, 2.7], [0, -14.45, 2.7], [12.38, -13.76, 2.7], [13.42, -4.82, 1.22], [6.88, -2.75, 0], [6.71, 3.61, 0], [13.42, 5.16, 0], [12.73, 13.76, 0]], k: 'bsTbrbgbTibsrbTbikbTrbsTbiwTbrbTsbgbTibkrTsbTbikb' },
    { from: 10, to: 35, pts: [[0, 0.34, 0]], k: 'sbTrk' }, { from: 22, to: 51, bridge: true, pts: [[0, -10.66, 2.56], [0, -4.47, 0.94]], k: 'bTsib' }],
    stand: [['stalls', -7.8, -9.3, 2], ['prutas', -7.2, 10, 2], ['tricycle', 0.3, 6.8, 2], ['isda', 4.5, -10, 2], ['jeep', 7.4, 10, 1.9], ['halo', 12.6, 1.2, 1.7], ['stalls', -12.4, 1.2, 1.5], ['ihaw', -3.7, -3, 1.6], ['prutas', 3.6, -3, 1.4]] },
};
export const BIDS = Object.keys(BOARDS);

/* ---------- working out where every space is ---------- */
const mix = (a, b, k) => a.map((v, i) => v + (b[i] - v) * k), round = (p, shut) => { let q = p; for (let n = 0; n < 3; n++) { const o = []; for (let i = 0; i < q.length - (shut ? 0 : 1); i++) { const a = q[i], b = q[(i + 1) % q.length]; if (shut || i) o.push(mix(a, b, .25)); else o.push(a); if (shut || i < q.length - 2) o.push(mix(a, b, .75)); else o.push(b); } q = o; } return q; };
function along(p, shut) { const l = [0]; const all = shut ? [...p, p[0]] : p; for (let i = 1; i < all.length; i++) l.push(l[i - 1] + hypot(all[i][0] - all[i - 1][0], all[i][1] - all[i - 1][1])); const full = l.at(-1); return f => { const d = f * full; let i = 1; while (i < l.length - 1 && l[i] < d) i++; return mix(all[i - 1], all[i], (d - l[i - 1]) / (l[i] - l[i - 1] || 1)); }; }
const made = {};
export function board(id) { // { spaces: [{ x, y, z, k, to: [where you can go], low, lane, up }], tala: [where it can stand], rides, links }. up: on a bridge
  if (made[id]) return made[id]; const B = BOARDS[id], S = [], sea = B.sea || 0; let base = 0; const end = i => (S[i] ? [S[i].x, S[i].y, S[i].z - sea] : [0, 0, 0]);
  for (const [n, L] of B.lanes.entries()) { const shut = !n, len = L.k.length, at = along(round(shut ? L.pts : [end(L.from), ...L.pts, end(L.to)], shut), shut); [...L.k].forEach((k, i) => { const [x, y, z] = at(shut ? i / len : (i + 1) / (len + 1)); S.push({ x, y, z: L.low ? .02 : sea + z, k, to: [shut ? (i + 1) % len : i < len - 1 ? base + i + 1 : L.to], low: !!L.low, up: !!L.bridge, lane: n }); }); if (!shut) S[L.from].to.push(base); base += len; }
  const list = k => S.map((s, i) => i).filter(i => S[i].k === k); return made[id] = { ...B, id, spaces: S, stand: B.stand.map(([k, x, y, n]) => [k, x, y, BIG[k][0] * n, BIG[k][1] * n, n]), tala: list('T'), rides: list('g'), links: S.flatMap((s, i) => s.to.map(j => [i, j])) };
}
// Whether something r wide around and h high at x, y stands on a space, or in front of one as seen from the camera.
export const hides = (M, x, y, r, h) => M.spaces.findIndex(s => { const back = max(0, h - max(0, s.z - .1)) * .84; return abs(s.x - x) < r + .6 && s.y < y + r * .6 + .65 && s.y > y - r * .6 - .6 - back; });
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
export const HOP = .32; // seconds for one space
