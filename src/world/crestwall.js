import * as THREE from 'three';

// What stands beside a crest where a car could fly over the ordinary barrier (jumps.js says where, and how high; design/world/172-jumps.md).
//
//   slats   Japan's open side: the snow fence of the north (bōsetsusaku): zinc boards, tilted, between steel posts every 4 m, on the guardrail's own line
//   rocks   Japan's hill side: a rockfall fence (rakuseki bōgosaku): a low concrete wall, posts in it, steel ropes and netting between them
//   logs    a forest track: a crib of logs behind upright ones
//   stone   England: the high wall of an estate, coursed stone with a coping of flat stones
//
//   const crest = createCrestWalls({ … });
//   crest.build(i0, i1, K, { net })     draws the walls of samples i0 to i1 into the roadside kit; net: { pos, uv, color } for the netting
//   crest.signs(i0, i1, addSign, K)     the warning before each crest, on the driver's left, both ways
// All of it stands on the road's own height and follows it (each corner lifted by itself). From hash() only: the same from either chunk.

const ZINC = [0xb9c0c3, 0xaeb6ba, 0xc3c9cb], STEEL = 0x8f989c, BROWN = 0x6b5140, CONC = [0xa9a69a, 0xb1aea2, 0xa09d91], LOG = [0x8a6a48, 0x7c5d3f, 0x967552, 0x82644a], END = 0xc09a68;
const STONE = { cots: [0xc2ad80, 0xb8a276, 0xcbb78b, 0xad9870, 0xbfa77a], grit: [0x8d8778, 0x827c6e, 0x989181, 0x777163, 0x8a8068], lime: [0xb4b0a3, 0xa8a497, 0xbfbbad, 0x9d998d, 0xb0ab9b], sand: [0xa58a62, 0x997f59, 0xb0966c, 0x8f7652, 0xa28a68], flint: [0xb0aca2, 0xa39e94, 0xbab6ab, 0x98938a, 0xaca596] };
const mix = (a, b, t) => a + (b - a) * t;

