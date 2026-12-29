# 157. Turning round after a crash (auto drive)

Research, causes and build, 2026-12-29. All figures come from headless runs of the real car physics. "Extract" means I saw the source only as a search extract.

## What was wrong

Auto drive had no idea of facing the wrong way. It only knew "stuck": slow for 3 s, back out for 3.5 s, then try again. Measured, 9 starts per angle:

| Facing | Middle time to drive off our way | Time against a barrier |
|---|---|---|
| Backwards (180°) | 12.5 s | 22.6 s in all |
| 135° | 12.2 s | 21 s |
| Across the road (90°) | 4 s | – |
| Driving the wrong way at 60 km/h | 18.2 s | 27.6 s |

- It steered for its line at once, on full power, and met the barrier nose first.
- It then pushed for 3 s before it gave up, and backed out with little steering, so little was gained each time.
- It never looked at how much room there was, or at cars about to pass.

## What drivers do

- **Turn in the road (three-point turn):** full lock, walking pace, stop short of the edge, change lock, repeat [NZTA, PassMeFast, extracts]. More than three moves is fine on a narrow road.
- **Look first:** wait until nothing is coming before crossing the road [NZTA, Driver61, extracts].
- **Lock while barely rolling**, so the short move turns the car as much as it can [JAF, extracts].
- **J-turn** (spin it round from reverse) needs speed and width [Wikipedia, extract]. Our road is 9 m between barriers: left out.
- **Racing:** after a spin, hold the brakes, wait for a gap, then rejoin [Driver61, extract].

## How machines do it

- The shortest path for a car that can reverse is made of full-lock arcs and straights [Reeds and Shepp, extract]. In a narrow corridor it becomes many short full-lock moves [Budapest paper, extract].
- TORCS robots use "stuck, so reverse with opposite lock" [tutorial, extract]. That is what we had.

So: plan full-lock arcs inside the barriers, drive one, stop, and plan again from where the car really is.

## As built: `src/driving/turnround.js`

1. **Starts** when the nose is more than 66° off the road and the car is under 4.5 m/s. Still rolling backwards or the wrong way: brakes first.
2. **Plans** up to 5 full-lock moves, forward and back, and takes the quickest that ends within 29° of our way. It keeps 0.3 m from the barriers (including tunnels and bridges) and 0.45 m from stopped cars.
3. **Looks:** waits, at most 6 s, for a car about to pass before the first sweep.
4. **Drives** one move: wheel over first, up to 15 km/h, brakes to stop short. Then plans again.
5. **If no full way round can be seen,** it makes the longest move there is and looks again. After 25 s it leaves it to the old way out.

Pedals and wheel only. The planner takes over again once the car faces our way.

Also changed:
- The old backing out turned the nose into the far barrier and jammed there. It now turns only as far as the room beside it allows.
- Traffic sees a car standing across the road as wide, and stops for it.
- Auto drive creeps past a stopped car once it is far enough across, where it used to hold.

## Measured

| Case | Starts | Before | Now |
|---|---|---|---|
| Facing backwards | 9 | 12.5 s, wall 22.6 s | 7.8 s, wall 0 |
| 135° | 9 | 12.2 s, wall 21 s | 6.5 s, wall 0 |
| 90° | 9 | 4 s | 3.4 s, wall 0 |
| Driving the wrong way at 60 km/h | 6 | 18.2 s, wall 27.6 s | 8.6 s, wall 2.7 s |
| Sliding backwards at 70 km/h | 9 | – | 3.2 s |
| Sliding sideways at 70 km/h | 6 | – | 8.1 s |
| Wreck beside it | 9 | – | 10 s, worst 19.7 s |
| Two wrecks | 6 | – | 9.5 s |
| Cars coming both ways | 9 | – | 13.3 s (it waits) |
| Nine cars, Carry truck to 765LT | 36 | – | 5 to 12 s |
| Two other roads | 24 | – | about 7 s |

**No start failed, and no other car was touched.** Times are middle values.

Ordinary traffic, 132 runs, before and after: medium 98 km/h, 13 contacts both times, back-outs 10 to 6. High 81 km/h, 36 contacts both times, back-outs 15 to 14. The scripted scenes had no contacts except one in `tow`, which was there before.

## Limits

- Only stopped cars and barriers count as things to steer round. A car that moves in halfway is met by traffic's own braking.
- The race rivals (`race/brain-a.js`) do not have this yet.
- Turning on snow or ice was not measured.

## Tests

`.claude/skills/racing-ai/scripts/turn-lab.js`: `await one({ yaw, lat, from, carId, agents, roll, slide, road })`, or the whole sweep with `default()`.

## Sources (extracts only)

[NZTA three-point turn](https://nzta.govt.nz/driver-licences/getting-a-licence/take-your-test/practical-tests/driving-skills-syllabus/18-three-point-turn) · [PassMeFast turn in the road](https://www.passmefast.co.uk/resources/learning-to-drive/manoeuvre-and-skill-guides/turn-in-the-road-manoeuvre-guide) · [J-turn](https://en.wikipedia.org/wiki/J-turn) · [Driver61 rejoining](https://driver61.com/sim-racing/how-to-rejoin-the-race-track-after-spinning-crashing-or-running-wide/) · [Reeds–Shepp](https://msp.org/pjm/1990/145-2/p06.xhtml) · [2023 planning paper](https://arxiv.org/pdf/2306.01301) · [narrow corridors, Budapest](https://pp.bme.hu/eecs/article/download/2099/6224) · [TORCS stuck tutorial](https://godidier.github.io/drafts/torcs-ai-tuto-05.html) · [JAF on short moves](https://jafmate.jp/safety/drivelesson_20261009.html) · [JAF steering](https://jafmate.jp/safety/drivelesson_20251010.html)
