import { $, act, btn, name, pip, player, logLine, sheet, closeSheet, fly, slam, table3d } from '../app.js';
import { sfx } from '../sound.js';
import { CARDS, SETS, COLORS, ACTIONS, isProp, full, rentOf, bestRent, worth, payable } from '../shared/deal-cards.js';
import { dealFace, inkFor, CASH } from './faces.js';

const card = (id, cls = '') => `<button class="dcard ${CARDS[id].kind} ${cls}" data-card="${id}" aria-label="${CARDS[id].name}, ${CARDS[id].v}M">${dealFace(id)}</button>`;
export const art = () => { const id = f => CARDS.find(f).id;
  return `<div class="fanout" style="inset:0">${[id(c => c.v === 10), id(c => c.name === 'Paris'), id(c => c.act === 'breaker'), id(c => c.name === 'Tokyo'), id(c => c.act === 'no')].map((x, i) => card(x).replace('<button', `<span style="position:absolute;--x:${i - 2}"`).replace('</button>', '</span>')).join('')}</div>`; };
const sw = c => `<i class="sw" style="--k:${SETS[c].hex};background:${SETS[c].hex}"></i>`;
const chip = (id, cls = '', color) => `<button class="chip ${cls}" data-pay="${id}">${isProp(id) ? `<i class="sw" style="--k:${color ? SETS[color].hex : stripes(CARDS[id].colors)};background:var(--k)"></i>${CARDS[id].name}, ` : ''}${CARDS[id].v}M</button>`;
// One set on the table: every card by name, empty places, and the rent ladder with today's rent marked.
const stack = (x, who, i, isNew) => { const s = SETS[x.color], done = full(x), n = x.cards.length, rent = rentOf(x), row = (id, label, v, cls = '') => `<span class="sc ${cls} ${isNew(id) ? 'fresh' : ''}"><span>${label}</span><i>${v}</i></span>`;
  return `<button class="stk ${done ? 'full' : ''}" data-set="${who}:${i}" style="--s:${s.hex};--i:${inkFor(s.hex)}" aria-label="${s.name}, ${n} of ${s.rent.length}, rent ${rent}M"><span class="sh"><span>${s.name}</span><em>${n}/${s.rent.length}</em></span>${x.cards.map(id => row(id, CARDS[id].any ? 'Any wild' : CARDS[id].name, CARDS[id].v + 'M', CARDS[id].kind === 'wild' ? 'w' : '')).join('')}${n < s.rent.length ? `<span class="sc gap">${s.rent.length - n} more</span>` : ''}${x.house != null ? row(x.house, '🏠 House', '+3M') : ''}${x.hotel != null ? row(x.hotel, '🏨 Hotel', '+4M') : ''}
  <span class="sr"><span class="rl">${s.rent.map((r, k) => `<i class="${k === n - 1 && rent ? 'cur' : ''}">${r}</i>`).join('')}</span><b>${rent}M</b></span></button>`; };
const bankStack = (p, who, isNew) => { const by = new Map(); for (const id of [...p.bank].sort((a, b) => CARDS[b].v - CARDS[a].v)) by.set(CARDS[id].v, [...(by.get(CARDS[id].v) || []), id]);
  return `<div class="stk bnk"><span class="sh"><span>Bank</span><em>${worth(p.bank)}M</em></span>${[...by].map(([v, ids]) => `<span class="sc ${ids.some(isNew) ? 'fresh' : ''}" style="--m:${CASH[v]}"><span>${v}M</span><i>${ids.length > 1 ? 'x' + ids.length : ''}</i></span>`).join('') || '<span class="sc gap">empty</span>'}</div>`; };

