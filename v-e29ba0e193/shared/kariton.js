/* Kariton: the road, the jeep and everything that can go wrong with it. The server decides with this, and the driver's own screen runs the same thing at once, so steering never waits for the internet.
 * Two ways to say where something is. On the road: s metres from the start, d metres right of the middle line. At the jeep: x metres to the front, z metres to the right, for whoever got out.
 * In the world x and z lie flat, y is up, and a heading h looks along (cos h, sin h), so a bigger heading is a turn to the right. */
const { min, max, abs, sin, cos, tan, hypot, floor, PI, sign, atan2, sqrt } = Math;
export const clamp = (v, a, b) => max(a, min(b, v)), LONG = 3400, GATE = LONG - 60, HALF = 3.4, EDGE = 5.4, WALL = 8.4, LANE = 1.65, BASE = 2.05, TOP = 16.5;
export const hash = (a, b = 0, c = 0) => { let h = Math.imul(a | 0, 374761393) ^ Math.imul(b | 0, 668265263) ^ Math.imul(c | 0, 1274126177); h = Math.imul(h ^ (h >>> 13), 1274126177); return ((h ^ (h >>> 16)) >>> 0) / 4294967296; };

/* ---------- the road ---------- */
// How sharply it bends (one over the radius, right is more than 0) and how high it lies. Long lazy bends, straight at both ends.
// At GATE the mountain road goes into a cloud, and on the other side of it lies Burnham Park: the very same park as in Clean Baguio, in its own metres. You come along the street on its north side, turn in, and follow the lake to the boat landing.
export const PARK = { x: 124, z: -41.9, h: -PI }, TURN = 40, CORNER = 6; const SWING = Math.acos(1 - 6.9 / (2 * TURN)); // the street lies 6.9 m outside the ring road
const LEGS = [[74, 0], [TURN * SWING, -1 / TURN], [TURN * SWING, 1 / TURN], [0, 0], [CORNER * PI / 2, -1 / CORNER], [60, 0]]; LEGS[3][0] = PARK.x + 50 - LEGS[0][0] - 2 * TURN * sin(SWING); // straight on until the corner at x -50
const LEG = []; { let s = 0, { x, z, h } = PARK; for (const [l, k] of LEGS) { LEG.push({ s, l, k, x, z, h }); if (k) { x += (sin(h + k * l) - sin(h)) / k; z -= (cos(h + k * l) - cos(h)) / k; h += k * l; } else { x += cos(h) * l; z += sin(h) * l; } s += l; } }
export const NEAR = 12, RING = GATE + LEG[3].s, BEND = [GATE + LEG[4].s, GATE + LEG[5].s], END = BEND[1] + 37, LAST = END + 20; // END: beside the boat landing
const legAt = u => { let i = LEG.length - 1; while (i && u < LEG[i].s) i--; return LEG[i]; };
const inPark = (s, d = 0) => { const u = s - GATE, q = legAt(u), l = u - q.s, h = q.h + q.k * l, x = q.k ? q.x + (sin(h) - sin(q.h)) / q.k : q.x + cos(h) * l, z = q.k ? q.z - (cos(h) - cos(q.h)) / q.k : q.z + sin(h) * l; return { x: x - sin(h) * d, y: 0, z: z + cos(h) * d, h }; };
// Cars that stand at the edge of the ring road in the park: [metres along the road, metres to the right, half its length]
export const PARKED = [[15, -36.9], [8, -36.9], [-20, -37]].map(([x, z]) => [RING + LEG[3].x - x, -35 - z, 2.6]).concat([[BEND[1] + 7, 1.9, 3.3]]);
// How far left and right the jeep can go: the fields, or the kerbs of the park and whoever is parked there.
export function sides(s) { if (s < GATE) return [-WALL, WALL]; const k = clamp((s - RING + 24) / 24, 0, 1); let lo = -2.7 + .5 * k + 1.15 * clamp(2 - abs(s - (BEND[0] + BEND[1]) / 2) / 5, 0, 1), hi = 2.7 - .5 * k; for (const [q, d, l] of PARKED) hi = min(hi, mixed(d - 1.75, hi, clamp((abs(s - q) - l - 1.5) / 18, 0, 1))); return [lo, hi]; }
const mixed = (a, b, k) => a + (b - a) * k;
// How fast the old jeep wants to go in the park, slower at the corner.
export const paceAt = s => (s < GATE ? TOP : mixed(4.8, mixed(TOP, 8.5, clamp((s - GATE) / 60, 0, 1)), clamp(max(BEND[0] - 4 - s, s - BEND[1]) / 12, 0, 1)));
const calmEnds = s => clamp((s - 60) / 160, 0, 1) * clamp((LONG - 160 - s) / 160, 0, 1);
export const bend = s => s >= GATE ? legAt(s - GATE).k : calmEnds(s) * (.0031 * sin(s / 97 + .6) + .0027 * sin(s / 211 + 2.1) + .0012 * sin(s / 53));
export const high = s => s >= GATE ? 0 : calmEnds(s) * (1.5 * sin(s / 173) + .9 * sin(s / 88 + 1.3)), slope = s => (high(s + 1) - high(s - 1)) / 2;
const STEP = 2, N = LONG / STEP + 120, X = new Float64Array(N + 1), Z = new Float64Array(N + 1), H = new Float64Array(N + 1), BACK = 60; // the picture goes on a little before the start and after the end
{ let h = -.4, x = 0, z = 0; for (let i = 0; i <= N; i++) { X[i] = x; Z[i] = z; H[i] = h; const m = h + bend((i - BACK) * STEP) * STEP / 2; x += cos(m) * STEP; z += sin(m) * STEP; h += bend((i - BACK + .5) * STEP) * STEP; } }
export const FROM = -BACK * STEP, TO = (N - BACK) * STEP;
// The mountain road and the park are two places. side: which of the two you look from, when you ask for something a little before or behind the cloud.
export function at(s, d = 0, park = s >= GATE) { if (park) return inPark(s, d); return onHill(s, d); }
export function onHill(s, d = 0) { const f = clamp(s / STEP + BACK, 0, N - .001), i = floor(f), k = f - i, h = H[i] + (H[i + 1] - H[i]) * k; return { x: X[i] + (X[i + 1] - X[i]) * k - sin(h) * d, y: s >= GATE ? 0 : high(s), z: Z[i] + (Z[i + 1] - Z[i]) * k + cos(h) * d, h }; }

