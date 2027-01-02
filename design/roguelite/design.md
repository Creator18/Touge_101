# The roguelite (step one is built: see "As built")

1 January 2027. The owner's three needs, turned into a design. **Owner** marks what they asked for; **proposed** is mine and can be changed.

## What the owner asked for
1. Roadside things that break, "to some extent", never so far that a car can leave the track.
2. Car damage, seen on the car.
3. Repair stops (a gas station or garage) **beside** the road, not on it. Driving through gives full health back and the price is taken at once, like a toll tag.
4. The score that adds up while driving is the money.

## What the game has already
| Need | There now | Missing |
|---|---|---|
| Hits | `drive.js` `s.impact`: speed taken off (`dv`), what was hit (`kind`), where on the car (`f`, `sd`), scrape speed (`slide`) | a health number; hits by other cars feeding it too |
| Track edge | `limit(i, side)` in `world.js`, a line worked out apart from what is drawn there | nothing: bending or breaking the drawn rail moves no limit |
| Score | `points.js`: metres, drifts, near misses, weaving, trains, times a multiplier | RUN goes back to zero on a stop or crash, so it can't be money as it is |
| Stops | lay-bys with a widened edge (`layby.js`); a filling station at Greek crossroads (`oliveworks.js`) | a lane through a station; stations in the other countries |
| Damage looks | none (134-hits.md left damage out, by the owner's wish then) | all of it |

## 1. Health and damage
- Health 0 to 100, in roguelite runs only. Free driving, races and online stay as they are (proposed).
- Loss follows `dv`, with a free allowance so that kerbs, scrapes and light taps cost nothing or little; a hard hit costs much more than several soft ones. Numbers are set by measuring real drives, not guessed here.
- Long scrapes cost a little by time. One mistake at ordinary speed must not end a run.
- **Health 0 ends the run** (proposed). On its roof: a large loss, not the end, if the car can be set right.
- Handling does not change with damage in the first version (proposed): the car stays honest to drive. Later, perhaps, a pull to one side near zero.

### How it looks
Each of four sides (nose, tail, left, right) keeps its own damage, so a car shows where it was hit.
| Stage | Look |
|---|---|
| Light | scuffs and scratches as ink strokes, dull paint, a cracked lamp |
| Medium | panels pushed in as new flat facets, a cracked window, one lamp dark at night |
| Heavy | bumper hanging, bonnet bent up, thin smoke |
| Near zero | thick drawn smoke, sparks when it scrapes |
- Rules kept: no holes in any car, nothing see-through, manga lines redrawn over the dents, no gloss or 3D-render look. All 43 cars.
- Dents move the body's corners inwards; nothing is cut away. Large flat panels may have too few corners and need splitting first: **to be tried on three cars before the rest**.
- A lamp that is broken gives no beam (lamps.js).

## 2. Things that break
- **Loose things on the verge:** cones, bins, crates, barrels, small boards, reflector posts. They fly off and cost a little speed and almost no health.
- **The edge itself:** rails bend out and stay bent, wooden fences splinter, hedges shed leaves, stones drop from a wall's top. The line the car stops at does not move.
- **Never break:** rock, tunnel walls, bridge rails, houses, trees, poles, and the tall guards at jumps (item 172).
- What was broken stays so until that stretch of road is forgotten.
- Each country its own things; each needs research from photos.
- Cost: the scenery is merged into one mesh per 128 m, so breakable things must be drawn on their own. To be measured.

## 3. Repair stops
- A lane of its own beside the road, on a straight: way in, canopy, way out. Traffic on the road is never in it. The building is solid; the lane is not.
- On the driver's own side, as the game keeps left. For the other direction the place has to be chosen so that nobody crosses oncoming traffic by surprise (open).
- Passing under the canopy repairs at once: a flash, the dents spring back, the price drops off the score, as with a toll tag. No stopping, no menu.
- It works at any speed; the bend into the lane is what makes you slow down (proposed).
- **Price:** by the damage repaired, higher in each act. An undamaged car pays nothing.
- **Not enough money:** it repairs as much as you can pay for (proposed).
- A sign ahead with distance and price, and a mark on the minimap. Roughly one every 4 to 6 km, never in tunnels, on bridges or near a fork's nose. To be tuned.
- Looks: Japan, a town petrol stand; England, a village garage; Riviera, a small station-service; Greece, the one already built. Each needs its own research.
- Auto drive must learn to use them, or it will drive past.

## 4. Money
- A **wallet** in points: everything the score earns goes in. Repairs, later parts, come out.
- A crash breaks the multiplier and loses what is still unbanked (a drift, a weaving chain). It **does not empty the wallet**, unlike RUN today.
- Stopping does not end a roguelite run either.
- The distance or points earned in all is kept apart as the **record**, so that paying for a repair never lowers your best.
- What to tune: a careless driver should be able to afford about every other repair; a clean one should have money left for parts. To be measured with auto drive at several skill levels.

## Two additions (proposed)
- **Driving hurt pays more:** the multiplier goes up a step while health is low, so passing a repair stop by is a real gamble and not just thrift.
- **Breaking things is not a way to earn:** loose things give no points, or hitting cones would beat driving well.

## Order of building (proposed)
1. Health and wallet, with a plain readout: is losing and earning it fun?
2. One repair stop in Japan.
3. Damage looks on three cars, then all.
4. Breakable roadside, one country first.
5. Stops and breakables in the other countries.
6. Forks with offers, rivals, upgrades, what is kept between runs (the earlier proposal).

## Still open
- A clock as well as damage? Without one, crawling along safely is the best plan, though it earns little.
- Does damage ever change the handling?
- Does any of this show in free driving (for looks alone)?
- Both directions of travel at a repair stop.

## The earlier proposal (mine; not agreed)
Four acts, Japan to Greece, each ending in a rival duel on the shore road; forks with signs that say what each road offers; real parts and perks that change rewards, never the physics; between runs variety rather than power; 25 to 35 minutes for a full run.

## As built

**Step one, health and money (1 January 2027).** Pause > LONG RUN (a working name): a fresh road from its start, damage on, the points are money. Code: `src/driving/health.js` (health, sides, price, mend),
`points.js` (the keep mode: a wallet with money and earned), `index.html` (`startLongRun`, `stepLongRun`, `knockOf`), the readout in `points.js` and `manga.css`.

- **What a blow costs**: 0.35 × (speed it took, m/s, over 1.5)^1.5, at most 50. So a 5 m/s knock costs 2, 9 m/s 7, 18 m/s 24, a full stop from 120 km/h 50. Blows within 0.45 s count as one crash, and one crash never takes
  more speed than the car came with (before that rule, pushing on against a wall at 5 km/h cost 3 each time). Scraping costs up to 1.6 a second, a rollover 15. It is set from the drive logs: 31 km of the owner's own driving
  (4 blows a km, the middle one 9 m/s) would lose about 37 a km; auto drive loses next to nothing.
- **Money**: a crash or a stop no longer takes what was earned, only the multiplier. Mending costs 80 a point of health, 4% more for each km. `mend()` is ready for the repair stops (it pays what it can and heals that share); nothing in the world calls it yet.
- **Limping** under 35 health: points ×+1. Handling never changes. At 0 the car brakes to a stop, a card shows road, best and earned; Enter starts again, Backspace goes to free roam. The record is the road driven.
- Auto drive, drift runs and multiplayer are locked in a run; free roam is as it was (no health, a crash still ends its run of points).
- **A bug found on the way**: below 60 fps drive.js cleared `s.impact` between the ticks of one frame, so hits went missing (no thud, no lost points). It now keeps the hardest of the frame.
- **Tried on screen**: a driver who steers into the wall every 8 s at 100–135 km/h was wrecked after 2.8 km and 1:40, with 6,284 earned. Checked too: damage pops, limping, wreck, card, both keys, END THE RUN, free roam after.
  Not tried: a person driving it, a run over 3 km, frame times (the pane was behind another window; `racing-ai/scripts/step-frames.js` steps the frames by hand, `long-run-lab.js` drives the run).
