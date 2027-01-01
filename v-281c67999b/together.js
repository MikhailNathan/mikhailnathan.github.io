/* Who is missing, who wants to play again: worked out from what the server says, so the page only has to draw it. No page needed here, so tests can read it. */
export const SHOWN = 2500; // somebody who only reloads the page is back before this, and nobody has to hear about it
export const REAL = ['kuyog', 'perya', 'linis', 'kariton', 'casa']; // everything moves by itself there: a bot already steers for whoever lets go
export const mmss = ms => { const s = Math.max(0, Math.ceil(ms / 1000)); return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`; };
// Everybody a bot plays for or might, the most urgent first. since: ms since this state arrived. left: ms until a bot starts, null when the others wait.
export function missing(room, view, since = 0) {
  if (!room?.playing || !view || view.winner) return [];
  return room.players.filter(p => p.id !== room.me && !p.bot && (p.stand || (p.gone !== undefined && p.gone + since >= SHOWN)))
    .map(p => ({ id: p.id, name: p.name, online: p.online, ...(p.stand ? { is: 'bot' } : p.bot_in === null ? { is: 'wait', left: null } : { is: 'soon', left: Math.max(0, p.bot_in - since) }) }))
    .sort((a, b) => ['soon', 'wait', 'bot'].indexOf(a.is) - ['soon', 'wait', 'bot'].indexOf(b.is) || (a.left ?? 0) - (b.left ?? 0));
}
const line = m => (m.is === 'bot' ? [`A bot plays for ${m.name}`, m.online ? 'Until their next move' : 'Until they are back'] : [`${m.name} is away`, m.is === 'wait' ? 'You are waiting' : `Bot in ${mmss(m.left)}`]);
// The note in the top bar: null, or two short lines.
export function pill(room, view, since = 0) {
  if (!room?.playing || !view || view.winner) return null; const mine = room.players.find(p => p.id === room.me), list = missing(room, view, since);
  if (mine?.stand) return { mine: true, top: 'A bot plays for you', low: 'Take over', list }; if (!list.length) return null;
  const [top, low] = line(list[0]); return { mine: false, top, low, more: list.length - 1, list };
}
export const canStand = (room, view, p) => room.playing && !!view && !view.winner && !REAL.includes(room.game) && !p.bot && !p.stand && p.id !== room.me && p.online && (view.order || []).includes(p.id);
// After a match. people: everybody who is there, in: who pressed "Again!".
export function again(room) {
  const people = room.players.filter(p => !p.bot && p.online), yes = new Set(room.again || []), mine = yes.has(room.me), out = people.filter(p => !yes.has(p.id)), others = people.filter(p => p.id !== room.me);
  return { alone: !others.length, mine, people: people.map(p => ({ id: p.id, name: p.name, in: yes.has(p.id) })), waiting: out.filter(p => p.id !== room.me).map(p => p.name), wanting: others.filter(p => yes.has(p.id)).map(p => p.name) };
}
export const names = list => (list.length < 2 ? list[0] || '' : list.length > 3 ? `${list.slice(0, 2).join(', ')} and ${list.length - 2} others` : `${list.slice(0, -1).join(', ')} and ${list.at(-1)}`);
// The second tap of a double tap finds the button already turned round. It must not take you out again.
export function onlyOnce(now = () => Date.now(), gap = 900) { let at = -Infinity; return m => { if (m?.t !== 'again') return true; if (m.on) { at = now(); return true; } return now() - at > gap; }; }
export const canWait = room => !REAL.includes(room.game); // there a bot steers at once, so there is nothing to wait with
export const againLine = a => (a.alone ? '' : a.mine ? `Waiting for ${names(a.waiting)}` : a.wanting.length ? `${names(a.wanting)} ${a.wanting.length > 1 ? 'want' : 'wants'} to play again` : 'It starts when everybody has pressed Again!');
