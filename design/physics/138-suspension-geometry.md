# 138. Suspension geometry: roll centres, camber, toe, anti-dive, steering axis

Research only, 2026-12-28. Tags: **[S#]** sourced, **[D]** derived, **[M]** measured on an unedited headless copy of the game's physics (see 135), **[E]** estimate.
Public figures for real cars are thin here. Makers do not publish them. Most of the table in section 5 is [E], and it says so.

## 1. What the game does now

| Thing | Now | Where |
|---|---|---|
| Roll centres | 60 mm front, 110 mm rear, all cars, fixed to the body; scaled by `likeTrack` | drive.js:83, 270, 610 |
| Transfer through the links | at once, by last step's axle side force | drive.js:610, 778 |
| Camber, still | −1.0° / −0.6°, all cars | drive.js:86 |
| Camber in roll | geometry takes back 55 % / 65 % of body roll | drive.js:87, 617 |
| Camber in bump, dive, squat | none | |
| Toe: still, bump, roll, under force | none; rears always point dead ahead | drive.js:621 |
| Anti-dive, anti-squat | none: all pitch goes through the springs | drive.js:776 |
| Caster, king-pin angle, trail, scrub radius | none | |
| Jacking (links lifting the body) | none | |
| Live-axle effects | none | |

Measured [M]: roll 1.7–3.4 deg/g; dive in an ABS stop 2.1° ('67 Mustang) to 4.9° (488 GT3), so the race car dives most, because it has the grip and the same soft springs.

## 2. What real cars do

**Roll centres.** Where the links make the side force push the body directly. A lower one gives more roll and less jacking; a live axle's sits 3–4 times higher than an independent one's [S1]. One worked car: 96 mm front, 171 rear, CG at 663 [S2, forum]. Others quoted: a beam axle at 307 mm, an independent rear at 120 [S3, forum]. Honda cut the Civic's front height to half or less of the old car's to separate roll from side force [S4]. Jacking and transfer are really forces in the links, and should be worked from forces, not from a point that moves about [S5].

**Camber.** Good double wishbones recover 0.6–0.8° of camber per degree of roll [S6]. A strut recovers less: MATLAB's sample independent axle has 17 deg/m of bump camber [S7], which on a 1.55 m track is 0.23 per degree [D]. A live axle keeps both wheels upright to the road in roll: 1.0 [D].

**Toe.** The sample axle steers 11.5 deg/m in bump [S7] (a placeholder, high for a road car [E]). A 996 GT3 owner found the rear toeing out under heavy braking, enough to make the car snake with too little static toe-in [S8, forum]. A student model of a multi-link rear gave 0.16 deg/kN of toe-out from side force, and flagged it as causing oversteer [S9]. MATLAB's 0.5 deg/kN is a placeholder [S7].

**Anti-dive and anti-squat** = share of the pitch carried by the links. Front: tan(side-view angle) × front brake share × wheelbase ÷ CG height. Rear drive: tan(angle) × wheelbase ÷ CG height [S10]. Viper about 34 % front; "30 % is plenty" for a long car [S11, forum].

**Live axle under power.** The propshaft twists the axle: one rear wheel is pressed down, the other lifted, by drive force × tyre radius ÷ (final drive × track) each [S10, D]. '67 Mustang at 5000 N: 340 N, about 9 % of the wheel's load, on an open diff. That is why the old ones spin one wheel.

**Steering axis.** Caster over 5° on the GT86 set-ups [S12]; mechanical trail 15–50 mm; king-pin 7–15°; scrub radius −75 to +75 mm [S13].

**Alignment used on the GT86/GR86:** front −1.5 to −2.0°, rear −0.5 to −1.2°, front toe zero [S12] (tuners' advice; Toyota's sheet was not found).

**Roll per g.** A Chalmers steering study used 4 deg/g for a passenger car [S14]. C5 Corvette by owners' sums: 2.4 base, 1.7 Z51, 1.4 Z06 [S15]. Another view: 4–5 for big heavy sports cars [S16, forum]. The game's cars are at the firm end.

## 3. How simulators do it

- Assetto Corsa solves the real wishbone points, so all of this falls out; its docs warn that its physics rate is low for some linkages [S17].
- The other route is a **K&C table**: read toe and camber from curves against travel and force, as CarSim-type models and MATLAB's block do [S7]. At 360 Hz that is four multiplications per wheel.
- For 34 cars without hard points, the table is the only honest choice.

## 4. The gap, by feel

Note first: in feel steering a held key asks for *front slip*, not a wheel angle (drive.js:544–571). So front toe, front compliance and steering flex are corrected away by the "hands". **What a keyboard player feels is the rear axle and the body.**

1. **Rear toe under force.** Rear bushes that toe in with side force calm a car; toe-out on lift or braking gives lift-off tuck-in (old 911, A110). Now all rears are rigid.
2. **Dive and squat.** Without anti-dive every car nods the same way, and the aero balance moves with it.
3. **Live axle** (AE86, '67 Mustang, Carrys): axle twist, high rear roll centre, upright tyres, heavy axle.
4. **Camber by type:** strut cars lose front grip as they lean; wishbone cars do not.
5. **Jacking:** visible on the A110's rear swing axles only.

## 5. Recommended model

```
per wheel, x = bump travel (m), Fyw = side force (kN, + toward the car's centre), Fxw = long force (kN)
camber = static + kc·x·sgn                          with body roll left in (then camberGain is not needed)
toe    = static + bs·x + ct·Fyw + cx·Fxw            degrees, + = toe-in;  add to t.steer for all four
link   = Fyw·(hrc/(track/2)) + Fxw·tan(θ)           vertical force from wheel to body, equal and opposite on the wheel
θ: braking uses θb front and rear, drive uses θd on driven axles (inboard or outboard torque)
live axle: load ± (drive force · radius)/(finalDrive · track)
```

`kc` = gain ÷ (track/2) in degrees per metre: gain 0.55 on a 1.5 m track is about 42 deg/m [D].
Force terms go through a 15 ms lag [E], so toe cannot feed itself at 360 Hz.

| Rear / front type | Cars | hrc, mm | Camber gain | Roll or bump toe | Toe per kN side | Anti (brake / drive) |
|---|---|---|---|---|---|---|
| Front strut | GT86s, AE86, S30, Civic, Evo, Focus, Cayman, 996, Supra | 60 | 0.25 | −0.04° per ° roll (understeer) | −0.06 (out) | 20 % |
| Front wishbone | S2000, NSX, RX-7, Elise, Viper, C7, GT-R, R8, 488, 765LT, 4C, F599 | 50 | 0.65 | −0.03 | −0.04 | 30 % |
| Rear multi-link / wishbone | modern RWD, AWD, supercars | 95 | 0.65 | +0.03 (in) | +0.03 | 30 % / 25 % |
| Rear semi-trailing or strut | S30, Cayman, 996 (multi-link, soft) | 105 | 0.45 | +0.02 | −0.02 | 25 / 20 |
| Rear live axle | AE86, '67 Mustang, Carrys | 260 | 1.0 | +0.04 (0 for leaf Mustang) | 0 | 20 / 40 |
| Rear swing axle | A110 | 280, jacking on | 1.3 in bump | 0 | −0.03 | 10 / 10 |
| GT3 front / rear | 488, AMG, Jesko, Viper ACR | 40 / 60 | 0.7 | 0.01 | 0.01 | 40 / 40 |

All values [E], placed by [S1–S16]. Axle types are from general knowledge and must be checked per car (the C7's and Hoonicorn's especially) before the table is filled in.
Static camber: old cars 0 / 0; road −0.5 / −1.0; sports −1.0 / −1.5; GT3 −3.5 / −3.0 [E].
Static rear toe-in: 0.1–0.2° per wheel for road cars [E].

**Deriving:** one `susp: ['strut','multi']` pair per car in specs.js; everything else from the type.
**`barsFor`/`balanceAt` must use the car's own hrc**, or a live-axle car gets the wrong bars. The function already takes `rollCentre`.

**Expected size** [D], GT86 at 1 g, 2.2° roll, 2.9 kN a rear wheel: roll toe-in 0.07° + side-force toe-in 0.09° = 0.16° of rear steer, against about 6° of tyre slip. Small in a slide, but near 2 % of the turn-in: a steadier rear, not a different car. The A110's sign change gives it the opposite character.

## 6. Traps

- **Rear toe is steering that nobody asked for.** It must come only from travel and force. No speed or slip-angle term: that would be a hidden stability aid.
- Jacking with a large hrc multiplies side force into lift. With hop at 12 Hz it can ring: use the lagged force.
- Anti-dive passes brake force straight to the tyre; the load on the front rises at once. Good for the held-S test, but it re-tunes the 12 % foot.
- Do not double count: `camberGain` (share of roll) *or* `kc·x`.
- A GT86-like car with real 0.25 strut gain leans its outer front out of its best angle and gains understeer. The bar solver will answer by stiffening the rear; watch `held` on the oversteer setup.
- `likeTrack` shrinks roll centres on narrow cars. Decide in 139 whether that stays.

## 7. Tests

| Test | Now [M] | Pass |
|---|---|---|
| Roll gradient, 0.5 g | 1.7–3.4 deg/g, no order by type | GT3 < 1.2; supercar 1.3–2; sports 1.8–3; old cars 3.5–6 (needs 137's springs) |
| Dive in a 1 g stop | | GT3 < 0.8°; sports 1.2–2.2°; old 2.5–4° |
| Rear steer at 0.8 g | 0 | table value ±20 %, never over 0.5° |
| '67 Mustang, open diff, full throttle from rest | both rears alike | right rear spins first; speed gap > 20 % in 1 s |
| Anti-dive on/off | | dive changes, 100–0 distance within 1 m |
| `liftOff`, 996 and A110 | β 2.3–3.2° | rises by 1–6°, still < 25° |
| Handling matrix | 1 fail in 38 | no new fails |
| Straight at 200 km/h, hands off, 5 s | | < 0.3 m sideways |

## Not found

Hard points, K&C sheets, or roll-centre heights for any car in the list; Toyota's alignment sheet; tested anti-dive figures. An eng-tips thread is said to list roll steer for a Miata, 911 and Corvette, but that site refuses fetches. Best next source: a library copy of Milliken, or measuring drawings.

## Sources

- S1 https://www.theautopian.com/our-suspension-engineer-explains-why-this-one-suspension-design-parameter-has-such-a-huge-effect-on-ride-handling-and-body-roll
- Search extracts: S2 https://www.eng-tips.com/threads/typical-roll-and-pitch-centre-heights.290903 · S3 https://forums.autosport.com/topic/68377-roll-axis-and-cg-height · S5 https://saemobilus.sae.org/content/1999-01-0046 · S6 https://cloud.wikis.utexas.edu/wiki/display/RMD/Camber+Gain+Optimization+for+Double+Wishbone+Suspension+-+Parker+Randall · S8 https://rennlist.com/forums/996-gt2-gt3-forum/500379-rear-toe.html · S9 https://skill-lync.com/student-projects/adams-assignments-problem-5-compliance-11 · S10 https://help.altair.com/hwdesktop/hwx/topics/motionview/sdf_anti-lift_squat_and_acceleration_lift_squat_r.htm and https://www.formuladen.com/en/percent-anti-squat-formula/Formula-36440 · S11 https://www.eng-tips.com/viewthread.cfm?qid=89696 · S12 https://www.949racing.com/supermiata/tech-info/86-alignment-info/ and https://shop.battlegarage-rs.com/pages/brz-gr86-alignment-guide-best-specs-for-street-grip-track-and-drift · S13 steer-by-wire paper, https://taylorandfrancis.com/knowledge/Engineering_and_technology/Mechanical_engineering/Pneumatic_trail and hits beside it · S15 https://www.corvetteforum.com/forums/c5-tech/1365918-suspension-roll-and-pitch-angles.html · S16 https://eng-tips.com/threads/body-roll.97831 · S17 https://cup.acstuff.club/docs/csp/cars/suspension
- S4 https://global.honda/en/technical-review/PDF/029-1/29-1_10e.pdf
- S7 https://www.mathworks.com/help/vdynblks/ref/independentsuspensionkandc.html
- S14 https://publications.lib.chalmers.se/records/fulltext/230941/230941.pdf


## As built (28 Dec 2026)

- specs.js `AXLES` gives each car its real front and rear type (strut, wishbone, multi-link, solid axle, swing axle, race). Everything else follows from the type: section 5's table. drive.js works lean, toe and lifting from each wheel's own travel and side force, 15 ms late. No speed or slide term anywhere.
- Sources for the types: Suzuki's own site (Carry: struts, leaf-sprung solid axle) and The Autopian (early Mustang: wishbones, solid axle). The rest is general knowledge. **Not confirmed:** the Hoonicorn, the IDx and the A110 (searches found nothing or failed).
- **Solid axles** are twisted by the propshaft, and the body leans the other way. The painted-on engine lean (146) came down to match on the '67 Mustang, and off on the AE86.
- **Swing axles** (A110) lift the tail in a bend and tuck their wheels. You can see it: the wheels now lean on screen as their links make them.
- Grip refitted, as camber costs some: skidpad and 100-0 are back on the real figures (14 cars rechecked, within .5 m and .002 g).
- `window.__labSpec = { axles: undefined }` runs any lab on the old plain geometry.

| Test | Before | Now | Bar |
|---|---|---|---|
| 34 cars, both setups | 68 of 68 | 68 of 68 | no new fails |
| Kerb lab, 986 results | 33 miss | 31 miss (one test changed, below) | no worse |
| '67 Mustang, open diff, flat out from rest | rears alike | right rear 31 % faster at 1 s | > 20 % |
| Rear steer in a hard bend | 0 | .13 to .22 degrees in on multi-links, .03 to .06 out on the 996, Cayman, 4C, A110 | under .5 |
| A110's body in an 80 km/h bend | +2 mm | +26 mm | lifts |
| Dive in a stop, anti-dive off / on | | GT86 2.8 / 2.1 degrees; stops .8 m shorter (AE86 1.2 m) | within 1 m |
| Roll per g | | GT3 .9, supercars 2 to 2.6, sports 2.4 to 3.2, Mustang 3.5, **A110 2.3 and AE86 3.0 (too little)** | by type |
| Lift-off slide, oversteer setup | 996 7.9, A110 5.7 | **996 5.0 (calmer, not livelier)**, A110 6.1 | up 1 to 6 |
| Straight at 200, hands off, 5 s | 0 | 0; AE86 .16, Mustang .25, **Carrys .4 to .5 m** (faster than they can go) | < .3 m |
| Driving | | 60 fps, none over 33 ms | |

- **Kerb test 11 changed.** With two wheels on a kerb a car's wheels lean, and it now pulls gently to the low side, as real ones do. The test drove with no hands, and 36 of 68 runs missed, most by sliding off. It now holds the wheel: .4 degrees at the front wheels is the most it takes.
- Wet, snow and parts, against the plain geometry: about even. Better: open diff (Viper, SP3), two-way diff, GT86, GR86 and AE86. **Worse:** the Carry van turns up to 12 degrees in a stop on slicks or semi-slicks; the Jesko's fronts lock for .13 s on slicks; a few more supercars lose the rear under full power in snow.
- Auto drive in traffic: 84 paired runs, 26 contacts against 22 before; stuck in 12 against 13. The getting stuck was there already (list item 155).
- **Left out:** toe under braking (no figure found), front bush give felt through the keys (the steering corrects it away).
- **Not tried:** driving by hand, races, multiplayer.

**29 Dec 2026:** the share of squat the rear links carry went from .25 to .5 (.4 with the engine behind): see the end of sheet 137.
