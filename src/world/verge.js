import * as THREE from 'three';
import { Tris } from './track.js';
import { straw } from './coast.js';
import { createGutter } from './gutter.js';
import { Cache } from './memory.js';

// The road's edge (upgrade item 7, design/zones/verge.md): what lies between the edge line and the land.
//
//   const verge = createVerge({ ... })
//   verge.own(i, side)          → 0, or how many of the land's strips from the road out this draws from sample i to the next
//   verge.build(i0, i1, land)   the ground: an old kerb, a soft edge of earth and turf, or a concrete gutter (mizo)
//   verge.detail(i0, i1)        close to: joints, lids, gratings, litter, weeds → { pos, rgb } or null
//
// Three edges, in runs: 'kerb' (a low concrete kerb the guardrail stands in, dirt drifted against it), 'soft' (the
// asphalt's edge broken, gravel, then turf) and 'gutter' (at the foot of a cliff or a wooded bank).
// o: m out from the road's edge (HALF, or past a lay-by). The barrier is at o 0.85 (a gutter under a cliff: 1.05):
// nothing solid stands inside it. All from hash(), no rand().

const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x)), mix = (a, b, t) => a + (b - a) * t;
const OLD = [0x5a5b59, 0x646460, 0x6d6c66, 0x605f5a], DIRT = [0x7d6f56, 0x877960, 0x74674f], GRAVEL = [0x8d887c, 0x827c70, 0x97917f];
const CONC = [0xaaa699, 0xb4b0a4, 0x9f9b8e, 0x928f80], MOSSY = 0x7f8467, BED = [0x37362f, 0x3e3c34, 0x31302b], LITTER = [0x7a5c3a, 0x8f6c40, 0x67502f, 0x9a7a4a];
const BLADE = [0x8bb84f, 0x7fae4a, 0x6b9a49, 0x9dc25c], LEAF = [0x4a7539, 0x557f3f, 0x3f6b35], FLOWER = [0xf1ecd8, 0xe9c83f, 0xf1ecd8];
const KNEE = 1.5, KERB = [0.8, 1.17, 0.15]; // its face, its back, its top

