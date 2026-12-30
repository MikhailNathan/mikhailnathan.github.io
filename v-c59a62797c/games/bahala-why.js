/* Bahala Na: the sentences that say why. No page in here, so the tests can read them.
 * nm(id): how to call somebody ('You' for yourself; already safe to put on a page). The rules write @p1@ for a player and ~0132:2~ for a row of pistons with the third one marked. */
const MID = n => (n === 'You' ? 'you' : n === 'Left player' ? 'a player who left' : n), cap = t => (t[0] === '&' || t[0] === '<' ? t : t[0].toUpperCase() + t.slice(1)), and = l => (l.length < 2 ? l.join('') : `${l.slice(0, -1).join(', ')} and ${l.at(-1)}`), s = n => (n === 1 ? '' : 's');
// One reason, ready for the page. shape(i): the picture of a piston, called: its name.
export const reason = (why, nm, shape = i => i, called = ['circle', 'square', 'triangle', 'cross']) => cap(why.replace(/@(\w+)@/g, (_, p) => MID(nm(p))).replace(/~([0-3]+):?(\d*)~/g, (_, row, bad) => `<span class="bseq" role="img" aria-label="${[...row].map(i => called[i]).join(', ')}">${[...row].map((x, i) => `<i class="${bad !== '' && i === +bad ? 'bad' : ''}">${shape(x)}</i>`).join('')}</span>`));
// The same steps as finish() in games/bahala.js: points, then most often best, then most machines survived, then drawn by lot.
export function endNote(v, nm) {
  const who = p => MID(nm(p)), W = who(v.winner), you = W === 'you', list = (l, of) => l.map(p => `${who(p)} ${of[p]}`).join(', '), by = of => (a, b) => of[b] - of[a] || (b === v.winner) - (a === v.winner);
  if (v.order.length === 1) return `Everybody else left, so ${you ? 'you are' : `${W} is`} the last one here. The match stopped at machine ${v.round + 1} of ${v.rounds}, with ${v.score[v.winner]} point${s(v.score[v.winner])}.`;
  const top = [...v.order].sort(by(v.score)), most = v.score[v.winner], long = Math.max(...v.order.map(p => v.lived[p])), safe = v.order.filter(p => v.lived[p] === long), out = []; let tied = top.filter(p => v.score[p] === most);
  if (tied.length < 2) { const n = most - v.score[top[1]]; out.push(`${cap(W)} ${you ? 'win' : 'wins'} by ${n} point${s(n)}`); }
  else {
    out.push(`${cap(and(tied.map(who)))} tied on ${most} point${s(most)}`);
    for (const [of, what] of [[v.first, 'who was best most often'], [v.lived, 'who survived the most machines']]) {
      if (tied.length < 2) break; const n = Math.max(...tied.map(p => of[p])), left = tied.filter(p => of[p] === n), all = list([...tied].sort(by(of)), of);
      out.push(`Then ${what}: ${left.length === 1 ? `${all}, so ${W} ${you ? 'win' : 'wins'}` : left.length === tied.length ? `also a tie, ${n} each` : `${all}, so ${left.length > 2 ? left.length : and(left.map(who))} are still tied`}`); tied = left;
    }
    if (tied.length > 1) out.push(`So it was drawn by lot, and ${W} won`);
  }
  return `${out.join('. ')}.<br>Points: ${list(top, v.score)}.${long ? `<br>Hardest to kill: ${safe.length === v.order.length ? 'everybody' : and(safe.map(who))}, with ${long} of ${v.rounds} machines survived.` : ''}`;
}
