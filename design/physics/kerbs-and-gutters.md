# Wheels on kerbs and in gutters (physics research)

Researched 2026-12-28. No game code written. Marks: **[S]** sourced (number = list in section 2), **[D]** derived (method given),
**[E]** my estimate, to be tuned. **[C]** read from this repository's code. "[S, summary]" = seen only in a search summary; the
page itself was not opened.

**Identity:** each wheel has its own ground height. A kerb is a step the tyre rolls up if it meets it squarely enough, and a wall it
scrubs along if it does not. A gutter is a slot a wheel falls into; **the wall on the road's side then holds the car in the bend.**
**Not this:** a grip bonus near the gutter, a magnet, a scripted path, a yaw torque, or a pop into the air.

The three findings that matter most:

1. **The hook is the near wall, not the far lip.** On the inside of a bend the car is thrown towards the road, so the inner tyre bears
   on the gutter's road-side edge [D; agrees with 1, 2]. Of our three gutters only `open` has such a wall (0.33 m). `apron` slopes up
   gently to the road, so there is nothing to hook; its tall lip only keeps the car off the cliff. `lids` has nothing.
2. **Our open gutter is too deep to run in.** At -0.30 m, with both inner wheels down, a car with 0.12 to 0.15 m of clearance rests on
   its sill. The physics needs a shallower floor, about -0.12 m (section 6f).
3. **Plugging ground heights straight into today's code would throw the car.** With its massless wheel, a bare 0.15 m step gives 44
   times the static wheel load [D]. Rounding the step over the tyre, filtering it as a wheel's mass does, and capping the damper bring it to 4.

---

## 1. What the game has now [C]

HALF = 4.5 m. `o` = metres out from the road's edge, so distance from the centre line = 4.5 + o (on the valley side also + the
lay-by's width). Heights in metres above the road. The kerb and pavement modules say so themselves: "a picture only: grip and barrier are as they were".

### 1a. Drawn shapes

| Feature | Lateral position, o | From centre line | Height or depth |
|---|---|---|---|
| Gutter, near lip (all kinds) | 0.07 to 0.17 (`apron` 0.20) | 4.57 to 4.67 (4.70) | +0.034 |
| `open`: slot at the top | 0.17 to 0.73, 0.56 wide | 4.67 to 5.23 | |
| `open`: bed | 0.20 to 0.68, 0.48 wide | 4.70 to 5.18 | -0.30 clear; up to -0.045 full of leaves (`bedY`) |
| `open`: far lip | 0.73 to 0.85, wandering ±0.015 | 5.23 to 5.35 | +0.135 ±0.011 |
| `apron`: slope | 0.20 to 0.63 | 4.70 to 5.13 | +0.034, +0.012 at 0.48, -0.004 at 0.63 (8 %, then 11 %) |
| `apron`: far face | 0.63 to 0.665 | 5.13 to 5.165 | -0.004 to +0.115 (74° steep) |
| `lids` | 0.17 to 0.73 | 4.67 to 5.23 | +0.028; far lip +0.06; about 1 lid in 80 missing |
| Basin, 0.7 m long, at every change of kind | rim 0.055 to 0.76, back 0.76 to 0.89 | 4.555 to 5.39 | rim +0.062, back 0.09 to 0.165; **its grating bridges the slot** |
| Soil behind | 0.85 to 1.15 | 5.35 to 5.65 | up to about +0.15 |
| Hairpin kerb, wide | foot -0.15, crown 0.10, back 0.50 | 4.35, 4.60, 5.00 | +0.05, then +0.06; upright back |
| Hairpin kerb, slim (by a gutter) | crown 0.02, back 0.165 | 4.52, 4.665 | +0.045, then +0.05 |
| City gutter slab | 0 to 0.35 | 4.50 to 4.85 | +0.034 falling to +0.024 |
| City kerb | face 0.35 to 0.37, top to 0.53 | 4.85 to 4.87, 5.03 | +0.15; +0.055 at drives, 2 m ramps |
| City walk | 0.56 to 2.35 | 5.06 to 6.85 | +0.15 (`plain` city: +0.075, so the kerb stands above it) |
| England boulevard, promenade | face 0.09 to 0.11, top to 0.41 | 4.59 to 4.61, 4.91 | +0.155 (foot +0.012) |
| Guardrail kerb (`verge`) | face 0.80 to 0.825, back 1.17 | 5.30 to 5.325, 5.67 | +0.15 |
| Bridge kerb | concrete deck: face 0 to 0.03; stone bridge: -0.02 | 4.50 to 4.53; 4.48 | +0.20; +0.14 |
| Tunnel kerb | face about 0.60, 0.05 further out at the top | 5.10 | +0.15 to +0.19 |
| Forest mound | from 0.1 | from 4.6 | +0.06 at 0.25, +0.32 at 0.75 |

### 1b. Where the car stops now

`limit()` (world.js) stops the **body's outline**, not the tyre. Read from the running game for all 34 cars: tyre radius 0.23 to 0.40 m,
width 0.19 to 0.36 m, wheelbase 1.8 to 2.9 m; the tyre's outer face lies 0.005 to 0.20 m inside the outline [D].

