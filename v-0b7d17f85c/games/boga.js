import { $, esc, act, name, pip, player, logLine, slam, table3d, no3d, toast, store } from '../app.js';
import { sfx, cut, heat, still } from '../sound.js';
const calm = matchMedia('(prefers-reduced-motion: reduce)');
// What an item is called, what it does, the word on its button, and a small drawing.
const ITEMS = {
  flash: ['Flashlight', 'See what the current load is. Only you know.', 'Look', '<path d="M4 13h13l5-4v14l-5-4H4z" fill="#e8b93c"/><path d="M22 9v14l7 3V6z" fill="#fff3c4"/><path d="M9 13v-2h4v2"/>'],
  broom: ['Broom', 'Sweep the current load out. Everyone sees what it was.', 'Sweep', '<path d="M27 4 15 17" stroke-width="3"/><path d="M12 14l6 6c-2 6-7 8-14 9 1-7 3-12 8-15z" fill="#d9a441"/><path d="M7 27l5-8M11 27l4-6"/>'],
  powder: ['Extra powder', 'If this shot booms, it blows out two lanterns.', 'Pack it in', '<path d="M11 9h10c5 5 7 9 7 14 0 4-3 6-12 6S4 27 4 23c0-5 2-9 7-14z" fill="#d8573c"/><path d="M11 9 9 4h14l-2 5z" fill="#f0b8a0"/><path d="M12 16h8M12 22h8M14 19h8" stroke="#fff"/>'],
  cake: ['Bibingka', 'Light one of your lanterns again.', 'Eat', '<path d="M2 20c6-6 22-6 28 0-6 8-22 8-28 0z" fill="#5a9a4a"/><ellipse cx="16" cy="17" rx="10" ry="6" fill="#f2c04c"/><path d="M12 15l4 2M18 14l3 2M13 19l4 1" stroke="#fff"/>'],
  lock: ['Padlock', 'Somebody misses their next turn. Tap who.', 'Lock', '<path d="M10 14V9a6 6 0 0 1 12 0v5" stroke-width="3"/><rect x="6" y="14" width="20" height="14" rx="3" fill="#d9a83a"/><path d="M16 19v4" stroke-width="3"/>'],
  flip: ['Baliktad', 'Turns the current load around: a boom becomes a dud, a dud becomes a boom.', 'Turn it', '<path d="M4 12h18l-5-6M28 20H10l5 6" stroke-width="3.4"/>'],
  phone: ['Text from Tita', 'Tita knows one of the later loads and tells only you.', 'Read it', '<rect x="8" y="3" width="16" height="26" rx="3" fill="#4a5a8a"/><rect x="11" y="7" width="10" height="15" fill="#dff0ff"/><path d="M13 11h6M13 15h4M15 26h2"/>'],
  grab: ['Sticky fingers', 'Take an item from somebody. Tap who.', 'Take', '<path d="M9 29c-3-4-5-8-5-12l3-1 3 4V6c0-3 4-3 4 0v-1c0-3 4-3 4 0v2c0-3 4-3 4 0v3c0-3 4-3 4 0v10c0 4-2 6-4 9z" fill="#e8a878"/>'],
  lumpia: ['Old lumpia', 'Half the time it lights two lanterns, half the time it blows one out.', 'Risk it', '<rect x="3" y="8" width="25" height="8" rx="4" fill="#d08a3a" transform="rotate(8 16 12)"/><rect x="4" y="17" width="25" height="8" rx="4" fill="#e0a04c" transform="rotate(-6 16 21)"/><path d="M9 12l3 1M18 13l3 1M10 22l3-.4M19 21l3-.4"/>'],
  uturn: ['U-turn', 'The turns go round the other way.', 'Turn around', '<path d="M8 29V13a7.500 7.500 0 0 1 15 0v9M17 17l6 6 6-6" stroke-width="3.4"/>'],
};
const icon = k => `<svg class="bgic" viewBox="0 0 32 32" fill="none" stroke="#221a16" stroke-width="1.8" stroke-linejoin="round" stroke-linecap="round" aria-hidden="true">${ITEMS[k][3]}</svg>`;
const STAR = '<svg viewBox="0 0 24 24" aria-hidden="true"><path class="ir" d="M8 4.500h8l1.500 3h-11zM9.500 4.500a2.500 3 0 0 1 5 0M6 18.500h12l1 3.500H5z"/><path class="gl" d="M7.500 8h9l1.500 5-1.500 5h-9L6 13z"/></svg>', stars = (n, of) => `<span class="bgstars" role="img" aria-label="${n} of ${of} lanterns lit">${Array.from({ length: of }, (_, i) => `<i class="${i < n ? '' : 'gone'}">${STAR}</i>`).join('')}</span>`;
const you = (p, me, a, b) => `${name(p)} ${p === me ? a : b}`, many = (n, w) => `${n} ${w}${n === 1 ? '' : 's'}`;
const CANNON = '<svg viewBox="0 0 80 200" aria-hidden="true"><g stroke="#2a2116" stroke-width="4" stroke-linejoin="round"><path d="M12 128h56M12 160h56" stroke-width="9"/><path d="M26 14h28l-3 40 4 60 5 60q0 14-20 14t-20-14l5-60 4-60z" fill="#4a3f39"/><path d="M27 60h26M24 118h32M21 166h38" stroke="#8a4a24"/><ellipse cx="40" cy="16" rx="18" ry="7" fill="#17120f"/><path d="M20 32h40" stroke="#7a2a1a" stroke-width="7"/></g></svg>';
// How long each thing stays on the screen (the server's bots wait just as long).
const TIME = { fire: 4600, load: 2300, round: 1600, won: 2600, skip: 1400, item: 2200, broom: 4200, flash: 3000, phone: 3400, left: 0 }, timeOf = e => TIME[e.k] ?? TIME[e.t];

