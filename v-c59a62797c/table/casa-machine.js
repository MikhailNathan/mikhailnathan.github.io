// The slot machines of Casa Suwerte: wooden cabinets with three real drums and a lever. The drums carry the 16 pictures of shared/casa-slots.js in their order, so what shows above and below the line is what lies there.
//   new Machines(scene, { calm }) -> show(sl, seatOf, first): what the server tells; tick(dt); view(i, tall): where you look from
import * as T from '../vendor/three.module.js';
import { V, sin, cos, PI, min, max, abs, ease, once, std, mesh } from './kit.js';
import { canvas, texture } from './art.js';
import { turned, rbox } from './shapes.js';
import { Weld, MAT, FONT } from './casa-kit.js';
import { sign } from './casa-slot-art.js';
import { REEL, THEMES } from '../shared/casa-slots.js';
import { ROW, rowZ } from '../shared/casa-hall.js';
const N = REEL.length, STEP = PI * 2 / N, R = .3, WIDE = .165, UP = 1.2; // UP: how high the line is
const strip = t => canvas(256, 256 * 8, (g, w, h) => { const q = h / N; g.fillStyle = '#f7efdc'; g.fillRect(0, 0, w, h); REEL.forEach((s, i) => { const y = (i + .5) * q; g.drawImage(sign(t, s, 180), w / 2 - 63, y - 63, 126, 126); g.fillStyle = '#d9c9a6'; g.fillRect(14, (i + 1) * q - 1, w - 28, 2); }); });
const plate = (key, w, h, paint) => once('slotPlate' + key, () => new T.MeshBasicMaterial({ color: '#cfc2ac', map: texture(canvas(w, h, paint)) }));
export class Machines {
  constructor(scene, { calm = false } = {}) {
    this.calm = calm; this.list = []; const all = new T.Group(); scene.add(all); const w = new Weld(), W = MAT.wood(), D = MAT.dark(), B = MAT.brass(), P = MAT.paint();
    const drum = new T.CylinderGeometry(R, R, WIDE, 64, 1, true); drum.rotateZ(PI / 2); { const uv = drum.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setXY(i, 1 - uv.getY(i), uv.getX(i)); }
    for (let i = 0; i < ROW.n; i++) {
      const t = i % 3, th = THEMES[t], g = new T.Group(); g.position.set(ROW.wall, 0, rowZ(i)); g.rotation.y = PI / 2; all.add(g); g.updateMatrixWorld(true); const m = g.matrix, o = { at: m, edge: .014 }, c = { ...o, c: th.color };
      // the cabinet: a foot, a belly with a coin tray, the window, and a sign on top
      w.box(D, .86, .1, .62, 0, .05, 0, o).box(W, .8, .82, .56, 0, .5, 0, { ...o, edge: .02 }).box(P, .64, .5, .02, 0, .42, .285, c).box(D, .7, .03, .02, 0, .7, .287, o).box(D, .7, .03, .02, 0, .15, .287, o); w.box(D, .84, .05, .7, 0, .93, .03, { ...o, edge: .02 }).box(B, .4, .025, .16, 0, .72, .36, o).box(B, .4, .07, .015, 0, .75, .435, o); for (const x of [-.2, .2]) w.box(B, .015, .07, .16, x, .75, .36, o);
      for (const x of [-.365, .365]) w.box(W, .1, .62, .5, x, 1.26, -.02, { ...o, edge: .02 }).add(B, new T.CylinderGeometry(.012, .012, .56, 12), x, 1.25, .24, { at: m }); w.box(W, .72, .1, .5, 0, 1.0, -.02, o).box(W, .72, .12, .5, 0, 1.5, -.02, o).box(D, .66, .5, .02, 0, 1.25, -.25, { at: m, edge: 0 }).box(D, .84, .05, .56, 0, 1.58, -.01, { ...o, edge: .02 }); for (const x of [-.0875, .0875]) w.box(B, .012, .4, .02, x, 1.25, .235, { ...o, edge: .004 }); for (const y of [1.055, 1.435]) w.box(B, .6, .014, .02, 0, y, .238, { ...o, edge: .005 });
      { const s = new T.Shape(); s.moveTo(-.4, 0); s.lineTo(.4, 0); s.lineTo(.4, .16); s.quadraticCurveTo(.2, .32, 0, .33); s.quadraticCurveTo(-.2, .32, -.4, .16); const e = new T.ExtrudeGeometry(s, { depth: .3, bevelEnabled: true, bevelSize: .012, bevelThickness: .012, bevelSegments: 2 }); w.add(P, e, 0, 1.61, -.16, c); } // the crown
      const face = mesh(new T.PlaneGeometry(.66, .18), plate('n' + t, 768, 208, (q, a, b) => { q.fillStyle = th.color; q.fillRect(0, 0, a, b); q.fillStyle = '#ffe9b8'; q.font = `800 134px ${FONT}`; q.textAlign = 'center'; q.textBaseline = 'middle'; q.fillText(th.name, a / 2, b / 2 + 8); }), g, V(0, 1.72, .1535)); face.castShadow = false;
      const small = mesh(new T.PlaneGeometry(.56, .42), plate('b' + t, 512, 384, (q, a, b) => { q.fillStyle = '#f3e4c0'; q.fillRect(0, 0, a, b); q.strokeStyle = th.color; q.lineWidth = 10; q.strokeRect(12, 12, a - 24, b - 24); q.drawImage(sign(t, 0, 160), a / 2 - 105, 45, 210, 210); q.fillStyle = '#4a1c1e'; q.font = `800 58px ${FONT}`; q.textAlign = 'center'; q.fillText('Three reels', a / 2, 325); }), g, V(0, .42, .297)); small.castShadow = false;
      const mat = once('slotStrip' + t, () => { const q = std('#c9c2b6', .55, { map: texture(strip(t)), emissive: '#ffe9c8', emissiveIntensity: .42 }); q.emissiveMap = q.map; q.map.wrapS = q.map.wrapT = T.RepeatWrapping; q.map.anisotropy = 8; return q; }), drums = [-1, 0, 1].map(k => { const d = mesh(drum, mat, g, V(k * .175, 1.245, -.072)); d.castShadow = false; return { d, a: -((i * 3 + k * 5 + 20) % N + .5) * STEP, v: 0, to: null }; });
      for (const s of [-1, 1]) w.add(MAT.paint(), new T.ConeGeometry(.018, .03, 3), s * .302, 1.245, .247, { at: m, r: [0, 0, s * PI / 2], c: '#c8402f' });
      const lever = new T.Group(); lever.position.set(.44, 1.0, .02); g.add(lever); { const q = new Weld(); q.add(B, new T.CylinderGeometry(.045, .045, .06, 24), 0, 0, 0, { r: [0, 0, PI / 2] }).add(B, new T.CylinderGeometry(.013, .015, .46, 14), .02, .23, 0).add(P, new T.SphereGeometry(.045, 22, 16), .02, .48, 0, { c: '#b3372c' }); q.into(lever); }
      // the stool
      w.add(D, turned([[0, 0], [.19, 0], [.19, .025], [.05, .06], [.032, .12], [.032, .42], [.07, .45], [0, .45]], 28), ROW.stool, 0, rowZ(i)).add(MAT.cloth(), turned([[0, .45], [.17, .45], [.2, .475], [.195, .51], [.15, .525], [0, .53]], 32), ROW.stool, 0, rowZ(i), { c: '#7a2f30' });
      this.list.push({ g, drums, lever, pull: 0, round: null }); for (const q of drums) this.#turn(q);
    } w.into(all); this.all = all; this.lamp = new T.PointLight('#ffd9a6', 9, 5.5, 1.5); this.lamp.position.set(ROW.wall + 2, 2.35, rowZ(2.5)); scene.add(this.lamp); // a warm lamp that goes along to the machine you sit at
  }
  #turn(q) { q.d.rotation.x = q.a; } // turning forward: the pictures come down
  // The drum angle at which stop i lies on the line.
  static at(i) { return -(i + .5) * STEP; }
  show(sl, seatOf, first) { for (const [p, m] of Object.entries(sl?.m || {})) { const i = seatOf(p), q = this.list[i]; if (!q) continue; if (m.phase === 'roll' && q.round !== p + m.round) { q.round = p + m.round; if (!first && !this.calm) { q.pull = 1e-4; q.by = p; } for (const r of q.drums) r.to = null; q.spin = !first; q.t = 0; } m.stops.forEach((s, k) => { const r = q.drums[k]; if (r.stop === q.round + s) return; r.stop = q.round + s; const goal = Machines.at(s); if (first || this.calm || !q.spin) { r.a = goal; r.to = null; r.v = 0; r.free = false; this.#turn(r); } else r.want = goal; }); if (m.phase === 'roll' && q.spin && !m.stops.length) q.drums.forEach(r => { r.free = true; r.want = null; r.stop = null; }); } }
  tick(dt) {
    for (const q of this.list) { if (q.pull) { q.pull += dt / .75; const e = q.pull < .4 ? ease(q.pull / .4) : 1 - ease(min(1, (q.pull - .4) / .6)); q.lever.rotation.x = e * 1.05; if (q.pull >= 1) q.pull = 0; }
      q.drums.forEach((r, k) => { if (r.free) { r.v = min(8.4, r.v + dt * 16); if (r.want != null) { let d = (r.want - r.a) % (PI * 2); if (d < 0) d += PI * 2; if (d < 4.2) d += PI * 2; r.free = false; r.from = r.a; r.dist = d; r.time = 1.5; r.k = 0; r.to = r.want; } else { r.a += r.v * dt; this.#turn(r); return; } }
        if (r.to != null) { r.k = min(1, r.k + dt / r.time); const s = r.k, v = min(3, r.v * r.time / r.dist); r.a = r.from + r.dist * ((s ** 3 - 2 * s * s + s) * v + 3 * s * s - 2 * s ** 3); if (s >= 1) { r.a = r.to; r.to = null; r.want = null; r.v = 0; } this.#turn(r); } }); }
  }
  still(i) { return !this.list[i]?.drums.some(r => r.free || r.to != null); }
  /* somebody who watches: the whole row, on a phone the machine next to them */
  all6() { return [V(ROW.wall + 5.6, 1.95, rowZ(2.5)), V(ROW.wall, 1.15, rowZ(2.5)), 50]; }
  view(i, tall) { const z = rowZ(i); this.lamp.position.z = z + .25; return tall ? [V(ROW.wall + 2.35, 1.5, z), V(ROW.wall, 1.7, z), 48] : [V(ROW.wall + 2.3, 1.5, z), V(ROW.wall, 1.27, z), 44]; }
}
