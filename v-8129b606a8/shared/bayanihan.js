// Bayanihan: what the rules (games/bayanihan.js) and the screens both need: the map, the walls, and how the dead find their way.
// One metre is one cell, and the middle of a cell is a whole number. The fire is at 0, 0. Left is -x, away from the camera is -y.
const { min, max, abs, hypot, round, floor, sign } = Math;
export const W = 17, H = 14, LOT = 6, RUN = 4.2, BODY = .36, THICK = .32, CAP = 10, FENCE = 100, FIRE = 200, HELP = 2.5;
export const COLS = W * 2 + 1, ROWS = H * 2 + 1, CELLS = COLS * ROWS, cell = (x, y) => max(0, min(COLS - 1, round(x) + W)) + COLS * max(0, min(ROWS - 1, round(y) + H)), mid = c => [c % COLS - W, floor(c / COLS) - H];

/* ---------- the map ---------- */
// The ring around the lot, in pieces. kind: fence, gate (you walk through it, the dead do not) or counter. first: it stands from the start; the others come with the tile Bakod.
const piece = (side, a, b, kind, first) => { const along = side === 'n' || side === 's', at = side === 'n' || side === 'w' ? -LOT : LOT; return { side, a, b, kind, first, along, x: along ? (a + b) / 2 : at, y: along ? at : (a + b) / 2, half: (b - a + 1) / 2, hp: kind === 'counter' ? FENCE * 2.5 : FENCE }; };
const row = (side, mid, first) => [piece(side, -6, -4, 'fence', first), piece(side, -3, -2, 'fence', first), piece(side, -1, 1, mid, first), piece(side, 2, 3, 'fence', first), piece(side, 4, 6, 'fence', first)], col = side => [piece(side, -5, -2, 'fence', true), piece(side, -1, 1, 'gate', true), piece(side, 2, 5, 'fence', true)];
export const WALLS = [...row('s', 'counter', true), ...col('w'), ...col('e'), ...row('n', 'gate', false)];
export const hpOf = (i, own) => WALLS[i].hp * [1, 1, 1.7, 2.7][own?.bakod || 0];
export const boxOf = w => (w.along ? { x: w.x, y: w.y, a: w.half, b: THICK } : { x: w.x, y: w.y, a: THICK, b: w.half + .3 });
const cellsOf = w => Array.from({ length: w.b - w.a + 1 }, (_, i) => (w.along ? cell(w.a + i, w.y) : cell(w.x, w.a + i)));
// What stands in the way of everybody: boxes of half a by half b. `tile`: only when that tile is paid.
export const SOLID = [
  { k: 'fire', x: 0, y: 0, a: .6, b: .6 }, { k: 'grill', x: -3, y: 1, a: 1, b: .5 }, { k: 'grill2', x: 3, y: 1, a: 1, b: .5, tile: 'ihawan' }, { k: 'panday', x: 3, y: -3, a: .8, b: .5, tile: 'panday' },
  { k: 'pond', x: -13, y: 1, a: 2, b: 3 }, { k: 'sari', x: -11, y: -9, a: 2.5, b: 1.5 }, { k: 'house', x: 2, y: -12, a: 2.5, b: 1.5 }, { k: 'house2', x: 12, y: 10, a: 2.5, b: 1.5 }, { k: 'trike', x: -10, y: 9, a: 1.1, b: .8 }, { k: 'trike2', x: 11, y: -3, a: .8, b: 1.1 }];
export const TREES = [[10, 1], [12, 3], [10, 5], [13, 6], [14, 0], [10, -7], [13, -8], [-4, -10], [-6, -12], [8, -11]].map(([x, y]) => ({ x, y })), LOGS = 5, GROW = 14;
export const POND = { x: -13, y: 1, a: 2, b: 3 }, SPOT = { grill: { x: -3, y: 1, r: 1.9 }, grill2: { x: 3, y: 1, r: 1.9 }, counter: { x: 0, y: 4.7, r: 1.35 }, cash: { x: 2.9, y: 4.6, r: 1.2 }, queue: { x: 0, y: 7.2 } };
// What you can build. Stand on it and the money, or the wood, of everybody runs into it; stand there again for the next level. side: which side it guards.
const spikes = (side, x, y) => ({ k: 'tulos', side, x, y, costs: [12, 24, 45], of: 'wood', name: 'Tulos', text: ['Spikes: hurt and slow the dead', 'Longer spikes', 'Iron spikes'] }), tower = (side, x, y) => ({ k: 'tore', side, x, y, costs: [90, 180, 340], of: 'cash', name: 'Bantayan', text: ['A tower that shoots by itself', 'Shoots faster and harder', 'Shoots much harder'] }), net = (side, x, y) => ({ k: 'lambat', side, x, y, costs: [60, 120, 220], of: 'cash', name: 'Lambat', text: ['A net that holds three of them', 'Holds five, and is ready sooner', 'Holds eight, and is ready sooner'] });
export const TILES = {
  bakod: { k: 'bakod', x: 0, y: -3.6, costs: [20, 40, 80], of: 'wood', name: 'Bakod', text: ['Close the open side', 'Stronger fence all around', 'Tin plates all around'] },
  ihawan: { k: 'ihawan', x: 3, y: 1, costs: [80], of: 'cash', name: 'Ihawan', text: ['A second grill'] },
  panday: { k: 'panday', x: 3, y: -3, costs: [150, 300, 600], of: 'cash', name: 'Panday', text: ['Slingshots hit twice as hard', 'Slingshots hit three times as hard', 'Slingshots hit five times as hard'] },
  tore1: tower('n', -4.6, -4.5), tore2: tower('e', 4.7, -5), tore3: tower('w', -4.6, 4.3), tore4: tower('s', 4.9, 3.9),
  net1: net('n', 0, -8), net2: net('w', -8.2, 0), net3: net('e', 8.2, 0), net4: net('s', -1.6, 11.6),
  tul1: spikes('n', -3.6, -7.3), tul2: spikes('n', 3.6, -7.3), tul3: spikes('w', -7.3, -3.4), tul4: spikes('w', -7.3, 3.4), tul5: spikes('e', 7.3, -3.4), tul6: spikes('e', 7.3, 3.4), tul7: spikes('s', -4, 7.3) };
