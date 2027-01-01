// Light from its sources (item 175; design/world/175-lamps.md): what a lit lamp looks like, for cars and streets alike. Drawn as cel
// films drew it, in passes with an edge to each: a white-hot core, a band of the lamp's own colour round it, a faint outer band that
// swells in rain and mist.
//
//   lensGeometry(tris, lamp)        the lamp's own glass, as a skin a few mm over it, each corner knowing how far it is from the middle
//   lensMaterial(hot, mid, rim)     paints it: uLevel 0 (off: not there) … 1
//   glare(size, colour, …)          the dazzle round it: a card that faces you, strongest looking into the lamp
//   glareCards(list)                many of them in one geometry (street lamps); its material: cardMaterial()
//   beam(lamp, colour)              the light in the air ahead of a headlamp: begins as the lens itself, as wide and as high, under a flat top
//   AIR.value                       how much there is in the air to light up: 0 a clear night … 1 fog (set once a frame)
import * as THREE from 'three';

export const AIR = { value: 0 };
const quiet = (m) => { m.userData.outlineParameters = { visible: false }; return m; };
// Three flat tones with an edge a pixel wide. x: 0 the middle … 1 the outer edge
const BANDS = `float edge(float at, float x) { float w = max(fwidth(x), 1e-4); return 1.0 - smoothstep(at - w, at + w, x); }`;

