import { $, act, btn, name, pip, player, logLine, sheet, closeSheet, fly, slam, table3d } from '../app.js';
import { sfx } from '../sound.js';
import { CARDS, SETS, COLORS, ACTIONS, isProp, full, rentOf, bestRent, worth, payable } from '../shared/deal-cards.js';
import { dealFace, inkFor, CASH } from './faces.js';
import { parts, fitTables, fitOne, fitHand, places, LEAN, NAME, PAD, TALL } from './deal-fit.js';
import { story } from './deal-end.js';

const card = (id, cls = '') => `<button class="dcard ${CARDS[id].kind} ${cls}" data-card="${id}" aria-label="${CARDS[id].name}, ${CARDS[id].v}M">${dealFace(id)}</button>`;
// The end screen: which sets did it, with which move, and how close the others were. Only set once somebody has won: app.js takes the strip that shows whose move it is away from any game that has an ending.
export let ending;
const who = p => ({ n: name(p), you: name(p) === 'You', left: !('wins' in player(p)) }); // somebody who left is not in the room any more
function theEnd(v) {
  const { lines, rows } = story(v, who);
  return { title: `<span class="endbig">${name(v.winner)}</span>`, sub: who(v.winner).you ? 'win' : 'wins', note: `<span class="dend">${lines.map(l => `<span>${l}</span>`).join('')}<span class="drows">${rows.map(r => `<span class="drow">${pip(r.p)}<b>${name(r.p)}</b><i>${r.done > v.rules.sets ? `${r.done} sets` : `${r.done} of ${v.rules.sets}`}</i>${r.colors.length ? `<small>${r.colors.map(c => `<span>${sw(c)}${SETS[c].name}</span>`).join('')}</small>` : ''}</span>`).join('')}</span></span>` };
}
export const art = () => { const id = f => CARDS.find(f).id;
  return `<div class="fanout" style="inset:0">${[id(c => c.v === 10), id(c => c.name === 'Paris'), id(c => c.act === 'breaker'), id(c => c.name === 'Tokyo'), id(c => c.act === 'no')].map((x, i) => card(x).replace('<button', `<span style="position:absolute;--x:${i - 2}"`).replace('</button>', '</span>')).join('')}</div>`; };
