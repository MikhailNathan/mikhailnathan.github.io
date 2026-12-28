import { $, store, act, name, pip, player, logLine, slam, simple, toast } from '../app.js';
import { sfx, sizzle } from '../sound.js';
import { DISHES, RAW, POTS, GRILLS, DRINKS, STATIONS, CASH, TIME, potPhase, grillPhase } from '../shared/menu.js';
const ST = { pots: 'Pots', grill: 'Grill', plating: 'Plating', counter: 'Cashier' };
const SPOTS = { pots: [0, 1, 2].map(i => 'pot-' + i).concat(Object.keys(RAW).slice(4).map(r => 'raw-' + r), Object.keys(RAW).slice(0, 4).map(r => 'raw-' + r)), grill: [0, 1, 2, 3].map(i => 'grill-' + i).concat(GRILLS.map(g => 'raw-' + g)), plating: [0, 1, 2].map(i => 'shelf-' + i).concat(GRILLS.map(d => 'dish-' + d), POTS.map(d => 'dish-' + d), ['plate', 'dish-rice', 'dish-gulaman', 'dish-buko']), counter: [] };
const ICON = { pork: '🥩', shrimp: '🦐', noodles: '🍜', squash: '🎃', soy: '🍶', tamarind: '🫘', coconut: '🥥', greens: '🥬', liempo: '🥓', bangus: '🐟', pusit: '🦑', bbq: '🍢' };
const EN = { soy: 'soy sauce', tamarind: 'tamarind', coconut: 'coconut milk', greens: 'water spinach' };
const label = id => (DISHES[id]?.name || RAW[id]), peso = n => '₱' + n;

export const art = () => `<div class="kart"><b>Karinderya ni</b><strong>GwyNath</strong></div>`;
export const ending = v => ({ title: `₱${v.cash}`, sub: `${'★'.repeat(v.stars)}${'☆'.repeat(3 - v.stars)}`, note: `${v.served} customers fed, ${v.lost} walked away, ${peso(v.tips)} in tips.` });

