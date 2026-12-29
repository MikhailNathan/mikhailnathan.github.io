// Table sounds and the sound panel. Everything is made on the spot: no files. Off until someone turns it on. The tunes are in music.js.
import { createMusic, makeRoom } from './music.js';

let ctx = null, rig = null, music = null, store = null, noise = null, on = false, place = ['home', false]; const last = {}, recent = [];
const level = { music: 35, effects: 60 }, KEY = { music: 'vol-music', effects: 'vol-effects' };
const curve = v => (v / 100) ** 1.3, fxGain = () => curve(level.effects) * 2.2; // sliders feel even to the ear

/* ---------- the way out: music and effects each have a volume, then a limiter, then a ceiling nothing gets over ---------- */
export function makeRig(c) {
  const music = c.createGain(), fx = c.createGain(), low = c.createBiquadFilter(), room = makeRoom(c), wet = c.createGain(), limit = c.createDynamicsCompressor(), makeup = c.createGain(), ceiling = c.createWaveShaper();
  low.type = 'highpass'; low.frequency.value = 32; limit.threshold.value = -9; limit.knee.value = 8; limit.ratio.value = 12; limit.attack.value = .004; limit.release.value = .2; makeup.gain.value = .6;
  ceiling.curve = Float32Array.from({ length: 2049 }, (_, i) => { const x = i / 1024 - 1, a = Math.abs(x); return Math.sign(x) * (a < .6 ? a : .6 + .25 * Math.tanh((a - .6) / .25)); });
  room.connect(wet).connect(music); music.connect(low).connect(limit); fx.connect(limit); limit.connect(makeup).connect(ceiling).connect(c.destination);
  return { music, fx, room };
}
function open() {
  if (!ctx) { ctx = new AudioContext(); rig = makeRig(ctx); rig.music.gain.value = curve(level.music) * (1 - .65 * back); rig.fx.gain.value = fxGain(); music = createMusic(ctx, rig.music, rig.room); ctx.onstatechange = conduct; }
  if (ctx.state !== 'running') ctx.resume().catch(() => {});
}
// Play or rest: music only runs when it is on, audible, allowed by the browser and the page is in front.
function conduct() { if (!music) return; if (on && level.music > 0 && ctx.state === 'running' && !document.hidden) music.play(...place); else music.pause(); }
export function setPlace(id, playing) { if (place[0] === id && place[1] === playing) return; place = [id, playing]; conduct(); }

export const soundOn = () => on;
export const nowPlaying = () => (music?.playing ? { id: music.playing, bar: music.bar } : null); // for tests
export function setSound(v) { on = v; store?.set('sound', v ? '1' : '0'); if (v) open(); else sizzle(0); conduct(); if (!v && ctx) setTimeout(() => { if (!on) ctx.suspend(); }, 700); }
export function setVolume(kind, v) { level[kind] = Math.max(0, Math.min(100, Math.round(v) || 0)); store?.set(KEY[kind], level[kind]); if (ctx) rig[kind === 'music' ? 'music' : 'fx'].gain.setTargetAtTime(kind === 'music' ? curve(level.music) * (1 - .65 * back) : fxGain(), ctx.currentTime, .03); conduct(); }
// The music steps back while something tense happens. 0 is normal, 1 is far away.
let back = 0; export function hush(v) { v = Math.round(v * 5) / 5; if (v === back) return; back = v; if (ctx) rig.music.gain.setTargetAtTime(curve(level.music) * (1 - .65 * v), ctx.currentTime, .5); }
export const volume = kind => level[kind];

