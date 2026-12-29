# 129. The road's own surface under each wheel

**Identity:** a road that is felt: a quiet hum on new mat, a busy patter on old mat, a thump at a joint, one side of the car dropping at a sunken cover, and a road that leans with its bends.
**Not this:** random shaking added to the car; a grip number that changes with nothing to see; a rough road that costs a lot of grip.

Research (2026-12-28); built the same day, see "As built". Marks: **[S]** sourced, **[D]** derived here, **[E]** my estimate. **[S*]**: read only in a search extract; the page itself was not opened. Kerbs, gutters and the wheel-height filter are in `kerbs-and-gutters.md` (128); this file uses the same filter. Loose ground is 130, water 131.

## 1. What the game does now

| thing | now | where |
|---|---|---|
| Height | one smooth curve of world **z only**: 9 sin(z/310) + 6 sin(z/150) + 2.2 sin(z/63) | world.js:1375, 1409 |
| Given to the physics | height, slope and curve at the car's middle, once a tick (60 Hz) | world.js:1529, drive.js `readSlope` |
| Slope force | gravity along and across the road. Right | drive.js:758 |
| Crest and dip | load changes by m·v²·curvature, on the springs. Right, for the whole car | drive.js:775 |
| Bumps | none. Every wheel is on one plane | |
| Grip | one number for all asphalt | world.js:705 |
| Features drawn but not felt | repairs, trenches, cracks, nets, covers, drains, bridge joints, holes, red and buff grip courses | asphalt.js `patchOf`, `worn`, `cover`, `drain`, `hole`, `grip` |

**What the sums say [D]**
- Steepest grade 10.4 %. Tightest vertical radius about 1,100 m: load changes by at most 7 % at 100 km/h. The road's crests can hardly be felt.
- **The road already leans sideways, by accident.** Height depends on z, so where the road heads away from z the slope runs across it: crossfall = grade × sin(heading). With headings up to 0.95 rad (world.js:87) that is up to **8.5 %**, and its sign has nothing to do with the bend. Some bends are banked, some lean the wrong way. It is drawn, so it is honest, but no road is built so. I have not measured how often: the page had no road loaded.

## 2. What real roads do

### Shape
| | figure | |
|---|---|---|
| Crossfall, paved | 1.5-2 % | [S][1] |
| Superelevation, at most | 10 %; 8 % in snow country; 6 % where snow is severe, in towns, and on country roads without a cycle track | [S][1][2] |
| Smallest vertical radius, crest / sag | 20 km/h: 100/100 m; 30: 250/250; 40: 450/450; 50: 800/700; 60: 1,400/1,000 | [S][1] |
| Smallest bend | 30 km/h: 30 m; 40: 60 (50); 50: 100 (80); 60: 150 (120) | [S][1] |
| Steepest | 30 km/h: 8 % (11 at need); 40: 7 (10) | [S][1] |

So a real 40 km/h pass may have a crest of 450 m radius. At 80 km/h that takes **11 %** off the load; a 250 m one at 50 km/h, 8 % [D].

Banking of 6 % at µ 0.95 raises corner speed 6 %: R40 69.5 to 73.8 km/h, R100 109.9 to 116.7 [D]. A 2 % crossfall pulls at 0.2 m/s²: 0.4 m sideways in 2 s if nobody steers [D].

A crest takes load off in two ways: all four wheels, by v², and a turning of the car over the top that moves load off the **front** [S][3]. In that paper, planning speed with the vertical curve left out raised the worst path error from 0.37 to 1.30 m, though the two speeds differed by less than 2 m/s.

### Roughness
- Displacement spectrum: G(n) = G(n₀)·(n/n₀)⁻², n₀ = 0.1 cycles/m [S*][4]. Class centres A 16, B 64, C 256, D 1,024 ×10⁻⁶ m³ (standard values from memory; checked below).
- IRI ≈ 2.21·√C for this slope [S*][5]. My own quarter car (the standard IRI one) on made-up roads gave **A 2.2, B 4.3, C 8.7, D 17.3 mm/m**, against 2.2, 4.4, 8.8, 17.7 from the formula. The two agree, so the class centres are right [D].
- Japan: about 2 is new [S*][6]; 3-8 is medium damage, 8 and over is large [S*][6]. Tokyo sites, repairs due included, averaged 3.4-4.6 depending on the instrument [S*][7]. No figure for mountain prefectural roads was found.
- Height, band by band [D]: **rms (mm) = 0.4 · (IRI/2.21) · √(λ₁ − λ₂)**, wavelengths in m. A good road from 0.3 to 20 m is 1.8 mm rms; a poor one 7 mm. These are small numbers.

