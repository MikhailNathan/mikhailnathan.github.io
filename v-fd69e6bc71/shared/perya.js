/* Perya: what the server and the screens both need to know. The minigames' names and words, how people move, and everything that only depends on the clock.
 * drive() moves one person by one step of STEP seconds. The server runs it for everybody; your own screen runs it for you at once, so you never wait for the internet.
 * A place is x to the right, y towards you, z up, in metres. An input is [stick x, stick y, button held, number, now, head, press]:
 * now is the clock on that person's screen when the step ends, head the moment at which they saw everybody else, press exactly when the button went down (0: it did not).
 * What touches what is in perya-hits.js. It uses the same numbers as the drawing. */
const { PI, sin, cos, min, max, hypot, atan2, abs, exp, sign, floor, sqrt } = Math;
// How big people are in the minigames, next to somebody on the board or beside the winner (1). Smaller people in the same places is the same as bigger places: everybody has room, and nothing else has to move. All that belongs to a body is a part of it: how wide it is, how far hands reach, jeeps, the heights of the signs.
export const MAN = .62;
export const STEP = .05, BODY = .42 * MAN, DOWN = .95, UP = .8, W = 4.6, H = 5.8, VOID = -50, FALL = 20, STAIR = .56;
export const BALL = .5; // Banggaan: how big a ball is, on the screen and when two of them touch
export const BODY_R = BODY * .92, HIT = .28 * MAN; // how wide people are to each other, and how wide to anything that could hurt them: less than they look, so in doubt it missed
export const HUES = [['Red', '#d8432f', '●'], ['Blue', '#2f74d0', '■'], ['Yellow', '#eab42c', '▲'], ['Green', '#2f9a58', '✚'], ['Purple', '#8d58cf', '◆'], ['White', '#eee6d6', '★']]; // every colour has a shape as well
export const turn = (a, b, k) => a + atan2(sin(b - a), cos(b - a)) * k;
const at = (list, t) => { let i = list.length - 1; while (i > 0 && list[i][0] > t) i--; return i; }; // the last entry that has started

