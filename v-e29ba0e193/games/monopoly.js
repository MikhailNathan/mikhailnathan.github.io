import { $, act, btn, name, pip, player, logLine, sheet, closeSheet, toast, esc, slam, table3d, no3d } from '../app.js';
import { sfx } from '../sound.js';
import { BOARD, HOUSE_COST, GROUP_COLOR, groupOf } from '../shared/mono-board.js';
import { outLine, story, landing, facts } from './monopoly-end.js';

/* Board geometry: corners are 1.6 units wide, other squares 1 unit. */
const TOTAL = 12.2;
const cell = i => i <= 10 ? [11 - i, 11] : i <= 20 ? [1, 21 - i] : i <= 30 ? [i - 19, 1] : [11, i - 29]; // [col,row], 1-based
const mid = n => (n === 1 ? .8 : n === 11 ? TOTAL - .8 : 1.6 + n - 1.5) / TOTAL * 100;
const DOTS = [[], [5], [1, 9], [1, 5, 9], [1, 3, 7, 9], [1, 3, 5, 7, 9], [1, 3, 4, 6, 7, 9]];
const dieFace = n => `<div class="die">${Array.from({ length: 9 }, (_, i) => `<i class="${DOTS[n].includes(i + 1) ? 'on' : ''}"></i>`).join('')}</div>`;
const bld = h => (h === 5 ? '🏨' : h ? '🏠'.repeat(h) : '');
const swatch = i => `<i class="tint" style="background:${GROUP_COLOR[BOARD[i].group] || '#5b6b73'}"></i>`;

const who = p => ({ n: name(p), you: name(p) === 'You', left: !('wins' in player(p)) }); // somebody who left is not in the room any more
// The end screen: why it is over, and what everybody is worth. Only set once somebody has won: app.js takes the strip that shows whose move it is away from any game that has an ending.
export let ending;
function theEnd(v) {
  const { lines, rows, count } = story(v, who);
  return { title: `<span class="endbig">${name(v.winner)}</span>`, sub: who(v.winner).you ? 'win' : 'wins', note: `<span class="mend">${lines.map(l => `<span>${l}</span>`).join('')}<span class="mrows">${rows.map(r => `<span class="mrow ${r.out ? 'mout' : ''}">${pip(r.p)}<b>${who(r.p).left ? 'Left player' : name(r.p)}</b><i>${r.out || r.worth}</i>${r.why && v.order.length > 2 ? `<small>${r.why}</small>` : ''}</span>`).join('')}</span>${count ? `<small>${count}</small>` : ''}</span>` };
}

export const art = room => `<div class="street" style="inset:0">${BOARD.slice(0, 20).filter(q => q.kind !== 'jail').map((q, i) => `<div class="sq bottom" style="position:absolute;--i:${i};${q.group ? `--g:${GROUP_COLOR[q.group]}` : ''}">${q.group ? '<span class="band"></span>' : `<span class="ic">${q.icon}</span>`}<span class="nm" style="display:block">${q.name}</span><span class="pr">${q.price || ''}</span></div>`).join('')}
  ${room.players.map((p, i) => pip(p.id).replace('style="', `style="position:absolute;--d:${i * 2.3};`)).join('')}</div>`;

