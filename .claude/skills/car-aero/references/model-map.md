# Aero model map

As of 2026-12-17. Grep the names if line numbers have moved.

| Piece | Where | Knobs |
|---|---|---|
| Shape measurement | `src/driving/aero.js` `measureShape(car)` | 1 cm front / 2 cm side raster. Skips additive and transparent-faded materials and `headlight-beam`. Returns front, side, sideZ (side-area centre), width, height, length, bodyLen (stock body, the scale reference). Cached on `car.userData.aeroShape`, keyed by body uuid + `bodyworkKey` + visible mesh geometries |
| Real-size scale | drive.js `createDriver` (`shape`, `aero`) | `scale = SPEC.len / shape.bodyLen` (`len` 0 → 1) |
| Drag area | `aero.cdA` | `cd × front × scale² + cdAExtra` (garage parts); fallback `cdA` |
| Side area | `aero.cdASide` | `cySide 0.85 × side × scale²`; fallback `cdASide` 3.2 |
| Per-car figures | specs.js `AERO` table, `aeroOf(id, config)` | `[cd, len, clA, front, height]`, plus `AERO_PARTS` (spoiler, splitter, diffuser, skirts) → `clAF`, `clAR`, `clA`, `aeroFront`, `aeroHeight`, `cdAExtra` |
| Aero forces | drive.js `// ---- Aero ----` in `update` step | `dragX = −½ρ·cdA·wake·(1 + yawDrag·sin²β)·V·vf`; side `−kSide·(vl + r·copArm)` with `kSide = ½ρ·cdASide·(1 + cyGain·cos²β)·V`; `copArm = (sideZ − zCg) + copAhead·wheelbase·cos²β`; `yawAero = copArm·dragY − kSide·r·L²/12` |
| Downforce | same block | `downF = q·clAF·clamp(1 − aeroHeight·dz_front, 0.8, 1.25)`, same at the rear; `q = ½ρ·vf²`, × (1 − `draftFront`/`draftRear`·draft) at each end; v is the speed through the air (wind taken off) |
| Into the body | `Fz = −down`; `Mp = Fx·cgHeight − (downF·frontArm + downR·rearArm)`; `M += yawAero` | Downforce reaches the tyres through heave/pitch and the springs only |
| Telemetry | `s.aero { drag, side, yaw, downF, downR }`, `driver.aero { area, sideArea, scale, cdA, cdASide, copArm, spread }` | for the lab and a future HUD |
| Rolling resistance | drive.js wheel loop | `tyre.rolling 0.012 × (1 + |u| / rollingSpeed 44.4)` |
| Slipstream | `s.draft` (race.js) | `src/driving/draft.js` (`wake`, `shove`, `sizeOf`); `draftDrag .42`, `draftFront .4`, `draftRear .2`, `pushDrag .38` |
| Wind, density | `world.js` `airs()`, `openness(i)`; `climate.js` (wind by weather) | drive.js `gale`, `s.rho`, `thick` (engine torque) |
| Garage | garage.js help text; index.html `PERF_KEYS` (aero keys refit the driver) | — |

## Baseline (2026-12-17, after the upgrade)

- **Handling matrix (32 cars × 2 setups):** 63/64 pass. The only fail is alpine-a110
  balanced catchSlide (known since 2026-12-12). catchSlide now reports "no slide" for the
  10 high-grip runs where the kick never slid the car.
- **Time-attack kit** (time-attack wing, race splitter, diffuser and skirts) on GT86,
  RX-7, AE86, S30, Elise and 996, both setups: 12/12.
- **held150 balanced:** every car < 15°, no spin.
- **held150 oversteer** (reported): IDx, F599, Daytona, Supra, C7 and Stingray go loose.
  IDx and F599 were already loose with the old aero. The C7s come mostly from the
  weathercock moment, which is at the low end of the textbook range for them.
- Top speeds: see cars.md.

## Ablation notes

- Extra lift in a slide (0.5 or 0.25 × area × sin β, 65 % rear) loosened nearly every car at 150 km/h on the
  oversteer setup and spun the Elise. No measured figure exists and the sheet calls it unfelt: left out (2026-12-28).

- `copAhead` .12 → .24 (2026-12-29). The old note called .12 mid-range, but it was counted from the side area's centre, not from mid-wheelbase: cars pushed at only .02-.14 of a wheelbase ahead of the middle, against .27 measured on a compact SUV (Brandt et al. 2022, fig. 8). Now .13-.25. All 68 handling rows still pass; on the oversteer setup more cars go round when a key is held 3 s at 150.
- `copAhead` 0.25 + `cyGain` 0.8 (top of the textbook range) spun the 1963 A110 and the
  Viper ACR at 150 km/h on the oversteer setup. 0.12 / 0.5 is mid-range. With 0/0
  everything holds, but that isn't physical.
- The weathercock moment at 5° and 150 km/h is about 200 N·m; rotation damping from the
  spread is about 40 N·m. Damping alone doesn't stabilise a car.
- The Jesko balanced catchSlide flip (whip 8.4° against 0.1°) depends on `cyGain` alone.
  That test's kick never slid the car (β 0.3°), so it isn't a catch; it is now reported
  as "no slide".
