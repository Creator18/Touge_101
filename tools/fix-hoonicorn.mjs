// Hoonicorn prep: the source has no side windows (open, the cabin shows through) — fill
// each side's window opening with a glass pane, set in the frame's own tumblehome.
//   node fix-hoonicorn.mjs <in.glb> <out.glb>
// The opening: cells of a side-on grid that no outer body part covers, between the belt
// and the roof; each pane cell sits at the x the frame has above and below it.
import { NodeIO } from '@gltf-transform/core';
import { ALL_EXTENSIONS } from '@gltf-transform/extensions';
const io = new NodeIO().registerExtensions(ALL_EXTENSIONS);
const doc = await io.read(process.argv[2]);
const SKIN = /^(Body_Paint|Sticker_\d+|Glossy_Black|Chassis|Carbon_Fiber_\d|Under_Shell|Glass)$/;
const mul = (m, p) => [m[0]*p[0]+m[4]*p[1]+m[8]*p[2]+m[12], m[1]*p[0]+m[5]*p[1]+m[9]*p[2]+m[13], m[2]*p[0]+m[6]*p[1]+m[10]*p[2]+m[14]];
const S = 0.03, Y0 = 2.1, Y1 = 3.5, Z0 = -1.2, Z1 = 5.6, NY = Math.round((Y1 - Y0) / S), NZ = Math.round((Z1 - Z0) / S);
const X = new Float32Array(NY * NZ).fill(-1); // outermost x of a skin part over each cell (left side, x > 0)
let glassMat = null;
for (const node of doc.getRoot().listNodes()) { const mesh = node.getMesh(); if (!mesh) continue; const M = node.getWorldMatrix();
  for (const prim of mesh.listPrimitives()) { const n = prim.getMaterial()?.getName() ?? ''; if (n === 'Glass') glassMat = prim.getMaterial(); if (!SKIN.test(n)) continue;
    const pos = prim.getAttribute('POSITION'), idx = prim.getIndices();
    for (let t = 0; t < idx.getCount(); t += 3) {
      const v = [0,1,2].map((q) => mul(M, pos.getElement(idx.getScalar(t+q), [])));
      if (v.some((p) => p[0] < 1.3)) continue; // outer skin of the left side only
      const ylo = Math.max(0, Math.floor((Math.min(...v.map((p) => p[1])) - Y0) / S)), yhi = Math.min(NY - 1, Math.ceil((Math.max(...v.map((p) => p[1])) - Y0) / S));
      const zlo = Math.max(0, Math.floor((Math.min(...v.map((p) => p[2])) - Z0) / S)), zhi = Math.min(NZ - 1, Math.ceil((Math.max(...v.map((p) => p[2])) - Z0) / S));
      const [a, b, c] = v, d = (b[2]-a[2])*(c[1]-a[1]) - (c[2]-a[2])*(b[1]-a[1]);
      if (Math.abs(d) < 1e-12) continue;
      for (let iy = ylo; iy <= yhi; iy++) for (let iz = zlo; iz <= zhi; iz++) {
        const y = Y0 + (iy + 0.5) * S, z = Z0 + (iz + 0.5) * S;
        const l1 = ((z-a[2])*(c[1]-a[1]) - (c[2]-a[2])*(y-a[1])) / d, l2 = ((b[2]-a[2])*(y-a[1]) - (z-a[2])*(b[1]-a[1])) / d;
        if (l1 < -0.02 || l2 < -0.02 || l1 + l2 > 1.02) continue;
        const x = a[0] + l1 * (b[0]-a[0]) + l2 * (c[0]-a[0]);
        X[iy * NZ + iz] = Math.max(X[iy * NZ + iz], x);
      }
    }
  } }
