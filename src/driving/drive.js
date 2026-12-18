import * as THREE from 'three';
import { measureShape } from './aero.js';

// Driving for any car from loadCar() / createCar(). The car faces +z.
//
//   const driver = createDriver(car);
//   driver.update(dt, { throttle, brake, steer, handbrake });   // inputs 0..1, steer -1..1
//   driver.shift(+1 | -1);   driver.toggleTC();   driver.toggleABS();
//   driver.setWorld({ surface(x, z), collide(x, z), ground(x, z) });  // what's under each tyre, barriers,
//                                                    // and the road's height: { y, gx, gz, hxx, hxz, hzz }
//   driver.setStart({ x, z, heading });                 // where reset() puts the car
//
// A vehicle simulation in SI units (kg, N, N·m, rad/s), stepped at 360 Hz. Nothing
// moves the car except forces, and those come from four tyre contact patches (plus
// air drag and downforce on the body):
//
//   Suspension: each corner is a spring and damper, with an anti-roll bar per axle.
//     The body heaves, pitches and rolls on them; a tyre's load is whatever its spring
//     is pushing. Sideways, part of the transfer goes straight through the roll
//     centres (at once) and the rest leans the body on its springs and bars.
//     Camber: each tyre leans (static camber plus what body roll lets through); a
//     leaning tyre pushes toward its lean and grips best leaning a little into the turn.
//   Tyres: grip = friction × load (a little less than in proportion, as real tyres).
//     Each patch measures its slip angle (sideways sliding, built up over a relaxation
//     length as real tyres do) and slip ratio (its wheel turning faster or slower than
//     the road). The combined slip goes through a Pacejka-style curve, capped by that
//     tyre's grip and pointing along the slip — a spinning or locked tyre has little
//     left for cornering. Tread temperature rises with sliding and flexing and falls
//     with airflow; grip is best in a warm window and fades when cold or overheated.
//   Wheels: each has its own speed and inertia. Brakes (with ABS) slow all four, the
//     handbrake locks the rears, the road pushes back on each.
//   Drivetrain: V12 torque curve → clutch → 6-speed gearbox → clutch-pack LSD →
//     rear wheels. Engine revs follow the wheels when the clutch is in, so the engine's
//     inertia, engine braking and the rev limiter all act through the tyres. The clutch
//     slips to pull away (and when a spin has the wheels turning backwards).
//   Steering: a held key asks for slip at the front tyres (how far the wheels point
//     past the way the front is rolling: a tap is a little, a hold is peak grip, a long
//     hold winds on past the peak, into a slide); slow, or in direct mode (G), keys set the
//     angle. Let go and the wheel comes back to centre and stops there: it never
//     countersteers by itself, so catching a slide is always your own key.
//     Partial Ackermann geometry: the inside wheel turns a little more.
//
// BASE_SPEC is what the handling was tuned on (an F599-like car, 1550 kg, ~650 hp). Each
// car drives on its own spec from specs.js (real mass, engine, gearing, RWD / FWD / AWD),
// built from this one with the mass-dependent parts scaled to it.

const G = 9.81;
const AIR = 1.2; // kg/m³
const DEG = Math.PI / 180;
const HZ = 360;  // physics steps per second

export const BASE_SPEC = {
  mass: 1550,
  frontWeight: 0.47,     // share of weight on the front axle
  cgHeight: 0.51,        // m (rally ride height: 5 cm higher than road)
  yawInertia: 0.21,      // × mass × wheelbase²
  pitchInertia: 0.13,    // × mass × wheelbase²
  rollInertia: 0.13,     // × mass × track²
  // Rally suspension: soft, long-travel springs and firm damping, so the body leans
  // and pitches a lot but the tyres stay pressed into the road. The rear is the
  // softer end and its anti-roll bar is light, so under power the rear squats and
  // both rear tyres keep their load (traction) instead of the inside one lifting.
  springHz: [1.3, 1.22], // front, rear ride frequency
  damping: 0.46,         // damping ratio
  antiRoll: [5000, 17500], // N/m of left-right difference, front, rear (the oversteer setup)
  // Suspension setups (O switches). Balance comes from where the roll stiffness is:
  // the stiffer end takes more of the cornering weight transfer, and since tyres grip
  // less than in proportion to load, that end loses grip first.
  //   oversteer: soft front bar, stiff rear bar. The rear is the end that gives up:
  //     the car turns in sharply, rotates on a lift or a touch of brake, and slides
  //     the rear under power. Catching it is up to you.
  //   balanced: stiff front bar, soft rear. Gentle understeer, stable on the brakes.
  // Each car gets its own bars for the setup's balance (rear/front grip at the limit,
  // drive.js balanceAt): its weight split, tyre widths, CG, roll centres and grip all
  // count, as on a real setup sheet. antiRoll only sets the total roll stiffness.
  setups: {
    oversteer: { antiRoll: [5000, 17500], balance: 1.04 },
    balanced: { antiRoll: [13800, 3700], balance: 1.1 },
  },
  travel: 0.13,          // m of bump travel from ride height before the bump stops
  bumpStop: 140000,      // N/m once a corner is on its bump stop
  rideRaise: 0.05,       // m the body sits higher than the model (shown)
  rollCentre: [0.06, 0.11],  // m: front, rear roll-centre height. This much of the sideways
                             // weight transfer goes straight through the links, at once;
                             // the rest leans the body on its springs and bars.
  camber: [-1.0, -0.6],      // deg static, front, rear (top of the tyre toward the car)
  camberGain: [0.55, 0.65],  // share of body roll the suspension geometry takes back out
  tyre: {
    mu: 1.2,             // sideways friction
    muLong: 1.32,        // along the tyre
    rearGrip: 1.12,      // wider rears (305 mm rear vs. 245 mm front section)
    loadSensitivity: 0.12,
    peakSlip: 0.11,      // rad: slip angle of most grip
    peakRatio: 0.1,      // slip ratio of most grip
    slideGrip: 0.86,     // fully sliding vs. peak
    relaxation: 0.45,    // m of rolling for sideways force to build
    camberThrust: 0.075, // rad of slip angle each rad of lean is worth (leaning tyres push)
    camberLoss: 18,      // grip lost per rad² of lean away from the best lean
    bestLean: 0.03,      // rad: a tyre grips best leaning slightly into its own force
    rolling: 0.012,      // rolling resistance coefficient (at a crawl)
    rollingSpeed: 44.4,  // m/s: it doubles by this speed (160 km/h; Wong, Theory of Ground
                         // Vehicles: f = f0·(1 + V/160 km/h) for passenger tyres)
  },
  // Tyre heat. Sliding and flexing heat the tread; air cools it, faster with speed.
  // Grip is best in a warm window, a little lower cold, and falls away overheated.
  heat: {
    ambient: 24,         // °C
    start: 60,           // °C at the start (warmed, not fully up to temperature)
    window: [75, 100],   // °C of full grip
    capacity: 4200,      // J/K: tread heat capacity per tyre
    cool: [20, 2.6],     // W/K: still air + per m/s of rolling speed
    slideShare: 0.4,     // share of sliding power that stays in the tread
    cold: 0.09,          // grip lost 45 °C below the window
    hot: 0.3,            // grip lost 50 °C above it
  },
  wheelInertia: 1.2,     // kg·m² per wheel (wheel, tyre, brake disc)
  engine: {
    idle: 900,
    redline: 8400,
    inertia: 0.22,       // kg·m² (crank, flywheel, clutch)
    // rpm → N·m at full throttle. A torquey engine: a big, flat midrange (800 N·m from
    // 3500 to 5000 rpm, was 608) that eases off up top: ~650 hp (485 kW) at ~7000 rpm.
    torque: [[0, 400], [1000, 500], [2000, 660], [3000, 780], [3500, 800], [5000, 800], [6000, 760], [7000, 660], [8000, 560], [8400, 520], [9000, 0]],
    friction: [35, 0.02],  // engine braking: N·m + N·m per rpm, throttle off (~145 N·m at 5500 rpm)
  },
  gears: [3.15, 2.18, 1.57, 1.19, 0.94, 0.76],
  reverse: 3.0,
  finalDrive: 4.18,
  efficiency: 0.86,
  shiftTime: 0.16,       // s with the clutch open
  // The clutch comes back in over clutchIn seconds after a shift, able to carry up to
  // clutchTorque. Any difference between engine and gearbox speed goes through it, so
  // a downshift without a throttle blip drags the rear wheels (they have to spin the
  // engine up: compression lock), and a matched blip (heel-toe) makes it seamless.
  clutchTorque: 950,     // N·m at the crank
  clutchIn: 0.25,        // s
  upshiftRpm: 8000,
  rpmCaps: [0, 3000, 4000, 5000, 6000, 7000], // the driver's rev caps, in turn (R); 0 = off
  downshiftRpm: 2200,    // low, so it holds 2nd through slow corners instead of dropping to 1st
  // Clutch-pack limited-slip diff: the clutches can carry at most preload + a share
  // of the torque going through it, from the faster rear wheel to the slower one.
  // Accelerating it locks harder (traction, power oversteer); on a lift it locks less
  // (the car rotates on turn-in instead of being pushed straight).
  diff: { preload: 80, accel: 0.3, decel: 0.12 },
  brakeTorque: 8600,     // N·m, all four at full pedal
  brakeFront: 0.68,      // share of brake torque at the front (road-car bias: stable when braking in a turn)
  absSlip: 1.15,         // ABS holds a braked wheel this far past peak slip
  handbrakeTorque: 2600, // N·m per rear wheel
  steerLock: 0.6,        // rad (~34°)
  steerOut: 1.6,         // rad/s winding lock on (full lock in ~0.4 s: quick hands on a quick rack)
  // A key can't be pressed "a bit", so by default a held key asks for an amount of
  // slip at the front tyres: how far the wheels point past the way the front of the
  // car is actually rolling (what a driver modulates by feel). Tapped, a little; held,
  // the slip of peak grip; held on past overdriveAfter, it winds on toward full lock.
  // Below feelSpeed the keys turn the wheels directly. G switches to direct steering.
  feelSlip: 0.13,        // rad of front slip with the key held (peak grip is ~0.11 + lean)
  feelRamp: 0.3,         // s of holding to get there
  overdriveAfter: 0.8,   // s held before it winds on further, past the peak
  overdriveRate: 0.15,   // rad/s of extra slip while held on
  feelSlipMax: 0.24,     // rad: as far past the rolling direction as a held key goes (sliding)
  feelSpeed: [3, 13],    // m/s: direct below the first, slip steering above the second
  steerFollow: 4,        // rad/s the hands follow the front's changing direction (in a slide)
  counterSlip: 0.03,     // rad of front slip a countersteer asks for: wheels pointed where the
                         // car is going, a touch past (more the longer it's held)
  ackermann: 0.5,        // share of full Ackermann (0 = parallel); the inside wheel scrubs less at the limit
  steerIn: 3.5,          // rad/s back toward and through centre
  // Keys off, the wheel comes back to centre (and stops there: it never countersteers
  // by itself).
  returnRate: 4,         // 1/s: how fast it comes back
  returnMax: 1.5,        // rad/s at most (about ¼ s from full lock)
  // Aero. The frontal and side areas are the car's own, measured from its model
  // (aero.js) and scaled to the real car's length (len); the coefficients are the real
  // car's (specs.js). Without a model (or cd) the fixed areas below stand in.
  cd: 0,                 // drag coefficient, air from ahead (× the measured frontal area)
  len: 0,                // m: the real car's length (the model is scaled to it for the areas)
  // Side-on air (a slide). Side force on the side area: cySide broadside, rising faster
  // at small yaw (cyGain: a car is a lifting body in yaw). It pushes ahead of the side
  // area's centre at small yaw (copAhead × wheelbase: cars are weathercock-unstable, a
  // slide wants to grow) and at the centre broadside. Spread along the car, it also
  // damps rotation (the nose and tail meet opposite crossflow). Drag along the car rises
  // with yaw (yawDrag). Mid-range textbook values (Hucho; SAE 2016-01-1620): side force
  // ~2.5/rad and yaw moment ~0.5/rad on frontal area × wheelbase; the top of the range
  // spun light rear-engined cars on a held key at 150 km/h (car-aero skill, held150).
  cySide: 0.85,
  cyGain: 0.5,
  copAhead: 0.12,
  yawDrag: 2,
  cdA: 0.67,             // m²: fallback drag area (cd × frontal area)
  cdASide: 3.2,          // m²: fallback side-on
  clA: 0.3,              // m²: downforce coefficient × area (negative: the body lifts)
                         // (specs.js sets clAF / clAR, front and rear, with garage aero added)
  aeroHeight: 0,         // 1/m: downforce gained per metre an axle sits below its rest height
                         // (underbody and diffuser working harder closer to the road)
  draftDrag: 0.4,        // share of the drag gone when right in another car's wake (s.draft = 1)
  draftDown: 0.25,       // share of the downforce gone there
  aeroFront: 0.45,       // share of downforce on the front axle
  drive: 'RWD',          // RWD | FWD | AWD (specs.js sets each car's own)
  awdSplit: 0.5,         // AWD: share of drive to the front axle
  awdCouple: 0.5,        // AWD: how hard the centre coupling holds the axles together
};
// Each car's own spec (specs.js buildSpec) is car.userData.spec; this is the fallback.
export const SPEC = BASE_SPEC;

