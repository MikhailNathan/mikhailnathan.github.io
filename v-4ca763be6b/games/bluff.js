import { $, act, btn, name, pip, player, logLine, slam, table3d } from '../app.js';
import { sfx, heat, still } from '../sound.js';
import { GLYPH, GLYPH_INK } from '../table/glyphs.js';
import { FLIP, NAMES, ONE, ORDER, about, plural, verdict, drinks, pepper, endText } from './bluff-why.js';
const icon = v => `<svg viewBox="0 0 100 100" aria-hidden="true"><path fill="currentColor" d="${GLYPH[v]}"/></svg>`;
const face = (v, tag = 'span', more = '') => `<${tag} class="bcard" style="--k:${GLYPH_INK[v]}" ${more}>${icon(v)}<small>${ONE[v]}</small></${tag}>`;
const cupRow = (drunk, n) => `<span class="minicups" title="${n - drunk.length} cups left">${Array.from({ length: n }, (_, i) => i).map(i => `<i class="${drunk.includes(i) ? 'empty' : ''}"></i>`).join('')}</span>`;

export const art = () => `<div class="fanout" style="inset:0">${['moon', 'wild', 'star', 'crown', 'moon'].map((v, i) => face(v, 'span', '').replace('style="', `style="position:absolute;--x:${i - 2};`)).join('')}</div>`;

// How it ended. Only there once it has: the page drops the strip that shows whose move it is for a game with an ending.
export let ending;

