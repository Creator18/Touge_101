import * as THREE from 'three';

// Tyre marks on the ground. Each wheel lays a ribbon of quads while it is sliding,
// locking up or spinning; how dark a stretch is says how hard the tyre was working.
// Marks live in a fixed-size ring buffer, so the oldest are overwritten after a while.
//
//   const skids = createSkidMarks(scene);
//   skids.update(wheelIndex, contactPointWorld, headingVector, intensity0to1, snow);   snow: a groove's two edges, no rubber
//
// The ribbon follows the path the tyre actually took, not where it points, and is as
// wide as the rubber dragged across the road: the tread's width going straight, nearer
// the contact patch's length when the tyre is sliding sideways. It draws as manga ink, not
// a grey smear: two hard brush lines along its edges (broken here and there, as a dry
// brush skips) and hatch strokes across the inside, packed closer the harder the tyre
// was working, all crisp black with no soft fade.

const MAX_QUADS = 8000;
const TREAD = 0.22;      // tyre tread width, metres
const PATCH = 0.2;       // contact patch length, metres
const MIN_STEP = 0.1;    // metres between ribbon points
const Y = 0.044;         // above the road (0.02) and its paint (0.028, laid at 0.04), under the cars' shadows (blob.js)

export function createSkidMarks(scene) {
  const pos = new Float32Array(MAX_QUADS * 4 * 3);
  const alpha = new Float32Array(MAX_QUADS * 4);
  const across = new Float32Array(MAX_QUADS * 4); // -1 at one edge of the ribbon, +1 the other
  const along = new Float32Array(MAX_QUADS * 4);  // metres along the mark
  const index = new Uint32Array(MAX_QUADS * 6);
  for (let q = 0; q < MAX_QUADS; q++) {
    const v = q * 4;
    index.set([v, v + 1, v + 2, v + 2, v + 1, v + 3], q * 6);
    across.set([-1, 1, -1, 1], v);
  }
  const geo = new THREE.BufferGeometry();
  const posAttr = new THREE.BufferAttribute(pos, 3).setUsage(THREE.DynamicDrawUsage);
  const alphaAttr = new THREE.BufferAttribute(alpha, 1).setUsage(THREE.DynamicDrawUsage);
  const alongAttr = new THREE.BufferAttribute(along, 1).setUsage(THREE.DynamicDrawUsage);
  geo.setAttribute('along', alongAttr);
  geo.setAttribute('position', posAttr);
  geo.setAttribute('alpha', alphaAttr);
  geo.setAttribute('across', new THREE.BufferAttribute(across, 1));
  geo.setIndex(new THREE.BufferAttribute(index, 1));
  geo.boundingSphere = new THREE.Sphere(new THREE.Vector3(), 1e6); // marks can be anywhere

  const mat = new THREE.ShaderMaterial({
    transparent: false,
    depthWrite: false,
    polygonOffset: true,
    polygonOffsetFactor: -2,
    polygonOffsetUnits: -4,
    vertexShader: `
      attribute float alpha;
      attribute float across;
      attribute float along;
      varying float vAlpha;
      varying float vAcross;
      varying float vAlong;
      #include <fog_pars_vertex>
      void main() {
        vAlpha = alpha;
        vAcross = across;
        vAlong = along;
        vec4 mvPosition = modelViewMatrix * vec4(position, 1.0);
        gl_Position = projectionMatrix * mvPosition;
        #include <fog_vertex>
      }`,
    fragmentShader: `
      varying float vAlpha;
      varying float vAcross;
      varying float vAlong;
      #include <fog_pars_fragment>
      float h1(float x) { return fract(sin(x * 91.17) * 43758.5453); }
      void main() {
        float e = abs(vAcross);
        bool snow = vAlpha > 1.5; // (update: 2 more for a groove in snow)
        float work = snow ? vAlpha - 2.0 : vAlpha;
        float side = vAcross < 0.0 ? 0.0 : 1.0;
        // edge lines: a hard brush stroke along each border, its width wavering a little,
        // skipping now and then like a dry brush
        float seg = floor(vAlong * 2.2 + side * 17.0);
        float wob = (snow ? 0.86 : 0.8) + 0.08 * sin(vAlong * 9.0 + side * 3.0);
        bool skip = h1(seg) < (snow ? 0.4 - 0.25 * work : 0.12) && (snow || work < 0.75);
        bool rim = e > wob && e < 1.0 && !skip;
        // inside: hatch strokes slanting across the mark; the harder the tyre worked
        // (vAlpha), the thicker each stroke, until they close up into solid black
        float hatch = fract(vAlong * 7.0 + vAcross * 0.9);
        bool fill = !snow && e <= wob && hatch < work * 0.75;
        // marks start and end by thinning out, not fading
        if (work < 0.06 || !(rim || fill)) discard;
        gl_FragColor = vec4(snow ? vec3(0.13, 0.15, 0.19) : vec3(0.035, 0.03, 0.03), 1.0);
        #include <fog_fragment>
      }`,
    fog: true,
    uniforms: THREE.UniformsUtils.merge([THREE.UniformsLib.fog]),
  });
  mat.userData.outlineParameters = { visible: false };

  const mesh = new THREE.Mesh(geo, mat);
  mesh.frustumCulled = false;
  mesh.renderOrder = 1;
  mesh.raycast = () => {};
  scene.add(mesh);

  let next = 0;          // next quad to write
  let lo = Infinity, hi = -1; // quads written since the last flush
  const trails = [];     // per wheel: last point { at, l, r, a } or null

  const side = new THREE.Vector3();
  const travel = new THREE.Vector3();
  function edgePoints(p, dir, width) {
    side.set(dir.z, 0, -dir.x).normalize().multiplyScalar(width / 2);
    return [new THREE.Vector3(p.x + side.x, p.y + Y, p.z + side.z), new THREE.Vector3(p.x - side.x, p.y + Y, p.z - side.z)];
  }
  // How wide a strip the tyre wipes, travelling along `move` while pointing along `heading`.
  function widthFor(move, heading) {
    const h = Math.hypot(heading.x, heading.z) || 1, m = Math.hypot(move.x, move.z) || 1;
    const cos = Math.abs((move.x * heading.x + move.z * heading.z) / (h * m));
    const sin = Math.sqrt(Math.max(0, 1 - cos * cos));
    return TREAD * cos + PATCH * sin + 0.02;
  }

  function update(i, point, dir, intensity, snow = false) {
    const a = Math.min(1, intensity) * 0.9, up = snow ? 2 : 0;
    if (a < 0.04 || (trails[i] && trails[i].up !== up)) {
      trails[i] = null; // tyre gripping: break the ribbon
      return;
    }
    const last = trails[i];
    if (!last) {
      // A new mark starts faint (alpha 0) and darkens over its first step, so its end
      // isn't cut square.
      const [l, r] = edgePoints(point, dir, TREAD);
      trails[i] = { at: point.clone(), l, r, a: 0, s: 0, up };
      return;
    }
    if (last.at.distanceTo(point) < MIN_STEP) return;
    travel.copy(point).sub(last.at).setY(0);
    const moving = travel.lengthSq() > 1e-6;
    const [l, r] = edgePoints(point, moving ? travel : dir, moving ? widthFor(travel, dir) : TREAD);
    const q = next;
    next = (next + 1) % MAX_QUADS;
    pos.set([last.l.x, last.l.y, last.l.z, last.r.x, last.r.y, last.r.z, l.x, l.y, l.z, r.x, r.y, r.z], q * 12);
    alpha.set([last.a + up, last.a + up, a + up, a + up], q * 4);
    const sNow = last.s + last.at.distanceTo(point);
    along.set([last.s, last.s, sNow, sNow], q * 4);
    lo = Math.min(lo, q);
    hi = Math.max(hi, q);
    trails[i] = { at: point.clone(), l, r, a, s: sNow, up };
  }

  function flush() {
    if (hi < 0) return;
    // Upload only the quads written since the last flush.
    posAttr.clearUpdateRanges();
    alphaAttr.clearUpdateRanges();
    alongAttr.clearUpdateRanges();
    alongAttr.addUpdateRange(lo * 4, (hi - lo + 1) * 4);
    alongAttr.needsUpdate = true;
    posAttr.addUpdateRange(lo * 12, (hi - lo + 1) * 12);
    alphaAttr.addUpdateRange(lo * 4, (hi - lo + 1) * 4);
    posAttr.needsUpdate = true;
    alphaAttr.needsUpdate = true;
    lo = Infinity;
    hi = -1;
  }

  function clear() {
    pos.fill(0);
    alpha.fill(0);
    trails.length = 0;
    next = 0;
    lo = 0;
    hi = MAX_QUADS - 1;
    flush();
  }

  function breakAll() {
    trails.length = 0;
  }

  return { update, flush, clear, breakAll, mesh };
}
