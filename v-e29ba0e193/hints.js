/* Small notes that come up now and then while you play: things about this version that are easy to miss.
 * HINTS[game] is a list of [id, text, when, fits]. text is a line or (o, v, me) => a line; when(v, me, o) is the moment it is useful, without it any quiet moment will do;
 * fits(o, n) says whether it is true with these options and this many players. A hint only knows what is already on your own screen, and says nothing about anybody's hidden cards.
 * Numbers come from the shared files or the options, and test/hints.test.js checks the rest against the rules. Keep a line under 75 letters: it has to fit in a small place. */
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
    ['back', 'Missed an item? The small button above the loads shows what just happened.', null, o => o.items > 0],
    ['bet', 'Out? Pick who wins the round. If you are right, you get an item.', all((v, me) => v.out.includes(me) && !v.final), o => o.rounds > 1],
  ],
  chismis: [
    ['pair', 'One lie for both: the two gaps ask for the same kind of thing.', all(v => v.final && v.phase === 'write' && !v.part), o => o.final],
    ['help', 'Lie for me gives you a lie, but it earns half the points.', all((v, me) => v.phase === 'write' && asked(v, me)), o => o.hints],
    ['whisper', 'Whisper leaves the truth and one lie. It works once in a game.', all((v, me) => v.whisper && asked(v, me)), o => o.whisper],
    ['trap', 'Some lies come from the game itself. Fall for one and you lose points.', all((v, me) => v.phase === 'vote' && asked(v, me)), o => o.trap],
    ['more', 'From halfway on everything counts double, the last one three times.'],
    ['odd', 'The truth is strange too, so your lie may sound just as odd.'],
    ['like', 'Like the lie that made you laugh. Likes can decide a tie.', all(v => v.phase === 'reveal')],
  ],
  karinderya: [
    ['stir', 'Stir a pot while it cooks and you get one serving more.', all(v => v.pots.some(p => p.dish && ['cooking', 'stir'].includes(potPhase(p, v.now, v.calm)) && !p.stirred))],
    ['burn', 'A finished pot burns when you leave it on too long. Take it out in time.', all(v => v.pots.some(p => potPhase(p, v.now, v.calm) === 'ready')), o => !o.calm],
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
    ['manika', 'A Manika only moves while nobody looks at her. Turn around and she stops.', all(v => ARENAS[v.arena].foes.some(([k]) => k === 'manika'))],
    ['light', 'In the dark, ghosts in your light are slower and get hurt more.', all(v => v.dark && ARENAS[v.arena].foes.some(([k]) => k === 'ligaw' || k === 'madre'))],
    ['ginang', `The Puting Ginang sleeps until you come within ${BEAM.wake} metres.`],
    ['charge', 'A red path on the floor? Step sideways, not back.'],
    ['tick', 'A card with a tick goes with something you already have.', all(v => v.pick && !v.pick.first)],
    ['help', 'Stand next to a fallen friend to help them up.', null, (o, n) => n > 1],
    ['swap', 'Nothing good? New cards swaps all three.', all(v => v.pick?.rolls > 0)],
    ['chest', 'The extra big monsters leave a chest behind.'],
    ['coins', 'Coins stay yours, also when you lose. Spend them in the lobby.'],
  ],
  linis: [
    ['pile', 'A corner that is almost clean finishes by itself and pays extra.'],
    ['left', 'The What is left button shows you where the last leaves are.'],
    ['look', 'Look up now and then. The camera also tilts to the lights in the trees.'],
    ['nets', 'The net also reaches the water from the shore.', null],
    ['shop', 'The shop shows what helps with your goal.'],
    ['turn', 'Turn the camera with Q and E, or hold the right mouse button.', null, null, 'mouse'],
    ['tap', 'Tap the round button once and you keep going without holding it.', null, null, 'touch'],
  ],
  casa: [
    ['tip', 'Not sure what to do? The Tip button shows the usual best move.', (v, me) => v.at[me] === 'bj'],
    ['odds', 'How to play shows how much comes back at each game.', (v, me) => !!v.at[me] && v.at[me] !== 'pk'],
    ['stop', 'Set yourself a limit before you start, and stop when you reach it.'],
    ['ace', 'An ace counts as 11, or as 1 when 11 would be too much.', (v, me) => v.at[me] === 'bj'],
    ['fold', 'Folding is a good move too. Most two cards are not worth a call.', (v, me) => v.at[me] === 'pk'],
    ['ranks', 'Hand rankings shows what beats what, with your own hand marked.', (v, me) => v.at[me] === 'pk'],
    ['past', 'The ball remembers nothing. A color that came often is not due to stop.', (v, me) => v.at[me] === 'rl'],
    ['bctie', 'Tie pays the most, but the house keeps the most of it too: 14 of every 100.', (v, me) => v.at[me] === 'bc'],
    ['bcnine', 'Only the last digit counts. 7 and 8 make 15, so that is 5.', (v, me) => v.at[me] === 'bc'],
    ['pull', 'Every pull is new. The machine does not know what came before.', (v, me) => v.at[me] === 'sl'],
    ['moons', 'Moons may lie anywhere on the screen. Four in one spin bring free spins.', (v, me) => v.at[me] === 'mb'],
    ['go', 'The Tables button takes you to any table without walking.'],
    ['watch', 'Not sure about a game? Press Watch and look at a few rounds first.', (v, me) => !v.at[me]],
    ['free', 'Out of tansan? Tita gives a free top-up, with nothing to pay back.'],
  ],
  bayanihan: [
    ['wood', 'Wood closes the open side of the fence, and mends it at night.'],
    ['share', 'All money and wood is shared. One can fish while another chops.'],
    ['dark', 'Be inside the fence when the sun goes down.'],
    ['around', 'The dead take an opening first, and otherwise the weakest fence.'],
    ['help', 'Stand next to a friend who fell to help them up.'],
    ['gate', 'You can walk through the gates. The dead cannot.'],
    ['panday', 'Panday makes every slingshot hit twice as hard.'],
    ['level', 'Step off a square and back on to pay for the next level.'],
    ['side', 'Before dark an arrow shows which side most of them come from.'],
    ['tulos', 'Spikes hurt and slow whoever walks over them.'],
    ['runner', 'Stop a runner and you get back what it took.'],
    ['big', 'Big ones break a fence fast. Shoot them before they reach it.'],
  ],
  kariton: [
    ['edge', 'The jeep breaks down now and then. That is part of the trip.'],
    ['warn', 'Whoever sits next to the driver sees the holes first. Call them out.'],
    ['horn', 'Blow the horn and a tricycle moves over. A carabao only hurries a little.'],
    ['swap', 'Standing still? Then anybody can take the wheel.', null],
    ['push', 'A dead battery: let the others push, and start while it rolls.'],
    ['two', 'Two people on the same repair are done sooner.'],
    ['look', 'Drag over the road to look around. Your head only turns when you turn it.'],
  ],
  golf: [
    ['par', 'Par is how many strokes a good player needs for this hole.'],
    ['whole', 'The Whole hole button shows you the way from above.'],
    ['rail', 'Rails are your friends. A bounce often beats a straight shot.'],
    ['soft', 'Too fast and the ball rolls over the hole. Slow down at the end.'],
    ['long', 'Pull back a long way: the longer your pull, the finer your aim.'],
    ['fine', 'Hold Shift with the arrow keys to turn a little at a time.', null, null, 'mouse'],
    ['wait', 'Moving things keep the same rhythm. Watch one round before you hit.'],
    ['bump', 'Knocked off by somebody else? You go back for free.', null, o => o.hit !== 'off'],
    ['gift', 'You can hold one power at a time, so use it before the next one.', all((v, me) => v.o?.items), o => o.items],
    ['tie', 'Level at the end? One shot each, and closest to the hole wins.', null, (o, n) => n > 1],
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
  bahala: v => ['intro', 'result'].includes(v.phase), kuyog: v => !!v.pick, karinderya: () => true, linis: v => v.t > 150, kariton: v => v.t > 90 && !v.job, bayanihan: v => v.phase === 'day',
  casa: (v, me) => v.at[me] !== 'bj' || v.bj.phase !== 'play', golf: v => v.phase === 'card' || v.phase === 'done', perya: (v, me) => (v.phase === 'board' ? v.b?.who !== me : v.phase === 'show' || v.phase === 'score'), chismis: (v, me) => !asked(v, me), boga: (v, me) => v.turn !== me,
};
export const calmNow = (game, v, me) => (quiet[game] ? quiet[game](v, me) : !asked(v, me));
const textOf = (h, o, v, me) => (typeof h[1] === 'function' ? h[1](o, v, me) : h[1]);
/* The next hint, or null. seen: how often each one was shown in this browser, now: the ones of this match, late: a while has passed since the last one. */
export function next(game, v, me, o, { n = v.order?.length || 1, seen = {}, now = new Set(), touch = false, late = true } = {}) {
  const fine = calmNow(game, v, me), turn = BOARDS.includes(game) || (game === 'perya' && v.phase === 'board'), ok = h => !now.has(h[0]) && (seen[`${game}.${h[0]}`] || 0) < TWICE && (!h[3] || h[3](o, n)) && (!h[4] || h[4] === (touch ? 'touch' : 'mouse')), few = h => seen[`${game}.${h[0]}`] || 0;
  const list = HINTS[game].filter(ok), hit = fine || turn ? list.filter(h => h[2]?.(v, me, o)) : [], rest = late && fine ? list.filter(h => !h[2]) : [], pick = [...hit, ...rest].sort((a, b) => few(a) - few(b))[0];
  return pick ? { id: pick[0], text: textOf(pick, o, v, me), when: pick[2] } : null;
}
export const TWICE = 2, FIRST = 9e3, SOON = 28e3, GAP = 45e3; // how often one is shown; ms before the first, between two that fit the moment, and before one that fits any moment

