/* How to play: one screen with the rules of the game, open to everyone in the lobby and at any moment of a game.
 * RULES[game](o) gives [title, parts], where o are the options this room plays with, so the words always fit the match at the table.
 * A part is { h: heading, p, ol, ul: lines, pic: small real cards or spaces }. Numbers come from the same files the rules use; the rest is checked in test/howto.test.js. */
import { CARDS, SETS, ACTIONS, COLORS } from './shared/deal-cards.js';
import { BOARD, HOUSE_COST, GROUP_COLOR } from './shared/mono-board.js';
import { TIME, DISHES, GRILLS } from './shared/menu.js';
import { MACHINES } from './shared/bahala.js';
import { MAXW, SLOTS, LEVELS, CHARGE, REST } from './shared/kuyog.js';
import { MINIS } from './shared/perya.js';
import { TALA, BAG, FEW, PRIZE, LENGTHS, ITEMS } from './shared/perya-board.js';
import { dealFace } from './games/faces.js';
const n1 = (n, w, more = w + 's') => `${n} ${n === 1 ? w : more}`, list = a => (a.length > 1 ? `${a.slice(0, -1).join(', ')} and ${a.at(-1)}` : a[0]), sec = ms => ms / 1000, first = f => CARDS.find(f).id;

/* ---------- small pictures ---------- */
const card = (id, note) => `<figure><span class="dcard">${dealFace(id)}</span>${note ? `<figcaption>${note}</figcaption>` : ''}</figure>`;
const actCard = k => first(c => c.act === k), propCard = color => first(c => c.kind === 'prop' && c.colors[0] === color);
const space = (i, note) => { const q = BOARD[i]; return `<figure><span class="hwsq" ${q.group ? `style="--g:${GROUP_COLOR[q.group]}"` : ''}>${q.group ? '<i></i>' : `<em>${q.icon}</em>`}<b>${q.name}</b>${q.price ? `<small>${q.price}</small>` : q.amount ? `<small>pay ${q.amount}</small>` : ''}</span>${note ? `<figcaption>${note}</figcaption>` : ''}</figure>`; };
const at = name => BOARD.find(q => q.name === name).i;

