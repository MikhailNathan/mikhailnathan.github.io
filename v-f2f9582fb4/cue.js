/* What you MUST do now, in the middle of the screen, the same way in every game. Two kinds:
 *   go: the button itself stands in the middle until you press it (roll, buy). `hide` is the same button in the game's own panel, gone while this one shows.
 *   no go: a card in the middle for a moment, then it moves to the thing to press, which keeps a steady gold ring until you have done it. Nothing for ten seconds: the card comes back.
 * want() only reads the view, so tests can ask it. It never decides when: the card waits until the thing it points at (`at`) is on the screen, so it never talks before the game has shown what happened.
 * late: no card at first, only the ring, and the card when nothing has happened for ten seconds.
 * Never flashing: the ring only breathes slowly, and stands still with reduced motion. */
import { ITEMS } from './shared/perya-board.js';
import { BOARD } from './shared/mono-board.js';
const READY = '.pyready .pygo, .pyopenfoot .pygo, .pyfoot .pygo, .gfgo, .bready, .chfoot .primary'; // everybody waits for this one
const plural = (n, w) => `${n} ${w}${n === 1 ? '' : 's'}`, ok = ':not(:disabled)';
const WANT = {
  uno(v, me) {
    if (v.turn !== me) return null; const k = [v.hand?.length, v.drew, v.pending, v.roulette, v.log?.length].join();
    if (v.roulette) return { k, i: '🎨', t: 'Pick a colour', s: 'Then you draw until it shows up', at: `.rpick button${ok}` };
    if (v.playable?.length) return { k, i: '🃏', t: v.drew ? 'Play it?' : 'Your turn', s: v.drew ? (v.force ? 'Play the card you drew' : 'Play the card you drew, or pass') : v.pending ? `Stack a draw card, or take ${v.pending}` : 'Play one of the bright cards', at: '.ucard.ok', ring: false };
    return { k, i: '🫳', t: v.pending ? `Take ${v.pending} cards` : v.drew ? 'Pass' : 'Draw a card', s: v.drew ? 'Nothing fits this time' : v.pending ? '' : 'None of your cards fits', at: v.drew ? '.uno .uact button' : `.uno .pile${ok}` };
  },
  bluff(v, me) {
    if (v.turn !== me) return null; const k = [v.round, v.phase, v.pile, v.hand?.length, v.log?.length].join();
    if (v.phase === 'drink') return { k, i: '🥤', t: 'Pick a cup', s: v.peppers > 1 ? `${v.peppers} of yours are bad` : 'One of yours is bad', at: `.uact .cup${ok}` };
    if (v.mustCall) return { k, i: '🫵', t: 'Call it', s: 'Only you have cards left', at: '.uact .danger' };
    return v.prev ? { k, i: '🤨', t: 'Believe it?', s: 'Call Liar, or tap cards and play on', at: '.uact .danger', ring: false } : { k, i: '🃏', t: 'You start', s: `Tap 1 to ${v.most} cards, then say it`, at: '.bluff .hand button, .uno .hand button', ring: false };
  },
  deal(v, me) {
    const e = v.pend?.targets?.find(t => t.ball === me), at = `.dpanel .btns .primary${ok}`;
    if (e) return { k: ['ask', v.pend.id, v.pend.act, v.pend.targets.length, e.pid].join(), i: '❗', t: v.pend.by === me ? 'They said no!' : v.pend.amount ? `Pay ${v.pend.amount}M` : 'Answer this', read: '.dpanel .say strong span', at, need: '.dpanel.ask' };
    if (v.pend || v.turn !== me) return null; const left = v.rules.plays - v.plays;
    return left ? { k: 'turn', i: '🃏', t: v.plays ? 'Still your turn' : 'Your turn', s: `Tap a card. You can play ${left}${v.plays ? ' more' : ''}`, at: '.dpanel .btns button', need: '.dpanel.mine', ring: false } : { k: 'end', i: '🏁', t: 'End your turn', s: 'No plays left', at, need: '.dpanel.mine', late: true };
  },
  monopoly(v, me) {
    const p = v.p?.[me]; if (!p || p.out) return null; const at = `.mact .btns .primary${ok}`, debt = v.debts?.find(d => d.from === me), hide = '.mact > .btns', deal = v.trades?.find(t => t.to === me);
    if (debt) return { k: 'debt' + debt.amount, i: '💸', t: `You owe ${debt.amount}`, s: `You have ${p.cash}. Mortgage, sell or trade`, at: '.mact > .say' }; if (v.debts?.length) return null;
    if (v.auction) return v.auction.in.includes(me) && v.auction.by !== me ? { k: 'bid' + v.auction.sq, i: '🔨', t: 'Auction!', s: `${BOARD[v.auction.sq].name}: bid, or drop out`, at: `.mact [data-bid]${ok}` } : null;
    if (deal) return { k: 'deal' + deal.id, i: '🤝', t: 'A trade for you', s: 'Accept or decline', at: '.mact .btns .primary' }; if (v.turn !== me) return null;
    if (v.phase === 'roll') return { k: ['roll', v.round, p.pos, p.jail, v.again].join(), i: '🎲', t: p.jail ? 'You are in jail' : v.again ? 'Doubles!' : 'Your turn', s: p.jail ? `Try ${p.jail} of 3: roll doubles or pay` : v.again ? 'You roll again' : '', at, hide, go: [['Roll the dice', { type: 'roll' }], ...(p.jail ? [['Pay 50', { type: 'payjail' }, p.cash < 50], ...(p.free?.length ? [['Use jail card', { type: 'usecard' }]] : [])] : [])] };
    if (v.phase === 'buy') { const s = BOARD[p.pos]; return { k: ['buy', p.pos, v.round].join(), i: '🏠', t: `Buy ${s.name}?`, s: s.rent ? `Whoever lands here pays you ${s.rent[0]}, and more with houses. You have ${p.cash}` : `Whoever lands here pays you. You have ${p.cash}`, at: '.mact .btns button', hide, go: [[`Buy for ${s.price}`, { type: 'buy' }, p.cash < s.price], [v.opts?.auction ? 'Auction it' : 'Leave it', { type: 'auction' }]] }; }
    return { k: 'end' + v.round, i: '🏁', t: 'End your turn', s: 'Or build and trade first', at, late: true };
  },
  boga(v, me) {
    if (v.out?.includes(me) && !v.bet && !v.final && v.order.includes(me)) return { k: 'bet' + v.round, i: '⭐', t: 'Who wins this round?', s: 'Guess right for an extra item', at: '.bgwho .can [data-p]' };
    return v.turn !== me ? null : { k: ['turn', v.round, v.log?.length].join(), i: '🎯', t: 'Your turn', s: 'Tap who to aim at, or use an item', at: '.bgdo .bgfire, .bgpanel:not(:has(.bgfire)) .bgwho .can [data-p]' };
  },
  bahala: () => ({ k: 'pick', at: `[data-split]${ok}, [data-stand]${ok}, [data-pass]${ok}` }),
  perya(v, me) {
    const b = v.b; if (v.phase !== 'board' || !b || b.who !== me || b.stage === 'ev' || b.stage === 'open') return null; const k = [b.stage, v.round, b.pos?.[me]].join(), a = b.ask;
    if (b.stage === 'fork') return { k: k + b.t?.left, i: '🔀', t: 'Which way?', s: `${plural(b.t?.left ?? 0, 'space')} to go`, at: '.pysheet .pyway' };
    if (b.stage === 'tala') return { k, i: '🌟', t: 'Buy the tala?', s: `You have ${plural(b.coins[me], 'coin')}`, at: '.pysheet .pytwo .pygo', hide: '.pysheet', go: [[`Buy it for ${a.cost} coins`, { type: 'buy', yes: true }], ['Not now', { type: 'buy', yes: false }]] };
    if (b.stage === 'shop') return { k, i: '🛍️', t: 'Sari-sari store', s: 'Buy something, or walk on', at: '.pysheet .pyitem:not(:disabled), .pysheet .pytwo button', late: true };
    if (b.stage === 'bonus') return { k, i: '🎁', t: 'Pick a bonus', s: 'Because you are last', at: '.pysheet .pyitem' };
    const bag = (b.bag?.[me] || []).some(x => !ITEMS[x]?.self) && !b.t?.used; return { k, i: '🎲', t: 'Your turn', s: bag ? 'Or use an item first' : '', at: '.pysheet .pyroll', hide: '.pysheet .pyroll', go: [[b.t?.dice > 1 ? 'Roll both dice' : b.slow?.includes?.(me) ? 'Roll the slow dice' : 'Roll the dice', { type: 'roll' }]] };
  },
};
export function want(game, v, me) {
  if (!v || v.winner || !v.order?.includes(me)) return null;
  return WANT[game]?.(v, me) || (v.ask?.includes(me) || v.ready && !v.ready.includes(me) ? { k: 'ready', at: READY } : null);
}

