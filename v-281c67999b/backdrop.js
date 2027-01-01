// The moving picture behind the menu. The scenes are 3D models rendered ahead of time (tools/backdrops); here they get slow life:
// a little depth (it shifts slightly with the cursor), wind in the leaves, water, drifting clouds. Nothing blinks and the colours stay the same.
import INDEX from '/v-281c67999b/backdrops/index.js';
const VERT = 'attribute vec2 p; varying vec2 v; uniform vec4 box; uniform vec3 turn; uniform vec4 view; void main(){ v = p; vec2 q = (p - .5) * box.zw; q.x *= turn.z; q = mat2(turn.x, turn.y, -turn.y, turn.x) * q; q.x /= turn.z; q += box.xy + box.zw * .5; q = (q - view.xy) / view.zw; gl_Position = vec4(q.x * 2. - 1., 1. - q.y * 2., 0., 1.); }';
const BACK = `precision highp float; varying vec2 v; uniform sampler2D pic, map; uniform float t; uniform vec2 eye;
void main(){ vec2 u = v; vec3 m = texture2D(map, u).rgb; float water = smoothstep(.72, .95, m.b), lamp = smoothstep(.2, .35, m.b) * (1. - smoothstep(.6, .72, m.b)), near = 1. - m.r;
  u += vec2(sin(t * .13), .45 * cos(t * .1)) * .0045 * m.r + eye * (.15 + .85 * near);
  u += m.g * vec2(sin(t * .8 + v.x * 9. + v.y * 5.) * .0035 + sin(t * 1.7 + v.x * 31.) * .0008, sin(t * .65 + v.x * 14.) * .0022);
  u += water * vec2(sin(v.y * 260. - t * 1.1 + sin(v.x * 11.) * 2.) * .0011, sin(t * .55 + v.x * 7.) * .0035 * smoothstep(.55, .85, v.y) + sin(v.x * 60. + t * .9) * .0006);
  vec3 c = texture2D(pic, clamp(u, .001, .999)).rgb; c *= 1. + water * .045 * sin(v.x * 38. + sin(v.y * 90. - t * .5) * 2. + t * .35) + lamp * .035 * sin(t * .5 + v.x * 12.); gl_FragColor = vec4(c, 1.); }`;