export const art = () => `<div class="bgart">${CANNON}</div>`;
export const ending = v => ({ title: name(v.winner), sub: `win${player(v.winner).name && name(v.winner) === 'You' ? '' : 's'}`, note: [...v.order].sort((a, b) => v.score[b] - v.score[a]).map(p => `${name(p)} ${v.score[p]}`).join(' · ') });

export function mount(root, { me, redraw }) {
  root.innerHTML = `<section class="boga"><div class="bgflat"><div class="bgplate"></div><div class="bgcannon">${CANNON}</div></div><div class="bgsoot" aria-hidden="true"></div>
    <div class="bgpanel"><div class="bglog"></div><div class="bgsay" role="status"></div><div class="bgloads"></div><div class="bgwho"></div><div class="bgmine"></div><div class="bgdo"></div></div><div class="bgtip" role="tooltip" hidden></div></section>`;
  const q = s => $(s, root), box = q('.boga'), T3 = table3d(box); let v = null, look = null, score = {}, seen = 0, queue = [], playing = null, say = '', loading = null, target = null, picked = null, others = [], cannon = null, timers = [], known = {};
  const at = p => others.indexOf(p), later = (ms, f) => timers.push(setTimeout(() => box.isConnected && f(), ms)), lit = p => look.lives[p] ?? 0;
  if (T3) import('../table/boga3d.js').then(m => { if (box.isConnected) { cannon = m.createCannon(T3); if (v) table(); } }).catch(e => { if (box.isConnected) no3d(e); });

  /* ---------- pointing the cannon, in 3D or on the flat screen ---------- */
  function aim(p, now) {
    if (T3) { cannon?.aim(at(p), now); return; } const el = q(`.bgwho [data-p="${p}"]`), c = q('.bgcannon'); if (!el) return; const a = el.getBoundingClientRect(), b = c.getBoundingClientRect(), old = +c.dataset.a || 0; let to = Math.atan2(a.left + a.width / 2 - b.left - b.width / 2, b.top + b.height / 2 - a.top - a.height / 2) * 180 / Math.PI; to += Math.round((old - to) / 360) * 360; c.dataset.a = to; c.style.rotate = `${to}deg`;
  }
  function bang(e) {
    sfx(!e.boom ? 'pfft' : e.hit > 1 ? 'cbig' : 'cboom'); if (e.boom) sfx('bgout', 900); if (e.boom) navigator.vibrate?.(e.at === me ? 120 : 30); if (T3) cannon?.shoot(e.boom, at(e.at), e.hit > 1);
    else if (!calm.matches) { const c = q('.bgcannon'), a = (+c.dataset.a || 0) * Math.PI / 180, f = q('.bgflat'); for (let i = 0; i < (e.boom ? 9 : 3); i++) { const s = document.createElement('i'), far = e.boom ? 70 + i * 12 : 50; s.className = 'bgpuff'; f.append(s); s.animate([{ transform: `translate(${Math.sin(a) * 60}px, ${-Math.cos(a) * 60}px) scale(.3)`, opacity: .8 }, { transform: `translate(${Math.sin(a) * (60 + far) + (i % 3 - 1) * 34}px, ${-Math.cos(a) * (60 + far) + (i % 2 ? 18 : -18)}px) scale(${e.boom ? 1.5 : .8})`, opacity: 0 }], { duration: 1100 + i * 70, easing: 'ease-out' }).onfinish = () => s.remove(); } }
    if (e.boom && e.at === me) q('.bgsoot').animate({ opacity: [0, .8, .7, 0] }, { duration: 2600, easing: 'ease-in-out' });
  }

  /* ---------- playing back what happened, one thing at a time ---------- */
  const TELL = {
    flash: e => (e.by === me ? `It is a ${known[look.used.length] ? 'boom' : 'dud'}. Keep a straight face` : `${name(e.by)} looks inside the cannon`),
    powder: e => `${you(e.by, me, 'pack', 'packs')} in extra powder. A boom counts double now`,
    cake: e => `${you(e.by, me, 'eat', 'eats')} a bibingka and light${e.by === me ? '' : 's'} a lantern`, lock: e => `${you(e.by, me, 'lock', 'locks')} ${e.who === me ? 'you' : name(e.who)}. No next turn`,
    flip: e => `Baliktad! ${you(e.by, me, 'turn', 'turns')} the load around`, phone: e => { if (e.by !== me) return `${name(e.by)} got a text from Tita`; const k = Object.keys(known).map(Number).filter(k => k > look.used.length && !(k in e.had)); return k.length ? `Tita: "Load ${k[0] + 1} is a ${known[k[0]] ? 'boom' : 'dud'}, anak"` : 'Tita sent you a text'; },
    grab: e => `${you(e.by, me, 'take', 'takes')} ${ITEMS[e.got][0]} from ${e.who === me ? 'you' : name(e.who)}`, lumpia: e => (e.good ? `The lumpia was still good. ${name(e.by) === 'You' ? 'Your' : `${name(e.by)}’s`} lanterns light up` : `The lumpia was not good. ${you(e.by, me, 'lose', 'loses')} a lantern`), uturn: () => 'U-turn! The turns go round the other way',
  };
  function show(e) {
    const c = p => T3?.seats[at(p)], land = () => { look = e.look; }, tell = (html, tone = '') => { say = html; q('.bgsay').dataset.tone = tone; paint(); };
    if (e.t === 'round') { land(); look = { ...look, used: [], total: 0 }; if (e.round || e.final) slam(e.final ? 'Last round' : `Round ${e.round + 1}`, '#5a1f16'); cannon?.forget(); sfx('bglight', 500); tell(e.final && v.sudden ? 'Last round. Nothing can save your last lantern' : 'All lanterns are lit'); }
    else if (e.t === 'load') { land(); loading = e; sfx('bgload'); cannon?.show(e.booms, e.duds); tell(`${many(e.booms, 'boom')}, ${many(e.duds, 'dud')}. The order is a secret`); later(1500, () => { loading = null; sfx('bgshut'); paint(); }); }
    else if (e.t === 'fire') {
      const self = e.by === e.at, who = self ? (e.by === me ? 'yourself' : 'themselves') : e.at === me ? 'you' : name(e.at); aim(e.at); sfx('cturn'); tell(`${you(e.by, me, 'aim', 'aims')} at ${who}`, e.at === me ? 'me' : ''); if (T3) T3.setTurn(at(e.at)); if (!self) c(e.by)?.play('accuse');
      const burn = 1500 + e.n * 7 % 5 * 250; box.classList.add('tense'); heat(.8); sfx('heart', 300); // nobody knows how long the fuse is
      later(900, () => { heat(1); sfx('cfuse'); if (burn > 2200) sfx('heart', 1740); later(burn - 280, () => { cut('cfuse'); cut('heart', .12); still(.5); }); cannon?.light(burn); q('.bgcannon').classList.add('lit'); if (e.at === me) tell('Hold your breath', 'me'); });
      later(900 + burn, () => { box.classList.remove('tense'); q('.bgcannon').classList.remove('lit'); bang(e); land(); const lost = e.hit > 1 ? 'two lanterns' : 'a lantern'; tell(e.boom ? `BOOM! ${e.ko ? you(e.at, me, 'are out', 'is out') : `${you(e.at, me, 'lose', 'loses')} ${lost}`}` : `Click. A dud${self ? `. ${you(e.by, me, 'go', 'goes')} again` : ''}`, e.boom ? 'boom' : 'dud'); if (e.boom) c(e.at)?.play('sad'); else (self ? c(e.by) : c(e.at))?.play('laugh'); });
    } else if (e.t === 'item' && e.k === 'broom') { // first the sweeping, then what it was, long enough to read
      cannon?.sweep(); sfx('bgsweep'); c(e.by)?.play('play', { empty: true }); tell(`${you(e.by, me, 'sweep', 'sweeps')} the cannon out…`); later(1100, () => { land(); sfx(e.boom ? 'thud' : 'clink'); tell(`It was a ${e.boom ? 'BOOM' : 'dud'}`, e.boom ? 'boom' : 'dud'); });
    } else if (e.t === 'item') { land(); sfx({ cake: 'bgeat', lumpia: 'bgeat', lock: 'bglock', powder: 'bgpowder', phone: 'bgphone', flip: 'bgflip', uturn: 'bgflip', grab: 'bggrab', flash: 'bglook' }[e.k] || 'tap'); if (e.k === 'cake' || e.good) sfx('bglight', 900); if (e.good === false) { sfx('bad', 800); sfx('bgout', 1000); } c(e.by)?.play('play', { empty: true }); if (e.k === 'grab') c(e.who)?.play('sad'); tell(TELL[e.k](e)); }
    else if (e.t === 'skip') { sfx('bgchain'); land(); tell(`${you(e.by, me, 'are', 'is')} locked and miss${e.by === me ? '' : 'es'} a turn`); }
    else if (e.t === 'won') { land(); score = e.score; sfx('bgwon'); slam(`${player(e.by).name} is the last one!`, player(e.by).color); c(e.by)?.play('cheer', { long: 2.2 }); tell(`${you(e.by, me, 'are', 'is')} the last one standing. 3 points${e.right.includes(me) ? '. Your bet was right: one extra item' : ''}`); }
  }
  function next() {
    const e = queue.shift(); if (!e) { const was = playing; playing = null; if (was) { box.classList.remove('busy'); redraw(); } return; }
    playing = e; box.classList.add('busy'); show(e); const behind = queue.reduce((t, x) => t + timeOf(x), 0); if (behind > 12000) { queue = queue.slice(-2); } later(timeOf(e), next); // far behind (a phone that slept): jump ahead
  }

  /* ---------- the panel ---------- */
  const free = () => !playing && !v.winner && v.order.includes(me), myTurn = () => free() && v.turn === me, betting = () => free() && look.out.includes(me) && !v.bet && !v.final, item = () => v.items[me]?.find(x => x.id === picked);
  const blocked = k => (['cake', 'lumpia'].includes(k) ? (v.sealed.includes(me) ? 'Nothing saves your last lantern in this round.' : v.lives[me] >= v.max ? 'All your lanterns are lit.' : '') : k === 'flash' && v.known[v.now] !== undefined ? 'You already know this one.' : k === 'powder' && v.power > 1 ? 'It is full of powder already.' : k === 'phone' && v.total - v.now - 1 - Object.keys(v.known).filter(i => +i > v.now).length < 1 ? 'There is nothing left for Tita to tell.' : k === 'uturn' && v.order.length - v.out.length < 3 ? 'It makes no difference with two players.' : '');
  function can(p) { if (look.out.includes(p)) return false; const it = item(); if (betting()) return true; if (!myTurn()) return false; if (!it || !['lock', 'grab'].includes(it.k)) return !it; if (p === me) return false; return it.k === 'lock' ? !v.skip.includes(p) && !v.rest.includes(p) : v.items[p].some(x => x.k !== 'grab'); }
  function paint() {
    const u = look.used, now = u.length, all = playing?.t === 'round' ? 0 : look.total, gone = u.filter(x => (x.f ? !x.b : x.b)).length, left = look.booms - gone, kn = playing ? {} : v.known; if (!box.classList.contains('tense')) heat(v.winner ? 0 : Math.min(.68, .06 + (all > now ? .4 * left / (all - now) : 0) + .07 * look.out.length + (v.final ? .16 : 0))); // more booms left, more nerves
   
    q('.bgsay').innerHTML = playing ? say : v.winner ? '' : myTurn() ? 'Your turn' : betting() ? 'You are out. Who wins this round?' : `${name(v.turn)} ${v.turn === me ? 'have' : 'has'} the cannon`; if (!playing) q('.bgsay').dataset.tone = myTurn() ? 'mine' : '';
    const cell = i => { const b = loading ? i < loading.booms : i < now ? u[i].b : kn[i], state = loading ? 'open' : i < now ? 'past' : i === now ? 'now' : ''; return `<i class="${state} ${b === undefined ? '' : b ? 'boom' : 'dud'}" title="${i < now ? 'Gone' : i === now ? 'Next to fire' : 'Later'}${b === undefined ? '' : b ? ': boom' : ': dud'}">${b === undefined ? (i < now ? '·' : '?') : b ? '✹' : '–'}</i>`; };
    q('.bgloads').innerHTML = `<div class="bgrow">${Array.from({ length: all }, (_, i) => cell(i)).join('')}</div><small>${!all ? '&nbsp;' : v.track || loading ? `${loading ? '' : 'Left: '}<b class="boom">${many(left, 'boom')}</b> <b class="dud">${many(all - now - left, 'dud')}</b>` : `Loaded: <b class="boom">${many(look.booms, 'boom')}</b> <b class="dud">${many(all - look.booms, 'dud')}</b>`}${v.flipped && !playing ? ' <b>this one is turned around</b>' : ''}${look.power > 1 ? ' <b>double</b>' : ''}<span>${v.final && v.rounds > 1 ? 'Last round' : `Round ${v.round + 1} of ${v.rounds}`}</span></small>`;
    const bag = p => (playing ? look.items[p] || [] : v.items[p].map(x => x.k)), list = v.order.includes(me) ? [me, ...others] : others; box.classList.toggle('many', list.length > 4); q('.bgwho').style.setProperty('--all', list.length); q('.bgwho').style.setProperty('--n', list.length > 4 ? Math.ceil(list.length / 2) : list.length);
    q('.bgwho').innerHTML = list.map(p => { const off = look.out.includes(p), lock = (playing ? look.skip : v.skip).includes(p), l = off || p === me ? [] : bag(p), ok = can(p); return `<div class="bgp ${off ? 'out' : ''} ${ok ? 'can' : ''} ${target === p ? 'on' : ''} ${!playing && v.turn === p && !v.winner ? 'turn' : ''}" style="--c:${player(p).color}"><button data-p="${p}" aria-pressed="${target === p}" ${ok ? '' : 'disabled'}><span class="bgname">${pip(p)}<span>${name(p)}</span><b title="Points">${score[p] ?? 0}</b></span>${off ? '<em>out</em>' : stars(lit(p), v.max)}${lock && !off ? ' <em>locked</em>' : ''}</button>${l.length ? `<button class="bgbag" data-bag="${p}" aria-label="${name(p)} has ${l.map(k => ITEMS[k][0]).join(', ')}. What do they do?">${l.map(k => `<span data-note="${k}">${icon(k)}</span>`).join('')}</button>` : off || p === me ? '' : '<small>No items</small>'}</div>`; }).join('');
    const mine = playing ? (look.items[me] || []).map((k, id) => ({ k, id: -id - 1 })) : v.items[me] || [], it = item(); q('.bgmine').innerHTML = look.out.includes(me) || !v.order.includes(me) ? '' : mine.map(x => `<button data-item="${x.id}" data-note="${x.k}" aria-pressed="${x.id === picked}" class="${x.id === picked ? 'on' : ''}" aria-label="${ITEMS[x.k][0]}. ${ITEMS[x.k][1]}">${icon(x.k)}</button>`).join('') || '<small>You have no items</small>';
    let h; if (!v.order.includes(me)) h = '<p>You are watching. You join in next game.</p>';
    else if (betting()) h = target ? `<p>Right means one extra item next round.</p><button class="primary" data-go="bet">Bet on ${name(target)}</button>` : '<p>Tap a name. If you are right, you get one extra item next round.</p>';
    else if (look.out.includes(me)) h = `<p>${v.bet ? `Your bet: ${name(v.bet)}` : playing ? '' : v.final ? 'You are out. Enjoy the show.' : 'You are out until the next round.'}</p>`;
    else if (it) { const [title, text, verb] = ITEMS[it.k], no = blocked(it.k), who = ['lock', 'grab'].includes(it.k), here = myTurn(); h = it.k === 'grab' && here && target ? `<p><b>${title}</b> Take what from ${name(target)}?</p><span class="bgtake">${v.items[target].filter(x => x.k !== 'grab').map(x => `<button data-take="${x.id}" data-note="${x.k}" aria-label="Take ${ITEMS[x.k][0]}. ${ITEMS[x.k][1]}">${icon(x.k)}</button>`).join('')}</span>` : `<p><b>${title}</b> ${here && no ? no : text}</p>${here ? `<button class="primary" data-go="use" ${no || (who && !target) ? 'disabled' : ''}>${it.k === 'lock' && target ? `Lock ${name(target)}` : verb}</button>` : ''}`; }
    else if (myTurn()) h = target ? `<button class="bgfire" data-go="fire">Fire at ${target === me ? 'yourself' : name(target)}</button>` : '<p>Tap who to aim at, or use an item first. A dud at yourself means you go again.</p>';
    else h = playing ? '' : `<p class="bglast">${v.log.slice(-1).map(logLine).join('')}</p>`; // while something is shown, the log would give the end away
    q('.bgdo').innerHTML = h; if (T3) table(); if (tipOn) { const l = q(`[data-bag="${tipOn.p}"]`), el = tipOn.all ? l : [...(tipOn.p ? l : box)?.querySelectorAll(`[data-note="${tipOn.k}"]`) || []][0]; if (el) note(el, tipOn.all); else note(null); }
  }
  function table() {
    if (T3.seat(others.map(player), look.out)) cannon?.forget(); others.forEach((p, i) => { T3.seats[i].setHand(0); T3.tag(i, `${name(p)} <span class="bgtag">${look.out.includes(p) ? 'out' : stars(lit(p), v.max)}</span>`); });
    cannon?.lanterns(others.map((p, seat) => ({ seat, on: lit(p), of: v.max }))); cannon?.power(look.power > 1); T3.setRing('#c9a65c', v.order.length - look.out.length > 2 ? v.dir : 0); if (!playing) T3.setTurn(at(v.turn)); T3.setInset(q('.bgpanel').offsetHeight);
  }
  /* ---------- what an item does: point at it with the mouse, hold it, or tap somebody's items. This never uses an item and never aims ---------- */
  const tipEl = q('.bgtip'); let tipOn = null, holding = 0, held = false, from = null;
  function note(el, all = false) {
    tipEl.hidden = !el; if (!el) { tipOn = null; return; } const b = el.closest('[data-bag]'), p = b?.dataset.bag, k = el.dataset.note, kinds = all ? [...new Set([...b.querySelectorAll('[data-note]')].map(x => x.dataset.note))] : [k], n = k => (all ? b.querySelectorAll(`[data-note="${k}"]`).length : 1); tipOn = { p, k, all };
    tipEl.innerHTML = `${p ? `<small>${pip(p)}${name(p)} has</small>` : ''}${kinds.map(k => `<div>${icon(k)}<p><b>${ITEMS[k][0]}${n(k) > 1 ? ` x${n(k)}` : ''}</b>${ITEMS[k][1].replace(' Tap who.', '')}</p></div>`).join('')}`;
    const r = (all ? b : el).getBoundingClientRect(), t = tipEl.getBoundingClientRect(), x = Math.max(8, Math.min(innerWidth - t.width - 8, r.left + r.width / 2 - t.width / 2)), y = r.top - t.height - 10; tipEl.style.left = x + 'px'; tipEl.style.top = Math.max(8, y) + 'px'; // always above, so the finger and the buttons stay free
  }
  const small = e => e.target.closest?.('[data-note]'), finger = e => e.pointerType !== 'mouse', leave = () => { clearTimeout(holding); holding = 0; };
  box.addEventListener('pointerover', e => { if (!finger(e) && !tipOn?.all) note(small(e)); }); box.addEventListener('pointerleave', e => { if (!finger(e) && !tipOn?.all) note(null); });
  box.addEventListener('focusin', e => { if (e.target.matches(':focus-visible')) { const bag = e.target.matches('[data-bag]'); note(bag ? e.target : small(e), bag); } }); box.addEventListener('focusout', () => { if (!tipOn?.all) note(null); });
  box.addEventListener('pointerdown', e => { held = false; leave(); const bag = e.target.closest('[data-bag]'), el = small(e); if (tipOn && !bag) note(null); if (!finger(e) || !el || bag) return; from = [e.clientX, e.clientY]; holding = setTimeout(() => { held = true; if (el.isConnected) note(el); }, 350); });
  box.addEventListener('pointermove', e => { if (holding && from && Math.hypot(e.clientX - from[0], e.clientY - from[1]) > 12) leave(); }); for (const k of ['pointerup', 'pointercancel']) box.addEventListener(k, leave);
  box.addEventListener('contextmenu', e => { if (small(e)) e.preventDefault(); }); box.addEventListener('keydown', e => { if (e.key === 'Escape' && tipOn) note(null); });
  if (!store.get('bogatip')) { store.set('bogatip', '1'); later(9000, () => toast(matchMedia('(pointer: coarse)').matches ? 'Tap somebody\'s items to see what they do' : 'Point at an item to see what it does')); }
  box.onclick = e => {
    if (held) { held = false; return; } // that was a long press, only to read
    const b = e.target.closest('button'); if (!b || b.disabled) return; const { p, item: id, go, take, bag } = b.dataset;
    if (bag) { if (tipOn?.all && tipOn.p === bag) note(null); else note(b, true); return; }
    if (p) { target = target === p ? null : p; if (target && !item() && !betting()) aim(target); sfx('tap'); paint(); }
    else if (id) { picked = picked === +id ? null : +id; target = null; sfx('tap'); paint(); }
    else if (take) { act({ type: 'item', id: picked, who: target, item: +take }); picked = target = null; }
    else if (go) { b.disabled = true; act(go === 'bet' ? { type: 'bet', who: target } : go === 'use' ? { type: 'item', id: picked, ...(target && { who: target }) } : { type: 'fire', at: target }); if (go !== 'bet') picked = null; target = null; }
  };
  return view => {
    const first = !v, had = v?.known || {}; v = view; const i = Math.max(0, v.order.indexOf(me)), seat = v.order.includes(me); others = [...v.order.slice(i + (seat ? 1 : 0)), ...v.order.slice(0, i)];
    if (target && (!v.order.includes(target) || v.out.includes(target))) target = null; if (picked && !item()) picked = null; known = { ...known, ...v.known };
    const fresh = v.events.filter(e => e.n > seen).map(e => ({ ...e, had })); seen = v.events.at(-1)?.n ?? seen;
    if (first && !(v.round === 0 && fresh.length < 3 && fresh.at(-1)?.t === 'load')) { look = fresh.at(-1).look; score = v.score; } else { look ||= fresh[0].look; for (const e of fresh) { if (e.t === 'load') known = { ...v.known }; if (e.t !== 'left') queue.push(e); } }
    if (!playing && queue.length) return next(); if (!playing) { look = v.events.at(-1).look; score = v.score; known = { ...v.known }; } paint();
  };
}
