// The shared look of every 3D scene: painted-in-code noise, relief, skies, light that shines through things, reflections, beams and dust.
// Nothing here is downloaded, nothing blinks, and every part knows how to be switched off on a slow device (pace.js says when).
//
//   relief(heightCanvas, o)      -> { normalMap, roughnessMap }: bumps and shiny spots worked out from one grey picture. surface() in shapes.js does this by itself.
//   mottle(mat, { scale, dark, rough })   breaks up a repeated floor with large soft patches, so you never see the tiles.
//   wet(mat, { much, scale })             puddles: smooth, darker and shiny where the noise is low.
//   through(mat, { color, k, wrap })      light passes through it: leaves, cloth, ears, wax, paper (subsurface scattering, the cheap way).
//   skyLight(gl, SKY.dusk)       -> { env, map }: a painted sky with a sun or moon. scene.environment = env; dome(map) hangs it behind everything.
//   softShadow(light, radius)    sharp where things touch, softer further away.
//   mirror(finish, floorMesh, o) a floor that reflects the scene (level 0 only). beam(o) a cone of dusty light. motes(o) dust, fireflies, embers.
//   Give what needs to follow the quality level to pace.with(part): part.level(n) is called with 0 (everything) to 4 (as light as it gets).
//   finish.set(GRADE.bar) sets the steady colours of a scene.
import * as T from '../vendor/three.module.js';
import { canvas, texture } from './art.js';
import { V, sin, cos, PI, min, max, abs, clamp, once } from './kit.js';

/* ---------- noise ---------- */
const hash = (x, y, s) => { let h = Math.imul(x, 374761393) ^ Math.imul(y, 668265263) ^ Math.imul(s, 1274126177); h = Math.imul(h ^ (h >>> 13), 1274126177); return ((h ^ (h >>> 16)) >>> 0) / 4294967295; };
// Smooth noise from 0 to 1 that repeats after `p` cells, so pictures made with it have no seams.
export function noise(x, y, p, s = 1) { const X = Math.floor(x), Y = Math.floor(y), u = x - X, v = y - Y, a = u * u * (3 - 2 * u), b = v * v * (3 - 2 * v), m = q => ((q % p) + p) % p, h = (i, j) => hash(m(X + i), m(Y + j), s); return (h(0, 0) * (1 - a) + h(1, 0) * a) * (1 - b) + (h(0, 1) * (1 - a) + h(1, 1) * a) * b; }
export function fbm(x, y, p, s = 1, n = 4) { let v = 0, k = .5, t = 0; for (let i = 0; i < n; i++) { v += noise(x, y, p, s + i) * k; t += k; k *= .5; x *= 2; y *= 2; p *= 2; } return v / t; }
// One small picture that repeats: red large clouds, green fine ones, blue ridges like cracks and veins. Shaders read all of their randomness from it.
export const clouds = () => once('lookNoise', () => { const N = 128, d = new Uint8Array(N * N * 4); for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) { const x = i / N, y = j / N, k = (j * N + i) * 4, r = fbm(x * 4, y * 4, 4, 1), g = fbm(x * 16, y * 16, 16, 9, 3), b = 1 - abs(fbm(x * 6, y * 6, 6, 21) * 2 - 1); d[k] = clamp((r - .5) * 1.9 + .5, 0, 1) * 255; d[k + 1] = clamp((g - .5) * 1.7 + .5, 0, 1) * 255; d[k + 2] = b ** 4 * 255; d[k + 3] = 255; } const t = new T.DataTexture(d, N, N); t.wrapS = t.wrapT = T.RepeatWrapping; t.magFilter = T.LinearFilter; t.minFilter = T.LinearMipmapLinearFilter; t.generateMipmaps = true; t.needsUpdate = true; return t; });

