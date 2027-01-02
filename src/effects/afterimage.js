// Drift afterimages: while the car drifts it leaves frozen, see-through copies of itself
// behind, each in the exact pose of its moment (body roll, steered fronts, wheel spin), where
// it was left in the world, fading out. Purely visual: nothing here touches the driving.
//
// Look: the car in its own colours (each part's material colour and palette texture, baked
// flat per vertex, lifted a little toward paper), a brighter rim band at the edge, the
// game's ink outline round it, and the tail lamps glowing red, stronger than the rest. A depth-only twin drawn first
// keeps a see-through ghost from showing its insides (wheels through the body, etc).
// Cost: the car is merged once into 5 rigid pieces (body + 4 wheels) in their own spaces, so
// a ghost is 5 meshes (+ 5 depth twins) that share those geometries; spawning one only copies
// 5 matrices. Ghosts come from a fixed pool (one material each, faded by its opacity): no
// allocation while driving.
//
//   const trail = createAfterimages(scene);
//   trail.update(dt, car, drifting);   // every frame; car = the car's root Object3D
//   trail.clear();                     // new road, reset, leaving the road

import * as THREE from 'three';

export const AFTERIMAGE = {
  every: 0.07,      // s between ghosts while drifting
  alpha: 0.52,      // a fresh ghost's opacity
  life: 0.5,        // s it takes to fade
  max: 12,          // live ghosts at most; past it the oldest goes early
  lift: 0.06,       // how far the car's colours are lightened toward paper
  glow: 2.4,        // the tail lamps' opacity against the rest of the ghost
  clear: 0.75,      // how much colour a ghost loses while it stands between the camera and the car
  rim: 0.45,        // how much brighter the rim band is
  grow: false,      // scale 1 → 1.04 as a ghost fades
  teleport: 15,     // m the car moves in one frame that means a reset: the trail clears
};
const INK = [0.067, 0.067, 0.067], WHITE = new THREE.Color(1, 1, 1);

const VERT = /* glsl */`
  attribute float glow;
  varying vec3 vN; varying vec3 vV; varying vec3 vC; varying float vG; varying vec3 vW;
  void main() {
    vW = (modelMatrix * vec4(position, 1.0)).xyz; vC = color; vG = glow;
    vec4 mv = modelViewMatrix * vec4(position, 1.0);
    vN = normalize(normalMatrix * normal); vV = normalize(-mv.xyz);
    gl_Position = projectionMatrix * mv;
  }`;
const FRAG = /* glsl */`
  uniform float opacity; uniform float rim; uniform float lift; uniform float glowA; uniform mat4 patchInv; uniform vec2 patchSize; varying vec3 vW;
  varying vec3 vN; varying vec3 vV; varying vec3 vC; varying float vG;
  void main() {
    if (patchSize.x > 0.0) { // the black patch under the real car stays black (blob.js): no ghost over it
      vec3 o = (patchInv * vec4(cameraPosition, 1.0)).xyz, d = (patchInv * vec4(vW - cameraPosition, 0.0)).xyz; vec2 q = abs(o.xz - d.xz * (o.y / d.y)) / patchSize;
      if (o.y > 0.0 && d.y < 0.0 && length(max(q - vec2(0.55), 0.0)) < 0.45) discard;
    }
    float edge = 1.0 - abs(dot(normalize(vN), normalize(vV)));
    vec3 c = mix(vC, vec3(0.92, 0.9, 0.85), lift) * (1.0 + rim * step(0.62, edge)); // one flat rim band
    float a = opacity;
    if (vG > 0.5) { c = vec3(1.0, 0.025, 0.012); a = min(1.0, opacity * glowA); } // the tail lamps, lit
    gl_FragColor = vec4(min(c, vec3(1.0)), a);
    #include <colorspace_fragment>
  }`;