/* ---------- where a note may stand: only where nothing is ---------- */
const TAP = 'button,input,select,textarea,img,svg,[data-hintoff]', own = e => { for (const c of e.childNodes) if (c.nodeType === 3 && c.data.trim()) return true; return false; };
// Everything on the page that can be read or tapped, also the name tags over the 3D: its box on the screen.
function taken(note) {
  const o = []; for (const e of document.body.querySelectorAll('*')) { if (note?.contains(e) || e.closest('#floats') || !(e.matches(TAP) || own(e))) continue; const r = e.getBoundingClientRect(); if (r.width > 1 && r.height > 1 && r.width * r.height < innerWidth * innerHeight * .6 && r.bottom > 0 && r.top < innerHeight && r.right > 0 && r.left < innerWidth && (e.checkVisibility?.({ checkOpacity: true, checkVisibilityCSS: true, opacityProperty: true, visibilityProperty: true }) ?? true)) o.push({ left: r.left, right: r.right, top: r.top, bottom: r.bottom, sway: e.closest('.tag') ? 14 : 0 }); } return o; // a name tag over the 3D sways with its player: keep away from it
}
export const free = (p, boxes, gap = 0) => p.left >= 4 && p.top >= 4 && p.left + p.width <= p.W - 4 && p.top + p.height <= p.H - 4 && !boxes.some(r => { const g = gap && gap + (r.sway || 0); return r.left < p.left + p.width + g && r.right > p.left - g && r.top < p.top + p.height + g && r.bottom > p.top - g; });
const LEAST = 240; // px: narrower than this a line gets too tall
/* On a phone the picture starts right under the bar, so a note may only look for room where the picture shows nothing you need:
 * from and to are parts of the screen's height, above: the space over that element comes first, spare: px that must be free over the note too, because the tables there grow down. A screen with a place of its own brings it: an element with data-hints. */
