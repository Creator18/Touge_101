import * as THREE from 'three';
import { Tris } from './track.js';
import { LAKE } from './lake.js';

// A lake as it is seen across (lake.js lays it out): the far shore with its wood and its islands, one mesh kept for the whole
// lake; the water, one level sheet; and what the water mirrors: the land's height and colour laid out as two small pictures,
// through which the shader follows the ray off the water (surf.js `lake`), so the mirror cannot disagree with the land.
//
//   const view = createLakeView({ lake, S, SEA, hash, ch, group, land: material, water: surf.lake, map: surf.lakeMap });
//   view.update(i, ms)   the road's sample by the camera; builds in slices of ms       view.at(i): the lake being shown

const W = 176, H = 240, AHEAD = 950; // (the pictures' cells, across and along; samples it is made ahead)
const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
const LEAF = [0x5c7a38, 0x668440, 0x54702f, 0x708a44, 0x5f7f3c, 0x7d9148], DARK = [0x3c5744, 0x44604b, 0x36503f], GOLD = [0x6f8f4e, 0x78965a];

export function createLakeView({ lake, S, SEA, hash, ch, group, land, water, map }) {
  const views = new Map(), Y = SEA + LAKE, col = new THREE.Color();
  const pick = (L, r) => L[Math.floor(r * 0.999 * L.length)];
  // A tree across the water: a round head (two rings and a blunt top, twenty facets) or a fir (a skirt and a point).
  function clump(T, x, y, z, r, h, hex, tip, id) {
    const mid = [x, y + h * 0.45, z], n = 5, a0 = hash(ch('lakeClump'), id) * 6.28, ring = (lo, w, t, q) => Array.from({ length: n }, (_, k) => { const a = a0 + ((k + t) / n) * 6.2832, g = r * w * (0.84 + 0.32 * hash(ch('lakeClumpR'), id, k + q * 5)); return [x + Math.cos(a) * g, y + h * (lo + 0.09 * (hash(ch('lakeClumpY'), id, k + q * 5) - 0.5)), z + Math.sin(a) * g]; });
    const top = [x + r * 0.25 * (hash(ch('lakeClumpT'), id) - 0.5), y + h, z + r * 0.25 * (hash(ch('lakeClumpT'), id, 1) - 0.5)], c = (k, by) => col.setHex(hex).multiplyScalar(by * (0.94 + 0.12 * hash(ch('lakeClumpC'), id, k))).clone();
    if (tip) { const A = ring(0.1, 1, 0, 0); for (let k = 0; k < n; k++) T.tri(A[k], top, A[(k + 1) % n], c(k, 1), mid, -1); return; }
    const A = ring(0.3, 0.92, 0, 0), B = ring(0.74, 0.8, 0.5, 1), foot = [x, y - 0.6, z];
    for (let k = 0; k < n; k++) { const g = (k + 1) % n; T.tri(foot, A[k], A[g], c(k, 0.72), mid, -1); T.tri(A[k], B[k], A[g], c(k + 5, 0.92), mid, -1); T.tri(A[g], B[k], B[g], c(k + 10, 0.96), mid, -1); T.tri(B[k], top, B[g], c(k + 15, 1.06), mid, -1); }
  }
  function pine(T, x, y, z, h, id) { // (a Scots pine: a tall bare stem, a flat head well up it)
    const bark = new THREE.Color(0x8a5f45), w = 0.28, q = [[-w, -w], [w, -w], [w, w], [-w, w]]; for (let k = 0; k < 4; k++) { const [a, b] = [q[k], q[(k + 1) % 4]]; T.tri([x + a[0], y - 0.4, z + a[1]], [x + a[0] * 0.6, y + h * 0.8, z + a[1] * 0.6], [x + b[0], y - 0.4, z + b[1]], bark, [x, y + h * 0.4, z], -1); T.tri([x + b[0], y - 0.4, z + b[1]], [x + a[0] * 0.6, y + h * 0.8, z + a[1] * 0.6], [x + b[0] * 0.6, y + h * 0.8, z + b[1] * 0.6], bark, [x, y + h * 0.4, z], -1); }
    clump(T, x, y + h * 0.58, z, h * 0.23, h * 0.42, pick(DARK, hash(ch('lakePineC'), id)), false, id); clump(T, x + h * 0.12, y + h * 0.5, z + h * 0.06, h * 0.13, h * 0.22, pick(DARK, hash(ch('lakePineC'), id + 1)), false, id + 7e5);
  }
  function* trees(P, T) {
    let n = 0; const key = P.st * 4099, G = 13, road = Array.from({ length: P.t1[1] - P.t0[0] + 181 }, (_, q) => S(P.t0[0] - 90 + q)), onRoad = (x, z) => road.some((s) => Math.abs(s.z - z) < 16 && Math.abs(s.x - x) < 16); // (at its ends the far shore comes round to where the road leaves through its tunnels)
    for (let a = Math.ceil((P.z0 - 60) / G); a * G < P.z1 + 60; a++) { const R = lake.rim(P, clamp(a * G, P.zA, P.zB));
      for (let b = 0; b < 30; b++) { const id = key + a * 41 + b, h = (k) => hash(ch('lakeTree'), id, k), z = a * G + (h(0) - 0.5) * G, x = R.xf + 3 + (b + h(1) - 0.3) * G * (b > 9 ? 1.25 : 1), y = lake.high(P, x, z), d = lake.rimD(P, x, z); if (h(2) > lake.farWood(P, x, z, y, d) * 0.92 || onRoad(x, z)) continue;
        const k = h(3), tip = h(4) < 0.1 || (h(4) < 0.75 && hash(ch('lakeSpruce'), Math.floor(z / 90), Math.floor((x - R.xf) / 60)) < 0.3); clump(T, x, SEA + y, z, (tip ? 3.8 : 5.9) + 2.4 * k, (tip ? 14 : 8.5) + 4.5 * k, tip ? pick(h(6) < 0.3 ? GOLD : DARK, h(5)) : pick(LEAF, h(5)), tip, id); n++; }
      if (a % 5 === 0) yield; }
    for (const s of P.isles) { const g = s.kind === 'pines' ? 0 : 5.4, c = Math.cos(s.turn), sn = Math.sin(s.turn); let q = 0;
      if (s.kind === 'pines') for (const [u, v, h] of [[-0.3, 0.1, 13], [0.28, -0.15, 15.5], [0.42, 0.25, 9]]) { const a = u * s.L, b = v * s.W, x = s.x + a * sn + b * c, z = s.z + a * c - b * sn; pine(T, x, SEA + lake.high(P, x, z), z, h, key + 9000 + s.k * 50 + q++); }
      else for (let a = -s.L; a <= s.L; a += g) for (let b = -s.W; b <= s.W; b += g) { const id = key + 20000 + s.k * 1000 + q++, h = (k) => hash(ch('lakeIsleTree'), id, k), u = a + (h(0) - 0.5) * g, v = b + (h(1) - 0.5) * g; if (Math.hypot(u / s.L, v / s.W) > 0.93) continue; const x = s.x + u * sn + v * c, z = s.z + u * c - v * sn, y = SEA + lake.high(P, x, z); if (h(2) < 0.16) pine(T, x, y, z, 13 + 4 * h(3), id); else clump(T, x, y, z, 3.4 + 1.6 * h(3), 6.5 + 5 * h(4), pick(LEAF, h(5)), false, id); } yield; }
    return n;
  }
  function* picture(P) {
    let x0 = Infinity, x1 = -Infinity; const z0 = P.zA - 130, z1 = P.zB + 130; for (let z = P.zA; z <= P.zB; z += 12) { const R = lake.rim(P, z); x0 = Math.min(x0, R.xn); x1 = Math.max(x1, R.xf); } x0 -= 60; x1 += 470;
    const h = new Uint16Array(W * H), c = new Uint8Array(W * H * 4), at = new Map(), half = THREE.DataUtils.toHalfFloat;
    for (let r = 0; r < H; r++) { const z = z0 + ((r + 0.5) / H) * (z1 - z0); for (let q = 0; q < W; q++) {
      const x = x0 + ((q + 0.5) / W) * (x1 - x0), y = lake.high(P, x, z), d = lake.rimD(P, x, z), out = d > 0, isle = d < 0 && y > LAKE + 0.3, wood = isle ? 1 : out ? lake.farWood(P, x, z, y, d) : 0, id = r * W + q, rnd = hash(ch('lakePix'), P.st * 65536 + (r >> 2) * 97 + (q >> 1));
      const tree = wood > 0.5 && !(isle && P.isles.some((s) => s.kind === 'pines' && Math.hypot(x - s.x, z - s.z) < s.L + 4)); h[id] = half(y - LAKE + (tree ? (isle ? 9 : 10.5) + 3 * rnd : 0));
      col.setHex(tree ? pick(LEAF, rnd) : out || isle ? (y - LAKE > 45 ? pick([0x6f7a4c, 0x7b7f55, 0x66704a], rnd) : pick([0x688a3e, 0x6f7c3a, 0x769648], rnd)) : 0x4c5250).multiplyScalar(tree ? 0.5 : 0.92).convertLinearToSRGB(); const o = id * 4; c[o] = col.r * 255; c[o + 1] = col.g * 255; c[o + 2] = col.b * 255; c[o + 3] = 255; }
      if (r % 6 === 5) yield; }
    const tex = (data, format, type) => { const t = new THREE.DataTexture(data, W, H, format, type); t.needsUpdate = true; return t; };
    const high = tex(h, THREE.RedFormat, THREE.HalfFloatType), hue = tex(c, THREE.RGBAFormat, THREE.UnsignedByteType); high.magFilter = high.minFilter = THREE.LinearFilter; hue.colorSpace = THREE.SRGBColorSpace; void at;
    return { high, hue, box: new THREE.Vector4(x0, z0, 1 / (x1 - x0), 1 / (z1 - z0)) };
  }
  function* make(P, v) {
    const T = new Tris(); yield* lake.far(P, T); yield; v.trees = yield* trees(P, T); yield;
    const far = new THREE.Mesh(T.geometry(), land); far.name = 'lakeFar'; far.receiveShadow = true; v.tris = T.p.length / 9; yield;
    const L = lake.sheet(P), p = [], e = []; for (let q = 0; q + 1 < L.length; q++) { const [a0, a1, az, an, af] = L[q], [b0, b1, bz, bn, bf] = L[q + 1]; p.push(a0, Y, az, b0, Y, bz, b1, Y, bz, a0, Y, az, b1, Y, bz, a1, Y, az); const A0 = [a0 - an, af - a0], A1 = [a1 - an, af - a1], B0 = [b0 - bn, bf - b0], B1 = [b1 - bn, bf - b1]; e.push(...A0, ...B0, ...B1, ...A0, ...B1, ...A1); } // (e: m from the shore on either hand)
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(p.map((_, n) => (n % 3 === 1 ? 1 : 0)), 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(p.map(() => 1), 3)); g.setAttribute('aE', new THREE.Float32BufferAttribute(e, 2));
    const top = new THREE.Mesh(g, water); top.name = 'lake'; top.renderOrder = 0.05; yield;
    v.map = yield* picture(P); v.group.add(far, top); v.top = top; group.add(v.group); v.done = true;
  }
  const drop = (v) => { v.group.removeFromParent(); v.group.traverse((o) => o.geometry?.dispose()); v.map?.high.dispose(); v.map?.hue.dispose(); };
  let shown = null;
  function update(i, ms = 2) {
    const f = Math.floor(i); let next = null, best = 1e9; shown = null;
    for (const v of views.values()) { const d = Math.max(v.P.t0[0] - f, f - v.P.t1[1], 0); if (d > AHEAD + 60) { drop(v); views.delete(v.P.st); } else if (d < best && v.done) { best = d; shown = v; } }
    for (let q = 0; q <= AHEAD; q += 50) for (const s of q ? [1, -1] : [1]) { if (next || q > (s > 0 ? AHEAD : AHEAD)) continue; const j = f + s * q, P = lake.own(j) ? lake.plan(j) : null; if (P && !views.has(P.st)) next = P; }
    if (next) { const v = { P: next, group: new THREE.Group() }; v.job = make(next, v); v.group.name = 'lakeside'; views.set(next.st, v); }
    for (const v of views.values()) if (!v.done) { const t = performance.now(), d = Math.max(v.P.t0[0] - f, f - v.P.t1[1], 0); while (!v.job.next().done && (d < 60 || performance.now() - t < ms)); break; }
    if (shown && map.box.value !== shown.map.box) { map.box.value = shown.map.box; map.high.value = shown.map.high; map.hue.value = shown.map.hue;
      const T = lake.things(shown.P), y = T.boats[0], h = T.hotel, j = T.jetty; [[j.x + j.L - 0.5, j.z, 4, 1], [y.x, y.z - 2, 2, 0.8], [y.x, y.z + 2, 2, 0.8], ...[-7, 0, 7].map((u) => [h.x + h.t[0] * u + h.n[0] * 6, h.z + h.t[1] * u + h.n[1] * 6, h.Y - LAKE + 2.6, 0.7])].forEach((v, k) => map.lamps.value[k].set(...v)); } // (the lights its water doubles)
  }
  return { update, views, dispose: () => { for (const v of views.values()) drop(v); views.clear(); }, get shown() { return shown; } };
}
