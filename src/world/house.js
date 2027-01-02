import * as THREE from 'three';
import { Solid } from './solid.js';
import { ROOMS, setRooms } from './hours.js';
import { SKY } from './sky.js';

// Old houses and what stands on their plots (upgrade items 59 to 63; design/zones/tiled-house.md, thatched-farmhouse.md, storehouse.md,
// open-air-bath.md, garden-wall.md). World.js says where; every choice comes from the r(n) it hands in (0 to 1, the same each time).
//
//   const houses = createHouses({ toon, CL });          houses.update(t)   the steam
//   const K = houses.kit();        one a chunk; K.B → Solid for the chunk's Props, K.meshes() → paper windows, bath water, steam
//   K.place(x, y, z, yaw)          then, in that frame (u right as seen from the front, w toward the front, v = 0 the yard):
//   K.old({ W, D, kind: 'hipgable' | 'gable' | 'hip' | 'two', roof, porch, r })      K.farm({ W, D, ridge, r })
//   K.kura({ kind: 'white' | 'black', r })      K.wood({ L, r })      K.bath({ kind: 'green' | 'tub' | 'milky', r, gy })
//   K.yard({ u0, u1, w0, w1, ground: (u, w) => v, r })      K.front({ … })      K.stones(…)      K.roof(…)  tiles in ribs down the slope
//   K.steam(u, v, w, { n, size, smoke })

const mix = (a, b, t) => a + (b - a) * t, clamp = (x, a, b) => Math.max(a, Math.min(b, x)), C = new THREE.Color(), dim = (hex, k) => C.set(hex).multiplyScalar(k).getHex();
const WOOD = 0x3a3026, DARK = 0x1d1916, OLDW = 0x4e4337, BOARD = 0x5f4c3a, PLASTER = 0xdcd6c8, MUD = 0xa5834f, STONE = [0x9a9488, 0x857c6c, 0x77756f, 0xa8a294, 0x8f8a7c], JOINT = 0x3f3c34, MOSS = 0x56603a, FOOT = 0x8c877b, BAMBOO = 0xa89a5e;
const TAU = Math.PI * 2, LIT = 0xffffff, DIM = 0x00ffff; // (paper: red = lit at night, green = how bright by day)

