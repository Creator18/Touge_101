import * as THREE from 'three';
import { crownFacets } from './mountain.js';
import { straw } from './coast.js';
import { planter } from './pine.js';
import { Cache } from './memory.js';

// The headland past a sea-side cliff (design/zones/headland.md): from the top of the roadside rock out
// over a wooded back to the brow, then sheer down to the sea. The rock stands in upright buttresses with
// clefts between them, in points and coves; the wood comes right to the edge and down the gullies; the foot
// is dark wet rock, ledges and white water, with stacks and low rocks standing off the points. Over a
// tunnel, where the headland ends, its cliff line swings in to the road: that end is what a driver sees.
//
//   const head = createHeadland({ … });
//   head.own(i)               does this module draw the land over samples i … i+1, from FROM m out to the sea?
//   head.ground(i, o)         its height there (null: not drawn here)
//   yield* head.build(i0, i1, land)  ground, rock and foam into `land`; returns the wood's { pos, rgb } (null: no headland)
//   head.marks(i0, i1)        dev: what stands where
//
// i: samples along the road (may fall between two); o: m from the road's edge (HALF + lay-by). Heights are
// from the road, before lift(). All from hash(), no rand().

export const FROM = 20; // m out: a row of world.js's OFFS
const SHORE = -42.7;
const CELL = 4, RIB = 5; // samples: to a cell of own(); to a buttress, about
const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
const mix = (a, b, t) => a + (b - a) * t;
const ease = (a, b, x) => { const t = clamp((x - a) / (b - a)); return t * t * (3 - 2 * t); };
const HUES = { columns: [0xa0978a, 0x92897d, 0xaca294, 0x989083], beds: [0xb5a88d, 0xa69a81, 0xc0b397, 0xad9f87], blocks: [0x9f998e, 0x918b80, 0xaaa397, 0x989286] };
const STAIN = [0xa88a63, 0x9a7f60, 0xb2966e], WET = [0x55504a, 0x4b4742, 0x5f5952], TURF = [0x4c6c36, 0x466432, 0x57783d], FLOOR = [0x36512d, 0x3b5830, 0x324a2b], SAND = [0xd2c298, 0xd8c9a0], FOAM = [0xf1f6f4, 0xe4eeee];
const MEADOW = [0x5c8a43, 0x6b9a49, 0x4f7a3c];
const LEAF = [0x3f6b35, 0x4d7a3a, 0x3a6433, 0x5a8540, 0x46703a, 0x355e30];
const TOPS = [0, 0.13, 0.29, 0.5, 0.72, 0.89, 1]; // the wooded back's rows, FROM … brow
const FACE = 11, ROWS = TOPS.length + FACE + 4; // rows down a column: back, face, ledge at the water, then any shore

let shapes = null;
function makeShapes() {
  let seed = 23;
  const R = () => { const v = Math.sin(seed++ * 63.1) * 43758.5453; return v - Math.floor(v); };
  return {
    round: Array.from({ length: 8 }, () => crownFacets(R, 6, [[0.98, -0.35, 0.74], [0.98, 0.2, 0.94], [0.55, 0.72, 1.1]], 0.95, 0.34, false)),
    low: Array.from({ length: 8 }, () => crownFacets(R, 6, [[1.05, -0.4, 0.76], [0.85, 0.3, 1.04]], 0.58, 0.4, false)), // (at the edge: cropped by the wind)
  };
}