/* ---------- what is on the road: the same for everyone, worked out from one number ---------- */
export const KINDS = { hole: 'Pothole', rice: 'Rice drying', trike: 'Tricycle', jeepney: 'Jeepney', carabao: 'Carabao' };
const BODY = { trike: [1.5, .95], jeepney: [3.4, 1.15], carabao: [.6, 1.5] }; // half the length along the road, half the width across it
// Nobody leaves rice on the road in the rain: where it rains or snows (it starts 160 m before the new weather) it is taken in, and lies under a cover beside the road.
export const wetAt = (air, s) => (air || []).some(([from, k], i) => (k === 'rain' || k === 'snow') && s > (i ? from - 170 : -1e9) && s < (air[i + 1]?.[0] ?? 1e9));
export function hazards(seed, much = 1, air = null) {
  const out = [], n = i => hash(seed, i, 7); let s = 170, i = 0;
  while (s < GATE - 130) {
    const q = n(i * 5), side = n(i * 5 + 1) < .68 ? 1 : -1, id = out.length;
    if (q < .56) { const m = 1 + floor(n(i * 5 + 2) * 2.7); for (let k = 0; k < m; k++) out.push({ id: id + k, k: 'hole', s: s + k * (3.4 + n(i * 5 + 3) * 3), d: side * (.5 + hash(seed, i, k + 20) * 2.1), r: .42 + hash(seed, i, k + 30) * .34, turn: hash(seed, i, k + 40) * 6 }); }
    else if (q < .7) { const long = 10 + n(i * 5 + 2) * 10, dry = !wetAt(air, s) && !wetAt(air, s + long); out.push({ id, k: dry ? 'rice' : 'heap', s, d: dry ? 2.15 * side : 5.5 * side, long, wide: 1.05 }); }
    else if (q < .82) s < GATE - 360 && out.push({ id, k: 'trike', s, d: LANE + .25, v: 5.2 });
    else if (q < .92) out.push({ id, k: 'jeepney', s: s + 70, d: -LANE - .1, v: -9.5 });
    else out.push({ id, k: 'carabao', s, d: 0, side });
    s += (46 + n(i * 5 + 4) * 66) / much; i++;
  }
  return out;
}
export const WAKE = { trike: 95, jeepney: 230, carabao: 85 }; // how far ahead of the jeep they start to move
// Where a moving one is now. on: [when it started, when somebody blew the horn at it]
// on: when it set off, when somebody honked at it, and for a tricycle: when it braked behind a jeep that stood still, and how softly.
export function whereIs(h, on, t) {
  const rest = on?.[2] && t > on[2] ? 1 : 0; if (rest) t = on[2] + on[3] * (1 - Math.exp((on[2] - t) / on[3]));
  if (!on) return h.k === 'jeepney' ? null : { s: h.s, d: h.k === 'carabao' ? -6.6 * h.side : h.d, a: 0, v: 0 }; const T = max(0, t - on[0]), horn = on[1] ? max(0, t - on[1]) : 0;
  if (h.k === 'carabao') { const w = T * .95 + horn * 1.3, d = -6.6 * h.side + min(13.6, w) * h.side; return { s: h.s, d, a: PI / 2 * h.side, v: w < 13.6 ? 1 : 0 }; }
  const s = h.s + h.v * T; if (h.k === 'jeepney') return s < h.s - 520 ? null : { s, d: h.d, a: PI, v: h.v };
  const over = clamp((T - 30) / 3, 0, 1) || clamp(horn / 1.6, 0, 1) * clamp(1 - (horn - 9) / 2, 0, 1); return T > 70 ? null : { s: h.s + h.v * min(T, 33) + (T > 33 ? max(0, 1 - (T - 33) / 60) : 0), d: h.d + over * 2.7, a: 0, v: T < 33 && !rest ? h.v : 0 };
}
// Potholes a wheel went through between two moments, and whether you are in the rice.
export function holesHit(list, a, b) { const out = []; if (b.s === a.s) return out; for (const h of list) { if (h.k !== 'hole' || h.s < min(a.s, b.s) - 2 || h.s > max(a.s, b.s) + 2) continue; for (const ax of [1.02, -1.02]) { const p = a.s + ax, q = b.s + ax; if ((p - h.s) * (q - h.s) > 0 || p === h.s) continue; const d = b.d + sin(b.a) * ax; for (const z of [-.66, .66]) if (abs(d + z - h.d) < h.r + .07) { out.push([h, (ax > 0 ? 0 : 2) + (z > 0 ? 1 : 0)]); break; } } } return out; }
export const inRice = (list, j) => list.find(h => h.k === 'rice' && j.s > h.s - 1.4 && j.s < h.s + h.long + 1.4 && abs(j.d - h.d) < h.wide + .55);

