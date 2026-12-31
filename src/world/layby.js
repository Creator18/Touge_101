import * as THREE from 'three';
import { Tris } from './track.js';
import { CARS, next, reach, lean, taken, park as stand } from './parked.js';
import { Cache } from './memory.js';

// Lay-bys (upgrade item 24, design/zones/lay-by.md): a pocket of older asphalt beside the road with the rail bent round it.
//
//   const layby = createLayby({ … });
//   layby.site(i)                the lay-by sample i is in, or null: { mid, first, D, kind, bays, cars, solids, view, … }
//   layby.build(i0, i1, T, land) its ground, cracks and bay lines (T(i): the road's mesh there), the pads things stand on
//   layby.detail(i0, i1)         wheel stops, parked cars, name post, picture board, fence → Tris
//   layby.solids(i)              boxes a car can't drive through, near sample i: [{ x, z, ax, az, hl, hw }]
//   layby.marks()                what is where
//
// Kinds: 'shrine' (nothing marked, a wayside shrine on a stone platform), 'along' (long bays against the back), 'slant' (bays at
// 45°, noses out to the view, two stops each); England's 'pull' (3.5 m deep, unmarked; in the gorge 4.9 m of trodden stone, cars in a row). The road is dead straight there, so a site
// has one frame: a m along from its middle sample, o m out from the road's edge. All from hash(), no rand().

