import * as THREE from 'three';
import { mergeGeometries, mergeVertices } from 'three/addons/utils/BufferGeometryUtils.js';

// Body swaps: every car body is cut into three sections — front, cabin and rear — and
// each section can come from a different model ("donor"). A donor section is cut out of
// its own car, stretched onto the chosen car's chassis (axles, ride height, width), and
// its edges are eased into the neighbouring section so the silhouette flows across.

export const SECTIONS = ['front', 'cabin', 'rear'];

// Seams as a fraction of the wheelbase, measured forward from the rear axle: the front
// seam sits behind the front arch, the rear seam ahead of the rear arch. Each pairing
// of cars gets its own spot within the allowed range (see chooseSeam).
const FRONT_SEAM = 0.72;
const REAR_SEAM = 0.22;
const FRONT_RANGE = [0.62, 0.8];
const REAR_RANGE = [0.17, 0.32];
const BLEND = 0.6; // metres either side of a seam over which the shapes are eased together
const ROLES = ['body', 'window', 'lamp'];
const ATTRS = ['position', 'normal', 'uv'];
const GET = ['getX', 'getY', 'getZ', 'getW'];

export function seamZ(L, u = { front: FRONT_SEAM, rear: REAR_SEAM }) {
  const wb = L.fa.z - L.ra.z;
  return { front: L.ra.z + u.front * wb, rear: L.ra.z + u.rear * wb };
}

function sectionRange(L, s, u) {
  const z = seamZ(L, u);
  if (s === 'front') return [z.front, Infinity];
  if (s === 'cabin') return [z.rear, z.front];
  return [-Infinity, z.rear];
}

// Builds the body geometries for a car from three donors.
//   base  – layout of the car being built (its axles and size)
//   picks – { front, cabin, rear }: donor records (see donorFrom in cars.js)
// Returns { body, window, lamp, mirror, mirrorWindow } geometries in body-local metres,
// with UVs moved into each donor's cell of the shared palette atlas (ATLAS_COLS × ATLAS_ROWS).
export function assembleBody(base, picks) {
  const u = {
    front: chooseSeam(FRONT_RANGE, FRONT_SEAM, picks.front, picks.cabin, base),
    rear: chooseSeam(REAR_RANGE, REAR_SEAM, picks.rear, picks.cabin, base),
  };
  const pieces = { body: [], window: [], lamp: [], mirror: [], mirrorWindow: [] };
  for (const s of SECTIONS) {
    const d = picks[s];
    const [z0, z1] = sectionRange(d.layout, s, u);
    const map = mapper(d.layout, base);
    for (const role of ROLES) {
      for (const g of d.geos[role]) {
        const cut = clipZ(g, z0, z1);
        if (!cut) continue;
        map(cut);
        toAtlas(cut, d.index);
        pieces[role].push({ g: cut, s });
      }
    }
  }
  // Mirrors stay whole and come with the cabin.
  const cab = picks.cabin;
  const map = mapper(cab.layout, base);
  for (const role of ['mirror', 'mirrorWindow']) {
    for (const g of cab.geos[role]) {
      const cut = clipZ(g, -Infinity, Infinity);
      if (!cut) continue;
      map(cut);
      toAtlas(cut, cab.index);
      pieces[role].push({ g: cut, s: 'cabin' });
    }
  }

  // Ease each side of a seam toward the average of the two cross-sections.
  const z = seamZ(base, u);
  // (The outline includes the glass: a windscreen is as much a part of the shape as paint.)
  // Shapes are compared around a centre line through the middle of the body: both sides
  // are first sliced along the same fan of directions from it, so their cut edges have
  // matching vertices, then every vertex near the seam moves along its own direction
  // toward the average outline. Matching vertices from the two sides meet exactly.
  const yc = (base.fa.y + base.ra.y) / 2 + 0.25;
  const seams = [];
  if (picks.front !== picks.cabin) seams.push({ z: z.front, a: 'front', b: 'cabin', side: 1 });
  if (picks.rear !== picks.cabin) seams.push({ z: z.rear, a: 'rear', b: 'cabin', side: -1 });
  for (const seam of seams) {
    for (const list of Object.values(pieces)) {
      for (const p of list) if (p.s === seam.a || p.s === seam.b) p.g = radialSlice(p.g, seam.z, yc);
    }
  }
  const outer = [...pieces.body, ...pieces.window];
  const probe = (s) => outer.filter((p) => p.s === s).map((p) => new THREE.Mesh(p.g, PROBE_MATERIAL));
  const probes = Object.fromEntries(SECTIONS.map((s) => [s, probe(s)]));
  for (const seam of seams) {
    // Sample each side just inside its own end, where it meets the seam.
    seam.pa = radialProfile(probes[seam.a], seam.z + seam.side * 0.002, yc);
    seam.pb = radialProfile(probes[seam.b], seam.z - seam.side * 0.002, yc);
  }
  for (const list of Object.values(pieces)) {
    for (const { g, s } of list) {
      for (const seam of seams) {
        if (s === seam.a) blend(g, seam.z, yc, seam.pa, seam.pb, base);
        else if (s === seam.b) blend(g, seam.z, yc, seam.pb, seam.pa, base, z);
      }
    }
  }

  // Borrowed wheel arches are sized for their donor's wheels. Scale the body around
  // each axle so the arch hugs this car's tyres, fading out with distance. It runs after
  // the seams are joined and moves every piece alike, so the joins stay closed.
  // (Each stops short of the nearest seam, which stays exactly on its plane.)
  const arches = [
    [base.fa, base.fa.r / picks.front.layout.fa.r, base.fa.z - z.front - 0.05],
    [base.ra, base.ra.r / picks.rear.layout.ra.r, z.rear - base.ra.z - 0.05],
  ];
  for (const list of Object.values(pieces)) for (const { g } of list) fitArches(g, arches);

  const out = {};
  for (const [role, list] of Object.entries(pieces)) {
    out[role] = merge(list.map((p) => p.g));
    out[role].userData.seams = seams.map((sm) => sm.z);
  }
  return out;
}

