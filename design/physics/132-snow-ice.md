# 132. Snow and ice: packed, fresh, slush, black ice, ruts, tyre kinds

**Identity:** white roads that are slow but readable. Packed snow slides wide and gently and can be driven sideways all day; fresh snow drags; slush floats the nose; ice is a short, shiny, frightening patch you see before you reach it.
**Not this:** one "0.6" for a whole blizzard; a road where every metre is ice; snow that a slick on a supercar shrugs off.

Research only (2026-12-28). **[S]** sourced, **[S*]** search extract or second-hand site, **[D]** derived, **[E]** estimate. Friction figures below are for the whole car braking unless said.

## 1. What the game does now

| | now | where |
|---|---|---|
| Grip | `max(.55, 1 − .24·wet − .42·roadSnow − cold)`; `cold` = .03 in winter | climate.js:178-182 |
| Snow weather | roadSnow goes to .47, so grip about .77 | climate.js:65, 178 |
| Blizzard | roadSnow goes to .85, so grip about .61, though the banner says "BLIZZARD · ICY ROAD" | climate.js:66, 138 |
| Real friction this gives | base `mu` 1.2 × .61 = **.73**: a good *wet* road | drive.js:89 |
| Curve shape | the same as dry: peak at .11 rad, slides at .86 | drive.js:93-95 |
| Drag from snow | none | |
| Drawn wheel tracks | two worn bands per lane, 1.45 and 3.05 m from the middle, 0.24 m to each side, 86 % cleared | world.js:277 (`worn()`) |
| Felt wheel tracks | none: same grip in the track and out of it | world.js:700 |
| Winter tyres | none; slicks multiply grip by up to 1.2 on snow too | specs.js:23 |
| Black ice | none | |
| Tunnels | dry and clear | world.js:703 |

**The game's blizzard has about twice the grip of real packed snow on winter tyres, and more than three times that of summer tyres.**

## 2. What real snow and ice do

### Friction
| surface | tyre | value | source |
|---|---|---|---|
| dry packed snow | mixed | .30-.55 | [S][1] |
| dry loose snow | mixed | .10-.25; wet .30-.60 | [S][1] |
| smooth ice, under / over 48 km/h | mixed | .10-.25 / .07-.20 | [S][1] |
| wet ice | mixed | .05-.10 | [S][1] |
| packed snow, Japan average | winter | about .25-.37 | [S*][2] |
| ice film, black ice, Japan | winter | .05-.20 | [S*][2] |
| slush | winter (Dunlop Graspic) | .74 wet, falling to about .4 by 10-15 mm | [S][3] |

The Japanese slush study made 603 runs with a JZX100 Mark II, one of the game's own kind of car. Its mean fits `.41 + .15·e^(−.077·mm)`, and speed made no difference from 30 to 60 km/h [S][3].

### Tyre kinds: the JAF test, 40 km/h to rest
| tyre | packed snow | = mean g [D] | ice | = mean g [D] |
|---|---|---|---|---|
| studless winter | 17.3 m | .36 | 78.5 m | .080 |
| all-season | 22.7 m | .28 | 101.1 m | .062 |
| summer | 29.9 m | .21 | 105.4 m | .060 |
| summer + chains | not given | | 59 m [S*] | .107 |

[S][4]; the chain figure is from a second site. VTI's 2022 tests agree on ice: the best *summer* tyre took 53 % longer than a Nordic winter tyre, all-season about 30 % [S][5]. They also give the price of winter rubber on **dry** road: 25 % longer for European winter tyres, 35 % for Nordic (40 % in the wet) [S][5].

### Hills: also JAF, small front-drive car [S][6]
- 6°, packed snow, from the flat: every tyre climbs but summer. Started on the slope: summer, all-season and spray fail.
- 11°, packed: only studless gets up with a run; nothing can start on it.
- 5°, ice: studless alone fails; chains climb.

