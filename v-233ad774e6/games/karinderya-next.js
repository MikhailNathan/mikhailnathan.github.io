// What every sign in the stall says, and what is best to do next. No page and no 3D in here, so the tests can check it for every moment of a shift.
import { DISHES, RAW, TIME, potsOf, grillsOf, drinksOf, rawsOf, burnOf, potPhase, grillPhase } from '../shared/menu.js';
export const nameOf = id => DISHES[id]?.name || RAW[id];
// Everything with a sign, for each station: only what is on today's menu, and only the pots and grill places there are.
export const signsOf = v => ({ pots: [...v.pots.map((p, i) => 'pot-' + i), ...rawsOf(v).map(r => 'raw-' + r)], grill: [...v.grill.map((g, i) => 'grill-' + i), ...grillsOf(v).map(g => 'raw-' + g)], plating: [...v.shelf.map((p, i) => 'shelf-' + i), ...[...grillsOf(v), ...potsOf(v)].map(d => 'dish-' + d), 'plate', 'dish-rice', ...drinksOf(v).map(d => 'dish-' + d)], counter: [] });
export const stationOf = (k, v) => Object.entries(signsOf(v)).find(([, l]) => l.includes(k))?.[0];
const split = k => { const i = k.indexOf('-'); return i < 0 ? [k, ''] : [k.slice(0, i), k.slice(i + 1)]; };
export const waiting = v => v.customers.filter(c => c?.stage === 'wait'), wants = v => new Set(waiting(v).flatMap(c => c.order));
const CALL = { stir: 'Stir', flip: 'Flip!', ready: 'Ready', burnt: 'Burnt!' };