export function createHeadland({ S, DS, HALF, VAL, SEA, elevation, OFFS, landPt, base, section, cliffness, clear, kindOf, noise, hash, ch }) {
  const memo = (max, f) => { const m = new Cache(); return (k) => { let v = m.get(k); if (v === undefined) { if (m.size > max) m.clear(); m.set(k, v = f(k)); } return v; }; };
  const cell = memo(20000, (k) => { let any = false; for (let q = 0; q <= CELL; q++) { if (!clear(k * CELL + q)) return false; any ||= cliffness(k * CELL + q, VAL) > 0; } return any; });
  const own = (i) => cell(Math.floor(i / CELL));
  const w = (X) => { const a = Math.floor(X), f = X - a; return f < 1e-6 ? cliffness(a, VAL) : mix(cliffness(a, VAL), cliffness(a + 1, VAL), f); };
  // The headland's two ends from cell k: samples, null when far off.
  const FAR = 60; // cells
  const ends = memo(20000, (k) => { let a = k, b = k; while (k - a < FAR && cell(a - 1)) a--; while (b - k < FAR && cell(b + 1)) b++; return [k - a < FAR ? a * CELL : null, b - k < FAR ? (b + 1) * CELL : null]; });
  // Its end over a tunnel goes with the land's own change there (w); cut off by a bridge's valley, it comes
  // down to the plain section over the last CUT samples.
  const CUT = 30, soft = (e) => cliffness(e, VAL) < 0.5;
  const endsAt = (X) => ends(Math.floor(X / CELL));
  function grown(X) { // 0 at an end … 1
    const [a, b] = endsAt(X); let p = w(X);
    if (a !== null && !soft(a)) p = Math.min(p, ease(0, CUT, X - a));
    if (b !== null && !soft(b)) p = Math.min(p, ease(0, CUT, b - X));
    return p;
  }
  const lerped = (X, f) => { const a = Math.floor(X), t = X - a; return t < 1e-6 ? f(a) : mix(f(a), f(a + 1), t); };
  const plain = (X, o) => lerped(X, (i) => base(i, HALF + S(i).lay + o));
  // Here and there a wooded dell comes down through the cliff nearly to the water: 0 … 1 in its middle.
  const DELL = 84;
  const dell = memo(40000, (X) => { let v = 0; for (let k = Math.floor(X / DELL) - 1; k <= Math.floor(X / DELL) + 1; k++) { const h = (q) => hash(ch('capeDell'), k, q); if (h(0) < 0.75) v = Math.max(v, (0.75 + 0.25 * h(3)) * (1 - ease(2, 13 + 8 * h(2), Math.abs(X - (k + 0.2 + 0.6 * h(1)) * DELL)))); } return v; });
  // The brow: how far out it runs. Points and coves, and swung in to the road at a tunnel.
  const brow = memo(40000, (X) => mix(FROM + 5, clamp(110 + 34 * noise('cape', X, 26) + 15 * noise('capeS', X, 9) - 26 * dell(X) - 30 * ease(0.35, 0.8, noise('cove', X, 13)), 54, 156), ease(0.05, 0.72, w(X))));
  // The land the headland stands on: its neighbour's shore, running in under the cliff and away into the sea.
  function low(X, o) {
    const [a, b] = endsAt(X), da = a === null ? 1e9 : X - a, db = b === null ? 1e9 : b - X, e = da < db ? a : b;
    if (e === null || e === undefined) return SEA - 3;
    return mix(base(e, HALF + S(e).lay + o), SEA - 3, ease(0, soft(e) ? 0.6 : 1, soft(e) ? w(X) : Math.min(da, db) / CUT));
  }
  function top(X, o) { // the wooded back
    const E = brow(X), u = clamp((o - FROM) / Math.max(1, E - FROM)), p = grown(X), y0 = plain(X, FROM);
    const D = dell(X), full = mix(y0, mix(24 + 15 * noise('browY', X, 22) + 6 * noise('browS', X, 7), -27, D), D > 0 ? mix(u, u ** 0.8, D) : u) + 15 * (1 - D) * Math.sin(Math.PI * Math.min(1, u * 0.95 + 0.05)) * (0.7 + 0.5 * noise('back', X, 36)) + 3 * noise('backO', o * 0.5 + X, 9) * Math.sin(Math.PI * u);
    return mix(plain(X, o), Math.max(full, 6 - 36 * D), p * ease(FROM, FROM + 12, o));
  }
  // world.js's lift() squeezes what lies between the sea and the road where the road runs low (and draws it
  // out where it runs high). The height to give so that a thing dy above y0 comes out dy tall: at z.
  function rise(z) {
    const e = elevation(z), g = 1 + e / -SEA, up = (y) => (y < SEA ? y : y < 0 ? SEA + (y - SEA) * g : y + e), down = (y) => (y < SEA ? y : y < e ? SEA + (y - SEA) / g : y - e);
    return (y0, dy) => down(up(y0) + dy);
  }
  const kindAt = (X) => kindOf(Math.round(X));

  // ---- the columns: points down the land at one place along the road ----
  const knot = (n) => n * RIB + (hash(ch('capeKnot'), n, 0) - 0.5) * 2.4;
  const rib = memo(4000, (n) => {
    const h = (q) => hash(ch('capeRib'), n, q), a = knot(n), b = knot(n + 1), kind = kindAt(a), T = [0.05, 0.14, 0.31, 0.35, 0.53, 0.57, 0.75, 0.79].map((t, k) => t + (k ? h(20 + (k >> 1)) - 0.5 : 0) * 0.13 + (h(k + 10) - 0.5) * 0.02), tower = h(33);
    const at = kind === 'columns' ? [[0, 0], [0.12, 1], [0.38, 1], [0.48, 0.3], [0.58, 0.8], [0.88, 0.8]] : [[0, 0], [0.17, 0.9], [0.5, 1.12], [0.84, 0.9]]; // [along it, how proud]
    return { n, kind, T, gully: h(1) < 0.34, deep: 4 + 5 * h(2), out: (h(3) - 0.4) * 7, up: (h(4) - 0.5) * 6 + (tower < 0.22 ? 7 : tower > 0.75 ? -9 : 0), lean: 0.05 + 0.1 * h(5), step: 0.6 + 3 * h(6) ** 1.5, shelf: h(7) < 0.45 ? 3 + 8 * h(8) : 0.5, at: at.map(([t, d]) => ({ X: mix(a, b, t), d })) };
  });
  function P(X, o, y) {
    const i = Math.floor(X), f = X - i, p = landPt(i, VAL, HALF + S(i).lay + o, y);
    if (f < 1e-6) return p;
    const q = landPt(i + 1, VAL, HALF + S(i + 1).lay + o, y);
    return [mix(p[0], q[0], f), y, mix(p[2], q[2], f)];
  }
  function column(n, m) { // rib n's m-th
    const r = rib(n), { X, d } = r.at[m], E = brow(X), cleft = d === 0, g = grown(X), foot0 = Math.max(SEA, low(X, E + 6));
    const drop = top(X, E) - foot0, k = clamp(drop / 26) * g ** 0.3; // (how much relief: none where there is hardly a face)
    const gully = r.gully || cleft, inset = k * (cleft ? -(r.gully ? r.deep * 1.7 : r.deep) : r.out * d + (d - 0.9) * 6);
    const e = Math.max(FROM + 2, E + inset), yB = top(X, Math.min(e, E)) + k * (cleft ? -2.5 : r.up * d) , y0 = SEA, pts = [];
    const s = lerped(X, (i) => section(i, VAL)[OFFS.indexOf(FROM)][0] - HALF - S(i).lay), ys = lerped(X, (i) => section(i, VAL)[OFFS.indexOf(FROM)][1]);
    TOPS.forEach((u, q) => { const o = mix(s, e, u); pts.push(q === 0 ? [o, ys] : [o, u === 1 ? yB : top(X, o) + (yB - top(X, Math.min(e, E))) * ease(0.5, 1, u)]); });
    // The face: steep, broken by ledges; in beds, hard layers proud of the soft ones all along it.
    let yF = Math.max(y0 + 1.4, low(X, e + drop * r.lean)), H = Math.max(0.2, yB - yF), F = e;
    if (yB < yF + 0.2) yF = yB - 0.2;
    const f = [...r.T, 0.91, 1];
    for (let q = 0; q < FACE - 1; q++) {
      let t = f[q], o;
      if (r.kind === 'beds') { t = clamp((q + 1) / (FACE - 1) + 0.05 * noise('dip', X, 60) + 0.012 * noise('dipS', X + q * 40, 5)); if (q === FACE - 2) t = 1; o = e + H * t * r.lean + k * (q & 1 ? 1.7 : -0.5) * (cleft ? 0.4 : 1) * (q === FACE - 2 ? 0 : 1); } else o = e + H * t * r.lean + k * r.step * ((q + 1) >> 1) * (cleft ? 0.3 : 1);
      if (q === FACE - 2) { t = 1; o = Math.max(o, pts.at(-1)[0] + 0.1); }
      pts.push([o + k * (hash(ch('capeV'), n * 8 + m, q) - 0.5) * 1.3, yB - H * t]);
      F = Math.max(F, pts.at(-1)[0]);
    }
    const wet = yF < y0 + 2, sh = F + (wet ? (cleft ? 0.5 : r.shelf * k) + 0.4 : 0.4);
    pts.push([sh, wet ? y0 + 0.9 : low(X, sh)]);
    // Its foot: into the water, or onto the neighbour's shore and out over that to the water's edge.
    let Z = sh + 0.5;
    if (low(X, Z) > SEA + 0.12) { Z = Math.max(Z, 30); while (Z < 168 && low(X, Z) > SEA + 0.12) Z += 3; }
    pts.push([sh + 0.45, wet ? SEA + 0.02 : low(X, sh + 0.45)]);
    // (world.js paints its strips as sea from SHORE down; here the sand just ends at the water)
    let Y = sh + 0.45; if (Z > sh + 1) while (Y < Z && low(X, Y) > SHORE) Y += 1.5;
    for (const o of [mix(sh + 0.45, Y, 0.5), Y]) pts.push([o, Math.max(SEA + 0.02, low(X, o))]);
    pts.push([Y + 2.5, SEA + 0.02]);
    const [ea, eb] = endsAt(X), near = ea === null ? eb : eb === null ? ea : X - ea < eb - X ? ea : eb;
    return { X, n, m, r, hard: near !== null && !soft(near), cleft, gully: r.gully, wet, foot: sh + 0.45, brow: e, yB, H, k, pts, p: pts.map(([o, y]) => P(X, o, y)) };
  }
  const columnsOf = memo(1500, (n) => rib(n).at.map((_, m) => column(n, m)));
  // The drawn land at X, between its two columns: how far out the brow is, and the height o m out, on the facets.
  function drawn(X) {
    let n = Math.floor(X / RIB) + 1; while (knot(n) > X) n--;
    const A = columnsOf(n), next = columnsOf(n + 1)[0]; let q = 0; while (q < A.length - 1 && A[q + 1].X <= X) q++;
    const a = A[q], b = A[q + 1] ?? next, t = clamp((X - a.X) / (b.X - a.X)), at = (k, c) => mix(a.pts[k][c], b.pts[k][c], t);
    return { e: at(TOPS.length - 1, 0), y: (o) => { let k = 1; while (k < ROWS - 1 && at(k, 0) < o) k++; const o0 = at(k - 1, 0), o1 = at(k, 0); return o > o1 ? SEA : mix(at(k - 1, 1), at(k, 1), clamp((o - o0) / Math.max(0.01, o1 - o0))); } };
  }
  // An end's column: the plain section's own corners, so the next land meets it.
  const endColumn = memo(500, (i) => {
    const pts = section(i, VAL).slice(OFFS.indexOf(FROM)).map((q) => [q[0] - HALF - S(i).lay, q[1]]), n = pts.findIndex((q) => q[1] < SHORE), a = pts[n - 1], t = n > 0 ? (SHORE - a[1]) / (pts[n][1] - a[1]) : 0;
    const q = n > 0 ? [...pts.slice(0, n), [mix(a[0], pts[n][0], t), SHORE], [mix(a[0], pts[n][0], t) + 2.5, SEA + 0.02]] : pts; // (down to the shore)
    return { X: i, end: true, pts: q, p: q.map(([o, y]) => landPt(i, VAL, HALF + S(i).lay + o, y)) };
  });
  function columns(i0, i1) { // those with X from i0 to i1, and the next one
    const out = [];
    for (let n = Math.floor(i0 / RIB) - 1; knot(n) < i1 + RIB * 2; n++) for (const [m, { X }] of rib(n).at.entries()) {
      if (X < i0 - RIB * 2) continue;
      const near = Math.round(X / CELL) * CELL, edge = own(near) !== own(near - 1);
      if (own(X) && !(edge && Math.abs(X - near) < 1.2)) out.push(columnsOf(n)[m]);
    }
    for (let k = Math.floor(i0 / CELL) - 2; k * CELL <= i1 + 8; k++) if (cell(k) !== cell(k - 1)) out.push(endColumn(k * CELL));
    return out.sort((a, b) => a.X - b.X);
  }

  function ground(i, o) {
    if (o < FROM || !own(i)) return null;
    return drawn(i).y(o);
  }

  // ---- off the points: a stack or an arch, and low rocks round it ----
  const SITE = 30;
  const site = memo(4000, (k) => {
    const h = (q) => hash(ch('capeStack'), k, q);
    if (h(0) > 0.8) return null;
    let i = k * SITE + 2; for (let q = 2; q < SITE - 2; q++) if (brow(k * SITE + q) > brow(i)) i = k * SITE + q;
    if (!own(i) || grown(i) < 0.97 || low(i, 170) > SEA - 2) return null;
    const c = columnsOf(Math.floor(i / RIB))[1], R = 6 + 6.5 * h(1) ** 1.4, kind = h(2) < 0.36 && k % 3 === 0 ? 'arch' : h(2) < 0.8 ? 'stack' : 'low';
    return { k, i, o: c.foot + R + 5 + 16 * h(3), R, H: R * (1.6 + 2.1 * h(4)), kind, rock: rib(Math.floor(i / RIB)).kind };
  });
  const rocks = memo(4000, (k) => { // [{ i, o, R, H, tall }]
    const s = site(k), out = []; if (!s) return out;
    const h = (q) => hash(ch('capeRock'), k, q), n = 4 + Math.floor(h(0) * 5);
    if (s.kind !== 'low') out.push({ ...s, tall: true });
    for (let q = 0; q < n; q++) {
      const R = 1.2 + 3.2 * h(q * 5 + 1) ** 2, a = h(q * 5 + 2) * 6.28, d = s.R + R + 1 + 13 * h(q * 5 + 3), i = s.i + Math.cos(a) * d / DS * 1.6, o = s.o + Math.sin(a) * d * 0.9;
      if (!own(i)) continue;
      const c = columnsOf(Math.floor(i / RIB)), clearOf = Math.max(...c.map((v) => v.foot));
      if (o > clearOf + R * 0.6) out.push({ k: k * 16 + q + 1, i, o, R, H: R * (0.45 + 0.8 * h(q * 5 + 4)), rock: s.rock });
    }
    return out;
  });

  const C = new THREE.Color(), tint = (list, a, b, by = 0.1) => new THREE.Color(list[Math.floor(hash(ch('capeHue'), a, b) * list.length)]).multiplyScalar(1 - by / 2 + by * hash(ch('capeTone'), a, b));
  function* build(i0, i1, land) {
    if (!own(i0) && !own(i1 - 1)) { let any = false; for (let i = i0; i < i1 && !any; i += CELL) any = own(i); if (!any) return null; }
    shapes ??= makeShapes();
    const wood = planter({ hash, ch, rise, name: 'capePine' }), { pos, rgb } = wood;
    // (known winding: i runs up the coast, o out to sea; no test of the normal, so rock may overhang)
    const face = (a, b, c, col) => { land.p.push(...a, ...b, ...c); for (let q = 0; q < 3; q++) land.c.push(col.r, col.g, col.b); };
    for (let n = Math.floor(i0 / RIB) - 1; knot(n) < i1 + RIB * 2; n += 1) { columnsOf(n); if (n & 1) yield; }
    const cols = columns(i0, i1), B = TOPS.length;
    yield;
    const colour = (a, b, q, t) => {
      const v = a.cleft && !b.cleft ? b : a, key = v.n * 8 + v.m, f = q - B + 1; // f: rows down the face
      if (q < B - 2) return tint(FLOOR, key, q * 2 + t);
      const ref = v.r, x = (a.pts[q][1] + b.pts[q][1] + a.pts[q + 1][1] + b.pts[q + 1][1]) / 4;
      if (q >= B + FACE && v.hard) return x > -30 ? straw(tint(TURF, key, q)) : tint(x > SEA + 3 ? HUES[ref.kind] : WET, key, q * 2 + t); // (a bridge's valley: a rocky foot)
      if (q >= B + FACE) return x > -38 ? straw(tint(MEADOW, key, q)) : tint(SAND, key, q);
      if (q === B - 2) return straw(tint(TURF, key, q * 2 + t));
      if (!v.wet && x < -36 && f >= FACE - 1) return tint(SAND, key, q);
      if (x < SEA + 3.4 + 2 * noise('capeWet', v.X, 6)) return tint(WET, key, q * 2 + t);
      const side = a.cleft || b.cleft, rag = hash(ch('capeRag'), key, q * 2 + t), depth = f / (FACE - 1);
      if ((f === 0 && (ref.kind !== 'beds' || rag < 0.5)) || (side && ref.gully && depth < 0.3 + 0.45 * rag)) return straw(tint(TURF, key, q * 2 + t));
      if (ref.kind !== 'beds' && (f & 1) && f < 8 && rag < 0.62) return straw(tint(TURF, key, q * 2 + t)); // (grass on a ledge)
      const beds = ref.kind === 'beds', rust = noise('capeRust', v.X + depth * 9, 7) + 0.5 * noise('capeRustS', v.X * 3 + f * 5, 4) + 0.7 * (hash(ch('capeRust'), key, f) - 0.5) > (ref.kind === 'columns' ? 0.86 : 0.7);
      const c = tint(rust ? STAIN : beds ? [HUES.beds[(f * 7) & 3]] : HUES[ref.kind], key, q * 4 + t, beds ? 0.07 : 0.13);
      return c.multiplyScalar((side ? 0.8 : 1) * (beds ? (f & 1 ? 0.77 : 1.06) : 1));
    };
    for (let c = 0; c + 1 < cols.length; c++) {
      const a = cols[c], b = cols[c + 1];
      if (a.X < i0 || a.X >= i1 || !own((a.X + b.X) / 2)) continue;
      if (c % 12 === 0) yield;
      // Along the row it shares with world.js: a point to each sample.
      const edge = [a.p[0]]; for (let i = Math.floor(a.X) + 1; i < b.X - 1e-6; i++) { const q = section(i, VAL)[OFFS.indexOf(FROM)]; edge.push(landPt(i, VAL, q[0], q[1])); } edge.push(b.p[0]);
      const half = edge.length >> 1;
      for (let q = 0; q + 1 < edge.length; q++) face(edge[q], edge[q + 1], q < half ? a.p[1] : b.p[1], tint(FLOOR, Math.round(a.X * 4), q));
      face(edge[half], b.p[1], a.p[1], tint(FLOOR, Math.round(a.X * 4), 9));
      if (a.end || b.end) { // (an end: two lists of points of different lengths)
        const A = a.p.slice(1), D = b.p.slice(1), ya = a.pts.slice(1), yb = b.pts.slice(1); let s = 0, t = 0;
        while (s < A.length - 1 || t < D.length - 1) {
          const y = (ya[s][1] + yb[t][1]) / 2, k = Math.round(a.X * 4), hard = (a.end ? b : a).hard, col = hard ? (y > -30 ? straw(tint(TURF, k, s + t)) : tint(y > SEA + 3 ? HUES.blocks : WET, k, s + t)) : y > -38 ? straw(tint(MEADOW, k, s + t)) : tint(SAND, k, s + t);
          if (t >= D.length - 1 || (s < A.length - 1 && ya[s + 1][0] + ya[s][0] <= yb[t + 1][0] + yb[t][0])) { face(A[s], D[t], A[s + 1], col); s++; } else { face(A[s], D[t], D[t + 1], col); t++; }
        }
        continue;
      }
      for (let q = 1; q < ROWS - 1; q++) {
        if (q >= B + FACE && a.wet && b.wet) break;
        const p = a.p[q], r = b.p[q], s = b.p[q + 1], t = a.p[q + 1];
        const fr = q - B + 1, wide = Math.hypot(p[0] - r[0], p[2] - r[2]);
        if (fr > 0 && fr < FACE && wide > 3 && Math.abs(p[1] - t[1]) > 3) { // a panel of rock: broken about a point that stands out or in
          const h = (n) => hash(ch('capeMid'), (a.n * 8 + a.m) * 32 + q, n), u = 0.3 + 0.4 * h(0), z = 0.3 + 0.4 * h(1), nx = p[2] - r[2], nz = r[0] - p[0], out = (h(2) - 0.4) * Math.min(2.6, wide * 0.4) / wide;
          const M = [0, 1, 2].map((c) => mix(mix(p[c], r[c], u), mix(t[c], s[c], u), z)); M[0] -= nx * out; M[2] -= nz * out;
          face(p, r, M, colour(a, b, q, 0)); face(r, s, M, colour(a, b, q, 1)); face(s, t, M, colour(a, b, q, 2)); face(t, p, M, colour(a, b, q, 3));
        } else if (hash(ch('capeCut'), a.n * 8 + a.m, q) < 0.5) { face(p, r, t, colour(a, b, q, 0)); face(r, s, t, colour(a, b, q, 1)); } else { face(p, r, s, colour(a, b, q, 0)); face(p, s, t, colour(a, b, q, 1)); }
      }
      // White water along the foot, and a broken line of it farther out.
      if (a.wet && b.wet) {
        const wide = (v) => 1 + 3.4 * hash(ch('foam'), v.n * 8 + v.m, 0) ** 1.5 + (v.cleft ? 1.8 : 0), y = SEA + 0.14, q0 = a.foot - 0.6, q1 = b.foot - 0.6, wa = a.foot + wide(a), wb = b.foot + wide(b), mid = (a.X + b.X) / 2, wm = Math.max(a.foot, b.foot) + 0.7;
        const col = tint(FOAM, a.n, a.m, 0.04), M = P(mid, wm, y);
        face(P(a.X, q0, y), P(b.X, q1, y), M, col); face(P(a.X, q0, y), M, P(a.X, wa, y), col); face(P(b.X, q1, y), P(b.X, wb, y), M, col);
        if (hash(ch('foamOut'), a.n, a.m) < 0.5) { const d = 5 + 5 * hash(ch('foamOut'), a.n, 20 + a.m), oa = a.foot + d, ob = b.foot + d + 1.5 * (hash(ch('foamOut'), a.n, 40 + a.m) - 0.5), t = 0.5 + 0.9 * hash(ch('foamOut'), a.n, 60 + a.m); face(P(a.X, oa, y), P(b.X, ob, y), P(mid, (oa + ob) / 2 + t, y), col); }
      }
    }

    // ---- the wood ----
    const { place, pine } = wood;
    let row = 0;
    for (let d = -0.6; d < 150; row++) { // rows in from the brow, so the edge is always closed
      const gap = d < 10 ? 4.2 : d < 34 ? 5.6 : 6.6, N = Math.round(((i1 - i0) * DS) / gap), step = (i1 - i0) / N, K = Math.round(i0 / (i1 - i0)) * 64;
      for (let n = 0; n < N; n++) {
        const h = (q) => hash(ch('capeWood'), K + n, row * 16 + q), X = Math.min(i1 - 0.01, i0 + (n + 0.5 + (row & 1 ? 0.25 : -0.25) + (h(0) - 0.5) * 0.6) * step);
        if (!own(X)) continue;
        const b = drawn(X), inTunnel = S(Math.floor(X)).tun >= 0, o = b.e - d - (h(1) - 0.5) * gap * 0.6;
        if (o < (inTunnel ? 11 : FROM + 1.5) || w(X) < 0.04 + 0.12 * h(9)) continue;
        const [x, y, z] = P(X, o, o < FROM ? plain(X, o) : o > b.e ? b.y(b.e) - (o - b.e) * 1.5 : b.y(o)), edge = d < 9, r = gap * (edge ? 0.62 : 0.56 + 0.3 * h(2) * h(2)) * (0.9 + 0.3 * h(8)), t = h(6);
        if (edge && h(10) < 0.08) continue;
        C.set(LEAF[Math.floor(h(3) * LEAF.length)]);
        place((edge ? shapes.low : shapes.round)[Math.floor(h(4) * 8)], x - (edge ? 0.6 : 0), y + r * (edge ? 0.35 : 0.6), z, r, r * (0.9 + 0.4 * h(7)), C, 0.82 + 0.22 * clamp(0.5 + 0.5 * noise('capeLie', X + o * 0.4, 14)), t < 0.22 ? 0.2 : t < 0.6 ? 0.6 : 0.89);
        // (on a steep flank more trees stand on the same spread of plan)
        const more = edge || o < FROM + 3 ? 0 : Math.min(4, Math.floor(Math.hypot(b.y(o + 2) - y, (drawn(X + 1.5).y(o) - y) * 0.67) * 0.8 + h(11) - 0.2));
        for (let m = 0; m < more; m++) {
          const g = (q) => hash(ch('capeMore'), K + n, row * 64 + m * 8 + q), X2 = Math.min(i1 - 0.01, Math.max(i0, X + (g(0) - 0.5) * step * 1.2)), o2 = o + (g(1) - 0.5) * gap * 1.2, r2 = gap * (0.46 + 0.24 * g(2)); if (!own(X2) || o2 < FROM + 1) continue;
          const D = drawn(X2); if (o2 > D.e) continue;
          const [u, v, s] = P(X2, o2, D.y(o2)); C.set(LEAF[Math.floor(g(3) * LEAF.length)]);
          place(shapes.round[Math.floor(g(4) * 8)], u, v + r2 * 0.5, s, r2, r2 * (0.9 + 0.4 * g(5)), C, 0.86, g(6) < 0.22 ? 0.2 : g(6) < 0.6 ? 0.6 : 0.89);
        }
      }
      d += gap * 0.8;
      if (row & 1) yield;
    }
    let step = 0;
    for (const a of cols) { // on the brow of a buttress: a pine by itself, or two; bushes down its gullies and on its ledges
      if (a.end || a.X < i0 || a.X >= i1 || a.k < 0.6) continue;
      if (++step % 12 === 0) yield;
      const h = (q) => hash(ch('capeEdge'), a.n * 8 + a.m, q);
      if (!a.cleft && h(0) < 0.3) { const o = a.brow - 1 - 3 * h(1), [x, , z] = P(a.X, o, 0); pine(x, drawn(a.X + 0.01).y(o), z, 5.5 + 4.5 * h(2), a.n * 8 + a.m); }
      const full = a.gully && a.cleft, steps = full ? [0, 1, 2, 3, 4, 5, 6] : [-1, 1, 3, 5];
      if (a.gully) { // scrub filling the gully between this column and the next
        const b = cols[cols.indexOf(a) + 1]; if (b && !b.end && (a.cleft || b.cleft) && b.X - a.X < 3) for (let q = 0; q < 14; q++) { const g = (n) => hash(ch('capeDrape'), (a.n * 8 + a.m) * 16 + q, n), v = g(0) ** 1.4 * 6.5, l = Math.floor(v), u = g(1), t = v - l, p = [0, 1, 2].map((c) => mix(mix(a.p[B - 1 + l][c], b.p[B - 1 + l][c], u), mix(a.p[B + l][c], b.p[B + l][c], u), t)), r = 1.3 + 1.7 * g(2); if (p[1] < SEA + 12) continue; C.set(LEAF[Math.floor(g(3) * LEAF.length)]); place(shapes.low[Math.floor(g(4) * 8)], p[0], p[1] + r * 0.1, p[2], r, r * 1.2, C, 0.8 + 0.2 * g(6), g(5) < 0.5 ? 0.6 : 0.89); }
      }
      for (const q of steps) { if (h(10 + q) > (full ? 1 - q * 0.09 : q < 0 ? 0.75 : 0.26)) continue; const p = a.p[B + q], r = (full ? 2 : 1.2) + 1.9 * h(20 + q); if (a.pts[B + q][1] < SEA + 9) continue; C.set(LEAF[Math.floor(h(30 + q) * LEAF.length)]); place(shapes.low[Math.floor(h(40 + q) * 8)], p[0], p[1] + r * 0.25, p[2], r, r, C, 0.92, h(50 + q) < 0.5 ? 0.6 : 0.89); }
    }

    yield;
    // ---- the rocks in the sea ----
    for (let k = Math.floor(i0 / SITE) - 1; k <= Math.floor(i1 / SITE); k++) for (const s of rocks(k)) {
      if (s.i < i0 || s.i >= i1) continue;
      const h = (q) => hash(ch('capeSea'), s.k, q), [x, , z] = P(s.i, s.o, SEA), up = rise(z), sides = s.tall ? 9 : 7, turn = h(0) * 6, hue = HUES[s.rock];
      const tall = (q) => [q[0], q[1] > SEA ? up(SEA, q[1] - SEA) : q[1], q[2]], put = (a, b, c, col) => face(tall(a), tall(b), tall(c), col); // (true metres above the sea)
      const ring = (cx, cz, r, y, q0, by = 0.3, sq = 1) => Array.from({ length: sides }, (_, e) => { const g = turn + ((e + (h(2 + e) - 0.5) * 0.55) / sides) * 6.283, l = r * (1 - by / 2 + by * hash(ch('capeSeaV'), s.k, q0 * 16 + e)) * (0.8 + 0.4 * h(12 + e)); return [cx + Math.cos(g) * l * sq, y + (hash(ch('capeSeaY'), s.k, q0 * 16 + e) - 0.5) * r * 0.12, cz + Math.sin(g) * l]; });
      const band = (A, D, col) => { for (let e = 0; e < sides; e++) { const f = (e + 1) % sides; put(A[e], D[e], A[f], col(e, 0)); put(A[f], D[e], D[f], col(e, 1)); } }; // (A below D, seen from outside)
      const broken = (A, D, col, l) => { for (let e = 0; e < sides; e++) { const f = (e + 1) % sides, g = (q) => hash(ch('capeChip'), s.k * 8 + l, e * 4 + q), u = 0.3 + 0.4 * g(0), v = 0.3 + 0.4 * g(1), M = [0, 1, 2].map((c) => mix(mix(A[e][c], A[f][c], u), mix(D[e][c], D[f][c], u), v)), out = 1 + (g(2) - 0.4) * 0.28; M[0] = x + (M[0] - x) * out; M[2] = z + (M[2] - z) * out; [[A[f], A[e]], [A[e], D[e]], [D[e], D[f]], [D[f], A[f]]].forEach(([a, b], t) => put(a, b, M, col(e, t))); } };
      const cap = (A, y, col) => { const m = A.reduce((c, p) => [c[0] + p[0] / sides, 0, c[2] + p[2] / sides], [0, 0, 0]); m[1] = y; for (let e = 0; e < sides; e++) put(A[e], m, A[(e + 1) % sides], col(e)); };
      const wet = (e, t) => tint(WET, s.k, e * 2 + t), dry = (l) => (e, t) => tint(hue, s.k * 8 + l, e * 2 + t, 0.14), turf = (e) => straw(tint(TURF, s.k, e));
      const foam = (r, cx = x, cz = z) => { const A = Array.from({ length: sides * 2 }, (_, e) => { const g = turn + (e / sides) * 3.1416, l = r * (0.95 + (e & 1 ? 0.1 : 0.5) * hash(ch('capeSeaF'), s.k, e)); return [cx + Math.cos(g) * l, SEA + 0.14, cz + Math.sin(g) * l]; }), m = [cx, SEA + 0.14, cz]; for (let e = 0; e < A.length; e++) put(A[e], m, A[(e + 1) % A.length], tint(FOAM, s.k, e, 0.04)); };
      foam(s.R * (s.kind === 'arch' && s.tall ? 1.7 : 1.45));
      if (s.kind === 'arch' && s.tall) { // a leg each side and the rock left over the gap: one ring of rock swept over
        const n = 8, H = Math.max(s.H * 0.8, s.R * 1.7), A = s.R * 1.25, ca = Math.cos(0.5 + 0.9 * h(29)), sa = Math.sin(0.5 + 0.9 * h(29)), secs = Array.from({ length: n + 1 }, (_, q) => {
          const g = (q / n) * Math.PI, thick = s.R * (0.52 + 0.24 * h(30 + q) - 0.12 * Math.sin(g)), cz = z - Math.cos(g) * A, cy = SEA - 0.4 + Math.sin(g) * (H - thick), nz = -Math.cos(g), ny = Math.sin(g);
          return Array.from({ length: 6 }, (_, e) => { const u = (e / 6) * 6.283 + 0.3, l = thick * (0.8 + 0.35 * hash(ch('capeArch'), s.k, q * 8 + e)); const dx = Math.sin(u) * l * 0.95, dz = cz - z + Math.cos(u) * l * nz; return [x + dx * ca + dz * sa, Math.max(SEA, cy + Math.cos(u) * l * ny), z + dz * ca - dx * sa]; });
        });
        for (let q = 0; q < n; q++) for (let e = 0; e < 6; e++) { const f = (e + 1) % 6, yy = (secs[q][e][1] + secs[q + 1][f][1]) / 2, up = (e === 0 || e === 5) && q > 1 && q < n - 2, col = (t) => (yy < SEA + 2.4 ? wet(e + q * 6, t) : up ? turf(e + q * 6) : dry(1)(e + q * 6, t)); put(secs[q][e], secs[q + 1][e], secs[q][f], col(0)); put(secs[q][f], secs[q + 1][e], secs[q + 1][f], col(1)); }
        pine(x, up(SEA, H * 0.93), z + (h(40) - 0.5) * s.R, 4 + 2 * h(41), s.k + 7000);
      } else if (s.tall) { // sheer sides, a broken shoulder, a green top
        const { R, H } = s, lx = (h(20) - 0.5) * R * 0.35, lz = (h(21) - 0.5) * R * 0.35, L = [[1.12, -0.2], [1.02, 2.6], [0.9, H * 0.42], [0.8, H * 0.46], [0.72, H * 0.84], [0.5, H]].map(([r, y], l) => ring(x + lx * (y / H), z + lz * (y / H), R * r, SEA + y, l, l < 2 ? 0.2 : 0.3).map((p, e) => { // (its shoulders on some sides only)
          const c = [x + lx * (y / H), z + lz * (y / H)], full = l > 2 && hash(ch('capeShoulder'), s.k, e >> 1) < 0.5 ? 0.92 / r : 1, y2 = l > 1 && l < 5 ? (hash(ch('capeShoulder'), s.k, 20 + (e >> 1) + (l === 4 ? 9 : 0)) - 0.5) * H * 0.3 : 0; return [mix(c[0], p[0], l === 5 ? 1 + (full - 1) * 0.5 : full), p[1] + y2, mix(c[1], p[2], l === 5 ? 1 + (full - 1) * 0.5 : full)];
        }));
        L.slice(1).forEach((D, l) => (l === 1 || l === 3 ? broken : band)(L[l], D, l === 0 ? wet : l === 4 ? (e, t) => (hash(ch('capeSeaG'), s.k, e) < 0.6 ? turf(e) : dry(l)(e, t)) : dry(l), l));
        cap(L.at(-1), SEA + H + 0.3, turf);
        const n = 1 + Math.floor(h(22) * 3);
        for (let q = 0; q < n; q++) pine(x + lx + (h(23 + q) - 0.5) * R * 0.6, up(SEA, H - 0.2), z + lz + (h(26 + q) - 0.5) * R * 0.6, 3.5 + 3 * h(29 + q), s.k * 4 + q + 9000);
        for (let q = 0; q < 4; q++) { const g = h(40 + q) * 6.28, r = 1 + 1.1 * h(44 + q); C.set(LEAF[Math.floor(h(48 + q) * 6)]); place(shapes.low[q], x + lx + Math.cos(g) * R * 0.38, up(SEA, H * 0.97), z + lz + Math.sin(g) * R * 0.38, r, r, C, 0.95, 0.6); }
      } else { // awash: a low jagged back
        // (long, in tilted slabs: each corner its own height)
          const { R, H } = s, sq = 0.6 + 0.9 * h(30), slab = (r, y, q, a) => ring(x, z, r, y, q, 0.5, sq).map((p, e) => [p[0], p[1] + a * H * (hash(ch('capeSlab'), s.k, q * 8 + e) - 0.35), p[2]]), A = ring(x, z, R, SEA - 0.1, 0, 0.3, sq), D = slab(R * 0.86, SEA + H * 0.35, 1, 0.5), E = slab(R * 0.5, SEA + H * 0.75, 2, 0.8), top = (e, t) => (H > 1.8 ? dry(1)(e, t) : wet(e, t));
          band(A, D, wet); band(D, E, top); cap(E, SEA + H * (0.7 + 0.3 * h(31)), (e) => top(e, 2));
      }
    }
    return pos.length ? { pos, rgb } : null;
  }
  const marks = (i0, i1) => { const out = []; for (let k = Math.floor(i0 / CELL), was = null; k * CELL <= i1; k++) { if (cell(k)) { if (!was) out.push(was = { kind: 'headland', from: k * CELL * DS }); was.to = (k + 1) * CELL * DS; } else was = null; } for (let k = Math.floor(i0 / SITE); k * SITE < i1; k++) { const s = site(k); if (s) out.push({ kind: s.kind, m: s.i * DS, o: Math.round(s.o), h: Math.round(s.H) }); } return out; };
  return { own, ground, build, marks, edge: (X) => drawn(X).e };
}
