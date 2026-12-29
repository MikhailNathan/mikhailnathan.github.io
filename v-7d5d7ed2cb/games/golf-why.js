/* Golf-golfan: why somebody won, and where you lost it. No page needed, so the tests read the real sentences.
 * who(p) gives a name ("You" for yourself), me is your own id. */
import { hole } from '../shared/golf-courses.js';
const { min } = Math, some = (n, w = 'stroke') => `${n} ${w}${n === 1 ? '' : 's'}`, sum = l => l.reduce((a, b) => a + b, 0), join = l => (l.length < 2 ? l.join('') : `${l.slice(0, -1).join(', ')} and ${l.at(-1)}`);
export const totals = v => Object.fromEntries(v.order.map(p => [p, sum(v.sc[p] || [])]));
export const ranking = v => { const t = totals(v); return [...v.order].sort((a, b) => (a === v.winner ? -1 : b === v.winner ? 1 : t[a] - t[b])); };
export function whyEnded(v, who, me) {
  const w = v.winner, t = totals(v), rest = v.order.filter(p => p !== w), played = v.sc[w]?.length || 0, par = sum(v.list.slice(0, played).map(h => hole(h).par)), You = w === me;
  if (!v.sc[w]) return ['Everybody left the course.']; if (!rest.length) return [`${some(t[w])} for ${some(played, 'hole')}. Par is ${par}.`];
  const next = min(...rest.map(p => t[p])), level = rest.filter(p => t[p] === t[w]), have = p => (p === me ? 'you' : who(p)), pair = join([You ? 'You' : who(w), ...level.map(have)]), L = [];
  L.push(v.how === 'off' && !level.length ? 'The others in the play-off left.' : v.how === 'off' ? `${pair} both needed ${t[w]}, so the play-off decided: ${You ? 'your' : `${who(w)}'s`} ball was closest to the hole.` : v.how === 'back' ? `${pair} were level after three play-offs, so the last holes decided: ${You ? 'you were' : `${who(w)} was`} better there.` : v.how === 'lots' ? `${pair} were level on everything, so a draw decided.` : `${some(t[w])}, ${next - t[w]} fewer than ${join(rest.filter(p => t[p] === next).map(have))}. Fewest wins.`);
  if (level.length > 1) L[0] = L[0].replace(' both needed', ' all needed');
  if (!You && v.sc[me] && t[me] > t[w]) { let at = 0, most = 0; v.sc[me].forEach((n, i) => { const d = n - v.sc[w][i]; if (d > most) { most = d; at = i; } }); if (most > 0) L.push(`You lost the most on hole ${at + 1}, ${hole(v.list[at]).name}: ${v.sc[me][at]} strokes, and ${who(w)} needed ${v.sc[w][at]}.`); }
  return L;
}
