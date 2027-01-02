// A character sitting at the table. Origin: the floor under the chair. It faces +z, towards the table.
import * as T from '../vendor/three.module.js';
import { texture, canvas, weave, wood, cardBack, floral, rnd } from './art.js';
import { V, sin, cos, PI, min, max, abs, exp, sqrt, clamp, ease, std, once, memo, mesh, ball, UP } from './kit.js';
import { relief } from './look.js';
import { buildHead, buildTail } from './animals.js';
import { buildHat, buildGlasses } from './hats.js';
import { ANIMALS } from '../shared/looks.js';
import { CLOTHES, NECK, isTie } from './clothes.js';

/* ---------- body: a turned shape, and clothes cut as patches that follow its surface ---------- */
export const PROFILE = [[.02, .2], [.06, .245], [.16, .272], [.27, .268], [.38, .245], [.47, .22], [.54, .172], [.585, .112], [.62, .085]];
export function girth(y) { let i = 0; while (i < PROFILE.length - 2 && PROFILE[i + 1][0] < y) i++; const [a, b] = [PROFILE[i], PROFILE[i + 1]]; return a[1] + (b[1] - a[1]) * ease((y - a[0]) / (b[0] - a[0])); }
export const DEEP = .84, skin = (a, y, out = 0) => { const r = girth(y) + out; return V(sin(a) * r, y, cos(a) * r * DEEP); };
export function patch(y0, y1, left, right, out, nx = 10, ny = 22) {
  const pos = [], uv = [], idx = [];
  for (let j = 0; j <= ny; j++) for (let i = 0; i <= nx; i++) { const t = j / ny, y = y0 + (y1 - y0) * t, s = i / nx, p = skin(left(t) + (right(t) - left(t)) * s, y, out + .008 * sin(s * PI)); pos.push(p.x, p.y, p.z); uv.push(s, t); if (i < nx && j < ny) { const k = j * (nx + 1) + i; idx.push(k, k + 1, k + nx + 1, k + 1, k + nx + 2, k + nx + 1); } }
  const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new T.Float32BufferAttribute(uv, 2)); g.setIndex(idx); g.computeVertexNormals(); return g;
}

function card(w = .082, h = .121) { return once('card' + w, () => { const r = w * .1, s = new T.Shape(); s.moveTo(-w / 2 + r, -h / 2); s.lineTo(w / 2 - r, -h / 2); s.quadraticCurveTo(w / 2, -h / 2, w / 2, -h / 2 + r); s.lineTo(w / 2, h / 2 - r); s.quadraticCurveTo(w / 2, h / 2, w / 2 - r, h / 2); s.lineTo(-w / 2 + r, h / 2); s.quadraticCurveTo(-w / 2, h / 2, -w / 2, h / 2 - r); s.lineTo(-w / 2, -h / 2 + r); s.quadraticCurveTo(-w / 2, -h / 2, -w / 2 + r, -h / 2);
  const g = new T.ShapeGeometry(s, 4), p = g.attributes.position, u = g.attributes.uv; for (let i = 0; i < p.count; i++) u.setXY(i, p.getX(i) / w + .5, p.getY(i) / h + .5); return g; }); }
const backMat = () => once('backMat', () => std('#fff', .5, { map: cardBack() })), plainMat = () => once('plainMat', () => std('#efeae0', .5));
export function makeCard(front, w, h) { const g = new T.Group(); mesh(card(w, h), front || plainMat(), g).castShadow = false; mesh(card(w, h), backMat(), g, V(0, 0, -.0006), 1, [0, PI, 0]); return g; }

const tmp = V(), tmp2 = V(), tmp3 = V(), palm = new T.Matrix4();
function limb(m, a, b) { m.position.copy(a).add(b).multiplyScalar(.5); m.quaternion.setFromUnitVectors(UP, tmp.copy(b).sub(a).normalize()); }

const REST_R = [-.24, .795, .5], REST_L = [.25, .93, .47];

