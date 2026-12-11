// Boils a detailed car model down to the game's low-poly style, offline:
//
//   node tools/lowpoly-convert.mjs <car>        (car: gt86 | sp3 | alpine | rx7 | lotus | cayman | idx, see CARS below)
//
// Needs @gltf-transform/core, @gltf-transform/extensions and meshoptimizer: npm i them in a
// scratch folder and run a copy of this script from there (the game itself has no npm).
//
// Output (assets/models/<car>/<car>_lp.glb), read by lowpoly.js:
//   - exterior only, facing +z, left = +x, wheels on y = 0, in metres;
//   - one mesh per palette block (body_paint, body_trim, ...), its material named after
//     the block, the triangles cut down to a budget (meshoptimizer: quadric collapse,
//     falling back to vertex clustering when parts won't collapse further);
//   - each wheel split out and centred on its hub (Wheel_FL_tyre, Wheel_FL_rim, ...,
//     node at the hub), brake calipers kept with the body (they don't spin);
//   - symmetric (unless a car says asymmetric: true): each body block is cut down the
//     middle, its left half simplified with the centre seam pinned, then mirrored, so
//     the low-poly car is exactly the same both sides; the left wheels are mirrors of
//     the right ones, on hubs placed symmetrically.
// The budgets put every car at ~6 k triangles, like the stylized models in the garage.
import { NodeIO, Document } from '@gltf-transform/core';
import { ALL_EXTENSIONS } from '@gltf-transform/extensions';
import { MeshoptSimplifier } from 'meshoptimizer';

const ROOT = 'C:/Users/HP/Documents/racing/';
// Triangles per block (body) and per wheel part.
const BUDGET = { paint: 2600, trim: 1500, glass: 320, metal: 420, head: 140, tail: 160, amber: 60, caliper: 60 };
const WHEEL_BUDGET = { tyre: 110, rim: 220 };
const WHEEL_BLOCKS = new Set(['tyre', 'rim']);

