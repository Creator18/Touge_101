// How you drive, learnt from how you drive (design/driving/156-drives-like-you.md). It never copies key presses: it
// measures a dozen habits, each as a share of what this car can do on this road, and auto drive's own planner is
// then set to them (autobrain.js, opt.style). Everything that keeps it from hitting things stays as it is; a habit
// can make it slower, earlier or wider than plain auto drive, never quicker or closer.
//
//   const me = createStyleLearner(saved);          // saved: me.save()'s object, or nothing
//   me.step(dt, { s, input, metres, lat, course, agents, can, mu, hands })   every frame; hands: a person is driving
//   me.save(), me.reset(), me.bends (clean ones), me.view() (for the menu)
//   styleFor(me.save(), { calmer }) -> the brain's style knobs, or null (nothing learnt yet: plain auto drive)
import { HALF } from '../world/track.js';

const clamp = (x, a, b) => Math.max(a, Math.min(b, x)), G = 9.81;
const wrapA = (a) => Math.atan2(Math.sin(a), Math.cos(a));
const pct = (l, p) => { const a = [...l].sort((x, y) => x - y); return a[Math.min(a.length - 1, Math.floor(p * a.length))]; };
export const PHYSICS = 1;     // raise when tyres, brakes or grip change: old habits then count for a quarter
export const LEAST = 10;      // clean bends before any of it is used
const HALF_LIFE = 150;        // bends after which an old one counts half
const BEND = 1 / 250, OUT = 1 / 300, TIGHT = 1 / 90, CLEAR = 200; // CLEAR: m ahead without a car (the brain's calmM)
const CLASS = [45, 90];       // m of radius: hairpins, tight bends, sweepers

// Each habit: what auto drive does by itself, and how many events that is worth against yours (k).
//   own: measured with this learner on plain auto drive (style-lab.js, own()).
export const HABITS = {
  corner0: { own: 0.96, k: 8 }, corner1: { own: 0.79, k: 8 }, corner2: { own: 0.69, k: 8 }, // sideways g in the bend ÷ what the car holds
  brake: { own: 0.73, k: 8 },    // g on the brakes ÷ what the car can do
  lift: { own: 0.18, k: 10 },   // share of the slowing for a bend done with no pedal
  pick: { own: 0.24, k: 10 },    // how far round the bend the throttle is back on (0 its start, 1 its end)
  cutL: { own: 0.44, k: 6 }, cutR: { own: 0.35, k: 6 }, // where it is at the tightest point: 1 the inside edge, -1 the outside
  home: { own: 0.01, k: 6 },       // where it sits on a straight, clear road: 1 the left edge, 0 the middle
  pace: { own: 0.99, k: 6 },    // throttle on a straight, clear road
  follow: { own: 1, k: 6 },     // s left to the car it follows
  nerve: { own: 2.9, k: 10 },     // s in hand to a car coming, at the closest, in a pass
  drift: { own: 0.34, k: 8 },    // share of the tight bends drifted
  angle: { own: 0.31, k: 5 },    // rad of slide in those
  entry: { own: 1.04, k: 5 },    // g the bend asks for at the speed the slide starts at
};

