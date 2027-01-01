import * as THREE from 'three';
import { straw } from './coast.js';
import { planter } from './pine.js';
import { crownFacets } from './mountain.js';
import { Cache } from './memory.js';
import { ROCK as RED, WET as WET_RED, PALE, MAQUIS } from './redcoast.js';

// The valley under a bridge (design/zones/ravine.md), whole: from the mountain's foot, under the deck, down to the sea.
//
//   arch    a narrow gorge: buttresses of rock standing forward with clefts between, benches with wood on them,
//           rubble at their feet
//   river   a broad bed between lower banks, shingle bars at its bends
//
// The water comes down in steps, as it does in any steep valley: a still pool, a short white fall, the next pool;
// and at the shore it opens across the beach. Behind, it can be followed some way up into the wood.
//
//   const gorge = createGorge({ … });
//   gorge.own(i)                 is the land over i … i+1 drawn here (both sides of the road)?
//   gorge.apron(i)               or only its beach (the few metres between the shore's own cells and the valley)?
//   gorge.yAt(i, side, off)      the land's height in the valley (null: outside). off: m from the centre line
//   gorge.edge(i)                m out to where the land goes into the sea (null: outside)
//   gorge.stream(i, d)           is the stream here, d m in from the foot of the mountain?
//   gorge.valley(n)              bridge n's valley: { A, B (samples), middle(off), wide(off) (m from A), … }
//   yield* gorge.build(i0, i1, land)   the valleys that begin in this chunk → { wood: { pos, rgb }, water: { p, w } }
//
// Across the valley a row is a line of 19 points: edge, rim, face, bench, faces, foot, water's edge, bed … and back up.
// All from hash() and noise(), no rand().

const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
const mix = (a, b, t) => a + (b - a) * t;
const ease = (a, b, x) => { const t = clamp((x - a) / (b - a)); return t * t * (3 - 2 * t); };
const ROCK = [0x978d7e, 0x8a8175, 0xa19787, 0x7e766b], WET = [0x5d5850, 0x544f49, 0x67615a], GRIT = [0x77705f, 0x6b6556, 0x827a68];
const GRAVEL = [0xb9b3a4, 0xaaa495, 0xc4bdac], SAND = [0xd9c99f, 0xcfbf95, 0xe0d2ab], GREEN = [0x5f8a3a, 0x6b9640, 0x557d35], MOSS = [0x587d38, 0x4c7033, 0x648a41];
const STONE = [0xa8a497, 0x99958a, 0xb5b0a2], LEAF = [0x3f6b35, 0x4d7a3a, 0x3a6433, 0x5a8540, 0x46703a], MOOR = [0x7d8450, 0x8a8c58, 0x6f7a48];
const K = 9, N = 2 * K + 1, MID = K, CELL = 4; // (K points a side: water's edge, foot, face, face, bench, bench, face, rim, edge)

let crowns = null;
function makeCrowns() {
  let seed = 77;
  const R = () => { const v = Math.sin(seed++ * 71.3) * 43758.5453; return v - Math.floor(v); };
  return Array.from({ length: 8 }, () => crownFacets(R, 7, [[0.75, -0.5, 0.68], [1.05, 0.05, 0.9], [0.66, 0.6, 1.1]], 0.9, 0.34, false));
}

