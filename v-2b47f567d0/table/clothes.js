// Traditional and everyday Filipino clothes, cut to the same turned body as the suit in character.js. Every pattern here is our own, simple stripes and diamonds: no copies of a community's ritual cloth.
// CLOTHES[outfit](o) dresses o.chest. It may return sleeves (materials for the arms), legs (materials for somebody on their feet) and lower (a skirt or a loincloth, only seen standing).
import * as T from '../vendor/three.module.js';
import { texture, canvas, weave } from './art.js';
import { V, sin, cos, PI, min, max, abs, std, once, mesh, ball, fur, flat, furry, fuse, place } from './kit.js';
import { patch, skin, girth, PROFILE, DEEP } from './character.js';
import { HAIR } from './animals.js';
import { relief } from './look.js';

const D = { side: T.DoubleSide }, tone = (c, k, to = '#ffffff') => '#' + new T.Color(c).lerp(new T.Color(to), k).getHexString();
const tie = 'tie'; export const isTie = n => n === tie || n === 'bow';
// Cloth in stripes with a row of diamonds. up: the stripes run up and down.
const woven = (c, up) => canvas(256, 256, (g, w, h) => {
  g.fillStyle = c; g.fillRect(0, 0, w, h); if (up) { g.translate(w, 0); g.rotate(PI / 2); } const dark = '#1d1a1e', light = '#f2e8d2', gold = '#e2a93a', deep = tone(c, .45, '#120c10');
  for (const [y, t, k] of [[0, 14, dark], [14, 5, light], [24, 5, gold], [36, 40, deep], [82, 5, gold], [92, 5, light], [97, 12, dark], [128, 4, light], [150, 26, deep], [196, 4, gold], [214, 8, dark], [222, 4, light]]) { g.fillStyle = k; g.fillRect(0, y, w, t); }
  g.fillStyle = light; for (let x = 16; x < w; x += 32) { g.beginPath(); g.moveTo(x, 42); g.lineTo(x + 12, 56); g.lineTo(x, 70); g.lineTo(x - 12, 56); g.fill(); } g.fillStyle = gold; for (let x = 0; x < w; x += 32) { g.beginPath(); g.moveTo(x, 50); g.lineTo(x + 5, 56); g.lineTo(x, 62); g.lineTo(x - 5, 56); g.fill(); }
  g.fillStyle = '#00000016'; for (let y = 0; y < h; y += 4) g.fillRect(0, y, w, 1); for (let x = 0; x < w; x += 4) g.fillRect(x, 0, 1, h);
});
const plaid = c => canvas(256, 256, (g, w, h) => { g.fillStyle = c; g.fillRect(0, 0, w, h); const deep = tone(c, .5, '#160c12'); g.globalAlpha = .6; for (const d of [0, 1]) for (const [a, t, k] of [[10, 34, deep], [70, 6, '#f3e6c8'], [120, 22, '#e2a93a'], [180, 6, '#f3e6c8'], [206, 26, deep]]) { g.fillStyle = k; d ? g.fillRect(a, 0, t, h) : g.fillRect(0, a, w, t); } g.globalAlpha = 1; });
const cloth = (id, draw, repeat, rough = .92, bump = .9) => once(id, () => { const c = draw(); return std('#fff', rough, { map: texture(c, { repeat }), ...relief(c, { bump, vary: .25, smudge: .2, repeat }), ...D }); }); // threads you can see when the light comes from the side
const plain = (c, repeat = [5, 3]) => cloth('plain' + c, () => weave(c), repeat);
const ring = (id, y0, y1, out, flare = 0) => once('ring' + id, () => { const pts = []; for (let i = 0; i <= 14; i++) { const y = y0 + (y1 - y0) * i / 14; pts.push(new T.Vector2(girth(max(.02, y)) + out + flare * (1 - i / 14), y)); } const g = new T.LatheGeometry(pts, 40); g.scale(1, 1, DEEP); g.computeVertexNormals(); return g; });
const torso = () => once('torsoC', () => { const g = new T.LatheGeometry(PROFILE.map(([y, r]) => new T.Vector2(r, y)), 36); g.scale(1, 1, DEEP); g.computeVertexNormals(); return g; });
// The animal's own fur, with a lighter belly
function bare(o, thin) {
  const map = once('ownFur' + o.animal + o.fur, () => texture(canvas(512, 256, (g, w, h) => { g.drawImage(flat(o.fur).image, 0, 0, w, h); g.filter = 'blur(12px)'; g.fillStyle = tone(o.fur, .5, '#fff1dc'); for (const x of [0, w]) { g.beginPath(); g.ellipse(x, h * .52, 62, 104, 0, 0, 7); g.fill(); } g.filter = 'none'; }))), hair = HAIR(o.animal);
  mesh(torso(), furry(map), o.chest); if (hair && !thin) fur(torso(), map, min(.02, max(.01, hair)), [9, 5], o.chest); return furry(flat(o.fur));
}
const shoulders = (o, m, r = 1) => { for (const s of [-1, 1]) mesh(ball(20), m, o.chest, V(s * .185, .462, 0), [.094 * r, .09 * r, .094 * r]); };
const band = (o, m, r = .118, t = .016, y = .565) => mesh(once('nb' + r + t, () => new T.TorusGeometry(r, t, 10, 32).rotateX(PI / 2).scale(1, 1, DEEP)), m, o.chest, V(0, y, 0));
const collar = (o, m) => { for (const s of [-1, 1]) mesh(once('cC' + s, () => patch(.548, .628, t => s * .55 - .46, t => s * .55 + .46, .03, 8, 5)), m, o.chest); };
const buttons = (o, ys, c = '#e9dcc0') => { for (const y of ys) mesh(ball(10), once('btn' + c, () => std(c, .35)), o.chest, skin(0, y, .017), [.0095, .0095, .006]); };
const skirt = (id, foot, r0, r1, fold = 0) => once('skirt' + id, () => { const n = 72, m = 10, pos = [], uv = [], idx = []; for (let j = 0; j <= m; j++) for (let i = 0; i <= n; i++) { const t = j / m, a = i / n * PI * 2, y = .1 + (foot - .1) * t, r = (.268 + (r0 - .268) * min(1, t * 3) + (r1 - r0) * t) * (1 + fold * t * sin(a * 11)); pos.push(sin(a) * r, y, cos(a) * r * (DEEP + (.95 - DEEP) * t)); uv.push(i / n, 1 - t); if (i < n && j < m) { const k = j * (n + 1) + i; idx.push(k, k + n + 1, k + 1, k + 1, k + n + 1, k + n + 2); } } const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new T.Float32BufferAttribute(uv, 2)); g.setIndex(idx); g.computeVertexNormals(); return g; });
// A cloth that hangs in front (s 1) or at the back (s -1)
const flap = (s, w, y0, y1) => once(`flap${s},${w},${y1}`, () => { const g = new T.PlaneGeometry(1, 1, 8, 10), p = g.attributes.position; for (let i = 0; i < p.count; i++) { const u = p.getX(i), t = .5 - p.getY(i), y = y0 + (y1 - y0) * t; p.setXYZ(i, u * w * (1 - .06 * t) * s, y, s * (.262 + .014 * sin(t * PI) + .006 * sin(u * 9)) - s * u * u * .1); } g.computeVertexNormals(); return g; });

