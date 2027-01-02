// Background music: twelve small original tunes, written below as notes and played live. No sound files.
// songBar() says which notes a bar has (plain data), VOICES says what an instrument sounds like, Player puts them on the clock.

/* ---------- notes, chords, chance ---------- */
const STEP = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 };
const pc = s => (STEP[s[0]] + (s[1] === '#') - (s[1] === 'b') + 12) % 12;
const midi = s => pc(s) + 12 * (+s.at(-1) + 1);
const hz = m => 440 * 2 ** ((m - 69) / 12);
const KIND = { '': [0, 4, 7], m: [0, 3, 7], 7: [0, 4, 7, 10], m7: [0, 3, 7, 10], maj7: [0, 4, 7, 11], maj9: [0, 2, 4, 7, 11], m9: [0, 2, 3, 7, 10], 9: [0, 2, 4, 7, 10], '9s': [0, 2, 5, 7, 10], m7b5: [0, 3, 6, 10] };
export const chord = s => { const [, r, k] = s.match(/^([A-G][#b]?)(.*)$/); return { root: pc(r), pcs: KIND[k].map(i => (pc(r) + i) % 12), deg: i => (pc(r) + KIND[k][i]) % 12 }; };
const SCALE = { major: [0, 2, 4, 5, 7, 9, 11], minor: [0, 2, 3, 5, 7, 8, 10], dorian: [0, 2, 3, 5, 7, 9, 10] };
const above = (p, low) => low + ((p - low) % 12 + 12) % 12;                              // the first note of this pitch at or above "low"
const voicing = (c, low) => (c.pcs.length > 3 ? c.pcs.filter(p => p !== c.root) : c.pcs).map(p => above(p, low)).sort((a, b) => a - b); // stays in one octave, so chords move smoothly; the bass has the root
const dice = seed => () => { seed = seed + 0x6d2b79f5 | 0; let t = Math.imul(seed ^ seed >>> 15, 1 | seed); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };

/* ---------- the tunes. Each section is 8 bars: chords, then the melody as note:beats ("r" rests). ---------- */
const part = (chords, tune) => ({ chords: chords.split('|').map(b => b.trim().split(/\s+/).map(chord)), tune: tune.trim().split('\n').map(b => b.trim().split(/\s+/).map(x => { const [n, d] = x.split(':'); return { m: n === 'r' ? null : midi(n), d: +d }; })) });

// What the band plays under the melody. "a" adds a note: instrument, beat, pitch, beats, loudness.
const BAND = {
  home(a, { c, c2, i, sec, r, rep }) {
    const v = voicing(c, 53), w = voicing(c2, 53), late = r() < .5 ? 2.5 : 1.75;
    for (const m of v) a('ep', 0, m, 1.6, .6); for (const m of w) a('ep', late, m, 1.3, .42);
    a('bass', 0, above(c.root, 33), 1.4, .9); a('bass', 2.5, above(c2.root === c.root ? c.deg(-1 + 3) : c2.root, 33), 1, .7); if (r() < .4) a('bass', 3.5, above(c.root, 33), .4, .5);
    if (sec !== 'C' || i > 3) { a('kick', 0, 0, 1, .8); a('kick', 2.5, 0, 1, .6); a('snare', 1, 0, 1, .45); a('snare', 3, 0, 1, .5); }
    for (let t = 0; t < 4; t += .5) a('hat', t, 0, 1, t % 1 ? .3 : .45); if (rep && i % 4 === 3) a('hat', 3.75, 0, 1, .25);
  },
  uno(a, { c, i, sec, r, rep }) {
    const v = voicing(c, 55), root = above(c.root, 36), five = above(c.deg(2), 36), quiet = sec === 'C' && i < 4;
    a('pop', 0, root, .4, .9); a('pop', 1.5, root, .3, .6); a('pop', 2, five, .4, .8); if (r() < .6) a('pop', 3, root + 12, .3, .55); if (i % 2) a('pop', 3.5, five, .3, .6);
    for (const t of [.5, 1.5, 2.5, 3.5]) for (const m of v) a('uke', t, m, .3, t % 2 === .5 ? .42 : .34);
    a('kick', 0, 0, 1, .8); a('kick', 2, 0, 1, .7); if (!quiet) { a('clap', 1, 0, 1, .5); a('clap', 3, 0, 1, .55); }
    for (let t = 0; t < 4; t += .5) a('shaker', t, 0, 1, t % 1 ? .5 : .3); if (rep) a('wood', i % 2 ? 3.5 : 2.5, 79, 1, .3);
  },
  kuyog(a, { c, c2, i, sec, r, rep }) { // something follows you: a heartbeat, a low drone, far bells
    const low = above(c.root, 29), v = voicing(c, 50), hush = sec === 'C';
    a('tuba', 0, low, 3.7, .5); a('bass', 0, low, 1.8, .7); a('bass', 2, c2 !== c ? above(c2.root, 29) : low, 1.7, .55);
    for (const t of hush ? [0] : [0, 2]) { a('kick', t, 0, 1, .95); a('kick', t + .5, 0, 1, .55); } if (!hush && i % 2) for (const [t, m] of [[2.75, 41], [3, 38], [3.5, 36]]) a('tom', t, m, 1, .3 + r() * .08);
    if (i % 2 === 0) for (const m of v.slice(0, 2)) a('vibes', 1, m - 12, 2.6, .2); if (sec === 'B') for (let t = 0; t < 4; t += .5) a('mute', t, t % 1 ? low + 12 : low + 24, .2, .3); if (rep && i % 4 === 3) a('wood', 3.5, 58, .2, .3);
  },
  boga(a, { c, c2, i, sec, r, rep }) { // a clock, a heartbeat, a low string: everyone holds their breath
    const low = above(c.root, 28), hush = sec === 'C'; a('tuba', 0, low, 3.6, .45); a('bass', 0, low, 1.6, .75); a('bass', 2.5, c2 !== c ? above(c2.root, 28) : low, 1.2, .5);
    a('kick', 0, 0, 1, .9); a('kick', .5, 0, 1, .5); if (!hush) { a('kick', 2, 0, 1, .7); a('kick', 2.5, 0, 1, .4); } for (let t = 0; t < 4; t++) a('wood', t, t % 2 ? 57 : 61, 1, hush ? .34 : .22);
    if (i % 2) a('tom', 3.5, 38, 1, .3); if (i % 4 === 0) for (const m of voicing(c, 48).slice(0, 2)) a('vibes', 1, m, 2.8, .18); if (rep && i % 4 === 3) for (const t of [2.5, 3, 3.25, 3.5, 3.75]) a('tom', t, 40, 1, .2 + t * .04 + r() * .04);
  },
  chismis(a, { c, c2, i, sec, r, rep }) { // tiptoeing around, listening at doors
    const v = voicing(c, 55), w = voicing(c2, 55), root = above(c.root, 36), five = above(c.deg(2), 36), hush = sec === 'C';
    a('pop', 0, root, .35, .85); a('pop', 1, five, .3, .6); a('pop', 2, above(c2.root, 36), .35, .8); a('pop', 3, above(c2.deg(2), 36), .3, .6);
    for (const t of hush ? [1.5] : [.5, 1.5]) for (const m of v) a('uke', t, m, .2, .36); for (const t of hush ? [3.5] : [2.5, 3.5]) for (const m of w) a('uke', t, m, .2, .36);
    if (!hush) { a('kick', 0, 0, 1, .6); a('kick', 2, 0, 1, .5); } a('snap', 1, 0, 1, .4); a('snap', 3, 0, 1, .45); for (let t = .5; t < 4; t++) a('shaker', t, 0, 1, .4); if (rep || r() < .3) a('wood', i % 2 ? 3.5 : 1.5, i % 2 ? 79 : 74, 1, .28);
  },
  bluff(a, { c, c2, next, i, sec, r, scale }) {
    const v = voicing(c, 53), w = voicing(c2, 53), low = above(c.root, 33), walk = (goal) => { const o = [1, 2, -1, -2].map(k => goal + k).filter(m => scale.has((m % 12 + 12) % 12)); return o[Math.floor(r() * o.length)]; };
    const to = above(next.root, 33), line = c2 === c ? [low, above(c.deg(1), 33), above(c.deg(2), 33), walk(to)] : [low, above(c.deg(2), 33), above(c2.root, 33), walk(to)];
    line.forEach((m, t) => a('upright', t, m, .92, t % 2 ? .75 : .9)); if (sec === 'C' && r() < .6) a('upright', 2.5, line[2], .3, .4);
    const at = r() < .5 ? .5 : 0; for (const m of v) a('ep', at, m, 1.5, .42); for (const m of w) a('ep', i % 2 ? 2.5 : 3.5, m, .8, .3);
    for (const [t, l] of [[0, .4], [1, .55], [1.5, .3], [2, .4], [3, .55], [3.5, .3]]) a('ride', t, 0, 1, l); a('brush', 0, 0, 1, .5); a('brush', 2, 0, 1, .5); a('kick', 0, 0, 1, .25);
  },
  deal(a, { c, i, sec, r, rep }) {
    const root = above(c.root, 28), sev = above(c.pcs.at(-1), 28), five = above(c.deg(2), 28), v = voicing(c, 57), sneak = sec === 'C';
    a('funk', 0, root, .5, .95); a('funk', .75, root + 12, .2, .5); a('funk', 1.5, root, .3, .75); a('funk', 2.5, i % 2 ? five : sev, .3, .7); a('funk', 3.25, root + 12, .2, .45); a('funk', 3.5, sev, .4, .65);
    for (const t of sneak ? [2.5] : [.5, 1.25, 2.75]) for (const m of v) a('mute', t, m, .15, .42); if (rep) for (const m of v) a('ep', 0, m, 3, .28); else if (sneak) for (const m of v) a('ep', 0, m, 1.8, .3);
    a('kick', 0, 0, 1, .8); if (!sneak) a('kick', 2.5, 0, 1, .6); a('snap', 1, 0, 1, .6); a('snap', 3, 0, 1, .65);
    for (let t = 0; t < 4; t += .25) if (t % .5 === 0 || r() < .5) a('hat', t, 0, 1, t % 1 === .5 ? .42 : .22);
  },
  monopoly(a, { c, c2, i, sec, r, rep }) {
    const v = voicing(c, 53), w = voicing(c2, 53), root = above(c.root, 36), low = c2 === c ? above(c.deg(2), 31) : above(c2.root, 36);
    a('tuba', 0, root, .7, .9); a('tuba', 2, low, .7, .8); if (rep && i % 4 === 3) a('tuba', 3, low + (scaleUp(low, c2)), .5, .5);
    for (const m of v) a('piano', 1, m, .35, .4); for (const m of w) a('piano', 3, m, .35, .42);
    if (sec !== 'C') { a('brush', 1, 0, 1, .35); a('brush', 3, 0, 1, .4); } a('wood', 0, 72, 1, .22); a('wood', 2, 67, 1, .22); if (r() < .4) a('wood', 3.5, 72, 1, .18);
  },
  bahala(a, { c, c2, i, sec, r, rep }) { // machines at night: a stamping press, a low engine, metal ticking
    const low = above(c.root, 28), hush = sec === 'C'; for (let t = 0; t < 4; t += .5) a('mute', t, t % 1 ? low + 12 : low + 24, .18, t % 2 ? .3 : .5); a('tuba', 0, low, 1.6, .7); a('tuba', 2, c2 !== c ? above(c2.root, 28) : low, 1.6, .55);
    a('kick', 0, 0, 1, 1); if (!hush) { a('kick', 1.5, 0, 1, .6); a('kick', 2, 0, 1, .85); a('snap', 3, 0, 1, .4); } for (let t = .5; t < 4; t++) a('wood', t, 52, 1, .24); for (let t = 0; t < 4; t += .5) a('shaker', t, 0, 1, t % 1 ? .3 : .16); if (rep && i % 4 === 3) for (const t of [3, 3.25, 3.5, 3.75]) a('snap', t, 0, 1, .22 + r() * .1);
  },
  karinderya(a, { c, i, sec, r, rep }) {
    const v = voicing(c, 60), all = [...v, v[0] + 12], root = above(c.root, 38), five = above(c.deg(2), 38);
    for (const [t, up, l] of [[0, 0, .6], [1, 0, .45], [1.5, 1, .4], [2.5, 1, .45], [3, 0, .5], [3.5, 1, .38]]) (up ? [...all].reverse() : all).forEach((m, k) => a('uke', t + k * .022, m, up ? .3 : .6, l * (up && k > 2 ? .6 : 1)));
    a('pop', 0, root, .9, .8); a('pop', 2, five, .8, .65); if (r() < .5) a('pop', 3.5, root, .3, .5);
    for (let t = 0; t < 4; t += .5) a('shaker', t, 0, 1, t % 1 ? .42 : .25); if (sec !== 'C') { a('tom', 1.5, 55, 1, .4); a('tom', 3, 50, 1, .45); if (rep) a('tom', 3.5, 55, 1, .3); }
    if (i % 2 === 0) a('wave', r() * .6, 0, 8, .5 + r() * .4);
  },
  casa(a, { c, c2, i }) { // a small hotel band late at night: soft piano, a bass and nothing else
    const v = voicing(c, 55); a('upright', 0, above(c.root, 36), 1.8, .46); a('upright', 2, above(c.root, 36) + 7, 1.6, .34); a('ep', 1, v[1], 1.2, .2); a('ep', 1, v[2] ?? v[0], 1.2, .18); if (i % 4 === 3) a('vibes', 3, voicing(c2, 62)[1], 1.2, .14);
  },
  bayanihan(a, { c, c2, i }) { // a slow guitar by the fire: one plucked line and a bass note
    const v = voicing(c, 55), w = voicing(c2, 55); a('bass', 0, above(c.root, 36), 2, .5); for (const [t, m] of [[0, v[0]], [1, v[2] ?? v[1]], [2, v[1]], [3, w[0]]]) a('uke', t, m, .9, .28); if (i % 8 === 7) a('vibes', 2, w[1], 1.7, .16);
  },
  kariton(a, { c, c2, i }) { // a radio playing low on a long road: one plucked line and a bass note
    const v = voicing(c, 53), w = voicing(c2, 53); a('bass', 0, above(c.root, 36), 1.8, .5); a('bass', 2, above(c.root, 36) + 7, 1.6, .36); for (const [t, m] of [[0, v[0]], [1.5, v[2] ?? v[1]], [2.5, w[1]]]) a('uke', t, m, 1, .28); if (i % 8 === 7) a('vibes', 2, w[1], 1.8, .16);
  },
  linis(a, { c, c2, i }) { // a cool morning in the pines: a soft plucked chord and a bass note, nothing else
    const v = voicing(c, 55), w = voicing(c2, 55); a('bass', 0, above(c.root, 36), 2.4, .55); for (const [t, m] of [[0, v[0]], [1, v[1]], [2, w[2] ?? w[1]], [3, w[1]]]) a('uke', t, m, .9, .3); if (i % 8 === 7) a('vibes', 2, w[2] ?? w[1], 1.6, .2);
  },
  golf(a, { c, c2, i, sec, r, rep }) { // an afternoon with nothing to do: a ukulele, a soft bass and a shaker, always the same steady pace
    const v = voicing(c, 55), w = voicing(c2, 55); a('bass', 0, above(c.root, 36), 1.6, .8); a('bass', 2, above(c2.root === c.root ? c.deg(2) : c2.root, 36), 1.4, .62);
    for (const t of [1, 3]) for (const m of t < 2 ? v : w) a('uke', t, m, .5, .4); for (const m of v.slice(1)) a('uke', 1.5, m, .3, .22); for (let t = 0; t < 4; t++) a('shaker', t + .5, 0, 1, .32); if (rep && i % 4 === 3) a('wood', 3.5, 76, 1, .22);
  },
  perya(a, { c, c2, i, sec, r, rep }) { // a town band on a small stage: tuba and off-beats
    const root = above(c.root, 34), five = above(c2.deg(2), 34), v = voicing(c, 58), w = voicing(c2, 58), soft = sec === 'C' && i < 4;
    a('tuba', 0, root, .8, .85); a('tuba', 2, five, .8, .72); if (i % 4 === 3) { a('tuba', 3, five + 2, .4, .5); a('tuba', 3.5, five + 4, .4, .5); }
    for (const [t, q] of [[1, v], [3, w]]) for (const m of q) a('uke', t, m, .35, .42); if (rep) for (const m of v) a('uke', 1.5, m, .3, .24);
    a('kick', 0, 0, 1, .7); a('kick', 2, 0, 1, .6); if (!soft) { a('snare', 1, 0, 1, .32); a('snare', 3, 0, 1, .36); if (i % 4 === 3) for (const t of [3.25, 3.5, 3.75]) a('snare', t, 0, 1, .2); } if (r() < .5) a('wood', 2.5, 76, 1, .25);
  },
};
const scaleUp = (m, c) => { const third = above(c.deg(1), m) - m; return third || 4; };

// mix: how loud each instrument is and where it stands (-1 left, 1 right) and how much room it gets.
export const SONGS = {
  home: { key: ['F', 'major'], bpm: 76, swing: .59, unit: .25, gain: 1, lead: ['vibes', 'ep2'], mix: { vibes: [.38, .15, .4], ep2: [.36, .1, .35], ep: [.36, -.2, .3], bass: [.62, 0, .02], kick: [.5, 0, .02], snare: [.5, .05, .2], hat: [.22, .3, .1] },
    A: part('Fmaj9|Am7|Bbmaj9|C9s|Dm9|Am7|Gm9|C9s', `r:.5 C5:.5 A4:1 G4:.5 A4:1.5
      r:1 C5:.5 E5:1 D5:.5 C5:1
      D5:1.5 C5:.5 A4:1 F4:1
      G4:2.5 r:1.5
      r:.5 F5:.5 E5:1 D5:.5 C5:1.5
      A4:.5 C5:1 G4:2.5
      r:.5 Bb4:.5 A4:.5 Bb4:.5 D5:1 C5:1
      G4:3 r:1`),
    B: part('Bbmaj9|Am7|Gm9|Dm9|Bbmaj9|Am7 D7|Gm9|C9s', `F5:1 D5:.5 F5:1.5 A5:1
      G5:1.5 E5:.5 C5:2
      r:.5 Bb4:.5 D5:.5 F5:1 E5:.5 D5:1
      A4:3 r:1
      F5:1 D5:.5 F5:1.5 G5:1
      E5:1.5 D5:.5 C5:2
      D5:.5 C5:.5 Bb4:.5 A4:1 G4:1.5
      C5:2 r:2`),
    C: part('Dm9|Bbmaj9|Fmaj9|C9s|Dm9|Bbmaj9|Gm9|C9s', `r:2 F4:.5 A4:.5 C5:1
      D5:3 r:1
      r:2 C5:.5 A4:.5 G4:1
      G4:2 r:2
      r:2 F4:.5 A4:.5 E5:1
      D5:1.5 C5:.5 A4:2
      r:1 A4:.5 Bb4:.5 F5:2
      D5:1 C5:1 G4:2`) },
  uno: { key: ['G', 'major'], bpm: 116, swing: .54, unit: .5, gain: 1, lead: ['marimba', 'piano'], mix: { marimba: [.5, .12, .22], piano: [.5, .1, .2], uke: [.62, -.3, .15], pop: [.6, 0, .02], kick: [.5, 0, .02], clap: [.5, .08, .25], shaker: [.17, .35, .08], wood: [.45, -.4, .3] },
    A: part('G|Em|C|D|G|Em|Am D|G', `G4:.5 B4:.5 D5:.5 r:.5 E5:.5 D5:.5 B4:1
      r:.5 G4:.5 B4:.5 E5:1 D5:.5 B4:1
      C5:.5 E5:.5 G5:.5 r:.5 E5:.5 C5:.5 E5:1
      D5:.5 r:.5 A4:.5 r:.5 F#5:.5 E5:.5 D5:1
      B4:.5 D5:.5 G5:.5 r:.5 G5:.5 F#5:.5 D5:1
      r:.5 E5:.5 G5:.5 E5:1 D5:.5 B4:1
      C5:.5 A4:.5 C5:.5 E5:.5 D5:.5 C5:.5 A4:.5 F#4:.5
      G4:1 B4:.5 D5:.5 G5:1 r:1`),
    B: part('C|D|Bm|Em|C|D|G|D7', `E5:1 G5:.5 E5:.5 C5:1 r:1
      F#5:1 A5:.5 F#5:.5 D5:1 r:1
      D5:.5 F#5:.5 B5:1 A5:.5 F#5:.5 D5:1
      E5:.5 G5:.5 B5:1 G5:1 r:1
      E5:.5 E5:.5 G5:.5 C5:1 D5:.5 E5:1
      F#5:.5 F#5:.5 A5:.5 D5:1 E5:.5 F#5:1
      G5:.5 D5:.5 B4:.5 D5:.5 G4:1 r:1
      A4:.5 C5:.5 D5:.5 F#5:.5 A5:1 r:1`),
    C: part('Em|C|G|D|Em|C|Am|D', `r:1 B4:.5 B4:.5 E5:1 r:1
      r:1 C5:.5 E5:.5 G5:1 r:1
      r:1 B4:.5 D5:.5 G5:1 r:1
      r:1 A4:.5 D5:.5 F#5:1 r:1
      r:.5 E5:.5 G5:.5 E5:.5 B5:1 r:1
      r:.5 E5:.5 G5:.5 E5:.5 C5:1 r:1
      A4:.5 C5:.5 E5:.5 A5:1.5 G5:.5 E5:.5
      F#5:.5 E5:.5 D5:.5 A4:.5 D5:1 r:1`) },
  bluff: { key: ['D', 'minor'], bpm: 68, swing: .64, unit: .5, gain: 1, lead: ['vibes', 'ep2'], mix: { vibes: [.36, .2, .5], ep2: [.34, .15, .45], ep: [.38, -.25, .35], upright: [.64, 0, .06], ride: [.18, .35, .25], brush: [.34, .1, .3], kick: [.5, 0, .05] },
    A: part('Dm9|Gm9|Em7b5|A7|Dm9|Bbmaj7|Em7b5 A7|Dm9', `r:1 A4:.5 D5:1 E5:.5 F5:1
      D5:1.5 Bb4:.5 A4:2
      r:1 G4:.5 Bb4:1 D5:.5 E5:1
      C#5:2.5 r:1.5
      r:.5 F5:.5 E5:.5 D5:1 A4:1.5
      r:.5 D5:.5 F5:.5 A5:1 G5:.5 F5:1
      E5:1 D5:.5 Bb4:.5 C#5:1 E5:1
      D5:3 r:1`),
    B: part('Gm9|C9|Fmaj9|Bbmaj7|Em7b5|A7|Dm9|A7', `Bb4:.5 D5:.5 F5:1.5 E5:.5 D5:1
      E5:1.5 D5:.5 Bb4:2
      A4:.5 C5:.5 E5:1.5 D5:.5 C5:1
      D5:1.5 C5:.5 A4:2
      G4:.5 Bb4:.5 D5:1.5 C5:.5 Bb4:1
      A4:1 C#5:1 E5:1 G5:1
      F5:1.5 E5:.5 D5:2
      C#5:1 A4:2 r:1`),
    C: part('Dm9|Dm9|Gm9|Gm9|Bbmaj7|A7|Dm9|A7', `r:2 D5:.5 A4:1.5
      r:4
      r:2 D5:.5 Bb4:1.5
      r:1 A4:.5 Bb4:.5 D5:2
      r:1 F5:1 D5:.5 F5:1.5
      E5:1 C#5:1 A4:2
      r:2 F4:.5 A4:.5 D5:1
      E5:2 r:2`) },
  deal: { key: ['E', 'dorian'], bpm: 98, swing: .55, unit: .25, gain: 1, lead: ['vibes', 'ep2'], mix: { vibes: [.4, .2, .35], ep2: [.4, .15, .3], ep: [.34, -.1, .3], mute: [.7, -.35, .15], funk: [.66, 0, .02], kick: [.52, 0, .02], snap: [.5, .1, .3], hat: [.22, .3, .08] },
    A: part('Em7|Em7|A7|A7|Em7|Em7|Cmaj7|B7', `r:.5 E5:.25 r:.25 G5:.5 E5:.5 r:.5 D5:.5 B4:1
      r:.5 B4:.25 r:.25 D5:.5 E5:1 r:1.5
      r:.5 E5:.25 r:.25 G5:.5 A5:.5 r:.5 G5:.5 E5:1
      C#5:.5 r:.5 E5:1 r:2
      r:.5 E5:.25 r:.25 G5:.5 E5:.5 r:.5 G5:.5 B5:1
      A5:.5 G5:.5 E5:1 r:2
      r:.5 E5:.5 G5:.5 C5:1 D5:.5 E5:1
      D#5:.5 F#5:.5 B4:1 r:2`),
    B: part('Am7|D7|Gmaj7|Cmaj7|Am7|B7|Em7|B7', `C5:.5 E5:.5 G5:1 E5:.5 C5:1.5
      D5:.5 F#5:.5 A5:1 F#5:.5 D5:1.5
      B4:.5 D5:.5 G5:1 F#5:.5 D5:1.5
      E5:1 G5:.5 E5:1.5 r:1
      r:.5 A4:.5 C5:.5 E5:1 D5:.5 C5:1
      B4:.5 D#5:.5 F#5:1 A5:1 r:1
      G5:.5 F#5:.5 E5:1 B4:1 r:1
      r:1 F#5:.5 D#5:.5 B4:1 r:1`),
    C: part('Em7|Em7|Cmaj7|Cmaj7|Am7|Am7|B7|B7', `E4:.5 r:.5 G4:.5 r:.5 B4:.5 r:.5 D5:.5 r:.5
      B4:1 r:3
      C5:.5 r:.5 E5:.5 r:.5 G5:.5 r:.5 B5:.5 r:.5
      G5:1 r:3
      A4:.5 r:.5 C5:.5 r:.5 E5:.5 r:.5 G5:.5 r:.5
      E5:1 r:3
      B4:.5 D#5:.5 F#5:.5 A5:.5 F#5:.5 D#5:.5 B4:1
      r:2 B4:.5 r:.5 B4:.5 r:.5`) },
  monopoly: { key: ['C', 'major'], bpm: 104, swing: .57, unit: .5, gain: 1, lead: ['piano2', 'marimba'], mix: { piano2: [.4, .15, .22], marimba: [.5, .15, .25], piano: [.46, -.2, .18], tuba: [.64, 0, .04], brush: [.36, .2, .2], wood: [.5, .3, .3] },
    A: part('C|A7|D7|G7|C|A7|D7 G7|C', `E5:.5 G5:.5 r:.25 E5:.75 C5:.5 D5:.5 E5:1
      C#5:.5 E5:1 C#5:.5 A4:1 r:1
      D5:.5 F#5:.5 r:.25 D5:.75 A4:.5 C5:.5 D5:1
      B4:.5 D5:1 B4:.5 G4:1 r:1
      E5:.5 G5:.5 r:.25 C6:.75 B5:.5 A5:.5 G5:1
      E5:.5 G5:1 E5:.5 C#5:1 r:1
      F#5:.5 A5:.5 D5:1 F5:.5 D5:.5 B4:1
      C5:1 E5:.5 G5:.5 C5:1 r:1`),
    B: part('F|C|G7|C|F|C|D7|G7', `A5:1 F5:.5 A5:1 G5:.5 F5:1
      G5:1 E5:.5 G5:1 F5:.5 E5:1
      F5:.5 D5:.5 B4:.5 D5:1 E5:.5 F5:1
      E5:1 C5:.5 E5:.5 G5:1 r:1
      A5:.5 C6:.5 A5:.5 F5:1 G5:.5 A5:1
      G5:.5 C6:.5 G5:.5 E5:1 F5:.5 G5:1
      F#5:.5 E5:.5 D5:.5 F#5:1 A5:.5 C5:1
      B4:.5 D5:.5 G5:1 r:2`),
    C: part('Am|E7|Am|D7|F|C|D7|G7', `A4:.5 C5:.5 E5:1 C5:.5 E5:.5 A5:1
      G#5:.5 E5:.5 B4:1 D5:.5 B4:.5 E5:1
      C5:.5 E5:.5 A5:1 G5:.5 E5:.5 C5:1
      D5:1 F#5:1 A4:2
      F5:.5 A5:.5 C5:1 F5:.5 E5:.5 D5:1
      E5:.5 G5:.5 C5:1 r:2
      D5:.5 E5:.5 F#5:.5 A5:1 F#5:.5 D5:1
      G5:.5 F5:.5 D5:.5 B4:.5 G4:1 r:1`) },
  kuyog: { key: ['D', 'minor'], bpm: 92, swing: .5, unit: .5, gain: 1, lead: ['piano2', 'vibes'], mix: { piano2: [.4, .12, .5], vibes: [.34, .2, .6], mute: [.4, -.25, .2], bass: [.6, 0, .05], tuba: [.5, 0, .2], kick: [.7, 0, .06], tom: [.55, -.12, .35], wood: [.3, .35, .5] },
    A: part('Dm|Dm|Eb|Dm|Gm|Gm|A7|Dm', `D5:1.5 Eb5:.5 D5:2
      A4:1 r:3
      G5:1.5 F5:.5 Eb5:2
      D5:1 r:3
      Bb4:1 D5:1 G5:1.5 F#5:.5
      G5:1 r:3
      E5:1 C#5:1 Bb4:1 A4:1
      D4:2 r:2`),
    B: part('Bb|A7|Bb|A7|Gm|Eb|A7|A7', `F5:.5 D5:.5 F5:.5 D5:.5 Bb4:2
      E5:.5 C#5:.5 E5:.5 C#5:.5 A4:2
      F5:.5 D5:.5 F5:.5 G5:.5 A5:2
      G5:1 E5:1 C#5:2
      D5:.5 Bb4:.5 D5:.5 G5:.5 F5:2
      Eb5:1 G5:1 Bb5:2
      A5:1.5 G5:.5 E5:1 C#5:1
      A4:2 r:2`),
    C: part('Dm|Eb|Dm|Eb|Gm|Dm|A7|A7', `D5:1 r:3
      Eb5:1 r:3
      A4:1 r:1 D5:1 r:1
      Bb4:2 r:2
      G4:1 r:1 Bb4:1 r:1
      A4:2 r:2
      C#5:1 r:1 E5:1 r:1
      A4:1 r:3`) },
  boga: { key: ['A', 'minor'], bpm: 72, swing: .5, unit: .5, gain: 1, lead: ['piano2', 'vibes'], mix: { piano2: [.34, .12, .55], vibes: [.3, .15, .6], bass: [.6, 0, .05], tuba: [.5, 0, .22], kick: [.72, 0, .06], tom: [.5, -.1, .35], wood: [.34, .3, .5] },
    A: part('Am|Am|Dm|E7|Am|F|Dm E7|Am', `A4:.5 C5:.5 E5:1 D5:.5 C5:.5 B4:1
      A4:1 E4:1 A4:1 r:1
      D5:.5 F5:.5 A5:1 G5:.5 F5:.5 E5:1
      D5:.5 B4:.5 G#4:1 E4:1 r:1
      A4:.5 C5:.5 E5:1 A5:.5 G5:.5 E5:1
      F5:1 C5:1 A4:1 r:1
      D5:.5 F5:.5 D5:1 B4:.5 G#4:.5 B4:1
      A4:2 r:2`),
    B: part('C|G|Dm|Am|F|C|E7|E7', `E5:1 G5:.5 E5:.5 C5:1 r:1
      D5:1 G5:.5 D5:.5 B4:1 r:1
      F5:1 A5:.5 F5:.5 D5:1 r:1
      E5:1 C5:.5 A4:.5 E5:1 r:1
      F5:.5 F5:.5 A5:.5 F5:1 C5:.5 A4:1
      E5:.5 E5:.5 G5:.5 E5:1 C5:.5 G4:1
      G#4:.5 B4:.5 D5:.5 E5:.5 D5:1 B4:1
      E5:2 r:2`),
    C: part('Am|F|Dm|E7|Am|F|Dm|E7', `r:1 A4:.5 r:.5 E5:1 r:1
      r:1 A4:.5 r:.5 F5:1 r:1
      r:1 A4:.5 r:.5 D5:1 r:1
      r:1 G#4:.5 r:.5 B4:1 r:1
      r:.5 C5:.5 B4:.5 A4:1.5 r:1
      r:.5 C5:.5 A4:.5 F4:1.5 r:1
      r:.5 F4:.5 A4:.5 D5:1.5 r:1
      E5:.5 r:.5 G#4:.5 r:.5 B4:1 r:1`) },
  chismis: { key: ['G', 'minor'], bpm: 108, swing: .58, unit: .5, gain: 1, lead: ['marimba', 'vibes'], mix: { marimba: [.48, .15, .24], vibes: [.36, .15, .4], uke: [.42, -.25, .15], pop: [.6, 0, .03], shaker: [.16, .35, .1], wood: [.45, .3, .3], kick: [.5, 0, .02], snap: [.5, .1, .3] },
    A: part('Gm|Gm|D7|D7|Cm|Gm|D7|Gm', `G4:.5 r:.5 Bb4:.5 r:.5 D5:.5 C5:.5 Bb4:1
      A4:.5 Bb4:.5 G4:1 r:2
      F#4:.5 r:.5 A4:.5 r:.5 C5:.5 Bb4:.5 A4:1
      Bb4:.5 A4:.5 F#4:1 r:2
      C5:.5 r:.5 D5:.5 Eb5:.5 r:.5 D5:.5 C5:1
      Bb4:.5 r:.5 C5:.5 D5:1.5 r:1
      D5:.5 C5:.5 A4:.5 F#4:.5 A4:1 C5:1
      Bb4:.5 A4:.5 G4:1 r:2`),
    B: part('Eb|Bb|Cm|D7|Eb|Bb|Cm D7|Gm', `G5:1 Eb5:.5 G5:1 F5:.5 Eb5:1
      D5:1 Bb4:.5 D5:1.5 r:1
      Eb5:.5 D5:.5 C5:1 G4:.5 C5:.5 Eb5:1
      D5:1 F#5:1 A5:1 r:1
      G5:1 Eb5:.5 G5:1 Bb5:.5 G5:1
      F5:.5 D5:.5 Bb4:1 D5:1 r:1
      Eb5:.5 C5:.5 Eb5:1 D5:.5 C5:.5 A4:1
      G4:1 Bb4:.5 D5:.5 G5:1 r:1`),
    C: part('Gm|Gm|Cm|Cm|Gm|D7|D7|Gm', `r:1 D5:.5 r:.5 D5:.5 r:1.5
      r:1 Bb4:.5 A4:.5 G4:1 r:1
      r:1 Eb5:.5 r:.5 Eb5:.5 r:1.5
      r:1 D5:.5 C5:.5 G4:1 r:1
      Bb4:.5 r:.5 D5:.5 r:.5 G5:1 r:1
      F#5:.5 r:.5 D5:.5 r:.5 A4:1 r:1
      C5:.5 A4:.5 F#4:.5 A4:.5 C5:.5 D5:.5 F#5:1
      G5:1 r:3`) },
  bahala: { key: ['A', 'minor'], bpm: 92, swing: .5, unit: .5, gain: 1, lead: ['piano2', 'ep2'], mix: { piano2: [.34, .15, .45], ep2: [.32, .12, .45], mute: [.6, -.2, .18], tuba: [.62, 0, .1], kick: [.68, 0, .05], snap: [.4, .1, .45], wood: [.4, .32, .4], shaker: [.14, .35, .12] },
    A: part('Am|Am|Dm|Am|F|Am|E7|Am', `A4:.5 r:.5 A4:.5 C5:.5 r:.5 B4:.5 A4:1
      E5:.5 D5:.5 C5:.5 A4:1 r:1.5
      D5:.5 r:.5 D5:.5 F5:.5 r:.5 E5:.5 D5:1
      C5:.5 B4:.5 A4:1 r:2
      A4:.5 C5:.5 F5:1 E5:.5 C5:.5 A4:1
      E5:.5 r:.5 C5:.5 A4:1 r:1.5
      G#4:.5 B4:.5 D5:.5 E5:.5 r:.5 D5:.5 B4:1
      C5:.5 B4:.5 A4:1 r:2`),
    B: part('F|G|C|Am|Dm|Am|B7|E7', `F5:1 C5:.5 F5:1 G5:.5 A5:1
      G5:1 D5:.5 G5:1.5 r:1
      E5:.5 G5:.5 C5:1 E5:.5 D5:.5 C5:1
      A4:.5 C5:.5 E5:1 r:2
      D5:.5 F5:.5 A5:1 F5:.5 E5:.5 D5:1
      C5:.5 E5:.5 A5:1 E5:1 r:1
      D#5:.5 F#5:.5 A5:1 F#5:.5 D#5:.5 B4:1
      E5:1 G#4:.5 B4:.5 E4:1 r:1`),
    C: part('Am|F|Am|E7|Dm|Am|E7|Am', `r:1 E5:.5 r:.5 E5:.5 D5:.5 C5:1
      r:1 A4:.5 r:.5 C5:1 r:1
      r:1 E5:.5 r:.5 A5:.5 G5:.5 E5:1
      r:1 B4:.5 D5:.5 G#4:1 r:1
      r:1 F5:.5 r:.5 F5:.5 E5:.5 D5:1
      r:1 C5:.5 E5:.5 A4:1 r:1
      G#4:.5 r:.5 B4:.5 r:.5 E5:.5 r:.5 D5:1
      C5:.5 A4:1.5 r:2`) },
  karinderya: { key: ['D', 'major'], bpm: 102, swing: .56, unit: .5, gain: 1, lead: ['marimba', 'vibes'], mix: { marimba: [.5, .15, .28], vibes: [.36, .15, .4], uke: [.5, -.22, .15], pop: [.6, 0, .03], shaker: [.17, .35, .1], tom: [.45, .25, .2], wave: [.15, 0, 0] },
    A: part('D|G|D|A|Bm|G|A|D', `F#5:1 A5:.5 F#5:1 E5:.5 D5:1
      B4:.5 D5:1 B4:1.5 r:1
      A4:.5 D5:.5 F#5:1 E5:.5 D5:.5 F#5:1
      E5:2 C#5:.5 A4:.5 r:1
      D5:.5 F#5:1 B5:1 A5:.5 F#5:1
      G5:1 D5:.5 G5:1 F#5:.5 E5:1
      E5:.5 C#5:.5 E5:1 A5:.5 G5:.5 E5:1
      D5:2 r:2`),
    B: part('G|A|F#m|Bm|G|A|D|D7', `B4:.5 D5:.5 G5:1 F#5:.5 G5:.5 B5:1
      A5:1.5 E5:.5 C#5:2
      A4:.5 C#5:.5 F#5:1 E5:.5 F#5:.5 A5:1
      F#5:1.5 D5:.5 B4:2
      G5:.5 G5:.5 B5:1 A5:.5 G5:.5 D5:1
      E5:.5 E5:.5 A5:1 G5:.5 E5:.5 C#5:1
      D5:1 F#5:.5 A5:1.5 F#5:1
      D5:1 r:3`),
    C: part('Em|A|D|Bm|Em|A|D|A', `r:1 E5:.5 G5:.5 B5:1 G5:1
      A5:1 E5:2 r:1
      r:1 D5:.5 F#5:.5 A5:1 F#5:1
      B4:3 r:1
      E5:.5 G5:.5 E5:.5 B4:1 D5:.5 E5:1
      C#5:1 E5:1 A4:1 r:1
      F#5:.5 E5:.5 D5:.5 A4:1 D5:.5 F#5:1
      E5:1 C#5:1 A4:1 r:1`) },
  bayanihan: { key: ['G', 'major'], bpm: 76, swing: .5, unit: .5, gain: .8, lead: ['vibes', 'piano2'], mix: { vibes: [.26, .12, .4], piano2: [.22, .08, .4], uke: [.36, -.2, .25], bass: [.5, 0, .04] },
    A: part('G|C|G|D|Em|C|G D|G', `D4:1 G4:1 B4:2
      C5:2 B4:1 A4:1
      B4:3 r:1
      A4:2 F#4:1 r:1
      G4:1 B4:1 E5:2
      D5:2 C5:1 r:1
      B4:2 A4:2
      G4:3 r:1`),
    B: part('C|G|Am|D|C|G|Am D|G', `E5:2 D5:1 C5:1
      D5:2 B4:1 r:1
      C5:1 B4:1 A4:2
      D4:1 F#4:1 A4:1 r:1
      E5:2 G5:1 r:1
      D5:2 B4:1 r:1
      C5:2 A4:2
      G4:3 r:1`),
    C: part('Em|C|G|D|Em|C|D|D', `r:1 B4:1 E4:1 r:1
      r:1 C5:1 G4:1 r:1
      r:1 B4:1 D5:1 r:1
      A4:3 r:1
      r:1 E5:1 B4:1 r:1
      r:1 C5:1 E5:1 r:1
      D5:2 A4:2
      F#4:3 r:1`) },
  kariton: { key: ['D', 'major'], bpm: 84, swing: .5, unit: .5, gain: .8, lead: ['vibes', 'piano2'], mix: { vibes: [.26, .12, .4], piano2: [.22, .08, .4], uke: [.36, -.2, .25], bass: [.5, 0, .04] },
    A: part('D|Bm|G|A|D|Bm|G A|D', `F#4:2 A4:1 r:1
      B4:2 A4:1 r:1
      G4:2 B4:1 r:1
      A4:3 r:1
      F#4:2 A4:1 r:1
      D5:2 B4:1 r:1
      B4:2 A4:2
      F#4:3 r:1`),
    B: part('G|D|Em|A|G|D|Em A|D', `B4:2 D5:1 r:1
      A4:3 r:1
      G4:2 B4:1 r:1
      A4:3 r:1
      B4:2 G4:1 r:1
      A4:2 F#4:1 r:1
      G4:2 E4:2
      D4:3 r:1`),
    C: part('Bm|G|D|A|Bm|G|A|A', `r:1 F#4:1 B4:1 r:1
      r:1 G4:1 B4:1 r:1
      r:1 A4:1 F#4:1 r:1
      E4:3 r:1
      r:1 B4:1 D5:1 r:1
      r:1 B4:1 G4:1 r:1
      A4:2 C#5:1 r:1
      A4:3 r:1`) },
  linis: { key: ['G', 'major'], bpm: 72, swing: .5, unit: .5, gain: .9, lead: ['vibes', 'piano2'], mix: { vibes: [.3, .12, .4], piano2: [.26, .08, .4], uke: [.36, -.2, .25], bass: [.5, 0, .04] },
    A: part('G|Em|C|D|G|Em|C D|G', `D5:2 B4:1 r:1
      G4:2 B4:1 r:1
      E5:2 D5:1 C5:1
      A4:3 r:1
      B4:2 D5:1 r:1
      G5:2 E5:1 r:1
      C5:1 E5:1 D5:1 A4:1
      G4:3 r:1`),
    B: part('C|G|Am|D|C|G|Am D|G', `E5:2 G5:1 r:1
      D5:3 r:1
      C5:2 E5:1 r:1
      A4:3 r:1
      E5:2 C5:1 r:1
      B4:2 D5:1 r:1
      C5:2 A4:2
      G4:3 r:1`),
    C: part('Em|C|G|D|Em|C|D|D', `r:1 B4:1 G4:1 r:1
      r:1 C5:1 E5:1 r:1
      r:1 D5:1 B4:1 r:1
      A4:3 r:1
      r:1 G4:1 B4:1 r:1
      r:1 E5:1 C5:1 r:1
      A4:2 D5:1 r:1
      A4:3 r:1`) },
  golf: { key: ['C', 'major'], bpm: 88, swing: .56, unit: .5, gain: 1, lead: ['marimba', 'vibes'], mix: { marimba: [.44, .12, .25], vibes: [.32, .15, .35], uke: [.5, -.22, .15], bass: [.56, 0, .02], shaker: [.14, .32, .08], wood: [.3, -.3, .2] },
    A: part('C|Am|F|G|C|Am|Dm G|C', `G4:1 E4:.5 G4:.5 C5:1 r:1
      A4:1 C5:.5 A4:.5 E4:1 r:1
      F4:.5 A4:.5 C5:1 A4:1 F4:1
      G4:1.5 A4:.5 B4:1 r:1
      C5:1 G4:.5 E4:.5 G4:1 r:1
      A4:.5 B4:.5 C5:1 E5:1 r:1
      D5:1 C5:.5 A4:.5 B4:1 G4:1
      C5:2 r:2`),
    B: part('F|C|G|Am|F|C|Dm|G', `A4:1 C5:1 F5:1 r:1
      E5:1 C5:.5 G4:.5 C5:1 r:1
      D5:1 B4:.5 D5:.5 G5:1 r:1
      E5:1.5 C5:.5 A4:1 r:1
      F5:1 E5:.5 C5:.5 A4:1 r:1
      G4:.5 C5:.5 E5:1 C5:1 r:1
      D5:1 F5:.5 E5:.5 D5:1 A4:1
      B4:1.5 A4:.5 G4:1 r:1`),
    C: part('Am|Em|F|C|Dm|Am|F|G', `r:1 C5:1 E5:1 r:1
      r:1 B4:1 G4:1 r:1
      r:1 A4:1 C5:.5 A4:.5 F4:1
      G4:2 r:2
      r:1 F4:1 A4:1 r:1
      r:1 E4:1 A4:.5 C5:.5 r:1
      C5:1 A4:1 F4:1 A4:1
      G4:2 r:2`) },
  perya: { key: ['G', 'major'], bpm: 118, swing: .5, unit: .5, gain: .9, lead: ['marimba', 'piano2'], mix: { marimba: [.46, .15, .25], piano2: [.34, .1, .25], uke: [.4, -.22, .15], tuba: [.62, 0, .06], kick: [.5, 0, .03], snare: [.34, .1, .12], wood: [.26, .35, .2] },
    A: part('G|G|C|G|Am|D7|G Em|A7 D7', `D5:.5 G5:.5 B5:1 G5:.5 B5:.5 A5:1
      G5:.5 F#5:.5 G5:1 D5:2
      E5:.5 G5:.5 C6:1 B5:.5 A5:.5 G5:1
      B5:1 D5:1 G5:2
      C5:.5 E5:.5 A5:1 G5:.5 E5:.5 C5:1
      D5:.5 F#5:.5 A5:1 C6:1 A5:1
      B5:.5 A5:.5 G5:1 E5:1 G5:1
      C#5:.5 E5:.5 G5:1 F#5:1 r:1`),
    B: part('C|D7|Bm|Em|C|D7|G|G7', `E5:1 G5:.5 E5:.5 C5:1 E5:1
      F#5:1 A5:.5 F#5:.5 D5:2
      B4:.5 D5:.5 F#5:1 A5:1 F#5:1
      G5:1.5 E5:.5 B4:2
      C5:.5 E5:.5 G5:1 A5:.5 G5:.5 E5:1
      D5:.5 E5:.5 F#5:1 A5:1 F#5:1
      G5:1 B5:.5 A5:.5 G5:1 D5:1
      F5:1 D5:1 B4:1 r:1`),
    C: part('Em|Bm|C|G|Am|G|A7|D7', `r:1 B4:.5 E5:.5 G5:1 E5:1
      F#5:1.5 D5:.5 B4:1 r:1
      r:1 C5:.5 E5:.5 G5:1 E5:1
      D5:3 r:1
      A4:.5 C5:.5 E5:1 A5:1 G5:1
      B5:1 G5:1 D5:1 r:1
      C#5:.5 E5:.5 A5:1 G5:1 E5:1
      F#5:1 A5:1 D5:1 r:1`) },
};
for (const [id, s] of Object.entries(SONGS)) { s.id = id; s.scale = new Set(SCALE[s.key[1]].map(i => (pc(s.key[0]) + i) % 12)); }
const FORM = [['A', 0], ['B', 0], ['A', 1], ['C', 0], ['B', 1], ['A', 2]]; // 48 bars; the number says which repeat it is
export const BARS = FORM.length * 8;

// One bar as a list of { inst, t (beats), m, d (beats), v, lead }. Chance is seeded by the bar, so a later round differs a little but every render agrees.
export function songBar(id, n) {
  const s = SONGS[id], [sec, rep] = FORM[Math.floor(n / 8) % FORM.length], i = n % 8, P = s[sec], out = [], r = dice(n * 7919 + id.length * 131);
  const nextSec = FORM[Math.floor((n + 1) / 8) % FORM.length][0], c = P.chords[i][0], c2 = P.chords[i].at(-1), pair = s.unit * 2;
  const warp = t => { const b = Math.floor(t / pair + 1e-9), x = t / pair - b; return (b + (x < .5 ? x * 2 * s.swing : s.swing + (x - .5) * 2 * (1 - s.swing))) * pair; };
  const a = (inst, t, m, d, v, lead) => out.push({ inst, t: warp(t), m, d, v: v * (.9 + r() * .2), late: r() * .009, lead: !!lead });
  BAND[id](a, { c, c2, next: s[nextSec].chords[(n + 1) % 8][0], i, sec, rep, r, scale: s.scale });
  let t = 0; const inst = s.lead[rep === 1 ? 1 : 0], step = (m, k) => { do m += k; while (!s.scale.has(m % 12)); return m; };
  for (const { m, d } of P.tune[i]) {
    if (m != null) {
      const here = P.chords[i][t >= 2 ? P.chords[i].length - 1 : 0], near = step(m, r() < .5 ? 1 : -1);
      if (rep && d >= 1 && d <= 1.5 && r() < .35 && here.pcs.every(p => (p - near % 12 + 13) % 12 && (p - near % 12 + 11) % 12)) { a(inst, t, m, d / 2, .8, 1); a(inst, t + d / 2, near, d / 2, .6, 1); } // a small turn, only where it does not rub against the chord
      else a(inst, t, m, d, t % 1 ? .78 : .92, 1);
    }
    t += d;
  }
  return out;
}

/* ---------- instruments: every note is worked out once, kept, and replayed. Light on phones. ---------- */
export const RATE = 22050;
// Partials: [times the pitch, loudness, seconds until it has faded to a third].
const ring = (secs, partials, { attack = .004, knock = 0 } = {}) => (m, rnd) => {
  const f = hz(m), n = Math.floor(secs * RATE), d = new Float32Array(n);
  for (const [ratio, amp, tau] of partials) {
    const w = 2 * Math.PI * f * ratio / RATE; if (w > 2.4) continue;
    const k = 2 * Math.cos(w), fade = Math.exp(-1 / (tau * RATE)); let y1 = 0, y2 = -Math.sin(w), e = amp;
    for (let i = 0; i < n; i++) { d[i] += y1 * e; e *= fade; const y = k * y1 - y2; y2 = y1; y1 = y; }
  }
  if (knock) { let s = 0; for (let i = 0; i < RATE * .03; i++) { s += (rnd() * 2 - 1 - s) * .25; d[i] += s * knock * (1 - i / (RATE * .03)); } }
  return soft(d, attack);
};
const soft = (d, attack = .003, end = .03) => { const a = Math.ceil(attack * RATE), z = Math.ceil(end * RATE), n = d.length; for (let i = 0; i < a; i++) d[i] *= .5 - .5 * Math.cos(Math.PI * i / a); for (let i = 0; i < z; i++) d[n - 1 - i] *= i / z; return d; };
const even = d => { let top = 0; for (const x of d) top = Math.max(top, Math.abs(x)); for (let i = 0; i < d.length; i++) d[i] *= .9 / top; return d; }; // same peak for every noise and string
const epiano = bite => m => { const w = 2 * Math.PI * hz(m) / RATE, n = Math.floor(2.4 * RATE), d = new Float32Array(n); for (let i = 0; i < n; i++) { const t = i / RATE; d[i] = Math.sin(w * i + bite * Math.exp(-t * 3.5) * Math.sin(w * i)) * Math.exp(-t / .95) * .8 + Math.sin(w * 4 * i) * .05 * bite * Math.exp(-t * 14); } return soft(d, .006); };
// A plucked string: noise going round in a loop that dulls it a little every time.
const string = (secs, dull, damp) => (m, rnd) => {
  const period = RATE / hz(m), size = Math.floor(period - .5), frac = period - .5 - size, n = Math.floor(secs * RATE), d = new Float32Array(n), ex = new Float32Array(size); let s = 0, mean = 0;
  for (let i = 0; i < size; i++) { s += (rnd() * 2 - 1 - s) * dull; ex[i] = s; mean += s / size; } let top = 0; for (let i = 0; i < size; i++) top = Math.max(top, Math.abs(ex[i] -= mean));
  for (let i = 0; i < n; i++) { const a = i - size, at = k => (k < 0 ? 0 : d[k]), tap = at(a) * (1 - frac) + at(a - 1) * frac, tap2 = at(a - 1) * (1 - frac) + at(a - 2) * frac; d[i] = (i < size ? ex[i] / top * .7 : 0) + (i >= size ? (tap + tap2) * .5 * damp : 0); }
  return soft(even(d), .003);
};
// Noise through a gentle band: low and high are 0..1 smoothing amounts, tau how fast it fades.
const puff = (secs, tau, low, high, attack = .003, shape) => (m, rnd) => { const n = Math.floor(secs * RATE), d = new Float32Array(n); let a = 0, b = 0, c = 0; for (let i = 0; i < n; i++) { const x = rnd() * 2 - 1; a += (x - a) * low; b += (a - b) * low; c += (b - c) * high; const t = i / RATE; d[i] = (b - c) * (shape ? shape(t / secs) : Math.exp(-t / tau)); } return soft(even(d), attack); };
const drum = (from, to, drop, tau, secs) => () => { const n = Math.floor(secs * RATE), d = new Float32Array(n); let p = 0; for (let i = 0; i < n; i++) { const t = i / RATE; p += 2 * Math.PI * (to + (from - to) * Math.exp(-t / drop)) / RATE; d[i] = Math.sin(p) * Math.exp(-t / tau); } return soft(d, .004); };
const PIANO = [[1, .6, .7], [2.001, .28, .45], [3.004, .14, .3], [4.01, .07, .2], [5.02, .035, .14]];
export const VOICES = {
  ep: epiano(.9), ep2: epiano(1.5), vibes: ring(2.6, [[1, .75, 1], [4, .12, .22], [9.9, .02, .05]], { attack: .005 }),
  marimba: ring(1.2, [[1, .85, .3], [3.93, .16, .07], [9.6, .04, .025]], { attack: .003, knock: .1 }), piano: ring(1.8, PIANO, { attack: .005, knock: .05 }), piano2: ring(2, [[.9985, .28, .6], ...PIANO], { attack: .004, knock: .06 }),
  uke: string(1.1, .45, .992), mute: string(.35, .35, .95),
  bass: ring(1.8, [[1, .85, .7], [2, .22, .3], [3, .07, .12]], { attack: .008 }), upright: ring(1.6, [[1, .8, .5], [2, .32, .28], [3, .14, .15], [4, .06, .08]], { attack: .007, knock: .12 }), pop: ring(1, [[1, .85, .35], [2, .25, .16], [3, .1, .07]], { attack: .005 }),
  funk: ring(.9, [[1, .7, .4], [2, .35, .2], [3, .22, .1], [4, .12, .06], [5, .07, .04]], { attack: .005, knock: .08 }), tuba: ring(1, [[1, .8, .4], [2, .3, .25], [3, .12, .14]], { attack: .012 }),
  wood: ring(.3, [[1, .7, .04], [2.7, .2, .015]], { attack: .002 }), tom: ring(.5, [[1, .8, .14], [1.5, .2, .06]], { attack: .003, knock: .1 }), kick: drum(110, 46, .035, .13, .5),
  snare: puff(.25, .06, .45, .06), clap: puff(.22, .045, .5, .16, .004), snap: puff(.14, .022, .55, .22, .002), hat: puff(.09, .02, .95, .6, .002), shaker: puff(.12, .03, .9, .45, .02), ride: puff(.4, .11, .9, .5, .002), brush: puff(.5, 0, .6, .15, .06, x => Math.sin(Math.PI * Math.min(1, x * 1.6 + .02)) ** 2 * (x < .6 ? 1 : 0)),
  wave: puff(9, 0, .13, .008, .5, x => Math.sin(Math.PI * x ** .7) ** 2 * 2.2),
};

/* ---------- playing ---------- */
export class Player {
  // out: where the music goes. room: a reverb input. from: which bar to start at.
  constructor(ctx, out, room, id, { calm = false, from = 0 } = {}) {
    Object.assign(this, { ctx, id, bar: from, song: SONGS[id], notes: new Map(), strips: {} });
    this.next = ctx.currentTime + .08; this.rnd = dice(77);
    this.fade = ctx.createGain(); this.fade.gain.value = 0; this.level = ctx.createGain(); this.dark = ctx.createBiquadFilter(); this.dark.type = 'lowpass'; this.dark.Q.value = .4;
    this.top = ctx.createGain(); this.send = ctx.createGain(); this.dark.connect(this.level).connect(this.fade).connect(out); this.top.connect(this.dark); this.send.connect(room); this.roomLevel = this.send.gain;
    this.setCalm(calm, true); this.fadeTo(1);
  }
  // Softer and duller while a game is being played: the melody steps back, the beat stays.
  setCalm(calm, now) {
    if (this.calm === calm) return; this.calm = calm; const t = this.ctx.currentTime, go = (p, v) => (now ? p.value = v : (p.cancelScheduledValues(t), p.setTargetAtTime(v, t, .6)));
    go(this.level.gain, this.song.gain * (calm ? .6 : 1)); go(this.dark.frequency, calm ? 2400 : 5200); go(this.top.gain, calm ? .62 : 1);
  }
  fadeTo(v, secs = 1.5) { const t = this.ctx.currentTime; for (const [p, x] of [[this.fade.gain, v], [this.roomLevel, v * .8]]) { p.cancelScheduledValues(t); p.setTargetAtTime(x, t, secs / 4); } }
  strip(inst, lead) {
    return this.strips[inst] ??= (() => { const [vol, pan, wet] = this.song.mix[inst], c = this.ctx, g = c.createGain(), p = c.createStereoPanner(), w = c.createGain(); g.gain.value = vol; p.pan.value = pan; w.gain.value = wet; g.connect(p).connect(lead ? this.top : this.dark); p.connect(w).connect(this.send); return g; })();
  }
  sound(inst, m) {
    const key = inst + m; let b = this.notes.get(key);
    if (!b) { const d = VOICES[inst](m, this.rnd); b = this.ctx.createBuffer(1, d.length, RATE); b.copyToChannel(d, 0); this.notes.set(key, b); }
    return b;
  }
  // Put every bar that starts before "until" on the clock. If a sleeping tab made us late, carry on from now instead of catching up in a burst.
  tick(until = this.ctx.currentTime + 1.6) {
    const c = this.ctx, beat = 60 / this.song.bpm; if (this.next < c.currentTime + .02) this.next = c.currentTime + .08;
    while (this.next < until) {
      for (const e of songBar(this.id, this.bar)) {
        const t = this.next + e.t * beat + e.late, b = this.sound(e.inst, e.m), s = c.createBufferSource(), g = c.createGain(), len = e.d * beat, pitched = e.m && !['wood', 'tom'].includes(e.inst);
        s.buffer = b; g.gain.setValueAtTime(e.v, t); if (pitched && len < b.duration) g.gain.setTargetAtTime(0, t + len, .07); s.connect(g).connect(this.strip(e.inst, e.lead)); s.start(t); if (pitched) s.stop(t + Math.min(b.duration, len + .6));
      }
      this.bar++; this.next += 4 * beat;
    }
  }
  stop(secs = 1.5) { this.fadeTo(0, secs); setTimeout(() => { this.fade.disconnect(); this.send.disconnect(); this.notes.clear(); }, secs * 1000 * 2); }
}

// A small warm room, made of fading noise.
export function makeRoom(ctx) {
  const n = Math.floor(ctx.sampleRate * 1.7), b = ctx.createBuffer(2, n, ctx.sampleRate), v = ctx.createConvolver(), r = dice(5);
  for (let ch = 0; ch < 2; ch++) { const d = b.getChannelData(ch); let s = 0; for (let i = 0; i < n; i++) { const x = i / n; s += (r() * 2 - 1 - s) * (.55 - .45 * x); d[i] = s * (1 - x) ** 3 * Math.min(1, i / 400); } }
  v.buffer = b; return v;
}

// The band leader: one tune at a time, cross-fading when the place changes.
// It has its own small room, and stays the same however tense a game gets: Nathan found a band that grows with the heat too much.
export function createMusic(ctx, out) {
  const room = makeRoom(ctx); room.connect(out);
  let now = null, want = null, timer = null; const left = {};
  const tick = () => now?.tick();
  const start = () => { now = new Player(ctx, out, room, want.id, { calm: want.calm, from: left[want.id] || 0 }); tick(); timer ??= setInterval(tick, 200); };
  const stop = secs => { if (!now) return; left[now.id] = now.bar; now.stop(secs); now = null; clearInterval(timer); timer = null; };
  return {
    play(id, calm) { // after a pause the same tune picks up where it was
      const was = want?.id; want = { id: SONGS[id] ? id : 'home', calm }; if (now?.id === want.id) return now.setCalm(calm);
      stop(); if (was !== want.id) left[want.id] = 0; start();
    },
    pause: () => stop(.4), heat() {}, pace() {},
    get playing() { return now ? now.id : ''; }, get bar() { return now ? now.bar : -1; },
  };
}
