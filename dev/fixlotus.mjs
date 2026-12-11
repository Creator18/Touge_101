// Lotus Elise source fix-up before lowpoly-convert: the doors are posed open and the front
// wheels steered. Doors are swung shut about their hinge (found by doorhinge.mjs: the
// door's front edge on the body, x +-72, z -56 in model units), not about the node origin.
import { NodeIO } from '@gltf-transform/core';
import { ALL_EXTENSIONS } from '@gltf-transform/extensions';
const io = new NodeIO().registerExtensions(ALL_EXTENSIONS);
const doc = await io.read(process.argv[2]);
const DOORS = JSON.parse(process.argv[4] || '{}');
for (const n of doc.getRoot().listNodes()) {
  const name = n.getName();
  if (DOORS[name]) { n.setTranslation(DOORS[name].T); n.setRotation(DOORS[name].R); }
  if (name === 'LOTUS:Layer2_(2)') n.setRotation([0, 0, 0, 1]);
  if (name === 'LOTUS:Layer2_(1)') n.setRotation([0, 1, 0, 0]);
  if (name === 'Light' || name === 'Camera' || name === 'TARGET') n.dispose();
}
await io.write(process.argv[3], doc);
