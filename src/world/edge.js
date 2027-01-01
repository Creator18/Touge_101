// What a wheel feels at the road's edge (upgrade item 128, design/physics/kerbs-and-gutters.md): the ground's height
// across the road there, from the same functions that draw it (gutter.js, kerbs.js, pavement.js), and what it is made of.
//
//   const edge = createEdge({ … });
//   edge.read(s, side, a, P)     fills P for the road's cross-section at s (samples), seen from a m off the centre line;
//                                P.n is 0 where the ground is level (nearly always)
//   edge.surface(s, side, a)     the name of the surface there (track.js SURFACES), or '' (the caller's own answer)
//   newProfile()                 an empty P (drive.js keeps two a wheel and never makes another)
//   heightAt(P, o)               its height at o
//
// P.o, P.y: points, o: m out from the road's edge (HALF), y: m over the road. P.fo, fy, ft, fd: its faces, each with
// the o of its foot, the heights of foot and top, and which way it rises (+1 outward, -1 back toward the road). P.slot: a
// gutter's slot is among them. Drawn heights are followed to a centimetre or two; only the slot's floor is shallower.

const N = 24, STEEP = 1, LOW = 0.03; // (a face: steeper than 45°, higher than LOW)
export const newProfile = () => ({
  n: 0, o: new Float64Array(N), y: new Float64Array(N), nf: 0, fo: new Float64Array(8), fy: new Float64Array(8), ft: new Float64Array(8), fd: new Float64Array(8),
  side: 1, at: 0, nx: 0, nz: 0, slot: false, base: 0, zq: null, zn: '', // (at: where the wheel was; nx, nz: outward)
  put(o, y) { o += this.base; const n = this.n; if (n && o <= this.o[n - 1] + 1e-4) return; if (n < N) { this.o[n] = o; this.y[n] = y; this.n = n + 1; } },
  zone(o, name) { if (this.zq !== null && !this.zn && this.zq <= o + this.base) this.zn = name; }, // (surface at zq: the first zone that reaches it)
  clear() { this.n = this.nf = 0; this.slot = false; this.base = 0; this.zq = null; this.zn = ''; },
});
export function heightAt(P, o) {
  const n = P.n; if (!n || o <= P.o[0]) return 0;
  for (let k = 1; k < n; k++) if (o <= P.o[k]) return P.y[k - 1] + ((P.y[k] - P.y[k - 1]) * (o - P.o[k - 1])) / (P.o[k] - P.o[k - 1]);
  return P.y[n - 1];
}
export function faces(P) { // (steep stretches, joined up)
  let f = -1, last = 0; P.nf = 0;
  for (let k = 1; k < P.n; k++) {
    const d = (P.y[k] - P.y[k - 1]) / (P.o[k] - P.o[k - 1]), s = d > STEEP ? 1 : d < -STEEP ? -1 : 0;
    if (!s) { last = 0; continue; }
    if (s !== last) { if (P.nf > 7) return; f = P.nf++; P.fd[f] = s; P.fo[f] = P.o[k - 1]; P.fy[f] = s > 0 ? P.y[k - 1] : P.y[k]; P.ft[f] = s > 0 ? P.y[k] : P.y[k - 1]; }
    if (s > 0) P.ft[f] = P.y[k]; else { P.fo[f] = P.o[k]; P.fy[f] = P.y[k]; }
    last = s;
  }
  let q = 0; for (let k = 0; k < P.nf; k++) if (P.ft[k] - P.fy[k] > LOW) { for (const L of [P.fo, P.fy, P.ft, P.fd]) L[q] = L[k]; q++; }
  P.nf = q;
}

const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x)), mix = (a, b, t) => a + (b - a) * t, smooth = (t) => { t = clamp(t); return t * t * (3 - 2 * t); };
const REACH = 0.8; // m in from the edge: nothing out there touches a wheel nearer the middle than this

export function createEdge({ S, HALF, VAL, TUNNEL_W, verge, pave, front, quay, kerbs, hairKerb, bridgeAt }) {
  const out = (s) => { const p = S(Math.floor(s + 1e-7)); return p.wk ? p.lay + 2 : 0; };
  function fill(s, side, P) {
    const i = Math.floor(s + 1e-7), t = clamp(s - i), p = S(i); if (p.wk === 'freeway') return; // (walls: wide.js)
    if (p.tun >= 0) { // a tunnel's low kerb, ramped into the ground at each mouth
      const e = (S(i - 1).tun >= 0 ? 1 : smooth(t)) * (S(i + 1).tun >= 0 ? 1 : smooth(1 - t)), o = TUNNEL_W - HALF - 0.35;
      P.put(o - 0.3, 0); P.put(o - 0.28, 0.028 * e); P.put(o - 0.005, 0.028 * e); P.zone(o, ''); P.put(o + 0.015, 0.15 * e); P.put(o + 0.06, 0.19 * e); P.put(2, 0.19 * e); P.zone(9, 'pavement');
      return;
    }
    if (p.br >= 0) { // a bridge's kerb
      const b = bridgeAt(i), e = b ? smooth(Math.min(s - b.a, b.b + 1 - s) / 1.5) : 1, stone = b && (b.kind === 'viaduct' || b.kind === 'stone');
      P.put(stone ? -0.03 : 0, 0); P.zone(0, ''); P.put(stone ? -0.01 : 0.03, (stone ? 0.14 : 0.2) * e); P.put(2, (stone ? 0.14 : 0.2) * e); P.zone(9, 'pavement');
      return;
    }
    const k = hairKerb(i, side), q = k ? k.sec(s) : null;
    if (q) { P.put(kerbs.FOOT, 0); P.put(q[0], Math.max(0, q[1] - 0.01)); P.zone(kerbs.FOOT, ''); P.zone(q[2], 'paint'); P.put(q[2], Math.max(0, q[3] - 0.01)); }
    else { if (p.wk) P.base = mix(p.lay, S(i + 1).lay, t); P.put(0, 0); }
    if (front.profile(s, side, P) || quay.profile(s, side, P) || pave.profile(s, side, P)) return;
    P.base = side === VAL ? mix(p.lay, S(i + 1).lay, t) : 0;
    if (P.base && P.n === 1) { P.n = 0; P.put(0, 0); }
    if (!verge.gutter.profile(s, side, P)) { if (q) P.put(q[2] + 0.015 - P.base, 0.02); else P.n = 0; }
  }
  return {
    read(s, side, a, P) {
      P.clear(); P.side = side; P.at = a - HALF;
      if (a < HALF - REACH || a > HALF + 8 + out(s)) return;
      fill(s, side, P); faces(P);
    },
    surface(s, side, a) {
      const P = scratch; P.clear(); if (a < HALF - 0.2 || a > HALF + 8 + out(s)) return '';
      P.zq = a - HALF; fill(s, side, P);
      return P.zn;
    },
  };
}
const scratch = newProfile();
