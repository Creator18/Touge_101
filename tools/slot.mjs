// Slot each Lotus door into its opening: centre it on the opening along the car (z), and
// set its outward offset (x) so the door skin's ends sit flush with the body skin just
// ahead of and behind the opening. Input: a fixed file and the doors JSON used for it.
import { NodeIO } from '@gltf-transform/core';
import { ALL_EXTENSIONS } from '@gltf-transform/extensions';
const doc = await new NodeIO().registerExtensions(ALL_EXTENSIONS).read(process.argv[2]);
const DOORS = JSON.parse(process.argv[3]);
const nodes = doc.getRoot().listNodes();
const inv = nodes.find((n) => n.getName() === 'LOTUS:Layer1').getTranslation();
const vertsOf = (re) => { const out = []; for (const n of nodes) { const m = n.getMesh(); if (!m || !re.test(n.getName())) continue; const W = n.getWorldMatrix();
  for (const p of m.listPrimitives()) { const a = p.getAttribute('POSITION'); for (let i = 0; i < a.getCount(); i++) { const v = a.getElement(i, []);
    out.push([0, 1, 2].map((r) => (W[r] * v[0] + W[4 + r] * v[1] + W[8 + r] * v[2] + W[12 + r]) * 100 - inv[r])); } } } return out; };
const body = vertsOf(/Layer(1|6)_CAR\.carros/);
const out = {};
for (const [name, side] of [['LOTUS:Layer7', -1], ['LOTUS:Layer8', 1]]) {
  const door = vertsOf(new RegExp(`Layer${side < 0 ? 7 : 8}_CAR\\.carros`));
  const ys = door.map((v) => v[1]).sort((a, b) => a - b);
  const yA = ys[Math.floor(ys.length * 0.3)], yB = ys[Math.floor(ys.length * 0.7)];
  const zs = door.map((v) => v[2]); const dz = [Math.min(...zs), Math.max(...zs)];
  const band = body.filter((v) => v[1] > yA && v[1] < yB && side * v[0] > 60).map((v) => v[2]).sort((a, b) => a - b);
  let gap = [0, 0];
  for (let i = 1; i < band.length; i++) if (band[i] - band[i - 1] > gap[1] - gap[0] && band[i] > dz[0] - 30 && band[i - 1] < dz[1] + 30) gap = [band[i - 1], band[i]];
  const shiftZ = (gap[0] + gap[1]) / 2 - (dz[0] + dz[1]) / 2;
  // outward offset: body skin just outside the opening vs the door skin's ends (after the z shift)
  const bodyX = body.filter((v) => v[1] > yA && v[1] < yB && side * v[0] > 60 && ((v[2] > gap[0] - 6 && v[2] <= gap[0]) || (v[2] >= gap[1] && v[2] < gap[1] + 6))).map((v) => side * v[0]);
  const doorX = door.filter((v) => v[1] > yA && v[1] < yB && ((v[2] + shiftZ > gap[0] && v[2] + shiftZ < gap[0] + 6) || (v[2] + shiftZ < gap[1] && v[2] + shiftZ > gap[1] - 6))).map((v) => side * v[0]);
  const shiftX = side * (Math.max(...bodyX) - Math.max(...doorX));
  const T = DOORS[name].T;
  out[name] = { T: [T[0] + shiftX, T[1], T[2] + shiftZ], R: DOORS[name].R };
  console.error(name, 'opening', gap.map((v) => v.toFixed(1)).join('..'), 'door', dz.map((v) => v.toFixed(1)).join('..'), '→ shift z', shiftZ.toFixed(1), 'x', shiftX.toFixed(1), 'cm');
}
console.log(JSON.stringify(out));