export const PHONE = { casa: { from: .665, to: .75 }, golf: { to: .36 }, linis: { from: .22, to: .45 }, kariton: { from: .26, to: .46 }, bayanihan: { from: .7, to: .87 }, uno: { above: '.uno > .hand', to: .2 }, bluff: { above: '.uno > .hand', to: .26 }, deal: { from: .2, to: .52, spare: 70 }, monopoly: { to: .29 }, boga: { to: .27 }, chismis: { to: .62 }, bahala: { to: .27 }, kuyog: { to: .3 }, perya: { to: .3 } };
/* The places, best first: { left, width, top, to (down to here it may move), foot (or its bottom edge) }. */
function places(game) {
  const box = q => { const e = document.querySelector(q); if (!e || e.hidden) return null; const r = e.getBoundingClientRect(); return r.width ? r : null; }, W = document.documentElement.clientWidth || innerWidth, H = innerHeight, o = [], put = (left, width, more) => { if (width >= LEAST) o.push({ left: Math.round(left), width: Math.round(Math.min(560, width)), W, H, ...more }); };
  for (const e of document.querySelectorAll('[data-hints]')) { const r = e.getBoundingClientRect(); if (r.width) put(r.left, r.width, e.dataset.hints === 'up' ? { foot: r.bottom } : { top: r.top }); }
  const bar = box('#bar'), inv = box('#invite'), end = box('.who span') || box('#react'), clock = box('#clock'), small = innerWidth < 760, at = small && (game === 'casa' && box('.casa.hall') ? { from: .15, to: .26 } : game === 'casa' && box('.casa.sl') ? (box('.casa.flat') ? { from: .515, to: .59 } : { from: .28, to: .37 }) : PHONE[game]) || {}, over = at.above && box(at.above); if (!bar || !inv || !end || bar.top < -10) return o;
  if (!small) put(inv.right + 14, Math.min(end.left, clock?.left ?? W) - inv.right - 28, { top: bar.top + 6 }); if (over) put(8, W - 16, { foot: over.top - 2 });
  const first = Math.round(bar.bottom + 4); if (at.from) put(8, W - 16, { top: Math.max(first, H * at.from) + (at.spare || 0), to: H * at.to, spare: at.spare }); else put(8, W - 16, { top: first, to: H * (at.to || 0) }); return o;
}

