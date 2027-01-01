/* The Pabitin of Casa Suwerte: a bamboo frame full of prizes under the ceiling, as at a fiesta. The house puts a little in with every bet anybody makes, on top of what the bet pays; nothing is taken from the bet. At a moment the server drew it comes down, and everybody in the room gets the same share, also who only watches.
 * What lies in it counts in tansan. The time runs only while people play, so waiting brings nothing, and it does not run faster for more or smaller bets. The whole is shared, so more people in the room never make it more. The server and the page use this file. */
export const PAB = { base: 40, part: .005, poker: 100, wait: [6, 14], calm: 60000, stay: 180000 }; // base: what the house puts in to begin with; part: of every bet; poker: of a hand at poker no more than this counts (people play for each other's caps there); wait: minutes of play; calm: after so long without a bet the time stands still; stay: who came later than this gets a share of the next one
export const adds = (game, bet) => (game === 'pk' ? Math.min(PAB.poker, bet) : bet) * PAB.part;
export const share = (n, people) => (people ? Math.floor(n / people) : 0);
/* For the eye: how many of the prizes hang there, for the eye: more with more in it. */
export const PRIZES = 16, hanging = n => Math.max(5, Math.min(PRIZES, Math.round(4 + Math.sqrt(Math.max(0, n)) * .7)));
