// What a wheel feels of the road's own surface (design/physics/129-road-surface.md): how rough each length is, and the
// single things on it: repairs, trenches, covers, drains, holes, coloured bars, the joints at the bridges. Millimetres,
// and how well each of them grips. The road's big shape is not in it (world.js ground()).
//
//   const rough = createRough({ DS, felt, seed });      felt(i): asphalt.js, what lies on the road from sample i to i + 1
//   rough.at(s, d, wet, snow)      the height there, m (s: metres along, d: metres across). Then:
//   rough.tack                     how well it grips there, against plain road (1)
//
// Measured roughness is a figure called IRI, in m of bounce a km: 2 is a good road, 4 an old one, 6 a bad one. The
// noise below is a road of 2.2; the rest are that, more or less of it. Nothing here is random: every player's road is
// the same, and so is it at every frame rate.

const LAYERS = [ // [m between the noise's points, m high (rms), how much of it both sides share]
  [6.2, 0.0014, 1], [2.4, 0.0009, 0.7], [0.9, 0.00057, 0], [0.3, 0.00033, 0]];
const RAMP = 0.08; // m a step is spread over (the tyre's own shape does more)

export function createRough({ DS, felt, seed = 0 }) {
  const mixInt = (n) => { n = Math.imul(n ^ (n >>> 16), 0x45d9f3b); n = Math.imul(n ^ (n >>> 15), 0x2c1b3c6d); return ((n ^ (n >>> 13)) >>> 0) / 2147483648 - 1; };
  const wave = (x, key) => { const i = Math.floor(x), f = x - i, u = f * f * f * (f * (f * 6 - 15) + 10), a = mixInt(i * 7919 + key), b = mixInt((i + 1) * 7919 + key); return (a + (b - a) * u) * 2.72; }; // (2.05 for an rms of 1; as much more again as brings the whole to its IRI, measured: rough-lab.js)
  const key = LAYERS.map((_, n) => [0, 1, 2].map((q) => Math.imul(seed + 31, 0x9e3779b1) + n * 104729 + q * 1299709 | 0));
  const R = {
    tack: 1,
    at(s, d, wet = 0, snow = 0) {
      R.tack = 1;
      const i = Math.floor(s / DS), F = felt(i); if (!F || d > 4.5 || d < -4.5) return 0;
      const sd = d < 0 ? 0 : 1, a = Math.abs(d); let h = 0;
      for (let n = 0; n < 4; n++) { const [L, m, both] = LAYERS[n]; h += m * (both ? both * wave(s / L, key[n][2]) : 0) + (both < 1 ? m * Math.sqrt(1 - both * both) * wave(s / L, key[n][Math.floor(d / 0.8) & 1]) : 0); } // (its own line for each wheel)
      const track = a > 1.05 && a < 1.85 ? 0 : a > 2.65 && a < 3.45 ? 1 : -1, net = track >= 0 && F.net[sd * 2 + track];
      const g = track >= 0 ? F.worn : 1; let dry = g, soak = 1 - (1 - g) * 4;
      h *= (F.iri / 2.2) * (net ? 1.5 : 1);
      if (F.wash) h += F.wash * Math.sin((s * 2 * Math.PI) / 0.7) * (0.6 + 0.4 * wave(s / 3.1, key[2][2])); // (washboard)
      const u = s - i * DS;
      for (const f of F.things) {
        if (d < f.o0 - RAMP || d > f.o1 + RAMP || u < f.s0 - RAMP || u > f.s1 + RAMP) continue;
        let k = 1;
        if (f.round) { const q = Math.hypot(u - (f.s0 + f.s1) / 2, d - (f.o0 + f.o1) / 2), r = (f.s1 - f.s0) / 2; k = Math.min(1, Math.max(0, (r - q) / RAMP + 0.5)); }
        else {
          if (f.open !== 1 && f.open !== 3) k *= Math.min(1, Math.max(0, (u - f.s0) / RAMP + (f.s0 > 0 ? 0.5 : 0)));
          if (f.open !== 2 && f.open !== 3) k *= Math.min(1, Math.max(0, (f.s1 - u) / RAMP + (f.s1 < DS ? 0.5 : 0)));
          k *= Math.min(1, Math.max(0, Math.min(d - f.o0, f.o1 - d) / RAMP + 0.5));
        }
        if (f.slope) h += f.h * Math.min(1, Math.max(0, (u - f.s0) / (f.s1 - f.s0))); else h += f.h * k;
        if (f.dry && k > 0.5) { dry = f.dry; soak = f.wet; }
      }
      R.tack = 1 + ((dry - 1) * (1 - wet) + (soak - 1) * wet) * (1 - Math.min(1, snow * 2));
      return h * (1 - 0.6 * Math.min(1, snow)); // (lying snow fills the small of it)
    },
  };
  return R;
}
