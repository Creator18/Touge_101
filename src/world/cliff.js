import * as THREE from 'three';
import { straw } from './coast.js';
import { Cache } from './memory.js';

// The bare rock of the roadside cliffs (design/zones/cliff.md). world.js lays the cliff out as a
// plain sloping face (section()); this builds the rock itself on it, the way real rock breaks:
// along its joints into big masses standing in front of or behind one another, with clefts
// between them, and inside a mass along its own grain. One kind a stretch of road:
//
//   columns   columnar joints (Sōunkyō, on Route 39): tall prisms, some snapped off short
//   beds      sandstone and mudstone in layers, hard ones standing proud, soft ones worn back
//   blocks    massive jointed rock (granite, andesite): few big tilted faces, stepped back upward
//
//   const cliffs = createCliffs({ … });
//   cliffs.faced(i, side)        is the face over samples i … i+1 built here? (from kb(i, side) up to TOP)
//   cliffs.build(i0, i1, side, land)     the rock whose masses start in the chunk
//   cliffs.dress(i0, i1, side)   → [{ kind: 'leaf' | 'rock', p: [x, y, z], r }]: green in the clefts, rubble at the foot
//
// All flat facets, all from hash(): the same rock from either chunk. A face never comes nearer
// the road than the foot of the cliff does. u: metres along the road; d: metres out of the plain face.

export const TOP = 9;        // the section point the rock goes up to (grass and wood above)
const BACK = -3.1;           // how far in every piece reaches, behind any cleft
const clamp = (x, a, b) => Math.min(b, Math.max(a, x));
const mix = (a, b, t) => a + (b - a) * t;
const HUES = {
  columns: [0x8c8478, 0x7f776d, 0x978d7e, 0x857a6e],
  beds: [0xa3977f, 0x948872, 0xada28a, 0x9a8d78],
  soft: [0x746b5d, 0x6b6357],
  blocks: [0x8b857b, 0x7d776e, 0x969085, 0x827a6e],
  stain: 0x8d7257, deep: 0x5d564d, turf: [0x5f7f43, 0x587840, 0x68884a], soil: 0x7a6d55,
};

