// pieces of road lying in the same plane, one on another, in different colours, over metres a … b
export default function fight(a, b, step = 0.17) {
  const c = __dev.course(), bins = new Map(), key = (x, z) => Math.floor(x) + ',' + Math.floor(z), bad = new Map(); let n = 0; c.group.updateMatrixWorld();
  const p0 = c.at(a, 0), p1 = c.at(b, 0), pm = c.at((a + b) / 2, 0), R = (b - a) / 2 + 12;
  c.group.traverse((o) => {
    const G = o.geometry?.attributes; if (!o.isMesh || o.isInstancedMesh || !G.color || G.uv || G.anchor || o.material.side === 2) return; const P = G.position.array, D = G.color.data, C = D ? Float32Array.from(D.array, (v) => v / 65535) : G.color.array, sz = D ? D.stride : G.color.itemSize; // (packed: world.js)
    for (let k = 0; k < P.length; k += 9) {
      if (Math.abs(P[k] - pm.x) > R || Math.abs(P[k + 2] - pm.z) > R) continue; const v = k / 3 * sz;
      const X = [P[k], P[k + 3], P[k + 6]], Z = [P[k + 2], P[k + 5], P[k + 8]]; if (Math.max(...X) - Math.min(...X) > 14 || Math.max(...Z) - Math.min(...Z) > 14) continue;
      for (let x = Math.floor(Math.min(...X)); x <= Math.max(...X); x++) for (let z = Math.floor(Math.min(...Z)); z <= Math.max(...Z); z++) { const q = x + ',' + z; let l = bins.get(q); if (!l) bins.set(q, l = []); l.push([P, k, [C[v], C[v + 1], C[v + 2]]]); }
    }
  });
  for (let m = a; m < b; m += step) for (let off = -4.4; off <= 4.4; off += 0.11) {
    const i = Math.floor(m / 2) * 2, u = (m - i) / 2, A = c.at(i, 0), B = c.at(i + 2, 0), h = A.heading, x = A.x + (B.x - A.x) * u + Math.cos(h) * off, z = A.z + (B.z - A.z) * u - Math.sin(h) * off; const gy = c.ground(x, z).y; n++; // (gy: the road there; a tree's crown over it is no matter)
    const H = []; for (const [P, k, col] of bins.get(key(x, z)) ?? []) {
      const ax = P[k], az = P[k + 2], bx = P[k + 3], bz = P[k + 5], cx = P[k + 6], cz = P[k + 8], d = (bz - cz) * (ax - cx) + (cx - bx) * (az - cz); if (Math.abs(d) < 1e-9) continue;
      const s = ((bz - cz) * (x - cx) + (cx - bx) * (z - cz)) / d, t = ((cz - az) * (x - cx) + (ax - cx) * (z - cz)) / d; if (s < 1e-4 || t < 1e-4 || s + t > 0.9999) continue;
      const y = s * P[k + 1] + t * P[k + 4] + (1 - s - t) * P[k + 7]; if (Math.abs(y - gy) > 0.2) continue;
      H.push([s * P[k + 1] + t * P[k + 4] + (1 - s - t) * P[k + 7], col]);
    }
    H.sort((p, q) => q[0] - p[0]); const T = H[0]; if (!T) continue; // (only what is seen: the top one)
    for (const q of H.slice(1)) if (T[0] - q[0] < 0.0012 && Math.max(...q[1].map((v, j) => Math.abs(v - T[1][j]))) > 0.03) { const w = `${Math.round(m)} ${off.toFixed(1)} ${T[1].map((v) => v.toFixed(2))}|${q[1].map((v) => v.toFixed(2))}`; bad.set(w, (bad.get(w) ?? 0) + 1); }
  }
  return { n, bad: bad.size, eg: [...bad.keys()].slice(0, 8), all: [...bad.keys()] };
}
