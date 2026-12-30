// The driver's view at several places of one zone on one page (build-zone): after fresh.js and sheet.js have run.
//   await (await import('…/tour.js')).default([[8576, -1], [8886, 1], …])      // [metres, 1 or -1: which way it is driven] (up to 6)
export default async function tour(L, { cols = 3, rows = 2, fov = 72, up = 1.5, far = 40, lane = 2 } = {}) {
  (await import('./sheet.js')).default(); S0(cols, rows);
  for (const [m, f = 1, look = 0, rise = 3] of L) { await O.go(m); S([0, f * lane, up], [f * far, f * lane + look, rise], fov); }
}
