import * as THREE from 'three';

// Tyre smoke rings: a short curved band of wind streaks that bursts out round a tyre
// sliding past its grip, its axis the wheel's axle, its narrow end out of the car's side.
// It opens out, its trailing half pushed the way the smoke really goes: thrown by the tread where it slips over the road (backwards
// by a wheel spinning forwards, forwards by one spinning backwards), and left behind by the car (behind it going forwards, ahead of its nose
// going backwards). The other half stays round, and dissolves front first, the back last. Inked: paper-white streaks, a grey
// shade band, an ink edge; no soft haze. Where it's cut (the band's edges, the road) the
// streaks thin out to nothing rather than ending on a line.
//
// Ray-traced, not a mesh ring: each ring is a box drawn with its inside faces; the fragment
// shader intersects the view ray with a unit sphere in the box's own frame (the model
// matrix carries the opening), its back half stretched to an ellipsoid half, keeps only a
// band from the wheel's plane out toward the outer pole, and draws streaks of cellular
// noise winding round the axle. It writes the hit's real depth, so the car, the road and
// the wheel cut it where they should (the lower half is under the road: an arch).
//
//   const rings = createSmokeRings(scene);
//   rings.emitPair(key, [hubL, hubR], carSide, carForward, carVel2, tyreRadius, amount0to1, dt, tread)   // per axle, per frame; tread: how fast its wheels turn, m/s, minus backwards
//   rings.update(dt)   rings.clear()   rings.setLimit(low)

export const RING = {
  life: 0.55,          // s
  gap: 0.07,           // s between rings from one tyre at full smoke (longer when lighter)
  minAmount: 0.12,     // smoke amount (0..1) before a tyre throws rings
  open: [1.05, 2.5],   // ring radius, × the tyre radius, born → fully open
  slew: 0.7,           // most the stretch may lean off the car's axis toward the travel (sin of the angle)
  stretch: 1.4,        // extra length of the ring's back half when fully open (× radius); the front half stays round
  thrown: 0.35,        // share of the tread's slip over the road the smoke gets
  throwMax: 7,         // m/s
  turn: 1,             // m/s the other way before the smoke changes ends (so it does not flicker between)
  carry: 0.3,          // share of the car's speed the ring keeps (then it hangs back)
  rise: 0.5,           // m/s upward drift
  band: 0.5,           // how far the band runs from the wheel's plane toward the outer pole (0..1)
  front: 0.45,         // life fraction at which the ring's front has gone (its back lasts to 1)
  twist: 2.5, spin: 4.8, flow: 1, density: 2,
  bold: 0.3,           // wider, fuller streaks (0: the thin wind-streak look)
  fade: 0.3,           // life fraction over which a part of the ring dissolves
  max: 48,             // rings alive at once (fewer on lower levels: quality.js)
};

const VERT = /* glsl */ `
  varying vec3 vLocal;
  varying vec3 vRo;
  void main() {
    vLocal = position;
    vRo = (inverse(modelMatrix) * vec4(cameraPosition, 1.0)).xyz;
    gl_Position = projectionMatrix * viewMatrix * modelMatrix * vec4(position, 1.0);
  }`;

