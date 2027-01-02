// What the cameras draw that they cannot see: (await import('…/cull-audit.js')).start([kind of place or metres, …]); poll job.done; job.rows.
// At each place, eight ways round from the driver's head and eight from a low cinematic spot beside the road; thousands of triangles, the mean of the sixteen:
//   all (built and switched on) · sphere (left by three's own test) · box (left by a box test too) · seen (pieces with at least one triangle that can be in the picture, counted by triangle) · loose (never tested: culling is off), by name
import * as THREE from 'three';
export const job = { done: true };
const W = (ms) => new Promise((r) => setTimeout(r, ms)), M = new THREE.Matrix4(), P = new THREE.Matrix4(), B = new THREE.Box3(), S = new THREE.Sphere();
const tris = (o) => { const g = o.geometry, n = (g.index ? g.index.count : g.attributes.position?.count ?? 0) / 3; return n * (o.isInstancedMesh ? o.count : g.isInstancedBufferGeometry ? (Number.isFinite(g.instanceCount) ? g.instanceCount : 1) : 1); };
function seen(o, vp) { // share of triangles not wholly outside one side of the picture
  const g = o.geometry, p = g.attributes.position?.array, ix = g.index?.array; if (!p || g.isInstancedBufferGeometry || o.isInstancedMesh || g.attributes.position.isInterleavedBufferAttribute) return 1;
  const e = P.multiplyMatrices(vp, o.matrixWorld).elements, n = p.length / 3, c = new Uint8Array(n);
  for (let i = 0; i < n; i++) { const x = p[i * 3], y = p[i * 3 + 1], z = p[i * 3 + 2], X = e[0] * x + e[4] * y + e[8] * z + e[12], Y = e[1] * x + e[5] * y + e[9] * z + e[13], w = e[3] * x + e[7] * y + e[11] * z + e[15]; c[i] = (X > w ? 1 : 0) | (X < -w ? 2 : 0) | (Y > w ? 4 : 0) | (Y < -w ? 8 : 0) | (w < 0.1 ? 16 : 0); }
  const t = (ix ? ix.length : n) / 3; let k = 0; for (let i = 0; i < t; i++) { const a = ix ? ix[i * 3] : i * 3, b = ix ? ix[i * 3 + 1] : i * 3 + 1, d = ix ? ix[i * 3 + 2] : i * 3 + 2; if (!(c[a] & c[b] & c[d])) k++; } return k / t;
}
export function start(places) {
  Object.assign(job, { done: false, err: null, rows: [] });
  (async () => { try {
    const d = window.__dev, cam = new THREE.PerspectiveCamera(60, 16 / 9, 0.35, d.camera().far), f = new THREE.Frustum(), v = new THREE.Vector3();
    for (const kind of places) {
      let m = kind; for (let t = 0; t < 4 && typeof kind === 'string'; t++) { const r = d.course().regions(-12000, 75000).find((r) => r.kind === kind), to = r ? Math.round((r.from + r.to) / 2) : null; if (to === null || to === m) break; m = to; d.placeAt(m, 1.8); await W(1500); }
      if (typeof m !== 'number') { job.rows.push([kind, 'none']); continue; }
      const list = []; d.scene.updateMatrixWorld(); d.scene.traverseVisible((o) => { if (o.isMesh && o.geometry?.attributes.position) list.push([o, tris(o)]); });
      const sum = { all: 0, sphere: 0, box: 0, seen: 0, calls: 0, callsBox: 0 }, loose = {}, big = {}, N = 16, p = d.car().position;
      for (let k = 0; k < N; k++) {
        const a = (k % 8) * Math.PI / 4, low = k > 7; cam.position.set(p.x + (low ? 5 * Math.sin(a) : 0), p.y + (low ? 0.6 : 1.5), p.z + (low ? 5 * Math.cos(a) : 0)); cam.lookAt(v.set(cam.position.x + Math.sin(a), cam.position.y + 0.02, cam.position.z + Math.cos(a))); cam.updateMatrixWorld(); cam.updateProjectionMatrix();
        f.setFromProjectionMatrix(M.multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse));
        for (const [o, t] of list) {
          sum.all += t; const g = o.geometry; if (!g.boundingSphere) g.computeBoundingSphere(); if (!o.frustumCulled) { S.copy(g.boundingSphere).applyMatrix4(o.matrixWorld); if (!(S.radius >= 0) || f.intersectsSphere(S)) ; else { const n = o.name || o.parent?.name || o.parent?.parent?.name || '?'; loose[n] = (loose[n] ?? 0) + t / N; } sum.sphere += t; sum.box += t; sum.seen += t * seen(o, M); sum.calls++; sum.callsBox++; continue; }
          S.copy(o.isInstancedMesh ? (o.boundingSphere ?? (o.computeBoundingSphere(), o.boundingSphere)) : g.boundingSphere).applyMatrix4(o.matrixWorld); if (!f.intersectsSphere(S)) continue; sum.sphere += t; sum.calls++;
          if (!o.isInstancedMesh && !g.isInstancedBufferGeometry) { if (!g.boundingBox) g.computeBoundingBox(); if (!f.intersectsBox(B.copy(g.boundingBox).applyMatrix4(o.matrixWorld))) continue; }
          sum.box += t; sum.callsBox++; const s = seen(o, M); sum.seen += t * s; const n = o.name || '?'; big[n] = (big[n] ?? 0) + t * (1 - s) / N;
        }
        await W(0);
      }
      const r = { place: kind, m }; for (const k in sum) r[k] = Math.round(sum[k] / N / (k.startsWith('calls') ? 1 : 1000)); r.loose = Object.entries(loose).filter((e) => e[1] > 50).sort((a, b) => b[1] - a[1]).map(([n, t]) => [n, Math.round(t)]); r.partly = Object.entries(big).sort((a, b) => b[1] - a[1]).slice(0, 4).map(([n, t]) => [n, Math.round(t / 1000)]); job.rows.push(r);
    }
  } catch (e) { job.err = String(e.stack || e); } job.done = true; })();
}
