import { $, esc, act, name, pip, player, logLine, slam, table3d, no3d, toast, store } from '../app.js';
import { SCENE, SHOWN, chance, lasts, nextUp, rateOf, reason, shot, tail, timeOf } from '../shared/boga.js';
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
const STAR = '<svg viewBox="0 0 24 24" aria-hidden="true"><path class="ir" d="M8 4.500h8l1.500 3h-11zM9.500 4.500a2.500 3 0 0 1 5 0M6 18.500h12l1 3.500H5z"/><path class="gl" d="M7.500 8h9l1.500 5-1.500 5h-9L6 13z"/></svg>', stars = (n, of, now = 0) => `<span class="bgstars" role="img" aria-label="${n} of ${of} lanterns lit">${Array.from({ length: of }, (_, i) => `<i class="${i < n ? '' : 'gone'}${(now > 0 && i < n && i >= n - now) || (now < 0 && i === n) ? ' now' : ''}">${STAR}</i>`).join('')}</span>`;
const you = (p, me, a, b) => `${name(p)} ${p === me ? a : b}`, many = (n, w) => `${n} ${w}${n === 1 ? '' : 's'}`;
const CANNON = '<svg viewBox="0 0 80 200" aria-hidden="true"><g stroke="#2a2116" stroke-width="4" stroke-linejoin="round"><path d="M12 128h56M12 160h56" stroke-width="9"/><path d="M26 14h28l-3 40 4 60 5 60q0 14-20 14t-20-14l5-60 4-60z" fill="#4a3f39"/><path d="M27 60h26M24 118h32M21 166h38" stroke="#8a4a24"/><ellipse cx="40" cy="16" rx="18" ry="7" fill="#17120f"/><path d="M20 32h40" stroke="#7a2a1a" stroke-width="7"/></g></svg>';
const big = t => t[0].toUpperCase() + t.slice(1), kind = b => (b ? 'BOOM' : 'dud'), lanterns = n => (n === 1 ? 'one lantern' : n === 2 ? 'two lanterns' : `${n} lanterns`), thing = k => ITEMS[k][0];

export const art = () => `<div class="bgart">${CANNON}</div>`;
export const ending = v => ({ title: name(v.winner), sub: `win${player(v.winner).name && name(v.winner) === 'You' ? '' : 's'}`, note: `${v.why ? `<b class="bgwhy">${reason(v, name)}.</b> ` : ''}<span>${[...v.order].sort((a, b) => v.score[b] - v.score[a]).map(p => `${name(p)} ${v.score[p]}`).join(' · ')}</span>` });

