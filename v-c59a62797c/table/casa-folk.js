// The people in the hall of Casa Suwerte: they walk with their feet on the floor, stop, step up to a chair and sit down on it. A person is a Character (character.js) with legs, folded into one mesh, so a full hall stays fast.
//   new Person(scene, look, { calm, fine }) -> put(x, z, a): where they are now; seat({ x, z, a } or null, now): they sit down there or get up; tick(dt); head(): a point over the head for the name; play(name); drop()
//   chair: 0 the chair stands at the table, up to 1 it is turned round to let them sit down. The room turns the chairs with it.
import * as T from '../vendor/three.module.js';
import { V, sin, cos, PI, min, max, abs, exp, clamp, ease, once, std, mesh } from './kit.js';
import { Character } from './character.js';
import { LEG } from './clothes.js';
import { fold } from './perya-crew.js';
import { gait, foot, leg, hipAt, HIP, THIGH, SHIN } from './kuyog-move.js';
const { hypot, atan2 } = Math, TAU = PI * 2, bend = (a, b, k) => a + atan2(sin(b - a), cos(b - a)) * k, SITS = .555, TURN = 1.9, dark = c => '#' + new T.Color(c).multiplyScalar(.5).getHexString();
export class Person {
  constructor(scene, look, { calm = false, fine = 2.2 } = {}) {
    const root = this.root = new T.Group(), body = this.body = new T.Group(), torso = this.torso = new T.Group(), who = this.who = new Character({ ...look, calm }); this.calm = calm; for (const o of [who.chair, who.fan, who.held, who.cup, ...who.steam]) o.userData.skip = true; who.chair.visible = false; who.setHand(0); who.walk = 0;
    root.add(body); torso.position.y = HIP; body.add(torso); torso.add(who.root); who.root.position.y = .02 - HIP; const L = who.legs || {}, pants = L.thigh || once('casaPants' + look.jacket, () => std(dark(look.jacket || '#444444'), .9)), shin = L.shin || pants, shoe = L.foot || once('casaShoe', () => std('#2a1d18', .4));
    this.legs = [-1, 1].map(s => { const g = new T.Group(), knee = new T.Group(), toe = new T.Group(); g.position.set(s * .115, HIP, 0); knee.position.y = -THIGH; toe.position.y = -SHIN; g.add(knee); knee.add(toe); mesh(LEG.thigh(THIGH), pants, g); mesh(LEG.shin(SHIN), shin, knee); mesh(LEG.foot(), shoe, toe); body.add(g); return { g, knee, toe }; }); mesh(once('casaHips', () => new T.SphereGeometry(1, 20, 12).scale(.24, .15, .19)), L.hips || pants, torso, V(0, .01, 0));
    const joints = new Set([body, torso, who.chest, who.neck, who.head, who.jaw, ...who.eyes, ...who.lids.flat(), ...who.brows, ...who.ears, who.tail].filter(Boolean)); if (who.lower) joints.add(who.lower); for (const a of [who.arm.l, who.arm.r]) for (const o of [a.up, a.low, a.el, a.cuff, a.hand, a.thumb, ...a.fingers.flat()]) joints.add(o); for (const l of this.legs) for (const o of [l.g, l.knee, l.toe]) joints.add(o);
    this.small = fold(root, joints, fine); body.visible = false; scene.add(root, this.small.mesh); this.small.mesh.receiveShadow = true;
    Object.assign(this, { x: null, z: 0, a: 0, u: Math.random(), v: 0, run: 0, bank: 0, sit: 0, chair: 0, at: null, show: 1, fade: 1 });
  }
  put(x, z, a) { this.to = [x, z, a]; }
  // now: they sat there before anybody looked
  seat(s, now = false) { if (s === this.at || s && this.at && s.x === this.at.x && s.z === this.at.z) return; const was = this.at; this.at = s; if (now || this.x === null || this.calm) { this.go = null; this.sit = s ? 1 : 0; this.chair = 0; if (s) [this.x, this.z, this.a] = [s.x, s.z, s.a]; return; } this.go = { t: 0, up: !s, s: s || was, from: [this.x, this.z, this.a], far: s ? hypot(this.x - s.x, this.z - s.z) > 1.9 : false }; }
  #move(dt) { // sitting down: up to the chair, which turns towards them; down on it; round to the table. Getting up is the same the other way round
    const g = this.go, s = g.s; if (g.far) { this.show = max(0, this.show - dt * 4); if (this.show <= 0) { g.far = false; this.go = null; this.sit = 1; [this.x, this.z, this.a] = [s.x, s.z, s.a]; } return; } // from across the hall: there is no use in running through tables
    g.t += dt / (g.up ? 1.15 : 1.35); const q = min(1, g.t), out = s.a + TURN * (s.side || 1), front = [s.x + sin(out) * .44, s.z + cos(out) * .44], f = g.up ? 1 - q : q, A = g.up ? this.to || [front[0], front[1], out] : g.from;
    const walk = ease(clamp(f / .42, 0, 1)), down = ease(clamp((f - .4) / .22, 0, 1)), round = ease(clamp((f - .58) / .42, 0, 1)); this.chair = min(ease(clamp(f / .3, 0, 1)), 1 - round) * TURN / PI; const cx = s.x, cz = s.z, w = [A[0] + (front[0] - A[0]) * walk, A[1] + (front[1] - A[1]) * walk]; this.x = w[0] + (cx - w[0]) * down; this.z = w[1] + (cz - w[1]) * down; this.sit = down; const step = atan2(front[0] - A[0], front[1] - A[1]); this.a = f < .42 ? bend(bend(g.from[2], step, min(1, walk * 3)), out, ease(clamp((walk - .5) / .5, 0, 1))) : bend(out, s.a, round); if (g.up && f < .42) this.a = bend(out, A[2] ?? out, 1 - walk); if (q >= 1) { this.go = null; this.chair = 0; this.sit = g.up ? 0 : 1; }
  }
  tick(dt) {
    const who = this.who, x0 = this.x, z0 = this.z, a0 = this.a; if (this.go) this.#move(dt); else if (this.at) [this.x, this.z, this.a] = [this.at.x, this.at.z, this.at.a]; else if (this.to) { if (this.x !== null && hypot(this.to[0] - this.x, this.to[1] - this.z) > 2.5) this.show = 0; [this.x, this.z] = this.to; this.a = x0 === null ? this.to[2] : bend(this.a, this.to[2], 1 - exp(-dt * 14)); } if (this.x === null) return;
    if (!this.go?.far) this.show = min(1, this.show + dt * 3.5); const jump = x0 === null, way = jump ? 0 : hypot(this.x - x0, this.z - z0), v = dt > 0 && way < 1 ? min(5, way / dt) : 0; this.v += (v - this.v) * (1 - exp(-dt * 13)); const up = 1 - this.sit; this.run += (min(1, this.v / .9) * up - this.run) * (1 - exp(-dt * 11)); const turned = jump ? 0 : atan2(sin(this.a - a0), cos(this.a - a0)); this.bank += (clamp(turned / max(dt, .004) * .022, -.11, .11) * this.run - this.bank) * (1 - exp(-dt * 8));
    const G = gait(max(.7, this.v)), k = this.run, S = this.sit; this.u = (this.u + (way < 1 ? way * up : 0) / G.cycle) % 1; const h = hipAt(this.u, G, k) * up + SITS * S; this.legs.forEach((l, i) => { l.g.position.y = h; const q = foot(this.u + i / 2, G), m = leg(q.z * k, q.y * k, min(h, HIP)), sway = this.calm ? 0 : sin(who.t * .7 + i * 2) * .05; l.g.rotation.x = -m.hip * up - (1.42 + sway * .3) * S; l.knee.rotation.x = m.knee * up + (1.36 + sway) * S; l.toe.rotation.x = (m.hip - m.knee + q.tip * k) * up + .05 * S; });
    const s = cos((this.u - G.down / 2 + .25) * TAU) * k; this.torso.position.y = h; this.torso.rotation.set(.045 * k, s * .09, -this.bank + s * .022); who.walk = S > .75 ? undefined : s * .62; if (who.lower) { who.lower.visible = true; who.lower.scale.set(1, 1 - .62 * S, 1 + .25 * S); } this.root.position.set(this.x, 0, this.z); this.root.rotation.y = this.a; this.root.scale.setScalar(max(.001, this.show)); if (this.arm) { this.arm += dt / 1.15; const e = this.arm, near = ease(clamp(e / .3, 0, 1)) * (1 - ease(clamp((e - .75) / .25, 0, 1))), k = ease(clamp((e - .3) / .27, 0, 1)) * (1 - ease(clamp((e - .57) / .4, 0, 1))) * 1.05, y = 1 + .48 * cos(k) - (SITS + .02 - HIP), z = .91 - .48 * sin(k); who.pose = e < 1 ? { lx: .2, ly: .92, lz: .4, rx: -.2 - .24 * near, ry: .92 + (y - .92) * near, rz: .4 + (z - .4) * near, curl: .3 + .5 * near, lean: .12 * near } : null; if (e >= 1) this.arm = 0; } else if (this.go && who.pose) who.pose = null; who.update(dt); this.small.mesh.visible = this.show > .02 && !this.hidden;
  }
  head(p) { return p.set(this.x, 1.62, this.z); }
  look(p) { this.who.focus = p; }
  /* a hand on the lever of a slot machine: up to the knob, down with it, and back */
  pull() { if (!this.calm && this.at && !this.go) this.arm = 1e-4; }
  play(name) { const c = this.who; if (!c.act) c.play(name); }
  drop() { this.small.drop(); this.root.removeFromParent(); this.who.root.traverse(o => { if (o.isInstancedMesh) o.dispose(); }); }
}
