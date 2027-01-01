import * as THREE from 'three';
import { Cache } from './memory.js';

// The road's paint (design/zones/road-paint.md), laid flat on asphalt.js's sheet as part of the same mesh, so rain, snow,
// night and tyre marks treat it as the road. Japan: white edges, white dashes or an orange line down the middle, orange
// speed figures, words one letter to a row, slow-down marks into sharp bends, crossings with their diamonds. England: long
// dashes with studs, longer ones as a bend nears, then double lines; SLOW; double yellows in the town; a village lane
// has its dashes and no edges.
//
//   const paint = createPaint({ … });
//   paint.build(i0, i1, T)     T(i): the Tris sample i's paint goes in
//   paint.marks(i0, i1)        [{ kind, i, … }]
//
// Letters are strokes of one pen in a unit square, u to the right, v away from the reader: stretched along the road, a
// stroke across comes out about twice as thick as one along it, as the police drawings have them. All from hash().

const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
const Y = 0.028, WHITE = 0xeeeeea, ORANGE = 0xe89a30, LEMON = 0xdccb6c, IRON = 0x34373a, GLASS = 0xf6f4e6;
const WATER = [[[0.05, 0.75], [0.22, 0.65]], [[0.01, 0.52], [0.18, 0.42]], [[0.03, 0.03], [0.22, 0.3]]];
const STEP = [[[0.31, 0.98], [0.05, 0.78]], [[0.34, 0.73], [0.03, 0.47]], [[0.21, 0.57], [0.21, 0]]];
const HEART = [[[0.13, 0.28], [0.03, 0.06]], [[0.3, 0.31], [0.3, 0.1], [0.4, 0.04], [0.68, 0.04], [0.74, 0.15]], [[0.48, 0.32], [0.57, 0.2]], [[0.8, 0.3], [0.96, 0.12]]];
const FINE = 0.085, G = { // letter: strokes, [pen]
  ス: [[[0.08, 0.9], [0.84, 0.9], [0.55, 0.46], [0.06, 0.05]], [[0.55, 0.46], [0.94, 0.05]]],
  ピ: [[[0.18, 0.95], [0.18, 0.18], [0.3, 0.07], [0.9, 0.07]], [[0.18, 0.5], [0.78, 0.62]], [[0.78, 0.86], [0.88, 0.93], [0.98, 0.86], [0.88, 0.79], [0.78, 0.86], 0.05]],
  ー: [[[0.5, 0.97], [0.5, 0.03]]], // (set down the road, the long-vowel bar stands upright)
  ド: [[[0.32, 0.97], [0.32, 0.02]], [[0.32, 0.6], [0.84, 0.38]], [[0.6, 0.96], [0.68, 0.8], 0.1], [[0.82, 0.98], [0.9, 0.82], 0.1]],
  落: [[[0.02, 0.89], [0.98, 0.89]], [[0.3, 0.99], [0.3, 0.8]], [[0.7, 0.99], [0.7, 0.8]], ...WATER.map((s) => s.map(([u, v]) => [u, v * 0.92])), [[0.56, 0.77], [0.3, 0.5]], [[0.5, 0.67], [0.86, 0.67], [0.3, 0.3]], [[0.48, 0.54], [0.98, 0.33]], [[0.42, 0.27], [0.42, 0]], [[0.42, 0.25], [0.86, 0.25]], [[0.86, 0.27], [0.86, 0]], [[0.42, 0.05], [0.86, 0.05]], FINE],
  と: [[[0.3, 0.96], [0.42, 0.55]], [[0.86, 0.73], [0.42, 0.55], [0.18, 0.38], [0.14, 0.2], [0.28, 0.08], [0.88, 0.07]]],
  せ: [[[0.03, 0.62], [0.97, 0.62]], [[0.72, 0.95], [0.72, 0.36], [0.56, 0.32]], [[0.27, 0.86], [0.27, 0.2], [0.42, 0.07], [0.88, 0.07]]],
  急: [[[0.42, 0.99], [0.14, 0.79]], [[0.36, 0.91], [0.68, 0.91], [0.58, 0.78]], [[0.16, 0.77], [0.86, 0.77]], [[0.82, 0.77], [0.82, 0.44]], [[0.16, 0.61], [0.82, 0.61]], [[0.1, 0.45], [0.86, 0.45]], ...HEART, FINE],
  カ: [[[0.06, 0.7], [0.86, 0.7], [0.8, 0.14], [0.62, 0.07]], [[0.46, 0.97], [0.42, 0.5], [0.08, 0.05]]],
  ブ: [[[0.06, 0.82], [0.8, 0.82], [0.66, 0.38], [0.16, 0.05]], [[0.74, 1.03], [0.8, 0.92], 0.09], [[0.92, 1.05], [0.98, 0.94], 0.09]],
  止: [[[0.55, 1], [0.55, 0.06]], [[0.55, 0.68], [0.97, 0.68]], [[0.2, 0.68], [0.2, 0.06]], [[0, 0.065], [1, 0.065]]],
  ま: [[[0.02, 0.8], [0.98, 0.8]], [[0.02, 0.56], [0.98, 0.56]], [[0.5, 1], [0.5, 0.05]], [[0.5, 0.36], [0.2, 0.34], [0.08, 0.2], [0.2, 0.06], [0.5, 0.07]], [[0.5, 0.36], [0.76, 0.26], [0.97, 0.04]]],
  れ: [[[0.42, 1], [0.42, 0]], [[0, 0.74], [0.42, 0.74]], [[0.42, 0.6], [0.05, 0.16]], [[0.42, 0.62], [0.78, 0.82], [0.78, 0.14], [0.98, 0.05]]],
  徐: [...STEP, [[0.66, 0.99], [0.36, 0.64]], [[0.66, 0.99], [0.99, 0.64]], [[0.48, 0.63], [0.84, 0.63]], [[0.4, 0.42], [0.94, 0.42]], [[0.67, 0.63], [0.67, 0.05], [0.55, 0.05]], [[0.53, 0.31], [0.4, 0.1]], [[0.81, 0.31], [0.95, 0.1]], FINE],
  行: [...STEP, [[0.46, 0.9], [0.93, 0.9]], [[0.4, 0.62], [0.99, 0.62]], [[0.74, 0.62], [0.74, 0.05], [0.56, 0.05]], FINE],
  S: [[[0.93, 0.8], [0.72, 0.94], [0.28, 0.94], [0.08, 0.8], [0.1, 0.62], [0.9, 0.38], [0.92, 0.2], [0.72, 0.06], [0.28, 0.06], [0.07, 0.2]], 0.24],
  L: [[[0.12, 1], [0.12, 0.05], [1, 0.05]], 0.27],
  W: [[[0.02, 1], [0.26, 0.02], [0.5, 0.88], [0.74, 0.02], [0.98, 1]], 0.18],
  4: [[[0.72, 1], [0.72, 0]], [[0, 0.29], [1, 0.29]], [[0.66, 0.96], [0.08, 0.29]], 0.17],
};