### Single things
| thing | size | |
|---|---|---|
| Step at a bridge or culvert | repair at 20 mm (bridge), 30 mm (culvert), expressways | [S*][8] |
| Cover against its frame | within 10 mm | [S*][9] |
| Pothole acted on (UK) | 40 mm deep, 200-300 mm across | [S*][10] |
| Rut that calls for repair | 20-35 mm | [S*][8] |
| Rumble strip | 12-15 mm deep; roadside kind 9 mm deep, 230 mm apart | [S*][11] |
| Raised slowing courses (段差舗装) | bars of stuck-on stone on downhill passes, for noise and shake. **Height and spacing not found** | [S][12] |

### Grip of the surface itself
- **Dry, it hardly matters.** An old US skid study: high on all dry surfaces [S*][13].
- **Wet, it matters a lot.** At 60 km/h: resin grip course **0.81**, dense gap-graded asphalt 0.53, open-graded 0.51 [S][14] (a trade body's own table; test state not given, I read it as wet). In service, dense asphalt is about 0.35 in the outer wheel track and 0.4 between [S*][7].
- **Iron covers:** about 90 % of 51 worn ones in Taiwan failed the wet pendulum limit of 45. New ones gripped *better* than the road [S][15]. The authors found no large effect on a whole 10 m of road.

### What roughness does to grip
A tyre loses more when load falls than it gains when load rises, so an uneven load lowers the mean side force. A TRB example has 1,000 lb falling to 760 [S*][16], but that is a strong swing. My sum with this game's tyre at its peak slip [D]:

| road | load swing, rms, 80 km/h | side force kept | lowest load |
|---|---|---|---|
| IRI 2.2 | 4 % | 100 % | 0.87 |
| 4.3 | 7 % | 99.9 % | 0.75 |
| 8.7 | 14 % | 99.8 % | 0.49 |
| 17.3 | 28 % | 99.1 % | 0.01 |

With a real 40 kg wheel the swing is half as much again (11 % at IRI 4.3; 21 % at 8.7, 99.5 % kept). **So on asphalt, roughness is felt, not slower.** Any model that takes 10 % off for a rough road is wrong.

## 3. How simulators do it
- **Assetto Corsa:** a surface has a sine bump, SIN_HEIGHT (m) and SIN_LENGTH; modders use 5-30 mm. Fine shape comes from the mesh [S*][17].
- **BeamNG:** a surface has a roughness coefficient beside static and sliding friction, and a depth for soft ground [S][18].
- **MF-Swift:** two ellipse-shaped cams about 0.8 of a contact length apart turn the road into an *effective* height and slope. Needed only for waves shorter than two or three contact lengths [S*][19]. For us five averaged points do the same job.

## 4. The gap, by what a keyboard player would feel
1. **Joints, covers, patches and drains that are drawn but silent.** One clear knock each, by ear and by the body's movement.
2. **A road that leans with the bend**, not at random. Banked bends hold; crowned ones run wide.
3. **A steady patter that rises with speed and with the age of the road.**
4. **Sharper crests and dips**: the car goes light, the front first.
5. **Grip courses that bite in the wet**; iron that does not.
6. Ruts that tug: tiny on keys. Leave out.

## 5. Recommended model

### 5a. Height under each wheel (add to 128's)
```
h(wheel) = kerb/gutter/verge height (128) + rough(s, d) + features(s, d)
```
Put it through 128's five points, 12 Hz filter and caps. **Keep the big curve out of it**: elevation stays with `hzz` as now. Count it once.

Ask at **every 1/360 s step**, not every tick: at 100 km/h a tick is 0.46 m and would jump over a joint. Look up (s, d) once a tick as now, then move each wheel's s and d on by its own speed. That is 7,200 cheap sums a second a car [D].

**rough:** four layers of smooth 1D noise along s, one line per wheel side:

| wavelength | rms at IRI 2.2 | sides |
|---|---|---|
| 8-20 m | 1.4 mm | the same |
| 3-8 m | 0.9 mm | 70 % the same |
| 1-3 m | 0.57 mm | separate |
| 0.3-1 m | 0.33 mm | separate |

All × IRI/2.2. The rms figures are [D], the sharing [E]. Fade out below 2 m/s (nothing should shiver when parked).

**IRI by kind** (asphalt.js `length(i)`), all [E] within section 2's range: tunnel and bridge 2; touge 2.2 + 3.8·age; town and dock 3 + 3·age; causeway 2 + 2·age; English dressed road 3 + 3·age; lane 3.5 + 4·age.

**features** [E unless said], each eased in over 0.08 m:

| from | shape |
|---|---|
| bridge ends | a step of 5-15 mm, over 1 m on the far side, and a comb 0.12 m wide, 8 mm proud |
| `patchOf` | new repair +4 mm; old one −6 mm; trench −8 mm along its length |
| `cover` | −4 to −12 mm, 0.6 m across, only the wheel that meets it |
| `drain` | −6 mm, 0.35 m, right across |
| `hole` | −40 mm [S], 0.3 m, at the edge |
| `worn` over NET | IRI × 1.5 there |
| `grip` bars | +4 mm, as drawn |

What they do through the filter [D], load as a multiple of static:

| | 30 km/h | 60 | 100 |
|---|---|---|---|
| step 10 mm up | 1.26 | 1.27 | 1.27 |
| step 20 mm up | 1.52 | 1.54 | 1.55 |
| cover −10 mm, 0.6 m | 0.75-1.27 | 0.73-1.24 | 0.73-1.17 |
| hole 40 mm, 0.3 m | 0-1.81 | 0-1.49 | 0.17-1.31 |
| bars 5 mm | 0.87-1.13 | 0.92-1.14 | 0.94-1.13 |

A step thumps alike at any speed. A hole is **worse slowly**, because the wheel has time to drop. Both match life.

### 5b. The road's lean
The clean way is a tilt that everyone shares: `tilt(i)`, a rise per metre across, added in `pt()` / `landPt()`, `ground()` (gx, gz) and so to the car's pose. Fade to nothing by about 2.4 m past the road's edge, or the land and all that stands on it moves.
- Target total: `e = clamp(1.1·K·V²/g·0.5, 0, 0.06)` toward the inside of the bend [E], where K is curvature and V the design speed (√(R·3.5) m/s is near the ordinance's own pairs). On straights 1.5-2 % each way from the middle: 34-45 mm at the edge.
- **Subtract the accidental crossfall first**: tilt = target − grade·sin(heading).
- 6 % over 9 m is **0.54 m** from edge to edge, so this is a job on the world's shape, with its own look phase. **The owner must choose.** Cheaper half: only cancel the wrong-way lean at bends, to 0-2 %.
- Never as a force without the shape. A pull with nothing to see is a scripted force.
- Add the load the bank gives: ΔN = m·a_lat·e (+6 % at 1 g on 6 %) [D].

### 5c. Crests
Add shorter waves to `E0` where the road is open: for example 0.9·sin(z/22) gives a 540 m radius at its top [D]. At 80 km/h that is 9 % of load. It is world shape too: needs a look at bridges, crossings and level ground. Then move the load to the front as it drops: Mp −= Ipitch · v² · d(curvature)/ds. It is small; do it last.

### 5d. Grip by patch
`surf.grip` ×, blended by `wet`:

| | dry | wet | |
|---|---|---|---|
| red or buff grip course | 1.03 | 1.25 | [E], well under the 1.5 of [14] |
| iron cover, joint comb | 0.92 | 0.65 | [E]; a wheel is on it 30 ms at 70 km/h |
| new mat / old wheel track | 1 / 0.98 | 1 / 0.92 | [E] from [7] |

## 6. Traps
- **Roughness must not cost grip** beyond section 2's table. If lap times move by over 1 %, something is wrong.
- **Count curvature once.** Elevation in the wheel heights *and* `hzz` doubles every crest.
- **Standing still.** Fade by speed, or the "settle" rule at rest (0.15 m/s) never holds.
- **Drift and the laws.** A load swing at one rear wheel in a slide can end the slide. Run `catchSlide`, `held key`, `liftOff`, all cars and both setups, on IRI 6.
- **Wheel lock.** A normal press of S must not lock the fronts. Load dips to 0.75 on IRI 4.3, so the fronts touch lock for 20-50 ms. Judge lock over 0.1 s, or lower the key's brake target by 5 %, and say which.
- **Multiplayer and race fairness:** all heights from `hash()`; no `Math.random`.
- **AI:** the brains read slip. Test them on rough roads before release.
- **Drawn against felt.** The wheel mesh is not moved by ±5 mm; no one will see it. Move it for 20 mm and more (128).
- Never play the noise through the camera: the body's own movement does it (150).

## 7. Tests
1. Flat road, roughness 0: every handling-lab figure within 0.1 % of before.
2. The `rough` lines run through an IRI quarter car: within 15 % of the wanted IRI, three seeds.
3. IRI 4.3, 80 km/h, straight: load swing 5-9 % rms per wheel; body heave under 0.8 m/s² rms.
4. Constant-radius grip at IRI 6 at least 98.5 % of smooth, all cars.
5. 20 mm step: peak load 1.4-1.7× at 30, 60 and 100 km/h; no wheel over 4×.
6. 40 mm hole at 30 km/h: load reaches 0 and the wheel is back within 0.25 s; heading change under 1°.
7. The same road at 30, 60 and 144 pictures a second: speed after 500 m within 0.3 %.
8. Parked on IRI 8 for 10 s: moves under 1 mm.
9. If 5b is built: R60 with 6 % is 5-7 % faster at the limit than flat. Hands off on a 2 % crossfall at 60 km/h: 0.3-0.6 m sideways in 2 s.
10. If 5b is built: no bend under R120 leans outward by more than 1 %.
11. Wet stop from 60 km/h on a grip course 15-25 % shorter than beside it; dry within 4 %.
12. All cars, both setups, handling matrix on IRI 4: no new FAIL.
13. Four cars: the added cost under 0.15 ms a frame.

## 8. Not sure
- No roughness figures for Japanese mountain roads; the IRI by kind is my guess.
- Size of raised slowing courses not found.
- The peak and swing figures are from one corner of a car, not the whole car.
- The filter's body has no separate wheel mass until 137; swings are then about half as much again.
- The drawn sizes of patches and covers are asphalt.js's; the depths are mine.

## As built (2026-12-28)

The owner's call on the lean: **"Bank them gently."** The crests were left to me: small ones.

**The lean** (`src/world/lean.js`). One height field, `lean.at(x, z)`, added last to everything built (`lift()` in world.js), to parked cars, lamps and the ground under the wheels. It is straight out to 1.2 m past the road's edge, then eases to nothing over at most 20 m, so no two things come apart. (Fading by 2.4 m out, as 5b said, would have bent the gutters and rails.)
- Banks: 6 % × tanh(80 × curvature), smoothed over ±20 m. The accidental lean is taken off first.
- Straights: a crown, 1.5 % each way at half way out, gone once a bend leans 2 %.
- Level crossings: none within 24 m, eased in by 84 m. Rice fields and quays: out by the verge, so they stay level. Rivers and the sea: none (it fades from 2 m to 8 m below the road).
- Things lying on the road (lines, repairs, cracks) stand 1.5 × further off it than drawn, or long ones cut into the crown.

| bends, seed 50, first 6 km | leaned out by over 1 %, before | after | lean now, average |
|---|---|---|---|
| under R60 | 39 % | none | 4.6 % in |
| R60-120 | 22 % | none | 3.7 % in |
| R120-300 | 3 % | none | 2.2 % in |

Some hairpins had tipped out by 9 to 13 %.

**5b was wrong about the load.** It said to add m·a·e for the bank. The sums already have it: straight on from a banked bend the road rises, so `vᵀHv` is that load. Adding it again, the wrong way round, halved the gain: `bank-lab.js` caught it. drive.js is unchanged there.

**The bumps** (`src/world/rough.js`, what is where from `asphalt.felt(i)`). As 5a. The noise is × 1.33 of the table's figures: as written it gave an IRI 24 % too low. Each wheel asks at each 1/360 s step and has its own 12 Hz filter in drive.js, apart from contact.js's (which stays off on plain road). Snow lying on the road takes up to 60 % off. Forest tracks have none yet (130).

**Grip by patch.** As 5d.

**Crests.** 0.6·sin(z/22) more: 5 % of the car's weight at 80 km/h. Steepest grade on paper 12.8 % (was 10.3); 95 % of the road is under 9 %.

**Tests**
- 2: IRI asked 2.2 / 4.3 / 6, got 2.16-2.26 / 4.22-4.41 / 5.88-6.15.
- 3: AE86, IRI 4.3, 80 km/h: load swing 6 % front, 10 % rear (its rear is light); heave 0.48 m/s².
- 4: grip round 60 m on IRI 6: 31 cars keep 99.4 % or more. **Not met by three:** Corvette C7 93 %, Stingray 88 %, S2000 89 %. Their tails go sooner under power, on a very bad road.
- 5: 20 mm step 1.46-1.48 × at 30, 60 and 100 km/h. 6: hole at 30 km/h: down to 0.19, not 0 (its rims carry some).
- 7: same time over 1.5 km at 30, 60 and 144 pictures a second (81.2-81.3 s). 8: parked on IRI 8: no movement.
- 9: R60 at 6 %: most cars 5-6.5 % faster than flat (some big or powerful ones less; the test's driver ends early on them).
- 12: handling matrix 68/68 flat, figures as before. On IRI 4 also 68/68, with a front lock of under 0.1 s let off (the Panamera touches 0.07 s).
- Overlapping road pieces over 200 m: 14 → 3 and 11 → 1. No new holes or cracks. Building a stretch of road takes about 10 % longer.
- Frame time while driving: 1 of 1,081 frames over 33 ms. Traffic lab: 11 touches against 10; fast cars brush the barriers a little more.

**Not done:** test 11 (wet stop on a grip course); the hands-off drift in 9; driving it by hand; races; multiplayer. Every player needs this build, since the road's height has changed. Old best scores were set on the old road.

Labs: `bank-lab.js`, `rough-lab.js` in the car-physics skill; `globalThis.__labIRI = 4` puts the handling lab on a rough road.

## Sources
1. genba-career.com/road-design-guide (Road Structure Ordinance tables) · 2. Ordinance text, city.ibusuki.lg.jp …/kozo.pdf, arts. 16, 22, 24
3. Subosits & Gerdes 2015, ddl.stanford.edu …/2015_acc_subosits_topography_speed_profiles_0.pdf
4. mdpi.com/2073-8994/13/1/68 and search extracts · 5. Chalmers preprint 2012:11, math.chalmers.se · 6. mlit.go.jp …/roadstock06.pdf
7. kensetsu.metro.tokyo.lg.jp …/000010074.pdf and …/000050005 · 8. dohkenkyo.com …/o_01-08.pdf; pref.shizuoka.jp …/keikaku.pdf
9. city.machida.tokyo.jp …/seinoushiyousho2.pdf · 10. racfoundation.org What_is_a_pothole; n-somerset.gov.uk · 11. pwri.go.jp …/lanble.pdf; ceri
12. ja.wikipedia.org/wiki/段差舗装 · 13. HRB Bulletin 186 · 14. jushikyo.gr.jp/neat
15. jstage.jst.go.jp/article/eastpro/2011/0/2011_0_12 · 16. HRR 471 (1973), TRR 836 (1981) · 17. site.hagn.io …/surfaces-ini; assettocorsamods.net
18. docs.beamng.com …/groundmodels · 19. pure.tue.nl …/589682523112328.pdf; Altair MF-Tyre help
