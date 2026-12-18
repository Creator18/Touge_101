# Aero research: how real cars and serious sims do it

Collected 2026-12-17. Items marked [unverified] are textbook values that were not
re-checked against a primary source. Sites that block automated fetching include
RaceDepartment/Overtake, GTPlanet and the SAE full texts.

## 1. Forces and coefficients

- Every aero force is `½ ρ v² · C · A`, with ρ = 1.2 kg/m³. Sims usually fold ½ρA into
  one coefficient: rFactor uses `coeff · v²`, and we use C·A in m².
- **Downforce from "X kg at V km/h":** `clA = X · 9.81 / (0.6 · (V/3.6)²)`. At 200
  km/h that is X / 189. Lift scales with v², so 70 kg at 200 km/h becomes 158 kg at
  300 km/h (Ferrari's 599 figures agree).
- **Sign conventions differ.** GM and Sport Auto give CL with lift positive. We use clA
  with **downforce positive**.

## 2. Road cars lift; only supercars and race cars press

Sport Auto measured about 50 cars at 200 km/h:
- Ordinary sports cars lift at both ends, usually more at the nose:
  - Corvette C6: −54 kg front, −28 kg rear.
  - 987 Cayman S: −30 kg front, −19 kg rear.
  - 997 Carrera S: −20 kg front, −7 kg rear.
- Track-focused cars are near zero (997 GT3: 0 / 0).
- Supercars press at both ends: Carrera GT +49 / +40 kg, SLR +19 / +35 kg.

Other examples:
- C7 range (CL, lift positive): Stingray +0.20, Z51 +0.03, Z06 Stage 2 −0.152, Z07 −0.279.
- RX-7 FD (Mazda): CLf +0.16, CLr +0.08, so about two-thirds of the lift is at the front.

Model for a stock road car: total CL about +0.1 to +0.3, with 55–70% of the lift at the
front.

Downforce cars typically put 25–40% of it on the front axle:
- R8: 29% (40 kg front / 100 kg rear at 330 km/h).
- 991.2 GT3 road car: 31% at 5° of wing, 23% at 9°.
- GT3 race cars: no manufacturer publishes figures. About 1000 kg at roughly 210 km/h
  (evo) and L/D about 3 give `clA ≈ 2.5–3.5 m²` and `CdA ≈ 0.8–0.9 m²`, with balance
  38–45% front.
- GT3 tuning: the rear wing angle sets the rear load, and rake/ride height sets the
  front. Add wing, then add rake to keep the balance (Ford GT GT3 manual).

## 3. Frontal area from the mesh, and why Cd can't be

- **Frontal area:** render or rasterise the silhouette orthographically from the front
  and count the filled cells. Include wheels and mirrors, and stop at the ground.
  - Check it against width × height × 0.80–0.86 (body width, no mirrors). Published
    areas: 718 Cayman 2.01 m² (0.86), R8 2.01 m² (0.83), C7 2.02 m² (0.85).
  - Use about 0.80 for older cars with tumblehome and 0.85–0.9 for vans.
  - Our fill factors are lower (0.69–0.89) because the width includes the mirrors.
  - Sources: https://ecomodder.com/forum/showthread.php/determining-frontal-area-35665.html,
    https://www.wikipedia.org/wiki/Frontal_area
- **Cd cannot be estimated from the silhouette.** It is set by where the flow separates,
  which depends on details the silhouette doesn't show:
  - the tail and backlight angles, and edge radii;
  - the underbody;
  - wheels and wheelhouses (about 25% of drag);
  - cooling flow (5–10%);
  - mirrors.

  Even good CFD is a few percent off, and BeamNG's per-panel model works only because
  it is tuned to a target. Use published Cd, or back-solve it from a published,
  drag-limited top speed:

  `CdA = (η·P(v) − f(v)·m·g·v) / (½ρ v³)`, with η = 0.86 and `f(v) = 0.012·(1 + v/44.4)`.

## 4. In yaw (a slide)

- **Side force** is roughly linear in yaw up to 15–20°, then bends toward bluff-body drag.
  - Slope on frontal area: dCy/dβ ≈ 0.035–0.06 per degree, about 2–3.5 per radian
    [unverified]. Sources: Howell & Panigrahi, SAE 2016-01-1620; a steady-yaw tunnel
    study fit linearly with r² > 0.97 over ±30°.
- **Broadside:** side area ≈ length × height × 0.75–0.85, about 3.5–5 m². Cd on the side
  area is 0.8–1.1, so CdA_side ≈ 3–5 m². (Flat plate: Cd 1.17 square, about 2 long.)
- **Yaw moment:** dCn/dβ ≈ 0.005–0.012 per degree on A × wheelbase, about mid-wheelbase
  [unverified].
  - That puts the centre of pressure 0.15–0.35 × wheelbase ahead of mid-wheelbase, often
    near the front axle on fastbacks.
  - So **cars are weathercock-unstable**: a slide's side force acts ahead of the CG and
    widens the slip angle. Fins and wings move the CoP back.
  - Lower rear lift tends to come with a lower yaw moment (SAE 2010-01-1025).
- **Drag** rises with yaw, mostly induced by the side force and lift: roughly +5–15% Cd at
  10° (SAE 2015-01-1559) [unverified]. Lift also rises with yaw.
- **Distributed along the car, the side force damps rotation:** the nose and tail meet
  opposite crossflow while the car rotates. In rF this is `BodyRot`, a damping torque
  ∝ rate × V. Strip theory gives `k·r·L²/12`. Its magnitude is small: about 40 N·m at
  0.35 rad/s and 150 km/h on an Elise, against about 200 N·m of weathercock moment at
  5° yaw.

## 5. Ride height and pitch

- Underbody and diffuser downforce rises as the car gets lower, until the flow stalls
  (choking or separation). Below that it drops sharply. When the stall feeds the
  suspension's bounce, the car porpoises.
- Nose-down pitch under braking moves the balance forward, which loosens the rear on
  entry.
- Positive rake adds downforce and drag up to an optimum.
- rFactor HDV body and diffuser keys:
  - `BodyDragHeightAvg`, `BodyDragHeightDiff` (drag per metre of rake);
  - `DiffuserBase` (a + b·h_rear + c·h_rear²), `DiffuserRake` (optimum rake with
    penalties), `DiffuserStall` (blend, loss) below a minimum height;
  - `FWLiftHeight` (front wing lift = base + k·ground clearance), `FWMaxHeight`.
- **Ours:** each axle's downforce × `(1 − aeroHeight·dz)`, clamped 0.8–1.25. No stall
  model yet.

## 6. How the sims do it

- **Assetto Corsa `aero.ini`:**
  - The body is a set of `[WING_n]` elements (CHORD × SPAN area, POSITION, ANGLE),
    `LUT_AOA_CL/CD` and `LUT_GH_CL/CD` (ground height multipliers), plus `[FIN_n]`
    vertical elements whose angle of attack is the yaw angle (side force at a position).
  - Each force acts at its element's POSITION, so balance comes from placement, not a
    global split.
  - `ZONE_*` is **damage** (`CL = CL/(1 + ZONE·DAMAGE)`), not pitch sensitivity.
  - The Custom Shaders Patch adds `[MAP_n]` aero maps: ClA, CdA and balance vs front and
    rear ride height, plus yaw, roll, steer and speed multipliers.
  - Sources: https://pastebin.com/innEQfwb, https://cup.acstuff.club/docs/csp/cars/aerodynamics
- **rFactor 1/2 HDV:**
  - Front and rear wing drag a + b·S + c·S², lift per setting, `FWLiftSideways`
    (downforce lost at 45° yaw), `FWPeakYaw`, `FWCenter`.
  - Body: `BodyFore/Aft` (more lift going backwards), `BodyLeft/Right`, and `BodyCenter`
    = wheelbase × front lift ÷ total lift.
  - Sources: https://www.simwiki.net/wiki/RFactor_Physics_Glossary,
    https://www.studio-397.com/2016/05/updating-hdv-and-tbc-files/
- **BeamNG:** every triangle is a flat plate (`dragCoef` and `liftCoef` as % of a plate,
  `stallAngle` 0.58 rad); forces go to its nodes.
  - Yaw, pitch, roll, reversing, tumbling and damage come out naturally.
  - No shielding, wake or ground effect, and no real Cd: everything is hand-tuned to
    targets.
  - Source: https://documentation.beamng.com/modding/vehicle/sections/triangles/
- **iRacing:** aero maps against front and rear ride height, with rake and wing. The
  garage shows front downforce share and L/D (https://www.iracing.com/indycar-aero-primer/).
- **Our approach** borrows from each:
  - BeamNG's idea that the shape sets the size (but only for areas);
  - AC's and rF's per-axle forces at their own positions;
  - rF's side force, CoP and rotation damping;
  - iRacing-style ride-height sensitivity, kept simple.

## 7. Garage aero parts

- **Rear wing:** adds rear ClA at L/D about 3–6, which moves the balance rearward: more
  stable, more drag.
- **Front splitter or dive planes:** front downforce at high L/D, very height sensitive.
  Moves the balance forward.
- **Diffuser:** floor downforce, split across the car, height sensitive.
- **Ducktail:** cuts rear lift for a little drag (or even less drag).
- **Ours** (specs.js `AERO_PARTS`, all estimates). Δ values are front ClA / rear ClA /
  drag area, in m²:

  | Part | ΔClA front | ΔClA rear | ΔCdA | Notes |
  |---|---|---|---|---|
  | ducktail | 0 | 0.12 | 0.01 | |
  | gt-wing | 0 | 0.55 | 0.12 | L/D ~4.5 |
  | swan-neck | 0 | 0.65 | 0.12 | |
  | time-attack | 0 | 1.1 | 0.28 | |
  | lip splitter | 0.12 | 0 | 0.01 | |
  | race splitter | 0.35 | 0 | 0.03 | +1.5/m height gain |
  | race diffuser | 0.1 | 0.15 | 0.01 | +1.5/m height gain |
  | skirts | small | small | small | |

  Widebody, mirrors and borrowed body sections change the **measured shape** instead.

## 8. Slipstream

- Cranfield tunnel study: a following car loses up to 36% of its downforce and 23% of
  its drag. Downforce recovers faster than drag as you move sideways
  (https://dspace.lib.cranfield.ac.uk/server/api/core/bitstreams/16dedea5-84d5-4665-a254-4ccb529613a3/content).
- A model to implement if wanted:
  - `k = exp(−d/L0) · exp(−(y/(w0 + s·d))²)`, with L0 4–6 car lengths;
  - `CdA *= 1 − 0.3k`, `ClA *= 1 − 0.4k`, with more of the loss at the front axle (a
    following car understeers).
- **Ours:** race.js sets `s.draft` 0..1; drag −40% and downforce −25% at full draft,
  split evenly.

## 9. Rolling resistance and losses

- Passenger tyres: `f = 0.01 · (1 + V / 160 km/h)` (Wong, *Theory of Ground Vehicles*),
  so it doubles by 160 km/h. Ours: `0.012 · (1 + v/44.4 m/s)`.
- Driveline efficiency 0.86, set in drive.js.
- Wheels and cooling are already inside a published Cd, which is measured on a rolling
  road; don't add them twice.
