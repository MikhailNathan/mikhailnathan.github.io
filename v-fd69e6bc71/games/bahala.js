import { act, btn, esc, name, pip, player, simple } from '../app.js';
import { sfx, heat, loop as hum } from '../sound.js';
import { reason, endNote } from './bahala-why.js';
import { MACHINES, NEED, PLATES, RUNS, LEVELS, BOLTS, cartAt, pressure, flip } from '../shared/bahala.js';
const calm = matchMedia('(prefers-reduced-motion: reduce)'), is = id => name(id) === 'You', and = l => (l.length < 2 ? l.join('') : `${l.slice(0, -1).join(', ')} and ${l.at(-1)}`), HOW = { roof: 'launched', flat: 'flattened', soot: 'fried', dust: 'sawdust', drop: 'fell down' };
const s = n => (n === 1 ? '' : 's'), key = k => `<kbd>${k}</kbd>`;

// The end screen: everybody's points, by how much, how a tie was decided, and who was the best at staying alive.
export const ending = v => ({ title: name(v.winner), sub: is(v.winner) ? 'win' : 'wins', note: `<span class="bend">${endNote(v, name)}</span>` });

const teeth = Array.from({ length: 48 }, (_, i) => { const a = i / 24 * Math.PI, r = i % 2 ? 38 : 48; return `${(50 + Math.cos(a + (i % 2 ? .1 : 0)) * r).toFixed(1)},${(50 + Math.sin(a + (i % 2 ? .1 : 0)) * r).toFixed(1)}`; }).join(' ');
const SAW = `<svg class="bsaw" viewBox="0 0 100 100" aria-hidden="true"><polygon points="${teeth}"/><circle cx="50" cy="50" r="12"/></svg>`, CRATE = '<svg class="bcrate" viewBox="0 0 24 24" aria-hidden="true"><path d="M2 2h20v20H2zM2 2l20 20M22 2 2 22"/></svg>';
const EYE = '<svg class="beye" viewBox="0 0 100 100" aria-hidden="true"><defs><clipPath id="beyec"><circle cx="50" cy="50" r="40"/></clipPath></defs><circle class="lamp" cx="50" cy="50" r="40"/><circle class="pupil" cx="50" cy="52" r="15"/><g clip-path="url(#beyec)"><path class="lid up" d="M0-60h100V50Q50 62 0 50z"/><path class="lid low" d="M0 160h100V58Q50 70 0 58z"/></g><circle class="rim" cx="50" cy="50" r="44"/></svg>';
const SHAPE = ['<circle cx="12" cy="12" r="9"/>', '<path d="M3.5 3.5h17v17h-17z"/>', '<path d="M12 2.5 22 21H2z"/>', '<path d="M9 2.5h6V9h6.500v6H15v6.500H9V15H2.500V9H9z"/>'].map(p => `<svg viewBox="0 0 24 24" aria-hidden="true">${p}</svg>`), CALLED = ['circle', 'square', 'triangle', 'cross'], why = t => reason(t, name, i => SHAPE[i], CALLED); // a reason from the rules, with names and shapes in it

