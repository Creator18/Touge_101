import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { GRADIENT } from '../cars/kit/materials.js';

// A Japanese mountain road, generated from a seed, in the cel / low-poly look.
//
//   const track = createTrack(seed);
//   scene.add(track.group);
//   track.surface(x, z) → { name, grip, rolling, drag }   what a tyre at x, z is on
//   track.collide(x, z) → { nx, nz, pen } | null          a point past the barriers
//   track.start → { x, z, heading }                       the start line, left lane
//   track.at(metres, lane) → { x, z, heading }            a point along the road
//   track.update(dt, camera)                              falling petals
//   track.dispose()
//
// The road is a closed loop wound around a mountain: a cliff rises on one side (rock
// faces, a concrete gutter, slope-protection lattice, the forest above), and on the
// other the land falls away past a white guardrail, through sakura and cedar, down to
// the sea. Here and there the road cuts through a spur of the mountain in a tunnel.
// Everything comes from the seed: the shape of the loop, where the tunnels and the
// lay-by are, the rock, the trees, the signs.
//
// The road itself is flat (the physics is 2D); the cliff rises from it and the valley
// drops away from it.

export const WIDTH = 9;          // two lanes
export const HALF = WIDTH / 2;
export const STEP = 2;           // m between centre-line samples
export const TUNNEL_W = HALF + 0.95;

// grip: a share of dry asphalt's; wet: the same in heavy rain (left out: as much less as the road). wide, fall, plough: how a
// tyre slides on it (drive.js, by FIRM; the figures: design/physics/130-loose-ground.md). rolling: what it costs a wheel to
// roll there; drag: a push against moving at all (water, leaves).
export const SURFACES = {
  asphalt: { name: 'asphalt', grip: 1, rolling: 0, drag: 0 },
  shoulder: { name: 'shoulder', grip: 0.85, wide: 1.2, rolling: 0.005, drag: 0 }, // (paved, gritty)
  gutter: { name: 'gutter', grip: 0.7, rolling: 0.04, drag: 0.08 },
  grass: { name: 'grass', grip: 0.5, wet: 0.3, wide: 1.5, fall: 1.07, rolling: 0.05, drag: 0, plough: 0.04 },
  // what lies along its edge (edge.js; the grips: design/physics/kerbs-and-gutters.md 6g)
  kerb: { name: 'kerb', grip: 0.95, rolling: 0, drag: 0 },         // concrete: a kerb's top, a gutter's lips, lids, apron
  pavement: { name: 'pavement', grip: 0.95, rolling: 0, drag: 0 },
  paint: { name: 'kerb', grip: 0.9, rolling: 0, drag: 0 },         // a hairpin's red and white (slippery when wet)
  bed: { name: 'gutter', grip: 0.8, rolling: 0, drag: 0.01 },      // an open gutter's floor
  leaves: { name: 'gutter', grip: 0.6, rolling: 0.01, drag: 0.01 }, // …with leaves in it
  soil: { name: 'gutter', grip: 0.6, wet: 0.45, wide: 2.2, fall: 0.36, rolling: 0.06, drag: 0, plough: 0.15 }, // the strip behind it
  dirt: { name: 'dirt', grip: 0.76, wet: 0.62, wide: 1.7, fall: 0.57, rolling: 0.02, drag: 0, plough: 0.03 }, // packed: a forest track where the wheels run
  gravel: { name: 'gravel', grip: 0.58, wet: 0.58, wide: 2.4, fall: 0.36, rolling: 0.04, drag: 0, plough: 0.15 }, // loose: between the wheel tracks, a road's broken edge
  earth: { name: 'earth', grip: 0.6, wet: 0.45, wide: 2.2, fall: 0.36, rolling: 0.08, drag: 0, plough: 0.15 }, // soft
};

export const COL = {
  asphalt: 0x4a4d52,
  patch: 0x3c3f44,
  white: 0xeeeeea,
  yellow: 0xf0b62a,
  concrete: 0xb3b1aa,
  rock: [0x8b8376, 0x7c7468, 0x978e80, 0x6f6a62],
  moss: 0x5f7f43,
  forest: [0x3f6b3a, 0x46723c, 0x386034],
  grass: [0x6b9a49, 0x63924a, 0x74a252],
  sand: 0xd8c9a0,
  sea: 0x3f7fae,
  rail: 0xf3f3ef,
  post: 0xd7d7d2,
  trunk: 0x4b3328,
  cedar: 0x2f5a35,
  sakura: [0xf7c3d6, 0xf2a9c4, 0xfadde8, 0xeeb2ca],
  torii: 0xd2402e,
};

