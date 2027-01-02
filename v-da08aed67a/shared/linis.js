/* Clean Baguio: the park and the numbers. Shared by the server, the screen and the 3D, so all three always agree.
 * The layout follows Burnham Park as it is on OpenStreetMap (© OpenStreetMap contributors), turned so that the lake lies left to right, with distances shortened to about 40%.
 * x runs southeast along the lake, z runs southwest towards Lake Drive. One unit is a metre, dirt lives in cells of half a metre, belts on tiles of one metre. */
const { abs, min, max, floor, hypot, atan2, sin, cos, PI, round, sqrt } = Math;
export const X0 = -106, Z0 = -40, CW = 420, CH = 240, CELL = .5, CHUNK = 16, NX = CW / CHUNK | 0, NZ = CH / CHUNK, W1 = X0 + CW * CELL, H1 = Z0 + CH * CELL; // 210 x 120 m
export const hash = (x, y, s = 0) => { let h = Math.imul(x | 0, 374761393) ^ Math.imul(y | 0, 668265263) ^ Math.imul(s | 0, 1274126177); h = Math.imul(h ^ (h >>> 13), 1103515245); h ^= h >>> 16; return (h >>> 0) / 4294967296; };
export const blotch = (x, y, s = 0) => { const X = floor(x), Y = floor(y), u = x - X, v = y - Y, a = u * u * (3 - 2 * u), b = v * v * (3 - 2 * v), h = (i, j) => hash(X + i, Y + j, s); return (h(0, 0) * (1 - a) + h(1, 0) * a) * (1 - b) + (h(0, 1) * (1 - a) + h(1, 1) * a) * b; };