export function createCrestWalls({ S, HALF, VAL, MTN, jumps, limit, pt, eng, regionW, hash, ch, toon, canvasSign, tunnelNear, heightAt, MESH, hellas = null }) {
  const kindOf = (i, side) => (eng(i) > 0.5 ? 'stone' : regionW(i, 'forest') > 0.5 ? 'logs' : side === VAL ? 'slats' : 'rocks');
  const at = (i, side) => jumps.wall(i, side); // m, or 0
  const shade = (hex, k) => { const c = new THREE.Color(hex).multiplyScalar(k); return c.getHex(); };
  // A run's end comes down in two steps: how high the wall is over the piece i → i+1.
  function high(i, side) { const h = at(i, side); if (!h || !at(i + 1, side)) return 0; const near = (n) => !at(i - n, side) || !at(i + 1 + n, side); return near(1) ? h * 0.62 : near(2) ? h * 0.8 : h; }
  const line = (i, side, o) => { const p = pt(i, side * (limit(i, side) + o), 0), h = S(i).h; return { p: [p[0], 0, p[2]], n: [-Math.cos(h) * side, Math.sin(h) * side] }; }; // (n: toward the road)

  function build(i0, i1, K, { net }) {
    for (const side of [VAL, MTN]) for (let i = i0; i < i1; i++) {
      const h = high(i, side); if (!h) continue; const kind = kindOf(i, side), r = (n) => hash(ch('crestWall'), i * 2 + (side > 0 ? 1 : 0), n), first = !high(i - 1, side), last = !high(i + 1, side);
      const O = { slats: 0.36, rocks: 0.34, logs: 0.24, stone: 0.3 }[kind], a = line(i, side, O), b = line(i + 1, side, O), left = (b.p[0] - a.p[0]) * a.n[1] - (b.p[2] - a.p[2]) * a.n[0] > 0;
      // a point: t along the piece, y up, o toward the road; and a quad that faces the road (out) or away (back)
      const P = (t, y, o) => [mix(a.p[0] + a.n[0] * o, b.p[0] + b.n[0] * o, t), y, mix(a.p[2] + a.n[1] * o, b.p[2] + b.n[1] * o, t)];
      const front = (p, q, s, t, hex, k = 1) => (left ? K.quad(p, q, s, t, hex, k) : K.quad(q, p, t, s, hex, k)), back = (p, q, s, t, hex, k = 1) => (left ? K.quad(q, p, t, s, hex, k) : K.quad(p, q, s, t, hex, k));
      const slab = (t0, t1, y0, y1, z0, z1, hex, { tilt = 0, ends = false } = {}) => { // z1: its face to the road; tilt: its top leans back
        front(P(t0, y0, z1), P(t1, y0, z1), P(t1, y1, z1 - tilt), P(t0, y1, z1 - tilt), hex); back(P(t0, y0, z0), P(t1, y0, z0), P(t1, y1, z0 - tilt), P(t0, y1, z0 - tilt), hex, 0.8);
        front(P(t0, y1, z1 - tilt), P(t1, y1, z1 - tilt), P(t1, y1, z0 - tilt), P(t0, y1, z0 - tilt), hex, 1.08); front(P(t0, y0, z0), P(t1, y0, z0), P(t1, y0, z1), P(t0, y0, z1), hex, 0.7);
        if (ends) for (const [t, on] of [[t0, true], [t1, false]]) { const f = on ? back : front; f(P(t, y0, z1), P(t, y0, z0), P(t, y1, z0 - tilt), P(t, y1, z1 - tilt), hex, 0.9); }
      };
      const post = (t, w, d, y, hex) => slab(t - w / 4, t + w / 4, -0.5, y, -d / 2, d / 2, hex, { ends: true });
      if (kind === 'slats') {
        const n = Math.max(3, Math.round((h - 0.35) / 0.42)), step = (h - 0.35) / n;
        for (let q = 0; q < n; q++) { const y = 0.38 + q * step, z = ZINC[Math.floor(hash(ch('slat'), i >> 1, q * 2 + side) * 2.99)]; slab(0, 1, y, y + step * 0.72, -0.02, 0.02, z, { tilt: 0.09 }); }
        if (i % 2 === 0 || first) post(0, 0.15, 0.17, h + 0.12, STEEL); if (last) post(1, 0.15, 0.17, h + 0.12, STEEL);
        if (i % 2 === 0) front(P(-0.03, h - 0.2, -0.1), P(0.03, h - 0.2, -0.1), P(0.03, -0.4, -1.05), P(-0.03, -0.4, -1.05), STEEL, 0.75), back(P(-0.03, h - 0.2, -0.1), P(0.03, h - 0.2, -0.1), P(0.03, -0.4, -1.05), P(-0.03, -0.4, -1.05), STEEL, 0.75); // (its stay)
      } else if (kind === 'rocks') {
        const base = 0.72, c = CONC[Math.floor(hash(ch('crestConc'), i >> 2, side) * 2.99)]; slab(0, 1, -0.5, base, -0.2, 0.17, c, { tilt: 0.05, ends: first || last });
        if (i % 4 === 0) front(P(0, 0, 0.175), P(0.012, 0, 0.175), P(0.012, base, 0.125), P(0, base, 0.125), shade(c, 0.6)); // (a joint)
        if (r(1) < 0.4) { const u = 0.2 + 0.5 * r(2), w = 0.05 + 0.07 * r(3), l = 0.3 + 0.35 * r(4); front(P(u, base - l, 0.134 + l * 0.07), P(u + w * 0.6, base - l * 0.9, 0.134 + l * 0.065), P(u + w, base, 0.13), P(u - w * 0.2, base, 0.13), shade(c, 0.8)); } // (a stain down from the top)
        const n = Math.max(4, Math.round((h - base) / 0.3)); for (let q = 1; q <= n; q++) { const y = mix(base, h, q / n) - 0.04; slab(0, 1, y - 0.018, y + 0.018, 0.045, 0.075, q === n ? STEEL : 0x9aa1a3); }
        const A = P(0, base, 0.04), B = P(1, base, 0.04), C = P(1, h - 0.03, 0.04), D = P(0, h - 0.03, 0.04), u = (k, y) => [((i + k) * 2) / MESH, y / MESH]; net.pos.push(...A, ...B, ...C, ...A, ...C, ...D); net.uv.push(...u(0, base), ...u(1, base), ...u(1, h), ...u(0, base), ...u(1, h), ...u(0, h)); for (let q = 0; q < 6; q++) net.color.push(0.62, 0.64, 0.65);
        if (i % 2 === 0 || first) post(0, 0.14, 0.18, h + 0.05, BROWN); if (last) post(1, 0.14, 0.18, h + 0.05, BROWN);
      } else if (kind === 'logs') {
        const n = Math.max(5, Math.round(h / 0.27)), R = h / n / 2; // (each log 4 m long, laid like bricks)
        for (let q = 0; q < n; q++) {
          const y = R + q * 2 * R, k = Math.floor((i + (q & 1)) / 2), c = shade(LOG[Math.floor(hash(ch('log'), k, q * 2 + (side > 0 ? 1 : 0)) * 3.99)], 0.93 + 0.14 * hash(ch('logT'), k, q)), cut = (i + (q & 1)) % 2 === 0, e = cut ? 0.012 : 0, z = 0.02 * (hash(ch('logZ'), k, q) - 0.5), s = [[-1, 0], [-0.62, 0.8], [0.35, 0.95], [1, 0.1]];
          for (let m = 0; m < 3; m++) { const [y0, o0] = s[m], [y1, o1] = s[m + 1]; front(P(e, y + y0 * R, o0 * R + z), P(1, y + y0 * R, o0 * R + z), P(1, y + y1 * R, o1 * R + z), P(e, y + y1 * R, o1 * R + z), c, [0.78, 1, 1.12][m]); }
          if (first) back(P(0, y - R, 0.9 * R), P(0, y - R, -0.9 * R), P(0, y + R, -0.9 * R), P(0, y + R, 0.9 * R), END); if (last) front(P(1, y - R, 0.9 * R), P(1, y - R, -0.9 * R), P(1, y + R, -0.9 * R), P(1, y + R, 0.9 * R), END);
        }
        back(P(0, -0.4, -0.12), P(1, -0.4, -0.12), P(1, h, -0.12), P(0, h, -0.12), LOG[1], 0.8); front(P(0, h, 0), P(1, h, 0), P(1, h, -0.12), P(0, h, -0.12), LOG[2]); front(P(0, -0.45, 0.02), P(1, -0.45, 0.02), P(1, 0.02, 0.02), P(0, 0.02, 0.02), LOG[1], 0.6);
        if (i % 2 === 0 || first) { const p = P(0, 0, R * 1.0 + 0.11); K.tube([[p[0], -0.5, p[2], 0.115], [p[0], h + 0.16, p[2], 0.105], [p[0], h + 0.2, p[2], 0.07]], 7, (q) => (q ? END : LOG[Math.floor(r(9) * 3.99)])); }
      } else {
        const L = regionW(i, 'moor') > 0.5 ? STONE.grit : regionW(i, 'downs') > 0.5 ? STONE.flint : regionW(i, 'gorge') > 0.5 ? STONE.lime : regionW(i, 'holloway') > 0.5 ? STONE.sand : STONE.cots, drift = 0.94 + 0.12 * hash(ch('crestTone'), i >> 3, side), body = shade(L[1], 0.66 * drift), top = h - 0.13;
        front(P(0, -0.5, 0.16), P(1, -0.5, 0.16), P(1, top, 0.1), P(0, top, 0.1), body); back(P(0, -0.5, -0.26), P(1, -0.5, -0.26), P(1, top, -0.18), P(0, top, -0.18), L[3], 0.8 * drift); // (the bed behind the stones, so no gap shows through)
        if (first || last) { const t = first ? 0 : 1, f = first ? back : front; f(P(t, -0.5, 0.17), P(t, -0.5, -0.26), P(t, top, -0.18), P(t, top, 0.12), L[0], drift); }
        let y = -0.06, q = 0; while (y < top - 0.12) { // courses, thinner toward the top; a joint never over a joint
          const c = Math.min(top - y, (0.34 - 0.16 * (y / h)) * (0.85 + 0.3 * hash(ch('course'), Math.floor(i / 24), q))), m = 2 + Math.floor(3 * r(20 + q)), X = [0]; for (let k = 1; k < m; k++) X.push((k + 0.6 * (r(40 + q * 5 + k) - 0.5)) / m); X.push(1); const o = (v) => 0.16 - 0.06 * ((v + 0.5) / (top + 0.5));
          for (let k = 0; k < m; k++) { const z = 0.012 + 0.03 * r(90 + q * 5 + k), hex = shade(L[Math.floor(r(150 + q * 5 + k) * 4.99)], drift * (0.92 + 0.16 * r(210 + q * 5 + k))), g = 0.008; front(P(X[k] + g, y + 0.014, o(y) + z), P(X[k + 1] - g, y + 0.014, o(y) + z), P(X[k + 1] - g, y + c - 0.012, o(y + c) + z), P(X[k] + g, y + c - 0.012, o(y + c) + z), hex); }
          y += c; q++;
        }
        const n = 3; for (let k = 0; k < n; k++) slab(k / n + 0.006, (k + 1) / n - 0.006, top - 0.005, h + 0.03 * r(300 + k), -0.25, 0.19, shade(L[2], drift * (0.96 + 0.12 * r(310 + k)))); // coping
      }
    }
  }

  // ---- signs ---- the bumpy road's: Japan's yellow diamond, England's red triangle
  let jp = null, gb = null; const F = '900 20px "Helvetica Neue", Arial, sans-serif';
  const bumps = (g, x, y, w, h) => { g.beginPath(); g.moveTo(x - w, y); g.lineTo(x - w * 0.86, y); g.bezierCurveTo(x - w * 0.6, y - h * 1.35, x - w * 0.4, y - h * 1.35, x - w * 0.06, y - h * 0.25); g.lineTo(x + w * 0.06, y - h * 0.25); g.bezierCurveTo(x + w * 0.4, y - h * 1.35, x + w * 0.6, y - h * 1.35, x + w * 0.86, y); g.lineTo(x + w, y); g.lineTo(x + w, y + h * 0.3); g.lineTo(x - w, y + h * 0.3); g.closePath(); g.fill(); };
  const mats = () => {
    jp ??= toon({ alphaTest: 0.5, map: canvasSign((g, w) => { const m = w / 2; g.clearRect(0, 0, w, w); const D = (r, c) => { g.fillStyle = c; g.beginPath(); g.moveTo(m, m - r); g.lineTo(m + r, m); g.lineTo(m, m + r); g.lineTo(m - r, m); g.closePath(); g.fill(); }; D(m - 1, '#17181a'); D(m - 5, '#f6bd1d'); D(m - 13, '#17181a'); D(m - 18, '#f6bd1d'); g.fillStyle = '#17181a'; bumps(g, m, m + 14, m * 0.46, m * 0.3); }, 256, 256) });
    gb ??= toon({ alphaTest: 0.5, map: canvasSign((g, w) => { const T = (r, c) => { g.fillStyle = c; g.strokeStyle = c; g.lineJoin = 'round'; g.lineWidth = 18; g.beginPath(); const x = w / 2, y = w * 0.6; for (let k = 0; k < 3; k++) { const a = -Math.PI / 2 + (k * 2 * Math.PI) / 3; g[k ? 'lineTo' : 'moveTo'](x + Math.cos(a) * r, y + Math.sin(a) * r); } g.closePath(); g.fill(); g.stroke(); }; g.clearRect(0, 0, w, w); T(w * 0.5, '#d2232a'); T(w * 0.33, '#f7f5ee'); g.fillStyle = '#17181a'; bumps(g, w / 2, w * 0.7, w * 0.2, w * 0.17); }, 256, 256) });
  };
  function signs(i0, i1, addSign, K) {
    for (const j of jumps.marks(i0 - 60, i1 + 60)) for (const dir of [1, -1]) {
      const i = j.i - dir * Math.round((j.half + 34) / 2); if (i < i0 || i >= i1) continue; if (tunnelNear(i, 4)) continue; mats();
      const side = dir > 0 ? VAL : MTN, en = eng(i) > 0.5, off = limit(i, side) + 0.75, y0 = Math.min(0, heightAt(i, side, off)), [x, , z] = pt(i, side * off, 0), yaw = S(i).h + (dir > 0 ? Math.PI : 0), y = 2.35;
      K.at(x, z, () => K.tube([[x, y0 - 0.3, z, 0.038], [x, y + 0.42, z, 0.038], [x, y + 0.44, z, 0.02]], 6, en ? 0x8d9290 : 0xd8d9d6));
      const d = 0.05, w = en ? 0.95 : 0.9; addSign(hellas?.on(i) > 0.5 ? hellas.tri('bumps') : en ? gb : jp, w, w, x + Math.sin(yaw) * d, y, z + Math.cos(yaw) * d, yaw); K.at(x, z, () => { const f = K.frame(x + Math.sin(yaw) * 0.043, y, z + Math.cos(yaw) * 0.043, yaw), g = 0.43; if (en) { const q = [[0, 0.4], [0.4, -0.29], [-0.4, -0.29]]; K.quad(f(...q[0], 0), f(...q[1], 0), f(...q[2], 0), f(...q[2], 0), 0x9a9fa0); } else K.quad(f(0, g, 0), f(g, 0, 0), f(0, -g, 0), f(-g, 0, 0), 0x9a9fa0); }); // (its grey back)
    }
  }
  return { build, signs, kindOf, high };
}
