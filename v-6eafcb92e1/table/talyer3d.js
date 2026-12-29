// Bahala Na in 3D: everybody in an oil drum, the machine behind them, and what it does to them. Knows where things are, not what the rules say.
import * as T from '../vendor/three.module.js';
import { canvas, texture, rnd } from './art.js';
import { Character } from './character.js';
import { V, sin, cos, PI, min, max, abs, exp, clamp, ease, std, once, mesh, glow } from './kit.js';
import { rbox, surface, steel } from './shapes.js';
import { createFinish } from './finish.js';
import { createPace } from './pace.js';
import { GRADE, SKY, beam, breathe, mirror, motes, mottle, skyLight, softShadow } from './look.js';
import { cartAt, pressure } from '../shared/bahala.js';
import { grp, paint, hazard, plate, room, jeepney, drumG, bolts, guard, boiler, blade, tarp, stamper, pistonRow, payMachine, floorboard, crate, cracker, stand } from './talyer.js';

const TONE = { '': ['#f4ead5', '#1d1a1c'], held: ['#f2b705', '#1d1a1c'], good: ['#1f7a48', '#fff'], bad: ['#b3200c', '#fff'], out: ['#1d1a1c', '#f4ead5'] }, FONT = 'Brico, sans-serif';
const TINT = { soot: ['#3a3331', '#000'], dust: ['#d9b684', '#5a3c18'], dirt: ['#a08a74', '#1a120a'] }, UPTO = { bantay: 2.75, boiler: 2.35, pistons: 1.75, split: 2.6, pasa: 2.35 }, TILT = .13;

