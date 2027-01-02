// After a reload: everything needed to look at the rock pillars. (await import('…/pillar-look.js')).default(metres)
// Leaves on window: O, S, S0, run, lock… (greek-boot.js), X (solid-clash.js), P (the plan), T (its things), rock(kind), close2(thing, out, aside, up, targetUp, fov).
export default async function (m = 12780, zone = 'pillars', seed = 3) {
  (await import('./skyline.js')).timer(); window.X = await import('./solid-clash.js'); window.X.arm();
  await (await import('./enter.js')).default();
  await (await import('./greek-boot.js')).default(m, seed); await window.wait();
  window.close2 = async (e, d = 40, g = 25, up = 12, t = 4, fov = 50) => {
    const at = Math.round(e.X * 2); await window.O.go(at);
    const c = window.__dev.course(), f = c.at(at, 0), r0 = c.elevation(f.z) + 44.6, F = (x, z) => { const dx = x - f.x, dz = z - f.z, h = f.heading; return [dx * Math.sin(h) + dz * Math.cos(h), dx * Math.cos(h) - dz * Math.sin(h)]; };
    const a = F(e.x, e.z), b = F(e.x + e.n[0] * d + e.t[0] * g, e.z + e.n[1] * d + e.t[1] * g); window.S([b[0], b[1], e.Y - r0 + up], [a[0], a[1], e.Y - r0 + t], fov);
  };
  // sheet(cols, rows, [[metres, [along, across, up], [target], fov], …]): a page of shots from different places; it returns within 25 s (ask __j.done again if not)
  window.__m = m; window.sheet = async (cols, rows, L) => { const J = window.__j = { done: false }; (async () => { try { S0(cols, rows); for (const [q, a, b, f = 62] of L) { if (q !== window.__m) { await window.O.go(q); window.__m = q; } S(a, b, f); } } catch (e) { J.e = String(e.stack).slice(0, 600); } J.done = true; })(); for (let k = 0; k < 50 && !J.done; k++) await new Promise((r) => setTimeout(r, 500)); return J; };
  const c = window.__dev.course(); if (zone === 'slate') { const M = c.slated(); window.P = M.plan(Math.round(m / 2)); window.T = window.P && M.things(window.P); return JSON.stringify(c.slateMarks(m - 100, m + 100)[0] ?? null); } if (zone === 'vignes') { const M = c.vined(); window.P = M.plan(Math.round(m / 2)); window.T = window.P && M.things(window.P); return JSON.stringify(c.vineMarks(m - 100, m + 100)[0] ?? null); } if (zone === 'olives') { const M = c.olived(); window.P = M.plan(Math.round(m / 2)); window.T = window.P && M.things(window.P); return JSON.stringify(c.oliveMarks(m - 100, m + 100)[0] ?? null); } if (zone === 'ruins') { const M = c.ruined(); window.P = M.plan(Math.round(m / 2)); window.T = window.P && M.things(window.P); return JSON.stringify(c.ruinMarks(m - 100, m + 100)[0]?.at ?? null); }
  const M = window.__dev.course().toothed(); window.P = M.plan(6390); window.T = M.things(window.P); window.rock = (k) => window.T.rocks.find((r) => r.kind === k);
  return window.T.rocks.length;
}
