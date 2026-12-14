// Second pass over the converted cars (tools/lowpoly-convert.mjs output): coarsens each
// body on a grid so it keeps its overall shape but loses the original's fine detail.
//
//   node tools/lowpoly-simplify.mjs <in dir> [cell metres = 0.08] [car...]
//
// Run a copy from the scratch folder that has the npm deps. <in dir> holds the converter's <car>_lp.glb files (as at commit 187e70e); the coarsened
// copies are written over assets/models/*/<car>_lp.glb. Same npm deps as the converter.
//
// Every vertex snaps to the mean of its grid cell. The cells are shared by all colour
// blocks, so where paint meets trim or glass the edges still meet (no cracks). Triangles
// that collapse are dropped; where faces of two blocks land on the same cells, glass and
// lamps win. Symmetric cars (all of them so far) are done on the left half and mirrored,
// with vertices on the centre plane kept on it. Wheels are left alone.
import { NodeIO } from '@gltf-transform/core';
import { ALL_EXTENSIONS } from '@gltf-transform/extensions';
import { MeshoptSimplifier as S } from 'meshoptimizer';
import fs from 'fs';

await S.ready;
// The panel pass: keep at most this share of the clustered triangles, stop past this
// error (share of the car's size), and how much a colour edge resists moving.
const MERGE = { keep: +(process.env.KEEP ?? 0.13), error: +(process.env.ERR ?? 0.04), colour: +(process.env.COLOUR ?? 0.25) };

const io = new NodeIO().registerExtensions(ALL_EXTENSIONS);
const [IN, cellArg, ...only] = process.argv.slice(2);
const h = +(cellArg || 0.08), eps = 1e-4;
const GAME = 'C:/Users/HP/Documents/racing/assets/models/'; // (as the converter's ROOT)
const where = {};
for (const d of fs.readdirSync(GAME)) for (const f of fs.readdirSync(GAME + d)) if (f.endsWith('_lp.glb')) where[f] = GAME + d + '/' + f;
const RANK = { glass: 0, head: 1, tail: 2, amber: 3, caliper: 4, metal: 5, paint: 6, trim: 7 };
const LAMPS = new Set(['head', 'tail', 'amber']);
const IDENTITY = [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1];

