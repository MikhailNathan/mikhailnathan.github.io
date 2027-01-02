// What Kariton sounds like. Nothing here is a recording that goes round: the engine is worked out from the speed, the gear, the gas and the hill, and air (wind, tyres, rain, steam) is noise
// that keeps drifting, so no two seconds are the same. Single things (birds, rattles, tools) are drawn in effects.js and come when chance says so. No page needed: the tests render it too.
import { TOP, WAKE, SEATS, GATE, JOBS, whereIs, slope, clamp, partOf, stepOf, HALF } from '../shared/kariton.js';
const { min, max, abs, sin, cos, exp, log, PI, hypot, atan2, random, floor } = Math, rnd = (a, b) => a + random() * (b - a), one = a => a[floor(random() * a.length)];

/* ---------- the gearbox. rev: 0 idle, 1 as fast as it dares ---------- */
const GEAR = [5, 9, 13, TOP * 1.12];
export function gearbox() {
  const G = { g: 0, rev: 0, load: 0, shift: 0, off: 1 };
  return Object.assign(G, { step(dt, { v, gas, hill, on }) {
    v = abs(v); G.shift = max(0, G.shift - dt); const pull = clamp(gas * .72 + (gas > .1 ? hill * 9 : hill * 3), 0, 1), r = v / GEAR[G.g];
    if (!G.shift && on) { if (r > .84 + pull * .1 && G.g < 3) { G.g++; G.shift = .34; } else if (G.g && v / GEAR[G.g - 1] < .56 + pull * .16) { G.g--; G.shift = .26; } }
    const slip = v < 2.5 ? gas * .3 * (1 - v / 2.5) : 0, want = on ? max(v / GEAR[G.g] * .95, slip) + pull * .05 : 0, w = G.shift ? 5 : 9; // between two gears the engine is on its own for a moment
    G.rev += (want - G.rev) * (1 - exp(-dt * w)); G.load += ((G.shift ? .05 : pull) - G.load) * (1 - exp(-dt * (G.shift ? 16 : 7))); return G;
  } });
}

// One round of an engine: every cylinder pushes, no two quite alike. sharp: how hard it knocks.
function firing(c, cylinders, sharp, n = 150) {
  const N = 2048, y = new Float32Array(N), re = new Float32Array(n), im = new Float32Array(n), odd = [1, .82, 1.08, .9], late = [0, .006, -.004, .009];
  for (let k = 0; k < cylinders; k++) for (let i = 0; i < N; i++) { const x = (i / N - k / cylinders - late[k] + 2) % 1 * cylinders; y[i] += odd[k] * (exp(-x * sharp) * sin(x * PI * 2 * 1.3) + .45 * exp(-x * sharp * 2.2) * sin(x * PI * 2 * 4.1 + k)); }
  for (let h = 1; h < n; h++) { let a = 0, b = 0; for (let i = 0; i < N; i++) { const w = 2 * PI * (h * i % N) / N; a += y[i] * cos(w); b += y[i] * sin(w); } re[h] = a; im[h] = b; } return c.createPeriodicWave(re, im);
}

