// Heads and tails. Every animal uses the same building steps with its own proportions and markings.
import * as T from '../vendor/three.module.js';
import { canvas, texture, ellipse, strokes } from './art.js';
import { V, sin, cos, PI, min, max, abs, exp, sqrt, std, once, mesh, ball, fur, flat, furry, UP } from './kit.js';

const R = .235, X = 256, Y = 252;
const mix = (a, b, k) => '#' + [1, 3, 5].map(i => Math.round(parseInt(a.slice(i, i + 2), 16) * (1 - k) + parseInt(b.slice(i, i + 2), 16) * k).toString(16).padStart(2, '0')).join('');
const whole = (g, least) => { g.userData.whole = least; return g; };
// Iris and pupil in one smooth lens that lies just over the white. The picture is in its own colours, with two rings on the same spot wherever an edge has to stay sharp.
const lens = (k, R) => once('eyeLens' + k.iris + k.pupil + !!k.bar + R, () => {
  const N = 24, [a, b] = k.bar ? [.026, .0095] : [.0145 * k.pupil * 1.32, .0145 * max(1, k.pupil) * 1.32], C = new T.Color(), tone = (m, q) => mix(k.iris, m, q), ink = '#0a0809', rim = tone('#0c0806', .78), RING = [[-1, ink], [0, ink], [0, tone('#0c0806', .45)], [.1, tone('#ffe9bd', .3)], [.62, k.iris], [.84, tone('#0c0806', .3)], [.9, rim], [1, rim]], pos = [], nor = [], col = [], idx = [];
  RING.forEach(([t, c], r) => { for (let i = 0; i <= N; i++) { const f = i / N * PI * 2, x0 = cos(f) * a, y0 = sin(f) * b, x = t < 0 ? x0 * (1 + t) : x0 + (cos(f) * R - x0) * t, y = t < 0 ? y0 * (1 + t) : y0 + (sin(f) * R - y0) * t, q = min(1, (x * x + y * y) / (R * R)), z = sqrt(.0463 ** 2 - q * R * R), n = V(x, y, z).normalize(); pos.push(x, y, z + .0032 * (1 - q)); nor.push(n.x, n.y, n.z); const ray = t > 0 && t < .8 ? .9 + .2 * abs(sin(i * 2.7) * cos(i * 1.3)) : 1; C.set(c).multiplyScalar(ray * (t > 0 ? 1 - .38 * max(0, y / R) + .22 * max(0, -y / R) : 1)); col.push(C.r, C.g, C.b); if (r && i < N) { const e = r * (N + 1) + i, d = e - N - 1; idx.push(d, e, e + 1, d, e + 1, d + 1); } } });
  const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new T.Float32BufferAttribute(nor, 3)); g.setAttribute('color', new T.Float32BufferAttribute(col, 3)); g.setAttribute('uv', new T.Float32BufferAttribute(new Float32Array(pos.length / 3 * 2), 2)); g.setIndex(idx); return g;
});
// w: width, cheek: how far the cheeks puff out, top/bottom: height, mz: muzzle size, mp: muzzle position, hair: fur length
const KIND = {
  raccoon: { w: 1.04, cheek: .24, top: .9, bottom: .86, flat: .93, mz: [.098, .066, .115], mp: [-.062, .185], taper: .42, nose: [.034, .025, .024], hair: .034, eye: [.4, .1, .046], iris: '#a8682a', pupil: 1, whiskers: 3, gape: .5, paw: () => '#2b2625',
    pale: () => '#e9e2d5', dark: () => '#2a2424', snout: () => '#e9e2d5',
    paint(g) { for (const s of [-1, 1]) { ellipse(g, X + s * 78, Y - 42, 92, 26, s * .32, '#efe9dd', 5); ellipse(g, X + s * 120, Y + 62, 92, 46, s * .5, '#efe9dd', 8); ellipse(g, X + s * 74, Y + 6, 74, 37, s * .42, '#1f1b1c', 4); ellipse(g, X + s * 138, Y + 38, 46, 27, s * .7, '#1f1b1c', 7); } ellipse(g, X, Y + 46, 42, 44, 0, '#efe9dd', 6); ellipse(g, X, Y - 62, 13, 76, 0, '#332d2c', 5); } },
  siamese: { w: .93, cheek: .1, top: .9, bottom: .9, flat: .95, mz: [.074, .05, .07], mp: [-.07, .19], taper: .3, nose: [.02, .013, .013], hair: .014, eye: [.43, .08, .05], iris: '#4a9ee0', pupil: .5, whiskers: 4, gape: .45, paw: c => mix(c, '#3a2621', .86), noseColor: '#4a2a28',
    pale: c => c, dark: c => mix(c, '#3a2621', .9), snout: c => mix(c, '#3a2621', .8),
    paint(g, c) { const d = mix(c, '#3a2621', .86); ellipse(g, X, Y + 34, 96, 84, 0, mix(c, '#3a2621', .45), 26); ellipse(g, X, Y + 36, 66, 64, 0, d, 16); ellipse(g, X, Y - 26, 20, 48, 0, mix(c, '#3a2621', .7), 14); for (const s of [-1, 1]) ellipse(g, X + s * 66, Y - 6, 42, 28, s * -.25, d, 11); } },
  dachshund: { w: .9, cheek: .03, top: .88, bottom: .84, flat: .98, mz: [.07, .056, .2], mp: [-.05, .19], taper: .34, nose: [.032, .025, .026], hair: .009, eye: [.46, .16, .042], iris: '#5a3013', pupil: 1.15, whiskers: 0, gape: .32, floppy: true, paw: c => mix(c, '#c98a50', .55),
    pale: c => mix(c, '#d99a5c', .6), dark: c => mix(c, '#1a0f0a', .35), snout: c => mix(c, '#d99a5c', .3),
    paint(g, c) { const tan = mix(c, '#dba066', .7); ellipse(g, X, Y + 70, 120, 50, 0, tan, 18); for (const s of [-1, 1]) { ellipse(g, X + s * 62, Y - 58, 20, 14, s * .3, tan, 6); ellipse(g, X + s * 100, Y + 40, 50, 34, s * .4, tan, 16); } ellipse(g, X, Y - 60, 50, 70, 0, mix(c, '#1a0f0a', .28), 22); } },
  shihtzu: { w: 1.02, cheek: .16, top: .94, bottom: .92, flat: .92, mz: [.088, .058, .066], mp: [-.05, .19], taper: .2, nose: [.03, .02, .018], hair: .062, eye: [.42, .06, .052], iris: '#3a1f12', pupil: 1.25, whiskers: 0, gape: .42, floppy: true, long: true, paw: () => '#ece4d6',
    pale: () => '#f3ede1', dark: c => mix(c, '#2a1a12', .15), snout: () => '#f3ede1',
    paint(g, c) { g.fillStyle = '#f1eadd'; g.fillRect(0, 0, 1024, 512); for (const s of [-1, 1]) { ellipse(g, X + s * 112, Y - 20, 84, 104, s * .2, c, 14); ellipse(g, X + s * 64, Y + 2, 36, 32, 0, mix(c, '#2a1a12', .3), 10); } ellipse(g, X + 512, Y - 10, 190, 130, 0, c, 24); ellipse(g, X, Y - 80, 24, 90, 0, '#f6f0e4', 8); } },
  cat: { w: .96, cheek: .14, top: .9, bottom: .9, flat: .94, mz: [.078, .052, .066], mp: [-.07, .19], taper: .3, nose: [.02, .013, .013], hair: .022, eye: [.42, .08, .05], iris: '#8db63c', pupil: .5, whiskers: 4, gape: .45, slant: .18, paw: c => mix(c, '#fff4e4', .75), noseColor: '#c97a78',
    pale: c => mix(c, '#fff4e4', .85), dark: c => mix(c, '#24180f', .45), snout: c => mix(c, '#fff4e4', .85),
    paint(g, c) { const d = mix(c, '#24180f', .55), l = mix(c, '#fff4e4', .8); ellipse(g, X, Y + 56, 78, 58, 0, l, 12); for (let i = -2; i <= 2; i++) ellipse(g, X + i * 26, Y - 84 + Math.abs(i) * 7, 7, 44, i * -.12, d, 3); for (const s of [-1, 1]) { ellipse(g, X + s * 62, Y - 34, 30, 12, s * .2, l, 7); for (let i = 0; i < 3; i++) ellipse(g, X + s * (128 + i * 8), Y + i * 28, 52, 7, s * (.1 + i * .16), d, 3); for (let i = 0; i < 4; i++) ellipse(g, X + s * (200 + i * 40), Y - 30, 9, 100, 0, d, 5); } } },
  bear: { w: 1.03, cheek: .16, top: .92, bottom: .9, flat: .94, mz: [.092, .072, .1], mp: [-.058, .185], taper: .28, nose: [.038, .027, .024], hair: .036, eye: [.37, .13, .04], iris: '#4a2b14', pupil: 1.15, whiskers: 0, gape: .5, paw: c => mix(c, '#120c08', .5),
    pale: c => mix(c, '#e8c9a0', .5), dark: c => mix(c, '#120c08', .3), snout: c => mix(c, '#e8c9a0', .6),
    paint(g, c) { ellipse(g, X, Y + 44, 84, 66, 0, mix(c, '#e8c9a0', .35), 18); ellipse(g, X, Y - 66, 40, 60, 0, mix(c, '#120c08', .2), 18); } },
  goat: { w: .84, cheek: .02, top: .94, bottom: .9, flat: 1.02, mz: [.074, .066, .13], mp: [-.075, .185], taper: .22, nose: [.03, .016, .018], hair: .024, eye: [.6, .14, .044], iris: '#d9a62e', pupil: .55, bar: true, whiskers: 0, gape: .42, floppy: true, paw: () => '#3a302b', noseColor: '#6b4a48',
    pale: c => mix(c, '#fff8ec', .5), dark: c => mix(c, '#2a1d16', .55), snout: c => mix(c, '#fff8ec', .45),
    paint(g, c) { for (const s of [-1, 1]) ellipse(g, X + s * 78, Y - 6, 20, 74, s * -.2, mix(c, '#2a1d16', .55), 10); ellipse(g, X, Y - 30, 34, 96, 0, mix(c, '#fff8ec', .7), 14); } },
  croc: { w: .98, cheek: .06, top: .78, bottom: .82, flat: .92, mz: [.112, .046, .22], mp: [-.05, .17], taper: .26, nose: [.001, .001, .001], hair: 0, eye: [.4, .42, .044], iris: '#e0b422', pupil: .4, whiskers: 0, gape: .34, paw: c => c, scales: true,
    pale: c => mix(c, '#e6dfa6', .7), dark: c => mix(c, '#10200e', .4), snout: c => c,
    paint(g, c) { g.fillStyle = mix(c, '#e6dfa6', .55); g.filter = 'blur(12px)'; g.fillRect(0, Y + 62, 1024, 300); g.filter = 'none'; } },
  pigeon: { w: .82, cheek: .04, top: .96, bottom: .98, flat: .95, mz: [.044, .036, .15], mp: [-.045, .2], taper: .5, nose: [.026, .016, .02], hair: .014, eye: [.62, .14, .042], iris: '#e8752a', pupil: .95, whiskers: 0, gape: .3, beak: true, paw: c => mix(c, '#2a2f3a', .3),
    pale: c => mix(c, '#ffffff', .4), dark: c => mix(c, '#20242e', .35), snout: () => '#4a4448',
    paint(g, c) { for (let i = 0; i < 1024; i += 8) { const q = Math.sin(i / 40) * .5 + .5; g.fillStyle = q > .5 ? '#3f8f78cc' : '#8a5aa6cc'; g.fillRect(i, Y + 92 + q * 14, 9, 200); } g.filter = 'blur(8px)'; g.drawImage(g.canvas, 0, Y + 70, 1024, 512 - Y - 70, 0, Y + 70, 1024, 512 - Y - 70); g.filter = 'none'; } },
};

