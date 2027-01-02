import * as THREE from 'three';

// Birds (design/world/177-lived-in.md): gulls over the water, black kites circling high over Japan's harbours and paddies, swallows over village streets from spring to summer's end.
//
//   const birds = createBirds({ toon, CL, S, hash, ch, pt, elevation, regionW, country, side });   scene.add(birds.group)
//   birds.update(t, i, camera)       i: the road sample the camera is at
//   birds.list                       the flocks about: { k, kind, n, p: [x, y, z], out }
//
// A flock belongs to a place on the road (hash of its number), each bird to its own loop there; where it is follows from the time alone, in the vertex shader.
// Out by day and in fair enough weather; like all that comes and goes, one only does so far off or behind the camera. No loop comes between a car and its camera:
// gulls keep to the sea's side, kites far up, swallows above 7 m.
const EVERY = 90, BACK = 110, AHEAD = 300; // samples of 2 m
// span, m; wr: where the wing bends, of half a span; v: m/s; r, w: its loop's radius and how much that wanders; bob: m up and down; beat: wing beats a second (by eye);
// big: drawn larger than life, or it is a dot from a car; flap: how far, rad; rest: the share of the time it glides; arm, hand: how the two halves of a wing are held in a glide, rad
const KINDS = {
  gull: { big: 1.6, glow: 0x3c4046, span: 1.4, wr: 0.42, v: [8, 11], r: [10, 24], w: 0.4, bob: 3, beat: 2.8, flap: 0.5, rest: 0.6, arm: 0.3, hand: -0.3, body: [0.62, 0.075], top: 0xa9b3ba, under: 0xf4f4f0, trunk: 0xf6f6f2, tip: 0x24272c, bill: 0xe8b23a, tail: [0.17, 0.1, 0], tailHex: 0xf6f6f2, lead: 0.1, chord: [0.2, 0.17, 0.02], sweep: 0.12 },
  kite: { span: 1.5, wr: 0.45, v: [7, 9], r: [18, 40], w: 0.2, bob: 2, beat: 2.2, flap: 0.3, rest: 0.9, arm: 0.07, hand: -0.03, body: [0.6, 0.075], top: 0x6b4a33, under: 0x5a3d2b, trunk: 0x74523a, tip: 0x2e231d, patch: 0xd9c6a4, bill: 0x3a3634, tail: [0.27, 0.14, -0.035], tailHex: 0x7d5a40, lead: 0.06, chord: [0.26, 0.27, 0.16], sweep: 0.05 },
  swallow: { big: 1.3, span: 0.42, wr: 0.34, v: [8, 12], r: [7, 13], w: 0.75, bob: 2.2, beat: 7, flap: 0.75, rest: 0.45, arm: 0.1, hand: -0.15, body: [0.19, 0.026], top: 0x25304f, under: 0x4a4a52, trunk: 0xf1e9dc, back: 0x25304f, tip: 0x1c2338, bill: 0x25304f, tail: [0.1, 0.026, 0.08], tailHex: 0x1f2740, lead: 0.02, chord: [0.08, 0.07, 0.006], sweep: 0.11 },
};

