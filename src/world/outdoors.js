import * as THREE from 'three';
import { Solid } from './solid.js';
import { inkMaterial } from './ink.js';
import { STONES } from './masonry.js';

// What people put out and take in again: washing, parasols, café chairs, market goods, a beach's loungers (design/world/177-lived-in.md).
//
//   B.out('wash', () => …)           (solid.js) what is built in it is out only at its own hours, in its own weather
//   const yards = createOutdoors({ toon, CL, propMat });
//   g.add(...yards.meshes(B.outs, shift))    a piece of road's, one mesh a habit; shift: how many hours later than the rule this street is
//   yards.update(t, camera)          looks who should be out. Nothing changes where it can be seen: only far off or behind the camera
//   yards.now()                      everything as it should be at once
//   yards.ink(mesh, lines)           the lines of cloth that stirs, stirring with it
//
// A piece that has gone in is not drawn at all: no lines, no shadow. Cloth ('wash') hangs from the top of each thing put out and swings with the real wind (CL.wind).
const night = (h, a, b) => (a < b ? h >= a && h < b : h >= a || h < b);
// (h: 0-24; w: winter; foul: rain or snow coming down; storm: a hard wind)
const RULES = {
  stones: () => true,                                                                // a wall's own stones (masonry.js): always there, in a mesh of their own because they throw no shadow (the wall behind them does) and are not drawn from far off
  sun: (s) => !s.w && !s.foul && !s.storm && night(s.h, 9, 20),                       // a parasol open …
  shut: (s) => !s.w && !RULES.sun(s),                                                // … and the same one tied up
  seat: (s) => !s.foul && !s.storm && (s.w ? night(s.h, 10, 17) : night(s.h, 8.5, 0.5)), // café chairs round the tables …
  stack: (s) => !RULES.seat(s),                                                      // … or in a pile
  beach: (s) => !s.w && !s.foul && !s.storm && night(s.h, 8.5, 19.5),
  stall: (s) => !s.snow && !s.storm && night(s.h, 7.5, 16.8),                         // a market's canvas and goods (rain never stopped one)
  wash: (s) => !s.foul && !s.storm && s.wet < 0.35 && night(s.h, 8.7, 17.6),
  wash2: (s) => !s.foul && !s.storm && s.wet < 0.35 && night(s.h, 10.2, 19),            // (the neighbours')
  air: (s) => !s.foul && !s.storm && s.wet < 0.3 && night(s.h, 9.4, 15.4),              // bedding and rugs over a rail (homely.js)
  reed: (s) => s.y,                                                                  // a reed blind against the summer's sun
  flowers: (s) => !s.w,
  shut1: (s) => s.storm || (s.y && !s.foul && night(s.h, 11.7, 17.3)) || night(s.h, 22.2, 7.3), // the sunny side's shutters: to against the heat of a summer's day, and at night …
  open1: (s) => !RULES.shut1(s),                                                       // … the same ones folded back
  shut2: (s) => s.storm || night(s.h, s.y ? 22.8 : 21.4, 7.9),                          // (others only at night, earlier when it is cold)
  open2: (s) => !RULES.shut2(s),
  roll: (s) => night(s.h, 20.4, 8.6),                                                   // a shop's roller shutter, down
  ...Object.fromEntries([0, 1, 2, 3].map((k) => [`bins${k}`, (s) => (s.h >= 18 ? s.d + 1 : s.d) % 4 === k && (s.h >= 18 || s.h < 12)])), // wheelie bins at the gate: a street's own day in four, from the evening before
  awning: (s) => !s.foul && !s.storm && night(s.h, 8.8, 19.4),
};
// p: in the world; n: its cloth's face; d: m under the line it hangs from. The wind leans it over and it flutters about there, more at the foot; almost still in calm air.
const STIR = /* glsl */ `uniform float uT; uniform vec2 uWind;
  vec3 stir(vec3 p, vec3 n, float d) {
    float v = length(uWind); vec2 way = uWind / max(v, 0.01), m = n.xz / max(length(n.xz), 0.01); v = clamp(v, 0.3, 7.0);
    float a = uT * (1.5 + 0.35 * v) + p.x * 1.1 + p.z * 1.7, f = d * (0.055 * v + (0.02 + 0.03 * v) * sin(a) + 0.012 * v * sin(a * 2.3 + d * 3.5));
    vec2 to = m * dot(m, way) * f * 1.15 + way * f * 0.12; return p + vec3(to.x, dot(to, to) / max(2.0 * d, 0.1), to.y);
  }
`;

