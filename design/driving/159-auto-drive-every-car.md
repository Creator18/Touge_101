# 159. Auto drive in every car, with every parts combination

**Done, 30 December 2026** (as built below). Measured first, 30 December 2026 (`traffic-lab.js`, now with `parts`): one stretch (`from: 3000`), 60 s, slow traffic ahead, 43 cars a row.

| Build and road | km/h | contacts | barrier s | spinning s | backed out | drifts lost |
|---|---|---|---|---|---|---|
| stock, dry (open road and slow traffic, 86 runs) | – | 0 | – | 7 | 0 | – |
| strongest engine, two-way diff, slicks, race brakes, stripped, short gears, dry | 141 | 0 | 19 | 0.5 | 0 | 25 |
| strongest engine on stock tyres, dry | 135 | 0 | 27 | 3.6 | 0 | 25 |
| two-way diff, short gears, dry | 129 | 0 | 29 | 4 | 1 (Cayman) | 22 |
| stock, rain | 99 | 0 | 27 | 5.7 | 0 | 22 |
| strongest engine, semi-slicks, two-way, stripped, rain | 96 | 0 | 45 | **21** | 0 | 47 |
| stock, snow on winter tyres | 99 | 0 | 60 | 2.8 | 0 | 35 |
| strongest engine, two-way, snow on winter tyres | 99 | 0 | 52 | 9.8 | 0 | 44 |

**What it says:** it never hits anyone, whatever the build. Strong cars spin in the rain (4C 3.1 s, Evo 2.5, Hoonicorn 2.1, SLS 2.0), and barriers
are brushed more in snow and in the 765LT and One:1 in the wet.

## Research

Read as search extracts, not in full: Stanford's racing controllers ([Gerdes' lab, thesis](https://ddl.stanford.edu/publications/thesis/autonomous-vehicle-control-limits-handling),
[path tracking at the friction limit](https://ddl.stanford.edu/publications/conference-proceeding/path-tracking-autonomous-vehicles-limit-friction)): pedals come from the friction circle and the load on each axle first,
and slip feedback only corrects them. [A TORCS tutorial](https://godidier.github.io/torcs-ai-tuto-04.html): judge wheelspin on the wheels that are driven. Advice for driving in the wet: smooth pedals, and slow down for standing water.

## What was wrong (from traces)

1. **Brakes locked and stayed locked.** SLS in the rain: all four wheels stopped for over 1 s, brake 0.6-1.0.
2. **Wheelspin was "rear faster than front".** An Evo spinning all four showed none: full throttle at 45 % slip. A front-driver the same.
3. **The rev-match used the GT86's gears** for every car: with others it kept asking for a gear the box refused, throttle at 0.4 while braking in a slide.
4. **The drift pilot saw 3 s ahead.** Strong cars, and any car in the rain, need two or three times that to brake: they arrived 80 km/h too fast.
5. **No speed limit for water.** 180-217 km/h in a storm, tyres floating: no pedal helps there.
6. **A second handbrake pull** late in a bend, held 0.4 s even though the car was already turning fast: the dry spins.
7. In traffic: a car passed on the inside of a fast bend was brushed (the car runs 0.5 m wide at the limit); a plan shut right ahead had no side limits and wandered into the other lane; two cars waiting for each other backed up 7 m for ever.

## As built

- `drive.js` **`limits()`**: the throttle and brake this car's tyres can take now, from its torque in this gear, its brakes, the load on each axle, the road's grip and what the bend uses; and each axle's slip, weighed by load (an unloaded inside wheel may lock). `rpmIn(gear)`: its own gears. `floatsAt()`: the speed its tyres float at.
- `feet.js` (new): the AI's feet. Never more pedal than `limits()`; eases off when an axle goes. In a bend it keeps half the brake; with a car in the way, all of it. In a drift: at most 1.3 x the throttle that spins the driven tyres. The race rival has the same feet.
- `autodrive.js` `createWaterWatch`: in bends pools count, on straights only the film between them. Backing out again at the same place goes further each time.
- `driftpilot.js`: `farSee`, `hbYaw`, `again`. `autobrain.js` `TRAFFIC`: `runM`, `tuck`, `oncM` 0.4 -> 1.

Nothing is set per car. Pedals and wheel only.

## Before and after: 43 cars, 3 stretches, 60 s, slow car ahead (129 runs a row)

| Build and road | km/h | contacts | barrier s | spinning s | drifts lost | corners drifted |
|---|---|---|---|---|---|---|
| stock, open road, dry | 127.5 -> 130.2 | 0 -> 0 | 119 -> 13 | 12.5 -> 2.4 | 74 -> 36 | 152 -> 181 |
| stock, dry | 130.2 -> 132.2 | 5 -> 0 | 129 -> 14 | 9.1 -> 2.5 | 54 -> 36 | 122 -> 157 |
| everything, dry | 145.7 -> 146.2 | 1 -> 0 | 103 -> 13 | 6.8 -> 3.3 | 68 -> 42 | 108 -> 104 |
| strongest engine, dry | 139.7 -> 141.8 | 5 -> 4 | 187 -> 13 | 9.7 -> 0.7 | 100 -> 42 | 124 -> 174 |
| two-way, short gears, dry | 130.4 -> 131.5 | 4 -> 0 | 117 -> 14 | 12.5 -> 0.7 | 69 -> 41 | 116 -> 156 |
| stock, storm | 87.6 -> 87.0 | 29 -> 0 | 142 -> 6 | 52.8 -> 1.4 | 128 -> 10 | 53 -> 45 |
| engine, semis, two-way, stripped, storm | 85.3 -> 83.9 | 28 -> 0 | 130 -> 8 | 118 -> 0.9 | 211 -> 16 | 53 -> 47 |
| slicks in a storm | 68.0 -> 61.0 | 32 -> 0 | 89 -> 0.4 | 131 -> 1.4 | 178 -> 7 | 25 -> 23 |
| stock, snow | 80.3 -> 81.4 | 5 -> 0 | 121 -> 0.6 | 6.9 -> 0 | 51 -> 9 | 18 -> 14 |
| strongest engine, two-way, snow | 80.7 -> 82.1 | 7 -> 2 | 135 -> 2 | 11 -> 0 | 61 -> 13 | 20 -> 19 |

The official suite (GT86): 0 contacts in every scripted scenario; medium + high traffic 5 -> 7 contacts in 18 runs (noise: over 144 runs with six cars, 82 -> 40).
Drift suite: corners 26 -> 33, barrier 8.5 -> 2.1 s; at grip 0.6, 17 -> 25 and 23.8 -> 0.3 s. Race duels (80): passes 6 -> 14, contacts 49 -> 40, penalties 21 -> 26, one back-out.
On screen in a storm, 58 s each: 4C, One:1 and Hellcat, no spin, 0.05 s of barrier in all.

**Tried and dropped:** less throttle in a drift by how far over the bend's speed (fewer corners, no fewer losses); water limits on every pool (61 km/h average).

**Left:** meeting an oncoming car while closing on a slow one is still not clean in other cars (5 -> 10 contacts in 36 scripted runs, all from the 6000 and 7500 m starts): the plan ahead bends back before the oncoming car has passed, and the car follows that rather than where it is.
Four low-powered cars with big engines brush the slow car at 6000 m. Parts not swept: suspension setups, the other tyre grades, ABS and TC on.

Lab: `car-matrix.js` in the racing-ai skill (`start`, `table`, `worst`, `why`).
