// The test view: the real hit areas, drawn over the picture. Switch it with the key H, or with the button on the practice card.
// What touches what is worked out in ../shared/perya-hits.js: areas(W) -> [{ k: 'circle' | 'capsule' | 'box' | 'ring', x, y, (x2, y2), r, (r2), (w, h, a), z0, z1, who, kind }]. Everybody's own screen shows them where that screen has them.
const { PI, sin, cos, atan2, max, abs } = Math, N = 28, turn = (n = N) => Array.from({ length: n + 1 }, (_, i) => i / n * PI * 2);
let areas = null; const loaded = import('../shared/perya-hits.js').then(m => { areas = m.areas; }).catch(() => {});
export const HUE = { body: '#7fe3ff', danger: '#ff5a3c', pickup: '#ffd23f', solid: '#ffffff', goal: '#9dff8a' }; // steady colours: you and the others, what hurts, what you can take, what stands in the way, where to go
// The outline of one shape on the ground, as points [x, y]. A capsule is a line with a round pen; a box is w wide and h deep, turned by a.
export function outline(s) {
  if (s.k === 'circle' || s.k === 'ring') return [turn().map(a => [s.x + cos(a) * s.r, s.y + sin(a) * s.r]), ...(s.k === 'ring' && s.r2 ? [turn().map(a => [s.x + cos(a) * s.r2, s.y + sin(a) * s.r2])] : [])];
  if (s.k === 'capsule') { const a = atan2(s.y2 - s.y, s.x2 - s.x), arc = (x, y, from) => Array.from({ length: 11 }, (_, i) => { const b = from + i / 10 * PI; return [x + cos(b) * s.r, y + sin(b) * s.r]; }), l = [...arc(s.x2, s.y2, a - PI / 2), ...arc(s.x, s.y, a + PI / 2)]; return [[...l, l[0]]]; }
  if (s.k === 'box') { const c = cos(s.a || 0), d = sin(s.a || 0), l = [[-1, -1], [1, -1], [1, 1], [-1, 1], [-1, -1]].map(([p, q]) => [p * s.w / 2, q * s.h / 2]); return [l.map(([p, q]) => [s.x + p * c - q * d, s.y + p * d + q * c])]; } return [];
}
// Polylines on the screen: { pts: [[x, y], ...], kind, who }. Low and high edge, with a few lines between them, so you see how tall it is.
export function lines(W, project, list = areas ? areas(W) : []) {
  const out = []; for (const s of list) { const z0 = s.z0 ?? 0, z1 = s.z1 ?? z0, more = { kind: s.kind || (s.who !== undefined ? 'body' : 'danger'), who: s.who }; for (const l of outline(s)) { out.push({ ...more, pts: l.map(([x, y]) => project(x, y, z0)) }); if (z1 - z0 > .02) { out.push({ ...more, pts: l.map(([x, y]) => project(x, y, z1)) }); const step = max(1, Math.floor((l.length - 1) / 4)); for (let i = 0; i < l.length - 1; i += step) out.push({ ...more, thin: 1, pts: [project(...l[i], z0), project(...l[i], z1)] }); } } } return out;
}
export function createHitView(c) {
  const g = c.getContext('2d'); let on = false, w = 0, h = 0; const V = { changed: null, get can() { return !!areas; }, get on() { return on; }, toggle() { if (!areas) return; on = !on; c.hidden = !on; V.changed?.(); },
    draw(W, scene, W2, H2) {
      if (!on) return; const r = Math.min(2, devicePixelRatio || 1); if (w !== W2 || h !== H2) { w = W2; h = H2; c.width = w * r; c.height = h * r; c.style.width = `${w}px`; c.style.height = `${h}px`; } g.setTransform(r, 0, 0, r, 0, 0); g.clearRect(0, 0, w, h); if (!W?.is || !scene) return; g.lineJoin = 'round';
      const l = lines(W, scene.project).filter(o => o.pts.every(([x, y]) => abs(x) < 9e3 && abs(y) < 9e3)); for (const [c2, more] of [['#17131f', 2.5], [null, 0]]) for (const o of l) { g.beginPath(); o.pts.forEach(([x, y], i) => g[i ? 'lineTo' : 'moveTo'](x, y)); g.strokeStyle = c2 || HUE[o.kind] || HUE.danger; g.lineWidth = (o.thin ? 1 : 2) + more; g.globalAlpha = o.thin ? .6 : 1; g.stroke(); } g.globalAlpha = 1;
    } }; loaded.then(() => V.changed?.()); return V;
}