/* ---------- the minigames. kind: last (one standing), most (points), race. move: how you get around ---------- */
const walk = (speed, act, more) => ({ type: 'walk', speed, grip: 11, act, rest: 1.1, ...more }), lane = tilt => ({ tilt, box: [-4.9, 4.9, -1.5, 2.2, 0, 2.2] });
export const MINIS = {
  tinikling: { name: 'Tinikling', icon: '🎋', kind: 'last', time: 60, lives: 3, button: 'Jump', how: 'Jump just before the bamboo poles clap.', cam: lane(38), move: { type: 'still', act: 'jump', jump: 4.6, rest: .16 } },
  baha: { name: 'Baha', icon: '🌊', kind: 'last', time: 75, button: 'Shove', stick: true, how: 'Get on the roof that is called before the water comes.', move: walk(4.9, 'shove', { push: 3.9 }) },
  banggaan: { name: 'Banggaan', icon: '🔴', kind: 'last', time: 60, button: 'Dash', stick: true, how: 'Ride your ball and bump the others off the stage.', cam: { tilt: 52, box: [-4.6, 4.6, -4.5, 4.6, 0, 1.2] }, move: { type: 'walk', speed: 5, grip: 1.5, act: 'dash', dash: 4.6, rest: 1.5, open: true } },
  piko: { name: 'Piko', icon: '🔢', kind: 'last', time: 60, button: 'Jump', stick: true, how: 'Every tile falls after you step on it. Keep moving.', move: walk(4.3, 'jump', { jump: 5.8, rest: .12, open: true }) },
  pandesal: { name: 'Pandesal', icon: '🥖', kind: 'most', time: 35, button: 'Shove', stick: true, how: 'Catch the bread. Golden ones count three. Dodge the stones, or shove somebody under one.', move: walk(5.2, 'shove', { push: 3.9 }) },
  walis: { name: 'Higanteng Walis', icon: '🧹', kind: 'last', time: 60, lives: 3, button: 'Jump', stick: true, how: 'Jump over the giant broom as it sweeps round.', field: [3.4, 3.4], move: walk(3.2, 'jump', { jump: 5.8, rest: .1, round: 3.3, post: .46 }) },
  palosebo: { name: 'Palosebo', icon: '🚩', kind: 'race', time: 55, button: 'Climb', how: 'Hold to climb. Let go to rest, and hug the pole whenever a coconut falls.', cam: { tilt: 10, box: [-4.9, 4.9, 0, 0, 0, 9.4] }, move: { type: 'climb' } },
  luksong: { name: 'Luksong Baka', icon: '🐄', kind: 'last', time: 70, lives: 3, button: 'Jump', how: 'Hold longer to jump higher. Let go as the cow comes. It keeps growing.', cam: { tilt: 30, box: [-4.9, 4.9, -5.5, 4.2, 0, 2.6] }, move: { type: 'charge' } },
  tumba: { name: 'Tumbang Preso', icon: '🥫', kind: 'most', time: 50, button: 'Throw', stick: true, how: 'Throw your slipper at the can, then fetch it. The guard tags you while the can stands.', field: [3.9, 4], move: walk(4, 'throw', { rest: .5 }) },
  patintero: { name: 'Patintero', icon: '🏃', kind: 'most', time: 40, button: 'Sprint', stick: true, how: 'Run across and back. Every crossing is a point. A guard who touches you sends you back.', field: [3.9, 4], move: walk(3.9, 'dash', { dash: 3.4, rest: 2.4 }) },
  palayok: { name: 'Basag Palayok', icon: '🏺', kind: 'most', time: 40, button: 'Swing', stick: true, how: 'Remember where the pots hang. When they go up out of sight, swing where they were.', move: walk(4.2, 'swing', { rest: .8 }) },
  sipa: { name: 'Sipa', icon: '🪶', kind: 'last', time: 60, lives: 3, button: 'Kick', how: 'Kick as the sipa lands on your foot. Three perfect kicks in a row send everybody else a fast one.', field: [3.9, 2.2], cam: { tilt: 30, box: [-3.9, 3.9, -1.4, 1.7, 0, 3] }, move: { type: 'kick' } },
  karera: { name: 'Karera ng Jeep', icon: '🚙', kind: 'race', time: 55, button: 'Boost', stick: true, how: 'Five laps round the plaza. Boost into somebody from behind and they spin out.', field: [4.9, 3.7], move: { type: 'car', speed: 4.3, rest: 5 } },
  barya: { name: 'Agawan ng Barya', icon: '🪙', kind: 'most', time: 35, button: 'Shove', stick: true, how: 'Grab the coins. Shove people and they drop some.', move: walk(4.8, 'shove', { push: 4.1 }) },
  kamote: { name: 'Mainit na Kamote', icon: '🍠', kind: 'last', time: 80, button: 'Dash', stick: true, how: 'Catch somebody in your ring to pass on the hot kamote. The ring grows as it gets hotter.', move: walk(4.5, 'dash', { dash: 4.4, rest: 2.4, bump: 2.2 }) },
  hari: { name: 'Hari ng Kariton', icon: '👑', kind: 'most', time: 36, button: 'Shove', stick: true, how: 'Stand on the gold cart. Whoever is closest to the middle scores.', move: walk(4.7, 'shove', { push: 4.2 }) },
  trumpo: { name: 'Trumpo', icon: '🌀', kind: 'last', time: 55, lives: 3, button: 'Dash', stick: true, how: 'Dodge the giant spinning tops. The marks show where they come in.', move: walk(4.6, 'dash', { dash: 4.6, rest: 1.8, bump: 2.2 }) },
  lolo: { name: 'Tulog si Lolo', icon: '😴', kind: 'race', time: 45, stick: true, how: 'Take the leche flan and bring it back. Stand still when Lolo opens his eyes.', move: walk(1.8, null, { grip: 16 }) },
  pintura: { name: 'Pintura', icon: '🎨', kind: 'most', time: 30, button: 'Splash', stick: true, how: 'Paint the floor by walking. Splash paints a big patch at once.', move: walk(4.8, 'splash', { rest: 4 }) },
  sako: { name: 'Takbo, Sako!', icon: '🛢️', kind: 'race', time: 45, button: 'Hop', how: 'A giant barrel rolls after you. Hop again just as you land. Tapping in the air trips you.', cam: { tilt: 46, box: [-4.9, 4.9, -5.6, 5.8, 0, 1.6] }, move: { type: 'hop' } },
  sisiw: { name: 'Bilang Sisiw', icon: '🐥', kind: 'most', time: 28, button: '+', stick: true, how: 'Count only the yellow chicks, not the white ducks. Then set your number.', move: { type: 'dial' } },
  biik: { name: 'Habulin ang Biik', icon: '🐷', kind: 'most', time: 40, button: 'Shove', stick: true, how: 'Catch the greased piglet and hold on to it. Shove to make others drop it.', move: walk(4.6, 'shove', { push: 4 }) },
  kulay: { name: 'Color Game', icon: '🎲', kind: 'most', time: 40, button: 'Shove', stick: true, how: 'The first die shows early. Stand on a colour when the others roll. Fewer people there, more points each.', move: walk(4.8, 'shove', { push: 3.9 }) },
  hagis: { name: 'Hagis Singsing', icon: '⭕', kind: 'most', time: 30, button: 'Throw', stick: true, how: 'Slide along and ring the bottles. Far ones count more, and a golden one comes past now and then.', move: { type: 'rail', speed: 4.6, rest: .75 } },
};
export const IDS = Object.keys(MINIS), CAM = { tilt: 58, box: [-W - .2, W + .2, -H, H, 0, 1.2] };
export const sizeOf = is => MINIS[is]?.field || [W, H]; // half as wide and half as deep as the field is
for (const m of Object.values(MINIS)) { const [w, h] = m.field || [W, H]; m.move.w = w; m.move.h = h; m.cam ||= m.field ? { ...CAM, box: [-w - .2, w + .2, -h, h, 0, 1.2] } : CAM; }
// With few people in a row the camera comes closer, so everyone is bigger on a phone.
export const camOf = (is, n) => { if (is === 'board') return { tilt: 60, box: [-4.75, 4.75, -5.7, 5.7, 0, 1.4] }; const c = MINIS[is].cam, m = MINIS[is].move.type; if (is === 'sipa') { const x = max(2.3, max(...Array.from({ length: n }, (_, i) => abs(spotOf(n, i)[0]))) + 1.05); return { ...c, tilt: n > 4 ? 43 : c.tilt, box: [-x, x, n > 4 ? -1.6 : -.4, n > 4 ? 1.9 : .7, 0, n > 4 ? 2.7 : 3] }; } if (!['still', 'climb', 'charge', 'kick', 'hop'].includes(m)) return c; const x = Math.max(2.9, (n - 1) / 2 * Math.min(1.6, 8.4 / Math.max(1, n - 1)) + 1.05); return { ...c, box: [-x, x, ...c.box.slice(2)] }; };
/* How a minigame builds up to its end. RUSH: that many seconds before the end every point counts double (HIDE: nobody sees the points any more instead).
 * DUEL: one slip does not end these either: two hearts for everybody, three for two people. TOSS: whoever is out may throw tomatoes at the others. */
