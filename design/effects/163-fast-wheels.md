# 163. Fast wheels that look fast

Asked for by the owner, 2026-12-30: the frame rate cannot keep up with a fast wheel, and it looks weird. Built the same day.

## Why it happened
A picture shows only where the spokes are, not how they got there. Past half a spoke gap a frame the nearest spoke in the next picture is the one behind:
the wheel seems to slow, stop, or turn back ([explained here](https://en.wikipedia.org/wiki/Wagon-wheel_effect)). Worked out for 60 frames a second and a 0.32 m wheel: five spokes from 43 km/h, ten from 22 km/h.

## What others do
- Swap to a blurred rim, or a blurred texture, at set speeds: [Assetto Corsa](https://www.overtake.gg/threads/ac-modding-questions-thread.129295/page-89), [rFactor](https://www.overtake.gg/threads/better-wheel-blur-through-bumpmapping.11421/), [MotoGP 2](https://shawnhargreaves.com/detail_blur/detail_blur.html). Needs a second picture for each rim: we have 43 cars and garage rims.
- Smear the wheel round its own axle in a shader, by many samples: [Unreal](https://dev.epicgames.com/documentation/en-us/unreal-engine/using-radial-motion-blur-in-unreal-engine).
- Cel animation draws motion lines along the direction of the blur ([Wikipedia](https://wikipedia.com/wiki/Motion_blur)).
- One useful photo (a spinning flywheel): spokes stretch to arcs, the rim's edge and the hub stay sharp. Commons gave no good car photos, and no source was found on how driving manga draws wheels. Pages above were read as search extracts.

## As built (`src/effects/wheelspin.js`)
- **Plain motion blur** (the owner's choice, the same day; a first version with flat tones and ink arcs was taken out).
- Each wheel's face is read once off the model by angle and radius (so garage rims and colours work), then averaged smoothly over the arc it sweeps in one picture. The hub and the rim's edge stay sharp by themselves.
- It comes in past a fifth of a spoke gap a frame and grows with speed to 0.82 of a gap: a whole gap would cancel the spokes out and leave a disc that seems to stand still.
- The drawn angle moves 0.28 of a gap a frame at most. Locked wheels show their plain spokes at once; spun-up wheels smear with the car standing.
- Every car on the road: yours, traffic, rivals. Online cars' wheels now count whole turns between messages. The physics is untouched.

## Checked
- All 43 cars, 5–300 km/h, forwards and back, at 30, 60 and 144 frames a second (3,354 runs): largest step 0.28 of a gap, no frame backwards.
- Cost: under 0.1 ms a frame for 6 cars. Reading a wheel takes about 10 ms, once, one wheel a frame.
- On screen: driving, braking, tyres spinning at a stand.
- Not checked: online with a second player, a race, split screen, night. Behind the smear a coloured brake caliper is hidden.

Test sheet: `.claude/skills/tyre-trails/scripts/wheel-lab.js`. Knobs: `SPIN`.