const base2 = (k, c) => once('ridge' + c, () => std(k.dark(c), .55));
export const HAIR = animal => KIND[animal].hair;
function shaper(k) { return p => { const y = p.y / R; p.x *= k.w + k.cheek * exp(-(((y + .3) / .42) ** 2)); p.y *= y > 0 ? k.top : k.bottom; if (p.z > 0) p.z *= k.flat; return p; }; }

// Hats that sit low on the head: upright ears and horns move to the side, under the brim, instead of poking through.
const LOW = hat => !['none', 'party', 'halo', 'headband', 'gumamela'].includes(hat);
export function buildHead(animal, color, h, hat = 'none') {
  const bare = hat === 'none', low = LOW(hat);
  const k = KIND[animal], shape = shaper(k), id = animal + color, on = (yaw, pitch, out = 0) => shape(V(sin(yaw) * cos(pitch), sin(pitch), cos(yaw) * cos(pitch)).multiplyScalar(R)).multiplyScalar(1 + out / R);
  const map = once('headMap' + id, () => texture(canvas(1024, 512, (g, w, H) => {
    g.fillStyle = color; g.fillRect(0, 0, w, H); if (animal === 'raccoon' || animal === 'dachshund') { const top = g.createLinearGradient(0, 0, 0, H); top.addColorStop(0, '#0007'); top.addColorStop(.45, '#0000'); top.addColorStop(1, '#fff3'); g.fillStyle = top; g.fillRect(0, 0, w, H); }
    k.paint(g, color); strokes(g, w, H, 15000, k.long ? 26 : 13, k.long ? 9 : k.hair > .02 ? 22 : 11, (x, y) => Math.atan2(y - Y + 40, x - X) * .6 + PI / 5);
  })));
  const geo = once('headGeo' + animal, () => { const g = new T.SphereGeometry(R, 56, 40), p = g.attributes.position, v = V(); for (let i = 0; i < p.count; i++) { shape(v.fromBufferAttribute(p, i)); p.setXYZ(i, v.x, v.y, v.z); } g.computeVertexNormals(); return g; });
  mesh(geo, furry(map), h); if (k.hair) fur(geo, map, k.hair, k.long ? [7, 3.2] : [9, 4.5], h);
  const pale = flat(k.pale(color)), dark = flat(k.dark(color)), base = flat(color), snout = flat(k.snout(color)), wet = once('wet', () => std('#0d0b0c', .16)), shine = once('shine', () => new T.MeshBasicMaterial({ color: '#fff' })), noseM = k.noseColor ? once('nose' + k.noseColor, () => std(k.noseColor, .3)) : wet;

  // muzzle, nose, mouth
  const [mx, my, mz] = k.mz, m = new T.Group(); m.position.set(0, ...k.mp); h.add(m); if (animal === 'dachshund') m.rotation.x = .1;
  const mg = once('muzzle' + animal, () => { const g = new T.SphereGeometry(1, 32, 24), p = g.attributes.position; for (let i = 0; i < p.count; i++) { const z = p.getZ(i), q = z > 0 ? 1 - k.taper * z : 1; p.setXYZ(i, p.getX(i) * mx * q, p.getY(i) * my * q + (z > 0 ? .012 * z : 0), z * mz); } g.computeVertexNormals(); return g; });
  const beak = k.beak && once('beakM', () => std('#6d6268', .35)); mesh(mg, k.beak ? beak : furry(snout), m); if (k.hair && !k.beak) fur(mg, snout, k.long ? .03 : min(.012, k.hair), [6, 4], m);
  if (k.beak) for (const s of [-1, 1]) mesh(ball(14), once('cere', () => std('#ece6e0', .8)), m, V(s * .013, .021, .03), [.021, .016, .03]);
  if (!k.beak && !k.scales) mesh(ball(), noseM, m, V(0, my * .52, mz * .97), k.nose); if (!k.beak && !k.scales) mesh(ball(10), shine, m, V(-.009, my * .52 + k.nose[1] * .68, mz * .97 + k.nose[2] * .62), [.006, .004, .003]);
  if (animal === 'siamese' || animal === 'cat') for (const s of [-1, 1]) { const puff = flat(k.snout(color)); mesh(ball(16), furry(puff), m, V(s * .026, -.006, mz * .72), [.034, .026, .026]); }
  const jaw = new T.Group(); jaw.position.set(0, -.019 * my / .066, -.03); jaw.scale.set(mx / .098, my / .066, mz / .115 * (['dachshund', 'croc'].includes(animal) ? .92 : 1)); m.add(jaw);
  mesh(ball(), k.beak ? beak : furry(animal === 'siamese' ? dark : pale), jaw, V(0, -.02, .052), [.053, .023, .06]); mesh(ball(16), once('mouth', () => std('#5a1c22', .6)), jaw, V(0, -.006, .05), [.046, .014, .06]); mesh(ball(12), once('tongue', () => std('#d8707a', .45)), jaw, V(0, .001, .055), [.028, .009, .042]);
  for (const s of [-1, 1]) {
    if (!k.beak) mesh(once('fang', () => new T.ConeGeometry(.007, .022, 8)), once('tooth', () => std('#f3ecd8', .3)), jaw, V(s * .03, .006, .092));
    for (let i = 0; i < k.whiskers; i++) mesh(once('whisk', () => new T.CylinderGeometry(.0007, .0014, .15, 4)), once('whiskM', () => std('#eee', .5)), m, V(s * (mx + .022), -.004 - i * .012, mz * .45), 1, [0, s * -.35, PI / 2 + s * (.2 - i * .16)]);
  }
  if (!k.beak && !k.scales && !k.long) { // the line under the nose, and the mouth
    const on3 = (x, y) => { let z = mz * .8; for (let i = 0; i < 4; i++) { const q = 1 - k.taper * max(0, z / mz); z = mz * sqrt(max(.02, 1 - (x / (mx * q)) ** 2 - (y / (my * q)) ** 2)); } return V(x, y + .012 * z / mz, z + (k.hair > .03 ? .005 : .002)); }, y0 = my * .22, y1 = -my * .3, w = mx * .52, ink = once('mouthline', () => std('#2a1a16', .85));
    mesh(once('philtrum' + animal, () => new T.TubeGeometry(new T.CatmullRomCurve3([y0, (y0 + y1) / 2, y1].map(y => on3(0, y))), 8, .0022, 5)), ink, m).castShadow = false; for (const s of [-1, 1]) mesh(once('mouthL' + animal + s, () => new T.TubeGeometry(new T.CatmullRomCurve3([0, .22, .5, .78, 1].map(t => on3(s * w * t, y1 - my * .2 * sin(PI * min(1, t * 1.25)) + my * .16 * t * t))), 16, .0024, 5)), ink, m).castShadow = false;
  }
  if (animal === 'goat') { // horns and a beard
    const horn = once('horn', () => { const path = new T.CatmullRomCurve3([[0, 0, 0], [.012, .09, -.02], [.04, .15, -.075], [.075, .165, -.14]].map(p => V(...p))), g = new T.TubeGeometry(path, 40, .027, 14), p = g.attributes.position, u = g.attributes.uv, c = V(), v = V(); for (let i = 0; i < p.count; i++) { const x = u.getX(i); path.getPointAt(x, c); v.fromBufferAttribute(p, i).sub(c).multiplyScalar((1 - x * .85) * (1 + .09 * sin(x * 75))).add(c); p.setXYZ(i, v.x, v.y, v.z); } g.computeVertexNormals(); return g; });
    for (const s of [-1, 1]) { const o = mesh(horn, once('hornM', () => std('#8f7a5c', .55, { side: T.DoubleSide })), h, low ? on(s * 1.5, .5, -.02) : on(s * .75, 1.02, -.012)); o.scale.set(s, 1, 1); if (low) { o.scale.multiplyScalar(.85); o.rotation.set(-.5, 0, s * -1.05); } }
    const tuft = once('goatee', () => { const g = new T.ConeGeometry(.026, .11, 12); g.rotateX(PI); g.translate(0, -.05, 0); return g; }), b = new T.Group(); b.position.set(0, -.035, .06); jaw.add(b); mesh(tuft, furry(pale), b); fur(tuft, pale, .02, [5, 3], b);
  }
  if (k.scales) { // teeth, nostrils, ridges
    for (const s of [-1, 1]) { for (let i = 0; i < 6; i++) mesh(once('crocT', () => { const g = new T.ConeGeometry(.0085, .026, 8); g.rotateX(PI); return g; }), once('tooth', () => std('#f3ecd8', .3)), m, V(s * (.1 - i * .0055 - (i > 4 ? .02 : 0)), -.022, .02 + i * .035)); mesh(ball(12), base2(k, color), m, V(s * .032, .042, .19), [.02, .015, .022]); mesh(ball(8), wet, m, V(s * .034, .052, .203), [.007, .006, .008]); }
    for (let i = 0; i < 16; i++) { const a = i / 16 * 7.1; mesh(once('bump', () => { const g = new T.ConeGeometry(.02, .02, 6); g.translate(0, .006, 0); return g; }), base2(k, color), h, on(sin(a * 2.4) * .5 + PI, .15 + (i % 5) * .22, 0)).quaternion.setFromUnitVectors(UP, on(sin(a * 2.4) * .5 + PI, .15 + (i % 5) * .22).normalize()); }
  }
  // eyes, lids, brows
  const eyes = [], lids = [], brows = [], ears = [], [ey, ep, er] = k.eye, browP = ep + .33;
  for (const s of [-1, 1]) {
    const e = new T.Group(); e.position.copy(on(s * ey, ep, -.012)); e.rotation.set(0, s * (k.beak ? .5 : .2), animal === 'siamese' ? s * .2 : s * (k.slant || 0)); h.add(e); e.scale.setScalar(er / .046); if (animal === 'siamese') e.scale.y *= .88;
    mesh(once('eyeball', () => whole(new T.SphereGeometry(1, 32, 20), 12)), once('white', () => std('#f4ecdc', .22)), e, null, .046); const look = new T.Group(); e.add(look); eyes.push(look);
    mesh(lens(k, .0265 * 1.09 * (animal !== 'raccoon' ? 1.4 : 1.26)), once('eyeLensM', () => std('#ffffff', .13, { vertexColors: true })), look).castShadow = false;
    mesh(once('liner', () => whole(new T.TorusGeometry(.0462, .0052, 5, 48), 20)), once('linerM', () => std('#1a1210', .7)), e, V(0, 0, .0125)).castShadow = false; mesh(once('eyeGlint', () => whole(new T.SphereGeometry(1, 14, 9), 7)), shine, e, V(.013, -.012, .0462), .0028).castShadow = false; mesh(once('eyeGlint', () => whole(new T.SphereGeometry(1, 14, 9), 7)), shine, e, V(-.012, .015, .0455), .0072);
    const lidG = once('lid', () => { const g = whole(new T.SphereGeometry(.0505, 24, 12, 0, PI * 2, 0, PI / 2), 10); g.userData.bald = true; return g; }); lids.push([mesh(lidG, furry(dark), e), mesh(lidG, furry(dark), e)]);
    brows.push(mesh(once('brow', () => new T.CapsuleGeometry(.011, .05, 4, 10)), k.scales ? base2(k, color) : furry(animal === 'siamese' ? dark : pale), h, on(s * ey, browP, k.hair * (k.long ? .35 : .6) + .003), animal === 'siamese' ? .7 : k.long ? [.8, .72, .8] : [.74, .92, .8], [0, s * .3, PI / 2]));
    const ear = EARS[animal](s, on, { h, base, pale, dark, k, color }); ears.push(ear);
    if (low && ['siamese', 'cat', 'raccoon', 'bear'].includes(animal)) { ear.position.copy(on(s * 1.3, .36, -.012)); ear.rotation.z = ear.userData.z = s * -1.12; ear.scale.multiplyScalar(.86); }
    if (animal === 'raccoon') for (let i = 0; i < 6; i++) { const tuft = mesh(once('tuft', () => { const g = new T.ConeGeometry(.032, .12, 8); g.translate(0, .05, 0); return g; }), furry(i % 2 ? base : pale), h, on(s * (1.12 + i * .11), -.18 - i * .1, -.01), 1 - i * .06); tuft.quaternion.setFromUnitVectors(UP, V(s, -.62 - i * .12, -.1).normalize()); }
  }
  let locks; if (animal === 'shihtzu') { // moustache and beard: many thin locks that fall to both sides, light at the tips
    const strand = (from, dir, len, r, sag, c) => { r *= 1.25; const N = 5, S = 3, pos = [], col = [], idx = [], C = new T.Color(), side = V().crossVectors(dir, V(0, 0, 1)).normalize(), up = V().crossVectors(side, dir).normalize(), p = V(); for (let j = 0; j <= N; j++) { const t = j / N, w = r * (.55 + .75 * sin(PI * min(1, t * 1.1 + .12))) * (1 - t ** 3); p.copy(from).addScaledVector(dir, len * t); p.y -= sag * t * t; p.z -= .03 * t * t; C.set(c).multiplyScalar(.74 + .3 * t); for (let i = 0; i < S; i++) { const q = i / S * PI * 2; pos.push(p.x + (side.x * cos(q) + up.x * sin(q) * .6) * w, p.y + (side.y * cos(q) + up.y * sin(q) * .6) * w, p.z + (side.z * cos(q) + up.z * sin(q) * .6) * w); col.push(C.r, C.g, C.b); if (j < N) { const n = (i + 1) % S, k0 = j * S; idx.push(k0 + i, k0 + i + S, k0 + n, k0 + n, k0 + i + S, k0 + n + S); } } } return { pos, col, idx }; };
    const weld = list => { const pos = [], col = [], idx = []; for (const g of list) { const b = pos.length / 3; pos.push(...g.pos); col.push(...g.col); idx.push(...g.idx.map(i => i + b)); } const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); g.setAttribute('color', new T.Float32BufferAttribute(col, 3)); g.setIndex(idx); g.computeVertexNormals(); return g; }, H = (i, j) => { const q = sin(i * 127.1 + j * 311.7) * 43758.5; return q - Math.floor(q); }, C = ['#f6f0e4', '#ece2cf', '#fbf6ec', '#e4d8c2'], hairM = once('lockM', () => std('#fff', .95, { vertexColors: true, side: T.DoubleSide }));
    locks = { strand, weld, H, C, hairM }; mesh(once('moustache', () => { const l = []; for (const s of [-1, 1]) for (let row = 0; row < 3; row++) for (let i = 0; i < 13; i++) { const t = (i + H(i, row)) / 13, x = .006 + .084 * t, z = mz * sqrt(max(.05, 1 - (x / (mx * 1.12)) ** 2)) * (1 - row * .06), d = V(s * (.18 + .8 * t + .12 * (H(i, row + 5) - .5)), -(1 - .42 * t), .34 - .5 * t).normalize(); l.push(strand(V(s * x, .02 - row * .017 - t * .012, z), d, (.055 + .022 * t) * (.8 + .4 * H(i, row + 9)), .0066, .03, C[(i + row) % 4])); } return weld(l); }), hairM, m);
    mesh(once('chinlocks', () => { const l = []; for (let i = 0; i < 26; i++) { const x = (H(i, 1) - .5) * .1; l.push(strand(V(x, -.03, .085 + .03 * H(i, 2) - abs(x) * .4), V(x * 3, -1, .16 * H(i, 3)).normalize(), .06 + .03 * H(i, 4), .006, .004, C[i % 4])); } return weld(l); }), hairM, jaw);
  }
  if (animal === 'shihtzu' && bare) { // a topknot with a bow, when there is no hat in the way
    const g = new T.Group(); g.position.set(0, .305, -.01); h.add(g); mesh(once('topknotS', () => { const l = []; for (let i = 0; i < 46; i++) { const a = i * 2.4, r = .012 + .012 * locks.H(i, 2), out = .15 + .75 * locks.H(i, 3); l.push(locks.strand(V(cos(a) * r, -.075, sin(a) * r), V(cos(a) * out, 1, sin(a) * out).normalize(), .1 + .05 * locks.H(i, 4), .009, .045 * out, locks.C[i % 4])); } return locks.weld(l); }), locks.hairM, g);
    const pink = once('ribbon', () => std('#c94f6d', .5)); mesh(ball(12), pink, g, V(0, -.062, .045), .014); for (const s of [-1, 1]) mesh(once('bowtie' + s, () => { const c = new T.ConeGeometry(.026, .05, 12); c.scale(1, 1, .5); c.rotateZ(s * PI / 2); c.translate(s * .03, 0, 0); return c; }), pink, g, V(0, -.062, .045));
  }
  const top = R * k.top; return { jaw, eyes, lids, brows, ears, browY: on(ey, browP, .02).y, floppy: !!k.floppy, gape: k.gape, paw: k.paw(color), fit: { y: top + (k.long ? .012 : 0), w: (k.w + (k.long ? .1 : 0)) / 1.04, id: animal, on, ep, floppy: !!k.floppy, hair: k.hair, eyes: [on(-ey, ep, 0), on(ey, ep, 0)], bridge: V(0, k.mp[0] + my * .9, k.mp[1] + (animal === 'dachshund' ? .03 : .012)), er } };
}

