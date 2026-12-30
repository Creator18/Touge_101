// An AI driver's feet (driving/autobrain.js). Its plan says how much pedal it wants; the car says how much its
// tyres can take (drive.js limits(): from its own torque in this gear, its brakes, the load on each axle, the
// road's grip and what the bend is already using), and what the wheels are doing says when that was too much.
// So 105 hp and 1578 hp, rear and four-wheel drive, dry road and standing water are all the same to it.
// design/driving/159-auto-drive-every-car.md
//
//   const feet = createFeet();
//   feet.step(dt, limits, abs)   once a tick
//   feet.gas(want), feet.brake(want, now) -> the pedal it dares; feet.slide(want): the throttle in a drift; feet.settled: no wheel locking or spinning
const clamp = (x, a, b) => Math.max(a, Math.min(b, x));

export const FEET = {
  gas: 0.95,     // share of what the driven tyres can take that it plans to use
  brake: 1,      // same, braking (the first axle to lock)
  trail: 0.5,    // the brake it always has, however hard the bend: share of what the tyres could do in a straight line
  must: 1,       // same with a car in the way: stopping comes before the line
  slide: 1.3,    // in a drift: times the pedal that spins the driven tyres (enough to hold them loose, not to light them up)
  feel: 0.05,    // s to feel a wheel go
  off: 7, on: 2, // how fast it eases a pedal per s for a wheel past its peak, and gives it back
};

export function createFeet(opt = {}) {
  const K = { ...FEET, ...opt };
  let L = null, spin = 0, lock = 0, tg = 1, tb = 1, abs = false;
  const ease = (trim, slip, dt) => clamp(trim + dt * (slip > 1 ? -K.off * Math.min(1.5, slip - 0.8) : slip < 0.85 ? K.on : 0), 0, 1);
  return {
    step(dt, limits, hasAbs) {
      L = limits; abs = hasAbs; if (!L) return;
      const f = Math.min(1, dt / K.feel);
      spin += (L.spin - spin) * f; lock += (L.lock - lock) * f;
      tg = ease(tg, spin, dt); tb = ease(tb, lock, dt);
    },
    gas: (want) => (L ? Math.min(want, clamp(L.gas * K.gas, 0, 1) * tg) : want),
    slide: (want) => (L ? Math.min(want, Math.max(0.15, L.loose * K.slide)) : want),
    brake: (want, now = false) => (L && !abs ? Math.min(want, clamp(Math.max(L.brake * K.brake, L.hard * (now ? K.must : K.trail)), 0, 1) * tb) : want),
    get settled() { return spin < 1 && lock < 1; },
    get known() { return !!L; },
  };
}