/* ---------- on the screen: a paper note in a place of its own. It never covers anything: if something comes up under it, it moves or goes ---------- */
export function createHints({ store, get }) { // get() -> { game, view, me, options, code, busy }
  let note = null, when = null, hide = 0, last = 0, match = '', now = new Set(), began = 0, watch = 0; const read = () => { try { return JSON.parse(store.get('hints')) || {}; } catch { return {}; } }, on = () => store.get('nohints') !== '1';
  const away = early => { clearTimeout(hide); clearInterval(watch); eye?.disconnect(); if (note && early === 'early' && performance.now() - last < 2500) { const seen = read(), k = note.dataset.k; seen[k]--; store.set('hints', JSON.stringify(seen)); now.delete(k.split('.')[1]); } const n = note; note = null; if (!n) return; if (early === 'early') return n.remove(); n.classList.remove('on'); setTimeout(() => n.remove(), 250); };
  // Puts the note in the first place that is free. Its height is measured there, because a narrow place makes more lines.
  function stand(game) {
    const boxes = taken(note), st = note.style, was = note.at;
    const fits = p => { const at = { left: p.left, top: p.top, width: p.width, height: p.height, W: p.W, H: p.H }; if (!free(!was && p.spare ? { ...at, top: at.top - p.spare, height: at.height + p.spare } : at, boxes, was ? 0 : 5) || was && Math.abs(at.top - was.top) > 70) return false; if (!was || was.left !== at.left || was.top !== at.top || was.width !== at.width) { st.left = at.left + 'px'; st.top = at.top + 'px'; } note.at = at; return true; };
    if (was) { was.height = note.offsetHeight; if (innerWidth && was.H === innerHeight && fits(was)) return true; } // it stays where it is as long as it can
    for (const p of places(game)) { st.width = p.width + 'px'; p.height = note.offsetHeight; for (let top = Math.round(p.foot ? p.foot - p.height : p.top); ; top += 6) { if (fits({ ...p, top })) return true; if (!p.to || top + 6 + p.height > p.to) break; } }
    return false;
  }
  const eye = globalThis.MutationObserver ? new MutationObserver(() => requestAnimationFrame(() => check())) : null;
  const check = () => { if (!note) return; const g = get(); if (!stand(match.slice(0, -4)) || g.game === 'casa' && g.view && when && !when(g.view, g.me) || ['bahala', 'kuyog', 'perya'].includes(g.game) && g.view && !calmNow(g.game, g.view, g.me)) away('early'); }; // something came up under it: or it gets busy: gone at once, not a moment later
  function show(h, game) {
    away(); when = h.when; note = document.createElement('div'); note.id = 'hint'; note.setAttribute('role', 'status'); note.innerHTML = `<button aria-label="Hint: ${h.text.replace(/"/g, '')} Tap to close"><i aria-hidden="true">💡</i><span>${h.text}</span></button>`;
    document.body.append(note); if (!stand(game)) { note.remove(); note = null; return false; }
    note.onclick = () => away(); const el = note; requestAnimationFrame(() => el.classList.add('on')); hide = setTimeout(() => away(), 4500 + h.text.length * 65); watch = setInterval(check, 250); eye?.observe(document.querySelector('#app'), { childList: true, subtree: true }); el.dataset.k = `${game}.${h.id}`;
    const seen = read(); seen[`${game}.${h.id}`] = (seen[`${game}.${h.id}`] || 0) + 1; store.set('hints', JSON.stringify(seen)); now.add(h.id); last = performance.now(); return true;
  }
  function look() {
    const g = get(), t = performance.now(), id = g.view ? g.game + g.code : ''; if (!g.view || g.view.winner) { away(); match = ''; return; } if (id !== match) { match = id; now = new Set(); began = t; last = 0; away(); }
    if (!on() || note || document.hidden || g.busy || t - began < FIRST || last && t - last < SOON + now.size * 5e3) return; const seen = read();
    if (now.size >= 3 && !seen['all.off']) { if (t - last > GAP && calmNow(g.game, g.view, g.me) && show({ id: 'off', text: 'Enough hints? Turn them off in the ☰ menu.' }, 'all')) return; }
    const h = next(g.game, g.view, g.me, g.options, { seen, now, touch: matchMedia('(pointer: coarse)').matches, late: !last || t - last > GAP + now.size * 9e3 }); if (h) show(h, g.game);
  }
  setInterval(look, 1000); addEventListener('resize', () => away());
  return { on, away, check, set(yes) { store.set('nohints', yes ? '' : '1'); if (!yes) away(); } };
}