const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x)), mix = (a, b, t) => a + (b - a) * t;
const Y = 0.021, ON = 0.0245, LINE = 0.028, PAD = 0.12, WHITE = 0xe9e7df;
const R2 = Math.SQRT1_2, PITCH = 3.55, STOP = [0.31, 0.085, 0.115];       // (a stop's half length, half depth, height)
const FENCE = [0x4a3b2c, 0x5a4735], POST = 0x7a6442, STONE = [0xa8a498, 0x9d998d, 0xb1ada1], LITTER = [0x7a5c3a, 0x8f6c40, 0x67502f, 0x9a7a4a];
export function createLayby({ S, DS, HALF, VAL, path, pt, heightAt, isCliff, eng, asphalt, hash, ch, noise }) {
  const cS = ch('laySite'), cC = ch('layCar'), cG = ch('layGround'), cB = ch('layBits');
  const C = (hex, k = 1) => new THREE.Color(hex).multiplyScalar(k), pick = (L, r) => L[Math.floor(r * 0.999 * L.length)];
  const sites = new Cache();
  function make(first, n, D, loose) {
    const h = (q) => hash(cS, first, q), en = D < 5, mid = first + (n >> 1) + 1, wall = isCliff(mid, VAL);
    const kind = en ? 'pull' : hash(ch('parking'), first) >= 0.5 ? 'shrine' : wall || h(1) < 0.4 ? 'along' : 'slant';
    const p0 = pt(mid, VAL * HALF, 0), a0 = S(mid).h, tx = Math.sin(a0), tz = Math.cos(a0), nx = Math.cos(a0) * VAL, nz = -Math.sin(a0) * VAL;
    const s = { first, n, mid, D, kind, wall, h, loose, tx, tz, nx, nz, bays: [], cars: [], solids: [], P: (a, o) => [p0[0] + tx * a + nx * o, p0[2] + tz * a + nz * o] };
    const solid = (a, o, hl, hw, turn = 0) => { const [x, z] = s.P(a, o), c = Math.cos(turn), q = Math.sin(turn); s.solids.push({ x, z, ax: tx * c + nx * q, az: tz * c + nz * q, hl, hw }); };
    if (kind === 'slant') for (let k = 0; k < 6; k++) s.bays.push({ a: -6.4 + k * PITCH });
    if (kind === 'along') for (let k = 0; k < 4; k++) s.bays.push({ a: -4.5 + k * 6 });
    // who is parked: a few, never full
    const group = [], park = (a, o, turn, k, back = false) => {
      const r = (q) => hash(cC, first, k + q), [type, paint] = next(en ? 'england' : 'pass', (q) => r(20 + q * 20), group), M = CARS[type], t = turn + lean(0.03, 0.08, r(30), r(130)); [a, o] = typeof a === 'function' ? a(type, back) : [a, o];
      s.cars.push({ a, o, turn: t + (back ? Math.PI : 0), type, paint }); solid(a, o, M.L / 2, M.W / 2, t);
    };
    if (kind === 'slant') { const full = taken(6, 0.3, (q) => hash(cC, first, 200 + q)); s.bays.forEach((b, k) => { if (!full[k]) return; // (a tyre against its stop, or just short of it)
      const gap = Math.max(0, 0.3 * hash(cC, first, k + 50) - 0.18), side = lean(0.12, 0.25, hash(cC, first, k + 60), hash(cC, first, k + 70)); park((type, back) => { const o = 4.72 - (STOP[1] + gap + reach(type, back)) * R2; return [b.a + PITCH / 2 + (o - 0.42) - side * R2, o + side * R2]; }, 0, Math.PI / 4, k, hash(cC, first, k + 80) < 0.1); }); }
    if (kind === 'along') { const full = taken(4, 0.25, (q) => hash(cC, first, 200 + q)); s.bays.forEach((b, k) => { if (full[k]) park((type) => [b.a + 3 + (hash(cC, first, k + 50) - 0.5), 5.85 - 0.3 - 0.2 * hash(cC, first, k + 60) - CARS[type].W / 2], 0, 0, k); }); }
    if (kind === 'shrine' && h(3) < 0.4) park(15.5 + 2 * h(4), 4.7, 0, 0);
    if (loose) { const N = Math.floor(((n - 12) * DS) / 5.9), full = taken(N, 0.55, (q) => hash(cC, first, 200 + q)); for (let k = 0; k < N; k++) if (full[k]) park((type) => [(k - (N - 1) / 2) * 5.9 + 0.8 * (hash(cC, first, k + 50) - 0.5), D - 0.45 - 0.4 * hash(cC, first, k + 60) - CARS[type].W / 2], 0, 0, k, hash(cC, first, k + 80) < 0.12); }
    else if (kind === 'pull' && h(3) < 0.45) { const by = (a, k) => park((type) => [a, 3.5 - 0.15 - 0.25 * hash(cC, first, k + 60) - (CARS[type].W - 0.2) / 2], 0, 0, k); by(-5 + 4 * h(4), 0); if (h(5) < 0.33) by(4.5 + 4 * h(6), 1); if (h(5) < 0.09) by(-13.5 + 2 * h(6), 2); }
    // what stands there: on pads, [from, to] m along, the front edge m out
    if (!en) {
      s.pads = [[-22.6, -17.7, 4.35]];
      if (kind === 'shrine') s.pads.push([-7, 10.9, 4.25]); else { s.pads.push([-17.7, -12.3, 2.75]); if (!wall) s.pads.push([-12.3, -4.9, 4.0]); } // (nothing to look at under a cliff)
      for (const [a, b, o] of s.pads) solid((a + b) / 2, (o + D + 0.8) / 2, (b - a) / 2, (D + 0.8 - o) / 2);
    } else s.pads = [];
    return s;
  }
  function site(i) {
    if (!(S(i).lay > 0) || S(i).wk) return null; // (a wide road is as far out: lanes.js)
    for (const L of [path.laybys, path.pullins]) for (const e of L) {
      const first = e.first ?? e, n = e.n ?? 31, D = e.D ?? 6; if (i < first || i >= first + n) continue;
      const key = first; let s = sites.get(key); if (!s) sites.set(key, s = make(first, n, D, e.loose)); return s;
    }
    return null;
  }

  // ---- the ground ----
  const at = (i, o, y) => { const j = Math.floor(i + 1e-7), f = i - j, a = pt(j, VAL * (HALF + o), y); if (f < 1e-6) return a; const b = pt(j + 1, VAL * (HALF + o), y); return [mix(a[0], b[0], f), y, mix(a[2], b[2], f)]; };
  const cut = (P, e, sg) => { const R = []; P.forEach((a, n) => { const b = P[(n + 1) % P.length], da = (a[0] - e) * sg, db = (b[0] - e) * sg; if (da >= 0) R.push(a); if (da * db < 0) { const t = da / (da - db); R.push([mix(a[0], b[0], t), mix(a[1], b[1], t)]); } }); return R; };
  // A flat convex shape [[a m, o], …] on the asphalt, cut at the samples so that it follows the ground; only what lies in i0 … i1.
  function lay(T, s, P, c, y, i0, i1) {
    P = P.map(([a, o]) => [s.mid + a / DS, o]); let lo = Infinity, hi = -Infinity; for (const [q] of P) { lo = Math.min(lo, q); hi = Math.max(hi, q); }
    for (let i = Math.max(i0, Math.floor(lo + 1e-6)); i < Math.min(i1, hi - 1e-6); i++) { const Q = cut(cut(P, i, 1), i + 1, -1); if (Q.length < 3) continue; const V = Q.map(([q, o]) => at(clamp(q, i, i + 1), o, y)); for (let n = 1; n + 1 < V.length; n++) T(i).tri(V[0], V[n], V[n + 1], c); }
  }
  const strip = (T, s, A, B, w, c, y, i0, i1) => { const dx = B[0] - A[0], dy = B[1] - A[1], l = Math.hypot(dx, dy) || 1, u = (-dy / l) * (w / 2), v = (dx / l) * (w / 2); lay(T, s, [[A[0] + u, A[1] + v], [B[0] + u, B[1] + v], [B[0] - u, B[1] - v], [A[0] - u, A[1] - v]], c, y, i0, i1); };
  function around(i0, i1) { const out = new Set(); for (let i = i0; i < i1; i++) { const s = site(i) ?? site(i + 1); if (s) out.add(s); } return out; }

  function build(i0, i1, T, land) {
    for (const s of around(i0, i1)) {
      const { D, first, h } = s, en = D < 5, L = asphalt.length(s.mid), young = h(7) < 0.33, base = L.base.clone().lerp(C(en ? 0x8f8c82 : 0x97948a), young ? 0 : 0.4).multiplyScalar(young ? (en ? 1.07 : 0.86) : 1.06), dust = C(en ? 0x7a705c : 0x827a68);
      if (s.loose) base.copy(C(0x9c988e)); // (stone dust and gravel, trodden hard)
      const cols = s.loose ? [0, 0.14, 1.1, 2.1, 3.1, 4.1, D] : en ? [0, 0.14, 1.2, 2.3, 2.95, D] : [0, 0.14, 1.5, 2.9, 4.2, 5.35, D], N = cols.length - 1;
      for (let i = Math.max(i0, first - 1); i < Math.min(i1, first + s.n); i++) {
        const a = S(i).lay / D, b = S(i + 1).lay / D; if (!(a > 0 || b > 0) || S(i).wk) continue;
        const f = (a + b) / 2, grit = noise('layGrit', i, 4);
        for (let c = 0; c < N; c++) for (let q = 0; q < 2; q++) {
          const v = (s.loose ? 2 : 1) * Math.round(clamp(noise(`layTone${c >> 1}`, i + q * 0.5, 5) + 0.5 * noise(`layFine${c}`, i + q, 2.5), -1, 1) * 2) / 2, k = base.clone().multiplyScalar(1 + 0.035 * v);
          if (c === 0) k.multiplyScalar(0.72).lerp(dust, 0.25 + 0.2 * grit);                                   // the joint at the edge line, grit in it
          else if (c === N - 1) k.lerp(dust, clamp(0.55 + 0.3 * grit));                                        // dirt along the back
          else if (c === N - 2) k.lerp(dust, clamp(0.16 + 0.25 * grit));
          if (f < 0.93 && c >= N - 3) k.lerp(dust, clamp((0.96 - f) * (0.35 + 0.2 * (c - N + 3))));            // and wide in the corners nobody drives over
          const A = pt(i, VAL * (HALF + cols[c] * a), Y), B = pt(i, VAL * (HALF + cols[c + 1] * a), Y), E = pt(i + 1, VAL * (HALF + cols[c + 1] * b), Y), F = pt(i + 1, VAL * (HALF + cols[c] * b), Y);
          if ((i + c) & 1) q ? T(i).tri(A, E, F, k) : T(i).tri(A, B, E, k); else q ? T(i).tri(B, E, F, k) : T(i).tri(A, B, F, k);
        }
      }
      const line = (A, B, w, c, y) => strip(T, s, A, B, w, c, y, i0, i1), end = (s.n - 9) * DS / 2;
      // long cracks, wandering, and one right across
      const ink = base.clone().multiplyScalar(0.55);
      if (s.loose) for (let q = 0; q < 70; q++) { // (loose bits, thickest at the back and where no wheel goes; two wheel tracks worn pale)
        const e = (k) => hash(ch('layGrit'), first * 128 + q, k), a = (e(0) * 2 - 1) * (end + 3), o = 0.5 + (D - 0.7) * Math.sqrt(e(1)), z = 0.07 + 0.13 * e(2); lay(T, s, [[a - z, o - z * 0.6], [a + z * 0.4, o - z], [a + z, o + z * 0.3], [a - z * 0.2, o + z]], base.clone().multiplyScalar(e(3) < 0.5 ? 0.74 : 1.22), ON, i0, i1);
      }
      if (!young && !s.loose) for (let q = 0; q < (en ? 1 : 2); q++) {
        const o0 = en ? 1.5 : q ? 3.3 : 1.15; let p = null; const a0 = -end + 6 * hash(cG, first, q), a1 = a0 + 16 + 22 * hash(cG, first, q + 5);
        for (let a = a0, k = 0; a < Math.min(a1, end); a += 1.4 + 1.3 * hash(cG, first, 40 + k + q * 30), k++) { const e = [a, o0 + 0.5 * noise(`layCrack${q}`, a + first * 7, 5) + 0.22 * (hash(cG, first, 100 + k + q * 40) - 0.5)]; if (p) line(p, e, k % 5 === 1 ? 0.028 : 0.045, ink, ON); p = e; }
      }
      if (!s.loose) { const a = mix(-end * 0.4, end * 0.7, h(8)); let p = [a, 0.12]; for (let k = 1; k <= 5; k++) { const e = [a + 0.5 * (hash(cG, first, 170 + k) - 0.5), (D - 0.5) * (k / 5)]; line(p, e, 0.04, ink, ON - 0.0008); p = e; } }
      // rubber: faint arcs out of the bays, back on to the road
      const rub = base.clone().multiplyScalar(0.8);
      if (!en) for (let q = 0; q < 2; q++) { const a = mix(-4, 12, hash(cG, first, 60 + q)); for (const g of [0, 1.45]) { let p = null; for (let k = 0; k <= 7; k++) { const t = k / 7, e = [a + 8.5 * t + g * (1 - t) * 0.4, 0.2 + (3.1 - g * 0.55) * (1 - t) ** 1.7 + g * 0.55]; if (p) line(p, e, 0.17, rub, ON - 0.0016); p = e; } } }
      // the bays' lines, worn grey where wheels cross
      const paint = (A, B, wear) => { const n = Math.max(1, Math.round(Math.hypot(B[0] - A[0], B[1] - A[1]) / 0.85)); for (let k = 0; k < n; k++) { const f0 = k / n, f1 = (k + 1) / n, w = clamp(wear(f0) + 0.35 * (hash(cG, first, Math.round(A[0] * 40 + A[1] * 900) + k) - 0.5)); if (w > 0.97) continue; line([mix(A[0], B[0], f0), mix(A[1], B[1], f0)], [mix(A[0], B[0], f1), mix(A[1], B[1], f1)], 0.15, C(WHITE).lerp(base, 0.12 + 0.72 * w), LINE); } };
      const old = 0.12 + 0.3 * h(9);
      if (s.kind === 'slant') for (let k = 0; k <= s.bays.length; k++) { const a = s.bays[0].a + k * PITCH; paint([a, 0.42], [a + 5.1, 5.52], (t) => old + 0.55 * (1 - t) ** 2); }
      if (s.kind === 'along') { const a0 = s.bays[0].a, a1 = a0 + 6 * s.bays.length; paint([a0, 3.4], [a1, 3.4], () => old + 0.25); for (let k = 0; k <= s.bays.length; k++) paint([a0 + 6 * k, 3.48], [a0 + 6 * k, 5.85], () => old); }
      // the pads: concrete, or the shrine's stone, with a kerb round them
      for (const [a, b, o] of s.pads) {
        const stone = s.kind === 'shrine' && a === -7, H = stone ? 0.16 : PAD, back = D + 0.86, n = Math.round((b - a) / (stone ? 1.12 : 1.6)), i = (q) => s.mid + q / DS;
        const P = (q, x, y) => at(i(q), x, y), on = (q) => i(q) >= i0 && i(q) < i1;
        for (let k = 0; k < n; k++) {
          const u = mix(a, b, k / n), w = mix(a, b, (k + 1) / n), c = C(pick(STONE, hash(cB, first, k + Math.round(a) * 9)), 0.94 + 0.08 * hash(cB, first, k + 50)); if (!on((u + w) / 2)) continue;
          land.quad(P(u, o, 0), P(u, o + 0.02, H), P(w, o + 0.02, H), P(w, o, 0), c.clone().multiplyScalar(0.72), P((u + w) / 2, 0, 1));
          land.quad(P(u, o + 0.02, H), P(u, o + 0.24, H), P(w, o + 0.24, H), P(w, o + 0.02, H), c.clone().multiplyScalar(1.06));
          for (let r = 0; r < (stone ? 2 : 1); r++) { const o0 = stone && r ? 5.4 : o + 0.24, o1 = stone && !r ? 5.4 : back; land.quad(P(u, o0, H), P(u, o1, H), P(w, o1, H), P(w, o0, H), C(pick(STONE, hash(cB, first, k * 2 + r + 80)), (stone ? 0.88 : 0.93) + 0.06 * hash(cB, first, k + 120 + r * 30))); }
        }
        for (const [q, q2] of [[a, a - 1], [b, b + 1]]) if (on(q)) land.quad(P(q, o, -0.02), P(q, o + 0.02, H), P(q, back, H), P(q, back, -0.02), C(STONE[1], 0.76), P(q2, (o + back) / 2, 0.1));
      }
    }
  }

  // ---- what stands there ----
  function detail(i0, i1) {
    const T = new Tris(); let any = false;
    for (const s of around(i0, i1)) {
      if (s.mid < i0 || s.mid >= i1) continue; any = true;
      const { first } = s, P3 = (a, o, y) => { const [x, z] = s.P(a, o); return [x, y, z]; };
      // a box or a wedge in its own frame: u along `turn`, v across, y up; face by face away from its middle
      const frame = (a, o, turn) => { const c = Math.cos(turn), q = Math.sin(turn); return (u, v, y) => P3(a + u * c - v * q, o + u * q + v * c, y); };
      const box = (F, u0, u1, v0, v1, y0, y1, c, top = null, inset = 0) => {
        const M = F((u0 + u1) / 2, (v0 + v1) / 2, (y0 + y1) / 2), k = inset, V = [F(u0, v0, y0), F(u1, v0, y0), F(u1, v1, y0), F(u0, v1, y0), F(u0 + k, v0 + k, y1), F(u1 - k, v0 + k, y1), F(u1 - k, v1 - k, y1), F(u0 + k, v1 - k, y1)];
        for (let n = 0; n < 4; n++) { const m = (n + 1) % 4; T.quad(V[n], V[m], V[m + 4], V[n + 4], c, M, -1); } T.quad(V[4], V[5], V[6], V[7], top ?? c, M, -1);
      };
      // two stops to a bay
      if (s.kind === 'slant') s.bays.forEach((b, k) => {
        const o0 = 4.72, a0 = b.a + PITCH / 2 + (o0 - 0.42);
        for (const g of [-1, 1]) {
          const r = (q) => hash(cB, first, k * 40 + (g > 0 ? 20 : 0) + q); const F = frame(a0 - g * 0.58 * R2, o0 + g * 0.58 * R2, Math.PI / 4 + (r(1) - 0.5) * 0.1); // (u: the way the car points; v across it)
          if (r(0) < 0.09) { for (const v of [-0.2, 0.2]) box(F, -0.03, 0.03, v - 0.03, v + 0.03, 0.02, 0.034, C(0x2a2b2c)); continue; }
          const [L, d, H] = STOP, dark = C(0x35393b, 0.94 + 0.14 * r(2)), top = C(r(3) < 0.5 ? 0x8f938b : 0x9ca097), cham = 0.07, sec = [[-d, 0], [-d * 0.95, H * 0.55], [-d * 0.5, H], [d * 0.6, H], [d, 0]];
          const M = F(0, 0, 0.03), Q = (v, n) => { const e = Math.abs(v) >= L - 1e-6 ? 0.7 : 1; return F(sec[n][0] * e, v, 0.01 + sec[n][1] * (e < 1 ? 0.72 : 1)); }, V = [-L, -L + cham, L - cham, L];
          for (let m = 0; m < 3; m++) for (let n = 0; n < 4; n++) T.quad(Q(V[m], n), Q(V[m], n + 1), Q(V[m + 1], n + 1), Q(V[m + 1], n), n === 2 ? top : dark, M, -1);
          for (const v of [-L, L]) { const O = Q(v, 0); for (let n = 1; n < 4; n++) T.tri(O, Q(v, n), Q(v, n + 1), dark, M, -1); if (r(4) < 0.7) box(F, -d * 0.95, -d * 0.6, v * 0.74 - 0.03, v * 0.74 + 0.03, 0.05, 0.085, C(0xd98a2c)); }
          for (let n = 0; n < 5; n++) { const u = 0.1 + 0.25 * r(8 + n), v = (r(14 + n) - 0.5) * 0.7, q = 0.05 + 0.03 * r(9 + n); T.tri(F(u, v, 0.036), F(u + q, v + q * 0.4, 0.04), F(u + q * 0.3, v + q, 0.036), C(pick(LITTER, r(15 + n)))); } // (leaves blown in behind it)
        }
      });
      for (const c of s.cars) stand(T, frame(c.a, c.o, c.turn), c.type, c.paint);
      if (s.D < 5) continue;
      if (s.kind !== 'shrine' && !s.wall) {
        // the picture board: the hills and the sea before you, under a slab of glass; and the post with the place's name (its words: world.js)
        const F = frame(-8.4, 5.45, 0), slope = (u, v, t) => F(u, -0.27 + 0.54 * v, PAD + 0.78 + 0.42 * v + t), wood = C(POST, 0.8);
        for (const u of [-0.42, 0.42]) box(F, u - 0.05, u + 0.05, 0.02, 0.12, PAD - 0.05, PAD + 0.98, wood);
        const M = slope(0, 0.5, -0.03), corner = [[-0.62, -0.05], [0.62, -0.05], [0.62, 1.05], [-0.62, 1.05]];
        corner.forEach((p, n) => { const q = corner[(n + 1) % 4]; T.quad(slope(...p, -0.05), slope(...q, -0.05), slope(...q, 0.01), slope(...p, 0.01), wood, M, -1); });
        T.quad(...corner.map((p) => slope(...p, 0.01)), C(POST, 1.05)); T.quad(...corner.map((p) => slope(...p, -0.05)), C(0x3a3026), slope(0, 0.5, -1));
        const X = (u, v) => slope(-0.55 + 1.1 * u, v, 0.016), poly = (V, c) => { for (let n = 1; n + 1 < V.length; n++) T.tri(X(...V[0]), X(...V[n]), X(...V[n + 1]), C(c)); };
        poly([[0, 0.66], [1, 0.66], [1, 1], [0, 1]], 0xb9d4e4); poly([[0, 0.3], [1, 0.3], [1, 0.66], [0, 0.66]], 0x4f86ab); poly([[0, 0], [1, 0], [1, 0.3], [0, 0.3]], 0x5d8a4c);
        const Z = (u, v) => slope(-0.55 + 1.1 * u, v, 0.02); for (const [a, b, c, t, k] of [[0.02, 0.3, 0.17, 0.82, 0x7f9db3], [0.24, 0.62, 0.43, 0.93, 0x8fa9bb], [0.55, 0.95, 0.78, 0.8, 0x7f9db3]]) T.tri(Z(a, 0.66), Z(b, 0.66), Z(c, t), C(k)); T.tri(Z(0.37, 0.838), Z(0.49, 0.838), Z(0.43, 0.93), C(0xf2f3f0));
        const G = frame(-9.7, 5.45, 0); box(G, -0.24, 0.24, -0.24, 0.24, PAD - 0.03, PAD + 0.12, C(STONE[1], 0.9)); box(G, -0.11, 0.11, -0.11, 0.11, PAD, PAD + 2.2, C(POST), C(POST, 1.1));
        { const M2 = G(0, 0, PAD + 2.2), t = G(0, 0, PAD + 2.36), V = [G(-0.14, -0.14, PAD + 2.2), G(0.14, -0.14, PAD + 2.2), G(0.14, 0.14, PAD + 2.2), G(-0.14, 0.14, PAD + 2.2)]; V.forEach((v, n) => T.tri(v, V[(n + 1) % 4], t, C(POST, 0.66), M2, -1)); }
      }
      if (s.kind === 'slant') { // a slim wooden fence behind the rail, along the bays
        const o = s.D + 1.62, y = (a) => heightAt(Math.round(s.mid + a / DS), VAL, HALF + o);
        for (let a = -6; a <= 20; a += 2) { const F = frame(a, o, 0), g = y(a), H = 1.02; box(F, -0.055, 0.055, -0.055, 0.055, g - 0.35, g + H + 0.05, C(FENCE[(a >> 1) & 1])); if (a < 20) { const g2 = y(a + 2); for (const [r, w] of [[H - 0.1, 0.05], [H * 0.52, 0.045]]) { const B = (u, v, t) => P3(a + u * 2, o + v, mix(g, g2, u) + r + t), M = B(0.5, 0, 0); for (const [v0, t0, v1, t1] of [[-w, -w, -w, w], [-w, w, w, w], [w, w, w, -w], [w, -w, -w, -w]]) T.quad(B(0, v0, t0), B(1, v0, t0), B(1, v1, t1), B(0, v1, t1), C(FENCE[1], t0 === t1 && t0 > 0 ? 1.15 : 0.92), M, -1); } } }
      }
    }
    return any && (T.p.length || T.cars) ? T : null;
  }

  const solids = (i) => (site(i) ?? site(i + 3) ?? site(i - 3))?.solids ?? null;
  // The deepest a point is inside one of them: { nx, nz, pen } or null.
  function hit(i, x, z) {
    let w = null; for (const b of solids(i) ?? []) { const dx = x - b.x, dz = z - b.z, u = dx * b.ax + dz * b.az, v = dx * b.az - dz * b.ax, pu = b.hl - Math.abs(u), pv = b.hw - Math.abs(v); if (!(pu > 0 && pv > 0)) continue; const pen = Math.min(pu, pv), g = pu < pv ? [Math.sign(u) * b.ax, Math.sign(u) * b.az] : [Math.sign(v) * b.az, -Math.sign(v) * b.ax]; if (!w || pen > w.pen) w = { nx: g[0], nz: g[1], pen, rock: false, kind: 'post' }; }
    return w;
  }
  const marks = () => [...path.laybys, ...path.pullins].map((e) => { const s = site((e.first ?? e) + 5); return s && { m: s.mid * DS, kind: s.kind, cars: s.cars.length, wall: s.wall }; }).filter(Boolean);
  return { site, build, detail, solids, hit, marks };
}
