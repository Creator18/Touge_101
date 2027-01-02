// What stands on a bridge's deck, or anywhere in the road, that should not (build-zone): every vertex of every drawn mesh between `lo` and `hi` metres over the road, inside the barrier line.
//   const D = (await import('/.claude/skills/build-zone/scripts/deck-test.js?v=1')).default;
//   await O.go(m);  await D(O.course, a, b)      // metres; load the place first (other-road.js)
// → { 'name | material | instances | vertices': { n, at: [[metre, across, over the road, colour]] } }; empty is right.
export default async function deck(c, a, b, { lo = 0.25, hi = 3, half = 4.3 } = {}) {
  const THREE = await import('three'), line = [], out = {}, v = new THREE.Vector3(), im = new THREE.Matrix4(), box = new THREE.Box3();
  for (let m = a; m <= b; m += 1) { const p = c.at(m, 0), q = c.at(m, 1); line.push([m, p.x, p.z, q.x - p.x, q.z - p.z]); }
  const z0 = Math.min(...line.map((p) => p[2])) - 6, z1 = Math.max(...line.map((p) => p[2])) + 6, x0 = Math.min(...line.map((p) => p[1])) - 8, x1 = Math.max(...line.map((p) => p[1])) + 8;
  c.group.updateMatrixWorld(true); const list = []; c.group.traverse((o) => { if (o.isMesh && o.geometry?.attributes?.position) list.push(o); });
  for (const o of list) {
    const P = o.geometry.attributes.position, C = o.geometry.attributes.color, N = o.isInstancedMesh ? o.count : 1, from = o.geometry.drawRange.start, ix = o.geometry.index;
    if (!o.geometry.boundingBox) o.geometry.computeBoundingBox();
    for (let n = 0; n < N; n++) {
      if (o.isInstancedMesh) { o.getMatrixAt(n, im); im.premultiply(o.matrixWorld); } else im.copy(o.matrixWorld);
      box.copy(o.geometry.boundingBox).applyMatrix4(im); if (box.max.x < x0 || box.min.x > x1 || box.max.z < z0 || box.min.z > z1) continue;
      for (let k = 0; k < P.count; k++) {
        v.fromBufferAttribute(P, k).applyMatrix4(im); if (v.x < x0 || v.x > x1 || v.z < z0 || v.z > z1) continue;
        let lo2 = 0, hi2 = line.length - 1; while (lo2 < hi2) { const q = (lo2 + hi2) >> 1; if (line[q][2] < v.z) lo2 = q + 1; else hi2 = q; } // (z only grows along the road)
        let best = null, d = 1.2; for (let q = Math.max(0, lo2 - 8); q < Math.min(line.length, lo2 + 9); q++) { const p = line[q]; const e = Math.abs((v.z - p[2]) * p[3] - (v.x - p[1]) * p[4]); if (e < d && Math.hypot(v.x - p[1], v.z - p[2]) < 7) { d = e; best = p; } } if (!best) continue;
        const u = (v.x - best[1]) * best[3] + (v.z - best[2]) * best[4]; if (Math.abs(u) > half) continue;
        const y = v.y - c.ground(best[1], best[2]).y; if (y < lo || y > hi) continue;
        const key = [o.name || '-', o.material?.name || o.material?.type, N, P.count].join(' | '), r = (out[key] ??= { n: 0, at: [] }); r.n++; if (r.at.length < 8) r.at.push([best[0], +u.toFixed(1), +y.toFixed(2), C ? '#' + new THREE.Color(C.getX(k), C.getY(k), C.getZ(k)).getHexString() : '']);
      }
    }
  }
  return out;
}