// Cheapest way to pay from the bank alone; otherwise start with the whole bank and let the player add properties.
function suggest(p, owe) {
  const all = payable(p);
  if (worth(all) <= owe) return all;
  if (worth(p.bank) < owe) return [...p.bank];
  let best = new Map([[0, []]]);
  for (const id of p.bank) for (const [sum, ids] of [...best]) { const n = sum + CARDS[id].v; if (!best.has(n) || best.get(n).length > ids.length + 1) best.set(n, [...ids, id]); }
  return best.get(Math.min(...[...best.keys()].filter(n => n >= owe)));
}
// Ask one question in a sheet. Resolves to the picked value, or undefined if closed.
function choose(title, opts, note = '') {
  return new Promise(res => {
    let val;
    const el = sheet(`${title}${note ? `<p>${note}</p>` : ''}<div class="stack">${opts.map((o, i) => `<button data-k="${i}" class="${o.cls || ''}" ${o.off ? 'disabled' : ''}>${o.label}</button>`).join('')}</div><button data-close>Cancel</button>`);
    el.onclick = e => { const b = e.target.closest('[data-k]'); if (b) { val = opts[b.dataset.k].v; closeSheet(); } };
    el.addEventListener('close', () => { el.onclick = null; res(val); }, { once: true });
  });
}