// A texture's pixels, read once (palette atlases: one colour per face region).
const pixels = new WeakMap();
function texels(tex) {
  const img = tex?.image;
  if (!img?.width) return null;
  if (pixels.has(img)) return pixels.get(img);
  const c = document.createElement('canvas');
  c.width = img.width; c.height = img.height;
  const g = c.getContext('2d', { willReadFrequently: true });
  let d = null;
  try { g.drawImage(img, 0, 0); d = { w: c.width, h: c.height, flip: tex.flipY, data: g.getImageData(0, 0, c.width, c.height).data }; } catch { d = null; }
  pixels.set(img, d);
  return d;
}
const texel = (d, u, v) => {
  u -= Math.floor(u); v -= Math.floor(v);
  const x = Math.min(d.w - 1, Math.floor(u * d.w)), y = Math.min(d.h - 1, Math.floor((d.flip ? 1 - v : v) * d.h));
  return (y * d.w + x) * 4;
};

export function createAfterimages(scene) {
  // (transparent: only so that it is drawn among the see-through things, in renderOrder, after the car's shadow (blob.js, 1). Among the
  // solid ones it came first, and the shadow under the real car went missing behind the ghosts in every drift.)
  const depthMat = new THREE.MeshBasicMaterial({ colorWrite: false, transparent: true });
  depthMat.userData.outlineParameters = { visible: false };
  let pieces = null, sig = '', car = null;   // the merged pieces of the current car
  const pool = [], patch = { patchInv: { value: new THREE.Matrix4() }, patchSize: { value: new THREE.Vector2() } };
  const parts = 5;
  for (let i = 0; i < AFTERIMAGE.max; i++) {
    const mat = new THREE.ShaderMaterial({
      uniforms: { opacity: { value: 0 }, rim: { value: AFTERIMAGE.rim }, lift: { value: AFTERIMAGE.lift }, glowA: { value: AFTERIMAGE.glow }, ...patch },
      vertexShader: VERT, fragmentShader: FRAG, transparent: true, depthWrite: false, vertexColors: true,
    });
    mat.userData.outlineParameters = { thickness: 0.004, color: INK, alpha: 0, visible: true };
    const g = { t: -1, mat, meshes: [], twins: [], mats: [] };
    for (let k = 0; k < parts; k++) {
      const twin = new THREE.Mesh(undefined, depthMat), mesh = new THREE.Mesh(undefined, mat);
      for (const m of [twin, mesh]) {
        m.matrixAutoUpdate = false; m.visible = false; m.frustumCulled = false;
        m.castShadow = m.receiveShadow = false; m.raycast = () => {};
        scene.add(m);
      }
      twin.renderOrder = 7; mesh.renderOrder = 8;   // (the depth twins first, then the colour)
      g.twins.push(twin); g.meshes.push(mesh);
    }
    pool.push(g);
  }
  let since = 0, hasLast = false;
  const last = new THREE.Vector3(), here = new THREE.Vector3();

  // Merge the car into its rigid pieces: each wheel (its own subtree), and the rest in the
  // wheels' parent's space. Positions and normals only: the ghost is a flat silhouette.
  function build(root) {
    const wheels = root.userData.wheels ?? [];
    const base = wheels[0]?.parent ?? root;
    const anchors = [base, ...wheels];
    const lists = anchors.map(() => []);
    base.updateWorldMatrix(true, true);
    base.traverseVisible((o) => {
      if (!o.isMesh || o.isSprite || !o.geometry?.attributes.position || /halo|beam|head-lens/.test(o.name)) return;
      let a = o; while (a && !anchors.includes(a)) a = a.parent;
      if (!a) return;
      lists[anchors.indexOf(a)].push(o);
    });
    const inv = new THREE.Matrix4(), m = new THREE.Matrix4(), nm = new THREE.Matrix3(), v = new THREE.Vector3(), c = new THREE.Color(), tc = new THREE.Color();
    const geos = anchors.map((a, i) => {
      inv.copy(a.matrixWorld).invert();
      let n = 0;
      for (const o of lists[i]) n += o.geometry.index ? o.geometry.index.count : o.geometry.attributes.position.count;
      const pos = new Float32Array(n * 3), nor = new Float32Array(n * 3), col = new Float32Array(n * 3), glo = new Float32Array(n);
      let w = 0;
      for (const o of lists[i]) {
        m.multiplyMatrices(inv, o.matrixWorld); nm.getNormalMatrix(m);
        const G = o.geometry, P = G.attributes.position, N = G.attributes.normal, UV = G.attributes.uv, VC = G.attributes.color, I = G.index;
        const mats = [].concat(o.material);
        const cnt = I ? I.count : P.count;
        const lamp = /tail-lens/.test(o.name);   // the red lens laid over a lamp (cars.js)
        for (let j = 0; j < cnt; j++, w += 3) {
          const k = I ? I.getX(j) : j;
          v.fromBufferAttribute(P, k);
          const rear = v.z < 0;
          v.applyMatrix4(m); pos[w] = v.x; pos[w + 1] = v.y; pos[w + 2] = v.z;
          if (N) { v.fromBufferAttribute(N, k).applyMatrix3(nm).normalize(); nor[w] = v.x; nor[w + 1] = v.y; nor[w + 2] = v.z; }
          // The vertex's colour: its material's colour × its texture texel × its vertex colour.
          const grp = G.groups.length ? G.groups.find((g) => j >= g.start && j < g.start + g.count) : null;
          const mm = mats[grp ? grp.materialIndex : 0] ?? mats[0];
          c.copy(mm?.color ?? WHITE);
          const d = UV && mm?.map ? texels(mm.map) : null;
          if (d) { const o4 = texel(d, UV.getX(k), UV.getY(k)); tc.setRGB(d.data[o4] / 255, d.data[o4 + 1] / 255, d.data[o4 + 2] / 255, THREE.SRGBColorSpace); c.multiply(tc); }
          if (VC && mm?.vertexColors) c.multiply(tc.fromBufferAttribute(VC, k));
          col[w] = c.r; col[w + 1] = c.g; col[w + 2] = c.b;
          // Tail lamp: the body's glow map is pure red there (as cars.js reads it), rear half.
          const e = UV && mm?.emissiveMap ? texels(mm.emissiveMap) : null;
          if (lamp) glo[w / 3] = 1;
          else if (e && rear) { const o4 = texel(e, UV.getX(k), UV.getY(k)); glo[w / 3] = e.data[o4] > 150 && e.data[o4 + 1] < 60 && e.data[o4 + 2] < 60 ? 1 : 0; }
        }
      }
      const g = new THREE.BufferGeometry();
      g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
      g.setAttribute('normal', new THREE.BufferAttribute(nor, 3));
      g.setAttribute('color', new THREE.BufferAttribute(col, 3));
      g.setAttribute('glow', new THREE.BufferAttribute(glo, 1));
      return g;
    });
    return { anchors, geos };
  }
  // The visible meshes' ids: a change (another car, a part swapped in the garage) rebuilds.
  const signature = (root) => { let s = root.uuid; root.traverseVisible((o) => { if (o.isMesh && !/halo|beam|head-lens/.test(o.name)) s += o.id + ','; }); return s; };

  function free() {
    if (!pieces) return;
    for (const g of pool) for (let k = 0; k < parts; k++) { g.meshes[k].geometry = g.twins[k].geometry = undefined; }
    pieces.geos.forEach((g) => g.dispose());
    pieces = null;
  }
  function hide(g) { g.t = -1; for (let k = 0; k < parts; k++) g.meshes[k].visible = g.twins[k].visible = false; }

  function spawn(root) {
    const s = signature(root);
    if (s !== sig) { clear(); free(); pieces = build(root); sig = s; }
    // The oldest ghost (or a free one) is reused.
    let g = pool.find((p) => p.t < 0);
    if (!g) g = pool.reduce((a, b) => (a.t > b.t ? a : b));
    g.t = 0;
    root.updateWorldMatrix(true, true);
    pieces.anchors.forEach((a, k) => {
      for (const m of [g.meshes[k], g.twins[k]]) {
        m.geometry = pieces.geos[k] ?? undefined;
        m.matrix.copy(a.matrixWorld); m.matrixWorld.copy(a.matrixWorld);
        m.visible = !!pieces.geos[k];
      }
    });
    for (let k = pieces.anchors.length; k < parts; k++) g.meshes[k].visible = g.twins[k].visible = false;
    g.base = g.base ?? pieces.anchors.map(() => new THREE.Matrix4());
    pieces.anchors.forEach((a, k) => g.base[k] = (g.base[k] ?? new THREE.Matrix4()).copy(a.matrixWorld));
  }

  function clear() { pool.forEach(hide); since = 0; }

  const sc = new THREE.Matrix4(), eye = new THREE.Vector3(), sight = new THREE.Vector3(), at = new THREE.Vector3();
  const ramp = (a, b, x) => THREE.MathUtils.smoothstep(x, a, b);
  // How much of a ghost the camera may see: [its colour, its outline], 0..1. A ghost close to
  // the lens goes to its outline and then goes; one standing between the camera and the car
  // keeps its outline and only a tint of colour, so the car itself always reads.
  function seen(g, carAt) {
    at.setFromMatrixPosition(g.meshes[0].matrixWorld).sub(eye); sight.copy(carAt).sub(eye);
    const d = at.length(), along = at.dot(sight) / Math.max(0.01, sight.lengthSq());
    const off = at.addScaledVector(sight, -along).length() / Math.max(along, 0.15);
    const between = along > 0 && along < 1 ? 1 - ramp(1.5, 3.5, off) : 0;
    return [ramp(3.2, 5, d) * (1 - AFTERIMAGE.clear * between), ramp(2.5, 4, d)];
  }
  return {
    update(dt, root, drifting, camera, blob = null) { // (blob: the real car's shadow patch, blob.js)
      if (blob?.visible) { blob.updateMatrixWorld(); patch.patchInv.value.copy(blob.matrixWorld).invert(); patch.patchSize.value.copy(blob.material.uniforms.size.value); } else patch.patchSize.value.set(0, 0);
      if (!root) { clear(); hasLast = false; return; }
      if (car !== root) { car = root; hasLast = false; clear(); }
      const p = root.getWorldPosition(here);
      if (hasLast && p.distanceTo(last) > AFTERIMAGE.teleport) clear();
      last.copy(p); hasLast = true;
      if (camera) camera.getWorldPosition(eye);
      // Fade the live ghosts: opacity = alpha·(1−k²).
      for (const g of pool) {
        if (g.t < 0) continue;
        g.t += dt;
        const k = g.t / AFTERIMAGE.life;
        if (k >= 1) { hide(g); continue; }
        const a = AFTERIMAGE.alpha * (1 - k * k);
        const [fill, line] = camera ? seen(g, p) : [1, 1];
        g.mat.uniforms.opacity.value = a * fill;
        g.mat.userData.outlineParameters.alpha = a * line;
        if (AFTERIMAGE.grow) {
          const s = 1 + 0.04 * k;
          g.meshes.forEach((m, j) => { if (!m.visible) return; sc.makeScale(s, s, s); m.matrix.copy(g.base[j]).multiply(sc); m.matrixWorld.copy(m.matrix); g.twins[j].matrix.copy(m.matrix); g.twins[j].matrixWorld.copy(m.matrix); });
        }
      }
      if (drifting) {
        since += dt;
        if (since >= AFTERIMAGE.every) { since = 0; spawn(root); }
      } else since = AFTERIMAGE.every; // the first ghost comes the moment a drift starts
    },
    clear,
    dispose() { clear(); free(); for (const g of pool) { g.mat.dispose(); for (const m of [...g.meshes, ...g.twins]) m.removeFromParent(); } depthMat.dispose(); },
    meshes: pool.flatMap((g) => [...g.twins, ...g.meshes]), // (drawn last, over the car's own outline: outline-effect.js `late`)
    get live() { return pool.filter((g) => g.t >= 0).length; },
  };
}