// Where to join two donors along the allowed range: a cut through a vent, intake or
// panel edge leaves half a feature behind, so prefer spots where few crease lines cross
// the cut and the two cars' cross-sections already agree, staying near the default.
function chooseSeam(range, def, A, B, base) {
  if (A === B) return def;
  let best = def;
  let bestCost = Infinity;
  for (let u = range[0]; u <= range[1] + 1e-9; u += 0.02) {
    const cost = outlineMismatch(A, B, u, base) + 0.004 * (creasesAt(A, u) + creasesAt(B, u)) + 0.15 * Math.abs(u - def);
    if (cost < bestCost) {
      bestCost = cost;
      best = u;
    }
  }
  return best;
}

// Average gap (metres, in the base car's space) between two donors' outer outlines
// where each would be cut at wheelbase fraction u: roof heights across the width and
// side widths up the height.
function outlineMismatch(A, B, u, base) {
  const a = outlineAt(A, u, base);
  const b = outlineAt(B, u, base);
  let sum = 0;
  let n = 0;
  for (let i = 0; i < a.length; i++) {
    if (a[i] === null && b[i] === null) continue;
    sum += a[i] === null || b[i] === null ? 0.3 : Math.abs(a[i] - b[i]);
    n++;
  }
  return n ? sum / n : 0;
}

function outlineAt(D, u, B) {
  const L = D.layout;
  const probes = (D.probes ??= [...D.geos.body, ...D.geos.window].map((g) => new THREE.Mesh(g, PROBE_MATERIAL)));
  const z = L.ra.z + u * (L.fa.z - L.ra.z);
  const xR = L.track && B.track ? B.track / L.track : B.half / L.half;
  const yD = (L.fa.y + L.ra.y) / 2;
  const yB = (B.fa.y + B.ra.y) / 2;
  const toBaseY = (y) => (y < yD ? (y * yB) / yD : y - yD + yB);
  const toDonorY = (y) => (y < yB ? (y * yD) / yB : y - yB + yD);
  const first = (o, dir) => {
    caster.set(o, dir);
    return caster.intersectObjects(probes, false)[0]?.point ?? null;
  };
  const out = [];
  for (let i = 0; i <= 8; i++) {
    const x = (i / 8) * B.track * 1.05; // base-space x
    const hit = first(new THREE.Vector3(x / xR, 5, z), DOWN);
    out.push(hit ? toBaseY(hit.y) : null);
  }
  for (let i = 0; i <= 4; i++) {
    const y = (0.45 + 0.1 * i) * B.top; // base-space height
    const hit = first(new THREE.Vector3(5, toDonorY(y), z), LEFT);
    out.push(hit ? hit.x * xR : null);
  }
  return out;
}

