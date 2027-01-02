// Table sounds, the way out to the speaker, and the sound panel. Nothing is a file: effects.js and music.js draw every sound, bank.js keeps them. Off until someone turns it on.
import { createMusic } from './music.js';
import { FX, NEEDS, versions } from './effects.js';
import { ROOMS } from './synth.js';
import { createBank } from './bank.js';

let ctx = null, rig = null, music = null, bank = null, store = null, on = false, place = ['home', false]; const last = {}, turn = {}, playing = {}; let recent = [];
const level = { music: 35, effects: 60 }, KEY = { music: 'vol-music', effects: 'vol-effects' };
const curve = v => (v / 100) ** 1.3, musicGain = () => curve(level.music) * (1 - .65 * back), fxGain = () => curve(level.effects) * 2.2; // sliders feel even to the ear
const ROOM = { bluff: 'bar', boga: 'bar', bahala: 'shed', kuyog: 'night', perya: 'plaza', golf: 'plaza', linis: 'plaza', kariton: 'plaza', bayanihan: 'plaza', casa: 'bar' };

/* ---------- the way out: music and effects each have a volume and share one room, then a limiter, then a ceiling nothing gets over ---------- */
export function makeRig(c, bank) {
  const gain = v => { const g = c.createGain(); g.gain.value = v; return g; }, music = gain(1), far = gain(1), fx = gain(1), echo = gain(1), step = gain(1), stepFar = gain(1), low = c.createBiquadFilter(), limit = c.createDynamicsCompressor(), makeup = gain(.6), ceiling = c.createWaveShaper(); let room = null, id = '', deep = 0, till = 0;
  low.type = 'highpass'; low.frequency.value = 30; limit.threshold.value = -9; limit.knee.value = 8; limit.ratio.value = 12; limit.attack.value = .004; limit.release.value = .2;
  ceiling.curve = Float32Array.from({ length: 2049 }, (_, i) => { const x = i / 1024 - 1, a = Math.abs(x); return Math.sign(x) * (a < .6 ? a : .6 + .25 * Math.tanh((a - .6) / .25)); });
  music.connect(step).connect(low); far.connect(stepFar); fx.connect(low); low.connect(limit).connect(makeup).connect(ceiling).connect(c.destination);
  return {
    music, far, fx, echo,
    // Another place, another echo: the old one rings out while the new one opens.
    room(next) {
      if (next === id) return; id = next; const t = c.currentTime, old = room, v = c.createConvolver(), out = gain(0); v.normalize = false; v.buffer = bank.get(['room', next, c.sampleRate]); stepFar.connect(v); echo.connect(v); v.connect(out).connect(low); out.gain.setTargetAtTime(.5, t, .1); room = [v, out];
      if (old) { stepFar.disconnect(old[0]); echo.disconnect(old[0]); setTimeout(() => old[1].disconnect(), ROOMS[next].secs * 1000 + 2500); }
    },
    // The music steps aside for something important, then comes back. A smaller one never cuts a bigger one short.
    duck(depth, hold, fast = .025) { const t = c.currentTime; if (depth < deep && t + hold < till) return; deep = depth; till = t + hold; for (const { gain: p } of [step, stepFar]) { p.cancelScheduledValues(t); p.setTargetAtTime(1 - depth * .92, t, fast); p.setTargetAtTime(1, t + hold, .4); } },
  };
}
const volumes = (t = .03) => { for (const [a, v] of [[rig.music, musicGain()], [rig.far, musicGain()], [rig.fx, fxGain()], [rig.echo, fxGain()]]) if (t) a.gain.setTargetAtTime(v, ctx.currentTime, t); else a.gain.value = v; };
function open() {
  if (!ctx) { ctx = new AudioContext(); bank = createBank(ctx); rig = makeRig(ctx, bank); volumes(0); music = createMusic(ctx, rig.music); ctx.onstatechange = conduct; settle(); }
  if (ctx.state !== 'running') ctx.resume().catch(() => {});
}
// Play or rest: music only runs when it is on, audible, allowed by the browser and the page is in front.
function conduct() { if (!music) return; if (on && level.music > 0 && ctx.state === 'running' && !document.hidden) music.play(...place); else music.pause(); if (!on || ctx.state !== 'running' || document.hidden) quiet(); }
// Everything a place needs: its echo, its sounds ready before the first one is wanted, and nothing left over from the place before.
function settle() { if (!ctx) return; const mine = new Set(NEEDS[place[0]] || NEEDS.home); quiet(); rig.room(ROOM[place[0]] || 'room'); bank.drop(([kind, name]) => (kind === 'fx' ? mine.has(name) : kind === 'room')); prepare(); }
const prepare = () => setTimeout(() => { if (on) bank.wantAll(NEEDS[place[0]] || NEEDS.home); }, 300); // the music asks first
export function setPlace(id, playing) { if (place[0] === id && place[1] === playing) return; const moved = place[0] !== id; place = [id, playing]; heat(playing ? 0 : .35); pace(1); hush(0); quiet(); if (moved) settle(); conduct(); }

