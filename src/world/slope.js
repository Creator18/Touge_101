// A cliff's plain slope as a surface to lay things on (the lattice, the nets): (u, s, d) with u metres
// along the road, s metres up the slope from height T, d metres straight out of it.
//   const { P, col, place } = slopeOn(ctx, side, T, { top: 9, front: 0.1 });
//   P(u, s, d) → [x, y, z], never nearer the road than `front` behind the line the rock keeps to
//   col(u) → { i, f, way: [[off, y, s] …], len, line, mark }   (mark: s at section point 9, the rock's top)
const clamp = (x, a, b) => Math.min(b, Math.max(a, x));
const mix = (a, b, t) => a + (b - a) * t;

export function slopeOn({ S, DS, HALF, VAL, landPt, section }, side, T, { top = 9, front = 0.1 } = {}) {
  const line = (i, f) => HALF + 1.12 + (side === VAL ? mix(S(i).lay, S(i + 1).lay, f) : 0);
  const cols = new Map();
  const col = (u) => {
    let c = cols.get(u);
    if (c) return c;
    const i = Math.floor(u / DS + 1e-6), f = clamp(u / DS - i, 0, 1), A = section(i, side), B = f > 1e-4 ? section(i + 1, side) : A, way = [];
    const pt = (n) => [mix(A[n][0], B[n][0], f), mix(A[n][1], B[n][1], f)];
    let mark = 0;
    for (let n = 5; n <= top; n++) {
      const a = pt(n - 1), b = pt(n);
      if (b[1] > T || way.length) {
        if (!way.length) { const t = clamp((T - a[1]) / Math.max(0.01, b[1] - a[1]), 0, 1); way.push([mix(a[0], b[0], t), T, 0]); }
        const z = way.at(-1);
        way.push([b[0], b[1], z[2] + Math.hypot(b[0] - z[0], b[1] - z[1])]);
      }
      if (n === 9) mark = way.at(-1)[2];
    }
    cols.set(u, c = { i, f, way, len: way.at(-1)[2], line: line(i, f), mark });
    return c;
  };
  const along = (c, s) => { const w = c.way; let n = 1; while (n < w.length - 1 && s > w[n][2]) n++; const a = w[n - 1], b = w[n], t = (s - a[2]) / Math.max(0.01, b[2] - a[2]); return [mix(a[0], b[0], t), mix(a[1], b[1], t)]; };
  const place = (c, off, y) => { const a = landPt(c.i, side, off, y); if (c.f < 1e-4) return a; const b = landPt(c.i + 1, side, off, y); return [mix(a[0], b[0], c.f), y, mix(a[2], b[2], c.f)]; };
  const P = (u, s, d) => {
    const c = col(u), p = along(c, s), a = along(c, s - 0.9), b = along(c, s + 0.9), l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1;
    return place(c, Math.max(c.line + front, p[0] - (d * (b[1] - a[1])) / l), p[1] + (d * (b[0] - a[0])) / l);
  };
  return { P, col, place, line };
}