// One bird, flat out, nose to +z, its back up. aW: how far along its wing (m, 0: not wing).
function bird(K) {
  const p = [], n = [], c = [], a = [], col = new THREE.Color(), e = new THREE.Vector3(), f = new THREE.Vector3();
  const tri = (A, B, C, hex, up = null) => { e.subVectors(new THREE.Vector3(...B), new THREE.Vector3(...A)); f.subVectors(new THREE.Vector3(...C), new THREE.Vector3(...A)); e.cross(f).normalize(); if (up !== null && e.y * up < 0) { [B, C] = [C, B]; e.negate(); } col.setHex(hex); for (const q of [A, B, C]) { p.push(...q); n.push(e.x, e.y, e.z); c.push(col.r, col.g, col.b); } };
  const flat = (pts, top, under, g = 0.006) => { for (let k = 1; k + 1 < pts.length; k++) { const q = [pts[0], pts[k], pts[k + 1]]; tri(...q.map(([x, y, z]) => [x, y + g, z]), top, 1); tri(...q.map(([x, y, z]) => [x, y - g, z]), under, -1); } };
  const [L, R] = K.body, H = K.span / 2, w = H * K.wr, back = K.back ?? K.trunk;
  // the trunk: nose, shoulders, rump; six-sided
  const ring = (z, r) => Array.from({ length: 6 }, (_, k) => { const t = (k + 0.5) / 6 * Math.PI * 2; return [Math.cos(t) * r, Math.sin(t) * r * 0.9, z]; }), nose = [0, 0, L * 0.5], rings = [ring(L * 0.34, R * 0.72), ring(L * 0.1, R), ring(-L * 0.3, R * 0.6)], end = [0, 0.01, -L * 0.5];
  for (let k = 0; k < 6; k++) { const j = (k + 1) % 6, hex = k < 3 ? back : K.trunk; const out = (A, B, C, h) => { const m = (A[1] + B[1] + C[1]); tri(A, B, C, h, m === 0 ? null : m); }; out(rings[0][k], rings[0][j], nose, hex); for (let q = 0; q < 2; q++) { const [A, B, C, D] = [rings[q][k], rings[q][j], rings[q + 1][j], rings[q + 1][k]]; out(A, B, C, hex); out(A, C, D, hex); } out(rings[2][k], rings[2][j], end, hex); }
  flat([[-R * 0.25, 0, L * 0.46], [R * 0.25, 0, L * 0.46], [0, -0.008, L * 0.46 + R * 1.2]], K.bill, K.bill);
  // the tail: spread; its third number: how much further its corners reach than its middle (a fork), below 0 as well, a shallow notch
  const [tl, tw, tf] = K.tail, z0 = -L * 0.36, z1 = z0 - tl; for (const s of [-1, 1]) flat(K.span < 0.6 ? [[0, 0, z0], [s * R * 0.5, 0, z0], [s * tw, 0, z1 + tf * 0.35], [s * tw * 1.25, 0, z1 - tf * 0.5], [s * tw * 0.45, 0, z1 + tf * 0.6], [0, 0, z1 + tf * 0.7]] : [[0, 0, z0], [s * R * 0.5, 0, z0], [s * tw, 0, z1], [0, 0, z1 - tf]], K.tailHex, K.tailHex);
  const trunk = p.length / 3; for (let k = 0; k < trunk; k++) a.push(0);
  // the wings: arm, hand, and the dark end
  const [c0, c1, c2] = K.chord, lead = L * 0.24, x1 = mix(w, H, 0.62), at = (u) => { const t = (u - w) / (H - w); return t < 0 ? [lead + K.lead * (1 + t * 1), mix(c0, c1, u / w)] : [lead + K.lead - K.sweep * t * t * (K.span < 0.6 ? 1 : 1.4), mix(c1, c2, t ** 1.2)]; };
  for (const s of [-1, 1]) { const P = (u, k) => { const [l, ch] = at(u); return [s * u, 0, l - ch * k]; }, part = (u0, u1, top, under) => flat([P(u0, 0), P(u1, 0), P(u1, 1), P(u0, 1)], top, under);
    part(0.0, w, K.top, K.under); part(w, x1, K.top, K.patch ?? K.under);
    if (K.patch) for (let k = 0; k < 5; k++) { const q0 = k / 5, q1 = (k + 0.72) / 5, [l, chd] = at(x1), [l2] = at(H), far = H * (1 - 0.1 * Math.abs(k - 1)); flat([[s * x1, 0, l - chd * q0], [s * far, 0, l2 - chd * q0 * 1.1], [s * far, 0, l2 - chd * q0 * 1.1 - 0.025], [s * x1, 0, l - chd * q1 - 0.01]], K.tip, K.tip); } // (the fingers of its hand)
    else part(x1, H, K.tip, K.tip); }
  for (let k = trunk; k < p.length / 3; k++) a.push(p[k * 3]);
  const g = new THREE.InstancedBufferGeometry(); for (const [name, A, s] of [['position', p, 3], ['normal', n, 3], ['color', c, 3], ['aW', a, 1]]) g.setAttribute(name, new THREE.Float32BufferAttribute(A, s)); return g;
}
const mix = (a, b, t) => a + (b - a) * t;

