import * as THREE from 'three';
import { Cache } from './memory.js';

// The mountain above the cliffs, up to the ridge (design/zones/mountain.md). Spurs run down from a rising
// and falling ridge with steep gullies between them, small ribs on the big ones, and the whole of it is
// wrapped in one closed canopy: rounded broadleaf crowns, and dark ranks of planted cedar in blocks with
// straight edges. Bare rock towers stand out of it near the peaks, and now and then a landslip has left a
// pale scar down a gully.
//
//   const mt = createMountain({ … });
//   mt.on(m)                       is column m (S_CAP samples) this mountain's (else world.js's plain facets)?
//   mt.build(i0, i1, land)         the ground and the rock into `land`; returns the canopy's { pos, rgb }
//   mt.at(i, d)                    [x, y, z] of the ground d metres in from the cliff's top at sample i
//
// i: samples along the road (may fall between two); d: metres inland. All from hash(), no rand().

const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
const mix = (a, b, t) => a + (b - a) * t;
const ease = (a, b, x) => { const t = clamp((x - a) / (b - a)); return t * t * (3 - 2 * t); };
const FLOOR = [0x36512d, 0x3b5830, 0x324a2b], UNDER = [0x24392c, 0x283e2f, 0x21352a], FIELD = [0x6f9b3d, 0x648f37, 0x7aa447, 0x5d8a3a];
const LEAF = [0x3f6b35, 0x4d7a3a, 0x3a6433, 0x5a8540, 0x46703a, 0x55803c, 0x688f45], CEDAR = [0x2c5240, 0x2f5a45, 0x294a3a, 0x315643], YOUNG = [0x5d8a55, 0x54804d];
const CHERRY = [0xf7c3d6, 0xf2a9c4, 0xeeb2ca], ROCK = [0x8c8478, 0x7f776d, 0x978d7e, 0x857d72], SCAR = [0x9d8f73, 0x928467, 0xa8997c];
const ROWS = [0, 8, 18, 30, 45, 62, 82, 105, 130, 158, 190, 225, 265, 315, 380, 560, 950];
const STEP = 4; // samples between the ground's columns

// ---- crowns, each shape made once: facets [9 numbers, shade], only those that can be seen from the road
// (it is always on the +x side of the mountain and below) ----
export function crownFacets(R, n, rings, tip, wob, cull = true) { // rings: [radius, height, shade of the band above it]
  const out = [], turn = R() * 6.28, P = rings.map(([r, y]) => Array.from({ length: n }, (_, k) => {
    const a = turn + ((k + (R() - 0.5) * 0.5) / n) * 6.283, q = r * (1 - wob / 2 + wob * R());
    return [Math.cos(a) * q, y + (R() - 0.5) * wob * 0.35, Math.sin(a) * q];
  }));
  const top = [(R() - 0.5) * wob * 0.5, tip, (R() - 0.5) * wob * 0.5];
  const put = (a, b, c, s) => {
    const ux = b[0] - a[0], uy = b[1] - a[1], uz = b[2] - a[2], vx = c[0] - a[0], vy = c[1] - a[1], vz = c[2] - a[2];
    const nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nz = ux * vy - uy * vx, l = Math.hypot(nx, ny, nz) || 1;
    if (cull && nx / l < -0.5) return; // (its far side)
    out.push({ v: [...a, ...b, ...c], s: s * (0.95 + 0.1 * R()) });
  };
  for (let k = 0; k < n; k++) {
    const j = (k + 1) % n;
    for (let q = 0; q < P.length - 1; q++) { put(P[q][k], P[q + 1][k], P[q][j], rings[q][2]); put(P[q][j], P[q + 1][k], P[q + 1][j], rings[q][2]); }
    put(P.at(-1)[k], top, P.at(-1)[j], rings.at(-1)[2]);
  }
  return out;
}
let shapes = null;
function makeShapes() {
  let seed = 3;
  const R = () => { const v = Math.sin(seed++ * 91.7) * 43758.5453; return v - Math.floor(v); };
  const crown = (...a) => crownFacets(R, ...a);
  const many = (n, f) => Array.from({ length: n }, f);
  return {
    round: many(10, () => crown(7, [[0.78, -0.55, 0.7], [1.05, 0.05, 0.9], [0.66, 0.62, 1.1]], 0.92, 0.3)),
    far: many(8, () => crown(6, [[0.95, -0.3, 0.8], [0.72, 0.5, 1.08]], 0.9, 0.3)),
    cedar: many(6, () => [...crown(7, [[1, 0, 0.78]], 1.75, 0.3), ...crown(6, [[0.7, 1.05, 1.02]], 2.75, 0.3)]),
    spire: many(5, () => crown(5, [[1, 0, 0.92]], 2.7, 0.3)),
  };
}

