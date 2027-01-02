# The roguelite (step one is built: see "As built")

1 January 2027. The owner's three needs, turned into a design. **Owner** marks what they asked for; **proposed** is mine and can be changed.

## The story and the rules (the owner's, 2 January 2027: decided; where older text below differs, this holds)

**No cutscenes and no dialogue for now.** This is lore to build on.

### Lore
- The main character is old now. Once they were one of the greatest driving instructors, because fate kept putting them into the worst accidents and they came out of every one unscathed, as if it had bigger plans for them.
- Their daughter has been kidnapped by a driving group known only to the lowest and shadiest people in the trade.
- A mysterious benefactor tells them that there are people who want to see what happens on this journey and are investing in it. **That is where the points, the money, come from.**
- What it explains in play: why the run survives any crash, why driving well pays, why a wreck pays badly (a proposal: the investors lose interest), why nobody else is told what is going on.

### Rules
1. **The run never ends.** No game over, no zero.
2. **Clean driving wears nothing.** Only impacts harm the car.
3. **Damage changes how the car drives**: engine and handling both. Where zero health used to be, the engine is so bad and the handling so poor that the car is insanely hard to drive, yet it still drives.
4. **Low health: points come in more slowly** than in good health. Budgeting points is the game.
   **Repair is automatic** (the owner, later the same day; it replaces repair stations): come to a **full stop** and the car is fixed **within 5 seconds**, anywhere. It costs points by how severe the damage is **and by the car: the more expensive the car, the more points for the same damage** (the owner). Price = damage × a rate that grows with the car's price; bought upgrades may count toward its value (proposed). So the Wren stays the cheap car to run.
   **Driven cleanly, a more expensive car also earns more points** (the owner): a bonus that grows with the car's price and counts only while the driving is clean. What ends it and how it comes back is to be set (proposed: a hit that does damage ends it; it returns after a clean stretch). Both rates are tuned together, so that a dear car pays off for a careful driver and loses money for a careless one.
   **Points can go below zero: a debt.** In debt nothing new can be bought. A repair is never refused for want of points.
   **No car damage to be seen**: no dents, no broken-looking cars. (Read as: the looks only; hits still hurt engine and handling until the stop. Asked; to be corrected if they meant that too.)
5. **The start:** driver name, then straight into the world in the **Wren** (`lotus-elise`, Ashcombe Wren). No car select and no upgrading before it; all other cars are locked.
   **On localhost (dev) the car select stays exactly as it is**, every car and upgrade open, so that the owner can keep checking things. Only players get the new start.
6. **Garages in the world** sell everything: stop at one and choose to buy a car, upgrade this one, and so on. Nowhere else.

### How I would build it (proposed)
- **Damage is physical, never a trick**: each hurt part changes a number the car's physics already has. Nose: less power, heat, weaker front brakes. A side: that wheel's alignment, so it pulls and has less grip. Tail: rear grip and the gearbox. No invented yaw, no steering the player's wheel for them. Light damage is hardly felt; it grows steeply near the bottom.
- **The worst state has a floor**: it must still climb the steepest hill in the world, so that a driver who will not stop can go on. To be tested on every steep zone.
- **What makes stopping a choice**: the seconds, the multiplier it ends, and the price. A heavy crash that leaves the car standing starts the repair by itself.
- **While it repairs**: a short ring or count by the health readout, the price ticking off the points; driving away early keeps, and charges, only the share done.
- **Debt** is shown in its own colour with a minus sign; what is earned pays it off first, by itself. Garages show their goods but sell nothing.
- **Garages** are for cars and upgrades only, beside the road, never on it.
- **The Wren first**: prices and the first hours are tuned on it, and it must be fun before anything is bought.

### To ask when we get there
- Do free roam, races and online stay as they are beside this, or open up later? (The car select serves them today.) Until told, nothing is removed from them.
- Is the run saved when the game is closed? (Assumed yes: it never ends.)
- Does a bought car replace the Wren, or is there a collection to switch between at garages?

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
- (Free roam untouched until the owner says.) Loss follows `dv`, with a free allowance so that kerbs, scrapes and light taps cost nothing or little; a hard hit costs much more than several soft ones. Numbers are set by measuring real drives, not guessed here.
- Long scrapes cost a little by time. One mistake at ordinary speed must not end a run.
- At 0 the car is at its worst but drives on (rule 3). On its roof: a large loss; the car is set right.
- Handling and engine change with damage (rule 3).

### How it looks (dropped by the owner, 2 January 2027: no damage to be seen on cars)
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

