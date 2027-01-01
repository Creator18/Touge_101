import * as THREE from 'three';
import { SKY, SKY_GLSL } from './sky.js';
import { WATER, WATER_GLSL } from './water.js';

// The world's water, all on the one core in water.js: opaque, in hard bands, deep → shallow → light → foam. (Waterfalls: waterfall.js; flooded fields: paddies.js; same core.)
//
//   sea        the open sea: slow facets of chop drifting in to the land, a whitecap here and there; plain far off
//   lap        the edge of the sea along everything that is not a beach: quays, sea walls, rocks, causeways
//   river      runs with the current: foam along its banks, white water where its bed is steep
// and along the beaches, built by shore.js:
//
//   breakers   solid waves, a profile swept along the shore: each rises out of the sea, leans, throws its lip over and
//              tucks it under, water falling down its face, then breaks down into foam and is gone at the water's edge
//   shallows   the still sheet under them, its bands and its lace of foam drifting in with the waves
//   swash      where a wave has arrived: a sheet of foam runs up the sand and draws back, leaving it dark; it dries
//              from its edges inward
//
//   const surf = surfMaterials(toon);   surf.wave, .sheet, .sea, .river: materials   surf.tick(seconds)
//   surfGeometry({ i0, i1, on, at, … }) → { wave, sheet }   lapGeometry({ … }) → for .sheet   riverGeometry(p, w) → for .river
//
// All its noise is linear over a lattice of triangles, so every edge it cuts is a straight one: facets, not blobs.

const T = 13, WAVES = 3, RUN = 30; // a wave's life (s), how many at a time, how far it runs in (m)
const BACK = 5, LIP = 5, FACE = 4, N = BACK + LIP + FACE + 1, CURLS = 9, CURL = 1.45;

// The wave from the side, at CURLS amounts of curl: N points from its back foot, over the lip, to the foot of its face
// (x 0 … 1 the way it travels, y 0 … 1). A walk along a turning heading.
function profiles() {
  const out = [], rad = Math.PI / 180;
  for (let c = 0; c < CURLS; c++) {
    const curl = (c / (CURLS - 1)) * CURL, pts = [[0, 0]], go = (h, l) => { const [x, y] = pts.at(-1); pts.push([x + Math.cos(h * rad) * l, y + Math.sin(h * rad) * l]); };
    for (let k = 0; k < BACK; k++) go(22 + 18 * ((k + 0.5) / BACK) ** 2, 0.6 / BACK);
    const end = -80 - 130 * Math.min(1.4, curl);
    for (let k = 0; k < LIP; k++) go(40 + (end - 40) * ((k + 0.5) / LIP), 0.24 / LIP);
    const hs = Array.from({ length: FACE }, (_, k) => end + (-90 - end) * Math.sqrt((k + 0.7) / FACE)), drop = -hs.reduce((s, h) => s + Math.sin(h * rad), 0), l = pts.at(-1)[1] / Math.max(0.6, drop);
    for (const h of hs) go(h, l);
    pts.at(-1)[1] = 0;
    const w = Math.max(...pts.map((p) => p[0])), t = Math.max(...pts.map((p) => p[1]));
    for (const [x, y] of pts) out.push(new THREE.Vector2(x / w, y / t));
  }
  return out;
}

const COMMON = WATER_GLSL;
const smoother = 'float smoother(float a, float b, float x) { x = clamp((x - a) / (b - a), 0.0, 1.0); return x * x * x * (x * (x * 6.0 - 15.0) + 10.0); }';