/* ---------- the ground ---------- */
export const OFF = 0, GRASS = 1, PATH = 2, WOOD = 3, WATER = 4, ROAD = 5, BED = 6, PLAZA = 7, RINK = 8;
const box = (x, z, w, h) => { const a = abs(x) - w, b = abs(z) - h; return a > 0 && b > 0 ? hypot(a, b) : max(a, b); };
// The lake: a long rectangle with small steps cut out of its corners. Below zero is water.
export const lake = (x, z) => min(box(x, z, 35, 10), box(x, z, 33, 13), box(x, z, 30, 16));
export const LANDING = { x: -33.6, z: 7, r: 3.6 }, PIER = { x: .6, z: 15, r: 3.4 }, DOCKS = [LANDING, PIER, { x: 6, z: -16.8, r: 3.2 }, { x: 35.8, z: -4, r: 3.2 }]; // where you step into a boat
export const deck = (x, z) => box(x + 34, z - 7, 2.6, 3.4) < 0 || hypot(x - PIER.x, z - 14.6) < 3;
export const ROSE = { x: -80, z: 3, r: 21 }, PLINTH = { x: -97, z: 3 }, OVAL = { x: 80, z: 1, r: 16 }, PLAY = [{ x: 18, z: 58, r: 8.5 }, { x: 41, z: 62, r: 9.5 }], STATION = { x: -46, z: 27, w: 3.6, d: 1.4 };
// Christmas things you walk around, but do not wash: [kind, x, z, turn]
export const DECOR = [...[-1, 1].map(s => ['guard', -61.9, 3 + s * 3.1, PI / 2]), ...[-1, 1].map(s => ['guard', -88.2, 3 + s * 2.7, PI / 2]), ...[[.6, 'deer'], [.77, 'deer'], [.94, 'deer'], [1.12, 'sleigh']].map(([a, k]) => [k, -80 + cos(a) * 18.2, 3 + sin(a) * 18.2, -a + PI / 2]), ['gifts', -67.4, -10, .8], ['gifts', -92.4, 15.6, -.6], ['stall', -57.5, -7.5, 0], ['stall', -57.5, -12.4, 0], ['stall', -57.5, 12.6, 0]];
export const DECOR_R = { guard: .52, deer: .8, sleigh: 1.1, gifts: 1.15, stall: 1.45 };
const oct = (x, z) => { const a = abs(x), b = abs(z); return max(a, b, (a + b) * .7071); };
export function kindAt(x, z) {
  if (x > -53 && x < 53 && z > -32 && z < 35) {
    const d = lake(x, z); if (deck(x, z)) return WOOD; if (d < 0) return WATER; if (d < 2.8) return WOOD;
    if (x < -38 && z > 20) return PLAZA; if (d > 8.6 && d < 10.6) return PATH; if (d >= 10.6 && (abs(x) < 1.1 || abs(z) < 1.1)) return PATH; if (d > 2.8 && d <= 8.6 && (abs(x) < 1.1 || abs(z) < 1.1)) return PATH;
    if (abs(x) > 41 && abs(z) > 22 && abs((abs(x) - 41) * .83 - (abs(z) - 22.5)) < 1.2) return PATH; return GRASS;
  }
  if (x > -59 && x < 59 && z > -38 && z < 41) return ROAD;
  if (x <= -59 && x > -102) { const q = oct(x - ROSE.x, z - ROSE.z), r = hypot(x - ROSE.x, z - ROSE.z), dx = x - ROSE.x, dz = z - ROSE.z; if (q > ROSE.r) return OFF; if (r < 6.4) return PLAZA; if (abs(dz) < 1.7 || (abs(dx) < 1.1 && r > 6)) return PATH; if (r > 11 && r < 13) return PATH; if ((r > 7.4 && r < 10.2) || (r > 14.2 && r < 16.6)) return BED; return GRASS; }
  if (x >= 59 && x < 102 && z > -21 && z < 23) { const r = hypot(x - OVAL.x, z - OVAL.z); if (r < OVAL.r) return RINK; if (r < OVAL.r + 2.4) return PATH; if (abs(z - OVAL.z) < 1.3 && x < OVAL.x) return PATH; return GRASS; }
  if (x > 2 && x < 55 && z >= 41 && z < 78) { for (const p of PLAY) if (hypot(x - p.x, z - p.z) < p.r) return PLAZA; const c = 59.5 + sin(x * .16) * 3; if (abs(z - c) < 1.2) return PATH; if (abs(x - 29 - sin(z * .2) * 1.5) < 1.1) return PATH; return GRASS; }
  return OFF;
}
export const AREAS = [
  { id: 'landing', name: 'Boat landing', x: -44, z: 8, yaw: 1.05, needs: null, pay: 60 },
  { id: 'lake', name: 'The lake', x: 0, z: 0, yaw: 0, needs: ['landing', 75], pay: 400, water: true },
  { id: 'south', name: 'Lake Drive side', x: 10, z: 26, yaw: 0, needs: ['landing', 90], pay: 300 },
  { id: 'rose', name: 'Rose Garden', x: -80, z: 3, yaw: -1.57, needs: ['landing', 90], pay: 500 },
  { id: 'north', name: 'North shore', x: 0, z: -24, yaw: 2.6, needs: ['lake', 70], pay: 600 },
  { id: 'play', name: 'Playground', x: 30, z: 60, yaw: .5, needs: ['rose', 60], pay: 700 },
  { id: 'rink', name: 'Skating rink', x: 80, z: 1, yaw: 1.57, needs: ['play', 50], pay: 900 },
  { id: 'walk', name: 'Boardwalk', x: 0, z: 18, yaw: 0, needs: null, pay: 150 }, // all the way round the lake, open from the first minute like the real one
]; // yaw: which way the camera looks there, 0 is northeast over the lake
export const A_ID = Object.fromEntries(AREAS.map((a, i) => [a.id, i]));
export function areaAt(x, z) { // -1: a road, always open; -2: not in the park
  const k = kindAt(x, z); if (k === OFF) return -2; if (k === ROAD) return -1; if (x <= -59) return A_ID.rose; if (x >= 59) return A_ID.rink; if (z >= 41) return A_ID.play;
  if (k === WATER) return A_ID.lake; if (x < -35 + (z < 11 && z > 3 ? 4 : 0) && z > -8) return A_ID.landing; if (k === WOOD) return A_ID.walk; if (z >= 16 || (deck(x, z) && z > 10)) return A_ID.south; return z > 10 && x < 0 ? A_ID.landing : z > 10 ? A_ID.south : A_ID.north;
}
let kinds, areas; // one byte for each cell, worked out once
export const KINDS = () => { if (!kinds) { kinds = new Uint8Array(CW * CH); areas = new Int8Array(CW * CH); for (let j = 0; j < CH; j++) for (let i = 0; i < CW; i++) { const x = X0 + (i + .5) * CELL, z = Z0 + (j + .5) * CELL; kinds[j * CW + i] = kindAt(x, z); areas[j * CW + i] = areaAt(x, z); } } return kinds; };
export const AREAMAP = () => { KINDS(); return areas; };
export const ix = x => floor((x - X0) / CELL), iz = z => floor((z - Z0) / CELL), cx = i => X0 + (i + .5) * CELL, cz = j => Z0 + (j + .5) * CELL, inside = (i, j) => i >= 0 && j >= 0 && i < CW && j < CH;
export const GRIMY = new Set([PATH, WOOD, PLAZA, RINK]);