const CARS = {
  // Toyota GT86 (SketchUp export: units ~1/113 m, nose toward −z, lots of invisible
  // edge-line materials). Blocks by material name, else by colour and transparency.
  gt86: {
    src: 'assets/source/toyota_gt-86.glb', out: 'assets/models/toyota-gt86/gt86_lp.glb',
    tyreDiameter: 0.634, flip: true,
    block(m) {
      const n = m.getName(), [r, g, b, a] = m.getBaseColorFactor();
      if (a < 0.02) return null; // SketchUp edge lines, invisible
      if (n === 'black1') return null; // the black backs of every panel, just under the paint
      if (n === 'body') return 'paint';
      if (n === 'tires') return 'tyre';
      if (n === 'wheel1') return 'rim';
      if (n === 'tail_light' || n === 'textured_reflect') return 'tail';
      if (r > 0.6 && g < 0.1 && b < 0.1) return 'tail';          // red lens / lamp
      if (r > 0.9 && g > 0.25 && g < 0.5 && b < 0.1) return 'amber';
      if (m.getAlphaMode() === 'BLEND' && a < 0.9) return 'glass';
      const lum = (r + g + b) / 3;
      return lum > 0.55 ? 'metal' : 'trim';
    },
    lamps: { headZ: 1.75, tailZ: -1.9 },
    // The cabin: whatever's in it (seats, headliner, dash) dark, so the windows read dark.
    cabin: { x: 0.68, y: [0.35, 1.3], z: [-1.0, 0.75], roofY: 1.1 },
  },
  // Ferrari Daytona SP3 (2.2 M triangles, full interior, metres, nose +z).
  sp3: {
    src: 'C:/Users/HP/AppData/Local/Temp/claude/s/162927695482/scratchpad/sp3/source/fixV.glb', out: 'assets/models/ferrari-daytona-sp3/sp3_lp.glb',
    block(m) {
      return {
        Carpaint: 'paint',
        Carbon_EXT: 'trim', Black_Plastic: 'trim', Metal_Black: 'trim', Black_GLoss: 'trim', Black_Base: 'trim', Grill: 'trim', Rubber: 'trim', material: 'trim', material_54: 'trim',
        Glass: 'glass', window: 'glass',
        Metal_Brushed: 'metal', Chrome: 'metal', Exhaust: 'metal', Mirror: 'metal',
        TYRE: 'tyre', Alloy_Silver: 'rim', DISC: 'rim', Caliper: 'caliper', BREMBO: 'caliper',
      }[m.getName()] ?? null;
    },
    lamps: { headZ: 1.62, headMaxY: 0.8, headMinX: 0.35, tailZ: -2.05, tailMinY: 0.62, from: ['glass', 'metal'] },
    // Thick panels and many shells: as the Lotus, only the outer skin, welded coarser,
    // so quadric collapse reaches the budget instead of the crumpling fallback.
    outerOnly: ['paint', 'trim', 'metal'], weld: 0.003, // (its curved glass is one sheet: keep all of it)
  },
  // 1963 Alpine A110 (low-poly Sketchfab model, but 16 k triangles and rigged: skinning is
  // baked in the bind pose, wheels found by the bone each vertex hangs on).
  alpine: {
    src: 'assets/source/1963_alpine_renault_a110_lp.glb', out: 'assets/models/alpine-a110/alpine_lp.glb',
    block(m) {
      return {
        Paint_metallic: 'paint', Chrom: 'metal', Underbody: 'trim', Headlight: 'head', Glass: 'glass', Rubber: 'tyre',
        Black_plastic: 'trim', Interior_1: 'trim', Interior_2: 'trim', Interior_3: 'trim', Tail_lights: 'tail',
        Orange_plastic: 'amber', Reflector: 'metal', Steel: 'rim', Aluminium: 'rim',
      }[m.getName()] ?? null;
    },
    wheelBone: /^[FB]_wheel/,
  },
  // Mazda RX-7 FD (Sketchfab, Blender export, 34 k triangles, materials unnamed: told
  // apart by looking at each one). Material.005 is a black shell just under the paint;
  // .015 the brake discs (the clean wheels replace them).
  rx7: {
    src: 'assets/source/mazda_rx-7_car.glb', out: 'assets/models/mazda-rx7/rx7_lp.glb',
    tyreDiameter: 0.636,
    block(m) {
      return {
        'Material.007': 'paint', 'Material.003': 'glass', 'Material.006': 'trim', 'Material': 'trim', 'Material.001': 'trim',
        'Material.009': 'metal', 'Material.002': 'metal', 'Material.017': 'metal',
        'Material.008': 'head', 'Material.016': 'tail', 'Material.019': 'tail', 'Material.018': 'amber',
        'Material.011': 'tyre', 'Material.014': 'rim',
      }[m.getName()] ?? null;
    },
    // The smoked lens material is also used up front: only the back end is tail light.
    retag: (b, [, y, z]) => (b === 'tail' && z > -1.6 ? 'trim' : b === 'metal' && z < -1.85 && y > 0.45 ? 'tail' : b),
  },
  // Lotus Elise S1 (Sketchfab "3k followers", FBX in cm, 750 k triangles, nose toward -z).
  // The source has its doors open and front wheels steered: tools/fixlotus.mjs closes the
  // doors about their hinges (tools/doorhinge.mjs finds them) and straightens the wheels first:
  //   node tools/doorhinge.mjs assets/source/3k_followers.glb  → JSON;  node tools/fixlotus.mjs assets/source/3k_followers.glb assets/source/lotus_fixed.glb '<JSON>'
  // Wheels are the Layer2_ nodes (their black is tyre, chrome and logo the rim).
  lotus: {
    src: 'assets/source/lotus_fixed.glb', out: 'assets/models/lotus-elise/elise_lp.glb', flip: true,
    scale: 0.947, // the model is a touch big: to the Elise's 3.78 m
    // Its paint is many separate shells that quadric collapse can't take below ~12 k, and
    // the rough fallback crumples them: a bigger budget keeps the smooth result.
    budget: { paint: 5000 },
    outerOnly: ['paint', 'trim', 'metal', 'glass'], weld: 0.003,
    keepFacing: /Layer9_CAR\.black/, // the hard top: its faces are wound inward
    block(m, node) {
      const n = m.getName().replace('CAR.', '');
      if (/Layer2_/.test(node)) return n === 'black' ? 'tyre' : 'rim';
      return {
        carros: 'paint', black: 'trim', chrome: 'metal', verre: 'glass', logo: 'metal', mirroir: 'metal',
        feu: 'tail', 'feu-2': 'amber', ecusson: 'metal', plaque: 'metal',
        'lamp-avant-bas': 'head', 'lamp-avant-haut': 'head', 'lamp-avant-milieu': 'head',
        'lamp-arr-rouge': 'tail', 'lamp-arr-orange': 'amber', 'lamp-arr-bas': 'metal',
      }[n] ?? null; // gris: the cabin's grey trim, unseen behind dark glass
    },
  },
  // Nissan IDx NISMO (2013 concept; Sketchfab, Blender export): every mesh node is a bare
  // Object_N under a parent that says what it is; the paint and trim are textured.
  idx: {
    src: 'assets/source/nissan_idx_nismo.glb', out: 'assets/models/nissan-idx/idx_lp.glb',
    scale: 1.63, // to the concept's 4.1 m
    straighten: true, // its wheels are modelled with camber and toe (the rears unevenly, 4.5° and 8.6°)
    // Its lamps are painted into the body texture, not modelled apart: the silver strip
    // across the nose is the headlamps, the red strip across the tail the tail lamps.
    uvBlock(b, parent, u, v) {
      const p = parent.replace('NISSAN_IDX_NISMO_', ''), inR = (u0, u1, v0, v1) => u >= u0 && u <= u1 && v >= v0 && v <= v1;
      if (p === 'body_unref_unblend 1.001_10' && inR(0.28, 0.47, 0.62, 0.72)) return 'head';
      if (p === 'body_unref_unblend_9' && inR(0.44, 0.66, 0.6, 0.72)) return 'tail';
      return b;
    },
    block(m, node, parent) {
      const p = parent.replace('NISSAN_IDX_NISMO_', '');
      if (/^TYRE_/.test(p)) return 'tyre';
      if (/^Circle\.0/.test(p)) return 'rim';
      if (/^SPOILER_/.test(p)) return 'trim';
      return {
        body_matte_unblend_1: 'paint', 'body_matte_unblend 1_2': 'trim', 'body_matte_unblend 2_3': 'trim',
        body_ref_blend_6: 'paint', 'body_ref_unblend.001_7': 'paint', 'body_ref_unblend 1_8': 'trim',
        body_unref_unblend_9: 'trim', 'body_unref_unblend 1.001_10': 'trim',
        bonnet_matte_unblend_12: 'paint', bonnet_ref_unblend_13: 'paint', bonnet_unref_unblend_14: 'trim',
        glass_15: 'glass', number_plate_17: 'metal', body_plating_unblend_4: 'metal', 'body_plating_unblend 1_5': 'metal',
      }[p] ?? null; // the dash, a seat, the dash lights, decals: inside, or too small
    },
  },
  // Porsche Cayman S (981), a Sketchfab export (FBX inside, tiny units): generic material
  // names, but its nodes say what each part is.
  cayman: {
    src: 'assets/source/2014_porsche_cayman_s_981.glb', out: 'assets/models/porsche-cayman/cayman_lp.glb',
    tyreDiameter: 0.68,
    block(m, node) {
      const part = node.replace(/^.*Mesh_lod0M_/, '').replace(/_High.*$/, '').replace(/^C:M_BrakeDisc.*/, 'BrakeDisc');
      const mat = m.getName();
      if (part === 'Glass_Lights') return mat.includes('glass_mat') ? 'glass' : 'tail';
      return {
        Paint_Metal: 'paint', Paint_Plastic: 'paint', Chassis: 'trim', Rim: 'rim', Tire: 'tyre',
        Caliper: 'caliper', GlassColor_Red: 'tail', LightCluster: 'head', LightCluster_High_middle: 'head',
        LightRefracted: 'head', Opaque_AluminiumRough_ExhaustGlow: 'trim', LicensePlate: 'metal', // (the black grilles and vents)
        Glass_Mirrors: 'metal',
      }[part] ?? null; // brake discs, badges, the engine: not seen in the low-poly car
    },
    // the light clusters are front and back alike: the back ones are tail lights
    retag: (b, [, , z]) => (b === 'head' && z < 0 ? 'tail' : b),
  },
};

