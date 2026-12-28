// The dressing room: one character on a plain backdrop. Drag to turn them around.
import * as T from '../vendor/three.module.js';
import { Character } from './character.js';
import { glow, mesh, V, PI, min, max } from './kit.js';
import { rbox, timber } from './shapes.js';

export function createPreview(host, { calm = matchMedia('(prefers-reduced-motion: reduce)').matches, counter = false } = {}) {
  const gl = new T.WebGLRenderer({ antialias: true, alpha: true }); gl.shadowMap.enabled = true; gl.shadowMap.type = T.PCFShadowMap; gl.toneMapping = T.ACESFilmicToneMapping; gl.toneMappingExposure = 1.2; host.append(gl.domElement);
  const scene = new T.Scene(), cam = new T.PerspectiveCamera(30, 1, .1, 20); scene.environment = glow(gl); scene.environmentIntensity = .55;
  const key = new T.SpotLight('#ffe2b8', 26, 8, .6, .6, 2); key.position.set(-1.1, 2.6, 2.1); key.target.position.set(0, 1.1, 0); key.castShadow = true; key.shadow.mapSize.set(1024, 1024); key.shadow.bias = -.0005; key.shadow.normalBias = .02; scene.add(key, key.target);
  const rim = new T.DirectionalLight('#9ab4e8', 1.6); rim.position.set(1.6, 1.8, -1.6); scene.add(rim, new T.HemisphereLight('#fff0dc', '#6a4a3a', .9));
  const spin = new T.Group(); scene.add(spin); let who = null, turn = -.25, want = -.25, live = true, last = 0, shown = '';
  if (counter) { mesh(rbox(5, .07, .62, .02), timber('#6a3e24', 1, [4, 1], .4), scene, V(0, .735, .58)).castShadow = false; mesh(rbox(5, 1.2, .5, .02), timber('#a8683c', 6, [1, 1], .6), scene, V(0, .1, .56)); const fill = new T.PointLight('#ffe2c0', 1.6, 4, 2); fill.position.set(0, .7, 2); scene.add(fill); }
  function resize() { const w = host.clientWidth, h = host.clientHeight; if (!w || !h) return; gl.setPixelRatio(min(devicePixelRatio, 2)); gl.setSize(w, h); cam.aspect = w / h; const d = counter ? 2.3 * max(1, .9 / cam.aspect) : 2.05 * max(1, .82 / cam.aspect), y = counter ? min(1.06, .62 + .257 * d) : 1.13; cam.position.set(0, y + .07, d); cam.lookAt(0, y, 0); cam.updateProjectionMatrix(); }
  new ResizeObserver(resize).observe(host); resize();
  let from = null; const el = gl.domElement; el.style.touchAction = 'pan-y'; el.style.cursor = 'grab';
  el.onpointerdown = e => { from = [e.clientX, want]; el.setPointerCapture(e.pointerId); }; el.onpointermove = e => { if (from) want = from[1] + (e.clientX - from[0]) * .012; }; el.onpointerup = el.onpointercancel = () => { from = null; };
  function loop(now) {
    if (!live) return; if (!host.isConnected) return stop(); requestAnimationFrame(loop); if (document.hidden) return; const dt = min(.05, (now - last) / 1000); last = now;
    if (who) { turn += (want - turn) * (calm ? 1 : min(1, dt * 9)); spin.rotation.y = turn; who.update(dt); } gl.render(scene, cam);
  }
  requestAnimationFrame(loop);
  function stop() { live = false; gl.dispose(); gl.forceContextLoss(); }
  return {
    set(look) { const k = JSON.stringify(look); if (k === shown) return; shown = k; if (who) { who.root.removeFromParent(); who.root.traverse(o => { if (o.isInstancedMesh) o.dispose(); }); } who = new Character({ ...look, calm }); who.setHand(0); who.chair.visible = false; who.lookAt(V(0, 1.2, 3)); spin.add(who.root); }, turn: r => { want = r; }, play: n => who?.play(n), stop,
  };
}
