import * as THREE from 'three';
import { Tris } from './track.js';
import { slopeOn } from './slope.js';
import { Cache } from './memory.js';

// Rockfall netting (design/zones/net.md): wire mesh hung over bare rock from a rope along its top,
// held by a grid of wire ropes, its hem free of the road. It falls like a heavy curtain: tied in at
// the ropes, folded and bagged between them. From the road the mesh itself is a pale veil; the ropes
// and the folds are what you see. Two kinds, one a net:
//
//   cover    pinned at the top, lying on the rock
//   pocket   its top held off the rock by a row of posts, so what falls from higher up drops in
//
// New and silver, or old: gone brown, with ivy climbing through it.
//
//   const nets = createNets({ … });
//   nets.on(i, side)                 does a net hang over samples i … i+1?
//   nets.build(i0, i1, side, { props, leaves })  → { pos, uv, color, ropes } | null
//
// u, s, d as in slope.js. All from hash(): the same from either chunk.

const SPAN = 4, RISE = 4.6, FOLD = 4;  // m between upright ropes, between level ones; folds' columns in a span
const HEM = 0.95;                      // the hem's height over the road
const GAP = 0.33;                      // how far off the plain slope it lies (the rock under it stands out up to 0.27)
export const MESH = 0.26;              // m a diamond (a real one is 0.05: too fine to draw)
const clamp = (x, a, b) => Math.min(b, Math.max(a, x));
const mix = (a, b, t) => a + (b - a) * t;
const NEW = [0xc9cecf, 0xbfc5c7], OLD = [0xc0b09a, 0xb5a48d], ROPE = { new: 0x8d9497, old: 0x5f4635 }, IVY = [0x4d7a3a, 0x416b34, 0x5a8540, 0x3b6230];

