/* Small notes that come up now and then while you play: things about this version that are easy to miss.
 * HINTS[game] is a list of [id, text, when, fits]. text is a line or (o, v, me) => a line; when(v, me, o) is the moment it is useful, without it any quiet moment will do;
 * fits(o, n) says whether it is true with these options and this many players. A hint only knows what is already on your own screen, and says nothing about anybody's hidden cards.
 * Numbers come from the shared files or the options, and test/hints.test.js checks the rest against the rules. Keep a line under 75 letters: it has to fit in the bar at the top. */
import { CARDS, full } from './shared/deal-cards.js';
import { BOARD, groupOf } from './shared/mono-board.js';
import { TIME, potPhase, grillPhase } from './shared/menu.js';
import { NEED, PLATES, RUNS, BOLTS, LEVELS } from './shared/bahala.js';
import { ARENAS, MOVES, MAXW, SLOTS, REST, BEAM } from './shared/kuyog.js';
import { BAG, FEW } from './shared/perya-board.js';
const sec = ms => ms / 1000, asked = (v, me) => !!v.ask?.includes(me), all = f => (v, me, o) => !!f(v, me, o);

export const HINTS = {
  deal: [
    ['change', 'You get no change, so pay as close to the amount as you can.', all((v, me) => v.pend?.amount && asked(v, me))],
    ['no', 'Just Say No also works in someone else\'s turn and costs no play.', all((v, me) => v.hand.some(id => CARDS[id].act === 'no'))],
    ['wild', 'You can move a wild to its other colour for free on your turn.', all((v, me) => v.turn === me && !v.pend && v.p[me]?.sets.some(s => s.cards.some(id => CARDS[id].kind === 'wild'))), o => !o.flip],
    ['limit', o => `End your turn with more than ${o.limit} cards and the extra ones go.`, all((v, me, o) => v.turn === me && v.hand.length > o.limit)],
    ['double', 'Double the Rent uses a play too, so keep two plays for it.', all((v, me) => v.hand.some(id => CARDS[id].act === 'double')), o => o.plays > 1],
    ['any', 'The any-colour wild is worth nothing, so you can\'t pay with it.', all((v, me) => v.p[me]?.sets.some(s => s.cards.some(id => CARDS[id].any)))],
    ['thin', 'With an empty bank you pay with property. Put some money away.', all((v, me) => v.p[me] && !v.p[me].bank.length && v.p[me].sets.length)],
    ['safe', 'Only a Deal Breaker can take a complete set from you.', all((v, me) => v.p[me]?.sets.some(full))],
    ['bank', 'Any action or rent card can go into your bank as money.'],
    ['empty', 'Start your turn without cards and you draw 5.'],
    ['hand', 'Nobody can take the cards in your hand.'],
  ],
  monopoly: [
    ['jail', 'Three tries at doubles in jail. After that you pay 50 anyway.', all((v, me) => v.p[me]?.jail && v.turn === me)],
    ['third', 'Careful: a third double in a row puts you in jail.', all((v, me) => v.turn === me && v.doubles === 2)],
    ['build', 'You own a whole colour, so you can build on it in your own turn.', all((v, me) => BOARD.some(q => q.kind === 'street' && !v.own[q.i]?.h && groupOf(q.i).every(x => v.own[x.i]?.by === me && !v.own[x.i].mort)))],
    ['even', 'Build evenly: every city of a colour gets one before a second.', all((v, me) => Object.values(v.own).some(x => x.by === me && x.h))],
    ['bid', 'Everyone can bid in an auction, also whoever didn\'t want to buy.', all((v, me) => v.auction?.in.includes(me)), o => o.auction],
    ['short', 'Short of money? A mortgage pays you half the price at once.', all((v, me) => v.p[me] && !v.p[me].out && v.p[me].cash < 120 && Object.values(v.own).some(x => x.by === me && !x.mort && !x.h))],
    ['rail', 'Every extra station doubles the rent of your stations.', all((v, me) => BOARD.some(q => q.kind === 'rail' && v.own[q.i]?.by === me))],
    ['trade', 'You can offer a trade when it is not your turn too.', null, o => o.trade],
    ['bare', 'Owning a whole colour doubles its rent, even without houses.'],
    ['bank', 'The bank has only 32 houses. When they are gone, nobody can build.'],
    ['inside', 'You still get rent while you are in jail.', all((v, me) => v.p[me]?.jail), o => o.jailrent],
  ],
  uno: [
    ['call', 'Call Isa while you have two cards, before you play one of them.', all((v, me) => v.hand?.length === 3 || v.hand?.length === 2)],
    ['stack', 'Put a +2 on a +2, or a +4 on either, and the next one draws it all.', all((v, me) => v.pending && asked(v, me)), o => o.stack && !o.mercy],
    ['high', 'Answer a draw card with one just as high or higher.', all((v, me) => v.pending && asked(v, me)), o => o.mercy],
    ['four', 'A wild +4 only goes when you have nothing in the current colour.', all((v, me) => v.hand?.some(c => c.v === '+4')), o => !o.any4 && !o.mercy],
    ['seven', 'A 7 swaps hands with a player you pick. Look who has the fewest.', all((v, me) => v.hand?.some(c => c.v === '7')), o => o.seven || o.mercy],
    ['full', 'With 25 cards in your hand you are out.', all((v, me) => v.hand?.length > 14), o => o.mercy],
    ['catch', o => `Forgot to call Isa? Whoever is caught draws ${o.penalty}.`],
    ['two', 'With two players, Reverse works like a Skip.', null, (o, n) => n === 2],
    ['jump', 'An exact copy of the top card can be played out of turn.', null, o => o.jump],
    ['zero', 'A 0 passes every hand along to the next player.', null, o => o.seven || o.mercy],
  ],
  bluff: [
    ['cups', (o, v, me) => `You have ${o.cups - v.cups[me].length} cups left, and one of them is ghost pepper.`, all((v, me, o) => v.cups[me]?.length && !v.out.includes(me) && o.cups - v.cups[me].length > 1), o => o.peppers === 1],
    ['wild', 'Wild cards always count as true.', all((v, me) => v.hand?.some(c => c.v === 'wild')), o => o.wilds],
    ['deck', o => `One deck has 6 moons, 6 stars, 6 crowns${o.wilds ? ` and ${o.wilds} wild${o.wilds > 1 ? 's' : ''}` : ''}.`, null, (o, n) => n * o.hand <= 18 + o.wilds && n < 5],
    ['one', 'One wrong card in a play is enough to be caught.'],
    ['last', 'You can only call the last play, so now or never.'],
    ['done', 'Without cards you sit out the rest of the round.'],
  ],
  boga: [
    ['sudden', 'Last round: nothing can save your last lantern now.', all((v, me) => v.final && !v.out.includes(me)), o => o.sudden],
    ['again', 'A dud at yourself means you go again.', all((v, me) => v.turn === me)],
    ['bag', 'You can hold 6 items. Use some before the next load.', all((v, me) => v.items[me]?.length > 4)],
    ['powder', 'Sure it is a boom? Extra powder blows out two lanterns.', all((v, me) => v.items[me]?.some(x => x.k === 'powder'))],
    ['lock', 'Nobody can be locked twice in a row.', all((v, me) => v.items[me]?.some(x => x.k === 'lock'))],
    ['count', 'Count the booms and duds that are left before you aim.', null, o => o.track],
    ['points', 'Winning a round is 3 points, knocking somebody out is 1.'],
    ['bet', 'Out? Pick who wins the round. If you are right, you get an item.', all((v, me) => v.out.includes(me) && !v.final), o => o.rounds > 1],
  ],
  chismis: [
    ['two', 'One lie for two stories: keep it loose, so it fits them both.', all((v, me) => v.final && v.phase === 'write'), o => o.final],
    ['help', 'Lie for me gives you a lie, but it earns half the points.', all((v, me) => v.phase === 'write' && asked(v, me)), o => o.hints],
    ['whisper', 'Whisper leaves the truth and one lie. It works once in a game.', all((v, me) => v.whisper && asked(v, me)), o => o.whisper],
    ['trap', 'Some lies come from the game itself. Fall for one and you lose points.', all((v, me) => v.phase === 'vote' && asked(v, me)), o => o.trap],
    ['more', 'From halfway on everything counts double, the last one three times.'],
    ['odd', 'The truth is strange too, so your lie may sound just as odd.'],
    ['like', 'Like the lie that made you laugh. Likes can decide a tie.', all(v => v.phase === 'reveal')],
  ],
  karinderya: [
    ['stir', 'Stir a pot while it cooks and you get one serving more.', all(v => v.pots.some(p => p.dish && ['cooking', 'stir'].includes(potPhase(p, v.now, v.calm)) && !p.stirred))],
    ['burn', `A finished pot burns after ${sec(TIME.potBurn)} seconds. Take it out in time.`, all(v => v.pots.some(p => potPhase(p, v.now, v.calm) === 'ready')), o => !o.calm],
    ['flip', `Flip what is on the grill once. Each side takes ${sec(TIME.side)} seconds.`, all(v => v.grill.some(g => g && grillPhase(g, v.now, v.calm) !== 'burnt'))],
    ['swap', 'Took the wrong thing? Just take another, it swaps by itself.', all((v, me) => v.hands[me]?.raw)],
    ['shelf', 'Put a plate on the shelf to get your hands free.', all((v, me) => v.hands[me]?.plate?.length)],
    ['exact', 'Paid the exact amount? One tap on the customer and it is done.', all(v => v.customers.some(c => c?.stage === 'pay' && c.paid === c.bill))],
    ['change', 'Too much change is gone for good, so count before you give it.', all(v => v.customers.some(c => c?.stage === 'pay'))],
    ['tip', 'Serve fast: the tip is 20% at first, then 10%, then nothing.', null, o => !o.calm],
    ['wrong', 'A wrong plate costs the customer some patience. Check the ticket.', null, o => !o.calm],
    ['ahead', `A pot takes ${sec(TIME.pot)} seconds. Start the next one before the tray is empty.`],
    ['free', 'Rice and drinks never run out.'],
    ['stars', 'Feed 9 out of 10 customers and you get three stars.', null, o => !o.calm],
    ['split', 'Split up: one at the pots, one with the plates, one at the till.', null, (o, n) => n > 2],
    ['keys', 'The keys 1 to 4 take you straight to a station.', null, null, 'mouse'],
    ['swipe', 'Swipe left or right to walk to the next station.', null, null, 'touch'],
  ],
  bahala: [
    ...[['bantay', `You steal ${BOLTS} bolts for every second that you hold.`], ['bantay', 'When he stirs he often wakes up, but not always.'], ['boiler', 'The more people hang on, the faster the pressure climbs.'], ['boiler', `You hang on ${RUNS} times, and it is all added up.`],
      ['saw', 'From the second try on, a cloth hides the end of the track.'], ['saw', `You brake ${RUNS} times. Closest in total does best.`], ['plates', `You need ${NEED} plates to survive. The rest of the ${PLATES} are for the win.`], ['pistons', `It starts with 3 in a row and grows to ${LEVELS + 2}.`],
      ['crowd', 'If two platforms are the heaviest, both of them fall.'], ['crowd', 'If everybody would fall, the platforms hold.'], ['split', 'If you are the only one who grabs, you take it all.'], ['split', 'Every time there is more per person in the pot.'],
      ['pasa', 'You can\'t pass it straight back, unless there is nobody else.']].map(([m, t], i, a) => [m + (a.findIndex(x => x[0] === m) === i ? '' : '2'), t, all(v => v.phase === 'intro' && v.machine === m)]),
    ['last', 'This is the last machine, and it counts double.', all(v => v.phase === 'intro' && v.worth === 2), o => o.finale],
    ['points', 'Surviving is 2 points, doing best is 2 more.', all(v => v.phase === 'result')],
    ['bet', 'Out? Guess who does best and you still get a point.', all(v => v.phase === 'result'), o => o.bets],
  ],
  kuyog: [
    ['pair', `A weapon at level ${MAXW} plus its partner upgrade turns into its big version.`, all(v => !v.pick?.first)],
    ['move', (o, v, me) => (m => `${m.name}: ${m.text.toLowerCase()}. Ready again after ${m.rest} seconds.`)(MOVES[v.p[me].move]), all((v, me) => v.p[me])],
    ['place', (o, v) => `${ARENAS[v.arena].use.name}: stand next to it. It works again after ${REST} seconds.`],
    ['kinds', 'Two things of the same kind give a bonus, four a better one.', all(v => !v.pick?.first)],
    ['more', 'At levels 3 and 5 a weapon gets something extra.'],
    ['slots', `You can carry ${SLOTS} weapons and ${SLOTS} upgrades, so choose a direction.`],
    ['light', 'In the dark, ghosts in your light are slower and get hurt more.', all(v => v.dark && ARENAS[v.arena].foes.some(([k]) => k === 'ligaw'))],
    ['ginang', `The Puting Ginang sleeps until you come within ${BEAM.wake} metres.`],
    ['help', 'Stand next to a fallen friend to help them up.', null, (o, n) => n > 1],
    ['swap', 'Nothing good? New cards swaps all three.', all(v => v.pick?.rolls > 0)],
    ['chest', 'The extra big monsters leave a chest behind.'],
    ['coins', 'Coins stay yours, also when you lose. Spend them in the lobby.'],
  ],
  perya: [
    ['item', 'Use an item before you roll. You get one a turn.', all((v, me) => v.b?.who === me && v.b.stage === 'turn' && v.b.bag[me]?.length), o => o.mode === 'board'],
    ['full', `Your bag is full with ${BAG} items. Use one to make room for the next.`, all((v, me) => v.b?.bag[me]?.length >= BAG), o => o.mode === 'board'],
    ['late', `In these last ${FEW} rounds coins count double.`, all(v => v.b?.late), o => o.mode === 'board'],
    ['pass', 'You can buy the tala as you walk past. No need to stop on it.', null, o => o.mode === 'board'],
    ['store', 'The store sells to you as you walk by, so keep a few coins.', null, o => o.mode === 'board'],
    ['trap', 'A coin trap catches whoever walks past, not only who stops there.', null, o => o.mode === 'board' && !o.kind],
    ['charm', 'An Anting-anting stops the next bad thing by itself.', null, o => o.mode === 'board'],
    ['tide', 'Every third round the tide closes the sandbars.', all(v => v.b?.map === 'beach'), o => o.mode === 'board'],
    ['price', 'The price of the tala changes every round here.', all(v => v.b?.map === 'palengke'), o => o.mode === 'board'],
    ['award', 'At the end two awards give one more tala each.', all(v => v.b && v.b.len !== 't3'), o => o.mode === 'board' && o.len !== 't3'],
    ['point', 'Point at anything on the board, or tap it, to see what it does.', null, o => o.mode === 'board'],
    ['rush', 'In games with points, the last seconds count double.'],
    ['toss', 'Out early? In some games you can throw tomatoes at the others.'],
  ],
};

