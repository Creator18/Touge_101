// Walls with a body (design/world/178-walls.md): stones standing out of a wall, each with its own outline, sides and lean.
// The builder's plain wall stays behind them: it is the mortar.
//
//   const M = createMasonry(B);                          B: the Solid the house is built in
//   M.wall(F, L, v0, v1, { hex: [..], cell, cover, out, key, hi })    a face L long, F(u, v, d) → its point, d m out of it
//   M.corner(F, E, l, v0, v1, { hex, key, size })        big blocks round the corner where F begins and E (l long) ends
//   bond: 'brick' | 'ashlar' (wall)                     level courses of one height: bricks long and short by turns, or squared blocks close jointed
//   free: (u0, u1, v0, v1) → false                     (wall) where no stone may lie, besides the holes
//   lite: true                                         (wall, corner, frame) for what stands further off: a stone is its face and its underside
//   M.hole(F, u0, u1, v0, v1)                            a door, a window, its frame: the stones stop there
//   M.frame(F, u, v, a, h, { hex, key })               the dressed stones round an opening, and its hole
//   M.along([{ p, n, h, top }, …])                      a wall that follows the road: p its foot [x, y, z], n [x, z] out of it, top where it ends above (it may lean) → { L, F, hi }
//   M.cap(R, { v, half, h, hex, len, key })              loose slabs on top of such a wall, each its own length and height, half m to each side of R (front: how far on its outer side, if not the same)
//   M.toothed(F, L)                                    F for one short length of a longer wall: no upright joint where the next begins
//   M.done()                                             lays them all (each in the frame it was asked for in)
//
// cell: [length, height] of a middling stone, m. cover: how much of the wall shows its stones, 0 … 1; the rest is pointed
// over, smooth. Every stone comes from `key`, never from a stream of chance: the same wall is the same each time.

const mix = (a, b, t) => a + (b - a) * t, clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
const rnd = (a, b, c = 0) => { const s = Math.sin(a * 12.9898 + b * 78.233 + c * 37.719) * 43758.5453; return s - Math.floor(s); };
const soft = (x, y, k) => { const i = Math.floor(x), j = Math.floor(y), e = (t) => t * t * (3 - 2 * t), u = e(x - i), v = e(y - j); return mix(mix(rnd(i, j, k), rnd(i + 1, j, k), u), mix(rnd(i, j + 1, k), rnd(i + 1, j + 1, k), u), v); };

export const STONES = { on: true, laid: 0, far: 200 }; // (on: false leaves the plain walls, to measure what the stones cost; laid: how many so far; far: m from the camera, at the usual lens, beyond which leaving the stones out changes 0.15 % of the picture at most, faintly: outdoors.js draws them no further)