export const RUSH = { pandesal: 10, tumba: 12, patintero: 11, palayok: 14, barya: 10, hari: 9.5, biik: 10, kulay: 10, hagis: 9 }, HIDE = { pintura: 9 }, DUEL = ['baha', 'banggaan', 'piko', 'kamote'], TOSS = ['baha', 'banggaan', 'piko', 'walis', 'kamote', 'trumpo'], REST = 4;
export const hearts = (is, n) => MINIS[is].lives || (DUEL.includes(is) ? (n < 3 ? 3 : 2) : 0), rushAt = is => MINIS[is].time - (RUSH[is] || HIDE[is] || -99);
export const spotOf = (n, i) => { if (n < 5) return [(i - (n - 1) / 2) * 1.7, 0]; const back = Math.ceil(n / 2), row = i < back ? 0 : 1, k = row ? i - back : i, m = row ? n - back : back; return [(k - (m - 1) / 2) * 1.7 + (n % 2 || !row ? 0 : .5) - (n % 2 || row ? 0 : .35), row ? 1.25 : -1.25]; }; // Sipa: up to four in a row, more in two rows, one behind the gaps of the other
export const FIRST = 3; // seconds of counting down
export const COINS = [10, 6, 4, 3, 2, 1, 1, 1]; // for a place in a minigame

