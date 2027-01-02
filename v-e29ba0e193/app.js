import * as uno from './games/uno.js';
import * as bluff from './games/bluff.js';
import * as monopoly from './games/monopoly.js';
import * as deal from './games/deal.js';
import * as karinderya from './games/karinderya.js';
import * as chismis from './games/chismis.js';
import * as bahala from './games/bahala.js';
import * as boga from './games/boga.js';
import * as kuyog from './games/kuyog.js';
import * as perya from './games/perya.js';
import * as golf from './games/golf.js';
import * as linis from './games/linis.js';
import * as kariton from './games/kariton.js';
import * as bayanihan from './games/bayanihan.js';
import * as casa from './games/casa.js';
import { sfx, initSound, setPlace, showSound } from './sound.js';
import { THEMES, wonk, scene, paint } from './themes.js';
import { howTo, wire, RULES } from './howto.js';
import './hover.js';
import { createHints } from './hints.js';
import { createCue } from './cue.js';
import { createLine, BEAT } from './line.js';
import { createToasts } from './toasts.js';
import { missing, pill, canStand, canWait, onlyOnce, again, againLine, mmss } from './together.js';
import { payBox, pocket } from './tansan.js';
import { openTita, onPurse, onTita, titaStall } from './tita.js';
import { onLog } from './history.js';
import { onGave } from './admin.js';
import { openMaker, openAccount, award, onAccount, showMe, firstLook } from './profile.js';
const screens = { uno, bluff, deal, monopoly, chismis, boga, bahala, karinderya, kuyog, perya, golf, linis, kariton, bayanihan, casa }; // each: mount(root, {me}) -> draw(view), with draw.frame(bytes) in a real-time game; optional lobby(room) adds to the lobby

