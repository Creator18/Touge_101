// Fine-fit the Lotus doors into their openings (after fixlotus.mjs has swung them shut):
// small turns about the hinge and shifts that bring the door skin's vertices closest to
// the body skin around the opening. Prints the door nodes' new T/R (fixlotus.mjs input).
//   node tools/doorfit.mjs assets/source/lotus_fixed.glb '<doors JSON used for it>'
import { NodeIO } from '@gltf-transform/core';
import { ALL_EXTENSIONS } from '@gltf-transform/extensions';
const doc = await new NodeIO().registerExtensions(ALL_EXTENSIONS).read(process.argv[2]);
const DOORS = JSON.parse(process.argv[3]);
const nodes = doc.getRoot().listNodes();
const L1 = nodes.find((n) => n.getName() === 'LOTUS:Layer1');
const inv = L1.getTranslation(); // Layer1 space = (world / 0.01) - its translation (rotations cancel)
const vertsOf = (re) => { const out = []; for (const n of nodes) { const m = n.getMesh(); if (!m || !re.test(n.getName())) continue; const W = n.getWorldMatrix();
  for (const p of m.listPrimitives()) { const a = p.getAttribute('POSITION'); for (let i = 0; i < a.getCount(); i++) { const v = a.getElement(i, []);
    out.push([0, 1, 2].map((r) => (W[r] * v[0] + W[4 + r] * v[1] + W[8 + r] * v[2] + W[12 + r]) * 100 - inv[r])); } } } return out; };
const body = vertsOf(/Layer(1|6)_CAR\.carros/);
const C = 8, grid = new Map(), key = (x, y, z) => `${Math.floor(x / C)},${Math.floor(y / C)},${Math.floor(z / C)}`;
for (const v of body) { const k = key(...v); if (!grid.has(k)) grid.set(k, []); grid.get(k).push(v); }
const near = (v) => { let best = C * C; const [i, j, k] = [Math.floor(v[0] / C), Math.floor(v[1] / C), Math.floor(v[2] / C)];
  for (let a = -1; a <= 1; a++) for (let b = -1; b <= 1; b++) for (let c = -1; c <= 1; c++) for (const q of grid.get(`${i + a},${j + b},${k + c}`) ?? []) { const d = (q[0] - v[0]) ** 2 + (q[1] - v[1]) ** 2 + (q[2] - v[2]) ** 2; if (d < best) best = d; }
  return Math.sqrt(best); };
const out = {};
for (const name of ['LOTUS:Layer7', 'LOTUS:Layer8']) {
  const side = name.endsWith('7') ? 'Layer7' : 'Layer8';
  const all = vertsOf(new RegExp(`${side}_CAR\\.carros`));
  // The door skin's edge: its vertices farthest from the door's middle in the side plane.
  const mid = all.reduce((s, v) => s.map((x, i) => x + v[i] / all.length), [0, 0, 0]);
  const edge = all.filter((v) => Math.hypot(v[1] - mid[1], v[2] - mid[2]) > 0).sort((a, b) => Math.hypot(b[1] - mid[1], b[2] - mid[2]) - Math.hypot(a[1] - mid[1], a[2] - mid[2])).slice(0, 1500);
  const H = [mid[0], 0, edge.reduce((m, v) => Math.min(m, v[2]), 1e9)]; // pivot: the door's front
  const score = (dt, dx, dy, dz) => { const c = Math.cos(dt), s = Math.sin(dt); let sc = 0;
    for (const v of edge) { const x = H[0] + c * (v[0] - H[0]) + s * (v[2] - H[2]) + dx, z = H[2] - s * (v[0] - H[0]) + c * (v[2] - H[2]) + dz; sc += near([x, v[1] + dy, z]); }
    return sc / edge.length; };
  let best = { s: score(0, 0, 0, 0), dt: 0, dx: 0, dy: 0, dz: 0 };
  const base = best.s;
  // coarse to fine
  for (const [stepT, stepX] of [[1, 1], [0.4, 0.4], [0.15, 0.15]]) {
    let improved = true;
    while (improved) { improved = false;
      for (const [a, b, c, d] of [[1,0,0,0],[-1,0,0,0],[0,1,0,0],[0,-1,0,0],[0,0,1,0],[0,0,-1,0],[0,0,0,1],[0,0,0,-1]]) {
        const cand = { dt: best.dt + a * stepT * Math.PI / 180, dx: best.dx + b * stepX, dy: best.dy + c * stepX, dz: best.dz + d * stepX };
        const s = score(cand.dt, cand.dx, cand.dy, cand.dz); if (s < best.s - 1e-4) { best = { s, ...cand }; improved = true; } } }
  }
  const D = DOORS[name], c = Math.cos(best.dt), s = Math.sin(best.dt), T = D.T;
  const T2 = [H[0] + c * (T[0] - H[0]) + s * (T[2] - H[2]) + best.dx, T[1] + best.dy, H[2] - s * (T[0] - H[0]) + c * (T[2] - H[2]) + best.dz];
  const q = [0, Math.sin(best.dt / 2), 0, Math.cos(best.dt / 2)], r = D.R;
  const R2 = [q[3]*r[0]+q[0]*r[3]+q[1]*r[2]-q[2]*r[1], q[3]*r[1]-q[0]*r[2]+q[1]*r[3]+q[2]*r[0], q[3]*r[2]+q[0]*r[1]-q[1]*r[0]+q[2]*r[3], q[3]*r[3]-q[0]*r[0]-q[1]*r[1]-q[2]*r[2]];
  out[name] = { T: T2, R: R2 };
  console.error(name, `edge gap ${base.toFixed(2)} → ${best.s.toFixed(2)} cm`, 'turn', (best.dt * 180 / Math.PI).toFixed(2), '° shift', [best.dx, best.dy, best.dz].map((v) => v.toFixed(1)).join(','), 'cm');
}
console.log(JSON.stringify(out));