export const CORE = ['bakod', 'ihawan', 'panday'], costOf = (id, own) => TILES[id].costs[own[id] || 0] /* undefined: as good as it gets */, reachOf = id => ({ tore: 1.25, panday: 1.6, tulos: .9 }[TILES[id].k] || 1.1);
export const HURT = [10, 20, 30, 50], SPIKE = [0, 6, 11, 18], SHOT = [null, { dmg: 9, cd: 1 }, { dmg: 15, cd: .75 }, { dmg: 26, cd: .6 }], NET = [null, { n: 3, hold: 2.6, rest: 14 }, { n: 5, hold: 3, rest: 11 }, { n: 8, hold: 3.4, rest: 9 }], TOWER = 7.2;
export const SIDES = { n: { name: 'north', x: 0, y: -1 }, e: { name: 'east', x: 1, y: 0 }, s: { name: 'south', x: 0, y: 1 }, w: { name: 'west', x: -1, y: 0 } };
export const KINDS = { b: { name: 'Bangkay', hp: 42, v: 1.2, r: .34, hit: 7, wall: 1 }, g: { name: 'Gutom', hp: 24, v: 2.3, r: .3, hit: 4, wall: 2 }, u: { name: 'Bundat', hp: 170, v: .85, r: .5, hit: 26, wall: .4 } }; // wall: how much they mind a fence on their way
export const PLATE = 5, RANGE = 5.5, line = i => ({ x: i * 1.15, y: 7.25 });
const TREE = TREES.map(t => ({ x: t.x, y: t.y, a: .35, b: .35 }));
const POSTS = Object.entries(TILES).filter(([, q]) => q.k === 'tore').map(([tile, q]) => ({ k: 'tore', tile, x: q.x, y: q.y, a: .45, b: .45 }));
export const solids = own => [...SOLID.filter(o => !o.tile || own?.[o.tile]), ...POSTS.filter(o => own?.[o.tile]), ...TREE];

/* ---------- walking ---------- */
// Pushes somebody of size r out of everything. walls: the health of every piece of WALLS (0: broken, -1: not built). gates: may they pass a gate?
export function settle(o, r, walls, own, gates) {
  for (let n = 0; n < 2; n++) {
    for (const b of solids(own)) out(o, r, b);
    WALLS.forEach((w, i) => { if (walls[i] > 0 && !(gates && w.kind === 'gate')) out(o, r, boxOf(w)); });
  }
  o.x = max(r - W, min(W - r, o.x)); o.y = max(r - H, min(H - r, o.y)); return o;
}
function out(o, r, b) {
  const dx = o.x - b.x, dy = o.y - b.y, qx = max(-b.a, min(b.a, dx)), qy = max(-b.b, min(b.b, dy)), ex = dx - qx, ey = dy - qy, d = hypot(ex, ey);
  if (d >= r) return; if (d > 1e-6) { o.x += ex / d * (r - d); o.y += ey / d * (r - d); return; }
  if (b.a - abs(dx) < b.b - abs(dy)) o.x = b.x + (sign(dx) || 1) * (b.a + r); else o.y = b.y + (sign(dy) || 1) * (b.b + r);
}
const WALL_AT = new Int16Array(CELLS).fill(-1); WALLS.forEach((w, i) => { for (const c of cellsOf(w)) WALL_AT[c] = i; });
export const wallAt = c => WALL_AT[c];
// Every cell where a solid thing leaves no room for the middle of a body
function blocked(own) { const B = new Uint8Array(CELLS); for (const b of solids(own)) if (b.k !== 'fire') for (let y = floor(b.y - b.b); y <= b.y + b.b + 1; y++) for (let x = floor(b.x - b.a); x <= b.x + b.a + 1; x++) if (abs(x - b.x) < b.a + .2 && abs(y - b.y) < b.b + .2 && abs(x) <= W && abs(y) <= H) B[cell(x, y)] = 1; return B; }
/* The way to a place from everywhere at once: for each cell, the next cell. A wall is not the end of the road, only a slow piece of it: the stronger it still is, the longer the way around that is worth it.
 * So the dead take an opening when there is one near, and otherwise the weakest wall, without any special rules. through: false for people, who cannot break walls but may use gates. */
