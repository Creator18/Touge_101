import * as THREE from 'three';
import { autumn, straw } from './coast.js';
import { Cache } from './memory.js';

// A forest track (林道; upgrade item 20, design/zones/dirt-track.md): two pale wheel tracks wandering over darker gravel, a
// ragged edge of leaves and turf, and broken heaps of graded earth along it; at either end the asphalt breaks up into it.
//
//   const dirt = createDirt({ … });
//   dirt.on(i)                      does this draw the road from sample i to the next? (asphalt.js then leaves it)
//   dirt.gone(s, off)               is the asphalt gone there? (paint.js)
//   dirt.under(s, d, W)            what lies d m from the middle at s (samples), as shares: W = [packed, gravel, turf, earth, asphalt], and W[5] how much of it is a rut's puddle
//   dirt.felt(i)                    how rough it is (rough.js)
//   dirt.dust(i)                    0..1: dirt carried out on to clean asphalt
//   dirt.build(i0, i1, sheet, land) the road (a Sheet: its own mesh) and the heaps beside it
//   dirt.own(i, side), ground(i, side, o)   the land's strips from the road out to 2.4 m are this file's; their height
//   dirt.detail(i0, i1)             close to: stones, tufts, leaves → { pos, rgb } or null
//   dirt.marks(i0, i1)              what is where
//
// The car stands on y = 0 and shadows and tyre marks lie at 0.03: nothing here is above 0.026 inside the barrier (0.4 m out)
// but thin grass. Relief goes down, and shows by colour. All from hash(), no rand().

const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x)), mix = (a, b, t) => a + (b - a) * t, smooth = (t) => { t = clamp(t); return t * t * (3 - 2 * t); };
const Y = 0.02, ON = 0.025, OUT = 2.4;
const KINDS = { // tracks: how wide, how deep; where the turf begins; colours [dark, light] of track, bed, middle, edge
  gravel: { w: 0.86, deep: 0.004, turf: 3.85, track: [0xa58f72, 0xbfab8e], bed: [0x7c6950, 0x917c60], mid: [0x74685a, 0x8a7d69], edge: [0x5d4a33, 0x7a6243], green: 0.25 },
  grass:  { w: 0.72, deep: -0.008, turf: 3.05, track: [0xac987b, 0xc4b194], bed: [0x7a6a4e, 0x8c7a5a], mid: [0x51692f, 0x6a7c3e], edge: [0x4d652d, 0x657a3b], green: 1 },
  clay:   { w: 0.8, deep: -0.028, turf: 3.6, track: [0xa38465, 0xb8997a], bed: [0x7a5d44, 0x8c6d50], mid: [0x6f543c, 0x816347], edge: [0x54402c, 0x6e5435], green: 0.15 },
  washed: { w: 0.95, deep: -0.02, turf: 4.05, track: [0x9f9280, 0xb8ab97], bed: [0x766e62, 0x8d8577], mid: [0x7d7568, 0x989082], edge: [0x5f5240, 0x786a52], green: 0.2 },
};
const WALL = 0x54422f, LIP = 0x3d3c39, STONE = [0x8f8778, 0x7b7466, 0xa0978a, 0x857b69], CONC = [0x9a958a, 0x8b867b], IRON = 0x2e2c29, LEAF = [0x6b4a2e, 0x7a5433, 0x8f6538, 0x5a3f2a];
const EARTH = [0x5d4a35, 0x6f5840, 0x7b634a, 0x86704f], RAW = [0x8a6547, 0x9a7352, 0x7c5a3f], TOP = 0x3e2d1f, MOSS = [0x4e662e, 0x587034, 0x677b3d, 0x7e7348], BLADE = [0x7f9a45, 0x6f8a3d, 0x93a050, 0xa39a58];
const N = 18; // strips across: edge, bed, outer trace, bed, lip, wall, track, wall, middle, and back
const PART = ['edge', 'bed', 'trace', 'bed', 'lip', 'wall', 'track', 'inner', 'mid', 'mid', 'inner', 'track', 'wall', 'lip', 'bed', 'trace', 'bed', 'edge'];

// The road's own triangles, each corner with how much it is a wheel track (less snow lies there) and how deep in a rut's puddle.
export class Sheet {
  constructor() { this.p = []; this.c = []; this.k = []; }
  tri(A, B, C, col) { // corners: [x, y, z, track, pool]
    if ((B[2] - A[2]) * (C[0] - A[0]) - (B[0] - A[0]) * (C[2] - A[2]) < 0) [B, C] = [C, B];
    for (const q of [A, B, C]) { this.p.push(q[0], q[1], q[2]); this.c.push(col.r, col.g, col.b); this.k.push(q[3] ?? 0, q[4] ?? 0); }
  }
  wall(A, B, C, D, col) { for (const T of [[A, B, C], [A, C, D], [C, B, A], [D, C, A]]) for (const q of T) { this.p.push(q[0], q[1], q[2]); this.c.push(col.r, col.g, col.b); this.k.push(0, 0); } }
  geometry() {
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(this.p, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(this.c, 3));
    g.setAttribute('rut', new THREE.Float32BufferAttribute(this.k, 2)); g.computeVertexNormals(); return g;
  }
}