export function createHouses({ toon, CL }) {
  // Paper in a window: pale in the shade by day, warm at night where someone is in.
  const paper = new THREE.MeshBasicMaterial({ vertexColors: true }); paper.userData.outlineParameters = { visible: false };
  paper.onBeforeCompile = (s) => {
    ROOMS.uniforms(s, CL); // (a paper window keeps its own hours: hours.js; lanterns and the rest go by the street lamps)
    s.vertexShader = ROOMS.decl + s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>' + ROOMS.body('step(0.5, color.r)', 'vec3(1.0, 0.56, 0.2)', 0));
    s.fragmentShader = 'uniform float uLamps;\n' + ROOMS.frag + s.fragmentShader.replace('#include <opaque_fragment>', `vec3 dayPaper = vec3(0.5, 0.46, 0.37) * vColor.g;
      outgoingLight = vRoom.x < -0.5 ? mix(dayPaper, mix(vec3(0.02, 0.022, 0.035), vec3(1.0, 0.56, 0.2), vColor.r), uLamps) : vRoom.x > 0.5 ? max(vLamp, dayPaper * (1.0 - uLamps)) : mix(dayPaper, vec3(0.02, 0.022, 0.035), uLamps);
      #include <opaque_fragment>`);
  };
  const pool = toon({ vertexColors: true }); pool.userData.outlineParameters = { visible: false };
  // Steam and smoke: solid faceted lumps in a row, as the sky's clouds are drawn and in their colours of the hour (sky.js SKY): they swell, slide off with the wind and
  // shrink away to nothing; never see-through. All in the vertex shader.
  // (aS.z: 1 steam, 2 a farm's smoke, 3 and more a chimney's, by the hearth's own number: lit in the cold months, in the morning and from late afternoon. uWind: m/s, which way the real wind blows.)
  const uT = { value: 0 }, uWind = { value: new THREE.Vector2() };
  const steamMat = new THREE.MeshBasicMaterial({ color: 0xffffff }); steamMat.userData.outlineParameters = { visible: false };
  steamMat.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, { uT, uWind, uHour: CL.uHour, uSeason: CL.uSeason ?? { value: new THREE.Vector4(1, 0, 0, 0) }, uLamps: CL.uRetro, uSun: SKY.sunDir, uLit: SKY.lit, uHalf: SKY.halfTone, uDark: SKY.dark });
    s.vertexShader = 'uniform float uT, uLamps, uHour; uniform vec2 uWind; uniform vec3 uSun, uLit, uHalf, uDark; uniform vec4 uSeason; attribute vec4 aC; attribute vec3 aS; flat varying vec3 vTone;\n' + s.vertexShader.replace('#include <begin_vertex>', `
      float ph = fract(uT * aS.x + aC.w), farm = step(1.5, aS.z), ch = step(2.5, aS.z), id = fract(aS.z), wind = length(uWind); vec2 way = uWind / max(wind, 0.01); wind = clamp(wind, 0.6, 5.0);
      float full = min(1.0, 0.62 + 0.45 * uSeason.w + 0.3 * uLamps);
      if (farm > 0.5) full = (0.75 + 0.25 * uSeason.w) * max(smoothstep(5.2, 5.8, uHour) * smoothstep(9.2, 8.6, uHour), smoothstep(15.6, 16.2, uHour) * smoothstep(22.0, 21.2, uHour)); // (the hearth under the thatch: morning and evening, all year)
      if (ch > 0.5) { float e = uHour < 4.0 ? uHour + 24.0 : uHour, on = max(smoothstep(0.0, 0.4, e - 6.1 - id) * smoothstep(0.0, 0.6, 9.3 + id - e), smoothstep(0.0, 0.5, e - 16.0 - 1.6 * id) * smoothstep(0.0, 1.0, 23.4 + 1.5 * id - e)); on = max(on, step(0.62, id) * uSeason.w); full = on * smoothstep(id * 0.5, id * 0.5 + 0.3, uSeason.w + 0.75 * uSeason.z + 0.3 * uSeason.x); } // (some keep the fire in all winter's day)
      float a = aC.w * 40.0 + ph * 1.3, cs = cos(a), sn = sin(a); mat2 rot = mat2(cs, sn, -sn, cs);
      float R = aS.y * full * mix(1.0, 0.8 + 0.45 * fract(aC.w * 57.3), farm) * smoothstep(0.0, mix(0.07, 0.03, farm), ph) * (1.0 - smoothstep(0.42, 1.0, ph)) * mix(0.09 + 0.17 * ph, 0.2 + 0.95 * ph, farm);
      vec3 q = position * R, nn = normal; q.xz = rot * q.xz; nn.xz = rot * nn.xz; q.y *= mix(1.5, 1.25 - 0.5 * ph, farm);
      vec3 path = mix(vec3(way.x * ph * ph * 1.5 * wind, ph * 2.1, way.y * ph * ph * 1.5 * wind), vec3(way.x * wind * (0.5 * ph + 1.5 * ph * ph), 6.2 * pow(ph, 0.9) / (0.8 + 0.25 * wind), way.y * wind * (0.5 * ph + 1.5 * ph * ph)), farm) * aS.y;
      path.xz += vec2(-way.y, way.x) * 0.16 * aS.y * ph * sin(uT * 0.9 + ph * 9.0 + id * 30.0);
      vec3 transformed = aC.xyz + path + q;
      float k = dot(nn, uSun) * 0.62 + nn.y * 0.3 + 0.08; vTone = (k > 0.24 ? mix(uLit, uHalf, 0.3) : k > -0.08 ? uHalf : uDark) * mix(vec3(0.97), vec3(0.9, 0.91, 0.94), farm);`);
    s.fragmentShader = 'flat varying vec3 vTone;\n' + s.fragmentShader.replace('#include <opaque_fragment>', 'outgoingLight = vTone;\n  #include <opaque_fragment>');
  };
  const wisp = (() => { const g = new THREE.OctahedronGeometry(1, 1), p = g.attributes.position, h = (a, b, c) => { const v = Math.sin(a * 12.9 + b * 78.2 + c * 37.7) * 43758.5; return v - Math.floor(v); }; for (let n = 0; n < p.count; n++) { const [x, y, z] = [p.getX(n), p.getY(n), p.getZ(n)].map((v) => Math.round(v * 50) / 50), k = 0.82 + 0.36 * h(x, y, z); p.setXYZ(n, x * k, y * k, z * k); } g.computeVertexNormals(); return g; })();

  // One mesh of puffs [[x, y, z], when, how fast, size, kind].
  function puffMesh(puffs, reach = 4) {
    const V = wisp.attributes.position.count, n3 = V * 3 * puffs.length, g = new THREE.BufferGeometry(), P = new Float32Array(n3), N = new Float32Array(n3), A = new Float32Array(V * 4 * puffs.length), Q = new Float32Array(n3);
    puffs.forEach(([p, ph, rate, s, k], n) => { P.set(wisp.attributes.position.array, n * V * 3); N.set(wisp.attributes.normal.array, n * V * 3); for (let i = 0; i < V; i++) { A.set([p[0], p[1], p[2], ph], (n * V + i) * 4); Q.set([rate, s, k], (n * V + i) * 3); } });
    g.setAttribute('position', new THREE.BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.BufferAttribute(N, 3)); g.setAttribute('aC', new THREE.BufferAttribute(A, 4)); g.setAttribute('aS', new THREE.BufferAttribute(Q, 3));
    const b = new THREE.Box3(); for (const [p] of puffs) b.expandByPoint(new THREE.Vector3(...p)); g.boundingBox = b.expandByScalar(reach); g.boundingSphere = b.getBoundingSphere(new THREE.Sphere());
    const m = new THREE.Mesh(g, steamMat); m.name = 'steam'; m.userData.final = true; m.userData.inked = true; return m;
  }
  // The smoke of the chimneys a kit D noted (harbour.js smoke()): [[x, y, z], [ax, az], its number, size]. lift: as a kit's.
  const smoke = (list, lift) => puffMesh(list.flatMap(([p, a, id, s]) => { const y = lift(a[0], p[1], a[1]); return Array.from({ length: 12 }, (_, k) => { const r = (id * (37.7 + k * 11.3)) % 1; return [[p[0], y - 0.3, p[2]], (k + 0.15 * r) / 12, 0.062 + 0.008 * id, s, 3 + Math.min(0.995, id)]; }); }), 14);

  function kit(lift = (x, y) => y) { // (lift: where the road's own rise and fall puts a height; the steam goes there by itself)
    const B = new Solid(), G = new Solid(), L = new Solid(), puffs = [], all = [B, G, L];
    const place = (x, y, z, yaw = 0) => { for (const s of all) s.place(x, y, z, yaw); }, anchor = (a) => { for (const s of all) s.anchor = a; };
    // On a slope (design/zones/buildings-on-slopes.md): what is built next stands level, raised by the ground at the higher end of its front, u0 … u1 at w
    // (low: at the lower end, for thin things whose feet may go under). → up: the higher end's side (−1 | 1), fall: how far the ground drops under
    // u0 … u1, w0 … w; g(u, w): the ground there, up from this thing's own level.
    const high = (u, w) => { const p = B.F(u, 0, w); return lift(p[0], p[1], p[2]) - p[1]; };
    function level(u0, u1, w, { w0 = w, low = false } = {}) {
      const a = high(u0, w), b = high(u1, w), left = low ? a < b : a >= b, own = left ? a : b, p = B.F(left ? u0 : u1, 0, w), g = (u, v) => high(u, v) - own; anchor([p[0], p[2]]);
      return { up: a >= b ? -1 : 1, slope: Math.abs(a - b) / Math.max(0.1, Math.abs(u1 - u0)), fall: Math.max(0, -Math.min(g(u0, w), g(u1, w), g(u0, w0), g(u1, w0))), g };
    }
    // The base under it: its top level, its foot in the ground. Nothing on flat ground.
    function base(L, u0, u1, w0, w1, { v = 0, hex = 0x8f8b84, top = 0xa7a298 } = {}) { if (L.fall > 0.03) B.box(u0, u1, -L.fall - 0.3, v, w0, w1, hex, { open: 'b', top }); }
    // Steps down from it to the ground in front, W wide, their back at w: none where one foot does it.
    function stepsDown(L, u, w, W, { v = 0, hex = 0xa39d90 } = {}) {
      const rise = v - L.g(u, w + 0.35); if (L.fall < 0.03 || rise < 0.19) return 0; const n = Math.ceil(rise / 0.17); for (let k = 1; k < n; k++) B.box(u - W / 2, u + W / 2, -L.fall - 0.3, v - (rise * k) / n, w + 0.29 * (k - 1), w + 0.29 * k, k % 2 ? hex : 0xb0aa9c, { open: 'b' }); return n;
    }
    const in2 = (u, v, w, turn, f) => B.within(u, v, w, turn, () => G.within(u, v, w, turn, () => L.within(u, v, w, turn, f)));

    // ---- a tiled roof: ribs down the slope, a scalloped edge, built-up ridges ----
    // eaves [-U, U] x [-W, W] at y, its ridge along u, `rise` up. ug: where the gables stand (U: plain gables), tg: how far up the hips reach (0 none, 1: all the way).
    // F(a, t, l): the slope; a0…a1 along it, T(a) how far up it goes there.
    const strip = (a0, a1, T, F, hex, { pitch = 0.5, h = 0.055, seed = 1, ref, thick = 0.1 }) => {
      const n = Math.max(1, Math.round(Math.abs(a1 - a0) / pitch)), p = (a1 - a0) / n, A = []; for (let j = 0; j < n; j++) A.push([a0 + j * p, 0], [a0 + (j + 0.62) * p, h]); A.push([a1, 0]);
      for (let j = 0; j + 1 < A.length; j++) {
        const [aL, lL] = A[j], [aR, lR] = A[j + 1], TL = T(aL), TR = T(aR), crest = j % 2;
        for (let q = 0; q < 2; q++) { const s0 = q / 2, s1 = (q + 1) / 2, k = (crest ? 0.8 : 1) * (0.95 + 0.1 * ((Math.sin(j * 7.3 + q * 3.7 + seed * 5.1) * 43758.5) % 1 + 1) % 1 * 0.1 + 0.03 * q); B.quad(F(aL, s0 * TL, lL), F(aR, s0 * TR, lR), F(aR, s1 * TR, lR), F(aL, s1 * TL, lL), hex, ref, k); }
        const a = F(aL, 0, lL), b = F(aR, 0, lR), d = F(aR, 0, -thick), c = F(aL, 0, -thick); B.quad(c, d, b, a, dim(hex, 0.62), ref);
      }
    };
    const profile = (y, rise, sag) => (t) => y + rise * (t - sag * Math.sin(Math.PI * clamp(t, 0, 1)));
    function ridge(L0, y, hex, { s = 1, pale = 0xb9b5a8 } = {}) {
      const d = dim(hex, 0.72); B.box(-L0, L0, y - 0.12 * s, y + 0.13 * s, -0.22 * s, 0.22 * s, d, { open: '' }); B.box(-L0, L0, y + 0.13 * s, y + 0.19 * s, -0.18 * s, 0.18 * s, pale, { open: 'b' }); B.box(-L0, L0, y + 0.19 * s, y + 0.38 * s, -0.16 * s, 0.16 * s, d, { inset: 0.07 * s, top: dim(hex, 0.95) });
      for (const g of [1, -1]) B.within(g * (L0 + 0.02), y, 0, g * Math.PI / 2, () => B.prism([[-0.3, -0.24], [0.3, -0.24], [0.27, 0.12], [0.34, 0.3], [0.15, 0.36], [0, 0.6], [-0.15, 0.36], [-0.34, 0.3], [-0.27, 0.12]].map(([a, b]) => [a * s, b * s]), -0.07, 0.09 * s, dim(hex, 0.8)));
    }
    function roof({ U, W, y, rise, ug = U, tg = 0, sag = 0.045, hex = 0x4a5058, wall = PLASTER, inset = 0.45, beams = true, seed = 1, cap = 1, verge = 0x33291f, pitch = 0.5, pale, soffit = 0x3c342b, rib = 0.055 }) {
      const Y = profile(y, rise, sag), ref = [0, y - 6, 0], o = { seed, ref, pitch, h: rib }, th = 0.1, one = () => 1;
      for (const g of [1, -1]) { // the long slopes
        const F = (a, t, l) => [a, Y(t) + l, g * W * (1 - t)]; strip(-ug, ug, one, F, hex, o);
        if (tg > 0) for (const e of [1, -1]) strip(e * ug, e * U, (a) => tg * (U - Math.abs(a)) / (U - ug), F, hex, { ...o, seed: seed + e });
        const i = 1.35; B.quad([-U, y - th, g * W], [U, y - th, g * W], [U - (tg ? i : 0), y - th + 0.3, g * (W - i)], [-U + (tg ? i : 0), y - th + 0.3, g * (W - i)], soffit, [0, y + 9, 0]);
      }
      if (tg > 0) for (const g of [1, -1]) { // the ends' hips
        const run = U - ug, k = W * (1 - tg), F = (a, t, l) => [g * (U - run * t), Y(t * tg) + l, a], T = (a) => Math.min(1, (W - Math.abs(a)) / (W * tg));
        if (k > 0.05) strip(-k, k, one, F, hex, { ...o, seed: seed + 3 }); for (const e of [1, -1]) strip(e * Math.max(k, 0), e * W, T, F, hex, { ...o, seed: seed + 5 });
        const i = 1.35; B.quad([g * U, y - th, -W], [g * U, y - th, W], [g * (U - i), y - th + 0.3, W - i], [g * (U - i), y - th + 0.3, -W + i], soffit, [0, y + 9, 0]);
        for (const e of [1, -1]) { const P = (t) => [g * (U - run * t), Y(t * tg) + 0.09, e * W * (1 - t * tg)]; for (let q = 0; q < 2; q++) B.bar(P(q / 2), P((q + 1) / 2), 0.16, 0.24, dim(hex, 0.72)); const c = P(0); B.box(c[0] - 0.14, c[0] + 0.14, c[1] - 0.12, c[1] + 0.2, c[2] - 0.14, c[2] + 0.14, dim(hex, 0.72), { inset: 0.05, open: '' }); }
      }
      if (tg < 1) for (const g of [1, -1]) { // a gable: white between dark beams, boards along its edge
        const at = (t, x, d = 0) => [g * x, Y(t) - d, W * (1 - t)], ts = [tg, (1 + tg) / 2, 1], x = ug - inset, half = W * (1 - tg), b0 = Y(tg) - (tg ? 0.05 : 0.02);
        B.poly([[g * x, b0, -half], [g * x, b0, half], [g * x, Y(ts[1]) - 0.03, W * (1 - ts[1])], [g * x, Y(1) - 0.03, 0], [g * x, Y(ts[1]) - 0.03, -W * (1 - ts[1])]], wall, [0, y, 0]);
        for (const e of [1, -1]) for (let q = 0; q < 2; q++) {
          const a = at(ts[q], ug, 0), b = at(ts[q + 1], ug, 0); a[2] *= e; b[2] *= e; const dn = (p, d, m = 0) => [p[0] - g * m, p[1] - d, p[2]];
          B.bar(dn(a, 0.17, 0.05), dn(b, 0.17, 0.05), 0.3, 0.1, verge); B.bar(dn(a, -0.09, 0.1), dn(b, -0.09, 0.1), 0.13, 0.26, dim(hex, 0.74));
          B.quad(dn(a, 0.1), dn(b, 0.1), dn(b, 0.1, inset + 0.02), dn(a, 0.1, inset + 0.02), soffit, [0, y + 20, 0]);
        }
        if (beams) {
          const X = g * (x + 0.05), H = Y(1) - b0, wAt = (v) => half * (1 - v / H) * 0.97, bm = (v, h) => { const q = wAt(v); B.bar([X, b0 + v, -q], [X, b0 + v, q], h, 0.12, WOOD); };
          bm(0.12, 0.24); if (H > 0.9) bm(H * 0.42, 0.17); if (H > 1.9) bm(H * 0.68, 0.14); const post = (w, v1) => B.bar([X, b0, w], [X, b0 + v1, w], 0.15, 0.12, WOOD); post(0, H * 0.9);
          const m = Math.floor(half / 1.05); for (let q = 1; q <= m; q++) for (const e of [1, -1]) { const w = e * q * half / (m + 1), v = H * (1 - Math.abs(w) / half) * 0.92; if (v > 0.25) post(w, Math.min(v, H * 0.42)); }
        }
        B.box(...[g * (ug - 0.02) - 0.05, g * (ug - 0.02) + 0.05], Y(1) - 0.62, Y(1) - 0.2, -0.13, 0.13, dim(verge, 1.15), { open: '', inset: 0.02 });
      }
      if (cap) ridge(ug + (tg < 1 ? -0.05 : 0.12), Y(1) + 0.03, hex, { s: cap, pale });
      return Y(1);
    }
    // A shallow roof round the foot of a wall: against [u0, u1] x [.., w1] at y + rise, falling to its edge at y. Front, and round both ends when wrap.
    function skirt({ u0, u1, w0, w1, y, rise, run, side = 0, back = 0, hex = 0x4a5058, seed = 2, thick = 0.09, pitch = 0.5, boards = false, soffit = 0x3c342b, rib = 0.05, end = WOOD }) {
      const o = { seed, ref: [(u0 + u1) / 2, y - 6, (w0 + w1) / 2], thick, pitch, h: boards ? 0.025 : rib }, Y = (t) => y + rise * t, one = () => 1, S = side;
      const F = (a, t, l) => [a, Y(t) + l, w1 + run * (1 - t)]; strip(u0, u1, one, F, hex, o); if (S) for (const e of [1, -1]) strip(e > 0 ? u1 : u0, e > 0 ? u1 + S : u0 - S, (a) => 1 - Math.max(a - u1, u0 - a, 0) / S, F, hex, o);
      const U0 = u0 - S, U1 = u1 + S; B.quad([U0, y - thick, w1 + run], [U1, y - thick, w1 + run], [u1, Y(1) - thick, w1], [u0, Y(1) - thick, w1], soffit, [0, y + 9, 0]);
      if (S) for (const e of [1, -1]) {
        const x = e > 0 ? u1 : u0, bk = back, E = (a, t, l) => [x + e * S * (1 - t), Y(t) + l, a]; strip(w0, w1, one, E, hex, o); strip(w1, w1 + run, (a) => 1 - (a - w1) / run, E, hex, o); if (bk) strip(w0, w0 - bk, (a) => 1 - (w0 - a) / bk, E, hex, o);
        B.quad([x + e * S, y - thick, w1 + run], [x + e * S, y - thick, w0 - bk], [x, Y(1) - thick, w0], [x, Y(1) - thick, w1], soffit, [0, y + 9, 0]);
        B.bar([x + e * S, y + 0.08, w1 + run], [x, Y(1) + 0.08, w1], 0.14, 0.2, dim(hex, 0.72)); if (bk) B.bar([x + e * S, y + 0.08, w0 - bk], [x, Y(1) + 0.08, w0], 0.14, 0.2, dim(hex, 0.72));
        B.box(...(e > 0 ? [x - 0.02, x + 0.16] : [x - 0.16, x + 0.02]), Y(1) - 0.05, Y(1) + 0.12, w0, w1, dim(hex, 0.74), { open: 'b' });
      }
      if (!S) for (const x of [u0, u1]) B.tri([x, y - thick, w1 + run - 0.06], [x, y - thick, w1], [x, Y(1), w1], end, [(u0 + u1) / 2, y, w1]);
      if (back) { const K2 = (a, t, l) => [a, Y(t) + l, w0 - back * (1 - t)]; strip(u0, u1, one, K2, hex, o); if (S) for (const e of [1, -1]) strip(e > 0 ? u1 : u0, e > 0 ? u1 + S : u0 - S, (a) => 1 - Math.max(a - u1, u0 - a, 0) / S, K2, hex, o); }
      B.box(u0 - (S ? 0.16 : 0), u1 + (S ? 0.16 : 0), Y(1) - 0.05, Y(1) + 0.12, w1 - 0.02, w1 + 0.16, boards ? WOOD : dim(hex, 0.74), { open: 'b' }); // the row against the wall
    }

    // ---- what fills a bay: x its middle, ww wide, on the plane w, from v0 up h ----
    const room = () => (G.rooms ??= []).push(G.p.length / 3), pane = (x0, x1, v0, v1, w, lit) => room() && G.quad([x0, v0, w], [x1, v0, w], [x1, v1, w], [x0, v1, w], lit ? LIT : DIM);
    function shoji(x, ww, v0, h, w, lit, { nx = 2, ny = 3, skirtH = 0.3 } = {}) {
      const a = x - ww / 2, b = x + ww / 2; if (skirtH) B.box(a, b, v0, v0 + skirtH, w - 0.03, w + 0.03, OLDW); pane(a, b, v0 + skirtH, v0 + h, w, lit);
      const V0 = v0 + skirtH, t = 0.022, bar = (p, q, r2, s, z = 0.03) => B.quad([p, r2, w + z], [q, r2, w + z], [q, s, w + z], [p, s, w + z], WOOD);
      const leaves = ww > 1.3 ? 2 : 1; for (let l = 0; l < leaves; l++) { const p = mix(a, b, l / leaves), q = mix(a, b, (l + 1) / leaves); bar(p, p + 0.05, V0, v0 + h, 0.035); bar(q - 0.05, q, V0, v0 + h, 0.035); for (let k = 1; k < nx + 1; k++) { const m = mix(p, q, k / (nx + 1)); bar(m - t, m + t, V0, v0 + h); } }
      for (let k = 1; k < ny + 1; k++) { const m = mix(V0, v0 + h, k / (ny + 1)); bar(a, b, m - t, m + t); } bar(a, b, v0 + h - 0.06, v0 + h, 0.036); bar(a, b, V0, V0 + 0.05, 0.036);
    }
    function lattice(x, ww, v0, h, w, lit, { gap = 0.17, hex = OLDW, day = 1 } = {}) { // upright slats, a dim light behind (day: how pale the paper is)
      const a = x - ww / 2, b = x + ww / 2, n = Math.max(3, Math.round(ww / gap)); room(); G.quad([a, v0, w], [b, v0, w], [b, v0 + h, w], [a, v0 + h, w], (lit ? 0xff00ff : 0x0000ff) | (Math.round(255 * day) << 8)); for (let k = 0; k <= n; k++) { const m = mix(a, b, k / n); B.box(m - 0.035, m + 0.035, v0, v0 + h, w + 0.01, w + 0.07, hex, { open: 'btr' }); }
      for (const q of [0.02, 0.5, 0.98]) B.quad([a, v0 + h * q - 0.035, w + 0.075], [b, v0 + h * q - 0.035, w + 0.075], [b, v0 + h * q + 0.035, w + 0.075], [a, v0 + h * q + 0.035, w + 0.075], WOOD);
    }
    const boards = (a, b, v0, v1, w, hex, n = Math.max(1, Math.round((b - a) / 0.32))) => { for (let k = 0; k < n; k++) B.quad([mix(a, b, k / n), v0, w], [mix(a, b, (k + 1) / n), v0, w], [mix(a, b, (k + 1) / n), v1, w], [mix(a, b, k / n), v1, w], hex, null, 0.88 + 0.24 * (((k * 7 + 3) % 5) / 4)); };
    function lamp(u, v, w) { B.box(u - 0.09, u + 0.09, v + 0.14, v + 0.2, w - 0.02, w + 0.2, WOOD, { open: '' }); G.box(u - 0.07, u + 0.07, v - 0.12, v + 0.14, w + 0.03, w + 0.17, LIT, { open: '' }); }

    // The ground floor every one of them shares: its front wall set back behind the veranda's posts, in the shade of the lower roof. Floor FL over the yard.
    const FL = 0.5;
    function groundFloor({ W, D, r, wall = PLASTER, low = OLDW, top, farm = false, eave = 2.62, side = true }) {
      const wf = D / 2 - 0.5, wb = -D / 2, U = W / 2, bays = Math.max(4, Math.round(W / 1.8)), bw = W / bays, X = (t) => -U + bw * t, door = clamp(Math.floor(bays / 2) + (r(1) < 0.4 ? -1 : 0), 1, bays - 2), lintel = FL + 1.95;
      B.box(-U - 0.14, U + 0.14, -0.3, 0.24, wb - 0.14, wf - 0.4, FOOT, { top: 0x9a9589 }); // stone edging, dark under the floor in front
      B.quad([-U, 0, wf - 0.38], [U, 0, wf - 0.38], [U, FL, wf - 0.38], [-U, FL, wf - 0.38], DARK);
      B.box(-U, U, 0.2, top, wb, wf, wall, { open: 'bt' });
      // sides and back: boards below, posts, a band
      for (const [turn, len, off, n] of [[Math.PI / 2, wf - wb, U, 3], [-Math.PI / 2, wf - wb, U, 3], [Math.PI, W, -wb, bays]]) in2(turn === Math.PI ? 0 : 0, 0, turn === Math.PI ? 0 : (wf + wb) / 2, turn, () => {
        const h = len / 2, d = off + 0.03; boards(-h, h, 0.22, FL + (farm ? 1.05 : 0.95), d, low); B.box(-h, h, FL + (farm ? 1.05 : 0.95), FL + (farm ? 1.05 : 0.95) + 0.08, off, off + 0.07, WOOD, { open: 'r' });
        for (let k = 0; k <= n; k++) { const u = mix(-h, h, k / n); B.box(u - 0.08, u + 0.08, 0.22, top, off - 0.02, off + 0.08, WOOD, { open: 'btr' }); } B.box(-h, h, lintel, lintel + 0.12, off, off + 0.07, WOOD, { open: 'r' });
        if (turn !== Math.PI) { const m = r(20 + turn) < 0.5 ? 1 : 0, u = mix(-h, h, (m + 0.5) / n); if (r(21 + turn) < 0.75) lattice(u, 1.1, FL + 1.1, 0.75, off + 0.02, r(22 + turn) < 0.5); if (r(23 + turn) < 0.6) shoji(mix(-h, h, 2.5 / n), 1.15, FL + 1.1, 0.8, off + 0.02, r(24 + turn) < 0.6, { skirtH: 0 }); }
      });
      // the front, bay by bay
      B.quad([-U, 0.2, wf + 0.01], [U, 0.2, wf + 0.01], [U, lintel, wf + 0.01], [-U, lintel, wf + 0.01], 0x33291f);
      for (let t = 0; t < bays; t++) {
        const x = X(t + 0.5), ww = bw - 0.17, q = r(30 + t);
        if (t === door) { lattice(x, ww, 0.14, FL + 1.45, wf + 0.04, r(29) < 0.8, { gap: 0.2, hex: BOARD }); boards(x - ww / 2, x + ww / 2, 0.1, 0.6, wf + 0.13, BOARD); pane(x - ww / 2, x + ww / 2, FL + 1.63, lintel, wf + 0.03, true); }
        else if (q < (farm ? 0.45 : 0.62)) shoji(x, ww, FL, 1.9, wf + 0.04, r(50 + t) < 0.72); else if (q < 0.84) lattice(x, ww, FL + (farm ? 0.7 : 0.55), farm ? 1.1 : 1.35, wf + 0.04, r(50 + t) < 0.5, { gap: r(3) < 0.5 ? 0.17 : 0.24 }); else boards(x - ww / 2, x + ww / 2, FL, lintel, wf + 0.05, farm ? BOARD : OLDW);
      }
      for (let t = 0; t <= bays; t++) B.box(X(t) - 0.085, X(t) + 0.085, 0.15, top, wf - 0.02, wf + 0.1, WOOD, { open: 'btr' });
      B.box(-U - 0.05, U + 0.05, lintel, lintel + 0.16, wf, wf + 0.12, WOOD, { open: 'r' });
      // the veranda: planks on posts on stones, open below; the door has its own stone in front
      const vf = D / 2 + 0.42, vy = FL - 0.03; for (const [a, b] of [[-U, X(door)], [X(door + 1), U]]) if (b - a > 0.3) { B.box(a, b, vy - 0.11, vy, wf, vf, 0x7a5f45, { top: 0x8f7355, open: '' }); boards(a, b, vy + 0.004, vy + 0.004, wf, 0x7a5f45, 1); }
      for (let t = 0; t <= bays; t++) { const x = X(t); B.box(x - 0.075, x + 0.075, 0.06, eave, vf - 0.14, vf + 0.01, WOOD, { open: 'bt' }); B.lathe(x, vf - 0.06, [[0.2, -0.1], [0.18, 0.05], [0.12, 0.09]], 6, STONE[(t * 3) % 5], { turn: t }); }
      B.box(-U - 0.1, U + 0.1, eave - 0.02, eave + 0.16, vf - 0.15, vf + 0.02, WOOD, { open: '' });
      const dx = X(door + 0.5); B.box(dx - 0.62, dx + 0.62, -0.1, 0.2, wf + 0.05, D / 2 + 0.35, 0x8f897c, { inset: 0.03, top: 0xa39d90 }); lamp(X(door) - 0.02, FL + 1.55, wf + 0.1);
      const sx = door > bays / 2 ? -1 : 1, su = sx > 0 ? X(door + 1) + bw * 0.7 : X(door) - bw * 0.7; if (Math.abs(su) < U - 0.4) B.lathe(su, vf + 0.36, [[0.46, -0.1], [0.44, 0.16], [0.36, 0.2]], 7, 0x99938a, { sq: 0.62, turn: r(5) }); // a stone to step up by
      if (r(6) < 0.7) { const e = r(7) < 0.5 ? -1 : 1, a = e > 0 ? U - 0.95 : -U + 0.03; B.box(a, a + 0.92, FL, FL + 1.9, vf - 0.42, vf - 0.16, OLDW, { open: '' }); boards(a, a + 0.92, FL, FL + 1.9, vf - 0.155, BOARD); } // the box its rain doors slide into
      // pebbles along the drip line of the eave
      return { wf, wb, U, bays, bw, X, door, dx, vf };
    }

    function old({ W, D, kind = 'hipgable', roof: hex = 0x454b54, porch = false, wall = PLASTER, r }) {
      const two = kind === 'two', wf = D / 2 - 0.5, wb = -D / 2, dep = wf - wb, mid = (wf + wb) / 2, U = W / 2; let g;
      if (two) {
        const u2 = U * 0.76, s = U - u2, b2 = wb + dep * 0.1, f2 = wf - dep * 0.1, y2 = 5.25; g = groundFloor({ W, D, r, top: 3.0, wall });
        skirt({ u0: -u2, u1: u2, w0: b2, w1: f2, y: 2.68, rise: 0.36 * (D / 2 + 1.1 - f2), run: D / 2 + 1.1 - f2, side: s + 0.95, back: b2 - wb + 0.85, hex });
        B.box(-u2, u2, 2.7, y2 + 0.3, b2, f2, wall, { open: 'bt' }); const n = Math.max(3, Math.round(u2 * 2 / 1.7));
        for (const [turn, h, off, m] of [[0, u2, f2 - mid, n], [Math.PI, u2, mid - b2, n], [Math.PI / 2, (f2 - b2) / 2, u2, 2], [-Math.PI / 2, (f2 - b2) / 2, u2, 2]]) in2(0, 0, mid, turn, () => {
          for (let k = 0; k <= m; k++) { const u = mix(-h, h, k / m); B.box(u - 0.075, u + 0.075, 3.0, y2 + 0.25, off - 0.02, off + 0.07, WOOD, { open: 'btr' }); } for (const v of [y2 - 0.12, 3.72]) B.box(-h, h, v, v + 0.12, off, off + 0.08, WOOD, { open: 'r' });
          if (!turn) { for (let k = 0; k < m; k++) { const u = mix(-h, h, (k + 0.5) / m); if (r(80 + k) < 0.7) shoji(u, h * 2 / m - 0.17, 3.84, y2 - 3.98, off + 0.02, r(90 + k) < 0.55, { skirtH: 0.0, ny: 2 }); else lattice(u, h * 2 / m - 0.17, 3.84, y2 - 3.98, off + 0.02, false); } B.box(-h, h, 4.2, 4.27, off + 0.28, off + 0.34, WOOD, { open: '' }); for (let k = 0; k <= m * 3; k++) { const u = mix(-h, h, k / (m * 3)); B.box(u - 0.025, u + 0.025, 3.72, 4.2, off + 0.29, off + 0.33, WOOD, { open: 'bt' }); } B.box(-h, h, 3.66, 3.76, off, off + 0.36, WOOD, { open: '' }); }
          else if (turn !== Math.PI) lattice(0.1, 1.2, 3.9, 0.9, off + 0.02, r(97 + turn) < 0.4);
        });
        const W2 = (f2 - b2) / 2 + 0.85, U2 = u2 + 0.75, pl = r(8) < 0.5; in2(0, 0, (f2 + b2) / 2, 0, () => roof({ U: U2, W: W2, y: y2, rise: W2 * 0.5, ug: pl ? U2 : U2 - W2 * 0.52, tg: pl ? 0 : 0.52, hex, wall, seed: r(9) * 9, cap: 0.95 }));
      } else {
        const gable = kind === 'gable', y = 3.62; g = groundFloor({ W, D, r, top: y + 0.32, wall });
        skirt({ u0: -U, u1: U, w0: wb, w1: wf, y: 2.68, rise: 0.56, run: D / 2 + 1.12 - wf, side: kind === 'hipgable' ? 0.95 : 0, hex, seed: r(10) * 9 });
        B.box(-U, U, y - 0.1, y + 0.05, wf, wf + 0.1, WOOD, { open: 'r' }); for (let k = 0; k < g.bays; k++) { const u = g.X(k + 0.5); B.box(u - 0.09, u + 0.09, y - 0.26, y - 0.08, wf, wf + 0.34, WOOD, { open: 'r' }); } // beam ends under the eave
        if (gable) in2(0, 0, mid, Math.PI / 2, () => roof({ U: dep / 2 + 0.95, W: U + 0.95, y, rise: (U + 0.95) * 0.5, inset: 0.93, hex, wall, seed: r(9) * 9, cap: 1.05 }));
        else { const W2 = dep / 2 + 1.0, U2 = U + 1.0, tg = kind === 'hip' ? 1 : 0.5; in2(0, 0, mid, 0, () => roof({ U: U2, W: W2, y, rise: W2 * (kind === 'hip' ? 0.46 : 0.58), ug: U2 - W2 * tg, tg, hex, wall, seed: r(9) * 9 })); }
      }
      if (porch) { // a small roofed entrance of its own
        const p = 1.25, w1 = D / 2 + 1.55; for (const e of [1, -1]) for (const w of [w1 - 0.15]) { B.box(g.dx + e * p - 0.08, g.dx + e * p + 0.08, 0.05, 2.75, w - 0.08, w + 0.08, WOOD, { open: 'bt' }); B.lathe(g.dx + e * p, w, [[0.2, -0.1], [0.18, 0.06], [0.13, 0.1]], 6, STONE[2]); }
        B.box(g.dx - p - 0.15, g.dx + p + 0.15, 2.6, 2.78, w1 - 0.24, w1 - 0.06, WOOD, { open: '' }); in2(g.dx, 0, w1 - 1.35, Math.PI / 2, () => roof({ U: 1.75, W: p + 0.55, y: 2.72, rise: 0.92, inset: 0.4, hex, wall, seed: 3, cap: 0.7, pitch: 0.42 }));
      }
      return g;
    }

    // ---- the thatched farmhouse: a dark hill of straw with a thick cut edge ----
    function farm({ W, D, ridge: rk = 'saddle', fresh = false, wall = MUD, r }) {
      const g = groundFloor({ W, D, r, top: 2.95, wall, low: BOARD, farm: true, eave: 2.4 }), { wf, wb, U } = g, mid = (wf + wb) / 2; skirt({ u0: -U, u1: U, w0: wb, w1: wf, y: 2.42, rise: 0.42, run: D / 2 + 1.1 - wf, hex: 0x6a6155, boards: true, thick: 0.05, pitch: 0.62 });
      const straw = fresh ? [0x9a8656, 0x8f7b4d, 0xa5905e] : [0x625a4a, 0x675e4d, 0x5d5546, 0x6d634f, 0x605849], edge = fresh ? 0xb39455 : 0x8a6a3c, gold = 0x785430, y = 2.62, W0 = (wf - wb) / 2 + 1.0, U0 = U + 1.05, rise = W0 * 1.02, tg = 0.6, ug = U0 - W0 * 0.6;
      const H = (t) => y + 0.55 + rise * (0.8 * t + 0.2 * t * t) - 0.12 * Math.sin(Math.PI * t), nl = 8, ns = 4, j = (a, b, k) => (r(200 + a * 23 + b) - 0.5) * k;
      in2(0, 0, mid, 0, () => {
        const ring = (t, dv, inn, q) => { const u = mix(U0, ug, t / tg) - inn, w = W0 * (1 - t) - inn, c = 0.32 * (1 - t), P = []; // from the front left round to the right: nl along, a corner, ns down the side …
          const S = [[-u + c, w, u - c, w, nl], [u, w - c, u, -w + c, ns], [u - c, -w, -u + c, -w, nl], [-u, -w + c, -u, w - c, ns]]; S.forEach(([a, b, x, z, n], s) => { for (let k = 0; k <= n; k++) { const e = k / n, bow = Math.sin(Math.PI * e) * 0.1; P.push([mix(a, x, e), H(t) + dv - bow * (1 - t) + j(q, P.length, 0.09), mix(b, z, e)]); } }); return P; };
        const low = ring(0, -0.62, 0.3, 0), cut = ring(0, 0, 0, 1), rm = ring(0.16, 0, 0, 4), r1 = ring(0.36, 0, 0, 2), r2 = ring(tg, 0, 0, 3), n = low.length, ref = [0, y - 3, 0];
        const lay = (a, b, hexs, k0) => { for (let q = 0; q < n; q++) { const p = (q + 1) % n, h = hexs[Math.floor(r(400 + k0 * 40 + q) * hexs.length) % hexs.length]; B.tri(a[q], a[p], b[p], h, ref, 0.97); B.tri(a[q], b[p], b[q], h, ref, 1.03); } };
        lay(low, cut, [edge, dim(edge, 0.9), dim(edge, 1.1)], 0); lay(cut, rm, fresh ? straw : [...straw, 0x565439], 1); lay(rm, r1, straw, 2); lay(r1, r2, straw, 3);
        { const inn = low.map(([a, b, c]) => [a * (U - 0.1) / (U0 - 0.3), 2.9, c * ((wf - wb) / 2 - 0.1) / (W0 - 0.3)]); for (let q = 0; q < n; q++) { const p = (q + 1) % n; B.quad(low[q], low[p], inn[p], inn[q], gold, [0, 30, 0]); } } // the straw seen from below
        // above: two steep slopes to the ridge, a hollow dark gable at each end
        const top = H(1), wT = W0 * (1 - tg), x1 = ug + 0.18; for (const s of [1, -1]) for (let k = 0; k < nl; k++) { const a = mix(-x1, x1, k / nl), b = mix(-x1, x1, (k + 1) / nl), m = H(0.8), hm = straw[Math.floor(r(560 + k * 2 + s) * straw.length)]; const V = (u, t) => [u, t < 0.7 ? H(tg) - 0.03 : t < 0.9 ? m : top, s * W0 * (1 - t) + (t < 0.7 ? 0 : 0)]; B.quad(V(a, tg), V(b, tg), V(b, 0.8), V(a, 0.8), hm, ref); B.quad(V(a, 0.8), V(b, 0.8), V(b, 1), V(a, 1), dim(hm, 1.06), ref); }
        for (const s of [1, -1]) { const X = s * x1, i = s * (x1 - 0.62), b = H(tg) - 0.05; for (const e of [1, -1]) { B.quad([X, b, e * wT], [X, top, 0], [i, top - 0.55, 0], [i, b, e * (wT - 0.42)], gold, [0, b, e * 9], 0.8); }
          B.tri([i, b, -wT + 0.42], [i, b, wT - 0.42], [i, top - 0.55, 0], 0x14100d, [0, b, 0]); const hh = top - 0.55 - b; for (let k = 1; k < 5; k++) { const w = mix(-wT + 0.42, wT - 0.42, k / 5), v = hh * (1 - Math.abs(w) / (wT - 0.42)); B.box(...[i + s * 0.04 - 0.03, i + s * 0.04 + 0.03], b, b + v, w - 0.03, w + 0.03, BOARD, { open: 'bt' }); } B.bar([i + s * 0.06, b + hh * 0.45, -wT * 0.45], [i + s * 0.06, b + hh * 0.45, wT * 0.45], 0.09, 0.07, BOARD);
        }
        const L0 = x1 + 0.12, half = (R, hex) => { const Q = []; for (let k = 0; k <= 5; k++) { const a = Math.PI * k / 5; Q.push([Math.cos(a) * R, Math.sin(a) * R * 0.8]); } for (let k = 0; k < 5; k++) B.quad([-L0, top - 0.12 + Q[k][1], Q[k][0]], [L0, top - 0.12 + Q[k][1], Q[k][0]], [L0, top - 0.12 + Q[k + 1][1], Q[k + 1][0]], [-L0, top - 0.12 + Q[k + 1][1], Q[k + 1][0]], hex, ref, k % 2 ? 1.05 : 0.95); for (const s of [1, -1]) B.poly(Q.map(([a, b]) => [s * L0, top - 0.12 + b, a]), dim(hex, 0.7), ref); };
        const m = Math.max(3, Math.round(L0 * 2 / 1.0)); half(rk === 'iris' ? 0.62 : 0.46, rk === 'bamboo' ? 0x8a7c4c : rk === 'iris' ? 0x4a4030 : 0x443a2d);
        for (let k = 0; k <= m; k++) { const u = mix(-L0 + 0.22, L0 - 0.22, k / m);
          if (rk === 'saddle') for (const e of [1, -1]) B.quad([u - 0.17, top + 0.36, 0], [u + 0.17, top + 0.36, 0], [u + 0.21, top - 0.42, e * 0.66], [u - 0.21, top - 0.42, e * 0.66], 0x564a39, ref, e > 0 ? 1.05 : 0.95);
          else if (rk === 'cross') for (const e of [1, -1]) B.bar([u, top - 0.4, e * 0.62], [u, top + 0.72, -e * 0.3], 0.15, 0.13, WOOD);
          else if (rk === 'bamboo') B.box(u - 0.06, u + 0.06, top - 0.2, top + 0.3, -0.49, 0.49, 0x6f6338, { inset: 0.0, open: 'b' });
          else for (let q = 0; q < 4; q++) { const a = u + (r(600 + k * 5 + q) - 0.5) * 0.8, b = (r(640 + k * 5 + q) - 0.5) * 0.5, h = 0.35 + 0.3 * r(680 + k * 5 + q); for (const t of [-0.12, 0, 0.12]) B.tri([a - 0.05, top + 0.3, b], [a + 0.05, top + 0.3, b], [a + t * 1.6, top + 0.3 + h, b + t], 0x5d7d3c); if (q % 2) B.lathe(a, b, [[0.0, top + 0.3 + h * 0.85], [0.09, top + 0.38 + h * 0.85], [0, top + 0.48 + h * 0.85]], 4, 0x7a5fae); }
        }
        if (rk === 'cross') B.tube([[-L0 - 0.1, top + 0.36, 0, 0.1], [L0 + 0.1, top + 0.36, 0, 0.1]], 6, BAMBOO); if (rk === 'saddle') B.tube([[-L0 - 0.15, top + 0.38, 0, 0.09], [L0 + 0.15, top + 0.38, 0, 0.09]], 5, 0x6b5d49);
        g.smoke = [(r(12) < 0.5 ? 1 : -1) * (ug + 0.3), H(0.82), mid];
      });
      return g;
    }

    // ---- the storehouse: thick white walls, a dark skirt netted in white, a small high window, a heavy little door ----
    function kura({ kind = 'white', roof: hex = 0x454b54, r, W = 3.2, D = 4.2, foot = 0.6 }) {
      const u = W / 2, w = D / 2, b = 0.35, h = 4.35, wall = kind === 'black' ? 0x33323a : 0xe2dfd6, S = 1.5, cream = kind === 'black' ? 0x45434a : 0xefece3;
      B.box(-u - 0.18, u + 0.18, -foot, b, -w - 0.18, w + 0.18, 0x8a857a, { inset: 0.05, top: 0x9d978b }); B.box(-u, u, b, h - 0.3, -w, w, wall, { open: 'bt' });
      B.box(-u - 0.1, u + 0.1, h - 0.42, h - 0.18, -w - 0.1, w + 0.1, cream, { open: 't' }); B.box(-u - 0.22, u + 0.22, h - 0.18, h + 0.12, -w - 0.22, w + 0.22, cream, { open: 't' });
      for (const [turn, L0, off] of [[0, u, w], [Math.PI / 2, w, u], [-Math.PI / 2, w, u], [Math.PI, u, w]]) in2(0, 0, 0, turn, () => {
        const o = off + 0.05; B.box(-L0 - 0.05, L0 + 0.05, b, b + S, off - 0.1, o, 0x33363b, { open: 'br' }); B.box(-L0 - 0.08, L0 + 0.08, b + S, b + S + 0.08, off - 0.05, o + 0.03, 0xd8d4ca, { open: 'r' }); if (turn === Math.PI) return;
        const p = 0.52, wd = 0.028; for (const s of [1, -1]) for (let c = -L0 - S; c < L0 + S; c += p) { let a = [s * c, 0], e = [s * c + s * S, S]; // each line clipped to the panel
          const cl = (P, Q) => { if (Math.abs(P[0]) <= L0) return P; const lim = Math.sign(P[0]) * L0, t = (lim - P[0]) / (Q[0] - P[0]); return t >= 0 && t <= 1 ? [lim, P[1] + (Q[1] - P[1]) * t] : null; }; const A = cl(a, e), E = cl(e, a); if (!A || !E || Math.abs(A[1] - E[1]) < 0.08) continue;
          const z = o + 0.022, d = wd * 1.4; B.quad([A[0] - d, b + A[1], z], [A[0] + d, b + A[1], z], [E[0] + d, b + E[1], z], [E[0] - d, b + E[1], z], 0xcfcabd, [0, 1, -9]); }
        for (let q = 0; q < 3; q++) if (r(3 + q + turn) < 0.55) { const x = (r(9 + q + turn) - 0.5) * L0 * 1.7, l = 0.5 + 0.8 * r(13 + q), z = off + 0.012; B.poly([[x - 0.1, h - 0.45 - l, z], [x + 0.06, h - 0.45 - l * 0.8, z], [x + 0.16, h - 0.45, z], [x - 0.18, h - 0.45, z]], dim(wall, 0.86), [0, 2, -9]); } // rain's streaks
        if (turn && r(17) < 0.4 && turn > 0) { const z = off + 0.014; B.poly([[-0.7, 2.1, z], [-0.2, 1.95, z], [0.1, 2.3, z], [-0.1, 2.75, z], [-0.55, 2.7, z], [-0.8, 2.45, z]], MUD, [0, 2, -9]); }
      });
      // its window: deep, two thick leaves folded back
      B.box(-0.36, 0.36, 2.95, 3.65, w - 0.02, w + 0.07, cream, { open: 'r' }); B.quad([-0.26, 3.03, w + 0.075], [0.26, 3.03, w + 0.075], [0.26, 3.57, w + 0.075], [-0.26, 3.57, w + 0.075], DARK); for (const q of [-0.1, 0.1]) B.box(q - 0.02, q + 0.02, 3.03, 3.57, w + 0.07, w + 0.1, WOOD, { open: 'btr' });
      for (const s of [1, -1]) { B.within(s * 0.4, 0, w + 0.06, s * -0.35, () => { B.box(...(s > 0 ? [0, 0.42] : [-0.42, 0]), 2.95, 3.65, 0, 0.09, cream, { open: '' }); B.box(...(s > 0 ? [0.05, 0.37] : [-0.37, -0.05]), 3.0, 3.6, 0.09, 0.14, dim(cream, 0.93), { open: 'r' }); }); }
      B.box(-0.5, 0.5, 3.68, 3.76, w, w + 0.35, 0x3a3d42, { open: '' });
      // its door, under a roof of its own
      B.box(-0.78, 0.78, b, 2.5, w, w + 0.14, cream, { open: 'r' }); B.box(-0.62, 0.62, b, 2.34, w + 0.1, w + 0.18, dim(cream, 0.9), { open: 'r' }); boards(-0.5, 0.5, b + 0.05, 2.22, w + 0.19, 0x4a3a2b, 4); B.box(-0.5, 0.5, 1.2, 1.3, w + 0.19, w + 0.23, 0x2a2622, { open: 'r' }); B.box(-0.8, 0.8, -0.25, 0.2, w + 0.15, w + 0.75, 0x9d978b, { inset: 0.04 });
      skirt({ u0: -1.05, u1: 1.05, w0: w - 0.5, w1: w, y: 2.62, rise: 0.32, run: 0.95, hex, pitch: 0.42 }); for (const s of [1, -1]) B.bar([s * 0.9, 2.1, w + 0.02], [s * 0.9, 2.62, w + 0.7], 0.09, 0.09, WOOD);
      in2(0, 0, 0, Math.PI / 2, () => roof({ U: w + 0.55, W: u + 0.6, y: h - 0.02, rise: (u + 0.6) * 0.56, inset: 0.36, hex, wall, beams: false, seed: r(2) * 9, cap: 1.1, verge: cream, pitch: 0.45 }));
    }

    // ---- firewood: L long along u, its split ends toward +w ----
    function wood({ L: len = 3.2, h = 1.25, r }) {
      const n = Math.round(len / 0.175), a0 = -len / 2; for (const w of [-0.12, 0.12]) B.tube([[a0 - 0.1, 0.05, w, 0.06], [-a0 + 0.1, 0.05, w, 0.06]], 5, 0x5a4634);
      const top = (x) => h - 0.2 + 0.07 * Math.sin(x * 2.1 + r(1) * 6) + 0.05 * Math.sin(x * 5.3); for (let k = 0; k < 4; k++) { const a = mix(a0, -a0, k / 4), b = mix(a0, -a0, (k + 1) / 4); B.box(a, b, 0.1, Math.min(top(a), top(b)) - 0.05, -0.2, 0.17, 0x2a2018, { top: 0x6b5842 }); }
      const old2 = mix(a0, -a0, 0.35 + 0.3 * r(2)), ends = [0xcfa76f, 0xc0965f, 0xd8b684], aged = [0x8f8272, 0x9c8a72, 0x7f7364];
      for (let k = 0; k < n; k++) { const x = a0 + (k + 0.5) * len / n; if (x - a0 < 0.42 || -a0 - x < 0.42) continue; for (let q = 0; q < 8; q++) { const y = 0.19 + q * 0.158 + (k % 2) * 0.07; if (y > top(x)) break; const h0 = r(100 + k * 9 + q), m = h0 < 0.4 ? 3 : h0 < 0.65 ? 4 : 6, R = (m === 3 ? 0.105 : 0.084) + 0.018 * r(300 + k * 9 + q), t = h0 * 40, z = 0.19 + 0.05 * r(500 + k * 5 + q), c = x > old2 ? ends : aged; B.poly(Array.from({ length: m }, (_, s) => [x + Math.cos(t + s / m * TAU) * R, y + Math.sin(t + s / m * TAU) * R, z]), c[Math.floor(h0 * 97) % 3]); if (m === 6 && q % 2) B.poly(Array.from({ length: 5 }, (_, s) => [x + Math.cos(s / 5 * TAU) * R * 0.45, y + Math.sin(s / 5 * TAU) * R * 0.45, z + 0.006]), dim(c[0], 0.82)); } }
      for (const s of [1, -1]) for (let q = 0; q < 7; q++) { const x = s * (len / 2 - 0.21), v = 0.17 + q * 0.155; if (q % 2) for (const e of [-0.12, 0.12]) B.box(x + e - 0.07, x + e + 0.07, v - 0.075, v + 0.075, -0.2, 0.22, q % 3 ? 0x8a7358 : 0x9c8a72, { open: '' }); else for (const w of [-0.12, 0.13]) B.box(x - 0.22, x + 0.22, v - 0.075, v + 0.075, w - 0.07, w + 0.07, 0x7a6248, { open: '' }); } // both ends laid crosswise to hold it
      B.box(a0 - 0.12, -a0 + 0.12, h - 0.06, h - 0.01, -0.26, 0.34, 0x7d7466, { open: '' }); for (const x of [-0.7, 0.35, 1.1]) if (Math.abs(x) < -a0) B.lathe(x, 0.05, [[0.12, h - 0.02], [0.1, h + 0.08], [0.03, h + 0.12]], 5, STONE[2], { turn: x });
      B.lathe(-a0 + 0.1, 0.75, [[0.24, -0.1], [0.23, 0.36]], 8, (q, j) => (j % 2 ? 0x5a4634 : 0x65503c), { cap: false }); B.poly(Array.from({ length: 8 }, (_, s) => [-a0 + 0.1 + Math.cos(s / 8 * TAU) * 0.23, 0.36, 0.75 - Math.sin(s / 8 * TAU) * 0.23]), 0xc9a26a); B.bar([-a0 + 0.12, 0.38, 0.75], [-a0 + 0.45, 0.85, 0.7], 0.04, 0.035, 0x8f7355); B.box(-a0 + 0.02, -a0 + 0.2, 0.34, 0.45, 0.72, 0.77, 0x6b6f73, { open: '' });
    }

    // ---- stones: a face of rough stones between a top line and the ground ----
    // along `len` from s = 0; P(s, v, d) → a point (v up from the wall's top line, d out of its face); depth(s): how far down it must reach.
    function stones(len, P, depth, r, { size = 1, top = 0, max = 130, moss = 0.12 } = {}) {
      let deep = 0, area = 0; const m = Math.max(1, Math.ceil(len)); for (let k = 0; k <= m; k++) { const d = depth(len * k / m); deep = Math.max(deep, d); area += d * len / (m + 1); } if (deep < 0.05) return;
      const z = size * Math.max(1, Math.sqrt(area / (max * 0.2))), rh = 0.38 * z, sw = 0.55 * z, ref = P(len / 2, -deep / 2, -3); let id = 0;
      for (let k = 0; k < m; k++) { const a = len * k / m, b = len * (k + 1) / m, da = depth(a) + 0.35, db = depth(b) + 0.35; B.quad(P(a, -da, 0), P(b, -db, 0), P(b, top, 0), P(a, top, 0), JOINT, ref); }
      for (let q = 0, v = top; v > -deep; q++) { const h = rh * (0.82 + 0.36 * r(700 + q)); let s = -sw * r(720 + q) * 0.8; while (s < len) { const w = sw * (0.65 + 0.75 * r(740 + (id * 13) % 977)), a = Math.max(0, s), b = Math.min(len, s + w); id++; s += w; if (b - a < 0.12) continue; if (-v > depth((a + b) / 2) + 0.1) continue;
        const cx = (a + b) / 2, cy = v - h / 2, hw = (b - a) / 2 - 0.025, hh = h / 2 - 0.022, j = (n) => r(800 + (id * 7 + n * 131) % 1013), hex = j(1) < moss ? MOSS : STONE[Math.floor(j(2) * 5) % 5], Q = [[-1, -0.55], [-0.6, -1], [0.55, -1], [1, -0.5], [0.95, 0.6], [0.5, 1], [-0.55, 1], [-1, 0.5]].map(([x, y], n) => P(clamp(cx + x * hw * (0.88 + 0.16 * j(3 + n)), 0, len), cy + y * hh * (0.9 + 0.14 * j(12 + n)), 0.012)), c = P(cx + hw * 0.3 * (j(21) - 0.5), cy + hh * 0.35, 0.06 + 0.07 * z * j(22)); for (let n = 0; n < 8; n++) B.tri(Q[n], Q[(n + 1) % 8], c, hex, ref, 0.93 + 0.14 * j(24 + n)); } v -= h; }
    }
    // The plot: a level yard on [u0, u1] x [w0, w1], stone walls down to the ground wherever it falls away; ground(u, w): the land there, up from the yard.
    function yard({ u0, u1, w0, w1, ground, r, hex = [0x9a8f78, 0x91876f, 0xa3987f], lift = 0.05, open = '' }) {
      const nu = Math.max(2, Math.round((u1 - u0) / 1.7)), nw = Math.max(2, Math.round((w1 - w0) / 1.7)); for (let a = 0; a < nu; a++) for (let b = 0; b < nw; b++) { const U = (k) => mix(u0, u1, k / nu), V = (k) => mix(w0, w1, k / nw), h = hex[Math.floor(r(900 + a * 11 + b) * hex.length) % hex.length]; B.quad([U(a), lift, V(b + 1)], [U(a + 1), lift, V(b + 1)], [U(a + 1), lift, V(b)], [U(a), lift, V(b)], h, null, 0.97 + 0.06 * r(960 + a * 7 + b)); }
      let k = 0; for (const [name, a, b, n] of [['f', [u0, w1], [u1, w1], [0, 1]], ['e', [u1, w1], [u1, w0], [1, 0]], ['r', [u1, w0], [u0, w0], [0, -1]], ['l', [u0, w0], [u0, w1], [-1, 0]]]) {
        k++; if (open.includes(name)) continue; const len = Math.hypot(b[0] - a[0], b[1] - a[1]), at = (s, d) => [a[0] + (b[0] - a[0]) * s / len + n[0] * d, a[1] + (b[1] - a[1]) * s / len + n[1] * d], lean = 0.13;
        const drop = (s) => { const [x, z] = at(s, 0.1); return Math.max(0, lift - ground(x, z)); }, P = (s, v, d) => { const [x, z] = at(s, d - v * lean); return [x, lift + v, z]; }; let deep = 0; for (let q = 0; q <= 6; q++) deep = Math.max(deep, drop(len * q / 6));
        if (deep > 0.3) stones(len, P, drop, (q) => r(q + k * 0.37), { top: -0.06 });
        // its capping stones, long and a little proud
        for (let s = 0, q = 0; s < len - 0.05; q++) { const l = Math.min(len - s, 0.7 + 0.6 * r(980 + q + k * 31)), c = at(s + l / 2, -0.14), ang = Math.atan2(n[0], n[1]); if (deep > 0.3 || q % 1 === 0) B.within(c[0], 0, c[1], ang, () => B.box(-l / 2 + 0.015, l / 2 - 0.015, lift - 0.22, lift + 0.09 + 0.03 * r(990 + q + k * 17), -0.16, 0.2, STONE[Math.floor(r(1010 + q * 3 + k) * 5) % 5], { inset: 0.025 })); s += l; }
      }
    }
    // A low stone wall along u from a to b at w (0.62 high), on v = 0.
    function lowWall(a, b, w, r, { h = 0.62, th = 0.42, y = 0.05 } = {}) {
      const len = b - a; if (len < 0.4) return; const top = y + h; B.box(a, b, y - 0.1, top - 0.04, w - th / 2, w + th / 2 - 0.05, JOINT, { open: 'bf' }); stones(len, (s, v, d) => [a + s, top + v, w + th / 2 - 0.06 + d], () => h, r, { max: 60 }); in2((a + b) / 2, 0, w, Math.PI, () => stones(len, (s, v, d) => [-len / 2 + s, top + v, th / 2 - 0.02 + d], () => h, (q) => r(q + 0.5), { max: 22, size: 1.3 }));
      for (let s = 0, q = 0; s < len - 0.05; q++) { const l = Math.min(len - s, 0.45 + 0.5 * r(1100 + q)); B.box(a + s + 0.01, a + s + l - 0.01, top - 0.08, top + 0.05 + 0.07 * r(1120 + q), w - th / 2 - 0.03, w + th / 2 + 0.05, r(1140 + q) < 0.18 ? MOSS : STONE[Math.floor(r(1160 + q) * 5) % 5], { inset: 0.05 }); s += l; }
    }
    function bambooFence(a, b, w, r, { h = 1.35, y = 0.05 } = {}) { // canes tied to rails between posts
      const n = Math.max(1, Math.round((b - a) / 1.8)), m = Math.round((b - a) / 0.13); for (let k = 0; k <= n; k++) { const u = mix(a, b, k / n); B.tube([[u, y - 0.2, w - 0.05, 0.065], [u, y + h + 0.08, w - 0.05, 0.06]], 6, WOOD); }
      for (let k = 0; k <= m; k++) { const u = mix(a, b, k / m), v = y + h * (0.97 + 0.05 * r(1200 + k)); B.box(u - 0.045, u + 0.045, y + 0.06, v, w, w + 0.045, [0x978a5c, 0x8b7f55, 0xa2966a, 0x7f7650][Math.floor(r(1240 + k) * 4) % 4], { open: 'br' }); } for (const v of [0.35, 0.95]) B.box(a, b, y + v, y + v + 0.07, w + 0.04, w + 0.09, 0x756a45, { open: 'r' });
    }
    // The way in at u: two upright stones, or a small roofed gate; stones to walk on to the door.
    function entry({ u, w, to, gate = false, half = 0.75, roof: hex = 0x454b54, r, y = 0.05 }) {
      if (gate) { for (const s of [1, -1]) { B.box(u + s * (half + 0.1) - 0.09, u + s * (half + 0.1) + 0.09, y - 0.2, y + 2.1, w - 0.1, w + 0.1, WOOD, { open: 'bt' }); B.lathe(u + s * (half + 0.1), w, [[0.2, -0.05], [0.18, y + 0.1]], 6, STONE[1]); } B.box(u - half - 0.45, u + half + 0.45, y + 1.95, y + 2.1, w - 0.08, w + 0.08, WOOD, { open: '' }); in2(u, 0, w, 0, () => roof({ U: half + 0.6, W: 0.72, y: y + 2.12, rise: 0.42, inset: 0.14, hex, seed: 4, cap: 0.6, pitch: 0.34, wall: OLDW, beams: false })); for (const s of [1, -1]) B.within(u + s * half, 0, w - 0.05, s * 1.25, () => boards(...(s > 0 ? [-half, 0] : [0, half]), y + 0.08, y + 1.75, 0, BOARD, 3)); lamp(u + half + 0.1, y + 1.55, w + 0.1); }
      else for (const s of [1, -1]) B.lathe(u + s * (half + 0.14), w, [[0.2, -0.15], [0.19, y + 0.55 + 0.2 * r(1301 + s)], [0.1, y + 0.72 + 0.22 * r(1301 + s)]], 6, STONE[s > 0 ? 0 : 3], { turn: r(1303 + s) * 3 });
      const n = Math.max(2, Math.round((w - to[1]) / 0.62)); for (let k = 0; k < n; k++) { const t = (k + 0.6) / n; B.lathe(mix(u, to[0], t) + (k % 2 ? 0.13 : -0.13), mix(w, to[1], t), [[0.32, y - 0.1], [0.3 + 0.05 * r(1310 + k), y + 0.05], [0.24, y + 0.075]], 7, STONE[Math.floor(r(1320 + k) * 5) % 5], { turn: k, sq: 0.8 }); }
    }

    // ---- the open-air bath, on v = 0 its floor: water level with the rim, a roof over one end, a screen toward the road ----
    function bath({ kind = 'green', r, roof: hex = 0x3b3d40 }) {
      const col = { green: [0x7fa596, 0x8fb5a4, 0x6e9486], milky: [0x93b0b6, 0xa6c0c4, 0x84a2aa], tub: [0x3f5552, 0x4c6461, 0x354846] }[kind], tub = kind === 'tub', v = 0.3, n = 12, R = (j) => (tub ? 1 : 0.9 + 0.22 * r(10 + (j % n))), at = (j, k = 1, y = v) => { const a = (j / n) * TAU; if (tub) { const c = Math.cos(a), s = Math.sin(a), m = Math.max(Math.abs(c), Math.abs(s)); return [c / m * 1.05 * k, y, s / m * 1.4 * k]; } return [Math.cos(a) * 1.2 * R(j) * k, y, Math.sin(a) * 1.6 * R(j) * k]; };
      for (let j = 0; j < n; j++) { const mm = [0.1, v, -0.3]; L.tri(at(j, 0.55), at(j + 1, 0.55), mm, col[1], [0, -9, 0]); L.quad(at(j), at(j + 1), at(j + 1, 0.55), at(j, 0.55), col[j % 3 === 0 ? 2 : 0], [0, -9, 0]); }
      if (tub) for (const [a, b, c, d] of [[-1.25, 1.25, 1.4, 1.62], [-1.25, 1.25, -1.62, -1.4], [-1.25, -1.05, -1.4, 1.4], [1.05, 1.25, -1.4, 1.4]]) B.box(a, b, -0.1, v + 0.06, c, d, 0x7a6248, { top: 0x9c8060 });
      else { const crust = kind === 'milky', m = 17; for (let j = 0; j < m; j++) { const a = (j / m) * TAU + 0.1 * r(30 + j), big = j === 4 || j === 11, entryS = j === 7, s = big ? 0.55 : 0.24 + 0.17 * r(50 + j), k = 1 + s * 0.42, x = Math.cos(a) * (1.2 * k + 0.06), z = Math.sin(a) * (1.6 * k + 0.06), hh = entryS ? v + 0.05 : v + (big ? 0.42 : 0.03 + 0.2 * r(70 + j)), wet = 0x4a4845, dry = crust ? [0x9ea39f, 0xa9aca4, 0x92989a][j % 3] : [0x8c8579, 0x7b756a, 0x99907f][j % 3]; B.lathe(x, z, [[s * 1.12, -0.15], [s * 1.08, v * 0.55], [s * 0.78, hh * 0.86], [s * (entryS ? 0.72 : 0.36), hh]], 7, (q, i) => (q === 0 ? wet : (i + j) % 3 ? dry : dim(dry, 0.9)), { turn: j * 1.7, sq: 0.85 }); }
        const o = 9.3, p = at(o, 1.25, 0.035), q = at(o, 1.95, 0.035); B.quad([p[0] - 0.3, p[1], p[2]], [p[0] + 0.3, p[1], p[2]], [q[0] + 0.5, q[1], q[2]], [q[0] - 0.4, q[1], q[2]], crust ? 0xaab0ac : 0x7a4c36, [0, -5, 0]); } // where it spills over: rust, or white crust
      // hot water in from a wooden spout
      B.lathe(-1.35, -1.25, [[0.42, -0.1], [0.36, 0.5], [0.2, 0.78]], 7, 0x6b665c, { turn: 1 }); B.tube([[-1.4, 0.78, -1.2, 0.07], [-0.72, 0.66, -0.85, 0.06]], 6, BAMBOO); L.quad([-0.76, 0.64, -0.88], [-0.68, 0.64, -0.82], [-0.6, v, -0.78], [-0.72, v, -0.86], 0xdce8e6, [-2, 0, 2]);
      // the roof: rough posts, boards, over its far end
      const y = 2.25; if (kind !== 'milky') { const f = tub ? 1.5 : 0.35, b = -2.1; for (const [a, w] of [[-1.55, f], [1.55, f], [-1.55, b], [1.55, b]]) { B.tube([[a, -0.1, w, 0.1], [a, y + 0.05, w, 0.085]], 6, (q, j) => (j % 2 ? 0x5b4a39 : 0x66543f)); B.lathe(a, w, [[0.24, -0.1], [0.2, 0.1]], 6, STONE[1]); } for (const w of [f, b]) B.tube([[-1.95, y, w, 0.09], [1.95, y, w, 0.09]], 6, 0x5b4a39); in2(0, 0, (f + b) / 2, 0, () => roof({ U: 2.2, W: (f - b) / 2 + 0.55, y: y + 0.05, rise: 0.75, inset: 0.3, hex, wall: BOARD, beams: false, seed: 7, cap: 0.65, pitch: 0.44 })); G.box(-0.1, 0.1, y - 0.35, y - 0.08, -0.35 - 0.1, -0.35 + 0.1, LIT, { open: '' }); B.box(-0.13, 0.13, y - 0.08, y - 0.03, -0.48, -0.22, WOOD, { open: '' }); }
      else { B.box(1.4, 1.58, -0.1, 0.95, 1.3, 1.48, WOOD, { open: 'b' }); G.box(1.37, 1.61, 0.95, 1.2, 1.27, 1.51, LIT, { open: '' }); B.box(1.32, 1.66, 1.2, 1.26, 1.22, 1.56, WOOD, { open: '', inset: 0.03 }); }
      bambooFence(-1.85, 1.1, 2.28, r, { h: 1.65, y: 0 }); // the screen, a gap at its end
      for (const [a, w] of [[1.15, 1.75], [0.85, 1.95]]) { B.lathe(a, w, [[0.13, 0], [0.16, 0.2]], 7, (q, j) => (j % 2 ? 0xb98f5c : 0xc7a06b), { cap: false }); B.poly(Array.from({ length: 7 }, (_, s) => [a + Math.cos(s / 7 * TAU) * 0.13, 0.08, w - Math.sin(s / 7 * TAU) * 0.13]), 0x7a5f45); }
      for (const [a, w] of [[-1.7, 1.7], [1.72, -1.4], [-1.72, 0.4]]) for (let k = 0; k < 7; k++) { const t = k / 7 * TAU + r(90 + k), l = 0.4 + 0.25 * r(100 + k); B.tri([a - Math.sin(t) * 0.06, 0.02, w + Math.cos(t) * 0.06], [a + Math.sin(t) * 0.06, 0.02, w - Math.cos(t) * 0.06], [a + Math.cos(t) * l, 0.26, w + Math.sin(t) * l], k % 2 ? 0x4f7a3a : 0x426b31); B.tri([a - Math.sin(t) * 0.06, 0.02, w + Math.cos(t) * 0.06], [a + Math.cos(t) * l, 0.26, w + Math.sin(t) * l], [a + Math.sin(t) * 0.06, 0.02, w - Math.cos(t) * 0.06], 0x3c602c); }
      steam(0, v + 0.1, -0.2, { n: 8, size: 1.15, r, spread: [0.9, 1.2] });
    }
    function steam(u, v, w, { n = 5, size = 1, smoke = false, spread = [0.2, 0.2], r }) { // (smoke: one joined plume, as a chimney's; steam: a few thin strands)
      const T = smoke ? 1 : Math.max(2, Math.round(n / 2)), m = smoke ? 12 : 9;
      for (let t = 0; t < T; t++) {
        const p = smoke ? B.F(u, v, w) : B.F(u + ((t + r(1400 + t)) / T - 0.5) * 2 * spread[0], v, w + (r(1410 + t) - 0.5) * 2 * spread[1]), rate = (smoke ? 0.06 : 0.1) + 0.02 * r(1430 + t), s = smoke ? size : size * (0.5 + 0.25 * r(1440 + t)), at = r(1420 + t); p[1] = lift(B.anchor?.[0] ?? p[0], p[1], B.anchor?.[1] ?? p[2]);
        for (let k = 0; k < m; k++) puffs.push([p, at + (k + 0.15 * r(1450 + k)) / m, rate, s, smoke ? 2 : 1]);
      }
    }

    function meshes() {
      const out = [], add = (S, mat, name) => { if (!S.p.length) return; const m = new THREE.Mesh(S.geometry(), mat); m.name = name; out.push(m); return m; }; { const m = add(G, paper, 'paper'); if (m) setRooms(m.geometry, G.rooms); } const w = add(L, pool, 'bathwater'); if (w) w.receiveShadow = true;
      if (puffs.length) out.push(puffMesh(puffs, 10));
      return out;
    }
    return { B, G, L, place, anchor, level, base, stepsDown, within: in2, roof, skirt, ridge, pane, old, farm, kura, wood, stones, yard, lowWall, bambooFence, entry, bath, steam, shoji, lattice, boards, lamp, meshes };
  }
  return { kit, smoke, mats: [paper, pool, steamMat], update: (t) => { uT.value = t; if (CL.wind) uWind.value.set(CL.wind.x, CL.wind.z); } };
}
