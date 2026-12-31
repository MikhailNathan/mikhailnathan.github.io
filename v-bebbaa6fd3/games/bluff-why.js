/* Bolero: the words for what was turned over, who drinks and why somebody is out. No page needed, so the tests read the real sentences.
 * who(p) gives a name ("You" for yourself), me is your own id. */
export const NAMES = { moon: 'Moons', star: 'Stars', crown: 'Crowns' }, ONE = { moon: 'Moon', star: 'Star', crown: 'Crown', wild: 'Wild' }, ORDER = ['moon', 'star', 'crown', 'wild'];
export const plural = (n, v) => `${n} ${n === 1 ? ONE[v] : NAMES[v] || 'Wilds'}`;
const cap = t => t.replace(/^a player who left$/, 'A player who left'), low = t => t[0].toLowerCase() + t.slice(1), all = n => (n === 2 ? 'Both' : `All ${n}`);
const kinds = cards => ORDER.map(v => [cards.filter(c => c.v === v).length, v]).filter(([n]) => n), some = (n, v) => (n === 1 ? `a ${ONE[v]}` : plural(n, v)), list = a => a.map(k => some(...k)).join(', ').replace(/, ([^,]*)$/, ' and $1');

// What the cards were, against what was said: "One was a Moon".
export function truth(cards, rank) {
  const n = cards.length, odd = cards.filter(c => c.v !== rank && c.v !== 'wild'), k = kinds(odd.length ? odd : cards), wilds = cards.every(c => c.v === 'wild') ? ', and Wilds always count' : '';
  if (n === 1) return `It was ${some(1, cards[0].v)}${wilds}`;
  if (odd.length && odd.length < n) return odd.length === 1 ? `One was ${some(...k[0])}` : k.length === 1 ? `${odd.length} were ${NAMES[k[0][1]]}` : `${odd.length} were wrong: ${list(k)}`;
  return k.length === 1 ? `${all(n)} were ${NAMES[k[0][1]] || 'Wilds'}${wilds}` : `${all(n)} were ${odd.length ? 'wrong' : 'true'}: ${list(k)}`;
}
export const FLIP = 220; // the called cards turn over one after the other, so many ms apart
// What you are about to do, before you do it: is it true, and what happens when your hand is empty. rest: who else still has cards.
export function about(cards, rank, left, rest, who) {
  const odd = cards.filter(c => c.v !== rank && c.v !== 'wild'), n = cards.length;
  return `${!odd.length ? 'This is true' : `This is a lie: ${odd.length === n ? (n === 1 ? `it is ${some(1, odd[0].v)}` : 'none of them fits') : `${odd.length} of the ${n} ${odd.length === 1 ? 'does' : 'do'} not fit`}`}.${left ? '' : rest.length === 1 ? ` Then your hand is empty, so ${who(rest[0])} has to call it.` : ' Then your hand is empty and you sit out the rest of this round.'}`;
}
export const verdict = (r, rank, who) => `${cap(who(r.by))} said ${plural(r.cards.length, rank)}. ${truth(r.cards, rank)}.`;
export const drinks = (r, who, me) => { const p = r.lied ? r.by : r.caller; return p === me ? (r.lied ? 'You lied, so you drink' : 'It was true, so you drink') : `${cap(who(p))} ${r.lied ? 'lied' : 'was wrong'} and has to drink`; };

// Which cup it was and how bad the odds were. The bad cup is always the last one somebody drank.
export function pepper(v, p, drinker) {
  const drunk = v.cups[p] || [], left = v.nCups - drunk.length + 1, bad = v.peppers; if (!drunk.length) return '';
  return `${drinker ? `${drinker} drank cup ${drunk.at(-1) + 1} and it` : `Cup ${drunk.at(-1) + 1}`} was ghost pepper${left === 1 ? ', the last cup left' : bad >= left ? `: ${left === 2 ? 'both' : `all ${left}`} cups left were bad` : `: ${bad} of the ${left} cups left ${bad === 1 ? 'was' : 'were'} bad`}.`;
}

export function endText(v, who, me) {
  const w = v.winner, l = v.last, r = v.reveal, had = v.nCups - (v.cups[w]?.length || 0), title = cap(who(w)), sub = w === me ? 'win' : 'wins';
  const end = `${title} still had ${had} of ${v.nCups} cups after ${v.round} round${v.round === 1 ? '' : 's'}.`, out = v.order.filter(p => p !== w);
  if (!(l?.hot && l.round === v.round)) return { title, sub, note: `${out.length ? 'The last opponent left the game' : 'Everyone else left the game'}. ${end}` };
  const what = r?.cards?.length && r.by && r.caller ? r.lied ? `${cap(who(r.by))} said ${plural(r.cards.length, v.rank)}, but ${low(truth(r.cards, v.rank))}.` : `${cap(who(r.caller))} called ${r.by === me ? 'you' : who(r.by)} a liar over ${plural(r.cards.length, v.rank)}, but ${low(truth(r.cards, v.rank))}.` : `${cap(who(l.pid))} went out last.`;
  return { title, sub, note: `${what} ${pepper(v, l.pid, cap(who(l.pid)))} ${end}` };
}
