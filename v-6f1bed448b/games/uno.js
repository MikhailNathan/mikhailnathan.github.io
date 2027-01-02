import { $, act, btn, name, pip, player, logLine, sheet, closeSheet, fly, slam, table3d, store, toast } from '../app.js';
import { sfx } from '../sound.js';
import { unoFace as face, shape } from './faces.js';
import { COLOR as WORD, TITLE, LIMIT, endText, lastMove, needs, nextOf, outText, whyNot } from './uno-why.js';
const LABEL = { skip: '⊘', rev: '⇄', wild: 'W', all: 'ALL', every: '⊘⊘', 'r+4': '⇄+4', roul: '?' };
const SAY = { skip: 'skip', rev: 'reverse', wild: 'wild', '+4': 'wild plus 4', '+2': 'plus 2', '+6': 'wild plus 6', '+10': 'wild plus 10', all: 'discard all', every: 'skip everyone', 'r+4': 'wild reverse plus 4', roul: 'colour roulette' };
// No Mercy: words on the unusual cards, what a draw card is worth, and where they sort in your hand.
const CAPTION = { all: 'Discard all', every: 'Skip everyone', 'r+4': 'Reverse +4', roul: 'Roulette' }, DRAW = { '+2': 2, '+4': 4, 'r+4': 4, '+6': 6, '+10': 10 }, RANK = { '+4': 53, all: 60, every: 61, 'r+4': 56, '+6': 57, '+10': 58, roul: 62 };
const RING = { r: '#e0362a', y: '#f2b807', g: '#2fa858', b: '#2f78e0' }, on3d = c => `${c.c}:${LABEL[c.v] || c.v}${CAPTION[c.v] ? ':' + CAPTION[c.v] : ''}`;
const order = c => 'rygbw'.indexOf(c.c) * 100 + (/^\d$/.test(c.v) ? +c.v : RANK[c.v] ?? 50 + c.v.length);

// What a card does, under the rules of this room.
export function about(c, v) {
  const n = DRAW[c.v], wild = c.c === 'w', word = (WORD[c.c] || '').toLowerCase(), title = `${wild ? '' : WORD[c.c] + ' '}${wild ? TITLE[c.v] || `Wild ${c.v}` : (TITLE[c.v] || c.v).toLowerCase()}`;
  const answer = v.mercy ? `a +${n} or higher` : c.v === '+2' ? 'a +2 or +4' : 'a +4', take = `${wild ? 'You pick the next colour. ' : ''}${c.v === 'r+4' ? 'Turns go the other way. ' : ''}The next player draws ${n} and misses a turn${v.stack ? `, or passes it on with ${answer}` : ''}.`;
  const does = n ? take : { skip: 'The next player misses a turn.', rev: v.order.length === 2 ? 'With two players it skips the other one, so you go again.' : 'Turns go round the other way.', wild: 'You pick the next colour.', all: `Throws away every ${word} card in your hand at once.`, every: 'Everyone else misses a turn, so you go again.', roul: 'The next player picks a colour, then draws until it shows up.', 7: v.seven ? 'You swap hands with a player you pick.' : '', 0: v.seven ? 'Everyone passes their hand along.' : '' }[c.v] || '';
  const fits = wild ? (c.v === '+4' && !v.mercy && !v.any4 ? 'Only when you hold no card of the current colour.' : 'Goes on any colour.') : `Goes on ${word}, or on any ${/^\d$/.test(c.v) || n ? c.v : (TITLE[c.v] || '').toLowerCase()}.`;
  return { title, does, fits };
}

// Cards travel slowly enough to follow: one card, and the wait between two of them (milliseconds). The server's bots wait for it too.
const calm = matchMedia('(prefers-reduced-motion: reduce)'), PLAY = 750, DRAWN = 900, GAP = 250, gap = n => Math.min(GAP, GAP * 8 / n);

