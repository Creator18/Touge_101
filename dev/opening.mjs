// Measure each side's door opening in the body skin (z range with no body vertices on the
// outer side at door height) against the door skin's z range, in Layer1 space (cm).
import { NodeIO } from '@gltf-transform/core';
import { ALL_EXTENSIONS } from '@gltf-transform/extensions';
const doc = await new NodeIO().registerExtensions(ALL_EXTENSIONS).read(process.argv[2]);
const nodes = doc.getRoot().listNodes();
const inv = nodes.find((n) => n.getName() === 'LOTUS:Layer1').getTranslation();
const vertsOf = (re) => { const out = []; for (const n of nodes) { const m = n.getMesh(); if (!m || !re.test(n.getName())) continue; const W = n.getWorldMatrix();
  for (const p of m.listPrimitives()) { const a = p.getAttribute('POSITION'); for (let i = 0; i < a.getCount(); i++) { const v = a.getElement(i, []);
    out.push([0, 1, 2].map((r) => (W[r] * v[0] + W[4 + r] * v[1] + W[8 + r] * v[2] + W[12 + r]) * 100 - inv[r])); } } } return out; };
const body = vertsOf(/Layer(1|6)_CAR\.(carros|black)/);
for (const side of [-1, 1]) {
  const door = vertsOf(new RegExp(`Layer${side < 0 ? 7 : 8}_CAR\\.carros`));
  const ys = door.map((v) => v[1]).sort((a, b) => a - b), zs = door.map((v) => v[2]);
  const yA = ys[Math.floor(ys.length * 0.3)], yB = ys[Math.floor(ys.length * 0.7)];
  const dz = [Math.min(...zs), Math.max(...zs)];
  // body vertices in the band, on this side's outer surface
  const band = body.filter((v) => v[1] > yA && v[1] < yB && side * v[0] > 60).map((v) => v[2]).sort((a, b) => a - b);
  // biggest empty z interval overlapping the door
  let gap = [0, 0];
  for (let i = 1; i < band.length; i++) if (band[i] - band[i - 1] > gap[1] - gap[0] && band[i] > dz[0] - 30 && band[i - 1] < dz[1] + 30) gap = [band[i - 1], band[i]];
  console.log(side < 0 ? 'Layer7' : 'Layer8', 'door z', dz.map((v) => v.toFixed(1)).join('..'), 'len', (dz[1] - dz[0]).toFixed(1), '| opening z', gap.map((v) => v.toFixed(1)).join('..'), 'len', (gap[1] - gap[0]).toFixed(1), '| y band', yA.toFixed(0), yB.toFixed(0));
}
