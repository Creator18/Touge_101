import * as THREE from 'three';

// Tyre smoke, drawn as in manga: white puffs with a lumpy, heavy ink outline and a
// screentoned shadow side, not soft see-through haze. Each puff is an opaque billboard
// (crisp edges, outlines where puffs overlap, like an inked cloud), born at a tyre that is
// sliding, spinning or locked, swelling, rising and drifting, then shrinking away.
//
//   const smoke = createTyreSmoke(scene);
//   smoke.emit(point, carVelocity, amount0to1, dt)   // per tyre, per frame
//   smoke.update(dt)

const MAX = 1400;  // (puffs alive at once; LOW quality allows half)

export function createTyreSmoke(scene) {
  const quad = new THREE.InstancedBufferGeometry();
  quad.setAttribute('position', new THREE.Float32BufferAttribute([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0], 3));
  quad.setIndex([0, 1, 2, 0, 2, 3]);
  const iPos = new Float32Array(MAX * 3), iSize = new Float32Array(MAX), iT = new Float32Array(MAX), iSeed = new Float32Array(MAX);
  const attr = (arr, n) => new THREE.InstancedBufferAttribute(arr, n).setUsage(THREE.DynamicDrawUsage);
  quad.setAttribute('iPos', attr(iPos, 3));
  quad.setAttribute('iSize', attr(iSize, 1));
  quad.setAttribute('iT', attr(iT, 1));
  quad.setAttribute('iSeed', attr(iSeed, 1));
  quad.instanceCount = 0;

  const mat = new THREE.ShaderMaterial({
    fog: true,
    uniforms: THREE.UniformsUtils.merge([THREE.UniformsLib.fog]),
    vertexShader: `
      attribute vec3 iPos;
      attribute float iSize;
      attribute float iT;
      attribute float iSeed;
      varying vec2 vUv;
      varying float vT;
      varying float vSeed;
      #include <fog_pars_vertex>
      void main() {
        vUv = position.xy;
        vT = iT;
        vSeed = iSeed;
        vec4 mvPosition = viewMatrix * vec4(iPos, 1.0);
        mvPosition.xy += position.xy * iSize;   // face the camera
        gl_Position = projectionMatrix * mvPosition;
        #include <fog_vertex>
      }`,
    fragmentShader: `
      varying vec2 vUv;
      varying float vT;
      varying float vSeed;
      #include <fog_pars_fragment>
      void main() {
        float ang = atan(vUv.y, vUv.x);
        float s = vSeed * 6.2832;
        // A lumpy cloud outline, shrinking away over the last part of its life.
        float R = 0.84 + 0.09 * sin(ang * 5.0 + s) + 0.06 * sin(ang * 11.0 - s * 2.0);
        R *= 1.0 - 0.85 * smoothstep(0.62, 1.0, vT);
        float r = length(vUv);
        if (r > R) discard;
        float ink = step(R - 0.055, r);
        // The side away from the light (it comes from above) in tone: a lumpy shadow line,
        // screentone dots on a pale grey.
        float lightSide = dot(vUv, vec2(-0.45, 0.89)) - 0.05 * sin(ang * 5.0 + s);
        float shade = 1.0 - step(-0.2, lightSide);
        vec2 px = gl_FragCoord.xy;
        vec2 q = vec2(px.x + px.y, px.x - px.y) * (0.7071 / 5.0);
        float dots = 1.0 - step(0.3, length(fract(q) - 0.5));
        vec3 paper = vec3(0.97, 0.97, 0.95);
        vec3 col = mix(paper, vec3(0.8, 0.81, 0.82) - 0.16 * dots, shade);
        // A second, thinner ink line inside the shadow edge, as a brush would leave.
        col = mix(col, vec3(0.1), (1.0 - step(0.022, abs(lightSide + 0.2))) * step(r, R - 0.14) * 0.8);
        gl_FragColor = vec4(mix(col, vec3(0.06, 0.06, 0.07), ink), 1.0);
        #include <fog_fragment>
      }`,
  });
  mat.userData.outlineParameters = { visible: false };
  const mesh = new THREE.Mesh(quad, mat);
  mesh.frustumCulled = false;
  mesh.name = 'tyre-smoke';
  scene.add(mesh);

  // CPU side: one record per puff.
  const puffs = [];
  const owed = new Map(); // fractional puffs owed per emitter key
  let limit = MAX;
  function emit(key, p, carVel, amount, dt) {
    if (amount <= 0.01) return;
    // A steady stream of small puffs: some every second, and more the faster the tyre is
    // travelling, so the trail stays unbroken (a puff every ~0.15 m) instead of gappy.
    const speed = Math.hypot(carVel.x, carVel.y);
    // (a puff every ~0.22 m, each a little bigger than before: the same unbroken trail
    // from fewer, which is most of what smoke costs to draw)
    let n = (owed.get(key) ?? 0) + dt * (4 + 10 * amount + speed * 4.5 * Math.min(1, amount * 2));
    for (; n >= 1 && puffs.length < limit; n--) {
      const life = 0.9 + Math.random() * 0.7;
      const f = Math.random(); // spread along this frame's travel, so puffs don't bunch
      puffs.push({
        x: p.x - carVel.x * dt * f + (Math.random() - 0.5) * 0.12, y: p.y + 0.12 + Math.random() * 0.06, z: p.z - carVel.y * dt * f + (Math.random() - 0.5) * 0.12,
        // Barely thrown: a little of the car's speed, then it hangs where it was laid.
        vx: carVel.x * 0.12 + (Math.random() - 0.5) * 0.7, vy: 0.15 + Math.random() * 0.15, vz: carVel.y * 0.12 + (Math.random() - 0.5) * 0.7,
        size: 0.12 + Math.random() * 0.06, grow: (0.22 + Math.random() * 0.25) * (0.6 + 0.6 * amount),
        max: 0.28 + 0.17 * amount,
        age: 0, life, seed: Math.random(),
      });
    }
    owed.set(key, Math.min(n, 1));
  }
  let uploaded = 0;
  function update(dt) {
    const drag = Math.exp(-2.2 * dt);
    let k = 0;
    for (let i = puffs.length - 1; i >= 0; i--) {
      const p = puffs[i];
      p.age += dt;
      if (p.age >= p.life) { puffs[i] = puffs[puffs.length - 1]; puffs.pop(); continue; }
      p.vx *= drag; p.vz *= drag; p.vy = p.vy * drag + 0.08 * dt;
      p.x += p.vx * dt; p.y += p.vy * dt; p.z += p.vz * dt;
      p.size = Math.min(p.max, p.size + p.grow * dt * (1 - 0.6 * p.age / p.life));
    }
    for (const p of puffs) {
      iPos[k * 3] = p.x; iPos[k * 3 + 1] = p.y + p.size * 0.4; iPos[k * 3 + 2] = p.z;
      iSize[k] = p.size;
      iT[k] = p.age / p.life;
      iSeed[k] = p.seed;
      k++;
    }
    quad.instanceCount = k;
    if (!k && !uploaded) return;
    uploaded = k;
    // (only the live part of each buffer goes to the GPU)
    for (const [name, w] of [['iPos', 3], ['iSize', 1], ['iT', 1], ['iSeed', 1]]) {
      const a = quad.attributes[name];
      a.clearUpdateRanges(); a.addUpdateRange(0, Math.max(1, k) * w); a.needsUpdate = true;
    }
  }
  function clear() { puffs.length = 0; owed.clear(); quad.instanceCount = 0; }
  return { emit, update, clear, mesh, setLimit(low) { limit = low ? MAX >> 1 : MAX; } };
}
