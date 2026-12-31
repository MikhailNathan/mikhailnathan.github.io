/* Short messages, one after the other, each long enough to read. The same words again keep the one that is there, and at most two wait: then the oldest of those is dropped. */
import { readMs } from './shared/read.js';
export const MOST = 2, LONGEST = 12000, GAP = 250;
export function createToasts({ show, hide, set = setTimeout, clear = clearTimeout }) {
  let on = null, wait = [], t = 0; const later = (f, ms) => { clear(t); t = set(f, ms); };
  const next = () => { on = wait.shift() ?? null; if (on === null) return; show(on); later(done, Math.min(LONGEST, readMs(on))); };
  const done = () => { on = ''; hide(); later(next, GAP); };
  return {
    add(text) { text = String(text ?? ''); if (!text || wait.includes(text)) return; if (text === on) { later(done, Math.min(LONGEST, readMs(on))); return; } wait.push(text); if (wait.length > MOST) wait.shift(); if (on === null) next(); },
    drop(text) { wait = wait.filter(x => x !== text); if (on && on === text) done(); }, tap() { if (on) done(); }, now: () => on || '', waiting: () => [...wait],
  };
}