export function random(seed) {
  return () => {
    seed |= 0;
    seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
export const smooth = (t) => t * t * (3 - 2 * t);
// (INKED: pen strokes in the shade, that lie on the thing itself: cars/kit/materials.js. 2: none)
export const toon = ({ marks = 1, ...opts } = {}) => { const m = new THREE.MeshToonMaterial({ gradientMap: GRADIENT, ...opts }); m.defines = { ...m.defines, INKED: marks }; return m; };

// Coloured triangles, each turned to face the way asked: 'up', or toward / away from
// a reference point.
export class Tris {
  constructor() { this.p = []; this.c = []; }
  tri(a, b, c, color, ref = 'up', sign = 1) {
    const ux = b[0] - a[0], uy = b[1] - a[1], uz = b[2] - a[2];
    const vx = c[0] - a[0], vy = c[1] - a[1], vz = c[2] - a[2];
    const nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nz = ux * vy - uy * vx;
    const ok = ref === 'up' ? ny >= 0 : sign * (nx * (ref[0] - a[0]) + ny * (ref[1] - a[1]) + nz * (ref[2] - a[2])) >= 0;
    if (!ok) [b, c] = [c, b];
    this.p.push(...a, ...b, ...c);
    for (let i = 0; i < 3; i++) this.c.push(color.r, color.g, color.b);
  }
  quad(a, b, c, d, color, ref, sign) { this.tri(a, b, c, color, ref, sign); this.tri(a, c, d, color, ref, sign); }
  geometry() {
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(this.p, 3));
    g.setAttribute('color', new THREE.Float32BufferAttribute(this.c, 3));
    g.computeVertexNormals();
    return g;
  }
}

// Standing objects: primitives, coloured, placed and merged into one outlined mesh.
export class Props {
  // anchor: [x, z] of the object being built (several adds), else each add's own spot;
  // world.js moves each object with the ground at its anchor (lift).
  constructor() { this.list = []; this.m = new THREE.Matrix4(); this.q = new THREE.Quaternion(); this.e = new THREE.Euler(); this.anchor = null; }
  add(geo, color, x, y, z, yaw = 0, scale = null, tilt = 0) {
    const g = geo.index ? geo.toNonIndexed() : geo.clone();
    if (g.attributes.uv) g.deleteAttribute('uv');
    g.computeVertexNormals();
    this.q.setFromEuler(this.e.set(tilt, yaw, 0, 'YXZ'));
    this.m.compose(new THREE.Vector3(x, y, z), this.q, scale ?? new THREE.Vector3(1, 1, 1));
    g.applyMatrix4(this.m);
    const c = new THREE.Color(color);
    const arr = new Float32Array(g.attributes.position.count * 3);
    for (let i = 0; i < arr.length; i += 3) { arr[i] = c.r; arr[i + 1] = c.g; arr[i + 2] = c.b; }
    g.setAttribute('color', new THREE.BufferAttribute(arr, 3));
    const [ax, az] = this.anchor ?? [x, z], an = new Float32Array(g.attributes.position.count * 2);
    for (let i = 0; i < an.length; i += 2) { an[i] = ax; an[i + 1] = az; }
    g.setAttribute('anchor', new THREE.BufferAttribute(an, 2));
    this.list.push(g);
  }
  // anchors: optional [[x, z], [x, z]] for a's end and b's (a wire: the poles it hangs from)
  beam(a, b, h, w, color, anchors = null) { // a, b: [x, y, z] at the bottom of the beam
    const dx = b[0] - a[0], dy = b[1] - a[1], dz = b[2] - a[2];
    const len = Math.hypot(dx, dy, dz);
    if (len < 1e-3) return;
    const g = new THREE.BoxGeometry(w, h, len);
    const yaw = Math.atan2(dx, dz);
    const pitch = -Math.atan2(dy, Math.hypot(dx, dz));
    this.add(g, color, (a[0] + b[0]) / 2, (a[1] + b[1]) / 2 + h / 2, (a[2] + b[2]) / 2, yaw, null, pitch);
    // A beam on its own (a rail, a rib, a deck) runs along the ground: each end goes with
    // the ground under it, so a run of them follows a slope instead of stepping. (On a
    // house or the like, anchor set, it moves with the rest of that, whole.) All of an end's
    // corners share one spot: each sampling its own, an end at a bank's edge tears apart.
    if (!this.anchor) {
      const [A, B] = anchors ?? [[a[0], a[2]], [b[0], b[2]]];
      const p = this.list.at(-1).attributes.position, an = this.list.at(-1).attributes.anchor;
      for (let i = 0; i < p.count; i++) {
        const nearA = (p.getX(i) - a[0]) ** 2 + (p.getZ(i) - a[2]) ** 2 < (p.getX(i) - b[0]) ** 2 + (p.getZ(i) - b[2]) ** 2;
        an.setXY(i, ...(nearA ? A : B));
      }
    }
  }
  mesh(material) {
    const mesh = new THREE.Mesh(mergeGeometries(this.list), material);
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    return mesh;
  }
}

// A closed loop around the mountain: a wobbly circle, its radius a sum of a few
// random waves. Gentler waves are retried until no bend is tighter than ~20 m.
function makeLoop(rand) {
  const R0 = 200 + rand() * 60;
  const waves = [];
  for (let k = 2; k <= 7; k++) waves.push({ k, a: (0.05 + rand() * 0.11) / Math.pow(k, 0.55), p: rand() * Math.PI * 2 });
  // Dents: narrow inward pushes in the loop. Each makes a tight-tight-tight sequence
  // (in, hairpin-ish reverse, out): sharp corners for braking into and drifting.
  const dents = [];
  const nd = 2 + Math.floor(rand() * 2);
  for (let i = 0; i < nd; i++) dents.push({ th: ((i + 0.2 + rand() * 0.6) / nd) * Math.PI * 2, w: 0.12 + rand() * 0.05, d: 0.12 + rand() * 0.06 });
  for (let tries = 0; tries < 12; tries++) {
    const pts = [];
    for (let j = 0; j < 96; j++) {
      const th = (j / 96) * Math.PI * 2;
      let r = 1;
      for (const w of waves) r += w.a * Math.sin(w.k * th + w.p);
      for (const dn of dents) { const a = Math.atan2(Math.sin(th - dn.th), Math.cos(th - dn.th)) / dn.w; r -= dn.d * Math.exp(-a * a); }
      pts.push(new THREE.Vector3(Math.cos(th) * R0 * r, 0, Math.sin(th) * R0 * r));
    }
    const curve = new THREE.CatmullRomCurve3(pts, true, 'centripetal');
    const s = curve.getSpacedPoints(400);
    let minR = Infinity;
    for (let i = 1; i < s.length - 1; i++) {
      const a = s[i - 1], b = s[i], c = s[i + 1];
      const ab = Math.hypot(b.x - a.x, b.z - a.z), bc = Math.hypot(c.x - b.x, c.z - b.z), ac = Math.hypot(c.x - a.x, c.z - a.z);
      const area = Math.abs((b.x - a.x) * (c.z - a.z) - (b.z - a.z) * (c.x - a.x)) / 2;
      if (area > 1e-6) minR = Math.min(minR, (ab * bc * ac) / (4 * area));
    }
    if (minR > 13) return curve;
    for (const w of waves) w.a *= 0.85;
    for (const dn of dents) dn.d *= 0.9;
  }
  return new THREE.CatmullRomCurve3(Array.from({ length: 24 }, (_, j) => new THREE.Vector3(Math.cos((j / 24) * Math.PI * 2) * 220, 0, Math.sin((j / 24) * Math.PI * 2) * 220)), true);
}

// Mount Fuji, low-poly, as the backdrop: a broad stratovolcano with concave flanks
// (steep, ~33°, under the summit, flattening out to a wide skirt), a flat, notched
// crater top, and a snow cap down to about half height in streaks along the gullies.
// Low wooded hills ring its foot along the shore, haze lies along the waterline, and
// the whole of it is mirrored in the sea. It is far beyond the fog, so it carries its
// own haze in its colours instead.
export const FUJI = {
  height: 1650, distance: 7400, segments: 22, haze: 0.42, sky: 0xcfe4f2,
  rock: 0x4d5a7c, rockDark: 0x3f4a6a, snow: 0xf4f7fc, hills: [0x3e5d4c, 0x46644f, 0x37543f], shore: 0xb9b29a,
  sea: 0x3f7fae, fog: [200, 2100], // the sea's colour and the scene's fog, for the reflection
};
export function makeFuji(cx, cz, rand) {
  const H = FUJI.height, sea = -44.6;
  const sky = new THREE.Color(FUJI.sky);
  const hazed = (hex, k = FUJI.haze) => new THREE.Color(hex).multiplyScalar(1 + (rand() - 0.5) * 0.06).lerp(sky, k);
  const pick = (arr) => arr[Math.floor(rand() * arr.length)];
  // Profile: radius at height fraction t. Linear near the top (the steep cone), cubic
  // toward the bottom (the long, flat skirt).
  const radius = (t) => H * (0.1 + 1.25 * (1 - t) + 1.05 * (1 - t) ** 3);
  const Rb = radius(0);
  const rings = [0, 0.08, 0.17, 0.27, 0.38, 0.5, 0.61, 0.72, 0.82, 0.91, 1];
  const n = FUJI.segments;
  // Per spoke: small wobbles in the outline, and how far down the snow reaches there
  // (ridges hold it lower, gullies streak it down between).
  const wob = Array.from({ length: n }, () => 1 + (rand() - 0.5) * 0.05);
  const snowTo = Array.from({ length: n }, (_, k) => 0.5 + (k % 2 ? 0.1 : -0.04) + (rand() - 0.5) * 0.12);
  const rim = Array.from({ length: n }, () => 1 + (rand() - 0.5) * 0.025); // notched crater rim
  const point = (k, r) => {
    const t = rings[r], a = ((k % n) / n) * Math.PI * 2;
    const rad = radius(t) * wob[k % n] * (r === 0 ? 1.03 : 1);
    const y = sea - 2 + H * t * (r === rings.length - 1 ? rim[k % n] : 1);
    return [cx + Math.cos(a) * rad, y, cz + Math.sin(a) * rad];
  };
  const apex = [cx, sea + H * 0.975, cz];
  const out = [cx, sea - 400, cz]; // faces turn away from a point under the mountain
  const tris = new Tris();
  for (let k = 0; k < n; k++) {
    for (let r = 0; r < rings.length - 1; r++) {
      const t0 = rings[r], t1 = rings[r + 1];
      // Snow by spoke: each half of the quad takes its own spoke's snowline, so the cap's
      // lower edge zig-zags down the ridges.
      const lo = (k2, t) => t >= snowTo[k2 % n] - 0.001;
      const snowA = lo(k, (t0 + t1) / 2 + 0.03), snowB = lo(k + 1, (t0 + t1) / 2 - 0.03);
      const shade = k % 3 === 0 ? FUJI.rockDark : FUJI.rock;
      tris.tri(point(k, r), point(k + 1, r), point(k, r + 1), snowA ? hazed(FUJI.snow, FUJI.haze * 0.6) : hazed(shade), out, -1);
      tris.tri(point(k + 1, r), point(k + 1, r + 1), point(k, r + 1), snowB ? hazed(FUJI.snow, FUJI.haze * 0.6) : hazed(shade), out, -1);
    }
    // The crater: a shallow snowy dish inside the rim.
    tris.tri(point(k, rings.length - 1), point(k + 1, rings.length - 1), apex, hazed(FUJI.snow, FUJI.haze * 0.75), 'up');
  }

  // The foot: a ring of low wooded hills along the shore, a few rising higher, with a
  // pale strip of beach where they meet the water. (Its inner edge is buried in the
  // mountain's skirt.)
  {
    const m = 72;
    const crest = Array.from({ length: m }, () => 45 + rand() * 70 + (rand() < 0.2 ? 80 + rand() * 120 : 0));
    const reach = Array.from({ length: m }, () => 1.03 + rand() * 0.05);
    const at = (k, f, y) => { const a = ((k % m) / m) * Math.PI * 2; return [cx + Math.cos(a) * Rb * f, y, cz + Math.sin(a) * Rb * f]; };
    for (let k = 0; k < m; k++) {
      const k1 = k + 1, c0 = crest[k % m], c1 = crest[k1 % m], r0 = reach[k % m], r1 = reach[k1 % m];
      const inner0 = at(k, 0.86, sea + 20), inner1 = at(k1, 0.86, sea + 20);
      const top0 = at(k, r0 - 0.04, sea + c0), top1 = at(k1, r1 - 0.04, sea + c1);
      const foot0 = at(k, r0 + 0.03, sea + 3), foot1 = at(k1, r1 + 0.03, sea + 3);
      const beach0 = at(k, r0 + 0.06, sea - 1), beach1 = at(k1, r1 + 0.06, sea - 1);
      const green = hazed(pick(FUJI.hills), 0.5);
      tris.quad(inner0, top0, top1, inner1, green, out, -1);
      tris.tri(top0, foot0, foot1, hazed(pick(FUJI.hills), 0.5), out, -1);
      tris.tri(top0, foot1, top1, hazed(pick(FUJI.hills), 0.5), out, -1);
      tris.quad(foot0, beach0, beach1, foot1, hazed(FUJI.shore, 0.5), out, -1);
    }
  }

  const group = new THREE.Group();
  group.name = 'fuji';
  const geo = tris.geometry();
  const mesh = new THREE.Mesh(geo, toon({ vertexColors: true, fog: false }));
  mesh.name = 'fuji-mountain';
  mesh.material.userData.outlineParameters = { visible: false };
  mesh.castShadow = mesh.receiveShadow = false;
  group.add(mesh);

  group.add(mirrorInSea(geo, sea, H, false));

  // Haze along the waterline: a soft band of sky-coloured mist wrapped round the foot,
  // thickest at the water and thinning above and below (over the reflection too).
  {
    const band = 230, R = Rb * 1.15;
    const g = new THREE.CylinderGeometry(R, R, band * 2, 72, 12, true);
    const pos = g.attributes.position, col = new Float32Array(pos.count * 4);
    const c = new THREE.Color(FUJI.sky);
    for (let i = 0; i < pos.count; i++) {
      const y = pos.getY(i) / band; // -1..1, 0 at the waterline
      col.set([c.r, c.g, c.b, 0.85 * Math.exp(-((y / 0.26) ** 2))], i * 4);
    }
    g.setAttribute('color', new THREE.BufferAttribute(col, 4));
    const mist = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ vertexColors: true, transparent: true, depthWrite: false, fog: false }));
    mist.name = 'fuji-mist';
    mist.position.set(cx, sea, cz);
    mist.material.userData.outlineParameters = { visible: false };
    mist.castShadow = mist.receiveShadow = false;
    group.add(mist);
  }
  return group;
}

