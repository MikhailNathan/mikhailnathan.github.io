// Baccarat on the page: the lines that say what happens and why, the labels over the two sides, the last winners, and the simple view. A card counts here only after it has turned over in the room.
import { outcome, num } from '../shared/casa-win.js';
import { SIDES, RULES, plain, nine, side, playerDraws, bankerDraws } from '../shared/casa-boards.js';
const NAME = k => SIDES[k].name, HANDS = ['player', 'banker'], ONE = { player: 'P', banker: 'B', tie: 'T' };
/* What is going on, from the cards that lie open only. p, b: open cards; laid: how many lie there in all. The third card follows fixed rules, so it can be told as soon as both sides are open. */
export function story(p, b, laid) {
  if (laid < 4) return 'Two cards for each side, face down.'; const P = nine(p), B = nine(b);
  if (!p.length) return 'The Player side is turned first.'; if (p.length < 2) return `The Player side currently has ${P}. One card to turn.`;
  if (!b.length) return `The Player side has ${P}. Now the Banker side.`; if (b.length < 2) return `The Player side has ${P}, the Banker side currently ${B}.`;
  const two = p.slice(0, 2), P2 = nine(two), B2 = nine(b.slice(0, 2)); if (p.length < 3 && playerDraws(two, b)) return `The Player side has ${P} and takes a third card.`;
  if (b.length < 3 && bankerDraws(p, b)) return `${p.length > 2 ? `Player now has ${P}. ` : `Player has ${P} and stays. `}The Banker side has ${B} and takes a third card.`;
  if (p.length < 3 && b.length < 3) return `Player has ${P}, Banker has ${B}. ${P2 > 7 || B2 > 7 ? 'With an 8 or 9 nobody takes a card.' : 'Both sides stay.'}`;
  return `Player has ${P}, Banker has ${B}.${b.length < 3 ? ' The Banker side stays.' : ''}`;
}
export function told(c) { const P = nine(c.player), B = nine(c.banker), w = side(c.player, c.banker); return w === 'tie' ? `Both have ${P}: a tie. ` : `${NAME(w)} wins, ${Math.max(P, B)} to ${Math.min(P, B)}. ${w === 'banker' && B === 6 ? 'With 6 it pays half. ' : ''}`; }
export const baccarat = c => {
  const t = () => c.v.bc, open = k => { const b = t(); return b[k].filter((x, i) => x >= 0 && (!c.scene || c.scene.known('bc', `${b.round}:${k}:${i}`))); }, winner = () => (t().phase === 'pay' ? side(t().player, t().banker) : null), word = k => { const w = winner(); return w === 'tie' ? 'tie' : w === k ? 'wins' : ''; };
  const beads = () => { const l = t().past; return l.length ? `<div class="cspast csbcpast"><small>Last winners</small><span>${l.slice(c.small ? -6 : -10).reverse().map(k => `<i class="${k}" role="img" aria-label="${NAME(k)}">${ONE[k]}</i>`).join('')}</span><small class="csnote">${c.small ? 'No hint for the next one.' : 'They say nothing about the next round.'}</small></div>` : ''; }; let was = null;
  return {
    keys: Object.keys(SIDES), go: 'Deal', name: k => `${NAME(k)}, pays ${SIDES[k].pays} to 1${k === 'banker' ? ', a win with 6 pays half' : ''}`, ask: 'Which side gets closer to 9? Pick a cap, then tap a field.', without: 'If you get up now, the cards are turned without you.', badge: () => '', lose: 'Your bet goes to the house.',
    hit: (b, k) => (RULES.bc.back(k, 2, b) ? 1 : 0), run: b => story(open('player'), open('banker'), b.player.length + b.banker.length), result: told, past: beads,
    pin(id) {
      const b = t(); if (id.startsWith('my:')) { const k = id.slice(3), n = b.bets[c.me]?.[k]; if (!n) return ['', '']; if (b.phase !== 'pay') return [`<b>${num(n)}</b>`, 'csbcmy']; const o = outcome(n, RULES.bc.back(k, n, plain(b.bets[c.me], b))); return [`<b>${o.kind === 'lost' ? `-${num(n)}` : o.tag}</b>`, `csbcmy ${{ win: 'won', lost: 'lost' }[o.kind] || 'even'}`]; }
      const l = open(id), w = word(id); return l.length ? [`<small>${NAME(id)}</small><b>${nine(l)}</b>${w ? `<em>${w}</em>` : ''}`, `csbcside ${w === 'wins' ? 'won' : w ? 'even' : ''}`] : ['', ''];
    },
    flat: (b, my, off, hit) => `<div class="csbc ${b.phase === 'pay' ? 'told' : ''}">${Object.keys(SIDES).map(k => `<button data-on="${k}" class="${k} ${hit(k) ? 'hit' : ''}" ${off} aria-label="${NAME(k)}, pays ${SIDES[k].pays} to 1${k === 'banker' ? ', a win with 6 pays half' : ''}${my[k] ? `, your bet ${my[k]}` : ''}"><b>${NAME(k)}</b><small>${SIDES[k].pays} to 1</small><small>${k === 'banker' ? 'with 6: half' : '&nbsp;'}</small><em>${my[k] ? `Your bet ${num(my[k])}` : '&nbsp;'}</em></button>`).join('')}</div>`,
    top() { const b = t(); return `<div class="csbchands">${HANDS.map(k => { const l = open(k), w = word(k); return `<div class="${w === 'wins' ? 'won' : ''}"><b>${NAME(k)}${l.length ? ` <u>${nine(l)}</u>` : ''}${w ? ` <em>${w}</em>` : ''}</b><span>${b[k].map(x => c.lit(x, b.bolts)).join('')}</span></div>`; }).join('')}</div><div class="csbclast">${b.phase === 'bet' ? beads() : ''}</div>`; },
    sounds(first) { const b = t(), all = [...b.player, ...b.banker], now = { round: b.round, laid: all.length, open: all.filter(x => x >= 0).length, phase: b.phase }, w = was; was = now; if (first || !w || b.phase !== 'roll') return; const late = c.scene && !c.calm(); if (w.phase !== 'roll') c.sfx('turn'); if (now.laid > (w.round === now.round ? w.laid : 0)) { c.sfx('draw'); if (now.laid > 4) { c.sfx('heart', 600); c.sfx('heart', 1400); } } if (now.open > w.open) c.sfx('card', late ? (now.open === 1 || now.open === 3 ? 260 : 500) : 0); },
  };
};
