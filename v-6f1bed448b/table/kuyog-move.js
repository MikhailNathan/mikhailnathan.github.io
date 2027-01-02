// Kuyog: how bodies move. Only numbers, no drawing, so the tests can check that feet stay where they were put down.
const { min, max, sin, cos, PI, hypot, atan2, acos, abs } = Math, clamp = (x, a, b) => max(a, min(b, x)), ease = x => x * x * (3 - 2 * x);

/* ---------- people: two legs with knees. Sizes in the character's own measure, hip to ankle is about .45. ---------- */
export const HIP = .52, ANKLE = .07, THIGH = .24, SHIN = .235;
// v: speed. reach: how far a foot lands ahead of the hip. down: which part of a step it stands on the ground. cycle: how far two steps bring you.
export function gait(v) { const reach = clamp(.1 + v * .05, .1, .23), down = clamp(.66 - v * .11, .36, .62); return { reach, down, cycle: 2 * reach / down }; }
// Where a foot is. u: 0 to 1 through two steps. On the ground it goes back exactly as fast as the body goes forward. tip: toes down.
export function foot(u, { reach, down }) {
  u -= Math.floor(u); if (u < down) { const q = u / down, off = max(0, q - .6) / .4; return { z: reach * (1 - 2 * q), y: off * off * .035, tip: off * off * .55 - max(0, .2 - q) * 1.2 }; }
  const q = (u - down) / (1 - down); return { z: -reach + 2 * reach * ease(q), y: .035 * (1 - q) + sin(PI * q ** .8) * (.06 + reach * .55), tip: .55 + sin(PI * q) * .35 - ease(q) * .79 };
}
// Hip and knee for a foot at (z, y) below a hip at height h. Both in radians, forward and bent.
export function leg(z, y, h) { const d = h - y - ANKLE, l = clamp(hypot(z, d), .1, THIGH + SHIN - .002); return { hip: atan2(z, d) + acos(clamp((THIGH ** 2 + l * l - SHIN ** 2) / (2 * THIGH * l), -1, 1)), knee: PI - acos(clamp((THIGH ** 2 + SHIN ** 2 - l * l) / (2 * THIGH * SHIN), -1, 1)) }; }
export const hipAt = (u, { reach, down }, run) => HIP - run * (.012 + reach * .19 + .028 * cos(4 * PI * (u - down / 2)));

/* ---------- monsters: their legs swing on the graphics card, see skin() in kuyog-foes.js ---------- */
export const DOWN = .55, PACE = { tiyanak: .14, nuno: 0, sigbin: .2, manika: .16, pasatsat: .12, salamin: 0 }; // PACE: short legs, short steps
export const paceOf = (k, speed, tall) => PACE[k] ?? clamp(.2 + .09 * speed / tall, .2, .42);
export const turnOf = (v, tall, pace) => (pace ? min(24, PI * DOWN * v / (tall * pace)) : 0); // radians a second, so that a foot on the ground does not slide

/* ---------- how they fall ---------- */
export const WAY = { ligaw: 'ghost', ginang: 'ghost', donya: 'ghost', bundat: 'burst', tiyanak: 'flip', nuno: 'sink', madre: 'ghost', reyna: 'ghost', paring: 'ghost', salamin: 'burst', sigbin: 'flip' }, LAST = { back: .95, ghost: .7, burst: .5, flip: .85, sink: .6, calm: .35 };
export const lastOf = (way, big) => LAST[way] * (big === 2 ? 2.2 : big ? 1.35 : 1);
// f: 0 to 1. y: up, tilt: over backwards, slide: how far back, wide and high: scale. All of them start at the pose they stood in and end under the floor or at nothing.
export function fallen(way, f) {
  const gone = clamp((f - .66) / .34, 0, 1), under = gone * gone;
  if (way === 'calm') return { y: 0, tilt: 0, slide: 0, wide: 1 - f, high: 1 - f };
  if (way === 'ghost') return { y: f * .7, tilt: f * .25, slide: f * .25, wide: 1 - ease(f), high: (1 + f * .5) * (1 - f ** 4) };
  if (way === 'burst') { const q = min(1, f / .35), r = clamp((f - .35) / .65, 0, 1); return { y: 0, tilt: 0, slide: 0, wide: 1 + .22 * ease(q) + .25 * r - 1.47 * r ** 4, high: 1 + .08 * ease(q) - 1.06 * ease(r) }; }
  if (way === 'sink') return { y: -f * f * 1.3, tilt: sin(f * PI) * .15, slide: 0, wide: 1 - .2 * f, high: 1 - .3 * f };
  const down = clamp(f / .44, 0, 1), back = clamp((f - .44) / .18, 0, 1), flat = way === 'flip' ? PI : 1.5; // it falls faster and faster, knocks up once, lies still and sinks
  return { y: (way === 'flip' ? sin(PI * down) * .5 + down * .5 : down * down * .12) - under * (way === 'flip' ? 1.1 : .55), tilt: flat * down * down - sin(PI * back) * .13, slide: (1 - (1 - down) ** 2) * .4, wide: 1, high: 1 };
}
