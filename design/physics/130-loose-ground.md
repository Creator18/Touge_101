# 130. Land beyond the road's edge: grass, gravel, earth, sand

**Identity:** two wheels drop off, the car hums and drags to that side, the hands feel little and the brakes less; on a forest track the car leans on its slides and never snaps.
**Not this:** asphalt with a smaller number; a wall of glue at the road's edge; a car that spins the moment a wheel touches grass.

Research only (2026-12-28). **[S]** sourced, **[S*]** seen in a search extract only, **[D]** derived, **[E]** estimate. Uses 128's wheel heights and 129's roughness.

## 1. What the game does now

| | now | where |
|---|---|---|
| Surfaces | shoulder .82 grip / .01 rolling / .01 drag; gutter .7/.04/.08; grass .55/.03/.04; dirt .68/.015/.015 | track.js `SURFACES` |
| Tyre curve | **the same shape everywhere**: peak at 6.3° slip, 14 % lost past it. Only the height changes | drive.js:235, 627 |
| Drag | a steady push against motion, share of load | drive.js:648 |
| Rain | every surface × road grip; grass × (0.5 + 0.5·grip) | world.js:132 |
| Where grass is | **nowhere you can drive.** `surface()` gives grass only over 30 m out, or past 0.95 m on a forest track, where the barrier stands at 0.4 m | world.js:636, 700 |
| Moor and Cotswold verges, drawn as turf | give `shoulder`, grip 0.82 | world.js:711 |
| Forest track | one grip across it, though wheel tracks, middle and edge are drawn apart | world.js:705, dirt.js |

The barrier leaves 0.4-1.05 m of ground beside the road, so **off-road here means one side's wheels**. What matters is the difference between left and right, and the drag to that side. Only the forest track is loose ground under all four.

## 2. What real ground does

### Grip, as a share of dry asphalt
Our asphalt is µ 1.2, a sports tyre. Books quote old road tyres at 0.80-0.90. So **use ratios, not raw figures**.

| surface | measured µ | ÷ dry asphalt | |
|---|---|---|---|
| Asphalt, dry | 0.80-0.90 peak, 0.75 sliding | 1 | [S][1] |
| Earth road, dry | 0.68 / 0.65 | 0.80 | [S][1] |
| Earth road, wet | 0.55 / 0.40-0.50 | 0.65 | [S][1] |
| Gravel | 0.60 / 0.55 | 0.71 | [S][1] |
| Gravel, loose, dry / **wet** | 0.40-0.70 / **0.45-0.75** | no worse wet | [S][2] |
| Gravel, packed, dry / wet | 0.55-0.85 / 0.40-0.80 | 0.8 / 0.7 | [S][2] |
| Rye grass, dry / wet | 0.36-0.38 / 0.21-0.24, wheels locked from 40 km/h | 0.50 / 0.30 | [S][3] |
| White clover, dry / wet | 0.21 / 0.17 | 0.28 / 0.23 | [S][3] |
| Mud | 0.40-0.50 | 0.55 | [S][2] |

- On grass, grip **falls with speed**: the same car had 0.36-0.42 at walking pace against 0.21-0.36 over the whole stop [S][3]. That was on hard, dry ground; soft ground gives more, since earth piles up in front.
- Wet leaves: 0.60-0.70 in a road agency's table, 0.10-0.15 in a car dealer's blog [S*]. **They disagree; do not build on it.**

### Shape of the curve
- Peak at about **16°** on dirt against 6° on tarmac, in a rally car example [S][4]. Well past 20° only some 10 % is lost [S][4]. That is why rally cars go sideways.
- Off-road tyre models use a curve that rises and stays, not one with a peak, and add ploughing at large angles, where side force can exceed the load [S*][5].
- Locked wheels stop **shorter** on loose gravel: with ABS stops were 27 % longer on average (Forkenbrock 1998), 22-28 % in other US tests [S*][6]. A wedge builds in front of a locked tyre.
- Two wheels on grass, two on seal, brakes locked for 0.5 s from 80 km/h: the car then swings at **22°/s** on rye grass or gravel, 34°/s on clover, once the wheels turn again [S][3] (a simulation).

