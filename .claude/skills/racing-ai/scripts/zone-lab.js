// Zone lab: how auto drive does in every kind of zone, the same measures in each, so that a new zone can be held against the old ones
// (design/driving/176-auto-drive-new-zones.md). Run by batch/batch.mjs, kind "zones".
//   const Z = await import('/.claude/skills/racing-ai/scripts/zone-lab.js'); const L = await Z.list([3, 5]); await Z.one(L[0], { carId, env, density, rnd })
import { createWorld } from '/src/world/world.js';
import { drive } from './wall-lab.js?v=zl';
const wrapA = (a) => Math.atan2(Math.sin(a), Math.cos(a)), worlds = {};
// Every zone on these seeds' roads, at most `each` of a kind from one seed: { seed, zone, a, b }.
export async function list(seeds, { far = 60000, each = 1, only = null } = {}) {
  const out = [];
  for (const seed of seeds) {
    const c = createWorld(seed, { style: 'coast' }), n = {}; let k0 = '', a = 0;
    for (let m = 0; m < far; m += 40) { const r = c.regionAt(m) ?? {}, k = (r.realm ?? 'japan') + ' ' + (r.kind ?? 'open'); if (k !== k0) { if (k0 && m - a > 700 && (n[k0] ??= 0) < each) { n[k0]++; out.push({ seed, zone: k0, a, b: m }); } k0 = k; a = m; } if (m % 4000 === 0) await 0; }
  }
  return only ? out.filter((z) => only.some((o) => z.zone.includes(o))) : out;
}
// The quickest the bends and the brakes allow (a point on the centre line: 0.95 g across, 0.8 g back, 0.35 g on, 50 m/s): the yardstick for the pace.
function yard(c, a, b) {
  const D = 4, n = Math.ceil((b - a) / D), H = [...Array(n + 4)].map((_, i) => c.at(a + (i - 2) * D, 0).heading), v = [], R = [];
  for (let i = 0; i < n; i++) { const k = Math.abs(wrapA(H[i + 4] - H[i])) / (4 * D); R[i] = (wrapA(H[i + 4] - H[i]) < 0 ? -1 : 1) / Math.max(k, 1e-4); v[i] = Math.min(50, Math.sqrt(9.3 / Math.max(k, 1e-4))); }
  for (let i = 1; i < n; i++) v[i] = Math.min(v[i], Math.sqrt(v[i - 1] ** 2 + 2 * 3.4 * D)); for (let i = n - 2; i >= 0; i--) v[i] = Math.min(v[i], Math.sqrt(v[i + 1] ** 2 + 2 * 7.8 * D));
  const bends = []; for (let i = 0; i < n; i++) { if (Math.abs(R[i]) > 130) continue; let j = i; while (j < n && Math.abs(R[j]) <= 130 && R[j] * R[i] > 0) j++; if (j - i >= 5) bends.push({ a: a + i * D, b: a + j * D, R: Math.min(...R.slice(i, j).map(Math.abs)), slid: 0, t: 0, d: 0 }); i = j; }
  return { v, D, bends };
}
export async function one(z, { carId = 'toyota-gt86', parts = null, env = 'dry', density = 'off', rnd = 1, opts = {}, log = 0, autodrive } = {}) {
  const c = worlds[z.seed] ??= createWorld(z.seed, { style: 'coast' }), A = z.a + 40, B = z.b - 20, Y = yard(c, A, B), v0 = Math.min(20, Y.v[3]);
  const t = { time: 0, best: 0, slide: 0, slow: 0 }; let last = A, in_ = null;
  const r = await drive({ seed: z.seed, from: A, seconds: Math.min(150, (B - A) / 9), carId, parts, env, density, rnd, opts, course: c, start: { v: v0 }, log, ...(autodrive ? { autodrive } : {}),
    watch: (dt, { s, m }) => {
      t.time += dt; const v = s.vel.length(), be = Math.abs(Math.atan2(s.slip, Math.max(0.5, Math.abs(s.speed)))), sl = v > 6 && be > 0.16; if (sl) t.slide += dt; if (v < 4) t.slow += dt;
      if (m > last) { const i = Math.min(Y.v.length - 1, Math.max(0, Math.floor((last - A) / Y.D))); t.best += (m - last) / Y.v[i]; last = m; }
      if (m > B) return 'stop';
      in_ = Y.bends.find((q) => m >= q.a - 6 && m <= q.b + 6); if (in_) { in_.t += dt; if (sl) in_.slid += dt; in_.d += v * dt; }
    } });
  const done = Y.bends.filter((q) => q.t > 0.3);
  return { zone: z.zone, seed: z.seed, a: z.a, env, density, carId, rnd, km: r.km, time: t.time, pace: t.best / Math.max(1, t.time), slide: t.slide, slow: t.slow, bends: done.length, drifted: done.filter((q) => q.slid > 0.5).length, tight: done.filter((q) => q.R < 45).length, tightD: done.filter((q) => q.R < 45 && q.slid > 0.5).length,
    each: done.map((q) => [Math.round(q.R), Math.round(q.b - q.a), +q.slid.toFixed(1), Math.round((q.d / q.t) * 3.6), Math.round(q.a)]), bendT: done.reduce((s, q) => s + q.t, 0), bendD: done.reduce((s, q) => s + q.d, 0), hits: r.hits, bumps: r.bumps, wallS: r.wallS, rolls: r.rolls, backed: r.backed, jam: r.jam, strays: r.strays?.length ?? 0, nan: r.nan, log: r.log };
}
