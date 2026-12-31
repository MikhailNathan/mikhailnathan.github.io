/* Isa: the words for how somebody won and why somebody is out. No page needed, so the tests read the real sentences.
 * who(p) gives a name ("You" for yourself), me is your own id. Anything an older saved match does not know is left out. */
export const COLOR = { r: 'Red', y: 'Yellow', g: 'Green', b: 'Blue' }, LIMIT = 25;
export const TITLE = { skip: 'Skip', rev: 'Reverse', wild: 'Wild', all: 'Discard all', every: 'Skip everyone', 'r+4': 'Wild reverse +4', roul: 'Colour roulette' };
export const cards = n => `${n} card${n === 1 ? '' : 's'}`, cap = t => t.replace(/^a player who left$/, 'A player who left');
export const cardName = c => (c.c === 'w' ? TITLE[c.v] || `Wild ${c.v}` : `${COLOR[c.c]} ${TITLE[c.v] || c.v}`).toLowerCase();
// "had to take 16 cards and got to 31": what the last draw was, and where it ended.
const fall = f => `${{ take: `had to take ${cards(f.k)} and `, roul: `drew ${cards(f.k)} at the colour roulette and `, draw: `drew ${cards(f.k)} to find one that fits and `, catch: `forgot to call Isa, took ${cards(f.k)} and ` }[f.why] || ''}got to ${f.n}`;

// Why you are out, for as long as you watch.
export const outText = (v, me) => { const f = v.fell?.find(f => f.pid === me); return f ? `You ${fall(f)}. At ${LIMIT} you are out` : `You reached ${LIMIT} cards, so you are out`; };
// What goes on the pile now, and why the card you tapped does not.
const DRAWS = ['+2', '+4', 'r+4', '+6', '+10'], WORTH = { '+2': 2, '+4': 4, 'r+4': 4, '+6': 6, '+10': 10 };
export const needs = v => { const t = v.top, colour = COLOR[v.color].toLowerCase(); if (v.pending) return v.mercy ? `a +${WORTH[t.v]} or higher` : t.v === '+2' ? 'a +2 or a +4' : 'a +4'; const sign = t.c === 'w' ? '' : /^\d$/.test(t.v) ? `any ${t.v}` : DRAWS.includes(t.v) ? `any ${t.v}` : `any ${TITLE[t.v]}`; return `${colour}${sign ? `, ${sign}` : ''} or black`; };
export function whyNot(c, v, me, who) {
  if (v.turn !== me) return `${cap(who(v.turn))} ${who(v.turn) === 'You' ? 'are' : 'is'} playing. Wait for your turn.`; if (v.roulette) return 'Pick a colour first.'; if (v.pending) return `That does not stop the ${v.pending} cards. You need ${needs(v)}.`; if (v.drew) return 'Only the card you just drew can go now.';
  return c.v === '+4' && c.c === 'w' && !v.mercy && !v.any4 ? `A wild +4 only goes when you have no ${COLOR[v.color].toLowerCase()} card.` : `${c.c === 'w' ? 'That card' : `${COLOR[c.c]} ${(TITLE[c.v] || c.v).toLowerCase()}`} does not fit. You need ${needs(v)}.`;
}
export const nextOf = v => { const n = v.order.length, i = v.order.indexOf(v.turn); return n < 3 || i < 0 || v.winner ? null : v.order[(i + v.dir + n) % n]; };
// The move that ended it, while its cards are still in the air.
export const lastMove = (v, who) => { const f = v.fell?.at(-1); return v.counts[v.winner] === 0 ? `${who(v.winner)} played the last card` : v.won === 'out' && f ? `${who(f.pid)} got to ${f.n} cards. ${LIMIT} or more is out` : ''; };

export function endText(v, who, me) {
  const w = v.winner, small = p => (p === me ? 'you' : who(p)), mine = v.counts[w], fell = v.fell || [], out = v.out || [], old = out.filter(p => !fell.some(f => f.pid === p)), title = cap(who(w)), sub = w === me ? 'win' : 'wins';
  const before = (gone, say) => { const a = [...gone.filter(f => who(f.pid) !== 'a player who left').map(f => [f.pid, f.n]), ...old.map(p => [p])]; return a.length ? ` ${say}: ${a.map(([p, n], i) => n ? `${small(p)} ${n}${i ? '' : ' cards'}` : small(p)).join(', ')}.` : ''; };
  if (mine === 0) {
    const along = v.recent?.at(-1)?.along, left = v.order.filter(p => p !== w).sort((a, b) => v.counts[a] - v.counts[b]);
    const held = left.length === 1 ? ` ${cap(who(left[0]))} still had ${cards(v.counts[left[0]])}.` : left.length ? ` Still in hand: ${left.map((p, i) => `${small(p)} ${i ? v.counts[p] : cards(v.counts[p])}`).join(', ')}.` : '';
    return { title, sub, note: `No cards left. The last one was a ${cardName(v.top)}${along ? `, and it threw away ${along} more` : ''}.${held}${before(fell, `Out at ${LIMIT} cards or more`)}` };
  }
  if (!v.mercy || (v.won === 'left' && !out.length)) return { title, sub, note: `Everyone else left the game. ${cap(who(w))} still had ${cards(mine)}.` };
  const last = v.won === 'out' && fell.at(-1);
  return { title, sub, note: `The last one still in, with ${cards(mine)}.${last ? ` ${cap(who(last.pid))} ${fall(last)}. ${LIMIT} or more is out.` : v.won === 'left' ? ' The last opponent left the game.' : ''}${before(last ? fell.slice(0, -1) : fell, last ? 'Out before that' : `Out at ${LIMIT} cards or more`)}` };
}