const FRAG = /* glsl */ `
  uniform mat4 modelMatrix;
  uniform mat4 projectionMatrix;
  uniform float uT;      // seconds since birth
  uniform float uU;      // life fraction 0..1
  uniform float uSeed;
  uniform float uBand, uFront, uTwist, uSpin, uFlow, uDensity, uBold, uFade, uSt, uGround;
  uniform vec3 uCar;     // the driven car's middle (world): smoke never hides it from the camera
  uniform vec3 uDir;     // the way back along the travel, in the ring's frame (z > 0)
  varying vec3 vLocal;
  varying vec3 vRo;

  vec2 hash2(vec2 p) {
    p = vec2(dot(p, vec2(127.1, 311.7)), dot(p, vec2(269.5, 183.3)));
    return fract(sin(p) * 43758.5453);
  }
  // Classic 3x3 cellular noise: min squared distance, the cell points animated.
  float voronoi(vec2 x, float t) {
    vec2 n = floor(x), f = fract(x);
    float md = 8.0;
    for (int j = -1; j <= 1; j++) for (int i = -1; i <= 1; i++) {
      vec2 g = vec2(float(i), float(j));
      vec2 o = 0.5 + 0.5 * sin(t + 6.2831 * hash2(n + g));
      vec2 r = g + o - f;
      md = min(md, dot(r, r));
    }
    return md;
  }

  // The band of the unit sphere kept: from just past the wheel's plane (y = 0.02) out to
  // y = -uBand (frame -y is away from the car).
  bool kept(vec3 p) { return p.y < 0.02 && p.y > -uBand; }

  // Ray against the surface: the front half (z <= 0, +z the car's back) a unit sphere; the
  // back half the same, each point q pushed out along uDir (the way back along the car's
  // travel, in this frame) by (uSt - 1) q.z: p = q + (uSt - 1) q.z uDir, so only the back
  // stretches, and it stretches back along the travel (a slide pulls it off the car's axis).
  // That's linear, so a ray is traced through its inverse against the unit sphere.
  // The kept crossings, nearest first, are tried in turn: the first one a streak covers wins.
  vec3 unstretch(vec3 v) { float k = (uSt - 1.0) / (1.0 + (uSt - 1.0) * uDir.z); return v - k * v.z * uDir; }
  void main() {
    vec3 ro = vRo, rd = vLocal - vRo;
    vec2 hs[4]; // (ray distance, surface: 0 front sphere, 1 back half)
    int n = 0;
    for (int e = 0; e < 2; e++) {
      vec3 o = e == 0 ? ro : unstretch(ro), d = e == 0 ? rd : unstretch(rd);
      float a = dot(d, d), b = dot(o, d), c = dot(o, o) - 1.0, disc = b * b - a * c;
      if (disc < 0.0) continue;
      float sq = sqrt(disc);
      for (int m = 0; m < 2; m++) {
        float s = (-b + (m == 0 ? -sq : sq)) / a;
        float z = o.z + d.z * s;
        if (s > 0.0 && (e == 0 ? z <= 0.0 : z > 0.0)) { hs[n] = vec2(s, float(e)); n++; }
      }
    }
    // (sort the up-to-4 crossings, nearest first)
    for (int i = 0; i < 3; i++) for (int j = 0; j < 3; j++) if (j < n - 1 && hs[j].x > hs[j + 1].x) { vec2 x = hs[j]; hs[j] = hs[j + 1]; hs[j + 1] = x; }
    float t = uT;
    for (int k = 0; k < 4; k++) {
      if (k >= n) break;
      vec3 p = ro + rd * hs[k].x;
      vec3 q = hs[k].y > 0.5 ? unstretch(p) : p; // back on the unit sphere: the band and the pattern ride the stretch
      if (!kept(q)) continue;
      float ang = atan(q.x, q.z);
      // Each ring's frame has its own -y out of its side of the car (left and right are
      // mirror images), and the streaks flow along -y: outward from each wheel.
      float f = voronoi(vec2(ang - q.y * uTwist - t * uSpin * 0.6 + uSeed * 6.2831, q.y + t * 2.0 * uFlow) * 4.0 * uDensity / 6.2831, t * 0.1 + uSeed * 7.0);
      float v = pow(f, 0.75);
      // Dissolve: the streaks thin out and go, the front of the ring first.
      float back = clamp(q.z * 0.5 + 0.5, 0.0, 1.0);
      float dieAt = mix(uFront, 1.0, back);
      float gone = smoothstep(dieAt - uFade, dieAt, uU);
      float th = 0.45 - uBold + (0.5 + uBold) * gone;
      // The cut ends fade: streaks thin out toward both edges of the band and toward the
      // road (the ring is cut by it), so nothing ends on a hard line.
      float yb = -q.y / uBand;
      th += 0.28 * smoothstep(0.6, 1.0, yb) + 0.28 * smoothstep(0.2, 0.0, yb);
      vec3 wp = (modelMatrix * vec4(p, 1.0)).xyz;
      th += 0.45 * smoothstep(0.3, 0.0, wp.y - uGround);
      // Dissolved near the camera: rings left behind pass the chase camera, and shouldn't
      // white out the screen (or cost a screenful of pixels) as they go by.
      th += smoothstep(3.5, 1.5, length(wp - cameraPosition));
      // And dissolved where it stands between the camera and the car: a cone from the lens to
      // the car's outline, up to just behind it. Smoke below knee height stays.
      vec3 sight = uCar - cameraPosition, at = wp - cameraPosition;
      float along = dot(at, sight) / max(dot(sight, sight), 0.01);
      float off = length(at - sight * along) / max(along, 0.15);
      th += smoothstep(1.9, 1.0, off) * smoothstep(0.92, 0.72, along) * step(0.0, along) * smoothstep(0.35, 0.8, wp.y - uGround);
      if (v < th) continue;
      vec3 paper = vec3(0.97, 0.97, 0.95), shade = vec3(0.80, 0.81, 0.82), ink = vec3(0.06, 0.06, 0.07);
      vec3 col = v < th + 0.04 ? ink : v < th + 0.17 ? shade : paper;
      gl_FragColor = vec4(col, 1.0);
      vec4 clip = projectionMatrix * viewMatrix * vec4(wp, 1.0);
      gl_FragDepth = 0.5 + 0.5 * clip.z / clip.w;
      return;
    }
    discard;
  }`;

