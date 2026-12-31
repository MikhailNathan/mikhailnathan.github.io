/* Monopolyo Areglo: why the game is over, in words. No page here: the screen (deal.js) passes how to write a name, so the tests read the same sentences.
 * who(p) -> { n: the name, you, left: no longer in the room }. v.end comes from the server; matches saved by an older version have none, and then only the sets are named. */
import { CARDS, SETS, full, isProp } from '../shared/deal-cards.js';
const and = l => (l.length < 2 ? l.join('') : `${l.slice(0, -1).join(', ')} and ${l.at(-1)}`), sets = n => `${n} set${n === 1 ? '' : 's'}`;
const label = id => (CARDS[id].kind === 'wild' ? 'a wild card' : CARDS[id].name), color = c => SETS[c].name;
const cards = (ids, more) => { const w = ids.filter(id => CARDS[id].kind === 'wild').length; return and([...ids.filter(id => CARDS[id].kind !== 'wild').map(label), ...(w ? [w === 1 ? 'a wild card' : `${w} wild cards`] : []), ...(more ? ['more'] : [])]); };
const at = (who, p) => { const x = who(p); return x.you ? 'you' : x.left ? 'a player who left' : x.n; }, first = (who, p) => { const x = who(p); return x.you ? 'You' : x.left ? 'A player who left' : x.n; };

// -> { lines, rows }: rows for everybody, the winner first and then whoever was closest: { p, done, colors }
export function story(v, who) {
  const w = v.winner, W = first(who, w), wt = at(who, w), you = who(w).you, need = v.rules.sets, e = v.end, lines = [], by = e?.by && e.by !== w ? e.by : null;
  const colors = p => { const c = v.p[p].sets.filter(full).map(x => x.color); return v.rules.dup ? c : [...new Set(c)]; }, others = v.order.filter(p => p !== w).sort((a, b) => v.done[b] - v.done[a]);
  const rows = [w, ...others].map(p => ({ p, done: v.done[p], colors: colors(p) }));
  if (v.done[w] < need) { // nobody left to play against
    lines.push(`Everybody else left the game, so ${wt} ${you ? 'win' : 'wins'} with ${v.done[w]} of ${need} sets.`); return { lines, rows };
  }
  if (e?.made?.length) {
    const made = `${and(e.made.map(color))}`, card = cards(e.ids, e.more), finish = `${you ? 'your' : 'the'} ${made} set${e.made.length > 1 ? 's' : ''}`, from = p => at(who, p);
    if (e.t === 'play') lines.push(`${W} played ${card} and finished ${finish}.`);
    if (e.t === 'move') lines.push(`${W} moved a wild card and finished ${finish}.`);
    if (e.t === 'breaker') lines.push(`${W} took the whole ${made} set from ${from(e.from)} with a Deal Breaker.`);
    if (e.t === 'sly') lines.push(`${W} took ${card} from ${from(e.from)} with a Sly Deal and finished ${finish}.`);
    if (e.t === 'forced') lines.push(by ? `${first(who, by)} played a Forced Deal: ${wt} gave ${label(e.took)} and got ${card}, and that finished ${finish}. So ${wt} ${you ? 'win' : 'wins'} on ${who(by).you ? 'your' : who(by).left ? "somebody else's" : `${from(by)}'s`} turn.` : `${W} got ${card} from ${from(e.from)} with a Forced Deal and finished ${finish}.`);
    if (e.t === 'pay') lines.push(`${first(who, e.payer)} owed ${wt} ${e.amount}M${e.act === 'rent' ? ` rent for ${color(e.color)}` : e.act === 'birthday' ? ' for a birthday' : ' because of a Debt Collector'} and paid with ${card}. That finished ${finish}.`);
  }
  else if (e && e.t !== 'left' && e.t !== 'sets') lines.push(`${W} gave up a card, and the cards left on ${you ? 'your' : 'their'} table completed a set.`); // rare: a set of only wild cards counts once a real card slides in
  lines.push(`${W} ${you ? 'have' : 'has'} ${v.done[w]} complete sets: ${and(rows[0].colors.map(color))}.`);
  const tied = (e?.tie || []).filter(p => v.done[p] >= need), best = v.done[others[0]], close = others.filter(p => v.done[p] === best);
  if (tied.length) lines.push(`${first(who, tied[0])} also got to ${sets(v.done[tied[0]])} in the same trade. When that happens, the player whose turn it is wins.`);
  else if (others.length) lines.push(best ? `${first(who, close[0])}${close.length > 1 ? ` and ${close.length > 2 ? `${close.length - 1} others` : at(who, close[1])}` : ''} ${close.length > 1 || who(close[0]).you ? 'were' : 'was'} closest, with ${best} of ${sets(need)}.` : 'Nobody else had a complete set.');
  return { lines: lines.map(l => l.replaceAll('..', '.')), rows }; // "Electric Co." at the end of a sentence
}