/* ---------- things that only depend on the clock ---------- */
// Tinikling: g.claps and g.taps are times. How far apart the poles are, and how high they hop on the ground.
export function poles(g, t) { let d = 9, b = 9; for (const c of g.claps) d = min(d, abs(t - c)); for (const c of g.taps) b = min(b, abs(t - c)); return { gap: .13 + .6 * min(1, max(0, d - .06) / .17), up: .16 * max(0, 1 - abs(b - .12) / .12) }; }
// Baha: how high the water stands, and which roof is safe.
export const callAt = (g, t) => { let c = null; for (const x of g.calls) if (t >= x[0]) c = x; return c; }; // [called, water, gone, colour, size of the roofs]
export function water(g, t) { const c = callAt(g, t); if (!c || t < c[1] || t > c[2]) return 0; return min(1, (t - c[1]) / .4, (c[2] - t) / .4); }
export const roofR = (g, t) => callAt(g, t)?.[4] ?? 1.7;
export const stageR = t => max(.4, 4.4 - max(0, t - 9) * .085); // Banggaan: the stage gets smaller
export const hotR = left => .8 + 1.6 * (1 - left) ** 1.3; // Kamote: how far the ring round the hot one reaches. It grows as the fuse gets shorter. left: 1 to 0
export const PIKO = { nx: 6, ny: 7, s: 1.5, drop: t => max(.36, 1.8 - t * .042), until: 26 };
export const tileAt = (T, x, y) => { const i = floor(x / T.s + T.nx / 2), j = floor(y / T.s + T.ny / 2); return i < 0 || j < 0 || i >= T.nx || j >= T.ny ? -1 : j * T.nx + i; };
export const tileXY = (T, k) => [(k % T.nx + .5 - T.nx / 2) * T.s, (floor(k / T.nx) + .5 - T.ny / 2) * T.s];
export const PAINT = { nx: 8, ny: 10, s: 1.14 }, SPLASHR = 1.85; // how far a splash of paint reaches
export const broom = (g, t) => { const [t0, a, w] = g.turns[at(g.turns, t)]; return a + (t - t0) * w; }, arms = (g, t) => (t < g.second ? 1 : 2);
export const cowY = (c, t) => 2.6 + (t - c[0]) * c[2]; // Luksong Baka: [arrives, height, speed]; people stand at y 2.6
export const topAt = (o, t) => [o[1] + o[3] * (t - o[0]), o[2] + o[4] * (t - o[0])]; // Trumpo: [from when, x, y, speed x, speed y, size]
export function napping(g, t) { for (const [stir, wake, sleep] of g.naps) { if (t >= wake && t < sleep) return 2; if (t >= stir && t < wake) return 1; } return 0; } // Tulog si Lolo: 0 asleep, 1 stirring, 2 looking
export const chickAt = (c, t) => [c[2] * (-6 + (t - c[0]) * c[3]), c[1]]; // Bilang Sisiw: [starts, y, direction, speed, 1 = chick, 0 = duck]
export const bottleX = (b, t) => b[2] * (b[6] ? (t - b[6]) * b[3] - 5.4 : (b[0] + t * b[3]) % 10 - 5); // Hagis: [where it starts, y, from which side: 1 left, -1 right, how fast, 0, points, when the golden one comes in]. They all go by from one end of the stall to the other, so every place has the same bottles in front of it
// Takbo, Sako: people stay in view and the ground runs under them. barrel() is how far it has rolled, y() where somebody stands who has done d metres.
export const SAKO = { far: 64, barrel: t => (t < 2 ? -4.2 : -4.2 + (t - 2) * 1.1 + (t - 2) ** 2 * .038), y: (d, t) => { const f = d - SAKO.barrel(t); return 4.7 - (f < 0 ? f : 10 * (1 - exp(-f / 8.5))); } };
export const PATIN = { lines: [-1.9, 0, 1.9], end: 3, start: 3.5, arm: .9 * MAN }; // arm: how far a guard's hand reaches from the middle of their body
export const TUMBA = { line: 1.5, can: [0, -2.2], ring: .7, reach: .54 }, WALIS = { len: 3.15, from: .5, up: .36 };
/* Karera: a closed road. pts is its middle line, every point [x, y, metres from the start, direction]. Walls stand at both edges, so nobody can take a short cut. */
export const TRACK = (() => {
  const P = [[0, 2.75], [2.3, 2.8], [3.95, 2.45], [4.15, .2], [3.95, -2.2], [2.7, -3.1], [1.45, -2.2], [1.05, -.75], [0, -.2], [-1.05, -.75], [-1.45, -2.2], [-2.7, -3.1], [-3.95, -2.2], [-4.15, .2], [-3.95, 2.45], [-2.3, 2.8]], n = P.length, pts = [], N = 10;
  for (let i = 0; i < n; i++) for (let k = 0; k < N; k++) { const [a, b, c, d] = [-1, 0, 1, 2].map(q => P[(i + q + n) % n]), t = k / N, f = q => .5 * (2 * b[q] + (c[q] - a[q]) * t + (2 * a[q] - 5 * b[q] + 4 * c[q] - d[q]) * t * t + (3 * b[q] - a[q] - 3 * c[q] + d[q]) * t ** 3); pts.push([f(0), f(1)]); }
  for (let r = 0; r < 70; r++) { const o = pts.map(p => [...p]); pts.forEach((p, i) => { for (const c of [0, 1]) p[c] = (o[(i + 159) % 160][c] + o[(i + 1) % 160][c]) / 2; }); } // rounder bends
  let len = 0; pts.forEach((p, i) => { const q = pts[(i + 1) % pts.length]; p[2] = len; p[3] = atan2(q[1] - p[1], q[0] - p[0]); len += hypot(q[0] - p[0], q[1] - p[1]); }); return { pts, len, wide: 1.85, laps: 5 };
})();
export function trackAt(x, y) { // s: metres along the road, off: metres from its middle (over 0 is on your right), a: which way it goes
  const T = TRACK.pts, n = T.length; let best = 1e9, out = null; for (let i = 0; i < n; i++) { const a = T[i], b = T[(i + 1) % n], dx = b[0] - a[0], dy = b[1] - a[1], l = dx * dx + dy * dy, k = max(0, min(1, ((x - a[0]) * dx + (y - a[1]) * dy) / l)), ex = x - a[0] - dx * k, ey = y - a[1] - dy * k, d = ex * ex + ey * ey; if (d < best) { best = d; const m = sqrt(l), c = b[3]; out = { s: a[2] + m * k, off: (dx * ey - dy * ex) / m, a: a[3] + atan2(sin(c - a[3]), cos(c - a[3])) * k, x: a[0] + dx * k, y: a[1] + dy * k }; } } return out;
}
// Others reach your screen a moment late. In a race that puts everybody who is beside you a whole jeep behind you, so a jeep is shown (and touched) where it must be by now: as far along the road as it drives in that time. In a jam, where it hardly moves, it stays where it was.
export function onward(q, dt) {
  if (q.done || q.out) return q; dt = max(0, min(.6, dt)) * (q.st ? .3 : 1); const k = trackAt(q.x, q.y), u = q.vx * cos(k.a) + q.vy * sin(k.a), v = u * max(0, min(1, (abs(u) - .8) / 1.4)), [x, y, a] = trackXY(k.s + v * dt, k.off), b = a - k.a, c = cos(b), s = sin(b); return { ...q, x, y, a: q.a + atan2(s, c), vx: q.vx * c - q.vy * s, vy: q.vx * s + q.vy * c };
}
export function trackXY(s, off = 0) { const T = TRACK.pts, n = T.length; s = ((s % TRACK.len) + TRACK.len) % TRACK.len; let i = n - 1; while (i > 0 && T[i][2] > s) i--; const a = T[i], b = T[(i + 1) % n], l = (i === n - 1 ? TRACK.len : b[2]) - a[2], k = (s - a[2]) / l; return [a[0] + (b[0] - a[0]) * k - sin(a[3]) * off, a[1] + (b[1] - a[1]) * k + cos(a[3]) * off, a[3]]; }
export const CAR = .66, JEEP = { half: .3 * CAR, r: .3 * CAR }; // a jeep touches with two circles, front and back
export const PALO = { top: 8.6, speed: .96 }, nutZ = (n, t) => PALO.top + 1.2 - FALL / 2 * max(0, t - n) ** 2, nutAt = (n, z) => n + Math.sqrt(max(0, PALO.top + 1.2 - z) * 2 / FALL); // a coconut that comes loose at n: how high it is, and when it gets down to z
export const plunge = left => { const s = 1 - max(0, min(1, left)); return 1 - s * (.25 + .75 * s); }; // something that falls: how high it still is, 1 to 0, with this part of its time left. It gets faster, as falling things do

