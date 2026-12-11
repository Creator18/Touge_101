// Find each Lotus door's hinge (its front edge where it meets the body, in the open pose)
// and the swing about it that lays the door flush with the side. Prints node T/R to use.
import { NodeIO } from '@gltf-transform/core';
import { ALL_EXTENSIONS } from '@gltf-transform/extensions';
const doc = await new NodeIO().registerExtensions(ALL_EXTENSIONS).read(process.argv[2]);
const qmul = (a, b) => [a[3]*b[0]+a[0]*b[3]+a[1]*b[2]-a[2]*b[1], a[3]*b[1]-a[0]*b[2]+a[1]*b[3]+a[2]*b[0], a[3]*b[2]+a[0]*b[1]-a[1]*b[0]+a[2]*b[3], a[3]*b[3]-a[0]*b[0]-a[1]*b[1]-a[2]*b[2]];
const out = {};
for (const name of ['LOTUS:Layer7', 'LOTUS:Layer8']) {
  const door = doc.getRoot().listNodes().find((n) => n.getName() === name);
  const M = door.getMatrix(); // in Layer1 space, open pose
  const P = [];
  for (const c of door.listChildren()) { const m = c.getMesh(); if (!m) continue; const L = c.getMatrix();
    for (const p of m.listPrimitives()) { const a = p.getAttribute('POSITION'); for (let i = 0; i < a.getCount(); i += 3) { const v = a.getElement(i, []);
      const l = [L[0]*v[0]+L[4]*v[1]+L[8]*v[2]+L[12], L[1]*v[0]+L[5]*v[1]+L[9]*v[2]+L[13], L[2]*v[0]+L[6]*v[1]+L[10]*v[2]+L[14]];
      P.push([M[0]*l[0]+M[4]*l[1]+M[8]*l[2]+M[12], M[1]*l[0]+M[5]*l[1]+M[9]*l[2]+M[13], M[2]*l[0]+M[6]*l[1]+M[10]*l[2]+M[14]]); } } }
  const side = Math.sign(P.reduce((s, p) => s + p[0], 0));
  // Hinge: the door's front edge (front is -z), which stays on the body as it swings.
  const inner = [...P].sort((a, b) => a[2] - b[2]).slice(0, Math.max(10, P.length / 50));
  const H = [inner.reduce((s, p) => s + p[0], 0) / inner.length, 0, inner.reduce((s, p) => s + p[2], 0) / inner.length];
  let best = null;
  // The swing that undoes the file's pose exactly: back to the node's own orientation.
  const q = door.getRotation(), undo = -2 * Math.atan2(q[1], q[3]) * 180 / Math.PI;
  for (const d of [undo]) {
    const t = d * Math.PI / 180, c = Math.cos(t), s = Math.sin(t);
    let lo = 1e9, hi = -1e9, zs = 0;
    for (const [x, , z] of P) { const X = H[0] + c * (x - H[0]) + s * (z - H[2]); const Z = H[2] - s * (x - H[0]) + c * (z - H[2]); lo = Math.min(lo, X); hi = Math.max(hi, X); zs += Z; }
    const zm = zs / P.length;
    if (!best || hi - lo < best.span) best = { d, span: hi - lo, lo, hi, zm };
  }
  const t = best.d * Math.PI / 180, c = Math.cos(t), s = Math.sin(t);
  const T = door.getTranslation();
  const T2 = [H[0] + c * (T[0] - H[0]) + s * (T[2] - H[2]), T[1], H[2] - s * (T[0] - H[0]) + c * (T[2] - H[2])];
  const R2 = qmul([0, Math.sin(t / 2), 0, Math.cos(t / 2)], door.getRotation());
  out[name] = { T: T2, R: R2 };
  // Body skin beside the closed door, for comparison.
  const body = []; for (const n of doc.getRoot().listNodes()) { const m = n.getMesh(); if (!m || !/Layer1_CAR.carros/.test(n.getName())) continue;
    const W = n.getWorldMatrix(), L1 = doc.getRoot().listNodes().find((k) => k.getName() === 'LOTUS:Layer1').getWorldMatrix();
    for (const p of m.listPrimitives()) { const a = p.getAttribute('POSITION'); for (let i = 0; i < a.getCount(); i += 5) { const v = a.getElement(i, []); body.push(v); } } }
  console.log(name, 'hinge', H.map((v) => v.toFixed(1)).join(','), 'swing', best.d, '° → x', best.lo.toFixed(1), '..', best.hi.toFixed(1), 'z mean', best.zm.toFixed(1));
}
console.log(JSON.stringify(out));
