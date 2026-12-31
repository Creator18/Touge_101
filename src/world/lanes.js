// Wide roads (items 165 to 168; design/world/165-wide-roads.md): how wide a road is along its length, and where its lanes lie. Numbers only: what is
// drawn there is wide.js's. A wide stretch is laid out in one go between two tunnels (world.js makePath: layWide); it leaves the two-lane road each
// comes out with over a taper, and the ordinary road's lanes part either side of a middle barrier (or a planted strip).
//
//   WIDE[kind]            its cross-section, m from the centre line, the same on either side:
//                         mid    half of what stands in the middle       in    the inner edge line        lw, lanes   its lanes, from there out
//                         half   the tarmac's edge                       taper samples from two lanes to all of them
//   profile(kind, t)      the same at a place t (0-1) of the way out of the taper: { mid, in, half, lanes: [centres], gore }
//   freewayLegs(r)        a freeway's course: curvatures, sample by sample
const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x)), mix = (a, b, t) => a + (b - a) * t;
export const smoothT = (t) => t * t * (3 - 2 * t);
export const WIDE = {
  freeway: { lanes: 3, lw: 3.5, mid: 0.45, in: 1.5, half: 13.75, taper: 80 },
  avenue: { lanes: 3, lw: 3.25, mid: 1.05, in: 1.35, half: 11.6, taper: 60, belt: 1.7 }, // (belt: a strip of trees between kerb and walk)
};
export const APPROACH = 16; // (samples of two-lane road between a tunnel's mouth and the taper)
export const NOSE = 0.72; // (how far through the taper the middle barrier begins)
// t is the taper's own 0 → 1, straight; the edge follows it eased. The lanes open one after another from the outside, as real ones do.
export const outOf = (kind, t, HALF = 4.5) => (WIDE[kind].half - HALF) * smoothT(clamp(t));
export function profile(kind, t, HALF = 4.5) {
  const W = WIDE[kind], u = smoothT(clamp(t)), half = mix(HALF, W.half, u), inn = mix(0.0, W.in, smoothT(clamp(t / NOSE))), edge = mix(0.245, W.half - W.in - W.lw * W.lanes, u), room = half - edge - inn;
  // (lane 0 is the innermost, the passing one, there all along; the next opens outside it once there is room for most of a car, its line with it)
  const w = [], lanes = []; let x = inn, left = room;
  for (let n = 0; n < W.lanes; n++) { const q = n < W.lanes - 1 && left > W.lw + 1.9 ? W.lw : left; w.push(q); lanes.push(q > 0 ? x + q / 2 : lanes[n - 1]); x += q; left -= q; }
  return { mid: t >= NOSE ? W.mid : 0, in: inn, half, edge: half - edge, lanes, w, gore: inn > 0.12 };
}
// How far out the kerb strip of an avenue has opened at t.
export const beltOf = (kind, t) => (WIDE[kind]?.belt ?? 0) * smoothT(clamp(t));
// An avenue's course: straights of 120 to 260 m with an easy bend between, R 190 to 420 m.
export function avenueLegs(r, h, x, DS, n) {
  const K = [], flat = (m) => { for (let q = 0; q < m / DS; q++) K.push(0); }, turn = (dh, R) => { const nr = Math.min(24, Math.max(8, Math.round((R * 0.14) / DS))), nc = Math.max(0, Math.round((Math.abs(dh) * R) / DS) - nr), k = dh / (DS * (nr + nc)); for (let j = 0; j < nr; j++) K.push((k * (j + 0.5)) / nr); for (let j = 0; j < nc; j++) K.push(k); for (let j = nr - 1; j >= 0; j--) K.push((k * (j + 0.5)) / nr); h += dh; };
  let side = h > 0 ? -1 : 1; flat(90);
  while (K.length < n) { const to = clamp(side * (0.1 + 0.32 * r()) - x / 700, -0.6, 0.6); x += Math.sin((h + to) / 2) * 260; if (Math.abs(to - h) > 0.05) turn(to - h, 190 + 230 * r()); flat(120 + 140 * r()); side = -side; }
  return K;
}
// Long straights and easy sweeps, R 420 to 1150 m: a car at 250 km/h takes most of them flat. r: a stretch's own numbers; h: its heading at the start
// (it ends along the coast's line). x: how far the road has strayed. → curvatures.
export function freewayLegs(r, h, x, DS, n) {
  const K = [], flat = (m) => { for (let q = 0; q < m / DS; q++) K.push(0); }, turn = (dh, R) => { const nr = Math.min(40, Math.max(12, Math.round((R * 0.12) / DS))), nc = Math.max(0, Math.round((Math.abs(dh) * R) / DS) - nr), k = dh / (DS * (nr + nc)); for (let j = 0; j < nr; j++) K.push((k * (j + 0.5)) / nr); for (let j = 0; j < nc; j++) K.push(k); for (let j = nr - 1; j >= 0; j--) K.push((k * (j + 0.5)) / nr); h += dh; };
  let side = r() < 0.5 ? 1 : -1; flat(60);
  while (K.length < n) {
    let to = side * (0.14 + 0.3 * r()) - x / 900; to = clamp(to, -0.5, 0.5); const tight = r() < 0.3; x += Math.sin((h + to) / 2) * 500;
    if (Math.abs(to - h) > 0.06) turn(to - h, tight ? 420 + 130 * r() : 600 + 550 * r()); flat(r() < 0.35 ? 320 + 260 * r() : 90 + 150 * r()); side = -side;
  }
  if (Math.abs(h) > 0.02) turn(-h, 700); flat(40); return K;
}