const car = CARS[process.argv[2]];
if (!car) throw new Error(`usage: node tools/lowpoly-convert.mjs <${Object.keys(CARS).join('|')}>`);
await MeshoptSimplifier.ready;
const path = (p) => (p.includes(':') ? p : ROOT + p);
const doc = await new NodeIO().registerExtensions(ALL_EXTENSIONS).read(path(car.src));

// ---- every triangle, in world space: { p: [9], block, wheel (bone-based, alpine) } ----
const mul = (m, p) => [m[0] * p[0] + m[4] * p[1] + m[8] * p[2] + m[12], m[1] * p[0] + m[5] * p[1] + m[9] * p[2] + m[13], m[2] * p[0] + m[6] * p[1] + m[10] * p[2] + m[14]];
const tris = [];
const skipped = new Set();
const parentOf = new Map(); // (some exports name only the parent of each mesh node)
for (const n of doc.getRoot().listNodes()) for (const c of n.listChildren()) parentOf.set(c, n);
for (const node of doc.getRoot().listNodes()) {
  const mesh = node.getMesh();
  if (!mesh) continue;
  const M = node.getWorldMatrix(), skin = node.getSkin();
  const joints = skin?.listJoints(), ibm = skin?.getInverseBindMatrices();
  const jm = joints?.map((j, k) => { const b = ibm.getElement(k, []); const w = j.getWorldMatrix(); const o = new Array(16).fill(0); for (let r = 0; r < 4; r++) for (let c = 0; c < 4; c++) for (let q = 0; q < 4; q++) o[c * 4 + r] += w[q * 4 + r] * b[c * 4 + q]; return o; });
  for (const prim of mesh.listPrimitives()) {
    const mat = prim.getMaterial();
    const block = mat ? car.block(mat, node.getName(), parentOf.get(node)?.getName() ?? '') : null;
    if (!block) { skipped.add(mat?.getName()); continue; }
    const pos = prim.getAttribute('POSITION'), idx = prim.getIndices();
    const UV = car.uvBlock ? prim.getAttribute('TEXCOORD_0') : null, parent = parentOf.get(node)?.getName() ?? '';
    const J = prim.getAttribute('JOINTS_0'), W = prim.getAttribute('WEIGHTS_0');
    const n = idx ? idx.getCount() : pos.getCount();
    const vert = (i) => {
      const p = pos.getElement(i, []);
      if (!skin || !J) return { v: mul(M, p), bone: '' };
      const j = J.getElement(i, []), w = W.getElement(i, []);
      const v = [0, 0, 0]; let best = 0;
      for (let k = 0; k < 4; k++) {
        if (!w[k]) continue;
        const q = mul(jm[j[k]], p);
        for (let c = 0; c < 3; c++) v[c] += q[c] * w[k];
        if (w[k] > w[best]) best = k;
      }
      return { v, bone: joints[j[best]].getName() };
    };
    for (let t = 0; t < n; t += 3) {
      const a = [0, 1, 2].map((k) => vert(idx ? idx.getScalar(t + k) : t + k));
      const bone = car.wheelBone ? a.map((x) => x.bone).find((b) => car.wheelBone.test(b)) ?? '' : '';
      let b = block;
      if (UV) { // lamps painted into a texture: picked out by where they sit on it
        let u = 0, v = 0;
        for (let k = 0; k < 3; k++) { const e = UV.getElement(idx ? idx.getScalar(t + k) : t + k, []); u += e[0] / 3; v += e[1] / 3; }
        b = car.uvBlock(block, parent, u - Math.floor(u), v - Math.floor(v));
      }
      if (b) tris.push({ p: a.flatMap((x) => x.v), block: b, bone, node: node.getName() });
    }
  }
}
// A few broken triangles in some sources (non-finite positions): leave them out.
for (let i = tris.length - 1; i >= 0; i--) if (tris[i].p.some((v) => !Number.isFinite(v))) tris.splice(i, 1);
console.log('dropped materials:', [...skipped].join(' ') || '(none)');
if (process.env.PROBE) { // where each block sits (raw), to set orientation and lamp cuts
  const acc = {};
  for (const t of tris) { const a = (acc[t.block] ??= { n: 0, lo: [1e9, 1e9, 1e9], hi: [-1e9, -1e9, -1e9], s: [0, 0, 0] }); a.n++; for (let k = 0; k < 9; k++) { const c = k % 3; a.lo[c] = Math.min(a.lo[c], t.p[k]); a.hi[c] = Math.max(a.hi[c], t.p[k]); a.s[c] += t.p[k] / 3; } }
  for (const [b, a] of Object.entries(acc)) console.log(b.padEnd(8), a.n, 'mean', a.s.map((v) => (v / a.n).toFixed(2)).join(','), 'lo', a.lo.map((v) => v.toFixed(2)).join(','), 'hi', a.hi.map((v) => v.toFixed(2)).join(','));
}

