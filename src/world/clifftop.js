import * as THREE from 'three';
import { slopeOn } from './slope.js';

// The top of a roadside cliff, where the rock turns to wood (design/zones/clifftop.md). The wood comes
// right to the edge: scrub over the rock's lip, hanging down it here and there, trees close behind at
// uneven heights, some leaning out for the light. Between the clumps the rock's own heads stand bare.
// One mix a stretch of the road:
//
//   wood    broadleaf: round crowns, low, close together
//   pine    red pine (akamatsu): bent red trunks leaning out, flat pads of needles
//   cedar   a dark rank of cedar, spires of different heights
//
//   const top = createCliffTop({ … });
//   top.build(i0, i1, side, props)     (a generator: the plants of the samples i0 … i1)
//
// u: metres along the road; s: metres up the slope from the rock's top edge. All from hash().

const clamp = (x, a, b) => Math.min(b, Math.max(a, x));
const mix = (a, b, t) => a + (b - a) * t;
const GREEN = [0x3f6b35, 0x4d7a3a, 0x355e30, 0x5a8540, 0x46703a], PINE = [0x3a5f45, 0x34573f, 0x42694a], CEDAR = [0x2c5240, 0x2f5a45, 0x294a3a];
const BARK = 0x4b382c, RED = 0x8a5a42, CHERRY = [0xf7c3d6, 0xf2a9c4, 0xeeb2ca];
const HEAD = { columns: [0x8c8478, 0x7f776d, 0x978d7e], beds: [0xa3977f, 0x948872, 0xada28a], blocks: [0x8b857b, 0x7d776e, 0x969085] };

