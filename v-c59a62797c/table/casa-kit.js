// The parts every table of Casa Suwerte is made of: the table with its rail, crimped caps with their worth on them, ordinary cards that are dealt and turned, betting spots, the rack, the shoe, and a dealer who really reaches.
// A new game brings its own print for the felt and its own places, and reuses the rest. All places are in the table's own space: x to the right, z towards you, y 0 on the felt.
import * as T from '../vendor/three.module.js';
import { V, std, mesh, once, sin, cos, PI, min, max, abs, clamp, ease } from './kit.js';
import { canvas, texture, felt, rnd } from './art.js';
import { rbox, timber, turned } from './shapes.js';
import { makeCard } from './character.js';
import { mottle, relief } from './look.js';
import { paintCard } from '../shared/cards.js';
import { CAPS, stack } from '../shared/casa.js';
export const FONT = 'Brico, sans-serif', TOP = .8, A = 1.62, B = 1.22, CUT = -.78, CW = .2, CH = .286, PX = 600; // A, B: half the width and the depth of the half-round table, CUT: its straight side
export const spot = (a, k) => V(sin(a) * A * k, 0, cos(a) * B * k), X = x => (x + 1.72) * PX, Z = z => (z + .9) * PX; // X, Z: from the table to its printed picture
const paw = () => matchMedia('(pointer: coarse)').matches;