/* ---------- effects ---------- */
const near = (a = .05) => 1 + (Math.random() * 2 - 1) * a; let bend = 1, loud = 1; // every trigger is tuned a little differently
const env = (g, peak, len, t, up = .006) => { peak *= loud; g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(peak, t + up); g.gain.setTargetAtTime(0, t + up, (len - up) / 5); };
function hiss(freq, q, peak, len, at = 0, up, to) {
  if (!noise) { noise = ctx.createBuffer(1, ctx.sampleRate * 2, ctx.sampleRate); const d = noise.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1; }
  const t = ctx.currentTime + at, s = ctx.createBufferSource(), f = ctx.createBiquadFilter(), g = ctx.createGain(); s.buffer = noise; f.type = 'bandpass'; f.frequency.setValueAtTime(freq * bend, t); if (to) f.frequency.exponentialRampToValueAtTime(to * bend, t + len); f.Q.value = q; env(g, peak, len, t, up); s.connect(f).connect(g).connect(rig.fx); s.start(t, Math.random() * .8); s.stop(t + len + .05);
}
function tone(from, to, peak, len, at = 0, type = 'sine', up) { const t = ctx.currentTime + at, o = ctx.createOscillator(), g = ctx.createGain(); o.type = type; o.frequency.setValueAtTime(from * bend, t); if (to !== from) o.frequency.exponentialRampToValueAtTime(to * bend, t + len); env(g, peak, len, t, up); o.connect(g).connect(rig.fx); o.start(t); o.stop(t + len + .05); }
const bell = (f, peak, len, at = 0) => { tone(f, f, peak, len, at); tone(f * 2.76, f * 2.76, peak * .25, len * .4, at); };
const S = {
  // buttons
  press: () => { tone(430, 300, .13, .07); hiss(1500, .8, .07, .03); },
  tap: () => { tone(620, 520, .06, .05); hiss(2200, .9, .06, .03); },
  pick: () => { tone(392, 392, .11, .16, 0, 'triangle'); tone(587, 587, .11, .26, .08, 'triangle'); hiss(1700, .8, .06, .05); },
  pop: () => { tone(440, 700, .14, .1); },
  // cards
  card: () => { hiss(2400, .8, .24, .08); hiss(750, 1, .18, .06, .012); tone(190, 120, .1, .08); },
  draw: () => { hiss(1700, .7, .13, .13, 0, .03, 3200); hiss(900, 1, .1, .05, .1); },
  slide: () => hiss(1500, .6, .12, .2, 0, .05, 2300),
  shuffle: () => { for (let i = 0; i < 9; i++) hiss(1500 + i * 110, 1, .08 + i * .008, .05, i * .045 + Math.random() * .012); hiss(1100, .7, .16, .16, .46, .03); },
  uno: () => [523, 659, 784].forEach((f, i) => tone(f, f, .1, .22, i * .08, 'triangle')),
  shout: () => { hiss(500, .6, .16, .3, 0, .09, 1500); tone(150, 85, .2, .2, .1); },
  // table
  thud: () => { tone(120, 52, .34, .22, 0, 'sine', .01); hiss(300, .7, .2, .12); },
  clink: () => { bell(1750, .07, .3); tone(2600, 2590, .03, .22, .02); },
  gulp: () => { tone(300, 170, .16, .1); tone(330, 180, .14, .11, .17); tone(290, 150, .12, .13, .35); },
  dice: () => { for (let i = 0; i < 6; i++) { const at = i * .07 + Math.random() * .025; hiss(1200 + i * 90, 2.5, .2, .04, at); tone(720 + Math.random() * 200, 560, .05, .035, at); } },
  knock: () => [0, .06, .15].forEach((at, i) => { hiss(1100, 2, .24 - i * .06, .045, at); tone(420, 260, .13 - i * .03, .06, at); }),
  hop: () => tone(480, 600, .08, .06),
  build: () => [0, .13].forEach(at => { tone(260, 190, .17, .08, at); hiss(900, 1.5, .18, .05, at); }),
  // the cannon: low and heavy, never sharp. heart: three slow beats while everyone waits
  heart: () => { for (let i = 0; i < 3; i++) { tone(58, 40, .34, .16, i * .78, 'sine', .012); tone(50, 34, .24, .2, i * .78 + .2, 'sine', .014); } tone(41, 39, .1, 2.4, 0, 'sine', .6); },
  cfuse: () => { hiss(3400, .6, .075, 2.3, 0, .3, 2300); tone(46, 62, .14, 2.3, 0, 'sine', .8); for (let i = 0; i < 14; i++) hiss(2200 + Math.random() * 1400, 3, .05, .02, .1 + Math.random() * 2); },
  cboom: () => { tone(82, 24, .75, 1.1, 0, 'sine', .01); tone(47, 22, .5, 1.9, .03); hiss(190, .5, .6, .9, 0, .012, 70); hiss(700, .5, .16, 1.6, .06, .08, 160); tone(120, 60, .12, .5, 0, 'sawtooth', .01); },
  pfft: () => { tone(190, 95, .22, .07, 0, 'triangle', .004); hiss(1100, 2, .16, .05); hiss(420, .7, .1, .7, .1, .1, 180); },
  cturn: () => { hiss(300, 4, .16, .6, 0, .12, 440); tone(74, 92, .1, .6, 0, 'sawtooth', .2); tone(148, 110, .04, .5, .1, 'triangle', .15); },
  // money
  coin: () => { bell(1480, .07, .2); bell(1980, .07, .34, .07); },
  till: () => { hiss(700, .8, .16, .08); bell(1319, .08, .5, .07); bell(1760, .06, .55, .1); hiss(420, .8, .14, .16, .16, .03); },
  // the stall
  sizzle: () => { hiss(3600, .5, .2, .9, 0, .05); for (let i = 0; i < 7; i++) hiss(2600 + Math.random() * 1400, 3, .1, .025, .1 + Math.random() * .6); },
  flip: () => { hiss(900, .7, .12, .14, 0, .04, 1800); hiss(3400, .5, .18, .5, .16, .02); tone(200, 130, .1, .08, .16); },
  stir: () => { hiss(600, 1.2, .16, .24, 0, .08, 950); hiss(950, 1.2, .14, .26, .2, .08, 600); },
  plate: () => { bell(1180, .08, .16); hiss(1900, 1.5, .07, .04); },
  served: () => { bell(1047, .1, .5); bell(1568, .08, .7, .1); },
  ready: () => { tone(880, 880, .07, .3, 0, 'triangle'); tone(1175, 1175, .05, .3, .09, 'triangle'); },
  arrive: () => { bell(784, .07, .45); bell(659, .07, .6, .18); },
  angry: () => { tone(233, 196, .16, .22, 0, 'triangle', .02); tone(185, 131, .17, .42, .22, 'triangle', .02); tone(110, 60, .22, .2, .22); },
  // the talyer
  ...Object.fromEntries([262, 330, 392, 523].map((f, i) => ['piston' + i, () => { tone(f, f, .15, .24, 0, 'triangle'); hiss(700, 1, .1, .06); tone(110, 70, .12, .08); }])),
  punch: () => { hiss(2100, 1.4, .16, .04); tone(240, 130, .14, .06); }, brake: () => { hiss(2600, 5, .16, .4, 0, .02, 1500); tone(170, 80, .14, .16, .1); },
  launch: () => { hiss(500, .7, .24, .7, 0, .04, 2600); tone(190, 900, .12, .6, 0, 'triangle'); hiss(900, 1.2, .2, .12, .62); }, squash: () => { tone(80, 26, .6, .7, 0, 'sine', .008); hiss(420, .8, .24, .14); tone(500, 250, .07, .18, .2); }, fall: () => { tone(780, 130, .13, .75, 0, 'triangle'); hiss(260, .7, .2, .2, .8); },
  zap: () => { for (let i = 0; i < 6; i++) { hiss(3000 - i * 220, 4, .15, .05, i * .06); tone(95 + (i % 2) * 28, 90, .12, .06, i * .06, 'triangle'); } }, grind: () => { hiss(2300, 3, .15, .55, 0, .05, 3100); hiss(1300, 2, .13, .5, .05, .05); },
  boom: () => { tone(74, 26, .62, .9, 0, 'sine', .01); hiss(200, .5, .45, .8, 0, .01, 80); hiss(800, .5, .12, 1.1, .05, .06, 200); }, fuse: () => { hiss(4200, .8, .12, .8, 0, .08); tone(520, 520, .05, .08); }, creak: () => { tone(240, 175, .1, .32, 0, 'triangle', .06); tone(205, 260, .09, .3, .34, 'triangle', .06); hiss(800, 6, .08, .5, .1, .1); },
  snore: () => { hiss(190, 2.5, .22, .7, 0, .3); hiss(420, 2, .1, .8, .8, .3, 260); }, snort: () => { hiss(300, 2, .3, .22, 0, .04, 620); hiss(360, 2, .22, .18, .28, .03); }, alarm: () => { tone(55, 38, .4, .8, 0, 'sine', .01); for (const at of [0, .5]) { tone(196, 233, .1, .42, at, 'sawtooth', .08); tone(98, 116, .14, .42, at, 'triangle', .08); } }, win2: () => [523, 659, 784, 1047].forEach((f, i) => tone(f, f, .1, .28, i * .09, 'triangle')),
  // Kuyog: many of these play at once, so they are short and low; nothing shrill
  kypop: () => { tone(150, 58, .11, .12, 0, 'sine', .006); hiss(420, .8, .1, .09); }, kybig: () => { tone(96, 40, .3, .5, 0, 'sine', .01); tone(118, 62, .07, .6, 0, 'sawtooth', .04); hiss(300, .6, .22, .45); }, kybang: () => { tone(92, 30, .42, .6, 0, 'sine', .008); hiss(420, .5, .34, .6, 0, .01, 120); hiss(1400, .7, .07, .2); },
  kyzap: () => { for (let i = 0; i < 4; i++) hiss(1900 - i * 260, 5, .09, .05, i * .035); tone(74, 58, .16, .24, 0, 'triangle'); }, kysaw: () => { tone(62, 88, .09, .34, 0, 'sawtooth', .03); tone(93, 130, .05, .3, .02, 'sawtooth', .03); hiss(900, 1.2, .07, .3, 0, .04); }, kyflame: () => { hiss(260, .5, .26, .7, 0, .08, 760); hiss(1100, .6, .05, .5, .04, .1); tone(56, 44, .16, .5, 0, 'sine', .05); }, kybeam: () => { tone(410, 118, .07, .4, 0, 'triangle', .01); tone(68, 46, .24, .4, 0, 'sine', .01); hiss(1500, 1.4, .05, .28, 0, .01, 500); },
  kycry: () => { for (let i = 0; i < 4; i++) { const f = [520, 494, 520, 466][i]; tone(f, f * .84, .045, .42, i * .55, 'sine', .09); tone(f * 1.006, f * .85, .025, .42, i * .55, 'triangle', .09); hiss(1200, 2, .012, .2, i * .55 + .36, .08); } }, kyscream: () => { tone(330, 700, .07, .9, 0, 'sawtooth', .16); tone(349, 742, .07, .9, .02, 'triangle', .16); hiss(1300, 1, .07, .9, 0, .2); tone(58, 34, .4, 1, 0, 'sine', .02); },
  kyslam: () => { tone(72, 26, .5, .7, 0, 'sine', .01); hiss(200, .5, .34, .55); }, kyouch: () => { tone(128, 70, .24, .2, 0, 'sine', .006); hiss(380, .8, .16, .12); },
  kyxp: () => tone(587, 622, .026, .08), kyfood: () => { tone(196, 196, .1, .2, 0, 'triangle'); tone(294, 294, .09, .34, .1, 'triangle'); }, kyvac: () => { hiss(300, .7, .18, .8, 0, .2, 1300); tone(110, 330, .08, .7, 0, 'sine', .1); },
  kychest: () => { tone(70, 58, .2, .3); [294, 349, 440].forEach((f, i) => bell(f, .08, .8, .12 + i * .13)); }, kylevel: () => { tone(73, 73, .22, .7, 0, 'sine', .01); bell(294, .09, 1); bell(440, .06, 1, .09); }, kyuse: () => { bell(147, .16, 2.4); bell(220, .08, 2, .04); tone(55, 49, .3, 1.2, 0, 'sine', .01); },
  kydown: () => { tone(110, 44, .3, .9, 0, 'sine', .02); tone(220, 104, .08, .9, 0, 'triangle', .04); hiss(240, .6, .14, .6); }, kyup: () => { tone(147, 220, .14, .4, 0, 'triangle', .04); bell(440, .06, .9, .3); },
  kymove: () => { hiss(340, .7, .26, .4, 0, .03, 1100); tone(90, 150, .2, .3, 0, 'sine', .02); }, kycall: () => { tone(104, 78, .09, .6, 0, 'sawtooth', .12); tone(110, 80, .07, .7, .3, 'sawtooth', .12); },
  kyboss: () => { [0, .8, 1.6].forEach(at => { tone(62, 28, .5, .7, at, 'sine', .01); hiss(170, .6, .28, .5, at); }); tone(73, 69, .1, 2.6, .2, 'sawtooth', .5); tone(78, 73, .07, 2.6, .2, 'sawtooth', .6); bell(147, .12, 3, 1.6); },
  // Perya: many small things at once, so short and soft
  // Perya's heavy ones: a heart, the last stretch, somebody flying off, that was close, the crowd, a drum roll
  pybeat: () => { tone(62, 42, .34, .15, 0, 'sine', .012); tone(54, 36, .24, .2, .19, 'sine', .014); }, pyrush: () => { [98, 147, 196].forEach((f, i) => tone(f, f * 1.02, .13, .8, i * .14, 'sawtooth', .06)); tone(60, 44, .34, .6, .42, 'sine', .02); }, pyko: () => { tone(120, 34, .46, .5, 0, 'sine', .006); hiss(300, .7, .34, .24); hiss(900, .8, .16, .6, .08, .05, 2600); },
  pynear: () => { hiss(700, 1.1, .2, .22, 0, .05, 2600); tone(520, 830, .06, .16, .04, 'triangle', .03); }, pycrowd: () => { for (const [f, a] of [[620, 0], [980, .05], [1500, .1]]) hiss(f, 1.6, .13, 1.9, a, .3, f * 1.25); [392, 523, 659, 784].forEach((f, i) => tone(f, f, .11, .5, .05 + i * .1, 'triangle')); }, pysplat: () => { hiss(420, .8, .32, .16); tone(190, 70, .22, .14); hiss(1100, .9, .12, .2, .05); },
  pyspin: () => { tone(420, 180, .1, .5, 0, 'triangle', .02); hiss(1200, 1.4, .18, .45, 0, .04, 500); tone(110, 60, .26, .16); }, pybonk: () => { tone(330, 210, .28, .1); hiss(700, 1.6, .22, .05); }, pyroll: () => { for (let i = 0; i < 22; i++) hiss(330 + i * 6, 1.1, .07 + i * .007, .05, i * .06); }, pyflat: () => { tone(80, 30, .5, .7, 0, 'sine', .01); hiss(240, .6, .3, .5); },
  tick: () => { tone(760, 700, .07, .04); hiss(2400, 2, .05, .02); }, pygo: () => { tone(523, 523, .12, .14, 0, 'triangle'); tone(784, 784, .12, .34, .1, 'triangle'); }, pywater: () => { hiss(520, .7, .24, .55, 0, .06, 1500); hiss(1300, .9, .1, .4, .1, .08, 500); }, pyshove: () => { tone(150, 82, .22, .13); hiss(520, .9, .18, .08); }, pyswing: () => hiss(900, .8, .16, .16, 0, .05, 2100),
  pypig: () => { tone(620, 940, .07, .12, 0, 'triangle', .02); tone(880, 560, .07, .16, .12, 'triangle', .02); }, pycrack: () => { hiss(1500, 1.4, .24, .07); hiss(700, 1, .2, .16, .03); tone(300, 140, .1, .1); }, pycow: () => { tone(150, 116, .14, .55, 0, 'sawtooth', .1); tone(300, 232, .04, .5, .02, 'triangle', .1); }, pyouch: () => { tone(210, 120, .2, .16); hiss(600, .9, .14, .09); }, pyout: () => { tone(392, 330, .11, .16, 0, 'triangle'); tone(294, 196, .12, .34, .14, 'triangle'); },
  // how it goes
  bad: () => { tone(247, 233, .13, .16, 0, 'triangle', .012); tone(196, 175, .13, .3, .15, 'triangle', .012); },
  turn: () => { tone(660, 660, .1, .2, 0, 'triangle'); tone(880, 880, .1, .3, .11, 'triangle'); },
  win: () => { [392, 494, 587, 784].forEach((f, i) => tone(f, f, .13, .5, i * .12, 'triangle')); [392, 587, 988].forEach(f => tone(f, f, .07, 1.2, .5, 'triangle', .02)); },
};
export const EFFECTS = Object.keys(S);
// Measured and evened out: dry clicks need more to be heard over the music, long notes less.
const LOUD = { pybeat: 1.5, pyrush: 1.2, pynear: 1.3, pyroll: 1.6, tick: 1.4, pyswing: 1.6, press: 1.6, tap: 1.5, pop: 1.5, hop: 1.6, card: 2, draw: 2, slide: 2, shuffle: 2, dice: 2.2, knock: 1.5, stir: 2, plate: 1.6, clink: 1.4, ready: 1.3, flip: .7, sizzle: .9, punch: 1.6, brake: 1.3, creak: 1.4, snort: 1.4, angry: .6, shout: .7 };
const GAP = { pybeat: 380, pyko: 160, pynear: 260, pycrowd: 2500, pyrush: 2500, pyroll: 900, pysplat: 150, pyspin: 250, pybonk: 120, tick: 60, pywater: 300, pyshove: 90, pyswing: 120, pypig: 250, pycow: 900, pyouch: 160, pyout: 300, heart: 900, kypop: 70, kyxp: 80, kysaw: 220, kyflame: 260, kybeam: 180, kycry: 3000, kyscream: 1200, kyzap: 160, kybang: 140, kyouch: 250, kyboss: 2000, kyslam: 200, kylevel: 500, card: 60, draw: 70, hop: 90, pop: 150, turn: 400, arrive: 500, shout: 500, angry: 600, win: 1500, ready: 400, boom: 200, launch: 200, zap: 200, thud: 120, sizzle: 250 };
export function sfx(name, wait = 0) {
  if (wait) return void setTimeout(sfx, wait, name);
  if (!on || !level.effects || ctx?.state !== 'running' || !S[name] || (document.hidden && name !== 'turn')) return;
  const n = performance.now(); if (n - (last[name] ?? -1e4) < (GAP[name] || 45)) return; while (recent[0] < n - 300) recent.shift(); if (recent.length > 7) return; // never a pile-up
  last[name] = n; recent.push(n); bend = near(['win', 'turn', 'uno', 'pick'].includes(name) ? .006 : .05); loud = LOUD[name] || 1; S[name]();
}
// The grill keeps sizzling quietly for as long as something is on it (0 = silent, 1 = right in front of you).
let pan = null;
export function sizzle(amount) {
  const v = on && !document.hidden && ctx?.state === 'running' ? amount : 0; if (!v && !pan) return;
  if (!pan) { hiss(3000, .5, 0, .05); const s = ctx.createBufferSource(), f = ctx.createBiquadFilter(), g = ctx.createGain(); s.buffer = noise; s.loop = true; f.type = 'bandpass'; f.frequency.value = 3400; f.Q.value = .5; g.gain.value = 0; s.connect(f).connect(g).connect(rig.fx); s.start(); pan = { s, g, v: 0 }; }
  if (v !== pan.v) { pan.v = v; pan.g.gain.setTargetAtTime(v * .03, ctx.currentTime, .25); if (!v) { const old = pan; pan = null; old.s.stop(ctx.currentTime + 1.5); } return; }
  if (v && Math.random() < .12) { bend = near(.2); loud = 1; hiss(2700, 3, .05 * v, .025); }
}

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
  document.addEventListener('visibilitychange', () => { if (document.hidden) sizzle(0); else if (on && ctx && ctx.state !== 'running') open(); conduct(); });
  show(); openPanel = () => toggle(true);
}
let openPanel = () => {};
export const showSound = () => openPanel();
