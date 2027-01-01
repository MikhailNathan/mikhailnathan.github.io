// The owner's page: give tansan to somebody in the room, or to an account by its name. Only the owner's account gets the button, and the server checks it again every time (give() in server.js).
import { $, esc, send, sheet, toast, friends } from './app.js';
import { cap, caps } from './tansan.js';
const AMOUNTS = [[100, '#c8402f'], [500, '#2f6fb0'], [1000, '#2f8a58'], [5000, '#d08a1e']], MOST = 1e6;
let done = null, wait = 0; // done: what to do with the answer, while one is on its way
const end = (m, bad) => { clearTimeout(wait); const f = done; done = null; f?.(m, bad); };
export const onGave = (m, bad) => { if (done) end(m, bad); else if (m) toast(`${m.name} got ${caps(m.n)} tansan`); };

export function openGive() {
  let who = friends()[0]?.id || '', n = 500; const people = friends();
  const el = sheet(`<div class="give"><h2>Give tansan</h2>
    ${people.length ? `<h3>Who gets it?</h3><div class="gwho">${people.map(p => `<button type="button" data-who="${esc(p.id)}" style="--c:${esc(p.color || '#889')}"><i></i>${esc(p.name)}</button>`).join('')}<button type="button" data-who="">Someone else</button></div>` : ''}
    <label class="gname">Name of their account<input id="gname" maxlength="14" autocomplete="off" autocapitalize="off" spellcheck="false"></label>
    <h3>How many?</h3><div class="gmany">${AMOUNTS.map(([k, c]) => `<button type="button" data-n="${k}">${cap(c)}${caps(k)}</button>`).join('')}</div>
    <label>Or another number<input id="gnum" inputmode="numeric" maxlength="9" autocomplete="off"></label>
    <p class="gsay" role="status"></p><div class="stack"><button type="button" class="primary" id="ggo"></button><button type="button" data-close>Close</button></div></div>`);
  const say = (t, bad) => { const p = $('.gsay', el); if (p) { p.textContent = t; p.classList.toggle('bad', !!bad); } }, user = () => $('#gname', el).value.trim();
  const draw = () => {
    for (const b of el.querySelectorAll('[data-who]')) b.setAttribute('aria-pressed', b.dataset.who === who); for (const b of el.querySelectorAll('[data-n]')) b.setAttribute('aria-pressed', +b.dataset.n === n); $('.gname', el).hidden = !!who;
    const to = who ? people.find(p => p.id === who).name : user(), ok = to && Number.isInteger(n) && n > 0 && n <= MOST, go = $('#ggo', el); go.disabled = !ok || !!done; go.textContent = done ? 'Giving...' : !to ? 'Pick who gets it' : !ok ? `A number from 1 to ${caps(MOST)}` : `Give ${caps(n)} to ${to}`;
  };
  $('.give', el).onclick = e => { const b = e.target.closest('[data-who], [data-n]'); if (!b) return; if (b.dataset.n) { n = +b.dataset.n; $('#gnum', el).value = ''; } else who = b.dataset.who; say(''); draw(); if (b.dataset.who === '') $('#gname', el).focus(); };
  $('#gname', el).oninput = () => { say(''); draw(); }; $('#gnum', el).oninput = e => { const t = e.target.value.replace(/[,\s]/g, ''); n = /^\d+$/.test(t) ? +t : t ? NaN : 500; say(''); draw(); };
  $('#ggo', el).onclick = () => {
    if (done) return; done = (m, bad) => { if (!$('.give', el)) { if (m) toast(`${m.name} got ${caps(m.n)} tansan`); return; } say(m ? `${m.name} got ${caps(m.n)} tansan.` : bad, !m); draw(); };
    wait = setTimeout(() => end(null, 'No answer yet. Check their history before you try again.'), 6000); send({ t: 'give', n, ...(who ? { pid: who } : { user: user() }) }); say(''); draw();
  };
  draw();
}
