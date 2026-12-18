import * as THREE from 'three';

// The car's shape as the air sees it, measured from the model itself (car space, +z
// forward, +y up): the frontal area (silhouette seen from ahead) and the side area
// (seen side-on), plus where the side area's centre sits (z), which is where a side
// wind or a slide pushes. Rasterised on a 1 cm (front) / 2 cm (side) grid.
//
//   measureShape(car) → { front, side, sideZ, width, height, length, bodyLen, nose, tail }
//
// Wheels count (the air hits the tyres too); light beams, halos and other additive
// glows do not. Cached on car.userData until the body geometry changes.

const FRONT_CELL = 0.01, SIDE_CELL = 0.02;

function raster(tris, cell) {
  // tris: flat [x0,y0,x1,y1,x2,y2,...] in the plane; returns { area, cx, cy, grid }
  let minX = Infinity, minY = Infinity, maxX = -Infinity, maxY = -Infinity;
  for (let i = 0; i < tris.length; i += 2) {
    minX = Math.min(minX, tris[i]); maxX = Math.max(maxX, tris[i]);
    minY = Math.min(minY, tris[i + 1]); maxY = Math.max(maxY, tris[i + 1]);
  }
  if (!isFinite(minX)) return { area: 0, cx: 0, cy: 0, w: 0, h: 0 };
  const W = Math.ceil((maxX - minX) / cell) + 1, Hh = Math.ceil((maxY - minY) / cell) + 1;
  const grid = new Uint8Array(W * Hh);
  for (let i = 0; i < tris.length; i += 6) {
    const x0 = (tris[i] - minX) / cell, y0 = (tris[i + 1] - minY) / cell;
    const x1 = (tris[i + 2] - minX) / cell, y1 = (tris[i + 3] - minY) / cell;
    const x2 = (tris[i + 4] - minX) / cell, y2 = (tris[i + 5] - minY) / cell;
    const d = (x1 - x0) * (y2 - y0) - (x2 - x0) * (y1 - y0);
    if (Math.abs(d) < 1e-9) continue; // edge-on: no area
    const s = Math.sign(d);
    const gx0 = Math.max(0, Math.floor(Math.min(x0, x1, x2))), gx1 = Math.min(W - 1, Math.ceil(Math.max(x0, x1, x2)));
    const gy0 = Math.max(0, Math.floor(Math.min(y0, y1, y2))), gy1 = Math.min(Hh - 1, Math.ceil(Math.max(y0, y1, y2)));
    for (let gy = gy0; gy <= gy1; gy++) {
      const py = gy + 0.5;
      for (let gx = gx0; gx <= gx1; gx++) {
        const px = gx + 0.5;
        const e0 = s * ((x1 - x0) * (py - y0) - (y1 - y0) * (px - x0));
        const e1 = s * ((x2 - x1) * (py - y1) - (y2 - y1) * (px - x1));
        const e2 = s * ((x0 - x2) * (py - y2) - (y0 - y2) * (px - x2));
        if (e0 >= 0 && e1 >= 0 && e2 >= 0) grid[gy * W + gx] = 1;
      }
    }
  }
  // extents from the filled cells (a flat shadow plane, edge-on, adds no area or size)
  let n = 0, sx = 0, sy = 0, lo = [W, Hh], hi = [-1, -1];
  for (let gy = 0; gy < Hh; gy++) for (let gx = 0; gx < W; gx++) if (grid[gy * W + gx]) {
    n++; sx += gx; sy += gy;
    lo[0] = Math.min(lo[0], gx); lo[1] = Math.min(lo[1], gy); hi[0] = Math.max(hi[0], gx); hi[1] = Math.max(hi[1], gy);
  }
  return {
    area: n * cell * cell, cx: n ? minX + (sx / n + 0.5) * cell : 0, cy: n ? minY + (sy / n + 0.5) * cell : 0,
    w: n ? (hi[0] - lo[0] + 1) * cell : 0, h: n ? (hi[1] - lo[1] + 1) * cell : 0, x0: minX + lo[0] * cell, x1: minX + (hi[0] + 1) * cell,
  };
}

export function measureShape(car) {
  // Re-measured when the body or any visible part changes (garage wing, widebody...).
  const t = car.userData?.tuning;
  let key = `${t?.asm?.body?.geometry?.uuid ?? car.uuid}|${t?.bodyworkKey ?? ''}`;
  car.traverse((o) => { if (o.isMesh && o.visible && o.name !== 'headlight-beam') key += '|' + o.geometry.uuid; });
  if (car.userData.aeroShape?.key === key) return car.userData.aeroShape;
  car.updateWorldMatrix(true, true);
  const inv = new THREE.Matrix4().copy(car.matrixWorld).invert(), m = new THREE.Matrix4(), v = new THREE.Vector3();
  const front = [], side = [];
  car.traverse((o) => {
    if (!o.isMesh || !o.geometry?.attributes?.position) return;
    for (let p = o; p && p !== car; p = p.parent) if (!p.visible) return;
    const mats = Array.isArray(o.material) ? o.material : [o.material];
    if (o.name === 'headlight-beam' || mats.every((mt) => !mt || mt.visible === false || mt.blending === THREE.AdditiveBlending || (mt.transparent && mt.opacity < 0.3 && !mt.depthWrite))) return;
    m.multiplyMatrices(inv, o.matrixWorld);
    const g = o.geometry, pos = g.attributes.position, n = g.index ? g.index.count : pos.count;
    for (let i = 0; i < n; i++) {
      v.fromBufferAttribute(pos, g.index ? g.index.getX(i) : i).applyMatrix4(m);
      front.push(v.x, v.y);
      side.push(v.z, v.y);
    }
  });
  const F = raster(front, FRONT_CELL), S = raster(side, SIDE_CELL);
  // The stock body's own length (before bumper stretch, without a wing hanging off the
  // back): what the model is scaled to the real car by.
  let bodyLen = S.w;
  const body = t?.asm?.body, bg = body?.geometry;
  if (bg?.attributes?.position) {
    const a = bg.userData.stockPosition ?? bg.attributes.position.array, bm = new THREE.Matrix4().multiplyMatrices(inv, body.matrixWorld);
    let lo = Infinity, hi = -Infinity;
    for (let i = 0; i < a.length; i += 3) { v.set(a[i], a[i + 1], a[i + 2]).applyMatrix4(bm); if (v.z < lo) lo = v.z; if (v.z > hi) hi = v.z; }
    if (hi > lo) bodyLen = hi - lo;
  }
  const out = { key, front: F.area, side: S.area, sideZ: S.cx, width: F.w, height: F.h, length: S.w, bodyLen, nose: S.x1, tail: S.x0 };
  car.userData.aeroShape = out;
  return out;
}