/* ---------- driving ---------- */
export const parked = () => ({ s: 0, d: 2.6, a: 0, v: 0, steer: 0, rev: false });
/* j is changed in place. inp: gas and brake 0 to 1, turn -1 to 1. c: power (0 without an engine), push (how many hands), flat (0, or the side that drags: -1, 1), hazards, on, t, help (steers along with the bends). Gives what it bumped into. */
export function drive(j, inp, dt, c) {
  const old = { s: j.s, d: j.d, a: j.a }, out = { holes: [], bump: null, rice: null }, off = abs(j.d) > HALF + .3, k = bend(j.s), { gas = 0, brake = 0, turn = 0 } = inp;
  if (brake > .1) { if (!j.held && j.v < .4) j.rev = true; j.held = true; } else { j.rev = false; j.held = false; }
  const vmax = c.flat ? 4.4 : min(off ? 7 : TOP, paceAt(j.s)), n = c.push || 0; let acc = -slope(j.s) * 6 * min(1, abs(j.v) + n * .4);
  if (gas > .02 && c.power > 0 && j.v < vmax) acc += gas * c.power * 3.7 * (1 - max(0, j.v) / (vmax * 1.06)) + (j.v < 3 ? .5 * gas : 0); if (n && j.v < 1.3 + n * .45) acc += .55 + .4 * n;
  if (brake > .1) acc += j.rev && c.power > 0 ? (j.v > -2.4 ? -1.9 * brake : 0) : -sign(j.v) * min(8.2 * brake, abs(j.v) / dt); const roll = .22 + .0022 * j.v * j.v + (off ? .9 : 0) + (c.flat ? .8 : 0) + (gas < .02 && c.power > 0 ? .5 : 0) + (j.v > vmax ? 3 : 0), still = !n && gas < .02 && brake <= .1 && abs(j.v) < .25;
  j.v += acc * dt; j.v -= sign(j.v) * min(abs(j.v), roll * dt); if (still) j.v = 0;
  const most = .52 / (1 + max(0, j.v) ** 2 / 46), along = c.help === false ? 0 : (1 - min(1, abs(turn) * 1.6)) * (Math.atan(BASE * k) - clamp(j.a, -.3, .3) * .32), want = clamp(turn * most + along + (c.flat || 0) * .035 * min(1, j.v / 3), -.55, .55); j.steer += clamp(want - j.steer, -dt * 1.9, dt * 1.9);
  const ds = j.v * cos(j.a) / max(.4, 1 - j.d * k) * dt; j.d += j.v * sin(j.a) * dt; j.a = clamp(j.a + j.v * tan(j.steer) / BASE * dt - k * ds, -1.15, 1.15); j.s = clamp(j.s + ds, -40, LAST);
  const [lo, hi] = sides(j.s), over = j.d < lo ? -1 : j.d > hi ? 1 : 0; if (over) { j.d = over < 0 ? lo : hi; if (over * j.a * sign(j.v || 1) > 0) j.a *= .8; j.v *= 1 - min(.5, dt * (j.s < GATE ? 3 : .6)); }
  if (c.hazards) {
    out.holes = holesHit(c.hazards, old, j); if (out.holes.length) j.v *= .94; out.rice = inRice(c.hazards, j) || null; if (out.rice && abs(j.v) > 5) j.v -= sign(j.v) * dt * 2.2;
    for (const h of c.hazards) { const B = BODY[h.k]; if (!B || abs(h.s - j.s) > 560) continue; const w = whereIs(h, c.on?.[h.id], c.t || 0); if (!w || abs(w.s - j.s) > 8) continue; const L = B[0] + 1.75, D = B[1] + .78, x = w.s - j.s, z = w.d - j.d; if (abs(x) >= L || abs(z) >= D) continue;
      // give way on the side where you are least inside each other
      if (L - abs(x) < (D - abs(z)) * 1.7) { j.s = w.s - sign(x) * L; const rel = j.v - w.v * (h.k === 'carabao' ? 0 : 1); if (rel * x > 0) { out.bump = [h, abs(rel)]; j.v = h.k === 'jeepney' ? -1 : h.k === 'trike' ? min(j.v, w.v * .7) : 0; } } else { j.d = w.d - sign(z || 1) * D; if (j.a * z > 0) j.a *= -.2; out.bump = [h, 1]; j.v *= .9; } }
  }
  return out;
}

