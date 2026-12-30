// Back test (build-zone): looks level at the land from the road, both sides, and counts places where the first surface met
// is seen from behind (it is not drawn: a hole in the picture). hole-test.js looks straight down and misses these.
//   (await import('/.claude/skills/build-zone/scripts/back-test.js')).default(8300, 8900)   // metres, inside what is loaded
import * as THREE from 'three';
export default function backs(a, b, { step = 3, high = [0.5, 1.6, 4, 8, 14], turn = [-0.9, -0.3, 0.3, 0.9], far = 120 } = {}) {
  const c = __dev.course(), ms = [], rc = new THREE.Raycaster(), out = [], t0 = performance.now(), v = new THREE.Vector3(); let rays = 0; rc.far = far; c.group.updateMatrixWorld();
  c.group.traverse((o) => { if (o.isMesh && o.name === 'headland' && o.material.side !== THREE.DoubleSide) ms.push(o); });
  const side = ms.map((o) => o.material); const both = new Map(); for (const m of new Set(side)) { both.set(m, m.side); m.side = THREE.DoubleSide; }
  try { for (let m = a; m < b && performance.now() - t0 < 24000; m += step) { const p = c.at(m, 0), y = c.ground(p.x, p.z).y; for (const s of [-1, 1]) for (const h of high) for (const t of turn) { rays++; v.set(s * Math.cos(t), h > 3 ? 0.35 : 0.02, Math.sin(t)).normalize(); rc.set(new THREE.Vector3(p.x, y + Math.min(h, 2.5), p.z), v.clone().setY(h / 14).normalize()); const g = rc.intersectObjects(ms, false)[0]; if (g && g.face.normal.dot(rc.ray.direction) > 0) out.push([m, s, h, +g.distance.toFixed(1)]); } } }
  finally { for (const [m, s] of both) m.side = s; }
  return { rays, backs: out.length, ms: Math.round(performance.now() - t0), first: out.slice(0, 10) };
}
