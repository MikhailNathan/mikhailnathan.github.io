/* Kariton: empty buildings by the road, what you find in them, the roof of the jeep, and the store in the town. The server decides with this; the page shows what is best to do next with the same functions.
 * A place has its own directions: x along the front, z out of the door towards the road, 0 in the middle of the room. It always stands on the right side of the road. */
import { at, walk, around } from './kariton.js';
const { min, max, abs, hypot, sin, cos, sign, ceil } = Math, PI = Math.PI;
export const FACE = 11, SPACE = 8, START = 150, TANK = .55, NEARBY = 9.5; // where a front stands, room on the roof, pesos and petrol at the start, how near you have to park
// size: spaces on the roof. kg: what the jeep feels. pay: pesos at an ordinary price.
export const GOODS = {
  bottles: { name: 'crate of bottles', size: 2, kg: 9, pay: 60 }, radio: { name: 'old radio', size: 1, kg: 3, pay: 130 }, iron: { name: 'scrap iron', size: 2, kg: 24, pay: 100 }, efan: { name: 'electric fan', size: 2, kg: 5, pay: 115 }, capiz: { name: 'capiz lamp', size: 1, kg: 2, pay: 150 }, sewing: { name: 'sewing machine', size: 3, kg: 26, pay: 320 }, clock: { name: 'wall clock', size: 1, kg: 2, pay: 95 }, plates: { name: 'box of plates', size: 1, kg: 7, pay: 85 },
  petrol: { name: 'can of petrol', use: true }, crowbar: { name: 'crowbar', use: true },
};
export const WARES = {
  petrol: { name: 'Petrol', text: 'A quarter tank', cost: 80 }, crowbar: { name: 'Crowbar', text: 'Opens locked chests', cost: 90 }, rack: { name: 'Roof rack', text: '4 more spaces', cost: 140 },
  tyre: { name: 'Strong tube', text: 'Stops the next flat tyre', cost: 110 }, heat: { name: 'New hose', text: 'Stops the next boiling', cost: 110 }, battery: { name: 'New battery', text: 'Stops the next dead battery', cost: 130 },
};
/* w, d: the room. door: where the door is along the front. spots: what you can search (k), where it stands and which way it faces (turn, 0 = to the road). out: it stands outside. lock: needs the crowbar. */
export const PLACES = {
  house: { name: 'Empty old house', w: 6.6, d: 5.2, door: -.4, way: 'key', spots: [...[-2.3, 1.2, 2.4].map(x => ({ k: 'pot', x, z: 3.25, turn: 0, out: true })), { k: 'dresser', x: -1.9, z: -2.1, turn: 0 }, { k: 'cabinet', x: 2.85, z: -.5, turn: -PI / 2 }, { k: 'sacks', x: -2.8, z: .7, turn: PI / 2 }, { k: 'chest', x: 1.3, z: -2.1, turn: 0, lock: true }] },
  bodega: { name: 'Empty rice store', w: 7.4, d: 5.6, door: .6, way: 'boards', spots: [{ k: 'sacks', x: -3.2, z: -.6, turn: PI / 2 }, { k: 'crate', x: -1.2, z: -2.3, turn: 0 }, { k: 'shelf', x: 3.25, z: -.4, turn: -PI / 2 }, { k: 'chest', x: 1.6, z: -2.3, turn: 0, lock: true }] },
  station: { name: 'Empty petrol station', w: 6.2, d: 4.8, door: -.8, way: 'stuck', spots: [{ k: 'shelf', x: 2.65, z: -.2, turn: -PI / 2 }, { k: 'drawer', x: .6, z: -1.9, turn: 0 }, { k: 'crate', x: -2.6, z: -.3, turn: PI / 2 }, { k: 'chest', x: -1.5, z: -1.9, turn: 0, lock: true }] },
  store: { name: 'Aling Luring\'s store', w: 6.2, d: 3.6, door: 0, town: true, spots: [] },
};
export const WAYS = { key: { name: 'Unlock the door', move: 'turn', need: 1.6 }, boards: { name: 'Pull off the boards', move: 'pump', need: 7, bar: 2.2 }, stuck: { name: 'Push the stuck door', move: 'hold', need: 5 } };
export const FIND = { pot: { name: 'Look under the pot', move: 'hold', need: 1.2 }, dresser: { name: 'Search the drawers', move: 'pump', need: 3 }, cabinet: { name: 'Search the cabinet', move: 'rub', need: 3 }, sacks: { name: 'Move the sacks', move: 'rub', need: 3.4 }, crate: { name: 'Open the crate', move: 'pump', need: 2.6 }, shelf: { name: 'Search the shelf', move: 'rub', need: 2.8 }, drawer: { name: 'Search the desk', move: 'pump', need: 2.6 }, chest: { name: 'Break the chest open', move: 'pump', need: 3.4 } };
export const REACH2 = 1.25;
// What is still to be had in a place, as far as anybody knows: 2 yes, 1 only the locked chest, 0 nothing (its lantern is out).
export const leftIn = (p, st) => { const P = PLACES[p.k]; if (P.town || !st || st.open < 1) return 2; const more = P.spots.filter((q, i) => !q.out && (st.w[i] < 1 || st.found[i])); return more.some(q => !q.lock) ? 2 : more.length ? 1 : 0; };
// On foot, in metres a second. Running goes 1.7 times as fast, with a heavy thing in your hands hardly faster than walking.
export const WALK = 2.9;
export const pace = (held, run) => WALK * (run ? 1.7 - .55 * min(1, max(0, (held === 'spare' ? 22 : GOODS[held]?.kg || 0) - 3) / 20) : 1);