// ---- into car space: nose +z, metres, wheels on the ground, centred ----
const box = (list) => {
  const lo = [Infinity, Infinity, Infinity], hi = [-Infinity, -Infinity, -Infinity];
  for (const t of list) for (let k = 0; k < 9; k++) { lo[k % 3] = Math.min(lo[k % 3], t.p[k]); hi[k % 3] = Math.max(hi[k % 3], t.p[k]); }
  return { lo, hi };
};
let scale = car.scale ?? 1;
if (car.tyreDiameter) { const b = box(tris.filter((t) => t.block === 'tyre')); scale = car.tyreDiameter / (b.hi[1] - b.lo[1]); }
for (const t of tris) for (let k = 0; k < 9; k += 3) {
  let [x, y, z] = [t.p[k] * scale, t.p[k + 1] * scale, t.p[k + 2] * scale];
  if (car.flip) { x = -x; z = -z; }
  t.p[k] = x; t.p[k + 1] = y; t.p[k + 2] = z;
}
{
  const all = box(tris), ground = box(tris.filter((t) => t.block === 'tyre' || t.bone)).lo[1];
  const cx = (all.lo[0] + all.hi[0]) / 2, cz = (all.lo[2] + all.hi[2]) / 2;
  for (const t of tris) for (let k = 0; k < 9; k += 3) { t.p[k] -= cx; t.p[k + 1] -= ground; t.p[k + 2] -= cz; }
  const b = box(tris);
  console.log('size (m):', b.hi.map((v, k) => (v - b.lo[k]).toFixed(2)).join(' × '));
}
const centre = (t) => [(t.p[0] + t.p[3] + t.p[6]) / 3, (t.p[1] + t.p[4] + t.p[7]) / 3, (t.p[2] + t.p[5] + t.p[8]) / 3];
// Lamps with no material of their own, picked out by where they are.
if (car.lamps) {
  const L = car.lamps, from = L.from ?? ['glass', 'metal'];
  for (const t of tris) {
    if (!from.includes(t.block)) continue;
    const [x, y, z] = centre(t);
    if (z > L.headZ && y < (L.headMaxY ?? 0.8) && Math.abs(x) > (L.headMinX ?? 0.3)) t.block = 'head';
    else if (z < L.tailZ && y > (L.tailMinY ?? 0.5)) t.block = 'tail';
  }
}

