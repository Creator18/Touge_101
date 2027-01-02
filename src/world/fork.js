import * as THREE from 'three';
import { Cache } from './memory.js';
import { greekSigns, greekFork, GRAVEL, DIRT } from './greekroads.js';
import { frenchSigns, frenchFork } from './frenchroads.js';

// Forks (item 161; design/world/161-forks.md): two roads parting, and running side by side into two tunnels. Where they lie, and which one goes on:
// world.js makePath. Here is what is drawn and what is hit between them; the outsides of both are the ordinary road's.
//
//   the split    the asphalt of the second arm laid up against the first's, the wedge between them hatched in white, the edge line carried round its tip
//   the island   grass from the tip on, rising to the hill between the two mouths; Japan: rails, reflectors, a blue board, a lamp, cedars and scrub;
//                England: a black-and-white striped fingerpost, chevrons, a stone wall
//   the signs    before it: Japan: the yellow Y and the blue board with both places; England: a map sign. Give way lines where the second arm comes back in
//
//   const forks = createForks({ … });
//   forks.build(i0, i1, { land, road, roadIn, own })     the ground, roads and paint between samples i0 and i1
//   forks.detail(i0, i1, { K, addSign, cedar, … })       what stands there
//   forks.hit(f, x, z), forks.solids(f)                  the tip's cushion (and, shut, the barriers across an arm)
// across: m along the first arm's normal from its middle; 0 → 1 between the two edges.

const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x)), mix = (a, b, t) => a + (b - a) * t, ease = (a, b, x) => { const t = clamp((x - a) / (b - a)); return t * t * (3 - 2 * t); };
const Y = 0.02, ON = 0.028; // (the asphalt's height and the paint's: asphalt.js, paint.js)
const GRASS = [0x66803f, 0x5d7739, 0x718a47, 0x587136], STONE = [0x978a72, 0xa39677, 0x887b64, 0x7d715c, 0xaa9675], COPING = [0xb0a792, 0xa39a88];
export const WAY = { town: ['市街', 'TOWN CENTRE'], village: ['山里', 'VILLAGE'], tea: ['茶畑', 'TEA HILLS'], forest: ['林道', 'FOREST ROAD'], null: ['峠', 'MOUNTAIN PASS'], freeway: ['湾岸線', 'EXPRESSWAY'], cotswold: [null, 'NETHERWOLD'], moor: [null, 'HAWKSDALE'], downs: [null, 'HARROW DOWN'], gorge: [null, 'RAVENSCAR'], holloway: [null, 'BADGER HOLLOW'], mill: [null, 'CLOUGHFOLD'],
  olives: ['Ελαιώνας', 'ELAIONAS'], mani: ['Πύργοι', 'PYRGOI'], pillars: ['Μοναστήρια', 'MONASTIRIA'], ruins: ['Αρχαίο Θέατρο', 'ANCIENT THEATRE'], slate: ['Πετροχώρι', 'PETROCHORI'], rim: ['Χώρα', 'CHORA'], quay: ['Λιμάνι', 'LIMANI'],
  corniche: [null, 'PORT-MÉJEAN'], perche: [null, 'ROQUEVAL'], clue: [null, 'GORGES ROUGES'], firs: [null, 'COL DES SAPINS'], alpe: [null, 'COL DE L’AIGLE'], vignes: [null, 'LA RIBAUDE'], front: [null, 'SAINT-AUBAIN'] };
export const way = (k) => WAY[k] ?? WAY.null, wayName = (k) => way(k)[1];