const lace = (c, k) => canvas(256, 512, (g, w, h) => { g.fillStyle = c; g.fillRect(0, 0, w, h); g.strokeStyle = g.fillStyle = k; g.lineWidth = 4; for (const x of [44, w - 44]) for (let y = 26; y < h; y += 58) { g.beginPath(); for (let i = 0; i <= 12; i++) { const t = i / 12; g.lineTo(x + sin(t * PI * 2) * 16, y - 29 + t * 58); } g.stroke(); for (const q of [-1, 1]) { g.beginPath(); g.ellipse(x + q * 20, y + q * 12, 12, 6, q * .7, 0, 7); g.fill(); } g.beginPath(); g.arc(x, y, 6, 0, 7); g.fill(); } g.lineWidth = 2; for (const x of [80, w - 80, 14, w - 14]) { g.beginPath(); g.moveTo(x, 0); g.lineTo(x, h); g.stroke(); } });
const vine = (c, k) => canvas(256, 128, (g, w, h) => { g.fillStyle = c; g.fillRect(0, 0, w, h); g.strokeStyle = g.fillStyle = k; g.lineWidth = 5; g.beginPath(); for (let i = 0; i <= 32; i++) g.lineTo(i / 32 * w, h / 2 + sin(i / 32 * PI * 2) * 22); g.stroke(); for (const [x, y] of [[64, 96], [192, 32]]) for (let i = 0; i < 6; i++) { g.beginPath(); g.ellipse(x + cos(i * PI / 3) * 13, y + sin(i * PI / 3) * 13, 9, 6, i * PI / 3, 0, 7); g.fill(); } for (const [x, y, a] of [[24, 40, .8], [104, 60, -.8], [152, 84, .8], [232, 78, -.8]]) { g.beginPath(); g.ellipse(x, y, 15, 7, a, 0, 7); g.fill(); } g.fillRect(0, 2, w, 5); g.fillRect(0, h - 7, w, 5); });
const knit = c => canvas(256, 256, (g, w, h) => { g.fillStyle = c; g.fillRect(0, 0, w, h); g.lineCap = 'round'; for (let y = -8; y < h + 8; y += 16) for (let x = 0; x < w; x += 16) for (const [d, k, q] of [[1.5, tone(c, .3, '#000000'), 7], [0, tone(c, .14), 5]]) { g.strokeStyle = k; g.lineWidth = q; g.beginPath(); g.moveTo(x + 2, y + d); g.lineTo(x + 8, y + 10 + d); g.lineTo(x + 14, y + d); g.stroke(); } });

