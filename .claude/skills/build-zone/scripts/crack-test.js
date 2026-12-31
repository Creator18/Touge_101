// Crack test (build-zone): looks straight down at a fine grid of points beside the road and reports every one with no
// ground near the road's height: a crack between two strips shows as sea or sky. Finer than ground-test.js, for joints.
//   const K = (await import('/.claude/skills/build-zone/scripts/crack-test.js')).default;
//   K(700, 1100, { from: 0, to: 3 })     // metres along the road; from, to: m out from the road's edge, both sides unless sides: [-1] (mountain)
// (course.at() snaps to whole samples: points between are worked out here. It bins the triangles by z: about 1 s for 400 m.)
import { HALF } from '/src/world/track.js';
export default function cracks(a, b, { from = 0, to = 3, step = 0.13, n = 14, deep = 1.2, sides = [-1, 1] } = {}) {
  const c = __dev.course(), bins = new Map(), bad = [], runs = c.vergeRuns(a - 10, b + 10), t0 = performance.now();
  const A0 = c.at(a, 0), B0 = c.at(b, 0), z0 = Math.min(A0.z, B0.z) - 12 - to, z1 = Math.max(A0.z, B0.z) + 12 + to; let points = 0;
  c.group.updateMatrixWorld();
  c.group.traverse((o) => { // (the land and the road only: props have an anchor; plants go by name: since the see-through fix the land is two-sided too)
    const G = o.geometry?.attributes; if (!o.isMesh || o.isInstancedMesh || !G.color || G.uv || G.anchor || G.aFar || /^(trees|roadside|reflection|grass|blades|reeds)$/.test(o.name)) return;
    const P = G.position.array;
    for (let k = 0; k < P.length; k += 9) {
      const lo = Math.min(P[k + 2], P[k + 5], P[k + 8]), hi = Math.max(P[k + 2], P[k + 5], P[k + 8]);
      if (hi < z0 || lo > z1) continue;
      for (let q = Math.floor(lo); q <= Math.floor(hi) && q - lo < 40; q++) { let l = bins.get(q); if (!l) bins.set(q, l = []); l.push([P, k]); }
    }
  });
  const covered = (x, z, y0, y1) => (bins.get(Math.floor(z)) ?? []).some(([P, k]) => {
    const ax = P[k], ay = P[k + 1], az = P[k + 2], bx = P[k + 3], by = P[k + 4], bz = P[k + 5], cx = P[k + 6], cy = P[k + 7], cz = P[k + 8];
    const det = (bz - cz) * (ax - cx) + (cx - bx) * (az - cz); if (Math.abs(det) < 1e-9) return false;
    const u = ((bz - cz) * (x - cx) + (cx - bx) * (z - cz)) / det, v = ((cz - az) * (x - cx) + (ax - cx) * (z - cz)) / det;
    if (u < -1e-5 || v < -1e-5 || u + v > 1.00001) return false;
    const y = u * ay + v * by + (1 - u - v) * cy; return y > y0 && y < y1;
  });
  for (let m = a; m < b; m += step) {
    const cliff = {}; for (const r of runs) if (/cliff|^$/.test(r.kind) && m >= r.from - 1 && m <= r.to + 1) cliff[r.side] = 1;
    const i = Math.floor(m / 2) * 2, u = (m - i) / 2, A = c.at(i, 0), B = c.at(i + 2, 0), h = A.heading + (B.heading - A.heading) * u, x = A.x + (B.x - A.x) * u, z = A.z + (B.z - A.z) * u, y = c.ground(x, z).y;
    for (const side of sides) for (let k = 0; k < n; k++) {
      const out = from + ((cliff[side] ? Math.min(1.1, to) : to) - from) * ((k + ((m * 17.31 + side) % 1 + 1) % 1) / n); points++;
      if (!covered(x + Math.cos(h) * side * (HALF + out), z - Math.sin(h) * side * (HALF + out), y - deep - Math.max(0, out - 1.2) * 1.5, y + 40)) bad.push([+m.toFixed(1), side, +out.toFixed(2)]);
    }
  }
  return { points, bad: bad.length, ms: Math.round(performance.now() - t0), first: bad.slice(0, 12) };
}