// The box round the kept band, in the frame (unit sphere, y the axle pointing out of the
// car's side reversed: the band runs toward -y).
function bandBox() {
  // (z: front -1 to the back's full stretch; y: the band, plus room for the back half pulled
  // sideways by a slide, up to RING.slew)
  const side = RING.stretch * RING.slew;
  const g = new THREE.BoxGeometry(2.02, RING.band + 0.06 + 2 * side, 2.02 + RING.stretch);
  g.translate(0, (0.04 - RING.band) / 2, RING.stretch / 2);
  return g;
}

export function createSmokeRings(scene) {
  const geo = bandBox();
  const base = new THREE.ShaderMaterial({
    vertexShader: VERT, fragmentShader: FRAG, side: THREE.BackSide,
    uniforms: {
      uT: { value: 0 }, uU: { value: 0 }, uSeed: { value: 0 },
      uBand: { value: RING.band }, uFront: { value: RING.front },
      uTwist: { value: RING.twist }, uSpin: { value: RING.spin }, uFlow: { value: RING.flow }, uDensity: { value: RING.density },
      uBold: { value: RING.bold }, uFade: { value: RING.fade }, uSt: { value: 1 }, uGround: { value: 0 }, uDir: { value: new THREE.Vector3(0, 0, 1) }, uCar: { value: new THREE.Vector3(0, -1e4, 0) },
    },
  });
  base.userData.outlineParameters = { visible: false };
  const pool = [];
  for (let i = 0; i < RING.max; i++) {
    const mat = base.clone(); // (same code: one shader compile for all)
    mat.uniforms.uCar = base.uniforms.uCar; // (one value for all)
    mat.userData.outlineParameters = { visible: false };
    const m = new THREE.Mesh(geo, mat);
    m.visible = false; m.frustumCulled = false; m.matrixAutoUpdate = false; m.name = 'tyre-ring';
    m.userData.ring = { age: 0, live: false };
    scene.add(m);
    pool.push(m);
  }
  let limit = RING.max;
  const owed = new Map(), ends = new Map(); // (ends: which way each axle's smoke goes along the car: 1 toward its tail, -1 toward its nose)
  const Y = new THREE.Vector3(), Z = new THREE.Vector3(), basis = new THREE.Matrix4(), S = new THREE.Vector3();

  // One call per axle: the pair's two rings are born together, mirror images of each other
  // across the car's centre plane (same seed, same timing, frames reflected). Their backs
  // stretch, and they drift, back along the car's travel: exact mirrors when it runs
  // straight, both pulled the same way when it slides.
  // hubs: the axle's two wheel centres (world); side: the car's side axis (unit, flat;
  // each ring's outward way along it is read from its hub); fwd: the car's forward (unit,
  // flat); carVel: {x, y} = world x, z velocity (drive.js state.vel); amount: the pair's
  // smoke (the harder-working tyre's).
  const UP = new THREE.Vector3(0, 1, 0), mid = new THREE.Vector3(), T = new THREE.Vector3();
  function emitPair(key, hubs, side, fwd, carVel, radius, amount, dt, tread = null) {
    if (amount < RING.minAmount) { owed.delete(key); ends.delete(key); return; }
    let n = (owed.get(key) ?? 1) + dt / (RING.gap / Math.min(1, amount * 1.5));
    const free = pool.filter((p) => !p.userData.ring.live);
    if (n >= 1 && free.length >= 2 && RING.max - free.length + 2 <= limit) {
      n -= 1;
      const seed = Math.random();
      // Back along the travel (the car's back when barely moving).
      const sp = Math.hypot(carVel.x, carVel.y);
      if (sp > 1) T.set(-carVel.x / sp, 0, -carVel.y / sp); else T.copy(fwd).multiplyScalar(-1);
      // Along the car: what the tread throws, less what the car leaves behind.
      const along = carVel.x * fwd.x + carVel.y * fwd.z, slip = along - (tread ?? along), thrown = Math.max(-RING.throwMax, Math.min(RING.throwMax, slip * RING.thrown)), way = thrown - along * (1 - RING.carry);
      let end = ends.get(key) ?? (way > 0 ? -1 : 1); if (way < -RING.turn) end = 1; else if (way > RING.turn) end = -1; ends.set(key, end);
      const turning = (tread ?? along) < -0.3 ? -1 : 1; // (the streaks wind the way the wheel turns)
      mid.copy(hubs[0]).add(hubs[1]).multiplyScalar(0.5);
      hubs.forEach((hub, k) => {
        const m = free[k];
        // Frame: x up, y into the car (the band runs out of its side, -y), z the end of the car the smoke goes to.
        Y.copy(side).multiplyScalar(-Math.sign((hub.x - mid.x) * side.x + (hub.z - mid.z) * side.z) || -1);
        Z.copy(fwd).multiplyScalar(-end);
        // The travel in this frame (x is up, so it has none): leaning at most RING.slew
        // off the car's axis. Without a slide it's +z on both sides: the pair stays mirrored.
        const dy = Math.max(-RING.slew, Math.min(RING.slew, T.dot(Y)));
        Object.assign(m.userData.ring, {
          live: true, age: 0, r: radius, seed, ground: hub.y - radius,
          p: hub.clone(), v: new THREE.Vector3(carVel.x * RING.carry + fwd.x * thrown, RING.rise, carVel.y * RING.carry + fwd.z * thrown), wind: turning * end,
          x: UP.clone(), y: Y.clone(), z: Z.clone(), dir: new THREE.Vector3(0, dy, Math.sqrt(1 - dy * dy)), // (T is flat: all of it lies in y, z)
        });
        m.visible = true;
      });
    }
    owed.set(key, Math.min(n, 1));
  }

  // car: the driven car's root (the smoke keeps out of the camera's sight of it).
  function update(dt, car) {
    if (car) { const c = base.uniforms.uCar.value; car.getWorldPosition(c); c.y += 0.65; }
    const drag = Math.exp(-3 * dt);
    for (const m of pool) {
      const g = m.userData.ring;
      if (!g.live) continue;
      g.age += dt;
      const u = g.age / RING.life;
      if (u >= 1) { g.live = false; m.visible = false; continue; }
      g.v.x *= drag; g.v.z *= drag;
      g.p.addScaledVector(g.v, dt);
      const open = 1 - (1 - u) * (1 - u);
      const R = g.r * (RING.open[0] + (RING.open[1] - RING.open[0]) * open);
      const st = 1 + RING.stretch * open;
      // Round the hub; only the back half stretches (in the shader, uSt).
      basis.makeBasis(g.x, g.y, g.z).scale(S.set(R, R, R)).setPosition(g.p);
      m.matrix.copy(basis); m.matrixWorld.copy(basis);
      const un = m.material.uniforms;
      un.uSpin.value = RING.spin * g.wind; un.uT.value = g.age; un.uU.value = u; un.uSeed.value = g.seed; un.uSt.value = st; un.uGround.value = g.ground; un.uDir.value.copy(g.dir);
    }
  }
  function clear() { for (const m of pool) { m.userData.ring.live = false; m.visible = false; } owed.clear(); ends.clear(); }
  return { emitPair, update, clear, setLimit(share) { limit = Math.round(RING.max * share); }, pool };
}