// A reflection in the sea: the geometry mirrored under the water, seen through the sea
// (which writes no depth). Colours are tinted toward the sea and fogged by how far off
// the water surface is where you see them, so they fade into the sea's own haze (and,
// with ownFog, never clearer than the fogged object itself); and the image breaks into
// ripple bands, sparser the deeper the mirrored point (height: where it is all gone).
export function mirrorInSea(geo, sea, height, ownFog) {
  const mat = toon({ vertexColors: true, fog: false });
  mat.userData.outlineParameters = { visible: false };
  const uni = {
    uSea: { value: sea }, uH: { value: height }, uOwnFog: { value: ownFog ? 1 : 0 },
    uSky: { value: new THREE.Color(FUJI.sky) }, uSeaCol: { value: new THREE.Color(FUJI.sea) },
    uFog: { value: new THREE.Vector2(...FUJI.fog) },
  };
  mat.onBeforeCompile = (shader) => {
    Object.assign(shader.uniforms, uni);
    shader.vertexShader = 'varying vec3 vReflW;\n' + shader.vertexShader.replace('#include <project_vertex>', `#include <project_vertex>
      vReflW = (modelMatrix * vec4(transformed, 1.0)).xyz;`);
    shader.fragmentShader = `uniform float uSea; uniform float uH; uniform float uOwnFog; uniform vec3 uSky; uniform vec3 uSeaCol; uniform vec2 uFog;
      varying vec3 vReflW;\n` + shader.fragmentShader
      .replace('void main() {', `void main() {
        float dd = uSea - vReflW.y; // height of the mirrored point above the water
        float period = 10.0 + dd * 0.06;
        float rip = fract(dd / period + 0.18 * sin(vReflW.x * 0.0035 + vReflW.z * 0.0027));
        if (rip < 0.12 + 0.6 * smoothstep(0.0, uH, dd)) discard;
        float lift = (cameraPosition.y - uSea) / max(cameraPosition.y - vReflW.y, 1e-3);
        float across = length(vReflW.xz - cameraPosition.xz);
        float surf = across * lift; // to where you see it on the water
        float fogF = clamp((surf - uFog.x) / (uFog.y - uFog.x), 0.0, 1.0);
        fogF = max(fogF * 0.8, uOwnFog * clamp((across - uFog.x) / (uFog.y - uFog.x), 0.0, 1.0));`)
      .replace('#include <opaque_fragment>', `#include <opaque_fragment>
        gl_FragColor.rgb = mix(mix(gl_FragColor.rgb * 0.92, uSeaCol, 0.42), uSky, fogF);`);
  };
  mat.customProgramCacheKey = () => 'seaReflection';
  const refl = new THREE.Mesh(geo, mat);
  refl.name = 'reflection';
  refl.scale.y = -1;
  refl.position.y = 2 * sea; // y → 2·sea − y: mirrored in the water surface
  refl.castShadow = refl.receiveShadow = false;
  return refl;
}

export const TUNNEL_NAMES = [['桜坂', 'SAKURAZAKA'], ['霧ヶ峰', 'KIRIGAMINE'], ['龍神', 'RYUJIN'], ['月見', 'TSUKIMI'], ['白滝', 'SHIRATAKI'], ['風見', 'KAZAMI'], ['朝日', 'ASAHI'], ['鷹巣', 'TAKANOSU']];

