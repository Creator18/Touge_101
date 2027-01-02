import * as THREE from 'three';
import { way } from './fork.js';
import { greekSigns, greekCrossing, DIRT } from './greekroads.js';
import { frenchSigns, frenchCrossing } from './frenchroads.js';

// Four-way crossroads (item 170; design/world/170-crossroads.md): two roads crossing at a right angle in a hollow between two pairs of tunnels. Where
// they lie, and which arms are the road: world.js makePath (layCross). Here is what is drawn there and what is hit.
//
//   the junction   its own piece of asphalt with four rounded corners; the arms' own asphalt and lines (asphalt.js, paint.js) run up to it
//   the lines      Japan: stop lines, zebras, the edge line carried round each corner; England: the lesser road gives way
//   the ground     the two plots between the arms (ahead and behind); the ones at the sides are the ordinary land's
//
//   const crossroads = createCrossroads({ … });
//   crossroads.build(i0, i1, { land, road, roadIn, under })   everything flat between samples i0 and i1
//   crossroads.dress(i0, i1, { … }), dressEnglish(i0, i1, { … })   what stands there: Japan (signals, signs, a shop, a farmhouse, …) and England
//   crossroads.light(f, w)                                     what the signals show the road w: 0 green, 1 amber, 2 red (the same for everyone)
//   crossroads.pen(h, x, z), hit(h, …), solids(f, i)           how far past the tarmac's edge (m; under 0: on it); what stops a car there
// Its own metres: u toward the sea and v along the road, from the middle of the junction (the crossing lies square to the coast's line).

const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x)), mix = (a, b, t) => a + (b - a) * t;
const Y = 0.02, ON = 0.028, SQ = Math.SQRT2;
const GRASS = [0x66803f, 0x5d7739, 0x718a47, 0x587136];

