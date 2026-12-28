// Boga on the 3D table: a bamboo cannon that swings to its target, star lanterns in front of everyone, smoke and soot. Nothing ever flashes.
import * as T from '../vendor/three.module.js';
import { canvas, texture, rnd } from './art.js';
import { V, sin, cos, PI, min, max, exp, std, once, mesh, ball } from './kit.js';

const bamboo = () => once('bogaBam', () => std('#fff', .5, { map: texture(canvas(256, 256, (g, w, h) => { const a = g.createLinearGradient(0, 0, 0, h); a.addColorStop(0, '#c9b458'); a.addColorStop(.5, '#a8b04a'); a.addColorStop(1, '#c4a850'); g.fillStyle = a; g.fillRect(0, 0, w, h); for (let i = 0; i < 240; i++) { g.fillStyle = i % 2 ? 'rgba(74,86,24,.13)' : 'rgba(255,244,180,.13)'; g.fillRect(rnd(w), rnd(h), 1.5, rnd(30, 150)); } })) }));
const star = () => once('bogaStar', () => { const s = new T.Shape(); for (let i = 0; i < 10; i++) { const r = i % 2 ? .44 : 1, a = i * PI / 5; s[i ? 'lineTo' : 'moveTo'](sin(a) * r, cos(a) * r); } s.closePath(); const g = new T.ExtrudeGeometry(s, { depth: .22, bevelEnabled: true, bevelSize: .1, bevelThickness: .16, bevelSegments: 1 }); g.translate(0, 0, -.11); g.scale(.8, .8, .8); return g; });
const puffMap = () => once('bogaPuff', () => texture(canvas(128, 128, g => { for (let i = 0; i < 9; i++) { const x = 64 + rnd(-20, 20), y = 64 + rnd(-20, 20), r = rnd(26, 40), a = g.createRadialGradient(x, y, 0, x, y, r); a.addColorStop(0, 'rgba(255,255,255,.42)'); a.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = a; g.fillRect(0, 0, 128, 128); } })));