// How many crease edges (panel lines, vents, intakes…) cross the cut at fraction u.
function creasesAt(D, u) {
  const L = D.layout;
  if (!D.creases) {
    D.creases = [];
    for (const g of D.geos.body) {
      const e = new THREE.EdgesGeometry(g, 35).attributes.position;
      for (let i = 0; i < e.count; i += 2) D.creases.push(Math.min(e.getZ(i), e.getZ(i + 1)), Math.max(e.getZ(i), e.getZ(i + 1)));
    }
  }
  const z = L.ra.z + u * (L.fa.z - L.ra.z);
  let n = 0;
  for (let i = 0; i < D.creases.length; i += 2) if (D.creases[i] < z && D.creases[i + 1] > z) n++;
  return n;
}

// Donor space → base space. Overhangs keep their length from the axle (so a long nose
// stays long); between the axles everything stretches with the wheelbase. Below the
// axle line heights scale with axle height; above it they keep their shape.
function mapper(D, B) {
  const wbR = (B.fa.z - B.ra.z) / (D.fa.z - D.ra.z);
  const yD = (D.fa.y + D.ra.y) / 2;
  const yB = (B.fa.y + B.ra.y) / 2;
  const yR = yB / yD;
  // Width follows the wheel track, so borrowed fenders still cover this car's wheels.
  const xR = D.track && B.track ? B.track / D.track : B.half / D.half;
  return (g) => {
    const p = g.attributes.position;
    const n = g.attributes.normal;
    for (let i = 0; i < p.count; i++) {
      const x = p.getX(i);
      const y = p.getY(i);
      const z = p.getZ(i);
      let sz = 1;
      let nz;
      if (z > D.fa.z) nz = B.fa.z + (z - D.fa.z);
      else if (z < D.ra.z) nz = B.ra.z + (z - D.ra.z);
      else { nz = B.ra.z + (z - D.ra.z) * wbR; sz = wbR; }
      const sy = y < yD ? yR : 1;
      const ny = y < yD ? y * yR : y - yD + yB;
      p.setXYZ(i, x * xR, ny, nz);
      if (n) {
        // Normals follow the inverse scale.
        const v = new THREE.Vector3(n.getX(i) / xR, n.getY(i) / sy, n.getZ(i) / sz).normalize();
        n.setXYZ(i, v.x, v.y, v.z);
      }
    }
  };
}

// Each model's palette lives in one cell of a 4×2 atlas (index = MODELS order; room for
// eight models — a ninth needs a bigger grid, or its UVs would land off the texture).
export const ATLAS_COLS = 4, ATLAS_ROWS = 12; // 48 cells, one per model (cars.js throws if MODELS outgrows it)
function toAtlas(g, index) {
  const uv = g.attributes.uv;
  if (!uv) return;
  const col = index % ATLAS_COLS;
  const row = Math.floor(index / ATLAS_COLS);
  for (let i = 0; i < uv.count; i++) {
    const u = Math.min(0.999, Math.max(0, uv.getX(i)));
    const v = Math.min(0.999, Math.max(0, uv.getY(i)));
    uv.setXY(i, (u + col) / ATLAS_COLS, (v + row) / ATLAS_ROWS);
  }
}

// Keeps the part of every triangle with z0 <= z <= z1, cutting triangles that cross a
// plane exactly (all attributes interpolated). Returns a non-indexed geometry, or null.
export function clipZ(geometry, z0, z1) {
  const src = geometry.index ? geometry.toNonIndexed() : geometry;
  const names = ATTRS.filter((n) => src.attributes[n]);
  const attrs = names.map((n) => src.attributes[n]);
  const sizes = attrs.map((a) => a.itemSize);
  const stride = sizes.reduce((a, b) => a + b, 0);
  const read = (i) => {
    const v = new Float32Array(stride);
    let o = 0;
    attrs.forEach((a, k) => {
      for (let c = 0; c < sizes[k]; c++) v[o++] = a[GET[c]](i);
    });
    return v;
  };
  const lerp = (a, b, t) => a.map((x, i) => x + (b[i] - x) * t);
  const clip = (poly, keep, at) => {
    const out = [];
    for (let i = 0; i < poly.length; i++) {
      const a = poly[i];
      const b = poly[(i + 1) % poly.length];
      const ka = keep(a[2]);
      const kb = keep(b[2]);
      if (ka) out.push(a);
      if (ka !== kb) out.push(lerp(a, b, (at - a[2]) / (b[2] - a[2])));
    }
    return out;
  };

  const verts = [];
  const count = src.attributes.position.count;
  for (let i = 0; i + 2 < count; i += 3) {
    let poly = [read(i), read(i + 1), read(i + 2)];
    const zs = poly.map((v) => v[2]);
    if (Math.max(...zs) < z0 || Math.min(...zs) > z1) continue;
    if (Math.min(...zs) < z0) poly = clip(poly, (z) => z >= z0, z0);
    if (poly.length >= 3 && Math.max(...poly.map((v) => v[2])) > z1) poly = clip(poly, (z) => z <= z1, z1);
    for (let k = 1; k + 1 < poly.length; k++) verts.push(poly[0], poly[k], poly[k + 1]);
  }
  if (!verts.length) return null;

  const g = new THREE.BufferGeometry();
  let o = 0;
  names.forEach((n, k) => {
    const arr = new Float32Array(verts.length * sizes[k]);
    verts.forEach((v, i) => {
      for (let c = 0; c < sizes[k]; c++) arr[i * sizes[k] + c] = v[o + c];
    });
    g.setAttribute(n, new THREE.BufferAttribute(arr, sizes[k]));
    o += sizes[k];
  });
  if (!g.attributes.normal) g.computeVertexNormals();
  if (!g.attributes.uv) g.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(verts.length * 2), 2));
  return g;
}