/* ---------- relief: which way a surface leans, and how rough it is there ---------- */
const FINE = () => (globalThis.matchMedia?.('(pointer: coarse)').matches ? 256 : 512); // phones get smaller pictures
export function relief(src, { bump = 1, vary = .5, smudge = .25, repeat, seed = 3 } = {}) {
  const w = min(FINE(), src.width), h = min(FINE(), src.height), a = canvas(w, h, g => g.drawImage(src, 0, 0, w, h)).getContext('2d').getImageData(0, 0, w, h).data, H = new Float32Array(w * h), n = new Uint8Array(w * h * 4), r = new Uint8Array(w * h * 4); for (let i = 0; i < H.length; i++) H[i] = a[i * 4] / 255;
  const k = bump * w / 128; for (let y = 0; y < h; y++) { const up = ((y + h - 1) % h) * w, dn = ((y + 1) % h) * w, row = y * w, out = (h - 1 - y) * w; for (let x = 0; x < w; x++) { const l = row + (x + w - 1) % w, q = row + (x + 1) % w, dx = (H[l] - H[q]) * k, dy = (H[dn + x] - H[up + x]) * k, s = 127.5 / Math.sqrt(dx * dx + dy * dy + 1), o = (out + x) * 4; n[o] = 127.5 + dx * s; n[o + 1] = 127.5 + dy * s; n[o + 2] = 127.5 + s; n[o + 3] = 255;
    r[o] = r[o + 3] = 255; r[o + 1] = 255 * clamp(.8 + (.5 - H[row + x]) * vary + (fbm(x / w * 5, y / h * 5, 5, seed, 3) - .5) * smudge * 2, .2, 1); r[o + 2] = 255; } }
  const tex = d => { const t = new T.DataTexture(d, w, h); t.magFilter = T.LinearFilter; t.minFilter = T.LinearMipmapLinearFilter; t.generateMipmaps = true; t.anisotropy = 4; t.wrapS = t.wrapT = T.RepeatWrapping; if (repeat) t.repeat.set(...repeat); t.needsUpdate = true; return t; }; return { normalMap: tex(n), roughnessMap: tex(r) };
}