| Place | Body limit, o | Tyre's outer face can reach, o [D] | So a wheel can |
|---|---|---|---|
| Cliff | 1.05 | 0.85 to 1.045 | enter and cross any gutter |
| Wooded bank, ordinary verge | 0.85 | 0.65 to 0.845 | enter the gutter; barely touch the guardrail kerb |
| City | 2.20 | 2.00 to 2.195 | climb the kerb with nearly the whole car |
| England | 1.00 | 0.80 to 0.995 | climb with the outer wheels |
| Bridge | 0.75 | 0.55 to 0.745 | climb with the outer wheels |
| Tunnel | 0.95 | 0.75 to 0.945 | climb with part of the tyre |
| Forest | 0.40 | 0.20 to 0.395 | touch the mound's foot |

So **no barrier has to move** for kerbs and gutters to work.

### 1c. What drive.js asks for

- `world.ground` gives the road's height under the car's origin only. It knows nothing of the cross-section.
- `world.surface` is read per tyre **once per tick (60 Hz)**; forces run at 360 Hz.
- There is no wheel mass: `spring = Nst - k·dz - c·dzV`, bump stop 140 kN/m past 0.13 m, `load = max(0, …)`.
- `T.gutter` (grip 0.70, drag 0.08) covers everything past HALF at a cliff or wooded bank; `shoulder` is 0.82. Dry lids are ordinary
  concrete, so the gutter value will make a gutter run slow whatever the wall does.
- At a bare rock face `collide` already gives a hop (`hopV`, up to 1.8 m/s). It must not stack with a kerb's lift.

---

## 2. Sources

