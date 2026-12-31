import * as THREE from 'three';
import { crownFacets } from './mountain.js';
import { autumn, straw } from './coast.js';
import { Cache } from './memory.js';

// The wooded bank on the mountain side, and the floor of the wood (design/zones/bank.md). The road was cut into the
// hill: at its edge stands a low wall or a face of raw earth, above it the hill's own slope goes up under the trees,
// brown with fallen leaves. Bushes and fern crowd the light at the edge; farther in the floor is bare and dark
// between ranks of trunks.
//
//   const bank = createBank({ … });
//   bank.own(i)                    does this module draw the ground of the four samples i is among?
//   bank.ground(i, o)              the drawn ground's height there (null where it isn't drawn here)
//   bank.colour(i, side, o)        the floor's colour (for the strips world.js draws itself)
//   bank.back(i)                   m the roadside trees must stand farther in, to be on top of the cut
//   bank.inner(i, o)               is the wood there this module's own? (world.js then draws none of its loose trees)
//   bank.build(i0, i1, land)       ground, wall and cut
//   bank.plant(i0, i1, { blocked, stood })   a generator: undergrowth, trunks, stones, logs → { pos, rgb } or null
//
// What the edge is, in runs of 70 to 100 m:
//   stone    a wall of square stones laid on their corners (kanchi-ishi), mossy
//   cast     a concrete wall, stained from the top
//   earth    a cut left bare, roots hanging from its lip
//   slope    no cut: the undergrowth comes down to the rail
// The wood: 'sugi' (planted cedar), 'zoki' (mixed coppice), 'take' (bamboo).
// i: samples along the road; o: m from the road's edge. All from hash(), no rand().

const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
const mix = (a, b, t) => a + (b - a) * t;
const ease = (a, b, x) => { const t = clamp((x - a) / (b - a)); return t * t * (3 - 2 * t); };
const FLOOR = { sugi: [0x5e4231, 0x68492f, 0x543b2c, 0x4c4630], zoki: [0x66543b, 0x705d43, 0x594934, 0x4f4d30], take: [0x877650, 0x94835a, 0x786945, 0x6a6540] };
const EARTH = [0x8c6b48, 0x9b7a54, 0x7d5e40, 0x86694a], SOIL = [0x55402d, 0x4b3828], STONE = [0x8d8b80, 0x807e74, 0x99968a, 0x76756c], MOSS = [0x5f6a38, 0x6c7640, 0x566033], CONC = [0xa19e92, 0x98958a, 0xaaa69a];
const SCRUB = [0x3f6b35, 0x3a6233, 0x4a7539, 0x466b3a, 0x547d3f, 0x608a46], FERN = [0x5b8c3c, 0x6a9a45, 0x4d7b36], SASA = [0x5f8f45, 0x6fa04e, 0x53803d, 0x8aa85c];
const BARK = { sugi: [0x65473a, 0x573c31, 0x735244], zoki: [0x6a6052, 0x7a705f, 0x5a5145] }, CEDAR = [0x2c5240, 0x2f5a45, 0x294a3a], LEAF = [0x4d7a3a, 0x5a8540, 0x46703a, 0x688f45], CULM = [0x6f9a3e, 0x7ea845, 0x5f8a36], PLUME = [0x8db650, 0x7fa848, 0x9ac05a];
const CELL = 4, TOP = 2.4, END = 20, ROWS = [5.6, 7.2, 9.5, 12, 15, 17]; // (TOP, END and ROWS are world.js OFFS rows)
const LEAN = { stone: 0.3, cast: 0.16, earth: 0.42, slope: 0.6 };

let shapes = null;
function makeShapes() {
  let seed = 23;
  const R = () => { const v = Math.sin(seed++ * 71.3) * 43758.5453; return v - Math.floor(v); };
  const many = (n, f) => Array.from({ length: n }, f);
  return {
    bush: many(10, () => crownFacets(R, 7, [[0.72, -0.5, 0.62], [1.06, -0.05, 0.88], [0.66, 0.5, 1.12]], 0.7, 0.75, false)),
    crown: many(6, () => crownFacets(R, 6, [[0.7, -0.5, 0.66], [1.04, 0, 0.9], [0.62, 0.5, 1.1]], 0.82, 0.4, false)),
    spire: many(6, () => crownFacets(R, 6, [[1, 0, 0.8], [0.6, 1.1, 1]], 2.3, 0.35, false)),
    pad: many(5, () => crownFacets(R, 6, [[1, -0.08, 0.96]], 0.34, 0.5, false)),
    stone: many(6, () => crownFacets(R, 5, [[1, -0.4, 0.8], [0.86, 0.3, 0.95]], 0.62, 0.5, false)),
  };
}

