import * as THREE from 'three';
import { Cache } from './memory.js';

// The road's surface (design/zones/asphalt.md): lengths laid at different times, each one even colour with a straight
// cut to the next; long worn bands where the wheels run; repairs cut square to the road with a sealed edge; cracks
// that start in the wheel tracks and knit into nets on the oldest lengths; steel joints at the bridges; coloured
// grip courses before Japan's sharp bends; covers and trenches in the towns; England's greener dressed roads with
// broken edges.
//
//   const asphalt = createAsphalt({ … });
//   asphalt.build(i0, i1, T)        the road from sample i0 to i1. T(i): the Tris that sample's go in (dry or wet)
//   asphalt.lay(i)                  a lay-by's colour beside sample i
//   asphalt.length(i)               the length of road sample i is in: { id, kind, age, base }
//   asphalt.marks(i0, i1)           what is where: [{ kind, i, … }]
//   asphalt.felt(i)                 what a wheel feels of it from sample i to i + 1 (rough.js)
//
// The surface is one sheet: lengths, bands, repairs and grip courses are its own facets' colours. Only thin things
// (cracks, seams, joints, covers) lie on it, all at one height and never over each other. All from hash(), no rand().

const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x)), mix = (a, b, t) => a + (b - a) * t;
const Y = 0.02, ON = 0.024;                                    // the sheet, and what lies on it (world.js: the lines at 0.028)
// Columns across half the road, from the middle out: [to (m), what]. A lane's middle is at 2.25, its wheels at ±0.8 of it.
const EDGE = 4.1, COLS = [0, 1.05, 1.85, 2.65, 3.45, EDGE, 4.5], BAND = ['crown', 'track', 'oil', 'track', 'side', 'edge'];
const TRACK = [1.45, 3.05];
const STEP = 58, WANDER = 40;                                  // samples: a new length about every 116 m
const KINDS = { // young … old, and how the wheels show: over 1 paler than the road, under 1 darker
  touge:   { tones: [0x4b4d50, 0x5f6060, 0x73726e, 0x83817b], track: [1.07, 0.93], dust: 0x77705f, dusty: 0.4 },
  town:    { tones: [0x4a4c50, 0x595a5c, 0x686766, 0x74726f], track: [1.06, 0.95], dust: 0x6d6a64, dusty: 0.25 },
  dock:    { tones: [0x505255, 0x5f5f5e, 0x6c6a67, 0x787570], track: [1.03, 0.88], dust: 0x7a7466, dusty: 0.45 },
  causeway:{ tones: [0x4d5054, 0x5e6062, 0x6f7070, 0x7d7d79], track: [1.06, 0.94], dust: 0x8a8370, dusty: 0.5 },
  tunnel:  { tones: [0x4f4e4d, 0x575553, 0x5e5b57, 0x625f5a], track: [0.94, 0.92], dust: 0x6a665d, dusty: 0.5 },
  bridge:  { tones: [0x5b5c5e, 0x6a6967, 0x787672, 0x827f79], track: [1.02, 0.94], dust: 0x77726a, dusty: 0.3 },
  dressed: { tones: [0x4a4e4f, 0x5e6463, 0x6d726f, 0x787b75], track: [0.93, 0.88], dust: 0x5f5644, dusty: 0.5 },   // (chippings rolled into tar: the tar comes up where the wheels run)
  pale:    { tones: [0x62626a, 0x7c7b80, 0x908e91, 0x9f9c9c], track: [0.95, 0.91], dust: 0xb49a72, dusty: 0.6 },  // (Greece's olive hills: tar the sun has bleached, its edges full of the fields' dust)
  lane:    { tones: [0x505150, 0x66645d, 0x767369, 0x827e71], track: [0.94, 0.89], dust: 0x6b5f49, dusty: 0.55 },  // (the same, in the Cotswolds' own pale stone)
};
const RED = 0x74483f, BUFF = 0xa39068, IRON = 0x3a3b3c, IRON2 = 0x4b4b49, STEEL = 0x8f9294, CONCRETE = 0x99948a, RUBBER = 0x2b2c2e, SEAL = 0x2d2f32;