/* ---------- where things are, seen from the jeep ---------- */
const frame = p => { const q = at(p.s, FACE + PLACES[p.k].d / 2); return { x: q.x, z: q.z, c: cos(q.h), s: sin(q.h) }; };
export const toWorld = (p, x, z) => { const f = frame(p); return { x: f.x - f.c * x + f.s * z, z: f.z - f.s * x - f.c * z }; };
export const fromPlace = (j, p, x, z) => { const w = toWorld(p, x, z), o = at(j.s, j.d), h = o.h + j.a, dx = w.x - o.x, dz = w.z - o.z; return { x: dx * cos(h) + dz * sin(h), z: -dx * sin(h) + dz * cos(h) }; };
export const inPlace = (j, p, x, z) => { const f = frame(p), o = at(j.s, j.d), h = o.h + j.a, dx = o.x + x * cos(h) - z * sin(h) - f.x, dz = o.z + x * sin(h) + z * cos(h) - f.z; return { x: -f.c * dx - f.s * dz, z: f.s * dx - f.c * dz }; };
export const placeAt = (j, list) => (abs(j.v) < .3 && j.d > .8 ? (list || []).findIndex(p => abs(p.s - j.s) < NEARBY) : -1);
const standOf = (q, far = .92) => ({ x: q.x + sin(q.turn) * far, z: q.z + cos(q.turn) * far });
const LOADAT = { x: -2.45, z: .35 };

/* ---------- on foot with a building near: you cannot walk through walls, a shut door or the furniture ---------- */
const T = .14, R = .3;
function walls(P, open) { const W = P.w / 2, D = P.d / 2, a = P.door - .6, b = P.door + .6, l = P.town ? [[-W, W, -D, D]] : [[-W - T, -W + T, -D, D], [W - T, W + T, -D, D], [-W, W, -D - T, -D + T], [-W, a, D - T, D + T], [b, W, D - T, D + T]]; if (!open && !P.town) l.push([a, b, D - T, D + T]); for (const q of P.spots) { const side = abs(sin(q.turn)) > .5, big = q.k === 'pot' ? .2 : .52; l.push([q.x - (side ? .3 : big), q.x + (side ? .3 : big), q.z - (side ? big : .3), q.z + (side ? big : .3)]); } return l; }
export function stroll(p, dx, dz, j, place, open) {
  if (!place) return walk(p, dx, dz); const P = PLACES[place.k], l = walls(P, open), n = max(1, ceil(hypot(dx, dz) / .16));
  for (let i = 0; i < n; i++) { walk(p, dx / n, dz / n, 19); const q = inPlace(j, place, p.x, p.z); let hit = false; for (const [x0, x1, z0, z1] of l) { const a = q.x - x0 + R, b = x1 + R - q.x, c = q.z - z0 + R, d = z1 + R - q.z; if (a <= 0 || b <= 0 || c <= 0 || d <= 0) continue; hit = true; const m = min(a, b, c, d); if (m === a) q.x = x0 - R; else if (m === b) q.x = x1 + R; else if (m === c) q.z = z0 - R; else q.z = z1 + R; } const X = P.w / 2 + 15; /* wide enough to reach every side of a jeep that broke down at the edge */ if (abs(q.x) > X) { q.x = sign(q.x) * X; hit = true; } if (hit) Object.assign(p, fromPlace(j, place, q.x, q.z)); }
}
// The way there: through the door, and around the jeep.
export function route(p, x, z, j, place) {
  if (!place || PLACES[place.k].town) return around(p, x, z); const P = PLACES[place.k], D = P.d / 2, m = inPlace(j, place, p.x, p.z), t = inPlace(j, place, x, z), inside = q => abs(q.x) < P.w / 2 && abs(q.z) < D, go = (a, b) => fromPlace(j, place, a, b); if (inside(m) === inside(t)) return inside(m) ? { x, z } : around(p, x, z);
  if (inside(t)) { if (m.z < D + .9 && abs(m.x - P.door) < .22) return go(P.door, D - .75); const o = go(P.door, D + .75); return hypot(o.x - p.x, o.z - p.z) < .12 ? go(P.door, D - .75) : around(p, o.x, o.z); } return m.z > D - .95 && abs(m.x - P.door) < .22 ? go(P.door, D + .8) : go(P.door, D - .8);
}