[D] A front-drive car has some 57 % of its weight on the driven wheels uphill, so this implies about .2 for summer on snow and .34 or a little less for studless. It agrees with the braking.
**The game's steepest road is 10.4 % (5.9°)** (129). Real summer tyres would be stuck on it, and *any* tyre at .08 would slide back down it.

### Curve shape
- Towed tests [S*][7]: on ice side force peaks early then falls; on packed snow it climbs slowly and has 90 % by 7-10°; in fresh snow it is still rising at 17°.
- MathWorks' example sets [S][8]: snow D .3, B 5; ice D .1, B 4; dry D 1, B 10. So the peak comes at 2-3 times the dry slip.
- A rally tyre's force on dirt or ice stays within about 10 % past 20° [S*][9].

So **snow is forgiving, ice is not**: snow gives up little by sliding, ice loses the little it had.

### Temperature
Rubber on ice is best below about −10 °C and worst near 0 °C, where a film of water forms [S][10]. One study found braking doubled from 0 to −20 °C [S][10]. **Ice at −1 is far worse than ice at −10.**

### Drag
CRREL's compaction formula [S][11]: `R = p·b·h·ρ0·[ln(ρf/ρ0)/(ρf−ρ0) − 1/ρf]`. Rear wheels in the same track add about 20 % of a front wheel's [S][11]. For a 205 tyre at 210 kPa, snow of 100 kg/m³ packing to 500 [D]:

| fresh depth | per front wheel | car, share of weight |
|---|---|---|
| 3 cm | 260 N | .05 |
| 5 cm | 440 N | .09 |
| 10 cm | 870 N | .17 |

The same report says the formula agrees **poorly** with measurement, and its charts for a car-size tyre run to about 600 N at 10 cm, hard ground included. So use **half**. Drag rises in a straight line with depth and also with speed [S][11]. Wet snow is pushed aside like a liquid. Hard packed snow adds almost nothing.

### Where ice lies
Bridges, tunnel mouths, shaded cuttings, and crossings where wheels polish the snow, also on clear mornings [S*][12]. Bridges freeze first because no ground warms them.

### Ruts
Snow ruts act as rails: the car follows them, and jumps when it climbs the wall [S*][12]. No measured depth found.

## 3. How games do it
I found no published figures from racing games. BeamNG's format gives each ground a static and a sliding friction, a depth and a fluid drag [S*][13]. Same four ideas as below. All of it is a lookup per wheel, so it costs nothing at 360 Hz.

## 4. The gap, by feel
1. Snow is not slippery enough, and does not slide in its own way.
2. No choice of tyre, the biggest winter decision there is.
3. In the drawn track or out of it: no difference.
4. No drag in deep snow at the edge; no plough.
5. No ice to look out for.
6. Uphill traction, downhill braking: hardly changed.

## 5. Recommended model

### 5a. A tyre's friction on winter ground is absolute
On snow the rubber's dry grip stops mattering. So the surface gives a target friction, not a multiplier:
```
grip_factor = μ_winter(surface, tyre) / (T.mu · tyreGrade)     (then × the car's small tuning spread, ±5 %)
```
A slick on a supercar then has a slick's snow grip. Blend with the wet/dry value by cover: `g = mix(g_wet, g_snow, cover)`.

| peak μ | winter | stock, sport | semi | slick | wide (peak slip ×) | tail |
|---|---|---|---|---|---|---|
| packed snow | .40 | .26 | .20 | .15 | 1.6 | .93 |
| fresh snow | .34 | .24 | .20 | .16 | 2.0 | 1.0 |
| slush | .50 | .45 | .38 | .28 | 1.4 | .90 |
| ice, −8 °C | .14 | .10 | .08 | .06 | 1.2 | .75 |
| ice, −1 °C | .09 | .065 | .055 | .045 | 1.2 | .70 |