/* ---------- things that stand in the park: [kind, x, z, turn]. r is how wide you walk around it, dirt is how its skin is divided: around x up ---------- */
export const THINGS = {
  bust: { name: 'Burnham statue', r: 1.1, h: 3.7, skin: [16, 12], pay: 180 }, fountain: { name: 'Fountain', r: 2.3, h: 1.7, skin: [16, 6], pay: 120 }, bench: { name: 'Bench', r: .62, h: .95, skin: [8, 4], pay: 16 },
  swan: { name: 'Swan boat', r: 1.45, h: 2.3, skin: [12, 7], pay: 45 }, rowboat: { name: 'Rowing boat', r: 1.2, h: .75, skin: [12, 3], pay: 28 }, kart: { name: 'Pedal kart', r: .85, h: 1.15, skin: [8, 4], pay: 26 },
  kiosk: { name: 'Ticket booth', r: 1.7, h: 2.7, skin: [16, 8], pay: 70 }, slide: { name: 'Slide', r: 1.9, h: 2.6, skin: [12, 7], pay: 60 }, spinner: { name: 'Merry-go-round', r: 1.6, h: 1.1, skin: [12, 4], pay: 50 }, seesaw: { name: 'Seesaw', r: 1.3, h: .9, skin: [10, 3], pay: 35 }, climber: { name: 'Climbing dome', r: 2, h: 1.9, skin: [14, 6], pay: 60 }, jar: { name: 'Stone planter', r: .6, h: .95, skin: [8, 4], pay: 18 },
};
const ring = (n, r, x, z, k, off = 0) => Array.from({ length: n }, (_, i) => { const a = (i + off) / n * PI * 2; return [k, x + cos(a) * r, z + sin(a) * r, -a + PI / 2]; });
export const OBJECTS = [
  ['kiosk', -41.5, 4.2, .35], ['bench', -40.6, 13.4, 1.57], ['bench', -40.6, 17.6, 1.57], ['bench', -48.6, 1.4, 1.57], ['swan', -37.8, 9.8, .7], ['jar', -45.6, 6.4, 0], ['jar', -51.6, 6.4, 0], ['rowboat', -39.2, -3.6, 1.45], ['rowboat', -41.9, -3.4, 1.65],
  ...[-24, -12, 14, 26, 38].map(x => ['bench', x, 21.2, 0]), ...[-28, -25.6, -23.2, 20, 22.4, 24.8].map(x => ['kart', x, 32.6, .25]), ['rowboat', -9, 20.9, .5], ['swan', 6.4, 21.4, .5], ['jar', -3, 24, 0], ['jar', 3, 24, 0], ['kiosk', -18, 31.6, 0],
  ['bust', PLINTH.x, PLINTH.z, 1.5708], ['fountain', ROSE.x, ROSE.z, 0], ...ring(4, 5.1, ROSE.x, ROSE.z, 'bench', .5), ...ring(4, 13.7, ROSE.x, ROSE.z, 'jar', .5), ['bench', -92.6, 6.3, 0], ['bench', -92.6, -.3, 3.14], ['jar', -95.6, 6.2, 0], ['jar', -95.6, -.2, 0],
  ...[-30, -18, -8, 16, 28].map(x => ['bench', x, -21.2, 3.14]), ['swan', -14, -20.7, .3], ['rowboat', 22, -20.6, 1.8], ['bench', 40.2, -10, 1.57], ['bench', 40.2, 6, 1.57], ['kiosk', 46.6, -24.6, .8], ['jar', 3, -24.4, 0], ['jar', -3, -24.4, 0], ['swan', 40.4, 1.9, 1.9],
  ['slide', 14.6, 55.6, .4], ['spinner', 21.4, 61, 0], ['seesaw', 20.6, 53.8, .9], ['bench', 10.6, 64.4, .5], ['climber', 38, 58.6, 0], ['slide', 45, 64.6, 2.2], ['spinner', 37.6, 66.4, 0], ['seesaw', 45.4, 57.4, 2], ['bench', 50.4, 55, 2.4], ['bench', 32.6, 54.4, 1.57],
  ...ring(8, 20.2, OVAL.x, OVAL.z, 'bench', .5), ['kiosk', 63.6, -4.6, 1.57], ['jar', 62, 3.6, 0], ['jar', 62, -1.6, 0],
].map(([k, x, z, turn], i) => ({ i, k, x, z, turn, area: max(0, areaAt(x, z)), ...THINGS[k], cells: THINGS[k].skin[0] * THINGS[k].skin[1] }));

