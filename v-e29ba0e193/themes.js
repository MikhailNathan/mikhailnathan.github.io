// The menu's look for each game: a colour, a title and a picture (made by tools/backdrops, moved by backdrop.js).
import { backdrop } from './backdrop.js';
import { simple } from './app.js';
export const THEMES = {
  home: { color: '#2e5288', title: ['Laro', 'Tayo!'] }, uno: { color: '#c9402e', title: ['Isa'] }, bluff: { color: '#4a2a1c', title: ['Bolero'] },
  deal: { color: '#2b8058', title: ['Monopolyo', 'Areglo'] }, monopoly: { color: '#3f9a94', title: ['Monopolyo'] }, chismis: { color: '#a83a6c', title: ['Chismis'] }, boga: { color: '#3a1c14', title: ['Boga'] }, kuyog: { color: '#4a1a1e', title: ['Kuyog'] }, perya: { color: '#34305e', title: ['Perya'] }, golf: { color: '#2f7a4c', title: ['Golp'] }, bayanihan: { color: '#4f7a3c', title: ['Bayanihan'] }, linis: { color: '#3f6f5c', title: ['Clean', 'Baguio'] }, kariton: { color: '#8a5a24', title: ['Kariton'] }, casa: { color: '#7d2036', title: ['Casa', 'Suwerte'] }, bahala: { color: '#4a2412', title: ['Bahala', 'Na'] }, karinderya: { color: '#3aa0bd', title: ['Karinderya ni', 'GwyNath'] },
};
// Big cut-out lettering: every letter sits a little crooked. The outline is a layer of its own, so it never covers a neighbour.
export function wonk(lines, tag = 'h1') {
  const layer = c => `<span class="${c}">${lines.map(l => `<span class="wl">${l.split(' ').map(w => `<span class="ww">${[...w].map((ch, i) => `<i style="--r:${[-5, 4, -3, 6, -4, 3][(i + l.length) % 6]}deg;--y:${[0, -.05, .04, -.02, .05][(i * 2 + l.length) % 5]}em;--d:${i}">${ch}</i>`).join('')}</span>`).join(' ')}</span>`).join('')}</span>`;
  return `<${tag} class="wonk" aria-label="${lines.join(' ')}" style="--n:${Math.max(...lines.map(l => l.length))}"><span aria-hidden="true">${layer('wb')}${layer('wf')}</span></${tag}>`;
}
const tile = (id, tall) => `/v-e29ba0e193/backdrops/${THEMES[id] ? id : 'home'}-${tall ? 'tall-' : ''}tile.webp`;
export const paint = id => `<img class="pic" src="${tile(id)}" alt="">`;
// The scene behind the menu fades over once when another game is picked.
let now = '', stop = null; const calm = matchMedia('(prefers-reduced-motion: reduce)');
export function scene(id) {
  if (id === now) return; now = id; let box = document.getElementById('scene'); if (!box) { box = document.createElement('div'); box.id = 'scene'; box.setAttribute('aria-hidden', 'true'); document.body.prepend(box); }
  const end = stop; stop = null; if (!id) { end?.(); box.innerHTML = ''; return; } const old = [...box.children], el = document.createElement('div'); el.style.background = `${THEMES[id].color} url(${tile(id, innerWidth / innerHeight < .9)}) 50% 62% / cover`; box.append(el); stop = backdrop(el, id, calm.matches || simple());
  if (!old.length) return; el.animate({ opacity: [0, 1] }, { duration: 600, easing: 'ease-out' }).onfinish = () => { end?.(); old.forEach(o => o.remove()); };
}