export function createVerge({ DS, HALF, MTN, VAL, S, section, landPt, colour, isCliff, plain, gutter, soft, lidded, busy, drain, tunnel, noise, hash, ch }) {
  const edge = (i, side) => HALF + (side === VAL ? S(i).lay : 0);
  const kinds = new Cache();
  function kind(i, side) {
    const key = i * 2 + (side === VAL ? 1 : 0);
    let k = kinds.get(key);
    if (k !== undefined) return k;
    k = !plain(i, side) ? '' : isCliff(i, side) || gutter(i, side) ? 'gutter' : soft(i, side) || noise(`edgeKind${side}`, Math.floor(i / 12) * 12, 40) > 0.12 ? 'soft' : 'kerb';
    if (kinds.size > 20000) kinds.clear();
    kinds.set(key, k);
    return k;
  }
  // The cell from sample i to i + 1: both ends must be of a sort (a kerb may run on into a soft edge).
  const g = (k) => k === 'gutter';
  function own(i, side) {
    const a = kind(i, side), b = kind(i + 1, side);
    if (!a || !b || g(a) !== g(b) || isCliff(i, side) !== isCliff(i + 1, side)) return 0;
    return g(a) && isCliff(i, side) ? 5 : 6; // (rows: the first runs from the road to OFFS[0])
  }
  // What is there to drive on, at s (samples, whole or not) and o m from the edge (track.js SURFACES), as build() draws it.
  function surface(s, side, o) {
    const i = Math.floor(s + 1e-7), k = own(i, side) ? kind(i, side) : '';
    if (k === 'gutter' || !k) return '';
    if (o < mix(dirtAt(i, side), dirtAt(i + 1, side), s - i)) return 'shoulder';
    if (k === 'kerb') return o < KERB[0] ? 'earth' : o < KERB[1] ? 'kerb' : 'grass';
    return o > mix(turfAt(i, side), turfAt(i + 1, side), s - i) ? 'grass' : noise(`stony${side}`, i, 8) > 0.1 ? 'gravel' : 'earth';
  }
  const C = (hex, k = 1) => new THREE.Color(hex).multiplyScalar(k);
  const shade = (n, a, b, amt = 0.08) => 1 - amt / 2 + amt * hash(ch(n), a, b);
  const at = (i, side, o, y) => { // o m out, y up, at a sample or between two
    const f = Math.floor(i), t = i - f, a = landPt(f, side, edge(f, side) + o, y);
    if (t < 1e-6) return a;
    const b = landPt(f + 1, side, edge(f + 1, side) + o, y);
    return [mix(a[0], b[0], t), y, mix(a[2], b[2], t)];
  };
  // Where the dirt begins, where the turf does (o), at sample i.
  const dirtAt = (i, side) => clamp(0.5 + 0.38 * noise(`dirt${side}`, i, 5) + 0.3 * (hash(ch(`dirtJ${side}`), i) - 0.5), 0.12, 0.76);
  const turfAt = (i, side) => clamp(0.86 + 0.2 * noise(`turfIn${side}`, i, 3) + 0.24 * (hash(ch(`turfJ${side}`), i) - 0.5), 0.62, 1.12);
  const mound = (i, side) => 0.07 + 0.06 * noise(`mound${side}`, i, 5) + 0.04 * hash(ch(`moundJ${side}`), i);
  const far = (i, side) => section(i, side)[5], farO = (i, side) => far(i, side)[0] - edge(i, side);
  // At the first and last sample of a run the ground is the land's own, so it meets what comes next.
  const last = (i, side) => !own(i - 1, side) || !own(i, side);
  const plainY = (i, side) => { const a = section(i, side)[4], b = far(i, side), f = (KNEE + edge(i, side) - a[0]) / (b[0] - a[0]); return mix(a[1], b[1], f); };
  // The turf's height at o past the edge's own pieces: from its inner edge to a knee, to the land's next row. One rule
  // for kerb and soft edge, so one runs into the other without a crack.
  function ground(i, side, o) {
    const f = Math.floor(i), t = i - f, h = (q) => {
      const y1 = far(q, side)[1], oo = farO(q, side), k = kind(q, side), m = mound(q, side);
      const knee = last(q, side) ? plainY(q, side) : k === 'gutter' ? plainY(q, side) + m : m + 0.05;
      const P = [k === 'gutter' ? [1.15, 0.05] : [turfAt(q, side), last(q, side) ? 0.018 : 0.045], [KNEE, knee], [oo, y1]];
      if (o <= P[0][0]) return P[0][1];
      for (let n = 1; n < 3; n++) if (o <= P[n][0]) return mix(P[n - 1][1], P[n][1], (o - P[n - 1][0]) / (P[n][0] - P[n - 1][0]));
      return y1;
    };
    return t < 1e-6 ? h(f) : mix(h(f), h(f + 1), t);
  }

  // The gutters (gutter.js).
  const trough = createGutter({ at, isCliff, last, lidded, drain: (i) => drain(i), tunnel, noise, hash, ch, on: (i, side) => own(i, side) > 0 && kind(i, side) === 'gutter',
    plot: (i, side) => busy(i, side, 1.3) || (side === VAL && S(i).lay > 0 !== S(i + 5).lay > 0), tint: (i, side, n) => straw(colour(i + 0.5, 6 + n + 4 * noise(`tt${side}`, i, 7)).multiplyScalar(0.8)) });

  function build(i0, i1, land) {
    for (const side of [MTN, VAL]) for (let i = i0; i < i1; i++) {
      const rows = own(i, side);
      if (!rows) continue;
      const j = i + 1, s = side === VAL ? 1 : 0, eye = at(i, side, -2, 3), h = (n, q = 0) => hash(ch(n), i * 2 + s, q);
      // a strip between two lines, each a pair [o, y] at i and at j
      const strip = (a, b, c, ref) => land.quad(at(i, side, ...a[0]), at(i, side, ...b[0]), at(j, side, ...b[1]), at(j, side, ...a[1]), c, ref);
      const two = (o, y) => [[o, y], [o, y]], rim = two(0, 0.015), run = Math.floor((i + 3 * noise(`patch${side}`, i, 9)) / 4);
      const old = C(OLD[Math.floor(hash(ch(`old${side}`), run) * 4)], shade('oldTone', i, s, 0.05));
      const turf = (o) => colour(i + 0.5, o + 4 * noise(`tt${side}`, i, 7));
      const outer = [[farO(i, side), far(i, side)[1]], [farO(j, side), far(j, side)[1]]];
      const line = (o) => [[o, ground(i, side, o)], [o, ground(j, side, o)]];
      if (kind(i, side) === 'gutter') {
        trough.build(i, side, land); // (gutter.js)
        if (rows > 5) { const m = line(KNEE); strip(two(1.15, 0.05), m, straw(turf(6).multiplyScalar(0.8))); strip(m, outer, straw(turf(9).multiplyScalar(0.68))); }
        continue;
      }
      const d = [[dirtAt(i, side), 0.02], [dirtAt(j, side), 0.02]], dirt = C(DIRT[Math.floor(hash(ch(`dirtHue${side}`), i >> 2) * 3)], shade('dirtTone', i, s));
      strip(rim, d, old);
      if (kind(i, side) === 'kerb') {
        const [f, b, t] = KERB, piece = C(h('kerbStain') < 0.12 ? MOSSY : CONC[Math.floor(hash(ch(`kerb${side}`), i >> 1) * 4)], shade('kerbTone', i, s)), m = line(KNEE), back = [[b, ground(i, side, b)], [b, ground(j, side, b)]];
        const foot = [i, j].map((q, n) => { const y = 0.05; if (kind(q, side) === 'kerb') return [f, y]; const e = turfAt(q, side); return [f, e < f ? ground(q, side, f) : mix(0.02, ground(q, side, 0), (f - d[n][0]) / (e - d[n][0]))]; }); // (where a soft edge follows: on its line)
        strip(d, foot, dirt);
        strip(foot, two(f + 0.025, t), piece.clone().multiplyScalar(0.9), eye);
        strip(two(f + 0.025, t), two(b, t), piece);
        strip(two(b, t), back, piece.clone().multiplyScalar(0.8), at(i, side, 3, 1));
        for (const [e, o] of [[i, i - 1], [j, j]]) if (!own(o, side) || kind(o, side) !== 'kerb') land.quad(at(e, side, f, -0.05), at(e, side, f + 0.025, t), at(e, side, b, t), at(e, side, b, -0.05), piece, at(e === i ? i - 1 : j + 1, side, 1, 0.1)); // its end
        strip(back, m, turf(3)); strip(m, outer, turf(5));
      } else {
        const e = [i, j].map((q) => [turfAt(q, side), ground(q, side, 0)]), m = line(KNEE), stony = noise(`stony${side}`, i, 8) > 0.1;
        strip(d, e, stony ? C(GRAVEL[Math.floor(h('gravel') * 3)], shade('dirtTone', i, s)) : dirt);
        strip(e, m, turf(3)); strip(m, outer, turf(5));
      }
    }
  }

  function detail(i0, i1) {
    const tris = new Tris(), pos = tris.p, rgb = tris.c;
    const both = (a, b, c, k) => { for (const p of [a, b, c]) { pos.push(p[0], p[1], p[2]); rgb.push(k.r, k.g, k.b); } }; // (seen from both sides: weedMat)
    // Blades of grass from one foot; long ones bend over at the tip.
    function grass([x, y, z], H, n, h, hue, lean = 0.4) {
      const t0 = h(20) * 6.28;
      for (let b = 0; b < n; b++) {
        const a = t0 + (b * 6.283) / n + (h(21 + b) - 0.5), c = Math.cos(a), s = Math.sin(a), l = H * (0.62 + 0.5 * h(30 + b)), w = 0.022 + 0.045 * l, k = straw(C(hue, b & 1 ? 0.9 : 1.08));
        const A = [x - s * w, y - 0.05, z + c * w], B = [x + s * w, y - 0.05, z - c * w];
        if (l < 0.5) { both(A, B, [x + c * l * lean, y + l, z + s * l * lean], k); continue; }
        const r = l * lean * 0.5, M = [x + c * r - s * w * 0.9, y + l * 0.72, z + s * r + c * w * 0.9], N = [x + c * r + s * w * 0.9, y + l * 0.72, z + s * r - c * w * 0.9], T = [x + c * l * lean * 1.5, y + l * 0.95, z + s * l * lean * 1.5];
        both(A, B, M, k); both(B, N, M, k); both(M, N, T, C(k, 1.1));
      }
    }
    // A broad-leaved weed: a rosette of folded leaves.
    function weed([x, y, z], R, n, h, hue) {
      const t0 = h(20) * 6.28;
      for (let b = 0; b < n; b++) {
        const a = t0 + (b * 6.283) / n + (h(21 + b) - 0.5) * 0.8, c = Math.cos(a), s = Math.sin(a), l = R * (0.7 + 0.5 * h(30 + b)), up = y + l * (0.45 + 0.4 * h(40 + b)), w = l * 0.34;
        const O = [x, y - 0.02, z], T = [x + c * l * 1.15, up * 0.65 + y * 0.35, z + s * l * 1.15], L = [x + c * l * 0.6 - s * w, up + 0.02, z + s * l * 0.6 + c * w], Q = [x + c * l * 0.6 + s * w, up + 0.02, z + s * l * 0.6 - c * w], V = [x + c * l * 0.62, up - 0.05 * l, z + s * l * 0.62];
        both(O, V, L, C(hue, 1.08)); both(L, V, T, C(hue, 1.08)); both(O, Q, V, C(hue, 0.86)); both(V, Q, T, C(hue, 0.86));
      }
    }
    function flowers([x, y, z], H, n, h, hue) {
      for (let b = 0; b < n; b++) {
        const a = h(50 + b) * 6.28, r = 0.05 + 0.18 * h(60 + b), l = H * (0.8 + 0.4 * h(70 + b)), X = x + Math.cos(a) * r, Z = z + Math.sin(a) * r, q = 0.045;
        both([X - 0.008, y, Z], [X + 0.008, y, Z], [X, y + l, Z], C(LEAF[1]));
        both([X - q, y + l, Z - q], [X + q, y + l + 0.02, Z - q], [X, y + l + 0.03, Z + q], C(hue)); both([X, y + l + 0.045, Z - q], [X + q, y + l, Z + q], [X - q, y + l, Z + q], C(hue, 0.9));
      }
    }
    for (const side of [MTN, VAL]) {
      const s = side === VAL ? 1 : 0;
      for (let i = i0; i < i1; i++) {
        if (!own(i, side)) continue;
        const k = kind(i, side), j = i + 1, h0 = (q) => hash(ch('vergeBits'), i * 2 + s, q);
        const flat = (u0, u1, o0, o1, y, c) => tris.quad(at(i + u0, side, o0, y), at(i + u0, side, o1, y), at(i + u1, side, o1, y), at(i + u1, side, o0, y), c);
        if (k === 'gutter') {
          trough.detail(i, side, tris);
        } else if (k === 'kerb') {
          for (const u of [0, 0.5]) { flat(u - 0.005, u + 0.005, KERB[0] + 0.03, KERB[1], KERB[2] + 0.005, C(0x5b594f)); tris.quad(at(i + u, side, KERB[0] - 0.004, 0.05), at(i + u, side, KERB[0] + 0.02, KERB[2]), at(i + u + 0.01, side, KERB[0] + 0.02, KERB[2]), at(i + u + 0.01, side, KERB[0] - 0.004, 0.05), C(0x5b594f), at(i, side, -2, 1)); }
        }
        // Dead leaves and grit caught against the edge, in drifts.
        const drift = noise(`litter${side}`, i, 5) + (k === 'gutter' && trough.kind(i, side) === 'open' ? 0.9 * trough.fill(i, side) : 0);
        if (drift > 0.05) for (let n = 0; n < 14 * drift + 3; n++) {
          const r = (q) => hash(ch('litter'), i * 2 + s, n * 8 + q), o = k === 'gutter' ? 0.88 + 0.26 * r(0) : 0.78 - 0.5 * r(0) ** 1.8, u = i + r(1), deep = k === 'gutter' && r(6) < 0.55 && trough.kind(i, side) === 'open' ? trough.bedY(u, side) + 0.012 : null, p = at(u, side, deep !== null ? 0.24 + 0.4 * r(0) : o, (deep ?? (k === 'gutter' ? trough.soil(u, side, o) + 0.012 : 0.045)) + 0.02 * r(2)), a = r(3) * 6.28, q = 0.03 + 0.035 * r(4);
          tris.tri([p[0] + Math.cos(a) * q, p[1], p[2] + Math.sin(a) * q], [p[0] + Math.cos(a + 2) * q, p[1] + 0.012, p[2] + Math.sin(a + 2) * q], [p[0] + Math.cos(a + 4) * q * 0.8, p[1], p[2] + Math.sin(a + 4) * q * 0.8], C(LITTER[Math.floor(r(5) * 4)]));
        }
        // Weeds, in clumps with bare runs between: in the joints, and thick behind the edge.
        const lush = noise(`weeds${side}`, i, 5) + 0.5 * noise(`weedsB${side}`, i, 17), cliff = k === 'gutter' && isCliff(i, side);
        for (let n = 0; n < 14; n++) {
          const h = (q) => hash(ch('weed'), i * 2 + s, n * 90 + q), u = i + h(0), inner = n < 5;
          if (h(1) > (inner ? 0.3 + 0.7 * lush : 0.7 + 0.6 * lush)) continue;
          if (inner || cliff) { // in the joint at the edge's foot: small
            const o = k === 'kerb' ? (h(2) < 0.6 ? KERB[0] - 0.03 : KERB[1] + 0.05) : k === 'soft' ? mix(0.62, 1, h(2)) : 0.9 + 0.22 * h(3), y = k === 'gutter' ? trough.soil(u, side, o) : o < KERB[0] ? 0.05 : ground(u, side, o);
            if (h(4) < 0.68) grass(at(u, side, o, y), 0.16 + 0.24 * h(5), 5, h, BLADE[Math.floor(h(6) * 4)]); else weed(at(u, side, o, y), 0.13 + 0.12 * h(5), 5, h, LEAF[Math.floor(h(6) * 3)]);
            continue;
          }
          const o = (k === 'kerb' ? 1.24 : 1.12) + 1.1 * h(2) ** 1.4;
          if (busy(Math.round(u), side, o)) continue;
          const p = at(u, side, o, ground(u, side, o) - 0.02), tall = noise(`tall${side}`, u, 8) > 0.12;
          if (tall && h(3) < 0.75) grass(p, 0.55 + 0.6 * h(5) * clamp(o - 0.7), 7, h, BLADE[Math.floor(h(6) * 4)], 0.36);
          else if (h(3) < 0.55) grass(p, 0.24 + 0.3 * h(5), 6, h, BLADE[Math.floor(h(6) * 4)]);
          else weed(p, 0.24 + 0.26 * h(5), 6, h, LEAF[Math.floor(h(6) * 3)]);
          if (h(7) < 0.35 && noise(`bloom${side}`, i, 6) > 0.4) flowers(p, 0.34 + 0.2 * h(8), 3, h, FLOWER[Math.floor(hash(ch('bloomHue'), i >> 4, s) * 3)]);
        }
      }
    }
    return pos.length ? { pos, rgb } : null;
  }
  return { own, kind, surface, build, detail, gutter: trough };
}