export const soundOn = () => on;
export const nowPlaying = () => (music?.playing ? { id: music.playing, bar: music.bar, heat: hot, pace: tempo } : null); // for tests
export function setSound(v) { on = v; store?.set('sound', v ? '1' : '0'); if (v) { open(); prepare(); } else quiet(); conduct(); if (!v && ctx) setTimeout(() => { if (!on) ctx.suspend(); }, 700); }
export function setVolume(kind, v) { level[kind] = Math.max(0, Math.min(100, Math.round(v) || 0)); store?.set(KEY[kind], level[kind]); if (ctx) volumes(); conduct(); }
export const volume = kind => level[kind];

/* ---------- how tense it is. The games say so, the band follows. ---------- */
let back = 0, hot = 0, tempo = 1;
export function heat(v) { v = Math.max(0, Math.min(1, v || 0)); if (Math.abs(v - hot) < .02 && v !== 0 && v !== 1) return; hot = v; music?.heat(v); } // 0 calm, 1 the worst is about to happen
export function pace(v) { v = Math.round(v * 50) / 50; if (v === tempo) return; tempo = v; music?.pace(v); } // 1 is the tune's own speed
export function hush(v) { v = Math.round(v * 5) / 5; if (v === back) return; back = v; if (ctx) for (const n of [rig.music, rig.far]) n.gain.setTargetAtTime(musicGain(), ctx.currentTime, .5); } // the music goes further away, 0 to 1
export function still(secs) { if (ctx) rig.duck(1.08, secs, .05); } // everybody holds their breath: no music at all for a moment

/* ---------- effects ---------- */
const near = by => 1 + (Math.random() * 2 - 1) * by; // no two are quite the same
export const EFFECTS = Object.keys(FX);
// more: pan (-1 left, 1 right), vol, pitch
export function sfx(name, wait = 0, more) {
  if (wait) return void setTimeout(sfx, wait, name, 0, more);
  const x = FX[name]?.[2]; if (!on || !level.effects || ctx?.state !== 'running' || !x || (document.hidden && name !== 'turn')) return;
  const n = performance.now(); if (n - (last[name] ?? -1e4) < (x.gap || 45)) return; recent = recent.filter(t => t > n - 300); if (recent.length > 7 && !x.big) return; // never a pile-up
  last[name] = n; recent.push(n); const many = versions(name), k = turn[name] = ((turn[name] ?? Math.floor(Math.random() * many)) + 1) % many, s = ctx.createBufferSource(), g = ctx.createGain(), w = ctx.createGain(), { pan = 0, vol = 1, pitch = 1 } = more || {};
  s.buffer = bank.get(['fx', name, k]); s.playbackRate.value = pitch * near(x.v === 1 ? .004 : .04); g.gain.value = vol * near(x.big ? .03 : .1); w.gain.value = x.wet ?? .1; let out = g; if (pan) { out = ctx.createStereoPanner(); out.pan.value = Math.max(-.8, Math.min(.8, pan)); g.connect(out); }
  s.connect(g); out.connect(rig.fx); out.connect(w).connect(rig.echo); s.start(); playing[name] = { s, g }; if (x.duck) rig.duck(x.duck * Math.min(1, vol), x.hold || .4);
}
// Ends a long sound early (the fuse, when it is over).
export function cut(name, secs = .05) { const p = playing[name]; if (!p) return; delete playing[name]; const t = ctx.currentTime; p.g.gain.setTargetAtTime(0, t, secs / 3); p.s.stop(t + secs * 2); }

/* ---------- sounds that last. Call it as often as you like: 0 is silent, 1 right in front of you. ---------- */
const going = {};
export function loop(name, amount, pitch = 1) {
  const v = on && !document.hidden && ctx?.state === 'running' ? Math.max(0, Math.min(1, amount)) : 0; let o = going[name]; if (!o && !v) return; const t = ctx.currentTime;
  if (!o) { const s = ctx.createBufferSource(), g = ctx.createGain(), w = ctx.createGain(); s.buffer = bank.get(['fx', name, 0]); s.loop = true; s.playbackRate.value = pitch; g.gain.value = 0; w.gain.value = .15; s.connect(g).connect(rig.fx); g.connect(w).connect(rig.echo); s.start(0, Math.random() * s.buffer.duration); o = going[name] = { s, g, v: 0, pitch }; }
  if (!v) { delete going[name]; o.g.gain.setTargetAtTime(0, t, .15); o.s.stop(t + 1.2); return; }
  if (Math.abs(v - o.v) > .02) { o.v = v; o.g.gain.setTargetAtTime(v, t, .12); } if (Math.abs(pitch - o.pitch) > .01) { o.pitch = pitch; o.s.playbackRate.setTargetAtTime(pitch, t, .1); }
}
/* A game that makes a sound live, from oscillators and air, instead of playing one: make(ctx, out, echo) gives something with stop(). get() is null while nobody can hear it, and it starts afresh after that. */
const studios = new Set();
export function studio(make) { let o = null; const s = { get: () => (on && !document.hidden && ctx?.state === 'running' ? o ||= make(ctx, rig.fx, rig.echo) : null), rest() { o?.stop(); o = null; }, close() { s.rest(); studios.delete(s); } }; studios.add(s); return s; }
const quiet = () => { for (const k of Object.keys(going)) loop(k, 0); for (const s of studios) s.rest(); };
export const sizzle = amount => loop('pan', amount); // the grill, for as long as something is on it