const sizes = n => COLORS.filter(c => SETS[c].rent.length === n).map(c => SETS[c].name);
export const RULES = {
  deal: o => [`Be the first with ${n1(o.sets, 'complete property set')} on the table${o.dup || o.sets === 1 ? '' : ', all of different colours'}.`, [
    { h: 'Your turn', ol: [`Draw ${n1(o.draws, 'card')}. With an empty hand you draw 5.`, `Play up to ${n1(o.plays, 'card')}. You may also play none.`, `End your turn. If you hold more than ${o.limit} cards, you throw the extra ones away.`], p: ['Everyone starts with 5 cards.'] },
    { h: 'Where a card goes', ul: ['<b>Money</b> goes into your bank. You pay others with it.', '<b>Property</b> goes on the table in front of you.', '<b>Action and rent cards</b> do what they say and are then gone. Or put one in your bank instead: it is worth the amount in its corner and stays money.'],
      pic: card(first(c => c.kind === 'money' && c.v === 5), 'Money') + card(propCard('orange'), 'Property') + card(actCard('sly'), 'Action') + card(first(c => c.kind === 'rent' && c.colors[0] === 'blue'), 'Rent') },
    { h: 'Property sets', p: ['The steps on a property show the rent for one card, two cards and so on. The last step is the complete set.'], ul: [`<b>2 cards:</b> ${list(sizes(2))}.`, `<b>3 cards:</b> ${list(sizes(3))}.`, `<b>4 cards:</b> ${list(sizes(4))}.`, o.dup ? 'Two complete sets of the same colour count as two.' : 'Two complete sets of the same colour count as one.'] },
    { h: 'Wild cards', ul: [`<b>Two colours:</b> use it as either one. On your turn you can move it to the other colour, ${o.flip ? 'which costs one of your plays' : 'for free'}.`, '<b>Any colour:</b> fits every set, but a set needs at least one other card that is not one of these. It is worth nothing, so you cannot pay with it.'],
      pic: card(first(c => c.kind === 'wild' && c.colors[0] === 'pink'), 'Pink or orange') + card(first(c => c.any && c.kind === 'wild'), 'Any colour') },
    { h: 'Rent', ul: ['<b>Two-colour rent:</b> pick one of the two colours. Everyone pays you the rent of your best set in it.', '<b>Any-colour rent:</b> pick any colour you have, and one player who pays.', '<b>Double the Rent:</b> play it together with a rent card. It uses a play as well.'],
      pic: card(first(c => c.kind === 'rent' && c.colors[0] === 'red')) + card(first(c => c.kind === 'rent' && c.any)) + card(actCard('double')) },
    { h: 'Action cards', ul: ['passgo', 'birthday', 'debt', 'sly', 'forced', 'breaker'].map(k => `<b>${ACTIONS[k][0]}:</b> ${ACTIONS[k][2]}${k === 'breaker' ? ' Its house and hotel come along.' : ''}`), pic: ['passgo', 'birthday', 'debt', 'sly', 'forced', 'breaker'].map(k => card(actCard(k))).join('') },
    { h: 'Just Say No', p: ['It stops any action or rent that somebody plays on you. You can use it when it is not your turn, and it costs no play. The other player can answer with a Just Say No of their own.'], pic: card(actCard('no')) },
    { h: 'Houses and hotels', ul: ['<b>House:</b> 3M more rent on a complete set.', `<b>Hotel:</b> another 4M${o.first ? ', and the set needs a house first' : ', with or without a house'}.`, 'Not on stations or utilities.', 'If the set breaks up, they go into your bank as money.'], pic: card(actCard('house')) + card(actCard('hotel')) },
    { h: 'Paying', ul: ['You choose what you pay with: cards from your bank, your property, or both.', 'You get <b>no change</b>. Pay a debt of 2M with a 5M card and all 5M is gone.', 'Property you pay with moves to the other player\'s table.', 'If you have too little, you give everything on your table. With nothing on the table you pay nothing.', 'The cards in your hand are always safe.'] },
    { h: 'What is safe', ul: ['A complete set is safe from Sly Deal and Forced Deal.', 'Only a Deal Breaker can take a complete set, unless you pay with it yourself.', 'Cards in an incomplete set are never safe.'] },
    { h: 'Good to know', ul: ['When the deck is empty, the thrown away cards are shuffled into a new one.', 'You win at once, also in the middle of your turn.'] }]],

  monopoly: o => [o.rounds ? `Be the richest after ${o.rounds} rounds, or the last one who is not bankrupt.` : 'Be the last one who is not bankrupt.', [
    { h: 'Your turn', ol: ['Roll the dice. You walk that many spaces.', 'Do what the space says: buy it, pay rent or draw a card.', `Build${o.trade ? ' or trade' : ''} if you like, and end your turn.`],
      p: [`Everyone starts with ${o.cash}. ${o.salary ? `Passing Go pays ${o.salary}${o.land ? `, and stopping exactly on it pays ${o.salary * 2}` : ''}.` : 'Passing Go pays nothing in this room.'}`, 'Doubles give you another roll. Three doubles in a row put you in jail.'] },
    { h: 'Buying', ul: ['Land on a property that nobody owns and you may buy it for the price on the space.', o.auction ? 'If you don\'t buy it, it is auctioned. Everyone can bid, you too, and the highest bid gets it. If nobody bids, it stays for sale.' : 'If you don\'t buy it, it stays for sale for the next one who lands there.'],
      pic: space(at('Istanbul'), 'City') + space(at('Night Train'), 'Station') + space(at('Water Works'), 'Utility') },
    { h: 'Rent', p: ['Land on somebody else\'s property and you pay them rent.'], ul: (q => [`<b>Cities:</b> ${q.name} costs ${q.rent[0]}, or ${q.rent[0] * 2} when the owner has every ${q.group} city.`, `<b>With houses:</b> ${q.rent.slice(1, 5).join(', ')} for one to four houses, ${q.rent[5]} with a hotel.`])(BOARD[at('Istanbul')]).concat(['<b>Stations:</b> 25, 50, 100 or 200 when the owner has one, two, three or four.', '<b>Utilities:</b> 4 times your dice, or 10 times when the owner has both.', o.jailrent ? 'You still get rent while you are in jail.' : 'You get no rent while you are in jail.']) },
    { h: 'Houses and hotels', ul: ['You can build when you own a whole colour and nothing in it is mortgaged.', 'Build on your own turn, before or after you roll.', `A house costs ${Math.min(...Object.values(HOUSE_COST))} to ${Math.max(...Object.values(HOUSE_COST))}, depending on the side of the board. The fifth one turns into a hotel.`, 'Build evenly: no second house before every city of that colour has one.', 'You can sell buildings back for half of what they cost.', 'The bank has 32 houses and 12 hotels. When they are gone, nobody can build.'], pic: space(at('Cairo'), '') + space(at('Marrakesh'), 'A whole colour') + space(at('Istanbul'), '') },
    ...(o.trade ? [{ h: 'Trading', ul: ['Trade property, cash and jail cards with anyone, also when it is not your turn. Only during an auction you have to wait.', 'Pick a player, choose what you give and what you get, and send the offer.', 'Cities cannot be traded while there are buildings on their colour. Sell those first.'] }] : []),
    { h: 'Mortgage', ul: ['Short of money? Mortgage a property: you get half its price now.', 'A mortgaged property earns no rent.', 'Paying it off costs half the price plus a tenth of that.', 'Sell the buildings on that colour first.'] },
    { h: 'Jail', p: ['You go to jail when you land on Go to Jail, draw the wrong card or roll three doubles in a row. If you only land on Jail, you are just visiting.'], ul: ['Pay 50 or use a jail card before you roll, and you are free.', 'Or roll doubles: you walk, but you don\'t roll again.', 'After a third try without doubles you pay 50 and walk.'], pic: space(at('Go to Jail')) + space(at('Jail')) },
    { h: 'Other spaces', ul: ['<b>Chance and Chest:</b> draw a card and do what it says.', '<b>Income Tax</b> costs 200, <b>Luxury Tax</b> 100.', o.pot ? '<b>Free Parking:</b> taxes and fines pile up here, and whoever lands on it takes them.' : '<b>Free Parking:</b> nothing happens. Enjoy the rest.'], pic: space(at('Chance')) + space(at('Chest')) + space(at('Income Tax')) + space(at('Free Parking')) },
    { h: 'Out of money', ul: [`If you can't pay, ${o.trade ? 'sell buildings, mortgage property or make a trade' : 'sell buildings or mortgage property'} first.`, 'If that is not enough, you are bankrupt. The player you owe gets everything you have.', 'If you owed the bank, your property is for sale again.'] },
    ...(o.rounds ? [{ h: 'Who is richest', p: ['Your cash, the price of your property and what your buildings cost, all added up. Mortgaged property counts for half.'] }] : [])]],

  uno: o => { const m = o.mercy; return [m ? 'Get rid of all your cards, or be the last one still in.' : 'Be the first to get rid of all your cards.', [
    { h: 'Your turn', ul: [`Everyone starts with ${o.hand} cards.`, 'Play a card with the same colour, number or sign as the top one. Black cards go on everything.', o.until || m ? 'Nothing fits? Draw until you have a card that does.' : 'Nothing fits? Draw one card. If that one fits, you may play it at once.', ...(o.force ? ['If the card you drew fits, you have to play it.'] : [])] },
    { h: 'Special cards', ul: ['<b>Skip:</b> the next player misses a turn.', '<b>Reverse:</b> the turns go the other way. With two players it works like a skip.', m ? '<b>Draw cards:</b> the next player draws that many, up to 10 at a time.' : '<b>+2 and +4:</b> the next player draws and misses a turn.', '<b>Black cards:</b> you pick the colour.', ...(m ? [] : [o.any4 ? 'You can play a wild +4 at any time.' : 'You can only play a wild +4 when you have nothing in the current colour.'])] },
    ...(o.stack || m ? [{ h: 'Stacking', p: [m ? 'Answer a draw card with one that is just as high or higher. Whoever can\'t draws them all.' : 'Answer a +2 with a +2, or either one with a +4. Whoever can\'t draws them all.'] }] : []),
    { h: 'Call Isa', p: [`Call Isa when you have one or two cards left. If somebody catches you with one card and no call, you draw ${o.penalty}.`] },
    ...(o.seven || m ? [{ h: 'Seven and zero', p: ['A 7 swaps your hand with a player you pick. A 0 passes all hands along.'] }] : []), ...(o.jump ? [{ h: 'Jump in', p: ['With an exact copy of the top card you can play out of turn.'] }] : []),
    ...(m ? [{ h: 'No Mercy', ul: ['With 25 cards in your hand you are out.', '<b>Discard all:</b> throws away every card you have in that colour.', '<b>Skip everyone:</b> you go again.', '<b>Colour roulette:</b> the next player picks a colour and draws until it comes up.'] }] : [])]]; },

  bluff: o => ['Be the last one who has not drunk a ghost pepper.', [
    { h: 'A round', ul: [`Everyone gets ${o.hand} cards. The table says what the round is about: moons, stars or crowns.`, `On your turn, put ${o.most === 1 ? 'one card' : `one to ${o.most} cards`} face down. You always claim that they match.`, ...(o.wilds ? ['Wild cards always count as true.'] : ['There are no wild cards in this room, so there is more lying.'])] },
    { h: 'Liar!', ul: ['Instead of playing you can call the player before you a liar.', 'One wrong card is enough. If they lied, they drink. If it was all true, you drink.', 'You can only call the last play.', 'When only one player has cards left, that player has to call.'] },
    { h: 'The cups', ul: [`Everyone has ${n1(o.cups, 'cup')}, and ${o.peppers === 1 ? 'one of them is' : `${o.peppers} of them are`} ghost pepper. Nobody knows which.`, 'Juice? You stay in and start the next round. Ghost pepper? You are out.', 'Your drunk cups stay empty, so every next one is more dangerous.'] }]],

  boga: o => [`Have the most points after ${n1(o.rounds, 'round')}.`, [
    { h: 'The cannon', ul: ['It is loaded with booms and duds. Everyone sees how many of each, nobody knows the order.', 'On your turn, point it at yourself or at somebody else.', 'A boom blows out one of the target\'s lanterns.', 'A <b>dud at yourself</b> means you go again. After any other shot it is the next one\'s turn.'] },
    { h: 'Lanterns', ul: [`Everyone has ${n1(o.lives, 'lantern')} in each round. No lanterns left means you are out.`, ...(o.sudden ? ['In the last round nothing can save your last lantern.'] : []), ...(o.rounds > 1 ? ['If you are out, you can pick who will win the round, except in the last one. Right? You start the next round with an extra item.'] : [])] },
    ...(o.items ? [{ h: 'Items', p: [`Each time the cannon is loaded you get ${n1(o.items, 'item')}. You can hold 6. Use as many as you like before you shoot. Tap an item to read what it does.`] }] : []),
    { h: 'Points', ul: ['3 for the last one standing.', '1 for whoever went out last before that, with three players or more.', '1 each time you knock somebody else out.'] }]],

  chismis: o => ['Find the true answer and make the others fall for your lie.', [
    { h: 'A question', ol: [o.pack === 'us' ? 'Everyone first answers something about themselves. Those answers become the questions.' : 'You see a strange story that is true, with one word missing.', 'Everyone makes up a fake answer that sounds real.', 'All answers are mixed with the true one. Pick the one you believe.'] },
    { h: 'Points', ul: ['<b>1000</b> when you find the truth.', '<b>500</b> for every player who falls for your lie.', ...(o.pack === 'us' ? ['<b>500</b> for everyone who finds your answer when the question is about you.'] : []), ...(o.trap ? ['<b>500 off</b> when you fall for a lie that the game made up.'] : []), 'From halfway on everything counts double, and the last question three times.'] },
    { h: 'Help', ul: [...(o.hints ? ['<b>Lie for me</b> gives you a ready-made lie. It earns half the points.'] : []), ...(o.whisper ? ['<b>Whisper</b> works once in the whole game: it leaves only the truth and one lie.'] : []), 'You can like the lie that made you laugh. Likes can decide a tie.'] },
    ...(o.final && o.pack !== 'us' ? [{ h: 'The finale', p: ['At the end there are two stories, and your one lie has to work for both.'] }] : [])]],

  karinderya: o => ['Feed as many customers as you can before the stall closes.', [
    { h: 'Pots', ol: ['Put the ingredients of one dish into a pot. The recipe book shows what goes in.', `After ${sec(TIME.stir)} seconds, and before it is ready, you can stir. That adds one serving.`, `It is ready after ${sec(TIME.pot)} seconds. Take it out: you get ${o.servings} servings, or ${o.servings + 1} if you stirred.`, ...(o.calm ? [] : [`Wait longer than ${sec(TIME.potBurn)} seconds and it burns.`])] },
    { h: 'Grill', p: [`${list(GRILLS.map(d => DISHES[d].name))} go straight on the grill: ${sec(TIME.side)} seconds, flip, ${sec(TIME.side)} seconds more, done.${o.calm ? '' : ` It burns if you leave it ${sec(TIME.grillBurn)} seconds too long.`}`] },
    { h: 'Serving', ul: ['Take a plate and put on it exactly what the ticket says. Rice and drinks never run out.', o.calm ? 'A wrong plate stays in your hands, so you can fix it.' : 'A wrong plate stays in your hands, but it costs the customer some patience.', 'Finished plates can wait on the shelf.', 'Then take the money and give the right change. If you give too much, it is gone.'] },
    { h: 'Tips and stars', ul: [...(o.calm ? ['On a calm day nobody walks off and nothing burns.'] : ['The faster you serve, the bigger the tip: 20%, 10% or nothing.', 'Customers who wait too long walk off. They also want to pay on time.']), 'Three stars when at least 9 out of 10 customers were served.'] }]],

  bahala: o => [`Have the most points after ${o.rounds} machines.`, [
    { h: 'Points', ul: ['<b>2</b> if you survive a machine.', '<b>2 more</b> if you did best.', '<b>1</b> for the last one to go when nobody survives.', ...(o.bets ? ['<b>1</b> if you are out and guess right who does best.'] : []), ...(o.finale ? ['The last machine counts double.'] : []), ...(o.spare ? ['The first mistake on every machine is free.'] : [])] },
    { h: 'The machines', ul: Object.values(MACHINES).filter(m => o.machines === 'all' || m.kind.includes(o.machines)).map(m => `<b>${m.name}:</b> ${m.how}`) }]],

  kuyog: o => ['Survive until the boss comes, and beat it.', [
    { h: 'You only steer', ul: ['Walk with your thumb or with the arrow keys. All your weapons fire by themselves.', 'Pick up what the monsters drop. Enough of it and everyone picks a new card.', 'The round button, or the space bar, is your animal\'s own move.'] },
    { h: 'Growing stronger', ul: [`You can carry ${SLOTS} weapons and ${SLOTS} upgrades. A weapon goes up to level ${MAXW}.`, `A weapon at level ${MAXW} together with the upgrade it pairs with turns into its big version. The card tells you which one that is.`, 'Two or four things of the same kind give you a bonus.'] },
    { h: 'The place', ul: [`Every arena has something to use, like the church bell. Stand next to it for ${CHARGE} seconds. After that it rests for ${REST}.`, 'In the dark, ghosts in the light of your flashlight are slower and get hurt more.', 'Leave the Puting Ginang alone: she only wakes up when you come close or hurt her.'] },
    { h: 'Together', ul: ['If a friend falls, stand next to them to help them up.', 'Coins are yours to keep, also when you lose. Spend them in the lobby on upgrades that stay.', `Win on ${LEVELS.madali.name} to open ${LEVELS.mahirap.name} for that arena.`] }]],

  perya: o => (o.mode === 'minis' ? ['Do best in the minigames.', [{ h: 'Minigames only', ul: [`${Object.keys(MINIS).length} quick games. The first screen of each one tells you how it works.`, 'You steer with your thumb or the arrow keys, and there is one button.', 'In games with points, the last seconds count double.'] }]] : [
    o.len === 't3' ? 'Be the first with 3 tala stars.' : `Have the most tala stars after ${LENGTHS[o.len][1]} rounds. If it is a tie, coins decide.`, [
      { h: 'A round', ol: ['Everybody rolls once and walks that far. The die goes from 1 to 10.', 'Then you all play a minigame. The better you do, the more coins you get.', `The winner gets ${PRIZE[0]} coins, second place ${PRIZE[1]}.`] },
      { h: 'Tala', ul: [`Walk past the tala with ${TALA} coins and you can buy it. You don't have to stop there exactly.`, 'After that it moves to another place.', ...(['palengke', 'any'].includes(o.map) ? ['At the palengke the price changes every round.'] : [])] },
      { h: 'Items', ul: [`Your bag holds ${BAG}. Use one a turn, before you roll.`, `${ITEMS.anting.name} and ${ITEMS.tawad.name} work by themselves.`, 'You can buy items as you walk past a sari-sari store.'] },
      { h: 'The end', ul: [`In the last ${FEW} rounds coins count double, and whoever is last gets a present.`, ...(o.len === 't3' ? [] : ['At the end two awards give one more tala each.'])] },
      { h: 'What is that?', p: ['Point at anything on the board, or tap it, to read what it does.'] }]]),
};

