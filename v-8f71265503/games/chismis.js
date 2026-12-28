import { $, act, btn, esc, name, pip, player, table3d, toast } from '../app.js';
import { sfx } from '../sound.js';
const calm = matchMedia('(prefers-reduced-motion: reduce)'), points = n => n.toLocaleString('en-US'), BLANK = '<u class="gap" aria-label="blank">?</u>';

// The end screen: everybody's points, and who made people laugh most.
export function ending(v) {
  const top = [...v.order].sort((a, b) => v.score[b] - v.score[a]), fun = [...v.order].sort((a, b) => v.likes[b] - v.likes[a])[0];
  return { title: name(v.winner), sub: v.winner === top[0] && name(v.winner) === 'You' ? 'win' : 'wins', note: `<span class="chfinal">${top.map(p => `<span>${pip(p)}${name(p)}<b>${points(v.score[p])}</b></span>`).join('')}</span>${v.likes[fun] ? `Funniest liar: ${name(fun)}, with ${v.likes[fun]} ${v.likes[fun] === 1 ? 'heart' : 'hearts'}` : ''}` };
}

export function mount(root, { me }) {
  root.innerHTML = `<section class="uno chis"><div class="seats"></div><div class="chroom"></div><div class="chpanel"><div class="chtop"><span class="chq"></span><span class="chme"></span><span class="chclock" role="timer"></span></div><div class="chbody"></div></div></section>`;
  const q = s => $(s, root), T3 = table3d(q('.chis')); let v = null, key = '', at = 0, others = [], idea = 0, shown = 0;
  const playing = () => v.order.includes(me), who = list => list.map(p => `<b>${name(p)}</b>`).join(', ');
  const story = text => `<p class="chtext">${esc(text).replace('___', BLANK).replace(/@(p\d+)@/, (_, id) => esc(player(id).name))}</p>`, question = () => story(v.text);
  const form = (label, button, idea) => `<form class="chform"><label for="chlie">${label}</label><input id="chlie" maxlength="40" autocomplete="off" autocapitalize="off" spellcheck="false" enterkeyhint="done" placeholder="${button === 'Send it' ? 'Your fake answer' : 'Your real answer'}"><button class="primary">${button}</button>${idea ? '<button type="button" class="chidea">Lie for me<small>half points</small></button>' : ''}</form>`;

  const waitline = () => { const w = v.ask.filter(p => p !== me); return w.length ? `Waiting for ${who(w)}` : ''; };
  function body() {
    if (v.phase === 'pick') return v.turn === me ? `<h2>Pick a story</h2><div class="chlist">${v.choices.map(c => btn(esc(c.topic), { type: 'pick', id: c.id })).join('')}</div>` : `<h2>${name(v.turn)} is picking a story</h2><p class="chsoft">${v.choices.map(c => esc(c.topic)).join(' / ')}</p>`;
    if (v.phase === 'truth') return `${v.quiz ? `<h3>About you${v.quiz.of > 1 ? `, ${v.quiz.n} of ${v.quiz.of}` : ''}: ${esc(v.quiz.topic)}</h3>${story(v.quiz.text)}${form('Answer honestly. The others will try to find it', 'That is me')}` : `<h2>${playing() ? 'Your secrets are safe, for now' : 'Everyone is answering something about themselves'}</h2>`}<p class="chwait"></p>`;
    if (v.phase === 'write') return `${v.final ? `<h2>One lie for both stories</h2><h3>${esc(v.topic)}</h3>${question()}<h3>${esc(v.topic2)}</h3>${story(v.text2)}` : `<h3>${esc(v.topic)}</h3>${question()}`}${v.about === me ? '<p class="chmine">This one is about <b>you</b>. The others are making things up. You earn points for everyone who knows you well.</p>' : !playing() ? '<p class="chsoft">You are watching. You join in next game.</p>' : v.lie ? `<p class="chmine">Your lie: <b>${esc(v.lie)}</b></p>` : form(v.final ? 'Write a lie that fits both' : 'Write a lie that sounds true', 'Send it', v.hints)}<p class="chwait"></p>`;
    if (v.phase === 'vote') return `<h3>${esc(v.topic)}</h3>${question()}${v.final ? `<p class="chsoft">Story ${v.part + 1} of 2 in the finale</p>` : ''}<h2 class="chask">${v.about === me ? 'Do they know you?' : playing() ? 'Which one is true?' : 'They are looking for the truth'}</h2><div class="chlist two">${v.list.map(o => btn(`${esc(o.text)}${o.mine ? '<small>your lie</small>' : ''}`, { type: 'vote', id: o.id }, v.vote === o.id ? 'picked' : v.pair && !v.pair.includes(o.id) ? 'gone' : '', !playing() || v.about === me || o.mine || v.vote !== undefined || (v.pair && !v.pair.includes(o.id)))).join('')}</div>${v.whisper && v.vote === undefined ? btn('Whisper to me<small>Leaves the truth and one lie. Once per game</small>', { type: 'whisper' }, 'chwhisper') : ''}<p class="chwait"></p>`;
    const rows = v.list.filter(o => o.real || o.votes.length || o.by.length).sort((a, b) => a.real - b.real || a.votes.length - b.votes.length); shown = rows.length;
    return `<h3>${esc(v.topic)}</h3><div class="chsmall">${question()}</div><div class="chrows">${rows.map((o, i) => `<div class="chrow ${o.real ? 'real' : ''}" style="--i:${i}"><div><strong>${esc(o.text)}</strong><small>${o.real ? (v.about ? `The real answer${v.about === me ? ', from you' : ''}` : 'The truth') : o.by.length ? `${who(o.by)} made it up` : `The game made it up${v.trap && o.votes.length ? '. A trap!' : ''}`}</small></div><span class="chvotes">${o.votes.map(pip).join('') || '<small>nobody</small>'}</span>${o.by.length ? `<button class="chlike" data-like="${o.id}" ${!playing() || o.mine ? 'disabled' : ''} aria-label="Funny: ${esc(o.text)}">♥ <b></b></button>` : ''}</div>`).join('')}</div>
      <div class="chend" style="--i:${rows.length}">${v.note ? `<p class="chsoft">${esc(v.note)}</p>` : ''}<ol class="chscore">${[...v.order].sort((a, b) => v.score[b] - v.score[a]).map(p => `<li>${pip(p)}<span>${name(p)}</span>${v.gain[p] ? `<em class="${v.gain[p] < 0 ? 'minus' : ''}">${v.gain[p] < 0 ? '−' : '+'}${points(Math.abs(v.gain[p]))}</em>` : ''}<b>${points(v.score[p])}</b></li>`).join('')}</ol>${playing() ? btn(v.final && !v.part ? 'On to the second story' : v.round + 1 < v.rounds ? (v.about ? 'Next question' : 'Next story') : 'See who wins', { type: 'next' }, 'primary chnext') : ''}<p class="chwait"></p></div>`;
  }
  function wire() {
    const form = q('.chform'), input = q('#chlie'); if (!form) return;
    form.onsubmit = e => { e.preventDefault(); if (!input.value.trim()) return toast('Write something first'); act(v.phase === 'truth' ? { type: 'truth', q: v.quiz.q, text: input.value } : { type: 'lie', text: input.value }); };
    const more = q('.chidea'); if (more) more.onclick = () => { input.value = v.ideas[idea++ % v.ideas.length]; };
  }
  // Small things that change while everyone is busy. The rest stays put, so nobody loses what they are typing.
  function patch() {
    const w = q('.chwait'); if (w) w.innerHTML = v.phase === 'write' && playing() && !v.lie && v.about !== me ? (v.done.length ? `${v.done.length} of ${v.order.length} done` : '') : waitline();
    for (const b of root.querySelectorAll('.chlike')) { const o = v.list[b.dataset.like]; b.querySelector('b').textContent = o.likes || ''; b.setAttribute('aria-pressed', v.liked === o.id); }
    const n = q('.chnext'); if (n) { n.disabled = v.done.includes(me); if (n.disabled) n.textContent = 'Ready'; }
  }
  root.querySelector('.chis').addEventListener('click', e => { const b = e.target.closest('[data-like]'); if (b && !b.disabled) act({ type: 'like', id: +b.dataset.like }); });
  function clock() {
    const el = q('.chclock'); if (!el) return clearInterval(timer); if (!v) return; const s = v.left == null ? null : Math.max(0, Math.ceil((v.left - (performance.now() - at)) / 1000));
    el.hidden = s == null || !!v.winner || v.phase === 'reveal'; el.textContent = s; el.classList.toggle('low', s <= 10 && v.ask.includes(me));
  }
  const timer = setInterval(clock, 250);

  return view => {
    const was = v; v = view; at = performance.now(); const i = Math.max(0, v.order.indexOf(me)), k = `${v.round}|${v.phase}|${!!v.lie}|${v.phase === 'vote' ? `${v.vote}.${v.pair}` : ''}|${v.quiz?.q}|${v.part}|${v.order.length}`, stage = !was || was.phase !== v.phase || was.round !== v.round || was.part !== v.part; if (v.phase === 'over' && was) return;
    others = [...v.order.slice(i + (playing() ? 1 : 0)), ...v.order.slice(0, i)]; q('.chq').innerHTML = `${v.phase === 'truth' ? 'About us' : v.final ? 'The finale' : `${v.about ? 'Question' : 'Story'} ${v.round + 1} of ${v.rounds}`}${v.phase !== 'truth' && v.worth > 1 ? `<b>${v.worth === 3 ? 'Triple' : 'Double'}<span> points</span></b>` : ''}`;
    if (k !== key) { key = k; if (stage) idea = 0; q('.chbody').innerHTML = body(); q('.chis').classList.toggle('still', !stage || !was); wire(); if (stage && !T3) scrollTo(0, 0); }
    patch(); clock();
    // the points at the table wait until the answers have been shown
    const wait = v.phase === 'reveal' && stage && was && !calm.matches ? shown * 900 : 0, label = p => `${name(p)}<b>${points(v.score[p])}</b>${v.phase !== 'reveal' && v.done.includes(p) ? '<em class="chok">done</em>' : ''}`;
    const tags = () => { q('.chme').innerHTML = playing() ? `${pip(me)}You <b>${points(v.score[me])}</b>` : ''; if (!T3) q('.seats').innerHTML = others.map(p => `<div class="seat">${pip(p)}${label(p)}</div>`).join(''); else others.forEach((p, n) => T3.tag(n, label(p))); };
    q('.chis').classList.toggle('many', others.length > 4); if (T3) { if (T3.seat(others.map(player)) || !was) T3.seats.forEach(c => c.setHand(0)); if (stage && v.phase === 'pick') T3.clearPile(); if (!was && v.phase === 'write') T3.setPile(null, v.done.length); T3.setTurn(v.phase === 'pick' ? others.indexOf(v.turn) : -1); }
    if (wait) setTimeout(() => { if (v === view || v.phase === 'reveal') tags(); }, wait); else if (v.phase !== 'reveal' || stage || !was) tags();
    if (T3) { const h = Math.round(Math.min(innerHeight * .68, q('.chpanel').offsetHeight)); if (Math.abs(h - (T3.chInset || 0)) > 24) { T3.chInset = h; T3.setInset(h); } }
    if (!was) return;
    if (v.done.length > was.done.length && !stage && v.phase !== 'reveal') { if (T3 && v.phase === 'write') { for (const p of v.done) if (!was.done.includes(p)) T3.play(others.indexOf(p), [null]); } else sfx('card'); } // every lie lands on the table, face down
    if (stage && v.phase === 'vote') sfx('shuffle');
    if (stage && v.phase === 'reveal') {
      const step = calm.matches ? 0 : 900; for (let n = 0; n < shown - 1; n++) sfx('card', n * step + 200); const right = v.list.find(o => o.real).votes; sfx(right.includes(me) || v.about === me ? 'ready' : playing() ? 'bad' : 'pick', (shown - 1) * step + 250);
      if (T3) setTimeout(() => { if (v.phase !== 'reveal' || !root.contains(q('.chis'))) return; others.forEach((p, n) => { const known = v.about === p && right.length, fooled = v.list.some(o => o.by.includes(p) && o.votes.length), act = right.includes(p) || known ? 'cheer' : fooled ? 'laugh' : 'sad'; T3.seats[n]?.play(act); }); }, (shown - 1) * step + 300);
    }
    if (v.winner && !was.winner && T3) T3.seats[others.indexOf(v.winner)]?.play('cheer', { long: 8 });
  };
}
