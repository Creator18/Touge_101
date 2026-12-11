import { box, part } from './util.js';

// Bolt-on aero: front splitter, side skirts, rear diffuser, rear wing, hood vents.
export function createAero(m) {
  const parts = [];

  const splitter = part('splitter', [0, -0.3, 0.5]);
  splitter.add(box(1.7, 0.035, 0.22, m.trim, 0, 0.3, 2.12));
  parts.push(splitter);

  for (const side of [-1, 1]) {
    const skirt = part(side < 0 ? 'skirt-left' : 'skirt-right', [side * 0.5, -0.15, 0]);
    skirt.add(box(0.06, 0.1, 1.72, m.trim, side * 0.92, 0.36, 0.02));
    parts.push(skirt);
  }

  const diffuser = part('diffuser', [0, -0.25, -0.5]);
  diffuser.add(box(0.72, 0.05, 0.3, m.trim, 0, 0.3, -2.08));
  for (let i = -2; i <= 2; i++) {
    diffuser.add(box(0.02, 0.12, 0.3, m.trim, i * 0.16, 0.36, -2.08));
  }
  parts.push(diffuser);

  const wing = part('spoiler', [0, 0.8, -0.4]);
  const deck = 0.98;
  const wingY = deck + 0.24;
  const top = box(1.7, 0.045, 0.36, m.trim, 0, wingY, -1.82);
  top.rotation.x = -0.08;
  wing.add(top);
  for (const side of [-1, 1]) {
    wing.add(box(0.06, 0.22, 0.12, m.trim, side * 0.5, deck + 0.11, -1.84));     // stands
    wing.add(box(0.03, 0.2, 0.42, m.trim, side * 0.865, wingY + 0.02, -1.82));   // end plates
  }
  parts.push(wing);

  const vents = part('hood-vents', [0, 0.5, 0.3]);
  for (const side of [-1, 1]) {
    // Hood surface at z = 1.25 is y ≈ 0.91, sloping ~0.1 rad down toward the nose.
    const vent = box(0.3, 0.02, 0.26, m.trim, side * 0.36, 0.915, 1.25);
    vent.rotation.x = 0.1;
    vents.add(vent);
    for (let i = -1; i <= 1; i++) {
      const slat = box(0.3, 0.02, 0.03, m.paint, side * 0.36, 0.927 - i * 0.008, 1.25 + i * 0.08);
      slat.rotation.x = 0.1;
      vents.add(slat);
    }
  }
  parts.push(vents);

  return parts;
}
