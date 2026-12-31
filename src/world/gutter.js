import * as THREE from 'three';
import { Cache } from './memory.js';

// The open concrete gutter at the foot of a cliff or a wooded bank (側溝, mizo; upgrade item 21, design/zones/gutter.md).
// verge.js decides where there is one and calls this for its cells.
//
//   const gutter = createGutter({ … });
//   gutter.kind(i, side)              'open' a deep U, 'apron' a shallow L with a kerb, 'lids' a U with its lids on
//   gutter.basin(i, side)             a catch basin at the start of this cell?
//   gutter.build(i, side, land)       the ground from the asphalt's edge to o 1.15
//   gutter.detail(i, side, tris)      close to: joints, hand slots, grating bars
//   gutter.soil(s, side, o)           the height of the strip behind it, o 0.85 … 1.15
//   gutter.marks(i0, i1, side)        what is where
//   gutter.profile(s, side, P)        what a wheel feels across it at s (edge.js)
//
// o: m out from the road's edge. The far lip stands higher than the near one: from the driver's seat it IS the gutter.
// Kinds change only at a basin. A cell's outer edge at 1.15 is never moved: the cliff's foot starts there. All from hash().

const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x)), mix = (a, b, t) => a + (b - a) * t, smooth = (t) => { t = clamp(t); return t * t * (3 - 2 * t); };
const CONC = [0xaaa699, 0xb4b0a4, 0x9f9b8e, 0xa5a092], OLD = [0x8a8779, 0x7d7a6c, 0x918d80], MOSS = [0x7d8446, 0x6b7440, 0x8a8f52], LEAF = [0x7a5c3a, 0x8f6c40, 0x67502f, 0x6d4f2e];
const EARTH = [0x6a5b45, 0x5c4f3c, 0x75664e], DAMP = 0x3d3e3d, WALL = 0x716d60, FOOT = 0x35342e, BED = [0x37362f, 0x3e3c34, 0x31302b], WATER = 0x59676c, STEEL = 0x858b8e, PIT = 0x1f201f;
const DEEP = -0.3, LIPS = 0.07, IN = 0.17, OUT = 0.73, BACK = 0.85, END = 1.15, BASIN = 0.35, BLOCK = 10; // (BASIN: of a cell, 0.7 m; BLOCK: samples)

