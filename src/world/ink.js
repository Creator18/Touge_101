import * as THREE from 'three';
import { FX, CUT_PARS } from '../render/fx.js';

// The scenery's ink lines, drawn as a manga background is (design/manga-lines): a firm outer line, thinner lines
// inside, heavier on the shaded side, thinner and fewer with distance, broken and tapered. Thinner than the car's.
//
//   const geo = yield* inkEdges(geometry, { crease, contour, leaf })   every edge that may need a line, as instances
//   new THREE.Mesh(geo, inkMaterial(CL))                               one draw per piece of road
//   INK.h.value = drawing buffer's height each frame;  INK.sun, INK.reach
//
// An edge is stored once: its two ends, the normals of its two faces, how much room its faces leave it. The vertex
// shader sees which of the two faces look at the camera: one of them, it is an outer line; both, an inner one (only
// where they meet at more than `crease` degrees); neither, nothing is drawn. So no second drawing of the shapes.

export const INK = {
  h: { value: 720 },                         // px, the picture's height
  sun: { value: new THREE.Vector3(0, 1, 0) },
  reach: { value: 1 },                       // how far lines carry: 1 on a clear day, less in rain, snow and fog
  share: { value: 1 },                       // width, all lines
  bare: { value: 0 },                        // winter: the leaves are down, and their lines with them
};

// Corners are rounded to 2 mm and numbered through a table of whole numbers, edges are pairs of those numbers: no text
// keys and no small objects. The working arrays are kept for the next call; two calls half done have their own.
const spare = [];
const take = (tris) => {
  const at = spare.findIndex((w) => w.tris >= tris); if (at >= 0) return spare.splice(at, 1)[0];
  let cap = 4096; while (cap < tris) cap *= 2; const slots = cap * 8, E = cap * 3; // (tables at most 3/8 full)
  return { tris: cap, mask: slots - 1, qx: new Int32Array(E), qy: new Int32Array(E), qz: new Int32Array(E), vt: new Int32Array(slots), ea: new Int32Array(E), eb: new Int32Array(E), et: new Int32Array(slots), open: new Uint8Array(E),
    f: new Float32Array(cap * 9), s: new Float32Array(cap * 18), hi: new Float32Array(E),
    // what is kept: ends (corner numbers and where to read them), normals, room, kind; and for each corner its first two lines
    va: new Int32Array(E), vb: new Int32Array(E), pa: new Int32Array(E), pb: new Int32Array(E), na: new Float32Array(cap * 9), nb: new Float32Array(cap * 9), r0: new Float32Array(E), r1: new Float32Array(E), kind: new Uint8Array(E),
    deg: new Uint8Array(E), l0: new Int32Array(E), l1: new Int32Array(E) };
};
const room = (m) => Math.max(0, Math.min(255, Math.round(Math.log2(Math.max(m, 0.01) / 0.01) * 24)));

