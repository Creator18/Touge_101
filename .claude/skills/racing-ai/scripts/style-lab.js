// Style lab: what auto drive's own habits come out as, how each setting moves them, and whether a driver's habits
// come back out of an auto drive set to them (src/driving/style.js; design/driving/156-drives-like-you.md).
//   const S = await import('/.claude/skills/racing-ai/scripts/style-lab.js?v=1');
//   S.go('own') | S.go('curves') | S.go('known') | S.go('same') | S.go('safe');   poll S.state (evals stop at 30 s)
import * as L from './traffic-lab.js';
import * as Style from '/src/driving/style.js';

export const state = { done: true };
const FROMS = [...Array(12)].map((_, i) => i * 1300 + 200);
const LEARN = [...Array(10)].map((_, i) => i * 1900 + 200), HELD = [...Array(10)].map((_, i) => i * 1900 + 22000); // (no road in common)
const gap = () => new Promise((r) => setTimeout(r));

// The habits an auto drive with this style shows over some stretches.
export async function habits(style, { froms = FROMS, scenario = 'open', seconds = 60, carId, seeds = [1], opts = {}, grip } = {}) {
  const me = Style.createStyleLearner(), tot = { contacts: 0, barrierS: 0, lost: 0, drifts: 0, resets: 0, kmh: 0, n: 0 };
  for (const from of froms) for (const seed of seeds) {
    me.step(0.001, { hands: false, course: {} }); // (each stretch on its own)
    let warm = 0;
    const r = await L.run({ scenario, from, seed, seconds, carId, grip, opts: { ...opts, style }, watch: (dt, o) => { warm += dt; me.step(dt, { ...o, hands: warm > 5 }); } });
    for (const k of ['contacts', 'barrierS', 'lost', 'drifts', 'resets']) tot[k] += r[k]; tot.kmh += r.avgKmh; tot.n++;
    await gap();
  }
  tot.kmh = Math.round(tot.kmh / tot.n);
  return { d: me.save(), tot, mean: Object.fromEntries(Object.entries(me.save().habits).map(([k, q]) => [k, +(q[1] / q[0]).toFixed(3)])), n: Object.fromEntries(Object.entries(me.save().habits).map(([k, q]) => [k, Math.round(q[0])])) };
}
const P = () => structuredClone(Style.PLAIN);
export const SWEEP = {
  corner: [0.4, 0.55, 0.7, 0.85, 1].map((v) => [v, { ...P(), drift: 0, corner: [v, v, v] }]),
  brake: [0.4, 0.55, 0.7, 0.85, 1].map((v) => [v, { ...P(), drift: 0, brake: v }]),
  lift: [0, 0.2, 0.4, 0.6, 0.9].map((v) => [v, { ...P(), drift: 0, lift: v }]),
  pick: [0, 0.3, 0.5, 0.7, 0.9].map((v) => [v, { ...P(), drift: 0, pick: v }]),
  gas: [0.45, 0.6, 0.75, 0.9, 1].map((v) => [v, { ...P(), drift: 0, gas: v }]),
  drift: [0, 0.25, 0.5, 0.75, 1].map((v) => [v, { ...P(), drift: v }]),
  beta: [0.55, 0.7, 0.85, 1].map((v) => [v, { ...P(), beta: v }]),
  oncT: [0, 0.5, 1, 1.5].map((v) => [v, { ...P(), oncT: v }]),
  follow: [0, 1, 1.5, 2.5].map((v) => [v, { ...P(), follow: v }]), // (oncT with scenario: 'medium', follow with 'queue')
  aD: [0.7, 0.8, 0.9, 1].map((v) => [v, { ...P(), aD: v }]),
};
const job = (f) => { state.done = false; state.err = null; f().catch((e) => { state.err = String(e.stack); }).finally(() => { state.done = true; }); };
export function go(what, o = {}) {
  job(async () => {
    if (what === 'own') { state.own = await habits(null, o); state.traffic = await habits(null, { ...o, scenario: 'medium', seeds: [1, 2] }); }
    if (what === 'curves') { state.curves = {}; for (const k of o.keys ?? Object.keys(SWEEP)) { state.curves[k] = []; for (const [v, st] of SWEEP[k]) { const h = await habits(st, o); state.curves[k].push([v, h.mean, h.tot]); } } }
    // plain settings must drive exactly as no style at all
    if (what === 'same') { const a = [], b = []; for (const [l, style] of [[a, null], [b, P()]]) for (const scenario of ['open', 'high']) await L.run({ scenario, from: 1500, seconds: 40, opts: { style }, watch: (dt, q) => l.push(q.input.throttle, q.input.brake, q.input.steer, q.metres) }); state.same = { n: a.length, differ: a.filter((x, i) => x !== b[i]).length }; }
    // is it as safe as plain auto drive? the same traffic for each
    if (what === 'safe') { state.safe = {}; for (const [name, style] of Object.entries({ plain: null, ...(o.drivers ?? { ...DRIVERS, extreme: EXTREME }) })) { const T = state.safe[name] = {};
      const one = async (key, q) => { const r = await L.run({ ...q, opts: { style } }), t = (T[key] ??= { n: 0, kmh: 0, contacts: 0, backs: 0, stopped: 0, wall: 0, lost: 0 }); t.n++; t.kmh += r.avgKmh; t.contacts += r.contacts; t.backs += r.resets; t.stopped += r.stoppedS; t.wall += r.barrierS; t.lost += r.lost; await gap(); };
      for (const from of [0, 1500, 3000, 4500, 6000, 7500]) {
        for (const seed of [1, 2, 3, 4, 5, 6]) for (const scenario of ['medium', 'high']) await one(scenario, { scenario, from, seed });
        for (const scenario of ['slow', 'convoy', 'wreck', 'wreckOncoming', 'blocked', 'oncoming']) await one('scripted', { scenario, from });
        for (const grip of [0.76, 0.6]) await one('grip ' + grip, { scenario: 'open', from, grip });
        for (const carId of ['suzuki-carry-truck', 'ferrari-daytona-sp3', 'koenigsegg-jesko', 'toyota-ae86']) await one(carId, { scenario: 'open', from, carId });
      }
      for (const t of Object.values(T)) { t.kmh = Math.round(t.kmh / t.n); t.stopped = Math.round(t.stopped); t.wall = +t.wall.toFixed(1); } } }
    // a made-up driver plays the player; is what was learnt from it driven the same way?
    if (what === 'known') { state.known = []; for (const [name, st] of Object.entries(o.drivers ?? DRIVERS)) { const him = await habits(st, { ...o, froms: LEARN }), copy = Style.styleFor(him.d), it = await habits(copy, { ...o, froms: HELD }), held = await habits(st, { ...o, froms: HELD }), plain = await habits(null, { ...o, froms: HELD });
      state.known.push({ name, bends: him.d.bends, copy, held: held.mean, it: it.mean, plain: plain.mean, far: [distance(held.d, it.d), distance(held.d, plain.d)], tot: it.tot, was: plain.tot }); } }
  });
  return 'running';
}
export const EXTREME = { ...P(), corner: [0.4, 0.4, 0.4], brake: 0.4, lift: 0.9, pick: 0.9, cutL: -0.75, cutR: -0.75, home: 0.6, pull: 1, gas: 0.45, follow: 2.5, oncT: 1, drift: 0, aD: 0.7 }; // (every range at its far end)
export const DRIVERS = {
  gentle: { ...P(), corner: [0.6, 0.6, 0.6], brake: 0.6, lift: 0.6, pick: 0.6, cutL: -0.1, cutR: -0.4, home: 0.4, pull: 1, gas: 0.8, drift: 0.1 },
  lifter: { ...P(), corner: [0.8, 0.8, 0.8], lift: 0.8, cutL: 0.2, cutR: -0.4, home: 0.4, pull: 1, drift: 0.5 },
  late: { ...P(), brake: 1, pick: 0.6, home: 0, cutL: 0.4, cutR: 0.4, pull: 1, drift: 0, gas: 0.9 },
};
// How far apart two drivers are: each habit's difference over its usual spread from bend to bend, then the average.
export function distance(a, b, keys = Object.keys(Style.HABITS)) {
  const l = [];
  for (const k of keys) { const p = a.habits[k], q = b.habits[k]; if (!(p?.[0] > 3 && q?.[0] > 3)) continue; const m = (x) => x[1] / x[0], s = (x) => Math.max(0, x[2] / x[0] - m(x) ** 2), sd = Math.max(0.05, Math.sqrt((s(p) + s(q)) / 2)); l.push(Math.min(3, Math.abs(m(p) - m(q)) / sd)); }
  return +(l.reduce((x, y) => x + y, 0) / l.length).toFixed(3);
}