const T = BASE_SPEC.tyre;
// Tyre curve over combined slip (1 = peak): rises to 1, settles to slideGrip.
const C = 2 - (2 / Math.PI) * Math.asin(T.slideGrip);
const B = Math.tan(Math.PI / (2 * C));
const tyreCurve = (x) => Math.sin(C * Math.atan(B * x));
const SLOPE = B * C;
const tyreSlope = (x) => (Math.cos(C * Math.atan(B * x)) * C * B) / (1 + B * B * x * x);
const clamp = THREE.MathUtils.clamp;
const RPM = 60 / (2 * Math.PI); // rad/s → rpm
const H = BASE_SPEC.heat;
const FIRM = { name: 'asphalt', grip: 1, rolling: 0, drag: 0 };
// Grip vs tread temperature: 1 across the window, easing off either side.
function heatGrip(temp) {
  const [lo, hi] = H.window;
  if (temp < lo) return Math.max(0.8, 1 - H.cold * ((lo - temp) / 45) ** 2);
  if (temp > hi) return Math.max(0.55, 1 - H.hot * ((temp - hi) / 50) ** 2);
  return 1;
}

// cap: the driver's own rev limit (0 = none), a soft fuel cut over its last 150 rpm.
function engineTorque(E, rpm, throttle, cap = 0) {
  const fr = E.friction[0] + E.friction[1] * rpm;
  if (rpm >= E.redline) return -fr; // fuel cut at the limiter
  if (cap > 0) throttle *= clamp((cap - rpm) / 150, 0, 1);
  const tq = E.torque;
  let full = 0;
  for (let i = 1; i < tq.length; i++) {
    if (rpm <= tq[i][0]) {
      const [r0, t0] = tq[i - 1];
      const [r1, t1] = tq[i];
      full = t0 + ((t1 - t0) * (rpm - r0)) / (r1 - r0);
      break;
    }
  }
  return throttle * full - (1 - throttle) * fr;
}

