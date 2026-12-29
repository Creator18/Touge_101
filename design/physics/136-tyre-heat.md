# 136. Tyre heat: surface, core, air inside

Research only, 2026-12-28. Tags: **[S#]** sourced, **[D]** derived here, **[M]** measured on an unedited headless copy of the game's physics (see 135), **[E]** estimate.

## 1. What the game does now

One temperature per tyre (drive.js:301, 687–690; settings 106–115):

- Heat in: 0.4 × sliding power + rolling-flex power. Heat out: (20 + 2.6·v) W/K × (T − 24 °C). Heat capacity 4200 J/K.
- Grip: 1.0 from 75 to 100 °C; −9 % at 45 °C below the window (floor 0.8); −30 % at 50 °C above it (floor 0.55). Same for all tyres.
- Starts at 60 °C. Ambient is fixed at 24 °C: snow, night and the wet do not change it.
- No pressure, no core, no effect on stiffness. `temps` and `tempGrip` go to the HUD (`state`).

Measured [M]:

| Case | Temperature | Grip from heat |
|---|---|---|
| GT86, 100 km/h cruise, 10 s / 60 s / 10 min | 52 / 42 / 36 °C | 0.98 / 0.95 / 0.93 |
| 488 GT3, 100 km/h, 10 min | 34 front, 39 rear | 0.93 |
| ABS stop 150–0, GT86 fronts | 52 → 56 °C | +0.004 |
| Held key at 70 km/h for 20 s, fronts, 19 cars | 59–111 °C | up to 1.0 |

Time constant at 100 km/h: 4200 / 92 = 46 s [D]. A 35° drift at 50 km/h puts about 28 kW into each rear tyre [D], 11 kW of it kept: +2.7 °C a second, so about 40 s before the rears are past the window.

So heat today is one slow, weak number. A straight makes *every* tyre worse, and a burnout, a lock-up or a short drift hardly shows.

## 2. What real tyres do

**Two speeds of heat.** The tread skin follows every corner; the core takes minutes.
- Kunos's own notes for GT3 slicks: core steady at 80–90 °C, skin from 50 °C on long straights to 120 °C and more in corners; working range 70–100 °C core; keep inside-to-outside spread under 15 °C [S1].
- Rolling resistance starts 25–30 % high and settles after 20–30 minutes [S2]. The standard test warms a car tyre for 30 minutes [S3].
- Half an hour of motorway leaves a tyre about 28 °C above the air [S4] (consumer article).
- A burnout filmed in infrared: past 160 °C at the patch within seconds [S5].

**What heat does.**
- High-performance summer tyre, Flat-Trac, cold to hot: **cornering stiffness −20 to −25 %** (follows the core), **peak grip −10 %** (follows the skin) [S6].
- Stanford's drifting Supra (A90, 1496 kg): sliding grip = 1.070 − 0.00397·T. That is 0.95 at 30 °C, 0.83 at 60 °C. Rear axle heat capacity 4905 J/K, loss 762 W/K, half the sliding power kept. With grip held constant in the plan the car ran wide as the rears heated; with this one line it held a 40° drift within 10 cm [S7]. **This is the best evidence in the file: rear grip falling away with heat is a real, measured part of drifting.**
- Best working range: street tyres 60–77 °C [S8]; extreme-summer in autocross 49–63 °C [S9]; Corsa-type track tyres 85–93 °C [S10, forum]; F1 about 105 °C, 1 % off at 100 and 115 [S11]. Some compounds peak at 20 °C, some at 120 °C [S12].
- Cold: on dry road at 0–8 °C summer tyres still stopped shorter than winter tyres; in the wet they lose ground fast under 7 °C [S13].

**Pressure.** Sealed gas: absolute pressure ∝ absolute temperature. From 2.3 bar, +28 °C gives +0.32 bar [D]. Michelin asks for 2.3–2.7 bar hot on the Cup 2 [S14]. Pressure moves stiffness, hardly grip (item 135).

**Where the heat goes.** Friction and flexing in; road contact, outside air, the carcass and the gas out [S15, S16]. Per tyre [D]:
- Road contact: rubber 700 and asphalt 1400 J/m²K√s in series give about 23·√v W/K. At 28 m/s: 121 W/K.
- Air: a turbulent rotating-disc rule gives 63 W/m²K at 30 m/s [S17], × 0.41 m² = 26 W/K.
- Skin to core: about 22 W/K. **The road is the main cooler**, which is why a wet or cold road chills tyres.

## 3. How simulators do it

- Brookes' three-body model: tread, carcass, gas, each one ordinary differential equation. Sliding power counted only where the patch slides, flex power shared by a fixed ratio, stiffness falling in a line with temperature. Fit error 6 % on force and 8.5 % on temperature against test data [S16].
- TRT (Naples): the same paths on a grid of nodes, reduced to run in real time [S15].
- iRacing says a tyre has "many temperatures"; a BeamNG community model splits skin, tread core, side wall, air and rim [S18].
- **Cheap here:** three numbers per tyre, stepped once per 60 Hz tick from summed power, not at 360 Hz. The fastest rate is about 1/8 s⁻¹, so plain stepping is safe.

## 4. The gap, by feel

1. **A drift does not change as it goes on.** The rears should start sharp, then let go more after 5–10 s, and come back on the next straight.
2. **Tyres "cool out" on every straight**, for all four, road tyres included. A road tyre at 35 °C is fine.
3. **All cars share a slick's window.** A road tyre should be good at once and fade; a slick should be poor for the first minute.
4. **Air, sun, night, snow and wet road** make no difference.
5. **No link to smoke or sound:** the ring smoke (148) could start from a real skin temperature.
6. Pressure and inside/outside spread: real, but close to invisible on a keyboard.

## 5. Recommended model

```
every 1/60 s, per tyre, w = section width / 0.225 m, v = |ground speed|, P = mean sliding power
Cs = 1600·w J/K     Cc = 12000·(tyre mass/9.5) J/K
skin += dt/Cs · ( 0.5·P + 0.25·flex − kRoad·(skin − road) − kAir·(skin − air) − 22·w·(skin − core) )
core += dt/Cc · ( 0.75·flex + 22·w·(skin − core) − (14 + 0.6·v)·(core − air) )
kRoad = 23·w·sqrt(max(v, 0.5)) · wetFactor(dry 1, wet 3, snow 2)      kAir = 0.41·w·(8 + 1.9·v^0.8)
flex = rolling coefficient · load · v
grip      ×= window(skin; class)
stiffness ×= 1 − 0.004·(core − 40)       clamp 0.75 … 1.1       [S6, slope D]
pressure   = (p0 + 1.013)·(core + 273)/(start + 273) − 1.013    display, and item 135's small factor
```

All constants [D] from rubber and asphalt properties, except 0.5 [S7] and wetFactor [E]. A stand-alone run of a near copy of it (core loss split between side wall and gas) gives:

| Case, 20 °C air, 28 °C road | Skin | Core | Check |
|---|---|---|---|
| Cruise 100 km/h, 30 min | 31 | 41 °C, 2.54 bar | +21 °C; [S4] says about +28 |
| 1 g corner at 70 km/h, 5 s | 43 | 39 | |
| then 10 s straight | 35 | 39 | |
| 35° drift, 50 km/h: 3 / 5 / 10 / 20 s | 54 / 67 / 92 / 122 | 39–40 | |
| then 10 s / 30 s straight | 73 / 37 | 45 | recovers in one straight |
| Burnout, 12 m/s of slip: 6 / 12 s | 88 / 136 | 39–40 | [S5] 160 °C "within seconds" |

It runs a little cool. Fit 0.5 and kRoad once more against [S7] before use.

| Class | Full grip from–to, °C skin | Loss 40 °C below | Loss 50 °C above | Start |
|---|---|---|---|---|
| Bias, old radial | 15–65 | 3 % | 16 % | air |
| Road summer | 20–75 | 5 % | 15 % | air |
| UHP | 30–85 | 7 % | 14 % | air |
| Semi-slick | 50–95 | 12 % | 14 % | air + 15 |
| GT3 slick | 70–110 | 22 % | 16 % | 70 (blankets) |

Windows [E], placed from S1 and S8–S12. Losses above the window set near S7's 0.4 % per °C, softened because S7 is one tyre fully sliding. Class comes from the tyre name, as in 135. Air and road temperature come from climate.js: day/night and season; road = air + 0 to 15 °C with sun [E].

## 6. Traps

- **Not a drift penalty.** Grip must depend on skin temperature only, never on slip angle or drift time.
- **Do not count sliding twice.** If 135 lowers sliding grip, the tyre test it came from already had hot rubber. Fit 135's slide ratio at 60 °C skin.
- **Starting cold on a GT3** could fail the held-key and no-lock laws in the first minute. Run the matrix at start temperature *and* at window temperature.
- Start and `reset()` must put skin and core back; the lab's `fresh()` relies on it.
- The flicker of ABS and wheelspin makes P noisy: average it over the tick.
- Rivals and remote cars: AI run the same driver, so they heat too. Multiplayer sends no temperatures; that is fine, each car is simulated by its owner.
- The HUD reads `temps`; send it the skin. `H.window` colours need the class window.

## 7. Tests

| Test | Now [M] | Pass |
|---|---|---|
| 100 km/h, 10 min, road tyre | 36 °C, grip 0.93 | core +18 to +30 °C over air; grip ≥ 0.99 |
| 35° drift at 50 km/h, 10 s | about +27 °C [D] | rear skin +50 to +90 °C, rear grip −4 to −12 % |
| then 10 s at 100 km/h | | skin has lost ≥ 40 % of the rise |
| Burnout 10 s | | skin > 110 °C |
| Front skin during that drift | | rises less than a third of the rear |
| Slick from cold (air 10 °C): 100–0 | | 10–25 % longer than at 80 °C |
| Handling matrix, start state and warm state | 1 / 38 fail | no new fails |
| 30 against 144 fps, 60 s drive | | skin within 1 °C |

## Not found

A road-tyre grip curve with °C on the axis (S6 plots by sweep number); measured skin temperatures in a drift (S7 gives plots without numbers); the temperature at which tyres start to smoke. For 148 use 120–150 °C skin as an [E]. Loughborough's flash-temperature model, 949 Racing and Grassroots Motorsports refused a fetch and were left alone; 949's figure is from the search extract.

## Sources

- S1 https://assettocorsa.gg/wp-content/uploads/ACCv19-physics_notes.pdf
- S2 Chalmers theses: https://odr.chalmers.se/bitstreams/88b7fc7d-c913-4ed3-a794-21c700f18add/download and (search extract) https://odr.chalmers.se/bitstreams/121c94c2-d83f-4207-8382-edda94cf022e/download
- S3 https://en.wikipedia.org/wiki/SAE_J1269 (search extract)
- S4 https://parts.nissan.ca/blog/too-hot-for-tires (search extract)
- S5 https://www.motorauthority.com/news/1109331_see-how-hot-a-burnout-gets-through-a-thermal-camera (search extract)
- S6 https://arxiv.org/pdf/2305.18422
- S7 https://arxiv.org/html/2407.12989v1
- S8 https://949racing.com/supermiata/tech-info/supermiata-using-a-tire-pyrometer/ (search extract)
- S9 https://www.tirerack.com/upgrade-garage/club-spec-mustang-csm-tire-care-and-feeding (search extract)
- S10 https://rennlist.com/forums/racing-and-drivers-education-forum/202387-rec-d-tire-pressure-why-so-much-conflict-4.html (forum, search extract)
- S11 https://www.autosport.com/f1/news/why-peak-tyre-temperature-is-an-elusive-state-for-f1-cars-to-attain/10680110/ (search extract)
- S12 https://image-ppubs.uspto.gov/dirsearch-public/print/downloadPdf/7725235 (patent, search extract)
- S13 https://www.tyrereviews.com/Article/summer-all-season-and-winter-tyres-tested-at-0c-15c.htm and https://www.wheel-size.com/articles/testing-winter-summer-and-all-season-tires-different-temperatures/ (search extracts)
- S14 https://www.michelin.co.uk/tyres/michelin-pilot-sport-cup-2 (search extract; the page listing the figure was not opened)
- S15 TRT, Farroni et al.: https://www.doi.org/10.1007/S11012-013-9821-9 (search extract)
- S16 Ozerem and Morrey: https://radar.brookes.ac.uk/radar/file/9c79f105-7bed-4abf-be0d-4e6be7d9eb46/1/fulltext.pdf
- S17 arXiv rubber-friction paper, search extract, exact paper not confirmed: https://arxiv.org/pdf/0908.3941
- S18 https://www.iracing.com/the-sticking-points-in-modeling-tires/ and https://www.beamng.com/resources/kagoni%E2%80%99s-tyre-simulation.39079/ (search extracts)


## As built (28 Dec 2026)

- Each tyre has a skin and a core (`heatTyres` in drive.js, once a tick), and each kind of tyre its own window (`TYRE_KINDS` heat in specs.js). Tread widths come from the real sizes.
- Grip follows the skin when hot. **Changed from section 5:** cold loss looks at the warmer of skin and core, because with the skin alone a GT3 lost 19 % after every straight while its core was still 65 °C. Slicks also pass heat inward faster (50 W/K, estimate).
- Stiffness follows the core, .4 % per °C. Above the window the loss eases in, then runs in a straight line. Cold loss stops at 20 %, hot loss at 40 %.
- Slicks start at 70 °C (tyre warmers), semi-slicks 15 °C over the air, the rest at the air's temperature.
- climate.js now works out the air and road temperature from season, hour, cloud, rain and snow (estimates): spring noon is 15 °C over a 29 °C road. Tyres in this item use it; 132 and 133 can read the same numbers (`course.sky()`).
- The meter shows the hottest tyre and lights up when any tyre has lost over 3 %. Auto drive plans from the grip its tyres have left.
- Pressure is worked out from the core (`state.bars`) but changes nothing yet and is not shown.
- Found on the way: a twin-clutch box only got 60 % of the way to matched revs before its clutch closed, and the jolt locked the Jesko's fronts under braking. It now finishes matching first.

| Test | Result | Pass bar |
|---|---|---|
| 100 km/h, 15 min, road tyre | core +23 °C, grip 1.00 | +18 to +30, .99 |
| GT86 drift, 10 s | rear skin +75 °C, grip -5 % | +50 to +90, -4 to -12 % |
| 20 s | 141 °C, -21 % | |
| 10 s of straight after | 40 % of the rise gone | 40 % |
| Front skin in that drift | under a fifth of the rear's rise | under a third |
| Burnout, Fairlady Z, 10 s / 12 s | 104 / 120 °C | over 110 at 10 s: **just short** |
| GT3 slick, 10 °C, no warmers, 100-0 | 23 % longer | 10 to 25 % |
| 30, 60 and 144 fps | same to .1 °C | 1 °C |
| 34 cars, both setups | 68 of 68 pass | |
| Frost and heat, 10 cars | all pass | |
| Kerb lab | 33 of 986 miss (as before) | |

GT3 driven by auto drive for 4 minutes: -5 % in spring, -14 % near freezing.
Wet, snow and garage parts, 10 cars, final version: the '67 Mustang (wet, snow, bigger engine, two-way diff), Carry, GT86 and Civic (snow) still miss, as before. New miss: GT86 `trailBrake` in snow. Gone: Jesko `powerOver` in wet and snow and its `brake` on slicks, Carry `stepSteer` in the wet.
Auto drive, medium traffic, 75 runs against 75 on the saved version: contacts 20 against 25; runs where it had to back out 7 against 2 (5 against 1 in the first 30, 2 against 1 in 45 fresh ones). The three traced were nose-to-nose standoffs after a called-off overtake, not a lack of grip. Not proven to be chance; watch it.

**Open:** climate.js still takes 3 % off all grip in winter on top of this (goes with 130-132). **Not tested:** races, multiplayer, split screen, driving by hand.