const FLY = /* glsl */ `attribute float aW; attribute vec4 iAt, iFly, iOwn; uniform float uT; uniform vec4 uWing, uHeld;
  // iAt: the middle of its loop, its radius; iFly: turns a second (the sign: which way round), where it starts, how much the loop wanders, m up and down; iOwn: size, its own number, its loop's stretch
  vec3 loop(float t) { float a = 6.28318 * (t * iFly.x + iFly.y), q = iOwn.y * 6.28318, r = iAt.w * (1.0 + iFly.z * 0.5 * sin(a * 0.62 + q)); return vec3(cos(a) * r * iOwn.z, iFly.w * (sin(a * 0.83 + q * 3.0) + 0.5 * sin(a * 1.7 + q)), sin(a) * r / iOwn.z); }
`;
const BODY = /* glsl */ `
  float bt = uT; vec3 l0 = loop(bt - 0.08), l1 = loop(bt), l2 = loop(bt + 0.08), way = normalize(l2 - l0), acc = (l2 - 2.0 * l1 + l0) / 0.0064;
  vec3 rt = normalize(cross(vec3(0.0, 1.0, 0.0), way)); float lean = clamp(atan(dot(acc, rt), 9.8), -1.1, 1.1);
  vec3 up0 = cross(way, rt), up = up0 * cos(lean) + rt * sin(lean); rt = cross(up, way);
  float slow = sin(bt * (0.55 + 0.3 * iOwn.y) + iOwn.y * 40.0) * 0.5 + 0.5, climb = clamp(way.y * 3.0, -0.4, 0.5), on = smoothstep(uHeld.w - 0.12, uHeld.w + 0.06, slow + climb);
  float ph = 6.28318 * uWing.x * (0.92 + 0.16 * iOwn.y) * bt + iOwn.y * 17.0, A = mix(uHeld.x, 0.12 + uWing.y * sin(ph), on), B = mix(uHeld.y, uWing.y * 1.1 * sin(ph - 0.9) - 0.12, on);
  float u = abs(aW), s0 = sign(aW), w0 = uWing.z, in0 = min(u, w0), out0 = max(u - w0, 0.0), at0 = u > w0 + 0.001 ? B : A;
  vec3 me = aW == 0.0 ? position : vec3(s0 * (in0 * cos(A) + out0 * cos(B)), position.y + in0 * sin(A) + out0 * sin(B), position.z);
  vec3 mn = aW == 0.0 ? normal : vec3(-s0 * sin(at0) * normal.y, cos(at0) * normal.y, 0.0);
  vec3 objectNormal = rt * mn.x + up * mn.y + way * mn.z;
  vec3 flown = iAt.xyz + l1 + (rt * me.x + up * me.y + way * me.z) * iOwn.x;
`;