export function createGorge({ S, DS, HALF, MTN, VAL, SEA, bridges, ravine, landPt, section, shore, eng, azur = () => 0, hellas = null, mountain, elevation, noise, hash, ch }) {
  const sites = new Cache(), IN = HALF + 20, OUT = HALF + 75, DECK = HALF + 1.7;
  const busy = new Set();
  const at = (P, off) => { let k = 1; while (k < P.length - 1 && P[k][0] < off) k++; const a = P[k - 1], b = P[k]; return mix(a[1], b[1], clamp((off - a[0]) / Math.max(1e-6, b[0] - a[0]))); };

  // The land along one line across the coast where the valley begins or ends: [off, y] from the mountain's foot to the sea.
  function line(i, beach) {
    const m = section(i, MTN).map((q) => [-q[0], q[1]]).reverse(), v = section(i, VAL), lay = S(i).lay, out = [];
    for (const q of v) {
      if (beach && q[0] > OUT + lay - 0.01) break;
      const was = out.at(-1);
      if (q[1] < SEA + 0.12) { out.push([mix(was[0], q[0], (was[1] - SEA - 0.02) / Math.max(1e-6, was[1] - q[1])), SEA + 0.02]); break; }
      out.push([q[0], q[1]]);
    }
    if (beach) for (const [o, y] of shore.ends(i)) out.push([o + HALF + lay, y]);
    return [...m, [-HALF, -0.4], [HALF, -0.4], ...out];
  }
  function site(n) {
    if (sites.has(n)) return sites.get(n);
    const br = bridges[n]; if (!br || busy.has(n)) return null;
    busy.add(n);
    let A = br.a, B = br.b + 1; while (A < B && ravine(A + 1) <= 0) A++; while (B > A && ravine(B - 1) <= 0) B--;
    let a0 = Math.floor(A / CELL) * CELL, b0 = Math.ceil(B / CELL) * CELL; const W = (B - A) * DS, beachA = shore.own(a0 - 1), beachB = shore.own(b0); if (!beachA) a0 = A; if (!beachB) b0 = B; // (no beach beside it, such as at a harbour: straight on to the plain ground)
    const lineA = line(A, beachA), lineB = line(B, beachB), arch = br.kind !== 'river', key = ch('gorge') + br.a * 7;
    const h = (q, r = 0) => hash(key, q, r), wave = (name, off, span) => noise(name, off + (br.a % 997) * 31, span), english = eng(br.a) > 0.5, greek = hellas?.on(br.a) > 0.5, azure = greek || azur(br.a) > 0.5;
    const endA = lineA.at(-1)[0], endB = lineB.at(-1)[0], end = (x) => mix(endA, endB, ease(0, 1, x / W)) + 3.5 * Math.sin((Math.PI * clamp(x / W)));
    // The water's level: pools, and the falls between them { a, b, y0, y1 }.
    const top = arch ? -18.4 : -4.6, sea = SEA + 0.12, falls = [];
    const want = (off) => Math.max(sea, Math.min(top, Math.min(at(lineA, off), at(lineB, off)) - (arch ? mix(6, 3.5, ease(15, 60, off)) : 3)));
    if (arch) falls.push({ a: -15.5, b: -14.6, y0: top + 1.5, y1: top });
    let y = top;
    for (let off = HALF + 3; off < Math.min(endA, endB) - 6 && y > sea; off += 0.5) {
      const t = want(off), D = (arch ? 1.6 : 2.2) + 2.4 * h(1, falls.length);
      if (y - t < D && !(t <= sea && y - t > 0.02)) continue;
      const y1 = want(off + 4.5), b = off + 0.7 + (y - y1) * 0.22; falls.push({ a: off, b, y0: y, y1 }); y = y1; off = b + 2;
    }
    const level = (off) => { let v = falls.length ? falls[0].y0 : top; for (const f of falls) { if (off <= f.a) break; v = mix(f.y0, f.y1, clamp((off - f.a) / (f.b - f.a))); } return v; };
    // The river across: its middle (m from A) and half its width.
    const wide = (off) => { const w = (arch ? clamp(0.17 * W, 3.2, 6) : W * mix(0.31, 0.2, ease(14, 34, off))) * (1 + 0.25 * wave('gorgeWide', off, 13)); return mix(w, Math.min(W * 0.34, w * 1.7), ease(OUT - 8, OUT + 20, off)); };
    const middle = (off) => W / 2 + (arch ? 0.17 : 0.09) * W * wave('gorgeBend', off, 24) * (1 - 0.7 * ease(OUT - 25, OUT + 5, off));
    // Its ledges run ragged across it: how far down the valley a point x across lies from its row.
    const skew = (x, off) => (arch ? 1.1 : 3) * wave('gorgeSkew', x + off * 0.2, arch ? 4 : 6.5) * ease(DECK + 0.8, DECK + 6, off) * (1 - ease(OUT - 7, OUT - 1, off));
    // The rows down the valley.
    const offs = [-IN]; for (let o = -IN + 3; o < -DECK - 2; o += 3) offs.push(o); offs.push(-DECK - 0.8, -DECK, -2.2, 2.2, DECK, DECK + 0.8); for (let o = DECK + 3.4; o < OUT - 1; o += 3) offs.push(o); offs.push(OUT);
    for (const f of falls) for (const o of [f.a, f.b, f.b + 1.8]) if (o < OUT - 1) { for (let k = offs.length - 2; k > 0; k--) if (Math.abs(offs[k] - o) < 1.1 && Math.abs(Math.abs(offs[k]) - DECK) > 0.9 && !falls.some((g) => g.a === offs[k] || g.b === offs[k])) offs.splice(k, 1); offs.push(o); offs.sort((p, q) => p - q); }
    const rowOf = (off, t, r) => {
      const deck = Math.abs(off) <= DECK + 0.01 && t < 0, lv = t < 0 ? level(off) : Math.max(sea, mix(level(OUT), sea, clamp(t * 1.6))), c = middle(off), w = Math.max(1.6, wide(off)), bed = t < 0 && off > DECK ? Math.min(lv, level(off + (arch ? 1.5 : 4.5))) : lv; // (the bed is down at the next pool already where a ledge bends)
      const up = (P, e) => (t < 0 ? at(P, off) : at(P, mix(OUT, e, t))), ya = up(lineA, endA), yb = up(lineB, endB), land = (x) => mix(ya, yb, clamp(x / W));
      const P = Array(N), low = t < 0 ? 0 : t, x0 = [], J = (q) => h(40 + q, r) - 0.5;
      for (const s of [-1, 1]) { // from the water up
        const room = s < 0 ? c - w : W - c - w, bar = Math.min(room * 0.35, (arch ? 0.9 : 1.2) + (arch ? 2.2 : 5) * Math.max(0, s * wave('gorgeBend', off + 6, 24)) + 0.9 * h(3 + s, r)), run = room - bar;
        const idx = (k) => MID + s * k, X = (d) => c + s * (w + d), n1 = wave(`gorgeRib${s}`, off, 6.5) + 0.5 * J(s + 2), n2 = wave(`gorgeRib2${s}`, off, 10) + 0.6 * J(s + 5);
        const cleft = clamp((n1 - 0.12) * 1.9), out = clamp(-n1 * 1.6), lean = (cleft - 0.55 * out) * (arch ? 0.26 : 0.15); // (buttresses are broad, the clefts between them narrow and deep)
        const foot = lv + (t < 0 ? 0.45 + 0.7 * h(8 + s, r) + 0.8 * cleft * (arch ? 1 : 0.4) : 0.3 * (1 - low));
        const f = arch ? [0, 0.1 + lean, 0.17 + 1.15 * lean + 0.05 * J(s + 9), 0.36 + lean + 0.08 * n2, 0.52 + 0.8 * lean + 0.1 * n2, 0.66 + 0.75 * lean + 0.06 * J(s + 17), 0.84 + 0.4 * lean] : [0, 0.14 + lean, 0.3 + lean, 0.42 + 0.1 * n2, 0.58 + 0.1 * n2, 0.72 + 0.6 * lean, 0.86];
        const g = arch ? [0, 0.27 + 0.1 * J(s + 21), 0.5 + 0.1 * n2, 0.57 + 0.09 * n2, 0.62 + 0.08 * n2, 0.85 + 0.1 * J(s + 25), 1] : [0, 0.3 + 0.12 * J(s + 21), 0.46 + 0.08 * n2, 0.52, 0.58, 0.84, 1];
        for (let k = 1; k < 7; k++) f[k] = Math.min(0.955 - 0.03 * (6 - k), Math.max(f[k], f[k - 1] + 0.03));
        P[idx(1)] = [X(0), Math.max(SEA + 0.02, bed - 0.08)];
        for (let k = 0; k < 7; k++) { const x = X(bar + run * f[k]), top2 = deck ? Math.min(-1.7, land(x)) : land(x) - (k === 6 ? 0.25 : 0) + (k === 6 && t < 0 ? 0.9 * J(s + 14) : 0); P[idx(k + 2)] = [x, k ? mix(foot, Math.max(foot, top2), g[k]) : Math.min(foot, Math.max(lv, top2))]; }
        P[idx(K)] = [s < 0 ? 0 : W, s < 0 ? ya : yb];
      }
      P[MID] = [c, Math.max(SEA + 0.02, bed - 0.6)];
      const pts = P.map(([x, yy], k) => { const o = t < 0 ? off + (Math.abs(k - MID) < 2 ? skew(x, off) : Math.abs(k - MID) === 2 ? 0.5 * skew(x, off) : 0) : mix(OUT, end(x), t); return { x, o, y: t >= 1 ? SEA + 0.02 : yy }; });
      return { off, t, lv, c, w, pts };
    };
    const rows = offs.map((o, r) => rowOf(o, -1, r)); for (const [k, t] of [0.28, 0.52, 0.76, 1].entries()) rows.push(rowOf(mix(OUT, (endA + endB) / 2, t), t, offs.length + k));
    const s = { n, A, B, a0, b0, W, arch, english, azure, greek, rows, falls, level, middle, wide, skew, lineA, lineB, beachA, beachB, end, h, key };
    busy.delete(n); if (sites.size > 200) sites.clear(); sites.set(n, s); return s;
  }
  const near = (i) => { for (const q of [0, 1, -1, 2, -2, 3, -3, 4, -4, 5, -5, 6, -6]) { const b = S(Math.floor(i) + q).br; if (b >= 0) return site(b); } return null; };
  const own = (i) => { const s = near(i); return !!s && i >= s.A && i < s.B; };
  const apron = (i) => { const s = near(i); return !!s && ((i >= s.a0 && i < s.A) || (i >= s.B && i < s.b0)); };
  const across = (r, x) => { let k = 1; while (k < N - 1 && r.pts[k].x < x) k++; const a = r.pts[k - 1], b = r.pts[k]; return mix(a.y, b.y, clamp((x - a.x) / Math.max(1e-6, b.x - a.x))); };
  function yAt(i, side, off) {
    const s = near(i); if (!s || i <= s.A || i >= s.B) return null;
    const x = (i - s.A) * DS, o = side * off, R = s.rows; let k = 1;
    if (o <= OUT) { while (k < R.length - 1 && R[k].off < o) k++; return mix(across(R[k - 1], x), across(R[k], x), clamp((o - R[k - 1].off) / (R[k].off - R[k - 1].off))); }
    const t = (o - OUT) / (s.end(x) - OUT), k0 = R.findIndex((r) => r.t > 0); if (t >= 1) return SEA + 0.1; // (as world.js's own sea floor)
    k = k0; while (k < R.length - 1 && R[k].t < t) k++; return mix(across(R[k - 1], x), across(R[k], x), clamp((t - Math.max(0, R[k - 1].t)) / (R[k].t - Math.max(0, R[k - 1].t))));
  }
  const lineAt = (s, i) => (i <= s.A ? (i === s.A ? s.lineA : line(i, s.beachA)) : i === s.B ? s.lineB : line(i, s.beachB));
  const edge = (i) => { const s = near(i); if (!s || i < s.a0 || i > s.b0) return null; return i > s.A && i < s.B ? s.end((i - s.A) * DS) : lineAt(s, i).at(-1)[0]; };
  const REACH = 72; // m the stream can be followed up into the wood
  const stream = (i, d) => { const s = near(i); return !!s && d < REACH && Math.abs((i - s.A) * DS - s.middle(-IN)) < mix(s.wide(-IN), 1.8, d / REACH) + 2.6; };

  function* build(i0, i1, land) {
    const water = { p: [], w: [] }; let wood = null;
    for (let n = 0; n < bridges.length; n++) {
      if (bridges[n].a < i0 || bridges[n].a >= i1) continue;
      const s = site(n); if (!s) continue;
      wood ??= planter({ hash, ch, rise: (z) => { const e = elevation(z), g = 1 + e / -SEA, up = (y) => (y < SEA ? y : y < 0 ? SEA + (y - SEA) * g : y + e), down = (y) => (y < SEA ? y : y < e ? SEA + (y - SEA) / g : y - e); return (y0, dy) => down(up(y0) + dy); }, name: 'gorgePine' });
      const { rows, W, key, h } = s, P = (x, o, y) => { const X = s.A + x / DS, i = Math.floor(X), f = X - i, side = o < 0 ? MTN : VAL, p = landPt(i, side, Math.abs(o), y); if (f < 1e-6) return p; const q = landPt(i + 1, side, Math.abs(o), y); return [mix(p[0], q[0], f), y, mix(p[2], q[2], f)]; };
      const tint = (list, a, b, by = 0.07) => new THREE.Color(list[Math.floor(hash(key + 1, a, b) * list.length)]).multiplyScalar(1 - by / 2 + by * hash(key + 2, a, b));
      const put = (a, b, c, col) => { land.p.push(...a, ...b, ...c); for (let q = 0; q < 3; q++) land.c.push(col.r, col.g, col.b); }; // (a, then up the coast, then out: faces up)
      const green = s.greek ? hellas.GREEN : s.azure ? MAQUIS : s.english ? MOOR : GREEN, rock = s.greek ? hellas.STONE : s.azure ? RED : s.english ? GRIT : ROCK, sand = s.greek ? hellas.STONE : s.azure ? RED : s.english ? GRIT : SAND, wet = s.azure && !s.greek ? WET_RED : WET;
      // What a facet is made of, by how steep it is and where: k, its place across the row.
      const stuff = (a, b, c, k, r, t) => {
        const u = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], v = [c[0] - a[0], c[1] - a[1], c[2] - a[2]], nx = u[1] * v[2] - u[2] * v[1], ny = u[2] * v[0] - u[0] * v[2], nz = u[0] * v[1] - u[1] * v[0], flat = Math.abs(ny) / (Math.hypot(nx, ny, nz) || 1);
        const y = (a[1] + b[1] + c[1]) / 3, low = Math.abs(k + 0.5 - MID) < 2, id = r * 64 + k * 2 + t, beach = rows[r].off > OUT - 9 - 6 * hash(key + 3, r, k);
        if (low) return beach ? tint(rows[r].t > 0.4 || s.azure ? sand : s.english ? GRIT : GRAVEL, id, 1) : tint(flat > 0.5 ? (s.greek ? hellas.STONE : s.azure ? PALE : GRAVEL) : wet, id, 1);
        if (beach && flat > (y > SEA + 2.5 ? 0.8 : 0.5)) return tint(sand, id, 2, 0.05);
        const shade = Math.abs(rows[r].off) < DECK + 1.5; // (little grows under the deck)
        if (shade && flat > 0.6) return tint(hash(key + 7, r, k) < 0.3 ? (s.english ? green : MOSS) : hash(key + 7, r, k) < 0.6 && !s.azure ? GRAVEL : rock, id, 5).multiplyScalar(0.92);
        if (flat > (s.arch ? (Math.abs(k + 0.5 - MID) < 7 ? 0.76 : 0.66) : 0.58)) return straw(tint(Math.abs(k + 0.5 - MID) < 7 ? (s.english ? green : MOSS) : green, id, 3));
        const c2 = tint(y < rows[r].lv + 1.3 ? wet : rock, Math.floor(y / 3.1 + 0.7 * noise('gorgeBed', r * 3 + (k < MID ? 0 : 500), 9)), 4, 0.12); // (in beds, and darker in the clefts)
        return c2.multiplyScalar(0.95 + 0.12 * hash(key + 5, r, k * 2 + t) - 0.3 * clamp((noise(`gorgeRib${k < MID ? -1 : 1}`, rows[r].off + (bridges[n].a % 997) * 31, 6.5) - 0.05) * 1.6));
      };
      const facet = (a, b, c, k, r, t) => put(a, b, c, stuff(a, b, c, k, r, t));
      // Between two lines of points that need not match: E (its rows [o, point]) and F. `flip`: E lies up the coast of F.
      const stitch = (E, F, flip, col) => { let a = 0, b = 0; while (a < E.length - 1 || b < F.length - 1) { if (b >= F.length - 1 || (a < E.length - 1 && E[a + 1][0] + E[a][0] <= F[b + 1][0] + F[b][0])) { flip ? put(F[b][1], E[a][1], E[a + 1][1], col(E[a][0], a + b)) : put(E[a][1], F[b][1], E[a + 1][1], col(E[a][0], a + b)); a++; } else { flip ? put(F[b][1], E[a][1], F[b + 1][1], col(F[b][0], a + b)) : put(E[a][1], F[b][1], F[b + 1][1], col(F[b][0], a + b)); b++; } } };
      const V = rows.map((r) => r.pts.map((p) => P(p.x, p.o, p.y)));
      for (let r = 0; r + 1 < rows.length; r++) for (let k = 1; k < N - 2; k++) {
        const a = V[r][k], b = V[r][k + 1], c = V[r + 1][k], d = V[r + 1][k + 1];
        if (r === 0) continue;
        if (hash(key + 6, r, k) < 0.5) { facet(a, b, c, k, r, 0); facet(b, d, c, k, r, 1); } else { facet(a, b, d, k, r, 0); facet(a, d, c, k, r, 1); }
      }
      // Its first row lies along the mountain's own line, a point to each sample.
      { const R0 = rows[0], T = []; for (let i = s.A; i <= s.B; i++) { const x = (i - s.A) * DS, y = i === s.A ? s.lineA[0][1] : i === s.B ? s.lineB[0][1] : across(R0, x); T.push([x, P(x, -IN, y)]); }
        const U = rows[1].pts.map((p, k) => [p.x, V[1][k]]).slice(1, N - 1); let a = 0, b = 0; const col = (p, q, w) => stuff(p, q, w, clamp(Math.floor((T[Math.min(a, T.length - 1)][0] / W) * (N - 1)), 1, N - 3), 0, a + b);
        const T2 = T; while (a < T2.length - 1 || b < U.length - 1) { if (b >= U.length - 1 || (a < T2.length - 1 && T2[a + 1][0] + T2[a][0] <= U[b + 1][0] + U[b][0])) { const f = [T2[a][1], T2[a + 1][1], U[b][1]]; put(...f, col(...f)); a++; } else { const f = [T2[a][1], U[b + 1][1], U[b][1]]; put(...f, col(...f)); b++; } } 
        // (and its two ends, to the edges)
        for (const [k, L, x, flip] of [[1, s.lineA, 0, false], [N - 2, s.lineB, W, true]]) {
          const E = L.map(([o, y]) => [o, P(x, o, y)]), F = [[-IN, E[0][1]], ...rows.slice(1).map((r, q) => [r.pts[k].o, V[q + 1][k]])];
          const kinds = (o, q) => (o > OUT - 12 ? tint(sand, q, 11, 0.05) : straw(tint(green, q, 12))), rockAt = (pa, pb, pc) => null;
          // (rock where it is steep: the mountain side's cliffs)
          let e = 0, f = 0; const add = (a1, b1, c1, o) => { const t = flip ? [b1, a1, c1] : [a1, b1, c1]; const u = [t[1][0] - t[0][0], t[1][1] - t[0][1], t[1][2] - t[0][2]], v = [t[2][0] - t[0][0], t[2][1] - t[0][1], t[2][2] - t[0][2]], nx = u[1] * v[2] - u[2] * v[1], ny = u[2] * v[0] - u[0] * v[2], nz = u[0] * v[1] - u[1] * v[0], fl = Math.abs(ny) / (Math.hypot(nx, ny, nz) || 1); put(...t, fl < 0.6 && o < OUT - 12 ? tint(rock, Math.floor(t[0][1] / 3.1), 4, 0.12) : kinds(o, e + f)); };
          while (e < E.length - 1 || f < F.length - 1) { if (f >= F.length - 1 || (e < E.length - 1 && E[e + 1][0] + E[e][0] <= F[f + 1][0] + F[f][0])) { add(E[e][1], F[f][1], E[e + 1][1], E[e][0]); e++; } else { const a1 = E[e][1], b1 = F[f][1], c1 = F[f + 1][1]; add(a1, b1, c1, F[f][0]); f++; } }
        }
      }
      // The few metres of beach between the shore's own cells and here.
      for (let i = s.a0; i < s.b0; i++) { if (i >= s.A && i < s.B) continue; const L = (j) => lineAt(s, j).filter(([o]) => o > OUT + S(j).lay - 0.01).map(([o, y]) => [o, landPt(j, VAL, o, y)]); stitch(L(i), L(i + 1), false, (o, q) => tint(sand, i, q + 60, 0.05)); }
      yield;

      // ---- the water ----
      let run = 0; const wq = (A, B) => { for (let q = 0; q < A.length - 1; q++) for (const v of [A[q], A[q + 1], B[q], A[q + 1], B[q + 1], B[q]]) { water.p.push(...v.p); water.w.push(...v.w); } };
      const cross = (c, w, y, v, st, pt) => (s.arch ? [-1, -0.5, 0, 0.5, 1] : [-1, -0.75, -0.5, -0.25, 0, 0.25, 0.5, 0.75, 1]).map((e) => { const x = c + e * (w + 0.9); return { p: pt(x, y), w: [x, v, (1 - Math.abs(e)) * (w + 0.9) - 0.5, st] }; });
      const white = (R) => { const o = R.t < 0 ? R.off : OUT + 8 * R.t; let v = R.t > 0 ? 0 : 0.04; for (const f of s.falls) { if (o >= f.a - 0.01 && o <= f.b + 0.01) return 1; if (o > f.b) v = Math.max(v, 0.62 - 0.3 * (o - f.b)); } return v; }; // (still pools; white at a fall and just under it)
      for (let r = 0; r + 1 < rows.length; r++) {
        const a = rows[r], b = rows[r + 1], len = Math.hypot(b.pts[MID].o - a.pts[MID].o, b.lv - a.lv), O = (R) => (x, y) => P(clamp(x, 0, W), R.t < 0 ? R.off + s.skew(x, R.off) : mix(OUT, s.end(x), R.t), y);
        const lip = white(b) === 1 && white(a) < 1 ? 0.1 : white(b);
        wq(cross(a.c, a.w, a.lv, run, white(a) === 1 && white(b) < 1 ? 0.62 : white(a), O(a)), cross(b.c, b.w, Math.max(b.lv, SEA + 0.12), run + len, lip, O(b))); run += len;
      }
      // (up in the wood its surface is level from side to side, so it keeps to the bottom of the fold)
      { let was = null, v = 0, top = rows[0].lv; for (let d = 0; d <= REACH; d += 6) {
        const w = mix(rows[0].w, 1.2, clamp(d / REACH) ** 0.6), c = rows[0].c, L = d === 0 ? cross(rows[0].c, w, top, 0, 0.5, (x, y) => P(x, -IN, y)) : cross(c, w, 0, v, h(60, d) < 0.45 ? 0.75 : 0.06, (x) => mountain.at(s.A + x / DS, d + 2.4 * noise('gorgeSkew', x + d * 7, 4)));
        if (d) { const low = Math.min(...L.map((q) => q.p[1])); top = Math.max(low + 0.4, Math.min(top, low + 1.2)); for (const q of L) q.p[1] = Math.min(q.p[1] + 0.35, top + 0.25); }
        if (was) wq(L, was); was = L; v -= 6; } }

      // ---- stones ----
      const stone = (x, y, z, r, H, id, col, moss) => { const M = 7, q = (c) => hash(key + 20, id, c), turn = q(0) * 6.28, ring = (l, w, up) => Array.from({ length: M }, (_, e) => { const a = turn - ((e + (q(1 + e) - 0.5) * 0.6) / M) * 6.283, k = r * w * (0.8 + 0.4 * hash(key + 21, id, l * 8 + e)); return [x + Math.cos(a) * k, Math.max(SEA, y + up + (l ? H * 0.22 * (hash(key + 22, id, l * 8 + e) - 0.5) : 0)), z + Math.sin(a) * k * (0.75 + 0.3 * q(9))]; }), R = [ring(0, 1, -0.5), ring(1, 1.02, H * 0.4), ring(2, 0.62, H)];
        for (let l = 0; l < 2; l++) for (let e = 0; e < M; e++) { const f = (e + 1) % M, c = tint(l ? col : wet, id, l * 8 + e, 0.1); put(R[l][e], R[l][f], R[l + 1][e], c); put(R[l][f], R[l + 1][f], R[l + 1][e], c); }
        const m = [0, 1, 2].map((c) => R[2].reduce((t, p) => t + p[c] / M, 0)); for (let e = 0; e < M; e++) put(R[2][e], R[2][(e + 1) % M], m, moss ? tint(MOSS, id, e) : tint(col, id, 30 + e, 0.08)); };
      const col = s.greek ? hellas.STONE : s.azure ? RED : s.english ? GRIT : STONE;
      for (let r = 1; r + 1 < rows.length; r++) {
        const R = rows[r]; if (R.t > 0.3) break;
        const q = (c) => hash(key + 30, r, c), fall = s.falls.find((f) => R.off === f.a || R.off === f.b);
        for (const sd of [-1, 1]) for (let m = 0, M = 1 + Math.floor(q(sd + 1) * 3.4); m < M; m++) { // rubble along the foot of each wall
          const u = (c) => hash(key + 31, r * 8 + m, c + (sd > 0 ? 9 : 0)), big = u(0) ** 2, rr = 0.45 + (s.arch ? 2.1 : 1.3) * big, a = R.pts[MID + sd], b = R.pts[MID + sd * 2], x = mix(a.x, b.x, 1.2 * u(1) - 0.1), o = R.off + (u(2) - 0.5) * 2.6, p = P(x, o, 0);
          stone(p[0], mix(a.y, b.y, clamp(u(1))) - 0.1, p[2], rr, rr * (0.95 + 0.5 * u(3)), r * 64 + m + (sd > 0 ? 32 : 0), col, s.arch && u(4) < 0.45);
        }
        if (fall || q(5) < 0.22) for (let m = 0, M = fall ? 2 + Math.floor(q(6) * (s.arch ? 2 : 5)) : 1; m < M; m++) { // and standing in the stream, most of all where it falls
          const u = (c) => hash(key + 32, r * 8 + m, c), rr = 0.5 + (s.arch ? 0.9 : 1.5) * u(0) ** 1.5, x = R.c + (u(1) * 2 - 1) * R.w * 0.85, p = P(x, R.off + s.skew(x, R.off) + (u(2) - 0.5) * 0.8, 0); stone(p[0], R.lv - 0.35, p[2], rr, rr * 1.15 + 0.4, r * 64 + 20 + m, col, s.arch && u(3) < 0.5);
        }
      }
      for (let m = 0; m < 26; m++) { const u = (c) => hash(key + 33, m, c), d = 2 + u(0) * (REACH - 6), sd = u(1) < 0.5 ? -1 : 1, x = rows[0].c + sd * (mix(rows[0].w, 1.2, d / REACH) + u(2) * 1.6), p = mountain.at(s.A + x / DS, d), rr = 0.5 + 1.1 * u(3) ** 2; stone(p[0], p[1], p[2], rr, rr * 0.8, 9000 + m, col, u(4) < 0.5); }
      yield;

      // ---- wood on the rims and benches, spilling over ----
      crowns ??= makeCrowns();
      const C = new THREE.Color();
      for (let r = 1; r < rows.length; r++) {
        const R = rows[r]; if (R.t > 0 ||  R.off > OUT - 6) continue;
        for (const sd of [-1, 1]) for (const [m, k] of [[0, K - 1], [1, K - 1], [2, 5], [3, 6]]) {
          if (Math.abs(R.off) < DECK + 1.4 && m < 2) continue;
          const u = (c) => hash(key + 40 + sd, r * 8 + m, c), a = R.pts[MID + sd * k], b = R.pts[MID + sd * (m === 1 ? k - 1 : k + (m === 0 ? 1 : 0))], close = Math.abs(R.off) < 13;
          const share = (s.english ? 0.22 : s.arch ? [0.75, 0.5, 0.7, 0.6][m] : [0.5, 0.3, 0.4, 0.25][m]) * (noise('gorgeWood', R.off + sd * 40 + s.A, 11) > -0.35 ? 1 : 0.25); if (u(0) > share) continue;
          const t = u(1) * (m < 2 ? 0.5 : 0), x = mix(a.x, b.x, t), y = mix(a.y, b.y, t), o = R.off + (u(2) - 0.5) * 2, p = P(x, o, 0), rr = (close ? 0.8 + 0.5 * u(3) : 1.1 + 1.7 * u(3) ** 1.5) * (m > 1 ? 0.75 : 1);
          if (Math.abs(R.off) < DECK + 3.5 && Math.max(y, y * (1 + elevation(p[2]) / -SEA)) + rr * 2.4 > -2) continue; // (clear of the deck, as deep as the valley ends up: lift() flattens it under a low road, the crowns keep their size)
          if (m === 0 && !close && !s.english && u(4) < 0.28) { wood.pine(p[0], y - 0.2, p[2], 5 + 4 * u(5), r * 8 + m + (sd > 0 ? 4000 : 0)); continue; }
          const mh = u(6); C.set(LEAF[Math.floor(u(7) * LEAF.length)]); wood.place(crowns[Math.floor(u(8) * 8)], p[0], y + rr * 0.5, p[2], rr, rr * (1.15 + 0.45 * u(9)), C, 0.95, mh < 0.3 ? 0.2 : mh < 0.7 ? 0.6 : 0.89);
        }
      }
      yield;
    }
    return { wood, water: water.p.length ? water : null };
  }
  const marks = (a, b) => bridges.filter((q) => q.a >= a && q.a < b).map((q) => { const s = site(bridges.indexOf(q)); return { kind: q.kind, from: s.A * DS, to: s.B * DS, falls: s.falls.length, english: s.english }; });
  return { own, apron, yAt, edge, stream, build, marks, valley: site };
}
