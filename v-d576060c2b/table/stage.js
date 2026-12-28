// One 3D table shared by every game. Loaded only when the 3D view is on.
import { createTable } from './scene.js';
let host = null, table = null, key = '';
const shade = (hex, k) => '#' + [1, 3, 5].map(i => Math.round(parseInt(hex.slice(i, i + 2), 16) * k + 24 * (1 - k)).toString(16).padStart(2, '0')).join('');
export const lookOf = p => ({ ...p.look, jacket: p.look?.jacket || shade(p.color, .62) });
const make = root => { host = document.createElement('div'); host.id = 'stage3d'; host.setAttribute('aria-hidden', 'true'); root?.prepend(host); table = createTable(host); };
// Builds the table before anyone needs it. Until this is done the flat screens are used.
export async function prepare() { if (!host) make(); await table.warm(); }
export function attach(root) {
  if (!host) make(root); else { root.prepend(host); table.resume(); } setTimeout(table.warm, 0); // after the game has put its own things on the table
  key = ''; table.kit.reset(); table.clearPile(); table.setDeck(0); table.setSign(null); table.setRing(null); table.setCups([]); table.setInset(Math.min(280, innerHeight * .31));
  return Object.assign(table, { seat });
}
// others: everyone but me, in the order they sit. Returns true when the seats were rebuilt.
function seat(others, out = []) {
  const k = JSON.stringify(others.map(p => [p.id, p.name, p.color, p.look])), fresh = k !== key;
  if (fresh) { key = k; table.setPlayers(others.map(p => ({ name: p.name, color: p.color, look: lookOf(p) }))); }
  others.forEach((p, i) => { const c = table.seats[i]; if (out.includes(p.id)) { if (fresh || !c.act) c.out = c.asleep = true; } else { c.out = false; c.sleep(!p.online); } });
  return fresh;
}
const REACT = { '😂': 'laugh', '😭': 'sad', '😡': 'slam', '😘': 'kiss', '🎉': 'cheer', '👀': 'stare' };
export function react(i, e) { const c = table?.seats[i]; if (c && host.isConnected && !c.act) c.play(REACT[e]); }