export function createDirt({ S, DS, HALF, MTN, VAL, section, landPt, pt, dirtW, asphalt, forest, plot, noise, hash, ch }) {
  const memo = (f, max = 20000) => { const m = new Cache(); return (k) => { let v = m.get(k); if (v === undefined) { if (m.size > max) m.clear(); m.set(k, v = f(k)); } return v; }; };
  const cK = ch('dirtKind'), cF = ch('dirtFacet'), cD = ch('dirtDrain'), cG = ch('dirtGully'), cH = ch('dirtHeap'), cS = ch('dirtStone'), cB = ch('dirtBits');
  const on = memo((i) => dirtW(i) > 0 || dirtW(i + 1) > 0);
  const dw = (s) => { const i = Math.floor(s), f = s - i; return f < 1e-6 ? dirtW(i) : mix(dirtW(i), dirtW(i + 1), f); };
  const dust = memo((i) => { if (on(i)) return 1; for (let d = 1; d < 16; d++) if (on(i + d) || on(i - d)) return 1 - d / 16; return 0; });
  const col = (hex, k = 1) => new THREE.Color(hex).multiplyScalar(k);

  // ---- kinds, in runs of 90-200 m (a washed-out one short), eased into each other ----
  const STEP = 75, cut = memo((k) => k * STEP + Math.floor(hash(cK, k) * 34));
  const runOf = (s) => { let k = Math.floor(s / STEP); if (s < cut(k)) k--; return k; };
  const kindOf = memo((k) => { const r = hash(cK, k, 1), v = r < 0.5 ? 'gravel' : r < 0.8 ? 'grass' : 'clay'; return k > -1e9 && r < 0.5 && hash(cK, k, 2) < 0.35 ? 'washed' : v; });
  const kindAt = (s) => { const k = runOf(s), n = kindOf(k); return n === 'washed' && s > cut(k) + 26 ? 'gravel' : n; };
  const HEXES = ['track', 'bed', 'mid', 'edge'], look = memo((s2) => { // (s2: half samples)
    const s = s2 / 2, W = { gravel: 0, grass: 0, clay: 0, washed: 0 }, d = smooth((dw(s) - 0.35) / 0.65);
    for (let q = -4; q <= 4; q++) W[kindAt(s + q * 1.2)] += d / 9;
    W.gravel += 1 - d;
    const L = { w: 0, deep: 0, turf: 0, green: 0, W }; for (const p of HEXES) L[p] = [col(0), col(0)];
    for (const n in W) if (W[n] > 0) { const K = KINDS[n], w = W[n]; for (const p of ['w', 'deep', 'turf', 'green']) L[p] += K[p] * w; for (const p of HEXES) for (const e of [0, 1]) L[p][e].add(col(K[p][e], w)); }
    return L;
  });

  // ---- the line the wheels take: it wanders, and cuts the bends ----
  const line = memo((s2) => {
    const s = s2 / 2; let k = 0; for (let q = -6; q <= 6; q += 2) k += S(Math.round(s) + q).k / 7;
    return (0.75 * noise('dirtLine', s, 23) + clamp(k * 26, -0.85, 0.85)) * smooth(dw(s) * 1.6);
  });
  const G = 0.78; // half the width between a car's wheels
  const turf = (s, sd) => clamp(look(Math.round(s * 2)).turf + 0.5 * noise(`dirtTurf${sd}`, s, 9) + 0.3 * noise(`dirtTurfB${sd}`, s, 2.2) + 0.62 * (hash(cF, Math.round(s * 2), sd + 60) - 0.5), 2.7, 4.38);

  // The sheet's corners across at s (whole or half samples): [off, y, track, pool].
  const across = memo((s2) => {
    const s = s2 / 2, L = look(s2), c = line(s2), out = [], late = 1 - smooth((dw(s) - 0.6) / 0.4), j = (n, a) => a * (hash(cF, s2, n) - 0.5);
    for (const sd of [-1, 1]) {
      const w = (L.w * (1 + 0.2 * noise(`dirtW${sd}`, s, 8))) / 2, m = c * sd + G, floor = (y) => y - 0.012 * late, wet = noise(`dirtPool${sd}`, s, 2.6) + 0.3 * noise('dirtPools', s, 30) + (L.deep < -0.01 ? 0.12 : -0.05);
      const T = turf(s, sd), a = m + w, tr = clamp(m + 1.32 + 0.35 * noise(`dirtTrace${sd}`, s, 16), a + 0.35, 9), far = T > tr + 0.55 ? 1 : 0;
      const t0 = far ? tr - 0.24 : mix(a, T, 0.45), t1 = far ? tr + 0.24 : mix(a, T, 0.62), y = floor(L.deep), pool = clamp(0.5 + (wet - 0.36) * 1.5);
      const P = [[HALF, 0.015, 0, 0], [Math.min(T, HALF - 0.1), 0.02, 0, 0], [t1 + j(1 + sd, 0.3), 0.016, 0.2 * far, 0], [t0 + j(4 + sd, 0.26), 0.016, 0.2 * far, 0], [mix(a, t0, 0.5) + j(7 + sd, 0.1), 0.021, 0, 0], [a + 0.05 + j(10 + sd, 0.2), 0.02, 0, 0], [a - 0.08 + j(24 + sd, 0.13), y, 1, pool], [m - w + 0.08 + j(27 + sd, 0.13), y, 1, pool], [m - w - 0.04 + j(13 + sd, 0.18), 0.02, 0, 0]];
      for (let n = 1; n < P.length; n++) P[n][0] = Math.min(P[n][0], P[n - 1][0] - 0.05); // (never crossing: a fold would show the sea through it)
      out.push(P.map(([o, h, t, p]) => [sd * o, h - (o < HALF ? 0.008 * late : 0), t, p]));
    }
    const e0 = out[0].at(-1)[0], e1 = out[1].at(-1)[0], mid = [mix(e0, e1, 0.5 + j(20, 0.3)), 0.021 - 0.008 * late, 0, 0];
    return [...out[0], mid, ...out[1].reverse()];
  });
  // Where the asphalt has gone: over 0. The edges go first, the crown between the wheels last; pieces longer than wide.
  const lost = (s, c, off) => { const d = dw(s), k = 0.12 + 3.2 * d * (1 - d); return (d - 0.42) * 2.4 + k * (0.75 * noise(`plate${c >> 1}`, s, 2.1) + 0.55 * noise(`plateB${c >> 2}`, s, 4.5) + 0.5 * (hash(cF, Math.round(s * 2), c + 130) - 0.5) + 0.5 * (off / HALF) ** 2 - 0.2); };
  const gone = (s, off) => { const i = Math.floor(s); if (!on(i)) return false; const A = across(Math.round(s * 2)); let c = 0; while (c < N - 1 && A[c + 1][0] < off) c++; return lost(s, c, off) > -0.12 || lost(s, c + 1, off) > -0.12; };

  // What a tyre stands on there: three strips across its tread, each on what is drawn under it. The wheel tracks are packed
  // hard, the old traces half so, and the rest of it is what the wheels have thrown out of them.
  const BED = { track: 1, wall: 1, inner: 0.6, lip: 0.6, trace: 0.6, bed: 0.3, mid: 0, edge: 0 };
  function under(s, d, W) {
    const s2 = Math.round(s * 2), A = across(s2), L = look(s2), part = dw(s) < 0.999; W.fill(0);
    for (const o of [d - 0.08, d, d + 0.08]) {
      let c = 0; while (c < N - 1 && A[c + 1][0] < o) c++;
      if (part && !gone(s2 / 2, o)) { W[4] += 1 / 3; continue; }
      const v = mix(A[c][3], A[c + 1][3], clamp((o - A[c][0]) / Math.max(1e-6, A[c + 1][0] - A[c][0]))); W[5] += smooth((v - 0.5) / 0.06) / 3;
      const k = BED[PART[c]], green = PART[c] === 'edge' ? 0.5 + 0.5 * L.W.grass : PART[c] === 'mid' ? L.W.grass : 0;
      W[0] += k / 3; W[2] += ((1 - k) * green) / 3; W[PART[c] === 'edge' ? 3 : 1] += ((1 - k) * (1 - green)) / 3;
    }
    return W;
  }
  // Rough as unmade roads are (IRI 9-12), the washed ones most; and on loose gravel, on the way into a bend where every
  // car brakes, the washboard: waves 0.7 m long.
  const felt = memo((i) => {
    const L = look(i * 2), d = Math.min(dw(i), dw(i + 1)); let bend = 0; for (let q = 4; q <= 20; q += 4) bend = Math.max(bend, Math.abs(S(i + q).k));
    return { iri: mix(5, 9 + 1.5 * L.W.gravel + 3 * L.W.washed, d), worn: 1, net: [0, 0, 0, 0], things: [], wash: 0.006 * d * (L.W.gravel + 1.4 * L.W.washed) * smooth((bend - 0.012) / 0.012) };
  });

  const at = (s, off, y, t = 0, p = 0) => { const i = Math.floor(s + 1e-7), f = s - i, a = pt(i, off, y); if (f < 1e-6) return [a[0], y, a[2], t, p]; const b = pt(i + 1, off, y); return [mix(a[0], b[0], f), y, mix(a[2], b[2], f), t, p]; };
  // Anything green: straw in autumn, or a drift of red leaves. (Last of all: scaling a colour after this changes its hue.)
  const turned = (c, red = false) => (c.g > Math.max(c.r, c.b) + 0.008 ? autumn(c, red ? 0.7 : 0.97) : c);
  const step5 = (v) => Math.round(clamp(v * 0.5 + 0.5) * 4) / 4;
  // A facet's colour: by what part it is, drifting slowly along the road.
  function tint(part, s, c, h) {
    const L = look(Math.floor(s * 2)), sd = c < N / 2 ? -1 : 1, slow = noise(`dirtTone${c >> 1}`, s, 5), v = 0.985 + 0.03 * hash(cF, Math.round(s * 2), c * 2 + h + 40), P = (n, t) => L[n][0].clone().lerp(L[n][1], t);
    let q;
    const spot = noise(`dirtSpot${c}`, s, 1.3) + 0.5 * noise(`dirtSpotB${c >> 2}`, s, 3.5) + 0.5 * (hash(cF, Math.round(s * 2), c * 2 + h) - 0.5); // (clumps a metre or two long)
    if (part === 'track') { q = P('track', step5(slow + 0.25)); const f = noise(`dirtFade${sd}`, s, 9) + 0.35 * spot; if (f > 0.42) q.lerp(P('bed', 0.8), 0.5); }
    else if (part === 'trace') q = P('bed', 0.6).lerp(P('track', 0.4), clamp(0.35 + 0.7 * noise(`dirtFaint${sd}`, s, 20), 0, 0.75));
    else if (part === 'wall') q = P('bed', 0).lerp(col(WALL), L.deep < -0.015 ? 0.85 : 0.45);
    else if (part === 'inner') q = P('mid', 0.1).lerp(col(WALL), L.deep < -0.015 ? 0.6 : 0.2);
    else if (part === 'mid') { q = P('mid', step5(noise('dirtMid', s, 4.5) + 0.6 * spot)); if (spot > 0.5) q.lerp(col(LEAF[0]), 0.45); if (L.green > 0.3) q = q.lerp(straw(q.clone()), L.green); }
    else if (part === 'edge') { const g = noise(`dirtMoss${sd}`, s, 6) + L.green - 0.35 + 0.6 * spot; q = g > 0.1 ? straw(col(MOSS[Math.floor(hash(cF, Math.floor(s / 2), sd + 80) * 4)])) : spot > 0.35 ? col(LEAF[0]) : P('edge', step5(noise(`dirtEdge${sd}`, s, 4))); }
    else { q = P('bed', step5(slow)); if (spot > 0.45) q.lerp(P('edge', 0.7), 0.55); else if (spot < -0.5) q.lerp(P('mid', 0.9), 0.6); }
    return turned(q.multiplyScalar(v), spot > 0.62);
  }

  function sheetCell(T, i) {
    const busy = dirtW(i) < 1 || dirtW(i + 1) < 1, rows = 2;
    for (let r = 0; r < rows; r++) {
      const s0 = i + r / rows, s1 = i + (r + 1) / rows, A = across(s0 * 2), B = across(s1 * 2);
      for (let c = 0; c < N; c++) {
        const V = (s, P, n) => ({ s, o: P[n][0], v: at(s, ...P[n]), n });
        const a = V(s0, A, c), b = V(s0, A, c + 1), d = V(s1, B, c), e = V(s1, B, c + 1), F = hash(cF, i * 2 + r, c + 100) < 0.5 ? [[a, b, e], [a, e, d]] : [[a, b, d], [b, e, d]];
        F.forEach((t, h) => {
          const mine = tint(PART[c], s0 + 0.01, c, h);
          if (!busy) return T.tri(t[0].v, t[1].v, t[2].v, mine);
          // (where the asphalt is breaking up: this facet cut along its broken edge)
          const g = t.map((q) => lost(q.s, q.n, q.o)); if (g.every((x) => x > 0)) return T.tri(t[0].v, t[1].v, t[2].v, mine);
          const off = (t[0].o + t[1].o + t[2].o) / 3, tar = asphalt.shade(i, off).lerp(col(0x9d8b70), clamp(0.12 + 0.3 * dw(s0) + (PART[c] === 'track' || PART[c] === 'mid' ? 0.12 : 0))), up = (q) => at(q.s, q.o, Y);
          if (g.every((x) => x <= 0)) return T.tri(up(t[0]), up(t[1]), up(t[2]), tar);
          const D = [], K = [], E = [];
          t.forEach((q, n) => {
            const m = (n + 1) % 3; if (g[n] > 0) D.push(q.v); else K.push(up(q));
            if (g[n] > 0 !== g[m] > 0) { const f = g[n] / (g[n] - g[m]), w = t[m], hi = [mix(q.v[0], w.v[0], f), Y, mix(q.v[2], w.v[2], f)], lo = [hi[0], Math.min(Y, mix(q.v[1], w.v[1], f)), hi[2], mix(q.v[3], w.v[3], f), mix(q.v[4], w.v[4], f)]; D.push(lo); K.push(hi); E.push([hi, lo]); }
          });
          for (let n = 1; n + 1 < D.length; n++) T.tri(D[0], D[n], D[n + 1], mine);
          for (let n = 1; n + 1 < K.length; n++) T.tri(K[0], K[n], K[n + 1], tar);
          if (E.length === 2) { // its broken edge: a dark line on the dirt at its foot, seen from any side
            T.wall(E[0][0], E[1][0], E[1][1], E[0][1], col(LIP));
            const cx = D.reduce((x, q) => x + q[0] / D.length, 0), cz = D.reduce((x, q) => x + q[2] / D.length, 0), inw = ([, lo]) => { const dx = cx - lo[0], dz = cz - lo[2], l = Math.hypot(dx, dz) || 1, f = Math.min(0.09, l * 0.8); return [lo[0] + (dx / l) * f, Y + 0.002, lo[2] + (dz / l) * f]; };
            const P = [E[0][0], E[1][0], inw(E[1]), inw(E[0])].map((q) => [q[0], Y + 0.002, q[2]]); T.tri(P[0], P[1], P[2], col(LIP)); T.tri(P[0], P[2], P[3], col(LIP));
          }
        });
      }
    }
  }

  // ---- what lies on it, flat ----
  const strip = (T, P, c, part = null) => { // through P [[s, off, width], …]
    const E = P.map(([s, o, w], n) => { const a = P[Math.max(0, n - 1)], b = P[Math.min(P.length - 1, n + 1)], ds = (b[0] - a[0]) * DS, dq = b[1] - a[1], l = Math.hypot(ds, dq) || 1; return [at(s - (dq / l) * w / 2 / DS, o + (ds / l) * w / 2, ON), at(s + (dq / l) * w / 2 / DS, o - (ds / l) * w / 2, ON)]; });
    for (let n = 0; n + 1 < E.length; n++) { const q = part ? part(n) : c; if (q) { T.tri(E[n][0], E[n + 1][0], E[n + 1][1], q); T.tri(E[n][0], E[n + 1][1], E[n][1], q); } }
  };
  const slab = (T, s, o, r, key, c, long = 1.4) => { const n = 5 + Math.floor(hash(cS, key, 1) * 2), t0 = hash(cS, key, 2) * 6.28, Q = []; for (let k = 0; k < n; k++) { const a = t0 + (k / n) * 6.28, l = r * (0.72 + 0.5 * hash(cS, key, 10 + k)); Q.push(at(s + (Math.sin(a) * l * long) / DS, o + Math.cos(a) * l, ON)); } for (let k = 1; k + 1 < n; k++) T.tri(Q[0], Q[k], Q[k + 1], c.clone().multiplyScalar(0.94 + 0.1 * hash(cS, key, 30 + k))); };
  const full = (i) => dirtW(i - 3) >= 1 && dirtW(i + 3) >= 1;
  const drain = memo((k) => { const i = k * 44 + Math.floor(hash(cD, k) * 24); return full(i) ? { i, wood: hash(cD, k, 1) < 0.35, dir: hash(cD, k, 2) < 0.5 ? 1 : -1, buried: hash(cD, k, 3) } : null; });
  const gully = memo((k) => { const i = cut(k) + 2; return kindOf(k) === 'washed' && full(i) && full(i + 24) ? { i } : null; });

  function flats(T, i) {
    const g = gully(runOf(i)); let d = drain(Math.floor(i / 44)); if (d && g && d.i > g.i - 3 && d.i < g.i + 25) d = null;
    if (d && d.i === i) {
      const X = [-4.4, -3.6, -2.7, -1.8, -0.9, 0, 0.9, 1.8, 2.7, 3.6, 4.4], sk = d.wood ? 0.42 * d.dir : 0, S0 = (o) => i + 1 + (sk * o) / DS, hid = (n) => hash(cD, i, n + 10) < (Math.abs(X[n]) > 2.6 ? 0.2 + 0.5 * d.buried : 0.18 * d.buried);
      const band = (ds, w, c, skip) => strip(T, X.map((o) => [S0(o) + ds / DS, o, w * (sk ? 0.9 : 1)]), null, (n) => (skip && hid(n) ? null : c(n)));
      if (d.wood) { band(-0.16, 0.16, (n) => col(0x7d674a, 0.92 + 0.14 * hash(cD, i, n)), true); band(0, 0.16, () => col(IRON), true); band(0.16, 0.16, (n) => col(0x86704f, 0.92 + 0.14 * hash(cD, i, n + 40)), true); }
      else {
        for (const e of [-1, 1]) band(e * 0.29, 0.26, (n) => col(CONC[n & 1], 0.94 + 0.1 * hash(cD, i, n + (e > 0 ? 60 : 80))), true);
        for (let n = 0; n < 7; n++) band(-0.135 + n * 0.045, 0.045, () => col(n & 1 ? 0x5f5b54 : IRON)); // (the slot and its bars)
      }
    }
    // a gully the rain has cut, slantwise from the hill to the valley, a fan of washed gravel at its low end
    if (g && i === g.i) {
      for (const [from, to, o0, o1] of [[0, 9, 4.2, 0.6], [6, 15, 2.4, -2.2], [13, 22, 0.4, -4.2]]) {
        const P = []; for (let n = from; n <= to; n += 0.5) { const f = (n - from) / (to - from); P.push([i + n, MTN * mix(o0, o1, f) + 0.5 * (hash(cG, i, n * 2 + from) - 0.5), n === from || n === to ? 0.02 : (0.08 + 0.42 * hash(cG, i, n * 2 + 90 + from)) * Math.sin(Math.PI * f) ** 0.5]); }
        strip(T, P, col(0x54473a));
      }
    }
    const L = look(i * 2);
    if (!full(i) || (d && Math.abs(d.i - i) < 2)) return;
    const c = line(i * 2);
    const free = (o, r) => Math.abs(Math.abs(o - c) - G) > L.w / 2 + r; // (clear of the wheels)
    if (L.W.washed > 0.5) for (let n = 0; n < 3; n++) { const o = (hash(cS, i, n) - 0.5) * 7.6, r = 0.12 + 0.3 * hash(cS, i, n + 5) ** 2; if (!(g && i >= g.i - 1 && i <= g.i + 23)) slab(T, i + 0.2 + 0.3 * n, o, r, i * 9 + n, col(STONE[n % 4], 0.9)); }
    else if (hash(cS, i, 7) < 0.3 && !(L.W.clay > 0.6 && hash(cS, i, 12) < 0.09)) { const o = (hash(cS, i, 8) - 0.5) * 7.4; if (free(o, 0.12)) slab(T, i + 0.5, o, 0.07 + 0.09 * hash(cS, i, 9), i * 9, col(STONE[i & 3], 0.86), 1); }
    if (L.W.clay > 0.6 && hash(cS, i, 12) < 0.09) { // roots across it, worn bare
      for (let q = 0; q < 2; q++) { const o0 = MTN * 4.4, P = []; for (let n = 0; n <= 7; n++) P.push([i + 0.3 + q * 0.32 + 0.1 * n * (hash(cS, i, 13) - 0.5) + 0.12 * (hash(cS, i, 20 + n + q * 9) - 0.5), o0 - MTN * n * (0.62 - q * 0.16), 0.11 * (1 - n / 7.5)]); strip(T, P, col(0x5e4833)); }
    }
  }

  // ---- the heaps beside it ----
  const own = (i, side) => forest(i) && forest(i + 1) && section(i, side)[4][2] === 'dirt' && section(i + 1, side)[4][2] === 'dirt';
  const plain = (i, side, o) => { const q = section(i, side); if (o <= q[0][0] - HALF) return mix(0.015, q[0][1], clamp(o / (q[0][0] - HALF))); for (let k = 1; k < q.length; k++) if (o <= q[k][0] - HALF) return mix(q[k - 1][1], q[k][1], (o + HALF - q[k - 1][0]) / (q[k][0] - q[k - 1][0])); return 0; };
  const heapKind = (i, side) => { // in lengths of 15-50 m
    const L = 13, off = side === VAL ? 0 : 6, k = Math.floor((i + off + 4 * noise(`heapRun${side}`, i, 15)) / L), r = hash(cH, k, side === VAL ? 1 : 2);
    return dirtW(i) < 0.4 ? 'turf' : side === MTN ? (r < 0.4 ? 'cut' : r < 0.72 ? 'heap' : 'turf') : r < 0.55 ? 'heap' : 'turf';
  };
  // Its outline at sample i: [o, y] from the road's edge to 2.4 m out. At its ends and at a house's drive, the land's own.
  const outline = memo((k2) => {
    const side = k2 & 1 ? VAL : MTN, i = k2 >> 1, r = (n) => hash(cH, k2, n), base = section(i, side)[5], wild = own(i - 1, side) && own(i, side) && !plot(i, side);
    if (!wild) return { kind: 'plain', P: [0, 0.2, 0.45, 0.68, 0.88, 1.15, 1.7, OUT].map((o) => [o, o === OUT ? base[1] : plain(i, side, o)]) };
    const kind = heapKind(i, side), size = clamp(0.5 + 0.55 * noise(`heapSize${side}`, i, 5) + 0.7 * (r(20) - 0.5)), few = dirtW(i) < 0.4 ? 0.6 : 1;
    if (kind === 'cut') { const H = (0.62 + 0.26 * size) * (0.94 + 0.12 * r(1)); return { kind, P: [[0, 0.015], [0.22 + 0.1 * r(2), 0.02], [0.46 + 0.07 * r(3), 0.06 + 0.05 * r(4)], [0.6 + 0.06 * r(5), H * 0.5], [0.76 + 0.1 * r(6), H * 0.86], [0.9 + 0.16 * r(7), H], [1.6 + 0.2 * r(8), H * 0.86], [OUT, base[1]]] }; }
    if (kind === 'heap') { const H = mix(0.33, 0.92, size ** 1.4), c = 0.98 + 0.55 * r(2); return { kind, P: [[0, 0.015], [0.1 + 0.24 * r(3), 0.02], [0.4 + 0.12 * r(4), 0.05 + 0.1 * r(5)], [0.56 + 0.16 * r(6), 0.16 + 0.2 * r(7)], [0.84, Math.max(0.31, H * (0.72 + 0.2 * r(8)))], [c, Math.max(0.33, H)], [c + 0.42 + 0.2 * r(9), H * (0.5 + 0.3 * r(10))], [OUT, base[1]]] }; }
    const H = mix(0.33, 0.6, size); return { kind, P: [[0, 0.015], [0.08 + 0.26 * r(2), 0.02], [0.4 + 0.12 * r(5), 0.08 * few + 0.03], [0.62, 0.19 + 0.05 * r(3)], [0.86, Math.max(0.3, H * 0.86)], [1.16 + 0.12 * r(4), H], [1.72, H * 0.82], [OUT, base[1]]] };
  }, 40000);
  const shape = (i, side) => outline(i * 2 + (side === VAL ? 1 : 0));
  const yOn = (P, o) => { for (let k = 1; k < P.length; k++) if (o <= P[k][0]) return mix(P[k - 1][1], P[k][1], (o - P[k - 1][0]) / (P[k][0] - P[k - 1][0])); return P.at(-1)[1]; };
  function ground(i, side, o) { const f = Math.floor(i), t = i - f, a = yOn(shape(f, side).P, o); return t < 1e-6 ? a : mix(a, yOn(shape(f + 1, side).P, o), t); }

  function heaps(i0, i1, land) {
    for (const side of [MTN, VAL]) for (let i = i0; i < i1; i++) {
      if (!own(i, side)) continue;
      const a = shape(i, side), b = shape(i + 1, side), sd = side === VAL ? 1 : 0, kind = a.kind === 'plain' ? 'turf' : a.kind, W = (P, n, j) => landPt(j, side, HALF + P[n][0], P[n][1]), eye = landPt(i, side, HALF - 3, 2.2), slow = noise(`heapTone${side}`, i, 4), up = [eye[0], 30, eye[2]];
      const lit = noise(`heapLeaf${side}`, i, 5), clay = look(i * 2).W.clay > 0.5;
      for (let n = 0; n < 7; n++) for (let h = 0; h < 2; h++) {
        const v = hash(cH, i * 2 + sd, 30 + n * 2 + h), k = 0.93 + 0.12 * v; let c;
        if (n < 2) { const g = noise(`dirtMoss${side === VAL ? 1 : -1}`, i, 6) + look(i * 2).green - 0.35; c = g > 0.1 ? straw(col(MOSS[Math.floor(hash(cF, Math.floor(i / 2), (side === VAL ? 1 : -1) + 80) * 4)])) : col(LEAF[lit > 0 ? 0 : 3]).lerp(col(EARTH[1]), 0.35); }
        else if (kind === 'cut') c = n === 2 ? col(RAW[2]).lerp(col(EARTH[1]), 0.4) : n === 3 ? col(RAW[Math.floor(clamp(slow * 0.5 + 0.5) * 1.99)]) : n === 4 ? col(TOP).lerp(col(EARTH[0]), 0.4 * v) : straw(col(MOSS[(i + n) % 3], 0.92));
        else if (kind === 'heap') c = n < 4 ? col(EARTH[Math.min(3, n - 2 + Math.floor(clamp(slow * 0.5 + 0.5) * 1.99))]).lerp(col(RAW[2]), clay ? 0.45 : 0) : n === 4 ? (noise(`heapCap${side}`, i, 3) > -0.1 ? straw(col(MOSS[Math.floor(v * 3)])) : col(EARTH[3])) : straw(col(MOSS[Math.floor(v * 2)], 0.88));
        else c = n === 2 ? col(EARTH[1]).lerp(straw(col(MOSS[0])), 0.4) : straw(col(MOSS[Math.floor((v * 0.4 + clamp(slow * 0.5 + 0.5) * 0.6) * 3.99)], n === 3 ? 0.9 : 1.04));
        if (n > 5 && lit > 0.1) c.lerp(col(LEAF[0]), 0.5);
        turned(c.multiplyScalar(k), n < 6 && v > 0.9);
        const p = W(a.P, n, i), q = W(a.P, n + 1, i), r = W(b.P, n + 1, i + 1), s = W(b.P, n, i + 1), ref = n > 1 && n < 5 ? eye : up;
        if ((i + n) & 1) h ? land.tri(p, r, s, c, ref) : land.tri(p, q, r, c, ref); else h ? land.tri(q, r, s, c, ref) : land.tri(p, q, s, c, ref);
      }
    }
  }

  function build(i0, i1, T, land) { for (let i = i0; i < i1; i++) if (on(i)) { sheetCell(T, i); flats(T, i); } heaps(i0, i1, land); }

  // ---- close to: stones, tufts, leaves ----
  function detail(i0, i1) {
    const pos = [], rgb = [], tri = (a, b, c, k) => { for (const p of [a, b, c]) { pos.push(p[0], p[1], p[2]); rgb.push(k.r, k.g, k.b); } };
    const spot = (s, side, o, y) => { const i = Math.floor(s), f = s - i, a = landPt(i, side, HALF + o, y), b = landPt(i + 1, side, HALF + o, y); return [mix(a[0], b[0], f), y, mix(a[2], b[2], f)]; };
    const rock = ([x, y, z], r, h, c) => { // five-sided, half buried, a slanting top
      const t0 = h(1) * 6.28, A = [], B = [], H = r * (0.34 + 0.34 * h(2)); for (let n = 0; n < 5; n++) { const a = t0 + n * 1.257, l = r * (0.8 + 0.4 * h(3 + n)), m = l * (0.6 + 0.25 * h(9 + n)); A.push([x + Math.cos(a) * l, y - r * 0.35, z + Math.sin(a) * l]); B.push([x + Math.cos(a) * m, y + H * (0.7 + 0.5 * h(15 + n)), z + Math.sin(a) * m]); }
      for (let n = 0; n < 5; n++) { const m = (n + 1) % 5, k = c.clone().multiplyScalar(0.72 + 0.1 * (n % 3)); tri(A[n], B[n], B[m], k); tri(A[n], B[m], A[m], k); }
      for (let n = 1; n < 4; n++) tri(B[0], B[n + 1], B[n], c);
    };
    const tuft = ([x, y, z], H, n, h, hue) => { const t0 = h(20) * 6.28; for (let b = 0; b < n; b++) { const a = t0 + (b * 6.283) / n + h(21 + b) - 0.5, c = Math.cos(a), s = Math.sin(a), l = H * (0.6 + 0.5 * h(30 + b)), w = 0.02 + 0.05 * l; tri([x - s * w, y - 0.04, z + c * w], [x + s * w, y - 0.04, z - c * w], [x + c * l * 0.55, y + l * 0.9, z + s * l * 0.55], straw(col(hue, b & 1 ? 0.86 : 1.06))); } };
    const leaf = ([x, y, z], r, h, c) => { const a = h(1) * 6.28, q = (t, l) => [x + Math.cos(a + t) * l, y + 0.012 * h(3 + Math.round(t)), z + Math.sin(a + t) * l]; tri(q(0, r), q(1.7, r * 0.55), q(3.14, r), c); tri(q(0, r), q(3.14, r), q(4.6, r * 0.55), c); };
    for (let i = i0; i < i1; i++) {
      for (const side of [MTN, VAL]) {
        if (!own(i, side)) continue;
        const sd = side === VAL ? 1 : 0, key = i * 2 + sd, k = shape(i, side).kind, dirty = dirtW(i), y = (s, o) => ground(s, side, o);
        const rough = noise(`rocks${side}`, i, 4), num = k === 'heap' ? 5 : k === 'cut' ? 3 : 1;
        // stones, gathered: at the toe of a heap, on its face, fallen from a cut
        if (k !== 'plain' && dirty > 0.2 && rough > 0.22) for (let n = 0; n < num * 1.7 * rough; n++) {
          const h = (q) => hash(cB, key, n * 40 + q), s = i + h(0), o = h(30) < 0.6 ? 0.46 + 0.16 * h(31) : 0.6 + 0.7 * h(31), r = 0.06 + 0.3 * h(32) ** 2.6;
          rock(spot(s, side, o, y(s, o)), r, h, col(STONE[Math.floor(h(33) * 4)], 0.88 + 0.14 * h(34)));
        }
        // turf's tufts: along its broken line on the road's edge (low: a car drives there), and over the heap
        const lush = noise(`dirtLush${side}`, i, 5) + look(i * 2).green * 0.6;
        for (let n = 0; n < 15; n++) {
          const h = (q) => hash(cB, key + 0.5, n * 60 + q), s = i + h(0), onRoad = n < 5; if (h(1) > (onRoad ? 0.25 : k === 'cut' ? 0.45 : 0.6) + 0.5 * lush) continue;
          if (onRoad) { if (dirty < 0.9) continue; const o = turf(Math.round(s * 2) / 2, side === VAL ? 1 : -1) - HALF + 0.55 * h(2) - 0.08; if (o < 0.15) tuft(spot(s, side, Math.min(0.1, o), 0.015), 0.07 + 0.05 * h(3), 4, h, BLADE[Math.floor(h(4) * 4)]); continue; }
          const o = (k === 'cut' ? 1 : 0.62) + 1.6 * h(2); if (k === 'heap' && o < 0.95) continue; if (plot(i, side)) continue;
          tuft(spot(s, side, o, y(s, o)), 0.2 + 0.42 * h(3) * clamp(o), 7, h, BLADE[Math.floor(h(4) * 4)]);
        }
        if (k !== 'plain' && hash(cB, key, 900) < 0.3 + 0.35 * lush) { // a fern leaning over it
          const h = (q) => hash(cB, key + 0.75, q), s = i + h(0), o = 1.05 + 0.6 * h(1), p = spot(s, side, o, y(s, o)), L = 0.5 + 0.4 * h(2), hue = [0x4a7539, 0x557f3f, 0x3f6b35][Math.floor(h(3) * 3)];
          for (let n = 0; n < 6; n++) { const t = h(4) * 6.28 + n * 1.047 + 0.4 * h(5 + n), c = Math.cos(t), z = Math.sin(t), w = 0.13, M = [p[0] + c * L * 0.5, p[1] + L * 0.5, p[2] + z * L * 0.5], T = [p[0] + c * L * 1.05, p[1] + L * 0.2, p[2] + z * L * 1.05]; for (const e of [-1, 1]) { const E = [M[0] - z * w * e, M[1] - 0.05, M[2] + c * w * e], q = col(hue, e > 0 ? 1.08 : 0.86); tri(p, M, E, q); tri(M, T, E, q); } }
        }
        if (k !== 'plain' && k !== 'turf' && dirty > 0.4 && hash(cB, key, 901) < 0.05) { const h = (q) => hash(cB, key + 0.8, q), o = 0.95 + 0.4 * h(30); rock(spot(i + h(0), side, o, y(i + h(0), o)), 0.34 + 0.2 * h(31), h, col(STONE[Math.floor(h(33) * 4)])); }
        // leaves blown against whatever stops them
        const drift = noise(`heapLeaf${side}`, i, 5) + 0.15;
        if (dirty > 0.3) for (let n = 0; n < 26 * drift; n++) { const h = (q) => hash(cB, key + 0.25, n * 10 + q), s = i + h(0), o = 0.7 - 1.7 * h(6) ** 1.7; leaf(spot(s, side, o, Math.max(0.026, y(s, Math.max(0, o)) + 0.012)), 0.06 + 0.08 * h(7), h, col(LEAF[Math.floor(h(8) * 4)], 1.15)); }
      }
      // …and down the middle, on the grass
      if (full(i) && look(i * 2).W.grass > 0.5 && noise('dirtMidGrass', i, 5) > -0.25) for (let n = 0; n < 7; n++) { const h = (q) => hash(cB, i, n * 60 + q + 7), s = i + h(0), o = line(Math.round(s * 2)) + (h(1) - 0.5) * 0.55, p = at(s, o, 0.02); tuft(p, 0.06 + 0.05 * h(2), 4, h, BLADE[Math.floor(h(4) * 4)]); }
    }
    return pos.length ? { pos, rgb } : null;
  }

  function marks(i0, i1) {
    const out = []; let was = '';
    for (let i = i0; i < i1; i++) {
      const k = dirtW(i) >= 1 ? kindAt(i) : on(i) ? 'breaking up' : ''; if (k !== was) { if (k) out.push({ kind: k, i }); was = k; }
      const d = drain(Math.floor(i / 44)); if (d && d.i === i) out.push({ kind: d.wood ? 'timber drain' : 'drain', i });
    }
    for (const side of [MTN, VAL]) { was = ''; for (let i = i0; i < i1; i++) { const k = own(i, side) ? shape(i, side).kind : ''; if (k !== was) { if (k) out.push({ kind: `heap ${k}`, side, i }); was = k; } } }
    return out;
  }
  return { on, gone, under, felt, dust, build, own, ground, detail, marks };
}
