/* What somebody hears when a bet is over, the same at every table of Casa Suwerte: the page and the tests use it.
 * The big number is always everything that comes back to you, your own bet with it: exactly what your balance goes up by. How much of it was the bet stands small beneath.
 *   outcome(bet, got) -> { kind: 'win' | 'even' | 'part' | 'lost', total, line, small, tag }
 *   line: a whole sentence for you, small: how the number is made up, tag: two words for a name or a hand */
export const num = n => Number(n || 0).toLocaleString('en');
export function outcome(bet, got, { how = '', lost = 'Nothing back this time.' } = {}) {
  bet = Math.floor(bet || 0); got = Math.floor(got || 0); const o = (kind, line, small, tag) => ({ kind, total: got, line, small, tag });
  if (got <= 0) return o('lost', lost, '', 'Lost');
  if (got > bet) return o('win', `You win ${num(got)}${how ? ` ${how}` : ''}`, `${num(bet)} bet + ${num(got - bet)} won`, `Wins ${num(got)}`);
  if (got === bet) return o('even', `You get your bet back: ${num(got)}`, '', 'Bet back');
  return o('part', `You get ${num(got)} back of ${num(bet)}`, '', `${num(got)} back`);
}
/* How big a win is, against the bet: 0 no win at all (also when a part of the bet comes back), 1 up to five times the bet, 2 up to twenty times, 3 more. What the page and the dealer do about it follows only this. */
export const size = (bet, got) => (!(got > bet) ? 0 : got < bet * 5 ? 1 : got < bet * 20 ? 2 : 3);
/* The same as one piece of html. before: what comes first ("The ball stops on 7. "), more: a line of its own beneath, for example every hand of a split. */
export const told = (o, { before = '', more = '' } = {}) => `${before}${o.line}${/[.!]$/.test(o.line) ? '' : '.'}${[o.small, more].filter(Boolean).map(t => `<small>${t}</small>`).join('')}`;
/* Several hands of one person: a short line for each. */
export const each = hands => hands.map((h, i) => `Hand ${i + 1}: ${({ win: `wins ${num(h.got)}`, even: 'bet back', part: `${num(h.got)} back`, lost: h.res === 'bust' ? 'bust' : 'lost' })[outcome(h.bet, h.got).kind]}`).join(' · ');