/* One sign: { text, state, fill }. fill (0 to 1) is the time bar, null without one. mark is the marked order: with a plate in hand only its dishes say 'want', what would fit another order says 'may'. */
export function signOf(k, v, me, n, want = wants(v), mark = 0) {
  const [kind, id] = split(k), hand = v.hands[me]; let text = '', state = '', fill = null;
  if (kind === 'pot') { const p = v.pots[id], ph = potPhase(p, n, v.calm); text = { empty: 'Empty pot', filling: `${p.items.map(nameOf).join(' + ')} + ?`, cooking: nameOf(p.dish), stir: 'Stir!', ready: `${nameOf(p.dish)} ready`, burnt: 'Burnt! Tip out' }[ph]; state = ph; if (p.dish && ph !== 'burnt') fill = ph === 'ready' ? 1 - (n - p.t0 - TIME.pot) / burnOf(p) : (n - p.t0) / TIME.pot; }
  else if (kind === 'grill') { const g = v.grill[id], ph = grillPhase(g, n, v.calm); text = { empty: hand?.raw && DISHES[hand.raw]?.grill ? 'Grill here' : '', cooking: nameOf(g?.id), flip: 'Flip!', ready: `${nameOf(g?.id)} ready`, burnt: 'Burnt!' }[ph]; state = ph; if (g && ph !== 'burnt') fill = ph === 'cooking' ? (n - g.t0) / TIME.side : 1 - (n - g.t0 - TIME.side) / burnOf(g); }
  else if (kind === 'raw') { text = nameOf(id); state = hand?.raw === id ? 'held' : !hand?.plate && needRaw(id, v, want, n) ? 'want' : ''; }
  else if (kind === 'plate') { text = 'Plate'; }
  else if (kind === 'dish') { const c = v.trays[id]; text = c === undefined ? nameOf(id) : `${nameOf(id)} ${c}`; state = c === 0 ? (want.has(id) ? 'lack' : 'none') : hand?.plate && want.has(id) && !hand.plate.includes(id) && fits(v, hand.plate).some(o => o.order.includes(id)) ? (fits(v, hand.plate).find(o => o.id === mark)?.order.includes(id) ?? true ? 'want' : 'may') : ''; }
  else if (kind === 'shelf') { const p = v.shelf[id]; text = p ? p.map(nameOf).join(', ') || 'Plate' : hand?.plate ? 'Put it here' : ''; state = p ? 'full' : 'empty'; }
  if (fill != null) fill = v.calm && (state === 'ready' || state === 'flip') ? null : Math.max(0, Math.min(1, fill)); return { text, state, fill };
}
// Is somebody's food on its way? What burnt is not: it has to be thrown out and cooked again.
export const cooking = (v, d, n) => v.pots.some(p => p.dish === d && potPhase(p, n, v.calm) !== 'burnt') || v.grill.some(g => g?.id === d && grillPhase(g, n, v.calm) !== 'burnt');
/* What everybody waits for: { text, who, at }. The food that comes next (or the dishes `ds`), what happens to it, in how long, and which cook stands there. '@' in a text is that cook's name. */
export function waitFor(v, n, me, ds = null, idle = null) {
  const s = ms => `${Math.max(1, Math.ceil(ms / 1000))} s`, l = [...v.pots.map(p => p.dish && ({ d: p.dish, at: 'pots', ph: potPhase(p, n, v.calm), left: p.t0 + TIME.pot - n })), ...v.grill.map(g => g && ({ d: g.id, at: 'grill', ph: grillPhase(g, n, v.calm), left: g.t0 + TIME.side - n, side: g.side }))].filter(x => x && x.ph !== 'burnt' && (!ds || ds.includes(x.d))).sort((a, b) => a.left - b.left);
  const x = l[0]; if (!x) return null; const who = v.order.find(p => p !== me && !idle?.has(p) && v.at[p] === x.at) || '', name = nameOf(x.d), place = x.at === 'pots' ? 'in the pot' : 'on the grill';
  return { who, at: x.at, text: x.ph === 'stir' ? `${name} needs a stir${who ? '. @ is there' : ''}` : x.ph === 'flip' ? `${name} needs a flip${who ? '. @ is there' : ''}` : x.ph === 'ready' ? `${name} is ready${who ? '. @ takes it' : ''}` : `${name} is ${place}, ${x.at === 'grill' && !x.side ? 'flip it' : 'ready'} in ${s(x.left)}${who ? '. @ has it' : ''}` };
}
const needRaw = (id, v, want, n) => (DISHES[id]?.grill ? want.has(id) && !v.trays[id] && !cooking(v, id, n) : potsOf(v).some(d => want.has(d) && !v.trays[d] && DISHES[d].pot.includes(id) && !cooking(v, d, n) && !v.pots.some(p => !p.dish && p.items.includes(id))));
// Which piece of food is this, and how far is it? The same answer until something really changes, so a slow line can never ring twice for it.
export function moment(k, v, n) { const [kind, i] = split(k), x = kind === 'pot' ? v.pots[i] : v.grill[i], ph = kind === 'pot' ? potPhase(x, n, v.calm) : grillPhase(x, n, v.calm); return CALL[ph] ? { ph, id: `${k}.${x.dish || x.id}.${x.at ?? x.t0}.${ph}` } : null; }
/* What a station calls out to everybody: the most pressing thing there, or null. */
export function callOf(st, v, n) { const l = (st === 'pots' ? v.pots.map((p, i) => 'pot-' + i) : st === 'grill' ? v.grill.map((g, i) => 'grill-' + i) : []).map(k => moment(k, v, n)?.ph).filter(Boolean); const ph = ['flip', 'ready', 'stir', 'burnt'].find(p => l.includes(p)); return ph ? { ph, text: CALL[ph] } : null; }

/* ---------- the orders ---------- */
export const fits = (v, plate) => waiting(v).filter(c => plate.every(d => c.order.includes(d))), stock = (v, d) => v.trays[d] === undefined || v.trays[d] > 0;
const exact = (plate, c) => plate.length === c.order.length && c.order.every(d => plate.includes(d));
// Cooked and waiting to go out: in its tray, or done in a pot or on the grill.
export const finished = (v, d, n) => v.trays[d] !== undefined && (v.trays[d] > 0 || v.pots.some(p => p.dish === d && potPhase(p, n, v.calm) === 'ready') || v.grill.some(g => g?.id === d && grillPhase(g, n, v.calm) === 'ready'));
/* How a ticket looks to me: { hot: a finished dish is wanted here, fits: my plate could go here, serve: my plate is this order, dishes: [[id, state]] }. done = on my plate, up = finished, go get it, miss = still missing on my plate, cook = nobody has made it yet. */
export function ticketOf(c, v, me, n) {
  const plate = v.hands[me]?.plate, mine = !!plate?.length && plate.every(d => c.order.includes(d)), dishes = c.order.map(d => [d, mine && plate.includes(d) ? 'done' : finished(v, d, n) ? 'up' : mine && stock(v, d) ? 'miss' : stock(v, d) ? '' : 'cook']);
  return { hot: dishes.some(x => x[1] === 'up'), fits: mine, serve: mine && exact(plate, c), dishes };
}

