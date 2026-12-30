import { readMs } from '../shared/read.js';
/* Kuyog: the one line of news at a time. It stays as long as it takes to read; the next one waits until the old one had 1.5 seconds.
 * 'urgent' goes first at once, 'firm' too and nothing takes its place before you had time to read it. No page needed, so the tests can run it. */
const LEAST = 1500, STALE = 6000;
export function createSay(show) {
  let at = -1e9, until = 0, firm = 0, rush = 0, queue = []; // firm, rush: until when a line may not be replaced at all, or not by another urgent one
  const put = (text, now, how) => { at = now; until = now + readMs(text); rush = how === 'urgent' ? now + LEAST : 0; if (how === 'firm') firm = until; show(text); };
  return {
    tell(text, now, how) { if (how === 'firm' || (now >= firm && (how === 'urgent' ? now >= rush : (!queue.length && now >= at + LEAST)))) return put(text, now, how); const n = { text, now, how }; if (how === 'urgent') queue.splice(queue.findLastIndex(q => q.how === 'urgent') + 1, 0, n); else queue.push(n); },
    step(now) { queue = queue.filter(n => now - n.now < STALE); if (queue.length && now >= firm && now >= at + LEAST) { const n = queue.shift(); put(n.text, now, n.how); } else if (until && now >= until) { until = 0; show(''); } }, // news that waited too long is no news any more
  };
}
