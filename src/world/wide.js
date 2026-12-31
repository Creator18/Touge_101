import * as THREE from 'three';
import { WIDE, NOSE } from './lanes.js';

// What a wide road is made of (items 165 to 168; design/world/165-wide-roads.md). Its width and lanes: lanes.js; where they lie: world.js layWide.
//
//   const wide = createWide({ … });
//   wide.spans(i0, i1)               the runs of samples it draws the tarmac of (asphalt.js and paint.js leave them out)
//   wide.build(i0, i1, { road, works })   tarmac, lines, zebras, joints; the barriers and walls
// o: m out from the centre line on side sd (+1 the sea's, whose traffic goes toward higher samples; -1 the other).

const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x)), mix = (a, b, t) => a + (b - a) * t;
const Y = 0.02, ON = 0.028;
const TAR = [0x45484d, 0x4b4e53, 0x54565a, 0x3e4146], CREAM = [0xcfc9b8, 0xc8c2b1, 0xd5cfbe, 0xc1bbab], WHITE = 0xe9e8e1, GRIME = 0x8e897c, AMBER = 0xf0a51e;
export const JOINT = 20, POUR = 5; // (samples: a deck's spans; a wall's lengths)

export function createWide({ S, path, DS, HALF, VAL, MTN, pt, wideAt, noise, hash, ch, avenue }) {
  const C = (hex, k = 1) => new THREE.Color(hex).multiplyScalar(k), pick = (L, r) => L[Math.floor(r * 0.9999 * L.length)], key = ch('wide');
  const spans = (i0, i1) => path.wides.filter((w) => w.b >= i0 && w.a < i1).map((w) => [Math.max(i0, w.a), Math.min(i1, w.b + 1)]);
  const P = (s, o, y) => { const i = Math.floor(s + 1e-6), f = s - i, a = pt(i, o, y); if (f < 1e-4) return a; const b = pt(i + 1, o, y); return [mix(a[0], b[0], f), y, mix(a[2], b[2], f)]; };
  const none = { mid: 0, in: 0, half: HALF, edge: HALF - 0.245, lanes: [2.13, 2.13, 2.13], w: [4.25, 0, 0], gore: false };
  const at = (i) => wideAt(i) ?? none;

  // The columns of tarmac out from the middle: [o, what it is]
  function columns(q, n) {
    const L = [[0, 'mid'], [q.in, 'side']]; let x = q.in;
    for (let k = 0; k < n; k++) { const w = q.w[k]; for (const [f, what] of [[0.2, 'edge'], [0.38, 'track'], [0.62, 'oil'], [0.8, 'track']]) L.push([x + w * f, what]); x += w; }
    L.push([q.edge, 'edge'], [q.half, 'shoulder']); return L;
  }
  function tarmac(w, i, T) {
    const a = at(i), b = at(i + 1), n = WIDE[w.kind].lanes, span = Math.floor((i - w.a) / JOINT);
    for (const sd of [1, -1]) {
      const A = columns(a, n), B = columns(b, n), far = sd > 0 ? 0 : 7;
      for (let k = 0; k + 1 < A.length; k++) {
        const [oa] = A[k], [pa, what] = A[k + 1], ob = B[k][0], pb = B[k + 1][0]; if (pa - oa < 1e-3 && pb - ob < 1e-3) continue;
        const lane = clamp(Math.floor((k - 1) / 4), 0, n - 1), old = hash(key, Math.floor(span / 3) * 11 + lane + far, 3), base = C(pick(TAR, old));
        // (laid lane by lane, a few spans at a time; polished pale where the wheels run, dark with oil between them)
        base.multiplyScalar(what === 'track' ? 1.07 : what === 'oil' ? 0.94 : what === 'shoulder' || what === 'mid' ? 1.05 : 1);
        const v = noise(`wide${sd}${k >> 1}`, i, 7), q = (Math.round(clamp(v, -1, 1) * 2) / 2) * 0.03;
        const f = [P(i, sd * oa, Y), P(i, sd * pa, Y), P(i + 1, sd * pb, Y), P(i + 1, sd * ob, Y)], c0 = base.clone().multiplyScalar(1 + q), c1 = base.clone().multiplyScalar(1 - q * 0.6);
        if ((i + k) & 1) { T.tri(f[0], f[1], f[2], c0); T.tri(f[0], f[2], f[3], c1); } else { T.tri(f[0], f[1], f[3], c0); T.tri(f[1], f[2], f[3], c1); }
      }
    }
  }
  const strip = (T, s0, s1, a, b, o, w, sd, c) => T.quad(P(s0, sd * (o(a) - w / 2), ON), P(s0, sd * (o(a) + w / 2), ON), P(s1, sd * (o(b) + w / 2), ON), P(s1, sd * (o(b) - w / 2), ON), c);
  // Eight metres of line, twelve of gap; the inner and outer edges solid; where the road parts, a zebra.
  function lines(w, i, T) {
    const a = at(i), b = at(i + 1), n = WIDE[w.kind].lanes, W = WIDE[w.kind], free = w.kind === 'freeway', wear = (k) => C(WHITE).lerp(C(TAR[1]), 0.06 + 0.2 * hash(key, i, k)), k5 = ((i % 10) + 10) % 10;
    for (const sd of [1, -1]) {
      const bare = !free && avenue.over(w, i), stay = !free && avenue.solid(w, i, sd); if (bare) continue; // (a crossing; and before one, no changing lanes)
      strip(T, i, i + 1, a, b, (q) => q.edge, free ? 0.2 : 0.15, sd, wear(20 + sd));
      if (a.in > 0.12 || b.in > 0.12) strip(T, i, i + 1, a, b, (q) => Math.max(0.1, q.in), free ? 0.2 : 0.15, sd, wear(30 + sd));
      else strip(T, i, i + 1, a, b, () => 0.0, 0.075, sd, C(AMBER, 0.95));
      for (let k = 0; k + 1 < n; k++) { if (!(a.w[k + 1] > 0 && b.w[k + 1] > 0)) continue; const o = (q) => { let x = q.in; for (let e = 0; e <= k; e++) x += q.w[e]; return x; }; if (stay || (free ? k5 < 4 : k5 % 5 < 3)) strip(T, i, i + 1, a, b, o, 0.15, sd, stay ? C(AMBER, 0.92 + 0.08 * hash(key, i, k + 9)) : wear(40 + k * 3 + sd)); }
    }
    if (a.mid === 0 && a.in > 0.3 && i % 2 === 0) for (const sd of [1, -1]) { const u = sd > 0 ? 0 : 1, r = a.in - 0.18, q = i < (w.a + w.b) / 2 ? 1 : -1, l = Math.min(1, r * 0.5); T.quad(P(i, 0, ON), P(i + 0.42, 0, ON), P(i + 0.42 - q * l * 0 + l, sd * r, ON), P(i + l, sd * r, ON), wear(60 + u)); } // (chevrons)
  }
  // A shape swept along: ring [[o, y] …] on side sd between samples, faces out from `mid`.
  function sweep(T, s0, s1, ra, rb, sd, col, ref) { for (let k = 0; k + 1 < ra.length; k++) { const c = col(k), [a, y0] = ra[k], [b, y1] = ra[k + 1], [e, y2] = rb[k + 1], [d, y3] = rb[k]; if (c) T.quad(P(s0, sd * a, y0), P(s0, sd * b, y1), P(s1, sd * e, y2), P(s1, sd * d, y3), c, ref, -1); } }
  const MEDIAN = [[0.3, 0], [0.3, 0.09], [0.15, 0.36], [0.09, 1.0], [0, 1.0]], PARAPET = [[0.0, 0], [0.03, 0.1], [0.16, 0.36], [0.2, 1.1], [0.46, 1.1], [0.46, 0]];
  const seam = (i) => i % POUR === 0;
  function walls(w, i, T, nose0, nose1) {
    const a = at(i), b = at(i + 1), run = Math.floor(i / POUR);
    if (w.kind !== 'freeway') { avenue.middle(w, i, T); return; }
    const tone = (k) => C(pick(CREAM, hash(key, run, 100 + k)), 0.98 + 0.04 * hash(key, i, 120 + k)), low = (c, k) => c.lerp(C(GRIME), k), g = 0.06 / DS;
    for (const sd of [1, -1]) {
      const M = P(i + 0.5, 0, 0.4);
      if (i >= nose0 && i < nose1) { sweep(T, i + (seam(i) ? g : 0), i + 1, MEDIAN, MEDIAN, sd, (k) => (k === 0 ? low(tone(1), 0.5) : k === 1 ? low(tone(1), 0.22) : tone(1)), M); if (seam(i)) sweep(T, i, i + g, MEDIAN.map(([o, y]) => [o * 0.93, y * 0.99]), MEDIAN.map(([o, y]) => [o * 0.93, y * 0.99]), sd, () => C(0x6a665d), M); }
      const e = (q) => PARAPET.map(([o, y]) => [q.half + o + 0.12 * (1 - 0), y]), O = P(i + 0.5, sd * (a.half + 0.4), 0.5); // (the face stands where a car's side is stopped)
      const ease = clamp(Math.min(i - w.a, w.b - i) / 6), h = (R) => R.map(([o, y]) => [o, y * mix(0.7, 1, ease)]);
      sweep(T, i + (seam(i) ? g : 0), i + 1, h(e(a)), h(e(b)), sd, (k) => (k === 0 ? low(tone(5), 0.55) : k === 1 ? low(tone(5), 0.25) : k === 3 ? tone(5).multiplyScalar(1.03) : tone(5)), O);
      if (seam(i)) sweep(T, i, i + g, h(e(a)), h(e(a)).map(([o, y]) => [o, y * 0.99]), sd, () => C(0x6a665d), O);
      T.quad(P(i, sd * a.half, 0.012), P(i, sd * (a.half + 0.16), 0.012), P(i + 1, sd * (b.half + 0.16), 0.012), P(i + 1, sd * b.half, 0.012), C(0x77746c));
    }
  }
  // Where one span of the deck meets the next: two steel lips and a dark gap, a band of concrete either side.
  function joint(w, i, T) {
    if (w.kind !== 'freeway' || (i - w.a) % JOINT || i - w.a < 40 || w.b - i < 40) return; const q = at(i), g = [[0, 0.5, 0x8f8b80], [0.5, 0.56, 0xaeb0b0], [0.56, 0.66, 0x24262a], [0.66, 0.72, 0xaeb0b0], [0.72, 1.2, 0x8f8b80]], N = 8;
    for (const sd of [1, -1]) for (const [a, b, c] of g) for (let k = 0; k < N; k++) { const o0 = q.mid + ((q.half - q.mid) * k) / N, o1 = q.mid + ((q.half - q.mid) * (k + 1)) / N, y = ON + 0.004; T.quad(P(i + a / DS, sd * o0, y), P(i + a / DS, sd * o1, y), P(i + b / DS, sd * o1, y), P(i + b / DS, sd * o0, y), C(c, 0.96 + 0.08 * hash(key, i + k, 200))); }
  }
  function build(i0, i1, { road, works }) {
    for (const [a, b] of spans(i0, i1)) { const w = path.wideOf(a); for (let i = a; i < b; i++) { tarmac(w, i, road); lines(w, i, road); if (w.kind === 'avenue') avenue.paint(w, i, road, (k) => C(WHITE).lerp(C(TAR[1]), 0.06 + 0.2 * hash(key, i, k))); joint(w, i, road); walls(w, i, works, w.n0, w.n1); } }
  }
  return { spans, build, at };
}
