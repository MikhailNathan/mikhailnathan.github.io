/* Tita Barya's loans. The server and the page count with this same file, so what the page promises is what happens. No page needed here, so tests can read it.
 * A loan counts in hundredths of a cap, so small interest is not lost; what somebody pays is always whole caps.
 * A "day" is a day on which you finished a match. Nothing ever grows while you are away.
 * All that is ever added to a loan (interest and late fees together) stops at what was borrowed. The Philippine SEC has the same limit for small loans. */
export const TRUST = 40, TERMS = [5, 10, 20], LATE = 5, FLAT = 20, FLATTERM = 5;
export const LEVELS = [{ from: 0, most: 50, rate: 4, name: 'We need to talk' }, { from: 30, most: 100, rate: 3, name: 'Getting to know you' }, { from: 60, most: 200, rate: 2, name: 'Good payer' }, { from: 80, most: 300, rate: 1, name: 'Like family' }];
export const levelOf = trust => LEVELS.findLast(l => trust >= l.from) || LEVELS[0];
export const KINDS = { simple: 'Simple interest', compound: 'Compound interest', flat: '5-6' };
const need = (ok, msg) => { if (!ok) throw new Error(msg); }, up = c => Math.ceil(Math.round(c * 1e6) / 1e8), clamp = v => Math.max(0, Math.min(100, v));
export const owes = l => (l ? up(l.base + l.extra) : 0);
export const sound = l => !!l && typeof l === 'object' && Object.hasOwn(KINDS, l.kind) && ['got', 'rate', 'term', 'day', 'base', 'extra', 'charged', 'late', 'paid'].every(k => Number.isFinite(l[k]) && l[k] >= 0);
const charge = (l, c) => { c = Math.max(0, Math.min(c, l.got * 100 - l.charged)); l.extra += c; l.charged += c; }; // never more than what was borrowed

export function make(kind, got, term, trust) {
  const at = levelOf(trust); need(Object.hasOwn(KINDS, kind), 'Tita does not know that kind of loan'); need(Number.isInteger(got) && got >= 10 && got % 10 === 0, 'Pick an amount'); need(got <= at.most, `Tita lends you ${at.most} at most for now`); need(kind === 'flat' || TERMS.includes(term), 'Pick how long');
  const l = { kind, got, rate: kind === 'flat' ? FLAT : at.rate, term: kind === 'flat' ? FLATTERM : term, day: 0, base: got * 100, extra: 0, charged: 0, late: 0, paid: 0 }; if (kind === 'flat') charge(l, got * FLAT); return l;
}
// One more day on which you played.
export function grow(l) {
  l.day++; if (l.kind === 'simple') charge(l, l.base * l.rate / 100); else if (l.kind === 'compound') charge(l, (l.base + l.extra) * l.rate / 100);
  if (l.day > l.term) { l.late++; charge(l, l.got * LATE); return true; } return false;
}
export function give(l, n) { // n whole caps. The interest goes first, then what was borrowed. Returns what was really taken
  n = Math.min(n, owes(l)); let c = n * 100; const x = Math.min(c, l.extra); l.extra -= x; c -= x; l.base = Math.max(0, l.base - c); l.paid += n; return n;
}
/* ---------- the same on a wallet: { have, loan, trust, done } ---------- */
export function borrow(w, { kind, got, term }) { need(!w.loan, 'First pay back what you have now. One loan at a time'); w.loan = make(kind, got, term, w.trust); w.have += got; }
export function newDay(w) { if (grow(w.loan)) w.trust = clamp(w.trust - 6); }
export function pay(w, n) {
  need(w.loan, 'You owe Tita nothing'); need(Number.isInteger(n) && n > 0, 'Pick how much'); n = Math.min(n, owes(w.loan)); need(n <= w.have, 'You do not have that many tansan'); w.have -= give(w.loan, n); if (owes(w.loan)) return null;
  const l = w.loan, plus = l.late ? 2 : l.day ? 10 : 0; w.loan = null; w.done++; w.trust = clamp(w.trust + plus); return { paid: l.paid, got: l.got, late: l.late, plus }; // paid back the same day: nothing gained, nothing lost
}
export const least = l => Math.max(1, Math.ceil(owes(l) / Math.max(1, l.term - l.day))); // paying this every day ends it in time
/* What it costs in the end, from here. how: 'now' everything at once, 'bit' a part on every day, 'end' all of it on the last day, 'late' five days too late, 'more' five days from now, for a loan that is late already */
export function forecast(loan, how) {
  const l = { ...loan }; if (how === 'now') give(l, owes(l));
  if (how === 'bit') { if (l.day >= l.term) give(l, owes(l)); for (let i = 0; i < 60 && owes(l); i++) { grow(l); give(l, Math.min(owes(l), Math.max(1, Math.ceil(owes(l) / Math.max(1, l.term - l.day + 1))))); } }
  if (how === 'end' || how === 'late') { const to = l.term + (how === 'late' ? 5 : 0); while (l.day < to) grow(l); give(l, owes(l)); }
  if (how === 'more') { for (let i = 0; i < 5; i++) grow(l); give(l, owes(l)); }
  return { total: l.paid, extra: l.paid - l.got, days: l.day };
}
export const show = l => ({ ...l, owes: owes(l), least: least(l), left: Math.max(0, l.term - l.day) });

