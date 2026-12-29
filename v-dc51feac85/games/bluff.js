import { $, act, btn, name, pip, player, logLine, slam, table3d } from '../app.js';
import { sfx, heat, still } from '../sound.js';
import { GLYPH, GLYPH_INK } from '../table/glyphs.js';
import { NAMES, ONE, ORDER, plural, verdict, drinks, pepper, endText } from './bluff-why.js';
const icon = v => `<svg viewBox="0 0 100 100" aria-hidden="true"><path fill="currentColor" d="${GLYPH[v]}"/></svg>`;
const face = (v, tag = 'span', more = '') => `<${tag} class="bcard" style="--k:${GLYPH_INK[v]}" ${more}>${icon(v)}<small>${ONE[v]}</small></${tag}>`;
const cupRow = (drunk, n) => `<span class="minicups" title="${n - drunk.length} cups left">${Array.from({ length: n }, (_, i) => i).map(i => `<i class="${drunk.includes(i) ? 'empty' : ''}"></i>`).join('')}</span>`;

export const art = () => `<div class="fanout" style="inset:0">${['moon', 'wild', 'star', 'crown', 'moon'].map((v, i) => face(v, 'span', '').replace('style="', `style="position:absolute;--x:${i - 2};`)).join('')}</div>`;

// How it ended. Only there once it has: the page drops the strip that shows whose move it is for a game with an ending.
export let ending;

