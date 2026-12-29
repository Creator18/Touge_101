import * as THREE from 'three';

// The tyres' wake while driving: a spiky cel "knockback slide", one unbroken trail per tyre.
// Per tyre, while the car is on the throttle and the tyre is NOT smoking (brake/drift
// smoke rings, smokering.js, takes over past the grip); every car has one (index.html):
//   - a line: a single joined ribbon lying on the road along the path the tyre took ("make
//     it continuous instead of the segmented look"), narrowing to a point where it is oldest;
//   - spikes: solid ridged needles rising out of that line every `gap` metres, pointing up
//     and back the way the car came: largest at the tyre, shrinking steadily to nothing
//     at the tail, never big and small by turns. One side is lit and one in shade, so
//     they have height from any angle ("the spikes had some height as well"); bigger with
//     speed and with the throttle ("I want the spikiness ... relative to the amount of
//     acceleration but ... continuous").
// Line and spikes share one ink outline (all the ink is drawn, then all the fill), so no
// rim ever cuts across the trail. It is thin and gone in half a second, so it never reads as
// a strip painted down the road ("why are we leaving a white strip on the road ... we dont
// want that"). Solid cel fill with an inked rim, no soft gradients, no dust.
// How to change it, and how to look at it: .claude/skills/tyre-trails.
//
//   const wake = createWake(scene);
//   wake.emit(wheel, contactPoint, carVelocity3, forward, dt, push)   // per tyre, per frame;
//                                    push: the throttle, 0..1 (0 = no trail)
//   wake.update(dt)

const TRAIL = {
  width: 0.07,         // m, the line at the tyre, at full effect
  life: 0.5,           // s a stretch of the line lasts, narrowing all the while
  behind: 0.3,         // m behind the contact point that the line starts (just past the tyre)
  tip: 1.5,            // m over which a loose end comes to a point (no blunt ends)
  hold: 0.12,          // s it keeps going through a flicker of the throttle or the grip
  points: 48,          // per line
  step: 0.3,           // m between points, at least (further apart when fast, to fit `points`)
  lines: 3,            // kept per tyre: the live one, and let-go ones still shrinking
  lift: 0.03,          // m off the road
  minSpeed: 1.5,       // m/s
  full: 45,            // m/s (~160 km/h) for the full effect
  ink: 0.2,            // the rim, as a fraction of the half-width
  spikes: 48,          // slots per tyre
  gap: 0.5,            // m between spikes
  len: 1.5,            // m, a spike's length at full effect (several overlap)
  base: 0.065,         // m, half the width of a spike's root
  ridge: 1.7,          // height of the ridge at the root, in half-widths
  nose: 0.35,          // the root runs forward to a point over this share of the length (no blunt end)
  rake: 14,            // degrees up off the road, so the tips stand clear of it
  splay: 10,           // degrees off the line, to alternate sides, so the tips stand clear of it
  jitter: 0.08,        // spike length variation: slight, so the sizes only ever fall away to the tail
};
const FILL = 'vec3(0.97, 0.93, 0.82)';  // warm cel white, pops on the dark road
const SHADE = 'vec3(0.66, 0.60, 0.52)'; // a spike's side away from the light
const INK = 'vec3(0.06, 0.05, 0.05)';
const WHEELS = 4;