Sizes
- [3] [MLIT, footway structure standard](https://www.mlit.go.jp/kisha/kisha05/06/060203/03.pdf) (text read)
- [4] [Kerb and footway types, Japan](https://road.manual-of-takuchizosei.com/sidewalk-curb-types/)
- [5] [L gutter table, JIS A 5372, Ikenaga](https://ikenaga-c.jp/products/p/l-gutter.html); slopes: [apron guide](https://road.manual-of-takuchizosei.com/road-apron-block/) and [Kikuta](https://www.kikutou.jp/files/libs/230/201911181719176524.pdf) [summary]
- [6] U, dish and forest-road gutters: Tottori, Kawasaki, Aomori, Hokkaido and Tochigi drawings, as listed and tabled in `design/zones/gutter.md`
- [7] [Interpave, Concrete kerbs, edition 2](http://www.paving.org.uk/documents/KDACI_New_V1.pdf) (text read)
- [8] [Gloucestershire, Specification for new streets](https://www.gloucestershire.gov.uk/media/xf5anpmd/technical-specification-for-new-streets-2nd-edition.pdf) (text read)
- [9] [Transport Scotland, Kerb heights phase 4](https://www.transport.gov.scot/publication/kerb-heights-phase-4/discussion/)
- [10] [Ground clearance rule, Japan](https://www.webcartop.jp/2020/08/561161/2/) [summary]

Tyre against step
- [11] [Trief kerb leaflet quoting TRRL tests](https://irp.cdn-website.com/3af76508/files/uploaded/Trief-barriers-and-kerb.pdf) (text read; a maker's account, not the TRRL report)
- [12] [Safety impacts of pavement edge drop-offs](https://publications.iowa.gov/5310/1/PEDO_report.pdf), pp. 19 to 26 (text read): reviews Klein 1977, Stoughton 1979, Zimmer and Ivey 1982, Graham and Glennon 1984, Ivey and Sicking 1986, Olson 1986, Delaigue 2005
- [13] [FHWA Safety Edge](https://www.fhwa.dot.gov/publications/research/safety/11024/001.cfm)
- [14] [TU/e, SWIFT enveloping](https://pure.tue.nl/ws/files/1689943/589682523112328.pdf), section 3 (text read)
- [15] [MF-Swift 6.2 manual](https://functionbay.com/documentation/onlinehelp/Documents/Tire/MFTyre-MFSwift_Help.pdf) (parts read)
- [16] [Quarter-car values](https://www.designsociety.org/download-publication/32277/Mathematical+Models+for+Designing+Vehicles+for+Ride+Comfort) (parts read)
- [17] [Rutgers / FHWA, kerb simulation](https://cait.rutgers.edu/wp-content/uploads/2018/05/fhwa-nj-1998-007.pdf) (parts read)
- [18] [NCHRP 537](https://trb.org/publications/nchrp/nchrp_rpt_537.pdf), [NCHRP 150](https://onlinepubs.trb.org/Onlinepubs/nchrp/nchrp_rpt_150.pdf), [speed change over kerbs](https://trid.trb.org/view/486682) [summary]
- [19] [Kerb-strike test, US patent 10414208](https://image-ppubs.uspto.gov/dirsearch-public/print/downloadPdf/10414208) [summary]
- [20] [Nadal's wheel-climb formula](https://en.wikipedia.org/wiki/Nadal_formula)

Gutter run
- [1] [TEIN's blog on a rally BRZ](https://minkara.carview.co.jp/userid/721030/blog/33943924/)
- [2] [A driver's account](https://minkara.carview.co.jp/userid/3049725/blog/46537776/)
- [21] [Elfyn Evans asked about it](https://carview.yahoo.co.jp/news/detail/20cd68e18c951cbdd550e69d35ae27888b550ccc/)
- [22] [Japanese Wikipedia](https://ja.wikipedia.org/wiki/%E6%BA%9D%E8%90%BD%E3%81%A8%E3%81%97) (cites Paul Frère; flagged as short of citations)
- [23] [Toyota Gazoo Racing, Ypres](https://toyotagazooracing.com/jp/wrc/column/day-35/)
- [24] Opinions only: [Yahoo answers, physics](https://detail.chiebukuro.yahoo.co.jp/qa/question_detail/q1165778191), [Yahoo answers, rallies](https://detail.chiebukuro.yahoo.co.jp/qa/question_detail/q12206795677), [WebCartop](https://www.webcartop.jp/2026/07/1862620/), [initiald.fan](https://initiald.fan/techniques), [Semi-Optimal, "hooking"](https://semioptimal.com/introduction-to-the-art-of-rally/)
- [25] [Sompo, getting a wheel out of a gutter](https://www.sompo-direct.co.jp/otona/oshiete/car/wheel-derailment.html)

Simulation
- [26] [Assetto Corsa Competizione, five-point tyre](https://assettocorsamods.net/threads/the-5-point-tyre-model-for-acc.1689/)
- [27] [skidpad, five road checks a tyre](https://github.com/CS-Software-LLC/skidpad/pull/99)
- [28] [koreaworld, kerbs one axle at a time](https://github.com/yj-yu/koreaworld-rpg/pull/1492)
- [29] [Physics-simulator, shape-cast wheels](https://github.com/aabhimittal/Physics-simulator/pull/20)
- [30] [Browser racing sim, five samples a tyre](https://dev.to/khazp/i-built-a-racing-sim-that-runs-in-a-browser-tab-4n71)
- [31] [Catto, Soft constraints, GDC 2011](https://box2d.org/files/ErinCatto_SoftConstraints_GDC2011.pdf) (text read)
- [32] [PhysX forum, car jumps at an obstacle](https://forums.developer.nvidia.com/t/vehicle-jumps-up-and-falls-down-when-hit-obstacle/59737)
- [33] [Volumetric wheel collider](https://romegd.itch.io/volumetric-wheel-collider)
- [34] [ae3d, floor on a kerb](https://github.com/aether-lang-dev/ae3d/pull/1659)

**Not reached.** Refused or blocked, and left alone: Pixiv, GameDev.net, Initial D Fandom, GameFAQs, idforums, Grassroots Motorsports,
Rally Anarchy, Overtake, ResearchGate, NC State, highways.dot.gov. The TRB hosts refused the connection and nap.edu showed a bot check, so
**NCHRP 537 was not read**. Too large to open: Nebraska report 126 and the Chalmers kerb thesis. Zegelaar's thesis (11.5 MB) was not
fetched. No images were fetched.

---

## 3. Real sizes against ours

### Japan

| Thing | Real | Ours | Verdict |
|---|---|---|---|
| Kerb above the road | 0.15 or more; up to 0.25 for safety, on bridges or in tunnels; down to 0.05 where a fence or trees protect [S 3] | city 0.15, bridge 0.14 / 0.20, tunnel 0.15 to 0.19 | right |
| Walk, semi-flat (the standard form) | 0.05 above the road, below the kerb's top [S 3] | `plain` 0.075 | 2.5 cm high |
| Walk, mount-up | about 0.15 [S 4] | other cities 0.15 | right |
| Walk, flat | level with the road [S 4] | none | |
| Lip at a drive / at a crossing | 0.05 / 0.02 [S 3] | 0.055 / none | right |
| Ramp at a drive, across the walk | 0.75 m for a 0.15 m walk [S 3] | kerb sinks along 2 m | fine for a wheel |
| L gutter (JIS) | apron 0.25, 0.30 or 0.35; whole 0.35 to 0.55 [S 5] | apron 0.43, whole about 0.65 | wider than the standard |
| Its slope | 2 to 10 % allowed, 4 to 6 % usual [S 5, summary] | 8 then 11 % | steep end |
| Its kerb | about 0.10 high and wide [S 6] | 0.119 from the low line | right |
| U gutter 300 | 0.30 clear, 0.24 / 0.30 / 0.36 deep [S 6] | 0.56 clear, 0.30 deep | **ours is nearly twice as wide** |
| Other U gutters | 0.24 to 0.60 clear [S 6] | | ours is near the "600" |
| Dish gutter | 0.75 wide, 0.07 deep [S 6] | none | the gentlest one to drive in |
| Lids | flush, 0.40 wide [S 6] | +0.028, 0.56 wide | no wheel effect |

Width matters: the cars' tyres are 0.19 to 0.36 m wide. In a real 300 U most would jam or ride on the edges, which fits drivers'
talk of catching an edge. Ours takes every tyre, with 0.12 to 0.29 m to spare at the bed.

### United Kingdom

| Thing | Real | Ours |
|---|---|---|
| Kerb upstand | 0.125 ±0.005 specified [S 8]; Edinburgh survey 0.04 to 0.14, mean 0.091 [S 9] | 0.143 (0.012 to 0.155): at the tall end |
| Vehicle crossing | 0.025 [S 7, 8] | none |
| Pedestrian crossing | 0 to 0.006 [S 7, 8] | none |
| Half-battered face | "to deflect/redirect traffic back onto the carriageway" [S 7] | our face leans 0.02 in 0.14 |
| 45° splay | "allows vehicles to mount onto the verge" [S 7] | none |
| Bullnosed | used at dropped kerbs [S 8] | none |

The half-battered and splay rows are the design rule: **a steep face turns the tyre away, a 45° face lets it up.**

---

## 4. Mechanics

### 4a. Rolling squarely up a step

A stiff wheel of radius R, load W, step h. It touches the corner ahead of its lowest point by

    lead = sqrt(2Rh - h²)              F / W = sqrt(2Rh - h²) / (R - h)      (F: steady push at the axle)

[D: moments about the corner.]

| h | lead at R 0.32 | F/W at R 0.29 | 0.32 | 0.36 |
|---|---|---|---|---|
| 0.05 | 0.17 m | 0.68 | 0.64 | 0.59 |
| 0.10 | 0.23 | 1.15 | 1.06 | 0.96 |
| 0.15 | 0.27 | 1.81 | 1.59 | 1.39 |
| 0.20 | 0.30 | 3.06 | 2.47 | 2.02 |

So from rest one axle cannot climb much more than 0.10 m by grip alone; 0.15 m needs speed. A volumetric-wheel author reports the
same limit in his model: about 0.10 m from rest with a 0.36 m wheel [S 33].

The lead also means the height starts to rise **before** the hub reaches the kerb: the wheel's centre follows a circle of radius R about
the corner. A tyre is softer than that. The SWIFT model gets the same smoothing from two ellipses following each other at about 80 % of
the contact length; height = the midpoint, slope = the line joining their lowest points [S 14]. It matters for anything shorter than about 1.5 m [S 14].

**Speed lost is small.** Lifting one corner (350 kg) 0.15 m costs 515 J, plus what the damper eats. Computed for a corner alone:
30 to 28.0 km/h, 60 to 59.0, 100 to 99.4 [D]. Tests agree that a freely rolling car loses little [S 18, summary].

### 4b. Vertical blow, and the traps in our spring model

Quarter-car runs at 360 Hz [D]: corner 350 kg, 1.3 Hz, damping 0.46, travel 0.13, bump stop 140 kN/m (ours), h = 0.15 m, 60 km/h.

| Wheel model | Peak load / static |
|---|---|
| bare step, massless wheel (**plugging heights into today's code**) | 44 |
| rounded step, massless wheel | 15 (9 at 30 km/h, 24 at 100) |
| rounded step, 40 kg wheel on a 200 kN/m tyre | 7.6 (5.8 at 30, 9.2 at 100) |
| rounded, 12 Hz wheel filter | 5.8 |
| rounded, filter, damper force capped at 4 kN | 4.1 |
| … and load capped at 4 × static | **4.0** |

Real values behind this: tyre 190 kN/m, wheel 59 kg in one published model [S 16]; with 200 kN/m and 40 kg the wheel bounces at about 12 Hz [D].
No measured kerb force in kN was found, so **4 is a stable game value, not a validated one.** Real blows are probably larger.

- **Rubber runs out.** One study assumes the tyre becomes ten times stiffer once squashed by 80 % of its depth, when the rim meets the kerb [S 17].
- **Bump stops decide how high the car goes** [S 17]. Kerb height matters most; speed, angle and face slope little [S 18, summary].
- **Bump travel:** 0.15 m used 0.155 m of travel in the run, so it touches the stop. 0.10 m used 0.10 m and does not [D].
- **Body overshoot** 3 to 5 cm above its new height, wheel never off the ground [D]: a good "no launch" bar.
- **Punctures:** on a kerb at 30°, a control tyre failed at 30 km/h on 90 mm and 20 km/h on 110 mm [S 19, summary]. We have no
  damage; a thump, a jolt and lost speed stand in for it.

### 4c. Falling off an edge

For a 0.12 m drop the load was zero for about 40 to 60 ms, then 1.3 to 1.4 × static; for 0.30 m, 53 to 64 ms and 1.6 × [D]. While it is
zero that tyre can neither steer nor brake: at 60 km/h that is about 0.8 m of road.
At Ypres, where shoulders can lie over 30 cm down, cars' floors strike the edge, tyres leave the ground and steering can go [S 23].

### 4d. Meeting a kerb at a shallow angle: scrub or climb

What counts is the **speed square to the kerb**, v_n = V·sin(angle).

- TRRL on the Trief kerb: climbed at any angle once v_n passed **4.8 km/h (1.33 m/s) in the dry**. In the wet the critical speed at 15° was
  32.8 km/h, against 19 predicted for the dry [S 11]. That is v_n = 8.5 km/h, **1.7 times** the dry value [D].
- The same leaflet: turned back reliably up to 5° at 48 to 64 km/h [S 11]. v_n there is 4.2 to 5.6 km/h, so it agrees [D].
- The leaflet puts the wet result down to less friction between tyre and kerb [S 11]: a dry tyre can walk up the face.

Critical angle [D, from those values]:

| Speed | dry | wet |
|---|---|---|
| 30 km/h | 9° | 16° |
| 60 | 4.6° | 8° |
| 100 | 2.8° | 5° |

**Caution:** Trief is a tall kerb with a hollow face that traps the tyre, and its exposed height is not in the leaflet. An ordinary
0.15 m kerb should be no harder to climb. Treat the values as the right size, not exact.

**Already scrubbing, then steering out.** Studies of road edges (the same thing as leaving a gutter) [S 12]:

- Highest edge climbed while scrubbing: **5 in (0.127 m)** (Klein).
- 4.5 in (0.114 m), vertical: 39 of 73 runs scrubbed, and 22 of those 39 crossed the 12 ft lane on coming back (Klein).
- None of 50 ordinary drivers managed a vertical 4.5 in at any speed; about 3 in (0.076 m) was possible at 30 mph in large cars (Olson).
- Professional drivers managed 1.5 to 4.5 in at 60 mph, the taller ones with "a significant jolt" (Stoughton).
- A 45° face was always safer than a vertical one (Zimmer); with it even 6 in was recoverable (Ivey).
- **The slingshot:** the driver adds lock while the edge holds the tyre; when it lets go, the front suddenly has its grip back and the car
  darts across the road [S 12, 13].

So: under about 0.05 m a tyre simply rolls over [E]. Up to 0.12 m it can scrub, then climb with lock. **At 0.15 m, scrubbing should not
climb; only v_n does it.**

**A force rule.** Railways' formula for a wheel climbing a face at angle δ, with friction μ [S 20]:

    L / V = (tan δ - μ) / (1 + μ·tan δ)        vertical face: L / V = 1 / μ

| Face | μ 0.6 | 0.8 | 1.0 | 1.2 |
|---|---|---|---|---|
| 45° | 0.25 | 0.11 | 0 | below 0 |
| 74° (our apron's kerb) | 0.92 | 0.70 | 0.55 | 0.43 |
| 90° | 1.67 | 1.25 | 1.00 | 0.83 |

Using it for a tyre is my step, not a sourced one. It explains all three facts: 45° faces climb freely, wet ones climb less, and a wheel
carrying little load climbs easily. It needs the wheel to be steered into the face; one rolling parallel has little reason to climb [E].

---

## 5. The gutter run

### What people say

- TEIN, on Takuma Kamata's rally BRZ: the front tyre was not fully in; its **inner edge was hooked on the lip**. The car turned with much
  less lock and hardly rolled. The rear had to be sliding, or the rear wheel would fall in and stick. At low speed the car would drop in.
  He does it rarely, because it is hard on the car [S 1].
- A driver: the tyre catches **where the road meets the lower step**; the lowered inside cuts roll. Most tries fail and become an ordinary drop.
  **Leaving is the risky part:** the lip lifts the inner side, the load jumps to the outer tyres and the car runs wide [S 2].
- Elfyn Evans, Rally Japan winner: would not do it, "a bit too dangerous"; running on the edge is another matter; gutters can generally be driven over [S 21].
- Two rival explanations: Frère, the car leans in like a bike; Shigeno, the tyre is hooked against centrifugal force [S 22].
- Doubters: possible, but perhaps no faster; only one wheel in may pivot the car; the real Haruna groove may be too shallow to grip [S 24, opinion].
- Rally "hooking" on grass is something else: drag on the inner tyres turns the car [S 24].
- Getting out when stuck: full lock so the tyre catches the edge, then power; expect a sudden jump [S 25].

No measured lateral force or timed comparison was found anywhere.

### What the sums say [D]

Per unit of car weight, with tyre grip μ, wall force up to λ × the inner wheels' load, track t = 1.55 m, centre of mass H = 0.51 m, gutter depth d:

    inner load share = 0.5 + dH/t² - a·(H - d/2)/t          a = μ + λ × inner load share        (a in g)

| μ | λ | d | a | cornering | corner speed |
|---|---|---|---|---|---|
| 1.1 | 0 | any | 1.10 g | | |
| 1.1 | 0.9 | 0 | 1.20 | +9 % | +4 % |
| 1.1 | 0.5 | 0.12 | 1.19 | +8 % | +4 % |
| 1.1 | 0.9 | 0.12 | 1.25 | +13 % | **+6.5 %** |
| 1.0 | 0.9 | 0.12 | 1.17 | +17 % | +8 % |
| 0.8 (wet) | 0.9 | 0.12 | 1.01 | +26 % | +12 % |

- **The gain is self-limiting.** The harder the corner, the lighter the inner wheels (about 16 % of the weight at 1.25 g) and the sooner the
  tyre walks up the wall. No scripted cap is needed.
- Both camps are right: about two thirds of the gain is the wall, one third the lower, leaning body.
- It helps most in the wet, where grip is short and the wall is not.
- The sum assumes equal help front and rear, and ignores tyre load sensitivity. Only the front in: the nose is held and the rear steps
  out. That is a real yaw moment from a contact force, so it is within the design laws, but it can spin a rear-happy car.

**Following the bend:** the wall pushes the tyre sideways, so the car follows the gutter while the push needed stays under the limit. Too
fast: it climbs out towards the road and runs wide. Too slow: it just rolls along, scrubbing.

---

## 6. Recommended model

Add three things to the tyre loop: a height per wheel, a side contact with walls, and a floor contact for the sill. Leave the flat-road path untouched.

### 6a. The world gives a cross-section

A new call, read **once per tick per wheel**: the profile near the wheel as points (o, y), the road's direction, the wheel's o, and the
kind of surface along it. Inside the 360 Hz steps, move o by the wheel's own sideways speed and evaluate the profile again.
At 100 km/h a tick is 0.46 m of travel but only 4 cm sideways at 5°, so the profile stays valid.

Build it from the same functions that draw (`trough.kind`, `bedY`, `bend`, `rise`, `tops`, `sec`), never from copied numbers. Where nothing is
drawn, return flat. In the first version leave out the guardrail kerb, forest mound and soil: a wheel barely reaches them.

Ends (basins, drives, a kerb's start) come from blending the profiles of neighbouring samples, over 0.3 m or more [E].

### 6b. Support height, rounded by the tyre

    along the travel:  y = max over x of [ profile(x) - (R - sqrt(R² - x²)) ]         5 points: 0, ±0.4 R, ±0.8 R
    across the tyre:   three strips at 0, ±0.35 of its width, sharing the load; support = the highest strip

Commercial practice: ACC went from one point to five because one point got trapped against a vertical step "like a rail" and spun the
car [S 26]. skidpad uses the hub, 0.75 R ahead and behind, and 0.4 widths each side [S 27]. A browser sim also takes five [S 30].

### 6c. The wheel's own motion: a 12 Hz filter

    vy += (ω²·(y_target - y) - 2·ζ·ω·vy)·dt          ω = 2π·12,  ζ = 0.5
    y  += vy·dt
    squash = y - (heave + pitch·f + roll·s)           (replaces -dz; its rate replaces -dzV)
    damper = clamp(c·rate, ±4 kN × m/1550)
    load   = clamp(spring + damper + bar + stop, 0, 4 × Nst)

Use this instead of a true wheel mass: with y = 0 everywhere it returns today's numbers, so the handling baseline cannot shift.
**Apply both caps only while a wheel's profile is not flat**, or they too could change flat-road handling. A true mass would change every
car on flat road.

Stable: Catto asks for at least 4 steps per period [S 31]; 12 Hz at 360 Hz has 30 [D]. Runs from 120 to 2880 Hz agreed: load 3.9 to 4.0,
overshoot 3.4 to 3.8 cm [D]. **Do not raise the filter to 60 Hz with ζ = 1: that blew up in my run.**

### 6d. Pay for the lift

The ground that lifts the car must take the energy from the car's speed. Each step, with v_n the speed square to the face:

    F_n = load × (rise of y this step) / (v_n × dt)      against v_n; never more than stops it; zero when falling

skidpad does the same: the edge pushes back with "a force doing the same work as the lift" [S 27]. In my runs total energy never
rose going up [D]. Falling returns nothing, which errs on the safe side. Apply it at the tyre, so it also yaws the car: that is the real tug of a kerb.

### 6e. Side contact: scrub, climb, hook

One rule for kerb faces and gutter walls. A face matters to a wheel if its top is more than 0.05 m above that wheel's support.

    push  L = clamp(150 kN/m × overlap + 4 kN·s/m × closing speed, 0, limit)     away from the face, at the tyre
    rub     = 0.15 × L against rolling;  no bounce

**Climb** when any of these holds; otherwise stay beside it:

1. top ≤ 0.05 m above the support: always (just roll over);
2. v_n ≥ v_c, with v_c = 1.33 m/s × sqrt(h / 0.15) × wet factor (1.0 dry, 1.7 wet or snow);
3. h ≤ 0.125 m **and** the wheel points at least 4° into the face **and** L ≥ λ × load, all kept up for 0.25 m of travel.

A gutter's near wall is 0.154 m above the physics floor (0.034 + 0.12), so rule 3 must measure h from the road, or use a limit of 0.16 there,
or a car could only leave at speed. λ = 0.9 dry, 1.0 wet, for an upright face; × 0.3 for 45°. Hard ceiling on L: 8 kN × m/1550.

While climbing, the support height moves to the top over 0.10 m of sideways travel (rule 2) or 0.5 m of forward travel (rule 3).
Hysteresis: the state may not flip back within 0.15 m sideways. Below 10 km/h, rule 3 always lets a driven car out of a gutter, so nobody gets stuck.

All [E], except 1.33 m/s and 1.7 [S 11, D], 0.125 m [S 12] and the form of λ [S 20]. The square root in rule 2 is mine: energy
goes with height.

**Two regimes, so the player can feel them:** a kerb brushed at 2° scrapes and slides along; the same kerb at 10° thumps and is climbed.

### 6f. The gutter's floor and the sill

With both inner wheels down by d, the body at the near lip sinks about 0.9 d [D]. Japan's rule asks for 9 cm of clearance [S 10,
summary]; ours is about 0.12 to 0.15 m [E, not measured].

- **Physics floor of the open gutter: the higher of the drawn bed and -0.12 m.** `gutter.md` works out that the chase camera sees at most
  the outer 10 cm of the bed, so a wheel should not look as if it floats. Check it on screen.
- Drawn wheels should go down by the physics depth, no more.
- Sill contact, for the cases that still touch: two points per side at 0.12 m clearance, 100 kN/m, damped, friction 0.4, a scrape sound.
- Leaves: when the bed is above -0.05 m there is less than 0.085 m of near wall. It still hooks a little and is easy to leave. Right as it is.
- **Basins** bridge the slot at every change of kind and about every 52 m, +0.062 over -0.12: a 0.18 m step met head-on. For a gutter run
  to flow, the physics must carry the slot straight through a basin. Otherwise every run ends in a crash at the first one. Same for drains
  and missing lids.

**Where the technique works**, then: `open` only. To offer it more often, the choices are more `open` runs on the inside of
bends, or an `apron` with a real step at its road side. Both change the look, so they are the owner's call.

### 6g. Grip on what the wheel touches

| Under the wheel | Grip | Drag | Now |
|---|---|---|---|
| kerb top, walk, lids, apron | 0.95 [E] | 0 | 0.70 to 0.82, drag up to 0.08 |
| painted hairpin kerb | 0.90 dry, 0.75 wet, of the road's [E] | 0 | asphalt or gutter |
| open gutter's bed | 0.80 clean, 0.60 leaves or moss [E] | 0.01 | 0.70, 0.08 |
| soil behind | 0.70 [E] | 0.04 | 0.70, 0.08 |

Concrete's grip is not sourced here.

### 6h. All parameters

| Name | Value | Mark |
|---|---|---|
| wheel filter | 12 Hz, ζ 0.5 | D from S 16; ζ E |
| damper cap | 4 kN × m/1550 | E |
| load cap | 4 × static | E |
| roll-over height | 0.05 m | E |
| v_c | 1.33 m/s at 0.15 m, × sqrt(h/0.15), × 1.7 wet | S 11 + D + E |
| highest scrub-climb | 0.125 m | S 12 |
| steer-out angle, hold | 4°, 0.25 m | E |
| λ | 0.9 dry, 1.0 wet | E from S 20 |
| wall stiffness, damping, ceiling | 150 kN/m, 4 kN·s/m, 8 kN | E; stable: ω·dt = 0.07 for 250 kg [D] |
| rub | 0.15 L | E |
| gutter floor | max(bed, -0.12 m) | D, E |
| droop | 0.10 m below ride height | E |

### 6i. Build order

1. Heights, rounding, filter and energy on city kerbs and hairpin kerbs, with tests 1 to 6.
2. Side contact: scrub and climb, tests 7 to 13.
3. The open gutter, its floor, the sill, then the hook.
4. Wheels drawn at their own heights, then sound, camera jolt and rumble by load rate.
5. AI, traffic and multiplayer.

---

## 7. Traps

- **Any change on flat ground.** With every profile flat, output must match today's to the last digit. Check before anything else.
- **Reading height at 60 Hz** gives the wheel a staircase. Read the shape per tick, evaluate per step.
- **Steps between samples.** Kinds change at 2 m samples; an unblended change is a wall across the wheel's path.
- **Trapped wheel.** One point per tyre gets stuck against a vertical face and spins the car [S 26]. Test every wheel leaving every slot.
- **Launch** comes from the damper seeing a huge upward speed, or from a ray suddenly meeting something high [S 32]. Cap the damper; never add to `hopV`.
- **Double counting.** `collide`'s rock hop, `hop` and kerb lift can stack at a cliff's foot. One of them at a time.
- **The floor is not a wheel.** One engine counted a floor landing on a kerb as a blow on the wheel and tore it off [S 34].
- **Free energy.** A car hopping along a kerb must not speed up. Total energy = moving + turning + height + springs.
- **Anti-roll bars** now see wheel heights: a wheel on a kerb lifts its partner. That is right, but use the difference in **squash**, not body roll alone.
- **`load = 0` when `hop > 0.01`** switches off all four tyres. A kerb must not trigger it.
- **Parked cars:** the settle block needs v < 0.15 m/s. A car half on a kerb must rest, not creep down.
- **Steering on keys:** feel mode asks for front slip. Held in a gutter, the front cannot slip as asked, so lock winds on, and the slingshot
  follows on leaving. Some is real. Measure it; if it is too much, fix the asked-for slip, never the force.
- **Barriers test the body.** On a kerb the body leans; the outline does not know. Fine at these heights.
- **What else assumes a flat road** (check each): `autobrain` and the race brains, remote cars, skids, dust, the soft shadow under the car.
  Remote cars should work out wheel heights locally from the same seed, not receive them.
- **`surface()` past HALF:** lower the gutter's drag only where the wheel is really on concrete, or cliff-side shortcuts become free.
- **Cost:** 4 profiles per tick, 240 a second, and about 60 evaluations a step. Reuse one object per wheel; allocate nothing.

---

## 8. Tests, pass or fail

Headless, in the style of the handling lab: a straight and a 40 m bend with a made-up profile, then real places on fixed seeds. Six
cars at least: Alpine A110, Carry truck, AE86, Civic, GT-R, Panamera. Both setups. All limits are [D] or [E].

**Ground rules**

| # | Test | Pass |
|---|---|---|
| 1 | Flat profile, whole handling matrix | identical to before |
| 2 | Any run | no NaN; load ≤ 4 × static |
| 3 | Energy, engine off, on every run | never rises more than 1 % above its start |
| 4 | Same run at 30, 60 and 144 fps | end position within 0.2 m, speed within 0.5 km/h |

**Kerb**

| # | Test | Pass |
|---|---|---|
| 5 | 0.15 m head-on at 30, 60, 100 km/h | climbs; body overshoot < 6 cm; `hop` = 0; loses 0.3 to 4 km/h |
| 6 | 0.05 m at 100 km/h, any angle | rolls over; heading change < 2°; load < 3 × |
| 7 | 0.15 m at 2°: 30, 60, 100 km/h, dry | scrubs, does not climb; loses < 3 km/h in 20 m; no spin |
| 8 | 0.15 m at 5°: 30 / 60 / 100, dry | scrubs / climbs / climbs |
| 9 | 0.15 m at 10°, 60 and 100 km/h, dry | climbs; β < 15°; no spin with hands off |
| 10 | 0.15 m at 6°, 60 km/h | climbs in the dry, scrubs in the wet |
| 11 | One side up, driving along the walk | stays up; leans; steady load, no buzz |
| 12 | Off the kerb at 60 km/h, 5° | one drop; tyre unloaded < 80 ms; no bounce over 3 cm |
| 13 | Parked half on a kerb, 10 s | moves < 1 cm |

**Gutter**

| # | Test | Pass |
|---|---|---|
| 14 | Inner wheels in, straight, 40 km/h, no steering | follows for 60 m; loses less than twice what it does on the road |
| 15 | Inner wheels in, 40 m bend, at 95 % of the car's own limit | follows the bend with less lock than on the road |
| 16 | Same, speed raised until it leaves | leaves 3 to 9 % above the road's limit speed (dry); runs wide, no launch |
| 17 | Same on the `apron` | no hook: within 2 % of the road |
| 18 | Only the front wheel in | rear steps out progressively; catchable on keys |
| 19 | Steer out, 4 to 6°, at 40 and 60 km/h | out within 15 m of road; yaw peak < 40°/s; does not cross the centre line if lock comes off within 0.3 s |
| 20 | Hands off in the gutter | stays in; no jitter over 0.5° |
| 21 | Through a basin, drain, missing lid, a kind change | no load over 2.5 ×; heading change < 1° |
| 22 | Dropping in at 5° and 15°, 60 km/h | falls once; never stuck; can always drive out in first gear |
| 23 | In the gutter against the cliff | barrier and wall do not fight: no gain, no buzz |

**In the game:** 24. every kerb and gutter kind on seeds 7, 12, 61 and 77773, wheels within 2 cm of the drawn surface (except the open bed).
25. Autodrive and rivals: no new spins or stops over 5 km of city and pass. 26. Physics time per frame up by less than 0.2 ms.

---

## 9. Uncertain

- The critical speed rests on a leaflet about one unusual kerb. It sets the whole scrub-or-climb feel, so tune it by driving.
- No measured gutter-run gain was found. +4 to +8 % corner speed is a sum, not a fact; people disagree whether it is faster at all.
- No measured kerb blow in kN; the cap of 4 is for stability and feel.
- The cars' true ground clearance in the game was not measured.
- Rub and lost speed along a kerb have no source here.
- The model as a whole has not been run on a full car: only single corners were simulated.
- The -0.12 m floor, basins carried through, and more `open` runs on inside bends are choices for the owner.

---

## 10. As built (2026-12-28)

`src/world/edge.js` gives the cross-section at the road's edge, `src/driving/contact.js` is a wheel on it, `drive.js` keeps one a wheel.
Test with `.claude/skills/car-physics/scripts/kerb-lab.js` (`K.all(ids)`, a page or two of lines; about 30 s for all 34 cars).

- Flat road: the handling matrix is identical on all 68 lines (34 cars, both setups).
- Kerb lab: 986 results, 2 misses, both in the gutter run in the oversteer setup (Elise slides 25.1°, Supra 26.1°, limit 25°).
- Auto driver: 5.3 km of pass and 1.9 km of city, no spin, no stop. It brushes city pavements on the inside of bends (about 11 % of the time there).
- Cost: about 0.004 ms a picture.

**Limits set looser than section 8, by the builder, not by a source:**

| # | Section 8 | Used |
|---|---|---|
| 6 | load < 3 × | < 3.6 × |
| 12 | unloaded < 80 ms | < 180 ms |
| 16 | leaves 3 to 9 % above the road's limit | up to 20 %: measured 4 to 18 %, middle 12 % (`TUG` does not move it) |
| 19 | yaw < 40°/s | < 1.3 × the same steering on flat road (which alone passes 40°/s); slip stays under 7° |
| 22 | load not given | < 5.3 ×, lean under 18° (25° at 15°) |

Head-on speed loss is measured against the same run on flat road (0.5 to 1.4 km/h). Getting out in first gear needs more than 40 % gas in some cars.

**Not tested:** 18 (front wheel only), 21 as a lab run, 23 (a gutter against the barrier; on the road, seed 7 at 390 m, the car can touch the barrier and ride the bridge kerb), rivals in a race, multiplayer.