export function mount(root, { me, redraw }) {
  root.innerHTML = `<section class="uno bluff"><div class="seats"></div><div class="btable"></div><div class="ulog"></div><div class="uline"><div class="umsg"></div><div class="uact"></div></div><div class="hand"></div></section>`;
  const q = s => $(s, root), T3 = table3d(q('.bluff')); let v = null, sel = new Set(), deal = '', others = [], held = '', next = null, band = 0, behind = 0; T3?.kit.mood({ hemi: .72, fill: 2.1, rim: .8, glow: 3.2, wall: 2.2, spot: 25, wide: .95, vignette: .56, lamp: '#ffc890', fog: '#0a0707', env: .22, felt: '#b8a090', town: '#3c4a6c' });
  const at = p => others.indexOf(p), who = p => (player(p).name === 'Left player' ? 'a player who left' : name(p));
  const fits = c => c.v === v.rank || c.v === 'wild';
  q('.uact').addEventListener('click', e => { if (e.target.closest('[data-all]')) { sel = new Set(v.hand.map(c => c.id)); draw(); } });
  q('.hand').onclick = e => { const b = e.target.closest('[data-id]'); if (!b || held || v.turn !== me || v.phase !== 'play' || v.mustCall) return; const id = +b.dataset.id; if (sel.has(id)) sel.delete(id); else { if (sel.size >= v.most) sel.delete([...sel][0]); sel.add(id); } draw(); }; // one more than you may: the first one goes back

  // The more cards on the pile and the bolder the claim, the more nervous the band.
  const warm = () => heat(v.winner ? 0 : held ? .95 : v.phase === 'drink' ? .7 : Math.min(.78, .08 + .05 * v.pile + .12 * ((v.prev?.n || 1) - 1) + .1 * v.out.length + (v.mustCall ? .3 : 0)));
  // The reason, in smaller words above what to do now: what was turned over (it stays while they drink), then which cup knocked somebody out.
  function reason() {
    const l = v.last, out = p => `${name(p)} ${p === me ? 'are' : 'is'} out. ${pepper(v, p)}`;
    if (v.phase === 'drink') return v.reveal ? verdict(v.reveal, v.rank, who) : '';
    return v.winner ? '' : l?.hot && l.round === v.round - 1 && !held ? out(l.pid) : v.out.includes(me) ? out(me) : '';
  }
  // What I am about to say, in small words: true or not, and what an empty hand means. Without a card chosen: what to do, or how bad my cups are.
  function plan() {
    const left = v.nCups - (v.cups[me]?.length || 0); if (v.phase === 'drink') return `${left} cup${left === 1 ? '' : 's'} left, ${v.peppers} ${v.peppers === 1 ? 'is' : 'are'} ghost pepper.`; if (v.mustCall) return 'True? Then you drink. A lie? Then they do.';
    const rest = v.order.filter(p => p !== me && !v.out.includes(p) && v.counts[p]), n = Math.min(v.most, v.hand.length); return sel.size ? about(v.hand.filter(c => sel.has(c.id)), v.rank, v.hand.length - sel.size, rest, who) : `${v.prev ? 'Call it, or tap' : 'Tap'} ${n > 1 ? `1 to ${n} cards` : 'a card'} to put down. Cards with a tick are true.`;
  }
  // The middle of the table: what this round is about, and what was said last or turned over.
  function middle() {
    const r = v.reveal, p = v.prev, n = r?.cards.length || p?.n || 0, key = [v.round, v.pile, v.rank, !!r, v.winner].join(), el = q('.btable'); if (el.dataset.k === key) return; el.dataset.k = key; el.style.setProperty('--n', n > 4 && innerWidth < 800 ? Math.ceil(n / 2) : n || 1);
    const back = '<span class="bcard blback"></span>', turned = (c, i) => `<span class="blcard ${fits(c) ? 'true' : 'lie'}" style="--d:${i * FLIP}ms">${face(c.v)}<b>${fits(c) ? '✓ true' : '✗ lie'}</b></span>`;
    el.innerHTML = `<div class="blround"><small>This round</small>${face(v.rank)}</div>${r || p ? `<div class="blsaid ${r ? 'open' : ''}">${r ? `<small>${name(r.by)} said ${plural(n, v.rank)}</small><span class="row">${r.cards.map(turned).join('')}</span>` : p ? `<small>${name(p.pid)} ${p.pid === me ? 'say' : 'says'}</small><strong>${plural(n, v.rank)}${p.all ? '<em>all in!</em>' : ''}</strong><span class="row">${back.repeat(n)}</span>` : ''}${!r && v.pile > n ? `<small>${v.pile} cards on the pile</small>` : ''}</div>` : ''}`; el.classList.toggle('lots', !!r && n > 3); place();
  }
  function place() { if (!T3 || !q('.bluff.s3d')) return; const t = q('.btable'), half = t.offsetHeight / 2, low = q(q('.ulog').hidden ? '.uline' : '.ulog').getBoundingClientRect().top - half - 8; t.style.top = Math.max(104 + half, Math.min(T3.centre().y + (innerWidth < 800 ? 12 : 6), low)) + 'px'; const r = t.getBoundingClientRect(); T3.keepClear([r.left, r.top, r.right, r.bottom]); }
  addEventListener('resize', function again() { if (!root.contains(q('.bluff')) || !q('.bluff')) return removeEventListener('resize', again); requestAnimationFrame(place); });
  function draw() { // while somebody drinks, the reason stands in place of the last two moves: a phone needs the room
    ending = v.winner && !held ? v => endText(v, who, me) : undefined;
    warm(); const mine = v.turn === me, playing = v.order.includes(me), out = v.out.includes(me), r = v.reveal, why = reason(); let msg, b = '';
    if (held) msg = held; else if (!playing) msg = 'You are watching. You join in next game.';
    else if (v.phase === 'drink') {
      msg = drinks(r, who, me) + (mine ? '. Pick a cup' : '');
      if (mine) b = Array.from({ length: v.nCups }, (_, i) => i).map(i => btn(`<i></i><span>${i + 1}</span>`, { type: 'drink', cup: i }, 'cup', v.cups[me].includes(i))).join('');
    } else if (out) msg = 'Enjoy watching them sweat';
    else if (mine) {
      msg = v.mustCall ? `Only you have cards left. You have to call it` : v.prev ? `${name(v.prev.pid)} ${v.prev.pid === me ? 'say' : 'says'} ${plural(v.prev.n, v.rank)}. Believe it?` : `You start. Say ${NAMES[v.rank]}`;
      b = (v.prev ? btn('Liar!', { type: 'liar' }, 'danger') : '') + (v.mustCall ? '' : (sel.size ? btn(`Say ${plural(sel.size, v.rank)}`, { type: 'play', cards: [...sel] }, 'primary') : '') + (v.hand.length > 1 && v.hand.length <= v.most && sel.size < v.hand.length ? `<button data-all>All ${v.hand.length} cards</button>` : ''));
    } else msg = v.prev ? `${name(v.turn)} is thinking` : `${name(v.turn)} starts`;
    const tip = mine && !held && !v.winner ? plan() : ''; q('.ulog').hidden = !!why || !!v.prev || v.phase === 'drink'; q('.umsg').textContent = ''; q('.umsg').innerHTML = (why ? `<small class="blwhy">${why}</small>` : '') + msg + (tip ? `<small class="bltip">${tip}</small>` : ''); q('.umsg').classList.toggle('mine', mine && !v.winner && !held); q('.uact').innerHTML = b; q('.uact').classList.toggle('drinking', v.phase === 'drink' && mine && !held);
    q('.hand').style.setProperty('--n', Math.max(5, v.hand.length)); q('.hand').innerHTML = [...v.hand].sort((a, b) => ORDER.indexOf(a.v) - ORDER.indexOf(b.v)).map(c => face(c.v, 'button', `data-id="${c.id}" aria-pressed="${sel.has(c.id)}" aria-label="${ONE[c.v]}${c.v === v.rank || c.v === 'wild' ? ', true this round' : ''}"`).replace('</small>', `</small>${fits(c) ? '<i class="bltick" aria-hidden="true">✓</i>' : ''}`).replace('class="bcard"', `class="bcard ${sel.has(c.id) ? 'on' : ''} ${c.v === v.rank || c.v === 'wild' ? 'fits' : ''}"`)).join('');
  }
  // The two moments that matter get time: cards are turned over late, and nobody knows yet what was in the cup.
  const wait = (ms, say, view) => { held = say; next = view; q('.bluff').classList.add('busy'); draw(); T3?.kit.tense(1); sfx('heart'); sfx('bftense'); setTimeout(() => still(.6), ms - 420); setTimeout(() => { if (!q('.bluff')) return; const last = next; held = ''; next = null; T3?.kit.tense(0); show(view); if (last !== view) take(last); if (!held) { q('.bluff').classList.remove('busy'); redraw(); } }, ms); };
  function take(view) {
    if (held) { next = view; return; }
    const mine = view.reveal ? view.reveal.caller === me : view.prev?.pid === me, rest = band - performance.now(); clearTimeout(behind); if (v && rest > 0 && view.round >= v.round && !mine && (view.pile !== v.pile || view.reveal)) { behind = setTimeout(() => q('.bluff') && take(view), rest); return; } // the big words are still across the table: what comes next waits for them
    const was = v; if (!was || view.round < was.round) return show(view);
    if (view.reveal && !was.reveal) { sfx('bfliar', 160); slam('Liar!', player(view.reveal.caller).color); T3?.seats[at(view.reveal.caller)]?.play('accuse'); return wait(1900, `${name(view.reveal.caller)} ${view.reveal.caller === me ? 'call' : 'calls'} ${view.reveal.by === me ? 'you' : name(view.reveal.by)} a liar. Turn them over`, view); }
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
    if (played && v.prev.all) { band = performance.now() + 1500; slam(`${plural(v.prev.n, v.rank)}, all in!`, player(v.prev.pid).color); sfx('bftense'); T3?.kit.tense(.6); setTimeout(() => { if (q('.bluff') && !held) T3?.kit.tense(0); }, 1500); }
    if (drank) { band = performance.now() + 1500; slam(v.last?.hot ? 'Ghost pepper!' : 'Just juice', v.last?.hot ? '#a3201c' : '#3a6a50'); sfx(v.last?.hot ? 'bfhot' : 'bfjuice'); if (v.last?.hot) { T3?.kit.thump(1); if (v.last.pid === me) navigator.vibrate?.(120); } }
    if (T3) {
      const cups = () => T3.setCups([...(playing ? [{ seat: -1, drunk: v.cups[me], n: v.nCups }] : []), ...others.map((p, seat) => ({ seat, drunk: v.cups[p] || [], n: v.nCups }))]);
      const fresh = T3.seat(others.map(player), drank && v.last.hot ? v.out.filter(p => p !== v.last.pid) : v.out), anew = !was || v.round !== was.round;
      if (anew) { T3.clearPile(); T3.setSign(null); }
      if (fresh && !anew) T3.setPile(null, v.pile); if (!was && v.pile) T3.setPile(null, v.pile);
      others.forEach((p, k) => { T3.seats[k].setHand(v.counts[p]); T3.tag(k, label(p)); });
      if (played) T3.play(at(v.prev.pid), Array(v.prev.n).fill(null));
      cups();
      if (v.winner && !was?.winner) T3.seats[at(v.winner)]?.play('cheer', { long: 8 });
      T3.setTurn(at(v.turn));
    } else {
      q('.seats').innerHTML = others.map(p => `<div class="seat ${v.turn === p ? 'turn' : ''} ${v.out.includes(p) ? 'off' : ''}">${pip(p)}${label(p).replace(name(p), `<b>${name(p)}</b>`)}</div>`).join('');
    }
    draw(); middle(); if (!was) for (const ms of [300, 900]) setTimeout(() => q('.bluff') && place(), ms);
  };
  return take;
}
