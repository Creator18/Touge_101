// low sideways looks along the track: any pixel of sky or sea showing below the far edge? Counts bright-blue pixels in the lower half.
export default async function (ms) { const c = document.createElement('canvas'); c.width = 640; c.height = 360; const x = c.getContext('2d', { willReadFrequently: true }), out = {}; const r = __dev.renderer;
  for (const m of ms) { await O.go(m); for (const sd of [1, -1]) for (const d of [-12, 0, 12]) { O.L.shot([d - 3, sd * 3.4, 0.7], [d, -sd * 1.2, -0.25], 45); x.drawImage(r.domElement, 0, 0, 640, 360); const D = x.getImageData(0, 230, 640, 130).data; let n = 0; for (let k = 0; k < D.length; k += 4) if (D[k + 2] > D[k] + 25 && D[k + 2] > D[k + 1] + 8) n++; if (n > 3) out[`${m} ${sd} ${d}`] = n; } }
  return out; }
