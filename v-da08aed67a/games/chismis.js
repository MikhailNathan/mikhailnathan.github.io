import { $, act, btn, esc, name, pip, player, slam, table3d, toast } from '../app.js';
import { sfx } from '../sound.js';
import { steps, margin, FELL, NAME } from '../shared/chismis.js';
const calm = matchMedia('(prefers-reduced-motion: reduce)'), points = n => n.toLocaleString('en-US'), BLANK = '<u class="gap" aria-label="blank">?</u>';

const got = new WeakMap(); // when each message came in: a page that is built again must not start its clock again
let draft = {}; // what is being typed, for the same reason

// The end screen: who won and by how much, everybody's points, and who made people laugh most.
export function ending(v) {
  const top = [...v.order].sort((a, b) => v.score[b] - v.score[a] || (b === v.winner) - (a === v.winner)), fun = [...v.order].sort((a, b) => v.likes[b] - v.likes[a])[0];
  return { title: name(v.winner), sub: name(v.winner) === 'You' ? 'win' : 'wins', note: `<b class="chmargin">${margin(v, name)}</b><span class="chfinal">${top.map(p => `<span>${pip(p)}${name(p)}<b>${points(v.score[p])}</b></span>`).join('')}</span>${v.likes[fun] ? `Marites ng Gabi, the funniest liar: ${name(fun)}, with ${v.likes[fun]} ${v.likes[fun] === 1 ? 'heart' : 'hearts'}` : ''}` };
}

