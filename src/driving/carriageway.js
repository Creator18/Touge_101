// The road as a driver going up it has it (item 165 on): on an ordinary road all of it, the other lane being there to use when it is clear; on a
// parted one (world/lanes.js) our own side of the middle barrier, all its lanes. The drivers' brains (autobrain.js, race/brain-a.js) plan across
// `room` either side of `mid`, so on a freeway they take the quickest way through all three lanes, and the barrier is an edge like any other.
//
//   const way = createWay(course);
//   way.mid(m), way.room(m)     m left of the centre line where the middle of our part lies; how far it goes either side of that
//   way.at(m, lane)             { x, z, heading } measured from that middle
//   way.own(m)                  m left of the centre line: where to be with nothing to pass
//   way.mine(m, lat)            is a car there in our part (or could it come into it)?
import { HALF } from '../world/track.js';

const OWN = 1.8, INTO = 110, OUT = 90; // (INTO: m before the barrier's nose over which it moves across to its own side)
const smooth = (t) => { t = Math.min(1, Math.max(0, t)); return t * t * (3 - 2 * t); };

export function createWay(course) {
  const seen = new Map(), none = { mid: 0, room: HALF, parted: false };
  const read = (i) => {
    let c = seen.get(i); if (c) return c;
    const m = i * 2, w = course.wide?.(m); c = none;
    if (w) {
      const left = w.edge + 0.245, own = w.in - 0.1, f = m < w.n0 ? smooth(1 - (w.n0 - 6 - m) / INTO) : m > w.n1 ? smooth(1 - (m - w.n1 - 6) / OUT) : 1, right = -left + (own + left) * f;
      c = { mid: (left + right) / 2, room: (left - right) / 2, parted: f > 0.98 };
    }
    if (seen.size > 6000) seen.clear();
    seen.set(i, c); return c;
  };
  const between = (m, key) => { const i = Math.floor(m / 2), f = m / 2 - i, a = read(i)[key]; return a + (read(i + 1)[key] - a) * f; };
  const mid = (m) => between(m, 'mid'), room = (m) => between(m, 'room');
  return {
    mid, room,
    at(m, lane = 0) { const c = mid(m), p = course.at(m, lane + c); if (c === 0) return p; const lean = Math.atan((mid(m + 3) - mid(m - 3)) / 6); return { ...p, heading: p.heading + lean }; },
    own: (m) => { const c = mid(m); return c > OWN ? c : OWN; },
    mine: (m, lat) => { const c = read(Math.round(m / 2)); return !c.parted || lat > 0; },
  };
}
