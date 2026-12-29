/* Menu characters that notice you. They look at the cursor or at the last tap, at what you type (and cover their eyes for a password), react when you
 * tap them and like to be stroked. Only on the front page, in the dressing room and in the lobby, never at the table. With reduced motion none of it happens. */
import { clamp, sin } from './kit.js';
import { sfx } from '../sound.js';
const AWAY = 7000, TAP = 2600, LETTER = 15, HIDE = { rx: -.1, ry: 1.225, rz: .47, lx: .1, ly: 1.225, lz: .47, curl: .2 };
export const seen = { x: 0, y: 0, at: -1e9, any: performance.now(), rub: 0, typed: -1e9 }; // where the cursor or finger is, and when it last did something
const on = (t, f) => addEventListener(t, f, { passive: true, capture: true });
on('pointermove', e => { const now = performance.now(); if (now - seen.at > 250) seen.rub = 0; if (!e.buttons && e.pointerType === 'mouse') seen.rub += Math.hypot(e.clientX - seen.x, e.clientY - seen.y); Object.assign(seen, { x: e.clientX, y: e.clientY, at: now, any: now, touch: e.pointerType !== 'mouse' }); });
on('pointerdown', e => { const now = performance.now(); Object.assign(seen, { x: e.clientX, y: e.clientY, at: now, any: now, touch: e.pointerType !== 'mouse' }); });
on('input', () => { seen.typed = seen.any = performance.now(); }); on('keydown', () => { seen.any = performance.now(); });
document.documentElement.addEventListener('pointerleave', () => { seen.at = -1e9; });

// What there is to look at now: { x, y } on the page, { hide } or null.
export function target(now = performance.now()) {
  const f = document.activeElement; if (f?.type === 'password') return { hide: true };
  if (f?.tagName === 'INPUT' && now - seen.typed < 2500 && seen.typed > seen.at) { const r = f.getBoundingClientRect(); return { x: Math.min(r.right, r.left + 20 + f.value.length * LETTER), y: r.top + r.height / 2 }; }
  return now - seen.at < (seen.touch ? TAP : AWAY) ? seen : null;
}
// One character: at(head) says where the head is on the page and how many pixels one unit is; turn is how far the character itself is turned.
export function notice(who, { x, y, unit }, turn = 0, to = target()) {
  if (to?.hide) { who.gaze = null; who.mood = { ...HIDE, yaw: 0, pitch: .12, lid: 1, brow: .4, mouth: 0, lean: .05 }; return 'hide'; }
  if (!to) { who.gaze = who.mood = null; return ''; }
  const dx = to.x - x, dy = to.y - y; who.gaze = { yaw: clamp(Math.atan2(dx, unit * 1.15) - turn, -1.05, 1.05), pitch: clamp(Math.atan2(dy, unit * 1.5), -.38, .5) };
  const close = Math.hypot(dx, dy) < unit * .3, rubbed = to === seen && close && !seen.touch && seen.rub > 260;
  const glad = !rubbed && !!document.querySelector('.home .primary:hover'); // somebody is about to start
  who.mood = rubbed ? { lid: .93, brow: .9, mouth: .22, pitch: -.1 + sin(who.t * 2.4) * .04, roll: clamp(dx / unit, -.25, .25) } : glad ? { lid: .12, brow: 1, mouth: .4 } : null;
  return rubbed ? 'rub' : '';
}
// A tap: something friendly, until it is too much.
const LIKES = ['laugh', 'cheer', 'kiss', 'stare'], taps = new WeakMap();
export function poke(who) {
  const now = performance.now(), l = taps.get(who) || { n: 0, at: 0, last: '' }; l.n = now - l.at < 1600 ? l.n + 1 : 1; l.at = now; taps.set(who, l); if (who.asleep) return '';
  if (l.n > 4) { l.n = 0; l.last = 'accuse'; } else { const some = LIKES.filter(x => x !== l.last); l.last = some[Math.floor(Math.random() * some.length)]; }
  who.play(l.last); sfx('pop'); return l.last;
}
// A small thing that floats up from a place inside host, such as a heart.
export function puff(host, x, y, text) { const e = document.createElement('i'); e.className = 'puff'; e.textContent = text; e.style.left = x + 'px'; e.style.top = y + 'px'; host.append(e); setTimeout(() => e.remove(), 1700); }
