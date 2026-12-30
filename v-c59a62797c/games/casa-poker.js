// Poker in Casa Suwerte on the page: the line that says what to do, your best hand in words, the buttons, the list of hands, the tags with name, stack and last move, and the whole table as rows in the simple view.
// Cards count here only after they have turned over in the room.
import { worth, words, kindOf, LIST, KINDS, UNIT, BUY, TOP_UP } from '../shared/casa-poker.js';
import { change, CAPS } from '../shared/casa.js';
const played = { get n() { try { return +localStorage.pkHands || 0; } catch { return 9; } }, add() { try { localStorage.pkHands = this.n + 1; } catch { /* no storage: the beginner lines just show again */ } } };
const low = w => (/^(Straight|Flush|Full|Royal)/.test(w) ? 'a ' : '') + w[0].toLowerCase() + w.slice(1), sum = o => Object.values(o || {}).reduce((a, b) => a + b, 0), five = n => Math.floor(n / UNIT) * UNIT;
export const poker = c => {
  let to = null, sure = '', list = false, was = null, counted = -1, hold = 0, held = 0, turned = '';
  const P = () => c.v.pk, me = c.me, name = p => c.esc(c.player(p).name), stack = () => P().stacks[me] || 0, inHand = v => !!v.who?.includes(me), alive = v => inHand(v) && !v.fold.includes(me);
  const up = (v, id) => (c.flat || !c.scene ? true : c.scene.known('pk', `${v.round}:${id}`)), board = v => (v.board || []).filter((x, i) => x >= 0 && up(v, `b:${i}`)), hand = (v, p) => (v.cards?.[p] || []).filter((x, i) => x >= 0 && up(v, `${p}:${i}`)), best = (v, p = me) => { const h = hand(v, p); return h.length === 2 ? worth([...h, ...board(v)]) : -1; };
  const tall = () => c.sec.clientWidth / c.sec.clientHeight < .85, all = v => (v.pot || 0) + sum(v.bets), B = (key, text, o = {}) => `<button data-do="${key}" class="${o.main ? 'primary' : ''} ${o.cls || ''}" ${o.off ? 'disabled' : ''} ${o.say ? `aria-label="${o.say}"` : ''} ${o.on !== undefined ? `aria-pressed="${o.on}"` : ''}>${text}</button>`;

  /* ----- the raise: four simple steps, and 5 more or less ----- */
  const steps = v => { const y = v.you, mine = v.bets[me] || 0, pot = all(v) + y.call, at = part => mine + y.call + Math.round(pot * part / UNIT) * UNIT; return { min: y.min, half: at(.5), pot: at(1), max: y.max }; }, set = n => { const y = P().you; if (!y) return; to = Math.max(y.min, Math.min(y.max, n)); sure = ''; c.paint(); };
  const stop = () => { clearTimeout(hold); clearInterval(hold); hold = 0; removeEventListener('pointerup', stop); removeEventListener('pointercancel', stop); };
  c.sec.addEventListener('pointerdown', e => { const k = e.target.closest?.('[data-do=pkless], [data-do=pkmore]')?.dataset.do; if (!k) return; stop(); addEventListener('pointerup', stop); addEventListener('pointercancel', stop); hold = setTimeout(() => { hold = setInterval(() => { if (to === null || !P().you) return stop(); held = performance.now(); set(to + (k === 'pkless' ? -UNIT : UNIT)); }, 110); }, 450); }); // held down: it goes on
  const esc = e => { if (!c.sec.isConnected) { removeEventListener('keydown', esc); return; } if (e.key === 'Escape' && (list || to !== null)) { if (list) list = false; else to = null; sure = ''; c.paint(); } }; addEventListener('keydown', esc);

  /* ----- the bar ----- */
  const strip = v => { const w = alive(v) ? best(v) : -1; return `<div class="pkstrip"><span>${w >= 0 ? `You have: <b>${words(w)}</b>` : inHand(v) && !alive(v) ? 'You folded this hand.' : inHand(v) ? 'Your cards are coming.' : stack() ? `You have <b>${stack()}</b> on the table.` : 'Each hand starts with a 5 and a 10 in the pot.'}</span>${B('pklist', 'Hand rankings', { on: list })}</div>`; };
  function acts(v) {
    const y = v.you, call = y ? y.call : Math.min(stack(), Math.max(0, (v.high || 0) - (v.bets[me] || 0))), allIn = call > 0 && call === stack(), verb = v.high ? 'Raise' : 'Bet', open = !!y && to !== null && y.can;
    const row = open ? (() => { const s = steps(v), q = (k, text, n) => B('pk' + k, `${text}<small>${n}</small>`, { off: n < s.min || n > s.max, on: to === n }), max = to === y.max; return `<div class="pkraise"><div class="pksteps">${q('min', 'Smallest', s.min)}${q('half', 'Half the pot', s.half)}${q('pot', 'The pot', s.pot)}${q('max', 'All in', s.max)}</div><div class="pkfine">${B('pkless', '&minus;5', { off: to <= y.min, say: '5 less' })}${B('pkgo', max ? (sure === 'go' ? `Tap again: all in with ${to}` : `All in: ${to}`) : v.high ? `Raise to ${to}` : `Bet ${to}`, { main: 1 })}${B('pkmore', '+5', { off: max, say: '5 more' })}</div></div>`; })() : '';
    return `${row}<div class="pkacts">${B('pkfold', 'Fold', { off: !y })}${B('pkcall', call ? (sure === 'call' ? `Tap again: all in` : allIn ? `Call ${call}, all in` : `Call ${call}`) : 'Check', { off: !y, main: !open })}${B('pkraise', verb, { off: !y?.can, on: open })}</div>`;
  }
  const chips = () => { const room = Math.min(TOP_UP - stack(), five(c.free())); return room >= UNIT ? `<div class="pkadd">${room > 50 ? B('pkadd50', 'Add 50') : ''}${B('pkfill', `Add ${room}${stack() + room === TOP_UP ? `, up to ${TOP_UP}` : ''}`)}</div>` : ''; };
  const with2 = (v, p) => (v.shown.includes(p) ? best(v, p) : -1);
  function result(v) {
    const won = v.won[me] || 0, put = v.put, w = with2(v, me), how = w >= 0 ? ` ${low(words(w))}.` : ''; if (won > put) return `You win ${won - put}${how ? ` with ${low(words(w))}` : ''}.`; if (won) return won === put ? 'You share the pot and get back what you put in.' : `You get ${won} back of the ${put} you put in.`;
    const l = Object.entries(v.won).sort((a, b) => b[1] - a[1]); if (l.length > 1 && v.res.length === 1) return `${l.map(q => name(q[0])).join(' and ')} share the pot.`; const [p, n] = l[0], x = with2(v, p); return `${name(p)} wins ${n}${x >= 0 ? ` with ${low(words(x))}` : ''}${l[1] ? `, ${name(l[1][0])} wins ${l[1][1]}` : ''}.`;
  }
  function line(v) {
    const y = v.you, early = played.n < 2; if (y) { const n = y.call; if (to !== null) return 'Pick how much, then press the yellow button.'; if (early) return v.street ? (n ? `${n} to stay in. Fold gives your cards up and costs nothing more.` : 'Nobody has bet. Check goes on for free, Bet puts caps in.') : n ? `Make the best five cards from your two and the five on the table. Call ${n} stays in, Fold gives up.` : 'You are already in. Check goes on for free, Raise puts more in.'; return n ? `Your move. ${n} to stay in, ${all(v)} in the pot.` : `Your move. You can check for free.${all(v) ? ` ${all(v)} in the pot.` : ''}`; }
    if (v.phase === 'deal') { const n = v.last[me]?.[1]; return v.sb === me || v.bb === me ? `You have the ${v.sb === me ? 'small' : 'big'} blind: ${n} go in before the cards come.` : 'Two cards for everybody. Only you see yours.'; }
    if (v.phase === 'play') return `${name(v.turn)} is thinking.`; if (v.phase === 'act') return 'The bets go into the pot.'; if (v.phase === 'show') return 'The cards are turned. The best five win.'; if (v.phase === 'pay') return result(v);
    if (v.phase === 'board') return [(v.hot ? 'Nobody can bet any more. ' : '') + ['', 'The flop: three cards for everybody.', 'The turn: one more card for everybody.', 'The river: the last card.'][v.street]][0]; return '';
  }
  function bar() {
    const v = P(), n = stack(), free = c.free(), key = `${v.round}:${v.street}:${v.high}:${v.turn}`; if (key !== turned) { turned = key; sure = ''; to = null; } if (!v.you) to = null;
    if (alive(v) && v.phase !== 'pay') return [line(v), `<div class="pkbar">${strip(v)}${acts(v)}</div>`];
    const after = v.phase === 'pay' && inHand(v) ? result(v) : ''; if (!n && c.v.closing) return ['The house is closing.', `<div class="pkbar">${strip(v)}</div>`];
    if (!n) return free < BUY[0] ? [after || `You need ${BUY[0]} tansan of your own to play here. Every other game pays some, and Tita Barya gives 30 for free once a day.`, `<div class="pkbar">${strip(v)}</div>`] : [after || `You play against each other, not against the house. How much do you take to the table?`, `<div class="pkbar">${strip(v)}<div class="pkadd">${BUY.map((b, i) => B(`pkbuy${b}`, `Take ${b}`, { off: free < b, main: !i })).join('')}</div></div>`];
    if (v.out.includes(me)) return ['You are sitting out. Your caps are safe.', `<div class="pkbar">${strip(v)}<div class="pkadd">${B('pkback', 'Play again', { main: 1 })}</div></div>`];
    const mates = v.sits.length > 1; return [v.phase === 'pay' ? result(v) : v.phase === 'bet' ? (v.soon ? 'The next hand starts in a moment.' : mates ? 'Waiting for the others.' : c.v.bots.length ? 'Somebody is on the way to play with you.' : 'Poker needs two. Invite somebody to play with you.') : inHand(v) ? line(v) : `You are in from the next hand. ${v.phase === 'play' ? line(v) : ''}`, `<div class="pkbar">${strip(v)}${chips()}</div>`];
  }

  /* ----- tags ----- */
  const DID = { small: n => `Small blind ${n}`, big: n => `Big blind ${n}`, fold: () => 'Fold', check: () => 'Check', call: n => `Call ${n}`, raise: n => `Raise to ${n}`, bet: n => `Bet ${n}`, allin: n => `All in ${n}` };
  function status(v, p) {
    const n = v.stacks[p] || 0, on = v.who?.includes(p) && !v.gone.includes(p); if (v.won?.[p] && on) { const w = with2(v, p); return [`Gets ${v.won[p]}${w >= 0 && !tall() ? `: ${low(words(w))}` : ''}`, 'won']; } if (on && v.fold.includes(p)) return ['Fold', 'off']; if (on && v.shown.includes(p)) { const w = best(v, p); return [w < 0 ? 'Shows' : tall() ? KINDS[kindOf(w)] : words(w), '']; } if (on && v.muck.includes(p)) return ['Not better', 'off'];
    if (on && v.turn === p) return ['Thinking', 'now']; if (on && v.last[p]) return [DID[v.last[p][0]](v.last[p][1]), '']; if (on) return [n ? '' : 'All in', '']; if (v.out.includes(p)) return ['Sits out', 'off']; return [n ? (v.who ? 'Next hand' : '') : 'Watches', 'off'];
  }
  const tag = p => { const v = P(), [text, cls] = status(v, p); return [`<b>${name(p)}</b><span>${v.stacks[p] || 0}</span>${text ? `<i>${text}</i>` : ''}`, `pktag ${cls}`]; };
  function pin(id) {
    const v = P(), [k, p] = id.split(':'); if (k === 'who') return tag(p); if (k === 'bet') return v.bets?.[p] ? [`<b>${v.bets[p]}</b>`, 'pkbet'] : ['', '']; if (k === 'pot') { const l = v.pots || []; if (!l[p]?.n) return ['', '']; const one = (t, i) => `<div><small>${i ? 'Side pot' : 'Pot'}</small> <b>${t.n}</b></div>`; return [tall() ? l.map(one).join('') : one(l[p], +p), 'pkpot']; } return ['', ''];
  }

  /* ----- the list of hands, and the simple view ----- */
  const ranks = v => { const w = alive(v) ? best(v) : -1, k = w >= 0 ? kindOf(w) : -1; return `<div class="pklist" role="dialog" aria-label="Hand rankings"><div class="pkhead"><b>Best hand first</b>${B('pklist', 'Close')}</div>${LIST.map(([n, text, cards]) => `<div class="${n === k ? 'on' : ''}"><span><b>${KINDS[n]}</b><small>${n === k ? 'You have this now' : text}</small></span><span class="pkex">${cards.map(x => c.cardHtml(x)).join('')}</span></div>`).join('')}</div>`; };
  function rows(v) {
    const pile = n => (n ? `<span class="cspile">${change(n).slice(0, 5).map(x => `<i>${c.cap(CAPS[x], 'plain')}<b>${x}</b></i>`).join('')}</span>` : ''), b = v.board || [], pots = (v.pots || []).filter(t => t.n);
    return `<div class="pktable"><div class="csrow pkboard">${[0, 1, 2, 3, 4].map(i => (b[i] === undefined ? '<i class="pcard pkno" aria-hidden="true"></i>' : c.cardHtml(b[i]))).join('')}</div><div class="pkpots">${pots.length ? pots.map((t, i) => `<span>${i ? 'Side pot' : 'Pot'} <b>${t.n}</b></span>`).join('') : '<span>Pot <b>0</b></span>'}</div><div class="csfolk">${v.sits.filter(p => p !== me).map(p => { const [text, cls] = status(v, p), h = v.cards?.[p] || []; return `<div class="pkman ${cls}"><b>${name(p)}${v.btn === p ? ' <u title="Dealer button">D</u>' : ''}</b><span>${v.stacks[p] || 0}</span><div>${h.map(x => c.cardHtml(x)).join('')}</div><i>${text || '&nbsp;'}</i></div>`; }).join('')}</div>${v.sits.includes(me) ? `<div class="csrow you"><small>You${v.btn === me ? ' <u title="Dealer button">D</u>' : ''}</small><div class="pkmine">${(v.cards?.[me] || []).map(x => c.cardHtml(x)).join('')}</div><span>${stack()} left</span>${v.bets?.[me] ? `<span>Bet ${v.bets[me]}</span>${pile(v.bets[me])}` : ''}</div>` : ''}</div>`;
  }

  /* ----- what somebody taps ----- */
  const send = a => { sure = ''; to = null; c.act({ type: 'game', ...a }); };
  function press(d) {
    const k = d.do, v = P(), y = v.you; if (!k?.startsWith('pk')) return false; if (k === 'pklist') { list = !list; c.paint(); return true; } if (k.startsWith('pkbuy')) { send({ do: 'buy', n: +k.slice(5) }); return true; } if (k === 'pkadd50') { send({ do: 'buy', n: 50 }); return true; } if (k === 'pkfill') { send({ do: 'buy', n: Math.min(TOP_UP - stack(), five(c.free())) }); return true; } if (k === 'pkback') { send({ do: 'back' }); return true; } if (!y) return true;
    if (k === 'pkfold') send({ do: 'fold' }); else if (k === 'pkcall') { if (y.call && y.call === stack() && sure !== 'call') { sure = 'call'; c.paint(); } else send({ do: y.call ? 'call' : 'check' }); } else if (k === 'pkraise') { to = to === null ? y.min : null; sure = ''; c.paint(); }
    else if (k === 'pkless' || k === 'pkmore') { if (performance.now() - held > 250) set(to + (k === 'pkless' ? -UNIT : UNIT)); } else if (k === 'pkgo') { if (to === y.max && sure !== 'go') { sure = 'go'; c.paint(); } else send({ do: 'raise', to }); } else { const s = steps(v)[k.slice(2)]; if (s) set(s); } return true;
  }
  // What can be heard follows what changed on the table.
  function sounds(first) {
    const v = P(), s = c.sfx, now = { round: v.round, dealt: sum(Object.fromEntries(Object.entries(v.cards || {}).map(([p, l]) => [p, l.length]))), laid: v.board?.length || 0, open: (v.board || []).filter(x => x >= 0).length, bets: sum(v.bets), fold: v.fold?.length || 0, checks: Object.values(v.last || {}).filter(q => q[0] === 'check').length, shown: v.shown?.length || 0, phase: v.phase, turn: v.turn }, w = was; was = now; if (first || !w) return; const late = c.scene && !c.calm() ? 260 : 0, same = w.round === now.round;
    if (same && now.dealt > w.dealt && v.phase === 'deal' || now.laid > w.laid && same) s('draw'); if (same && (now.open > w.open || now.shown > w.shown)) s('card', late); if (now.laid > w.laid && same && (now.laid === 5 || v.hot && now.laid > 3)) { s('heart', 900); s('heart', 1700); }
    if (now.bets > w.bets) for (let i = 0; i < Math.min(4, change(now.bets - w.bets).length); i++) s('cap', 120 + i * 110); if (same && now.fold > w.fold) s('slide'); if (same && now.checks > w.checks) s('knock'); if (now.turn === me && w.turn !== me) s('turn');
    if (v.phase === 'act' && w.phase === 'play' && now.bets) { s('cap', 950); s('cap', 1060); } if (v.phase === 'pay' && w.phase !== 'pay') { const n = (v.won[me] || 0) - v.put; if (n > 0 && inHand(v)) s('ready'); for (let i = 0; i < 3; i++) s('cap', 300 + i * 110); if (inHand(v) && counted !== v.round) { counted = v.round; played.add(); } }
  }
  return { without: 'If you get up now, your hand is folded. What you put in stays in the pot, and the rest of your caps goes back to you.', bar, press, pin, sounds, mid: () => { const v = P(); return (c.flat ? rows(v) : '') + (list ? ranks(v) : ''); }, lying: () => { const v = P(); return stack() + (alive(v) && v.phase !== 'pay' ? v.put : 0); }, bound: () => { const v = P(); return alive(v) && !['show', 'pay'].includes(v.phase) ? v.put : 0; }, label: p => (tall() || list && c.v.seat[p] % 2 ? ['', ''] : tag(p)) };
};