/* ---------- lessons: a few sentences and one question. Facts about real loans were checked on Dec 30, 2026; the sources stand with them ---------- */
const SEC = ['SEC Memorandum Circular 14, 2025, in the Daily Tribune', 'https://tribune.net.ph/2025/12/11/regulator-cuts-rates-on-small-loans'], FIVE = ['Going beyond 5-6, Philippine Daily Inquirer', 'https://business.inquirer.net/516839/going-beyond-5-6'];
export const LESSONS = [
  { id: 'interest', name: 'What is interest?', text: ['Interest is the price of using somebody else\'s money.', 'Borrow 100 at 3% a day, keep it 5 days, and you give back 115. The 15 is the price.'], ask: 'You borrow 100 and pay back 115. What did it cost you?', pick: ['15', '100', '115'], ok: 0 },
  { id: 'total', name: 'Look at the total', text: ['A small number for each day sounds cheap. "Only 3!"', 'So always ask one thing first: how much do I pay back in total? Then ask yourself if the thing is worth that much.'], ask: 'Which one is cheaper for 100?', pick: ['7 a day for 20 days', '125 all together'], ok: 1 },
  { id: 'compound', name: 'Interest on interest', text: ['Simple interest counts only on what you borrowed. Compound interest also counts on the interest that is already there.', '100 at 3% a day: after 5 days it is 115 or 116. After 20 days it is 160 or 181. Time makes the difference.'], ask: 'When does compound interest hurt most?', pick: ['When you pay back quickly', 'When you wait a long time'], ok: 1 },
  { id: 'least', name: 'A little or everything', text: ['Paying a little each time keeps you on time, but what is left keeps costing you.', 'Pay more than the least when you can. With simple or compound interest, every tansan you pay early saves you something.'], ask: 'You have enough to pay everything today. What is cheapest?', pick: ['Pay everything today', 'Pay a little every day'], ok: 0 },
  { id: 'late', name: 'Late is expensive', text: ['Late means a fee on top of the interest, and people trust you less.', 'If you see that you can\'t make it, say so before the day, not after. Many lenders would rather change the plan than chase you.'], ask: 'You can\'t pay on time. What is the best first step?', pick: ['Hide from Tita', 'Talk to Tita before the day', 'Borrow somewhere else to pay Tita'], ok: 1 },
  { id: 'trust', name: 'Trust is worth money', text: ['Pay on time and Tita lends you more, for less. Real lenders do that too: they look at how you paid before.', 'It grows slowly and it falls fast.'], ask: 'What makes your trust grow here?', pick: ['Borrowing as much as you can', 'Paying back on time'], ok: 1 },
  { id: 'flat', name: 'Why 5-6 is expensive', text: ['"5-6" means: borrow 5, pay back 6. That is 20%, often for only a short time.', 'And it is 20% of everything, even when you already paid back half, or pay early. That is why it costs more than it sounds.'], ask: 'You borrow 500 the 5-6 way. What do you pay back?', pick: ['520', '560', '600'], ok: 2, from: FIVE },
  { id: 'limits', name: 'Real limits', text: ['In the Philippines, lending companies have limits for small loans, up to 10,000 pesos and 4 months. Since April 2026: 6% interest a month at most, 12% a month with all fees.', 'And everything on top together may never be more than what you borrowed. Tita has that rule too.'], ask: 'You borrowed 1,000 pesos from such a company. What is the most it may ever add on top?', pick: ['1,000', '5,000', 'As much as it likes'], ok: 0, from: SEC },
];
export function learn(w, id, k) { const x = LESSONS.find(x => x.id === id); need(x, 'No such lesson'); if (x.ok !== k) return { ok: false }; const first = !w.learned.includes(id); if (first) w.learned.push(id); return { ok: true, first }; }