// Directions (angle from straight up, toward +x) that both sides of a seam share. The
// lines through the centre at these angles are symmetric left/right.
const FAN = 48;
const angleOf = (k) => (k / FAN) * Math.PI;
const PROBE_MATERIAL = new THREE.MeshBasicMaterial({ side: THREE.DoubleSide });
const caster = new THREE.Raycaster();
const DOWN = new THREE.Vector3(0, -1, 0);
const LEFT = new THREE.Vector3(-1, 0, 0);

// Splits every triangle touching the seam along the fan of planes through the
// centre line (x = 0, y = yc), so the seam's outline has a vertex in every direction.
function radialSlice(g, zs, yc) {
  const names = ATTRS.filter((n) => g.attributes[n]);
  const attrs = names.map((n) => g.attributes[n]);
  const sizes = attrs.map((a) => a.itemSize);
  const stride = sizes.reduce((a, b) => a + b, 0);
  const read = (i) => {
    const v = new Float32Array(stride);
    let o = 0;
    attrs.forEach((a, k) => {
      for (let c = 0; c < sizes[k]; c++) v[o++] = a[GET[c]](i);
    });
    return v;
  };
  const lerp = (a, b, t) => a.map((x, i) => x + (b[i] - x) * t);
  const planes = [];
  for (let k = 0; k < FAN; k++) {
    const t = angleOf(k);
    planes.push([Math.cos(t), -Math.sin(t)]); // distance = nx * x + ny * (y - yc)
  }
  const split = (poly, [nx, ny]) => {
    const d = poly.map((v) => nx * v[0] + ny * (v[1] - yc));
    if (d.every((x) => x >= -1e-7) || d.every((x) => x <= 1e-7)) return [poly];
    const pos = [];
    const neg = [];
    for (let i = 0; i < poly.length; i++) {
      const j = (i + 1) % poly.length;
      if (d[i] >= 0) pos.push(poly[i]);
      if (d[i] <= 0) neg.push(poly[i]);
      if ((d[i] > 0 && d[j] < 0) || (d[i] < 0 && d[j] > 0)) {
        const v = lerp(poly[i], poly[j], d[i] / (d[i] - d[j]));
        pos.push(v);
        neg.push(v);
      }
    }
    return [pos, neg].filter((q) => q.length >= 3);
  };

  const verts = [];
  const count = g.attributes.position.count;
  for (let i = 0; i + 2 < count; i += 3) {
    const tri = [read(i), read(i + 1), read(i + 2)];
    const zs3 = tri.map((v) => v[2]);
    // Only triangles touching the cut need the extra vertices; slicing more would leave
    // thin slivers that crease when the blend bends them.
    if (!zs3.some((v) => Math.abs(v - zs) < 1e-4)) {
      verts.push(...tri);
      continue;
    }
    let polys = [tri];
    for (const pl of planes) polys = polys.flatMap((q) => split(q, pl));
    for (const q of polys) for (let k = 1; k + 1 < q.length; k++) verts.push(q[0], q[k], q[k + 1]);
  }

  const out = new THREE.BufferGeometry();
  let o = 0;
  names.forEach((n, k) => {
    const arr = new Float32Array(verts.length * sizes[k]);
    verts.forEach((v, i) => {
      for (let c = 0; c < sizes[k]; c++) arr[i * sizes[k] + c] = v[o + c];
    });
    out.setAttribute(n, new THREE.BufferAttribute(arr, sizes[k]));
    o += sizes[k];
  });
  return out;
}