// When nobody minds a note: not while you have to think or react. Everything with a `when` also waits for this, except in the games where that is your turn anyway.
const BOARDS = ['deal', 'monopoly', 'uno', 'bluff', 'boga', 'chismis'], quiet = {
  bahala: v => ['intro', 'result'].includes(v.phase), kuyog: v => !!v.pick, karinderya: () => true,
  perya: (v, me) => (v.phase === 'board' ? v.b?.who !== me : v.phase === 'show' || v.phase === 'score'), chismis: (v, me) => !asked(v, me), boga: (v, me) => v.turn !== me,
};
export const calmNow = (game, v, me) => (quiet[game] ? quiet[game](v, me) : !asked(v, me));
const textOf = (h, o, v, me) => (typeof h[1] === 'function' ? h[1](o, v, me) : h[1]);
/* The next hint, or null. seen: how often each one was shown in this browser, now: the ones of this match, late: a while has passed since the last one. */
export function next(game, v, me, o, { n = v.order?.length || 1, seen = {}, now = new Set(), touch = false, late = true } = {}) {
  const fine = calmNow(game, v, me), turn = BOARDS.includes(game) || (game === 'perya' && v.phase === 'board'), ok = h => !now.has(h[0]) && (seen[`${game}.${h[0]}`] || 0) < TWICE && (!h[3] || h[3](o, n)) && (!h[4] || h[4] === (touch ? 'touch' : 'mouse')), few = h => seen[`${game}.${h[0]}`] || 0;
  const list = HINTS[game].filter(ok), hit = fine || turn ? list.filter(h => h[2]?.(v, me, o)) : [], rest = late && fine ? list.filter(h => !h[2]) : [], pick = [...hit, ...rest].sort((a, b) => few(a) - few(b))[0];
  return pick ? { id: pick[0], text: textOf(pick, o, v, me) } : null;
}
export const TWICE = 2, FIRST = 9e3, SOON = 28e3, GAP = 45e3; // how often one is shown; ms before the first, between two that fit the moment, and before one that fits any moment