/* ---------- small changes to three's own material, which can be put on top of each other ---------- */
export function patch(m, key, change) { const was = m.onBeforeCompile, k = m.userData.patches = [...(m.userData.patches || []), key]; m.onBeforeCompile = function (s, r) { was.call(this, s, r); change(s); }; m.customProgramCacheKey = () => k.join('|'); m.needsUpdate = true; return m; }
const at = (code, mark, more) => code.replace(mark, mark + '\n' + more);
const WHERE = '#ifndef LOOK_AT\n#define LOOK_AT\nvarying vec3 vLook;\n#endif\n';
function where(s) { if (s.vertexShader.includes('LOOK_AT')) return; s.vertexShader = WHERE + at(s.vertexShader, '#include <project_vertex>', 'vec4 lookP = vec4(transformed, 1.);\n#ifdef USE_INSTANCING\nlookP = instanceMatrix * lookP;\n#endif\nvLook = (modelMatrix * lookP).xyz;'); s.fragmentShader = WHERE + s.fragmentShader; }
export const mottle = (m, { scale = .16, dark = .35, rough = .25, tint = null } = {}) => patch(m, `mottle${scale},${dark},${rough},${tint}`, s => {
  where(s); s.uniforms.lookN = { value: clouds() }; const f = x => x.toFixed(3), c = tint && new T.Color(tint); s.fragmentShader = 'uniform sampler2D lookN;\n' + s.fragmentShader;
  s.fragmentShader = at(s.fragmentShader, '#include <map_fragment>', `float lookM = texture2D(lookN, vLook.xz * ${f(scale)}).r * .65 + texture2D(lookN, vLook.zx * ${f(scale * 2.7)} + .37).r * .35; diffuseColor.rgb *= ${c ? `mix(vec3(${f(c.r)}, ${f(c.g)}, ${f(c.b)}), vec3(1.), smoothstep(.2, .7, lookM)) * ` : ''}(${f(1 - dark)} + ${f(dark * 2)} * lookM);`);
  s.fragmentShader = at(s.fragmentShader, '#include <roughnessmap_fragment>', `roughnessFactor = clamp(roughnessFactor + (lookM - .5) * ${f(rough * 2)}, .04, 1.);`);
});
export const wet = (m, { much = .4, scale = .12, dark = .5, shine = .07 } = {}) => patch(m, `wet${much},${scale},${dark},${shine}`, s => {
  where(s); s.uniforms.lookW = { value: clouds() }; const f = x => x.toFixed(3); s.fragmentShader = 'uniform sampler2D lookW;\n' + s.fragmentShader;
  s.fragmentShader = at(s.fragmentShader, '#include <map_fragment>', `float lookPool = 1. - smoothstep(${f(much - .07)}, ${f(much + .03)}, texture2D(lookW, vLook.xz * ${f(scale)} + .61).r * .8 + texture2D(lookW, vLook.xz * ${f(scale * 5)}).g * .2); diffuseColor.rgb *= 1. - ${f(dark)} * lookPool;`);
  s.fragmentShader = at(s.fragmentShader, '#include <roughnessmap_fragment>', `roughnessFactor = mix(roughnessFactor, ${f(shine)}, lookPool);`);
  s.fragmentShader = at(s.fragmentShader, '#include <normal_fragment_maps>', 'normal = normalize(mix(normal, nonPerturbedNormal, lookPool * .94));');
});
// Light from behind shows on the front, and light from the front wraps a little round the edge.
export const through = (m, { color = '#ffffff', k = .6, wrap = .3, own = true } = {}) => patch(m, `through${color},${k},${wrap},${own}`, s => { const f = x => x.toFixed(3), c = new T.Color(color); s.fragmentShader = s.fragmentShader.replace('#include <lights_physical_pars_fragment>', `#include <lights_physical_pars_fragment>
    void lookThrough( const in IncidentLight l, const in vec3 p, const in vec3 n, const in vec3 v, const in vec3 cn, const in PhysicalMaterial mat, inout ReflectedLight o ) { RE_Direct_Physical( l, p, n, v, cn, mat, o );
      float d = dot( n, l.direction ), back = max( 0., -d ) * .55 + pow( saturate( dot( v, -normalize( l.direction + n * .35 ) ) ), 3. ) * .9, soft = saturate( ( d + ${f(wrap)} ) / ( 1. + ${f(wrap)} ) ) - saturate( d );
      o.directDiffuse += l.color * RECIPROCAL_PI * vec3( ${f(c.r)}, ${f(c.g)}, ${f(c.b)} )${own ? ' * mat.diffuseColor' : ''} * ( back * ${f(k)} + soft * ${f(min(1, k + .25))} ); }
    #undef RE_Direct
    #define RE_Direct lookThrough`); });