export function createMasonry(B) {
  let jobs = [], lite = false; const faces = new Map();
  const frameNow = () => ({ F: B.F, anchor: B.anchor, yaw: B.yaw, o: B.o, up: B.up, k: B.k });
  const as = (fr, f) => { const was = frameNow(); Object.assign(B, fr); f(); Object.assign(B, was); };
  const holesOf = (F) => { let h = faces.get(F); if (!h) faces.set(F, h = []); return h; };

  // One stone: outline Q [[u, v] …] on the wall, its face d out, drawn in by e; open: sides left out (the next stone hides them).
  function stone(F, Q, d, e, hex, k, lean, open = null) {
    STONES.laid++; const n = Q.length, cu = Q.reduce((s, p) => s + p[0], 0) / n, cv = Q.reduce((s, p) => s + p[1], 0) / n, ref = F(cu, cv, -3);
    const top = Q.map(([u, v], q) => { const l = Math.hypot(u - cu, v - cv) || 1, x = Math.min(0.45, e / l), p = open?.includes(q) ? 0 : x; return F(mix(u, cu, open ? p : x), mix(v, cv, x), d + lean[0] * (u - cu) + lean[1] * (v - cv)); }), foot = Q.map(([u, v]) => F(u, v, -0.01));
    for (let q = 1; q + 1 < n; q++) B.tri(top[0], top[q], top[q + 1], hex, ref, k);
    if (lite) { B.quad(F(Q[0][0], Q[0][1], -0.01), F(Q[1][0], Q[1][1], -0.01), top[1], top[0], hex, ref, k * 0.74); return; } // (from further off only its face and its shaded underside are seen)
    for (let q = 0; q < n; q++) { if (open?.includes(q) && open.includes((q + 1) % n)) continue; const r = (q + 1) % n, down = Q[q][0] < Q[r][0] && Math.abs(Q[r][1] - Q[q][1]) < Math.abs(Q[r][0] - Q[q][0]); B.quad(foot[q], foot[r], top[r], top[q], hex, ref, k * (down ? 0.74 : 0.9)); } // (its underside is in its own shade)
  }

  function wall(j) {
    const { F, L, v0, v1, hex, cell: [cl, ch], cover, out, key, hi, u0 = 0, gap } = j, holes = holesOf(F), amp = ch * 0.16, line = (c, u) => amp * (Math.sin(u * 1.7 + 6.28 * rnd(key, c, 1)) + 0.6 * Math.sin(u * 3.9 + 6.28 * rnd(key, c, 2)));
    for (let y = v0, c = 0; y < v1 - ch * 0.4 && c < 400; c++) {
      const h = ch * (0.68 + 0.75 * rnd(key, c, 3)), y1 = Math.min(v1, y + h);
      for (let u = u0 - cl * rnd(key, c, 4), s = 0; u < L && s < 400; s++) {
        const r = (q) => rnd(key + c * 7.31, s, q), l = cl * (0.5 + 1.25 * r(5) ** 1.4), a = u, b = u + l; u = b;
        const mu = (a + b) / 2, mv = (y + y1) / 2, low = clamp(1 - (mv - v0) / 1.3), shows = 0.75 * soft(mu / 3.1, mv / 2.2, key + 9) + 0.25 * soft(mu / 1.2, mv / 0.9, key + 11) - 0.22 * low + 0.05 * (r(6) - 0.5); if (shows > cover) continue;
        let p = Math.max(u0, a) + gap, q = Math.min(L, b) - gap, lo = y + gap, up = y1 - gap; if (hi) up = Math.min(up, hi(clamp(mu / L)) - 0.05);
        for (const [x0, x1, z0, z1] of holes) { if (up <= z0 || lo >= z1 || q <= x0 || p >= x1) continue; const cut = [x1 - p, q - x0, z1 - lo, up - z0], m = Math.min(...cut); if (m === cut[0]) p = x1 + gap; else if (m === cut[1]) q = x0 - gap; else if (m === cut[2]) lo = z1 + gap; else up = z0 - gap; } // (cut to fit against a frame)
        if (q - p < 0.1 || up - lo < 0.07 || (j.free && !j.free(p, q, lo, up))) continue;
        const two = up - lo > ch * 0.95 && r(7) < 0.3 ? [[lo, mix(lo, up, 0.35 + 0.3 * r(8))], null] : [[lo, up]]; if (two[1] === null) { two[1] = [two[0][1] + gap, up]; two[0][1] -= gap; } // (two thin ones in place of one)
        for (const [t, [g0, g1]] of two.entries()) {
          const w = (n) => (r(20 + n + t * 9) - 0.5) * Math.min(0.16, 0.34 * (q - p)), free = (x, e) => (x === e ? 0 : 1), f0 = free(p, Math.max(u0, 0) + gap), f1 = free(q, L - gap), Q = [[p + Math.max(0, w(1)) * f0, g0 + line(c, p)], [q - Math.max(0, w(2)) * f1, g0 + line(c, q)], [q - Math.max(0, w(3)) * f1, g1 + line(c + (g1 === up ? 1 : 0), q)], [p + Math.max(0, w(4)) * f0, g1 + line(c + (g1 === up ? 1 : 0), p)]];
          for (const P of Q) P[1] = clamp(P[1], v0 + 0.005, v1 - 0.005); // (the joints wander, the wall's own edges do not)
          const knock = r(30 + t); if (knock < 0.44 && q - p > 0.24) { const x = knock < 0.22 ? 2 : 3, A = Q[x], e = (x === 2 ? -1 : 1) * (0.25 + 0.2 * r(31)) * (q - p), z = (0.3 + 0.3 * r(32)) * (Q[x][1] - Q[x === 2 ? 1 : 0][1]); Q.splice(x, 1, ...(x === 2 ? [[A[0], A[1] - z], [A[0] + e, A[1]]] : [[A[0] + e, A[1]], [A[0], A[1] - z]])); } // (a corner knocked off)
          const tone = 0.95 + 0.13 * (soft(mu / 2.6, mv / 1.7, key + 31) - 0.5) + 0.13 * (r(40 + t) - 0.5), d = out * (0.55 + 0.9 * r(41 + t) ** 1.3); stone(F, Q, d, 0.02 + 0.022 * r(42 + t), hex[Math.floor(r(43 + t) * hex.length)], tone, [(r(44 + t) - 0.5) * 0.09, (r(45 + t) - 0.5) * 0.12]);
        }
      }
      y = y1;
    }
  }

  // Work set level: courses of one height. Brick: a long and a short by turns, each course moved on by half of the two; ashlar: squared blocks, never one joint over another.
  function bonded(j) {
    const { F, L, v0, v1, hex, cell: [cl, ch], cover, out, key, hi, u0 = 0, gap, bond } = j, holes = holesOf(F), brick = bond === 'brick', e = brick ? 0.006 : 0.014;
    for (let y = v0, c = 0; y < v1 - ch * 0.5 && c < 400; c++, y += ch) for (let u = u0 - (brick ? (c & 1 ? 0.75 : 0) * cl : cl * (c & 1 ? 0.5 : 0) + cl * 0.25 * rnd(key, c, 4)), s = 0; u < L && s < 900; s++) {
      const r = (q) => rnd(key + c * 7.31, s, q), a = u, b = u + (brick ? cl * (s & 1 ? 0.5 : 1) : cl * (0.8 + 0.45 * r(5))); u = b; const mu = (a + b) / 2, mv = y + ch / 2; if (0.72 * soft(mu / 2.6, mv / 1.7, key + 9) + 0.28 * soft(mu / 0.9, mv / 0.6, key + 11) + 0.08 * (r(6) - 0.5) > cover) continue;
      let p = Math.max(u0, a) + gap, q = Math.min(L, b) - gap, lo = y + gap, up = Math.min(v1, y + ch) - gap; if (hi) up = Math.min(up, hi(clamp(p / L)) - 0.04, hi(clamp(q / L)) - 0.04);
      for (const [x0, x1, z0, z1] of holes) { if (up <= z0 || lo >= z1 || q <= x0 || p >= x1) continue; const cut = [x1 - p, q - x0, z1 - lo, up - z0], m = Math.min(...cut); if (m === cut[0]) p = x1 + gap; else if (m === cut[1]) q = x0 - gap; else if (m === cut[2]) lo = z1 + gap; else up = z0 - gap; }
      if (q - p < 0.06 || up - lo < 0.045 || (j.free && !j.free(p, q, lo, up))) continue; const tone = 0.96 + 0.1 * (soft(mu / 2.2, mv / 1.3, key + 31) - 0.5) + (brick ? 0.16 : 0.09) * (r(40) - 0.5);
      stone(F, [[p, lo], [q, lo], [q, up], [p, up]], out * (0.6 + 0.8 * r(41)), e, hex[Math.floor(r(43) * hex.length)], tone, [0, 0]);
    }
  }

  // Each block turns the corner in one piece; no two are the same height, and long and short only mostly take turns.
  function corner(j) {
    const { F, E, l, v0, v1, hex, key, size: [bl, bh], out } = j, g = 0.011; let turn = rnd(key, 1) < 0.5;
    for (let v = v0, c = 0; v < v1 - 0.12 && c < 120; c++) {
      const r = (q) => rnd(key + 3.7, c, q), h = bh * (0.62 + 0.75 * r(1)), t = v1 - v - h < bh * 0.5 ? v1 : v + h, long = bl * (0.8 + 0.45 * r(2)), short = bl * (0.38 + 0.25 * r(3)), d = out * (0.7 + 0.6 * r(4)), hx = hex[Math.floor(r(5) * hex.length)], k = 0.95 + 0.1 * r(6); if (r(7) < 0.84) turn = !turn;
      const A = v + g, Z = t - g, w = (q) => 0.1 * (r(q) - 0.5), free = (X, a, b) => !holesOf(X).some(([x0, x1, z0, z1]) => Z > z0 && A < z1 && b > x0 && a < x1), n = turn ? long : short, m = turn ? short : long;
      if (free(F, 0, n)) stone(F, [[-d, A], [n + w(8), A], [n + w(9), Z], [-d, Z]], d, 0.022, hx, k, [0, 0], [0, 3]);
      if (free(E, l - m, l)) stone(E, [[l - m + w(10), A], [l + d, A], [l + d, Z], [l - m + w(11), Z]], d, 0.022, hx, k * 0.98, [0, 0], [1, 2]);
      holesOf(F).push([-1, n + 0.03, v, t]); holesOf(E).push([l - m - 0.03, l + 1, v, t]); v = t;
    }
  }

  // The dressed stones round an opening, a half each way and h high from v: a long one over it, a sill, uneven ones up its sides.
  function frame_(F, u, v, a, h, { hex, key = 1, out = 0.05, sill = true, side = 0.2, over = 0.25, lite: far = false }) {
    lite = far; const r = (q) => rnd(key + 1.9, q, 7), pickOf = (q) => hex[Math.floor(r(q) * hex.length)], g = 0.008, e = 0.16 + 0.1 * r(1), e1 = 0.16 + 0.1 * r(2);
    if (over > 0.05) stone(F, [[u - a - e, v + h + g], [u + a + e1, v + h + g], [u + a + e1 - 0.05 * r(3), v + h + over], [u - a - e + 0.05 * r(4), v + h + over * (0.9 + 0.2 * r(5))]], out * 1.1, 0.02, pickOf(6), 1, [0, 0]);
    if (sill) stone(F, [[u - a - 0.13, v - 0.15], [u + a + 0.15, v - 0.15], [u + a + 0.15, v - g], [u - a - 0.13, v - g]], out * 1.7, 0.015, pickOf(7), 1.02, [0, 0]);
    for (const t of [-1, 1]) { const n = Math.max(1, Math.round(h / 0.42)); let y = v; for (let c = 0; c < n; c++) { const q = 10 + c * 5 + (t > 0 ? 60 : 0), z = c === n - 1 ? v + h : v + (h * (c + 1 + 0.35 * (r(q) - 0.5))) / n, l = side * ((c + (t > 0)) & 1 ? 1.35 : 0.8) * (0.85 + 0.3 * r(q + 1)), x = u + t * a, X = u + t * (a + l), Q = [[x, y + g], [X, y + g], [X - t * 0.04 * r(q + 2), z - g], [x, z - g]]; stone(F, Q, out * (0.7 + 0.5 * r(q + 3)), 0.02, pickOf(q + 4), 0.96 + 0.08 * r(q + 2), [0, 0]); y = z; } }
    holesOf(F).push([u - a - side * 1.1, u + a + side * 1.1, v - (sill ? 0.16 : 0.1), v + h + over]);
  }

  function along(S) {
    const at = [0], N = S.length - 1; for (let k = 0; k < N; k++) at.push(at[k] + (Math.hypot(S[k + 1].p[0] - S[k].p[0], S[k + 1].p[2] - S[k].p[2]) || 1e-3)); const L = at[N], tall = (s) => s.h ?? (s.top ? s.top[1] - s.p[1] : 1);
    const seg = (u) => { let k = 0; while (k < N - 1 && u > at[k + 1]) k++; return [S[k], S[k + 1], clamp((u - at[k]) / (at[k + 1] - at[k]), -0.1, 1.1)]; };
    const F = (u, v, d = 0) => { const [a, b, t] = seg(u), nx = mix(a.n[0], b.n[0], t), nz = mix(a.n[1], b.n[1], t); let x = mix(a.p[0], b.p[0], t), z = mix(a.p[2], b.p[2], t); if (a.top && b.top) { const w = clamp(v / Math.max(0.3, mix(tall(a), tall(b), t))); x = mix(x, mix(a.top[0], b.top[0], t), w); z = mix(z, mix(a.top[2], b.top[2], t), w); } return [x + nx * d, mix(a.p[1], b.p[1], t) + v, z + nz * d]; };
    return { L, F, at, hi: (w) => { const [a, b, t] = seg(w * L); return mix(tall(a), tall(b), t); }, out: (g, half) => (u, v, d = 0) => F(u, v, g * (half + d)) }; // (out: its face g = 1 or -1, half its thickness from the middle)
  }
  function cap(R, { v, half, front = half, h = 0.1, hex, len = 0.9, key = 1, rough = 0.035 }) {
    const { F, L } = R, y = (u) => (typeof v === 'function' ? v(u / L) : v); let u = 0;
    for (let c = 0; u < L - 0.02 && c < 400; c++) {
      const r = (q) => rnd(key + 5.1, c, q); let b = u + len * (0.62 + 0.8 * r(1)); if (L - b < len * 0.45) b = L; const a = u + (c ? 0.008 : 0), z = b < L ? b - 0.008 : L, t = h + rough * (r(2) - 0.4), t1 = t + rough * 0.5 * (r(3) - 0.5), o = front * (1 + 0.14 * (r(4) - 0.3)), i = half * (1 + 0.14 * (r(5) - 0.3)), hx = hex[Math.floor(r(6) * hex.length)], k = 0.95 + 0.1 * r(7), M = F((a + z) / 2, y((a + z) / 2) + t / 2, 0);
      const T = [F(a, y(a) + t, o), F(z, y(z) + t1, o * (1 - 0.06 * r(8))), F(z, y(z) + t1, -i), F(a, y(a) + t, -i * (1 - 0.06 * r(9)))], U = [F(a, y(a), o), F(z, y(z), o), F(z, y(z), -i), F(a, y(a), -i)];
      B.quad(...T, hx, M, k * 1.03); for (let q = 0; q < 4; q++) B.quad(U[q], U[(q + 1) % 4], T[(q + 1) % 4], T[q], hx, M, k * 0.93); u = b;
    }
  }

  const placed = (F, v) => { const p = B.F(...F(0, v, 0)); return Math.abs(p[0] * 1.7 + p[2] * 0.9 + v * 3.1) % 311; }; // (no key given: from where it stands)
  // A wall built in short lengths: its ends are toothed by where they stand, so the next length's stones take them up.
  const toothed = (F, l, far = 0.12) => { const A = B.F(...F(0, 0, 0)), Z = B.F(...F(l, 0, 0)), s = (P, v) => far * Math.sin((P[1] + v) * 15 + P[0] * 5.1 + P[2] * 3.7); return (u, v, d = 0) => F(u + mix(s(A, v), s(Z, v), u / l), v, d); };

  return {
    along, cap, toothed,
    frame: frame_, block: stone,
    hole: (F, u0, u1, v0, v1) => { holesOf(F).push([Math.min(u0, u1), Math.max(u0, u1), Math.min(v0, v1), Math.max(v0, v1)]); },
    wall: (F, L, v0, v1, o = {}) => { jobs.push({ n: 1, F, L, v0, v1, cell: [0.5, 0.27], cover: 0.5, out: 0.045, key: o.key ?? placed(F, v0), gap: 0.011, fr: frameNow(), ...o }); },
    corner: (F, E, l, v0, v1, o = {}) => { jobs.push({ n: 0, F, E, l, v0, v1, size: [0.66, 0.42], out: 0.04, key: 1, fr: frameNow(), ...o }); },
    done: () => { if (STONES.on && jobs.length) B.out('stones', () => { for (const n of [0, 1]) for (const j of jobs) if (j.n === n && ((lite = !!j.lite), true)) as(j.fr, () => (n ? (j.bond ? bonded(j) : wall(j)) : corner(j))); }); lite = false; jobs = []; faces.clear(); },
  };
}
