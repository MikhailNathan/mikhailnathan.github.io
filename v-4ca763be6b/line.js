/* Is the line to the game still alive? A phone can lose it without anybody saying so. When it has been quiet, the page asks, and any answer will do.
 * No answer for `limit` ms: lost(). The browser stops the clocks of a page nobody looks at, so time that went by while asleep never counts as silence: then it asks again first. */
export const QUIET = 3000, LIMIT = 7000, QUICK = 5000, FIRST = 20000, BEAT = 1000; // FIRST: on a new line the first answer is a big one, and a slow phone needs time for it
export function createLine({ ask, lost, now = () => Date.now() }) {
  let on = false, fresh = false, out = 0, got = 0, asked = 0, limit = LIMIT, last = 0;
  const question = ms => { asked = out = now(); limit = fresh ? FIRST : ms; ask(); };
  return {
    opened() { on = fresh = true; asked = 0; out = got = last = now(); }, closed() { on = false; asked = 0; },
    heard() { got = now(); asked = 0; fresh = false; }, sent() { out = now(); },
    pressed() { if (on && !asked) question(LIMIT); }, // somebody waits for an answer now
    wake() { if (on) { last = now(); question(QUICK); } }, // back on the screen: find out quickly
    beat() { // every second
      const t = now(), slept = t - last > BEAT * 3; last = t; if (!on) return; if (slept) { question(QUICK); return; }
      if (asked) { if (t - asked > limit) { on = false; asked = 0; lost(); } else if (t - out >= QUIET) { out = t; ask(); } } // keep talking while the answer is on its way: the other side listens too
      else if (t - out >= QUIET || t - got >= QUIET) question(LIMIT);
    },
  };
}