export function createOutdoors({ toon, CL, propMat }) {
  const uT = { value: 0 }, uWind = { value: new THREE.Vector2() }, all = [], C = new THREE.Vector3(), dir = new THREE.Vector3(), eye = new THREE.Vector3();
  const stirred = (mat, tag) => {
    const prev = mat.onBeforeCompile, key = mat.customProgramCacheKey?.call(mat) ?? '';
    mat.onBeforeCompile = (s, r) => { prev?.call(mat, s, r); Object.assign(s.uniforms, { uT, uWind }); s.vertexShader = `attribute float aHang;\n${STIR}` + s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n  if (aHang > 0.0) transformed = stir(transformed, normal, aHang);'); };
    mat.customProgramCacheKey = () => key + tag; return mat;
  };
  const cloth = stirred(toon({ vertexColors: true }), '|stir'), depth = stirred(new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking }), '|stir');
  const line = inkMaterial(); Object.assign(line.uniforms, { uT, uWind });
  line.vertexShader = `attribute vec2 iH;\n${STIR}` + line.vertexShader.replace('b = (modelMatrix * vec4(iB, 1.0)).xyz, ca', 'b = (modelMatrix * vec4(iB, 1.0)).xyz; if (iH.x > 0.0) a = stir(a, nA, iH.x); if (iH.y > 0.0) b = stir(b, nA, iH.y); vec3 ca');

  let was = null, n = 0;
  const state = () => ({ h: CL.uHour.value, d: CL.day ?? 0, w: CL.uSeason.value.w > 0.5, y: CL.uSeason.value.y > 0.5, foul: (CL.sky.rain ?? 0) > 0.12 || CL.fresh > 0.12, snow: CL.fresh > 0.3 || CL.uSnow.value > 0.5, storm: CL.wind.gust > 0.8, wet: CL.uWet?.value ?? 0 });
  const should = (o, s) => RULES[o.userData.habit]({ ...s, h: (s.h - o.userData.shift + 24) % 24 });
  function meshes(outs, shift = 0) {
    const L = [];
    for (const [habit, o] of Object.entries(outs ?? {})) {
      if (!o.p.length) continue; const hang = habit.startsWith('wash'), g = Object.assign(new Solid(), { p: o.p, c: o.c, a: o.a }).geometry(), m = new THREE.Mesh(g, hang ? cloth : propMat);
      if (hang) { g.setAttribute('aHang', new THREE.Float32BufferAttribute(o.h, 1)); m.customDepthMaterial = depth; }
      m.name = 'outdoors'; m.receiveShadow = true; m.castShadow = habit !== 'stones'; m.userData.habit = habit; m.userData.shift = shift; m.visible = should(m, state()); all.push(m); L.push(m);
    }
    return L;
  }
  // (the lines are made from the finished mesh: each end hangs as far down as the corner it came from)
  function ink(mesh, lines) {
    const H = mesh.geometry.attributes.aHang; if (!H) return; const P = mesh.geometry.attributes.position, at = new Map(), A = lines.geometry.attributes.iA, B = lines.geometry.attributes.iB, W = new Float32Array(A.count * 2);
    for (let i = 0; i < P.count; i++) at.set(`${P.getX(i)},${P.getY(i)},${P.getZ(i)}`, H.getX(i)); for (let i = 0; i < A.count; i++) { W[i * 2] = at.get(`${A.getX(i)},${A.getY(i)},${A.getZ(i)}`) ?? 0; W[i * 2 + 1] = at.get(`${B.getX(i)},${B.getY(i)},${B.getZ(i)}`) ?? 0; }
    lines.geometry.setAttribute('iH', new THREE.InstancedBufferAttribute(W, 2)); lines.material = line;
  }
  function look(camera, gone, every) {
    const s = state(); if (camera) { camera.getWorldPosition(eye); camera.getWorldDirection(dir); }
    for (let k = all.length - 1; k >= 0; k--) {
      const m = all[k]; if (gone?.(m)) { all.splice(k, 1); continue; }
      if (m.userData.habit === 'stones') { const b = m.geometry.boundingSphere; if (camera && b) { const d = (C.copy(b.center).applyMatrix4(m.matrixWorld).sub(eye).length() - b.radius) * Math.tan(((camera.fov ?? 55) * Math.PI) / 360) / 0.52; if (m.visible ? d > STONES.far + 20 : d < STONES.far) m.visible = !m.visible; } continue; }
      const to = should(m, s); if (to === m.visible) continue;
      if (!every && camera && m.geometry.boundingSphere) { const b = m.geometry.boundingSphere; C.copy(b.center).applyMatrix4(m.matrixWorld).sub(eye); if (C.length() - b.radius < 260 && C.dot(dir) > -b.radius - 15) continue; }
      m.visible = to;
    }
  }
  function update(t, camera, gone) {
    uT.value = t % 1000; uWind.value.set(CL.wind.x, CL.wind.z); const h = CL.uHour.value, d = was === null ? 0 : Math.abs(((h - was + 36) % 24) - 12), jump = d > 0.4; was = h; // (the clock set by hand, or joining somebody else's day)
    if (jump) look(null, gone, true); else if (++n % 20 === 0) look(camera, gone, false);
  }
  return { meshes, ink, update, now: () => look(null, null, true), mats: [cloth, depth, line], get all() { return all; } };
}

