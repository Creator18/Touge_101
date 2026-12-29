# 140. Steering: hands, ratio, assistance, aligning torque, flex, feel

Research only, 2026-12-28. Tags: **[S#]** sourced, **[D]** derived, **[M]** measured on a headless copy of the game's physics (see 135; the project was not edited), **[E]** estimate.

## 1. What the game does now

| Thing | Now | Where |
|---|---|---|
| Steering lock | 0.6 rad (34°), all cars | drive.js:149 |
| Key held | asks for front slip: 0.13 rad in 0.3 s, winding on after 0.8 s to 0.24 | drive.js:156–160 |
| Wheels move, outward | 1.6 rad/s at the road wheels | drive.js:150 |
| Wheels move, inward and through centre | 3.5 rad/s | drive.js:166 |
| Wheels move, following a slide | 4 rad/s | drive.js:162 |
| Keys off | back to centre, 4/s, at most 1.5 rad/s, at any speed, even parked | drive.js:169–170 |
| Ackermann | half | drive.js:165 |
| Ratio, assistance, friction, aligning torque, trail, flex | none | |
| Wheel on screen | 1¼ turns at full lock for all cars: 13.1:1 | src/ui/steer.js |

Side force and slip per front tyre are already stored (`t.fyw`, `t.an`), so aligning torque costs almost nothing.

## 2. What real cars do

**Hands.** Emergency lane changes: first peak rate 700–900 deg/s at the wheel in two studies, 917 on average in a third, with 0.7–1.0 s before anything happens at all [S1]. NHTSA once saw 1819 deg/s for an instant, with stability control off [S2, search extract]. So 900 is a quick driver, 1300 a very good one [E].

What the game asks, through a 13:1 rack [D]:

| | Road wheels | Hands |
|---|---|---|
| Winding on | 1.6 rad/s | 1200 deg/s |
| Unwinding, crossing centre | 3.5 rad/s | **2600 deg/s** |
| Following a slide | 4 rad/s | **3000 deg/s** |

On the Carry's slow box (about 18:1 [E]) those are half as much again. The game catches slides with hands no one has.

**Ratio.** 996: 16.9:1, 2.98 turns, all versions [S3, forum]. S2000: 13.8–13.9:1, 2.4 turns [S4, forum]. GT-R: 15:1, 2.4 turns, 11.4 m circle [S5]. AE86, unassisted: 3.5 turns [S6, one owner]. Usual cars: 16:1 and 3 turns gives 34° of lock [S7]; one saloon lists 37° inner, 32° outer [S7]. The game's 34° is right.

**Aligning torque.** Side force × (tyre trail + caster trail). Tyre trail is greatest at zero slip and shrinks as slip grows [S8]. So the wheel's weight peaks and starts to fall *before* grip does [S9, S10]. That lightness is how a driver knows the front is about to go. Sizes from the research for 138: tyre trail 20–25 mm, caster trail 15–50 mm.

GT86 at 0.5 g [D]: front side force 3250 N × 45 mm = 146 N·m at the king-pins; ÷ 13 = 11 N·m at the hands. Assistance leaves 3–5 N·m [E]. An Elise has no assistance and little weight in front.

**Self-steer in a slide.** Let go in a drift and the wheel spins to where the car is travelling; drift cars run strong caster for it, and it is faster than arms [S11]. The game's owner has ruled this out: no countersteer when the key is off.

**Flex.** Rack mounts, column and arms give about 1° of front toe-out per g (138). It adds understeer when the *wheel* is fixed.

## 3. How simulators do it

- Full column model (inertia, friction, torsion bar, motor): needed for force-feedback wheels. Column resonance is 10–20 Hz [E], fine at 360 Hz, but no one here can feel it.
- Trail as a curve: tₚ = t₀ · max(0, 1 − |α| ÷ α_slide). From the brush model it falls to zero as the patch slides fully [S9]. One multiply per tyre.
- Keyboard: the wheel is a rate-limited follower of what the hands want. That is what the game has. It needs only true rates.

## 4. The gap, by how much it is felt

1. **No warning before the front lets go.** On keys the only channels are sound, the wheel on screen and the body. Aligning torque is the right thing to drive them.
2. **Hands two to three times too quick when unwinding.** Slides are caught by speed of arm, not by reading.
3. **All cars steer alike.** A 996 needs 30 % more wheel than an S2000.
4. **Keys-off centring ignores speed.** A parked car's wheels spring back. In life they stay.
5. Flex: hidden by slip steering (138). Leave out, or feed only the `direct` mode.

## 5. Recommended model

**A. Trail and rack force, for feel only.**
```
tp  = t0 * (load/nominal) * max(0, 1 - |x| / 1.6)     // x = slip / peak slip, already known
Mz  = Fy * (tp + tCaster)                              // per front tyre
s.rack   = sum(Mz) / ratio                             // N·m at the hands, before help
s.light  = 1 - (sum(Fy*tp) / (sum(Fy)*t0))             // 0 planted ... 1 gone
```
t0 25 mm, tCaster 20 mm [E, inside the ranges in 138]. `s.light` passes .6 at the grip peak. It goes to 146 (scrub sound), the HUD wheel (a tremble), and a pad's motor if one is ever added.

**B. Hands with a human speed.** One limit at the *steering wheel*, divided by the car's ratio:
```
hand     = 1100 deg/s winding on, 1400 unwinding
rate     = hand / ratio
```

**This must come after 135 and 139.** Runs that fail, of 38 [M]:

| Road-wheel rates out / in / follow | Today's car | With 135's tyre curve and 139's weights |
|---|---|---|
| 1.6 / 3.5 / 4 (now) | 1 | **0** |
| 1.6 / 2.0 / 2.0 (1200 / 1500 deg/s) | 8 | 1 (old A110) |
| 1.2 / 1.2 / 1.2 (900 deg/s) | 16 | 5 |

All but the '67 Mustang's are slides that could not be caught. So the fast hands were covering for tyres that let go too sharply and a body that turns too easily. Go to the middle row; not to the last. A keyboard player cannot begin early the way arms on a wheel can.

**C. Keys off:** rate = clamp(Mz-based, 0, now's), so: full return above about 20 km/h, none at rest. Stops at centre, never past.
`returnMax = 1.5 * clamp(v / 6, 0, 1)` is enough [E].

**D. Per car**

| Car | Ratio | Turns | Help | Basis |
|---|---|---|---|---|
| GT86, GR86 | 13:1 | 2.5 | electric | E |
| AE86 | 18:1 | 3.5 | none | S6, D |
| A110 (old) | 16:1 | 3 | none | E |
| RX-7 | 15:1 | 2.9 | oil | E |
| Elise | 16:1 | 2.8 | none | E |
| 996 | 16.9:1 | 3.0 | oil | S3 |
| GT-R | 15:1 | 2.4 | oil | S5 |
| Civic R, Evo | 12:1, 13:1 | 2.1, 2.1 | electric, oil | E |
| Carry | 18:1 | 3.5 | little | E |
| F599, 765LT, 488 GT3 | 12:1 | 2.1 | oil | E |
| Viper, C7 | 16:1, 14:1 | 2.5 | oil, electric | E |
| '67 Mustang | 20:1 | 4 | little | E |
| S2000 | 13.9:1 | 2.4 | electric | S4 |

Use the ratio for the HUD wheel and for B. Feed B a floor of 13 and a ceiling of 17, or the Mustang cannot be caught at all.

## 6. Traps

- **Do not add self-countersteer.** Real, but against the owner's law. If he ever wants it, it is one line (keys-off target = direction of travel) and should be his choice.
- `s.light` must not change steering or grip. Feel only.
- Slip steering already keeps a held key near the peak; `light` will sit near .6 in every hard corner. Make the sound and tremble start at .5 and grow, or it becomes a drone.
- The AI and auto drive go through the same steering. Slower hands need their look-ahead checked (racing-ai lab).
- Rate limits in 1/s must stay inside the 360 Hz step, not the frame.

## 7. Tests

| Test | Now | Pass |
|---|---|---|
| Hand speed in any lab run, max | about 3000 deg/s | ≤ 1500 |
| Handling lab after 135, 139 and B | – | 0 fails (A110 needs its own look) |
| Aligning torque peak comes at | – | 60–80 % of peak slip |
| `light` at .5 g, at peak grip, sliding | – | < .4, .55–.7, 1.0 |
| Wheel at 0 km/h with keys off, 2 s | centres | stays |
| Keys off at 60 km/h from 10° | .3 s | .25–.5 s |
| Keys off in a 20° slide | centre, no countersteer | same |
| HUD wheel at full lock, 996 / S2000 | 1.25 turns both | 1.5 / 1.2 |
| U-turn circle, GT-R, kerb to kerb | not measured | 11–12 m |

**Not found:** measured steering weights in N·m per g for any car here; Toyota's own ratio for the GT86; lock angles for the cars; the text of the NHTSA hand-speed report (site did not answer).

## Sources
- S1 https://arxiv.org/pdf/2105.09446 table 2 (Maeda 1977, Reid 1981, Soudbakhsh 2011)
- S2 DOT HS 809 875, Forkenbrock and Elsasser 2005 (search extract)
- S3 https://rennlist.com/forums/996-forum/24703-various-996-model-s-rack-ratio-and-lock-to-lock.html (forum, search extract)
- S4 https://www.s2ki.com/forums/s2000-under-hood-22/definition-steering-ratio-95255/ (forum, search extract)
- S5 https://cars-data.com/en/nissan/gt-r/2009/base--51707/specs (search extract)
- S6 https://carsstation.blogspot.com/2008/01/power-steering-is-for-little-girls.html (blog, search extract)
- S7 steering ratio and lock discussion, https://fsae.com/forums/archive/index.php/t-5808.html and others in the same search (forum, search extract)
- S8 https://en.wikipedia.org/wiki/Pneumatic_trail
- S9 US patents 10005455 and 12415521 on steering torque and friction (search extract)
- S10 https://f1technical.net/forum/viewtopic.php?p=177992 (forum, search extract)
- S11 https://www.hpacademy.com/courses/motorsport-wheel-alignment-fundamentals/wheel-alignment-terminology-castor (search extract)

## As built (28 Dec 2026)

- `RATIO` in specs.js gives each car its real steering ratio (default 14). Hands turn the rim at up to 1,200 deg/s going out and 1,500 coming back; the road wheels follow through the ratio.
- Countersteer runs at 4.6 rad/s at the road wheels: the tyres spin the wheel through open hands. At human hand speed 26 runs failed the owner's catch law; 4.4 and above pass.
- Swapping keys passes through centre at a real rate (it used to snap). With no key held the wheel only returns as fast as the car's speed drives it, and stays put at a standstill.
- `s.rack` (N·m) and `s.light` (0..1) are worked out for feel only; nothing in the car's motion reads them. The wheel on screen turns by the real ratio and trembles when the front goes light. Sound and shake come with 146.
- Engine drag fades out near idle, so a light pedal can creep.

Measured: 67 of 68 car and setup runs pass. **The miss: '67 Mustang, oversteer setup, `trailBrake`** (tighten 1.0). It does tighten against no braking (37 m against 74 m); the bar compares with the first turn-in moment. Bar not loosened. Kerb lab 33 of 986 miss (35 before). Garage parts on 5 cars pass. Wet and snow: same misses as before. Frame-rate spread .14 %.
Lightness is .15 at .5 g, .41 to .57 at peak grip (this sheet wanted .55 to .7), 1.0 sliding. Weight at .5 g: GT86 12.6, GT-R 16.4, 996 6.2, S2000 11.4, Carry 4.8 N·m; no measured figures to check these against. Turning circle: GT86 11.0, GT-R 12.0, 996 9.7, S2000 10.1, Carry 7.3 m.
Auto drive's traffic lab: 13 contacts against 10 before, one spin of 1.6 s in the RX-7 set; not shown to be noise.

**Not tested:** full races, multiplayer, split screen, driving by hand.