/* ---------- trees: planted by the same dice everywhere. crown is how far their leaves fall ---------- */
export const TREES_OF = { willow: { r: .5, crown: 4.6, h: 8 }, pine: { r: .42, crown: 3.4, h: 15 }, broad: { r: .5, crown: 5, h: 10 }, brush: { r: .3, crown: 2.8, h: 5 }, cypress: { r: .4, crown: 2.6, h: 13 } };
export const TREES = (() => {
  const out = [], free = (x, z, gap, own = .7) => { for (const [a, b] of [[0, 0], [own, 0], [-own, 0], [0, own], [0, -own]]) { const k = kindAt(x + a, z + b); if (k !== GRASS && k !== BED) return false; } return !out.some(t => hypot(t.x - x, t.z - z) < gap) && !OBJECTS.some(o => hypot(o.x - x, o.z - z) < o.r + .9) && !DECOR.some(([k, a, b]) => hypot(a - x, b - z) < DECOR_R[k] + 1) && hypot(x - STATION.x, z - STATION.z) > 8; };
  const plant = (k, x, z, i) => out.push({ k, x: round(x * 100) / 100, z: round(z * 100) / 100, s: .82 + hash(i, 5, 7) * .36, a: hash(i, 9, 3) * PI * 2, area: areaAt(x, z), ...TREES_OF[k] });
  for (const [sx, sz, dx, dz, n] of [[-31, 20, 1, 0, 14], [-31, -20, 1, 0, 14], [-39.2, -13, 0, 1, 7], [39.2, -12, 0, 1, 6]]) for (let i = 0; i < n; i++) { const t = i * 4.7 + hash(i, sx, sz) * 1.4, x = sx + dx * t, z = sz + dz * t; if (free(x, z, 3.4)) plant('willow', x, z, out.length); } // willows hang over the water all around the lake
  const scatter = (x0, z0, x1, z1, n, gap, pick, s) => { for (let i = 0, got = 0; i < n * 14 && got < n; i++) { const x = x0 + hash(i, s, 1) * (x1 - x0), z = z0 + hash(i, s, 2) * (z1 - z0); if (free(x, z, gap, 1.1)) { plant(pick(hash(i, s, 3), x, z), x, z, out.length + s); got++; } } };
  scatter(-52, -31, 52, -22, 20, 5, q => (q < .4 ? 'pine' : q < .75 ? 'broad' : q < .88 ? 'cypress' : 'brush'), 11); scatter(-33, 22, 52, 34.4, 13, 5.6, q => (q < .25 ? 'pine' : q < .75 ? 'broad' : 'brush'), 12); scatter(-52, -20, -40, 19, 5, 5, q => (q < .5 ? 'broad' : q < .8 ? 'pine' : 'brush'), 13); scatter(41, -20, 52, 20, 7, 5, q => (q < .5 ? 'broad' : 'pine'), 14);
  scatter(-101, -18, -59, 24, 8, 8, q => (q < .6 ? 'cypress' : 'brush'), 15); scatter(59.5, -20.5, 101.5, 22.5, 26, 4, q => (q < .72 ? 'pine' : 'broad'), 16); scatter(3, 41.6, 54.6, 77.4, 17, 6, q => (q < .4 ? 'broad' : q < .75 ? 'pine' : 'brush'), 17); return out;
})();