export function mount(root, { me }) {
  root.innerHTML = '<section class="bah"><div class="bscene" aria-hidden="true"></div><div class="bchips"></div><div class="broom"></div><div class="bpanel"><header class="bhead"><span class="bstep"></span><b class="bname"></b><span class="bclock" role="timer" hidden></span></header><div class="bbody"></div></div></section>';
  const q = x => root.querySelector(x), sec = q('.bah'); let v = null, shown = '', seen = null, stage = null, off = 0, delays = [], mem = {};
  const T = () => performance.now() + off, g = () => v.g, playing = () => v.order.includes(me), inside = () => playing() && !v.out[me], left = t => Math.max(0, Math.ceil((t - T()) / 1000)), n1 = x => (Math.round(x * 10) / 10).toFixed(1);
  if (!simple()) sec.classList.add('soon'); // until the machine hall is there, a picture of it stands in its place
  if (!simple()) import('../table/talyer3d.js').then(async m => { await document.fonts?.load('800 100px Brico').catch(() => {}); if (!sec.isConnected) return; const made = m.createTalyer(q('.bscene')); await made.ready; if (!sec.isConnected || simple()) return made.stop(); stage = made; sec.classList.remove('soon'); sec.classList.add('s3d', 'b3d'); document.body.classList.add('in3d'); if (v) { dress(); stage.update(v, T(), true); notes(); fit(); } }).catch(e => { sec.classList.remove('soon'); console.error('No 3D talyer:', e); });
  let looks = ''; const dress = () => stage?.setCrew(v.order.map(player), me);

  /* ---------- the machines: what is in the panel. gauge() everyone sees, hands() only who is still in, frame() runs all the time ---------- */
  const say = t => { const el = q('.bsay'); if (el && el.innerHTML !== t) el.innerHTML = t; }, text = (sel, t) => { const el = q(sel); if (el && el.textContent !== String(t)) el.textContent = t; };
  const waitFor = (all, done) => { const w = all.filter(p => !done.includes(p)); return w.length > 3 ? `Waiting for ${w.length} players` : w.length ? `Waiting for ${and(w.map(p => (is(p) ? 'you' : name(p))))}` : ''; }, still = () => v.order.filter(p => !v.out[p]);
  const bolts = n => `${n} bolt${s(n)}`;
  const UI = {
    bantay: {
      key: () => '', gauge: () => `<div class="bguard">${EYE}<div><b class="bmood"></b><span class="bgot"></span></div></div>`, hands: () => `<button class="bhit" data-hold><span>Hold to steal</span>${key('Space')}</button>`,
      frame(t) {
        const m = g(), b = q('[data-hold]'), on = m.hold.includes(me), wait = t < m.from; q('.beye').dataset.mood = wait ? 'sleep' : m.mood; text('.bmood', wait ? `Ready? ${left(m.from)}` : { sleep: 'Fast asleep', stir: 'He is stirring', awake: 'AWAKE!' }[m.mood]);
        if (playing()) text('.bgot', `You have ${bolts(Math.floor(m.got[me] + (on && !v.over && !v.out[me] ? Math.max(0, t - v.now) / 1000 * BOLTS : 0)))}`); if (!b) return; b.classList.toggle('down', !!mem.down); b.disabled = wait || v.over; text('[data-hold] span', mem.down && m.mood === 'awake' ? 'LET GO!' : mem.down ? 'Stealing' : 'Hold to steal');
      },
      note: p => [`${Math.floor(g().got[p])}${g().hold.includes(p) ? ' +' : ''}`, g().hold.includes(p) ? 'held' : ''], clock: () => g().ends,
    },
    boiler: {
      key: () => `${g().run}${g().stage}${g().grip.includes(me)}`, gauge: () => `<div class="bboil"><output class="bbig">0</output><div class="bbar"><i></i></div></div><p class="bsay"></p>`,
      hands: () => (g().grip.includes(me) && g().stage !== 'end' ? `<button class="bhit" data-drop ${g().stage === 'ready' ? 'disabled' : ''}><span>Let go</span>${key('Space')}</button>` : `<p class="bmine">${g().now[me] ? `You let go at ${g().now[me]}.` : 'Nothing this time.'} ${g().bank[me]} saved up.</p>`),
      frame(t) {
        const m = g(), p = m.stage === 'end' ? m.burst : m.stage === 'ready' ? 0 : pressure(m, t), hung = m.stage === 'end' && m.grip.length; text('.bbig', Math.floor(p)); q('.bbar i').style.transform = `scaleX(${(p / 100).toFixed(3)})`;
        say(m.stage === 'ready' ? `Try ${m.run + 1} of ${RUNS}. Pressure in ${left(m.go)}` : m.stage === 'end' ? (hung ? `It burst at ${m.burst}` : `Everybody let go. It would have burst at ${m.burst}`) : `${m.grip.length} still hanging on`);
      },
      note: p => (g().stage !== 'end' && g().grip.includes(p) ? ['hanging on', 'held'] : [`${g().now[p] ? `+${g().now[p]} = ` : ''}${g().bank[p]}`, '']), clock: () => null,
    },
    saw: {
      key: () => `${g().run}${g().stage}${mem.stop ?? g().stop ?? ''}`, gauge: () => `<p class="bsay"></p><div class="btrack"><div class="brail"></div><div class="bcart">${pip(me)}</div>${g().cover ? `<div class="bcloth" style="left:${g().cover}%"></div>` : ''}${SAW}</div>${g().stage === 'end' ? `<ul class="bstops">${Object.entries(g().now).sort((a, b) => (a[1] || 1e3) - (b[1] || 1e3)).map(([p, x]) => `<li>${pip(p)}<b>${x ? `${n1(x)} cm` : 'sawdust'}</b></li>`).join('')}</ul>` : ''}`,
      hands: () => (g().stage === 'end' ? '' : `<button class="bhit" data-stop ${g().stage === 'ready' || (mem.stop ?? g().stop) !== undefined ? 'disabled' : ''}><span>${(mem.stop ?? g().stop) !== undefined ? 'Braked' : 'Brake'}</span>${key('Space')}</button>`),
      frame(t) {
        const m = g(), at = m.stage === 'end' ? m.stops?.[me] ?? m.hit : mem.stop ?? m.stop, e = Math.max(0, t - m.go), run = Math.min(at ?? e, e), x = Math.min(100, cartAt(m, run / 1000)), cart = q('.bcart'); cart.style.left = x + '%'; cart.hidden = !playing() || (!!v.out[me] && m.now[me] === undefined); cart.classList.toggle('under', !!m.cover && x > m.cover - 5 && m.stage !== 'end'); q('.bcloth')?.classList.toggle('off', m.stage === 'end');
        const mine = m.now[me]; say(m.stage === 'ready' ? `Run ${m.run + 1} of ${RUNS}. Rolling in ${left(m.go)}` : m.stage === 'end' ? (mine === undefined || !playing() ? 'And here is where they stopped' : mine ? `You stopped ${n1(mine)} cm short` : 'You rolled right into it') : m.braked.length ? `${m.braked.length} braked` : m.cover ? 'You cannot see all of it this time' : 'Rolling');
      },
      note: p => (g().stage === 'end' ? [g().now[p] ? `${n1(g().now[p])} cm` : 'hit it', ''] : g().braked.includes(p) && inside() && p !== me ? ['braked', 'held'] : [g().run ? `${n1(g().sum[p])} cm` : '', '']), clock: () => null,
    },
    plates: {
      key: () => { const i = Math.max(mem.i ?? 0, g().done[me] ?? 0); return `${i}${!g().sheet}`; },
      gauge: () => `<div class="bpress"><i></i></div>`,
      hands() {
        const i = Math.max(mem.i ?? 0, g().done[me]), x = i === g().done[me] ? g().sheet : g().after; if (mem.plate !== i) { mem.plate = i; mem.bits = 0; } mem.sheet = x; if (!x) return '<p class="bmine">Every plate is done. Lean back.</p>';
        const cells = f => Array.from({ length: x.n * x.n }, (_, k) => f(k)).join('');
        return `<div class="bplates" style="--n:${x.n}"><div class="bcopy"><small>${x.turn ? 'Mirror this' : 'Copy this'}</small><div class="bgrid ${x.turn ? 'turn' : ''}">${cells(k => `<i class="${x.bits >> k & 1 ? 'on' : ''}"></i>`)}</div><span class="bpips" aria-label="${i} plates done">${Array.from({ length: NEED }, (_, k) => `<i class="${k < i ? 'on' : ''}"></i>`).join('')}</span><small class="bcount">${i < NEED ? `${NEED - i} to go` : `Safe, ${i} done`}</small></div><div class="bgrid big">${cells(k => `<button data-cell="${k}" aria-label="Hole ${k + 1}" aria-pressed="${!!(mem.bits >> k & 1)}"></button>`)}</div></div>`;
      },
      frame(t) { const m = g(); q('.bpress i').style.transform = `scaleX(${Math.max(0, Math.min(1, (m.ends - t) / (m.ends - m.from))).toFixed(3)})`; },
      note: p => [`${g().done[p]} plate${s(g().done[p])}`, g().done[p] >= NEED ? 'good' : ''], clock: () => g().ends,
    },
    pistons: {
      key: () => `${g().level}${g().stage}${mem.gave ?? g().mine ?? ''}`, gauge: () => `<p class="bsay"></p><div class="bpistons">${SHAPE.map((x, i) => `<button class="p${i}" data-piston="${i}" aria-label="${CALLED[i]}" ${inside() && g().stage === 'input' && (mem.gave ?? g().mine) === undefined ? '' : 'disabled'}>${x}${key(i + 1)}</button>`).join('')}</div>${g().right && !v.out[me]?.why.includes(`~${g().right}`) ? `<p class="bmine">${why(`The right order: ~${g().right}~`)}</p>` : `<div class="bdots">${Array.from({ length: g().n }, () => '<i></i>').join('')}</div>`}`, hands: () => '',
      frame(t) {
        const m = g(), list = mem.list || [], k = m.stage === 'show' ? Math.floor((t - m.at) / m.step) : -1, up = k >= 0 && k < m.n && (t - m.at) % m.step < m.step * .72 ? m.seq[k] : -1, gave = mem.gave ?? m.mine; if (up >= 0 && mem.sung !== `${m.level}.${k}`) { mem.sung = `${m.level}.${k}`; sfx('piston' + up); }
        for (const [i, b] of [...root.querySelectorAll('[data-piston]')].entries()) b.classList.toggle('up', i === up); for (const [i, d] of [...root.querySelectorAll('.bdots i')].entries()) d.classList.toggle('on', m.stage === 'show' ? i <= k : m.stage === 'end' ? gave === true : i < list.length || gave === true);
        const bad = still().length; say(m.stage === 'show' ? (k < 0 ? `Watch closely. ${m.n} in a row` : 'Watch') : m.stage === 'end' ? (gave === undefined ? `${bad} still standing` : gave ? 'Correct!' : 'Wrong') : !inside() ? 'They are thinking' : gave !== undefined ? (gave ? `Correct. ${waitFor(still(), m.done)}` : 'Wrong piston!') : `Your turn: ${list.length} of ${m.n}`);
      },
      note: p => (g().stage === 'input' && g().done.includes(p) ? ['done', 'held'] : [g().far[p] ? `${g().far[p]} in a row` : '', '']), clock: () => (g().stage === 'input' ? g().until : null),
    },
    crowd: {
      key: () => `${g().turn}${g().stage}${mem.stand ?? g().mine ?? ''}${g().stage === 'end' ? still().length : ''}`, gauge() {
        const m = g(), mine = mem.stand ?? m.mine, open = m.stage === 'end', pick = m.pick || {};
        return `<p class="bsay"></p><div class="bfloors n${m.crates.length}">${m.crates.map((c, i) => `<button data-stand="${i}" class="${mine === i ? 'mine' : ''} ${m.fell.includes(i) ? 'fell' : ''}" ${inside() && !open && mine === undefined ? '' : 'disabled'} aria-label="Platform ${i + 1}, ${c} crate${s(c)}"><b>${i + 1}</b><span class="bload">${CRATE.repeat(c) || (open ? '' : '<small>empty</small>')}${open ? Object.keys(pick).filter(p => pick[p] === i).map(pip).join('') : ''}</span>${open ? `<em>weight ${m.kg?.[i] ?? 0}</em>` : ''}</button>`).join('')}</div>`;
      }, hands: () => '',
      frame() { const m = g(), mine = mem.stand ?? m.mine; say(m.stage === 'end' ? (m.slowed.includes(me) && !v.out[me] ? `Time ran out, so the game put you on platform ${m.pick[me] + 1}. ` : '') + (m.held ? 'It creaked and groaned, but it held' : v.out[me] && m.pick?.[me] !== undefined ? 'Down you go' : `Platform${s(m.fell.length)} ${and(m.fell.map(i => i + 1))} came down`) : !inside() ? waitFor(still(), m.done) : mine === undefined ? 'Where do you want to stand?' : waitFor(still(), m.done) || 'Hold on tight'); },
      note: p => (g().stage === 'pick' && g().done.includes(p) ? ['picked', 'held'] : ['', '']), clock: () => (g().stage === 'pick' ? g().until : null),
    },
    split: {
      key: () => `${g().turn}${g().stage}${mem.split ?? g().mine ?? ''}`, gauge: () => `<div class="bpot"><output class="bbig">${g().pot}</output><span>bolts on the table<small>Round ${g().turn + 1} of 4</small></span></div><p class="bsay"></p>`,
      hands() { const m = g(), mine = mem.split ?? m.mine; if (m.stage === 'end') return `<p class="bmine">You have ${bolts(m.bag[me])}.</p>`; return `<div class="btwo">${[['share', 'Share', 'Split it with everyone', 'S'], ['grab', 'Grab', 'Take it all, if nobody else does', 'G']].map(([k, a, b, c]) => `<button class="bhit ${k} ${mine === k ? 'mine' : ''}" data-split="${k}" data-k="${c}" ${mine === undefined ? '' : 'disabled'}><span>${a}</span><small>${b}</small></button>`).join('')}</div>`; },
      frame() { const m = g(), mine = mem.split ?? m.mine, who = m.grab || []; say(m.stage === 'end' ? (m.slowed?.includes(me) ? 'Time ran out, so you shared. ' : '') + (who.length > 1 ? `${and(who.map(name))} ${who.length > 2 ? 'all' : 'both'} grabbed. ${m.each ? `The others get ${bolts(m.each)} each` : 'Nobody gets anything'}` : who.length ? `${name(who[0])} grabbed all ${m.pot}. The others get nothing` : `Everyone shared: ${bolts(m.each)} each`) : !inside() ? waitFor(still(), m.done) : mine === undefined ? 'Nobody sees what you pick until everyone has' : waitFor(still(), m.done) || 'And…'); },
      note: p => (g().stage === 'pick' && g().done.includes(p) ? ['picked', 'held'] : [bolts(g().bag[p]), g().stage === 'end' && g().grab?.length === 1 && g().grab[0] === p ? 'good' : '']), clock: () => (g().stage === 'pick' ? g().until : null),
    },
    pasa: {
      key: () => `${mine()?.id ?? ''}|${g().to.join()}|${mem.passed ?? ''}`, gauge: () => '<p class="bsay big"></p>', hands: () => (mine() && mem.passed !== mine().id ? `<div class="bwho">${g().to.map((p, i) => `<button data-pass="${p}" data-k="${i + 1}">${pip(p)}<span>${name(p)}</span></button>`).join('')}</div>` : '<p class="bmine">Look innocent.</p>'),
      frame(t) { const m = g(), x = mine(), b = m.items.filter(y => y.by !== me).map(y => name(y.by)), wait = x && t < x.since + 700; for (const e of root.querySelectorAll('[data-pass]')) e.disabled = !!wait; say(v.over || !m.items.length ? (m.next ? 'Here comes a firecracker' : 'Quiet at last') : x && mem.passed !== x.id ? `<b>${x.hot ? 'It is hissing! Pass it on' : 'You have it! Pass it to someone'}</b>` : `${and(b)} ${b.length > 1 ? 'have one' : 'has it'}${m.items.some(y => y.hot) ? ', and it is hissing' : ''}`); },
      note: p => (g().items.some(x => x.by === p) ? ['has it', 'bad'] : ['', '']), clock: () => null,
    },
  };
  const mine = () => g().items?.find(x => x.by === me);

  /* ---------- before, after, and for whoever is out ---------- */
  const ready = label => (playing() ? btn(label, { type: 'ready', r: `${v.round}${v.phase}` }, 'primary bready') : ''), points = p => `${v.score[p]}<small> pt${s(v.score[p])}</small>`;
  function outBox() {
    if (!playing()) return '<p class="bmine">You are watching. You join in next game.</p>'; const o = v.out[me];
    return `<div class="bout"><p><b>You are out:</b> ${HOW[o.how]}. ${why(o.why)}.</p>${v.bet ? `<p>Your guess: <b>${name(v.bet)}</b> does best.</p>` : v.mayBet ? `<p>Who will do best? Guess right for a point.</p><div class="bwho">${still().map((p, i) => btn(`${pip(p)}<span>${name(p)}</span>`, { type: 'bet', on: p }).replace('<button', `<button data-k="${i + 1}"`)).join('')}</div>` : ''}</div>`;
  }
  function body() {
    const m = MACHINES[v.machine], u = UI[v.machine];
    if (v.phase === 'intro') return `<div class="bintro"><h2>${m.name}</h2><h3>${m.en}</h3><p>${m.how}</p><ul class="bstakes"><li class="win"><b>Win</b><span>${m.all ? `${m.win} <b>+${4 * v.worth}</b> points.` : `Survive: <b>+${2 * v.worth}</b> points. ${m.win} <b>+${2 * v.worth}</b> more.`}</span></li><li class="risk"><b>Risk</b><span>${m.risk} ${v.spare ? 'The first mistake is free.' : 'Then it gives you nothing.'}</span></li></ul></div>${ready('Ready')}<p class="bwait"></p>`;
    if (v.phase === 'play') return (inside() && v.saved[me] ? `<p class="bsaved"><b>Your free accident saved you.</b> ${why(v.saved[me])}. The next mistake counts.</p>` : '') + u.gauge() + (inside() ? u.hands() : outBox());
    return `<ol class="brows">${v.rows.map(({ p, why: t }, i) => `<li class="${v.out[p] ? 'gone' : ''} ${v.best.includes(p) ? 'best' : ''}" style="--i:${i}">${pip(p)}<b>${name(p)}${v.best.includes(p) ? '<i>best</i>' : v.out[p] ? `<i>${HOW[v.out[p].how]}</i>` : ''}</b><small>${why(t)}</small><em>${v.gain[p] ? `+${v.gain[p]}` : ''}${v.bets[p] && v.best.includes(v.bets[p]) ? '<small>guess</small>' : ''}</em><strong>${points(p)}</strong></li>`).join('')}</ol>${ready(v.round + 1 < v.rounds ? 'Next machine' : 'See who wins')}<p class="bwait"></p>`;
  }

  /* ---------- fingers, mouse, keys. The important buttons answer when you press, not when you let go ---------- */
  function hold(on) { if (!!mem.down === on) return; mem.down = on; if (on) { sfx('bhbolts'); navigator.vibrate?.(15); } if (on ? inside() && g()?.mood : true) act({ type: 'hold', on }); }
  function press(b) {
    const d = b.dataset, t = T(); if (b.disabled || v.phase !== 'play' || v.over || !inside()) return; navigator.vibrate?.(15);
    if ('hold' in d) return hold(true); if ('drop' in d) { act({ type: 'drop', p: pressure(g(), t) }); b.disabled = true; return sfx('bhsteam'); }
    if ('stop' in d) { mem.stop = Math.max(0, t - g().go); act({ type: 'stop', at: mem.stop }); sfx('brake'); return show(); }
    if (d.cell) { mem.bits ^= 1 << d.cell; b.setAttribute('aria-pressed', !!(mem.bits >> d.cell & 1)); const x = mem.sheet; if (mem.bits !== (x.turn ? flip(x.bits, x.n) : x.bits)) return sfx('punch'); act({ type: 'plate', i: mem.plate, bits: mem.bits }); mem.i = mem.plate + 1; sfx('bhlever'); setTimeout(() => { if (v?.phase === 'play' && v.machine === 'plates') show(); }, 140); return; }
    if (d.piston) { if (T() < g().at - 400) return; const list = mem.list ??= [], i = +d.piston; list.push(i); mem.hitAt = T(); sfx('piston' + i); b.classList.remove('hit'); void b.offsetWidth; b.classList.add('hit'); const wrong = g().seq && g().seq[list.length - 1] !== i; if (wrong || list.length === g().n) { mem.gave = !wrong; act({ type: 'seq', list }); if (wrong) sfx('bad'); show(); } return; }
    if (d.stand) { mem.stand = +d.stand; act({ type: 'stand', i: mem.stand }); sfx('bhlever'); return show(); } if (d.split) { mem.split = d.split; act({ type: 'split', do: d.split }); sfx('bhlever'); return show(); }
    if (d.pass) { mem.passed = mine()?.id; mem.passedAt = T(); act({ type: 'pass', to: d.pass }); sfx('slide'); return show(); }
  }
  const FAST = '.bhit, [data-cell], [data-piston], [data-stand], [data-pass]';
  sec.addEventListener('pointerdown', e => { const b = e.target.closest(FAST); if (!b || e.button) return; e.preventDefault(); if (b.dataset.hold !== undefined) try { b.setPointerCapture(e.pointerId); } catch {} press(b); });
  sec.addEventListener('contextmenu', e => { if (e.target.closest(FAST)) e.preventDefault(); }); sec.addEventListener('touchstart', e => { if (e.target.closest('[data-hold]')) e.preventDefault(); }, { passive: false }); // no magnifier, no text selection
  const letGo = () => { if (mem.down) hold(false); }, hidden = () => { if (document.hidden) letGo(); };
  const keys = e => {
    if (e.target.closest?.('input,dialog') || e.ctrlKey || e.metaKey || e.altKey || !v) return; const k = e.key.toUpperCase();
    if (e.key === ' ' || e.key === 'Enter') { const b = q('.bpanel .bhit:not([data-split])') || (e.target === document.body && q('.bready')); if (!b) return; e.preventDefault(); if (e.repeat) return; if (b.matches('.bready')) b.click(); else press(b); return; }
    const b = [...root.querySelectorAll('[data-k], [data-piston], [data-stand]')].find(b => (b.dataset.k ?? String(+(b.dataset.piston ?? b.dataset.stand) + 1)) === k); if (!b || e.repeat || b.disabled) return; e.preventDefault(); if (b.dataset.act) b.click(); else press(b);
  }, up = e => { if (e.key === ' ' || e.key === 'Enter') letGo(); };
  const on = [['pointerup', letGo], ['pointercancel', letGo], ['touchend', letGo], ['touchcancel', letGo], ['blur', letGo], ['keydown', keys], ['keyup', up], ['resize', () => fit()]]; for (const [k, f] of on) addEventListener(k, f); document.addEventListener('visibilitychange', hidden);
  const quit = () => { for (const [k, f] of on) removeEventListener(k, f); document.removeEventListener('visibilitychange', hidden); };

  /* ---------- drawing ---------- */
  // What you tapped stays on your screen until the machine moves on, so a slow line never makes a button jump back.
  function forget(was) { const a = `${v.round}|${v.phase}|${v.g?.run ?? v.g?.level ?? v.g?.turn ?? ''}`; if (a !== mem.for) mem = { for: a, down: mem.down && v.phase === 'play' && v.machine === 'bantay' }; else if (v.machine === 'pistons' && was?.g?.stage !== v.g?.stage && v.g.stage === 'input') mem.list = []; }
  function show(force) {
    const k = `${v.round}|${v.phase}|${v.order.length}|${v.phase === 'play' ? `${inside()}|${!!v.saved[me]}|${v.bet}|${v.mayBet}|${v.over}|${inside() ? '' : still().length}|${UI[v.machine].key()}` : ''}`; if (k !== shown || force) { shown = k; q('.bbody').innerHTML = body(); q('.bbody').dataset.m = v.phase === 'play' ? v.machine : v.phase; fit(); } live();
  }
  // The machine you hear: how hard it works, and how tense the band gets with it. 0 to 1.
  function roar(t) {
    const m = g(), on = !v.winner && v.phase === 'play' && !v.over && m, k = v.machine, fill = (a, b) => Math.max(0, Math.min(1, (t - a) / (b - a))); let h = v.winner ? 0 : .1, steam = 0, saw = 0, hiss = 0;
    if (on && k === 'bantay') h = t < m.from ? .2 : { sleep: .25, stir: .72, awake: 1 }[m.mood];
    else if (on && k === 'boiler') { const p = m.stage === 'up' ? pressure(m, t) / 100 : 0; h = .15 + .85 * p; steam = p && .15 + .85 * p; }
    else if (on && k === 'saw') { const x = m.stage === 'ready' || m.stage === 'end' ? 0 : Math.min(1, cartAt(m, Math.max(0, t - m.go) / 1000) / 100); h = .25 + .75 * x; saw = m.stage === 'end' ? 0 : .2 + .8 * x; }
    else if (on && k === 'plates') h = .25 + .75 * fill(m.from, m.ends); else if (on && k === 'pistons') h = Math.min(.95, .2 + .07 * m.n + (m.stage === 'input' ? .15 : 0)); else if (on && k === 'pasa') { hiss = m.items.some(x => x.hot) ? 1 : 0; h = hiss ? .95 : m.items.length ? .55 : .3; }
    else if (on) h = m.stage === 'pick' ? .5 : .75;
    heat(h); hum('engine', v.winner ? 0 : on ? .55 + .45 * h : .4, .92 + .2 * h); hum('steam', steam, .8 + .7 * steam); hum('saw', saw, .85 + .5 * saw); hum('hiss', hiss);
  }
  function live() { // everything that changes with time alone
    if (v) roar(T()); if (!v || v.winner) return; const t = T(), u = UI[v.machine], end = v.phase === 'play' && !v.over ? u.clock() : null, c = q('.bclock'); c.hidden = end == null || t >= end + 900; if (!c.hidden) { const n = left(end); text('.bclock', n); c.classList.toggle('low', n <= 5); }
    if (v.phase === 'play' && g()) u.frame(t); const w = q('.bwait'); if (w) { const x = v.ready.includes(me), h = x || !playing() ? waitFor(v.can, []) : ''; if (w.textContent !== h) w.innerHTML = h; const b = q('.bready'); if (b && x && !b.disabled) { b.disabled = true; b.textContent = 'Ready!'; } }
  }
  const note = p => (v.phase !== 'play' ? [`${v.score[p]} pt${s(v.score[p])}`, v.phase === 'result' && v.best.includes(p) ? 'good' : v.phase !== 'result' && v.ready.includes(p) ? 'held' : ''] : v.out[p] ? [HOW[v.out[p].how], 'out'] : UI[v.machine].note(p));
  function notes() {
    if (stage) for (const p of v.order) stage.label(p, player(p).name, ...note(p)); else { const h = v.order.map(p => { const [t, c] = note(p); return `<div class="bchip ${c}">${pip(p)}<b>${name(p)}</b><span>${t}</span></div>`; }).join(''); if (q('.bchips').dataset.h !== h) { q('.bchips').dataset.h = h; q('.bchips').innerHTML = h; } }
  }
  function fit() { if (stage) stage.free((document.querySelector('#bar')?.offsetHeight || 60) + 4, q('.bpanel').getBoundingClientRect().top - 2); }
  let last = 0; const loop = n => { if (!sec.isConnected) { quit(); return; } requestAnimationFrame(loop); if (!v) return; if (n - last > (calm.matches ? 60 : 15)) { last = n; if (!v.winner) { if (mem.passed !== undefined && (mine()?.since > mem.passedAt || T() > mem.passedAt + 1500)) mem.passed = undefined; show(); } if (stage) stage.time(T(), mem); } }; requestAnimationFrame(loop);
  function happen(e) {
    stage?.event(e, v); const me_ = e.p === me;
    if (e.kind === 'out') { sfx({ roof: 'launch', flat: 'squash', soot: 'zap', dust: 'grind', drop: 'fall' }[e.how]); if (me_) navigator.vibrate?.([60, 40, 90]); } else if (e.kind === 'spared') sfx('hop');
    else sfx({ burst: 'boom', boom: 'boom', press: 'thud', zap: 'zap', cut: 'grind', light: 'fuse', pass: 'hop', grab: 'bhbolts', share: 'bhbolts', creak: 'creak', fall: 'creak', drop: 'bhsteam', safe: 'bhsafe' }[e.kind] || 'tap');
  }

  const draw = view => {
    const was = v; v = view; if (v.winner && was?.phase === 'over') return; const d = v.now - performance.now(); if (delays.length && Math.abs(d - Math.max(...delays)) > 1500) delays = []; delays.push(d); if (delays.length > 24) delays.shift(); off = Math.max(...delays); // the fastest message knows the time best
    forget(was); if (v.winner) letGo(); sec.classList.toggle('done', !!v.winner); sec.classList.toggle('points', v.phase === 'result');
    const step = `Machine ${v.round + 1} of ${v.rounds}`; text('.bstep', step); text('.bname', v.phase === 'intro' ? (v.worth > 1 ? 'Points count double' : '') : MACHINES[v.machine].name);
    const lk = JSON.stringify(v.order.map(p => { const { id, look, online, color } = player(p); return [id, look, online, color, player(p).name]; })); if (lk !== looks) { looks = lk; dress(); }
    stage?.update(v, T()); if (!v.winner) show(); notes();
    if (seen != null) for (const e of v.events) if (e.n > seen) happen(e); seen = v.events.at(-1)?.n ?? seen ?? 0;
    if (was && v.machine === 'bantay' && v.phase === 'play' && was.g?.mood !== v.g?.mood) sfx({ stir: 'snort', awake: 'alarm', sleep: 'snore' }[v.g.mood]); if (mem.down && v.g?.mood === 'sleep' && inside() && !v.g.hold.includes(me) && T() - v.g.at < 900) act({ type: 'hold', on: true });
    if (was && was.phase !== v.phase) { if (v.phase === 'intro') { sfx('bhstart'); if (!stage) scrollTo(0, 0); } if (v.phase === 'result') sfx(v.best.includes(me) ? 'win2' : v.out[me] ? 'bad' : 'bhsafe'); }
  };
  draw.react = (p, e) => stage?.react(p, { '😂': 'laugh', '😭': 'sad', '😡': 'slam', '😘': 'kiss', '🎉': 'cheer', '👀': 'stare' }[e]);
  return draw;
}
