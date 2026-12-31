import * as THREE from 'three';
import { slopeOn } from './slope.js';
import { Cache } from './memory.js';

// The concrete lattice that holds up a cut slope (norimen-waku; design/zones/lattice.md). One job
// of work holds one stretch: beams sprayed over the slope in a grid that follows its bumps, the bays
// between them sunk back, a border beam all round with its corners cut to the shape of the cut, and
// a low wall at the foot for it to stand on. Three kinds, one a job:
//
//   mortar   0.3 m beams, 2 m bays of sprayed mortar, a drain in some with its dark stain
//   green    the same beams gone grey, turf (or still bare soil) in the bays, grass over the beams
//   anchor   0.5 m beams, 3 m bays, a big capped ground anchor on every crossing
//
//   const lattice = createLattice({ … });
//   lattice.held(i, side)               does a lattice hold the cliff over samples i … i+1?
//   lattice.build(i0, i1, side, land)   the columns that start in the chunk
//   lattice.dress(i0, i1, side)       → [{ p: [x, y, z], r, h }]: scrub round its edge
//
// On the plain ground, which stays under it. u: metres along the road; s: metres up the slope from
// the wall's top; d: metres out of the ground. All from hash(): the same from either chunk.

const TOP = 9;         // the section point the slope is followed up to
const SITE = 85;       // samples: one place for a job every 170 m of each side
const BED = 0.2;       // how far the bays' floors stand out of the plain ground
const clamp = (x, a, b) => Math.min(b, Math.max(a, x));
const mix = (a, b, t) => a + (b - a) * t;
const KINDS = {
  mortar: { bay: 2, w: 0.3, h: 0.3, beam: 0xbdb8ac, floor: [0x857f73, 0x7c766b, 0x8d877a], wall: 0xaeaa9f },
  green: { bay: 2, w: 0.3, h: 0.28, beam: 0xaaa494, floor: [0x5f7f43, 0x587840, 0x68884a], wall: 0xa19b8c },
  anchor: { bay: 3, w: 0.56, h: 0.42, beam: 0xaba79d, floor: [0x7b766b, 0x736e64, 0x837e72], wall: 0xa5a196 },
};
const SOIL = [0x66543f, 0x5d4c39, 0x6e5b45], TURF = KINDS.green.floor, STAIN = 0x6b6457, STEEL = 0x565a5c;