[D] from §2 for winter and stock (peak set 5-20 % above the measured mean); [E] for semi and slick. Dry road, winter tyre: × .85; wet × .85.

### 5b. The owner's choice, before anything is built
Real figures make winter **slow**. In a 50 m bend: dry 87 km/h; packed snow on winter tyres 50, on stock tyres 41 [D]. Three ways:

- **A (recommended).** Add a *winter tyre* to the garage, and have the game fit it by itself when winter starts, with an off switch. Snow then drives at μ .40: slow, sideways, fun. Those who refuse get the real thing.
- **B.** A "softened" world: all the snow rows × 1.4. Less true, faster.
- **C.** Keep .55 as the floor. Only the curve, drag and tracks change.

The floor `max(.55, …)` must go for A and B.

### 5c. Cover, by place
```
depth = roadSnow · 60 mm · edge(lat)       edge: .15 in the worn bands, 1 between them, 1.8 beyond 3.4 m    [E]
fresh = share of snowfall in the last 90 s; packed = the rest
slush = roadSnow · warm                     warm = smoothstep(−2, +2 °C)
```
Use the same `worn()` as the shader, `vLat` and wobble included. In the band: packed snow with some bare road, `cover = 1 − .5·(bare)`; outside: fresh. **In a snow shower the track has bare wet road in it and grip near .55-.6. In a blizzard it is packed.** Tunnels are clear; carry snow in for 15 m [E].

### 5d. Drag and ploughing
```
F_drag  = 4400 · depth(m) · (tyre width/.205) · (.7 + V/200)    N, front wheels;  × .2 for a rear wheel in the front's track   [D, halved from 11]
plough  = .10 on fresh over 30 mm, 0 on packed and ice   (the `heap` of 130)   [E]
```
At 5 cm and 60 km/h: 220 N a front wheel, .05 g for the car. One side in the deep edge tugs that way; let the yaw come from the force. Slush: water drag from 131 with density 600, and its floating test with depth × .7.

### 5e. Ruts
Give the height field of 128 a rut in the two bands: `15 mm · roadSnow · bell(lat)`, sides 0.12 m wide [E]. The side force is then `load · slope` ≈ .12 of the load, about a third of the grip: a tug on the wheel, never a rail. No scripted pull. Draw it too, or leave it out.

### 5f. Air temperature, one number
Climate has none. Add `air` °C [E]: winter day +1, evening −2, night −6; snow −3; blizzard −8. Ice, slush, tyre heat (136) and air density (133) all read it.

### 5g. Black ice
- Only in winter with `air` < 0 and not in a blizzard (there it is under snow).
- Places: each bridge, 20 m outside each tunnel mouth, shaded cuts. A hashed patch 6-20 m long, one lane wide at most, on about a third of them [E].
- **Never** on a bend tighter than 80 m, on a grade over 5 %, or within 60 m of another. Real roads break these rules; a player with a keyboard cannot.
- **Drawn or not built**: a darker, mirror-like patch, seen from 40 m by day; it catches the headlights at night. One function for eye and tyre, like `puddleAt`.
- 15 m at 60 km/h lasts 0.9 s. Straight: nothing happens. Braking: wheels lock or ABS chatters. Turning: runs wide by about a metre.

### 5h. Heat
In snow the tread sits near the snow's temperature. Do not also take the cold-tyre loss from `heatGrip`: the friction above already has it. Fade `heatGrip` to 1 with cover.

