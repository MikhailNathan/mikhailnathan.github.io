// The Pabitin of Casa Suwerte: a bamboo frame on ropes under the ceiling, with small prizes on strings. When it comes down it sinks, the prizes are taken one after another, and it rises again with a few new ones. Nothing flashes and the camera never turns to it.
//   new Pabitin(scene, { calm }) -> show(pab, first): what the server tells; tick(dt); coming: true while it is on its way
import * as T from '../vendor/three.module.js';
import { V, sin, cos, PI, min, max, once, std, mesh, ease, fuse, place } from './kit.js';
import { HALL } from '../shared/casa-hall.js';
import { PRIZES, hanging } from '../shared/casa-pabitin.js';
const HIGH = 2.5, LOW = 1.85, W = .92, AT = [-2.3, -2.6], COLORS = ['#c8402f', '#e0a526', '#2f7a4c', '#2b62a5', '#d9688f'];
/* Four kinds of prizes, each one shape with its colours in it: a parcel with a ribbon, a sweet in paper, a paper lantern, a little bag. The string is part of it. */
const box = (x, y, z) => new T.BoxGeometry(x, y, z), tube = (a, b, h, n = 14) => new T.CylinderGeometry(a, b, h, n), string = l => ({ g: tube(.0035, .0035, l, 5), m: place(0, -l / 2, 0), c: '#efe3c4' });
const KIND = [
  (c, l) => [string(l), { g: box(.17, .13, .17), m: place(0, -l - .065, 0), c }, { g: box(.176, .134, .035), m: place(0, -l - .065, 0), c: '#fff3d6' }, { g: box(.035, .134, .176), m: place(0, -l - .065, 0), c: '#fff3d6' }, { g: new T.TorusGeometry(.03, .009, 8, 16), m: place(-.03, -l + .012, 0, 1, 0, 0, .5), c: '#fff3d6' }, { g: new T.TorusGeometry(.03, .009, 8, 16), m: place(.03, -l + .012, 0, 1, 0, 0, -.5), c: '#fff3d6' }],
  (c, l) => [string(l), { g: tube(.045, .045, .12, 18), m: place(0, -l - .1, 0), c }, { g: tube(.012, .05, .07, 12), m: place(0, -l - .03, 0), c: '#fbeecb' }, { g: tube(.05, .012, .07, 12), m: place(0, -l - .17, 0, 1, PI), c: '#fbeecb' }],
  (c, l) => [string(l), { g: new T.SphereGeometry(.085, 18, 12), m: place(0, -l - .09, 0, [1, 1.05, 1]), c }, { g: tube(.04, .04, .02, 14), m: place(0, -l - .005, 0), c: '#7a4a1c' }, { g: tube(.04, .04, .02, 14), m: place(0, -l - .178, 0), c: '#7a4a1c' }, { g: tube(.004, .012, .09, 8), m: place(0, -l - .23, 0), c: '#e0a526' }],
  (c, l) => [string(l), { g: tube(.045, .095, .15, 16), m: place(0, -l - .09, 0), c }, { g: tube(.07, .04, .05, 16), m: place(0, -l + .005, 0), c }, { g: tube(.05, .05, .018, 16), m: place(0, -l - .02, 0), c: '#fff3d6' }],
];
/* The globe above the frame: glass, with everything that is in the Pabitin lying in it as bottle caps, more the more there is. full: 0 to 1. */
const R = .5, UP = 1.04, CAPS = 420, GOLD = ['#f2b632', '#ffd45e', '#e09a1c', '#c8402f', '#2f7a4c'], full = n => min(1, .36 + .64 * Math.sqrt(max(0, n - 40) / 460));
const heap = () => { let s = 7; const r = () => (s = s * 16807 % 2147483647) / 2147483647, l = []; while (l.length < CAPS) { const x = r() * 2 - 1, y = r() * 2 - 1, z = r() * 2 - 1, d = Math.hypot(x, y, z); if (d < 1 && (d > .62 || r() < .3)) l.push([x, y, z, r() * 6.3, r() * 6.3]); } return l.sort((a, b) => a[1] - b[1]); };
export class Pabitin {
  constructor(scene, { calm = false } = {}) {
    this.calm = calm; this.t = 0; this.fall = null; this.no = null; const g = this.all = new T.Group(); g.position.set(AT[0], HIGH, AT[1]); scene.add(g);
    const bar = (l, x, z, turn, y = 0) => { const out = [{ g: tube(.017, .019, l, 12), m: place(x, y, z, 1, turn ? PI / 2 : 0, 0, turn ? 0 : PI / 2), c: '#d9b56a' }]; for (let i = -2; i <= 2; i++) out.push({ g: tube(.0215, .0215, .014, 12), m: turn ? place(x, y, z + i * l / 5, 1, PI / 2) : place(x + i * l / 5, y, z, 1, 0, 0, PI / 2), c: '#a8803c' }); return out; };
    const wood = []; for (let i = 0; i < 5; i++) { const q = (i - 2) * W / 2; wood.push(...bar(W * 2 + .16, 0, q, false), ...bar(W * 2 + .16, q, 0, true, .033)); } for (const x of [-1, 1]) for (const z of [-1, 1]) wood.push({ g: tube(.028, .028, .05, 12), m: place(x * W, .016, z * W), c: '#8a2f24' }); // tied with red cord at the corners
    mesh(once('pabWood', () => fuse(wood)), once('pabWoodM', () => std('#ffffff', .62, { vertexColors: true })), g); const paint = once('pabM', () => std('#ffffff', .6, { vertexColors: true }));
    /* a paper edge all round, in the colours of a fiesta */
    const flags = []; for (let s = 0; s < 4; s++) for (let i = 0; i < 9; i++) { const u = (i - 4) * W * 2 / 9, f = new T.ConeGeometry(.085, .15, 3, 1); flags.push({ g: f, m: new T.Matrix4().makeRotationY(s * PI / 2).multiply(place(u, -.09, W + .03, [1, 1, .06], PI)), c: COLORS[(i + s) % 5] }); } mesh(once('pabFlags', () => fuse(flags)), paint, g);
    this.ropes = [0, 1, 2, 3].map(() => { const m = mesh(once('pabRope', () => tube(.008, .008, 1, 6).translate(0, .5, 0)), once('pabRopeM', () => std('#cdb27a', .9)), scene); m.castShadow = false; return m; });
    this.prizes = Array.from({ length: PRIZES }, (_, i) => { const k = i * 7 % PRIZES, p = new T.Group(); p.position.set((k % 4 - 1.5) * W / 2, 0, ((k >> 2) - 1.5) * W / 2); mesh(once(`pabPrize${i}`, () => fuse(KIND[i % 4](COLORS[(i * 3 + (i >> 2)) % 5], .1 + (i * 5 % 4) * .055))), paint, p); g.add(p); p.visible = false; return p; }); this.n = 0; this.#globe(g); this.#ropes(); }
  #globe(g) {
    const o = this.globe = new T.Group(); o.position.y = UP; g.add(o); const gold = once('pabGold', () => std('#e2aa3c', .28, { metalness: .85 })), caps = this.caps = new T.InstancedMesh(new T.CylinderGeometry(.052, .058, .02, 14), std('#ffffff', .36, { metalness: .35, emissive: new T.Color('#7a4a08') }), CAPS), q = new T.Object3D(), c = new T.Color(); this.heap = heap();
    this.heap.forEach(([x, y, z, a, b], i) => { q.position.set(x * (R - .06), y * (R - .06), z * (R - .06)); q.rotation.set(a, b, 0); q.updateMatrix(); caps.setMatrixAt(i, q.matrix); caps.setColorAt(i, c.set(GOLD[i % 7 < 4 ? i % 3 : i % 5])); }); caps.frustumCulled = false; o.add(caps);
    const glass = mesh(new T.SphereGeometry(R, 40, 28), new T.MeshStandardMaterial({ color: '#fff4da', roughness: .06, metalness: .1, transparent: true, opacity: .13, depthWrite: false }), o); glass.castShadow = false; glass.renderOrder = 3;
    mesh(fuse([{ g: new T.TorusGeometry(R + .012, .022, 12, 48), m: place(0, 0, 0, 1, PI / 2), c: '#fff' }, { g: tube(.17, .21, .07, 28), m: place(0, R - .005, 0), c: '#fff' }, { g: tube(.05, .05, .07, 16), m: place(0, R + .05, 0), c: '#fff' }, { g: tube(.24, .3, .07, 28), m: place(0, -R + .02, 0), c: '#fff' }]), gold, o);
    this.one = mesh(new T.CylinderGeometry(.06, .066, .022, 14), std('#ffd45e', .3, { metalness: .4 }), o); this.one.visible = false;
    const k = this.board = document.createElement('canvas'); k.width = 768; k.height = 256; this.tex = new T.CanvasTexture(k); this.tex.colorSpace = T.SRGBColorSpace; this.tex.anisotropy = 4; const face = new T.MeshBasicMaterial({ map: this.tex, toneMapped: false }), rim = std('#7a1f22', .5); this.signs = [0, 1, 2, 3].map(i => { const p = new T.Group(); p.rotation.y = i * PI / 2; g.add(p); mesh(box(1.38, .49, .05), rim, p, V(0, .29, W + .02)); const m = mesh(new T.PlaneGeometry(1.32, .44), face, p, V(0, .29, W + .047)); m.castShadow = false; return p; });
  }
  /* what is in it now: the pile and the four signs. A cap drops in when it grows */
  #hold(n, quiet) { n = Math.floor(n);
    if (n === this.sum) return; const more = n > (this.sum ?? n); this.sum = n; const f = full(n), k = this.heap.findIndex(h => h[1] > f * 1.9 - 1); this.level = f * 1.9 - 1; this.caps.count = k < 0 ? CAPS : max(12, k); if (more && !quiet && !this.calm) this.drop = 0;
    const g = this.board.getContext('2d'), w = 768, h = 256, bg = g.createLinearGradient(0, 0, 0, h); bg.addColorStop(0, '#5a1418'); bg.addColorStop(1, '#380b10'); g.fillStyle = bg; g.fillRect(0, 0, w, h); g.strokeStyle = '#e2aa3c'; g.lineWidth = 9; g.strokeRect(9, 9, w - 18, h - 18); g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillStyle = '#f7dfa8'; g.font = '800 46px Brico, sans-serif'; g.fillText('PABITIN PRIZE', w / 2, 56);
    const text = Math.floor(n).toLocaleString('en'); let size = 150; do g.font = `800 ${size}px Brico, sans-serif`; while (g.measureText(text).width > w - 90 && (size -= 6) > 50); g.fillStyle = '#ffd45e'; g.fillText(text, w / 2, 160); this.tex.needsUpdate = true;
  }
  get coming() { return !!this.fall; }
  show(pab, first) { this.on = !!pab; if (!pab) { this.all.visible = false; for (const r of this.ropes) r.visible = false; return; } this.next = pab.n; const no = pab.last?.no ?? 0, n = hanging(pab.n); if (!first && this.no !== null && no > this.no) this.fall = { t: 0, was: max(this.n, 8), n }; this.no = no; if (this.fall) this.fall.n = n; else { this.#hang(n); this.#hold(pab.n, first); } }
  #hang(n) { this.n = n; this.prizes.forEach((p, i) => { p.visible = i < n; p.scale.setScalar(1); }); }
  #ropes() { const y = this.all.position.y; this.ropes.forEach((r, i) => { r.position.set(AT[0] + (i & 1 ? W : -W), y, AT[1] + (i & 2 ? W : -W)); r.scale.set(1, max(.05, HALL.high - y), 1); }); }
  /* sits: whoever looks at a table never has it in front of their cards; eye: nor does a camera that walks through it */
  tick(dt, eye, sits) {
    if (!this.on) return; const near = sits || eye && Math.abs(eye.x - AT[0]) < W + .5 && Math.abs(eye.z - AT[1]) < W + .5 && eye.y > this.all.position.y - .75; this.all.visible = !near; for (const r of this.ropes) r.visible = !near; this.t += dt; const f = this.fall; let y = HIGH; if (f) { f.t += dt; const t = f.t; y = HIGH - (HIGH - LOW) * (this.calm ? 0 : ease(t / 1.7) - ease((t - 4) / 1.7)); const gone = (t - 1.8) / 2; this.prizes.forEach((p, i) => { const q = i < f.was ? 1 - ease((gone * f.was - i) / 1.4) : 0; p.visible = q > .02; p.scale.setScalar(max(.02, q)); }); if (t < 4.4) { const left = max(0, min(1, (t - 1.8) / 2.2)); this.caps.count = Math.round(this.caps.count * (left > 0 ? max(0, 1 - dt * 2.2) : 1)); } else this.#hold(this.next, true); if (t > 5.8) { this.fall = null; this.#hang(f.n); } else if (t > 4.6) { const u = ease((t - 4.6) / 1.1); this.prizes.forEach((p, i) => { p.visible = i < f.n && u > .02; p.scale.setScalar(max(.02, u)); }); } }
    if (this.drop !== undefined) { this.drop += dt / .55; const q = this.drop, top = R - .1, end = min(top, (this.level ?? 0) * (R - .08)); this.one.visible = q < 1; this.one.position.set(0, top - (top - end) * q * q, 0); this.one.rotation.x = q * 7; if (q >= 1) this.drop = undefined; }
    this.all.position.y = y; if (!this.calm) this.prizes.forEach((p, i) => { p.rotation.set(sin(this.t * .9 + i) * .035, sin(this.t * .35 + i * 2) * .3, cos(this.t * .8 + i * 1.7) * .035); }); if (f || !this.set) { this.#ropes(); this.set = true; }
  }
}
