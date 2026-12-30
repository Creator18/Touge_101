import * as THREE from 'three';

// What fills a car's empty shell. The converted models are skins: no floor, no wheel wells, nothing behind a grille, so through any
// opening one looked into the shell or out at the other side. coreOf() makes a dark solid inside: everything the skin closes in, on a
// grid of CELL, kept a cell away from the skin and clear of the wheels (steering and bump too). It never reaches the skin, so the
// car's shape is as it was.
//   const pos = coreOf(geometries, wheels)      body and wheels as non-indexed geometry in the car's frame (z forward, y up);
//                                               wheels: [{ hub: Vector3, radius, width, front }]  → [x, y, z, …] triangles facing out
const CELL = 0.07;

export function coreOf(body, wheelGeos, wheels) {
  const box = new THREE.Box3(); for (const g of body) { g.computeBoundingBox(); box.union(g.boundingBox); }
  const o = box.min.clone().subScalar(CELL * 1.5), n = ['x', 'y', 'z'].map((k) => Math.ceil((box.max[k] - box.min[k]) / CELL) + 3), [nx, ny, nz] = n, at = (i, j, k) => (i * ny + j) * nz + k, skin = new Uint8Array(nx * ny * nz), wheel = new Uint8Array(skin.length);
  // The skin's cells: points over each triangle, closer than half a cell.
  const mark = (g, V) => { const p = g.attributes.position.array; for (let t = 0; t + 8 < p.length; t += 9) { const e = Math.hypot(p[t + 3] - p[t], p[t + 4] - p[t + 1], p[t + 5] - p[t + 2]), f = Math.hypot(p[t + 6] - p[t], p[t + 7] - p[t + 1], p[t + 8] - p[t + 2]), q = Math.hypot(p[t + 6] - p[t + 3], p[t + 7] - p[t + 4], p[t + 8] - p[t + 5]), m = Math.max(1, Math.ceil(Math.max(e, f, q) / (CELL * 0.45)));
    for (let a = 0; a <= m; a++) for (let b = 0; a + b <= m; b++) { const u = a / m, v = b / m, w = 1 - u - v, c = [0, 1, 2].map((k) => Math.floor((p[t + k] * w + p[t + 3 + k] * u + p[t + 6 + k] * v - o.getComponent(k)) / CELL)); if (c.every((x, k) => x >= 0 && x < n[k])) V[at(...c)] = 1; } } };
  for (const g of body) mark(g, skin); for (const g of wheelGeos) mark(g, wheel);
  // Inside: skin (or a wheel) to the left and right, before and behind, and skin above.
  const inside = new Uint8Array(skin.length), seen = new Uint8Array(skin.length), run = (len, idx, bit, both) => { let on = false; for (let q = 0; q < len; q++) { const c = idx(q); if (on) seen[c] |= bit; if (skin[c] || (both && wheel[c])) on = true; } };
  for (let j = 0; j < ny; j++) for (let k = 0; k < nz; k++) { run(nx, (q) => at(q, j, k), 1, true); run(nx, (q) => at(nx - 1 - q, j, k), 2, true); }
  for (let i = 0; i < nx; i++) for (let j = 0; j < ny; j++) { run(nz, (q) => at(i, j, q), 4, true); run(nz, (q) => at(i, j, nz - 1 - q), 8, true); }
  for (let i = 0; i < nx; i++) for (let k = 0; k < nz; k++) run(ny, (q) => at(i, ny - 1 - q, k), 16, false);
  const near = (i, j, k) => { for (let a = -1; a <= 1; a++) for (let b = -1; b <= 1; b++) for (let c = -1; c <= 1; c++) if (skin[at(i + a, j + b, k + c)]) return true; return false; };
  for (let i = 1; i < nx - 1; i++) for (let j = 1; j < ny - 1; j++) for (let k = 1; k < nz - 1; k++) {
    if (seen[at(i, j, k)] !== 31 || near(i, j, k)) continue; const x = o.x + (i + 0.5) * CELL, y = o.y + (j + 0.5) * CELL, z = o.z + (k + 0.5) * CELL;
    if (wheels.some((w) => { const s = Math.sign(w.hub.x) || 1, h = CELL / 2, inner = Math.abs(w.hub.x) - w.width / 2 - 0.04 - (w.front ? w.radius * 0.45 : 0); return x * s + h > inner && Math.hypot(Math.max(0, Math.abs(z - w.hub.z) - h), Math.max(0, Math.abs(y - w.hub.y) - h)) < w.radius * 1.1 + 0.05; })) continue; inside[at(i, j, k)] = 1;
  }
  // Its faces, those side by side in one plane drawn as one.
  const pos = []; for (let ax = 0; ax < 3; ax++) { const u = (ax + 1) % 3, v = (ax + 2) % 3, cell = (a, b, c) => { const q = [0, 0, 0]; q[ax] = a; q[u] = b; q[v] = c; return a >= 0 && a < n[ax] ? inside[at(...q)] : 0; };
    for (let a = 0; a <= n[ax]; a++) for (const dir of [1, -1]) { const M = new Uint8Array(n[u] * n[v]); for (let b = 0; b < n[u]; b++) for (let c = 0; c < n[v]; c++) M[b * n[v] + c] = dir > 0 ? cell(a - 1, b, c) && !cell(a, b, c) : cell(a, b, c) && !cell(a - 1, b, c);
      for (let b = 0; b < n[u]; b++) for (let c = 0; c < n[v]; c++) { if (!M[b * n[v] + c]) continue; let l = 1, h = 1; while (c + l < n[v] && M[b * n[v] + c + l]) l++; grow: while (b + h < n[u]) { for (let q = 0; q < l; q++) if (!M[(b + h) * n[v] + c + q]) break grow; h++; } for (let y = 0; y < h; y++) for (let q = 0; q < l; q++) M[(b + y) * n[v] + c + q] = 0;
        const P = (p, q) => { const r = [0, 0, 0]; r[ax] = a; r[u] = p; r[v] = q; return r.map((e, k) => o.getComponent(k) + e * CELL); }, A = P(b, c), B = P(b + h, c), C = P(b + h, c + l), D = P(b, c + l); if (dir > 0) pos.push(...A, ...B, ...C, ...A, ...C, ...D); else pos.push(...A, ...C, ...B, ...A, ...D, ...C); } } }
  return pos;
}
