# 141. Engine: torque, inertia, turbo lag, engine braking, idle, limiter, air

Research only, 2026-12-28. Tags: **[S#]** sourced, **[D]** derived, **[M]** measured on a headless copy of the game's physics (see 135; the project was not edited), **[E]** estimate.

## 1. What the game does now

| Thing | Now | Where |
|---|---|---|
| Full-throttle torque | 7-point curve from the maker's peak torque, peak power and redline | specs.js:465–478 |
| Part throttle | straight blend between full torque and drag | drive.js:239 |
| Drag on a shut throttle | (35 + 0.02 rpm) × peak torque ÷ 800 | drive.js:225, specs.js:517 |
| Inertia | 0.22 × peak ÷ 600, held between 0.099 and 0.31 kg m² | specs.js:516 |
| Turbo | a weaker bottom end; no delay | specs.js:468–470 |
| Limiter | all torque gone at redline, back at once below it | drive.js:226 |
| Idle | rpm cannot go under 900; no stall | drive.js:470, 495 |
| Air | none | |
| Engine shake, torque roll | none | |

Twelve engines share the inertia floor: a 0.55-litre kei truck and a GT86 both have 0.099.

## 2. What real cars do

**Drag.** Rubbing and pumping losses go with *engine size* and speed, not with peak torque. EPA scales its default closed-throttle curve by displacement [S1]. The usual textbook fit is, in bar, with n in thousands of rpm:

p = 0.97 + 0.15 n + 0.05 n²  (Heywood; the form is confirmed in [S2], the coefficients are from memory, so **[E]**), plus about 0.7 for a shut throttle [E].

Torque = p × displacement ÷ 4π.

| Engine | Game, 3000 / redline | Real, 3000 / redline [D] |
|---|---|---|
| GT86 2.0 | 24 / 47 N·m | 41 / 88 |
| AE86 1.6 | 18 / 35 | 33 / 73 |
| 599 6.0 V12 | 72 / 154 | 123 / 309 |
| Viper 8.4 | 97 / 166 | 172 / 312 |
| Evo 2.0 turbo | 48 / 89 | 41 / 82 |
| GT-R 3.8 turbo | 76 / 141 | 78 / 158 |
| Carry 0.55 | 5 / 8 | 11 / 19 |

So turbo cars are right by accident, and every unblown car has about half its engine braking.

**Inertia.** The GT86's stock flywheel alone is 1242.6 kgf cm² = 0.124 kg m², 9.34 kg; a light one is 0.053 [S3, reseller's figure; unit read as cm², the only one that fits the weight]. With clutch cover and crank, 0.18–0.22 [E]. The game's 0.099 is less than the flywheel.

**Turbo lag.** Honda's map for a four-cylinder with a movable-vane turbo, no load to full load at fixed revs: about 1.5 s to full boost at 1500 rpm, 1.0 s near 2000, 0.5 s near 2500–3000 [S4]. Raising the boost target by a third stretched 1.5 s to 2 s [S4]. A big diesel took 2.9 s with vanes, 4.3 s with a larger plain turbo [S5]. FD RX-7: 10 psi, second turbo joins at 4500 rpm, and drops out again only under about 3300 [S6].

**Part throttle.** Torque is not proportional to throttle opening at any speed; ECUs map the pedal to hide it [S7]. At low revs a small opening already fills the cylinders.

**Limiter.** Cuts fuel or spark at the limit and gives it back after a set drop, so the engine bounces; a small gap bounces faster [S8].

**Fuel off on overrun.** Injection engines burn nothing on a shut throttle [S9]. That is why real drag is the full motoring figure.

**Air.** SAE's correction: factor = 1.18 × (990 ÷ p) × √(T ÷ 298) − 0.18, in hPa and kelvin [S10]. Worked [D]:

| | Unblown engine |
|---|---|
| Sea level, 25 °C | 100 % |
| Sea level, 0 °C | +5 % |
| Sea level, 35 °C | −2 % |
| 1000 m, 18 °C | −9 % |
| 1500 m, 10 °C | −12 % |

