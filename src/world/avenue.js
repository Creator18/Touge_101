import * as THREE from 'three';
import { WIDE, beltOf } from './lanes.js';

// A modern city's avenue (item 167; design/world/165-wide-roads.md): three lanes each way, a clipped hedge down the middle with a rounded nose at every
// crossing, trees and a pipe fence in the strip behind the kerb, signals, blue boards, a footbridge. Its tarmac and lane lines: wide.js; how wide: lanes.js.
//
//   const avenue = createAvenue({ … });
//   avenue.plan(w)                 one stretch: { cross: [samples], gaps: [[a, b]], parts: [[a, b]] of the middle, bridge: sample | null, lamps, … }
//   avenue.paint(w, i, T, P, wear)  zebras, stop lines, arrows, blue bicycle marks from sample i to the next
//   avenue.middle(w, i, T, P)      the middle's stone edge and its noses
//   avenue.lamps(i0, i1)           as freeway.lamps
//   avenue.dress(i0, i1, { K, HK, addSign, grove, stood })
// o: m out from the centre line; sd +1 the sea's side, whose traffic goes toward higher samples.

const mix = (a, b, t) => a + (b - a) * t, clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
const W0 = WIDE.avenue, MID = W0.mid, ON = 0.031, STEEL = 0x8f9694, STONE = [0xbdb9ac, 0xb3afa3, 0xc7c3b6], SOIL = 0x5b4a3a, ORANGE = 0xf0982a, BLUE = 0x3f7fc0;
const HEDGE = [0x47733a, 0x3c6633, 0x567c3c], tint = (hex, k) => { const e = (v) => Math.min(255, Math.round(v * k)); return (e((hex >> 16) & 255) << 16) | (e((hex >> 8) & 255) << 8) | e(hex & 255); };
const JP = '"Hiragino Sans", "Yu Gothic", "Meiryo", sans-serif', EN = '"Avenir Next", "Trebuchet MS", Arial, sans-serif';
const PLACES = [['桜通', 'Sakura-dori'], ['港大通', 'Minato-odori'], ['中央', 'Chuo'], ['本町', 'Honmachi'], ['栄町', 'Sakaemachi'], ['駅前', 'Ekimae'], ['市役所前', 'City Hall'], ['緑町', 'Midorimachi']];