export function createDriver(car, pose = {}) {
  const parts = car.userData;
  // This car's own figures (mass, engine, gearing, drive layout...): specs.js.
  const SPEC = parts.spec ?? BASE_SPEC;
  const T = SPEC.tyre;
  const body = parts.parts.body ?? null;
  const baseRot = body ? body.rotation.clone() : null;
  let shownHeave = 0; // how far the body has been moved up/down from where it was
  const wheels = parts.wheels;
  const pivots = parts.frontPivots;

  // Geometry from the wheels themselves: z forward, x sideways (car local).
  const zs = wheels.map((w) => w.position.z);
  const zFront = Math.max(...zs);
  const zRear = Math.min(...zs);
  const wheelbase = Math.max(2, zFront - zRear);
  const zCg = zRear + wheelbase * SPEC.frontWeight; // weight split sets where the CG sits
  // The CG sits midway between the wheels sideways. A model whose wheels are a few cm
  // off its own x = 0 would otherwise get uneven lever arms and yaw itself under power.
  const xCg = wheels.reduce((t, w) => t + w.position.x, 0) / wheels.length;
  const track = Math.max(1.2, (2 * wheels.reduce((t, w) => t + Math.abs(w.position.x - xCg), 0)) / wheels.length);
  // A car narrower or wider than the one this was tuned on can ask to drive like it
  // (cars.js MODELS[].physics.likeTrack: that car's track, m). Roll stiffness, CG height
  // and roll centres then scale with this car's own track, so the share of its weight
  // that moves across per g, how far it leans per g and the front/rear balance all come
  // out as they were tuned. Its own wheelbase still sets how quickly it rotates.
  const likeTrack = parts.model?.physics?.likeTrack;
  const widthScale = likeTrack ? track / likeTrack : 1;
  const cgHeight = SPEC.cgHeight * widthScale;
  const rollCentre = SPEC.rollCentre.map((h) => h * widthScale);
  const rollScale = 1 / (widthScale * widthScale); // roll stiffness goes as track²
  // The diff steadies the car by holding the rear wheels together: its clutches' force
  // acts over the track, against a speed difference that also grows with the track, so
  // like roll stiffness it goes as track². A narrower car's clutches hold that much harder.
  const diff = Object.fromEntries(Object.entries(SPEC.diff).map(([k, v]) => [k, v * rollScale]));
  const diffFront = Object.fromEntries(Object.entries(SPEC.diffFront ?? SPEC.diff).map(([k, v]) => [k, v * rollScale]));
  const radius = parts.tuning?.wheelBase?.[0]?.radius ?? 0.34;
  const m = SPEC.mass;
  const Iyaw = SPEC.yawInertia * m * wheelbase * wheelbase;
  const Ipitch = SPEC.pitchInertia * m * wheelbase * wheelbase;
  const Iroll = SPEC.rollInertia * m * track * track;
  const nominal = (m * G) / 4;

  const tyres = wheels.map((w) => {
    const front = w.position.z > (zFront + zRear) / 2;
    const Nst = (m * G * (front ? SPEC.frontWeight : 1 - SPEC.frontWeight)) / 2;
    const cornerMass = Nst / G;
    const k = cornerMass * (2 * Math.PI * SPEC.springHz[front ? 0 : 1]) ** 2;
    return {
      f: w.position.z - zCg,  // ahead of the CG
      s: w.position.x - xCg,  // toward +side (car local +x), from the CG
      front,
      Nst,
      k,
      cornerMass,
      c: 2 * SPEC.damping * Math.sqrt(k * cornerMass),
      arb: SPEC.antiRoll[front ? 0 : 1],
      other: null,            // the tyre across the axle
      load: Nst,
      spring: Nst,            // the part of the load the spring/damper/bar carries
      temp: SPEC.heat.start,  // tread °C
      lean: 0,                // rad, top of the tyre toward +side
      fy: 0,
      mw: 1,
      surf: FIRM,             // the surface under this tyre
      wx: w.position.x,       // where the wheel sits on the model (local)
      wz: w.position.z,
      alpha: 0,               // relaxed slip angle
      fyw: 0, an: 0,          // last step's sideways force (wheel frame) and normalised slip
      kn: 0,
      work: 0,
      u: 0,                   // tread speed, m/s
      F: 0,
      D: 0,
      cx: 0,
      cy: 0,
      v: 0,
      steer: 0,
      spin: 0,
    };
  });
  for (const t of tyres) t.other = tyres.find((o) => o !== t && o.front === t.front) ?? t;
  const rears = tyres.filter((t) => !t.front);
  const fronts = tyres.filter((t) => t.front);
  // Drive layout: which wheels the engine turns, and each one's share of its torque.
  // AWD splits it between the axles (a centre coupling, below, holds them together).
  const layout = SPEC.drive ?? 'RWD';
  const frontShare = layout === 'FWD' ? 1 : layout === 'AWD' ? SPEC.awdSplit : 0;
  for (const t of tyres) {
    const axle = t.front ? frontShare : 1 - frontShare;
    t.share = axle / (t.front ? fronts.length : rears.length);
    t.driven = t.share > 0;
  }
  const driven = tyres.filter((t) => t.driven);
  const frontArm = Math.max(...tyres.map((t) => t.f));
  const rearArm = Math.min(...tyres.map((t) => t.f));
  // The air's view of this car (aero.js), at the real car's size.
  const shape = measureShape(car), scale = SPEC.len && shape.bodyLen ? SPEC.len / shape.bodyLen : 1;
  const aero = {
    area: shape.front * scale * scale, sideArea: shape.side * scale * scale, scale,
    cdA: (SPEC.cd && shape.front ? SPEC.cd * shape.front * scale * scale : SPEC.cdA) + (SPEC.cdAExtra ?? 0),
    cdASide: shape.side ? SPEC.cySide * shape.side * scale * scale : SPEC.cdASide,
    // The side area's centre, from the CG (where broadside air pushes), and its spread
    // along the car (strip theory: L²/12 of rotation damping).
    copArm: shape.side ? shape.sideZ - zCg : 0,
    spread: shape.side ? (shape.length * shape.length) / 12 : 0,
  };
  // Front pivots → their tyre (by side).
  const pivotTyre = pivots.map((p) => tyres.find((t) => t.front && Math.sign(t.s) === Math.sign(p.position.x - xCg || 1)) ?? tyres[0]);

  const s = {
    heading: pose.heading ?? car.rotation.y,
    vel: new THREE.Vector2(pose.vx ?? 0, pose.vz ?? 0), // world x/z velocity, m/s
    yaw: 0,         // yaw rate, rad/s
    steer: 0,       // steering angle (rad) before Ackermann
    speed: 0,       // forward speed, m/s
    slip: 0,        // sideways speed, m/s
    accel: 0,       // forward acceleration, m/s²
    lateral: 0,     // sideways acceleration, m/s²
    heave: 0, pitch: 0, roll: 0, // body on its springs: m, rad (nose up +), rad (+side up +)
    heaveV: 0, pitchV: 0, rollV: 0,
    hop: 0, hopV: 0, // the whole car off the ground (m, m/s): ridden up a rock
    gear: 1,        // -1 reverse, 0 neutral, 1..6
    auto: true,     // automatic shifting until you shift yourself
    abs: false,     // ABS (off for now: the brakes can lock a wheel; B turns it on)
    tc: false,      // traction control (off for now; T turns it on)
    rpm: SPEC.engine.idle,
    shifting: 0,    // s left with the clutch open
    setup: 'oversteer', // suspension setup (SPEC.setups)
    rpmCap: 0,      // driver-set rev limit while driving (0 = off): caps the torque you put down
    steerMode: 'feel', // 'feel': held keys ask for front slip; 'direct': keys set the wheel angle
    steerDir: 0,    // which way a steering key is held
    steerHold: 0,   // s it has been held
    counterLatch: false, // a countersteer under way (stays one through the swing back)
    revMatch: false, // aid: the gearbox blips the throttle on downshifts itself
    braking: 0,     // brake pedal actually braking, 0..1 (brake lights)
    blipArmed: true, // a fresh throttle press while braking can ask the automatic for a downshift
    sync: false,    // clutch slipping back in after a shift
    clutchT: 0,     // s since the clutch started coming back in
    clutchSlip: 0,  // rpm: engine minus gearbox while it does
    tcCut: 1,
    loads: tyres.map(() => 1),   // each tyre's load vs. a quarter of the car's weight
    temps: tyres.map(() => SPEC.heat.start), // tread °C
    tempGrip: tyres.map(() => 1),
    surfaces: tyres.map(() => 'asphalt'),
    hit: 0,         // deepest barrier contact this frame (m), 0 if none
    marks: tyres.map(() => 0),   // how hard each tyre is sliding, 0..1
    wheelSpeeds: tyres.map(() => 0),
    tyreForces: tyres.map(() => new THREE.Vector2()), // world x/z, N
    netForce: new THREE.Vector2(),                    // world x/z, N
    aero: { drag: 0, side: 0, yaw: 0, downF: 0, downR: 0 }, // N: drag (car frame), side force, yaw moment (N·m), downforce per axle
    netCar: new THREE.Vector2(),                      // the same in the car's frame (forward, +side)
    mass: SPEC.mass,
    yawInertia: Iyaw,  // kg·m², for impulses from outside (car-to-car contact)
    draft: 0,          // 0..1: how deep in another car's wake (less drag)
    weightX: 0, weightZ: 0,
    understeer: 0,
    // Read-only, for scoring (drift.js); nothing in the physics reads them back:
    frontAlpha: 0, rearAlpha: 0, // each axle's mean tyre slip angle, rad (rear > front: oversteer)
    frontWork: 0, rearWork: 0, // each axle's mean combined slip / its peak (> 1: past grip, sideways and along together)
    rearDriven: rears.some((t) => t.driven), // the engine turns the rear wheels (RWD, AWD)
    input: {},
    wheelbase,
    redline: SPEC.engine.redline,
  };
  if (pose.x !== undefined) car.position.set(pose.x, car.position.y, pose.z);
  car.rotation.y = s.heading;

  const ratio = (g) => (g > 0 ? SPEC.gears[g - 1] : g < 0 ? -SPEC.reverse : 0) * SPEC.finalDrive;
  // The gearbox turns at the driven wheels' (torque-weighted) speed.
  const wheelRpm = (g) => ((tyres.reduce((a, t) => a + t.u * t.share, 0) / radius) * ratio(g)) * RPM;

  function shiftTo(g) {
    g = clamp(g, -1, SPEC.gears.length);
    if (g === s.gear) return;
    s.gear = g;
    s.shifting = SPEC.shiftTime;
    s.clutchT = 0;
  }

  const axleFy = [0, 0]; // last step's sideways tyre force per axle (front, rear), N

  // The road's slope and vertical curve under the car (flat if the world has none).
  const slope = { on: false, gx: 0, gz: 0, hxx: 0, hxz: 0, hzz: 0 };
  function readSlope() {
    const g = world.ground?.(car.position.x, car.position.z);
    slope.on = !!g;
    if (g) Object.assign(slope, { gx: g.gx, gz: g.gz, hxx: g.hxx, hxz: g.hxz, hzz: g.hzz });
  }
  // Sit the car on the road: at its height, pitched and rolled with its slope.
  function poseOnGround() {
    const g = world.ground?.(car.position.x, car.position.z);
    if (!g) return;
    const fx = Math.sin(s.heading), fz = Math.cos(s.heading);
    car.rotation.order = 'YXZ';
    car.position.y = g.y + s.hop;
    car.rotation.x = -Math.atan(g.gx * fx + g.gz * fz);
    car.rotation.z = Math.atan(g.gx * fz - g.gz * fx);
  }

  function step(dt, input) {
    const fwd = new THREE.Vector2(Math.sin(s.heading), Math.cos(s.heading));
    const side = new THREE.Vector2(fwd.y, -fwd.x);
    const vf = s.vel.dot(fwd);
    const vl = s.vel.dot(side);
    const r = s.yaw;
    const thr = input.throttle || 0;
    const brk = input.brake || 0;
    // In reverse, S is the accelerator and W the brake.
    const go = (s.gear < 0 ? brk : thr) * s.tcCut;
    const stop = s.gear < 0 ? thr : brk;
    s.braking = stop; // brake pedal actually braking (for the brake lights)

    // ---- Drivetrain: engine → clutch → gearbox → diff ----
    const E = SPEC.engine;
    const gr = ratio(s.gear);
    let driveTorque = 0;   // at the rear axle, N·m
    let engineInertia = 0; // the engine's inertia as the rear wheels feel it
    const open = gr === 0 || s.shifting > 0 || input.handbrake;
    if (open) {
      // Clutch pedal down: the engine spins free on its own torque against its own
      // inertia (a blip revs it up in a blink; off the throttle it falls on its friction).
      // With the rev-match aid on, the box blips for you; off, a downshift needs your
      // own blip (heel-toe), automatic or manual.
      if (s.revMatch && gr !== 0 && !input.handbrake) s.rpm += (clamp(wheelRpm(s.gear), E.idle, E.redline) - s.rpm) * (1 - Math.exp(-dt * 30));
      // The rev cap holds here too (no flare between gears), but not on the brakes,
      // so a heel-toe blip is still yours to place.
      else s.rpm += (engineTorque(E, s.rpm, go, stop > 0.05 ? 0 : s.rpmCap) / E.inertia) * dt * RPM;
      s.rpm = clamp(s.rpm, E.idle, E.redline + 300);
      s.sync = gr !== 0 && !input.handbrake;
    } else if (s.sync) {
      // Clutch coming back in after a shift: friction between engine and gearbox, its
      // grip ramping up. What it carries goes to the rear wheels: + drives, - drags.
      s.clutchT += dt;
      const cap = SPEC.clutchTorque * clamp(s.clutchT / SPEC.clutchIn, 0, 1);
      const rpmW = wheelRpm(s.gear);
      const te = engineTorque(E, s.rpm, go, s.rpmCap);
      const wE = s.rpm / RPM, wD = rpmW / RPM;
      const Id = (driven.length * SPEC.wheelInertia) / (gr * gr); // driven wheels, seen at the crank
      const need = (wE + (te / E.inertia) * dt - wD) / (dt * (1 / E.inertia + 1 / Id));
      const tc = clamp(need, -cap, cap);
      s.rpm = clamp((wE + ((te - tc) / E.inertia) * dt) * RPM, E.idle * 0.8, E.redline + 1500);
      driveTorque = tc * gr * SPEC.efficiency;
      s.clutchSlip = s.rpm - rpmW;
      // Locked up (or down where the pull-away clutch model takes over): done.
      if ((cap >= SPEC.clutchTorque && Math.abs(need) <= cap && Math.abs(s.clutchSlip) < 200) || rpmW < E.idle + 300 || s.rpm < E.idle + 200) { s.sync = false; s.clutchSlip = 0; }
    } else {
      // The clutch engages progressively with how fast the driveline turns: fully in
      // once the wheels turn the engine at its bite point, fully slipping at idle and
      // below (pulling away, or wheels slowed or reversed in a slide). In between,
      // engine speed, torque passed on and the engine inertia the wheels feel all
      // blend smoothly, so nothing changes in a single step.
      const rpmW = wheelRpm(s.gear); // + when the wheels turn the way this gear drives (R included)
      const bite = E.idle + 250 + go * 1700;
      const held = go > 0 ? bite : E.idle; // where a slipping clutch lets the engine sit
      const lock = clamp((rpmW - E.idle + (go > 0 ? 0 : 250)) / (held - E.idle + 250), 0, 1);
      const engaged = lock * lock * (3 - 2 * lock);
      s.rpm = Math.max(E.idle * 0.9, engaged * rpmW + (1 - engaged) * held);
      // Slipping, the clutch passes the engine's torque on while the throttle is open;
      // with it shut the clutch opens, so a parked car doesn't creep or stall.
      const passed = go > 0 ? 1 : engaged;
      driveTorque = engineTorque(E, s.rpm, go, s.rpmCap) * gr * SPEC.efficiency * passed;
      engineInertia = E.inertia * gr * gr * engaged;
    }

    // ---- Aero ----
    // Drag opposes the car's actual velocity, its size set by the full speed and by
    // how much of the car faces the air (nose-on vs. side-on). Downforce needs air
    // flowing from the front.
    const speed = Math.hypot(vf, vl);
    // In another car's wake (s.draft 0..1, set by whoever knows where the other cars
    // are: race/race.js) the air arrives already moving: less drag, and a little less
    // downforce too.
    const wake = 1 - SPEC.draftDrag * s.draft;
    const sinB = speed > 1 ? vl / speed : 0, cos2 = 1 - sinB * sinB;
    const dragX = -0.5 * AIR * aero.cdA * wake * (1 + SPEC.yawDrag * sinB * sinB) * speed * vf;
    const copArm = aero.copArm + SPEC.copAhead * wheelbase * cos2;
    const kSide = 0.5 * AIR * aero.cdASide * (1 + SPEC.cyGain * cos2) * speed;
    const dragY = -kSide * (vl + r * copArm); // the crossflow where it pushes
    const yawAero = copArm * dragY - kSide * r * aero.spread;
    // Downforce per axle (its share: aeroFront), each a little stronger as that end
    // sits lower (underbody / diffuser): a car squatting or diving shifts its balance.
    const q = 0.5 * AIR * (1 - SPEC.draftDown * s.draft) * vf * vf;
    const nearer = (dz) => clamp(1 - SPEC.aeroHeight * dz, 0.8, 1.25);
    const downF = q * (SPEC.clAF ?? SPEC.clA * SPEC.aeroFront) * nearer(s.heave + s.pitch * frontArm);
    const downR = q * (SPEC.clAR ?? SPEC.clA * (1 - SPEC.aeroFront)) * nearer(s.heave + s.pitch * rearArm);
    const down = downF + downR;
    s.aero.drag = dragX; s.aero.side = dragY; s.aero.yaw = yawAero; s.aero.downF = downF; s.aero.downR = downR;

    // ---- Tyres ----
    let Fx = 0;
    let Fy = 0;
    let M = 0;
    let under = 0;
    let rearKn = 0;
    // ---- Steering ----
    const key = input.steer || 0;
    if (Math.abs(key) > 0.01) {
      if (Math.sign(key) !== s.steerDir) { s.steerDir = Math.sign(key); s.steerHold = 0; s.counterLatch = false; }
      s.steerHold += dt;
      const direct = key * SPEC.steerLock;
      let target = direct;
      let follow = 0, feelW = 0, countering = false;
      if (s.steerMode === 'feel' && !input.direct) {
        // Where the front tyres are rolling, relative to the car (+ = left).
        let px = 0, py = 0;
        for (const t of fronts) { px += vf - r * t.s; py += vl + r * t.f; }
        const w = clamp((px / fronts.length - SPEC.feelSpeed[0]) / (SPEC.feelSpeed[1] - SPEC.feelSpeed[0]), 0, 1);
        if (w > 0) {
          const rolling = Math.atan2(py, px);
          const ramp = clamp(s.steerHold / SPEC.feelRamp, 0, 1);
          const over = Math.max(0, s.steerHold - SPEC.overdriveAfter) * SPEC.overdriveRate;
          // Countersteering (the key toward the side the rear is sliding out to, or the car
          // is still travelling to): point the wheels where the car is going, a touch past,
          // as a driver does. Not where the front axle is going: once the car swings back,
          // its own rotation sweeps the front sideways, and chasing that holds big lock on
          // through the swing and whips the car the other way. So the lock comes off as
          // the slide dies.
          let rx = 0, ry = 0;
          for (const t of rears) { rx += vf - r * t.s; ry += vl + r * t.f; }
          const rearSlide = Math.atan2(ry, Math.abs(rx));
          const travel = Math.atan2(vl, Math.abs(vf));
          // Once a countersteer has begun, it stays one while the car still travels toward the
          // key's side (the rear may already be swinging back); a plain corner never starts one.
          countering = (Math.abs(rearSlide) > 0.03 && Math.sign(key) === Math.sign(rearSlide)) || (s.counterLatch && Math.abs(travel) > 0.03 && Math.sign(key) === Math.sign(travel));
          s.counterLatch = countering;
          const slip = countering ? ramp * SPEC.counterSlip + over : ramp * SPEC.feelSlip + over;
          const feel = (countering ? travel : rolling) + key * Math.min(slip, SPEC.feelSlipMax);
          target = clamp((1 - w) * direct + w * feel, -SPEC.steerLock, SPEC.steerLock);
          follow = w * SPEC.steerFollow;
          feelW = w;
        }
      }
      const outward = Math.abs(target) > Math.abs(s.steer) && Math.sign(target) === Math.sign(s.steer || target);
      let rate = Math.max(outward ? SPEC.steerOut : SPEC.steerIn, follow);
      // Turning with the rotation, the hands hold the wheel: a held key winds it on as
      // the car turns in, but doesn't unwind it by itself if the rear steps out (braking,
      // lifting, power): the fronts lose angle to the road and steady the car, as with a
      // real wheel. Countersteering, the hands let it come back as the slide recovers.
      if (!countering && Math.sign(key) * (target - s.steer) < 0) rate = (1 - feelW) * SPEC.steerIn;
      s.steer += clamp(target - s.steer, -rate * dt, rate * dt);
      // A held key never turns the wheels the other way: holding D (right) can't wind
      // on left lock by itself when the rear steps out. The wheel only comes back to
      // centre, and countersteering is the other key, yours to press. (A countersteer
      // still unwinds as the slide comes back, as your hands would.)
      if (feelW > 0 && Math.sign(s.steer) === -Math.sign(key)) s.steer = (1 - feelW) * s.steer;
    } else {
      s.steerDir = 0;
      s.steerHold = 0;
      s.counterLatch = false;
      // Keys off: the wheel comes back to centre smoothly and stops there. It never
      // swings past centre into a countersteer by itself: if the rear is sliding, the
      // car keeps rotating until you countersteer (the other key) or ease the throttle.
      const before = s.steer;
      s.steer += clamp(-s.steer * SPEC.returnRate, -SPEC.returnMax, SPEC.returnMax) * dt;
      if (Math.sign(s.steer) !== Math.sign(before)) s.steer = 0;
    }
    const tanD = Math.tan(s.steer);
    for (const t of tyres) {
      // Load: static share + what the spring, damper and anti-roll bar push now.
      const dz = s.heave + s.pitch * t.f + s.roll * t.s;
      const dzV = s.heaveV + s.pitchV * t.f + s.rollV * t.s;
      const dzO = s.heave + s.pitch * t.other.f + s.roll * t.other.s;
      const sgn = Math.sign(t.s) || 1;
      const axle = t.front ? 0 : 1;
      t.spring = t.Nst - t.k * dz - t.c * dzV - t.arb * (dz - dzO);
      // Out of travel: the bump stop takes over, very stiff.
      t.spring += SPEC.bumpStop * Math.max(0, -dz - SPEC.travel);
      // Through the roll centre: transferred at once, without leaning the body.
      const links = (-axleFy[axle] * rollCentre[axle] * sgn) / track;
      t.load = s.hop > 0.01 ? 0 : Math.max(0, t.spring + links); // (in the air: nothing to grip)
      let grip = T.mu * (t.front ? 1 : T.rearGrip) * t.load * Math.max(0.5, 1 - T.loadSensitivity * (t.load / nominal - 1));
      grip *= heatGrip(t.temp) * t.surf.grip;

      // Camber: static lean plus the share of body roll the geometry lets through.
      // (Body roll + lifts the +side, leaning the body and its wheels toward -side.)
      t.lean = SPEC.camber[axle] * DEG * sgn - s.roll * (1 - SPEC.camberGain[axle]);

      // Steering with Ackermann: each front wheel aims at the same turn centre.
      // Partial Ackermann: between parallel (both wheels at s.steer) and full Ackermann.
      t.steer = t.front ? s.steer + SPEC.ackermann * (Math.atan2(wheelbase * tanD, wheelbase - t.s * tanD) - s.steer) : 0;
      if (t.front && Math.abs(t.steer) > Math.PI / 2) t.steer -= Math.sign(t.steer) * Math.PI;

      // Contact patch velocity: car frame, then wheel frame.
      const px = vf - r * t.s;
      const py = vl + r * t.f;
      const c = Math.cos(t.steer);
      const sn = Math.sin(t.steer);
      const wx = px * c + py * sn;
      const wy = -px * sn + py * c;

      // Slip angle, relaxed over the tyre's relaxation length.
      const roll = Math.max(Math.abs(wx), 1.5);
      const target = Math.atan2(wy, roll);
      // Past the grip peak the patch is mostly sliding and the force follows at once:
      // the relaxation length shrinks with the curve's local stiffness.
      const sigma = T.relaxation * clamp(tyreSlope(t.work) / SLOPE, 0.12, 1);
      t.alpha += (target - t.alpha) * (1 - Math.exp((-roll / sigma) * dt));
      // Slip ratio.
      const vRef = Math.max(Math.abs(wx), 3);
      const kn = (t.u - wx) / vRef / T.peakRatio;
      // A leaning tyre pushes toward the side its top leans (camber thrust), the same
      // as a little extra slip angle, so it shares the same grip limit.
      // It comes from the tread rolling through a leaned contact patch, so it fades
      // out as the wheel stops rolling.
      const an = (t.alpha - T.camberThrust * t.lean * clamp(Math.abs(wx) / 3, 0, 1)) / T.peakSlip;
      const rho = Math.hypot(kn, an);
      // Grip with lean: best leaning slightly into its own sideways force; any lean
      // costs a little grip along the tyre (braking, traction).
      const latShare = (an * an) / (rho * rho + 1e-9);
      const into = t.lean * (an > 0 ? -1 : 1);
      grip *= Math.max(0.8, latShare * (1 - T.camberLoss * (into - T.bestLean) ** 2) + (1 - latShare) * (1 - 15 * t.lean * t.lean));
      const k = rho > 1e-6 ? tyreCurve(rho) / rho : SLOPE;
      const fx = grip * T.muLong * k * kn;
      const fy = -grip * k * an;
      let cx = fx * c - fy * sn;
      let cy = fx * sn + fy * c;
      // Loose surfaces (gravel, grass) also drag on the tyre as it ploughs through,
      // against the way the contact patch is moving.
      if (t.surf.drag > 0) {
        const vp = Math.hypot(px, py);
        if (vp > 1e-3) {
          const f = (t.surf.drag * t.load * Math.min(1, vp / 1.5)) / vp;
          cx -= f * px;
          cy -= f * py;
        }
      }
      Fx += cx;
      Fy += cy;
      M += t.f * cy - t.s * cx;
      t.cx = cx;
      t.cy = cy;
      t.F = fx;
      // How steeply this tyre's drive force changes with its wheel speed, from the
      // curve itself: steep while gripping, easing through the peak, ~0 when sliding.
      // (Used to step the wheel stably; it varies smoothly, with no cut-off.)
      const dk = rho > 1e-6 ? (tyreSlope(rho) * rho - tyreCurve(rho)) / (rho * rho) : 0;
      t.D = Math.max(0, grip * T.muLong * (k + (kn * kn * dk) / Math.max(rho, 1e-6))) / (vRef * T.peakRatio);
      t.v = wx;
      t.kn = kn;
      t.work = rho;
      t.fy = cy;
      t.fyw = fy; // sideways force in the wheel's own frame (for the steering)
      t.an = an;
      // Tread heat: frictional power of the sliding (along and across the tyre) plus
      // carcass flex while rolling; cooled by air, more the faster it rolls.
      const slideP = Math.abs(fx * (t.u - wx)) + Math.abs(fy * wy);
      const flexP = T.rolling * t.load * Math.abs(wx);
      const coolP = (H.cool[0] + H.cool[1] * Math.abs(wx)) * (t.temp - H.ambient);
      t.temp += ((H.slideShare * slideP + flexP - coolP) / H.capacity) * dt;
      if (t.front) under = Math.max(under, Math.abs(an));
      if (t.driven && t.u - wx > 1) rearKn = Math.max(rearKn, kn);
      // TC counts a driven wheel as spinning only past peak slip AND a real slip speed: near a
      // standstill the ratio alone flags a few cm/s of creep and would choke the launch.
    }
    axleFy[0] = fronts.reduce((a, t) => a + t.fy, 0);
    axleFy[1] = rears.reduce((a, t) => a + t.fy, 0);
    Fx += dragX;
    Fy += dragY;
    M += yawAero;
    s.netCar.set(Fx, Fy);

    // ---- Wheels ----
    for (const t of tyres) {
      const I = SPEC.wheelInertia + engineInertia * t.share;
      const mw = I / (radius * radius) + dt * t.D; // semi-implicit while the tyre grips
      t.mw = mw;
      const drive = (driveTorque * t.share) / radius;
      let u = t.u + (dt * (drive - t.F)) / mw;
      // Brakes, handbrake and rolling resistance resist the wheel turning.
      let resist = SPEC.brakeTorque * stop * (t.front ? SPEC.brakeFront : 1 - SPEC.brakeFront) / 2 / radius;
      if (!t.front && input.handbrake) resist += SPEC.handbrakeTorque / radius;
      resist += (T.rolling * (1 + Math.abs(t.u) / T.rollingSpeed) + t.surf.rolling) * t.load;
      u = Math.sign(u) * Math.max(0, Math.abs(u) - (dt * resist) / mw);
      // ABS on the footbrake only.
      if (s.abs && stop > 0 && !(input.handbrake && !t.front)) {
        const floor = Math.abs(t.v) * (1 - SPEC.absSlip * T.peakRatio);
        if (t.v > 1) u = Math.max(u, floor);
        if (t.v < -1) u = Math.min(u, -floor);
      }
      t.u = u;
    }
    // Limited-slip diff: its clutches pass torque from the faster rear wheel to the
    // slower, up to what they can carry (Coulomb friction: it locks fully if that is
    // enough to hold the wheels together, otherwise slips at its limit).
    // Each driven axle has its own diff (AWD: an open-ish front, the car's own rear).
    const axleDiff = (pair, lsd, share) => {
      if (pair.length !== 2) return;
      const [a, b] = pair;
      const tq = driveTorque * share;
      const cap = ((lsd.preload + (tq >= 0 ? lsd.accel : lsd.decel) * Math.abs(tq)) / radius) * dt;
      const J = clamp((a.u - b.u) / (1 / a.mw + 1 / b.mw), -cap, cap);
      a.u -= J / a.mw;
      b.u += J / b.mw;
    };
    if (frontShare < 1) axleDiff(rears, diff, 1 - frontShare);
    if (frontShare > 0) axleDiff(fronts, layout === 'AWD' ? diffFront : diff, frontShare);
    // AWD centre coupling: a clutch between the axles, holding harder with more torque
    // going through it. It opens on the handbrake (as the real ones do), so the rears
    // can still be locked to rotate the car.
    if (layout === 'AWD' && !input.handbrake) {
      const mF = fronts.reduce((a, t) => a + t.mw, 0), mR = rears.reduce((a, t) => a + t.mw, 0);
      const uF = fronts.reduce((a, t) => a + t.u * t.mw, 0) / mF, uR = rears.reduce((a, t) => a + t.u * t.mw, 0) / mR;
      const cap = ((SPEC.awdCouple * (Math.abs(driveTorque) + 300 * m / 1550)) / radius) * dt;
      const J = clamp((uF - uR) / (1 / mF + 1 / mR), -cap, cap);
      for (const t of fronts) t.u -= J / mF;
      for (const t of rears) t.u += J / mR;
    }

    // Traction control: trims the throttle when the rears spin past their peak.
    if (s.tc) s.tcCut = clamp(s.tcCut + (rearKn > 1.4 ? -10 : 3) * dt, 0.15, 1);
    else s.tcCut = 1;

    // ---- Body: chassis on the road ----
    // On a slope, the part of gravity along the road pulls the car downhill (the tyres'
    // forces above are what hold it, and only they pitch and roll the body).
    let gF = 0, gS = 0;
    if (slope.on) {
      const n = Math.sqrt(1 + slope.gx * slope.gx + slope.gz * slope.gz);
      gF = (-G * (slope.gx * fwd.x + slope.gz * fwd.y)) / n;
      gS = (-G * (slope.gx * side.x + slope.gz * side.y)) / n;
    }
    const ax = Fx / m + gF;
    const ay = Fy / m + gS;
    s.vel.addScaledVector(fwd, ax * dt).addScaledVector(side, ay * dt);
    s.yaw += (M / Iyaw) * dt;
    s.heading += s.yaw * dt;
    car.position.x += s.vel.x * dt;
    car.position.z += s.vel.y * dt;

    // ---- Body on its springs: heave, pitch, roll ----
    // Over a crest the road falls away under the car (lighter on its springs); through a
    // dip it pushes up (heavier): the road's vertical curve times speed squared.
    let Fz = -down;
    if (slope.on) Fz -= m * (s.vel.x * s.vel.x * slope.hxx + 2 * s.vel.x * s.vel.y * slope.hxz + s.vel.y * s.vel.y * slope.hzz);
    let Mp = Fx * cgHeight - (downF * frontArm + downR * rearArm);
    // Only what the roll centres do not carry leans the body.
    let Mr = Fy * cgHeight - axleFy[0] * rollCentre[0] - axleFy[1] * rollCentre[1];
    for (const t of tyres) {
      const dF = t.spring - t.Nst;
      Fz += dF;
      Mp += dF * t.f;
      Mr += dF * t.s;
    }
    s.heaveV += (Fz / m) * dt;
    s.pitchV += (Mp / Ipitch) * dt;
    s.rollV += (Mr / Iroll) * dt;
    s.heave += s.heaveV * dt;
    s.pitch += s.pitchV * dt;
    s.roll += s.rollV * dt;
    // Off the ground (bounced up a rock): it falls, and lands on its springs.
    if (s.hop > 0 || s.hopV > 0) {
      s.hopV -= G * dt;
      s.hop += s.hopV * dt;
      if (s.hop <= 0) { s.heaveV += s.hopV * 0.6; s.hop = 0; s.hopV = 0; }
    }

    // Parked with nothing pressed: settle rather than creep.
    if (!thr && !brk && s.vel.length() < 0.15 && Math.abs(s.yaw) < 0.05) {
      s.vel.set(0, 0);
      s.yaw = 0;
      for (const t of tyres) t.u = 0;
    }
    s.accel = ax;
    s.lateral = ay;
    s.understeer = under;
    s.frontAlpha = fronts.reduce((a, t) => a + Math.abs(t.alpha), 0) / fronts.length;
    s.rearAlpha = rears.reduce((a, t) => a + Math.abs(t.alpha), 0) / rears.length;
    s.frontWork = fronts.reduce((a, t) => a + t.work, 0) / fronts.length;
    s.rearWork = rears.reduce((a, t) => a + t.work, 0) / rears.length;
  }

  // Long frames (a low frame-rate cap, a slow machine) are split into steps of at most
  // 1/60 s, so the car handles the same at 30 fps as at 60.
  function update(dt, input) {
    if (!(dt > 0)) return; // first frame (or a paused tab) has no elapsed time
    dt = Math.min(dt, 1 / 15);
    const n = Math.max(1, Math.ceil(dt * 60 - 0.05));
    for (let i = 0; i < n; i++) tick(dt / n, input);
  }
  function tick(dt, input) {
    s.input = input;
    const fwd = new THREE.Vector2(Math.sin(s.heading), Math.cos(s.heading));
    const side = new THREE.Vector2(fwd.y, -fwd.x);
    const vf = s.vel.dot(fwd);

    // Gears. Stopped: S selects reverse, W selects first.
    const still = s.vel.length() < 0.5;
    if (still && s.gear >= 0 && input.brake > 0 && !input.throttle) shiftTo(-1);
    else if (still && s.gear <= 0 && input.throttle > 0 && !input.brake) shiftTo(1);
    else if (s.auto && s.gear > 0 && s.shifting <= 0) {
      // The automatic shifts on the car's own ground speed, as a gearbox controller does
      // from its wheel-speed sensors (the undriven wheels roll at road speed even sideways):
      // wheelspin can't fool it into a higher gear, wheels locked under braking can't drop
      // it to 1st at speed, and nor can a drift (the speed along the nose falls to cos β of
      // it: on that it went 5 → 1 in 0.6 s mid-slide at 80 km/h). Rolling back: no speed.
      const road = (g) => (((vf > 0 ? s.vel.length() : 0) / radius) * ratio(g)) * RPM;
      const up = s.rpmCap > 0 ? Math.min(SPEC.upshiftRpm, s.rpmCap - 120) : SPEC.upshiftRpm;
      // Heel-toe with the automatic: on the brakes, a fresh blip of the throttle asks
      // for a downshift right then (if the lower gear won't over-rev), and the blip
      // itself revs the engine up to meet it. Brake without blipping and it waits to
      // shift down until the revs are low, where the jolt is small.
      const blip = input.brake > 0.15 && input.throttle > 0.05 && s.blipArmed;
      if (blip && s.gear > 1 && !s.sync && road(s.gear - 1) < SPEC.upshiftRpm - 300) { shiftTo(s.gear - 1); s.blipArmed = false; }
      else if (blip) s.blipArmed = false;
      else if (input.brake > 0.15 && input.throttle > 0.05) { /* holding the blip: no other shifts */ }
      // Kickdown: floored, it drops a gear while the lower one keeps the revs under 75 % of
      // the redline (into the power band), one gear per shift, as an automatic does.
      else if (input.throttle > 0.9 && s.gear > 1 && road(s.gear - 1) < 0.75 * Math.min(up, SPEC.engine.redline)) shiftTo(s.gear - 1);
      // With a rev cap set it shifts up at the cap rather than sitting on it.
      else if (s.rpm > up && road(s.gear) > up - 600 && s.gear < SPEC.gears.length) shiftTo(s.gear + 1);
      else {
        let g = s.gear;
        while (g > 1 && road(g) < SPEC.downshiftRpm && road(g - 1) < up - 700) g--;
        if (g !== s.gear) shiftTo(g);
      }
    }
    if (!(input.throttle > 0.05)) s.blipArmed = true;
    s.shifting = Math.max(0, s.shifting - dt);

    const n = Math.ceil(dt * HZ);
    readSlope();
    // What each tyre is standing on (it changes slowly next to the physics rate).
    for (const t of tyres) {
      t.surf = world.surface
        ? world.surface(car.position.x + side.x * t.wx + fwd.x * t.wz, car.position.z + side.y * t.wx + fwd.y * t.wz)
        : FIRM;
    }
    for (let i = 0; i < n; i++) step(dt / n, input);
    s.hit = 0;
    if (world.collide) collide();

    const fwd2 = new THREE.Vector2(Math.sin(s.heading), Math.cos(s.heading));
    s.speed = s.vel.dot(fwd2);
    s.slip = s.vel.dot(new THREE.Vector2(fwd2.y, -fwd2.x));
    let total = 0;
    let mx = 0;
    let mz = 0;
    tyres.forEach((t, i) => {
      s.loads[i] = t.load / nominal;
      s.temps[i] = t.temp;
      s.surfaces[i] = t.surf.name;
      s.tempGrip[i] = heatGrip(t.temp);
      s.wheelSpeeds[i] = t.u;
      total += t.load;
      mx += t.load * t.s;
      mz += t.load * (t.f + zCg - (zFront + zRear) / 2);
      const moving = s.vel.length() > 0.8 || t.work > 1.5;
      s.marks[i] = moving ? clamp((t.work - 1.1) / 1.6, 0, 1) * clamp(0.4 + 0.6 * s.loads[i], 0, 1.3) : 0;
    });
    // Forces for the overlay, in world x/z (N): each tyre's, and the net with drag.
    const side2 = new THREE.Vector2(fwd2.y, -fwd2.x);
    tyres.forEach((t, i) => {
      const fx = fwd2.x * t.cx + side2.x * t.cy;
      const fz = fwd2.y * t.cx + side2.y * t.cy;
      s.tyreForces[i].set(fx, fz);
    });
    // Net force = every tyre plus air drag, exactly what the step integrated.
    s.netForce.set(fwd2.x * s.netCar.x + side2.x * s.netCar.y, fwd2.y * s.netCar.x + side2.y * s.netCar.y);
    s.weightX = total > 0 ? clamp(mx / total / (track / 2), -1, 1) : 0;
    s.weightZ = total > 0 ? clamp(mz / total / (wheelbase / 2), -1, 1) : 0;
    car.rotation.y = s.heading;
    poseOnGround();

    // Wheels turn at their own speeds; front pair steered (each to its own angle).
    wheels.forEach((w, i) => {
      tyres[i].spin += (tyres[i].u / radius) * dt;
      w.rotation.x = tyres[i].spin;
    });
    pivots.forEach((p, i) => { p.rotation.y = pivotTyre[i].steer; });

    // The body sits where its springs put it.
    if (body) {
      body.position.y += s.heave + SPEC.rideRaise - shownHeave;
      shownHeave = s.heave + SPEC.rideRaise;
      body.rotation.x = baseRot.x - s.pitch;
      body.rotation.z = baseRot.z + s.roll;
    }
  }

  // Barriers: test the car's four corners; push the deepest one back out and give
  // the car the impulse of the hit at that corner (a little bounce, some scraping
  // friction), so a glancing blow also turns it.
  // The body's own outline (cars.js outline): its four corners and the middle of each
  // side, so no part of it, nose, tail or flank, ends up through a wall. (A car without
  // one: about where its bumpers and flanks are.)
  const fp = car.userData.outline;
  const corners = fp
    ? [[fp.front, fp.left], [fp.front, fp.right], [fp.rear, fp.left], [fp.rear, fp.right], [(fp.front + fp.rear) / 2, fp.left], [(fp.front + fp.rear) / 2, fp.right]]
    : [[zFront + 0.95, xCg + track / 2 + 0.2], [zFront + 0.95, xCg - track / 2 - 0.2], [zRear - 0.95, xCg + track / 2 + 0.2], [zRear - 0.95, xCg - track / 2 - 0.2]];
  const cOff = fp ? [fp.oz, fp.ox] : [0, 0]; // model space to the car's (its position)
  function collide() {
    for (let pass = 0; pass < 3; pass++) {
      const fwd = new THREE.Vector2(Math.sin(s.heading), Math.cos(s.heading));
      const side = new THREE.Vector2(fwd.y, -fwd.x);
      let worst = null;
      for (const [cz, cx] of corners) {
        const px = cx + cOff[1], pz = cz + cOff[0];
        const hit = world.collide(car.position.x + side.x * px + fwd.x * pz, car.position.z + side.y * px + fwd.y * pz);
        if (hit && (!worst || hit.pen > worst.pen)) worst = { ...hit, f: cz - zCg, sd: cx - xCg };
      }
      if (!worst) return;
      s.hit = Math.max(s.hit, worst.pen);
      car.position.x += worst.nx * worst.pen;
      car.position.z += worst.nz * worst.pen;
      const nf = worst.nx * fwd.x + worst.nz * fwd.y; // the normal in the car's frame
      const ns = worst.nx * side.x + worst.nz * side.y;
      const vf = s.vel.dot(fwd);
      const vl = s.vel.dot(side);
      const pf = vf - s.yaw * worst.sd; // that corner's velocity, car frame
      const ps = vl + s.yaw * worst.f;
      const vn = pf * nf + ps * ns;
      if (vn >= 0) continue;
      const armN = worst.f * ns - worst.sd * nf;
      const J = (-(1 + 0.25) * vn) / (1 / m + (armN * armN) / Iyaw);
      const tf = -ns;
      const ts = nf;
      const armT = worst.f * ts - worst.sd * tf;
      const Jt = clamp(-(pf * tf + ps * ts) / (1 / m + (armT * armT) / Iyaw), -0.35 * J, 0.35 * J);
      const jf = J * nf + Jt * tf;
      const js = J * ns + Jt * ts;
      s.vel.addScaledVector(fwd, jf / m).addScaledVector(side, js / m);
      s.yaw += (worst.f * js - worst.sd * jf) / Iyaw;
      // Rock: its base slopes up, so part of the hit pushes the car up it: a little hop,
      // and that corner kicked up on its springs.
      if (worst.rock) {
        const Jv = 0.45 * J;
        s.hopV = Math.max(s.hopV, Math.min(1.8, Jv / m)); // (a second scrape doesn't stack)
        s.pitchV += (0.5 * Jv * worst.f) / Ipitch;
        s.rollV += (0.5 * Jv * worst.sd) / Iroll;
      }
    }
  }

  function reset() {
    s.vel.set(0, 0);
    s.speed = s.steer = s.yaw = s.slip = 0;
    s.heave = s.pitch = s.roll = s.heaveV = s.pitchV = s.rollV = 0;
    s.hop = s.hopV = 0;
    s.gear = 1;
    s.auto = autoPref;
    s.shifting = 0;
    s.sync = false;
    s.clutchSlip = 0;
    s.rpm = SPEC.engine.idle;
    for (const t of tyres) {
      t.u = 0;
      t.alpha = 0; t.fyw = 0; t.an = 0;
      t.temp = SPEC.heat.start;
    }
    car.position.set(start.x, car.position.y, start.z);
    s.heading = start.heading;
    car.rotation.y = start.heading;
    poseOnGround();
    for (const t of tyres) t.temp = SPEC.heat.start;
    release();
  }

  function release() {
    if (body) {
      body.rotation.copy(baseRot);
      body.position.y -= shownHeave;
      shownHeave = 0;
    }
  }

  // A rolling start (after reset): moving at (vx, vz) m/s, wheels turning with the road,
  // in the gear that speed wants and the revs that gear gives.
  function roll(vx, vz) {
    s.vel.set(vx, vz);
    const vf = Math.max(0, vx * Math.sin(s.heading) + vz * Math.cos(s.heading));
    s.speed = vf;
    for (const t of tyres) t.u = vf;
    const at = (g) => (vf / radius) * ratio(g) * RPM;
    let g = 1;
    while (g < SPEC.gears.length && at(g) > SPEC.upshiftRpm * 0.72) g++;
    s.gear = g;
    s.shifting = 0;
    s.rpm = clamp(at(g), SPEC.engine.idle, SPEC.engine.redline ?? 8000);
  }

  // Manual shift (Q/E): switches the box to manual until reset.
  function shift(dir) {
    s.auto = false;
    shiftTo(clamp(s.gear + dir, 1, SPEC.gears.length));
  }

  // The gearbox you chose (the pause menu's assists): reset comes back to it.
  let autoPref = true;
  let world = {};
  let start = { x: 0, z: 0, heading: 0 };
  const setWorld = (w) => { world = w ?? {}; };
  const setStart = (p) => { start = { ...p }; };

  // How far the front wheels have slowed below the car's speed (0 rolling, 1 locked): what
  // a driver feels through the wheel and the seat as the fronts start to lock (index.html:
  // a held S without ABS eases off on it, as a careful foot does).
  const frontSlip = () => {
    const v = Math.abs(s.speed);
    return v < 3 ? 0 : Math.max(...fronts.map((t) => 1 - Math.abs(t.u) / v));
  };


  const pose_ = () => ({ x: car.position.x, z: car.position.z, heading: s.heading, vx: s.vel.x, vz: s.vel.y });
  // Switch suspension setup: springs, dampers and anti-roll bars from SPEC.setups
  // (anything a setup leaves out comes from SPEC itself).
  // Limit balance in a steady corner, as a setup sheet works it out: each axle's grip
  // (its tyres' friction × load, less than in proportion as load moves across) over the
  // sideways force it has to give. rear/front < 1: the rear lets go first (oversteer).
  // e: the front's share of the roll stiffness (springs + bar).
  const fw = SPEC.frontWeight;
  const rcMid = fw * rollCentre[0] + (1 - fw) * rollCentre[1];
  function balanceAt(e, ay = T.mu * G * 0.9) {
    const axle = (share, front) => {
      const N = m * G * share;
      // Capped at half the axle: once the inside wheel lifts, the outside one carries it all.
      const dF = Math.min(N / 2, (ay * m * ((cgHeight - rcMid) * (front ? e : 1 - e) + share * rollCentre[front ? 0 : 1])) / track);
      const grip = (Fz) => Fz * Math.max(0.5, 1 - T.loadSensitivity * (Fz / nominal - 1));
      return (T.mu * (front ? 1 : T.rearGrip) * (grip(N / 2 + dF) + grip(N / 2 - dF))) / (share * m * ay);
    };
    return axle(1 - fw, false) / axle(fw, true);
  }
  // A setup with a balance target gets this car's own bars for it: the front's share of
  // the roll stiffness that gives that balance, total roll stiffness kept as the setup's.
  function barsFor(balance, ref, hz) {
    const kf = fronts[0].cornerMass * (2 * Math.PI * hz[0]) ** 2, kr = rears[0].cornerMass * (2 * Math.PI * hz[1]) ** 2;
    const total = kf / 2 + ref[0] + kr / 2 + ref[1];
    let lo = 0, hi = 1;
    for (let i = 0; i < 30; i++) { const e = (lo + hi) / 2; if (balanceAt(e) < balance) lo = e; else hi = e; }
    const bf = Math.max(0, lo * total - kf / 2);
    return [bf, Math.max(0, total - kf / 2 - kr / 2 - bf)];
  }
  function setSetup(name) {
    const set = SPEC.setups[name];
    if (!set) return;
    s.setup = name;
    const hz = set.springHz ?? SPEC.springHz, damping = set.damping ?? SPEC.damping;
    const bars = set.balance != null ? barsFor(set.balance, set.antiRoll ?? SPEC.antiRoll, hz) : set.antiRoll ?? SPEC.antiRoll;
    s.bars = bars;
    for (const t of tyres) {
      const i = t.front ? 0 : 1;
      t.k = t.cornerMass * (2 * Math.PI * hz[i]) ** 2;
      t.c = 2 * damping * Math.sqrt(t.k * t.cornerMass);
      // Each corner's roll stiffness is track² × (spring/2 + bar): scale it as a whole,
      // springs kept for the ride, the bar making up the rest.
      t.arb = rollScale * (t.k / 2 + bars[i]) - t.k / 2;
    }
  }
  setSetup(s.setup);

  return { spec: SPEC, aero, frontSlip, update, reset, roll, release, shift, setWorld, setStart, toggleTC: () => { s.tc = !s.tc; }, toggleABS: () => { s.abs = !s.abs; }, toggleRevMatch: () => { s.revMatch = !s.revMatch; }, cycleRpmCap: () => { const i = SPEC.rpmCaps.indexOf(s.rpmCap); s.rpmCap = SPEC.rpmCaps[(i + 1) % SPEC.rpmCaps.length]; return s.rpmCap; }, toggleSteerMode: () => { s.steerMode = s.steerMode === 'feel' ? 'direct' : 'feel'; }, setSetup, setAuto: (v) => { autoPref = s.auto = !!v; }, toggleSetup: () => setSetup(s.setup === 'oversteer' ? 'balanced' : 'oversteer'), balanceAt, state: s, pose: pose_ };
}

