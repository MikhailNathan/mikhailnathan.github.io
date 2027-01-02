// The game's own picture while a 3D scene is being built. It fades away once, softly, and never comes back. Without 3D there is none.
export function cover(section, id, most = 6000) {
  const el = document.createElement('div'); el.className = 'gcover'; el.setAttribute('aria-hidden', 'true');
  el.style.cssText = `position: fixed; inset: 0; z-index: -1; pointer-events: none; background: #2a1c14 url(/v-8129b606a8/backdrops/${id}-${innerWidth / innerHeight < .9 ? 'tall' : 'wide'}.webp) center / cover; transition: opacity .7s ease-out;`;
  section.prepend(el); section.classList.add('covered'); let gone = false; const lift = () => { if (gone) return; gone = true; clearTimeout(timer); section.classList.remove('covered'); el.style.opacity = 0; setTimeout(() => el.remove(), 750); }, timer = setTimeout(lift, most); // a scene that never comes must not hide the flat table for ever
  return lift;
}
