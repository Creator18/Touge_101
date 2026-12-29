import { Tris } from './track.js';
import * as THREE from 'three';

// A causeway's sides (design/zones/causeway.md): the rock armour that keeps the sea off the road's bank. Three sorts,
// in lengths of about 100 m, each side its own; where one length ends, a concrete rib or a flight of steps to the water:
//
//   blocks    quarried stone tipped and packed: long flat-faced blocks in rough courses, no two alike, big ones thrown
//             on top, and along the crest a ragged line of them standing behind the rail
//   set       smaller stones laid close by hand under a concrete coping, shrubs rooted in the joints
//   tetra     a low concrete parapet, a smooth apron, tetrapods heaped at the waterline
//
//   const armour = createArmour({ … });
//   armour.dress(i0, i1)          (generator) { stone, green } (Tris, or null), built where they stand: not to be lifted
//   armour.kindAt(i, side)        the sort there, or '' where the bank is not a causeway's
//   armour.marks(a, b, side)      the lengths from sample a to b
//
// X: samples along the road, fractions too; o: m out from the road's edge. The land's own section (CAUSE in world.js) is
// the bank; every stone is packed onto it: neighbours share their corners, so nothing shows between them but the joint.

const mix = (a, b, t) => a + (b - a) * t, clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
const LENGTH = 48, CREST = 2.4, TOE = 7.9; // samples; m out
const DRY = [0xb9b1a3, 0xa79f92, 0xc3bbaf, 0x989186, 0xb3a48f, 0xb9a188], SET = [0xa49c8e, 0x968e81, 0xb0a799, 0x9c8f7e], WET = [0x655f53, 0x595448, 0x6e6759], WEED = [0x4b4f33, 0x434a32, 0x565a38];
const CAST = [0xb4b1a8, 0xaaa79e, 0xbebbb1], SHRUB = [0x4a7539, 0x3f6b35, 0x5a8540, 0x6b8f45];

