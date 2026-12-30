// A page made ready to look at a zone in one call: another seed's road, snow and summer, one sheet of shots, jobs longer than an eval.
//   await (await import('/.claude/skills/build-zone/scripts/boot.js')).default(101)   then  await run(async () => { … J.x = … })  · wait()
//   snowy(1) · summer() · O.go(m) · S0(cols, rows) · S([along, across (+ the sea), up], [target], fov)
export default async function boot(seed = 101) {
  const D = '/.claude/skills/build-zone/scripts/';
  window.J = { done: 0 }; window.wait = async () => { for (let k = 0; k < 26 && !J.done; k++) await new Promise((r) => setTimeout(r, 1000)); return J; };
  window.run = (f) => { window.J = { done: 0 }; (async () => { try { await f(); } catch (e) { J.err = String(e.stack).slice(0, 900); } J.done = 1; })(); return wait(); };
  return run(async () => {
    window.X = await import(D + 'solid-clash.js'); X.arm(); for (let k = 0; k < 40 && !window.__dev?.course?.(); k++) await new Promise((r) => setTimeout(r, 700));
    const { setClimate } = await import('/src/world/world.js'); window.snowy = (n = 1) => setClimate({ snow: n, roadSnow: 0.5 * n, season: [0, 0, 0, 1] }); window.summer = () => setClimate({ snow: 0, roadSnow: 0, season: [0, 1, 0, 0] });
    window.O = await (await import(D + 'other-road.js')).default(seed, { live: true }); await (await import(D + 'sheet.js')).default(); J.ok = 1;
  });
}
// After it, for a lakeside: go(m) also waits for the lake's own meshes; lock({ weather: 'clear', time: 'day', season: 'summer' }) and waits. Give locks back with unlock().
export function extra() {
  window.lock = async (o, ms = 3500) => { for (const [k, v] of Object.entries(o)) __climate.setLock(k, v); await new Promise((r) => setTimeout(r, ms)); }; window.unlock = () => lock({ weather: 'auto', time: 'cycle', season: 'cycle' }, 0);
  window.go = async (m) => { const r = await O.go(m), c = __dev.course(); for (let k = 0; k < 400; k++) { const v = [...c.lakeView().views.values()]; if (v.every((q) => q.done)) break; c.lakeView().update(m / 2, 30); await new Promise((q) => setTimeout(q, 2)); } return r; };
}