### Drag
| | rolling resistance | |
|---|---|---|
| Asphalt | 0.013 | [S][1] |
| Rolled gravel | 0.02 | [S][1] |
| Unpaved road | 0.05 | [S][1] |
| Loose, worn gravel; solid sand; medium soil | 0.04-0.08 | [S][7] |
| Field | 0.10-0.35 | [S][1] |
| Loose sand | 0.2-0.4 | [S][7][1] |
| Deep river gravel (escape bed) | average 0.52 g; crushed stone about a quarter less | [S*][8] |

### Digging in
Sideways, earth builds up against the tyre and the force **grows with distance slid**. A federal review says so, and that no code did it well; the usual stand-in raises side friction with slip angle, from the road's value at 0° to a limit at 90° [S][9]. No measured force was found. Our cars tip at about 1.5 g sideways [D], so ordinary earth will not roll them; a kerb or a ditch can (134, 145).

### Washboard
Waves 0.5-1 m long, up to 50 mm high [S*][10]. They appear above a critical speed near 2 m/s, and their length goes with v²/g [S][11]. At 40 km/h, 0.7 m waves come 16 times a second, near a wheel's own bounce [D].

### The edge
A straight 75 mm drop can be climbed safely only at 50-65 km/h or less; up to 125 mm is managed at 95 km/h if the edge is a 45° wedge [S][12]. Kerb climb is in 128.

## 3. How games do it
- **BeamNG:** static and sliding friction, a depth, and a thick-fluid drag (density, consistency) for soft ground [S][13].
- **DiRT Rally**, by a modder's report of its makers: grip follows how far the tyre digs in; the loose layer first, then the hard base [S*].
- **CarSim:** friction by patch, raised with slip angle for earth [S][9].
- None needs soil mechanics solved. For a road car at speed, curve + plough + drag is enough [E].

## 4. The gap, by feel
1. **A forest track drives like slippery asphalt.** It should slide wide and gently, with no edge to fall off.
2. **Turf verges are no different from tarmac shoulder.** Two wheels on grass should tug, and make braking there a risk.
3. **The packed wheel tracks grip more** than the loose middle and edge. A line to keep to.
4. **Gravel in the rain loses too much now**; grass loses too little.
5. Wheelspin digs, and a held handbrake piles up earth.

## 5. Recommended model

### 5a. Give each surface its own curve
Add three fields; asphalt has 1, 1, 0, so nothing on the road changes.

| surface | grip dry / wet | `wide` (peak slip ×) | `tail` (share kept in a slide) | `rolling` | `plough` |
|---|---|---|---|---|---|
| asphalt | 1 / as now | 1 | .86 | 0 | 0 |
| shoulder (paved, gritty) | .85 / .85×wet | 1.2 | .88 | .005 | 0 |
| packed dirt (wheel tracks) | .76 / .62 | 1.7 | .92 | .02 | .05 |
| loose gravel (middle, edge) | .62 / .62 | 2.4 | .95 | .04 | .25 |
| turf | .50 / .30 | 1.5 | .85 | .05 | .15 |
| earth, soft | .60 / .45 | 2.2 | .95 | .08 | .30 |
| sand, loose (not reachable now) | .55 / .60 | 2.5 | .97 | .25 | .30 |

Grips are [S]-based ratios; `wide` for gravel is 16°/6° less a little; the rest [E].

In the tyre block: `an = … / (peakSlip · wide)`, `kn = … / (peakRatio · wide)`. For `tail`, blend past the peak: `curve(ρ) = ρ<1 ? tyreCurve(ρ) : tail + (tyreCurve(ρ) − .86)·(1 − tail)/.14` [D]. It meets at 1 with the same slope there, zero. `tyreSlope` must be scaled the same way, since the wheel solver uses it.

Low-slip stiffness on gravel is then .62/2.4 = **26 %** of asphalt's: slow to answer, easy to hold. That is the feel.

### 5b. Ploughing (a force, not grip)
Per wheel, state `heap` 0-1:
```
v_s   = sliding speed of the contact patch
heap += (v_s/0.6 − heap·(v_roll/1.5)) dt      (metres: fills in 0.6 slid, clears in 1.5 rolled) [E]
F     = −dir(v_s) · plough · N · heap · min(1, v_s/1)
```
On top of friction. In the game's own scale gravel brakes at .62·1.2·1.32 = 0.98 at its peak and 0.93 locked; plough .25 makes a locked stop 1.18, so ABS stops are about 25 % longer once the heap is full, as the tests found [D]. It opposes sliding only, so it can never drive the car or turn it by itself.