if (process.env.MAP) for (let iy = NY - 1; iy >= 0; iy -= 2) { let s = ""; for (let iz = 0; iz < NZ; iz += 3) s += X[iy * NZ + iz] < 0 ? "." : "#"; console.log((Y0 + iy * S).toFixed(2), s); }
// Per column: the belt (covered run reaching up from Y0) and the roof (covered run down from Y1).
const pane = [];
for (let iz = 0; iz < NZ; iz++) {
  let belt = 0; while (belt < NY && X[belt * NZ + iz] >= 0) belt++;
  let top = NY - 1; while (top >= 0 && X[top * NZ + iz] < 0) top--; // the roof skin
  let roof = top; while (roof >= 0 && X[roof * NZ + iz] >= 0) roof--;
  if (belt === 0 || top < 0 || roof < belt) continue; // no opening in this column
  // the opening: the whole uncovered run, frame to frame (small covered islands inside — the cage seen side-on doesn't count: it's at x < 1.3)
  const xb = X[(belt - 1) * NZ + iz], xr = X[(roof + 1) * NZ + iz];
  const yb = Y0 + belt * S, yr = Y0 + (roof + 1) * S;
  pane.push({ iz, yb, yr, xb, xr });
}
console.log('columns with an opening', pane.length, pane.length ? `z ${(Z0 + pane[0].iz * S).toFixed(2)}..${(Z0 + (pane.at(-1).iz + 1) * S).toFixed(2)}` : '');
// Quads between neighbouring columns (only where both have an opening), inset a touch inside the frame.
const P = [], I = [];
const put = (x, y, z) => (P.push(x, y, z), P.length / 3 - 1);
for (let k = 0; k + 1 < pane.length; k++) {
  const p = pane[k], q = pane[k + 1]; if (q.iz !== p.iz + 1) continue;
  const z0 = Z0 + (p.iz + 0.5) * S, z1 = Z0 + (q.iz + 0.5) * S, inset = 0.01;
  for (const side of [1, -1]) {
    const a = put(side * (p.xb - inset), p.yb - S, z0), b = put(side * (q.xb - inset), q.yb - S, z1);
    const c = put(side * (q.xr - inset), q.yr + S, z1), d = put(side * (p.xr - inset), p.yr + S, z0);
    if (side > 0) I.push(a, c, b, a, d, c); else I.push(a, b, c, a, c, d); // facing out
  }
}
const buf = doc.getRoot().listBuffers()[0];
const prim = doc.createPrimitive()
  .setAttribute('POSITION', doc.createAccessor().setType('VEC3').setArray(new Float32Array(P)).setBuffer(buf))
  .setIndices(doc.createAccessor().setType('SCALAR').setArray(new Uint32Array(I)).setBuffer(buf))
  .setMaterial(glassMat);