const PART = 'precision mediump float; varying vec2 v; uniform sampler2D pic; void main(){ gl_FragColor = texture2D(pic, v); }';
// How each thing moves: shift across, shift down (in shares of the picture) and turn, at time t.
const MOVES = {
  drift: (t, i) => [.013 * Math.sin(t * .06 + i * 2), .002 * Math.sin(t * .11 + i), 0],
  float: (t, i) => [.003 * Math.sin(t * .23 + i), .011 * Math.sin(t * .42 + i), .045 * Math.sin(t * .31 + i)],
  float2: (t, i) => [.005 * Math.sin(t * .19 + i), .013 * Math.sin(t * .34 + i * 2), .04 * Math.sin(t * .27 + i + 1)],
  bob: (t, i) => [.006 * Math.sin(t * .09), .0035 * Math.sin(t * .8), .02 * Math.sin(t * .65)],
  bob2: (t, i) => [.014 * Math.sin(t * .05), .002 * Math.sin(t * .7 + 1), .012 * Math.sin(t * .5)],
  fall: t => [.008 * Math.sin(t * .25), t * .014, 0], fall2: t => [.01 * Math.sin(t * .2 + 2), t * .01, 0],
  train: (t, i, p) => { const way = 1.1 + p.w; return [(t / (way * 24) + .36) % 1 * way - .05 - p.w - p.x, 0, 0]; },
};
const image = src => new Promise((ok, no) => { const i = new Image(); i.onload = () => ok(i); i.onerror = no; i.src = src; });
export function backdrop(host, id, still) {
  const g = still ? null : document.createElement('canvas').getContext('webgl', { alpha: false, antialias: false, powerPreference: 'low-power' }), c = g?.canvas; let dead = false, kind = '', S = null, timer = 0, raf = 0, last = 0;
  const pick = () => innerWidth / innerHeight < .9 ? 'tall' : 'wide', base = k => `/v-281c67999b/backdrops/${id}-${k}`;
  if (!g) { const show = () => { if (kind !== pick()) host.style.backgroundImage = `url(${base(kind = pick())}.webp)`; }; show(); addEventListener('resize', show); return () => removeEventListener('resize', show); }
  const prog = f => { const p = g.createProgram(); for (const [t, s] of [[g.VERTEX_SHADER, VERT], [g.FRAGMENT_SHADER, f]]) { const x = g.createShader(t); g.shaderSource(x, s); g.compileShader(x); g.attachShader(p, x); } g.bindAttribLocation(p, 0, 'p'); g.linkProgram(p); return { p, u: n => g.getUniformLocation(p, n) }; };
  const back = prog(BACK), part = prog(PART); g.bindBuffer(g.ARRAY_BUFFER, g.createBuffer()); g.bufferData(g.ARRAY_BUFFER, new Float32Array([0, 0, 1, 0, 0, 1, 1, 1]), g.STATIC_DRAW); g.enableVertexAttribArray(0); g.vertexAttribPointer(0, 2, g.FLOAT, false, 0, 0); g.blendFunc(g.ONE, g.ONE_MINUS_SRC_ALPHA);
  const U = Object.fromEntries([['b', back], ['s', part]].map(([k, p]) => [k, Object.fromEntries(['box', 'turn', 'view', 'pic', 'map', 't', 'eye'].map(n => [n, p.u(n)]))]));
  const tex = (img, alpha) => { const x = g.createTexture(); g.bindTexture(g.TEXTURE_2D, x); g.pixelStorei(g.UNPACK_PREMULTIPLY_ALPHA_WEBGL, alpha); const m = g.getParameter(g.MAX_TEXTURE_SIZE); if (img.width > m || img.height > m) { const k = m / Math.max(img.width, img.height), y = document.createElement('canvas'); y.width = img.width * k; y.height = img.height * k; y.getContext('2d').drawImage(img, 0, 0, y.width, y.height); img = y; } g.texImage2D(g.TEXTURE_2D, 0, g.RGBA, g.RGBA, g.UNSIGNED_BYTE, img); for (const [a, b] of [[g.TEXTURE_MIN_FILTER, g.LINEAR], [g.TEXTURE_MAG_FILTER, g.LINEAR], [g.TEXTURE_WRAP_S, g.CLAMP_TO_EDGE], [g.TEXTURE_WRAP_T, g.CLAMP_TO_EDGE]]) g.texParameteri(g.TEXTURE_2D, a, b); return x; };
  async function load() {
    const k = kind = pick(), list = INDEX[id][k], [a, m, ...parts] = await Promise.all([image(base(k) + '.webp'), image(base(k) + '-map.webp'), ...list.map(p => image(`${base(k)}-${p[0]}.webp`))]); if (dead || k !== kind) return;
    for (const x of S?.all || []) g.deleteTexture(x); S = { shape: a.width / a.height, pic: tex(a, false), map: tex(m, false), parts: list.map(([, move, x, y, w, h], i) => ({ move, x, y, w, h, t: tex(parts[i], true) })) }; S.all = [S.pic, S.map, ...S.parts.map(p => p.t)];
    if (!c.isConnected) { host.append(c); c.animate({ opacity: [0, 1] }, { duration: 600, easing: 'ease-out' }); } last = 0; draw(performance.now()); tick();
  }
  const aim = [0, 0], eye = [0, 0], see = e => { if (e.pointerType === 'mouse') { aim[0] = (e.clientX / innerWidth - .5) * .016; aim[1] = (e.clientY / innerHeight - .5) * .01; } }; addEventListener('pointermove', see, { passive: true });
  function draw(now) {
    const ease = 1 - Math.exp(-Math.min(100, now - last) / 260); for (const i of [0, 1]) eye[i] += (aim[i] - eye[i]) * ease;
    last = now; const t = now / 1000, W = host.clientWidth || innerWidth, H = host.clientHeight || innerHeight, k = Math.min(devicePixelRatio || 1, 1.5, 2200 / W, 1700 / H), w = W * k | 0, h = H * k | 0; if (c.width !== w || c.height !== h) { c.width = w; c.height = h; } g.viewport(0, 0, w, h);
    const a = w / h, vw = Math.min(1, a / S.shape) * .98, vh = Math.min(1, S.shape / a) * .98, view = [(1 - vw) / 2, (1 - vh) * .62, vw, vh];
    g.disable(g.BLEND); g.useProgram(back.p); g.uniform4f(U.b.box, 0, 0, 1, 1); g.uniform3f(U.b.turn, 1, 0, 1); g.uniform4f(U.b.view, ...view); g.uniform1f(U.b.t, t % 3600); g.uniform2f(U.b.eye, ...eye); g.uniform1i(U.b.map, 1); g.activeTexture(g.TEXTURE1); g.bindTexture(g.TEXTURE_2D, S.map); g.activeTexture(g.TEXTURE0); g.bindTexture(g.TEXTURE_2D, S.pic); g.drawArrays(g.TRIANGLE_STRIP, 0, 4);
    g.enable(g.BLEND); g.useProgram(part.p); g.uniform4f(U.s.view, ...view); S.parts.forEach((p, i) => { const [x, y, r] = MOVES[p.move](t, i, p), rows = p.move.startsWith('fall') ? [-1, 0, 1] : [0]; g.uniform3f(U.s.turn, Math.cos(r), Math.sin(r), S.shape); g.bindTexture(g.TEXTURE_2D, p.t); for (const n of rows) { g.uniform4f(U.s.box, p.x + x - eye[0], p.y - eye[1] + (rows[1] === 0 ? y % p.h + n * p.h : y), p.w, p.h); g.drawArrays(g.TRIANGLE_STRIP, 0, 4); } });
  }
  // 30 pictures a second is plenty for slow movement and leaves the phone cool.
  const tick = () => { cancelAnimationFrame(raf); if (!dead && S && !document.hidden) raf = requestAnimationFrame(now => { if (now - last > 31) draw(now); tick(); }); };
  const size = () => { clearTimeout(timer); timer = setTimeout(() => { if (pick() !== kind) load().catch(() => {}); else if (S) draw(performance.now()); }, 120); };
  addEventListener('resize', size); document.addEventListener('visibilitychange', tick); c.addEventListener('webglcontextlost', () => { dead = true; c.remove(); host.style.backgroundImage = `url(${base(pick())}.webp)`; });
  load().catch(() => { host.style.backgroundImage = `url(${base(pick())}.webp)`; });
  return () => { dead = true; cancelAnimationFrame(raf); clearTimeout(timer); removeEventListener('resize', size); removeEventListener('pointermove', see); document.removeEventListener('visibilitychange', tick); g.getExtension('WEBGL_lose_context')?.loseContext(); };
}
