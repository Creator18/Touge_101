# 145. Leaving the ground and rolling over

Research only, 2026-12-28. Tags: **[S#]** sourced, **[D]** derived, **[M]** measured on a headless copy of the game's physics (see 135; the project was not edited), **[E]** estimate.
Read with 129 (crests), 134 (hits) and 137 (wheel masses). It needs 139 (true centres of gravity) first.

## 1. What the game does now

| Thing | Now | Where |
|---|---|---|
| Whole car off the ground | one number, `hop`; only from riding up rock, at most 1.8 m/s (16 cm) | drive.js:362, 792–796, 983 |
| In the air | all four loads zero at once | drive.js:611 |
| Landing | 60 % of the fall speed goes into the springs | drive.js:795 |
| Crests | lighten the car by v² × curve, on the springs | drive.js:775 |
| One wheel off | its load is zero, but its spring still **pulls the body down** | drive.js:603–611, 779–783 |
| Roll | small-angle; gravity never helps it over | drive.js:777 |
| Two wheels, side, roof | impossible | |

The pull is a plain fault. Over a 60 m crest at 90 km/h the GT86 rises 21 cm. Without the pull it rises 68 cm and flies for 0.72 s, not 0.46 [M].

Today's roads have no crest under 1100 m radius (129), so nothing flies yet. 129 asks for sharper ones.

## 2. What real cars do

**Taking off.** All four wheels go light together when v² ÷ R reaches g [D]:

| Crest radius, m | 30 | 50 | 80 | 120 | 200 |
|---|---|---|---|---|---|
| Speed, km/h | 62 | 80 | 101 | 124 | 159 |

**In the air the nose drops.** The front leaves first; until the rear follows, gravity turns the car about its back wheels. Then the turning stays constant until it lands. One filmed jump: 14 m/s off a 32 % hill, rear on the ground 0.2 s longer, 37 deg/s nose-down [S1]. Lifting or braking on the crest makes it worse; steady throttle keeps the nose up [S2, S3]. Spinning the wheels faster lifts the nose a little: about 9 deg/s for four 13 kg wheels taken to 140 mph [S1].

**Time and landing** [D]: a 20 cm rise takes 0.40 s and lands at 2.0 m/s; 50 cm, 0.64 s and 3.1 m/s. Road-car travel (8–10 cm) is used up at about 1.5–2 m/s; beyond that the bump stops take it.

**Going over.** Side grip needed is T ÷ 2H: over 1 g for passenger cars, 0.8–1.2 for light trucks [S4]. Tyres alone rarely reach it. 71 % of single-car rollovers start with a sideways slide that catches a kerb or soft ground [S4]. Slopes steeper than 1 in 3 tip most vehicles [S4].

Slowest sideways speed that rolls a rigid car over a kerb: v = √(2 g I (R−H) ÷ (m H²)), I = roll inertia about the trip line, R = √(H² + T²/4) [D, the standard energy sum; cf. S5]:

| | T ÷ 2H | Balance angle | Trip speed, rigid |
|---|---|---|---|
| Carry van | 1.07 | 47° | 15 km/h |
| Carry truck | 1.18 | 50° | 16 |
| '67 Mustang | 1.39 | 54° | 21 |
| 996, Elise | 1.53 | 57° | 23 |
| GT86, GT-R | 1.6–1.7 | 58–59° | 25 |
| 488 GT3 | 2.1 | 65° | 34 |

**Once rolling** the car slows at 0.23 g on concrete, 0.56 on dirt [S6]; roll rates about 180 deg/s at the threshold [S7], more later.

## 3. How simulators do it

Full simulators keep a free 3D body and cast a ray or a patch per wheel [S8]. That means rewriting the game's planar step, its camera, collisions, AI and network messages.

The present model is written relative to the road, and gravity is inside the springs' rest loads. So **a spring that cannot pull is all that flight needs**: when all four go to zero the body falls at exactly g. The same holds for tipping, with one term added.

## 4. The gap, by how much it is felt

1. **No wheel ever truly leaves the road.** Crests and kerbs glue the car down.
2. **No fear of rolling** in the tall cars. Sideways into a kerb in a Carry van should be a mistake.
3. Nose-drop and landing thud: strong moments, few places.
4. Roof and wreck: rare; costs most.

## 5. Recommended model

**Step 1 (do it; three lines).**
```
t.spring = max(0, t.spring)               // after damper, bar and bump stop
delete hop; rock gives heaveV instead      // heave is the height; draw it
Mr += t.spring * (cg + max(0,heave)) * sin(roll)     // gravity helps it over
```
Tried [M], with 139's weights:

| | Result |
|---|---|
| Handling lab, 38 runs | **0 fails** |
| 60 m crest at 90 km/h, GT86 / 488 | air .72 / .71 s, landing 2.5 / 2.7 × weight |
| 40 m crest at 60 km/h | air .24 s, 1.8 × |
| 1100 m crest at 90 | none, 1.09 × |
| Slide into a kerb (12 cm), goes over at: Carry truck / van | 20 / 23 km/h |
| '67 Mustang / GT-R | 40 / 47 |
| GT86, 488 GT3 | not below 50 |

The order is right, and the tall cars match the sums above within 8 km/h. The low ones are too safe, as the springs and stops take part of the blow. Nobody scripted any of it.

**Step 2, the nose drop.** `tan` of the road's angle under each axle (129's per-wheel heights) gives it free. With one curve for the whole car it is only 0.5°.

**Step 3, landing.** Bump stops with loss: force × (1 + 0.25 × closing speed), and full damping in rebound. Body touches the road when an end's gap is gone: 90 kN/m, friction .4, sparks and scrape sound (146) [E].

