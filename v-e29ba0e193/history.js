// The history of your tansan, as a page of Tita's paper notebook: at her stall under My tansan, and in the casino when you tap your balance. The server writes and adds up the lines (wallet.js) and sends them only to you; this only shows them.
import { send, gameName } from './app.js';
import { caps } from './tansan.js';
import { say } from './shared/casa-kidlat.js';
import { COLORS } from './shared/casa.js';
import { KINDS } from './shared/casa-poker.js';
const TABLE = { bj: 'Blackjack', cg: 'Color Game', rl: 'Roulette', bc: 'Baccarat', sl: 'Slots', pk: 'Poker', mb: 'Pitong Buwan', rare: 'Rare Hand Bonus', pab: 'Pabitin' };
const WORDS = { new: 'Everybody begins with this', start: 'Balance when the history began', today: 'First match of the day', ach: 'Achievement', help: 'Free tansan from Tita', learn: 'Lesson with Tita', loan: 'Borrowed from Tita', paid: 'Paid back to Tita', join: 'Brought along from playing as a guest', seat: 'Bet taken along to another account', skip: 'Taken back from the table', dev: 'Set by the developer', gift: 'A gift from Nathan, who runs the game', other: 'Changed while the history was not kept' };
let data = null, only = false, shown = 60; const watch = new Set();
export const onLog = m => { data = m; for (const f of watch) f(); };
export const ask = () => send({ t: 'tita', do: 'log' });
export const listen = f => { watch.add(f); return () => watch.delete(f); };
export const fresh = (casino = false) => { only = casino; shown = 60; ask(); };
const sign = n => (n > 0 ? `+${caps(n)}` : n < 0 ? `−${caps(-n)}` : '0'), dayOf = t => { const d = new Date(t); return new Date(d.getFullYear(), d.getMonth(), d.getDate()).getTime(); };
const named = t => { const now = dayOf(Date.now()); return t === now ? 'Today' : t === dayOf(now - 432e5) ? 'Yesterday' : new Date(t).toLocaleDateString('en-GB', { weekday: 'long', day: 'numeric', month: 'long' }); };
const rows = n => `${n} round${n === 1 ? '' : 's'}`;
const text = l => (l.g === 'pab' ? '<b>Pabitin</b> your share, from the house' : l.g === 'rare' ? `<b>Rare Hand Bonus</b> at poker, ${(KINDS[l.q?.kind] || 'a rare hand').toLowerCase()}, from the house` : TABLE[l.g] ? `<b>${TABLE[l.g]}</b> bet ${caps(l.b)}, got ${caps(l.r)} back${l.q?.hands > 1 ? `, ${l.q.hands} hands` : ''}${l.q?.free ? `, ${l.q.free} free spins` : ''}${l.q?.hot ? `, Hot Color ${COLORS[l.q.hot[0]]?.[0]} x${l.q.hot[1]}` : ''}${l.q?.three ? ', three the same x2' : ''}${l.q?.lucky ? `, Lucky Number ${l.q.lucky[0]} x${l.q.lucky[1]}` : ''}${l.q?.pull ? `, Lucky Pull x${l.q.pull}` : ''}${l.q?.kid ? `, Kidlat ${l.q.kid.map(k => say(k.l, k.x)).join(' and ')}` : ''}` : l.g === 'back' ? `<b>Bet given back</b> ${caps(l.r)}, the round broke off` : l.g === 'match' ? `<b>${gameName(l.m) || 'A game'}</b> reward for the match` : `<b>${WORDS[l.g] || WORDS.other}</b>`);
/* The page itself. top: what stands above the lines, for the place it is shown in. */
export function page() {
  if (!data) return '<div class="tslip hbook"><p class="hempty">Tita is looking for your page...</p></div>';
  const all = [...data.log].reverse(), now = dayOf(Date.now()), today = all.filter(l => TABLE[l.g] && dayOf(l.t) === now), sum = {}; for (const l of today) { const s = (sum[l.g] ??= [0, 0]); s[0] += l.d; s[1]++; }
  const total = today.reduce((a, l) => a + l.d, 0), bet = today.reduce((a, l) => a + l.b, 0), cut = data.log.length >= 200 && dayOf(data.log[0].t) === now, list = only ? all.filter(l => TABLE[l.g] || l.g === 'back') : all; let day = 0;
  return `<div class="tslip hbook"><div class="hsum"><p><span>Today in the casino</span><b>${sign(total)}</b></p>${today.length ? `<small>${cut ? 'In the last 200 lines: ' : ''}${rows(today.length)}, bet ${caps(bet)}, got ${caps(bet + total)} back</small><ul>${Object.entries(sum).map(([k, [n, m]]) => `<li><span>${TABLE[k]} <i>${rows(m)}</i></span><b>${sign(n)}</b></li>`).join('')}</ul>` : '<small>No rounds yet today</small>'}</div>
    <div class="hpick" role="group" aria-label="What to show"><button data-h="all" aria-pressed="${!only}">Everything</button><button data-h="casino" aria-pressed="${only}">Only the casino</button></div>
    ${list.length ? `<div class="hhead" aria-hidden="true"><span></span><span>change</span><span>you have</span></div>${list.slice(0, shown).map(l => { const d = dayOf(l.t), head = d === day ? '' : `<h4>${named(d)}</h4>`; day = d; return `${head}<p class="hline"><span>${text(l)}${l.x ? ' <i>(as a guest)</i>' : ''}</span><b>${['new', 'start'].includes(l.g) ? '' : sign(l.d)}</b><b>${l.x ? '' : caps(l.h)}</b></p>`; }).join('')}` : '<p class="hempty">Nothing here yet.</p>'}
    ${list.length > shown ? '<button data-h="more" class="hmore">Older lines</button>' : ''}${data.on ? `<p class="hfoot">You have ${caps(data.on)} on a table right now. They count as yours until the round is over.</p>` : ''}</div>`;
}
export function pick(b) { const h = b.dataset.h; if (h === 'more') shown += 70; else { only = h === 'casino'; shown = 60; } }