export function mount(root, { me }) {
  root.innerHTML = `<section class="deal"><div class="dstrip"></div><div class="dmain"><div class="dside"><div class="dpiles"><div class="ddeck"></div><div class="dlast"></div></div><div class="dsay"><div class="dnow"></div><div class="dlog"></div></div></div><div class="dopps"></div></div>
    <div class="dock"><div class="dmine"></div><div class="dright"><div class="dpanel"></div><div class="dhand"></div></div></div><div class="dspot" aria-live="polite"></div></section>`;
  const q = s => $(s, root), strip = () => (innerHeight < 740 ? 0 : innerWidth < 900 ? 92 : innerHeight < 850 ? 100 : Math.min(170, innerHeight * .16)), T3 = strip() ? table3d(q('.deal')) : null; let seats = [], v, sel = new Set(), selKey = '', discarding = false, askKey = '', known = null, spotTimer;
  if (T3) { // the others sit in a strip along the top, faces towards you; everything you need to read is flat below them
    T3.kit.setShot(({ base, aim, cam, W, seen, portrait }) => { base.set(0, 1.42, portrait ? 2.2 : 1.9); aim.set(0, 1.16, -1); cam.fov = Math.max(portrait ? 17 : 13, 2 * Math.atan(Math.tan((portrait ? 25 : 34) * Math.PI / 180) * seen / W) * 180 / Math.PI); });
    const size = () => { if (!q('.deal.s3d')) return removeEventListener('resize', size); const h = strip(); q('.deal').style.setProperty('--strip', h + 'px'); T3.setInset(innerHeight - h - (document.querySelector('#bar')?.offsetHeight || 60)); };
    addEventListener('resize', size); size();
  }
  const others = () => v.order.filter(p => p !== me);
  const myTurn = () => v.turn === me && !v.pend && !v.winner;
  const pickPlayer = async (title, ps = others(), note = p => `bank ${worth(v.p[p].bank)}M`) => (ps.length === 1 ? ps[0] : choose(`<h2>${title}</h2>`, ps.map(p => ({ v: p, label: `${pip(p)} ${name(p)}, ${note(p)}` }))));
  const propOpts = (ps, ok) => ps.flatMap(p => v.p[p].sets.filter(ok).flatMap(x => x.cards.map(id => ({ v: { to: p, id }, label: `${sw(x.color)}${CARDS[id].name}${CARDS[id].kind === 'wild' ? ` (${SETS[x.color].name})` : ''}${ps.length > 1 || p !== me ? ` from ${name(p)}` : ''}` }))));

  async function tapHand(id) {
    if (discarding) { sel.has(id) ? sel.delete(id) : sel.add(id); return draw(); }
    const c = CARDS[id], p = v.p[me], left = v.rules.plays - v.plays, can = myTurn() && left > 0, title = `<div class="big">${card(id)}</div>`;
    const why = !myTurn() ? 'You can play this on your turn.' : left ? '' : 'You have no moves left this turn.';
    const bank = { v: 'bank', label: `Bank it as ${c.v}M` }, text = c.kind === 'act' ? ACTIONS[c.act][2] : c.kind === 'rent' ? (c.any ? 'Charge one player rent for any colour you own.' : 'Charge everyone rent for one of these colours.') : '';
    if (!can) return void choose(title, [], [text, why].filter(Boolean).join(' '));
    const play = x => act({ type: 'play', id, ...x });
    if (c.kind === 'money') { if (await choose(title, [{ ...bank, cls: 'primary' }])) play(); return; }
    if (c.kind === 'prop') { if (await choose(title, [{ v: 1, label: 'Put it on the table', cls: 'primary' }])) play(); return; }
    if (c.kind === 'wild') { const color = await choose(title, c.colors.map(x => ({ v: x, label: `${sw(x)}Use as ${SETS[x].name}${p.sets.some(s => s.color === x) ? ' (you have some)' : ''}` }))); if (color) play({ color }); return; }
    if (c.kind === 'rent') {
      const have = c.colors.filter(x => bestRent(p, x)), color = await choose(title, [...have.map(x => ({ v: x, cls: 'primary', label: `${sw(x)}Charge ${bestRent(p, x)}M for ${SETS[x].name}` })), bank], have.length ? text : 'You own nothing in these colours yet.');
      if (color === 'bank') return play({ bank: true });
      if (!color) return;
      const dbl = v.hand.filter(x => CARDS[x].act === 'double').slice(0, left - 1), base = bestRent(p, color); let n = 0;
      if (dbl.length) { n = await choose('<h2>Double the rent?</h2>', [0, ...dbl].map((_, k) => ({ v: k, label: k ? `Charge ${base * 2 ** k}M (uses ${k + 1} plays)` : `Just ${base}M`, cls: k ? 'primary' : '' }))); if (n === undefined) return; }
      const to = c.any ? await pickPlayer('Who pays?') : null;
      if (!c.any || to) play({ color, to, doubles: dbl.slice(0, n) });
      return;
    }
    const free = x => !full(x), builds = p.sets.filter(x => full(x) && !['rail', 'util'].includes(x.color) && (c.act === 'house' ? x.house == null : (x.house != null || !v.rules.first) && x.hotel == null));
    const targets = { sly: propOpts(others(), free), forced: p.sets.length ? propOpts(others(), free) : [], breaker: others().flatMap(o => v.p[o].sets.filter(full).map(x => ({ v: { to: o, id: x.cards[0] }, label: `${sw(x.color)}${SETS[x.color].name} set from ${name(o)}` }))), house: builds, hotel: builds }[c.act];
    const usable = !['no', 'double'].includes(c.act) && (!targets || targets.length);
    const how = await choose(title, [...(['no', 'double'].includes(c.act) ? [] : [{ v: 'use', label: usable ? 'Play it' : 'Nothing to use it on right now', cls: 'primary', off: !usable }]), bank], text);
    if (how === 'bank') return play({ bank: true });
    if (how !== 'use') return;
    if (c.act === 'debt') { const to = await pickPlayer('Who owes you 5M?'); if (to) play({ to }); return; }
    if (['house', 'hotel'].includes(c.act)) { const color = builds.length === 1 ? builds[0].color : await choose('<h2>Build where?</h2>', builds.map(x => ({ v: x.color, label: sw(x.color) + SETS[x.color].name }))); if (color) play({ color }); return; }
    if (!targets) return play();
    const t = await choose(`<h2>${c.act === 'breaker' ? 'Take which set?' : 'Take which property?'}</h2>`, targets); if (!t) return;
    if (c.act !== 'forced') return play({ to: t.to, take: t.id });
    const g = await choose(`<h2>Give what in return?</h2>`, propOpts([me], () => true), `You get ${CARDS[t.id].name}.`);
    if (g) play({ to: t.to, take: t.id, give: g.id });
  }
  async function tapSet(who, i) {
    const x = v.p[who]?.sets[i]; if (!x) return;
    const moves = who === me && myTurn() && (!v.rules.flip || v.plays < v.rules.plays) ? x.cards.filter(id => CARDS[id].kind === 'wild').flatMap(id => CARDS[id].colors.filter(c => c !== x.color).map(c => ({ v: { id, color: c }, label: `Move ${CARDS[id].any ? 'any-colour' : ''} wild to ${sw(c)}${SETS[c].name}` }))) : [];
    const m = await choose(`<h2>${who === me ? 'Your' : name(who) + "'s"} ${SETS[x.color].name}</h2><div class="cards">${x.cards.map(id => card(id)).join('')}${[x.house, x.hotel].filter(h => h != null).map(id => card(id)).join('')}</div>`, moves, `Rent: ${SETS[x.color].rent.map((r, k) => `${k + 1} card${k ? 's' : ''} ${r}M`).join(', ')}.${moves.length ? (v.rules.flip ? ' Moving a wild costs a move.' : ' Moving wilds is free.') : ''}`);
    if (m) act({ type: 'move', ...m });
  }
  root.querySelector('.deal').onclick = e => {
    const h = e.target.closest('.dhand [data-card]'), s = e.target.closest('[data-set]'), c = e.target.closest('[data-pay]'), k = e.target.closest('[data-do]');
    if (h) tapHand(+h.dataset.card);
    if (s) { const [who, i] = s.dataset.set.split(':'); tapSet(who, +i); }
    if (c) { const id = +c.dataset.pay; sel.has(id) ? sel.delete(id) : sel.add(id); draw(); }
    if (k?.dataset.do === 'pay') act({ type: 'pay', cards: [...sel] });
    if (k?.dataset.do === 'end') { if (v.hand.length > v.rules.limit) { discarding = true; sel = new Set(); draw(); } else act({ type: 'end' }); }
    if (k?.dataset.do === 'discard') act({ type: 'end', discard: [...sel] });
    if (k?.dataset.do === 'cancel') { discarding = false; sel = new Set(); draw(); }
  };

  const doBtn = (label, a, cls = '', off = false) => `<button class="${cls}" data-do="${a}" ${off ? 'disabled' : ''}>${label}</button>`;
  function panel() {
    const e = v.pend, noes = v.hand.filter(id => CARDS[id].act === 'no').length, no = noes ? btn('🙅 Just Say No', { type: 'no' }, 'danger') : '';
    if (!v.p[me]) return ['You are watching. You join in next game.', ''];
    if (e) {
      const t = e.targets.find(t => t.ball === me);
      if (!t) return [`Waiting for ${e.targets.map(t => name(t.ball)).join(', ')} to answer`, ''];
      if (e.by === me) return [`${name(t.pid)} said no! Say no right back?`, btn('🙅 Just Say No', { type: 'no', target: t.pid }, 'danger') + btn('Let it go', { type: 'accept', target: t.pid })];
      const what = e.act === 'rent' ? `charges you rent for ${sw(e.color)}${SETS[e.color].name}` : e.act === 'birthday' ? 'has a birthday' : e.act === 'debt' ? 'sent a debt collector' : '';
      if (e.amount) {
        const p = v.p[me], all = payable(p), sum = worth([...sel]), ok = sum >= e.amount || sel.size === all.length;
        const chips = [...p.bank.map(id => chip(id, sel.has(id) ? 'on' : '')), ...p.sets.flatMap(x => [...x.cards, x.house, x.hotel].filter(id => id != null && CARDS[id].v).map(id => chip(id, sel.has(id) ? 'on' : '', x.color)))];
        return [`${name(e.by)} ${what}. Pay <b>${e.amount}M</b>${worth(all) < e.amount ? ' (everything you have)' : ', no change given'}`, `<div class="chips">${chips.join('')}</div>${doBtn(`Pay ${sum}M`, 'pay', 'primary', !ok)}${no}`];
      }
      const x = v.p[me].sets.find(x => x.cards.includes(e.take));
      return [`${name(e.by)} wants ${e.act === 'breaker' ? `your whole ${sw(x.color)}<b>${SETS[x.color].name}</b> set` : `your ${sw(x.color)}<b>${CARDS[e.take].name}</b>`}${e.act === 'forced' ? ` and gives you <b>${CARDS[e.give].name}</b>` : ''}`, btn(e.act === 'forced' ? 'Swap' : 'Hand it over', { type: 'accept' }) + no];
    }
    if (v.turn !== me) return [`${name(v.turn)} is playing, ${v.rules.plays - v.plays} move${v.rules.plays - v.plays === 1 ? '' : 's'} left`, ''];
    if (discarding) { const n = v.hand.length - v.rules.limit; return [`Pick ${n} card${n > 1 ? 's' : ''} to discard (${sel.size} picked)`, doBtn('Discard and end turn', 'discard', 'primary', sel.size !== n) + doBtn('Back', 'cancel')]; }
    const left = v.rules.plays - v.plays;
    return [left ? `Your turn: play up to ${left} more card${left > 1 ? 's' : ''}` : v.rules.flip ? 'No moves left.' : 'No moves left. You can still move wilds.', doBtn('End turn', 'end', left ? '' : 'primary')];
  }
  function draw() {
    const [say, b] = panel();
    q('.dpanel').innerHTML = `<div class="say">${say}</div><div class="btns">${b}</div>`;
    q('.dpanel').classList.toggle('hot', v.ask.includes(me) && !v.winner);
    const rank = id => ({ prop: 0, wild: 1, rent: 2, act: 3, money: 4 })[CARDS[id].kind] * 200 + (isProp(id) ? COLORS.indexOf(CARDS[id].colors[0]) : 0) * 10 + id / 200;
    q('.dhand').innerHTML = [...v.hand].sort((a, b) => rank(a) - rank(b)).map(id => card(id, `${sel.has(id) && discarding ? 'on' : ''} ${known && !known.has(id) ? 'new' : ''}`)).join('');
  }
  const goal = p => `<span class="goal" title="${v.done[p]} of ${v.rules.sets} sets">${Array.from({ length: v.rules.sets }, (_, k) => `<i class="${k < v.done[p] ? 'on' : ''}"></i>`).join('')}</span>`;
  // Hold up the last card someone played, so nobody misses it.
  function spotlight(l) {
    const c = CARDS[l.id], who = name(l.by), s = who === 'You' ? '' : 's', to = l.to ? ' on ' + name(l.to).replace('You', 'you') : '', text = l.how === 'bank' ? `${who} bank${s} ${c.v}M` : l.how === 'prop' ? `${who} play${s} ${c.name === 'Wild' ? 'a wild' : c.name}` : l.how === 'build' ? `${who} build${s} a ${c.name.toLowerCase()}` : `${who} play${s} ${c.name}${to}`;
    q('.dnow').innerHTML = text; if (l.by === me) return; const home = q(`.opp[data-p="${l.by}"]`)?.getBoundingClientRect(); fly(q('.dlast .dcard'), home); if (['bank', 'prop'].includes(l.how)) return; // those are easy to spot on the player's own board
    q('.dspot').style.setProperty('--c', player(l.by).color); q('.dspot').innerHTML = `${card(l.id)}<p>${text}</p>`; fly(q('.dspot .dcard'), home); clearTimeout(spotTimer); spotTimer = setTimeout(() => { if (q('.dspot')) q('.dspot').innerHTML = ''; }, 1500);
  }
  return view => {
    const was = v, first = !was; v = view; const ownedBefore = was && new Set(was.order.flatMap(p => was.p[p] ? [...was.p[p].bank, ...was.p[p].sets.flatMap(x => [...x.cards, x.house, x.hotel])].map(id => p + id) : []));
    if (was && v.pend && v.pend.id !== was.pend?.id && v.pend.act === 'breaker') slam('Deal Breaker', player(v.pend.by).color);
    else if (was && v.last?.n !== was.last?.n && CARDS[v.last?.id]?.act === 'no') slam('Just Say No!', player(v.last.by).color);
    else if (was) for (const p of v.order) if (v.done[p] > (was.done[p] || 0) && !v.winner) slam(`${player(p).name}: ${v.done[p]} of ${v.rules.sets} sets`, player(p).color);
    if (was) { // a card to the table, cards from the deck, money changing hands
      const has = (x, p) => (x.p[p] ? x.p[p].sets.reduce((n, s) => n + s.cards.length, 0) : 0), some = f => v.order.some(p => v.p[p] && was.p[p] && f(p));
      if (v.top !== was.top || some(p => has(v, p) > has(was, p))) sfx('card'); if (some(p => worth(v.p[p].bank) > worth(was.p[p].bank))) sfx('coin', 90); if (v.deck < was.deck) sfx('draw', 160);
    }
    if (v.turn !== me || v.pend) discarding = false;
    const key = v.pend && v.ask.includes(me) ? 'p' + v.pend.id : '';
    if (key !== selKey) { selKey = key; sel = new Set(key && v.pend.amount && v.pend.by !== me ? suggest(v.p[me], v.pend.amount) : []); }
    sel = new Set([...sel].filter(id => (discarding ? v.hand : v.p[me] ? payable(v.p[me]) : []).includes(id)));
    const ak = `${v.turn}|${v.pend?.id}|${v.winner}`; if (askKey && ak !== askKey) closeSheet(); askKey = ak;
    const at = Math.max(0, v.order.indexOf(me)); seats = [...v.order.slice(at + (v.p[me] ? 1 : 0)), ...v.order.slice(0, at)];
    const isNew = p => id => !!ownedBefore && !ownedBefore.has(p + id), sets = p => v.p[p].sets.map((x, i) => stack(x, p, i, isNew(p))).join('');
    if (T3) { T3.seat(seats.map(player)); seats.forEach((p, i) => { T3.seats[i].setHand(v.p[p].count); T3.tag(i, name(p)); }); T3.setTurn(seats.indexOf(v.turn)); if (v.last && was?.last?.n !== v.last.n) T3.seats[seats.indexOf(v.last.by)]?.play('play', { empty: true }); if (v.winner && !was?.winner) T3.seats[seats.indexOf(v.winner)]?.play('cheer', { long: 8 }); }
    const box = q('.dopps'), cols = seats.length < 2 ? 1 : seats.length < 5 ? 2 : 3; box.style.setProperty('--cols', cols); box.classList.toggle('solo', seats.length === 1);
    box.innerHTML = seats.map(p => { const x = v.p[p], t = v.pend?.targets.find(t => t.ball === p); return `<div class="opp ${v.turn === p ? 'turn' : ''}" data-p="${p}"><div class="oh">${pip(p)}<b>${name(p)}</b>${goal(p)}${t ? `<em>${v.pend.amount && p === t.pid ? `owes ${v.pend.amount}M` : 'answering'}</em>` : v.turn === p ? '<em>playing</em>' : ''}<span class="hc" title="Cards in hand">${x.count}</span></div>
      <div class="osets">${bankStack(x, p, isNew(p))}${sets(p)}</div></div>`; }).join('');
    q('.ddeck').innerHTML = `<b>${v.deck}</b>cards left`; q('.dlast').innerHTML = v.last ? card(v.last.id) : v.top != null ? card(v.top) : '';
    q('.dlog').innerHTML = v.log.slice(-7).map(l => `<div>${logLine(l)}</div>`).join('');
    const p = v.p[me], mine = q('.dmine'), x = q('.dmine .osets')?.scrollLeft || 0;
    mine.innerHTML = p ? `<div class="oh"><b>Your table</b>${goal(me)}<span class="hc" title="Cards in hand">${p.count}</span></div><div class="osets">${bankStack(p, me, isNew(me))}${sets(me) || '<p>Play properties to build sets here</p>'}</div>` : ''; if (p) q('.dmine .osets').scrollLeft = x;
    if (v.last && was && was.last?.n !== v.last.n) spotlight(v.last); else if (first) q('.dnow').innerHTML = '';
    draw(); if (known) { const from = q('.ddeck').getBoundingClientRect(); root.querySelectorAll('.dhand .new').forEach((el, i) => fly(el, from, i * 90)); }
    known = new Set(v.hand);
  };
}