export function createTrack(seed = 1) {
  const rand = random(seed * 7919 + 13);
  const tone = (hex, amount) => new THREE.Color(hex).multiplyScalar(1 + (rand() - 0.5) * amount);
  const pick = (arr) => arr[Math.floor(rand() * arr.length)];
  const group = new THREE.Group();
  group.name = 'track';
  const disposables = [];

  // ---- centre line ----
  const curve = makeLoop(rand);
  const length = curve.getLength();
  const N = Math.round(length / STEP);
  const ds = length / N;
  const P = curve.getSpacedPoints(N).slice(0, N);
  const wrap = (i) => ((i % N) + N) % N;
  const T = [];
  const L = [];
  for (let i = 0; i < N; i++) {
    const a = P[wrap(i - 1)], b = P[wrap(i + 1)];
    const t = new THREE.Vector2(b.x - a.x, b.z - a.z).normalize();
    T.push(t);
    L.push(new THREE.Vector2(t.y, -t.x)); // the driver's left
  }
  const raw = P.map((_, i) => {
    const a = T[wrap(i - 1)], b = T[wrap(i + 1)];
    return ((b.x - a.x) * L[i].x + (b.y - a.y) * L[i].y) / (2 * ds);
  });
  const K = raw.map((_, i) => { let s = 0; for (let j = -3; j <= 3; j++) s += raw[wrap(i + j)]; return s / 7; });
  const absK = (i, span) => { let m = 0; for (let j = -span; j <= span; j++) m = Math.max(m, Math.abs(K[wrap(i + j)])); return m; };
  // The mountain is inside the loop; the valley (and the sea) outside.
  const centre = P.reduce((c, p) => c.add(new THREE.Vector2(p.x, p.z)), new THREE.Vector2()).multiplyScalar(1 / N);
  const VAL = Math.sign((P[0].x - centre.x) * L[0].x + (P[0].z - centre.y) * L[0].y) || 1; // valley side: +1 left
  const MTN = -VAL;
  const pt = (i, off, y) => [P[i].x + L[i].x * off, y, P[i].z + L[i].y * off];

  // Smooth noise along the road, one channel per use, so the rock and slopes vary.
  const channels = new Map();
  const noise = (ch, i) => {
    if (!channels.has(ch)) {
      const knots = Array.from({ length: Math.ceil(N / 8) + 1 }, () => rand() * 2 - 1);
      knots[knots.length - 1] = knots[0];
      channels.set(ch, knots);
    }
    const knots = channels.get(ch);
    const f = (wrap(i) / 8);
    const k = Math.floor(f);
    return knots[k] + (knots[(k + 1) % knots.length] - knots[k]) * smooth(f - k);
  };

  // ---- where things go ----
  // Start on the straightest stretch.
  let iStart = 0;
  let best = Infinity;
  for (let i = 0; i < N; i++) { const k = absK(i, 20); if (k < best) { best = k; iStart = i; } }
  const near = (i, j, span) => Math.min(wrap(i - j), wrap(j - i)) < span;
  // Tunnels: 1–3 gentle stretches of 70–150 m, well apart and away from the start.
  const tunnels = [];
  const inTunnel = new Array(N).fill(-1);
  const wanted = 1 + Math.floor(rand() * 3);
  for (let tries = 0; tries < 300 && tunnels.length < wanted; tries++) {
    const a = Math.floor(rand() * N);
    const len = 35 + Math.floor(rand() * 40);
    let ok = !near(a, iStart, 70) && !near(a + len, iStart, 70);
    for (let j = -6; j < len + 6 && ok; j++) if (Math.abs(K[wrap(a + j)]) > 1 / 55 || inTunnel[wrap(a + j)] >= 0) ok = false;
    for (const t of tunnels) if (near(a, t.a, 120) || near(a + len, t.a + t.len, 120)) ok = false;
    if (!ok) continue;
    const t = { a, len, name: pick(TUNNEL_NAMES) };
    tunnels.push(t);
    for (let j = 0; j <= len; j++) inTunnel[wrap(a + j)] = tunnels.length - 1;
  }
  const tunnelNear = (i, span) => { for (let j = -span; j <= span; j++) if (inTunnel[wrap(i + j)] >= 0) return true; return false; };
  // A lay-by on the valley side with a view: vending machines, a torii, lanterns.
  let layby = -1;
  for (let tries = 0; tries < 400; tries++) {
    const a = Math.floor(rand() * N);
    if (near(a, iStart, 60) || tunnelNear(a, 40) || absK(a + 12, 16) > 1 / 120) continue;
    layby = a;
    break;
  }
  const LAY_W = 6;
  const layShift = new Array(N).fill(0);
  if (layby >= 0) for (let j = -4; j <= 28; j++) {
    const f = j < 0 ? smooth((j + 4) / 4) : j > 24 ? smooth((28 - j) / 4) : 1;
    layShift[wrap(layby + j)] = LAY_W * f;
  }

  // Barriers, measured from the centre line: guardrail on the valley side (out past a
  // lay-by), the foot of the cliff on the mountain side, walls in a tunnel.
  const limit = { [VAL]: new Array(N), [MTN]: new Array(N) };
  for (let i = 0; i < N; i++) {
    limit[VAL][i] = inTunnel[i] >= 0 ? TUNNEL_W : HALF + 0.85 + layShift[i];
    limit[MTN][i] = inTunnel[i] >= 0 ? TUNNEL_W : HALF + 1.05;
  }

  // ---- lookup ----
  const CELL = 12;
  const cells = new Map();
  const key = (cx, cz) => `${cx},${cz}`;
  for (let i = 0; i < N; i++) {
    const a = P[i], b = P[wrap(i + 1)];
    const reach = HALF + LAY_W + 6;
    for (let cx = Math.floor((Math.min(a.x, b.x) - reach) / CELL); cx <= Math.floor((Math.max(a.x, b.x) + reach) / CELL); cx++) {
      for (let cz = Math.floor((Math.min(a.z, b.z) - reach) / CELL); cz <= Math.floor((Math.max(a.z, b.z) + reach) / CELL); cz++) {
        const k = key(cx, cz);
        if (!cells.has(k)) cells.set(k, []);
        cells.get(k).push(i);
      }
    }
  }
  const hit = { i: 0, u: 0, d: 0, lx: 0, lz: 0 };
  function nearest(x, z) {
    const list = cells.get(key(Math.floor(x / CELL), Math.floor(z / CELL)));
    if (!list) return null;
    let bestD = Infinity;
    for (const i of list) {
      const a = P[i], b = P[wrap(i + 1)];
      const ex = b.x - a.x, ez = b.z - a.z;
      const u = THREE.MathUtils.clamp(((x - a.x) * ex + (z - a.z) * ez) / (ex * ex + ez * ez), 0, 1);
      const px = a.x + ex * u, pz = a.z + ez * u;
      const dist = Math.hypot(x - px, z - pz);
      if (dist < bestD) {
        bestD = dist;
        const j = wrap(i + 1);
        hit.i = i;
        hit.u = u;
        hit.lx = L[i].x + (L[j].x - L[i].x) * u;
        hit.lz = L[i].y + (L[j].y - L[i].y) * u;
        hit.d = (x - px) * hit.lx + (z - pz) * hit.lz;
      }
    }
    return bestD < Infinity ? hit : null;
  }
  const limitAt = (h, side) => limit[side][h.i] + (limit[side][wrap(h.i + 1)] - limit[side][h.i]) * h.u;
  function surface(x, z) {
    const h = nearest(x, z);
    if (!h) return SURFACES.grass;
    const a = Math.abs(h.d);
    if (a <= HALF) return SURFACES.asphalt;
    const side = Math.sign(h.d);
    if (side === VAL && a <= HALF + layShift[h.i]) return SURFACES.asphalt;
    if (inTunnel[h.i] >= 0) return SURFACES.shoulder;
    return side === MTN ? SURFACES.gutter : SURFACES.shoulder;
  }
  function collide(x, z) {
    const h = nearest(x, z);
    if (!h) return null;
    const side = Math.sign(h.d) || 1;
    const pen = Math.abs(h.d) - limitAt(h, side);
    return pen > 0 ? { nx: -side * h.lx, nz: -side * h.lz, pen } : null;
  }

  // ---- the land, in cross-sections along the road ----
  // Each side is a list of [offset past the road edge, height, kind]. On the inside of
  // a bend the far points are drawn in, so the sections never fold over each other.
  const MTN_PROFILE = [
    [0.1, 0.03, 'gutter'], [0.25, -0.3, 'gutter'], [0.75, -0.3, 'gutter'], [0.9, 0.05, 'gutter'],
    [1.15, 0.05, 'base'], [2.4, 5, 'rock'], [4.2, 12, 'rock'], [7.2, 20, 'rock'], [12, 26, 'moss'], [20, 33, 'forest'],
  ];
  const MTN_NOISE = [0, 0, 0, 0, 0, 1.6, 2.6, 3.4, 3.6, 3];
  const VAL_PROFILE = [
    [0.9, 0.015, 'shoulder'], [2.6, -0.35, 'verge'], [6, -4, 'slope'], [14, -12, 'slope'], [28, -23, 'slope'],
    [50, -34, 'slope'], [80, -41, 'beach'], [110, -44.5, 'sea'],
  ];
  const VAL_NOISE = [0, 0.1, 1, 2.4, 3.4, 4, 1.2, 0];
  function section(i, side) {
    const prof = side === MTN ? MTN_PROFILE : VAL_PROFILE;
    const nz = side === MTN ? MTN_NOISE : VAL_NOISE;
    const shift = side === VAL ? layShift[i] : 0;
    const inside = Math.sign(K[i]) === side && Math.abs(K[i]) > 1e-4;
    const room = inside ? Math.max(6, 0.85 / Math.abs(K[i]) - HALF - shift) : Infinity;
    const far = prof[prof.length - 1][0];
    const f = Math.min(1, (room - 2.6) / (far - 2.6));
    return prof.map(([o, y, kind], k) => {
      const off = o <= 2.6 ? o : 2.6 + (o - 2.6) * f;
      return [HALF + shift + off, y + nz[k] * noise(`${side}${k}`, i), kind];
    });
  }
  const sections = { [MTN]: [], [VAL]: [] };
  for (let i = 0; i < N; i++) { sections[MTN].push(section(i, MTN)); sections[VAL].push(section(i, VAL)); }
  // Ground height beside the road at sample i, `off` metres from the centre line.
  function heightAt(i, side, off) {
    const sec = sections[side][wrap(i)];
    if (off <= sec[0][0]) return sec[0][1];
    for (let k = 1; k < sec.length; k++) {
      if (off <= sec[k][0]) {
        const u = (off - sec[k - 1][0]) / (sec[k][0] - sec[k - 1][0]);
        return sec[k - 1][1] + (sec[k][1] - sec[k - 1][1]) * u;
      }
    }
    return sec[sec.length - 1][1];
  }

  const land = new Tris();
  const seaTris = new Tris();
  const colourOf = (kind, y) => {
    switch (kind) {
      case 'gutter': case 'base': return tone(COL.concrete, 0.06);
      case 'rock': return tone(pick(COL.rock), 0.1);
      case 'moss': return tone(COL.moss, 0.15);
      case 'forest': return tone(pick(COL.forest), 0.12);
      case 'shoulder': return tone(0x6c6c68, 0.08);
      case 'verge': return tone(pick(COL.grass), 0.1);
      case 'slope': return tone(y < -26 ? 0x5c8a45 : pick(COL.grass), 0.12);
      case 'beach': return tone(COL.sand, 0.08);
      default: return tone(COL.sea, 0.05);
    }
  };
  for (let i = 0; i < N; i++) {
    const j = wrap(i + 1);
    for (const side of [MTN, VAL]) {
      const a = sections[side][i];
      const b = sections[side][j];
      // From the road edge out.
      const edge = side === VAL ? HALF + layShift[i] : HALF;
      const edgeJ = side === VAL ? HALF + layShift[j] : HALF;
      land.quad(pt(i, side * edge, 0.015), pt(i, side * a[0][0], a[0][1]), pt(j, side * b[0][0], b[0][1]), pt(j, side * edgeJ, 0.015), tone(side === VAL ? 0x6c6c68 : COL.concrete, 0.06));
      for (let k = 0; k < a.length - 1; k++) {
        land.quad(
          pt(i, side * a[k][0], a[k][1]), pt(i, side * a[k + 1][0], a[k + 1][1]),
          pt(j, side * b[k + 1][0], b[k + 1][1]), pt(j, side * b[k][0], b[k][1]),
          colourOf(a[k + 1][2], a[k + 1][1]),
        );
      }
    }
  }
  // The mountain above the cliffs, up to a peak over the middle of the loop: big
  // chunky facets (a point every 16 m round each ring, each nudged at random), forest
  // up the flanks and bare rock near the top.
  const peak = 95 + rand() * 50;
  const RINGS = [0.2, 0.42, 0.62, 0.8];
  const S = 8;
  const M = Math.ceil(N / S);
  const jitter = RINGS.map(() => Array.from({ length: M }, () => [rand() - 0.5, rand() - 0.5]));
  const cliffTop = (i) => {
    const top = sections[MTN][wrap(i)][sections[MTN][wrap(i)].length - 1];
    return pt(wrap(i), MTN * top[0], top[1]);
  };
  const ringPoint = (m, r) => {
    m = ((m % M) + M) % M;
    const [x0, y0, z0] = cliffTop(m * S);
    const [jr, jh] = jitter[r][m];
    const u = RINGS[r] * (1 + jr * 0.12);
    return [x0 + (centre.x - x0) * u, y0 + (peak - y0) * smooth(u) + jh * 14 * (1 - u), z0 + (centre.y - z0) * u];
  };
  const capHeight = (i, u) => {
    const m = Math.floor(wrap(i) / S);
    const f = (wrap(i) - m * S) / S;
    const h = (r) => (r < 0 ? cliffTop(i)[1] : ringPoint(m, r)[1] * (1 - f) + ringPoint(m + 1, r)[1] * f);
    let r = 0;
    while (r < RINGS.length && RINGS[r] < u) r++;
    if (r >= RINGS.length) return h(RINGS.length - 1) + (peak - h(RINGS.length - 1)) * ((u - RINGS[RINGS.length - 1]) / (1 - RINGS[RINGS.length - 1]));
    const u0 = r === 0 ? 0 : RINGS[r - 1];
    return h(r - 1) + (h(r) - h(r - 1)) * ((u - u0) / (RINGS[r] - u0));
  };
  const apex = [centre.x, peak, centre.y];
  for (let m = 0; m < M; m++) {
    // From the cliff top (every sample) up to the first ring (every S samples).
    const c1 = ringPoint(m, 0);
    for (let i = m * S; i < Math.min(N, (m + 1) * S); i++) land.tri(cliffTop(i), cliffTop(i + 1), c1, colourOf('forest', 0));
    land.tri(cliffTop(Math.min(N, (m + 1) * S)), ringPoint(m + 1, 0), c1, colourOf('forest', 0));
    for (let r = 0; r < RINGS.length - 1; r++) {
      const kind = r >= 2 ? 'rock' : 'forest';
      land.tri(ringPoint(m, r), ringPoint(m + 1, r), ringPoint(m + 1, r + 1), colourOf(kind, 0));
      land.tri(ringPoint(m, r), ringPoint(m + 1, r + 1), ringPoint(m, r + 1), colourOf(kind, 0));
    }
    land.tri(ringPoint(m, RINGS.length - 1), ringPoint(m + 1, RINGS.length - 1), apex, colourOf('rock', 0));
  }
  {
    // The sea, out to the horizon (and to the foot of Fuji, far across it).
    const R = 14000;
    const seg = 48;
    for (let k = 0; k < seg; k++) {
      const a0 = (k / seg) * Math.PI * 2, a1 = ((k + 1) / seg) * Math.PI * 2;
      for (const [r0, r1] of [[0, 600], [600, 1400], [1400, 3000], [3000, R]]) {
        seaTris.quad(
          [centre.x + Math.cos(a0) * r0, -44.6, centre.y + Math.sin(a0) * r0], [centre.x + Math.cos(a0) * r1, -44.6, centre.y + Math.sin(a0) * r1],
          [centre.x + Math.cos(a1) * r1, -44.6, centre.y + Math.sin(a1) * r1], [centre.x + Math.cos(a1) * r0, -44.6, centre.y + Math.sin(a1) * r0],
          tone(COL.sea, 0.06),
        );
      }
    }
  }

  // ---- the road ----
  const road = new Tris();
  const lanes = [-HALF, -HALF / 2, 0, HALF / 2, HALF];
  for (let i = 0; i < N; i++) {
    const j = wrap(i + 1);
    for (let l = 0; l < 4; l++) {
      const patched = rand() < 0.04;
      road.quad(pt(i, lanes[l], 0.02), pt(i, lanes[l + 1], 0.02), pt(j, lanes[l + 1], 0.02), pt(j, lanes[l], 0.02), tone(patched ? COL.patch : COL.asphalt, 0.06));
    }
    // Lay-by surface.
    if (layShift[i] > 0 || layShift[j] > 0) {
      road.quad(pt(i, VAL * HALF, 0.021), pt(i, VAL * (HALF + layShift[i]), 0.021), pt(j, VAL * (HALF + layShift[j]), 0.021), pt(j, VAL * HALF, 0.021), tone(COL.asphalt, 0.05));
    }
    // White edge lines; down the middle a yellow line through the bends (no
    // overtaking), white dashes on the straights.
    const white = new THREE.Color(COL.white);
    for (const s of [1, -1]) road.quad(pt(i, s * (HALF - 0.32), 0.028), pt(i, s * (HALF - 0.17), 0.028), pt(j, s * (HALF - 0.17), 0.028), pt(j, s * (HALF - 0.32), 0.028), white);
    if (absK(i, 12) > 1 / 110) road.quad(pt(i, -0.08, 0.028), pt(i, 0.08, 0.028), pt(j, 0.08, 0.028), pt(j, -0.08, 0.028), new THREE.Color(COL.yellow));
    else if (i % 5 < 2) road.quad(pt(i, -0.07, 0.028), pt(i, 0.07, 0.028), pt(j, 0.07, 0.028), pt(j, -0.07, 0.028), white);
  }
  const groundMat = toon({ vertexColors: true });
  groundMat.userData.outlineParameters = { visible: false };
  const roadMesh = new THREE.Mesh(road.geometry(), groundMat);
  roadMesh.receiveShadow = true;
  group.add(roadMesh);

  // ---- tunnels ----
  const props = new Props();
  const lampTris = new Tris();
  const bore = new Tris(); // the inside of the tunnels: lit only through the hillside's shadow
  const plaques = [];
  for (const tun of tunnels) {
    const inner = [[-TUNNEL_W, 0], [-TUNNEL_W, 4.1], [-TUNNEL_W * 0.82, 5.6], [-TUNNEL_W * 0.45, 6.5], [0, 6.8], [TUNNEL_W * 0.45, 6.5], [TUNNEL_W * 0.82, 5.6], [TUNNEL_W, 4.1], [TUNNEL_W, 0]];
    const outerAt = (i) => {
      const n = (k) => noise(`shell${k}`, i);
      // The hillside over the bore, from the cliff across to the valley slope.
      return [
        [-(TUNNEL_W + 2.5), 0],
        [-(TUNNEL_W + 3), 6 + n(1)], [-(TUNNEL_W * 0.6), 10 + n(2) * 1.5], [0, 11 + n(3) * 2], [TUNNEL_W * 0.6, 10 + n(4) * 1.5],
        [TUNNEL_W + 3.5, 5.5 + n(5)], [TUNNEL_W + 7, -1.5], [TUNNEL_W + 11, -6],
      ];
    };
    // Tunnel offsets are written mountain side negative; flip to match this loop.
    const side = (o) => o * -MTN;
    const W = (i, o, y) => pt(i, side(o), y);
    for (let s = 0; s < tun.len; s++) {
      const i = wrap(tun.a + s);
      const j = wrap(i + 1);
      const mid = [P[i].x, 3.2, P[i].z];
      for (let k = 0; k < inner.length - 1; k++) {
        const c = k === 0 || k === inner.length - 2 ? tone(0xc9c6bd, 0.04) : tone(0xa9a6a0, 0.05);
        bore.quad(W(i, ...inner[k]), W(i, ...inner[k + 1]), W(j, ...inner[k + 1]), W(j, ...inner[k]), c, mid, 1);
      }
      const oa = outerAt(i);
      const ob = outerAt(j);
      for (let k = 0; k < oa.length - 1; k++) {
        const kind = oa[k + 1][1] > 8 ? 'forest' : 'rock';
        land.quad(W(i, ...oa[k]), W(i, ...oa[k + 1]), W(j, ...ob[k + 1]), W(j, ...ob[k]), colourOf(kind, 0), mid, -1);
      }
      // Sodium lamps along both walls.
      if (s % 5 === 2) {
        for (const o of [-TUNNEL_W + 0.06, TUNNEL_W - 0.06]) {
          const lamp = new THREE.Color(0xffc56b);
          const t = T[i];
          const [x, , z] = W(i, o, 0);
          const a = [x - t.x * 0.6, 3.55, z - t.y * 0.6], b = [x + t.x * 0.6, 3.55, z + t.y * 0.6];
          lampTris.quad(a, b, [b[0], 3.8, b[2]], [a[0], 3.8, a[2]], lamp, [P[i].x, 3.6, P[i].z], 1);
        }
      }
    }
    // Portals: concrete faces between the bore and the hillside, a header, a plaque.
    for (const [s, dir] of [[0, -1], [tun.len, 1]]) {
      const i = wrap(tun.a + s);
      const oa = outerAt(i);
      const out = [P[i].x + T[i].x * dir * 5, 3, P[i].z + T[i].y * dir * 5];
      const ring = [...inner];
      const concrete = tone(0xcfccc3, 0.04);
      // Fan the face from each bore point to the matching shell point.
      const shellFor = (k) => oa[Math.min(oa.length - 1, Math.round((k / (ring.length - 1)) * (oa.length - 1)))];
      for (let k = 0; k < ring.length - 1; k++) {
        land.quad(W(i, ...ring[k]), W(i, ...ring[k + 1]), W(i, ...shellFor(k + 1)), W(i, ...shellFor(k)), concrete, out, 1);
      }
      const [hx, , hz] = W(i, 0, 0);
      props.add(new THREE.BoxGeometry(TUNNEL_W * 2 + 2.4, 1.1, 0.9), 0xd8d5cc, hx + T[i].x * dir * 0.4, 7.4, hz + T[i].y * dir * 0.4, Math.atan2(T[i].x, T[i].y));
      plaques.push({ x: hx + T[i].x * dir * 0.9, z: hz + T[i].y * dir * 0.9, yaw: Math.atan2(T[i].x, T[i].y), name: tun.name });
    }
  }
  // The sea draws first and writes no depth, so what lies mirrored under it (Fuji's
  // reflection) shows through; everything above the water draws over it as usual.
  const seaMat = toon({ vertexColors: true, depthWrite: false });
  seaMat.userData.outlineParameters = { visible: false };
  const seaMesh = new THREE.Mesh(seaTris.geometry(), seaMat);
  seaMesh.name = 'sea';
  seaMesh.renderOrder = -1;
  seaMesh.receiveShadow = true;
  group.add(seaMesh);
  const landMesh = new THREE.Mesh(land.geometry(), groundMat);
  landMesh.receiveShadow = true;
  landMesh.castShadow = true;
  group.add(landMesh);
  if (bore.p.length) {
    const mesh = new THREE.Mesh(bore.geometry(), groundMat);
    mesh.receiveShadow = true;
    group.add(mesh);
  }
  if (lampTris.p.length) {
    const lampMat = new THREE.MeshBasicMaterial({ vertexColors: true });
    lampMat.userData.outlineParameters = { visible: false };
    group.add(new THREE.Mesh(lampTris.geometry(), lampMat));
  }

  // ---- roadside ----
  // White guardrail on the valley side, posts every 4 m.
  for (let i = 0; i < N; i++) {
    const j = wrap(i + 1);
    if (inTunnel[i] >= 0 || inTunnel[j] >= 0) continue;
    const a = pt(i, VAL * (limit[VAL][i] + 0.1), 0);
    const b = pt(j, VAL * (limit[VAL][j] + 0.1), 0);
    props.beam([a[0], 0.48, a[2]], [b[0], 0.48, b[2]], 0.3, 0.07, COL.rail);
    if (i % 2 === 0) props.add(new THREE.CylinderGeometry(0.06, 0.06, 0.85, 6), COL.post, a[0] + L[i].x * VAL * 0.1, 0.42, a[2] + L[i].y * VAL * 0.1);
  }
  // Slope protection: a concrete lattice on some stretches of cliff.
  for (let i = 0; i < N; i += 1) {
    if (inTunnel[i] >= 0 || noise('lattice', i) < 0.35) continue;
    const j = wrap(i + 1);
    const sec = sections[MTN][i], secJ = sections[MTN][j];
    for (let k = 5; k <= 7; k++) {
      const a = pt(i, MTN * (sec[k][0] - 0.1), sec[k][1] + 0.05);
      const b = pt(j, MTN * (secJ[k][0] - 0.1), secJ[k][1] + 0.05);
      props.beam(a, b, 0.3, 0.3, 0xcfcac0);
    }
    if (i % 3 === 0) {
      for (let k = 4; k < 7; k++) {
        const a = pt(i, MTN * (sec[k][0] - 0.1), sec[k][1]);
        const b = pt(i, MTN * (sec[k + 1][0] - 0.1), sec[k + 1][1]);
        props.beam(a, b, 0.3, 0.3, 0xcfcac0);
      }
    }
  }
  // Boulders that have come down at the foot of the cliff.
  const rockGeo = new THREE.DodecahedronGeometry(1, 0);
  for (let n = 0; n < N / 6; n++) {
    const i = Math.floor(rand() * N);
    if (inTunnel[i] >= 0 || rand() < 0.5) continue;
    const s = 0.25 + rand() * 0.5;
    const [x, , z] = pt(i, MTN * (HALF + 1.6 + rand() * 0.6), 0);
    props.add(rockGeo, pick(COL.rock), x, s * 0.4, z, rand() * 6, new THREE.Vector3(s, s * 0.7, s));
  }
  // Utility poles on the valley side, wires between them.
  const poleGeo = new THREE.CylinderGeometry(0.12, 0.16, 9, 6);
  let lastTop = null;
  for (let i = 0; i < N; i += 18) {
    if (tunnelNear(i, 6) || layShift[i] > 0) { lastTop = null; continue; }
    const off = limit[VAL][i] + 1.3;
    const [x, , z] = pt(i, VAL * off, 0);
    const y0 = heightAt(i, VAL, off) - 0.3;
    props.add(poleGeo, 0xb2aea6, x, y0 + 4.5, z);
    const yaw = Math.atan2(T[i].x, T[i].y) + Math.PI / 2;
    props.add(new THREE.BoxGeometry(2, 0.12, 0.12), 0x6e6a63, x, y0 + 8.4, z, yaw);
    const tops = [-0.8, 0, 0.8].map((f) => [x + Math.sin(yaw) * f, y0 + 8.5, z + Math.cos(yaw) * f]);
    if (lastTop) tops.forEach((t, k) => props.beam([lastTop[k][0], lastTop[k][1] - 0.15, lastTop[k][2]], [t[0], t[1] - 0.15, t[2]], 0.03, 0.03, 0x2a2a2a));
    lastTop = tops;
  }

  // Signs: yellow curve warnings before the tight bends, chevrons round them, curve
  // mirrors at the blind ones, speed limits after the start and tunnels.
  const signs = new THREE.Group();
  const signTex = {
    left: canvasSign((g) => warningArrow(g, 1)), right: canvasSign((g) => warningArrow(g, -1)),
    chevL: canvasSign((g) => chevron(g, 1), 64, 96), chevR: canvasSign((g) => chevron(g, -1), 64, 96),
    limit: canvasSign(speedLimit),
  };
  const signMat = Object.fromEntries(Object.entries(signTex).map(([k, t]) => {
    disposables.push(t);
    const m = toon({ map: t, transparent: true, alphaTest: 0.5, side: THREE.DoubleSide });
    m.userData.outlineParameters = { visible: false };
    return [k, m];
  }));
  const plane = (w, h) => new THREE.PlaneGeometry(w, h);
  const addSign = (mat, w, h, x, y, z, yaw) => { const m = new THREE.Mesh(plane(w, h), mat); m.position.set(x, y, z); m.rotation.y = yaw; m.castShadow = true; signs.add(m); };
  const bends = [];
  for (let i = 0; i < N; i++) if (Math.abs(K[i]) > 1 / 38 && Math.abs(K[wrap(i - 1)]) <= 1 / 38) bends.push(i);
  for (const b of bends) {
    let end = b;
    while (Math.abs(K[wrap(end)]) > 1 / 38 && end - b < 120) end++;
    const turn = Math.sign(K[wrap(b + 3)]);   // + left
    const outside = -turn;
    // Warning, ~45 m before, on the left verge (traffic keeps left here).
    const w = wrap(b - 22);
    if (inTunnel[w] < 0) {
      const [x, , z] = pt(w, 1 * (limit[1][w] + 0.7), 0);
      const yaw = Math.atan2(T[w].x, T[w].y) + Math.PI;
      props.add(new THREE.CylinderGeometry(0.04, 0.04, 2.6, 5), 0xb8b8b8, x, 1.3, z);
      addSign(turn > 0 ? signMat.left : signMat.right, 0.95, 0.95, x, 2.35, z, yaw);
    }
    // Chevrons along the outside of the bend.
    for (let i = b; i <= end; i += 3) {
      const k = wrap(i);
      if (inTunnel[k] >= 0) continue;
      const [x, , z] = pt(k, outside * (limit[outside][k] + 0.15), 0);
      addSign(turn > 0 ? signMat.chevL : signMat.chevR, 0.45, 0.68, x, 1.1, z, Math.atan2(T[k].x, T[k].y) + Math.PI);
    }
    // A curve mirror at the apex of the tighter ones.
    if (absK(b + 6, 6) > 1 / 26) {
      const k = wrap(Math.round((b + end) / 2));
      if (inTunnel[k] < 0) {
        const [x, , z] = pt(k, outside * (limit[outside][k] + 0.6), 0);
        props.add(new THREE.CylinderGeometry(0.05, 0.05, 2.9, 6), 0xf07a1a, x, 1.45, z);
        const face = Math.atan2(T[k].x, T[k].y) + Math.PI;
        props.add(new THREE.CylinderGeometry(0.42, 0.42, 0.1, 12), 0xf07a1a, x, 3.1, z, face, null, Math.PI / 2);
        const m = new THREE.Mesh(new THREE.CircleGeometry(0.36, 12), toon({ color: 0xcfe3f0, emissive: 0x334455 }));
        m.material.userData.outlineParameters = { visible: false };
        m.position.set(x - Math.sin(face) * -0.06, 3.1, z - Math.cos(face) * -0.06);
        m.rotation.y = face;
        signs.add(m);
      }
    }
  }
  for (const i of [wrap(iStart + 12), ...tunnels.map((t) => wrap(t.a + t.len + 8))]) {
    const [x, , z] = pt(i, 1 * (limit[1][i] + 0.7), 0);
    props.add(new THREE.CylinderGeometry(0.04, 0.04, 2.6, 5), 0xb8b8b8, x, 1.3, z);
    addSign(signMat.limit, 0.8, 0.8, x, 2.3, z, Math.atan2(T[i].x, T[i].y) + Math.PI);
  }
  // Tunnel name plaques.
  for (const p of plaques) {
    const tex = canvasSign((g) => plaque(g, p.name), 256, 64);
    disposables.push(tex);
    const m = new THREE.Mesh(new THREE.BoxGeometry(3.4, 0.85, 0.08), [0, 0, 0, 0, 1, 1].map((n) => (n ? toon({ map: tex }) : toon({ color: 0x23426b }))));
    m.position.set(p.x, 7.4, p.z);
    m.rotation.y = p.yaw;
    signs.add(m);
  }
  // Start banner across the road.
  {
    const i = iStart;
    const yaw = Math.atan2(T[i].x, T[i].y);
    const a = pt(i, limit[1][i] + 0.4, 0);
    const b = pt(i, -(limit[-1][i] + 0.4), 0);
    for (const p of [a, b]) props.add(new THREE.BoxGeometry(0.3, 6, 0.3), 0x2b2f36, p[0], 3, p[2]);
    props.beam([a[0], 5.2, a[2]], [b[0], 5.2, b[2]], 0.15, 0.2, 0x2b2f36);
    const tex = canvasSign((g) => banner(g), 512, 64);
    disposables.push(tex);
    const span = Math.hypot(a[0] - b[0], a[2] - b[2]);
    const m = new THREE.Mesh(new THREE.BoxGeometry(span - 0.4, 1, 0.06), [0, 0, 0, 0, 1, 1].map((n) => (n ? toon({ map: tex }) : toon({ color: 0xd2402e }))));
    m.position.set((a[0] + b[0]) / 2, 4.6, (a[2] + b[2]) / 2);
    m.rotation.y = yaw;
    signs.add(m);
  }

  // The lay-by: vending machines glowing at the back, a torii framing the view,
  // stone lanterns, a bench.
  if (layby >= 0) {
    const i = wrap(layby + 12);
    const yaw = Math.atan2(T[i].x, T[i].y);
    const back = HALF + LAY_W - 0.2;
    const at = (along, off) => {
      const k = wrap(i + Math.round(along / ds));
      return [P[k].x + L[k].x * VAL * off, P[k].z + L[k].y * VAL * off];
    };
    // Torii, facing out over the valley.
    {
      const [x, z] = at(0, back + 0.2);
      const tx = T[i].x, tz = T[i].y;
      for (const f of [-1.6, 1.6]) props.add(new THREE.CylinderGeometry(0.18, 0.2, 3.6, 8), COL.torii, x + tx * f, 1.8, z + tz * f);
      props.add(new THREE.BoxGeometry(0.3, 0.25, 4.2), COL.torii, x, 3.0, z, yaw);           // nuki
      props.add(new THREE.BoxGeometry(0.4, 0.3, 4.9), COL.torii, x, 3.72, z, yaw);           // kasagi
      props.add(new THREE.BoxGeometry(0.42, 0.14, 5.3), 0x1d1f24, x, 3.94, z, yaw);          // its black top
      props.add(new THREE.BoxGeometry(0.2, 0.7, 0.35), COL.torii, x, 3.35, z, yaw);          // gakuzuka
    }
    // Vending machines.
    for (const [along, body] of [[-14, 0xf4f4f2], [-12.8, 0xd6402f]]) {
      const [x, z] = at(along, back - 0.4);
      props.add(new THREE.BoxGeometry(1.1, 1.85, 0.75), body, x, 0.93, z, yaw + (VAL > 0 ? -Math.PI / 2 : Math.PI / 2));
      props.add(new THREE.BoxGeometry(0.9, 0.9, 0.05), 0x3b6fb0, x - L[i].x * VAL * 0.4, 1.25, z - L[i].y * VAL * 0.4, yaw + Math.PI / 2);
      const glow = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.22, 0.9), new THREE.MeshBasicMaterial({ color: 0xfff3c4 }));
      glow.material.userData.outlineParameters = { visible: false };
      glow.position.set(x - L[i].x * VAL * 0.42, 1.65, z - L[i].y * VAL * 0.42);
      glow.rotation.y = yaw;
      signs.add(glow);
    }
    // Stone lanterns either side of the torii.
    for (const along of [-5, 5]) {
      const [x, z] = at(along, back - 0.3);
      props.add(new THREE.BoxGeometry(0.7, 0.25, 0.7), 0x9a968e, x, 0.12, z, yaw);
      props.add(new THREE.CylinderGeometry(0.14, 0.18, 0.9, 6), 0xa7a39a, x, 0.7, z);
      props.add(new THREE.BoxGeometry(0.55, 0.45, 0.55), 0xa7a39a, x, 1.37, z, yaw);
      props.add(new THREE.ConeGeometry(0.55, 0.4, 4), 0x8f8b83, x, 1.8, z, yaw + Math.PI / 4);
    }
    {
      const [x, z] = at(9, back - 0.6);
      props.add(new THREE.BoxGeometry(0.5, 0.08, 1.8), 0x8a6140, x, 0.45, z, yaw);
      for (const f of [-0.7, 0.7]) props.add(new THREE.BoxGeometry(0.4, 0.45, 0.08), 0x4a4a4a, x + T[i].x * f, 0.22, z + T[i].y * f, yaw);
    }
  }

  // ---- trees ----
  const trunk = new THREE.CylinderGeometry(0.16, 0.26, 2.6, 5);
  const blossom = new THREE.IcosahedronGeometry(1.5, 0);
  const cedarCones = [new THREE.ConeGeometry(2, 3.6, 7), new THREE.ConeGeometry(1.55, 3.2, 7), new THREE.ConeGeometry(1, 2.8, 7)];
  const petals = new Tris();
  function sakura(x, y, z) {
    const s = (0.8 + rand() * 0.6) * 1.35; // a touch bigger than the cedars
    const lean = (rand() - 0.5) * 0.3;
    const yaw = rand() * Math.PI * 2;
    props.add(trunk, COL.trunk, x, y + 1.3 * s, z, yaw, new THREE.Vector3(s, s, s), lean);
    const puffs = 3 + Math.floor(rand() * 3);
    for (let k = 0; k < puffs; k++) {
      const a = (k / puffs) * Math.PI * 2 + rand();
      const r = k === 0 ? 0 : 1.1 * s;
      const ps = s * (0.7 + rand() * 0.45);
      props.add(blossom, tone(pick(COL.sakura), 0.08).getHex(), x + Math.cos(a) * r, y + s * (2.9 + rand() * 0.9), z + Math.sin(a) * r, rand() * 6, new THREE.Vector3(ps, ps * 0.8, ps));
    }
    // Fallen petals under it.
    for (let k = 0; k < 7; k++) {
      const a = rand() * Math.PI * 2, r = rand() * 2.6 * s;
      const px = x + Math.cos(a) * r, pz = z + Math.sin(a) * r, py = y + 0.06;
      const q = 0.18 + rand() * 0.2;
      petals.tri([px, py, pz], [px + q, py, pz + q * 0.3], [px + q * 0.2, py, pz + q], tone(pick(COL.sakura), 0.1));
    }
  }
  function cedar(x, y, z) {
    const s = 0.8 + rand() * 0.7;
    const sc = new THREE.Vector3(s, s, s);
    props.add(trunk, COL.trunk, x, y + 1.3 * s, z, 0, sc);
    const green = tone(COL.cedar, 0.2).getHex();
    cedarCones.forEach((g, k) => props.add(g, green, x, y + s * (3.4 + k * 1.7), z, rand() * 6, sc));
  }
  // A row of sakura lining the valley side of the road, more down the slope, cedars
  // lower down and across the mountain above the cliffs, with a few sakura among them.
  for (let i = 0; i < N; i += 4) {
    if (tunnelNear(i, 4) || layShift[i] > 0 || rand() < 0.4) continue;
    const off = limit[VAL][i] + 2.2 + rand() * 1.5;
    const [x, , z] = pt(i, VAL * off, 0);
    sakura(x, heightAt(i, VAL, off) - 0.3, z);
  }
  for (let n = 0; n < 320; n++) {
    const i = Math.floor(rand() * N);
    if (tunnelNear(i, 2)) continue;
    const off = HALF + layShift[i] + 6 + rand() * 34;
    const [x, , z] = pt(i, VAL * off, 0);
    if (nearest(x, z) && Math.abs(hit.d) < HALF + 5) continue;
    sakura(x, heightAt(i, VAL, off) - 0.4, z);
  }
  for (let n = 0; n < 260; n++) {
    const i = Math.floor(rand() * N);
    const off = HALF + 40 + rand() * 45;
    const [x, , z] = pt(i, VAL * off, 0);
    cedar(x, heightAt(i, VAL, off) - 0.4, z);
  }
  for (let n = 0; n < 520; n++) {
    const i = Math.floor(rand() * N);
    const u = 0.02 + rand() * 0.42;
    const top = sections[MTN][i][sections[MTN][i].length - 1];
    const [x0, , z0] = pt(i, MTN * top[0], 0);
    const x = x0 + (centre.x - x0) * u, z = z0 + (centre.y - z0) * u;
    const y = capHeight(i, u) - 0.9;
    if (rand() < 0.15) sakura(x, y, z);
    else cedar(x, y, z);
  }
  const petalMesh = new THREE.Mesh(petals.geometry(), groundMat);
  petalMesh.receiveShadow = true;
  group.add(petalMesh);
  group.add(props.mesh(toon({ vertexColors: true })));
  group.add(signs);

  // Fuji stands far across the sea, ahead of the start and out to the sea side.
  const fujiAngle = (() => {
    const out = new THREE.Vector2(P[iStart].x - centre.x, P[iStart].z - centre.y).normalize();
    const d = out.clone().multiplyScalar(0.3).add(new THREE.Vector2(T[iStart].x, T[iStart].y));
    return Math.atan2(d.y, d.x);
  })();
  {
    // Far mountains across the water, and a few islands.
    const far = new Props();
    for (let k = 0; k < 34; k++) {
      const a = (k / 34) * Math.PI * 2 + rand() * 0.12;
      if (Math.abs(Math.atan2(Math.sin(a - fujiAngle), Math.cos(a - fujiAngle))) < 0.45) { rand(); rand(); rand(); rand(); rand(); continue; } // keep Fuji's view open
      const r = 1100 + rand() * 500;
      const h = 90 + rand() * 160;
      far.add(new THREE.ConeGeometry(160 + rand() * 160, h, 5 + Math.floor(rand() * 3)), tone(0x7f9db0, 0.12).getHex(), centre.x + Math.cos(a) * r, h / 2 - 46, centre.y + Math.sin(a) * r, rand() * 6);
    }
    for (let k = 0; k < 6; k++) {
      const a = rand() * Math.PI * 2;
      const r = 520 + rand() * 300;
      const h = 14 + rand() * 30;
      far.add(new THREE.ConeGeometry(30 + rand() * 40, h, 6), tone(0x55804a, 0.15).getHex(), centre.x + Math.cos(a) * r, h / 2 - 45, centre.y + Math.sin(a) * r, rand() * 6);
    }
    const mesh = far.mesh(toon({ vertexColors: true }));
    mesh.castShadow = false;
    mesh.material.userData.outlineParameters = { visible: false };
    group.add(mesh);
    group.add(mirrorInSea(mesh.geometry, -44.6, 260, true)); // and in the water
  }

  group.add(makeFuji(centre.x + Math.cos(fujiAngle) * FUJI.distance, centre.y + Math.sin(fujiAngle) * FUJI.distance, random(seed * 31 + 7)));

  // ---- falling petals around the camera ----
  const COUNT = 700;
  const BOX = 46;
  const petalPos = new Float32Array(COUNT * 3);
  const petalVel = new Float32Array(COUNT * 3);
  for (let k = 0; k < COUNT; k++) {
    petalPos[k * 3] = (rand() - 0.5) * BOX;
    petalPos[k * 3 + 1] = rand() * 14;
    petalPos[k * 3 + 2] = (rand() - 0.5) * BOX;
    petalVel[k * 3] = 0.6 + rand() * 0.8;
    petalVel[k * 3 + 1] = -(0.35 + rand() * 0.4);
    petalVel[k * 3 + 2] = 0.2 + rand() * 0.5;
  }
  const petalGeo = new THREE.BufferGeometry();
  petalGeo.setAttribute('position', new THREE.BufferAttribute(petalPos, 3));
  const petalPts = new THREE.Points(petalGeo, new THREE.PointsMaterial({ color: 0xf7bfd3, size: 0.08, sizeAttenuation: true }));
  petalPts.material.userData.outlineParameters = { visible: false };
  petalPts.frustumCulled = false;
  group.add(petalPts);
  let time = 0;
  function update(dt, camera) {
    time += dt;
    const c = camera.position;
    for (let k = 0; k < COUNT; k++) {
      const o = k * 3;
      const sway = Math.sin(time * 1.7 + k) * 0.5;
      petalPos[o] += (petalVel[o] + sway) * dt;
      petalPos[o + 1] += petalVel[o + 1] * dt;
      petalPos[o + 2] += (petalVel[o + 2] + Math.cos(time * 1.3 + k) * 0.4) * dt;
      // Keep them in a box around the camera.
      for (const [ax, h] of [[0, BOX / 2], [2, BOX / 2]]) {
        const rel = petalPos[o + ax] - (ax === 0 ? c.x : c.z);
        if (rel > h) petalPos[o + ax] -= BOX;
        else if (rel < -h) petalPos[o + ax] += BOX;
      }
      if (petalPos[o + 1] < -1) petalPos[o + 1] += 15;
    }
    petalGeo.attributes.position.needsUpdate = true;
  }

  function dispose() {
    group.traverse((o) => {
      if (o.geometry) o.geometry.dispose();
      const mats = Array.isArray(o.material) ? o.material : o.material ? [o.material] : [];
      for (const m of mats) { m.map?.dispose(); m.dispose(); }
    });
    for (const t of disposables) t.dispose();
  }

  // Start in the left lane (traffic keeps left), behind the line.
  const st = T[iStart];
  const start = {
    x: P[iStart].x + L[iStart].x * 2.2 - st.x * 6,
    z: P[iStart].z + L[iStart].y * 2.2 - st.y * 6,
    heading: Math.atan2(st.x, st.y),
  };
  // Pose on the road `metres` from the start line, `lane` m to the left of centre.
  function at(metres, lane = 2.2) {
    const i = wrap(iStart + Math.round(metres / ds));
    return { x: P[i].x + L[i].x * lane, z: P[i].z + L[i].y * lane, heading: Math.atan2(T[i].x, T[i].y) };
  }
  const tunnelMetres = tunnels.map((t) => wrap(t.a - iStart) * ds);
  return { group, surface, collide, start, at, update, dispose, seed, length, tunnels: tunnelMetres };
}

