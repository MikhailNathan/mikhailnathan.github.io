// The last step of every picture: soft contact shadows where things touch, a gentle glow on bright spots, film-like colour, and the scene's own steady colour grade (GRADE in look.js).
import * as T from '../vendor/three.module.js';
const vert = 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = vec4(position.xy, 0., 1.); }';
const GRADE = `uniform vec3 shade3, light; uniform float punch, sat; vec3 grade(vec3 c){ vec3 g = pow(max(c, vec3(0.)), vec3(.4545)); g = mix(g, g * g * (3. - 2. * g), punch); float l = dot(g, vec3(.2126, .7152, .0722)); g += shade3 * (1. - l) * (1. - l) * smoothstep(0., .06, l + .02); g *= mix(vec3(1.), light, smoothstep(.15, 1., l)); g = mix(vec3(dot(g, vec3(.2126, .7152, .0722))), g, sat); return pow(max(g, vec3(0.)), vec3(2.2)); }`, graded = () => ({ shade3: new T.Vector3(), light: new T.Vector3(1, 1, 1), punch: 0, sat: 1 });
const pass = (uniforms, fragmentShader) => new T.ShaderMaterial({ uniforms: Object.fromEntries(Object.entries(uniforms).map(([k, value]) => [k, { value }])), vertexShader: vert, fragmentShader: 'varying vec2 vUv;\n' + fragmentShader, depthTest: false, depthWrite: false, toneMapped: false });