/* ---------- skies: a painted picture for the background, and the light that comes from it ---------- */
// at: [turn, height] in degrees; k: how bright; r: size in degrees. stops run from straight up (0) to straight down (1).
export const SKY = {
  dusk: { stops: [[0, '#26345f'], [.3, '#4a5488'], [.42, '#a87a92'], [.485, '#f0ac7c'], [.5, '#f6bd86'], [.505, '#5f5a48'], [1, '#5c5140']], clouds: ['#f7b796', '#6f6a96', .55], lights: [{ c: '#ffcf96', k: 34, at: [-42, 14], r: 5 }, { c: '#8fa6e8', k: 1.6, at: [140, 50], r: 26 }] },
  moon: { stops: [[0, '#060a14'], [.35, '#101a30'], [.49, '#24344e'], [.51, '#0b0e10'], [1, '#07090a']], clouds: ['#3c4f70', '#0a0f1c', .5], lights: [{ c: '#cfe0ff', k: 26, at: [-65, 48], r: 4.5 }] },
  shed: { stops: [[0, '#120c0a'], [.4, '#1c130f'], [.5, '#2a1a10'], [.52, '#1a100a'], [1, '#120a06']], lights: [{ c: '#ffb468', k: 20, at: [-24, 58], r: 7 }, { c: '#ffb468', k: 20, at: [24, 58], r: 7 }, { c: '#ffd6a0', k: 5, at: [-150, 34], r: 16 }, { c: '#7d9ccc', k: 2.4, at: [120, 30], r: 14 }] },
};
const toward = ([t, h], r = 1) => V(sin(t * PI / 180) * cos(h * PI / 180) * r, sin(h * PI / 180) * r, -cos(t * PI / 180) * cos(h * PI / 180) * r);
export const skyMap = (S, w = 512) => { const h = w / 2, base = canvas(w, h, g => { const q = g.createLinearGradient(0, 0, 0, h); for (const [p, c] of S.stops) q.addColorStop(p, c); g.fillStyle = q; g.fillRect(0, 0, w, h); if (S.clouds) { const im = g.getImageData(0, 0, w, h), d = im.data, [hi, lo, much] = S.clouds, A = new T.Color(hi).convertLinearToSRGB(), B = new T.Color(lo).convertLinearToSRGB(); for (let y = 0; y < h * .5; y++) { const up = 1 - y / (h * .5), fade = min(1, (1 - abs(up - .28) * 1.35)) * much; if (fade <= 0) continue; for (let x = 0; x < w; x++) { const n = fbm(x / w * 8, y / h * 22, 8, 5, 5), a = clamp((n - .5) * 5, 0, 1) * fade, l = clamp((fbm(x / w * 8, y / h * 22 + .35, 8, 5, 5) - n) * 6 + .55, 0, 1), i = (y * w + x) * 4; for (let c = 0; c < 3; c++) { const v = (['r', 'g', 'b'][c]); d[i + c] += ((B[v] + (A[v] - B[v]) * l) * 255 - d[i + c]) * a; } } } g.putImageData(im, 0, 0); } }); const t = texture(base); t.mapping = T.EquirectangularReflectionMapping; return t; };
export function skyLight(gl, S, { strength = 1 } = {}) {
  const map = skyMap(S), env = new T.Scene(), ball = new T.Mesh(new T.SphereGeometry(20, 32, 20), new T.MeshBasicMaterial({ map: map.clone(), side: T.BackSide })); ball.material.map.mapping = T.UVMapping; ball.scale.x = -1; ball.rotation.y = PI / 2; env.add(ball);
  for (const l of S.lights || []) { const m = new T.Mesh(new T.SphereGeometry(10 * Math.tan(l.r * PI / 180), 16, 12), new T.MeshBasicMaterial({ color: new T.Color(l.c).multiplyScalar(l.k * strength) })); m.position.copy(toward(l.at, 10)); env.add(m); }
  const pm = new T.PMREMGenerator(gl), rt = pm.fromScene(env, .02); pm.dispose(); env.traverse(o => { o.geometry?.dispose(); o.material?.dispose(); }); return { env: rt.texture, map, sun: S.lights?.[0] ? toward(S.lights[0].at) : V(0, 1, 0) };
}
export const dome = (map, r = 90) => { const t = map.clone(); t.mapping = T.UVMapping; const m = new T.Mesh(new T.SphereGeometry(r, 40, 24), new T.MeshBasicMaterial({ map: t, side: T.BackSide, fog: false, depthWrite: false })); m.scale.x = -1; m.rotation.y = PI / 2; m.renderOrder = -20; m.frustumCulled = false; return m; };

/* ---------- shadows: sharp where things touch, softer the further they fall ---------- */
// three already takes a few samples in a small circle. This adds a wide circle that only sees what stands well clear of the surface.
{ const C = T.ShaderChunk, mark = 'return mix( 1.0, shadow, shadowIntensity );'; if (!C.shadowmap_pars_fragment.includes('lookWide')) C.shadowmap_pars_fragment = C.shadowmap_pars_fragment.replace(mark, `if ( frustumTest && shadowRadius > 2.9 ) { float lookWide = 0., phi = interleavedGradientNoise( gl_FragCoord.xy + 7. ) * PI2; vec2 wide = shadowRadius * 3.2 / shadowMapSize; for ( int i = 0; i < 9; i ++ ) lookWide += texture( shadowMap, vec3( shadowCoord.xy + vogelDiskSample( i, 9, phi ) * wide, shadowCoord.z - .03 ) ); lookWide /= 9.; shadow = mix( shadow, lookWide, smoothstep( 0., .35, 1. - lookWide ) ); }
			${mark}`); }
