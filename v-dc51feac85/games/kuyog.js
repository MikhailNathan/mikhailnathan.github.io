import { $, esc, say, toast, name, pip, player, sheet, slam, simple, no3d, btn } from '../app.js';
import { sfx, heat, loop as hum } from '../sound.js';
import { WEAPONS, PASSIVES, TAGS, ARENAS, MOVES, UPGRADES, FOES, MAXW, MAXP, statsOf, weaponOf, setsOf, levelText, costOf, caught, whyEnded } from '../shared/kuyog.js';
import { createWorld } from './kuyog-world.js';
import { createFlat } from './kuyog-flat.js';
import { icon } from './kuyog-art.js';
import { createSay } from './kuyog-say.js';
const { min, max, hypot } = Math, calm = matchMedia('(prefers-reduced-motion: reduce)'), clock = s => `${Math.floor(max(0, s) / 60)}:${String(Math.floor(max(0, s) % 60)).padStart(2, '0')}`;
const EXTRA = { food: ['Sinangag', 'Heal a third of your health now.'], coins: ['Barya', '15 coins to keep.'] }, thing = k => WEAPONS[k] || PASSIVES[k];

/* ---------- the lobby: what your coins buy ---------- */
export function lobby(room) {
  const me = room.save; if (!me) return ''; const won = Object.keys(me.won).length;
  return `<div class="kyshop"><div class="kyshead"><h2>Your upgrades</h2><b class="kycoins">${icon('coins')}${me.coins}</b></div><p>${won ? 'Yours in every run of Kuyog.' : 'Every run earns coins, also the ones you lose. What you buy here stays yours.'}</p><div class="kyups">${Object.entries(UPGRADES).map(([k, u]) => { const h = me.up[k] || 0, full = h >= u.max, cost = costOf(k, h); return `<button data-send='${JSON.stringify({ t: 'buy', k })}' ${full || me.coins < cost ? 'disabled' : ''} class="${full ? 'full' : me.coins >= cost ? 'can' : ''}">${icon(k)}<span><b>${u.name}</b>${u.text}<i class="kydots">${Array.from({ length: u.max }, (_, i) => `<i class="${i < h ? 'on' : ''}"></i>`).join('')}</i></span><em>${full ? 'Full' : icon('coin') + cost}</em></button>`; }).join('')}</div></div>`;
}

