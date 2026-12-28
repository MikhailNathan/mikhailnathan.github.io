// Pictures painted in code: fur, wood, felt, wallpaper, cards. Nothing is downloaded.
import * as T from '../vendor/three.module.js';
import { GLYPH, GLYPH_INK } from './glyphs.js';

let seed = 7;
export const rnd = (a = 1, b) => { seed = (seed * 16807) % 2147483647; const r = seed / 2147483647; return b === undefined ? r * a : a + r * (b - a); };
export function canvas(w, h, draw) { const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d', { willReadFrequently: true }), w, h); return c; }
export function texture(c, { repeat, color = true } = {}) {
  const t = new T.CanvasTexture(c); t.anisotropy = 4;
  if (color) t.colorSpace = T.SRGBColorSpace;
  if (repeat) { t.wrapS = t.wrapT = T.RepeatWrapping; t.repeat.set(...repeat); }
  return t;
}
export function ellipse(g, x, y, rx, ry, rot, fill, blur = 0) { g.save(); g.filter = blur ? `blur(${blur}px)` : 'none'; g.translate(x, y); g.rotate(rot); g.fillStyle = fill; g.beginPath(); g.ellipse(0, 0, rx, ry, 0, 0, 7); g.fill(); g.restore(); }
// Thousands of short strokes that take their colour from what is already painted underneath.
export function strokes(g, w, h, n, len, spread = 26, angle = () => Math.PI / 2) {
  const d = g.getImageData(0, 0, w, h).data; g.lineCap = 'round';
  for (let i = 0; i < n; i++) {
    const x = rnd(w), y = rnd(h), k = ((y | 0) * w + (x | 0)) * 4, s = rnd(-spread, spread), a = angle(x, y) + rnd(-.35, .35), l = len * rnd(.5, 1.3);
    g.strokeStyle = `rgba(${d[k] + s | 0},${d[k + 1] + s | 0},${d[k + 2] + s | 0},.55)`; g.lineWidth = rnd(.8, 2);
    g.beginPath(); g.moveTo(x, y); g.lineTo(x + Math.cos(a) * l, y + Math.sin(a) * l); g.stroke();
  }
}
export const wood = (base, planks = 0) => canvas(512, 512, (g, w, h) => {
  g.fillStyle = base; g.fillRect(0, 0, w, h);
  strokes(g, w, h, 2600, 90, 20, () => 0);
  if (planks) for (let i = 0; i < planks; i++) { const y = i * h / planks; g.fillStyle = `rgba(0,0,0,${rnd(.22)})`; g.fillRect(0, y, w, h / planks); g.fillStyle = '#0009'; g.fillRect(0, y, w, 3); g.fillRect(rnd(w), y, 3, h / planks); }
});
export const felt = base => canvas(512, 512, (g, w, h) => {
  g.fillStyle = base; g.fillRect(0, 0, w, h); strokes(g, w, h, 16000, 4, 13, () => rnd(7));
  for (let i = 0; i < 5; i++) ellipse(g, rnd(w), rnd(h), rnd(20, 60), rnd(20, 50), 0, 'rgba(0,0,0,.05)', 6);
});
export const weave = (base, line) => canvas(256, 256, (g, w, h) => {
  g.fillStyle = base; g.fillRect(0, 0, w, h); strokes(g, w, h, 5000, 6, 16, (x, y) => ((x + y) % 8 < 4 ? .8 : 2.3));
  if (line) { g.fillStyle = line; for (let x = 16; x < w; x += 32) g.fillRect(x, 0, 2, h); }
});
export const wall = () => canvas(512, 512, (g, w, h) => {
  g.fillStyle = '#4a2f34'; g.fillRect(0, 0, w, h); g.strokeStyle = '#6b464677'; g.lineWidth = 3;
  for (let y = 0; y < 5; y++) for (let x = 0; x < 5; x++) { const X = x * 128 + (y % 2) * 64, Y = y * 128; g.beginPath(); g.moveTo(X, Y - 50); g.bezierCurveTo(X + 60, Y - 20, X + 40, Y + 30, X, Y + 54); g.bezierCurveTo(X - 40, Y + 30, X - 60, Y - 20, X, Y - 50); g.stroke(); g.beginPath(); g.arc(X, Y + 6, 9, 0, 7); g.stroke(); }
  strokes(g, w, h, 5000, 9, 9);
});
export const furNoise = () => { const t = texture(canvas(256, 256, (g, w, h) => {
  const im = g.createImageData(w, h); for (let i = 0; i < im.data.length; i += 4) { im.data[i] = im.data[i + 1] = im.data[i + 2] = rnd(255); im.data[i + 3] = 255; } g.putImageData(im, 0, 0);
}), { repeat: [1, 1], color: false }); return t; };

const INK = '#17131f', SUIT = { r: '#d8382c', y: '#eeb211', g: '#2c9a52', b: '#2469c9' };
export const cardBack = () => texture(canvas(200, 296, (g, w, h) => {
  g.fillStyle = '#f7f4ee'; g.fillRect(0, 0, w, h); g.fillStyle = '#20262b'; g.beginPath(); g.roundRect(12, 12, w - 24, h - 24, 14); g.fill();
  ellipse(g, w / 2, h / 2, 62, 112, .45, '#a8332b'); g.fillStyle = '#f7f4ee'; g.font = '800 40px Brico, sans-serif'; g.textAlign = 'center'; g.save(); g.translate(w / 2, h / 2); g.rotate(-.35); g.fillText('GAME', 0, -4); g.fillText('NIGHT', 0, 34); g.restore();
}));
// Labels of three or more characters shrink to fit. A caption, if any, goes in a strip along the bottom.
export const cardFace = (c, label, caption) => texture(canvas(200, 296, (g, w, h) => {
  const font = (px, room) => { g.font = `800 ${px}px Brico, sans-serif`; const k = (label.length > 2 || label === '⊘⊘') ? Math.min(1, room / g.measureText(label).width) : 1; if (k < 1) g.font = `800 ${px * k}px Brico, sans-serif`; return k; };
  const strip = () => { if (!caption) return; g.fillStyle = '#f7f4ee'; g.fillRect(0, h - 50, w, 50); g.fillStyle = INK; g.textAlign = 'center'; g.font = '800 29px Brico, sans-serif'; g.fillText(caption, w / 2, h - 17, w - 14); };
  if (c === 'w') { g.fillStyle = '#f7f4ee'; g.fillRect(0, 0, w, h); g.fillStyle = '#20262b'; g.beginPath(); g.roundRect(12, 12, w - 24, h - 24, 14); g.fill(); g.save(); g.translate(w / 2, h / 2); g.rotate(.45); g.beginPath(); g.ellipse(0, 0, 62, 112, 0, 0, 7); g.clip(); ['#d8382c', '#2469c9', '#2c9a52', '#eeb211'].forEach((k, i) => { g.fillStyle = k; g.fillRect(i % 3 ? 0 : -120, i > 1 ? 0 : -120, 120, 120); }); g.restore(); g.fillStyle = '#fff'; g.textAlign = 'center'; const y = h / 2 + 32 * font(92, w - 44); g.strokeStyle = '#000'; g.lineWidth = 8; g.strokeText(label, w / 2, y); g.fillText(label, w / 2, y); strip(); return; }
  g.fillStyle = '#f7f4ee'; g.fillRect(0, 0, w, h); g.fillStyle = SUIT[c]; g.beginPath(); g.roundRect(12, 12, w - 24, h - 24, 14); g.fill();
  ellipse(g, w / 2, h / 2, 62, 112, .45, '#f7f4ee'); g.fillStyle = c === 'y' ? '#a87400' : SUIT[c]; g.textAlign = 'center'; { const y = h / 2 + 42 * font(116, 104); g.fillText(label, w / 2, y); }
  g.fillStyle = '#fff'; g.font = '800 38px Brico, sans-serif'; const x = (label.length > 2 || label === '⊘⊘') ? 54 : 38; g.fillText(label, x, 54); if (caption) return strip(); g.save(); g.translate(w, h); g.rotate(Math.PI); g.fillText(label, x, 54); g.restore();
}));
export const suitFace = v => texture(canvas(200, 296, (g, w, h) => {
  g.fillStyle = '#f3ead6'; g.fillRect(0, 0, w, h); strokes(g, w, h, 900, 12, 5); g.strokeStyle = GLYPH_INK[v]; g.lineWidth = 5; g.beginPath(); g.roundRect(14, 14, w - 28, h - 28, 12); g.stroke(); g.fillStyle = GLYPH_INK[v];
  const p = new Path2D(GLYPH[v]), at = (x, y, s, r = 0) => { g.save(); g.translate(x, y); g.rotate(r); g.scale(s, s); g.translate(-50, -50); g.fill(p); g.restore(); };
  at(w / 2, h / 2, 1.15); at(42, 46, .3); at(w - 42, h - 46, .3, Math.PI);
}));

// Shirt cloth with hibiscus flowers and leaves.
export const floral = c => canvas(512, 512, (g, w, h) => {
  g.fillStyle = c; g.fillRect(0, 0, w, h); const leaf = '#ffffff55', blooms = ['#fff4e0', '#ffd34d', '#ff8fa3'];
  for (let i = 0; i < 26; i++) { const x = (i * 197) % 512, y = (i * 131 + (i % 3) * 60) % 512; for (const dx of [0, -512, 512]) for (const dy of [0, -512, 512]) { const X = x + dx, Y = y + dy; if (X < -80 || X > 592 || Y < -80 || Y > 592) continue; g.save(); g.translate(X, Y); g.rotate(i * 1.7);
    g.fillStyle = leaf; for (const s of [-1, 1]) { g.beginPath(); g.ellipse(s * 44, 20, 36, 11, s * .5, 0, 7); g.fill(); }
    if (i % 2) { g.fillStyle = blooms[i % 3]; for (let k = 0; k < 5; k++) { g.save(); g.rotate(k * Math.PI * .4); g.beginPath(); g.ellipse(0, -19, 13, 20, 0, 0, 7); g.fill(); g.restore(); } g.fillStyle = '#d8483a'; g.beginPath(); g.arc(0, 0, 8, 0, 7); g.fill(); } g.restore(); } }
});
