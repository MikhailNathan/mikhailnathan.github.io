// What the models of Clean Baguio are made of: many painted parts welded into one shape, one material for all of it, and dirt that washes off.
//
//   part(geometry, { at, rot, size, color, gloss, sway })   one piece. color can be a function (x, y, z) => '#hex' or [r, g, b]. gloss is roughness, 0 to 1; 1.2 to 2 is metal with roughness gloss - 1.
//                                                          sway: how far the wind moves it, a number or a function (x, y, z) => number.
//   weld([part, part, ...])                                  one shape out of many, ready for stuff().
//   stuff({ see, skin, leaf, soft })                         the material. see: fades when it stands between the camera and you. skin: wears dirt from skins(). leaf: light shines through.
//   crowd(parent, shape, material, most)                     many copies in one draw. put(x, y, z, { turn, size, tint, row }) between begin() and end().
import * as T from '../vendor/three.module.js';
import { V, max, min, std } from './kit.js';
import { clouds, patch, through } from './look.js';
import { OBJECTS, X0, Z0, W1, H1 } from '../shared/linis.js';
export const WIND = { value: 0 }, ME = { value: V(0, 0, -10) }, SEE = { value: 1 }; // the clock for the wind, where you stand as the camera sees it, and whether things may fade

/* ---------- shapes ---------- */
const E = new T.Euler(), Q = new T.Quaternion(), M = new T.Matrix4(), N3 = new T.Matrix3(), v = V(), c = new T.Color();
export function part(g, { at = [0, 0, 0], rot = [0, 0, 0], size = 1, color = '#ffffff', gloss = .85, sway = 0 } = {}) {
  g = g.clone(); M.compose(V(...at), Q.setFromEuler(E.set(...rot)), typeof size === 'number' ? V(size, size, size) : V(...size)); g.applyMatrix4(M); if (M.determinant() < 0 && g.index) { const f = g.index.array; for (let i = 0; i < f.length; i += 3) [f[i], f[i + 1]] = [f[i + 1], f[i]]; } if (!g.attributes.normal) g.computeVertexNormals();
  const p = g.attributes.position, n = p.count, col = new Float32Array(n * 3), glo = new Float32Array(n), sw = new Float32Array(n), fixed = typeof color !== 'function' && c.set(color).toArray(); for (let i = 0; i < n; i++) { const x = p.getX(i), y = p.getY(i), z = p.getZ(i), k = fixed || color(x, y, z); if (fixed || Array.isArray(k)) col.set(k, i * 3); else c.set(k).toArray(col, i * 3); glo[i] = gloss; sw[i] = typeof sway === 'function' ? sway(x, y, z) : sway; }
  g.setAttribute('color', new T.BufferAttribute(col, 3)); g.setAttribute('gloss', new T.BufferAttribute(glo, 1)); g.setAttribute('sway', new T.BufferAttribute(sw, 1)); return g;
}
export function weld(list) {
  list = list.flat(9).filter(Boolean); let n = 0, m = 0; for (const g of list) { n += g.attributes.position.count; m += g.index ? g.index.count : g.attributes.position.count; } const out = new T.BufferGeometry(), A = { position: 3, normal: 3, color: 3, gloss: 1, sway: 1 }, idx = n > 65535 ? new Uint32Array(m) : new Uint16Array(m); let at = 0, k = 0;
  const arr = Object.fromEntries(Object.entries(A).map(([q, s]) => [q, new Float32Array(n * s)])); for (const g of list) { for (const q in A) { const a = g.attributes[q]; if (a) arr[q].set(a.array.length === a.count * A[q] ? a.array : Float32Array.from({ length: a.count * A[q] }, (_, i) => a.getComponent(i / A[q] | 0, i % A[q])), at * A[q]); else if (q === 'color') arr[q].fill(1, at * 3, (at + g.attributes.position.count) * 3); else if (q === 'gloss') arr[q].fill(.85, at, at + g.attributes.position.count); } const c = g.attributes.position.count; if (g.index) for (let i = 0; i < g.index.count; i++) idx[k++] = g.index.array[i] + at; else for (let i = 0; i < c; i++) idx[k++] = i + at; at += c; }
  for (const q in A) out.setAttribute(q, new T.BufferAttribute(arr[q], A[q])); out.setIndex(new T.BufferAttribute(idx, 1)); out.computeBoundingSphere(); return out;
}