export class Character {
  constructor({ animal = 'raccoon', fur, jacket = '#5b3f2c', shirt = '#d9cfbb', hat = 'fedora', hatColor = '#3a332e', glasses = 'none', neck = 'tie', outfit = 'suit', number = 7, calm = false } = {}) {
    const furColor = fur || ANIMALS[animal].furs[0], tie = { '#8e2f2f': '#c9a24a' }[jacket] || '#8e2b2b';
    this.calm = calm; this.root = new T.Group(); this.t = rnd(20); this.act = null; this.asleep = false; this.focus = null; this.gaze = this.pose = null; this.glance = { yaw: 0, pitch: 0, until: 0 }; this.blinkAt = 2; this.events = {};
    this.s = { yaw: 0, pitch: 0, roll: 0, lean: .05, twist: 0, mouth: 0, lid: .3, brow: 0, joy: 0, bob: 0, rx: REST_R[0], ry: REST_R[1], rz: REST_R[2], lx: REST_L[0], ly: REST_L[1], lz: REST_L[2], curl: .25 };
    if (CLOTHES[outfit]) this.#wear(CLOTHES[outfit], outfit, jacket, animal, furColor); else this.#body(jacket, shirt, tie, neck, outfit === 'aloha', outfit === 'jersey' && number); if (NECK[neck] && !['aloha', 'saya'].includes(outfit)) NECK[neck]({ chest: this.chest, c: jacket }); this.tail = buildTail(animal, furColor); this.body.add(this.tail);
    this.neck = new T.Group(); this.neck.position.set(0, .58, .01); this.chest.add(this.neck); this.head = new T.Group(); this.head.position.set(0, .185, .035); this.neck.add(this.head);
    const h = Object.assign(this, buildHead(animal, furColor, this.head, hat)); buildHat(hat, hatColor, this.head, h.fit); buildGlasses(glasses, this.head, h.fit); this.#arms(h.paw); this.#chair();
    // small parts cast no shadow: nobody would notice, and phones do
    this.root.traverse(o => { if (!o.isMesh) return; if (!o.geometry.boundingSphere) o.geometry.computeBoundingSphere(); if (o.geometry.boundingSphere.radius * max(...o.scale.toArray()) < .055) o.castShadow = false; });
    this.update(0);
  }