/* ---------- many still things welded into a few ---------- */
const uvOf = (g, s = 1) => { const p = g.attributes.position, n = g.attributes.normal, uv = g.attributes.uv; g.computeBoundingBox(); const d = g.boundingBox.getSize(V()), long = d.x >= d.y && d.x >= d.z ? 0 : d.y >= d.z ? 1 : 2; for (let i = 0; i < p.count; i++) { const c = [p.getX(i), p.getY(i), p.getZ(i)], q = [abs(n.getX(i)), abs(n.getY(i)), abs(n.getZ(i))], out = q[0] > q[1] && q[0] > q[2] ? 0 : q[1] > q[2] ? 1 : 2, rest = [0, 1, 2].filter(k => k !== out), u = rest.includes(long) ? long : rest[0], v = rest.find(k => k !== u); uv.setXY(i, c[u] * s + d.y * .37, c[v] * s + d.x * .61); } return g; };
export class Weld {
  constructor() { this.by = new Map(); }
  add(mat, g, x = 0, y = 0, z = 0, { r = [0, 0, 0], s = [1, 1, 1], c = '#ffffff', at = null } = {}) { const m = new T.Matrix4().compose(V(x, y, z), new T.Quaternion().setFromEuler(new T.Euler(...r)), V(...(Array.isArray(s) ? s : [s, s, s]))); if (at) m.premultiply(at); if (!this.by.has(mat)) this.by.set(mat, []); this.by.get(mat).push({ g, m, c }); return this; }
  box(mat, w, h, d, x, y, z, o = {}) { return this.add(mat, uvOf(o.edge === 0 ? new T.BoxGeometry(w, h, d) : rbox(w, h, d, min(o.edge ?? .012, w / 3, h / 3, d / 3), 1), o.uv ?? 1), x, y, z, o); }
  into(parent, { cast = true } = {}) {
    for (const [mat, list] of this.by) { let n = 0, k = 0; for (const { g } of list) { n += g.attributes.position.count; k += g.index ? g.index.count : g.attributes.position.count; } const pos = new Float32Array(n * 3), nor = new Float32Array(n * 3), col = new Float32Array(n * 3), uv = new Float32Array(n * 2), idx = new Uint32Array(k), v = V(), N = new T.Matrix3(), C = new T.Color(); let a = 0, b = 0;
      for (const { g, m, c } of list) { const p = g.attributes.position, q = g.attributes.normal, u = g.attributes.uv; N.getNormalMatrix(m); C.set(c); for (let i = 0; i < p.count; i++) { const j = (a + i) * 3; v.fromBufferAttribute(p, i).applyMatrix4(m).toArray(pos, j); v.fromBufferAttribute(q, i).applyMatrix3(N).normalize().toArray(nor, j); C.toArray(col, j); if (u) { uv[(a + i) * 2] = u.getX(i); uv[(a + i) * 2 + 1] = u.getY(i); } } const l = g.index ? g.index.count : p.count; for (let i = 0; i < l; i++) idx[b + i] = a + (g.index ? g.index.getX(i) : i); a += p.count; b += l; }
      const o = new T.BufferGeometry(); o.setAttribute('position', new T.BufferAttribute(pos, 3)); o.setAttribute('normal', new T.BufferAttribute(nor, 3)); o.setAttribute('color', new T.BufferAttribute(col, 3)); o.setAttribute('uv', new T.BufferAttribute(uv, 2)); o.setIndex(new T.BufferAttribute(idx, 1)); const q = mesh(o, mat, parent); q.castShadow = cast && !mat.transparent; }
    return parent;
  }
}
const own = (key, make) => once('casa' + key, () => { const m = make().clone(); m.vertexColors = true; return m; });
export const MAT = {
  dark: () => own('dark', () => timber('#54301d', 1, [1, 1], .42)), wood: () => own('wood', () => timber('#80502e', 1, [1, 1], .46)), pale: () => own('pale', () => timber('#a87a4a', 1, [1, 1], .55)),
  brass: () => own('brass', () => std('#ffffff', .34, { metalness: .85, color: '#b98f46' })), paint: () => own('paint', () => std('#ffffff', .62)), gloss: () => own('gloss', () => std('#ffffff', .2)), cloth: () => own('cloth', () => std('#ffffff', .95)),
  glass: () => once('casaglass', () => std('#ffffff', .08, { transparent: true, opacity: .34, vertexColors: true, metalness: .1, depthWrite: false })),
  cane: () => own('cane', () => { const pic = canvas(256, 256, (g, w) => { g.clearRect(0, 0, w, w); g.lineCap = 'butt'; for (const [a, c, lw] of [[0, '#c69a5c', 7], [PI / 2, '#d9b074', 7], [PI / 4, '#b98a4c', 6], [-PI / 4, '#cfa365', 6]]) { g.save(); g.translate(w / 2, w / 2); g.rotate(a); g.strokeStyle = c; g.lineWidth = lw; const st = abs(sin(2 * a)) > .5 ? 32 * Math.SQRT1_2 * 1 : 32; for (let i = -12; i <= 12; i++) for (const o of [-5, 5]) { g.beginPath(); g.moveTo(-300, i * st + (st < 30 ? 0 : o)); g.lineTo(300, i * st + (st < 30 ? 0 : o)); g.stroke(); } g.restore(); } }); return std('#ffffff', .75, { map: texture(pic, { repeat: [1, 1] }), alphaTest: .4, side: T.DoubleSide }); }) };