export function softShadow(light, radius = 4) { light.shadow.radius = radius; return { level(n) { light.shadow.radius = n < 2 ? radius : min(radius, 2); } }; }

/* ---------- a floor that reflects ---------- */
export const fuzz = new Set(); // all fur there is: a reflection makes do with a few of its layers
// The scene is drawn once more, upside down and at a low size, and the floor mixes it in: more at a flat angle, blurred by its own roughness, bent by its bumps.
export function mirror(finish, mesh, { strength = .5, blur = 1, bend = .05, size = .5, hide = () => [], y = 0 } = {}) {
  const rt = new T.WebGLRenderTarget(4, 4, { type: T.HalfFloatType, generateMipmaps: true, minFilter: T.LinearMipmapLinearFilter }), eye = new T.PerspectiveCamera(), U = { lookR: { value: rt.texture }, lookRM: { value: new T.Matrix4() }, lookRK: { value: strength } }, plane = new T.Plane(), clip = new T.Vector4(), q = new T.Vector4(), at3 = V(), to = V(), up = V(); let on = true, has = false;
  for (const m of [mesh.material].flat()) patch(m, `mirror${blur},${bend}`, s => { where(s); Object.assign(s.uniforms, U); s.fragmentShader = 'uniform sampler2D lookR; uniform mat4 lookRM; uniform float lookRK;\n' + s.fragmentShader.replace('#include <opaque_fragment>', `if ( lookRK > 0. ) { vec4 rp = lookRM * vec4( vLook, 1. ); vec3 lookNW = inverseTransformDirection( normal, viewMatrix ); vec2 ruv = rp.xy / rp.w + lookNW.xz * ${bend.toFixed(3)}; float facing = saturate( dot( normalize( vViewPosition ), normal ) ), fres = .05 + .95 * pow( 1. - facing, 4. );
      outgoingLight += textureLod( lookR, clamp( ruv, .002, .998 ), roughnessFactor * ${(blur * 5).toFixed(2)} ).rgb * lookRK * mix( fres, 1., .12 ) * ( 1. - roughnessFactor * .55 ); }
    #include <opaque_fragment>`); });
  const part = {
    rest: false, height(v) { y = v; }, level(n) { on = n < 1; U.lookRK.value = on && has ? strength : 0; }, get on() { return on; },
    size(w, h) { rt.setSize(max(2, w * size | 0), max(2, h * size | 0)); },
    before(gl, scene, cam) {
      if (part.rest) { U.lookRK.value = 0; return; } if (!on || !mesh.visible || !mesh.parent) return; cam.updateMatrixWorld(); at3.setFromMatrixPosition(cam.matrixWorld); if (at3.y <= y) return; to.set(0, 0, -1).applyQuaternion(cam.quaternion).add(at3); up.set(0, 1, 0).applyQuaternion(cam.quaternion);
      eye.position.set(at3.x, 2 * y - at3.y, at3.z); eye.up.set(up.x, -up.y, up.z); eye.lookAt(to.x, 2 * y - to.y, to.z); eye.near = cam.near; eye.far = cam.far; eye.updateMatrixWorld(); eye.projectionMatrix.copy(cam.projectionMatrix); eye.projectionMatrix.elements[8] *= -1; /* left and right are swapped in a mirror, so a picture that is moved aside must move the other way */
      U.lookRM.value.set(.5, 0, 0, .5, 0, .5, 0, .5, 0, 0, .5, .5, 0, 0, 0, 1).multiply(eye.projectionMatrix).multiply(eye.matrixWorldInverse);
      // cut away everything below the floor
      plane.set(up.set(0, 1, 0), -y - .004).applyMatrix4(eye.matrixWorldInverse); clip.set(plane.normal.x, plane.normal.y, plane.normal.z, plane.constant); const P = eye.projectionMatrix.elements; q.set((Math.sign(clip.x) + P[8]) / P[0], (Math.sign(clip.y) + P[9]) / P[5], -1, (1 + P[10]) / P[14]); clip.multiplyScalar(2 / clip.dot(q)); P[2] = clip.x; P[6] = clip.y; P[10] = clip.z + 1; P[14] = clip.w; eye.projectionMatrixInverse.copy(eye.projectionMatrix).invert();
      const off = [mesh, ...hide()].filter(o => o.visible), auto = gl.shadowMap.autoUpdate; for (const o of off) o.visible = false; const hairs = [...fuzz].map(f => [f, f.count]); for (const [f, n] of hairs) f.count = min(n, 3); U.lookRK.value = 0; gl.shadowMap.autoUpdate = false; gl.setRenderTarget(rt); gl.clear(); gl.render(scene, eye); gl.setRenderTarget(null); gl.shadowMap.autoUpdate = auto; for (const o of off) o.visible = true; for (const [f, n] of hairs) f.count = n; has = true; U.lookRK.value = strength;
    }, strength(v) { strength = v; }, dispose() { rt.dispose(); } };
  finish.parts.push(part); return part;
}