/* ---------- litter: single things to pick up. Everything is sorted into five kinds ---------- */
export const KINDS_OF = { leaf: { name: 'Leaves', price: .3, color: '#c98a3a' }, plastic: { name: 'Plastic', price: 1, color: '#3f8fd0' }, metal: { name: 'Cans', price: 1.4, color: '#c8ccd2' }, glass: { name: 'Bottles', price: 1.4, color: '#4fae78' }, gunk: { name: 'Lake muck', price: .5, color: '#6f7a34' } }, SORTS = Object.keys(KINDS_OF);
export const LITTER = { bottle: 'plastic', cup: 'plastic', wrapper: 'plastic', bag: 'plastic', can: 'metal', tin: 'metal', jug: 'glass', flask: 'glass', slipper: 'plastic', box: 'leaf' }, LITTERS = Object.keys(LITTER);
export const FINDS = [['Red marble', 'It rolled away from a game long ago.'], ['Wooden top', 'A trumpo. The string is still on it.'], ['Boat ticket', 'One hour, two people, a sunny day.'], ['Tin whistle', 'It still works. Everybody looked up.'], ['Blue mitten', 'Baguio mornings are cold.'], ['Old key', 'Nobody knows what it opens.'], ['Paper boat', 'Folded from a school notebook.'], ['Strawberry pin', 'Somebody will be happy to have this back.'], ['Toy jeepney', 'The paint is gone but all the wheels turn.'], ['Skate wheel', 'It came a long way from the rink.'], ['Glass bead', 'It catches the light like the lake does.'], ['Class photo', 'Batch picture by the lake. Too faded to see who.']];
const COUNT = { landing: 34, lake: 46, south: 70, rose: 38, north: 74, play: 62, rink: 56, walk: 40 };
export const TRASH = (() => { // [kind, x, z, area, turn] and the finds at the end
  const out = [], spots = AREAS.map(() => []); KINDS(); for (let j = 1; j < CH; j += 2) for (let i = 1; i < CW; i += 2) { const a = areas[j * CW + i]; if (a >= 0) spots[a].push([cx(i), cz(j)]); }
  const clear = (x, z) => !OBJECTS.some(o => hypot(o.x - x, o.z - z) < o.r + .5) && !TREES.some(t => hypot(t.x - x, t.z - z) < .9) && !DECOR.some(([k, a, b]) => hypot(a - x, b - z) < DECOR_R[k] + .4) && hypot(x - STATION.x, z - STATION.z) > 5;
  const drop = (a, k, s) => { for (let t = 0; t < 40; t++) { const [x, z] = spots[a][floor(hash(s, t, 41 + a) * spots[a].length)], X = x + hash(s, t, 1) * .8 - .4, Z = z + hash(s, t, 2) * .8 - .4; if (areaAt(X, Z) === a && clear(X, Z) && (a !== A_ID.lake || lake(X, Z) < -.9)) { out.push([k, round(X * 100) / 100, round(Z * 100) / 100, a, hash(s, t, 3) * 6.28]); return; } } };
  AREAS.forEach((A, a) => { for (let i = 0; i < COUNT[A.id]; i++) drop(a, A.water && i % 3 ? ['bottle', 'cup', 'bag', 'bottle'][i % 4] : LITTERS[floor(hash(i, a, 77) * LITTERS.length)], i); }); FINDS.forEach((_, i) => drop([0, 2, 1, 2, 3, 3, 4, 4, 5, 5, 6, 6][i], 'find' + i, 900 + i)); return out;
})();

