// Traffic on a wide road (flow.js), run without a screen: a stand-in for a player goes along at a steady speed in one place across the road, and what the traffic does
// round it is counted. Usage, in the page (the game loaded):
//   const L = await import('/.claude/skills/racing-ai/scripts/flow-lab.js'); await L.run({ seed: 7, wide: 0, kmh: 160, lat: 7, density: 'high', seconds: 90, from: -0.1 })
//   from: where it begins, as a share of the wide stretch (below 0: in the tunnel before it); dir: -1 the other way
import * as THREE from 'three';
export async function setup(seed = 7) {
  const W = await import('/src/world/world.js'), T = await import('/src/world/traffic.js'); const c = W.createWorld(seed, { style: 'coast' }); c.path.get(15200);
  const wides = c.path.wides.filter((w) => w.a > 0).sort((a, b) => a.a - b.a).map((w) => c.wide(((w.a + w.b) / 2) * 2)); return { c, T, wides };
}
let kept = null;
export async function run({ seed = 7, wide = 0, kmh = 160, lat = 7, density = 'high', seconds = 90, from = -0.05, dir = 1, log = false } = {}) {
  if (kept?.seed !== seed) { kept = await setup(seed); kept.seed = seed; const s = new THREE.Scene(); kept.t = kept.T.createTraffic(s, { camera: null }); }
  const { c, t, wides } = kept, w = wides[wide]; t.clear(); t.density = density; await t.prepare(); await new Promise((r) => setTimeout(r, 1500));
  const state = { vel: new THREE.Vector2(), heading: 0, yaw: 0, mass: 1300, yawInertia: 2000, speed: 0 }, car = new THREE.Object3D(); car.userData.footprint = { l: 2.1, w: 0.88 };
  let m = dir > 0 ? w.a + from * (w.b - w.a) : w.b - from * (w.b - w.a); const R = { seconds: 0, hits: [], bumps: 0, changes: 0, signals: 0, far: 0, n: [], full: [], slow: 0, wrecks: 0, minGap: 99, brakes: 0, worst: 0, sum: 0, frames: 0, v: {} }, was = new Map(), met = new Set(), log2 = [];
  const go = (time, dt = 1 / 30) => { let u = 0; while (u < time) { u += dt; R.seconds += dt; m += (dir * kmh * dt) / 3.6; const P = c.at(Math.floor(m / 2) * 2, 0), Q = c.at(Math.floor(m / 2) * 2 + 2, 0), f = m / 2 - Math.floor(m / 2), wd = c.wide(m), h = P.heading + (dir < 0 ? Math.PI : 0), y = dir * (wd ? Math.min(lat, wd.half - 1.4) : 2.2);
      car.position.set(P.x + (Q.x - P.x) * f + Math.cos(P.heading) * y, 0, P.z + (Q.z - P.z) * f - Math.sin(P.heading) * y); state.heading = h; state.vel.set((Math.sin(h) * kmh) / 3.6, (Math.cos(h) * kmh) / 3.6); state.speed = kmh / 3.6;
      const s = performance.now(); t.update(dt, { course: c, player: { car, driver: { state } }, on: true }); const q = performance.now() - s; R.sum += q; R.frames++; R.worst = Math.max(R.worst, q);
      if (t.lastHit > 0.3) { R.hits.push([Math.round(m), +t.lastHit.toFixed(1)]); }
      const L = t.live; if (R.frames % 15 === 0) { R.n.push(L.filter((e) => e.n !== undefined).length); R.full.push(L.filter((e) => !e.car.userData.plain).length); }
      for (const e of L) { const o = was.get(e) ?? { n: e.n, sig: 0 }; if (e.n !== undefined && o.n !== undefined && e.n !== o.n) R.changes++; if (e.sig && !o.sig) R.signals++; was.set(e, { n: e.n, sig: e.sig }); if (e.wreck) R.wrecks++; if (e.brake > 0.9) R.brakes += dt; if (e.n !== undefined && e.v < 5) R.slow += dt; if (e.n !== undefined) { const k = R.v[e.n] ??= [0, 0]; k[0] += e.v * 3.6; k[1]++; }
        for (const g of L) if (g.k > e.k && !g.wreck && !e.wreck && Math.abs(g.m - e.m) < 4.3 && Math.abs(g.off - e.off) < 1.7) { const key = g.k + '/' + e.k; if (!met.has(key)) { met.add(key); R.bumps++; log2.push([Math.round(e.m), e.n, g.n, e.lane, g.lane, +e.off.toFixed(1), +g.off.toFixed(1), Math.round(e.v * 3.6), Math.round(g.v * 3.6), Math.round(e.m - m)]); } } } } };
  go(seconds); const avg = (a) => +(a.reduce((x, y) => x + y, 0) / Math.max(1, a.length)).toFixed(1); const out = { at: Math.round(m), end: w.b, cars: avg(R.n), most: Math.max(...R.n), whole: avg(R.full), changes: R.changes, signals: R.signals, bumps: R.bumps, hits: R.hits.length, brakeS: +R.brakes.toFixed(1), slowS: +R.slow.toFixed(1), wrecks: R.wrecks, ms: +(R.sum / R.frames).toFixed(2), worst: +R.worst.toFixed(1), v: Object.fromEntries(Object.entries(R.v).map(([k, [a, b]]) => [k, Math.round(a / b)])) };
  return log ? { ...out, first: R.hits.slice(0, 6), log2: log2.slice(0, 12) } : out;
}
