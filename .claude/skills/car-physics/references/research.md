# Research notes (2026-12-12)

[src] stated by the source · [derived] computed from one · [unverified] estimate.

## Existing agent skills
Nothing published covers a tyre model, keyboard handling or handling tests:
taozhuo `vehicle-physics` (Roblox templates), thedivergentai `godot-genre-racing` (anti-pattern
rules, no numbers), benchflow `vehicle-dynamics` (kinematic bicycle), a5c `vehicle-dynamics-sim`
(CarSim/Adams setup), gamedev-skills `physics-tuning` (timestep hygiene only). This skill's
additions: owner's laws as failing tests, a headless keyboard-exact lab, complaint → cause table.

## Tyres
- Magic Formula F = D·sin(C·atan(Bx − E(Bx − atan Bx))); dry road ≈ B 10, C 1.9, D 1.0
  (arXiv 2005.00826); lateral C ≈ 1.3, longitudinal 1.65, E ≤ ~1.1 (arXiv 2504.20863).
  Road tyres peak at 6–10° slip angle, growing with load. Cornering stiffness = B·C·D.
- Edy, "Facts and myths on the Pacejka curves": the inputs (slip definitions) matter more than
  the curve; any peak-then-asymptote curve works. https://www.edy.es/dev/2011/12/facts-and-myths-on-the-pacejka-curves/
- Combined slip, normalised method: σ = hypot(κ/κp, tanα/tanαp), F = F(σ) split by direction
  (what drive.js does). It is what makes trail-braking and power oversteer emerge.
- Load sensitivity: peak Fy ∝ Fz^0.7–0.9; linear μ = μ0(1 − k(Fz/Fz0 − 1)) with k ≈ 0.12
  [derived, Milliken data]. Without it weight transfer does nothing to the balance.
- Relaxation length 0.12–0.45 m (≈ wheel radius); integrate slip over distance rolled → no
  low-speed singularity. Too long = lazy / pendulum; too short = low-speed jitter.
  https://en.wikipedia.org/wiki/Relaxation_length · Bernard & Clover SAE 950311.
- Explicit tyre damping is stable only while dt < 2·m_eff·v/Cα: at 360 Hz, unstable below
  ~0.3 m/s [derived] → keep the slip-speed floors / stiction at rest.

## Weight transfer and balance
- Longitudinal ΔFz = m·a·h/L. Lateral per axle = a_y·[m(h−h_rc)·Kφf/(Kφf+Kφr) + m_f·h_rcf]/t_f.
- More roll-stiffness share at an end → more transfer there → (load sensitivity) that end
  loses grip first. Neutral roughly when front TLLTD ≈ front weight % + 5 % [unverified].
  **The effect scales with lateral g**: a grippier car (slicks, GT3) with the same bar split
  is more oversteery at its limit. (This is why one oversteer bar split can't suit every car.)
  Edy: http://www.edy.es/dev/2016/04/anti-roll-bars-exposed/
- Brake bias: more front = understeer/stable, more rear = rotation (Vehicle Physics Pro).
- Diffs: clutch LSD lock = preload + ramp·T; 1-way locks on power, 1.5-way ~half on coast,
  2-way both; preload smooths drive↔coast but resists turn-in (DSport, HPA).

## Games
- Forza: "the physics should never be interfered with" — assists act on input; keyboard and
  stick sensitivity falls with speed. Tyres at 360 Hz in FM 2023 (same as here).
- VPP (Edy): road tyres 1.0–1.1 g; substeps 2–8 stable, > 20 can amplify oscillation; keyboard
  steering modes Street (fronts never slide) / Sport (peak lateral grip) / Custom slip; help
  ratio 0.8–0.9 for keys. https://vehiclephysics.com/advanced/misc-topics-explained/
- Criterion GDC 2018 "Vehicle Feel Masterclass"; Just Cause 4 GDC 2019 tyre talk; Rocket
  League GDC 2018. Reading list: https://github.com/sergeymakeev/arcadecarphysics
- Unity WheelCollider: friction params opaque; common fix = own tyre forces.

## Keyboard steering
- BeamNG keyboard filter (https://gist.github.com/ikt32/207027cc29f1869a43f6ccef054e3845):
  out 1.6/s, return 2.2/s (×lock); into understeer × (1 − 0.7·g_lat); catching × (1 + 0.7·g).
  Input shaping only, from measured lateral g.
- BeamNG players: cap steer at the tyre's best slip angle, but keep full countersteer range
  relative to the slide; a narrow countersteer window → fishtailing.
- Whip-back usually = countersteer that is too fast / too much lock held, too little rear yaw
  damping, or rear grip returning abruptly below the peak. Key release must return to δ = 0
  in the car frame, never toward the velocity (that would be auto-countersteer).
- Digital brake target should stay under the front lock threshold:
  T_front ≤ 0.9·μ·Fz_front,dyn·R (Fz with the transfer at that decel) [unverified synthesis].

## Drift / complaints
- Drift = rear slip angle > front, rear saturated, front still carrying force; needs a long
  gently falling post-peak region. Cliff → snap oversteer; flat plateau → ice skating.
- Ice skating: μ low or peak slip small vs steering rate. On rails: grip clamped / lateral
  velocity damped. Pendulum: relaxation too long, under-damped yaw, whip-back. Tank steering:
  yaw imposed from input. "Drift friction keyed to drift angle" breaks emergence (forbidden here).

## Test targets
- Skidpad: understeer gradient 2–3 deg/g typical modern cars (4.4 US 1980s avg).
- Max lateral: economy 0.80–0.88 g, sports 0.95–1.1 g [unverified magazine ranges].
- Turn radius floor R = max(L/tanδ, v²/μg): μ 0.95 → 40 km/h ≥ 13 m, 90 km/h ≥ 67 m.
- Step steer (ISO 7401, ~4 m/s² ≈ 0.4 g, throttle held): yaw response 0.2–0.4 s, overshoot 5–30 % [unverified].
  The normal-range test; a step to the grip limit overshoots more and is not what these figures describe.
- 100–0 km/h: 37–41 m sporty road cars, 32–34 m performance [derived from Consumer Reports].
- 0–100: 5–10 s road cars.
- Gaps: no primary Initial D / Tokyo Xtreme handling docs; no GT tyre talk; racer.nl not reached.
