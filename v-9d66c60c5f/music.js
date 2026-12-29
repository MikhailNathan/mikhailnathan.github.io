// Background music: eleven original tunes, written below as notes and played live. No sound files.
// songBar() says which notes a bar has (plain data), VOICES says what an instrument sounds like, Player puts them on the clock.
// Five of them (Bolero, Boga, Bahala Na, Kuyog, Perya) are written in layers: the band grows with the heat that the game sends.
import { Pen, dice, seedOf, loudness, peak, BELL, GONG, PLATE, BAR, WOOD, BAMBOO, SKIN } from './synth.js';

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

/* ---------- the tunes. Each section is 8 bars: chords, then the melody as note:beats ("r" rests). ---------- */
const part = (chords, tune) => ({ chords: chords.split('|').map(b => b.trim().split(/\s+/).map(chord)), tune: tune.trim().split('\n').map(b => b.trim().split(/\s+/).map(x => { const [n, d] = x.split(':'); return { m: n === 'r' ? null : midi(n), d: +d }; })) });

// What the band plays under the melody. "a" adds a note: instrument, beat, pitch, beats, loudness, layer (see LAYERS).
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
  kuyog(a, { c, c2, i, sec, r, rep }) { // the night itself: a low drone, a gong far away, somebody humming. The drums come when they come
    const low = above(c.root, 26), v = voicing(c, 50), even = i % 2 === 0; if (even) a('drone', 0, low + 12, 7.9, .7); a('sub', 0, 0, 1, .5); if (i % 4 === 0) a('agung', 0, low + 12, 4, .7); if (i % 4 === 2) a('agung', 2, low + 19, 4, .3);
    if (i % 4 === 1) a('choir', 0, above(c.deg(2), 55), 6, .4, 'soft'); if (r() < .4) a('rattle', 1 + r() * 2, 0, 1, .3, 'soft'); if (r() < .3) a('kul', 2.5, above(c.deg(1), 74), 2, .18, 'soft');
    for (const [t, m, l] of [[0, 33, .8], [1.5, 40, .4], [2, 33, .65], [3, 40, .45], ...(i % 2 ? [[3.5, 43, .4], [3.75, 43, .3]] : [])]) a('big', t, m, 1, l, 1); a('bow', 0, low + 12, 3.9, .5, 1);
    for (let t = 0; t < 4; t += .5) { a('tom', t, t % 1.5 ? 45 : 41, 1, t % 1.5 ? .28 : .5, 2); a('motor', t, t % 1.5 ? low + 12 : low + 24, .3, t % 1.5 ? .3 : .45, 2); } for (const m of v.slice(0, 2)) a('trem', 0, m + 12, 3.9, .38, 2); for (const t of [1, 3]) a('rattle', t, 0, 1, .4, 2);
    for (let t = 0; t < 4; t += .25) a('tom', t, 48 + (t * 4 % 3 === 0 ? 0 : 4), 1, t * 4 % 3 === 0 ? .5 : .24, 3); a('bras', 0, low + 12, 1.4, .8, 3); a('bras', 0, low + 13, 1.4, .4, 3); a('bras', 2.5, (c2 !== c ? above(c2.root, 26) : low) + 12, 1.3, .7, 3); for (const m of v) a('choir', 0, m + 12, 3.9, .4, 3); if (even) a('agung', 0, low + 24, 3, .5, 3);
  },
  boga(a, { c, c2, i, sec, r, rep }) { // a clock, a heart, a bow on a low string, and a lot of nothing: everyone holds their breath
    const low = above(c.root, 28), high = above(c.deg(1), 57), even = i % 2 === 0; a('sub', 0, 0, 1, .8); a('sub', .4, 0, 1, .45); if (even) a('bow', 0, low + 12, 7.6 / 1.5, .55); a('clock', 0, 86, 1, .5); a('clock', 2, 82, 1, .4);
    if (i % 4 === 0) a('iron', 0, 45, 1, .3, 'soft'); if (i % 4 === 3) a('choir', 0, above(c.deg(2), 52), 3.8, .3, 'soft');
    a('clock', 1, 82, 1, .4, 1); a('clock', 3, 82, 1, .4, 1); a('bass', 0, low, 1.8, .7, 1); a('bass', 2.5, c2 !== c ? above(c2.root, 28) : low + (i % 4 === 3 ? 1 : 0), 1.2, .5, 1); a('sub', 2, 0, 1, .7, 1); a('sub', 2.4, 0, 1, .4, 1); if (i % 4 === 2) a('iron', 3, 50, 1, .35, 1);
    for (let t = 0; t < 4; t += .5) { a('tom', t, t % 1 ? 36 : 33, 1, .4 + r() * .1 + (t === 0) * .2, 2); if (t % 1) a('clock', t, 90, 1, .34, 2); } a('bow', 0, high, 3.9, .4, 2); a('bow', 0, low + 19, 3.9, .3, 2); if (even) a('agung', 0, low + 12, 4, .5, 2);
    a('trem', 0, above(c.root, 69), 4, .4, 3); a('trem', 0, above(c.root, 69) + 1, 4, .3, 3); for (let t = 0; t < 4; t += .25) a('tom', t, 38, 1, .16 + (t % 1) * .2 + r() * .06, 3); for (const t of [1, 3]) { a('sub', t, 0, 1, .8, 3); a('sub', t + .3, 0, 1, .5, 3); } if (rep && !even) a('bras', 2, low + 12, 2, .4, 3);
  },
  chismis(a, { c, c2, i, sec, r, rep }) { // tiptoeing around, listening at doors
    const v = voicing(c, 55), w = voicing(c2, 55), root = above(c.root, 36), five = above(c.deg(2), 36), hush = sec === 'C';
    a('pop', 0, root, .35, .85); a('pop', 1, five, .3, .6); a('pop', 2, above(c2.root, 36), .35, .8); a('pop', 3, above(c2.deg(2), 36), .3, .6);
    for (const t of hush ? [1.5] : [.5, 1.5]) for (const m of v) a('uke', t, m, .2, .36); for (const t of hush ? [3.5] : [2.5, 3.5]) for (const m of w) a('uke', t, m, .2, .36);
    if (!hush) { a('kick', 0, 0, 1, .6); a('kick', 2, 0, 1, .5); } a('snap', 1, 0, 1, .4); a('snap', 3, 0, 1, .45); for (let t = .5; t < 4; t++) a('shaker', t, 0, 1, .4); if (rep || r() < .3) a('wood', i % 2 ? 3.5 : 1.5, i % 2 ? 79 : 74, 1, .28);
  },
  bluff(a, { c, c2, next, i, sec, r, scale, rep }) { // a bar after midnight: bass and brushes, a muted trumpet, and a drummer who gets nervous
    const v = voicing(c, 53), w = voicing(c2, 53), low = above(c.root, 33), walk = (goal) => { const o = [1, 2, -1, -2].map(k => goal + k).filter(m => scale.has((m % 12 + 12) % 12)); return o[Math.floor(r() * o.length)]; };
    const to = above(next.root, 33), line = c2 === c ? [low, above(c.deg(1), 33), above(c.deg(2), 33), walk(to)] : [low, above(c.deg(2), 33), above(c2.root, 33), walk(to)];
    line.forEach((m, t) => a('upright', t, m, .95, t % 2 ? .78 : .92)); if (r() < .35) a('upright', 3.5, line[3], .3, .4); if (sec === 'C' && r() < .6) a('upright', 2.5, line[2], .3, .4);
    const [x, y] = [[.5, 2.5], [0, 1.5], [1.5, 3.5], [.5, 3]][Math.floor(r() * 4)]; for (const m of v) a('piano', x, m, .7 + r() * .8, .4); for (const m of w) a('piano', y, m, .5, .32); if (rep) for (const m of v.slice(-2)) a('ep', 0, m + 12, 3.4, .22);
    for (const [t, l] of [[0, .42], [1, .5], [1.5, .3], [2, .42], [3, .5], [3.5, .3]]) a('ride', t, 0, 1, l); a('brush', 0, 0, 1, .5); a('brush', 2, 0, 1, .5); a('kick', 0, 0, 1, .3); if (i === 0) a('ride', 0, 0, 1, .7);
    for (const t of [1, 3]) a('foot', t, 0, 1, .6, 1); for (const t of [.75, 1.5, 2.75, 3.5]) if (r() < .5) a('tap', t, 0, 1, .25 + r() * .25, 1); a('clar', 0, above(c.deg(1), 57), c2 === c ? 3.6 : 1.8, .42, 1); if (c2 !== c) a('clar', 2, above(c2.deg(1), 57), 1.7, .42, 1); else if (i % 2) a('clar', 2, above(c.pcs.at(-1), 62), 1.7, .34, 1);
    for (const m of v) a('vibes', 0, m + 12, 3.8, .3, 2); for (let t = 0; t < 4; t += .5) a('tom', t, t % 1 ? 38 : 41, 1, .26 + r() * .1, 2); for (let t = .5; t < 4; t++) a('upright', t, low, .4, .5, 2);
    for (let t = 0; t < 4; t += .25) a('tap', t, 0, 1, .28 + t * .09 + r() * .1, 3); a('piano', 0, low, 2, .8, 3); a('piano', 0, low + 1, 2, .42, 3); a('piano', 2, low, 2, .7, 3); a('trem', 0, above(c.root, 62) + 1, 3.8, .3, 3);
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
  bahala(a, { c, c2, i, sec, r, rep }) { // an old shed at night: a motor that never quite dies, a press, scrap that rings like a gong
    const low = above(c.root, 28), low2 = c2 !== c ? above(c2.root, 28) : low, hush = sec === 'C'; [0, .75, 1.5, 2, 2.75, 3.5].forEach((t, k) => a('motor', t, (t < 2 ? low : low2) + (k % 3 === 1 ? 12 : 0), .5, k % 3 ? .55 : .85)); for (let t = 0; t < 4; t += .5) a('gear', t, 0, 1, t % 1 ? .3 : .5);
    a('press', 0, 0, 1, hush ? .5 : .75); if (i % 2) a('anvil', 3, 69, 1, .25); if (i % 4 === 0) a('drone', 0, low + 12, 8, .45, 'soft');
    if (!hush) a('press', 2, 0, 1, .55, 1); for (const t of [1, 3]) a('anvil', t, 64, 1, .4 + r() * .1, 1); for (let t = .25; t < 4; t += .5) a('gear', t, 0, 1, .2 + r() * .15, 1); for (const [t, k] of [[.5, 0], [1.25, 2], [1.75, 1], [2.5, 0], [3.25, 2]]) if (rep || r() < .7) a('kubing', t, above((t < 2 ? c : c2).deg(k), 62), .4, .45, 1);
    a('bras', 0, low + 12, 1.8, .6, 2); a('bras', 2, low2 + 12, 1.8, .6, 2); a('bras', 0, above(c.deg(2), 40), 3.6, .4, 2); for (const [t, m] of [[.5, 45], [1, 41], [1.75, 45], [2.5, 45], [3, 41], [3.5, 38], [3.75, 38]]) a('tom', t, m, 1, .45, 2); a('snare', 1, 0, 1, .4, 2); a('snare', 3, 0, 1, .45, 2);
    for (let t = 0; t < 4; t += .25) { a('anvil', t, t % 1 ? 76 : 71, 1, t % 1 ? .16 : .34, 3); a('motor', t, t % .5 ? low + 24 : low + 12, .2, .5, 3); } a('trem', 0, above(c.root, 64), 3.9, .4, 3); a('trem', 0, above(c.root, 64) + 1, 3.9, .3, 3); for (const t of [1, 3]) a('press', t, 0, 1, .6, 3); if (i % 4 === 3) for (let t = 2; t < 4; t += .25) a('snare', t, 0, 1, .15 + (t - 2) * .2, 3);
  },
  karinderya(a, { c, i, sec, r, rep }) {
    const v = voicing(c, 60), all = [...v, v[0] + 12], root = above(c.root, 38), five = above(c.deg(2), 38);
    for (const [t, up, l] of [[0, 0, .6], [1, 0, .45], [1.5, 1, .4], [2.5, 1, .45], [3, 0, .5], [3.5, 1, .38]]) (up ? [...all].reverse() : all).forEach((m, k) => a('uke', t + k * .022, m, up ? .3 : .6, l * (up && k > 2 ? .6 : 1)));
    a('pop', 0, root, .9, .8); a('pop', 2, five, .8, .65); if (r() < .5) a('pop', 3.5, root, .3, .5);
    for (let t = 0; t < 4; t += .5) a('shaker', t, 0, 1, t % 1 ? .42 : .25); if (sec !== 'C') { a('tom', 1.5, 55, 1, .4); a('tom', 3, 50, 1, .45); if (rep) a('tom', 3.5, 55, 1, .3); }
    if (i % 2 === 0) a('wave', r() * .6, 0, 8, .5 + r() * .4);
  },
  perya(a, { c, c2, i, sec, r, rep }) { // the town band and the children with their tins: proud, a little too loud, and faster when it matters
    const root = above(c.root, 34), five = above(c2.deg(2), 34), v = voicing(c, 55), w = voicing(c2, 55), soft = sec === 'C' && i < 4, third = (k, x) => above(x.deg(k), 62);
    a('tuba', 0, root, .8, .85); a('tuba', 2, five, .8, .72); if (i % 4 === 3) { a('tuba', 3, five + 2, .4, .5); a('tuba', 3.5, five + 4, .4, .5); } for (const [t, q] of [[1, v], [3, w]]) q.forEach((m, k) => a('gtr', t + k * .02, m, .4, .5)); if (rep) for (const m of v) a('gtr', 1.5, m, .3, .3);
    a('bdrum', 0, 0, 1, .7); a('bdrum', 2, 0, 1, .55); if (!soft) { a('snare', 1, 0, 1, .4); a('snare', 3, 0, 1, .46); a('snare', 2.5, 0, 1, .2); a('snare', 2.75, 0, 1, .16); if (i % 4 === 3) for (const t of [3.25, 3.5, 3.75]) a('snare', t, 0, 1, .28); } if (i === 0) a('crash', 0, 0, 1, .4);
    for (let t = 0; t < 4; t += .5) a('tansan', t, 0, 1, t % 1 ? .55 : .3, 1); for (const [t, m, l] of [[0, 72, .4], [.75, 76, .5], [1.5, 72, .45], [2.25, 76, .35], [2.5, 76, .5], [3.5, 72, .4]]) a('lata', t, m, 1, l, 1); for (const [t, m] of [[.5, 50], [1.25, 50], [1.75, 45], [2.5, 50], [3.25, 45], [3.5, 45]]) a('tom', t, m, 1, .42, 1);
    if (i % 2 === 0) { a('tpt', 0, third(1, c), .3, .5, 2); a('tpt', .5, third(1, c), .25, .4, 2); a('tpt', 1, third(2, c), 1.2, .55, 2); a('tbn', 0, third(0, c) - 12, 1.8, .5, 2); a('tbn', 2, third(1, c2) - 12, 1.6, .5, 2); } else { a('tpt', 1.5, third(2, c), .25, .45, 2); a('tpt', 2, third(1, c2), 1.6, .55, 2); a('tbn', 0, third(2, c) - 12, 1.8, .5, 2); a('tbn', 2, third(0, c2) - 12, 1.6, .5, 2); } if (i % 4 === 0) a('crash', 0, 0, 1, .55, 2); a('bdrum', 1.5, 0, 1, .5, 2); a('bdrum', 3.5, 0, 1, .4, 2);
    for (let t = 0; t < 4; t += .25) a('snare', t, 0, 1, t % 1 ? .2 + r() * .08 : .4, 3); for (const t of [1, 3]) a('tuba', t, t < 2 ? five : root, .4, .6, 3); for (const m of w) a('tpt', 3, m + 12, .8, .3, 3); for (let t = .5; t < 4; t++) a('lyra', t, above(c.deg(2), 79), .4, .3, 3);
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
  bluff: { key: ['D', 'minor'], bpm: 72, swing: .64, unit: .5, gain: .9, layered: true, lead: ['horn', 'piano2'], mix: { horn: [.4, .14, .5], piano2: [.24, .2, .4], ep: [.3, .3, .4], piano: [.34, -.28, .28], upright: [.66, 0, .06], ride: [.48, .34, .25], brush: [.2, .1, .3], kick: [.5, 0, .05], foot: [.3, .3, .1], tap: [.5, .12, .22], clar: [.3, -.4, .45], vibes: [.3, .4, .5], tom: [.5, -.2, .3], trem: [.32, .2, .6] },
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
  kuyog: { key: ['D', 'minor'], bpm: 84, swing: .5, unit: .5, gain: 1.05, layered: true, lead: ['moan', 'kul'], mix: { moan: [.32, .25, .95], kul: [.26, -.3, .8], drone: [.5, 0, .15], sub: [.6, 0, .05], agung: [.42, -.1, .5], choir: [.44, .3, .9], rattle: [.45, .45, .6], big: [.62, 0, .22], bow: [.36, -.15, .25], tom: [.42, .15, .28], motor: [.42, -.1, .12], trem: [.46, .2, .5], bras: [.42, 0, .3] },
    A: part('Dm|Dm|Eb|Dm|Gm|Dm|A7|Dm', `D5:3 r:1
      r:4
      Eb5:2 D5:2
      r:4
      G4:3 F4:1
      D4:3 r:1
      C#5:2 E5:2
      D5:3 r:1`),
    B: part('Bb|A7|Bb|A7|Gm|Eb|A7|A7', `F5:2 D5:2
      C#5:3 r:1
      F5:2 G5:2
      E5:3 r:1
      D5:2 Bb4:2
      Eb5:3 D5:1
      C#5:2 A4:2
      r:4`),
    C: part('Dm|Eb|Dm|Eb|Gm|Dm|A7|A7', `r:4
      Bb4:2 r:2
      A4:3 r:1
      r:4
      G4:2 Bb4:2
      A4:3 r:1
      r:4
      C#5:3 r:1`) },
  boga: { key: ['A', 'minor'], bpm: 63, swing: .5, unit: .5, gain: 1.1, layered: true, lead: ['piano2', 'bow'], mix: { piano2: [.28, .12, .7], bow: [.36, -.15, .4], sub: [.7, 0, .06], clock: [.5, .32, .5], iron: [.46, -.25, .75], choir: [.32, .3, .9], bass: [.6, 0, .08], tom: [.46, -.1, .32], agung: [.36, 0, .5], trem: [.42, .2, .6], bras: [.55, 0, .4] },
    A: part('Am|Am|F|E7|Am|Dm|E7|Am', `A4:1 r:1 C5:2
      B4:1 A4:2 r:1
      F4:1 r:1 A4:2
      G#4:3 r:1
      E5:1 r:1 C5:2
      D5:1 r:1 F4:2
      E4:2 G#4:2
      A4:3 r:1`),
    B: part('F|C|Dm|E7|F|Am|B7|E7', `C5:3 A4:1
      G4:3 r:1
      F4:2 A4:2
      G#4:3 r:1
      C5:2 F5:2
      E5:3 r:1
      D#5:2 B4:2
      E4:3 r:1`),
    C: part('Am|F|Am|F|Dm|Am|E7|E7', `r:4
      A4:1 r:3
      r:2 E5:2
      F5:1 E5:2 r:1
      r:4
      E5:.5 r:.5 C5:1 r:2
      r:2 D5:2
      B4:1 G#4:2 r:1`) },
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
  bahala: { key: ['A', 'minor'], bpm: 96, swing: .5, unit: .5, gain: .95, layered: true, lead: ['kul', 'kubing'], mix: { kul: [.32, .18, .4], kubing: [.4, -.3, .3], motor: [.46, 0, .1], gear: [.5, .38, .25], press: [.6, 0, .25], anvil: [.5, -.35, .5], drone: [.34, 0, .2], bras: [.4, .1, .3], tom: [.44, -.15, .25], snare: [.6, .1, .4], trem: [.38, .2, .5] },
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
  perya: { key: ['G', 'major'], bpm: 118, swing: .5, unit: .5, gain: .82, layered: true, bold: true, lead: ['bandurya', 'tpt'], twin: ['lyra', 12, 1], mix: { bandurya: [.62, .16, .25], tpt: [.36, .25, .28], tbn: [.32, -.3, .25], lyra: [.13, .35, .35], gtr: [.62, -.25, .15], tuba: [.56, 0, .06], bdrum: [.6, 0, .08], snare: [.62, .1, .15], crash: [.3, -.2, .25], tansan: [.55, .42, .12], lata: [.52, -.4, .15], tom: [.38, .2, .15] },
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

// One bar as a list of { inst, t (beats), m, d (beats), v, layer }. Chance is seeded by the bar, so a later round differs a little but every render agrees.
export function songBar(id, n) {
  const s = SONGS[id], [sec, rep] = FORM[Math.floor(n / 8) % FORM.length], i = n % 8, P = s[sec], out = [], r = dice(n * 7919 + id.length * 131);
  const nextSec = FORM[Math.floor((n + 1) / 8) % FORM.length][0], c = P.chords[i][0], c2 = P.chords[i].at(-1), pair = s.unit * 2;
  const warp = t => { const b = Math.floor(t / pair + 1e-9), x = t / pair - b; return (b + (x < .5 ? x * 2 * s.swing : s.swing + (x - .5) * 2 * (1 - s.swing))) * pair; };
  const a = (inst, t, m, d, v, layer = 0) => out.push({ inst, t: warp(t), m, d, v: v * (.9 + r() * .2), late: r() * .009, layer }), top = !s.layered ? 'lead' : s.bold ? 0 : 'tune', sing = (t, m, d, v) => { a(inst, t, m, d, v, top); if (s.twin) a(s.twin[0], t, m + s.twin[1], d, v, s.twin[2]); };
  BAND[id](a, { c, c2, next: s[nextSec].chords[(n + 1) % 8][0], i, sec, rep, r, scale: s.scale });
  let t = 0; const inst = s.lead[rep === 1 ? 1 : 0], step = (m, k) => { do m += k; while (!s.scale.has(m % 12)); return m; };
  for (const { m, d } of P.tune[i]) {
    if (m != null) {
      const here = P.chords[i][t >= 2 ? P.chords[i].length - 1 : 0], near = step(m, r() < .5 ? 1 : -1);
      if (rep && d >= 1 && d <= 1.5 && r() < .35 && here.pcs.every(p => (p - near % 12 + 13) % 12 && (p - near % 12 + 11) % 12)) { sing(t, m, d / 2, .8); sing(t + d / 2, near, d / 2, .6); } // a small turn, only where it does not rub against the chord
      else sing(t, m, d, t % 1 ? .78 : .92);
    }
    t += d;
  }
  return out;
}

/* ---------- instruments: every note is drawn once with the Pen from synth.js, kept, and replayed. Light on phones. ---------- */
// name: [seconds, loudness, how it is made (p: the pen, f: the pitch), extras]. hi: needs the bright end; hit: a drum, which always rings out; v: how many versions take turns.
const LOW = 22050, HIGH = 32000, { sqrt, min, max } = Math;
const strings = (p, f, amp, o = {}) => { for (let k = 1; k < 13 && f * k < 9500; k++) { const s = f * k * sqrt(1 + (o.stiff ?? .0004) * k * k), a = amp * (o.soft ?? .74) ** (k - 1) / (k % 7 ? 1 : 3), t = (o.tau ?? .9) / (.6 + .4 * k) * (220 / max(110, f)) ** .4; p.ring(0, a * .7, s * (1 - (o.wide ?? .0006)), [[1, 1, 1]], t, { a: .002 }).ring(0, a * .5, s * (1 + (o.wide ?? .0006)), [[1, 1, 1]], t * 1.8, { a: .002 }); } return p.air(0, .04, 1600, 500, amp * .22, { tau: .01 }).ring(0, amp * .1, 180, WOOD, .03); };
const blow = (p, f, secs, o = {}) => p.tone(0, secs, f * (o.from ?? .97), f, 1, { type: o.type || 'saw', n: o.n || 1, det: o.det ?? 6, a: o.a ?? .05, rel: .25, glide: .07, vib: o.vib || [5.1, 14] });
export const VOICES = {
  ep: [2.6, .46, (p, f) => p.tone(0, 2.6, f, f, .8, { fm: [1, 1.1, .4], a: .004, tau: .85, n: 2, det: 3 }).ring(0, .1, f * 4, [[1, 1, 1], [3.5, .3, .3]], .09)], ep2: [2.6, .44, (p, f) => p.tone(0, 2.6, f, f, .8, { fm: [1, 1.8, .45], a: .004, tau: .85, n: 2, det: 4 }).ring(0, .14, f * 4, [[1, 1, 1], [3.5, .3, .3]], .08)],
  vibes: [2.8, .48, (p, f) => p.ring(0, .75, f, [[1, 1, 1], [4, .17, .25], [9.9, .04, .06]], .95, { a: .003 }).air(0, .02, 1200, 700, .12, { tau: .005 }).sway(4.6, .32)], marimba: [1.4, .47, (p, f) => p.ring(0, .85, f, [[1, 1, 1], [3.93, .2, .26], [9.6, .06, .1]], .29).thump(0, .16, 260, 150, .016).air(0, .02, 2300, 1200, .16, { tau: .004 })],
  piano: [2.4, .41, (p, f) => strings(p, f, .7)], piano2: [2.8, .55, (p, f) => strings(p, f, .7, { wide: .0016, soft: .68, tau: 1.1 })], uke: [1.3, .16, (p, f) => p.pluck(0, .8, f, .32, .42).ring(0, .06, 220, WOOD, .04)], mute: [.4, .1, (p, f) => p.pluck(0, .8, f, .07, .3)],
  bass: [2, .3, (p, f) => p.pluck(0, .7, f, .55, .16).tone(0, 2, f, f, .5, { a: .006, tau: .6 }).tone(0, 1, f * 2, f * 2, .14, { a: .004, tau: .25 })], pop: [1.1, .36, (p, f) => p.pluck(0, .9, f, .26, .2).tone(0, .9, f, f, .4, { a: .004, tau: .28 })], funk: [1, .24, (p, f) => p.pluck(0, .8, f, .3, .5).tone(0, .9, f, f, .45, { a: .004, tau: .3 }).air(0, .02, 2400, 1200, .2, { tau: .004 })],
  upright: [1.9, .34, (p, f) => p.tone(0, .3, f * .93, f, .3, { glide: .05, a: .01, tau: .1 }).pluck(0, .9, f, .55, .2, { spot: .3 }).tone(0, 1.8, f, f, .5, { a: .012, tau: .5 }).tone(0, 1, f * 2, f * 2, .16, { a: .008, tau: .3 }).air(0, .05, 900, 300, .3, { tau: .012 })],
  tuba: [1.7, .32, (p, f) => p.tone(0, 1.6, f * .96, f, .6, { type: 'saw', n: 2, det: 5, a: .035, tau: .75, glide: .06 }).low(f * 5 + 120).tone(0, 1.6, f, f, .5, { a: .03, tau: .7 }).air(0, .08, 500, 300, .12, { a: .02 })],
  wood: [.3, .16, (p, f) => p.ring(0, .7, f, WOOD, .035).air(0, .015, 2600, 1500, .2, { tau: .004 }), { hit: 1, hi: 1, v: 2 }], tom: [.8, .31, (p, f) => p.thump(0, .8, f * 1.7, f, .14, { push: 1.5 }).ring(0, .25, f * 1.6, SKIN, .09).air(0, .04, 1600, 500, .3, { tau: .01 }), { hit: 1, v: 2 }], kick: [.6, .2, p => p.thump(0, 1, 125, 46, .11, { push: 1.7 }).air(0, .02, 2400, 900, .3, { tau: .005 }), { hit: 1, v: 2 }],
  snare: [.4, .17, p => p.air(0, .3, 2300, 1700, .8, { q: .5, tau: .055 }).ring(0, .4, 185, SKIN, .05), { hit: 1, hi: 1, v: 3 }], clap: [.35, .15, p => [0, .011, .024].forEach(t => p.air(t, .2, 1500, 1200, .7, { q: 1.1, tau: t > .02 ? .05 : .006 })), { hit: 1, hi: 1, v: 3 }], snap: [.25, .116, p => p.air(0, .1, 2100, 1600, .8, { q: 2, tau: .014 }).ring(0, .2, 1700, BAMBOO, .012), { hit: 1, hi: 1, v: 3 }],
  hat: [.16, .085, p => p.air(0, .15, 8200, 7600, .7, { kind: 'hp', tau: .022 }).ring(0, .05, 3300, PLATE, .02), { hit: 1, hi: 1, v: 3 }], shaker: [.16, .075, p => p.air(0, .14, 6200, 5200, .7, { q: .7, a: .03, tau: .03, rough: .5 }), { hit: 1, hi: 1, v: 3 }], ride: [1.4, .16, p => p.ring(0, .3, 520, PLATE, .3).ring(0, .2, 3150, BELL, .1).air(0, 1.2, 7000, 6000, .16, { kind: 'hp', a: .01, tau: .24 }), { hit: 1, hi: 1, v: 3 }],
  brush: [.8, .3, p => p.air(0, .7, 1700, 2900, .6, { q: .5, a: .22, rel: .4, rough: .5 }), { hit: 1, hi: 1, v: 3 }], wave: [9, .22, p => p.air(0, 9, 420, 700, .8, { q: .4, a: 3, rel: 5, rough: .3, kind: 'lp' }), { hit: 1 }],
  // the bar band
  horn: [3.6, .3, (p, f) => { blow(p, f, 3.6, { from: .95, a: .07, vib: [4.8, 17] }).cut('high', 700).cut('low', 3300, 1.8); p.air(0, 3.4, 2200, 2000, .07, { q: 1.2, a: .06 }); }], // a trumpet with a mute in it
  clar: [3.6, .3, (p, f) => { blow(p, f, 3.6, { type: 'square', from: .985, a: .07, vib: [4.6, 8] }).low(min(2600, f * 5)); p.air(0, 3.4, 1400, 1300, .03, { a: .08 }); }], tap: [.2, .15, p => p.air(0, .12, 2600, 1800, .8, { q: .5, a: .004, tau: .022 }).ring(0, .1, 200, SKIN, .02), { hit: 1, hi: 1, v: 4 }], foot: [.14, .12, p => p.air(0, .1, 6500, 5200, .6, { kind: 'hp', a: .008, tau: .016 }).thump(0, .1, 260, 180, .01), { hit: 1, hi: 1, v: 2 }],
  // the dark room, the shed and the night
  sub: [1, .3, p => p.thump(0, 1, 84, 39, .13, { push: 2.6, a: .008 }).air(0, .1, 220, 100, .4, { tau: .03 }), { hit: 1 }], clock: [.3, .12, (p, f) => p.ring(0, .5, f, BAMBOO, .016).ring(0, .2, f * 2.9, BAR, .03).thump(0, .2, 190, 120, .01), { hit: 1, hi: 1, v: 2 }], iron: [3, .3, (p, f) => p.ring(0, .5, f, PLATE, .55, { a: .002 }).ring(0, .5, f * .5, GONG, .7).thump(0, .5, 120, 46, .12, { push: 2.4 }).low(2600), { hit: 1 }],
  bow: [5.2, .3, (p, f) => p.tone(0, 5.2, f, f, .6, { type: 'saw', n: 3, det: 9, a: .5, rel: 1.4, vib: [4.4, 9] }).air(0, 5, 1300, 1100, .05, { q: 1.5, a: .5, rough: .6 }).low(min(1500, f * 7))], trem: [4.6, .3, (p, f) => p.tone(0, 4.6, f, f, .6, { type: 'saw', n: 4, det: 13, a: .7, rel: 1.4 }).sway(9.3, .55).low(min(2600, f * 5))],
  drone: [7.6, .3, (p, f) => p.tone(0, 7.6, f, f, .5, { type: 'saw', n: 4, det: 11, a: 2, rel: 2.6 }).tone(0, 7.6, f * 1.498, f * 1.5, .2, { type: 'saw', n: 2, det: 8, a: 3, rel: 2.6 }).low(420).tone(0, 7.6, f, f, .3, { a: 1.6, rel: 2.6, free: true }).sway(.31, .35)], agung: [4, .32, (p, f) => p.ring(0, .7, f, GONG, 1.05, { a: .004 }).thump(0, .5, f * 1.5, f, .16, { push: 1.8 }).air(0, .05, 600, 250, .3, { tau: .014 }), { hit: 1 }],
  kul: [2, .32, (p, f) => p.ring(0, .7, f, GONG, .36).air(0, .02, 1900, 900, .14, { tau: .005 })], choir: [5, .3, (p, f) => { for (let i = 0; i < 4; i++) p.voice(p.r(.12), 4.8, f * p.near(1, .008), f * p.near(1, .008), .5, 'u', { go: i % 2 ? 'o' : 'a', a: 1.3, rel: 1.9, breath: .22, vib: [p.r(4.2, 5.6), 16], size: p.r(.95, 1.12) }); }], moan: [4.4, .3, (p, f) => p.voice(0, 4.3, f * 1.035, f, .7, 'u', { go: 'o', flat: .25, a: .5, rel: 1.8, breath: .3, vib: [4.9, 26], size: 1.05 })],
  motor: [.7, .28, (p, f) => p.tone(0, .6, f, f, .6, { type: 'saw', n: 2, det: 12, a: .004, tau: .16 }).tone(0, .5, f * 2, f * 2, .2, { type: 'square', a: .004, tau: .06 }).drive(1.6).low(900).air(0, .02, 1800, 900, .2, { tau: .005 })], anvil: [1.4, .2, (p, f) => p.ring(0, .5, f, BAR, .17).ring(0, .2, f * 1.41, PLATE, .1).air(0, .012, 5000, 3000, .4, { tau: .003 }), { hit: 1, hi: 1, v: 3 }], press: [1.6, .34, p => p.thump(0, 1, 120, 38, .15, { push: 2.8 }).ring(0, .3, 108, PLATE, .2).air(0, .16, 900, 260, .5, { tau: .04 }).air(.16, .5, 2600, 1500, .12, { a: .03, tau: .1 }), { hit: 1, v: 2 }],
  gear: [.12, .13, p => p.ring(0, .5, p.near(1450, .08), PLATE, .012).thump(0, .2, 240, 160, .008), { hit: 1, hi: 1, v: 4 }], kubing: [.9, .24, (p, f) => { p.tone(0, .85, f / 4, f / 4, .5, { type: 'square', n: 2, det: 5, a: .004, tau: .28 }); const d = p.d.slice(); p.cut('high', f * .82, 3.5).cut('low', f * 1.25, 4); for (let i = 0; i < p.n; i++) p.d[i] = p.d[i] + d[i] * .1; }], // a bamboo jaw harp: one low twang, and the mouth picks the note
  bras: [3, .3, (p, f) => blow(p, f, 3, { n: 3, det: 9, a: .22, vib: [4, 6] }).low(min(1300, f * 6))], big: [1.6, .34, (p, f) => p.thump(0, 1, f * 1.8, f, .2, { push: 2 }).ring(0, .3, f * 1.6, SKIN, .15).air(0, .06, 1000, 300, .4, { tau: .016 }), { hit: 1, v: 3 }], rattle: [.4, .12, p => p.many(9, 0, .24, (t, x) => p.ring(t, .3 * (1 - x * .5), p.r(900, 1900), WOOD, .01)), { hit: 1, hi: 1, v: 3 }],
  // the town band
  tpt: [2, .3, (p, f) => blow(p, f, 2, { n: 3, det: 7, a: .025, from: .985, vib: [5.4, 10] }).low(min(5200, f * 7))], tbn: [2, .3, (p, f) => blow(p, f, 2, { n: 2, det: 7, a: .035, from: .97 }).low(min(2600, f * 8))], bandurya: [1.6, .2, (p, f) => { p.many(20, 0, 1.45, t => p.pluck(t, .5 * p.r(.8, 1), f * p.near(1, .0012), .17, .62, { spot: .12 })); }, { hi: 1 }], // plucked so fast that it sings
  lyra: [1.6, .3, (p, f) => p.ring(0, .5, f, BAR.map(([r, a, t]) => [r, r === 1 ? 1 : a * .3, t]), .4).ring(0, .12, f * 2, BELL, .2)], gtr: [1.2, .16, (p, f) => p.pluck(0, .8, f, .28, .5).pluck(.004, .4, f * 1.003, .2, .6)], bdrum: [1, .3, p => p.thump(0, 1, 118, 52, .16, { push: 1.9 }).ring(0, .25, 96, SKIN, .13).air(0, .05, 800, 300, .3, { tau: .014 }), { hit: 1, v: 2 }], crash: [2.6, .25, p => p.air(0, 2.5, 5200, 4200, .5, { kind: 'hp', tau: .5 }).ring(0, .2, 640, PLATE, .5).ring(0, .15, 930, PLATE, .4), { hit: 1, hi: 1 }],
  tansan: [.24, .12, p => p.many(4, 0, .03, t => p.ring(t, .3, p.r(3800, 6800), PLATE, .02)).air(0, .1, 7000, 6000, .4, { kind: 'hp', tau: .025 }), { hit: 1, hi: 1, v: 4 }], lata: [.3, .15, (p, f) => p.ring(0, .5, f, PLATE, .03).thump(0, .2, 330, 210, .016).air(0, .02, 3000, 1800, .2, { tau: .004 }), { hit: 1, hi: 1, v: 3 }], // bottle caps on a wire, and an old tin
};
export const rateOf = inst => (VOICES[inst][3]?.hi ? HIGH : LOW), turnsOf = inst => VOICES[inst][3]?.v || 1;
// Draws one note, evened out so that every note of an instrument seems equally loud.
export function drawNote(inst, m = 0, k = 0) { const [secs, level, make] = VOICES[inst], p = new Pen(secs, dice(seedOf(inst) + m * 131 + k * 7919), rateOf(inst)); make(p, hz(m)); const d = p.done(), g = min(level / (loudness(d, p.rate) || 1), 1.7 / (peak(d) || 1)); for (let i = 0; i < d.length; i++) d[i] *= g; return d; }

/* ---------- playing ---------- */
// Layers: which parts of the band play at which heat (0 calm, 1 the worst is about to happen). 0 always plays, 1 to 3 come in one after the other, soft is only there while it is quiet, tune is the melody.
const ramp = (a, b) => h => max(0, min(1, (h - a) / (b - a)));
export const LAYERS = { 0: () => 1, 1: ramp(.12, .3), 2: ramp(.4, .58), 3: ramp(.7, .86), soft: h => 1 - ramp(.3, .55)(h), tune: h => 1 - .75 * ramp(.6, .85)(h), lead: () => 1 };
const AHEAD = 1.1; // seconds of music on the clock
export class Player {
  // out: where the music goes. room: a reverb input. bank: draws the notes (bank.js). from: which bar to start at.
  constructor(ctx, out, room, id, bank, { calm = false, from = 0, heat = 0, pace = 1 } = {}) {
    Object.assign(this, { ctx, id, bank, bar: from, song: SONGS[id], strips: {}, layers: {}, queue: [], pace, heat, turn: {}, since: ctx.currentTime, at: ctx.currentTime + .08, beat: 0, filled: 0, start: 0 });
    const g = v => { const n = ctx.createGain(); n.gain.value = v; return n; };
    this.fade = g(0); this.level = g(1); this.dark = ctx.createBiquadFilter(); this.dark.type = 'lowpass'; this.dark.Q.value = .4; this.send = g(0); this.dark.connect(this.level).connect(this.fade).connect(out); this.send.connect(room); this.roomLevel = this.send.gain;
    for (const [k, f] of Object.entries(LAYERS)) { const dry = g(f(heat)), wet = g(f(heat)); dry.connect(this.dark); wet.connect(this.send); this.layers[k] = [dry, wet, f(heat)]; }
    this.setCalm(calm, true); this.fadeTo(1); this.look();
  }
  // While a game is being played the lobby's version steps back. The five tense games keep their full band: heat decides there.
  setCalm(calm, now) {
    if (this.calm === calm) return; this.calm = calm; const t = this.ctx.currentTime, go = (p, v) => (now ? p.value = v : (p.cancelScheduledValues(t), p.setTargetAtTime(v, t, .6))), s = this.song;
    go(this.dark.frequency, s.layered ? 9500 : calm ? 3000 : 6500); this.tuneDown = calm && !s.layered ? .62 : 1; this.setHeat(this.heat, true, now);
  }
  setHeat(h, force, now) {
    h = Math.round(max(0, min(1, h)) * 25) / 25; if (h === this.heat && !force) return; this.heat = h; const t = this.ctx.currentTime, s = this.song, loud = s.gain * (s.layered ? .86 + .34 * h : this.calm ? .6 : 1); if (now) this.level.gain.value = loud; else this.level.gain.setTargetAtTime(loud, t, .6);
    for (const [k, l] of Object.entries(this.layers)) { const v = LAYERS[k](h) * (k === 'lead' ? this.tuneDown : 1); if (v === l[2]) continue; const up = v > l[2]; l[2] = v; for (const n of [l[0], l[1]]) { n.gain.cancelScheduledValues(t); n.gain.setTargetAtTime(v, t, up ? .35 : .9); } }
  }
  fadeTo(v, secs = 1.5) { const t = this.ctx.currentTime; for (const [p, x] of [[this.fade.gain, v], [this.roomLevel, v * .8]]) { p.cancelScheduledValues(t); p.setTargetAtTime(x, t, secs / 4); } }
  strip(inst, layer) {
    return this.strips[inst + layer] ??= (() => { const [vol, pan, wet] = this.song.mix[inst], c = this.ctx, g = c.createGain(), p = c.createStereoPanner(), w = c.createGain(), [dry, far] = this.layers[layer]; g.gain.value = vol; p.pan.value = pan; w.gain.value = wet; g.connect(p).connect(dry); p.connect(w).connect(far); return g; })();
  }
  key(e) { const n = turnsOf(e.inst), k = n > 1 ? this.turn[e.inst] = ((this.turn[e.inst] ?? 0) + 1) % n : 0; return ['note', e.inst, e.m || 0, k]; }
  // Ask for the notes of the coming four bars, so they are drawn beside the game and not in its way.
  look() {
    for (; this.filled < 4; this.filled++) { const bar = this.bar + this.filled; for (const e of songBar(this.id, bar)) { const key = this.key(e); this.bank.want(key); this.queue.push({ ...e, beat: this.start + this.filled * 4 + e.t, key, bar }); } }
    this.queue.sort((a, b) => a.beat - b.beat);
  }
  // Put everything that starts before "until" on the clock. If a sleeping tab made us late, carry on from now instead of catching up in a burst.
  tick(until = this.ctx.currentTime + AHEAD) {
    const c = this.ctx, now = c.currentTime; if (!this.running) { if (now - this.since < 2.5 && this.queue.some(e => e.bar === this.bar && !this.bank.has(e.key))) { this.at = now + .08; return; } this.running = true; } // the first bar waits until its notes are drawn
    while (this.queue.length) {
      const e = this.queue[0], long = 60 / (this.song.bpm * this.pace); let when = this.at + (e.beat - this.beat) * long; if (when > until) break; if (when < now - .05) when = now + .08;
      this.queue.shift(); this.at = when; this.beat = e.beat; // counted from here on, because the pace may change at any note
      const hit = VOICES[e.inst][3]?.hit, b = this.bank.get(e.key), s = c.createBufferSource(), g = c.createGain(), len = e.d * long, t = max(now, when + e.late); s.buffer = b; if (hit) s.playbackRate.value = .985 + e.late * 3.3; g.gain.setValueAtTime(e.v, t); if (!hit && len < b.duration) g.gain.setTargetAtTime(0, t + len, .07);
      s.connect(g).connect(this.strip(e.inst, e.layer)); s.start(t); if (!hit) s.stop(t + min(b.duration, len + .6));
      if (this.queue[0].bar !== e.bar) { this.bar = e.bar + 1; this.filled--; this.start += 4; this.look(); }
    }
  }
  stop(secs = 1.5) { this.fadeTo(0, secs); setTimeout(() => { this.fade.disconnect(); this.send.disconnect(); }, secs * 1000 * 2); }
}

// The band leader: one tune at a time, cross-fading when the place changes. heat and pace are kept, so a tune that comes back knows how tense it is.
export function createMusic(ctx, out, room, bank) {
  let now = null, want = null, timer = null, heat = 0, pace = 1; const left = {};
  const tick = () => now?.tick();
  const start = () => { now = new Player(ctx, out, room, want.id, bank, { calm: want.calm, from: left[want.id] || 0, heat, pace }); tick(); timer ??= setInterval(tick, 200); };
  const stop = secs => { if (!now) return; left[now.id] = now.bar; now.stop(secs); now = null; clearInterval(timer); timer = null; };
  return {
    play(id, calm) { // after a pause the same tune picks up where it was
      const was = want?.id; want = { id: SONGS[id] ? id : 'home', calm }; if (now?.id === want.id) return now.setCalm(calm);
      stop(); if (was !== want.id) left[want.id] = 0; start();
    },
    pause: () => stop(.4), heat(v) { heat = v; now?.setHeat(v); }, pace(v) { pace = v; if (now) now.pace = v; },
    get playing() { return now ? now.id : ''; }, get bar() { return now ? now.bar : -1; },
  };
}