/* ---------- the jeep, seen from above ---------- */
export const SEATS = [{ x: -.1, z: -.39, name: 'Driver' }, { x: -.1, z: .39, name: 'Navigator' }, { x: -1.02, z: -.36, name: 'Back left' }, { x: -1.02, z: .36, name: 'Back right' }];
export const WHEELS = [{ x: 1.02, z: -.68 }, { x: 1.02, z: .68 }, { x: -1.02, z: -.68 }, { x: -1.02, z: .68 }], WHEEL = ['front left', 'front right', 'back left', 'back right'];
const BOX = [1.88, .84], BODYR = .34, YARD = 7.5;
export const doorOf = i => ({ x: SEATS[i].x + (i > 1 ? -.15 : 0), z: sign(SEATS[i].z) * 1.42 });
export function walk(p, dx, dz, most = YARD) { // on foot around the jeep: never through it, never far away
  p.x += dx; p.z += dz; const X0 = BOX[0] + BODYR, Z0 = BOX[1] + BODYR; if (abs(p.x) < X0 && abs(p.z) < Z0) { if (X0 - abs(p.x) < Z0 - abs(p.z)) p.x = (sign(p.x) || 1) * X0; else p.z = (sign(p.z) || 1) * Z0; } const r = hypot(p.x, p.z); if (r > most) { p.x *= most / r; p.z *= most / r; }
}
// Where to walk next to get to (x, z) without going through the jeep.
export function around(p, x, z) {
  const X1 = BOX[0] + BODYR - .03, Z1 = BOX[1] + BODYR - .03, blocked = (a, b, c, d) => { let lo = 0, hi = 1; for (const [o, q, m] of [[a, c - a, X1], [b, d - b, Z1]]) { if (abs(q) < 1e-6) { if (abs(o) >= m) return false; continue; } let u = (-m - o) / q, v = (m - o) / q; if (u > v) [u, v] = [v, u]; lo = max(lo, u); hi = min(hi, v); } return hi - lo > 1e-3; };
  if (!blocked(p.x, p.z, x, z)) return { x, z }; let best = null, far = 1e9; const C = [[1, 1], [1, -1], [-1, 1], [-1, -1]].map(([a, b]) => [a * (BOX[0] + BODYR + .08), b * (BOX[1] + BODYR + .08)]);
  for (const c of C) if (!blocked(p.x, p.z, ...c)) { const near = hypot(c[0] - p.x, c[1] - p.z); if (near < .1) continue; const rest = blocked(...c, x, z) ? min(...C.filter(e => e !== c && !blocked(...c, ...e)).map(e => hypot(e[0] - c[0], e[1] - c[1]) + hypot(x - e[0], z - e[1]))) : hypot(x - c[0], z - c[1]); if (near + rest < far) { far = near + rest; best = c; } }
  return best ? { x: best[0], z: best[1] } : { x, z };
}