export function* inkEdges(geo, { crease = 24, contour = 9, leaf = false, foot = null } = {}) {
  const p = geo.attributes.position, idx = geo.index, n = idx ? idx.count : p.count, cosT = Math.cos((crease * Math.PI) / 180), cosC = Math.cos((contour * Math.PI) / 180);
  const P = p.array, N = idx ? null : geo.attributes.normal?.array ?? null; // (the normals faces are shaded with: a crease shaded smooth gets no inner line)
  const w = take(Math.ceil(n / 3)), { mask, qx, qy, qz, vt, ea, eb, et, open, f, s, hi, va, vb, pa, pb, na, nb, r0, r1, kind, deg, l0, l1 } = w; vt.fill(0); et.fill(0);
  const an = foot && geo.attributes.anchor?.array, feet = [], levels = new Map(); // (foot: the ground's height at a thing's own place)
  let corners = 0, edges = 0, L = 0; const id = [0, 0, 0], o = [0, 0, 0];
  for (let t = 0; t < n; t += 3) {
    if (t % 6144 === 6141) yield 'ink';
    for (let k = 0; k < 3; k++) o[k] = (idx ? idx.getX(t + k) : t + k) * 3;
    const a = o[0], b = o[1], c = o[2], ux = P[b] - P[a], uy = P[b + 1] - P[a + 1], uz = P[b + 2] - P[a + 2], vx = P[c] - P[a], vy = P[c + 1] - P[a + 1], vz = P[c + 2] - P[a + 2];
    let nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nz = ux * vy - uy * vx; const len = Math.sqrt(nx * nx + ny * ny + nz * nz);
    if (!(len > 1e-9)) continue;
    const il = 1 / len; nx *= il; ny *= il; nz *= il;
    if (an && ny < 0.6 && ny > -0.6) { // where an upright face goes into the ground
      const at = a / 3 * 2, key = Math.round(an[at] * 20) * 4194304 + Math.round(an[at + 1] * 20); let y = levels.get(key); if (y === undefined) levels.set(key, y = foot(an[at], an[at + 1]));
      const lowest = Math.min(P[a + 1], P[b + 1], P[c + 1]), top = Math.max(P[a + 1], P[b + 1], P[c + 1]);
      if (lowest < y - 0.01 && top > y + 0.12) {
        const cut = []; for (let k = 0; k < 3; k++) { const A = o[k], B = o[(k + 1) % 3], h0 = P[A + 1] - y, h1 = P[B + 1] - y; if (h0 * h1 < 0) { const f = h0 / (h0 - h1); cut.push(P[A] + (P[B] - P[A]) * f, P[A + 2] + (P[B + 2] - P[A + 2]) * f); } }
        if (cut.length === 4 && Math.hypot(cut[2] - cut[0], cut[3] - cut[1]) > 0.04) feet.push(cut[0], y, cut[1], cut[2], y, cut[3], nx, ny, nz);
      }
    }
    for (let k = 0; k < 3; k++) {
      const x = Math.round(P[o[k]] * 500) | 0, y = Math.round(P[o[k] + 1] * 500) | 0, z = Math.round(P[o[k] + 2] * 500) | 0;
      let h = (Math.imul(x, 73856093) ^ Math.imul(y, 19349663) ^ Math.imul(z, 83492791)); h = (h ^ (h >>> 15)) & mask;
      let v; while ((v = vt[h]) !== 0 && (qx[v - 1] !== x || qy[v - 1] !== y || qz[v - 1] !== z)) h = (h + 1) & mask;
      if (v === 0) { qx[corners] = x; qy[corners] = y; qz[corners] = z; deg[corners] = 0; v = vt[h] = ++corners; }
      id[k] = v;
    }
    for (let k = 0; k < 3; k++) {
      const k1 = (k + 1) % 3, v0 = id[k], v1 = id[k1], lo = v0 < v1 ? v0 : v1, up = v0 < v1 ? v1 : v0; if (v0 === v1) continue;
      let h = Math.imul(lo, 0x9e3779b1) ^ Math.imul(up, 0x85ebca6b); h = (h ^ (h >>> 13)) & mask;
      let e; while ((e = et[h]) !== 0 && (ea[e - 1] !== lo || eb[e - 1] !== up)) h = (h + 1) & mask;
      if (e === 0) { ea[edges] = lo; eb[edges] = up; open[edges] = 0; e = et[h] = ++edges; }
      const q = e - 1, F = q * 3, G = q * 6, A = o[k], B = o[k1], ex = P[B] - P[A], ey = P[B + 1] - P[A + 1], ez = P[B + 2] - P[A + 2], tall = len / Math.sqrt(ex * ex + ey * ey + ez * ez); // (the face's height over this edge)
      if (!open[q]) {
        open[q] = 1; f[F] = nx; f[F + 1] = ny; f[F + 2] = nz; hi[q] = tall;
        if (N) for (let u = 0; u < 2; u++) { const g = G + ((u ? v1 : v0) === lo ? 0 : 3), m = u ? B : A; s[g] = N[m]; s[g + 1] = N[m + 1]; s[g + 2] = N[m + 2]; }
        continue;
      }
      open[q] = 0;
      const cos = f[F] * nx + f[F + 1] * ny + f[F + 2] * nz; if (cos > cosC) continue;
      const C = o[(k + 2) % 3], out = f[F] * (P[C] - P[A]) + f[F + 1] * (P[C + 1] - P[A + 1]) + f[F + 2] * (P[C + 2] - P[A + 2]) < 0; // (an edge that sticks out; one that turns in is never an outer line)
      let sharp = !leaf && cos < cosT;
      if (sharp && N) { const g = G + (v0 === lo ? 0 : 3), m = A; if (s[g] * N[m] + s[g + 1] * N[m + 1] + s[g + 2] * N[m + 2] > cosT) sharp = false; }
      if (!sharp && !out) continue;
      va[L] = v0; vb[L] = v1; pa[L] = A; pb[L] = B; const K = L * 3; na[K] = f[F]; na[K + 1] = f[F + 1]; na[K + 2] = f[F + 2]; nb[K] = nx; nb[K + 1] = ny; nb[K + 2] = nz;
      r0[L] = Math.min(hi[q], tall); r1[L] = Math.max(hi[q], tall); kind[L] = sharp ? (out ? 0 : 2) : 1;
      for (const v of [v0 - 1, v1 - 1]) { if (deg[v] === 0) l0[v] = L; else if (deg[v] === 1) l1[v] = L; if (deg[v] < 250) deg[v]++; }
      L++;
    }
  }
  yield 'ink';
  // Straight runs become one line, so a wall's edge is one stroke and not one for each of its triangles.
  const T = L + feet.length / 9, ends = new Float32Array(T * 6), dirs = new Int8Array(T * 8), info = new Uint8Array(T * 4), gone = open; gone.fill(0, 0, L); let M = 0;
  for (let i = 0; i < L; i++) {
    if (i % 4096 === 4095) yield 'ink';
    if (gone[i]) continue; gone[i] = 1;
    let A = pa[i], B = pb[i], cA = va[i], cB = vb[i], lo = r0[i], up = r1[i]; const K = i * 3, dx = P[B] - P[A], dy = P[B + 1] - P[A + 1], dz = P[B + 2] - P[A + 2], il = 1 / Math.sqrt(dx * dx + dy * dy + dz * dz), X = dx * il, Y = dy * il, Z = dz * il;
    for (let way = 0; way < 2; way++) for (let guard = 0; guard < 400; guard++) {
      const v = (way ? cA : cB) - 1; if (deg[v] !== 2) break;
      const j = l0[v] === i || gone[l0[v]] ? l1[v] : l0[v]; if (gone[j] || kind[j] !== kind[i]) break;
      const J = j * 3, at = va[j] - 1 === v, sg = at === !way ? 1 : -1, ex = (P[pb[j]] - P[pa[j]]) * sg, ey = (P[pb[j] + 1] - P[pa[j] + 1]) * sg, ez = (P[pb[j] + 2] - P[pa[j] + 2]) * sg;
      if ((ex * X + ey * Y + ez * Z) / Math.sqrt(ex * ex + ey * ey + ez * ez) < 0.9994) break;
      const same = na[K] * na[J] + na[K + 1] * na[J + 1] + na[K + 2] * na[J + 2], cross = na[K] * nb[J] + na[K + 1] * nb[J + 1] + na[K + 2] * nb[J + 2]; if (Math.max(same, cross) < 0.985) break;
      gone[j] = 1; lo = Math.max(lo, r0[j]); up = Math.max(up, r1[j]);
      const far = at ? pb[j] : pa[j], cf = at ? vb[j] : va[j]; if (way) { A = far; cA = cf; } else { B = far; cB = cf; }
    }
    const e = M * 6, d = M * 8, q = M * 4; for (let k = 0; k < 3; k++) { ends[e + k] = P[A + k]; ends[e + 3 + k] = P[B + k]; dirs[d + k] = Math.round(na[K + k] * 127); dirs[d + 4 + k] = Math.round(nb[K + k] * 127); }
    info[q] = kind[i] + (deg[cA - 1] === 1 ? 4 : 0) + (deg[cB - 1] === 1 ? 8 : 0) + (leaf ? 16 : 0);
    info[q + 1] = (Math.imul(qx[cA - 1] + qx[cB - 1], 7349) ^ Math.imul(qy[cA - 1] + qy[cB - 1], 9151) ^ Math.imul(qz[cA - 1] + qz[cB - 1], 6271)) >>> 3 & 255; info[q + 2] = room(lo); info[q + 3] = room(up); M++;
  }
  for (let i = 0; i < feet.length; i += 9, M++) {
    for (let k = 0; k < 6; k++) ends[M * 6 + k] = feet[i + k] + (k % 3 === 1 ? 0.02 : 0); for (let k = 0; k < 8; k++) dirs[M * 8 + k] = k % 4 === 3 ? 0 : Math.round(feet[i + 6 + (k % 4)] * 127);
    info[M * 4] = 3; info[M * 4 + 1] = Math.round(feet[i] * 37 + feet[i + 2] * 53) & 255; info[M * 4 + 2] = info[M * 4 + 3] = 255;
  }
  if (spare.length < 4) spare.push(w);
  if (!M) return null;
  // The large outer edges first: all that is left to see from FAR on, so a far piece draws only those (userData.far).
  let far = 0; const order = new Uint32Array(M); { const big = new Uint8Array(M); let small = 0;
    for (let q = 0; q < M; q++) { const e = q * 6, kd = info[q * 4] & 3; if (!leaf && kd < 2 && info[q * 4 + 3] > 100 && Math.hypot(ends[e + 3] - ends[e], ends[e + 4] - ends[e + 1], ends[e + 5] - ends[e + 2]) > 0.4) { big[q] = 1; far++; } }
    for (let q = 0, a = 0; q < M; q++) order[big[q] ? a++ : far + small++] = q; }
  yield 'ink';
  const E2 = new Float32Array(M * 6), D2 = new Int8Array(M * 8), I2 = new Uint8Array(M * 4);
  for (let q = 0; q < M; q++) { const o = order[q]; for (let k = 0; k < 6; k++) E2[q * 6 + k] = ends[o * 6 + k]; for (let k = 0; k < 8; k++) D2[q * 8 + k] = dirs[o * 8 + k]; for (let k = 0; k < 4; k++) I2[q * 4 + k] = info[o * 4 + k]; }
  const g = new THREE.InstancedBufferGeometry(); g.instanceCount = M; g.userData = { all: M, far }; g.setDrawRange(0, 6); // (the quad's corners come from the vertex number)
  const I = new THREE.InstancedInterleavedBuffer(E2, 6), D = new THREE.InstancedInterleavedBuffer(D2, 8);
  g.setAttribute('iA', new THREE.InterleavedBufferAttribute(I, 3, 0)); g.setAttribute('iB', new THREE.InterleavedBufferAttribute(I, 3, 3));
  g.setAttribute('nA', new THREE.InterleavedBufferAttribute(D, 3, 0, true)); g.setAttribute('nB', new THREE.InterleavedBufferAttribute(D, 3, 4, true));
  g.setAttribute('iK', new THREE.InstancedBufferAttribute(I2, 4));
  return g;
}