export const art = room => `<div class="fanout" style="inset:0">${(room?.options?.mercy ? [['r', 'all'], ['w', 'r+4'], ['w', '+10'], ['g', '+4'], ['b', 'every']] : [['r', '7'], ['y', 'rev'], ['w', '+4'], ['g', '+2'], ['b', 'skip']]).map(([c, v], i) => `<span class="ucard c-${c}" style="position:absolute;--x:${i - 2}">${face({ c, v })}</span>`).join('')}</div>`;

// How it ended. Only there once it has: the page drops the strip that shows whose move it is for a game with an ending.
export let ending;
const LAND = 1600; // the last card lands first, then the end covers the table

export function mount(root, { me, redraw }) {
  root.innerHTML = `<section class="uno"><div class="seats"></div>
    <div class="table"><button class="ucard back pile" aria-label="Draw a card"></button><div class="discard"></div><div class="trail"></div></div>
    <div class="ulog"></div><div class="unear" hidden></div><div class="uline"><div class="umsg"></div><div class="uact"></div></div><div class="hand"></div><div class="utip" role="tooltip" hidden></div></section>`;
  const q = s => $(s, root), T3 = table3d(q('.uno')); let v, was = null, lastN = -1, known = null, sheetFor = null, landing = 0, nope = '';
  const who = p => (player(p).name === 'Left player' ? 'a player who left' : name(p));
  q('.pile').onclick = () => act({ type: 'draw' });
  /* ----- what a card does: point at it with a mouse, hold it with a finger, or reach it with the keyboard ----- */
  let tipOn = null, holding = 0, held = false, downAt = null; const CARD = '.hand .ucard, .discard .ucard, .trail .ucard, .pile', box = q('.uno');
  function tip(el) {
    const t = q('.utip'); tipOn = el; t.hidden = !el; if (!el) return; const c = el.dataset.id ? v.hand.find(c => c.id === +el.dataset.id) : el.dataset.n ? v.recent.find(r => r.n === +el.dataset.n) : v.top;
    if (el.matches('.pile')) t.innerHTML = `<b>Draw pile</b><p>${v.pending ? `Take the ${v.pending} cards.` : `${v.mercy ? 'Draw until a card fits.' : 'Take a card when you cannot or do not want to play.'} ${v.deck} left.`}</p>`;
    else { if (!c) return tip(null); const a = about(c, v), by = el.dataset.n && name(c.by); t.innerHTML = `<b>${a.title}</b>${a.does ? `<p>${a.does}</p>` : ''}<p class="fits">${a.fits}</p>${by ? `<p class="fits">Played by ${by === 'You' ? 'you' : by}.</p>` : el.matches('.hand .no') ? '<p class="fits">You cannot play it right now.</p>' : ''}`; }
    const r = el.getBoundingClientRect(), w = t.offsetWidth, h = t.offsetHeight, over = r.top - h - (el.matches('.hand .ok') ? 26 : 10); t.style.left = Math.max(8, Math.min(innerWidth - w - 8, r.left + r.width / 2 - w / 2)) + 'px'; t.style.top = (over > 8 ? over : Math.min(innerHeight - h - 8, r.bottom + 10)) + 'px';
  }
  const drop = () => { clearTimeout(holding); tip(null); };
  box.addEventListener('pointerover', e => { if (e.pointerType === 'mouse') tip(e.target.closest(CARD)); }); box.addEventListener('pointerleave', e => { if (e.pointerType === 'mouse') tip(null); });
  box.addEventListener('focusin', e => { if (e.target.matches(':focus-visible')) tip(e.target.closest(CARD)); }); box.addEventListener('focusout', () => tip(null));
  box.addEventListener('pointerdown', e => { held = false; if (e.pointerType === 'mouse') return; drop(); const el = e.target.closest(CARD); downAt = [e.clientX, e.clientY]; if (el) holding = setTimeout(() => { held = true; tip(document.elementFromPoint(...downAt)?.closest(CARD)); }, 350); });
  box.addEventListener('pointermove', e => { if (e.pointerType !== 'mouse' && downAt && Math.hypot(e.clientX - downAt[0], e.clientY - downAt[1]) > 12) drop(); }); for (const k of ['pointerup', 'pointercancel']) box.addEventListener(k, e => { if (e.pointerType !== 'mouse') drop(); });
  box.addEventListener('contextmenu', e => { if (e.target.closest(CARD)) e.preventDefault(); });
  box.addEventListener('click', e => { if (held) { held = false; e.stopPropagation(); e.preventDefault(); } }, true); // letting go after reading does not play the card
  if (matchMedia('(pointer: coarse)').matches && !store.get('unotip')) { store.set('unotip', '1'); setTimeout(() => box.isConnected && toast('Hold a card to see what it does'), 2500); }
  q('.hand').onclick = e => {
    const el = e.target.closest('.ucard'); if (!el) return;
    const c = v.hand.find(c => c.id === +el.dataset.id); if (!v.playable.includes(c.id)) { nope = v.winner ? '' : whyNot(c, v, me, who); told(); if (!calm.matches) el.animate([{ translate: '0' }, { translate: '-5px' }, { translate: '5px' }, { translate: '0' }], { duration: 260 }); return; }
    if (v.seven && c.v === '7' && v.playable.includes(c.id) && v.hand.length > 1) {
      const who = v.order.filter(p => p !== me);
      if (who.length === 1) return act({ type: 'play', id: c.id, target: who[0] });
      sheetFor = c.id;
      sheet(`<h2>Swap hands with</h2><div class="stack">${who.map(p => `<button data-close data-act='${JSON.stringify({ type: 'play', id: c.id, target: p })}'>${pip(p)} ${name(p)}, ${v.counts[p]} card${v.counts[p] === 1 ? '' : 's'}</button>`).join('')}</div>`)
        .addEventListener('close', () => { sheetFor = null; }, { once: true });
      return;
    }
    if (c.c !== 'w' || c.v === 'roul' || !v.playable.includes(c.id)) return act({ type: 'play', id: c.id });
    sheetFor = c.id;
    sheet(`<h2>Pick a colour</h2><div class="colors">${Object.keys(WORD).map(k => `<button class="c-${k}" data-close data-act='${JSON.stringify({ type: 'play', id: c.id, color: k })}'>${WORD[k]}</button>`).join('')}</div>`)
      .addEventListener('close', () => { sheetFor = null; }, { once: true });
  };
  // The small line under whose turn it is: what fits, why the card you tapped does not, or who is next.
  function told() {
    const el = q('.umsg small'), mine = v.turn === me, next = nextOf(v), turned = next && ['rev', 'r+4'].includes(v.top.v) && v.recent?.length ? 'The turns go the other way now. ' : ''; if (!el) return; el.classList.toggle('nope', !!nope);
    el.textContent = nope || (v.winner || v.out.includes(me) || !v.order.includes(me) ? '' : mine ? v.roulette ? '' : v.playable.length ? v.drew ? '' : `Tap a bright card: ${needs(v)}.` : v.drew ? '' : v.pending ? `Only ${needs(v)} would stop it.` : `You need ${needs(v)}.` : v.playable.length ? 'You have the same card: play it out of turn.' : next ? `${turned}${next === me ? 'You are next.' : `Next: ${who(next)}`}` : ''); if (nope) place();
  }
  // Overlap cards so a hand fits in as few rows as possible while every card stays tappable.
  function fit() {
    const many = v.hand.length > (v.mercy ? 12 : 14); q('.uno').classList.toggle('many', many); q('.uno').classList.toggle('lots', !many && v.hand.length > 7); if (many) return fitMany();
    const el = q('.hand'), n = v.hand.length, W = el.clientWidth - 46, w = parseFloat(getComputedStyle(q('.uno')).getPropertyValue('--w'));
    const perRow = Math.ceil(n / Math.ceil(n / Math.floor((W - w) / 36 + 1)));
    el.style.setProperty('--gap', Math.min(6, Math.floor(perRow > 1 ? (W - w) / (perRow - 1) - w : 0)) + 'px');
  }
  // No Mercy hands grow to 24 cards: smaller cards, with at least 38 px of each one free to tap.
  function fitMany() {
    const el = q('.hand'), n = v.hand.length, s = getComputedStyle(el), W = el.clientWidth - parseFloat(s.paddingLeft) - parseFloat(s.paddingRight) - 7, w = el.firstElementChild.offsetWidth;
    const most = Math.floor((W - w) / (w > 60 ? 46 : 38) + 1), perRow = Math.ceil(n / Math.ceil(n / most));
    el.style.setProperty('--gap', Math.min(6, Math.floor((W - w) / (perRow - 1) - w)) + 'px');
  }
  addEventListener('resize', () => { if (v && root.querySelector('.uno')) { fit(); requestAnimationFrame(place); } });
  function on3dTable(others) {
    const at = p => others.indexOf(p), fresh = T3.seat(others.map(player), v.out);
    T3.setDeck(v.deck); T3.setRing(RING[v.color], v.dir);
    if (!was || fresh || v.n < was.n || v.n > was.n + 1) T3.setPile(on3d(v.top));
    else if (v.n > was.n) { const less = v.order.filter(p => v.counts[p] < was.counts[p]), who = less.includes(was.turn) || !less.length ? was.turn : less[0]; T3.play(at(who), [on3d(v.top)], PLAY / 1000); }
    if (was && !fresh) for (const p of v.order) { const n = v.counts[p] - was.counts[p]; if (n > 0 && v.deck !== was.deck) T3.draw(at(p), n, DRAWN / 1000, gap(n) / 1000); if (v.called.includes(p) && !was.called.includes(p)) setTimeout(() => T3.seats[at(p)]?.play('cheer'), 900); }
    others.forEach((p, i) => { T3.seats[i].setHand(v.counts[p] || 0); T3.tag(i, `${name(p)}${others.length > 4 && v.mercy && v.counts[p] >= 20 ? `<em>${v.counts[p]}</em>` : `<b>${count(p)}</b>`}${v.called.includes(p) && v.counts[p] === 1 ? '<em>ISA!</em>' : ''}${nextOf(v) === p ? '<i class="unext">next</i>' : ''}`); });
    if (v.winner && !was?.winner) T3.seats[at(v.winner)]?.play('cheer', { long: 8 });
    T3.setTurn(at(v.turn));
  }
  // The cards lie flat over the middle of the 3D table, clear of the text below them.
  function place() { if (!T3 || !q('.uno.s3d')) return; const t = q('.table'), low = q('.ulog').getBoundingClientRect().top - t.offsetHeight / 2 - 44; t.style.top = Math.max(150, Math.min(T3.centre().y + (innerWidth < 800 ? (T3.seats.length > 4 ? 76 : 16) : 24), low)) + 'px'; const r = t.getBoundingClientRect(); T3.keepClear([r.left, r.top - 4, r.right, r.bottom]); }
  // A player's cards: a number, "22 of 25" when it gets dangerous, or "out".
  const count = p => (v.out.includes(p) ? 'out' : v.mercy && v.counts[p] >= 20 ? `${v.counts[p]} of ${LIMIT}` : v.counts[p]);
  const pendingText = () => (v.playable.length ? `Play +${DRAW[v.top.v]} or higher, or take ${v.pending}` : v.hand.length + v.pending >= LIMIT ? `Take ${v.pending} cards and you are out` : `Take ${v.pending} cards`);
  return view => {
    was = v; v = view; nope = '';
    if (!v.winner) { clearTimeout(landing); landing = 0; } else if (was && !was.winner && v.won !== 'left') landing = setTimeout(() => { landing = 0; if (box.isConnected) redraw(); }, LAND);
    box.classList.toggle('busy', !!landing); ending = v.winner && !landing ? v => endText(v, who, me) : undefined;
    const rect = el => el?.getBoundingClientRect(), seat = p => q(`.seat[data-p="${p}"]`), dropped = was && v.order.find(p => v.counts[p] < was.counts[p]);
    const from = rect(q(`.hand [data-id="${v.top.id}"]`) || (T3 ? null : seat(dropped))), again = tipOn?.isConnected && { id: tipOn.dataset.id, pile: tipOn.matches('.pile') };
    for (const p of v.called) if (was && !was.called.includes(p) && v.counts[p]) { slam('ISA!', player(p).color); sfx('uno'); }
    if (was && !T3) { if (v.n > was.n) sfx('card'); if (v.order.some(p => v.counts[p] > was.counts[p])) sfx('draw', v.n > was.n ? 150 : 0); } // on the 3D table every card sounds as it lands
    const mine = v.turn === me, playing = v.order.includes(me), outNow = was ? v.out.filter(p => !was.out.includes(p)) : [];
    if (was && v.mercy && v.pending >= 10 && v.pending > was.pending) slam(`+${v.pending}!`, '#c42a15');
    if (outNow.length) sfx('bad', 300); for (const p of outNow) slam(p === me ? 'You are out!' : `${player(p).name} is out!`, player(p).color);
    if (sheetFor != null && !v.playable.includes(sheetFor)) closeSheet();
    const at = Math.max(0, v.seats.indexOf(me)), others = [...v.seats.slice(at + (v.seats.includes(me) ? 1 : 0)), ...v.seats.slice(0, at)]; // knocked-out players keep their chair
    if (T3) on3dTable(others);
    if (T3 && outNow.length) { const now = v; setTimeout(() => { if (v === now && q('.uno')) T3.seat(others.map(player), v.out); }, 1700); } // fall asleep once the last move is finished
    q('.seats').innerHTML = others.map(p => `<div class="seat ${v.turn === p ? 'turn' : ''}${v.out.includes(p) ? ' out' : ''}" data-p="${p}" aria-label="${name(p)}, ${v.out.includes(p) ? 'out' : `${v.counts[p]} card${v.counts[p] === 1 ? '' : 's'}`}">${pip(p)}<b>${name(p)}</b>
      <span class="num ${was && was.counts[p] !== v.counts[p] ? 'bump' : ''}">${count(p)}</span><small>${v.called.includes(p) && v.counts[p] === 1 ? 'ISA!' : nextOf(v) === p ? 'next' : ''}</small></div>`).join('');
    q('.table').className = `table c-${v.color} ${v.dir < 0 ? 'ccw' : ''}`;
    if (v.n !== lastN || v.color !== was?.color) {
      q('.discard').innerHTML = `${was && v.n > was.n ? `<div class="ucard under c-${was.top.c}" aria-hidden="true" style="--r:${(was.n * 47) % 17 - 8}deg">${face(was.top)}</div>` : ''}<div class="ucard c-${v.top.c} " style="--r:${(v.n * 47) % 17 - 8}deg">${face(v.top)}</div><span class="unow">${shape(v.color)}${WORD[v.color] || ''}</span>`;
      q('.trail').innerHTML = (v.recent || []).slice(0, -1).slice(-4).reverse().map(r => `<div><span class="ucard c-${r.c}" data-n="${r.n}">${face(r)}</span>${pip(r.by)}</div>`).join('');
      if (lastN >= 0 && v.n !== lastN) { const by = others.indexOf(v.recent?.at(-1)?.by), s = !from && T3 && by >= 0 && T3.kit.where(T3.kit.chairAt(by)); fly(q('.discard .ucard:not(.under)'), from || (s && { left: s.x, top: s.y, width: 0, height: 0 }), s ? 500 : 0, PLAY); } // on the 3D table the arm reaches out first
      lastN = v.n;
    }
    q('.pile').disabled = !mine || v.drew || v.roulette || !!v.winner;
    q('.pile').innerHTML = `<small>${v.pending ? `Take <br>${v.pending}` : `Draw <br>${v.deck}`}</small>`;
    q('.ulog').innerHTML = v.log.slice(-2).map(l => `<div>${logLine(l)}</div>`).join('');
    q('.umsg').innerHTML = v.out.includes(me) ? outText(v, me) : v.winner ? lastMove(v, who) : !playing ? 'You are watching. You join in next game.' : v.roulette ? (mine ? 'Pick a colour, then draw until it shows up' : `${name(v.turn)} picks a colour for the roulette`) : v.mercy && v.pending ? (mine ? pendingText() : `${name(v.turn)} faces +${v.pending}`) : mine ? (v.pending ? (v.playable.length ? `Stack a draw card, or take ${v.pending}` : `Take ${v.pending} cards`) : v.drew ? v.force ? 'Play the card you drew' : 'Play the card you drew, or pass' : v.playable.length ? 'Your turn' : 'Nothing fits. Draw a card')   : v.playable.length ? 'Jump in!' : `${name(v.turn)} ${v.turn === me ? 'are' : 'is'} playing`;
    q('.umsg').insertAdjacentHTML('beforeend', '<small></small>'); told();
    q('.umsg').classList.toggle('mine', mine && !v.winner);
    const near = v.mercy && playing && !v.winner && v.hand.length >= 18; q('.unear').hidden = !near;
    if (near) q('.unear').innerHTML = `<b>${v.hand.length} of ${LIMIT}</b> cards. At ${LIMIT} you are out`;
    const canCall = playing && !v.called.includes(me) && ((v.hand.length === 2 && v.playable.length) || v.exposed === me);
    q('.uact').innerHTML = (canCall ? btn(`ISA!<small>${v.hand.length === 2 ? 'Call it before you play' : 'Quick, call it!'}</small>`, { type: 'uno' }, 'unobtn') : '') + (playing && v.exposed && v.exposed !== me ? btn(`Catch ${name(v.exposed)}!`, { type: 'catch' }, 'danger') : '') + (v.drew && !v.force ? btn('Pass', { type: 'pass' }) : '') + (v.roulette && mine ? `<div class="rpick">${Object.keys(WORD).map(k => btn(WORD[k], { type: 'roulette', color: k }, 'c-' + k)).join('')}</div>` : '');
    q('.hand').innerHTML = [...v.hand].sort((a, b) => order(a) - order(b)).map(c =>
      `<button class="ucard c-${c.c} ${v.playable.includes(c.id) ? 'ok' : mine ? 'no' : ''} ${known && !known.has(c.id) ? 'new' : ''}" data-id="${c.id}" aria-label="${c.c === 'w' ? '' : WORD[c.c]} ${SAY[c.v] || c.v}">${face(c)}</button>`).join('');
    fit(); place(); if (!was) for (const ms of [300, 900]) setTimeout(() => q('.uno') && place(), ms); // the camera settles just after the start
    const pile = rect(q('.pile')); const fresh = root.querySelectorAll('.hand .new'); fresh.forEach((el, i) => fly(el, pile, i * gap(fresh.length), DRAWN));
    if (was && !T3 && !calm.matches && v.deck !== was.deck) for (const p of others) for (let k = 0, n = Math.min(8, (v.counts[p] || 0) - (was.counts[p] ?? 99)); k < n; k++) { // without the 3D table: card backs travel to whoever draws
      const c = document.createElement('div'), to = rect(seat(p)); c.className = 'ucard back utravel'; c.style.cssText = `left:${pile.left}px;top:${pile.top}px;--w:${pile.width}px`; box.append(c);
      c.animate([{ opacity: 1 }, { opacity: 1, offset: .85 }, { transform: `translate(${to.left + to.width / 2 - pile.left - pile.width / 2}px, ${to.top + to.height / 2 - pile.top - pile.height / 2}px) scale(.4)`, opacity: 0 }], { duration: DRAWN, delay: k * GAP, easing: 'cubic-bezier(.3, .1, .3, 1)', fill: 'backwards' }).onfinish = () => c.remove();
    }
    tip(again ? (again.pile ? q('.pile') : again.id ? q(`.hand [data-id="${again.id}"]`) : null) : null);
    known = new Set(v.hand.map(c => c.id));
  };
}
