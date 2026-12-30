import * as THREE from 'three';
import { SKY } from './sky.js';

// One water for the whole world (design/zones/water.md; from the owner's brief for cel-shaded water): opaque, in hard bands
// deep → shallow → light → flat white foam, inked under the white, its noise cut in straight facets and always travelling the
// way the water does. Sea, breakers, rivers, canals, harbours, lakes (surf.js), waterfalls (waterfall.js) and flooded fields
// (paddies.js) all lay it with water() and add only what is their own: a stain, a current, a mirror.
//
//   Object.assign(shader.uniforms, WATER)   uT is the caller's own clock    `${WATER_GLSL}` declares them all
//   water(n, a, b, foam, stain, how)   n: noise 0 … 1; under a deep, under b shallow, then light, over foam white (2: none);
//                                      stain: what the water has in it (a tint of its brightness), how: 0 … 1 how far it takes

const C = (r, g, b) => ({ value: new THREE.Color().setRGB(r, g, b, THREE.SRGBColorSpace) });
export const WATER = { uDeep: C(0.12, 0.38, 0.6), uShallow: C(0.2, 0.6, 0.76), uLight: C(0.42, 0.78, 0.82), uFoam: C(0.96, 0.99, 1), uSheen: C(0.78, 0.93, 1), uDull: SKY.dull };

export const WATER_GLSL = /* glsl */ `
  uniform float uT, uDull; uniform vec3 uDeep, uShallow, uLight, uFoam, uSheen;
  float corner(vec2 p) { p = mod(p, 289.0); float h = fract(sin(dot(p, vec2(12.9898, 78.233))) * 43758.5453); return 0.5 + 0.5 * sin(6.2832 * h + uT * (0.35 + 0.4 * h)); }
  float facets(vec2 p) { // 0 … 1, flat triangles between the corners of a lattice
    p += (p.x + p.y) * 0.366; vec2 i = floor(p), f = p - i;
    return f.x > f.y ? corner(i) * (1.0 - f.x) + corner(i + vec2(1.0, 0.0)) * (f.x - f.y) + corner(i + 1.0) * f.y : corner(i) * (1.0 - f.y) + corner(i + vec2(0.0, 1.0)) * (f.y - f.x) + corner(i + 1.0) * f.x;
  }
  vec3 water(float n, float a, float b, float foam, vec3 stain, float how) {
    if (n > foam) return uFoam;
    vec3 c = n < a ? uDeep : n < b ? uShallow : uLight; c = mix(c, dot(c, vec3(0.3, 0.59, 0.11)) * stain, how);
    return n > foam - 0.045 ? c * 0.55 : c;
  }`;