// ---- shapes, each made once: size about 1, a shade baked in (dark below, a tone for each lobe) ----
let shapes = null;
function makeShapes() {
  let seed = 7;
  const R = () => { const v = Math.sin(seed++ * 127.1) * 43758.5453; return v - Math.floor(v); };
  const push = (list) => { // [[a, b, c, shade] …] → flat facets
    const pos = [], sh = [];
    for (const [a, b, c, s] of list) { pos.push(...a, ...b, ...c); sh.push(s, s, s); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.userData.shade = sh; return g;
  };
  // a lobe of leaves: a ball pushed about, flat underneath
  const lobe = (out, detail, x, y, z, r, tone) => {
    const g = new THREE.IcosahedronGeometry(1, detail), p = g.attributes.position, seen = new Map(), v = [], turn = R() * 6;
    for (let k = 0; k < p.count; k++) {
      const q = [p.getX(k), p.getY(k), p.getZ(k)], key = q.map((n) => n.toFixed(3)).join();
      if (!seen.has(key)) { const m = r * (0.8 + 0.4 * R()), c = Math.cos(turn), s = Math.sin(turn); seen.set(key, [x + (q[0] * c + q[2] * s) * m, y + (q[1] < 0 ? q[1] * 0.55 : q[1] * 0.85) * m, z + (q[2] * c - q[0] * s) * m]); }
      v.push(seen.get(key));
    }
    for (let k = 0; k < v.length; k += 3) { const low = (v[k][1] + v[k + 1][1] + v[k + 2][1]) / 3 - y; out.push([v[k], v[k + 1], v[k + 2], tone * (low < -0.15 * r ? 0.74 : low > 0.45 * r ? 1.1 : 1)]); }
  };
  const mound = (n, flat) => { const out = []; lobe(out, 1, 0, 0, 0, 0.8, 1); for (let k = 0, a = R() * 6; k < n; k++, a += 6.28 / n + R() - 0.5) lobe(out, 0, Math.cos(a) * 0.72, (R() - 0.4) * flat, Math.sin(a) * 0.72, 0.36 + 0.26 * R(), 0.88 + 0.22 * R()); return push(out); };
  // (a small bush, or one half hidden: a third of the facets)
  const bush = () => { const out = []; lobe(out, 0, 0, 0, 0, 0.86, 1); lobe(out, 0, 0.55, -0.05, 0.3 * (R() - 0.5), 0.55, 0.92); return push(out); };
  // a flat pad of pine needles
  const pad = () => {
    const out = [], n = 8, rim = [], tip = [0.1 * R(), 0.24, 0.1 * R()], low = [0, -0.02, 0];
    for (let k = 0; k < n; k++) { const a = (k / n) * 6.283, r = (k & 1 ? 0.72 : 1) * (0.85 + 0.3 * R()); rim.push([Math.cos(a) * r, -0.1 + 0.1 * R(), Math.sin(a) * r * 0.85]); }
    for (let k = 0; k < n; k++) { const a = rim[k], b = rim[(k + 1) % n]; out.push([b, a, tip, k & 1 ? 1.08 : 0.94], [a, b, low, 0.68]); }
    return push(out);
  };
  // one tier of a cedar: a ragged skirt
  const tier = () => {
    const out = [], n = 9, rim = [], tip = [0, 1, 0], low = [0, 0.22, 0];
    for (let k = 0; k < n; k++) { const a = (k / n) * 6.283, r = 0.78 + 0.34 * R(); rim.push([Math.cos(a) * r, -0.16 * R(), Math.sin(a) * r]); }
    for (let k = 0; k < n; k++) { const a = rim[k], b = rim[(k + 1) % n]; out.push([b, a, tip, 0.92 + 0.16 * R()], [a, b, low, 0.66]); }
    return push(out);
  };
  // a head of rock: a broken prism, y 0 … 1
  const prism = (n) => {
    const out = [], a0 = R(), foot = [], head = [], mid = [0.3 * (R() - 0.5), 0.98, 0.3 * (R() - 0.5)];
    for (let k = 0; k < n; k++) { const a = a0 + ((k + 0.3 * R()) / n) * 6.283, r = 0.9 + 0.2 * R(), t = 0.55 + 0.3 * R(); foot.push([Math.cos(a) * r, 0, Math.sin(a) * r]); head.push([Math.cos(a) * r * t, 0.62 + 0.38 * R(), Math.sin(a) * r * t]); }
    for (let k = 0; k < n; k++) { const j = (k + 1) % n, t = 0.92 + 0.14 * R(); out.push([foot[j], foot[k], head[k], t], [foot[j], head[k], head[j], t], [head[j], head[k], mid, 1.1]); }
    return push(out);
  };
  const some = (n, f) => Array.from({ length: n }, f);
  return { shrub: some(5, () => mound(2, 0.35)), bush: some(5, bush), crown: some(5, () => mound(3, 0.8)), pad: some(4, pad), tier: some(4, tier), prism: some(4, () => prism(5)), limb: new THREE.CylinderGeometry(0.7, 1, 1, 5, 1, true) };
}

export function createCliffTop({ S, DS, HALF, VAL, landPt, section, hash, ch, noise, isCliff, clear, faced, kindOf, netted, blocked }) {
  shapes ??= makeShapes();
  const open = (i, side) => isCliff(i, side) && isCliff(i + 1, side) && clear(i, side);
  // How green the edge is at sample i: clumps some 20–40 m long, bare between.
  const lush = (i, side) => 0.2 + noise(`crown${side}`, i, 11) + 0.5 * noise(`crownS${side}`, i, 4);
  const mixOf = (i, side) => { const n = noise(`crownKind${side}`, i, 70); return n < -0.12 ? 'pine' : n < 0.22 ? 'wood' : 'cedar'; };

  function* build(i0, i1, side, props) {
    const v3 = (a, b, c) => new THREE.Vector3(a, b, c), slope = slopeOn({ S, DS, HALF, VAL, landPt, section }, side, 6, { top: 13, front: 0.4 });
    const at = (u, s, d = 0) => slope.P(u, Math.max(0.5, slope.col(u).mark + s), d);
    const put = (shape, hex, p, yaw, size, tilt = 0) => {
      props.add(shape, hex, p[0], p[1], p[2], yaw, size, tilt);
      const c = props.list.at(-1).attributes.color.array, sh = shape.userData.shade;
      if (sh) for (let k = 0; k < sh.length; k++) { c[k * 3] *= sh[k]; c[k * 3 + 1] *= sh[k]; c[k * 3 + 2] *= sh[k]; }
    };
    const limb = (a, b, w, hex) => { const x = b[0] - a[0], y = b[1] - a[1], z = b[2] - a[2], l = Math.hypot(x, y, z); props.add(shapes.limb, hex, (a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2, Math.atan2(x, z), v3(w, l, w), Math.atan2(Math.hypot(x, z), y)); };
    const tint = (hex, h, k = 0.14) => new THREE.Color(hex).multiplyScalar(1 + (h - 0.5) * k).getHex();
    const of = (list, h) => list[Math.min(list.length - 1, Math.floor(h * list.length))];
    const outOf = (i) => { const a = landPt(i, side, HALF, 0), b = landPt(i, side, HALF + 8, 0), l = Math.hypot(a[0] - b[0], a[2] - b[2]); return [(a[0] - b[0]) / l, (a[2] - b[2]) / l]; };

    // ---- the edge: scrub over the lip, some of it hanging; heads of rock where it is bare ----
    const step = 1.5;
    for (let n = Math.ceil((i0 * DS) / step); n * step < i1 * DS; n++) {
      const r = (q) => hash(ch(`lip${side}`), n, q), u = (n + 0.7 * (r(0) - 0.5)) * step, i = Math.floor(u / DS);
      if (i < i0 || i >= i1 || !open(i, side)) continue;
      const g = lush(i, side), net = netted(i, side);
      if (g > -0.3) {
        const full = clamp((g + 0.3) / 0.6, 0, 1);
        if (r(1) > 0.6 + 0.38 * full) continue;
        // many small, some middling, one in eight big
        const R = (r(2) < 0.45 ? 0.85 : r(2) < 0.82 ? 1.35 : 2.1) * (0.8 + 0.4 * r(3)) * mix(0.75, 1.05, full), s = net ? 1.2 + 1.4 * r(4) : -0.15 + 0.9 * r(4), p = at(u, s, R * 0.22);
        if (blocked(p[0], p[2], R)) continue;
        put(of(R < 1.15 ? shapes.bush : shapes.shrub, r(5)), tint(of(GREEN, r(6)), r(7)), p, r(8) * 6.28, v3(R * 1.15, R * 0.8, R));
        if (r(9) < 0.75) { const q = at(u + 1.4 * (r(10) - 0.5), s + 1.7 + 1.2 * r(11), R * 0.3), Q = R * (0.9 + 0.5 * r(12)); if (!blocked(q[0], q[2], Q)) put(of(Q < 1.5 ? shapes.bush : shapes.shrub, r(13)), tint(of(GREEN, r(14)), r(15)), q, r(16) * 6.28, v3(Q, Q * 0.95, Q)); }
        if (!net && r(17) < 0.42 * full) for (let k = 0, c = 2 + Math.floor(4 * r(18)), y = -0.3; k < c; k++) { // a swag down the rock
          const Q = (0.5 + 0.5 * R) * mix(0.85, 0.36, k / c) * (0.85 + 0.3 * r(20 + k)); y -= Q * 1.05;
          const x = slope.P(u + (r(26 + k) - 0.5) * 0.9 + (r(19) - 0.5) * k * 0.7, slope.col(u).mark + y, 0.75);
          put(of(shapes.bush, r(32 + k)), tint(of(GREEN, r(6) * 0.6 + 0.4 * r(38 + k)), r(7)), x, r(44 + k) * 6.28, v3(Q, Q * 0.95, Q * 0.8));
        }
      } else if (n % 5 === 0 && r(1) < 0.75 && !net && faced(i, side)) { // the rock's own head: a few broken lengths standing close, sunk in the turf
        const kind = kindOf(i), big = 0.85 + 0.6 * r(2), c = kind === 'beds' ? 2 : kind === 'blocks' ? 3 : 4, hex = of(HEAD[kind], r(3)), yaw = Math.atan2(...outOf(i));
        for (let k = 0; k < c; k++) {
          const tall = [1, 0.62, 0.8, 0.4][k] * (0.8 + 0.4 * r(8 + k)), off = [0, 0.95, -0.9, 1.75][k] * big;
          const p = kind === 'beds' ? at(u + 0.5 * k, 0.6 + 0.5 * k, -0.7) : at(u + off * (kind === 'blocks' ? 1.5 : 1), 0.5 + 0.7 * r(4 + k), -1.1);
          if (kind === 'beds') p[1] += k * 0.62 * big;
          const size = kind === 'columns' ? v3(0.8 * big, 2.7 * tall * big, 0.85 * big) : kind === 'beds' ? v3((2.6 - 0.7 * k) * big, 1.25 * big, (1.7 - 0.3 * k) * big) : v3(1.5 * big * (0.7 + 0.5 * r(20 + k)), 2.5 * tall * big, 1.3 * big);
          put(of(shapes.prism, r(12 + k)), tint(hex, r(16 + k), 0.16), p, yaw + (r(24 + k) - 0.5) * (kind === 'beds' ? 0.3 : 0.9), size, 0.12 + 0.16 * r(28 + k)); // (leaning a little out over the road)
        }
      }
      if (n % 12 === 0) yield;
    }
    yield;

    // ---- the trees behind: rows of cells, a tree somewhere in most of them ----
    const cell = 3.4;
    for (let row = 0; row < 4; row++) {
      for (let n = Math.ceil((i0 * DS) / cell); n * cell < i1 * DS; n++) {
        const r = (q) => hash(ch(`topTree${side}`), n * 8 + row, q), u = (n + 0.5 * (row & 1) + 0.6 * (r(0) - 0.5)) * cell, i = Math.floor(u / DS);
        if (i < i0 || i >= i1 || !open(i, side)) continue;
        const g = lush(i, side), net = netted(i, side);
        if (row === 0 && (net || g < -0.2) || r(1) > [0.55, 0.72, 0.8, 0.8][row] + 0.25 * g) continue;
        const s = 1.6 + row * 3.4 + 1.8 * (r(2) - 0.5) + (net ? 2 : 0), p = at(u, s, -0.35), kind0 = mixOf(i, side), kind = r(3) < 0.72 ? kind0 : r(3) < 0.88 ? 'wood' : 'cedar';
        const H = [3.6, 5.4, 7, 8.4][row] * (0.72 + 0.62 * r(4)), [ox, oz] = outOf(i), lean = (row < 2 ? 0.35 + 0.5 * r(5) : 0.12 * r(5)) * (kind === 'cedar' ? 0 : 1);
        if (blocked(p[0], p[2], 1.8) || blocked(p[0] + ox * lean * H * 0.6, p[2] + oz * lean * H * 0.6, 1.8)) continue;
        props.anchor = [p[0], p[2]];
        const on = (t, w = 0) => [p[0] + (ox * lean * t * t - oz * w) * H * 0.6, p[1] + H * t, p[2] + (oz * lean * t * t + ox * w) * H * 0.6]; // (a point up the trunk: it bends out)
        if (kind === 'wood') {
          const cherry = r(6) < 0.08, hex = cherry ? of(CHERRY, r(7)) : of(GREEN, r(7)), W = H * (0.33 + 0.1 * r(8));
          limb(p, on(0.7), 0.05 * H * 0.6 + 0.06, BARK);
          put(of(shapes.crown, r(9)), tint(hex, r(10)), on(0.74), r(11) * 6.28, v3(W * 1.1, W * 0.95, W * 1.05));
          if (r(12) < 0.6) { const q = on(0.46, (r(13) - 0.5) * 0.5); put(of(shapes.bush, r(14)), tint(hex, r(15) - 0.4), q, r(16) * 6.28, v3(W * 0.75, W * 0.6, W * 0.75)); }
        } else if (kind === 'pine') {
          const w = 0.032 * H + 0.04, k1 = (r(6) - 0.5) * 0.3, k2 = (r(7) - 0.5) * 0.34, B = on(0.45, k1), C = on(0.96, k2);
          limb(p, B, w, RED); limb(B, C, w * 0.7, RED);
          const c = 3 + Math.floor(3 * r(8)), hex = of(PINE, r(9));
          for (let k = 0; k < c; k++) {
            const t = mix(1, 0.5, k / (c - 1)), sd = k ? (k & 1 ? 1 : -1) * (0.18 + 0.16 * r(20 + k)) : 0, q = on(t, mix(k1, k2, (t - 0.45) * 1.9) + sd), W = H * (k ? 0.24 + 0.1 * r(26 + k) : 0.27);
            if (k) limb(on(t - 0.07, mix(k1, k2, clamp((t - 0.45) * 1.9, 0, 1))), q, w * 0.35, RED);
            put(of(shapes.pad, r(32 + k)), tint(hex, r(38 + k), 0.2), q, r(44 + k) * 6.28, v3(W, W * 1.05, W * 0.9));
          }
        } else {
          const T = H * 1.25, W = T * (0.17 + 0.05 * r(6)), hex = tint(of(CEDAR, r(7)), r(8));
          limb(p, [p[0], p[1] + T * 0.4, p[2]], 0.025 * T + 0.05, BARK);
          for (let k = 0; k < 4; k++) put(of(shapes.tier, r(10 + k)), hex, [p[0], p[1] + T * (0.14 + 0.2 * k), p[2]], r(14 + k) * 6.28, v3(W * (1.12 - 0.24 * k), T * 0.34, W * (1.12 - 0.24 * k)));
        }
        props.anchor = null;
        if (n % 6 === 0) yield;
      }
      yield;
    }
  }
  return { build };
}