export function mount(root, { me }) {
  root.innerHTML = `<section class="mono"><div class="boardwrap"><div class="board">
    ${BOARD.map((q, i) => { const [c, r] = cell(i), side = i % 10 === 0 ? 'corner' : ['bottom', 'left', 'top', 'right'][Math.floor(i / 10)];
      return `<button class="sq ${side}" data-i="${i}" style="grid-column:${c};grid-row:${r};${q.group ? `--g:${GROUP_COLOR[q.group]}` : ''}" aria-label="${q.name}">
        ${q.group ? '<span class="band"></span>' : `<span class="ic">${q.icon}</span>`}<span class="nm">${q.name}</span><span class="pr">${q.price || ''}</span></button>`; }).join('')}
    <div class="center"><div class="dice"></div><div class="cardmsg"></div><div class="mlog"></div></div><div class="tokens"></div></div></div>
    <aside><div class="m3log"></div><div class="mact"></div><div class="m3me"></div><div class="mplayers"></div><div class="mine"></div></aside></section>`;
  const q = s => $(s, root), T3 = table3d(q('.mono')); let v, was = null, B = null, others = [], heldSince = 0, holdTimer = null, rolls = -1, shown = {}, open = null, draft = null, timer = null, news = [], newsTimer = null, seen = null, fit = null, land = null;
  const letter = p => [...player(p).name][0].toUpperCase();
  const isMine = i => v.own[i]?.by === me;

  /* ----- token movement: hop square by square, jump for long moves ----- */
  function stepTokens() {
    clearTimeout(timer); if (!q('.tokens')) return; let moving = false;
    const live = v.order.filter(p => !v.p[p].out);
    for (const p of live) {
      const goal = v.p[p].pos, gap = (goal - (shown[p] ?? goal) + 40) % 40;
      if (shown[p] == null || gap > 12) shown[p] = goal; else if (gap) { shown[p] = (shown[p] + 1) % 40; moving = true; if (!B || open3d()) sfx('hop'); }
    }
    const box = q('.tokens');
    for (const el of [...box.children]) if (!live.includes(el.dataset.p)) el.remove();
    for (const p of live) {
      let el = [...box.children].find(x => x.dataset.p === p);
      if (!el) { el = document.createElement('div'); el.dataset.p = p; el.innerHTML = pip(p); box.append(el); }
      const here = live.filter(x => shown[x] === shown[p]), k = here.indexOf(p), [c, r] = cell(shown[p]);
      el.style.left = mid(c) + (here.length > 1 ? (k % 2 ? 1.7 : -1.7) : 0) + '%';
      el.style.top = mid(r) + (here.length > 1 ? (Math.floor(k / 2) - (here.length > 2 ? .5 : 0)) * 3 : 0) + '%';
      el.classList.toggle('turn', v.turn === p);
    }
    if (moving) timer = setTimeout(stepTokens, 150);
  }

  /* ----- the 3D table: the board lies on it, and this screen opens on top as the view from above ----- */
  const mono = q('.mono'), at = p => others.indexOf(p), open3d = () => mono.classList.contains('open');
  function look(sel) { mono.classList.add('open'); stepTokens(); mono.scrollTop = 0; if (sel) q(sel).scrollIntoView(); q('.m3back').focus({ preventScroll: true }); }
  function lookUp() { mono.classList.remove('open'); q('[data-look]')?.focus({ preventScroll: true }); }
  if (T3) {
    mono.insertAdjacentHTML('afterbegin', '<div class="mtags" aria-hidden="true"></div>'); mono.insertAdjacentHTML('beforeend', '<button class="peek" tabindex="-1" aria-hidden="true"></button><button class="m3back primary">Back to the table</button>');
    q('.peek').onclick = () => look(); q('.m3back').onclick = lookUp; mono.addEventListener('keydown', e => { if (e.key === 'Escape' && open3d()) lookUp(); });
    // The camera sits as close as the picture allows: the front edge of the board just above the bar (on a PC beside it), the highest hat just under the top bar, and the whole board within the width. Steep enough to read the far side.
    // From up here the lamp would hang in the picture: its light stays, the lamp itself comes back with the next game.
    let room3 = T3.kit.group; while (room3.parent) room3 = room3.parent; const lamp = room3.children.find(o => o.position.y === 3.4 && o.children[0]?.children.length), iron = [...lamp?.children[0]?.children || []].filter(o => o.isMesh && o.visible), kit = T3.kit, reset = kit.reset; for (const o of iron) o.visible = false; kit.reset = () => { for (const o of iron) o.visible = true; kit.reset = reset; reset(); };
    const wide = matchMedia('(min-width: 900px)'), dock = () => (wide.matches ? 0 : 190), SIDE = 370; let docked = 0;
    fit = () => { if (!mono.isConnected) return removeEventListener('resize', fit); docked = Math.max(docked, Math.min(dock(), innerHeight * .4)); T3.setInset(0); T3.kit.setShot(shot); }; const turned = () => { docked = 0; fit?.(); }; addEventListener('resize', turned);
    const shot = ({ base, aim, crowd, count, cam, W }) => {
      const H = innerHeight, pc = wide.matches, low = H - (pc ? 16 : docked + 4), room = pc ? Math.min(W - SIDE - 30, (W - SIDE) * .72) : W - 4, tall = pc ? 1.05 : 1.12, D = 3.6, at = { y: .77, z: 0 }, E = { y: at.y + D * Math.sin(tall), z: at.z + D * Math.cos(tall) }, l = Math.ceil(count / 2);
      const down = (y, z) => Math.atan2(E.y - y, E.z - z), front = down(.77, .8), back = pc ? Math.min(down(1.72, 1.4 * Math.cos([1.7, 1.71, 1.89, 2.06, 2.34][l])), down(.77, -.8)) : down(1.72, -1.34), top = 72; let lo = .05, hi = 1.2;
      for (let i = 0; i < 24; i++) { const k = (lo + hi) / 2, need = Math.atan((low - H / 2) / (H / 2) * k) + Math.atan((H / 2 - top) / (H / 2) * k), far = Math.hypot(E.y - .77, E.z - .74), across = 1.56 / (far * k) * H / 2; if (need < front - back || across > room) lo = k; else hi = k; }
      const tan = hi, px = H / 2 / (D * tan), tilt = front - Math.atan((low - H / 2) / (H / 2) * tan), wideAt = 1.56 / (Math.hypot(E.y - .77, E.z - .74) * tan) * H / 2, x = pc ? Math.min(SIDE / 2, Math.max(0, wideAt / 2 + 12 - (W / 2 - SIDE))) / px : 0 /* in the middle, and only as far to the left as the buttons beside it need */; cam.fov = 2 * Math.atan(tan) * 180 / Math.PI; base.set(x, E.y, E.z); aim.set(x, E.y - Math.sin(tilt), E.z - Math.cos(tilt));
    }; fit();
    import('../table/board3d.js').then(m => { if (!mono.isConnected) return; B = m.createBoard(T3, seatsNow); B.outline(p => { q('.peek').style.clipPath = `polygon(${p})`; }); if (v) B.show(v, null, { color: p => player(p).color, letter }); })
      .catch(e => { if (mono.isConnected) no3d(e); });
  }
  /* On a PC the others sit left and right of the board instead of behind it, so the board can fill the height and no hat ends up under the top bar. Their names stand in front of them. */
  function seatsNow() {
    const pc = innerWidth >= 900, n = others.length, l = Math.ceil(n / 2), tags = [...q('.mtags').children], A = [[], [98], [66, 108], [52, 85, 118], [56, 82, 108, 134]], W = innerWidth, side = q('.mono > aside').getBoundingClientRect().top, put = [];
    T3.seats.forEach((c, k) => {
      if (k >= n) return; let a = T3.kit.seatAngle(k); if (pc) { const left = k < l, d = left ? A[l][k] : A[n - l][n - 1 - k]; a = (left ? -d : d) * Math.PI / 180; c.root.position.set(Math.sin(a) * 1.5, 0, Math.cos(a) * 1.5); c.root.rotation.y = a + Math.PI; c.root.updateMatrixWorld(true); }
      const el = tags[k]; if (!el) return; const p = T3.kit.chairAt(-1).set(Math.sin(a) * 1.2, .98, Math.cos(a) * 1.2), s = T3.kit.where(p), w = el.w ||= el.offsetWidth, h = el.h ||= el.offsetHeight, x = Math.max(w / 2 + 5, Math.min(W - w / 2 - 5, s.x)); put.push({ el, w, h, x, y: Math.max(70 + h / 2, Math.min((!pc || x + w / 2 > W - 374 ? side - 6 : innerHeight - 6) - h / 2, s.y)) });
    });
    put.sort((a, b) => a.y - b.y).forEach((a, i) => { for (const b of put.slice(0, i)) if (Math.abs(a.x - b.x) < (a.w + b.w) / 2 && a.y - b.y < (a.h + b.h) / 2) a.y = b.y + (a.h + b.h) / 2 + 3; a.el.style.transform = `translate(-50%, -50%) translate(${a.x.toFixed(1)}px, ${a.y.toFixed(1)}px)`; });
  }
  // Seats, name tags and faces. Runs together with the flat screen, once the pieces have arrived.
  function people(was) {
    const i = Math.max(0, v.order.indexOf(me)), playing = v.order.includes(me); others = [...v.order.slice(i + (playing ? 1 : 0)), ...v.order.slice(0, i)];
    const gone = v.order.filter(p => v.p[p].out && (!was || was.p[p]?.out)); T3.seat(others.map(player), gone);
    const box = q('.mtags'); while (box.children.length > others.length) box.lastChild.remove(); while (box.children.length < others.length) box.append(document.createElement('div'));
    others.forEach((p, k) => { const x = v.p[p], d = was?.p[p] ? x.cash - was.p[p].cash : 0, el = box.children[k]; T3.seats[k].setHand(0); el.className = `mtag ${v.turn === p ? 'turn' : ''}`; el.style.setProperty('--c', player(p).color);
      const h = `<span>${pip(p)}${name(p)}</span><b>${x.out ? 'out' : x.cash}${x.jail ? ' 🔒' : ''}</b>${d && !x.out ? `<i class="delta ${d > 0 ? 'up' : 'dn'}" data-n="${v.rolls}.${x.cash}">${d > 0 ? '+' : '−'}${Math.abs(d)}</i>` : ''}`; if (el.h0 !== h) { el.h0 = h; el.innerHTML = h; el.w = el.h = 0; } });
    T3.setTurn(at(v.turn));
  }
  const outWord = p => { const g = (v.gone || []).find(g => g.by === p); return !g ? 'Out' : g.left ? 'Left' : 'Bankrupt'; };
  const act3d = (p, move, more) => { if (T3 && !open3d()) T3.seats[at(p)]?.play(move, more); };
  // Somebody is out: the reason stays above the buttons for a while, whatever the others do next.
  const newsHtml = () => news.map(g => `<div class="mnews">${outLine(g, who)}${g.to ? ` ${who(g.to).you ? 'You get' : `${who(g.to).left ? 'A player who left' : name(g.to)} gets`} everything.` : g.places ? ' Their places are free again.' : ''}</div>`).join('');
  function tell() {
    const g = v.gone || [], fresh = seen == null ? [] : g.slice(seen).filter(x => x.by !== me); seen = g.length; if (!g.length) news = []; if (!fresh.length || v.winner) return;
    news = [...news, ...fresh].slice(-2); clearTimeout(newsTimer); newsTimer = setTimeout(() => { news = []; root.querySelectorAll('.mnews').forEach(el => el.remove()); }, 10000);
  }
  // One sound for the biggest news: jail or bankrupt, something bought, something built, money moving, a card.
  function chime(was) {
    const p = v.order.filter(p => was.p[p]), own = Object.keys(v.own);
    sfx(p.some(x => (v.p[x].out && !was.p[x].out) || (v.p[x].jail && !was.p[x].jail)) ? 'bad' : own.some(i => was.own[i]?.by !== v.own[i].by) ? 'till' : own.some(i => v.own[i].h > (was.own[i]?.h || 0)) ? 'build'
      : v.card && v.card.n !== was.card?.n ? 'draw' : p.some(x => v.p[x].cash !== was.p[x].cash) || (v.auction && v.auction.bid !== was.auction?.bid) ? 'coin' : '');
  }
  // Things worth a reaction, found by comparing two views.
  function moments(was) {
    if (v.rolls > was.rolls + 1) return; // back after a break: just show how things stand
    for (const p of v.order) {
      if (v.p[p].out && !was.p[p].out) { slam((v.gone || []).some(g => g.by === p && g.left) ? 'A player left' : `${player(p).name} is bankrupt`, player(p).color); act3d(p, 'sad'); if (T3) setTimeout(() => { if (mono.isConnected && v.p[p]?.out) people(v); }, 2700); }
      else if (v.p[p].jail && !was.p[p].jail) { slam(`${player(p).name} goes to jail`, player(p).color); act3d(p, 'sad'); }
    }
    if (!T3) return;
    if (v.rolls === was.rolls + 1) { // rent: who did the roller pay, or still has to?
      const p = was.turn, o = v.own[v.p[p].pos], due = v.debts.find(d => d.from === p && d.to), to = due?.to || (o && o.by !== p && !o.mort && !v.p[p].jail ? o.by : null), rent = due?.amount || (to ? v.p[to].cash - was.p[to].cash : 0);
      if (to && rent >= 100 && !v.p[p].out) { act3d(p, 'slam'); if (rent >= 200) { slam(`${player(p).name} ${due ? 'owes' : 'pays'} ${rent}`, player(to).color); act3d(to, 'laugh'); } }
    }
    for (const i in v.own) if (v.own[i].h === 5 && was.own[i]?.h === 4 && v.own[i].by === was.own[i].by) { slam(`Hotel in ${BOARD[i].name}`, player(v.own[i].by).color); act3d(v.own[i].by, 'cheer'); }
    if (v.winner && !was.winner) act3d(v.winner, 'cheer', { long: 8 });
  }

  /* ----- property details ----- */
  function detail(i) {
    const s = BOARD[i], o = v.own[i]; open = i;
    let h = `<div class="deed"><h2 style="${s.group ? `background:${GROUP_COLOR[s.group]};color:${['sky', 'yellow', 'orange'].includes(s.group) ? '#1b2a2a' : '#fff'}` : ''}">${s.icon || ''} ${s.name}</h2>`;
    if (s.kind === 'street') h += `<table>${['Rent', '1 house', '2 houses', '3 houses', '4 houses', 'Hotel'].map((l, k) => `<tr class="${o && o.h === k ? 'cur' : ''}"><td>${l}</td><td>${s.rent[k]}</td></tr>`).join('')}</table><p>Rent doubles with the full colour set. Buildings cost ${HOUSE_COST[s.group]} each.</p>`;
    else if (s.kind === 'rail') h += '<table><tr><td>1 station</td><td>25</td></tr><tr><td>2 stations</td><td>50</td></tr><tr><td>3 stations</td><td>100</td></tr><tr><td>4 stations</td><td>200</td></tr></table>';
    else if (s.kind === 'util') h += '<p>Rent is 4x the dice, or 10x if the owner has both utilities.</p>';
    else h += `<p>${{ go: `Collect ${v.opts.salary} every time you pass.${v.opts.land ? ' Stop here for double.' : ''}`, jail: 'Just visiting, unless you were sent here.', parking: v.opts.pot ? `Land here to take the jackpot: ${v.pot || 0}.` : 'Nothing happens here. Relax.', gotojail: 'Go directly to jail. Do not pass Go.', tax: `Pay ${s.amount}.`, card: 'Draw a card.' }[s.kind]}</p>`;
    if (s.price) h += `<p>Price ${s.price}. ${o ? `Owned by ${pip(o.by)} ${name(o.by)}${o.mort ? ', mortgaged' : ''} ${bld(o.h)}` : 'Not owned yet.'}</p>`;
    if (isMine(i)) {
      const set = s.group && groupOf(i).every(x => isMine(x.i));
      h += `<div class="stack">${set ? btn(`Build ${o.h === 4 ? 'hotel' : 'house'} (${HOUSE_COST[s.group]})`, { type: 'build', i }, 'primary', o.h === 5) : ''}
        ${o.h ? btn(`Sell a building (+${HOUSE_COST[s.group] / 2})`, { type: 'sell', i }) : o.mort ? btn(`Pay off mortgage (${Math.ceil(s.price * .55)})`, { type: 'unmortgage', i }) : btn(`Mortgage (+${s.price / 2})`, { type: 'mortgage', i })}</div>`;
    }
    sheet(h + '<button data-close>Close</button></div>').addEventListener('close', () => { open = null; }, { once: true });
  }

  /* ----- trade builder ----- */
  const tradable = p => Object.keys(v.own).map(Number).filter(i => v.own[i].by === p && !(BOARD[i].group && groupOf(i).some(x => v.own[x.i]?.h)));
  function trade(to) {
    draft = to;
    const side = (p, key, title) => `<fieldset data-side="${key}"><legend>${title}</legend>
      <label>Cash (max ${v.p[p].cash})<input type="number" inputmode="numeric" min="0" max="${v.p[p].cash}" value="0" name="cash"></label>
      ${tradable(p).map(i => `<label class="chk"><input type="checkbox" value="${i}">${swatch(i)}${BOARD[i].name}${v.own[i].mort ? ' (mortgaged)' : ''}</label>`).join('') || '<p>No tradable properties</p>'}
      ${v.p[p].free.length ? `<label class="chk"><input type="checkbox" name="free">🗝️ Jail card</label>` : ''}</fieldset>`;
    const el = sheet(`<h2>Trade with ${name(to)}</h2><form class="trade"><div>${side(me, 'give', 'You give')}${side(to, 'get', 'You get')}</div><button class="primary">Send offer</button><button type="button" data-close>Cancel</button></form>`);
    el.addEventListener('close', () => { draft = null; }, { once: true });
    $('form', el).onsubmit = e => {
      e.preventDefault();
      const read = k => { const f = $(`[data-side=${k}]`, el); return { cash: +$('[name=cash]', f).value || 0, free: $('[name=free]', f)?.checked ? 1 : 0, props: [...f.querySelectorAll('input[value]:checked:not([name])')].map(x => +x.value) }; };
      act({ type: 'offer', to, give: read('give'), get: read('get') }); closeSheet();
    };
  }
  root.querySelector('.mono').onclick = e => {
    const s = e.target.closest('[data-i]'), t = e.target.closest('[data-trade]'), b = e.target.closest('[data-bid]');
    const l = e.target.closest('[data-look]'); if (l) look(l.dataset.look);
    if (s) detail(+s.dataset.i);
    if (t) trade(t.dataset.trade);
    if (b) act({ type: 'bid', amount: v.auction.bid + +b.dataset.bid });
  };

  const items = x => [x.cash && `<b>${x.cash}</b> cash`, ...x.props.map(i => `${swatch(i)}${BOARD[i].name}`), x.free && '🗝️ jail card'].filter(Boolean).join(', ') || 'nothing';
  function actions() {
    const mine = v.turn === me, p = v.p[me], debt = v.debts.find(d => d.from === me), out = [], mineOut = (v.gone || []).find(g => g.by === me);
    for (const t of v.trades) if (t.to === me || t.from === me) out.push(`<div class="offer"><p>${t.to === me ? `${name(t.from)} offers ${items(t.give)}<br>and wants ${items(t.get)}` : `You offered ${name(t.to)} ${items(t.give)} for ${items(t.get)}`}</p>
      <div class="btns">${t.to === me ? btn('Accept', { type: 'accept', id: t.id }, 'primary') + btn('Decline', { type: 'decline', id: t.id }) : btn('Withdraw', { type: 'decline', id: t.id })}</div></div>`);
    let msg, b = '';
    if (!p || p.out) msg = p ? `You are out. ${mineOut ? `${outLine(mineOut, who)} ` : ''}Enjoy the show.` : 'You are watching. You join in next game.';
    else if (debt) { msg = `You owe ${debt.to ? name(debt.to) : 'the bank'} <b>${debt.amount}</b>${debt.why ? ` for ${esc(debt.why)},` : ''} but have ${p.cash}. Mortgage, sell or trade to cover it.`; b = btn('Declare bankruptcy', { type: 'bankrupt' }, 'danger').replace('<button', '<button data-confirm="Give up and leave the game?"'); }
    else if (v.debts.length) msg = `Waiting for ${name(v.debts[0].from)} to raise ${v.debts[0].amount}`;
    else if (v.auction) {
      const A = v.auction;
      msg = `Auction: ${swatch(A.sq)}<b>${BOARD[A.sq].name}</b> (worth ${BOARD[A.sq].price}). ${A.by ? `${name(A.by)} ${A.by === me ? 'lead' : 'leads'} with <b>${A.bid}</b>` : 'No bids yet'}`;
      if (A.in.includes(me) && A.by !== me) b = [1, 10, 50, 100].map(n => `<button class="primary" data-bid="${n}" ${A.bid + n > p.cash ? 'disabled' : ''}>${A.bid + n}</button>`).join('') + btn('Drop out', { type: 'fold' });
    } else if (!mine) msg = `${name(v.turn)} ${{ roll: 'is about to roll', buy: `is thinking about ${BOARD[v.p[v.turn].pos].name}`, end: 'is wrapping up' }[v.phase]}`;
    else if (v.phase === 'roll') {
      msg = p.jail ? `You are in jail (try ${p.jail} of 3). Roll doubles or pay up.` : v.again ? 'Doubles! Roll again.' : 'Your turn';
      b = btn('Roll the dice', { type: 'roll' }, 'primary') + (p.jail ? btn('Pay 50', { type: 'payjail' }, '', p.cash < 50) + (p.free.length ? btn('Use jail card', { type: 'usecard' }) : '') : '');
    } else if (v.phase === 'buy') { const s = BOARD[p.pos]; msg = `${swatch(p.pos)}<b>${s.name}</b> is for sale`; b = btn(`Buy for ${s.price}`, { type: 'buy' }, 'primary', p.cash < s.price) + btn(v.opts.auction ? 'Auction it' : 'Leave it', { type: 'auction' }); }
    else { msg = 'Build, trade, or end your turn'; b = btn('End turn', { type: 'end' }, 'primary'); }
    q('.mact').innerHTML = `${newsHtml()}${out.join('')}<div class="say">${msg}</div><div class="btns">${b}</div>`;
    q('.mact').classList.toggle('idle', !b && !out.length && !news.length && !!p && !p.out); q('.mact').classList.toggle('ends', mine && v.phase === 'end' && !debt); q('.mact').classList.toggle('hot', !!(p && !p.out && (debt || mine || b || v.trades.some(t => t.to === me))));
  }

  // The card of the space somebody just came to: what it is, whose it is and what it means. It stays until the next roll. Tap it for all the rents.
  function landHtml() {
    if (!land || v.winner || !v.p[land.p] || v.p[land.p].out) return ''; const s = BOARD[land.i], f = facts(land, v, who), o = v.own[land.i];
    return `<button class="mland" data-i="${land.i}" style="--g:${GROUP_COLOR[s.group] || '#5b6b73'}"><i class="mlic">${s.icon || (o ? '🏠' : '🏙️')}</i><span><small>${pip(land.p)}${name(land.p)} landed on</small><b>${s.name}</b><small>${o ? pip(o.by) : ''}${f.what}</small></span><strong>${f.big}</strong></button>`;
  }

  // The flat screen. "drawn" is the view it showed last, so nothing is missed when several updates came in between.
  let drawn = null;
  function draw() {
    const was = drawn && v.rolls >= drawn.rolls && v.order.join() === drawn.order.join() ? drawn : null; drawn = v; heldSince = 0; clearTimeout(holdTimer);
    if (was && v.rolls === was.rolls + 1) land = landing(v, was, was.turn); else if (!was || v.rolls !== was.rolls) land = null;
    if (T3) people(was);
    if (was) { moments(was); chime(was); } tell();
    for (const el of root.querySelectorAll('.sq')) {
      const o = v.own[el.dataset.i], s = BOARD[el.dataset.i];
      el.style.setProperty('--o', o ? player(o.by).color : '#fff');
      if (was && o && was.own[el.dataset.i]?.by !== o.by) el.animate({ transform: ['scale(1.6)', 'scale(1)'], zIndex: [3, 3] }, { duration: 500, easing: 'cubic-bezier(.2, 1.3, .4, 1)' });
      el.classList.toggle('mort', !!o?.mort);
      let ob = $('.ob', el); if (s.price) { if (!ob) { ob = document.createElement('span'); ob.className = 'ob'; el.append(ob); } const h = o ? pip(o.by) : ''; if (ob.innerHTML !== h) ob.innerHTML = h; el.setAttribute('aria-label', `${s.name}, ${o ? `owned by ${player(o.by).name}` : `for sale, ${s.price}`}`); }
      if (s.group) $('.band', el).textContent = o?.h ? (o.h === 5 ? 'H' : o.h) : '';
      if (s.price) $('.pr', el).textContent = o ? (o.mort ? 'M' : v.rent[el.dataset.i] ?? '4x+') : s.price;
    }
    if (v.rolls !== rolls) {
      const d = q('.dice'); d.innerHTML = v.dice.map(dieFace).join(''); d.setAttribute('aria-label', `Dice: ${v.dice.join(' and ')}`);
      if (rolls >= 0) { d.classList.remove('shake'); void d.offsetWidth; d.classList.add('shake'); }
      rolls = v.rolls;
    }
    q('.cardmsg').innerHTML = (v.card ? `<div class="${v.card.deck}">${v.card.deck === 'chance' ? '❓' : '🎁'} ${esc(v.card.text)}</div>` : '') + landHtml();
    q('.mlog').innerHTML = [v.opts.rounds ? `Round ${v.round || 1} of ${v.opts.rounds}` : '', v.opts.pot ? `Jackpot ${v.pot || 0}` : ''].filter(Boolean).map(t => `<div><b>${t}</b></div>`).join('') + v.log.slice(-6).reverse().map(l => `<div>${logLine(l)}</div>`).join('');
    actions();
    const meIn = v.p[me] && !v.p[me].out;
    q('.mplayers').innerHTML = v.order.map(p => { const x = v.p[p], own = Object.keys(v.own).filter(i => v.own[i].by === p);
      return `<div class="mp ${v.turn === p ? 'turn' : ''} ${x.out ? 'out' : ''}">${pip(p)}<b>${name(p)}</b><strong>${was?.p[p] && !x.out && x.cash !== was.p[p]?.cash ? `<em class="delta">${x.cash > was.p[p].cash ? '+' : '−'}${Math.abs(x.cash - was.p[p].cash)}</em>` : ''}${x.out ? outWord(p) : x.cash}</strong><span>${own.map(i => swatch(i)).join('')}${'🗝️'.repeat(x.free.length)}${x.jail ? '🚔' : ''}</span>${meIn && v.opts.trade && p !== me && !x.out ? `<button class="small" data-trade="${p}" ${v.auction ? 'disabled' : ''}>Trade</button>` : ''}</div>`; }).join('');
    const props = Object.keys(v.own).map(Number).filter(isMine).sort((a, b) => Object.keys(GROUP_COLOR).indexOf(BOARD[a].group) - Object.keys(GROUP_COLOR).indexOf(BOARD[b].group) || a - b);
    q('.mine').innerHTML = meIn ? `<h3>Your properties</h3><div>${props.map(i => `<button class="prop ${v.own[i].mort ? 'mort' : ''}" data-i="${i}">${swatch(i)}${BOARD[i].name} ${v.own[i].mort ? '(M)' : bld(v.own[i].h)}</button>`).join('') || '<p>Nothing yet. Land on something and buy it.</p>'}</div>` : '';
    if (T3) {
      const x = v.p[me], c = v.card, mine = props.length, d = was?.p[me] ? x.cash - was.p[me].cash : 0;
      q('.m3log').innerHTML = (c ? `<div class="m3card ${c.deck}"><b>${name(c.by)}:</b> ${esc(c.text)}</div>` : '') + landHtml() + v.log.filter(l => !land || !/ (rolls|lands on|owes|draws|buys|pays) /.test(l)).slice(land ? -1 : -2).map(l => `<div>${logLine(l)}</div>`).join('');
      mono.classList.toggle('landed', !!$('.m3log .mland', root));
      q('.m3me').innerHTML = (meIn ? `${pip(me)}<strong>${d ? `<em class="delta">${d > 0 ? '+' : '−'}${Math.abs(d)}</em>` : ''}${x.cash}</strong><button data-look=".mine">Places ${mine}</button><button data-look=".mplayers">${v.opts.trade ? 'Trade' : 'Players'}</button>` : '<span></span>') + '<button data-look="">Board</button>';
    }
    stepTokens();
    if (open != null) detail(open);
    if (draft && (v.auction || v.p[draft].out)) { closeSheet(); toast('Trade closed, something changed'); }
  }
  return view => {
    const was = v, rolled = was && view.rolls === was.rolls + 1; v = view; ending = v.winner ? theEnd : undefined;
    if (rolled) sfx('dice', B && !open3d() && !T3.calm && at(was.turn) >= 0 ? 720 : 0);
    if (!B) return draw();
    const who = was?.turn, k = at(who);
    if (rolled && !open3d() && !T3.calm) { q('.mact').innerHTML = `${newsHtml()}<div class="say">${name(who)} ${who === me ? 'roll' : 'rolls'} the dice</div>`; q('.mact').classList.remove('hot', 'idle'); land = null; root.querySelectorAll('.mland').forEach(e => e.remove()); mono.classList.remove('landed'); if (k >= 0) T3.seats[k].play('play', { empty: true }); }
    B.show(v, was, { color: p => player(p).color, letter, delay: rolled && k >= 0 ? .72 : 0, throwFrom: () => T3.kit.chairAt(k),
      onDice: () => { sfx('knock'); const s = q('.mact .say'); if (rolled && heldSince && s) s.innerHTML = `${name(who)} rolled <b>${v.dice.join(' + ')}</b>`; } });
    if (open3d() || T3.calm || document.hidden) return draw();
    // Tell the news when the pieces have arrived, but never keep anyone waiting for long.
    heldSince ||= Date.now(); clearTimeout(holdTimer); holdTimer = setTimeout(() => { if (mono.isConnected) draw(); }, Math.max(0, 5200 - (Date.now() - heldSince)));
    B.whenStill(() => { if (heldSince && mono.isConnected) draw(); });
  };
}
