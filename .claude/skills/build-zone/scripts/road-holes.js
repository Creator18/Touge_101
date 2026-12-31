// Places where the road itself isn't drawn (build-zone): every triangle near road level is laid on a 20 cm grid, and the grid is read along the road, edge to
// edge and on to the barrier. Finds what a ray test on a few lines misses: a strip across the road, a slot beside it.
//   const O = await (await import('/.claude/skills/build-zone/scripts/other-road.js')).default(7);  (O.go, O.course)
//   (await (await import('/.claude/skills/build-zone/scripts/road-holes.js')).default(O, 0, 9000)).join('\n')
// → 'road 2010.4–2012.2 across -4.4…1.2' (nothing on the carriageway) and 'side …' (nothing within a metre below, between the edge and the barrier)
import * as THREE from 'three';
const G = 0.2;
export default async function holes(O, from, to, { step = 0.4 } = {}) {
  const c = O.course, out = [], runs = []; c.path.get(Math.ceil(to / 2) + 400);
  for (let a = from; a < to; a += 240) {
    await O.go(a + 120); c.group.updateMatrixWorld(true);
    const b = Math.min(to, a + 240), P0 = []; let x0 = 1e9, x1 = -1e9, z0 = 1e9, z1 = -1e9; for (let m = a - 4; m <= b + 4; m += 2) for (const d of [-18, 18]) { const p = c.at(m, d); x0 = Math.min(x0, p.x); x1 = Math.max(x1, p.x); z0 = Math.min(z0, p.z); z1 = Math.max(z1, p.z); }
    const W = Math.ceil((x1 - x0) / G) + 1, H = Math.ceil((z1 - z0) / G) + 1, top = new Float32Array(W * H).fill(-1e3), base = new Float32Array(H); for (let q = 0; q < H; q++) base[q] = c.elevation(z0 + q * G); void P0;
    const v = [new THREE.Vector3(), new THREE.Vector3(), new THREE.Vector3()], S = new THREE.Sphere(), mid = new THREE.Vector3((x0 + x1) / 2, 0, (z0 + z1) / 2), R = Math.hypot(x1 - x0, z1 - z0) / 2 + 20;
    c.group.traverse((o) => {
      if (!o.isMesh || o.isInstancedMesh || !o.geometry?.attributes.position || [].concat(o.material).every((m) => m.transparent && m.blending !== THREE.NormalBlending)) return; const g = o.geometry; if (!g.boundingSphere) g.computeBoundingSphere(); S.copy(g.boundingSphere).applyMatrix4(o.matrixWorld); if (Math.hypot(S.center.x - mid.x, S.center.z - mid.z) > S.radius + R) return;
      const p = g.attributes.position, ix = g.index?.array, n = ix ? ix.length : p.count;
      for (let t = 0; t < n; t += 3) {
        for (let k = 0; k < 3; k++) v[k].fromBufferAttribute(p, ix ? ix[t + k] : t + k).applyMatrix4(o.matrixWorld); const [A, B, C] = v, lx = Math.min(A.x, B.x, C.x), hx = Math.max(A.x, B.x, C.x), lz = Math.min(A.z, B.z, C.z), hz = Math.max(A.z, B.z, C.z); if (hx < x0 || lx > x1 || hz < z0 || lz > z1) continue;
        const D = (B.z - C.z) * (A.x - C.x) + (C.x - B.x) * (A.z - C.z); if (Math.abs(D) < 1e-7) continue;
        for (let q = Math.max(0, Math.ceil((lz - z0) / G)); q <= Math.min(H - 1, (hz - z0) / G); q++) for (let r = Math.max(0, Math.ceil((lx - x0) / G)); r <= Math.min(W - 1, (hx - x0) / G); r++) {
          const x = x0 + r * G, z = z0 + q * G, u = ((B.z - C.z) * (x - C.x) + (C.x - B.x) * (z - C.z)) / D, w = ((C.z - A.z) * (x - C.x) + (A.x - C.x) * (z - C.z)) / D; if (u < -1e-3 || w < -1e-3 || u + w > 1.001) continue; const y = u * A.y + w * B.y + (1 - u - w) * C.y - base[q]; if (y < 0.7 && y > top[q * W + r]) top[q * W + r] = y;
        }
      }
    });
    const f = (m, d) => { const i = Math.floor(m / 2) * 2, t = (m - i) / 2, p = c.at(i, d), q = c.at(i + 2, d), x = p.x + (q.x - p.x) * t, z = p.z + (q.z - p.z) * t, r = Math.round((z - z0) / G), k = r * W + Math.round((x - x0) / G); return top[k] - (c.ground(x, z).y - base[r]); }; // (against the road as it leans there)
    for (let m = a; m < b; m += step) {
      const wd = c.wide(m), half = wd?.half ?? 4.5, bad = [], slot = []; for (let d = -(half - 0.15); d <= half - 0.1; d += 0.3) if (f(m, d) < -0.14) bad.push(+d.toFixed(1)); for (const s of [1, -1]) for (let d = half + 0.1; d < c.edgeAt(m, s) - 0.35; d += 0.2) if (f(m, s * d) < -1) slot.push(+(s * d).toFixed(1));
      for (const [kind, L] of [['road', bad], ['side', slot]]) { let r = runs.find((q) => q.kind === kind && m - q.to < 1.3); if (!L.length) continue; if (!r) { r = { kind, from: m, to: m, l: 99, h: -99, n: 0 }; runs.push(r); } r.to = m; r.n += L.length; r.l = Math.min(r.l, ...L); r.h = Math.max(r.h, ...L); }
    }
  }
  for (const r of runs.sort((p, q) => p.from - q.from)) if (r.n > 1) out.push(`${r.kind} ${r.from.toFixed(1)}–${r.to.toFixed(1)} across ${r.l}…${r.h} (${r.n})`); return out;
}