const sw = c => `<i class="sw" style="--k:${SETS[c].hex};background:${SETS[c].hex}"></i>`;
const chip = (id, cls = '', color) => `<button class="chip ${cls}" data-pay="${id}">${isProp(id) ? `<i class="sw" style="--k:${color ? SETS[color].hex : stripes(CARDS[id].colors)};background:var(--k)"></i>${CARDS[id].name}, ` : ''}${CARDS[id].v}M</button>`;
// One set on the table: every card by name, empty places, and the rent ladder with today's rent marked.
const stack = (x, who, i, isNew, mark = () => '') => { const s = SETS[x.color], done = full(x), n = x.cards.length, rent = rentOf(x), row = (id, label, v, cls = '') => `<span class="sc ${cls} ${isNew(id) ? 'fresh' : ''} ${mark(id)}"><span>${label}</span><i>${v}</i></span>`;
  return `<button class="stk ${done ? 'full' : ''} ${x.cards.some(id => mark(id)) ? 'marked' : ''}" data-set="${who}:${i}" style="--s:${s.hex};--i:${inkFor(s.hex)}" aria-label="${s.name}, ${n} of ${s.rent.length}, rent ${rent}M"><span class="sh"><span>${s.name}</span><em>${n}/${s.rent.length}</em></span>${x.cards.map(id => row(id, CARDS[id].any ? 'Any wild' : CARDS[id].name, CARDS[id].v + 'M', CARDS[id].kind === 'wild' ? 'w' : '')).join('')}${n < s.rent.length ? `<span class="sc gap">${s.rent.length - n} more</span>` : ''}${x.house != null ? row(x.house, '🏠 House', '+3M') : ''}${x.hotel != null ? row(x.hotel, '🏨 Hotel', '+4M') : ''}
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
  root.innerHTML = `<section class="deal"><div class="dstrip"></div><div class="dopps"></div>
    <div class="dmid"><div class="dside"><div class="ddeck"></div><div class="dlast"></div><div class="dsay"><div class="dnow"></div><div class="dlog"></div></div></div><div class="dpanel"></div></div>
    <div class="dock"><div class="dmine"></div><div class="dhand"></div></div><div class="dcall" role="status"></div></section>`;
  const q = s => $(s, root), T3 = innerHeight >= 740 ? table3d(q('.deal')) : null; let seats = [], v, sel = new Set(), selKey = '', discarding = false, askKey = '', known = null, lastHtml = '', lastKey = '', P = null, lastOpps = '', lastMine = '', lastTurn = '', ownedBefore = null;
  // The others sit in a strip along the top, faces towards you, whole heads and hats; everything you need to read is flat below them.
  if (T3) T3.kit.setShot(({ base, aim, cam, W, seen, count }) => { const few = count < 3; base.set(0, 1.75, few ? 3.1 : 3.6); aim.set(0, few ? 1.16 : 1.2, -1); cam.fov = 2 * Math.atan(Math.max(few ? .115 : .096, (count < 4 ? .3 : .41) * seen / W)) * 180 / Math.PI; });
  // How big every part is depends on the screen and on how many play (deal-fit.js).
  function size() {
    const el = q('.deal'); if (!el) return removeEventListener('resize', size); const bar = document.querySelector('#bar')?.offsetHeight || 60; P = parts(innerWidth, innerHeight, seats.length || 1, { bar: bar + 6, three: !!T3 });
    el.classList.toggle('wide', P.wide); for (const [k, x] of Object.entries({ t: P.text, strip: P.strip, pile: P.pile / 1.44, band: P.band || 0, dock: P.dock || 0 })) el.style.setProperty('--' + k, x.toFixed(1) + 'px'); T3?.setInset(innerHeight - P.strip - bar); if (v) { hand(); tables(); }
  }
  addEventListener('resize', size); size();
  const others = () => v.order.filter(p => p !== me);
  const myTurn = () => v.turn === me && !v.pend && !v.winner;
  const pickPlayer = async (title, ps = others(), note = p => `bank ${worth(v.p[p].bank)}M`) => (ps.length === 1 ? ps[0] : choose(`<h2>${title}</h2>`, ps.map(p => ({ v: p, label: `${pip(p)} ${name(p)}, ${note(p)}` }))));
  const mineOf = c => Math.max(0, ...v.p[me].sets.filter(x => x.color === c && !full(x)).map(x => x.cards.length)), about = (p, x) => { const n = SETS[x.color].rent.length, k = mineOf(x.color); return p === me ? `Your ${SETS[x.color].name}, ${x.cards.length} of ${n}${full(x) ? '. This breaks your set' : ''}` : `From ${name(p)}. You have ${k} of ${n} ${SETS[x.color].name}${k + 1 === n ? ', this completes it' : ''}`; };
  const propOpts = (ps, ok) => ps.flatMap(p => v.p[p].sets.filter(ok).flatMap(x => x.cards.map(id => ({ v: { to: p, id }, label: `${sw(x.color)}${CARDS[id].name}${CARDS[id].kind === 'wild' ? ' (wild)' : ''}<small>${about(p, x)}</small>` }))));

  // What putting this card down as that colour does to your table: how full the set gets, and the rent.
  const adds = color => { const p = v.p[me], s = SETS[color], x = p.sets.find(x => x.color === color && !full(x)), n = (x?.cards.length || 0) + 1, of = s.rent.length; return n === of ? `Completes your ${s.name} set! Rent ${s.rent[n - 1]}M` : `${s.name}: ${n} of ${of} then. Rent ${s.rent[n - 1]}M`; };
  const NOT = { house: 'You need a complete set without a house first.', hotel: 'You need a complete set with a house first.', breaker: 'Nobody has a complete set yet.', sly: 'Nobody has a property you can take yet.', forced: 'You both need a property to swap.' };
  async function tapHand(id) {
    if (discarding) { sel.has(id) ? sel.delete(id) : sel.add(id); return draw(); }
    const c = CARDS[id], p = v.p[me], left = v.rules.plays - v.plays, can = myTurn() && left > 0, title = `<div class="big">${card(id)}</div>`;
    const why = !myTurn() ? 'You can play this on your turn.' : left ? '' : 'You have no moves left this turn.';
    const bank = { v: 'bank', label: `Bank it as ${c.v}M` }, text = c.kind === 'act' ? ACTIONS[c.act][2] : c.kind === 'rent' ? (c.any ? 'Charge one player rent for any colour you own.' : 'Charge everyone rent for one of these colours.') : '';
    if (!can) return void choose(title, [], [text, why].filter(Boolean).join(' ') || why);
    const play = x => act({ type: 'play', id, ...x });
    if (c.kind === 'money') { if (await choose(title, [{ ...bank, cls: 'primary' }], 'Money in your bank pays what you owe. With an empty bank you pay with property.')) play(); return; }
    if (c.kind === 'prop') { if (await choose(title, [{ v: 1, label: lab('Put it on the table', adds(c.colors[0])), cls: 'primary' }], `Collect a whole colour to complete a set. ${v.rules.sets} sets win.`)) play(); return; }
    if (c.kind === 'wild') { const color = await choose(title, c.colors.map(x => ({ v: x, label: lab(`${sw(x)}Use as ${SETS[x].name}`, adds(x)), cls: p.sets.some(s => s.color === x && !full(s)) ? 'primary' : '' })), 'A wild counts as one of these colours. You can move it later.'); if (color) play({ color }); return; }
    if (c.kind === 'rent') {
      const have = c.colors.filter(x => bestRent(p, x)), color = await choose(title, [...have.map(x => ({ v: x, cls: 'primary', label: `${sw(x)}Charge ${bestRent(p, x)}M for ${SETS[x].name}` })), bank], have.length ? text : `${text} You own nothing in ${c.any ? 'any colour' : 'these colours'} yet, so you can only bank it.`);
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
    const how = await choose(title, [...(['no', 'double'].includes(c.act) ? [] : [{ v: 'use', label: usable ? 'Play it' : 'Nothing to use it on right now', cls: 'primary', off: !usable }]), bank], usable || ['no', 'double'].includes(c.act) ? text : `${text} ${NOT[c.act] || ''}`);
    if (how === 'bank') return play({ bank: true });
    if (how !== 'use') return;
    if (c.act === 'debt') { const to = await pickPlayer('Who owes you 5M?'); if (to) play({ to }); return; }
    if (['house', 'hotel'].includes(c.act)) { const color = builds.length === 1 ? builds[0].color : await choose('<h2>Build where?</h2>', builds.map(x => ({ v: x.color, label: sw(x.color) + SETS[x.color].name }))); if (color) play({ color }); return; }
    if (!targets) return play();
    const t = await choose(`<h2>${c.act === 'breaker' ? 'Tap the set you want' : c.act === 'forced' ? 'Trade, step 1 of 2: tap the card you want' : 'Tap the card you want'}</h2>`, targets, 'They can still say no.'); if (!t) return;
    if (c.act !== 'forced') return play({ to: t.to, take: t.id });
    const g = await choose(`<h2>Trade, step 2 of 2: tap the card you give</h2>`, propOpts([me], () => true), `You get ${CARDS[t.id].name} from ${name(t.to)} for it.`);
    if (g) play({ to: t.to, take: t.id, give: g.id });
  }
  async function tapSet(who, i) {
    const x = v.p[who]?.sets[i]; if (!x) return;
    const moves = who === me && myTurn() && (!v.rules.flip || v.plays < v.rules.plays) ? x.cards.filter(id => CARDS[id].kind === 'wild').flatMap(id => CARDS[id].colors.filter(c => c !== x.color).map(c => ({ v: { id, color: c }, label: `Move ${CARDS[id].any ? 'any-colour' : ''} wild to ${sw(c)}${SETS[c].name}` }))) : [];
    const m = await choose(`<h2>${who === me ? 'Your' : name(who) + "'s"} ${SETS[x.color].name}</h2><div class="cards">${x.cards.map(id => card(id)).join('')}${[x.house, x.hotel].filter(h => h != null).map(id => card(id)).join('')}</div>`, moves, `Rent: ${SETS[x.color].rent.map((r, k) => `${k + 1} card${k ? 's' : ''} ${r}M`).join(', ')}.${moves.length ? (v.rules.flip ? ' Moving a wild costs a move.' : ' Moving wilds is free.') : ''}`);
    if (m) act({ type: 'move', ...m });
  }
  root.querySelector('.deal').onclick = e => {
    const h = e.target.closest('.dhand [data-card]'), s = e.target.closest('[data-set]'), c = e.target.closest('[data-pay]'), k = e.target.closest('[data-do]'), t = e.target.closest('[data-table]');
    if (h) tapHand(+h.dataset.card);
    if (s) { const [who, i] = s.dataset.set.split(':'); tapSet(who, +i); }
    if (t && !s) { const p = t.dataset.table; sheet(`<h2>${name(p)}</h2><p>${v.done[p]} of ${v.rules.sets} full sets, ${some(v.p[p].count)} in hand.</p><div class="osets" style="--em:15px">${bankStack(v.p[p], p, () => false)}${v.p[p].sets.map((x, i) => stack(x, p, i, () => false).replace('<button', '<div').replace('</button>', '</div>')).join('')}</div><button data-close>Close</button>`); }
    if (c) { const id = +c.dataset.pay; sel.has(id) ? sel.delete(id) : sel.add(id); draw(); }
    if (k?.dataset.do === 'pay') act({ type: 'pay', cards: [...sel] });
    if (k?.dataset.do === 'end') { if (v.hand.length > v.rules.limit) { discarding = true; sel = new Set(); draw(); } else act({ type: 'end' }); }
    if (k?.dataset.do === 'discard') act({ type: 'end', discard: [...sel] });
    if (k?.dataset.do === 'cancel') { discarding = false; sel = new Set(); draw(); }
  };

  // Every button says under its name what will happen.
  const lab = (t, small) => `${t}${small ? `<small>${small}</small>` : ''}`, doBtn = (label, a, cls = '', off = false) => `<button class="${cls}" data-do="${a}" ${off ? 'disabled' : ''}>${label}</button>`, some = n => `${n} card${n === 1 ? '' : 's'}`;
  const dots = (n, of) => `<span class="dots" role="img" aria-label="${n} of ${of} plays left">${Array.from({ length: of }, (_, k) => `<i class="${k < n ? 'on' : ''}"></i>`).join('')}</span>`, face = (id, text, cls = '') => `<figure class="${cls}">${card(id).replace('<button', '<div').replace('</button>', '</div>').replace(/ data-card="\d+"/, '')}<figcaption>${text}</figcaption></figure>`;
  const setOf = id => { for (const p of v.order) { const x = v.p[p]?.sets.find(x => x.cards.includes(id)); if (x) return x; } }, called = id => (CARDS[id].kind === 'wild' ? `${SETS[setOf(id)?.color]?.name || ''} wild` : CARDS[id].name), thing = e => { const x = setOf(e.take); return `${x ? sw(x.color) : ''}${e.act === 'breaker' && x ? `the whole ${SETS[x.color].name} set` : called(e.take)}`; };
  // What the game wants from you now, or whom it waits for. kind: ask (you have to answer), mine, drop, wait. tag: one word for it, head: what to do, note: why.
  function panel() {
    const e = v.pend, no = v.hand.some(id => CARDS[id].act === 'no') ? btn(lab('🙅 Just Say No', e?.amount ? 'You pay nothing' : 'You keep it'), { type: 'no' }, 'danger') : '';
    if (!v.p[me]) return { kind: 'wait', tag: 'Watching', head: 'You join in next game.' };
    if (v.winner) return { kind: 'wait', tag: 'Game over', head: `${name(v.winner)} won.` };
    if (e) {
      const t = e.targets.find(t => t.ball === me), by = name(e.by);
      if (!t) {
        const who = e.targets.map(t => name(t.ball)).join(', '), many = e.targets.length > 1, back = !many && e.targets[0].ball === e.by;
        return { kind: 'wait', tag: 'Wait', pid: e.targets[0].ball, head: back ? `${who} may say no back` : e.amount ? `${who} ${many ? 'have' : 'has'} to pay ${e.by === me ? 'you' : by} ${e.amount}M` : `${who} has to answer`, note: back ? '' : e.amount ? 'Or say no.' : `${e.by === me ? 'You want' : by + ' wants'} ${thing(e)}.` };
      }
      if (e.by === me) return { kind: 'ask', tag: 'Refused', icon: '🙅', pid: t.pid, head: `${name(t.pid)} said no to you`, note: e.amount ? `You asked for ${e.amount}M.` : `You asked for ${thing(e)}.`, btns: btn(lab('🙅 Say no back', `Then they have to ${e.amount ? 'pay' : 'give it'}`), { type: 'no', target: t.pid }, 'primary') + btn(lab('Let it go', 'You get nothing'), { type: 'accept', target: t.pid }) };
      if (e.amount) {
        const p = v.p[me], all = payable(p), sum = worth([...sel]), broke = worth(all) < e.amount, ok = sum >= e.amount || sel.size === all.length, group = (t, l) => (l.length ? `<div class="chips"><span>${t}</span>${l.join('')}</div>` : '');
        const what = e.act === 'rent' ? `${by} charges rent for ${sw(e.color)}${SETS[e.color].name}.` : e.act === 'birthday' ? `It is ${by}'s birthday.` : `${by} sent a debt collector.`;
        return { kind: 'ask', tag: 'Pay', icon: '💰', pid: e.by, head: `Pay ${by} ${e.amount}M`, note: `${what} ${broke ? 'You have less than that, so you pay with everything.' : 'Tap cards to change what you pay with.'}`,
          body: `<div class="dlist">${group('Bank', p.bank.map(id => chip(id, sel.has(id) ? 'on' : '')))}${group('Properties', p.sets.flatMap(x => [...x.cards, x.house, x.hotel].filter(id => id != null && CARDS[id].v).map(id => chip(id, sel.has(id) ? 'on' : '', x.color))))}</div><div class="paid ${ok ? 'ok' : ''}" style="--f:${Math.min(1, sum / e.amount)}"><i></i><span>${sum}M of ${e.amount}M</span></div>`,
          btns: doBtn(lab(ok ? `Pay ${sum}M` : `Pick ${e.amount - sum}M more`, !ok ? 'Then you can pay' : sum > e.amount ? `${sum - e.amount}M too much, no change back` : broke ? 'That is all you have' : 'Exactly right'), 'pay', 'primary', !ok) + no };
      }
      const x = setOf(e.take), whole = e.act === 'breaker', swap = e.act === 'forced';
      return { kind: 'ask', tag: swap ? 'Trade' : 'Give', icon: swap ? '🔁' : '🫳', pid: e.by, head: swap ? `${by} wants to trade with you` : `${by} takes ${whole ? 'your whole set' : 'your card'}`, note: whole ? `${sw(x.color)}${SETS[x.color].name}, ${some(x.cards.length)}.` : '',
        body: `<div class="swap">${(whole ? x.cards : [e.take]).map((id, i) => face(id, i ? '&nbsp;' : 'You give', 'out')).join('')}${swap ? `<b class="arr" aria-hidden="true">⇄</b>${face(e.give, 'You get', 'in')}` : ''}</div>`, btns: btn(swap ? lab('Trade', `You get ${called(e.give)}`) : lab('Hand it over', whole ? `The ${SETS[x.color].name} set` : called(e.take)), { type: 'accept' }, 'primary') + no };
    }
    const left = v.rules.plays - v.plays, l = v.order, next = name(l[(l.indexOf(v.turn) + 1) % l.length]), over = v.hand.length - v.rules.limit;
    if (v.turn !== me) return { kind: 'wait', tag: 'Wait', pid: v.turn, head: `${name(v.turn)} is playing`, note: next === 'You' ? 'You are next.' : '', side: dots(left, v.rules.plays) };
    if (discarding) { const more = over - sel.size; return { kind: 'drop', tag: 'Discard', icon: '🗑️', head: `Tap ${some(over)} to throw away`, note: `You may keep ${v.rules.limit}. Picked: ${sel.size} of ${over}.`, btns: doBtn(lab(more ? `Pick ${Math.abs(more)} ${more < 0 ? 'fewer' : 'more'}` : `Throw away ${some(over)}`, 'Then your turn ends'), 'discard', 'primary', !!more) + doBtn(lab('Back', 'Keep playing'), 'cancel') }; }
    return { kind: 'mine', tag: 'Your turn', icon: '👉', head: left ? 'Tap a card' : 'No plays left', note: left ? `You first see what it does. ${left} play${left > 1 ? 's' : ''} left.` : v.rules.flip ? '' : 'You can still move wild cards.', side: dots(left, v.rules.plays), btns: doBtn(lab('End turn', over > 0 ? `First throw away ${some(over)}` : left ? `Skip ${left === 1 ? 'your last play' : `${left} plays`}` : `${next} ${next === 'You' ? 'are' : 'is'} next`), 'end', left ? '' : 'primary') };
  }
  function draw() {
    const o = panel(), el = q('.dpanel'), key = [o.kind, v.turn, v.pend?.id, o.tag].join(), html = `<div class="dhead"><b class="dtag">${o.icon ? `<span aria-hidden="true">${o.icon}</span>` : ''}${o.tag}</b><div class="say"><strong>${o.pid && o.pid !== me ? pip(o.pid) : ''}<span>${o.head}</span></strong>${o.note ? `<p>${o.note}</p>` : ''}</div>${o.side || ''}</div>${o.body ? `<div class="dbody">${o.body}</div>` : ''}${o.btns ? `<div class="btns">${o.btns}</div>` : ''}`;
    if (html !== lastHtml) { lastHtml = html; const at = q('.dlist')?.scrollTop || 0; el.innerHTML = html; if (q('.dlist')) q('.dlist').scrollTop = at; }
    if (key !== lastKey) { lastKey = key; el.className = `dpanel ${o.kind}`; if (o.kind !== 'wait') { void el.offsetWidth; el.classList.add('come'); } q('.dcall').textContent = el.querySelector('.say').textContent; } // it slides in once when something new is asked, and is read out
    q('.deal').dataset.now = o.kind; q('.deal').classList.toggle('paying', o.kind === 'ask' && !!v.pend.amount && v.pend.by !== me); const h = q('.dhand'); h.classList.toggle('rest', o.kind === 'wait' || o.kind === 'ask' || o.kind === 'mine' && v.plays >= v.rules.plays); h.classList.toggle('pick', o.kind === 'drop');
    hand(); tables();
  }
  // Your hand always fits: next to each other, or overlapping with enough of every card in view.
  function hand() {
    const el = q('.dhand'), n = v.hand.length, f = fitHand(n, (el.clientWidth || innerWidth) - (P.wide ? 16 : 0), P.card), per = Math.ceil(n / f.rows), rank = id => ({ prop: 0, wild: 1, rent: 2, act: 3, money: 4 })[CARDS[id].kind] * 200 + (isProp(id) ? COLORS.indexOf(CARDS[id].colors[0]) : 0) * 10 + id / 200;
    const all = [...v.hand].sort((a, b) => rank(a) - rank(b)).map(id => card(id, `${sel.has(id) && discarding ? 'on' : ''} ${known && !known.has(id) ? 'new' : ''}`)); el.style.setProperty('--w', f.w.toFixed(1) + 'px'); el.style.setProperty('--see', f.see.toFixed(1) + 'px'); el.classList.toggle('over', !!f.over);
    el.innerHTML = Array.from({ length: f.rows }, (_, i) => `<div class="hrow">${all.slice(i * per, (i + 1) * per).join('')}</div>`).join('');
  }
  // Everybody's sets and bank, as large as the room allows. Empty places show how many sets it takes.
  function tables() {
    const isNew = p => id => !!ownedBefore && !ownedBefore.has(p + id), marks = id => { const e = v.pend; if (!e || e.amount) return ''; return id === e.give ? 'give' : id === e.take || e.act === 'breaker' && setOf(e.take)?.cards.includes(id) ? 'want' : ''; }; // a mark on the cards somebody asks for
    const list = p => [{ rows: Math.max(1, new Set(v.p[p].bank.map(id => CARDS[id].v)).size), foot: false }, ...v.p[p].sets.map(x => ({ rows: x.cards.length + (x.cards.length < SETS[x.color].rent.length) + (x.house != null) + (x.hotel != null), foot: true, keep: x.cards.filter(marks).length }))];
    const sets = (p, w, f) => `<div class="osets ${f.lean ? 'lean' : ''} ${f.lean > 1 ? 'heads' : ''}" style="--em:${f.em}px">` + bankStack(v.p[p], p, isNew(p)) + v.p[p].sets.map((x, i) => stack(x, p, i, isNew(p), marks)).join('') + (f.lean ? '' : '<span class="stk ghost" aria-hidden="true"></span>'.repeat(places(w, f.em, 1 + v.p[p].sets.length, v.rules.sets - v.p[p].sets.length))) + '</div>';
    q('.dsay').classList.toggle('open', !!v.pend); const box = q('.dopps'), W = (box.clientWidth || innerWidth) - (P.wide ? 32 : 16), f = fitTables(W, (box.clientHeight || 316) - 16, seats.map(list), { cap: P.cap, name: P.wide ? NAME : TALL }), brief = !P.wide && (!f.fits || f.each.some(e => e.lean)); if (brief) f.cols = seats.length > 4 ? 2 : 1; const bw = (W - 8 * (f.cols - 1)) / f.cols - PAD,
    html = seats.map((p, i) => { const x = v.p[p], t = v.pend?.targets.find(t => t.ball === p); return `<div class="opp ${v.turn === p ? 'turn' : ''} ${brief ? `brief ${f.cols < 2 ? 'line' : ''}` : ''}" data-p="${p}" ${brief ? `data-table="${p}" role="button" tabindex="0"` : ''}><div class="oh">${pip(p)}<b>${name(p)}</b>${goal(p)}${t ? `<em>${v.pend.amount && p === t.pid ? `owes ${v.pend.amount}M` : 'answering'}</em>` : v.turn === p ? '<em class="pl">playing</em>' : ''}<span class="hc" title="Cards in hand">${x.count}</span></div>
      ${brief ? `<div class="ochips"><span class="obank">Bank ${worth(x.bank)}M</span>${x.sets.map(s => `<span class="${s.cards.some(marks) ? 'want' : ''}">${sw(s.color)}${SETS[s.color].name} ${s.cards.length}/${SETS[s.color].rent.length}</span>`).join('')}</div>` : sets(p, bw, f.each[i])}</div>`; }).join('');
    box.style.setProperty('--cols', f.cols); box.classList.toggle('solo', seats.length === 1); box.classList.toggle('long', !f.fits); if (html !== lastOpps) { const at = box.scrollTop; lastOpps = html; box.innerHTML = html; box.scrollTop = at; }
    if (!f.fits && lastTurn !== v.turn) { const el = q('.opp.turn'); if (el) box.scrollTop += el.getBoundingClientRect().top - box.getBoundingClientRect().top - 8; } lastTurn = v.turn; // too many for this screen: whoever plays comes into view
    const mine = q('.dmine'); if (!v.p[me]) { mine.innerHTML = lastMine = ''; return; } const mw = mine.clientWidth || innerWidth * .45, high = P.wide ? P.card - 20 : P.mine * (q('.deal').dataset.now === 'ask' ? .62 : 1), m = fitOne(list(me), mw, high, P.cap) || { em: LEAN, lean: 2 };
    const own = `<div class="oh"><b>Your table</b>${goal(me)}<small class="ogoal">${v.done[me]} of ${v.rules.sets} full sets</small><span class="hc" title="Cards in hand">${v.p[me].count}</span></div>${sets(me, mw, m)}`; if (own !== lastMine) { lastMine = own; mine.innerHTML = own; }
  }
  // How close somebody is to winning: one place for every set they need. A tick for a full one, and how many cards the next best ones have.
  const goal = p => { const best = new Map(), need = v.rules.sets; for (const [i, x] of v.p[p].sets.entries()) { const k = v.rules.dup ? i : x.color, r = x.cards.length / SETS[x.color].rent.length; if (!(best.get(k)?.r >= r)) best.set(k, { r, x }); } const l = [...best.values()].sort((a, b) => b.r - a.r);
    return `<span class="goal" role="img" aria-label="${v.done[p]} of ${need} full sets" title="${v.done[p]} of ${need} full sets">${Array.from({ length: need }, (_, k) => { const s = l[k]; return s ? `<i class="${full(s.x) ? 'on' : ''}" style="--s:${SETS[s.x.color].hex};--f:${s.r}"><u>${full(s.x) ? '✓' : `${s.x.cards.length}/${SETS[s.x.color].rent.length}`}</u></i>` : '<i></i>'; }).join('')}</span>`; };
  // The last card somebody played flies to its place beside the words that say what it does.
  function spotlight(l) {
    const c = CARDS[l.id], who = name(l.by), s = who === 'You' ? '' : 's', to = l.to ? ' on ' + name(l.to).replace('You', 'you') : '', text = l.how === 'bank' ? `${who} bank${s} ${c.v}M` : l.how === 'prop' ? `${who} play${s} ${c.name === 'Wild' ? 'a wild' : c.name}` : l.how === 'build' ? `${who} build${s} a ${c.name.toLowerCase()}` : `${who} play${s} ${c.name}${to}`;
    q('.dnow').innerHTML = `${text}${l.how === 'act' ? `<small>${c.kind === 'act' ? `${ACTIONS[c.act][2].split('. ')[0].replace(/\.$/, '')}.` : c.any ? 'One player pays rent.' : 'Everybody pays rent.'}</small>` : ''}`; if (l.by === me) return; const home = q(`.opp[data-p="${l.by}"]`)?.getBoundingClientRect(); fly(q('.dlast .dcard'), home, 0, 650);
  }
  return view => {
    const was = v, first = !was; v = view; ending = v.winner ? theEnd : undefined; ownedBefore = was && new Set(was.order.flatMap(p => was.p[p] ? [...was.p[p].bank, ...was.p[p].sets.flatMap(x => [...x.cards, x.house, x.hotel])].map(id => p + id) : []));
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
    const ak = `${v.turn}|${v.pend?.id}|${v.winner}`; if (askKey && ak !== askKey && !$('.howto')) closeSheet(); askKey = ak;
    const at = Math.max(0, v.order.indexOf(me)); const many = seats.length; seats = [...v.order.slice(at + (v.p[me] ? 1 : 0)), ...v.order.slice(0, at)]; if (seats.length !== many) size();
    if (T3) { T3.seat(seats.map(player)); seats.forEach((p, i) => { T3.seats[i].setHand(v.p[p].count); T3.tag(i, name(p)); }); T3.setTurn(seats.indexOf(v.turn)); if (v.last && was?.last?.n !== v.last.n) T3.seats[seats.indexOf(v.last.by)]?.play('play', { empty: true }); if (v.winner && !was?.winner) T3.seats[seats.indexOf(v.winner)]?.play('cheer', { long: 8 }); }
    q('.ddeck').innerHTML = `<b>${v.deck}</b>cards left`; q('.dlast').innerHTML = v.last ? card(v.last.id) : v.top != null ? card(v.top) : '';
    q('.dlog').innerHTML = v.log.slice(-7).reverse().map(l => `<div>${logLine(l)}</div>`).join('');
    draw(); if (v.last && was && was.last?.n !== v.last.n) spotlight(v.last); else if (first) q('.dnow').innerHTML = '';
    if (known) { const from = q('.ddeck').getBoundingClientRect(); root.querySelectorAll('.dhand .new').forEach((el, i) => fly(el, from, i * 90)); }
    known = new Set(v.hand);
  };
}
