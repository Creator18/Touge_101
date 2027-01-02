// Walls close up, nine a page (design/world/178-walls.md): (await import('…/wall-sheet.js')).start([[kind of place or metres, side, nth], …], { hour, fov, near, far }); poll job.done, then a screenshot (canvas #sheet).
// After hours-sheet.js start() (which holds the clock). In each place it looks for the nth upright face by the road (plumb: how far off upright it may be) (25 m apart), bigger ones first, and stands `back` metres off it, on the road's side. job.got: where.
import * as THREE from 'three';
import { at } from './hours-sheet.js';
import * as F from '../../racing-ai/scripts/step-frames.js';
export const job = { done: true };
const W = (ms) => new Promise((r) => setTimeout(r, ms));
export function start(places, { hour = 10.5, season = 1, fov = 42, back = 9, into = 0.5, cols = 3, near = 6, far = 32, plumb = 0.03 } = {}) {
  Object.assign(job, { done: false, err: null, got: [] });
  (async () => { try {
    const d = window.__dev, R = d.renderer, w = 1280 / cols, h = Math.round(w * 9 / 16); document.getElementById('sheet')?.remove(); const s = document.createElement('canvas'); s.id = 'sheet'; s.width = 1280; s.height = 720; s.style = 'position:fixed;inset:0;width:1280px;height:720px;z-index:99999'; document.body.append(s); const x = s.getContext('2d'); x.font = '12px sans-serif';
    const A = new THREE.Vector3(), B = new THREE.Vector3(), C = new THREE.Vector3(), N = new THREE.Vector3(), M = new THREE.Vector3();
    for (const [q, [kind, side = 0, nth = 0, part = into]] of places.entries()) {
      let m = null; if (typeof kind === 'number') { m = kind; for (let t = 0; t < 2; t++) { d.placeAt(m, 1.8); await F.run(1.5, { draw: 45 }); await W(200); } } else for (let t = 0; t < 5; t++) { const c = d.course(), r = c.regions(-12000, 75000).find((r) => (kind === 'front' ? r.kind === 'shore' && c.frontOwn((r.from + r.to) >> 2) : kind === 'quay' ? r.kind === 'shore' && c.quayFront().own((r.from + r.to) >> 2) : kind === 'old' ? r.old : r.kind === kind)); if (!r) break; const to = Math.round(r.from + (r.to - r.from) * part), same = m === to; m = to; d.placeAt(m, 1.8); await F.run(1, { draw: 30 }); await W(200); if (same) break; }
      if (m === null) { job.got.push([kind, 'none']); continue; } at(hour, season, 0); await F.run(3, { draw: 999 }); d.placeAt(m, 1.8); await F.run(0.1, { draw: 2 });
      const c = d.course(), bins = new Map(); c.group.updateMatrixWorld(true);
      const here = c.at(m, 0), all = []; c.group.traverse((o) => all.push(o)); let T = performance.now();
      for (const o of all) { if (performance.now() - T > 150) { await W(0); T = performance.now(); } if (!o.isMesh || !o.visible || o.isInstancedMesh || !o.geometry.attributes.color || o.geometry.isInstancedBufferGeometry) continue; o.geometry.boundingSphere ?? o.geometry.computeBoundingSphere(); const bs = o.geometry.boundingSphere; if (bs && Number.isFinite(bs.radius)) { A.copy(bs.center).applyMatrix4(o.matrixWorld); if (Math.hypot(A.x - here.x, A.z - here.z) > bs.radius + 170) continue; } const P = o.geometry.attributes.position, ix = o.geometry.index; const n = ix ? ix.count : P.count; if (n > 900000) continue;
        for (let i = 0; i < n; i += 3) { const g = (k) => (ix ? ix.getX(i + k) : i + k); A.fromBufferAttribute(P, g(0)).applyMatrix4(o.matrixWorld); if (Math.abs(A.x - here.x) + Math.abs(A.z - here.z) > 170) continue; B.fromBufferAttribute(P, g(1)).applyMatrix4(o.matrixWorld); C.fromBufferAttribute(P, g(2)).applyMatrix4(o.matrixWorld); N.subVectors(B, A).cross(M.subVectors(C, A)); const area = N.length() / 2; if (area < 0.02) continue; N.normalize(); if (Math.abs(N.y) > plumb) continue; const e0 = c.metresAt(A.x, A.z);
          const p = c.at(e0, 0), dx = A.x - p.x, dz = A.z - p.z, off = dx * Math.cos(p.heading) - dz * Math.sin(p.heading), D = Math.hypot(dx, dz); if (D < near || D > far || (side && Math.sign(off) !== side)) continue; if (N.x * dx + N.z * dz > -0.5 * D) continue; // (it faces the road)
          const k = `${Math.round(e0 / 12)},${Math.sign(off)}`, b = bins.get(k) ?? { area: 0, x: 0, y: 0, z: 0, nx: 0, nz: 0, e0 }; b.area += area; for (const V of [A, B, C]) { b.x += V.x * area / 3; b.y += V.y * area / 3; b.z += V.z * area / 3; } b.nx += N.x * area; b.nz += N.z * area; bins.set(k, b); } }
      const L = []; for (const b of [...bins.values()].sort((a, b) => b.area - a.area)) if (!L.some((e) => Math.abs(e.e0 - b.e0) < 25)) L.push(b); const b = L[nth]; if (!b) { job.got.push([kind, m, 'no wall']); continue; }
      const px = b.x / b.area, py = b.y / b.area, pz = b.z / b.area, l = Math.hypot(b.nx, b.nz), nx = b.nx / l, nz = b.nz / l, cam = d.camera().clone(); cam.clearViewOffset(); cam.fov = fov; cam.aspect = 16 / 9; cam.position.set(px + nx * back + nz * back * 0.45, py + 0.3, pz + nz * back - nx * back * 0.45); cam.lookAt(px, py - 0.3, pz); cam.updateProjectionMatrix(); cam.updateMatrixWorld(); R.render(d.scene, cam);
      const X = (q % cols) * w, Y = Math.floor(q / cols) * h; x.drawImage(R.domElement, X, Y, w - 2, h - 2); x.fillStyle = '#000'; x.fillRect(X, Y, 120, 16); x.fillStyle = '#fff'; x.fillText(`${kind} ${Math.round(b.e0)}`, X + 4, Y + 12); job.got.push([kind, Math.round(b.e0), Math.round(b.area)]);
    }
  } catch (e) { job.err = String(e.stack || e); } job.done = true; })();
}