export const CLOTHES = {
  barong(o) { // see-through cream cloth over a white undershirt, embroidered down the front
    const cream = plain('#eee3c8', [7, 4]), front = cloth('lace' + o.c, () => lace('#f3ead4', tone(o.c, .25, '#8a7340')), [1, 1]); mesh(torso(), cream, o.chest); shoulders(o, cream); mesh(once('brF', () => patch(.03, .56, () => -.52, () => .52, .01)), front, o.chest); mesh(once('brP', () => patch(.05, .56, () => -.07, () => .07, .014, 4)), cream, o.chest); collar(o, cream); buttons(o, [.14, .24, .34, .44]);
    return { sleeves: { all: cream, cuff: cream }, legs: { thigh: std2('#26242b') } };
  },
  kamisa(o) { // camisa de chino: thin cotton, no collar, a short row of buttons
    const c = plain(tone(o.c, .62, '#f3e4c4'), [6, 4]); mesh(torso(), c, o.chest); shoulders(o, c); band(o, c, .116, .014); mesh(once('kmP', () => patch(.27, .565, () => -.085, () => .085, .011, 4)), c, o.chest); buttons(o, [.33, .42, .51], '#8a6a44'); return { sleeves: { all: c, cuff: c }, legs: { thigh: std2(tone(o.c, .35, '#1c1412')) } };
  },
  bahag(o) { // the woven loincloth of the Cordillera, wound around the waist with its two ends hanging down
    const f = bare(o), belt = cloth('belt' + o.c, () => woven(o.c), [3, .5]), hang = cloth('hang' + o.c, () => woven(o.c, true), [1, 1]); mesh(ring('bh', .0, .115, .026), belt, o.chest); mesh(ring('bh2', .035, .08, .036), belt, o.chest);
    const l = new T.Group(); mesh(flap(1, .2, .07, -.27), hang, l); mesh(flap(-1, .2, .07, -.24), hang, l); const tip = once('fringe' + o.c, () => std(o.c, .95)); for (const [s, y] of [[1, -.27], [-1, -.24]]) for (let i = 0; i < 9; i++) mesh(once('fringeG', () => new T.CylinderGeometry(.005, .007, .034, 6)), tip, l, V((i - 4) * .021, y - .015, s * (.262 - ((i - 4) * .021 / .2) ** 2 * .1)));
    return { sleeves: { all: f, cuff: null }, legs: { thigh: f, shin: f, foot: furry(flat(tone(o.fur, .35, '#1c1412'))), hips: hang }, lower: l };
  },
  vest(o) { // an open woven vest over a white shirt, with a sash
    const white = plain('#f1ebdd'), v = cloth('vest' + o.c, () => woven(o.c), [3, 1.6]); mesh(torso(), white, o.chest); shoulders(o, white); band(o, white, .116, .014); for (const s of [-1, 1]) { mesh(once('vsF' + s, () => patch(.06, .57, t => (s < 0 ? -PI : .22 + .1 * t), t => (s < 0 ? -.22 - .1 * t : PI), .02, 22)), v, o.chest); mesh(once('vsE' + s, () => patch(.06, .57, t => s * (.24 + .1 * t) - .035, t => s * (.24 + .1 * t) + .035, .025, 3)), once('vsEm', () => std('#1d1a1e', .9, D)), o.chest); mesh(ball(20), v, o.chest, V(s * .172, .478, 0), [.09, .086, .094]); }
    mesh(ring('sash', .02, .095, .028), cloth('belt' + tone(o.c, .3, '#e2a93a'), () => woven(tone(o.c, .3, '#e2a93a')), [3, .5]), o.chest); return { sleeves: { all: white, cuff: white }, legs: { thigh: std2('#2b2628') } };
  },
  malong(o) { // a wide tube of cloth, folded over at the chest
    const shirt = plain(tone(o.c, .86, '#fff6e2')), m = cloth('malong' + o.c, () => woven(o.c), [3, 1.5]); mesh(torso(), shirt, o.chest); shoulders(o, shirt); band(o, shirt, .116, .014); mesh(ring('ml', .02, .42, .018), m, o.chest); mesh(ring('ml2', .375, .425, .03), once('mlE' + o.c, () => std(tone(o.c, .4, '#1c1412'), .9, D)), o.chest);
    const l = new T.Group(); mesh(skirt('ml', -.32, .29, .27, .012), m, l); return { sleeves: { all: shirt, cuff: shirt }, legs: { thigh: m }, lower: l };
  },
  terno(o) { // one long gown with the tall butterfly sleeves
    const c = plain(tone(o.c, .12), [4, 3]), trim = cloth('ternoL' + o.c, () => vine(tone(o.c, .3), tone(o.c, .85, '#fff0cf')), [5, 1]), f = furry(flat(o.fur)); mesh(torso(), c, o.chest); mesh(ring('tn', .3, .5, .009), trim, o.chest); band(o, trim, .13, .012, .552); mesh(ring('tnB', .055, .1, .012), once('ternoS' + o.c, () => std(tone(o.c, .72, '#fff0cf'), .5, D)), o.chest);
    for (const s of [-1, 1]) mesh(once('butterfly' + s, () => { const n = 40, m = 8, pos = [], uv = [], idx = []; for (let j = 0; j <= m; j++) for (let i = 0; i <= n; i++) { const t = j / m, a = i / n * PI * 1.24 - .12 * PI, k = 1 + .035 * t * cos(a * 26); pos.push(s * (.13 + .15 * t + .02 * sin(a)), .45 + sin(a) * (.08 + .085 * sin(t * 1.9)) * k, cos(a) * (.088 + .04 * t) * k); uv.push(i / n, t); if (i < n && j < m) { const q = j * (n + 1) + i; idx.push(...(s > 0 ? [q, q + 1, q + n + 1, q + 1, q + n + 2, q + n + 1] : [q, q + n + 1, q + 1, q + 1, q + n + 1, q + n + 2])); } } const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new T.Float32BufferAttribute(uv, 2)); g.setIndex(idx); g.computeVertexNormals(); return g; }), trim, o.chest);
    const l = new T.Group(); mesh(skirt('tn', -.36, .3, .37, .03), c, l); mesh(once('hemTn', () => { const g = new T.CylinderGeometry(.35, .37, .07, 72, 1, true); g.scale(1, 1, .95); return g; }), trim, l, V(0, -.32, 0), 1.02); return { sleeves: { all: f, cuff: null }, legs: { thigh: c }, lower: l };
  },
  saya(o) { // baro't saya: a thin blouse with wide sleeves, a folded shawl and a long checked skirt
    const cream = plain('#f1e7d0', [7, 4]), l1 = cloth('sayaL', () => lace('#f3ead4', '#c9a56a'), [2, 1]), sk = cloth('saya' + o.c, () => plaid(o.c), [5, 1.4]); mesh(torso(), cream, o.chest); shoulders(o, cream, 1.08); for (const s of [-1, 1]) mesh(once('panyo' + s, () => patch(.33, .585, t => s * (.02 + .5 * t) - (s < 0 ? .95 * t + .1 : .04), t => s * (.02 + .5 * t) + (s > 0 ? .95 * t + .1 : .04), .026, 12)), l1, o.chest); mesh(once('panyoB', () => patch(.4, .59, t => PI - 1.9 * t - .1, t => PI + 1.9 * t + .1, .026, 24)), l1, o.chest); mesh(ball(12), once('brass', () => std('#b98d3e', .3, { metalness: .8 })), o.chest, skin(0, .345, .036), [.018, .018, .01]); mesh(ring('sy', .0, .12, .016), sk, o.chest);
    const l = new T.Group(); mesh(skirt('sy', -.36, .3, .35, .025), sk, l); return { sleeves: { all: cream, cuff: l1, bell: true }, legs: { thigh: sk }, lower: l };
  },
  sando(o) { // the white undershirt of every hot afternoon
    const f = bare(o, true), w = plain('#f4f1ea', [7, 4]), edge = once('sandoE' + o.c, () => std(o.c, .85, D)); mesh(ring('sd', .0, .36, .012), w, o.chest); mesh(once('sdF', () => patch(.35, .47, t => -.86 + .3 * t, t => .86 - .3 * t, .013, 16)), w, o.chest); mesh(once('sdB', () => patch(.35, .5, t => PI - .9 + .3 * t, t => PI + .9 - .3 * t, .013, 16)), w, o.chest);
    for (const s of [-1, 1]) for (const q of [0, 1]) mesh(once('sdS' + s + q, () => patch(.45, .59, t => (q ? PI : 0) + (q ? -s : s) * (.55 + .35 * t) - .15, t => (q ? PI : 0) + (q ? -s : s) * (.55 + .35 * t) + .15, .016, 5)), w, o.chest); mesh(ring('sdH', .0, .022, .018), edge, o.chest); return { sleeves: { all: f, cuff: null }, legs: { thigh: std2(tone(o.c, .25, '#1c1412')), shin: f } };
  },
  sweater(o) { // a thick knitted sweater from the cold hills, with a strawberry
    const k = cloth('knit' + o.c, () => knit(o.c), [3.4, 2.4], 1), rib = once('rib' + o.c, () => std(tone(o.c, .25, '#1c1412'), 1)); mesh(torso(), k, o.chest); mesh(ring('sw', .0, .45, .012), k, o.chest); shoulders(o, k, 1.08); band(o, rib, .118, .032, .575); mesh(ring('swH', -.01, .05, .022), rib, o.chest);
    const s = once('berryT' + o.c, () => std('#fff', 1, { map: texture(canvas(256, 256, (g, w, h) => { g.drawImage(knit(o.c), 0, 0); const dot = (x, y, c) => { g.fillStyle = c; g.fillRect(x * 16 + 1, y * 16 + 1, 14, 14); }; ['...ggg.g...', '....gggg...', '..rgrgrgr..', '.rrrrrrrrr.', '.ryrrryrrr.', '.rrrryrrrr.', '..rrrrrry..', '..ryrrrrr..', '...rrryr...', '....rrr....', '.....r.....'].forEach((l, y) => [...l].forEach((q, x) => { if (q !== '.') dot(x + 2.5, y + 2.5, { r: '#d8303a', g: '#3f8f45', y: '#ffe08a' }[q]); })); })), ...D })); mesh(once('berryG', () => patch(.17, .43, () => -.46, () => .46, .016)), s, o.chest); return { sleeves: { all: k, cuff: rib }, legs: { thigh: std2('#33415c') } };
  },
};
const std2 = c => once('trouser' + c, () => std(c, .9));

