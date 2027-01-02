// Your character, your account and your achievements. The server decides what is unlocked.
import { $, esc, store, send, sheet, closeSheet, toast, simple, myLook } from './app.js';
import { openGive } from './admin.js';
import { ANIMALS, HATS, GLASSES, NECKS, OUTFITS, TRADITION, necksFor, COLORS, LOCKED, HINTS, cleanLook } from './shared/looks.js';

let me = null, joining = false, home = null, after = null; // after: where somebody was who went to sign in, to bring them back there
const look = () => cleanLook(myLook(), me?.hats || []);
const pick = a => a[Math.floor(Math.random() * a.length)];
const preview = async (host, l, opts) => { if (simple()) return null; try { const m = await import('./table/avatar.js'); if (!host?.isConnected) return null; const p = m.createPreview(host, opts); p.set(shown(l)); return p; } catch (e) { console.error('No preview:', e); return null; } };
const shown = l => ({ ...l, jacket: l.jacket || '#2f5f9e' });
export const firstLook = () => store.get('look') || store.set('look', JSON.stringify(cleanLook({ animal: pick(Object.keys(ANIMALS)), hat: pick(['none', 'fedora', 'cap', 'beret', 'beanie', 'salakot']), jacket: pick(COLORS), hatColor: pick(COLORS) })));

export function showMe() { // on the home page
  const b = $('#acct'); if (b) b.textContent = me ? `Signed in as ${me.user}` : 'Sign in';
  const host = $('#me3d'); if (!host) return;
  if (host.firstChild && home) home.then(p => p?.set(shown(look()))); else if (!host.dataset.on) { host.dataset.on = 1; home = preview(host, look(), { wide: true }); }
}
export function onAccount(m) {
  if (m.session) store.set('session', m.session); else if (!m.me) store.set('session', '');
  const signedIn = !!m.session; me = m.me; if (me?.look) store.set('look', JSON.stringify(me.look));
  showMe(); if (signedIn) { closeSheet(); toast(`Hi ${me.user}, your progress is saved from now on`); const go = after; after = null; go?.(me); } else if ($('.acct')) openAccount();
}
export function award(list) {
  for (const a of list) { award.q = (award.q || Promise.resolve()).then(() => new Promise(done => { const d = document.createElement('div'); d.className = 'award'; d.setAttribute('role', 'status'); d.innerHTML = `<b>★ ${esc(a.name)}</b>${esc(a.text)}${a.hat ? ` You unlocked a hat: ${esc(HATS[a.hat])}.` : ''}`; document.body.append(d); setTimeout(() => { d.remove(); done(); }, 4500); })); }
}

export function openMaker() {
  let l = look(), view = null, tab = 'Animal'; const mine = me?.hats || [];
  const el = sheet(`<div class="maker"><div class="mview"></div><div class="mtabs" role="group" aria-label="What to change">${['Animal', 'Hat', 'Outfit', 'Extras'].map(t => `<button data-tab="${t}">${t}</button>`).join('')}</div><div class="mopts"></div><div class="mdone"><button id="mrand">Random</button><button class="primary" data-close>Done</button></div></div>`);
  const only = (o, keys) => Object.fromEntries(keys.map(k => [k, o[k]]));
  const chips = (key, set, more = () => '') => `<div class="chips">${Object.entries(set).map(([k, v]) => { const locked = key === 'hat' && LOCKED.includes(k) && !mine.includes(k); return `<button data-k="${key}" data-v="${k}" aria-pressed="${l[key] === k}" ${locked ? 'disabled' : ''}>${v.name || v}${locked ? `<small>${HINTS[k]}</small>` : more(k)}</button>`; }).join('')}</div>`;
  const colors = (key, set, label) => `<div class="chips">${set.map((c, i) => c ? `<button class="sw" style="--k:${c}" data-k="${key}" data-v="${c}" aria-pressed="${l[key] === c}" aria-label="${label} ${i + 1}"></button>` : `<button class="sw auto" data-k="${key}" data-v="" aria-pressed="${!l[key]}">My seat colour</button>`).join('')}</div>`;
  function draw() {
    const o = $('.mopts', el), y = o.scrollTop; for (const b of el.querySelectorAll('[data-tab]')) b.setAttribute('aria-pressed', b.dataset.tab === tab);
    o.innerHTML = {
      Animal: `<h3>Animal</h3>${chips('animal', ANIMALS)}<h3>Fur</h3>${colors('fur', ANIMALS[l.animal].furs, 'Fur colour')}`,
      Hat: `<h3>Hat</h3>${chips('hat', HATS)}${['fedora', 'beret', 'cap', 'beanie', 'headband', 'putong', 'cowboy', 'earflap', 'gumamela'].includes(l.hat) ? `<h3>Hat colour</h3>${colors('hatColor', COLORS, 'Hat colour')}` : ''}`,
      Outfit: `<h3>Traditional</h3>${chips('outfit', only(OUTFITS, TRADITION))}<h3>Everyday</h3>${chips('outfit', only(OUTFITS, Object.keys(OUTFITS).filter(k => !TRADITION.includes(k))))}<h3>Outfit colour</h3>${colors('jacket', ['', ...COLORS], 'Outfit colour')}`,
      Extras: `${necksFor(l.outfit).length ? `<h3>Around the neck</h3>${chips('neck', only(NECKS, necksFor(l.outfit)))}` : '<h3>Around the neck</h3><p>This outfit brings its own.</p>'}<h3>Glasses</h3>${chips('glasses', GLASSES)}`,
    }[tab];
    o.scrollTop = y; more(); view?.stand(tab === 'Outfit');
  }
  const more = () => { const o = $('.mopts', el); if (o) o.classList.toggle('below', o.scrollHeight - o.scrollTop - o.clientHeight > 4); }; $('.mopts', el).onscroll = more;
  const sized = new ResizeObserver(more); sized.observe($('.mopts', el));
  const change = n => { l = cleanLook(n, mine); const fits = necksFor(l.outfit); if (fits.length && !fits.includes(l.neck)) l.neck = 'none'; draw(); view?.set(shown(l)); };
  $('.mopts', el).onclick = e => { const b = e.target.closest('[data-k]'); if (!b || b.disabled) return; const { k, v } = b.dataset; change({ ...l, [k]: v }); const again = $(`[data-k="${k}"][data-v="${v}"]`, el); again?.focus({ preventScroll: true }); };
  $('.mtabs', el).onclick = e => { const b = e.target.closest('[data-tab]'); if (!b) return; tab = b.dataset.tab; draw(); $('.mopts', el).scrollTop = 0; };
  $('#mrand', el).onclick = () => { const animal = pick(Object.keys(ANIMALS)); change({ animal, fur: pick(ANIMALS[animal].furs), hat: pick(Object.keys(HATS).filter(h => !LOCKED.includes(h) || mine.includes(h))), hatColor: pick(COLORS), jacket: pick(COLORS), ...(o => ({ outfit: o, neck: pick([...necksFor(o), 'none']) }))(pick(Object.keys(OUTFITS))), glasses: pick([...Object.keys(GLASSES), 'none', 'none']) }); view?.play('cheer'); };
  draw(); preview($('.mview', el), l, { counter: true }).then(p => { view = p; p?.stand(tab === 'Outfit'); });
  el.addEventListener('close', () => { sized.disconnect(); view?.stop(); store.set('look', JSON.stringify(l)); send({ t: 'look', look: l }); showMe(); }, { once: true });
}

