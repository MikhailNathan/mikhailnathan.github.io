// Boga on the 3D table: an old iron cannon that swings to its target, oil lanterns in front of everyone, smoke and soot. The room sinks into the dark while the fuse burns. Light swells and dies away; it never flashes.
import * as T from '../vendor/three.module.js';
import { canvas, texture, rnd } from './art.js';
import { surface, timber } from './shapes.js';
import { V, sin, cos, PI, min, max, exp, std, once, mesh, ball } from './kit.js';
import { createItems } from './boga-items.js';

const iron = () => once('bogaIron', () => surface(512, 512, (g, b, w, h) => { g.fillStyle = '#4a4a4e'; g.fillRect(0, 0, w, h); for (let i = 0; i < 90; i++) { const x = rnd(w), y = rnd(h), r = rnd(20, 90), a = g.createRadialGradient(x, y, 1, x, y, r); a.addColorStop(0, i % 3 ? 'rgba(20,20,24,.42)' : 'rgba(120,54,24,.34)'); a.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = a; g.fillRect(x - r, y - r, r * 2, r * 2); } for (let i = 0; i < 5000; i++) { const k = rnd(255) | 0; g.fillStyle = `rgba(${k},${k},${k},.09)`; g.fillRect(rnd(w), rnd(h), rnd(1, 4), rnd(1, 4)); b.fillStyle = `rgba(${k},${k},${k},.4)`; b.fillRect(rnd(w), rnd(h), rnd(1, 5), rnd(1, 5)); } }, { rough: .46, bump: 2, more: { metalness: .8 } }));
// The cannon has a steady rim of warm light, so that its shape and its muzzle stand out from the dark table.
const rimmed = () => once('bogaRim', () => { const m = iron().clone(), old = iron().onBeforeCompile; m.onBeforeCompile = (s, r) => { old?.call(m, s, r); s.fragmentShader = s.fragmentShader.replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\n totalEmissiveRadiance += vec3(1., .72, .42) * pow(1. - abs(dot(normalize(normal), normalize(vViewPosition))), 2.2) * .85;'); }; m.customProgramCacheKey = () => 'bogaRim'; return m; });
const puffMap = () => once('bogaPuff', () => texture(canvas(128, 128, g => { for (let i = 0; i < 9; i++) { const x = 64 + rnd(-20, 20), y = 64 + rnd(-20, 20), r = rnd(26, 40), a = g.createRadialGradient(x, y, 0, x, y, r); a.addColorStop(0, 'rgba(255,255,255,.42)'); a.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = a; g.fillRect(0, 0, 128, 128); } })));

export function createCannon(T3) {
  const { group, TOP, seatAngle } = T3.kit, calm = T3.calm; group.clear(); T3.kit.showProps(false); T3.kit.mood({ hemi: .42, fill: 1.55, rim: .75, glow: 1.6, wall: .7, spot: 25, wide: .92, vignette: .62, lamp: '#ffc486', fog: '#070505', env: .22, felt: '#c08a78', town: '#2c3a5c' });
  const rope = once('bogaRope', () => std('#7a4a2a', .9)), dark = once('bogaDark', () => std('#17120f', 1)), oak = once('bogaOak', () => timber('#3a261a', 2, [1, 1], .75)), red = once('bogaRed', () => std('#6a1f16', .6, { metalness: .3 }));
  /* the cannon: it points along +z, so turning it to a seat's angle aims it there */
  const HERE = .24, BIG = 1.45, root = new T.Group(); root.position.z = HERE; root.scale.setScalar(BIG); group.add(root); // a little towards me, clear of the names
  const angleTo = seat => { if (seat < 0) return 0; const a = seatAngle(seat); return Math.atan2(sin(a) * 1.5, cos(a) * 1.5 - HERE); }; mesh(once('bogaPlate', () => new T.CylinderGeometry(.2, .22, .035, 40)), oak, root, V(0, .018, 0));
  const turn = new T.Group(); turn.position.y = .035; root.add(turn); for (const z of [-.09, .11]) for (const s of [-1, 1]) mesh(once('bogaLeg', () => new T.CylinderGeometry(.013, .016, .24, 10)), oak, turn, V(s * .045, .085, z), 1, [0, 0, s * .62]);
  // Whom it points at: a flat arrow on the table in front of the muzzle, only while somebody aims.
  const arrow = mesh(once('bogaArrow', () => { const s = new T.Shape([[-.022, 0], [-.022, .1], [-.06, .1], [0, .19], [.06, .1], [.022, .1], [.022, 0]].map(p => new T.Vector2(...p))), g = new T.ShapeGeometry(s); g.rotateX(PI / 2); return g; }), once('bogaArrowM', () => new T.MeshBasicMaterial({ color: '#ff8a5c', side: T.DoubleSide })), turn, V(0, -.028, .27)); arrow.castShadow = false; arrow.visible = false;
  const tube = new T.Group(); tube.position.y = .165; tube.rotation.x = -.13; turn.add(tube); mesh(once('bogaTube', () => { const g = new T.LatheGeometry([[.05, -.3], [.084, -.29], [.09, -.2], [.084, -.13], [.076, -.12], [.07, .05], [.076, .06], [.066, .08], [.06, .25], [.078, .29], [.082, .325], [.05, .33], [.05, -.2]].map(p => new T.Vector2(...p)), 36); g.rotateX(PI / 2); return g; }), rimmed(), tube);
  mesh(once('bogaHole', () => new T.CircleGeometry(.051, 28)), dark, tube, V(0, 0, .325)).castShadow = false; mesh(once('bogaEnd', () => new T.CircleGeometry(.06, 28)), iron(), tube, V(0, 0, -.298), 1, [0, PI, 0]).castShadow = false;
  for (const z of [-.09, .11]) mesh(once('bogaBand', () => new T.TorusGeometry(.069, .008, 10, 36)), rope, tube, V(0, 0, z), z < 0 ? 1.12 : 1); const powder = mesh(once('bogaSack', () => new T.SphereGeometry(.05, 20, 14)), red, tube, V(0, .085, -.2), [1.25, 1, 1.35]); powder.visible = false;
  const ember = mesh(ball(12), once('bogaEmber', () => new T.MeshBasicMaterial({ color: new T.Color('#ff9a3c').multiplyScalar(5) })), tube, V(0, .1, -.24), .011); ember.visible = false; ember.castShadow = false; const fuse = mesh(once('bogaFuse', () => new T.CylinderGeometry(.005, .005, .07, 8)), rope, tube, V(0, .095, -.24));

  /* smoke: soft pictures that grow, drift and fade */
  const smoke = Array.from({ length: 30 }, () => { const p = new T.Sprite(new T.SpriteMaterial({ map: puffMap(), transparent: true, opacity: 0, depthWrite: false })); p.visible = false; group.add(p); return { p, t: 1, v: V() }; }); let nth = 0;
  function puff(at, v, size, time, color, dense = .75) { const s = smoke[nth++ % smoke.length]; s.p.position.copy(at); s.p.material.color.set(color); s.p.material.rotation = rnd(6); s.v.copy(v); Object.assign(s, { t: 0, size, time, dense }); s.p.visible = true; }
  const mouth = () => { group.updateWorldMatrix(true, true); return group.worldToLocal(tube.localToWorld(V(0, 0, .35))); };

  let list = [], marks = { power: false, flipped: false, dir: 0, locks: [] }, items = null;
  /* oil lanterns, one row in front of every seat: an iron frame, and a glass that glows until it is blown out */
  const frameG = () => once('bogaLampF', () => new T.LatheGeometry([[0, -1], [.62, -1], [.66, -.82], [.5, -.62], [.42, -.6], [.4, -.58], [.0, -.58]].concat([[0, .5], [.44, .5], [.46, .62], [.3, .78], [.16, .84], [.14, 1], [0, 1]]).map(p => new T.Vector2(...p)), 18)), glassG = () => once('bogaLampG', () => new T.LatheGeometry([[.4, -.58], [.52, -.2], [.5, .12], [.4, .5]].map(p => new T.Vector2(...p)), 18));
  const frameS = new T.InstancedMesh(frameG(), iron(), 40), litS = new T.InstancedMesh(glassG(), once('bogaLit', () => new T.MeshBasicMaterial({ color: new T.Color('#ff9a3a').multiplyScalar(2.3) })), 40), offS = new T.InstancedMesh(glassG(), once('bogaOff', () => std('#1c1816', .25, { metalness: .2 })), 40);
  for (const m of [frameS, litS, offS]) { m.count = 0; m.frustumCulled = false; m.castShadow = m !== litS; group.add(m); } let rows = '';
  const spotOf = ({ seat, of }, i) => { const a = seatAngle(seat), r = .83, gap = min(.105, (list.length > 4 ? .3 : .44) / of), x = (i - (of - 1) / 2) * gap; return [sin(a) * r + cos(a) * x, gap * .47, cos(a) * r - sin(a) * x]; };
  function lanterns(all) { // [{ seat, on, of }]
    list = all; const key = JSON.stringify(list.map(r => [r, seatAngle(r.seat)])); if (key === rows) return; rows = key; const M = new T.Matrix4(), Q = new T.Quaternion(), E = new T.Euler(), n = { lit: 0, off: 0, all: 0 };
    for (const row of list) for (let i = 0; i < row.of; i++) { { const P = spotOf(row, i), size = P[1], lit = i < row.on, m = lit ? litS : offS; M.compose(V(...P), Q.identity(), V(size, size, size)); m.setMatrixAt(n[lit ? 'lit' : 'off']++, M); frameS.setMatrixAt(n.all++, M); } }
    frameS.count = n.all; frameS.instanceMatrix.needsUpdate = true; litS.count = n.lit; offS.count = n.off; litS.instanceMatrix.needsUpdate = offS.instanceMatrix.needsUpdate = true;
  }

  /* the loads lie on the table for everyone to count, then go into the cannon out of order */
  const loads = [], pill = () => once('bogaPill', () => { const g = new T.CylinderGeometry(.026, .026, .1, 20); g.rotateX(PI / 2); return g; }), kind = b => once('bogaLoad' + b, () => std(b ? '#a8261a' : '#8a9298', .38, { metalness: .6 }));
  function show(booms, duds) { for (const l of loads) l.m.removeFromParent(); loads.length = 0; const n = booms + duds; for (let i = 0; i < n; i++) { const m = mesh(pill(), kind(i < booms), group, V((i - (n - 1) / 2) * .085, .026, .66)); loads.push({ m, t: -i * .05, go: 1.35 + ((i * 3) % n) * .07, x: m.position.x }); m.visible = false; } }

  /* soot: the same fur, much darker, and it wears off */
  const sooty = new Map(), darker = new Map(), black = m => { if (!darker.has(m)) { const d = m.clone(); d.onBeforeCompile = m.onBeforeCompile; d.customProgramCacheKey = m.customProgramCacheKey; d.color?.multiplyScalar(.3); darker.set(m, d); } return darker.get(m); };
  function clean(c) { for (const [o, m] of sooty.get(c)?.list || []) o.material = m; sooty.delete(c); }
  function soot(c, time = 6) { if (!c) return; if (sooty.has(c)) { sooty.get(c).t = time; return; } const list = [], eyes = new Set(); for (const e of c.eyes || []) e.traverse(o => eyes.add(o)); c.head.traverse(o => { if (o.isMesh && !eyes.has(o) && !Array.isArray(o.material)) { list.push([o, o.material]); o.material = black(o.material); } }); sooty.set(c, { t: time, list }); }

  // the light of a shot: it swells and dies away once
  const flame = new T.PointLight('#ff8a3a', 0, 5, 1.6); group.add(flame); let blaze = 0; const fuseLight = new T.PointLight('#ff9a4a', 0, 1.6, 1.8); group.add(fuseLight);
  let angle = 0, want = 0, back = 0, burn = 0, burnFor = 1, idle = 0, roll = 0, wisp = 0;
  items = createItems(T3, { group, puff, turnTo(a) { want = a; if (calm) angle = a; }, aimed: () => want, names: () => [...document.querySelectorAll('#stage3d .tag')], roll(a) { roll = a; }, lamp(seat, i) { const row = list.find(r => r.seat === seat); return row ? V(...spotOf(row, max(0, min(row.of - 1, i)))) : V(0, .1, .8); },
    mouth() { group.updateWorldMatrix(true, true); const p = group.worldToLocal(tube.localToWorld(V(0, 0, .35))); return { p, d: V(sin(turn.rotation.y), .1, cos(turn.rotation.y)).normalize() }; } });
  T3.kit.onTick(step); let puffAt = 0; function step(d) {
    let gap = ((want - angle) % (2 * PI) + 3 * PI) % (2 * PI) - PI; angle = calm ? want : angle + gap * (1 - exp(-d * 5.5)); turn.rotation.y = angle; idle += d;
    blaze = max(0, blaze - d / 1.1); flame.intensity = (calm ? 5 : 11) * sin(PI * Math.sqrt(1 - blaze)) * (blaze > 0 ? 1 : 0); const it = items.step(d, marks), shine = burn > 0 ? 1.5 : it.glow; fuseLight.intensity += (shine - fuseLight.intensity) * (1 - exp(-d * 5)); if (burn <= 0 && it.glow) fuseLight.position.copy(it.glowAt); tube.rotation.z = roll;
    if (marks.power && burn <= 0 && !items.on && !calm && (wisp += d) > .5) { wisp = 0; puff(mouth(), V(sin(want) * .05, .16, cos(want) * .05), .1, 1.6, '#6a6460', .35); } /* too much powder: it smokes a little until the shot */ if (burn > 0) { group.updateWorldMatrix(true, true); group.worldToLocal(ember.getWorldPosition(fuseLight.position)); fuseLight.position.y += .08; }
    back = max(0, back - d * 1.7); tube.position.z = -.11 * back * back; tube.rotation.x = -.13 - .2 * back * back + (calm ? 0 : sin(idle * 1.1) * .008);
    if (burn > 0) { burn = max(0, burn - d); const k = burn / burnFor; ember.visible = burn > 0; ember.position.y = .068 + .062 * k; fuse.scale.y = max(.05, k); fuse.position.y = .062 + .035 * k; if (!calm && (puffAt += d) > .11) { puffAt = 0; group.updateWorldMatrix(true, true); puff(group.worldToLocal(ember.getWorldPosition(V())), V(rnd(-.02, .02), .16, rnd(-.02, .02)), .05, .9, '#6a6460', .4); } }
    for (const s of smoke) if (s.t < 1) { s.t = min(1, s.t + d / s.time); if (!calm) { s.p.position.addScaledVector(s.v, d); s.v.multiplyScalar(exp(-d * 2.6)); s.v.y += d * .09; } const e = 1 - (1 - s.t) ** 3; s.p.scale.setScalar(s.size * (calm ? .8 : .35 + e * .9)); s.p.material.opacity = s.dense * min(1, s.t * 9) * (1 - s.t) ** 1.3; s.p.visible = s.t < 1; }
    for (const l of [...loads]) { l.t += d; l.m.visible = l.t > 0; const e = min(1, max(0, l.t / .3)); l.m.position.y = .026 + (calm ? 0 : (1 - e) ** 2 * .22); if (l.t > l.go) { const k = min(1, (l.t - l.go) / .4), q = k * k * (3 - 2 * k); l.m.position.set(l.x * (1 - q), .026 + sin(k * PI) * .22 + q * .16, .66 - (.66 - HERE) * q); l.m.scale.setScalar(1 - q * .6); if (k === 1) { l.m.removeFromParent(); loads.splice(loads.indexOf(l), 1); } } }
    for (const [c, s] of sooty) if ((s.t -= d) <= 0) clean(c);
  }
  return {
    lanterns, show, soot, aim(seat, now) { want = angleTo(seat); if (now) angle = want; }, light(ms) { T3.kit.tense(1); burn = burnFor = ms / 1000; }, power(on) { powder.visible = on; },
    use: items.use, end: items.end, marks(m) { marks = m; powder.visible = m.power; arrow.visible = !!m.aim; }, // what is in force: { power, flipped, dir, locks: [seats] }
    shoot(boom, seat, big) { T3.kit.tense(0); burn = 0; ember.visible = false; fuse.scale.y = 1; fuse.position.y = .095; powder.visible = false; const m = mouth(), dir = V(sin(want), .12, cos(want)); if (!boom) { for (let i = 0; i < 4; i++) puff(m, dir.clone().multiplyScalar(rnd(.12, .3)).add(V(0, .1, 0)), .13, rnd(.8, 1.2), '#8a857e', .5); return; } T3.kit.thump(1); blaze = 1; flame.position.copy(m).addScaledVector(dir, .3); for (let i = 0; i < 6; i++) puff(m, dir.clone().multiplyScalar(rnd(.8, 2.6)), rnd(.2, .34), .5, ['#ffb050', '#ff7a28'][i % 2], .95);
      back = calm ? 0 : big ? 1.25 : 1; const n = big ? 20 : 14, far = seat < 0 ? .5 : 1; for (let i = 0; i < n; i++) puff(m, dir.clone().multiplyScalar(rnd(.6, 3) * far).add(V(rnd(-.28, .28), rnd(-.05, .35), rnd(-.28, .28))), rnd(.26, .46) * (big ? 1.25 : 1), rnd(1.3, 2.5), ['#1c1918', '#2f2a28', '#4a423e'][i % 3], 1); soot(T3.seats[seat]); },
    forget() { for (const c of [...sooty.keys()]) clean(c); rows = ''; items.clear(); },
  };
}