export function createCannon(T3) {
  const { group, TOP, seatAngle } = T3.kit, calm = T3.calm; group.clear(); T3.kit.showProps(false);
  const rope = once('bogaRope', () => std('#7a4a2a', .9)), dark = once('bogaDark', () => std('#17120f', 1)), oak = once('bogaOak', () => std('#6a3f26', .7)), red = once('bogaRed', () => std('#c23a2a', .6));
  /* the cannon: it points along +z, so turning it to a seat's angle aims it there */
  const HERE = .24, BIG = 1.45, root = new T.Group(); root.position.z = HERE; root.scale.setScalar(BIG); group.add(root); // a little towards me, clear of the names
  const angleTo = seat => { if (seat < 0) return 0; const a = seatAngle(seat); return Math.atan2(sin(a) * 1.5, cos(a) * 1.5 - HERE); }; mesh(once('bogaPlate', () => new T.CylinderGeometry(.2, .22, .035, 40)), oak, root, V(0, .018, 0));
  const turn = new T.Group(); turn.position.y = .035; root.add(turn); for (const z of [-.09, .11]) for (const s of [-1, 1]) mesh(once('bogaLeg', () => new T.CylinderGeometry(.013, .016, .24, 10)), oak, turn, V(s * .045, .085, z), 1, [0, 0, s * .62]);
  const tube = new T.Group(); tube.position.y = .165; tube.rotation.x = -.13; turn.add(tube); mesh(once('bogaTube', () => { const g = new T.LatheGeometry([[.05, -.3], [.066, -.3], [.066, -.16], [.072, -.15], [.066, -.14], [.065, .05], [.071, .06], [.065, .07], [.064, .33], [.05, .33], [.05, -.2]].map(p => new T.Vector2(...p)), 36); g.rotateX(PI / 2); return g; }), bamboo(), tube);
  mesh(once('bogaHole', () => new T.CircleGeometry(.051, 28)), dark, tube, V(0, 0, .325)).castShadow = false; mesh(once('bogaEnd', () => new T.CircleGeometry(.06, 28)), bamboo(), tube, V(0, 0, -.298), 1, [0, PI, 0]).castShadow = false;
  for (const z of [-.09, .11, .29]) mesh(once('bogaBand', () => new T.TorusGeometry(.069, .008, 10, 36)), z === .29 ? red : rope, tube, V(0, 0, z)); const powder = mesh(once('bogaSack', () => new T.SphereGeometry(.05, 20, 14)), red, tube, V(0, .085, -.2), [1, .8, 1.1]); powder.visible = false;
  const ember = mesh(ball(12), once('bogaEmber', () => new T.MeshBasicMaterial({ color: new T.Color('#ff9a3c').multiplyScalar(1.5) })), tube, V(0, .1, -.24), .013); ember.visible = false; ember.castShadow = false; const fuse = mesh(once('bogaFuse', () => new T.CylinderGeometry(.005, .005, .07, 8)), rope, tube, V(0, .095, -.24));

  /* smoke: soft pictures that grow, drift and fade */
  const smoke = Array.from({ length: 30 }, () => { const p = new T.Sprite(new T.SpriteMaterial({ map: puffMap(), transparent: true, opacity: 0, depthWrite: false })); p.visible = false; group.add(p); return { p, t: 1, v: V() }; }); let nth = 0;
  function puff(at, v, size, time, color, dense = .75) { const s = smoke[nth++ % smoke.length]; s.p.position.copy(at); s.p.material.color.set(color); s.p.material.rotation = rnd(6); s.v.copy(v); Object.assign(s, { t: 0, size, time, dense }); s.p.visible = true; }
  const mouth = () => { group.updateWorldMatrix(true, true); return group.worldToLocal(tube.localToWorld(V(0, 0, .35))); };

  /* star lanterns, one row in front of every seat */
  const starM = color => new T.MeshStandardMaterial({ color, roughness: .45, emissive: color, emissiveIntensity: .55 }), litS = new T.InstancedMesh(star(), once('bogaLit', () => starM('#ffb52e')), 40), offS = new T.InstancedMesh(star(), once('bogaOff', () => std('#4a4240', .8)), 40);
  for (const m of [litS, offS]) { m.count = 0; m.frustumCulled = false; m.castShadow = true; group.add(m); } let rows = '';
  function lanterns(list) { // [{ seat, on, of }]
    const key = JSON.stringify(list.map(r => [r, seatAngle(r.seat)])); if (key === rows) return; rows = key; const M = new T.Matrix4(), Q = new T.Quaternion(), E = new T.Euler(), n = { lit: 0, off: 0 };
    for (const { seat, on, of } of list) { const a = seatAngle(seat), r = .83, gap = min(.105, (list.length > 4 ? .3 : .44) / of), size = gap * .47; for (let i = 0; i < of; i++) { const x = (i - (of - 1) / 2) * gap, lit = i < on, m = lit ? litS : offS; m.setMatrixAt(n[lit ? 'lit' : 'off']++, M.compose(V(sin(a) * r + cos(a) * x, size * (lit ? .98 : .3), cos(a) * r - sin(a) * x), Q.setFromEuler(E.set(lit ? -.18 : -PI / 2, 0, 0)), V(size, size, size))); } }
    litS.count = n.lit; offS.count = n.off; litS.instanceMatrix.needsUpdate = offS.instanceMatrix.needsUpdate = true;
  }

  /* the loads lie on the table for everyone to count, then go into the cannon out of order */
  const loads = [], pill = () => once('bogaPill', () => { const g = new T.CylinderGeometry(.026, .026, .1, 20); g.rotateX(PI / 2); return g; }), kind = b => once('bogaLoad' + b, () => std(b ? '#d8402c' : '#8fa4b4', .45));
  function show(booms, duds) { for (const l of loads) l.m.removeFromParent(); loads.length = 0; const n = booms + duds; for (let i = 0; i < n; i++) { const m = mesh(pill(), kind(i < booms), group, V((i - (n - 1) / 2) * .085, .026, .66)); loads.push({ m, t: -i * .05, go: 1.35 + ((i * 3) % n) * .07, x: m.position.x }); m.visible = false; } }

  /* soot: the same fur, much darker, and it wears off */
  const sooty = new Map(), darker = new Map(), black = m => { if (!darker.has(m)) { const d = m.clone(); d.onBeforeCompile = m.onBeforeCompile; d.customProgramCacheKey = m.customProgramCacheKey; d.color?.multiplyScalar(.3); darker.set(m, d); } return darker.get(m); };
  function clean(c) { for (const [o, m] of sooty.get(c)?.list || []) o.material = m; sooty.delete(c); }
  function soot(c, time = 6) { if (!c) return; if (sooty.has(c)) { sooty.get(c).t = time; return; } const list = [], eyes = new Set(); for (const e of c.eyes || []) e.traverse(o => eyes.add(o)); c.head.traverse(o => { if (o.isMesh && !eyes.has(o) && !Array.isArray(o.material)) { list.push([o, o.material]); o.material = black(o.material); } }); sooty.set(c, { t: time, list }); }

  let angle = 0, want = 0, back = 0, burn = 0, burnFor = 1, idle = 0;
  T3.kit.onTick(step); let puffAt = 0; function step(d) {
    let gap = ((want - angle) % (2 * PI) + 3 * PI) % (2 * PI) - PI; angle = calm ? want : angle + gap * (1 - exp(-d * 5.5)); turn.rotation.y = angle; idle += d;
    back = max(0, back - d * 1.7); tube.position.z = -.11 * back * back; tube.rotation.x = -.13 - .2 * back * back + (calm ? 0 : sin(idle * 1.1) * .008);
    if (burn > 0) { burn = max(0, burn - d); const k = burn / burnFor; ember.visible = burn > 0; ember.position.y = .068 + .062 * k; fuse.scale.y = max(.05, k); fuse.position.y = .062 + .035 * k; if (!calm && (puffAt += d) > .11) { puffAt = 0; group.updateWorldMatrix(true, true); puff(group.worldToLocal(ember.getWorldPosition(V())), V(rnd(-.02, .02), .16, rnd(-.02, .02)), .05, .9, '#d8d0c8', .4); } }
    for (const s of smoke) if (s.t < 1) { s.t = min(1, s.t + d / s.time); if (!calm) { s.p.position.addScaledVector(s.v, d); s.v.multiplyScalar(exp(-d * 2.6)); s.v.y += d * .09; } const e = 1 - (1 - s.t) ** 3; s.p.scale.setScalar(s.size * (calm ? .8 : .35 + e * .9)); s.p.material.opacity = s.dense * min(1, s.t * 9) * (1 - s.t) ** 1.3; s.p.visible = s.t < 1; }
    for (const l of [...loads]) { l.t += d; l.m.visible = l.t > 0; const e = min(1, max(0, l.t / .3)); l.m.position.y = .026 + (calm ? 0 : (1 - e) ** 2 * .22); if (l.t > l.go) { const k = min(1, (l.t - l.go) / .4), q = k * k * (3 - 2 * k); l.m.position.set(l.x * (1 - q), .026 + sin(k * PI) * .22 + q * .16, .66 - (.66 - HERE) * q); l.m.scale.setScalar(1 - q * .6); if (k === 1) { l.m.removeFromParent(); loads.splice(loads.indexOf(l), 1); } } }
    for (const [c, s] of sooty) if ((s.t -= d) <= 0) clean(c);
  }
  return {
    lanterns, show, soot, aim(seat, now) { want = angleTo(seat); if (now) angle = want; }, light(ms) { burn = burnFor = ms / 1000; }, power(on) { powder.visible = on; },
    shoot(boom, seat, big) { burn = 0; ember.visible = false; fuse.scale.y = 1; fuse.position.y = .095; powder.visible = false; const m = mouth(), dir = V(sin(want), .12, cos(want)); if (!boom) { for (let i = 0; i < 4; i++) puff(m, dir.clone().multiplyScalar(rnd(.12, .3)).add(V(0, .1, 0)), .13, rnd(.8, 1.2), '#e8e4dc', .5); return; }
      back = calm ? 0 : big ? 1.25 : 1; const n = big ? 20 : 14, far = seat < 0 ? .5 : 1; for (let i = 0; i < n; i++) puff(m, dir.clone().multiplyScalar(rnd(.6, 3) * far).add(V(rnd(-.28, .28), rnd(-.05, .35), rnd(-.28, .28))), rnd(.26, .46) * (big ? 1.25 : 1), rnd(1.3, 2.5), ['#3a3432', '#5c5450', '#857c76'][i % 3], 1); soot(T3.seats[seat]); },
    sweep() { const m = mouth(); for (let i = 0; i < 5; i++) puff(m, V(sin(want) * .3 + rnd(-.1, .1), .15, cos(want) * .3 + rnd(-.1, .1)), .14, 1.1, '#b8a888', .5); }, forget() { for (const c of [...sooty.keys()]) clean(c); rows = ''; },
  };
}
