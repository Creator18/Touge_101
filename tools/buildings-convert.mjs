// City buildings from the two Sketchfab packs into one small file for world.js:
//
//   node tools/buildings-convert.mjs   (run where @gltf-transform/core and meshoptimizer resolve)
//
// assets/source/skyscraper_bliuds.glb: 14 pastel towers, one mesh each (the ground disc and
// the 99 m wavy block are left out). assets/source/low_poly_skyscrapers.glb: 6 dark glass
// towers merged into a few meshes by part (frames, windows, roof...), split here by where
// they stand. Each building comes out as one node `bld_<n>` with a mesh per colour, its
// base centred on the origin, y up, cut down to a triangle budget.
import { NodeIO, Document } from '@gltf-transform/core';
import { ALL_EXTENSIONS } from '@gltf-transform/extensions';
import { MeshoptSimplifier } from 'meshoptimizer';

const ROOT = new URL('..', import.meta.url).pathname.replace(/^\/(\w:)/, '$1');
const io = new NodeIO().registerExtensions(ALL_EXTENSIONS);
await MeshoptSimplifier.ready;

// Triangles of a node in world space: { pos: Float32Array (xyz per vertex), idx: Uint32Array, colour }.
function partOf(node) {
  const W = node.getWorldMatrix(), out = [];
  for (const p of node.getMesh().listPrimitives()) {
    const a = p.getAttribute('POSITION'), n = a.getCount(), pos = new Float32Array(n * 3), v = [];
    for (let i = 0; i < n; i++) {
      a.getElement(i, v);
      pos[i * 3] = W[0] * v[0] + W[4] * v[1] + W[8] * v[2] + W[12];
      pos[i * 3 + 1] = W[1] * v[0] + W[5] * v[1] + W[9] * v[2] + W[13];
      pos[i * 3 + 2] = W[2] * v[0] + W[6] * v[1] + W[10] * v[2] + W[14];
    }
    const idx = p.getIndices() ? Uint32Array.from(p.getIndices().getArray()) : Uint32Array.from({ length: n }, (_, i) => i);
    out.push({ pos, idx, colour: p.getMaterial()?.getBaseColorFactor().slice(0, 3) ?? [0.7, 0.7, 0.7] });
  }
  return out;
}

// Weld by position, then cut to `target` triangles (flat-shaded in game, so no normals kept).
function simplify({ pos, idx, colour }, target, error = 0.02) {
  const key = new Map(), remap = new Uint32Array(pos.length / 3), wp = [];
  for (let i = 0; i < remap.length; i++) {
    const k = `${pos[i * 3].toFixed(4)},${pos[i * 3 + 1].toFixed(4)},${pos[i * 3 + 2].toFixed(4)}`;
    if (!key.has(k)) { key.set(k, wp.length / 3); wp.push(pos[i * 3], pos[i * 3 + 1], pos[i * 3 + 2]); }
    remap[i] = key.get(k);
  }
  let ix = idx.map((i) => remap[i]);
  const p = new Float32Array(wp);
  if (ix.length / 3 > target) [ix] = MeshoptSimplifier.simplify(ix, p, 3, target * 3, error, []);
  return { pos: p, idx: ix, colour };
}

const buildings = []; // [{ parts: [{pos, idx, colour}] }]

