/* Karinderya outside the stall: the lobby (Story or Free play, your stars, your dishes, the shop) and the last screen of a shift.
 * Nothing here touches the page, so it can be tested on its own. The numbers come from shared/menu.js, the rules bank the stars and the money. */
import { DISHES, KIT, LADDER, ROOM, openAt, nextDish, potsOf, grillsOf, drinksOf, rawsOf } from '../shared/menu.js';
const esc = s => String(s).replace(/[&<>"']/g, c => `&#${c.charCodeAt(0)};`), num = n => Math.max(0, Math.floor(+n || 0)), own = (o, k) => (o && Object.hasOwn(o, k) ? o[k] : undefined);
export const peso = n => '₱' + Math.round(+n || 0).toLocaleString('en-US');
const many = (n, w) => `${n} ${w}${n === 1 ? '' : 's'}`, list = a => (a.length > 1 ? `${a.slice(0, -1).join(', ')} and ${a.at(-1)}` : a[0] || '');
const send = m => `data-send='${JSON.stringify(m)}'`, starsFor = d => DISHES[d].stars;

/* ---------- small drawings, 48 x 48, all with the same thick line ---------- */
const INK = '#17131f', el = (t, a) => `<${t} ${Object.entries(a).map(([k, v]) => `${k}="${v}"`).join(' ')}/>`, P = (d, fill = 'none', w = 3) => el('path', { d, fill, 'stroke-width': w }), O = (cx, cy, rx, ry, fill, w = 3) => el('ellipse', { cx, cy, rx, ry, fill, 'stroke-width': w });
const svg = (inner, cls = '') => `<svg class="kshi ${cls}" viewBox="0 0 48 48" width="48" height="48" fill="none" stroke="${INK}" stroke-width="3" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${inner}</svg>`;
// A bowl: the colour of the sauce, and what floats in it as [x, y, rx, ry, colour].
const bowl = (sauce, ...bits) => P('M5 21C5 33 12 41 24 41S43 33 43 21Z', '#fffdf5') + O(24, 21, 19, 8, sauce) + bits.map(([x, y, a, b, c]) => O(x, y, a, b, c, 2)).join('') + P('M13 31C15 34 18 36 21 36', 'none', 2.5);
const glass = (fill, more = '') => P('M12 9H36L33 42H15Z', '#e6f3f2') + P('M13.4 18H34.6L32.6 40H15.4Z', fill, 2) + more, G = '#4f9a4a';
const ART = {
  rice: P('M8 27C8 14 15 8 24 8S40 14 40 27Z', '#ffffff') + P('M4 27H44C43 36 36 41 24 41S5 36 4 27Z', '#3d7f86') + P('M18 17L20 19M27 14L28 17M31 21L29 22M22 23L24 22', 'none', 2),
  adobo: bowl('#7a3d1d', [16, 20, 6, 4, '#b5713f'], [27, 18, 6, 4, '#c98350'], [33, 23, 4, 2.5, '#b5713f'], [22, 25, 3, 2, '#3f6a35']),
  sinigang: bowl('#edd59b', [16, 20, 5, 3.5, '#f08a5b'], [31, 19, 5, 3.5, '#f08a5b'], [24, 24, 6, 2.5, G], [24, 17, 3, 2, '#d8402a']),
  pancit: bowl('#e8b84a') + P('M9 20C14 15 18 25 23 20S33 15 38 21M13 25C18 20 24 28 34 23', 'none', 2) + O(20, 17, 3, 2, G, 2) + O(31, 25, 3, 2, '#ef8a2c', 2),
  ginataan: bowl('#fdf1d8', [15, 20, 5, 4, '#ef8a2c'], [33, 21, 5, 4, '#ef8a2c'], [24, 18, 5, 3, '#f08a5b'], [24, 25, 4, 2, G]),
  tinola: bowl('#f3e1a4', [17, 19, 6, 4, '#f0c79c'], [30, 18, 4, 3, '#c6dc96'], [31, 24, 5, 2.5, G], [22, 25, 3, 2, '#c6dc96']),
  bicol: bowl('#f3d9b2', [16, 20, 5, 3.5, '#a8643a'], [30, 21, 5, 3.5, '#a8643a']) + P('M20 15C24 14 27 17 28 19M21 25C25 27 29 26 31 25', 'none', 5.5) + `<g stroke="#e0402c">${P('M20 15C24 14 27 17 28 19M21 25C25 27 29 26 31 25', 'none', 3)}</g>`,
  nilaga: bowl('#e9d3a2', [16, 19, 6, 4, '#8a5a3a'], [32, 19, 6, 4, '#a5cf7a'], [23, 24, 5, 3, '#f0d271']),
  karekare: bowl('#dc8f3b', [16, 20, 6, 4, '#6b4028'], [31, 18, 6, 3, G], [28, 24, 5, 2.5, '#7c4a94']),
  liempo: P('M6 18C16 11 32 11 42 18L40 34C31 39 17 39 8 34Z', '#c9743e') + P('M8 24C18 18 30 18 41 24', 'none', 5) + `<g stroke="#ffe3c2">${P('M8 24C18 18 30 18 41 24', 'none', 2.5)}</g>` + P('M16 28L20 34M24 28L28 34M32 27L35 32', 'none', 2.5),
  bangus: P('M33 24L44 14V34Z', '#8fa9b3') + P('M4 24C10 12 27 11 36 24C27 37 10 36 4 24Z', '#a9c2ca') + P('M9 28C15 33 25 33 31 28', '#eef4f3', 2) + el('circle', { cx: 11, cy: 22, r: 1.6, fill: INK, 'stroke-width': 1 }) + P('M17 17C20 21 20 27 17 31M23 19L27 25M28 19L31 23', 'none', 2.2),
  pusit: P('M20 31L15 43M24 32V44M28 31L33 43', 'none', 4) + P('M11 18L24 4L37 18L30 17H18Z', '#c96a8a') + P('M24 5C31 12 32 24 30 32H18C16 24 17 12 24 5Z', '#e59ab0') + el('circle', { cx: 21, cy: 27, r: 1.4, fill: INK, 'stroke-width': 1 }) + el('circle', { cx: 27, cy: 27, r: 1.4, fill: INK, 'stroke-width': 1 }),
  bbq: P('M5 43L43 5', 'none', 5) + `<g stroke="#e2b877">${P('M5 43L43 5', 'none', 2)}</g>` + P('M12 26L22 36L17 40L8 31Z', '#a8482a') + P('M19 18L30 29L24 34L14 24Z', '#c65a30') + P('M27 11L37 21L32 27L21 16Z', '#a8482a'),
  inasal: P('M30 30L40 40', 'none', 8) + `<g stroke="#fffdf5">${P('M30 30L40 40', 'none', 4)}</g>` + P('M8 12C15 3 31 6 35 18C38 27 33 34 25 33C14 32 3 22 8 12Z', '#e0912f') + P('M14 14C18 10 24 10 28 14M14 21C18 25 22 27 27 26', 'none', 2.5),
  gulaman: glass('#8a4a24', P('M18 24H23V29H18ZM25 30H30V35H25Z', '#c98350', 2) + O(28, 23, 2, 2, '#fffdf5', 1.8) + O(20, 35, 2, 2, '#fffdf5', 1.8)) + P('M28 17L33 4', 'none', 3),
  buko: P('M7 22C7 34 14 42 24 42S41 34 41 22Z', '#6d9e45') + O(24, 21, 17, 7, '#fffdf5') + O(24, 21, 11, 4, '#dcecea', 2) + P('M25 20L34 5L39 7', 'none', 3),
  halohalo: P('M10 18H38L31 43H17Z', '#f6e3ee') + P('M13 28H35L33 34H15Z', '#d8402a', 2) + P('M15 34H33L31 42H17Z', G, 2) + O(24, 14, 11, 8, '#a77bc4') + O(16, 19, 5, 3.5, '#f2c84b', 2) + O(32, 19, 5, 3.5, '#fffdf5', 2),
};
const kaldero = (c, low = '') => P('M8 18H40V32C40 38 36 41 31 41H17C12 41 8 38 8 32Z', c) + low + P('M5 18H43M8 24H4M40 24H44M16 12H32', 'none', 3) + P('M9 18C10 13 38 13 39 18Z', '#cfd6d8');
const KITART = {
  pot: kaldero('#9fb0b5') + P('M20 28H28M24 24V32', 'none', 3.5), thick: kaldero('#7f9298', P('M8 32H40C40 38 36 42 31 42H17C12 42 8 38 8 32Z', '#4a565b')),
  grill: P('M12 32L7 43M36 32L41 43', 'none', 3.5) + P('M5 19H43C42 28 36 33 24 33S6 28 5 19Z', '#b5442a') + P('M5 19H43M12 12V19M20 12V19M28 12V19M36 12V19', 'none', 3),
  ladle: P('M35 6C29 6 28 11 28 16V28', 'none', 7) + `<g stroke="#cfd6d8">${P('M35 6C29 6 28 11 28 16V28', 'none', 2.6)}</g>` + P('M8 27H34C34 36 29 42 21 42S8 36 8 27Z', '#cfd6d8') + P('M12 27C16 24 26 24 30 27', '#dc8f3b', 2),
  fan: P('M24 34V42M15 43H33', 'none', 4) + O(24, 20, 16, 16, '#e6f3f2') + [0, 120, 240].map(a => `<g transform="rotate(${a} 24 20)">${P('M24 20C18 15 19 8 24 7C28 9 28 15 24 20Z', '#3d9aa3', 2)}</g>`).join('') + O(24, 20, 2.5, 2.5, '#ffd34d', 2),
  jar: P('M12 15H36C39 18 40 22 40 28V38C40 41 38 43 35 43H13C10 43 8 41 8 38V28C8 22 9 18 12 15Z', '#e6f3f2') + P('M11 8H37V15H11Z', '#c98246') + O(18, 36, 5, 4, '#ffd34d', 2) + O(29, 36, 5, 4, '#ffd34d', 2) + O(24, 30, 5, 4, '#ffd34d', 2),
};
const STAR = 'M24 5L30 17.6L43.8 19.4L33.7 29L36.2 42.8L24 36.1L11.8 42.8L14.3 29L4.2 19.4L18 17.6Z';
export const star = (on = true) => svg(P(STAR, on ? '#ffc93c' : '#8f8a80'), on ? 'kshst' : 'kshst kshoff');
const lock = svg(P('M15 22V15C15 9 19 6 24 6S33 9 33 15V22', 'none', 4) + P('M10 22H38V42H10Z', '#c9c2b2') + P('M24 30V35', 'none', 4)), coin = svg(O(24, 24, 18, 18, '#ffd34d') + P('M19 35V14H26C35 14 35 25 26 25H19M14 18H35M14 22H35', 'none', 3));
export const dishArt = d => svg(ART[d]), kitArt = k => svg(KITART[k]);

/* ---------- where you are on the ladder ---------- */
export const saveOf = s => ({ ...s, stars: num(s?.stars), money: num(s?.money), kit: s?.kit || {}, known: Array.isArray(s?.known) ? s.known : [] });
// The next dish, how many stars it still takes, and how far you are since the dish before it.
export function climb(stars) { const next = nextDish(stars); if (!next) return null; const from = Math.max(0, ...LADDER.map(starsFor).filter(n => n <= stars)), need = starsFor(next) - stars; return { next, need, part: (stars - from) / (starsFor(next) - from) }; }
const bar = stars => { const c = climb(stars); return `<i class="kshbar" aria-hidden="true"><i style="width:${Math.round((c ? c.part : 1) * 100)}%"></i></i>`; };
const more = c => `${many(c.need, 'more star')}: ${DISHES[c.next].name}`;
const crowded = open => { const s = { menu: open }; return potsOf(s).length > ROOM.pot || grillsOf(s).length > ROOM.grill || drinksOf(s).length > ROOM.drink || rawsOf(s).length > ROOM.raw; };

/* ---------- the lobby ---------- */
const WAYS = [['kwento', 'Story', 'Start small. Stars open new dishes, money buys better things.'], ['malaya', 'Free play', 'Every dish is open, with a full kitchen. Nothing is earned.']];
function dishes(me) {
  const open = openAt(me.stars), soon = LADDER.filter(d => starsFor(d) > me.stars).slice(0, 3), fresh = d => starsFor(d) && !me.known.includes(d);
  return `<div class="kshbox"><h3>Your dishes <small>${open.length} of ${Object.keys(DISHES).length}</small></h3><ul class="kshdishes">${open.map(d => `<li title="${esc(DISHES[d].en)}">${dishArt(d)}<b>${DISHES[d].name}</b>${fresh(d) ? '<em>New</em>' : ''}</li>`).join('')}${soon.map(d => `<li class="kshlock" title="${esc(DISHES[d].en)}" aria-label="${DISHES[d].name}, still closed, opens at ${starsFor(d)} stars">${lock}<b>${DISHES[d].name}</b><span>${star()}${starsFor(d)}</span></li>`).join('')}</ul>${crowded(open) ? '<p>The stall has no room for all of them, so the menu changes every day.</p>' : ''}</div>`;
}
function shop(me) {
  return `<div class="kshbox"><h3>Shop <small>yours for good</small></h3><div class="kshkit">${Object.entries(KIT).map(([k, x]) => {
    const most = x.cost.length, have = Math.min(most, num(own(me.kit, k))), full = have >= most, cost = x.cost[have], can = !full && me.money >= cost;
    return `<button ${send({ t: 'buy', k })} class="${full ? 'kshfull' : can ? 'kshcan' : ''}" ${can ? '' : 'disabled'}><span class="kshname">${kitArt(k)}<b>${x.name}</b></span><span class="kshtext">${full ? x.text.at(-1) : x.text[have]}</span><span class="kshcost">${most > 1 && !full ? `<i class="kshdots" role="img" aria-label="${have} of ${most}">${x.cost.map((_, i) => `<i class="${i < have ? 'kshon' : ''}"></i>`).join('')}</i>` : ''}<em>${full ? 'You have it' : peso(cost)}</em></span></button>`;
  }).join('')}</div></div>`;
}
export function lobby(room) {
  const way = room.options?.way; if (!way) return ''; const host = room.host === room.me, boss = esc(room.players?.find(p => p.id === room.host)?.name || 'the host'), story = way !== 'malaya', me = room.save && saveOf(room.save), c = me && climb(me.stars);
  return `<div class="kshop"><h2>${host ? 'Story or free play?' : `${boss} picks: Story or free play`}</h2><div class="kshway">${WAYS.map(([id, t, text]) => `<button ${send({ t: 'option', id: 'way', on: id })} aria-pressed="${id === way}" ${host ? '' : 'disabled'}><b>${t}</b><span>${text}</span></button>`).join('')}</div>${!story || !me ? '' : `
    ${host ? '' : `<p class="kshguest">Tonight you cook in <b>${boss}'s</b> karinderya. The stars and the money you earn are for your own.</p>`}
    <div class="kshtop"><div class="kshsum"><span>${star()}<b>${me.stars}</b><small>${me.stars === 1 ? 'star' : 'stars'}</small></span><span>${coin}<b>${peso(me.money)}</b></span></div><div class="kshnext">${c ? dishArt(c.next) : star()}<span><b>${c ? more(c) : 'Every dish is open!'}</b>${bar(me.stars)}</span></div></div>
    <div class="kshcols">${dishes(me)}${shop(me)}</div><p class="kshnote">Every shift gives up to three stars: the more customers you feed, the more stars. Your progress is saved with your account. Without one it stays in this browser.</p>`}</div>`;
}

/* ---------- the end of a shift ---------- */
// The rules say why (view.why). An older game does not: then the same numbers say it here.
export function whyOf(v) {
  if (v.why) return esc(Array.isArray(v.why) ? v.why.join(' ') : v.why); const all = v.served + v.lost; if (!v.served) return v.lost ? `Nobody was fed, and ${many(v.lost, 'customer')} walked off.` : 'Nobody was fed this time.';
  if (!v.lost) return 'Nobody walked off hungry.'; const off = `${many(v.lost, 'customer')} walked off.`; if (v.stars >= 3) return `Only ${off}`;
  const goal = v.stars < 2 ? [.65, 'two'] : [.9, 'three'], short = Math.max(1, Math.ceil(all * goal[0] - 1e-9) - v.served); return `${off} ${short === 1 ? 'One' : short} fewer and it was ${goal[1]} stars.`;
}
// What this shift did for your story. The save can arrive a moment after the last screen: until then the same sum is made here, so the words do not change.
export function tally(v, save) {
  const me = saveOf(save), l = me.last, gain = v.calm ? Math.min(2, num(v.stars)) : num(v.stars), banked = !!l && (l.at && v.start ? l.at === v.start : l.money === v.cash && (l.stars === gain || l.stars === v.stars)), stars = banked ? me.stars : me.stars + gain;
  return { stars, opened: (banked && Array.isArray(l.opened) ? l.opened : openAt(stars).filter(d => !banked && starsFor(d) > me.stars)).filter(d => own(DISHES, d)) };
}
export function ending(v, room) { // room: as the lobby gets it, with your own save in it
  const mine = v.way === 'kwento' && room?.save && v.order?.includes(room.me) ? tally(v, room.save) : null, home = !v.host || v.host === room?.me, c = mine && climb(mine.stars), got = mine?.opened || [], on = home ? 'on the menu next time' : 'on the menu of your own karinderya';
  const news = !got.length ? '' : `<span class="kshnew">${got.map(dishArt).join('')}<span>New dish${got.length > 1 ? 'es' : ''}: <b>${list(got.map(d => DISHES[d].name))}</b>! ${got.length > 1 ? 'They are' : 'It is'} ${on}.</span></span>`;
  const rest = !mine ? (v.way === 'malaya' ? '<span class="kshfree">Free play: this shift does not count for your story.</span>' : '') : `<span class="kshup">${c ? dishArt(c.next) : star()}<span><b>${c ? more(c) : 'Every dish is open!'}</b>${bar(mine.stars)}</span><em>${star()}${mine.stars}</em></span>`;
  return { title: peso(v.cash), sub: `<span class="kshstars" role="img" aria-label="${v.stars} of 3 stars">${[1, 2, 3].map(i => star(i <= v.stars)).join('')}</span>`,
    note: `<span class="kshend"><span class="kshsay"><span class="kshwhy">${whyOf(v)}</span><span class="kshfacts"><span><b>${v.served}</b> fed</span><span><b>${v.lost}</b> walked off</span><span><b>${peso(v.tips)}</b> in tips</span></span></span>${news}${rest}</span>` };
}
