/* Perya: what the server and the screens both need to know. The minigames' names and words, how people move, and everything that only depends on the clock.
 * drive() moves one person by one step of STEP seconds. The server runs it for everybody; your own screen runs it for you at once, so you never wait for the internet.
 * A place is x to the right, y towards you, z up, in metres. An input is [stick x, stick y, button held]. */
const { PI, sin, cos, min, max, hypot, atan2, abs, exp, sign, floor } = Math;
export const STEP = .05, BODY = .42, W = 4.6, H = 5.8, VOID = -50, FALL = 20, STAIR = .56;
export const BALL = .72; // Banggaan: how big a ball is, on the screen and when two of them touch
export const HUES = [['Red', '#d8432f', '●'], ['Blue', '#2f74d0', '■'], ['Yellow', '#eab42c', '▲'], ['Green', '#2f9a58', '✚'], ['Purple', '#8d58cf', '◆'], ['White', '#eee6d6', '★']]; // every colour has a shape as well
export const turn = (a, b, k) => a + atan2(sin(b - a), cos(b - a)) * k;
const at = (list, t) => { let i = list.length - 1; while (i > 0 && list[i][0] > t) i--; return i; }; // the last entry that has started

/* ---------- the minigames. kind: last (one standing), most (points), race. move: how you get around ---------- */
const walk = (speed, act, more) => ({ type: 'walk', speed, grip: 11, act, rest: 1.1, ...more }), lane = tilt => ({ tilt, box: [-4.9, 4.9, -1.5, 2.2, 0, 3] });
export const MINIS = {
  tinikling: { name: 'Tinikling', icon: '🎋', kind: 'last', time: 60, lives: 3, button: 'Jump', how: 'Jump just before the bamboo poles clap.', cam: lane(38), move: { type: 'still', act: 'jump', jump: 4.6, rest: .16 } },
  baha: { name: 'Baha', icon: '🌊', kind: 'last', time: 75, button: 'Shove', stick: true, how: 'Get on the roof that is called before the water comes.', move: walk(4.9, 'shove', { push: 7 }) },
  banggaan: { name: 'Banggaan', icon: '🔴', kind: 'last', time: 60, button: 'Dash', stick: true, how: 'Ride your ball and bump the others off the stage.', cam: { tilt: 56, box: [-4.9, 4.9, -4.9, 4.9, 0, 1.6] }, move: { type: 'walk', speed: 5, grip: 1.5, act: 'dash', dash: 4.6, rest: 1.5, open: true } },
  piko: { name: 'Piko', icon: '🔢', kind: 'last', time: 60, button: 'Jump', stick: true, how: 'Every tile falls after you step on it. Keep moving.', move: walk(4.3, 'jump', { jump: 5.8, rest: .12, open: true }) },
  pandesal: { name: 'Pandesal', icon: '🥖', kind: 'most', time: 35, button: 'Shove', stick: true, how: 'Catch the bread. Golden ones count three. Dodge the stones, or shove somebody under one.', move: walk(5.2, 'shove', { push: 7 }) },
  walis: { name: 'Higanteng Walis', icon: '🧹', kind: 'last', time: 60, lives: 3, button: 'Jump', stick: true, how: 'Jump over the giant broom as it sweeps round.', cam: { tilt: 54, box: [-4.9, 4.9, -4.9, 4.9, 0, 1.6] }, move: walk(3.6, 'jump', { jump: 5.4, rest: .14, round: 4.4, post: .46 }) },
  palosebo: { name: 'Palosebo', icon: '🚩', kind: 'race', time: 45, button: 'Climb', how: 'Hold to climb. Let go to rest, and hug the pole whenever a coconut falls.', cam: { tilt: 10, box: [-4.9, 4.9, 0, 0, 0, 9.4] }, move: { type: 'climb' } },
  luksong: { name: 'Luksong Baka', icon: '🐄', kind: 'last', time: 70, lives: 3, button: 'Jump', how: 'Hold longer to jump higher. Let go as the cow comes. It keeps growing.', cam: { tilt: 30, box: [-4.9, 4.9, -5.5, 4.2, 0, 2.6] }, move: { type: 'charge' } },
  tumba: { name: 'Tumbang Preso', icon: '🥫', kind: 'most', time: 50, button: 'Throw', stick: true, how: 'Throw your slipper at the can, then fetch it. The guard tags you while the can stands.', move: walk(4.5, 'throw', { rest: .5 }) },
  patintero: { name: 'Patintero', icon: '🏃', kind: 'most', time: 40, button: 'Sprint', stick: true, how: 'Cross to the other side and back. Every crossing in a row is worth one more, until a guard gets you.', move: walk(4.2, 'dash', { dash: 5, rest: 2.6 }) },
  palayok: { name: 'Basag Palayok', icon: '🏺', kind: 'most', time: 40, button: 'Swing', stick: true, how: 'Remember where the pots hang. When they go up out of sight, swing where they were.', move: walk(4.2, 'swing', { rest: .8 }) },
  sipa: { name: 'Sipa', icon: '🪶', kind: 'last', time: 60, lives: 3, button: 'Kick', how: 'Kick when the ring meets your foot. Three perfect kicks in a row send everybody else a nasty one.', cam: lane(28), move: { type: 'kick' } },
  karera: { name: 'Karera ng Jeep', icon: '🚙', kind: 'race', time: 50, button: 'Boost', stick: true, how: 'Five laps round the plaza. Boost into somebody and they spin out.', move: { type: 'car', speed: 5.4, rest: 5 } },
  barya: { name: 'Agawan ng Barya', icon: '🪙', kind: 'most', time: 35, button: 'Shove', stick: true, how: 'Grab the coins. Shove people and they drop some.', move: walk(4.8, 'shove', { push: 8 }) },
  kamote: { name: 'Mainit na Kamote', icon: '🍠', kind: 'last', time: 80, button: 'Dash', stick: true, how: 'Touch somebody to pass on the hot kamote before it pops.', move: walk(4.5, 'dash', { dash: 5, rest: 2.4 }) },
  hari: { name: 'Hari ng Kariton', icon: '👑', kind: 'most', time: 36, button: 'Shove', stick: true, how: 'Stand on the gold cart. Whoever is closest to the middle scores.', move: walk(4.7, 'shove', { push: 8.5 }) },
  trumpo: { name: 'Trumpo', icon: '🌀', kind: 'last', time: 55, lives: 2, button: 'Dash', stick: true, how: 'Dodge the giant spinning tops. The marks show where they come in.', move: walk(4.6, 'dash', { dash: 5.2, rest: 1.8 }) },
  lolo: { name: 'Tulog si Lolo', icon: '😴', kind: 'race', time: 45, stick: true, how: 'Take the leche flan and bring it back. Stand still when Lolo opens his eyes.', move: walk(2.1, null, { grip: 16 }) },
  pintura: { name: 'Pintura', icon: '🎨', kind: 'most', time: 30, button: 'Splash', stick: true, how: 'Paint the floor by walking. Splash paints a big patch at once.', move: walk(4.8, 'splash', { rest: 4 }) },
  sako: { name: 'Takbo, Sako!', icon: '🛢️', kind: 'race', time: 45, button: 'Hop', how: 'A giant barrel rolls after you. Hop again just as you land. Tapping in the air trips you.', cam: { tilt: 46, box: [-4.9, 4.9, -5.6, 5.8, 0, 1.6] }, move: { type: 'hop' } },
  sisiw: { name: 'Bilang Sisiw', icon: '🐥', kind: 'most', time: 18, button: '+1', stick: true, how: 'Count only the yellow chicks, not the white ducks. Then set your number.', move: { type: 'dial' } },
  biik: { name: 'Habulin ang Biik', icon: '🐷', kind: 'most', time: 40, button: 'Shove', stick: true, how: 'Catch the greased piglet and hold on to it. Shove to make others drop it.', move: walk(4.6, 'shove', { push: 7.5 }) },
  kulay: { name: 'Color Game', icon: '🎲', kind: 'most', time: 40, button: 'Shove', stick: true, how: 'Stand on a colour before three dice roll. Every match is a point, and three of a kind is a jackpot of ten.', move: walk(4.8, 'shove', { push: 7 }) },
  hagis: { name: 'Hagis Singsing', icon: '⭕', kind: 'most', time: 30, button: 'Throw', stick: true, how: 'Slide along and ring the bottles. Far ones count more, and a golden one comes past now and then.', move: { type: 'rail', speed: 4.6, rest: .75 } },
};
export const IDS = Object.keys(MINIS), CAM = { tilt: 58, box: [-W - .2, W + .2, -H, H, 0, 1.2] };
for (const m of Object.values(MINIS)) m.cam ||= CAM;
// With few people in a row the camera comes closer, so everyone is bigger on a phone.
export const camOf = (is, n) => { if (is === 'board') return { tilt: 60, box: [-4.75, 4.75, -5.7, 5.7, 0, 1.4] }; const c = MINIS[is].cam, m = MINIS[is].move.type; if (!['still', 'climb', 'charge', 'kick', 'hop'].includes(m)) return c; const x = Math.max(2.9, (n - 1) / 2 * Math.min(1.6, 8.4 / Math.max(1, n - 1)) + 1.05); return { ...c, box: [-x, x, ...c.box.slice(2)] }; };
/* How a minigame builds up to its end. RUSH: that many seconds before the end every point counts double (HIDE: nobody sees the points any more instead).
 * DUEL: with this many people or fewer, elimination gives everybody some hearts, or it would be over after one slip. TOSS: whoever is out may throw tomatoes at the others. */
