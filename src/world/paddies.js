import { WATER, WATER_GLSL } from './water.js';
import * as THREE from 'three';
import { straw } from './coast.js';
import { planter } from './pine.js';
import { Cache } from './memory.js';

// Rice paddies (design/zones/paddy.md): a village's land on both sides of the road, stepping down to a bluff over the
// sea on one side and gently up to the wood on the other. Every field is dead level, held by a grassy bank (aze) or a
// stone wall; between them lie the houses' yards, a farm lane now and then, and the grass beside the railway.
//
//   const paddies = createPaddies({ … });
//   paddies.own(i, side)            is the land from sample i to i + 1 drawn here (from TOP m out)?
//   paddies.ground(i, side, o)      its height there (null: not here). o: m from the road's edge
//   paddies.build(i0, i1, land)     (generator) ground into `land`; returns { fields, wood }
//   paddies.dress(i0, i1)           (generator) close to: seedlings, ears, drying racks, scarecrows, egrets
//   const P = paddyMaterials(toon, climate);   P.field, P.stand: materials   P.tick(seconds)   paddyGeometry(out)
//
// The fields' year is in the shader: flooded and planted in spring, tall and green in summer, gold in the fall (some
// cut, their sheaves on racks), stubble in winter. So a field is one mesh all year.
//
// (i, o): samples along the road, metres out. Tiers run along the road between wandering lines; each is cut across
// into cells. Heights are worked out as they will stand (Y, with the road's rise and fall in them) and turned back
// with drop() for the land mesh, which lift() raises again: or a field beside a climbing road would tilt.
// All from hash() and noise(), no rand().

const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x)), mix = (a, b, t) => a + (b - a) * t;
const ease = (a, b, x) => { const t = clamp((x - a) / (b - a)); return t * t * (3 - 2 * t); };
const TOP = 2.4, CELL = 4, INLAND = 20;
const LINES = { 1: [TOP, 11, 20.5, 31, 42, 54, 67, 80.5, 95], [-1]: [TOP, 10.5, 20, 30, 41, 53.5, 67, 82] };
const BANKTOP = [0x9aa862, 0x8f9f58, 0xa3ae6c], RISER = [0x5f8640, 0x6a9148, 0x557b3a, 0x739a4e], YARD = [0xa89a7a, 0x9f9172, 0xb1a384], MEADOW = [0x6f9a48, 0x7aa551, 0x658f42];
const WALL = [0x8d897c, 0x7f7b70, 0x9a9688, 0x73706a], TRACK = [0xb3a98f, 0xaaa088, 0xbbb198], ROCK = [0x978d7e, 0x8a8175, 0xa19787, 0x7e766b], WETROCK = [0x625c52, 0x6b655a, 0x585349];

