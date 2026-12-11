// Trains the race driver's racecraft (brain-a.js CRAFT: how it plans its line around the other car) in headless duels:
//   const T = await import('./src/race/train.js');
//   await T.trainCraft(viewer, './src/race/brain-a.js', { iters: 30 })   -> best CRAFT, its score
//
// Practice against slower traffic: the same driver in the car ahead, driving well inside
// its grip (so chances to pass come up), starting a little up the road. A pass
// scores, sooner is better; every contact costs, a penalised one (the attacker's fault)
// costs most; scraping the barriers costs too. One run against an equal car checks
// that it doesn't force moves when there's no chance. Simple hill-climb from the
// current values: keep a change if the score over all runs goes up.
import { duel } from './race.js';

const RANGE = {
  look: [30, 140], sep: [2.15, 3.2], close: [0.1, 4], pad: [0.3, 4], follow: [1, 10], kFollow: [0.5, 1.4],
  edge: [0.95, 1.8], hyst: [0, 0.4], accel: [0.25, 0.7], stray: [0.5, 2], move: [0.4, 2], hold: [0.2, 3], span: [0.3, 3], near: [0.3, 2], bend: [0.08, 0.6],
};
const SLOW = { aLat: 0.85, aLo: 0.88, aHi: 0.85, aBrk: 0.85 }; // the car ahead, driving well inside the grip it has
const RUNS = [
  { from: 200, gapB: 22, optB: SLOW },
  { from: 1800, gapB: 15, optB: SLOW, laneA: -1.5, laneB: 1 },
  { from: 3400, gapB: 30, optB: { aLat: 0.92, aLo: 0.96, aHi: 0.92, aBrk: 0.92 } },
  { from: 4600, gapB: 12, optB: {}, equal: true },
  // side by side, as after a rolling start: racing clean wheel to wheel
  { from: 300, gapB: 0, laneA: 2.2, laneB: -2.2, optB: {}, equal: true },
  { from: 2000, gapB: 1, laneA: -2.2, laneB: 2.2, optB: {}, equal: true },
];

export function scoreRun(r, run) {
  let sc = 0;
  if (!run.equal) sc += r.passT != null ? 100 + Math.max(0, 60 - r.passT) : Math.max(-60, r.gap);
  sc -= 25 * r.contacts + 120 * (r.penA.n + r.penB.n);
  sc -= 15 * (r.barrierA + r.barrierB) + 150 * r.resets;
  return sc;
}

export async function evaluate(V, url, craft, { seconds = 60 } = {}) {
  let total = 0;
  const detail = [];
  for (const run of RUNS) {
    const r = await duel(V, url, { seconds, from: run.from, gapB: run.gapB, laneA: run.laneA ?? 0, laneB: run.laneB ?? 0, optA: { craft }, optB: { ...run.optB, craft } });
    const sc = scoreRun(r, run);
    total += sc;
    detail.push({ from: run.from, passT: r.passT && +r.passT.toFixed(1), gap: r.gap, contacts: r.contacts, pens: r.penA.n + r.penB.n, barrier: +(r.barrierA + r.barrierB).toFixed(1), sc: Math.round(sc) });
    await new Promise((ok) => setTimeout(ok, 0));
  }
  return { total, detail };
}

export async function trainCraft(V, url, { iters = 30, start = null, seed = 7, onStep = null } = {}) {
  const mod = await import(new URL(url, location.href).href + `?v=${Date.now()}`);
  let rnd = seed;
  const rand = () => ((rnd = (rnd * 16807) % 2147483647) / 2147483647);
  const gauss = () => Math.sqrt(-2 * Math.log(rand() + 1e-9)) * Math.cos(2 * Math.PI * rand());
  let best = { ...(start ?? mod.CRAFT) };
  let bestEval = await evaluate(V, url, best);
  const history = [{ i: 0, score: Math.round(bestEval.total) }];
  onStep?.(0, bestEval, best);
  for (let i = 1; i <= iters; i++) {
    const cand = { ...best };
    // change two or three settings at a time, by up to about a fifth of their range
    const keys = Object.keys(RANGE).filter(() => rand() < 0.3);
    if (!keys.length) keys.push(Object.keys(RANGE)[Math.floor(rand() * Object.keys(RANGE).length)]);
    for (const k of keys) {
      const [lo, hi] = RANGE[k];
      cand[k] = +Math.min(hi, Math.max(lo, cand[k] + gauss() * 0.2 * (hi - lo))).toFixed(3);
    }
    const ev = await evaluate(V, url, cand);
    if (ev.total > bestEval.total) { best = cand; bestEval = ev; }
    history.push({ i, score: Math.round(ev.total), kept: ev === bestEval });
    onStep?.(i, bestEval, best);
  }
  return { craft: best, score: Math.round(bestEval.total), detail: bestEval.detail, history };
}