export function createBank({ DS, HALF, MTN, S, landPt, base, wooded, forest, fringe, busy, bamboo, noise, hash, ch }) {
  // A cell (four samples) is drawn here where the bank runs clear all through it.
  const cells = new Cache();
  function own(i) {
    const k = Math.floor(i / CELL);
    let v = cells.get(k);
    if (v === undefined) {
      v = true;
      for (let q = 0; q <= CELL && v; q++) v = wooded(k * CELL + q) && !busy(k * CELL + q);
      if (cells.size > 20000) cells.clear();
      cells.set(k, v);
    }
    return v;
  }
  // 0 along the edge of what is drawn here (there the ground is the plain section's) … 1 well inside.
  const holds = new Cache();
  function hold(i) {
    let v = holds.get(i);
    if (v !== undefined) return v;
    v = 1;
    const k = Math.floor(i / CELL);
    for (let q = k - 3; q <= k + 3; q++) if (!own(q * CELL)) v = Math.min(v, clamp((i < q * CELL ? q * CELL - i : i > (q + 1) * CELL ? i - (q + 1) * CELL : 0) / 7));
    v = v * v * (3 - 2 * v);
    if (holds.size > 60000) holds.clear();
    holds.set(i, v);
    return v;
  }
  // The runs of one sort of edge.
  const start = (k) => k * 42 + Math.floor(12 * hash(ch('bankRun'), k)), runs = new Cache();
  function runAt(i) {
    let k = Math.floor(i / 42);
    if (i < start(k)) k--;
    let r = runs.get(k);
    if (!r) {
      const h = hash(ch('bankKind'), k), kind = h < 0.28 ? 'stone' : h < 0.44 ? 'cast' : h < 0.78 ? 'earth' : 'slope', t = hash(ch('bankHigh'), k);
      if (runs.size > 4000) runs.clear();
      runs.set(k, r = { k, kind, a: start(k), b: start(k + 1), H: kind === 'stone' ? 1.5 + 1.1 * t : kind === 'cast' ? 1.1 + 0.8 * t : kind === 'earth' ? 1.6 + 1.3 * t : 0.25 });
    }
    return r;
  }
  function high(i) { // the cut's height
    const r = runAt(i), w = r.kind === 'earth' ? 7 : 3, e = ease(0, w, Math.min(i - r.a, r.b - i));
    return holdAt(i) * mix(0.2, r.H * (r.kind === 'earth' ? 1 + 0.3 * noise('cutHigh', i, 5) + 0.2 * noise('cutHigh2', i, 1.6) : 1), e);
  }
  const holdAt = (i) => { const a = Math.floor(i), f = i - a; return f < 1e-6 ? hold(a) : mix(hold(a), hold(a + 1), f); };
  const plain = (i, o) => { const a = Math.floor(i), f = i - a; return f < 1e-6 ? base(a, HALF + o) : mix(base(a, HALF + o), base(a + 1, HALF + o), f); };
  const topO = (i) => { const H = high(i), k = runAt(i).kind; return mix(4.2, TOP + 0.08 + LEAN[k] * H + (k === 'earth' ? 0.18 * noise('cutO', i, 2.3) * Math.min(1, H) : 0), ease(0.02, 0.4, H)); };
  function height(i, o) { // above the cut
    const to = topO(i), H = high(i), h = holdAt(i), extra = Math.max(0, plain(i, TOP) + H - plain(i, to));
    if (o <= to + 1e-6) return plain(i, to) + extra;
    const relief = (1.25 * noise('bankFold', i + 0.4 * o, 9) + 0.5 * noise('bankFold2', i - 0.5 * o, 4)) * ease(5, 9, o) * (1 - ease(14, END, o));
    return plain(i, o) + extra * (1 - ease(to, 15, o)) + h * relief;
  }
  const spot = (i, o, y) => {
    const a = Math.floor(i), f = i - a, p = landPt(a, MTN, HALF + o, y);
    if (f < 1e-6) return p;
    const q = landPt(a + 1, MTN, HALF + o, y);
    return [mix(p[0], q[0], f), y, mix(p[2], q[2], f)];
  };

  // The facets of the cell at i0: rows of points along the road, each stitched to the next.
  const meshes = new Cache();
  function facets(i0) {
    let out = meshes.get(i0);
    if (out) return out;
    out = [];
    const line = (o, step, f) => Array.from({ length: CELL / step + 1 }, (_, q) => f(i0 + q * step, o));
    const J = (n, i, a) => (hash(ch('bankJ'), Math.round(i * 2), n) - 0.5) * a * hold(Math.round(i));
    const edge = (i, o) => ({ i, o, y: plain(i, o) });
    const face = (v) => (i) => { // up the cut: v 0 at its foot, 1 at its lip
      const to = topO(i), y0 = plain(i, TOP + 0.03), y1 = height(i, to), rough = runAt(i).kind === 'earth' && v > 0 && v < 1 ? Math.min(1, high(i)) * holdAt(i) : 0;
      return { i, o: mix(TOP + 0.03, to, v) + rough * 0.3 * (hash(ch('cutFace'), Math.round(i * 2), v * 10) - 0.6), y: mix(y0, y1, v) + rough * 0.3 * (hash(ch('cutFaceY'), Math.round(i * 2), v * 10) - 0.5), face: true };
    };
    const far = (n) => (i, o) => { const a = i + J(n, i, 1), b = o + J(n + 20, i, 1.1); return { i: a, o: b, y: height(a, b) }; };
    const R = [line(TOP, 1, edge), line(0, 0.5, face(0)), line(0, 0.5, face(0.45)), line(0, 0.5, face(1)), ...ROWS.map((o, n) => line(o, n ? 2 : 1, far(n))), line(END, 1, edge)];
    for (let r = 0; r < R.length - 1; r++) {
      const A = R[r], B = R[r + 1];
      let a = 0, b = 0;
      while (a < A.length - 1 || b < B.length - 1) {
        if (b >= B.length - 1 || (a < A.length - 1 && A[a + 1].i + A[a].i <= B[b + 1].i + B[b].i)) { out.push([A[a], A[a + 1], B[b], r]); a++; } else { out.push([A[a], B[b + 1], B[b], r]); b++; }
      }
    }
    if (meshes.size > 1500) meshes.clear();
    meshes.set(i0, out);
    return out;
  }
  function ground(i, o) {
    if (o < TOP || o > END) return null;
    const k = Math.floor(i / CELL) * CELL;
    for (const c of [k, k - CELL, k + CELL]) {
      if (!own(c)) continue;
      for (const [a, b, d] of facets(c)) {
        const det = (b.o - d.o) * (a.i - d.i) + (d.i - b.i) * (a.o - d.o);
        if (Math.abs(det) < 1e-9) continue;
        const u = ((b.o - d.o) * (i - d.i) + (d.i - b.i) * (o - d.o)) / det, v = ((d.o - a.o) * (i - d.i) + (a.i - d.i) * (o - d.o)) / det;
        if (u > -1e-6 && v > -1e-6 && u + v < 1 + 1e-6) return u * a.y + v * b.y + (1 - u - v) * d.y;
      }
    }
    return null;
  }

  const of = (list, h) => list[Math.min(list.length - 1, Math.floor(h * list.length))];
  const tint = (hex, a, b, k = 0.1) => new THREE.Color(hex).multiplyScalar(1 - k / 2 + k * hash(ch('bankTone'), Math.round(a * 4), Math.round(b * 4)));
  const stand = (i) => (bamboo(i) ? 'take' : noise('stand', i, 55) > -0.1 ? 'sugi' : 'zoki');
  // Fallen leaves in broad patches, darker the deeper in; a mossy one here and there.
  function colour(i, side, o) {
    const t = clamp(0.5 + 0.55 * noise(`litter${side}`, i + 0.5 * o, 7) + 0.4 * noise(`litterO${side}`, o - 0.6 * i, 5) + 0.2 * (hash(ch('litterJ'), Math.round(i), Math.round(o)) - 0.5), 0, 0.999);
    return tint(FLOOR[side === MTN ? stand(Math.round(i)) : 'zoki'][Math.floor(t * 4)], i, o).multiplyScalar(mix(1.04, 0.8, ease(5, 17, o)));
  }
  // The steep front of a house's terrace: rough grass.
  const rough = (i, o) => straw(tint(of([0x4e5a30, 0x465229, 0x55622f, 0x5a5733], clamp(0.5 + 0.6 * noise('roughBank', i + o, 4), 0, 0.99)), i, o));
  const back = (i) => (own(i) ? Math.max(0, topO(i) - 2.4) + 0.7 * ease(0.3, 1, high(i)) : 0);
  const inner = (i, o) => own(i) && o > 5 && !bamboo(i);

  function build(i0, i1, land) {
    // (landPt bends a little way out: at the end of a run the cut's points lie on the straight line between the
    // section's own two, as world.js draws it, or the sea shows through the gap)
    const P = (v) => {
      if (v.p) return v.p;
      const p = spot(v.i, v.o, v.y), h = v.face ? holdAt(v.i) : 1;
      if (h < 1) { const a = spot(v.i, TOP, 0), b = spot(v.i, 4.2, 0), f = (v.o - TOP) / (4.2 - TOP); p[0] = mix(mix(a[0], b[0], f), p[0], h); p[2] = mix(mix(a[2], b[2], f), p[2], h); }
      return (v.p = p);
    };
    for (let c = i0; c < i1; c += CELL) if (own(c)) for (const [a, b, d, r] of facets(c)) {
      const i = (a.i + b.i + d.i) / 3, o = (a.o + b.o + d.o) / 3, kind = runAt(i).kind, H = high(i), n = Math.round(i * 2);
      let hue;
      if (r < 1) hue = tint(0x4e5a30, i, o);
      else if (r < 3 && H > 0.45 && kind !== 'slope') {
        const h = hash(ch('cutHue'), n, r);
        hue = kind === 'earth' ? tint(r === 2 && h < 0.45 ? of(SOIL, h * 2.2) : of(EARTH, hash(ch('cutHue2'), n >> 1, r)), i, r, 0.14) : kind === 'cast' ? tint(CONC[0], i / 3, 0) : tint(0x57564c, i, r);
      } else hue = r < 4 && kind === 'slope' ? tint(of([0x4e5a30, 0x5a5333, 0x465229], hash(ch('edgeHue'), n >> 2, r)), i, o) : colour(i, MTN, o);
      // (a face stands nearly upright: which way it looks is told by the road, not by "up")
      if (r > 0 && r < 3) { const eye = spot(i, TOP - 6, a.y + 3); land.tri(P(a), P(b), P(d), hue, eye, 1); } else land.tri(P(a), P(b), P(d), hue);
    }
    walls(i0, i1, land);
  }
  // A point on the cut's face, v up from its foot (m along its slope's height), d proud of it.
  function onFace(i, y, d = 0) {
    const a = Math.floor(i * 2) / 2, f = (i - a) * 2, at = (q) => { const to = topO(q), y0 = plain(q, TOP + 0.03), y1 = height(q, to), t = y / Math.max(0.05, y1 - y0); return [mix(TOP + 0.03, to, t), y0 + y]; };
    const p = at(a), q = f < 1e-6 ? p : at(a + 0.5);
    return spot(i, mix(p[0], q[0], f) - d, mix(p[1], q[1], f));
  }
  const rises = (i) => height(i, topO(i)) - plain(i, TOP + 0.03);
  function walls(i0, i1, land) {
    for (let k = Math.floor(i0 / 42) - 1; k <= Math.floor(i1 / 42); k++) {
      const r = runAt(start(k)), eye = (i) => spot(i, TOP - 6, 4);
      if (r.kind !== 'stone' && r.kind !== 'cast') continue;
      const a = Math.max(r.a, i0), b = Math.min(r.b, i1);
      if (b <= a) continue;
      const stands = (i) => own(Math.floor(i)) && rises(i) > 0.4;
      if (r.kind === 'stone') { // square stones on their corners, each face a shallow pyramid
        const w = 0.42, n0 = Math.ceil((a * DS) / (2 * w)), n1 = Math.ceil((b * DS) / (2 * w));
        for (let n = n0; n < n1; n++) for (let q = 0; q * w < 2.9; q++) {
          const i = Math.min(r.b - 0.3, ((n + (q & 1 ? 0.5 : 0)) * 2 * w) / DS), dw = w / DS;
          if (!stands(i)) continue;
          const T = Math.min(rises(i), rises(i - dw), rises(i + dw)) - 0.02, y = q * w;
          if (y - w * 0.6 > T) continue;
          const g = 0.94, V = [onFace(i - dw * g, clamp(y, 0, T), 0.02), onFace(i, clamp(y + w * g, 0, T), 0.02), onFace(i + dw * g, clamp(y, 0, T), 0.02), onFace(i, clamp(y - w * g, 0, T), 0.02)];
          const mid = onFace(i + (hash(ch('stoneX'), n, q) - 0.5) * 0.08, clamp(y + (hash(ch('stoneY'), n, q) - 0.4) * 0.16, 0, T), 0.05 + 0.07 * hash(ch('stoneOut'), n, q));
          const damp = 0.5 * noise('wallMoss', i, 5) + 0.45 * noise('wallMossY', y * 6 + i, 5) + 0.5 * (y / Math.max(0.6, T)) - 0.12 + 0.25 * (hash(ch('mossJ'), n, q) - 0.5);
          const c = damp > 0.25 ? tint(of(MOSS, hash(ch('mossHue'), n, q)), n, q) : tint(of(STONE, hash(ch('stoneHue'), n, q)), n, q), e = eye(i);
          for (let s = 0; s < 4; s++) land.tri(V[s], V[(s + 1) % 4], mid, c, e, 1);
        }
      } else { // poured in lengths of 5 m: a joint between, holes to drain it, dark streaks and moss from the top
        for (let i = a; i < b; i += 0.5) {
          if (!stands(i) || !stands(i + 0.5)) continue;
          const T = rises(i), e = eye(i), h = (q) => hash(ch('castPart'), Math.round(i * 2), q), n = Math.round(i * 2);
          if (n % 5 === 0) land.quad(onFace(i, 0, 0.012), onFace(i, T, 0.012), onFace(i + 0.03, T, 0.012), onFace(i + 0.03, 0, 0.012), tint(0x4a4840, i, 0), e, 1);
          if (n % 5 === 2) for (const y of [0.42, 1.12]) if (y < T - 0.3) land.quad(onFace(i, y, 0.014), onFace(i, y + 0.09, 0.014), onFace(i + 0.045, y + 0.09, 0.014), onFace(i + 0.045, y, 0.014), new THREE.Color(0x35332d), e, 1);
          // Moss creeping down from the coping, deeper here and there, and thin dark streaks where water runs.
          const creep = (q) => T * clamp(0.12 + 0.5 * noise('castMoss', q, 5) + 0.22 * hash(ch('castPart'), Math.round(q * 2), 1), 0, 0.72), c0 = creep(i), c1 = creep(i + 0.5);
          if (c0 > 0.05 || c1 > 0.05) land.quad(onFace(i, T, 0.016), onFace(i + 0.5, rises(i + 0.5), 0.016), onFace(i + 0.5, rises(i + 0.5) - c1, 0.016), onFace(i, T - c0, 0.016), tint(of(MOSS, h(5)), i, 1), e, 1);
          if (h(0) < 0.4) { const w = 0.02 + 0.05 * h(1), l = T * (0.4 + 0.5 * h(2)), x = i + 0.4 * h(3); land.quad(onFace(x, T, 0.02), onFace(x + w, T, 0.02), onFace(x + w * 0.7, T - l, 0.02), onFace(x + w * 0.35, T - l * 0.94, 0.02), tint(h(4) < 0.4 ? MOSS[2] : 0x7f7b6f, i, 1), e, 1); }
          const f = 0.1 + 0.22 * h(7), g = 0.1 + 0.22 * hash(ch('castPart'), n + 1, 7);
          land.quad(onFace(i, 0, 0.018), onFace(i, f, 0.018), onFace(i + 0.5, g, 0.018), onFace(i + 0.5, 0, 0.018), tint(of(MOSS, h(8)), i, 2), e, 1); // (moss along its foot)
        }
      }
      // The coping.
      for (let i = a; i < b; i += 0.5) {
        const j = i + 0.5;
        if (!stands(i) || !stands(j)) continue;
        const ring = (q) => { const T = height(q, topO(q)), o = topO(q); return [spot(q, o - 0.09, T - 0.12), spot(q, o - 0.09, T + 0.09), spot(q, o + 0.26, T + 0.09), spot(q, o + 0.26, T - 0.2)]; };
        const A = ring(i), B = ring(j), n = Math.round(i * 2), c = noise('copeMoss', i, 4) > 0.15 ? tint(of(MOSS, hash(ch('copeHue'), n, 0)), n, 3) : tint(CONC[1], n >> 2, 3), e = eye(i);
        land.quad(A[0], A[1], B[1], B[0], c, e, 1); land.quad(A[1], A[2], B[2], B[1], c); land.quad(A[2], A[3], B[3], B[2], c, spot(i, TOP + 9, 9), 1);
        for (const [q, V, s] of [[i - 0.5, A, -1], [j + 0.5, B, 1]]) if (!stands(q)) land.quad(V[0], V[1], V[2], V[3], c, spot(i + s * 9, TOP, 2), 1);
      }
    }
  }

  function* plant(i0, i1, { blocked, stood }) {
    shapes ??= makeShapes();
    const pos = [], rgb = [], C = new THREE.Color();
    const T0 = new THREE.Color(), tri = (a, b, c, k, s = 1, mh = 0.97) => { // (mh: what a green one turns to in autumn: straw, unless told)
      T0.copy(k).multiplyScalar(s);
      if (T0.g > T0.r && T0.g > T0.b) autumn(T0, mh);
      pos.push(...a, ...b, ...c); for (let q = 0; q < 3; q++) rgb.push(T0.r, T0.g, T0.b);
    };
    const put = (shape, x, y, z, rx, ry, hex, shade, mh = -1) => { // mh: its colour in autumn (world.js SEASON_FRAG)
      C.set(hex);
      for (const { v, s } of shape) {
        for (let q = 0; q < 9; q += 3) pos.push(x + v[q] * rx, y + v[q + 1] * ry, z + v[q + 2] * rx);
        const k = s * shade; let r = C.r * k; const g = C.g * k, b = C.b * k;
        if (mh >= 0) { let e = r * 37 + b * 11 - mh; e -= Math.round(e); r -= e / 37; if (r < 0) r += 1 / 37; }
        rgb.push(r, g, b, r, g, b, r, g, b);
      }
    };
    const pole = (a, b, r0, r1, hex, shade, n = 5) => {
      C.set(hex);
      const dx = b[0] - a[0], dy = b[1] - a[1], dz = b[2] - a[2], l = Math.hypot(dx, dy, dz) || 1, up = Math.abs(dy) / l > 0.6, ux = up ? 1 : -dz / Math.hypot(dx, dz), uz = up ? 0 : dx / Math.hypot(dx, dz);
      const vx = (dy * uz) / l, vy = (dz * ux - dx * uz) / l, vz = (-dy * ux) / l;
      const ring = (p, r) => Array.from({ length: n }, (_, q) => { const t = (q / n) * 6.283 + 0.4, c = Math.cos(t) * r, s = Math.sin(t) * r; return [p[0] + ux * c + vx * s, p[1] + vy * s, p[2] + uz * c + vz * s]; });
      const A = ring(a, r0), B = ring(b, r1);
      for (let q = 0; q < n; q++) { const j = (q + 1) % n, s = shade * (q & 1 ? 0.92 : 1.06); tri(A[q], A[j], B[j], C, s); tri(A[q], B[j], B[q], C, s); }
      return { A, B };
    };
    const hue = (h) => (h < 0.3 ? 0.2 : h < 0.65 ? 0.6 : 0.87);
    const sides = [];
    const wild = (i, side) => (side === MTN ? own(Math.floor(i)) || fringe(Math.floor(i)) : false) || forest(Math.floor(i));
    const yAt = (i, side, o) => (side === MTN ? ground(i, o) : null) ?? base(Math.floor(i), HALF + o, side);
    const near = (x, z, r) => stood.some((q) => Math.abs(q[0] - x) < r && Math.abs(q[1] - z) < r && Math.hypot(q[0] - x, q[1] - z) < r);
    for (const side of [MTN, -MTN]) { let any = false; for (let i = i0; i < i1 && !any; i += 2) any = wild(i, side); if (any) sides.push(side); }
    for (const side of sides) {
      const shift = (i) => (side === MTN ? 0 : S(Math.floor(i)).lay), at = (i, o, up = 0) => { const y = yAt(i, side, o + shift(i)), a = Math.floor(i), f = i - a, p = landPt(a, side, HALF + o + shift(i), y + up), q = landPt(a + 1, side, HALF + o + shift(i), y + up); return [mix(p[0], q[0], f), y + up, mix(p[2], q[2], f)]; };
      const lip = (i) => (side === MTN && own(Math.floor(i)) ? topO(i) : 2.6), cut = (i) => (side === MTN && own(Math.floor(i)) ? high(i) : 0), kindOf = (i) => (side === MTN && own(Math.floor(i)) ? stand(Math.floor(i)) : 'zoki');
      // Undergrowth: a band of bushes along the light, breaking up inward.
      for (let k = i0; k < i1; k += 0.5) for (let n = 0; n < 9; n++) {
        const h = (q) => hash(ch(`under${side}`), Math.round(k * 2), n * 16 + q), i = Math.min(i1 - 0.01, k + h(0) * 0.5);
        if (!wild(i, side)) continue;
        const steep = side === MTN && !own(Math.floor(i)) && !forest(Math.floor(i)), d = 0.25 + (n + h(1)) * (steep ? 0.42 : 1.45), o = lip(i) + d, wet = 0.5 * noise(`under${side}`, i, 6) + 0.35 * noise(`underO${side}`, i + o, 3);
        const want = (steep ? 0.6 : d > 1.6 && kindOf(i) === 'take' ? 0.06 : d < 1.6 ? 0.78 : d < 3.2 ? 0.42 : 0.1) + 0.55 * wet;
        if (h(2) > want || o > 17) continue;
        const r = mix(0.42, 1.05, h(3) * h(3)) * (d < 1.6 ? 1 : 0.9), p = at(i, o);
        if (blocked(p[0], p[2], r * 0.8, i, side, o)) continue;
        const kind = h(4), shade = d < 2.5 ? 1 : 0.84, st = kindOf(i);
        if (kind < (d < 1.7 ? 0.62 : 0.3)) { // a bush, two lumps
          const hex = of(SCRUB, h(5)), m = hue(h(6));
          for (let q = 0; q < (r > 0.55 ? 4 : 2); q++) { // (lumps of unlike size, shouldering together)
            const a = h(9) * 6.28 + q * 2.1, w = q ? r * (0.42 + 0.3 * h(10 + q)) : r * 0.8, s = q ? r * 0.72 : 0;
            put(of(shapes.bush, h(7 + q)), p[0] + Math.cos(a) * s, p[1] + (q ? r * (0.05 + 0.35 * h(11 + q)) : r * 0.25), p[2] + Math.sin(a) * s, w, w * (0.85 + 0.3 * h(8)), hex, shade * (q ? 0.9 + 0.2 * h(12 + q) : 1), m);
          }
          C.set(hex);
          for (let q = 0; q < 7; q++) { // (sprays of leaves standing out of it)
            const a = h(3) * 40 + q * 0.9, x = Math.cos(a), z = Math.sin(a), y = p[1] + r * (0.35 + 0.6 * hash(ch('spray'), Math.round(k * 2), n * 8 + q)), l = r * 0.45, w = r * 0.17, A = [p[0] + x * r * 0.7, y - 0.06, p[2] + z * r * 0.7], T = [p[0] + x * (r * 0.75 + l), y + l * 0.35, p[2] + z * (r * 0.75 + l)], M = [(A[0] + T[0]) / 2, y + l * 0.3, (A[2] + T[2]) / 2];
            tri(A, [M[0] - z * w, M[1], M[2] + x * w], T, C, 1.12 * shade, m); tri(A, T, [M[0] + z * w, M[1], M[2] - x * w], C, 1.12 * shade, m);
          }
        } else if (kind < 0.82 || st === 'sugi') { // fern: a ring of arching fronds
          fern(p, h, shade, 1);
        } else sasa(p, h, shade);
      }
      yield;
      // Dwarf bamboo in carpets.
      for (let k = i0; k < i1; k += 0.4) for (let n = 0; n < 8; n++) {
        const h = (q) => hash(ch(`sasa${side}`), Math.round(k * 5), n * 16 + q), i = Math.min(i1 - 0.01, k + h(0) * 0.4), o = lip(i) + 0.4 + (n + h(1)) * 1.1;
        if (!wild(i, side) || o > 15) continue;
        const st = kindOf(i);
        if (st === 'sugi' || 0.7 * noise(`sasaAt${side}`, i + 0.4 * o, 11) + 0.4 * noise(`sasaAtO${side}`, o - 0.5 * i, 6) < (st === 'take' ? 0.36 : 0.16) + 0.3 * h(2)) continue;
        const p = at(i, o);
        if (!blocked(p[0], p[2], 0.4, i, side, o)) sasa(p, h, o > 8 ? 0.85 : 1);
      }
      yield;
    }
    function fern(p, h, shade, size) {
      const L = size * (0.55 + 0.5 * h(3)), c = C.clone().set(of(FERN, h(5))).multiplyScalar(shade), t0 = h(6) * 6.28;
      for (let f = 0; f < 7; f++) {
        const t = t0 + f * 0.898 + (h(7 + f) - 0.5) * 0.5, x = Math.cos(t), z = Math.sin(t), l = L * (0.8 + 0.4 * h(8 + f)), w = 0.13 + 0.06 * l;
        const A = [p[0], p[1] - 0.05, p[2]], M = [p[0] + x * l * 0.55, p[1] + l * 0.55, p[2] + z * l * 0.55], T = [p[0] + x * l * 1.15, p[1] + l * 0.28, p[2] + z * l * 1.15], E = [M[0] - z * w, M[1] - 0.05, M[2] + x * w], G = [M[0] + z * w, M[1] - 0.05, M[2] - x * w];
        const m = h(9) < 0.35 ? 0.86 : 0.97; tri(A, M, E, c, 0.86, m); tri(A, G, M, c, 1, m); tri(M, T, E, c, 0.96, m); tri(M, G, T, c, 1.1, m);
      }
    }
    function sasa(p, h, shade) {
      const H = 0.45 + 0.55 * h(3), t0 = h(4) * 6.28;
      for (let f = 0; f < 6; f++) {
        const t = t0 + f * 1.05 + (h(5 + f) - 0.5) * 0.6, x = Math.cos(t), z = Math.sin(t), y = p[1] + H * (0.35 + 0.65 * h(6 + f)), r = 0.06 + 0.1 * h(7 + f), l = 0.34 + 0.2 * h(8 + f), w = 0.085, c = C.clone().set(of(SASA, h(9 + f))).multiplyScalar(shade);
        const A = [p[0] + x * r, y - 0.08, p[2] + z * r], M = [p[0] + x * (r + l * 0.45), y + 0.05, p[2] + z * (r + l * 0.45)], T = [p[0] + x * (r + l), y - 0.1, p[2] + z * (r + l)];
        tri(A, [M[0] - z * w, M[1], M[2] + x * w], T, c, 0.92); tri(A, T, [M[0] + z * w, M[1], M[2] - x * w], c, 1.08);
        if (f < 3) { const g = [p[0], p[1] - 0.05, p[2]]; tri(g, [g[0] + 0.03, g[1], g[2] + 0.02], [A[0], A[1] + 0.05, A[2]], C.clone().set(0x7d8a4a), shade); }
      }
    }
    if (!sides.includes(MTN)) return pos.length ? { pos, rgb } : null;
    // The wood: trunks in ranks.
    for (let k = Math.ceil((i0 * DS) / 2.7); k * 2.7 < i1 * DS; k++) for (let n = 0; n < 6; n++) {
      const h = (q) => hash(ch('trunk'), k, n * 16 + q), st = stand(Math.floor((k * 2.7) / DS)), tidy = st === 'sugi' ? 0.35 : 0.8;
      const i = clamp((k * 2.7 + (n & 1 ? 1.35 : 0) + (h(0) - 0.5) * 2.7 * tidy) / DS, i0, i1 - 0.01), o = 6.1 + n * 2.45 + (h(1) - 0.5) * 2.4 * tidy;
      if (!own(Math.floor(i)) || h(2) < (st === 'sugi' ? 0.1 : 0.34)) continue;
      const y = Math.min(ground(i, o), ground(i, Math.max(TOP, o - 0.4))) - 0.15, p = spot(i, o, y);
      if (blocked(p[0], p[2], 1) || near(p[0], p[2], 1.5)) continue;
      const deep = mix(1, 0.78, ease(7, 17, o));
      if (st === 'sugi') {
        const H = 9.5 + 3.5 * h(3), r = 0.17 + 0.1 * h(4), lx = (h(5) - 0.5) * 0.5, lz = (h(6) - 0.5) * 0.5, T = [p[0] + lx, p[1] + H * 0.72, p[2] + lz];
        pole(p, T, r * 1.15, r * 0.7, of(BARK.sugi, h(7)), deep);
        const w = 1.25 + 0.5 * h(8);
        put(of(shapes.spire, h(9)), T[0], T[1] - H * 0.14, T[2], w, H * 0.2, of(CEDAR, h(10)), deep);
        if (h(11) < 0.6) { const t = h(12) * 6.28, m = [mix(p[0], T[0], 0.62), mix(p[1], T[1], 0.62), mix(p[2], T[2], 0.62)]; pole(m, [m[0] + Math.cos(t) * 0.8, m[1] - 0.1, m[2] + Math.sin(t) * 0.8], 0.035, 0.015, BARK.sugi[1], deep, 3); } // (a dead branch)
      } else if (st === 'zoki') { // two or three stems from one stool
        const m = hue(h(13)), hex = of(LEAF, h(10)), bark = of(BARK.zoki, h(7));
        for (let q = 0; q < 2 + (h(3) < 0.4 ? 1 : 0); q++) {
          const t = h(4) * 6.28 + q * 2.3, H = 5.5 + 2.6 * hash(ch('stem'), k * 8 + n, q), l = 0.7 + 0.8 * hash(ch('stemOut'), k * 8 + n, q), K = [p[0] + Math.cos(t) * l * 0.35, p[1] + H * 0.5, p[2] + Math.sin(t) * l * 0.35], T = [p[0] + Math.cos(t) * l, p[1] + H, p[2] + Math.sin(t) * l];
          pole(p, K, 0.12, 0.09, bark, deep, 4); pole(K, T, 0.09, 0.05, bark, deep, 4);
          const w = 1.25 + 0.6 * hash(ch('stemW'), k * 8 + n, q);
          put(of(shapes.crown, hash(ch('stemS'), k * 8 + n, q)), T[0], T[1] + 0.2, T[2], w, w * 0.72, hex, deep * (q ? 0.94 : 1), m);
        }
      } else for (let q = 0; q < 3; q++) { // culms
        const g = (e) => hash(ch('culm'), k * 8 + n, q * 8 + e), x = p[0] + (g(0) - 0.5) * 1.9, z = p[2] + (g(1) - 0.5) * 1.9, H = 8 + 4 * g(2), t = g(3) * 6.28, T = [x + Math.cos(t) * 0.7, p[1] + H, z + Math.sin(t) * 0.7];
        pole([x, p[1] - 0.6, z], T, 0.07, 0.04, of(CULM, g(4)), deep, 3);
        for (let e = 0; e < 2; e++) put(of(shapes.pad, g(5)), T[0] + (g(6) - 0.5) * 0.8, T[1] - 0.3 - e * 1.5, T[2] + (g(7) - 0.5) * 0.8, 0.95 - e * 0.15, 0.9, of(PLUME, g(6)), deep, 0.97); // (evergreen: straw is as near as the season shader comes)
      }
    }
    yield;
    // Young trees at the light edge: a thin stem, leaves in flat layers.
    for (let k = Math.ceil(i0 / 3); k * 3 < i1; k++) {
      const h = (q) => hash(ch('sapling'), k, q), i = clamp(k * 3 + h(0) * 3, i0, i1 - 0.01), o = topO(i) + 1.2 + 3 * h(1);
      if (h(2) > 0.36 || !own(Math.floor(i)) || bamboo(Math.floor(i))) continue;
      const p = spot(i, o, ground(i, o) - 0.1);
      if (blocked(p[0], p[2], 1.2) || near(p[0], p[2], 1.4)) continue;
      const H = 1.8 + 1.8 * h(3), T = [p[0] + (h(4) - 0.5) * 0.6, p[1] + H, p[2] + (h(5) - 0.5) * 0.6], hex = of(LEAF, h(6)), m = hue(h(7));
      pole(p, T, 0.05, 0.025, BARK.zoki[2], 1, 4);
      for (let q = 0; q < 4; q++) { const f = 0.42 + q * 0.19, t = h(8) * 6.28 + q * 2.2, w = (0.85 - q * 0.12) * (0.8 + 0.4 * h(9 + q)); put(of(shapes.pad, h(10 + q)), mix(p[0], T[0], f) + Math.cos(t) * 0.35, mix(p[1], T[1], f), mix(p[2], T[2], f) + Math.sin(t) * 0.35, w, w * 0.8, hex, 0.9 + 0.06 * q, m); }
    }
    // Stones, stumps, a fallen trunk; roots and turf hanging from the lip of a bare cut.
    for (let k = Math.ceil(i0 / 3); k * 3 < i1; k++) {
      const h = (q) => hash(ch('floorBit'), k, q), i = clamp(k * 3 + h(0) * 3, i0, i1 - 0.01), o = topO(i) + 1 + 7 * h(1);
      if (!own(Math.floor(i))) continue;
      const p = spot(i, o, ground(i, o)), what = h(2);
      if (blocked(p[0], p[2], 1.3)) continue;
      if (what < 0.26) for (let q = 0; q < 1 + Math.floor(3 * h(3)); q++) { const e = clamp(i + (h(4 + q) - 0.5) * 1.4, i0, i1 - 0.01), f = o + (h(7 + q) - 0.5) * 2, s = (q ? 0.28 : 0.5) + 0.3 * h(10 + q), g = spot(e, f, ground(e, f)); put(of(shapes.stone, h(11 + q)), g[0], g[1] + s * 0.1, g[2], s, s * 0.8, h(12 + q) < 0.5 ? of(MOSS, h(13)) : of(STONE, h(13)), 0.9); }
      else if (what < 0.36 && stand(Math.floor(i)) === 'sugi') { const { B } = pole([p[0], p[1] - 0.2, p[2]], [p[0], p[1] + 0.35 + 0.2 * h(3), p[2]], 0.32, 0.24, BARK.sugi[1], 1, 6); C.set(0xb08a5c); for (let q = 1; q < 5; q++) tri(B[0], B[q], B[q + 1], C); }
      else if (what < 0.44) { const j = clamp(i + (h(3) < 0.5 ? -1 : 1) * (1.2 + h(4)), i0, i1 - 0.01), f = clamp(o + (h(5) - 0.5) * 3, topO(j) + 0.8, 17), L = spot(j, f, ground(j, f) + 0.12); p[1] += 0.12; if (own(Math.floor(j))) pole(p, L, 0.17, 0.11, 0x5d4a38, 0.95, 5); }
    }
    for (let i = i0; i < i1; i += 0.25) {
      const h = (q) => hash(ch('lip'), Math.round(i * 4), q), H = high(i);
      if (!own(Math.floor(i)) || runAt(i).kind !== 'earth' || H < 0.7) continue;
      const to = topO(i), y = height(i, to), j = Math.min(i1 - 0.001, i + 0.3), a = spot(i, to + 0.25, y + 0.1), b = spot(j, topO(j) + 0.25, height(j, topO(j)) + 0.1);
      const sag = (q) => { const e = Math.round(q * 4); return clamp(0.2 + 0.32 * noise('lipSag', q, 2.6), 0.04, 0.6) * (0.3 + 2.1 * hash(ch('lipJag'), e) ** 2); }, turf = C.clone().set(of([0x4f6a35, 0x57532f, 0x46602f, 0x5a6e38], hash(ch('lipHue'), Math.floor(i / 1.5)))).multiplyScalar(0.94 + 0.12 * h(1));
      const over = (q) => spot(q, topO(q) - 0.14, height(q, topO(q)) + 0.03), hang = (q) => { const s = sag(q); return spot(q, topO(q) - 0.12 + 0.12 * s, height(q, topO(q)) - s); }, e1 = Math.min(i1 - 0.001, i + 0.25), m0 = over(i), m1 = over(e1), n0 = hang(i), n1 = hang(e1);
      tri(a, b, m1, turf, 1.08); tri(a, m1, m0, turf, 1.08); tri(m0, m1, n1, turf, 0.86); tri(m0, n1, n0, turf, 0.94);
      for (let q = 0; q < 3; q++) if (h(10 + q) < 0.62 + 0.5 * noise('lipGrass', i, 4)) { // grass flopping over it
        const g = (e) => hash(ch('lipBlade'), Math.round(i * 4) * 3 + q, e), e = Math.min(i1 - 0.001, i + g(0) * 0.25), f = clamp(e + (g(1) - 0.5) * 0.35, i0, i1 - 0.001), o1 = topO(e), y1 = height(e, o1), l = 0.25 + 0.5 * g(2), A = spot(e, o1 + 0.15, y1 - 0.02), M = spot((e + f) / 2, o1 - 0.16, y1 + 0.05 + 0.08 * g(3)), T = spot(f, o1 - 0.26, y1 + 0.05 - l), w = 0.09 / DS, B = spot(Math.min(i1 - 0.001, (e + f) / 2 + w), o1 - 0.15, y1 + 0.04 + 0.08 * g(3));
        const c = C.clone().set(of([0x55713a, 0x4c6833, 0x66803f], g(5))); tri(A, M, B, c, 1.05); tri(M, B, T, c, 0.92);
      }
      if (h(3) < 0.3) { const l = 0.4 + 0.7 * H * 0.5 * h(4), q0 = spot(i, to - 0.1, y - 0.05), q1 = spot(i + 0.05 * (h(5) - 0.5), to - 0.22, y - l * 0.6), q2 = spot(i + 0.3 * (h(6) - 0.5), to - 0.2 - 0.12 * l, y - l); const c = C.clone().set(h(7) < 0.5 ? 0x5d4634 : 0x8a7358), w = 0.025; for (const [u, v] of [[q0, q1], [q1, q2]]) { tri(u, [u[0], u[1], u[2] + w], v, c); tri([u[0], u[1], u[2] + w], [v[0], v[1], v[2] + w], v, c, 0.9); } }
    }
    // What clings to a bare cut: fern, a tuft, a stone the rain has washed out.
    for (let k = Math.ceil(i0 * 2); k < i1 * 2; k++) for (let q = 0; q < 2; q++) {
      const h = (e) => hash(ch('cling'), k * 2 + q, e), i = Math.min(i1 - 0.01, k / 2 + h(0) * 0.5);
      if (!own(Math.floor(i)) || runAt(i).kind !== 'earth' || high(i) < 0.8 || h(1) > 0.34 + 0.4 * noise('clingAt', i, 5)) continue;
      const v = 0.12 + 0.76 * h(2), o = mix(TOP + 0.03, topO(i), v), y = ground(i, o);
      if (y === null) continue;
      const p = spot(i, o - 0.03, y);
      if (h(3) < 0.55) fern(p, h, 0.95, 0.62); else if (h(3) < 0.75) sasa(p, h, 0.9); else { const s = 0.14 + 0.2 * h(4); put(of(shapes.stone, h(5)), p[0], p[1], p[2], s, s, of(STONE, h(6)), 0.95); }
    }
    return pos.length ? { pos, rgb } : null;
  }
  const marks = (a, b) => { const out = []; for (let i = Math.floor(a); i < b; i++) { const v = own(i) ? `${runAt(i).kind} ${stand(i)}` : ''; if (out.at(-1)?.kind !== v) out.push({ kind: v, from: i * DS, to: i * DS }); out.at(-1).to = (i + 1) * DS; } return out; };
  return { own, ground, colour, rough, back, inner, build, plant, marks, high, topO, stand };
}