export function createGutter({ at, eye, isCliff, on, last, lidded, plot, drain, tunnel, tint, noise, hash, ch }) {
  const cK = ch('gutterKind'), cT = ch('gutterTone'), cB = ch('gutterBasin'), cL = ch('gutterLid');
  const C = (hex, k = 1) => new THREE.Color(hex).multiplyScalar(k), pick = (L, r) => L[Math.floor(r * 0.999 * L.length)];
  const sd = (side) => (side > 0 ? 1 : 0), key = (i, side) => i * 2 + sd(side);

  // ---- what kind, in runs of whole blocks; lids for a reason first ----
  const why = (i, side) => lidded(i, side) || plot(i, side) || tunnel(i);
  const kinds = new Cache();
  function kind(i, side) {
    const b = Math.floor((i + 3 * sd(side)) / BLOCK), k = b * 2 + sd(side); let v = kinds.get(k);
    if (v === undefined) {
      const m = b * BLOCK - 3 * sd(side); let lid = false; for (let q = 0; q < BLOCK && !lid; q += 3) lid = why(m + q, side);
      const wet = noise(`gutterWet${side}`, b, 3.2), r = noise(`gutterLids${side}`, b, 2.3);
      v = lid || r > 0.5 ? 'lids' : wet > (isCliff(m + 5, side) ? 0.12 : -0.35) ? 'open' : 'apron';
      if (kinds.size > 9000) kinds.clear(); kinds.set(k, v);
    }
    return v;
  }
  const grid = (i, side) => { const k = Math.floor(i / 26); return i === k * 26 + Math.floor(hash(cB, k, side) * 12); };
  const basin = (i, side) => on(i, side) && (!on(i - 1, side) || kind(i - 1, side) !== kind(i, side) || drain(i) || (grid(i, side) && on(i - 2, side)));
  const ends = (i, side) => on(i, side) && !on(i + 1, side); // (a run's last cell: a basin closes it)

  // ---- long stretches of wear, by sample ----
  const damp = (s, side) => noise(`damp${side}`, s, 17) + 0.35 * noise(`dampB${side}`, s, 5);
  const fill = (i, side) => smooth((noise(`gutterFill${side}`, i, 13) + 0.3 * noise(`gutterFillB${side}`, i, 3) - 0.22) / 0.5); // 0 clear … 1 leaves to the brim
  const J = (i, side, n) => hash(cT, key(i, side), n) - 0.5;
  const along = (f) => (s, side) => { const i = Math.floor(s + 1e-7), t = s - i, a = f(i, side); return t < 1e-6 ? a : mix(a, f(i + 1, side), t); };
  const bend = along((i, side) => 0.03 * J(i, side, 1)), rise = along((i, side) => 0.022 * J(i, side, 2)), bedY = along((i, side) => mix(DEEP, -0.045, clamp(fill(i, side) * (0.8 + 0.4 * hash(cT, key(i, side), 3)))));
  const TOP = { open: 0.135, apron: 0.115, lids: 0.06 };
  const crown = along((i, side) => (last(i, side) ? 0.05 : 0.1 + 0.05 * noise(`gutterSoil${side}`, i, 4) + 0.05 * J(i, side, 4)));
  const soil = (s, side, o) => { const c = crown(s, side); return o < 1 ? mix(0.05, c, clamp((o - 0.85) / 0.15)) : mix(c, 0.05, clamp((o - 1) / 0.15)); };

  function build(i, side, land) {
    const k = kind(i, side), h = (n) => hash(cT, key(i, side), 10 + n), road = at(i + 0.5, side, -3, 2.4), wet = damp(i, side), full = fill(i, side);
    const old = noise(`gutterAge${side}`, i, 30), mossy = clamp((wet - 0.05) * 1.8) * clamp(0.55 + 0.6 * noise(`gutterMoss${side}`, i, 2.5));
    // a face between two lines along the cell, from u0 to u1
    const face = (u0, u1, a, b, c, ref) => { const p = (u, f) => { const [o, y] = typeof f === 'function' ? f(i + u) : f; return at(i + u, side, o, y); }; land.quad(p(u0, a), p(u0, b), p(u1, b), p(u1, a), c, ref); };
    // an upright face right across, at u, from o0 to o1
    const plate = (u, o0, o1, y0, y1, c, to) => land.quad(at(i + u, side, o0, y0), at(i + u, side, o0, y1), at(i + u, side, o1, y1), at(i + u, side, o1, y0), c, at(i + u + to * 0.7, side, (o0 + o1) / 2, 0.3));
    const conc = (n) => { const u = Math.floor(i / 3), q = C(pick(old > 0.15 ? OLD : CONC, hash(cT, u, n + 40 + sd(side)))); return q.multiplyScalar(0.965 + 0.07 * h(n)); };
    const green = (q, t) => q.lerp(C(pick(MOSS, hash(cT, i >> 1, 70 + sd(side)))), clamp(t));
    const inn = at(i + 0.5, side, 0.45, 0.5);

    // the damp joint at the asphalt's edge, and the strip of soil behind: whole cells, their inner edges under the concrete
    face(0, 1, [0, 0.015], [0.1, 0.021], C(DAMP, 0.95 + 0.2 * h(1)));
    const lit = noise(`gutterLitter${side}`, i, 6) + 0.5 * (h(9) - 0.5), sc = (n) => { const q = lit > 0.22 ? C(pick(LEAF, h(n))) : lit < -0.12 || wet > 0.25 ? tint(i, side, n) : C(pick(EARTH, h(n))); return q.multiplyScalar(n === 3 ? 1 : 0.86); };
    face(0, 1, [0.78, 0.03], (s) => [1, crown(s, side)], sc(3), road);
    face(0, 1, (s) => [1, crown(s, side)], [END, 0.05], sc(4));

    const back = (s) => BACK + bend(s, side), H = (s) => TOP[k] + rise(s, side);
    const lip = (u0, u1) => { // the far lip: top, and its back down into the soil
      face(u0, u1, (s) => [OUT + bend(s, side), H(s)], (s) => [back(s), H(s)], green(conc(1), k === 'lids' ? mossy * 0.3 : mossy * 0.6));
      face(u0, u1, (s) => [back(s), H(s)], (s) => [back(s) + 0.02, 0.02], conc(1).multiplyScalar(0.8), at(i + 0.5, side, 2, 0.6));
    };
    const near = (u0, u1) => face(u0, u1, [LIPS - 0.01, 0.016], [LIPS, 0.034], conc(0).multiplyScalar(0.9), road), nearTop = (u0, u1, o1) => face(u0, u1, [LIPS, 0.034], [o1, 0.034], conc(0));
    // an open length: two walls and a bed
    const trench = (u0, u1, o0, o1, y0, y1) => {
      const b = (s) => bedY(s, side), m0 = o0 + 0.03, m1 = o1 - 0.05;
      face(u0, u1, [o0, y0], (s) => [m0, b(s)], C(WALL, 0.72), inn);
      const leafy = full > 0.3, bedC = (n) => ( wet > 0.4 ? C(0x424a34) : C(pick(BED, h(n)), 0.95));
      if (leafy) { // drifted: a ragged ridge, in patches of old and new leaves with the wet dark between
        const N = 4, R = (n, q) => hash(cT, key(i, side) * 5 + n, q + 30), ridge = (n) => { const u = mix(u0, u1, n / N), e = n === 0 || n === N; return { u, o: 0.45 + (e ? 0 : 0.2 * (R(n, 1) - 0.5)), y: b(i + u) + (e ? 0.012 : 0.05 * R(n, 2) * full) }; };
        for (let n = 0; n < N; n++) {
          const p = ridge(n), q = ridge(n + 1), A = [at(i + p.u, side, m0, b(i + p.u)), at(i + q.u, side, m0, b(i + q.u))], M = [at(i + p.u, side, p.o, p.y), at(i + q.u, side, q.o, q.y)], Z = [at(i + p.u, side, m1, b(i + p.u)), at(i + q.u, side, m1, b(i + q.u))];
          const c = (r) => (R(n, r) < 0.24 ? C(0x3d3222) : C(pick(LEAF, R(n, r + 5)), 0.6 + 0.3 * R(n, r + 10)));
          land.tri(A[0], M[0], M[1], c(4)); land.tri(A[0], M[1], A[1], c(5)); land.tri(M[0], Z[0], Z[1], c(6)); land.tri(M[0], Z[1], M[1], c(7));
        }
      } else {
      face(u0, u1, (s) => [m0, b(s)], (s) => [0.4, b(s)], bedC(5));
      if (wet > 0.12) { face(u0, u1, (s) => [0.4, b(s)], (s) => [0.52, b(s)], C(WATER)); face(u0, u1, (s) => [0.52, b(s)], (s) => [m1, b(s)], bedC(6)); }
      else face(u0, u1, (s) => [0.4, b(s)], (s) => [m1, b(s)], bedC(6));
      }
      const mid = (s) => [mix(m1, o1, 0.55), mix(b(s), y1(s), 0.42)], hi = (s) => [mix(m1, o1, 0.85) + bend(s, side) * 0.8, mix(b(s), y1(s), 0.76)], top = (s) => [o1 + bend(s, side), y1(s)];
      face(u0, u1, (s) => [m1, b(s)], mid, C(FOOT, 1 + 0.2 * h(7)), inn);
      face(u0, u1, mid, hi, green(C(WALL, 0.95 + 0.1 * h(8)), mossy * 0.55), inn);
      face(u0, u1, hi, top, green(conc(1).multiplyScalar(0.9), mossy * 0.9), inn);
    };
    // a dark recess in a flush surface: a grating's pit, or where a lid is gone
    const pit = (u0, u1, o0, o1, y, d, c) => {
      face(u0, u1, [o0, y - d], [o1, y - d], C(c)); face(u0, u1, [o0, y], [o0, y - d], C(WALL, 0.5), inn); face(u0, u1, [o1, y - d], [o1, y], C(WALL, 0.7), inn);
      plate(u0, o0, o1, y - d, y, C(WALL, 0.55), 1); plate(u1, o0, o1, y - d, y, C(WALL, 0.55), -1);
    };

    const a = basin(i, side) ? BASIN : 0, z = ends(i, side) ? 1 - BASIN : 1;
    near(a, z);
    if (k === 'open') { nearTop(a, z, IN); trench(a, z, IN, OUT, 0.034, H); lip(a, z); }
    else if (k === 'apron') {
      const wetC = C(DAMP, 1.15).lerp(C(OLD[1]), clamp(0.35 - wet * 0.5));
      nearTop(a, z, 0.2); face(a, z, [0.2, 0.034], [0.48, 0.012], conc(2).multiplyScalar(0.95)); face(a, z, [0.48, 0.012], [0.63, -0.004], wetC);
      face(a, z, [0.63, -0.004], (s) => [0.665 + bend(s, side), H(s)], green(conc(1).multiplyScalar(0.84), mossy * 0.7), road);
      face(a, z, (s) => [0.665 + bend(s, side), H(s)], (s) => [OUT + bend(s, side), H(s)], green(conc(1), mossy * 0.4)); lip(a, z);
    } else {
      nearTop(a, z, IN); lip(a, z);
      face(a, z, [OUT - 0.005, 0.03], (s) => [OUT + bend(s, side), H(s)], conc(1).multiplyScalar(0.85), road);
      const run = Math.floor((i * 4 + 3 * hash(cL, i >> 2, side)) / 7), g = grate(i, side);
      for (let n = 0; n < 4; n++) {
        const u0 = Math.max(a, n / 4), u1 = Math.min(z, (n + 1) / 4); if (u1 - u0 < 0.02) continue;
        if (g && n > 1) { if (n === 2) pit(0.5, 1, IN, OUT, 0.028, 0.11, PIT); continue; }
        if (gone(i, n, side)) { pit(u0, u1, IN, OUT, 0.028, 0.3, FOOT); face(u0 + 0.03, u1 - 0.02, [IN + 0.02, -0.03], [OUT - 0.09, -0.24], C(OLD[0], 0.8)); continue; }
        face(u0, u1, [IN, 0.028], [OUT, 0.028], green(C(pick(old > 0.15 ? OLD : CONC, hash(cL, run, 5)), 0.86 + 0.07 * hash(cL, i * 4 + n, side + 3)), mossy * 0.35));
      }
    }
    for (const [u0, u1, yes] of [[0, BASIN, a > 0], [1 - BASIN, 1, z < 1]]) {
      if (!yes) continue;
      const Y = 0.062, W = 0.09, up = Math.max(TOP[k], u0 === 0 && on(i - 1, side) ? TOP[kind(i - 1, side)] : 0) + 0.03, c = (q) => C(CONC[1], (0.94 + 0.06 * hash(cB, i, q)) * (old > 0.15 ? 0.88 : 1)), du = W / 2;
      const o0 = LIPS - 0.015, o1 = 0.76, o2 = 0.89;
      face(u0, u1, [o0, 0.01], [o0 + 0.01, Y], c(1).multiplyScalar(0.86), road);
      face(u0, u1, [o0 + 0.01, Y], [o0 + W, Y], c(2)); face(u0, u1, [o1 - W, Y], [o1, Y], c(3));
      face(u0, u0 + du, [o0 + W, Y], [o1 - W, Y], c(4)); face(u1 - du, u1, [o0 + W, Y], [o1 - W, Y], c(5));
      pit(u0 + du, u1 - du, o0 + W, o1 - W, Y, 0.16, PIT);
      face(u0, u1, [o1, Y], [o1 + 0.01, up], green(c(6).multiplyScalar(0.9), mossy * 0.6), road); face(u0, u1, [o1 + 0.01, up], [o2, up], green(c(7), mossy * 0.5)); face(u0, u1, [o2, up], [o2 + 0.01, 0.02], c(6).multiplyScalar(0.8), at(i + 0.5, side, 2, 0.6));
      for (const [u, to] of [[u0, -1], [u1, 1]]) { plate(u, o0, o1, -0.33, Y, c(8).multiplyScalar(0.8), to); plate(u, o1, o2, -0.1, up, c(8).multiplyScalar(0.84), to); }
    }
  }
  const grate = (i, side) => kind(i, side) === 'lids' && ((i + 2 * sd(side)) % 5 + 5) % 5 === 3 && !ends(i, side); // (1 m in 10)
  const gone = (i, n, side) => hash(cL, i * 4 + n, 20 + sd(side)) < 0.012 && !grate(i, side);

  function detail(i, side, tris) {
    const k = kind(i, side), a = basin(i, side) ? BASIN : 0, z = ends(i, side) ? 1 - BASIN : 1;
    const flat = (u0, u1, o0, o1, y, c) => tris.quad(at(i + u0, side, o0, y), at(i + u0, side, o1, y), at(i + u1, side, o1, y), at(i + u1, side, o0, y), c);
    const bars = (u0, u1, o0, o1, y) => { // across the gutter, in a frame
      const c = C(STEEL), d = C(STEEL, 0.8), n = Math.round((u1 - u0) * 2 / 0.1); flat(u0, u1, o0, o0 + 0.03, y, d); flat(u0, u1, o1 - 0.03, o1, y, d);
      for (let q = 0; q <= n; q++) { const u = mix(u0, u1 - 0.02, q / n); flat(u, u + 0.02, o0 + 0.03, o1 - 0.03, y, q % 5 ? c : d); }
    };
    if (a) bars(0.045, BASIN - 0.045, LIPS + 0.075, 0.67, 0.05);
    if (z < 1) bars(z + 0.045, 0.955, LIPS + 0.075, 0.67, 0.05);
    const J1 = C(0x4b4a43);
    if (k === 'lids') {
      const g = grate(i, side); if (g) bars(0.5, 1, IN, OUT, 0.026);
      for (let n = 0; n < 4; n++) {
        const u = n / 4; if (u < a + 0.02 || u > z - 0.02 || (g && n > 1) || gone(i, n, side) || (n && gone(i, n - 1, side))) continue;
        flat(u - 0.006, u + 0.006, IN, OUT, 0.031, C(0x6a675c)); flat(u - 0.011, u + 0.011, 0.39, 0.51, 0.033, C(0x2b2a27)); // (a joint and its hand slot)
      }
    } else for (const u of [0.02, 0.52]) if (u > a && u < z) { // (the units' joints)
      const y = TOP[k] + rise(i + u, side) + 0.004, b = bend(i + u, side); flat(u, u + 0.014, OUT + b, BACK + b, y, J1); flat(u, u + 0.014, LIPS, k === 'open' ? IN : 0.2, 0.038, J1);
    }
  }
  function marks(i0, i1, side) {
    const out = []; let was = '';
    for (let i = i0; i < i1; i++) { const k = on(i, side) ? kind(i, side) + (fill(i, side) > 0.6 && kind(i, side) === 'open' ? ' full' : '') : ''; if (k !== was) { if (k) out.push({ kind: k, i, side }); was = k; } if (basin(i, side)) out.push({ kind: 'basin', i, side }); }
    return out;
  }
  // What a wheel feels across it. The open slot runs on through basins and drains (or a run in it would end at each), its
  // floor no deeper than FLOOR (a wheel deeper than that would rest the car on its sill), and rises out over a cell where it ends.
  const FLOOR = -0.12, open = (i, side) => on(i, side) && kind(i, side) === 'open';
  function profile(s, side, P) {
    const i = Math.floor(s + 1e-7), t = clamp(s - i); if (!on(i, side)) return false;
    const k = kind(i, side), b = bend(s, side), e = (on(i - 1, side) ? 1 : smooth(t)) * (on(i + 1, side) ? 1 : smooth(1 - t)), H = (TOP[k] + rise(s, side)) * e, y = 0.034 * e;
    P.put(LIPS, y);
    if (k === 'open') {
      const f = mix(0.028, Math.max(FLOOR, bedY(s, side)), (open(i - 1, side) ? 1 : smooth(t)) * (open(i + 1, side) ? 1 : smooth(1 - t))) * e;
      P.put(IN, y); P.slot = true; P.put(IN + 0.03, f); P.put(OUT - 0.05, f); P.put(OUT + b, H);
      P.zone(IN, 'kerb'); P.zone(OUT - 0.02, f > -0.03 ? 'kerb' : fill(i, side) > 0.3 ? 'leaves' : 'bed');
    } else if (k === 'apron') { P.put(0.2, y); P.put(0.48, 0.012 * e); P.put(0.63, 0); P.put(0.665 + b, H); }
    else { P.put(IN, y); P.put(IN + 0.005, 0.028 * e); P.put(OUT - 0.005, 0.03 * e); P.put(OUT + b, H); }
    P.put(BACK + b, H); P.zone(BACK + 0.02, 'kerb'); P.put(BACK + b + 0.02, soil(s, side, BACK) * e); P.put(1, soil(s, side, 1) * e); P.zone(9, 'soil');
    return true;
  }
  return { kind, basin, build, detail, soil, fill, bedY, marks, profile };
}