/* ---------- what you can buy. Everything belongs to the whole team ---------- */
export const LEAF_TOOLS = [
  { name: 'Walis tingting', text: 'A stick broom. Hold and walk. A good pile goes into your sack by itself.', wide: 1.35, far: .95, push: 70 }, { name: 'Kalaykay', text: 'A wide rake. Almost twice as much with every step.', wide: 2.2, far: 1.05, push: 140, cost: 110 },
  { name: 'Leaf blower', text: 'Blows leaves ahead of you, far and wide.', wide: 2.5, far: 4.2, push: 220, blow: true, cost: 420 }, { name: 'Ride-on sweeper', text: 'Sit down and drive. It takes everything straight in.', wide: 2.6, far: 1.2, push: 400, ride: true, cost: 3400 } ];
export const WASH_TOOLS = [null, { name: 'Pail and brush', text: 'Scrubs dirt off paths, boats and benches, close by.', r: .55, reach: 1.9, power: 14, cost: 60 }, { name: 'Garden hose', text: 'Reaches further and rinses faster.', r: .62, reach: 4, power: 26, cost: 280 }, { name: 'Pressure washer', text: 'A hard, clean jet. Old green moss comes off too.', r: .8, reach: 6, power: 60, hard: true, cost: 950 }, { name: 'Wide spray lance', text: 'The same power over twice the width.', r: 1.45, reach: 7, power: 110, hard: true, cost: 3800 }];
export const NET_TOOLS = [{ name: 'Salok net', text: 'Skims what floats on the lake.', r: .8, reach: 3.4, power: 16 }, { name: 'Long net', text: 'A longer pole and a bigger hoop.', r: 1.25, reach: 5, power: 34, cost: 240 }, { name: 'Muck pump', text: 'Sucks up muck and algae in wide strokes.', r: 1.9, reach: 6, power: 80, cost: 1700 }];
export const SACKS = [{ name: 'Rice sack', hold: 150 }, { name: 'Two big sacks', hold: 320, cost: 75, text: 'Holds twice as much, so you walk less.' }, { name: 'Kariton', hold: 800, cost: 350, text: 'A wooden pushcart that rolls along behind you.' }, { name: 'Big kariton', hold: 2000, cost: 2000, text: 'Wide enough for a whole lawn of leaves.' }];
export const SHOES = [{ name: 'Tsinelas', run: 5.2 }, { name: 'Rubber shoes', run: 6, cost: 80, text: 'You walk faster.' }, { name: 'Trail shoes', run: 6.9, cost: 380, text: 'Faster still, also with a full cart.' }];
export const LINES = { leaf: { list: LEAF_TOOLS, name: 'Leaves' }, wash: { list: WASH_TOOLS, name: 'Washing' }, net: { list: NET_TOOLS, name: 'Lake', from: 'lake' }, sack: { list: SACKS, name: 'Carrying' }, shoes: { list: SHOES, name: 'Feet' } };
export const BUYS = { // things you buy once or a few times
  hand: { name: 'Litter picker', text: 'Pick up litter from twice as far.', cost: [45] }, belt: { name: 'Conveyor belts', text: 'Lay belts from anywhere to the sorting station. No more walking back.', cost: [420], big: true, after: ['south'] }, fast: { name: 'Belt motors', text: 'Belts run twice as fast.', cost: [800], needs: 'belt' },
  compost: { name: 'Compost box', text: 'Leaves and lake muck are worth twice as much.', cost: [260] }, sorter: { name: 'Sorting table', text: 'Plastic, cans and bottles are worth twice as much.', cost: [320] }, press: { name: 'Bale press', text: 'Everything is worth half as much again.', cost: [2600], after: ['rose'] },
  crew: { name: 'Clean-up crew', text: 'A helper who sweeps by themselves and brings it to the nearest belt.', cost: [700, 1500, 2800, 4500], needs: 'belt', big: true }, skimmer: { name: 'Lake skimmer', text: 'A little boat that cleans the water on its own.', cost: [900, 2600], after: ['lake'], big: true }, washer: { name: 'Wash cart', text: 'A small cart that washes paths by itself.', cost: [1500, 3400], after: ['rose'], needs: 'belt', big: true },
};
export const BELT_COST = 3, BELT_BACK = 1, belts = { slow: 2.2, fast: 4.4 };
export const costNext = (up, k) => { const L = LINES[k]; if (L) return L.list[(up[k] || 0) + 1]?.cost ?? null; return BUYS[k]?.cost[up[k] || 0] ?? null; };
export const shopOpen = (up, open, k) => { const L = LINES[k], b = BUYS[k]; if (L) return !L.from || open.includes(A_ID[L.from]); return !!b && (!b.needs || !!up[b.needs]) && (!b.after || b.after.every(a => open.includes(A_ID[a]))); }; // open: the areas that are open
export const worth = (up, k) => KINDS_OF[k].price * (k === 'leaf' || k === 'gunk' ? (up.compost ? 2 : 1) : up.sorter ? 2 : 1) * (up.press ? 1.5 : 1);
export const runOf = (up, ride) => (ride ? 8 : SHOES[up.shoes || 0].run), reachOf = up => (up.hand ? 2.3 : 1.15), holdOf = up => SACKS[up.sack || 0].hold;
export const GRIME_PAY = .14, LEVELS = { grime: 9, algae: 9 }, BODY = .34, SCOOP = 1.5, PILE = 3, PACK = 22, HEAP = 48; // a pile is a cell with at least PILE leaves, PACK goes into the sack by itself, a cell holds HEAP

