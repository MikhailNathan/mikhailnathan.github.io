// The end of the road: Burnham Park. Everything here comes from Clean Baguio itself (linis-*.js), clean and with all its people back, so whatever gets better there is better here too. This file only puts it together for somebody who drives past.
import * as T from '../vendor/three.module.js';
import { sin, cos, PI, min, max, abs, V } from './kit.js';
import { GLOW, SEE, crowd, lamplight, skins, stuff } from './linis-look.js';
import { createDirt, createGround, createLawn, createLitterbed, createWater, WATER_Y } from './linis-ground.js';
import { createPark } from './linis-park.js';
import { createXmas } from './linis-xmas.js';
import { plant, tree } from './linis-flora.js';
import { station, thing } from './linis-kit.js';
import { heartArch, swanBoat } from './linis-swan.js';
import { AREAS, BED, GRASS, KINDS, CW, OBJECTS, STATION, THINGS, TREES, cx, cz, hash, lake } from '../shared/linis.js';
const { floor, hypot } = Math, STREET = -41.9, BOATS = [[-29.9, 1.2, .1], [-29.7, -1.2, -.04], [-29.9, -3.6, .06], [-30.1, -6, -.05]]; // the swan boats wait where they wait in Clean Baguio

export function createBurnham(scene, finish, { calm = false, night = false, hide = () => [] } = {}) {
  const root = new T.Group(); root.name = 'burnham'; scene.add(root); const seeing = SEE.value, unlit = GLOW.value; SEE.value = 0; /* nothing has to thin out: the eye is inside the jeep */ skins.clear();
  const dirt = createDirt(), park = createPark(root, { calm, haze: night ? '#1b2136' : '#a9b3b8' }), ground = createGround(root, dirt), bed = createLitterbed(root, { leaf: () => 0 }), lawn = createLawn(root, dirt), xmas = createXmas(root, { calm, lamps: park.lamps, posts: park.posts, homes: night ? park.homes : [] });
  { const m = lawn.mesh.material, old = m.onBeforeCompile; m.onBeforeCompile = (s, gl) => { s.vertexShader = '\n' + s.vertexShader; old.call(m, s, gl); s.vertexShader = s.vertexShader.replace('step(.35, lk)', 'step(.35, lk) * (at.y < -38. ? 0. : 1.)'); }; m.customProgramCacheKey = () => 'krLawn'; } // its first line must stand on its own, and no grass on the street
  xmas.lights.visible = night; if (!night) GLOW.value = unlit; // the Christmas lights are for the evening
  const water = createWater(root, dirt, finish, { hide: () => [xmas.solid, bed.tuft.m, bed.leaf.m, ground.mesh, lawn.mesh, ...hide()] });
  park.fences(AREAS.map((_, i) => i)); AREAS.forEach((_, i) => park.alive(i, 1)); xmas.alive(night ? 1 : 0);

  /* ---------- trees, flowers, benches and boats, placed as in Clean Baguio ---------- */
  const leafM = stuff({ leaf: true, side: T.DoubleSide }), tint = new T.Color(), forest = Object.fromEntries(['willow', 'pine', 'broad', 'brush', 'cypress'].map(k => [k, [0, 1].map(v => [0, 1].map(d => crowd(root, tree(k, d, v), leafM, max(1, TREES.filter(q => q.k === k).length))))])); let lv = 0, treesAt = null;
  function trees(x, z) { if (treesAt && hypot(x - treesAt[0], z - treesAt[1]) < 5) return; treesAt = [x, z]; const near = [21, 12, 8, 0, 0][lv], sets = Object.values(forest).flat(2); for (const c of sets) c.begin(); for (const q of TREES) forest[q.k][q.a > PI ? 1 : 0][hypot(q.x - x, q.z - z) < near ? 0 : 1].put(q.x, 0, q.z, { turn: q.a, size: q.s, tint: tint.setRGB(.9 + .2 * hash(q.x, 1, 3), .92 + .14 * hash(q.x, 2, 3), .86 + .16 * hash(q.x, 3, 3)) }); for (const c of sets) { c.end(); c.m.castShadow = lv < 3; } }
  { const at = {}, put = (k, v, x, z, o) => (at[k + v] ??= { k, v, l: [] }).l.push([x, z, o]), K = KINDS(); for (let n = 0; n < K.length; n++) { const i = n % CW, j = floor(n / CW), x = cx(i), z = cz(j), h = hash(i, j, 81); if (K[n] === BED && h < .62) put(...(h < .3 ? ['poinsettia', 0] : h < .46 ? ['rose', h < .38 ? 0 : 1] : ['marigold', 0]), x, z, { turn: h * 40, size: .85 + hash(i, j, 82) * .4 }); else if (K[n] === GRASS) { const d = lake(x, z); if (d > 3.05 && d < 3.65 && h < .5 && abs(x) > 2 && abs(z) > 2) put(h < .17 ? 'purple' : h < .33 ? 'fern' : 'daisy', 0, x, z, { turn: h * 60, size: .8 + hash(i, j, 83) * .45 }); } }
    for (const { k, v, l } of Object.values(at)) { const c = crowd(root, plant(k, v), leafM, l.length, { cast: false, still: true }); c.begin(); for (const [x, z, o] of l) c.put(x, 0, z, o); c.end(); } }
  const plain = stuff({}), washM = stuff({ skin: true }); for (const k in THINGS) { const l = OBJECTS.filter(o => o.k === k); if (!l.length) continue; const c = crowd(root, k === 'swan' ? swanBoat(.62) : thing(k), washM, l.length, { still: true }); c.begin(); for (const o of l) c.put(o.x, 0, o.z, { turn: o.turn, row: o }); c.end(); }
  for (const [g, x, z] of [[station(), STATION.x, STATION.z], [heartArch(), .6, 14.2]]) { const m = new T.Mesh(g, plain); m.position.set(x, 0, z); m.castShadow = m.receiveShadow = true; root.add(m); }
  const fleet = crowd(root, swanBoat(1), plain, BOATS.length);


  /* ---------- small changes for a jeep ---------- */
  const many = []; root.traverse(o => { if (o.material?.isMeshStandardMaterial) lamplight(o.material); if (o.isInstancedMesh) many.push(o); });
  const M = new T.Matrix4(), none = new T.Matrix4().makeScale(0, 0, 0), e = M.elements;
  // the kerb is open where you turn in from the street
  for (const m of many) { if (m.count < 150) continue; let did = false; for (let i = 0; i < m.count; i++) { m.getMatrixAt(i, M); if (abs(e[14] + 38.1) < .02 && e[13] === 0 && e[12] > 22 && e[12] < 46) { m.setMatrixAt(i, none); did = true; } } if (did) m.instanceMatrix.needsUpdate = true; }
  // Cars on the street stay away while you are on it. Each comes back only from far off in the mist, never out of nothing.
  const cars = many.filter(m => m.instanceMatrix.count <= 10 && m.count), free = new Set(); let busy = true;
  function traffic() { for (const m of cars) { let did = false; for (let i = 0; i < m.count; i++) { m.getMatrixAt(i, M); if (abs(e[13] - .03) > .001 || abs(abs(e[14] + STREET * -1) - 1.7) > .05) continue; const k = m.id * 99 + i; if (busy) free.delete(k); else if (abs(e[12]) > 118) free.add(k); if (!free.has(k)) { m.setMatrixAt(i, none); did = true; } } if (did) m.instanceMatrix.needsUpdate = true; } }

  // On a phone: of the lanterns, flowers, benches and boats only those close to you, and nothing behind your back.
  const few = many.filter(m => { let p = m.parent; while (p && p !== root && p.name !== 'xmas') p = p.parent; return m !== fleet.m && m.count > 2 && (m.parent === root || p?.name === 'xmas') && m.instanceMatrix.usage === T.StaticDrawUsage && !Object.values(forest).flat(2).some(c => c.m === m); }).map(m => { const sets = [m.instanceMatrix, m.instanceColor, ...Object.values(m.geometry.attributes).filter(a => a.isInstancedBufferAttribute)].filter(Boolean); m.computeBoundingSphere(); return { m, n: m.count, sets, from: sets.map(a => a.array.slice()) }; }); let fewAt = null;
  function close(x, z, face) {
    const far = [0, 46, 38, 30, 26][lv]; if (fewAt && fewAt[3] === lv && hypot(x - fewAt[0], z - fewAt[1]) < 4 && cos(face - fewAt[2]) > .95) return; if (!far && !fewAt) return; fewAt = [x, z, face, lv]; const fx = cos(face), fz = sin(face);
    for (const { m, n, sets, from } of few) { let k = 0; for (let i = 0; i < n; i++) { const dx = from[0][i * 16 + 12] - x, dz = from[0][i * 16 + 14] - z, d = hypot(dx, dz); if (far && (d > far || d > 9 && dx * fx + dz * fz < -.1 * d)) continue; sets.forEach((a, q) => { const w = a.itemSize; for (let c = 0; c < w; c++) a.array[k * w + c] = from[q][i * w + c]; }); k++; } m.count = k; for (const a of sets) a.needsUpdate = true; }
  }

  const parts = { level(n) { lv = n; treesAt = null; park.level(n); bed.level(n); lawn.level(n); xmas.level(n); water.mirror.level(n); } }; let t = 0;
  function step(dt, eye, face, x) { // face: where you look; x: how far along the street the jeep is
    t += dt; busy = x > 14; dirt.step(dt); park.step(dt, t); traffic(); trees(eye.x, eye.z); close(eye.x, eye.z, face); bed.step(eye.x, eye.z, dt); lawn.move(eye.x + cos(face) * 5.5, eye.z + sin(face) * 5.5); water.step(dt, null, t, 100); xmas.step(dt);
    fleet.begin(); BOATS.forEach(([x, z, a], i) => fleet.put(x, WATER_Y + (calm ? 0 : sin(t * .8 + i * 1.7) * .018), z, { turn: a, lean: calm ? 0 : sin(t * .7 + i * 2) * .008, roll: calm ? 0 : sin(t * .6 + i) * .014 })); fleet.end();
  }
  for (let i = 0; i < 40; i++) water.step(.5, null, 0, 100); xmas.step(9); root.visible = false; water.mirror.rest = true;
  return { root, parts, step, xmas, show(on) { root.visible = on; water.mirror.rest = !on; }, height(px) { xmas.height(px); }, stop() { SEE.value = seeing; skins.clear(); xmas.stop(); } };
}