## 6. Traps
- **Double counting**: snow × cold × cold tyre × slick. Snow replaces; it does not multiply.
- **The held-key laws are for dry road.** On μ .26 a held S *will* lock without ABS and that is right. Do not weaken the brakes for it. But the direct keyboard limiter must know the new `wide` (peak at 10° on snow, not 6°), or the player can never reach the grip.
- **Launch and hills.** Stock tyres on 10.4 % packed snow: rear drive has about .26 × .55 = .14 against .104 needed. It climbs, just. On ice it cannot. Hence the grade rule in 5g.
- **AI and traffic** read one global grip. They need the real figure at once, or every car goes off on the first snow day. Auto drive and the rival use μ for braking distance: at .26 they need 4 times the length.
- **Drift pilot** has fits down to grip .76 (`aDwet`); far outside that here. Test it or let it stand down.
- **Multiplayer**: hash the ice by road index, not by time.
- **Creep at rest** on a slope: a tyre at μ .09 on 9 % will truly slide. Again the grade rule.
- **ABS**: on fresh snow, ABS stops longer than locked wheels, as on gravel (ABS was 27 % longer there [S][14]). No figure for snow found. Let it come from `plough`.

## 7. Tests
Balanced and oversteer, all 34 cars, ABS on, level.

| # | test | pass |
|---|---|---|
| 1 | 40 → 0, packed, winter tyre | 15-20 m (real 17.3) |
| 2 | same, stock tyre | 25-34 m (real 29.9) |
| 3 | 40 → 0, ice −1 °C, winter tyre | 68-90 m (real 78.5) |
| 4 | same, stock / winter ratio on ice | 1.25-1.5 |
| 5 | steady 50 m circle, packed, winter | 46-52 km/h |
| 6 | side force at 2× peak slip, packed | at least 90 % of peak |
| 7 | side force at 2× peak slip, ice | under 85 % of peak |
| 8 | 5 cm fresh, 60 km/h, coasting | .035-.065 g more than on packed |
| 9 | 6° packed, start from rest, all-wheel drive, winter | climbs, over .1 g |
| 10 | 15 m ice patch at 60, wheel straight, any pedal | heading changes under 3° |
| 11 | same, on a 120 m bend | runs wide 0.4-1.5 m, no spin, β < 15° |
| 12 | left wheels in the deep edge at 60, no steering | leaves its line toward the snow, under 1 m in 1 s |
| 13 | slick against stock on packed | slick at least 30 % longer |
| 14 | clear summer, every existing handling test | unchanged to the last digit |

## 8. Not sure
- Semi and slick on snow: my estimates. No test found.
- Rut depth, patch sizes, air temperatures: estimates.
- The deep-snow drag factor of one half is a judgement between a formula and a chart whose points I could not read.
- How much bare road shows in a snow shower's tracks is a matter of look: decide it with the eyes.

## As built (2026-12-29)

The owner asked for tyre contact "as realistic as possible", so 5b is **A**: real figures, and winter tyres that go on by themselves in winter. The pause menu's Assists has WINTER TYRES: IN WINTER / NEVER. They never change during a race. Traffic is not affected (it does not use the car physics).

- **Friction** as 5a, absolute per tyre kind (specs.js `SNOW_MU`). A surface has a `frost`: cover, depth, shares of packed / fresh / slush / cold ice / wet ice (world.js `frostOf`). Snow replaces the road's grip by its cover. Tyre heat and the old 3 % for winter no longer count on it.
- **Winter tyre**: dry grip x .87, wet x .95, soft (peak at .15 rad); also in the garage.
- **Where**: `roadFrost`: in the wheel tracks a snow shower leaves wet asphalt showing, a blizzard packs them; the shader does the same. Beside the road, the land's snow (`landFrost`), all winter. Above -2 deg C it turns to slush. The road stays damp while snow lies.
- **Drag, plough, ruts**: 5c-5e. Ruts are 15 mm, felt as a sideways slope only.
- **Black ice** (ice.js): bridges, tunnel mouths, deep cuts, about one every 2 km, under the rules of 5g; one outline for eye and tyre. Drawn as dark glass with a thin frosted rim and slanting glints. A call warns when it starts to freeze. It is there on winter mornings, evenings and nights, not by day (+1 deg C).
- **Traction control** on snow holds a steady slip instead of dumping the throttle; before, no rear-drive car got up a white hill with it on. Dry unchanged.
- **HUD** GRIP now reads the road under the car for the tyres on it. **Marks** on snow are a groove's two edges, no black rubber.