export const openForm = (on, then = null) => { joining = on; after = then; openAccount(); }; // straight to the form to make an account, or the one to sign in
export function openAccount(e) {
  if (e instanceof Event) after = null;
  if (me) {
    const got = me.ach.filter(a => a.got).length, order = [...me.ach].sort((a, b) => !!b.got - !!a.got || !!a.hidden - !!b.hidden);
    const el = sheet(`<div class="acct"><h2>${esc(me.user)}</h2><div class="stats"><span><b>${me.stats.played}</b>played</span><span><b>${me.stats.won}</b>won</span><span><b>${got}</b>of ${me.ach.length} achievements</span></div>
      <ul class="achs">${order.map(a => a.hidden && !a.got ? '<li><b>Hidden</b><small>Keep playing to find out.</small></li>' : `<li class="${a.got ? 'got' : ''}"><b>${esc(a.name)}</b><small>${esc(a.text)}${a.hat ? ` Unlocks: ${esc(HATS[a.hat])}.` : ''}</small><em>${a.got ? '' : a.progress ? `${a.progress[0]} of ${a.progress[1]}` : ''}</em></li>`).join('')}</ul>
      ${me.admin ? '<button id="give">Give tansan to a player</button>' : ''}<button id="out">Sign out</button><button data-close class="primary">Close</button></div>`);
    if (me.admin) $('#give', el).onclick = () => openGive();
    $('#out', el).onclick = () => { send({ t: 'logout' }); store.set('session', ''); closeSheet(); };
    return;
  }
  const el = sheet(`<form class="acct"><h2>${joining ? 'Create an account' : 'Sign in'}</h2><p>${joining ? 'Saves your character, wins and achievements, on any device. You can always play without one.' : 'Get your character, wins and achievements back.'}</p>
    <label>Username<input name="user" autocomplete="username" autocapitalize="none" spellcheck="false" minlength="3" maxlength="14" required></label>
    <label>Password<input name="pass" type="password" autocomplete="${joining ? 'new-password' : 'current-password'}" minlength="8" maxlength="100" required></label>
    ${joining ? '<p>At least 8 characters. Use one you don\'t use anywhere else: accounts live on the PC that runs this game, and a forgotten password can\'t be reset.</p>' : ''}
    <div id="acctmsg" role="alert"></div><button class="primary" type="submit">${joining ? 'Create account' : 'Sign in'}</button><button type="button" id="swap">${joining ? 'I already have an account' : 'Create an account instead'}</button><button type="button" data-close>Close</button></form>`);
  $('#swap', el).onclick = () => { joining = !joining; openAccount(); };
  $('form', el).onsubmit = e => { e.preventDefault(); const f = new FormData(e.target); $('#acctmsg').textContent = ''; send({ t: joining ? 'signup' : 'login', user: f.get('user').trim(), pass: f.get('pass'), ...(joining && { look: look() }) }); };
}