export function createAsphalt({ S, HALF, VAL, DS, path, regionW, eng, dirtW, absK, pt, hash, ch, noise }) {
  const memo = (f, max = 20000) => { const m = new Cache(); return (k) => { let v = m.get(k); if (v === undefined) { if (m.size > max) m.clear(); m.set(k, v = f(k)); } return v; }; };
  const cL = ch('roadLength'), cA = ch('roadAge'), cC = ch('roadCrack'), cP = ch('roadPatch'), cN = ch('roadNet'), cH = ch('roadHole'), cM = ch('roadCover'), cG = ch('roadGrip'), cF = ch('roadFacet'), cD = ch('roadDrain');
  const col = (hex) => new THREE.Color(hex);
  let track = { on: () => false, dust: () => 0 }; // (dirt.js, once it is made: breaks())

  // ---- lengths ----
  const cut = memo((k) => k * STEP + Math.floor(hash(cL, k) * WANDER));
  const run = (i) => { let k = Math.floor(i / STEP); if (i < cut(k)) k--; return k; };
  const kindAt = (i) => {
    const p = S(i);
    if (p.tun >= 0) return 'tunnel';
    if (p.br >= 0) return 'bridge';
    if (eng(i) > 0.5) return regionW(i, 'olives') + regionW(i, 'stavri') + regionW(i, 'vignes') + regionW(i, 'croisee') > 0.5 ? 'pale' : regionW(i, 'cotswold') + regionW(i, 'cross') > 0.5 ? 'lane' : 'dressed';
    if (regionW(i, 'town') > 0.5) return 'town';
    if (regionW(i, 'port') > 0.5 || regionW(i, 'industry') > 0.5 || regionW(i, 'harbour') > 0.5) return 'dock';
    if (regionW(i, 'causeway') > 0.5) return 'causeway';
    return 'touge';
  };
  const length = memo((i) => {
    const p = S(i), kind = kindAt(i), k = kind === 'tunnel' ? 1e6 + path.tunnels[p.tun].a : kind === 'bridge' ? 2e6 + path.bridges[p.br].a : run(i), r = hash(cA, k);
    // (most of a mountain road is old; a town's is dug up and laid again more often)
    const age = kind === 'tunnel' ? 0.3 + r * 0.4 : kind === 'bridge' ? 0.2 + r * 0.5 : kind === 'town' || kind === 'causeway' ? r * 0.85 : r < 0.2 ? r : 0.35 + (r - 0.2) * 0.81;
    const K = KINDS[kind], f = age * 2.999, n = Math.floor(f), base = col(K.tones[n]).lerp(col(K.tones[n + 1]), f - n);
    return { id: `${kind}${k}`, kind, age, base, K, sealed: hash(cA, k, 1) < 0.4, country: kind === 'touge' || kind === 'dressed' || kind === 'lane' || kind === 'pale' };
  });
  const same = (a, b) => length(a).id === length(b).id;

  // ---- repairs, cut square to the road: [columns from, to) on side sd, samples [a, b) ----
  const GAP = 24;
  const patchOf = memo((k) => {
    const a = k * GAP + Math.floor(hash(cP, k) * 10), L = length(a), r = hash(cP, k, 1), odds = { touge: 0.15 + 0.5 * L.age, town: 0.7, dock: 0.7, causeway: 0.2, dressed: 0.12 + 0.4 * L.age, pale: 0.2 + 0.5 * L.age, lane: 0.12 + 0.4 * L.age }[L.kind] ?? 0;
    if (L.age < 0.15 || r > odds) return null;
    const town = L.kind === 'town' || L.kind === 'dock', q = hash(cP, k, 2), sd = hash(cP, k, 3) < 0.5 ? 1 : -1;
    const trench = town && q < 0.45;                                            // a pipe's trench, long and narrow
    const n = trench ? 8 + Math.floor(hash(cP, k, 4) * 6) : 1 + Math.floor(hash(cP, k, 4) ** 1.5 * 6), b = a + n;
    const [c0, c1] = trench ? (q < 0.25 ? [2, 3] : [3, 4]) : q < 0.6 ? [0, 5] : q < 0.8 ? [1, 4] : [3, 6];
    for (let i = a - 1; i <= b; i++) if (!same(a, i) || dirtW(i) > 0.1 || grip(i)) return null;
    return { a, b, sd, c0, c1, trench, f: hash(cP, k, 5) < 0.8 ? 0.74 + 0.12 * hash(cP, k, 6) : 1.09 };
  });
  const patchAt = (i, sd, c) => { const p = patchOf(Math.floor(i / GAP)); return p && i >= p.a && i < p.b && p.sd === sd && c >= p.c0 && c < p.c1 ? p : null; };

  // ---- grip courses before a sharp bend (Japan): red blocks down the lane going in, or buff bars right across ----
  const SHARP = 1 / 62, bendy = memo((i) => absK(i, 4) > SHARP);
  const grip = memo((i) => {                                                    // { red: the lane's side: traffic keeps left, so the way it goes } or { bar: true }, or null
    if (length(i).kind !== 'touge' || dirtW(i) > 0.05) return null;
    if (bendy(i)) { let j = i; while (bendy(j - 1) && i - j < 45) j--; const q = hash(cG, j, 1); if (q >= 0.14 && q < 0.34) return (i - j) % 3 === 1 && same(i, i + 1) ? { bar: true } : null; } // (bars go on right round the bend)
    for (const dir of [1, -1]) for (let d = -2; d < 14; d++) {                  // (dir: the way the lane's traffic goes)
      const j = i + dir * d;
      if (!bendy(j) || bendy(j - dir)) continue;
      const q = hash(cG, j, dir), n = d + 2;
      if (q < 0.14) return n < 14 && n % 4 < 2 && same(i, i + 1) ? { red: dir } : null;
      if (q < 0.34 && dir > 0) return n % 3 === 0 ? { bar: true } : null;
    }
    // (…and on the way into about half its tunnels)
    for (const dir of [1, -1]) for (let d = 1; d < 17; d++) { const p = S(i + dir * d); if (p.tun >= 0) return d % 2 === 0 && d > 1 && hash(cG, path.tunnels[p.tun].a, 7) < 0.5 ? { bar: true } : null; }
    return null;
  });

  // ---- cracks: how far gone the track t of side sd is at sample i (0 sound … over 0.75 a net) ----
  const worn = (i, sd, t) => {
    const L = length(i); if (drain(i) || drain(i - 1) || L.kind === 'tunnel' || L.kind === 'bridge' || L.age < 0.33 || dirtW(i) > 0.15) return 0;
    if (patchAt(i, sd, t ? 3 : 1) || grip(i)) return 0;
    const low = L.kind === 'dressed' || L.kind === 'lane' || L.kind === 'pale' ? 0.16 : 0;
    return L.age * 0.8 - 0.36 - low + 0.62 * noise(`crack${sd}${t}`, i, 11) + (t ? 0.06 : -0.06);
  };
  const LONG = 0.28, NET = 0.66;

  // ---- drains right across a mountain road, into the gutter: a slot with a grating between bands of concrete ----
  let gutterAt = () => false; // (verge.js, once it is made: verges())
  const drainOf = memo((k) => {
    const i = k * 62 + 8 + Math.floor(hash(cD, k) * 40); if (hash(cD, k, 1) > 0.5 || length(i).kind !== 'touge' || !gutterAt(i) || !gutterAt(i - 1) || !gutterAt(i + 1) || regionW(i, 'village') > 0) return null;
    for (let j = i - 3; j <= i + 3; j++) if (!same(i, j) || dirtW(j) > 0 || grip(j) || S(j).lay > 0) return null;
    for (const q of [-1, 0, 1]) { const p = patchOf(Math.floor(i / GAP) + q); if (p && i >= p.a - 1 && i <= p.b) return null; }
    return absK(i, 3) > 1 / 60 ? null : { i };
  });
  const drain = (i) => drainOf(Math.floor((i - 8) / 62))?.i === i;

  const at = (s, off, y) => { const i = Math.floor(s + 1e-6), f = s - i; if (f < 1e-4) return pt(i, off, y); const a = pt(i, off, y), b = pt(i + 1, off, y); return [mix(a[0], b[0], f), y, mix(a[2], b[2], f)]; };
  // A line on the road through P [[s, off, width], …].
  const line = (T, P, c) => {
    const E = P.map(([s, o, w], n) => {
      const a = P[Math.max(0, n - 1)], b = P[Math.min(P.length - 1, n + 1)], ds = (b[0] - a[0]) * DS, dq = b[1] - a[1], l = Math.hypot(ds, dq) || 1;
      return [at(s - (dq / l) * w / 2 / DS, o + (ds / l) * w / 2, ON), at(s + (dq / l) * w / 2 / DS, o - (ds / l) * w / 2, ON)];
    });
    for (let n = 0; n + 1 < E.length; n++) T.quad(E[n][0], E[n + 1][0], E[n + 1][1], E[n][1], c);
  };
  const flat = (T, s, o, pts, c) => { const C = at(s, o, ON), Q = pts.map(([x, z]) => at(s + z / DS, o + x, ON)); for (let n = 0; n < Q.length; n++) T.tri(C, Q[n], Q[(n + 1) % Q.length], c); };

  const cover = memo((k) => {                                                   // a cover in the lane's middle, in the towns
    const i = k * 17 + Math.floor(hash(cM, k) * 9), L = length(i), r = hash(cM, k, 1), sd = hash(cM, k, 2) < 0.5 ? 1 : -1;
    const odds = L.kind === 'town' ? 0.75 : L.kind === 'dock' ? 0.4 : regionW(i, 'village') > 0.5 ? 0.3 : regionW(i, 'boulevard') > 0.5 ? 0.5 : regionW(i, 'market') > 0.5 ? 0.75 : 0;
    return r < odds && !patchAt(i, sd, 2) && !patchAt(i, sd, 1) && same(i, i + 1) ? { i, sd, s: i + 0.5, o: sd * 2.25 } : null;
  });

  const hole = (i, sd) => {                                                     // is there one at the edge here?
    const L = length(i); if ((L.kind !== 'dressed' && L.kind !== 'lane' && L.kind !== 'pale') || L.age < 0.3 || hash(cH, i, sd + 1) > 0.05 * (0.4 + L.age)) return false;
    const c = cover(Math.floor(i / 17)); return !patchAt(i, sd, 4) && !patchAt(i, sd, 3) && worn(i, sd, 1) < LONG && !(c && c.i === i && c.sd === sd);
  };

  function build(i0, i1, pick) {
    for (let i = i0; i < i1; i++) {
      const T = pick(i), j = i + 1, L = length(i), dw = (dirtW(i) + dirtW(j)) / 2, g = grip(i), old = L.age;
      // the sheet (where it is breaking up into a forest track: dirt.js)
      const carried = track.dust(i), split = L.K === KINDS.pale && path.forks.some((f) => i >= f.F && i < f.nose); // (where two roads part no dust lies between them)
      if (!track.on(i)) for (const sd of [1, -1]) for (let c = 0; c < 6; c++) {
        const p = patchAt(i, sd, c), what = BAND[c], tint = L.base.clone();
        const wob = (q, n) => (q === 0 || q === 6 ? 0 : patchOf(Math.floor(n / GAP)) || patchOf(Math.floor((n - 1) / GAP)) || grip(n) || grip(n - 1) ? 0 : 0.13 * noise(`band${sd}${q}`, n, 5));
        const o = (q, n) => sd * (COLS[q] + wob(q, n));
        let k = 1;
        if (what === 'track') k = mix(L.K.track[0], L.K.track[1], old); else if (what === 'oil') k = 0.965; else if (what === 'side') k = 1.015;
        if (p) tint.multiplyScalar(p.f * mix(1, k, 0.4)); else tint.multiplyScalar(k);
        if (!p && what === 'track' && worn(i, sd, c === 3 ? 1 : 0) > NET) tint.multiplyScalar(0.94);
        if (what === 'edge' && !p && !split) tint.lerp(col(L.K.dust), clamp(L.K.dusty * (0.55 + 0.45 * old + 0.5 * noise(`dust${sd}`, i, 7))));
        const paint = g?.red && g.red === sd && c < 5 ? RED : 0;
        for (let h = 0; h < 2; h++) {                                            // two facets, each from slow patches of tone
          const v = noise(`road${sd}${c >> 1}`, i + h * 0.6, 6) + 0.5 * noise(`roadfine${sd}${c}`, i + h, 3), n = Math.round(clamp(v, -1, 1) * 2) / 2;
          const q = tint.clone().multiplyScalar(1 + n * (p ? 0.015 : 0.03 + 0.015 * old));
          if (paint) q.lerp(col(paint), what === 'track' ? 0.5 : 0.85 - 0.1 * h);
          if (carried > 0) q.lerp(col(0x9d8b70), carried * (what === 'track' ? 0.34 + 0.12 * Math.sign(noise(`carried${sd}${c}`, i, 4)) : what === 'edge' ? 0.4 : 0.1)); // (dirt carried out on the wheels)
          const A = pt(i, o(c, i), Y), B = pt(i, o(c + 1, i), Y), C = pt(j, o(c + 1, j), Y), D = pt(j, o(c, j), Y);
          if ((i + c) & 1) h ? T.tri(A, C, D, q) : T.tri(A, B, C, q); else h ? T.tri(B, C, D, q) : T.tri(A, B, D, q);
        }
      }
      if (dw > 0) continue;
      const crack = L.base.clone().multiplyScalar(0.52), tar = L.base.clone().lerp(col(SEAL), 0.75);

      // where one length meets the next: a straight cut; at a bridge, a steel comb joint
      if (!same(i - 1, i)) {
        if (L.kind === 'bridge' || length(i - 1).kind === 'bridge') {
          // (a band of pale concrete either side of a dark gap between steel lips)
          const X = [-4.5, -3, -1.5, 0, 1.5, 3, 4.5], W = [0.42, 0.04, 0.07, 0.04, 0.42], C = [CONCRETE, STEEL, RUBBER, STEEL, CONCRETE];
          for (let n = 0; n < 6; n++) { let s = i; W.forEach((w, q) => { const e = s + w / DS, c = col(C[q]); if (q % 4 === 0) c.multiplyScalar(0.95 + 0.1 * hash(cF, i * 5 + q, n)); T.quad(at(s, X[n], ON), at(s, X[n + 1], ON), at(e, X[n + 1], ON), at(e, X[n], ON), c); s = e; }); }
        } else line(T, [-4.5, -2.25, 0, 2.25, 4.5].map((o) => [i + 0.02, o, 0.07]), tar);
      }

      // the sealed edge of a repair, inside its cut
      const p = patchOf(Math.floor(i / GAP));
      if (p && i >= p.a && i < p.b) {
        const w = p.trench ? 0.05 : 0.07, h = w / 2, a = p.sd * (COLS[p.c0] + h), b = p.sd * (COLS[p.c1] - h), c = L.base.clone().multiplyScalar(p.f).lerp(col(SEAL), 0.8);
        const s0 = i === p.a ? i + w / DS : i, s1 = i + 1 === p.b ? j - w / DS : j;
        if (p.c0 > 0) line(T, [[s0, a, w], [s1, a, w]], c);
        if (p.c1 < 6) line(T, [[s0, b, w], [s1, b, w]], c);
        const across = (s) => COLS.slice(p.c0, p.c1 + 1).map((o) => [s, p.sd * o, w]); // (bending with the road's crown)
        if (i === p.a) line(T, across(i + h / DS), c);
        if (i + 1 === p.b) line(T, across(j - h / DS), c);
      }

      // buff bars, worn through by the wheels
      if (g?.bar) for (const sd of [1, -1]) for (let c = 0; c < 5; c++) {
        const k = BAND[c] === 'track' ? 0.5 : 0.78 + 0.14 * hash(cG, i, c + (sd > 0 ? 10 : 20)), q = L.base.clone().lerp(col(BUFF), k);
        const a = sd * (c ? COLS[c] : 0.2), b = sd * (c < 4 ? COLS[c + 1] : 3.98); // (clear of the lines)
        T.quad(at(i + 0.25, a, ON), at(i + 0.25, b, ON), at(i + 0.72, b, ON), at(i + 0.72, a, ON), q);
      }

      const cv = cover(Math.floor(i / 17)), here = cv && cv.i === i ? cv : null;
      if (here) {
        const N = 12, R = 0.33, sq = 0.52, ring = [], disc = [], mid = [];
        for (let n = 0; n < N; n++) { const a = (n / N) * Math.PI * 2, x = Math.cos(a), z = Math.sin(a), m = Math.max(Math.abs(x), Math.abs(z)); disc.push([x * R, z * R]); ring.push([(x / m) * sq, (z / m) * sq]); mid.push([x * R * 0.6, z * R * 0.6]); }
        const W = (q) => at(here.s + q[1] / DS, here.o + q[0], ON), c1 = L.base.clone().multiplyScalar(0.8), C = W([0, 0]);
        for (let n = 0; n < N; n++) {
          const m = (n + 1) % N;
          T.quad(W(ring[n]), W(ring[m]), W(disc[m]), W(disc[n]), c1);
          T.quad(W(disc[n]), W(disc[m]), W(mid[m]), W(mid[n]), col(n & 1 ? IRON : IRON2));
          T.tri(C, W(mid[n]), W(mid[m]), col(n % 3 ? IRON2 : IRON));
        }
      }

      // a drain across it (its middle at the basin of the gutter beside it)
      if (drain(i)) {
        const D0 = 0.045, W = [0.24, 0.05, 0.3, 0.05, 0.24], X = [-4.5, -3.6, -2.7, -1.8, -0.9, 0, 0.9, 1.8, 2.7, 3.6, 4.5]; let s = i - D0 + 0.0;
        W.forEach((w, q) => {
          const e = s + w / DS;
          for (let n = 0; n < 10; n++) {
            if (q !== 2) { const wheel = Math.abs(Math.abs((X[n] + X[n + 1]) / 2) - 2.25) < 1.3, c = q % 4 === 0 ? col(CONCRETE).multiplyScalar(0.86 + 0.1 * hash(cD, i, n * 5 + q)).lerp(L.base, wheel ? 0.4 : 0.2) : col(IRON2); T.quad(at(s, X[n], ON), at(s, X[n + 1], ON), at(e, X[n + 1], ON), at(e, X[n], ON), c); continue; }
            for (let b = 0; b < 6; b++) { const a = mix(X[n], X[n + 1], b / 6), z = mix(X[n], X[n + 1], (b + 1) / 6); T.quad(at(s, a, ON), at(s, z, ON), at(e, z, ON), at(e, a, ON), col(b & 1 ? 0x222324 : STEEL).multiplyScalar(b & 1 ? 1 : 0.6)); }
          }
          s = e;
        });
      }

      // cracks along the wheel tracks: one line; then branches; then a net
      const wide = L.sealed ? 0.07 : 0.032, ink = L.sealed ? tar : crack;
      for (const sd of [1, -1]) for (const t of [0, 1]) {
        const w = worn(i, sd, t); if (w < LONG) continue;
        const on = (n) => same(n, i) && worn(n, sd, t) >= LONG, key = (sd > 0 ? 2 : 0) + t;
        const X = (h) => sd * (TRACK[t] + 0.2 * noise(`line${key}`, h, 9) + (hash(cC, h, key) - 0.5) * 0.2); // (h: every metre)
        if (w > NET && !L.sealed) {                                            // a net: cells a foot across
          const rows = 7, V = (r, q) => { const R = i * rows + r; return [R / rows + (hash(cN, R, key * 4 + q) - 0.5) * 0.09, sd * TRACK[t] + (q - 1.5) * 0.26 + (hash(cN, R, key * 4 + q + 40) - 0.5) * 0.15, 0.022]; };
          for (let r = 0; r < rows; r++) for (let q = 0; q < 4; q++) {
            if (q === 1 || q === 2 || hash(cN, i * rows + r, key + 90 + q) < 0.6) line(T, [V(r, q), V(r + 1, q)], crack);
            if (q < 3 && hash(cN, i * rows + r, key + 100 + q) < 0.85) line(T, [V(r, q), V(r, q + 1)], crack);
          }
          continue;
        }
        const h = i * 2, a = on(i - 1) ? wide : 0, b = on(i + 1) ? wide : 0;
        line(T, [[i, X(h), a], [i + 0.5, X(h + 1), wide], [j, X(h + 2), b]], ink);
        if (!L.sealed && w > 0.42) for (const u of [0, 1]) if (hash(cC, h + u, key + 20) < 0.4) { // a branch
          const d = hash(cC, h + u, key + 30) < 0.5 ? -1 : 1, l = 0.3 + 0.5 * hash(cC, h + u, key + 40), x = X(h + u), e = 0.1 + 0.2 * hash(cC, h + u, key + 50);
          line(T, [[i + u / 2, x, wide * 0.8], [i + u / 2 + e / 2, x + d * l * 0.45, wide * 0.7], [i + u / 2 + e, x + d * l, 0]], ink);
        }
      }
      // …and right across, where the cold has pulled it apart
      if (L.kind !== 'tunnel' && L.kind !== 'bridge' && L.age > 0.45 && !g && !here && !drain(i) && !drain(i + 1) && !(p && i >= p.a - 1 && i <= p.b) && hash(cC, i, 60) < 0.05) {
        const P = [], full = hash(cC, i, 61) < 0.5, f = full ? -1 : hash(cC, i, 62) < 0.5 ? -1 : 0, e = full ? 1 : f + 1;
        for (let n = 0; n <= 8; n++) P.push([i + 0.5 + (hash(cC, i, 70 + n) - 0.5) * 0.22, 4.1 * mix(f, e, n / 8), n === 0 || n === 8 ? wide * 0.4 : wide * 1.1]);
        line(T, P, ink);
      }

      // England's broken edges: hot tar thrown in a hole, and holes not yet filled
      for (const sd of [1, -1]) {
        if (!hole(i, sd)) continue;
        const open = hash(cH, i, sd + 5) < 0.3, R = open ? 0.2 + 0.12 * hash(cH, i, 9) : 0.32 + 0.3 * hash(cH, i, 9), N = 7, o = sd * (open ? 3.7 : 3.25), Q = [];
        for (let n = 0; n < N; n++) { const a = (n / N) * Math.PI * 2, k = R * (0.75 + 0.45 * hash(cH, i, 20 + n + sd)); Q.push([Math.cos(a) * k * 0.8, Math.sin(a) * k * 1.4]); }
        flat(T, i + 0.5, o, Q, open ? L.base.clone().lerp(col(0x4a4336), 0.7) : L.base.clone().multiplyScalar(0.7));
      }
    }
  }
  // Its colour at sample i, `off` m from the middle: for the pieces dirt.js leaves standing.
  function shade(i, off) {
    const L = length(i), a = Math.abs(off), q = L.base.clone(); let c = 0; while (c < 5 && a > COLS[c + 1]) c++;
    const what = BAND[c]; if (what === 'track') q.multiplyScalar(mix(L.K.track[0], L.K.track[1], L.age)); else if (what === 'edge') q.lerp(col(L.K.dust), clamp(L.K.dusty));
    return q.multiplyScalar(1 + 0.05 * (Math.round(noise(`road${off > 0 ? 1 : -1}${c >> 1}`, i, 6) * 2) / 2));
  }
  const lay = (i) => length(i).base.clone().multiplyScalar(1.03);
  function marks(i0, i1) {
    const out = []; let was = '';
    for (let i = i0; i < i1; i++) {
      const L = length(i); if (L.id !== was) { out.push({ kind: `length ${L.kind}`, i, age: +L.age.toFixed(2), sealed: L.sealed }); was = L.id; }
      const p = patchOf(Math.floor(i / GAP)); if (p && p.a === i) out.push({ kind: p.trench ? 'trench' : 'patch', i, n: p.b - p.a, sd: p.sd });
      const g = grip(i); if (g && !(grip(i - 1))) out.push({ kind: g.red ? 'red' : 'bar', i });
      const c = cover(Math.floor(i / 17)); if (c && c.i === i) out.push({ kind: 'cover', i, sd: c.sd });
      if (drain(i)) out.push({ kind: 'drain', i });
      for (const sd of [1, -1]) if (hole(i, sd)) out.push({ kind: 'hole', i, sd });
      for (const sd of [1, -1]) for (const t of [0, 1]) if (worn(i, sd, t) > NET && worn(i - 1, sd, t) <= NET && !L.sealed) out.push({ kind: 'net', i, sd });
    }
    return out;
  }
  // What a wheel feels of it. Heights in m, places in m from sample i and from the middle; a thing that runs on into the
  // next sample has no edge there (open: 1 at its start, 2 at its end, 3 at both).
  const IRON_DRY = 0.92, IRON_WET = 0.65, COURSE_DRY = 1.03, COURSE_WET = 1.25;
  const IRI = { tunnel: [2, 0], bridge: [2, 0], touge: [2.2, 3.8], town: [3, 3], dock: [3, 3], causeway: [2, 2], dressed: [3, 3], pale: [3, 3.4], lane: [3.5, 4] };
  const felt = memo((i) => {
    if (dirtW(i) > 0.1 || dirtW(i + 1) > 0.1) return track?.felt(i) ?? null; // (dirt.js)
    const L = length(i), [r0, r1] = IRI[L.kind], things = [], net = [0, 0, 0, 0], put = (s0, s1, o0, o1, h, o) => things.push({ s0, s1, o0: Math.min(o0, o1), o1: Math.max(o0, o1), h, ...o });
    for (const sd of [1, -1]) for (const t of [0, 1]) if (!L.sealed && worn(i, sd, t) > NET) net[(sd > 0 ? 2 : 0) + t] = 1;
    // a bridge's joint: its approach has sunk a little, and the comb stands proud
    const joint = (n) => !same(n - 1, n) && (length(n).kind === 'bridge' || length(n - 1).kind === 'bridge'), sunk = (n) => 0.005 + 0.01 * hash(cF, n, 77);
    if (joint(i)) { put(0, 0.99, -4.5, 4.5, 0.004, { open: 0 }); put(0.42, 0.57, -4.5, 4.5, 0.004, { dry: IRON_DRY, wet: IRON_WET }); }
    if (joint(i + 1)) put(1, 2, -4.5, 4.5, -sunk(i + 1), { slope: true });
    const p = patchOf(Math.floor(i / GAP));
    if (p && i >= p.a && i < p.b) put(0, DS, p.sd * COLS[p.c0], p.sd * COLS[p.c1], p.trench ? -0.008 : p.f < 1 ? 0.004 : -0.006, { open: (i > p.a ? 1 : 0) + (i + 1 < p.b ? 2 : 0), ...(p.trench || p.f > 1 ? {} : { dry: 1, wet: 1 }) });
    const g = grip(i);
    if (g?.red) put(0, DS, 0, g.red * 4, 0.002, { open: 3, dry: COURSE_DRY, wet: COURSE_WET });
    if (g?.bar) for (const sd of [1, -1]) put(0.5, 1.44, sd * 0.2, sd * 3.98, 0.004, { dry: COURSE_DRY, wet: COURSE_WET });
    const c = cover(Math.floor(i / 17));
    if (c && c.i === i) put(1 - 0.36, 1 + 0.36, c.o - 0.36, c.o + 0.36, -0.004 - 0.008 * hash(cM, i, 9), { round: true, dry: IRON_DRY, wet: IRON_WET });
    if (drain(i)) put(0.15, 0.6, -4.5, 4.5, -0.006, { dry: IRON_DRY, wet: IRON_WET });
    for (const sd of [1, -1]) if (hole(i, sd)) { const open = hash(cH, i, sd + 5) < 0.3, R = open ? 0.2 + 0.12 * hash(cH, i, 9) : 0.32 + 0.3 * hash(cH, i, 9), o = sd * (open ? 3.7 : 3.25); put(1 - R * 1.2, 1 + R * 1.2, o - R, o + R, open ? -0.04 : 0.004, { round: true }); }
    return { iri: r0 + r1 * L.age, worn: 1 - 0.02 * L.age, net, things };
  });
  return { felt, build, lay, length, grip, shade, marks, drain, breaks: (d) => { track = d; }, verges: (f) => { gutterAt = f; } };
}