// Panels modelled with thickness (an outer skin, an inner skin, edges): keep only the
// faces that look out of the car, so the skin simplifies as one sheet, not as slivers.
if (car.outerOnly) {
  let n = 0; const byNode = {};
  for (const t of tris) {
    if (!car.outerOnly.includes(t.block)) continue;
    const p = t.p, ux = p[3] - p[0], uy = p[4] - p[1], uz = p[5] - p[2], vx = p[6] - p[0], vy = p[7] - p[1], vz = p[8] - p[2];
    const nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nz = ux * vy - uy * vx;
    const [cx, cy, cz] = centre(t);
    // from the car's spine (a line along z at mid height, squashed toward the ends)
    const rx = cx, ry = cy - 0.55, rz = cz * 0.35;
    if (car.keepFacing?.test(t.node)) continue;
    if (nx * rx + ny * ry + nz * rz < -0.15 * Math.hypot(nx, ny, nz) * Math.hypot(rx, ry, rz)) { if (process.env.PROBE) (byNode[t.node] ??= [0])[0]++; t.block = null; n++; }
  }
  if (process.env.PROBE) console.log('inward by node', JSON.stringify(byNode));
  console.log('dropped', n, 'inward-facing triangles');
}

// Per-car fix-ups by position: retag(block, [x, y, z]) → block (null drops it).
if (car.retag) for (const t of tris) if (t.block) t.block = car.retag(t.block, centre(t));

// Layers modelled on top of the paint (same triangle, other material) z-fight once
// simplified: the paint wins.
{
  const q = (t) => centre(t).map((v) => Math.round(v * 200)).join(',');
  const painted = new Set(tris.filter((t) => t.block === 'paint').map(q));
  let n = 0;
  for (const t of tris) if (t.block !== 'paint' && t.block && painted.has(q(t))) { t.block = null; n++; }
  if (n) console.log('dropped', n, 'triangles doubling the paint');
}
if (car.cabin) {
  const C = car.cabin;
  for (const t of tris) {
    if (t.block === 'glass' || t.block === 'paint') continue;
    const [x, y, z] = centre(t);
    if (Math.abs(x) < C.x && y > C.y[0] && y < C.y[1] && z > C.z[0] && z < C.z[1]) t.block = 'trim';
    // The headliner: faces looking down from just under the roof. Unseen, and once
    // simplified it pokes through the roof.
    if (C.roofY && t.block && t.block !== 'paint' && t.block !== 'glass' && y > C.roofY && Math.abs(x) < C.x && z > C.z[0] - 0.3 && z < C.z[1] + 0.3) {
      const p = t.p, ux = p[3] - p[0], uy = p[4] - p[1], uz = p[5] - p[2], vx = p[6] - p[0], vy = p[7] - p[1], vz = p[8] - p[2];
      const nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nz = ux * vy - uy * vx;
      if (ny < -0.5 * Math.hypot(nx, ny, nz)) t.block = null;
    }
  }
}

