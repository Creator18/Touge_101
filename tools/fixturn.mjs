// Sources that sit turned in their scene: turn them about y so the nose looks along +z, wind
// the triangles of mirrored parts (nodes scaled -1) the other way so a face's winding says which
// way it looks, and drop the textures (the converter reads only geometry).
//   node fixturn.mjs <in.glb> <out.glb> <yaw°>
//   Ferrari 488 GT3: −37.21 (by its axles, x 0.7959 z −0.6043)    Mercedes-AMG GT3: −90 (nose +x)
import { NodeIO } from '@gltf-transform/core';
import { ALL_EXTENSIONS } from '@gltf-transform/extensions';
const io = new NodeIO().registerExtensions(ALL_EXTENSIONS);
const [,, src, dst, deg] = process.argv;
const doc = await io.read(src);
const phi = (+deg * Math.PI) / 180;
const turn = doc.createNode('turn').setRotation([0, Math.sin(phi / 2), 0, Math.cos(phi / 2)]);
for (const scene of doc.getRoot().listScenes()) { for (const c of scene.listChildren()) { scene.removeChild(c); turn.addChild(c); } scene.addChild(turn); }
for (const t of doc.getRoot().listTextures()) t.dispose();
const det = (m) => m[0] * (m[5] * m[10] - m[6] * m[9]) - m[4] * (m[1] * m[10] - m[2] * m[9]) + m[8] * (m[1] * m[6] - m[2] * m[5]);
const users = new Map();
for (const n of doc.getRoot().listNodes()) if (n.getMesh()) (users.get(n.getMesh()) ?? users.set(n.getMesh(), []).get(n.getMesh())).push(det(n.getWorldMatrix()) < 0);
let flipped = 0;
for (const [mesh, negs] of users) {
  if (!negs.every(Boolean)) continue; // (none here is used both mirrored and not)
  for (const prim of mesh.listPrimitives()) {
    const idx = prim.getIndices(), a = idx.getArray().slice();
    for (let t = 0; t < a.length; t += 3) { const b = a[t + 1]; a[t + 1] = a[t + 2]; a[t + 2] = b; }
    idx.setArray(a);
  }
  flipped++;
}
await io.write(dst, doc);
console.log(`turned ${deg}°, rewound ${flipped} mirrored meshes →`, dst);