// ---- sign artwork ----
export function canvasSign(draw, w = 128, h = 128) {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  draw(c.getContext('2d'), w, h);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 4;
  return t;
}
export function warningArrow(g, dir) {
  g.translate(64, 64);
  g.rotate(Math.PI / 4);
  g.fillStyle = '#1b1b1b';
  g.fillRect(-44, -44, 88, 88);
  g.fillStyle = '#f2c230';
  g.fillRect(-39, -39, 78, 78);
  g.rotate(-Math.PI / 4);
  g.strokeStyle = '#1b1b1b';
  g.lineWidth = 9;
  g.lineCap = 'round';
  g.beginPath();
  g.moveTo(0, 30);
  g.lineTo(0, 0);
  g.quadraticCurveTo(0, -18, -dir * 18, -18);
  g.stroke();
  g.fillStyle = '#1b1b1b';
  g.beginPath();
  g.moveTo(-dir * 34, -18);
  g.lineTo(-dir * 16, -32);
  g.lineTo(-dir * 16, -4);
  g.fill();
}
export function chevron(g, dir) {
  g.fillStyle = '#d2402e';
  g.fillRect(0, 0, 64, 96);
  g.fillStyle = '#ffffff';
  for (const y of [14, 50]) {
    g.beginPath();
    const x0 = dir > 0 ? 44 : 20, x1 = dir > 0 ? 18 : 46;
    g.moveTo(x0, y);
    g.lineTo(x1, y + 16);
    g.lineTo(x0, y + 32);
    g.lineTo(x0 + (dir > 0 ? 10 : -10), y + 32);
    g.lineTo(x1 + (dir > 0 ? 10 : -10), y + 16);
    g.lineTo(x0 + (dir > 0 ? 10 : -10), y);
    g.fill();
  }
}
export function speedLimit(g) {
  g.fillStyle = '#ffffff';
  g.beginPath(); g.arc(64, 64, 60, 0, Math.PI * 2); g.fill();
  g.strokeStyle = '#d2402e'; g.lineWidth = 14;
  g.beginPath(); g.arc(64, 64, 52, 0, Math.PI * 2); g.stroke();
  g.fillStyle = '#23426b';
  g.font = 'bold 54px system-ui, sans-serif';
  g.textAlign = 'center'; g.textBaseline = 'middle';
  g.fillText('40', 64, 68);
}
export function plaque(g, [jp, en]) {
  g.fillStyle = '#23426b'; g.fillRect(0, 0, 256, 64);
  g.strokeStyle = '#ffffff'; g.lineWidth = 3; g.strokeRect(4, 4, 248, 56);
  g.fillStyle = '#ffffff'; g.textAlign = 'center';
  if (!jp) { g.font = 'bold 24px Georgia, "Times New Roman", serif'; g.fillText(`${en} TUNNEL`, 128, 41); return; } // (England's: one English line)
  g.font = 'bold 26px "Yu Gothic", "Meiryo", sans-serif'; g.fillText(`${jp}トンネル`, 128, 32);
  g.font = 'bold 11px system-ui, sans-serif'; g.fillText(`${en} TUNNEL`, 128, 52);
}
export function banner(g) {
  g.fillStyle = '#d2402e'; g.fillRect(0, 0, 512, 64);
  g.fillStyle = '#ffffff'; g.textAlign = 'center'; g.textBaseline = 'middle';
  g.font = 'bold 34px "Yu Gothic", "Meiryo", sans-serif';
  g.fillText('峠  START · スタート  峠', 256, 34);
}
