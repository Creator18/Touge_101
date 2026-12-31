import * as THREE from 'three';
import { straw } from './coast.js';
import { planter } from './pine.js';
import { Cache } from './memory.js';

// Tea fields (design/zones/tea.md): rolling hills combed with long clipped rows, pillow-topped, a thin dark gap between
// each and the next. The hill is a patchwork: one field's rows follow the slope, the next one's climb it. Pale earth
// paths part them, and over them stands a thin wood of frost fans, all looking one way.
//
//   const tea = createTea({ … });
//   tea.own(i, side)            is the land from sample i to i + 1 drawn here (2.4 m out to the shore, or 82 m into the hill)?
//   tea.ground(i, side, o)      its height there (null: not here). o: m from the road's edge
//   tea.tended(i, d)            field or path d metres into the hill? (no tree of mountain.js's stands there)
//   tea.build(i0, i1, land)     (generator) the ground into `land`; returns { rows, wood }
//   tea.dress(i0, i1)           (generator) near the road: the same rows again, rounder and lumpier, over the plain ones
//   tea.things(i0, i1)          frost fans and sheds to stand: [{ kind, x, y, z, yaw, key }]
//   const T = teaMaterial(toon, climate);   teaGeometry(rows)
//
// (i, o): samples along the road, metres out. The ground is a net of points, every other sample along and at OUT[side]
// across; everything on it is placed on its facets (spot). The rows' year is in the shader: new leaf in spring, some
// fields under black nets, dark in summer, bronze in winter. All from hash() and noise(), no rand().

const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x)), mix = (a, b, t) => a + (b - a) * t;
const ease = (a, b, x) => { const t = clamp((x - a) / (b - a)); return t * t * (3 - 2 * t); };
const TOP = 2.4, CELL = 4, COL = 2, INLAND = 20, PITCH = 1.86, WIDE = 0.85;
export const TEA_UP = 82; // m into the hill (a row of mountain.js's ROWS)
// (each holds all of world.js's OFFS, and past INLAND mountain.js's ROWS, or its ends would not meet theirs)
const OUT = { 1: [2.4, 4.2, 5.6, 7.2, 9.5, 12, 15, 17, 20, 24, 28, 34, 40, 45, 50, 56, 62, 68, 75], [-1]: [2.4, 4.2, 5.6, 7.2, 9.5, 12, 15, 17, 20, 24, 28, 33, 38, 44, 50, 57, 65, 73, 82, 92, 102] };
const LINES = { 1: [3.5, 19, 35, 52], [-1]: [3.5, 20, 39, 60, 80, 99] };
const EARTH = [0xa8926a, 0x9e8860, 0xb29c74], UNDER = [0x745c40, 0x7c6347, 0x6c553a], GRASS = [0x6f9a48, 0x7aa551, 0x658f42, 0x86ac58], BANK = [0x5f8640, 0x6a9148, 0x557b3a], CUT = [0x9a8763, 0x8d7a58, 0xa5936e], TRACK = [0xb8ab90, 0xaea186];
const SCRUB = [0x3f6b35, 0x3a6233, 0x4a7539, 0x466b3a];
// A row's section: [share of its width, height].
const FAR = [[0, -0.1], [0.1, 0.6], [0.5, 0.84], [0.9, 0.6], [1, -0.1]], FAR2 = [[0, -0.1], [0.14, 0.7], [0.86, 0.7], [1, -0.1]];
const NEAR = [[-0.02, -0.12], [0.02, 0.58], [0.2, 0.86], [0.5, 0.96], [0.8, 0.86], [0.98, 0.58], [1.02, -0.12]];