// Outline of a section at z: how far its outer surface is from the centre line in each
// fan direction (null where the section has no surface in that direction).
function radialProfile(meshes, z, yc) {
  const r = [];
  for (let k = 0; k <= FAN; k++) {
    const t = angleOf(k);
    let far = null;
    if (meshes.length) {
      caster.set(new THREE.Vector3(0, yc, z), new THREE.Vector3(Math.sin(t), Math.cos(t), 0));
      const hits = caster.intersectObjects(meshes, false);
      if (hits.length) far = hits[hits.length - 1].distance;
    }
    r.push(far);
  }
  return (theta) => {
    const f = Math.min(FAN, Math.max(0, (theta / Math.PI) * FAN));
    const i = Math.floor(f);
    const j = Math.min(FAN, i + 1);
    if (r[i] === null || r[j] === null) return r[i] ?? r[j];
    return r[i] + (r[j] - r[i]) * (f - i);
  };
}

// Moves the vertices of one side of a seam (within BLEND of it) along their direction
// from the centre line, so that at the seam its outline becomes the average of its own
// (pa) and the other side's (pb). For the cabin (two seams) `seams` says which is nearer.
function blend(g, zs, yc, pa, pb, L, seams) {
  const p = g.attributes.position;
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i);
    const y = p.getY(i);
    const z = p.getZ(i);
    if (seams && Math.abs(z - zs) > Math.abs(z - (zs === seams.front ? seams.rear : seams.front))) continue;
    const d = Math.abs(z - zs);
    if (d >= BLEND) continue;
    const dy = y - yc;
    const r = Math.hypot(x, dy);
    if (r < 1e-6) continue;
    const theta = Math.atan2(Math.abs(x), dy);
    const ra = pa(theta);
    const rb = pb(theta);
    // Only where both sides have surface; limited so a mismatch can't tear the shape.
    if (ra === null || rb === null || ra < 0.05) continue;
    const mid = (ra + rb) / 2;
    // Leave the wheel arches as they are. The protection fades out completely before the
    // seam, so the join itself is always fully closed.
    let keep = 1;
    for (const a of [L.fa, L.ra]) {
      const outer = Math.min(a.r * 1.6, Math.abs(zs - a.z) - 0.01);
      keep *= smoothstep(Math.min(a.r * 1.15, outer - 0.15), outer, Math.hypot(y - a.y, z - a.z));
    }
    let s;
    if (d < 1e-4 && Math.abs(r - ra) < 0.04) {
      // On the cut itself, outer-skin vertices land exactly on the shared outline, so
      // the two sides close up with no gap.
      s = mid / r;
    } else {
      const k = Math.min(1.5, Math.max(0.67, mid / ra));
      // Smootherstep: no visible crease where the easing starts.
      const t = 1 - d / BLEND;
      const w = t * t * t * (t * (t * 6 - 15) + 10) * keep;
      s = 1 + (k - 1) * w;
    }
    p.setXYZ(i, x * s, yc + dy * s, z);
  }
  p.needsUpdate = true;
}

function fitArches(g, arches) {
  const p = g.attributes.position;
  for (let i = 0; i < p.count; i++) {
    let y = p.getY(i);
    let z = p.getZ(i);
    for (const [a, k, reach] of arches) {
      if (Math.abs(k - 1) < 1e-3) continue;
      const dy = y - a.y;
      const dz = z - a.z;
      const outer = Math.min(a.r * 2.2, reach);
      const m = 1 - smoothstep(Math.min(a.r * 1.3, outer - 0.1), outer, Math.hypot(dy, dz));
      if (m <= 0) continue;
      const s = 1 + (k - 1) * m;
      y = Math.max(0, a.y + dy * s);
      z = a.z + dz * s;
    }
    p.setY(i, y);
    p.setZ(i, z);
  }
}

function smoothstep(a, b, x) {
  const t = Math.min(1, Math.max(0, (x - a) / (b - a)));
  return t * t * (3 - 2 * t);
}

function merge(list) {
  if (!list.length) {
    const g = new THREE.BufferGeometry();
    for (const [n, s] of [['position', 3], ['normal', 3], ['uv', 2]]) g.setAttribute(n, new THREE.BufferAttribute(new Float32Array(0), s));
    return g;
  }
  const merged = list.length === 1 ? list[0] : mergeGeometries(list, false);
  return mergeVertices(merged, 1e-5);
}