export function createStyleLearner(saved = null) {
  let H = {}, bends = 0, moved = false;
  const load = (d) => { H = {}; bends = 0; if (!d?.habits) return; const f = d.physics === PHYSICS ? 1 : 0.25; bends = (d.bends ?? 0) * f; for (const k in HABITS) { const q = d.habits[k]; if (q && q.every(Number.isFinite)) H[k] = [q[0] * f, q[1] * f, q[2] * f]; } };
  load(saved);
  const fade = 0.5 ** (1 / HALF_LIFE);
  const put = (k, v) => { if (!Number.isFinite(v)) return; const q = (H[k] ??= [0, 0, 0]); q[0] = q[0] * fade + 1; q[1] = q[1] * fade + v; q[2] = q[2] * fade + v * v; moved = true; }; // [events, sum, sum of squares]

  let t = 0, next = 0, dirty = 3, gas = 0, bend = null, run = null, straight = null, tail = null, pass = new Map(), was = 0, flat = 0, side = 0, went = 0, seed = null;
  const kAt = (c, m) => wrapA(c.at(m + 8, 0).heading - c.at(m - 8, 0).heading) / 16;
  const fresh = () => ({ top: 0, lift: 0, brk: 0, g: [], brkT: 0, clean: true, free: true });
  const drop = () => { bend = straight = tail = null; run = fresh(); pass.clear(); };

  function endBend() {
    const b = bend; bend = null;
    const r = run; run = fresh();
    if (!b || !b.clean || !r.clean || b.m1 - b.m0 < 20 || b.n < 6) return;
    bends = bends * fade + 1;
    const R = 1 / Math.abs(b.k), slid = b.slideT > 0.4;
    if (b.alone && b.lat.length > 5 && !slid) put(`corner${R < CLASS[0] ? 0 : R < CLASS[1] ? 1 : 2}`, pct(b.lat, 0.9));
    if (r.free && r.lift + r.brk > 2) { put('lift', r.lift / (r.lift + r.brk)); if (r.brkT > 0.3) put('brake', pct(r.g, 0.8)); }
    if (b.alone && !slid && b.on != null) put('pick', clamp((b.on - b.m0) / (b.m1 - b.m0), 0, 1));
    if (b.free && !slid) put(b.k > 0 ? 'cutL' : 'cutR', (Math.sign(b.k) * b.at) / HALF);
    if (b.free && Math.abs(b.k) > TIGHT) { put('drift', slid ? 1 : 0); if (slid) { put('angle', pct(b.beta, 0.9)); put('entry', b.entry); } }
  }

  return {
    get bends() { return bends; }, get moved() { const m = moved; moved = false; return m; },
    step(dt, { s, input, metres: m, lat, course, agents = [], can, mu = 1, hands }) {
      t += dt; gas += ((input?.throttle ?? 0) - gas) * Math.min(1, dt / 0.15);
      if (course.seed !== seed) { seed = course.seed; drop(); }
      if (!hands) { dirty = t + 3; drop(); return; }
      if (s.hit > 0) { dirty = t + 3; drop(); return; }
      if (t < next) return;
      const step = Math.min(0.2, t - next + 1 / 30); next = t + 1 / 30;
      const v = s.vel.length(), h = course.at(m, 0).heading, off = wrapA(s.heading - h), beta = Math.atan2(s.slip, Math.max(0.5, Math.abs(s.speed)));
      if (Math.abs(beta) > 1.05 || Math.abs(off) > 1.2 || s.gear < 0 || Math.abs(lat) > HALF + 1.5) { dirty = t + 3; drop(); return; } // (a spin, the wrong way round, reversing, off the road: no habit of anyone's)
      if (t < dirty || v < 30 / 3.6) { drop(); was = v; side = 0; went = Math.atan2(s.vel.x, s.vel.y); return; }
      run ??= fresh();
      const holds = 1.05 * can.lat * mu * G, stops = 1.19 * can.brk * mu * G, brake = input?.brake ?? 0;
      let free = true, alone = true, ahead = null, onc = Infinity;
      for (const a of agents) { const d = a.m - m; if (d > -25 && d < CLEAR) free = false; if (a.vm > -0.5) { if (d > 0 && d < 60) { alone = false; if (Math.abs(a.lat - lat) < 1.5 && (!ahead || d < ahead.d)) ahead = { d, vm: a.vm }; } } else if (d > 0) onc = Math.min(onc, d / Math.max(1, v - a.vm)); }

      // slowing for the bend: what of it with the foot off everything, what on the brake
      const dv = was - v; was = v;
      flat = gas > 0.8 && !bend ? flat + step : 0; if (flat > 0.6) run = fresh(); // (back up to speed: what follows is for the next bend)
      if (!alone) run.free = false;
      if (bend?.slow !== false && dv > 0) { if (brake > 0.05) run.brk += dv; else if (gas < 0.2) run.lift += dv; }
      if (brake > 0.05) { run.brkT += step; run.g.push(clamp(dv / step, 0, 20) / stops); }

      // (how fast the way it travels turns, not the nose: a flick of the tail is not cornering)
      const way = Math.atan2(s.vel.x, s.vel.y); side += ((v * wrapA(way - went)) / step - side) * Math.min(1, step / 0.2); went = way;
      const k = kAt(course, m), K = Math.abs(k);
      if (bend && (K < OUT || k * bend.k < 0)) { bend.m1 = m; endBend(); }
      if (!bend && K > BEND) bend = { m0: m, m1: m, k, at: lat, n: 0, lat: [], beta: [], slideT: 0, entry: 0, low: v, on: gas > 0.5 ? m : null, slow: true, clean: true, free: true, alone: true };
      if (bend) {
        const b = bend;
        b.n++; if (K > Math.abs(b.k)) { b.k = k; b.at = lat; }
        if (Math.abs(beta) < 0.17) b.lat.push(Math.abs(side) / holds);
        else { if (!b.slideT) { let q = K; for (let d = 8; d <= 40; d += 8) q = Math.max(q, Math.abs(kAt(course, m + d))); b.entry = (v * v * q) / (G * mu); } b.slideT += step; b.beta.push(Math.abs(beta)); }
        if (v < b.low - 0.05) { b.low = v; b.on = null; }
        if (b.on == null && gas > 0.5) { b.on = m; b.slow = false; }
        if (!free) b.free = false; if (!alone) b.alone = false;
      }
      // a straight, clear road: where on it, and how flat out
      const line = K < 1 / 400 && Math.abs(kAt(course, m + 40)) < 1 / 400 && Math.abs(kAt(course, m + 90)) < 1 / 300 && free && Math.abs(beta) < 0.1;
      if (line) { straight ??= { m, lat: 0, gas: 0, n: 0 }; straight.lat += lat; straight.gas += input?.throttle ?? 0; straight.n++; }
      if (straight && (!line || m - straight.m > 150)) { if (m - straight.m > 50) { put('home', straight.lat / straight.n / HALF); put('pace', straight.gas / straight.n); } straight = null; }
      // behind someone for a while, not closing: how close
      if (ahead && Math.abs(v - ahead.vm) < 3 && v > 5) { tail ??= { t: 0, l: [] }; tail.t += step; tail.l.push((ahead.d - 4.4) / v); if (tail.t > 6) { put('follow', pct(tail.l, 0.5)); tail = null; } }
      else { if (tail?.t > 3) put('follow', pct(tail.l, 0.5)); tail = null; }
      // a pass with someone coming: how much time was left
      for (const a of agents) { if (a.vm < 1) continue; const d = a.m - m, id = a.id ?? a, p = pass.get(id); if (d > 0 && d < 40) { const q = p ?? { least: Infinity }; if (lat < 0.6) q.least = Math.min(q.least, onc); pass.set(id, q); } else if (d < -5 && p) { if (p.least < 8) put('nerve', p.least); pass.delete(id); } else if (d > 60) pass.delete(id); }
    },
    save: () => ({ v: 1, physics: PHYSICS, bends: +bends.toFixed(2), habits: Object.fromEntries(Object.entries(H).map(([k, q]) => [k, q.map((x) => +x.toFixed(4))])) }),
    load, reset() { H = {}; bends = 0; moved = true; drop(); },
    view: () => habitsOf({ bends, habits: H }),
  };
}

