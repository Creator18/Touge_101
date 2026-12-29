// How much the picture costs: one ladder of levels, from the full picture down to a slow
// laptop's, and AUTO, which finds the level a machine can hold.
//
//   const quality = createQuality({ gfx, apply, call });
//   quality.level()                     the level in use (LEVELS below)
//   quality.set('auto' | 'high' | 'medium' | 'low')
//   quality.frame(gap, cpu, steady)     each frame: ms since the last one, ms of our own work,
//                                       and whether it may be judged (driving, no race, no loading)
//
// Nothing here changes a shader (that would stall the drive): only sizes, counts and how
// close the haze is. The handling, the traffic and the signs are the same on every level.

export const LEVELS = [
  { name: 'high', ratio: 1.5, samples: 2, shadow: 4096, mirror: 0.4, rings: 1, view: 1 },
  { name: 'high', ratio: 1.25, samples: 2, shadow: 4096, mirror: 0.4, rings: 1, view: 1 },
  { name: 'medium', ratio: 1, samples: 2, shadow: 2048, mirror: 0.25, rings: 0.75, view: 1 },
  { name: 'low', ratio: 1, samples: 0, shadow: 2048, mirror: 0.25, rings: 0.5, view: 0.6 },
  { name: 'low', ratio: 0.85, samples: 0, shadow: 1024, mirror: 0.25, rings: 0.5, view: 0.6 }, // (any fewer and the ink lines break up)
];
const FIXED = { high: 0, medium: 2, low: 3 };
const KEY = 'touge101-auto';

const WINDOW = 90;       // frames judged at a time: the middle one, so a hitch or two doesn't count
const ROOM_MS = 20000;   // this long without trouble before a step up is tried
const REST_MS = 2500;    // after a change, before judging again
const FAIL_MS = 12000;   // a step up that's slow within this long was one too many

export function createQuality({ gfx, apply, call }) {
  let at = 0;                      // AUTO's level
  let gaps = [], own = 0;
  let changed = 0, wentUp = 0, good = 0, bar = -1; // bar: the best level tried and found too much
  let before = null;               // the way down: { at, gap } where it started
  let settled = false;             // (going down didn't help: it isn't the picture, or the screen itself is slow)
  try { const s = JSON.parse(localStorage.getItem(KEY)); if (s?.at > 0 && s.at < LEVELS.length) at = s.at; } catch { /* first time */ }

  const auto = () => gfx.quality === 'auto';
  const level = () => LEVELS[auto() ? at : FIXED[gfx.quality] ?? 0];
  function to(n, now) {
    at = n; changed = now; good = now; gaps = []; own = 0;
    localStorage.setItem(KEY, JSON.stringify({ at }));
    apply();
  }
  function judge(now, budget) {
    gaps.sort((a, b) => a - b);
    const gap = gaps[gaps.length >> 1], late = gaps[Math.floor(gaps.length * 0.95)], cpu = own / gaps.length;
    gaps = []; own = 0;
    if (gap > budget * 1.12) {
      good = now;
      if (settled) return;
      if (wentUp && now - wentUp < FAIL_MS) { bar = at; wentUp = 0; to(at + 1, now); return; }
      if (cpu > gap * 0.8) { settled = true; if (before) to(before.at, now); before = null; return; } // (our own work fills the frame: a smaller picture won't help)
      before ??= { at, gap };
      if (at < LEVELS.length - 1) { to(Math.min(LEVELS.length - 1, at + (gap > budget * 2 ? 2 : 1)), now); return; }
      // At the bottom and still slow. No better than where it started: put the picture back.
      settled = true;
      if (gap > before.gap * 0.95 && before.at < at) to(before.at, now);
      else if (gap > 33) call?.('SLOW HERE · TRY A LOWER FRAME RATE IN SETTINGS');
      before = null;
      return;
    }
    before = null; settled = false;
    if (late > budget * 1.3) good = now;
    else if (at > 0 && at - 1 > bar && now - good > ROOM_MS) { wentUp = now; to(at - 1, now); }
  }

  return {
    level,
    set(q) { gfx.quality = q; if (q === 'auto') { bar = -1; settled = false; before = null; } apply(); },
    frame(gap, cpu, steady, now = performance.now()) {
      if (!auto()) return;
      if (!steady || gap > 250) { gaps = []; own = 0; changed = now; good = now; return; }
      if (now - changed < REST_MS) return;
      gaps.push(gap); own += cpu;
      if (gaps.length >= WINDOW) judge(now, Math.max(1000 / 60, +gfx.fps ? 1000 / +gfx.fps : 0));
    },
  };
}
