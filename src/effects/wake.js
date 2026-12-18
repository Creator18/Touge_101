import * as THREE from 'three';

// The tyres' wake while driving: a spiky cel "knockback slide", worn by a car on the move.
// Per tyre, while the car is on the throttle and the tyre is NOT smoking (brake/drift
// smoke rings, smokering.js, takes over past the grip); every car has one (index.html):
//   - a line trail of sharp cel needle spikes laid on the road behind it: each points back
//     the way the car came and shrinks away where it was laid; longer with speed;
//   - optionally (SKID.streak, off) a flat sawtooth streak on the road behind it.
// Solid cel fill with an inked rim, no soft gradients, no dust.
//
//   const wake = createWake(scene);
//   wake.emit(wheel, contactPoint, carVelocity3, forward, surface, dt, on)   // per tyre, per frame
//   wake.update(dt)

// "Add a spiky on-ground knockback slide effect ... No dust – the effect is sharp cel
// spikes ... use this slide for the trail ... also use the trail when brake smoke isn't active"
const SKID = {
  // A line trail ("it should be like leaving a line trail"): each tyre lays a needle spike on
  // the road every `gap` metres; it stays where it was laid, pointing back the way the car
  // came, and shrinks away. They overlap, so together they read as one inked line.
  spikes: 48,          // slots per tyre
  gap: 0.5,            // m between laid spikes
  len: 1.5,            // m, a spike's length at full effect (several overlap: one line)
  life: 0.5,           // s a laid spike lasts, shrinking from its tip
  rake: [2, 6],        // degrees off the road: low, so it reads as a line on it
  splay: 3,            // degrees of wobble, so the line isn't ruler-straight
                       // ("narrow the splay so it forms a single trail")
  jitter: 0.35,        // spike length variation
  base: 0.06,          // m, half the width of a spike's root
  behind: 0.3,         // m behind the contact point that the trail starts (just past the tyre)
  points: 40,          // per streak
  step: 0.3,           // m between streak points at 100 km/h (closer when slower)
  segments: 3,         // streaks kept per tyre (a new one starts when the smoke lets go)
  streakWidth: 0.22,   // m at the tyre, at full effect
  tooth: 0.45,         // m, sawtooth period along the road
  fade: 0.9,           // s a streak point lives
  minSpeed: 1.5,       // m/s
  full: 45,            // m/s (~160 km/h) for the full effect
  ink: 0.2,            // rim, as a fraction of the half-width / of the spike
  streak: false,       // the flat sawtooth streak on the road: off ("why are we leaving a
                       // white strip on the road as we are driving? we dont want that")
};
const FILL = 'vec3(0.97, 0.93, 0.82)';  // warm cel white, pops on the dark road
const INK = 'vec3(0.06, 0.05, 0.05)';
const WHEELS = 4;