// Each habit: yours (mean), how many times seen, how much it counts, and what auto drive is to do.
export function habitsOf(d) {
  const out = {};
  const all = [0, 1, 2].reduce((a, i) => { const q = d.habits[`corner${i}`]; return q ? [a[0] + q[0], a[1] + (q[1] - HABITS[`corner${i}`].own * q[0])] : a; }, [0, 0]);
  const ready = d.bends >= LEAST;
  for (const k in HABITS) {
    const { own, k: worth } = HABITS[k], q = d.habits[k], n = q?.[0] ?? 0, mean = n > 0 ? q[1] / n : null;
    // (a kind of bend hardly met leans on how you take the others)
    const lean = k.startsWith('corner') && all[0] > 0 ? own + (all[1] / all[0]) * (all[0] / (all[0] + worth)) : own;
    const c = n / (n + worth);
    out[k] = { yours: mean, n, sure: ready ? c : 0, use: ready ? (n > 0 ? c * mean + (1 - c) * lean : lean) : own };
  }
  return out;
}

// What the brain has to be told so that the habit comes out (style-lab.js, curves(); [told, came out]).
// (measured 2026-12-29: GT86, dry, 12 to 24 stretches of a minute each; smoothed so that more told is never less done)
export const CURVES = {
  corner0: [[0.4, 0.61], [0.55, 0.77], [0.7, 0.84], [0.85, 0.92], [1, 0.96]],
  corner1: [[0.4, 0.52], [0.55, 0.65], [0.7, 0.7], [0.85, 0.74], [1, 0.79]],
  corner2: [[0.4, 0.44], [0.55, 0.55], [0.7, 0.62], [0.85, 0.67], [1, 0.69]],
  brake: [[0.4, 0.37], [0.55, 0.47], [0.7, 0.56], [0.85, 0.66], [1, 0.73]],
  lift: [[0, 0.18], [0.2, 0.42], [0.4, 0.68], [0.6, 0.83], [0.9, 0.91]],
  pick: [[0, 0.24], [0.3, 0.3], [0.5, 0.355], [0.7, 0.413], [0.9, 0.45]],
  pace: [[0.45, 0.45], [0.6, 0.6], [0.75, 0.75], [0.9, 0.9], [1, 0.99]],
  drift: [[0, 0.085], [0.25, 0.13], [0.5, 0.28], [1, 0.34]],
  nerve: [[0, 2.95], [0.5, 3.36], [1, 4.32]],
  entry: [[0.7, 0.63], [0.8, 0.71], [0.9, 0.89], [1, 1.04]],
};
const back = (k, want) => {
  const l = CURVES[k]; if (!l) return want;
  const up = l.at(-1)[1] > l[0][1] ? l : [...l].reverse();
  if (want <= up[0][1]) return up[0][0]; if (want >= up.at(-1)[1]) return up.at(-1)[0];
  for (let i = 1; i < up.length; i++) if (want <= up[i][1]) { const [a, x] = up[i - 1], [b, y] = up[i]; return y > x ? a + ((b - a) * (want - x)) / (y - x) : b; }
};
export const PLAIN = { corner: [1, 1, 1], brake: 1, lift: 0, pick: 0, cutL: 0, cutR: 0, home: 0, pull: 0, gas: 1, follow: 0, oncT: 0, drift: 1, beta: 1, aD: 1 };

