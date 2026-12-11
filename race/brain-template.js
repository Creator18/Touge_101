// Minimal example brain (see race/race.js for the full interface): follows the left lane
// at a gentle speed. Copy it as a starting point.
export const NAME = 'Template';

export function createBrain({ road }) {
  return {
    step(dt, o) {
      const speed = Math.hypot(o.vx, o.vz);
      const look = road.at(o.metres + 6 + speed * 0.5, 2.2);
      const want = Math.atan2(look.x - o.x, look.z - o.z);
      const err = Math.atan2(Math.sin(want - o.heading), Math.cos(want - o.heading));
      const target = 18; // m/s
      return {
        throttle: speed < target ? 0.6 : 0,
        brake: speed > target + 3 ? 0.3 : 0,
        steer: Math.max(-1, Math.min(1, err / 0.6)),
        direct: true,
      };
    },
  };
}