export function createTea({ S, DS, HALF, MTN, VAL, SEA, landPt, section, mountain, tea, liftY, elevation, noise, hash, ch }) {
  const memo = (max, f) => { const m = new Cache(); return (k) => { let v = m.get(k); if (v === undefined) { if (m.size > max) m.clear(); m.set(k, v = f(k)); } return v; }; };
  const base = (i, side) => HALF + (side === VAL ? S(i).lay : 0);
  const drop = (Y, z) => { const e = elevation(z); return Y >= e ? Y - e : Y <= SEA ? Y : SEA + ((Y - SEA) * -SEA) / Math.max(1, e - SEA); }; // (what lift() will make Y of)
  const up = (p, dy) => [p[0], drop(liftY(p[1], p[2]) + dy, p[2]), p[2]];
  const along = (sec, off) => { let k = 1; while (k < sec.length - 1 && sec[k][0] < off) k++; const a = sec[k - 1], b = sec[k]; return mix(a[1], b[1], clamp((off - a[0]) / Math.max(1e-6, b[0] - a[0]))); };
  const cell = memo(20000, (key) => { const q = key >> 1, side = key & 1 ? VAL : MTN; if (side === MTN && !(mountain.on(Math.floor((q * CELL) / 8)) && mountain.on(Math.floor((q * CELL + 3) / 8)))) return false; for (let n = 0; n <= CELL; n++) if (!tea(q * CELL + n, side)) return false; return true; });
  const own = (i, side) => cell(Math.floor(i / CELL) * 2 + (side === VAL ? 1 : 0));

  // ---- the plan of one run of fields, tunnel to tunnel ----
  const runs = new Cache();
  function run(i, side) {
    if (!own(i, side)) return null;
    let a = Math.floor(i / CELL) * CELL, b = a + CELL; const s1 = side === VAL ? 1 : 0, hit = runs.get(a * 2 + s1); if (hit) return hit;
    while (own(a - 1, side)) a -= CELL; while (own(b, side)) b += CELL;
    const R = plan(a, b, side); if (runs.size > 4000) runs.clear();
    for (let q = a; q < b; q += CELL) runs.set(q * 2 + s1, R);
    return R;
  }
  function plan(a, b, side) {
    const L = LINES[side], T = L.length - 1, key = ch(`tea${side}`) + a * 3, h = (p, q, r = 0) => hash(key + r * 7919, p, q);
    const lineO = (k, i) => (k === 0 ? L[0] : L[k] + 3.2 * noise(`teaLine${side}`, i + k * 53, 26) + 0.7 * noise(`teaLine2${side}`, i + k * 31, 8));
    const lanes = []; for (let n = Math.floor(a / 88); n * 88 < b; n++) { const i = n * 88 + 14 + 56 * h(n, 1, 1); if (i > a + 14 && i < b - 14) lanes.push(i); } // a farm track, right up through them all
    const blocks = Array.from({ length: T }, (_, k) => {
      const cuts = [{ i: a + 3, w: 0, s: 0 }], ends = [...lanes.map((i) => ({ i, w: 0.9, s: 0.1, lane: true })), { i: b - 3, w: 0, s: 0 }];
      for (const e of ends) { const from = cuts.at(-1).i, len = e.i - from, n = Math.max(1, Math.round(len / (17 + 6 * h(k, Math.round(from), 2)))); for (let q = 1; q < n; q++) cuts.push({ i: from + (len * (q + 0.45 * (h(k, Math.round(from) + q, 3) - 0.5))) / n, w: 0.55, s: 0.8 * (h(k, Math.round(from) + q, 4) - 0.5) }); cuts.push(e); }
      const B = []; let turned = h(k, 7, 5) < 0.5;
      for (let q = 0; q + 1 < cuts.length; q++) {
        const l = cuts[q], r = cuts[q + 1], u = (n) => h(k * 64 + n, Math.round(l.i), 6), len = r.i - l.i; if (len < 3) continue;
        turned = u(0) < (turned ? 0.25 : 0.45); // (seldom two together that climb)
        const kind = side === MTN && k > 1 && u(1) < 0.13 ? 'wood' : k > 0 && u(1) > 0.93 ? 'grass' : k < 2 && u(1) > 0.89 && len > 8 ? 'shed' : 'tea';
        const add = (l, r, kind) => B.push({ k, l, r, kind, turned, h: u(2), key: Math.round(l.i) * 16 + k, i0: l.i, i1: r.i });
        if (kind === 'shed') { const c = { i: r.i - 5.5, w: 0.3, s: 0 }; add(l, c, 'tea'); add(c, r, 'shed'); } else add(l, r, kind);
      }
      return B;
    });
    return { a, b, side, T, lineO, key, blocks, lanes };
  }
  const edgeAt = (R, c, k, o) => c.i + (c.s * (o - (LINES[R.side][k] + LINES[R.side][k + 1]) / 2)) / DS; // (a path slants a little)
  // What is at (i, o): a field, a path …
  function what(R, i, o) {
    if (o < 4.2 || o > R.lineO(R.T, i) || i < R.a + 3 || i > R.b - 3) return { kind: 'edge' };
    let k = 0; while (k < R.T - 1 && o > R.lineO(k + 1, i)) k++;
    for (const l of R.lanes) if (Math.abs(i - edgeAt(R, { i: l, s: 0.1 }, k, o)) < 0.95) return { kind: 'lane' };
    for (const B of R.blocks[k]) if (i >= edgeAt(R, B.l, k, o) + B.l.w && i <= edgeAt(R, B.r, k, o) - B.r.w) return o > R.lineO(k + 1, i) - 1.3 ? { kind: 'path' } : B;
    return { kind: 'path' };
  }

  // ---- the ground ----
  const ends = (R, i) => Math.min(i - R.a, R.b - i);
  const column = memo(9000, (key) => { // the net's points at sample i
    const side = key & 1 ? VAL : MTN, i = key >> 1, R = run(i, side) ?? run(i - 1, side), sec = section(i, side), e = ease(0, 16, ends(R, i));
    return OUT[side].map((o) => {
      if (side === MTN && o > INLAND) return mountain.at(i, o - INLAND);
      const w = side === VAL ? e * ease(5, 24, o) * (1 - ease(46, 74, o)) : 0;
      return landPt(i, side, base(i, side) + o, along(sec, base(i, side) + o) + (w > 0 ? w * (1.3 + 3.3 * noise('teaHill', i + o * 0.14, 30) + 1.1 * noise('teaHill2', i - o * 0.1, 12)) : 0) + (side === VAL && o > 50 && o < 75 ? e * ease(50, 58, o) * (1 - ease(66, 75, o)) * 4.2 * noise('teaBank', i + o * 0.25, 8) : 0));
    });
  });
  const net = (i, side) => column(i * 2 + (side === VAL ? 1 : 0));
  function spot(i, side, o) { // [x, y, z] on the facets
    const c = Math.floor(i / COL + 1e-9) * COL, t = (i - c) / COL, Q = OUT[side], A = net(c, side), B = t > 1e-9 ? net(c + COL, side) : A; let k = 0; while (k < Q.length - 2 && o > Q[k + 1]) k++;
    const u = clamp((o - Q[k]) / (Q[k + 1] - Q[k])), a = A[k], b = B[k], d = A[k + 1], e = B[k + 1];
    return [0, 1, 2].map((n) => (u <= t ? a[n] + t * (b[n] - a[n]) + u * (e[n] - b[n]) : a[n] + u * (d[n] - a[n]) + t * (e[n] - d[n])));
  }
  const ground = (i, side, o) => (o < TOP || o > OUT[side].at(-1) || !own(i, side) ? null : spot(i, side, o)[1]);
  const tended = (i, d) => { if (d > TEA_UP + 1.5 || !own(i, MTN)) return false; const R = run(i, MTN), w = what(R, i, d + INLAND); return w.kind !== 'wood' && !(w.kind === 'edge' && d > 40); };

  // ---- the rows ----
  // Every row of the run's fields that starts in i0 … i1, as a line of [i, o] a step apart, and which way its width lies.
  function* lines(R, i0, i1, step, reach = 1e3) {
    for (const B of R.blocks.flat()) {
      if (B.kind !== 'tea' || B.i0 < i0 || B.i0 >= i1 || LINES[R.side][B.k] > reach) continue;
      const n0 = Math.floor(B.i0), n1 = Math.ceil(B.i1), za = landPt(n0, R.side, HALF + 8, 0)[2], zb = landPt(n1, R.side, HALF + 8, 0)[2], lean = clamp(Math.abs(zb - za) / ((n1 - n0) * DS), 0.55, 1); // (the land runs straight out from a slanting road: rows spaced by i or o would crowd)
      const l = (o) => edgeAt(R, B.l, B.k, o) + B.l.w, r = (o) => edgeAt(R, B.r, B.k, o) - B.r.w;
      if (B.turned) {
        const gap = PITCH / lean / DS, mid = (LINES[R.side][B.k] + LINES[R.side][B.k + 1]) / 2, skew = (B.l.s + B.r.s) / 2; let n = 0;
        for (let i = l(mid) + gap / 2; i < r(mid) - gap * 0.4; i += gap, n++) {
          const at = (o) => i + (skew * (o - mid)) / DS, P = [], o0 = R.lineO(B.k, i) + 0.5 + 0.5 * hash(R.key + 1, B.key, n), o1 = Math.min(reach + 3, R.lineO(B.k + 1, i) - 1.5 - 0.6 * hash(R.key + 2, B.key, n)), N = Math.max(2, Math.round((o1 - o0) / (step * DS)));
          if (o1 - o0 < 3) continue; for (let q = 0; q <= N; q++) { const o = mix(o0, o1, q / N); P.push([at(o), o]); }
          yield { P, wi: WIDE / lean / DS, wo: 0, B, n, id: B.key * 64 + n };
        }
      } else {
        const gap = PITCH / lean;
        for (let n = 0; n < 40; n++) {
          let P = []; const o = (i) => R.lineO(B.k, i) + gap * (n + 0.5), a = l(LINES[R.side][B.k] + gap * n) + 0.35 * hash(R.key + 3, B.key, n), b = r(LINES[R.side][B.k] + gap * n) - 0.35 * hash(R.key + 4, B.key, n), N = Math.max(2, Math.round((b - a) / step)); if (LINES[R.side][B.k] + gap * n > Math.min(reach, LINES[R.side][B.k + 1] + 5)) break;
          for (let q = 0; q <= N + 1; q++) { // (cut where the field's far side comes in)
            const i = mix(a, b, Math.min(1, q / N)), ok = q <= N && o(i) + gap * 0.5 < R.lineO(B.k + 1, i) - 1; if (ok) { P.push([i, o(i)]); continue; }
            if (P.length > 2) yield { P, wi: 0, wo: WIDE / lean, B, n, id: B.key * 64 + n }; P = [];
          }
        }
      }
    }
  }
  const Out = () => ({ p: [], q: [] });
  function row(out, R, { P, wi, wo, B, id }, shape, lump) {
    const N = P.length - 1, rings = P.map(([i, o], n) => {
      const end = n === 0 || n === N, k = end ? 0.72 : 1, l = spot(i - wi * k, R.side, o - wo * k), r = spot(i + wi * k, R.side, o + wo * k);
      return shape.map(([f, y], m) => up([mix(l[0], r[0], f), mix(l[1], r[1], f), mix(l[2], r[2], f)], y <= 0 ? y : y * (end ? 0.74 : 1) * (1 + lump * (hash(ch('teaLump'), id * 8 + m, Math.round(i * 5 + o * 7)) - 0.42))));
    });
    const heart = rings.map((r) => [0, 1, 2].map((n) => (r[0][n] + r.at(-1)[n]) / 2)); // (what its faces look away from)
    const put = (x, y, z, ha, hb, hc, m, n) => { const c = heart[n], ux = y[0] - x[0], uy = y[1] - x[1], uz = y[2] - x[2], vx = z[0] - x[0], vy = z[1] - x[1], vz = z[2] - x[2], out1 = (uy * vz - uz * vy) * (x[0] - c[0]) + (uz * vx - ux * vz) * (x[1] - c[1]) + (ux * vy - uy * vx) * (x[2] - c[2]) > 0;
      for (const [e, hh, mm] of out1 ? [[x, ha, m[0]], [y, hb, m[1]], [z, hc, m[2]]] : [[x, ha, m[0]], [z, hc, m[2]], [y, hb, m[1]]]) { out.p.push(...e); out.q.push(hh, mm, 0, B.h); } };
    const H = shape.map(([, y]) => Math.max(0, y) / 0.96), len = (n) => n * 2.1 + (id % 97);
    for (let n = 0; n < N; n++) for (let m = 0; m < shape.length - 1; m++) {
      const A = rings[n], C = rings[n + 1], s = (n + m) & 1;
      if (s) { put(A[m], A[m + 1], C[m + 1], H[m], H[m + 1], H[m + 1], [len(n), len(n), len(n + 1)], n); put(A[m], C[m + 1], C[m], H[m], H[m + 1], H[m], [len(n), len(n + 1), len(n + 1)], n); } else { put(A[m], A[m + 1], C[m], H[m], H[m + 1], H[m], [len(n), len(n), len(n + 1)], n); put(A[m + 1], C[m + 1], C[m], H[m + 1], H[m + 1], H[m], [len(n), len(n + 1), len(n + 1)], n); }
    }
    for (const [ring, n] of [[rings[0], 1], [rings[N], N - 1]]) for (let m = 1; m < shape.length - 1; m++) put(ring[0], ring[m], ring[m + 1], 0, H[m] * 0.6, H[m + 1] * 0.6, [len(0), len(0), len(0)], n);
  }

  function* build(i0, i1, land) {
    const rows = Out(); let wood = null;
    const tint = (list, a, b, by = 0.1) => new THREE.Color(list[Math.floor(hash(ch('teaHue'), a, b) * list.length)]).multiplyScalar(1 - by / 2 + by * hash(ch('teaTone'), a, b));
    for (const side of [VAL, MTN]) {
      const Q = OUT[side], K = Q.length - 1, done = new Set();
      for (let i = i0; i < i1; i += COL) {
        const R = run(i, side); if (!R) continue; done.add(R);
        const A = net(i, side), B = net(i + COL, side), N1 = net(i + 1, side);
        const hue = (k, s) => {
          const o = (Q[k] + Q[k + 1]) / 2 + (s ? 0.17 : -0.17) * (Q[k + 1] - Q[k]), w = what(R, i + (s ? 0.67 : 1.33), o), id = i * 32 + k * 2 + s;
          if (w.kind === 'lane') return tint(TRACK, id, side); if (w.kind === 'tea') return tint(UNDER, id, side); if (w.kind === 'path') return tint(EARTH, id, side); if (w.kind === 'wood') return tint([0x36512d, 0x3b5830], id, side);
          if (side === VAL && o > 53) { const p = A[k], q = B[k + 1], steep = Math.abs(p[1] - q[1]) / Math.hypot(p[0] - q[0], p[2] - q[2]); if (steep > 0.75 && noise('teaCut', i + o * 0.6, 13) + 0.12 * (hash(ch('teaCutAt'), id, 0) - 0.5) > 0.24) return tint(CUT, id, side, 0.16); return straw(tint(BANK, id, side, 0.14)); }
          return straw(tint(GRASS, id, side));
        };
        for (let k = 0; k < K; k++) {
          if (k === 0) { land.tri(A[0], N1[0], A[1], hue(0, 0)); land.tri(N1[0], B[1], A[1], hue(0, 1)); land.tri(N1[0], B[0], B[1], hue(0, 0)); continue; } // (every sample along the verge)
          if (k === K - 1 && side === VAL) { land.tri(A[k], N1[k + 1], A[k + 1], hue(k, 0)); land.tri(A[k], B[k], N1[k + 1], hue(k, 1)); land.tri(B[k], B[k + 1], N1[k + 1], hue(k, 0)); continue; } // (and the shore)
          land.tri(A[k], B[k], B[k + 1], hue(k, 0)); land.tri(A[k], B[k + 1], A[k + 1], hue(k, 1));
        }
      }
      yield;
      for (const R of done) {
        let n = 0; for (const l of lines(R, i0, i1, COL)) { row(rows, R, l, l.B.k < 2 ? FAR : FAR2, 0.05); if (++n % 60 === 0) yield; }
        if (side === VAL) { // the bank down to the shore: bushes in clumps, a pine or two
          wood ??= planter({ hash, ch, rise: (z) => (y0, dy) => drop(liftY(y0, z) + dy, z), name: 'teaPine' });
          for (let i = Math.max(i0, R.a); i < Math.min(i1, R.b); i += 1) for (let q = 0; q < 2; q++) {
            const h = (n) => hash(ch('teaScrub'), i * 2 + q, n), o = 55 + 21 * h(0), m = i + h(1); if (h(2) > ease(-0.1, 0.35, noise('teaScrubs', i + o * 0.4, 9)) * 0.9 || m > R.b - 1) continue;
            const [x, y, z] = spot(m, side, Math.min(o, 74.5)), r = 0.9 + 1.5 * h(3) * h(3) + 0.3 * h(4), C = new THREE.Color(SCRUB[Math.floor(h(5) * 4)]); wood.place(bush(Math.floor(h(6) * 6)), x, y + 0.1, z, r, r * 0.8, C, 0.92 + 0.16 * h(7), h(8));
          }
          for (let i = Math.ceil(Math.max(i0, R.a + 4) / 5) * 5; i < Math.min(i1, R.b - 4); i += 5) if (hash(ch('teaPines'), i, 0) < 0.75 * ease(0.1, 0.4, noise('teaPineAt', i, 24))) { const o = 53.5 + 6 * hash(ch('teaPines'), i, 1), [x, y, z] = spot(i, side, o); wood.pine(x, y - 0.3, z, 5 + 3.5 * hash(ch('teaPines'), i, 2), i); }
        }
        yield;
      }
    }
    return { rows: rows.p.length ? rows : null, wood: wood?.pos.length ? wood : null };
  }
  let bushes = null; // (rounded clumps: six sides, two bands)
  function bush(n) {
    if (!bushes) { let s = 17; const u = () => { const v = Math.sin(s++ * 77.1) * 43758.5453; return v - Math.floor(v); };
      bushes = Array.from({ length: 6 }, () => { const g = [[0.85, -0.4], [1.02, 0.15], [0.55, 0.62]].map(([r, y]) => Array.from({ length: 6 }, (_, k) => { const a = ((k + 0.4 * (u() - 0.5)) / 6) * 6.283, q = r * (0.82 + 0.36 * u()); return [Math.cos(a) * q, y + 0.2 * (u() - 0.5), Math.sin(a) * q]; })), top = [0.2 * (u() - 0.5), 0.84, 0.2 * (u() - 0.5)], F = [];
        for (let k = 0; k < 6; k++) { const j = (k + 1) % 6; for (let b = 0; b < 2; b++) { const s = [0.74, 0.96][b]; F.push({ v: [...g[b][k], ...g[b + 1][k], ...g[b][j]], s }, { v: [...g[b][j], ...g[b + 1][k], ...g[b + 1][j]], s: s * 0.96 }); } F.push({ v: [...g[2][k], ...top, ...g[2][j]], s: 1.12 }); } return F; }); }
    return bushes[n];
  }
  function* dress(i0, i1) {
    const out = Out(), reach = 15;
    for (const side of [VAL, MTN]) { const done = new Set(); for (let i = i0; i < i1; i += CELL) { const R = run(i, side); if (R) done.add(R); }
      for (const R of done) { let n = 0; for (const l of lines(R, i0, i1, 0.8, reach)) { row(out, R, l, NEAR, 0.13); if (++n % 30 === 0) yield; } } }
    return out.p.length ? out : null;
  }
  function things(i0, i1) {
    const out = [];
    for (const side of [VAL, MTN]) { const done = new Set(); for (let i = i0; i < i1; i += CELL) { const R = run(i, side); if (R) done.add(R); }
      for (const R of done) for (const B of R.blocks.flat()) {
        if (B.i0 < i0 || B.i0 >= i1) continue; const mid = (LINES[side][B.k] + LINES[side][B.k + 1]) / 2, h = (n) => hash(ch('teaThing'), B.key * 2 + (side === VAL ? 1 : 0), n), f = S(Math.round(B.i0)).h;
        if (B.kind === 'shed') { const i = (B.i0 + B.i1) / 2, o = R.lineO(B.k, i) + 5.5, [x, y, z] = spot(i, side, o); out.push({ kind: 'shed', x, y, z, i, o, side, yaw: f + (side === VAL ? -Math.PI / 2 : Math.PI / 2) + 0.3 * (h(1) - 0.5), key: B.key }); }
        if (B.kind !== 'tea') continue;
        const n = Math.max(1, Math.round((B.i1 - B.i0) / 11)); for (let q = 0; q < n; q++) { const i = mix(B.i0, B.i1, (q + 0.5 + 0.3 * (h(q * 3) - 0.5)) / n), o = R.lineO(B.k, i) + (B.k === 0 ? 7 : 8) + 5 * (h(q * 3 + 1) - 0.5), [x, y, z] = spot(i, side, o); out.push({ kind: 'fan', x, y, z, i, o, side, yaw: 0.5 + 0.35 * (h(q * 3 + 2) - 0.5), key: B.key * 8 + q }); }
      } }
    return out;
  }
  const marks = (a, b, side = VAL) => { const R = run(a, side); return R ? R.blocks.flat().filter((B) => B.i0 >= a && B.i0 < b).map((B) => ({ kind: B.kind, tier: B.k, climbs: B.turned, from: Math.round(B.i0 * DS), to: Math.round(B.i1 * DS), h: +B.h.toFixed(2) })) : []; };
  return { own, ground, tended, build, dress, things, marks };
}