/* ---------- what can be done here ---------- */
/* st: { open 0 to 1, key, w: how far each spot is, found: what lies there now (or null) }. held: what is in your hands. bag: { load, own }. Gives every thing with where to stand, in metres from the jeep. */
export const room = (load, own) => SPACE + (own?.rack ? 4 : 0) - load.reduce((n, k) => n + GOODS[k].size, 0), weight = load => load.reduce((n, k) => n + GOODS[k].kg, 0), heavy = kg => 1 / (1 + kg / 260), thirst = kg => 1 + kg / 130;
export function things(j, place, st, held, bag) {
  if (held) { const fits = GOODS[held].use || room(bag.load, bag.own) >= GOODS[held].size; return [{ do: fits ? 'load' : 'full', k: held, ...LOADAT }]; }
  const P = PLACES[place.k], out = [], add = (o, x, z) => out.push({ ...o, ...fromPlace(j, place, x, z), lx: x, lz: z }); if (P.town) { add({ do: 'shop' }, .3, P.d / 2 + .85); return out; }
  P.spots.forEach((q, i) => { const a = standOf(q, q.k === 'pot' ? .75 : .92); if (!q.out && st.open < 1) return; if (st.w[i] < 1) { if (q.k === 'pot' && st.key) return; add({ do: 'search', i, k: q.k, locked: q.lock && !bag.own.crowbar }, a.x, a.z); } else if (st.found[i]) add({ do: 'grab', i, k: st.found[i] }, a.x, a.z); });
  if (st.open < 1) add({ do: 'open', locked: P.way === 'key' && !st.key }, P.door, P.d / 2 + .75); return out;
}
// The nearest thing worth doing. mates: where the others are busy, so that not everybody goes to the same drawer.
export function nextThing(p, j, place, st, held, bag, mates = []) {
  let best = null, near = 1e9; const me = inPlace(j, place, p.x, p.z), D = PLACES[place.k].d / 2, inn = me.z < D; for (const q of things(j, place, st, held, bag)) { if (q.locked || q.do === 'grab' && !GOODS[q.k].use && room(bag.load, bag.own) < GOODS[q.k].size) continue; let d = hypot(q.x - p.x, q.z - p.z) + (q.lz !== undefined && (q.lz < D) !== inn ? 2 : 0) - (q.do === 'grab' ? 1.5 : 0); if (q.do !== 'open' && mates.some(m => hypot(m.x - q.x, m.z - q.z) < .8)) d += 6; if (d < near) { near = d; best = q; } } return best;
}
// What is within reach right now, also something locked (then the page says what is missing).
export function hereNow(p, j, place, st, held, bag) { let best = null, near = REACH2; for (const q of things(j, place, st, held, bag)) { const d = hypot(q.x - p.x, q.z - p.z); if (d < near && (!best || best.locked || !q.locked) || best?.locked && !q.locked && d < REACH2) { near = d; best = q; } } return best; }
export const jobOf = (place, q) => (q?.do === 'open' ? WAYS[PLACES[place.k].way] : q?.do === 'search' ? FIND[q.k] : null);
export const price = (rates, k) => Math.round(GOODS[k].pay * (rates[k] ?? 1) / 5) * 5;
