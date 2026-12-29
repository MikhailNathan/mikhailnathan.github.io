// The bar: a room, a round table, a lamp, and seats around it. Knows nothing about game rules.
import { createFinish } from './finish.js';
import * as T from '../vendor/three.module.js';
import { canvas, texture, wood, felt, wall, cardFace, suitFace, rnd } from './art.js';
import { Character, makeCard } from './character.js';
import { glow as reflections } from './kit.js';
import { timber } from './shapes.js';
import { sfx } from '../sound.js';
import { createPace } from './pace.js';
import { GRADE, beam as ray, breathe, mirror, motes, mottle, relief, softShadow } from './look.js';

const V = (x, y, z) => new T.Vector3(x, y, z), { sin, cos, PI, min, max, exp } = Math;
const TOP = .76, RADIUS = 1.12, SEAT = 1.5;
const std = (color, roughness = .8, more = {}) => new T.MeshStandardMaterial({ color, roughness, ...more });
const put = (geo, mat, parent, x = 0, y = 0, z = 0, cast = true) => { const m = new T.Mesh(geo, mat); m.position.set(x, y, z); m.castShadow = cast; m.receiveShadow = true; parent.add(m); return m; };

export function createTable(host, { calm = matchMedia('(prefers-reduced-motion: reduce)').matches } = {}) {
  const gl = new T.WebGLRenderer({ antialias: false, powerPreference: 'high-performance' });
  gl.shadowMap.enabled = true; gl.shadowMap.type = T.PCFShadowMap; gl.toneMapping = T.ACESFilmicToneMapping; gl.toneMappingExposure = 1.15; const finish = createFinish(gl, { exposure: 1.18, radius: .2, bloom: .2, vignette: .34 });
  host.append(gl.domElement); const tags = document.createElement('div'); tags.className = 'tags'; host.append(tags);
  const scene = new T.Scene(), cam = new T.PerspectiveCamera(50, 1, .1, 30); scene.background = new T.Color('#120d10'); scene.fog = new T.Fog('#160f12', 3.6, 10.5);

  /* ----- reflections: a few glowing boxes baked into a small environment ----- */
  scene.environment = reflections(gl); scene.environmentIntensity = .38;

  /* ----- room ----- */
  const room = new T.Group(); scene.add(room);
  const floor = put(new T.PlaneGeometry(12, 12), mottle(timber('#4a2f20', 7, [5, 5], .42), { scale: .22, dark: .28, rough: .2 }), room); floor.rotation.x = -PI / 2;
  const paper = std('#fff', .95, { map: texture(wall(), { repeat: [5, 1.6] }) }), panel = timber('#40281b', 3, [5, 1], .5);
  for (const [x, z, r] of [[0, -4.4, 0], [-5, 0, PI / 2], [5, 0, -PI / 2], [0, 5, PI]]) {
    const g = new T.Group(); g.position.set(x, 0, z); g.rotation.y = r; room.add(g);
    put(new T.PlaneGeometry(12, 3.6), paper, g, 0, 1.8, 0, false); put(new T.BoxGeometry(12, 1.05, .06), panel, g, 0, .52, .02, false); put(new T.BoxGeometry(12, .06, .11), panel, g, 0, 1.07, .03, false);
  }
  put(new T.PlaneGeometry(12, 12), std('#1c1416', 1), room, 0, 3.4, 0, false).rotation.x = PI / 2;
  // the bar at the back: counter, lit shelves, bottles
  const bar = new T.Group(); bar.position.set(0, 0, -4.3); room.add(bar);
  put(new T.BoxGeometry(5.4, 1.08, .5), panel, bar, 0, .54, .95); put(new T.BoxGeometry(5.6, .07, .66), timber('#6a3e24', 1, [4, 1], .3), bar, 0, 1.1, .95);
  put(new T.PlaneGeometry(4.9, 1.5), new T.MeshBasicMaterial({ map: texture(canvas(256, 128, (g, w, h) => { const a = g.createRadialGradient(w / 2, h, 10, w / 2, h * .8, w * .6); a.addColorStop(0, '#d98436'); a.addColorStop(.6, '#7c3c1c'); a.addColorStop(1, '#2c1512'); g.fillStyle = a; g.fillRect(0, 0, w, h); })) }), bar, 0, 2.02, .04, false);
  for (const y of [1.36, 1.98, 2.62]) put(new T.BoxGeometry(5.1, .05, .3), panel, bar, 0, y, .18, false);
  for (const x of [-2.55, -.85, .85, 2.55]) put(new T.BoxGeometry(.08, 1.6, .32), panel, bar, x, 2, .18, false);
  const shapes = [[[0, 0], [.05, 0], [.052, .2], [.045, .25], [.017, .29], [.015, .37], [.019, .38], [0, .38]], [[0, 0], [.066, 0], [.068, .14], [.05, .19], [.02, .22], [.019, .29], [.025, .3], [0, .3]], [[0, 0], [.04, 0], [.043, .26], [.015, .33], [.014, .42], [0, .42]]];
  const glassy = ['#3f7a4a', '#a4581c', '#7c2420', '#c7a55a', '#35597c', '#87b0a2', '#5a3a78'];
  for (const s of shapes) { const m = new T.InstancedMesh(new T.LatheGeometry(s.map(p => new T.Vector2(...p)), 14), std('#fff', .12, { transparent: true, opacity: .9 }), 30), M = new T.Matrix4(); for (let i = 0; i < 30; i++) { M.makeTranslation((i / 29 - .5) * 4.8 + rnd(-.05, .05), i % 2 ? 1.39 : 2.01, .1 + rnd(.16)); m.setMatrixAt(i, M); m.setColorAt(i, new T.Color(glassy[rnd(7) | 0]).multiplyScalar(1.25)); } bar.add(m); }
  // windows with the night town outside, clouds passing, and wall lamps that light the corners
  const view = new T.TextureLoader(), pic = (n, w, h, x, y) => { const t = view.load(`/v-a7ede481c6/backdrops/${n}.webp`); t.colorSpace = T.SRGBColorSpace; t.repeat.set(w, h); t.offset.set(x, y); return t; }, outside = [], panes = [];
  for (const [x, z, r, from] of [[-3.95, -4.36, 0, .03], [3.95, -4.36, 0, .6], [-4.95, -2.1, PI / 2, .3], [4.95, -2.1, -PI / 2, .1]]) {
    const g = new T.Group(); g.position.set(x, 1.86, z); g.rotation.y = r; room.add(g); const town = pic('home-wide', .36, .62, from, .1), cloud = pic('home-wide-cloud-a', 3.6, 3.4, 0, -1.9);
    put(new T.PlaneGeometry(1.6, 1.36), new T.MeshBasicMaterial({ map: town, fog: false, color: new T.Color(.8, .8, .85) }), g, 0, 0, .03, false); put(new T.PlaneGeometry(1.6, 1.36), new T.MeshBasicMaterial({ map: cloud, fog: false, transparent: true, depthWrite: false, color: new T.Color(.75, .75, .8) }), g, 0, 0, .034, false); outside.push([town, from, cloud]); panes.push(...g.children.slice(-2).map(o => [o.material, o.material.color.clone()]));
    const frame = timber('#7a4a2c', 2, [2, 1], .4); for (const y of [-.72, .72]) put(new T.BoxGeometry(1.8, .1, .12), frame, g, 0, y, .05, false); for (const q of [-.85, .85]) put(new T.BoxGeometry(.1, 1.52, .12), frame, g, q, 0, .05, false); put(new T.BoxGeometry(.045, 1.36, .07), frame, g, 0, 0, .05, false); put(new T.BoxGeometry(1.6, .045, .07), frame, g, 0, .12, .05, false); put(new T.BoxGeometry(1.95, .05, .2), frame, g, 0, -.79, .1, false);
  }
  const sconces = [-1, 1].map(k => { const g = new T.Group(); g.position.set(k * 2.83, 1.95, -4.3); room.add(g); put(new T.CylinderGeometry(.02, .02, .16, 10), std('#b08a45', .3, { metalness: .9 }), g, 0, -.1, .1, false); put(new T.CylinderGeometry(.07, .12, .2, 28, 1, true), new T.MeshBasicMaterial({ color: new T.Color(2.1, 1.35, .7), side: T.DoubleSide, fog: false }), g, 0, .06, .12, false); const l = new T.PointLight('#ffb066', 5.5, 5.5, 1.5); l.position.set(k * .7, .15, .75); g.add(l); return l; });
  // frames and stools
  for (const [x, y, w, h, r, z, c] of [[-4.96, 1.8, .5, .5, PI / 2, -.4, '#8c5a3c'], [4.96, 1.9, .7, .6, -PI / 2, -.4, '#54697c']]) { const f = new T.Group(); f.position.set(x, y, z); f.rotation.y = r; room.add(f); put(new T.BoxGeometry(w, h, .05), panel, f, 0, 0, 0, false); put(new T.PlaneGeometry(w - .1, h - .1), std('#fff', .9, { map: texture(canvas(128, 128, (g, W, H) => { g.fillStyle = c; g.fillRect(0, 0, W, H); g.fillStyle = '#0004'; g.beginPath(); g.moveTo(0, H); g.lineTo(0, 80); g.lineTo(38, 50); g.lineTo(70, 84); g.lineTo(98, 58); g.lineTo(W, 90); g.lineTo(W, H); g.fill(); g.fillStyle = '#f2d9a0aa'; g.beginPath(); g.arc(92, 32, 11, 0, 7); g.fill(); })) }), f, 0, 0, .03, false); }
  for (const x of [-1.9, -.65, .65, 1.9]) { put(new T.CylinderGeometry(.18, .17, .08, 24), std('#6e2424', .45), bar, x, .8, 1.62); put(new T.CylinderGeometry(.025, .03, .76, 10), std('#8a6a35', .35, { metalness: .8 }), bar, x, .4, 1.62); }

  /* ----- table ----- */
  const table = new T.Group(); scene.add(table); const oak = timber('#5a3420', 1, [5, 1], .34);
  put(new T.LatheGeometry([[0, -.05], [1.02, -.05], [RADIUS, -.03], [RADIUS + .025, 0], [RADIUS + .01, .026], [RADIUS - .03, .034], [RADIUS - .08, .022], [RADIUS - .095, .003]].map(p => new T.Vector2(...p)), 96), oak, table, 0, TOP, 0);
  const wool = felt('#24463c'), feltMap = texture(wool, { repeat: [2, 2] }); feltMap.wrapS = feltMap.wrapT = T.MirroredRepeatWrapping; const cloth = mottle(std('#fff', 1, { map: feltMap, normalMap: relief(wool, { bump: 3, repeat: [6, 6] }).normalMap }), { scale: .55, dark: .2, rough: 0 }); cloth.normalScale.setScalar(.7); put(new T.CircleGeometry(RADIUS - .09, 72), cloth, table, 0, TOP + .004, 0, false).rotation.x = -PI / 2;
  const ringMat = std('#c9a65c', .8), line = put(new T.RingGeometry(.455, .472, 80), ringMat, table, 0, TOP + .0052, 0, false); line.rotation.x = -PI / 2; line.castShadow = false;
  put(new T.CylinderGeometry(.13, .19, TOP, 20), oak, table, 0, TOP / 2 - .03, 0); put(new T.CylinderGeometry(.5, .56, .07, 32), oak, table, 0, .035, 0);
  const props = new T.Group(); props.position.y = TOP + .005; table.add(props); // things that jump when somebody hits the table
  const glass = new T.MeshPhysicalMaterial({ color: '#fff', roughness: .04, transparent: true, opacity: .28, side: T.DoubleSide, depthWrite: false }), drink = std('#a8551a', .1, { transparent: true, opacity: .85 });
  const tumbler = (x, z) => { const g = new T.Group(); g.userData.snack = true; g.position.set(x, 0, z); props.add(g); put(new T.CylinderGeometry(.05, .05, .004, 24), std('#7d5a3c', .9), g, 0, .002, 0); put(new T.CylinderGeometry(.04, .034, .09, 24, 1, true), glass, g, 0, .05, 0, false); put(new T.CylinderGeometry(.0365, .033, .04, 24), drink, g, 0, .027, 0); put(new T.BoxGeometry(.024, .024, .024), glass, g, .008, .046, .004, false).rotation.set(.5, .4, .2); };
  tumbler(-.62, .5); tumbler(.9, .06);
  { const b = new T.Group(); b.position.set(.68, 0, .42); b.userData.snack = true; props.add(b); put(new T.LatheGeometry([[0, .004], [.05, .004], [.085, .04], [.09, .042], [.055, 0], [0, 0]].map(p => new T.Vector2(...p)), 28), std('#8a8f8c', .3, { metalness: .3, side: T.DoubleSide }), b); const n = new T.InstancedMesh(new T.SphereGeometry(.011, 8, 6), std('#c08a4a', .7), 40), M = new T.Matrix4(); for (let i = 0; i < 40; i++) { const a = rnd(7), r = Math.sqrt(rnd(1)) * .06; M.makeScale(1.4, 1, 1).setPosition(cos(a) * r, .03 + (.06 - r) * .3 + rnd(.004), sin(a) * r); n.setMatrixAt(i, M); } n.castShadow = true; b.add(n); }

  /* ----- cards on the table: a draw pile, a pile in the middle, and cards in the air ----- */
  const CW = .125, CH = .185, faces = {}, SPOT = { deck: V(-.17, 0, 0), pile: V(.13, 0, 0), sign: V(-.2, 0, 0) };
  const front = f => f && (faces[f] ??= std('#8d877d', .5, { /* white would burn out right under the lamp */  map: f.startsWith('suit:') ? suitFace(f.slice(5)) : cardFace(...f.split(':')) })); // 'r:7', 'w:+4', 'suit:moon'
  const deck = new T.Group(); deck.position.copy(SPOT.deck); props.add(deck); const brick = put(new T.BoxGeometry(CW * .97, 1, CH * .97), std('#d8d2c6', .8), deck), lid = makeCard(null, CW, CH); lid.rotation.set(PI / 2, 0, .02); deck.add(lid);
  function setDeck(n) { deck.visible = n > 0; const h = max(.002, min(n, 60) * .0009); brick.scale.y = h; brick.position.y = h / 2; lid.position.y = h + .001; }
  const pile = new T.Group(); pile.position.copy(SPOT.pile); props.add(pile); const air = []; let sign = null;
  const flat = (up, z) => [up ? -PI / 2 : PI / 2, 0, z];
  // One card travels from a to b (both in the table's space); end() runs when it lands.
  function send(c, a, b, spin, end, time = .42, delay = 0) { c.position.copy(a); c.userData.end = c.rotation.clone(); air.push({ c, a: a.clone(), b: b.clone(), spin, end, time, t: -delay / time }); c.visible = delay <= 0; }
  const local = p => { props.updateWorldMatrix(true, false); return props.worldToLocal(p.clone()); };
  function throwCard(from, face, i = 0, time = .42) {
    const c = makeCard(front(face), CW, CH), n = pile.children.length; c.rotation.set(...flat(!!face, rnd(-.5, .5) + i * .25)); pile.add(c);
    if (n > 24) { pile.children[0].removeFromParent(); for (const x of pile.children) x.position.y -= .0014; for (const f of air) f.b.y -= .0014; }
    const y = .0012 + min(n, 24) * .0014; send(c, local(from).sub(SPOT.pile), V(rnd(-.02, .02) + i * .02, y, rnd(-.02, .02)), 2.4, null, time, i * .09);
  }
  function clearPile() { for (const f of air) if (f.c.parent === pile) f.dead = true; pile.clear(); }
  function setPile(face, n = 1) { clearPile(); for (let i = 0; i < min(n, 12); i++) { const c = makeCard(front(face), CW, CH); c.rotation.set(...flat(!!face, rnd(-.5, .5))); c.position.set(rnd(-.02, .02), .0012 + i * .0014, rnd(-.02, .02)); pile.add(c); } }
  // Turn the last cards of the pile over, side by side, for everyone to see.
  function reveal(list) {
    const from = pile.children.slice(-list.length); list.forEach((face, i) => { const old = from[i], c = makeCard(front(face), CW * 1.25, CH * 1.25), a = old ? old.position.clone() : V(0, .02, 0); old?.removeFromParent(); c.rotation.set(...flat(true, 0)); pile.add(c); send(c, a, V((i - (list.length - 1) / 2) * CW * 1.4 - SPOT.pile.x, .035, .3), 0, null, .5, .25 + i * .22); air.at(-1).flip = true; });
  }
  function setSign(face) { sign?.removeFromParent(); sign = null; if (!face) return; sign = makeCard(front(face), CW * 1.3, CH * 1.3); sign.position.copy(SPOT.sign).setY(.003); sign.rotation.set(...flat(true, .06)); props.add(sign); }
  // Small arrows on the ring show which way the turn goes round.
  const arrows = new T.Group(); arrows.position.y = TOP + .006; table.add(arrows); let spin = 0; for (let i = 0; i < 3; i++) { const g = new T.Group(); g.rotation.y = i * PI * 2 / 3; arrows.add(g); const a = put(new T.CircleGeometry(.045, 3), ringMat, g, .463, 0, 0, false); a.rotation.set(-PI / 2, 0, PI / 2); }
  arrows.visible = false;
  function setRing(hex, dir = 0) { ringMat.color.set(hex || '#c9a65c'); ringMat.emissive.set(hex || '#000'); ringMat.emissiveIntensity = hex ? .22 : 0; line.scale.setScalar(hex ? 1.01 : 1); arrows.visible = !!dir; spin = dir; arrows.scale.set(1, 1, 1); for (const g of arrows.children) g.children[0].rotation.z = dir > 0 ? -PI / 2 : PI / 2; }

  /* ----- the cups in front of every seat ----- */
  const cupGlass = new T.InstancedMesh(new T.CylinderGeometry(.023, .017, .055, 14, 1, true), new T.MeshStandardMaterial({ color: '#fff', roughness: .05, transparent: true, opacity: .34, side: T.DoubleSide, depthWrite: false }), 48), cupJuice = new T.InstancedMesh(new T.CylinderGeometry(.021, .017, .036, 14), std('#c8401f', .15), 48); for (const m of [cupGlass, cupJuice]) { m.count = 0; m.frustumCulled = false; props.add(m); }
  function setCups(list) { // [{ seat, drunk: [cup numbers] }], seat -1 is mine
    const M = new T.Matrix4(), Q = new T.Quaternion(), one = V(1, 1, 1), none = V(0, 0, 0); let k = 0;
    for (const { seat, drunk, n = 6 } of list) for (let i = 0; i < n; i++, k++) { const a = seat < 0 ? 0 : seats[seat].a, x = (seat < 0 ? .4 : .06) + (i % 3) * .062, z = (seat < 0 ? .78 : .74) - (i > 2 ? .062 : 0), p = V(x * -cos(a) * (seat < 0 ? -1 : 1) + z * sin(a), 0, x * sin(a) * (seat < 0 ? -1 : 1) + z * cos(a)), used = drunk.includes(i); Q.setFromAxisAngle(V(1, 0, 0), used ? PI : 0); cupGlass.setMatrixAt(k, M.compose(p.setY(.0285), Q, one)); cupJuice.setMatrixAt(k, M.compose(p.setY(.02), Q, used ? none : one)); }
    cupGlass.count = cupJuice.count = k; cupGlass.instanceMatrix.needsUpdate = cupJuice.instanceMatrix.needsUpdate = true;
  }

  /* ----- light: one lamp over the table does nearly all the work ----- */
  const lamp = new T.Group(); lamp.position.set(0, 3.4, 0); scene.add(lamp); const swing = new T.Group(); lamp.add(swing);
  put(new T.CylinderGeometry(.007, .007, 1.02, 6), std('#111', .6), swing, 0, -.5, 0, false); const shade = put(new T.LatheGeometry([[.035, .13], [.06, .125], [.1, .08], [.27, -.05], [.285, -.075]].map(p => new T.Vector2(...p)), 40), std('#2f4b3e', .35, { side: T.DoubleSide, metalness: .25 }), swing, 0, -1.08, 0, false);
  shade.receiveShadow = false; put(new T.SphereGeometry(.055, 20, 14), new T.MeshBasicMaterial({ color: new T.Color('#ffd9a0').multiplyScalar(2.2) }), swing, 0, -1.12, 0, false);
  const spot = new T.SpotLight('#ffd3a0', 19, 7, 1.02, .75, 1.7); spot.position.set(0, -1.02, 0); swing.add(spot); spot.target.position.set(0, -3, 0); swing.add(spot.target); spot.castShadow = true; spot.shadow.mapSize.set(1024, 1024); spot.shadow.camera.near = .3; spot.shadow.camera.far = 4.5; spot.shadow.bias = -.0012; spot.shadow.normalBias = .02; const soft = softShadow(spot, 5);
  const beam = ray({ a: .25, b: 1.28, h: 1.55, color: '#ffcf95', k: .05 }); beam.position.y = -1.9; swing.add(beam);
  // dust that shows only where the lamp shines, smoke that hangs in its beam, and a polished floor
  const dust = motes({ box: [0, 1.55, 0, 2.6, 1.7, 2.6], n: 110, size: .007, color: '#ffd9a8', k: 1.5, drift: .06, calm, cone: [0, 2.35, 0, 1.02] }); scene.add(dust); const shine = mirror(finish, floor, { strength: .55, blur: .8, bend: .03, hide: () => [beam, dust] });
  const hemi = new T.HemisphereLight('#c2acaa', '#6b4a3a', 1.35); scene.add(hemi);
  const fill = new T.PointLight('#ffdcb8', 2.9, 5, 1.6); fill.position.set(0, 1.75, 1.5); scene.add(fill); // so faces are readable from my seat
  const rim = new T.DirectionalLight('#7f9ccc', .9); rim.position.set(2.5, 3, -4); scene.add(rim); const glow = new T.PointLight('#ff9a4c', 7, 5, 1.8); glow.position.set(0, 2.1, -3.3); scene.add(glow);
  // How the room feels. A game may ask for a darker one (mood), and for moments when everyone holds their breath (tense, 0 to 1): the room sinks away, the lamp closes in and the camera leans forward. All of it slowly, nothing blinks.
  const CALM = { hemi: 1.35, fill: 2.9, rim: .9, glow: 7, wall: 5.5, spot: 19, wide: 1.02, vignette: .34, lamp: '#ffd3a0', fog: '#160f12', env: .38, air: .05, punch: .22, sat: 1.08, grade: GRADE.bar }; let feel = { ...CALM }, want = CALM, stress = 0, wantStress = 0, dip = 0;
  function moody(dt) {
    const k = 1 - exp(-dt * 2.5), q = 1 - exp(-dt * (wantStress > stress ? 2.2 : 3.5)); stress += (wantStress - stress) * q; dip *= exp(-dt * 5); for (const n in want) if (typeof want[n] === 'number') feel[n] += (want[n] - feel[n]) * k; const low = 1 - .72 * stress;
    hemi.intensity = feel.hemi * low; fill.intensity = feel.fill * (1 - .4 * stress); rim.intensity = feel.rim * (1 - .3 * stress); glow.intensity = feel.glow * low; spot.intensity = feel.spot * (1 + .3 * stress); spot.angle = feel.wide * (1 - .24 * stress); scene.environmentIntensity = feel.env * low; finish.set({ vignette: feel.vignette + .3 * stress, punch: feel.punch, sat: feel.sat }); beam.strength(feel.air * (1 + .6 * stress));
  }


  /* ----- seats: I am at the front (+z), the others spread around the far side in turn order ----- */
  let seats = [], turn = -1, portrait = false, W = 1, H = 1, bump = 0;
  function arrange() {
    const n = seats.length, span = (portrait ? 150 : 176) * PI / 180, step = n > 1 ? min(portrait ? .82 : .95, span / (n - 1)) : 0;
    seats.forEach((s, i) => { const a = PI + ((n - 1) / 2 - i) * step; s.a = a; s.c.root.position.set(sin(a) * SEAT, 0, cos(a) * SEAT); s.c.root.rotation.y = a + PI; s.c.root.updateMatrixWorld(true); });
  }
  function setPlayers(list) {
    for (const s of seats) { s.c.root.removeFromParent(); s.tag.remove(); }
    seats = list.map(p => { const c = new Character({ ...p.look, calm }), tag = document.createElement('div'); tag.className = 'tag'; tag.style.setProperty('--c', p.color); tag.textContent = p.name; tags.append(tag); scene.add(c.root); c.events = { slam: () => { bump = 1; sfx('thud'); } }; return { c, tag, a: 0 }; });
    if (seats.length > 4) for (const s of seats) s.c.root.traverse(o => { if (o.userData.fur) o.count = 7; }); // a full table: shorter fur, less to draw
    thin(); for (const s of seats) pace.soon(s.c.root, cam, scene); turn = -1; resize();
  }
  const eye = V(0, 1.3, 1.9);
  // Each name goes above its owner's hat, or on the table's edge in front of them: wherever it covers no face, no other name and not the top bar.
  const at2 = p => { p.project(cam); return [(p.x + 1) / 2 * W, (1 - p.y) / 2 * H]; }, over = (a, b) => max(0, min(a[2], b[2]) - max(a[0], b[0])) * max(0, min(a[3], b[3]) - max(a[1], b[1]));
  let covered = null; // where flat cards lie over the table: names stay clear of it
  function placeTags() {
    const heads = seats.map(s => { const p = s.c.head.getWorldPosition(V(0, 0, 0)), [x, y] = at2(p.clone()), [, y2] = at2(p.clone().add(V(0, .3, 0))), q = Math.abs(y - y2) * .72; return [x - q, y - q * 1.05, x + q, y + q * .8]; }), done = [];
    seats.forEach((s, i) => {
      const w = (s.w ??= s.tag.offsetWidth), h = (s.h ??= s.tag.offsetHeight), a = s.a, head = s.c.head.getWorldPosition(V(0, 0, 0)); head.y += .4; const spots = [at2(head), at2(V(sin(a) * 1.13, TOP + .02, cos(a) * 1.13)), at2(V(sin(a) * .98, TOP + .02, cos(a) * .98))].map(([x, y], k) => { x = max(w / 2 + 4, min(W - w / 2 - 4, x)); if (k) y += h / 2; y = max(68 + h, min(y, H - inset - 8)); return [x - w / 2, y - h, x + w / 2, y]; });
      const cost = spots.map((b, k) => heads.reduce((t, o) => t + over(b, o) * 3, 0) + done.reduce((t, o) => t + over(b, o) * 4, 0) + (covered ? over(b, covered) * 8 : 0) + max(0, 68 - b[1]) * w * 4 + k * 40 - (k === s.spot ? w * h * .3 : 0)); let k = cost.indexOf(min(...cost)); s.spot = k; const b = spots[k]; for (const o of done) if (over(b, o)) { const d = o[3] - b[1] + 2; b[1] += d; b[3] += d; } done.push(b);
      s.tag.style.transform = `translate(${b[0].toFixed(1)}px, ${b[1].toFixed(1)}px)`;
    });
  }
  function setTurn(i) { turn = i; seats.forEach((s, k) => { s.tag.classList.toggle('turn', k === i); const p = i < 0 || k === i ? (k === i ? V(.1, .8, 0) : eye) : seats[i].c.root.localToWorld(V(0, 1.24, 0)); s.c.lookAt(p.clone()); }); }

  let inset = 0;
  function resize() {
    W = host.clientWidth || 1; H = host.clientHeight || 1; portrait = W / H < .8; gl.setPixelRatio(pace.ratio); gl.setSize(W, H); finish.size(W, H, gl.getPixelRatio()); const seen = max(120, H - inset); cam.aspect = W / H;
    // keep the far side of the table the same width on any screen, and sit a little higher on a phone
    const crowd = max(0, min(1, (seats.length - 3) / 4)), half = Math.tan((portrait ? 25 + 6 * crowd : 34) * PI / 180); cam.fov = min(portrait ? 82 : 56, 2 * Math.atan(half / (W / seen)) * 180 / PI); if (!portrait) cam.fov = max(cam.fov, 40);
    dust.height(H * gl.getPixelRatio()); base.set(0, (portrait ? 2.2 : 1.62) + .12 * crowd, (portrait ? 2.1 : 2.05) + (portrait ? .75 : .5) * crowd); aim.set(0, portrait ? .74 : .93, portrait ? -.4 : -.55); if (shot) shot({ base, aim, portrait, crowd, count: seats.length, cam, W, seen }); cam.fov = 2 * Math.atan(Math.tan(cam.fov * PI / 360) * H / seen) * 180 / PI; if (inset) cam.setViewOffset(W, H, 0, inset / 2, W, H); else cam.clearViewOffset(); cam.updateProjectionMatrix(); arrange(); setTurn(turn);
  }
  const base = V(0, 1.6, 2), aim = V(0, .9, 0), at = V(0, 0, 0); let shot = null, every = null, t = 0, slow = 0, drawn = false;
  function tick(dt) {
    t += dt; moody(dt); every?.(dt); for (const s of seats) s.c.update(dt);
    // the lamp leans towards whoever has the turn
    const who = seats[turn]?.c.root.position, lean = .13, tx = who ? -who.z / SEAT * -lean : lean * .5, tz = who ? who.x / SEAT * lean : 0, k = 1 - exp(-dt * 2.2);
    swing.rotation.x += (-tx + (calm ? 0 : sin(t * .9) * .008) - swing.rotation.x) * k; swing.rotation.z += (tz + (calm ? 0 : sin(t * .7) * .008) - swing.rotation.z) * k;
    if (bump) { bump = max(0, bump - dt * 2.4); const e = 1 - bump; props.position.y = TOP + .005 + (calm ? 0 : Math.abs(sin(e * PI * 2.5)) * .035 * bump); swing.rotation.z += calm ? 0 : sin(e * 40) * .003 * bump; }
    for (const f of [...air]) {
      f.t = min(1, f.t + dt / f.time); if (f.dead) { air.splice(air.indexOf(f), 1); continue; } if (f.t < 0) continue;
      const e = 1 - (1 - f.t) ** 3, r = f.c.userData.end; f.c.visible = true; f.c.position.lerpVectors(f.a, f.b, e); f.c.position.y += sin(e * PI) * (f.flip ? .16 : .07); f.c.rotation.set(r.x + (f.flip ? (1 - e) * PI : (1 - e) * .5), 0, r.z + (1 - e) * f.spin);
      if (f.t === 1) { air.splice(air.indexOf(f), 1); sfx('card'); f.end?.(); }
    }
    sconces.forEach((l, i) => { l.intensity = feel.wall * (1 - .72 * stress) * (calm ? 1 : 1 + .05 * sin(t * .7 + i * 2)); }); if (arrows.visible && !calm) arrows.rotation.y -= dt * .35 * spin;
    if (!calm) { for (const [town, from, cloud] of outside) { town.offset.x = from + .012 * sin(t * .05); cloud.offset.x = 1.2 - ((t * .012 + from * 3) % 1) * 4.6; } breathe(dt); }
    cam.position.copy(base); if (!calm) { cam.position.x += sin(t * .35) * .012; cam.position.y += sin(t * .5) * .008; } at.copy(aim); if (!calm) { cam.position.lerp(at, .075 * stress + .05 * dip); cam.position.y -= .03 * dip; } cam.lookAt(at); cam.updateMatrixWorld(); if (drawn) finish.render(scene, cam);
    placeTags();
  }
  const thin = () => { if (pace.level > 2) scene.traverse(o => { if (o.userData.fur && o.count > 5) o.count = 5; }); }, pace = createPace(gl, finish, () => { thin(); resize(); }); pace.with(soft, shine, beam, dust);
  // The picture waits until everything in it is ready; the flat controls on top work all along.
  let asked = 0; async function warm() { const mine = ++asked; drawn = false; await pace.warm(scene, cam); if (mine === asked) { drawn = true; pace.skip(); } }
  let last = 0, live = true;
  function loop(now) { if (!live) return; if (!host.isConnected) { live = false; return; } requestAnimationFrame(loop); const ms = now - last; last = now; if (drawn) { slow = slow * .95 + min(ms, 200) * .05; pace.beat(ms); } tick(min(.05, ms / 1000)); }
  const ro = new ResizeObserver(resize); ro.observe(host); resize(); requestAnimationFrame(n => { last = n; loop(n); });
  const chairAt = i => (i < 0 ? V(.12, 1.05, 1.55) : seats[i].c.root.localToWorld(V(.2, 1, .45)));
  // Someone plays cards: faces is a list of card names, or nulls for face down. Seat -1 is me.
  function play(i, list, time) { const go = from => list.forEach((f, k) => throwCard(from, f, k, time)); if (i < 0 || !seats[i]) go(chairAt(-1)); else seats[i].c.play('play', { drop: go }); }
  function draw(i, n = 1, time = .5, gap = .1) { if (i >= 0) seats[i].c.play('play', { empty: true }); for (let k = 0; k < min(n, 8); k++) { const c = makeCard(null, CW, CH); c.rotation.set(...flat(false, 0)); props.add(c); send(c, deck.position.clone().setY(.05), local(chairAt(i)), -1.5, () => c.removeFromParent(), time, (i < 0 ? 0 : .3) + k * gap); } }
  const where = p => { const q = p.clone().project(cam); return { x: (q.x + 1) / 2 * W, y: (1 - q.y) / 2 * H }; };
  setDeck(0);
  // For games that bring their own things (a board, sets, coins). Everything lives in a group on the table top, y = 0 is the felt.
  const extra = new T.Group(); props.add(extra);
  const kit = { group: extra, send, front, makeCard, put, std, CW, CH, TOP, RADIUS, where, local, chairAt, seatAngle: i => (i < 0 ? 0 : seats[i].a), // 0 is my side, angles run round the table: x = sin(a) * r, z = cos(a) * r
    // f({ base, aim, portrait, crowd, count }) may move the camera (base) and what it looks at (aim), both Vector3. null puts the normal view back.
    setShot(f) { shot = f; resize(); }, onTick(f) { every = f; }, showProps(on) { for (const o of props.children) if (o.userData.snack) o.visible = on; },
    mood(o) { want = { ...CALM, felt: '#ffffff', town: '#ffffff', ...(o?.vignette > .5 && { air: .12, punch: .34, sat: 1, grade: GRADE.tense }), ...o }; // a dark room gets thicker air and harder light
      cloth.color.set(want.felt); for (const [m, c] of panes) m.color.copy(c).multiply(new T.Color(want.town)); spot.color.set(want.lamp); scene.fog.color.set(want.fog); finish.set({ shade: want.grade.shade, light: want.grade.light }); }, tense(k = 0) { wantStress = k; }, thump(k = 1) { bump = max(bump, k); dip = k; },
    reset() { covered = null; kit.mood(); kit.tense(0); extra.clear(); shot = every = null; kit.showProps(true); resize(); } };
  return { kit, setPlayers, setTurn, tick, setDeck, setPile, clearPile, reveal, setSign, setRing, setCups, play, draw, calm, get seats() { return seats.map(s => s.c); },
    tag: (i, html) => { const s = seats[i]; if (s.html !== html) { s.html = html; s.tag.innerHTML = html; s.w = s.h = null; } }, deckAt: () => where(V(SPOT.deck.x, TOP + .03, 0)), keepClear(r) { covered = r; }, centre: () => where(V(0, TOP + .03, 0)), setInset(px) { px = Math.round(px); if (Math.abs(px - inset) > 6) { inset = px; resize(); } },
    warm, resume() { pace.skip(); if (!live) { live = true; requestAnimationFrame(n => { last = n; loop(n); }); } resize(); }, info: () => ({ ...gl.info.render, ms: +slow.toFixed(1), level: pace.level }) };
}
