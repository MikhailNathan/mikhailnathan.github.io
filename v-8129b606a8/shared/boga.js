import { readMs } from './read.js';
// Boga: how long everything stays on the screen, in milliseconds. The screens play it, and the server's bots and clock wait for it.
// Every line stays up long enough to read (read.js). The server does not know anybody's name, so a name counts as two words, and what only its owner may read never changes how long it takes.
const NAME = 2, read = n => readMs('a '.repeat(n)); // so many words
// Using an item is one small scene for the whole table: somebody holds it up, at `go` it is used, at `hit` everybody sees what it changed, and at `all` it is gone from the table. The sign that says so stays until `sign`.
const act = (go, hit, words = 5) => ({ go, hit, all: hit + 1800, sign: hit + read(words) });
export const SCENE = {
  flash: act(1150, 2000), broom: act(1150, 2300), powder: act(1150, 2000), cake: act(1100, 2100), lock: act(1150, 1900, 6), flip: act(1150, 2100, 6), phone: act(1100, 1900), grab: act(1150, 2400), lumpia: act(1100, 2700), uturn: act(1150, 2000),
};
// A shot: `lit` is when the fuse starts, `bang` when it is over. Nobody knows how long the fuse is, but who aims at whom can always be read. What came out of it follows.
export const shot = e => { const bang = read(2 + 2 * NAME) + e.n * 7 % 5 * 100; return { lit: 900, bang, read: read(e.boom ? (e.ko ? 3 : 4) + NAME : e.by === e.at ? 3 + NAME : 3) }; };
export const SHOWN = 3; // so many locked players by name, and then "and 4 more"
const TIME = { load: () => read(5), round: () => read(5), won: () => read(5 + NAME), skip: e => { const n = e.all?.length || 1; return read(Math.min(n, SHOWN) * NAME + 3 + (n > SHOWN ? 3 : 0)); }, item: e => SCENE[e.k].sign + (e.powder ? 800 : 0) + (e.good === false && e.look?.out.includes(e.by) ? 1600 : 0) };
// The room's speed. Even the fastest leaves time to see who used what. The fuse of a shot always takes its time.
export const RATE = { slow: 1.15, normal: 1, fast: .8, instant: .6 }, rateOf = (e, speed) => (e.t === 'fire' ? 1 : RATE[speed] || 1);
export function lasts(e, speed) { if (e.t === 'fire') { const s = shot(e); return s.bang + s.read * Math.min(1, RATE[speed] || 1); } return (TIME[e.t]?.(e) || 0) * rateOf(e, speed); }
export const timeOf = e => lasts(e);
// The last line of a move stays up this much longer than the move takes: the next player already has the buttons, and bots think longer than this anyway (THINK in server.js).
const TAIL = { slow: 1500, normal: 1200, fast: 550, instant: 100 };
export const tail = speed => TAIL[speed] || TAIL.normal;
// One line at the end that says why somebody won: by how many points, or what decided a tie. `name` turns an id into a name, or "You".
export function reason(v, name) {
  const w = v.why, me = name(v.winner) === 'You', on = p => (name(p) === 'You' ? 'you' : name(p)); if (!w) return ''; if (w.left) return 'Everybody else left the game';
  const l = w.them.map(on).sort((a, b) => (b === 'you') - (a === 'you')), them = l.length < 2 ? l.join('') : `${l.slice(0, -1).join(', ')} and ${l.at(-1)}`, points = `${w.points} point${w.points === 1 ? '' : 's'}`;
  if (w.by) return `${name(v.winner)} ${me ? 'have' : 'has'} ${points}, ${w.by} more than ${them}`;
  return `A tie with ${them} at ${points}. ${!w.round ? 'Nobody in it won a round, so the first at the table wins' : v.rounds > 1 ? `${name(v.winner)} won round ${w.round}, and the latest round won decides` : `${name(v.winner)} won the round, and that decides`}`;
}
// The chance that the current load booms, in words, from what this player may know: { known, now, used, total, booms, track }. Without keeping count there is nothing to say: remembering is the game then.
export function chance(v) {
  const k = v.known[v.now]; if (k !== undefined) return `You know this one: ${k ? 'a BOOM' : 'a dud'}`; if (!v.track) return '';
  const later = Object.entries(v.known).filter(([i]) => +i > v.now).map(([, b]) => b), n = v.total - v.now - later.length, b = v.booms - v.used.filter(x => (x.f ? !x.b : x.b)).length - later.filter(Boolean).length; if (n < 1) return '';
  const booms = v.flipped ? n - b : b; return booms <= 0 ? 'Only duds left: it can not boom' : booms >= n ? 'Only booms left: it will boom' : `${booms} in ${n} chance of a boom (${Math.round(booms / n * 100)}%)`;
}
// Who has the cannon after this turn: whoever is out is passed over, and whoever is locked misses one.
export function nextUp(order, turn, dir, out, skip) { const n = order.length, left = new Set(skip); let i = order.indexOf(turn); if (i < 0 || !dir) return null; for (let k = 0; k < n * 2; k++) { i = (i + dir + n) % n; const p = order[i]; if (out.includes(p)) continue; if (left.delete(p)) continue; return p; } return null; }
