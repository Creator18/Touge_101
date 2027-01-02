import * as THREE from 'three';
import { measureShape } from './aero.js';
import { createFoot } from './contact.js';
import { solve, WALLS } from './hit.js';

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
//     Geometry (specs.js AXLES): struts, wishbones, solid and swing axles each lean and toe their
//     wheels their own way as they travel; a solid axle is twisted by its propshaft.
//     Camber: each tyre leans (standing camber, body roll, less what the links take back); a
//     leaning tyre pushes toward its lean and grips best leaning a little into the turn.
//   Tyres: grip = friction × load (a little less than in proportion, as real tyres).
//     Each patch measures its slip angle (sideways sliding, built up over a relaxation
//     length as real tyres do) and slip ratio (its wheel turning faster or slower than
//     the road). The combined slip goes through a Pacejka-style curve, capped by that
//     tyre's grip and pointing along the slip — a spinning or locked tyre has little
//     left for cornering. Sliding heats the tread's skin in seconds and the road cools it
//     again; rolling warms the core over minutes. Grip follows the skin, stiffness the core.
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
  damping: [0.6, 0.28],  // damping ratio: slowly, and quicker than KNEE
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
  // Tyre heat (design/physics/136-tyre-heat.md): a skin that follows every slide and a core that takes minutes.
  // Each kind of tyre's own window is in specs.js (TYRE_KINDS heat).
  heat: { window: [30, 85], cold: 0.07, hot: 0.14, over: 0, core: 40, bar: 2.3, width: [0.225, 0.225] },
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
  handbrakeTorque: 2600, // N·m per rear wheel
  steerLock: 0.6,        // rad (~34°)
  steerRatio: 13,        // turns of the wheel for one of the road wheels (specs.js RATIO)
  hands: [1200, 1500],   // deg/s a very quick driver turns the wheel: winding on, and bringing it back
  counterRate: 4.6,        // rad/s at the road wheels, countersteering (your key): in a slide the tyres themselves spin the
                         // wheel round through open hands, faster than arms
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
  counterSlip: 0.03,     // rad of front slip a countersteer asks for: wheels pointed where the
                         // car is going, a touch past (more the longer it's held)
  ackermann: 0.5,        // share of full Ackermann (0 = parallel); the inside wheel scrubs less at the limit
  // Keys off, the wheel comes back to centre (and stops there: it never countersteers
  // by itself). It is the rolling tyres that bring it back: standing still, it stays where you left it.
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
  // with yaw (yawDrag). Side force ~2.5/rad on the frontal area. Measured, it pushes about
  // .27 of a wheelbase ahead of the middle between the axles (855 N and 620 N·m on a compact
  // SUV at 160 km/h in a 5 m/s side wind: Brandt et al. 2022, fig. 8); ours come to .13-.25.
  cySide: 0.85,
  cyGain: 0.5,
  copAhead: 0.24,
  yawDrag: 2,
  cdA: 0.67,             // m²: fallback drag area (cd × frontal area)
  cdASide: 3.2,          // m²: fallback side-on
  clA: 0.3,              // m²: downforce coefficient × area (negative: the body lifts)
                         // (specs.js sets clAF / clAR, front and rear, with garage aero added)
  aeroHeight: 0,         // 1/m: downforce gained per metre an axle sits below its rest height
                         // (underbody and diffuser working harder closer to the road)
  draftDrag: 0.42,       // share of the drag gone when right in another car's wake (s.draft = 1; draft.js)
  draftFront: 0.4, draftRear: 0.2, // share of each axle's downforce gone there: the nose goes light first
  pushDrag: 0.38,        // share of its drag a car loses with another right on its tail (s.push = 1)
  aeroFront: 0.45,       // share of downforce on the front axle
  floor: 0,              // m between a low car's underside and the road at rest: close to touching, its downforce falls away
  wing: null,            // a moving wing (specs.js WINGS)
  topSpeed: 0,           // m/s the maker's own limiter holds it to (0: none)
  drive: 'RWD',          // RWD | FWD | AWD (specs.js sets each car's own)
  awdSplit: 0.5,         // AWD: share of drive to the front axle
  awdCouple: 0.5,        // AWD: how hard the centre coupling holds the axles together
};
// Each car's own spec (specs.js buildSpec) is car.userData.spec; this is the fallback.
export const SPEC = BASE_SPEC;

const T = BASE_SPEC.tyre;
// Tyre curve over combined slip (1 = peak): rises to 1, settles to `slide` far past it.
// slope: how steeply it rises from nothing (the tyre's slip stiffness × its peak slip ÷ its grip). Pacejka's
// E lets that and the place of the peak be set apart; left out, the curve has none (E = 0).
function curveOf(slide, slope = 0) {
  const C = 2 - (2 / Math.PI) * Math.asin(slide), top = Math.tan(Math.PI / (2 * C)), B = slope ? slope / C : top, E = slope ? (B - top) / (B - Math.atan(B)) : 0;
  const phi = (x) => B * x - E * (B * x - Math.atan(B * x));
  return { zero: B * C, at: (x) => Math.sin(C * Math.atan(phi(x))), rise: (x) => { const p = phi(x), q = B * x; return (Math.cos(C * Math.atan(p)) * C * (B - E * (B - B / (1 + q * q)))) / (1 + p * p); } };
}
const clamp = THREE.MathUtils.clamp;
const RPM = 60 / (2 * Math.PI); // rad/s → rpm
const AMBIENT = 20; // °C
const FAIR = { air: AMBIENT, road: 28, wet: 0, snow: 0, rain: 0 }; // the weather where the world has none (world.sky)
const FIRM = { name: 'asphalt', grip: 1, rolling: 0, drag: 0 };
// Loose ground (design/physics/130-loose-ground.md; track.js SURFACES has the figures). `wide`: how many times asphalt's
// slip a tyre wants there for its best grip; `fall`: the share of asphalt's loss past it; `plough`: the push, in loads,
// of the earth a sliding tyre heaps up before it. The heap is full after HEAP[0] m of sliding, rolled out of in HEAP[1].
const HEAP = [0.6, 1.5];
// Grip left by the tyre's heat: 1 across the window; `cold` is lost 40 °C under it, `hot` 50 °C over it. Too hot is the
// skin's doing; too cold only when the rubber under it is cold too (a warm slick keeps its grip down a straight).
// Never by the slip or the drift itself: only by how hot the rubber has got.
function heatGrip(skin, core, H) {
  const [lo, hi] = H.window, c = (lo - Math.max(skin, core)) / 40, h = (skin - hi) / 50;
  if (c > 0) return Math.max(0.8, 1 - H.cold * c * c);
  if (h > 0) return Math.max(0.6, 1 - (H.hot * 1.25 * h * h) / (h + 0.25)); // (eases in, then a straight line: Stanford's drifting Supra)
  return 1;
}

// cap: the driver's own rev limit (0 = none), a soft fuel cut over its last 150 rpm.
// air: what a turbo engine can make just now (1 = its full torque); cut: the limiter has the fuel off.
function engineTorque(E, rpm, throttle, cap = 0, air = 1, cut = false, thick = 1) {
  // (near idle the engine keeps itself turning, so its drag is gone there and a light foot still pulls away)
  const fr = (E.friction[0] + (E.friction[1] + (E.friction[2] ?? 0) * rpm) * rpm) * clamp((rpm - E.idle) / 250, 0, 1);
  if (cut || rpm >= E.redline + 200) return -fr;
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
  return Math.min(throttle, air) * full * thick - (1 - throttle) * fr;
}

// Water (design/physics/131-water.md). damp (0-1) is how soaked the road is, deep how many mm stand on it, V in m/s.
// What the surface's own wet grip, given for 60 km/h, is worth at another speed:
const wetPace = (damp, V) => (1 - damp * (0.21 + 0.00324 * V)) / (1 - damp * 0.2644);
// The share of a tyre's print still on the road. It lifts from the front edge as the water outruns its grooves, and floats
// a little over `at` (m/s): sooner the deeper the water, the wider the tyre and the less there is on it.
const floatAt = (deep, tread, load, width, bar) => 41.7 * Math.pow(2 / Math.max(deep, 0.8), 0.32) * tread * Math.sqrt(bar / 2.3) * clamp(Math.pow(load / (width * width * bar) / 34000, 0.25), 0.6, 1.4);
const touching = (V, at) => { const q = clamp((V / at - 0.6) / 0.45, 0, 1); return 1 - q * q * (3 - 2 * q); };
// mm of rain lying on a road that slopes S % (its lean and its grade together), I mm/h falling: Gallaway's sum, 4.5 m to the edge.
const filmOf = (I, S) => (I > 0.1 ? Math.max(0, (0.192 * Math.pow(I, 0.59)) / Math.pow(Math.max(S, 0.5), 0.42) - 0.8) : 0);
const FILM = 0.2; // mm on any soaked road: nothing to a tread, too much for a slick at speed
const rainOf = (r) => 60 * Math.pow(r, 2.7); // mm/h: steady rain 15, a storm 60

// Snow and ice (design/physics/132-snow-ice.md): what a surface's `frost` is worth to a tyre, in friction. Snow replaces the
// road's grip, by how much of the road it covers; it does not multiply it.
const SNOW_MU = [0.26, 0.24, 0.45, 0.1, 0.065]; // (packed, fresh, slush, cold ice, wet ice: a summer tyre)
const snowMu = (F, K = SNOW_MU) => F.mix[0] * K[0] + F.mix[1] * K[1] + F.mix[2] * K[2] + F.mix[3] * K[3] + F.mix[4] * K[4];