/* ---------- what breaks, and the hands that fix it ---------- */
/* Every step is one movement at one place. need: seconds for one person who does it well; two people are quicker. move: pump (up and down), turn (round and round), rub (side to side), hold.
 * tool: what you must have in your hands (none: bare hands). parts: how many separate things there are to do, one after the other. leaves: the tool stays there when the step is done. */
export const ITEMS = { jack: { name: 'jack' }, wrench: { name: 'wrench' }, spare: { name: 'spare tyre', tail: .1 }, fan: { name: 'piece of cardboard' }, rag: { name: 'rag' }, can: { name: 'water can', tail: -.53 }, brush: { name: 'brush' } };
const HOOD = { id: 'hood', at: 'front', name: 'Open the hood', move: 'hold', need: .9 }, SHUT = { id: 'shut', at: 'front', name: 'Close the hood', move: 'hold', need: .8 };
export const JOBS = {
  tyre: { name: 'Flat tyre', feel: 'The jeep pulls to one side', kit: ['jack', 'wrench'], steps: [{ id: 'jack', at: 'wheel', name: 'Pump the jack', move: 'pump', need: 3.6, tool: 'jack', leaves: true }, { id: 'loose', at: 'wheel', name: 'Loosen the nuts', move: 'turn', need: 5, tool: 'wrench', parts: 5, part: 'nut' }, { id: 'off', at: 'wheel', name: 'Pull the flat tyre off', move: 'hold', need: 1.2 }, { id: 'swap', at: 'wheel', name: 'Put the spare on', move: 'hold', need: 1.4, tool: 'spare', leaves: true }, { id: 'tight', at: 'wheel', name: 'Tighten the nuts', move: 'turn', need: 5, tool: 'wrench', parts: 5, part: 'nut' }, { id: 'down', at: 'wheel', name: 'Let the jeep down', move: 'pump', need: 1.6 }] },
  heat: { name: 'The radiator is boiling', feel: 'The needle climbs into the red', kit: ['fan', 'rag'], steps: [HOOD, { id: 'cool', at: 'front', name: 'Fan it until it is cool', move: 'rub', need: 6, slow: .3, tool: 'fan' }, { id: 'cap', at: 'front', name: 'Turn the hot cap off', move: 'turn', need: 2, tool: 'rag' }, { id: 'pour', at: 'front', name: 'Pour in water', move: 'hold', need: 3.2, tool: 'can' }, SHUT] },
  battery: { name: 'The battery is dead', feel: 'The lights go weak and the engine coughs', kit: ['brush', 'wrench'], steps: [HOOD, { id: 'scrub', at: 'front', name: 'Scrub the battery ends', move: 'rub', need: 4.4, tool: 'brush', parts: 2, part: 'end' }, { id: 'clamp', at: 'front', name: 'Tighten the clamps', move: 'turn', need: 3.4, tool: 'wrench', parts: 2, part: 'clamp' }, SHUT] },
};
export const stepOf = job => job && JOBS[job.k]?.steps[job.step], partOf = job => { const n = stepOf(job)?.parts || 1; return min(n - 1, floor(job.w * n + 1e-6)); };
export const hasItem = (job, k) => !!job && !!ITEMS[k] && JOBS[job.k].steps.some(q => q.tool === k), usedUp = (job, k) => JOBS[job.k].steps.findLastIndex(q => q.tool === k) < job.step; // used up: nobody needs it any more
// The toolbox stands a few steps from the work, its things in a row before it. The spare tyre and the water can hang on the tail.
export const kitOf = job => { if (job.k !== 'tyre') return { x: .55, z: 1.72 }; const w = WHEELS[job.wheel]; return { x: w.x - sign(w.x) * 1.75, z: sign(w.z) * 1.72 }; };
export function itemAt(job, k) { if (ITEMS[k].tail !== undefined) return { x: -1.86, z: ITEMS[k].tail, tail: true }; const t = kitOf(job), i = JOBS[job.k].kit.indexOf(k); return { x: t.x + (i ? .5 : -.5), z: t.z - sign(t.z) * .06 }; }
export const standFor = (job, k) => { const a = itemAt(job, k); return a.tail ? { x: -2.42, z: a.z } : { x: a.x, z: a.z + sign(a.z) * .62 }; }, TAKE = 1.45;
/* What is best to do now for somebody holding `mine`, while the others hold `theirs`: use the tool, take it, take it over from somebody, get the next one ready, or lend a hand. The page lights up exactly this, and the bots do it too. */
export function best(job, mine, theirs = []) {
  const q = stepOf(job); if (!q) return null; if (!q.tool || mine === q.tool) return { do: 'use' }; if (!theirs.includes(q.tool)) return { do: 'take', k: q.tool };
  const next = JOBS[job.k].steps.slice(job.step + 1).find(n => n.tool && n.tool !== q.tool && n.tool !== mine && !theirs.includes(n.tool)); return next && !(mine && !usedUp(job, mine)) ? { do: 'take', k: next.tool, ready: true } : { do: 'help' };
}
export const hoodUp = job => !!job && job.k !== 'tyre' && job.step > 0;
const FRONT = [{ x: 2.32, z: 0 }, { x: 2.3, z: -.55 }, { x: 2.3, z: .55 }, { x: 1.7, z: 1.28 }], REAR = [{ x: -2.3, z: 0 }, { x: -2.3, z: -.55 }, { x: -2.3, z: .55 }, { x: -2.3, z: 1 }];
// Where player number i stands for the job, and where to push.
export const jobSpot = (job, i = 0) => { if (!job) return null; if (job.k !== 'tyre') return FRONT[i % 4]; const w = WHEELS[job.wheel]; return { x: w.x + [0, .85, -.85, .1][i % 4], z: sign(w.z) * [1.38, 1.5, 1.5, 2.1][i % 4] }; }, pushSpot = i => REAR[i % 4];
export const REACH = 1.15;
export function spotOf(p, job, v) { // what somebody on foot can do right here: 'fix', 'push' or nothing
  if (job && abs(v) < .3) { if (job.k === 'tyre') { const w = WHEELS[job.wheel]; if (hypot(p.x - w.x, p.z - sign(w.z) * 1.4) < REACH) return 'fix'; } else if (p.x > 1.35 && hypot(p.x - 2.1, p.z) < 1.5) return 'fix'; }
  return p.x < -1.85 && abs(p.z) < 1.35 && p.x > -3.2 ? 'push' : null;
}
export const engineCan = s => s.on && !(s.job?.k === 'heat' && s.heat >= 1) && s.job?.k !== 'battery' && !s.dry;
export const flatSide = job => (job?.k === 'tyre' ? (job.wheel % 2 ? 1 : -1) : 0);
export const nextHazards = (list, j, far = 260) => list.filter(h => h.s + (h.long || 0) > j.s - 3 && h.s < j.s + far);
export { atan2, sqrt };
