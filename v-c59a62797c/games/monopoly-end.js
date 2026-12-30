/* Monopolyo: why somebody is out and why the game is over, in words. No page here: the screen (monopoly.js) passes how to write a name, so the tests read the same sentences.
 * who(p) -> { n: the name, you, left: no longer in the room }. v.gone and v.worth come from the server; matches saved by an older version have no gone, and debts without a why. */
import { BOARD } from '../shared/mono-board.js';
export const and = l => (l.length < 2 ? l.join('') : `${l.slice(0, -1).join(', ')} and ${l.at(-1)}`);
const at = (who, p) => { const x = who(p); return x.you ? 'you' : x.left ? 'a player who left' : x.n; }, first = (who, p) => { const x = who(p); return x.you ? 'You' : x.left ? 'A player who left' : x.n; };
const owed = (g, who) => `${g.to ? at(who, g.to) : 'the bank'} ${g.amount}${g.why ? ` for ${g.why}` : ''}${g.all > g.amount ? ` (${g.all} with other debts)` : ''}`;
const short = g => (g.can >= g.all ? 'gave up' : `${g.all - g.can} short`);

// One bankruptcy or one player leaving, as whole sentences: for the moment it happens, and for the end.
export function outLine(g, who) {
  if (g.left) return who(g.by).left ? 'A player left the game.' : `${first(who, g.by)} left the game.`;
  return `${first(who, g.by)} owed ${owed(g, who)} and ${g.can >= g.all ? 'gave up.' : `could not pay: ${short(g)}${g.can > g.cash ? ', even after selling everything' : ''}.`}`;
}
/* What the last roll came to, for the card of the space: p rolled between the views `was` and `v`. { i: the space, paid: what it cost or gave (below 0: p paid), to: who got it }. Later views only change who owns it: facts() reads that. */
export function landing(v, was, p) {
  const x = v.p[p], i = x.pos, q = BOARD[i], o = v.own[i], debt = v.debts?.find(d => d.from === p); if (x.out) return null; if (x.jail && !was.p[p].jail) return { p, i: 10, jailed: true };
  if (x.jail) return { p, i: 10, stays: true }; if (q.price && o && o.by !== p && was.own[i]?.by === o.by) { const paid = debt?.to === o.by ? debt.amount : v.p[o.by].cash - (was.p[o.by]?.cash ?? 0); return { p, i, paid: Math.max(0, paid), to: o.by, owes: debt?.to === o.by }; }
  return { p, i, fresh: !o || was.own[i]?.by !== o.by };
}
// { what: a short line about the space, big: what it means now }, in words. who as above.
export function facts(l, v, who) {
  const q = BOARD[l.i], o = v.own[l.i], you = who(l.p).you, rent = q.rent ? `Rent ${q.rent[0]}` : q.kind === 'rail' ? 'Rent 25 to 200' : 'Rent 4x or 10x the dice', now = rent.replace("Rent", "Rent is now");
  if (l.jailed) return { what: 'Goes straight to jail', big: you ? 'You wait here' : 'Waits here' }; if (l.stays) return { what: 'Still locked up', big: 'No doubles' };
  if (q.price) {
    if (l.to) return { what: `${first(who, l.to)} ${who(l.to).you ? 'own' : 'owns'} this`, big: l.paid ? `${you ? 'You' : who(l.p).n} ${l.owes ? (you ? 'owe' : 'owes') : you ? 'pay' : 'pays'} ${at(who, l.to)} ${l.paid}` : o?.mort ? 'Mortgaged: no rent' : 'No rent this time' };
    if (!o) return { what: `Nobody owns it. ${rent}`, big: v.auction?.sq === l.i ? 'In the auction' : `For sale: ${q.price}` };
    if (o.by !== l.p) return { what: now, big: `Sold to ${at(who, o.by)}` }; return l.fresh ? { what: now, big: `${you ? 'You bought' : 'Bought'} it for ${v.auction ? '' : q.price}`.replace(/ for $/, '') } : { what: `${you ? 'Your' : 'Their'} own place`, big: 'No rent to pay' };
  }
  return { go: { what: 'Start', big: `Collects ${v.opts?.land ? v.opts.salary * 2 : v.opts?.salary ?? 200}` }, tax: { what: 'Tax', big: `${you ? 'You pay' : 'Pays'} ${q.amount}` }, card: { what: 'A surprise', big: 'Draws a card' }, jail: { what: 'Only a visit', big: 'Nothing happens' }, parking: { what: 'A free rest', big: v.opts?.pot ? 'Takes the jackpot' : 'Nothing happens' }, gotojail: { what: '', big: 'Goes to jail' } }[q.kind];
}
// The end: lines to read, and a row for everybody, the winner first: { p, worth } or { p, out, why }.
export function story(v, who) {
  const w = v.winner, in_ = Object.keys(v.worth).sort((a, b) => (b === w) - (a === w) || v.worth[b] - v.worth[a] || v.order.indexOf(a) - v.order.indexOf(b)), gone = [...(v.gone || [])].reverse(), lost = v.order.filter(p => !in_.includes(p) && !gone.some(g => g.by === p));
  const rows = [...in_.map(p => ({ p, worth: v.worth[p] })), ...gone.map(g => ({ p: g.by, out: `${g.left ? 'left' : 'bankrupt'} in round ${g.round}`, why: g.left ? '' : `owed ${owed(g, who)}, ${short(g)}` })), ...lost.map(p => ({ p, out: 'out', why: '' }))];
  const has = who(w).you ? 'have' : 'has', win = who(w).you ? 'win' : 'wins', lines = [], n = v.order.length - 1;
  if (in_.length > 1) {
    const top = v.worth[w], same = in_.filter(p => p !== w && v.worth[p] === top), next = in_.filter(p => p !== w && v.worth[p] === v.worth[in_[1]]);
    lines.push(`Time is up${v.opts?.rounds ? ` after ${v.opts.rounds} rounds` : ''}, and the richest player wins.`);
    lines.push(same.length ? `It is a tie! ${same.length > 2 && same.length === in_.length - 1 ? `All ${in_.length} players have` : `${and([first(who, w), ...same.map(p => at(who, p))])} ${same.length > 1 ? 'all' : 'both'} have`} ${top}. In a tie, whoever comes first in the turn order wins, and that is ${at(who, w)}.` : `${first(who, w)} ${has} ${top}, ${top - v.worth[in_[1]]} more than ${and(next.map(p => at(who, p)))}.`);
  } else {
    const broke = gone.filter(g => !g.left).length, left = gone.length - broke;
    if (lost.length) lines.push(`Everybody else is out, so ${at(who, w)} ${win}.`);
    else if (!broke) lines.push(`${n === 1 ? 'The other player' : 'Everybody else'} left the game, so ${at(who, w)} ${win}.`);
    else if (n > 1) lines.push(left ? `Nobody else is still in the game: ${broke} went bankrupt and ${left} left.` : 'Everybody else is bankrupt.');
    const mine = gone.find(g => !g.left && who(g.by).you); if (n > 1 && n < 5 && mine) { lines.push(outLine(mine, who)); rows.find(r => r.p === mine.by).why = ''; } // yours in a line of its own, not twice
    if (n === 1 && gone[0] && !gone[0].left) lines.push(outLine(gone[0], who)); // with more players the rows say it for everybody
  }
  return { lines, rows, count: in_.length > 1 ? 'Counted: cash, places and buildings at full price. A mortgaged place counts half.' : '' };
}