export function createNets({ S, DS, HALF, VAL, landPt, section, hash, ch, noise, can, geo }) {
  // ---- where: whole stretches, none too short to be worth hanging ----
  const runs = new Cache();
  function run(i, side) {
    const key = i * 2 + (side === VAL ? 1 : 0);
    if (runs.has(key)) return runs.get(key);
    if (runs.size > 8000) runs.clear();
    if (!can(i, side)) { runs.set(key, null); return null; }
    let a = i, b = i + 1;
    while (i - a < 90 && can(a - 1, side)) a--;
    while (b - i < 90 && can(b, side)) b++;
    const h = (q) => hash(ch(`net${side}`), a, q), out = b - a < 8 ? null : { a, b, side, h, kind: h(0) < 0.45 ? 'pocket' : 'cover', old: h(1) < 0.42 };
    for (let j = a; j < b; j++) runs.set(j * 2 + (side === VAL ? 1 : 0), out);
    return out;
  }
  const on = (i, side) => !!run(i, side);

  const plans = new Cache();
  function plan(q) {
    const key = `${q.a}${q.side}`;
    let p = plans.get(key);
    if (p) return p;
    const u0 = q.a * DS + 1.2, u1 = q.b * DS - 1.2, n = Math.max(2, Math.round((u1 - u0) / SPAN)), N = n * FOLD, at = (k) => mix(u0, u1, k / N);
    const ground = slopeOn({ S, DS, HALF, VAL, landPt, section }, q.side, HEM, { top: 10, front: 0 }), pocket = q.kind === 'pocket';
    const R = (k, m) => hash(ch(`fold${q.side}`), q.a * 512 + k, m);
    let top = 99;
    for (let k = 0; k <= N; k += FOLD) top = Math.min(top, ground.col(at(k)).mark);
    top -= pocket ? 1.8 : 1.4;
    const rows = Math.max(2, Math.round(top / RISE)), rise = top / rows, off = 2.3;
    // how far out: tied in at the ropes, two folds to a span, bagging low between the level ropes
    const out = (k, m) => {
      const f = k % FOLD, j = m % 3, s = (m / 3) * rise, amp = (pocket ? 0.42 : 0.27) * (0.45 + 0.55 * R(k, 1 + (m / 3 | 0)));
      const fold = [0, 1, 0.3, 0.85][f] * [0.25, 1, 0.6][j] * amp;
      const pouch = pocket ? off * Math.pow(clamp((s - top + 7.5) / 7.5, 0, 1), 1.5) * (m === rows * 3 ? 1 - [0, 0.1, 0.14, 0.1][f] : 1) : 0;
      return GAP + fold + pouch;
    };
    const up = (k, m) => (m / 3) * rise + (m % 3 === 1 ? -0.06 * rise : 0) - (m === rows * 3 ? [0, 0.7, 1, 0.7][k % FOLD] * (pocket ? 0.55 : 0.2) : 0) - (m === 0 ? [0, 0.7, 1, 0.7][k % FOLD] * (0.08 + 0.16 * R(k, 90)) : 0);
    const X = (k, m, more = 0) => ground.P(at(k), up(k, m), out(k, m) + more);
    if (plans.size > 40) plans.clear();
    plans.set(key, p = { ...q, n, N, at, rows, rise, top, off, X, up, out, R, P: ground.P, behind: slopeOn({ S, DS, HALF, VAL, landPt, section }, q.side, HEM, { top: 10, front: 0.24 }).P, pocket, mark: (k) => ground.col(at(k)).mark });
    return p;
  }

  const tint = new THREE.Color(), shade = (hex, h = 0.5, k = 0) => tint.clone().setHex(hex).multiplyScalar(1 + (h - 0.5) * k);

  function build(i0, i1, side, { props, leaves }) {
    const seen = new Set(), pos = [], uv = [], color = [], ropes = new Tris();
    for (let i = i0; i < i1; i++) {
      const q = run(i, side);
      if (!q || seen.has(q)) continue;
      seen.add(q);
      const j = plan(q), { n, N, at, rows, rise, top, X, up, out, R, P, pocket, old } = j, M = rows * 3;
      const mine = (k) => { const e = Math.floor(at(k) / DS); return e >= i0 && e < i1; }, wire = shade(old ? ROPE.old : ROPE.new);
      // a rope: a ridge of two facets along a line on the net
      const rope = (a, b, w, ref, color2 = wire) => {
        const t = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], o = [ref[0] - a[0], ref[1] - a[1], ref[2] - a[2]], lo = Math.hypot(...o) || 1;
        let c = [t[1] * o[2] - t[2] * o[1], t[2] * o[0] - t[0] * o[2], t[0] * o[1] - t[1] * o[0]]; const lc = Math.hypot(...c) || 1;
        c = c.map((v) => (v / lc) * w); const r = o.map((v) => (v / lo) * w * 1.3), add = (p, v, g) => [p[0] + v[0] * g, p[1] + v[1] * g, p[2] + v[2] * g];
        const A = add(a, r, 1), B = add(b, r, 1);
        ropes.quad(add(a, c, 1), add(b, c, 1), B, A, color2, add(add(a, o, 1), c, 40), 1);
        ropes.quad(add(a, c, -1), add(b, c, -1), B, A, color2, add(add(a, o, 1), c, -40), 1);
      };
      const plate = (u, s, d = 0.05) => { const c = P(u, s, d + 0.1), e = 0.13, ref = P(u, s, 6), K = shade(0xc7cbcc); ropes.quad(P(u - e, s - e, d), P(u + e, s - e, d), P(u + e, s + e, d), P(u - e, s + e, d), K, ref, 1); for (const [x, y, z, w] of [[-1, -1, 1, -1], [1, -1, 1, 1], [1, 1, -1, 1], [-1, 1, -1, -1]]) ropes.tri(P(u + x * e * 0.5, s + y * e * 0.5, d + 0.01), P(u + z * e * 0.5, s + w * e * 0.5, d + 0.01), c, wire, ref, 1); };
      for (let k = 0; k <= N; k++) {
        if (!mine(k)) continue;
        const u = at(k), face = P(u, top * 0.5, 9);
        if (k < N) {
          const c = shade((old ? OLD : NEW)[(k >> 2) & 1], R(k >> 2, 60), 0.08);
          for (let m = 0; m < M; m++) {
            const A = X(k, m), B = X(k + 1, m), C = X(k + 1, m + 1), D = X(k, m + 1), a = [at(k) / MESH, up(k, m) / MESH], b = [at(k + 1) / MESH, up(k + 1, m) / MESH], e = [at(k + 1) / MESH, up(k + 1, m + 1) / MESH], d = [at(k) / MESH, up(k, m + 1) / MESH];
            if (k & 1) { pos.push(...A, ...B, ...C, ...A, ...C, ...D); uv.push(...a, ...b, ...e, ...a, ...e, ...d); } else { pos.push(...A, ...B, ...D, ...B, ...C, ...D); uv.push(...a, ...b, ...d, ...b, ...e, ...d); }
            // (a fold's near side pale, its far side darker: the toon light alone hardly tells them apart)
            const g = [1.08, 0.8, 1.02, 0.86][k % FOLD] * (m % 3 === 0 ? 1.04 : 1);
            for (let v = 0; v < 6; v++) color.push(c.r * g, c.g * g, c.b * g);
          }
          // the level ropes, thicker along the top and the hem
          for (let m = 0; m <= M; m += 3) rope(X(k, m, 0.02), X(k + 1, m, 0.02), m === 0 || m === M ? 0.034 : 0.024, P(u, (m / 3) * rise, 9));
        }
        if (k % FOLD) continue;
        // an upright rope, and at the top what it hangs from
        for (let m = 0; m < M; m++) rope(X(k, m, 0.03), X(k, m + 1, 0.03), k === 0 || k === N ? 0.034 : 0.026, face);
        if (pocket) {
          const foot = P(u, top - 0.5, -0.25), tip = P(u, top + 0.12, j.off + GAP + 0.16);
          props.anchor = [foot[0], foot[2]];
          props.beam(foot, tip, 0.13, 0.13, old ? 0x7a6350 : 0xb9bebf);
          props.anchor = null;
          const peg = top + 4.6;
          rope(tip, P(u, peg, 0.08), 0.022, P(u, top + 3, 9)); plate(u, peg);
        } else { const lip = Math.max(top + 1, j.mark(k) + 0.1), peg = lip + 1.4 + R(k, 70), over = P(u, lip, 0.36), sky = P(u, lip, 9); rope(X(k, M, 0.03), over, 0.024, face); rope(over, P(u, peg, 0.06), 0.024, sky); plate(u, peg); }
        // at either end the level ropes run on to anchors in the rock
        if (k === 0 || k === N) for (let m = 0; m < M; m += 3) { const w = k ? 1 : -1, s = (m / 3) * rise; rope(X(k, m, 0.02), P(u + w * 0.95, s + 0.12, 0.12), 0.022, P(u, s, 9)); plate(u + w * 0.95, s + 0.12, 0.1); }
        // what has come down, caught in the hem where it sags
        if (k < N && R(k, 71) < 0.3) for (let v = 0, c = 1 + Math.floor(R(k, 72) * 3); v < c; v++) { const r = 0.09 + 0.1 * R(k, 73 + v), w = k + 1 + v, p = j.behind(at(w) + 0.3 * R(k, 76 + v), up(w, 0) + r * 0.75, out(w, 0) - r * 0.7); props.add(geo().rock, [0x8b8376, 0x7c7468, 0x978e80][v], p[0], p[1], p[2], v * 2 + 9 * R(k, 79), new THREE.Vector3(r * 1.3, r * 0.85, r), 0.2); }
      }
      if (old) ivy(j, i0, i1, leaves);
    }
    return pos.length ? { pos, uv, color, ropes } : null;
  }

  // Ivy up an old net: a few plants, a mass of leaves at the hem that runs out upward in fingers. A
  // leaf is a broad kite of two facets, hung point down, each row lapping the one under it.
  function ivy(j, i0, i1, leaves) {
    const { a, b, at, N, P, top, R } = j, c = Math.max(1, Math.round((b - a) / 14));
    for (let q = 0; q < c; q++) {
      const r = (m) => R(900 + q, m), u = mix(at(0) + 2.5, at(N) - 2.5, (q + 0.2 + 0.6 * r(0)) / c), e = Math.floor(u / DS);
      if (e < i0 || e >= i1) continue;
      const high = Math.min(top - 2, 4 + 8 * r(1)), arms = 3 + Math.floor(3 * r(2));
      for (let m = 0; m < arms; m++) {
        const lean = (r(3 + m) - 0.5) * 0.9, tall = high * (0.4 + 0.6 * r(9 + m)), x0 = u + (m - (arms - 1) / 2) * 0.55, n = Math.round(tall * 9);
        for (let g = 0; g < n; g++) {
          const z = (v) => hash(ch('ivy'), j.a * 64 + q * 8 + m, g * 8 + v), t = Math.pow(g / n, 1.45), s = 0.12 + tall * t, w = mix(0.6, 0.07, Math.sqrt(t));
          const x = clamp(x0 + lean * s * 0.4 + Math.sin(s * 0.8 + m * 2) * 0.3 + (z(0) + z(6) - 1) * 2 * w, at(0) + 0.4, at(N) - 0.4);
          const z0 = mix(0.4, 0.22, t) * (0.75 + 0.5 * z(1)), d = GAP + 0.26 + 0.2 * z(2) * (1 - t), ref = P(x, s, 9), turn = (z(5) - 0.5) * 0.5;
          const color = shade(IVY[Math.floor(z(3) * 4)], z(4), 0.16), tip = P(x + turn * z0, s - z0 * 0.6, d + 0.07), L = P(x - z0 * 0.62, s + z0 * 0.18, d - 0.05), Rr = P(x + z0 * 0.62, s + z0 * 0.18, d - 0.05), stem = P(x - turn * z0 * 0.4, s + z0 * 0.42, d + 0.05);
          leaves.tri(tip, Rr, stem, color, ref, 1); leaves.tri(tip, stem, L, color.clone().multiplyScalar(0.86), ref, 1);
        }
      }
    }
  }
  return { on, run, build };
}