/* ---------- the speaker button and its panel ---------- */
const WAVES = '<path d="M16 8.5a5 5 0 0 1 0 7M18.8 5.8a9 9 0 0 1 0 12.4"/>', CROSS = '<path d="m16 9.5 5 5m0-5-5 5"/>';
export function initSound(keep) {
  store = keep; on = store.get('sound') === '1'; // earlier versions kept on/off only until the page closed, so nothing saved means off
  for (const k in KEY) { const v = store.get(KEY[k]); if (v !== null && v !== '' && isFinite(v)) level[k] = Math.max(0, Math.min(100, +v)); }
  const b = document.createElement('button'), p = document.createElement('div'); b.id = 'spk'; b.type = 'button'; b.setAttribute('aria-controls', 'sndpanel');
  p.id = 'sndpanel'; p.hidden = true; p.setAttribute('role', 'dialog'); p.setAttribute('aria-label', 'Sound');
  p.innerHTML = `<div class="sndrow"><h2>Sound</h2><button type="button" role="switch" id="sndsw" aria-label="Sound"><i></i><span></span></button></div>${[['music', 'Music'], ['effects', 'Sound effects']].map(([k, l]) => `<label for="snd-${k}">${l}<output for="snd-${k}"></output></label><input type="range" id="snd-${k}" data-vol="${k}" min="0" max="100" step="1">`).join('')}`;
  document.querySelector('#bar').after(b, p);
  const show = () => {
    b.innerHTML = `<svg viewBox="0 0 24 24" aria-hidden="true"><path class="cone" d="M3 9.2v5.6h3.6L12 19V5L6.6 9.2z"/>${on ? WAVES : CROSS}</svg>`; b.setAttribute('aria-label', on ? 'Sound is on. Volume' : 'Sound is off. Volume'); b.setAttribute('aria-expanded', !p.hidden);
    const sw = p.querySelector('#sndsw'); sw.setAttribute('aria-checked', on); sw.lastChild.textContent = on ? 'On' : 'Off'; p.classList.toggle('mute', !on);
    for (const r of p.querySelectorAll('[data-vol]')) { const v = level[r.dataset.vol]; r.value = v; r.style.setProperty('--v', v / 100); r.setAttribute('aria-valuetext', v + ' percent'); r.previousElementSibling.lastChild.textContent = v; }
  };
  const toggle = (v = p.hidden, back = true) => { if (v === !p.hidden) return; p.hidden = !v; show(); if (v) p.querySelector('#sndsw').focus({ preventScroll: true }); else if (back) b.focus({ preventScroll: true }); };
  b.onclick = () => toggle();
  p.querySelector('#sndsw').onclick = () => { setSound(!on); show(); if (on) sfx('turn', 60); };
  p.addEventListener('input', e => { const k = e.target.dataset.vol; if (!k) return; setVolume(k, +e.target.value); if (!on && level[k]) setSound(true); show(); if (k === 'effects') sfx('pop'); }); // touching a slider means you want to hear it
  p.addEventListener('keydown', e => { if (e.key === 'Escape') { e.stopPropagation(); toggle(false); } });
  document.addEventListener('pointerdown', e => { if (!p.hidden && !p.contains(e.target) && !b.contains(e.target)) toggle(false, false); });
  // Browsers allow sound only after a tap or a key, and phones take it away after a call or a lock: ask again on every gesture until it runs.
  for (const g of ['pointerup', 'touchend', 'click', 'keydown']) addEventListener(g, () => { if (on && ctx?.state !== 'running') open(); }, { capture: true, passive: true });
  document.addEventListener('visibilitychange', () => { if (document.hidden) quiet(); else if (on && ctx && ctx.state !== 'running') open(); conduct(); });
  show(); openPanel = () => toggle(true);
}
let openPanel = () => {};
export const showSound = () => openPanel();