export function teaGeometry(o) {
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(o.p, 3)); g.setAttribute('aT', new THREE.Float32BufferAttribute(o.q, 4)); g.computeVertexNormals();
  return g;
}

export function teaMaterial(toon, CL) {
  const m = toon({}); m.userData.outlineParameters = { visible: false };
  m.onBeforeCompile = (sh) => {
    Object.assign(sh.uniforms, { uSeason: CL.uSeason, uSnow: CL.uSnow, uWet: CL.uWetLand });
    // aT: how high on the row (0 … 1), metres along it, (free), the field's own number
    sh.vertexShader = 'attribute vec4 aT; varying vec4 vT; varying vec3 vWp;\n' + sh.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n vT = aT; vWp = (modelMatrix * vec4(position, 1.0)).xyz;');
    sh.fragmentShader = `uniform vec4 uSeason; uniform float uSnow, uWet; varying vec4 vT; varying vec3 vWp;
      float tCorner(vec2 p) { p = mod(p, 289.0); return fract(sin(dot(p, vec2(12.9898, 78.233))) * 43758.5453); }
      float tFacets(vec2 p) { p += (p.x + p.y) * 0.366; vec2 i = floor(p), f = p - i;
        return f.x > f.y ? tCorner(i) * (1.0 - f.x) + tCorner(i + vec2(1.0, 0.0)) * (f.x - f.y) + tCorner(i + 1.0) * f.y : tCorner(i) * (1.0 - f.y) + tCorner(i + vec2(0.0, 1.0)) * (f.y - f.x) + tCorner(i + 1.0) * f.x; }
      ` + sh.fragmentShader.replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>
      {
        float h = vT.w, y = vT.x, v = fract(h * 13.0); vec4 s = uSeason; vec3 wN = normalize((vec4(normal, 0.0) * viewMatrix).xyz);
        float near = 1.0 - smoothstep(0.12, 0.5, length(fwidth(vWp.xz))), leaf = tFacets(vec2(vWp.x + vWp.y * 0.7, vWp.z - vWp.y * 0.5) * 3.6), patch1 = tFacets(vWp.xz * 0.16 + h * 30.0);
        vec3 spring = mix(vec3(0.235, 0.42, 0.065), vec3(0.34, 0.48, 0.085), v), summer = mix(vec3(0.13, 0.29, 0.055), vec3(0.19, 0.34, 0.06), v), fall = mix(vec3(0.14, 0.255, 0.06), vec3(0.2, 0.28, 0.07), v), winter = mix(vec3(0.135, 0.2, 0.075), vec3(0.2, 0.2, 0.09), v);
        summer = mix(summer, vec3(0.3, 0.33, 0.1), step(0.8, h)); // (just picked)
        vec3 top = spring * s.x + summer * s.y + fall * s.z + winter * s.w, side1 = vec3(0.075, 0.165, 0.04) * s.x + vec3(0.06, 0.145, 0.04) * s.y + vec3(0.065, 0.13, 0.04) * s.z + vec3(0.075, 0.115, 0.05) * s.w;
        float band = y > 0.86 ? 1.0 : y > 0.6 ? 0.8 : 0.0; vec3 c = mix(side1, top, band);
        c *= (0.94 + 0.12 * step(0.55, patch1)) * (1.0 + near * (0.2 * step(0.58, leaf) - 0.17 * step(leaf, 0.42)));
        c = mix(c * 0.5, c, smoothstep(0.02, 0.3, y));
        vec3 nets = mix(vec3(0.03, 0.034, 0.04), vec3(0.085, 0.093, 0.105), step(0.6, y)) * (0.9 + 0.2 * step(0.5, leaf)); c = mix(c, nets, step(h, 0.13) * step(0.5, s.x)); // (spring: shaded for the finest tea)
        c = mix(c, vec3(0.86, 0.89, 0.95), uSnow * smoothstep(0.45, 0.75, wN.y));
        diffuseColor.rgb = c * (1.0 - 0.3 * uWet);
      }`);
  };
  m.customProgramCacheKey = () => 'tea';
  return m;
}