export function createFinish(gl, { exposure = 1, radius = .22, shade = 1.1, bloom = .22, vignette = .28, warmth = .03 } = {}) {
  const half = { type: T.HalfFloatType, depthBuffer: false }, main = new T.WebGLRenderTarget(4, 4, { type: T.HalfFloatType, samples: 4 }); main.depthTexture = new T.DepthTexture(4, 4, T.UnsignedIntType);
  const aoT = new T.WebGLRenderTarget(4, 4, half), b1 = new T.WebGLRenderTarget(4, 4, half), b2 = new T.WebGLRenderTarget(4, 4, half), screen = new T.Scene(), eye = new T.OrthographicCamera(-1, 1, 1, -1, 0, 1), quad = new T.Mesh(new T.PlaneGeometry(2, 2), null); quad.frustumCulled = false; screen.add(quad);
  const ao = pass({ tDepth: main.depthTexture, inv: new T.Matrix4(), proj: new T.Matrix4(), px: new T.Vector2(), radius, shade }, `uniform sampler2D tDepth; uniform mat4 inv, proj; uniform vec2 px; uniform float radius, shade;
    vec3 at(vec2 uv){ uv = (floor(uv / px + .01) + .5) * px; /* always the middle of a pixel, or flat things get stripes */ vec4 v = inv * vec4(uv * 2. - 1., texture2D(tDepth, uv).r * 2. - 1., 1.); return v.xyz / v.w; }
    void main(){ if (texture2D(tDepth, vUv).r >= 1.) { gl_FragColor = vec4(1., 100., 0., 1.); return; }
      vec3 p = at(vUv), r = at(vUv + vec2(px.x, 0.)) - p, l = p - at(vUv - vec2(px.x, 0.)), u = at(vUv + vec2(0., px.y)) - p, d = p - at(vUv - vec2(0., px.y));
      vec3 n = normalize(cross(abs(r.z) < abs(l.z) ? r : l, abs(u.z) < abs(d.z) ? u : d)); float spin = 6.283 * fract(52.98 * fract(dot(gl_FragCoord.xy, vec2(.0671, .00584)))), sum = 0.;
      for (int i = 0; i < 14; i++) { float k = (float(i) + .5) / 14., a = spin + float(i) * 2.4; vec2 o = vec2(cos(a), sin(a)) * radius * k * vec2(proj[0][0], proj[1][1]) / -p.z * .5; vec3 v = at(vUv + o) - p; float dd = dot(v, v); sum += max(0., dot(v, n) - .004 * -p.z) / (dd + .0008) * smoothstep(radius * radius * 2.2, 0., dd); }
      gl_FragColor = vec4(clamp(1. - shade * radius * sum / 14., 0., 1.), -p.z, 0., 1.); }`);
  const bright = pass({ t: main.texture, px: new T.Vector2() }, 'uniform sampler2D t; uniform vec2 px; void main(){ vec3 c = vec3(0.); for (int x = 0; x < 2; x++) for (int y = 0; y < 2; y++) c += min(texture2D(t, vUv + (vec2(x, y) - .5) * px * 2.).rgb, 12.); c *= .25; float l = max(c.r, max(c.g, c.b)); gl_FragColor = vec4(c * smoothstep(.95, 2.2, l), 1.); }');
  const blur = pass({ t: null, dir: new T.Vector2() }, 'uniform sampler2D t; uniform vec2 dir; void main(){ vec3 c = vec3(0.); float w = 0.; for (int i = -8; i <= 8; i++) { float k = exp(-float(i * i) / 26.); c += texture2D(t, vUv + dir * float(i)).rgb * k; w += k; } gl_FragColor = vec4(c / w, 1.); }');
  const out = pass({ t: main.texture, tAo: aoT.texture, tB: b1.texture, px: new T.Vector2(), toneMappingExposure: exposure, bloom, vignette, warmth, ...graded() }, `${GRADE} uniform sampler2D t, tAo, tB; uniform vec2 px; uniform float bloom, vignette, warmth;
    #include <tonemapping_pars_fragment>
    void main(){ vec4 c = texture2D(t, vUv); float z = texture2D(tAo, vUv).g, s = 0., w = 0.; for (int x = -2; x < 2; x++) for (int y = -2; y < 2; y++) { vec2 q = texture2D(tAo, vUv + (vec2(x, y) + .5) * px).rg; float k = 1. / (.02 + abs(q.g - z)); s += q.r * k; w += k; } float a = s / w;
      vec3 col = c.rgb * mix(vec3(.30, .17, .14), vec3(1.), a) + texture2D(tB, vUv).rgb * bloom;
      col = ACESFilmicToneMapping(col); vec2 e = vUv - .5; col *= 1. - vignette * smoothstep(.25, .95, dot(e, e) * 2.); float l = dot(col, vec3(.2126, .7152, .0722)); col += vec3(warmth, warmth * .3, -warmth * .6) * l * (1. - l) * 2.; col = grade(mix(vec3(l), col, 1.06));
      float grain = fract(52.98 * fract(dot(gl_FragCoord.xy, vec2(.0671, .00584)))) / 255.; gl_FragColor = vec4(sRGBTransferOETF(vec4(clamp(col, 0., 1.), 1.)).rgb + grain, 1.); }`);
  // the light version for slow devices: same colours, no contact shadows and no glow
  const plain = pass({ t: main.texture, toneMappingExposure: exposure, vignette, warmth, ...graded() }, `${GRADE} uniform sampler2D t; uniform float vignette, warmth;
    #include <tonemapping_pars_fragment>
    void main(){ vec3 col = ACESFilmicToneMapping(texture2D(t, vUv).rgb); vec2 e = vUv - .5; col *= 1. - vignette * smoothstep(.25, .95, dot(e, e) * 2.); float l = dot(col, vec3(.2126, .7152, .0722)); col += vec3(warmth, warmth * .3, -warmth * .6) * l * (1. - l) * 2.; gl_FragColor = vec4(sRGBTransferOETF(vec4(clamp(grade(mix(vec3(l), col, 1.06)), 0., 1.), 1.)).rgb, 1.); }`);
  // Speed: what rushes past is smeared along the way it moves over the screen, worked out from how far away it is. Only the way you travel counts, so turning your head stays sharp, and so does all in the box you sit in.
  let rush = null; const hurry = () => { const to = new T.WebGLRenderTarget(main.width, main.height, half), m = pass({ t: main.texture, tDepth: main.depthTexture, inv: new T.Matrix4(), eye: new T.Matrix4(), look: new T.Matrix4(), own: new T.Matrix4(), lo: new T.Vector3(), hi: new T.Vector3(), way: new T.Vector3(), most: .05 }, `uniform sampler2D t, tDepth; uniform mat4 inv, eye, look, own; uniform vec3 lo, hi, way; uniform float most;
    vec4 at(vec2 uv){ vec4 v = inv * vec4(uv * 2. - 1., texture2D(tDepth, uv).r * 2. - 1., 1.); return eye * vec4(v.xyz / v.w, 1.); }
    float mine(vec4 w){ vec3 q = (own * w).xyz; return step(lo.x, q.x) * step(q.x, hi.x) * step(lo.y, q.y) * step(q.y, hi.y) * step(lo.z, q.z) * step(q.z, hi.z); }
    void main(){ vec4 c = texture2D(t, vUv), w = at(vUv); if (mine(w) > .5) { gl_FragColor = c; return; } vec4 b = look * vec4(w.xyz + way, 1.); vec2 v = vUv - (b.xy / b.w * .5 + .5); float l = length(v); if (l < .0008 || b.w <= 0.) { gl_FragColor = c; return; } v *= min(1., most / l);
      float j = fract(52.98 * fract(dot(gl_FragCoord.xy, vec2(.0671, .00584)))), n = 1.; vec3 sum = c.rgb; for (int i = 0; i < 8; i++) { vec2 uv = clamp(vUv + v * ((float(i) + j) / 8. - .5), .001, .999); float k = 1. - mine(at(uv)); sum += texture2D(t, uv).rgb * k; n += k; } gl_FragColor = vec4(sum / n, 1.); }`); return { to, m }; };
  const draw = (m, to) => { quad.material = m; gl.setRenderTarget(to); gl.render(screen, eye); };
  const parts = []; // things that draw something of their own first, like the mirror in look.js
  return {
    on: true, parts, set(o) { for (const m of [out, plain]) for (const k in o) { const u = m.uniforms[k === 'shade' && Array.isArray(o[k]) ? 'shade3' : k]; if (u) Array.isArray(o[k]) ? u.value.fromArray(o[k]) : u.value = o[k]; } },
    size(w, h, ratio) { const W = Math.max(2, w * ratio | 0), H = Math.max(2, h * ratio | 0); main.setSize(W, H); aoT.setSize(W >> 1, H >> 1); b1.setSize(W >> 2, H >> 2); b2.setSize(W >> 2, H >> 2); ao.uniforms.px.value.set(1 / W, 1 / H); bright.uniforms.px.value.set(1 / W, 1 / H); out.uniforms.px.value.set(2 / W, 2 / H); for (const p of parts) p.size?.(W, H); },
    air: null, // { run(draw, main, cam) -> texture }: fog and light in the air, see kariton-air.js
    expose(k) { out.uniforms.toneMappingExposure.value = plain.uniforms.toneMappingExposure.value = exposure * k; },
    // way: how far the eye travelled while the picture was taken (world metres), or null. own, lo, hi: the box that travels along.
    motion(way, own, lo, hi, most = .05) { this.way = way; if (!way) return; rush ??= hurry(); const u = rush.m.uniforms; u.way.value.copy(way); u.own.value.copy(own); u.lo.value.copy(lo); u.hi.value.copy(hi); u.most.value = most; },
    render(scene, cam) {
      for (const p of parts) p.before?.(gl, scene, cam);
      gl.setRenderTarget(main); gl.render(scene, cam); const src = this.air ? this.air.run(draw, main, cam) : main.texture; bright.uniforms.t.value = src; const fast = this.way && rush && this.way.lengthSq() > 1e-5; if (fast) { if (rush.to.width !== main.width || rush.to.height !== main.height) rush.to.setSize(main.width, main.height); const u = rush.m.uniforms; u.inv.value.copy(cam.projectionMatrixInverse); u.eye.value.copy(cam.matrixWorld); u.look.value.multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse); u.t.value = src; draw(rush.m, rush.to); } out.uniforms.t.value = plain.uniforms.t.value = fast ? rush.to.texture : src; const auto = gl.shadowMap.autoUpdate; gl.shadowMap.autoUpdate = false; if (!this.on) { draw(plain, null); gl.shadowMap.autoUpdate = auto; return; }
      ao.uniforms.inv.value.copy(cam.projectionMatrixInverse); ao.uniforms.proj.value.copy(cam.projectionMatrix); draw(ao, aoT); draw(bright, b1);
      blur.uniforms.t.value = b1.texture; blur.uniforms.dir.value.set(1 / b1.width, 0); draw(blur, b2); blur.uniforms.t.value = b2.texture; blur.uniforms.dir.value.set(0, 1 / b1.height); draw(blur, b1); draw(out, null); gl.shadowMap.autoUpdate = auto;
    },
    smooth(v) { const n = v ? 4 : 0; if (main.samples !== n) { main.samples = n; main.dispose(); } },
    // Shaders depend on where they draw to, so they are made with the same targets as in render().
    async compile(obj, cam, scene) { gl.setRenderTarget(main); const all = [gl.compileAsync(obj, cam, scene === obj ? null : scene)]; if (scene === obj) for (const [m, to] of [[ao, aoT], [bright, b1], [blur, b2], [out, null], [plain, null]]) { quad.material = m; gl.setRenderTarget(to); all.push(gl.compileAsync(screen, eye)); } gl.setRenderTarget(null); await Promise.all(all); },
    dispose() { rush?.to.dispose(); this.air?.dispose(); for (const r of [main, aoT, b1, b2, ...parts]) r.dispose?.(); },
  };
}