const FLAT = { S: 0.1, L: 0.1, W: 0.1, 4: 0.12 }; // (these are stretched further: their strokes across, thinner)

export function createPaint({ memory, S, DS, HALF, VAL, path, regionW, eng, azur = () => 0, gold = () => false, dirtW, absK, pt, tunnelNear, railNear, asphalt, hash, ch, noise, gone }) {
  const memo = (f, max = 20000) => { const m = new Cache(); return (k) => { let v = m.get(k); if (v === undefined) { if (m.size > max) m.clear(); m.set(k, v = f(k)); } return v; }; };
  const cW = ch('paintWear'), cB = ch('paintBend'), cX = ch('paintCross'), LANE = HALF / 2;
  const col = (hex) => new THREE.Color(hex), white = col(WHITE), orange = col(ORANGE), lemon = col(LEMON), amber = col(0xe3b93c);
  const clear = (a, b) => { for (let j = Math.floor(Math.min(a, b)) - 1; j <= Math.ceil(Math.max(a, b)) + 1; j++) if (S(j).tun >= 0 || S(j).br >= 0 || dirtW(j) > 0.02 || asphalt.drain(j) || railNear(j, 5) || crossNear(j, 5)) return false; return true; };

  // ---- laying it: a convex shape [[s, off], …], cut where it crosses a sample so that it lies on the road ----
  const at = (s, off) => { const i = Math.floor(s + 1e-7), f = s - i, a = pt(i, off, Y); if (f < 1e-6) return a; const b = pt(i + 1, off, Y); return [a[0] + (b[0] - a[0]) * f, Y, a[2] + (b[2] - a[2]) * f]; };
  // (cut: P's part where s + k·off is past e, or short of it)
  const cut = (P, e, sg, k = 0) => {
    const R = [], D = (a) => (a[0] + k * a[1] - e) * sg;
    P.forEach((a, n) => { const b = P[(n + 1) % P.length], da = D(a), db = D(b); if (da >= 0) R.push(a); if (da * db < 0) { const t = da / (da - db); R.push([a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t]); } });
    return R;
  };
  let cracks = null; // (while old paint is being laid: where it has split across, [from, to, slant])
  function lay(T, P, c) {
    if (cracks) {
      const all = cracks; cracks = null;
      for (const [a, b, k] of all) { const Q = cut(P, a, -1, k); if (Q.length > 2) lay(T, Q, c); P = cut(P, b, 1, k); if (P.length < 3) break; }
      if (P.length > 2) lay(T, P, c); cracks = all; return;
    }
    let lo = Infinity, hi = -Infinity; for (const [s] of P) { lo = Math.min(lo, s); hi = Math.max(hi, s); }
    for (let i = Math.floor(lo + 1e-6); i < hi - 1e-6; i++) {
      const Q = cut(cut(P, i, 1), i + 1, -1).map(([q, o]) => [Math.abs(q - i) < 1e-6 ? i : Math.abs(q - i - 1) < 1e-6 ? i + 1 : q, o]);
      if (Q.length < 3) continue;
      const V = Q.map(([s, o]) => (s >= i + 1 - 1e-7 ? pt(i + 1, o, Y) : at(Math.max(i, s), o))), to = T(i);
      for (let n = 1; n + 1 < V.length; n++) to.tri(V[0], V[n], V[n + 1], c);
    }
  }
  // How worn the paint is at sample i (0 new … 1 nearly gone), and its colour there.
  const worn = (i, name) => clamp(asphalt.length(i).age * 0.62 + 0.42 * noise(name, i, 17) - 0.02);
  const shade = (c, i, w) => c.clone().lerp(asphalt.length(i).base, clamp(0.02 + 0.55 * w * w));

  // A line along the road from s = a to b (within one sample), its middle at off: laid by a machine, so straight and even;
  // worn, its edges crumble and bits of it are gone.
  function run(T, a, b, off, wide, c, name) {
    const D = Math.floor(a + 1e-6), d0 = D - 0.05, d1 = D + 0.4; // (not over a drain)
    if (asphalt.drain(D) && a < d1 - 1e-6) { if (b <= d1) return; a = d1; } else if (asphalt.drain(D + 1) && b > D + 0.95) { if (a >= D + 0.95) return; b = D + 0.95; }
    const i = Math.floor(a + 1e-6), w = worn(i, name), key = ch(name), going = dirtW(i) > 0 || dirtW(i + 1) > 0, n = Math.max(1, Math.round((b - a) * (going ? 5 : w > 0.45 ? 3 : 1)));
    const rag = (s, e) => (w > 0.45 ? (hash(key, Math.round(s * 12), e) - 0.65) * wide * 0.55 * (w - 0.3) : 0);
    for (let q = 0; q < n; q++) {
      const s0 = a + ((b - a) * q) / n, s1 = a + ((b - a) * (q + 1)) / n, h = hash(cW, Math.round(s0 * 12), key);
      if (h < (w - 0.55) * 0.5 || (going && (gone(s0, off) || gone(s1, off)))) continue; // (not where the asphalt has broken away)
      const W = wide / 2, cut = w > 0.45 && h > 0.7 ? 0.03 : 0;
      lay(T, [[s0, off - W - rag(s0, 1)], [s0, off + W + rag(s0, 2)], [s1 - cut, off + W + rag(s1, 2)], [s1 - cut, off - W - rag(s1, 1)]], shade(c, i, w + 0.12 * (h - 0.5)));
    }
  }
  // …of marks `on` metres long every `per` metres, over sample i.
  function dashes(T, i, on, per, off, wide, c, name, gap = null) {
    const m = i * DS;
    for (let k = Math.floor(m / per); k * per < m + DS; k++) {
      const a = Math.max(m, k * per), b = Math.min(m + DS, k * per + on); if (b - a > 0.02) run(T, a / DS, b / DS, off, wide, c, name);
      const g = k * per + (on + per) / 2; if (gap && g >= m && g < m + DS) gap(g / DS);
    }
  }
  const stud = (T, s, off) => { for (const [a, b, c] of [[-0.09, -0.04, GLASS], [-0.04, 0.04, IRON], [0.04, 0.09, GLASS]]) lay(T, [[s + a / DS, off - 0.06], [s + a / DS, off + 0.06], [s + b / DS, off + 0.06], [s + b / DS, off - 0.06]], col(c)); };

  // ---- letters ----
  // Place: from (s, off), u m to the reader's right and v m on; dir +1 or −1, the way he drives.
  const place = (s, off, dir) => (u, v) => [s + (dir * v) / DS, off - dir * u];
  function stroke(T, X, P, pen, w, h, c, up = pen) { // (pen: its width across the road; up: along it)
    const N = P.length, loop = P[0] === P[N - 1] || (P[0][0] === P[N - 1][0] && P[0][1] === P[N - 1][1] && N > 3);
    const E = P.map((p, n) => {
      const a = n ? P[n - 1] : loop ? P[N - 2] : null, b = n + 1 < N ? P[n + 1] : loop ? P[1] : null, d = (p0, p1) => { const l = Math.hypot(p1[0] - p0[0], p1[1] - p0[1]) || 1; return [(p1[0] - p0[0]) / l, (p1[1] - p0[1]) / l]; };
      const A = a ? d(a, p) : d(p, b), B = b ? d(p, b) : A; let nx = -(A[1] + B[1]), ny = A[0] + B[0]; const l = Math.hypot(nx, ny) || 1; nx /= l; ny /= l;
      const k = Math.min(1.7, 1 / Math.max(0.3, nx * -A[1] + ny * A[0])) / 2, x = nx * k * pen, y = ny * k * up; return [[p[0] + x, p[1] + y], [p[0] - x, p[1] - y]];
    });
    for (let n = 0; n + 1 < N; n++) lay(T, [E[n][0], E[n + 1][0], E[n + 1][1], E[n][1]].map(([u, v]) => X((u - 0.5) * w, v * h)), c);
  }
  const ring = (T, X, w, h, c, side, foot) => { // an O: thin sides, a heavy foot
    const N = 12, A = [], B = []; for (let n = 0; n < N; n++) { const a = ((n + 0.5) / N) * 2 * Math.PI, x = Math.cos(a), y = Math.sin(a), q = 0.5; const sx = Math.sign(x) * Math.abs(x) ** q, sy = Math.sign(y) * Math.abs(y) ** 0.8; A.push([sx * 0.5, 0.5 + sy * 0.5]); B.push([sx * (0.5 - side), (foot + 1 - 0.09) / 2 + (sy * (1 - 0.09 - foot)) / 2]); }
    for (let n = 0; n < N; n++) { const m = (n + 1) % N; lay(T, [A[n], A[m], B[m], B[n]].map(([u, v]) => X(u * w, v * h)), c); }
  };
  // A letter, and how old its paint is: past half worn it has split across, wider the older.
  function old(T, X, t, w, h, c, age) {
    const a = X(0, 0)[0], b = X(0, h)[0], lo = Math.min(a, b), hi = Math.max(a, b), L = [];
    if (age > 0.45) for (let q = lo + 0.06, n = 0; q < hi - 0.05; n++) { const u = hash(cW, Math.round(lo * 40), n), v = hash(cW, Math.round(lo * 40), n + 50), g = (0.015 + 0.05 * v * v) * Math.min(1, (age - 0.3) * 1.6) / (DS / 2); L.push([q, q + g, (v - 0.5) * 0.05]); q += g + 0.09 + 0.22 * u + (1 - age) * 0.25; }
    // (the slant turns about the letter, not the road's middle)
    const o = X(0, 0)[1]; cracks = L.length ? L.map(([p, q, k]) => [p + k * o, q + k * o, k]) : null; glyph(T, X, t, w, h, c); cracks = null;
  }
  function glyph(T, X, t, w, h, c) {
    if (t === 'O' || t === '0') return ring(T, X, w, h, c, t === '0' ? 0.24 : 0.23, t === '0' ? 0.17 : 0.09);
    const g = G[t], pen = typeof g.at(-1) === 'number' ? g.at(-1) : 0.145;
    for (const s of g) if (typeof s !== 'number') { const own = typeof s.at(-1) === 'number'; stroke(T, X, own ? s.slice(0, -1) : s, own ? s.at(-1) : pen, w, h, c, FLAT[t]); }
  }
  // A word one letter to a row, its first letter farthest off (read as you come up to it: Japan's way).
  const ROW = 2.4, GAP = 0.8, rows = (t) => ([...t].length * (ROW + GAP) - GAP) / DS; // (samples)
  function word(T, t, s, dir, off = dir * LANE) {
    const L = [...t], i = Math.floor(s), w = worn(i, 'word') * 0.9;
    L.forEach((c, n) => { const s0 = s + (dir * (L.length - 1 - n) * (ROW + GAP)) / DS; old(T, place(s0, off, dir), c, 1.15, ROW, shade(white, i, w + 0.1 * (hash(cW, i, n) - 0.5)), w); });
  }

  // ---- where things go ----
  // Crossings in Japan's towns and villages, on the straight.
  const CELL = 150;
  const crossOf = memo((k) => {
    if (hash(cX, k, 1) > 0.8) return null;
    const fits = (i) => {
      if (absK(i, 9) > 1 / 110 || tunnelNear(i, 16) || eng(i) > 0.5 || !(regionW(i, 'town') > 0.99 || regionW(i, 'village') > 0.99) || railNear(i, 40)) return false;
      for (let j = -12; j <= 12; j += 2) if (S(i + j).lay > 0 || S(i + j).br >= 0) return false;
      return true;
    };
    for (let n = 0; n < 5; n++) { const i = k * CELL + 20 + Math.floor(hash(cX, k, 2 + n) * (CELL - 40)); if (fits(i)) return i; } // (the first of five places that will do)
    return null;
  });
  const crossNear = (i, span) => { const k = Math.floor(i / CELL); for (const q of [k - 1, k, k + 1]) { const c = crossOf(q); if (c !== null && Math.abs(c + 0.5 - i) <= span + 0.5) return c; } return null; };
  // Sharp bends, by the sample they begin at: what is painted coming up to each, from either end.
  const TIGHT = 1 / 38, bendOf = memo((b) => {
    const en = eng(b) > 0.5, lim = en ? 1 / 75 : TIGHT;
    if (!(Math.abs(S(b).k) > lim && Math.abs(S(b - 1).k) <= lim)) return null;
    let e = b; while (Math.abs(S(e).k) > lim && e - b < 120) e++;
    const hair = !en && absK(b + 6, 6) > 1 / 26, out = [];
    for (const [s, dir] of [[b, 1], [e, -1]]) {
      const q = hash(cB, b, dir), r = hash(cB, b, dir + 5), o = { s, dir, en, marks: null, word: null, at: 0 };
      const fits = (from, to) => { const a = s - dir * from, z = s - dir * to; if (!clear(a, z) || crossNear((a + z) / 2, 32 + Math.abs(a - z) / 2) !== null || !free((a + z) / 2, dir) || !free(a, dir) || !free(z, dir)) return false; for (let j = Math.floor(Math.min(a, z)); j <= Math.max(a, z); j++) if ((eng(j) > 0.5) !== en || Math.abs(S(j).k) > (en ? 1 / 60 : 1 / 45)) return false; return true; };
      if (en) { if (q < 0.7 && !(azur(b) > 0.5) && fits(8, 11)) { o.word = 'SLOW'; o.at = s - dir * 11; } } else {
        if (fits(1, 13)) o.marks = q < 0.5 ? 'blocks' : q < 0.75 && ![2, 5, 8, 11].some((d) => asphalt.grip(s - dir * d)) ? 'arrows' : null;
        const gap = o.marks ? 14 : 8;
        for (const t of hair ? ['スピード落とせ', '急カーブ', '徐行'] : r < 0.4 ? ['急カーブ', '徐行'] : r < 0.6 ? ['徐行'] : []) if (fits(gap, gap + rows(t))) { o.word = t; o.at = s - dir * (gap + rows(t)); break; }
      }
      if (o.word || o.marks) out.push(o);
    }
    return out;
  });
  const limits = new Set(); let seen = 0; memory.onForget(() => { limits.clear(); seen = 0; }); // (the 40s: past the start and at both ends of every tunnel)
  const isLimit = (i) => { S(i + 12); S(i - 12); while (seen < path.tunnels.length) { const t = path.tunnels[seen++]; if (Number.isFinite(t.a)) { limits.add(`${t.b + 10}:1`); limits.add(`${t.a - 10}:-1`); } } return [1, -1].filter((d) => (d > 0 && i === 14) || limits.has(`${i}:${d}`)); };

  const free = (s, dir) => { for (let j = Math.floor(s) - 5; j <= s + 5; j++) if (isLimit(j).includes(dir)) return false; return true; }; // (no 40 there)

  // The middle of the road at sample i.
  const bendy = (i) => absK(i, 12) > 1 / 110 || S(i).tun >= 0;
  const middle = memo((i) => {
    if (eng(i) <= 0.5) return bendy(i) ? 'orange' : crossNear(i, 16) !== null || railNear(i, 18) ? 'solid' : 'dash';
    if (gold(i)) return 'double';
    const town = regionW(i, 'boulevard') > 0.5 || regionW(i, 'market') > 0.5 || regionW(i, 'cotswold') > 0.5;
    if (bendy(i)) return town && S(i).tun < 0 ? 'near' : 'double';
    let a = 99, b = 99; for (let d = 1; d <= 42; d++) { if (a > 42 && bendy(i + d)) a = d; if (b > 42 && bendy(i - d)) b = d; }
    if (town) return Math.min(a, b) < 20 ? 'near' : 'short';
    return a <= 20 && b <= 20 ? 'double' : a <= 20 ? 'up' : b <= 20 ? 'down' : Math.min(a, b) <= 42 ? 'warn' : 'long';
  });

  // omit(i, what): true where a line is left out ('mid', 'edge1', 'edge-1', 'words': at a fork, where one arm lies over the other).
  function build(i0, i1, T, omit = () => false) {
    for (let i = i0; i < i1; i++) {
      const j = i + 1, en = eng(i) > 0.5;
      if ((dirtW(i) + dirtW(j)) / 2 <= 0.35) {
        const cross = crossNear(i, 1), m = middle(i), D = 0.155;
        // the middle
        if (cross === null && !omit(i, 'mid')) {
          if (m === 'orange') run(T, i, j, 0, 0.17, orange, 'mid');
          else if (m === 'solid') run(T, i, j, 0, 0.15, white, 'mid');
          else if (m === 'dash') dashes(T, i, 5, 10, 0, 0.15, white, 'mid');
          else if (m === 'short') dashes(T, i, 2, 6, 0, 0.12, white, 'mid');
          else if (m === 'near') dashes(T, i, 4, 6, 0, 0.12, white, 'mid');
          else if (m === 'long' || m === 'warn') dashes(T, i, m === 'long' ? 3 : 6, 9, 0, 0.14, white, 'mid', (s) => stud(T, s, 0));
          else { // the double line: whole on the side that mustn't cross
            for (const [sd, open] of [[1, m === 'down'], [-1, m === 'up']]) if (open) dashes(T, i, 1, 6, sd * D, 0.14, white, `mid${sd}`); else run(T, i, j, sd * D, 0.14, white, `mid${sd}`);
            if (((i % 9) + 9) % 9 === 0) for (const q of [0.5, 2.75, 5, 7.25]) stud(T, i + q, 0);
          }
        }
        // the edges
        const lane = regionW(i, 'cotswold') > 0.5 && S(i).tun < 0, town = regionW(i, 'boulevard') + regionW(i, 'market') > 0.5 && S(i).tun < 0, front = regionW(i, 'shore') > 0.5 && S(i).tun < 0;
        for (const s of [1, -1]) {
          if (lane || omit(i, `edge${s}`)) continue;
          if (town || (front && s === VAL && !(azur(i) > 0.5))) { for (const o of [0.2, 0.42]) run(T, i, j, s * (HALF - o), 0.1, lemon, `yellow${s}${o}`); continue; }
          const edgeC = gold(i) ? amber : white, at0 = S(i).lay, open = s === VAL && S(i).gap === undefined &&  (at0 > 0 || S(j).lay > 0) && (en || !(S(i - 3).lay > 5.99 && S(i + 4).lay > 5.99)); // (a lay-by: dashes only where cars go in and out; England's all along)
          if (open) dashes(T, i, 1, 2, s * (HALF - 0.245), 0.15, edgeC, `edge${s}`); else run(T, i, j, s * (HALF - 0.245), 0.15, edgeC, `edge${s}`);
        }
      }
      if (omit(i, 'words')) continue;
      // a crossing that begins here: bars, stop lines, and two diamonds coming up to it on each side
      const k = Math.floor(i / CELL);
      if (crossOf(k) === i) {
        const s = i + 0.5, w = worn(i, 'word');
        for (let n = 0; n < 9; n++) { const o = -3.6 + n * 0.9, h = hash(cX, i, n); lay(T, [[s - 0.75, o - 0.225], [s - 0.75, o + 0.225], [s + 0.75, o + 0.225], [s + 0.75, o - 0.225]], shade(white, i, w + (n % 2 ? 0.2 : -0.05) + 0.15 * h)); }
        for (const dir of [1, -1]) {
          const a = s - dir * 1.75, b = s - dir * 1.95; lay(T, [[a, dir * 0.12], [a, dir * 4.1], [b, dir * 4.1], [b, dir * 0.12]], shade(white, i, w));
          for (const d of [16, 26]) if (clear(s - dir * d, s - dir * (d + 3)) && free(s - dir * (d + 1.5), dir)) diamond(T, s - dir * (d + 2.5), dir);
        }
      }
      const r = railNear(i, 0); // a level crossing here: STOP before its line, both ways
      if (r) for (const dir of [1, -1]) word(T, '止まれ', i - dir * (3.25 + 0.75 + 0.2 + rows('止まれ')), dir);
      const B = bendOf(i); if (B) for (const o of B) if (![o.s, o.at, o.at - o.dir * 2].some((q) => omit(Math.floor(q), 'words'))) approach(T, o);
      if (!en) for (const dir of isLimit(i)) if (clear(i, i + dir * 2.5)) { const w = worn(i, 'word') * 0.8, c = shade(orange, i, w); old(T, place(i, dir * LANE - dir * -0.5, dir), '4', 0.72, 5, c, w); old(T, place(i, dir * LANE - dir * 0.5, dir), '0', 0.72, 5, c, w); }
    }
  }
  function diamond(T, s, dir) {
    const X = place(s, dir * LANE, dir), c = shade(white, Math.floor(s), worn(Math.floor(s), 'word')), O = [[0, 0], [0.75, 2.5], [0, 5], [-0.75, 2.5]], I = [[0, 0.95], [0.46, 2.5], [0, 4.05], [-0.46, 2.5]];
    for (let n = 0; n < 4; n++) { const m = (n + 1) % 4; lay(T, [O[n], O[m], I[m], I[n]].map(([u, v]) => X(u, v)), c); }
  }
  function approach(T, { s, dir, marks, word: t, at: from }) {
    const i = Math.floor(s), w = worn(i, 'word'), X = place(s, dir * LANE, dir);
    if (marks === 'blocks') for (let n = 0; n < 10; n++) { // leaning blocks inside both edges of the lane, closer and closer
      const v = -2 - n * 2.4, c = shade(white, i, w + 0.15 * (hash(cB, i, n + 20) - 0.5));
      for (const e of [1, -1]) lay(T, [[e * 1.66, v - 1.5], [e * 1.66, v - 0.3], [e * 1.34, v], [e * 1.34, v - 1.2]].map(([u, q]) => X(u, q)), c);
    }
    if (marks === 'arrows') for (let n = 0; n < 6; n++) { // chevrons across the lane, pointing on
      const v = -2.5 - n * 4.2, c = shade(white, i, w + 0.15 * (hash(cB, i, n + 20) - 0.5));
      for (const e of [1, -1]) lay(T, [[0, v], [e * 1.45, v - 1.5], [e * 1.45, v - 2.05], [0, v - 0.55]].map(([u, q]) => X(u, q)), c);
    }
    if (t === 'SLOW') { const c = shade(white, i, w); let u = -1.16; for (const [q, l] of [['S', 0.548], ['L', 0.428], ['O', 0.624], ['W', 0.732]]) { old(T, ((X0) => (a, b) => X0(a + u + l / 2, b))(place(from, dir * LANE, dir)), q, l - 0.1, 2.8, c, w); u += l; } } else if (t) word(T, t, from, dir);
  }
  function marks(i0, i1) {
    const out = []; let was = '';
    for (let i = i0; i < i1; i++) {
      const m = middle(i); if (m !== was) { out.push({ kind: `middle ${m}`, i }); was = m; }
      if (crossOf(Math.floor(i / CELL)) === i) out.push({ kind: 'crossing', i });
      for (const o of bendOf(i) ?? []) out.push({ kind: `bend ${o.marks} ${o.word}`, i: Math.round(o.s), at: o.at * DS, dir: o.dir });
      if (eng(i) <= 0.5) for (const d of isLimit(i)) out.push({ kind: '40', i, dir: d });
      if (railNear(i, 0)) out.push({ kind: 'rail', i });
    }
    return out;
  }
  return { build, marks };
}
