import { $, act, btn, name, pip, player, logLine, slam, table3d } from '../app.js';
import { sfx } from '../sound.js';
import { GLYPH, GLYPH_INK } from '../table/glyphs.js';
const NAMES = { moon: 'Moons', star: 'Stars', crown: 'Crowns' }, ONE = { moon: 'Moon', star: 'Star', crown: 'Crown', wild: 'Wild' }, ORDER = ['moon', 'star', 'crown', 'wild'];
const icon = v => `<svg viewBox="0 0 100 100" aria-hidden="true"><path fill="currentColor" d="${GLYPH[v]}"/></svg>`;
const face = (v, tag = 'span', more = '') => `<${tag} class="bcard" style="--k:${GLYPH_INK[v]}" ${more}>${icon(v)}<small>${ONE[v]}</small></${tag}>`;
const cupRow = (drunk, n) => `<span class="minicups" title="${n - drunk.length} cups left">${Array.from({ length: n }, (_, i) => i).map(i => `<i class="${drunk.includes(i) ? 'empty' : ''}"></i>`).join('')}</span>`;
const plural = (n, v) => `${n} ${n === 1 ? ONE[v] : NAMES[v]}`;

export const art = () => `<div class="fanout" style="inset:0">${['moon', 'wild', 'star', 'crown', 'moon'].map((v, i) => face(v, 'span', '').replace('style="', `style="position:absolute;--x:${i - 2};`)).join('')}</div>`;

