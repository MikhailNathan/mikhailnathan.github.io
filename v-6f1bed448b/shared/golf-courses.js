/* The holes of Golf-golfan. Three places with six holes each, all our own: a barangay on the day of its fiesta, the rice terraces below a volcano, and the forest of the engkanto at night.
 * A hole is described with the parts of golf-kit.js. The start is at z 0 and you play away from yourself, towards -z. way() is the path from the start to the hole: the camera, the arrow and the bots follow it.
 * par is what somebody who knows the hole needs. tip is one plain line for the first look. */
import { kit, finish, arc, ring, rect } from './golf-kit.js';
import { CUP } from './golf.js';
const jeep = m => ({ mat: 'metal', look: 'jeep', parts: [{ k: 'box', y: .62, w: 1.5, h: .42, d: .66 }, { k: 'box', x: -.18, y: 1.36, w: 1.2, h: .32, d: .62 }], ...m }), sheet = m => ({ mat: 'mud', look: 'sheet', go: 'swing', ax: 'z', wide: 52, parts: [{ k: 'box', y: -1.62, w: .62, h: .72, d: .05 }], ...m });
const beast = m => ({ mat: 'mud', look: 'kalabaw', parts: [{ k: 'box', y: .72, z: -1.75, w: .82, h: .4, d: .4 }, { k: 'box', x: 1.02, y: .88, z: -1.62, w: .3, h: .28, d: .24 }, { k: 'box', x: -.5, y: .2, z: -1.75, w: .16, h: .2, d: .32 }, { k: 'box', x: .5, y: .2, z: -1.75, w: .16, h: .2, d: .32 }], ...m }); // walks in a circle, on the outside of it

