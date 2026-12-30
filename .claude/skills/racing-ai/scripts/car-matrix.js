// Auto drive in every car with the garage's parts, on every road: one line per build (design/driving/159-auto-drive-every-car.md).
//   const M = await import('/.claude/skills/racing-ai/scripts/car-matrix.js?v=1');
//   M.start({ rows: ['stock wet', 'max wet'], froms: [3000] });  // runs in the background: each run ~0.4 s
//   M.job.done && M.table()          (M.job.res: every run; M.worst('max wet', 'spinS'))
import { run } from './traffic-lab.js?v=60';
import { CARS } from '/src/driving/specs.js';
import { MODELS } from '/src/cars/cars.js';

const best = (id, list, pick) => { const C = CARS[id], p = {}; for (const k of list) { const v = pick[k]; p[k] = v; } if (list.includes('engine')) p.engine = 'e' + (C.engines.length - 1); if (list.includes('diff') && !C.diffs.includes('twoway')) delete p.diff; return p; };
const ALL = { tyreGrade: 'slick', diff: 'twoway', brakes: 'race', weight: 'stripped', final: 'short' };
export const ROWS = {
  'stock open': { sc: 'open' }, 'stock dry': {},
  'max dry': { parts: ['engine', 'tyreGrade', 'diff', 'brakes', 'weight', 'final'] },
  'engine dry': { parts: ['engine'] }, 'twoway dry': { parts: ['diff', 'final'] },
  'stock wet': { env: { wet: 1 } },
  'max wet': { parts: ['engine', 'tyreGrade', 'diff', 'weight'], over: { tyreGrade: 'semi' }, env: { wet: 1 } },
  'slick wet': { parts: ['engine', 'tyreGrade', 'brakes', 'diff'], env: { wet: 1 } },
  'stock snow': { env: { snow: 0.6, winter: true } },
  'max snow': { parts: ['engine', 'diff'], env: { snow: 0.6, winter: true } },
};
export const job = { done: true, res: [] };
export async function start({ rows = Object.keys(ROWS), froms = [3000], seconds = 60, cars = MODELS.map((m) => m.id), seed = 1, opts, autodrive } = {}) {
  Object.assign(job, { done: false, err: null, res: [], t0: performance.now() });
  try {
    for (const row of rows) for (const from of froms) for (const carId of cars) {
      const R = ROWS[row], parts = R.parts ? best(carId, R.parts, { ...ALL, ...R.over }) : {};
      const S = await run({ scenario: R.sc ?? 'slow', from, seconds, seed, carId, parts, ...(R.env ?? {}), ...(opts ? { opts } : {}), ...(autodrive ? { autodrive } : {}) });
      const { log, ...rest } = S; job.res.push({ row, from, carId, ...rest });
      await new Promise((r) => setTimeout(r));
    }
  } catch (e) { job.err = String(e.stack || e); }
  job.done = true; job.secs = (performance.now() - job.t0) / 1000;
}
const lost = (r) => r.drift?.lost ?? r.lost ?? 0;
export function table() {
  return [...new Set(job.res.map((r) => r.row))].map((row) => {
    const a = job.res.filter((r) => r.row === row), sum = (f) => a.reduce((t, r) => t + (f(r) || 0), 0);
    return `${row.padEnd(11)} n${a.length} ${(sum((r) => r.avgKmh) / a.length).toFixed(1)}km/h contacts ${sum((r) => r.contacts)} barrier ${sum((r) => r.barrierS).toFixed(1)} spin ${sum((r) => r.spinS).toFixed(1)} backed ${sum((r) => r.resets)} lost ${sum(lost)} corners ${sum((r) => r.drift?.cornersDrifted ?? r.cornersDrifted)}/${sum((r) => r.drift?.corners ?? r.corners)}`;
  });
}
export const worst = (row, key = 'spinS', n = 8) => job.res.filter((r) => r.row === row).sort((a, b) => b[key] - a[key]).slice(0, n).map((r) => `${r.carId}@${r.from} ${key} ${(+r[key]).toFixed(1)} bar ${r.barrierS.toFixed(1)} ${r.avgKmh.toFixed?.(0) ?? r.avgKmh}`);
// What led to a car's first spin (or first touch of the barrier: what = 'HIT'): the pedals, wheels and brain every 0.2 s.
//   await M.why('max wet', 'mercedes-sls', 3000)
export async function why(row, carId, from = 3000, { what = 'spin', before = 4, after = 0.4, seconds = 60, opts, autodrive } = {}) {
  const R = ROWS[row], L = []; let t = 0, n = 0, at = null;
  const S = await run({ scenario: R.sc ?? 'slow', from, seconds, seed: 1, carId, parts: R.parts ? best(carId, R.parts, { ...ALL, ...R.over }) : {}, ...(R.env ?? {}), ...(opts ? { opts } : {}), ...(autodrive ? { autodrive } : {}), trace: 1 / 60, watch: (dt, { s, input: i, lat, limits }) => {
    t += dt; const b = Math.atan2(s.slip, Math.max(0.5, Math.abs(s.speed))) * 57.3;
    if (at == null && t > 1 && (what === 'HIT' ? s.hit > 0 : Math.abs(b) > 45)) at = t;
    if (n++ % 12 === 0) L.push([t, `${t.toFixed(1)} v${s.vel.length() * 3.6 | 0} g${s.gear} rpm${s.rpm | 0} u${s.wheelSpeeds.map((x) => x * 3.6 | 0).join('/')} t${i.throttle.toFixed(2)} b${i.brake.toFixed(2)}${i.handbrake ? ' HB' : ''} st${i.steer.toFixed(2)} lat${lat.toFixed(1)} β${b.toFixed(0)} r${s.yaw.toFixed(2)}`]);
  } });
  if (at == null) return ['none'];
  const dbg = (t) => S.log.find((l) => parseFloat(l) >= t - 0.06 && /grip|entry|hold|exit|recover/.test(l))?.match(/(grip|entry|hold|exit|recover).*/)?.[0] ?? '';
  return L.filter(([t]) => t > at - before && t < at + after).map(([t, x]) => `${x} | ${dbg(t)}`);
}
