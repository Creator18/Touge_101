import * as THREE from 'three';
import { crownFacets } from './mountain.js';
import { Cache } from './memory.js';

// The slope from the road down to the sea (design/zones/slope.md). Low spurs and hollows run down it: pale
// wind-cropped grass on the backs of the spurs, dark scrub crowded in the hollows, rock breaking out on the
// noses, and at the foot a broken earth bank where the turf ends and the sand begins.
//
//   const coast = createCoast({ … });
//   coast.rise(i, o)          m the ground stands above its plain section, o m out from the road's edge
//   coast.ground(i, o)        the drawn ground's height there (null where it isn't drawn with relief)
//   coast.own(i)              does this module draw the ground of the four samples i is among?
//   coast.colour(i, o)        the turf's colour there (for the strips world.js still draws itself)
//   coast.wooded(i, o)        may a tree stand there? (they gather in groups, none on the sand)
//   coast.build(i0, i1, land) ground and rock into `land`; returns the scrub's { pos, rgb }
//
// i: samples along the road; o: m from the road's edge (HALF + lay-by). All from hash(), no rand().

const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
const mix = (a, b, t) => a + (b - a) * t;
const ease = (a, b, x) => { const t = clamp((x - a) / (b - a)); return t * t * (3 - 2 * t); };
const TURF = [0x4f7a3c, 0x5c8a43, 0x6b9a49, 0x7aa551, 0x8fab5b], EARTH = [0x8d7a58, 0x7e6c4e, 0x9a8763], SAND = [0xd8c9a0, 0xd2c298, 0xddcfa9], ROCK = [0x8b8376, 0x7c7468, 0x978e80, 0x6f6a62];
const SCRUB = [0x3f6b35, 0x3a6233, 0x4a7539, 0x466b3a, 0x547d3f];
const REED = [0x9dc25c, 0x8bb84f, 0xb0c56a, 0x7fae4a];
const CELL = 4, TOP = 2.4, FOOT = 75; // samples to a column; the ground's own rows run between these offsets (both are world.js OFFS rows)

let shapes = null;
function makeShapes() {
  let seed = 11;
  const R = () => { const v = Math.sin(seed++ * 57.3) * 43758.5453; return v - Math.floor(v); };
  return Array.from({ length: 10 }, () => crownFacets(R, 6, [[0.9, -0.5, 0.72], [1.02, 0.1, 0.92], [0.6, 0.55, 1.1]], 0.78, 0.4, false));
}