/* ---------- around the neck: goes with every outfit but the ones that bring their own ---------- */
const loop = (n, back, drop, out, at) => { for (let i = 0; i < n; i++) { const a = i / n * PI * 2, k = ((1 + cos(a)) / 2) ** 1.5; at(skin(a, back - drop * k, out), a, i); } };
const beads = (id, rows) => once(id, () => { const parts = []; for (const [n, drop, r, cs] of rows) loop(n, .565, drop, .024 + r * .5, (p, a, i) => parts.push({ g: ball(8), m: place(p.x, p.y, p.z, r), c: cs[i % cs.length] })); return fuse(parts); });
const painted = () => once('paintedM', () => std('#fff', .45, { vertexColors: true }));
export const NECK = {
  beads(o) { mesh(beads('beadsG', [[46, .07, .0105, ['#c8371f', '#c8371f', '#c8371f', '#1d1a1e', '#f2e8d2']], [52, .115, .0105, ['#e2a93a', '#c8371f', '#c8371f', '#1d1a1e']], [58, .165, .0115, ['#c8371f', '#f2e8d2', '#1d1a1e', '#c8371f', '#c8371f', '#c8371f']]]), painted(), o.chest); },
  sampaguita(o) { mesh(once('sampG', () => { const parts = []; loop(58, .565, .2, .03, (p, a, i) => { for (const q of [-1, 1]) parts.push({ g: ball(8), m: place(p.x + q * .006 * cos(a), p.y + q * .006, p.z, [.0125, .0105, .0125]), c: i % 2 ? '#fffdf2' : '#f1f0dc' }); }); const e = skin(0, .35, .036); for (let i = 0; i < 4; i++) parts.push({ g: ball(8), m: place(e.x, e.y - i * .022, e.z, .015 - i * .0015), c: i ? '#fffdf2' : '#5f8f4a' }); return fuse(parts); }), painted(), o.chest); },
  panyo(o) { const m = cloth('panyoR', () => canvas(128, 128, (g, w, h) => { g.fillStyle = '#b8261f'; g.fillRect(0, 0, w, h); g.fillStyle = '#f5e7cc'; for (let y = 8; y < h; y += 21) for (let x = (y % 42 > 20 ? 16 : 5); x < w; x += 21) { g.beginPath(); g.arc(x, y, 3.4, 0, 7); g.fill(); } }), [3, 1], .85); mesh(once('pnR', () => new T.TorusGeometry(.128, .024, 10, 36).rotateX(PI / 2).scale(1, .9, .9)), m, o.chest, V(0, .562, .004), 1, [.12, 0, 0]); mesh(ball(14), m, o.chest, skin(0, .52, .036), [.024, .022, .018]); for (const s of [-1, 1]) mesh(once('pnE' + s, () => patch(.4, .52, t => s * .22 * (1 - t) - .16 * (1 - t) ** .5 * (t < .02 ? .3 : 1), t => s * .22 * (1 - t) + .16 * (1 - t) ** .5 * (t < .02 ? .3 : 1), .032, 5, 12)), m, o.chest); },
  towel(o) { const m = cloth('towelM', () => canvas(128, 512, (g, w, h) => { g.fillStyle = '#f5f1e6'; g.fillRect(0, 0, w, h); g.fillStyle = '#3f79b8'; for (const y of [16, 34, h - 40, h - 22]) g.fillRect(0, y, w, 8); g.save(); g.translate(w / 2, h / 2); g.rotate(PI / 2); g.fillStyle = '#c2382c'; g.font = '800 40px Brico, sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('MAGANDANG UMAGA', 0, 0, 380); g.restore(); }), [1, 1], 1); mesh(once('twB', () => new T.TorusGeometry(.135, .03, 10, 30, PI * 1.25).rotateX(PI / 2).rotateY(PI * 1.125).scale(1, .8, .86)), once('towelP', () => std('#f5f1e6', 1)), o.chest, V(0, .562, 0)); for (const s of [-1, 1]) mesh(once('twF' + s, () => patch(.14, .585, t => s * (.42 + .3 * t) - .2, t => s * (.42 + .3 * t) + .2, .032, 8)), m, o.chest); },
  scarf(o) { const c = tone(o.c, .55, '#f2e2b8'), m = cloth('scarf' + c, () => knit(c), [6, .6], 1); mesh(once('scR', () => new T.TorusGeometry(.138, .046, 12, 36).rotateX(PI / 2).scale(1, 1, .92)), m, o.chest, V(0, .575, .004)); mesh(once('scT', () => patch(.2, .55, () => .1, () => .42, .046, 6)), cloth('scarfT' + c, () => knit(c), [1, 1.6], 1), o.chest); },
};

/* ---------- shaped legs: a full thigh, a knee, a calf and a hem. y 0 is the joint, the leg hangs down from it ---------- */
const limb = (id, pts) => once(id, () => { const g = new T.LatheGeometry(pts.map(p => new T.Vector2(...p)).reverse(), 20); g.computeVertexNormals(); return g; });
export const LEG = {
  thigh: l => limb('legT' + l, [[0, .1], [.055, .088], [.088, .05], [.102, 0], [.101, -l * .35], [.092, -l * .7], [.084, -l], [.078, -l - .03], [.05, -l - .068], [0, -l - .082]]),
  shin: l => limb('legS' + l, [[0, .082], [.05, .068], [.078, .03], [.083, 0], [.086, -l * .3], [.08, -l * .62], [.078, -l * .8], [.08, -l * .86], [.074, -l * .87], [.05, -l * .86], [0, -l * .86]]),
  foot: () => once('legF', () => { const g = new T.SphereGeometry(1, 24, 16), p = g.attributes.position; for (let i = 0; i < p.count; i++) { let x = p.getX(i), y = p.getY(i), z = p.getZ(i); const heel = z < 0 ? .86 : 1, toe = z > 0 ? 1 - .28 * z * z : 1; p.setXYZ(i, x * .094 * heel, max(-.055, y * .088 * toe), z * .15 + .048); } g.computeVertexNormals(); return g; }),
};

/* ---------- on their feet: legs for the dressing room (the games have their own, with knees) ---------- */
export function standing(who, jacket) {
  const L = who.legs || {}, pants = L.thigh || std2('#' + new T.Color(jacket).multiplyScalar(.45).getHexString()), shoe = once('kyShoe', () => std('#2a2523', .6)), g = new T.Group();
  mesh(once('stHips', () => new T.SphereGeometry(1, 20, 12).scale(.25, .15, .2)), L.hips || pants, g, V(0, .51, 0)); for (const s of [-1, 1]) { mesh(LEG.thigh(.24), pants, g, V(s * .115, .52, 0)); mesh(LEG.shin(.235), L.shin || pants, g, V(s * .115, .28, 0)); mesh(LEG.foot(), L.foot || shoe, g, V(s * .115, .045, 0), 1, [0, s * .16, 0]); }
  return g;
}