export function mount(root, { me }) {
  root.innerHTML = `<section class="uno chis"><div class="seats"></div><div class="chroom"></div><div class="chpanel"><div class="chtop"><span class="chq"></span><span class="chme"></span><span class="chclock" role="timer"></span></div><div class="chbar" aria-hidden="true" hidden><i></i></div><div class="chbody"></div></div></section>`;
  // sec: this screen. The page can be built again in the same place, and then nothing of the old one may go on.
  const q = s => $(s, root), sec = q('.chis'), T3 = table3d(sec); let v = null, key = '', at = 0, others = [], idea = 0, show = null, fresh = -9e9, sent = { at: -9e9 }; // show: the answers are being uncovered, one at a time. fresh: when the overview came up
  const playing = () => v.order.includes(me), who = list => list.map(p => `<b>${name(p)}</b>`).join(', ');
  const story = (text, word = BLANK) => `<p class="chtext">${esc(text).replace('___', () => word).replace(/@(p\d+)@/, (_, id) => esc(player(id).name))}</p>`, question = () => story(v.text);
  const form = (label, button, idea) => `<form class="chform"><label for="chlie">${label}</label><input id="chlie" maxlength="40" autocomplete="off" autocapitalize="off" spellcheck="false" enterkeyhint="done" placeholder="${button === 'Send it' ? 'Your fake answer' : 'Your real answer'}"><button class="primary">${button}</button>${idea ? '<button type="button" class="chidea">Lie for me<small>half points</small></button>' : ''}</form>`;

  const signed = n => `${n < 0 ? '−' : '+'}${points(Math.abs(n))}`, chip = n => (n ? `<i class="chplus ${n < 0 ? 'minus' : ''}">${signed(n)}</i>` : '');
  // Why my points changed, in words: nobody should have to guess.
  const REASON = { truth: () => 'You found the truth', fool: by => `${by} fell for your lie`, half: by => `${by} fell for your borrowed lie`, known: by => `${by} knew the real you`, both: () => 'Your lie fooled people in both stories', trap: () => 'A trap! You picked a lie made up by the game' };
  function reasons() {
    const by = {}; for (const x of v.why || []) (by[x.t] ||= { t: x.t, n: 0, who: [] }).n += x.n, x.by && by[x.t].who.push(x.by); const all = Object.values(by), sum = all.reduce((t, x) => t + x.n, 0), low = sum < (v.gain[me] || 0);
    return `<div class="chwhy">${all.map((x, i) => `<div class="${x.n < 0 ? 'minus' : ''}" style="--k:${i}"><b>${signed(x.n)}</b><span>${REASON[x.t](x.who.map(name).join(', '))}${['', '', ' (double)', ' (triple)'][v.worth]}${x.n < 0 && low ? '. You never go below 0' : ''}</span></div>`).join('') || `<div class="none" style="--k:0"><b>0</b><span>${v.about === me ? 'Nobody found your real answer' : `${v.vote === undefined ? 'You did not pick an answer' : 'You missed the truth'}, and ${v.lie ? 'nobody fell for your lie' : 'you had no lie in this story'}`}</span></div>`}</div>`;
  }
  // The finale: which of the two stories this is, on every page of it.
  const part = (say = '') => (v.final ? `<p class="chpart"><b>Story ${v.part + 1} of 2</b>${say ? `<span>${say}</span>` : ''}</p>` : '');
  // The finale with one lie for two stories: both on one page. fill: what stands in each gap, on: the one it is about now.
  const pairOf = (fill, on = -1) => `<div class="chtwin">${[[v.topic, v.text], [v.topic2, v.text2]].map(([t, x], n) => `<div class="${on === n ? 'on' : ''}"><h3><b>${n + 1}</b>${esc(t)}</h3>${story(x, fill[n] ? `<u class="gap">${esc(fill[n])}</u>` : BLANK)}</div>`).join('')}</div>`;
  function write() {
    if (v.twin) return `<h2>One lie. It has to fit both.</h2>${pairOf([v.lie, v.lie])}${!playing() ? '<p class="chsoft">You are watching. You join in next game.</p>' : v.lie ? `<p class="chmine">Your lie: <b>${esc(v.lie)}</b></p>` : form('Your lie appears in both stories while you type', 'Send it', v.hints)}<p class="chwait"></p>`;
    const mine = v.about !== me && playing(); if (v.final && !mine) return `<h2>Two stories, and a lie for each</h2><h3>${esc(v.topic)}</h3>${question()}${v.text2 ? `<h3>${esc(v.topic2)}</h3>${story(v.text2)}` : ''}<p class="chsoft">You are watching. You join in next game.</p><p class="chwait"></p>`;
    const head = !v.final ? '' : v.lie ? part(v.wrote ? 'Both lies are in' : 'Your lie is in') : v.part ? part(v.lie1 ? 'Your first lie is in. Now a new lie for a new story' : 'This story gets a lie of its own') : part(`Story 2 comes next, with a lie of its own${v.left == null ? '' : '. One clock for both'}`);
    return `${head}<h3>${esc(v.topic)}</h3>${question()}${v.about === me ? '<p class="chmine">This one is about <b>you</b>. The others are making things up. You earn points for everyone who knows you well.</p>' : !mine ? '<p class="chsoft">You are watching. You join in next game.</p>' : v.lie ? `<p class="chmine">${v.lie1 ? `Your lie for story 1: <b>${esc(v.lie1)}</b><br>Your lie for story 2: <b>${esc(v.lie)}</b>` : `Your lie: <b>${esc(v.lie)}</b>`}</p>` : form(v.final ? `Your lie for story ${v.part + 1}` : 'Write a lie that sounds true', 'Send it', v.hints)}<p class="chwait"></p>`;
  }
  /* The show: lies nobody believed, then each lie that caught somebody (the lie, who fell for it, whose it was), then the truth in its sentence. */
  const made = o => (o.by.length ? (o.by.includes(me) && o.by.length === 1 ? 'Your lie!' : `${who(o.by)} made it up`) : o.gone ? 'Somebody who left made it up' : o.other ? 'True, but in the other story!' : `The game made it up${v.trap ? '. A trap!' : ''}`), stuck = list => list.map((p, n) => `<i style="--v:${n}">${pip(p)}${name(p)}</i>`).join('');
  function showing() {
    const x = show.steps[show.n], all = x.ids.map(id => v.list[id]), o = all[0], n = o.votes.length;
    const tile = x.kind === 'none' ? `<div class="chtile none ${all.length > 3 ? 'more' : ''}"><p>Nobody fell for ${all.length > 1 ? 'these' : 'this one'}</p>${all.map((o, i) => `<div style="--v:${i}"><strong>${esc(o.text)}</strong><small>${made(o)}</small></div>`).join('')}</div>`
      : x.kind === 'lie' ? `<div class="chtile lie" style="--c:${o.by.length ? player(o.by[0]).color : '#b32814'};--n:${n}"><strong>${esc(o.text)}</strong><div class="chfell"><small>${n ? 'Fell for it:' : 'Somebody who left fell for it'}</small>${stuck(o.votes)}</div><p class="chby"><span>${made(o)}</span></p></div>`
      : `<div class="chtile truth"><b class="chstamp">Totoo!</b><small>${v.about ? (v.about === me ? 'Your real answer' : 'The real answer') : 'The truth'}</small>${story(v.text, `<u class="gap told"><span>${esc(o.text)}</span></u>`)}<div class="chfell"><small>${n ? 'Found by:' : 'Nobody found it'}</small>${stuck(o.votes)}</div></div>`;
    return `${part()}<h3>${esc(v.topic)}</h3>${x.kind === 'truth' ? '' : `<div class="chsmall">${question()}</div>`}<div class="chshow" aria-live="polite">${tile}</div><div class="chskip"><span class="chdots" aria-hidden="true">${show.steps.map((_, n) => `<i class="${n <= show.n ? 'on' : ''}"></i>`).join('')}</span><button class="chjump">Show all answers</button></div>`;
  }
  function verdict() { // how it went for everybody, once the truth is out
    const right = v.list.find(o => o.real).votes, late = show && show.steps[show.n].kind === 'truth' ? 900 : 0; if (show) show.told = true; const sound = right.includes(me) || v.about === me ? 'ready' : playing() ? 'bad' : 'pick'; if (late) { show.sound = sound; later(late, () => { show.sound = null; sfx(sound); }); } else sfx(sound);
    if (T3) setTimeout(() => { if (v.phase !== 'reveal' || !sec.isConnected) return; others.forEach((p, n) => { const known = v.about === p && right.length, fooled = v.list.some(o => o.by.includes(p) && o.votes.length); T3.seats[n]?.play(right.includes(p) || known ? 'cheer' : fooled ? 'laugh' : 'sad'); }); }, late);
  }
  const later = (ms, f) => show.timers.push(setTimeout(() => { if (sec.isConnected) f(); }, ms));
  function beat() { // plays the step that is on the screen, then goes on by itself
    const x = show.steps[show.n]; if (x.kind === 'truth') verdict(); else { sfx('card'); if (x.kind === 'lie') { const n = v.list[x.ids[0]].votes.length; for (let i = 0; i < n; i++) later(FELL + i * NAME, () => sfx('pop')); later(FELL + n * NAME + 100, () => sfx('pick')); } }
    later(x.ms, () => { if (++show.n >= show.steps.length) return finish(); const held = document.activeElement?.classList?.contains('chjump'); sec.classList.remove('still'); q('.chbody').innerHTML = showing(); if (held) q('.chjump').focus(); beat(); });
  }
  const stop = () => { for (const x of show?.timers || []) clearTimeout(x); show = null; };
  function finish() { // everything at a glance, with the points
    if (!show.told) verdict(); else if (show.sound) sfx(show.sound); stop(); fresh = performance.now(); setTimeout(() => { if (sec.isConnected) patch(); }, 750); q('.chbody').innerHTML = body(); q('.chis').classList.remove('still'); patch(); tags(true); fit(); if (playing()) for (const [n, x] of (v.why || []).entries()) sfx(x.n < 0 ? 'bad' : 'coin', 300 + n * 260);
    const row = [...root.querySelectorAll('.chrow')].at(-1); if (row && row.getBoundingClientRect().bottom > innerHeight - 215) row.scrollIntoView({ block: 'end', behavior: calm.matches ? 'auto' : 'smooth' });
  }
  const waitline = () => { const w = v.ask.filter(p => p !== me); return w.length ? `Waiting for ${w.map(p => `<b>${name(p)}</b>${v.wrote?.[p] ? ' (1 of 2)' : ''}`).join(', ')}` : ''; };
  function body() {
    if (v.phase === 'pick') return v.turn === me ? `<h2>Pick a story</h2><div class="chlist">${v.choices.map(c => btn(esc(c.topic), { type: 'pick', id: c.id })).join('')}</div>` : `<h2>${name(v.turn)} is picking a story</h2><p class="chsoft">${v.choices.map(c => esc(c.topic)).join(' / ')}</p>`;
    if (v.phase === 'truth') return `${v.quiz ? `<h3>About you${v.quiz.of > 1 ? `, ${v.quiz.n} of ${v.quiz.of}` : ''}: ${esc(v.quiz.topic)}</h3>${story(v.quiz.text)}${form('Answer honestly. The others will try to find it', 'That is me')}` : `<h2>${playing() ? 'Your secrets are safe, for now' : 'Everyone is answering something about themselves'}</h2>`}<p class="chwait"></p>`;
    if (v.phase === 'write') return write();
    if (v.phase === 'vote' && v.twin) {
      const word = id => v.list[id]?.text, end = v.vote2 !== undefined, can = o => playing() && !end && !o.mine && o.id !== v.vote && (!v.pair || v.pair.includes(o.id));
      return `${pairOf([word(v.vote), word(v.vote2)], playing() && !end ? v.at : -1)}<h2 class="chask">${!playing() ? 'They are looking for both truths' : end ? 'Both picked' : v.at ? 'And what is true in story 2?' : 'What is true in story 1?'}</h2><div class="chlist two">${v.list.map(o => btn(`${esc(o.text)}${o.mine ? '<small>your lie</small>' : o.id === v.vote ? '<small>story 1</small>' : o.id === v.vote2 ? '<small>story 2</small>' : ''}`, { type: 'vote', id: o.id, part: v.at }, o.id === v.vote || o.id === v.vote2 ? 'picked' : v.pair && !v.pair.includes(o.id) ? 'gone' : '', !can(o))).join('')}</div>${v.whisper && v.vote === undefined ? btn('Whisper to me<small>Leaves both truths and one lie. Once per game</small>', { type: 'whisper' }, 'chwhisper') : ''}<p class="chwait"></p>`;
    }
    if (v.phase === 'vote') return `${part(v.part ? 'New answers, made up for this story' : '')}<h3>${esc(v.topic)}</h3>${question()}<h2 class="chask">${v.about === me ? 'Do they know you?' : playing() ? 'Which one is true?' : 'They are looking for the truth'}</h2>${playing() && v.about !== me && !v.lie ? '<p class="chsoft">No lie from you this time. Your points come from finding the truth.</p>' : ''}<div class="chlist two">${v.list.map(o => btn(`${esc(o.text)}${o.mine ? '<small>your lie</small>' : ''}`, { type: 'vote', id: o.id }, v.vote === o.id ? 'picked' : v.pair && !v.pair.includes(o.id) ? 'gone' : '', !playing() || v.about === me || o.mine || v.vote !== undefined || (v.pair && !v.pair.includes(o.id)))).join('')}</div>${v.whisper && v.vote === undefined ? btn('Whisper to me<small>Leaves the truth and one lie. Once per game</small>', { type: 'whisper' }, 'chwhisper') : ''}<p class="chwait"></p>`;
    if (show) return showing();
    const rows = v.list.filter(o => o.real || o.votes.length || o.by.length).sort((a, b) => a.real - b.real || a.votes.length - b.votes.length);
    return `${part()}<h3>${esc(v.topic)}</h3><div class="chsmall">${question()}</div><div class="chrows">${rows.map((o, i) => `<div class="chrow ${o.real ? 'real' : !o.by.length && !o.gone && !o.other && v.trap ? 'trap' : ''}" style="--i:${i * .1}"><div><strong>${esc(o.text)}</strong><small>${o.real ? (v.about ? `The real answer${v.about === me ? ', from you' : ''}` : 'The truth') : o.by.length ? `${who(o.by)} made it up` : o.gone ? 'Somebody who left made it up' : o.other ? 'True, but in the other story' : `The game made it up${v.trap && o.votes.length ? '. A trap!' : ''}`}</small></div><span class="chvotes">${o.votes.map((p, n) => `<i style="--v:${n}">${pip(p)}</i>`).join('') || '<small>nobody</small>'}</span>${o.by.length ? `<button class="chlike" data-like="${o.id}" ${!playing() || o.mine ? 'disabled' : ''} aria-label="Funny: ${esc(o.text)}">♥ <b></b></button>` : ''}</div>`).join('')}</div>
      <div class="chend" style="--i:${rows.length * .1}">${v.note ? `<p class="chsoft">${esc(v.note)}</p>` : ''}<ol class="chscore">${[...v.order].sort((a, b) => v.score[b] - v.score[a]).map(p => `<li>${pip(p)}<span>${name(p)}</span>${v.gain[p] ? `<em class="${v.gain[p] < 0 ? 'minus' : ''}">${v.gain[p] < 0 ? '−' : '+'}${points(Math.abs(v.gain[p]))}</em>` : ''}<b>${points(v.score[p])}</b></li>`).join('')}</ol></div><div class="chfoot" style="--i:${rows.length * .1}">${playing() ? reasons() + btn(v.final && !v.part ? 'On to the second story' : v.round + 1 < v.rounds ? (v.about ? 'Next question' : 'Next story') : 'See who wins', { type: 'next' }, 'primary chnext') : ''}<p class="chwait"></p></div>`;
  }
  function wire() {
    const form = q('.chform'), input = q('#chlie'); if (!form) return; const k = `${v.round}|${v.part}|${v.text}|${v.quiz?.text}`, keep = () => { draft = { k, text: input.value }; for (const g of root.querySelectorAll('.chtwin .gap')) g.textContent = input.value.trim() || '?'; }; if (draft.k === k) { input.value = draft.text; keep(); } input.oninput = keep;
    // The same words again within a moment: that was a double tap, so it is not sent.
    form.onsubmit = e => { e.preventDefault(); const now = performance.now(); if (!input.value.trim()) { if (now - sent.at > 1500) toast('Write something first'); return; } const k = `${v.round}|${v.part}|${v.quiz?.q}|${input.value}`; if (k === sent.k && now - sent.at < 1500) return; sent = { k, at: now }; act(v.phase === 'truth' ? { type: 'truth', q: v.quiz.q, text: input.value } : { type: 'lie', text: input.value, ...(v.final && { part: v.part }) }); };
    const more = q('.chidea'); if (more) more.onclick = () => { input.value = v.ideas[idea++ % v.ideas.length]; keep(); };
  }
  // Small things that change while everyone is busy. The rest stays put, so nobody loses what they are typing.
  function patch(old) {
    const w = q('.chwait'); if (w && v.phase === 'reveal') w.innerHTML = `<span>${waitline()}</span>`;
    else if (w) { // a small lamp for everybody who has something to do: lit when they are done
      const all = v.order.filter(p => v.phase === 'truth' || p !== v.about); if (w.firstChild?.childElementCount !== all.length) w.innerHTML = `<span class="chin">${all.map(p => `<i data-p="${p}" title="${name(p)}">${pip(p)}</i>`).join('')}</span><span></span>`;
      for (const e of w.firstChild.children) { const p = e.dataset.p, on = v.done.includes(p); e.classList.toggle('on', on); e.classList.toggle('new', on && !!old && !old.done.includes(p)); } w.lastChild.innerHTML = waitline() || (v.phase === 'vote' ? 'Everybody picked' : 'Everybody is done');
    }
    for (const b of root.querySelectorAll('.chlike')) { const o = v.list[b.dataset.like]; b.querySelector('b').textContent = o.likes || ''; b.setAttribute('aria-pressed', v.liked === o.id); }
    const n = q('.chnext'); if (n && v.done.includes(me)) q('.chfoot').classList.add('ready'); if (n) { const done = v.done.includes(me); n.disabled = done || performance.now() - fresh < 700; if (done) n.textContent = 'Ready'; } // a double tap on Show all answers must not press this one
  }
  root.querySelector('.chis').addEventListener('click', e => { if (show && e.target.closest('.chjump')) return finish(); const b = e.target.closest('[data-like]'); if (b && !b.disabled) act({ type: 'like', id: +b.dataset.like }); });
  function clock() {
    const el = q('.chclock'); if (!sec.isConnected || !el) { stop(); return clearInterval(timer); } if (!v) return; const s = v.left == null ? null : Math.max(0, Math.ceil((v.left - (performance.now() - at)) / 1000));
    el.hidden = s == null || !!v.winner || v.phase === 'reveal'; el.textContent = s; el.classList.toggle('low', s <= 10 && v.ask.includes(me));
    const bar = q('.chbar'); bar.hidden = el.hidden || !v.full; if (!bar.hidden) { bar.firstChild.style.width = `${Math.max(0, Math.min(100, (v.left - (performance.now() - at)) / v.full * 100)).toFixed(1)}%`; bar.classList.toggle('low', s <= 10); }
  }
  const timer = setInterval(clock, 250);
  function count(el, from, to) { const t0 = performance.now(), run = t => { const k = Math.min(1, Math.max(0, (t - t0) / 900)); el.textContent = points(Math.round((from + (to - from) * (1 - (1 - k) ** 3)) / 10) * 10); if (k < 1 && el.isConnected) requestAnimationFrame(run); else el.textContent = points(to); }; el.textContent = points(from); requestAnimationFrame(run); }

  const laid = (x, p) => x.wrote?.[p] ?? +x.done.includes(p), has = p => points(v.score[p] - (show ? v.gain?.[p] || 0 : 0)), label = p => `${name(p)}<b>${has(p)}</b>${v.phase === 'reveal' && !show ? chip(v.gain[p]) : ''}${v.phase !== 'reveal' && v.done.includes(p) ? `<em class="chok">${v.phase === 'vote' ? 'picked' : 'done'}</em>` : v.wrote?.[p] ? '<em class="chhalf">1 of 2</em>' : ''}`; // laid: lies on the table
  function tags(up) { q('.chme').innerHTML = playing() ? `${pip(me)}You <b>${has(me)}</b>${v.phase === 'reveal' && !show ? chip(v.gain[me]) : ''}` : ''; if (up && !calm.matches && v.gain?.[me]) count(q('.chme b'), v.score[me] - v.gain[me], v.score[me]); if (!T3) q('.seats').innerHTML = others.map(p => `<div class="seat">${pip(p)}${label(p)}</div>`).join(''); else others.forEach((p, n) => T3.tag(n, label(p))); }
  function fit() { if (!T3) return; const h = Math.round(Math.min(innerHeight * .68, q('.chpanel').offsetHeight)); if (Math.abs(h - (T3.chInset || 0)) > 24) { T3.chInset = h; T3.setInset(h); } }

  return view => {
    const was = v; v = view; if (!got.has(view)) got.set(view, performance.now()); at = got.get(view); const i = Math.max(0, v.order.indexOf(me)), k = `${v.round}|${v.phase}|${!!v.lie}|${v.phase === 'vote' ? `${v.vote}.${v.vote2}.${v.pair}` : ''}|${v.quiz?.q}|${v.part}|${v.order.length}`, stage = !was || was.phase !== v.phase || was.round !== v.round || was.part !== v.part; if (stage) stop(); if (v.phase === 'over' && was) return; if (stage && was && v.phase === 'reveal') show = { steps: steps(v.list), n: 0, timers: [] };
    others = [...v.order.slice(i + (playing() ? 1 : 0)), ...v.order.slice(0, i)]; q('.chq').innerHTML = `${v.phase === 'truth' ? 'About us' : v.final ? 'The finale' : `${v.about ? 'Question' : 'Story'} ${v.round + 1} of ${v.rounds}`}${v.phase !== 'truth' && v.worth > 1 ? `<b>${v.worth === 3 ? 'Triple' : 'Double'}<span> points</span></b>` : ''}`;
    if (k !== key) { key = k; if (stage) idea = 0; const typing = document.activeElement?.id === 'chlie', typed = !stage && was.quiz?.q === v.quiz?.q && q('#chlie')?.value; q('.chbody').innerHTML = body(); if (typed && q('#chlie')) { q('#chlie').value = typed; if (typing) q('#chlie').focus(); } q('.chis').classList.toggle('still', !stage || !was); wire(); if (was?.phase === 'write' && v.phase === 'write' && was.part !== v.part && matchMedia('(pointer: fine)').matches) q('#chlie')?.focus(); if (stage) scrollTo(0, 0); }
    patch(was); clock();
    q('.chis').classList.toggle('many', others.length > 4); if (T3) { if (T3.seat(others.map(player)) || !was) T3.seats.forEach(c => c.setHand(0)); if (stage && v.phase === 'pick') T3.clearPile(); if (!was && v.phase === 'write') T3.setPile(null, v.order.reduce((n, p) => n + laid(v, p), 0)); T3.setTurn(v.phase === 'pick' ? others.indexOf(v.turn) : -1); }
    if (show || v.phase !== 'reveal' || stage || !was || was.order.length !== v.order.length) tags(); // during the show: the points from before
    if (show && stage) beat();
    fit();
    if (!was) return;
    const news = v.phase !== 'reveal' && was.phase === v.phase && was.round === v.round ? v.order.filter(p => laid(v, p) > laid(was, p)) : []; if (news.length) { if (T3 && v.phase === 'write') { for (const p of news) T3.play(others.indexOf(p), [null]); } else { sfx('card'); if (T3) for (const p of news) if (p !== me) T3.seats[others.indexOf(p)]?.play('play', { empty: true }); } } // every lie lands on the table, face down
    if (stage && v.phase === 'vote') sfx('shuffle');
    if (stage && !v.part && v.phase !== 'truth' && v.phase !== 'reveal' && was.round !== v.round && v.worth > (was.worth || 1)) slam(v.worth === 3 ? 'Triple points!' : 'Double points!', v.worth === 3 ? '#b3265e' : '#ffd34d');
    if (v.phase === 'vote' && v.pair && !was.pair) sfx('pop'); if (v.phase === 'vote' && v.vote !== undefined && was.vote === undefined) q('.picked')?.classList.add('pop');
    if (v.winner && !was.winner && T3) T3.seats[others.indexOf(v.winner)]?.play('cheer', { long: 8 });
  };
}
