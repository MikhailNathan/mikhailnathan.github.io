// What the three mirrors of the jeep show. Not a second picture of the world, which a phone would pay for: each small glass works out by itself what lies behind,
// the sky of this moment, the road with its bend, the verge, trees that pass by, and in the middle mirror the back of the jeep.
import * as T from '../vendor/three.module.js';
import { bend } from '../shared/kariton.js';
const VERT = `varying vec3 p; varying vec2 q; uniform mat4 inJeep; void main(){ q = position.xy; vec4 w = modelMatrix * vec4(position, 1.); p = (inJeep * w).xyz; gl_Position = projectionMatrix * viewMatrix * w; }`;
const FRAG = `varying vec3 p; varying vec2 q; uniform vec3 aim, eye, fogC, sunC, tone; uniform mat3 out3; uniform vec4 road; uniform vec2 round2; uniform float middle, light, up, snow, thick; uniform sampler2D a, b; uniform float k, ka, kb, sa, sb;
  float h(float n){ return fract(sin(n * 91.345) * 47453.5); }
  vec3 see(sampler2D t, float s, vec3 n){ n.y = max(n.y, .004); return textureGrad(t, vec2(atan(n.z, n.x) / 6.2831853 + .5 + s, asin(n.y) / 3.14159265 + .5), vec2(.002, 0.), vec2(0., .003)).rgb; }
  void main(){
    vec3 n = normalize(aim + vec3(0., q.y * round2.y, q.x * round2.x)), d = reflect(normalize(p - eye), n); d.x = min(d.x, -.05); d = normalize(d);
    vec3 w = out3 * d, sky = mix(see(a, sa, w) * ka, see(b, sb, w) * kb, k) * tone, c = sky, L = fogC * 1.5 + sunC * .35;
    // the hills and trees far away, then trees along the road
    float az = d.z / -d.x, far = .035 + .02 * sin(az * 9. + 1.) + .012 * sin(az * 31.); if (d.y < far) c = mix(c, mix(vec3(.12, .17, .07) * L, fogC, .75), smoothstep(far, far - .012, d.y));
    if (d.y < 0.) { float t = -p.y / d.y, x = p.x + d.x * t, z = p.z + d.z * t, m = z - (-road.y - x * road.w + .5 * road.z * x * x), s = road.x + x, e = abs(m), far2 = clamp(-x / 90., 0., 1.);
      vec3 g = mix(vec3(.3, .25, .15), mix(vec3(.4, .3, .1), vec3(.13, .2, .07), up), smoothstep(6., 10., e)); g *= .85 + .3 * h(floor(s * .7) + floor(m * .8) * 17.) * (1. - far2); g = mix(g, vec3(.3, .315, .33), step(e, 3.5)); g *= 1. - .25 * step(e, 3.5) * step(fract(s / 4.5), .03 + far2 * .02) * (1. - far2);
      g = mix(g, vec3(.55, .36, .05), step(e, .08 + far2 * .05) * step(fract(s / 9.), .4)); g = mix(g, vec3(.55), step(abs(e - 3.3), .06 + far2 * .06)); g = mix(g, vec3(.8, .83, .88), snow * (e < 3.5 ? .35 : .8)); c = mix(g * L, fogC, 1. - exp(x * thick * 1.4)); }
    float flat1 = length(d.xz), cell = floor((road.x + p.x) / 13.); vec2 go = d.xz / flat1;
    for (int i = 0; i < 14; i++) { float side = i - i / 2 * 2 < 1 ? -1. : 1., i0 = cell - float(7 - i / 2), v = h(i0 + side * 40.); if (v < .35) continue; float x = (i0 + v) * 13. - road.x; vec2 to = vec2(x, side * (10. + v * 3.) - road.y - x * road.w + .5 * road.z * x * x) - p.xz; float far2 = dot(to, go), size = 1.5 + v * 1.9; if (far2 < 1.) continue;
      vec2 u = vec2(to.x * go.y - to.y * go.x, p.y + d.y / flat1 * far2 - 1.9 - size); float turn = atan(u.y, u.x), leaf = step(length(u * vec2(.8, 1.05)), size * (1. + .12 * sin(turn * 5. + i0) + .07 * sin(turn * 13. + v * 9.))), trunk = step(abs(u.x), .2) * step(u.y, 0.) * step(-2.4 - size, u.y);
      vec3 col = mix(vec3(.2, .14, .09), mix(vec3(.05, .085, .03), vec3(.16, .23, .08), smoothstep(-size, size, u.y + .5 * sin(u.x * 5.))), leaf); c = mix(c, mix(col * L, fogC, 1. - exp(-far2 * thick * 1.4)), max(leaf, trunk)); }
    if (middle > .5) { float t = (-1.7 - p.x) / d.x; vec3 r = p + d * t; float in1 = step(abs(r.z), .77), roof = in1 * smoothstep(1.735, 1.75, r.y), post = smoothstep(.7, .715, abs(r.z)) * in1, seat = in1 * smoothstep(1.02, 1.0, r.y); c = mix(c, vec3(.3, .27, .2) * L * .45, roof); c = mix(c, vec3(.55) * L, post * (1. - roof)); c = mix(c, vec3(.2, .055, .045) * L, seat); }
    else { float t = (sign(p.z) * .78 - p.z) / d.z; vec3 r = p + d * t; if (t > 0. && r.x > -1.75 && r.y < 1.0) c = vec3(.5) * L * (.6 + .5 * r.y); }
    float rim = middle > .5 ? smoothstep(.0, .012, min(.111 - abs(q.x), .028 - abs(q.y)) + .004) : smoothstep(1., .9, length(q / vec2(.063, .073))); gl_FragColor = vec4(c * .86 * mix(.35, 1., rim), 1.); }`;