export function createTalyer(host, { calm = matchMedia('(prefers-reduced-motion: reduce)').matches } = {}) {
  const gl = new T.WebGLRenderer({ antialias: false, powerPreference: 'high-performance' }); gl.shadowMap.enabled = true; gl.shadowMap.type = T.PCFShadowMap; gl.toneMapping = T.ACESFilmicToneMapping; host.append(gl.domElement);
  const scene = new T.Scene(), cam = new T.PerspectiveCamera(30, 1, .5, 60), finish = createFinish(gl, { exposure: 1.05, vignette: .6, bloom: .4, shade: 1.3 }); scene.add(cam); scene.background = new T.Color('#0a0706'); scene.environment = skyLight(gl, SKY.shed).env; scene.environmentIntensity = .4; finish.set(GRADE.shed);
  const sun = new T.DirectionalLight('#ffc487', 2); sun.position.set(-3.4, 7.5, 6); sun.target.position.set(0, 1, -.4); sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048); Object.assign(sun.shadow.camera, { left: -5.4, right: 5.4, top: 4.4, bottom: -4.4, near: 1, far: 18 }); sun.shadow.bias = -.0004; sun.shadow.normalBias = .02; const soft = softShadow(sun, 5); scene.add(sun, sun.target);
  const fill = new T.DirectionalLight('#6f8fbc', .5); fill.position.set(5, 3, 4); scene.add(fill); for (const x of [-1.9, 1.9]) { const l = new T.PointLight('#ffa850', 11, 7, 1.7); l.position.set(x, 4, .1); scene.add(l); }
  // Danger: the daylight sinks, a red glow grows behind the machine and the camera leans in. Slowly, and never blinking.
  const back = new T.PointLight('#ff3214', 0, 9, 1.4); back.position.set(0, 2.2, -2.5); scene.add(back); let tense = 0, dip = 0;
  const risk = t => { const v = view, g = v?.g; if (!v || v.phase !== 'play' || !g || v.winner) return v?.phase === 'intro' ? .3 : 0; switch (v.machine) { case 'bantay': return { sleep: .3, stir: .75, awake: 1 }[t >= g.from ? g.mood : 'sleep'] ?? .3; case 'boiler': return g.stage === 'up' ? min(1, .25 + pressure(g, t) / 110) : g.stage === 'end' ? .1 : .3; case 'plates': return 1 - .75 * clamp((g.ends - t) / (g.ends - g.from), 0, 1) || .4; case 'crowd': case 'split': return g.stage === 'end' ? 1 : .45; case 'pasa': return .85; case 'saw': return g.stage === 'ready' ? .4 : g.stage === 'end' ? .3 : .9; default: return .5; } };
  function gloom(dt) { tense += (risk(now) - tense) * (1 - exp(-dt * 1.8)); dip *= exp(-dt * 5); sun.intensity = 2 - 1.05 * tense; fill.intensity = .5 - .2 * tense; back.intensity = 15 * tense ** 2; scene.environmentIntensity = .4 - .16 * tense; finish.set({ vignette: .6 + .25 * tense }); }
  const { board, floor } = room(scene), jeep = jeepney(scene); jeep.position.set(5.6, 0, -1.7); jeep.rotation.y = -.42;
  // an oily floor that reflects, light from the lamps and through a gap in the roof, and dust in it
  mottle(floor.material, { scale: .11, dark: .3, rough: .34 }); const rays = [-1.9, 1.9].map(x => { const b = beam({ a: .3, b: 1.7, h: 3.9, color: '#ffb866', k: .05 }); b.position.set(x, 2.15, -.2); scene.add(b); return b; }), day = beam({ a: .5, b: 1.15, h: 8, color: '#ffd9a8', k: .06, fade: .7 }); day.position.set(-4.4, 3, -1.2); day.rotation.set(.1, 0, -.5); scene.add(day);
  const dust = motes({ box: [0, 2.2, .3, 9, 4, 3], n: 150, size: .02, color: '#ffcf96', k: .55, drift: .09, calm }); scene.add(dust); const shine = mirror(finish, floor, { strength: .6, blur: .7, bend: .05, hide: () => [dust, ...rays, day] });
  const cement = once('cement', () => surface(512, 512, (c, b, w, h) => { c.fillStyle = '#8f8474'; c.fillRect(0, 0, w, h); for (let i = 0; i < 5000; i++) { const k = rnd(255) | 0; c.fillStyle = `rgba(${k},${k},${k},.08)`; c.fillRect(rnd(w), rnd(h), rnd(1, 5), rnd(1, 5)); } for (let i = 0; i < 24; i++) { c.fillStyle = `rgba(40,26,16,${rnd(.04, .14)})`; c.fillRect(rnd(w), 0, rnd(4, 30), rnd(h)); } }, { repeat: [4, 1], rough: .85, bump: 1 }));
  const block = z => { const g = grp(scene), box = mesh(new T.BoxGeometry(1, 1, 1), cement, g), edge = mesh(rbox(1, .09, .06, .015), hazard(), g); return { set(w, h, d) { g.visible = h > .02; box.scale.set(w, max(h, .01), d); box.position.set(0, h / 2, z - d / 2); edge.scale.x = w; edge.position.set(0, h - .06, z + .01); } }; }, dock = block(-.98), step = block(.2);

  /* ----- smoke, sparks and flying bolts ----- */
  const puffT = texture(canvas(64, 64, g => { const c = g.createRadialGradient(32, 32, 2, 32, 32, 31); c.addColorStop(0, '#ffffffff'); c.addColorStop(.5, '#ffffff99'); c.addColorStop(1, '#ffffff00'); g.fillStyle = c; g.fillRect(0, 0, 64, 64); })), bits = Array.from({ length: 80 }, () => { const s = new T.Sprite(new T.SpriteMaterial({ map: puffT, transparent: true, opacity: 0, depthWrite: false })); s.visible = false; scene.add(s); return { s, t: 1, v: V() }; }); let nextBit = 0;
  function puff(p, color, { n = 1, size = .2, speed = .5, up = .35, life = 1.3, grow = 2.2, solid = .75 } = {}) { for (let i = 0; i < n; i++) { const b = bits[nextBit++ % bits.length], a = rnd(PI * 2), q = rnd(.3, 1) * speed; b.t = 0; b.life = life * rnd(.75, 1.2); b.size = size * rnd(.7, 1.3); b.grow = grow; b.solid = solid; b.v.set(cos(a) * q, up * rnd(.5, 1.4), sin(a) * q * .6); b.s.position.copy(p).add(V(rnd(-.1, .1), rnd(-.06, .06), rnd(-.04, .1))); b.s.material.color.set(color); b.s.visible = true; } }
  const fly = [], coins = Array.from({ length: 26 }, () => { const b = bolts(1, o => o.scale.setScalar(1.5)); b.visible = false; scene.add(b); return b; }); let nextCoin = 0;
  function toss(from, to, n = 1, lag = .07) { for (let i = 0; i < n; i++) { const o = coins[nextCoin++ % coins.length], old = fly.findIndex(f => f.o === o); if (old >= 0) fly.splice(old, 1); fly.push({ o, a: from.clone().add(V(rnd(-.2, .2), rnd(.1), rnd(-.1, .1))), b: to.clone().add(V(rnd(-.08, .08), 0, 0)), t: -i * lag, h: rnd(.5, .9) }); } }
  const arcs = Array.from({ length: 8 }, () => { const l = grp(scene), m = once('arcM', () => new T.MeshBasicMaterial({ color: '#8fc4ff' })); for (let i = 0; i < 8; i++) l.add(new T.Mesh(once('arcG', () => new T.CylinderGeometry(.016, .016, 1, 6)), m)); l.visible = false; return { l, t: 0 }; });
  function arc(a, b) { const x = arcs.find(x => x.t <= 0); if (!x) return; x.t = .9; x.l.visible = true; let p = a.clone(); x.l.children.forEach((c, i) => { const q = a.clone().lerp(b, (i + 1) / 8); if (i < 7) q.add(V(rnd(-.13, .13), rnd(-.13, .13), rnd(-.05, .05))); const d = q.clone().sub(p); c.position.copy(p).addScaledVector(d, .5); c.scale.y = d.length(); c.quaternion.setFromUnitVectors(V(0, 1, 0), d.normalize()); p = q; }); }

  /* ----- the crew ----- */
  const crew = new Map(); let order = [], me = null, W = 1, H = 1, tall = false, top = 64, bottom = 1e4, view = null, now = 0, mem = {}, drawn = false, slow = 16;
  function card() { const c = document.createElement('canvas'), t = new T.CanvasTexture(c); c.width = 420; c.height = 200; t.colorSpace = T.SRGBColorSpace; t.anisotropy = 8; const g = grp(scene), face = mesh(new T.PlaneGeometry(1, 1), std('#fff', .75, { map: t, emissive: '#fff', emissiveMap: t, emissiveIntensity: .28 }), g, V(0, 0, .021)), back = mesh(new T.BoxGeometry(1, 1, .035), std('#3a2a1c', .7), g); face.castShadow = false; return { g, c, t, face, back, key: '' }; }
  function write(o, long) { // long: one line for a lane of the saw, otherwise two lines on the drum
    const [name, text, tone] = o.note, key = [name, text, tone, long, o.id === me].join('|'), k = o.card; if (k.key === key) return; k.key = key; const w = long ? 620 : 420, h = long ? 96 : 200; if (k.c.width !== w) { k.c.width = w; k.c.height = h; k.t.dispose(); } const [w1, h1] = long ? [1.3, .2] : [.86, .41]; k.face.scale.set(w1, h1, 1); k.back.scale.set(w1 + .03, h1 + .03, 1);
    const g = k.c.getContext('2d'), [bg, ink] = TONE[tone] || TONE[''], mine = o.id === me; g.textBaseline = 'middle'; g.fillStyle = '#f4ead5'; g.fillRect(0, 0, w, h); const line = (t, x, y, room, size, align, weight = 800) => { g.textAlign = align; do g.font = `${weight} ${size}px ${FONT}`; while (g.measureText(t).width > room && (size -= 2) > 30); g.fillText(t, x, y, room); };
    if (long) { const nw = text ? 250 : 0; if (nw) { g.fillStyle = bg; g.fillRect(w - nw, 0, nw, h); g.fillStyle = ink; line(text, w - nw / 2, h / 2 + 3, nw - 24, 54, 'center', 700); } g.fillStyle = '#1d1a1c'; line(name, 22, h / 2 + 3, w - nw - 36, 60, 'left'); }
    else { if (text) { g.fillStyle = bg; g.fillRect(0, h * .52, w, h); g.fillStyle = ink; line(text, w / 2, h * .765, w - 34, 68, 'center', 700); } g.fillStyle = '#1d1a1c'; line(name, w / 2, text ? h * .275 : h * .52, w - 34, text ? 78 : 88, 'center'); }
    g.strokeStyle = mine ? '#d98e04' : '#1d1a1c'; g.lineWidth = mine ? 18 : 7; g.strokeRect(0, 0, w, h); k.t.needsUpdate = true;
  }
  const kill = o => { o.g.removeFromParent(); o.card.g.removeFromParent(); o.card.t.dispose(); o.rope.removeFromParent(); o.g.traverse(m => { if (m.isInstancedMesh) m.dispose(); }); };
  function setCrew(list, who) {
    me = who; order = list.map(p => p.id); for (const [id, o] of crew) if (!order.includes(id)) { kill(o); crew.delete(id); }
    for (const p of list) {
      const key = JSON.stringify([p.look, p.color]); let o = crew.get(p.id); if (o && o.key !== key) { kill(o); crew.delete(p.id); o = null; }
      if (!o) { const g = grp(scene), b = grp(g), man = new Character({ ...p.look, jacket: p.look?.jacket || p.color, calm }); man.chair.visible = false; man.setHand(0); b.add(man.root); mesh(drumG(), paint(p.color, .1), b); const rope = grp(scene); mesh(new T.CylinderGeometry(.016, .016, 6, 8), std('#c9b48a', .9), rope, V(0, 3.05, 0)); mesh(new T.CylinderGeometry(.035, .035, .26, 14).rotateZ(PI / 2), hazard(), rope); rope.visible = false;
        o = { id: p.id, key, g, b, man, rope, card: card(), note: [p.name, '', ''], tint: '', how: '', t: 0, s: 1, seat: V(), x: null, up: 1, fresh: true, squash: 1 }; crew.set(p.id, o); const q = o; pace.soon(g, cam, scene).then(() => { q.set = true; }); }
      o.note[0] = p.name; o.man.sleep?.(p.online === false); write(o, L.saw);
    }
    if (view) seats();
  }
  const dyed = new Map(); function dye(o, kind) { // soot and sawdust over everything
    if (o.tint === kind) return; o.tint = kind; const [c, e] = TINT[kind] || []; o.man.root.traverse(m => { if (!m.isMesh || !m.material.isMeshStandardMaterial) return; if (m.userData.fur) { m.material.color.set(c || '#fff'); return; } const base = m.userData.clean ??= m.material; if (!kind) { m.material = base; return; } const k = base.uuid + kind; if (!dyed.has(k)) { const d = base.clone(); d.color.multiply(new T.Color(c)); d.emissive.set(e); d.emissiveIntensity = .4; dyed.set(k, d); } m.material = dyed.get(k); });
  }
  function out(o, how) { o.how = how; o.t = 0; o.hit = false; o.man.act = null; }
  const fresh = o => { o.how = ''; o.t = 0; o.squash = 1; dye(o, ''); o.man.root.position.set(0, 0, 0); o.man.root.rotation.set(0, 0, 0); o.man.root.visible = true; };

  /* ----- where everybody and everything goes ----- */
  const L = { rows: 1, cols: 1, D: .7, rise: 0, wide: 4, high: 3, low: 0, saw: false }, aim = { x: 0, y: 1.5, d: 12, off: 0 }, at = { ...aim }, props = {}; let cur = '', placed = '';
  const lanes = i => { const n = max(1, order.length), two = !tall && n > 2, rows = Math.ceil(n / (two ? 2 : 1)), h = min(.92, 3.35 / rows), s = min(.95, h + (rows > 5 ? .03 : 0)), run = tall ? 1.62 : two ? 2.5 : 4.6, W = tall ? 3.82 : two ? 4.9 : 7.3, left = two ? (i >= rows ? .12 : -W - .02) : -W / 2, r = rows - 1 - (i || 0) % rows; return { n, h, s, run, W, left, right: left + W, x0: left + W - run - .5, wide: two ? W * 2 + .2 : W, high: (rows - 1) * h + .4, y: r * h + .4, z: .9 - r * .42 }; }; // on a wide screen two blocks of lanes side by side
  const cartX = (l, pct) => l.x0 + l.run * pct / 100 - .3 * l.s;
  function seats() {
    const n = order.length, m = view?.machine, saw = m === 'saw' && view.phase !== 'intro', two = tall && n > 4, sp = tall ? .93 : 1, plates = m === 'plates'; L.rows = two ? 2 : 1; L.cols = Math.ceil(n / L.rows); L.rise = two ? (plates ? 2.3 : 1.36) : 0; L.D = (two ? 2.08 : .72) + (m === 'pistons' ? .5 : 0); L.saw = saw; L.low = -.3;
    if (saw) { const l0 = lanes(); order.forEach((id, i) => { const o = crew.get(id), l = lanes(i); if (o) { o.seat.set(o.x ?? cartX(l, 0), l.y, l.z); o.s = l.s; } }); L.wide = l0.wide * (tall ? 1.03 : 1.1); L.cx = 0; L.low = -.5; L.high = l0.high + 1.95 * l0.s; step.set(1, 0, 1); dock.set(1, 0, 1); }
    else {
      order.forEach((id, i) => { const o = crew.get(id); if (!o) return; const back = two && i < n - L.cols, c = back ? n - L.cols : two ? L.cols : n, k = back || !two ? i : i - (n - L.cols); o.seat.set((k - (c - 1) / 2) * sp, back ? L.rise : 0, back ? -.35 : .7); o.s = 1; o.turn = -o.seat.x * (tall ? .13 : .08); });
      L.wide = max(L.cols * sp * (tall ? 1.05 : 1.12), plates ? 2.4 : tall ? 3.25 : 4.4); L.cx = 0; L.high = plates ? L.rise + 2.45 : m === 'crowd' ? L.rise + 3 : L.D + (UPTO[m] || 2.2); step.set(max(L.cols * sp + .5, 4), L.rise, 1.18); dock.set(tall ? 6 : 8.6, plates || m === 'crowd' ? 0 : L.D, 2.4);
    }
    if (view?.winner) { const w = crew.get(view.winner); for (const o of crew.values()) o.g.visible = o === w; if (w) { w.seat.set(0, 0, .7); w.turn = 0; w.s = 1; if (w.how) fresh(w); } L.saw = false; L.D = .72; L.wide = 2.6; L.low = -.1; L.high = 2.3; step.set(1, 0, 1); dock.set(tall ? 6 : 8.6, L.D, 2.4); } // only the winner, above the big name
    const p = props[m]; if (p) { p.g.visible = !(view?.winner && (saw || plates)); const flat = plates || saw || m === 'crowd'; p.g.position.set(0, flat ? 0 : L.D, flat ? 0 : -1.95); p.place?.(); } board.visible = m !== 'pasa' && m !== 'crowd'; board.position.y = max(3.72, (plates ? L.rise + .6 : L.D) + 3.05); frame(); for (const o of crew.values()) write(o, saw);
  }
  function frame(quick) {
    const h = max(120, (view?.winner ? H * (tall ? .56 : .5) : min(bottom, H)) - top), px = min(W / L.wide, h / (L.high - L.low)); aim.d = H / (2 * Math.tan(cam.fov * PI / 360) * px); aim.y = (L.high + L.low) / 2; aim.x = L.cx || 0; aim.off = H / 2 - (top + h / 2); if (quick || calm || !drawn) Object.assign(at, aim);
  }
  function look() { const d = at.d * (calm ? 1 : 1 - .035 * tense - .03 * dip); cam.position.set(at.x, at.y + sin(TILT) * d, .2 + cos(TILT) * d); cam.lookAt(at.x, at.y, .2); cam.setViewOffset(W, H, 0, at.off, W, H); }
  function resize() { W = host.clientWidth || 1; H = host.clientHeight || 1; tall = W / H < .85; gl.setPixelRatio(pace.ratio); gl.setSize(W, H); finish.size(W, H, gl.getPixelRatio()); cam.aspect = W / H; cam.updateProjectionMatrix(); jeep.visible = !tall; dust.height(H * gl.getPixelRatio()); if (view) seats(); frame(true); look(); }

  /* ----- the machines: place() for the layout, run(t, dt) for the movement ----- */
  const T0 = () => performance.now() / 1000, wave = (t, k = 1) => (calm ? 0 : sin(t * k)), spot = (o, y = .9, z = .4) => o.g.position.clone().add(V(0, y * o.g.scale.x, z * o.g.scale.x)), inn = () => order.map(id => crew.get(id)).filter(o => o && !view.out[o.id]), playing = m => (view.phase === 'play' && view.machine === m ? view.g : null);
  const make = {
    bantay() {
      const p = guard(), s = { lid: 1, nod: 1, arm: 0, turn: 0, z: 0 }; p.run = (t, dt) => {
        const g = playing('bantay'), mood = g && t >= g.from ? g.mood : 'sleep', want = { sleep: [1, 1, 0], stir: [.62, .35, .1], awake: [.02, -.12, 1] }[mood], k = 1 - exp(-dt * (mood === 'awake' ? 16 : 6)), c = T0(); s.lid += (want[0] - s.lid) * k; s.nod += (want[1] - s.nod) * k; s.arm += (want[2] - s.arm) * k;
        s.turn += ((mood === 'awake' ? wave(c, 2.6) * .55 : 0) - s.turn) * k; p.lids[0].rotation.x = -1.75 + s.lid * 1.78; p.lids[1].rotation.x = PI + 1.75 - s.lid * 1.7; p.pupil.rotation.y = s.turn * .4; p.neck.rotation.set(s.nod * .38 + wave(c, 1.6) * .03 * s.nod, s.turn, s.nod * .16); p.neck.position.y = 1.12 + wave(c, 1.6) * .02 * s.nod; p.body.rotation.y = s.turn * .3;
        p.L.a.rotation.set(-s.arm * .7, 0, -.12 - s.arm * .3); p.R.a.rotation.set(-s.arm * 2.2, 0, .12 + s.arm * .25); p.L.low.rotation.x = -.5 - s.arm * .6; p.R.low.rotation.x = -.6 - s.arm * .3; p.body.position.y = .55 + (mood === 'stir' ? abs(wave(c, 13)) * .02 : 0);
        if (g && mood !== 'awake') for (const id of g.hold) { const o = crew.get(id); if (!o || view.out[id]) continue; o.toss = (o.toss || 0) - dt; if (o.toss <= 0) { o.toss = .42; toss(V(o.seat.x * .3, L.D + .5, -1), spot(o, .95, .1)); } }
        if (mood === 'sleep' && !calm && (s.z -= dt) < 0) { s.z = 1.5; puff(V(.32, L.D + 2.5, -1.4), '#dfe6ea', { size: .09, up: .45, speed: .12, life: 1.8 }); }
      }; return p;
    },
    boiler() {
      const p = boiler(), o = { g: grp(), a: 0, steam: 0 }; o.g.add(p.g); p.g.scale.setScalar(.84); o.run = (t, dt) => {
        const g = playing('boiler'), v = !g || g.stage === 'ready' ? 0 : g.stage === 'end' ? g.burst : pressure(g, t), burst = g?.stage === 'end' && g.grip.length, c = T0(), hot = g?.stage === 'up' ? v / 100 : 0; o.a += (v - o.a) * (1 - exp(-dt * 9)); p.needle.rotation.z = PI * .75 - o.a / 100 * PI * 1.5 + wave(c, 31) * .02 * hot;
        const j = hot ** 1.6 * .035, fat = 1 + (burst ? .05 : hot * .045); p.body.position.set(wave(c, 43) * j, abs(wave(c, 37)) * j, 0); p.body.scale.set(fat, 1, fat); if ((o.steam -= dt) < 0 && !calm) { o.steam = hot ? .42 - hot * .3 : 1.1; for (const x of hot > .35 ? [-1, 1] : [0]) puff(V(x * 1.02, L.D + (x ? 1.6 : 2.3), x ? -1.8 : -2), '#e8e2d8', { size: .13 + hot * .1, up: .6 + hot, speed: .3 + hot * .5, life: 1 }); }
        for (const q of crew.values()) { const on = g && g.stage !== 'end' && g.grip.includes(q.id) && !view.out[q.id]; q.up = clamp(q.up + (on ? -dt * 5 : dt * 2.6), 0, 1); q.rope.visible = q.up < 1 && q.g.visible; q.rope.position.set(q.g.position.x - .3, q.g.position.y + 1.38 + ease(q.up) * 4, q.g.position.z + .24); if (on && q.man.act?.long !== 1e9) { q.man.play('cheer'); if (q.man.act) q.man.act.long = 1e9; } else if (!on && q.man.act?.long === 1e9) q.man.act = null; }
      }; return o;
    },
    saw() {
      const g = grp(), all = [], o = { g, place() {
        while (all.length < 8) { const k = grp(g), base = mesh(new T.BoxGeometry(1, 1, 1), cement, k), edge = mesh(rbox(1, .035, .03, .01), hazard(), k), rails = [-1, 1].map(() => mesh(rbox(1, .035, .03, .008), steel(), k)), b = blade(.48), cloth = mesh(new T.PlaneGeometry(1, 1, 24, 1), tarp(), k), rod = mesh(new T.CylinderGeometry(.014, .014, 1, 8).rotateZ(PI / 2), steel(), k), leg = mesh(rbox(.12, .5, .2, .02), paint('#4c5a63'), k); k.add(b); const q = cloth.geometry.attributes.position; for (let i = 0; i < q.count; i++) q.setZ(i, sin(q.getX(i) * 38) * .022); cloth.geometry.computeVertexNormals(); all.push({ k, base, edge, rails, b, cloth, rod, leg, open: 1 }); }
        all.forEach((a, i) => { const l = lanes(i); a.k.visible = i < l.n; if (i >= l.n) return; const { y, z } = l, w = l.W + .02, cx = (l.right + l.left) / 2, bx = l.x0 + l.run + .33 * l.s; a.base.scale.set(w, y + .02, .46); a.base.position.set(cx, y / 2 - .01, z); a.edge.scale.x = w; a.edge.position.set(cx, y - .012, z + .235); a.rails.forEach((r, k) => { r.scale.x = l.run + .5; r.position.set(l.x0 + l.run / 2, y + .015, z + (k ? .16 : -.16) * l.s); }); a.b.scale.setScalar(max(.5, l.s)); a.b.position.set(bx, y + .34 * l.s, z); a.leg.scale.setScalar(l.s); a.leg.position.set(bx, y + .1 * l.s, z - .14 * l.s); a.y = y; a.z = z; });
      }, run(t, dt) {
        const v = playing('saw'), end = v?.stage === 'end' || view.phase === 'result'; g.visible = L.saw && !view.winner; order.forEach((id, i) => {
          const a = all[i], q = crew.get(id), l = lanes(i); if (!a || !q || !L.saw) return; a.b.rotation.z -= dt * (calm ? 1 : 9); a.open += ((v?.cover && !end ? 0 : 1) - a.open) * (1 - exp(-dt * 7)); const x1 = l.x0 + l.run * (v?.cover || 60) / 100 - .1, w = l.x0 + l.run + .1 - x1, h = 1.95 * l.s, front = a.z + .66 * l.s; q.veil = !!v?.cover && !end && (q.x ?? -9) > x1 + .6 * l.s; // the curtain hangs in front of the drums, and whoever is all the way behind it is really gone from view
          a.cloth.visible = a.rod.visible = a.open < .97; a.cloth.scale.set(w, max(.02, h * (1 - a.open)), 1); a.cloth.position.set(x1 + w / 2, a.y + h - h * (1 - a.open) / 2, front); a.rod.scale.x = w; a.rod.position.set(x1 + w / 2, a.y + h, front);
          if (!v) return; if (v.stage === 'ready') { q.x = (q.x ?? cartX(l, 0)) + (cartX(l, 0) - (q.x ?? cartX(l, 0))) * (1 - exp(-dt * 5)); q.seen = null; return; } if (view.out[id] && v.now[id] === undefined) return; const e = max(0, t - v.go); let to; // where the others stopped stays a secret until the end
          if (v.stage === 'end') to = cartAt(v, (v.stops?.[id] ?? v.hit) / 1000); else if (id === me) to = cartAt(v, min(e, mem.stop ?? v.stop ?? e) / 1000); else { if (v.braked.includes(id)) q.seen ??= q.pct ?? 0; to = min(96, q.seen ?? cartAt(v, e / 1000)); }
          q.pct = min(100, to); const x = cartX(l, q.pct); q.x = v.stage === 'end' && q.x != null ? q.x + (x - q.x) * (1 - exp(-dt * 8)) : x;
        });
      } }; return o;
    },
    plates() {
      const g = grp(), all = [], o = { g, slam: 0, place() { while (all.length < 8) { const k = grp(g), s = stamper(); mesh(rbox(.2, 2.3, .16, .03), paint('#4c5a63'), k, V(0, 1.15, -.44)); mesh(rbox(.34, .16, .72, .04), paint('#4c5a63'), k, V(0, 2.3, -.18)); s.children[0].scale.y = .22; s.children[0].position.y = .5; k.add(s); all.push({ k, s, y: 1.8 }); } all.forEach((a, i) => { const q = crew.get(order[i]); a.k.visible = !!q; if (q) a.k.position.copy(q.seat); }); },
        run(t, dt) { const v = playing('plates'), u = v ? clamp((v.ends - t) / (v.ends - v.from), 0, 1) : 1; o.slam = max(0, o.slam - dt); order.forEach((id, i) => { const a = all[i], q = crew.get(id); if (!a || !q) return; const hit = o.slam > 0 && q.how === 'flat', y = hit ? .4 : 1.68 + u * .22 + (v && u < .3 && u > 0 ? wave(T0(), 25) * .008 : 0) + (v?.stamped || view.phase === 'result' ? .16 : 0); a.y += (y - a.y) * (1 - exp(-dt * (hit ? 34 : 7))); a.s.position.y = a.y; }); } }; return o;
    },
    pistons() {
      const p = pistonRow(), o = { g: grp(), last: -1 }, y = [0, 0, 0, 0]; o.g.add(p.g); p.g.scale.setScalar(.88); p.g.position.y = -.35; o.run = (t, dt) => {
        const g = playing('pistons'), k = g?.stage === 'show' && t >= g.at ? Math.floor((t - g.at) / g.step) : -1, up = k >= 0 && k < g.n && (t - g.at) % g.step < g.step * .72 ? g.seq[k] : g?.stage === 'input' && t - (mem.hitAt || 0) < 240 ? mem.list?.at(-1) : -1;
        p.up.forEach((q, i) => { y[i] += ((i === up ? 1 : 0) - y[i]) * (1 - exp(-dt * 24)); q.position.y = 1.24 + y[i] * .42; if (i === up && k >= 0 && o.last !== k) { o.last = k; puff(V((i - 1.5) * .78, L.D + .85, -1.4), '#e8e2d8', { n: 2, size: .1, up: .3 }); } }); if (k < 0) o.last = -1;
      }; return o;
    },
    crowd() {
      const g = grp(), all = [], pit = mesh(new T.PlaneGeometry(1, 1).rotateX(-PI / 2), new T.MeshBasicMaterial({ color: '#0d0908' }), g, V(0, .012, -1.75)); pit.castShadow = false; const spotOf = (a, k) => [(k % 3 - 1) * .33 * a.w, .06 + (k / 3 | 0) * .3, .22 - (k / 3 | 0) * .3];
      const o = { g, all, y0: 0, place() { pit.scale.set(tall ? 4 : 6.4, 1, 1.5); o.y0 = L.rise + 1.8; }, slot(i, k) { const a = all[i]; return a.g.position.clone().add(V(...spotOf(a, k))); }, run(t, dt) {
        const v = playing('crowd'), m = v?.crates || o.was || [0, 0, 1], turn = `${v?.turn ?? o.no}|${tall}|${L.D}`; if (v) { o.was = v.crates; o.no = v.turn; }
        if (o.turn !== turn) { o.turn = turn; const w = tall ? (m.length > 3 ? .9 : 1.12) : 1.6; for (const a of all) a.g.removeFromParent(); all.length = 0; m.forEach((c, i) => { const f = floorboard(), a = { g: f, v: 0, w: w * .94 }; f.children.forEach(k => { if (k.geometry.type !== 'CylinderGeometry') k.scale.x = a.w; else k.position.x *= a.w; }); f.position.set((i - (m.length - 1) / 2) * w, o.y0 + (calm ? 0 : 3), -1.75); for (let k = 0; k < c; k++) { const b = crate(.31); b.position.set(...spotOf(a, k)); f.add(b); }
          const s = once('no' + i, () => plate(96, 96, (q, W) => { q.fillStyle = '#e5aa0c'; q.fillRect(0, 0, W, W); q.fillStyle = '#1d1a1c'; q.textAlign = 'center'; q.textBaseline = 'middle'; q.font = `800 78px ${FONT}`; q.fillText(i + 1, W / 2, W / 2 + 5); })); mesh(rbox(.32, .32, .03, .02), paint('#4c5a63'), f, V(0, -.2, .49)); mesh(new T.PlaneGeometry(.29, .29), s, f, V(0, -.2, .525)).castShadow = false; g.add(f); all.push(a); }); }
        const top = v?.stage === 'end' ? Math.max(...v.kg || [0]) : 1e9; all.forEach((a, i) => { if (v?.fell.includes(i) && t > v.at + 1500) { a.v += dt * 9; a.g.position.y = max(-5, a.g.position.y - a.v * dt); if (!a.done && a.g.position.y < .2) { a.done = true; puff(V(a.g.position.x, .25, -1.2), '#a8957c', { n: 9, size: .3, speed: .9, up: .7 }); } } else { const low = v?.kg?.[i] >= top; a.g.position.y += (o.y0 - (low ? .12 : 0) - a.g.position.y) * (1 - exp(-dt * 5)); a.g.rotation.z = low ? wave(T0(), 9) * .025 : wave(T0() + i * 2, .9) * .008; } });
      } }; return o;
    },
    split() { const p = payMachine(), o = { g: grp(), rods: p.rods }; let h = 1; o.g.add(p.g); p.g.scale.setScalar(.82); o.run = (t, dt) => { const g = playing('split'), full = !g || g.stage === 'pick' ? .55 + min(1, (g?.pot || 12) / 48) * .75 : .12; h += (full - h) * (1 - exp(-dt * 3)); p.pile.scale.set(1, h, 1); }; return o; },
    pasa() {
      const o = { g: stand(), list: [] }; for (let i = 0; i < 2; i++) { const c = cracker(); c.g.visible = false; scene.add(c.g); o.list.push(c); }
      o.run = (t, dt) => {
        const g = playing('pasa'), its = g && !view.over ? g.items : []; for (const c of o.list) if (!its.some(x => x.id === c.id)) { c.id = undefined; c.g.visible = false; }
        for (const x of its) {
          const q = crew.get(x.by); if (!q) continue; let c = o.list.find(c => c.id === x.id); if (!c) { c = o.list.find(c => c.id === undefined); if (!c) continue; Object.assign(c, { id: x.id, by: x.by, a: V(0, L.D + 1.6, -1.6), t: 0, smoke: 0 }); c.g.visible = true; } if (c.by !== x.by) { c.by = x.by; c.a = c.g.position.clone(); c.t = 0; }
          c.t = min(1, c.t + dt * 2.6); const u = calm ? 1 : ease(c.t); c.g.position.lerpVectors(c.a, q.g.position.clone().add(V(0, .95, .6)), u); c.g.position.y += sin(u * PI) * .55; c.turn.rotation.z = .5 + (1 - u) * PI * 2 + (x.hot ? wave(T0(), 27) * .07 : 0); if ((c.smoke -= dt) < 0) { c.smoke = x.hot ? .07 : .2; puff(c.spark.getWorldPosition(V()), x.hot ? '#ffb347' : '#d8d2c8', { size: x.hot ? .09 : .07, up: .5, speed: x.hot ? .5 : .15, life: .7 }); }
        }
      }; o.hide = () => { for (const c of o.list) { c.g.visible = false; c.id = undefined; } }; return o;
    },
  };

  /* ----- news from the game ----- */
  function update(v, t, first) {
    const was = view, id = v.machine; view = v; now = t; if (was?.winner && !v.winner) { L.key = ''; for (const o of crew.values()) o.g.visible = true; } if (`${v.round}` !== placed) { placed = `${v.round}`; for (const o of crew.values()) { if (o.how) o.drop = !calm; fresh(o); o.x = o.on = null; } }
    if (cur !== id) { cur = id; for (const [k, p] of Object.entries(props)) { p.g.visible = k === id; if (k !== id) p.hide?.(); } if (!props[id]) { const p = props[id] = make[id](); scene.add(p.g); if (drawn) { p.wait = true; pace.soon(p.g, cam, scene).then(() => { p.wait = false; p.g.visible = cur === id; }); } } for (const o of crew.values()) { o.rope.visible = false; o.up = 1; if (o.man.act?.long === 1e9) o.man.act = null; } }
    const lay = `${id}|${v.winner || ''}|${v.round}|${v.phase === 'intro'}|${v.order.length}`; if (lay !== L.key || first) { L.key = lay; seats(); }
    if (first || !was) for (const p of v.order) { const o = crew.get(p); if (o && v.out[p] && !o.how) { out(o, v.out[p].how); o.t = 9; } }
    if (was && was.phase !== v.phase && v.phase === 'result') for (const p of v.best) crew.get(p)?.man.play('cheer'); if (v.winner && !was?.winner) { const w = crew.get(v.winner); w?.man.play('cheer'); if (w?.man.act) w.man.act.long = 9; }
  }
  function event(e) {
    if (['burst', 'boom', 'press', 'out', 'fall'].includes(e.kind)) dip = 1;
    const o = crew.get(e.p), p = props[cur], all = order.map(i => crew.get(i)).filter(Boolean); if (e.kind === 'out' && o) out(o, e.how); else if (e.kind === 'spared' && o) { puff(spot(o, 1.2), '#e8e2d8', { n: 6, size: .22, up: .6 }); o.man.play('sad'); } else if (e.kind === 'press') p.slam = .75; else if (e.kind === 'safe' && o) o.man.play('cheer');
    else if (e.kind === 'burst') { puff(V(0, L.D + 1.7, -1), '#a49a90', { n: 16, size: .34, speed: 1.5, up: 1.1, life: 1.7 }); puff(V(0, L.D + 1.2, -.9), '#8a7a6c', { n: 6, size: .3, speed: 1.1, up: .8 }); }
    else if (e.kind === 'zap') all.filter(q => (cur === 'split' ? view.g?.grab?.includes(q.id) : view.out[q.id] && !q.how)).forEach((q, i) => arc(cur === 'split' ? p.rods[i % 2].clone().multiplyScalar(.82).add(p.g.position) : V(q.seat.x * .5, L.D + 1, -1.3), spot(q, 1.3, .1)));
    else if (e.kind === 'grab' || e.kind === 'share') { for (const q of e.kind === 'grab' ? [o] : inn()) if (q) toss(V(0, L.D + 1, -1.3), spot(q, .95, .1), e.kind === 'grab' ? 14 : max(3, 16 / order.length | 0)); if (e.kind === 'grab') o?.man.play('laugh'); }
    else if (e.kind === 'boom' && o) { puff(spot(o, 1, .5), '#ff9a3c', { n: 7, size: .24, speed: 1.6, up: .9, life: .7 }); puff(spot(o, 1.1, .4), '#4a4240', { n: 12, size: .32, speed: 1, up: .8, life: 1.8 }); }
  }
  function label(id, name, text, tone) { const o = crew.get(id); if (!o) return; o.note = [name, text || '', tone || '']; write(o, L.saw); }

  /* ----- every picture ----- */
  const goal = V(); function move(o, i, dt) {
    const k = 1 - exp(-dt * 7), m = o.man, r = m.root, G = o.g.position; let s = o.s; o.b.visible = !(L.saw && o.veil); goal.copy(o.seat); if (L.saw) goal.x = o.x ?? goal.x;
    const g = playing('crowd'), c = props.crowd; if (g?.stage === 'end' && g.pick?.[o.id] !== undefined && c?.all[g.pick[o.id]]) { // up on the platforms
      const f = g.pick[o.id], lost = g.fell.includes(f), late = now - g.at; if (!lost || late < 2900) { goal.copy(c.slot(f, g.crates[f] + order.filter(p => g.pick[p] === f).indexOf(o.id))); s = .47; if (lost && late > 1500) { G.copy(goal); o.on = 'fall'; } } else if (o.on === 'fall') { o.on = null; G.copy(o.seat); G.y += calm ? 0 : 3.4; o.vy = calm ? null : 0; o.g.scale.setScalar(1); if (view.out[o.id]) dye(o, 'dirt'); o.land = true; }
    }
    if (o.fresh && o.set) { o.fresh = false; G.copy(goal); o.g.scale.setScalar(s); if (!calm) { G.y += 2.4 + i * .3; o.vy = 0; } } if (o.drop) { o.drop = false; G.y += 1.6; o.vy = 0; o.land = true; }
    if (o.on !== 'fall') { if (L.saw) { G.x = goal.x; G.y += (goal.y - G.y) * k; G.z += (goal.z - G.z) * k; } else { const y = G.y; G.lerp(goal, k); if (o.vy != null) { o.vy += 14 * dt; G.y = y - o.vy * dt; if (G.y <= goal.y) { G.y = goal.y; o.vy = null; } } } o.g.scale.setScalar(o.g.scale.x + (s - o.g.scale.x) * k); } if (o.land && abs(G.y - goal.y) < .08) { o.land = false; puff(G.clone().add(V(0, .06, .3)), '#a8957c', { n: 5, size: .16, speed: .6, up: .2 }); }
    o.b.rotation.y += ((L.saw ? .55 : o.turn || 0) - o.b.rotation.y) * k;
    if (o.how) { // what the machine did
      const e = o.t += dt, now1 = !o.hit; o.hit = true; const cry = () => { if (!o.sad) { o.sad = true; if (e < 5) m.play('sad'); } };
      if (o.how === 'roof') {
        if (now1 && e < 1) puff(spot(o, .9), '#c9beb0', { n: 9, size: .28, speed: .9, up: .5 }); if (e > .25) dye(o, 'soot');
        if (e < 1.7 && !calm) { r.position.y = 11 * e * (1 - .1 * e); r.rotation.set(e * 5, 0, e * 2.4); r.visible = r.position.y < 8; } else if (e < 2.5 && !calm) { r.visible = true; r.rotation.set(0, 0, 0); r.position.y = 5.5 * (1 - ((e - 1.7) / .8) ** 2); } else { r.visible = true; if (r.position.y) { r.position.y = 0; puff(spot(o, .85), '#a8957c', { n: 6, size: .2, speed: .6 }); } cry(); }
      } else if (o.how === 'soot') { if (now1) { dye(o, 'soot'); if (e < 1) { puff(spot(o, 1.25), '#4a4240', { n: 9, size: .24, up: .8 }); if (!calm) o.jolt = .6; } } if (e > 1) cry(); }
      else if (o.how === 'dust') { if (now1) { dye(o, 'dust'); if (e < 1) puff(spot(o, 1, .3), '#e2b778', { n: 16, size: .2 * (o.s + .3), speed: 1.4, up: 1.1, life: 1.1 }); } if (e > 1) cry(); }
      else if (o.how === 'flat') { if (e > .12 && !o.sad) { o.sad = true; if (e < 1) puff(G.clone().add(V(0, .2, .4)), '#a8957c', { n: 10, size: .24, speed: 1.1, up: .25 }); } o.squash += ((e > .1 ? .3 : 1) - o.squash) * (1 - exp(-dt * 30)); } else if (e > 5 || !g) { dye(o, 'dirt'); cry(); }
    } else o.sad = false;
    if (o.jolt > 0) { o.jolt -= dt; r.position.x = o.jolt > 0 ? sin(o.jolt * 70) * .022 : 0; } const q = o.squash; o.b.scale.set(1 + (1 - q) * .32, q, 1 + (1 - q) * .32);
    const hot = playing('pasa') && view.g.items[0], by = hot && hot.by !== o.id && crew.get(hot.by); m.lookAt(playing('bantay') && view.g.mood !== 'sleep' ? V(0, L.D + 2, -1) : by ? spot(by, 1, .5) : V(at.x + wave(T0() * .3 + i) * 2, G.y + 1.3, 6)); m.update(dt);
    const card = o.card.g; card.visible = o.g.visible && !view.winner; if (L.saw) { const l = lanes(i), z = clamp(l.h / .6, 1, 1.4); card.position.set(l.left + .02 + .67 * z, o.seat.y - .03 - .11 * z, o.seat.z + .26); card.scale.setScalar(z); card.rotation.set(0, 0, 0); } else { const z = o.g.scale.x, yaw = o.b.rotation.y * .5; card.rotation.set(-.05, yaw, 0); card.scale.setScalar(z); card.position.copy(G).add(V(sin(yaw) * .38 * z, (q < .6 ? .2 : .4) * z, (.4 + (1 - q) * .32) * z)); }
  }
  function tick(dt) {
    if (!calm) breathe(dt); if (!view) { look(); return; } now += dt * 1000; const p = props[cur]; if (p && !p.wait) p.run(now, dt); order.forEach((id, i) => { const o = crew.get(id); if (o) move(o, i, dt); });
    for (const b of bits) if (b.t < 1) { b.t += dt / b.life; b.v.multiplyScalar(exp(-dt * 1.8)); b.s.position.addScaledVector(b.v, dt); const u = min(1, b.t); b.s.scale.setScalar(b.size * (1 + u * b.grow)); b.s.material.opacity = b.solid * (1 - u) * min(1, u * 9); if (b.t >= 1) b.s.visible = false; }
    for (const f of [...fly]) { f.t += dt * 1.9; f.o.visible = f.t > 0; const u = clamp(f.t, 0, 1); f.o.position.lerpVectors(f.a, f.b, u); f.o.position.y += sin(u * PI) * f.h; f.o.rotation.set(u * 9, u * 5, 0); if (f.t >= 1) { f.o.visible = false; fly.splice(fly.indexOf(f), 1); } }
    for (const a of arcs) if (a.t > 0 && (a.t -= dt) <= 0) a.l.visible = false;
    const k = 1 - exp(-dt * 5); for (const x of ['x', 'y', 'd', 'off']) at[x] += (aim[x] - at[x]) * k; gloom(dt); look(); if (drawn) finish.render(scene, cam);
  }
  const light = () => { if (pace.level > 0 && sun.shadow.mapSize.x > 1024) { sun.shadow.mapSize.set(1024, 1024); sun.shadow.map?.dispose(); sun.shadow.map = null; } }, pace = createPace(gl, finish, () => { light(); resize(); }); light(); pace.with(soft, shine, dust, day, ...rays);
  let live = true, last = 0; function loop(n) { if (!live) return; if (!host.isConnected) return stop(); requestAnimationFrame(loop); const ms = n - last; last = n; if (drawn) { slow += (min(ms, 200) - slow) * .05; pace.beat(ms); } tick(min(.05, ms / 1000)); }
  function stop() { live = false; ro.disconnect(); finish.dispose(); gl.dispose(); gl.forceContextLoss(); gl.domElement.remove(); }
  const ro = new ResizeObserver(resize); ro.observe(host); resize(); requestAnimationFrame(n => { last = n; loop(n); });
  const ready = (async () => { await pace.warm(scene, cam); if (live) drawn = true; })();
  return { ready, stop, setCrew, update, event, label, free(a, b) { if (abs(a - top) < 1 && abs(b - bottom) < 1) return; top = a; bottom = b; frame(); }, time(t, m) { now = t; mem = m || {}; }, react(id, n) { crew.get(id)?.man.play(n); }, info: () => ({ ...gl.info.render, ms: +slow.toFixed(1), level: pace.level }) };
}