export function createDriver(car, pose = {}) {
  const EACH = HZ / 60, ahead = new THREE.Vector2(); let due = 0; // steps to a tick; how far ahead of its last step the car is shown (m); time left over (steps)
  const parts = car.userData;
  // This car's own figures (mass, engine, gearing, drive layout...): specs.js.
  const SPEC = parts.spec ?? BASE_SPEC;
  const T = SPEC.tyre;
  parts.settle?.(); // (off another driver's springs first: what this one starts from is the car standing level)
  const body = parts.parts.body ?? null;
  const baseRot = body ? body.rotation.clone() : null;
  let shownHeave = 0; // how far the body has been moved up/down from where it was
  const wheels = parts.wheels;
  const pivots = parts.frontPivots;
  const standZ = wheels.map((w) => w.rotation.z);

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
  // Its centre of gravity is where the real car's is, though (specs.js WEIGHTS): a tall van leans on
  // its outside wheels like a van.
  const cgHeight = SPEC.cgOwn ?? SPEC.cgHeight * widthScale;
  // How its links hold the wheels, front and rear (specs.js AXLES). Per metre a wheel is pressed up: lean and toe, rad.
  const AX = (SPEC.axles ?? [0, 1].map((i) => ({ rc: SPEC.rollCentre[i], gain: SPEC.camberGain[i], roll: 0, side: 0, camber: SPEC.camber[i], toe: 0, jack: 1 })))
    .map((a) => ({ ...a, lean0: a.camber * DEG, toe0: a.toe * DEG, leanBy: a.gain / (track / 2), toeBy: a.roll / (track / 2), pushBy: (a.side * DEG) / 1000 }));
  const rollCentre = AX.map((a) => a.rc);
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
  // This car's tyres: a curve across and one along (a locked wheel loses more than a sideways one).
  const sideCurve = curveOf(T.slideGrip, T.ca ? clamp((T.ca * T.peakSlip) / T.mu, 1.6, 3) : 0), lengthCurve = curveOf(T.slideLong ?? T.slideGrip, T.ca ? clamp((T.ca * T.along * T.peakRatio) / T.muLong, 1.6, 3) : 0);
  const soft = T.peakSlip / 0.11; // a softer tyre wants more angle for the same work: so do the hands
  // Brake bias from this car's own weight and height: the front's share of the load in a hard stop and a little
  // over, so the fronts go first (rears that lock first take weight off the nose, and then the fronts go too).
  const brakeFront = SPEC.cgOwn ? clamp(SPEC.frontWeight + (cgHeight / wheelbase) * T.mu + 0.02, 0.52, 0.82) : SPEC.brakeFront;

  // Springs, dampers, stops and wheels: this kind of car's (specs.js RIDES).
  const ride = SPEC.ride ?? { hz: SPEC.springHz, damping: SPEC.damping, gap: SPEC.travel, droop: 0.12, wheel: [0.1 * nominal / G, 0.1 * nominal / G], tyre: 210e3 };
  // Anti-dive and anti-squat (specs.js RIDES anti): the links' angles seen from the side carry this share of the
  // pitching straight to the body. As the slope of each axle's link force: up on the nose and down on the tail
  // under braking, up on the tail under power.
  const [antiF = 0, antiR = 0, antiS = 0] = ride.anti ?? [], lift = cgHeight / wheelbase;
  const antiBrake = [(-antiF * lift) / brakeFront, (antiR * lift) / (1 - brakeFront)], antiDrive = [0, antiS * lift];
  const tyres = wheels.map((w) => {
    const front = w.position.z > (zFront + zRear) / 2;
    const Nst = (m * G * (front ? SPEC.frontWeight : 1 - SPEC.frontWeight)) / 2;
    // The wheel is its own mass (tyre, rim, brake, its share of the axle) between the tyre's spring and the
    // suspension's; the springs carry only what is above them.
    const mu = ride.wheel[front ? 0 : 1], cornerMass = Nst / G - mu;
    const k = cornerMass * (2 * Math.PI * ride.hz[front ? 0 : 1]) ** 2;
    return {
      f: w.position.z - zCg,  // ahead of the CG
      s: w.position.x - xCg,  // toward +side (car local +x), from the CG
      front,
      Nst,
      k,
      cornerMass,
      mu, zw: 0, vw: 0, Fs: cornerMass * G,   // kg; the wheel's own height over its rest (m) and speed; what the suspension presses on it (N)
      // m of rolling for sideways force to build: the tyre's slip stiffness over its side wall's
      relax: T.ca ? clamp((T.ca * Nst) / T.side, 0.15, 0.7) : T.relaxation,
      c: 2 * ride.damping[0] * Math.sqrt(k * cornerMass), cq: 2 * ride.damping[1] * Math.sqrt(k * cornerMass), // N·s/m, slowly and quickly
      arb: SPEC.antiRoll[front ? 0 : 1],
      link: 0,                // N the links push up on the body here (and down on the wheel), from the force along the tyre
      hold: 0,                // N sideways, as its links and bushes have taken it up (a moment late)
      tip: 0,                 // rad the drawn wheel leans past its garage camber
      jack: 0,                // N those links push the body up with here
      other: null,            // the tyre across the axle
      load: Nst, was: Nst,    // (was: the load it had been carrying, over the last tenth of a second)
      spring: Nst,            // the part of the load the spring/damper/bar carries
      skin: AMBIENT, core: AMBIENT, // °C: the tread's surface, and the rubber and carcass under it
      warm: 1, soft: 1,       // grip its skin leaves it; how much further it must slip for it (hot rubber is softer)
      rub: 0, flex: 0,        // J this tick, from sliding and from rolling flat
      lean: 0,                // rad, top of the tyre toward +side
      fy: 0,
      mw: 1,
      surf: FIRM,             // the surface under this tyre
      wx: w.position.x,       // where the wheel sits on the model (local)
      wz: w.position.z,
      alpha: 0,               // relaxed slip angle
      fyw: 0, an: 0,          // last step's sideways force (wheel frame) and normalised slip
      kn: 0,
      aqua: 1, deep: 0, touch: 1, damp: 0, slick: 1, cover: 0, snow: 1, slog: 0, rut: 0, // (cover: how much of its print is on snow or ice; snow: the grip of that, × T.mu; slog: N to push it aside; rut: the slope of a rut's side)
      // what water leaves of its grip; mm of it; the share of its print on the road; how soaked the road
      wide: 1, fall: 1, heap: 0, // the ground's own say in the tyre's curve, and the earth heaped before it (0-1)
      work: 0,
      u: 0,                   // tread speed, m/s
      F: 0,
      D: 0,
      cx: 0,
      cy: 0,
      v: 0,
      steer: 0,
      spin: 0,
      foot: createFoot(radius, m, Nst), // its height on kerbs and in gutters (contact.js)
      rs: 0, rd: 0, rsv: 0, rdv: 0, ry: 0, rv: 0, tack: 1, // where it is on the road, the bump under it (m, m/s), and that spot's own grip (rough.js)
      lift: 0,                // m: where the model's wheel is drawn over its own place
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
  const ABS = SPEC.brakes?.abs ?? { dump: 1.2, build: 2 };
  for (const t of tyres) { t.p = 1; t.dump = false; t.building = 0; t.bite = 1; t.heat = 0; t.disc = AMBIENT; }
  // The tyres' heat, once a tick. The road is what cools a tyre most, and a wet one three times over.
  const H = SPEC.heat, sky = () => world.sky?.() ?? FAIR;
  function heatTyres(dt) {
    const w = sky(), v = s.vel.length(); s.wet = w.wet; s.snowy = w.snow;
    const kAir = 0.41 * (8 + 1.9 * Math.pow(v, 0.8));
    for (const t of tyres) {
      const b = H.width[t.front ? 0 : 1] / 0.225, open = t.surf.grip < 0.99 || t.surf.frost ? 1 : 0; // (a tunnel's road is dry)
      const kRoad = t.load > 0 ? 23 * Math.sqrt(Math.max(v, 0.5)) * (1 + open * (2.5 * (1 - Math.exp(-4 * w.wet)) + w.snow)) : 0, through = (H.through ?? 22) * (t.skin - t.core);
      t.skin += (((0.5 * t.rub + 0.25 * t.flex) / b) + dt * (kRoad * (w.road - t.skin) + kAir * (w.air - t.skin) - through)) / 1600;
      t.core += ((0.75 * t.flex) / b + dt * (through - (11 + 0.42 * v) * (t.core - w.air))) / 12000;
      t.rub = t.flex = 0; feelHeat(t);
    }
  }
  // The water under each tyre, once a tick: what rain lies on the slope, or the pool it is in. The front wheels clear it
  // for the rears, while those follow in their tracks: so the front goes first, and a car sideways loses that help.
  function soak() {
    let any = false; for (const t of tyres) if (t.surf.damp > 0 || t.surf.pool > 0 || t.aqua !== 1 || t.damp || t.surf.frost || t.cover) any = true;
    s.deep = 0; if (!any) return;
    const V = s.vel.length(), w = sky(), film = filmOf(rainOf(w.rain ?? 0), 100 * Math.hypot(slope.gx, slope.gz)), fx = Math.sin(s.heading), fz = Math.cos(s.heading);
    const vf = s.vel.x * fx + s.vel.y * fz, vl = s.vel.x * fz - s.vel.y * fx + (s.yaw * (zFront + zRear - 2 * zCg)) / 2, aside = wheelbase * (vl / Math.max(2, Math.abs(vf)));
    for (const t of tyres) {
      const damp = (t.damp = t.surf.damp ?? 0), W = H.width[t.front ? 0 : 1]; let deep = Math.max(damp * Math.max(FILM, film), t.surf.pool ?? 0);
      if (!t.front && vf > 2) { const f = fronts.reduce((a, q) => (Math.abs(q.s - t.s) < Math.abs(a.s - t.s) ? q : a)), off = Math.abs(aside + t.s - f.s); deep *= 0.6 + 0.4 * clamp((off - 0.1) / 0.15, 0, 1); }
      t.deep = deep < 0.05 ? 0 : deep; t.touch = t.deep > 0 && t.load > 0 ? touching(V, floatAt(t.deep, T.tread ?? 1, t.load, W, H.bar)) : 1;
      t.aqua = (damp > 0 ? wetPace(damp, V) * (1 - (1 - (T.wet ?? 1)) * damp) : 1) * (t.touch + 0.04 * (1 - t.touch));
      t.slick = 1 + damp * clamp((V - 16.7) * 0.0232, 0, 0.57); // (a slide costs more the faster it is)
      // Snow: its own friction, and the work of pressing it down or shoving it aside (slush also floats a tyre, like water).
      const F = t.surf.frost; t.cover = F ? F.cover : 0; t.slog = 0;
      if (F) {
        const track = t.front || vf <= 2 ? 1 : 0.2 + 0.8 * clamp((Math.abs(aside) - 0.1) / 0.25, 0, 1), mm = F.depth * F.mix[2] * 0.3 * track; let up = 1;
        if (mm > 0.8 && t.load > 0) { up = touching(V, floatAt(mm, T.tread ?? 1, t.load, W, H.bar)); s.deep = Math.max(s.deep, mm * (1 - up)); }
        t.snow = (snowMu(F, T.snow) / T.mu) * (1 - F.mix[2] * 0.9 * (1 - up));
        t.slog = t.load > 0 ? F.cover * track * W * (21.5 * F.depth * (F.mix[1] + 0.15 * F.mix[0]) * (0.7 + V / 55) + 0.225 * mm * V * V * (0.3 + 0.7 * up)) : 0;
      }
      s.deep = Math.max(s.deep, t.deep);
    }
  }
  // What a road surface ahead is worth to this car at V m/s, as the AI's driver judges it (1: a dry road).
  const wetAhead = (q, V) => {
    if (q.frost) { const F = q.frost, g = wetAhead({ ...q, frost: null }, V); return g + (snowMu(F, T.snow) / T.mu - g) * F.cover; }
    const damp = q.damp ?? 0; if (!(damp > 0) && !(q.pool > 0)) return q.grip;
    const deep = Math.max(damp * Math.max(FILM, filmOf(rainOf(sky().rain ?? 0), 100 * Math.hypot(slope.gx, slope.gz))), q.pool ?? 0), up = deep > 0.05 ? touching(V, floatAt(deep, T.tread ?? 1, nominal, H.width[0], H.bar)) : 1;
    return q.grip * wetPace(damp, V) * (1 - (1 - (T.wet ?? 1)) * damp) * (0.3 + 0.7 * up);
  };
  // The speed (m/s) at which these tyres start to float on the water there (keep: the share of their print still wanted down);
  // g: the ground there (world.ground), as rain lies deeper on the flat. Infinity: no water to speak of.
  const floatsAt = (q, g, keep = 0.75) => {
    const damp = q.frost ? 0 : q.damp ?? 0; if (!(damp > 0) && !(q.pool > 0)) return Infinity;
    const deep = Math.max(damp * Math.max(FILM, filmOf(rainOf(sky().rain ?? 0), 100 * Math.hypot(g?.gx ?? 0, g?.gz ?? 0))), q.pool ?? 0); if (!(deep > 0.05)) return Infinity;
    let a = 0, b = 1; for (let i = 0; i < 12; i++) { const c = (a + b) / 2; if (1 - c * c * (3 - 2 * c) > keep) a = c; else b = c; }
    return (0.6 + 0.45 * a) * Math.min(...[0, 1].map((i) => floatAt(deep, T.tread ?? 1, nominal, H.width[i], H.bar)));
  };
  function feelHeat(t) {
    t.warm = heatGrip(t.skin, t.core, H);
    t.soft = 1 / clamp(1 - 0.004 * (t.core - H.core), 0.75, 1.1);
  }
  // Standing: at the air's temperature, or out of tyre warmers (over: °C above the air; warm: °C from the blankets).
  function restTyres() {
    const air = sky().air;
    for (const t of tyres) { t.skin = t.core = H.warm ?? air + (H.over ?? 0); t.rub = t.flex = 0; feelHeat(t); t.disc = AMBIENT; t.bite = t.p = 1; t.heat = 0; t.dump = false; }
  }
  // The discs: what braking put in this tick, less what the air and their own glow take away; and what that does to
  // the pads (specs.js PADS). Once a tick is plenty: a disc takes minutes to warm.
  function coolDiscs(dt) {
    const B = SPEC.brakes; if (!B) return;
    const v = s.vel.length(), hot = [0, 0];
    for (const t of tyres) {
      const i = t.front ? 0 : 1, kg = B.disc[i], pad = B.pads[i], area = 0.19 * Math.pow(kg / 6.9, 2 / 3), K = t.disc + 273;
      const out = area * (20 + 9 * Math.pow(v, 0.8)) * (t.disc - AMBIENT) + 5.7e-8 * 0.55 * area * (K ** 4 - (AMBIENT + 273) ** 4);
      t.disc += (0.9 * t.heat - out * dt) / (kg * (450 + 0.35 * t.disc)); t.heat = 0;
      const fade = clamp((t.disc - pad.knee) / pad.span, 0, 1);
      t.bite = (1 - (1 - pad.low) * fade * fade * (3 - 2 * fade)) * (pad.cold < 1 ? pad.cold + (1 - pad.cold) * clamp((t.disc - 60) / 60, 0, 1) : 1);
      hot[i] = Math.max(hot[i], t.disc);
    }
    s.discs = hot; s.bite = brakeFront * fronts[0].bite + (1 - brakeFront) * rears[0].bite; s.absOn = Math.max(0, s.absOn - dt);
  }
  // The hands' speed at the road wheels: slower through a slow box, up to a point (nobody could catch a slide in the
  // '67 Mustang on keys otherwise).
  const steerCounter = SPEC.counterRate, [steerOut, steerIn] = SPEC.hands.map((d) => d / 57.3 / clamp(SPEC.steerRatio, 13, 17));
  const Jcar = SPEC.mass * radius * radius; // the whole car, as its driven wheels feel it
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

  const mUp = m - tyres.reduce((a, t) => a + t.mu, 0), Np = Ipitch * (mUp / m), Nr = Iroll * (mUp / m); // kg on the springs; the body's own inertias
  const gale = { along: 0, nose: 0, tail: 0 }, E0 = SPEC.engine; let thick = 1; // (the wind on the car; how much an engine gets of its full torque in this air)
  let bumps = null; const bumpN = { x: 1, z: 0 }; const TREAD = 2 * Math.PI * 12;
  const s = {
    heading: pose.heading ?? car.rotation.y,
    vel: new THREE.Vector2(pose.vx ?? 0, pose.vz ?? 0), // world x/z velocity, m/s
    yaw: 0,         // yaw rate, rad/s
    steer: 0,       // steering angle (rad) before Ackermann
    speed: 0,       // forward speed, m/s
    slip: 0,        // sideways speed, m/s
    accel: 0,       // forward acceleration, m/s²
    lateral: 0,     // sideways acceleration, m/s²
    impact: null,   // this tick's hit on something standing: { dv: m/s it changed the car's speed by, kind (hit.js), slide: m/s along it, nose: 1 head on … -1 tail first, f, sd: where }
    heave: 0, pitch: 0, roll: 0, // body on its springs: m, rad (nose up +), rad (+side up +)
    heaveV: 0, pitchV: 0, rollV: 0,
    over: 0, // s it has been lying still off its wheels
    hop: 0, // m: the whole car off the ground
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
    deep: 0, // mm of water under the deepest tyre
    wide: 1, // how many times asphalt's slip the front tyres want on this ground
    counterLatch: false, // a countersteer under way (stays one through the swing back)
    revMatch: false, // aid: the gearbox blips the throttle on downshifts itself
    braking: 0,     // brake pedal actually braking, 0..1 (brake lights)
    blipArmed: true, // a fresh throttle press while braking can ask the automatic for a downshift
    sync: false,    // clutch slipping back in after a shift
    clutchT: 0,     // s since the clutch started coming back in
    clutchSlip: 0,  // rpm: engine minus gearbox while it does
    twist: 0,       // rad: how far the driveshafts are wound up
    discs: [AMBIENT, AMBIENT], // °C, the hottest brake disc at each end
    bite: 1,        // what the brakes still have of their full strength (hot pads fade)
    absOn: 0,       // > 0 while the ABS is at work
    boost: 0,       // 0..1 of the turbo's share
    cut: false,     // the limiter has the fuel off
    twin: false, dip: 0, // (a second turbo, joining)
    tcCut: 1,
    loads: tyres.map(() => 1),   // each tyre's load vs. a quarter of the car's weight
    temps: tyres.map(() => AMBIENT), cores: tyres.map(() => AMBIENT), // °C: the tread's skin, and what is under it
    bars: tyres.map(() => SPEC.heat.bar), // pressure, bar: it follows the core
    tempGrip: tyres.map(() => 1), heatWindow: SPEC.heat.window, warmth: 1, // (warmth: all four together)
    surfaces: tyres.map(() => 'asphalt'),
    lift: tyres.map(() => 0),    // each wheel's height over the road, m (a kerb +, a gutter −)
    walls: tyres.map(() => 0),   // the push of a kerb's face or a gutter's wall on each, N
    knock: 0,       // the hardest load on a wheel on a kerb or in a gutter this frame, × its own at rest
    scrape: 0,      // N: the sill down on something
    hit: 0,         // deepest barrier contact this frame (m), 0 if none
    white: tyres.map(() => 0),   // how much of each tyre's print is on snow or ice, 0..1 (the marks: a groove, no rubber)
    marks: tyres.map(() => 0),   // how hard each tyre is sliding, 0..1
    wheelSpeeds: tyres.map(() => 0),
    tyreForces: tyres.map(() => new THREE.Vector2()), // world x/z, N
    netForce: new THREE.Vector2(),                    // world x/z, N
    aero: { drag: 0, side: 0, yaw: 0, downF: 0, downR: 0 }, // N: drag (car frame), side force, yaw moment (N·m), downforce per axle
    netCar: new THREE.Vector2(),                      // the same in the car's frame (forward, +side)
    mass: SPEC.mass,
    yawInertia: Iyaw,  // kg·m², for impulses from outside (car-to-car contact)
    // For the ears and the eye only (audio/feel.js): each tyre's slip against its grip's peak and how much of it is sideways,
    // the fastest a driven wheel spins past the road (m/s), what the engine is really being asked for, the hardest blow
    // to a wheel this tick (its load over what it was carrying, in rests) and its side, the ABS's strokes, the weather on the road.
    works: tyres.map(() => 0), sides: tyres.map(() => 0), fronts: tyres.map((t) => t.front), spin: 0, gas: 0, jolt: 0, joltSide: 0, absHits: 0, wet: 0, snowy: 0,
    turbo: !!SPEC.engine.turbo, quick: !!SPEC.quickBox, loud: SPEC.loud ?? 1, rock: 0, // (rock: how far the engine's twist leans the body, rad)
    wing: 0, wingUp: false, // a moving wing: how far up it is, and which way it is going
    draft: 0,          // 0..1: how deep in another car's wake (less drag)
    push: 0,           // 0..1: how close another car follows (a little less drag too)
    wind: 0, windAlong: 0, rho: 1.2, // the side wind on it and the wind behind it, m/s; the air's density, kg/m³
    weightX: 0, weightZ: 0,
    understeer: 0,
    rack: 0,        // N·m the front tyres push back at the steering wheel, before any help
    light: 0,       // 0..1: how light the wheel has gone (0.6 at the grip peak, 1 sliding): feel only, nothing in the physics reads it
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

  const gearing = SPEC.rolling ? radius / SPEC.rolling : 1; // (the model's wheels against the real tyre: the real speed in each gear)
  const ratio = (g) => (g > 0 ? SPEC.gears[g - 1] : g < 0 ? -SPEC.reverse : 0) * SPEC.finalDrive * gearing;
  // The gearbox turns at the driven wheels' (torque-weighted) speed.
  const wheelRpm = (g) => ((tyres.reduce((a, t) => a + t.u * t.share, 0) / radius) * ratio(g)) * RPM;

  function shiftTo(g) {
    g = clamp(g, -1, SPEC.gears.length);
    if (g === s.gear) return;
    s.upshift = g > s.gear;
    s.gear = g;
    s.shifting = SPEC.shiftTime;
    s.clutchT = 0;
  }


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
    car.position.y = g.y;
    car.rotation.x = -Math.atan(g.gx * fx + g.gz * fz);
    car.rotation.z = Math.atan(g.gx * fz - g.gz * fx);
  }

  const SILL = 0.13, KNEE = 0.08; // m the sill is off the road; m/s where a damper's valves open
  const FLOOR = 26 * nominal, FLOORD = 1.8 * nominal; // N/m and N·s/m a corner of the floor pushes with, down on the road (90 kN/m at 1400 kg)
  const linkEase = 1 - Math.exp(-1 / (HZ * 0.015));
  const tyreDamp = 0.06 * Math.sqrt(ride.tyre); // N·s/m over √kg: rubber gives little back
  // A damper: twice as firm out as in, and firm (c) only until its valves open; from there on each m/s more adds less (cq). v: + stretching.
  const damp = (v, t) => { const a = Math.abs(v); return Math.sign(v) * (v > 0 ? 1.33 : 0.67) * (a < KNEE ? t.c * a : t.c * KNEE + t.cq * (a - KNEE)); };
  // (its foam gives back a third of what it took, or a kerb would throw the car: v is how fast it is being pressed)
  const give = (v) => 0.65 + 0.35 * clamp(v / 0.15, -1, 1);
  // A bump stop (or the end of droop): rubber, stiffer the deeper it is pressed.
  const stopAt = (y) => (y > 0 ? SPEC.bumpStop * 0.4 * Math.min(y, 0.05) * (1 + (Math.min(y, 0.05) / 0.02) ** 2) + (y > 0.05 ? 4 * SPEC.bumpStop * (y - 0.05) : 0) : 0);
  function step(dt, input, along = 0) { // (along: how far through the tick, 0 … 1)
    const fwd = new THREE.Vector2(Math.sin(s.heading), Math.cos(s.heading));
    const side = new THREE.Vector2(fwd.y, -fwd.x);
    const vf = s.vel.dot(fwd);
    const vl = s.vel.dot(side);
    const r = s.yaw;
    const thr = input.throttle || 0;
    const brk = input.brake || 0;
    // In reverse, S is the accelerator and W the brake.
    const go = (s.gear < 0 ? brk : thr) * s.tcCut * (SPEC.topSpeed && vf > SPEC.topSpeed - 0.8 ? clamp((SPEC.topSpeed - vf) / 0.8, 0, 1) : 1);
    const stop = s.gear < 0 ? thr : brk;
    s.braking = stop; // brake pedal actually braking (for the brake lights)

    // ---- Drivetrain: engine → clutch → gearbox → diff ----
    const E = SPEC.engine;
    const gr = ratio(s.gear);
    let driveTorque = 0;   // at the driven wheels, N·m
    // The limiter cuts the fuel at the redline and gives it back a little below: the engine bounces on it.
    if (s.rpm >= E.redline) s.cut = true; else if (s.rpm < E.redline - 160) s.cut = false;
    // Lifted for an upshift, as a driver (or the box's own computer) does; on the way down the pedal is yours.
    // (nor does the foot go back down before the clutch has brought the revs down to the new gear)
    const gas = !s.upshift ? go : s.shifting > 0 ? 0 : s.sync ? go * clamp(1 - (s.rpm - wheelRpm(s.gear)) / 800, 0, 1) : go;
    s.gas = s.shifting > 0 && !SPEC.quickBox ? 0 : s.cut ? 0 : gas;
    // Turbo: the boost chases what the pedal asks for, slowly at low revs, quicker as the exhaust flows
    // (Honda's map: 1.5 s at 1500 rpm, 0.5 s near 2800); it goes in a blink when the throttle shuts.
    let air = 1;
    if (E.turbo) {
      const U = E.turbo, want = clamp(((SPEC.quickBox ? go : gas) - U.base) / (1 - U.base) + 0.1, 0, 1);
      s.boost += (want - s.boost) * Math.min(1, dt / (want > s.boost ? U.size * 0.65 * Math.pow(1500 / Math.max(s.rpm, 1000), 1.8) : 0.15));
      if (U.second) { // the second turbo coming in: a hole for a moment
        if (s.rpm > U.second && !s.twin) { s.twin = true; s.dip = 0.3; } else if (s.rpm < U.second - 1200) s.twin = false;
        s.dip = Math.max(0, s.dip - dt);
      }
      air = (U.base + (1 - U.base) * s.boost) * (s.dip > 0 ? 0.88 : 1);
    }
    const open = gr === 0 || s.shifting > 0 || input.handbrake;
    const idling = () => { if (s.rpm < E.idle * 0.9) s.rpm = E.idle * 0.9; };
    if (open) {
      // Clutch pedal down: the engine spins free on its own torque against its own
      // inertia (a blip revs it up in a blink; off the throttle it falls on its friction).
      // With the rev-match aid on, the box blips for you; off, a downshift needs your
      // own blip (heel-toe), automatic or manual. A twin-clutch box always matches: its computer does it.
      if ((s.revMatch || SPEC.quickBox) && gr !== 0 && !input.handbrake) s.rpm += (clamp(wheelRpm(s.gear), E.idle, E.redline) - s.rpm) * (1 - Math.exp(-dt * (SPEC.quickBox ? 5 / SPEC.shiftTime : 30))); // (a twin clutch has the next gear turning at the right speed before it hands over)
      // The rev cap holds here too (no flare between gears), but not on the brakes,
      // so a heel-toe blip is still yours to place.
      else s.rpm += (engineTorque(E, s.rpm, gas, stop > 0.05 ? 0 : s.rpmCap, air, s.cut, thick) / E.inertia) * dt * RPM;
      s.rpm = clamp(s.rpm, E.idle, E.redline + 300);
      s.sync = gr !== 0 && !input.handbrake;
      s.twist = 0;
    } else {
      // The clutch: friction between engine and gearbox. What it can carry comes back over clutchIn after a
      // shift; pulling away, the driver's foot lets through what keeps the engine at its bite point; and with
      // the throttle shut it opens before the engine would stall, so a parked car doesn't creep.
      const rpmW = wheelRpm(s.gear); // + when the wheels turn the way this gear drives (R included)
      const te = engineTorque(E, s.rpm, gas, s.rpmCap, air, s.cut, thick);
      const wE = s.rpm / RPM;
      let cap = SPEC.clutchTorque;
      if (s.sync) { s.clutchT += dt; cap *= clamp(s.clutchT / SPEC.clutchIn, 0, 1); }
      const held = E.idle + 250 + (Math.abs(s.gear) === 1 ? gas * gas * Math.max(1000, E.redline * 0.5 - E.idle - 250) : gas * 700); // (floored from rest: half the redline, where it pulls)
      if (gas > 0) { if (rpmW < held) cap = Math.min(cap, Math.max(0, te + (E.inertia * (wE - held / RPM)) / 0.08)); }
      else cap *= clamp((rpmW - E.idle * (0.72 + 0.7 * stop)) / (E.idle * (0.28 + 0.3 * stop)), 0, 1); // (sooner in a hard stop: the engine's weight would push on)
      // The shafts between box and wheels twist like a long spring, with a little play in the gears: solved
      // together with the engine's turning and the wheels', so it holds at any stiffness. As far as the clutch
      // can carry; past that it slips.
      let Iw = 0, road = 0; // the driven wheels, held by their tyres (what the road pulls back, and how fast that grows)
      for (const w of driven) { const J = (w.mw || SPEC.wheelInertia / (radius * radius)) * radius * radius; Iw += (w.share * w.share) / J; road += (w.share * ((w.F || 0) + (w.D || 0) * (w.u - (w.uF ?? w.u))) * radius) / J; }
      const JE = E.inertia * gr * gr, k = SPEC.shaft ?? 20e3, play = (SPEC.play ?? 0.025) / 2;
      const c = 0.2 * Math.sqrt((k * JE * Jcar) / (JE + Jcar)) * (s.vel.lengthSq() < 1 ? 4 : 1), q = k * dt + c;
      const rel = wE / gr - rpmW / RPM / gr + dt * (te * gr / JE + road);
      const twist = s.twist + rel * dt, tw = twist - clamp(twist, -play, play);
      let Ts = (k * tw + c * rel) / (1 + q * dt * (1 / JE + SPEC.efficiency * Iw));
      if (Ts * tw <= 0) Ts = 0;
      const most = cap * Math.abs(gr);
      if (Math.abs(Ts) > most) { Ts = clamp(Ts, -most, most); s.twist = Ts / k + Math.sign(Ts) * play; s.slipping = true; }
      else { s.twist += (rel - dt * Ts * (1 / JE + SPEC.efficiency * Iw)) * dt; s.slipping = false; }
      s.rpm = clamp((wE + ((te - Ts / gr) / E.inertia) * dt) * RPM, 0, E.redline + 1500);
      idling();
      driveTorque = Ts * (Ts * gr > 0 ? SPEC.efficiency : 1);
      s.clutchSlip = s.sync ? s.rpm - rpmW : 0;
      if (s.sync && s.clutchT >= SPEC.clutchIn && (!s.slipping || rpmW < held)) { s.sync = false; s.clutchSlip = 0; }
    }

    // ---- Aero ----
    // Drag opposes the car's actual velocity, its size set by the full speed and by
    // how much of the car faces the air (nose-on vs. side-on). Downforce needs air
    // flowing from the front.
    // (what the air meets is the car's speed through it: the wind's taken off. A gust gets to the nose before the tail, so
    // while it passes the wind differs along the car, and that turns it like a spin would.)
    const vfa = vf - gale.along, vla = vl - (gale.nose + gale.tail) / 2, ra = r - (gale.nose - gale.tail) / wheelbase, RHO = s.rho;
    const speed = Math.hypot(vfa, vla);
    // In another car's wake (s.draft 0..1, set by whoever knows where the other cars
    // are: race/race.js) the air arrives already moving: less drag, and a little less
    // downforce too.
    const wake = (1 - SPEC.draftDrag * s.draft) * (1 - SPEC.pushDrag * s.push);
    const sinB = speed > 1 ? vla / speed : 0, cos2 = 1 - sinB * sinB;
    // A wing that moves: up at speed and down again when slow, or stood on end as an air brake.
    const W = SPEC.wing;
    if (W) {
      if (W.brake ? stop > 0.3 && vf > W.up : vf > W.up) s.wingUp = true; else if (W.brake ? !(stop > 0.1) || vf < W.down : vf < W.down) s.wingUp = false;
      s.wing = clamp(s.wing + (s.wingUp ? dt : -dt) / W.time, 0, 1);
    }
    const dragX = -0.5 * RHO * (aero.cdA + (W ? s.wing * W.drag : 0)) * wake * (1 + SPEC.yawDrag * sinB * sinB) * speed * vfa;
    const copArm = aero.copArm + SPEC.copAhead * wheelbase * cos2;
    const kSide = 0.5 * RHO * aero.cdASide * (1 + SPEC.cyGain * cos2) * speed;
    const dragY = -kSide * (vla + ra * copArm); // the crossflow where it pushes
    const yawAero = copArm * dragY - kSide * ra * aero.spread;
    // Downforce per axle (its share: aeroFront), each a little stronger as that end
    // sits lower (underbody / diffuser): a car squatting or diving shifts its balance.
    const q = 0.5 * RHO * vfa * vfa;
    // ... until it is all but touching: then the air can't get under and up to a third is lost, over 15 mm, not at a stroke.
    const nearer = (dz) => { const low = SPEC.floor ? clamp((0.025 - SPEC.floor - dz) / 0.015, 0, 1) : 0; return clamp(1 - SPEC.aeroHeight * dz, 0.8, 1.25) * (1 - 0.3 * low * low * (3 - 2 * low)); };
    const downF = q * (SPEC.clAF ?? SPEC.clA * SPEC.aeroFront) * (1 - SPEC.draftFront * s.draft) * nearer(s.heave + s.pitch * frontArm);
    const downR = q * ((SPEC.clAR ?? SPEC.clA * (1 - SPEC.aeroFront)) + (W ? s.wing * W.rear : 0)) * (1 - SPEC.draftRear * s.draft) * nearer(s.heave + s.pitch * rearArm);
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
          // The angle of most grip is the ground's as much as the tyre's: on gravel over twice asphalt's (s.wide).
          const slip = soft * (countering ? ramp * SPEC.counterSlip + over : s.wide * (ramp * SPEC.feelSlip + over));
          const feel = (countering ? travel : rolling) + key * Math.min(slip, soft * SPEC.feelSlipMax * (countering ? 1 : s.wide));
          target = clamp((1 - w) * direct + w * feel, -SPEC.steerLock, SPEC.steerLock);
          follow = w * (countering ? steerCounter : steerIn);
          feelW = w;
        }
      }
      const outward = Math.abs(target) > Math.abs(s.steer) && Math.sign(target) === Math.sign(s.steer || target);
      let rate = Math.max(outward ? steerOut : steerIn, follow);
      // Turning with the rotation, the hands hold the wheel: a held key winds it on as
      // the car turns in, but doesn't unwind it by itself if the rear steps out (braking,
      // lifting, power): the fronts lose angle to the road and steady the car, as with a
      // real wheel. Countersteering, the hands let it come back as the slide recovers.
      if (!countering && Math.sign(key) * (target - s.steer) < 0) rate = (1 - feelW) * steerIn;
      const was = s.steer;
      s.steer += clamp(target - s.steer, -rate * dt, rate * dt);
      // A held key never turns the wheels the other way: holding D (right) can't wind
      // on left lock by itself when the rear steps out. The wheel only comes back to
      // centre, and countersteering is the other key, yours to press. (A countersteer
      // still unwinds as the slide comes back, as your hands would.)
      // Coming off the other lock it goes through centre at the speed of hands.
      if (feelW > 0 && Math.sign(s.steer) === -Math.sign(key)) s.steer = -Math.sign(key) * Math.min(Math.abs(s.steer), Math.max(0, was * -Math.sign(key) - feelW * (countering ? steerCounter : steerIn) * dt));
    } else {
      s.steerDir = 0;
      s.steerHold = 0;
      s.counterLatch = false;
      // Keys off: the wheel comes back to centre smoothly and stops there. It never
      // swings past centre into a countersteer by itself: if the rear is sliding, the
      // car keeps rotating until you countersteer (the other key) or ease the throttle.
      const before = s.steer;
      s.steer += clamp(-s.steer * SPEC.returnRate, -SPEC.returnMax, SPEC.returnMax) * clamp(Math.abs(vf) / 6, 0, 1) * dt;
      if (Math.sign(s.steer) !== Math.sign(before)) s.steer = 0;
    }
    const tanD = Math.tan(s.steer);
    // The propshaft turns a solid axle about itself: its left wheel is pressed down, its right one lifted, N each.
    const twist = AX[1].live ? (driveTorque * (1 - frontShare)) / (SPEC.finalDrive * track) : 0;
    // Over a crest the road falls away under the car (lighter on its springs); through a dip it pushes
    // up (heavier): the road's vertical curve times speed squared, on body and wheels alike.
    // (A banked bend's load is in this too: straight on from there the road rises. Nothing to add: bank-lab.js.)
    const lightness = slope.on ? -(s.vel.x * s.vel.x * slope.hxx + 2 * s.vel.x * s.vel.y * slope.hxz + s.vel.y * s.vel.y * slope.hzz) : 0;
    for (const t of tyres) {
      // Load: static share + what the spring, damper and anti-roll bar push now.
      // (Its own height: 0 but on a kerb or in a gutter, contact.js. What counts is the body's height over its wheel.)
      const foot = t.foot;
      let fo = 0, nf = 0, ns = 0;
      if (foot.on) {
        const c = Math.cos(t.steer), sn = Math.sin(t.steer), px = vf - r * t.s, py = vl + r * t.f;
        nf = foot.nx * fwd.x + foot.nz * fwd.y; ns = foot.nx * side.x + foot.nz * side.y; fo = px * nf + py * ns;
        foot.step(dt, along, fo, px * c + py * sn, c * nf + sn * ns, Math.abs(c * ns - sn * nf), t.load, clamp((1 - t.surf.grip) * 4, 0, 1) * (t.surf.name === 'gutter' ? 0 : 1), thr > 0.05 || brk > 0.05);
      }
      const sgn = Math.sign(t.s) || 1;
      const axle = t.front ? 0 : 1, O = t.other;
      // The body over the wheel (+ hangs, − squashed), and how fast.
      const dz = s.heave + s.pitch * t.f + s.roll * t.s - t.zw, dzO = s.heave + s.pitch * O.f + s.roll * O.s - O.zw;
      const dzV = s.heaveV + s.pitchV * t.f + s.rollV * t.s - t.vw;
      // Spring (it can only push), damper, bar, and the stops at both ends of its travel.
      t.Fs = Math.max(0, t.cornerMass * G - t.k * dz) - damp(dzV, t) - t.arb * (dz - dzO) + stopAt(-dz - ride.gap) * give(-dzV) - stopAt(dz - ride.droop) * give(dzV);
      // Through the links: transferred at once, without leaning the body. Each independent wheel's own side force
      // pushes at its own links, and the outer one's pushes harder: they lift the body a little (a swing axle, a lot).
      // A solid axle is held in one place, so it only transfers.
      const ax_ = AX[axle], links = t.jack = ax_.jack ? (-t.hold * ax_.rc * sgn) / (track / 2) : (-(t.hold + O.hold) * ax_.rc * sgn) / track;
      // The tyre is a spring too: what it is squashed by is the load. Off the ground it carries none.
      if (bumps) { // (the road's own bumps, through the same 12 Hz the tyre's carcass and tread smooth a kerb by: contact.js)
        const go = Math.min(1, Math.abs(vf) / 2), d = t.rd + t.rdv * along; let h = bumps.at(t.rs + t.rsv * along, d);
        t.tack = bumps.tack; if (h < -0.02) h = Math.max(h, bumps.at(t.rs + t.rsv * along + 0.13, d) - 0.027, bumps.at(t.rs + t.rsv * along - 0.13, d) - 0.027); // (a small hole's rims carry it)
        t.rv += (TREAD * TREAD * (h * go - t.ry) - 2 * TREAD * t.rv) * dt; t.ry += t.rv * dt;
      } else if (t.ry !== 0 || t.rv !== 0) { t.rv += (-TREAD * TREAD * t.ry - 2 * TREAD * t.rv) * dt; t.ry += t.rv * dt; if (Math.abs(t.ry) < 1e-6) t.ry = t.rv = 0; t.tack = 1; }
      t.load = clamp(t.Nst + ride.tyre * (foot.y + t.ry - t.zw) + tyreDamp * Math.sqrt(t.mu) * (foot.vy + t.rv - t.vw), 0, 4 * t.Nst);
      t.vwNext = t.vw + dt * ((t.load - t.Fs - t.link - links + (ax_.live ? -sgn * twist : 0)) / t.mu - G + lightness);
      if (foot.on) s.knock = Math.max(s.knock, t.load / t.Nst);
      { const j = (t.load - t.was) / t.Nst; if (j > s.jolt) { s.jolt = j; s.joltSide = Math.sign(t.s); } t.was += (t.load - t.was) * dt * 10; }
      let grip = T.mu * (t.front ? 1 : T.rearGrip) * t.load * Math.max(0.5, 1 - T.loadSensitivity * (t.load / nominal - 1));
      const over = t.warm * t.surf.grip * t.tack * t.aqua, long = t.cover > 0 ? T.muLong + (1 - T.muLong) * t.cover : T.muLong;
      grip *= t.cover > 0 ? over + (t.snow - over) * t.cover : over; // (the tread is as cold as the snow: that is in the snow's figure)

      // Camber: standing, plus the body's roll, less what the links take back as the wheel is pressed up.
      // (Body roll + lifts the +side, leaning the body and its wheels toward -side.) A solid axle only leans with the road.
      const up = ax_.live ? (dzO - dz) / 2 : -dz;
      t.lean = sgn * (ax_.lean0 - ax_.leanBy * up) - s.roll;

      // Steering with Ackermann: each front wheel aims at the same turn centre.
      // Partial Ackermann: between parallel (both wheels at s.steer) and full Ackermann.
      t.steer = t.front ? s.steer + SPEC.ackermann * (Math.atan2(wheelbase * tanD, wheelbase - t.s * tanD) - s.steer) : 0;
      // Toe: standing, with travel, and as the bushes give to the side force. Nothing else steers a rear wheel.
      t.steer -= sgn * (ax_.toe0 + ax_.toeBy * up) - t.hold * ax_.pushBy;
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
      const wide = t.soft * t.wide; // (a warm tyre's, and the ground's)
      const sigma = (t.relax / wide) * clamp(sideCurve.rise(t.work) / sideCurve.zero, 0.12, 1);
      t.alpha += (target - t.alpha) * (1 - Math.exp((-roll / sigma) * dt));
      // Slip ratio.
      const vRef = Math.max(Math.abs(wx), 3);
      const kn = (t.u - wx) / vRef / (T.peakRatio * wide);
      // A leaning tyre pushes toward the side its top leans (camber thrust), the same
      // as a little extra slip angle, so it shares the same grip limit.
      // It comes from the tread rolling through a leaned contact patch, so it fades
      // out as the wheel stops rolling.
      const an = (t.alpha - T.camberThrust * t.lean * clamp(Math.abs(wx) / 3, 0, 1)) / (T.peakSlip * wide);
      const rho = Math.hypot(kn, an);
      // Grip with lean: best leaning slightly into its own sideways force; any lean
      // costs a little grip along the tyre (braking, traction).
      const latShare = (an * an) / (rho * rho + 1e-9);
      const into = t.lean * (an > 0 ? -1 : 1);
      grip *= Math.max(0.8, latShare * (1 - T.camberLoss * (into - T.bestLean) ** 2) + (1 - latShare) * (1 - 15 * t.lean * t.lean));
      t.holds = grip * long; // (the most it could push along, now: limits())
      let y = latShare * sideCurve.at(rho) + (1 - latShare) * lengthCurve.at(rho), dy = latShare * sideCurve.rise(rho) + (1 - latShare) * lengthCurve.rise(rho);
      const fall = t.fall * t.slick;
      if (rho > 1 && fall !== 1) { y = 1 - (1 - y) * fall; dy *= fall; }
      const k = rho > 1e-6 ? y / rho : lengthCurve.zero;
      let fx = grip * long * k * kn, fy = -grip * k * an, heaped = 0;
      // Earth and stones heap up before a sliding tyre and push back, more the further it slides; rolling on, it leaves
      // them behind. They only ever push against the slide: a wheel spinning digs itself in instead (rolling, below).
      if (t.surf.plough > 0 || t.heap > 0) {
        const vx = t.u - wx, vs = Math.hypot(vx, wy);
        t.heap = clamp(t.heap + dt * (vs / HEAP[0] - (t.heap * Math.abs(wx)) / HEAP[1]), 0, 1);
        const push = ((t.surf.plough ?? 0) * t.load * t.heap) / Math.max(vs, 1);
        fy -= push * wy;
        if (vx * wx < 0) { fx += push * vx; heaped = push; }
      }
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
      // Water to push aside: ½ρV² on the breadth and depth of it, less once the tyre is up on top of it.
      if (t.deep > 0) {
        const vp = Math.hypot(px, py), f = 0.375 * t.deep * H.width[axle] * vp * (0.3 + 0.7 * t.touch);
        cx -= f * px; cy -= f * py;
      }
      if (t.slog > 0) { const vp = Math.hypot(px, py), f = (t.slog * Math.min(1, vp / 1.5)) / Math.max(vp, 0.1); cx -= f * px; cy -= f * py; }
      if (t.rut !== 0) { const f = t.rut * t.load; cx += f * (bumpN.x * fwd.x + bumpN.z * fwd.y); cy += f * (bumpN.x * side.x + bumpN.z * side.y); } // (down the side of a rut)
      if (foot.on) {
        // A wall's push and rub; and what lifts the wheel is paid for out of the car's speed: square to the edge as
        // far as an edge can push, the rest along the road.
        let Fo = foot.push, Fl = -foot.rub * clamp(wx, -1, 1);
        const power = t.load * Math.max(0, foot.vy), vo = Math.abs(fo), v = Math.abs(wx);
        if (power > 0 && !(foot.easy && v < 2.8)) { // (walking out of a gutter at a crawl is let off, or a car with one drive wheel hanging would sit there)
          const Fn = Math.min(power / Math.max(vo, 0.05), (foot.easy ? 0.2 : 1.5) * t.load, (m * vo) / (16 * dt)), Fa = Math.min(Math.max(0, power - Fn * vo) / Math.max(v, 0.05), 2 * t.load, (m * v) / (16 * dt));
          Fo -= Math.sign(fo) * Fn; Fl -= Math.sign(wx) * Fa;
        }
        cx += Fo * nf + Fl * c; cy += Fo * ns + Fl * sn;
      }
      Fx += cx;
      Fy += cy;
      M += t.f * cy - t.s * cx;
      t.cx = cx;
      t.cy = cy;
      t.F = fx;
      t.hold += (cy - t.hold) * linkEase;
      t.link += (fx * (fx < 0 ? antiBrake : antiDrive)[axle] - t.link) * linkEase; // (bushes and links give a little: not at once)
      t.uF = t.u;
      // How steeply this tyre's drive force changes with its wheel speed, from the
      // curve itself: steep while gripping, easing through the peak, ~0 when sliding.
      // (Used to step the wheel stably; it varies smoothly, with no cut-off.)
      const dk = rho > 1e-6 ? (dy * rho - y) / (rho * rho) : 0;
      t.D = Math.max(0, grip * long * (k + (kn * kn * dk) / Math.max(rho, 1e-6))) / (vRef * T.peakRatio * wide) + heaped;
      t.v = wx;
      t.kn = kn;
      t.work = rho;
      t.fy = cy;
      t.fyw = fy; // sideways force in the wheel's own frame (for the steering)
      t.an = an;
      // Tread heat: frictional power of the sliding (along and across the tyre) plus
      // carcass flex while rolling (heatTyres).
      t.rub += (dt * (Math.abs(fx * (t.u - wx)) + Math.abs(fy * wy))) / t.wide; // (stones roll and shear under it: less of it heats the rubber)
      t.flex += dt * T.rolling * t.load * Math.abs(wx);
      if (t.front) under = Math.max(under, Math.abs(an));
      if (t.driven && t.u - wx > 1) rearKn = Math.max(rearKn, kn * t.wide); // (its sensors know the wheels' speeds, not the ground)
      // TC counts a driven wheel as spinning only past peak slip AND a real slip speed: near a
      // standstill the ratio alone flags a few cm/s of creep and would choke the launch.
    }
    // The sill, or the floor behind it, down on a kerb or a gutter's lip: two places a side.
    let sillZ = 0, sillP = 0, sillR = 0; s.scrape = 0;
    for (const t of tyres) {
      if (!t.foot.on) {
        // On the open road: the floor under this wheel's corner, when a landing has used up springs, stops and tyre. It scrapes: what it is
        // pressed by goes into the road, and little of it comes back.
        const low = -(SILL + s.heave + s.pitch * t.f + s.roll * t.s); if (!(low > 0)) continue;
        const v = s.heaveV + s.pitchV * t.f + s.rollV * t.s, N = clamp((FLOOR * low - FLOORD * v) * (v > 0 ? 0.15 : 1), 0, 6 * t.Nst), px = vf - r * t.s, py = vl + r * t.f, k = (0.35 * N) / Math.max(1, Math.hypot(px, py));
        sillZ += N; sillP += N * t.f; sillR += N * t.s; s.scrape = Math.max(s.scrape, N); Fx -= k * px; Fy -= k * py; M += t.s * k * px - t.f * k * py;
        continue;
      }
      const f = t.f * 0.5, o = t.foot.o - (t.f - f) * (t.foot.nx * fwd.x + t.foot.nz * fwd.y), pen = t.foot.under(o) - (SILL + s.heave + s.pitch * f + s.roll * t.s);
      if (!(pen > 0)) continue;
      const N = clamp(1e5 * pen - 4e3 * (s.heaveV + s.pitchV * f + s.rollV * t.s), 0, 3 * t.Nst), px = vf - r * t.s, py = vl + r * f, k = (0.4 * N) / Math.max(1, Math.hypot(px, py));
      sillZ += N; sillP += N * f; sillR += N * t.s; s.scrape = Math.max(s.scrape, N);
      Fx -= k * px; Fy -= k * py; M += t.s * k * px - f * k * py;
    }
    Fx += dragX;
    Fy += dragY;
    M += yawAero;
    s.netCar.set(Fx, Fy);

    // ---- The car's own acceleration ----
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

    // ---- Wheels ----
    for (const t of tyres) {
      const I = SPEC.wheelInertia;
      const mw = I / (radius * radius) + dt * t.D; // semi-implicit while the tyre grips
      t.mw = mw;
      const drive = (driveTorque * t.share) / radius;
      // The tyre feels the wheel's speed over the road, so what the car itself gains this step
      // counts too: without it every wheel is as good as dt * D heavier, most at a crawl.
      const gain = dt * (ax * Math.cos(t.steer) + ay * Math.sin(t.steer));
      t.uF += gain; // (the wheel speed that would leave this force as it is)
      let u = t.u + (dt * (drive - t.F + t.D * gain)) / mw;
      // Brakes, handbrake and rolling resistance resist the wheel turning.
      // ABS: a valve that lets the pressure out when a wheel slows too fast for the car and builds it up again once
      // the wheel is back, a few times a second. It works on the footbrake only, both rears on the lower of the two.
      if (s.abs && stop > 0 && !(input.handbrake && !t.front) && Math.abs(t.v) > 1.5) {
        const sl = (Math.abs(t.v) - Math.abs(t.u)) / Math.max(Math.abs(t.v), 3) / T.peakRatio;
        if (sl > ABS.dump) { if (!t.dump) s.absHits++; t.dump = true; s.absOn = 0.25; } else if (t.dump && sl < 1) { t.dump = false; t.building = 0; }
        if (t.dump) t.p = Math.max(0, t.p - 8 * dt);
        else { t.p = Math.min(1, t.p + (t.building < 0.03 ? 3 : ABS.build) * dt); t.building += dt; }
      } else { t.p = 1; t.dump = false; }
      const line = t.front ? t.p : Math.min(rears[0].p, rears.at(-1).p);
      let grip = SPEC.brakeTorque * stop * line * (t.front ? brakeFront : 1 - brakeFront) / 2 / radius;
      if (!t.front && input.handbrake) grip += SPEC.handbrakeTorque / radius;
      grip *= t.bite;
      t.heat += Math.min(grip, (Math.abs(u) * mw) / dt) * Math.abs(t.u) * dt; // J into the disc (none once it has stopped turning)
      let resist = grip;
      resist += (T.rolling * (1 + 0.2 * t.damp) * (1 + Math.abs(t.u) / T.rollingSpeed) + t.surf.rolling * (1 + 2 * t.heap)) * t.load;
      u = Math.sign(u) * Math.max(0, Math.abs(u) - (dt * resist) / mw);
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
      const grab = lsd === diff && SPEC.diffLive ? (0.12 + 0.28 * clamp((rearKn - 0.4) / 0.8, 0, 1)) * rollScale : lsd.accel; // (an electronic one: light until the wheels slip)
      const cap = ((lsd.preload + (tq * gr >= 0 ? grab : lsd.decel) * Math.abs(tq)) / radius) * dt;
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
      // The GT-R's is open at a cruise and sends drive forward as its rear wheels slip, or off the line; the Evo's
      // holds on the throttle and lets go for the turn-in. Real clutches both, told how hard to press.
      const press = SPEC.centre === 'etss' ? clamp(0.04 + 1.6 * Math.max(0, rearKn - 0.3) + 0.25 * go * (1 - Math.min(1, Math.abs(s.lateral) / 9)), 0, 0.5) : SPEC.centre === 'acd' ? (go > 0.05 ? 0.5 : 0.2) : SPEC.awdCouple;
      const cap = ((press * (Math.abs(driveTorque) + 300 * m / 1550)) / radius) * dt;
      s.front = 0; // (N·m going forward through it)
      const J = clamp((uF - uR) / (1 / mF + 1 / mR), -cap, cap);
      for (const t of fronts) t.u -= J / mF;
      for (const t of rears) t.u += J / mR;
      s.front = (-J * radius) / dt;
    }

    // Traction control: trims the throttle when the rears spin past their peak.
    // On snow it has learnt from how little the car gains that there is less to be had: it holds the wheels a little past their
    // peak there (2 m/s of spin at a crawl) rather than shutting the throttle at each slip, or no car would get up a white hill with it on.
    let white = 0, soft_ = 0; for (const t of driven) { white += t.cover / driven.length; soft_ += t.wide / driven.length; }
    if (s.tc && white > 0.3) { const past = rearKn - Math.max(1.3 * soft_, 2 / (Math.max(Math.abs(vf), 3) * T.peakRatio)); s.tcCut += (clamp(1 - 0.35 * past, 0.1, 1) - s.tcCut) * Math.min(1, dt * 14); }
    // Dry or wet: it eases the throttle by how far past their peak the wheels are, and back as they return. (It used to shut
    // it at each slip and open it again slowly, which bogged the strong cars down off the line: 599 0-60 mph 4.1 s, now 3.9.)
    else if (s.tc) s.tcCut += (clamp(1 - 2 * (rearKn - 0.9), 0.1, 1) - s.tcCut) * Math.min(1, dt * 30);
    else s.tcCut = 1;

    // ---- Body: chassis on the road ----
    s.vel.addScaledVector(fwd, ax * dt).addScaledVector(side, ay * dt);
    s.yaw += (M / Iyaw) * dt;
    s.heading += s.yaw * dt;
    car.position.x += s.vel.x * dt;
    car.position.z += s.vel.y * dt;

    // ---- Body on its springs: heave, pitch, roll ----
    let Fz = -down + mUp * lightness;
    let Mp = Fx * cgHeight - (downF * frontArm + downR * rearArm);
    // Only what the links do not carry leans the body; and a propshaft turning a solid axle leans it the other way.
    let Mr = Fy * cgHeight + twist * track;
    for (const t of tyres) {
      t.vw = t.vwNext; t.zw += t.vw * dt;
      const dF = t.Fs + t.link + t.jack - t.cornerMass * G;
      Fz += dF;
      Mp += dF * t.f;
      Mr += dF * t.s;
    }
    // Leaning, its weight stands to one side of its wheels, and that helps it over.
    let carried = 0; for (const t of tyres) carried += t.load;
    Mr += carried * (cgHeight + Math.max(0, s.heave)) * Math.sin(s.roll);
    Fz += sillZ; Mp += sillP; Mr += sillR;
    s.heaveV += (Fz / mUp) * dt;
    s.pitchV += (Mp / Np) * dt;
    s.rollV += (Mr / Nr) * dt;
    s.heave += s.heaveV * dt;
    s.pitch += s.pitchV * dt;
    s.roll += s.rollV * dt;
    s.hop = Math.max(0, Math.min(...tyres.map((t) => t.zw - t.foot.y)) - 0.02); // m every wheel is off the ground

    // One side right off the road and leaning hard: from here it goes over as one piece (tumble).
    if (Math.abs(s.roll - banked()) > 0.3 && tyres.every((t) => t.load === 0 || t.s * s.roll < 0) && s.roll * s.rollV > 0) goOver();

    // Parked with nothing pressed: settle rather than creep.
    if (!thr && !brk && s.vel.length() < 0.15 && Math.abs(s.yaw) < 0.05) {
      car.position.x -= s.vel.x * dt; car.position.z -= s.vel.y * dt; // (nor let this step's own pull downhill add up)
      s.vel.set(0, 0);
      s.yaw = 0;
      for (const t of tyres) t.u = 0;
    }
    s.accel = ax;
    s.lateral = ay;
    s.understeer = under;
    s.rearSteer = rears.reduce((a, t) => a + t.steer, 0) / rears.length; // rad, + left: what the rear links steer by themselves
    // Self-aligning torque: the side force acts a little behind the wheel's centre (25 mm rolling straight, less as the
    // tyre slips), and the caster adds its own arm. It fades before the grip does: the warning in a driver's hands.
    let Mz = 0, held = 0, all = 0;
    for (const t of fronts) { const tp = 0.025 * Math.max(0, 1 - Math.abs(t.an) / 1.6); Mz += t.fyw * (tp * t.load / nominal + 0.02); held += Math.abs(t.fyw) * tp; all += Math.abs(t.fyw) * 0.025; }
    s.rack = Mz / SPEC.steerRatio; s.light = Math.max(all > 5 ? 1 - held / all : 0, 1 - fronts.reduce((a, t) => a + t.touch, 0) / fronts.length); // (floating, the wheel goes light too)
    s.frontAlpha = fronts.reduce((a, t) => a + Math.abs(t.alpha), 0) / fronts.length;
    s.rearAlpha = rears.reduce((a, t) => a + Math.abs(t.alpha), 0) / rears.length;
    s.frontWork = fronts.reduce((a, t) => a + t.work, 0) / fronts.length;
    s.rearWork = rears.reduce((a, t) => a + t.work, 0) / rears.length;
  }

  // ---- Rolling over (design/physics/145-air-and-rollover.md) ----
  // Seen from behind it is one stiff piece turning about its length: tyres, sills, sides and the roof's edges each push
  // and rub where they touch the road. It ends back on its wheels, or lying still; after OVER s it is set upright.
  const OVER = 2, tum = { on: false, y: 0, vy: 0, roll: 0, rollV: 0, rel: 0, still: 0, t: 0, sx: 0, sz: 0, up: 0 };
  const hull = (() => {
    const o = car.userData.outline, hw = o ? Math.abs(o.left - o.right) / 2 : track / 2 + 0.12, H = o?.height ?? 1.3, len = [(o?.front ?? zFront + 0.8) * 0.8 - zCg, (o?.rear ?? zRear - 0.8) * 0.8 - zCg];
    const at = []; // [toward +side, up from the CG, ahead, tyre]
    for (const t of tyres) at.push([t.s, -cgHeight, t.f, t]);
    for (const f of len) for (const q of [-1, 1]) at.push([q * hw, 0.25 - cgHeight, f], [q * hw, 0.55 * H - cgHeight, f]);
    for (const f of [0.35 * len[0], 0.55 * len[1]]) for (const q of [-1, 1]) at.push([q * 0.62 * hw, H - cgHeight, f]);
    // (what each stands over: the ground under the nearest wheel, so a kerb or a gutter holds it up too)
    for (const p of at) p[4] = p[3] ?? tyres.reduce((b, t) => (Math.hypot(t.s - p[0], t.f - p[2]) < Math.hypot(b.s - p[0], b.f - p[2]) ? t : b));
    return at;
  })();
  // How far the ground itself leans the car: one side up on a kerb, or down in a gutter.
  const banked = () => { let a = 0; for (const t of tyres) if (t.foot.on) a += t.foot.y * Math.sign(t.s) / 2; return a && Math.atan2(a, track); };
  function goOver() {
    const low = tyres.filter((t) => t.s * s.roll < 0), t = low[0], N = low.reduce((a, q) => a + q.load, 0);
    const lift = (q) => tyres.filter((w) => w.s * q > 0).reduce((a, w) => a + w.zw, 0) / 2, tilt = Math.atan2(lift(1) - lift(-1), track);
    Object.assign(tum, { on: true, roll: s.roll, rollV: s.rollV, rel: s.roll - tilt, still: 0, t: 0 });
    tum.y = t.foot.y + cgHeight * Math.cos(s.roll) - t.s * Math.sin(s.roll) - N / (low.length * 2e5);
    tum.vy = N > 0 ? -s.rollV * (t.s * Math.cos(s.roll) + cgHeight * Math.sin(s.roll)) : s.heaveV;
    s.hit = Math.max(s.hit, 0.2);
  }
  function tumble(dt, along) {
    const fwd = new THREE.Vector2(Math.sin(s.heading), Math.cos(s.heading)), side = new THREE.Vector2(fwd.y, -fwd.x), vf = s.vel.dot(fwd), vl = s.vel.dot(side);
    const c = Math.cos(tum.roll), sn = Math.sin(tum.roll), stop = (s.gear < 0 ? s.input.throttle : s.input.brake) || s.input.handbrake ? 1 : 0;
    let Fx = 0, Fy = 0, Fz = -m * G, M = 0, Mr = 0, wheels = 0; s.scrape = 0;
    for (const t of tyres) {
      if (t.foot.on) { const nf = t.foot.nx * fwd.x + t.foot.nz * fwd.y, ns = t.foot.nx * side.x + t.foot.nz * side.y; t.foot.step(dt, along, (vf - s.yaw * t.s) * nf + (vl + s.yaw * t.f) * ns, vf, vl, nf, Math.abs(ns), t.load, 0, false); }
      t.load = 0; t.cx = t.cy = 0;
    }
    for (const [u, w, f, t, under] of hull) {
      const L = u * c - w * sn, h = u * sn + w * c, pen = under.foot.y - (tum.y + h);
      if (!(pen > 0)) continue;
      const vz = tum.vy + tum.rollV * L, N = Math.max(0, Math.min(2e5 * pen, 8 * nominal) - 9e3 * vz * (vz < 0 ? 1 : 0.6));
      const vx = vf - s.yaw * L, vy = vl + s.yaw * f - tum.rollV * h; // (its own speed over the road)
      // (a tyre rolls along itself while it stands, and only rubs once it lies on its side)
      const flat = t ? Math.abs(c) : 0, mu = (t ? T.mu * t.surf.grip : 0.45), k = (mu * N) / Math.max(0.4, Math.hypot(vx, vy)), rub = t && !stop ? k * (1 - flat) + 0.015 * N : k;
      const fx = -rub * vx, fy = -k * vy;
      Fx += fx; Fy += fy; Fz += N; M += f * fy - L * fx; Mr += N * L - fy * h;
      if (t) { t.load = N; t.cx = fx; t.cy = fy; if (flat > 0.5) { wheels++; t.u = vx; } } else s.scrape = Math.max(s.scrape, N);
    }
    for (const t of tyres) if (!t.load) t.u *= 1 - Math.min(1, dt * (stop ? 20 : 0.6));
    let gF = 0, gS = 0;
    if (slope.on) { const n = Math.sqrt(1 + slope.gx * slope.gx + slope.gz * slope.gz); gF = (-G * (slope.gx * fwd.x + slope.gz * fwd.y)) / n; gS = (-G * (slope.gx * side.x + slope.gz * side.y)) / n; }
    s.accel = Fx / m + gF; s.lateral = Fy / m + gS; s.netCar.set(Fx, Fy);
    s.vel.addScaledVector(fwd, s.accel * dt).addScaledVector(side, s.lateral * dt);
    s.yaw += (M / Iyaw) * dt; s.heading += s.yaw * dt;
    car.position.x += s.vel.x * dt; car.position.z += s.vel.y * dt;
    tum.vy += (Fz / m) * dt; tum.y += tum.vy * dt;
    tum.rollV += (Mr / Iroll) * dt; tum.roll += tum.rollV * dt;
    tum.rel *= 1 - Math.min(1, dt / 0.08); s.pitch *= 1 - Math.min(1, dt / 0.1); s.pitchV = 0;
    s.rpm += (SPEC.engine.idle * (1 + 2 * (s.input.throttle || 0)) - s.rpm) * Math.min(1, dt * 3);
    s.under = s.understeer = 0; tum.t += dt;
    // Which way up: whole turns come off.
    if (Math.abs(tum.roll) > Math.PI) tum.roll -= Math.sign(tum.roll) * 2 * Math.PI;
    s.roll = tum.roll; s.rollV = tum.rollV; s.heave = 0; s.hop = Math.max(0, tum.y - cgHeight);
    if (Math.abs(tum.roll - banked()) < 0.2 && wheels > 2) {
      // Back on its wheels: the springs take it from here.
      tum.on = false; s.heave = tum.y - cgHeight; s.heaveV = tum.vy;
      for (const t of tyres) { t.zw = t.foot.y; t.vw = 0; t.link = 0; t.alpha = 0; }
      return;
    }
    tum.still = s.vel.length() < 0.5 && Math.abs(tum.rollV) < 0.3 || tum.t > 9 ? tum.still + dt : 0;
    s.over = tum.still;
    if (tum.still > OVER) upright();
  }
  // Set back on its wheels where it lies, standing, in first.
  function upright() {
    tum.on = false; s.over = 0; s.righted = (s.righted ?? 0) + 1;
    s.vel.set(0, 0); s.yaw = s.speed = s.slip = s.steer = 0;
    s.pitch = s.roll = s.heaveV = s.pitchV = s.rollV = 0; s.heave = 0.05; s.gear = 1; s.rpm = SPEC.engine.idle; s.shifting = 0; s.sync = false; s.clutchSlip = 0; s.twist = s.boost = 0; s.cut = false; s.wing = 0; s.wingUp = false;
    for (const t of tyres) { t.foot.clear(); t.ry = t.rv = t.zw = t.vw = t.u = t.alpha = t.fyw = t.an = t.link = t.heap = 0; }
  }

  // Always whole steps of 1/HZ s, whatever the screen's rate: time left over waits for the next
  // frame, so the same keys drive the same way at 30, 60 or 240 pictures a second. The car is
  // shown where it will be at the frame's own moment (`ahead` of its last step). Keys, gears and
  // surfaces are read at least 60 times a second.
  function update(dt, input) {
    if (!(dt > 0)) return; // first frame (or a paused tab) has no elapsed time
    dt = Math.min(dt, 1 / 15);
    car.position.x -= ahead.x + tum.sx; car.position.z -= ahead.y + tum.sz;
    due += dt * HZ;
    let n = Math.floor(due + 1e-6);
    due = Math.max(0, due - n);
    s.impact = null; for (; n > 0; n -= EACH) tick(Math.min(n, EACH) / HZ, input);
    const left = due / HZ;
    ahead.copy(s.vel).multiplyScalar(left);
    // (gone over, the car turns about its middle, not about the road under it)
    const lean = tum.on ? cgHeight * Math.sin(tum.roll) : 0; tum.sx = lean * Math.cos(s.heading); tum.sz = -lean * Math.sin(s.heading);
    car.position.x += ahead.x + tum.sx; car.position.z += ahead.y + tum.sz;
    car.rotation.y = s.heading + s.yaw * left;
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
        while (g > 1 && road(g) < SPEC.downshiftRpm && road(g - 1) < (g === 2 && input.brake > 0.15 ? 2000 : up - 700)) g--; // (1st not until it has nearly stopped)
        if (g !== s.gear) shiftTo(g);
      }
    }
    if (!(input.throttle > 0.05)) s.blipArmed = true;
    s.shifting = Math.max(0, s.shifting - dt);

    const n = Math.round(dt * HZ);
    readSlope();
    // What each tyre is standing on (it changes slowly next to the physics rate).
    for (const t of tyres) {
      t.surf = world.surface
        ? world.surface(car.position.x + side.x * t.wx + fwd.x * t.wz, car.position.z + side.y * t.wx + fwd.y * t.wz)
        : FIRM;
      // (it comes on to new ground over the length of its own print)
      const wide = t.surf.wide ?? 1, fall = t.surf.fall ?? 1;
      if (t.wide !== wide || t.fall !== fall) { const q = 1 - Math.exp((-Math.max(1, s.vel.length()) * dt) / 0.12); t.wide += (wide - t.wide) * q; t.fall += (fall - t.fall) * q; if (Math.abs(wide - t.wide) + Math.abs(fall - t.fall) < 1e-3) { t.wide = wide; t.fall = fall; } }
      if (world.relief) {
        const ox = side.x * t.wx + fwd.x * t.wz, oz = side.y * t.wx + fwd.y * t.wz;
        t.foot.read(world, car.position.x + ox, car.position.z + oz, s.vel.x + s.yaw * oz, s.vel.y - s.yaw * ox, dt);
      }
    }
    // Where each wheel runs on the road, and how fast it goes along and across it (its bumps are asked for each step).
    bumps = null; for (const t of tyres) t.rut = 0;
    if (world.rough && !tum.on) {
      const B = world.rough; B.spot(car.position.x, car.position.z);
      if (B.on) {
        bumps = B; bumpN.x = B.nx; bumpN.z = B.nz;
        for (const t of tyres) {
          const ox = side.x * t.wx + fwd.x * t.wz, oz = side.y * t.wx + fwd.y * t.wz, vx = s.vel.x + s.yaw * oz, vz = s.vel.y - s.yaw * ox;
          t.rd = B.d + ox * B.nx + oz * B.nz; const q = 1 / Math.max(0.3, 1 - B.k * t.rd); // (round a bend the inside is the shorter way)
          t.rs = B.s + (ox * B.tx + oz * B.tz) * q; t.rsv = (vx * B.tx + vz * B.tz) * q * dt; t.rdv = (vx * B.nx + vz * B.nz) * dt;
          t.rut = B.rut ? B.rut(car.position.x + ox, car.position.z + oz, t.rd) : 0;
        }
      }
    }
    // How far the hands turn for the best of this ground: what the front tyres stand on, by the grip each has, as felt over 0.3 s.
    { let a = 0, b = 0; for (const t of fronts) { const g = t.load * t.surf.grip + 1; a += g * (t.surf.wide ?? 1); b += g; } const w = a / b; if (s.wide !== w) s.wide = Math.abs(w - s.wide) < 1e-3 ? w : s.wide + (w - s.wide) * Math.min(1, dt / 0.3); }
    { // The air it is in: how dense, and the wind there, across and along the car.
      const A = world.air?.(car.position.x, car.position.z), fx = Math.sin(s.heading), fz = Math.cos(s.heading), L = Math.min(1, (dt * Math.max(5, s.vel.length())) / wheelbase);
      s.rho = A ? A.rho : AIR; gale.along = A ? A.x * fx + A.z * fz : 0; gale.nose = A ? A.x * fz - A.z * fx : 0; gale.tail += (gale.nose - gale.tail) * L; s.wind = gale.nose; s.windAlong = gale.along;
      thick = E0.turbo ? Math.cbrt(s.rho / AIR) : s.rho / AIR; // (an engine breathes what there is; a turbo makes up most of it)
    }
    soak(); coolDiscs(dt); heatTyres(dt);
    s.knock = s.jolt = 0;
    s.rock += ((SPEC.rock ?? 0) * DEG * s.gas * (s.gear < 0 ? -0.5 : 1) - s.rock) * Math.min(1, dt * 9);
    s.hit = 0; // (s.impact is emptied once a frame, in update(): a slow frame is several of these)
    const twice = world.collide && s.vel.length() > 30 ? n >> 1 : -1; // (fast: half way through the tick as well, so it never gets deep into anything)
    for (let i = 0; i < n; i++) { if (i === twice) collide(dt / 2); if (tum.on) tumble(dt / n, (i + 1) / n); else step(dt / n, input, (i + 1) / n); }
    if (tum.on && tum.t < 0.1) s.hit = 0.2;
    if (world.collide) collide(twice < 0 ? dt : dt / 2);

    const fwd2 = new THREE.Vector2(Math.sin(s.heading), Math.cos(s.heading));
    s.speed = s.vel.dot(fwd2);
    s.slip = s.vel.dot(new THREE.Vector2(fwd2.y, -fwd2.x));
    let total = 0;
    let mx = 0;
    let mz = 0;
    s.spin = 0;
    tyres.forEach((t, i) => {
      s.loads[i] = t.load / nominal;
      s.temps[i] = t.skin; s.cores[i] = t.core; s.bars[i] = ((H.bar + 1.013) * (t.core + 273)) / ((H.warm ?? AMBIENT) + 273) - 1.013;
      s.surfaces[i] = t.surf.name;
      s.tempGrip[i] = t.warm;
      s.wheelSpeeds[i] = t.u;
      s.works[i] = t.work; s.sides[i] = t.work > 1e-6 ? Math.min(1, (t.an * t.an) / (t.work * t.work)) : 0;
      if (t.driven) s.spin = Math.max(s.spin, Math.abs(t.u - t.v));
      total += t.load;
      mx += t.load * t.s;
      mz += t.load * (t.f + zCg - (zFront + zRear) / 2);
      const moving = s.vel.length() > 0.8 || t.work > 1.5;
      s.white[i] = t.cover; s.marks[i] = moving && t.load > 0 ? clamp((t.work - 1.1) / 1.6, 0, 1) * clamp(0.4 + 0.6 * s.loads[i], 0, 1.3) : 0;
    });
    s.warmth = s.tempGrip.reduce((a, b, i) => a + b + (1 - b) * tyres[i].cover, 0) / s.tempGrip.length; // (on snow it is the snow's figure that has the cold in it)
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
    if (tum.on) { const a = tum.roll - tum.rel; if (!world.ground) { car.rotation.order = 'YXZ'; car.position.y = 0; car.rotation.z = 0; } car.rotation.z += a; car.position.y += tum.y - cgHeight * Math.cos(tum.roll); tum.up = 1; }
    else if (tum.up) { tum.up = 0; if (!world.ground) car.position.y = car.rotation.z = 0; }

    // Wheels turn at their own speeds; front pair steered (each to its own angle).
    wheels.forEach((w, i) => {
      tyres[i].spin += (tyres[i].u / radius) * dt;
      w.rotation.x = tyres[i].spin;
      // …and stand at their own heights (hanging, where the ground has dropped away, only so far)
      const t = tyres[i], up = tum.on ? t.lift * Math.exp(-dt / 0.08) : Math.max(t.zw, t.foot.y - 0.02); // (a tyre flattens, it never sinks)
      if (up !== t.lift) { w.position.y += up - t.lift; t.lift = up; }
      s.lift[i] = up; s.walls[i] = Math.abs(t.foot.push);
      // …and lean as their links make them, from the garage's own camber.
      const lean = tum.on ? 0 : clamp(AX[t.front ? 0 : 1].lean0 * (Math.sign(t.s) || 1) - t.lean, -0.12, 0.12) * clamp(s.vel.length() / 3, 0, 1);
      t.tip += (lean - t.tip) * Math.min(1, dt * 15); w.rotation.z = standZ[i] + t.tip;
    });
    pivots.forEach((p, i) => { p.rotation.y = pivotTyre[i].steer; });

    // The body sits where its springs put it.
    if (body) {
      body.position.y += s.heave + SPEC.rideRaise - shownHeave;
      shownHeave = s.heave + SPEC.rideRaise;
      body.rotation.x = baseRot.x - s.pitch;
      body.rotation.z = baseRot.z + (tum.on ? tum.rel : s.roll + s.rock);
    }
  }

  // Barriers: every point of the car's outline that touches takes its share of the hit (hit.js), by what it is up against
  // (world.collide's kind): a little bounce, some scraping. Then the car is pushed clear by the deepest.
  // The body's own outline (cars.js outline): its four corners and the middle of each
  // side, so no part of it, nose, tail or flank, ends up through a wall. (A car without
  // one: about where its bumpers and flanks are.)
  const fp = car.userData.outline;
  const corners = fp
    ? [[fp.front, fp.left], [fp.front, fp.right], [fp.rear, fp.left], [fp.rear, fp.right], [(fp.front + fp.rear) / 2, fp.left], [(fp.front + fp.rear) / 2, fp.right]]
    : [[zFront + 0.95, xCg + track / 2 + 0.2], [zFront + 0.95, xCg - track / 2 - 0.2], [zRear - 0.95, xCg + track / 2 + 0.2], [zRear - 0.95, xCg - track / 2 - 0.2]];
  const cOff = fp ? [fp.oz, fp.ox] : [0, 0]; // model space to the car's (its position)
  const LOW = 0.07; // m under the CG that a bumper beam takes a push (an estimate)
  const NEAR = 0.012; // m: a corner this close to the wall touches it too
  function collide(since) { // (since: s since it last looked)
    for (let pass = 0; pass < 3; pass++) {
      const fwd = new THREE.Vector2(Math.sin(s.heading), Math.cos(s.heading));
      const side = new THREE.Vector2(fwd.y, -fwd.x);
      let worst = null; const hits = [];
      const spot = ([cz, cx], ex, ez) => { const px = cx + cOff[1], pz = cz + cOff[0]; return world.collide(car.position.x + side.x * px + fwd.x * pz + ex, car.position.z + side.y * px + fwd.y * pz + ez, undefined, !fp); };
      for (const c of corners) {
        const hit = spot(c, 0, 0); if (!hit) continue;
        const h = { ...hit, c, f: c[0] - zCg, sd: c[1] - xCg }; hits.push(h); if (!worst || h.pen > worst.pen) worst = h;
      }
      if (worst) for (const c of corners) if (!hits.some((h) => h.c === c)) { // (and those all but touching)
        const hit = spot(c, -worst.nx * NEAR, -worst.nz * NEAR); if (hit) hits.push({ ...hit, pen: hit.pen - NEAR, c, f: c[0] - zCg, sd: c[1] - xCg });
      }
      // What stands in a lay-by (world.solids: boxes): the car's whole outline against each, pushed out the shortest way.
      if (fp) for (const b of world.solids?.(car.position.x, car.position.z) ?? []) {
        const cx = (fp.left + fp.right) / 2 + cOff[1], cz = (fp.front + fp.rear) / 2 + cOff[0], hw = Math.abs(fp.left - fp.right) / 2, hl = (fp.front - fp.rear) / 2;
        const mx = car.position.x + side.x * cx + fwd.x * cz, mz = car.position.z + side.y * cx + fwd.y * cz, dx = mx - b.x, dz = mz - b.z;
        const A = [[fwd.x, fwd.y, hl], [side.x, side.y, hw]], B = [[b.ax, b.az, b.hl], [b.az, -b.ax, b.hw]]; let pen = Infinity, n = null, own = false;
        for (const [q, axis] of [...A, ...B].entries()) {
          const at = dx * axis[0] + dz * axis[1]; let R = 0; for (const e of A) R += Math.abs(e[0] * axis[0] + e[1] * axis[1]) * e[2]; for (const e of B) R += Math.abs(e[0] * axis[0] + e[1] * axis[1]) * e[2];
          if (R - Math.abs(at) < pen) { pen = R - Math.abs(at); n = [axis[0] * Math.sign(at || 1), axis[1] * Math.sign(at || 1)]; own = q < 2; }
        }
        if (!(pen > 0)) continue;
        // where they touch: the corner deepest in the other (or the middle of the side, if two are)
        const [E, ox, oz, sg] = own ? [B, b.x, b.z, 1] : [A, mx, mz, -1]; let px = ox, pz = oz;
        for (const e of E) { const d = e[0] * n[0] + e[1] * n[1], k = Math.max(-1, Math.min(1, d * 8)) * sg * e[2]; px += e[0] * k; pz += e[1] * k; }
        const rx = px - car.position.x, rz = pz - car.position.z, h = { nx: n[0], nz: n[1], pen, rock: false, kind: 'post', f: rx * fwd.x + rz * fwd.y - zCg, sd: rx * side.x + rz * side.y - xCg };
        hits.push(h); if (!worst || pen > worst.pen) worst = h;
      }
      if (!worst) return;
      s.hit = Math.max(s.hit, worst.pen);
      car.position.x += worst.nx * worst.pen;
      car.position.z += worst.nz * worst.pen;
      for (const h of hits) { const K = WALLS[h.kind] ?? WALLS[h.rock ? 'rock' : 'rail']; h.e = K.e; h.mu = K.mu; h.nf = h.nx * fwd.x + h.nz * fwd.y; h.ns = h.nx * side.x + h.nz * side.y; } // (the normals in the car's frame)
      const b = { vf: s.vel.dot(fwd), vl: s.vel.dot(side), r: s.yaw, m, I: Iyaw, dt: since }, P = solve(b, hits);
      if (!(P.J > 0)) continue;
      s.vel.set(fwd.x * b.vf + side.x * b.vl, fwd.y * b.vf + side.y * b.vl); s.yaw = b.r;
      const kind = worst.kind ?? (worst.rock ? 'rock' : 'rail'), dv = Math.hypot(P.jf, P.js) / m;
      s.jar(P.jf, P.js, (WALLS[kind] ?? WALLS.rail).h);
      if (!s.impact) s.impact = { dv, kind, slide: P.slide, nose: -P.jf / (m * dv), f: worst.f, sd: worst.sd }; else { s.impact.dv = Math.max(s.impact.dv, dv); }
      // Rock: its base slopes up, so part of the hit pushes the car up it: a little hop,
      // and that corner kicked up on its springs.
      for (const h of hits) if (h.rock && h.J > 0) {
        const Jv = 0.45 * h.J;
        const up = Math.min(1.8, Jv / m); if (s.heaveV < up) { s.heaveV = up; for (const t of tyres) t.vw = Math.max(t.vw, up); } // (a second scrape doesn't stack)
        s.pitchV += (0.5 * Jv * h.f) / Ipitch;
        s.rollV += (0.5 * Jv * h.sd) / Iroll;
      }
    }
  }
  // What a push at height h does to the body on its springs. Ahead or behind, a car's own beams take it, a little under its
  // middle, so it nods toward what it hits; at its side the push comes where the thing is.
  s.jar = (jf, js, h) => {
    s.pitchV += clamp((jf * (cgHeight - Math.min(h, cgHeight - LOW))) / Np, -1.6, 1.6);
    s.rollV += clamp((js * (cgHeight - h)) / Nr, -1.2, 1.2);
  };

  function reset() {
    s.vel.set(0, 0);
    s.speed = s.steer = s.yaw = s.slip = 0;
    s.heave = s.pitch = s.roll = s.heaveV = s.pitchV = s.rollV = 0;
    s.hop = 0; tum.on = false; tum.sx = tum.sz = 0; s.over = 0;
    for (const t of tyres) { t.foot.clear(); t.ry = t.rv = t.zw = t.vw = 0; }
    s.gear = 1;
    s.auto = autoPref;
    s.shifting = 0;
    s.sync = false;
    s.clutchSlip = 0;
    s.twist = s.boost = 0; s.cut = false; s.wing = 0; s.wingUp = false;
    s.rpm = SPEC.engine.idle;
    for (const t of tyres) {
      t.u = 0;
      t.alpha = 0; t.fyw = 0; t.an = 0; t.link = 0; t.heap = 0;
    }
    restTyres();
    ahead.set(0, 0); due = 0;
    car.position.set(start.x, car.position.y, start.z);
    s.heading = start.heading;
    car.rotation.y = start.heading;
    poseOnGround();
    release();
  }

  function release() {
    wheels.forEach((w, i) => { w.position.y -= tyres[i].lift; tyres[i].lift = s.lift[i] = 0; w.rotation.z = standZ[i]; tyres[i].tip = 0; });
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
    s.upshift = g > s.gear;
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
  const setWorld = (w) => { const first = !world.surface; world = w ?? {}; if (first) restTyres(); };
  const setStart = (p) => { start = { ...p }; };

  // How far the front wheels have slowed below the car's speed (0 rolling, 1 locked): what
  // a driver feels through the wheel and the seat as the fronts start to lock (index.html:
  // a held S without ABS eases off on it, as a careful foot does).
  const frontSlip = () => {
    const v = Math.abs(s.speed);
    return v < 3 ? 0 : (0.1 / T.peakRatio / s.wide) * Math.max(...fronts.map((t) => 1 - Math.abs(t.u) / v)); // (in the slip of a tyre that peaks at 10 %)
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
    const hz = set.springHz ?? ride.hz, damping = set.damping ?? ride.damping;
    const bars = set.balance != null ? barsFor(set.balance, set.antiRoll ?? SPEC.antiRoll, hz) : set.antiRoll ?? SPEC.antiRoll;
    s.bars = bars;
    for (const t of tyres) {
      const i = t.front ? 0 : 1;
      t.k = t.cornerMass * (2 * Math.PI * hz[i]) ** 2;
      t.c = 2 * damping[0] * Math.sqrt(t.k * t.cornerMass); t.cq = 2 * damping[1] * Math.sqrt(t.k * t.cornerMass);
      // Each corner's roll stiffness is track² × (spring/2 + bar): scale it as a whole,
      // springs kept for the ride, the bar making up the rest.
      t.arb = rollScale * (t.k / 2 + bars[i]) - t.k / 2;
    }
  }
  setSetup(s.setup);

  // What this car can do on dry asphalt, held round a bend and braking. The AI drivers plan from it.
  const can = (() => {
    const worth = (Fz) => Fz * Math.max(0.5, 1 - T.loadSensitivity * (Fz / nominal - 1));
    let lat = 1, brk = 1, bal = 1;
    for (let i = 0; i < 12; i++) {
      const axle = (share, front) => { const N = m * G * share, dF = Math.min(N / 2, (lat * G * m * share * cgHeight) / track); return (T.mu * (front ? 1 : T.rearGrip) * (worth(N / 2 + dF) + worth(N / 2 - dF))) / N; };
      lat = Math.min(axle(fw, true), axle(1 - fw, false));
      const Nf = m * G * Math.min(1, fw + (brk * cgHeight) / wheelbase), Nr = m * G - Nf;
      brk = (T.muLong * 2 * (worth(Nf / 2) + worth(Nr / 2))) / (m * G);
      // (and no more than when the first axle locks: with the brakes' balance off the load's, the other never gives all it has)
      bal = Math.min((T.muLong * 2 * worth(Nf / 2)) / Math.max(0.05, brakeFront), (T.muLong * 2 * worth(Nr / 2)) / Math.max(0.05, 1 - brakeFront)) / (m * G);
      brk = Math.min(brk, bal);
    }
    return { lat: lat / 1.05, brk: brk / 1.06, tip: track / (2 * cgHeight) / lat }; /* tip: the g that would tip it over, for each g its tyres hold: near 1, a tall car on sticky tyres goes over rather than slides */ // (against the GT86 the AI drivers' plans were tuned on)
  })();

  parts.settle = release;
  // What the pedals can ask of the tyres just now, for an AI driver's feet (feet.js), as a driver knows it from the seat:
  // hard: the brake with nothing taken off for the bend (an emergency);
  // loose: the pedal that would spin them with none of it taken off (what a slide is held with);
  // gas, brake: the pedal that takes the driven tyres / the first axle to lock to their peak, with what the bend uses taken
  // off (over 1: they'll take all of it); spin, lock: the slip of the worse axle against its peak; rpmIn(g): the revs gear g
  // would have at this road speed (s.vel, as the automatic reckons it).
  function limits() {
    const v = Math.abs(s.speed), g = Math.abs(ratio(s.gear)), E = SPEC.engine, left = (t) => (t.holds ?? t.load) * Math.sqrt(Math.max(0.04, 1 - Math.min(1, t.an * t.an || 0)));
    let push = 0, all = 0, spin = 0, lock = 0;
    for (const t of tyres) { if (t.driven) { push += left(t); all += t.holds ?? t.load; } }
    // (by the load each carries: an inside wheel with little on it can lock or spin and the car hardly knows)
    const gone = (ts, sign) => { let a = 0, n = 0; for (const t of ts) { const x = sign * (t.kn || 0); n += t.load; if (x > 0 && Math.abs(t.u - t.v) > 0.5) a += t.load * Math.min(3, x); } return n > 0 ? a / n : 0; };
    for (const ts of [fronts, rears]) { if (ts[0]?.driven) spin = Math.max(spin, gone(ts, 1)); if (v > 3) lock = Math.max(lock, gone(ts, -1)); }
    const drag = -engineTorque(E, s.rpm, 0), full = engineTorque(E, Math.min(s.rpm, E.redline), 1);
    const pedal = (F) => (g > 0 && full > 0 ? ((F * radius) / (g * SPEC.efficiency) + drag) / (full + drag) : 1), gas = pedal(push);
    const held = g > 0 && s.shifting <= 0 ? (drag * g) / radius : 0; // (the engine's own braking)
    const all_ = (t) => t.holds ?? t.load; let brake = Infinity, hard = Infinity;
    for (const [ts, share, driven] of [[fronts, brakeFront, frontShare], [rears, 1 - brakeFront, 1 - frontShare]]) {
      if (!ts.length || !(share > 0)) continue;
      const pedal = (f) => (Math.max(0, (ts.reduce((a, t) => a + f(t), 0) + Math.min(...ts.map(f)) * ts.length) / 2 - held * driven) * radius) / (SPEC.brakeTorque * share * (ts[0].bite || 1));
      brake = Math.min(brake, pedal(left)); hard = Math.min(hard, pedal(all_));
    }
    return { gas, loose: pedal(all), brake, hard, spin, lock, stop: (SPEC.brakeTorque / radius / m), top: SPEC.engine.redline, down: SPEC.upshiftRpm - 300 };
  }
  const rpmIn = (g) => (s.vel.length() / radius) * ratio(g) * RPM;
  const water = () => [...fronts, ...rears].map((t) => t.touch); // (for water-lab.js)
  return { can, limits, rpmIn, floatsAt, wetAhead, water, spec: SPEC, aero, frontSlip, update, reset, roll, release, shift, setWorld, setStart, toggleTC: () => { s.tc = !s.tc; }, toggleABS: () => { s.abs = !s.abs; }, toggleRevMatch: () => { s.revMatch = !s.revMatch; }, cycleRpmCap: () => { const i = SPEC.rpmCaps.indexOf(s.rpmCap); s.rpmCap = SPEC.rpmCaps[(i + 1) % SPEC.rpmCaps.length]; return s.rpmCap; }, toggleSteerMode: () => { s.steerMode = s.steerMode === 'feel' ? 'direct' : 'feel'; }, setSetup, setAuto: (v) => { autoPref = s.auto = !!v; }, toggleSetup: () => setSetup(s.setup === 'oversteer' ? 'balanced' : 'oversteer'), balanceAt, state: s, pose: pose_ };
}