export function inkMaterial() {
  const m = new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, side: THREE.DoubleSide, fog: true,
    uniforms: { ...THREE.UniformsUtils.clone(THREE.UniformsLib.fog), uH: INK.h, uSun: INK.sun, uReach: INK.reach, uShare: INK.share, uBare: INK.bare, fxCutA: FX.cutA, fxCutB: FX.cutB, fxCutOn: FX.cutOn },
    vertexShader: /* glsl */ `
      attribute vec3 iA, iB, nA, nB; attribute vec4 iK;
      uniform float uH, uReach, uShare, uBare; uniform vec3 uSun;
      varying vec3 vFxWorld; varying vec4 vL; varying vec3 vE; varying float vFog;
      void main() {
        gl_Position = vec4(2.0, 2.0, 2.0, 1.0); // (nothing drawn, unless it gets to the end)
        vec3 a = (modelMatrix * vec4(iA, 1.0)).xyz, b = (modelMatrix * vec4(iB, 1.0)).xyz, ca = cameraPosition - a;
        float K = iK.x, leaf = step(15.5, K); K -= leaf * 16.0; float freeB = step(7.5, K); K -= freeB * 8.0; float freeA = step(3.5, K); K -= freeA * 4.0;
        float da = length(ca), db = distance(cameraPosition, b), near = min(da, db), ia = 1.0 / max(da, 0.01), fa = dot(nA, ca) * ia, fb = dot(nB, ca) * ia; // (which of its two faces look this way)
        if (fa <= 0.0 && fb <= 0.0) return;
        bool foot = K > 2.5, outer = foot || fa <= 0.0 || fb <= 0.0;
        if (foot ? false : outer ? K > 1.5 : K > 0.5 && K < 1.5) return;
        if (leaf * uBare > 0.5) return;
        float rnd = iK.y / 255.0, end = (foot ? 140.0 : outer ? leaf > 0.5 ? 130.0 : 360.0 : 150.0) * (0.85 + 0.3 * rnd) * uReach, P = projectionMatrix[1][1], S = uH / 720.0;
        if (near > end) return;
        // in view space, cut at the camera, and drawn a little nearer so it does not sink into its own faces
        vec4 va = viewMatrix * vec4(a, 1.0), vb = viewMatrix * vec4(b, 1.0); float lenM = distance(a, b), t0 = 0.0, t1 = 1.0;
        if (va.z > -0.2 && vb.z > -0.2) return;
        if (va.z > -0.2) { t0 = (va.z + 0.2) / (va.z - vb.z); va = mix(va, vb, t0); } else if (vb.z > -0.2) { t1 = (va.z + 0.2) / (va.z - vb.z); vb = mix(va, vb, t1); }
        int id = gl_VertexID; float end1 = id == 2 || id == 3 || id == 5 ? 1.0 : 0.0, side = id == 1 || id == 4 || id == 5 ? 1.0 : -1.0; // (0 1 2, 3 4 5)
        vec4 v = end1 > 0.5 ? vb : va; float d = max(length(v.xyz), 0.2), perM = uH * 0.5 * P / d;
        // width: outer over inner, shaded side over lit side, slowly thinner with distance, never more than its faces have room for
        float lit = smoothstep(0.0, 0.35, dot(fa > fb ? nA : nB, uSun)), edge = outer ? 1.0 : 1.0 - smoothstep(0.0, 0.14, min(fa, fb)) * step(K, 0.5);
        if (!outer && K > 1.5) edge = 0.0;
        float w = mix(1.15, 2.2 * mix(1.0, 0.62, lit), edge) * S * uShare * min(1.0, sqrt(20.0 / d));
        if (foot) { lit *= 0.5; w = max(1.6 * S, (0.05 + 0.05 * rnd) * perM); } // (a real width on the ground: uneven, black)
        float gap = 0.01 * exp2((outer ? iK.w : iK.z) / 24.0) * perM; w = min(w, 0.45 * gap);
        vec4 pa = projectionMatrix * va, pb = projectionMatrix * vb; vec2 asp = vec2(P / projectionMatrix[0][0], 1.0), sa = pa.xy / pa.w * asp, sb = pb.xy / pb.w * asp, dir = sb - sa; float lenP = length(dir) * uH * 0.5; if (lenP < 0.3) return; dir /= length(dir);
        float al = 1.0 - smoothstep(0.5 * end, end, d); al *= outer ? smoothstep(1.0, 3.0, gap / S) * smoothstep(0.6, 2.5, lenP / S) : smoothstep(3.0, 7.0, gap / S) * smoothstep(5.0, 14.0, lenP / S);
        float px = max(w, 1.25); al *= w / px; // (fainter, never thinner than a pixel: thin lines sparkle)
        if (al < 0.02) return;
        v.xyz *= 1.0 - (0.003 + px / perM / d * 0.7); vec4 q = projectionMatrix * v;
        float hf = px * 0.5 + 0.75, along = (end1 > 0.5 ? 1.0 - freeB : -(1.0 - freeA)) * px * 0.35;
        q.xy += (vec2(-dir.y, dir.x) * side * hf + dir * along) / asp * 2.0 / uH * q.w;
        gl_Position = q;
        vFxWorld = mix(a, b, mix(t0, t1, end1)); vL = vec4(mix(t0, t1, end1), side * hf, px * 0.5, al); vE = vec3(freeA + freeB * 2.0 + (outer ? 4.0 : 0.0) + (outer && lit > 0.5 ? 8.0 : 0.0), rnd, lenP / S); vFog = -v.z; 
      }`,
    fragmentShader: /* glsl */ `
      varying vec4 vL; varying vec3 vE; varying float vFog; uniform vec3 fogColor; uniform float fogNear, fogFar;
      ${CUT_PARS}
      void main() {
        if (fxCut()) discard;
        float k = floor(vE.x + 0.5), light = step(7.5, k); k -= light * 8.0; float outer = step(3.5, k); k -= outer * 4.0; float fB = step(1.5, k), fA = k - fB * 2.0;
        float t = vL.x, r = vE.y, r2 = fract(r * 17.31), r3 = fract(r * 43.77), h = vL.z;
        h *= 1.0 + 0.16 * sin(t * (3.0 + 5.0 * r2) + r * 40.0) * (1.0 - 0.5 * outer);
        h *= mix(1.0, smoothstep(0.0, 0.2, t), fA) * mix(1.0, smoothstep(0.0, 0.2, 1.0 - t), fB);
        // breaks: most inner lines once or twice, a lit outer line now and then, a shaded one never
        float want = outer > 0.5 ? light * step(r2, 0.35) * step(90.0, vE.z) : step(r2, 0.72) * step(34.0, vE.z), soft = clamp(14.0 / vE.z, 0.02, 0.16);
        float g1 = abs(t - 0.18 - 0.64 * r3) - 0.03 - 0.07 * r; h *= mix(1.0, smoothstep(0.0, soft, g1), want);
        float g2 = abs(t - fract(0.5 + 0.18 + 0.64 * r3)) - 0.02 - 0.05 * r2; h *= mix(1.0, smoothstep(0.0, soft, g2), want * (1.0 - outer) * step(0.45, r) * step(90.0, vE.z));
        float a = clamp(h + 0.5 - abs(vL.y), 0.0, 1.0) * min(1.0, h * 4.0) * vL.w * 0.92 * (1.0 - smoothstep(fogNear, fogFar, vFog));
        if (a < 0.01) discard;
        gl_FragColor = vec4(0.0075, 0.0052, 0.0037, a);
        #include <colorspace_fragment>
      }`,
  });
  m.userData.outlineParameters = { visible: false }; m.userData.fxCut = true;
  return m;
}
