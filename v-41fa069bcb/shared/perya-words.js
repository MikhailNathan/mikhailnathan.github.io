/* Perya in words. For every minigame: goal (how you win, under 45 letters), do (what you do, with the button's name), hurt (what costs you). Read in three seconds by somebody who never played it.
 * now(W, i) in a minigame says what matters to one person at this moment, when that changes during the game: { goal, loud }. loud is shown big for a moment, goal stays.
 * why: the usual cause in this minigame, for when nothing better is known. null: nothing there knocks you down.
 * BY[why](by, who): one sentence that says what hit somebody. by: the name of who did it, or nothing. who: 'you' or a name. */
import { TRACK } from './perya.js';
export const WORDS = {
  tinikling: { goal: 'Be the last one with hearts left', do: 'Jump just before the bamboo poles clap together.', hurt: 'On the ground when they clap: one heart.', why: 'clap' },
  baha: { goal: 'Be the last one who stays dry', do: 'Run to the roof that is called and stand on it. Shove others off.', hurt: 'Not on that roof when the water comes: you are washed away.', why: 'water' },
  banggaan: { goal: 'Be the last one on the stage', do: 'Roll your ball and Dash into the others. The stage gets smaller.', hurt: 'Roll over the edge and you fall.', why: 'fell' },
  piko: { goal: 'Be the last one who has not fallen', do: 'Keep moving. Every tile falls after you step on it. Jump over the holes.', hurt: 'Stand still or miss a jump and you fall.', why: 'fell' },
  pandesal: { goal: 'Catch the most bread', do: 'Stand where bread lands. Golden bread counts three. Shove others off a good spot.', hurt: 'A stone on your head: two points less.', why: 'stone' },
  walis: { goal: 'Be the last one with hearts left', do: 'Jump over the giant broom every time it comes round.', hurt: 'The broom sweeps you: one heart.', why: 'broom' },
  palosebo: { goal: 'Be the first at the flag', do: 'Hold Climb to go up. Let go to rest your arms.', hurt: 'Tired arms slip. Rest when a coconut falls, or it knocks you down.', why: 'coconut' },
  luksong: { goal: 'Be the last one with hearts left', do: 'Hold Jump to bend your knees, and let go as the cow comes. Longer is higher.', hurt: 'Touch the cow: one heart. It keeps growing.', why: 'cow' },
  tumba: { goal: 'Get the most points', do: 'Throw your slipper at the can: 2 points. Bring it back over the line: 1 more.', hurt: 'Past the line while the can stands, the guard can tag you. Then you guard.', why: 'guard',
    now: (W, i) => (W.o.guard === undefined || W.o.guard < 0 ? null : W.o.guard === i ? { goal: W.o.up ? 'You guard: tag whoever crosses the line' : 'Quick, put the can back in its ring!', loud: 'You are the guard!' } : { goal: (W.o.hand || []).includes(i) ? 'Throw your slipper at the can' : W.o.up ? 'Fetch your slipper, and do not get tagged' : 'The can is down. Fetch your slipper now!', loud: 'You throw now!' }) },
  patintero: { goal: 'Cross the most times', do: 'Run past the guards to the other side, then back. Sprint gets you through a gap.', hurt: 'A guard touches you: back to where you started.', why: 'guard' },
  palayok: { goal: 'Break the pots with the most points', do: 'Remember where the pots hang. When they are hidden, go there and Swing.', hurt: 'The blue pot has water in it: one point less.', why: null },
  sipa: { goal: 'Be the last one with hearts left', do: 'Kick when the ring turns gold. Three perfect kicks send the others a fast one.', hurt: 'The sipa touches the ground: one heart.', why: 'drop' },
  karera: { goal: `Be the first to finish ${['', 'one', 'two', 'three', 'four', 'five', 'six'][TRACK.laps]} laps`, do: 'Boost on the straight parts. Right behind a jeep you go faster: use that to pass.', hurt: 'Grass slows you down, and a jeep that boosts into you spins you round.', why: 'car' },
  barya: { goal: 'Have the most coins at the end', do: 'Run over coins to pick them up. A bag is worth five.', hurt: 'A Shove makes you drop three.', why: 'shoved' },
  kamote: { goal: 'Be the last one left', do: 'Got the hot kamote? Catch somebody in the ring to pass it on. Dash to get closer.', hurt: 'The ring grows. Whoever holds it when it pops is hit.', why: 'kamote',
    now: (W, i) => (W.o.hot ? W.o.hot.some(h => h[0] === i) ? { goal: 'You have it! Catch somebody in your ring', loud: 'You have it! Pass it on!' } : { goal: 'Stay out of the ring of the hot kamote' } : null) },
  hari: { goal: 'Stand on the gold cart the longest', do: 'Only the one closest to the middle scores. Shove the others off.', hurt: 'The cart rolls away and gets smaller.', why: 'shoved' },
  trumpo: { goal: 'Be the last one with hearts left', do: 'Stay away from the spinning tops. Red arrows show where they come in. Dash to escape.', hurt: 'A top touches you: one heart.', why: 'top' },
  lolo: { goal: 'Be the first to bring back a leche flan', do: 'Sneak to the table and back. Stand still when Lolo opens his eyes.', hurt: 'He sees you move: his slipper sends you back.', why: 'lolo',
    now: (W, i) => { const p = W.people[i]; return p?.n ? { goal: 'Bring the flan back to the yellow line', loud: 'Now bring it back!' } : { goal: 'Get a leche flan and bring it back' }; } },
  pintura: { goal: 'Have the most floor in your colour', do: 'Walk to paint. Splash paints a big patch at once.', hurt: 'Others can paint over yours.', why: null },
  sako: { goal: 'Be the first over the finish line', do: 'Press Hop again just as you land. Good rhythm makes you faster.', hurt: 'Press in the air and you trip. The barrel flattens you.', why: 'barrel' },
  sisiw: { goal: 'Guess closest to how many yellow chicks', do: 'Count only the yellow chicks. Then press +1 until your number is right.', hurt: 'White ducks do not count.', why: null },
  biik: { goal: 'Hold the piglet the longest', do: 'Run into the piglet to catch it, then run away with it.', hurt: 'A Shove makes you drop it. It slips away by itself as well.', why: 'shoved' },
  kulay: { goal: 'Get the most matching dice', do: 'Be on a colour when the count ends. A die pays 3 to one alone there, 2 to two, else 1.', hurt: 'The first die shows early, so everyone wants that colour. Shove them off it.', why: 'shoved' },
  hagis: { goal: 'Get the most points', do: 'Slide left and right and Throw rings over the bottles. Far ones count more.', hurt: 'A ring that misses scores nothing.', why: null },
};
const at = who => (who === 'you' ? 'your' : `${who}'s`), your = (who, a, b) => (who === 'you' ? `You ${a}` : `${who} ${b}`);
export const BY = {
  broom: (by, who = 'you') => `The broom swept ${who} away`, broom2: (by, who = 'you') => `The second broom swept ${who} away`, clap: (by, who = 'you') => `The poles clapped on ${at(who)} feet`,
  water: (by, who = 'you') => `The water got ${who}`, fell: (by, who = 'you') => (by ? `${by} pushed ${who} over the edge` : your(who, 'fell over the edge', 'fell over the edge')), shoved: (by, who = 'you') => `${by || 'Somebody'} shoved ${who}`,
  stone: (by, who = 'you') => `A stone hit ${who}`, cow: (by, who = 'you') => your(who, 'touched the cow', 'touched the cow'), guard: (by, who = 'you') => `${by || 'A guard'} tagged ${who}`,
  drop: (by, who = 'you') => `The sipa hit the ground${who === 'you' ? '' : ` for ${who}`}`, kamote: (by, who = 'you') => `The kamote popped in ${at(who)} hands`, top: (by, who = 'you') => `A spinning top hit ${who}`,
  lolo: (by, who = 'you') => `Lolo saw ${who} move`, barrel: (by, who = 'you') => `The barrel rolled over ${who}`, tomato: (by, who = 'you') => `${by ? `${by}'s` : 'A'} tomato hit ${who}`, coconut: (by, who = 'you') => `A coconut hit ${who}`,
  slip: (by, who = 'you') => your(who, 'ran out of strength and slipped', 'ran out of strength and slipped'), car: (by, who = 'you') => `${by || 'A jeep'} bumped ${who} into a spin`, time: (by, who = 'you') => your(who, 'ran out of time', 'ran out of time'),
};
export const cause = (is, why, by, who) => { const f = BY[why || WORDS[is]?.why]; return f ? f(by === 'You' ? 'You' : by, who) : ''; };
/* Why somebody won, for the sign and the table. kind: last, most or race; l: what the server says about the round (tie, n, sum, at). */
export function reason(is, kind, l, best) {
  const n = l.n[best[0]], many = best.length > 1; if (l.tie === 'hearts') return 'Most hearts left'; if (l.tie === 'perfect') return 'Same hearts, but more perfect kicks'; if (l.tie === 'unhurt') return 'Same hearts, but unhurt for longer';
  if (is === 'sisiw') return `There were ${l.sum}. ${l.tie === 'first' ? 'Same guess, but set it first' : n === l.sum ? 'Exactly right' : 'The closest guess'}`;
  if (l.tie === 'first') return `${kind === 'most' ? `${n} point${n === 1 ? '' : 's'}. ` : ''}Same as the next, but got there first`; if (l.tie === 'closer') return 'Very close, and the nearest one wins';
  if (kind === 'most') return `${n} point${n === 1 ? '' : 's'}${many ? ' each' : ', the most'}`; if (kind === 'race') return n === null ? 'Nobody made it, and this was the furthest' : `Finished in ${n.toFixed(1)} seconds`;
  return many ? 'Still in at the end' : 'Last one standing';
}
export const WHYS = Object.keys(BY);