// A window's shutters: open() draws them folded back, shut() drawn to; some move by the hour, some never do. p: a point of the window in the builder's frame (each window goes its own way by where it is);
// closed: the share nobody has opened for a long time.
export function leaves(B, p, open, shut, closed = 0.14) {
  const P = B.F(...p), s = Math.sin(P[0] * 12.9898 + P[1] * 37.719 + P[2] * 78.233) * 43758.5453, q = s - Math.floor(s);
  if (q < closed) shut(); else if (q < closed + 0.28) { B.out('open1', open); B.out('shut1', shut); } else if (q < closed + 0.52) { B.out('open2', open); B.out('shut2', shut); } else open();
}
// Wheelie bins at a house's gate, n of them side by side along u from u0, their fronts toward +w: at w, on the ground y(u, w). The whole street's go out together (street: any number, the row's own).
export function bins(B, u0, w, n, y, street, rnd) {
  B.out(`bins${street & 3}`, () => { for (let k = 0; k < n; k++) { const hex = [0x3a4a42, 0x35445c, 0x4a4d50][Math.floor(rnd(k) * 3)], lid = rnd(k + 9) < 0.4 ? 0x7a5540 : hex, u = u0 + k * 0.68, t = (rnd(k + 5) - 0.5) * 0.3; B.within(u, y(u, w), w, t, () => {
    const a = 0.23, b = 0.28, q = 0.27, s = 0.34, H = 0.98, P = [[-a, 0.06, -q], [a, 0.06, -q], [a, 0.06, q], [-a, 0.06, q]], Q = [[-b, H, -s], [b, H, -s], [b, H, s], [-b, H, s]], m = [0, 0.5, 0];
    for (let i = 0; i < 4; i++) { const j = (i + 1) % 4; B.quad(P[i], P[j], Q[j], Q[i], hex, m, i === 2 ? 1.06 : 0.94); } B.box(-b - 0.02, b + 0.02, H, H + 0.07, -s - 0.02, s + 0.04, lid, { inset: 0.03 }); B.box(-b, b, H - 0.02, H + 0.05, -s - 0.1, -s - 0.02, hex); for (const g of [-1, 1]) B.box(g * 0.25 - 0.03, g * 0.25 + 0.03, 0, 0.2, -s - 0.04, -s + 0.16, 0x1c1d20); }); } });
}
// A roller shutter over a shop's front: slats from v0 up to v1, in its wall's frame F(u, v, d).
export function roller(B, F, u0, u1, v0, v1, d, hex = 0x9aa3a6) {
  B.out('roll', () => { const n = Math.max(4, Math.round((v1 - v0) / 0.42)), m = F((u0 + u1) / 2, (v0 + v1) / 2, -3); for (let k = 0; k < n; k++) { const a = v0 + (v1 - v0) * k / n, b = v0 + (v1 - v0) * (k + 1) / n; B.quad(F(u0, a, d + 0.025), F(u1, a, d + 0.025), F(u1, b, d), F(u0, b, d), hex, m, k & 1 ? 0.93 : 1); } });
}