// ---- wheels: which hub each wheel triangle belongs to ----
const keyOf = ([x, , z], frontZ) => `${z > frontZ ? 'F' : 'R'}${x > 0 ? 'L' : 'R'}`;
const wheelTris = tris.filter((t) => (car.wheelBone ? t.bone : WHEEL_BLOCKS.has(t.block)));
const wb = box(wheelTris), midZ = (wb.lo[2] + wb.hi[2]) / 2;
const hubs = {};
for (const t of wheelTris) { const k = keyOf(centre(t), midZ); (hubs[k] ??= []).push(t); t.wheel = k; }
// Wheels modelled with camber or toe (car.straighten): each one turned about its tyre's
// centre so its axle runs straight across the car; the game sets its own camber, and a
// tilted wheel spun about a straight axle wobbles.
if (car.straighten) for (const [k, list] of Object.entries(hubs)) {
  const P = [];
  for (const t of list) if (t.block === 'tyre') for (let q = 0; q < 9; q += 3) P.push([t.p[q], t.p[q + 1], t.p[q + 2]]);
  const c = [0, 1, 2].map((i) => P.reduce((s, v) => s + v[i], 0) / P.length);
  const C = [[0, 0, 0], [0, 0, 0], [0, 0, 0]];
  for (const v of P) for (let i = 0; i < 3; i++) for (let j = 0; j < 3; j++) C[i][j] += (v[i] - c[i]) * (v[j] - c[j]);
  // the axle: the direction the tyre is thinnest in (smallest eigenvector, inverse iteration)
  const solve = (A, bv) => { const m = A.map((r, i) => [...r, bv[i]]); for (let i = 0; i < 3; i++) { let piv = i; for (let r = i + 1; r < 3; r++) if (Math.abs(m[r][i]) > Math.abs(m[piv][i])) piv = r; [m[i], m[piv]] = [m[piv], m[i]]; for (let r = 0; r < 3; r++) { if (r === i) continue; const f = m[r][i] / m[i][i]; for (let q = i; q < 4; q++) m[r][q] -= f * m[i][q]; } } return m.map((r, i) => r[3] / r[i]); };
  let ax = [1, 0.01, 0.01];
  for (let it = 0; it < 60; it++) { ax = solve(C, ax); const l = Math.hypot(...ax); ax = ax.map((v) => v / l); }
  if (ax[0] < 0) ax = ax.map((v) => -v);
  // rotation taking ax onto +x (Rodrigues), about the tyre's centre
  const [ux, uy, uz] = ax, kx = 0, ky = uz, kz = -uy, sn = Math.hypot(ky, kz), cs = ux;
  if (sn < 1e-6) continue;
  const nx = kx / sn, ny = ky / sn, nz = kz / sn, vc = 1 - cs;
  const R = [
    [cs + nx * nx * vc, nx * ny * vc - nz * sn, nx * nz * vc + ny * sn],
    [ny * nx * vc + nz * sn, cs + ny * ny * vc, ny * nz * vc - nx * sn],
    [nz * nx * vc - ny * sn, nz * ny * vc + nx * sn, cs + nz * nz * vc],
  ];
  for (const t of list) for (let q = 0; q < 9; q += 3) {
    const d = [t.p[q] - c[0], t.p[q + 1] - c[1], t.p[q + 2] - c[2]];
    for (let i = 0; i < 3; i++) t.p[q + i] = c[i] + R[i][0] * d[0] + R[i][1] * d[1] + R[i][2] * d[2];
  }
  console.log(`straightened ${k}: camber ${(Math.atan2(uy, ux) * 180 / Math.PI).toFixed(1)}°, toe ${(Math.atan2(uz, ux) * 180 / Math.PI).toFixed(1)}°`);
}
const hubAt = Object.fromEntries(Object.entries(hubs).map(([k, list]) => { const b = box(list); return [k, b.lo.map((v, i) => (v + b.hi[i]) / 2)]; }));
const SYM = !car.asymmetric;
if (SYM) for (const end of ['F', 'R']) {
  const l = hubAt[end + 'L'], r = hubAt[end + 'R'];
  if (!l || !r) continue;
  const x = (l[0] - r[0]) / 2, y = (l[1] + r[1]) / 2, z = (l[2] + r[2]) / 2;
  hubAt[end + 'L'] = [x, y, z]; hubAt[end + 'R'] = [-x, y, z];
}
console.log('hubs:', Object.entries(hubAt).map(([k, c]) => `${k} ${c.map((v) => v.toFixed(2)).join(',')}`).join(' | '));
if (Object.keys(hubs).length !== 4) throw new Error('expected 4 wheels');

