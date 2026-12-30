// The front page and the dressing room: one character on a plain backdrop. Drag to turn them around, tap or stroke them (lively.js).
// wide: the picture reaches past its box on both sides, so a paw is not cut off.
import * as T from '../vendor/three.module.js';
import { Character } from './character.js';
import { glow, mesh, V, PI, min, max } from './kit.js';
import { rbox, timber } from './shapes.js';
import { standing } from './clothes.js';
import { notice, poke, puff, seen } from './lively.js';
const DOZE = 60000;

export function createPreview(host, { calm = matchMedia('(prefers-reduced-motion: reduce)').matches, counter = false, wide = false } = {}) {
  const gl = new T.WebGLRenderer({ antialias: true, alpha: true }); gl.shadowMap.enabled = true; gl.shadowMap.type = T.PCFShadowMap; gl.toneMapping = T.ACESFilmicToneMapping; gl.toneMappingExposure = 1.2; host.append(gl.domElement);
  const scene = new T.Scene(), cam = new T.PerspectiveCamera(30, 1, .1, 20); scene.environment = glow(gl); scene.environmentIntensity = .55;
  const key = new T.SpotLight('#ffe2b8', 26, 8, .6, .6, 2); key.position.set(-1.1, 2.6, 2.1); key.target.position.set(0, 1.1, 0); key.castShadow = true; key.shadow.mapSize.set(1024, 1024); key.shadow.bias = -.0005; key.shadow.normalBias = .02; scene.add(key, key.target);
  const rim = new T.DirectionalLight('#9ab4e8', 1.6); rim.position.set(1.6, 1.8, -1.6); scene.add(rim, new T.HemisphereLight('#fff0dc', '#6a4a3a', .9));
  const spin = new T.Group(); scene.add(spin); let who = null, turn = -.25, want = -.25, live = true, last = 0, shown = '', side = 0, W = 0, H = 0, sigh = 0; const head = V();
  const bar = new T.Group(); scene.add(bar); let full = false; // full: the whole person, to look at the clothes
  if (counter) { mesh(rbox(5, .07, .62, .02), timber('#6a3e24', 1, [4, 1], .4), bar, V(0, .735, .58)).castShadow = false; mesh(rbox(5, 1.2, .5, .02), timber('#a8683c', 6, [1, 1], .6), bar, V(0, .1, .56)); const fill = new T.PointLight('#ffe2c0', 1.6, 4, 2); fill.position.set(0, .7, 2); scene.add(fill); }
  function resize() { const w = host.clientWidth, h = host.clientHeight; if (!w || !h) return; const r = host.getBoundingClientRect(); side = wide ? Math.floor(max(0, min(w * .3, r.left, document.documentElement.clientWidth - r.right))) : 0; W = w + side * 2; H = h; gl.setPixelRatio(min(devicePixelRatio, 2)); gl.setSize(W, H); gl.domElement.style.left = -side + 'px'; cam.aspect = W / H; const own = w / h, d = full ? 3.15 * max(1, .62 / own) : counter ? 2.3 * max(1, .9 / own) : 2.05 * max(1, .82 / own), y = full ? .8 : counter ? min(1.06, .62 + .257 * d) : 1.13; cam.position.set(0, y + .07, d); cam.lookAt(0, y, 0); cam.updateProjectionMatrix(); }
  new ResizeObserver(resize).observe(host); resize();
  let from = null; const el = gl.domElement; el.style.touchAction = 'pan-y'; el.style.cursor = 'grab';
  const over = e => { const r = el.getBoundingClientRect(); return who && Math.abs(e.clientX - r.left - W / 2) < H * .36; };
  el.onpointerdown = e => { if (!over(e)) return; from = [e.clientX, want, performance.now(), e.clientY]; el.setPointerCapture(e.pointerId); }; el.onpointermove = e => { if (from) want = from[1] + (e.clientX - from[0]) * .012; }; el.onpointercancel = () => { from = null; };
  el.onpointerup = e => { const f = from; from = null; if (!f || !who || calm || performance.now() - f[2] > 500 || Math.hypot(e.clientX - f[0], e.clientY - f[3]) > 9) return; want = f[1]; if (poke(who) === 'kiss') heart(); };
  const heart = (t = '❤') => { const u = H / 2 / Math.tan(cam.fov * PI / 360) / cam.position.z; puff(host, head.x - side + (Math.random() - .5) * u * .5, head.y - u * .3, t); };
  function lively(now) { // where the head is on the page, and what there is to see
    const r = el.getBoundingClientRect(), p = who.root.localToWorld(head.set(0, 1.24, 0)), z = cam.position.z - p.z; p.project(cam); head.set((p.x + 1) / 2 * W, (1 - p.y) / 2 * H, 0);
    const doze = !counter && now - seen.any > DOZE; if (who.asleep && !doze) who.play('stare'); who.sleep(doze); const what = from ? '' : notice(who, { x: r.left + head.x, y: r.top + head.y, unit: H / 2 / Math.tan(cam.fov * PI / 360) / z }, turn);
    if (now > sigh && (what === 'rub' || doze)) { sigh = now + (doze ? 2600 : 420); heart(doze ? 'z' : '❤'); }
  }
  function loop(now) {
    if (!live) return; if (!host.isConnected) return stop(); requestAnimationFrame(loop); if (document.hidden) return; const dt = min(.05, (now - last) / 1000); last = now;
    if (who) { turn += (want - turn) * (calm ? 1 : min(1, dt * 9)); spin.rotation.y = turn; if (!calm) lively(now); who.update(dt); } gl.render(scene, cam);
  }
  requestAnimationFrame(loop);
  function stop() { live = false; gl.dispose(); gl.forceContextLoss(); }
  function feet() { who.walk = 0; who.root.add(standing(who, JSON.parse(shown).jacket)); }
  return {
    stand(on) { if (on === full) return; full = on; bar.visible = !on; const l = shown; shown = ''; resize(); if (l) this.set(JSON.parse(l)); },
    set(look) { const k = JSON.stringify(look); if (k === shown) return; shown = k; if (who) { who.root.removeFromParent(); who.root.traverse(o => { if (o.isInstancedMesh) o.dispose(); }); } who = new Character({ ...look, calm }); who.setHand(0); who.chair.visible = false; if (full) feet(); who.lookAt(V(0, 1.2, 3)); spin.add(who.root); }, turn: r => { want = r; }, play: n => who?.play(n), stop,
  };
}
