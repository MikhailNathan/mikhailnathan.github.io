// A golf ball that is somebody's character: a true round ball in the colour and pattern of their fur, that really rolls, and on it their own face, ears, hat and glasses, which stay upright and look at you.
// The ears and the hat are only for the eye: what rolls and bumps is the round ball, exactly as big as it is drawn. A band in the player's own colour goes round it, so two raccoons are never mixed up.
import * as T from '../vendor/three.module.js';
import { canvas, texture, strokes, rnd } from './art.js';
import { V, sin, cos, PI, min, max, abs, exp, std, once, memo, fur } from './kit.js';
import { fuzz, relief, through } from './look.js';
import { buildHead } from './animals.js';
import { buildHat, buildGlasses } from './hats.js';
import { ANIMALS } from '../shared/looks.js';
import { R } from '../shared/golf.js';
const HEAD = .235, S = R / HEAD, q = new T.Quaternion(), axis = V(), tint = new T.Color();

const average = map => { const k = 'avg' + map.uuid; if (memo.has(k)) return memo.get(k); const c = map.image, g = c.getContext('2d', { willReadFrequently: true }), d = g.getImageData(0, 0, c.width, c.height).data, s = [0, 0, 0]; let n = 0; for (let i = 0; i < d.length; i += 4 * 97) { s[0] += d[i]; s[1] += d[i + 1]; s[2] += d[i + 2]; n++; } const out = new T.Color(s[0] / n / 255, s[1] / n / 255, s[2] / n / 255).convertSRGBToLinear(); memo.set(k, out); return out; };
// Many small parts become two meshes, one dull and one shiny, with the colours in the corners. soft(o) says which parts to leave out.
function melt(root, keep) {
  root.updateMatrixWorld(true); const back = root.matrixWorld.clone().invert(), sets = [[], []], M = new T.Matrix4(), N = new T.Matrix3(), v = V();
  root.traverse(o => { if (!o.isMesh || o.isInstancedMesh || !keep(o)) return; for (let p = o; p; p = p.parent) if (!p.visible) return; const m = o.material; sets[m.isMeshBasicMaterial || m.roughness < .42 ? 1 : 0].push(o); });
  return sets.map(l => { let n = 0, k = 0; for (const o of l) { const p = o.geometry.attributes.position.count; n += p; k += o.geometry.index ? o.geometry.index.count : p; } const pos = new Float32Array(n * 3), nor = new Float32Array(n * 3), col = new Float32Array(n * 3), idx = new Uint32Array(k); let a = 0, b = 0;
    for (const o of l) { const g = o.geometry, p = g.attributes.position, w = g.attributes.normal, m = o.material; tint.copy(m.color); if (m.map?.image?.getContext) tint.multiply(average(m.map)); if (m.isMeshBasicMaterial) tint.set('#fff'); M.multiplyMatrices(back, o.matrixWorld); N.getNormalMatrix(M); const flip = M.determinant() < 0; for (let i = 0; i < p.count; i++) { v.fromBufferAttribute(p, i).applyMatrix4(M).toArray(pos, (a + i) * 3); v.fromBufferAttribute(w, i).applyMatrix3(N).normalize().toArray(nor, (a + i) * 3); tint.toArray(col, (a + i) * 3); } const c = g.index ? g.index.count : p.count; for (let i = 0; i < c; i++) { const j = flip ? i - i % 3 + 2 - i % 3 : i; idx[b + i] = a + (g.index ? g.index.getX(j) : j); } a += p.count; b += c; }
    const g = new T.BufferGeometry(); g.setAttribute('position', new T.BufferAttribute(pos, 3)); g.setAttribute('normal', new T.BufferAttribute(nor, 3)); g.setAttribute('color', new T.BufferAttribute(col, 3)); g.setIndex(new T.BufferAttribute(idx, 1)); return g; });
}
const dull = () => once('golfDull', () => through(std('#fff', .82, { vertexColors: true, side: T.DoubleSide }), { color: '#ffc9a8', k: .5, wrap: .35 })), shiny = () => once('golfShiny', () => std('#fff', .16, { vertexColors: true })); // light shines through ears and tips of fur

