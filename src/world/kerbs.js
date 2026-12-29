import * as THREE from 'three';
import { Tris } from './track.js';

// Red and white kerbs round the inside of Japan's hairpins (upgrade item 22, design/zones/kerbs.md): a low ramp just
// outside the edge line, growing out of it and dying back into it, scuffed where tyres cross it, chipped to concrete.
//
//   const kerbs = createKerbs({ … });
//   kerbs.build(b, end, turn)   the kerb of the bend from sample b to end (turn: + left) → Tris, or null
//   kerbs.runs(b, end, turn)    [{ from, to }] in samples: where it lies
//   kerbs.section(from, to, turn)(s)  a run's section at s: [crown o, y, back o, y] (edge.js: what a wheel feels)
//
// o: m out from the road's edge (HALF); the line's outer edge is at o -0.17. Wheels ride over it (edge.js); the barrier is as it
// was. Its foot dives under the road's sheet (0.020); nothing else lies in its planes. All from hash(), no rand().

const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x)), mix = (a, b, t) => a + (b - a) * t, smooth = (t) => { t = clamp(t); return t * t * (3 - 2 * t); };
const RED = [0xd2403c, 0xb93234, 0x9d2f33], WHITE = [0xf0ece3, 0xdcd7cc, 0xc6c0b3], BARE = [0x9f9b8e, 0x8d897c], RUBBER = 0x4a4643, DUST = 0x857a66;
const FOOT = -0.15, WIDE = { crown: 0.1, y: 0.05, back: 0.5, top: 0.06 }, SLIM = { crown: 0.02, y: 0.045, back: 0.165, top: 0.05 }; // (SLIM: up to a gutter's slot)
const TIGHT = 1 / 36, TAPER = 1.4;

