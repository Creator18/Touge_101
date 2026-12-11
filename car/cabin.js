import { DIM } from './dims.js';
import { extrudeProfile, sidePanel, slopedPanel, box, part } from './util.js';

// Body-coloured cabin shell, with the glass as its own component on top.
export function createCabin(m) {
  const [frontBase, rearBase, rearTop, frontTop] = DIM.cabin;
  const half = DIM.cabinWidth / 2;

  const cabin = part('cabin', [0, 0.6, 0]);
  cabin.add(extrudeProfile(DIM.cabin, DIM.cabinWidth, m.paint));
  // Roof rails.
  for (const side of [-1, 1]) {
    cabin.add(box(0.04, 0.03, 0.95, m.trim, side * (half - 0.06), frontTop[1] + 0.015, (frontTop[0] + rearTop[0]) / 2));
  }

  const glass = part('glass', [0, 1.1, 0]);
  glass.add(slopedPanel(frontBase, frontTop, DIM.cabinWidth - 0.16, m.glass, { facing: 1 }));   // windscreen
  glass.add(slopedPanel(rearBase, rearTop, DIM.cabinWidth - 0.2, m.glass, { facing: -1 }));     // rear window
  for (const side of [-1, 1]) {
    const x = side * (half + 0.004);
    // Front and rear side windows, split by the B-pillar at z ≈ -0.3.
    glass.add(sidePanel([[0.66, 1.02], [-0.25, 1.03], [-0.25, 1.37], [0.07, 1.37]], x, m.glass));
    glass.add(sidePanel([[-0.36, 1.03], [-1.1, 1.04], [-0.83, 1.37], [-0.36, 1.37]], x, m.glass));
  }

  return [cabin, glass];
}