### 5c. Drag and digging
- `rolling` goes to the wheel (as now), so it slows the car through the tyre. **Set `drag` to 0** except for water and snow, or it is counted twice.
- A spun wheel digs: rolling ×(1 + 2·heap). A 200 hp car floored on loose gravel should gain less than one fed in.
- Turf at .05-.08: coasting from 80 to 40 km/h takes 235-270 m on grass, 1,450 on asphalt (no air) [D].

### 5d. Where
- **Loose gravel:** verge.js `soft` edges in Japan (gravel, then turf); `kerb` runs stay `shoulder`.
- **Turf:** all English verges outside towns, moor pull-in edges, village verges. From `eng(i)`, `regionW`, `verge.js` kind: ask it what it drew.
- **Forest track:** read dirt.js's own track lines: packed inside ±0.35 m of a line, loose in the middle and edge, turf from its `turf` offset (3.05-4.05 m), blended over 0.2 m. IRI 9-12 there (129), gravel `washed` runs with 0.7 m waves, 12 mm, on the way into bends [E].
- **Dust** (`dirt.dust`) on the asphalt beside: grip ×(1 − .12·dust) [E].

### 5e. The keys
A held key asks for 0.13 rad of front slip, chosen as asphalt's peak. On gravel the peak is at 0.26. **Without a change the car would only understeer.** Scale `feelSlip`, `feelSlipMax` and `overdriveRate` by the mean `wide` of the front tyres, weighted by load and eased over 0.3 s. It is what "the slip of peak grip" already means; it reads the tyre and adds no force. Leave `counterSlip`. **This touches the steering, so ask the owner first.**

## 6. Traps
- **Laws:** no spin from two wheels on turf under a steady key; a normal press of S must not lock fronts *on dry asphalt*, and on turf it will. That is right, but say so.
- **Split braking** turns the car toward the asphalt side; no counter-yaw may be added to hide it.
- The rest rule: `heap` is zero under 0.3 m/s, or a parked car creeps.
- HUD and sound go by `name`: keep old names or map new ones.
- Surfaces are read once a tick (0.46 m at 100 km/h). Fine: blends are over 0.2 m or more only across the road.
- The AI's grip guess `mu` (autodrive.js) must use the same table.
- Do not lower the forest track so far that auto drive leaves it. `racing-ai` lab before and after.
- Puddles are not applied on dirt now. Leave that to 131.
- 128 lets wheels drop: count the wall's scrub or the plough at one place, not both.

## 7. Tests
1. On asphalt: every figure within 0.1 % of before.
2. Stop from 60 km/h, GT86, loose gravel: 15-28 % longer with ABS than locked. On asphalt ABS is not longer.
3. Turf: 60-0 in 24-30 m dry, 42-55 m wet (ratios of our asphalt stop; [3] had a poorer tyre).
4. Steady key on gravel at 50 km/h: side force still over 90 % of its peak at 25° slip.
5. Left wheels on dry turf, S held 0.5 s from 80 km/h, then let go: yaw 10-25°/s, no spin, all cars balanced.
6. Left wheels on turf, no keys, 80 km/h: drifts to the left 0.2-1.5 m in 2 s.
7. Forest track, key held 3 s at 50 km/h: β < 25°; countersteer catches a 20° slide, back-swing < 8°.
8. Slide sideways at 10 m/s: loose gravel stops it in 5-7 m; packed dirt in 5.5-7.
9. Packed track against loose middle: 12-25 % more cornering grip.
10. Parked across a 10 % slope on gravel for 10 s: no creep.
11. Auto drive: three forest tracks end to end, no more resets than before.

## 8. Not sure
- No measured slip curve for a road tyre on gravel was found; 16° is one engineer's example.
- `plough` and its distances are fitted to one fact (the ABS difference).
- Turf in England is mostly damp: "dry" may never be right there.
- Grips are for road tyres. No gravel tyre exists in the garage.

## As built (2026-12-28)

The owner's answer to 5e: "I want the steering and tire to surface interaction to be as realistic as possible". So it is in.

**Figures** (track.js `SURFACES`), where they differ from 5a. Friction and plough act together, so gravel at .62 + .25 slid sideways as hard as asphalt; the measured totals are now the target.