A turbo holds its boost and loses perhaps a third of that [E].

## 3. How simulators do it

- Torque table by revs, drag as a second curve, one inertia. The game has the shape; it needs right numbers.
- Turbo as one state per car: boost chases a target with a time constant that shrinks with revs. No turbine speed needed. One multiply and add per tick.
- Manifold filling: a 50–80 ms delay on all engines [E]. On keys, hidden by the half-second pedal ramp.

## 4. The gap, by how much it is felt

1. **Turbo cars pull at once.** No wait, no arrival. It is the main thing that makes an Evo or RX-7 unlike an S2000.
2. **Lift does too little in unblown cars.** Less nose-in on a lift, less slowing downhill.
3. **Revs jump about too freely in small engines.** Shifts and blips have no weight.
4. **Limiter is a wall, not a bounce.** Heard more than felt.
5. Air: a few per cent. Belongs with 133's density.

## 5. Recommended model

**A. Drag and inertia from displacement.** Tried [M], today's car otherwise:

| | Now | A |
|---|---|---|
| Slowing in gear at 80 km/h, shut throttle: GT86 | .068 g | .089 |
| 996 | .105 | .148 |
| 599 | .164 | .244 |
| Evo | .093 | .081 |
| Lab fails, of 38 | 1 | 2 (both old A110) |
| **With 135's tyres and 139's weights as well** | 0 | **0** |

Lift-off slide angle grows from 3.4° to 7.4° at most (bar: 25°). That is a livelier lift, wholly from physics.

```
fmep(n)   = .97 + .15 n + .05 n^2 + .7 * (1 - throttle)      // bar, n = rpm/1000
drag      = fmep * 1e5 * Vd / (4 pi)                          // Vd in m^3
inertia   = .05 + .075 * litres                               // GT86 .20, Viper .68, Carry .09   [E, fitted to S3]
inertia  *= .7 for tuned engines with a light flywheel (a part in the garage)
```
Displacement is in almost every engine's name in specs.js; add it as a number. Count a rotary at twice its chamber size (13B: 2.6), and lower its friction by a fifth [E].
Full-throttle figures are already net of drag. Do not subtract it again.

**B. Turbo.**
```
target = throttle                              // 0..1 of the boost share
tau    = size * .65 * (1500 / max(rpm,1000))^1.8     // s; 90 % in 2.3 tau: 1.5 s at 1500, .5 at 2800
boost += (target - boost) * dt / tau           // rising
boost += (target - boost) * dt / .15           // falling (throttle shut, dump valve)
torque = full * (base + (1 - base) * boost)    // base = share made without boost
```

| Engine | size | base | Basis |
|---|---|---|---|
| Civic K20C1, Supra B58, small modern | 1.0 | .50 | S4 / E |
| GT-R VR38, 765LT, 488 | 1.1 | .50 | E |
| Evo 4B11T | 1.3 | .50 | E |
| RX-7 twins | 1.2; torque −12 % for .3 s crossing 4500 rpm | .60 | S6 / E |
| Kei turbos | 1.0 | .60 | E |
| "Big turbo" garage kits | 2.0 | .45 | E |
| Superchargers (`turbo: true` today) | none; belt-driven | 1 | – |

`turbo: true` marks superchargers as well as turbos in specs.js. They need their own word.
Between gears the throttle shuts for 0.16 s, so boost falls by two thirds and must come back: at 5000 rpm in about 0.2 s, at 2500 in 0.6 s.

**C. Limiter.** Cut at redline, back 80 rpm below [E]. Soft cap stays for the rev-cap aid.

**D. Air.** Multiply full torque by the SAE factor with 133's density; turbo cars by its cube root.

**E. Throttle shape.** Only for auto drive and pads: torque share = 1 − (1 − pedal)^(1 + 1.5·(1 − rpm/redline)) [E]. On keys leave it.

**F. Idle and stall.** Keep no-stall. A stall on keys is only a nuisance.