export function createWake(scene) {
  const P = TRAIL.points, L = TRAIL.lines, K = TRAIL.spikes;
  // the lines' vertices, then the spikes': four faces each, meeting along a raised ridge
  const LV = WHEELS * L * P * 2, SV = 12, NV = LV + WHEELS * K * SV;
  const pos = new Float32Array(NV * 3), across = new Float32Array(NV), dark = new Float32Array(NV);
  const idx = [];
  for (let r = 0; r < WHEELS * L; r++) {
    for (let k = 0; k < P; k++) { const v = (r * P + k) * 2; across[v] = -1; across[v + 1] = 1; }
    for (let k = 0; k + 1 < P; k++) { const v = (r * P + k) * 2; idx.push(v, v + 1, v + 2, v + 2, v + 1, v + 3); }
  }
  // a spike's corners: nose, left, ridge | left, tip, ridge | nose, right, ridge | right, tip, ridge
  for (let v = LV; v < NV; v += SV) {
    across[v + 1] = across[v + 3] = -1; across[v + 7] = across[v + 9] = 1;
    dark.fill(1, v + 6, v + 12);
    for (let k = 0; k < SV; k++) idx.push(v + k);
  }
  // (signed metres from the middle, and the half-width there: both are straight-line
  // across a triangle, so the rim follows the edge as the line or a spike narrows)
  const half = new Float32Array(NV);
  const geo = new THREE.BufferGeometry();
  const posAttr = new THREE.BufferAttribute(pos, 3).setUsage(THREE.DynamicDrawUsage);
  const halfAttr = new THREE.BufferAttribute(half, 1).setUsage(THREE.DynamicDrawUsage);
  geo.setAttribute('position', posAttr);
  geo.setAttribute('halfW', halfAttr);
  geo.setAttribute('across', new THREE.BufferAttribute(across, 1));
  geo.setAttribute('dark', new THREE.BufferAttribute(dark, 1));
  geo.setIndex(idx);
  geo.boundingSphere = new THREE.Sphere(new THREE.Vector3(), 1e6);

  // Drawn twice, all the ink and then all the fill, so spikes grow out of the line with
  // no rim between them (the fill writes depth, so near faces hide far ones), and a rear tyre's trail joins the front one's where it runs over it.
  const pass = (fill) => {
    const mat = new THREE.ShaderMaterial({
      depthWrite: fill, fog: true, side: THREE.DoubleSide,
      polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -4,
      uniforms: THREE.UniformsUtils.merge([THREE.UniformsLib.fog]),
      vertexShader: /* glsl */ `
        attribute float halfW; attribute float across; attribute float dark;
        varying float vHalf; varying float vM; varying float vDark;
        #include <fog_pars_vertex>
        void main() {
          vHalf = halfW; vM = across * halfW; vDark = dark;
          vec3 p = position;
          ${fill ? '' : `p.y += (halfW - abs(vM)) * ${(TRAIL.ink * 2).toFixed(2)};   // ink over the ridge too`}
          vec4 mvPosition = modelViewMatrix * vec4(p, 1.0);
          gl_Position = projectionMatrix * mvPosition;
          #include <fog_vertex>
        }`,
      fragmentShader: /* glsl */ `
        varying float vHalf; varying float vM; varying float vDark;
        #include <fog_pars_fragment>
        void main() {
          ${fill ? `if (abs(vM) > vHalf * ${(1 - TRAIL.ink).toFixed(2)}) discard;` : ''}
          gl_FragColor = vec4(${fill ? `vDark > 0.5 ? ${SHADE} : ${FILL}` : INK}, 1.0);
          #include <fog_fragment>
        }`,
    });
    mat.userData.outlineParameters = { visible: false };
    const mesh = new THREE.Mesh(geo, mat);
    mesh.name = 'wake';
    mesh.frustumCulled = false; mesh.renderOrder = fill ? 2 : 1; mesh.raycast = () => {};
    scene.add(mesh);
    return mesh;
  };
  const meshes = [pass(false), pass(true)];

  // per tyre: lines [{ live, pts: [{ x, y, z, sx, sz, w, age }] }], newest line last; pts[0]
  // is at the tyre and moves with it while the line is live, the rest stay where they were laid
  const lines = Array.from({ length: WHEELS }, () => []);
  const off = new Float32Array(WHEELS).fill(1e3);   // s since each tyre was last pushing

  const corner = (v, x, y, z, h) => { pos[v * 3] = x; pos[v * 3 + 1] = y; pos[v * 3 + 2] = z; half[v] = h; };
  // spikes, per tyre a ring: root x, y, z, back dir dx, dz, rake, length, half-width, age
  const laid = Array.from({ length: WHEELS * K }, () => ({ age: TRAIL.life }));
  const ring = new Int32Array(WHEELS), lastDrop = Array.from({ length: WHEELS }, () => null);
  const size = new Float32Array(WHEELS);            // 0..1, held through a flicker
  const DEG = Math.PI / 180;

  function emit(i, point, vel, forward, dt, push = 1) {
    const on = push > 0;
    const speed = Math.hypot(vel.x, vel.z), list = lines[i];
    off[i] = on ? 0 : off[i] + dt;
    let line = list[list.length - 1];
    if (off[i] > TRAIL.hold || speed <= TRAIL.minSpeed) { if (line) line.live = false; lastDrop[i] = null; return; }
    const x = point.x - forward.x * TRAIL.behind, z = point.z - forward.z * TRAIL.behind;
    // a car put somewhere else starts a new line, not one drawn across the map
    if (line?.live && Math.hypot(x - line.pts[0].x, z - line.pts[0].z) > 3 + speed * dt * 3) { line.live = false; lastDrop[i] = null; }
    if (!line?.live) {
      if (!on) return;
      line = { live: true, pts: [] };
      list.push(line);
      if (list.length > L) list.shift();
    }
    const t = line.pts;
    if (on) size[i] = (0.4 + 0.6 * Math.min(1, speed / TRAIL.full)) * (0.4 + 0.6 * Math.min(1, push));
    // across the way the tyre is actually travelling (not where the car points)
    const now = {
      x, y: point.y + TRAIL.lift, z, sx: vel.z / speed, sz: -vel.x / speed,
      w: TRAIL.width * (0.5 + 0.5 * size[i]), age: 0,
    };
    if (t.length) Object.assign(t[0], now); else t.push(now);
    const step = Math.max(TRAIL.step, speed * TRAIL.life / (P - 8));
    if (t.length < 2 || Math.hypot(x - t[1].x, z - t[1].z) >= step) t.splice(1, 0, { ...now });
    if (t.length > P) t.length = P;
    // a spike each time the tyre has moved on a gap
    const ld = lastDrop[i];
    if (ld && Math.hypot(x - ld.x, z - ld.z) < TRAIL.gap) return;
    lastDrop[i] = { x, z };
    const sp = laid[i * K + ring[i]], side = ring[i] % 2 ? 1 : -1; ring[i] = (ring[i] + 1) % K;
    const ang = side * (0.7 + 0.3 * Math.random()) * TRAIL.splay * DEG, ca = Math.cos(ang), sa = Math.sin(ang);
    const bx = -vel.x / speed, bz = -vel.z / speed;
    Object.assign(sp, {
      x, y: now.y, z, dx: bx * ca - bz * sa, dz: bx * sa + bz * ca,
      rake: TRAIL.rake * DEG,
      len: TRAIL.len * size[i] * (1 - TRAIL.jitter * Math.random()), w: TRAIL.base * (0.4 + 0.6 * size[i]), age: 0,
    });
  }

  const dist = new Float32Array(P);
  function update(dt) {
    for (let w = 0; w < WHEELS; w++) {
      const list = lines[w];
      for (const { pts } of list) {
        for (const p of pts) p.age += dt;
        while (pts.length && pts[pts.length - 1].age >= TRAIL.life) pts.pop();
      }
      for (let j = list.length - 1; j >= 0; j--) if (!list[j].pts.length) list.splice(j, 1);
      for (let j = 0; j < L; j++) {
        const line = list[j], base = (w * L + j) * P * 2;
        const n = line?.pts.length ?? 0;
        if (n < 2) { pos.fill(0, base * 3, (base + P * 2) * 3); half.fill(0, base, base + P * 2); continue; }
        const t = line.pts;
        dist[0] = 0;
        for (let k = 1; k < n; k++) dist[k] = dist[k - 1] + Math.hypot(t[k].x - t[k - 1].x, t[k].z - t[k - 1].z);
        for (let k = 0; k < P; k++) {
          const v = base + k * 2, q = Math.min(k, n - 1), p = t[q];   // (unused ones wait on the last)
          let h = p.w / 2 * Math.sqrt(Math.max(0, 1 - p.age / TRAIL.life)) * Math.min(1, (dist[n - 1] - dist[q]) / TRAIL.tip);
          if (!line.live) h *= Math.min(1, dist[q] / TRAIL.tip);
          pos[v * 3] = p.x - p.sx * h; pos[v * 3 + 1] = p.y; pos[v * 3 + 2] = p.z - p.sz * h;
          pos[v * 3 + 3] = p.x + p.sx * h; pos[v * 3 + 4] = p.y; pos[v * 3 + 5] = p.z + p.sz * h;
          half[v] = half[v + 1] = h;
        }
      }
    }
    // spikes shrink from the tip, and a little in width, over their life
    laid.forEach((sp, n) => {
      const v = LV + n * SV;
      if (sp.age >= TRAIL.life) return;
      sp.age += dt;
      if (sp.age >= TRAIL.life) { pos.fill(0, v * 3, (v + SV) * 3); half.fill(0, v, v + SV); return; }
      const k = 1 - sp.age / TRAIL.life, len = sp.len * k, h = sp.w * k;
      const flat = len * Math.cos(sp.rake), nose = len * TRAIL.nose, { x, y, z, dx, dz } = sp;
      const tx = x + dx * flat, ty = y + len * Math.sin(sp.rake), tz = z + dz * flat;
      for (let side = 0; side < 2; side++) {
        const o = v + side * 6, q = side ? h : -h, ex = x - dz * q, ez = z + dx * q, top = y + h * TRAIL.ridge;
        corner(o, x - dx * nose, y, z - dz * nose, 0); corner(o + 1, ex, y, ez, h); corner(o + 2, x, top, z, h);
        corner(o + 3, ex, y, ez, h); corner(o + 4, tx, ty, tz, 0); corner(o + 5, x, top, z, h);
      }
    });
    posAttr.needsUpdate = halfAttr.needsUpdate = true;
  }

  function clear() { for (const l of lines) l.length = 0; off.fill(1e3); lastDrop.fill(null); for (const sp of laid) sp.age = TRAIL.life; pos.fill(0); half.fill(0); }
  function dispose() {
    scene.remove(...meshes);
    geo.dispose();
    for (const m of meshes) m.material.dispose();
  }

  return { emit, update, clear, dispose };
}
