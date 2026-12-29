// Everyone in the room, posing together in the lobby. They look at your cursor, and tapping one gets an answer (lively.js).
import * as T from '../vendor/three.module.js';
import { Character } from './character.js';
import { glow, V, PI, min, max, sin, exp } from './kit.js';
import { notice, poke, puff, target } from './lively.js';

export function createLineup(host, { calm = matchMedia('(prefers-reduced-motion: reduce)').matches } = {}) {
  const gl = new T.WebGLRenderer({ antialias: true, alpha: true }); gl.shadowMap.enabled = true; gl.shadowMap.type = T.PCFShadowMap; gl.toneMapping = T.ACESFilmicToneMapping; gl.toneMappingExposure = 1.25; host.append(gl.domElement);
  const scene = new T.Scene(), cam = new T.PerspectiveCamera(24, 1, .1, 40); scene.environment = glow(gl); scene.environmentIntensity = .6;
  const key = new T.DirectionalLight('#fff0d8', 2.6); key.position.set(-2, 4.5, 4); key.castShadow = true; key.shadow.mapSize.set(1024, 1024); Object.assign(key.shadow.camera, { left: -4, right: 4, top: 3, bottom: -1, far: 14 }); key.shadow.bias = -.0005; key.shadow.normalBias = .02; scene.add(key, new T.HemisphereLight('#ffffff', '#8a6a5a', 1.3));
  const ledges = [0, 1].map(() => { const e = document.createElement('div'); e.className = 'ledge'; host.append(e); return e; });
  const crew = new Map(); let list = [], live = true, last = 0, t = 0, W = 0, H = 0, first = true;
  function place() {
    W = host.clientWidth || W; if (W && list.length) { const k = list.length > 4, c = k ? Math.ceil(list.length / 2) : list.length; host.style.height = Math.round(min(k ? 440 : W < 560 ? 215 : 330, W * (k ? 2.66 : 1.3) / (c * .98 + .15))) + 'px'; } H = host.clientHeight || parseFloat(host.style.height) || H; if (!W || !H) return; gl.setPixelRatio(min(devicePixelRatio, 2)); gl.setSize(W, H); cam.aspect = W / H;
    const n = list.length, front = n > 4 ? Math.ceil(n / 2) : n, back = n - front, cols = max(front, back, 1), gap = .98, STEP = 1.36, tall = back ? STEP + 1.3 : 1.3, wide = cols * gap + .15, h = max(tall, wide / cam.aspect), d = h / 2 / Math.tan(12 * PI / 180);
    list.forEach((p, i) => { const m = crew.get(p.id), b = i >= front, k = b ? i - front : i, c = b ? back : front; m.to = V((k - (c - 1) / 2) * gap, b ? STEP : 0, 0); if (first || calm) m.who.root.position.copy(m.to); });
    const mid = .56 + h / 2; cam.position.set(0, mid + .1, d); cam.lookAt(0, mid, 0); cam.updateProjectionMatrix(); cam.updateMatrixWorld(); first = false; ledges.forEach((e, i) => { e.hidden = i === 1 && !back; const y = V(0, .66 + i * STEP, .3).project(cam).y; e.style.top = ((1 - y) / 2 * H).toFixed(1) + 'px'; });
  }
  function set(players, outfit) {
    for (const [id, m] of crew) if (!players.some(p => p.id === id)) { drop(m); crew.delete(id); }
    for (const p of players) {
      const look = { ...p.look, jacket: p.look?.jacket || p.color, ...(outfit && { outfit }) }, k = JSON.stringify([look, p.name, p.color, p.note]); let m = crew.get(p.id); if (m?.k === k) { m.who.sleep(!p.online); continue; }
      const was = m; if (m) drop(m); const who = new Character({ ...look, calm }); who.chair.visible = false; who.setHand(0); who.lookAt(V(0, 1.3, 6)); scene.add(who.root); const tag = document.createElement('div'); tag.className = 'plate'; tag.style.setProperty('--c', p.color); tag.innerHTML = '<b></b><small></small>'; tag.firstChild.textContent = p.name; tag.lastChild.textContent = p.note; host.append(tag);
      if (was) who.root.position.copy(was.who.root.position); else { who.root.position.set(0, 1.6, 0); if (!first) who.play('cheer'); } m = { who, tag, k, vy: 0 }; m.fresh = !was && !first; crew.set(p.id, m); who.sleep(!p.online);
    }
    list = players; host.classList.toggle('two', players.length > 4); place(); for (const m of crew.values()) if (m.fresh) { m.fresh = false; m.who.root.position.set(m.to.x, m.to.y + 1.5, m.to.z); }
  }
  function drop(m) { m.who.root.removeFromParent(); m.who.root.traverse(o => { if (o.isInstancedMesh) o.dispose(); }); m.tag.remove(); }
  const ro = new ResizeObserver(place); ro.observe(host);
  function loop(n) {
    if (!live) return; if (!host.isConnected) return stop(); requestAnimationFrame(loop); if (document.hidden) return; const dt = min(.05, (n - last) / 1000), real = min(.4, (n - last) / 1000); last = n; t += dt; const box = calm ? null : gl.domElement.getBoundingClientRect(), to = calm ? null : target(), unit = H / 2 / Math.tan(cam.fov * PI / 360) / cam.position.z;
    for (const m of crew.values()) { const p = m.who.root.position; if (m.to) p.lerp(m.to, calm ? 1 : 1 - exp(-real * 7)); if (box) { const h = V(p.x, p.y + 1.24, p.z).project(cam); m.unit = unit; m.head = { x: (h.x + 1) / 2 * W, y: (1 - h.y) / 2 * H }; const what = notice(m.who, { x: box.left + m.head.x, y: box.top + m.head.y, unit }, 0, to); if (what === 'rub' && n > (m.sigh || 0)) { m.sigh = n + 420; puff(host, m.head.x, m.head.y - unit * .3, '❤'); } } m.who.update(dt); const q = V(p.x, p.y + .66, p.z + .3).project(cam); m.tag.style.transform = `translate(-50%, -50%) translate(${((q.x + 1) / 2 * W).toFixed(1)}px, ${((1 - q.y) / 2 * H).toFixed(1)}px)`; }
    gl.render(scene, cam);
  }
  // Tap somebody: the closest one whose body is under the finger. Names count too.
  const under = e => { const r = gl.domElement.getBoundingClientRect(), x = e.clientX - r.left, y = e.clientY - r.top; let best = null, d = 1e9; for (const m of crew.values()) if (m.head) { const dx = Math.abs(x - m.head.x), dy = y - m.head.y; if (dx < m.unit * .42 && dy > -m.unit * .4 && dy < m.unit * .8 && dx < d) { d = dx; best = m; } } return best; };
  if (!calm) { host.addEventListener('click', e => { const m = under(e); if (m && poke(m.who) === 'kiss') puff(host, m.head.x, m.head.y - m.unit * .3, '❤'); }); host.addEventListener('pointermove', e => { host.style.cursor = under(e) ? 'pointer' : ''; }); }
  requestAnimationFrame(loop);
  function stop() { live = false; ro.disconnect(); gl.dispose(); gl.forceContextLoss(); }
  return { set, stop, react(id, n) { crew.get(id)?.who.play(n); }, get live() { return live; } };
}
