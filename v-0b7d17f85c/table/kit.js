// Small helpers for building characters: shared parts, meshes and fur.
import * as T from '../vendor/three.module.js';
import { texture, canvas, strokes, furNoise } from './art.js';
import { fuzz, through } from './look.js';

export const V = (x = 0, y = 0, z = 0) => new T.Vector3(x, y, z), { sin, cos, PI, min, max, abs, exp, sqrt } = Math;
export const clamp = (x, a, b) => min(b, max(a, x)), ease = x => (x = clamp(x, 0, 1), x * x * (3 - 2 * x));
export const std = (color, roughness = .8, more = {}) => new T.MeshStandardMaterial({ color, roughness, ...more });
export const memo = new Map(), once = (k, make) => { if (!memo.has(k)) memo.set(k, make()); return memo.get(k); };
export function mesh(geo, mat, parent, pos, scale, rot) {
  const m = new T.Mesh(geo, mat); m.castShadow = m.receiveShadow = true;
  if (pos) m.position.copy(pos); if (scale) typeof scale === 'number' ? m.scale.setScalar(scale) : m.scale.set(...scale); if (rot) m.rotation.set(...rot);
  parent?.add(m); return m;
}
export const ball = (n = 24) => once('ball' + n, () => new T.SphereGeometry(1, n, n * .7 | 0));

/* ---------- fur: a stack of thin shells, each showing fewer hairs than the one below ---------- */
export const SHELLS = 11;
export function furMaterial(map, length, density) {
  const m = std('#fff', 1, { map });
  m.onBeforeCompile = s => {
    s.uniforms.hair = { value: once('noise', furNoise) };
    s.vertexShader = 'varying float vShell;\n' + s.vertexShader.replace('#include <begin_vertex>', `#include <begin_vertex>
      vShell = float(gl_InstanceID + 1) / ${SHELLS}.0; transformed += normal * ${length.toFixed(4)} * vShell; transformed.y -= ${(length * .45).toFixed(4)} * vShell * vShell;`);
    s.fragmentShader = 'varying float vShell;\nuniform sampler2D hair;\n' + s.fragmentShader.replace('#include <map_fragment>', `#include <map_fragment>
      float h = texture2D(hair, vMapUv * vec2(${density[0].toFixed(1)}, ${density[1].toFixed(1)})).r; if (h < vShell * .96) discard;
      diffuseColor.rgb *= .5 + .62 * vShell;`);
  };
  m.userData.patches = [`fur${length}${density}`]; return through(m, { color: '#ffe0c0', k: .4, wrap: .4 }); // light shines through the tips
}
export function fur(geo, map, length, density, parent) {
  const m = new T.InstancedMesh(geo, furMaterial(map, length, density), SHELLS), I = new T.Matrix4();
  for (let i = 0; i < SHELLS; i++) m.setMatrixAt(i, I);
  m.receiveShadow = true; m.frustumCulled = false; m.userData.fur = true; fuzz.add(m); m.addEventListener('dispose', () => fuzz.delete(m)); parent.add(m); return m;
}

export const flat = (c, n = 3000) => once('flat' + c, () => texture(canvas(256, 256, (g, w, h) => { g.fillStyle = c; g.fillRect(0, 0, w, h); strokes(g, w, h, n, 12, 20); })));
export const furry = map => once('m' + map.uuid, () => std('#fff', 1, { map }));
export const UP = V(0, 1, 0);
// Reflections: a few glowing boxes baked into a small environment.
export function glow(gl) {
  const env = new T.Scene(); env.background = new T.Color('#1a1214'); for (const [c, p, s, e] of [['#ffc98a', [0, 4, 0], [2.2, .2, 2.2], 14], ['#ff9a4a', [0, 1.4, -5], [6, 1.6, .2], 3], ['#6d8cc4', [5, 2, 3], [.2, 2, 3], 2]]) { const m = new T.Mesh(new T.BoxGeometry(...s), new T.MeshBasicMaterial({ color: new T.Color(c).multiplyScalar(e) })); m.position.set(...p); env.add(m); }
    const pm = new T.PMREMGenerator(gl); const t = pm.fromScene(env, .03).texture; pm.dispose(); return t;
}