export const $ = (q, el = document) => el.querySelector(q);
export const esc = s => String(s).replace(/[&<>"']/g, c => `&#${c.charCodeAt(0)};`);
const app = $('#app'), bar = $('#bar'), sheetEl = $('#sheet'), toastEl = $('#toast');

/* ---------- identity: a secret token in this browser lets you rejoin your seat ---------- */
export const store = { get: k => { try { return localStorage.getItem(k); } catch { return null; } }, set: (k, v) => { try { localStorage.setItem(k, v); } catch {} } };
initSound(store);
let token = store.get('token');
if (!token) { token = Array.from(crypto.getRandomValues(new Uint8Array(16)), b => b.toString(16).padStart(2, '0')).join(''); store.set('token', token); }
let S = null, catalog = null, ws, screen = null, screenKey = '', tries = 0, wasMyTurn = false;
let myPurse = null; export const gameName = id => catalog?.find(g => g.id === id)?.name; export const purse = () => S?.room.purse || myPurse; // your tansan, as the server last said. Older servers say nothing
export const hosting = () => !!S && S.room.host === S.room.me;
const codeInUrl = () => location.hash.slice(1).toUpperCase().replace(/[^A-Z]/g, '').slice(0, 4);

/* ---------- connection ---------- */
const OFFLINE = 'No connection. Trying again…';
const line = createLine({ ask: () => ws?.readyState === 1 && ws.send('{"t":"ping"}'), lost: () => lost() });
export const send = m => { if (ws?.readyState === 1) { ws.send(JSON.stringify(m)); line.pressed(); } else toast(OFFLINE); };
// Many times a second and never repeated: where you are in a real-time game.
export const say = m => { if (ws?.readyState === 1 && ws.bufferedAmount < 4000) { ws.send(JSON.stringify(m)); line.sent(); } };
// How fast a dragged camera turns, set with the slider in the menu. 1 is normal.
export const camSpeed = () => ({ slow: .5, fast: 1.8 })[store.get('camspeed')] || Math.max(.2, Math.min(3, +store.get('camspeed') || 1));
export const camSlider = () => `<label class="camrow"><span>Camera speed</span><input type="range" class="camset" min="0.2" max="3" step="0.1" value="${camSpeed()}"><output>${camSpeed().toFixed(1)}</output></label>`;
addEventListener('input', e => { if (e.target.matches?.('.camset')) { store.set('camspeed', e.target.value); for (const r of document.querySelectorAll('.camset')) { r.value = e.target.value; r.nextElementSibling.textContent = (+e.target.value).toFixed(1); } } });
export const act = a => send({ t: 'act', a });
// On the fixed GitHub address the screens and the game live in different places: server.json says where the game runs today.
const away = location.hostname.endsWith('.github.io'), mine = import.meta.url.match(/\/(v-[0-9a-f]{10})\//)?.[1];
// A page left open gets the newest screens when it is back in the lobby, never during a game, and once per version.
async function renew() { if (!mine) return; try { const { v } = await (await fetch('/server.json?' + Date.now(), { cache: 'no-store' })).json(); if (v && v !== mine && sessionStorage.getItem('renewed') !== v && S && !S.room.playing && !$('dialog[open]')) { sessionStorage.setItem('renewed', v); location.reload(); } } catch {} }
const later = () => { clearTimeout(connect.timer); connect.timer = setTimeout(connect, Math.min(500 * 2 ** tries++, 8000)); };
function closed() { document.body.classList.add('offline'); if (away && !S && !$('.home') && tries > 1) app.innerHTML = '<section class="shut"><h1>The game is not running right now</h1><p>Ask the host to start it. This page keeps trying by itself.</p></section>'; }
// The line is dead though the browser hasn't noticed: let it go and make a new one at once. What the old one still says is ignored.
function lost() { const old = ws; ws = null; line.closed(); try { old?.close(); } catch {} tries = 0; closed(); connect(); }
async function connect() {
  clearTimeout(connect.timer); clearTimeout(connect.slow); connect.at = Date.now(); const turn = connect.turn = (connect.turn || 0) + 1; let host = location.host;
  if (away) { try { /* on a dead line this can hang for minutes */ host = new URL((await Promise.race([fetch('/server.json?' + Date.now(), { cache: 'no-store' }).then(r => r.json()), new Promise((_, no) => { setTimeout(no, 6000); })])).url).host; } catch { if (turn === connect.turn) { later(); closed(); } return; } if (turn !== connect.turn) return; }
  const sock = ws = new WebSocket(`${location.protocol === 'https:' ? 'wss' : 'ws'}://${host}`); sock.binaryType = 'arraybuffer'; connect.slow = setTimeout(() => { if (sock === ws && sock.readyState === 0) { ws = null; try { sock.close(); } catch {} later(); closed(); } }, 8000);
  sock.onopen = () => {
    if (sock !== ws) return; clearTimeout(connect.slow); line.opened(); toasts.drop(OFFLINE); tries = 0; document.body.classList.remove('offline');
    if (store.get('session')) send({ t: 'auth', session: store.get('session') });
    if (codeInUrl() && store.get('room') === codeInUrl()) send({ t: 'join', code: codeInUrl(), token, name: store.get('name'), look: myLook(), lean: true });
    else if (!$('.home')) renderHome(); // what somebody is typing there stays
  };
  sock.onmessage = e => {
    if (sock !== ws) return; line.heard();
    if (typeof e.data !== 'string') { screen?.frame?.(e.data); return; } const m = JSON.parse(e.data);
    if (m.t === 'state') { m.catalog = catalog = m.catalog || catalog; S = m; S.at = performance.now(); store.set('room', m.room.code); onPurse(m.room.purse); if (codeInUrl() !== m.room.code) history.replaceState(null, '', '#' + m.room.code); render(); }
    else if (m.t === 'left') { S = null; store.set('room', ''); history.replaceState(null, '', '/'); renderHome(); }
    else if (m.t === 'react') float(m);
    else if (m.t === 'account') { onAccount(m); myPurse = m.me?.purse || null; onPurse(purse()); if ($('.home')) homePurse(); }
    else if (m.t === 'purse') { myPurse = m.purse; if (S) S.room.purse = m.purse; onPurse(m.purse); if ($('.home')) homePurse(); else if (S && !S.room.playing) render.purse?.(); }
    else if (m.t === 'gift') { sfx('cap'); toast(`Nathan gave you ${m.n.toLocaleString('en')} tansan`); }
    else if (m.t === 'gave') onGave(m);
    else if (m.t === 'tita') { if (m.did === 'log') onLog(m); else onTita(m); }
    else if (m.t === 'ach') award(m.list);
    else if (m.t === 'error') { onGave(null, m.msg); const at = m.field === 'account' && $('#acctmsg'); if (at) at.textContent = m.msg; else toast(m.msg); }
  };
  sock.onclose = () => { if (sock !== ws) return; clearTimeout(connect.slow); line.closed(); later(); closed(); };
}
// Phones drop the connection when locked: reconnect as soon as the page is visible again.
const look = () => { if (document.hidden) return; const state = ws?.readyState; if (state === 1) line.wake(); else if (state !== 0 || Date.now() - connect.at > 3000) { const old = ws; ws = null; try { old?.close(); } catch {} tries = 0; connect(); } };
document.addEventListener('visibilitychange', look); addEventListener('online', look); setInterval(() => line.beat(), BEAT);
addEventListener('hashchange', () => { if (codeInUrl() !== S?.room.code) location.reload(); });

/* ---------- the look: one steady background while playing (a changing one hurt the eyes) ---------- */
const INK = '#17131f', TABLE = '#3b4a5a', calm = matchMedia('(prefers-reduced-motion: reduce)');
const lum = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16) / 255).map(c => (c <= .04045 ? c / 12.92 : ((c + .055) / 1.055) ** 2.4)).reduce((s, c, i) => s + c * [.2126, .7152, .0722][i], 0);
export const inkOn = h => ((lum(h) + .05) / (lum(INK) + .05) >= 1.05 / (lum(h) + .05) ? INK : '#ffffff');
let groundNow = '';
function ground(color) {
  if (color === groundNow) return;
  const on = inkOn(color), st = document.documentElement.style;
  groundNow = color; st.setProperty('--bg', color); st.setProperty('--on', on); st.setProperty('--anti', on === INK ? '#ffffff' : INK);
  $('meta[name=theme-color]').content = color;
}
// Text with data-fit grows to fill its box, up to that many pixels.
const pen = document.createElement('canvas').getContext('2d');
function fitText(root = document) {
  for (const el of root.querySelectorAll('[data-fit]')) {
    pen.font = '800 100px Brico, sans-serif'; const s = getComputedStyle(el);
    const room = el.clientWidth - parseFloat(s.paddingLeft) - parseFloat(s.paddingRight) - 6;
    el.style.fontSize = Math.max(18, Math.min(+el.dataset.fit, innerHeight * .26, (el.closest('.players li')?.clientHeight || 999) * .8, room / (pen.measureText(el.value || el.placeholder || el.textContent).width || 1) * 100)) + 'px';
  }
}
addEventListener('resize', () => fitText()); document.fonts?.load('800 100px Brico').then(() => fitText()).catch(() => {});
// Move an element in from where it came from (a hand, a seat, the deck).
export function fly(el, from, delay = 0, time = 420) {
  if (!el || !from || calm.matches) return;
  const to = el.getBoundingClientRect(), x = from.left + from.width / 2 - to.left - to.width / 2, y = from.top + from.height / 2 - to.top - to.height / 2;
  el.animate([{ transform: `translate(${x}px, ${y}px) rotate(-35deg) scale(.7)`, zIndex: 9, opacity: delay ? 0 : 1 }, { opacity: 1, offset: .12 }, {}], { duration: time, delay, fill: 'backwards', easing: 'cubic-bezier(.2, .8, .3, 1)' });
}
export function slam(text, color = INK) {
  $('.slam')?.remove(); sfx('shout');
  const el = document.createElement('div'); el.className = 'slam'; el.dataset.fit = document.body.classList.contains('in3d') ? 92 : 170; el.textContent = text; el.style.cssText = `background:${color};color:${inkOn(color)}`; el.setAttribute('aria-hidden', 'true');
  document.body.append(el); fitText();
  const r = 'rotate(-4deg)';
  el.animate(calm.matches ? { opacity: [1, 1] } : { transform: [`translateX(-115%) ${r}`, r, `translateX(2%) ${r}`, `translateX(115%) ${r}`], offset: [0, .18, .8, 1] }, { duration: 1500, easing: 'ease-out' }).onfinish = () => el.remove();
}

// The table is here but a part of it never arrived: the flat screen with its top bar, not half of each.
export const no3d = e => { console.error('No 3D table:', e); Stage = null; screenKey = ''; if (S) render(); toast('The 3D table did not load. Refresh the page to get it back.'); };
/* ---------- the 3D table: an extra on top of the flat screens, loaded only when wanted ---------- */
let Stage = null, stageAsked = false;
const webgl = !!document.createElement('canvas').getContext('webgl2');
export const myLook = () => { try { return JSON.parse(store.get('look')) || undefined; } catch {} };
let tired = false, losses = 0; // tired: 3D was too slow just now. Only until the page is loaded again: a phone that was busy for a moment gets its 3D back
export const simple = () => store.get('simple-view') === '1' || tired || !webgl;
export const table3d = section => { if (!Stage || simple()) return null; try { const t = Stage.attach(section); section.classList.add('s3d'); return t; } catch (e) { console.error(e); Stage = null; return null; } };
function wantStage() {
  if (stageAsked || simple()) return; stageAsked = true;
  import('./table/stage.js').then(async m => { await document.fonts?.load('800 40px Brico').catch(() => {}); await m.prepare(); if (simple()) return; Stage = m; screenKey = ''; if (S) render(); }).catch(e => console.error('No 3D view:', e));
}

// Too slow for 3D: go on in the simple view, unless someone chose 3D themselves.
addEventListener('slow3d', e => {
  if (simple()) return;
  if (e.detail === 'lost' && S?.room.game === 'casa' && losses++ < 4) { const again = () => { if (document.hidden) return document.addEventListener('visibilitychange', again, { once: true }); screenKey = ''; if (S) render(); }; setTimeout(again, 300); return; } // the phone took the picture away while another app was open: make it again
  if (store.get('keep3d') === '1' && e.detail !== 'lost') return; tired = true; screenKey = ''; if (S) render(); toast('Switched to the simple view so the game stays fast. The menu brings 3D back.');
});

/* ---------- shared UI helpers ---------- */
// Messages wait for each other, and a tap closes the one that is up. An open sheet covers and blocks everything outside it, so then the message moves into the sheet.
const place = () => { const home = sheetEl.open ? sheetEl : document.body; if (toastEl.parentNode !== home) home.append(toastEl); };
const toasts = createToasts({ show(text) { place(); toastEl.textContent = text; toastEl.classList.add('on'); }, hide() { toastEl.classList.remove('on'); } });
export const toast = msg => toasts.add(msg);
toastEl.addEventListener('click', e => { e.stopPropagation(); toasts.tap(); });
export const player = id => S?.room.players.find(p => p.id === id) || { id, name: 'Left player', color: '#889', online: false };
export const friends = () => (S?.room.players || []).filter(p => !p.bot && p.id !== S.room.me);
export const name = id => id === S?.room.me ? 'You' : esc(player(id).name);
export const pip = id => `<i class="pip" style="--c:${player(id).color}">${esc([...player(id).name][0].toUpperCase())}</i>`;
export const logLine = l => esc(l).replace(/@(p\d+)@/g, (_, id) => `<b style="--c:${player(id).color}">${esc(player(id).name)}</b>`);
// The browser reports a close slightly late. If a new sheet opens first, finish the old one now and ignore the late report.
let closing = false, late = 0; const meant = onlyOnce();
export function sheet(html) { if (closing) { late++; sheetEl.dispatchEvent(new Event('close')); } sheetEl.innerHTML = html; if (!sheetEl.open) sheetEl.showModal(); place(); return sheetEl; }
export const closeSheet = () => { if (sheetEl.open) { closing = true; sheetEl.close(); } };
sheetEl.addEventListener('close', e => { if (e.isTrusted && late) { late--; e.stopImmediatePropagation(); return; } closing = false; place(); sheetEl.innerHTML = ''; place(); });
// Every button answers with a small sound, except the ones whose move makes its own (cards in play, the stall).
document.addEventListener('click', e => { const b = e.target.closest?.('button, input[type=checkbox]'); if (b && !b.matches('.kspot, .kticket, .peek, .bhit, [data-cell], [data-piston], [data-stand], [data-pass]')) sfx(b.matches('.poster') ? 'pick' : b.matches('.kcoin, .knote') ? 'coin' : b.closest('.hand, .dhand, .board, .chips, .deal .sets') ? 'tap' : 'press'); }, true);
document.addEventListener('click', e => {
  if (e.target === sheetEl) return closeSheet();
  const b = e.target.closest('[data-act],[data-send],[data-close]');
  if (!b || b.disabled) return;
  if (b.dataset.confirm && !confirm(b.dataset.confirm)) return;
  if (b.dataset.act) act(JSON.parse(b.dataset.act));
  if (b.dataset.send) { const m = JSON.parse(b.dataset.send); if (meant(m)) send(m); }
  if ('close' in b.dataset) closeSheet();
});
export const btn = (label, a, cls = '', dis = false) => `<button class="${cls}" data-act='${JSON.stringify(a)}' ${dis ? 'disabled' : ''}>${label}</button>`;
const sbtn = (label, m, cls = '', extra = '') => `<button class="${cls}" data-send='${JSON.stringify(m)}' ${extra}>${label}</button>`;
function float({ pid, e }) {
  sfx('pop');
  screen?.react?.(pid, e); if (!S?.view) crew?.api?.react(pid, { '😂': 'laugh', '😭': 'sad', '😡': 'slam', '😘': 'kiss', '🎉': 'cheer', '👀': 'stare' }[e]);
  const o = S?.view?.seats || S?.view?.order; if (Stage && o) { const me = o.indexOf(S.room.me), rest = [...o.slice(me + 1), ...o.slice(0, Math.max(0, me))], i = rest.indexOf(pid); if (i >= 0) Stage.react(i, e); }
  const d = document.createElement('div');
  d.innerHTML = `<span>${e}</span><small>${name(pid)}</small>`;
  d.style.left = 15 + Math.random() * 65 + '%';
  $('#floats').append(d); setTimeout(() => d.remove(), 2600);
}

/* ---------- home ---------- */
const TITLE = 'Laro Tayo!';
const titaBtn = id => `<button type="button" id="${id}" class="titabtn">${pocket(purse())}<span>Tita Barya</span></button>`, homePurse = () => { const b = $('.home .logo'); if (b) b.append(titaStall(purse())); };
function renderHome() {
  screen = null; screenKey = ''; bar.hidden = true; closeSheet(); document.title = TITLE; document.body.classList.remove('ingame');
  const code = codeInUrl(); scene('home'); ground(THEMES.home.color); setPlace('home', false);
  app.innerHTML = `<section class="home"><form>
      <div class="logo">${wonk(THEMES.home.title)}<div id="me3d" aria-hidden="true"></div><b class="mename" aria-hidden="true"></b></div>
      <div class="ticket"><label for="nm">Your name</label><input id="nm" name="name" maxlength="14" autocomplete="nickname" spellcheck="false" required placeholder="Type it here" value="${esc(store.get('name') || '')}">
        <div class="mebtns"><button type="button" id="dress">Change character</button><button type="button" id="acct"></button></div>
        ${code ? `<p>Room ${code} has a seat for you.</p><button class="primary" value="join">Sit down</button>`
        : `<button class="primary" value="create">Start a room</button>
        <div class="joinrow"><label for="cd">Got a code?</label><input id="cd" name="code" maxlength="4" placeholder="ABCD" autocapitalize="characters" autocomplete="off"><button value="join">Join</button></div>`}</div>
    </form></section>`;
  $('#dress').onclick = openMaker; $('#acct').onclick = openAccount; showMe(); homePurse(); const plank = () => { $('.mename').textContent = $('#nm').value.trim() || 'You'; }; $('#nm').oninput = plank; plank();
  $('form', app).onsubmit = e => {
    e.preventDefault();
    const f = new FormData(e.target), n = f.get('name').trim(), typed = (f.get('code') || code || '').trim();
    if (!n) return toast('Enter your name first');
    store.set('name', n);
    const joining = typed || e.submitter?.value === 'join';
    if (joining && typed.length !== 4) return toast('Room codes have 4 letters');
    send(joining ? { t: 'join', code: typed, name: n, token, look: myLook(), lean: true } : { t: 'create', name: n, token, look: myLook(), lean: true });
  };
}

/* ---------- the rules and the hints ---------- */
const gameNow = () => S.catalog.find(x => x.id === S.room.game), openRules = () => { const g = gameNow(); wire(sheet(howTo(g.id, g.name, S.room.options))); };
const hints = createHints({ store, get: () => (S ? { game: S.room.game, code: S.room.code, me: S.room.me, options: S.room.options, view: S.view && { ...S.view, ...(S.view.now && { now: S.view.now + performance.now() - S.at }) }, busy: !!$('dialog[open], .slam, #toast.on, .busy, #gone') } : {}) });

// What you must do now, in the middle of the screen. The games at a table have no page of their own before the first move, so there it also says once how you win.
const FIRST = ['uno', 'bluff', 'deal', 'monopoly', 'chismis', 'boga'], goalOf = () => { const g = S.room.game, k = 'met-' + g; if (!FIRST.includes(g) || store.get(k) || !hints.on() || S.view?.winner) return null; const done = () => store.set(k, '1'); return { text: RULES[g](S.room.options)[0], done, rules: () => { done(); openRules(); } }; };
const cue = createCue({ esc, act, get: () => (S?.room.playing && ws ? { game: S.room.game, me: S.room.me, view: S.view, goal: goalOf(), busy: !!$('dialog[open], .slam, .busy, #over, .award') || !!S.room.players.find(p => p.id === S.room.me)?.stand } : { busy: true }) });

/* ---------- room ---------- */
function render() {
  wantStage();
  const { room, view } = S, key = room.playing ? room.game + room.code : 'lobby', isHost = room.host === room.me;
  setPlace(room.game, room.playing); if (room.playing && !document.body.classList.contains('ingame')) sfx(['monopoly', 'karinderya', 'bahala', 'kuyog', 'perya', 'golf', 'linis', 'kariton', 'bayanihan', 'casa'].includes(room.game) ? 'arrive' : 'shuffle');
  document.body.classList.toggle('ingame', room.playing);
  bar.hidden = false; const focus = document.activeElement?.dataset?.send;
  bar.classList.remove('missing'); bar.innerHTML = `<button id="invite" title="Copy invite link">Room <b>${room.code}</b> <span>Invite</span></button>
    <div class="who">${room.players.map(p => `<span class="${p.online ? '' : 'off'}" title="${esc(p.name)}${p.online ? '' : ' (offline)'}">${pip(p.id)}</span>`).join('')}${room.players.length > 3 ? `<b class="rest">+${room.players.length - 2}</b>` : ''}</div>
    <span id="clock" role="timer" hidden></span><button id="react" aria-label="Send a reaction">😊</button><button id="how" aria-label="How to play" title="How to play">?</button><button id="menu" aria-label="Menu">☰</button>`;
  $('#invite').onclick = invite; drawPill(); if ($('.gonebox', sheetEl)) goneSheet();
  $('#react').onclick = () => sheet(`<div class="reacts">${['😂', '😭', '😡', '😘', '🎉', '👀'].map(e => sbtn(e, { t: 'react', e }, '', 'data-close')).join('')}</div>`);
  $('#menu').onclick = () => sheet(`<h2>Room ${room.code}</h2><div class="stack">
    ${room.players.map(p => `<div class="row">${pip(p.id)}<span>${esc(p.name)}${p.id === room.host ? ' (host)' : ''}${p.stand ? ', a bot plays' : p.online ? '' : ', offline'}</span>${isHost && canStand(room, view, p) ? sbtn('Use a bot', { t: 'stand', pid: p.id }, 'small', `data-close aria-label="Let a bot play for ${esc(p.name)}"`) : ''}${isHost && p.id !== room.me ? sbtn('Remove', { t: 'remove', pid: p.id }, 'small', 'data-close data-confirm="Remove this player? Their cards or properties go back."') : ''}</div>`).join('')}
    ${room.players.find(p => p.id === room.me)?.stand ? sbtn('Take over from the bot', { t: 'back' }, 'primary', 'data-close') : ''}
    ${room.purse ? titaBtn('tita') : ''}<button id="rulesbtn" class="primary">How to play ${gameNow().name}</button>
    ${isHost && room.playing ? sbtn('End game, back to lobby', { t: 'lobby' }, '', 'data-close data-confirm="End this game for everyone?"') : ''}
    ${isHost && room.game === 'casa' && view && !view.winner ? sbtn('Close the house for tonight', { t: 'act', a: { type: 'close' } }, '', 'data-close') : ''}<button id="inv2">Invite somebody</button><button id="snd">Sound and music</button>${room.playing && ['golf', 'linis', 'kariton'].includes(room.game) ? camSlider() : ''}<button id="hintsw" aria-pressed="${hints.on()}">${hints.on() ? 'Turn hints off' : 'Turn hints on'}</button><button id="dress">Change character</button><button id="acct">${store.get('session') ? 'Achievements and account' : 'Sign in or create an account'}</button>
    ${webgl ? '' : '<!-- no 3D on this device -->'}<button id="simple" ${webgl ? '' : 'hidden'}>${simple() ? 'Switch to the 3D table' : 'Switch to the simple view'}</button>
    ${sbtn('Leave room', { t: 'leave' }, 'danger', 'data-close data-confirm="Leave this room? You give up your seat."')}<button data-close>Close</button></div>`).querySelector('#simple').onclick = () => { const was = simple(); store.set('keep3d', was ? '1' : ''); tired = false; store.set('simple-view', was ? '' : '1'); screenKey = ''; stageAsked = !!Stage; closeSheet(); render(); };
  if ($('#menu')) { const open = $('#menu').onclick; $('#menu').onclick = () => { open(); $('#snd', sheetEl).onclick = () => { closeSheet(); scrollTo(0, 0); showSound(); }; $('#rulesbtn', sheetEl).onclick = openRules; const t = $('#tita', sheetEl); if (t) t.onclick = () => openTita(purse()); $('#inv2', sheetEl).onclick = () => { closeSheet(); invite(); }; $('#hintsw', sheetEl).onclick = () => { const on = !hints.on(); hints.set(on); closeSheet(); toast(on ? 'Hints are on' : 'Hints are off'); }; $('#dress', sheetEl).onclick = openMaker; $('#acct', sheetEl).onclick = openAccount; }; }

  $('#how').onclick = openRules;
  if (key !== screenKey) { if (!room.playing) renew(); closeSheet(); screenKey = key; screen = room.playing ? screens[room.game].mount(app, { me: room.me, redraw: () => S?.view && render() }) : null; }
  const waitingOn = view && (view.winner || (view.ask?.includes(room.me) ? room.me : view.ask?.[0]) || view.turn);
  if (screen) screen(view); else renderLobby(room, isHost);
  const deep = !!view && !!$('.s3d'); document.body.classList.toggle('in3d', deep); scene(view ? '' : room.game); ground(view ? (deep ? '#120d10' : TABLE) : THEMES[room.game].color);
  bar.style.borderBottom = view && screens[room.game].ending ? '' : view ? `6px solid ${player(waitingOn).color}` : ''; // a thin strip shows whose move it is

  let over = $('#over'); const busy = !!$('.busy', app); // a game that is still showing what happened: the ending waits
  if (view?.winner && !busy) {
    if (!over) { sfx('win'); over = document.createElement('div'); over.id = 'over'; app.append(over); }
    const end = screens[room.game].ending?.(view, room); // a co-op game ends for everyone
    const html = `${end ? `<h2><span data-fit="300">${end.title}</span><b>${end.sub}</b></h2><p class="endnote">${end.note}</p>` : `<h2><span data-fit="300">${name(view.winner)}</span><b>${view.winner === room.me ? 'win' : 'wins'}</b></h2>`}
      ${nextBox(room, isHost)}`; if (over.shown !== html) { over.shown = html; over.innerHTML = html; const got = payBox(room, calm.matches); if (got) $('.againbox', over).before(got); fitText(over); } // unchanged: a finger that is on a button right now keeps it
  } else over?.remove();

  const mine = !!view && !view.winner && (view.ask || [view.turn]).includes(room.me);
  document.title = mine && !busy ? `Your turn! · ${TITLE}` : TITLE;
  if (mine && !busy && !wasMyTurn) { navigator.vibrate?.(60); sfx('turn'); }
  wasMyTurn = mine && !busy; tick(); cue.check(); hints.check?.(); if (focus) [...document.querySelectorAll('[data-send]')].find(b => b.dataset.send === focus || (focus.includes('"again"') && b.dataset.send.includes('"again"')))?.focus({ preventScroll: true });
}
// "Again!" is for everybody: it starts by itself when all who are there have pressed it. The host can also start without them, or pick another game.
const TICK = '<svg viewBox="0 0 16 16" aria-hidden="true"><path d="M2 8.5l4 4 8-9" fill="none" stroke="currentColor" stroke-width="3"/></svg>';
function nextBox(room, isHost) {
  const a = again(room), out = a.people.filter(p => !p.in).length;
  return `<div class="againbox">${a.alone ? '' : `<ul class="inwho ${a.people.length > 4 ? 'many' : ''}">${a.people.map(p => `<li class="${p.in ? '' : 'no'}">${pip(p.id)}<span>${name(p.id)}</span>${p.in ? TICK : ''}<i class="vh">${p.in ? 'wants to play again' : 'not yet'}</i></li>`).join('')}</ul><p role="status">${esc(againLine(a))}</p>`}
    <div class="btns">${sbtn('Again!', { t: 'again', on: !a.mine }, a.mine ? '' : 'primary', a.alone ? '' : `aria-pressed="${a.mine}"`)}${isHost ? `${!a.alone && out ? sbtn('Start now', { t: 'start' }) : ''}${sbtn('Pick another game', { t: 'lobby' })}` : ''}</div></div>`;
}
// Somebody dropped out: a steady note where the invite button is, with the time until a bot plays for them. A tap on it lets everybody choose.
const since = () => performance.now() - (S?.at || 0);
function drawPill() {
  const p = S && pill(S.room, S.view, since()), el = $('#gone'), inv = $('#invite'); if (!inv) return; bar.classList.toggle('missing', !!p); inv.hidden = !!p; if (!p) { el?.remove(); return; }
  const key = [p.mine, p.top, p.more].join(); let b = el; if (!b || b.dataset.key !== key) { b?.remove(); b = document.createElement('button'); b.id = 'gone'; b.dataset.key = key; b.className = p.mine ? 'me' : ''; b.title = p.mine ? 'Play yourself again' : 'What now?'; b.innerHTML = `<span><b>${esc(p.top)}</b><small></small></span>${p.more ? `<em>+${p.more}</em>` : ''}`; b.onclick = () => (p.mine ? send({ t: 'back' }) : goneSheet()); inv.after(b); if (!el) hints.away(); }
  $('small', b).textContent = p.low;
}
function goneSheet() {
  const list = S ? missing(S.room, S.view, since()) : [], open = $('.gonebox', sheetEl); if (!list.length) { if (open) closeSheet(); return; }
  const key = list.map(m => m.id + m.is + m.online).join(); if (open?.dataset.key === key) return;
  const say = m => (m.is === 'bot' ? (m.online ? `A bot plays for ${esc(m.name)} until their next move.` : `A bot plays for ${esc(m.name)} until they are back.`) : m.is === 'wait' ? `You are all waiting for ${esc(m.name)}.` : `A bot plays for them in <span data-left="${m.id}">${mmss(m.left)}</span>.`), now = m => sbtn('Let a bot play now', { t: 'stand', pid: m.id }, 'primary', 'data-close'), hold = m => !canWait(S.room) ? '' : sbtn(`Wait for ${esc(m.name)}`, { t: 'wait', pid: m.id }, '', 'data-close');
  sheet(`<h2>${list.length > 1 ? 'Some players are missing' : list[0].is === 'bot' ? `A bot plays for ${esc(list[0].name)}` : `${esc(list[0].name)} is away`}</h2><div class="stack gonebox" data-key="${key}">${list.map(m => `<div>${list.length > 1 ? `<b>${pip(m.id)} ${esc(m.name)}</b>` : ''}<p>${say(m)}</p>${m.is === 'bot' ? (m.online ? '' : hold(m)) : m.is === 'wait' ? now(m) : `<div class="two">${now(m)}${hold(m)}</div>`}</div>`).join('')}</div><p>Their seat stays theirs. They can come back with the same link.</p><button data-close>Close</button>`);
}
// The move timer: yours if you have to move, otherwise the shortest one.
function tick() {
  drawPill(); for (const el of sheetEl.querySelectorAll('[data-left]')) { const m = missing(S?.room, S?.view, since()).find(m => m.id === el.dataset.left); if (m?.left !== undefined) el.textContent = mmss(m.left); }
  const el = $('#clock'), all = S?.room.clocks || {}; if (!el || !S) return; const ms = all[S.room.me] ?? Math.min(...Object.values(all)), left = Math.max(0, Math.ceil((ms - (performance.now() - S.at)) / 1000));
  el.hidden = !Number.isFinite(ms) || !!S.view?.winner; el.textContent = left >= 60 ? `${Math.floor(left / 60)}:${String(left % 60).padStart(2, '0')}` : left; el.classList.toggle('low', left <= 5 && all[S.room.me] !== undefined);
}
setInterval(tick, 250);
async function invite() {
  const url = `${away ? location.origin : S.publicUrl || location.origin}/#${S.room.code}`; // on the fixed address: always that one
  if (navigator.share && matchMedia('(pointer:coarse)').matches) { try { await navigator.share({ title: TITLE, text: `Join my room ${S.room.code}`, url }); } catch {} return; }
  try { await navigator.clipboard.writeText(url); toast('Invite link copied'); }
  catch { sheet(`<h2>Invite link</h2><input readonly value="${url}" onfocus="this.select()"><button data-close>Close</button>`); }
}
let crew = null, lastPick = ''; // the group photo is kept between redraws
function photo(room) {
  if (!crew || (crew.api && !crew.api.live)) { crew = { el: document.createElement('div'), api: null }; crew.el.className = 'photo'; }
  const players = room.players.map(p => ({ ...p, note: [p.id === room.me ? 'you' : '', p.bot ? 'bot' : '', p.online ? '' : 'away', p.wins ? `${p.wins} win${p.wins > 1 ? 's' : ''}` : ''].filter(Boolean).join(', ') })), c = crew; c.players = players; c.outfit = room.game === 'karinderya' ? 'aloha' : '';
  if (c.api) c.api.set(players, c.outfit);
  else {
    c.el.innerHTML = `<div class="flatcrew">${players.map(p => `<div class="plate" style="--c:${p.color}">${pip(p.id)}<b>${esc(p.name)}</b><small>${p.note}</small></div>`).join('')}</div>`;
    if (!simple() && !c.asked) { c.asked = true; import('./table/lineup.js').then(m => { if (!c.el.isConnected) { crew = null; return; } c.el.innerHTML = ''; c.api = m.createLineup(c.el); c.api.set(c.players, c.outfit); }).catch(e => console.error('No group photo:', e)); }
  }
  return c.el;
}
// Presets on top, then one row per rule: a switch, a number or a few choices. A rule with a `tile` is shown by the game's own lobby() instead.
function rules(g, room, isHost) {
  const off = isHost ? '' : 'disabled', now = room.options, shut = (o, x) => !!room.closed?.[o.id]?.includes(x), set = (o, v) => ({ t: 'option', id: o.id, on: v }), plain = g.options.filter(o => !['timer', 'speed', 'way'].includes(o.id)), fits = p => plain.every(o => now[o.id] === (p.set[o.id] ?? o.on)), chosen = g.presets.find(fits);
  const row = o => { const v = now[o.id], text = `<span><b>${o.name}</b>${o.text}</span>`;
    if (o.pick) return `<div class="rule wide">${text}<div class="seg">${o.pick.map(([x, l]) => sbtn(l, set(o, x), shut(o, x) ? 'shut' : '', `aria-pressed="${x === v}" ${shut(o, x) ? 'disabled title="Still closed"' : off}`)).join('')}</div></div>`;
    if (o.max) { const by = o.step || 1; return `<div class="rule">${text}<div class="step">${sbtn('−', set(o, v - by), '', `aria-label="Less: ${o.name}" ${v <= o.min ? 'disabled' : off}`)}<output>${v}${o.unit ? `<small>${o.unit}</small>` : ''}</output>${sbtn('+', set(o, v + by), '', `aria-label="More: ${o.name}" ${v >= o.max ? 'disabled' : off}`)}</div></div>`; }
    return `<label class="rule">${text}<input type="checkbox" data-opt="${o.id}" ${v ? 'checked' : ''} ${off}></label>`; };
  return `<div class="rules"><div class="rtop"><h2>Game options</h2><div class="seg">${g.presets.map(p => sbtn(p.name, { t: 'preset', name: p.name }, '', `aria-pressed="${p === chosen}" ${off}`)).join('')}${chosen ? '' : '<span class="own">Custom</span>'}</div></div><div class="rlist">${g.options.filter(o => !o.tile && (!o.when || now[o.when[0]] === o.when[1])).map(row).join('')}</div></div>`;
}
function renderLobby(room, isHost) {
  const g = S.catalog.find(x => x.id === room.game), n = room.players.length;
  const bots = room.players.filter(p => p.bot), short = n < g.min ? `Waiting for ${g.min - n} more player${g.min - n > 1 ? 's' : ''}` : n > g.max ? `Too many players for ${g.name}` : '';
  app.innerHTML = `<section class="lobby ${lastPick !== g.id ? 'fresh' : ''}">
    <div class="show">${wonk(THEMES[g.id].title)}</div><div class="crewbox"></div>
    <div class="side"><button class="invite2" aria-label="Room ${room.code}. Send the invite link"><span class="code">${[...room.code].map(c => `<i>${c}</i>`).join('')}</span><span>${n < 2 ? 'Send this link to someone' : 'Invite someone else'}</span></button>
    <div class="go"><p>${g.blurb} ${g.min} to ${g.max} players.</p>${isHost ? sbtn(short || 'Start the game', { t: 'start' }, 'primary', short ? 'disabled' : '') : `<p class="wait">${short || `Waiting for ${name(room.host)} to start`}</p>`}
      ${isHost ? `<div class="bots">${sbtn('+ Add a bot', { t: 'addbot' }, '', n >= g.max ? 'disabled' : '')}${bots.length ? sbtn(`Remove ${esc(bots.at(-1).name)}`, { t: 'remove', pid: bots.at(-1).id }) : ''}</div>` : ''}${bots.length ? '<small>Achievements only count in games without bots.</small>' : ''}<button class="rulesb">How to play</button></div></div>
    ${rules(g, room, isHost)}<div class="more">${screens[g.id].lobby?.(room) || ''}</div>
    <div class="picks"><h2>${isHost ? 'Pick a game' : `${name(room.host)} is picking a game`}</h2><div class="games">${S.catalog.map(x => `<button class="poster" aria-label="${x.name}" aria-pressed="${x.id === g.id}" style="background:${THEMES[x.id].color}" data-send='${JSON.stringify({ t: 'pick', game: x.id })}' ${isHost ? '' : 'disabled'}>${paint(x.id)}${wonk(THEMES[x.id].title, 'span')}</button>`).join('')}</div></div></section>`;
  lastPick = g.id; $('.crewbox').append(photo(room)); { const go = $('.go'); go.style.setProperty('--h', go.offsetHeight + 'px'); } $('.invite2').onclick = invite; $('.rulesb').onclick = openRules; render.purse = () => { const l = $('.lobby'); if (l) l.append(titaStall(purse())); }; render.purse();
  for (const c of app.querySelectorAll('[data-opt]')) c.onchange = () => send({ t: 'option', id: c.dataset.opt, on: c.checked });
}
firstLook(); connect();