**Measured** (snow-lab.js; GT86 unless said)

| test (section 7) | bar | result |
|---|---|---|
| 1 40-0 packed, winter | 15-20 m | 17.1 (real 17.3) |
| 2 same, stock | 25-34 m | 26.0 (real 29.9) |
| 3 40-0 ice -1, winter | 68-90 m | 77.2 (real 78.5) |
| 4 stock / winter on ice | 1.25-1.5 | 1.40 |
| 5 circle of 50 m, winter | 46-52 km/h | 45: **just missed**; stock 38 |
| 6, 7 grip at twice peak slip | | not measured |
| 8 5 cm fresh, drag | .035-.065 g | .035 |
| 9 6 deg packed, 4WD (Evo), 6 s | over .1 g | 48-52 km/h |
| 10 ice, wheel straight, any pedal | < 3 deg | 0 |
| 11 ice in a 120 m bend | .4-1.5 m, < 15 deg | .9 m, 6 deg. TC off: 488 GT3 88, SP3 43, RX-7 40, GR86 26 deg |
| 12 left wheels in deep snow | toward it, < 1 m | .13 m, 2.7 deg |
| 13 slick / stock, packed | >= 1.3 | 1.74 |
| 14 dry matrix, 34 x 2 | unchanged | 68 of 68 identical |

- All 34 cars x 2 on winter tyres, key held 3 s at 50: at most 10 deg, .29-.38 g; a thrown slide is caught in all, whip 1.7 deg at most.
- ABS on fresh snow stops in 17.1 m, locked wheels 13.8: as on gravel.
- **Summer tyres**: most rear-drive cars cannot start on a 5.9 deg white hill, as in JAF's test; auto drive then sticks there (26-34 resets in 3 min). A held key at 40 spins 15 of 34 cars with TC off.
- Auto drive on winter tyres, 15 runs each: 0 resets in shower, blizzard, slush and ice; 57-86 km/h on snow. Rivals in a blizzard, both brains, 40 s: no contact, no reset.
- Blizzard frame rate: 0 of 1,081 frames over 33 ms.

**Traps found**: a lab run while the page is in winter puts winter tyres on every car (handling-lab.js and traffic-lab.js now set `SEASONAL` themselves; other labs: run them outside winter). `setClimate` from a lab is undone at the page's next frame, so nothing may be awaited between the two.

**Not done**: snow carried into tunnels; drawn relief for the ruts; tyre chains; driving by hand; multiplayer.

## Sources
1. https://www.tugraz.at (D4 passenger-car guidelines PDF, table from SAE 830612)
2. Public Works Research Institute and Hokkaido winter-road papers, search extracts
3. Fujimoto, Fukuhara, Tokunaga, slush friction, Hokkaido cold-region technology report (PDF, read)
4. https://kuruma-news.jp/post/205983 (JAF user test)
5. VTI report 1183, all-season tyres, 2023 (PDF, summary read)
6. https://kuruma-news.jp/post/120311 (JAF hill test)
7. CRREL towed-tyre side-force tests, search extracts
8. MathWorks tyre-road interaction example, coefficient sets
9. chassissim.com, rally tyre note
10. Bhoopalam, tyre-ice thesis, Virginia Tech: https://vtechworks.lib.vt.edu/server/api/core/bitstreams/d8b7c5cb-2fcd-497f-92a5-89ee1e1b93e1/content (its review of Roberts, Martin, Giessler)
11. VTI report 971A, water and snow on rolling resistance (PDF, read)
12. https://motor-fan.jp/article/1352548/ and Japanese winter-driving guides, search extracts
13. BeamNG ground-model documentation
14. https://www.nhtsa.gov/sites/nhtsa.dot.gov/files/sae1999-01-1287.pdf (search extract)