/* ---------- on the screen: a paper note in the top bar, never over the game ---------- */
export function createHints({ store, get }) { // get() -> { game, view, me, options, code, busy }
  let note = null, hide = 0, last = 0, match = '', now = new Set(), began = 0; const read = () => { try { return JSON.parse(store.get('hints')) || {}; } catch { return {}; } }, on = () => store.get('nohints') !== '1';
  const away = () => { clearTimeout(hide); const n = note; note = null; if (n) { n.classList.remove('on'); setTimeout(() => n.remove(), 250); } };
  // Beside the Invite button on a wide screen, over the room code on a phone. Never over the clock when it is your move. Returns null where it does not fit.
  function room(mine) {
    const box = q => { const e = document.querySelector(q); if (!e || e.hidden) return null; const r = e.getBoundingClientRect(); return r.width ? r : null; }, bar = box('#bar'), inv = box('#invite'), menu = box('#menu'), clock = box('#clock'); if (!bar || !inv || !menu || bar.bottom < 30 || bar.top < -10) return null;
    const small = innerWidth < 760, left = small ? Math.max(8, inv.left) : inv.right + 12, who = box('.who span'), end = small ? menu.left - 8 : (who || box('#react')).left - 12, right = clock && (mine || !small) ? Math.min(end, clock.left - 8) : end;
    return right - left < 185 ? null : { left, width: Math.min(560, right - left), top: bar.top + scrollY + 4, height: bar.height - 8 };
  }
  function show(h, game, mine) {
    const at = room(mine); if (!at) return false; away(); note = document.createElement('div'); note.id = 'hint'; note.setAttribute('role', 'status'); note.innerHTML = `<button aria-label="Hint: ${h.text.replace(/"/g, '')} Tap to close"><i aria-hidden="true">💡</i><span>${h.text}</span></button>`;
    note.style.cssText = `left:${at.left}px;top:${at.top}px;width:${at.width}px;min-height:${at.height}px`; note.onclick = away; document.body.append(note); const el = note; requestAnimationFrame(() => el.classList.add('on')); hide = setTimeout(away, 4500 + h.text.length * 65);
    const seen = read(); seen[`${game}.${h.id}`] = (seen[`${game}.${h.id}`] || 0) + 1; store.set('hints', JSON.stringify(seen)); now.add(h.id); last = performance.now(); return true;
  }
  function look() {
    const g = get(), t = performance.now(), id = g.view ? g.game + g.code : ''; if (!g.view || g.view.winner) { away(); match = ''; return; } if (id !== match) { match = id; now = new Set(); began = t; last = 0; away(); }
    if (!on() || note || document.hidden || g.busy || t - began < FIRST || last && t - last < SOON + now.size * 5e3) return; const mine = asked(g.view, g.me), seen = read();
    if (now.size >= 3 && !seen['all.off']) { if (t - last > GAP && calmNow(g.game, g.view, g.me) && show({ id: 'off', text: 'Enough hints? Turn them off in the ☰ menu.' }, 'all', mine)) return; }
    const h = next(g.game, g.view, g.me, g.options, { seen, now, touch: matchMedia('(pointer: coarse)').matches, late: !last || t - last > GAP + now.size * 9e3 }); if (h) show(h, g.game, mine);
  }
  setInterval(look, 1000); addEventListener('resize', away);
  return { on, away, set(yes) { store.set('nohints', yes ? '' : '1'); if (!yes) away(); } };
}