export function createKerbs({ S, DS, HALF, VAL, path, dirtW, pt, slim, hash, ch }) {
  const cK = ch('hairKerb'), cC = ch('hairChip'), cR = ch('hairRubber');
  const C = (hex, k = 1) => new THREE.Color(hex).multiplyScalar(k);
  const at = (s, off, y) => { const i = Math.floor(s + 1e-7), f = s - i, a = pt(i, off, y); if (f < 1e-6) return a; const b = pt(i + 1, off, y); return [mix(a[0], b[0], f), y, mix(a[2], b[2], f)]; };

  function runs(b, end, turn) {
    let p = b, q = end; while (p < end && Math.abs(S(p).k) < TIGHT) p++; while (q > p && Math.abs(S(q).k) < TIGHT) q--;
    p = Math.max(b, p - 2); q = Math.min(end, q + 2);
    const free = (k) => S(k).tun < 0 && S(k).br < 0 && !(turn === VAL && S(k).lay > 0) && !path.cityOf(S(k).st) && !(dirtW(k) > 0), out = []; let r = null;
    for (let k = p; k < q; k++) { const ok = free(k) && free(k + 1); if (ok) { if (!r) out.push(r = { from: k, to: k + 1 }); r.to = k + 1; } else r = null; }
    return out.filter((x) => x.to - x.from >= 4);
  }

  function build(b, end, turn) {
    const T = new Tris();
    for (const { from, to } of runs(b, end, turn)) lay(T, from, to, turn);
    return T.p.length ? T : null;
  }
  // A run's section at s: [crown o, y, back o, y].
  function section(from, to, sd) {
    const thin = (i) => (slim(i, sd) || slim(i - 1, sd) ? 1 : 0), narrow = (s) => { const i = Math.floor(s + 1e-7), f = s - i; return mix(thin(i), thin(f > 1e-6 ? i + 1 : i), f); };
    return (s) => {
      const e = smooth(Math.min(s - from, to - s) / TAPER), n = narrow(s), j = 0.012 * (hash(cK, Math.round(s * 8), 3) - 0.5);
      return [mix(FOOT + 0.015, mix(WIDE.crown, SLIM.crown, n), e), mix(0.024, mix(WIDE.y, SLIM.y, n), e), mix(FOOT + 0.03, mix(WIDE.back, SLIM.back, n) + (n > 0.01 ? 0 : j), e), mix(0.024, mix(WIDE.top, SLIM.top, n), e)];
    };
  }
  function lay(T, from, to, sd) {
    const L = [0]; // metres along its own foot, every quarter sample
    for (let n = 1; n <= (to - from) * 4; n++) { const a = at(from + (n - 1) / 4, sd * (HALF + 0.1), 0), c = at(from + n / 4, sd * (HALF + 0.1), 0); L.push(L[n - 1] + Math.hypot(a[0] - c[0], a[2] - c[2])); }
    const all = L.at(-1), sOf = (m) => { let n = 1; while (n < L.length - 1 && L[n] < m) n++; return from + (n - 1 + clamp((m - L[n - 1]) / (L[n] - L[n - 1]))) / 4; };
    let count = Math.max(5, Math.round(all)); if (count % 2 === 0) count++; // (odd: both ends are red)
    const age = 0.25 + 0.75 * hash(cK, from, 1) ** 0.8, kMax = (() => { let m = from, v = 0; for (let k = from; k <= to; k++) { let w = 0; for (let q = -2; q <= 2; q++) w += Math.abs(S(k + q).k); if (w > v) { v = w; m = k; } } return m; })();
    const worn = (s) => Math.exp(-(((s - kMax) * DS) ** 2) / (2 * (all * 0.24) ** 2)); // (most where cars cut in)
    const sec = section(from, to, sd);
    const P = (s, o, y) => at(s, sd * (HALF + o), y);
    const lip = (s, f, up = 0) => { const q = sec(s); return f < 1 ? P(s, mix(FOOT, q[0], f), mix(0.012, q[1], f) + up) : P(s, mix(q[0], q[2], f - 1), mix(q[1], q[3], f - 1) + up); }; // (f: 0 foot, 1 crown, 2 back)
    const paint = []; // each stripe's colours
    for (let n = 0; n < count; n++) {
      const red = n % 2 === 0, m = sOf(((n + 0.5) / count) * all), w = worn(m), t = clamp(age * 0.5 + 0.45 * w + 0.28 * (hash(cK, from + n, 5) - 0.5)), pal = red ? RED : WHITE, f = t * 1.999, i = Math.floor(f);
      const top = C(pal[i]).lerp(C(pal[i + 1]), f - i); paint.push({ red, w, top, ramp: top.clone().multiplyScalar(0.91).lerp(C(RUBBER), 0.1 * age + 0.24 * w), a: sOf((n / count) * all), b: sOf(((n + 1) / count) * all) });
    }
    paint.forEach((q, n) => {
      const cuts = [q.a, (q.a + q.b) / 2, q.b]; for (let i = Math.ceil(q.a + 0.06); i < q.b - 0.06; i++) if (Math.abs(i - cuts[1]) > 0.06) cuts.push(i); else cuts[1] = i;
      cuts.sort((x, y) => x - y);
      for (let c = 0; c + 1 < cuts.length; c++) {
        const a = cuts[c], z = cuts[c + 1], v = (h) => 0.975 + 0.05 * hash(cK, Math.round(a * 16), h);
        T.quad(lip(a, 0), lip(a, 0.3), lip(z, 0.3), lip(z, 0), q.ramp.clone().lerp(C(DUST), 0.5)); // (dust along its foot)
        T.quad(lip(a, 0.3), lip(a, 1), lip(z, 1), lip(z, 0.3), q.ramp.clone().multiplyScalar(v(1)));
        const A = lip(a, 1), B = lip(a, 2), D = lip(z, 2), E = lip(z, 1); T.tri(A, B, D, q.top.clone().multiplyScalar(v(2))); T.tri(A, D, E, q.top.clone().multiplyScalar(v(3)));
        const s0 = sec(a), s1 = sec(z); T.quad(B, P(a, s0[2] + 0.015, -0.04), P(z, s1[2] + 0.015, -0.04), D, q.top.clone().multiplyScalar(0.6), P((a + z) / 2, 3, 0.3));
      }
      // chips, in groups: a corner at the joint gone to concrete; now and then a bite out of the crown
      const rough = 0.1 + 0.5 * age * (0.5 + 0.5 * Math.sin(n * 0.9 + 6 * hash(cC, from))), len = q.b - q.a, h = (k) => hash(cC, from + n, k), bare = () => C(BARE[h(9) < 0.5 ? 0 : 1], 0.95 + 0.1 * h(8));
      if (n && n < count - 1) {
        if (h(1) < rough) { const at1 = h(2) < 0.5, s = at1 ? q.a : q.b, d = at1 ? 1 : -1, l = len * (0.12 + 0.26 * h(3)), w = 0.25 + 0.5 * h(4); T.quad(lip(s, 2, 0.004), lip(s, 2 - w, 0.004), lip(s + d * l * 0.45, 2 - w * 0.6, 0.004), lip(s + d * l, 2, 0.004), bare()); }
if (h(5) < rough * 0.7) { const s = mix(q.a, q.b, 0.15 + 0.4 * h(6)), l = len * (0.14 + 0.2 * h(7)), d = 0.2 + 0.25 * h(10); T.quad(lip(s, 2, 0.004), lip(s + l * 0.3, 2 - d, 0.004), lip(s + l * 0.75, 2 - d * 0.7, 0.004), lip(s + l, 2, 0.004), bare()); } // (…or a bite out of its back edge)
      }
    });
    // rubber: long thin marks the way the wheels go, right across the stripes
    const marks = Math.round(3 + 5 * age); let lane = 0;
    for (let k = 0; k < marks; k++) {
      const h = (n) => hash(cR, from * 8 + k, n), mid = kMax + (h(1) - 0.5) * (to - from) * 0.5, l = 0.7 + 1.5 * h(2), f0 = 0.42 + 1.1 * ((lane++ * 0.37 + 0.2 * h(3)) % 1), slope = 0.3 * (h(4) - 0.5), w = 0.05 + 0.05 * h(5);
      for (const q of paint) {
        const a = Math.max(q.a, mid - l), b = Math.min(q.b, mid + l); if (b - a < 0.03 || a < from + TAPER || b > to - TAPER) continue;
        const cut = [a]; for (let i = Math.ceil(a + 1e-3); i < b - 1e-3; i++) cut.push(i); const half = (q.a + q.b) / 2; if (half > a + 0.02 && half < b - 0.02) cut.push(half); cut.push(b); cut.sort((x, y) => x - y);
        for (let c = 0; c + 1 < cut.length; c++) {
          const F = (s) => f0 + (slope * (s - mid)) / l, W = (s) => w * clamp((l - Math.abs(s - mid)) / 0.5), [s, z] = [cut[c], cut[c + 1]], same = (F(s) - W(s) < 1) === (F(s) + W(s) < 1) && (F(z) - W(z) < 1) === (F(s) + W(s) < 1) && (F(z) + W(z) < 1) === (F(s) + W(s) < 1);
          if (same) T.quad(lip(s, F(s) - W(s), 0.0035), lip(s, F(s) + W(s), 0.0035), lip(z, F(z) + W(z), 0.0035), lip(z, F(z) - W(z), 0.0035), q.top.clone().lerp(C(RUBBER), 0.62));
        }
      }
    }
  }
  return { build, runs, section, FOOT };
}