export const RUSH = { pandesal: 10, tumba: 12, patintero: 11, palayok: 14, barya: 10, hari: 9.5, biik: 10, kulay: 10, hagis: 9 }, HIDE = { pintura: 9 }, DUEL = { baha: 4, banggaan: 3, piko: 5, kamote: 4 }, TOSS = ['baha', 'banggaan', 'piko', 'walis', 'kamote', 'trumpo'], REST = 4;
export const hearts = (is, n) => MINIS[is].lives || (n <= DUEL[is] ? (n < 3 ? 3 : 2) : 0), rushAt = is => MINIS[is].time - (RUSH[is] || HIDE[is] || -99);
export const FIRST = 3; // seconds of counting down
export const COINS = [10, 6, 4, 3, 2, 1, 1, 1]; // for a place in a minigame

/* ---------- things that only depend on the clock ---------- */
// Tinikling: g.claps and g.taps are times. How far apart the poles are, and how high they hop on the ground.
export function poles(g, t) { let d = 9, b = 9; for (const c of g.claps) d = min(d, abs(t - c)); for (const c of g.taps) b = min(b, abs(t - c)); return { gap: .13 + .6 * min(1, max(0, d - .06) / .17), up: .16 * max(0, 1 - abs(b - .12) / .12) }; }
// Baha: how high the water stands, and which roof is safe.
export const callAt = (g, t) => { let c = null; for (const x of g.calls) if (t >= x[0]) c = x; return c; }; // [called, water, gone, colour, size of the roofs]
export function water(g, t) { const c = callAt(g, t); if (!c || t < c[1] || t > c[2]) return 0; return min(1, (t - c[1]) / .4, (c[2] - t) / .4); }
export const roofR = (g, t) => callAt(g, t)?.[4] ?? 1.7;
export const stageR = t => max(.4, 4.6 - max(0, t - 9) * .09); // Banggaan: the stage gets smaller
export const PIKO = { nx: 6, ny: 7, s: 1.5, drop: t => max(.36, .95 - t * .014), until: 26 };
export const tileAt = (T, x, y) => { const i = floor(x / T.s + T.nx / 2), j = floor(y / T.s + T.ny / 2); return i < 0 || j < 0 || i >= T.nx || j >= T.ny ? -1 : j * T.nx + i; };
export const tileXY = (T, k) => [(k % T.nx + .5 - T.nx / 2) * T.s, (floor(k / T.nx) + .5 - T.ny / 2) * T.s];
export const PAINT = { nx: 8, ny: 10, s: 1.14 };
export const broom = (g, t) => { const [t0, a, w] = g.turns[at(g.turns, t)]; return a + (t - t0) * w; }, arms = (g, t) => (t < g.second ? 1 : 2);
export const cowY = (c, t) => 2.6 + (t - c[0]) * c[2]; // Luksong Baka: [arrives, height, speed]; people stand at y 2.6
export const topAt = (o, t) => [o[1] + o[3] * (t - o[0]), o[2] + o[4] * (t - o[0])]; // Trumpo: [from when, x, y, speed x, speed y, size]
export function napping(g, t) { for (const [stir, wake, sleep] of g.naps) { if (t >= wake && t < sleep) return 2; if (t >= stir && t < wake) return 1; } return 0; } // Tulog si Lolo: 0 asleep, 1 stirring, 2 looking
export const chickAt = (c, t) => [c[2] * (-6 + (t - c[0]) * c[3]), c[1]]; // Bilang Sisiw: [starts, y, direction, speed, 1 = chick, 0 = duck]
export const bottleX = (b, t) => b[6] ? -5.4 + (t - b[6]) * 2.1 : b[0] + b[2] * sin(t * b[3] + b[4]); // Hagis: [x, y, how far it slides, how fast, where it starts]
// Takbo, Sako: people stay in view and the ground runs under them. barrel() is how far it has rolled, y() where somebody stands who has done d metres.
export const SAKO = { far: 40, barrel: t => (t < 2 ? -3.4 : -3.4 + (t - 2) * 1.68 + (t - 2) ** 2 * .036), y: (d, t) => { const f = d - SAKO.barrel(t); return 4.7 - (f < 0 ? f : 10 * (1 - exp(-f / 8.5))); } };
export const PATIN = { lines: [-2.3, 0, 2.3], end: 4.3 };
export const TRACK = { a: 3.15, b: 4.25, wide: 1.2, laps: 5 };
export const trackOff = (x, y) => hypot(x / TRACK.a, y / TRACK.b); // 1 in the middle of the road
export const PALO = { top: 8.6 }, nutZ = (n, t) => PALO.top + 1.2 - FALL / 2 * max(0, t - n) ** 2, nutAt = (n, z) => n + Math.sqrt(max(0, PALO.top + 1.2 - z) * 2 / FALL); // a coconut that comes loose at n: how high it is, and when it gets down to z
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
export const FIELDS = ['x', 'y', 'z', 'vx', 'vy', 'vz', 'a', 'b', 'st', 'cd', 'ac', 'q', 'u', 'd', 'slow'];
export const freshBody = (x = 0, y = 0, a = PI / 2) => ({ x, y, z: 0, vx: 0, vy: 0, vz: 0, a, b: 0, st: 0, cd: 0, ac: 0, q: 0, u: 0, d: 0, slow: 1 });
// st: stunned for so long. cd: the button rests. ac: the move from the button is still going on. q, u, d belong to the minigame.
export function drive(id, p, [sx, sy, b], dt, g, o, t) {
  const M = MINIS[id].move, l = hypot(sx, sy); if (l > 1) { sx /= l; sy /= l; } p.st = max(0, p.st - dt); p.cd = max(0, p.cd - dt); p.ac = max(0, p.ac - dt);
  if (p.st > 0) sx = sy = 0; const press = !!b && !p.b && p.st <= 0, free = !b && !!p.b; p.b = b ? 1 : 0; MOVE[M.type](p, { sx, sy, l, b: !!b && p.st <= 0, press, free }, dt, M, id, g, o, t);
}
function land(p, f, was, dt) { if (p.z > f + .015 || p.vz > 0 || was < f - STAIR) { p.vz -= FALL * dt; p.z += p.vz * dt; if (was >= f - STAIR && p.z <= f && p.vz <= 0) { p.z = f; p.vz = 0; return true; } return false; } p.z = f; p.vz = 0; return true; }
// Keeps somebody on the field and out of whatever stands in the middle of it. Used after walking, and again after people push each other.
export function fence(M, p) {
  if (M.type === 'car') { const q = trackOff(p.x, p.y); if (q < .5) { const m = .5 / max(.01, q); p.x *= m; p.y *= m; p.vx *= .7; p.vy *= .7; } p.x = max(.5 - W, min(W - .5, p.x)); p.y = max(.5 - H, min(H - .5, p.y)); return; }
  if (M.round) { const r = hypot(p.x, p.y), m = M.round - BODY, i = (M.post || -BODY) + BODY; if (r > m) { p.x *= m / r; p.y *= m / r; } else if (r < i) { const [x, y] = r > .01 ? [p.x / r, p.y / r] : [-cos(p.a), -sin(p.a)]; p.x = x * i; p.y = y * i; } }
  else if (!M.open) { p.x = max(BODY - W, min(W - BODY, p.x)); p.y = max(BODY - H, min(H - BODY, p.y)); }
}
const MOVE = {
  walk(p, k, dt, M, id, g, o, t) {
    const f0 = ground(id, g, o, t, p.x, p.y), on = p.z <= f0 + .02 && p.z >= f0 - STAIR, e = 1 - exp(-dt * (p.st > 0 ? min(2.6, M.grip) : on ? M.grip : M.grip * .55)); p.vx += (k.sx * M.speed * p.slow - p.vx) * e; p.vy += (k.sy * M.speed * p.slow - p.vy) * e;
    if (k.l > .15 && p.st <= 0) p.a = turn(p.a, atan2(k.sy, k.sx), 1 - exp(-dt * 16));
    if (M.act === 'jump') { p.u = k.press ? .13 : max(0, p.u - dt); if (p.u > 0 && on && p.cd <= 0) { p.vz = M.jump; p.z = max(p.z, f0) + .001; p.u = 0; p.d = 1; } }
    else if (k.press && M.act && p.cd <= 0) { p.cd = M.rest; p.ac = .28; if (M.act === 'dash') { p.vx += cos(p.a) * M.dash; p.vy += sin(p.a) * M.dash; } if (M.act === 'shove') { p.vx += cos(p.a) * 2.6; p.vy += sin(p.a) * 2.6; } }
    p.x += p.vx * dt; p.y += p.vy * dt;
    fence(M, p);
    if (land(p, ground(id, g, o, t, p.x, p.y), p.z, dt) && p.d) { p.d = 0; p.cd = M.rest; }
  },
  still(p, k, dt, M) { p.u = k.press ? .11 : max(0, p.u - dt); if (p.u > 0 && p.z <= 0 && p.cd <= 0) { p.vz = M.jump; p.z = .001; p.u = 0; p.d = 1; } if (land(p, 0, p.z, dt) && p.d) { p.d = 0; p.cd = M.rest; } },
  // Palosebo. q: strength in your arms, 0 to 1. Grease costs more of it. d: 1 when you are at the top.
  climb(p, k, dt, M, id, g) {
    if (p.d) return; if (p.st > 0) { p.z = max(0, p.z - 2.6 * dt); p.q = min(1, p.q + dt * .5); return; } const grease = g.grease.some(([a, b]) => p.z > a && p.z < b);
    if (k.b && p.q > 0) { p.z += 1.35 * dt; p.q -= dt * (grease ? .75 : .38); p.vz = 1; if (p.q <= 0) { p.q = 0; p.st = 1; p.vz = -1; } } else { p.vz = 0; p.q = min(1, p.q + dt * .46); p.z = max(0, p.z - (grease ? .5 : .12) * dt); } if (p.z >= PALO.top) { p.z = PALO.top; p.d = 1; }
  },
  // Luksong Baka. q: how far you have bent your knees.
  charge(p, k, dt) { const on = p.z <= 0; if (on && k.b) p.q = min(1, p.q + dt / .75); else if (on && p.q > 0) { if (p.st <= 0) { p.vz = 3.4 + 4.9 * p.q; p.z = .001; } p.q = 0; } if (!on || p.vz > 0) { p.vz -= 17 * dt; p.z += p.vz * dt; if (p.z <= 0) { p.z = 0; p.vz = 0; } } },
  // Sipa. q: seconds until it is at your foot. u: how long this flight takes, shorter for everybody as time goes by. d: kicks in a row. ac: just kicked. cd: it lies on the ground. slow: under 1 when somebody sent you a nasty one.
  kick(p, k, dt, M, id, g, o, t) { if (p.cd > 0) { p.q = p.u = 1.15; return; } p.q -= dt; if (k.press && p.ac <= 0) { if (abs(p.q) <= .15) { p.d++; p.ac = .16; p.vz = abs(p.q) <= .06 ? 2 : 1; p.u = max(.42, 1.12 - t * .0165) * p.slow; p.slow = 1; p.q = p.u; } else if (p.q < .45) drop(p); } if (p.q < -.15) drop(p); },
  // Karera. The jeep turns towards the stick and slides a little. ac: boost.
  car(p, k, dt, M) {
    if (k.l > .2 && p.st <= 0) p.a = turn(p.a, atan2(k.sy, k.sx), 1 - exp(-dt * 5.5)); if (k.press && p.cd <= 0) { p.cd = M.rest; p.ac = .9; } if (p.st > .1) p.a += dt * 13; const r = trackOff(p.x, p.y), off = r < .66 || r > 1.38, v = (p.st > 0 ? 0 : M.speed * p.slow * max(.25, min(1, k.l))) * (off ? .55 : 1) * (p.ac > 0 ? 1.5 : 1), e = 1 - exp(-dt * 3.4);
    p.vx += (cos(p.a) * v - p.vx) * e; p.vy += (sin(p.a) * v - p.vy) * e; p.x += p.vx * dt; p.y += p.vy * dt; fence(M, p);
  },
  // Takbo, Sako. q: metres done. u: since you landed. d: hops in a row on the beat.
  hop(p, k, dt, M, id, g, o, t) { const on = p.z <= 0; if (p.q < SAKO.far) { if (on) { p.u += dt; if (k.press) { p.d = p.u < .24 ? min(6, p.d + 1) : 0; p.vz = 3.5; p.z = .001; p.vx = 1.9 + p.d * .27; p.u = 0; } } else { if (k.press && p.z > .12) { p.st = .75; p.d = 0; p.vx *= .3; } p.vz -= 17 * dt; p.z += p.vz * dt; p.q = min(SAKO.far, p.q + p.vx * dt); if (p.z <= 0) { p.z = 0; p.vz = 0; p.u = 0; } } } else p.z = p.vz = 0; p.y = SAKO.y(p.q, t); p.a = -PI / 2; },
  // Bilang Sisiw. q: your number. u: until the stick counts again.
  dial(p, k, dt, M, id, g, o, t) { p.u = max(0, p.u - dt); if (t < g.ask) return; const by = k.press ? 1 : p.u <= 0 && abs(k.sx || -k.sy) > .5 ? sign(abs(k.sx) > .5 ? k.sx : -k.sy) : 0; if (by) { p.q = max(0, min(30, p.q + by)); if (!k.press) p.u = .24; } if (abs(k.sx) < .3 && abs(k.sy) < .3) p.u = 0; },
  rail(p, k, dt, M) { p.vx += (k.sx * M.speed - p.vx) * (1 - exp(-dt * 12)); p.x = max(BODY - W, min(W - BODY, p.x + p.vx * dt)); p.a = -PI / 2; if (k.press && p.cd <= 0) { p.cd = M.rest; p.ac = .28; } },
};
function drop(p) { p.d = 0; p.cd = 1; p.q = p.u = 1.15; p.vz = -1; }

/* ---------- the match ---------- */
export const GOALS = { r5: ['5 rounds', 'rounds', 5], r7: ['7 rounds', 'rounds', 7], r10: ['10 rounds', 'rounds', 10], w3: ['First to 3 wins', 'wins', 3], w5: ['First to 5 wins', 'wins', 5], w10: ['First to 10 wins', 'wins', 10] };
export const TEAMS = [['Pula', '#d8432f'], ['Asul', '#2f74d0']];