/* play(name, wait in ms, { vol, pan, pitch }) sounds one of the single things. */
export function makeRide(c, out, echo, play) {
  const all = [], R = c.sampleRate, now = () => c.currentTime, own = x => (all.push(x), x);
  const gain = (v = 0) => { const g = own(c.createGain()); g.gain.value = v; return g; }, filt = (type, f, q = .7, db = 0) => { const b = own(c.createBiquadFilter()); b.type = type; b.frequency.value = f; b.Q.value = q; b.gain.value = db; return b; }, pan = p => { const n = own(c.createStereoPanner()); n.pan.value = p; return n; }, chain = (...n) => { n.reduce((a, b) => (a.connect(b), b)); return n.at(-1); };
  const osc = (wave, f) => { const o = own(c.createOscillator()); if (typeof wave === 'string') o.type = wave; else o.setPeriodicWave(wave); o.frequency.value = f; o.start(); return o; };
  const set = new Map(), to = (p, v, k = .06) => { const old = set.get(p); if (old !== undefined && abs(old - v) <= abs(old) * .008 + 1e-6) return; set.set(p, v); p.setTargetAtTime(v, now(), k); };
  const master = gain(1), wet = gain(.12); master.connect(out); master.connect(wet); wet.connect(echo);

  /* ---------- air. Long noise at a speed that keeps drifting: it can never come back the same ---------- */
  const noise = (secs, f, lfo) => { const b = c.createBuffer(1, floor(secs * R), R), d = b.getChannelData(0); f(d); const s = own(c.createBufferSource()); s.buffer = b; s.loop = true; s.playbackRate.value = rnd(.93, 1.07); const l = osc('sine', lfo), g = gain(.045); l.connect(g); g.connect(s.playbackRate); s.start(0, random() * secs); return s; }, white = d => { for (let i = 0; i < d.length; i++) d[i] = random() * 2 - 1; };
  const airL = noise(7.3, white, .053), airR = noise(9.1, white, .037), grit = many => d => { for (let i = 0; i < d.length; i += 1 + floor(-log(1 - random()) * R / many)) { const a = random() ** 3 * (random() < .5 ? -1 : 1); for (let k = 0; k < 10 && i + k < d.length; k++) d[i + k] += a * exp(-k / 3); } }, dropL = noise(8.3, grit(70), .061), dropR = noise(6.7, grit(55), .043);
  const both = (type, f, q, spread, a = airL, b = airR) => { const l = filt(type, f, q), r = filt(type, f, q), gl = gain(), gr = gain(); chain(a, l, gl, pan(-spread), master); chain(b, r, gr, pan(spread), master); return (vol, hz, lean = 0, k = .12) => { to(gl.gain, vol * (1 - lean * .5), k); to(gr.gain, vol * (1 + lean * .5), k); if (hz) { to(l.frequency, hz * (1 + lean * .1), k); to(r.frequency, hz * (1 - lean * .1), k); } }; };
  const wind = both('bandpass', 420, .55, .65), road = both('bandpass', 210, .6, .4), gravel = both('bandpass', 1300, .6, .5, dropR, dropL), spray = both('bandpass', 3600, .5, .6), rain = both('highpass', 3000, .5, .8), leaves = both('bandpass', 1500, .5, .8), roof = both('bandpass', 1700, 1.6, .5, dropL, dropR), steam = both('bandpass', 4300, .8, .25);

  /* ---------- the engine ---------- */
  const rev = own(c.createConstantSource()); rev.offset.value = 6; rev.start(); const soft = osc(firing(c, 4, 3.2), 0), hard = osc(firing(c, 4, 6.5), 0), knock = osc(firing(c, 4, 9), 0), shake = filt('lowpass', 7), detune = gain(2600), uneven = gain(16), gs = gain(), gh = gain(), mix = gain(1), amp = gain(), dark = filt('lowpass', 700, .5), kn = gain(), kd = gain();
  for (const o of [soft, hard, knock]) { rev.connect(o.frequency); detune.connect(o.detune); } airL.connect(shake); shake.connect(detune); shake.connect(uneven); // it never runs quite evenly
  const breathe = gain(1); uneven.connect(breathe.gain); soft.connect(gs); hard.connect(gh); gs.connect(mix); gh.connect(mix); chain(mix, filt('highpass', 38), filt('peaking', 125, 1.2, 5), filt('peaking', 390, 1.8, 7), filt('peaking', 950, 1.4, 5), dark, breathe, amp, master); knock.connect(kd); kd.connect(kn.gain); chain(airR, filt('bandpass', 1750, .9), kn, amp);
  const box = gearbox(); let cranking = 0, flare = 0, was = null, dead = 0;

  /* ---------- the horn: two old trumpets, for as long as somebody presses ---------- */
  let horn = null; const hornTone = c.createWaveShaper(); own(hornTone).curve = Float32Array.from({ length: 1025 }, (_, i) => Math.tanh((i / 512 - 1) * 2.6 + .25) - .245); const hornOut = gain(.0); chain(hornTone, filt('highpass', 300), filt('peaking', 1150, 2, 8), filt('peaking', 2500, 2.5, 6), filt('lowpass', 4600, .6), hornOut, master); hornOut.gain.value = .055;
  const hornWave = c.createPeriodicWave(new Float32Array(14), Float32Array.from({ length: 14 }, (_, i) => (i ? i ** -.85 : 0)));
  function blow(on, volt = 1) {
    const t = now(); if (on && !horn) {
      const weak = clamp(volt * 1.6, .25, 1), tune = rnd(.985, 1.015) * (.9 + .1 * weak), env = c.createGain(), nodes = [env], up = rnd(.018, .05), pair = []; env.gain.setValueAtTime(0, t); env.gain.linearRampToValueAtTime(rnd(.88, 1), t + up); env.connect(hornTone); const wob = c.createGain(); wob.gain.value = rnd(7, 13); shake.connect(wob); nodes.push(wob);
      for (const [f, v] of [[387, .3], [488 * rnd(.997, 1.004), .25]]) { const o = c.createOscillator(), g = c.createGain(), l = c.createOscillator(), lg = c.createGain(); o.setPeriodicWave(hornWave); g.gain.value = v * rnd(.85, 1.1) * weak; o.frequency.setValueAtTime(f * tune * rnd(.9, .955), t + (pair.length ? rnd(0, .02) : 0)); o.frequency.setTargetAtTime(f * tune, t + .021, rnd(.012, .035)); l.frequency.value = rnd(4, 7.5); lg.gain.value = rnd(2, 6); l.connect(lg).connect(o.detune); wob.gain.value = 420; wob.connect(o.detune); o.connect(g).connect(env); o.start(t); l.start(t); pair.push(o, l); nodes.push(g, lg); o.f = f * tune; }
      horn = { t, env, pair, nodes, next: t + rnd(.5, 1.1) };
    } else if (on && horn && t > horn.next) { horn.next = t + rnd(.3, .9); for (const o of horn.pair) if (o.f) o.frequency.setTargetAtTime(o.f * rnd(.993, 1.004) * (1 - min(.012, (t - horn.t) * .002)), t, .2); horn.env.gain.setTargetAtTime(rnd(.84, 1), t, .15); } // held long it sags a little and wavers
    else if (!on && horn) { const h = horn, r = rnd(.022, .045); horn = null; const s = max(t, h.t + .09); h.env.gain.cancelScheduledValues(s); h.env.gain.setTargetAtTime(0, s, r); for (const o of h.pair) { if (o.f) o.frequency.setTargetAtTime(o.f * rnd(.9, .96), s, .05); o.stop(s + .5); } h.pair[0].onended = () => { for (const n of [...h.nodes, ...h.pair]) n.disconnect(); try { shake.disconnect(h.nodes[1]); } catch { } }; }
  }

  /* ---------- the others on the road: heard where they are, higher when they come and lower when they go ---------- */
  const cars = new Map(); let jeepWave = null, trikeWave = null;
  function car(id, k) { const o = c.createOscillator(), low = c.createBiquadFilter(), g = c.createGain(), n = c.createBiquadFilter(), ng = c.createGain(), p = c.createStereoPanner(), wob = c.createGain(); o.setPeriodicWave(k === 'trike' ? trikeWave ??= firing(c, 1, 5, 60) : jeepWave ??= firing(c, 4, 6, 110)); low.type = 'lowpass'; low.frequency.value = 500; n.type = 'bandpass'; n.Q.value = .6; n.frequency.value = 800; g.gain.value = 0; ng.gain.value = 0; wob.gain.value = 2200; shake.connect(wob); wob.connect(o.detune); o.connect(low).connect(g).connect(p); airR.connect(n); n.connect(ng).connect(p); p.connect(master); o.start(); const q = { k, o, low, g, n, ng, p, wob, base: k === 'trike' ? rnd(41, 47) : rnd(13, 16), honk: 0 }; cars.set(id, q); return q; }
  const gone = (id, q) => { cars.delete(id); q.g.gain.setTargetAtTime(0, now(), .1); q.ng.gain.setTargetAtTime(0, now(), .1); q.o.stop(now() + .7); q.o.onended = () => { try { airR.disconnect(q.n); shake.disconnect(q.wob); } catch { } for (const n of [q.o, q.low, q.g, q.n, q.ng, q.p, q.wob]) n.disconnect(); }; };
  function traffic(W, yaw) {
    const seen = new Set(); for (const h of W.list) { if (!WAKE[h.k] || !W.act[h.id]) continue; const m = whereIs(h, W.act[h.id], W.t); if (!m) continue; const ds = m.s - W.j.s, dd = m.d - W.j.d, far = hypot(ds, dd); if (far > 130) continue; const side = clamp(sin(atan2(dd, ds) - yaw) * min(1, far / 4), -1, 1) * .75;
      if (h.k === 'carabao') { if (far < 45 && due('moo', 7, 4)) play('krmoo', 0, { vol: near(far, 12), pan: side, pitch: rnd(.88, 1.1) }); continue; } seen.add(h.id); const q = cars.get(h.id) || car(h.id, h.k), come = -(m.v - W.j.v) * Math.sign(ds || 1), bend = 1 + clamp(come / 343 * 1.6, -.14, .14), loud = near(far, h.k === 'trike' ? 7 : 9), run = m.v ? 1 : .55;
      to(q.o.frequency, q.base * run * bend, .08); to(q.low.frequency, 260 + 2200 * loud * run, .08); to(q.g.gain, loud * (h.k === 'trike' ? .06 : .1) * run, .08); to(q.ng.gain, loud * loud * .3 * min(1, abs(m.v - W.j.v) / 14), .08); to(q.p.pan, side, .06);
    } for (const [id, q] of cars) if (!seen.has(id)) gone(id, q);
  }

  /* ---------- chance ---------- */
  const clock = {}, wait = (k, mean, least) => { clock[k] = T + least + -log(1 - random()) * (mean - least); }, due = (k, mean, least = mean * .3) => { if (clock[k] === undefined) { wait(k, mean * .6, least * .3); return false; } if (T < clock[k]) return false; wait(k, mean, least); return true; }, near = (far, size) => 1 / (1 + (far / size) ** 2);
  const walks = {}; function stray(k, lo, hi, least, most, slow, dt) { const w = walks[k] ||= { v: rnd(lo, hi), to: rnd(lo, hi), at: 0 }; if (T > w.at) { w.at = T + rnd(least, most); w.to = rnd(lo, hi); } w.v += (w.to - w.v) * (1 - exp(-dt / slow)); return w.v; } // a value that wanders: gusts, showers
  let T = 0, tick = 0, quietFor = 0, bumped = 0, last = '', stroke = 0;
  const phrase = (name, n, gap, o) => { let t = 0; for (let i = 0; i < n; i++) { play(name, t * 1000, { ...o, vol: o.vol * rnd(.7, 1), pitch: (o.pitch || 1) * rnd(.97, 1.03) }); t += gap * rnd(.75, 1.4); } };
  function around(S, dt) { // what lives next to the road. It is quieter when you race past it.
    const { night, rain: wetness, snow, hills, s } = S, v = abs(S.v), hush = 1 - .6 * min(1, v / TOP), houses = !hills && (s < 90 || s > 1480 && s < 1710) || s > GATE + 40, side = () => rnd(-.8, .8);
    if (snow) return; if (!night && wetness < .3 && due('bird', hills ? 4.2 : 5.5, .8)) phrase('krbird', one([1, 2, 2, 3, 5]), rnd(.16, .34), { vol: rnd(.35, 1) * hush, pan: side(), pitch: rnd(.78, 1.2) }); if (night && wetness < .4 && due('cricket', 1.7, .35)) play('krcricket', 0, { vol: rnd(.3, .85) * hush, pan: side(), pitch: rnd(.9, 1.08) });
    if (night && !hills && due('frog', wetness > .3 ? 3 : 9, .7)) phrase('krfrog', one([1, 2, 3, 4]), .42, { vol: rnd(.3, .8) * hush, pan: side(), pitch: rnd(.8, 1.25) }); if (night && wetness < .4 && due('tuko', 48, 20)) phrase('krtuko', one([3, 4, 5]), 1.05, { vol: rnd(.5, .8) * hush, pan: side(), pitch: rnd(.94, 1.06) });
    if (due('dog', houses ? 11 : 45, 4)) phrase('krdog', one([1, 2, 2, 3, 4]), rnd(.28, .45), { vol: (houses ? rnd(.5, 1) : rnd(.2, .45)) * hush, pan: side(), pitch: rnd(.8, 1.2) }); if (!hills && wetness < .4 && due('rooster', houses ? 24 : 75, 12)) play('krrooster', 0, { vol: rnd(.3, .8) * hush * (night ? .5 : 1), pan: side(), pitch: rnd(.9, 1.1) });
    if (houses && !night && due('hammer', 15, 5)) phrase('krhammer', one([2, 3, 4, 5]), rnd(.32, .5), { vol: rnd(.4, .9) * hush, pan: side(), pitch: rnd(.85, 1.15) }); if (s > GATE + 40 && due('bell', 20, 9)) phrase('krbell', 3, 1.5, { vol: .7 * hush, pan: .3, pitch: rnd(.98, 1.02) });
  }
  function body(S, dt) { // the old jeep itself: more when it is fast, off the road, or just went through a hole
    bumped = max(0, bumped - dt * 1.3); const v = abs(S.v) / TOP, rough = v * (S.off ? 2.6 : 1) + bumped * 2.5 + (S.on && v < .05 ? .06 : 0); if (rough > .05 && due('rattle', clamp(2.1 / rough, .16, 14), .1)) play('krrattle', 0, { vol: clamp(rnd(.16, .5) + bumped * .5, 0, 1), pan: rnd(-.6, .6), pitch: rnd(.75, 1.3) }); if (rough > .1 && due('creak', clamp(6 / rough, .7, 20), .4)) play('krcreak', 0, { vol: rnd(.2, .7), pan: rnd(-.5, .5), pitch: rnd(.8, 1.25) });
    if (S.rain > .1 && due('drop', .5 / S.rain, .05)) play('krdrop', 0, { vol: rnd(.25, 1), pan: rnd(-.7, .7), pitch: rnd(.7, 1.35) });
  }
  // Hands at work: one stroke at a time, as fast as they move.
  const TOOL = { jack: ['krjack', .5], down: ['krjack', .42], loose: ['krturn', .4], tight: ['krturn', .36], clamp: ['krturn', .44], cap: ['krturn', .55], cool: ['krfan', .42], scrub: ['krscrub', .2], pour: ['krpour', .62], off: ['krcreak', .5], swap: ['krrubber', .7] };
  function hands(W, dt, ear) {
    const J = W.job, id = J && stepOf({ k: J[0], step: J[1] })?.id, key = J ? J[0] + J[1] : ''; if (key !== last) { last = key; stroke = 0; } const tool = TOOL[id]; if (!tool) return; let use = 0; for (const p of W.team) if (p.seat < 0 && p.what === 'fix') use += p.use; if (W.seat < 0 && W.spot === 'fix') use = max(use, W.use); if (use < .08) { stroke = min(stroke, .05); return; }
    stroke -= dt * clamp(.55 + use * .6, .5, 1.5); if (stroke <= 0) { stroke = tool[1] * rnd(.8, 1.25); play(tool[0], 0, { vol: rnd(.7, 1) * ear, pitch: rnd(.88, 1.14) * (id === 'down' ? .8 : id === 'tight' || id === 'clamp' ? 1 + (J[2] % 1) * .12 : 1), pan: rnd(-.12, .12) }); }
  }
  const TAKEN = { jack: 'krmetal', wrench: 'krmetal', spare: 'krrubber', fan: 'krsoft', rag: 'krsoft', can: 'krslosh', brush: 'krsoft' };

  return {
    box, get cranking() { return cranking > 0; },
    // S: { night, rain, snow, hills, honk }. Everything else is read from the world.
    frame(W, dt, S) {
      T += dt; const j = W.j, v = abs(j.v), inp = W.seat === 0 ? W.inp : { gas: W.last?.i?.[0] || 0, brake: 0 }, foot = W.seat < 0, on = W.on, sl = slope(j.s) * Math.sign(j.v || 1), q = v / TOP, hot = W.job?.[0] === 'heat', off = abs(j.d) > HALF + .3; blow(!!S.honk, W.volt);
      if (was === null) was = on; if (on !== was) { was = on; if (on && cranking <= 0) { cranking = v > 1 ? .12 : rnd(.55, 1.05); } } if (cranking > 0) { cranking -= dt; if (cranking <= 0) flare = rnd(.35, .55); } flare = max(0, flare - dt * .55); dead = on ? 0 : dead + dt;
      const G = box.step(dt, { v, gas: inp.gas, hill: sl, on: on && cranking <= 0 }); tick += dt; if (tick < .045) return; dt = tick; tick = 0;
      const idle = stray('idle', -.022, .022, .4, 1.6, .3, dt), sick = W.volt < .4 && on ? .5 : 0, r = clamp(G.rev + flare, 0, 1.15), hz = cranking > 0 ? rnd(2.6, 3.5) : on ? 5.9 * (1 + idle) + r * 14.5 : max(1.5, 5.5 - dead * 9), L = G.load, run = cranking > 0 ? .5 + .4 * sin(T * 21) : on ? 1 - sick * max(0, sin(T * 3.1) - .3) : 0, loud = (.3 - .06 * r + .02 * L + flare * .12) * (foot ? .8 : 1);
      to(rev.offset, hz, on ? .05 : .12); to(gs.gain, .6 * (1 - L * .5) * (1 - r * .3), .08); to(gh.gain, .1 + .3 * L + .06 * r, .08); to(dark.frequency, 420 + 900 * r + 1500 * L, .08); to(kd.gain, .5 + .5 * L, .1); to(amp.gain, loud * run * .2, run ? .06 : .16);
      const gust = stray('gust', .35, 1, .5, 2.8, .7, dt), lean = stray('lean', -.8, .8, 1, 4, 1.1, dt), tone = stray('tone', .75, 1.3, .6, 3, .8, dt), blowIn = q ** 1.6; wind((.012 + (S.hills ? .01 : 0) + blowIn * .036) * (.45 + gust * .75), (230 + 520 * q) * tone, lean);
      const rub = stray('rub', .75, 1.25, .4, 2.2, .4, dt); road(q ** 1.1 * .06 * rub * (S.snow ? .6 : 1), (130 + 190 * q) * stray('rubhz', .85, 1.2, .7, 3, .5, dt)); gravel((off ? .3 : .025) * min(1, q * 2.2) * rub, 900 + 900 * q); spray(S.rain * q ** 1.3 * .035 * rub, 3000 + 1500 * q, -lean * .4);
      const pour = stray('pour', .5, 1.15, .8, 4, 1.2, dt); rain(S.rain * .016 * pour, 2700 + 900 * pour, lean * .5); leaves(S.rain * .013 * stray('leaf', .4, 1.2, .7, 3, .8, dt), 1300 * tone, -lean); roof(S.rain * (foot ? .06 : .2) * pour, 1500 * stray('tin', .85, 1.2, 2, 6, 1.5, dt));
      const boil = hot ? (W.job[1] < 2 ? 1 : W.job[1] === 2 ? .6 : .12) * clamp((W.heat - .3) * 1.8, 0, 1) : clamp((W.heat - .86) * 4, 0, .5); steam(boil * .036 * stray('puff', .35, 1.15, .12, .9, .14, dt), 3900 * stray('hiss', .8, 1.25, .3, 1.5, .5, dt)); if (boil > .2 && due('boil', .5 / boil, .12)) play('krslosh', 0, { vol: .22 * boil, pitch: rnd(1.1, 1.7) });
      const yaw = W.cam.yaw + (foot ? 0 : j.a); traffic(W, yaw); const A = { ...S, s: j.s, v: j.v, on, off }; around(A, dt); body(A, dt); hands(W, dt, foot ? 1 : .65);
    },
    // Something happened. True: it had its sound here.
    news(k, a, b, d) {
      if (k === 'jolt' || k === 'hole') { const hard = clamp(abs(d ?? b) / 9, .35, 1); bumped = max(bumped, hard); play('krbump', 30, { vol: hard, pitch: rnd(.88, 1.12), pan: rnd(-.3, .3) }); }
      else if (k === 'take') play(TAKEN[b] || 'krsoft', 0, { vol: .9, pitch: rnd(.92, 1.1) }); else if (k === 'put') play('krsoft', 0, { vol: .9, pitch: rnd(.7, .9) }); else if (k === 'part') play(a === 'tyre' ? 'krnut' : 'krmetal', 0, { pitch: rnd(.9, 1.12) });
      else if (k === 'step') { const id = JOBS[a]?.steps[b]?.id; if (id === 'hood' || id === 'shut') play('krhood', 0, { pitch: id === 'shut' ? rnd(.86, .95) : rnd(1.05, 1.15), vol: id === 'shut' ? 1 : .7 }); else if (id === 'off' || id === 'swap') play('krrubber', 0, { pitch: rnd(.9, 1.1) }); else if (id === 'loose' || id === 'tight') play('krnut', 0, { pitch: rnd(.9, 1.1) }); else if (id === 'down') play('krbump', 0, { vol: .6, pitch: rnd(.8, .95) }); else play('krmetal', 0, { pitch: rnd(.9, 1.1) }); }
      else if (k === 'out' || k === 'sit') play('krcreak', 0, { vol: .9, pitch: rnd(.85, 1.1) }); else return false; return true;
    },
    stop() { const t = now(); blow(false); master.gain.setTargetAtTime(0, t, .06); for (const [id, q] of cars) gone(id, q); setTimeout(() => { for (const n of all) { try { n.stop?.(); } catch { } n.disconnect(); } }, 900); },
  };
}