export function createArmour({ S, DS, HALF, MTN, VAL, SEA, landPt, section, liftY, on, near = () => false, noise, hash, ch }) {
  const jointAt = (k, side) => k * LENGTH + Math.round(26 * (hash(ch('armJoint'), k, side) - 0.5));
  const sortOf = (k, side) => { const h = hash(ch('armSort'), k, side); return h < 0.52 ? 'blocks' : h < 0.78 ? 'set' : 'tetra'; };
  const stepsAt = (k, side) => hash(ch('armSteps'), k, side) < 0.34;
  const lengthOf = (i, side) => { let k = Math.floor(i / LENGTH); if (i < jointAt(k, side)) k--; else if (i >= jointAt(k + 1, side)) k++; return k; };
  const good = (i, side) => on(i, side);
  const kindAt = (i, side) => (good(i, side) ? sortOf(lengthOf(i, side), side) : '');
  // The land's height as it stands (after lift), at X, o.
  const secY = (i, side, o) => { const sec = section(i, side), e = HALF + (side === VAL ? S(i).lay : 0); for (let k = 1; k < sec.length; k++) if (o + e <= sec[k][0]) { const a = sec[k - 1], b = sec[k], t = clamp((o + e - a[0]) / (b[0] - a[0])); return a[1] + (b[1] - a[1]) * t; } return sec.at(-1)[1]; };
  const flat = (X, side, o) => { const i = Math.floor(X), t = X - i, off = (q) => HALF + (side === VAL ? S(q).lay : 0) + o, a = landPt(i, side, off(i), 0); if (t < 1e-6) return [a[0], a[2]]; const b = landPt(i + 1, side, off(i + 1), 0); return [mix(a[0], b[0], t), mix(a[2], b[2], t)]; };
  const at = (X, side, o, up = 0) => { const i = Math.floor(X), t = X - i, [x, z] = flat(X, side, o), y = liftY(mix(secY(i, side, o), t < 1e-6 ? 0 : secY(i + 1, side, o), t < 1e-6 ? 0 : t), z); return [x, y + up, z]; };

  function* dress(i0, i1) {
    const T = new Tris(), G = new Tris();
    const tint = (list, key, n = 0, amt = 0.1) => new THREE.Color(list[Math.floor(hash(ch('armTint'), key, n) * list.length)]).multiplyScalar(1 - amt / 2 + amt * hash(ch('armShade'), key, n));
    // How a stone looks by its height over the water: bare and pale, then wet, then hung with weed.
    const look = (dry, y, key) => { const h = y - SEA + 0.3 * (hash(ch('armTide'), key) - 0.5); return tint(h < 0.42 ? WEED : h < 0.85 ? WET : dry, key); };
    // (Cut off just under the water: the sea is drawn without depth, so the ink of anything deeper would show through it.)
    const LOW = SEA - 0.03, face = (ps, c, ref) => {
      if (ps.some((p) => p[1] < LOW)) { const cut = []; ps.forEach((p, q) => { const n = ps[(q + 1) % ps.length]; if (p[1] >= LOW) cut.push(p); if ((p[1] < LOW) !== (n[1] < LOW)) { const t = (LOW - p[1]) / (n[1] - p[1]); cut.push([mix(p[0], n[0], t), LOW, mix(p[2], n[2], t)]); } }); ps = cut; if (ps.length < 3) return; }
      for (let q = 1; q < ps.length - 1; q++) T.tri(ps[0], ps[q], ps[q + 1], c, ref, -1);
    };
    // One stone: a ring of corners at its foot, a smaller ring over it, a face across that broken along one line.
    const stone = (foot, top, c, fold) => {
      const n = foot.length, m = [0, 1, 2].map((a) => [...foot, ...top].reduce((s, p) => s + p[a], 0) / (2 * n));
      for (let q = 0; q < n; q++) { const r = (q + 1) % n, k = c.clone().multiplyScalar(0.7 + 0.1 * ((q * 7 + fold) % 3) / 2); face([foot[q], foot[r], top[r], top[q]], k, m); }
      const turn = [...top.slice(fold % n), ...top.slice(0, fold % n)], h = n >> 1; // (two planes, meeting across it)
      face(turn.slice(0, h + 1), c, m); face([...turn.slice(h), turn[0]], c.clone().multiplyScalar(0.92), m);
    };
    // A block lying free: l × w × t metres, its own corners knocked off, turned as it fell.
    const loose = (p, l, w, t, e, c, key) => {
      const h = (q) => hash(ch('armLoose'), key, q), R = (s, y, k) => [[-1, -0.55], [-0.62, -1], [0.7, -1], [1, -0.35], [0.85, 0.9], [-0.75, 1]].map(([a, b], q) => new THREE.Vector3((a * s + 0.24 * (h(q + k) - 0.5)) * l / 2, (y + 0.22 * (h(q + k + 6) - 0.5)) * t, (b * s + 0.24 * (h(q + k + 12) - 0.5)) * w / 2).applyEuler(e)).map((v) => [p[0] + v.x, p[1] + v.y, p[2] + v.z]);
      stone(R(1, -0.5, 0), R(0.8, 0.5, 18), c, Math.floor(h(40) * 6));
    };
    // Courses of stones packed over the bank from sample a to b, o from CREST out; each course's edge wanders and is shared
    // with the next.
    function* courses(a, b, side, k, { rows, wide, long, rise, tilt, dry, loosely = 0 }) {
      const uneven = (r) => (r === 0 ? 0 : loosely * 0.34 * wide * (hash(ch('armRow'), k * 2 + (side > 0 ? 1 : 0), r) - 0.5) * 2);
      const edge = (r, X) => CREST + r * wide + uneven(r) + (r === 0 ? 0.12 : 0.22 + 0.16 * loosely) * wide * noise(`armEdge${side}${r % 5}`, X * 2 + r * 31, 3);
      for (let r = 0; r < rows; r++) {
        let X = a, n = 0; const step = (q) => mix(long[0], long[1], hash(ch(`armLong${side}`), k * 64 + r, q) ** 1.25) / DS;
        X = a; let skew0 = 0;
        while (X < b - 1e-6) {
          let E = X + step(n); if (b - E < long[0] * 0.7 / DS) E = b; const skew1 = E === b ? 0 : (hash(ch('armSkew'), k * 4096 + r * 256 + n, side) - 0.5) * 0.55 * wide / DS, key = (k * 64 + r) * 512 + n * 2 + (side > 0 ? 1 : 0), i = Math.floor(X);
          if (i >= i0 && i < i1 && good(i, side) && good(Math.ceil(E), side)) {
            const h = (q) => hash(ch('armStone'), key, q), mid = (q) => mix(X, E, 0.35 + 0.3 * h(q));
            const M0 = mid(1), M1 = mid(2), C = [[X - skew0, edge(r, X - skew0)], [M0, edge(r, M0) - 0.06 * wide], [E - skew1, edge(r, E - skew1)], [E + skew1, edge(r + 1, E + skew1)], [M1, edge(r + 1, M1) + 0.06 * wide], [X + skew0, edge(r + 1, X + skew0)]];
            const cx = (X + E) / 2, co = CREST + (r + 0.5) * wide, up = mix(rise[0], rise[1], h(3)), ta = (h(4) - 0.5) * tilt, to = (h(5) - 0.42) * tilt, G0 = 0.06; // (the joint)
            const foot = C.map(([x, o]) => at(mix(x, cx, G0), side, Math.min(mix(o, co, G0), 9.4), -0.22));
            const top = C.map(([x, o], q) => { const s = 0.16 + 0.14 * h(8 + q), x2 = mix(x, cx, s), o2 = Math.min(mix(o, co, s), 9.4), y = up + ta * (x2 - cx) * DS + to * (o2 - co) + 0.08 * wide * (h(14 + q) - 0.5), p = at(x2, side, o2); const [nx, nz] = flat(x2, side, o2 + 0.45 * Math.max(0, y)); return [nx, p[1] + Math.max(0.02, y) * 0.86, nz]; });
            stone(foot, top, look(dry, (top[0][1] + top[3][1]) / 2, key), Math.floor(h(6) * 6));
          }
          X = E; skew0 = skew1; n++;
        }
        yield;
      }
    }
    // A concrete piece along the bank: a profile [[o, up], …] swept from Xa to Xb, closed at its ends.
    const sweep = (Xa, Xb, side, prof, key, ends = true) => {
      const xs = [Xa]; for (let q = Math.floor(Xa) + 1; q < Xb; q++) xs.push(q); xs.push(Xb);
      const ring = (X) => prof.map(([o, up]) => at(X, side, o, up)), R = xs.map(ring);
      for (let q = 0; q < xs.length - 1; q++) { if (Math.floor(xs[q]) < i0 || Math.floor(xs[q]) >= i1) continue; const O0 = flat(xs[q], side, 2), O1 = flat(xs[q], side, 3); for (let p = 0; p < prof.length - 1; p++) { const A = R[q][p], dO = prof[p + 1][0] - prof[p][0], dY = R[q][p + 1][1] - A[1], m = [A[0] + dY * (O1[0] - O0[0]), A[1] - dO, A[2] + dY * (O1[1] - O0[1])], y = (R[q][p][1] + R[q][p + 1][1]) / 2 - SEA; face([R[q][p], R[q + 1][p], R[q + 1][p + 1], R[q][p + 1]], y < 0.4 ? tint(WEED, key + (Math.floor(xs[q]) >> 2)) : y < 0.8 ? tint(WET, key + (Math.floor(xs[q]) >> 2)) : tint(CAST, key + (Math.floor(xs[q] / 5)), p % 2, 0.07), m); } }
      if (ends) for (const [q, w] of [[0, 1], [xs.length - 1, xs.length - 2]]) if (Math.floor(xs[q]) >= i0 && Math.floor(xs[q]) < i1) face(R[q], tint(CAST, key, 3), R[w][1]);
    };
    const rib = (Xa, Xb, side, key) => { // a wall down the bank, squared off
      if (Math.floor(Xa) < i0 || Math.floor(Xa) >= i1 || !good(Math.floor(Xa), side) || !good(Math.ceil(Xb), side)) return;
      const os = [1.95, CREST, 4.2, 5.6, 7.2, 8.4], A = os.map((o) => at(Xa, side, o)), B = os.map((o) => at(Xb, side, o)), h = 0.42;
      for (let q = 0; q < os.length - 1; q++) {
        const y = (A[q][1] + A[q + 1][1]) / 2 + h - SEA, c = y < 0.5 ? tint(WEED, key, q) : y < 1 ? tint(WET, key, q) : tint(CAST, key, 0, 0.06), u = (p, v) => [p[0], p[1] + v, p[2]], m = [0, 1, 2].map((a) => (A[q][a] + A[q + 1][a] + B[q][a] + B[q + 1][a]) / 4);
        face([u(A[q], h), u(B[q], h), u(B[q + 1], h), u(A[q + 1], h)], c, [m[0], m[1] - 1, m[2]]);
        for (const [P, w] of [[A, 0.8], [B, 0.86]]) face([u(P[q], h), u(P[q + 1], h), u(P[q + 1], -0.4), u(P[q], -0.4)], c.clone().multiplyScalar(w), m);
        if (q === 0) face([u(A[0], h), u(B[0], h), u(B[0], -0.3), u(A[0], -0.3)], c, m);
      }
    };
    const steps = (Xa, Xb, side, key) => { // a flight down into the water between two ribs
      const N = 9, tread = 0.56;
      for (let q = Math.floor(Xa); q < Xb; q++) {
        if (q < i0 || q >= i1 || !good(q, side) || !good(q + 1, side)) continue; const X0 = q, X1 = Math.min(Xb, q + 1);
        for (let s = 0; s < N; s++) { const o = CREST + s * tread, y = -0.36 * s + 0.05, P = (X, oo, yy) => { const [x, z] = flat(X, side, oo); return [x, at(X, side, 1.9)[1] + yy, z]; }, hgt = P(X0, o, y)[1] - SEA, c = hgt < 0.3 ? tint(WEED, key, s) : hgt < 0.75 ? tint(WET, key, s) : tint(CAST, key, s, 0.06), ref = P(X0, o - 1, y - 3);
          face([P(X0, o - (s ? 0 : 0.5), y), P(X1, o - (s ? 0 : 0.5), y), P(X1, o + tread, y), P(X0, o + tread, y)], c, ref); face([P(X0, o + tread, y), P(X1, o + tread, y), P(X1, o + tread, y - 0.38), P(X0, o + tread, y - 0.38)], c.clone().multiplyScalar(0.78), ref); }
      }
    };
    const tetrapod = (p, s, e, key) => {
      for (let n = 0; n < 4; n++) {
        const d = new THREE.Vector3(...[[1, 1, 1], [1, -1, -1], [-1, 1, -1], [-1, -1, 1]][n]).normalize().applyEuler(e), u = new THREE.Vector3(d.z, 0, -d.x); if (u.lengthSq() < 1e-4) u.set(1, 0, 0); u.normalize(); const v = d.clone().cross(u);
        const R = [[0, 0.64], [1.4, 0.42]].map(([t, r]) => Array.from({ length: 6 }, (_, m) => { const g = (m / 6) * 6.283; return [p[0] + s * (d.x * t + (u.x * Math.cos(g) + v.x * Math.sin(g)) * r), p[1] + s * (d.y * t + (u.y * Math.cos(g) + v.y * Math.sin(g)) * r), p[2] + s * (d.z * t + (u.z * Math.cos(g) + v.z * Math.sin(g)) * r)]; }));
        if (Math.max(...R[1].map((q) => q[1])) < SEA && p[1] < SEA) continue; // (all of it under water)
        const y = p[1] + s * d.y * 0.9, c = look(CAST, y, key * 4 + n), m = [p[0] + s * d.x * 0.7, p[1] + s * d.y * 0.7, p[2] + s * d.z * 0.7];
        for (let q = 0; q < 6; q++) { const f = (q + 1) % 6; face([R[0][q], R[0][f], R[1][f], R[1][q]], c, m); }
        face(R[1], c.clone().multiplyScalar(1.06), m);
      }
    };
    const shrub = (p, r, key) => { // a low clump, leaning out over the stones
      const h = (q) => hash(ch('armShrub'), key, q), n = 6, ring = (k, rr, y) => Array.from({ length: n }, (_, q) => { const a = ((q + 0.5 * (h(q + k) - 0.5) + k * 0.5) / n) * 6.283, z = rr * (0.8 + 0.4 * h(q + k + 7)); return [p[0] + Math.cos(a) * z * r, p[1] + (y + 0.2 * (h(q + k + 13) - 0.5)) * r, p[2] + Math.sin(a) * z * r]; });
      const A = ring(0, 0.8, -0.35), B = ring(1, 1, 0.22), top = [p[0] + 0.3 * r * (h(1) - 0.5), p[1] + r * 0.85, p[2] + 0.3 * r * (h(2) - 0.5)], C = ring(2, 0.55, 0.62), col = new THREE.Color(SHRUB[Math.floor(h(3) * 4)]);
      for (let q = 0; q < n; q++) { const f = (q + 1) % n, s = 0.94 + 0.12 * h(q + 20); for (const [t, k] of [[[A[q], A[f], B[q]], 0.7], [[A[f], B[f], B[q]], 0.74], [[B[q], B[f], C[q]], 0.95], [[B[f], C[f], C[q]], 1], [[C[q], C[f], top], 1.15]]) G.tri(...t, col.clone().multiplyScalar(k * s), p, -1); }
    };
    const tuft = (p, r, key) => { const h = (q) => hash(ch('armTuft'), key, q), c = new THREE.Color([0x86a04a, 0x9aa556, 0x6f9440][Math.floor(h(0) * 3)]); for (let q = 0; q < 5; q++) { const a = h(q + 1) * 6.28, l = r * (0.7 + 0.6 * h(q + 7)), w = 0.05, b = [p[0] + Math.cos(a) * 0.09, p[1] - 0.03, p[2] + Math.sin(a) * 0.09], tip = [b[0] + Math.cos(a) * l * 0.45, b[1] + l, b[2] + Math.sin(a) * l * 0.45], s = [-Math.sin(a) * w, 0, Math.cos(a) * w]; for (const g of [1, -1]) G.tri([b[0] + s[0], b[1], b[2] + s[2]], [b[0] - s[0], b[1], b[2] - s[2]], tip, c.clone().multiplyScalar(0.9 + 0.2 * h(q + 13)), [b[0] + Math.cos(a), b[1] + 0.2, b[2] + Math.sin(a)], g); } };

    for (const side of [VAL, MTN]) for (let k = lengthOf(i0, side); jointAt(k, side) < i1; k++) {
      const a0 = jointAt(k, side), b = jointAt(k + 1, side), sort = sortOf(k, side), stair = stepsAt(k, side), key = k * 2 + (side > 0 ? 1 : 0), a = a0 + (stair ? 4.5 : 0.25), h = (n, q) => hash(ch('armPut'), key * 256 + n, q);
      if (![a0, b].some((i) => good(i, side)) && !good((a0 + b) >> 1, side)) continue;
      rib(a0 - 0.12, a0 + 0.13, side, key * 7); if (stair) { rib(a0 + 4.3, a0 + 4.55, side, key * 7 + 1); steps(a0 + 0.13, a0 + 4.3, side, key * 7 + 2); }
      const mine = (X) => Math.floor(X) >= i0 && Math.floor(X) < i1 && good(Math.floor(X), side) && good(Math.floor(X) + 1, side);
      const put = (X, o, up, l, w, t, e, n, dry = DRY) => { const p = at(X, side, o, up), hd = S(Math.floor(X)).h; loose(p, l, w, t, new THREE.Euler(e[0], hd + Math.PI / 2 + e[1], e[2], 'YXZ'), look(dry, p[1] + t * 0.3, key * 1024 + n), key * 1024 + n); };
      if (sort === 'blocks') {
        yield* courses(a, b - 0.12, side, k, { rows: 6, wide: 0.98, long: [0.85, 3], rise: [0.1, 0.55], tilt: 0.5, dry: DRY, loosely: 1 });
        let n = 0;
        for (let X = a + 0.3; X < b - 0.6; n++) { // the crest: standing blocks, a gap here and there
          const l = mix(0.8, 2.1, h(n, 0)), high = 0.62 + 0.62 * h(n, 1); if (h(n, 2) < 0.8 && mine(X)) put(X + l / 4, CREST + 0.12 + 0.2 * h(n, 3), high * 0.42, l, 0.75 + 0.3 * h(n, 4), high * 1.25, [0.3 * (h(n, 5) - 0.5), 0.35 * (h(n, 6) - 0.5), 0.22 * (h(n, 7) - 0.5)], n);
          X += (l * 0.98 + (h(n, 8) < 0.16 ? 1.2 : 0)) / DS;
        }
        for (let q = 0; q < (b - a) * 0.5; q++) { const X = a + 0.5 + h(q, 9) * (b - a - 1), o = 3.4 + 4 * h(q, 10); if (mine(X)) put(X, o, 0.42, mix(0.9, 2, h(q, 11) ** 2), 0.95, 0.75, [0.5 + 0.9 * (h(q, 12) - 0.5), (h(q, 13) - 0.5) * 2.2, 0.7 * (h(q, 14) - 0.5)], 400 + q); } // tipped on top
        for (let q = 0; q < (b - a) * 0.3; q++) { const X = a + 0.5 + h(q, 15) * (b - a - 1); if (mine(X)) { const [x, z] = flat(X, side, 7 + 1.7 * h(q, 16)), r = mix(0.8, 1.7, h(q, 17) ** 2); loose([x, SEA + 0.02 + 0.12 * h(q, 18), z], r, r * 0.7, 0.75, new THREE.Euler(0.4 * (h(q, 19) - 0.5), h(q, 20) * 6.28, 0.3), tint(WEED, key * 1024 + 700 + q), key * 1024 + 700 + q); } } // in the water
        for (let q = 0; q < (b - a) * 1.1; q++) { const X = a + h(q, 21) * (b - a); if (mine(X)) tuft(at(X, side, 1.5 + 0.55 * h(q, 22)), 0.26 + 0.2 * h(q, 23), key * 512 + q); }
      } else if (sort === 'set') {
        yield* courses(a, b - 0.12, side, k, { rows: 10, wide: 0.55, long: [0.5, 1.15], rise: [0.05, 0.15], tilt: 0.12, dry: SET });
        sweep(a - 0.1, b - 0.1, side, [[1.95, -0.2], [1.95, 0.16], [2.52, 0.16], [2.6, -0.3]], key * 97);
        for (let q = 0; q < (b - a) * 0.34; q++) { const X = a + 1 + (Math.floor(h(q, 24) * 5) / 5 + 0.13 * h(q, 25)) * (b - a - 2), o = 2.9 + 1.5 * h(q, 26); if (mine(X)) shrub(at(X, side, o, 0.12), 0.34 + 0.5 * h(q, 27) ** 2, key * 512 + q); }
      } else {
        sweep(a - 0.1, b - 0.1, side, [[2.05, -0.2], [2.1, 0.42], [2.42, 0.42], [2.48, 0.05], [4.2, 0.1], [5.6, 0.1], [7.2, 0.1], [8.6, 0]], key * 97);
        let n = 0; for (let X = a + 0.7; X < b - 0.8; X += 0.78 + 0.22 * h(n, 28), n++) for (let r = 0; r < 3; r++) {
          const q = n * 3 + r + 40; if (h(q, 29) > [0.62, 0.95, 0.85][r]) continue; const Y = X + (h(q, 30) - 0.5) * 0.5 + (r % 2) * 0.45; if (Y > b - 0.7 || !mine(Y)) continue;
          const o = 4.35 + r * 1.45 + 0.5 * (h(q, 31) - 0.5), s = 0.72 + 0.12 * h(q, 32), p = at(Y, side, o, 0.5 * s + (r === 1 ? 0.3 : 0.12)); p[1] = Math.max(p[1], SEA - 0.1); tetrapod(p, s, new THREE.Euler(h(q, 33) * 6.28, h(q, 34) * 6.28, h(q, 35) * 6.28), key * 1024 + q); }
      }
      yield;
    }
    // Where the headland at its end comes down to the water: the last of the stones, fewer and fewer round the corner.
    for (const side of [VAL, MTN]) for (let i = i0; i < i1; i++) {
      if (good(i, side) || !near(i)) continue;
      let d = 1; while (d < 24 && !good(i - d, side) && !good(i + d, side)) d++; if (d >= 24) continue;
      let o = CREST; while (o < 34 && at(i, side, o)[1] > SEA + 0.15) o += 0.4; if (o >= 34) continue;
      for (let q = 0; q < 5; q++) { const h = (n) => hash(ch('armSpill'), i * 2 + (side > 0 ? 1 : 0), q * 16 + n); if (h(0) > 1.05 - d / 26) continue;
        const r = mix(0.8, 2.1, h(1) ** 1.6), p = at(i + h(2), side, Math.max(CREST + 0.4, o + 0.8 - 3.4 * h(3) ** 1.5), 0.12 * r); p[1] = Math.max(p[1], SEA); loose(p, r, r * 0.68, 0.45 * r + 0.25, new THREE.Euler(0.5 * (h(4) - 0.5), h(5) * 6.28, 0.5 * (h(6) - 0.5)), look(DRY, p[1] + 0.2, i * 8 + q + 5e6), i * 8 + q + 5e6); }
    }
    return { stone: T.p.length ? T : null, green: G.p.length ? G : null };
  }
  const marks = (a, b, side = VAL) => { const out = []; for (let k = lengthOf(a, side); jointAt(k, side) < b; k++) { const i = jointAt(k, side), j = jointAt(k + 1, side); if (good(i, side) || good(j, side)) out.push({ kind: sortOf(k, side), steps: stepsAt(k, side), from: i * DS, to: j * DS }); } return out; };
  return { dress, kindAt, marks };
}
