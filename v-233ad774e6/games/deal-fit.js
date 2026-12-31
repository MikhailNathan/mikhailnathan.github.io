/* Monopolyo Areglo: how big everything can be, so that the table fills any screen and nothing is cut off.
 * Only arithmetic, no page: the screen (deal.js) asks, deal.css draws a set with exactly these heights, and the tests try every screen with every kind of table.
 * A set on the table is measured in em: SW wide, a head, one row for every card, a foot with the rent. "lean" 1 leaves the card rows out, 2 the rent as well: for full tables on small screens. */
const { max, min, floor, round, ceil, abs, log } = Math, clamp = (x, a, b) => max(a, min(b, x));
export const SW = 8.4, GAP = .5, HEAD = 1.9, ROW = 1.6, FOOT = 1.8, EDGE = 4, LEAST = 11, LEAN = 12; // LEAST: the smallest letters on a set, in px. LEAN: without the cards, so that a set is still 48 px high for a thumb
export const NAME = 34, TALL = 62, PAD = 20, SLIM = 138; // px: the line with somebody's name (on a phone two lines: TALL), the frame around their table, and the least room for a name, three rings and a number
const GHOST = HEAD + 2 * ROW + FOOT; // an empty place for a set

// The screen in parts. wide: side by side on a PC, otherwise everything below each other. All in px.
export function parts(W, H, others, { bar = 66, three = true } = {}) {
  const wide = W >= 640 && W >= H * 1.05, h = max(H, wide ? 520 : 560) - bar, n = clamp(others, 1, 7), text = wide ? clamp(h / 58, 15, 21) : W < 420 ? 15 : 16;
  if (!wide) { // phones, and tall narrow windows
    const card = clamp(min(h * .155, W * .3), 88, 190); return { wide, h, text, strip: three ? round(clamp(h * .13, 84, 210)) : 0, card, pile: clamp(h * .118, 72, 140), mine: clamp(h * .19, 104, 260), cap: clamp(W / 32, 12, 17) };
  }
  const card = clamp(h * .205, 128, 290), band = clamp(h * .185, 146, 236), dock = card + 30, want = n < 2 ? 240 : n < 5 ? 280 : 310, room = h - dock - band - want;
  return { wide, h, text, card, band, dock, pile: band - 22, mine: card, cap: clamp(h / 50, 13, 25) * (n < 2 ? 1.15 : 1), strip: three ? round(clamp(min(h * [.34, .31, .28, .25, .21, .2, .19][n - 1], room), 92, 340)) : 0 };
}

// stacks: [{ rows, foot, keep }], one for the bank and one for every set. keep: rows that stay even when it is lean (cards somebody asks for). How high they are together in a box of this width.
export const tall = ({ rows, foot, keep = 0 }, em, lean) => EDGE + em * (HEAD + (lean ? keep : rows) * ROW + (foot && lean < 2 ? FOOT : 0));
export const perLine = (w, em) => max(1, floor((w + GAP * em + .01) / ((SW + GAP) * em)));
export function stackHeight(stacks, w, em, lean) {
  const per = perLine(w, em); let h = 0; for (let i = 0; i < stacks.length; i += per) h += max(...stacks.slice(i, i + per).map(x => tall(x, em, lean)), lean ? 0 : EDGE + em * GHOST) + (i ? GAP * em : 0); return h;
}
// The largest letters with which one table fits in a box, and whether it has to go without its cards.
export function fitOne(stacks, w, h, cap, least = LEAST) { for (const lean of [0, 1, 2]) for (let em = floor(cap); em >= (lean ? min(LEAN, cap) : least); em--) if (w >= SW * em && stackHeight(stacks, w, em, lean) <= h + .01) return { em, lean, fits: true }; return null; }
/* boxes: everybody's stacks. All tables get the same room in W x H, each with the largest letters that fit, though nobody's more than half as large again as somebody else's.
 * -> { cols, each: [{ em, lean }], fits }. When there is no room for everybody (a phone with many full tables), fits is false and the list scrolls. */
export function fitTables(W, H, boxes, { cap = 20, name = NAME, pad = PAD, gap = 8 } = {}) {
  const n = boxes.length, wide = c => (W - gap * (c - 1)) / c - pad; let best = null; if (!n) return { cols: 1, each: [], fits: true };
  for (let cols = 1; cols <= n && (cols < 2 || wide(cols) >= SLIM); cols++) {
    const rows = ceil(n / cols), w = wide(cols), h = (H - gap * (rows - 1)) / rows - pad - name, each = boxes.map(b => fitOne(b, w, h, cap)); if (each.includes(null)) continue;
    const least = min(...each.map(f => f.em)), lean = each.reduce((t, f) => t + f.lean, 0) / n; for (const [i, f] of each.entries()) if (f.em > least * 1.5) each[i] = { ...f, em: floor(least * 1.5) };
    const good = -lean * 12 + each.reduce((t, f) => t + f.em, 0) / n + least * .5 - (cols * rows - n) * .6 - abs(log((w + pad) / (h + pad + name) / 2.2)); if (!best || good > best.good) best = { cols, each, fits: true, good };
  }
  if (best) return best; let cols = 1; const high = c => { let t = 0; for (let i = 0; i < n; i += c) t += name + pad + gap + max(...boxes.slice(i, i + c).map(b => stackHeight(b, wide(c), LEAN, 1))); return t; };
  for (let c = 2; c <= n; c++) if (wide(c) >= max(SLIM, SW * LEAN) && high(c) < high(cols)) cols = c; return { cols, each: boxes.map(() => ({ em: LEAN, lean: 1 })), fits: false };
}
// How many empty places for sets to draw behind the last stack, so that nobody's table grows by them.
export const places = (w, em, stacks, need) => { const per = perLine(w, em), last = stacks % per || (stacks ? per : 0); return max(0, min(need, per - last)); };

/* Your hand: n cards in w px, at most `high` px each. Side by side if they can, otherwise they overlap like cards in a real hand, and `see` px of each stay in view, never less than a thumb needs.
 * -> { w: how wide a card is, see: how much of it shows, rows } */
export function fitHand(n, w, high, { gap = 6, thumb = 48 } = {}) {
  const big = high / 1.44, small = min(big, max(62, big * .72)); if (!n) return { w: big, see: big, rows: 1 };
  for (let rows = 1; ; rows++) {
    const per = ceil(n / rows), k = rows > 1 ? min(1, 1.7 / rows) : 1, side = (w - gap * (per - 1)) / per, lo = small * k, hi = big * k;
    if (side >= lo) return { w: min(hi, side), see: min(hi, side) + gap, rows, over: false };
    const c = clamp(min(w / (1 + .62 * (per - 1)), w - thumb * (per - 1)), lo, hi), see = (w - c) / (per - 1); if (see >= thumb || rows > 3) return { w: c, see, rows, over: true };
  }
}