export function createCliffs({ S, DS, HALF, MTN, VAL, landPt, section, hash, ch, noise, isCliff, bare, netted, inCove }) {
  const faced = (i, side) => isCliff(i, side) && isCliff(i + 1, side) && bare(i, side);
  // (beside a waterfall the foot of the face is the pool's far edge)
  const kb = (i, side) => (side === MTN && (inCove(i) || inCove(i + 1)) ? 5 : 4);
  const kindOf = (i) => { const h = hash(ch('rockKind'), S(i).st); return h < 0.34 ? 'columns' : h < 0.67 ? 'beds' : 'blocks'; };
  // How much relief at sample i: none where the bare rock ends, little under a net.
  const reliefs = new Cache();
  const relief = (i, side) => {
    const key = i * 2 + (side === VAL ? 1 : 0);
    let a = reliefs.get(key);
    if (a === undefined) { if (reliefs.size > 6000) reliefs.clear(); reliefs.set(key, a = reliefRaw(i, side)); }
    return a;
  };
  // Does a run of bare rock end within a sample of i … i+1? (the plain face stays there, under the rock)
  const last = (i, side) => relief(i, side) === 0 || relief(i + 1, side) === 0;
  const reliefRaw = (i, side) => {
    let a = 1; const k = kb(i, side), ends = (j) => !faced(j, side) || kb(j, side) !== k;
    if (ends(i) || ends(i - 1)) return 0; // (sample i is where a run starts or ends)
    for (let n = 1; n <= 3; n++) if (ends(i + n) || ends(i - 1 - n)) { a = n / 4; break; }
    return netted(i, side) ? Math.min(a, 0.14) : a;
  };

  // Ground for the pieces of one side: P(u, y, d), and the face's bottom and top at u.
  function frame(side) {
    const offAt = (sec, y, k0) => { for (let k = TOP; k > k0; k--) if (y >= sec[k - 1][1]) { const p = sec[k - 1], q = sec[k]; return mix(p[0], q[0], clamp((y - p[1]) / Math.max(0.05, q[1] - p[1]), 0, 1)); } return sec[k0][0]; };
    const seen = new Map();
    const at = (u) => { let q = seen.get(u); if (!q) { if (seen.size > 4000) seen.clear(); seen.set(u, q = at0(u)); } return q; };
    const at0 = (u) => { const i = Math.floor(u / DS + 1e-6), f = clamp(u / DS - i, 0, 1); return { i, f, A: section(i, side), B: f > 1e-4 ? section(i + 1, side) : section(i, side) }; };
    const lean = (u) => 0.11 * noise(`rockLean${side}`, Math.round(u), 26);
    const rel = (i, f) => mix(relief(i, side), relief(i + 1, side), f);
    const span = (u, k) => { const q = at(u); return [mix(q.A[k][1], q.B[k][1], q.f), mix(q.A[TOP][1], q.B[TOP][1], q.f)]; };
    // (every depth goes through here: scaled by the relief, and kept off the road)
    const P = (u, y, d, k = 4, keep = 0) => { // (keep: how far to stay behind that line, for things with a size)
      const q0 = at(u), r = rel(q0.i, q0.f);
      const q = at(u + lean(u) * (y - 6) * r * (r > 0.99 ? 1 : 0)), off = mix(offAt(q.A, y, k), offAt(q.B, y, k), q.f);
      const line = HALF + (side === VAL ? mix(S(q.i).lay, S(q.i + 1).lay, q.f) : 0) + 1.12;
      const o = Math.max(Math.min(line, off) + keep, off - d * r);
      const a = landPt(q.i, side, o, y), b = q.f > 1e-4 ? landPt(q.i + 1, side, o, y) : a;
      return [mix(a[0], b[0], q.f), y, mix(a[2], b[2], q.f)];
    };
    // The plain ground's own edge at u, at section point k: what the rock has to meet.
    const edge = (u, k) => { const q = at(u), a = landPt(q.i, side, ...q.A[k]), b = q.f > 1e-4 ? landPt(q.i + 1, side, ...q.B[k]) : a; return [mix(a[0], b[0], q.f), mix(q.A[k][1], q.B[k][1], q.f), mix(a[2], b[2], q.f)]; };
    return { P, span, edge };
  }

  // The masses: the rock between two main joints, 5–13 m along, each standing at its own depth.
  const GRID = 9;
  const joint = (n, side) => (n + (hash(ch(`joint${side}`), n) - 0.5) * 0.72) * GRID;
  function mass(n, side) {
    const h = (k) => hash(ch(`mass${side}`), n, k);
    // (in and out by turns, never two alike side by side)
    const d = (n & 1 ? 0.15 + 0.95 * h(1) : -1.5 * h(1) - 0.1);
    return { n, u0: joint(n, side), u1: joint(n + 1, side), d, step: 7 + 9 * h(2), back: 0.3 + 0.9 * h(3), h };
  }
  const lowOf = (m) => Math.min(-0.2, m.d - 1.1); // (the line the columns of a mass meet on, behind their faces)
  // The masses that start in samples i0 … i1, cut to the runs of bare rock in them.
  function* masses(i0, i1, side) {
    for (let n = Math.floor((i0 * DS) / GRID) - 2; n <= Math.ceil((i1 * DS) / GRID) + 2; n++) {
      const m = mass(n, side), first = Math.floor(m.u0 / DS);
      if (first < i0 || first >= i1) continue;
      let run = null;
      for (let i = first; i <= Math.floor(m.u1 / DS); i++) {
        const on = faced(i, side), k = kb(i, side);
        if (run && (!on || k !== run.k)) { yield { ...m, ...run, u1: i * DS }; run = null; }
        if (on && !run) run = { u0: Math.max(m.u0, i * DS), k };
      }
      if (run && m.u1 - run.u0 > 0.02) yield { ...m, ...run };
    }
  }

  // The beds of a stretch: heights of their boundaries, thick and thin.
  const bedCache = new Cache();
  function bedsOf(st, kind) {
    const key = `${st}${kind}`;
    if (!bedCache.has(key)) {
      const out = []; let y = -9;
      for (let b = 0; y < 44; b++) {
        const h = hash(ch('bed'), st, b), soft = kind === 'beds' && b % 2 === 1;
        const t = kind === 'blocks' ? 3 + 3.6 * h : soft ? 0.18 + 0.34 * h : 0.55 + 2.6 * h * h * h + 0.7 * h;
        out.push({ y, t, soft, b, d: kind === 'blocks' ? (h - 0.5) * 0.5 : soft ? -0.2 : 0.05 + 0.34 * hash(ch('bedD'), st, b), hue: Math.floor(hash(ch('bedHue'), st, b) * 4) });
        y += t;
      }
      if (bedCache.size > 60) bedCache.clear();
      bedCache.set(key, out);
    }
    return bedCache.get(key);
  }
  const dip = (u, side, kind) => (kind === 'blocks' ? 2.2 : 3.4) * noise(`dip${side}`, Math.round(u), 85) + 0.5 * noise(`dip2${side}`, Math.round(u), 19);

  const col = new THREE.Color();
  const HUE = (hex) => col.clone().setHex(hex);
  const shade = (hex, h, k) => { const c = col.clone().setHex(hex).multiplyScalar(1 + (h - 0.5) * k); return HUES.turf.includes(hex) ? straw(c) : c; };

  function build(i0, i1, side, land) {
    const { P, span, edge: rim } = frame(side);
    // where a run ends, the plain face turns in behind the rock (its edge would stand open otherwise)
    for (let i = i0; i < i1; i++) {
      if (!faced(i, side)) continue;
      const open0 = relief(i, side) === 0, open1 = relief(i + 1, side) === 0;
      if (open0 === open1) continue;
      const j = open0 ? i + 1 : i, sec = section(j, side), inn = (q) => landPt(j, side, q[0] + 3.5, q[1]), toward = landPt(open0 ? j + 3 : j - 3, side, sec[6][0] + 1, 8);
      for (let q = kb(i, side); q < TOP; q++) land.quad(landPt(j, side, ...sec[q]), landPt(j, side, ...sec[q + 1]), inn(sec[q + 1]), inn(sec[q]), HUE(HUES.deep), toward, 1);
    }
    for (const m of masses(i0, i1, side)) {
      const mid = (m.u0 + m.u1) / 2, im = Math.floor(mid / DS), kind = kindOf(im), k = m.k;
      const out = (u, y) => { const p = P(u, y, 0, k), i = Math.floor(u / DS), q = landPt(i, side, HALF - 3, y); return [p[0] + (q[0] - p[0]) * 3, y, p[2] + (q[2] - p[2]) * 3]; };
      const deep = (y) => m.d - m.back * (y > m.step ? 1 : 0); // (stepped back above)
      const face = (a, b, c, d2, color, ref) => land.quad(a, b, c, d2, color, ref, 1);
      const flat = (a, b, c, d2, color, up) => { const r = [a[0], a[1] + (up ? 200 : -200), a[2]]; land.quad(a, b, c, d2, color, r, 1); };

      {
        // behind every piece, solid rock: nothing shows through between two masses
        const lo = lowOf(m), hs = [0, 0.2, 0.42, 0.64, 0.83, 1], at = (u, f, d) => { const [p, q] = span(u, k); return P(u, mix(p, q, f), d, k); }, dark = HUE(HUES.deep);
        for (let q = 0; q + 1 < hs.length; q++) {
          const f0 = hs[q], f1 = hs[q + 1], ym = mix(...span(mid, k), (f0 + f1) / 2);
          for (let g = 0; g < 3; g++) { const a = mix(m.u0, m.u1, g / 3), b = mix(m.u0, m.u1, (g + 1) / 3); face(at(a, f0, BACK), at(b, f0, BACK), at(b, f1, BACK), at(a, f1, BACK), dark, out((a + b) / 2, ym)); }
          const w = [[m.u0, m.u0 - 1.5], [m.u1, m.u1 + 1.5]];
          for (const [u, v] of w) face(at(u, f0, lo + 0.15), at(u, f1, lo + 0.15), at(u, f1, BACK), at(u, f0, BACK), dark, P(v, ym, lo, k));
        }
      }
      if (kind === 'columns') {
        const N = Math.max(1, Math.round((m.u1 - m.u0) / 1.55)), cut = (n) => (n <= 0 ? m.u0 : n >= N ? m.u1 : mix(m.u0, m.u1, (n + (m.h(20 + n) - 0.5) * 0.55) / N));
        for (let n = 0; n < N; n++) {
          const a = cut(n), b = cut(n + 1), w = b - a, r = (q) => hash(ch(`col${side}`), m.n * 16 + n, q);
          const [y0, yt] = span((a + b) / 2, k), y1 = Math.min(yt, span(a, k)[1], span(b, k)[1]) + 0.12, snap = r(1);
          // whole; snapped off short, its stump standing in front; or its lower part gone, the rest hanging
          const ys = snap < 0.42 ? y0 + (y1 - y0) * (0.25 + 0.6 * r(2)) : snap < 0.58 ? y0 + 1.5 + 6 * r(2) : null;
          const jut = (r(3) - 0.5) * 0.5, off = 0.4 + 0.55 * r(4), dn = (y) => m.d + jut - (ys == null ? 0 : snap < 0.42 ? (y > ys ? off : 0) : (y < ys ? off : 0)) - (y > m.step + 6 ? m.back * 0.5 : 0);
          const cl = mix(0.16, 0.4, r(5)) * w, cr = mix(0.16, 0.4, r(6)) * w, tilt = (r(7) - 0.5) * 0.3;
          const lv = [y0 - 0.3, ...[0.2, 0.42, 0.64, 0.83].map((f) => mix(y0, y1, f)), y1];
          if (ys != null) lv.push(ys);
          if (m.step + 6 < y1 - 1) lv.push(m.step + 6);
          lv.sort((p, q) => p - q);
          const hue = r(8) < 0.09 ? HUES.stain : HUES.columns[Math.floor(r(9) * 4)], tone = shade(hue, r(10), 0.12);
          const kink = (y) => (hash(ch('kink'), m.n * 16 + n, Math.round(y * 4)) - 0.5) * 0.22; // (cross joints: each length sits a little off the next)
          const lo = lowOf(m), ring = (y, d0, d = d0 + kink(y)) => [P(a - 0.06, y, lo, k), P(a + cl, y, d + tilt, k), P(b - cr, y, d - tilt, k), P(b + 0.06, y, lo, k)];
          let prev = null;
          for (let q = 0; q + 1 < lv.length; q++) {
            const ya = lv[q], yb = lv[q + 1];
            if (yb - ya < 0.05) continue;
            const d = dn((ya + yb) / 2), A = ring(ya, d), B = ring(yb, d), ref = out((a + b) / 2, (ya + yb) / 2);
            const under = ys != null && snap >= 0.42 && yb <= ys + 0.01, tc = under ? shade(HUES.deep, r(11), 0.1) : tone;
            for (let e = 0; e < 3; e++) face(A[e], A[e + 1], B[e + 1], B[e], tc, ref);
            if (prev && Math.abs(prev.d - d) > 0.02) flat(prev.B[1], prev.B[2], A[2], A[1], prev.d > d ? shade(r(12) < 0.5 ? HUES.turf[n % 3] : HUES.columns[2], r(13), 0.1) : HUE(HUES.deep), prev.d > d);
            prev = { d, B };
          }
          cap(a, b, y0, y1, dn(y0 + 0.1), dn(y1 - 0.1), r(14), n);
        }
      } else if (kind === 'beds') {
        // Long layers, one after another: each runs right through the mass, bending facet by
        // facet, and only here and there is a length of it broken off.
        const L = m.u1 - m.u0, N = Math.max(1, Math.round(L / 1.9));
        for (const bed of bedsOf(S(im).st, kind)) {
          const r = (n, q) => hash(ch(`bedv${side}`), m.n * 64 + bed.b, n * 8 + q);
          const edge = (u) => { const [lo, hi] = span(u, k), y = bed.y + dip(u, side, kind); return [clamp(y, lo, hi), clamp(y + bed.t, lo, hi)]; };
          const slope = bed.soft ? 0 : Math.min(0.5, bed.t * 0.16) * (0.4 + r(0, 7)); // (worn back towards its top)
          const breaks = (n) => n > 0 && n < N && !bed.soft && r(n, 1) < 0.24;
          let step = (r(0, 6) - 0.5) * 0.3, last = null;
          for (let n = 0; n < N; n++) {
            const cut = (q) => (q <= 0 ? m.u0 : q >= N ? m.u1 : mix(m.u0, m.u1, (q + (r(q, 0) - 0.5) * 0.7) / N)), a = cut(n), b = cut(n + 1);
            if (breaks(n)) step = (r(n, 2) - 0.62) * 0.95;
            const [al, ah] = edge(a), [bl, bh] = edge(b);
            if (ah - al < 0.03 && bh - bl < 0.03) { last = null; continue; }
            const ym = (al + ah + bl + bh) / 4, base = deep(ym) + bed.d + step, jt = (q, w) => (r(q, w) - 0.5) * (bed.soft ? 0.12 : 0.34);
            const dA = base + jt(n, 3), dB = base + jt(n + 1, 3), dC = base - slope + jt(n + 1, 4), dD = base - slope + jt(n, 4);
            const A = P(a, al, dA, k), B = P(b, bl, dB, k), C = P(b, bh, dC, k), D = P(a, ah, dD, k);
            const A2 = P(a, al, BACK, k), B2 = P(b, bl, BACK, k), C2 = P(b, bh, BACK, k), D2 = P(a, ah, BACK, k);
            const tone = shade(bed.soft ? HUES.soft[bed.hue % 2] : HUES.beds[bed.hue], r(n, 5), bed.soft ? 0.05 : 0.07), ref = out((a + b) / 2, ym);
            if (bed.t > 1.15 && Math.min(ah - al, bh - bl) > 0.8) { // a thick bed's face is worn into more facets
              const mid = (q, u, lo, hi, whole) => { const t = whole ? 0.5 : 0.3 + 0.4 * r(q, 5); return P(u, mix(lo, hi, t), base - slope * t + mix(jt(q, 3), jt(q, 4), t) + (whole ? 0 : 0.08 + 0.34 * r(q, 2)), k); };
              const G = mid(n, a, al, ah, n === 0 || breaks(n)), H = mid(n + 1, b, bl, bh, n === N - 1 || breaks(n + 1)), t2 = shade(HUES.beds[bed.hue], r(n, 4), 0.07);
              if (n & 1) { face(A, B, H, G, tone, ref); face(H, C, D, G, t2, ref); } else { face(B, H, G, A, tone, ref); face(G, H, C, D, t2, ref); }
            } else if ((n + bed.b) & 1) face(A, B, C, D, tone, ref); else face(B, C, D, A, tone, ref);
            flat(D, C, C2, D2, bed.soft ? HUE(HUES.soft[0]) : shade(step < -0.25 || r(0, 5) < 0.22 ? HUES.turf[bed.b % 3] : HUES.beds[2], r(n, 5), 0.1), true);
            if (!bed.soft) flat(A, B, B2, A2, HUE(HUES.deep), false);
            const st = tone.clone().multiplyScalar(0.94);
            if (n === 0 || last !== step) face(A, D, D2, A2, st, P(a - 1.5, (al + ah) / 2, base, k));
            if (last !== null && last !== step) { const q = deep(ym) + bed.d + last; face(P(a, al, q + jt(n, 3), k), P(a, ah, q - slope + jt(n, 4), k), D2, A2, st, P(a + 1.5, (al + ah) / 2, q, k)); }
            if (n === N - 1) face(B, C, C2, B2, st, P(b + 1.5, (bl + bh) / 2, base, k));
            last = step;
          }
        }
        caps();
      } else {
        const beds = bedsOf(S(im).st, kind), W = 4.6, up = (m.h(60) - 0.5) * 4.4, tip = (m.h(61) - 0.5) * 0.34; // (no course runs on from one mass into the next, and each tips its own way)
        const [ya0] = span(m.u0, k), [yb0] = span(m.u1, k);
        for (const bed of beds) {
          const N = Math.max(1, Math.round((m.u1 - m.u0) / (W * (0.75 + 0.5 * m.h(40 + bed.b)))));
          const r = (n, q) => hash(ch(`blk${side}`), m.n * 32 + bed.b, n * 16 + q);
          const cut = (n) => (n <= 0 ? m.u0 : n >= N ? m.u1 : mix(m.u0, m.u1, (n + (r(n, 0) - 0.5) * 0.6) / N));
          for (let n = 0; n < N; n++) {
            const a = cut(n), b = cut(n + 1), edge = (u) => { const [lo, hi] = span(u, k), y = bed.y + up + tip * (u - mid) + dip(u, side, kind); return [clamp(y, lo, hi), clamp(y + bed.t, lo, hi)]; };
            const [al, ah] = edge(a), [bl, bh] = edge(b);
            if (ah - al < 0.04 && bh - bl < 0.04) continue;
            const ym = (al + ah + bl + bh) / 4, d = deep(ym) + bed.d + (r(n, 1) - 0.5) * 0.75;
            const j = (q) => (r(n, q) - 0.5) * 0.55, chip = 0.1 + 0.4 * r(n, 6);
            const A = P(a, al, d + j(2), k), B = P(b, bl, d + j(3), k), C = P(b, bh, d + j(4) - chip, k), D = P(a, ah, d + j(5) - chip, k);
            const A2 = P(a, al, BACK, k), B2 = P(b, bl, BACK, k), C2 = P(b, bh, BACK, k), D2 = P(a, ah, BACK, k);
            const hue = r(n, 7) < 0.07 ? HUES.stain : HUES.blocks[Math.floor(r(n, 8) * 4)];
            const tone = shade(hue, r(n, 9), 0.1), ref = out((a + b) / 2, ym);
            // the face, broken into facets round a point standing out of it (or in)
            const M = P(mix(a, b, 0.25 + 0.5 * r(n, 10)), mix((al + bl) / 2, (ah + bh) / 2, 0.25 + 0.5 * r(n, 13)), d - chip / 2 + (r(n, 14) - 0.3) * 0.8, k), V = [A, B, C, D];
            for (let e = 0; e < 4; e++) land.tri(V[e], V[(e + 1) % 4], M, shade(hue, r(n, 9) * 0.7 + 0.3 * ((r(n, 15) * 7 + e * 0.37) % 1), 0.12), ref, 1);
            const ledge = shade(r(n, 11) < 0.55 ? HUES.turf[(n + bed.b) % 3] : HUES.blocks[2], r(n, 12), 0.1);
            flat(D, C, C2, D2, ledge, true);
            flat(A, B, B2, A2, HUE(HUES.deep), false);
            // its two sides, seen where the next one stands further back
            const sa = P(a - 1.5, (al + ah) / 2, d, k), sb = P(b + 1.5, (bl + bh) / 2, d, k), st = tone.clone().multiplyScalar(0.94);
            face(A, D, D2, A2, st, sa); face(B, C, C2, B2, st, sb);
          }
        }
        caps();
      }
      function caps() {
        const n = Math.max(1, Math.round((m.u1 - m.u0) / 2.4));
        for (let q = 0; q < n; q++) { const a = mix(m.u0, m.u1, q / n), b = mix(m.u0, m.u1, (q + 1) / n), [y0, y1] = span((a + b) / 2, k); cap(a, b, y0, y1, deep(y0), deep(y1), m.h(70 + q), q); }
      }

      // The foot: a strip of rubble and weeds from the gutter to the rock where it stands back.
      // The top: turf coming forward over the rock's edge.
      function cap(a, b, y0, y1, d0, d1, h, n) {
        for (let u = a; u < b - 0.01;) { // (cut where the ground's own edge bends, so the two always meet)
          const v = Math.min(b, (Math.floor(u / DS + 1e-4) + 1) * DS);
          piece(u, v, y1, d0, d1, h, n);
          u = v;
        }
      }
      function piece(a, b, y1, d0, d1, h, n) {
        const [a0, a1] = span(a, k), [b0, b1] = span(b, k);
        { const up = (u) => 0.8 + 0.45 * noise(`foot${side}`, Math.round(u * 4), 9); land.quad(rim(a, k), rim(b, k), P(b, b0 + up(b), -2.7, k), P(a, a0 + up(a), -2.7, k), shade(h < 0.55 ? HUES.turf[n % 3] : HUES.soil, h, 0.14)); }
        const lip = Math.max(0.15, d1 + 0.12), drop = h > 0.72 ? 0.5 + 2.6 * (h - 0.72) : 0.12 + 0.3 * h, ref = out((a + b) / 2, y1 + 3), T = shade([0x506b38, 0x4a6434, 0x57733d][n % 3], h, 0.14); // (darker than the ledges: the wood's shade)
        const A = rim(a, TOP), B = rim(b, TOP), C = P(b, b1 - 0.05, lip, k), D = P(a, a1 - 0.05, lip, k), E = P((a + b) / 2, (a1 + b1) / 2 - drop, lip + 0.12, k);
        land.quad(A, B, C, D, T); land.tri(D, C, E, T, ref, 1);
        if (kind === 'columns' && Math.max(a1, b1) > y1) face(P(a, Math.min(a1, y1) - 0.3, lip - 0.06, k), P(b, Math.min(b1, y1) - 0.3, lip - 0.06, k), C, D, shade(HUES.columns[n % 4], h, 0.12), ref); // (down to the columns' tops, where the edge climbs)
        flat(P(a, a1, lip, k), P(b, b1, lip, k), P(b, b1, BACK, k), P(a, a1, BACK, k), HUE(HUES.deep), false); // (and under it: rock, not sky)
        face(P(a, a1 - 2.6, BACK, k), P(b, b1 - 2.6, BACK, k), P(b, b1, BACK, k), P(a, a1, BACK, k), HUE(HUES.deep), ref); // (and behind it, where the rock's own tops fall short of the edge)
      }
    }
  }

  // Green in the clefts and on the steps, in clumps, some clefts bare; rubble where the foot stands back.
  function dress(i0, i1, side) {
    const { P, span } = frame(side), list = [];
    for (const m of masses(i0, i1, side)) {
      const r = (q) => m.h(100 + q), k = m.k, net = netted(Math.floor((m.u0 + m.u1) / 2 / DS), side), p = mass(m.n - 1, side), low = Math.min(m.d, p.d);
      const [y0, y1] = span(m.u0, k);
      if (!net && r(0) < 0.6) { // the cleft at its near joint
        const y = mix(y0 + 2, y1 - 2, r(1)), big = 0.5 + 0.7 * r(2), n = 3 + Math.floor(r(3) * 4);
        for (let q = 0; q < n; q++) list.push({ kind: 'leaf', p: P(m.u0 + (r(10 + q) - 0.5) * 1.5 * big + 0.02, clamp(y - q * 0.5 * big, y0 + 0.4, y1), low + 0.25 + 0.3 * r(20 + q), k, 2.1 * big), r: big * (1 - 0.55 * (q / n)) * (0.8 + 0.4 * r(30 + q)), h: r(40 + q) });
      }
      if (!net && r(4) < 0.45 && m.step < y1 - 1) { // along the step
        const n = 2 + Math.floor(r(5) * 3), u = mix(m.u0 + 0.8, m.u1 - 0.8, r(6));
        for (let q = 0; q < n; q++) list.push({ kind: 'leaf', p: P(clamp(u + (q - n / 2) * 0.8, m.u0, m.u1), m.step + 0.25, m.d - 0.2, k, 1), r: 0.35 + 0.4 * r(50 + q), h: r(60 + q) });
      }
      if (m.d < -0.35 && k === 4 && !net) { // fallen rock, one or two big and the rest small, close together
        const n = 3 + Math.floor(r(11) * 5), u = mix(m.u0 + 1, m.u1 - 1, r(12));
        for (let q = 0; q < n; q++) { const s = q === 0 ? 0.45 + 0.4 * r(13) : 0.14 + 0.22 * r(110 + q); list.push({ kind: 'rock', p: P(clamp(u + (r(120 + q) - 0.5) * 3.4, m.u0 + 0.3, m.u1 - 0.3), y0 + 0.2 + s * 0.35, Math.min(m.d + 0.2 + s * 0.4, -s * 1.3), k, s * 1.3), r: s, h: r(130 + q) }); }
      }
    }
    return list;
  }
  return { faced, last, kb, build, dress, kindOf };
}