export function surfMaterials(toon) {
  const U = { ...WATER, uT: { value: 0 }, uProf: { value: profiles() } };
  const lakeMap = { high: { value: null }, hue: { value: null }, box: { value: new THREE.Vector4(0, 0, 1, 1) }, lamps: { value: Array.from({ length: 6 }, () => new THREE.Vector4(0, 0, 0, 0)) } }; // (lakeview.js fills it)
  const make = (key, opt, vert, begin, frag) => {
    const m = toon({ marks: 2, vertexColors: true, ...opt }); m.userData.outlineParameters = { visible: false };
    m.onBeforeCompile = (sh) => {
      Object.assign(sh.uniforms, U);
      sh.vertexShader = vert + sh.vertexShader.replace('#include <begin_vertex>', `#include <begin_vertex>\n${begin}`);
      sh.fragmentShader = frag[0] + sh.fragmentShader.replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>\n${frag[1]}\n    { float l = dot(diffuseColor.rgb, vec3(0.3, 0.59, 0.11)); diffuseColor.rgb = mix(diffuseColor.rgb, l * vec3(0.86, 1.0, 1.04), 0.6 * uDull); } // (under a grey sky the blue goes out of it)`);
      if (frag[2]) sh.fragmentShader = sh.fragmentShader.replace('#include <fog_fragment>', frag[2]);
      if (key === 'surf-river') Object.assign(sh.uniforms, archAt); if (key === 'surf-sea' || key === 'surf-lake') Object.assign(sh.uniforms, SKY); if (key === 'surf-lake') Object.assign(sh.uniforms, { uHigh: lakeMap.high, uHue: lakeMap.hue, uBox: lakeMap.box, uLamp: lakeMap.lamps });
    };
    m.customProgramCacheKey = () => key;
    return m;
  };
  // aW: point of the profile (or −1 … : a drop of spray), phase, strength 0 … 1, a random number. aA: metres along the shore.
  const wave = make('surf-wave', { side: THREE.DoubleSide }, `
    attribute vec4 aW; attribute float aA; uniform float uT; uniform vec2 uProf[${N * CURLS}];
    varying float vP, vA, vY, vU, vS, vH; ${smoother}\n`, `
    float u = fract(uT / ${T.toFixed(1)} + aW.y), s = aW.z;
    float up = smoother(0.0, 0.24, u), flat1 = smoother(0.6, 0.88, u), gone = 1.0 - smoother(0.86, 0.985, u);
    float curl = smoother(0.2, 0.6, u + 0.08 * (s - 0.6) + 0.06 * sin(aA * 0.07)) + 0.45 * flat1;
    float H = 2.1 * s * up * mix(1.0, 0.3, flat1) * gone, L = 1.9 * 2.1 * (0.35 + 0.65 * s) * up * (1.0 + 0.35 * flat1) * gone;
    float at = mix(u, smoother(0.0, 1.0, u), 0.4); // (gathers way as it rises, dies at the edge)
    float x0 = ${(RUN / 2).toFixed(1)} - ${RUN.toFixed(1)} * at;
    float c = clamp(curl / ${CURL}, 0.0, 0.999) * ${(CURLS - 1).toFixed(1)}; int c0 = int(c);
    vP = aW.x; vA = aA; vU = u; vS = s; vH = H;
    if (aW.x >= 0.0) {
      int n = int(aW.x + 0.5); vec2 p = mix(uProf[c0 * ${N} + n], uProf[(c0 + 1) * ${N} + n], fract(c));
      float low = 1.0 - smoothstep(0.25, 0.45, p.y), heave = (0.5 + 0.5 * sin(aA * 1.9 + aW.x * 2.4 + uT * 2.6)) * (0.5 + 0.5 * sin(aA * 0.83 - aW.x * 1.7 + uT * 1.7));
      float boil = heave * low * (0.1 + 0.55 * flat1) * step(0.5, aW.x) * step(aW.x, ${N - 1.5});
      transformed.x += x0 + L * (0.5 - p.x) + (aW.x > ${(BACK + LIP / 2).toFixed(1)} ? -1.0 : 0.5) * boil * H;
      transformed.y += H * p.y + boil * H * 0.8;
      vY = p.y;
    } else { // spray off the lip: thrown forward and up, falls
      float life = fract(uT / 0.95 + aW.w * 7.31), k = step(0.34, u) * step(u, 0.36 + 0.42 * fract(aW.w * 13.7)) * step(0.35, s), a = life * 0.7;
      vec2 p = mix(uProf[c0 * ${N} + ${BACK + 2}], uProf[(c0 + 1) * ${N} + ${BACK + 2}], fract(c));
      transformed.x += x0 + L * (0.5 - p.x) - a * (1.5 + 3.0 * fract(aW.w * 5.1));
      transformed.y += max(0.0, H * p.y + a * (1.8 + 2.4 * fract(aW.w * 9.7)) - 4.5 * a * a);
      transformed.z += a * 2.0 * (fract(aW.w * 3.3) - 0.5);
      float size = k * (0.07 + 0.13 * fract(aW.w * 17.9)) * (1.0 - life * life), g = (-aW.x - 1.0) * 2.094 + aW.w * 6.0;
      transformed += size * (vec3(viewMatrix[0][0], viewMatrix[1][0], viewMatrix[2][0]) * cos(g) + vec3(viewMatrix[0][1], viewMatrix[1][1], viewMatrix[2][1]) * sin(g));
      vY = 1.0;
    }`, [`${COMMON}\nvarying float vP, vA, vY, vU, vS, vH;\n`, `
    if (vP < -0.5) diffuseColor.rgb = uFoam;
    else {
      float near = 1.0 - smoothstep(70.0, 170.0, length(vViewPosition)), crest = ${(BACK + 1).toFixed(1)}, tip = ${(BACK + LIP).toFixed(1)}, broke = smoothstep(0.55, 0.86, vU);
      float chop = 0.65 * facets(vec2(vA * 0.55, vP * 0.9 - uT * 1.1)) + 0.35 * mix(0.5, facets(vec2(vA * 1.3 + 7.0, vP * 1.9 - uT * 2.0)), near); // (up the back and over the lip)
      vec3 c;
      if (vP < tip - 1.0) {
        c = water(vY * 0.75 + (chop - 0.5) * 0.9, 0.333, 0.667, 2.0, vec3(1.0), 0.0);
        if (abs(dot(normal, normalize(vViewPosition))) < 0.3) c = mix(c, uSheen, 0.22); // (sky in it, at a glance)
      } else { // under the lip: water falling
        float fall = 0.6 * facets(vec2(vA * 1.3, vP * 0.45 - uT * 1.7)) + 0.4 * mix(0.45, facets(vec2(vA * 3.1 + 3.0, vP * 0.7 - uT * 2.6)), near);
        c = fall > 0.66 ? uFoam : fall > 0.42 ? uShallow : uDeep;
      }
      float lip = smoothstep(0.3, 0.5, vU);
      if (vP > crest - 0.2 - 1.3 * lip * chop && vP < tip - 0.6 && lip > 0.05) c = uFoam;                       // the lip
      else if (vP >= tip - 0.6 && vP < tip - 0.25 && lip > 0.5 && broke < 0.4) c = uDeep * 0.45;                             // inked under it
      if (chop > mix(0.86, 0.3, broke) || lip > 0.6 && (vS < 0.12 + 0.3 * chop || (vP > ${(N - 1.7).toFixed(1)} && chop > 0.35) || (vP < 0.7 && chop > 0.7))) c = uFoam; // peaks, ends, feet; all of it, broken
      diffuseColor.rgb = c;
      normal = normalize(mix(normal, normalize((viewMatrix * vec4(0.35, 1.0, 0.0, 0.0)).xyz), c == uFoam ? 1.0 : 0.6)); // (foam is flat white, whichever way it faces)
    }`]);
  // aK: what (0 flat colour, 1 shallows, 2 swash, 3 lapping, 4 chalk, 5 a cove's harbour, 6 a turquoise inlet), metres (1: bands, 0 at the edge … 1 at their end; 2: up the sand), phase, metres along; aG: the three waves' strength.
  const sheet = make('surf-sheet', { transparent: true, depthWrite: false }, 'attribute vec4 aK; attribute vec3 aG; varying vec4 vK; varying vec3 vG;\n', 'vK = aK; vG = aG;', [`${COMMON}\nvarying vec4 vK; varying vec3 vG;\n`, `
    if (vK.x > 5.5) { // the Riviera's inlets, turquoise over pale sand (redcoast.js): vK.y 0 … 1 at its outer edge, vK.z m out, vK.w m along
      float n = 0.6 * facets(vec2(vK.w * 0.045, vK.z * 0.06 + uT * 0.02)) + 0.4 * facets(vec2(vK.w * 0.15 + 5.0, vK.z * 0.21 - uT * 0.05)), e = facets(vec2(vK.w * 0.3 + 3.0, vK.z * 1.1 + uT * 0.12)), b = vK.y + (n - 0.5) * 0.5;
      if (b > 0.9) discard;
      diffuseColor.rgb = b < 0.16 ? vec3(0.22, 0.66, 0.58) : b < 0.52 ? vec3(0.07, 0.47, 0.5) : mix(vec3(0.04, 0.33, 0.45), uShallow, 0.35);
      if (e > 0.9 && n > 0.5) diffuseColor.rgb = mix(diffuseColor.rgb, uLight, 0.5);
    } else if (vK.x > 4.5) { // a small harbour's water, green and still (cove.js): vK.y 0 … 1 at its outer edge, vK.z m out, vK.w m along
      float n = 0.6 * facets(vec2(vK.w * 0.05, vK.z * 0.055 + uT * 0.02)) + 0.4 * facets(vec2(vK.w * 0.17 + 5.0, vK.z * 0.2 - uT * 0.05)), e = facets(vec2(vK.w * 0.3 + 3.0, vK.z * 1.5 + uT * 0.12));
      if (vK.y + (n - 0.5) * 0.5 > 0.93) discard;
      diffuseColor.rgb = water(n, 0.36, 0.64, 2.0, vec3(0.17, 0.62, 0.5), 0.86); if (e > 0.9 && n > 0.46) diffuseColor.rgb = mix(diffuseColor.rgb, uLight, 0.35); // (green with weed)
      if (vK.y > 0.72 + (e - 0.5) * 0.3) diffuseColor.rgb = mix(diffuseColor.rgb, uShallow, 0.5);
    } else if (vK.x > 3.5) { // white with chalk off a cliff's foot: vK.y 0 at the foot … 1 at its outer edge
      float n = facets(vec2(vK.w * 0.03, vK.y * 1.7 + uT * 0.02)), e = facets(vec2(vK.w * 0.12 + 7.0, vK.y * 5.0 + uT * 0.09)), b = vK.y + (n - 0.5) * 0.7 + (e - 0.5) * 0.14;
      if (b > 0.94) discard;
      diffuseColor.rgb = b < 0.2 ? vec3(0.66, 0.74, 0.63) : b < 0.46 ? vec3(0.4, 0.66, 0.6) : b < 0.72 ? mix(uShallow, uLight, 0.75) : mix(uShallow, uLight, 0.25);
    } else if (vK.x > 2.5) { // lapping at a wall or a rock: vK.y m out from it
      float n = facets(vec2(vK.w * 0.16, vK.y * 0.3 + uT * 0.1)), e = facets(vec2(vK.w * 0.55 + 9.0, vK.y * 0.7 + uT * 0.35)), d = vK.y * vG.x + (n - 0.5) * 2.6;
      float heave = 0.5 + 0.5 * sin(uT * 0.9 + vK.w * 0.05 + n * 3.0);
      if (d > (vG.z > 0.5 ? 1.5 : 4.6)) discard; // (over clear water, only its foam)
      diffuseColor.rgb = vK.y < 0.2 + (0.35 + 0.9 * heave) * e || (e > 0.8 && d < 3.0) ? uFoam : d < 1.7 ? uLight : mix(uShallow, uLight, d < 3.1 ? 0.3 : 0.0);
    } else if (vK.x > 1.5) {
      float d = vK.y, n = facets(vec2(vK.w * 0.42, d * 0.5)) , front = -9.0, wet = -9.0, back = 0.0;
      for (int w = 0; w < ${WAVES}; w++) {
        float s = fract(uT / ${T.toFixed(1)} + vK.z + float(w) / ${WAVES.toFixed(1)} + 0.1), g = w == 0 ? vG.x : w == 1 ? vG.y : vG.z, D = (1.6 + 4.2 * g) * (0.6 + 0.8 * n);
        float f = s < 0.13 ? 1.0 - pow(1.0 - s / 0.13, 2.0) : 1.0 - pow((s - 0.13) / 0.25, 1.6); if (s > 0.38) f = -1.0;
        if (f * D > front) { front = f * D; back = step(0.13, s); }
        float dry = clamp((s - 0.3) / 0.19, 0.0, 1.0); if (s > 0.06) wet = max(wet, D * min(1.0, s / 0.13) * (1.0 - dry * (0.75 + 0.5 * n)));
      }
      if (d < front) {
        float fleck = facets(vec2(vK.w * 0.9, d * 1.1 - front * 0.8));
        diffuseColor.rgb = d > front - mix(0.9, 0.3, back) * (0.4 + n) || fleck > 0.8 ? uFoam : d > front - 1.6 ? uSheen : uLight;
      } else if (d < wet) { diffuseColor = vec4(0.09, 0.06, 0.04, d > wet - 0.25 ? 0.22 : 0.42); }
      else discard;
    } else if (vK.x > 0.5) {
      float m = uT * 0.9, a = vK.w, n = 0.6 * facets(vec2(a * 0.085, vK.y * 2.6 + m * 0.05)) + 0.4 * facets(vec2(a * 0.24 + 5.0, vK.y * 6.0 + m * 0.12)), b = vK.y + (n - 0.5) * 0.75;
      if (b > 1.0) discard;
      float fleck = 0.55 * facets(vec2(a * 0.2, vK.y * 7.0 + m * 0.14)) + 0.45 * facets(vec2(a * 0.55 + 3.0, vK.y * 17.0 + m * 0.34)); // (scraps of old foam, coming in)
      diffuseColor.rgb = fleck > 0.74 + 0.2 * vK.y + 0.1 * smoothstep(60.0, 200.0, length(vViewPosition)) ? uFoam : b < 0.36 ? uLight : b < 0.72 ? mix(uShallow, uLight, 0.3) : uShallow;
    }`]);
  // The open sea answers the sky over it (upgrade item 106; design/zones/sea-surface.md): slow facets near by, level bands
  // of wind beyond, white horses with the wind, the sky's colour in it in hard steps, a dark line at the horizon, and the
  // road of light under the sun or the moon, in dashes: laid out by bearing and by the distance's logarithm, so they stay
  // a few pixels deep all the way.
  const sea = make('surf-sea', { depthWrite: false }, 'varying vec2 vXZ;\n', 'vXZ = (modelMatrix * vec4(transformed, 1.0)).xz;', [`${SKY_GLSL}${COMMON}\nuniform float wind, glint, mist, moon, cloud; uniform vec3 disc, lit; uniform vec4 lightPool; varying vec2 vXZ; float seaTone = 0.0; bool seaFoam = false;\n`, `
    float away = length(vViewPosition), near = 1.0 - smoothstep(260.0, 620.0, away);
    vec2 q = vec2(vXZ.x + uT * 1.3, vXZ.y); // (all of it drifts in to the land)
    if (near > 0.0) {
      float a = facets(q * vec2(0.05, 0.022)), b = facets(q * vec2(0.13, 0.06) + 40.0), n = 0.62 * a + 0.38 * b;
      seaTone += near * (n > 0.6 ? 0.1 : n < 0.4 ? -0.1 : 0.0) * (0.7 + 0.8 * wind);
      float close = 1.0 - smoothstep(120.0, 300.0, away), many = smoothstep(0.08, 0.3, wind);
      if (n > 0.6 - 0.2 * wind) { float c = facets((q + vec2(uT * 0.7, 0.0)) * vec2(0.42, 0.13) + 11.0) + 0.3 * (n - 0.6); if (c > 1.06 - 0.07 * many - 0.13 * wind + 0.1 * (1.0 - close)) seaFoam = true; }
    }
    float farther = smoothstep(200.0, 420.0, away) * (1.0 - smoothstep(1500.0, 2400.0, away));
    if (farther > 0.0) { // bands of wind on it, and far white horses as level dashes
      float b = facets(q * vec2(0.0105, 0.0016) + 3.0);
      seaTone += farther * (b > 0.6 ? 0.075 : b < 0.38 ? -0.075 : 0.0);
      if (wind > 0.35 && away < 900.0) { float c = facets(q * vec2(0.09, 0.028) + 21.0); if (c > 1.0 - 0.09 * wind + 0.08 * smoothstep(400.0, 900.0, away)) seaFoam = true; }
    }
    if (near > 0.0) { float n = 0.62 * facets(q * vec2(0.05, 0.022)) + 0.38 * facets(q * vec2(0.13, 0.06) + 40.0); diffuseColor.rgb = mix(diffuseColor.rgb, water(n, 0.4, 0.66, 2.0, vec3(1.0), 0.0), 0.4 * near); }
    diffuseColor.rgb = seaFoam ? uFoam : diffuseColor.rgb * (1.0 + seaTone);`, `
    {
      vec3 to = vec3(vXZ.x, 0.0, vXZ.y) - vec3(cameraPosition.x, 0.0, cameraPosition.z); float flatD = length(to.xz), drop = max(cameraPosition.y - ${(-44.6).toFixed(1)}, 1.0), e = drop / max(flatD, 1.0); // (e: how far below the horizon, as a slope)
      vec2 dir = to.xz / max(flatD, 1.0); float up = e / sqrt(1.0 + e * e);
      if (!seaFoam) {
        float edge = seaTone * 0.12, k = e + edge < 0.05 ? 0.5 : e + edge < 0.13 ? 0.36 : 0.24;
        vec3 rd = normalize(vec3(dir.x, up * 1.6 + 0.03, dir.y)), sky = min(skyAt(rd), vec3(1.0));
        gl_FragColor.rgb = mix(gl_FragColor.rgb, sky * 0.86, k * (0.85 + 0.3 * cloud));
      }
      if (glint > 0.02) {
        vec2 sd = normalize(sunDir.xz); float az = atan(dir.x * sd.y - dir.y * sd.x, dot(dir, sd)), high = smoothstep(0.1, 0.75, sunDir.y);
        float wide = mix(0.05, 0.12, high) * (0.7 + 2.6 * min(e, 0.5)), across = abs(az) / wide, along = high * abs(e - 0.35) * 1.5;
        float g = 1.0 - across - along;
        if (g > -0.35) {
          float f = facets(vec2(az * 70.0, log(flatD) * 17.0 + uT * 0.1)), lit = g * 0.75 + (f - 0.5) * 1.2;
          float solid = 1.0 - smoothstep(0.015, 0.035, e); lit = mix(lit, g * 0.7, solid * 0.8);
          vec3 tone = mix(glow, disc, mix(0.45, 0.6, moon)) * mix(1.0, 0.75, moon);
          if (lit > 0.12) gl_FragColor.rgb = mix(gl_FragColor.rgb, tone, glint * (lit > 0.42 ? 0.85 : 0.42) * (1.0 - 0.45 * high));
        }
      }
      if (lightPool.z > 0.02 && !seaFoam) { // under a gap in the cloud: a long flat lightPool of light, in dashes at its rim
        vec2 A = normalize(sunDir.xz), r = to.xz - lightPool.xy; float g = 1.0 - length(vec2(dot(r, vec2(A.y, -A.x)) / lightPool.w, dot(r, A) / (lightPool.w * 1.5)));
        if (g > -0.4) { float f = facets(vec2(atan(dir.x, dir.y) * 60.0, log(flatD) * 19.0 + uT * 0.1)), on = g * 1.3 + (f - 0.5) * 0.9; if (on > 0.1) gl_FragColor.rgb = mix(gl_FragColor.rgb, mix(lit, glow, 0.3), lightPool.z * (on > 0.45 ? 0.8 : 0.4)); }
      }
      #ifdef USE_FOG
        float fogF = smoothstep(fogNear, fogFar, vFogDepth); vec3 hazeC = skyAt(normalize(vec3(dir.x, 0.012, dir.y)));
        gl_FragColor.rgb = mix(gl_FragColor.rgb, hazeC, fogF * mix(0.62, 1.0, mist));
        gl_FragColor.rgb *= 1.0 - 0.13 * (1.0 - smoothstep(0.009, 0.012, e)) * (1.0 - mist);
      #endif
    }`]);
  // aR: metres across the river, metres downstream, m from its bank, how steep it runs (less than nothing: flat, and grey with rock flour).
  const archAt = { uSpan: { value: new THREE.Vector4() }, uArch: { value: new THREE.Vector4() } }; // (the old bridge a river runs under, in its water upside down: slate.js. Its middle x, z and the way it goes; half its span (0: none), its crown, the water's height, half its length)
  const river = make('surf-river', { side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -1 }, 'attribute vec4 aR; varying vec4 vR; varying vec3 vW;\n', 'vR = aR; vW = (modelMatrix * vec4(transformed, 1.0)).xyz;', [`${COMMON}\nvarying vec4 vR; varying vec3 vW; uniform vec4 uSpan, uArch;\n`, `
    float steep = smoothstep(0.12, 0.4, vR.w), v = vR.y, near = 1.0 - smoothstep(60.0, 160.0, length(vViewPosition));
    float slow = 0.6 * facets(vec2(vR.x * 0.4, v * 0.13 - uT * 0.3)) + 0.4 * facets(vec2(vR.x * 1.0 + 5.0, v * 0.3 - uT * 0.72));
    float fast = 0.6 * facets(vec2(vR.x * 0.9, v * 0.11 - uT * 0.62)) + 0.4 * mix(0.5, facets(vec2(vR.x * 1.9 + 5.0, v * 0.24 - uT * 1.4)), near);
    float n = steep > 0.5 ? fast : slow, bank = vR.z - 0.9 * n, foam = mix(0.95, 0.56, steep);
    vec3 c = bank < mix(-0.4, -0.12, steep) ? uFoam : water(n, vR.z > 0.8 ? 0.36 : 0.0, mix(0.74, 0.6, steep), foam, vR.w < -0.2 ? vec3(0.42, 0.8, 0.58) : vec3(0.5, 0.585, 0.6), vR.w < -0.2 ? 0.8 : vR.w < -0.02 ? 0.62 : 0.0); // (-0.1: slate water in a slot; -0.3: green)
    if (uArch.x > 0.0 && vR.w < -0.2 && bank > 0.3) { vec2 go = vW.xz - cameraPosition.xz, across = vec2(-uSpan.w, uSpan.z); float t = dot(uSpan.xy - vW.xz, across) / (dot(go, across) + 1e-5); if (t > 0.0) { float u = dot(vW.xz + go * t - uSpan.xy, uSpan.zw) + 1.3 * (n - 0.5), h = (cameraPosition.y - vW.y) * t + 0.5 * (n - 0.5); if (abs(u) < uArch.w && h < uArch.y + 1.3 - 0.16 * pow(abs(u), 1.5) && u * u / (uArch.x * uArch.x) + h * h / (uArch.y * uArch.y) > 1.0) c = mix(c, vec3(0.3, 0.33, 0.31), 0.78); } }
    diffuseColor.rgb = c; normal = normalize((viewMatrix * vec4(0.0, 1.0, 0.0, 0.0)).xyz);`]);
  // A canal (mill.js): still, brown-green, the sky lying in it in long flat pieces, what stands on the far bank in it upside down.
  // aR: metres across, metres along, m from the far bank, how dark what stands there is.
  const canal = make('surf-canal', { side: THREE.DoubleSide }, 'attribute vec4 aR; varying vec4 vR;\n', 'vR = aR;', [`${COMMON}\nvarying vec4 vR;\n`, `
    float n = 0.65 * facets(vec2(vR.x * 0.35 + 3.0, vR.y * 0.09 + uT * 0.03)) + 0.35 * facets(vec2(vR.x * 1.1, vR.y * 0.33 - uT * 0.07)), e = facets(vec2(vR.y * 0.42, vR.x * 0.5 + uT * 0.05));
    float shade = vR.w * step(vR.z, 4.6 + 2.2 * (e - 0.5)); vec3 c = water(n, 0.34, 0.66, 2.0, vec3(0.32, 0.45, 0.33), 0.88); // (its stain: peat and dye)
    if (n > 0.8 && shade < 0.3) c = vec3(0.4, 0.48, 0.47);
    c *= 1.0 - 0.42 * shade; if (vR.z < 0.16 || (n > 0.9 && e > 0.6)) c *= 1.2;
    diffuseColor.rgb = c; normal = normalize((viewMatrix * vec4(0.0, 1.0, 0.0, 0.0)).xyz);`]);
  // A lake (lake.js, lakeview.js): the ray off the water is followed through uHigh, the land's height over the water, to what it
  // meets there (uHue: its colour, turned by the season as the land is; world.js puts that in at SEASON); past the land, the sky.
  // Down close you see into it, dark; the wind lies on it in long lanes with no mirror in them. No surf, no tide.
  const lake = make('surf-lake', {}, 'attribute vec2 aE; varying vec2 vE; varying vec3 vW;\n', 'vE = aE; vW = (modelMatrix * vec4(transformed, 1.0)).xyz;', [`${SKY_GLSL}${COMMON}\nuniform sampler2D uHigh, uHue; uniform vec4 uBox, uLamp[6]; uniform float wind, glint, mist, moon, cloud; uniform vec3 disc, lit; varying vec3 vW; varying vec2 vE; float hitT = -1.0, ruffle = 0.0, eUp = 0.1, nDash = 0.5;\n`, `
    vec2 toW = vW.xz - cameraPosition.xz; float away = max(length(toW), 0.5), e0 = max(cameraPosition.y - vW.y, 0.2) / away; vec2 dirW = toW / away;
    float lane = 0.62 * facets(vec2(vW.x * 0.017 + uT * 0.012, vW.z * 0.0042 + uT * 0.02)) + 0.38 * facets(vec2(vW.x * 0.06 + 9.0, vW.z * 0.013 + uT * 0.05));
    ruffle = step(mix(0.66, 0.18, clamp(wind * 1.05 + 0.7 * mist, 0.0, 1.0)), lane);
    nDash = facets(vec2(atan(dirW.x, dirW.y) * 46.0, log(away) * 21.0 + uT * 0.16));
    eUp = max(e0 * (1.0 + (nDash - 0.5) * 0.3) + (nDash - 0.5) * 0.016, 0.004);
    if (ruffle < 0.5) {
      float t = 2.5, was = 0.0;
      for (int n = 0; n < LAKE_STEPS; n++) {
        vec2 uv = (vW.xz + dirW * t - uBox.xy) * uBox.zw; if (uv.x < 0.0 || uv.y < 0.0 || uv.x > 1.0 || uv.y > 1.0) break;
        if (textureLod(uHigh, uv, 0.0).r > t * eUp) { hitT = t; break; } was = t; t = t * LAKE_GROW + 1.0;
      }
      if (hitT > 0.0) for (int n = 0; n < 4; n++) { float m = 0.5 * (was + hitT); if (textureLod(uHigh, (vW.xz + dirW * m - uBox.xy) * uBox.zw, 0.0).r > m * eUp) hitT = m; else was = m; }
    }
    normal = normalize((viewMatrix * vec4(0.0, 1.0, 0.0, 0.0)).xyz); diffuseColor.rgb = vec3(0.1);
    if (hitT > 0.0) { diffuseColor.rgb = textureLod(uHue, (vW.xz + dirW * (hitT + 1.0) - uBox.xy) * uBox.zw, 0.0).rgb;
      /*SEASON*/
      diffuseColor.rgb = mix(diffuseColor.rgb, vec3(dot(diffuseColor.rgb, vec3(0.3, 0.59, 0.11))), 0.2) * 0.86 + 0.012; }`, `
    {
      vec2 toW = vW.xz - cameraPosition.xz; float away = max(length(toW), 0.5); vec2 dir = toW / away; float e = max(cameraPosition.y - vW.y, 0.2) / away;
      vec3 sky = min(skyAt(normalize(vec3(dir.x, eUp + 0.02, dir.y))), vec3(1.0)), above = min(skyAt(normalize(vec3(dir.x, 0.7, dir.y))), vec3(1.0)); float day = dot(skyAt(normalize(vec3(dir.x, 0.06, dir.y))), vec3(0.3, 0.59, 0.11)); above = mix(above, vec3(0.56, 0.69, 0.79) * day, 0.75); sky = mix(sky, mix(vec3(0.60, 0.74, 0.83), vec3(0.95, 1.0, 1.02), smoothstep(0.3, 0.02, eUp)) * day, 0.6); // (water greys what it shows)
      // the water's own colour: the same hard bands as all the rest, deep, shallow, light, foam; they travel with the wind
      float dark = 1.0 - smoothstep(0.1, 0.42, day); vec3 bd[4]; bd[0] = water(0.0, 0.3, 0.6, 2.0, vec3(0.8, 1.05, 1.15), 0.35 + 0.4 * uDull); bd[1] = water(0.5, 0.3, 0.6, 2.0, vec3(0.8, 1.05, 1.15), 0.35 + 0.4 * uDull); bd[2] = water(0.9, 0.3, 0.6, 2.0, vec3(0.8, 1.05, 1.15), 0.3 + 0.4 * uDull); bd[3] = uFoam; // (its stain: slate)
      for (int n = 0; n < 4; n++) bd[n] = pow(bd[n], vec3(0.4545)) * (0.17 + 0.93 * day) + vec3(0.012, 0.035, 0.085) * dark; // (this runs after the colour is made ready for the screen)
      float shore = min(vE.x, vE.y), chop = 0.6 * facets(vW.xz * vec2(0.2, 0.085) + vec2(uT * 0.22, uT * 0.05)) + 0.4 * facets(vW.xz * vec2(0.52, 0.2) + vec2(uT * 0.4, uT * 0.1) + 7.0), in2 = shore + (chop - 0.5) * 5.0;
      vec3 own = in2 < 2.2 ? bd[2] : in2 < 7.0 ? bd[1] : chop > 0.66 ? mix(bd[0], bd[1], 0.45) : bd[0];
      vec3 deep = own, img = hitT > 0.0 ? mix(gl_FragColor.rgb, gl_FragColor.rgb * vec3(0.7, 0.95, 1.4) + vec3(0.01, 0.024, 0.06), dark) : sky * 0.92;
      vec3 hazeC = skyAt(normalize(vec3(dir.x, 0.012, dir.y)));
      #ifdef USE_FOG
        if (hitT > 0.0) img = mix(img, hazeC, smoothstep(fogNear, fogFar, vFogDepth + hitT) * mix(0.55, 1.0, mist));
      #endif
      float see = away * (0.75 + 0.5 * nDash), k = see < 13.0 ? 0.22 : see < 34.0 ? 0.52 : 0.93;
      if (ruffle > 0.5) { // where the wind lies on it: no mirror, its own bands, the sky's sheen on the backs of the ripples
        float c = away < 90.0 ? facets(vW.xz * vec2(0.42, 0.16) + vec2(uT * 0.5, uT * 0.12)) : facets(vec2(atan(dir.x, dir.y) * 40.0, log(away) * 26.0 + uT * 0.2));
        img = in2 < 7.0 && c < 0.6 ? own : c > 0.66 ? mix(bd[1], sky, 0.42) : c > 0.4 ? mix(bd[0], bd[1], 0.6) : bd[0]; k = 1.0;
        if (wind > 0.45 && away < 500.0 && facets(vW.xz * vec2(0.3, 0.1) + vec2(uT * 0.8, 0.0)) > 1.02 - 0.1 * wind) img = bd[3]; }
      if (away < 260.0 && shore < 0.22 + 0.5 * step(0.55, facets(vW.xz * 0.5 + uT * 0.25)) + 0.3 * wind) { img = bd[3]; k = away < 90.0 ? 0.9 : 0.6; } // (a thin lap of foam along the stones)
      gl_FragColor.rgb = mix(deep, img, k);
      if (hitT > 0.0 && hitT < 5.0 && away > 70.0) gl_FragColor.rgb = mix(gl_FragColor.rgb, vec3(0.84, 0.87, 0.85) * (0.15 + 0.85 * day), 0.5); // (the pale line at the foot of the far wood)
      if (glint > 0.02 && hitT < 0.0) {
        vec2 sd = normalize(sunDir.xz); float az = atan(dir.x * sd.y - dir.y * sd.x, dot(dir, sd)), high = smoothstep(0.1, 0.75, sunDir.y), wide = mix(0.045, 0.11, high) * (0.7 + 2.6 * min(e, 0.5)) * (1.0 + 0.8 * ruffle), g = 1.0 - abs(az) / wide - high * abs(e - 0.35) * 1.5;
        if (g > -0.35) { float f = facets(vec2(az * 70.0, log(away) * 17.0 + uT * 0.1)), on = g * 0.75 + (f - 0.5) * 1.2; vec3 tone = mix(glow, disc, mix(0.45, 0.6, moon)) * mix(1.0, 0.75, moon); if (on > 0.12) gl_FragColor.rgb = mix(gl_FragColor.rgb, tone, glint * (on > 0.42 ? 0.85 : 0.42) * (1.0 - 0.45 * high) * mix(1.0, smoothstep(30.0, 110.0, away), high)); }
      }
      if (dark > 0.05) for (int n = 0; n < 6; n++) { // the lights along the shore, each drawn out towards you in broken level dashes
        vec4 L = uLamp[n]; if (L.w <= 0.0) continue; vec2 to = L.xy - cameraPosition.xz; float D = length(to), left = D - away; if (left < 0.5) continue;
        float az = (dir.x * to.y - dir.y * to.x) / D, tall = log2(max(L.z / left, 1e-4) / e), len = 1.0 - abs(tall) / 2.6, wide = (0.0035 + 0.45 / D) * (0.7 + 0.9 * len) * (1.0 + 0.7 * ruffle);
        if (len > 0.0 && abs(az) < wide) { float f = facets(vec2(dir.x * 26.0, log(away) * 34.0 + uT * 0.35)); if (f + 0.45 * len - 0.4 * abs(az) / wide > 0.52) gl_FragColor.rgb = mix(gl_FragColor.rgb, len > 0.62 ? vec3(1.0, 0.9, 0.62) : vec3(0.95, 0.7, 0.36), L.w * dark * (len > 0.3 ? 0.9 : 0.5)); } }
      #ifdef USE_FOG
        gl_FragColor.rgb = mix(gl_FragColor.rgb, hazeC, smoothstep(fogNear, fogFar, vFogDepth) * mix(0.45, 1.0, mist));
      #endif
    }`]);
  lake.defines = { ...lake.defines, LAKE_STEPS: 34, LAKE_GROW: '1.16' };
  // The river at a bridge's pier (bridge.js). aR: m across from the pier's middle, m down from its nose, half its width, its length.
  // Only what the pier does to the water is drawn; the river shows everywhere else.
  const pier = make('surf-pier', { side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 }, 'attribute vec4 aR; varying vec4 vR;\n', 'vR = aR;', [`${COMMON}\nvarying vec4 vR;\n`, `
    float x = vR.x, v = vR.y, hw = vR.z, t = v - vR.w, away = length(vViewPosition), n = facets(vec2(x * 1.3 + 9.0, v * 0.55 - uT * 1.25)), m = facets(vec2(x * 2.6, v * 1.1 - uT * 1.25));
    float sway = t > 0.0 ? sin(uT * 1.8 - t * 0.55) * 0.05 * t : 0.0, ax = abs(x - sway), nose = length(vec2(x, min(0.0, v - hw)));
    float off = v < hw ? nose - hw : ax - hw; // (m from the stone)
    float line = hw + 0.22 + 0.05 * max(v, 0.0) + 0.05 * max(t, 0.0), wide = 0.13 * (1.0 - smoothstep(0.0, 11.0, t)) * (0.35 + 1.3 * n) * (1.0 - smoothstep(70.0, 130.0, away));
    vec3 c; bool on = false;
    if (t > 0.0 && ax < (hw + 0.25) * (1.0 - t / 13.0) - 0.25 * (n - 0.5)) { c = n > 0.66 ? mix(uDeep, uShallow, 0.4) : uDeep * 0.82; on = true; }
    if (v > hw * 0.6 && abs(ax - line) < wide && n > 0.36) { c = m > 0.6 && t < 5.0 ? uFoam : uLight; on = true; }
    if (v < 3.4 && off < 0.1 + 0.42 * (1.0 - smoothstep(-0.5, 3.4, v)) * (0.45 + 1.1 * m)) { c = uFoam; on = true; }
    if (!on) discard;
    diffuseColor.rgb = c; normal = normalize((viewMatrix * vec4(0.0, 1.0, 0.0, 0.0)).xyz);`]);
  return { wave, sheet, sea, river, canal, pier, lake, lakeMap, archAt, all: [wave, sheet, sea, river, canal, pier, lake], tick: (t) => { U.uT.value = t % 3575; } }; // (a whole number of waves)
}