| | grip dry / wet | wide | fall | rolling | plough |
|---|---|---|---|---|---|
| shoulder | .85 / as the road | 1.2 | 1 | .005 | 0 |
| dirt (packed) | .76 / .62 | 1.7 | .57 | .02 | .03 |
| gravel (loose) | .58 / .58 | 2.4 | .36 | .04 | .15 |
| grass (turf) | .50 / .30 | 1.5 | 1.07 | .05 | .04 |
| earth | .60 / .45 | 2.2 | .36 | .08 | .15 |

- `fall` replaces `tail`: the share of asphalt's own loss past the peak, `y = 1 - (1 - y)·fall`. It suits every tyre kind. .57 is a tail of .92, .36 of .95.
- drive.js: `wide` divides both slips; the relaxation length shortens with it; `heap` as 5b. Along the tyre it only brakes; a spinning wheel digs instead (rolling × (1 + 2·heap)). Tyre heat on loose ground ÷ `wide` [E]. TC and live diffs read raw wheel speeds, so they cut in early on gravel, as real ones do.
- Keys: `s.wide`, the front tyres' mean by load and grip, over 0.3 s, scales feelSlip, overdriveRate and feelSlipMax, not the countersteer. The held-S foot and the AI's steering limit use it too.
- Where: `verge.surface()` (old asphalt, then gravel or earth, then turf; behind a kerb, turf), turf on England's verges, `dirt.under()` on a forest track: three strips across the tread, each on the part drawn there. Broken-up asphalt at a track's ends counts as asphalt until it has gone. Dust takes up to 12 % off dry asphalt.
- `dirt.felt()`: IRI 9-13.5, washboard 0.7 m long before bends on loose gravel.
- Names: `loose` and `turf` on a forest track (still the road to the HUD), `gravel` and `earth` beside a road. Each has its sound.
- Fixed on the way: a car parked across a slope crept 3 mm a second.

**Measured** (loose-lab.js; GT86 unless said)

| test | result |
|---|---|
| 1 asphalt | 68 of 68 rows identical to before |
| 2 gravel, 60-0 | locked 17.8 m, ABS 22.9 m: 29 % longer (bar 15-28) |
| 3 turf, 60-0 | 25-27 m dry, 41-42 m wet |
| 4 gravel at 25° of slip | 100 % of its best, which comes at 28° (asphalt 14°) |
| 5 left wheels on turf, a normal S | all cars: at most 7.6°/s and 1.2° |
| 5 the same, all wheels locked, no ABS | typically 17°, worst 69° (NSX-R): real, reported only |
| 6 left wheels on turf, no keys, 2 s | typically .33 m toward it; 11 cars go the other way, up to 1.8 m |
| 7 key held 3 s at 50, all cars, 4 grounds | at most 14.5°; every 20° slide caught, at most 2.6° of swing back |
| 8 thrown sideways at 10 m/s | gravel 7.1 m, dirt 6.7 m (bars 7 and 7) |
| 9 packed against loose | 16 % more cornering |
| 10 parked on a 10 % slope | 0 mm |
| 11 auto drive, 3 tracks × 6 cars | resets 0 (1 before), spins .1 s (2.5), barrier 16 s (13) |

Traffic lab: 11 contacts, as before. Forest track: no frame over 33 ms.

**Not sure:** why 11 mostly wide-tyred cars are drawn away from the turf (most likely their toe settings, not traced). **Not done:** driving it by hand, races, multiplayer, snow on turf and tracks, listening to the new sounds.

## Sources
1. hpwizard.com/tire-friction-coefficient.html (Wong 1993; Bosch 1996) · 2. SAE 830612 table in tugraz …/D4_Accident_Reconstruction_Guidelines.pdf
3. Cenek et al., saferroadsconference.com …/Frictional-Characteristics-Roadside-Grass-Types.pdf · 4. chassissim.com …/Rally_Dynamics_blog.pdf
5. Allen, Chrstos et al. (SAE 970559), abstract and citing theses · 6. NHTSA/Forkenbrock, extracts; crashstats 808206
7. engineeringtoolbox.com/rolling-friction-resistance-d_1303.html · 8. TRR 1233 · 9. FHWA-HRT-21-045
10. Kurtze, extract · 11. arxiv.org/pdf/0711.3872 · 12. mchenrysoftware.com …/PEDO_report.pdf · 13. docs.beamng.com …/groundmodels