/* ---------- what to do next ---------- */
/* Who has stopped playing? Call it now and then: it gives the set of cooks who are away, or who did nothing for 10 seconds although there was something to do. Only doing something ends it. */
export function idleWatch(ms = 10e3) {
  const last = new Map(); let heard = 0, was = 0;
  return (v, n, online = () => true) => {
    const idle = new Set(), seq = v.events?.at(-1)?.n ?? 0, did = new Set((v.events || []).filter(e => e.n > heard).map(e => e.pid)); if (seq < heard || n - was > 4e3 || n < was) last.clear(); heard = seq; was = n; // a new shift, or a pause: count from the start again
    for (const p of v.order) { const key = v.at[p] + JSON.stringify(v.hands[p]); let m = last.get(p); if (!m || m.key !== key || did.has(p)) last.set(p, m = { key, t: n, idle: false }); if (!online(p)) m.idle = m.off = true; else if (m.off) Object.assign(m, { off: false, idle: false, t: n }); if (m.idle) idle.add(p); }
    for (const p of v.order) { const m = last.get(p); if (m.idle) continue; if (!nextFor(v, p, n, 0, idle)?.k) m.t = n; /* nothing to do: that is waiting, not leaving */ else if (n - m.t > ms) { m.idle = true; idle.add(p); } }
    return idle;
  };
}
/* The till is open: counting comes first, except when something is about to burn. */
export const withTill = (m, till) => (till == null || m?.rush ? m : { k: 'till', at: null, c: till, text: 'Count the change, then give it', then: [] });
/* Hand out jobs, most important first, one to each cook: to who stands at its place (or served that customer), else to the first who is free. Gives the job that is mine. */
function deal(jobs, cooks, v, me) { const left = [...cooks]; for (const j of jobs) { if (!left.length) break; const p = left.find(p => (j.by ? j.by === p : j.at && v.at[p] === j.at)) ?? left[0]; if (p === me) return j; left.splice(left.indexOf(p), 1); } return null; }
/* { k: what to click (a sign, 'c-<customer>', 'bin'), at: its station or null, c: the customer it is for, text, then: signs that come after it, rush: it is about to burn }, or null when there is nothing to do but wait.
 * keep is the last answer (or only its order): it stays with that one as long as it can, so the marks do not jump about. idle: the cooks who do not play now (idleWatch). What they hold and where they stand counts for nothing. */