/* ---------- the table ---------- */
export const outline = once('casaOut', () => { const s = new T.Shape(), a = 2.12, n = 90, p = []; for (let i = 0; i <= n; i++) { const t = -a + 2 * a * i / n; p.push(new T.Vector2(sin(t) * A, cos(t) * B)); } s.moveTo(p[0].x, p[0].y); for (const q of p.slice(1)) s.lineTo(q.x, q.y); const e = p.at(-1), r = .16; s.quadraticCurveTo(e.x - .1, CUT, e.x - .1 - r, CUT); s.lineTo(-e.x + .1 + r, CUT); s.quadraticCurveTo(-e.x + .1, CUT, p[0].x, p[0].y); return s; });
// Pulls a profile [[out, up]] along the edge of the table.
function sweep(profile, s = 1) {
  const pts = outline.getSpacedPoints(190).slice(0, -1), n = pts.length, m = profile.length, pos = [], uv = [], idx = []; let run = 0;
  for (let i = 0; i <= n; i++) { const p = pts[i % n], a = pts[(i + n - 1) % n], b = pts[(i + 1) % n], t = b.clone().sub(a).normalize(), nx = t.y, nz = -t.x, sign = nx * p.x + nz * (p.y + .1) > 0 ? 1 : -1; if (i) run += p.distanceTo(pts[(i - 1) % n]); let q = 0; profile.forEach(([o, y], j) => { if (j) q += Math.hypot(o - profile[j - 1][0], y - profile[j - 1][1]); pos.push(p.x + nx * sign * o, y, p.y + nz * sign * o); uv.push(run * s, q * s); }); }
  for (let i = 0; i < n; i++) for (let j = 0; j < m - 1; j++) { const a = i * m + j, b = a + m; idx.push(a, a + 1, b, b, a + 1, b + 1); } const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new T.Float32BufferAttribute(uv, 2)); g.setIndex(idx); g.computeVertexNormals();
  const N = g.attributes.normal, P = g.attributes.position; let out = 0; for (let i = 0; i < P.count; i++) out += N.getX(i) * P.getX(i) + N.getY(i) * .5; if (out < 0) { for (let i = 0; i < idx.length; i += 3) [idx[i], idx[i + 1]] = [idx[i + 1], idx[i]]; g.setIndex(idx); g.computeVertexNormals(); } for (let j = 0; j < m; j++) { const a = j, b = n * m + j, v = V().fromBufferAttribute(N, a).add(V().fromBufferAttribute(N, b)).normalize(); N.setXYZ(a, v.x, v.y, v.z); N.setXYZ(b, v.x, v.y, v.z); } return g;
}
export function makeTable(parent, { cloth = '#1d5a45', leather = '#5d2322', draw }) {
  const g = new T.Group(); parent.add(g); const k = paw() ? .5 : 1, pic = canvas(3.44 * PX * k, 2.2 * PX * k, (c, w, h) => { const f = felt(cloth); for (let y = 0; y < h; y += 512) for (let x = 0; x < w; x += 512) c.drawImage(f, x, y); c.scale(k, k); draw(c); });
  const top = new T.ShapeGeometry(outline, 60), p = top.attributes.position, uv = top.attributes.uv; for (let i = 0; i < p.count; i++) uv.setXY(i, X(p.getX(i)) / (3.44 * PX), 1 - Z(p.getY(i)) / (2.2 * PX)); top.rotateX(PI / 2); const ix = top.index.array; for (let i = 0; i < ix.length; i += 3) [ix[i], ix[i + 1]] = [ix[i + 1], ix[i]]; top.computeVertexNormals();
  const m = mottle(std('#cfc9be', 1, { map: texture(pic), normalMap: once('casaFelt', () => relief(felt('#444444'), { bump: 2.4, repeat: [9, 7] })).normalMap }), { scale: .5, dark: .13, rough: 0 }); m.normalScale.setScalar(.5); m.map.anisotropy = 8; mesh(top, m, g, V(0, TOP + .001, 0)).castShadow = false;
  const hide = once('casaHide' + leather, () => std(leather, .46, { normalMap: relief(canvas(256, 256, c => { c.fillStyle = '#888'; c.fillRect(0, 0, 256, 256); for (let i = 0; i < 1500; i++) { c.strokeStyle = i % 2 ? '#7a7a7a' : '#979797'; c.beginPath(); c.arc(rnd(256), rnd(256), rnd(2, 6), 0, 7); c.stroke(); } }), { bump: 1.2, repeat: [3, 3] }).normalMap }));
  mesh(sweep([[-.055, -.004], [-.045, .022], [-.015, .042], [.025, .045], [.062, .03], [.082, 0], [.078, -.034], [.055, -.056]], 2), hide, g, V(0, TOP, 0)); mesh(sweep([[-.062, 0], [-.062, .012], [-.05, .013], [-.046, .004]], 1), once('casaLine', () => std('#b98f46', .32, { metalness: .9 })), g, V(0, TOP, 0)).castShadow = false;
  const w = timber('#6b3b20', 1, [1, 1], .4); mesh(sweep([[.05, -.05], [.052, -.075], [.03, -.085], [.02, -.17], [.036, -.18], [.036, -.205], [-.02, -.215]], 1), w, g, V(0, TOP, 0));
  // two turned feet on a long base, with claws that stand on the floor
  const q = new Weld(), leg = turned([[.0, 0], [.17, 0], [.17, .03], [.11, .07], [.085, .13], [.12, .2], [.135, .27], [.1, .34], [.065, .39], [.065, .43], [.13, .5], [.19, .56], [.19, .6]], 32); for (const x of [-.72, .72]) { q.add(MAT.wood(), leg, x, .03, .05); for (let i = 0; i < 4; i++) { const a = PI / 4 + i * PI / 2; q.box(MAT.wood(), .34, .06, .09, x + cos(a) * .22, .055, .05 + sin(a) * .22, { r: [0, -a, -.12], edge: .02 }); q.add(MAT.brass(), new T.SphereGeometry(.035, 14, 10), x + cos(a) * .37, .035, .05 + sin(a) * .37); } } q.box(MAT.dark(), 1.3, .07, .1, 0, .16, .05, { edge: .02 }); q.into(g);
  return g;
}