const bare = (s, on, { h }) => { const e = new T.Group(); e.userData.z = 0; h.add(e); return e; };
const EARS = {
  croc: bare, pigeon: bare, cat: (s, on, o) => EARS.siamese(s, on, { ...o, dark: o.base }),
  bear(s, on, o) { const e = EARS.raccoon(s, on, { ...o, pale: o.dark }); e.scale.set(.95, .8, 1.2); return e; },
  goat(s, on, { h, base }) { const e = flop(s, on(s * 1.3, .42, -.01), h, base, 'goatEar', [.045, .13, .018], .012, .95); return e; },
  raccoon(s, on, { h, base, pale, dark }) {
    const ear = new T.Group(); ear.position.copy(on(s * .98, .82, -.005)); ear.rotation.set(-.1, s * .35, s * -.5); ear.userData.z = s * -.5; h.add(ear);
    const g = once('ear', () => { const g = new T.SphereGeometry(1, 24, 18); g.scale(.078, .092, .03); g.translate(0, .05, 0); return g; }); mesh(g, furry(base), ear); fur(g, base, .02, [5, 4], ear); mesh(ball(), furry(pale), ear, V(0, .053, .018), [.057, .07, .022]); mesh(ball(), furry(dark), ear, V(0, .045, .029), [.036, .05, .016]); return ear;
  },
  siamese(s, on, { h, dark }) {
    const ear = new T.Group(); ear.position.copy(on(s * .86, .72, -.03)); ear.rotation.set(-.08, s * .42, s * -.42); ear.userData.z = s * -.42; h.add(ear);
    const cone = (r, ht, d) => { const g = new T.ConeGeometry(r, ht, 28, 8), p = g.attributes.position; g.translate(0, ht / 2, 0); for (let i = 0; i < p.count; i++) { const y = p.getY(i) / ht; p.setXYZ(i, p.getX(i) * (1 + .5 * sin(y * PI)), p.getY(i), p.getZ(i) * d - (p.getZ(i) > 0 ? .02 * sin(y * PI) : 0)); } g.computeVertexNormals(); return g; };
    const g = once('catEar', () => cone(.082, .185, .42)); mesh(g, furry(dark), ear); fur(g, dark, .008, [5, 4], ear); mesh(once('catEarIn', () => cone(.055, .135, .3)), once('catPink', () => std('#8a5a58', .9)), ear, V(0, .014, .017)); return ear;
  },
  dachshund(s, on, { h, dark }) { return flop(s, on(s * 1.25, .5, -.01), h, dark, 'dachEar', [.07, .15, .02], .01, .16); },
  shihtzu(s, on, { h, base }) { return flop(s, on(s * 1.2, .55, .01), h, base, 'shihEar', [.075, .165, .04], .05, .2); },
};
function flop(s, at, h, map, id, size, hair, z) { // an ear that hangs, wider towards the bottom
  const ear = new T.Group(); ear.position.copy(at); ear.rotation.set(.08, s * .25, s * z); ear.userData.z = s * z; h.add(ear);
  const g = once(id, () => { const g = new T.SphereGeometry(1, 26, 22), p = g.attributes.position; for (let i = 0; i < p.count; i++) { const y = p.getY(i), q = y > 0 ? 1 - y * .42 : 1; p.setXYZ(i, p.getX(i) * size[2] + (1 - y) * .012, p.getY(i) * size[1] - size[1] * .82, p.getZ(i) * size[0] * q); } g.computeVertexNormals(); return g; });
  const side = new T.Group(); side.scale.x = s; ear.add(side); const m = furry(map); mesh(g, once('two' + m.uuid, () => { const c = m.clone(); c.side = T.DoubleSide; return c; }), side); if (s > 0) fur(g, map, hair, [6, 5], side); else { const mirror = once(id + 'M', () => { const c = g.clone(); c.scale(-1, 1, 1); const x = c.index.array; for (let i = 0; i < x.length; i += 3) [x[i], x[i + 1]] = [x[i + 1], x[i]]; return c; }); fur(mirror, map, hair, [6, 5], ear); }
  return ear;
}