/* ---------- the game ---------- */
export function mount(root, { me }) {
  document.body.classList.add('kyplay'); root.innerHTML = `<section class="ky"><div class="kyscene" aria-hidden="true"></div><div class="kylabels" aria-hidden="true"></div>
    <div class="kytop"><div class="kylv" role="progressbar" aria-label="Experience"><i></i><b></b></div><div class="kyrow"><span class="kytime"></span><span class="kycoin">${icon('coin')}<b>0</b></span></div><div class="kyboss" hidden><b></b><div><i></i></div></div></div>
    <div class="kyteam"></div><button class="kygear" aria-label="What you have"></button><button class="kydo"><i></i><b></b><kbd>Space</kbd></button><div class="kystick" hidden><i></i></div><p class="kysay" role="status"></p><div class="kypick" hidden></div></section>`;
  const sec = $('.ky', root), host = $('.kyscene', sec), labels = $('.kylabels', sec), stickEl = $('.kystick', sec), doEl = $('.kydo', sec), pickEl = $('.kypick', sec), sayEl = $('.kysay', sec), W = createWorld(say), keys = new Set(); let v = null, scene = null, last = performance.now(), gearKey = '', pickKey = '', teamKey = '', live = true, saidUse = false, shown = {};
  const colors = () => v.order.map(p => player(p).color); W.hold = () => document.hidden || !!$('dialog[open]');
  const flat = () => { scene?.stop(); sec.classList.remove('s3d'); document.body.classList.remove('in3d'); scene = createFlat(host, { calm: calm.matches, colors: colors(), dark: v.dark }); };
  function open() {
    if (simple()) return flat(); sec.classList.add('s3d'); document.body.classList.add('in3d');
    import('../table/kuyog3d.js').then(async m => { await document.fonts?.load('800 40px Brico').catch(() => {}); if (!live) return; const s = m.createSwarm(host, { calm: calm.matches, arena: v.arena, dark: v.dark }); await s.ready; if (!live || !sec.isConnected) return s.stop(); scene?.stop(); scene = s; s.setCrew(v.order.map(p => player(p))); sec.classList.add('on'); }).catch(e => { if (live) { sec.classList.remove('s3d'); no3d(e); } });
  }

  /* ---------- steering: a thumb anywhere, or the keys ---------- */
  let finger = null, from = [0, 0]; const R = 54;
  const aim = () => { if (finger !== null) return; const k = (...a) => a.some(c => keys.has(c)); W.stick.x = k('KeyD', 'ArrowRight') - k('KeyA', 'ArrowLeft'); W.stick.y = k('KeyS', 'ArrowDown') - k('KeyW', 'ArrowUp'); };
  const down = (id, x, y) => { finger = id; from = [x, y]; stickEl.hidden = false; stickEl.style.transform = `translate(${x}px, ${y}px)`; stickEl.firstChild.style.transform = ''; }, drag = (x, y) => { let dx = x - from[0], dy = y - from[1]; const d = hypot(dx, dy); if (d > R) { from[0] += dx / d * (d - R); from[1] += dy / d * (d - R); dx *= R / d; dy *= R / d; stickEl.style.transform = `translate(${from[0]}px, ${from[1]}px)`; } W.stick.x = dx / R; W.stick.y = dy / R; stickEl.firstChild.style.transform = `translate(${dx}px, ${dy}px)`; }, lift = () => { finger = null; stickEl.hidden = true; W.stick.x = W.stick.y = 0; aim(); };
  const special = () => { if (!W.frozen && (W.team[v.order.indexOf(me)]?.rest || 0) <= 0) W.stick.special = true; };
  sec.addEventListener('touchstart', e => { for (const t of e.changedTouches) { if (t.target.closest('.kydo')) { e.preventDefault(); special(); } else if (!t.target.closest('button, .kypick') && finger === null) { e.preventDefault(); down(t.identifier, t.clientX, t.clientY); } } }, { passive: false });
  sec.addEventListener('touchmove', e => { for (const t of e.changedTouches) if (t.identifier === finger) { e.preventDefault(); drag(t.clientX, t.clientY); } }, { passive: false }); for (const n of ['touchend', 'touchcancel']) sec.addEventListener(n, e => { for (const t of e.changedTouches) if (t.identifier === finger) lift(); });
  sec.addEventListener('mousedown', e => { if (e.button === 0 && !e.target.closest('button, .kypick')) { e.preventDefault(); down('mouse', e.clientX, e.clientY); } }); const mm = e => finger === 'mouse' && drag(e.clientX, e.clientY), mu = () => finger === 'mouse' && lift(); addEventListener('mousemove', mm); addEventListener('mouseup', mu); doEl.onclick = special;
  const kd = e => { if ($('dialog[open]') || e.target.closest?.('input')) return; if (/^(Key[WASD]|Arrow|Space)/.test(e.code)) { e.preventDefault(); if (e.code === 'Space') { if (!e.repeat) special(); } else keys.add(e.code); aim(); } else if (!pickEl.hidden && /^(Digit|Numpad)[1-3]$/.test(e.code)) pickEl.querySelectorAll('.kycard')[+e.code.at(-1) - 1]?.click(); else if (!pickEl.hidden && e.code === 'KeyR') $('.kyroll', pickEl)?.click(); }, ku = e => { keys.delete(e.code); aim(); }, blur = () => { keys.clear(); if (finger !== null) lift(); aim(); };
  addEventListener('keydown', kd); addEventListener('keyup', ku); addEventListener('blur', blur);
  function stop() { live = false; scene?.stop(); document.body.classList.remove('kyplay', 'in3d'); removeEventListener('mousemove', mm); removeEventListener('mouseup', mu); removeEventListener('keydown', kd); removeEventListener('keyup', ku); removeEventListener('blur', blur); }

  /* ---------- what you have ---------- */
  const chip = (k, l, m) => `<span class="kychip ${l > MAXW ? 'big' : ''}" style="--t:${TAGS[thing(k).tag].color}">${icon(k)}<i>${l > MAXW ? '★' : l >= m ? 'Max' : l}</i></span>`;
  const gearHtml = g => Object.entries(g.w).map(([k, l]) => chip(k, l, MAXW)).join('') + Object.entries(g.p).map(([k, l]) => chip(k, l, MAXP)).join('');
  const sets = g => { const n = setsOf(g); return `<div class="kysets">${Object.entries(TAGS).map(([k, t]) => `<div class="${n[k] >= 4 ? 'four' : n[k] >= 2 ? 'two' : ''}" style="--t:${t.color}"><b>${t.name} <em>${n[k] || 0}</em></b><span class="${n[k] >= 2 && !(n[k] >= 4 && k !== 'bakal') ? 'on' : ''}">2: ${t.two}</span><span class="${n[k] >= 4 ? 'on' : ''}">4: ${t.four}</span></div>`).join('')}</div>`; };
  $('.kygear', sec).onclick = () => { const p = v?.p[me]; if (!p) return; const line = (k, l, w) => { const T = thing(k); return `<div class="kyline" style="--t:${TAGS[T.tag].color}">${icon(k)}<span><b>${l > MAXW ? T.big : T.name}</b> <em>${l > MAXW ? 'full power' : `level ${l}`}</em><br>${l > MAXW ? T.bigText : T.text}${w && l <= MAXW ? `<br><small>Level ${MAXW} and ${PASSIVES[T.with].name} together: ${T.big}</small>` : ''}</span></div>`; };
    sheet(`<h2>What you have</h2><p>${v.order.length < 2 ? 'The game waits while this is open.' : 'Careful: the others keep playing.'}</p>${Object.entries(p.gear.w).map(([k, l]) => line(k, l, true)).join('')}${Object.entries(p.gear.p).map(([k, l]) => line(k, l)).join('')}<h3>Sets</h3><p>Weapons and upgrades of the same kind make each other stronger.</p>${sets(p.gear)}<button data-close class="primary">Back to it</button>`); };

  function picks() {
    const p = v.pick, mine = v.p[me]?.gear, waiting = v.ask; pickEl.hidden = !p || !!v.winner; if (!p) { pickKey = ''; return; } if (finger !== null) lift(); const done = p.done.includes(me) || !p.cards, key = JSON.stringify([p.cards, done, waiting, p.rolls]); if (key === pickKey) return; const fresh = !pickKey; pickKey = key; if (fresh) sfx('kylevel');
    const n = mine ? setsOf(mine) : {}, card = ({ k, l }, i) => {
      const w = WEAPONS[k], T = thing(k), big = l > MAXW; if (!T) return `<button class="kycard" data-act='${JSON.stringify({ type: 'pick', i })}' style="--t:#8a8672"><kbd>${i + 1}</kbd>${icon(k)}<b>${EXTRA[k][0]}</b><span>${EXTRA[k][1]}</span></button>`; const t = TAGS[T.tag], own = w ? mine.w[k] : mine.p[k], next = (n[T.tag] || 0) + (own ? 0 : 1);
      const pair = big ? '' : w ? (mine.p[w.with] ? `Goes with your ${PASSIVES[w.with].name}` : `Pairs with ${PASSIVES[w.with].name}`) : (x => (x ? `Completes your ${WEAPONS[x].name}` : ''))(Object.keys(mine.w).find(x => WEAPONS[x].with === k));
      return `<button class="kycard ${big ? 'big' : ''}" data-act='${JSON.stringify({ type: 'pick', i })}' style="--t:${t.color}"><kbd>${i + 1}</kbd>${icon(k)}<b>${big ? w.big : T.name}</b><small class="kylvl">${big ? 'Full power' : own ? `Level ${l}` : w ? 'New weapon' : 'New upgrade'}</small><span>${w ? levelText(k, l) : T.text + '.'}</span><small class="kytag"><i>${t.name}</i>${!own && (next === 2 || next === 4) ? ` ${next === 2 ? t.two : t.four}` : pair}</small></button>`; };
    pickEl.innerHTML = `<div class="kypbox ${fresh ? 'in' : ''}"><h2>${p.first ? 'Pick your first weapon' : `Level ${v.lv}`}</h2>${done ? `<p class="kywait">Waiting for ${waiting.map(name).join(' and ')}</p>` : `<p>${p.first ? 'It fires by itself. You only run.' : 'Pick one'}</p><div class="kycards">${p.cards.map(card).join('')}</div>${p.rolls ? btn(`New cards <em>${p.rolls} left</em>`, { type: 'roll' }, 'kyroll') : ''}`}<div class="kyleft"><i></i></div></div>`;
  }
  const says = createSay(text => { sayEl.textContent = text; }), tell = (text, how) => says.tell(text, performance.now(), how);

  /* ---------- every picture: names over heads, bars, arrows to friends off the screen ---------- */
  const tags = new Map(), tag = (id, html) => { let e = tags.get(id); if (!e) { e = document.createElement('div'); e.innerHTML = html; labels.append(e); tags.set(id, e); e.className = 'kyt'; } return e; };
  function hud(f) {
    const w = innerWidth, h = innerHeight, i = v.order.indexOf(me), my = W.team[i];
    W.team.forEach((p, j) => {
      if (!p.id) return; const [x, y] = scene.project(p.x, p.y), e = tag(p.id, `<b>${esc(player(p.id).name)}</b><div class="kybar"><i></i></div><span></span>`), out = x < 14 || x > w - 14 || y < 96 || y > h - 40, mine = p.id === me; e.classList.toggle('self', mine); e.classList.toggle('out', out && !mine); e.classList.toggle('named', out || !!p.help || f.t < 8); e.classList.toggle('down', !!p.help); e.style.setProperty('--c', player(p.id).color);
      const X = max(30, min(w - 30, x)), Y = out ? max(130, min(h - 60, y)) : y + 20; e.style.transform = `translate(${X.toFixed(1)}px, ${Y.toFixed(1)}px) translate(-50%, 0)`; e.querySelector('.kybar i').style.transform = `scaleX(${p.help ? p.help / 99 : max(0, p.hp / p.full)})`; const s = p.help ? (p.help > 2 ? 'Getting up' : `Down, ${p.back} s`) : ''; if (e.lastChild.textContent !== s) e.lastChild.textContent = s;
    });
    for (const [id, e] of tags) if (id !== 'use' && !v.order.includes(id)) { e.remove(); tags.delete(id); }
    const U = ARENAS[v.arena].use, [ux, uy] = scene.project(U.x, U.y), u = tag('use', '<b></b><span></span>'), on = ux > 0 && ux < w && uy > 60 && uy < h; u.classList.add('use'); u.hidden = !on; if (on) { u.style.transform = `translate(${ux.toFixed(1)}px, ${(uy + 26).toFixed(1)}px) translate(-50%, 0)`; const a = f.u > 0 ? `Ready in ${f.u} s` : f.u < 0 ? 'Stay here' : 'Stand here'; if (u.lastChild.textContent !== a) { u.firstChild.textContent = U.name; u.lastChild.textContent = a; } u.classList.toggle('ready', f.u <= 0); }
    if (on && !saidUse && f.u <= 0 && f.t > 20) { saidUse = true; tell(U.text); }
    const set = (k, val, fn) => { if (shown[k] !== val) { shown[k] = val; fn(val); } }; set('xp', f.xp, x => { $('.kylv i', sec).style.transform = `scaleX(${x / 100})`; }); set('lv', f.lv, x => { $('.kylv b', sec).textContent = `Level ${x}`; }); set('coin', f.c, x => { $('.kycoin b', sec).textContent = x; });
    set('time', f.b !== undefined ? 'boss' : clock(v.T - f.t), x => { $('.kytime', sec).innerHTML = x === 'boss' ? '' : `Boss in <b>${x}</b>`; }); set('boss', f.b, x => { $('.kyboss', sec).hidden = x === undefined; if (x !== undefined) { $('.kyboss b', sec).textContent = FOES[ARENAS[v.arena].boss].name; $('.kyboss i', sec).style.transform = `scaleX(${x / 1000})`; } });
    if (my) { const m = MOVES[v.p[me].move], left = f.p[i]?.[6] || 0; doEl.style.setProperty('--p', left ? 1 - left / m.rest : 1); set('rest', Math.ceil(left), x => { doEl.classList.toggle('ready', !x); doEl.children[1].textContent = x || m.name; }); }
    if (f.l !== undefined) { const b = $('.kyleft i', pickEl); if (b) b.style.transform = `scaleX(${min(1, f.l / (v.pick?.max || 15))})`; } set('held', !!f.h, x => sec.classList.toggle('held', x)); says.step(performance.now());
  }
  const SOUND = { pop: 'kypop', bang: 'kybang', zap: 'kyzap', saw: 'kysaw', flame: 'kyflame', beam: 'kybeam', cry: 'kycry', scream: 'kyscream', coin: 'coin', food: 'kyfood', chest: 'kychest', elite: 'kyelite', vacuum: 'kyvac', boss: 'kyboss', slam: 'kyslam', use: 'kyuse', up: 'kyup', second: 'kyup', down: 'kydown', big: 'kybig', move: 'kymove', call: 'kycall' };
  function hear(list) { const i = v.order.indexOf(me); for (const [k, ...a] of list) { if (k === 'xp') { if (a[0] === i) sfx('kyxp'); } else if (k === 'ouch') { if (a[0] === i) { sfx('kyouch'); if (!calm.matches) navigator.vibrate?.(30); sec.classList.add('hurt'); clearTimeout(hear.t); hear.t = setTimeout(() => sec.classList.remove('hurt'), 350); } } else if (SOUND[k]) { const p = W.me?.o, [x, y] = { pop: a, bang: a, zap: a, cry: a, scream: a, call: a, slam: a, move: a.slice(2) }[k] || [], far = p && x !== undefined ? hypot(x - p.x, y - p.y) : 0; sfx(SOUND[k], 0, far ? { pan: (x - p.x) / 9, vol: 1 / (1 + (far / 9) ** 2) } : undefined); } // you hear where it is
    if (k === 'boss') slam(FOES[ARENAS[v.arena].boss].name, '#b3341f'); if (k === 'elite') tell('A big one is coming. It carries a free upgrade.'); if (k === 'use') tell({ blast: 'The bell throws them all back', freeze: 'Time stands still for them', shock: 'The lights are on', heal: 'The shrine heals everyone' }[a[0]]); if (k === 'cry') tell('Somebody is crying out there. Do not go near her.'); if (k === 'scream') tell('She saw you. Run!', 'urgent'); if (k === 'second') tell(a[0] === i ? 'You are back on your feet' : `${player(v.order[a[0]]).name} is back up`); if (k === 'down') { const by = caught({ how: a[1], k: a[2], big: a[3] }); if (a[0] === i) tell(`You are down, ${by}. ${v.order.length > 1 ? 'A friend can get you up by standing next to you.' : ''}`, 'firm'); else tell(`${player(v.order[a[0]]).name} is down, ${by}. Stand next to them.`, 'urgent'); } if (k === 'big') tell(`${WEAPONS[a[2]].big}!`); } }
  // Fear: how many of them are close, how hurt you are, and whether the big one is here. The drums and the moaning follow it.
  let dreadAt = 0, dread = 0; function fear(now) {
    if (now - dreadAt < 250) return; dreadAt = now; const f = W.last, p = W.team[v.order.indexOf(me)] || W.team[0]; if (!f || !p) return; let near = 0; for (const o of W.things) if (FOES[o.k]) near += max(0, 1 - hypot(o.x - p.x, o.y - p.y) / 8.5) * (FOES[o.k].xp > 3 ? 2.5 : 1);
    const hurt = p.full ? 1 - p.hp / p.full : 0, to = v.winner ? 0 : W.frozen ? .12 : f.b !== undefined ? .9 + .1 * hurt : min(.84, .04 + near / 9 + .22 * hurt * (near > .5)); dread += (to - dread) * (to > dread ? .3 : .1); heat(dread); hum('night', v.winner ? 0 : 1); hum('horde', v.winner || W.frozen ? 0 : min(1, near / 8), .9 + .15 * dread);
  }
  function loop(now) { if (!live) return; if (!sec.isConnected) return stop(); requestAnimationFrame(loop); const dt = min(.1, (now - last) / 1000); last = now; if (!v || !W.last) return; const list = W.step(dt); fear(now); W.team.forEach((p, j) => { p.letter ??= esc([...player(v.order[j]).name][0].toUpperCase()); const q = v.p[v.order[j]]; if (p.from !== q) { p.from = q; const st = statsOf(q.gear, q.up); p.gear = { asin: q.gear.w.asin && weaponOf('asin', q.gear, st).area, kandila: q.gear.w.kandila && weaponOf('kandila', q.gear, st), all: q.gear.w }; } }); hear(list); if (scene) { scene.render(W, list, dt); hud(W.last); } }
  requestAnimationFrame(loop);

  const draw = view => {
    if (view.won && !v?.won) sfx('kydawn', 900); v = view; W.setView(v, me); if (!draw.opened) { draw.opened = true; open(); } const t = JSON.stringify(v.order.map(p => [p, player(p).name, player(p).color, player(p).online, player(p).look])); if (t !== teamKey) { teamKey = t; scene?.setCrew?.(v.order.map(p => player(p))); if (scene && !scene.setCrew) flat(); for (const e of tags.values()) e.remove(); tags.clear(); }
    const g = v.p[me]?.gear, k = JSON.stringify(g || 0); if (k !== gearKey) { gearKey = k; $('.kygear', sec).innerHTML = g ? gearHtml(g) : ''; } doEl.hidden = !g; $('.kygear', sec).hidden = !g; if (!g && !draw.told) { draw.told = true; toast('You are watching this run'); } picks();
  };
  draw.frame = buf => W.frame(buf); draw.world = W; return draw;
}