/* ---------- caps ---------- */
const capGeo = () => once('casaCrown', () => { const n = 84, rows = [[0, .022], [.046, .022], [.05, .0205], [.053, .017], [.0555, .010], [.061, .001]], pos = [], uv = [], idx = []; rows.forEach(([r, y], j) => { for (let i = 0; i <= n; i++) { const a = i / n * PI * 2, w = j < 3 ? 0 : (j - 2) / 3, q = r + cos(a * 21) * .0034 * w; pos.push(cos(a) * q, y, sin(a) * q); uv.push(.5 + cos(a) * min(.485, r * 8.6), .5 - sin(a) * min(.485, r * 8.6)); } }); for (let j = 0; j < rows.length - 1; j++) for (let i = 0; i < n; i++) { const a = j * (n + 1) + i, b = a + n + 1; idx.push(a, a + 1, b, b, a + 1, b + 1); } const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new T.Float32BufferAttribute(uv, 2)); g.setIndex(idx); g.computeVertexNormals(); return g; });
const capMat = v => once('casaCap' + v, () => std('#c9c4ba', .3, { metalness: .35, side: T.DoubleSide, map: texture(canvas(192, 192, g => { const c = CAPS[v], dark = v === 5 ? '#5a4524' : '#fff8e8'; g.fillStyle = c; g.fillRect(0, 0, 192, 192); g.strokeStyle = dark; g.lineWidth = 5; g.beginPath(); g.arc(96, 96, 69, 0, 7); g.stroke(); g.fillStyle = dark; g.font = `800 ${v > 99 ? 58 : 76}px ${FONT}`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(v, 96, 101); })) }));
export const capMesh = v => { const m = mesh(capGeo(), capMat(v)); return m; };
/* Stacks of caps. set() says what should lie at a place; caps that are new slide in from `from`, the ones that are no longer there slide away to `to`. */
export class Caps {
  constructor(group, { calm = false } = {}) { this.g = group; this.calm = calm; this.by = new Map(); this.away = []; }
  begin() { for (const q of this.by.values()) q.keep = false; this.fresh = 0; }
  set(id, caps, x, z, { from, to, y = 0, wait = 0, tidy = true } = {}) {
    let q = this.by.get(id); if (!q) this.by.set(id, q = { list: [] }); q.keep = true; q.to = to; const list = tidy ? stack(caps) : caps;
    list.forEach((v, i) => { const c = q.list[i], a = i * 2.4 + x * 9, p = V(x + sin(a) * .0045, y + i * .0205, z + cos(a) * .0045); if (c && c.v === v) { if (c.goal.distanceTo(p) > .001) Object.assign(c, { start: c.m.position.clone(), goal: p, t: this.calm ? 9 : 0, wait: 0, high: .02 }); return; } if (c) this.#leave(c, to, i); const m = capMesh(v); m.rotation.y = a * 3; m.castShadow = i === 0 || i === list.length - 1; this.g.add(m); m.position.copy(this.calm ? p : from || p); m.visible = this.calm || !from; q.list[i] = { m, v, start: m.position.clone(), goal: p, t: this.calm || !from ? 9 : 0, wait: wait + this.fresh++ * .11, high: .14 }; });
    for (const c of q.list.splice(list.length)) this.#leave(c, to, 0);
  }
  #leave(c, to, i) { if (this.calm || !to) { c.m.removeFromParent(); return; } this.away.push({ ...c, start: c.m.position.clone(), goal: V(to.x + sin(i * 5) * .03, to.y ?? 0, to.z), t: 0, wait: i * .05, high: .05 }); }
  end() { for (const [id, q] of this.by) if (!q.keep) { q.list.forEach((c, i) => this.#leave(c, q.to, i)); this.by.delete(id); } }
  tick(dt) { const go = c => { if (c.wait > 0) { c.wait -= dt; return false; } c.m.visible = true; if (c.t >= 1) return true; c.t = min(1, c.t + dt / .5); const e = ease(c.t); c.m.position.lerpVectors(c.start, c.goal, e); c.m.position.y += sin(e * PI) * c.high; return c.t >= 1; }; for (const q of this.by.values()) q.list.forEach(go); this.away = this.away.filter(c => { if (!go(c)) return true; c.m.removeFromParent(); return false; }); }
}

/* ---------- cards ---------- */
const faceMat = c => once('casaFace' + c, () => std('#d2ccc0', .55, { map: texture(canvas(250, 358, (g, w, h) => paintCard(g, w, h, c))) }));
/* lay() says which card should lie where. New ones come out of the shoe face down; one whose value is known turns over when it lies still. slow: a card that decides something. */
export class Cards {
  constructor(group, { calm = false, shoe, tray, dealt = () => {}, turned = () => {} }) { Object.assign(this, { g: group, calm, shoe, tray, dealt, turned }); this.by = new Map(); this.away = []; }
  begin() { for (const q of this.by.values()) q.keep = false; }
  known(id) { const q = this.by.get(id); return !q || (q.c >= 0 && q.up >= 1); } // has it turned over, so its value may be told?
  has(id) { return this.by.has(id); }
  rename(a, b) { const q = this.by.get(a); if (q) { this.by.delete(a); this.by.set(b, q); } }
  lay(id, c, to, turn = 0, { scale = 1, slow = 0, high = 0 } = {}) {
    let q = this.by.get(id); if (!q) { const g = makeCard(null, CW, CH); g.position.copy(this.shoe); this.g.add(g); this.by.set(id, q = { g, c: -1, t: this.calm ? 1 : 0, turn: -.5, from: this.shoe.clone(), to: to.clone(), spin: -.5, size: 1, was: 1, look: 0, lift: 0, up: 0 }); this.dealt(to); }
    if (q.to.distanceTo(to) > .001) { q.from = q.g.position.clone(); q.spin = q.turn; q.was = q.size; q.t = this.calm ? 1 : 0; } q.to = to.clone(); q.goal = turn; q.scale = scale; q.keep = true; q.slow = slow; q.high = high; if (c >= 0 && q.c < 0) { q.c = c; q.g.children[0].material = faceMat(c); q.dur = q.hot || slow ? (slow === 3 ? 1.5 : 1) : .48; q.up = this.calm ? 1 : 0; } if (slow && c < 0) q.hot = true;
  }
  end() { for (const [id, q] of this.by) if (!q.keep) { this.by.delete(id); if (this.calm) { q.g.removeFromParent(); continue; } this.away.push(Object.assign(q, { from: q.g.position.clone(), to: this.tray.clone().add(V(0, this.away.length * .002, 0)), t: -this.away.length * .03, spin: q.turn, goal: .4, was: q.size, scale: .9, back: 1 })); } }
  tick(dt) {
    const step = q => { q.t = min(1, q.t + dt / .55); const e = ease(clamp(q.t, 0, 1)), still = q.t >= 1; q.turn = q.spin + (q.goal - q.spin) * e; q.size = q.was + (q.scale - q.was) * e; q.g.position.lerpVectors(q.from, q.to, e); if (q.c >= 0 && still && q.up < 1 && (q.up = min(1, q.up + dt / q.dur)) >= 1) this.turned(); if (q.back) q.up = max(0, q.up - dt / .4);
      // waiting for a card that decides: its near corner comes up a little, and goes down again
      const hot = still && q.c < 0 && q.slow === 2 && !this.calm; q.lift += ((hot ? .5 + .5 * sin(performance.now() / 520) : 0) - q.lift) * min(1, dt * 4); q.look += ((q.slow === 1 && q.c < 0 && still && !this.calm ? 1 : 0) - q.look) * min(1, dt * 3.2);
      const f = PI * (1 - ease(q.up)), tilt = q.lift * .2 - q.look * .42; q.g.scale.setScalar(q.size); q.g.rotation.set(0, q.turn, 0, 'YXZ'); q.g.rotateX(-PI / 2 - tilt); q.g.rotateY(f); q.g.position.y += sin(e * PI) * .07 + sin(f) * CW / 2 * q.size + abs(sin(tilt)) * CH / 2 * q.size; };
    for (const q of this.by.values()) step(q); this.away = this.away.filter(q => { step(q); if (q.t < 1) return true; q.g.removeFromParent(); return false; });
  }
}

/* ---------- on the table ---------- */
export function makeShoe(parent, x, z) { const g = new T.Group(); g.position.set(x, 0, z); g.rotation.y = -.42; parent.add(g); const w = new Weld(), d = MAT.dark(); w.box(d, .24, .02, .4, 0, .012, 0).box(d, .016, .15, .4, -.112, .08, 0).box(d, .016, .15, .4, .112, .08, 0).box(d, .24, .15, .016, 0, .08, -.192).box(MAT.brass(), .244, .012, .03, 0, .03, .19); for (let i = 0; i < 9; i++) w.box(MAT.paint(), .2, .004, .29, 0, .03 + i * .0115, -.03 + i * .0012, { c: i % 2 ? '#a69b88' : '#8f8574', edge: 0 }); w.box(d, .24, .014, .2, 0, .16, -.09, { r: [-.06, 0, 0] }); w.into(g); const top = makeCard(null, CW, CH); top.position.set(0, .138, .02); top.rotation.set(-PI / 2, 0, 0); top.rotateY(PI); g.add(top); return g; }
export function makeDiscards(parent, x, z) { const g = new T.Group(); g.position.set(x, 0, z); g.rotation.y = .42; parent.add(g); const w = new Weld(), d = MAT.dark(); w.box(d, .25, .02, .34, 0, .012, 0).box(d, .016, .1, .34, -.117, .06, 0).box(d, .016, .1, .34, .117, .06, 0).box(d, .25, .1, .016, 0, .06, -.162); for (let i = 0; i < 5; i++) w.box(MAT.paint(), .2, .005, .286, (i % 3 - 1) * .003, .026 + i * .006, .01, { r: [0, sin(i * 5) * .03, 0], c: '#8f8574', edge: 0 }); w.box(MAT.gloss(), .2, .003, .286, 0, .058, .012, { c: '#8d3b2c', edge: 0 }); w.into(g); return g; } // on top lies the cut card
export function makeRack(parent, x, z, wide = .86) { const g = new T.Group(); g.position.set(x, 0, z); parent.add(g); const w = new Weld(); w.box(MAT.dark(), wide, .03, .19, 0, .017, 0).box(MAT.brass(), wide + .012, .01, .02, 0, .034, .095).box(MAT.brass(), wide + .012, .01, .02, 0, .034, -.095); w.into(g); const n = Math.floor(wide / .14); for (let i = 0; i < n; i++) { const v = [5, 10, 20, 50, 100, 20][i % 6], m = new T.InstancedMesh(capGeo(), capMat(v), 7), M = new T.Matrix4(); for (let k = 0; k < 7; k++) { M.makeRotationFromEuler(new T.Euler(-1.15, 0, 0)).setPosition(0, .062, -.066 + k * .0205); m.setMatrixAt(k, M); } m.position.x = (i - (n - 1) / 2) * .138; m.castShadow = !paw(); m.receiveShadow = true; g.add(m); } return g; }
export const ring = (parent, r0 = .098, r1 = .112, color = '#ffd873') => { const g = new T.RingGeometry(r0, r1, 72); g.rotateX(-PI / 2); const m = new T.Mesh(g, new T.MeshBasicMaterial({ color: new T.Color(color).multiplyScalar(.82), transparent: true, opacity: 0, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -4 })); m.renderOrder = 2; parent.add(m); m.share = f => g.setDrawRange(0, Math.round(clamp(f, 0, 1) * 72) * 6); return m; };
export function printSpot(g, x, z, r = .105) { g.strokeStyle = '#e2c27a'; g.lineWidth = 5; g.beginPath(); g.arc(X(x), Z(z), r * PX, 0, 7); g.stroke(); g.globalAlpha = .45; g.lineWidth = 2; g.beginPath(); g.arc(X(x), Z(z), (r - .016) * PX, 0, 7); g.stroke(); g.globalAlpha = 1; }
export function printArc(g, text, cz, r, size, step, color = '#e8cb86') { g.fillStyle = color; g.font = `800 ${size}px ${FONT}`; g.textAlign = 'center'; g.textBaseline = 'alphabetic'; const w = [...text].map(c => g.measureText(c).width + step), all = w.reduce((a, b) => a + b, 0); let x = -all / 2; [...text].forEach((c, i) => { const a = (x + w[i] / 2) / (r * PX); x += w[i]; g.save(); g.translate(X(sin(a) * r), Z(cz + cos(a) * r)); g.rotate(-a); g.fillText(c, 0, 0); g.restore(); }); }

/* ---------- the dealer: hands that go where the work is ---------- */
export class Dealer {
  constructor(c, group) { this.c = c; this.g = group; this.jobs = []; this.t = 0; this.now = null; c.free = false; }
  do(name, to, s = .55) { if (this.jobs.length < 24) this.jobs.push({ name, to: to?.clone(), s }); }
  tick(dt, calm) {
    const c = this.c; if (!this.now && this.jobs.length) { this.now = this.jobs.shift(); this.t = 0; } const j = this.now, rest = { lx: .22, ly: .9, lz: .42, rx: -.22, ry: .9, rz: .42, curl: .3 }; if (!j || calm) { c.pose = calm ? null : c.gaze ? null : rest; this.now = null; return; }
    this.t += dt; const e = clamp(this.t / j.s, 0, 1), at = p => { const q = this.g.localToWorld(p.clone()); return c.root.worldToLocal(q); }; let p; const o = { ...rest };
    if (j.name === 'deal') { p = at(j.from || V(.72, .1, -.45)).lerp(at(j.to), ease(e)); o.lx = clamp(p.x, -.35, .62); o.ly = p.y + .06; o.lz = clamp(p.z, .3, .92); o.lean = .2 + .14 * e; o.twist = clamp(p.x * .4, -.3, .3); o.pitch = .3; o.yaw = clamp(Math.atan2(p.x, p.z) * .6, -.6, .6); }
    if (j.name === 'turn' || j.name === 'look') { p = at(j.to); o.rx = p.x - .05; o.ry = p.y + .06 + sin(e * PI) * .03; o.rz = clamp(p.z, .3, .9); o.lx = p.x + .16; o.ly = .9; o.lz = clamp(p.z - .1, .3, .8); o.lean = j.name === 'look' ? .5 * sin(e * PI) + .1 : .26; o.pitch = j.name === 'look' ? .5 : .32; }
    if (j.name === 'pay') { p = at(V(0, .06, -.6)).lerp(at(j.to), sin(e * PI)); o.rx = clamp(p.x, -.62, .35); o.ry = p.y + .05; o.rz = clamp(p.z, .3, .92); o.lean = .14 + .2 * sin(e * PI); o.pitch = .3; }
    if (j.name === 'nod') { o.pitch = .1 + .22 * abs(sin(e * PI * 2)); o.brow = .5; } c.pose = o; if (e >= 1) this.now = null;
  }
}