// Facets for samples i0 … i1. on(i): drawn over i … i+1; at(i, d): the point d m out from the water's edge (d < 0: on the
// sand, on its surface); strength(i, w), phase(i): the waves; far(i): m out to the shallows' end; extra: flat facets { pos, rgb }.
export function surfGeometry({ i0, i1, DS, on, at, strength, phase, far, rnd, extra, up = [6, 4.5, 3, 1.8, 0.8, 0, -1.2] }) {
  const W = { p: [], w: [], a: [] }, K = { p: [], k: [], g: [], c: [] };
  const row = (i) => ({ i, f: phase(i), g: [0, 1, 2].map((w) => strength(i, w)), mid: at(i, 0.6 + RUN / 2), up: up.map((d) => at(i, -d)), sea: [-1.6, 0.35, 0.7, 1.35].map((t) => at(i, t < 0 ? t : t * far(i))) });
  let A = null;
  for (let i = i0; i < i1; i++) {
    if (!on(i)) { A = null; continue; }
    A ??= row(i); const B = row(i + 1);
    for (let w = 0; w < WAVES; w++) {
      if (A.g[w] <= 0 && B.g[w] <= 0) continue;
      const v = (R, n, r) => { W.p.push(...R.mid); W.w.push(n, R.f + w / WAVES, R.g[w], r); W.a.push(R.i * DS); };
      for (let n = 0; n < N - 1; n++) { v(A, n + 1, 0); v(B, n + 1, 0); v(A, n, 0); v(B, n + 1, 0); v(B, n, 0); v(A, n, 0); }
      if (A.g[w] > 0.35) for (let q = 0; q < 4; q++) { const r = rnd(i, w * 4 + q); for (let e = 1; e <= 3; e++) v(A, -e, r); }
    }
    const k = (R, p, kind, m) => { K.p.push(...p); K.k.push(kind, m, R.f, R.i * DS); K.g.push(...R.g); K.c.push(1, 1, 1); };
    const quad = (kind, key, m, n) => { const a = A[key], b = B[key]; k(A, a[n], kind, m[n]); k(B, b[n], kind, m[n]); k(B, b[n + 1], kind, m[n + 1]); k(A, a[n], kind, m[n]); k(B, b[n + 1], kind, m[n + 1]); k(A, a[n + 1], kind, m[n + 1]); };
    for (let n = 0; n < 3; n++) quad(1, 'sea', [-0.05, 0.35, 0.7, 1.35], n);
    for (let n = 0; n < up.length - 1; n++) quad(2, 'up', up, n);
    A = B;
  }
  const geo = geometryOf;
  // (in drawing order: shallows, then the flat facets seen in them, then the swash)
  const n = extra.pos.length / 3, sheet = geo([['position', [...extra.pos, ...K.p], 3], ['color', [...extra.rgb, ...K.c], 3], ['aK', [...Array(n * 4).fill(0), ...K.k], 4], ['aG', [...Array(n * 3).fill(0), ...K.g], 3]]);
  const still = [], rest = [], sw = K.k; for (let v = 0; v < sw.length / 4; v++) (sw[v * 4] === 1 ? still : rest).push(n + v);
  sheet.setIndex([...still, ...Array.from({ length: n }, (_, v) => v), ...rest]);
  return { sheet, wave: W.p.length ? geo([['position', W.p, 3], ['color', Array(W.p.length).fill(1), 3], ['aW', W.w, 4], ['aA', W.a, 1]]) : null };
}