export function ending(v) {
  const all = v.order, best = all.reduce((a, p) => (v.p[p].did > v.p[a].did ? p : a), all[0]);
  return { title: v.won ? 'Umaga na!' : 'The night wins', sub: `<i class="kysub">${v.won ? `You made it out of ${ARENAS[v.arena].name}` : v.boss ? 'So close to the end' : `You lasted ${clock(v.t)}`}</i>`,
    note: `<span class="kywhy">${whyEnded(v, name).join(' ')}</span><span class="kyend"><span>Level ${v.lv}</span><span>${v.kills} monsters</span><span>${v.coins + v.bonus} coins each</span></span><span class="kyend2">${all.map(p => `<span>${pip(p)} <b>${name(p)}</b> ${v.p[p].kills} monsters${all.length > 1 && p === best ? ', most damage' : ''}${v.p[p].falls ? `, fell ${v.p[p].falls > 1 ? `${v.p[p].falls} times` : 'once'}${v.p[p].by && (v.won || all.length > 1) ? `${v.p[p].falls > 1 ? ', last' : ''}: ${caught(v.p[p].by, true)}` : ''}` : ''}</span>`).join('')}</span><span class="kyend3">${v.won && v.level === 'madali' ? 'The next place is open, and this one has a harder level now.' : v.won ? '' : 'Your coins are safe. Spend them in the lobby.'}</span>` };
}
