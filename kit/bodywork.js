// Reshapes the body by moving its vertices: wide arches, longer bumpers, a hood bulge
// and a roof chop. Works on every body geometry (shell, windows, mirrors, lamp glass)
// from a saved copy of the stock positions, so it can be re-applied any number of times.
// All zones come from the car's layout `L`, so it works on any model.

export const BODYWORK_DEFAULTS = { widebody: 0, frontBumper: 0, rearBumper: 0, hoodBulge: 0, roofChop: 0 };

export function prepareBodywork(geometries) {
  for (const g of geometries) {
    g.userData.stockPosition = g.attributes.position.array.slice();
    g.userData.stockNormal = g.attributes.normal?.array.slice();
  }
  return geometries;
}

export function applyBodywork(geometries, c, L) {
  const active = c.widebody || c.frontBumper || c.rearBumper || c.hoodBulge || c.roofChop;
  const axles = [L.fa, L.ra];
  const frontStart = L.fa.z + L.fa.r * 1.1;
  const rearStart = -L.ra.z + L.ra.r * 1.1;
  const hoodZ = L.fa.z - 0.19;

  for (const g of geometries) {
    const src = g.userData.stockPosition;
    const nrm = g.userData.stockNormal;
    const pos = g.attributes.position;
    const out = pos.array;
    for (let i = 0; i < src.length; i += 3) {
      const ox = src[i];
      const oy = src[i + 1];
      const oz = src[i + 2];
      let x = ox;
      let y = oy;
      let z = oz;

      if (c.widebody) {
        // Flare the bodywork out around each wheel arch.
        const sideW = smoothstep(L.half * 0.5, L.half * 0.88, Math.abs(ox));
        let w = 0;
        for (const a of axles) {
          const d = Math.hypot(oz - a.z, (oy - a.y) * 1.3);
          w = Math.max(w, 1 - smoothstep(a.r, a.r * 2.4, d));
        }
        x += Math.sign(ox) * c.widebody * 0.14 * w * sideW;
      }
      if (c.frontBumper) z += c.frontBumper * smoothstep(frontStart, L.front - 0.02, oz);
      if (c.rearBumper) z -= c.rearBumper * smoothstep(rearStart, -L.rear - 0.02, -oz);
      if (c.hoodBulge) {
        const up = nrm ? nrm[i + 1] : 1;
        if (up > 0.35 && oy > L.top * 0.45) {
          y += c.hoodBulge * bell(ox / (L.half * 0.45)) * bell((oz - hoodZ) / 0.72);
        }
      }
      if (c.roofChop) y -= c.roofChop * smoothstep(L.top * 0.785, L.top * 0.957, oy);

      out[i] = x;
      out[i + 1] = y;
      out[i + 2] = z;
    }
    pos.needsUpdate = true;
    if (active) g.computeVertexNormals();
    else if (g.userData.stockNormal) {
      g.attributes.normal.array.set(g.userData.stockNormal);
      g.attributes.normal.needsUpdate = true;
    }
    g.computeBoundingBox();
    g.computeBoundingSphere();
  }
}

// How far the bodywork moved near a few mount points, so bolt-on parts can follow.
export function bodyworkOffsets(c) {
  return {
    front: c.frontBumper,
    rear: c.rearBumper * 0.6,
    rearEdge: c.rearBumper,
    hood: c.hoodBulge * 0.85,
    wheelTrack: c.widebody * 0.11,
  };
}

function smoothstep(a, b, x) {
  const t = Math.min(1, Math.max(0, (x - a) / (b - a)));
  return t * t * (3 - 2 * t);
}

function bell(t) {
  const k = Math.max(0, 1 - t * t);
  return k * k;
}