const geometryOf = (o) => { const g = new THREE.BufferGeometry(); for (const [name, arr, size] of o) g.setAttribute(name, new THREE.Float32BufferAttribute(arr, size)); const n = new Float32Array(o[0][1].length); for (let q = 1; q < n.length; q += 3) n[q] = 1; g.setAttribute('normal', new THREE.BufferAttribute(n, 3)); return g; };
export const riverGeometry = (p, w) => geometryOf([['position', p, 3], ['color', Array(p.length).fill(1), 3], ['aR', w, 4]]);

// The lapping edge over samples i0 … i1 of one side: edge(i) → { o, wall } (m out to the water, and is it a wall?) or null.
export function lapGeometry({ i0, i1, DS, side, edge, at, out = { p: [], k: [], g: [] } }) {
  const D = [0, 3, 13];
  let A = edge(i0);
  for (let i = i0; i < i1; i++) {
    const B = edge(i + 1);
    if (A && B && Math.abs(A.o - B.o) < 7) {
      const v = (j, E, n) => { const d = D[n] * (E.wall ? 0.6 : 1); out.p.push(...at(j, E.o + d)); out.k.push(3, d, 0, j * DS + (side > 0 ? 0 : 400)); out.g.push(E.wall ? 1.2 : 0.7, 0, E.clear ? 1 : 0); };
      for (let n = 0; n < D.length - 1; n++) { const f = [[i, A, n], [i + 1, B, n], [i + 1, B, n + 1], [i, A, n], [i + 1, B, n + 1], [i, A, n + 1]]; for (const q of side > 0 ? f : f.reverse()) v(...q); }
    }
    A = B;
  }
  return out;
}
export const lapMesh = ({ p, k, g }) => geometryOf([['position', p, 3], ['color', Array(p.length).fill(1), 3], ['aK', k, 4], ['aG', g, 3]]);