export function createForks({ S, path, DS, HALF, TW, VAL, MTN, ptA, ptB, asphaltB, paintB, straw, colour, noise, hash, ch, eng, greek = () => 0, azur = () => 0, toon, canvasSign, yawAt }) {
  const C = (hex, k = 1) => new THREE.Color(hex).multiplyScalar(k), pick = (L, r) => L[Math.floor(r * 0.9999 * L.length)], key = ch('fork');
  const near = (i0, i1) => path.forks.filter((f) => !f.x && f.e >= i0 && f.F <= i1);
  // The wedge at sample i: where along the first arm's normal the other's near edge is (null: they still overlap).
  const inner = (f, i) => { const j = i - f.F, p = f.arms[0][j], q = f.arms[1][j]; if (!(p.gap > 0)) return null; const o = p.gap - HALF / Math.cos(p.h - q.h); return o > HALF + 0.02 ? o : null; };
  const P = (f, i, o, y) => { const p = f.arms[0][i - f.F]; return [p.x + Math.cos(p.h) * o, y, p.z - Math.sin(p.h) * o]; };
  // The island's surface: level by the roads, a bank in its middle that grows toward the hill.
  const heights = new Cache();
  function rise(f, i, t) { const o = inner(f, i); if (o === null) return 0; const W = o - HALF, d = Math.min(t, 1 - t) * W; if (d <= 1.15) return 0.0; const k = `${i}:${t}`; let y = heights.get(k); if (y === undefined) heights.set(k, y = Math.min((d - 1.15) * 0.42, mix(0.55, 2.3, ease(f.nose, f.a, i))) * (1 + 0.22 * noise('forkBank', i + t * 9, 5))); return y; }
  const cols = (W) => { const e = [0, 0.55, 1.15]; if (W < 3.4) return [0, 0.25, 0.5, 0.75, 1]; const n = Math.max(2, Math.ceil((W - 2.3) / 2.6)), M = Array.from({ length: n - 1 }, (_, k) => 1.15 + ((W - 2.3) * (k + 1)) / n); return [...e, ...M, W - 1.15, W - 0.55, W].map((v) => v / W); };
  const at = (f, i, t, up = 0) => { const o = inner(f, i) ?? HALF; return P(f, i, mix(HALF, o, t), 0.015 + rise(f, i, t) + up); };

  // Triangles of the second arm's road, less what lies on the first's: cut along the first arm's edge.
  function clipper(T, f) {
    const off = ([x, , z]) => { // m past the first arm's left edge
      const A = f.arms[0]; let j = clamp(Math.round((z - A[0].z) / DS), 0, A.length - 2); while (j < A.length - 2 && A[j + 1].z < z) j++; while (j > 0 && A[j].z > z) j--; let best = Infinity, d = 0;
      for (let q = Math.max(0, j - 3); q <= Math.min(A.length - 2, j + 3); q++) { const a = A[q], b = A[q + 1], ex = b.x - a.x, ez = b.z - a.z, u = clamp(((x - a.x) * ex + (z - a.z) * ez) / (ex * ex + ez * ez)), px = a.x + ex * u, pz = a.z + ez * u, l = Math.hypot(x - px, z - pz); if (l < best) { best = l; const h = mix(a.h, b.h, u); d = (x - px) * Math.cos(h) - (z - pz) * Math.sin(h); } } return d - HALF; };
    const tri = (a, b, c, col, ref, sign) => {
      const V = [a, b, c], D = V.map(off); if (D.every((d) => d >= -1e-3)) return T.tri(a, b, c, col, ref, sign); if (D.every((d) => d <= 1e-3)) return;
      const R = []; for (let n = 0; n < 3; n++) { const m = (n + 1) % 3; if (D[n] >= 0) R.push(V[n]); if (D[n] * D[m] < 0) { const t = D[n] / (D[n] - D[m]); R.push([mix(V[n][0], V[m][0], t), mix(V[n][1], V[m][1], t), mix(V[n][2], V[m][2], t)]); } }
      for (let n = 1; n + 1 < R.length; n++) T.tri(R[0], R[n], R[n + 1], col, ref, sign);
    };
    return { tri, quad: (a, b, c, d, col, ref, sign) => { tri(a, b, c, col, ref, sign); tri(a, c, d, col, ref, sign); }, p: T.p, c: T.c };
  }

  const signs = greekSigns({ toon, canvasSign, way }), azurSigns = frenchSigns({ toon, canvasSign, way }), fr = (f) => azur(f.X ?? f.F) > 0.5, gr = (f) => fr(f) || greek(f.X ?? f.F) > 0.5, ours = { S, path, DS, HALF, VAL, MTN, inner, at, P, hash, key }, greekOne = greekFork({ ...ours, signs }), frenchOne = frenchFork({ ...ours, signs: azurSigns }), attic = (f) => (fr(f) ? frenchOne : greekOne); // (greekroads.js, frenchroads.js: gr: either)
  const line = (T, A, B, w, c, y = ON) => { const dx = B[0] - A[0], dz = B[2] - A[2], l = Math.hypot(dx, dz) || 1, u = (-dz / l) * w / 2, v = (dx / l) * w / 2; T.quad([A[0] + u, y, A[2] + v], [B[0] + u, y, B[2] + v], [B[0] - u, y, B[2] - v], [A[0] - u, y, A[2] - v], c); };
  function build(i0, i1, { land, road, roadIn }) {
    for (const f of near(i0, i1)) {
      const en = eng(f.F) > 0.5, gk = gr(f), a0 = Math.max(i0, f.F), top = f.took === 1 ? f.e : f.mid + 40, a1 = Math.min(i1, top), cut = clipper(road, f), pickRoad = (i) => (i >= f.a ? roadIn : i < f.nose + 1 ? cut : road);
      if (a1 > a0) {
        asphaltB.build(a0, a1, pickRoad);
        paintB.build(a0, a1, pickRoad, (i, what) => (what === 'mid' ? i < f.nose + 3 : what === 'edge-1' ? i < f.nose : what === 'words' ? i < f.nose + 14 : false));
      }
      // Under the roof, the strip between the road and the wall's kerb: on the inner sides always; both sides of an arm that isn't gone on with, past the middle.
      for (const w of [0, 1]) for (let i = Math.max(i0, f.a); i < Math.min(i1, w === f.took ? f.b + 1 : f.mid + 40); i++) for (const s of [-1, 1]) {
        if (!(i < f.mid ? s === (w ? MTN : VAL) : w !== f.took)) continue; const pt = w ? ptB : ptA;
        land.quad(pt(i, s * HALF, 0.015), pt(i, s * (TW + 0.05), 0.015), pt(i + 1, s * (TW + 0.05), 0.015), pt(i + 1, s * HALF, 0.015), C(0x77746c, 0.96 + 0.08 * hash(key, i >> 2, s + w * 7)));
      }
      // the wedge: asphalt to the tip, then grass
      const base = asphaltB.length(f.nose).base.clone(), white = C(0xd9d8d0), worn = (n) => white.clone().lerp(base, 0.12 + 0.4 * hash(key, f.F, 700 + n));
      for (let i = Math.max(i0, f.F); i < Math.min(i1, f.a); i++) {
        const o = inner(f, i), p = inner(f, i + 1); if (o === null && p === null) continue;
        if (i < f.nose) { const O = o ?? HALF, Q = p ?? HALF; road.quad(P(f, i, HALF, Y), P(f, i, O, Y), P(f, i + 1, Q, Y), P(f, i + 1, HALF, Y), base.clone().multiplyScalar(0.97 + 0.05 * hash(key, i, 3))); road.quad(P(f, i, O - 0.1, Y - 0.03), P(f, i, O + 0.35, Y - 0.06), P(f, i + 1, Q + 0.35, Y - 0.06), P(f, i + 1, Q - 0.1, Y - 0.03), base.clone()); continue; }
        // (each row has points of its own, the same from either side, and two rows are zipped together: with points chosen strip by strip the strips came apart)
        const W0 = o - HALF, W1 = p - HALF, U = cols(W0), V = cols(W1), edge = C(gk ? DIRT : 0x7d7a5a);
        const g = (t, n) => gk ? attic(f).ground(f, i, n, t) : (Math.min(t, 1 - t) * (W0 + W1) / 2 < 0.55 ? edge.clone().lerp(C(pick(GRASS, hash(key, i, n + 40))), 0.45) : colour && !en ? straw(colour(i + 0.5, 4 + 9 * t).clone()) : C(pick(GRASS, hash(key, i, n + 40)))).multiplyScalar(0.94 + 0.12 * hash(key, i * 3, n + 90));
        for (let u = 0, v = 0; u < U.length - 1 || v < V.length - 1;) {
          const onU = v >= V.length - 1 || (u < U.length - 1 && U[u + 1] + U[u] <= V[v + 1] + V[v]), A = at(f, i, U[u]), E = at(f, i + 1, V[v]);
          if (onU) { land.tri(A, at(f, i, U[u + 1]), E, g((U[u] + U[u + 1]) / 2, u)); u++; } else { land.tri(A, at(f, i + 1, V[v + 1]), E, g((V[v] + V[v + 1]) / 2, v)); v++; }
        }
        for (const [e0, e1, out] of [[HALF, HALF, -0.35], [o, p, 0.35]]) { const q = [P(f, i, e0, 0.015), P(f, i, e0 + out, -0.05), P(f, i + 1, e1 + out, -0.05), P(f, i + 1, e1, 0.015)]; if (out > 0) land.quad(...q, edge.clone()); else land.quad(q[1], q[0], q[3], q[2], edge.clone()); } // (and tucked in under both roads)
      }
      if (f.nose >= i0 && f.nose < i1) {
        const i = f.nose, L = P(f, i, HALF - 0.245, 0), R = P(f, i, inner(f, i) + 0.245, 0), O = P(f, i, HALF, 0.015), I = P(f, i, inner(f, i), 0.015), mid = P(f, i, (HALF + inner(f, i)) / 2, 0.015), bulge = 1.5;
        const arc = (A, B, k) => Array.from({ length: 9 }, (_, q) => { const t = (q / 8) * Math.PI; return [mix(A[0], B[0], (1 - Math.cos(t)) / 2), A[1], mix(A[2], B[2], (1 - Math.cos(t)) / 2) - Math.sin(t) * k]; });
        const tip = arc(O, I, bulge - 0.4), ring = arc(L, R, bulge); for (let q = 0; q < 8; q++) { land.tri(mid, tip[q], tip[q + 1], C(pick(gk ? GRAVEL : GRASS, hash(key, i, q)), 0.95)); line(road, ring[q], ring[q + 1], 0.15, worn(q), ON); }
        // white bars across the wedge, pointing up the road, inside a white line down each side of it
        let k = 0; for (let s = i - 1.4; ; s -= 1.05, k++) { const q = Math.floor(s), u = s - q, wd = (j) => { const v = inner(f, j); return v === null ? null : v; }, e = wd(q), g = wd(q + 1); if (e === null || g === null) break; const o1 = mix(e, g, u) - 0.05, o0 = HALF + 0.05; if (o1 - o0 < 0.35) break; const V = (ss, o) => { const j = Math.floor(ss), A = P(f, j, o, ON), B = P(f, j + 1, o, ON), t = ss - j; return [mix(A[0], B[0], t), ON, mix(A[2], B[2], t)]; }, m = (o0 + o1) / 2, back = (o1 - o0) * 0.22; road.quad(V(s, o0), V(s + 0.22, o0), V(s + 0.22 - back, m), V(s - back, m), worn(20 + k)); road.quad(V(s - back, m), V(s + 0.22 - back, m), V(s + 0.22, o1), V(s, o1), worn(40 + k)); }
        // where the second arm comes back in: it gives way
        const at2 = (ss, o) => { const j = Math.floor(ss), A = ptB(j, o, ON), B = ptB(j + 1, o, ON), t = ss - j; return [mix(A[0], B[0], t), ON, mix(A[2], B[2], t)]; }, s0 = i + 1.2;
        if (gk) for (let n = 0; n < 6; n++) line(road, at2(s0, -0.3 - n * 0.7), at2(s0, -0.3 - n * 0.7 - 0.48), 0.5, worn(60 + n)); else if (en) for (const e of [0, 0.22]) for (let n = 0; n < 5; n++) line(road, at2(s0 + e, -0.35 - n * 0.85), at2(s0 + e, -0.35 - n * 0.85 - 0.55), 0.2, worn(60 + n)); else line(road, at2(s0, -0.15), at2(s0, -HALF + 0.35), 0.42, worn(60));
      }
    }
  }

  // ---- what stands there ----
  const mats = new Map(), sign = (id, w, h, draw) => { let m = mats.get(id); if (!m) mats.set(id, m = toon({ map: canvasSign(draw, w, h) })); return m; };
  const JP = '"Hiragino Sans", "Yu Gothic", "Meiryo", sans-serif', EN = '"Avenir Next", "Trebuchet MS", Arial, sans-serif';
  const fit = (g, t, x, y, px, w, font, weight = 700) => { let s = px; do g.font = `${weight} ${s}px ${font}`; while (g.measureText(t).width > w && (s -= 2) > 10); g.fillText(t, x, y); };
  const arrow = (g, X, w, head) => { g.lineWidth = w; g.lineCap = 'butt'; g.lineJoin = 'round'; g.beginPath(); X.forEach(([x, y], k) => (k ? g.lineTo(x, y) : g.moveTo(x, y))); g.stroke(); const [a, b] = X.slice(-2), l = Math.hypot(b[0] - a[0], b[1] - a[1]), u = (b[0] - a[0]) / l, v = (b[1] - a[1]) / l; g.beginPath(); g.moveTo(b[0] + u * head, b[1] + v * head); g.lineTo(b[0] - v * head * 0.95 - u * 4, b[1] + u * head * 0.95 - v * 4); g.lineTo(b[0] + v * head * 0.95 - u * 4, b[1] - u * head * 0.95 - v * 4); g.fill(); };
  const blue = (L, R) => sign(`blue${L}${R}`, 640, 420, (g, w, h) => { g.fillStyle = '#f4f6f4'; g.fillRect(0, 0, w, h); g.fillStyle = '#1f55a5'; g.beginPath(); g.roundRect(8, 8, w - 16, h - 16, 22); g.fill(); g.fillStyle = g.strokeStyle = '#f7f8f5'; arrow(g, [[320, 402], [320, 318], [206, 218]], 34, 48); arrow(g, [[320, 318], [434, 218]], 34, 48); g.textAlign = 'center'; g.textBaseline = 'middle'; for (const [k, x] of [[L, 158], [R, 482]]) { fit(g, way(k)[0], x, 78, 76, 270, JP, 800); fit(g, way(k)[1], x, 142, 34, 280, EN, 700); } });
  const both = () => sign('both', 320, 160, (g, w, h) => { g.fillStyle = '#f4f6f4'; g.fillRect(0, 0, w, h); g.fillStyle = '#1f55a5'; g.beginPath(); g.roundRect(6, 6, w - 12, h - 12, 12); g.fill(); g.fillStyle = g.strokeStyle = '#f7f8f5'; arrow(g, [[172, 82], [250, 82]], 30, 42); arrow(g, [[148, 82], [70, 82]], 30, 42); });
  const yellow = () => sign('yellowY', 256, 256, (g) => { g.fillStyle = '#efb71c'; g.fillRect(0, 0, 256, 256); g.strokeStyle = '#17150f'; g.lineWidth = 7; g.strokeRect(16, 16, 224, 224); g.save(); g.translate(128, 128); g.rotate(Math.PI / 4); g.lineWidth = 25; g.lineCap = 'butt'; g.lineJoin = 'miter'; g.strokeStyle = '#17150f'; g.beginPath(); g.moveTo(0, 74); g.lineTo(0, 10); g.lineTo(-52, -52); g.moveTo(0, 10); g.lineTo(52, -52); g.stroke(); g.restore(); });
  const map = (L, R) => sign(`map${L}${R}`, 640, 460, (g, w, h) => { g.fillStyle = '#17181a'; g.fillRect(0, 0, w, h); g.fillStyle = '#f3f2ea'; g.beginPath(); g.roundRect(9, 9, w - 18, h - 18, 20); g.fill(); g.fillStyle = g.strokeStyle = '#17181a'; arrow(g, [[320, 436], [320, 330], [208, 214]], 26, 0.1); arrow(g, [[320, 330], [432, 214]], 40, 0.1); g.textAlign = 'center'; g.textBaseline = 'middle'; for (const [k, x] of [[L, 160], [R, 480]]) fit(g, way(k)[1], x, 104, 50, 290, EN, 700); });
  const finger = (k, miles, left) => sign(`finger${k}${miles}${left}`, 640, 120, (g, w, h) => { g.fillStyle = '#f2f0e6'; g.fillRect(0, 0, w, h); g.strokeStyle = '#1a1a18'; g.lineWidth = 7; g.strokeRect(7, 7, w - 14, h - 14); g.fillStyle = '#1a1a18'; g.textBaseline = 'middle'; g.textAlign = 'left'; fit(g, way(k)[1], 26, 64, 66, 470, EN, 800); g.textAlign = 'right'; g.font = `800 66px ${EN}`; g.fillText(miles, w - 24, 64); });

  // The side a driver coming up the stem looks at is −z. left arm: arms[1], the sea's.
  function detail(i0, i1, { K, addSign, cedar, bush, grove, props, limit, heightAt, closed, tree, shrine }) {
    for (const f of path.forks) {
      if (f.x) continue; const en = eng(f.F) > 0.5, face = Math.PI, h = (q, k = 0) => hash(key, f.F * 7 + q, k + 300), left = f.kinds[1] ?? null, right = f.kinds[0] ?? null, own = (i) => i >= i0 && i < i1;
      const plate = (mat, w, hh, x, y, z, yaw, back = 0x9ea3a3) => { K.at(x, z, () => K.box(x, y, z, yaw, w, hh, 0.03, back)); addSign(mat, w - 0.01, hh - 0.01, x + Math.sin(yaw) * 0.022, y, z + Math.cos(yaw) * 0.022, yaw); };
      const beside = (i, out) => { const off = limit(i, VAL) + out, p = S(i), x = p.x + Math.cos(p.h) * off, z = p.z - Math.sin(p.h) * off; return [x, Math.min(0.1, heightAt(i, VAL, off)), z, yawAt(i) + Math.PI]; };
      if (gr(f)) { attic(f).detail(f, i0, i1, { K, addSign, tree, shrine, limit, heightAt, closed, yawAt }); bars(f); continue; }
      // before it, on the driver's left
      const s1 = f.F - 24, s2 = f.F - 52;
      if (own(s1)) { const [x, y, z, yaw] = beside(s1, 1.35); if (en) { K.at(x, z, () => { for (const q of [-0.75, 0.75]) K.tube([[x + Math.cos(yaw) * q, y - 0.3, z - Math.sin(yaw) * q, 0.045], [x + Math.cos(yaw) * q, y + 2.95, z - Math.sin(yaw) * q, 0.045]], 6, 0x7d8182); }); plate(map(left, right), 2.3, 1.65, x + Math.sin(yaw) * 0.07, 2.35, z + Math.cos(yaw) * 0.07, yaw, 0x808688); }
        else { K.at(x, z, () => { K.tube([[x, y - 0.3, z, 0.08], [x, 4.85, z, 0.07]], 8, 0xdfe0da); }); plate(blue(left, right), 2.3, 1.5, x + Math.sin(yaw) * 0.11, 3.95, z + Math.cos(yaw) * 0.11, yaw, 0x8d9396); } }
      if (own(s2) && !en) { const [x, y, z, yaw] = beside(s2, 0.95); K.at(x, z, () => K.stem(x, y, z, 2.9)); const q = 0.45 * Math.SQRT2 * 0.98; diamondPlate(x + Math.sin(yaw) * 0.075, y + 2.45, z + Math.cos(yaw) * 0.075, yaw, 0.9, q); }
      // round the tip
      const tip = f.nose, at0 = (t, i = tip, up = 0) => at(f, i, t, up);
      if (own(tip)) {
        if (en) {
          const [x, y, z] = at0(0.5, tip + 2), R = (y0, y1, r, c) => K.tube([[x, y0, z, r], [x, y1, z, r]], 8, c); K.at(x, z, () => { R(y - 0.3, y + 0.35, 0.1, 0x20211f); for (let q = 0; q < 7; q++) R(y + 0.35 + q * 0.32, y + 0.35 + (q + 1) * 0.32, 0.055, q & 1 ? 0x20211f : 0xefece2); K.tube([[x, y + 2.59, z, 0.055], [x, y + 3.2, z, 0.05], [x, y + 3.26, z, 0.08], [x, y + 3.32, z, 0.05]], 8, 0xefece2); for (let q = 0; q < 12; q++) { const a = (q / 12) * 6.2832, b = ((q + 1) / 12) * 6.2832, c = (r, t, d) => [x + Math.cos(t) * r, y + 3.55 + Math.sin(t) * r, z + d]; for (const d of [-0.025, 0.025]) K.quad(...(d < 0 ? [c(0.13, a, d), c(0.23, a, d), c(0.23, b, d), c(0.13, b, d)] : [c(0.13, b, d), c(0.23, b, d), c(0.23, a, d), c(0.13, a, d)]), 0xefece2); K.quad(c(0.23, a, 0.025), c(0.23, b, 0.025), c(0.23, b, -0.025), c(0.23, a, -0.025), 0xc9c6bb); } });
          const arm = (k, miles, sg, yy) => { const yaw = Math.PI - sg * 0.42, L = 1.25, cx = x + sg * (L / 2 + 0.05) * Math.cos(0.42), cz = z + (L / 2 + 0.05) * Math.sin(0.42); for (const back of [0, Math.PI]) plate(finger(k, miles, sg > 0), L, 0.25, cx + Math.sin(yaw + back) * 0.012, yy, cz + Math.cos(yaw + back) * 0.012, yaw + back, 0x5f6260); }; arm(left, `${2 + Math.floor(h(1) * 7)}${h(2) < 0.5 ? '½' : ''}`, 1, y + 2.95); arm(right, `${2 + Math.floor(h(3) * 7)}`, -1, y + 2.68);
        } else {
          for (const [t, i] of [[0.5, tip - 0.4], [0.12, tip + 0.6], [0.88, tip + 0.6]]) { const j = Math.floor(i), u = i - j, A = P(f, j, mix(HALF, inner(f, j) ?? HALF, t), 0.02), B = P(f, j + 1, mix(HALF, inner(f, j + 1) ?? HALF, t), 0.02), x = mix(A[0], B[0], u), z = mix(A[2], B[2], u); K.at(x, z, () => K.tube([[x, -0.02, z, 0.13], [x, 0.05, z, 0.12], [x, 0.09, z, 0.045], [x, 0.4, z, 0.042], [x, 0.41, z, 0.05], [x, 0.52, z, 0.05], [x, 0.53, z, 0.042], [x, 0.78, z, 0.04]], 8, (q) => (q === 4 || q === 5 ? 0xf3f2ea : 0xe0601c))); K.dot(x, 0.47, z - 0.06, 0xfff2d8, [x, z]); }
          const [x, y, z] = at0(0.5, tip + 2); K.at(x, z, () => { for (const q of [-0.5, 0.5]) K.tube([[x + q, y - 0.3, z, 0.035], [x + q, y + 1.45, z, 0.035]], 6, 0xc9cac5); }); plate(both(), 1.5, 0.75, x, y + 1.1, z - 0.06, face, 0x8d9396);
        }
      }
      // its two sides: a rail (Japan), a dry stone wall (England)
      const off = (i, w) => { const W = inner(f, i) - HALF, t = (w ? W - 1.0 : 1.0) / W; return [at(f, i, clamp(t, 0.02, 0.98)), t]; };
      for (const w of [0, 1]) for (let i = Math.max(i0, tip + 2); i < Math.min(i1, f.a); i++) {
        const [p] = off(i, w), [q] = off(i + 1, w), A = f.arms[w][i - f.F], sg = w ? -1 : 1, n = [-Math.cos(A.h) * sg, Math.sin(A.h) * sg]; p[1] = q[1] = 0;
        if (!en) { const a = { p, n }, b = { p: q, n }; K.rail(a, b, 'white', 0.96 + 0.05 * h(10 + w, i >> 1)); if (((i - tip) & 1) === 0) K.post(a); if ((i - tip) % 4 === 0) K.reflector(a, w ? 0xff8a1c : 0xfff6e2); if (i === tip + 2) K.railEnd(a, [(p[0] - q[0]) / Math.hypot(p[0] - q[0], p[2] - q[2]), (p[2] - q[2]) / Math.hypot(p[0] - q[0], p[2] - q[2])], 'white', true); }
        else for (let k = 0; k < 2; k++) for (let r = 0; r < 4; r++) { const t = (k + 0.5 + 0.12 * (r & 1)) / 2, x = mix(p[0], q[0], t), z = mix(p[2], q[2], t), yaw = Math.atan2(q[0] - p[0], q[2] - p[2]) + Math.PI / 2, tp = r === 3; K.at(x, z, () => K.box(x, 0.12 + r * 0.24 + (tp ? 0.02 : 0), z, yaw, 1.02, tp ? 0.2 : 0.25, 0.5 - 0.05 * r + (tp ? 0.1 : 0), new THREE.Color(pick(tp ? COPING : STONE, h(20 + r + w * 5, i * 2 + k))).multiplyScalar(0.92 + 0.14 * h(30 + r, i * 2 + k)).getHex(), tp ? 0 : 0.02 * (h(40 + r, i * 2 + k) - 0.5))); }
        if (en && i === tip + 2) { const x = p[0], z = p[2] - 0.9; K.board(x, 0, z, Math.PI, !!w, { gb: true, low: 0.55 }); }
      }
      // what grows on it: scrub along the rails, trees from where there is room for one
      for (let i = Math.max(i0, tip + 4); i < Math.min(i1, f.a - 3); i++) {
        const W = inner(f, i) - HALF; if (W < 4.4) continue;
        for (let k = 0; k < 3; k++) if (h(50 + k, i) < 0.62) { const t = clamp((1.75 + (W - 3.5) * h(60 + k, i)) / W, 1.7 / W, 1 - 1.7 / W), [x, y, z] = at(f, i, t), r = 0.45 + 0.5 * h(70 + k, i); bush(x, y + r * 0.35, z, r, h(80 + k, i)); }
        if (W > 6.4 && (i - tip) % 3 === 0) for (let k = 0; k * 4.2 < W - 5.6; k++) if (h(90 + k, i) < 0.86) { const t = (2.8 + k * 4.2 + 1.2 * h(100 + k, i)) / W, [x, y, z] = at(f, i, clamp(t, 2.6 / W, 1 - 2.6 / W)); en ? grove(x, y - 0.25, z, h(110 + k, i)) : cedar(x, y - 0.25, z); }
      }
      // shut: barriers across the arm that isn't the road just now
      bars(f);
    }
    function bars(f) { const own = (i) => i >= i0 && i < i1;
      if (closed()) { const w = 1 - f.took, i = f.nose + 7; if (own(i)) for (let k = -1; k <= 1; k++) { const pt = w ? ptB : ptA, [x, , z] = pt(i, k * 2.7, 0), yaw = f.arms[w][i - f.F].h + Math.PI; K.at(x, z, () => { for (const e of [-1, 1]) K.tube([[x + e * Math.cos(yaw) * 1.05, 0, z - e * Math.sin(yaw) * 1.05, 0.04], [x + e * Math.cos(yaw) * 1.05, 1.12, z - e * Math.sin(yaw) * 1.05, 0.04]], 5, 0xb9bcb8); for (const y of [0.55, 0.95]) for (let q = 0; q < 8; q++) { const u = -1.2 + (q + 0.5) * 0.3; K.box(x + Math.cos(yaw) * u, y, z - Math.sin(yaw) * u, yaw, 0.3, 0.2, 0.05, q & 1 ? 0x1f1e1b : 0xeab722); } }); } }
    }
    function diamondPlate(x, y, z, yaw, s, r) { K.at(x, z, () => { const c = Math.cos(yaw), q = Math.sin(yaw), v = (a, b, d) => [x + c * a + q * d, y + b, z - q * a + c * d]; K.quad(v(0, r, -0.03), v(r, 0, -0.03), v(0, -r, -0.03), v(-r, 0, -0.03), 0x9ea3a3); }); addSign(yellow(), s, s, x, y, z, yaw, Math.PI / 4); }
  }

  const lamps = (i0, i1) => path.forks.filter((f) => !f.x && !fr(f) && (gr(f) || eng(f.F) <= 0.5) && f.nose + (gr(f) ? 3 : 5) >= i0 && f.nose + (gr(f) ? 3 : 5) < i1).map((f) => (gr(f) ? [...at(f, f.nose + 3, 0.5), -0.25, -0.97, 'wood'] : at(f, f.nose + 5, 0.5)));

  // ---- what is hit there ----
  const boxes = new Cache();
  function solids(f) { let L = boxes.get(f.F); if (!L) { const p = P(f, f.nose, (HALF + inner(f, f.nose)) / 2, 0); boxes.set(f.F, L = [{ x: p[0], z: p[2] + 1.2, ax: 0, az: 1, hl: 1.6, hw: 0.85 }]); } return L; }
  function hit(f, x, z) { let w = null; for (const b of solids(f)) { const u = z - b.z, v = x - b.x, pu = b.hl - Math.abs(u), pv = b.hw - Math.abs(v); if (!(pu > 0 && pv > 0)) continue; const pen = Math.min(pu, pv); if (!w || pen > w.pen) w = pu < pv ? { nx: 0, nz: Math.sign(u) || 1, pen, rock: false, kind: 'post' } : { nx: Math.sign(v) || 1, nz: 0, pen, rock: false, kind: 'post' }; } return w; }
  // For the lab and the map: [{ m, nose, mouth, took, kinds }].
  const marks = () => path.forks.map((f) => ({ m: f.F * DS, nose: f.nose * DS, mouth: f.a * DS, mid: f.mid * DS, end: f.b * DS, took: f.took, ways: f.kinds.map((k) => wayName(k ?? null)), ...(f.x ? { x: true, X: f.X * DS, mouthB: f.b0 * DS, midB: f.m0 * DS, endB: f.a0 * DS, tookB: f.tookB } : null) })); // (x: a crossroads, the same behind it)
  return { signs, azurSigns, build, detail, lamps, solids, hit, inner, marks, at, dispose: () => { signs.dispose(); azurSigns.dispose(); for (const m of mats.values()) { m.map?.dispose(); m.dispose(); } } };
}