/* ---------- dirt on things: one row for each thing in a small picture, every level of dirt is one step brighter ---------- */
// The light of lamps and strings on whatever they shine on: a small picture of the park from above, added in the colour of the thing itself.
const dark = new T.DataTexture(new Uint8Array(4), 1, 1); dark.needsUpdate = true; export const GLOW = { value: dark };
export const lamplight = m => m.userData.own || m.userData.patches?.includes('linisLamp') ? m : patch(m, 'linisLamp', s => { s.uniforms.uGlow = GLOW; s.vertexShader = 'varying vec3 vLamp;\n' + s.vertexShader.replace('#include <project_vertex>', '#include <project_vertex>\nvec4 lampP = vec4(transformed, 1.);\n#ifdef USE_INSTANCING\nlampP = instanceMatrix * lampP;\n#endif\nvLamp = (modelMatrix * lampP).xyz;');
  s.fragmentShader = 'varying vec3 vLamp; uniform sampler2D uGlow;\n' + s.fragmentShader.replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>\ntotalEmissiveRadiance += diffuseColor.rgb * texture2D(uGlow, (vLamp.xz - vec2(${X0.toFixed(1)}, ${Z0.toFixed(1)})) / vec2(${(W1 - X0).toFixed(1)}, ${(H1 - Z0).toFixed(1)})).rgb * (1.7 - 1.45 * smoothstep(2.5, 9., vLamp.y));`); });
const W = 256, rows = OBJECTS.length, data = new Uint8Array(W * rows); let tex; export const skins = { get map() { if (!tex) { tex = new T.DataTexture(data, W, rows, T.RedFormat); tex.needsUpdate = true; } return tex; }, set(i, q) { for (let k = 0; k < W; k++) data[i * W + k] = k < q.length ? min(255, q[k] * 28) : 0; if (tex) tex.needsUpdate = true; }, clear() { data.fill(0); if (tex) tex.needsUpdate = true; } };

/* ---------- the material ---------- */
const at = (code, mark, more) => code.replace(mark, mark + '\n' + more);
// Whatever stands between the camera and you turns into a fine, steady grid, so you never lose sight of yourself.
export const clearView = (m, wide = .8) => patch(m, 'linisSee' + wide, s => { s.uniforms.uMe = ME; s.uniforms.uSee = SEE; s.fragmentShader = 'uniform vec3 uMe; uniform float uSee;\n' + at(s.fragmentShader, '#include <clipping_planes_fragment>', `{ vec3 q = -vViewPosition; float k = dot(q, uMe) / dot(uMe, uMe), d = length(q - uMe * k); float open = (1. - smoothstep(${(wide * .7).toFixed(2)}, ${(wide * 1.5).toFixed(2)}, d)) * smoothstep(-.02, .06, k) * (1. - smoothstep(.86, .97, k)) * uSee; float grid = fract(52.9829189 * fract(dot(floor(gl_FragCoord.xy), vec2(.06711056, .00583715)))); if (open * .9 > grid) discard; }`); });
export function stuff({ see = false, skin = false, leaf = false, thin = false, soft = 0, side, color = '#ffffff' } = {}) {
  const m = std(color, 1, { vertexColors: true, ...(side && { side }) }); if (leaf) through(m, { color: '#dff0a0', k: .55, wrap: .4 });
  if (thin) patch(m, 'linisThin', s => { s.vertexShader = 'attribute float leaf, aFade; varying float vGone;\n' + s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nvGone = position.y > .4 ? aFade : 0.; if (leaf < aFade) transformed = vec3(0., -9., 0.);'); s.fragmentShader = 'varying float vGone;\n' + s.fragmentShader.replace('#include <clipping_planes_fragment>', '#include <clipping_planes_fragment>\nif (fract(52.9829189 * fract(dot(floor(gl_FragCoord.xy), vec2(.06711056, .00583715)))) < vGone * 1.3 - .3) discard;'); }); // the crown between the camera and you loses its leaves one by one
  patch(m, `linisStuff${soft}`, s => { s.uniforms.uWind = WIND; s.uniforms.lookS = { value: clouds() };
    s.vertexShader = 'attribute float gloss, sway; uniform float uWind; varying float vGloss; varying vec3 vOwn;\n' + at(s.vertexShader, '#include <begin_vertex>', `vGloss = gloss; vOwn = position; if (sway > 0. && transformed.y > -8.) { vec3 w = vec3(0.);
#ifdef USE_INSTANCING
      w = instanceMatrix[3].xyz;
#endif
      float a = uWind * 1.1 + w.x * .35 + w.z * .27, b = uWind * 2.3 + position.y * 1.7 + w.x + position.x * 2.; transformed.x += (sin(a) * .7 + sin(b) * .22) * sway; transformed.z += (cos(a * .83 + 1.) * .5 + cos(b * 1.1) * .2) * sway; }`);
    s.fragmentShader = 'varying float vGloss; varying vec3 vOwn; uniform sampler2D lookS;\n' + s.fragmentShader; s.fragmentShader = at(s.fragmentShader, '#include <color_fragment>', `float grain = texture2D(lookS, vOwn.xz * .9 + vOwn.y * .37).g * .6 + texture2D(lookS, vOwn.xy * .31 + vOwn.z * .23).r * .4; diffuseColor.rgb *= .8 + .4 * grain;`);
    s.fragmentShader = at(s.fragmentShader, '#include <roughnessmap_fragment>', 'roughnessFactor = clamp((vGloss > 1. ? vGloss - 1. : vGloss) + (grain - .5) * .22, .05, 1.);'); s.fragmentShader = at(s.fragmentShader, '#include <metalnessmap_fragment>', 'metalnessFactor = vGloss > 1. ? .82 : 0.;'); });
  if (skin) patch(m, 'linisSkin', s => { s.uniforms.uSkin = { value: skins.map }; // aSkin: row, cells around, cells up, height
    s.vertexShader = 'attribute vec4 aSkin; varying vec4 vSkin; varying vec3 vAt;\n' + at(s.vertexShader, '#include <begin_vertex>', 'vSkin = aSkin; vAt = position;');
    s.fragmentShader = `varying vec4 vSkin; varying vec3 vAt; uniform sampler2D uSkin; float dirt(vec2 c){ c.x = mod(c.x, vSkin.y); c.y = clamp(c.y, 0., vSkin.z - 1.); return texelFetch(uSkin, ivec2(int(c.x + c.y * vSkin.y + .5), int(vSkin.x + .5)), 0).r; }
float muck(){ vec2 p = vec2((atan(vAt.z, vAt.x) / 6.2831853 + .5) * vSkin.y, vAt.y / vSkin.w * vSkin.z) - .5, f = floor(p), e = smoothstep(0., 1., p - f); return mix(mix(dirt(f), dirt(f + vec2(1, 0)), e.x), mix(dirt(f + vec2(0, 1)), dirt(f + vec2(1, 1)), e.x), e.y); }\n` + s.fragmentShader;
    s.fragmentShader = at(s.fragmentShader, '#include <roughnessmap_fragment>', `float mk = muck(), n1 = texture2D(lookS, vOwn.xy * .55 + vOwn.z * .4).r, n2 = texture2D(lookS, vOwn.zy * 1.7 + vOwn.x).g, on = smoothstep(.0, .16, mk - (n1 * .35 + n2 * .45) * .34 * step(.004, mk) - .001) * step(.004, mk); vec3 mud = mix(vec3(.075, .058, .036), vec3(.055, .078, .026), smoothstep(.4, .75, n1 * .6 + mk * .5)) * (.6 + .9 * n2); diffuseColor.rgb = mix(diffuseColor.rgb, mud, on * (.72 + .26 * min(1., mk * 2.))); roughnessFactor = mix(roughnessFactor, .97, on);`);
    s.fragmentShader = at(s.fragmentShader, '#include <metalnessmap_fragment>', 'metalnessFactor *= 1. - on;'); });
  if (see) clearView(m); return m;
}

/* ---------- many copies ---------- */
const O = new T.Object3D(), white = new T.Color(1, 1, 1), tint = new T.Color();
export function crowd(parent, shape, mat, most, { cast = true, receive = true, still = false } = {}) {
  const g = shape.clone(), m = new T.InstancedMesh(g, mat, most); let n = 0, row = null, fades = null; if (mat.userData.patches?.includes('linisThin')) { fades = new T.InstancedBufferAttribute(new Float32Array(most), 1); fades.setUsage(T.DynamicDrawUsage); g.setAttribute('aFade', fades); } m.castShadow = cast; m.receiveShadow = receive; m.frustumCulled = still; m.count = 0; m.setColorAt(0, white); if (mat.userData.patches?.includes('linisSkin')) { row = new T.InstancedBufferAttribute(new Float32Array(most * 4), 4); g.setAttribute('aSkin', row); } if (!still) { m.instanceMatrix.setUsage(T.DynamicDrawUsage); m.instanceColor.setUsage(T.DynamicDrawUsage); } parent.add(m);
  return { m, fades, get n() { return n; }, begin() { n = 0; }, put(x, y, z, { turn = 0, size = 1, tint: col, row: o, lean = 0, roll = 0 } = {}) { if (n >= most) return; O.position.set(x, y, z); O.rotation.set(roll, turn, lean, 'YXZ'); typeof size === 'number' ? O.scale.setScalar(size) : O.scale.set(...size); O.updateMatrix(); m.setMatrixAt(n, O.matrix); m.setColorAt(n, col === undefined ? white : typeof col === 'string' ? tint.set(col) : col); if (row && o) row.setXYZW(n, o.i, o.skin[0], o.skin[1], o.h); n++; }, end() { m.count = n; m.instanceMatrix.needsUpdate = m.instanceColor.needsUpdate = true; if (row) row.needsUpdate = true; if (still) m.computeBoundingSphere(); } };
}