for (const f of fs.readdirSync(IN).filter((f) => f.endsWith('_lp.glb'))) {
  const car = f.replace('_lp.glb', '');
  if (only.length && !only.includes(car)) continue;
  const doc = await io.read(IN + '/' + f);
  const blocks = [];
  for (const n of doc.getRoot().listNodes()) {
    if (!n.getMesh() || /^Wheel_/.test(n.getName())) continue;
    if (n.getWorldMatrix().some((v, i) => Math.abs(v - IDENTITY[i]) > 1e-6)) throw new Error(`${f}: ${n.getName()} not at identity`);
    blocks.push(...n.getMesh().listPrimitives());
  }
  // Vertices welded within each block; triangles remember their block.
  // Lamp corners (and the body corners on them) are kept exactly where the original had them.
  const pos = [], tris = [], exact = new Set();
  blocks.forEach((p, b) => {
    const lamp = LAMPS.has(p.getMaterial()?.getName());
    const P = p.getAttribute('POSITION').getArray(), I = p.getIndices()?.getArray();
    const weld = new Map(), local = [];
    for (let v = 0; v < P.length / 3; v++) {
      const k = `${Math.round(P[3 * v] * 1e5)},${Math.round(P[3 * v + 1] * 1e5)},${Math.round(P[3 * v + 2] * 1e5)}`;
      if (!weld.has(k)) { weld.set(k, pos.length / 3); pos.push(P[3 * v], P[3 * v + 1], P[3 * v + 2]); }
      local.push(weld.get(k));
      if (lamp) exact.add(k);
    }
    const n = I ? I.length : P.length / 3;
    for (let i = 0; i < n; i += 3) {
      const t = [0, 1, 2].map((k) => local[I ? I[i + k] : i + k]);
      if (t[0] !== t[1] && t[1] !== t[2] && t[0] !== t[2]) tris.push({ t, b });
    }
  });
  const X = (v) => pos[3 * v], cx = ({ t }) => (X(t[0]) + X(t[1]) + X(t[2])) / 3;
  const spans = tris.some(({ t }) => Math.min(...t.map(X)) < -eps && Math.max(...t.map(X)) > eps);
  const left = tris.filter((t) => cx(t) > eps), right = tris.filter((t) => cx(t) < -eps).length;
  const sym = !spans && Math.abs(left.length - right) <= 0.01 * tris.length;
  const work = sym ? tris.filter((t) => cx(t) >= -eps) : tris;

  // Cells (centre-plane vertices in their own cells, pinned to x = 0; lamp corners each
  // in a cell of their own, so they stay put).
  const gridKey = (v) => [0, 1, 2].map((a) => Math.floor(pos[3 * v + a] / h)).join(',');
  const posKey = (v) => [0, 1, 2].map((a) => Math.round(pos[3 * v + a] * 1e5)).join(',');
  const lampCells = new Set();
  for (let v = 0; v < pos.length / 3; v++) if (exact.has(posKey(v))) lampCells.add(gridKey(v));
  const cells = new Map(), cellOf = new Int32Array(pos.length / 3);
  for (let v = 0; v < pos.length / 3; v++) {
    const on = sym && Math.abs(X(v)) <= eps;
    // (anything sharing a cell with a lamp stays put too, so the housing keeps clear of the lens)
    const pk = posKey(v), fixed = lampCells.has(gridKey(v));
    const k = fixed ? 'x' + pk : (on ? 'p' : '') + gridKey(v);
    let c = cells.get(k);
    if (!c) cells.set(k, (c = { s: [0, 0, 0], n: 0, id: cells.size, on, fixed }));
    for (let a = 0; a < 3; a++) c.s[a] += pos[3 * v + a];
    c.n++; cellOf[v] = c.id;
  }
  const at = [], fixedCell = [];
  for (const c of cells.values()) { at[c.id] = [c.on ? 0 : c.s[0] / c.n, c.s[1] / c.n, c.s[2] / c.n]; fixedCell[c.id] = c.fixed; }

  const rank = ({ b }) => RANK[blocks[b].getMaterial()?.getName()] ?? 9;
  const seen = new Set(), kept = [];
  for (const tri of [...work].sort((a, b) => rank(a) - rank(b))) {
    const r = tri.t.map((v) => cellOf[v]);
    if (r[0] === r[1] || r[1] === r[2] || r[0] === r[2]) continue;
    const m = r.indexOf(Math.min(...r)), key = [r[m], r[(m + 1) % 3], r[(m + 2) % 3]].join(); // same winding, any start
    if (seen.has(key)) continue;
    seen.add(key);
    kept.push({ r, b: tri.b });
  }

  // Then merge the grid's small facets into broad flat panels of even size: edge collapse over the
  // clustered surface, one vertex per (cell, block) so colour edges stay put unless the
  // shape is worth more; vertices on the centre plane, and the lamps, stay locked.
  const vid = new Map(), vp = [], vb = [], va = [], lock = [];
  const vert = (c, b) => {
    const k = c * blocks.length + b;
    if (!vid.has(k)) {
      vid.set(k, vb.length); vp.push(...at[c]); vb.push(b); lock.push((sym && at[c][0] === 0) || fixedCell[c] ? 1 : 0);
      for (let i = 0; i < blocks.length; i++) va.push(i === b ? 1 : 0);
    }
    return vid.get(k);
  };
  const idx = new Uint32Array(kept.flatMap(({ r, b }) => r.map((c) => vert(c, b))));
  const stuck = kept.filter(({ r }) => r.every((c) => fixedCell[c])).length; // (the lamps: not counted against the budget)
  const [res] = S.simplifyWithAttributes(idx, new Float32Array(vp), 3, new Float32Array(va), blocks.length,
    blocks.map(() => MERGE.colour), new Uint8Array(lock), 3 * (stuck + Math.floor((idx.length / 3 - stuck) * MERGE.keep)), MERGE.error, ['Permissive', ...(process.env.REG === '0' ? [] : ['Regularize'])]);
  const out = blocks.map(() => []);
  for (let i = 0; i < res.length; i += 3) {
    const t = [res[i], res[i + 1], res[i + 2]];
    const b = vb[t[1]] === vb[t[2]] ? vb[t[1]] : vb[t[0]]; // the block most of its corners came from
    const P = t.map((v) => vp.slice(3 * v, 3 * v + 3));
    out[b].push(...P.flat());
    if (sym && P.some((p) => Math.abs(p[0]) > eps)) for (const p of [P[0], P[2], P[1]]) out[b].push(-p[0], p[1], p[2]);
  }

  const buf = doc.getRoot().listBuffers()[0];
  blocks.forEach((p, b) => {
    const P = new Float32Array(out[b]);
    p.setAttribute('POSITION', doc.createAccessor().setType('VEC3').setArray(P).setBuffer(buf))
      .setIndices(doc.createAccessor().setType('SCALAR').setArray(Uint32Array.from({ length: P.length / 3 }, (_, i) => i)).setBuffer(buf));
  });
  for (const a of doc.getRoot().listAccessors()) if (a.listParents().length === 1) a.dispose(); // no longer used
  await io.write(where[f], doc);
  console.log(car, sym ? 'mirrored' : 'asymmetric', tris.length, '->', out.reduce((s, o) => s + o.length / 9, 0), 'body triangles');
}