export function createLattice({ S, DS, HALF, VAL, landPt, section, hash, ch, noise, can }) {
  // ---- where ----
  const sites = new Cache();
  function site(k, side) {
    const key = `${k}${side}`;
    if (sites.has(key)) return sites.get(key);
    const h = (q) => hash(ch(`waku${side}`), k, q);
    let out = null;
    if (h(0) < 0.72) {
      const mid = Math.round((k + 0.3 + 0.4 * h(1)) * SITE), half = 9 + Math.round(16 * h(2));
      if (can(mid, side)) {
        let a = mid, b = mid;
        while (a > mid - half && can(a - 1, side)) a--;
        while (b < mid + half && can(b, side)) b++;
        // (a job, not a scrap: what's left of it between a tunnel and a bend has to be worth building)
        if (b - a >= 9) { const q = h(3); out = { k, side, a, b, h, kind: q < 0.4 ? 'mortar' : q < 0.76 ? 'green' : 'anchor' }; }
      }
    }
    if (sites.size > 400) sites.clear();
    sites.set(key, out);
    return out;
  }
  const siteAt = (i, side) => { const q = site(Math.floor(i / SITE), side); return q && i >= q.a && i < q.b ? q : null; };
  const held = (i, side) => !!siteAt(i, side);

  // ---- its shape ----
  const plans = new Cache();
  function plan(q) {
    const key = `${q.k}${q.side}`;
    let p = plans.get(key);
    if (p) return p;
    const K = KINDS[q.kind], { side, h } = q, line = (i, f) => HALF + 1.12 + (side === VAL ? mix(S(i).lay, S(i + 1).lay, f) : 0);
    const cross = (u) => { const i = Math.floor(u / DS + 1e-6), f = clamp(u / DS - i, 0, 1), A = section(i, side), B = f > 1e-4 ? section(i + 1, side) : A; return { i, f, pts: A.slice(4, TOP + 1).map((v, n) => [mix(v[0], B[n + 4][0], f), mix(v[1], B[n + 4][1], f)]) }; };
    // The foot wall: as high as it takes for the slope to have gone back far enough behind the
    // barrier's line for the beams to stand out of it.
    let T = 1.7;
    for (let i = q.a; i <= q.b; i++) { const { pts } = cross(i * DS), need = line(i, 0) + BED + K.h + 0.16, n = pts.findIndex((v) => v[0] >= need); if (n > 0) { const [a, b] = [pts[n - 1], pts[n]]; T = Math.max(T, mix(a[1], b[1], (need - a[0]) / Math.max(0.01, b[0] - a[0]))); } }
    T = Math.min(3.4, T + (q.kind === 'green' ? 0.5 * h(4) : 0));
    const { P, col, place } = slopeOn({ S, DS, HALF, VAL, landPt, section }, side, T, { top: TOP });
    // The outline: low at both ends, up over a few columns to a top that bends once or twice.
    const u0 = q.a * DS + 0.8, u1 = q.b * DS - 0.8, N = Math.max(3, Math.round((u1 - u0) / K.bay)), D = K.bay, at = (n) => mix(u0, u1, n / N);
    let room = 99;
    for (let n = 0; n <= N; n++) room = Math.min(room, col(at(n)).len);
    const most = Math.min(room - 0.8, (q.kind === 'anchor' ? 12 + 7 * h(5) : 12 + 9 * h(5)));
    const e0 = 2 + 0.26 * N * h(6), e1 = 2 + 0.26 * N * h(7), b0 = D * (1 + Math.floor(2 * h(8))), b1 = D * (1 + Math.floor(2 * h(9))), knee = mix(e0, N - e1, 0.3 + 0.4 * h(10)), sag = h(11) < 0.7 ? 0.62 + 0.25 * h(12) : 1, first = h(13) < 0.5;
    const tops = [];
    for (let n = 0; n <= N; n++) {
      const flat = first === n < knee ? most * mix(sag, 1, clamp(1 - Math.abs(n - knee) / 3, 0, 1)) : most;
      let t = Math.min(flat, mix(b0, most, n / e0), mix(b1, most, (N - n) / e1)) / D;
      if (Math.abs(t - Math.round(t)) < 0.3) t = Math.round(t); // (no thin slivers of a bay under the border)
      tops.push(Math.max(1, t) * D);
    }
    // the closed ring of the outline, one point a column: along the foot, then back along the top
    const ring = [];
    for (let n = 0; n <= N; n++) ring.push([at(n), 0]);
    for (let n = N; n >= 0; n--) ring.push([at(n), tops[n]]);
    if (plans.size > 40) plans.clear();
    plans.set(key, p = { ...q, K, T, N, D, at, tops, ring, outer: inset(ring, -K.w / 2), P, col, place });
    return p;
  }

  // A polygon (counter-clockwise, [u, s]) with every side moved in by e (out, if negative).
  function inset(v, e) {
    const n = v.length, out = [];
    for (let q = 0; q < n; q++) {
      const a = v[(q + n - 1) % n], b = v[q], c = v[(q + 1) % n];
      const d1 = [b[0] - a[0], b[1] - a[1]], d2 = [c[0] - b[0], c[1] - b[1]], l1 = Math.hypot(...d1), l2 = Math.hypot(...d2);
      const n1 = [-d1[1] / l1, d1[0] / l1], n2 = [-d2[1] / l2, d2[0] / l2], k = 1 + n1[0] * n2[0] + n1[1] * n2[1];
      const m = e / Math.max(0.35, k);
      out.push([b[0] + (n1[0] + n2[0]) * m, b[1] + (n1[1] + n2[1]) * m]);
    }
    return out;
  }
  const area = (v) => { let a = 0; for (let q = 0; q < v.length; q++) { const [x, y] = v[q], [z, w] = v[(q + 1) % v.length]; a += x * w - z * y; } return a / 2; };
  // Is the inset one still the same shape, every side running the same way?
  const sound = (v, w) => area(w) > 0.14 && v.every((p, q) => { const n = (q + 1) % v.length; return (v[n][0] - p[0]) * (w[n][0] - w[q][0]) + (v[n][1] - p[1]) * (w[n][1] - w[q][1]) > 0; });

  const foot0 = (v) => Math.min(...v.map((p) => p[1]));

  const tint = new THREE.Color();
  const shade = (hex, h = 0.5, k = 0) => tint.clone().setHex(hex).multiplyScalar(1 + (h - 0.5) * k);

  // The jobs with something in samples i0 … i1.
  function* jobs(i0, i1, side) { for (let k = Math.floor(i0 / SITE); k <= Math.floor((i1 - 1) / SITE); k++) { const q = site(k, side); if (q && q.b > i0 && q.a < i1) yield plan(q); } }

  function build(i0, i1, side, land) {
    for (const j of jobs(i0, i1, side)) {
      const { K, N, D, P, at, tops, ring, outer, kind } = j, HI = BED + K.h, beam = shade(K.beam), edge = shade(K.beam, 0, 0.12);
      const r = (n, m, q) => hash(ch(`bay${side}${j.k}`), n * 64 + m, q), soil = kind === 'green' && j.h(20) < 0.35;
      const mine = (u) => { const i = Math.floor(u / DS); return i >= i0 && i < i1; };
      const quad = (a, b, c, d, color, ref) => land.quad(a, b, c, d, color, ref, 1);
      for (let n = 0; n < N; n++) {
        if (!mine(at(n))) continue;
        const a = at(n), b = at(n + 1), ha = tops[n], hb = tops[n + 1];
        for (let m = 0; m * D < Math.max(ha, hb) - 0.01; m++) {
          const lo = m * D, hi = lo + D, over = (u) => mix(ha, hb, (u - a) / (b - a)), cut = (s) => mix(a, b, (s - ha) / (hb - ha));
          // the bay's outline, cut off by the border
          const v = [];
          const box = [[a, lo], [b, lo], [b, hi], [a, hi]];
          for (let q = 0; q < 4; q++) {
            const p = box[q], z = box[(q + 1) % 4], ip = p[1] <= over(p[0]) + 1e-6, iz = z[1] <= over(z[0]) + 1e-6;
            if (ip) v.push(p);
            if (ip !== iz) v.push(p[0] === z[0] ? [p[0], over(p[0])] : [cut(p[1]), p[1]]);
          }
          const poly = v.filter((p, q) => { const z = v[(q + 1) % v.length]; return Math.hypot(p[0] - z[0], p[1] - z[1]) > 0.02; });
          if (poly.length < 3) continue;
          const cu = poly.reduce((t, p) => t + p[0], 0) / poly.length, cs = poly.reduce((t, p) => t + p[1], 0) / poly.length, ref = P(cu, cs, 8);
          const top = poly.map((p) => P(...p, HI)), open = inset(poly, K.w / 2), base = inset(poly, K.w / 2 + 0.07), L = poly.length;
          if (!sound(poly, base)) { // (a corner too small for a bay: filled in solid)
            for (let q = 1; q + 1 < L; q++) land.tri(top[0], top[q], top[q + 1], beam, ref, 1);
            continue;
          }
          const lip = open.map((p) => P(...p, HI)), foot = base.map((p) => P(...p, BED - 0.02));
          for (let q = 0; q < L; q++) { const z = (q + 1) % L; quad(top[q], top[z], lip[z], lip[q], beam, ref); quad(lip[q], lip[z], foot[z], foot[q], edge, P(cu, cs, BED + 0.05)); }
          // the floor: facets round one point, a little out of the plane
          const bulge = kind === 'green' ? 0.05 + 0.13 * r(n, m, 1) : 0.02 + 0.09 * r(n, m, 1), M = P(cu + (r(n, m, 2) - 0.5) * 0.5, cs + (r(n, m, 3) - 0.5) * 0.5, BED + bulge);
          const grown = kind === 'green' && (!soil || r(n, m, 4) < 0.22), drain = kind !== 'green' && L === 4 && area(poly) > D * D * 0.9 && r(n, m, 4) < 0.3;
          const hue = kind === 'green' ? (grown ? TURF : SOIL)[Math.floor(r(n, m, 5) * 3)] : K.floor[Math.floor(r(n, m, 5) * 3)];
          for (let q = 0; q < L; q++) land.tri(foot[q], foot[(q + 1) % L], M, shade(hue, (r(n, m, 6) + q * 0.37) % 1, 0.1), ref, 1);
          if (drain) { // a drain pipe, and the streak it has left down to the beam below
            const u = cu + (r(n, m, 7) - 0.5) * 0.5 * D, s = mix(cs, foot0(base), 0.3), e = BED + bulge + 0.02, w = 0.07 + 0.09 * r(n, m, 8), low = foot0(base);
            stub(P, u, s, e - 0.04, 0.055, 0.13, shade(STEEL), ref);
            quad(P(u - 0.05, s, e), P(u + 0.05, s, e), P(u + w * 1.3, low, e), P(u - w, low, e), shade(STAIN, r(n, m, 6), 0.14), ref);
          }
          if (grown) tufts(j, land, n, m, open, HI, r);
        }
        // what stands on the crossings
        for (let m = 1; m * D < tops[n] - 0.4; m++) {
          if (n === 0) continue;
          if (kind === 'anchor') cap(P, at(n), m * D, HI, 0.42, 0.17);
          else if (kind === 'mortar' && m % 2 === 1 && n % 2 === 0) stub(P, at(n), m * D, HI, 0.075, 0.05, shade(0x77787a), P(at(n), m * D, 8));
        }
      }
      // the border's outer half, and its side going down into the slope
      for (let q = 0; q < ring.length; q++) {
        const z = (q + 1) % ring.length, a = ring[q], b = ring[z];
        if (!mine(a[0] === b[0] ? (a[0] === at(0) ? at(0) : at(N - 1)) : Math.min(a[0], b[0]))) continue;
        const c = outer[q], d = outer[z], mu = (a[0] + b[0]) / 2, ms = (a[1] + b[1]) / 2, away = [mu + (c[0] + d[0] - a[0] - b[0]) * 8, ms + (c[1] + d[1] - a[1] - b[1]) * 8];
        quad(P(...a, HI), P(...b, HI), P(...d, HI), P(...c, HI), beam, P(mu, ms, 8));
        quad(P(...c, HI), P(...d, HI), P(...d, -0.7), P(...c, -0.7), edge, P(clamp(away[0], at(0) - 3, at(N) + 3), away[1], HI));
      }
      wall(j, i0, i1, land);

      function stub(Q, u, s, d, w, len, color, ref) { // a short square end standing out: a drain pipe, a bolt
        const c = [[-w, -w], [w, -w], [w, w], [-w, w]], A = c.map(([x, y]) => Q(u + x, s + y, d - 0.03)), B = c.map(([x, y]) => Q(u + x * 0.85, s + y * 0.85, d + len));
        for (let q = 0; q < 4; q++) { const z = (q + 1) % 4; quad(A[q], A[z], B[z], B[q], color, Q(u + (c[q][0] + c[z][0]) * 6, s + (c[q][1] + c[z][1]) * 6, d + len / 2)); }
        quad(...B, color, ref);
      }
      function cap(Q, u, s, d, w, len) { // a ground anchor: a sloped block, and its steel cap
        const c = [[-w, -w], [w, -w], [w, w], [-w, w]], A = c.map(([x, y]) => Q(u + x, s + y, d - 0.03)), B = c.map(([x, y]) => Q(u + x * 0.62, s + y * 0.62, d + len)), tone = shade(K.beam, 1, 0.14);
        for (let q = 0; q < 4; q++) { const z = (q + 1) % 4; quad(A[q], A[z], B[z], B[q], tone, Q(u + (c[q][0] + c[z][0]) * 4, s + (c[q][1] + c[z][1]) * 4, d + len / 2)); }
        const ref = Q(u, s, 8);
        quad(...B, tone, ref);
        stub(Q, u, s, d + len, 0.13, 0.17, shade(STEEL), ref);
      }
    }
  }

  // Grass standing in a bay, some of it leaning out over the beam below.
  function tufts(j, land, n, m, open, HI, r) {
    const c = 1 + Math.floor(r(n, m, 10) * 3), [lo, hi] = [Math.min(...open.map((p) => p[0])), Math.max(...open.map((p) => p[0]))], s0 = Math.min(...open.map((p) => p[1]));
    for (let q = 0; q < c; q++) {
      const u = mix(lo + 0.25, hi - 0.25, r(n, m, 11 + q)), len = 0.45 + 0.6 * r(n, m, 15 + q), color = shade(TURF[q % 3], r(n, m, 19 + q), 0.22), ref = j.P(u, s0, 8);
      for (let b = -1; b <= 1; b++) {
        const x = u + b * 0.16, over = b === 0 ? 0.1 : 0.28; // (up, and out to either side)
        land.tri(j.P(x - 0.13, s0 + 0.02, HI - 0.12), j.P(x + 0.13, s0 + 0.02, HI - 0.12), j.P(x + b * 0.3, s0 + len * (b === 0 ? 1 : 0.7), HI + over), color, ref, 1);
      }
    }
  }

  // The wall at the foot: panels, a coping, weep holes and what has run out of them.
  function wall(j, i0, i1, land) {
    const { K, T, a, b, side, col, place } = j, body = K.wall;
    for (let i = Math.max(a, i0); i < Math.min(b, i1); i++) {
      const A = col(i * DS), B = col((i + 1) * DS), W = (c, back, y) => place(c, c.line + back, y), r = (q) => hash(ch(`foot${side}${j.k}`), i, q);
      const mid = (back, y) => { const p = W(A, back, y), q = W(B, back, y); return [(p[0] + q[0]) / 2, y, (p[2] + q[2]) / 2]; }, out = (y) => mid(-6, y);
      const tone = shade(body, hash(ch('panel'), i >> 1), 0.1), low = shade(body, 0, 0.3), y1 = 0.35 + 0.35 * noise('splash', i, 5), y2 = 0.35 + 0.35 * noise('splash', i + 1, 5), yc = T - 0.26;
      const face = (p, q, s, t, color, ref) => land.quad(p, q, s, t, color, ref, 1), lean = (y) => (0.2 * y) / T;
      face(W(A, 0, -0.06), W(B, 0, -0.06), W(B, lean(y2), y2), W(A, lean(y1), y1), low, out(0.3)); // (what the wheels throw up)
      face(W(A, lean(y1), y1), W(B, lean(y2), y2), W(B, lean(yc), yc), W(A, lean(yc), yc), tone, out(1));
      if (i > a && (i - a) % 4 === 0) { const g = (dy, du) => { const c = du < 0 ? col(i * DS - 0.05) : col(i * DS + 0.05), y = dy ? yc : 0; return W(c, lean(y) - 0.02, y); }; face(g(0, -1), g(0, 1), g(1, 1), g(1, -1), shade(body, 0, 0.7), out(1)); } // (the joint between two pours)
      const cope = shade(K.beam);
      face(W(A, 0.04, yc), W(B, 0.04, yc), W(B, 0.04, T), W(A, 0.04, T), cope, out(T));
      face(W(A, 0.04, yc), W(B, 0.04, yc), W(B, 0.4, yc), W(A, 0.4, yc), shade(body, 0, 0.5), mid(0.2, -9));
      face(W(A, 0.04, T), W(B, 0.04, T), W(B, 1.6, T), W(A, 1.6, T), cope, mid(0.2, 90));
      for (const [c, end, d] of [[A, i === a, -1], [B, i === b - 1, 1]]) if (end) { const o = col((d < 0 ? a - 1 : b + 1) * DS), ref = place(o, o.line, 1); face(W(c, 0, -0.06), W(c, 0.04, T), W(c, 1.6, T), W(c, 1.6, -0.06), shade(body, 0, 0.1), ref); }
      if ((i - a) % 2 === 1) for (const y of T > 2.3 ? [0.75, 1.65] : [0.85]) { // a weep hole
        const o = lean(y) - 0.02, at = (du, yy, bk) => { const c = du < 0 ? col(i * DS - 0.12) : du > 0 ? col(i * DS + 0.12) : A, f = Math.abs(du) / 0.12, p = W(A, bk, yy), q = W(c, bk, yy); return [mix(p[0], q[0], f), yy, mix(p[2], q[2], f)]; };
        face(at(-0.06, y - 0.06, o), at(0.06, y - 0.06, o), at(0.06, y + 0.06, o), at(-0.06, y + 0.06, o), shade(0x2e2c29), W(A, -6, y));
        if (r(2) < 0.6) { const l = 0.3 + 0.4 * r(3); land.tri(at(-0.05, y - 0.07, o), at(0.05, y - 0.07, o), at(0.03, y - 0.07 - l, lean(y - 0.07 - l) - 0.02), shade(STAIN, r(4), 0.2), W(A, -6, y), 1); }
      }
    }
  }

  // Scrub closing in round the edge of the work, in clumps with gaps; thicker on an old green one.
  function dress(i0, i1, side) {
    const list = [];
    for (const j of jobs(i0, i1, side)) {
      const R = (n, q) => hash(ch(`scrub${side}${j.k}`), n, q);
      // over the rest of the cut, above the work and at its two ends: bushes in drifts
      for (let i = Math.max(i0, j.a); i < Math.min(i1, j.b); i++) {
        const u = i * DS + 1, c = j.col(u), n = clamp(((u - j.at(0)) / (j.at(j.N) - j.at(0))) * j.N, 0, j.N - 0.001), t = Math.floor(n), top = u < j.at(0) || u > j.at(j.N) ? 0 : mix(j.tops[t], j.tops[t + 1], n - t);
        for (let s = top + 2.6, q = 0; s < c.len - 0.5; s += 2.3, q++) {
          const w = noise(`drift${side}${j.k}`, i * 1.1 + q * 7.3, 4.5) + 0.5 * R(i, 200 + q) - 0.25;
          if (w > 0.12) list.push({ p: j.P(u + (R(i, 230 + q) - 0.5) * 1.6, s + (R(i, 260 + q) - 0.5) * 1.6, 0.1), r: 0.45 + 0.75 * clamp(w, 0, 1), h: R(i, 290 + q) });
        }
      }
      for (let n = 0; n <= j.N; n++) {
        const u = j.at(n), i = Math.floor(u / DS);
        if (i < i0 || i >= i1 || noise(`scrub${side}`, n, 3) < (j.kind === 'green' ? -0.35 : 0.05)) continue;
        const c = 1 + Math.floor(R(n, 0) * 3);
        for (let q = 0; q < c; q++) { const big = 0.45 + 0.65 * R(n, 2 + q); list.push({ p: j.P(clamp(u + (R(n, 6 + q) - 0.5) * 2, j.at(0), j.at(j.N)), j.tops[n] + 0.5 + q * 0.7 + big * 0.4, 0.15), r: big, h: R(n, 10 + q) }); }
      }
    }
    return list;
  }

  return { held, siteAt, build, dress };
}