export function createPaddies({ S, DS, HALF, MTN, VAL, SEA, OFFS, landPt, section, sectionRaw, mountain, village, liftY, elevation, houses, rail, seaEdge, noise, hash, ch }) {
  const base = (i, side) => HALF + (side === VAL ? S(i).lay : 0);
  const drop = (Y, z) => { const e = elevation(z); return Y >= e ? Y - e : Y <= SEA ? Y : SEA + ((Y - SEA) * -SEA) / Math.max(1, e - SEA); };
  const along = (sec, off) => { let k = 1; while (k < sec.length - 1 && sec[k][0] < off) k++; const a = sec[k - 1], b = sec[k]; return mix(a[1], b[1], clamp((off - a[0]) / Math.max(1e-6, b[0] - a[0]))); };
  const own4 = new Cache();
  function own(i, side) {
    const q = Math.floor(i / CELL), key = q * 2 + (side === VAL ? 1 : 0); let v = own4.get(key);
    if (v === undefined) { v = side === VAL || mountain.on(Math.floor((q * CELL) / 8)) && mountain.on(Math.floor((q * CELL + 3) / 8)); for (let n = 0; n <= CELL && v; n++) v = village(q * CELL + n); if (own4.size > 20000) own4.clear(); own4.set(key, v); }
    return v;
  }
  // Where (i, o) is, i between samples too; and the plain ground's height there, as it will stand.
  const spot = (i, side, o) => { const p = o > INLAND && side === MTN ? mountain.at(i, o - INLAND) : landPt(i, side, base(i, side) + o, 0); return [p[0], p[2]]; };
  const place = (i, side, o) => { const f = Math.floor(i + 1e-6), t = i - f, a = spot(f, side, o); if (t < 1e-5) return a; const b = spot(f + 1, side, o); return [mix(a[0], b[0], t), mix(a[1], b[1], t)]; };
  const flat = (f, side, o, raw) => (o > INLAND + 1e-6 && side === MTN ? mountain.at(f, o - INLAND)[1] : along((raw ? sectionRaw : section)(f, side), base(f, side) + o));
  const plainY = (i, side, o, raw = true) => { const f = Math.floor(i + 1e-6), t = i - f, y = t < 1e-5 ? flat(f, side, o, raw) : mix(flat(f, side, o, raw), flat(f + 1, side, o, raw), t); return liftY(y, place(i, side, o)[1]); };

  // ---- the plan of one run of paddies, tunnel to tunnel ----
  const runs = new Cache();
  function run(i, side) {
    if (!own(i, side)) return null;
    let a = Math.floor(i / CELL) * CELL, b = a + CELL; const k0 = a * 2 + (side === VAL ? 1 : 0), hit = runs.get(k0); if (hit) return hit;
    while (own(a - 1, side)) a -= CELL; while (own(b, side)) b += CELL;
    const R = plan(a, b, side); if (runs.size > 4000) runs.clear();
    for (let q = a; q < b; q += CELL) runs.set(q * 2 + (side === VAL ? 1 : 0), R);
    return R;
  }
  const locate = (x, z, side, hint) => { // (i, o) of a world point
    for (let n = 0; n < 60; n++) { const f = hint + (n & 1 ? -(n + 1) / 2 : n / 2), a = landPt(f, side, base(f, side) + 6, 0), b = landPt(f + 1, side, base(f + 1, side) + 6, 0); if ((z - a[2]) * (z - b[2]) <= 0 && a[2] !== b[2]) { const t = (z - a[2]) / (b[2] - a[2]); return [f + t, 6 + side * (x - mix(a[0], b[0], t))]; } }
    return [hint, 10];
  };
  function plan(a, b, side) {
    const L = LINES[side], T = L.length - 1, key = ch(`paddy${side}`) + a * 3, h = (p, q, r = 0) => hash(key + r * 7919, p, q);
    // The lines between the tiers wander; the first and the last keep to the land's own rows. By a house they turn aside
    // to hold its yard: next to the road, or behind one row of fields.
    const memo = new Map();
    const lineO = (k, i) => {
      if (k === 0 || k === T) return L[k]; const id = k * 1e6 + Math.round((i - a) * 256), hit = memo.get(id); if (hit !== undefined) return hit;
      let o = L[k] + 2.7 * noise(`paddyLine${side}`, i + k * 47, 21) + 0.8 * noise(`paddyLine2${side}`, i + k * 31, 7);
      if (k < 3) { let W = 0, sum = 0; for (const q of houseList) { const w = 1 - ease(0, 9, Math.max(q.i0 - i, i - q.i1)), want = q.back ? (k === 1 ? q.o0 - 0.2 : q.o1 + 0.2) : k === 1 ? q.o1 + 0.2 : o; if (w > 0) { sum += w * w * want; W += w * w; } } if (W > 0) o = mix(o, sum / W, Math.min(1, W)); }
      if (k > 1) o = Math.max(o, lineO(k - 1, i) + 6.5); memo.set(id, o); return o;
    };
    const houseList = [];
    for (const s of houses(a, b, side)) { // (its plot, in (i, o))
      const c = [[-1, -1], [1, -1], [-1, 1], [1, 1]].map(([u, v]) => { const [x, z] = s.frame(u * (s.w / 2 + 5.2), v < 0 ? -s.d / 2 - 1.6 : s.d / 2 + 3); return locate(x, z, side, s.i); });
      const lr = [[c[0], c[2]], [c[1], c[3]]].sort((p, q) => p[0][0] + p[1][0] - q[0][0] - q[1][0]).map(([p, q]) => (o) => mix(q[0], p[0], clamp((o - q[1]) / (p[1] - q[1] || 1), -0.25, 1.15))); // (its two sides: i at o)
      houseList.push({ i0: Math.floor(Math.min(...c.map((q) => q[0]))), i1: Math.ceil(Math.max(...c.map((q) => q[0]))), o0: Math.min(...c.map((q) => q[1])), o1: Math.max(...c.map((q) => q[1])), s, lr });
    }
    for (const q of houseList) q.back = q.o0 > TOP + 5.5;
    houseList.sort((p, q) => p.i0 - q.i0);
    const track = rail((a + b) / 2, (b - a) / 2 + 20), lanes = [];
    for (let n = Math.floor(a / 74); n * 74 < b; n++) { // a farm lane, where no yard is in its way
      for (let t = 0; t < 8; t++) { const i = n * 74 + 12 + Math.floor(50 * hash(ch(`paddyLane${side}`), n, t)); if (i > a + 12 && i < b - 14 && !(track && Math.abs(i - track.i) < 26) && !houseList.some((q) => i + 6 > q.i0 && i - 5 < q.i1)) { lanes.push(i); break; } }
    }
    const cells = Array.from({ length: T }, () => []);
    for (let k = 0; k < T; k++) {
      const blocks = lanes.map((i) => ({ kind: 'lane', i0: i, i1: i + 2 }));
      if (track) for (let i = track.i - 12; i < track.i + 12; i += 4) if (i >= a && i + 4 <= b) blocks.push({ kind: 'grass', i0: i, i1: i + 4 }); // (in pieces, for its facets)
      for (const q of houseList) { const m = (q.i0 + q.i1) / 2; if (k === (q.back ? 1 : 0)) {
        const E = [k, k + 1].map((n) => q.lr.map((f, e) => (e ? Math.ceil : Math.floor)(f(lineO(n, m)) + (e ? -0.2 : 0.2)))), at = (v) => clamp(v, a, b); // (its sides as the plot lies)
        blocks.push({ kind: 'yard', i0: at(E[0][0]), i1: at(E[0][1]), j0: at(E[1][0]), j1: at(E[1][1]), s: q.s }); } }
      if (k === 0) for (const q of houseList) if (q.back) { const i = clamp(Math.round(q.lr[0](q.o0) * 0.5 + q.lr[1](q.o0) * 0.5), a + 3, b - 5); blocks.push({ kind: 'lane', i0: i, i1: i + 1 }); } // (the way in)
      blocks.sort((p, q) => p.i0 - q.i0);
      const put = (c) => { c.k = k; c.n = cells[k].length; c.j0 ??= c.i0; c.j1 ??= c.i1; cells[k].push(c); };
      const fill = (p, q, pj, qj) => { // fields from p to q (pj to qj on the far line), longer where the land is level
        if (q <= p && qj <= pj) return; if (Math.min(q - p, qj - pj) < 3) { put({ kind: 'grass', i0: p, i1: q, j0: pj, j1: qj }); return; }
        const stride = [10, 13, 11, 14, 12, 15, 11, 13][k] * (side === MTN ? 0.9 : 1), n = Math.max(1, Math.round((q - p) / stride)), at = [p];
        for (let e = 1; e < n; e++) at.push(Math.round(p + ((q - p) * (e + 0.5 * (h(k, p + e) - 0.5))) / n)); at.push(q);
        const cuts = [p]; const o = (lineO(k, p) + lineO(k + 1, p)) / 2;
        for (let e = 0; e < n; e++) { const u = at[e], v = at[e + 1], E = Math.abs(plainY(u, side, o) - plainY(v, side, o)), m = clamp(Math.ceil(E / (k < 2 ? 1.25 : 1.7)), 1, Math.max(1, Math.floor((v - u) / 4))); for (let t = 1; t <= m; t++) cuts.push(Math.round(mix(u, v, t / m))); }
        let j = pj; for (let e = 0; e + 1 < cuts.length; e++) { const end = cuts[e + 1], last = e + 2 === cuts.length, t = (end - p) / (q - p), j1 = last ? qj : Math.max(j + 2, Math.min(qj - 2 * (cuts.length - e - 2), Math.round(end + mix(pj - p, qj - q, t) + (end - cuts[e] > 5 ? 2.4 * (h(k + 9, end) - 0.5) : 0)))); put({ kind: 'field', i0: cuts[e], i1: end, j0: j, j1 }); j = j1; }
      };
      let at = a, aj = a;
      for (const q of blocks) { const J0 = q.j0 ?? q.i0, J1 = q.j1 ?? q.i1; if (q.i1 <= at || J1 <= aj) continue; let p = Math.max(q.i0, at), pj = Math.max(J0, aj); if (p - at < 1 || pj - aj < 1) { if (p - at < 3 && pj - aj < 3) { p = at; pj = aj; } } fill(at, p, aj, pj); put({ ...q, i0: p, j0: pj, i1: q.i1, j1: J1 }); at = q.i1; aj = J1; }
      fill(at, b, aj, b);
    }
    const R = { a, b, side, T, cells, lineO, key, h };
    // How high each stands. A field beside the road lies below it all along.
    for (const c of cells.flat()) {
      const m = (c.i0 + c.i1) / 2, o0 = lineO(c.k, m), o1 = lineO(c.k + 1, m); c.h = h(c.k + 40, c.i0);
      if (c.kind === 'yard') c.Y = liftY(c.s.pad, c.s.frame(0, 0)[1]);
      else if (c.kind === 'field') {
        let y = 0; for (const [i, o] of [[m, (o0 + o1) / 2], [c.i0 + 1, (o0 + o1) / 2], [c.i1 - 1, (o0 + o1) / 2]]) y += plainY(i, side, o) / 3;
        if (c.k === 0) for (let i = c.i0; i <= c.i1; i++) y = Math.min(y, plainY(i, side, TOP, false) - 0.12);
        c.Y = y + 0.12 * (c.h - 0.5);
      }
    }
    return R;
  }
  const top = (R, c, i, o) => (c.kind === 'field' ? c.Y + 0.2 : c.kind === 'yard' ? c.Y : plainY(i, R.side, o));
  const level = (R, c, i, o) => (c.Y !== undefined ? c.Y : plainY(i, R.side, o));
  // The cells of tier k that sample i touches along line `up` (0: its near line, 1: its far one).
  const touching = (R, k, i, up) => (k < 0 || k >= R.T ? [] : R.cells[k].filter((c) => (up ? c.j0 : c.i0) - 1e-4 <= i && (up ? c.j1 : c.i1) + 1e-4 >= i));
  const fixed = (R, k, i) => k === 0 || k === R.T || i <= R.a || i >= R.b;
  const lineY = (R, k, i) => { const o = R.lineO(k, i); return fixed(R, k, i) ? plainY(i, R.side, o, false) : Math.max(...[...touching(R, k - 1, i, 1), ...touching(R, k, i, 0)].map((c) => top(R, c, i, o))); };
  const beside = (R, c, d) => R.cells[c.k][c.n + d];
  const crossY = (R, c, right, i, o) => (i <= R.a + 1e-4 || i >= R.b - 1e-4 ? plainY(i, R.side, o, false) : Math.max(top(R, c, i, o), beside(R, c, right ? 1 : -1) ? top(R, beside(R, c, right ? 1 : -1), i, o) : -1e3));
  // From a cell's edge (height B) in to its own level Y: [m in, height] of the lip and of the foot.
  const steps = (c, B, Y) => {
    if (c.kind === 'field') { const up = B - Y - 0.2, m = up >= 0 ? mix(0.34, 0.1, clamp(up / 0.35)) : 0.35 - 0.9 * up; return [[m, up >= 0 ? B : Y + 0.2], [m + 0.16 + 0.55 * Math.max(0, up), Y]]; }
    const up = Math.abs(B - Y); return [[0.12, B], [0.25 + 0.7 * up, Y]];
  };

  function ground(i, side, o) {
    const R = o < TOP ? null : run(Math.floor(i), side); if (!R || o > LINES[side].at(-1)) return null;
    let k = 0; while (k < R.T - 1 && o > R.lineO(k + 1, i)) k++;
    const o0 = R.lineO(k, i), o1 = R.lineO(k + 1, i), t = (o - o0) / (o1 - o0), c = R.cells[k].find((q) => i <= mix(q.i1, q.j1, t)) ?? R.cells[k].at(-1), Y = level(R, c, i, o);
    let best = 1, y = Y; // (the nearest edge's bank)
    for (const [d, B] of [[o - o0, () => lineY(R, k, i)], [o1 - o, () => lineY(R, k + 1, i)], [(i - mix(c.i0, c.j0, t)) * DS, () => crossY(R, c, false, mix(c.i0, c.j0, t), o)], [(mix(c.i1, c.j1, t) - i) * DS, () => crossY(R, c, true, mix(c.i1, c.j1, t), o)]]) {
      if (d > 5) continue; const b = B(), [m, f] = steps(c, b, Y); if (d >= f[0] || d / f[0] >= best) continue;
      best = d / f[0]; y = d < m[0] ? mix(b, m[1], d / m[0]) : mix(m[1], f[1], (d - m[0]) / (f[0] - m[0]));
    }
    return drop(y, place(i, side, o)[1]);
  }

  // ---- drawing ----
  const Out = () => ({ p: [], n: [], q: [], g: [], c: [] });
  const tint = (list, a, b, by = 0.08) => new THREE.Color(list[Math.floor(hash(ch('paddyHue'), a, b) * list.length)]).multiplyScalar(1 - by / 2 + by * hash(ch('paddyTone'), a, b));
  // A cell's outline, both its lines and both its sides, every point with its height, and pulled in by its bank.
  function outline(R, c) {
    const { side } = R, E = [], ends = OFFS[side].concat(side === MTN ? [8, 18, 30, 45, 62].map((d) => INLAND + d) : []);
    const line = (k, up) => {
      const lo = up ? c.j0 : c.i0, hi = up ? c.j1 : c.i1, step = k === 0 || (k === R.T && side === VAL) ? 1 : k === R.T ? 4 : 2, I = new Set([lo, hi]);
      for (let i = Math.ceil(lo / step) * step; i < hi; i += step) I.add(i);
      for (const q of [...touching(R, k - 1, lo, 1), ...R.cells[k - 1] ?? []]) for (const e of [q.j0, q.j1]) if (e > lo && e < hi) I.add(e);
      for (const q of R.cells[k] ?? []) for (const e of [q.i0, q.i1]) if (e > lo && e < hi) I.add(e);
      return [...I].sort((p, q) => p - q).map((i) => ({ i, o: R.lineO(k, i), B: lineY(R, k, i), di: i === lo ? 1 : i === hi ? -1 : 0, dn: up ? -1 : 1 }));
    };
    const side2 = (right) => { // (three points up each side, and the land's own rows where a run ends)
      const p = right ? c.i1 : c.i0, q = right ? c.j1 : c.j0, o0 = R.lineO(c.k, p), o1 = R.lineO(c.k + 1, q), t = new Set([0.14, 0.5, 0.86]);
      if (p <= R.a || p >= R.b) { t.clear(); for (const o of ends) if (o > o0 + 0.05 && o < o1 - 0.05) t.add((o - o0) / (o1 - o0)); }
      return [...t].sort((x, y) => x - y).map((u) => { const i = mix(p, q, u), o = mix(o0, o1, u); return { i, o, B: crossY(R, c, right, i, o), di: right ? -1 : 1, dn: 0 }; });
    };
    E.push(...line(c.k, false), ...side2(true), ...line(c.k + 1, true).reverse(), ...side2(false).reverse());
    const deep = 0.44 * (R.lineO(c.k + 1, (c.i0 + c.i1) / 2) - R.lineO(c.k, (c.i0 + c.i1) / 2)), wide = 0.42 * Math.max(1, Math.min(c.i1 - c.i0, c.j1 - c.j0)) * DS;
    for (const v of E) v.s = steps(c, v.B, level(R, c, v.i, v.o));
    const ring = (n, more = 0) => {
      const L = E.map((v) => { const d = v.s[n][0] + more; return { v, i: v.i + (v.di * Math.min(d, wide)) / DS, o: v.o + v.dn * Math.min(d, deep), y: v.s[n][1], d }; });
      for (const e of L) { const t = clamp((e.o - R.lineO(c.k, e.v.i)) / Math.max(1, R.lineO(c.k + 1, e.v.i) - R.lineO(c.k, e.v.i))), l = mix(c.i0, c.j0, t), r = mix(c.i1, c.j1, t), dl = Math.min(wide, 0.5 + more) / DS; if (!e.v.di) e.i = clamp(e.i, Math.min(l + dl, (l + r) / 2), Math.max(r - dl, (l + r) / 2)); e.xz = place(e.i, side, e.o); if (c.Y === undefined && n === 1) e.y = level(R, c, e.i, e.o); }
      return L;
    };
    return { edge: E.map((v) => ({ v, i: v.i, o: v.o, y: v.B, xz: place(v.i, side, v.o) })), lip: ring(0), foot: ring(1), ring };
  }
  const P3 = (e) => [e.xz[0], drop(e.y, e.xz[1]), e.xz[1]];
  const triangles = (L) => { const c = L.map((e) => new THREE.Vector2(e.xz[0], e.xz[1])); return THREE.ShapeUtils.triangulateShape(c, []); };

  function* build(i0, i1, land) {
    const out = Out(); let wood = null;
    for (const side of [VAL, MTN]) {
      const done = new Set();
      for (let q = i0; q < i1; q += CELL) {
        const R = run(q, side); if (!R || done.has(R)) continue; done.add(R);
        for (const c of R.cells.flat()) {
          if (c.i0 < Math.max(i0, R.a) || c.i0 >= i1) continue;
          const { edge, lip, foot, ring } = outline(R, c), N = edge.length, id = c.i0 * 16 + c.k, stoneRun = noise(`paddyWall${side}`, c.i0 + c.k * 60, 24) > 0.12;
          const O = edge.map(P3), M = lip.map(P3), F = foot.map(P3);
          for (let n = 0; n < N; n++) {
            const m = (n + 1) % N, rise = edge[n].y - foot[n].y, wall = stoneRun && rise > 0.75 && c.kind !== 'lane';
            const through = c.kind === 'lane' && edge[n].v.dn && edge[m].v.dn, crest = through ? tint(TRACK, id, n) : straw(tint(c.kind === 'grass' ? MEADOW : BANKTOP, id, n)), slope = through ? tint(TRACK, id, n + 64) : wall ? tint(WALL, id, n * 2, 0.14) : straw(tint(rise > 0.45 ? RISER : BANKTOP, id, n + 64));
            land.quad(O[n], O[m], M[m], M[n], crest); 
            if ((wall || rise > 0.95) && c.kind === 'field') { // (a high face, broken into courses: stones, or rough grass)
              const hue = (k) => (wall ? tint(WALL, id, n * 5 + k, 0.16) : straw(tint(RISER, id, n * 5 + k, 0.14)));
              const h = 0.42 + 0.2 * hash(ch('paddyCourse'), id, n), g = (A, B, t) => [mix(A[0], B[0], t), mix(A[1], B[1], t), mix(A[2], B[2], t)], a = g(F[n], M[n], h), b = g(F[m], M[m], 0.42 + 0.2 * hash(ch('paddyCourse'), id, m)), e = g(a, b, 0.35 + 0.3 * hash(ch('paddyJoint'), id, n));
              land.tri(M[n], M[m], b, hue(1)); land.tri(M[n], b, a, slope); land.tri(a, e, F[n], hue(2)); land.tri(e, F[m], F[n], slope); land.tri(e, b, F[m], hue(3));
            } else land.quad(M[n], M[m], F[m], F[n], slope);
          }
          if (c.kind === 'yard') { // (trodden earth, worn into the grass round its edge)
            const inner = ring(1, 1.3), I = inner.map(P3); for (let n = 0; n < N; n++) { const m = (n + 1) % N; if (hash(ch('paddyWorn'), id, n) < 0.3) { land.quad(F[n], F[m], I[m], I[n], tint(YARD, id, n + 300, 0.07)); continue; } land.quad(F[n], F[m], I[m], I[n], straw(tint(MEADOW, id, n + 300))); }
            for (const [n, t] of triangles(inner).entries()) land.tri(I[t[0]], I[t[1]], I[t[2]], tint(YARD, id, n + 200, 0.09));
          } else if (c.kind !== 'field') { const col = c.kind === 'lane' ? TRACK : MEADOW; for (const [n, t] of triangles(foot).entries()) { const k = tint(col, id, n + 200, 0.07); land.tri(F[t[0]], F[t[1]], F[t[2]], c.kind === 'lane' ? k : straw(k)); } }
          else {
            // The field's bed: a margin along the bank, and the middle.
            const inner = ring(1, 0.9), I = inner.map(P3), near = R.lineO(c.k, c.i0) < 34, Q = (e, d) => [e.i * DS, e.o - R.lineO(c.k, e.i), d, c.h];
            const face = (E3, Q3, G3, up) => { const [a, b, d] = E3, ny = (b[2] - a[2]) * (d[0] - a[0]) - (b[0] - a[0]) * (d[2] - a[2]), ord = up && ny < 0 ? [0, 2, 1] : [0, 1, 2]; for (const e of ord) { out.p.push(...E3[e]); out.q.push(...Q3[e]); out.g.push(...G3[e]); out.c.push(1, 1, 1); out.n.push(0, 1, 0); } };
            for (let n = 0; n < N; n++) { const m = (n + 1) % N, a = Q(foot[n], 0), b = Q(foot[m], 0), e = Q(inner[m], 0.9), f = Q(inner[n], 0.9), g = [0, 0]; face([F[n], F[m], I[m]], [a, b, e], [g, g, g], true); face([F[n], I[m], I[n]], [a, e, f], [g, g, g], true); }
            for (const t of triangles(inner)) face(t.map((e) => I[e]), t.map((e) => Q(inner[e], 0.9)), [[0, 0], [0, 0], [0, 0]], true);
            // The standing rice: one body with a ragged top, sunk out of sight where there is none.
            const rim = ring(1, 0.22), J = []; for (let n = 0; n < N; n++) { const a = rim[n], b = rim[(n + 1) % N], l = Math.hypot(a.xz[0] - b.xz[0], a.xz[1] - b.xz[1]), s = near ? Math.max(1, Math.round(l / 0.75)) : l > 5 ? 2 : 1; for (let e = 0; e < s; e++) { const t = e / s; J.push({ i: mix(a.i, b.i, t), o: mix(a.o, b.o, t), y: c.Y, xz: [mix(a.xz[0], b.xz[0], t), mix(a.xz[1], b.xz[1], t)] }); } }
            const W = J.map((e, n) => ({ p: P3(e), q: Q(e, 0), u: (n & 1 ? 1.07 : 0.88) + 0.12 * (hash(ch('paddyTip'), id, n) - 0.5) }));
            let area = 0; for (let n = 0; n < W.length; n++) { const a = W[n].p, b = W[(n + 1) % W.length].p; area += a[0] * b[2] - b[0] * a[2]; }
            for (let n = 0; n < W.length; n++) { const a = W[n], b = W[(n + 1) % W.length], f = area > 0 ? [[a, 0], [a, 1], [b, 0], [b, 0], [a, 1], [b, 1]] : [[a, 0], [b, 0], [a, 1], [a, 1], [b, 0], [b, 1]], dx = b.p[0] - a.p[0], dz = b.p[2] - a.p[2], l = (Math.hypot(dx, dz) || 1) * (area > 0 ? 1 : -1); for (const [v, u] of f) { out.p.push(...v.p); out.q.push(...v.q); out.g.push(u * v.u, 1); out.c.push(1, 1, 1); out.n.push(dz / l, 0.25, -dx / l); } }
            for (const t of triangles(J)) face(t.map((e) => W[e].p), t.map((e) => W[e].q), t.map((e) => [W[e].u, 1]), true);
          }
        }
        yield;
        if (side === VAL) { wood ??= planter({ hash, ch, rise: (z) => (y0, dy) => drop(liftY(y0, z) + dy, z), name: 'paddyPine' }); bluff(R, Math.max(i0, R.a), Math.min(i1, R.b), land, wood); yield; }
      }
    }
    return { fields: out.p.length ? out : null, wood: wood?.pos.length ? wood : null };
  }

  // The bluff: the last field's grass rolls over a brow, bare rock in buttresses, a shelf of boulders at the sea.
  const ROWS = [95, 101, 107, 111.5, 116.5, 128];
  function bluff(R, i0, i1, land, wood) {
    const key = R.key + 5, sea = SEA + 0.1, edgeAt = (i) => seaEdge(i)?.o ?? base(i, VAL) + 144;
    const at = (i, r) => { // [o, y] (before the lift)
      const o = ROWS[r], e = ease(0, 10, Math.min(i - R.a, R.b - i)), p = along(section(i, VAL), base(i, VAL) + o); if (e <= 0 || r === 0) return [o, p];
      const y0 = along(section(i, VAL), base(i, VAL) + 95), rib = noise('bluffRib', i, 9), j = (q) => hash(key, i * 8 + r, q) - 0.5, cleft = clamp((rib - 0.05) * 1.7);
      const [O, Y] = [null, [o + 2 * j(1), y0 - 0.9 - 0.8 * cleft], [o - 5.5 * cleft + 2.4 * j(1), y0 - 2.8 - 2.2 * cleft + 1.6 * j(2)], [o - 5 * cleft + 2.6 * j(1), mix(y0, SEA, 0.5) + 3.4 * j(2)], [o + 1.5 - 4.5 * cleft + 3 * j(1), mix(y0, SEA, 0.86) + 2.6 * j(2)], [o + 5 * j(1), SEA + 2.1 + 1.6 * j(2)]][r];
      return [mix(o, O, e), mix(p, Y, e)];
    };
    const V = (i, r) => { let [o, y] = at(i, r); if (r > 1) { const under = at(i, 1)[0] + (r - 1) * 0.5; o = Math.max(o, under, r > 2 ? at(i, 2)[0] + 0.4 : 0); } return landPt(i, VAL, base(i, VAL) + o, y); };
    const paint = (a, b, c, id, r) => { const u = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], v = [c[0] - a[0], c[1] - a[1], c[2] - a[2]], nx = u[1] * v[2] - u[2] * v[1], ny = u[2] * v[0] - u[0] * v[2], nz = u[0] * v[1] - u[1] * v[0], f = Math.abs(ny) / (Math.hypot(nx, ny, nz) || 1), y = (a[1] + b[1] + c[1]) / 3; land.tri(a, b, c, r < 3 && f > 0.62 ? straw(tint(RISER, id, r)) : tint(y < SEA + 3.4 ? WETROCK : ROCK, id, r + 9, 0.16), deep, -1); }; let deep;
    for (let i = i0; i < i1; i += CELL) {
      deep = landPt(i, VAL, base(i, VAL) + 50, SEA - 40); const j = i + CELL, A = ROWS.map((_, r) => V(i, r)), B = ROWS.map((_, r) => V(j, r)), n = Math.floor(CELL / 2), T = Array.from({ length: CELL + 1 }, (_, q) => landPt(i + q, VAL, base(i + q, VAL) + 95, along(section(i + q, VAL), base(i + q, VAL) + 95))), F = Array.from({ length: CELL + 1 }, (_, q) => landPt(i + q, VAL, edgeAt(i + q), sea));
      for (let q = 0; q < CELL; q++) paint(T[q], T[q + 1], q < n ? A[1] : B[1], i * 4 + q, 0); paint(T[n], B[1], A[1], i * 4, 0);
      for (let r = 1; r < 5; r++) if (hash(key + 1, i, r) < 0.5) { paint(A[r], B[r], A[r + 1], i * 4, r); paint(B[r], B[r + 1], A[r + 1], i * 4 + 1, r); } else { paint(A[r], B[r], B[r + 1], i * 4, r); paint(A[r], B[r + 1], A[r + 1], i * 4 + 1, r); }
      for (let q = 0; q < CELL; q++) paint(F[q], F[q + 1], q < n ? A[5] : B[5], i * 4 + q, 5); paint(F[n], B[5], A[5], i * 4, 5);
      for (let q = 0; q < 5; q++) { // boulders on the shelf
        const u = (c) => hash(key + 2, i * 8 + q, c); if (u(0) > 0.72) continue;
        const r = 0.6 + 2.3 * u(1) ** 2.2, m = i + u(2) * CELL, f = Math.floor(m), o = mix(121, edgeAt(f) - base(f, VAL) + 1.5, u(3) ** 0.8), [x, , z] = landPt(f, VAL, base(f, VAL) + o, 0), y = mix(SEA + 2, SEA, clamp((o - 126) / 17)), ring = (w, up, s) => Array.from({ length: 6 }, (_, e) => { const a = u(4) * 6 + ((e + 0.5 * (hash(key + 3, i * 8 + q, e + s) - 0.5)) / 6) * 6.283, k = r * w * (0.8 + 0.4 * hash(key + 4, i * 8 + q, e + s)); return [x + Math.cos(a) * k, Math.max(SEA, y + up * r), z + Math.sin(a) * k * 0.8]; }), G = [ring(1, -0.5, 0), ring(1, 0.45 + 0.3 * u(5), 8), ring(0.5, 1 + 0.35 * u(6), 16)], core = [x, y - r, z];
        for (let l = 0; l < 2; l++) for (let e = 0; e < 6; e++) { const g = (e + 1) % 6; land.quad(G[l][e], G[l][g], G[l + 1][g], G[l + 1][e], tint(l ? ROCK : WETROCK, i * 8 + q, l * 8 + e), core, -1); } for (let e = 1; e < 5; e++) land.tri(G[2][0], G[2][e], G[2][e + 1], tint(ROCK, i * 8 + q, 30 + e));
      }
      if (hash(key + 6, i, 0) < 0.6 * ease(0.05, 0.35, noise('bluffPines', i, 20)) + 0.02 && i > R.a + 3) for (let q = 0; q < 2; q++) { const u = (c) => hash(key + 7, i * 4 + q, c), m = i + Math.floor(u(0) * CELL), o = 96.5 + 6 * u(1), y0 = along(section(m, VAL), base(m, VAL) + 95), [x, , z] = landPt(m, VAL, base(m, VAL) + o, 0); wood.pine(x, y0 - 0.6 - 0.12 * (o - 95), z, 4.5 + 3.5 * u(2), i * 4 + q); }
    }
  }

  // Close to: kinds 2 a plant, 3 a drying rack (fall), 4 a scarecrow (summer, fall), 5 an egret (spring, summer).
  function* dress(i0, i1) {
    const out = Out(), tri = (a, b, c, ups, kind, q, col = [1, 1, 1], n = [0, 1, 0]) => { for (const [e, v] of [a, b, c].entries()) { out.p.push(...v); out.q.push(...q); out.g.push(ups[e], kind); out.c.push(...col); out.n.push(...n); } };
    for (const side of [VAL, MTN]) {
      const done = new Set();
      for (let g = i0; g < i1; g += CELL) {
        const R = run(g, side); if (!R || done.has(R)) continue; done.add(R);
        for (const c of R.cells.flat()) {
          if (c.kind !== 'field' || c.i0 < Math.max(i0, R.a) || c.i0 >= i1 || c.k > 3) continue;
          const id = c.i0 * 16 + c.k, u = (a, b = 0) => hash(ch('paddyDress'), id, a * 97 + b), gap = c.k < 2 ? 0.95 : 1.5, m = (c.i0 + c.i1) / 2;
          const at = (i, o) => { const xz = place(i, side, o); return [xz[0], drop(c.Y, xz[1]), xz[1]]; }, inset = (B) => steps(c, B, c.Y)[1][0] + 0.55;
          const dB = Math.max(inset(lineY(R, c.k, c.i0 + 1)), inset(lineY(R, c.k, m))), dT = Math.max(inset(lineY(R, c.k + 1, m)), inset(lineY(R, c.k + 1, c.i1 - 1))), dl = inset(crossY(R, c, false, c.i0, R.lineO(c.k, c.i0) + 4)), dr = inset(crossY(R, c, true, c.i1, R.lineO(c.k, c.i1) + 4));
          if (c.k < 3) for (let i = Math.max(c.i0, c.j0) + dl / DS, n = 0; i < Math.min(c.i1, c.j1) - dr / DS; i += gap / DS, n++) {
            const o0 = R.lineO(c.k, i) + dB, o1 = R.lineO(c.k + 1, i) - dT;
            for (let r = 0, o = o0; o < o1; r++, o += gap) {
              const h1 = u(n, r), [x, y, z] = at(i + (h1 - 0.5) * 0.12, o + 0.12 * (u(n, r + 40) - 0.5)), t = h1 * 6.28, q = [i * DS, o, 1, c.h];
              for (let b = 0; b < 2; b++) { const a = t + b * 2.6, w = 0.085, l = 0.1 + 0.12 * u(n + b, r + 7), cx = Math.cos(a), cz = Math.sin(a); tri([x - cz * w, y, z + cx * w], [x + cz * w, y, z - cx * w], [x + cx * l, y, z + cz * l], [0, 0, 0.8 + 0.35 * u(n + b, r + 3)], 2, q); }
              for (let b = 0; b < (c.k < 2 ? 2 : 1); b++) { const a = t + 1 + b * 2.1, w = 0.2 + 0.09 * u(n + b, r + 11), cx = Math.cos(a), cz = Math.sin(a), k = gap * 0.3 * (b ? 1 : -0.4), l = 0.2 + 0.22 * u(n + b, r + 13), X = x + cx * k, Z = z + cz * k; tri([X - cz * w, y, Z + cx * w], [X + cz * w, y, Z - cx * w], [X + cx * l, y, Z + cz * l], [0.6, 0.6, 1.02 + 0.3 * u(n + b, r + 17)], 2.3, q); } // (grown: the leaves and ears over the top)
            }
          }
          const box = (p, a, b, w, col, kind) => { const d = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], L = Math.hypot(d[0], d[2]) || 1, sx = (-d[2] / L) * w, sz = (d[0] / L) * w, up = w, flat = Math.abs(d[1]) > Math.hypot(d[0], d[2]); // (a pole: three sides)
            const K = flat ? [[w, 0, 0], [-w * 0.5, 0, w * 0.87], [-w * 0.5, 0, -w * 0.87]] : [[0, up, 0], [sx, -up * 0.5, sz], [-sx, -up * 0.5, -sz]];
            for (let e = 0; e < 3; e++) { const f = (e + 1) % 3, q4 = [[a, K[e]], [a, K[f]], [b, K[f]], [b, K[e]]].map(([s, k]) => [[p[0] + s[0] + k[0], p[1], p[2] + s[2] + k[2]], s[1] + k[1]]); for (const t of [[0, 1, 2], [0, 2, 3]]) tri(...t.map((s) => q4[s][0]), t.map((s) => q4[s][1]), kind, [0, 0, 1, c.h], col, [K[e][0] / w, 0.5, K[e][2] / w]); } };
          const rgb = (hex, k = 1) => { const C = new THREE.Color(hex).multiplyScalar(k); return [C.r, C.g, C.b]; };
          if (c.h < CUT && c.i1 - c.i0 > 6 && u(1) < 0.85) { // the sheaves on their rack, along the field
            const o = mix(R.lineO(c.k, m) + dB + 1.2, R.lineO(c.k + 1, m) - dT - 1.2, side === VAL ? 0.7 : 0.3), n = 3 + Math.floor(u(2) * 3), p0 = at(m - n * 0.55, o), p1 = at(m + n * 0.55, o), D = [(p1[0] - p0[0]) / n, (p1[2] - p0[2]) / n], l = Math.hypot(...D), N = [-D[1] / l, D[0] / l];
            for (let e = 0; e <= n; e++) for (const s of [-1, 1]) box(p0, [D[0] * e + N[0] * s * 0.75, 0, D[1] * e + N[1] * s * 0.75], [D[0] * e - N[0] * s * 0.12, 2.25, D[1] * e - N[1] * s * 0.12], 0.045, rgb(0x7d6a4c), 3);
            box(p0, [-D[0] * 0.2, 1.95, -D[1] * 0.2], [D[0] * (n + 0.2), 1.95, D[1] * (n + 0.2)], 0.05, rgb(0x8a7656), 3);
            const S2 = n * 5; for (const s of [-1, 1]) for (let e = 0; e < S2; e++) { // each side a row of sheaves, their ends ragged
              const f = (t) => (D[0] * n * t) / S2, g = (t) => (D[1] * n * t) / S2, w = 0.34 + 0.12 * u(e, s + 5), lo = 0.72 + 0.28 * u(e, s + 9), v = (t, k, h) => [[p0[0] + f(t) + N[0] * s * k, p0[1], p0[2] + g(t) + N[1] * s * k], h], A = v(e + 0.06, 0.04, 2.06), B = v(e + 0.94, 0.04, 2.06), C1 = v(e + 1, w, lo + 0.12 * u(e, 3)), D1 = v(e, w, lo), E1 = v(e + 0.5, w + 0.12, 1.45), hue = [0xc9a24a, 0xb98f3c, 0xd6b45e, 0xa88338][Math.floor(u(e, s + 20) * 4)], nn = [N[0] * s, 0.35, N[1] * s];
              for (const [a, b, d, k] of [[A, B, E1, 1.06], [B, C1, E1, 0.92], [C1, D1, E1, 0.74], [D1, A, E1, 0.96]]) tri(a[0], b[0], d[0], [a[1], b[1], d[1]], 3, [0, 0, 1, c.h], rgb(hue, k), nn);
            }
          }
          if (c.k < 3 && c.h > CUT && u(3) < 0.16) { // a scarecrow: straw hat, an old shirt on a crossed pole
            const p = at(mix(c.i0, c.i1, 0.3 + 0.4 * u(4)), mix(R.lineO(c.k, m), R.lineO(c.k + 1, m), 0.5)), a = u(5) * 6.28, X = [Math.cos(a), Math.sin(a)], shirt = [0x3f5f8a, 0xa8443a, 0xe4ddc8, 0x5b7a4a][Math.floor(u(6) * 4)];
            box(p, [0, 0, 0], [0, 1.9, 0], 0.04, rgb(0x7a6448), 4); box(p, [-X[0] * 0.8, 1.5, -X[1] * 0.8], [X[0] * 0.8, 1.5, X[1] * 0.8], 0.09, rgb(shirt, 0.9), 4);
            box(p, [0, 0.95, 0], [0, 1.6, 0], 0.24, rgb(shirt), 4); box(p, [0, 1.62, 0], [0, 1.9, 0], 0.13, rgb(0xe8dcc0), 4);
            for (let e = 0; e < 6; e++) { const b = (e / 6) * 6.283, d = b + 1.047; tri([p[0], p[1], p[2]], [p[0] + Math.cos(b) * 0.42, p[1], p[2] + Math.sin(b) * 0.42], [p[0] + Math.cos(d) * 0.42, p[1], p[2] + Math.sin(d) * 0.42], [2.14, 1.86, 1.86], 4, [0, 0, 1, c.h], rgb(0xd2b46a, e & 1 ? 1 : 0.9)); }
          }
          if (c.k < 4 && u(7) < 0.14) for (let e = 0, n = 1 + Math.floor(2.4 * u(8)); e < n; e++) { // egrets
            const p = at(mix(c.i0, c.i1, 0.2 + 0.6 * u(9, e)), mix(R.lineO(c.k, m) + dB, R.lineO(c.k + 1, m) - dT, 0.15 + 0.7 * u(10, e))), a = u(11, e) * 6.28, X = [Math.cos(a), Math.sin(a)], w = rgb(0xf6f4ec), g2 = rgb(0xd9dade), v = (f, s, h) => [[p[0] + X[0] * f - X[1] * s, p[1], p[2] + X[1] * f + X[0] * s], h], put = (a, b, d, col) => tri(a[0], b[0], d[0], [a[1], b[1], d[1]], 5, [0, 0, 1, c.h], col);
            box(p, [0, 0, 0], [0, 0.42, 0], 0.018, rgb(0x33322e), 5); const br = v(0.22, 0, 0.66), tail = v(-0.42, 0, 0.44), bk = v(-0.05, 0, 0.72), bl = v(0, 0, 0.36);
            for (const s of [-1, 1]) { const f = v(0, s * 0.13, 0.55); put(br, bk, f, w); put(bk, tail, f, w); put(tail, bl, f, g2); put(bl, br, f, g2); }
            box(p, [X[0] * 0.18, 0.62, X[1] * 0.18], [X[0] * 0.24, 1.02, X[1] * 0.24], 0.032, w, 5); put(v(0.2, 0.03, 1.04), v(0.2, -0.03, 1.0), v(0.46, 0, 0.99), rgb(0xe3a83a));
          }
        }
        yield;
      }
    }
    return out.p.length ? out : null;
  }
  const marks = (a, b, side = VAL) => { const R = run(a, side); return R ? R.cells.flat().filter((c) => c.i0 >= a && c.i0 < b).map((c) => ({ kind: c.kind, tier: c.k, from: c.i0 * DS, to: c.i1 * DS, Y: c.Y && +c.Y.toFixed(2), h: +c.h.toFixed(2) })) : []; };
  return { own, ground, build, dress, marks };
}