**Step 4, how far over. The owner's choice:**
- **A. Never past 45°.** At 40° a growing push brings it back. Frightening, never lost. That push is a small lie, so it bends the simulator law. It suits a game with no damage.
- **B. It can go over.** Roll angle runs free; the section of the body (sills, roof edges, from the model's box) becomes six contact points with friction .4–.5. It slides to rest; after 2 s, fade and set it back on the road, engine running. One angle more, still planar otherwise. True to the laws.
- **C. Full 3D body.** Not worth it.

I would take B for the drive modes and A for races if a roll there feels unfair.

**Per type:** Carry and Mustang: watch at every kerb. GT and sports cars: only in a ditch or down a bank (130's ground: slope over 1 in 3). GT3: practically never.

## 6. Traps

- Do step 1 *after* 139. With today's low centres nothing tips.
- Everything reading `s.hop` must read `heave` instead: poseOnGround, sound, shadows, remote cars.
- In flight the tyres still have speed: revs rise with throttle. `s.wheelSpeeds` leaps; keep traction control and skid marks off when load is zero.
- Steering in feel mode asks for slip at wheels with no load. Hold the last angle in the air.
- `bumpStop` 140 000 N/m at 360 Hz with the real wheel masses: ω·dt = .15 on 950 kg a corner. Safe.
- Balanced set-ups that carry a wheel (488) will now roll a little more. Lab passes.
- The network sends a planar pose. Add roll and height, or a rolled car looks fine to everyone else.
- AI must have a "wait to be set back" state.

## 7. Tests

| Test | Now | Pass |
|---|---|---|
| Lab, both setups | 1 fail | 0 |
| Fall in flight | – | 9.81 ± .05 |
| Take-off speed over a 50 m crest | none true | 78–84 km/h |
| Air time, 60 m crest, 90 km/h | .46 s | .65–.80 |
| Nose-down turning after a lip | none | 10–40 deg/s |
| Load never below zero, body never pulled down | fails | passes |
| Drop from 30 cm, GT86: swings after | – | under 2 |
| Carry van, sideways into a 12 cm kerb: over at | never | 15–25 km/h |
| GT86 same | never | 30–60 km/h |
| Full lock at 60 km/h on dry, every car | stays down | stays down |
| Over energy: height never grows by itself, 60 s | – | true |

**Not found:** measured landing loads or air pitch for the cars here; tilt-table figures for kei vans; NAP's book page refused (its figures used only from search extracts).

## Sources
- S1 https://theautopian.com/im-a-scientist-and-im-going-to-break-down-the-physics-of-that-crazy-tesla-jump
- S2 https://www.thedrive.com/news/27727/heres-how-to-actually-jump-a-car
- S3 https://www.redbull.com/int-en/how-to-jump-a-rally-car-by-kalle-rovanpera (search extract)
- S4 https://en.wikipedia.org/wiki/Vehicle_rollover
- S5 "Analysis of Simple Rollover Metrics", SAE 950306, and nap.nationalacademies.org/read/10308 (search extract)
- S6 SAE 2016-01-1517 (abstract, search extract)
- S7 CPSC report on off-road vehicle tests (search extract)
- S8 https://docs.nvidia.com/gameworks/content/gameworkslibrary/physx/guide/Manual/Vehicles.html (search extract)

## As built (2026-12-28)

**Choice B: a car can go right over**, in every mode, races too. (The owner confirmed it, 2026-12-28.) No rule tips it: only weight, springs, tyres and what it hits.

- `drive.js`: the springs can only push (item 137), so a car leaves the ground by itself over a sharp crest. A leaning car's own weight helps it over.
- With one side off the road and more than 17 deg over the ground's own lean, `tumble()` takes over: one stiff piece turning about its length, touching at tyres, sills, sides and roof edges (`hull`, from the model's own size). Back on its wheels, the springs take it again. After 2 s lying still it is set upright where it lies, behind a short black fade (`#blackout`, `state.over`, `state.righted`).
- `contact.js`: a wheel sliding square into a kerb no longer climbs it; the rim takes the blow (`RIM`). Rolling into a kerb is as before.
- `points.js`: more than 29 deg over ends the scoring run.

| Measured | Result |
|---|---|
| Handling matrix | 68 of 68 pass |
| Slides square into a 12 cm kerb, first goes over at | kei vans 20 km/h, A110, AE86, S30 25, most sports cars 30-40, supercars 30-50, SP3, Jesko and GT3s never |
| Weaving at full lock at 60 and 100 km/h, all cars | none goes over; kei vans, Evo and Focus lift one side for .07-.43 s |
| Crest of 60 m at 90 km/h, GT86 | .92 s in the air (sheet .65-.80), lands at 4 x, the tyre's limit; settles slowly |
| Crest of 50 m, GT86 | .27 s at 75 km/h, .92 s at 84 |
| Crest of 1100 m (today's sharpest) | wheels stay down |
| AI traffic lab | 11 contacts, no rolls seen |

**Kerb lab: 986 results, 23 lines miss** (the kinds listed in sheet 137). Limits widened again: dropping into an open gutter, lean 50 deg at 5 deg and 80 at 15, and it must never need setting upright: kei vans lean 34-46 deg, the A110 up to 74, and drive on. The truck there touches 8 x load for a moment (limit 5.3).

**Known gaps**
- Over about 50-60 km/h a low car breaks through a kerb sideways instead of tripping: the blow is capped.
- The nose does not drop over a crest: the road has one curve for the whole car (129 is to give each axle its own).
- Landing sound, sparks and scraping are for 146 (`state.scrape`, `state.hop` are ready).
- Banks and ditches steeper than 1 in 3 do not tip a car yet (130).
- Not tested: a race, multiplayer (it already sends height and full tilt), split screen, a real drive over kerbs by hand.
