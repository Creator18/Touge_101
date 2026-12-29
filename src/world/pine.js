import * as THREE from 'three';
import { crownFacets } from './mountain.js';

// Trees written straight into one list of facets { pos, rgb } (for farMat): any crown made of crownFacets, and a red pine
// bent by the wind. For the wood of the headland and of the shore.
//   const wood = planter({ hash, ch, rise, name });   wood.pine(x, y, z, H, key);   wood.place(shape, x, y, z, rx, ry, colour, shade, autumn)
// rise(z)(y0, dy): the height to give so that lift() draws a thing dy tall.

const mix = (a, b, t) => a + (b - a) * t;
const PINE = [0x375c51, 0x32564b, 0x3d6457], BARK = 0x6b4a3a; // (blue enough to stay green in autumn: SEASON_FRAG)
let pads = null;
export function planter({ hash, ch, rise, name }) {
  if (!pads) {
    let seed = 41;
    const R = () => { const v = Math.sin(seed++ * 63.1) * 43758.5453; return v - Math.floor(v); };
    pads = Array.from({ length: 5 }, () => crownFacets(R, 6, [[0.6, -0.26, 0.6], [1, 0, 0.98]], 0.42, 0.36, false));
  }
  const pos = [], rgb = [], C = new THREE.Color();
  const place = (shape, x, y, z, rx, ry, col, shade, mh) => {
    const at = rise(z);
    for (const { v, s } of shape) {
      for (let k = 0; k < 9; k += 3) pos.push(x + v[k] * rx, at(y, v[k + 1] * ry), z + v[k + 2] * rx);
      const q = s * shade; let r = col.r * q; const g = col.g * q, b = col.b * q;
      if (mh >= 0) { let e = r * 37 + b * 11 - mh; e -= Math.round(e); r -= e / 37; if (r < 0) r += 1 / 37; } // (one autumn colour to a tree: mountain.js)
      rgb.push(r, g, b, r, g, b, r, g, b);
    }
  };
  const limb = (a, b, ra, rb, col) => { // a bent trunk's piece: three sides
    for (let s = 0; s < 3; s++) { const u = s * 2.094, v = u + 2.094, q = [[a, u, ra], [a, v, ra], [b, v, rb], [b, u, rb]].map(([p, g, r]) => [p[0] + Math.cos(g) * r, p[1], p[2] + Math.sin(g) * r]); for (const t of [[0, 2, 1], [0, 3, 2]]) for (const e of t) { pos.push(...q[e]); rgb.push(col.r, col.g, col.b); } }
  };
  const pine = (x, y, z, H, key) => { // red pine: a trunk bent back from the wind, flat pads of needles
    const h = (q) => hash(ch(name), key, q), la = -0.25 - 0.4 * h(0), lz = (h(1) - 0.5) * 0.7, at = rise(z), K = [[0, -0.6, 0], [la * 0.3 * H, H * 0.45, lz * 0.5 * H], [la * H, H * 0.92, lz * 0.8 * H]].map(([a, b, c]) => [x + a, at(y, b), z + c]);
    C.set(BARK); limb(K[0], K[1], 0.05 * H, 0.036 * H, C); limb(K[1], K[2], 0.036 * H, 0.015 * H, C);
    for (let q = 0; q < 4; q++) { const t = 0.42 + 0.19 * q, a = h(4 + q) * 6.28, r = H * (0.34 - 0.05 * q) * (0.8 + 0.4 * h(9 + q)), s = q === 3 ? 0 : 0.2 * H, m = t < 0.5 ? K[1] : [mix(K[1][0], K[2][0], (t - 0.45) / 0.5), mix(K[1][1], K[2][1], (t - 0.45) / 0.5), mix(K[1][2], K[2][2], (t - 0.45) / 0.5)]; C.set(PINE[Math.floor(h(14 + q) * 3)]); place(pads[Math.floor(h(18 + q) * 5)], m[0] + Math.cos(a) * s, m[1], m[2] + Math.sin(a) * s, r, r * 0.9, C, 1, -1); }
  };
  return { pos, rgb, place, pine };
}
