// How the road leans (design/physics/129-road-surface.md): banked into its bends, a slight crown on the straights.
// The road's height is a function of z alone, so a road heading away from z leaned by accident, as often out of a
// bend as into it. This is what is added to put that right: a rise or fall in metres at each place, the same for
// everything built (world.js lift()) and for the wheels (ground()), so nothing comes apart. It grows straight out from the
// middle to the verge, then eases away to nothing: the land further off, and all that stands on it, stays as it was.
//
//   const lean = createLean({ S, DS, HALF, sampleAtZ, elevation, flat, level });
//   lean.at(x, z)          m to add there
//   lean.on(x, y, z)       the same for a thing at that height: less from 2 m under the road, nothing 8 m under (rivers, the sea)
//   lean.bank(i)           the road's own cross slope at sample i, rise per metre toward +d (− = lower on that side)
//   lean.stray(i)          what it would be without this

import { Cache } from './memory.js';
const BANK = 0.06, BEND = 80;     // the steepest (6 %), and how soon: 5.5 % at R50, 4 % at R100, 2.3 % at R200, 1 % at R400
const CROWN = 0.015;              // the fall each way from the middle of a straight, at half way out
const RUN = 10;                   // samples over which a bank comes and goes
const VERGE = 1.2, EASE = 20;     // m past the road's edge it runs straight on, and then takes to ease away

export function createLean({ memory, S, DS, HALF, sampleAtZ, elevation, flat, level }) {
  const memo = (f, max = 40000) => { const m = new Cache(); return (k) => { let v = m.get(k); if (v === undefined) { if (m.size > max) m.clear(); m.set(k, v = f(k)); } return v; }; };
  const out = (i) => { const p = S(i); return HALF + (p.wk ? p.lay : 0); }; // (half the road's width: lanes.js)
  const raw = (i) => -BANK * Math.tanh(S(i).k * BEND); // (k: + turns toward +d, so that side goes down)
  const bank = memo((i) => { let a = 0, w = 0; for (let j = -RUN; j <= RUN; j++) { const c = 1 + Math.cos((Math.PI * j) / (RUN + 1)); a += c * raw(i + j); w += c; } return a / w; });
  const stray = memo((i) => { const p = S(i); return (elevation(p.z + 0.5) - elevation(p.z - 0.5)) * -Math.sin(p.h); });
  // How far it may ease out on each side: never past the middle of a tight bend, where the lines across the road meet.
  const room = memo((i) => { let k = 0; for (let j = -14; j <= 14; j++) k = Math.max(k, Math.abs(S(i + j).k)); const h = out(i); return Math.max(h + VERGE + 3, Math.min(h + VERGE + EASE, k ? 0.8 / k : 99)); });
  const reach = memo((i) => { let a = 0; for (let j = -8; j <= 8; j++) a += level(i + j) ? out(i + j) + VERGE + 3 : room(i + j); return a / 17; }); // (beside level land, rice fields and quays, it's out by the verge)
  const q = memo((i) => { const on = flat(i); return { t: (bank(i) - stray(i)) * on, c: CROWN * Math.max(0, 1 - Math.abs(bank(i)) / 0.02) * on, r: reach(i), h: out(i) }; });
  const tight = memo((i) => { for (let j = -36; j <= 36; j++) if (Math.abs(S(i + j).k) > 1 / 40) return true; return false; });
  const far = (HALF + VERGE + EASE) / Math.cos(0.96);

  // A mesh asks for each of its corners over and over (every triangle has its own three): the last few thousand are kept.
  let off = false; const N = 4096, X = new Float64Array(N).fill(NaN), Z = new Float64Array(N), Y = new Float64Array(N); memory?.onForget(() => X.fill(NaN));
  function at(x, z) {
    const n = (Math.imul((x * 512) | 0, 0x9e3779b1) ^ Math.imul((z * 512) | 0, 0x85ebca6b)) >>> 20;
    if (X[n] === x && Z[n] === z) return Y[n];
    const y = find(x, z); if (off) { off = false; return y; } // (past the road planned so far: ask again another time)
    X[n] = x; Z[n] = z; return (Y[n] = y);
  }
  function find(x, z) {
    let i = sampleAtZ(z), a = Math.floor(i), f = i - a, A = S(a), B = S(a + 1);
    off = z > B.z + 8 || z < A.z - 8;
    if (Math.abs(x - (A.x + (B.x - A.x) * f)) > far + (A.wk ? 14 : 0)) return 0;
    let d = 0;
    if (tight(a)) { let best = Infinity, at = a; for (let j = a - 20; j <= a + 20; j += 4) { const p = S(j), e = (p.x - x) ** 2 + (p.z - z) ** 2; if (e < best) { best = e; at = j; } } if (at !== a) { i = at; a = at; f = 0; A = S(a); B = S(a + 1); } } // (inside a hairpin more than one is: the nearest)
    for (let n = 0; n < 5; n++) { // the place on the middle line square to here
      const h = A.h + (B.h - A.h) * f, k = A.k + (B.k - A.k) * f, sn = Math.sin(h), cs = Math.cos(h), sag = (k * DS * DS * f * (1 - f)) / 2;
      const ox = x - (A.x + (B.x - A.x) * f - cs * sag), oz = z - (A.z + (B.z - A.z) * f + sn * sag), s = ox * sn + oz * cs;
      d = ox * cs - oz * sn;
      if (Math.abs(s) < 1e-4 || n === 4) break;
      i += Math.max(-12, Math.min(12, s / (DS * Math.max(0.25, 1 - k * d)))); a = Math.floor(i); f = i - a; A = S(a); B = S(a + 1);
    }
    const o = Math.abs(d), Q = q(a), R = q(a + 1);
    const H = Q.h + (R.h - Q.h) * f, D0 = H + VERGE; if (o >= D0 + EASE) return 0;
    // (smooth from sample to sample, its slope and its curve too: wheels feel a kink)
    const O = q(a - 1), T = q(a + 2), w0 = (1 - f) ** 3 / 6, w3 = f ** 3 / 6, w1 = 2 / 3 - f * f + f ** 3 / 2, w2 = 1 - w0 - w1 - w3;
    const r = O.r * w0 + Q.r * w1 + R.r * w2 + T.r * w3;
    if (o >= r) return 0;
    const t = O.t * w0 + Q.t * w1 + R.t * w2 + T.t * w3, c = O.c * w0 + Q.c * w1 + R.c * w2 + T.c * w3;
    const across = (e) => t * Math.sign(d) * e - (c * e * e) / H;
    if (o <= D0) return across(o);
    const L = r - D0, u = (o - D0) / L, y0 = across(D0), m0 = t * Math.sign(d) - (2 * c * D0) / H; // (leaves along the road's own slope, arrives level)
    return y0 * (1 + 2 * u) * (1 - u) * (1 - u) + m0 * L * u * (1 - u) * (1 - u);
  }
  function on(x, y, z) { if (y < -60) return 0; const e = at(x, z); return e && e * Math.min(1, Math.max(0, (y - elevation(z) + 8) / 6)); }
  return { at, on, bank, stray };
}