/* ---------- treating the water: throw a mudball at each buoy ---------- */
export const BUOYS = [[-25, 6], [-24, -7], [-12, 1], [-3, -9], [2, 7], [12, -3], [22, 8], [25, -7]], TREAT_AT = 45, CLEARS = 14; // TREAT_AT: how clean the surface must be, CLEARS: seconds one mudball needs

/* ---------- goals: always one next thing to do ---------- */
export const GOALS = [
  ['sweep', 'Sweep up 30 leaves', 30, 10, 'swept'], ['bring', 'Bring your sack to the sorting station', 1, 20, 'trips'], ['litter', 'Pick up 8 pieces of litter', 8, 25, 'picked'], ['buy', 'Buy something better in the shop', 1, 0, 'bought'], ['wash', 'Buy the pail and brush, then wash the ticket booth', 1, 40, 'washed'],
  ['landing', 'Clean 90% of the boat landing', 90, 60, 'a:landing'], ['walk', 'Clean half of the boardwalk', 50, 80, 'a:walk'], ['tree', 'Light half of the big Christmas tree: clean half of the Rose Garden', 50, 120, 'a:rose'], ['skim', 'Skim the lake from the shore or a boat', 60, 40, 'skimmed'], ['belt', 'Buy conveyor belts in the shop', 1, 0, 'u:belt'], ['lay', 'Lay your first belt', 1, 60, 'laid'], ['ship', 'Send 250 things over a belt', 250, 120, 'shipped'], ['lake1', 'Clean 50% of the lake', 50, 100, 'a:lake'], ['treat', 'Throw a mudball at every buoy in the lake', 8, 200, 'treated'],
  ['crew', 'Hire your first helper', 1, 0, 'u:crew'], ['south', 'Finish the Lake Drive side', 100, 150, 'a:south'], ['bust', 'Wash the Burnham statue', 1, 200, 'bust'], ['lake2', 'Finish the lake', 100, 300, 'a:lake'], ['rose', 'Finish the Rose Garden and light the star', 100, 300, 'a:rose'], ['north', 'Finish the north shore', 100, 300, 'a:north'], ['play', 'Finish the playground', 100, 400, 'a:play'], ['rink', 'Finish the skating rink', 100, 500, 'a:rink'], ['first', 'Finish the boat landing', 100, 100, 'a:landing'], ['pack', 'Pack away the belts', 1, 0, 'packed'],
];
export const goalHave = (s, g) => { const k = g[4]; if (k.startsWith('a:')) return s.pct[A_ID[k.slice(2)]]; if (k.startsWith('u:')) return s.up[k.slice(2)] || 0; return s.n[k] || 0; };