export function mount(root, { me, redraw }) {
  root.innerHTML = `<section class="boga"><div class="bgflat"><div class="bgplate"></div><div class="bgcannon">${CANNON}</div><div class="bgitem" aria-hidden="true"></div></div><div class="bgsoot" aria-hidden="true"></div>
    <div class="bgpanel"><div class="bglog"></div><div class="bgtop"><div class="bgsay" role="status"></div><div class="bguse" role="status"></div><button class="bgtrail" aria-expanded="false" hidden></button></div><div class="bgloads"></div><div class="bgwho"></div><div class="bgmine"></div><div class="bgdo"></div></div><div class="bgpast" hidden></div><div class="bgtip" role="tooltip" hidden></div></section>`;
  const q = s => $(s, root), box = q('.boga'), T3 = table3d(box); let v = null, look = null, score = {}, seen = 0, queue = [], playing = null, say = '', loading = null, target = null, picked = null, others = [], cannon = null, timers = [], known = {}, scene = null, rate = 1, past = [], stays = 0, right = false, shown = null;
  const at = p => others.indexOf(p), later = (ms, f) => timers.push(setTimeout(() => box.isConnected && f(), ms * rate)), lit = p => look.lives[p] ?? 0;
  if (T3) import('../table/boga3d.js').then(m => { if (box.isConnected) { cannon = m.createCannon(T3); if (v) table(); T3.warm(); /* every item is ready before somebody uses it */ } }).catch(e => { if (box.isConnected) no3d(e); });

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
  const land = e => { look = e.look; known = { ...e.mine }; };
  // An item is a small scene for the whole table: who uses what on whom (at once), then what it changed (from `hit` on). Only its owner reads what it told them.
  const on = p => (p === me ? 'you' : name(p)), has = (p, a, b) => `${name(p)} ${p === me ? a : b}`, who = (p, word = name(p)) => `<span class="bgby">${pip(p)}<b>${word}</b></span>`;
  const EFFECT = { // [what it changed, its colour (true for a boom, false for a dud)]. How long a line stays goes by its words: see shared/boga.js
    flash: e => (e.saw ? [`This load is a ${kind(e.saw.b)}`, e.saw.b] : [`Only ${on(e.by)} saw it`]),
    broom: e => [`A ${kind(e.boom)}, swept out${e.powder ? '. The powder too' : ''}`, e.boom],
    powder: () => ['This shot counts double', true],
    cake: () => ['One lantern lit again', 'good'],
    lock: e => [`${has(e.who, 'miss', 'misses')} the next turn`, e.who === me ? 'me' : ''],
    flip: e => { const b = e.mine?.[e.look.used.length]; return b === undefined ? ['Boom is dud, dud is boom'] : [`Now this load is a ${kind(b)}`, b]; },
    phone: e => (e.saw ? [`Load ${e.saw.i + 1} is a ${kind(e.saw.b)}`, e.saw.b] : [`Only ${on(e.by)} read it`]),
    grab: e => [`${thing(e.got)} is taken`, e.who === me ? 'me' : ''],
    lumpia: e => (e.good ? [`Still good: ${lanterns(e.lit || 1)} lit`, 'good'] : [`Gone bad: one lantern out${e.look.out.includes(e.by) ? `. ${has(e.by, 'are out', 'is out')}` : ''}`, true]),
    uturn: () => ['Turns go the other way'],
  };
  // The small line under it says from the start what the item is for, and stays as long as the sign.
  const DOES = { flash: 'Shows its owner what is loaded', broom: 'Sweeps out the current load', powder: 'A boom blows out two lanterns', cake: 'Lights one lantern', lock: 'Locks somebody for one turn', flip: 'Turns around the current load', phone: 'Tells its owner a later load', grab: 'Takes an item from somebody', lumpia: 'Lights two lanterns, or blows one out', uturn: 'Turns the order around' }, tone = t => (t === true ? 'boom' : t === false ? 'dud' : t || '');
  const uses = e => `${who(e.by)} ${e.by === me ? 'use' : 'uses'} <b class="bgwhat">${thing(e.k)}</b>${e.who ? ` on ${who(e.who, on(e.who))}` : ''}`;
  // The sign under the picture, always in the same place.
  function banner(k, by, head, eff, small = '', wait) { const el = q('.bguse'); el.innerHTML = `${icon(k)}<p>${head}</p><strong>${eff[0] || '&nbsp;'}</strong><small>${small}</small>`; el.dataset.tone = wait ? 'wait' : tone(eff[1]); el.style.setProperty('--c', player(by).color); el.classList.add('on'); }
  function useItem(e) {
    const T = SCENE[e.k], was = look.items, head = uses(e), eff = EFFECT[e.k](e) /* now, while everybody in it still has a name */, c = p => T3?.seats[at(p)]; scene = { e, was, i: (was[e.by] || []).indexOf(e.k), j: e.got ? (was[e.who] || []).indexOf(e.got) : -1 }; say = ''; T3?.setTurn(at(e.by)); sfx('bgtake'); banner(e.k, e.by, head, [], DOES[e.k], true); paint();
    const here = p => p === me || at(p) >= 0; if (T3) { if (here(e.by) && (!e.who || here(e.who))) cannon?.use(e, { by: at(e.by), to: e.who ? at(e.who) : null, rate, mine: e.by === me, count: e.look.lives[e.by] ?? 0 }); } else flatItem(e);
    later(T.go, () => sfx({ cake: 'bgeat', lumpia: 'bgcrisp', lock: 'bgchain', powder: 'bgpowder', phone: 'bgphone', flip: 'bgflip', uturn: 'bgturn', grab: 'bggrab', flash: 'bglook', broom: 'bgsweep' }[e.k]));
    later(T.hit, () => { scene.done = true; land(e); const s = { cake: 'bglight', lock: 'bglock', broom: e.boom ? 'thud' : 'clink', lumpia: e.good ? 'bglight' : 'bgout', grab: 'bgtake' }[e.k]; if (s) sfx(s); if (e.good === false) { sfx('bad'); c(e.by)?.play('sad'); } if (e.k === 'lock' || e.k === 'grab') c(e.who)?.play('sad'); banner(e.k, e.by, head, eff, DOES[e.k]); remember(e, head, eff); paint(); });
  }
  // Without 3D the item itself, large, goes from its owner to the cannon and on to where it works.
  function flatItem(e) {
    const el = q('.bgitem'), T = SCENE[e.k], stage = q('.bgflat').getBoundingClientRect(), low = Math.max(-10, stage.height / 2 - 104), mid = p => { const r = q(`.bgwho [data-p="${p}"]`)?.getBoundingClientRect(), x = r ? r.left + r.width / 2 - stage.left - stage.width / 2 : 0, w = stage.width / 2 - 58; return [Math.max(-w, Math.min(w, x)), low]; } /* above somebody's place, clear of the sign */, home = [Math.min(stage.width / 2 - 60, 104), 0], P = ([x, y], s = 1, r = 0) => `translate(${x}px, ${y}px) scale(${s}) rotate(${r}deg)`, all = T.all * rate; el.innerHTML = icon(e.k);
    if (calm.matches) { el.animate([{ transform: P(home), opacity: 0 }, { transform: P(home), opacity: 1, offset: .08 }, { transform: P(home), opacity: 1, offset: .92 }, { transform: P(home), opacity: 0 }], { duration: all }); return; }
    const a = mid(e.by), b = e.who ? mid(e.who) : null, turn = { flip: 180, uturn: 360, broom: -32, powder: 130, flash: -8 }[e.k] || 0, work = ['broom', 'powder', 'flash'].includes(e.k) ? [46, -12] : home, end = e.k === 'lock' ? b : e.k === 'grab' ? a : work, s = e.k === 'lock' ? .75 : 1.1, f = (ms, p, size, r, op = 1) => ({ offset: Math.min(1, ms / T.all), transform: P(p, size, r), opacity: op, easing: 'ease-in-out' });
    el.animate([f(0, a, .4, 0, 0), f(420, home, 1.15, 0), f(T.go, home, 1.15, 0), ...(e.k === 'grab' ? [f((T.go + T.hit) / 2, b, .8, 0)] : e.k === 'broom' ? [f(T.go + 400, work, 1.1, turn), f(T.go + 800, work, 1.1, 22)] : []), f(T.hit, end, s, turn), f(T.all - 300, end, s, turn), f(T.all, end, .5, turn, 0)], { duration: all });
  }
  /* ---------- what just happened, to look back at ---------- */
  function remember(e, head = e.t === 'item' && uses(e), eff = e.t === 'item' && EFFECT[e.k](e)) {
    if (e.t === 'item') { past.push({ k: e.k, by: e.by, who: e.who, tone: tone(eff[1]), text: head, eff: eff[0] }); }
    else if (e.t === 'fire') past.push({ by: e.by, who: e.at, tone: e.boom ? 'boom' : 'dud', text: `${who(e.by)} ${e.by === me ? 'fire' : 'fires'} at ${who(e.at, e.at === e.by ? (e.at === me ? 'yourself' : 'themselves') : on(e.at))}`, eff: e.boom ? `BOOM. ${big(lanterns(e.hit))} gone${e.ko ? `. ${has(e.at, 'are out', 'is out')}` : ''}` : 'A dud' });
    else if (e.t === 'skip') { const l = e.all || [e.by]; past.push({ k: 'lock', by: e.by, tone: '', text: `${l.map(p => who(p, p === e.by ? name(p) : on(p))).join(' ')} ${l.length > 1 || e.by === me ? 'miss' : 'misses'} a turn`, eff: l.length > 1 ? 'The padlocks come off' : 'The padlock comes off' }); }
    else if (e.t === 'load') past.push({ tone: '', text: 'The cannon is loaded again', eff: `${many(e.booms, 'boom')}, ${many(e.duds, 'dud')}` });
    past = past.slice(-12); trail();
  }
  const mark = x => (x.k ? icon(x.k) : `<i class="bgshot ${x.tone}">${x.tone === 'boom' ? '✹' : x.tone === 'dud' ? '–' : '+'}</i>`);
  function trail() {
    const l = past.filter(x => x.by).slice(-3).reverse(), b = q('.bgtrail'), p = q('.bgpast'); b.hidden = !l.length; b.innerHTML = '<small>Just now</small>' + l.map(x => `<span>${pip(x.by)}${mark(x)}${x.who && x.who !== x.by ? pip(x.who) : ''}</span>`).join(''); b.setAttribute('aria-label', `What just happened${l[0] ? `: ${l[0].text.replace(/<[^>]+>/g, '')}. ${l[0].eff}` : ''}`);
    if (!p.hidden) p.innerHTML = `<h3>What just happened</h3><ol>${[...past].reverse().map(x => `<li data-tone="${x.tone}">${mark(x)}<p>${x.text}<b class="bgeff">${x.eff}</b></p></li>`).join('')}</ol>`;
  }
  function lookBack(open) { const p = q('.bgpast'); p.hidden = !open; q('.bgtrail').setAttribute('aria-expanded', open); if (open) { p.style.height = Math.max(220, box.offsetHeight - q('.bgpanel').offsetHeight - 14) + 'px'; trail(); p.scrollTop = 0; } }
  function show(e) {
    const c = p => T3?.seats[at(p)], tell = (html, tone = '') => { say = html; q('.bgsay').dataset.tone = tone; paint(); };
    if (e.t === 'round') { land(e); shown = { round: e.round, final: e.round === v.rounds - 1 }; look = { ...look, used: [], total: 0 }; if (e.round || e.final) slam(e.final ? 'Last round' : `Round ${e.round + 1}`, '#5a1f16'); cannon?.forget(); sfx('bglight', 500); tell(!e.final ? 'All lanterns are lit' : v.sudden ? 'Last round: no second chances' : 'Last round. Lanterns lit again'); }
    else if (e.t === 'load') { land(e); right = false; remember(e); loading = e; sfx('bgload'); cannon?.show(e.booms, e.duds); tell(`${many(e.booms, 'boom')}, ${many(e.duds, 'dud')}, shuffled`); later(1600, () => { loading = null; sfx('bgshut'); paint(); }); }
    else if (e.t === 'fire') {
      const self = e.by === e.at, who = self ? (e.by === me ? 'yourself' : 'themselves') : e.at === me ? 'you' : name(e.at); aim(e.at); sfx('cturn'); tell(`${you(e.by, me, 'aim', 'aims')} at ${who}`, e.at === me ? 'me' : ''); if (T3) T3.setTurn(at(e.at)); if (!self) c(e.by)?.play('accuse');
      const S = shot(e), burn = S.bang - S.lit; box.classList.add('tense'); heat(.8); sfx('heart', 300); // nobody knows how long the fuse is
      later(S.lit, () => { heat(1); sfx('cfuse'); if (burn > 2200) sfx('heart', 1740); later(burn - 280, () => { cut('cfuse'); cut('heart', .12); still(.5); }); cannon?.light(burn); q('.bgcannon').classList.add('lit'); });
      later(S.bang, () => { box.classList.remove('tense'); q('.bgcannon').classList.remove('lit'); bang(e); land(e); const lost = e.hit > 1 ? 'two lanterns' : 'one lantern'; tell(e.boom ? `BOOM! ${e.ko ? you(e.at, me, 'are out', 'is out') : `${you(e.at, me, 'lose', 'loses')} ${lost}`}` : self ? `Dud! ${you(e.by, me, 'go', 'goes')} again` : 'Click. A dud', e.boom ? 'boom' : 'dud'); remember(e); if (e.boom) c(e.at)?.play('sad'); else (self ? c(e.by) : c(e.at))?.play('laugh'); });
    } else if (e.t === 'item') useItem(e);
    else if (e.t === 'skip') { sfx('bgfree', 350); land(e); say = ''; scene = { e }; { const l = e.all || [e.by], many = l.length > 1; const far = l.length - SHOWN, first = [...l].sort((a, b) => (b === me) - (a === me)).slice(0, SHOWN); banner('lock', e.by, `${first.map(p => who(p, p === first[0] ? name(p) : on(p))).join(' ')}${far > 0 ? ` and ${far} more` : ''}`, [`${many || e.by === me ? 'Miss' : 'Misses'} this turn`, l.includes(me) ? 'me' : '']); } remember(e); paint(); }
    else if (e.t === 'won') { land(e); right = e.right.includes(me); score = e.score; sfx('bgwon'); slam(`${player(e.by).name} is the last one!`, player(e.by).color); c(e.by)?.play('cheer', { long: 2.2 }); tell(`${you(e.by, me, 'win', 'wins')} the round. 3 points`); }
  }
  // The last line of a move stays a little longer than the move (tail): the buttons are back, and whatever comes next waits for it.
  function hold(ms) { clearTimeout(stays); stays = setTimeout(() => { stays = 0; if (!box.isConnected) return; q('.bguse').classList.remove('on'); if (queue.length) next(); else paint(); }, ms); }
  function next() {
    if (scene) { scene = null; if (queue.length) q('.bguse').classList.remove('on'); cannon?.end(); } const e = queue.shift(); rate = 1; if (!e) { const was = playing; playing = null; if (was) { box.classList.remove('busy'); if (v.winner) q('.bguse').classList.remove('on'); else hold(tail(v.speed)); redraw(); } return; }
    playing = e; rate = rateOf(e, v.speed); if (e.t === 'item') lookBack(false); box.classList.add('busy'); show(e); const behind = queue.reduce((t, x) => t + timeOf(x), 0); if (behind > 18000) { for (const x of queue.slice(0, -2)) remember(x); queue = queue.slice(-2); right = false; } const rest = tail(v.speed), over = () => box.isConnected && next(); timers.push(setTimeout(() => (queue.length || v.winner ? timers.push(setTimeout(over, rest)) : over()), lasts(e, v.speed) - rest)); // far behind (a phone that slept): jump ahead
  }

  /* ---------- the panel ---------- */
  const free = () => !playing && !v.winner && v.order.includes(me), myTurn = () => free() && v.turn === me, betting = () => free() && look.out.includes(me) && !v.bet && !v.final, item = () => v.items[me]?.find(x => x.id === picked);
  const blocked = k => (['cake', 'lumpia'].includes(k) ? (v.sealed.includes(me) ? 'Nothing saves your last lantern in this round.' : v.lives[me] >= v.max ? 'All your lanterns are lit.' : '') : k === 'flash' && v.known[v.now] !== undefined ? 'You already know this one.' : k === 'powder' && v.power > 1 ? 'It is full of powder already.' : k === 'phone' && v.total - v.now - 1 - Object.keys(v.known).filter(i => +i > v.now).length < 1 ? 'There is nothing left for Tita to tell.' : k === 'uturn' && v.order.length - v.out.length < 3 ? 'It makes no difference with two players.' : '');
  function can(p) { if (look.out.includes(p)) return false; const it = item(); if (betting()) return true; if (!myTurn()) return false; if (!it || !['lock', 'grab'].includes(it.k)) return !it; if (p === me) return false; return it.k === 'lock' ? !v.skip.includes(p) && !v.rest.includes(p) : v.items[p].some(x => x.k !== 'grab'); }
  // While an item is used its place in the bag stays open, and something that was taken shows up new.
  function bagNow(p) { if (!scene?.was) return (look.items[p] || []).map(k => ({ k })); const { e, was, i, j, done } = scene, l = (was[p] || []).map((k, n) => ({ k, gone: (p === e.by && n === i) || (done && p === e.who && n === j) })); if (done && e.got && p === e.by) l.push({ k: e.got, fresh: true }); return look.out.includes(p) ? [] : l; }
  const aimed = () => (playing ? (playing.t === 'fire' && look !== playing.look ? playing.at : null) : target && myTurn() && !item() ? target : null), SIGHT = '<svg class="bgsight" viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="7"/><path d="M12 1v7M12 16v7M1 12h7M16 12h7"/></svg>';
  function paint() {
    if (!playing || !shown) shown = { round: v.round, final: v.final, bet: v.bet }; const bet = v.bet || shown.bet; // while a scene plays, the round and the bet are those of the scene: a new number would give the end away
    const u = look.used, now = u.length, all = playing?.t === 'round' ? 0 : look.total, gone = u.filter(x => (x.f ? !x.b : x.b)).length, left = look.booms - gone, kn = playing ? known : v.known, next = v.winner && !playing ? null : playing ? (scene && nextUp(v.order, scene.e.all?.at(-1) ?? scene.e.by, look.dir, look.out, look.skip)) : nextUp(v.order, v.turn, v.dir, v.out, v.skip), flipped = playing ? look.flipped : v.flipped; if (!box.classList.contains('tense')) heat(v.winner ? 0 : Math.min(.68, .06 + (all > now ? .4 * left / (all - now) : 0) + .07 * look.out.length + (shown.final ? .16 : 0))); // more booms left, more nerves
   
    q('.bgsay').innerHTML = playing || stays ? say : v.winner ? '' : myTurn() ? (aimed() ? `You aim at ${target === me ? 'yourself' : name(target)}` : 'Your turn: aim the cannon') : betting() ? 'You are out. Who wins this round?' : `${name(v.turn)} ${v.turn === me ? 'have' : 'has'} the cannon`; if (!playing && !stays) q('.bgsay').dataset.tone = myTurn() ? 'mine' : '';
    const cell = i => { const b = loading ? i < loading.booms : i < now ? u[i].b : kn[i], state = loading ? 'open' : i < now ? 'past' : i === now ? 'now' : ''; return `<i class="${state} ${b === undefined ? '' : b ? 'boom' : 'dud'}" title="${i < now ? 'Gone' : i === now ? 'Next to fire' : 'Later'}${b === undefined ? '' : b ? ': boom' : ': dud'}">${b === undefined ? (i < now ? '·' : '?') : b ? '✹' : '–'}</i>`; };
    q('.bgloads').innerHTML = `<div class="bgrow">${Array.from({ length: all }, (_, i) => cell(i)).join('')}</div><small>${!all ? '&nbsp;' : v.track || loading ? `${loading ? '' : '<u>Left:</u> '}<b class="boom">${many(left, 'boom')}</b> <b class="dud">${many(all - now - left, 'dud')}</b>` : `Loaded: <b class="boom">${many(look.booms, 'boom')}</b> <b class="dud">${many(all - look.booms, 'dud')}</b>`}${look.power > 1 ? `<b class="bgon">${icon('powder')}double</b>` : ''}${flipped ? `<b class="bgon">${icon('flip')}turned</b>` : ''}${next && (v.order.length - look.out.length > 2 || next === (scene?.e.by || v.turn)) ? `<b class="bgnext">Next: ${next === me ? 'you' : name(next)}${next === (scene?.e.by || v.turn) ? ' again' : ''}</b>` : ''}<span>${shown.final && v.rounds > 1 ? 'Last round' : `Round ${shown.round + 1} of ${v.rounds}`}</span></small>`;
    q('.bgloads').classList.toggle('on', look.power > 1 || flipped); const bag = p => (playing ? bagNow(p) : v.items[p].map(x => ({ k: x.k }))), list = v.order.includes(me) ? [me, ...others] : others; box.classList.toggle('many', list.length > 4); box.classList.toggle('snug', list.length > 3); q('.bgwho').style.setProperty('--all', list.length); q('.bgwho').style.setProperty('--n', list.length > 4 ? Math.ceil(list.length / 2) : list.length);
    q('.bgwho').innerHTML = list.map(p => { const off = look.out.includes(p), lock = (playing ? look.skip : v.skip).includes(p), l = off || p === me ? [] : bag(p), ok = can(p); return `<div class="bgp ${off ? 'out' : ''} ${ok ? 'can' : ''} ${target === p ? 'on' : ''} ${!playing && v.turn === p && !v.winner ? 'turn' : ''}" style="--c:${player(p).color}"><button data-p="${p}" aria-pressed="${target === p}" ${ok ? '' : 'disabled'}><span class="bgname">${pip(p)}<span>${name(p)}</span><b title="Points">${score[p] ?? 0}</b></span>${off ? '<em>out</em>' : `<span class="bglit">${stars(lit(p), v.max, scene?.done && scene.e.by === p ? scene.e.lit || (scene.e.good === false ? -1 : 0) : 0)}${aimed() === p ? `<em class="bgaim">${SIGHT}target</em>` : ''}${lock ? `<em class="bglk">${icon('lock')}<span>locked</span></em>` : ''}</span>`}</button>${l.length ? `<button class="bgbag" data-bag="${p}" aria-label="${name(p)} has ${l.filter(x => !x.gone).map(x => ITEMS[x.k][0]).join(', ')}. What do they do?">${l.map(x => `<span data-note="${x.k}"${x.gone ? ' class="gone"' : x.fresh ? ' class="fresh"' : ''}>${icon(x.k)}</span>`).join('')}</button>` : off || p === me ? '' : '<small>No items</small>'}</div>`; }).join('');
    const mine = playing ? bagNow(me).map((x, id) => ({ ...x, id: -id - 1 })) : v.items[me] || [], it = item(); q('.bgmine').innerHTML = look.out.includes(me) || !v.order.includes(me) ? '' : mine.map(x => `<button data-item="${x.id}" data-note="${x.k}" aria-pressed="${x.id === picked}" class="${x.id === picked ? 'on' : ''}${x.gone ? 'gone' : x.fresh ? 'fresh' : ''}" aria-label="${ITEMS[x.k][0]}. ${ITEMS[x.k][1]}">${icon(x.k)}<small>${ITEMS[x.k][0]}</small></button>`).join('') || '<small>You have no items</small>';
    let h; if (right && playing) h = '<p>You were right: one extra item next round.</p>'; else if (!v.order.includes(me)) h = '<p>You are watching. You join in next game.</p>';
    else if (betting()) h = target ? `<p>Right means one extra item next round.</p><button class="primary" data-go="bet">Bet on ${name(target)}</button>` : '<p>Tap a name. If you are right, you get one extra item next round.</p>';
    else if (look.out.includes(me)) h = `<p>${bet ? `Your bet: ${name(bet)}` : playing ? '' : v.final ? 'You are out. Enjoy the show.' : 'You are out until the next round.'}</p>`;
    else if (it) { const [title, text, verb] = ITEMS[it.k], no = blocked(it.k), who = ['lock', 'grab'].includes(it.k), here = myTurn(); h = it.k === 'grab' && here && target ? `<p><b>${title}</b> Take what from ${name(target)}?</p><span class="bgtake">${v.items[target].filter(x => x.k !== 'grab').map(x => `<button data-take="${x.id}" data-note="${x.k}" aria-label="Take ${ITEMS[x.k][0]}. ${ITEMS[x.k][1]}">${icon(x.k)}</button>`).join('')}</span>` : `<p><b>${title}</b> ${here && no ? no : text}</p>${here ? `<button class="primary" data-go="use" ${no || (who && !target) ? 'disabled' : ''}>${it.k === 'lock' && target ? `Lock ${name(target)}` : verb}</button>` : ''}`; }
    else if (myTurn()) h = target ? `<button class="bgfire" data-go="fire">Fire at ${target === me ? 'yourself' : name(target)}${v.power > 1 ? ': counts double' : ''}<small>${chance(v)}</small></button>` : `<p><b>${chance(v) || 'Tap who to aim at'}</b> ${chance(v) ? 'Tap who to aim at. ' : ''}A dud at yourself: you go again.</p>`;
    else h = playing ? '' : `<p class="bglast">${v.log.slice(-1).map(logLine).join('')}</p>`; // while something is shown, the log would give the end away
    q('.bgdo').innerHTML = h; if (T3) table(); if (tipOn) { const l = q(`[data-bag="${tipOn.p}"]`), el = tipOn.all ? l : [...(tipOn.p ? l : box)?.querySelectorAll(`[data-note="${tipOn.k}"]`) || []][0]; if (el) note(el, tipOn.all); else note(null); }
  }
  function table() {
    if (T3.seat(others.map(player), look.out)) cannon?.forget(); others.forEach((p, i) => { T3.seats[i].setHand(0); T3.tag(i, `${aimed() === p ? `<b class="bgaim">${SIGHT}target</b> ` : ''}${name(p)} <span class="bgtag">${look.out.includes(p) ? 'out' : stars(lit(p), v.max)}</span>${(playing ? look.skip : v.skip).includes(p) && !look.out.includes(p) ? `<span class="bglk">${icon('lock')}</span>` : ''}`); });
    cannon?.lanterns(others.map((p, seat) => ({ seat, on: lit(p), of: v.max }))); { const dir = v.order.length - look.out.length > 2 ? look.dir ?? v.dir : 0; cannon?.marks({ aim: aimed() != null, power: look.power > 1, flipped: !!(playing ? look.flipped : v.flipped), dir, locks: (playing ? look.skip : v.skip).filter(p => !look.out.includes(p)).map(at) }); } if (!playing) T3.setTurn(at(v.turn)); T3.setInset(q('.bgpanel').offsetHeight);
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
    const b = e.target.closest('button'); if (!b) { if (!e.target.closest('.bgpast')) lookBack(false); return; } if (b.matches('.bgtrail')) { lookBack(q('.bgpast').hidden); return; } if (b.disabled) return; lookBack(false); const { p, item: id, go, take, bag } = b.dataset;
    if (bag) { if (tipOn?.all && tipOn.p === bag) note(null); else note(b, true); return; }
    if (p) { target = target === p ? null : p; if (target && !item() && !betting()) aim(target); sfx('tap'); paint(); }
    else if (id) { picked = picked === +id ? null : +id; target = null; sfx('tap'); paint(); }
    else if (take) { act({ type: 'item', id: picked, who: target, item: +take }); picked = target = null; }
    else if (go) { b.disabled = true; act(go === 'bet' ? { type: 'bet', who: target } : go === 'use' ? { type: 'item', id: picked, ...(target && { who: target }) } : { type: 'fire', at: target }); if (go !== 'bet') picked = null; target = null; }
  };
  // Play again keeps this screen: a new match starts counting from the front, so everything of the old one goes.
  function anew() { timers.forEach(clearTimeout); timers = []; clearTimeout(stays); stays = seen = 0; queue = []; past = []; score = {}; v = look = playing = scene = loading = shown = target = picked = null; say = ''; right = false; rate = 1; box.classList.remove('busy', 'tense'); q('.bgcannon').classList.remove('lit'); q('.bguse').classList.remove('on'); cannon?.end(); cannon?.forget(); lookBack(false); trail(); }
  return view => {
    if (v && ((v.winner && !view.winner) || (view.events.at(-1)?.n ?? 0) < seen)) anew(); const first = !v; v = view; const i = Math.max(0, v.order.indexOf(me)), seat = v.order.includes(me); others = [...v.order.slice(i + (seat ? 1 : 0)), ...v.order.slice(0, i)];
    if (target && (!v.order.includes(target) || v.out.includes(target))) target = null; if (picked && !item()) picked = null;
    const fresh = v.events.filter(e => e.n > seen); seen = v.events.at(-1)?.n ?? seen;
    if (first && !(v.round === 0 && fresh.length < 3 && fresh.at(-1)?.t === 'load')) { look = fresh.at(-1).look; score = v.score; for (const e of fresh) if (e.t !== 'left') remember(e); } else { look ||= fresh[0].look; for (const e of fresh) if (e.t !== 'left') queue.push(e); }
    if (queue.length) picked = target = null; /* what somebody had tapped must not hint at what is about to be shown */ if (v.winner && !playing && !queue.length) { clearTimeout(stays); stays = 0; q('.bguse').classList.remove('on'); }
    if (stays && queue.length && !playing) { playing = { t: 'wait' }; box.classList.add('busy'); return paint(); } if (!playing && queue.length) return next(); if (!playing) { look = v.events.at(-1).look; score = v.score; known = { ...v.known }; } paint();
  };
}