doc.getRoot().listScenes()[0].addChild(doc.createNode('SideWindows').setMesh(doc.createMesh('SideWindows').addPrimitive(prim)));
// The honeycomb grille (16 k triangles of hex holes, one part of Object_64): quadric
// collapse can't close its holes, so it would drag the whole trim block into the
// crumpling fallback. In its place a solid sheet over its front face.
{
  const node = doc.getRoot().listNodes().find((n) => n.getName() === 'Object_64');
  const M = node.getWorldMatrix(), gp = node.getMesh().listPrimitives()[0];
  const pos = gp.getAttribute('POSITION'), idx = gp.getIndices();
  const key = (i) => pos.getElement(i, []).map((v) => Math.round(v * 300)).join(',');
  const par = new Map(), f = (a) => { while (par.get(a) !== a) { par.set(a, par.get(par.get(a))); a = par.get(a); } return a; };
  for (let t = 0; t < idx.getCount(); t += 3) { const k = [0, 1, 2].map((q) => key(idx.getScalar(t + q))); for (const x of k) if (!par.has(x)) par.set(x, x); par.set(f(k[1]), f(k[0])); par.set(f(k[2]), f(k[0])); }
  const size = new Map(); for (let t = 0; t < idx.getCount(); t += 3) { const r = f(key(idx.getScalar(t))); size.set(r, (size.get(r) ?? 0) + 1); }
  const big = [...size].sort((a, b) => b[1] - a[1])[0][0];
  const keep = [], G = 0.04, gx0 = -1.6, gy0 = 1.4, GX = Math.round(3.2 / G), GY = Math.round(0.6 / G), Zc = new Float32Array(GX * GY).fill(-1e9);
  for (let t = 0; t < idx.getCount(); t += 3) {
    const tri = [0, 1, 2].map((q) => idx.getScalar(t + q));
    if (f(key(tri[0])) !== big) { keep.push(...tri); continue; }
    for (const i of tri) { const v = mul(M, pos.getElement(i, [])); const cx = Math.floor((v[0] - gx0) / G), cy = Math.floor((v[1] - gy0) / G);
      if (cx >= 0 && cx < GX && cy >= 0 && cy < GY) Zc[cy * GX + cx] = Math.max(Zc[cy * GX + cx], v[2]); }
  }
  gp.setIndices(doc.createAccessor().setType('SCALAR').setArray(new Uint32Array(keep)).setBuffer(doc.getRoot().listBuffers()[0]));
  const Q = [], J = [], at = new Map();
  const vtx = (cx, cy) => { const k = cy * GX + cx; if (!at.has(k)) { at.set(k, Q.length / 3); Q.push(gx0 + (cx + 0.5) * G, gy0 + (cy + 0.5) * G, Zc[k]); } return at.get(k); };
  const on = (cx, cy) => Zc[cy * GX + cx] > -1e8;
  for (let cy = 0; cy + 1 < GY; cy++) for (let cx = 0; cx + 1 < GX; cx++) {
    if (!on(cx, cy) || !on(cx + 1, cy) || !on(cx + 1, cy + 1) || !on(cx, cy + 1)) continue;
    const a = vtx(cx, cy), b = vtx(cx + 1, cy), c = vtx(cx + 1, cy + 1), d = vtx(cx, cy + 1);
    J.push(a, b, c, a, c, d); // facing +z, out of the nose
  }
  const sheet = doc.createPrimitive()
    .setAttribute('POSITION', doc.createAccessor().setType('VEC3').setArray(new Float32Array(Q)).setBuffer(buf))
    .setIndices(doc.createAccessor().setType('SCALAR').setArray(new Uint32Array(J)).setBuffer(buf))
    .setMaterial(gp.getMaterial());
  doc.getRoot().listScenes()[0].addChild(doc.createNode('GrilleSheet').setMesh(doc.createMesh('GrilleSheet').addPrimitive(sheet)));
  console.log('grille: dropped', size.get(big), 'triangles, sheet', J.length / 3);
}
// The scoops in the rear quarters (they feed the radiators in the back) open straight
// into the car: a dark plate behind each, a little inside the skin.
{
  const mat = doc.getRoot().listMaterials().find((m) => m.getName() === 'Glossy_Black');
  const x = 2.1, y0 = 0.5, y1 = 2.4, z0 = 0.7, z1 = 3.3; // (raw units: car x 0.77 m, y 0.18-0.88 m, z -1.08 to -0.13 m)
  const Q = [x, y0, z0, x, y0, z1, x, y1, z1, x, y1, z0, -x, y0, z0, -x, y0, z1, -x, y1, z1, -x, y1, z0];
  const J = [0, 2, 1, 0, 3, 2, 4, 5, 6, 4, 6, 7]; // facing out of each side
  const p = doc.createPrimitive()
    .setAttribute('POSITION', doc.createAccessor().setType('VEC3').setArray(new Float32Array(Q)).setBuffer(buf))
    .setIndices(doc.createAccessor().setType('SCALAR').setArray(new Uint32Array(J)).setBuffer(buf)).setMaterial(mat);
  doc.getRoot().listScenes()[0].addChild(doc.createNode('ScoopBacks').setMesh(doc.createMesh('ScoopBacks').addPrimitive(p)));
}
await io.write(process.argv[3], doc);
console.log('wrote', process.argv[3], I.length / 3, 'pane triangles');
