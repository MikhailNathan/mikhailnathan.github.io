// Tansan on the page: the bottle cap, how many you have, and the caps that land on your pile after a match. The server counts; this only shows.
import { sfx } from './sound.js';
const TEETH = Array.from({ length: 42 }, (_, i) => { const a = i / 42 * Math.PI * 2, r = i % 2 ? 44.5 : 49; return `${(50 + Math.cos(a) * r).toFixed(1)},${(50 + Math.sin(a) * r).toFixed(1)}`; }).join(' '), STAR = Array.from({ length: 10 }, (_, i) => { const a = i / 10 * Math.PI * 2 - Math.PI / 2, r = i % 2 ? 8.5 : 20; return `${(50 + Math.cos(a) * r).toFixed(1)},${(50 + Math.sin(a) * r).toFixed(1)}`; }).join(' ');
export const cap = (color = '#c8402f', cls = '') => `<svg class="cap ${cls}" viewBox="0 0 100 100" aria-hidden="true"><polygon points="${TEETH}" fill="#d9d4c8" stroke="#17131f" stroke-width="3" stroke-linejoin="round"/><circle cx="50" cy="50" r="37" fill="${color}" stroke="#17131f" stroke-opacity=".35" stroke-width="2"/><circle cx="50" cy="50" r="28" fill="none" stroke="#fff6e0" stroke-width="2.5"/><polygon points="${STAR}" fill="#fff6e0"/><path d="M22 38a31 31 0 0 1 22-18" fill="none" stroke="#fff" stroke-opacity=".55" stroke-width="5" stroke-linecap="round"/></svg>`;
const PAINTS = ['#c8402f', '#2f6fb0', '#2f8a58', '#d08a1e'];
export const caps = n => n.toLocaleString('en');
export const pocket = (p, word = '') => (p ? `<span class="pocket">${cap()}<b>${caps(p.have)}</b>${word}</span>` : '');
/* The last screen of a match. One box per match, kept while the page round it is drawn again, so the caps fall once. */
let kept = null;
export function payBox(room, calm) {
  const pay = room.pay; if (!pay || !room.purse) return null; const id = room.code + JSON.stringify(pay); if (kept?.id === id) return kept.el;
  const n = Math.max(3, Math.min(16, Math.round(pay.sum / 6))), el = document.createElement('div'); el.className = 'paybox'; kept = { id, el };
  const at = i => { const row = i < 7 ? 0 : i < 12 ? 1 : i < 15 ? 2 : 3, first = [0, 7, 12, 15][row], many = Math.min([7, 5, 3, 1][row], n - first); return [(i - first - (many - 1) / 2) * 25 + (row % 2 ? 3 : -2), row * 13]; };
  el.innerHTML = `<div class="pile ${calm ? '' : 'falls'}" aria-hidden="true">${Array.from({ length: n }, (_, i) => { const [x, y] = at(i); return `<i style="--x:${x}px;--y:${y}px;--w:${i * 90}ms;--r:${(i * 47) % 50 - 25}deg">${cap(PAINTS[i % 4])}</i>`; }).join('')}</div>
    <div class="got"><b role="status">+${pay.sum} tansan</b><ul>${pay.list.map(([t, k]) => `<li><span>${t}</span><em>+${k}</em></li>`).join('')}</ul><small>You have ${caps(room.purse.have)} now</small></div>`;
  if (!calm) for (let i = 0; i < Math.min(n, 6); i++) sfx('cap', 380 + i * n / Math.min(n, 6) * 90); return el;
}