// Washing pegged along a line of l metres, a few different things with gaps between, each swinging by itself. P(s, v, o) → a point: s m along the line, v under it, o out to one side.
// r: random numbers; cols: its colours, white first and most; long: room for sheets.
const LINEN = [0xf4f1e8, 0xe9ecee, 0x8fb0cc, 0xc4584a, 0xe4c98a, 0x3f79ab];
export function pegged(B, P, l, r, { cols = LINEN, long = true, habit = r() < 0.6 ? 'wash' : 'wash2', full = 0.9 } = {}) {
  const sheet = (pts, hex) => { for (let k = 0; k + 1 < pts.length; k++) { const [a, b] = pts[k], [d, c] = pts[k + 1]; B.quad(a, b, c, d, hex); B.quad(b, a, d, c, hex); } }; // (both faces: so its edges are inked)
  let s = 0.12 + 0.2 * r();
  while (s < l - 0.3) {
    const q = r(), kind = long && q < 0.3 ? 0 : q < 0.5 ? 1 : q < 0.72 ? 2 : q < 0.86 ? 3 : 4, [w, h] = [[1.05 + 0.5 * r(), 1.0 + 0.45 * r()], [0.48, 0.78 + 0.2 * r()], [0.5, 0.64], [0.36, 0.84], [0.24, 0.3]][kind], hex = kind === 0 && r() < 0.7 ? cols[0] : cols[Math.floor(r() * 0.999 * cols.length)], o = 0.04 * (r() - 0.5), e = 0.03 * (r() - 0.5);
    if (s + w > l - 0.08) { if (w < 0.5) break; s += 0.3; if (r() < 0.5) continue; break; }
    if (r() < full) B.out(habit, () => {
      const s0 = s, s1 = s + w;
      if (kind === 3) { sheet([[P(s0, 0, 0), P(s1, 0, 0)], [P(s0, 0.24, o), P(s1, 0.24, o)]], hex); for (const [a, b] of [[s0, s0 + w * 0.46], [s1 - w * 0.46, s1]]) sheet([[P(a, 0.24, o), P(b, 0.24, o)], [P(a + e, h, o * 2), P(b + e, h, o * 2)]], hex); }
      else { sheet([[P(s0, 0, 0), P(s1, 0, 0)], [P(s0 + e, h, o * 2), P(s1 + e, h * 0.97, o * 2)]], hex); // (one piece: a row of corners half way down would be inked as a fold)
       
        if (kind === 2) for (const g of [0, 1]) { const a = g ? s1 : s0, k = g ? 0.17 : -0.17, T = [P(a, 0.02, 0.01), P(a + k, 0.25, 0.01), P(a + k * 0.55, 0.36, 0.01), P(a, 0.24, 0.01)]; B.quad(...T, hex); B.quad(T[3], T[2], T[1], T[0], hex); } } // (a shirt's sleeves)
    });
    s += w + 0.06 + 0.16 * r() + (r() < 0.12 ? 0.6 : 0);
  }
}
// A line under a window, on two iron arms; F(u, v, d): the wall's own frame, as the houses' (d: out from it).
export function underSill(B, F, u, v, w, r, cols = LINEN) {
  const a = w / 2, d = 0.5; for (const g of [-a, a]) B.bar(F(u + g, v, 0), F(u + g, v, d + 0.04), 0.03, 0.03, 0x4a4c50); for (const o of [d, d - 0.22]) B.bar(F(u - a, v, o), F(u + a, v, o), 0.015, 0.015, 0xd8d4c8);
  pegged(B, (s, v1, o) => F(u - a + s, v - v1, d + o), w, r, { cols, long: w > 1.9 }); if (r() < 0.45) pegged(B, (s, v1, o) => F(u - a + s, v - v1, d - 0.22 + o), w, r, { cols, long: false, full: 0.6 });
}