  #wear(make, outfit, c, animal, furColor) { // see clothes.js
    const b = this.body = new T.Group(); b.position.y = .45; this.root.add(b); this.chest = new T.Group(); b.add(this.chest); const r = make({ chest: this.chest, c, animal, fur: furColor });
    this.cloth = r.sleeves.all; this.linen = r.sleeves.cuff; this.bell = r.sleeves.bell; this.legs = r.legs; if (r.lower) { this.lower = r.lower; this.lower.visible = false; b.add(this.lower); }
  }
  get walk() { return this.step; } set walk(v) { this.step = v; if (this.lower) this.lower.visible = v !== undefined; } // a skirt is only seen on somebody who stands: it would go through a chair

  #body(jacket, shirt, tie, neck, aloha, jersey) {
    const b = this.body = new T.Group(); b.position.y = .45; this.root.add(b); this.chest = new T.Group(); b.add(this.chest);
    const cloth = this.cloth = once((aloha ? 'aloha' : 'jacket') + jacket, () => { const c = aloha ? floral(jacket) : weave(jacket, '#ffffff14'); if (aloha) return std('#fff', .9, { map: texture(c, { repeat: [2, 1.4] }), side: T.DoubleSide }); return std('#fff', .92, { map: texture(c, { repeat: [5, 3] }), ...once('clothR', () => relief(weave('#777777', '#ffffffb0'), { bump: 1.1, vary: .3, smudge: .22, repeat: [5, 3] })), side: T.DoubleSide }); });
    const linen = this.linen = once('shirt' + shirt, () => std(shirt, .85, { side: T.DoubleSide })), silk = once('tie' + tie, () => std('#fff', .5, { map: texture(weave(tie, '#e8c46a'), { repeat: [2, 3] }), side: T.DoubleSide }));
    mesh(once('torso', () => { const g = new T.LatheGeometry(PROFILE.map(([y, r]) => new T.Vector2(r, y)), 36); g.scale(1, 1, DEEP); g.computeVertexNormals(); return g; }), cloth, this.chest);
    if (jersey) { // a team shirt with a number, front and back
      const tag = once('jersey' + jacket + jersey, () => std('#fff', .9, { map: texture(canvas(128, 160, (g, w, h) => { g.fillStyle = jacket; g.fillRect(0, 0, w, h); g.textAlign = 'center'; g.textBaseline = 'middle'; g.lineJoin = 'round'; g.fillStyle = '#fff6df'; g.font = '800 30px Brico, sans-serif'; g.fillText('TAYA', w / 2, 24); g.font = '800 104px Brico, sans-serif'; g.fillText(jersey, w / 2, 98); })) })); for (const a of [0, PI]) mesh(once('jerseyG' + a, () => patch(.16, .52, () => a - .62, () => a + .62, .008)), tag, this.chest);
      for (const s of [-1, 1]) { mesh(ball(20), cloth, this.chest, V(s * .185, .462, 0), [.094, .09, .094]); mesh(once('stripe' + s, () => patch(.03, .5, () => s * 1.3, () => s * 1.72, .007, 6, 12)), linen, this.chest); } mesh(once('neckband', () => new T.TorusGeometry(.118, .018, 8, 28).rotateX(PI / 2).scale(1, 1, .84)), linen, this.chest, V(0, .565, 0)); return;
    }
    const open = t => .06 + .62 * t ** .8;
    mesh(once('shirtG', () => patch(.2, .6, t => -open(t), open, .006)), linen, this.chest);
    if (aloha) { // a flower garland instead of a tie
      const petals = ['#f26d8f', '#ffd34d', '#ffffff', '#f58b3c']; const out = new T.Vector3(0, 0, 1); for (let i = 0; i < 24; i++) { const a = i / 24 * PI * 2, y = .505 - .115 * ((1 + cos(a)) / 2) ** 1.5, f = mesh(once('leiF', () => { const g = new T.SphereGeometry(.04, 15, 3).rotateX(PI / 2), p = g.attributes.position; for (let j = 0; j < p.count; j++) { const q = Math.atan2(p.getY(j), p.getX(j)), k = 1 + .26 * cos(q * 5); p.setXYZ(j, p.getX(j) * k, p.getY(j) * k, p.getZ(j) * .5); } g.computeVertexNormals(); g.userData.whole = 15; return g; }), once('lei' + i % 4, () => std(petals[i % 4], .8)), this.chest, skin(a, y, .008 + i % 2 * .006)); f.quaternion.setFromUnitVectors(out, V(sin(a), .3, cos(a)).normalize()); f.rotateZ(i * 1.7); } // each flower lies on the cloth, facing out
    } else if (neck === 'tie') {
      mesh(once('tieG', () => patch(.17, .53, t => -.13 + .06 * t + (t < .12 ? .1 * (1 - t / .12) : 0), t => .13 - .06 * t - (t < .12 ? .1 * (1 - t / .12) : 0), .018, 6)), silk, this.chest);
      mesh(ball(12), silk, this.chest, skin(0, .535, .03), [.032, .026, .02]);
    } else if (neck === 'bow') { mesh(ball(12), silk, this.chest, skin(0, .54, .035), [.016, .018, .014]); for (const s of [-1, 1]) mesh(once('bowG' + s, () => { const g = new T.ConeGeometry(.036, .062, 14); g.scale(1, 1, .5); g.rotateZ(s * PI / 2); g.translate(s * .036, 0, 0); return g; }), silk, this.chest, skin(0, .54, .032)); }
    for (const s of [-1, 1]) {
      const L = once('lapel' + s, () => patch(.2, .59, t => s * open(t) - (s < 0 ? .3 * sin(PI * min(1, t * .85 + .12)) : 0), t => s * open(t) + (s > 0 ? .3 * sin(PI * min(1, t * .85 + .12)) : 0), .017, 8)); mesh(L, cloth, this.chest);
      mesh(once('collar' + s, () => patch(.555, .635, t => s * .55 - .42, t => s * .55 + .42, .03, 8, 5)), linen, this.chest);
      mesh(ball(20), cloth, this.chest, V(s * .185, .462, 0), [.092, .088, .092]);
    }
    if (!aloha) { const brass = once('brass', () => std('#b98d3e', .3, { metalness: .8 })); for (const y of [.07, .14]) mesh(ball(10), brass, this.chest, skin(.07, y, .012), [.013, .013, .007]); }
  }

  #arms(pawColor) {
    const paw = once('paw' + pawColor, () => std(pawColor, .8)), pad = once('pad', () => std('#4a3c3a', .6)); this.arm = {};
    for (const k of ['l', 'r']) {
      const s = k === 'l' ? 1 : -1, a = this.arm[k] = { s };
      a.up = mesh(once('upper', () => new T.CapsuleGeometry(.068, .24, 6, 16)), this.cloth, this.root); a.low = mesh(this.bell ? once('lowerBell', () => new T.CylinderGeometry(.084, .064, .25, 24, 1, true)) : once('lower', () => { const g = new T.CylinderGeometry(.05, .064, .25, 18, 1); return g; }), this.cloth, this.root); a.el = mesh(ball(16), this.cloth, this.root, null, .069);
      a.cuff = mesh(this.bell ? once('cuffBell', () => new T.CylinderGeometry(.089, .083, .03, 24, 1, true)) : once('cuff', () => new T.CylinderGeometry(.045, .045, .035, 18)), this.linen || this.cloth, this.root);
      const h = a.hand = new T.Group(); this.root.add(h); mesh(ball(16), paw, h, V(0, 0, .03), [.041, .026, .05]); mesh(ball(12), pad, h, V(0, -.012, .035), [.03, .018, .035]); a.fingers = [];
      for (let i = 0; i < 4; i++) { const f = new T.Group(); f.position.set((i - 1.5) * .0195, .002, .066); f.rotation.y = (i - 1.5) * .14; h.add(f); mesh(once('finger', () => { const g = new T.CapsuleGeometry(.0105, .036, 4, 8); g.rotateX(PI / 2); g.translate(0, 0, .02); return g; }), paw, f); const tip = new T.Group(); tip.position.z = .042; f.add(tip); mesh(once('tip', () => { const g = new T.CapsuleGeometry(.0095, .02, 4, 8); g.rotateX(PI / 2); g.translate(0, 0, .012); return g; }), paw, tip); mesh(once('claw', () => { const g = new T.ConeGeometry(.0052, .017, 6); g.rotateX(PI / 2); g.translate(0, 0, .031); return g; }), once('clawM', () => std('#c9bda6', .35)), tip); a.fingers.push([f, tip]); }
      const th = new T.Group(); th.position.set(-s * .034, -.004, .028); th.rotation.y = -s * .75; h.add(th); mesh(memo.get('finger'), paw, th); a.thumb = th;
    }
    const f = this.fan = new T.Group(); this.arm.l.hand.add(f); f.position.set(-.012, .035, .075); f.rotation.set(-.38, PI, 0); this.setHand(7);
    this.held = makeCard(null, .082, .121); this.held.position.set(0, .02, .12); this.held.rotation.set(-1.2, PI, 0); this.held.visible = false; this.arm.r.hand.add(this.held);
    this.cup = new T.Group(); this.cup.position.set(0, .012, .085); this.cup.visible = false; this.arm.r.hand.add(this.cup); mesh(once('cupG', () => new T.CylinderGeometry(.021, .016, .052, 16, 1, true)), once('cupM', () => std('#fff', .05, { transparent: true, opacity: .4, side: T.DoubleSide, depthWrite: false })), this.cup).castShadow = false; this.juice = mesh(once('juiceG', () => new T.CylinderGeometry(.0195, .0165, .034, 16)), once('juiceM', () => std('#c8401f', .15)), this.cup, V(0, -.006, 0));
    this.steam = []; for (let i = 0; i < 8; i++) { const p = mesh(ball(10), new T.MeshBasicMaterial({ color: '#fff', transparent: true, opacity: 0, depthWrite: false }), this.root); p.castShadow = p.receiveShadow = false; p.visible = false; this.steam.push(p); }
  }
  setHand(n) { this.count = n; this.fan.clear(); const k = min(n, 10); for (let i = 0; i < k; i++) { const c = makeCard(), a = (i - (k - 1) / 2) * min(.17, 1 / k); c.position.set(sin(a) * .15, cos(a) * .15 - .09, i * .0016); c.rotation.z = -a; this.fan.add(c); } }

  // Corners of the mouth that go up. Made the first time somebody is happy.
  #smile() {
    const m = this.jaw.parent, g = m.children[0].geometry; if (!g.boundingBox) g.computeBoundingBox(); const { max: M, min: N } = g.boundingBox, w = M.x * .78, pts = []; for (let i = 0; i <= 12; i++) { const a = (i / 6 - 1) * 1.15, x = sin(a) * w, u = abs(x) / M.x; pts.push(V(x, N.y * .2 - cos(a) * M.y * .62 + M.y * .3, M.z * sqrt(max(0, 1 - u * u * .8)) * .93 + .004)); }
    this.smile = new T.Group(); m.add(this.smile); mesh(new T.TubeGeometry(new T.CatmullRomCurve3(pts), 20, .0055, 6), once('smile', () => std('#2a1517', .6)), this.smile).castShadow = false; for (const p of [pts[0], pts[12]]) mesh(ball(8), once('smile', () => std('#2a1517', .6)), this.smile, p, .0085).castShadow = false;
  }

  #chair() {
    const m = once('chairM', () => std('#fff', .55, { map: texture(wood('#4b2d1c'), { repeat: [1, 1] }) })), c = this.chair = new T.Group(); this.root.add(c);
    mesh(once('seat', () => new T.CylinderGeometry(.27, .25, .05, 28)), m, c, V(0, .43, -.02)); for (const s of [-1, 1]) { mesh(once('post', () => new T.CylinderGeometry(.02, .026, .72, 10)), m, c, V(s * .235, .78, -.29), 1, [-.1, 0, 0]); mesh(once('leg', () => new T.CylinderGeometry(.025, .018, .43, 8)), m, c, V(s * .19, .21, .14)); mesh(memo.get('leg'), m, c, V(s * .19, .21, -.2)); }
    for (let i = 0; i < 3; i++) mesh(once('slat', () => { const g = new T.BoxGeometry(.48, .065, .018, 12, 1, 1), p = g.attributes.position; for (let j = 0; j < p.count; j++) p.setZ(j, p.getZ(j) - .05 * cos(p.getX(j) / .24 * PI / 2)); g.computeVertexNormals(); return g; }), m, c, V(0, .8 + i * .135, -.29 - i * .013), 1, [-.1, 0, 0]);
  }

  // opts.drop(point) runs when a card leaves the paw. A new action never swallows a card that is still in the air.
  play(name, opts = {}) { this.settle(); if (this.out) return opts.drop?.(this.#paw()); this.act = { name, t: 0, done: {}, ...opts }; }
  settle() { const a = this.act; this.act = null; this.held.visible = this.cup.visible = false; if (a?.drop && !a.done.drop) a.drop(this.#paw()); }
  #paw() { this.root.updateWorldMatrix(true, false); return this.root.localToWorld(V(-.06, .88, .85)); }
  sleep(on = true) { if (this.asleep !== on) { this.asleep = on; if (on) this.settle(); } }
  // Look at a point given in the table's own space.
  lookAt(p) { this.focus = p; }
  #once(k, at, fn) { if (this.act.t >= at && !this.act.done[k]) { this.act.done[k] = true; fn(); } }

  update(dt) {
    const t = this.t += dt, s = this.s, calm = this.calm, go = { yaw: 0, pitch: .04, roll: 0, lean: .06, twist: 0, mouth: 0, lid: .27, brow: 0, joy: 0, bob: 0, rx: REST_R[0], ry: REST_R[1], rz: REST_R[2], lx: REST_L[0], ly: REST_L[1], lz: REST_L[2], curl: .25 };
    let k = 8, kh = 11;
    // where to look: whoever has the turn, with short glances at the cards and around the table
    if (t > this.glance.until && !calm) { const r = rnd(1); this.glance = r < .4 ? { until: t + rnd(1.5, 3.5) } : r < .7 ? { yaw: .28, pitch: .42, until: t + rnd(.9, 1.8) } : { yaw: rnd(-.8, .8), pitch: .05, until: t + rnd(.7, 1.6) }; }
    if (this.gaze) { go.yaw = this.gaze.yaw; go.pitch = this.gaze.pitch; } // the menus: straight at the cursor, no glances (lively.js)
    else if (this.glance.yaw !== undefined && !this.act) { go.yaw = this.glance.yaw; go.pitch = this.glance.pitch; }
    else if (this.focus) { const p = this.root.worldToLocal(tmp.copy(this.focus)); go.yaw = clamp(Math.atan2(p.x, p.z), -1.15, 1.15); go.pitch = clamp(Math.atan2(1.24 - p.y, sqrt(p.x * p.x + p.z * p.z)), -.35, .5); }
    if (!calm) { go.roll = sin(t * .43) * .05; go.twist = sin(t * .31) * .05; if (this.gaze) go.twist += this.gaze.yaw * .16; }
    if (this.pose && !this.act) Object.assign(go, this.pose);
    if (this.walk !== undefined) { const w = this.walk; go.yaw *= .5; go.pitch = -.2; go.lean = .1; [go.rx, go.ry, go.rz, go.lx, go.ly, go.lz, go.curl] = [-.31 + max(0, w) * .12, .72 + max(0, w) * .2, .12 + w * (w > 0 ? .24 : .1), .31 - max(0, -w) * .12, .72 + max(0, -w) * .2, .12 - w * (w < 0 ? .24 : .1), 1.1]; kh = 18; if (this.carry) [go.rx, go.ry, go.rz] = this.carry; } // on their feet: -1 to 1, which arm is in front
    const a = this.act;
    if (a) {
      const e = a.t += dt;
      if (a.name === 'play') { // also used to draw: the same reach, with an empty paw
        go.pitch = .34; go.yaw = e < .45 ? .25 : 0; go.brow = .3;
        if (e < .34) [go.rx, go.ry, go.rz, go.curl] = [.06, 1.03, .5, .7];
        else if (e < .86) { [go.rx, go.ry, go.rz, go.curl] = [-.06, .875, .92, .55]; go.lean = .42; go.twist = .16; this.#once('grab', .34, () => { this.held.visible = !a.empty; }); this.#once('drop', .72, () => { this.held.visible = false; this.root.updateMatrixWorld(true); a.drop?.(this.held.getWorldPosition(V())); }); }
        if (e > 1.3) this.act = null;
      } else if (a.name === 'slam') {
        go.brow = -1; go.lid = .12; go.pitch = .12;
        if (e < .34) { [go.rx, go.ry, go.rz] = [-.26, 1.36, .3]; go.lean = -.12; go.pitch = -.15; kh = 13; go.curl = 1.5; }
        else if (e < 1.15) { [go.rx, go.ry, go.rz] = [-.2, .8, .56]; go.lean = .3; go.mouth = .75; kh = 34; k = 15; go.curl = 1.5; this.#once('hit', .43, () => this.events.slam?.()); }
        if (e > 1.5) this.act = null;
      } else if (a.name === 'laugh') {
        const w = abs(sin(e * 11)); go.lean = -.14 + w * .05; go.pitch = -.24 + w * .1; go.mouth = .55 + .45 * w; go.lid = .8; go.brow = .8; go.bob = w * .02; go.roll = sin(e * 3) * .12; k = 13; [go.rx, go.ry, go.rz, go.curl] = [-.1, .86, .3, .5];
        if (e > 2.6) this.act = null;
      } else if (a.name === 'accuse') { // a pointing finger across the table
        go.brow = -1; go.lid = .1; go.mouth = e < .9 ? .8 : .1; go.lean = .34; go.twist = .2; go.pitch = .02; [go.rx, go.ry, go.rz, go.curl] = [-.1, 1.05, .9, .02]; kh = 20; k = 12; if (e > 1.5) this.act = null;
      } else if (a.name === 'hold') { // holds something up next to the face, then reaches out with it (go), or eats it, or keeps looking at it
        go.brow = .3; go.pitch = .02; go.yaw = -.42; go.lean = -.02; [go.rx, go.ry, go.rz, go.curl] = [-.37, 1.12, .42, .85]; kh = 14; if (e > a.go && !a.stay) { [go.rx, go.ry, go.rz, go.curl] = [-.08, .98, .9, .35]; go.lean = .3; go.yaw = 0; } if (e > a.go && a.eat) { [go.rx, go.ry, go.rz] = [-.03, 1.13, .36]; go.yaw = 0; go.pitch = -.1; go.mouth = e < a.go + 1.1 ? .35 + (calm ? 0 : .3 * abs(sin(e * 9))) : .05; } if (e > a.long) this.act = null;
      } else if (a.name === 'sad') { go.pitch = .5; go.brow = 1.3; go.lid = .62; go.lean = .16; go.yaw = sin(e * 4) * .16; go.bob = -.01 - abs(sin(e * 6)) * .008; [go.rx, go.ry, go.rz, go.curl] = [-.1, 1.12, .27, .9]; if (e > 2.4) this.act = null;
      } else if (a.name === 'cheer') { const w = abs(sin(e * 7)); go.pitch = -.12; go.mouth = .8; go.joy = 1; go.lid = .1; go.bob = w * .035; go.lean = -.06; [go.rx, go.ry, go.rz, go.curl] = [-.36, 1.36 + w * .08, .2, .12]; [go.lx, go.ly, go.lz] = [.38, 1.3 + w * .08, .22]; if (a.hold) { go.joy = 0; go.brow = 1; go.lid = .15; go.curl = 1.4; } if (e > (a.long || 2.2)) this.act = null; // hold: hanging on to something with both hands, and not happy about it
      } else if (a.name === 'kiss') { go.pitch = -.05; go.roll = .2; go.lid = .75; go.brow = .8; go.mouth = e < .7 ? .25 : 0; if (e < .8) [go.rx, go.ry, go.rz, go.curl] = [-.03, 1.13, .36, .3]; else { [go.rx, go.ry, go.rz, go.curl] = [-.14, 1.08, .75, .05]; go.lean = .16; } if (e > 1.8) this.act = null;
      } else if (a.name === 'stare') { go.lid = e % 1.2 < .6 ? .5 : .05; go.brow = -.5; go.lean = .36; go.pitch = 0; if (e > 2.2) this.act = null;
      } else if (a.name === 'drink') {
        go.lid = .2; go.brow = .7;
        if (e < .45) { [go.rx, go.ry, go.rz, go.curl] = [-.03, .82, .6, .6]; go.pitch = .4; }
        else if (e < 1.35) { this.#once('lift', .45, () => { this.cup.visible = this.juice.visible = true; a.lift?.(); }); [go.rx, go.ry, go.rz, go.curl] = [-.02, 1.165, .345, .75]; go.pitch = e > .8 ? -.42 : 0; go.lean = -.05; go.mouth = e > .75 ? .35 : 0; go.lid = e > .85 ? .9 : .2; if (e > 1.15) this.juice.visible = false; }
        else if (e < 1.8) { [go.rx, go.ry, go.rz, go.curl] = [-.2, .82, .55, .5]; this.#once('down', 1.7, () => { this.cup.visible = false; a.after?.(); }); }
        else if (a.hot) { go.lid = -.1; go.mouth = 1; go.brow = 1.5; go.pitch = -.16; go.yaw = calm ? 0 : sin(e * 22) * .2; go.lean = -.06; k = 22; go.curl = .1; [go.rx, go.ry, go.rz] = [-.14, 1.12, .34]; }
        if (e > (a.hot ? 3.9 : 2.3)) { this.act = null; if (a.hot) this.out = this.asleep = true; }
      } else this.act = null;
    }
    if (this.mood === 'ouch') { go.mouth = .75; go.lid = .82; go.brow = 1.1; go.pitch = -.1; } else if (this.mood === 'run' && !a) { go.mouth = .3; go.lid = .16; go.pitch = -.12; } if (this.eyesUp != null && this.mood !== 'ouch') { go.pitch = clamp(this.eyesUp, -.6, .5); go.yaw = 0; go.lid = .12; }
    if (this.arms) { Object.assign(go, this.arms); kh = 20; } // both paws busy: climbing, steering, holding on
    const hot = a?.name === 'drink' && a.hot && a.t > 1.8 && a.t < 3.9; // steam from both ears
    for (const [i, p] of this.steam.entries()) { const f = hot ? ((a.t - 1.8) * 1.3 + i / 8) % 1 : 1; p.visible = hot && a.t - 1.8 > i / 10; if (p.visible) { this.head.localToWorld(p.position.set((i % 2 ? 1 : -1) * (.24 + f * .16), .08 + f * .34, 0)); this.root.worldToLocal(p.position); p.scale.setScalar(.018 + f * .055); p.material.opacity = .55 * (1 - f); } }
    if (this.asleep && !this.act) Object.assign(go, { yaw: .12, pitch: .62, roll: .22, lean: .2 + (calm ? 0 : sin(t * 1.1) * .025), twist: 0, lid: 1, mouth: calm ? .1 : .12 + .1 * sin(t * 1.1), brow: .2, ly: .9, curl: .4 }), k = 2.5;
    for (const key in s) s[key] += (go[key] - s[key]) * (1 - exp(-dt * (/^[rl][xyz]$/.test(key) ? kh : key === 'lid' ? 24 : k)));

    const breath = calm ? 0 : sin(t * (this.asleep ? 1.1 : 1.7));
    this.chest.rotation.set(s.lean, s.twist, 0); this.chest.position.y = s.bob; this.chest.scale.set((1 + breath * .008) * (this.slim?.[0] ?? 1), (1 + breath * .006) * (this.slim?.[1] ?? 1), (1 + breath * .016) * (this.slim?.[2] ?? 1));
    this.neck.rotation.set(s.pitch * .35 - s.lean * .7, s.yaw * .3 - s.twist, 0); this.head.rotation.set(s.pitch * .65, s.yaw * .7, s.roll, 'YXZ');
    if (!calm && !this.asleep && t > this.blinkAt) { if (t > this.blinkAt + .13) this.blinkAt = t + (rnd(1) < .2 ? .25 : rnd(1.8, 5)); else s.lid = 1; }
    for (const [i, [up, low]] of this.lids.entries()) { up.rotation.set(-1.02 + s.lid * 1.4, 0, (i ? -1 : 1) * s.brow * .22); low.rotation.set(PI + .78 - s.lid * .55 - s.joy * .42, 0, 0); this.eyes[i].rotation.set(clamp(s.pitch * .3, -.2, .3), clamp((go.yaw - s.yaw) * 1.2 + s.yaw * .22, -.5, .5), 0); }
    for (const [i, b] of this.brows.entries()) { const d = i ? 1 : -1; b.rotation.z = PI / 2 + d * (-.2 + s.brow * -.42 - s.joy * .16); b.position.y = this.browY + s.brow * .012 + s.joy * .026; } if (s.joy > .3 && !this.smile) this.#smile(); if (this.smile) this.smile.visible = s.joy > .3;
    this.jaw.rotation.x = .02 + s.mouth * this.gape;
    for (const [i, e] of this.ears.entries()) { const d = i ? 1 : -1; if (this.floppy) { e.rotation.z = e.userData.z + d * clamp(this.head.rotation.z * d * .5 + s.bob * 6 + (this.act ? abs(sin(t * 9)) * .1 : 0), -.2, .5); continue; } const tw = calm ? 0 : max(0, sin(t * 1.3 + i * 2) - .93) * 5; e.rotation.z = e.userData.z + d * (- (s.brow < 0 ? s.brow * -.35 : 0) - tw * .4); }
    this.tail.rotation.set(0, 0, calm ? 0 : sin(t * .9) * .09);

    this.body.updateMatrix(); this.chest.updateMatrix();
    for (const key of ['l', 'r']) this.#reach(this.arm[key], key === 'l' ? V(s.lx, s.ly + breath * .004, s.lz) : V(s.rx, s.ry, s.rz), key, s, t);
  }
  #reach(a, H, key, s, t) {
    const Z = this.build, S = V(a.s * (Z?.side ?? .2), Z?.up ?? .462, .01).applyMatrix4(this.chest.matrix).applyMatrix4(this.body.matrix), dir = H.clone().sub(S), kl = !Z ? 1 : Z.far ? clamp(dir.length() / .56, Z.long, 1) : Z.long, L1 = .29 * kl, L2 = L1, d = clamp(dir.length(), .12, L1 + L2 - .004); dir.normalize(); H.copy(S).addScaledVector(dir, d);
    const q = (L1 * L1 - L2 * L2 + d * d) / (2 * d), pole = this.hang ? V(a.s * this.hang[0], this.hang[1], this.hang[2]) : V(a.s * .75, -.8, -.25); pole.addScaledVector(dir, -pole.dot(dir)).normalize(); const E = S.clone().addScaledVector(dir, q).addScaledVector(pole, sqrt(max(0, L1 * L1 - q * q)));
    if (Z) { a.up.scale.set(Z.thin, kl, Z.thin); a.low.scale.set(Z.thin, kl, Z.thin); a.el.scale.setScalar(.069 * Z.thin); a.cuff.scale.set(Z.thin, 1, Z.thin); a.hand.scale.setScalar(Z.hand); } // other arms, see casa-folk.js
    const wrist = tmp2.copy(E).sub(H).normalize().multiplyScalar(.012).add(H); limb(a.up, S, E); a.el.position.copy(E); limb(a.low, E, wrist); a.low.position.addScaledVector(tmp, 0); limb(a.cuff, E, wrist); a.cuff.position.copy(H);
    a.hand.position.copy(H); const yaw = Math.atan2(H.x - E.x, H.z - E.z);
    const open = this.free || s.joy > .3 && H.y > 1.05 && !(key === 'l' && this.fan.children.length); if (open) a.hand.quaternion.setFromRotationMatrix(palm.lookAt(H, E, this.hang ? tmp3.set(a.s, .12, .25) : UP)); else if (key === 'l') a.hand.rotation.set(-.25, -.35, -.25, 'YXZ'); else a.hand.rotation.set(H.y > .84 ? .1 : .06, yaw * .7, 0, 'YXZ');
    for (const [i, [f, tip]] of a.fingers.entries()) { const c = key === 'l' && !open ? 1.05 : this.act?.name === 'accuse' ? (i === (a.s < 0 ? 2 : 1) ? 0 : 1.5) : s.curl + (this.calm || this.act || this.asleep ? 0 : max(0, sin(t * 7 - i * .8) * (sin(t * .5) > .55 ? -.5 : 0))); f.rotation.x = c * .8; tip.rotation.x = c; }
  }
}