// ---- the glass ----
// tris: [[a, b, c] …] (Vector3) in the frame it will hang in; lamp: { x, y, z, w, h }. n: the way it faces (Vector3).
export function lensGeometry(tris, lamp, n, lift = 0.006) {
  const P = [], R = []; for (const t of tris) for (const v of t) { P.push(v.x + n.x * lift, v.y + n.y * lift, v.z + n.z * lift); R.push((v.x - lamp.x) / Math.max(0.02, lamp.w / 2), (v.y - lamp.y) / Math.max(0.02, lamp.h / 2)); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('rim', new THREE.Float32BufferAttribute(R, 2)); g.computeBoundingSphere(); return g;
}
export function lensMaterial(hot, mid, rim, level = { value: 0 }) {
  return quiet(new THREE.ShaderMaterial({
    uniforms: { uHot: { value: new THREE.Color(hot) }, uMid: { value: new THREE.Color(mid) }, uRim: { value: new THREE.Color(rim) }, uLevel: level },
    vertexShader: 'attribute vec2 rim; varying vec2 vR; void main() { vR = rim; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
    fragmentShader: `uniform vec3 uHot, uMid, uRim; uniform float uLevel; varying vec2 vR; ${BANDS}
      void main() { // (burning low it is its own colour all over; the harder it burns, the wider its white heart)
        float r = length(vR), L = clamp(uLevel, 0.0, 1.0); vec3 c = mix(uRim, uMid, edge(0.35 + 0.6 * L, r)); c = mix(c, uHot, edge(0.72 * smoothstep(0.35, 1.0, L), r) * step(0.35, L));
        gl_FragColor = vec4(c * (0.45 + 0.55 * L), smoothstep(0.0, 0.12, L)); if (gl_FragColor.a < 0.01) discard;
        #include <colorspace_fragment>
      }`,
    transparent: true, depthWrite: false, side: THREE.DoubleSide, toneMapped: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2,
  }));
}

// ---- the dazzle ----
// card: [width, height] m across its outer band; drawn a little toward you, so that the lamp's own rim does not cut it, and never under `least` px.
const CARD_VERT = (many) => `${many ? 'attribute vec2 corner; attribute vec3 card; attribute vec3 tone;' : 'uniform vec2 uCard; uniform vec3 uColor, uFace; uniform float uNarrow;'} uniform float uLevel, uAir, uPixel;
  varying vec2 vQ; varying vec3 vC; varying float vA; varying float vStar; varying float vHeart;
  void main() {
    vec2 q = ${many ? 'corner' : 'position.xy'}; vec4 w = modelMatrix * vec4(${many ? 'position' : '0.0, 0.0, 0.0'}, 1.0); vec3 to = cameraPosition - w.xyz; float d = length(to); to /= d;
    ${many ? 'vec2 size = card.xy; float a = 1.0; vC = tone; vStar = card.z;' : 'vec2 size = uCard; float f = dot(normalize(mat3(modelMatrix) * uFace), to), a = smoothstep(-0.05, 0.35, f) * mix(1.0, 0.3 + 0.7 * smoothstep(0.55, 0.985, f), uNarrow); size *= mix(1.0, 0.55 + 0.75 * smoothstep(0.6, 0.99, f), uNarrow); vC = uColor; vStar = uNarrow * smoothstep(0.9, 0.995, f) * smoothstep(2.0, 9.0, d); size *= mix(1.0, 0.6 + 0.4 * smoothstep(2.0, 9.0, d), uNarrow);'}
    vHeart = max(smoothstep(10.0, 45.0, d), ${many ? '1.0' : 'uNarrow'}) * smoothstep(0.3, 0.9, uLevel); size *= (0.7 + 0.3 * uLevel) * (1.0 + 0.9 * uAir); size = max(size, vec2(uPixel * d) * size / max(size.x, size.y)); // (uPixel: how many m one screen dot is at 1 m, times the least it may be)
    vQ = q; vA = a * uLevel * (1.0 - smoothstep(600.0, 950.0, d)); w.xyz += to * min(0.22, d * 0.2);
    vec4 v = viewMatrix * w; v.xy += q * size * 0.5; gl_Position = projectionMatrix * v; if (vA < 0.004) gl_Position = vec4(2.0, 2.0, 2.0, 1.0);
  }`;
const CARD_FRAG = `uniform float uAir; varying vec2 vQ; varying vec3 vC; varying float vA; varying float vStar; varying float vHeart; ${BANDS}
  void main() {
    float r = length(vQ), heart = edge(0.15, r), ring = edge(0.34, r), mid = smoothstep(0.66, 0.5, r), veil = smoothstep(1.0, 0.5, r); // (the hot part has an edge; what the air does to it is soft)
    vec3 c = vC * mix(0.05, 0.2, uAir) * veil + vC * mix(0.07, 0.15, uAir) * mid + vC * 0.26 * ring + mix(vC, vec3(1.0), 0.75) * heart * 0.9 * vHeart;
    vec2 s = abs(vQ); float ray = edge(0.05 * (1.0 - s.x), s.y) * step(s.x, 0.98) + 0.6 * edge(0.035 * (1.0 - s.y * 1.5), s.x) * step(s.y, 0.66); c += mix(vC, vec3(1.0), 0.5) * ray * 0.5 * vStar; // (the glint of a lamp looked straight into)
    gl_FragColor = vec4(c * vA, 1.0);
    #include <colorspace_fragment>
  }`;
const CARD = { transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false, side: THREE.DoubleSide };
const unit = new THREE.PlaneGeometry(2, 2), PIXEL = { value: 0.011 };
export function glare([w, h], color, face, { narrow = 0, level = { value: 0 } } = {}) {
  const m = quiet(new THREE.ShaderMaterial({ ...CARD, uniforms: { uCard: { value: new THREE.Vector2(w, h) }, uColor: { value: new THREE.Color(color) }, uFace: { value: face.clone() }, uNarrow: { value: narrow }, uLevel: level, uAir: AIR, uPixel: PIXEL }, vertexShader: CARD_VERT(false), fragmentShader: CARD_FRAG }));
  const o = new THREE.Mesh(unit, m); o.frustumCulled = false; o.castShadow = o.receiveShadow = false; o.raycast = () => {}; o.renderOrder = 4; return o;
}
// list: [x, y, z, width, height, hex, star 0 … 1]
export function glareCards(list) {
  const P = [], Q = [], K = [], T = [], A = [], c = new THREE.Color();
  for (const [x, y, z, w, h, hex, star = 0, ax = x, az = z] of list) { c.set(hex); for (const [u, v] of [[-1, -1], [1, -1], [1, 1], [-1, -1], [1, 1], [-1, 1]]) { P.push(x, y, z); Q.push(u, v); K.push(w, h, star); T.push(c.r, c.g, c.b); A.push(ax, az); } }
  const g = new THREE.BufferGeometry(); for (const [n, L, s] of [['position', P, 3], ['corner', Q, 2], ['card', K, 3], ['tone', T, 3], ['anchor', A, 2]]) g.setAttribute(n, new THREE.Float32BufferAttribute(L, s)); return g;
}
export const cardMaterial = (level = { value: 0 }) => quiet(new THREE.ShaderMaterial({ ...CARD, uniforms: { uLevel: level, uAir: AIR, uPixel: PIXEL }, vertexShader: CARD_VERT(true), fragmentShader: CARD_FRAG }));

// ---- the beam ----
// In the lamp's own frame (x across, y up, z ahead, the lens in the plane z = sx x + sy y): a fan that begins as the lens, opens 15 degrees to either
// side and 9 down, its top nearly level (a dipped beam's cut-off). Each dot of it is the light gathered along the look through it, in flat steps.
const REACH = 22, WIDE = 0.25, DOWN = 0.16, TOP = -0.014;
const BEAM_VERT = `uniform vec3 uLens; varying vec3 vP; varying vec3 vEye;
  void main() { vP = position; vEye = (inverse(modelMatrix) * vec4(cameraPosition, 1.0)).xyz; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`;
const BEAM_FRAG = `uniform vec3 uLens; uniform vec2 uLean; uniform vec3 uColor; uniform float uLevel, uAir, uGround; varying vec3 vP; varying vec3 vEye;
  float out_(float t, float n, float d) { return n > 1e-5 ? min(t, -d / n) : t; } // (how far along the look this side is left behind; d: how far inside it we are, below 0)
  void main() {
    vec3 dir = normalize(vP - vEye), p = vP; float W = uLens.x, H = uLens.y, t = 60.0;
    t = out_(t, dir.x - ${WIDE} * dir.z, p.x - W - ${WIDE} * p.z); t = out_(t, -dir.x - ${WIDE} * dir.z, -p.x - W - ${WIDE} * p.z);
    t = out_(t, dir.y - (${TOP}) * dir.z, p.y - H - (${TOP}) * p.z); t = out_(t, -dir.y - ${DOWN} * dir.z, -p.y - H - ${DOWN} * p.z);
    t = out_(t, dir.z, p.z - ${REACH}.0); t = out_(t, -dir.y, uGround - p.y); t = out_(t, -dir.z, -p.z - 0.35); t = max(t, 0.0);
    float sum = 0.0, ds = t / 12.0;
    for (int k = 0; k < 12; k++) {
      vec3 q = p + dir * (float(k) + 0.5) * ds; float z = q.z - uLean.x * q.x - uLean.y * q.y; if (z < 0.0) continue;
      float w = W + ${WIDE} * z, hi = H + (${TOP}) * z, lo = -H - ${DOWN} * z, x = abs(q.x) / w, y = (q.y - lo) / (hi - lo); if (y < 0.0 || y > 1.0 || x > 1.0) continue;
      if (length(vec2(x, y * 2.0 - 1.0)) > 1.0 + z * 0.5) continue; // (round at the glass, square further out)
      float thin = (W * 2.0 + 0.1) * (H * 2.0 + 0.1) / ((w * 2.0 + 0.1) * (hi - lo + 0.1)); // (the same light over more air)
      sum += pow(thin, 0.8) * (1.0 - smoothstep(0.45, 1.0, x)) * (0.06 + 0.94 * y * y) * (1.0 - smoothstep(0.1, 1.0, z / ${REACH}.0)) * ds; // (most of it just under the flat top)
    }
    float a = 1.0 - exp(-sum * mix(4.0, 9.0, uAir)), n = a * 5.0, s = floor(n), e = max(fwidth(n), 1e-3); a = mix(a, (s + smoothstep(1.0 - min(1.0, e * 2.5), 1.0, n - s)) / 5.0, smoothstep(0.25, 0.6, a)); // (flat tones where it is bright, fading out where it is thin)
    float near = smoothstep(0.6, 4.0, length(vEye - vP));
    gl_FragColor = vec4(mix(uColor, vec3(1.0), a * a * 0.6) * a * uLevel * mix(0.13, 0.55, uAir) * near, 1.0);
    #include <colorspace_fragment>
  }`;
function fan(W, H, back) { // its eight corners: what it can fill, a little behind the glass to the far end
  const z0 = -back, z1 = REACH, c = (z, u, v) => [u * (W + WIDE * Math.max(0, z)), v > 0 ? H + TOP * Math.max(0, z) : -H - DOWN * Math.max(0, z), z], g = new THREE.BufferGeometry(), A = [[-1, -1], [1, -1], [1, 1], [-1, 1]], m = 0, N = A.map(([u, v]) => c(z0, u, v)), M = A.map(([u, v]) => c(m, u, v)), F = A.map(([u, v]) => c(z1, u, v)), P = [], q = (a, b, d, e) => P.push(...a, ...b, ...d, ...a, ...d, ...e);
  q(N[1], N[0], N[3], N[2]); q(F[0], F[1], F[2], F[3]); for (const [L, K] of [[N, M], [M, F]]) for (let k = 0; k < 4; k++) { const j = (k + 1) % 4; q(L[k], L[j], K[j], K[k]); }
  g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.computeBoundingSphere(); return g;
}
// lamp: { w, h, sx, sy } m and slopes; height: the lens over the road
export function beam(lamp, color, height, level = { value: 0 }) {
  const W = lamp.w / 2, H = lamp.h / 2, back = Math.min(0.35, Math.abs(lamp.sx) * W + Math.abs(lamp.sy) * H + 0.01);
  const m = quiet(new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false, side: THREE.FrontSide, vertexShader: BEAM_VERT, fragmentShader: BEAM_FRAG,
    uniforms: { uLens: { value: new THREE.Vector3(W, H, 0) }, uLean: { value: new THREE.Vector2(lamp.sx, lamp.sy) }, uColor: { value: new THREE.Color(color) }, uLevel: level, uAir: AIR, uGround: { value: -height + 0.03 } } }));
  const o = new THREE.Mesh(fan(W, H, back), m); o.name = 'headlight-beam'; o.castShadow = o.receiveShadow = false; o.raycast = () => {}; o.renderOrder = 3; return o;
}