export function howTo(id, name, o) {
  const [goal, parts] = RULES[id](o), l = (tag, a) => (a?.length ? `<${tag}>${a.map(x => `<li>${x}</li>`).join('')}</${tag}>` : '');
  return `<div class="howto"><header><h2><small>How to play</small>${name}</h2><button data-close aria-label="Close">✕</button></header>
    <nav aria-label="Parts">${parts.map((x, i) => `<button data-part="${i}">${x.h}</button>`).join('')}</nav>
    <div class="hwtext" tabindex="0"><p class="goal"><b>Goal</b> ${goal}</p>${parts.map((x, i) => `<section><h3>${x.h}</h3>${x.pic ? `<div class="hwpic">${x.pic}</div>` : ''}${l('ol', x.ol)}${(x.p || []).map(t => `<p>${t}</p>`).join('')}${l('ul', x.ul)}</section>`).join('')}
    <p class="hwend">These are the rules with the options of this room.</p></div></div>`;
}
// Takes you to a part, and marks the one you are reading.
export function wire(el) {
  const text = el.querySelector('.hwtext'), tabs = [...el.querySelectorAll('[data-part]')], parts = [...el.querySelectorAll('.hwtext section')]; if (!text) return;
  let chosen = -1; // the tab you clicked stays on until you scroll yourself: a part near the end cannot always come to the top
  const mark = () => { const top = text.getBoundingClientRect().top + 60, i = chosen >= 0 ? chosen : text.scrollTop < 4 ? 0 : text.scrollTop + text.clientHeight > text.scrollHeight - 4 ? parts.length - 1 : Math.max(0, parts.findLastIndex(s => s.getBoundingClientRect().top <= top)); tabs.forEach((t, k) => { if ((k === i) !== (t.getAttribute('aria-current') === 'true')) { t.setAttribute('aria-current', k === i); if (k === i && t.parentElement.scrollWidth > t.parentElement.clientWidth) t.parentElement.scrollLeft = t.offsetLeft - 40; } }); };
  tabs.forEach((t, i) => { t.onclick = () => { chosen = i; text.scrollTop = parts[i].offsetTop - 8; mark(); parts.forEach(p => p.classList.remove('lit')); void parts[i].offsetWidth; parts[i].classList.add('lit'); }; });
  for (const e of ['wheel', 'touchmove', 'keydown', 'pointerdown']) text.addEventListener(e, () => { chosen = -1; }, { passive: true }); text.onscroll = mark; mark();
}