/* ---------- the ground under your feet ---------- */
export function ground(id, g, o, t, x, y) {
  if (id === 'baha') { const c = callAt(g, t), w = water(g, t); for (const [rx, ry, k] of g.roofs) if (hypot(x - rx, y - ry) < roofR(g, t)) return .5 - (w && c[3] !== k ? w * .7 : 0); return 0; }
  if (id === 'banggaan') return hypot(x, y) < stageR(t) ? 0 : VOID;
  if (id === 'piko') { const k = tileAt(PIKO, x, y); return k < 0 || fallen(g, o, k, t) ? VOID : 0; }
  if (id === 'hari') return o.cart && hypot(x - o.cart[0], y - o.cart[1]) < o.cart[2] ? .4 : 0;
  return 0;
}
export const fallen = (g, o, k, t) => { const w = o.tiles?.[k]; return w > 0 && t > w + PIKO.drop(w) && (w > PIKO.until || t < w + g.back); };

/* ---------- moving ---------- */
export const FIELDS = ['x', 'y', 'z', 'vx', 'vy', 'vz', 'a', 'b', 'st', 'cd', 'ac', 'q', 'u', 'd', 'slow', 'now', 'safe', 'down', 'free', 'ret'];
export const freshBody = (x = 0, y = 0, a = PI / 2) => ({ x, y, z: 0, vx: 0, vy: 0, vz: 0, a, b: 0, st: 0, cd: 0, ac: 0, q: 0, u: 0, d: 0, slow: 1, now: 0, safe: 0, down: 0, free: 0, ret: 0 });
// st: stunned for so long. down: lying on the floor for so long, always with st. cd: the button rests. ac: the move from the button is still going on. q, u, d belong to the minigame.
// now: the clock on their own screen. safe: until when nothing can hurt them. free: until when nobody can shove them again. ret: on the way back to this y (+ 100, so 0 is nowhere); the stick does nothing until they are there.
export function drive(id, p, [sx, sy, b, , , , at = 0], dt, g, o, t) { // t: the time at the end of this step
  const M = MINIS[id].move, l = hypot(sx, sy); if (l > 1) { sx /= l; sy /= l; } p.st = max(0, p.st - dt); p.down = max(0, p.down - dt); p.cd = max(0, p.cd - dt); p.ac = max(0, p.ac - dt);
  if (p.st > 0) sx = sy = 0; const press = !!b && !p.b && p.st <= 0, free = !b && !!p.b; p.b = b ? 1 : 0; MOVE[M.type](p, { sx, sy, l, b: !!b && p.st <= 0, press, free, at: at > t - dt * 3 && at <= t ? at : t }, dt, M, id, g, o, t);
}
function land(p, f, was, dt) { if (p.z > f + .015 || p.vz > 0 || was < f - STAIR) { p.vz -= FALL * dt; p.z += p.vz * dt; if (was >= f - STAIR && p.z <= f && p.vz <= 0) { p.z = f; p.vz = 0; return true; } return false; } p.z = f; p.vz = 0; return true; }
// Keeps somebody on the field and out of whatever stands in the middle of it. Used after walking, and again after people push each other.
export function fence(M, p) {
  const { w: W, h: H } = M; if (M.type === 'car') { const k = trackAt(p.x, p.y), m = TRACK.wide / 2 - JEEP.r; if (abs(k.off) > m) { const f = m * sign(k.off), nx = -sin(k.a), ny = cos(k.a), v = p.vx * nx + p.vy * ny; p.x = k.x + nx * f; p.y = k.y + ny * f; if (v * f > 0) { p.vx -= nx * v * 1.15; p.vy -= ny * v * 1.15; const l = 1 - min(.12, abs(v) * .04); p.vx *= l; p.vy *= l; } } return; }
  if (M.round) { const r = hypot(p.x, p.y), m = M.round - BODY, i = (M.post || -BODY) + BODY; if (r > m) { p.x *= m / r; p.y *= m / r; } else if (r < i) { const [x, y] = r > .01 ? [p.x / r, p.y / r] : [-cos(p.a), -sin(p.a)]; p.x = x * i; p.y = y * i; } }
  else if (!M.open) { p.x = max(BODY - W, min(W - BODY, p.x)); p.y = max(BODY - H, min(H - BODY, p.y)); }
}
// Basag Palayok: q and u are your place on the ring. Just before new pots are hung everybody hops back to it, and while the pots are shown you may only look round.
export const HOP = .6, potsAt = (g, t) => { const k = t % g.each, r = floor(t / g.each); return r > 2 ? 'last' : k < g.show ? 'look' : k < g.hide ? 'swing' : r < 2 && k >= g.each - HOP ? 'hop' : 'after'; };
function rest(p, k, dt, g, t) {
  const s = potsAt(g, t); if (s !== 'look' && s !== 'hop') return false; if (s === 'hop') { const f = 1 - (g.each - t % g.each) / HOP, e = min(1, dt / max(dt, HOP * (1 - f) + dt)); p.x += (p.q - p.x) * e; p.y += (p.u - p.y) * e; p.z = 4 * f * (1 - f) * .55; p.a = turn(p.a, atan2(p.u, p.q), e); } else { p.x = p.q; p.y = p.u; p.z = 0; if (k.l > .15) p.a = turn(p.a, atan2(k.sy, k.sx), 1 - exp(-dt * 16)); }
  p.vx = p.vy = p.vz = 0; p.st = p.down = p.cd = p.ac = 0; return true;
}
const MOVE = {
  walk(p, k, dt, M, id, g, o, t) {
    if (id === 'palayok' && g.home && rest(p, k, dt, g, t)) return; const f0 = ground(id, g, o, t, p.x, p.y), on = p.z <= f0 + .02 && p.z >= f0 - STAIR; if (p.ret && p.st <= 0) { const d = p.ret - 100 - p.y; if (abs(d) < .3) p.ret = 0; else { k.sx = 0; k.sy = sign(d) * 1.35; k.l = 1; k.press = false; } }
    const wx = k.sx * M.speed * p.slow, wy = k.sy * M.speed * p.slow, brake = wx * p.vx + wy * p.vy < 0 ? 1.15 : k.l < .1 ? 1 : .85, e = 1 - exp(-dt * (p.st > 0 ? min(3.2, M.grip) : (on ? M.grip : M.grip * .5) * (M.grip > 5 ? brake : 1))); p.vx += (wx - p.vx) * e; p.vy += (wy - p.vy) * e; // a moment to get going, a moment to turn round
    if (k.l > .15 && p.st <= 0) p.a = turn(p.a, atan2(k.sy, k.sx), 1 - exp(-dt * 16));
    if (M.act === 'jump') { p.u = k.press ? .13 : max(0, p.u - dt); if (p.u > 0 && on && p.cd <= 0 && p.st <= 0) { p.vz = M.jump; p.z = max(p.z, f0) + .001; p.u = 0; p.d = 1; } }
    else if (k.press && M.act && p.cd <= 0 && !p.ret) { p.cd = M.rest; p.ac = .28; if (M.act === 'dash') { p.vx += cos(p.a) * M.dash; p.vy += sin(p.a) * M.dash; } if (M.act === 'shove') { p.vx += cos(p.a) * 2; p.vy += sin(p.a) * 2; } }
    p.x += p.vx * dt; p.y += p.vy * dt; fence(M, p);
    if (land(p, ground(id, g, o, t, p.x, p.y), p.z, dt) && p.d) { p.d = 0; p.cd = M.rest; p.vx *= .8; p.vy *= .8; }
  },
  still(p, k, dt, M) { p.u = k.press ? .11 : max(0, p.u - dt); if (p.u > 0 && p.z <= 0 && p.cd <= 0) { p.vz = M.jump; p.z = .001; p.u = 0; p.d = 1; } if (land(p, 0, p.z, dt) && p.d) { p.d = 0; p.cd = M.rest; } },
  // Palosebo. q: strength in your arms, 0 to 1. Grease costs more of it. d: 1 when you are at the top.
  climb(p, k, dt, M, id, g, o, t) { if (k.b) p.u = t; // u: when they last held on
    if (p.d) return; if (p.st > 0) { p.z = max(0, p.z - 2.6 * dt); p.q = min(1, p.q + dt * .5); return; } const grease = g.grease.some(([a, b]) => p.z > a && p.z < b);
    if (k.b && p.q > 0) { p.z += PALO.speed * dt; p.q -= dt * (grease ? .68 : .37); p.vz = 1; if (p.q <= 0) { p.q = 0; p.st = 1; p.vz = -1; } } else { p.vz = 0; p.q = min(1, p.q + dt * .49); p.z = max(0, p.z - (grease ? .5 : .12) * dt); } if (p.z >= PALO.top) { p.z = PALO.top; p.d = 1; }
  },
  // Luksong Baka. q: how far you have bent your knees.
  charge(p, k, dt) { const on = p.z <= 0; if (on && k.b) p.q = min(1, p.q + dt / .75); else if (on && p.q > 0) { if (p.st <= 0) { p.vz = 3.4 + 4.9 * p.q; p.z = .001; } p.q = 0; } if (!on || p.vz > 0) { p.vz -= 17 * dt; p.z += p.vz * dt; if (p.z <= 0) { p.z = 0; p.vz = 0; } } },
  // Sipa. q: when it lands on your foot, u: how long this flight takes. d: perfect kicks in a row. vz: how good the last kick was, 2 perfect, 1 good, .5 too early and weak, -1 missed. ac: just kicked. cd: it lies on the ground.
  // ret: until when the foot is still up from a kick at nothing. After one of those the next kick is a weak one at best, and there are never two weak ones in a row, so just hammering the button does not work. slow: under 1 when somebody sent you a fast one. free: counts the kicks. What counts is k.at, the exact moment of the press.
  kick(p, k, dt, M, id, g, o, t) {
    if (p.cd > 0) { p.u = 1.3; p.q = t + p.cd + p.u; if (p.cd <= dt) p.q = t + p.u; return; } if (k.press) {
      const e = k.at - p.q; if (k.at < p.ret || e < -SIPA.weak) p.ret = k.at + SIPA.busy; else if (e <= SIPA.good(t)) { const good = p.ret > 0 ? .5 : abs(e) <= SIPA.perfect ? 2 : e >= -SIPA.good(t) ? 1 : .5; if (good === .5 && p.vz === .5) { p.ret = k.at + SIPA.busy; } else { p.free++; p.vz = good; p.d = good === 2 ? p.d + 1 : 0; p.ac = .2; p.ret = 0; p.u = good === .5 ? max(.5, SIPA.fly(t) * .66) : SIPA.fly(t) * p.slow * (1 + min(.13, t * .004) * sin(p.free * 2.4 + p.x)); if (good !== .5) p.slow = 1; p.q = max(k.at, p.q - .05) + p.u; } }
    } if (t > p.q + SIPA.good(t) + STEP * 2) { // a press may arrive two steps after it was made
      p.d = 0; p.cd = 1; p.vz = -1; p.ret = 0; p.u = 1.3; p.q = t + 2.3; }
  },
  // Karera. The jeep turns towards the stick and slides a little. ac: boost.
  car(p, k, dt, M) {
    if (k.l > .2 && p.st <= 0) p.a = turn(p.a, atan2(k.sy, k.sx), 1 - exp(-dt * 7)); if (k.press && p.cd <= 0) { p.cd = M.rest; p.ac = .9; } if (p.st > .1) p.a += dt * 11; const v = p.st > 0 ? 0 : M.speed * p.slow * (k.l > .2 ? max(.35, min(1, k.l)) : 0) * (p.ac > 0 ? 1.45 : 1), e = 1 - exp(-dt * (p.st > 0 ? 2.2 : 4.2));
    p.vx += (cos(p.a) * v - p.vx) * e; p.vy += (sin(p.a) * v - p.vy) * e; p.x += p.vx * dt; p.y += p.vy * dt; fence(M, p);
  },
  // Takbo, Sako. q: metres done. u: since you landed. d: hops in a row on the beat.
  hop(p, k, dt, M, id, g, o, t) { const on = p.z <= 0; if (p.q < SAKO.far) { if (on) { p.u += dt; if (k.press) { p.d = p.u < .24 ? min(6, p.d + 1) : p.u < .42 ? max(0, p.d - 1) : 0; p.vz = 3.5; p.z = .001; p.vx = (2.45 + p.d * .085) * p.slow; p.u = 0; } } else { if (k.press && p.z > .12) { p.st = .75; p.d = 0; p.vx *= .3; } p.vz -= 17 * dt; p.z += p.vz * dt; p.q = min(SAKO.far, p.q + p.vx * dt); if (p.z <= 0) { p.z = 0; p.vz = 0; p.u = 0; } } } else p.z = p.vz = 0; p.y = SAKO.y(p.q, t); p.a = -PI / 2; },
  // Bilang Sisiw. q: your number. u: until a stick that is held counts again: one press is one step, and holding goes on after a moment. d: steps since it is held.
  dial(p, k, dt, M, id, g, o, t) { p.u = max(0, p.u - dt); if (t < g.ask) return; const by = k.press ? 1 : p.u <= 0 && abs(k.sx || -k.sy) > .5 ? sign(abs(k.sx) > .5 ? k.sx : -k.sy) : 0; if (by) { p.q = max(0, min(30, floor(p.q) + by)); if (!k.press) { p.u = p.d ? .16 : .36; p.d = 1; } } if (abs(k.sx) < .3 && abs(k.sy) < .3) p.u = p.d = 0; },
  // Hagis. Everybody has their own place at the stall, equally wide. u: its middle, q: how far you can go from there.
  rail(p, k, dt, M) { p.vx += (k.sx * M.speed - p.vx) * (1 - exp(-dt * 12)); p.x = max(p.u - p.q, min(p.u + p.q, p.x + p.vx * dt)); p.a = -PI / 2; if (k.press && p.cd <= 0) { p.cd = M.rest; p.ac = .28; } },
};
export const SIPA = { foot: [-.16 * MAN, .56 * MAN, .5 * MAN], perfect: .07, weak: .36, busy: .36, good: t => max(.11, .17 - t * .001), fly: t => max(.62, 1.4 - t * .0165) }; // seconds before or after it lands. foot: where it lands, seen from the middle of the person

/* ---------- the match ---------- */
export const GOALS = { r5: ['5 rounds', 'rounds', 5], r7: ['7 rounds', 'rounds', 7], r10: ['10 rounds', 'rounds', 10], w3: ['First to 3 wins', 'wins', 3], w5: ['First to 5 wins', 'wins', 5], w10: ['First to 10 wins', 'wins', 10] };
export const TEAMS = [['Pula', '#d8432f'], ['Asul', '#2f74d0']];
