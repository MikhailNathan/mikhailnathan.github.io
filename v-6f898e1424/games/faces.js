// How the Isa and Monopolyo Areglo cards look. Sizes follow the card's own width (see faces.css), so one drawing works from the lobby to the table.
import { CARDS, SETS, ACTIONS, isProp } from '../shared/deal-cards.js';
const svg = (d, more = '') => `<svg viewBox="0 0 48 48" aria-hidden="true" ${more}>${d}</svg>`;

/* ---------- Isa: every colour also has its own shape ---------- */
const SHAPE = { r: '<path d="M24 5 45 42H3z"/>', y: '<circle cx="24" cy="24" r="20"/>', g: '<path d="M24 2 46 24 24 46 2 24z"/>', b: '<rect x="5" y="5" width="38" height="38" rx="5"/>' };
export const shape = c => (SHAPE[c] ? svg(SHAPE[c], 'class="shape"') : '');
const stop = x => `<circle cx="${x}" cy="24" r="14"/><path d="m${x - 10} 34 20-20"/>`;
const ICON = {
  skip: svg('<circle cx="24" cy="24" r="17"/><path d="m12 36 24-24"/>'),
  rev: svg('<path d="M10 28V20a7 7 0 0 1 7-7h16m-8-8 9 8-9 8"/><path d="M38 20v8a7 7 0 0 1-7 7H15m8 8-9-8 9-8"/>'),
  all: svg('<path d="M9 14h17v24H9z"/><path d="M17 14v-5h17v24h-8"/><path d="M36 38h7m-7-6h7"/>'),
  every: svg(stop(15) + stop(33)),
  roul: svg('<circle cx="24" cy="24" r="18"/><path d="M18 19a6 6 0 1 1 8 6c-2 .8-2 2-2 4m0 5v.5"/>'),
};
const NUM = { wild: '', '+4': '+4', 'r+4': '+4', '+6': '+6', '+10': '+10', '+2': '+2' }, CAP = { all: 'Discard all', every: 'Skip everyone', 'r+4': 'Reverse +4', roul: 'Roulette', wild: 'Wild' };
export const unoFace = ({ c = '', v }) => {
  const mark = ICON[v] || `<b>${NUM[v] ?? v}</b>`, cap = CAP[v];
  return `<span class="uc">${ICON[v] || NUM[v] || (v === 'wild' ? svg('<path d="m24 3 6 14 15 2-11 10 3 15-13-8-13 8 3-15L3 19l15-2z" fill="currentColor"/>') : v)}${shape(c)}</span><span class="um${v.length > 2 && !ICON[v] ? ' long' : ''}"><i></i>${v === 'wild' ? '' : mark}</span>${cap ? `<span class="cap">${cap}</span>` : `<span class="uc end">${ICON[v] || NUM[v] || v}${shape(c)}</span>`}`;
};

/* ---------- Monopolyo Areglo ---------- */
export const CASH = { 1: '#efe3b8', 2: '#f2b79a', 3: '#b9dc94', 4: '#8fc6ea', 5: '#c3a5ee', 10: '#f3c340' };
export const ACT = { breaker: '#6d28b8', no: '#c42a15', sly: '#c65a08', forced: '#0c7187', debt: '#4c6b12', birthday: '#bf1f6a', passgo: '#1f55c4', house: '#23804f', hotel: '#a3201a', double: '#37424f' };
const lum = h => [1, 3, 5].reduce((n, i, k) => n + parseInt(h.slice(i, i + 2), 16) * [.299, .587, .114][k], 0);
export const inkFor = h => (lum(h) > 140 ? '#17131f' : '#fff');
const bands = cs => { const n = cs.length; return `linear-gradient(90deg, ${cs.map((c, i) => `${SETS[c].hex} ${i / n * 100}% ${(i + 1) / n * 100}%`).join(',')})`; };
const wheel = cs => { const n = cs.length; return `conic-gradient(${cs.map((c, i) => `${SETS[c].hex} ${i / n * 360}deg ${(i + 1) / n * 360}deg`).join(',')})`; };
const ladder = c => `<span class="lad">${SETS[c].rent.map((r, i, a) => `<i${i === a.length - 1 ? ' class="all"' : ''}><u>${Array(i + 1).fill('<s></s>').join('')}</u><b>${r}M</b></i>`).join('')}</span>`;
const head = (bg, ink, val, title) => `<span class="dh" style="background:${bg};color:${ink}"><em>${val}M</em><b>${title}</b></span>`;
export function dealFace(id) {
  const c = CARDS[id], cs = c.colors;
  if (c.kind === 'money') return `<span class="note" style="--m:${CASH[c.v]}"><em>${c.v}M</em><b>${c.v}</b><i>million</i><em>${c.v}M</em></span>`;
  if (c.kind === 'prop') { const s = SETS[cs[0]]; return head(s.hex, inkFor(s.hex), c.v, c.name) + ladder(cs[0]) + `<small>${s.name}</small>`; }
  if (isProp(id)) return c.any ? `<span class="dh any" style="background:${bands(cs)}"></span><strong>Wild</strong><small>any colour</small><span class="dh any" style="background:${bands(cs)}"></span>`
    : cs.map((k, i) => `<span class="half" style="--s:${SETS[k].hex};color:${inkFor(SETS[k].hex)}"><b>${SETS[k].name}</b><i>${SETS[k].rent.join(' ')}</i></span>${i ? '' : `<strong class="thin">Wild <em>${c.v}M</em></strong>`}`).join('');
  if (c.kind === 'rent') return `<span class="dh" style="background:#17131f;color:#fff"><em>${c.v}M</em><b>Rent</b></span><span class="wheel" style="background:${wheel(cs)}"><i>${c.any ? '1' : 'All'}</i></span><small>${c.any ? 'any colour, one player' : cs.map(k => SETS[k].name).join(' or ')}</small>`;
  return head(ACT[c.act], '#fff', c.v, c.name) + `<span class="ic" style="--a:${ACT[c.act]}">${ACTIONS[c.act][1].replace('✖️2', '<b>x2</b>')}</span><small class="tell">${ACTIONS[c.act][2].split('. ')[0].replace(/\.$/, '')}</small>`;
}