export const COURSES = {
  barangay: { name: 'Barangay', text: 'Fiesta in the street: jeepneys, laundry and a basketball court.', holes: [
    { name: 'Unang Palo', par: 2, tip: 'Bounce it off the slanted corner.', build(K) {
      K.floor([[-1.5, 1.8], [1.5, 1.8], [1.5, -6.6], [8, -6.6], [8, -10], [.4, -10], [-1.5, -8.1]], 0, { cup: [6.4, -8.3] }).tee(0, 0).way([0, 0], [0, -8.4], [6.4, -8.3]).gift(0, 0, -5); } },
    { name: 'Basketbolan', par: 3, tip: 'The tires bounce you back. Look for the gap.', build(K) {
      K.floor([[-1.5, 1.8], [1.5, 1.8], [1.5, -3], [4.2, -3], [4.2, -14], [-4.2, -14], [-4.2, -3], [-1.5, -3]], 0, { cup: [0, -12.3] }).tee(0, 0).way([0, 0], [0, -4], [-1.9, -7.6], [0, -12.3]);
      for (const [x, z] of [[0, -6.2], [-2.9, -8.4], [2.7, -8.2], [-1.15, -10.3], [1.15, -10.3]]) K.post(x, 0, z, .46, .5); K.zone({ k: 'mud', x: 2.9, z: -11.6, r: 1 }); K.gift(-3.3, 0, -4.4).gift(3.3, 0, -5); } },
    { name: 'Jeepney Stop', par: 3, tip: 'Wait for the jeepneys to pass.', build(K) {
      K.floor([[-1.6, 1.8], [1.6, 1.8], [1.6, -5.2], [8.6, -5.2], [8.6, -8.2, 1], [1.6, -8.2], [1.6, -12.2], [8.6, -12.2], [8.6, -15.2, 1], [1.6, -15.2], [1.6, -21], [-1.6, -21], [-1.6, -15.2], [-8.6, -15.2], [-8.6, -12.2, 1], [-1.6, -12.2], [-1.6, -8.2], [-8.6, -8.2], [-8.6, -5.2, 1], [-1.6, -5.2]], 0, { cup: [0, -19.4] })
        .tee(0, 0).way([0, 0], [0, -19.4]).mover(jeep({ go: 'pass', x: 0, y: 0, z: -6.7, d: [10.4, 0, 0], every: 6.6, ph: .2 })).mover(jeep({ go: 'pass', x: 0, y: 0, z: -13.7, d: [-10.4, 0, 0], every: 5.6, ph: .5, hue: 1, a: 180 })).gift(0, 0, -10.2);
      for (const z of [-6.7, -13.7]) for (const s of [-1, 1]) K.deco('garage', s * 10.3, 0, z, { a: -s * 90 }); } },
    { name: 'Sampayan', par: 3, tip: 'Past the laundry, then fast up the ramp.', build(K) {
      K.floor([[-1.5, 1.8], [1.5, 1.8], [1.5, -11], [-1.5, -11, 1]], 0).ramp([0, 0, -11], [0, .62, -13.4], 3, { jump: 1 }).floor([[-2.4, -15.2], [-2.4, -21], [2.4, -21], [2.4, -15.2], [-2.4, -15.2, 1]], 0, { cup: [1.2, -19.2] }).tee(0, 0).way([0, 0], [0, -11], [0, .62, -13.4], [0, 0, -15.8], [1.2, 0, -19.2]);
      [-3.4, -6, -8.6].forEach((z, i) => K.mover(sheet({ x: 0, y: 2.55, z, every: 3.4 + i * .5, ph: i * .33 }))); K.gift(0, 0, -7.3); } },
    { name: 'Videoke Loop', par: 3, tip: 'The arrows carry you round. Hit them straight.', build(K) {
      K.floor([[-1.5, 1.8], [1.5, 1.8], [1.5, -2.2], [.72, -4], [.72, -8], [-.72, -8, 1], [-.72, -4], [-1.5, -2.2]], 0).boost(0, -6.6, 0, { w: .7, d: 1, v: 11.4 }).loop(0, 0, -8, 0, 1.6, 1.44, 2.1)
        .floor([[2.82, -8], [2.82, -10], [4.6, -11.6], [4.6, -17], [-.6, -17], [-.6, -13.6], [1.38, -11.4], [1.38, -8], [2.82, -8, 1]], 0, { cup: [.7, -15.4] }).tee(0, 0).way([0, 0], [0, -8.2], [2.1, -8.6], [2.4, -13], [.7, -15.4]).post(2.6, 0, -14.2, .42, .5).gift(0, 0, -3); } },
    { name: 'Pista', par: 3, tip: 'Slip under the turning parol, then up to the stage.', build(K) {
      K.floor([[-1.7, 1.8], [1.7, 1.8], [1.7, -8.6], [5.2, -8.6], [5.2, -16], [2.6, -16], [-.2, -16, 1], [-1.7, -16]], 0).box(-1.12, 0, -7, 1.2, 1.25, .5).box(1.12, 0, -7, 1.2, 1.25, .5).box(0, .95, -7, 1.04, .3, .5)
        .mover({ look: 'parol', go: 'spin', ax: 'z', x: 0, y: 1.75, z: -6.45, every: 7, mat: 'wood', parts: [0, 1, 2, 3, 4].flatMap(i => [[0, .3], [.5, .26], [.88, .21], [1.24, .16], [1.5, .1]].slice(i ? 1 : 0).map(([d, r]) => ({ k: 'ball', x: Math.sin(i / 5 * 2 * Math.PI) * d, y: Math.cos(i / 5 * 2 * Math.PI) * d, r }))) })
        .post(3.4, 0, -10.6, .4, .5).post(1.2, 0, -12.2, .4, .5).post(4.1, 0, -13.2, .4, .5).ramp([1.2, 0, -16], [1.2, .8, -18.6], 2.8).floor([[2.6, -18.6], [3.6, -18.6], [3.6, -23], [-1.2, -23], [-1.2, -18.6], [-.2, -18.6], [2.6, -18.6, 1]], .8, { cup: [1.2, -21.4] })
        .tee(0, 0).way([0, 0], [0, -8], [2.2, -11.6], [1.2, 0, -16], [1.2, .8, -18.6], [1.2, .8, -21.4]).gift(3.9, 0, -14.8); } }] },

  palayan: { name: 'Palayan', text: 'Rice terraces in the morning mist, kalabaw on the path, and a volcano at the end.', holes: [
    { name: 'Pilapil', par: 4, tip: 'No rails here. Short and careful beats fast.', build(K) {
      K.low(-.45).floor([[-1.3, 1.6], [1.3, 1.6], [1.3, -1.4], [1, -3, 1], [1, -6.4, 1], [6.4, -6.4, 1], [6.4, -12.6, 1], [6.8, -14, 1], [6.8, -17], [2.8, -17], [2.8, -14], [4.4, -12.6, 1], [4.4, -8.4, 1], [1, -8.4, 1], [-1, -8.4], [-1, -3, 1], [-1.3, -1.4, 1]], 0, { cup: [4.8, -15.6] }).tee(0, 0).way([0, 0], [0, -7.4], [5.4, -7.4], [5.4, -12.6], [4.8, -15.6]).gift(5.4, 0, -7.4); } },
    { name: 'Hagdan', par: 3, tip: 'Down four steps. Each one has a gap.', build(K) {
      K.low(-.45).floor([[-1.6, 1.8], [1.6, 1.8], [1.6, -3.6], [.9, -3.6], [-1.6, -3.6, 1]], 2.4).floor([[-3.4, -3.62], [3, -3.62], [3, -7.6], [-.6, -7.6], [-3.4, -7.6]].map((p, i) => (i === 3 ? [...p, 1] : p)), 1.6)
        .floor([[-3.4, -7.62], [3.6, -7.62], [3.6, -11.8], [.8, -11.8], [-1.4, -11.8, 1], [-3.4, -11.8]], .8).floor([[-3, -11.82], [3.2, -11.82], [3.2, -17], [0, -17], ...arc(0, -14.6, 2.4, 270, 180, 6).slice(1).map(p => [p[0] * 1.25, p[1]])], 0, { cup: [2, -15.4] })
        .tee(0, 0, 2.4).way([0, 2.4, 0], [-.4, 2.4, -3.6], [1.2, 1.6, -7.5], [-.3, .8, -11.7], [2, 0, -15.4]).zone({ k: 'mud', x: -2.2, y: .8, z: -9.4, r: .9 }).gift(2.7, .8, -9.4); } },
    { name: 'Kalabaw', par: 2, tip: 'They walk slowly and stop for nobody.', build(K) {
      K.low(-.45).floor([[-1.5, 1.8], [1.5, 1.8], [1.5, -2.4], [3.6, -4], [3.6, -15], [1.6, -18], [-1.6, -18], [-3.6, -15], [-3.6, -4], [-1.5, -2.4]], 0, { cup: [0, -16.2] }).tee(0, 0).way([0, 0], [0, -16.2]);
      [[-.9, -6.4, 11, 0], [.9, -11.2, 9.5, .4]].forEach(([x, z, every, ph], i) => K.mover(beast({ go: 'spin', back: 1, x, y: 0, z, every, ph }))); K.zone({ k: 'mud', x: -2.2, z: -7.3, r: 1.1 }).zone({ k: 'mud', x: 2, z: -10.8, r: 1.15 }).gift(2.8, 0, -7.4).gift(-2.8, 0, -10.8); } },
    { name: 'Tulay na Kawayan', par: 3, tip: 'Over the bridge, or into the bamboo pipe at the side.', build(K) {
      const n = 26; K.low(-1.5).floor([[-3.4, 1.8], [1.6, 1.8], [1.6, -4.4], [.75, -4.4], [-.75, -4.4, 1], [-2.14, -4.4], [-3.06, -4.4, 1], [-3.4, -4.4]], 0).ribbon(Array.from({ length: n + 1 }, (_, i) => { const f = i / n; return [0, -.55 * Math.sin(f * Math.PI) ** 2, -4.4 - 9 * f]; }), { w: 1.5, rail: [0, 0], mat: 'wood' })
        .floor([[.75, -13.4], [3.4, -13.4], [3.4, -19], [-3, -19], [-3, -13.4], [-.75, -13.4], [.75, -13.4, 1]], 0, { cup: [1.6, -17.2] }).pipe([-2.6, .25, -4.1], [-2.2, .9, -13.9], 20, { time: 1.1, v: 4.4, r: .5 }).tee(0, 0).way([0, 0], [0, -4.4], [0, -.5, -8.9], [0, 0, -13.4], [1.6, 0, -17.2]).post(0, 0, -15.6, .36, .5, 'wood').gift(-2.4, 0, -1); } },
    { name: 'Talon', par: 3, tip: 'Let the water carry you down. Mind the log.', build(K) {
      // The slide goes round the far side first, then wide round the back of the tower, and comes out beside it: nothing it passes stands in its way or hangs over the lower green.
      const line = [...arc(3.4, -3.4, 3.4, 180, 360, 26), ...arc(1, -.6, 5.8, 0, 180, 34), [-4.8, -1.6], [-4.8, -2.6], [-4.8, -3.4]], far = [0]; line.forEach((p, i) => i && far.push(far[i - 1] + Math.hypot(p[0] - line[i - 1][0], p[1] - line[i - 1][1]))); const fall = line.map((p, i) => [p[0], 3 * (1 - far[i] / far.at(-1)), p[1]]);
      K.low(-.45).floor([[-1.5, 1.8], [1.5, 1.8], [1.5, -3], [1.1, -3.4], [-1.1, -3.4, 1], [-1.5, -3]], 3).ribbon(fall, { w: 2.2, bank: f => .22 * Math.sin(Math.min(1, Math.min(f, 1 - f) * 6) * Math.PI / 2), mat: 'metal' }).floor([[-3.7, -3.4], [-3.7, -5.4], [-2.4, -6.6], [-2.4, -15.6], [-7.2, -15.6], [-7.2, -6.6], [-5.9, -5.4], [-5.9, -3.4], [-3.7, -3.4, 1]], 0, { cup: [-3.6, -14] })
        .mover({ look: 'log', go: 'spin', x: -4.8, y: .3, z: -10, every: 6.5, mat: 'wood', parts: [{ k: 'box', w: 1.7, h: .2, d: .2 }] }).tee(0, 0, 3).way([0, 3, 0], ...fall.filter((_, i) => i % 6 === 0), [-4.8, 0, -3.4], [-4.4, 0, -7], [-3.6, 0, -14]).gift(-4.8, 0, -7); } },
    { name: 'Bulkan', par: 5, tip: 'Up to the crater. Too soft and you roll back down.', build(K) {
      K.low(-.45).floor([[-1.5, 1.8], [1.5, 1.8], [1.5, -3.2], ...arc(0, -10, 6.96, 77.5, -257.5, 40).slice(0, -1), [-1.5, -3.2]], 0).mound(0, -10, 0, 4.4, 1.5, { top: .27, hollow: true }).floor(ring(0, -10, 4.4 * .27, 32).map(p => [...p, 1]), 1.502, { cup: [0, -10], rail: 0 })
        .tee(0, 0).way([0, 0], [0, 0, -5.4], [0, 1.5, -8.8], [0, 1.5, -10]).mover({ look: 'rock', go: 'spin', x: 0, y: .42, z: -10, every: 11, mat: 'stone', parts: [0, 1, 2].map(i => ({ k: 'ball', x: Math.sin(i * 2.094) * 5.5, z: Math.cos(i * 2.094) * 5.5, r: .5 })) }).gift(0, 0, -15.8); } }] },

  gubat: { name: 'Gubat', text: 'The forest of the engkanto at night. Something big is sitting in the balete tree.', holes: [
    { name: 'Balete', par: 3, tip: 'Find a way between the roots.', build(K) {
      K.floor([[-1.5, 1.8], [1.5, 1.8], [1.5, -2.6], [3.4, -4.6], [3.4, -14], [-3.4, -14], [-3.4, -4.6], [-1.5, -2.6]], 0, { cup: [-2, -12.4] }).tee(0, 0).way([0, 0], [.7, -4.6], [1.5, -8.6], [-2, -12.4]).mound(-1.8, -9.4, 0, 1.4, .32);
      for (const [x, z, r] of [[-.35, -5.6, .5], [-2.4, -6.4, .36], [2.5, -6.6, .42], [.3, -9, .62], [2.6, -10.6, .34], [-.3, -11.6, .34]]) K.post(x, 0, z, r, .7, 'wood'); K.gift(2.6, 0, -8.6).gift(-2.8, 0, -8); } },
    { name: 'Duyan', par: 3, tip: 'Two swinging logs. Go when they swing away.', build(K) {
      K.floor([[-1.4, 1.8], [1.4, 1.8], [1.4, -9], [-1.4, -9, 1]], 0).bend(-3.4, -9, 3.4, 0, -90, 0, .7, 2.8, { bank: .14 }).floor([[-3.4, -11], [-3.4, -13.8, 1], [-9.6, -13.8], [-9.6, -9.4], [-6.6, -9.4], [-6.6, -11]], .7, { cup: [-8.2, -10.9] }).tee(0, 0).way([0, 0], [0, -9], [-1, .35, -11.4], [-3.4, .7, -12.4], [-7.6, .7, -12.4], [-8.2, .7, -10.9]);
      [[-3.6, 3.6, 0], [-6.8, 3, .45]].forEach(([z, every, ph]) => K.mover({ look: 'swinglog', go: 'swing', ax: 'z', x: 0, y: 3.1, z, wide: 48, every, ph, mat: 'wood', parts: [{ k: 'box', y: -2.62, w: .62, h: .3, d: .3 }] })); K.gift(0, 0, -5.2); } },
    { name: 'Duwende', par: 3, tip: 'The mushrooms kick. Let them help you.', build(K) {
      K.floor([[-1.5, 1.8], [1.5, 1.8], [1.5, -3], [4, -5], [4, -14.4], [-4, -14.4], [-4, -5], [-1.5, -3]], 0, { cup: [0, -13] }).tee(0, 0).way([0, 0], [0, -5], [-1.9, -8.2], [0, -13]);
      for (const [x, z, r] of [[0, -6.6, .5], [-2.6, -6.6, .4], [2.6, -6.6, .4], [-1.3, -9.4, .44], [1.3, -9.4, .44], [-3.1, -11.2, .38], [3.1, -11.2, .38], [0, -11.4, .34]]) K.post(x, 0, z, r, .5); K.gift(-3.3, 0, -8.8).gift(3.3, 0, -8.8); } },
    { name: 'Santelmo', par: 3, tip: 'Around the pond, left or right. The fires never stop.', build(K) {
      K.low(-.45).floor([[-1.4, 1.8], [1.4, 1.8], [1.4, -3.05], ...arc(0, -8.6, 5.72, 75.9, -75.9, 20).slice(1, -1), [1.4, -14.15], [1.4, -19.4], [-1.4, -19.4], [-1.4, -14.15], ...arc(0, -8.6, 5.72, 255.9, 104.1, 20).slice(1, -1).map(p => [-p[0] * -1, p[1]]).reverse().reverse(), [-1.4, -3.05]], 0, { cup: [0, -17.8], holes: [Object.assign(ring(0, -8.6, 2.9, 30), { rail: .34 })] })
        .tee(0, 0).way([0, 0], [0, -3.4], [3, -5.4], [4.3, -8.6], [3, -11.8], [0, -13.8], [0, -17.8]).mover({ look: 'fire', go: 'spin', x: 0, y: .42, z: -8.6, every: 8, mat: 'stone', parts: [0, 1, 2].map(i => ({ k: 'ball', x: Math.sin(i * 2.094) * 4.3, z: Math.cos(i * 2.094) * 4.3, r: .46 })) }).gift(-4.3, 0, -8.6).gift(4.3, 0, -8.6); } },
    { name: 'Kapre', par: 3, tip: 'Watch his feet. Run when one goes up.', build(K) {
      K.floor([[-1.7, 1.8], [1.7, 1.8], [1.7, -11.6], [5.4, -11.6], [5.4, -15.4], [-1.7, -15.4]], 0, { cup: [4, -13.5] }).tee(0, 0).way([0, 0], [0, -13.2], [4, -13.5]);
      [[-.86, -4.6, 0], [.86, -6.6, .5], [-.86, -8.9, .25]].forEach(([x, z, ph], i) => K.mover({ look: 'foot', left: i % 2 === 0, go: 'gate', x, y: 0, z, d: [0, 2.3, 0], shut: .3, move: .1, every: 4.6, ph, mat: 'mud', parts: [{ k: 'box', y: .34, w: .78, h: .34, d: .86 }, { k: 'cyl', y: 1.6, z: .4, r: .4, h: .95 }] })); K.gift(0, 0, -10.8); } },
    { name: 'Bakunawa', par: 4, tip: 'Round the serpent and up to the moon.', build(K) {
      K.low(-.45).floor([[-1.5, 1.8], [1.5, 1.8], [1.5, -2], [.72, -3.6], [.72, -7], [-.72, -7, 1], [-.72, -3.6], [-1.5, -2]], 0).boost(0, -5.6, 0, { w: .7, d: 1, v: 11.8 }).loop(0, 0, -7, 0, 1.6, 1.44, 2.1).floor([[2.82, -7], [2.82, -9.4], [4.2, -10.6], [4.2, -14.6], [1.2, -14.6, 1], [0, -14.6], [0, -10.6], [1.38, -9.4], [1.38, -7], [2.82, -7, 1]], 0)
        .bend(-1.3, -14.6, 4, 0, -180, 0, 1.6, 3, { bank: .16 }).floor([[-6.8, -14.6], [-3.8, -14.6, 1], [-3.8, -12.4], [-2.4, -11.4], [-2.4, -7.6], [-8.2, -7.6], [-8.2, -11.4], [-6.8, -12.4]], 1.6, { cup: [-5.3, -9.4] }).tee(0, 0)
        .way([0, 0], [0, -7.2], [2.1, -7.6], [2.7, -14.6], [1.6, .5, -17.6], [-1.3, .8, -18.6], [-4.2, 1.2, -17.6], [-5.3, 1.6, -14.6], [-5.3, 1.6, -9.4]).gift(2.4, 0, -11.6); } }] },
};
export const IDS = Object.keys(COURSES), ALL = IDS.flatMap(k => COURSES[k].holes.map((_, i) => [k, i]));
// Which holes are played, starting with the chosen place. More than it has: on to the next one.
export function round(course, n) { const a = course === 'tour' ? ALL.map((_, i) => ALL[i % 3 * 6 + Math.floor(i / 3)]) : [...ALL.slice(IDS.indexOf(course) * 6), ...ALL.slice(0, IDS.indexOf(course) * 6)]; return a.slice(0, Math.max(1, Math.min(18, n))); }
const made = new Map();
// The finished hole, built once. big: a wider cup.
export function hole([course, i], big = false) { const key = `${course}${i}${big ? 'b' : ''}`; let C = made.get(key); if (!C) { const H = COURSES[course]?.holes[i]; if (!H) throw new Error('No such hole'); const K = kit(); K.S.cupR = big ? CUP * 1.5 : CUP; H.build(K); C = finish(K); Object.assign(C, { name: H.name, par: H.par, tip: H.tip, course, no: i, key }); made.set(key, C); if (made.size > 40) made.delete(made.keys().next().value); } return C; }
