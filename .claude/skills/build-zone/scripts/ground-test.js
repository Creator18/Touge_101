// Ground test (build-zone): drops rays onto the land beside the road and compares what they hit with the height
// everything is placed by (landHeightXZ). Reports holes (nothing hit) and places where the drawn ground and that
// height differ by more than `tol` m (trees and houses there would float or sink).
//   const G = (await import('/.claude/skills/build-zone/scripts/ground-test.js')).default;
//   G(2200, 2400, { side: 1, from: 6, to: 90 })   // metres along the road; side 1 sea, −1 mountain; m from the centre line
import * as THREE from 'three';
export default function ground(a, b, { side = 1, from = 6, to = 90, n = 500, tol = 0.8, course = __dev.course() } = {}) {
  const ms = [], rc = new THREE.Raycaster(), down = new THREE.Vector3(0, -1, 0), out = { rays: 0, holes: [], off: [], worst: 0 };
  course.group.updateMatrixWorld();
  course.group.traverse((o) => { if (o.isMesh && (o.name === 'paddy' || o.receiveShadow && o.castShadow) && o.geometry.attributes.color && !o.geometry.attributes.anchor && !o.geometry.attributes.uv) { o.geometry.computeBoundingBox(); ms.push(o); } });
  const t0 = performance.now(), g = 0.618034;
  for (let k = 0; k < n && performance.now() - t0 < 20000; k++) {
    const m = a + (b - a) * ((k * g) % 1), o = from + (to - from) * ((k + 0.5) / n), p = course.at(m, 0), x = p.x + side * o, z = p.z;
    rc.set(new THREE.Vector3(x, 400, z), down);
    const y0 = course.landHeightXZ(x, z, side, m), base = y0 + course.elevation(z) * Math.min(1, Math.max(0, (y0 + 44.6) / 44.6)) + (course.lean?.at(x, z) ?? 0);
    const near = ms.filter((q) => { const B = q.geometry.boundingBox; return x > B.min.x && x < B.max.x && z > B.min.z && z < B.max.z; });
    const hits = rc.intersectObjects(near, false); out.rays++;
    if (!hits.length) { out.holes.push([Math.round(m), +o.toFixed(1)]); continue; }
    const d = Math.min(...hits.map((h) => Math.abs(h.point.y - base))); // (whichever surface is the ground: rocks and roofs may stand on it)
    out.worst = Math.max(out.worst, +d.toFixed(2));
    if (d > tol) out.off.push([Math.round(m), +o.toFixed(1), +d.toFixed(2)]);
  }
  return { rays: out.rays, ms: Math.round(performance.now() - t0), holes: out.holes.length, off: out.off.length, worst: out.worst, some: [...out.holes.slice(0, 5), ...out.off.slice(0, 8)] };
}
