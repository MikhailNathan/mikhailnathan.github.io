import { $, store, act, name, pip, player, logLine, slam, simple, toast } from '../app.js';
import { sfx, sizzle } from '../sound.js';
import { DISHES, RAW, RAW_EN, potsOf, grillsOf, drinksOf, STATIONS, CASH, grillPhase } from '../shared/menu.js';
import { signsOf, signOf, moment, callOf, ticketOf, nextFor, idleWatch, withTill, waitFor, cooking, nameOf as label } from './karinderya-next.js';
import { readMs } from '../shared/read.js';
import { cover } from '../table/cover.js';
const ST = { pots: 'Pots', grill: 'Grill', plating: 'Plating', counter: 'Cashier' }, SIGN = { pots: '🍲', grill: '🔥', plating: '🍽️', counter: '💵' };
const ICON = { pork: '🥩', chicken: '🍗', shrimp: '🦐', beef: '🥩', noodles: '🍜', squash: '🎃', greens: '🥕', papaya: '🍈', cabbage: '🥬', potato: '🥔', soy: '🍶', vinegar: '🍶', tamarind: '🫘', coconut: '🥥', chili: '🌶️', peanut: '🥜', liempo: '🥓', bangus: '🐟', pusit: '🦑', bbq: '🍢', inasal: '🍗' };
const peso = n => '₱' + n;

export const art = () => `<div class="kart"><b>Karinderya ni</b><strong>GwyNath</strong></div>`;
export { lobby, ending } from './karinderya-shop.js';

