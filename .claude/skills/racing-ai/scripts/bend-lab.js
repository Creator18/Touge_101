// Auto drive bend by bend, by how tight they are: how it takes each one, drifting and on grip (design/driving/173-tight-drifts.md).
//   const B = await import('/.claude/skills/racing-ai/scripts/bend-lab.js?v=1');
//   const rows = await B.bends({ road: 7, style: 'drift', from: 0, seconds: 60, carId, opts });   // one entry per bend driven
//   B.table(rows)      B.trace(…) : what it did through one bend
import { run, addRoad } from './traffic-lab.js?v=173';
import { createWorld } from '/src/world/world.js';

const wrapA = (a) => Math.atan2(Math.sin(a), Math.cos(a));
const roads = {}, lists = {};
const roadOf = (seed, style) => (roads[seed + style] ??= createWorld(seed, { style }));
// Sorted by the widest radius a car can make of it, using the road from edge to edge (a 13 m kink of 30 degrees is nearly
// straight; a hairpin isn't): under 30 m a hairpin.
export const BINS = [[0, 30], [30, 45], [45, 80], [80, 160], [160, 1e9]];
const USE = 6.7; // m of road a car's middle can move across

// Every bend tighter than 90 m between two places: { a, b (m), R (tightest), deg, side }
export function bendsOf(seed, style, m0, m1) {
  const w = roadOf(seed, style), out = []; let c = null;
  for (let m = m0; m < m1; m += 2) {
    const k = wrapA(w.at(m + 4, 0).heading - w.at(m - 4, 0).heading) / 8, K = Math.abs(k);
    if (K > 1 / 90) { if (!c || Math.sign(k) !== c.side) { if (c) out.push(c); c = { a: m, b: m, side: Math.sign(k), k: 0, deg: 0 }; } c.b = m; c.k = Math.max(c.k, K); c.deg += K * 2 * 57.3; }
    else if (c && m - c.b > 6) { out.push(c); c = null; }
  }
  return out.filter((x) => x.deg > 15).map((x) => { const R = (x.b - x.a + 2) / (x.deg / 57.3); return { ...x, R0: 1 / x.k, R: R + USE / (1 - Math.cos(Math.min(180, x.deg) / 2 / 57.3)) }; });
}

export async function bends({ road = 7, style = 'drift', from = 0, seconds = 60, env = '', ...o } = {}) {
  addRoad(`${road}${style}`, roadOf(road, style));
  const list = bendsOf(road, style, from + 40, from + seconds * 45 + 400), got = new Map();
  let i = 0, m = from, t = 0;
  const S = await run({ scenario: 'open', from, seconds, road: `${road}${style}`, ...o, watch: (dt, q) => {
    t += dt; const { s, metres } = q, v = s.vel.length(), b = Math.atan2(s.slip, Math.max(0.5, Math.abs(s.speed))) * 57.3;
    while (i < list.length && metres > list[i].b + 25) i++;
    const B = list[i]; if (!B || metres < B.a - 25) return;
    let g = got.get(B); if (!g) got.set(B, g = { ...B, from, carId: o.carId, road: road + style, env, t: 0, vIn: v * 3.6, vMin: 999, vOut: 0, drift: 0, deep: 0, bMax: 0, hit: 0, spin: 0, wide: -9, in: 9, bend: 0, m0: metres });
    g.t += dt; g.len = metres - g.m0; g.vMin = Math.min(g.vMin, v * 3.6); g.vOut = v * 3.6; const bm = -B.side * b;
    if (metres > B.a - 8 && metres < B.b + 8) { if (bm > 10 && bm < 60 && v > 5) g.drift += dt; g.bend = g.bend + dt; }
    g.bMax = Math.max(g.bMax, bm); if (s.hit > 0) g.hit += dt; if (Math.abs(b) > 75 && v > 3) g.spin += dt;
    g.wide = Math.max(g.wide, -B.side * q.lat); g.in = Math.min(g.in, -B.side * q.lat); g.done = metres > B.b + 15;
  } });
  return [...got.values()].filter((g) => g.done).map((g) => ({ ...g, back: S.resets }));
}

// One line per band of tightness: how many, the share drifted (over 10 degrees for at least half of the bend), time and speed.
export function table(rows) {
  return BINS.map(([a, b]) => {
    const r = rows.filter((x) => x.R >= a && x.R < b), n = r.length; if (!n) return null; const s = (f) => r.reduce((t, x) => t + f(x), 0);
    return `R${a}-${b > 1e8 ? '' : b} n${n} drifted ${Math.round(100 * r.filter((x) => x.drift > 0.5 * x.bend).length / n)}% slide ${Math.round(100 * s((x) => x.drift) / s((x) => x.bend))}% · ${(3.6 * s((x) => x.len) / s((x) => x.t)).toFixed(1)} km/h (in ${Math.round(s((x) => x.vIn) / n)} min ${Math.round(s((x) => x.vMin) / n)} out ${Math.round(s((x) => x.vOut) / n)}) · angle ${Math.round(s((x) => x.bMax) / n)} · hit ${r.filter((x) => x.hit > 0).length} (${s((x) => x.hit).toFixed(1)} s) · spun ${r.filter((x) => x.spin > 0).length}`;
  }).filter(Boolean);
}

// How good a set of runs is, against the same bends on grip (grip: Map of key -> s, from gripTimes()): the tighter the bend the more it
// counts; 1 = slid all the way round in the time grip takes, nothing touched.
export const keyOf = (x) => `${x.carId}|${x.road}|${x.env ?? ''}|${x.a}`;
export function score(rows, grip) {
  let W = 0, S = 0;
  for (const x of rows) {
    if (x.R > 120) continue; const w = x.R < 45 ? 3 : x.R < 80 ? 2 : 1, g = grip.get(keyOf(x)); if (!g) continue;
    S += w * (Math.min(1, x.drift / Math.max(0.3, x.bend) / 0.8) - Math.min(1.5, Math.max(-0.2, x.t / g - 1)) - (x.hit > 0 ? 0.4 + Math.min(1, x.hit) : 0) - (x.spin > 0 ? 2 : 0)); W += w;
  }
  return { S, W };
}