## 6. Traps

- Engine braking acts on the driven wheels only. On snow the bigger drag of a 599 or Viper will slide the rear on a lift. True to life; test it.
- Bigger inertia makes clutch-in after a shift rougher (142). Do both together, or shifts will kick the rear.
- The wheels feel engine inertia × ratio². First gear in a Viper goes up by 0.38 × 9.3² ≈ 33 kg m². 0–100 gets slower by a few per cent; retune in 147 only.
- Lag must act on the real engine state, not on the pedal, or traction control and the AI will read it wrong.
- AI brakes and overtakes on assumed pull. Give its planner the boosted figure times 0.9.
- `idle × 0.8` clamps in the clutch code hide errors. Watch for energy appearing from nowhere at walking pace.

## 7. Tests

| Test | Now | Pass |
|---|---|---|
| Drag at 3000 rpm ÷ litres, all cars | 9–24 N·m | 17–23 |
| Shut-throttle slowing, GT86, third, 80 km/h | .068 g | .085–.10 |
| Evo, third, floor it at 2500 rpm: to 90 % torque | 0 s | .6–1.0 s |
| Same, at 4500 | 0 | .15–.35 |
| Same, S2000 | 0 | < .1 |
| Free rev drop, GT86, 6000 to 3000, clutch open | not logged | .7–1.0 s [D: ∫ I dω ÷ drag] |
| Limiter bounce | none | 8–20 per second |
| 0–100, all cars | see 135 | within 5 % after 147's pass |
| Lab with 135 + 139 + this | – | 0 fails; lift-off < 12° |
| Power at 1000 m, GT86 / GT-R | 100 % | 90–93 / 96–98 |

**Not found:** measured motoring torque for any engine in the game (EPA publishes data packs; not downloaded), measured lag for the Evo, RX-7 or GT-R, measured crank inertias. Heywood's coefficients could not be opened at a source and should be checked in the book.

## Sources
- S1 https://19january2021snapshot.epa.gov/sites/static/files/2018-10/documents/sae-paper-2018-01-1412.pdf
- S2 search extracts: MIT thesis 80657; SAE 890836 (Patton, Nitschke, Heywood)
- S3 https://speedindustry.com/cusco-lightweight-flywheel-brz-frs-86 and https://www.cusco.co.jp/en/news/cusco_lightened_flywheel_for_t.html (search extract)
- S4 https://global.honda/en/technical-review/PDF/021-2/21-2_159e.pdf (figure 3 and text)
- S5 https://official.bankspower.com/?p=41659
- S6 https://robrobinette.com/boost_note.htm (owner's measurements)
- S7 US patents 7937211, 6652417 and others (search extract)
- S8 https://en.wikipedia.org/wiki/Rev_limiter and hpacademy.com threads (search extract)
- S9 https://en.wikipedia.org/wiki/Engine_braking (search extract)
- S10 https://wahiduddin.net/calc/cf.htm (formula from the search extract; the page shows it as a picture)

## As built (2026-12-28, with 142)

- `specs.js`: every engine has its litres (`l`); drag on a shut throttle and inertia come from them (A). Turbos carry `[size, share without boost]`, belt-driven ones `blown` (no wait), the RX-7's twins a second turbo at 4500 rpm.
- `drive.js` `engineTorque`: torque = the smaller of the pedal and what the boost allows, so a part throttle stays in proportion. Limiter cuts at the redline and comes back 160 rpm lower (B, C).
- Not built: air (goes with 133), throttle shape (E). No-stall kept.

| Test | Was | Now |
|---|---|---|
| Shut-throttle slowing, third, 80 km/h: GT86 / 599 | .068 / .164 g | .10 / .17 |
| Evo in third, floored: to 80 % boost from 2500 / 4500 rpm | 0 | .47 / .17 s |
| Free rev drop 6000 to 3000, GT86 | not logged | 1.2 s (sheet hoped for .7-1.0) |
| Limiter, clutch open | none | 16-21 bounces a second |