const DIR = [[1, 0, 1], [-1, 0, 1], [0, 1, 1], [0, -1, 1], [1, 1, 1.414], [1, -1, 1.414], [-1, 1, 1.414], [-1, -1, 1.414]];
export const breakCost = hp => (hp > 0 ? 5 + hp * .22 : 0);
export function field(goals, walls, own, through = true, mind = 1) {
  const next = new Int32Array(CELLS).fill(-1), dist = new Float64Array(CELLS).fill(Infinity), B = blocked(own), heap = [], stands = c => { const i = WALL_AT[c]; return i >= 0 && walls[i] > 0 && (through || WALLS[i].kind !== 'gate'); };
  const push = (d, c) => { let i = heap.length; heap.push([d, c]); while (i) { const p = (i - 1) >> 1; if (heap[p][0] <= d) break; heap[i] = heap[p]; i = p; } heap[i] = [d, c]; };
  const pop = () => { const top = heap[0], last = heap.pop(); if (heap.length) { let i = 0; for (;;) { let k = i * 2 + 1; if (k >= heap.length) break; if (k + 1 < heap.length && heap[k + 1][0] < heap[k][0]) k++; if (heap[k][0] >= last[0]) break; heap[i] = heap[k]; i = k; } heap[i] = last; } return top; };
  for (const [x, y] of goals) { const c = cell(x, y); dist[c] = 0; next[c] = c; push(0, c); }
  while (heap.length) {
    const [d, c] = pop(); if (d > dist[c]) continue; const x = c % COLS, y = floor(c / COLS), here = stands(c);
    for (const [dx, dy, l] of DIR) {
      const X = x + dx, Y = y + dy; if (X < 0 || Y < 0 || X >= COLS || Y >= ROWS) continue; const n = X + Y * COLS; if (B[n]) continue;
      const wall = stands(n); if (wall && !through) continue;
      if (dx && dy) { const p = x + Y * COLS, q = X + y * COLS; if (here || wall || B[p] || B[q] || stands(p) || stands(q)) continue; } // never around a corner through a post
      const t = d + l + (wall ? breakCost(walls[WALL_AT[n]]) * mind : 0); if (t < dist[n] - 1e-9) { dist[n] = t; next[n] = c; push(t, n); }
    }
  }
  return { next, dist, blocked: B, stands };
}
// Can somebody walk straight from a to b?
export function clear(f, x0, y0, x1, y1) { const n = Math.ceil(hypot(x1 - x0, y1 - y0) / .25), px = -(y1 - y0), py = x1 - x0, l = hypot(px, py) || 1; for (let i = 1; i <= n; i++) for (const k of [-.3, .3]) { const c = cell(x0 + (x1 - x0) * i / n + px / l * k, y0 + (y1 - y0) * i / n + py / l * k); if (f.blocked[c] || f.stands(c)) return false; } return true; }
// Where to go now from x, y: a point to walk to, and the wall in the way, if that is what comes next.
export function ahead(f, x, y) {
  let c = cell(x, y); if (f.next[c] < 0) { let best = Infinity, b = c; const [cx, cy] = mid(c); for (const [dx, dy] of DIR) if (abs(cx + dx) <= W && abs(cy + dy) <= H) { const n = cell(cx + dx, cy + dy); if (f.dist[n] < best) { best = f.dist[n]; b = n; } } const [a, q] = mid(b); return { x: a, y: q, wall: -1 }; } // pushed into a corner: the best cell next to it
  const n1 = f.next[c], w = f.stands(n1) ? WALL_AT[n1] : f.stands(c) ? WALL_AT[c] : -1; if (w >= 0) { const [a, q] = mid(n1); return { x: a, y: q, wall: w }; }
  let [tx, ty] = mid(n1), n = n1; for (let i = 0; i < 5; i++) { const m = f.next[n]; if (m === n || f.stands(m)) break; const [a, q] = mid(m); if (!clear(f, x, y, a, q)) break; tx = a; ty = q; n = m; } return { x: tx, y: ty, wall: -1 };
}

/* ---------- pictures ---------- */
export const pack = o => Buffer.from(JSON.stringify(o)), unpack = buf => JSON.parse(new TextDecoder().decode(buf));
export const peso = n => `₱${Math.round(n)}`;