export function mount(root, { me }) {
  root.innerHTML = `<section class="uno bluff"><div class="seats"></div><div class="btable"></div><div class="ulog"></div><div class="umsg"></div><div class="uact"></div><div class="hand"></div></section>`;
  const q = s => $(s, root), T3 = table3d(q('.bluff')); let v = null, sel = new Set(), deal = '', others = [];
  const at = p => others.indexOf(p);
  q('.hand').onclick = e => { const b = e.target.closest('[data-id]'); if (!b || v.turn !== me || v.phase !== 'play' || v.mustCall) return; const id = +b.dataset.id; if (sel.has(id)) sel.delete(id); else if (sel.size < v.most) sel.add(id); draw(); };

  function draw() {
    const mine = v.turn === me, playing = v.order.includes(me), out = v.out.includes(me), r = v.reveal; let msg, b = '';
    if (!playing) msg = 'You are watching. You join in next game.';
    else if (v.phase === 'drink') {
      const verdict = `${name(r.by)} ${r.lied ? 'lied' : 'told the truth'}.`;
      msg = mine ? `${verdict} Pick a cup and drink${v.peppers > 1 ? `. ${v.peppers} of yours are bad` : ''}` : `${verdict} ${name(v.turn)} has to drink`;
      if (mine) b = Array.from({ length: v.nCups }, (_, i) => i).map(i => btn(`<i></i><span>${i + 1}</span>`, { type: 'drink', cup: i }, 'cup', v.cups[me].includes(i))).join('');
    } else if (out) msg = 'You are out. Enjoy watching them sweat';
    else if (mine) {
      msg = v.mustCall ? `Only you have cards left. You have to call it` : v.prev ? `${name(v.prev.pid)} ${v.prev.pid === me ? 'say' : 'says'} ${plural(v.prev.n, v.rank)}. Believe it?` : `You start. Play ${NAMES[v.rank]}, or pretend to`;
      b = (v.prev ? btn('Liar!', { type: 'liar' }, 'danger') : '') + (v.mustCall ? '' : btn(sel.size ? `Say ${plural(sel.size, v.rank)}` : v.most > 1 ? `Pick 1 to ${v.most} cards` : 'Pick a card', { type: 'play', cards: [...sel] }, 'primary', !sel.size));
    } else msg = v.prev ? `${name(v.prev.pid)} ${v.prev.pid === me ? 'say' : 'says'} ${plural(v.prev.n, v.rank)}. ${name(v.turn)} is thinking` : `${name(v.turn)} starts`;
    q('.umsg').textContent = ''; q('.umsg').innerHTML = msg; q('.umsg').classList.toggle('mine', mine && !v.winner); q('.uact').innerHTML = b; q('.uact').classList.toggle('drinking', v.phase === 'drink' && mine);
    q('.hand').innerHTML = [...v.hand].sort((a, b) => ORDER.indexOf(a.v) - ORDER.indexOf(b.v)).map(c => face(c.v, 'button', `data-id="${c.id}" aria-pressed="${sel.has(c.id)}" aria-label="${ONE[c.v]}${c.v === v.rank || c.v === 'wild' ? ', true this round' : ''}"`).replace('class="bcard"', `class="bcard ${sel.has(c.id) ? 'on' : ''} ${c.v === v.rank || c.v === 'wild' ? 'fits' : ''}"`)).join('');
  }
  return view => {
    const was = v; v = view; const key = `${v.round}|${v.phase}|${v.turn}`; if (key !== deal) { deal = key; sel.clear(); }
    sel = new Set([...sel].filter(id => v.hand.some(c => c.id === id)));
    const i = Math.max(0, v.order.indexOf(me)), playing = v.order.includes(me); others = [...v.order.slice(i + (playing ? 1 : 0)), ...v.order.slice(0, i)];
    const label = p => `${name(p)}<b>${v.out.includes(p) ? 'out' : v.counts[p]}</b>${cupRow(v.cups[p], v.nCups)}`;
    q('.ulog').innerHTML = v.log.slice(-2).map(l => `<div>${logLine(l)}</div>`).join('');
    const called = was && v.reveal && !was.reveal, drank = was && v.last && JSON.stringify(v.last) !== JSON.stringify(was.last), played = was && v.round === was.round && v.pile > was.pile;
    if (called) slam('Liar!', player(v.reveal.caller).color); if (played && !T3) sfx('card'); if (was && v.round !== was.round) sfx('shuffle', 500);
    if (drank) sfx('gulp', T3 && v.last.pid !== me ? 900 : 0);
    if (drank) setTimeout(() => { slam(v.last?.hot ? 'Ghost pepper!' : 'Just juice', v.last?.hot ? '#c42a15' : '#2a9d62'); sfx(v.last?.hot ? 'bad' : 'ready', 250); }, T3 && v.last.pid !== me ? 1900 : 0);
    if (T3) {
      const cups = () => T3.setCups([...(playing ? [{ seat: -1, drunk: v.cups[me], n: v.nCups }] : []), ...others.map((p, seat) => ({ seat, drunk: v.cups[p] || [], n: v.nCups }))]);
      const fresh = T3.seat(others.map(player), drank && v.last.hot ? v.out.filter(p => p !== v.last.pid) : v.out), next = !was || v.round !== was.round;
      if (next) { T3.clearPile(); T3.setSign('suit:' + v.rank); }
      if (fresh && !next) T3.setPile(null, v.pile); if (!was && v.pile) T3.setPile(null, v.pile);
      others.forEach((p, k) => { T3.seats[k].setHand(v.counts[p]); T3.tag(k, label(p)); });
      if (played) T3.play(at(v.prev.pid), Array(v.prev.n).fill(null));
      if (v.reveal && (called || !was || fresh)) { T3.reveal(v.reveal.cards.map(c => 'suit:' + c.v)); T3.seats[at(v.reveal.caller)]?.play('accuse'); }
      if (drank && T3.seats[at(v.last.pid)]) T3.seats[at(v.last.pid)].play('drink', { hot: v.last.hot, lift: cups }); else cups();
      if (v.winner && !was?.winner) T3.seats[at(v.winner)]?.play('cheer', { long: 8 });
      T3.setTurn(at(v.turn));
    } else {
      q('.seats').innerHTML = others.map(p => `<div class="seat ${v.turn === p ? 'turn' : ''} ${v.out.includes(p) ? 'off' : ''}">${pip(p)}${label(p).replace(name(p), `<b>${name(p)}</b>`)}</div>`).join('');
      q('.btable').innerHTML = `<div>${face(v.rank)}<b>This round: ${NAMES[v.rank]}</b></div><div>${v.reveal ? `<span class="row">${v.reveal.cards.map(c => face(c.v)).join('')}</span>` : `<span class="stackn">${v.pile}</span>`}<b>${v.reveal ? 'What they played' : 'Cards played'}</b></div>`;
    }
    draw();
  };
}