const CUT = 0.34; // (the share of fields already cut in the fall)

export function paddyGeometry(o) {
  const g = new THREE.BufferGeometry();
  for (const [name, a, n] of [['position', o.p, 3], ['normal', o.n, 3], ['color', o.c, 3], ['aQ', o.q, 4], ['aG', o.g, 2]]) g.setAttribute(name, new THREE.Float32BufferAttribute(a, n));
  return g;
}

export function paddyMaterials(toon, CL) {
  const T = { value: 0 };
  const make = (side) => {
    const m = toon({ vertexColors: true, side }); m.userData.outlineParameters = { visible: false };
    m.onBeforeCompile = (sh) => {
      Object.assign(sh.uniforms, WATER, { uSeason: CL.uSeason, uSnow: CL.uSnow, uWet: CL.uWetLand, uT: T });
      // aQ: metres along the rows, across them, in from the bank, the field's own number. aG: how high (a share, or metres), what it is.
      sh.vertexShader = 'attribute vec4 aQ; attribute vec2 aG; uniform vec4 uSeason; uniform float uT; varying vec4 vQ; varying vec3 vG; varying vec3 vWp;\n' + sh.vertexShader.replace('#include <begin_vertex>', `#include <begin_vertex>
        vQ = aQ; float cut = step(aQ.w, ${CUT}), bare = step(0.76, aQ.w), k = aG.y, H = 0.0;
        if (k > 4.5) H = step(0.5, uSeason.x + uSeason.y); else if (k > 3.5) H = step(0.5, uSeason.y + uSeason.z); else if (k > 2.5) H = smoothstep(0.3, 0.8, uSeason.z);
        else if (k > 2.2) H = 0.98 * uSeason.y + 0.96 * uSeason.z * (1.0 - cut);
        else if (k > 1.5) H = 0.34 * uSeason.x * (1.0 - bare) + 0.98 * uSeason.y + mix(0.96, 0.17, cut) * uSeason.z + 0.15 * uSeason.w;
        else if (k > 0.5) H = 0.74 * uSeason.y + 0.76 * uSeason.z * (1.0 - cut);
        if (k > 0.5) { transformed.y += aG.x * H; if (k < 2.5) transformed.xz += 0.09 * H * aG.x * sin(uT * 1.7 + position.x * 0.35 + position.z * 0.22); if (H < 0.04) transformed = vec3(0.0, -400.0, 0.0); } // (nothing there: folded away)
        vG = vec3(aG, H); vWp = (modelMatrix * vec4(transformed, 1.0)).xyz;`);
      sh.fragmentShader = `${WATER_GLSL}
        uniform vec4 uSeason; uniform float uSnow, uWet; varying vec4 vQ; varying vec3 vG; varying vec3 vWp;
        float pCorner(vec2 p) { p = mod(p, 289.0); return fract(sin(dot(p, vec2(12.9898, 78.233))) * 43758.5453); }
        float pFacets(vec2 p) { p += (p.x + p.y) * 0.366; vec2 i = floor(p), f = p - i;
          return f.x > f.y ? pCorner(i) * (1.0 - f.x) + pCorner(i + vec2(1.0, 0.0)) * (f.x - f.y) + pCorner(i + 1.0) * f.y : pCorner(i) * (1.0 - f.y) + pCorner(i + vec2(0.0, 1.0)) * (f.y - f.x) + pCorner(i + 1.0) * f.x; }
        vec3 pSky(vec3 V) { // what still water shows: the pale low sky, blue higher up, a few flat clouds, the hills inland
          vec3 c = mix(vec3(0.62, 0.76, 0.86), vec3(0.2, 0.4, 0.66), smoothstep(0.03, 0.5, V.y));
          vec2 a = V.xz / (V.y + 0.22); float n = 0.65 * pFacets(a * vec2(0.8, 1.5) + uT * 0.004) + 0.35 * pFacets(a * vec2(2.2, 4.0) + 9.0);
          c = mix(c, vec3(0.84, 0.89, 0.92), smoothstep(0.69, 0.71, n) * smoothstep(0.05, 0.12, V.y));
          float in1 = -V.x / max(0.05, length(V.xz)), ridge = max(0.0, in1) * (0.1 + 0.22 * pFacets(vec2(atan(V.z, abs(V.x) + 0.01) * 3.0, 4.0)));
          return mix(c, vec3(0.12, 0.25, 0.22), step(V.y, ridge)); }
        ` + sh.fragmentShader.replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>
        {
          float k = vG.y, h = vQ.w, cut = step(h, ${CUT}), bare = step(0.76, h); vec3 c = diffuseColor.rgb; vec4 s = uSeason;
          vec3 E = cameraPosition - vWp; float away = length(E); vec3 V = E / away;
          if (k < 0.5) { // the bed
            float ripple = pFacets(vWp.xz * vec2(1.1, 0.7) + uT * 0.25) - 0.5; vec3 R = normalize(vec3(-V.x + 0.05 * ripple, V.y + 0.03 * ripple, -V.z));
            vec3 sky = mix(pSky(R), vec3(0.6, 0.65, 0.68), min(1.0, uWet * 2.2)), mud = mix(vec3(0.25, 0.185, 0.12), vec3(0.33, 0.25, 0.165), step(0.5, pFacets(vQ.xy * 0.45)));
            float rim = vQ.z + 0.35 * (pFacets(vQ.xy * vec2(0.8, 1.6)) - 0.5), row = abs(fract(vQ.y / 0.95) - 0.5) * 2.0, w = fwidth(vQ.y) * 2.1, hill = pFacets(vec2(vQ.x * 2.1, floor(vQ.y / 0.95) * 3.7));
            float line = (1.0 - smoothstep(0.2, 0.2 + w, row)) * step(0.36, hill) , far = smoothstep(14.0, 34.0, away) * (1.0 - smoothstep(0.5, 1.3, w));
            vec3 water3 = mix(mix(sky, mud * 1.25, (0.12 + 0.3 * fract(h * 17.0)) * (0.55 + 0.6 * V.y)), vec3(0.13, 0.17, 0.1), 1.0 - smoothstep(0.2, 0.24, rim)); // (the bank, upside down along its foot)
            water3 = mix(water3, water(0.6 * facets(vWp.xz * vec2(0.16, 0.1) + uT * 0.05) + 0.4 * facets(vWp.xz * vec2(0.5, 0.34) + uT * 0.12), 0.38, 0.68, 2.0, vec3(0.9, 1.0, 0.95), 0.4), 0.3 * step(0.24, rim)); // (the world's water, thin over mud)
            vec3 spring = mix(water3, vec3(0.3, 0.5, 0.17), (1.0 - bare) * step(0.2, vQ.z) * max(line * far * 0.85, 0.2 * smoothstep(0.3, 1.3, w)));
            vec3 summer = mix(vec3(0.085, 0.16, 0.045), sky * 0.55, step(0.66, pFacets(vQ.xy * 1.3)));
            float straws = (1.0 - smoothstep(0.3, 0.3 + w, row)) * step(0.3, hill); vec3 stub = mix(mud, vec3(0.62, 0.5, 0.27), max(straws * (1.0 - smoothstep(0.6, 1.4, w)), 0.5 * smoothstep(0.5, 1.4, w)));
            float pool = step(0.62, 0.6 * pFacets(vQ.xy * vec2(0.16, 0.28) + h * 40.0) + 0.4 * pFacets(vQ.xy * 0.6)) * step(0.25, rim);
            vec3 winter = mix(stub * vec3(0.86, 0.88, 0.92), sky, pool);
            c = spring * s.x + summer * s.y + mix(mud * 0.7, stub, cut) * s.z + mix(winter, vec3(0.86, 0.89, 0.95), uSnow * (1.0 - 0.75 * pool)) * s.w;
          } else if (k < 2.5) { // rice, standing
            float up = clamp(k < 1.5 ? vG.x : 0.45 + 0.6 * vG.x, 0.0, 1.0), wind = pFacets(vWp.xz * vec2(0.055, 0.09) - vec2(uT * 0.09, uT * 0.16)), row = abs(fract(vQ.y / 0.95) - 0.5) * 2.0, near = 1.0 - smoothstep(0.3, 1.2, fwidth(vQ.y) * 2.1), fine = pFacets(vQ.xy * vec2(1.4, 2.4));
            float light = (k > 2.2 ? (vG.x < 0.76 ? 0.76 : vG.x < 0.98 ? 0.95 : 1.12) : up < 0.4 ? 0.5 : up < 0.8 ? 0.78 : 1.0) * (1.0 + 0.16 * step(0.6, wind) - 0.1 * step(wind, 0.36)) * (1.0 - near * (0.13 * step(0.72, row) + 0.1 * step(fine, 0.4))) * (0.94 + 0.12 * fract(h * 7.0));
            vec3 green = mix(vec3(0.165, 0.345, 0.07), vec3(0.265, 0.415, 0.085), fract(h * 13.0)), gold = mix(vec3(0.72, 0.5, 0.115), vec3(0.62, 0.48, 0.13), fract(h * 11.0)), dry = vec3(0.6, 0.49, 0.27);
            if (k > 1.5) { green *= 1.18; c = vec3(0.24, 0.46, 0.1) * s.x + green * light * s.y + mix(gold * 1.12 * light, dry, cut) * s.z + dry * s.w; c = mix(c, vec3(0.86, 0.89, 0.95), uSnow * 0.4); }
            else c = (green * (s.x + s.y) + gold * (s.z + s.w)) * light;
          }
          if (k > 1.5 && k < 2.5) normal = normalize((viewMatrix * vec4(0.0, 1.0, 0.0, 0.0)).xyz); // (a blade is lit alike from both sides)
          diffuseColor.rgb = c * (1.0 - 0.3 * uWet);
        }`);
    };
    m.customProgramCacheKey = () => `paddy${side}`;
    return m;
  };
  const field = make(THREE.FrontSide), stand = make(THREE.DoubleSide);
  return { field, stand, all: [field, stand], tick: (t) => { T.value = t % 5000; } };
}
