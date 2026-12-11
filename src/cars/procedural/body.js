import { DIM } from './dims.js';
import { extrudeProfile, box, part, arc } from './util.js';

// Main shell with wheel arches, the dark underbody tray, and the two doors.
export function createBody(m) {
  const parts = [];

  const shell = part('body');
  const { archRadius: r, wheelRadius: wr, frontAxle: fa, rearAxle: ra } = DIM;
  const profile = [
    [-2.15, 0.32],
    [ra - r, 0.32],
    ...arc(ra, wr, r, Math.PI, 0, 6),
    [ra + r, 0.32],
    [fa - r, 0.32],
    ...arc(fa, wr, r, Math.PI, 0, 6),
    [fa + r, 0.32],
    [2.12, 0.32],
    [2.18, 0.6],   // front bumper
    [1.95, 0.84],  // hood front
    [0.85, 0.95],  // base of windscreen
    [-1.3, 0.98],  // base of rear window
    [-2.05, 0.98], // boot lid
    [-2.18, 0.85],
    [-2.2, 0.5],   // rear bumper
  ];
  shell.add(extrudeProfile(profile, DIM.bodyWidth, m.paint));
  parts.push(shell);

  const underbody = part('underbody', [0, -0.5, 0]);
  underbody.add(box(1.36, 0.12, 3.9, m.underbody, 0, 0.3, -0.05));
  parts.push(underbody);

  for (const side of [-1, 1]) {
    const door = part(side < 0 ? 'door-left' : 'door-right', [side * 0.7, 0, 0]);
    const x = side * (DIM.bodyWidth / 2 + 0.012);
    door.add(box(0.02, 0.55, 1.55, m.paint, x, 0.64, 0.03));
    // Panel gaps around the door.
    const gx = side * (DIM.bodyWidth / 2 + 0.024);
    door.add(box(0.008, 0.57, 0.014, m.trim, gx, 0.64, 0.81));
    door.add(box(0.008, 0.57, 0.014, m.trim, gx, 0.64, -0.75));
    door.add(box(0.008, 0.014, 1.56, m.trim, gx, 0.36, 0.03));
    // Handle.
    door.add(box(0.03, 0.04, 0.2, m.chrome, side * (DIM.bodyWidth / 2 + 0.03), 0.82, -0.45));
    parts.push(door);
  }

  return parts;
}
