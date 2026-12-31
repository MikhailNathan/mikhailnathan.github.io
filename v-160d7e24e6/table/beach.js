// The view behind the stall: a late-afternoon beach (rendered by tools/backdrops) with moving water, wind in the palms, boats and clouds, and the light that comes from it.
import * as T from '../vendor/three.module.js';
import { canvas, texture } from './art.js';
import { sin, PI } from './kit.js';
import INDEX from '/v-160d7e24e6/backdrops/beach.js';

const D = 55, load = (name, srgb) => { const t = new T.TextureLoader().load(`/v-160d7e24e6/backdrops/${name}.webp`); if (srgb) t.colorSpace = T.SRGBColorSpace; t.anisotropy = 4; return t; };
export function beach(gl, scene, calm) {
  const at = new T.Group(); at.position.set(0, -6.5, 2); scene.add(at); scene.background = new T.Color('#c79a5c'); /* hung a little low, so the sea and the palms show above the counter */ const tall = 2 * D * Math.tan(31 * PI / 180), time = { value: 0 }, bright = .92;
  const m = new T.ShaderMaterial({ side: T.BackSide, depthWrite: false, uniforms: { pic: { value: load('beach', true) }, map: { value: load('beach-map') }, t: time, k: { value: bright } }, vertexShader: 'varying vec2 v; void main(){ v = vec2(1. - uv.x, uv.y); gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }', fragmentShader: `varying vec2 v; uniform sampler2D pic, map; uniform float t, k;
    void main(){ vec3 m = texture2D(map, v).rgb; float water = smoothstep(.72, .95, m.b); vec2 u = v + m.g * vec2(sin(t * .8 + v.x * 22. + v.y * 5.) * .0016 + sin(t * 1.7 + v.x * 70.) * .0004, sin(t * .65 + v.x * 30.) * .0028);
      u += water * vec2(sin(v.y * 300. - t * 1.1 + sin(v.x * 26.) * 2.) * .0005, sin(t * .55 + v.x * 17.) * .0032 * (1. - smoothstep(.33, .46, v.y)) + sin(v.x * 130. + t * .9) * .0005);
      gl_FragColor = vec4(texture2D(pic, u).rgb * k * (1. + water * .05 * sin(v.x * 90. + sin(v.y * 90. - t * .5) * 2. + t * .35)), 1.);
      #include <tonemapping_fragment>
      #include <colorspace_fragment>
    }` });
  const dome = new T.Mesh(new T.CylinderGeometry(D, D, tall, 64, 1, true, PI - PI * 80 / 180, PI * 160 / 180), m); dome.renderOrder = -10; dome.frustumCulled = false; at.add(dome);
  const parts = INDEX.map(([name, move, x, y, w, h], i) => { const o = new T.Mesh(new T.PlaneGeometry(w * D, h * D), new T.MeshBasicMaterial({ map: load('beach-' + name, true), transparent: true, depthWrite: false, fog: false, color: new T.Color(bright, bright, bright) })); o.position.set(x * D, y * D, -D + .5 + i * .02); o.renderOrder = -9; o.userData = { move, x: x * D, y: y * D, i }; at.add(o); return o; });
  // The light of that sky, for reflections and soft shade.
  const env = new T.Scene(), box = (c, k, p, s) => { const m = new T.Mesh(new T.BoxGeometry(...s), new T.MeshBasicMaterial({ color: new T.Color(c).multiplyScalar(k), side: T.DoubleSide })); m.position.set(...p); env.add(m); };
  const sky = new T.Mesh(new T.SphereGeometry(30, 32, 20), new T.MeshBasicMaterial({ side: T.BackSide, map: texture(canvas(8, 128, (g, w, h) => { const c = g.createLinearGradient(0, 0, 0, h); for (const [k, q] of [[0, '#6f9cc8'], [.36, '#b9cdd6'], [.49, '#ffd2a0'], [.52, '#c98f58'], [1, '#6d4526']]) c.addColorStop(k, q); g.fillStyle = c; g.fillRect(0, 0, w, h); })), color: new T.Color(1.15, 1.15, 1.15) })); env.add(sky);
  box('#ffcf90', 26, [-9, 5.5, -14], [3.2, 3.2, .2]); box('#5a3d22', .5, [0, 3.2, 1.5], [9, .2, 6]); for (let i = 0; i < 6; i++) box('#ffc27a', 9, [-3 + i * 1.2, 2.5, -.6], [.16, .16, .16]); box('#ffe2bd', 1.6, [2, 2.4, 6], [5, 1.6, .2]);
  const pm = new T.PMREMGenerator(gl); scene.environment = pm.fromScene(env, .015).texture; pm.dispose();
  return dt => { if (calm) return; const t = time.value += dt; for (const o of parts) { const { move, x, y, i } = o.userData; if (move === 'drift') o.position.x = x + 1.6 * sin(t * .05 + i * 2); else { const far = move === 'bob2'; o.position.x = x + (far ? 1.4 : .5) * sin(t * .06); o.position.y = y + (far ? .08 : .16) * sin(t * .8 + i); o.rotation.z = (far ? .012 : .02) * sin(t * .6 + i); } } };
}