// Third-person camera that stays behind the car. It follows the car's heading as an
// angle (not a point in space), so it swings round with the car instead of cutting
// across it; a little smoothing keeps it calm, but it never lags more than MAX_LAG
// behind, so even in a spin it stays behind the car.
export function createChaseCamera(camera, car) {
  const MAX_LAG = 0.5;  // rad (~30°)
  const FOLLOW = 7;     // 1/s: how quickly it catches up with the heading
  let yaw = 0;
  let back = 6;
  let first = true;
  const at = new THREE.Vector3();
  return {
    update(dt, speed) {
      const h = car.rotation.y;
      if (first) {
        yaw = h;
        first = false;
      }
      let lag = Math.atan2(Math.sin(h - yaw), Math.cos(h - yaw));
      lag *= Math.exp(-dt * FOLLOW);
      lag = clamp(lag, -MAX_LAG, MAX_LAG);
      yaw = h - lag;
      // Pull back a little with speed, smoothly.
      back += (6 + Math.min(3, Math.abs(speed) * 0.04) - back) * (1 - Math.exp(-dt * 2));
      const p = car.position;
      camera.position.set(p.x - Math.sin(yaw) * back, p.y + 2.2, p.z - Math.cos(yaw) * back);
      at.set(p.x + Math.sin(yaw) * 2, p.y + 0.9, p.z + Math.cos(yaw) * 2);
      camera.lookAt(at);
    },
    reset() { first = true; },
  };
}