export function mount(root, { me }) {
  root.innerHTML = `<section class="kar"><div class="kscene" aria-hidden="true"></div><div class="ktop"><b class="kcash"></b><span class="ktime"></span><span class="kfed"></span></div><div class="ktickets"></div><div class="ktip" data-hints="${innerWidth < 1320 ? '' : 'up'}" aria-hidden="true"></div><div class="kspots"></div>
    <div class="kbottom"><div class="till" hidden></div><div class="krow"><div class="khand"></div><div class="kline"><p class="ksay" role="status"></p><p class="knext"></p></div></div><nav class="kst" aria-label="Stations">${STATIONS.map((s, i) => `<button data-go="${s}"><em class="kcall" hidden></em><u aria-hidden="true">${SIGN[s]}</u><span>${ST[s]}</span><small></small></button>`).join('')}<button data-recipes aria-expanded="false"><u aria-hidden="true">📖</u><span>Recipes</span></button></nav></div><div class="kbook" hidden></div></section>`;
  const q = s => $(s, root), sec = q('.kar'); let v = null, off = null, heard = 0, guide = null, marks = new Map(), rung = new Set(), started = false, station = null, stall = null, seen = null, till = null, sum = [], spots = new Map(), signs = {}, kitchen = '', slowTimer, watch = idleWatch(), idle = null, looked = 0, tapped = { k: '', t: 0 }, book = innerWidth >= 1200 && store.get('recipes') !== 'shut';
  const lift = simple() ? () => {} : cover(sec, 'karinderya'), side = () => stall?.side(book && innerWidth >= 800 && station !== 'counter' ? 152 : 0); // the open recipe book takes its room from the picture, so it never lies over the grill
  if (!simple()) import('../table/stall3d.js').then(async m => { await document.fonts?.load('800 100px Brico').catch(() => {}); if (!sec.isConnected) return; const made = m.createStall(q('.kscene'), v ? { view: v } : {}); await made.ready; if (!sec.isConnected || simple()) return made.stop(); stall = made; sec.classList.add('s3d', 'k3d'); document.body.classList.add('in3d'); if (v) { crew(); stall.go(station); stall.update(v, off, v.hands[me]); clock(); } side(); stall.onFrame(place); requestAnimationFrame(() => requestAnimationFrame(lift)); }).catch(e => { lift(); console.error('No 3D stall:', e); });
  const crew = () => stall?.setCrew(v.order.filter(p => p !== me).map(player));

  /* ----- tapping things ----- */
  const playing = () => v.order.includes(me);
  // A double tap on the shelf counts once: it must not pick the plate right back up.
  function use(k) {
    if (!playing() || v.winner) return; const i = k.indexOf('-'), kind = i < 0 ? k : k.slice(0, i), id = k.slice(i + 1), hand = v.hands[me];
    if (kind === 'raw') return act({ type: 'take', id }); if (kind === 'pot') return act({ type: 'pot', i: +id }); if (kind === 'grill') return act({ type: 'grill', i: +id }); if (kind === 'shelf') { const t = performance.now(), again = tapped.k === k && t - tapped.t < 350; tapped = { k, t }; return again ? undefined : act({ type: 'shelf', i: +id }); } if (kind === 'plate') return act({ type: 'plate' });
    if (kind === 'dish') return act({ type: 'add', id });
  }
  function go(s) { if (!STATIONS.includes(s) || s === station) return; station = s; if (s !== 'counter') till = null; stall?.go(s); if (playing()) act({ type: 'go', to: s }); build(); draw(); }
  sec.onclick = e => { const b = e.target.closest('button'); if (!b && stall && v && !flat(e.target)) { const k = nearest(e.clientX, e.clientY); if (k) press(k); return; } if (!b || !v) return; const d = b.dataset; if (d.spot) use(d.spot); else if (d.go) go(d.go); else if ('recipes' in d) { book = !book; store.set('recipes', book ? '' : 'shut'); recipes(); } else if (d.c) customer(+d.c); else if (d.empty) act({ type: 'emptypot', i: +d.empty }); else if ('bin' in d) act({ type: 'bin' }); else if (d.cash) { sum.push(+d.cash); drawTill(); } else if ('undo' in d) { sum.pop(); drawTill(); } else if ('give' in d) { act({ type: 'change', c: till, amount: sum.reduce((a, b) => a + b, 0) }); } else if ('shut' in d) { till = null; drawTill(); } };
  const keys = e => { if (!sec.isConnected) return removeEventListener('keydown', keys); if (e.target.closest?.('input,dialog') || e.ctrlKey || e.metaKey || e.altKey) return; const i = STATIONS.indexOf(station); if (e.key >= '1' && e.key <= '4') go(STATIONS[e.key - 1]); else if (e.key === 'ArrowLeft') go(STATIONS[i - 1]); else if (e.key === 'ArrowRight') go(STATIONS[i + 1]); }; addEventListener('keydown', keys);
  // The 3D stall has no small boxes to hit: whatever food (or its name card) is nearest to your finger or mouse gets it.
  const reach = () => (innerWidth < 800 ? 95 : 170);
  function nearest(x, y) { const box = q('.kscene').getBoundingClientRect(); let best = null, near = reach(); for (const k of spots.keys()) for (const p of [stall.spot(k), stall.card(k)]) if (p) { const d = Math.hypot(p.x + box.left - x, p.y + box.top - y); if (d < near) { near = d; best = k; } }
    v.customers.forEach((c, i) => { const p = c && stall.card('seat-' + i); if (p?.on) { const d = Math.hypot(p.x + box.left - x, p.y + box.top - y); if (d < Math.min(near, 70)) { near = d; best = 'c-' + c.id; } } }); return best; } // a customer with a sign in front of them can be tapped too
  function press(k) { if (k.startsWith('c-')) return customer(+k.slice(2)); const b = spots.get(k); b.classList.add('hit'); setTimeout(() => b.classList.remove('hit'), 180); use(k); }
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
  function build() { spots = new Map(); const box = q('.kspots'); box.innerHTML = ''; for (const k of signs[station]) { const b = document.createElement('button'); b.dataset.spot = k; b.className = 'kspot k-' + k.split('-')[0]; b.innerHTML = '<span></span><i hidden></i>'; box.append(b); spots.set(k, b); } box.dataset.st = sec.dataset.at = station; }
  const set = (el, k, val) => { if (el[k] !== val) el[k] = val; };
  function place() { if (!stall || !v) return; const all = [...spots.keys()].map(k => stall.spot(k)); let i = 0; for (const [, b] of spots) { const p = all[i++], room = Math.round(Math.max(64, Math.min(200, Math.min(...all.map(o => (o === p ? 999 : Math.hypot(o.x - p.x, o.y - p.y)))) * .9))); if (b.room !== room) { b.room = room; b.style.width = b.style.height = room + 'px'; } const at = `translate(-50%, -50%) translate(${p.x.toFixed(1)}px, ${p.y.toFixed(1)}px)`; if (b.at !== at) b.style.transform = b.at = at; } }
  const now = () => Date.now() + off, wants = () => new Set(v.customers.flatMap(c => (c?.stage === 'wait' ? c.order : [])));
  function clock() { // everything that changes with time alone, in every area and not only the one you stand in
    if (!sec.isConnected) { sizzle(0); return clearInterval(slowTimer); } if (!v) return; const n = now(), want = wants(), left = Math.max(0, v.ends - n) / 1000;
    set(q('.ktime'), 'textContent', left ? `${Math.floor(left / 60)}:${String(Math.floor(left % 60)).padStart(2, '0')}` : 'Closing time');
    sizzle(v.winner || !v.grill.some(g => g && grillPhase(g, n, v.calm) !== 'burnt') ? 0 : station === 'grill' ? 1 : .35);
    point(n); let ring = '';
    for (const k of STATIONS.flatMap(st => signs[st])) {
      const { text, state, fill } = signOf(k, v, me, n, want, guide?.c), mark = marks.get(k) || '', b = spots.get(k); stall?.label(k, text, state, fill, mark);
      if (/^(pot|grill)-/.test(k)) { const m = moment(k, v, n); if (m && !rung.has(m.id)) { rung.add(m.id); if (started) ring = m.ph === 'burnt' ? 'bad' : ring || 'ready'; } }
      if (!b) continue; set(b.firstChild, 'textContent', text); if (b.dataset.state !== state) b.dataset.state = state; if (b.dataset.mark !== mark) b.dataset.mark = mark; b.setAttribute('aria-label', (text || (k.startsWith('shelf') ? 'Empty shelf spot' : 'Empty grill spot')) + (mark === 'next' ? ', next' : '')); set(b.lastChild, 'hidden', fill == null); if (fill != null) b.lastChild.style.setProperty('--f', fill.toFixed(2));
    }
    if (ring && !v.winner) sfx(ring); started = true; if (rung.size > 300) rung = new Set([...rung].slice(-100));
    for (const b of sec.querySelectorAll('.kst [data-go]')) { const c = v.winner ? null : callOf(b.dataset.go, v, n), e = b.firstChild; set(e, 'hidden', !c); if (c && e.dataset.ph !== c.ph) { e.dataset.ph = c.ph; e.innerHTML = `<i>${c.ph === 'burnt' ? '✕' : '!'}</i>${c.text.replace('!', '')}`; } b.classList.toggle('to', !!guide?.at && guide.at === b.dataset.go && guide.at !== station); }
    tickets(n);
    for (const el of root.querySelectorAll('.kticket')) { const c = v.customers.find(c => c?.id === +el.dataset.c); if (c) { const f = v.calm ? 1 : Math.max(0, (c.until - n) / (c.until - c.came)); el.style.setProperty('--f', f.toFixed(2)); el.classList.toggle('late', f < .3); } }
  }
  // The one thing to do next: marked in the stall, on the orders and on the station buttons, and said in words. It stays with one order as long as it can.
  function point(n) {
    if (n - looked > 1e3 || n < looked) { looked = n; idle = watch(v, n, p => player(p).online !== false || player(p).stand); } guide = withTill(nextFor(v, me, n, guide, idle), q('.till').hidden ? null : till); marks = new Map(guide ? [...guide.then.map(k => [k, 'then']), [guide.k, 'next']] : []);
    const h = !playing() ? 'You are watching. You join in on the next shift.' : guide ? `${guide.k ? '<i aria-hidden="true">►</i>' : '<i aria-hidden="true">⏳</i>'}<span>${guide.text.replace('@', guide.who ? name(guide.who) : 'Another cook')}</span>${guide.k && guide.at && guide.at !== station ? `<button data-go="${guide.at}" class="kgo">Go to ${ST[guide.at]}</button>` : ''}` : v.winner ? '' : '<span>No orders now. The next customer is on the way</span>', el = q('.knext'); if (el.dataset.h !== h) { el.dataset.h = h; el.innerHTML = h; } q('[data-bin]')?.classList.toggle('mark', guide?.k === 'bin');
    v.customers.forEach((c, i) => stall?.label('seat-' + i, !c ? '' : c.stage === 'pay' ? 'Take money' : guide?.k === 'c-' + c.id ? 'Serve' : '', '', null, guide?.k === 'c-' + c?.id ? 'next' : c?.stage === 'pay' ? 'then' : ''));
  }
  const way = (sign, word) => `<small class="kway" title="${word}"><u aria-hidden="true">${sign}</u><em>${word}</em></small>`; // how a dish gets made, on the line of the dish itself
  const ICO = { done: '✓', up: '●', miss: '○' };
  function tickets(n) { // the orders: what is finished, what is on my plate, what is missing, and which one is next
    const tk = v.customers.filter(Boolean), box = q('.ktickets'), seen = new Map(tk.map(c => [c.id, ticketOf(c, v, me, n)])), on = new Set(tk.flatMap(c => c.order).filter(d => cooking(v, d, n))), key = JSON.stringify([tk.map(c => [c.id, c.stage, seen.get(c.id)]), guide?.c, !!guide?.k, [...on]]); if (box.dataset.key === key) return; box.dataset.key = key; box.dataset.n = Math.max(3, tk.length);
    const old = new Map([...box.children].map(e => [+e.dataset.c, e])); for (const [id, e] of old) if (!tk.some(c => c.id === id)) e.remove();
    for (const c of tk) {
      let e = old.get(c.id); if (!e) { e = document.createElement('button'); e.dataset.c = c.id; box.append(e); } const x = seen.get(c.id), next = !!guide?.k && guide.c === c.id, wait = c.stage === 'wait'; set(e, 'className', `kticket ${c.stage} ${wait && x.hot ? 'hot' : ''} ${wait && x.fits ? 'fits' : ''} ${next ? 'next' : ''} ${e.classList.contains('late') ? 'late' : ''}`);
      const flag = !wait ? 'Take money' : x.serve ? 'Serve' : next ? 'Next' : '', h = (wait ? x.dishes.map(([d, st]) => `<span class="${st}${label(d).length > 9 ? ' long' : ''}${st === 'cook' && DISHES[d].pot && !on.has(d) ? ' kmix' : ''}">${ICO[st] ? `<u aria-hidden="true">${ICO[st]}</u>` : ''}${label(d)}${st !== 'cook' ? '' : on.has(d) ? way('⏳', 'Cooking') : DISHES[d].pot ? `<small>${DISHES[d].pot.map(i => RAW[i]).join(' + ')}</small>` : way('🔥', 'Grill')}</span>`).join('') : `<span>Bill ${peso(c.bill)}</span><span>Gave ${peso(c.paid)}</span>`) + (flag ? `<b>${next ? '► ' : ''}${flag}</b>` : ''); if (e.dataset.h !== h) { e.dataset.h = h; e.innerHTML = h + '<i></i>'; }
    }
  }
  slowTimer = setInterval(clock, 100);
  // What goes into what. Marks the dishes people are waiting for, and ingredients already in a pot.
  function recipes() {
    const el = q('.kbook'); el.hidden = !book; side(); q('[data-recipes]').setAttribute('aria-expanded', book); if (!book) return; const want = wants(), line = (ds, how) => `<li><b>${ds.map(d => `<span class="${want.has(d) ? 'need' : ''}">${label(d)}</span>`).join(' ')}</b><small>${how}</small></li>`;
    const h = `<div class="bh"><h2>Recipes</h2><button data-recipes aria-label="Close">✕</button></div><ul>${potsOf(v).map(d => { const pot = v.pots.find(p => (p.dish ? p.dish === d : p.items.length && p.items.every(i => DISHES[d].pot.includes(i)))); return `<li class="${want.has(d) ? 'need' : ''}"><b>${label(d)}${want.has(d) ? '<em>ordered</em>' : v.fresh?.includes(d) ? '<em>new</em>' : ''}</b><p>${DISHES[d].pot.map(i => `<span class="${pot?.items.includes(i) || pot?.dish ? 'in' : ''}">${RAW[i]}${RAW_EN[i] !== RAW[i].toLowerCase() ? `<small>${RAW_EN[i]}</small>` : ''}</span>`).join('<i>+</i>')}</p></li>`; }).join('')}
      ${line(grillsOf(v), 'Straight on the grill. Flip once.')}${line(['rice', ...drinksOf(v)], 'Always ready at Plating.')}</ul><div class="kkeys"><p class="key"><u>►</u>Your next step</p><p class="key"><i class="y"></i>Needs you now</p><p class="key"><u>●</u>Finished, bring it</p><p class="key"><i class="r"></i>Burnt, or none left</p><p class="key"><u>○</u>Still missing</p><p class="key"><u>✓</u>On your plate</p></div>`; if (el.dataset.h !== h) { const y = $('ul', el)?.scrollTop || 0; el.dataset.h = h; el.innerHTML = h; $('ul', el).scrollTop = y; }
  }
  function drawTill() {
    const el = q('.till'), c = v.customers.find(c => c?.id === till); if (!c || c.stage !== 'pay') { till = null; el.hidden = true; return; }
    const got = sum.reduce((a, b) => a + b, 0); el.hidden = false; el.innerHTML = `<div class="due"><span>Bill <b>${peso(c.bill)}</b></span><span>They gave <b>${peso(c.paid)}</b></span><button data-shut aria-label="Close">✕</button></div><div class="kcoins">${CASH.map(n => `<button data-cash="${n}" class="${n < 20 ? 'kcoin' : 'knote'}">${peso(n)}</button>`).join('')}</div><div class="row"><button data-undo ${sum.length ? '' : 'disabled'}>Undo</button><button data-give class="primary">Give ${peso(got)} change</button></div>`;
  }
  function draw() {
    const hand = v.hands[me], mine = playing();
    set(q('.kcash'), 'textContent', peso(v.cash)); set(q('.kfed'), 'textContent', `${v.served} fed${v.lost ? `, ${v.lost} left` : ''}`);
    const hh = !mine || !hand ? '' : `<span class="hold"><i>${hand.raw ? ICON[hand.raw] || '🧺' : '🍽️'}</i><span><small>In your hand</small><b>${hand.raw ? label(hand.raw) : hand.plate.map(label).join(', ') || 'Empty plate'}</b></span></span><button data-bin class="small">Throw away</button>`; if (q('.khand').dataset.h !== hh) { q('.khand').dataset.h = hh; q('.khand').innerHTML = hh; } sec.classList.toggle('holds', !!hh);
    for (const b of root.querySelectorAll('.kst [data-go]')) { b.setAttribute('aria-pressed', b.dataset.go === station); const h = v.order.filter(p => p !== me && v.at[p] === b.dataset.go).map(pip).join(''); if (b.lastChild.dataset.h !== h) { b.lastChild.dataset.h = h; b.lastChild.innerHTML = h; } }
    recipes(); drawTill(); clock(); stall?.floor(innerHeight - q('.kbottom').getBoundingClientRect().top); if (!stall) place();
  }
  function say(e) {
    const who = e.pid ? player(e.pid) : null, mine = e.pid === me; stall?.event(e);
    if (e.kind === 'happy') { sfx('till'); note(`+${peso(e.kept)}${e.tip ? `, with a ${peso(e.tip)} tip` : ''}`); } else if (e.kind === 'angry') { sfx('angry'); slam(e.paid ? 'Left without change!' : 'Gone hungry!', '#c42a15'); } else if (e.kind === 'arrive') sfx('arrive');
    else if (e.kind === 'burnt') { sfx('bad'); note(`${mine ? 'You' : name(e.pid)} threw out something burnt`, mine); } else if (e.kind === 'cooked') { sfx('clink'); note(`${DISHES[e.dish].name} is on the tray`, mine); } else if (e.kind === 'wrong' && mine) { sfx('bad'); note('That is not what they ordered. Check the ticket'); } else if (e.kind === 'served') { sfx('served'); note(`${mine ? 'Served!' : `${name(e.pid)} served a customer.`} Now take the money`, mine); } else sfx({ sizzle: 'sizzle', flip: 'flip', stir: 'stir', plate: 'plate', add: 'plate', shelf: 'plate', bin: 'slide' }[e.kind] || 'tap');
  }
  const note = (t, mine = true) => { const el = q('.ksay'); el.innerHTML = t; el.classList.toggle('far', !mine); clearTimeout(note.t); note.t = setTimeout(() => { el.textContent = ''; }, readMs(t)); };
  const draw2 = view => {
    const old = v; v = view; if (old && (old.winner && !v.winner || v.seq < old.seq || !old.order.includes(me) && playing())) { station = till = guide = seen = null; started = false; kitchen = ''; rung = new Set(); watch = idleWatch(); looked = 0; } // a new shift: stand where the server put you
    const d = view.now - Date.now(), t = performance.now(); off = off == null || off - d > 5000 ? d : Math.max(d, off - (t - heard) * .002); heard = t; /* the quickest message tells the time best: a slow one must not turn the clocks back */ signs = signsOf(v); const all = JSON.stringify(signs), first = !station; if (first) station = playing() ? v.at[me] : 'counter'; if (first || all !== kitchen) { kitchen = all; build(); } if (first) { stall?.go(station); if (v.fresh?.length && v.now - v.start < 20e3 && !v.winner) note(`New on the menu today: ${v.fresh.map(label).join(' and ')}`); }
    crew(); stall?.update(v, off, v.hands[me]); if (seen != null) for (const e of v.events) if (e.n > seen) say(e); seen = v.events.at(-1)?.n ?? 0; draw();
  };
  draw2.react = (pid, e) => stall?.react(pid, { '😂': 'laugh', '😭': 'sad', '😡': 'slam', '😘': 'kiss', '🎉': 'cheer', '👀': 'stare' }[e]);
  return draw2;
}
