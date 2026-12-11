import * as THREE from 'three';

// Shared shader effects, driven by a few uniforms the page sets every frame.
//
// See-through: anything between the chase camera and the car (a tree the camera swings
// through, a house, a bank) is cut away inside a cone from the camera to just short of the
// car, with a dithered rim, so the car and the road ahead stay in view. The road itself
// never takes the cut, nor does anything under the line of sight (the ground beside it).
//
// Tremble: the car's thick black outline (the ink shell outline-effect.js draws round
// it; not the car's shape, not its thin edge lines) jitters up and down while it drives,
// harder the faster it goes. Each small patch of line (a cell of the car's own
// space) jumps on its own, re-drawn a dozen times a second like a hand-inked frame, so
// the line boils rather than the whole car shaking.
//
//   FX.time.value += dt; FX.tremble.value = 0..1
//   FX.cutA.value.copy(camera.position); FX.cutB.value.copy(carTarget); FX.cutOn.value = 1
//   addCut(material)        the world materials (and their outlines via outline-effect.js)
//   setTremble(car, 0..1)   makes that car's outline boil (per car, from its own speed)

export const FX = {
  time: { value: 0 },
  tremble: { value: 0 },                        // 0..1, scaled to TREMBLE_PX below
  cutA: { value: new THREE.Vector3() },         // camera
  cutB: { value: new THREE.Vector3() },         // the car (a little above its middle)
  cutOn: { value: 0 },
};

// Largest jump of a line, as a fraction of the screen's height (~3 px at 900 px).
export const TREMBLE_MAX = 0.0035;

export const CUT_PARS = /* glsl */ `
  uniform vec3 fxCutA;
  uniform vec3 fxCutB;
  uniform float fxCutOn;
  varying vec3 vFxWorld;
  // True inside the cone from the camera to just short of the car.
  bool fxCut() {
    if (fxCutOn < 0.5) return false;
    vec3 ab = fxCutB - fxCutA;
    float len = length(ab);
    if (len < 0.5) return false;
    vec3 dir = ab / len;
    float stop = max(0.0, len - 1.6);                 // keep clear of the car itself
    float t = dot(vFxWorld - fxCutA, dir);
    if (t < -0.3 || t > stop) return false;
    float r = mix(1.3, 0.8, clamp(t / max(stop, 0.01), 0.0, 1.0));
    // Flattened underneath: below the line of sight it reaches only a little way down,
    // so the ground and the guardrails beside the road are never cut (or shimmer at the
    // cut's edge as the camera bobs); above and to the sides it opens fully.
    vec3 o = vFxWorld - (fxCutA + dir * t);
    if (o.y < 0.0) o.y *= r / 0.45;
    return length(o) < r;                               // a hard edge: no dither to crawl
  }
`;
export const CUT_VERTEX = /* glsl */ `vFxWorld = (modelMatrix * vec4(transformed, 1.0)).xyz;`;

export const TREMBLE_PARS = /* glsl */ `
  uniform float fxTime;
  uniform float fxTremble;
  float fxHash(vec3 p) { return fract(sin(dot(p, vec3(12.9898, 78.233, 37.719))) * 43758.5453); }
`;
// After gl_Position is final: shift the vertex up or down by its cell's jump this tick.
export const TREMBLE_VERTEX = /* glsl */ `
  if (fxTremble > 0.0) {
    vec3 fxCell = floor(transformed * 2.6);
    float fxTick = floor(fxTime * 12.0);
    float fxJ = fxHash(fxCell + vec3(fxTick * 1.7, fxTick * 9.2, fxTick * 3.1)) * 2.0 - 1.0;
    gl_Position.y += fxJ * fxTremble * gl_Position.w * 2.0;
  }
`;

function chain(material, patch) {
  const prev = material.onBeforeCompile;
  material.onBeforeCompile = (shader, renderer) => {
    prev?.call(material, shader, renderer);
    patch(shader);
  };
  const key = material.customProgramCacheKey?.call(material) ?? '';
  material.customProgramCacheKey = () => key + '|fx';
  material.needsUpdate = true;
}

export function addCut(material) {
  if (material.userData.fxCut) return material;
  material.userData.fxCut = true;
  chain(material, (shader) => {
    shader.uniforms.fxCutA = FX.cutA;
    shader.uniforms.fxCutB = FX.cutB;
    shader.uniforms.fxCutOn = FX.cutOn;
    shader.vertexShader = 'varying vec3 vFxWorld;\n' + shader.vertexShader.replace('#include <project_vertex>', `#include <project_vertex>\n${CUT_VERTEX}`);
    shader.fragmentShader = CUT_PARS + shader.fragmentShader.replace('void main() {', 'void main() {\n  if (fxCut()) discard;');
  });
  return material;
}

// Tremble is per car: tag every mesh of `car` with its amount (0..1, from that car's own
// speed); outline-effect.js reads it per object, so only the outline shell boils and each
// car boils at its own pace. The material itself (the car's surface) is left alone.
export function setTremble(car, amount) {
  const a = Math.max(0, Math.min(1, amount));
  car.traverse((o) => { if (o.isMesh) o.userData.fxTremble = a; });
}
