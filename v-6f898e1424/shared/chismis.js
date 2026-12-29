import { readMs } from './read.js';
/* Chismis: how the answers are uncovered, one at a time. The server needs it to know how long that takes, the screen to play it.
 * First the lies nobody fell for, together. Then every lie that caught somebody, the most successful one last. Then the truth. */
export const FELL = 900, NAME = 200; // ms: when the first name sticks to a lie, and between two names
const clamp = (n, a, b) => Math.max(a, Math.min(b, n)), names = n => ' name'.repeat(n);
export function steps(list) { // list: { id, text, real, by, votes }
  const none = list.filter(o => !o.real && o.by.length && !o.votes.length), hit = list.filter(o => !o.real && o.votes.length).sort((a, b) => a.votes.length - b.votes.length);
  return [
    ...(none.length ? [{ kind: 'none', ids: none.map(o => o.id), ms: clamp(readMs(none.map(o => o.text).join(' ') + names(none.length)), 3000, 6000) }] : []),
    ...hit.map(o => ({ kind: 'lie', ids: [o.id], ms: Math.max(FELL + NAME * o.votes.length + 1900, clamp(readMs(o.text + names(o.votes.length + 1)), 3000, 4200)) })),
    ...list.filter(o => o.real).map(o => ({ kind: 'truth', ids: [o.id], ms: clamp(2200 + readMs(o.text), 5200, 6500) })),
  ];
}
export const lasts = list => steps(list).reduce((n, x) => n + x.ms, 0);

/* How it was decided, in words. v: the last view, name: id -> what this player reads ('You' for themselves). */
export function margin(v, name) {
  const top = [...v.order].sort((a, b) => v.score[b] - v.score[a] || (b === v.winner) - (a === v.winner)), next = top[1], num = n => n.toLocaleString('en-US'), who = name(v.winner); if (top.length < 2) return 'Everybody else left.';
  const list = l => l.slice(0, l.length > 3 ? 2 : 3).map(p => (name(p) === 'You' ? 'you' : name(p))).join(', ') + (l.length > 3 ? ` and ${l.length - 2} others` : '');
  const even = top.slice(1).filter(p => v.score[p] === v.score[next]), rest = list(even), by = v.score[v.winner] - v.score[next]; if (by > 0) return `By ${num(by)} points, ahead of ${rest}.`;
  // the same points: the truth found most often decides, then hearts, then the lot
  const mine = f => f?.[v.winner] || 0, most = (f, l = even) => Math.max(...l.map(p => f?.[p] || 0)), last = even.filter(p => (v.found?.[p] || 0) === mine(v.found)), start = `${who === 'You' ? 'You have' : `${who} has`} the same points as ${rest}`;
  return mine(v.found) > most(v.found) ? `${start}, but found the truth more often: ${num(mine(v.found))} ${mine(v.found) === 1 ? 'time' : 'times'} against ${num(most(v.found))}.` : mine(v.likes) > most(v.likes, last) ? `${start}, but got more hearts${last.length < even.length ? ` than ${list(last)}` : ''}: ${num(mine(v.likes))} against ${num(most(v.likes, last))}.` : `${start}, and everything else was the same too. The lot decided.`;
}
