/* Monopolyo: why somebody is out and why the game is over, in words. No page here: the screen (monopoly.js) passes how to write a name, so the tests read the same sentences.
 * who(p) -> { n: the name, you, left: no longer in the room }. v.gone and v.worth come from the server; matches saved by an older version have no gone, and debts without a why. */
export const and = l => (l.length < 2 ? l.join('') : `${l.slice(0, -1).join(', ')} and ${l.at(-1)}`);
const at = (who, p) => { const x = who(p); return x.you ? 'you' : x.left ? 'a player who left' : x.n; }, first = (who, p) => { const x = who(p); return x.you ? 'You' : x.left ? 'A player who left' : x.n; };
const owed = (g, who) => `${g.to ? at(who, g.to) : 'the bank'} ${g.amount}${g.why ? ` for ${g.why}` : ''}${g.all > g.amount ? ` (${g.all} with other debts)` : ''}`;
const short = g => (g.can >= g.all ? 'gave up' : `${g.all - g.can} short`);

// One bankruptcy or one player leaving, as whole sentences: for the moment it happens, and for the end.
export function outLine(g, who) {
  if (g.left) return who(g.by).left ? 'A player left the game.' : `${first(who, g.by)} left the game.`;
  return `${first(who, g.by)} owed ${owed(g, who)} and ${g.can >= g.all ? 'gave up.' : `could not pay: ${short(g)}${g.can > g.cash ? ', even after selling everything' : ''}.`}`;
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