// They are set for whoever drives, as in any car; from another seat you see something else in them.
export function createMirrors(jeep, air) {
  const D = air.dome.material.uniforms, U = { inJeep: { value: new T.Matrix4() }, eye: { value: new T.Vector3() }, out3: { value: new T.Matrix3() }, road: { value: new T.Vector4() }, fogC: { value: new T.Vector3() }, sunC: { value: new T.Vector3() }, up: { value: 0 }, snow: { value: 0 }, thick: { value: 0 }, light: { value: 1 }, tone: D.tone, a: D.a, b: D.b, k: D.k, ka: D.ka, kb: D.kb, sa: D.sa, sb: D.sb };
  const glass = (geo, x, y, z, middle, bow) => { const m = new T.Mesh(geo, new T.ShaderMaterial({ uniforms: { ...U, aim: { value: new T.Vector3(-.3 - x, 1.58 - y, -.39 - z).normalize().add(new T.Vector3(-1, middle ? 0 : -.02, middle ? 0 : Math.sign(z) * .12).normalize()).normalize() }, middle: { value: middle }, round2: { value: new T.Vector2(...bow) } }, vertexShader: VERT, fragmentShader: FRAG })); m.position.set(x, y, z); m.rotation.y = -Math.PI / 2; m.castShadow = m.receiveShadow = false; jeep.body.add(m); return m; };
  const all = [glass(new T.PlaneGeometry(.222, .056), .3515, 1.67, 0, 1, [1.6, .8]), ...[-1, 1].map(q => glass(new T.CircleGeometry(1, 28).scale(.063, .073, 1), .566, 1.37, q * .97, 0, [3.2, 2.4]))];
  return { all, step(j, cam, now, hills) { U.inJeep.value.copy(jeep.root.matrixWorld).invert(); U.eye.value.copy(cam.position).applyMatrix4(U.inJeep.value); U.out3.value.setFromMatrix4(jeep.root.matrixWorld); U.road.value.set(j.s, j.d, bend(j.s), j.a); U.fogC.value.copy(air.material.uniforms.fogC.value); { const c = air.sun.color; U.sunC.value.set(c.r, c.g, c.b).multiplyScalar(now.s * .12); }; U.up.value = hills; U.snow.value = now.snow; U.thick.value = now.thick; } };
}