const TAILS = {
  cat: { pts: [[-.08, .06, -.2], [-.32, .0, -.34], [-.48, .16, -.36], [-.42, .42, -.34], [-.52, .62, -.3]], r: .03, hair: .022 },
  bear: { pts: [[-.02, .08, -.22], [-.04, .1, -.28], [-.05, .13, -.31]], r: .05, hair: .035 },
  goat: { pts: [[-.02, .12, -.22], [-.04, .17, -.28], [-.05, .24, -.29]], r: .028, hair: .03 },
  croc: { pts: [[-.08, .04, -.18], [-.32, -.1, -.34], [-.56, -.12, -.3], [-.78, .02, -.24]], r: .085, hair: 0, thin: true },
  pigeon: { pts: [[0, .08, -.2], [-.05, .02, -.34], [-.1, -.05, -.46]], r: .055, hair: .01 },
  raccoon: { pts: [[-.1, .1, -.2], [-.3, .02, -.34], [-.47, .14, -.36], [-.5, .36, -.3], [-.42, .52, -.27]], r: .062, hair: .04, fat: true },
  siamese: { pts: [[-.08, .06, -.2], [-.32, .0, -.34], [-.48, .16, -.36], [-.42, .42, -.34], [-.52, .62, -.3]], r: .024, hair: .01 },
  dachshund: { pts: [[-.08, .06, -.2], [-.26, .02, -.32], [-.42, .12, -.34], [-.52, .32, -.32]], r: .024, hair: .007, thin: true },
  shihtzu: { pts: [[-.06, .08, -.22], [-.22, .16, -.36], [-.34, .34, -.36], [-.28, .48, -.3], [-.16, .44, -.27]], r: .036, hair: .075 },
};
export function buildTail(animal, color) {
  const t = TAILS[animal], out = new T.Group(), k = KIND[animal];
  const g = once('tail' + animal, () => { const path = new T.CatmullRomCurve3(t.pts.map(p => V(...p))), g = new T.TubeGeometry(path, 40, t.r, 16), p = g.attributes.position, u = g.attributes.uv, c = V(), v = V(); for (let i = 0; i < p.count; i++) { const x = u.getX(i); path.getPointAt(x, c); const q = (t.fat ? .6 + .75 * sin(PI * min(1, x * .8 + .12)) : t.thin ? 1.25 - x * .7 : 1) * (x > .92 ? max(.05, (1 - x) / .08) : 1); v.fromBufferAttribute(p, i).sub(c).multiplyScalar(q).add(c); p.setXYZ(i, v.x, v.y, v.z); } g.computeVertexNormals(); return g; });
  const map = once('tailMap' + animal + color, () => texture(canvas(512, 128, (c, w, h) => { c.fillStyle = animal === 'siamese' ? k.dark(color) : color; c.fillRect(0, 0, w, h); if (animal === 'cat') { c.fillStyle = k.dark(color); for (let i = 0; i < 9; i++) c.fillRect(30 + i * 56, 0, 18, h); } if (animal === 'raccoon') { c.filter = 'blur(5px)'; c.fillStyle = '#221d1d'; for (let i = 0; i < 6; i++) c.fillRect(60 + i * 84, -9, 38, h + 18); c.filter = 'none'; } if (animal === 'shihtzu') { c.fillStyle = '#f3ede1'; c.fillRect(230, 0, 300, h); } strokes(c, w, h, 4000, 14, 18, () => 0); })));
  mesh(g, furry(map), out); if (t.hair) fur(g, map, t.hair, [9, 3], out); return out;
}