export function createCrossroads({ S, path, DS, HALF, TW, VAL, MTN, J, R, ptA, ptB, asphalt, asphaltB, paintB, noise, hash, ch, eng, greek = () => 0, azur = () => 0, toon, canvasSign, nameOf }) {
  const C = (hex, k = 1) => new THREE.Color(hex).multiplyScalar(k), pick = (L, r) => L[Math.floor(r * 0.9999 * L.length)], key = ch('crossroad');
  const near = (i0, i1) => path.forks.filter((f) => f.x && f.e >= i0 && f.F <= i1), PT = [ptA, ptB], CC = (HALF + R) * SQ; // (a corner's middle, from the junction's)
  const mid = (f) => f.line[f.X - f.F], arm = (f, w, i) => f.arms[w][i - f.F], P = (f, u, v, y) => { const m = mid(f); return [m.x + u, y, m.z + v]; };
  const major = (f) => (hash(key, f.X, 1) < 0.5 ? 0 : 1), isMajor = (f, w, ahead) => (w === (ahead ? 1 : 0)) === (major(f) === 0); // (the road that goes from the mountain behind to the sea ahead, or the other)

  // Past the tarmac's edge (m), and which way back on to it.
  const out = { pen: 0, nx: 0, nz: 0 };
  function off(f, h, x, z) {
    const m = mid(f), u = x - m.x, v = z - m.z, side = Math.abs(u) > Math.abs(v), p = side ? Math.abs(u) : Math.abs(v), q = side ? Math.abs(v) : Math.abs(u);
    if (p <= CC && q <= CC - p) { const cu = side ? Math.sign(u) * CC : 0, cv = side ? 0 : (Math.sign(v) || 1) * CC, l = Math.hypot(u - cu, v - cv) || 1; out.pen = R - l; out.nx = (u - cu) / l; out.nz = (v - cv) / l; return out; }
    const s = Math.sign(h.d) || 1; out.pen = Math.abs(h.d) - HALF; out.nx = -s * h.lx; out.nz = -s * h.lz; return out;
  }
  // Japan: the shop stands on one plot (ahead 1, behind -1), its yard open to both roads: a car can cut through between LANE metres from the middle.
  const fr = (f) => azur(f.X) > 0.5, gr = (f) => fr(f) || greek(f.X) > 0.5, shopSide = (f) => (gr(f) ? 1 : hash(key, f.X * 7 + 1, 300) < 0.5 ? 1 : -1), LANE = [25, 31.4];
  const yard = (f, x, z) => { if (eng(f.X) > 0.5 && !gr(f)) return 9; const m = mid(f), u = x - m.x, v = (z - m.z) * shopSide(f); return Math.abs(u) > 30 || v < 12 || v > 44 ? 9 : Math.max(LANE[0] - v, v - LANE[1]); }; // (under 0: in it)
  const pen = (h, x, z) => { const p = off(h.f, h, x, z).pen; return p > 0 && inner(h) && yard(h.f, x, z) < 0 ? -0.01 : p; }, BAR = 0.85; // (what stops a car stands this far off it)
  const inner = (h) => { const s = Math.sign(h.d) || 1; return s === (h.arm ? MTN : VAL); }; // (what stops a car stands this far off it)
  function hit(h, x, z, boxes, shut) {
    const f = h.f, back = h.i < f.X, w = h.arm, far = Math.abs(h.i + h.u - f.X) - 8;
    if (shut && w !== (back ? f.tookB : f.took) && far > 0 && far < 3) { const p = arm(f, w, h.i), s = back ? 1 : -1; return { nx: Math.sin(p.h) * s, nz: Math.cos(p.h) * s, pen: far * DS, rock: false, kind: 'rail' }; }
    const o = off(f, h, x, z); if (!(o.pen > BAR)) return null;
    if (inner(h)) { const y = yard(f, x, z) + 0.9; if (y <= 0) return null; if (y < Math.min(o.pen - BAR, 4)) { const m = mid(f), e = shopSide(f), v = (z - m.z) * e; return { nx: 0, nz: e * (v < (LANE[0] + LANE[1]) / 2 ? -1 : 1), pen: y, rock: false, kind: 'rail' }; } }
    return { nx: o.nx, nz: o.nz, pen: o.pen - BAR, rock: false, kind: eng(h.i) > 0.5 ? 'stone' : 'rail' };
  }
  const solids = () => null;

  // ---- flat things ----
  // Half the width of the plot between the arms, v m from the junction's middle (null: none there yet).
  const plot = (f, i) => { const v = Math.abs(i - f.X) * DS; if (v < CC - R) return null; if (v < CC - R / SQ) return Math.sqrt(Math.max(0, R * R - (CC - v) ** 2)); const p = arm(f, 1, i); return p.x - mid(f).x - HALF / Math.cos(p.h); };
  const arc = (f, k, r = R, n = 8, y = ON) => { const d = (k * Math.PI) / 2, cu = Math.cos(d) * CC, cv = Math.sin(d) * CC; return Array.from({ length: n + 1 }, (_, q) => { const t = d + Math.PI - Math.PI / 4 + ((n - q) / n) * (Math.PI / 2); return P(f, cu + Math.cos(t) * r, cv + Math.sin(t) * r, y); }); }; // (corner k: 0 the sea's, 1 ahead, 2 the mountain's, 3 behind)
  const line = (T, A, B, w, c) => { const dx = B[0] - A[0], dz = B[2] - A[2], l = Math.hypot(dx, dz) || 1, u = (-dz / l) * w / 2, v = (dx / l) * w / 2; T.quad([A[0] + u, ON, A[2] + v], [B[0] + u, ON, B[2] + v], [B[0] - u, ON, B[2] - v], [A[0] - u, ON, A[2] - v], c); };
  // m along an arm from the junction's middle, o across it (+ left, looking along the coast)
  const on = (f, w, ahead, m, o, y = ON) => { const at = (n) => arm(f, w, f.X + (ahead ? n : -n)); let n = 0, l = 0; for (;;) { const p = at(n), q = at(n + 1), s = Math.hypot(q.x - p.x, q.z - p.z); if (l + s >= m || n > 60) { const t = (m - l) / s, h = n ? mix(p.h, q.h, t) : q.h; return [mix(p.x, q.x, t) + Math.cos(h) * o, y, mix(p.z, q.z, t) - Math.sin(h) * o]; } l += s; n++; } };

  function build(i0, i1, { land, road, roadIn, under }) {
    for (const f of near(i0, i1)) {
      const en = eng(f.X) > 0.5, gk = gr(f), spans = (w) => [[w === f.tookB ? f.F : f.m0 - 40, f.X - J], [f.X + J, w === f.took ? f.e : f.mid + 40]].map(([a, b]) => [Math.max(a, i0), Math.min(b, i1)]).filter(([a, b]) => b > a);
      for (const [a, b] of spans(1)) { const T = (i) => (S(i).tun >= 0 ? roadIn : road); asphaltB.build(a, b, T); paintB.build(a, b, T, bare); }
      // under the roofs: the strip between road and wall that the land doesn't draw
      for (const w of [0, 1]) for (const [a, b] of [[w === f.tookB ? f.a0 : f.m0 - 40, f.b0 + 1], [f.a, w === f.took ? f.b + 1 : f.mid + 40]]) for (let i = Math.max(i0, a); i < Math.min(i1, b); i++) for (const s of [-1, 1]) {
        const own = i < f.m0 ? w === f.tookB : i >= f.mid ? w === f.took : false; if (own || (i >= f.m0 && i < f.mid && s !== (w ? MTN : VAL))) continue; const pt = PT[w];
        land.quad(pt(i, s * HALF, 0.015), pt(i, s * (TW + 0.05), 0.015), pt(i + 1, s * (TW + 0.05), 0.015), pt(i + 1, s * HALF, 0.015), C(0x77746c, 0.96 + 0.08 * hash(key, i >> 2, s + w * 7)));
      }
      // the plots ahead and behind; what runs in under the tarmac's edges
      const g = (i, k) => (gk ? attic(f).hue(f, i, k) : C(pick(GRASS, hash(key, i, k + 40)), 0.94 + 0.12 * hash(key, i * 3, k + 90))), edge = C(gk ? DIRT : 0x7d7a5a), COLS = [-1, -0.72, -0.44, -0.16, 0.16, 0.44, 0.72, 1];
      const row = (i) => { const W = plot(f, i), v = (i - f.X) * DS; return COLS.map((t) => P(f, t * W, v, 0.015 + 0.03 * Math.min(1, (1 - Math.abs(t)) * W))); };
      for (let i = Math.max(i0, f.b0); i < Math.min(i1, f.a); i++) {
        const s = i < f.X ? -1 : 1, W0 = plot(f, i), W1 = plot(f, i + 1); if (W0 === null || W1 === null) continue;
        const A = row(i), B = row(i + 1); for (let k = 0; k < COLS.length - 1; k++) { land.tri(A[k], A[k + 1], B[k + 1], g(i, k)); land.tri(A[k], B[k + 1], B[k], g(i, k + 20)); }
      }
      for (const s of [-1, 1]) { const i = f.X + s * Math.ceil((CC - R) / DS); if (i < i0 || i >= i1) continue; const A = row(i), T = arc(f, s > 0 ? 1 : 3, R, 8, 0.015).filter((p) => Math.abs(p[2] - mid(f).z) < Math.abs(i - f.X) * DS - 0.01), L = s > 0 ? T : T.slice().reverse(), Q = [A[0], ...(L.length && L[0][0] > L.at(-1)[0] ? L.slice().reverse() : L), A.at(-1)], c = A[3]; for (let k = 0; k < Q.length - 1; k++) land.tri(c, Q[k], Q[k + 1], g(i, k + 60)); }
      for (const w of [0, 1]) for (const [a, b] of [[f.b0, f.X - J + 1], [f.X + J - 1, f.a]]) for (let i = Math.max(i0, a); i < Math.min(i1, b); i++) for (const s of [-1, 1]) { const p = PT[w]; land.quad(p(i, s * (HALF - 0.25), 0.008), p(i, s * (HALF + 0.6), 0.004), p(i + 1, s * (HALF + 0.6), 0.004), p(i + 1, s * (HALF - 0.25), 0.008), edge.clone()); }
      if (f.X < i0 || f.X >= i1) continue;
      if (!en) {
        const e = shopSide(f), half = (v) => { const q = v / DS, n = Math.floor(q); return mix(plot(f, f.X + e * n), plot(f, f.X + e * (n + 1)), q - n) + 0.05; }, tar = C(0x4a4b4a), T = 10, VS = [LANE[0] - 0.3, 27, 29, 31.02];
        for (let q = 0; q < 3; q++) for (let k = 0; k < T; k++) { const a = VS[q], b = VS[q + 1], t = (n, v) => P(f, (-1 + (2 * n) / T) * half(v), e * v, 0.05), c = tar.clone().multiplyScalar(0.92 + 0.16 * hash(key, f.X + k, 800 + q)); land.quad(t(k, a), t(k, b), t(k + 1, b), t(k + 1, a), c); }
        line(road, ...[-1, 1].map((k) => { const a = P(f, k * (half(LANE[0]) - 1.2), e * LANE[0], ON + 0.03); return a; }), 0.14, C(0xd9d8d0));
        // before the farmhouse: a gravel way from its gate to the road, and rows of vegetables
        const w = h2(f, 5) < 0.5 ? 1 : -1, G = [0x9b937f, 0x8d8573, 0xa39b88]; for (let k = 0; k < 7; k++) { const W = half(29.5) - 0.1, a = w * mix(-1.5, W, k / 7), b = w * mix(-1.5, W, (k + 1) / 7); land.quad(P(f, a, -e * 28.3, 0.05), P(f, a, -e * 31.2, 0.05), P(f, b, -e * 31.2, 0.05), P(f, b, -e * 28.3, 0.05), C(G[k % 3])); }
        for (let v = 15; v < 26; v += 1.25) { const W = half(v) - 2.6; if (W < 2) continue; const N = Math.ceil(W / 0.9), sort = Math.floor(h2(f, 40 + Math.floor((v - 15) / 3.7)) * 3), earth = C([0x6d5338, 0x64492f, 0x755a3e][sort]); const t = (u, dv, y) => P(f, u, -e * (v + dv), y);
          land.quad(t(-W, -0.6, 0.05), t(-W, -0.24, 0.26), t(W, -0.24, 0.26), t(W, -0.6, 0.05), earth.clone().multiplyScalar(1.05)); land.quad(t(-W, -0.24, 0.26), t(-W, 0.24, 0.26), t(W, 0.24, 0.26), t(W, -0.24, 0.26), earth.clone()); land.quad(t(-W, 0.24, 0.26), t(-W, 0.6, 0.05), t(W, 0.6, 0.05), t(W, 0.24, 0.26), earth.clone().multiplyScalar(0.8)); for (const z of [-1, 1]) land.tri(t(z * W, -0.6, 0.05), t(z * W, 0, 0.3), t(z * W, 0.6, 0.05), earth.clone().multiplyScalar(0.9));
          for (let k = 0; k <= 2 * N; k++) { const u = -W + 0.3 + (k / (2 * N)) * (2 * W - 0.6), q = h2(f, 100 + k + v * 40); if (q < 0.08) continue; const c = C([0x5f9a44, 0x7fae4c, 0x477f45][sort], 0.9 + 0.2 * q), l = [0.34, 0.22, 0.46][sort] * (0.8 + 0.4 * q), up = [0.24, 0.3, 0.5][sort]; for (let n = 0; n < 5; n++) { const a = n * 1.257 + q * 6, d = 0.32; land.tri(P(f, u, -e * v, 0.24), P(f, u + Math.cos(a - d) * l, -e * v + Math.sin(a - d) * l, 0.26 + up), P(f, u + Math.cos(a + d) * l, -e * v + Math.sin(a + d) * l, 0.26 + up), c.clone().multiplyScalar(n & 1 ? 1 : 0.88)); } } }
      }
      for (let k = 0; k < 4; k++) { const a = arc(f, k, R + 0.25, 8, 0.008), b = arc(f, k, R - 1.1, 8, 0.004); for (let q = 0; q < 8; q++) land.quad(a[q], a[q + 1], b[q + 1], b[q], edge.clone()); }
      if (gk) attic(f).ground(f, land); junction(f, road, en, gk);
    }
  }

  const h2 = (f, q) => hash(key, f.X * 7 + q, 900);
  function junction(f, road, en, gk) {
    const base = asphalt.length(f.X).base.clone(), c0 = P(f, 0, 0, Y), ring = [];
    // round it: the sea's corner, the arm ahead on the sea's side, the corner ahead, …
    for (let k = 0; k < 4; k++) { const ahead = k === 0 || k === 1, w = k === 0 || k === 3 ? 1 : 0, pt = PT[w], i = f.X + (ahead ? J : -J); ring.push(...arc(f, k, R, 8, Y).sort(turn(f)), ...[pt(i, HALF, Y), pt(i, -HALF, Y)].sort(turn(f))); }
    for (let q = 0; q < ring.length; q++) road.tri(c0, ring[q], ring[(q + 1) % ring.length], base.clone().multiplyScalar(0.985 + 0.03 * hash(key, f.X, q)));
    for (const w of [0, 1]) for (const ahead of [false, true]) { const d = J * DS * SQ, e = (m, o) => on(f, w, ahead, m, o, Y - 0.008); road.quad(e(d - 0.4, -HALF), e(d - 0.4, HALF), e(d + 0.4, HALF), e(d + 0.4, -HALF), base.clone()); } // (under the seam with each arm's own tarmac)
    const white = C(0xd9d8d0), worn = (n) => white.clone().lerp(base, 0.12 + 0.38 * hash(key, f.X, 700 + n));
    // the edge line round each corner
    for (let k = 0; k < 4; k++) { const L = arc(f, k, R + 0.245, 12); for (let q = 0; q < 12; q++) line(road, L[q], L[q + 1], 0.15, worn(k * 20 + q)); }
    for (const w of [0, 1]) for (const ahead of [false, true]) {
      const n = w * 2 + (ahead ? 1 : 0), at = (m, o) => on(f, w, ahead, m, o), into = ahead ? -1 : 1 /* (which side comes toward the junction: traffic keeps left) */, mine = (o) => o * into;
      const far = 10.5, stop = en ? 10.9 : 17.6; for (const s of [-1, 1]) line(road, at(far - 0.2, s * (HALF - 0.245)), at(12.2, s * (HALF - 0.245)), 0.15, worn(100 + n * 4 + s));
      if (gk) continue;
      if (!en) { // a zebra, the stop line behind it, a solid middle line up to that
        for (let k = 0; k < 9; k++) { const o = -3.84 + k * 0.96; line(road, at(12.3, o), at(15.5, o), 0.48, worn(120 + n * 12 + k)); }
        line(road, at(stop, mine(0.12)), at(stop, mine(HALF - 0.32)), 0.45, worn(170 + n)); line(road, at(stop, 0), at(23.2, 0), 0.15, worn(180 + n));
      } else if (!isMajor(f, w, ahead)) { // two rows of short bars, and a hazard line leading in
        for (const e of [0, 0.35]) for (let k = 0; k < 5; k++) line(road, at(stop + e, mine(0.25 + k * 0.86)), at(stop + e, mine(0.25 + k * 0.86 + 0.6)), 0.2, worn(190 + n * 12 + k + e * 20));
        { const a = at(stop + 2.6, mine(1.55)), b = at(stop + 2.6, mine(2.85)), c = at(stop + 6.3, mine(2.2)); line(road, a, b, 0.24, worn(230 + n)); line(road, a, c, 0.15, worn(231 + n)); line(road, b, c, 0.15, worn(232 + n)); } // (and the triangle, its point toward the driver)
        for (let k = 0; k < 2; k++) line(road, at(stop + 0.5 + k * 6, 0), at(stop + 4.5 + k * 6, 0), 0.12, worn(240 + n * 3 + k));
      } else for (let k = 0; k < 2; k++) line(road, at(11.4 + k * 6, 0), at(15.4 + k * 6, 0), 0.12, worn(250 + n * 3 + k));
    }
    if (gk) attic(f).lines(f, road, worn); else if (en) for (let k = -1; k <= 1; k++) { const w = major(f) === 0 ? 1 : -1, a = (m) => P(f, (w * m) / SQ, m / SQ, ON); line(road, a(k * 6 - 2), a(k * 6 + 2), 0.12, worn(260 + k)); } // (the greater road's middle line goes on through)
  }
  const turn = (f) => (a, b) => { const m = mid(f), t = (p) => { const q = Math.atan2(p[2] - m.z, p[0] - m.x) + Math.PI / 4 + 1e-6; return q < 0 ? q + 2 * Math.PI : q; }; return t(a) - t(b); };
  // What the ordinary lines leave out by a junction.
  const bare = (i, what) => { const f = path.forkAt(i); if (!f?.x) return false; const n = f.q(i) - f.X; return n < J ? true : what === 'mid' ? n < 9 : what === 'words' ? n < 16 : false; };

  // ---- the signals ----
  // By the clock on the wall, so two players see the same light. w: 0 the road from the mountain behind to the sea ahead, 1 the other.
  const PHASE = [14, 3, 2, 14, 3, 2], CYCLE = 38;
  function light(f, w, t = Date.now() / 1000) { let u = (t + 11 * hash(key, f.X, 5)) % CYCLE, k = 0; while (u >= PHASE[k]) u -= PHASE[k++]; const g = w ? k - 3 : k; return g === 0 ? 0 : g === 1 ? 1 : 2; }
  const LENS = [[0x18e0b0, 0x12382f], [0xffc21a, 0x3d3010], [0xff3322, 0x3c1512]], lens = [0, 1].map(() => LENS.map(([, dark]) => new THREE.MeshBasicMaterial({ color: dark, side: THREE.DoubleSide }))); for (const L of lens) for (const m of L) m.userData.outlineParameters = { visible: false };
  let shown = '';
  function update(i) { let f = null; for (const q of path.forks) if (q.x && (!f || Math.abs(q.X - i) < Math.abs(f.X - i))) f = q; if (!f) return; const a = light(f, 0), b = light(f, 1), k = `${a}${b}`; if (k === shown) return; shown = k; [a, b].forEach((g, w) => LENS.forEach(([on, dark], n) => lens[w][n].color.setHex(n === g ? on : dark))); }

  // ---- signs ----
  const mats = new Map(), sign = (id, w, h, draw) => { let m = mats.get(id); if (!m) mats.set(id, m = toon({ map: canvasSign(draw, w, h) })); return m; };
  const JP = '"Hiragino Sans", "Yu Gothic", "Meiryo", sans-serif', EN = '"Avenir Next", "Trebuchet MS", Arial, sans-serif';
  const fit = (g, t, x, y, px, w, font, weight = 700) => { let z = px; do g.font = `${weight} ${z}px ${font}`; while (g.measureText(t).width > w && (z -= 2) > 10); g.fillText(t, x, y); };
  const head = (g, x, y, a, r) => { g.save(); g.translate(x, y); g.rotate(a); g.beginPath(); g.moveTo(0, -r); g.lineTo(r, r * 0.7); g.lineTo(-r, r * 0.7); g.fill(); g.restore(); };
  const plan = (g, w, x, y, up, side, px) => { g.lineWidth = px; g.beginPath(); g.moveTo(x, y + up); g.lineTo(x, y - up + px); g.moveTo(x - side + px, y); g.lineTo(x + side - px, y); g.stroke(); };
  const blue = (L, A, R0) => sign(`x${L}${A}${R0}`, 720, 480, (g, w, h) => { g.fillStyle = '#f4f6f4'; g.fillRect(0, 0, w, h); g.fillStyle = '#1f55a5'; g.beginPath(); g.roundRect(8, 8, w - 16, h - 16, 22); g.fill(); g.fillStyle = g.strokeStyle = '#f7f8f5'; g.textAlign = 'center'; g.textBaseline = 'middle';
    plan(g, w, 360, 300, 150, 116, 32); head(g, 360, 164, 0, 40); head(g, 250, 300, -Math.PI / 2, 40); head(g, 470, 300, Math.PI / 2, 40);
    fit(g, way(A)[0], 360, 58, 62, 330, JP, 800); fit(g, way(A)[1], 360, 106, 28, 330, EN); for (const [k, x] of [[L, 122], [R0, 598]]) { fit(g, way(k)[0], x, 282, 58, 190, JP, 800); fit(g, way(k)[1], x, 332, 26, 200, EN); } });
  const white = (L, A, R0, lesser) => sign(`w${L}${A}${R0}${lesser}`, 720, 520, (g, w, h) => { g.fillStyle = '#17181a'; g.fillRect(0, 0, w, h); g.fillStyle = '#f3f2ea'; g.beginPath(); g.roundRect(9, 9, w - 18, h - 18, 20); g.fill(); g.fillStyle = g.strokeStyle = '#17181a'; g.textAlign = 'center'; g.textBaseline = 'middle';
    g.lineWidth = lesser ? 20 : 38; g.beginPath(); g.moveTo(360, 490); g.lineTo(360, 150); g.stroke(); g.lineWidth = lesser ? 38 : 20; g.beginPath(); g.moveTo(246, 330); g.lineTo(474, 330); g.stroke(); fit(g, way(A)[1], 360, 90, 50, 620, EN); fit(g, way(L)[1], 128, 270, 40, 224, EN); fit(g, way(R0)[1], 592, 270, 40, 224, EN); });
  const KANJI = { JIZO: '地蔵辻', YANAGI: '柳の辻', TORII: '鳥居辻', SUZUKAKE: '鈴懸辻', MATSUBA: '松葉辻' }; // (the junction's own name, beside its signals)
  const place = (name) => sign(`p${name}`, 480, 134, (g, w, h) => { const [a, b] = (name ?? 'JIZO-TSUJI').split('-'); g.fillStyle = '#1f55a5'; g.fillRect(0, 0, w, h); g.fillStyle = '#f6f7f4'; g.fillRect(6, 6, w - 12, h - 12); g.fillStyle = '#1f55a5'; g.textAlign = 'center'; g.textBaseline = 'middle'; fit(g, KANJI[a] ?? '辻', w / 2, 54, 74, 430, JP, 800); fit(g, `${a[0]}${a.slice(1).toLowerCase()}${b ? `-${b.toLowerCase()}` : ''}`, w / 2, 108, 32, 430, EN); });
  const giveWay = () => sign('giveway', 256, 256, (g) => { g.clearRect?.(0, 0, 256, 256); g.fillStyle = '#c4201f'; g.beginPath(); g.moveTo(2, 10); g.lineTo(254, 10); g.lineTo(128, 236); g.fill(); g.fillStyle = '#f6f5ef'; g.beginPath(); g.moveTo(46, 36); g.lineTo(210, 36); g.lineTo(128, 184); g.fill(); g.fillStyle = '#17181a'; g.textAlign = 'center'; g.font = `800 32px ${EN}`; g.fillText('GIVE', 128, 74); g.fillText('WAY', 128, 108); });
  // Where each arm leads, for someone who comes in by arm w (ahead: from the arm ahead): [left, straight on, right].
  const leads = (f, w, ahead) => { const K = { 1: f.kinds[1], 0: f.kinds[0], 3: f.kindsB[1], 2: f.kindsB[0] }, at = ahead ? w : w + 2, L = { 2: [3, 1, 0], 3: [1, 0, 2], 1: [0, 2, 3], 0: [2, 3, 1] }[at]; return L.map((q) => K[q] ?? null); };
  const ours = { DS, HALF, R, CC, VAL, MTN, PT, LANE, P, on, arc, plot, mid, arm, isMajor, leads, beside: (...a) => beside(...a), left: (a) => left(a), hash, key, line, major, J }, greekOne = greekCrossing({ ...ours, signs: greekSigns({ toon, canvasSign, way }) }), frenchOne = frenchCrossing({ ...ours, signs: frenchSigns({ toon, canvasSign, way }) }), attic = (f) => (fr(f) ? frenchOne : greekOne); // (greekroads.js, frenchroads.js)
  const mine = (i0, i1) => path.forks.filter((f) => f.x && f.X >= i0 && f.X < i1);
  const beside = (f, w, ahead, m, o) => { const p = on(f, w, ahead, m, o, 0.03), a = on(f, w, ahead, m - 0.5, 0), b = on(f, w, ahead, m + 0.5, 0); return { p, out: Math.atan2(b[0] - a[0], b[2] - a[2]) }; }; // (out: the way that looks away from the junction)
  // Someone coming in keeps left: that is o < 0 on an arm ahead, o > 0 on one behind.
  const left = (ahead) => (ahead ? -1 : 1);

  function dress(i0, i1, { K, TK, HK, TR, Z, grove, addSign, group, liftRigidY, shut }) {
    for (const f of mine(i0, i1)) {
      if (eng(f.X) > 0.5) continue; const h = (q, k = 0) => hash(key, f.X * 7 + q, k + 300), plate = (mat, w, hh, x, y, z, yaw, back = 0x8d9396) => { K.at(x, z, () => K.box(x, y, z, yaw, w, hh, 0.03, back)); addSign(mat, w - 0.01, hh - 0.01, x + Math.sin(yaw) * 0.022, y, z + Math.cos(yaw) * 0.022, yaw); };
      // the signals: a mast on each corner, its arm over the lane it speaks to, on the far side of the junction
      const heads = [0, 1].map(() => LENS.map(() => []));
      for (let k = 0; k < 4; k++) {
        const a = (k * Math.PI) / 2, r = CC - R + 1.15, M = P(f, Math.cos(a) * r, Math.sin(a) * r, 0.03), t = a + Math.PI / 4, tu = Math.cos(t), tv = Math.sin(t), _ = 0; // (t: the way that traffic goes; the mast stands on its far left)
        const w = k === 0 || k === 2 ? 0 : 1, H = 5.55; void _;
        // traffic going t has the mast on its left: out over the lane is to its right
        const o = [M[0] - left0(tu, tv)[0] * 3.1, M[2] - left0(tu, tv)[1] * 3.1], yaw = Math.atan2(-tu, -tv);
        K.at(M[0], M[2], () => {
          K.tube([[M[0], -0.2, M[2], 0.12], [M[0], 0.5, M[2], 0.115], [M[0], 6.1, M[2], 0.085], [M[0], 6.14, M[2], 0.03]], 8, 0xb4b6b0); K.tube([[M[0], H + 0.42, M[2], 0.055], [mix(M[0], o[0], 1.05), H + 0.5, mix(M[2], o[1], 1.05), 0.045]], 6, 0xb4b6b0); K.tube([[M[0], H - 0.5, M[2], 0.035], [mix(M[0], o[0], 0.45), H + 0.44, mix(M[2], o[1], 0.45), 0.035]], 5, 0xa4a6a0);
          K.box(o[0], H, o[1], yaw, 1.28, 0.46, 0.2, 0xc3c6c1); K.box(o[0] + Math.sin(yaw) * 0.105, H, o[1] + Math.cos(yaw) * 0.105, yaw, 1.18, 0.38, 0.02, 0x23262a); K.box(o[0], H + 0.32, o[1], yaw, 0.08, 0.3, 0.08, 0xa4a6a0);
          K.box(M[0] + Math.sin(yaw) * 0.16, 1.35, M[2] + Math.cos(yaw) * 0.16, yaw, 0.36, 0.62, 0.22, 0xa9ada8);
        });
        { const x = mix(M[0], o[0], 0.4), z = mix(M[2], o[1], 0.4); plate(place(nameOf(f)), 1.5, 0.42, x + Math.sin(yaw) * 0.05, H + 0.08, z + Math.cos(yaw) * 0.05, yaw); }
        const rx = Math.cos(yaw), rz = -Math.sin(yaw); LENS.forEach((_, n) => { const s = (n - 1) * 0.39, c = [o[0] + rx * s + Math.sin(yaw) * 0.13, H, o[1] + rz * s + Math.cos(yaw) * 0.13]; heads[w][n].push([c, yaw]);
          K.at(M[0], M[2], () => { for (let q = 0; q < 6; q++) { const a0 = (q / 6) * Math.PI, a1 = ((q + 1) / 6) * Math.PI, e = (t0, d) => [c[0] + rx * Math.cos(t0) * 0.17 + Math.sin(yaw) * d, c[1] + Math.sin(t0) * 0.17, c[2] + rz * Math.cos(t0) * 0.17 + Math.cos(yaw) * d]; K.quad(e(a0, 0), e(a0, 0.24), e(a1, 0.24), e(a1, 0), 0x2b2e31); K.quad(e(a1, 0), e(a1, 0.24), e(a0, 0.24), e(a0, 0), 0x3a3e42); } }); });
      }
      heads.forEach((G, w) => G.forEach((L, n) => { const pos = [], idx = []; for (const [c, yaw] of L) { const y = liftRigidY(c[0], c[1], c[2]), b = pos.length / 3; pos.push(c[0], y, c[2]); for (let q = 0; q <= 12; q++) { const a = (q / 12) * 6.2832; pos.push(c[0] + Math.cos(yaw) * Math.cos(a) * 0.15, y + Math.sin(a) * 0.15, c[2] - Math.sin(yaw) * Math.cos(a) * 0.15); } for (let q = 0; q < 12; q++) idx.push(b, b + 1 + q, b + 2 + q); } const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx); const m = new THREE.Mesh(g, lens[w][n]); m.userData.final = true; group.add(m); }));
      // each way in: the blue board with where the arms lead
      for (const w of [0, 1]) for (const ahead of [false, true]) {
        const { p: [x, , z], out } = beside(f, w, ahead, 50, left(ahead) * (HALF + 1.75)), D = leads(f, w, ahead), yaw = out;
        K.at(x, z, () => { K.tube([[x, -0.3, z, 0.085], [x, 5.1, z, 0.07]], 8, 0xdfe0da); }); plate(blue(...D), 2.7, 1.8, x + Math.sin(yaw) * 0.11, 4.15, z + Math.cos(yaw) * 0.11, yaw);
      }
      rails(f, K, h); if (shut) bars(f, K);
      wires(f, K, liftRigidY, h);
      // The plot ahead: a small shop, its yard toward the junction. Behind: an old farmhouse in its garden. By the mountain: a wayside shrine. By the sea: a place to stop.
      const rnd = (n) => (q) => hash(key, f.X * 13 + n, Math.round(q * 100)), shopAhead = shopSide(f), yaw1 = shopAhead > 0 ? Math.PI : 0;
      { const [x, , z] = P(f, 0, shopAhead * 41, 0); TK.place(x, 0.05, z, yaw1); TK.shop({ lo: -9, hi: 9, plo: -9.6, phi: 9.6, fl: -9.6, fr: 9.6, front: 10, r: rnd(1) }); }
      { const [x, , z] = P(f, 0, -shopAhead * 40, 0), r = rnd(2), W = 11.5, D = 7.4; HK.place(x, 0.45, z, yaw1 + Math.PI); const thatch = h(2) < 0.4, g0 = thatch ? HK.farm({ W, D, r, fresh: false, ridge: 'cross' }) : HK.old({ W, D, kind: h(3) < 0.5 ? 'hipgable' : 'two', roof: h(4) < 0.6 ? 0x454c57 : 0x3a3d42, porch: true, r });
        HK.yard({ u0: -11, u1: 11, w0: -7.5, w1: 9, r, ground: () => -0.42, hex: [0x9b937f, 0x928a76, 0xa39b88] }); HK.entry({ u: 0, w: 8.6, to: [g0.dx, D / 2 + 0.5], gate: true, half: 0.75, roof: 0x454c57, r });
        for (const [u, v, kind, k] of [[-8.6, 34, 'niwaki', 1.1], [8.8, 33.5, 'dome', 1.1], [8.2, 45.5, 'dome', 1.3]]) { const [tx, , tz] = P(f, u, -shopAhead * v, 0); grove.put(kind, h(11, u), tx, 0.4, tz, h(12, u) * 6.28, k, k, 0x3e6a35); } }
      { const [x, , z] = P(f, -27, 0, 0), T = (u, w) => P(f, -27 + w, -u, 0.05); const put = (u, w, fn, turn = 0) => { const [a, , b] = T(u, w); Z.place(a, 0.05, b, Math.PI / 2 + turn); fn(); }; for (let k = 0; k < 3; k++) put(0.4, 4.6 - k * 1.1, () => Z.torii({ w: 2.3 - k * 0.12, h: 3.2 - k * 0.2, rope: k === 0, plaque: k === 0 })); put(0.4, -0.4, () => Z.box(rnd(7), true)); for (const e of [-1, 1]) { put(0.4 + e * 1.5, 1.2, () => Z.fox(0.95), -e * 0.2); put(0.4 + e * 2.4, 4.4, () => Z.lantern('standard', 1.8, { turn: e })); } void x; void z; const [bx, , bz] = T(5.2, 4); TR.vending(bx, 0.05, bz, Math.PI / 2, 'red', rnd(3)); const [cx, , cz] = T(6.4, 4); TR.vending(cx, 0.05, cz, Math.PI / 2, 'white', rnd(4)); const [sx, , sz] = T(-5.6, 3.2); TR.shelter(sx, 0.05, sz, Math.PI / 2, rnd(5)); const [gx, , gz] = T(0.5, -6); grove.put('vase', h(6), gx, 0, gz, h(7) * 6.28, 1.05, 1.1, 0x4c7a3c); }
      { const [x, , z] = P(f, 27, 0, 0); TR.bench(x, 0.05, z + 2.4, -Math.PI / 2, rnd(6), { back: true }); K.mirror(...P(f, CC - R + 2.6, 2.4, 0.03), [-Math.PI * 0.62, -Math.PI * 0.38], (q) => h(8, q), 0); for (const [u, v, q] of [[31, -9, 0], [34, 8, 1], [30, 14, 2]]) { const [tx, , tz] = P(f, u, v, 0); grove.put(q === 1 ? 'smallCherry' : 'plain', h(9, q), tx, 0, tz, h(10, q) * 6.28, 0.8, 0.85, q === 1 ? 0x5f8f4a : 0x4a7a3e); } }
      trees(f, h, grove);
    }
  }
  // Only one way open (a race, others on the road): striped barriers across the two arms that aren't the road just now.
  function bars(f, K) {
    for (const ahead of [false, true]) { const w = 1 - (ahead ? f.took : f.tookB), i = f.X + (ahead ? 8 : -8), p = arm(f, w, i), yaw = p.h, c = Math.cos(yaw), q = Math.sin(yaw);
      for (let k = -1; k <= 1; k++) { const [x, , z] = PT[w](i, k * 2.9, 0); K.at(x, z, () => { for (const e of [-1, 1]) K.tube([[x + e * c * 1.05, 0, z - e * q * 1.05, 0.04], [x + e * c * 1.05, 1.12, z - e * q * 1.05, 0.04]], 5, 0xb9bcb8); for (const y of [0.55, 0.95]) for (let n = 0; n < 8; n++) { const u = -1.2 + (n + 0.5) * 0.3; K.box(x + c * u, y, z - q * u, yaw, 0.3, 0.2, 0.05, n & 1 ? 0x1f1e1b : 0xeab722); } }); } }
  }
  const left0 = (tu, tv) => [tv, -tu];
  // Trees where the plots run on to the mouths, so that neither pair shows from the junction at once.
  function trees(f, h, grove, sorts = ['plain', 'dome', 'vase'], hexes = [0x4a7a3e, 0x55803f, 0x3f6b3a]) {
    for (const s of [-1, 1]) for (let k = 0; k < 13; k++) { const v = 56 + 3.6 * Math.floor(k / 3) + 2 * h(20 + k, s), u = (-1 + (k % 3)) * 9.5 + 6 * (h(40 + k, s) - 0.5), q = 0.62 + 0.3 * h(60 + k, s), [x, , z] = P(f, u, s * v, 0); if (v > (f.a - f.X) * DS - 6) continue; grove.put(sorts[Math.floor(h(80 + k, s) * sorts.length)], h(90 + k, s), x, -0.05, z, h(100 + k, s) * 6.28, q, q * 1.1, hexes[Math.floor(h(110 + k, s) * hexes.length)]); }
  }
  // Along every arm, both sides: a pipe fence round the corners, the pressed rail on to the mouths.
  function rails(f, K, h) {
    const run = (L, kind) => { const n = (a, b) => { const dx = b[0] - a[0], dz = b[2] - a[2], l = Math.hypot(dx, dz) || 1; return [dx / l, dz / l]; };
      if (kind === 'pipe') { L.forEach((p, k) => { K.at(p[0], p[2], () => K.tube([[p[0], -0.2, p[2], 0.05], [p[0], 0.82, p[2], 0.05]], 6, 0xe8e7e0)); if (k) for (const y of [0.42, 0.78]) K.at(p[0], p[2], () => K.tube([[L[k - 1][0], y, L[k - 1][2], 0.03], [p[0], y, p[2], 0.03]], 5, 0xe8e7e0)); }); return; }
      for (let k = 0; k + 1 < L.length; k++) { const a = L[k], b = L[k + 1], N = (q) => { const d = n(L[Math.max(0, q - 1)], L[Math.min(L.length - 1, q + 1)]); return [d[1] * kind, -d[0] * kind]; }, A = { p: [a[0], 0, a[2]], n: N(k) }, B = { p: [b[0], 0, b[2]], n: N(k + 1) }; K.rail(A, B, 'white', 0.97); if (!(k & 1)) K.post(A); if (k % 4 === 0) K.reflector(A, kind > 0 ? 0xfff6e2 : 0xff8a1c); if (!k) K.railEnd(A, [-n(a, b)[0], -n(a, b)[1]], 'white', true); } };
    for (let k = 0; k < 4; k++) run(arc(f, k, R - 1.0, 6, 0), 'pipe');
    for (const w of [0, 1]) for (const ahead of [false, true]) for (const s of [-1, 1]) { const e = shopSide(f), way = h2(f, 5) < 0.5 ? 1 : 0; let L = []; const end = () => { if (L.length > 1) run(L, ahead ? s : -s); L = []; }; for (let i = f.X + (ahead ? 8 : -8); ahead ? i <= f.a : i > f.b0; i += ahead ? 1 : -1) { const p = PT[w](i, s * (HALF + 1.0), 0), v = Math.abs(p[2] - mid(f).z), open = s === (w ? MTN : VAL) && ((ahead ? 1 : -1) === e ? v > LANE[0] - 0.8 && v < LANE[1] + 0.6 : w === way && v > 27.6 && v < 31.8); if (open) end(); else L.push(p); } end();
      if (s === (w ? MTN : VAL) && (ahead ? 1 : -1) !== e && w === way) { const k = w ? 1 : -1, x = k * (Math.abs(plot(f, f.X + (ahead ? 15 : -15))) - 1.3), a = P(f, x, -e * 28.2, 0), b = P(f, x, -e * 31.2, 0); K.at(a[0], a[2], () => { for (const q of [a, b]) K.tube([[q[0], -0.2, q[2], 0.09], [q[0], 1.05, q[2], 0.085]], 7, 0x7a6248); for (const y of [0.5, 0.88]) K.tube([[a[0], y, a[2], 0.045], [b[0], y, b[2], 0.04]], 6, 0xa9a05a); }); } }
  }
  function wires(f, K, lift, h) {
    const at = [[-CC + R - 3.4, 1.8], [-31.5, 26], [-31.5, 58]].concat([[-31.5, -26], [-31.5, -58]]), mk = ([u, v], yaw, k) => { const [x, , z] = P(f, u, v, 0); const p = { x, z, y0: 0, yaw, toward: 1, lean: [0.1 * (h(12, k) - 0.5), 0.1 * (h(13, k) - 0.5)], arms: [-0.62, 0, 0.62] }; K.pole(p, { drum: k === 0, sleeve: k === 0, town: k === 0 }); return p; };
    const L = at.map((q, k) => mk(q, k ? Math.PI / 2 : Math.PI / 2, k)), up = (q, v) => [v[0], lift(q.x, v[1], q.z), v[2]], tie = (a, b) => { const A = K.hang(a), B = K.hang(b), n = Math.min(A.thin.length, B.thin.length), sp = Math.hypot(a.x - b.x, a.z - b.z) / 36; for (let k = 0; k < n; k++) K.wire(up(a, A.thin[k]), up(b, B.thin[k]), 0.38 * sp * sp + 0.04 * k, 0.017); K.wire(up(a, A.phone), up(b, B.phone), 0.6 * sp * sp, 0.026); };
    tie(L[0], L[1]); tie(L[1], L[2]); tie(L[0], L[3]); tie(L[3], L[4]);
  }

  // ---- England ----
  function dressEnglish(i0, i1, { ED, E, elia, vine, K, addSign, grove, lowest, shut }) {
    for (const f of mine(i0, i1)) {
      if (gr(f)) { attic(f).dress(f, { ED, elia, vine, K, addSign, grove, shut, bars }); continue; } if (eng(f.X) <= 0.5) continue; const h = (q, k = 0) => hash(key, f.X * 7 + q, k + 300), rnd = (n) => { let q = 0; return () => hash(key, f.X * 13 + n, q++); }, plate = (mat, w, hh, x, y, z, yaw) => { K.at(x, z, () => K.box(x, y, z, yaw, w, hh, 0.03, 0x808688)); addSign(mat, w - 0.01, hh - 0.01, x + Math.sin(yaw) * 0.022, y, z + Math.cos(yaw) * 0.022, yaw); };
      if (shut) bars(f, K);
      const flat = () => { ED.place(0, 0, 0, 0); ED.B.anchor = null; }, moor = f.stem === 'moor' || f.stem === 'gorge' || f.stem === 'mill', hex = moor ? 0x7a7260 : 0xbfa271;
      // dry stone walls along every arm; the green (behind or ahead) has posts instead
      const green = h(1) < 0.5 ? 1 : -1;
      const ends = [[], [], [], []]; let k0 = 0;
      const wall = (L, n) => { for (let k = 0; k + 1 < L.length; k++) { const a = L[k], b = L[k + 1], l = Math.hypot(b[0] - a[0], b[2] - a[2]) || 1, e = 0.13 / l, on2 = (t) => [mix(a[0], b[0], t), mix(a[1], b[1], t), mix(a[2], b[2], t)]; flat(); E.fieldWall(on2(k ? -e : 0), on2(k + 2 < L.length ? 1 + e : 1), hex, (q) => hash(key, f.X + n * 7 + k, q)); } }; // (each length a little into the next: no slits at the bends)
      const gate = (a, b, n) => { const m = mid(f), dx = b[0] - a[0], dz = b[2] - a[2], y = Math.atan2(-dz, dx), out = Math.sin(y) * (a[0] - m.x) + Math.cos(y) * (a[2] - m.z) > 0, o = out ? b : a; ED.place(o[0], 0.02, o[2], out ? y + Math.PI : y); E.gate({ L: Math.hypot(dx, dz), metal: moor, stone: hex, r: rnd(n) }); };
      for (const w of [0, 1]) for (const ahead of [false, true]) for (const s of [-1, 1]) { const inner = s === (w ? MTN : VAL), posts = inner && (ahead ? 1 : -1) === green; const L = []; for (let i = f.X + (ahead ? 5 : -5); ahead ? i <= f.a - 1 : i > f.b0; i += ahead ? 1 : -1) L.push(PT[w](i, s * (HALF + (posts ? 0.9 : 1.3)), 0.02));
        if (posts) { for (const p of L) { ED.place(p[0], 0, p[2], 0); ED.B.box(-0.09, 0.09, -0.3, 0.62, -0.09, 0.09, 0xeceade); } continue; }
        const corner = inner ? (ahead ? 1 : 3) : w ? 0 : 2; ends[corner].push(L[0]); wall(L, k0 += 100); }
      for (let k = 0; k < 4; k++) if (!(k === 1 && green > 0) && !(k === 3 && green < 0)) { const near2 = (p) => ends[k].reduce((a, e) => (Math.hypot(e[0] - p[0], e[2] - p[2]) < Math.hypot(a[0] - p[0], a[2] - p[2]) ? e : a)), A = arc(f, k, R - 1.3, 8, 0.02), L = [near2(A[0]), ...A, near2(A.at(-1))];
        if (k === 0) wall(L, 1000); else { wall(L.slice(0, 5), 1010 + k * 20); wall(L.slice(6), 1020 + k * 20); gate(L[4], L[6], 20 + k); } } // (a gate in the middle: to the barn's yard, to the cottages)
      // the green: an oak, a bench, the fingerpost, a phone box
      { const G = (u, v) => P(f, u * green, v * green, 0.05), y = green > 0 ? Math.PI : 0; let p = G(0, 38); grove.put('oak', h(2), p[0], -0.1, p[2], h(3) * 6, 1.15, 1.15, 0x4d7340); p = G(4.2, 31); ED.place(p[0], 0.05, p[2], y); E.bench(); p = G(-8.5, 34); ED.place(p[0], 0.05, p[2], y); E.phone(); ED.pool?.(0, 0.08, 0.9, 1.7, 1.5, 0.9); p = G(1.6, 21.5); ED.place(p[0], 0.05, p[2], y); E.pillar(rnd(3));
        const c = G(0, CC - R + 2.6); fingers(f, K, plate, c[0], c[2], h); }
      // across from it: a pair of cottages behind their wall; a barn by the mountain; a gate to the fields by the sea
      { const [x, , z] = P(f, 0, -green * 42, 0.05), yaw = green > 0 ? 0 : Math.PI, r = rnd(4), W = 15, D = 6.4; ED.place(x, 0.06, z, yaw); const ground = () => -0.04; for (const [u, d] of [[-W / 4, -W / 4 - 1.2], [W / 4, W / 4 + 1.2]]) E.cottage({ u, W: W / 2, D, r, ends: [u < 0, u > 0], stacks: [u < 0, true], doorU: d, ground, out: 9, drop: 0.2 * r(), row: true }); for (const [u, w, q] of [[-13, -2, 0], [13.5, -1, 1], [-12, 9, 2]]) { const c = Math.cos(yaw), s2 = Math.sin(yaw); grove.put(q === 2 ? 'thorn' : 'oak', h(4, q), x + c * u + s2 * w, 0, z - s2 * u + c * w, h(5, q) * 6, 0.6 + 0.1 * q, 0.65, 0x56783f); } }
      { const [x, , z] = P(f, -22.5, 0, 0), g = Math.min(...[-6, 0, 6].map((v) => lowest(x - 2, z + v, -1))); ED.place(x, g, z, Math.PI / 2); E.barn({ W: 13, D: 6.6, r: rnd(5), moor, flint: false, ground: () => -0.3 }); }
      for (const w of [0, 1]) for (const ahead of [false, true]) {
        const lesser = !isMajor(f, w, ahead); { const { p: [x, , z], out } = beside(f, w, ahead, 52, left(ahead) * (HALF + 2.5)); K.at(x, z, () => { for (const q of [-0.8, 0.8]) K.tube([[x + Math.cos(out) * q, -0.3, z - Math.sin(out) * q, 0.045], [x + Math.cos(out) * q, 3.1, z - Math.sin(out) * q, 0.045]], 6, 0x7d8182); }); plate(white(...leads(f, w, ahead), lesser), 2.5, 1.8, x + Math.sin(out) * 0.07, 2.35, z + Math.cos(out) * 0.07, out); }
        if (lesser) { const { p: [x, , z], out } = beside(f, w, ahead, 13.4, left(ahead) * (HALF + 0.75)); K.at(x, z, () => { K.tube([[x, -0.3, z, 0.04], [x, 2.75, z, 0.04]], 6, 0x7d8182); const c = Math.cos(out), s2 = Math.sin(out), t = (u, y, d) => [x + c * u + s2 * d, y, z - s2 * u + c * d], tri = (r, d, col) => K.quad(t(-r, 2.35 + r * 0.55, d), t(0, 2.35 - r * 1.12, d), t(0, 2.35 - r * 1.12, d), t(r, 2.35 + r * 0.55, d), col); tri(0.45, 0.055, 0xc4201f); tri(0.27, 0.062, 0xf4f3ec); K.quad(t(-0.45, 2.6, 0.05), t(0.45, 2.6, 0.05), t(0, 1.85, 0.05), t(0, 1.85, 0.05), 0x808688); }); }
      }
      trees(f, h, grove, ['oak', 'thorn'], [0x4d7340, 0x5a7d42, 0x46683a]);
    }
  }
  // A fingerpost with an arm down each road.
  function fingers(f, K, plate, x, z, h) {
    K.at(x, z, () => { for (let q = 0; q < 8; q++) K.tube([[x, q ? q * 0.33 : -0.3, z, 0.06], [x, (q + 1) * 0.33, z, 0.06]], 8, q & 1 ? 0xf0eee6 : 0x20211f); K.tube([[x, 2.64, z, 0.055], [x, 3.5, z, 0.05], [x, 3.55, z, 0.09], [x, 3.66, z, 0.02]], 8, 0xf0eee6); });
    for (const w of [0, 1]) for (const ahead of [false, true]) { const p = arm(f, w, f.X + (ahead ? 5 : -5)), m = mid(f), dir = Math.atan2(p.x - m.x, p.z - m.z), k = (ahead ? f.kinds : f.kindsB)[w] ?? null, yy = 2.82 + (w * 2 + (ahead ? 1 : 0)) * 0.19, L = 1.3, miles = 1 + Math.floor(h(30 + w, ahead ? 1 : 0) * 8), cx = x + Math.sin(dir) * (L / 2 + 0.05), cz = z + Math.cos(dir) * (L / 2 + 0.05);
      for (const s of [-1, 1]) { const yaw = dir + s * Math.PI / 2, m2 = sign(`arm${k}${miles}`, 640, 96, (g, W, H) => { g.fillStyle = '#f2f0e6'; g.fillRect(0, 0, W, H); g.strokeStyle = '#1a1a18'; g.lineWidth = 6; g.strokeRect(6, 6, W - 12, H - 12); g.fillStyle = '#1a1a18'; g.textBaseline = 'middle'; g.textAlign = 'left'; fit(g, way(k)[1], 24, 51, 56, 480, EN, 800); g.textAlign = 'right'; g.font = `800 56px ${EN}`; g.fillText(miles, W - 24, 51); }); plate(m2, L, 0.18, cx + Math.sin(yaw) * 0.012, yy, cz + Math.cos(yaw) * 0.012, yaw); } }
  }

  // For whoever drives over it (junction.js): its middle, its arms (0 the mountain's and 1 the sea's behind, 2 and 3 the same ahead) as points [x, z, metre] from the middle outward, …
  const seen = new WeakMap();
  function junctionOf(f, shut) {
    let c = seen.get(f); if (!c) { const m = mid(f), L = [], japan = eng(f.X) <= 0.5, far = f.mid + 36 - f.X;
      c = { key: f.F, m: f.X * DS, x: m.x, z: m.z, signals: japan, stop: (japan ? 17.6 : 10.9) + 2.7, light: (r) => light(f, r), major: (a) => isMajor(f, a & 1, a > 1), arm: (a) => (L[a] ??= Array.from({ length: far + 1 }, (_, n) => { const i = f.X + (a > 1 ? n : -n), p = arm(f, a & 1, i); return [n ? p.x : m.x, n ? p.z : m.z, i * DS]; })), taken: (a) => (a > 1 ? f.took : f.tookB) === (a & 1), shut: false }; seen.set(f, c); }
    c.shut = shut; return c;
  }
  // Japan: a street lamp at the tip of either plot, over the crossings: [x, y, z, which way it leans out].
  const lamps = (i0, i1) => mine(i0, i1).filter((f) => gr(f) || eng(f.X) <= 0.5).flatMap((f) => gr(f) ? [attic(f).lamp(f)] : [1, -1].map((s) => { const [x, , z] = P(f, s * 1.7, s * (CC - R + 2.3), 0); return [x, 0.3, z, -0.35 * s, -0.94 * s]; }));
  const marks = () => path.forks.filter((f) => f.x).map((f) => ({ m: f.X * DS, from: f.F * DS, to: f.e * DS, took: f.took, tookB: f.tookB, stem: f.stem, ahead: f.kinds, behind: f.kindsB }));
  return { junctionOf, lamps, build, bare, dress, dressEnglish, light, update, pen, hit, solids, plot, marks, on, major: isMajor, dispose() { greekOne.signs.dispose(); frenchOne.signs.dispose(); for (const m of mats.values()) { m.map?.dispose(); m.dispose(); } for (const L of lens) for (const m of L) m.dispose(); } };
}