/* ---------- on the screen ---------- */
export function createCue({ get, act, esc }) { // get() -> { game, view, me, busy, goal }. goal: { text, done, rules } the first time somebody plays this game: how you win, before anything else
  const box = document.createElement('div'), rule = document.createElement('style'); box.id = 'cue'; box.hidden = true; box.setAttribute('role', 'status'); document.head.append(rule); document.body.append(box);
  let now = null, key = '', shown = '', done = '', quiet = 0, timer = 0, sent = 0; const calm = matchMedia('(prefers-reduced-motion: reduce)');
  const css = t => { if (rule.textContent !== t) rule.textContent = t; }, seen = q => { try { return [...document.querySelectorAll(q)].find(e => !e.closest('[hidden]') && e.getClientRects().length); } catch { return null; } };
  const shut = () => { clearTimeout(timer); box.hidden = true; box.className = ''; shown = ''; };
  const ring = c => (c.ring === false || c.go ? '' : `:is(${c.at}) { outline: 4px solid #ffd34d !important; outline-offset: 3px; animation: cuering 2.6s ease-in-out infinite alternate; }`);
  function open(c) {
    clearTimeout(timer); shown = key; box.className = c.go ? 'cuego' : 'cuetell'; const s = c.read ? document.querySelector(c.read)?.textContent || '' : c.s || '';
    box.innerHTML = `<div class="cuecard"><i aria-hidden="true">${c.i}</i><b>${esc(c.t)}</b>${s ? `<span>${esc(s)}</span>` : ''}${c.go ? `<div>${c.go.map(([l, , off], n) => `<button data-n="${n}" ${off ? 'disabled' : ''}>${esc(l)}${n ? '' : '<kbd>Space</kbd>'}</button>`).join('')}</div>` : ''}</div>`; box.hidden = false;
    if (!c.go) timer = setTimeout(leave, 1500 + s.length * 22); // long enough to read
  }
  function leave() { // to the thing to press
    const to = now && !now.go && seen(now.at), card = box.firstChild; if (!to || !card || calm.matches) return shut(); const a = card.getBoundingClientRect(), b = to.getBoundingClientRect();
    card.style.transition = 'transform .45s cubic-bezier(.5, 0, .3, 1), opacity .45s'; card.style.transform = `translate(${b.left + b.width / 2 - a.left - a.width / 2}px, ${b.top + b.height / 2 - a.top - a.height / 2}px) scale(.25)`; card.style.opacity = 0; timer = setTimeout(shut, 460);
  }
  function check() {
    const { game, view, me, busy, goal } = get(), c = goal && !busy ? { k: 'goal', i: '🏆', t: 'How you win', s: goal.text, go: [['Got it', goal.done], ['Show me the rules', goal.rules]], at: 'body' } : want(game, view, me), k = c ? `${game} ${c.k}` : ''; now = c; if (k !== key) { key = k; done = c?.late ? k : ''; sent = 0; quiet = performance.now(); shut(); }
    if (!c || busy) { if (!box.hidden) shut(); css(''); return; }
    if (c.go) { // the button itself. Away while you look at something else, and back when you are done
      const there = document.querySelector(c.at), free = there && !there.closest('[hidden]') && !(sent && performance.now() - sent < 2500); if (free && shown !== key) open(c); else if (!free && !box.hidden) shut(); css(free && c.hide ? `${c.hide} { display: none !important; }` : ''); return;
    }
    const el = seen(c.at) && (!c.need || seen(c.need)); css(el ? ring(c) : ''); if (!el) return void (box.hidden || shut()); if (!c.t) return;
    if (done !== key || performance.now() - quiet > 10000) { done = key; quiet = performance.now(); open(c); }
  }
  const press = n => { const g = now?.go?.[n]; if (!g || g[2] || box.hidden) return; sent = performance.now(); shut(); css(''); if (typeof g[1] === 'function') { sent = 0; g[1](); check(); } else act(g[1]); };
  box.addEventListener('click', e => { const b = e.target.closest('[data-n]'); if (b) press(+b.dataset.n); });
  addEventListener('keydown', e => { quiet = performance.now(); if (e.code !== 'Space' || box.hidden || !now?.go || e.repeat || e.target.closest?.('input, textarea, dialog, button')) return; e.preventDefault(); e.stopPropagation(); press(0); }, true);
  addEventListener('pointerdown', e => { quiet = performance.now(); if (!box.hidden && !now?.go && !box.contains(e.target)) shut(); }, true); // you are already doing it
  setInterval(check, 200); return { check, shut };
}