export function createBirds({ toon, CL, S, hash, ch, pt, elevation, regionW, country, side }) {
  const group = new THREE.Group(), uT = { value: 0 }, flocks = new Map(), list = [], made = {}, eye = new THREE.Vector3(), dir = new THREE.Vector3(), MAX = 96; group.name = 'birds';
  for (const [name, K] of Object.entries(KINDS)) {
    const g = bird(K), m = toon({ vertexColors: true }), prev = m.onBeforeCompile, key = m.customProgramCacheKey?.call(m) ?? ''; m.userData.outlineParameters = { visible: false }; if (K.glow) m.emissive.setHex(K.glow); // (white against the sky, its shaded side too)
   
    const uWing = { value: new THREE.Vector4(K.beat, K.flap, K.span / 2 * K.wr, 0) }, uHeld = { value: new THREE.Vector4(K.arm, K.hand, 0, K.rest) };
    m.onBeforeCompile = (s, r) => { prev?.call(m, s, r); Object.assign(s.uniforms, { uT, uWing, uHeld }); s.vertexShader = FLY + s.vertexShader.replace('#include <beginnormal_vertex>', BODY).replace('#include <begin_vertex>', 'vec3 transformed = flown;'); };
    m.customProgramCacheKey = () => key + '|bird';
    for (const a of ['iAt', 'iFly', 'iOwn']) g.setAttribute(a, new THREE.InstancedBufferAttribute(new Float32Array(MAX * 4), 4).setUsage(THREE.DynamicDrawUsage)); g.instanceCount = 0;
    const o = new THREE.Mesh(g, m); o.name = 'birds'; o.frustumCulled = false; o.visible = false; o.castShadow = o.receiveShadow = false; group.add(o); made[name] = o;
  }
  // What flies at sample i: [kind, chance of a flock every 180 m, fewest, most]
  function at(i) {
    const p = S(i); if (!p || p.tun >= 0 || p.br >= 0) return []; const w = (k) => regionW(i, k) > 0.9, land = country(i), L = [];
    if (w('harbour') || w('cove')) L.push(['gull', 1, 6, 12]); else if (w('shore') || w('port')) L.push(['gull', 0.7, 4, 8]); else if (w('causeway') || w('corniche') || w('rim') || w('lake')) L.push(['gull', 0.35, 2, 4]);
    if (land === 'japan') { if (w('harbour')) L.push(['kite', 0.7, 1, 3]); else if (w('village') || w('tea')) L.push(['kite', 0.3, 1, 2]); }
    if ((land === 'japan' && (w('village') || (w('town') && !(regionW(i, 'city') > 0.5)))) || w('slate') || w('olives') || w('perche') || w('cotswold') || w('market')) L.push(['swallow', 0.8, 5, 10]);
    return L;
  }
  function flock(k) {
    const i = k * EVERY, out = []; for (const [kind, chance, lo, hi] of at(i)) {
      const r = (n) => hash(ch(`bird ${kind}`), k * 64 + n); if (r(0) > chance) continue; const K = KINDS[kind], n = lo + Math.floor(r(1) * (hi - lo + 1)), R = mix(...K.r, r(2)), road = elevation(S(i).z);
      const off = kind === 'gull' ? side * (12 + R * 1.65 + 14 * r(3)) : kind === 'kite' ? side * (70 * r(3) - 20) : 16 * (r(3) - 0.5), p = pt(i + Math.round(40 * r(4)), off, road + (kind === 'gull' ? 9 + 11 * r(5) : kind === 'kite' ? 34 + 22 * r(5) : 10.5 + 1.5 * r(5)));
      out.push({ k, kind, n, p, out: false, R, birds: Array.from({ length: n }, (_, q) => { const s = (m) => r(8 + q * 6 + m), v = mix(...K.v, s(0)), rr = R * (0.7 + 0.6 * s(1)); return [rr, (s(2) < (kind === 'kite' ? 1 : 0.7) ? 1 : -1) * v / (6.28318 * rr), s(3), K.w, K.bob * (0.6 + 0.6 * s(4)), 0.9 + 0.2 * s(5), s(4), 1 + 0.25 * (s(1) - 0.5)]; }) });
    } return out;
  }
  const fair = (f) => { const h = CL.uHour.value, s = CL.uSeason.value, lag = (f.k % 5) * 0.12, w = s.w > 0.5; if (CL.wind.gust > 0.8 || (CL.sky.rain ?? 0) > 0.4) return false; if (f.kind === 'swallow' && s.x + s.y < 0.5) return false; if (f.kind === 'swallow' && (CL.sky.rain ?? 0) > 0.12) return false; return h > (w ? 7 : 5.2) + lag && h < (w ? 16.6 : f.kind === 'swallow' ? 18.9 : 18.6) + lag; };
  let was = null, tick = 0, O = [0, 0, 0];
  function fill() {
    const n = {}; for (const k in made) n[k] = 0; for (const f of list) if (f.out) { const g = made[f.kind].geometry.attributes; for (const b of f.birds) { const q = n[f.kind]; if (q >= MAX) break; n[f.kind]++; g.iAt.setXYZW(q, f.p[0] - O[0], f.p[1] - O[1], f.p[2] - O[2], b[0]); g.iFly.setXYZW(q, b[1], b[2], b[3], b[4]); g.iOwn.setXYZW(q, b[5] * (KINDS[f.kind].big ?? 1), b[6], b[7], 0); } }
    for (const k in made) { const o = made[k]; o.geometry.instanceCount = n[k]; o.visible = n[k] > 0; o.position.set(...O); for (const a of ['iAt', 'iFly', 'iOwn']) o.geometry.attributes[a].needsUpdate = true; }
  }
  function update(t, i, camera, all = false) {
    uT.value = t % 7200; const jump = all || was === null || Math.abs(i - was) > 60; if (!jump && ++tick % 15) return; was = i; camera.getWorldPosition(eye); camera.getWorldDirection(dir);
    let changed = jump; const a = Math.ceil((i - BACK) / EVERY), b = Math.floor((i + AHEAD) / EVERY); if (jump) flocks.clear(); for (const k of flocks.keys()) if (k < a || k > b) { flocks.delete(k); changed = true; }
    for (let k = a; k <= b; k++) if (!flocks.has(k)) { const F = flock(k); for (const f of F) f.out = fair(f); flocks.set(k, F); changed = true; }
    list.length = 0; for (const F of flocks.values()) list.push(...F);
    for (const f of list) { const to = fair(f); if (to === f.out) continue; const x = f.p[0] - eye.x, y = f.p[1] - eye.y, z = f.p[2] - eye.z, d = Math.hypot(x, y, z) - f.R * 1.6; if (!jump && d < 260 && x * dir.x + y * dir.y + z * dir.z > -f.R * 1.6 - 10) continue; f.out = to; changed = true; }
    if (changed) { O = [Math.round(eye.x), 0, Math.round(eye.z)]; fill(); }
  }
  return { group, update, list }; // (the world's group disposes of it)
}