export function createWake(scene) {
  // ---- streaks: per tyre a few ribbons, rebuilt each frame from their points ----
  const P = SKID.points, S = SKID.segments, NV = WHEELS * S * P * 2;
  const sPos = new Float32Array(NV * 3), sEnv = new Float32Array(NV), sOdo = new Float32Array(NV), sAcross = new Float32Array(NV);
  const sIdx = [];
  for (let r = 0; r < WHEELS * S; r++) {
    for (let k = 0; k < P; k++) { const v = (r * P + k) * 2; sAcross[v] = -1; sAcross[v + 1] = 1; }
    for (let k = 0; k + 1 < P; k++) { const v = (r * P + k) * 2; sIdx.push(v, v + 1, v + 2, v + 2, v + 1, v + 3); }
  }
  const sGeo = new THREE.BufferGeometry();
  const dyn = (arr, n) => new THREE.BufferAttribute(arr, n).setUsage(THREE.DynamicDrawUsage);
  const sPosAttr = dyn(sPos, 3), sEnvAttr = dyn(sEnv, 1), sOdoAttr = dyn(sOdo, 1);
  sGeo.setAttribute('position', sPosAttr);
  sGeo.setAttribute('env', sEnvAttr);
  sGeo.setAttribute('odo', sOdoAttr);
  sGeo.setAttribute('across', new THREE.BufferAttribute(sAcross, 1));
  sGeo.setIndex(sIdx);
  sGeo.boundingSphere = new THREE.Sphere(new THREE.Vector3(), 1e6);
  const sMat = new THREE.ShaderMaterial({
    depthWrite: false, fog: true, side: THREE.DoubleSide,
    polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -4,
    uniforms: THREE.UniformsUtils.merge([THREE.UniformsLib.fog]),
    vertexShader: /* glsl */ `
      attribute float env; attribute float odo; attribute float across;
      varying float vEnv; varying float vOdo; varying float vX;
      #include <fog_pars_vertex>
      void main() {
        vEnv = env; vOdo = odo; vX = across;
        vec4 mvPosition = modelViewMatrix * vec4(position, 1.0);
        gl_Position = projectionMatrix * mvPosition;
        #include <fog_vertex>
      }`,
    fragmentShader: /* glsl */ `
      varying float vEnv; varying float vOdo; varying float vX;
      #include <fog_pars_fragment>
      void main() {
        // sawtooth: each tooth sheer at its front, tapering back to a needle point
        float u = fract(vOdo / ${SKID.tooth.toFixed(3)});
        float prof = vEnv * (0.18 + 0.82 * pow(u, 1.6));
        float x = abs(vX);
        if (x > prof || prof < 0.04) discard;
        vec3 c = x > prof - ${SKID.ink.toFixed(2)} * max(prof, 0.35) ? ${INK} : ${FILL};
        gl_FragColor = vec4(c, 1.0);
        #include <fog_fragment>
      }`,
  });
  sMat.userData.outlineParameters = { visible: false };
  const streaks = new THREE.Mesh(sGeo, sMat);
  streaks.frustumCulled = false; streaks.renderOrder = 1; streaks.raycast = () => {}; streaks.visible = SKID.streak;
  scene.add(streaks);
  // per tyre: segments [{ live, pts: [{ x, y, z, sx, sz, age, w, s }] }]; pts[0] is a live head
  const segs = Array.from({ length: WHEELS }, () => []);
  const odo = new Float32Array(WHEELS);

  // ---- spikes: per tyre a fan of triangles, moved in place every frame ----
  const K = SKID.spikes, NS = WHEELS * K * 3;
  const kPos = new Float32Array(NS * 3), kBary = new Float32Array(NS * 3);
  for (let t = 0; t < WHEELS * K; t++) kBary.set([1, 0, 0, 0, 1, 0, 0, 0, 1], t * 9);
  const kGeo = new THREE.BufferGeometry();
  const kPosAttr = dyn(kPos, 3);
  kGeo.setAttribute('position', kPosAttr);
  kGeo.setAttribute('bary', new THREE.BufferAttribute(kBary, 3));
  kGeo.boundingSphere = new THREE.Sphere(new THREE.Vector3(), 1e6);
  const kMat = new THREE.ShaderMaterial({
    fog: true, side: THREE.DoubleSide,
    uniforms: THREE.UniformsUtils.merge([THREE.UniformsLib.fog]),
    vertexShader: /* glsl */ `
      attribute vec3 bary; varying vec3 vB;
      #include <fog_pars_vertex>
      void main() {
        vB = bary;
        vec4 mvPosition = modelViewMatrix * vec4(position, 1.0);
        gl_Position = projectionMatrix * mvPosition;
        #include <fog_vertex>
      }`,
    fragmentShader: /* glsl */ `
      varying vec3 vB;
      #include <fog_pars_fragment>
      void main() {
        // vertices: 0, 1 the root, 2 the tip. Ink round the two long sides; the root sits
        // on the road just behind the tyre.
        float e = min(vB.x, vB.y) / max(1.0 - vB.z, 1e-3);   // 0 at a long side, 0.5 down the middle
        gl_FragColor = vec4(e < ${SKID.ink.toFixed(2)} ? ${INK} : ${FILL}, 1.0);
        #include <fog_fragment>
      }`,
  });
  kMat.userData.outlineParameters = { visible: false };
  const spikes = new THREE.Mesh(kGeo, kMat);
  spikes.frustumCulled = false; spikes.renderOrder = 2; spikes.raycast = () => {};
  scene.add(spikes);
  // laid spikes, per tyre a ring: root x, y, z, back dir dx, dz, length, half-width, age, life
  const laid = Array.from({ length: WHEELS * K }, () => ({ age: 1, life: 0 }));
  const ring = new Int32Array(WHEELS);
  const lastDrop = Array.from({ length: WHEELS }, () => null);
  const DEG = Math.PI / 180;

  function emit(i, point, vel, forward, surface, dt, on = true) {
    const speed = Math.hypot(vel.x, vel.z);
    const f = Math.min(1, speed / SKID.full);
    const live = on && speed > SKID.minSpeed;
    odo[i] += speed * dt;
    const off = surface && surface !== 'asphalt';
    // back along the actual travel (not where the car points), and across it
    const bx = speed > 0.01 ? -vel.x / speed : -forward.x, bz = speed > 0.01 ? -vel.z / speed : -forward.z;
    const sx = -bz, sz = bx;
    // lay a spike each time the tyre has moved on a gap (none while smoking or stopped)
    if (!live) lastDrop[i] = null;
    else {
      const rx = point.x - forward.x * SKID.behind, rz = point.z - forward.z * SKID.behind;
      const ld = lastDrop[i];
      if (!ld || Math.hypot(rx - ld.x, rz - ld.z) >= SKID.gap) {
        const sp = laid[i * K + ring[i]]; ring[i] = (ring[i] + 1) % K;
        const ang = (Math.random() * 2 - 1) * SKID.splay * DEG, ca = Math.cos(ang), sa = Math.sin(ang);
        const rake = (SKID.rake[0] + Math.random() * (SKID.rake[1] - SKID.rake[0])) * DEG;
        Object.assign(sp, {
          x: rx, y: point.y + 0.03, z: rz, dx: bx * ca - bz * sa, dz: bx * sa + bz * ca, rake,
          len: SKID.len * (0.4 + 0.6 * f) * (1 - SKID.jitter * Math.random()),
          w: SKID.base * (0.6 + 0.4 * f), age: 0, life: SKID.life,
        });
        lastDrop[i] = { x: rx, z: rz };
      }
    }
    // streak
    if (!SKID.streak) return;
    const list = segs[i];
    let seg = list[list.length - 1];
    if (!live) { if (seg) seg.live = false; return; }
    if (!seg || !seg.live) { seg = { live: true, pts: [] }; list.push(seg); if (list.length > S) list.shift(); }
    const t = seg.pts;
    const now = { x: point.x, y: point.y, z: point.z, sx, sz, age: 0, w: SKID.streakWidth * (0.45 + 0.55 * f) * (off ? 1.3 : 1), s: odo[i] };
    if (!t.length) t.push(now); else Object.assign(t[0], now);
    const step = SKID.step * Math.max(0.3, speed / 27.8);
    const fixed = t[1];
    if (!fixed || Math.hypot(point.x - fixed.x, point.z - fixed.z) > step) t.splice(1, 0, { ...now });
    if (t.length > P) t.length = P;
  }

  function update(dt) {
    // streaks
    for (let w = 0; w < WHEELS; w++) {
      const list = segs[w];
      for (const seg of list) {
        for (const p of seg.pts) p.age += dt;
        while (seg.pts.length && seg.pts[seg.pts.length - 1].age > SKID.fade) seg.pts.pop();
      }
      for (let j = list.length - 1; j >= 0; j--) if (!list[j].live && !list[j].pts.length) list.splice(j, 1);
      for (let j = 0; j < S; j++) {
        const t = list[j]?.pts ?? [], base = (w * S + j) * P;
        for (let k = 0; k < P; k++) {
          const v = (base + k) * 2;
          if (k >= t.length) { sEnv[v] = sEnv[v + 1] = 0; continue; }
          const p = t[k];
          const along = t.length > 1 ? k / (t.length - 1) : 0;   // 0 at the tyre .. 1 at the tail
          const half = p.w / 2;
          sPos.set([p.x + p.sx * half, p.y + 0.032, p.z + p.sz * half, p.x - p.sx * half, p.y + 0.032, p.z - p.sz * half], v * 3);
          // the streak shrinks rather than fades: widest at the tyre, tapering, narrowing with age
          const env = (1 - 0.65 * along) * (1 - p.age / SKID.fade);
          sEnv[v] = sEnv[v + 1] = Math.max(0, env);
          sOdo[v] = sOdo[v + 1] = p.s;
        }
        // park the unused tail on the last point, so no stray triangle reaches back to old data
        if (t.length) for (let k = t.length; k < P; k++) sPos.copyWithin((base + k) * 6, (base + t.length - 1) * 6, (base + t.length) * 6);
      }
    }
    for (const a of [sPosAttr, sEnvAttr, sOdoAttr]) a.needsUpdate = true;
    // laid spikes: shrink from the tip, and a little in width, over their life
    for (let t = 0; t < laid.length; t++) {
      const sp = laid[t], o = t * 9;
      sp.age += dt;
      if (sp.age >= sp.life) { kPos.fill(0, o, o + 9); continue; }
      const k = 1 - sp.age / sp.life, len = sp.len * k, hw = sp.w * (0.5 + 0.5 * k);
      const px = -sp.dz * hw, pz = sp.dx * hw;
      const tx = sp.x + sp.dx * len * Math.cos(sp.rake), tz = sp.z + sp.dz * len * Math.cos(sp.rake), ty = sp.y + len * Math.sin(sp.rake);
      kPos.set([sp.x + px, sp.y, sp.z + pz, sp.x - px, sp.y, sp.z - pz, tx, ty, tz], o);
    }
    kPosAttr.needsUpdate = true;
  }

  function clear() {
    for (const l of segs) l.length = 0;
    for (const sp of laid) sp.age = sp.life; lastDrop.fill(null);
  }
  function dispose() {
    scene.remove(streaks, spikes);
    sGeo.dispose(); sMat.dispose(); kGeo.dispose(); kMat.dispose();
  }

  return { emit, update, clear, dispose, SKID };
}
