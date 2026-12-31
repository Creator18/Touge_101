// The garage's wheel and tyre shapes, for any car's own wheel models (item 171, design/cars/171-wheels-and-tyres.md).
//   rimSize    inches more or less across the rim. The tyre stays as tall as it was, so its side gets thinner or taller (plus sizing)
//   tyreWidth  mm wider or narrower, rim and tyre together: four tenths of it outward, the rest in under the arch
//   tyreWall   'black' | 'line' (3/8 inch, white) | 'white' (1 inch) | 'wide' (2 1/2 inches)
// Looks only: the driving figures come from specs.js.
import * as THREE from 'three';

export const TYRE_WALLS = [['black', 'Black'], ['line', 'White line'], ['white', 'White wall'], ['wide', 'Wide white wall']];
const LEAST = 0.022, OUT = 0.4; // m of tyre side always left; the share of extra width that goes outward
const clamp = (x, a, b) => Math.min(b, Math.max(a, x));

// Once for each wheel: its model as it came. mount: { wheel, stock, radius } (cars.js); R: the tyre's radius.
// out: the share of extra width that goes outward (a car whose tyres already fill its arches: none).
export const OUT_OF = { 'ford-mustang-67': 0, 'porsche-911-rwb': 0 };
export function rememberWheel(mount, R, out = OUT) {
  const { wheel: w, stock } = mount, side = Math.sign(w.position.x) || 1, keep = (m) => { m.geometry = m.geometry.clone(); const g = m.geometry; return { m, p: g.attributes.position.array.slice(), n: g.attributes.normal.array.slice() }; };
  const tyre = keep(w), p = tyre.p, ix = w.geometry.index?.array; let lo = Infinity, hi = -Infinity; const each = (k) => { lo = Math.min(lo, p[k * 3]); hi = Math.max(hi, p[k * 3]); }; if (ix) for (const k of ix) each(k); else for (let k = 0; k < p.length / 3; k++) each(k);
  return { side, R, out, r0: mount.radius + 0.003, mid: (lo + hi) / 2, wide: hi - lo, face: mount.custom.position.x, tyre, rim: stock && keep(stock), key: '' };
}

// Where the white starts and ends on a tyre's side h m tall, m out from the rim; null: none.
export function wallBand(kind, h) {
  if (kind === 'wide') return [0.07 * h, Math.min(0.72 * h, 0.07 * h + 0.064)];
  if (kind === 'white') { const t = Math.min(0.0254, 0.46 * h); return [0.5 * h - 0.55 * t, 0.5 * h + 0.45 * t]; }
  if (kind === 'line') { const t = Math.min(0.0095, 0.2 * h); return [0.48 * h - t / 2, 0.48 * h + t / 2]; }
  return null;
}

// Shapes the wheel for a config. Returns true if its geometry changed; mount.radius is then the new rim's.
export function shapeWheel(mount, base, c) {
  const key = `${c.rimSize || 0}|${c.tyreWidth || 0}|${c.tyreWall || 'black'}`; if (base.key === key) return false; base.key = key;
  const { side, R, r0, mid, wide } = base, most = Math.max(r0, R - LEAST), r1 = clamp(r0 + 0.0127 * (c.rimSize || 0), 0.62 * r0, most), dw = Math.max(-0.45 * wide, (c.tyreWidth || 0) / 1000), kx = (wide + dw) / wide, shift = side * dw * (base.out - 0.5), kr = r1 / r0, kt = (R - r1) / Math.max(1e-4, R - r0);
  const X = (x) => mid + (x - mid) * kx + shift, band = wallBand(c.tyreWall, R - r1);
  for (const part of [base.tyre, base.rim]) {
    if (!part) continue; const g = part.m.geometry, P = g.attributes.position, N = g.attributes.normal, n = P.count, W = g.attributes.wall ?? new THREE.BufferAttribute(new Float32Array(n), 1);
    for (let k = 0; k < n; k++) {
      const x = part.p[k * 3], y = part.p[k * 3 + 1], z = part.p[k * 3 + 2], r = Math.hypot(y, z), q = r <= r0 ? kr : (r1 + (r - r0) * kt) / r; P.setXYZ(k, X(x), y * q, z * q);
      const s = r <= r0 ? kr : kt, a = part.n[k * 3] / kx, b = part.n[k * 3 + 1] / s, d = part.n[k * 3 + 2] / s, l = Math.hypot(a, b, d) || 1; N.setXYZ(k, a / l, b / l, d / l);
      // (how far up the tyre's outer side: 0 … 1 is the white; on the inner side it counts on past the tread, so nothing there is)
      const h = (r - r0) * kt; W.setX(k, part === base.tyre && band ? ((side * (x - mid) >= 0 ? h : 2 * (R - r1) - h) - band[0]) / (band[1] - band[0]) : -9);
    }
    P.needsUpdate = N.needsUpdate = W.needsUpdate = true; g.setAttribute('wall', W); g.computeBoundingSphere(); g.computeBoundingBox(); g.userData.shape = key;
  }
  mount.radius = r1 - 0.003; mount.custom.position.x = X(base.face); mount.custom.scale.z = kx; return true;
}

// The white in the wheel material itself: nothing laid on top, so nothing to flicker.
export function addWhiteWall(mat) {
  const prev = mat.onBeforeCompile, key = mat.customProgramCacheKey;
  mat.onBeforeCompile = function (s, r) {
    prev?.call(mat, s, r);
    s.vertexShader = 'attribute float wall; varying float vWall;\n' + s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n vWall = wall;');
    s.fragmentShader = 'varying float vWall;\n' + s.fragmentShader.replace('#include <color_fragment>', `#include <color_fragment>
      { float e = max(fwidth(vWall), 1e-4); diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.86, 0.84, 0.78), smoothstep(-e, 0.0, vWall) * (1.0 - smoothstep(1.0, 1.0 + e, vWall))); }`);
  };
  mat.customProgramCacheKey = () => (key ? key.call(mat) : '') + '|wall';
}