// ---- simplify ----
const WELD = 1 / (car.weld ?? 0.0005); // vertices this close (m) become one
function simplify(list, target, orient = false, seam = false, slack = 2.5) {
  const map = new Map(), verts = [], idx = new Uint32Array(list.length * 3);
  list.forEach((t, n) => {
    for (let k = 0; k < 3; k++) {
      const x = t.p[k * 3], y = t.p[k * 3 + 1], z = t.p[k * 3 + 2];
      const key = `${Math.round(x * WELD)},${Math.round(y * WELD)},${Math.round(z * WELD)}`;
      let v = map.get(key);
      if (v === undefined) { v = verts.length / 3; map.set(key, v); verts.push(x, y, z); }
      idx[n * 3 + k] = v;
    }
  });
  const P = new Float32Array(verts);
  // On the centre seam exactly (the weld can pick a vertex a hair off it).
  if (seam) for (let v = 0; v < P.length; v += 3) if (Math.round(P[v] * WELD) === 0) P[v] = 0;
  const lock = seam ? Uint8Array.from({ length: P.length / 3 }, (_, v) => (P[v * 3] === 0 ? 1 : 0)) : null;
  // Faces modelled both ways round (SketchUp exports both sides of a face): keep one, the
  // one facing out from the middle of the car. Drop slivers welded down to a line.
  const kept = new Map();
  for (let n = 0; n < idx.length; n += 3) {
    const a = idx[n], b = idx[n + 1], c = idx[n + 2];
    if (a === b || b === c || a === c) continue;
    const key = [a, b, c].sort((u, v) => u - v).join(',');
    const ux = P[b * 3] - P[a * 3], uy = P[b * 3 + 1] - P[a * 3 + 1], uz = P[b * 3 + 2] - P[a * 3 + 2];
    const vx = P[c * 3] - P[a * 3], vy = P[c * 3 + 1] - P[a * 3 + 1], vz = P[c * 3 + 2] - P[a * 3 + 2];
    const nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nz = ux * vy - uy * vx;
    const rx = P[a * 3], ry = P[a * 3 + 1] - 0.6, rz = P[a * 3 + 2];
    const out = nx * rx + ny * ry + nz * rz;
    const prev = kept.get(key);
    // Skin panels (paint, glass) facing well into the car are turned round.
    const inward = orient && out < -0.3 * Math.hypot(nx, ny, nz) * Math.hypot(rx, ry, rz);
    if (!prev || out > prev.out) kept.set(key, { tri: inward ? [a, c, b] : [a, b, c], out: inward ? -out : out });
  }
  let I = new Uint32Array([...kept.values()].flatMap((k) => k.tri));
  if (I.length / 3 > target) {
    // Quadric collapse. Only if that can't get near the budget (lots of separate little
    // parts), cluster vertices instead: rougher, and it can crumple thin parts.
    const quadric = (src) => (lock
      ? MeshoptSimplifier.simplifyWithAttributes(src, P, 3, new Float32Array(0), 0, [], lock, target * 3, 1, [])
      : MeshoptSimplifier.simplify(src, P, 3, target * 3, 1, []));
    let [J] = quadric(I);
    // Parts with open borders (panels modelled as separate shells) stall; let the borders
    // move too before giving up on quadric collapse.
    if (J.length / 3 > target * slack && car.looseBorders) [J] = quadric(J);
    if (process.env.PROBE) console.log('  quadric', I.length / 3, '→', J.length / 3, 'target', target);
    I = J.length / 3 > target * slack ? MeshoptSimplifier.simplifySloppy(I, P, 3, null, target * 3, 1)[0] : J;
  }
  // keep only the vertices used
  const remap = new Int32Array(P.length / 3).fill(-1), out = [], J = new Uint32Array(I.length);
  for (let i = 0; i < I.length; i++) {
    let v = remap[I[i]];
    if (v < 0) { v = remap[I[i]] = out.length / 3; out.push(P[I[i] * 3], P[I[i] * 3 + 1], P[I[i] * 3 + 2]); }
    J[i] = v;
  }
  return { P: new Float32Array(out), I: J };
}
// The left half (x >= 0) of a list of triangles, those across the middle cut at x = 0.
function clipHalf(list) {
  const out = [];
  for (const t of list) {
    const v = [0, 1, 2].map((k) => [t.p[k * 3], t.p[k * 3 + 1], t.p[k * 3 + 2]]);
    for (const q of v) if (Math.abs(q[0]) < 1e-3) q[0] = 0;
    const poly = [];
    for (let k = 0; k < 3; k++) {
      const a = v[k], b = v[(k + 1) % 3], ina = a[0] >= 0, inb = b[0] >= 0;
      if (ina) poly.push(a);
      if (ina !== inb && a[0] !== 0 && b[0] !== 0) { const f = a[0] / (a[0] - b[0]); poly.push([0, a[1] + (b[1] - a[1]) * f, a[2] + (b[2] - a[2]) * f]); }
    }
    for (let k = 1; k + 1 < poly.length; k++) out.push({ ...t, p: [...poly[0], ...poly[k], ...poly[k + 1]] });
  }
  return out;
}
// A half and its mirror image across x = 0 as one mesh, sharing the seam's vertices.
function withMirror({ P, I }) {
  const n = P.length / 3, map = new Uint32Array(n), out = Array.from(P);
  for (let v = 0; v < n; v++) {
    if (P[v * 3] === 0) map[v] = v;
    else { map[v] = out.length / 3; out.push(-P[v * 3], P[v * 3 + 1], P[v * 3 + 2]); }
  }
  const J = Array.from(I);
  for (let t = 0; t < I.length; t += 3) J.push(map[I[t]], map[I[t + 2]], map[I[t + 1]]);
  return { P: new Float32Array(out), I: new Uint32Array(J) };
}
// The mirror image across x = 0 alone (a whole wheel, about its own hub).
const mirrored = ({ P, I }) => {
  const Q = Float32Array.from(P); for (let v = 0; v < Q.length; v += 3) Q[v] = -Q[v];
  const J = new Uint32Array(I.length); for (let t = 0; t < I.length; t += 3) { J[t] = I[t]; J[t + 1] = I[t + 2]; J[t + 2] = I[t + 1]; }
  return { P: Q, I: J };
};