export function createAvenue({ S, path, DS, HALF, VAL, MTN, pt, wideAt, hash, ch, deckAt, drives, toon, basic, canvasSign, tone }) {
  const key = ch('avenueKit'), h = (a, b = 0) => hash(key, a, b), plans = new Map(), C = (hex, k = 1) => new THREE.Color(hex).multiplyScalar(k);
  const near = (i0, i1, m = 0) => path.wides.filter((w) => w.kind === 'avenue' && w.b + m >= i0 && w.a - m < i1);
  const P = (s, o, y) => { const i = Math.floor(s + 1e-6), f = s - i, a = pt(i, o, y); if (f < 1e-4) return a; const b = pt(i + 1, o, y); return [mix(a[0], b[0], f), y, mix(a[2], b[2], f)]; };
  const halfAt = (i) => wideAt(i)?.half ?? HALF, yawAt = (i) => S(Math.round(i)).h;
  function plan(w) {
    let p = plans.get(w.a); if (p && p.b === w.b) return p; if (plans.size > 12) plans.clear(); path.wideOf(w.a);
    const a = w.n0, b = w.n1, cross = [], clear = (i, m) => { for (let q = -m; q <= m; q += 2) if (deckAt(i + q)) return false; return true; };
    for (let c = a + 26 + Math.floor(20 * h(w.a, 1)), k = 0; c < b - 24; c += 88 + Math.floor(36 * h(w.a, 20 + k++))) { let q = c; for (const d of [0, 6, -6, 12, -12, 18]) if (clear(c + d, 8)) { q = c + d; break; } if (q < b - 20 && clear(q, 6)) cross.push(q); }
    const gaps = cross.map((c) => [c - 2, c + 2]), parts = []; let s = a; for (const [g0, g1] of gaps) { parts.push([s, g0]); s = g1; } parts.push([s, b]);
    let bridge = null; for (let k = 0; k + 1 < cross.length && bridge === null; k++) for (const d of [0, 8, -8, 16]) { const m = Math.round((cross[k] + cross[k + 1]) / 2) + d; if (clear(m, 12) && Math.abs(S(m).k) < 1 / 500) { bridge = m; break; } }
    p = { b: w.b, cross, gaps, parts, bridge, cherry: h(w.a, 3) < 0.4, tree: h(w.a, 4) < 0.55 ? 'vase' : 'plane', bloom: h(w.a, 5) < 0.6, rail: [0xe4e2d8, 0x6f8f80, 0x7a6350][Math.floor(h(w.a, 6) * 3)] };
    p.by = (i, m) => cross.some((c) => Math.abs(c - i) < m); p.under = (i, m) => !clear(i, m) || (bridge !== null && Math.abs(bridge - i) < m);
    // Where somebody has pulled up at the kerb: every 170 to 330 m a side, never near a crossing, under a bridge or across a shop's drive. [sample, side]
    p.stands = []; for (const sd of [1, -1]) for (let i = a + 40 + Math.floor(60 * h(w.a, 40 + sd)), k = 0; i < b - 40; i += 85 + Math.floor(80 * h(w.a, 50 + sd * 20 + k++ * 3))) for (const d of [0, 5, -5, 10, -10, 16, -16]) { const q = i + d; if (p.by(q, 15) || p.under(q, 7) || Math.abs(S(q).k) > 1 / 260 || drives(q, sd).some((x) => Math.abs(x.i - q) <= x.half + 4)) continue; p.stands.push([q, sd]); break; }
    plans.set(w.a, p); return p;
  }
  // Is the strip behind the kerb shut at sample i on side sd: a crossing's mouth, a shop's drive?
  const shut = (p, i, sd) => p.by(i, 2.6) || drives(i, sd).some((q) => Math.abs(q.i - i) <= q.half + 1);
  const lampAt = (w, i) => (i - w.a) % 15 === 7;

  // ---- on the tarmac ----
  function paint(w, i, T, wear) {
    const p = plan(w), q = wideAt(i); if (!q) return;
    const flat = (pts, c) => { const v = pts.map(([s, o]) => P(s, o, ON)); for (let k = 1; k + 1 < v.length; k++) { const [a, b, e] = [v[0], v[k], v[k + 1]], up = (b[2] - a[2]) * (e[0] - a[0]) - (b[0] - a[0]) * (e[2] - a[2]) > 0; T.tri(a, up ? b : e, up ? e : b, c); } }; // (whichever way round it was given, it looks up)
    for (const c of p.cross) {
      if (i === c - 1) for (let o = -q.half + 0.6, k = 0; o < q.half - 0.9; o += 0.9, k++) flat([[i, o], [i, o + 0.45], [i + 1, o + 0.45], [i + 1, o]], wear(100 + k)), flat([[i + 1, o], [i + 1, o + 0.45], [i + 2, o + 0.45], [i + 2, o]], wear(140 + k));
      for (const sd of [1, -1]) {
        const D = (c - i) * sd, up = (m) => i + (sd > 0 ? 0 : 1) + (sd * m) / DS; // (m on from this sample, the way that traffic goes)
        const here = sd > 0 ? D : D - 1; // (samples left from where it comes into this piece)
        if (here === 3) flat([[up(0.6), sd * q.in], [up(0.6), sd * q.edge], [up(1.05), sd * q.edge], [up(1.05), sd * q.in]], wear(180));
        if (here === 13 || here === 34) q.lanes.forEach((l, n) => { if (q.w[n] < 2.5) return; const o = sd * l, a = (m, x) => [up(m), o + sd * x]; flat([a(-2.2, -0.08), a(-2.2, 0.08), a(0.6, 0.08), a(0.6, -0.08)], wear(190 + n)); flat([a(0.6, -0.36), a(0.6, 0.36), a(2.6, 0)], wear(193 + n));
          if (n === q.lanes.length - 1) { flat([a(-0.9, 0), a(-0.6, 0), a(0.1, 0.62), a(-0.2, 0.62)], wear(197)); flat([a(-0.55, 0.62), a(0.45, 0.62), a(-0.05, 1.12)], wear(198)); } }); // (straight on; the outer one may also turn left)
        if (here === 21 || here === 28) q.lanes.forEach((l, n) => { if (q.w[n] < 2.5) return; const o = sd * l, a = (m, x) => [up(m), o + x], R = (k) => [a(-2.5 * k, 0), a(0, 0.75 * k), a(2.5 * k, 0), a(0, -0.75 * k)], A = R(1), B = R(0.68), c1 = wear(200 + n); for (let k = 0; k < 4; k++) flat([A[k], A[(k + 1) % 4], B[(k + 1) % 4], B[k]], c1); }); // (the diamond: a crossing ahead)
      }
    }
    if (((i % 5) + 5) % 5 === 1 && !p.by(i, 4) && i > w.a + 30 && i < w.b - 30) for (const sd of [1, -1]) { // blue marks along the kerb: bicycles, this way
      const o = q.edge - 0.62, a = (m, x) => [i + 0.5 + (sd * m) / DS, sd * (o + x)], c = C(BLUE, 0.95 + 0.1 * h(i, sd + 60)); flat([a(0, -0.38), a(0.62, 0), a(1.2, 0), a(0.58, -0.38)], c); flat([a(0, 0.38), a(0.58, 0.38), a(1.2, 0), a(0.62, 0)], c);
    }
  }
  // Before a crossing no one may change lanes: the lines there are orange and unbroken.
  const solid = (w, i, sd) => plan(w).cross.some((c) => { const D = sd > 0 ? c - i : i - c; return D > 2 && D <= 17; }), over = (w, i) => plan(w).cross.some((c) => i >= c - 3 && i < c + 3);

  // ---- the middle ----
  const EDGE = [[MID, 0], [MID - 0.02, 0.17], [MID - 0.17, 0.18], [MID - 0.17, 0.13], [0, 0.15]];
  function middle(w, i, T) {
    for (const [a, b] of plan(w).parts) {
      if (i < a || i >= b) continue; const q = MID / DS, s0 = i === a ? i + q : i, s1 = i === b - 1 ? i + 1 - q : i + 1, col = (k) => (k < 2 ? C(STONE[Math.floor(h(i, 70 + k) * 3)], k ? 1.04 : 0.86) : k === 2 ? C(STONE[0], 0.7) : C(SOIL, 0.95 + 0.1 * h(i, 72)));
      const M = P(i + 0.5, 0, -0.6); for (const sd of [1, -1]) for (let k = 0; k + 1 < EDGE.length; k++) { const [o0, y0] = EDGE[k], [o1, y1] = EDGE[k + 1]; T.quad(P(s0, sd * o0, y0), P(s0, sd * o1, y1), P(s1, sd * o1, y1), P(s1, sd * o0, y0), col(k), M, -1); }
      for (const [at, dir] of [[a, -1], [b, 1]]) { // the nose: a half round of stone, paved
        if (i !== (dir < 0 ? a : b - 1)) continue; const c = at - dir * q, N = 8, R = (r, t, y) => P(c + (dir * Math.sin(t) * r) / DS, Math.cos(t) * r, y), Q = P(c, 0, -0.6);
        for (let k = 0; k < N; k++) { const t0 = (k * Math.PI) / N, t1 = ((k + 1) * Math.PI) / N, st = C(STONE[k % 3], 0.86); T.quad(R(MID, t0, 0), R(MID - 0.02, t0, 0.17), R(MID - 0.02, t1, 0.17), R(MID, t1, 0), st, Q, -1); T.quad(R(MID - 0.02, t0, 0.17), R(MID - 0.2, t0, 0.18), R(MID - 0.2, t1, 0.18), R(MID - 0.02, t1, 0.17), C(STONE[k % 3], 1.04), Q, -1); T.tri(P(c, 0, 0.18), R(MID - 0.2, t0, 0.18), R(MID - 0.2, t1, 0.18), C(0x9c8a7c), Q, -1); }
      }
    }
  }
  // Which part of the middle is at u (samples), its ends: [a, b] or null in a gap.
  const partAt = (w, u) => plan(w).parts.find(([a, b]) => u >= a && u < b) ?? null;

  function* lamps(i0, i1) {
    for (const w of near(i0, i1)) { const p = plan(w); for (let i = Math.max(i0, w.a + 6); i < Math.min(i1, w.b - 6); i++) if (lampAt(w, i) && !p.by(i, 3) && !p.under(i, 7)) for (const sd of [VAL, MTN]) {
      const o = halfAt(i) + 1.0, [x, , z] = pt(i, sd * o, 0), c = -sd * Math.cos(S(i).h), s = sd * Math.sin(S(i).h); yield { i, x, z, foot: 0.02, H: 9.6, reach: 2.7, arms: [[c, s]] }; } }
  }

  // ---- signs ----
  const mats = new Map(), mat = (id, w, hh, draw, glow, cut) => { let m = mats.get(id); if (!m) mats.set(id, m = (glow ? basic : toon)({ map: canvasSign(draw, w, hh), ...(cut ? { alphaTest: 0.5 } : null) })); return m; };
  const words = (g, t, x, y, px, max, font, c = '#f7f8f2') => { g.font = `800 ${px}px ${font}`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillStyle = c; g.fillText(t, x, y, max); };
  const tri = (g, x, y, a, r) => { g.save(); g.translate(x, y); g.rotate(a); g.beginPath(); g.moveTo(0, -r); g.lineTo(r, r * 0.7); g.lineTo(-r, r * 0.7); g.fill(); g.restore(); };
  const board = (n) => mat(`b${n}`, 720, 480, (g, w, hh) => { g.fillStyle = '#f4f6f4'; g.fillRect(0, 0, w, hh); g.fillStyle = '#1f55a5'; g.beginPath(); g.roundRect(8, 8, w - 16, hh - 16, 22); g.fill(); g.fillStyle = g.strokeStyle = '#f7f8f5'; g.lineWidth = 36; g.beginPath(); g.moveTo(360, 456); g.lineTo(360, 190); g.moveTo(250, 316); g.lineTo(470, 316); g.stroke(); tri(g, 360, 172, 0, 44); tri(g, 240, 316, -Math.PI / 2, 40); tri(g, 480, 316, Math.PI / 2, 40);
    const [A, L, R] = [0, 3, 5].map((k) => PLACES[(n + k) % 8]); words(g, A[0], 360, 60, 66, 420, JP); words(g, A[1], 360, 112, 32, 420, EN); for (const [q, x] of [[L, 122], [R, 598]]) { words(g, q[0], x, 296, 54, 190, JP); words(g, q[1], x, 346, 26, 200, EN); } });
  const place = (n) => mat(`p${n}`, 480, 134, (g, w, hh) => { g.fillStyle = '#1f55a5'; g.fillRect(0, 0, w, hh); g.fillStyle = '#f6f7f4'; g.fillRect(6, 6, w - 12, hh - 12); words(g, PLACES[n % 8][0], w / 2, 52, 72, 430, JP, '#1f55a5'); words(g, PLACES[n % 8][1], w / 2, 108, 32, 430, EN, '#1f55a5'); });
  const lights = () => mat('green', 384, 128, (g, w, hh) => { g.fillStyle = '#24272b'; g.fillRect(0, 0, w, hh); for (const [k, c, r] of [[0, '#22e6b8', 48], [1, '#3a2f12', 48], [2, '#3d1512', 48]]) { g.fillStyle = '#15171a'; g.beginPath(); g.arc(68 + k * 124, 64, 55, 0, 7); g.fill(); g.fillStyle = c; g.beginPath(); g.arc(68 + k * 124, 64, r, 0, 7); g.fill(); } g.fillStyle = 'rgba(255,255,255,.55)'; g.beginPath(); g.arc(54, 48, 14, 0, 7); g.fill(); }, true);
  const walk = () => mat('walk', 96, 176, (g) => { g.fillStyle = '#1b1d20'; g.fillRect(0, 0, 96, 176); g.fillStyle = '#ff4a38'; g.fillRect(10, 10, 76, 72); g.fillStyle = '#1b1d20'; g.beginPath(); g.arc(48, 24, 8, 0, 7); g.fill(); g.fillRect(39, 34, 18, 44); g.fillStyle = '#12382f'; g.fillRect(10, 94, 76, 72); }, true);
  const keep = () => mat('keep', 192, 192, (g) => { g.fillStyle = '#f7f8f5'; g.beginPath(); g.arc(96, 96, 95, 0, 7); g.fill(); g.fillStyle = '#1f55a5'; g.beginPath(); g.arc(96, 96, 87, 0, 7); g.fill(); g.strokeStyle = g.fillStyle = '#f7f8f5'; g.lineWidth = 26; g.beginPath(); g.moveTo(134, 58); g.lineTo(76, 116); g.stroke(); g.beginPath(); g.moveTo(48, 144); g.lineTo(58, 82); g.lineTo(110, 134); g.fill(); }, false, true);
  const zebra = () => mat('zebra', 192, 192, (g) => { g.fillStyle = '#1f55a5'; g.fillRect(0, 0, 192, 192); g.fillStyle = '#f7f8f5'; g.beginPath(); g.moveTo(96, 14); g.lineTo(180, 176); g.lineTo(12, 176); g.fill(); g.fillStyle = '#17181a'; g.beginPath(); g.arc(98, 66, 11, 0, 7); g.fill(); g.lineWidth = 13; g.strokeStyle = '#17181a'; g.beginPath(); g.moveTo(98, 78); g.lineTo(94, 112); g.lineTo(74, 148); g.moveTo(94, 112); g.lineTo(116, 146); g.moveTo(74, 100); g.lineTo(98, 86); g.lineTo(122, 104); g.stroke(); for (let k = 0; k < 5; k++) g.fillRect(36 + k * 26, 156, 14, 12); });

  function dress(i0, i1, { K, HK, addSign, grove, stood }) {
    for (const w of near(i0, i1)) {
      const p = plan(w), mine = (i) => i >= i0 && i < i1, face = (i, sd) => yawAt(i) + (sd > 0 ? Math.PI : 0);
      const plate = (m, W, H, x, y, z, yaw, back = 0x8d9396) => { K.at(x, z, () => K.box(x, y, z, yaw, W, H, 0.04, back)); addSign(m, W - 0.02, H - 0.02, x + Math.sin(yaw) * 0.028, y, z + Math.cos(yaw) * 0.028, yaw); };
      p.cross.forEach((c, k) => {
        for (const sd of [1, -1]) {
          const s = c + sd * 2.3, half = halfAt(Math.round(s)), yaw = face(s, sd), M = P(s, sd * (half + 0.95), 0), E = P(s, sd * (half - 5.3), 0), A = P(s, sd * (half - 4.6), 0), H = 5.6; // the signals: the mast past the crossing on their left, the arm out over the lanes
          if (mine(Math.floor(s))) {
            K.at(M[0], M[2], () => { K.tube([[M[0], -0.1, M[2], 0.13], [M[0], 0.6, M[2], 0.12], [M[0], 6.3, M[2], 0.09], [M[0], 6.34, M[2], 0.03]], 8, STEEL); K.tube([[M[0], H + 0.42, M[2], 0.065], [E[0], H + 0.56, E[2], 0.045]], 6, STEEL); K.tube([[M[0], H - 0.7, M[2], 0.035], [mix(M[0], E[0], 0.4), H + 0.46, mix(M[2], E[2], 0.4), 0.035]], 5, STEEL); K.box(A[0], H + 0.36, A[2], yaw, 0.08, 0.3, 0.08, STEEL); K.box(A[0], H, A[2], yaw, 1.36, 0.5, 0.16, 0xb9bdb8);
              for (let q = 0; q < 3; q++) { const u = (q - 1) * 0.42, x = A[0] + Math.cos(yaw) * u + Math.sin(yaw) * 0.2, z = A[2] - Math.sin(yaw) * u + Math.cos(yaw) * 0.2; K.box(x, H + 0.19, z, yaw, 0.38, 0.025, 0.26, 0x2b2e31); } K.box(M[0], 1.3, M[2] + 0, yaw, 0.34, 0.6, 0.32, 0xa9ada8); });
            addSign(lights(), 1.3, 0.44, A[0] + Math.sin(yaw) * 0.086, H, A[2] + Math.cos(yaw) * 0.086, yaw);
            { const q = 0.42, x = mix(M[0], E[0], q), z = mix(M[2], E[2], q); plate(place(Math.floor(h(w.a, 40 + k) * 8)), 1.6, 0.44, x + Math.sin(yaw) * 0.07, H + 0.1, z + Math.cos(yaw) * 0.07, yaw); }
            { const a = P(s, 0, 0), dx = a[0] - M[0], dz = a[2] - M[2], y3 = Math.atan2(dx, dz); plate(walk(), 0.3, 0.56, M[0] + Math.sin(y3) * 0.2, 2.75, M[2] + Math.cos(y3) * 0.2, y3, 0x2a2d30); } // (for those on foot, seen from across the road: red)
          }
          const s2 = c - sd * 2.3; if (mine(Math.floor(s2))) { const N = P(s2, sd * (halfAt(Math.round(s2)) + 0.95), 0), yw = face(s2, sd); K.at(N[0], N[2], () => K.tube([[N[0], -0.1, N[2], 0.05], [N[0], 3.1, N[2], 0.045]], 6, 0xd9d9d2)); plate(zebra(), 0.62, 0.62, N[0] + Math.sin(yw) * 0.08, 2.75, N[2] + Math.cos(yw) * 0.08, yw); }
          const s3 = c - sd * 31; if (k % 2 === (sd > 0 ? 0 : 1) && s3 > w.n0 && s3 < w.n1 && !p.under(s3, 9) && mine(Math.floor(s3))) { // a blue board over the outer lanes, 60 m before
            const hf = halfAt(s3), N = P(s3, sd * (hf + 1.0), 0), a = P(s3, sd * (hf - 4.4), 0), F = P(s3, sd * (hf - 2.7), 0), yw = face(s3, sd); K.at(N[0], N[2], () => { K.tube([[N[0], -0.1, N[2], 0.16], [N[0], 6.7, N[2], 0.13]], 9, 0xc9ccc6); for (const y of [5.7, 6.5]) K.tube([[N[0], y, N[2], 0.07], [a[0], y, a[2], 0.06]], 6, 0xc9ccc6); });
            plate(board(Math.floor(h(w.a, 60 + k) * 8)), 3.3, 2.2, F[0] + Math.sin(yw) * 0.12, 6.1, F[2] + Math.cos(yw) * 0.12, yw); }
        }
      });
      // the middle: the hedge, its keep-left discs, a row of small cherries on some
      for (const [a, b] of p.parts) {
        for (const [s, sd] of [[a + 0.52, 1], [b - 0.52, -1]]) if (mine(Math.floor(s))) { const [x, , z] = P(s, 0, 0), yw = face(s, sd); K.at(x, z, () => { K.tube([[x, 0.1, z, 0.16], [x, 0.62, z, 0.13]], 8, (q, n) => (n & 1 ? 0xf0b92c : 0x23241f)); K.tube([[x, 0.6, z, 0.04], [x, 1.66, z, 0.04]], 6, 0xd9d9d2); K.box(x, 1.35, z, yw, 0.1, 0.1, 0.1, 0xd9d9d2); }); addSign(keep(), 0.62, 0.62, x + Math.sin(yw) * 0.075, 1.35, z + Math.cos(yw) * 0.075, yw); K.at(x, z, () => { const e = (d, r) => [x + Math.sin(yw) * d, 1.35, z + Math.cos(yw) * d, r]; K.tube([e(0.045, 0.3), e(0.066, 0.3)], 14, 0x9ba0a2, 'both'); }); }
        const from = Math.max(a + 2, i0), to = Math.min(b - 2, i1); if (to - from < 1) continue; const Q = [];
        for (let i = from; i <= to; i++) { const s = S(i), [x, , z] = pt(i, 0, 0); Q.push({ p: [x, 0.13, z], n: [Math.cos(s.h), -Math.sin(s.h)], w: h(i, 80) }); }
        const pink = [0xd0609a, 0xe08fb6, 0xf0c6d8], leaf = (i, f, t) => tint(HEDGE[Math.floor(h(Math.floor(i / 5) + 7 * h(w.a, 9), 92) * 3)], (f === 2 ? 1.16 : f === 1 || f === 3 ? 0.98 : 0.8) * (0.93 + 0.14 * h(i * 12 + f * 2 + t, 93))); grove.hedge(Q, { d: 1.32, h: 0.62, hex: [0x47733a, 0x3f6a34, 0x4d7a3e][Math.floor(h(w.a, 7) * 3)], rough: 0.06, bloom: p.bloom ? (k, f, t) => { const i = from + k, r = h(Math.floor(i / 7), 90); return r < 0.5 && f > 0 && f < 4 && h(i * 12 + f * 2 + t, 91) < 0.55 ? pink[Math.floor(r * 5.99)] : leaf(i, f, t); } : (k, f, t) => leaf(from + k, f, t) });
        if (p.cherry) for (let i = from; i < to; i++) if ((i - a) % 12 === 6 && b - i > 5 && !p.under(i, 6)) { const [x, , z] = pt(i, 0, 0); stood.push([x, z]); grove.put('smallCherry', h(i, 81), x, 0.05, z, h(i, 82) * 6.28, 0.62 + 0.1 * h(i, 83), 0.8, [0xf3d3de, 0xf5dae3, 0xefc9d6][Math.floor(h(i, 84) * 3)]); }
      }
      // the strip behind the kerb, either side: a pipe fence, clipped bushes, the trees
      for (const sd of [VAL, MTN]) {
        const wide = (i) => beltOf('avenue', S(i).wd ?? 0) > 1.05, fence = (i) => i > w.a && i < w.b && wide(i) && !shut(p, i, sd);
        const F = (i, y) => P(i, sd * (halfAt(i) + 0.74), y); let Q = [];
        const lay = () => { if (Q.length > 2) grove.hedge(Q, { d: 0.78, h: 0.44, hex: [0x3f6a34, 0x4a7540, 0x567c3c][Math.floor(h(Math.round(Q[0].p[0]), 95) * 3)], rough: 0.05, bloom: (k, f, t) => { const i = Math.round(Q[k].p[0] * 3 + Q[k].p[2] * 5); return tint(HEDGE[Math.floor(h(Math.round(Q[0].p[2]), 95) * 3)], (f === 2 ? 1.14 : f === 1 || f === 3 ? 0.97 : 0.8) * (0.92 + 0.16 * h(i * 12 + f * 2 + t, 94))); } }); Q = []; };
        for (let i = Math.max(i0, w.a); i < Math.min(i1, w.b); i++) {
          const on = fence(i), next = fence(i + 1);
          if (on) { const a = F(i, 0); K.at(a[0], a[2], () => K.tube([[a[0], 0.06, a[2], 0.04], [a[0], 0.86, a[2], 0.04]], 6, p.rail)); if (next) { const b = F(i + 1, 0); K.at((a[0] + b[0]) / 2, (a[2] + b[2]) / 2, () => { for (const y of [0.5, 0.82]) K.tube([[a[0], y, a[2], 0.026], [b[0], y, b[2], 0.026]], 5, p.rail, false); }); } }
          else if (wide(i) && i > w.a + 1 && i < w.b - 1) for (const f of [0.25, 0.75]) { const a2 = P(i + f, sd * (mix(halfAt(i), halfAt(i + 1), f) + 0.74), 0); K.at(a2[0], a2[2], () => K.tube([[a2[0], 0.06, a2[2], 0.055], [a2[0], 0.78, a2[2], 0.055], [a2[0], 0.84, a2[2], 0.03]], 7, (q, n) => 0xc9c6ba)); } // (posts where it is open)
          const run = on && next && Math.floor(h(Math.floor(i / 9) * 2 + (sd > 0 ? 1 : 0), 96) * 1.3) === 0 && i % 9 < 8; if (run || (Q.length && on)) { const s = S(i), [x, , z] = pt(i, sd * (halfAt(i) + 1.42), 0); Q.push({ p: [x, 0.08, z], n: [Math.cos(s.h), -Math.sin(s.h)], w: h(i, 97 + sd) }); } if (!run) lay();
          const off = sd > 0 ? 2 : 7; if (on && (i - w.a) % 10 === off && !lampAt(w, i) && !lampAt(w, i - 1) && !lampAt(w, i + 1) && !p.by(i, 6) && !p.under(i, 7)) { const [x, , z] = pt(i, sd * (halfAt(i) + 1.38), 0), r = h(i, 110 + sd), s = p.tree === 'vase' ? 0.58 + 0.07 * r : 0.5 + 0.06 * r; stood.push([x, z]); grove.put(p.tree, h(i, 112 + sd), x, 0.05, z, h(i, 114 + sd) * 6.28, s, s * 1.28, [0x4f7c3a, 0x5a8540, 0x568043, 0x68913f][Math.floor(h(i, 116 + sd) * 4)], 0.93 * h(w.a, 8)); }
        }
        lay();
      }
      if (p.bridge !== null && mine(p.bridge)) footbridge(w, p.bridge, HK);
    }
  }
  // A footbridge: a painted girder and its rail, three legs, stairs down along the strip at each end.
  function footbridge(w, i, HK) {
    const B = HK.B, [x, , z] = pt(i, 0, 0), half = halfAt(i), hex = [0xa9c0b4, 0xc9c2ae, 0x9db4c6][Math.floor(h(i, 130) * 3)], pale = 0xd8d5ca, L = half + 2.25, y0 = 5.15, y1 = 5.75, R = 1.1; HK.place(x, 0, z, yawAt(i)); HK.anchor([x, z]);
    B.box(-L, L, y0, y1, -R, R, hex); B.box(-L, L, y1, y1 + 0.06, -R + 0.08, R - 0.08, 0x8f8b80); for (const s of [-1, 1]) { const w0 = s * R; B.box(-L, L, y1 + 1.06, y1 + 1.13, w0 - 0.04, w0 + 0.04, pale); B.box(-L, L, y1 + 0.1, y1 + 0.95, w0 - 0.012, w0 + 0.012, hex); for (let u = -L; u <= L + 0.01; u += (2 * L) / 16) B.box(u - 0.03, u + 0.03, y1, y1 + 1.08, w0 - 0.045, w0 + 0.045, pale); }
    for (const u of [0, -(half + 1.4), half + 1.4]) { B.box(u - 0.26, u + 0.26, 0, y0, -0.3, 0.3, 0xbcb8ac); B.box(u - 0.6, u + 0.6, y0 - 0.35, y0, -0.8, 0.8, 0xbcb8ac); }
    const N = 15, run = 0.62, rise = (y1 - 0.1) / N; for (const e of [-1, 1]) { const way = e, uc = e * (half + 1.42), c = [uc - 0.62, uc + 0.62]; // (down along the strip, the way the traffic beside it goes)
      for (let k = 0; k < N; k++) { const v = y1 - (k + 1) * rise, a = way * (R + k * run), b = way * (R + (k + 1) * run + 0.02); B.box(c[0], c[1], Math.max(0.05, v - 0.42), v + 0.06, Math.min(a, b), Math.max(a, b), k & 1 ? 0xb4b0a4 : 0xa9a599); }
      for (const s of [0, 1]) { const u = c[s]; for (let k = 0; k <= N; k += 3) { const v = y1 - k * rise, a = way * (R + k * run); B.box(u - 0.03, u + 0.03, v - 0.2, v + 0.98, a - 0.03, a + 0.03, pale); } B.tube([[u, y1 + 0.98, way * R, 0.035], [u, y1 - N * rise + 0.98, way * (R + N * run), 0.035]], 5, pale); B.tube([[u, y1 + 0.5, way * R, 0.025], [u, y1 - N * rise + 0.5, way * (R + N * run), 0.025]], 5, pale); }
      B.box(uc - 0.5, uc + 0.5, 0, y0 * 0.45, way * (R + 8 * run) - 0.12, way * (R + 8 * run) + 0.12, 0xbcb8ac); }
  }
  // Those between two samples: where along, which way it faces, and how far out it stands.
  const standsIn = (i0, i1) => near(i0, i1).flatMap((w) => plan(w).stands.filter(([i]) => i >= i0 && i < i1).map(([i, sd]) => ({ m: i * DS, lane: sd, off: sd * (halfAt(i) - 1.2) })));
  return { plan, standsIn, paint, solid, over, middle, partAt, lamps, dress };
}