/* ---------- walking ---------- */
const nearDock = (x, z, r = 0) => DOCKS.some(d => hypot(d.x - x, d.z - z) < d.r + r);
export const open = (list, x, z) => { const i = ix(x), j = iz(z); if (!inside(i, j)) return false; KINDS(); const a = areas[j * CW + i]; return a === -1 || (a >= 0 && list.includes(a)); };
export const wetAt = (x, z) => { const i = ix(x), j = iz(z); return inside(i, j) && KINDS()[j * CW + i] === WATER; };
const buckets = new Map(), key = (x, z) => floor(x / 6) + ',' + floor(z / 6); for (const o of [...TREES, ...OBJECTS.map(o => ({ ...o, r: o.r * .86 })), ...DECOR.map(([k, x, z]) => ({ x, z, r: DECOR_R[k] })), { x: STATION.x, z: STATION.z, w: STATION.w, d: STATION.d, r: 4 }]) for (let a = floor((o.x - o.r - 1) / 6); a <= floor((o.x + o.r + 1) / 6); a++) for (let b = floor((o.z - o.r - 1) / 6); b <= floor((o.z + o.r + 1) / 6); b++) { const k = a + ',' + b; if (!buckets.has(k)) buckets.set(k, []); buckets.get(k).push(o); }
// One small step from p towards x, z. You slide along trees, benches, fences and the shore; at a dock you step into a boat.
export function stride(list, p, x, z) {
  const wet = wetAt(p.x, p.z), ok = (a, b) => open(list, a, b) && (wetAt(a, b) === wet || (nearDock(p.x, p.z, 1) && nearDock(a, b, 1))) && (!wetAt(a, b) || lake(a, b) < -.25 || nearDock(a, b, .6)); if (!ok(x, z)) { if (ok(x, p.z)) z = p.z; else if (ok(p.x, z)) x = p.x; else return; }
  if (!wetAt(x, z)) for (const o of buckets.get(key(x, z)) || []) { if (o.w) { const dx = x - o.x, dz = z - o.z, a = o.w + BODY - abs(dx), b = o.d + BODY - abs(dz); if (a > 0 && b > 0) { if (a < b) x += a * (dx < 0 ? -1 : 1); else z += b * (dz < 0 ? -1 : 1); } continue; } const dx = x - o.x, dz = z - o.z, d = hypot(dx, dz), r = o.r + BODY; if (d < r) { const q = d || 1; x = o.x + dx / q * r; z = o.z + dz / q * r; } }
  if (ok(x, z)) { p.x = x; p.z = z; }
}
export const START = { x: -44, z: 14 };
