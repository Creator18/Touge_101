// After a reload: everything needed to look at the rock pillars. (await import('…/pillar-look.js')).default(metres)
// Leaves on window: O, S, S0, run, lock… (greek-boot.js), X (solid-clash.js), P (the plan), T (its things), rock(kind), close2(thing, out, aside, up, targetUp, fov).
export default async function (m = 12780, zone = 'pillars', seed = 3) {
  (await import('./skyline.js')).timer(); window.X = await import('./solid-clash.js'); window.X.arm();
  for (let i = 0; i < 20 && !window.__dev?.course?.(); i++) await new Promise((r) => setTimeout(r, 500));
  await (await import('./greek-boot.js')).default(m, seed); await window.wait();
  window.close2 = async (e, d = 40, g = 25, up = 12, t = 4, fov = 50) => {
    const at = Math.round(e.X * 2); await window.O.go(at);
    const c = window.__dev.course(), f = c.at(at, 0), r0 = c.elevation(f.z) + 44.6, F = (x, z) => { const dx = x - f.x, dz = z - f.z, h = f.heading; return [dx * Math.sin(h) + dz * Math.cos(h), dx * Math.cos(h) - dz * Math.sin(h)]; };
    const a = F(e.x, e.z), b = F(e.x + e.n[0] * d + e.t[0] * g, e.z + e.n[1] * d + e.t[1] * g); window.S([b[0], b[1], e.Y - r0 + up], [a[0], a[1], e.Y - r0 + t], fov);
  };
  const c = window.__dev.course(); if (zone === 'slate') { const M = c.slated(); window.P = M.plan(Math.round(m / 2)); window.T = window.P && M.things(window.P); return JSON.stringify(c.slateMarks(m - 100, m + 100)[0] ?? null); } if (zone === 'olives') { const M = c.olived(); window.P = M.plan(Math.round(m / 2)); window.T = window.P && M.things(window.P); return JSON.stringify(c.oliveMarks(m - 100, m + 100)[0] ?? null); } if (zone === 'ruins') { const M = c.ruined(); window.P = M.plan(Math.round(m / 2)); window.T = window.P && M.things(window.P); return JSON.stringify(c.ruinMarks(m - 100, m + 100)[0]?.at ?? null); }
  const M = window.__dev.course().toothed(); window.P = M.plan(6390); window.T = M.things(window.P); window.rock = (k) => window.T.rocks.find((r) => r.kind === k);
  return window.T.rocks.length;
}
