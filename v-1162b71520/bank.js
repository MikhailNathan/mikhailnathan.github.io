// Where drawn sounds are kept. A worker draws them next to the game; if a browser has none, they are drawn in small breaks, and one that is needed at once is drawn at once.
import { draw, versions, RATE } from './effects.js';
import { drawNote, rateOf } from './music.js';
import { roomTail } from './synth.js';
export const JOBS = { fx: (name, k) => draw(name, k), note: (inst, m, k) => drawNote(inst, m, k), room: (id, rate) => roomTail(id, rate) };
const rate = ([kind, a, b]) => (kind === 'fx' ? RATE : kind === 'note' ? rateOf(a) : b);

export function createBank(ctx, spawn = () => new Worker(new URL('./synth-worker.js', import.meta.url), { type: 'module' })) {
  const have = new Map(), asked = new Map(); let worker = null, slow = null;
  const keep = (id, key, made) => { const parts = Array.isArray(made) ? made : [made], b = ctx.createBuffer(parts.length, parts[0].length, rate(key)); parts.forEach((d, i) => b.copyToChannel(d, i)); have.set(id, b); asked.delete(id); return b; };
  const alone = () => { worker = null; slow ??= setInterval(() => { const [id, key] = asked.entries().next().value || []; if (!id) { clearInterval(slow); slow = null; return; } keep(id, key, JOBS[key[0]](...key.slice(1))); }, 60); }; // no worker: one at a time, with room for pictures in between
  try { worker = spawn(); worker.onmessage = e => { const { id, made } = e.data, key = asked.get(id); if (key) keep(id, key, made); }; worker.onerror = () => { if (worker) alone(); }; } catch { alone(); }
  const bank = {
    has: key => have.has(key.join()), want(key) { const id = key.join(); if (have.has(id) || asked.has(id)) return; asked.set(id, key); if (worker) worker.postMessage({ id, key }); else alone(); },
    get(key) { const id = key.join(); return have.get(id) || keep(id, key, JOBS[key[0]](...key.slice(1))); },
    wantAll: names => { for (const n of names) for (let k = 0; k < versions(n); k++) bank.want(['fx', n, k]); },
    drop(stays) { for (const map of [have, asked]) for (const id of map.keys()) if (!stays(id.split(','))) map.delete(id); }, // what another game used
    get size() { let n = 0; for (const b of have.values()) n += b.length * b.numberOfChannels * 4; return n; },
  };
  return bank;
}