export function mount(root, { me }) {
  root.innerHTML = `<section class="kar"><div class="kscene" aria-hidden="true"></div><div class="ktop"><b class="kcash"></b><span class="ktime"></span><span class="kfed"></span></div><div class="ktickets"></div><div class="kspots"></div>
    <div class="kbottom"><div class="till" hidden></div><div class="krow"><div class="ksay" role="status"></div><div class="khand"></div></div><nav class="kst" aria-label="Stations">${STATIONS.map((s, i) => `<button data-go="${s}"><span>${ST[s]}</span><small></small></button>`).join('')}<button data-recipes aria-expanded="false"><span>Recipes</span></button></nav></div><div class="kbook" hidden></div></section>`;
  const q = s => $(s, root), sec = q('.kar'); let v = null, off = 0, station = null, stall = null, seen = null, till = null, sum = [], spots = new Map(), slowTimer, book = innerWidth >= 1200 && store.get('recipes') !== 'shut';
  if (!simple()) import('../table/stall3d.js').then(async m => { await document.fonts?.load('800 100px Brico').catch(() => {}); if (!sec.isConnected) return; const made = m.createStall(q('.kscene')); await made.ready; if (!sec.isConnected || simple()) return made.stop(); stall = made; sec.classList.add('s3d', 'k3d'); document.body.classList.add('in3d'); if (v) { crew(); stall.go(station); stall.update(v, off, v.hands[me]); clock(); } stall.onFrame(place); }).catch(e => console.error('No 3D stall:', e));
  const crew = () => stall?.setCrew(v.order.filter(p => p !== me).map(player));

  /* ----- tapping things ----- */
  const playing = () => v.order.includes(me);
  function use(k) {
    if (!playing() || v.winner) return; const i = k.indexOf('-'), kind = i < 0 ? k : k.slice(0, i), id = k.slice(i + 1), hand = v.hands[me];
    if (kind === 'raw') return act({ type: 'take', id }); if (kind === 'pot') return act({ type: 'pot', i: +id }); if (kind === 'grill') return act({ type: 'grill', i: +id }); if (kind === 'shelf') return act({ type: 'shelf', i: +id }); if (kind === 'plate') return act({ type: 'plate' });
    if (kind === 'dish') return act({ type: 'add', id });
  }
  function go(s) { if (!STATIONS.includes(s) || s === station) return; station = s; stall?.go(s); if (playing()) act({ type: 'go', to: s }); build(); draw(); }
  sec.onclick = e => { const b = e.target.closest('button'); if (!b && stall && v && !flat(e.target)) { const k = nearest(e.clientX, e.clientY); if (k) press(k); return; } if (!b || !v) return; const d = b.dataset; if (d.spot) use(d.spot); else if (d.go) go(d.go); else if ('recipes' in d) { book = !book; store.set('recipes', book ? '' : 'shut'); recipes(); } else if (d.c) customer(+d.c); else if (d.empty) act({ type: 'emptypot', i: +d.empty }); else if ('bin' in d) act({ type: 'bin' }); else if (d.cash) { sum.push(+d.cash); drawTill(); } else if ('undo' in d) { sum.pop(); drawTill(); } else if ('give' in d) { act({ type: 'change', c: till, amount: sum.reduce((a, b) => a + b, 0) }); } else if ('shut' in d) { till = null; drawTill(); } };
  const keys = e => { if (!sec.isConnected) return removeEventListener('keydown', keys); if (e.target.closest?.('input,dialog') || e.ctrlKey || e.metaKey || e.altKey) return; const i = STATIONS.indexOf(station); if (e.key >= '1' && e.key <= '4') go(STATIONS[e.key - 1]); else if (e.key === 'ArrowLeft') go(STATIONS[i - 1]); else if (e.key === 'ArrowRight') go(STATIONS[i + 1]); }; addEventListener('keydown', keys);
  // The 3D stall has no small boxes to hit: whatever food (or its name card) is nearest to your finger or mouse gets it.
  const reach = () => (innerWidth < 800 ? 95 : 170);
  function nearest(x, y) { const box = q('.kscene').getBoundingClientRect(); let best = null, near = reach(); for (const k of spots.keys()) for (const p of [stall.spot(k), stall.card(k)]) if (p) { const d = Math.hypot(p.x + box.left - x, p.y + box.top - y); if (d < near) { near = d; best = k; } } return best; }
  function press(k) { const b = spots.get(k); b.classList.add('hit'); setTimeout(() => b.classList.remove('hit'), 180); use(k); }
  sec.addEventListener('pointermove', e => { if (e.pointerType !== 'mouse' || !stall || !v) return; const k = flat(e.target) ? null : nearest(e.clientX, e.clientY); for (const [n, b] of spots) b.classList.toggle('over', n === k); sec.style.cursor = k ? 'pointer' : ''; });
  // Touch is read directly. iPhones drop clicks on see-through buttons over a moving picture.
  let from = null; const flat = t => t.closest?.('.ktop, .ktickets, .kbottom, .kbook');
  sec.addEventListener('touchstart', e => { const t = e.touches[0]; from = e.touches.length === 1 && !flat(e.target) ? { x: t.clientX, y: t.clientY } : null; }, { passive: true });
  sec.addEventListener('touchend', e => {
    if (!from) return; const t = e.changedTouches[0], dx = t.clientX - from.x, dy = t.clientY - from.y; from = null;
    if (Math.abs(dx) > 70 && Math.abs(dx) > Math.abs(dy)) { e.preventDefault(); return go(STATIONS[STATIONS.indexOf(station) + (dx < 0 ? 1 : -1)]); }
    if (!stall || !v || Math.hypot(dx, dy) > 24) return; e.preventDefault(); // no click will follow, so nothing happens twice
    const k = nearest(t.clientX, t.clientY); if (k) press(k);
  }, { passive: false });
  function customer(id) {
    const c = v.customers.find(c => c?.id === id); if (!c || !playing()) return;
    if (c.stage === 'pay') { if (c.paid === c.bill) return act({ type: 'change', c: id, amount: 0 }); if (till !== id) { till = id; sum = []; } return drawTill(); }
    if (v.hands[me]?.plate) return act({ type: 'serve', c: id }); toast(`They want ${c.order.map(label).join(', ')}`);
  }

  /* ----- what is on screen. Buttons are kept, never rebuilt, so a tap is never lost to an update. ----- */
  function build() { spots = new Map(); const box = q('.kspots'); box.innerHTML = ''; for (const k of SPOTS[station]) { const b = document.createElement('button'); b.dataset.spot = k; b.className = 'kspot k-' + k.split('-')[0]; b.innerHTML = '<span></span><i hidden></i>'; box.append(b); spots.set(k, b); } box.dataset.st = station; }
  const set = (el, k, val) => { if (el[k] !== val) el[k] = val; };
  function place() { if (!stall || !v) return; const all = [...spots.keys()].map(k => stall.spot(k)); let i = 0; for (const [, b] of spots) { const p = all[i++], room = Math.round(Math.max(64, Math.min(200, Math.min(...all.map(o => (o === p ? 999 : Math.hypot(o.x - p.x, o.y - p.y)))) * .9))); if (b.room !== room) { b.room = room; b.style.width = b.style.height = room + 'px'; } const at = `translate(-50%, -50%) translate(${p.x.toFixed(1)}px, ${p.y.toFixed(1)}px)`; if (b.at !== at) b.style.transform = b.at = at; } }
  const now = () => Date.now() + off, wants = () => new Set(v.customers.flatMap(c => (c?.stage === 'wait' ? c.order : [])));
  function clock() { // everything that changes with time alone
    if (!sec.isConnected) { sizzle(0); return clearInterval(slowTimer); } if (!v) return; const n = now(), hand = v.hands[me], want = wants(), left = Math.max(0, v.ends - n) / 1000;
    set(q('.ktime'), 'textContent', left ? `${Math.floor(left / 60)}:${String(Math.floor(left % 60)).padStart(2, '0')}` : 'Closing time');
    sizzle(v.winner || !v.grill.some(g => g && grillPhase(g, n, v.calm) !== 'burnt') ? 0 : station === 'grill' ? 1 : .35);
    for (const [k, b] of spots) {
      const [kind, id] = [k.split('-')[0], k.slice(k.indexOf('-') + 1)], t = b.firstChild, bar = b.lastChild; let text = '', state = '', fill = null;
      if (kind === 'pot') { const p = v.pots[id], ph = potPhase(p, n, v.calm); text = { empty: 'Empty pot', filling: `${p.items.map(label).join(' + ')} + ?`, cooking: label(p.dish), stir: 'Stir!', ready: `${label(p.dish)} ready`, burnt: 'Burnt! Tip out' }[ph]; state = ph; if (p.dish) fill = ph === 'ready' ? 1 - (n - p.t0 - TIME.pot) / TIME.potBurn : (n - p.t0) / TIME.pot; }
      else if (kind === 'grill') { const g = v.grill[id], ph = grillPhase(g, n, v.calm); text = { empty: hand?.raw && DISHES[hand.raw]?.grill ? 'Grill here' : '', cooking: label(g?.id), flip: 'Flip!', ready: `${label(g?.id)} ready`, burnt: 'Burnt!' }[ph]; state = ph; if (g) fill = ph === 'cooking' ? (n - g.t0) / TIME.side : 1 - (n - g.t0 - TIME.side) / TIME.grillBurn; }
      else if (kind === 'raw') { text = label(id); state = hand?.raw === id ? 'held' : ''; if (!hand?.plate && state !== 'held' && needRaw(id, want)) state = 'want'; }
      else if (kind === 'plate') { text = 'Plate'; state = !hand ? 'want' : ''; }
      else if (kind === 'dish') { const c = v.trays[id]; text = c === undefined ? label(id) : `${label(id)} ${c}`; state = c === 0 ? 'none' : hand?.plate && want.has(id) && !hand.plate.includes(id) ? 'want' : ''; if (c === 0 && want.has(id)) state = 'lack'; }
      else if (kind === 'shelf') { const p = v.shelf[id]; text = p ? p.map(label).join(', ') || 'Plate' : hand?.plate ? 'Put it here' : ''; state = p ? 'full' : 'empty'; }
      set(t, 'textContent', text); stall?.label(b.dataset.spot, text, state, v.calm && state === 'ready' ? null : fill); if (b.dataset.state !== state) { if (b.dataset.state === 'cooking' && ['flip', 'stir', 'ready'].includes(state)) sfx('ready'); b.dataset.state = state; } b.setAttribute('aria-label', text || (kind === 'shelf' ? 'Empty shelf spot' : 'Empty grill spot')); set(bar, 'hidden', fill == null || (v.calm && state === 'ready')); if (fill != null) bar.style.setProperty('--f', Math.max(0, Math.min(1, fill)).toFixed(2));
    }
    for (const el of root.querySelectorAll('.kticket')) { const c = v.customers.find(c => c?.id === +el.dataset.c); if (c) { const f = v.calm ? 1 : Math.max(0, (c.until - n) / (c.until - c.came)); el.style.setProperty('--f', f.toFixed(2)); el.classList.toggle('late', f < .3); } }
  }
  const needRaw = (id, want) => (DISHES[id]?.grill ? want.has(id) && !v.trays[id] : POTS.some(d => want.has(d) && !v.trays[d] && DISHES[d].pot.includes(id) && !v.pots.some(p => p.dish === d || p.items.includes(id))));
  slowTimer = setInterval(clock, 100);
  // What goes into what. Marks the dishes people are waiting for, and ingredients already in a pot.
  function recipes() {
    const el = q('.kbook'); el.hidden = !book; q('[data-recipes]').setAttribute('aria-expanded', book); if (!book) return; const want = wants(), line = (ds, how) => `<li><b>${ds.map(d => `<span class="${want.has(d) ? 'need' : ''}">${label(d)}</span>`).join(' ')}</b><small>${how}</small></li>`;
    const h = `<div class="bh"><h2>Recipes</h2><button data-recipes aria-label="Close">✕</button></div><ul>${POTS.map(d => { const pot = v.pots.find(p => (p.dish ? p.dish === d : p.items.length && p.items.every(i => DISHES[d].pot.includes(i)))); return `<li class="${want.has(d) ? 'need' : ''}"><b>${label(d)}${want.has(d) ? '<em>ordered</em>' : ''}</b><p>${DISHES[d].pot.map(i => `<span class="${pot?.items.includes(i) || pot?.dish ? 'in' : ''}">${RAW[i]}${EN[i] ? `<small>${EN[i]}</small>` : ''}</span>`).join('<i>+</i>')}</p></li>`; }).join('')}
      ${line(GRILLS, 'Straight on the grill. Flip once.')}${line(['rice', ...DRINKS], 'Always ready at Plating.')}</ul><p class="key"><i class="y"></i>Do this now: needed for an order, or time to stir, flip or take it</p><p class="key"><i class="r"></i>Burnt, or ordered but none left</p>`; if (el.dataset.h !== h) { el.dataset.h = h; el.innerHTML = h; }
  }
  function drawTill() {
    const el = q('.till'), c = v.customers.find(c => c?.id === till); if (!c || c.stage !== 'pay') { till = null; el.hidden = true; return; }
    const got = sum.reduce((a, b) => a + b, 0); el.hidden = false; el.innerHTML = `<div class="due"><span>Bill <b>${peso(c.bill)}</b></span><span>They gave <b>${peso(c.paid)}</b></span><button data-shut aria-label="Close">✕</button></div><div class="kcoins">${CASH.map(n => `<button data-cash="${n}" class="${n < 20 ? 'kcoin' : 'knote'}">${peso(n)}</button>`).join('')}</div><div class="row"><button data-undo ${sum.length ? '' : 'disabled'}>Undo</button><button data-give class="primary">Give ${peso(got)} change</button></div>`;
  }
  function draw() {
    const hand = v.hands[me], mine = playing();
    set(q('.kcash'), 'textContent', peso(v.cash)); set(q('.kfed'), 'textContent', `${v.served} fed${v.lost ? `, ${v.lost} left` : ''}`);
    const tk = v.customers.map((c, i) => ({ c, i })).filter(x => x.c), box = q('.ktickets'), left = d => v.trays[d] === undefined || v.trays[d] > 0, key = JSON.stringify([tk.map(x => [x.c.id, x.c.stage, x.c.stage === 'wait' && x.c.order.map(left)]), hand]);
    if (box.dataset.key !== key) { box.dataset.key = key; const old = new Map([...box.children].map(e => [+e.dataset.c, e])); for (const [id, e] of old) if (!tk.some(x => x.c.id === id)) e.remove();
      for (const { c } of tk) { let e = old.get(c.id); if (!e) { e = document.createElement('button'); e.dataset.c = c.id; box.append(e); } const fits = hand?.plate && c.stage === 'wait' && hand.plate.length === c.order.length && c.order.every(d => hand.plate.includes(d)); set(e, 'className', `kticket ${c.stage} ${fits ? 'fits' : ''}`);
        const h = c.stage === 'pay' ? `<b>Take money</b><span>${peso(c.paid)} for ${peso(c.bill)}</span>` : c.order.map(d => `<span class="${hand?.plate?.includes(d) ? 'done' : ''}">${label(d)}${left(d) ? '' : `<small>${DISHES[d].pot ? DISHES[d].pot.map(i => RAW[i]).join(' + ') : 'Grill it'}</small>`}</span>`).join('') + (fits ? '<b>Serve</b>' : ''); if (e.dataset.h !== h) { e.dataset.h = h; e.innerHTML = h + '<i></i>'; } } }
    const hh = !mine ? 'You are watching. You join in on the next shift.' : !hand ? '<span>Your hands are empty</span>' : `<span class="hold"><i>${hand.raw ? ICON[hand.raw] : '🍽️'}</i><span><small>In your hand</small><b>${hand.raw ? label(hand.raw) : hand.plate.map(label).join(', ') || 'Empty plate'}</b></span></span><button data-bin class="small">Throw away</button>`; if (q('.khand').dataset.h !== hh) { q('.khand').dataset.h = hh; q('.khand').innerHTML = hh; }
    for (const b of root.querySelectorAll('[data-go]')) { b.setAttribute('aria-pressed', b.dataset.go === station); const h = v.order.filter(p => p !== me && v.at[p] === b.dataset.go).map(pip).join(''); if (b.lastChild.dataset.h !== h) { b.lastChild.dataset.h = h; b.lastChild.innerHTML = h; } }
    recipes(); drawTill(); clock(); stall?.floor(innerHeight - q('.kbottom').getBoundingClientRect().top); if (!stall) place();
  }
  function say(e) {
    const who = e.pid ? player(e.pid) : null, mine = e.pid === me; stall?.event(e);
    if (e.kind === 'happy') { sfx('till'); note(`+${peso(e.kept)}${e.tip ? `, with a ${peso(e.tip)} tip` : ''}`); } else if (e.kind === 'angry') { sfx('angry'); slam(e.paid ? 'Left without change!' : 'Gone hungry!', '#c42a15'); } else if (e.kind === 'arrive') sfx('arrive');
    else if (e.kind === 'burnt') { sfx('bad'); note(`${mine ? 'You' : name(e.pid)} threw out something burnt`); } else if (e.kind === 'cooked') { sfx('clink'); note(`${DISHES[e.dish].name} is on the tray`); } else if (e.kind === 'wrong' && mine) { sfx('bad'); note('That is not what they ordered. Check the ticket'); } else if (e.kind === 'served') { sfx('served'); note(`${mine ? 'Served!' : `${name(e.pid)} served a customer.`} Now take the money`); } else sfx({ sizzle: 'sizzle', flip: 'flip', stir: 'stir', plate: 'plate', add: 'plate', shelf: 'plate', bin: 'slide' }[e.kind] || 'tap');
  }
  const note = t => { const el = q('.ksay'); el.innerHTML = t; clearTimeout(note.t); note.t = setTimeout(() => { el.textContent = ''; }, 3200); };
  const draw2 = view => {
    v = view; off = view.now - Date.now(); if (!station) { station = playing() ? v.at[me] : 'counter'; build(); stall?.go(station); }
    crew(); stall?.update(v, off, v.hands[me]); if (seen != null) for (const e of v.events) if (e.n > seen) say(e); seen = v.events.at(-1)?.n ?? 0; draw();
  };
  draw2.react = (pid, e) => stall?.react(pid, { '😂': 'laugh', '😭': 'sad', '😡': 'slam', '😘': 'kiss', '🎉': 'cheer', '👀': 'stare' }[e]);
  return draw2;
}
