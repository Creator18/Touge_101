// Has anything in Japan moved? Sums every vertex near four places on three roads and compares with what they were (build-zone).
//   (await import('/.claude/skills/build-zone/scripts/japan-sum.js')).default()      just after a reload, seasons and time as they are
// Returns [] when all is the same. If a change to Japan was meant, put the new numbers here.
const WAS = [[7, 800, 1156253, -67279815, 21845497], [42, 700, 1476405, 5797591, 31065730], [101, 900, 1369081, 37568989, 44605849], [101, 2400, 355176, 10679210, 6168692]]; // (G8b: one tunnel's hill comes down to the land before its mouth, 100 triangles more. Before that: Greece opened: its far land is counted too, all else the same. Before that: 1 January 2027, after the tunnels' first half metre of lining came back; otherwise the same as 67fd131)
export default async function sums(world = '/src/world/world.js') { // (or an older copy of the code served beside it: compare the two before blaming a change)
  await (await import('./ready.js')).default(); const THREE = await import('three'), W = await import(world), cam = new THREE.PerspectiveCamera(60, 16 / 9, 0.5, 12000), out = []; let c = null, seed = null;
  for (const [s, m, ...was] of WAS) {
    if (s !== seed) { c?.dispose?.(); c = W.createWorld(s, { style: 'coast' }); seed = s; }
    const p = c.at(m, 0), q = c.at(m + 40, 0); cam.position.set(p.x, p.y + 2, p.z); cam.lookAt(q.x, p.y + 2, q.z); cam.updateMatrixWorld();
    for (let k = 0; k < 400; k++) { c.update(0.016, cam); if (k > 3 && !c.building?.() && !c.streaming?.()) break; await 0; }
    let n = 0, x = 0, y = 0; const z0 = c.at(m - 200, 0).z, z1 = c.at(m + 500, 0).z;
    c.group.traverse((o) => { const a = o.isMesh && o.geometry.attributes.position; if (!a || o.name === 'surf' || o.name === 'sea' || o.position.lengthSq() > 0) return; for (let k = 0; k < a.count; k++) { const z = a.getZ(k); if (z > z0 && z < z1) { n++; x += a.getX(k); y += a.getY(k); } } });
    const now = [n, Math.round(x), Math.round(y)]; if (now.some((v, k) => v !== was[k])) out.push({ seed: s, m, was, now });
  }
  c?.dispose?.(); return out;
}