export function mount(root, { me, redraw }) {
  root.innerHTML = `<section class="uno bluff"><div class="seats"></div><div class="btable"></div><div class="ulog"></div><div class="umsg"></div><div class="uact"></div><div class="hand"></div></section>`;
  const q = s => $(s, root), T3 = table3d(q('.bluff')); let v = null, sel = new Set(), deal = '', others = [], held = '', next = null; T3?.kit.mood({ hemi: .72, fill: 2.1, rim: .8, glow: 3.2, wall: 2.2, spot: 25, wide: .95, vignette: .56, lamp: '#ffc890', fog: '#0a0707', env: .22, felt: '#b8a090', town: '#3c4a6c' });
  const at = p => others.indexOf(p), who = p => (player(p).name === 'Left player' ? 'a player who left' : name(p));
  q('.hand').onclick = e => { const b = e.target.closest('[data-id]'); if (!b || held || v.turn !== me || v.phase !== 'play' || v.mustCall) return; const id = +b.dataset.id; if (sel.has(id)) sel.delete(id); else if (sel.size < v.most) sel.add(id); draw(); };

  // The more cards on the pile and the bolder the claim, the more nervous the band.
  const warm = () => heat(v.winner ? 0 : held ? .95 : v.phase === 'drink' ? .7 : Math.min(.78, .08 + .05 * v.pile + .12 * ((v.prev?.n || 1) - 1) + .1 * v.out.length + (v.mustCall ? .3 : 0)));
  // The reason, in smaller words above what to do now: what was turned over (it stays while they drink), then which cup knocked somebody out.
  function reason() {
    const l = v.last, out = p => `${name(p)} ${p === me ? 'are' : 'is'} out. ${pepper(v, p)}`;
    if (v.phase === 'drink') return v.reveal ? verdict(v.reveal, v.rank, who) : '';
    return v.winner ? '' : l?.hot && l.round === v.round - 1 && !held ? out(l.pid) : v.out.includes(me) ? out(me) : '';
  }
  function draw() { // while somebody drinks, the reason stands in place of the last two moves: a phone needs the room
    ending = v.winner && !held ? v => endText(v, who, me) : undefined;
    warm(); const mine = v.turn === me, playing = v.order.includes(me), out = v.out.includes(me), r = v.reveal, why = reason(); let msg, b = '';
    if (held) msg = held; else if (!playing) msg = 'You are watching. You join in next game.';
    else if (v.phase === 'drink') {
      msg = drinks(r, who, me) + (mine ? `. Pick a cup${v.peppers > 1 ? `, ${v.peppers} of yours are bad` : ''}` : '');
      if (mine) b = Array.from({ length: v.nCups }, (_, i) => i).map(i => btn(`<i></i><span>${i + 1}</span>`, { type: 'drink', cup: i }, 'cup', v.cups[me].includes(i))).join('');
    } else if (out) msg = 'Enjoy watching them sweat';
    else if (mine) {
      msg = v.mustCall ? `Only you have cards left. You have to call it` : v.prev ? `${name(v.prev.pid)} ${v.prev.pid === me ? 'say' : 'says'} ${plural(v.prev.n, v.rank)}. Believe it?` : `You start. Play ${NAMES[v.rank]}, or pretend to`;
      b = (v.prev ? btn('Liar!', { type: 'liar' }, 'danger') : '') + (v.mustCall ? '' : btn(sel.size ? `Say ${plural(sel.size, v.rank)}` : v.most > 1 ? `Pick 1 to ${v.most} cards` : 'Pick a card', { type: 'play', cards: [...sel] }, 'primary', !sel.size));
    } else msg = v.prev ? `${name(v.prev.pid)} ${v.prev.pid === me ? 'say' : 'says'} ${plural(v.prev.n, v.rank)}. ${name(v.turn)} is thinking` : `${name(v.turn)} starts`;
    q('.ulog').hidden = !!why && (v.phase === 'drink' || !!v.prev); q('.umsg').textContent = ''; q('.umsg').innerHTML = (why ? `<small class="blwhy">${why}</small>` : '') + msg; q('.umsg').classList.toggle('mine', mine && !v.winner && !held); q('.uact').innerHTML = b; q('.uact').classList.toggle('drinking', v.phase === 'drink' && mine && !held);
    q('.hand').innerHTML = [...v.hand].sort((a, b) => ORDER.indexOf(a.v) - ORDER.indexOf(b.v)).map(c => face(c.v, 'button', `data-id="${c.id}" aria-pressed="${sel.has(c.id)}" aria-label="${ONE[c.v]}${c.v === v.rank || c.v === 'wild' ? ', true this round' : ''}"`).replace('class="bcard"', `class="bcard ${sel.has(c.id) ? 'on' : ''} ${c.v === v.rank || c.v === 'wild' ? 'fits' : ''}"`)).join('');
  }
  // The two moments that matter get time: cards are turned over late, and nobody knows yet what was in the cup.
  const wait = (ms, say, view) => { held = say; next = view; q('.bluff').classList.add('busy'); draw(); T3?.kit.tense(1); sfx('heart'); sfx('bftense'); setTimeout(() => still(.6), ms - 420); setTimeout(() => { if (!q('.bluff')) return; const last = next; held = ''; next = null; T3?.kit.tense(0); show(view); if (last !== view) take(last); if (!held) { q('.bluff').classList.remove('busy'); redraw(); } }, ms); };
  function take(view) {
    if (held) { next = view; return; } const was = v; if (!was || view.round < was.round) return show(view);
    if (view.reveal && !was.reveal) { sfx('bfliar', 160); slam('Liar!', player(view.reveal.caller).color); T3?.seats[at(view.reveal.caller)]?.play('accuse'); return wait(1900, `${name(view.reveal.caller)} ${view.reveal.caller === me ? 'call' : 'calls'} it. Turn them over`, view); }
    if (view.last && JSON.stringify(view.last) !== JSON.stringify(was.last)) { const p = view.last.pid, c = T3?.seats[at(p)]; sfx('gulp', 900); sfx('bfcup', 1900); c?.play('drink', { hot: view.last.hot, lift() {} }); return wait(view.last.hold ?? 2700, p === me ? 'Down it goes. Wait for it' : `${name(p)} drinks. Watch their face`, view); }
    show(view);
  }
  const show = view => {
    const was = v; v = view; const key = `${v.round}|${v.phase}|${v.turn}`; if (key !== deal) { deal = key; sel.clear(); }
    sel = new Set([...sel].filter(id => v.hand.some(c => c.id === id)));
    const i = Math.max(0, v.order.indexOf(me)), playing = v.order.includes(me); others = [...v.order.slice(i + (playing ? 1 : 0)), ...v.order.slice(0, i)];
    const label = p => `${name(p)}<b>${v.out.includes(p) ? 'out' : v.counts[p]}</b>${cupRow(v.cups[p], v.nCups)}`;
    q('.ulog').innerHTML = v.log.slice(-2).map(l => `<div>${logLine(l)}</div>`).join('');
    const called = was && v.reveal && !was.reveal, drank = was && v.last && JSON.stringify(v.last) !== JSON.stringify(was.last), played = was && v.round === was.round && v.pile > was.pile;
    if (called) { sfx('bfcards'); T3?.kit.thump(.7); } if (played && !T3) sfx('bfplay'); if (was && v.round !== was.round) sfx('shuffle', 500);
    if (drank) { slam(v.last?.hot ? 'Ghost pepper!' : 'Just juice', v.last?.hot ? '#a3201c' : '#3a6a50'); sfx(v.last?.hot ? 'bfhot' : 'bfjuice'); if (v.last?.hot) { T3?.kit.thump(1); if (v.last.pid === me) navigator.vibrate?.(120); } }
    if (T3) {
      const cups = () => T3.setCups([...(playing ? [{ seat: -1, drunk: v.cups[me], n: v.nCups }] : []), ...others.map((p, seat) => ({ seat, drunk: v.cups[p] || [], n: v.nCups }))]);
      const fresh = T3.seat(others.map(player), drank && v.last.hot ? v.out.filter(p => p !== v.last.pid) : v.out), anew = !was || v.round !== was.round;
      if (anew) { T3.clearPile(); T3.setSign('suit:' + v.rank); }
      if (fresh && !anew) T3.setPile(null, v.pile); if (!was && v.pile) T3.setPile(null, v.pile);
      others.forEach((p, k) => { T3.seats[k].setHand(v.counts[p]); T3.tag(k, label(p)); });
      if (played) T3.play(at(v.prev.pid), Array(v.prev.n).fill(null));
      if (v.reveal && (called || !was || fresh)) { T3.reveal(v.reveal.cards.map(c => 'suit:' + c.v)); }
      cups();
      if (v.winner && !was?.winner) T3.seats[at(v.winner)]?.play('cheer', { long: 8 });
      T3.setTurn(at(v.turn));
    } else {
      q('.seats').innerHTML = others.map(p => `<div class="seat ${v.turn === p ? 'turn' : ''} ${v.out.includes(p) ? 'off' : ''}">${pip(p)}${label(p).replace(name(p), `<b>${name(p)}</b>`)}</div>`).join('');
      q('.btable').innerHTML = `<div>${face(v.rank)}<b>This round: ${NAMES[v.rank]}</b></div><div>${v.reveal ? `<span class="row">${v.reveal.cards.map(c => face(c.v)).join('')}</span>` : `<span class="stackn">${v.pile}</span>`}<b>${v.reveal ? 'What they played' : 'Cards played'}</b></div>`;
    }
    draw();
  };
  return take;
}