// Pastel towers.
{
  const doc = await io.read(`${ROOT}/assets/source/skyscraper_bliuds.glb`);
  for (const n of doc.getRoot().listNodes()) {
    if (!n.getMesh() || /Circle3D_6|Circle3D_2_/.test(n.getName())) continue;
    buildings.push({ parts: partOf(n).map((q) => simplify(q, 1800)) });
  }
}
// Glass towers: every part's triangles go to the tower whose footprint their centre is in.
{
  const doc = await io.read(`${ROOT}/assets/source/low_poly_skyscrapers.glb`);
  const parts = doc.getRoot().listNodes().filter((n) => n.getMesh()).flatMap(partOf);
  // Footprints: gaps along x between the window panes' triangle centres.
  const cx = (q, t) => (q.pos[q.idx[t] * 3] + q.pos[q.idx[t + 1] * 3] + q.pos[q.idx[t + 2] * 3]) / 3;
  const xs = [];
  for (const q of parts) for (let t = 0; t < q.idx.length; t += 3) xs.push(cx(q, t));
  xs.sort((a, b) => a - b);
  const cuts = [];
  for (let i = 1; i < xs.length; i++) if (xs[i] - xs[i - 1] > 0.3) cuts.push((xs[i] + xs[i - 1]) / 2);
  const towers = Array.from({ length: cuts.length + 1 }, () => []);
  for (const q of parts) {
    const per = towers.map(() => []);
    for (let t = 0; t < q.idx.length; t += 3) {
      const k = cuts.filter((c) => c < cx(q, t)).length;
      per[k].push(q.idx[t], q.idx[t + 1], q.idx[t + 2]);
    }
    per.forEach((ix, k) => ix.length && towers[k].push({ pos: q.pos, idx: Uint32Array.from(ix), colour: q.colour }));
  }
  // (only the frames are cut down: dark bars, where a lost one doesn't show; cut, the panes open holes)
  for (const t of towers) {
    const parts = t.map((q) => q.colour[0] < 0.01 ? simplify(q, 900, 0.002) : simplify(q, Infinity));
    // The panes lie in the wall's own plane (they flicker through it): 1 cm out from the wall.
    const lo = [Infinity, Infinity], hi = [-Infinity, -Infinity];
    for (const q of parts) for (const v of q.idx) for (const [a, k] of [[0, 0], [2, 1]]) { lo[k] = Math.min(lo[k], q.pos[v * 3 + a]); hi[k] = Math.max(hi[k], q.pos[v * 3 + a]); }
    const c = [(lo[0] + hi[0]) / 2, (lo[1] + hi[1]) / 2], h = [(hi[0] - lo[0]) / 2, (hi[1] - lo[1]) / 2];
    for (const q of parts.filter((q) => q.colour[2] > 0.5)) for (let v = 0; v < q.pos.length / 3; v++) {
      const dx = (q.pos[v * 3] - c[0]) / h[0], dz = (q.pos[v * 3 + 2] - c[1]) / h[1];
      if (Math.abs(dx) > Math.abs(dz)) q.pos[v * 3] += Math.sign(dx) * 0.01; else q.pos[v * 3 + 2] += Math.sign(dz) * 0.01;
    }
    buildings.push({ parts });
  }
}

// Out: base centred on the origin, one node per building.
const out = new Document(), buf = out.createBuffer(), scene = out.createScene();
const mats = new Map();
const matOf = (c) => {
  const k = c.map((x) => x.toFixed(3)).join();
  if (!mats.has(k)) mats.set(k, out.createMaterial(k).setBaseColorFactor([...c, 1]));
  return mats.get(k);
};
let total = 0;
buildings.forEach((b, i) => {
  const lo = [Infinity, Infinity, Infinity], hi = [-Infinity, -Infinity, -Infinity];
  for (const q of b.parts) for (const v of q.idx) for (let a = 0; a < 3; a++) { lo[a] = Math.min(lo[a], q.pos[v * 3 + a]); hi[a] = Math.max(hi[a], q.pos[v * 3 + a]); }
  const at = [(lo[0] + hi[0]) / 2, lo[1], (lo[2] + hi[2]) / 2];
  const mesh = out.createMesh(`bld_${i}`);
  for (const q of b.parts) {
    if (!q.idx.length) continue;
    const used = [...new Set(q.idx)], to = new Map(used.map((v, k) => [v, k]));
    const pos = new Float32Array(used.length * 3);
    used.forEach((v, k) => { for (let a = 0; a < 3; a++) pos[k * 3 + a] = q.pos[v * 3 + a] - at[a]; });
    mesh.addPrimitive(out.createPrimitive()
      .setAttribute('POSITION', out.createAccessor().setType('VEC3').setArray(pos).setBuffer(buf))
      .setIndices(out.createAccessor().setType('SCALAR').setArray(Uint32Array.from(q.idx, (v) => to.get(v))).setBuffer(buf))
      .setMaterial(matOf(q.colour)));
    total += q.idx.length / 3;
  }
  scene.addChild(out.createNode(`bld_${i}`).setMesh(mesh));
  console.log(`bld_${i}`, hi.map((x, a) => (x - lo[a]).toFixed(1)).join(' x '), b.parts.reduce((s, q) => s + q.idx.length / 3, 0), 'tris');
});
await io.write(`${ROOT}/assets/models/buildings/buildings.glb`, out);
console.log(buildings.length, 'buildings,', total, 'triangles');
