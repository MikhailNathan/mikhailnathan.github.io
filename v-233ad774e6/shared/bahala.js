// The machines of Bahala Na: what they are called and the one sentence you read before they start, with how to do best (win) and how you go out (risk). all: whoever survives did best. Used by the rules and the screen.
export const MACHINES = {
  bantay: { win: 'Steal the most bolts:', risk: 'Still holding when he is awake: you are out.', name: 'Tulog ang Bantay', en: 'The guard is asleep', how: 'Hold the button to steal bolts while the guard sleeps, and let go before he wakes up.', kind: ['nerve'] },
  boiler: { win: 'Hang on the longest over 3 tries, added up:', risk: 'Holding when it bursts: you are out.', name: 'Kapit Lang', en: 'Just hang on', how: 'The longer you hang on, the more you earn, but let go before the boiler bursts.', kind: ['nerve', 'people'] },
  saw: { win: 'Stop closest to the saw, 3 runs added up:', risk: 'Brake too late: you are out.', name: 'Lagari', en: 'The saw', how: 'Your cart rolls towards the saw: brake as close to it as you dare.', kind: ['nerve', 'skill'] },
  plates: { win: 'Punch the most plates:', risk: 'Fewer than 4 in time: you are out.', name: 'Butasan', en: 'The punch press', how: 'Punch holes to copy the pattern, and finish 4 plates before the press comes down.', kind: ['skill'] },
  pistons: { win: 'Remember the longest row:', risk: 'One wrong tap: you are out.', name: 'Sunod-Sunod', en: 'One after another', how: 'Watch which pistons jump, then tap them in the same order.', kind: ['skill'] },
  crowd: { all: true, win: 'Still be standing after the last round:', risk: 'On the heaviest platform: you are out.', name: 'Siksikan', en: 'Packed in', how: 'Pick a platform in secret: the heaviest one falls, and a crate weighs as much as a person.', kind: ['people'] },
  split: { win: 'Go home with the most bolts:', risk: 'Two or more people grab: they are all out.', name: 'Hati Tayo', en: 'Let’s split it', how: 'Share the bolts or grab them all, but if more than one person grabs, the machine fries them.', kind: ['people'] },
  pasa: { all: true, win: 'Still be standing at the end:', risk: 'It goes off in your hands: you are out.', name: 'Pasa-Pasa', en: 'Pass it on', how: 'Pass the lit firecracker to someone else before it goes off.', kind: ['people', 'nerve'] },
};
export const NEED = 4, PLATES = 9, RUNS = 3, LEVELS = 6; // plates you must finish, plates there are, tries on the boiler and the saw, rounds of the pistons
// Where the cart is after t seconds, 0 to 100 (the saw).
export const cartAt = (g, t) => Math.max(0, g.v * t + g.a * t * t / 2);
export const pressure = (g, t) => Math.min(100, g.p0 + g.rate * Math.max(0, t - g.t0) / 1000);
export const BOLTS = 2; // stolen per second
export const flip = (bits, n) => { let o = 0; for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) if (bits >> (y * n + x) & 1) o |= 1 << (y * n + n - 1 - x); return o; };