export function createMountain({ S, DS, S_CAP, RING_D, cliffTop, ringY, ringPoint, valley, plain, thin, on, noise, hash, ch, inStream, taken, fields = () => 0, tended = () => false }) {
  // How the ground of sample i runs inland: where it starts, its heights at the rings, how much of the
  // relief it may have (none beside a bridge's valley or over a plain) and how near it is to the plain
  // facets of the next region (there it must lie exactly along their edge).
  const cols = new Cache();
  function col(i) {
    let c = cols.get(i);
    if (c) return c;
    const [x0, y0, z0] = cliffTop(i);
    let xs = 0, zs = 0;
    for (let q = -8; q <= 8; q += 2) { const p = cliffTop(i + q); xs += p[0]; zs += p[2]; }
    const ys = RING_D.map((_, r) => ringY(i, r, y0));
    let seam = 0;
    const m = Math.floor(i / S_CAP);
    for (let q = m - 3; q <= m + 3; q++) if (!on(q)) seam = Math.max(seam, 1 - clamp((i < q * S_CAP ? q * S_CAP - i : i > (q + 1) * S_CAP ? i - (q + 1) * S_CAP : 0) / 16));
    c = { x0, y0, z0, xm: xs / 9, zm: zs / 9, ys, seam, v: valley(i), flat: plain(i) };
    if (cols.size > 6000) cols.clear();
    cols.set(i, c);
    return c;
  }
  const ringAt = (d) => { let r = 0; while (r < RING_D.length - 1 && d > RING_D[r]) r++; const a = r ? RING_D[r - 1] : 0; return [r, clamp((d - a) / (RING_D[r] - a))]; };
  // The spurs: |a slow wave|, so the gullies are sharp and the spurs broad; they lean along the road as
  // they come down. −1 (a gully's bed) … 1 (a spur's back).
  const lean = (i, d) => i + d * 0.13 * noise('spurLean', i, 120) + 5 * noise('spurWob', d, 60);
  const spur = (i, d) => clamp(Math.abs(noise('spur', lean(i, d), 34)) * 2.9 - 1, -1, 1);
  const rib = (i, d) => clamp(Math.abs(noise('rib', lean(i, d) + 3 * noise('ribWob', d, 34), 10)) * 3 - 1, -1, 1);
  const relief = (i, d) => spur(i, d) * 25 * ease(4, 120, d) * (1 - 0.6 * ease(230, 400, d)) + rib(i, d) * 4.5 * ease(8, 60, d) * (1 - 0.7 * ease(260, 420, d)) + 9 * noise('knoll', i + d * 0.4, 13) * ease(150, 300, d);
  function flatW(c, d) { return clamp(c.flat * (1 - 0.55 * ease(140, 380, d))); }
  function onCol(i, c, d) {
    const [r, t] = ringAt(d), ya = r ? c.ys[r - 1] : c.y0, w = ease(0, 26, d);
    const free = (1 - c.v * (1 - ease(120, 330, d))) * (1 - flatW(c, d));
    let p = [mix(c.x0, c.xm, w) - d, mix(ya, c.ys[r], t) + relief(i, d) * free, mix(c.z0, c.zm, w)];
    if (c.seam > 0) { // (the old facets' own line)
      const m = Math.floor(i / S_CAP), f = i / S_CAP - m, q = (s) => { if (s < 0) return [c.x0, c.y0, c.z0]; const a = ringPoint(m, s); if (!f) return a; const b = ringPoint(m + 1, s); return [0, 1, 2].map((k) => mix(a[k], b[k], f)); };
      const a = q(r - 1), b = q(r), s = c.seam >= 1 ? 1 : ease(0, 1, c.seam);
      p = [0, 1, 2].map((k) => mix(p[k], mix(a[k], b[k], t), s));
    }
    return p;
  }
  function at(i, d) { // (between the ground mesh's own columns, so what stands there stands on its facets)
    const a = Math.floor(i / STEP) * STEP, f = (i - a) / STEP, p = onCol(a, col(a), d);
    if (f < 1e-6) return p;
    const q = onCol(a + STEP, col(a + STEP), d);
    return [mix(p[0], q[0], f), mix(p[1], q[1], f), mix(p[2], q[2], f)];
  }

  // What grows at (i, d): a cedar plantation, a young one, or the wild wood. Blocks with straight edges,
  // squared to the slope.
  function stand(i, d) {
    const a = Math.floor((i + d * 0.12) / 30), b = Math.floor((d + 18 * hash(ch('blockUp'), a) + i * 0.15) / 68), h = hash(ch('block'), a, b);
    return h < 0.4 ? 'cedar' : h < 0.45 ? 'young' : 'wood';
  }
  // Bare rock towers near the peaks: one place in each stretch of 40 samples at most.
  const cragCache = new Cache();
  function crag(k) {
    if (cragCache.has(k)) return cragCache.get(k);
    const h = (q) => hash(ch('crag'), k, q), i = k * 40 + 6 + h(0) * 28;
    let best = null;
    if (h(1) < 0.42) for (let q = 0; q < 7; q++) { const j = Math.round(i + (q - 3) * 3), d = 95 + h(2) * 115, s = spur(j, d); if (!best || s > best.s) best = { i: j, d, s, size: 13 + h(3) * 11, n: 4 + Math.floor(h(4) * 4), k }; }
    if (best) { const c = col(Math.floor(best.i / STEP) * STEP); if (best.s < 0.2 || c.v > 0.02 || c.flat > 0.05 || c.seam > 0) best = null; }
    if (cragCache.size > 2000) cragCache.clear();
    cragCache.set(k, best);
    return best;
  }
  // A landslip's scar down a gully: [i of its middle at d] between d0 and d1.
  const slipCache = new Cache();
  function slip(k) {
    if (slipCache.has(k)) return slipCache.get(k);
    const h = (q) => hash(ch('slip'), k, q);
    let best = null;
    if (h(0) < 0.38) {
      const d = 95 + h(1) * 60, i = k * 170 + 20 + h(2) * 100;
      for (let q = 0; q < 30; q++) { const s = spur(i + q, d); if (!best || s < best.s) best = { i: Math.round(i + q), s, d0: d - 38 - h(3) * 22, d1: d + 45 + h(4) * 45, w: 3 + h(5) * 2.4, k }; }
      const c = col(Math.floor(best.i / STEP) * STEP); if (c.v > 0.02 || c.flat > 0.05 || c.seam > 0) best = null;
    }
    if (slipCache.size > 2000) slipCache.clear();
    slipCache.set(k, best);
    return best;
  }
  const slipMid = (s, d) => s.i + 1.6 * noise('slipMid', d + s.k * 77, 26), slipHalf = (s, d) => s.w * Math.pow(Math.max(0, Math.sin(Math.PI * clamp((d - s.d0) / (s.d1 - s.d0)))), 0.55) * (0.8 + 0.35 * noise('slipW', d + s.k * 31, 12));

  function build(i0, i1, land) {
    shapes ??= makeShapes();
    const tone = (list, a, b, n) => new THREE.Color(list[Math.floor(hash(ch('mtHue'), a, b, n) * list.length)]).multiplyScalar(0.94 + 0.12 * hash(ch('mtTone'), a, b, n));
    // The ground, dark under the trees.
    for (let i = i0; i < i1; i += STEP) {
      if (!on(Math.floor(i / S_CAP))) continue;
      const j = i + STEP, A = ROWS.map((d) => at(i, d)), B = ROWS.map((d) => at(j, d)), wide = col(i).flat > 0.5 && col(j).flat > 0.4;
      const kind = (n, s) => tone(wide && ROWS[n] < 120 && A[n + 1][1] - A[0][1] < 12 ? FIELD : stand(i + 2, (ROWS[n] + ROWS[n + 1]) / 2) === 'cedar' ? UNDER : FLOOR, i, n, s);
      const field = ROWS.indexOf(fields(i)); // (drawn by paddies.js or tea.js as far as this row)
      const T = [0, 1, 2, 3, 4].map((q) => (q === 0 ? A[0] : q === 4 ? B[0] : cliffTop(i + q)));
      if (field < 1) { land.tri(T[0], T[1], A[1], kind(0, 0)); land.tri(T[1], T[2], A[1], kind(0, 1)); land.tri(T[2], B[1], A[1], kind(0, 2)); land.tri(T[2], T[3], B[1], kind(0, 3)); land.tri(T[3], T[4], B[1], kind(0, 4)); }
      for (let n = field < 1 ? 1 : field; n < ROWS.length - 1; n++) {
        const a = A[n], b = B[n], c = B[n + 1], d = A[n + 1];
        if (Math.abs(a[1] - c[1]) < Math.abs(b[1] - d[1])) { land.tri(a, b, c, kind(n, 0)); land.tri(a, c, d, kind(n, 1)); } else { land.tri(a, b, d, kind(n, 0)); land.tri(b, c, d, kind(n, 1)); }
      }
    }
    // The rock: blunt towers side by side, taller in the middle, standing out of the wood.
    const crags = [], slips = [];
    for (let k = Math.floor(i0 / 40) - 1; k <= Math.floor(i1 / 40) + 1; k++) { const c = crag(k); if (c) crags.push(c); }
    for (let k = Math.floor(i0 / 170) - 1; k <= Math.floor(i1 / 170); k++) { const s = slip(k); if (s) slips.push(s); }
    for (const c of crags) {
      if (c.i < i0 || c.i >= i1) continue;
      for (let n = 0; n < c.n; n++) {
        const h = (q) => hash(ch('cragPart'), c.k, n * 16 + q), mid = n - (c.n - 1) / 2, r = c.size * (0.42 + 0.22 * h(0));
        const [x, y, z] = at(c.i + (mid * c.size * 0.72) / DS, c.d + (h(1) - 0.5) * c.size * 0.9), H = c.size * (1.75 - (0.9 * Math.abs(mid)) / c.n + 0.75 * h(2)), sides = 6, turn = h(3) * 6;
        const lv = [[1.12, -r * 0.9], [1, H * 0.34], [0.86, H * 0.4], [0.74, H * 0.78], [0.42, H]];
        const V = lv.map(([w, up], l) => Array.from({ length: sides }, (_, e) => { const a = turn + ((e + (h(4 + e) - 0.5) * 0.6) / sides) * 6.283, q = r * w * (0.84 + 0.3 * hash(ch('cragV'), c.k * 8 + n, l * 8 + e)); return [x + Math.cos(a) * q, y + up + (l > 2 ? (hash(ch('cragY'), c.k * 8 + n, l * 8 + e) - 0.5) * r * 0.55 : 0), z + Math.sin(a) * q]; }));
        const core = [x, y + H * 0.4, z];
        for (let l = 0; l < lv.length - 1; l++) for (let e = 0; e < sides; e++) { const f = (e + 1) % sides, hue = tone(ROCK, c.k * 8 + n, l * 8 + e, 5); land.tri(V[l][e], V[l][f], V[l + 1][f], hue, core, -1); land.tri(V[l][e], V[l + 1][f], V[l + 1][e], hue, core, -1); }
        for (let e = 1; e < sides - 1; e++) land.tri(V[4][0], V[4][e], V[4][e + 1], tone([0x5f7a42, 0x587240], c.k, e, n));
      }
    }
    // The scars: a trough of pale earth, fanning out at its foot.
    for (const s of slips) {
      if (s.i < i0 || s.i >= i1) continue;
      let was = null;
      for (let d = s.d0; ; d = Math.min(s.d1, d + 9)) {
        const m = slipMid(s, d), w = slipHalf(s, d), P = [-1, -0.35, 0.4, 1].map((e) => { const p = at(m + e * w, d); p[1] += Math.abs(e) < 1 ? 0.9 : 1.3; return p; });
        if (was) for (let e = 0; e < 3; e++) land.quad(was[e], was[e + 1], P[e + 1], P[e], tone(SCAR, s.k * 40 + Math.round(d), e, 7));
        was = P;
        if (d >= s.d1) break;
      }
    }

    // The canopy: crowns in jittered rows, wider apart the farther in they stand.
    const pos = [], rgb = [], C = new THREE.Color();
    const place = (shape, x, y, z, rx, ry, color, shade, mh) => {
      for (const { v, s } of shape) {
        for (let k = 0; k < 9; k += 3) pos.push(x + v[k] * rx, y + v[k + 1] * ry, z + v[k + 2] * rx);
        const q = s * shade; let r = color.r * q; const g = color.g * q, b = color.b * q;
        if (mh >= 0) { let e = r * 37 + b * 11 - mh; e -= Math.round(e); r -= e / 37; if (r < 0) r += 1 / 37; } // (one autumn colour for the whole tree: world.js SEASON_FRAG picks it by r and b)
        rgb.push(r, g, b, r, g, b, r, g, b);
      }
    };
    let row = 0;
    for (let d = 1.5; d < 470; row++) {
      const gap = d < 60 ? 5.4 : d < 150 ? 7 : d < 260 ? 10 : 15, N = Math.round(((i1 - i0) * DS) / gap), step = (i1 - i0) / N;
      for (let n = 0; n < N; n++) {
        const key = Math.round(i0 / (i1 - i0)) * 64 + n, h = (q) => hash(ch('crown'), key, row * 16 + q);
        const i = i0 + (n + 0.5 + (row & 1 ? 0.25 : -0.25) + (h(0) - 0.5) * 0.62) * step, e = Math.max(0.5, d + (h(1) - 0.5) * gap * 0.7);
        const c = col(Math.floor(i / STEP) * STEP), [x, y, z] = at(i, e), m = Math.floor(i / S_CAP);
        const bare = on(m) ? 0 : thin(m, e, y - c.y0); // (the wood thins out into the next region's open land)
        if (h(10) < bare || tended(i, e)) continue;
        if (c.flat > 0.02 && e < 12 + 170 * Math.min(1, c.flat * 1.4) && (e < 10 || y - c.y0 < 5)) continue; // (fields, a town: until the ground climbs)
        if (crags.some((k) => Math.abs((i - k.i) * DS) < k.size * 0.36 * k.n + 1 && e < k.d + k.size * 0.3 && e > k.d - k.size * 0.8)) continue;
        if (slips.some((s) => e > s.d0 && e < s.d1 && Math.abs(i - slipMid(s, e)) < slipHalf(s, e) + gap * 0.7 && e > s.d0 - 4)) continue;
        const side = at(i + 2, e), up = at(i, e + 4);
        // On a steep flank a cell holds more ground, so more trees.
        const steep = Math.min(2.6, Math.hypot(1, (side[1] - y) / (2 * DS), (up[1] - y) / 4) / 1.3), out = 0.62 + 0.4 * Math.max(0, steep - 1), // (and stands clear of the ground above it)
          more = Math.floor(steep - 0.75 + 0.5 * h(11));
        if (e < 60 && (inStream(i, e) || taken(i, x, z, gap * 0.5))) continue;
        const kind = stand(i, e), lie = clamp(0.5 + 0.34 * spur(i, e) + 0.2 * rib(i, e)), shade = 0.78 + 0.3 * lie; // (darker down in the gullies)
        if (kind === 'wood') {
          const pink = h(5) < (noise('cherries', i + e * 0.3, 26) > 0.4 ? 0.13 : 0.012), r = gap * (0.5 + 0.36 * h(2) * h(2) + 0.06 * h(8));
          C.set(pink ? CHERRY[Math.floor(h(3) * 3)] : LEAF[Math.floor(h(3) * LEAF.length)]);
          const t = h(6);
          place((e < 56 ? shapes.round : shapes.far)[Math.floor(h(4) * (e < 56 ? 10 : 8))], x, y + r * out, z, r, r * (0.95 + 0.4 * h(7)), C, shade, pink ? -1 : t < 0.25 ? 0.2 : t < 0.7 ? 0.6 : 0.89);
          for (let q = 0; q < more; q++) {
            const g = (k) => hash(ch('crownMore'), key, row * 32 + q * 8 + k), p = at(i + (q & 1 ? 0.5 : -0.5) * step * (0.8 + 0.5 * g(0)), e + (g(1) - 0.5) * gap), w = gap * (0.5 + 0.22 * g(2));
            C.set(LEAF[Math.floor(g(3) * LEAF.length)]);
            place(shapes.far[Math.floor(g(4) * 8)], p[0], p[1] + w * (out + 0.25 * g(7)), p[2], w, w * (0.95 + 0.4 * g(5)), C, shade * 0.95, g(6) < 0.25 ? 0.2 : g(6) < 0.7 ? 0.6 : 0.89);
          }
        } else {
          const young = kind === 'young', r = gap * (young ? 0.3 : 0.46 + 0.1 * h(2)), tall = young ? r * 0.8 : Math.min(r * 1.25, 5.6) * (0.85 + 0.35 * h(7));
          for (let q = 0; q < (e < 300 ? 2 : 1) + more; q++) { // (planted close: two to a cell)
            const p = q === 1 ? at(i + step * 0.5, e + gap * 0.36) : q ? at(i + step * (q === 2 ? -0.3 : 0.25) , e + gap * (q === 2 ? 0.25 : -0.3)) : [x, y, z], v = q ? 0.82 + 0.3 * h(9) : 1;
            C.set((young ? YOUNG : CEDAR)[Math.floor(h(3 + q * 7) * (young ? 2 : 4))]);
            place((e < 56 ? shapes.cedar : shapes.spire)[Math.floor(h(4 + q * 7) * (e < 56 ? 6 : 5))], p[0], p[1] + (young ? 0 : 0.8), p[2], r * v, tall * v, C, shade, -1);
          }
        }
      }
      d += gap * 0.82;
    }
    return pos.length ? { pos, rgb } : null;
  }
  const marks = (i0, i1) => { const out = []; for (let k = Math.floor(i0 / 40); k * 40 < i1; k++) { const c = crag(k); if (c) out.push({ kind: 'crag', m: c.i * DS, d: Math.round(c.d) }); } for (let k = Math.floor(i0 / 170); k * 170 < i1; k++) { const s = slip(k); if (s) out.push({ kind: 'slip', m: s.i * DS, d: Math.round((s.d0 + s.d1) / 2) }); } return out; };
  return { on, at, build, marks, stand };
}