export function styleFor(d, { calmer = 0 } = {}) {
  if (!d?.habits || d.bends < LEAST) return null;
  const h = habitsOf(d), line = Math.min(h.cutL.sure, h.cutR.sure, h.home.sure);
  const calm = 1 - 0.15 * calmer;
  return {
    corner: [0, 1, 2].map((i) => clamp(back(`corner${i}`, h[`corner${i}`].use) * calm, 0.4, 1)),
    brake: clamp(back('brake', h.brake.use) * calm, 0.4, 1),
    lift: clamp(back('lift', h.lift.use), 0, 0.9), pick: clamp(back('pick', h.pick.use), 0, 0.9),
    cutL: clamp(h.cutL.yours ?? 0, -0.75, 0.75), cutR: clamp(h.cutR.yours ?? 0, -0.75, 0.75), home: clamp(h.home.yours ?? 0, -0.6, 0.6), pull: line,
    gas: clamp(back('pace', h.pace.use) * calm, 0.45, 1), follow: h.follow.sure > 0 ? clamp(h.follow.yours, 0, 2.5) * h.follow.sure : 0, oncT: h.nerve.sure > 0 ? clamp(back('nerve', h.nerve.use), 0, 1) : 0,
    drift: clamp(back('drift', h.drift.use), 0, 1), beta: 1, /* (the angle asked for hardly moves the angle that comes: measured, not used) */ aD: clamp(back('entry', h.entry.use), 0.7, 1),
  };
}
