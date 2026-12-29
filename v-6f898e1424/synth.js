// The workshop behind every sound: a Pen draws a sound into a list of numbers. No browser needed, so the tests can measure what comes out.
// The recipes are in effects.js (effects) and music.js (instruments). synth-worker.js runs them next to the game, so a picture never waits for a sound.
const { sin, cos, tan, exp, tanh, min, max, floor, ceil, abs, PI, sqrt } = Math, STEP = 16; // envelopes and filters are worked out every 16 samples and joined by straight lines
export const dice = seed => () => { seed = seed + 0x6d2b79f5 | 0; let t = Math.imul(seed ^ seed >>> 15, 1 | seed); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
export const seedOf = s => { let h = 2166136261; for (const c of String(s)) h = Math.imul(h ^ c.charCodeAt(0), 16777619); return h | 0; };

/* ---------- what things are made of: [times the pitch, loudness, how long it rings compared to the first] ---------- */
export const BELL = [[.5, .45, 1.2], [1, 1, 1], [1.19, .55, .8], [1.5, .35, .6], [2, .6, .5], [2.51, .22, .35], [2.74, .26, .3], [3.01, .22, .25], [4.1, .16, .15]],
  GONG = [[1, 1, 1], [1.98, .42, .6], [2.03, .3, .55], [3.05, .28, .35], [4.21, .18, .2], [5.43, .1, .12]], // agung and kulintang: a clear note with a dark shimmer
  PLATE = [[1, .55, .8], [1.58, .8, .7], [2.24, .9, .6], [2.92, .7, .5], [3.67, .65, .4], [4.71, .55, .3], [6.1, .42, .2], [8.3, .28, .12]],
  BAR = [[1, .5, 1], [2.756, 1, .8], [5.404, .7, .5], [8.933, .4, .25]], GLASS = [[1, 1, 1], [2.32, .55, .6], [4.25, .36, .35], [6.63, .2, .2]],
  WOOD = [[1, 1, 1], [2.42, .5, .5], [3.9, .32, .35], [5.6, .18, .2]], BAMBOO = [[1, 1, 1], [2.68, .38, .5], [5.2, .2, .3], [7.9, .08, .2]],
  SKIN = [[1, 1, 1], [1.59, .55, .6], [2.14, .42, .45], [2.3, .28, .4], [2.65, .26, .35], [2.92, .16, .3]];
const VOWEL = { a: [730, 1090, 2440], o: [500, 840, 2410], u: [310, 800, 2240], e: [530, 1840, 2480], i: [280, 2250, 2900], m: [250, 900, 2100] };

const blep = (p, w) => (p < w ? (p /= w, p + p - p * p - 1) : p > 1 - w ? (p = (p - 1) / w, p * p + p + p + 1) : 0); // takes the harsh edge off a saw
const WAVE = { sine: p => sin(2 * PI * p), tri: p => 1 - 4 * abs((p + .25) % 1 - .5), saw: (p, w) => 2 * p - 1 - blep(p, w), square: (p, w) => (p < .5 ? 1 : -1) + blep(p, w) - blep((p + .5) % 1, w) };

export class Pen {
  constructor(secs, rnd = dice(1), rate = 32000) { this.rate = rate; this.n = ceil(secs * rate); this.d = new Float32Array(this.n); this.chance = rnd; }
  // r(): 0 to 1. r(a, b): between a and b. near(x): almost x.
  r = (a = 1, b) => { const x = this.chance(); return b === undefined ? x * a : a + x * (b - a); }; near = (x, by = .04) => x * this.r(1 - by, 1 + by);
  // Every sound comes up in a seconds. With tau it then dies away like something struck; without, it holds and lets go over the last rel seconds.
  env({ a = .003, tau, rel, len }) { rel ??= len * .4; return t => (t < a ? .5 - .5 * cos(PI * t / a) : 1) * (tau ? exp(-max(0, t - a) / tau) * min(1, (len - t) / .012) : t > len - rel ? max(0, .5 - .5 * cos(PI * (len - t) / rel)) : 1); }
  // Walks over a stretch of time: f(from, to, loudness at the start, at the end, seconds) for every 16 samples.
  walk(at, len, o, f) { const s = max(0, floor(at * this.rate)), e = min(this.n, s + ceil(len * this.rate)), env = this.env({ ...o, len }); let v = env(0); for (let i = s; i < e; i += STEP) { const z = min(e, i + STEP), w = env((z - s) / this.rate); f(i, z, v, w, (i - s) / this.rate); v = w; } return this; }

  // A note that can slide from f to "to". n voices a few cents apart (det) sound wide; vib [times a second, cents]; fm [ratio, amount, how fast it fades] adds bite; flat: how the slide bends.
  tone(at, len, f, to, amp, o = {}) {
    const n = o.n || 1, wave = WAVE[o.type || 'sine'], [vr, vd] = o.vib || [0, 0], [fr, fi, ft] = o.fm || [0, 0, 1], R = this.rate, d = this.d;
    for (let k = 0; k < n; k++) {
      let p = n > 1 || o.free ? this.r() : 0, q = 0; const tune = 2 ** ((n > 1 ? (k / (n - 1) - .5) * 2 * (o.det ?? 9) : 0) / 1200), lag = this.r(6);
      this.walk(at, len, o, (i, z, v, w, t) => {
        const x = min(1, t / (o.glide || len)), hz = min(R * .45, f * (to / f) ** (o.flat ? x ** o.flat : x) * tune * (vd ? 2 ** (vd * sin(2 * PI * vr * t + lag) * min(1, t * 3) / 1200) : 1)), s = hz / R, m = fi * exp(-t / ft) / (2 * PI), dv = (w - v) / (z - i);
        for (let j = i, l = v * amp / sqrt(n); j < z; j++, l += dv * amp / sqrt(n)) { let y = p; if (m) { q += s * fr; if (q > 1) q -= floor(q); y += m * sin(2 * PI * q); y -= floor(y); } d[j] += wave(y, s) * l; p += s; if (p > 1) p -= 1; }
      });
    } return this;
  }
  // Moving air: noise through a filter that slides from f to "to". kind bp, lp or hp; q how narrow; rough makes it crackle.
  air(at, len, f, to, amp, o = {}) {
    let a = 0, b = 0; const R = this.rate, d = this.d, k = 1 / (o.q || .8), kind = o.kind || 'bp', loud = amp * (kind === 'bp' ? k ** .5 * 1.6 : 1);
    return this.walk(at, len, o, (i, z, v, w, t) => {
      const g = tan(PI * min(.45, f * (to / f) ** (o.flat ? min(1, t / len) ** o.flat : min(1, t / len)) / R)), h = 1 / (1 + g * (g + k)), dv = (w - v) / (z - i), rough = o.rough ? 1 - o.rough * this.chance() : 1;
      for (let j = i, l = v; j < z; j++, l += dv) { const x = this.chance() * 2 - 1, hp = (x - (g + k) * a - b) * h, bp = g * hp + a; a = g * hp + bp; const lp = g * bp + b; b = g * bp + lp; d[j] += (kind === 'bp' ? bp * k : kind === 'lp' ? lp : hp) * l * loud * rough; }
    });
  }
  // Something struck: every material has its own overtones. tau is how long it rings.
  ring(at, amp, f, set, tau, o = {}) {
    const R = this.rate, d = this.d, s = max(0, floor(at * R)), a = ceil((o.a ?? .0008) * R); for (const [ratio, loud, long] of set) {
      const w = 2 * PI * f * ratio * this.near(1, o.off ?? .003) / R; if (w > 2.6) continue; const T = tau * long, e = min(this.n, s + ceil(T * 7 * R)), k = 2 * cos(w), fade = exp(-1 / (T * R)), top = amp * loud * this.r(.8, 1.1); let y1 = 0, y2 = -sin(w), l = top;
      for (let i = s; i < e; i++) { d[i] += y1 * l * (i - s < a ? (i - s) / a : 1); l *= fade; const y = k * y1 - y2; y2 = y1; y1 = y; }
    } return this;
  }
  // Weight: a deep note that drops, pushed until it growls, so a phone's small speaker still tells you it was heavy.
  thump(at, amp, f, to, tau, o = {}) {
    const R = this.rate, push = o.push ?? 1.8, drop = o.drop ?? tau * .28, top = tanh(push); let p = 0;
    return this.walk(at, tau * 6, { a: o.a ?? .003, tau }, (i, z, v, w, t) => { const s = (to + (f - to) * exp(-t / drop)) / R, dv = (w - v) / (z - i); for (let j = i, l = v; j < z; j++, l += dv) { this.d[j] += tanh(push * (.35 + .65 * l) * sin(2 * PI * p)) / top * l * amp; p += s; } });
  }
  // A throat: a buzz and some breath through the shape of a mouth. rough: how hoarse; breath: how much air; go: the vowel it turns into.
  voice(at, len, f, to, amp, vowel, o = {}) {
    const R = this.rate, V = VOWEL[vowel], U = VOWEL[o.go || vowel], size = o.size || 1, st = [0, 0, 0, 0, 0, 0], mix = [1, .55, .22], [vr, vd] = o.vib || [5, 18], breath = o.breath ?? .15, lag = this.r(6); let p = this.r(), dull = 0;
    return this.walk(at, len, { a: .08, ...o }, (i, z, v, w, t) => {
      const x = min(1, t / len), hz = f * (to / f) ** (o.flat ? x ** o.flat : x) * 2 ** ((vd * sin(2 * PI * vr * t + lag) + (o.rough || 0) * this.r(-300, 300)) / 1200), s = hz / R, dv = (w - v) / (z - i), C = V.map((q, j) => { const g = tan(PI * min(.45, (q + (U[j] - q) * x) * size / R)), k = .11 + j * .03; return [g, k, 1 / (1 + g * (g + k))]; });
      for (let j = i, l = v; j < z; j++, l += dv) { p += s; if (p > 1) p -= 1; dull += (WAVE.saw(p, s) - dull) * .35; const x = dull * (1 - breath) + (this.chance() * 2 - 1) * breath; let y = 0; for (let c = 0; c < 3; c++) { const [g, k, h] = C[c], u = c * 2, hp = (x - (g + k) * st[u] - st[u + 1]) * h, bp = g * hp + st[u]; st[u] = g * hp + bp; const lp = g * bp + st[u + 1]; st[u + 1] = g * bp + lp; y += bp * k * mix[c]; } this.d[j] += y * l * amp * 3; }
    });
  }
  // A plucked string: a burst that goes round in a loop and gets duller every time. dull 0..1: how soft the finger is.
  pluck(at, amp, f, tau, dull = .5, o = {}) {
    const R = this.rate, d = this.d, s = floor(at * R), period = R / f, size = floor(period - .5), frac = period - .5 - size, len = min(this.n - s, ceil(tau * 5 * R)), y = new Float32Array(len), damp = exp(-period / R / tau); if (size < 2) return this; let l = 0, mean = 0, top = 0;
    for (let i = 0; i < size; i++) { l += (this.chance() * 2 - 1 - l) * dull; y[i] = l; mean += l / size; } const from = floor(size * (o.spot || .18)); for (let i = 0; i < size; i++) y[i] -= mean; const raw = y.slice(0, size); for (let i = 0; i < size; i++) { y[i] -= raw[(i + size - from) % size] * .8; top = max(top, abs(y[i])); }
    for (let i = 0; i < size; i++) y[i] /= top || 1; for (let i = size; i < len; i++) { const a = y[i - size], b = i > size ? y[i - size - 1] : 0, c = i > size + 1 ? y[i - size - 2] : 0; y[i] = ((a + b) * (1 - frac) + (b + c) * frac) * .5 * damp; }
    for (let i = 0; i < len; i++) d[s + i] += y[i] * amp * min(1, i / 24) * min(1, (len - i) / 300); return this;
  }
  // n small things between at and at + len. crowd > 1: they come faster and faster. The first one never waits.
  many(n, at, len, f, crowd = 1) { for (let i = 0; i < n; i++) f(at + len * ((i && i + this.r(.8)) / n) ** (1 / crowd), i / n, i); return this; }

  /* ---------- for the whole drawing so far ---------- */
  drive(k) { const t = tanh(k); for (let i = 0; i < this.n; i++) this.d[i] = tanh(this.d[i] * k) / t; return this; }
  cut(kind, f, q = .7) { const g = tan(PI * min(.45, f / this.rate)), k = 1 / q, h = 1 / (1 + g * (g + k)), d = this.d; let a = 0, b = 0; for (let i = 0; i < this.n; i++) { const hp = (d[i] - (g + k) * a - b) * h, bp = g * hp + a; a = g * hp + bp; const lp = g * bp + b; b = g * bp + lp; d[i] = kind === 'low' ? lp : hp; } return this; }
  low(f) { return this.cut('low', f); } high(f) { return this.cut('high', f); }
  echo(secs, back, dull = .5) { const d = this.d, k = floor(secs * this.rate); let l = 0; for (let i = k; i < this.n; i++) { l += (d[i - k] - l) * dull; d[i] += l * back; } return this; }
  sway(rate, depth, lag = 0) { for (let i = 0; i < this.n; i++) this.d[i] *= 1 - depth * (.5 + .5 * sin(2 * PI * (rate * i / this.rate + lag))); return this; }
  // The end: no hum, no click, and (round) the end flows into the beginning, for a sound that goes on.
  done(round = 0) {
    let d = this.d, x = 0, y = 0; for (let i = 0; i < this.n; i++) { const v = d[i]; y = v - x + .996 * y; x = v; d[i] = y; }
    if (round) { const k = floor(round * this.rate), m = this.n - k, out = d.slice(0, m); for (let i = 0; i < k; i++) { const f = i / k; out[i] = d[i] * sqrt(f) + d[m + i] * sqrt(1 - f); } return out; }
    const z = floor(min(this.n * .2, .35 * this.rate)); for (let i = 0; i < 24; i++) d[i] *= i / 24; for (let i = 0; i < z; i++) d[this.n - 1 - i] *= min(1, i / z * 1.6 * (.4 + .6 * i / z)); return d;
  }
}

// How loud something seems: ears care little for the deep end, more for the middle, and take a fifth of a second to make up their mind.
export function loudness(d, rate, win = .2) {
  const g = tan(PI * 90 / rate), h = 1 / (1 + g * (g + 1.41)), u = 1 - exp(-2 * PI * 1600 / rate), size = floor(win * rate), hop = floor(size / 4), sums = [0]; let a = 0, b = 0, l = 0, sum = 0, best = 0;
  for (let i = 0; i < d.length; i++) { const hp = (d[i] - (g + 1.41) * a - b) * h, bp = g * hp + a; a = g * hp + bp; b = 2 * g * bp + b; l += (hp - l) * u; const y = l + (hp - l) * 1.55; sum += y * y; if (i % hop === hop - 1) sums.push(sum); }
  sums.push(sum); for (let i = 0; i < sums.length; i++) best = max(best, sums[i] - (sums[i - 4] || 0)); return sqrt(best / size);
}
export const peak = d => { let t = 0; for (const x of d) t = max(t, abs(x)); return t; };

/* ---------- places. What a clap would leave behind: a few early bounces, then a tail that gets darker. ---------- */
export const ROOMS = {
  room: { secs: 1.3, bright: .5, wait: .008, early: [[.011, .5], [.019, -.4], [.031, .3]] },
  bar: { secs: 1.25, bright: .42, wait: .006, early: [[.007, .6], [.013, -.5], [.022, .42], [.034, -.3]] }, // low ceiling, wood, coats
  shed: { secs: 2.1, bright: .75, wait: .014, early: [[.017, .7], [.029, -.6], [.041, .5], [.058, -.45], [.083, .4], [.117, -.3]], iron: true }, // the talyer: tin roof, bare walls
  night: { secs: 2.2, bright: .3, wait: .05, early: [[.17, .55], [.29, -.4], [.43, .3], [.61, -.2]] }, // open air: far walls answer late
  plaza: { secs: 1.15, bright: .6, wait: .02, early: [[.062, .6], [.097, -.42], [.151, .3]] },
};
export function roomTail(id, rate) {
  const { secs, bright, wait, early, iron } = ROOMS[id], n = floor(secs * rate), r = dice(seedOf(id));
  return [0, 1].map(ch => { const d = new Float32Array(n); let s = 0, s2 = 0; for (let i = floor(wait * rate); i < n; i++) { const x = i / n; s += (r() * 2 - 1 - s) * bright * (1 - .8 * x); s2 += (s - s2) * (1 - .75 * x); d[i] = s2 * (1 - x) ** 3.4 * min(1, (i / rate - wait) / .012); }
    let e = 0; for (const x of d) e += x * x; e = sqrt(e) || 1; for (let i = 0; i < n; i++) d[i] *= .8 / e;
    for (const [t, g] of early) { const at = floor(t * (ch ? 1.09 : .95) * rate); for (let j = 0; j < 14; j++) if (at + j < n) d[at + j] += g * .3 * exp(-j / 3); }
    if (iron) for (const [f, g] of [[187, .03], [311, .022], [523, .014], [877, .009]]) for (let i = 0; i < n; i++) d[i] += sin(2 * PI * f * (ch ? 1.013 : 1) * i / rate) * g * exp(-i / rate / .28) / 12;
    e = 0; for (const x of d) e += x * x; e = sqrt(e); for (let i = 0; i < n; i++) d[i] *= 1 / e; return d; });
}