// The pattern on the rolling part: fur in the character's colour, spots like the dimples of a golf ball, and the band.
const PATTERN = { cat: 'stripes', raccoon: 'rings', croc: 'scales', shihtzu: 'patches', goat: 'patches' };
function coat(animal, color, band) {
  return once('golfCoat' + animal + color + band, () => {
    const paint = (g, w, h, rel) => {
      const c = new T.Color(color), dark = '#' + c.clone().multiplyScalar(.42).getHexString(), pale = '#' + c.clone().lerp(new T.Color('#fff2e0'), .6).getHexString(), k = PATTERN[animal]; g.fillStyle = rel ? '#9a9a9a' : color; g.fillRect(0, 0, w, h);
      if (!rel && k === 'stripes') for (let i = 0; i < 16; i++) { g.fillStyle = dark + 'b0'; g.beginPath(); g.ellipse(i * w / 16 + 8, i % 2 ? h * .3 : h * .7, 7, h * .15, .12, 0, 7); g.fill(); } if (!rel && k === 'rings') for (const y of [.2, .8]) { g.fillStyle = dark + 'c0'; g.fillRect(0, y * h - 13, w, 26); } if (!rel && k === 'patches') for (let i = 0; i < 9; i++) { g.fillStyle = (i % 3 ? pale : dark) + 'c8'; g.beginPath(); g.ellipse(rnd(w), h * rnd(.2, .8), rnd(26, 60), rnd(18, 40), rnd(3), 0, 7); g.fill(); }
      if (!rel) strokes(g, w, h, 5200, animal === 'croc' ? 3 : 11, 17, (x, y) => PI / 2 + sin(x * .05) * .3);
      for (let j = 1; j < 12; j++) { const y = j / 12 * h, n = max(3, Math.round(24 * sin(j / 12 * PI))), r = 6.2; for (let i = 0; i < n; i++) { const x = (i + j % 2 / 2) / n * w, wide = r / max(.25, sin(j / 12 * PI)); g.fillStyle = rel ? '#3c3c3c' : '#00000020'; for (const o of [0, w]) { g.beginPath(); g.ellipse(x - o + (o ? 0 : 0), y, wide, r, 0, 0, 7); g.fill(); } } }
      g.fillStyle = rel ? '#c8c8c8' : band; g.fillRect(0, h * .5 - 21, w, 42); g.fillStyle = rel ? '#8a8a8a' : '#fff8ea'; g.fillRect(0, h * .5 - 25, w, 5); g.fillRect(0, h * .5 + 20, w, 5);
    };
    const m = std('#fff', .78, { map: texture(canvas(512, 256, (g, w, h) => paint(g, w, h, false))), ...relief(canvas(512, 256, (g, w, h) => paint(g, w, h, true)), { bump: 1.5, vary: .5 }) }); return through(m, { color: '#ffd8b8', k: .3, wrap: .3 });
  });
}
const sphere = () => once('golfSphere', () => new T.SphereGeometry(R, 32, 22));
// The front of the head: a round piece of the painted face that lies on the ball, thick in the middle and gone at its edge.
const mask = () => once('golfMask', () => {
  const N = 40, M = 14, wide = 66 * PI / 180, pos = [], uv = [], idx = []; for (let j = 0; j <= M; j++) for (let i = 0; i <= N; i++) { const t = j / M * wide, a = i / N * 2 * PI, d = V(sin(t) * cos(a), sin(t) * sin(a), cos(t)), r = R * (1.035 - .055 * (j / M) ** 5); pos.push(d.x * r, d.y * r, d.z * r); uv.push(Math.atan2(d.z, -d.x) / (2 * PI), 1 - Math.acos(d.y) / PI); if (j < M && i < N) { const k = j * (N + 1) + i; idx.push(k, k + N + 1, k + N + 2, k, k + N + 2, k + 1); } }
  const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new T.Float32BufferAttribute(uv, 2)); g.setIndex(idx); g.computeVertexNormals(); return g;
});
// Everything of a face that never changes for one look, in three moods: calm, with the mouth open, and with the eyes shut.
function face(look) {
  const { animal = 'raccoon', hat = 'none', hatColor = '#3a332e', glasses = 'none' } = look, color = look.fur || ANIMALS[animal].furs[0];
  return once('golfFace' + [animal, color, hat, hatColor, glasses], () => {
    const h = new T.Group(), H = buildHead(animal, color, h, hat), map = h.children[0].material.map; buildHat(hat, hatColor, h, H.fit); buildGlasses(glasses, h, H.fit); const first = h.children[0], wide = 1 / (H.fit.w * 1.04 || 1);
    h.scale.set(S * (1 + (wide - 1) * .8), S, S * 1.02); const top = new T.Group(); top.add(h); top.traverse(o => { if (o.isInstancedMesh) { fuzz.delete(o); o.geometry = sphere(); } });
    const lids = shut => H.lids.forEach(([up, low]) => { up.rotation.set(shut ? .38 : -.66, 0, 0); low.rotation.set(PI + (shut ? .23 : .62), 0, 0); }), keep = o => o !== first && !o.isInstancedMesh && o.geometry.type !== 'CylinderGeometry' | (o.geometry.parameters?.radiusTop > .002);
    lids(false); H.jaw.rotation.x = .1; const calm = melt(top, keep); H.jaw.rotation.x = H.gape * .95; const wow = melt(top, keep); H.jaw.rotation.x = .06; lids(true); const shut = melt(top, keep); return { calm, wow, shut, map };
  });
}
// { root, set(place, speed...), mood(name) }. root stands in the middle of the ball.
export function makeBall(player, { calm = false } = {}) {
  const look = player.look || {}, animal = look.animal || 'raccoon', color = look.fur || ANIMALS[animal].furs[0], F = face(look), root = new T.Group(), body = new T.Mesh(sphere(), coat(animal, color, player.color)), front = new T.Group(), skin = new T.Mesh(mask(), once('golfSkin' + F.map.uuid, () => through(std('#fff', .85, { map: F.map }), { color: '#ffd8b8', k: .3, wrap: .3 })));
  body.castShadow = body.receiveShadow = true; skin.receiveShadow = true; skin.castShadow = false; root.add(body, front); front.add(skin); const soft = new T.Mesh(F.calm[0], dull()), hard = new T.Mesh(F.calm[1], shiny()); soft.castShadow = hard.castShadow = false; /* the round body is shadow enough */ soft.receiveShadow = hard.receiveShadow = true; front.add(soft, hard);
  let blink = 1 + rnd(4), t = rnd(9), mood = 'calm', till = 0, turn = 0, lean = 0, side = 0, pop = 0; const put = k => { if (mood === k) return; mood = k; soft.geometry = F[k][0]; hard.geometry = F[k][1]; };
  return { root, body, front, player,
    wow(secs) { till = max(till, t + secs); }, hit(k) { pop = max(pop, min(1, k)); },
    // moved: how far it went since the last picture. eye: the direction to the camera, as an angle
    roll(dx, dy, dz, eye, dt, speed) {
      t += dt; const l = Math.hypot(dx, dz); if (l > 1e-5 && l < 2) { axis.set(dz / l, 0, -dx / l); body.quaternion.premultiply(q.setFromAxisAngle(axis, l / R)); }
      let to = eye; if (speed > .4) { const go = Math.atan2(dx, dz), d = Math.atan2(sin(go - eye), cos(go - eye)); to = eye + max(-.7, min(.7, d)); } turn += Math.atan2(sin(to - turn), cos(to - turn)) * (1 - exp(-dt * 7)); const k = min(1, speed / 9), f = Math.atan2(dx, dz) - turn; lean += ((l > 1e-5 ? cos(f) : 0) * k * .5 - lean) * (1 - exp(-dt * 8)); side += ((l > 1e-5 ? sin(f) : 0) * k * .5 - side) * (1 - exp(-dt * 8));
      const bob = calm ? 0 : sin(t * 13) * .07 * k; front.rotation.set(lean + bob - .1, turn, -side, 'YXZ'); if (pop > 0) pop = max(0, pop - dt * 5); const sq = calm ? 0 : pop * .13 * sin(pop * 9); front.scale.set(1 + sq, 1 - sq, 1 + sq);
      if (t < till || speed > 7) put('wow'); else if (!calm && t > blink) { put('shut'); if (t > blink + .13) { blink = t + rnd(1.6, 5); put('calm'); } } else put('calm');
    }, dispose() { root.removeFromParent(); } };
}