## 3. Repair stops (replaced by repair at a standstill, rule 4; the lane beside the road, signs and looks below now serve the garages)
- A lane of its own beside the road, on a straight: way in, canopy, way out. Traffic on the road is never in it. The building is solid; the lane is not.
- On the driver's own side, as the game keeps left. For the other direction the place has to be chosen so that nobody crosses oncoming traffic by surprise (open).
- Passing under the canopy repairs at once: a flash, the dents spring back, the price drops off the score, as with a toll tag. No stopping, no menu; whoever does stop gets the garage's choices.
- It works at any speed; the bend into the lane is what makes you slow down (proposed).
- **Price:** by the damage repaired, higher in each act. An undamaged car pays nothing.
- **Not enough money:** it repairs as much as you can pay for (proposed).
- A sign ahead with distance and price, and a mark on the minimap. Roughly one every 4 to 6 km, closer together at low health (rule 4), never in tunnels, on bridges or near a fork's nose. To be tuned.
- Looks: Japan, a town petrol stand; England, a village garage; Riviera, a small station-service; Greece, the one already built. Each needs its own research.
- Auto drive must learn to use them, or it will drive past.

## 4. Money
- A **wallet** in points: everything the score earns goes in. Repairs, later parts, come out.
- A crash breaks the multiplier and loses what is still unbanked (a drift, a weaving chain). It **does not empty the wallet**, unlike RUN today.
- Stopping does not end a roguelite run either.
- The distance or points earned in all is kept apart as the **record**, so that paying for a repair never lowers your best.
- What to tune: a careless driver should be able to afford about every other repair; a clean one should have money left for parts. To be measured with auto drive at several skill levels.

## Two additions (proposed)
- (Dropped: driving hurt pays more. The owner wants the opposite, rule 4.)
- **Breaking things is not a way to earn:** loose things give no points, or hitting cones would beat driving well.

## Order of building (proposed, redone 2 January 2027)
1. Health and wallet (built; see below). To change: no wreck card at 0, slower points when hurt instead of faster, points that can go below zero.
2. Repair at a standstill: 5 s, price by severity, debt.
3. Damage in the physics: engine, brakes, alignment, grip, by the side that was hit; measured with the handling lab, the floor tested on hills.
4. The start: name, then the Wren on the road.
5. One garage in Japan: buy a car, upgrade; closed to buyers in debt. Then each country's own.
6. Breakable roadside, one country first.
7. Forks with offers, rivals from the driving group.

## Still open
- Both directions of travel at a garage.

## The earlier proposal (mine; not agreed)
Four acts, Japan to Greece, each ending in a rival duel on the shore road; forks with signs that say what each road offers; real parts and perks that change rewards, never the physics; between runs variety rather than power; 25 to 35 minutes for a full run.

## As built

**Step one, health and money (1 January 2027).** Pause > LONG RUN (a working name): a fresh road from its start, damage on, the points are money. Code: `src/driving/health.js` (health, sides, price, mend),
`points.js` (the keep mode: a wallet with money and earned), `index.html` (`startLongRun`, `stepLongRun`, `knockOf`), the readout in `points.js` and `manga.css`.

- **What a blow costs**: 0.35 × (speed it took, m/s, over 1.5)^1.5, at most 50. So a 5 m/s knock costs 2, 9 m/s 7, 18 m/s 24, a full stop from 120 km/h 50. Blows within 0.45 s count as one crash, and one crash never takes
  more speed than the car came with (before that rule, pushing on against a wall at 5 km/h cost 3 each time). Scraping costs up to 1.6 a second, a rollover 15. It is set from the drive logs: 31 km of the owner's own driving
  (4 blows a km, the middle one 9 m/s) would lose about 37 a km; auto drive loses next to nothing.
- **Money**: a crash or a stop no longer takes what was earned, only the multiplier. Mending costs 80 a point of health, 4% more for each km. `mend()` is ready for the repair stops (it pays what it can and heals that share); nothing in the world calls it yet.
- (Built before the rules of 2 January; 1 and 2 of the order change this.) **Limping** under 35 health: points ×+1. Handling never changes. At 0 the car brakes to a stop, a card shows road, best and earned; Enter starts again, Backspace goes to free roam. The record is the road driven.
- Auto drive, drift runs and multiplayer are locked in a run; free roam is as it was (no health, a crash still ends its run of points).
- **A bug found on the way**: below 60 fps drive.js cleared `s.impact` between the ticks of one frame, so hits went missing (no thud, no lost points). It now keeps the hardest of the frame.
- **Tried on screen**: a driver who steers into the wall every 8 s at 100–135 km/h was wrecked after 2.8 km and 1:40, with 6,284 earned. Checked too: damage pops, limping, wreck, card, both keys, END THE RUN, free roam after.
  Not tried: a person driving it, a run over 3 km, frame times (the pane was behind another window; `racing-ai/scripts/step-frames.js` steps the frames by hand, `long-run-lab.js` drives the run).