// In autumn grass goes to straw, all of it alike, where each tree takes a maple's colour of its own (SEASON_FRAG's mh, 0.94 to 1).
// (Do it last: scaling a colour afterwards changes which one it gets.)
export const autumn = (c, mh) => { let x = c.r * 37 + c.b * 11 - mh; x -= Math.round(x); c.r -= x / 37; if (c.r < 0) c.r += 1 / 37; return c; };
export const straw = (c) => autumn(c, 0.97);
export function createCoast({ DS, HALF, VAL, OFFS, S, landPt, base, slope, busy, taken = () => false, beach = null, noise, hash, ch }) {
  // A cell (four samples) is drawn here where the slope runs all through it. Beside a house, a stream or a
  // tunnel's mouth it is `tight`: drawn sample by sample on the plain section, with no relief.
  const cells = new Cache();
  function cell(i) {
    const k = Math.floor(i / CELL);
    let v = cells.get(k);
    if (v === undefined) {
      v = taken(k * CELL) ? 0 : 2; // (a headland's: headland.js)
      for (let q = 0; q <= CELL && v; q++) v = Math.min(v, slope(k * CELL + q));
      for (let q = 0; q <= CELL && v === 2; q++) if (busy(k * CELL + q)) v = 1;
      if (cells.size > 20000) cells.clear();
      cells.set(k, v);
    }
    return v;
  }
  const own = (i) => cell(i) > 0, loose = (i) => cell(i) === 2;
  // How much relief sample i may have: none along the edge of a cell drawn plainly.
  const holds = new Cache();
  function hold(i) {
    let v = holds.get(i);
    if (v !== undefined) return v;
    v = 1;
    const k = Math.floor(i / CELL);
    for (let q = k - 4; q <= k + 4; q++) if (!loose(q * CELL)) v = Math.min(v, clamp((i < q * CELL ? q * CELL - i : i > (q + 1) * CELL ? i - (q + 1) * CELL : 0) / 11));
    v = v * v * (3 - 2 * v);
    if (holds.size > 40000) holds.clear();
    holds.set(i, v);
    return v;
  }
  // Where the turf ends: wandering, and never above the height the sea reaches in a storm.
  const edges = new Cache();
  function edge(f) {
    const i = Math.round(f);
    let e = edges.get(i);
    if (e === undefined) {
      e = 64 + 6 * noise('turfEdge', i, 13) + 2 * noise('turfEdge2', i, 4);
      while (e < 170 && base(i, HALF + S(i).lay + e) > -36) e += 3;
      if (edges.size > 40000) edges.clear();
      edges.set(i, e);
    }
    return e;
  }
  // −1: the bed of a hollow … 1: a spur's back. Sharp in the bed and along the back; they lean as they go down.
  const fold = (i, o) => clamp(2.5 * Math.abs(noise('fold', i + o * 0.16 * noise('foldLean', i, 90), 15)) - 1 + 0.35 * noise('fold2', i - o * 0.1, 6), -1, 1);
  function rise(i, o) {
    if (o <= 6 || o >= FOOT || !own(i) || !own(i - 1)) return 0;
    const h = hold(i), e = edge(i);
    if (h <= 0) return 0;
    const up = fold(i, o) * 4.4 * ease(6, 24, o) * (1 - ease(e - 18, e + 1, o));
    const lip = o < e ? 1.6 * ease(e - 14, e - 1, o) : 1.6 * (1 - clamp((o - e) / 1.3)); // (the bank at the foot)
    return h * (up + lip * (0.6 + 0.4 * noise('lip', i, 7)));
  }
  const height = (i, o) => { // (between samples too)
    const a = Math.floor(i), f = i - a, at = (j) => base(j, HALF + S(j).lay + o) + rise(j, o);
    return f < 1e-6 ? at(a) : mix(at(a), at(a + 1), f);
  };
  function point(i, o, seat = true) { // (seat: on the drawn facets)
    const a = Math.floor(i), f = i - a, p = landPt(a, VAL, HALF + S(a).lay + o, 0), y = (seat ? ground(i, o) : null) ?? height(i, o);
    if (f < 1e-6) return [p[0], y, p[2]];
    const q = landPt(a + 1, VAL, HALF + S(a + 1).lay + o, 0);
    return [mix(p[0], q[0], f), y, mix(p[2], q[2], f)];
  }

  const C = new THREE.Color(), tint = (hex, a, b) => new THREE.Color(hex).multiplyScalar(0.96 + 0.08 * hash(ch('coastTone'), a, b));
  // The turf in broad patches: pale and dry on the spurs, deep green in the hollows.
  function colour(i, o) {
    const t = 1.75 + 1.7 * fold(i, o) + 1.1 * noise('turf', i + o * 0.35, 9) + 0.7 * noise('turfO', o + i * 0.8, 11);
    const c = tint(TURF[Math.round(clamp(t, 0, 4))], Math.floor(i), Math.floor(o));
    return straw(c);
  }
  const sand = (i, o) => beach?.(i, o) ?? tint(SAND[Math.floor(1.5 + 1.49 * noise('sandHue', i + o * 0.3, 10))], Math.floor(i / 3), Math.floor(o / 6));
  const scrub = (i, o) => 0.62 * noise('scrub', i + o * 0.22, 12) + 0.42 * noise('scrubO', o * 0.9 + i * 0.5, 13) - 0.55 * fold(i, o); // > 0.3: a thicket
  const wooded = (i, o) => o < 9 || (o < edge(i) - 6 && (0.7 * noise('grove', i + o * 0.2, 17) + 0.4 * noise('groveO', o + i * 0.6, 15) > 0.08 || hash(ch('loneTree'), i, Math.round(o)) < 0.12));

  // One column's points, top to foot. In a tight cell and along its edge: the section's own corners.
  function column(i) {
    const e = Math.min(edge(i), FOOT - 2);
    if (!loose(i) || !loose(i - 1)) return [...OFFS.filter((o) => o >= 4.2 && o < e - 1), e, e + 1.3, FOOT].map((o) => ({ i, o }));
    const J = (n, a) => (hash(ch('coastJ'), i, n) - 0.5) * a;
    return [{ i, o: 4.2 }, ...[8.5, 13.5, 19.5, 27, 35, 43].map((o, n) => ({ i: i + J(n, 2), o: o + J(n + 10, 0.32 * o ** 0.75) })), { i: i + J(7, 2), o: e - 13 }, { i: i + J(8, 1.6), o: e - 5 }, { i, o: e }, { i, o: e + 1.3 }, { i, o: FOOT }];
  }
  // The facets of the cell at i: triples of points { i, o, y }, each point shared with its neighbours.
  const meshes = new Cache(), pts = (v) => { v.y ??= height(v.i, v.o); return v; };
  function facets(i0) {
    let out = meshes.get(i0);
    if (out) return out;
    out = [];
    // Two rows of points side by side, joined whatever their numbers.
    const stitch = (A, B, by) => {
      let a = 0, b = 0;
      while (a < A.length - 1 || b < B.length - 1) {
        if (b >= B.length - 1 || (a < A.length - 1 && A[a + 1][by] + A[a][by] <= B[b + 1][by] + B[b][by])) { out.push([A[a], A[a + 1], B[b]]); a++; } else { out.push([A[a], B[b + 1], B[b]]); b++; }
      }
    };
    const step = loose(i0) ? CELL : 1;
    for (let i = i0; i < i0 + CELL; i += step) {
      const A = column(i), B = column(i + step), line = (o) => Array.from({ length: step + 1 }, (_, q) => ({ i: i + q, o }));
      stitch(line(TOP), [A[0], B[0]], 'i');
      const a = A.slice(0, -1), b = B.slice(0, -1);
      stitch(a, b, 'o');
      stitch([a.at(-1), b.at(-1)], line(FOOT), 'i'); // (the foot meets world.js's strips, a point to each sample)
    }
    for (const f of out) f.forEach(pts);
    if (meshes.size > 1500) meshes.clear();
    meshes.set(i0, out);
    return out;
  }
  // The drawn ground's own height at (i, o), so what stands there stands on its facets. null: not drawn here.
  function ground(i, o) {
    if (o < TOP || o > FOOT) return null;
    const k = Math.floor(i / CELL) * CELL;
    for (const c of [k, k - CELL, k + CELL]) {
      if (cell(c) !== 2) continue;
      for (const [a, b, d] of facets(c)) {
        const det = (b.o - d.o) * (a.i - d.i) + (d.i - b.i) * (a.o - d.o);
        if (Math.abs(det) < 1e-9) continue;
        const u = ((b.o - d.o) * (i - d.i) + (d.i - b.i) * (o - d.o)) / det, v = ((d.o - a.o) * (i - d.i) + (a.i - d.i) * (o - d.o)) / det;
        if (u > -1e-6 && v > -1e-6 && u + v < 1 + 1e-6) return u * a.y + v * b.y + (1 - u - v) * d.y;
      }
    }
    return null;
  }
  const outcrops = new Cache();
  function outcrop(k) { // rock on a spur's nose: at most one to each 26 samples
    if (outcrops.has(k)) return outcrops.get(k);
    const h = (q) => hash(ch('outcrop'), k, q);
    let best = null;
    if (h(0) < 0.6) for (let q = 0; q < 8; q++) { const i = k * 26 + 3 + Math.floor(h(1) * 12) + q, o = 20 + h(2) * 32, f = fold(i, o); if (!best || f > best.f) best = { i, o, f, k, r: 1.6 + 2.2 * h(3), n: 3 + Math.floor(h(4) * 5) }; }
    if (best && (best.f < 0.15 || hold(best.i) < 0.7)) best = null;
    if (outcrops.size > 4000) outcrops.clear();
    outcrops.set(k, best);
    return best;
  }

  function build(i0, i1, land) {
    shapes ??= makeShapes();
    const P = (v) => (v.p ??= point(v.i, v.o, false));
    const face = (a, b, c) => {
      const i = (a.i + b.i + c.i) / 3, o = (a.o + b.o + c.o) / 3, over = (v) => v.o - edge(v.i), top = Math.min(over(a), over(b), over(c)), foot = Math.max(over(a), over(b), over(c));
      const ei = Math.round(i), k = Math.round(o * 3);
      land.tri(P(a), P(b), P(c), top < -0.8 ? colour(i, o) : foot < 2.5 && hold(ei) > 0 ? tint(EARTH[Math.floor(hash(ch('earth'), ei, k) * 3)], ei, k) : sand(i, o));
    };
    for (let i = i0; i < i1; i += CELL) if (own(i)) for (const f of facets(i)) face(...f);
    // Rock: a few blunt heads together, leaning out of the turf.
    for (let k = Math.floor(i0 / 26) - 1; k <= Math.floor(i1 / 26); k++) {
      const c = outcrop(k);
      if (!c || c.i < i0 || c.i >= i1) continue;
      for (let n = 0; n < c.n; n++) {
        const h = (q) => hash(ch('outcropPart'), c.k, n * 20 + q), r = c.r * (n ? 0.45 + 0.5 * h(0) : 1), [x, y, z] = point(c.i + (n ? (h(1) - 0.5) * c.r * 2.4 : 0), c.o + (n ? (h(2) - 0.35) * c.r * 3.2 : 0)), H = r * (0.38 + 0.42 * h(3)), turn = h(4) * 6, sides = 6;
        const V = [[1.3, -r * 0.9], [1.05, H * 0.3], [0.58, H]].map(([w, up], l) => Array.from({ length: sides }, (_, s) => { const t = turn + ((s + (h(5 + s) - 0.5) * 0.7) / sides) * 6.283, q = r * w * (0.75 + 0.45 * hash(ch('outcropV'), c.k * 8 + n, l * 8 + s)); return [x + Math.cos(t) * q + l * 0.12 * r, y + up + (l === 2 ? (hash(ch('outcropY'), c.k * 8 + n, s) - 0.5) * H * 0.7 : 0), z + Math.sin(t) * q]; }));
        const core = [x, y, z], hue = (s) => tint(ROCK[Math.floor(hash(ch('outcropHue'), c.k * 8 + n, s) * 4)], c.k, n * 8 + s);
        for (let l = 0; l < 2; l++) for (let s = 0; s < sides; s++) { const f = (s + 1) % sides, w = hue(s); land.tri(V[l][s], V[l][f], V[l + 1][f], w, core, -1); land.tri(V[l][s], V[l + 1][f], V[l + 1][s], w, core, -1); }
        for (let s = 1; s < sides - 1; s++) land.tri(V[2][0], V[2][s], V[2][s + 1], hue(9));
      }
    }
    // Scrub: low domes shouldering together in the hollows, big in the middle of a thicket, small at its rim.
    const pos = [], rgb = [], stepI = 1.28, stepO = 2.4;
    for (let k = Math.ceil(i0 / stepI); k * stepI < i1; k++) for (let n = 0; n < 25; n++) {
      const h = (q) => hash(ch('scrubAt'), k, n * 12 + q), i = clamp((k + (h(0) - 0.5) * 0.9) * stepI, i0, i1 - 0.01), o = 8 + (n + h(1)) * stepO;
      if (!loose(Math.floor(i))) continue;
      const g = scrub(i, o), e = edge(i), H = hold(Math.floor(i));
      if (o > e - 1 || H < 0.15) continue;
      const lone = h(2) < 0.006, d = clamp((g - 0.34) * 3.4);
      if (g < 0.34 + 0.12 * (h(8) - 0.5) && !lone) continue;
      const r = (lone ? 0.9 + 0.7 * h(3) : mix(1.05, 2.3, d) * (0.8 + 0.45 * h(3))) * mix(0.6, 1, ease(8, 18, o)), p = point(i, o);
      C.set(SCRUB[Math.floor(h(4) * SCRUB.length)]);
      const mh = h(5) < 0.3 ? 0.2 : h(5) < 0.65 ? 0.6 : 0.89, tall = r * (0.85 + 0.5 * h(6));
      for (const { v, s } of shapes[Math.floor(h(7) * 10)]) {
        const w = []; for (let q = 0; q < 9; q += 3) w.push([p[0] + v[q] * r, p[1] + r * 0.18 + v[q + 1] * tall, p[2] + v[q + 2] * r]);
        const shade = s * (0.86 + 0.2 * d); let cr = C.r * shade; const cg = C.g * shade, cb = C.b * shade;
        let x = cr * 37 + cb * 11 - mh; x -= Math.round(x); cr -= x / 37; if (cr < 0) cr += 1 / 37; // (one autumn colour to a bush: see mountain.js)
        pos.push(...w[0], ...w[1], ...w[2]); rgb.push(cr, cg, cb, cr, cg, cb, cr, cg, cb);
      }
    }
    // Tall grass (susuki) in loose drifts on the open turf: a few blades leaning out from one foot.
    for (let k = i0 * 2; k < i1 * 2; k++) for (let n = 0; n < 9; n++) {
      const h = (q) => hash(ch('susuki'), k, n * 16 + q), i = Math.min(i1 - 0.01, k / 2 + h(0) * 0.5), o = 4.6 + (n + h(1)) ** 1.35 * 1.7;
      if (!loose(Math.floor(i)) || o > edge(i) - 1.5) continue;
      if (0.8 * noise('drift', i + o * 0.5, 5) + 0.5 * noise('driftO', o - i * 0.4, 6) < 0.22 + 0.5 * h(2) || scrub(i, o) > 0.3) continue;
      const [x, y, z] = point(i, o), H = (0.55 + 0.75 * h(3)) * (o > 9 ? 1.25 : 0.9), t0 = h(4) * 6.28;
      C.set(REED[Math.floor(h(5) * REED.length)]);
      for (let b = 0; b < 7; b++) {
        const a = t0 + b * 0.898 + (h(6 + b) - 0.5), c = Math.cos(a), s = Math.sin(a), l = H * (0.7 + 0.5 * h(10 + b)), w = 0.17 + 0.1 * l, D = straw(C.clone().multiplyScalar(b & 1 ? 0.94 : 1.1));
        const A = [x - s * w, y - 0.12, z + c * w], B = [x + s * w, y - 0.12, z - c * w], T = [x + c * l * 0.42, y + l, z + s * l * 0.42];
        const e = 0.006, k3 = [-c * e, 0, -s * e], b3 = (p) => [p[0] + k3[0], p[1], p[2] + k3[2]]; // (a blade has a little thickness: its lit side lies over its shaded one)
        pos.push(...A, ...B, ...T, ...b3(B), ...b3(A), ...b3(T));
        for (let v = 0; v < 6; v++) rgb.push(D.r, D.g, D.b);
      }
    }
    return pos.length ? { pos, rgb } : null;
  }
  const marks = (i0, i1) => { const out = []; for (let k = Math.floor(i0 / 26); k * 26 < i1; k++) { const c = outcrop(k); if (c) out.push({ m: c.i * DS, o: Math.round(c.o), r: +c.r.toFixed(1) }); } return out; };
  return { own, loose, rise, ground, colour, sand, edge, wooded, build, marks };
}
