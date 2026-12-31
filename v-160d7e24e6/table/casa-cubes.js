// The three wooden cubes of the Color Game, and the slope they are thrown down. How they fall is worked out in shared/casa-dice.js; here it is only played.
//   new Cubes(group, { calm, hit }) -> show(cg, first): what the server tells; tick(dt); hit(kind, speed) is called when wood really meets wood
import * as T from '../vendor/three.module.js';
import { V, sin, PI, min, max, abs, ease, once, std, mesh, clamp } from './kit.js';
import { canvas, texture } from './art.js';
import { rbox } from './shapes.js';
import { Weld, MAT } from './casa-kit.js';
import { surface } from './casa-real.js';
import { COLORS, SHAPES, KEYS } from '../shared/casa.js';
import { DIE as S, BOX, START, RATE, SET, plankAt, fling, clean } from '../shared/casa-dice.js';
export const AT = { z: -.375, y: .024 }; // where the slope ends and the tray begins, on the table
const UPS = [V(1, 0, 0), V(-1, 0, 0), V(0, 1, 0), V(0, -1, 0), V(0, 0, 1), V(0, 0, -1)], Y = V(0, 1, 0), Q = (x = 0, y = 0, z = 0, w = 1) => new T.Quaternion(x, y, z, w);
const face = k => once('casaDie' + k, () => { const m = std('#d6d0c4', .46, { map: texture(canvas(256, 256, (g, w) => { g.fillStyle = COLORS[k][1]; g.fillRect(0, 0, w, w); g.globalAlpha = .1; g.strokeStyle = '#3a1c0c'; for (let i = 0; i < 26; i++) { g.lineWidth = 1 + i % 3; g.beginPath(); const y = i * 10 + (i * 7 % 5); g.moveTo(0, y); g.bezierCurveTo(80, y + 6, 170, y - 7, 256, y + 3); g.stroke(); } g.globalAlpha = 1; const s = w * .86 / 100; g.translate(w * .07, w * .07); g.scale(s, s); g.fillStyle = k === 'puti' ? '#221a1c' : '#fffaf0'; g.fill(new Path2D(SHAPES[k])); })) }); m.map.anisotropy = 8; m.emissive.set('#ffffff'); m.emissiveMap = m.map; m.emissiveIntensity = .1; return m; });
/* Every way to turn a cube so that face c comes to lie where face u is: four of them. */
export const turns = (c, u) => { const first = Q().setFromUnitVectors(UPS[c], UPS[u]), all = []; for (let i = 0; i < 4; i++) all.push(Q().setFromAxisAngle(UPS[u], i * PI / 2).multiply(first)); return all; };
export class Cubes {
  constructor(parent, { calm = false, hit = () => {} } = {}) {
    this.calm = calm; this.hit = hit; const g = this.g = new T.Group(); g.position.set(0, AT.y, AT.z); parent.add(g); const w = new Weld(), W = surface('walnut', { size: .8, color: '#e8bd92', rough: .44 }), D = surface('walnut', { size: .8, color: '#7d4a30', rough: .4 }), B = MAT.brass(), a = Math.atan2(BOX.high, BOX.back), long = Math.hypot(BOX.high, BOX.back), wide = BOX.w * 2, thick = .018;
    w.box(W, wide + .02, .02, BOX.d + .02, 0, -.01, BOX.d / 2, { edge: 0, c: '#f2e0cb', r: [0, 0, 0] }); // the tray
    { const l = long - BOX.plank, m = l / 2; w.box(W, wide + .02, .02, l, 0, Math.sin(a) * m - Math.cos(a) * .01, -Math.cos(a) * m - Math.sin(a) * .01, { edge: 0, c: '#dcc4aa', r: [a, 0, 0] }); w.box(D, wide + .02, .012, BOX.plank + .02, 0, Math.sin(a) * (long - BOX.plank / 2) - .03 * Math.cos(a), -Math.cos(a) * (long - BOX.plank / 2) - .03 * Math.sin(a), { edge: 0, r: [a, 0, 0] }); } // the slope, and the board under the plank
    const side = new T.Shape([[-BOX.back - .03, -.02], [-BOX.back - .03, BOX.high + .13], [-BOX.back + .05, BOX.high + .13], [.03, .15], [BOX.d + thick, .13], [BOX.d + thick, -.02]].map(p => new T.Vector2(...p))), e = new T.ExtrudeGeometry(side, { depth: thick, bevelEnabled: true, bevelSize: .004, bevelThickness: .004, bevelSegments: 2 }); e.rotateY(-PI / 2); for (const s of [-1, 1]) w.add(D, e, s * (BOX.w + thick / 2 + .003) + thick / 2, 0, 0);
    w.box(D, wide + .05, BOX.wall + .02, thick, 0, BOX.wall / 2 - .01, BOX.d + thick / 2, { edge: .005 }).box(D, wide + .05, BOX.high + .15, thick, 0, (BOX.high + .11) / 2, -BOX.back - thick / 2 - .004, { edge: .005 }).box(B, wide + .056, .008, thick + .006, 0, BOX.wall + .002, BOX.d + thick / 2, { edge: .003 }); for (const s of [-1, 1]) for (const [y, z] of [[.03, BOX.d - .03], [.03, -.06], [BOX.high + .08, -BOX.back + .01]]) w.add(B, new T.SphereGeometry(.008, 12, 8), s * (BOX.w + thick + .01), y, z);
    w.into(g);
    const p = this.plank = new T.Group(); p.position.set(0, BOX.high, -BOX.back); g.add(p); { const q = new Weld(); q.box(W, wide - .006, .016, BOX.plank, 0, -.008, BOX.plank / 2, { edge: .003, c: '#ffeedd' }).box(B, wide - .02, .01, .012, 0, -.006, BOX.plank - .004, { edge: .003 }).add(B, new T.CylinderGeometry(.007, .007, wide - .01, 12), 0, -.006, 0, { r: [0, 0, PI / 2] }); q.into(p); }
    const cube = rbox(S, S, S, .012, 3).clone(); { const p = cube.attributes.position, uv = cube.attributes.uv, ix = cube.index; for (const g of cube.groups) for (let i = g.start; i < g.start + g.count; i++) { const k = ix.getX(i), x = p.getX(k) / S, y = p.getY(k) / S, z = p.getZ(k) / S, m = g.materialIndex; uv.setXY(k, .5 + [-z, z, x, x, x, -x][m], .5 + [y, y, -z, z, y, y][m]); } }
    this.dice = START.map((s, i) => { const m = mesh(cube, KEYS.map(face), g, V(...s)); m.quaternion.setFromAxisAngle(Y, .12 * (i - 1)).multiply(Q().setFromAxisAngle(V(1, 0, 0), i * PI / 2)); return m; }); this.home = this.dice.map(m => m.quaternion.clone()); this.mode = 'plank'; this.t = 0; this.round = null; this.#open(0);
  }
  #open(t) { const d = plankAt(t); this.plank.rotation.x = Math.atan2(-d[1], d[2]); }
  // The throw of this round. Every cube is turned beforehand, so that the drawn colour ends on top.
  #load(f, up) { const r = this.run = fling(f.seed); r.turn = r.up.map((u, i) => { const c = KEYS.indexOf(up[i]), q = Q(...r.first[i].slice(3)), all = turns(c, u); let best = all[0], most = -1; for (const x of all) { const k = abs(q.clone().multiply(x).dot(this.dice[i].quaternion)); if (k > most) { most = k; best = x; } } return best; }); this.from = this.dice.map(m => ({ p: m.position.clone(), q: m.quaternion.clone() })); this.n = 0; }
  #put(t) { const F = this.run.frames, x = clamp(t * RATE, 0, F.length - 1), i = min(F.length - 1, Math.floor(x)), j = min(F.length - 1, i + 1), k = x - i; this.dice.forEach((m, n) => { const a = F[i][n], b = F[j][n], q = Q(...a.slice(3)).slerp(Q(...b.slice(3)), k); m.position.set(a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k, a[2] + (b[2] - a[2]) * k); m.quaternion.copy(q).multiply(this.run.turn[n]); }); }
  show(c, first) {
    const back = c.phase === 'bet' || c.phase === 'shut'; if (back) { if (this.mode !== 'plank' && this.mode !== 'back') { this.mode = 'back'; this.t = 0; this.from = this.dice.map(m => ({ p: m.position.clone(), q: m.quaternion.clone() })); if (this.calm || first) this.t = 9; } this.round = null; return; }
    const f = c.fall || c.dice.length === 3 && { seed: clean(c.round * 7919).seed, up: c.dice, ran: 1e6 }; if (!f || this.round === c.round) return; if (this.calm && c.dice.length < 3) return; /* without motion the cubes simply lie there when it is over */ this.round = c.round; this.#load(f, f.up); this.mode = 'throw'; this.t = this.calm ? 1e3 : f.ran / 1000; this.n = this.run.hits.filter(h => h.t + SET < this.t).length;
  }
  tick(dt) {
    this.t += dt; const t = this.t; if (this.mode === 'plank') return;
    if (this.mode === 'back') { const f = ease(min(1, t / .9)); this.#open(max(0, .24 * (1 - t / .4))); this.dice.forEach((m, i) => { const a = this.from[i]; m.position.lerpVectors(a.p, V(...START[i]), f); m.position.y += sin(f * PI) * .16; m.quaternion.slerpQuaternions(a.q, this.home[i], f); }); if (t >= .9) { this.mode = 'plank'; this.#open(0); } return; }
    const u = t - SET; if (u < 0) { const f = ease(clamp((t - .1) / (SET - .2), 0, 1)); this.#open(0); this.dice.forEach((m, i) => { const a = this.from[i], b = this.run.first[i]; m.position.lerpVectors(a.p, V(b[0], b[1], b[2]), f); m.position.y += sin(f * PI) * .07; m.quaternion.slerpQuaternions(a.q, Q(...b.slice(3)).multiply(this.run.turn[i]), f); }); return; } // set straight on the plank
    if (u > this.run.land + 1) { if (this.done !== this.run) { this.done = this.run; this.#open(1); this.#put(u); } return; } this.#open(u); this.#put(u); const H = this.run.hits; while (this.n < H.length && H[this.n].t <= u) { const h = H[this.n++]; if (u - h.t < .2 && h.k !== 'none') this.hit(h.k, h.v); }
  }
}