export function nextFor(v, me, n, keep = 0, idle = null) {
  if (v.winner || !v.order.includes(me)) return null; const last = typeof keep === 'object' ? keep : null, hand = v.hands[me], others = v.order.filter(p => p !== me && !idle?.has(p)), crew = v.order.filter(p => p === me || others.includes(p)), free = crew.filter(p => !v.hands[p]), there = (st, p) => v.at[p] === st, go = (k, text, more = {}) => ({ k, at: stationOf(k, v) || null, c: 0, text, then: [], ...more }), idleText = c => { const w = waitFor(v, n, me, null, idle), h = others.find(p => v.hands[p]), x = h && v.hands[h]; return go('', w?.text || (x?.raw ? `@ is bringing the ${nameOf(x.raw)}` : x?.plate ? '@ is filling a plate' : 'The others are on it. Watch for the next job'), { c, who: w ? w.who : h }); };
  if (last) keep = last.c; const open = waiting(v).sort((a, b) => (b.id === keep) - (a.id === keep) || a.until - b.until), theirs = others.map(p => v.hands[p]), taken = c => theirs.some(h => h?.plate?.length && h.plate.every(d => c.order.includes(d)) && !fits(v, h.plate).some(o => o !== c && o.until < c.until));
  // What the others are filling right now still needs its share of the trays.
  const share = theirs.flatMap(h => { const c = h?.plate?.length && fits(v, h.plate).sort((a, b) => a.until - b.until)[0]; return c ? c.order.filter(d => !h.plate.includes(d)) : []; });
  const left = d => v.trays[d] === undefined ? 99 : v.trays[d], short = c => c.order.filter(d => !stock(v, d)), names = l => l.map(nameOf).join(' and ');
  /* what calls: stirring, flipping and taking food off needs no free hands. Another cook who stands there is left to it, so your own place comes first, unless it is about to burn */
  const manned = st => !there(st, me) && others.some(p => there(st, p)), RANK = ['flip', 'ready', 'stir', 'burnt'], all = [...v.pots.map((p, i) => ['pot-' + i, 'pots', potPhase(p, n, v.calm), p.t0 + TIME.pot + burnOf(p) - n, p.dish]), ...v.grill.map((g, i) => ['grill-' + i, 'grill', grillPhase(g, n, v.calm), g ? g.t0 + TIME.side + burnOf(g) - n : 0, g?.id])].filter(x => RANK.includes(x[2])).sort((a, b) => manned(a[1]) - manned(b[1]) || RANK.indexOf(a[2]) - RANK.indexOf(b[2]) || there(b[1], me) - there(a[1], me) || a[3] - b[3]);
  const say = ([k, , ph, , d], more) => go(k, { stir: `Stir the ${nameOf(d)}`, flip: `Flip the ${nameOf(d)}`, ready: `Take the ${nameOf(d)}, it is ready`, burnt: 'Throw out what burnt' }[ph], more), calls = all.filter(x => !manned(x[1]) || v.calm || x[2] === 'burnt');
  const hot = v.calm ? [] : all.filter(x => (x[2] === 'flip' || x[2] === 'ready') && x[3] < 7e3).sort((a, b) => a[3] - b[3]), rush = deal(hot.map(x => ({ at: x[1], x })), [...free, ...crew.filter(p => v.hands[p])], v, me)?.x || hot.find(x => there(x[1], me) || x[3] < 4e3); if (rush) return say(rush, { rush: true });
  /* a plate in hand */
  if (hand?.plate) {
    const list = open.filter(c => hand.plate.every(d => c.order.includes(d))), done = list.find(c => exact(hand.plate, c)); if (done) return go('c-' + done.id, 'Serve it: tap the marked order', { c: done.id });
    const c = list.find(c => c.order.every(d => hand.plate.includes(d) || stock(v, d))) || list.find(c => c.order.some(d => !hand.plate.includes(d) && stock(v, d))) || list[0];
    if (c) { const need = c.order.filter(d => !hand.plate.includes(d)), here = need.filter(d => stock(v, d)); if (here.length) return go('dish-' + here[0], `Add ${nameOf(here[0])}`, { c: c.id, then: here.slice(1).map(d => 'dish-' + d) }); const i = v.shelf.indexOf(null); if (i >= 0) return go('shelf-' + i, `Put it on the shelf and cook ${names(need)}`, { c: c.id });
      const stuck = p => v.hands[p]?.plate && !fits(v, v.hands[p].plate).some(o => o.order.every(d => v.hands[p].plate.includes(d) || stock(v, d))); // everybody stands there with a plate: one has to give in, or nobody can cook
      if (calls.length) return { ...say(calls[0]), c: c.id }; return !need.some(d => cooking(v, d, n)) && crew.every(stuck) && crew.find(stuck) === me ? go('bin', `The shelf is full. Throw this away and cook ${names(need)}`, { c: c.id }) : go('', waitFor(v, n, me, need, idle)?.text || `Wait for ${names(need)}`, { c: c.id, who: waitFor(v, n, me, need, idle)?.who }); }
    if (!hand.plate.length) return calls.length ? say(calls[0]) : !open.length ? null : idleText(open[0].id); const i = v.shelf.indexOf(null); return i >= 0 && open.length === 0 ? go('shelf-' + i, 'Nobody ordered this. Put it on the shelf') : go('bin', 'Nobody ordered this. Throw it away');
  }
  /* something raw in hand */
  if (hand?.raw) {
    if (DISHES[hand.raw]) { const i = v.grill.indexOf(null); if (i >= 0) return go('grill-' + i, `Put the ${nameOf(hand.raw)} on the grill`); const j = v.grill.findIndex(g => ['flip', 'ready', 'burnt'].includes(grillPhase(g, n, v.calm))); return j >= 0 ? go('grill-' + j, 'Make room on the grill') : calls.length ? say(calls[0]) : go('', 'The grill is full. Wait for a spot'); }
    const fit = v.pots.map((p, i) => [p, i]).filter(([p]) => !p.dish && !p.items.includes(hand.raw) && potsOf(v).some(d => [...p.items, hand.raw].every(x => DISHES[d].pot.includes(x)))).sort((a, b) => b[0].items.length - a[0].items.length)[0];
    if (fit) return go('pot-' + fit[1], `Put the ${nameOf(hand.raw)} in the ${fit[0].items.length ? 'marked' : 'empty'} pot`); const j = v.pots.findIndex(p => ['ready', 'burnt'].includes(potPhase(p, n, v.calm))); return j >= 0 ? go('pot-' + j, 'Take out what is in this pot first') : go('bin', 'No pot can use this now. Throw it away');
  }
  /* empty hands: every job there is, by kind: 0 money, 1 what calls, 2 plates, 3 new food, 4 what calls where the cooks standing there have enough to do */
  const jobs = [], job = (kind, k, text, more) => jobs.push(go(k, text, { kind, ...more })), held = id => theirs.some(h => h?.raw === id), hands = {}, busy = all.filter(x => crew.some(p => there(x[1], p)) && x[2] !== 'burnt' && (hands[x[1]] = (hands[x[1]] ?? free.filter(p => there(x[1], p)).length) - 1) < 0);
  for (const c of v.customers.filter(c => c?.stage === 'pay').sort((a, b) => a.until - b.until)) job(0, 'c-' + c.id, 'Take the money: tap the marked order', { c: c.id, by: free.includes(c.by) ? c.by : '', soon: c.until - n < 2e4 });
  for (const x of all) if (!busy.includes(x)) jobs.push(say(x, { kind: 1 }));
  v.shelf.forEach((p, i) => { const o = p?.length && open.find(o => p.every(d => o.order.includes(d)) && o.order.every(d => p.includes(d) || stock(v, d))); if (o) job(2, 'shelf-' + i, 'Take this plate, the rest is ready now', { c: o.id }); });
  const gone = [...share]; for (const c of open) if (!taken(c) && c.order.every(d => left(d) > gone.filter(x => x === d).length)) { gone.push(...c.order); job(2, 'plate', 'Take a plate for the marked order', { c: c.id, then: c.order.map(d => 'dish-' + d) }); }
  const asked = wants(v), rank = d => (!asked.has(d) ? 0 : left(d) || cooking(v, d, n) ? 50 : 200) - left(d); // several dishes start with the same thing: go on with the one that is missing
  for (const [i, p] of v.pots.entries()) if (p.items.length && !p.dish) { const d = potsOf(v).filter(d => p.items.every(x => DISHES[d].pot.includes(x))).sort((a, b) => rank(b) - rank(a))[0]; if (!d) { job(3, 'pot-' + i, 'Nothing goes with this any more. Tip it out'); continue; } const id = DISHES[d].pot.find(x => !p.items.includes(x) && !held(x)); if (id) job(3, 'raw-' + id, `Take ${nameOf(id)} for the ${nameOf(d)}`); }
  let wait = 0, pots = v.pots.filter(p => !p.items.length).length, spots = v.grill.filter(g => !g).length; const begun = new Set(), room = pots > 0;
  for (const o of open) for (const d of short(o)) { if (cooking(v, d, n) || held(d)) { wait ||= o.id; continue; } if (begun.has(d) || (DISHES[d].pot ? pots : spots) < 1) continue; const id = DISHES[d].pot ? DISHES[d].pot.find(x => !held(x)) : d; if (id) { begun.add(d); DISHES[d].pot ? pots-- : spots--; job(3, 'raw-' + id, DISHES[d].pot ? `Take ${nameOf(id)} to cook ${nameOf(d)}` : `Take ${nameOf(d)} for the grill`, { c: o.id }); } }
  for (const x of busy) jobs.push(say(x, { kind: 4 }));
  // One job for each free cook. More cooks than jobs: then two may have the same one, but not where another free cook already stands at it.
  const mine = deal(jobs, free, v, me) || jobs.find(j => (j.by ? j.soon : !j.at || !free.some(p => p !== me && there(j.at, p)))), same = last && jobs.find(j => j.k === last.k && j.c === last.c); if (same && (!mine || mine.kind >= Math.min(2, same.kind))) return same; if (mine) return mine;
  if (open.length || jobs.length) return idleText(wait);
  const low = potsOf(v).find(d => left(d) === 0 && !cooking(v, d, n)); return low && room ? go('raw-' + DISHES[low].pot[0], `Nobody waits. Cook some ${nameOf(low)} ahead`) : null;
}