/* ---------- light you can see in the air ---------- */
const AIR = { value: 0 }; // one slow clock for smoke and dust
export const breathe = dt => { AIR.value = (AIR.value + dt) % 3600; };
// A cone from its top (radius a) down to the bottom (radius b). Soft at the edges, with smoke that drifts through it.
export function beam({ a = .2, b = 1.2, h = 1.6, color = '#ffd3a0', k = .16, smoke = .7, fade = 1.4 } = {}) {
  const m = new T.Mesh(new T.CylinderGeometry(a, b, h, 40, 1, true), new T.ShaderMaterial({ transparent: true, depthWrite: false, blending: T.AdditiveBlending, side: T.DoubleSide, toneMapped: false, uniforms: { t: AIR, n: { value: clouds() }, c: { value: new T.Color(color) }, k: { value: k } },
    vertexShader: 'varying vec3 p, nn, vv; varying float d; void main(){ d = 1. - uv.y; vec4 w = modelMatrix * vec4(position, 1.); p = w.xyz; vec4 e = viewMatrix * w; vv = -e.xyz; nn = normalMatrix * normal; gl_Position = projectionMatrix * e; }',
    fragmentShader: `varying vec3 p, nn, vv; varying float d; uniform float t, k; uniform vec3 c; uniform sampler2D n; void main(){ float edge = abs(dot(normalize(nn), normalize(vv))); float s = texture2D(n, p.xy * .33 + vec2(t * .006, -t * .011)).r * .6 + texture2D(n, p.zy * .71 + vec2(-t * .009, -t * .007)).g * .4; float a = edge * edge * (1. - smoothstep(.55, 1., d)) * pow(1. - d * .82, ${fade.toFixed(2)}) * smoothstep(0., .04, d); gl_FragColor = vec4(c * k * a * mix(1., s * 1.7, ${smoke.toFixed(2)}), 1.); }` }));
  m.castShadow = m.receiveShadow = false; m.renderOrder = 30; m.userData.air = true; return Object.assign(m, { strength(v) { m.material.uniforms.k.value = v; }, level(n) { m.visible = n < 3; } });
}
// Small soft specks in a box [x, y, z, width, height, depth]. rise: they float up, like embers. cone: only those in a lamp's light show, [x, y, z, how wide].
export function motes({ box = [0, 1.5, 0, 3, 2, 3], n = 120, size = .012, color = '#ffe0b0', k = .8, drift = .05, rise = 0, cone = null, soft = 0, calm = false, seed = 4 } = {}) {
  const g = new T.BufferGeometry(), p = new Float32Array(n * 3), s = new Float32Array(n * 2); for (let i = 0; i < n; i++) { for (let c = 0; c < 3; c++) p[i * 3 + c] = hash(i, c, seed); s[i * 2] = hash(i, 5, seed); s[i * 2 + 1] = hash(i, 6, seed); } g.setAttribute('position', new T.BufferAttribute(p, 3)); g.setAttribute('s', new T.BufferAttribute(s, 2));
  const u = { t: calm ? { value: 40 } : AIR, o: { value: V(box[0] - box[3] / 2, box[1] - box[4] / 2, box[2] - box[5] / 2) }, w: { value: V(box[3], box[4], box[5]) }, c: { value: new T.Color(color) }, k: { value: k }, z: { value: size }, q: { value: 800 }, l: { value: new T.Vector4(...(cone || [0, 0, 0, 0])) } };
  const m = new T.Points(g, new T.ShaderMaterial({ transparent: true, depthWrite: false, blending: T.AdditiveBlending, toneMapped: false, uniforms: u,
    vertexShader: `attribute vec2 s; uniform float t, z, q; uniform vec3 o, w; uniform vec4 l; varying float a; void main(){ float e = s.x * 6.283; vec3 f = position + vec3(sin(t * .11 + e) * .5 + t * .006, 0., cos(t * .09 + e * 1.7) * .5) * ${drift.toFixed(3)} / max(w, vec3(.01)) * 4.; f.y += (${rise.toFixed(3)} * (.6 + s.y) * t + sin(t * .13 + e * 2.3) * ${drift.toFixed(3)}) / w.y; f = fract(f - o / w); vec3 b = o + f * w; vec3 g = smoothstep(0., .12, f) * smoothstep(1., .88, f); a = g.x * g.y * g.z * (.35 + .65 * s.y);
      if (l.w > 0.) { vec3 d = b - l.xyz; a *= 1. - smoothstep(l.w * .75, l.w, length(d.xz) / max(.05, -d.y)); } vec4 v = viewMatrix * vec4(b, 1.); gl_Position = projectionMatrix * v; float r = z * (.55 + s.y * .9) * q * projectionMatrix[1][1] / max(.1, -v.z); a *= min(1., r); gl_PointSize = clamp(r, 1., 90.); }`,
    fragmentShader: `uniform vec3 c; uniform float k; varying float a; void main(){ float d = length(gl_PointCoord - .5) * 2.; gl_FragColor = vec4(c * k * a * ${soft ? 'pow(max(0., 1. - d), 2.)' : 'smoothstep(1., .25, d)'}, 1.); }` }));
  m.frustumCulled = false; m.renderOrder = 31; m.userData.air = true; return Object.assign(m, { height(px) { u.q.value = px / 2; }, level(l) { m.visible = l < 3; g.setDrawRange(0, l < 2 ? n : n >> 1); }, move(x, y, z) { u.o.value.set(x - box[3] / 2, y - box[4] / 2, z - box[5] / 2); } });
}

/* ---------- colour grade: fixed for a scene. shade: colour added to the dark parts, light: what the bright parts lean to, punch: contrast, sat: 1 is as it was ---------- */
export const GRADE = {
  bar: { shade: [-.004, .004, .014], light: [1.02, 1, .965], punch: .22, sat: 1.08 }, tense: { shade: [-.002, .006, .012], light: [1.03, .995, .94], punch: .34, sat: .98 }, beach: { shade: [-.004, .006, .02], light: [1.02, 1.005, .97], punch: .2, sat: 1.08 },
  shed: { shade: [-.004, .01, .02], light: [1.04, 1, .93], punch: .26, sat: 1.04 }, night: { shade: [-.004, .004, .02], light: [.985, 1, 1.03], punch: .3, sat: 1.02 }, fair: { shade: [.006, 0, .018], light: [1.02, 1, .97], punch: .2, sat: 1.1 },
};