const outDoc = new Document();
const buf = outDoc.createBuffer();
const scene = outDoc.createScene();
let total = 0;
function write(name, block, { P, I }, at, from) {
  const prim = outDoc.createPrimitive()
    .setAttribute('POSITION', outDoc.createAccessor().setType('VEC3').setArray(P).setBuffer(buf))
    .setIndices(outDoc.createAccessor().setType('SCALAR').setArray(I).setBuffer(buf))
    .setMaterial(outDoc.createMaterial(block));
  scene.addChild(outDoc.createNode(name).setMesh(outDoc.createMesh(name).addPrimitive(prim)).setTranslation(at));
  total += I.length / 3;
  console.log(name.padEnd(18), String(from).padStart(8), '→', I.length / 3);
}
function add(name, block, list, target, at = [0, 0, 0], mirrorAs = null) {
  if (!list.length) return;
  const orient = block === 'paint' || block === 'glass';
  const body = !name.startsWith('Wheel_');
  // The surfaces you look at (paint, glass, lamps) keep a smooth result up to 3x their
  // budget rather than fall back to the crumpling one; dark trim and metal don't.
  const slack = block === 'trim' || block === 'metal' ? 2.5 : 3.2;
  let mesh = SYM && body
    ? withMirror(simplify(clipHalf(list), Math.ceil(target / 2), orient, true, slack))
    : simplify(list, target, orient, false, slack);
  for (let i = 0; i < mesh.P.length; i += 3) { mesh.P[i] -= at[0]; mesh.P[i + 1] -= at[1]; mesh.P[i + 2] -= at[2]; }
  write(name, block, mesh, at, list.length);
  if (mirrorAs) write(mirrorAs.name, block, mirrored(mesh), mirrorAs.at, list.length);
}
const byBlock = {};
for (const t of tris) if (!t.wheel && t.block) (byBlock[t.block] ??= []).push(t);
for (const [b, list] of Object.entries(byBlock)) add(`body_${b}`, b, list, car.budget?.[b] ?? BUDGET[b] ?? 300);
for (const [k, list] of Object.entries(hubs)) {
  // Symmetric: each right wheel is simplified and its mirror image becomes the left one.
  if (SYM && k[1] === 'L' && hubs[k[0] + 'R']) continue;
  const twin = SYM && k[1] === 'R' && hubs[k[0] + 'L'] ? k[0] + 'L' : null;
  const parts = {};
  for (const t of list) (parts[t.block] ??= []).push(t);
  // Alpine: whatever hangs on a wheel bone spins with it; treat its blocks as tyre/rim.
  for (const [b, pl] of Object.entries(parts)) add(`Wheel_${k}_${b}`, b, pl, WHEEL_BUDGET[b] ?? 120, hubAt[k], twin && { name: `Wheel_${twin}_${b}`, at: hubAt[twin] });
}
console.log('total triangles:', total);
await new NodeIO().write(path(car.out), outDoc);
console.log('wrote', car.out);
