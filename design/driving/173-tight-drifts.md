# 173. Auto drive learns to drift the tight bends

Asked for by the owner, 30 December 2026: "have the auto driver learn to do better drifts to be able to take the tighter turns".

## Research (read as search extracts, not in full)

- **On a tight hairpin the handbrake turn is the quickest way round and the one that needs least road**, worked out as an optimum and checked against a rally driver on loose
  ground ([Tavernini et al.](https://eprints.soton.ac.uk/382093/)). So sliding a hairpin is not only for show.
- **In a slide the driver can't set the way the car goes and the way it turns separately**: that is what makes it hard ([Stanford thesis](https://purl.stanford.edu/th820zb4174)).
  Their controllers use wheel and throttle together for path, turning and angle, and don't hold a set speed. Between slides their car goes from lock to lock in about a second, turning at up to 120 degrees/s
  ([MARTY](https://ddl.stanford.edu/content/beyond-the-limits)).
- **Drivers' advice**: more throttle opens the angle, less closes it ([Fanatec's guide](https://www.fanatec.com/eu/en/explorer/games/gaming-tips/how-to-use-a-handbrake-in-rally-and-drift/)); a second kick mid-corner
  if the car straightens or the revs die ([Red Bull's guide](https://www.redbull.com/int-en/what-is-drifting-guide)).
- Not found: figures for entry speed or angle by radius.

## What was wrong (measured, then traced)

`bend-lab.js` (new) scores every bend by how tight it really is: the widest radius the car can make of it using the whole road. Before, on the drift road:

1. It drifted a quarter of the bends under 80 m, and was 15 km/h slower through them than on grip: it planned on the road's middle line, not on its own wider one.
2. The pull of the handbrake was as short for a hairpin as for a sweeper.
3. From one bend into the next it waited up to 2.5 s for the tail to come across by itself.
4. **Running wide, it lifted.** The rears bit, the car stopped turning, and ran wider still.
5. Going into the next bend it was flat out while the last slide was still 25 degrees out: the car whipped across and round.
6. Its countersteer was held to 8 degrees off the car's own travel, and only started once the angle was too big.

## What it does now (`driftpilot.js`)

- Plans speed and turning on its own line (`useLine`); a longer pull and a bigger angle the tighter the bend (`hbLong`, `tillT`, `betaT`).
- Throttle by how much it turns, not only by the angle (`kTurn`): short of turning, more throttle, so the rears let go and it comes round.
- Pulls again if the first brought nothing (`retry`), or in the slide when it runs wide (`hbWide`).
- Lets the last slide come back before the next begins (`linkB`), at part throttle (`swGas`), and catches the swing by how fast it turns (`kSw`, `aBack`).
- Pedals, wheel and handbrake only, as before. Nothing is set per car.

**The learning.** 37 settings, practised on 32 runs (four cars: GT86, Fairlady Z, Supra, Evo; dry and wet; three roads), 16 variants a round, the better half deciding the next round's middle and spread
(a separable CMA-ES). A bend scores for being slid all the way round and loses for time over grip, touching anything (-0.4 and up) and spinning (-2); hairpins count three times.

## Limits it was given after the learning

- **`plan` 1.08**: in a slide it goes no faster than the brain's own plan for the road ahead (standing water, the next bend) allows, plus 8 %.
- **`kFast` 0.3**: throttle off for each m/s over that. Without it a slide held on the power into a tighter wet bend went across both lanes for 3-4 s.
- **`tip` 1.1** (autobrain.js): a car whose tyres would sooner tip it over than let it slide (kei vans on slicks) is driven round on grip, and within what tips it.

## With traffic about

On an empty lab road it drifted; in the game, not once in 75 s. The old rule (`calmM`: no car within 200 m) is never met with the game's traffic. Now it asks what
matters: **will anyone be beside us before the bend ahead is over?** (`slideClear`, `slideT`, `slideM`.) Three more faults showed up in the same runs:

- **Waiting in the other lane** (`home`): held up behind slow cars it stood at -1 to -3 m until someone came. Now it goes back to its own side when someone is less than 3 s away.
- **Cutting in on a car it passes in a hard bend** (`cutIn`): 0.6 m more than planned, with 0.45 m kept. 43 cars past one car: 45 touches -> 4.
- **Posts in a lay-by** (`turnround.js`): it did not know of them, and pushed against one for 25 s. It now plans round them.

## Found on the way: the road itself (world.js)

- **Ridges.** Between two low stretches (harbour, port ...) less than 1.7 km apart, the road took the nearer one's ramp: up at 10 % and down at 11 % with an edge between. A car at 88 km/h
  went a metre up and over on its roof. Both ramps now add smoothly (`dipW`, `coveAt`). 320 km of 8 seeds: worst change of slope 47 % -> 3 %.
- **A wall.** A bridge could follow right on a tunnel: a stretch of 60 m between a lake and a town 11 m lower. No stretch is shorter than about 500 m now (`RUN`), so **roads past the first such place have changed**.

## As built: before and after (both on the repaired road)

Eight cars on roads never practised, dry and wet (`bend-lab.js`):

| radius | drifted | spun | on the wall | km/h |
|---|---|---|---|---|
| 45-80 m | 39 -> 82 % | 0 -> 0 | 0.4 -> 0.1 s | 61.1 -> 62.5 |
| 80-160 m | 26 -> 65 % | 10 -> 2 | 6.8 -> 1.3 s | 60.6 -> 71.7 |
| over 160 m | 13 -> 46 % | 2 -> 0 | 1.2 -> 0.2 s | 81.2 -> 84.4 |

43 cars, three starts, 60 s (`car-matrix.js`; no traffic, or one slow car; the new column with everything above but the last traffic rules):

| | km/h | slides lost | on the wall, s | touches |
|---|---|---|---|---|
| stock, empty road | 140.2 -> 144.7 | 48 -> 8 | 22.4 -> 5.6 | 0 -> 0 |
| all parts, dry | 151.2 -> 156.5 | 46 -> 33 | 35.3 -> 36.0 | 28 -> 2 |
| engine only, dry | 148.6 -> 152.0 | 54 -> 32 | 19.8 -> 25.8 | 17 -> 2 |
| two-way diff, dry | 142.3 -> 145.4 | 11 -> 4 | 11.8 -> 8.7 | 9 -> 0 |
| stock / all parts, wet | 92.0 -> 93.2 / 87.7 -> 89.0 | 1 -> 3 / 3 -> 3 | 0.2 -> 0.1 / 0.6 -> 0.6 | 0 / 1 -> 1 |
| stock / all parts, snow | 97.9 -> 98.1 / 98.3 -> 98.6 | 0 / 0 | 0 -> 0.9 / 0.3 -> 0.7 | 0 / 0 |

Random traffic, RX-7, Evo and 765LT, 288 runs, last rules in: tight bends drifted 14 of 924 -> 243 of 905, touches 83 -> 52, backed out 16 -> 4; pace 1-3 km/h lower (a slide costs time).
In the game (GT86, drift road, its own traffic): three slides past 20 degrees in 75 s, no touches, 60 fps.

## Left

- A strong engine on stock tyres still spends more time on the wall than before (19.8 -> 25.8 s in 129 minutes).
- The Carry kei truck loses more slides than it did (6 -> 11 in 24 runs).
- Low-speed brushes in tight squeezes with someone coming, none of them in a slide.
- The race rival (`race/brain-a.js`) has no drift pilot and none of the traffic rules.

## Added after: starting slow

Set down at a standstill in a 32 m bend, the driver began a slide at 26-39 km/h, spun its wheels in first, lost speed and began again, for 20 s. A slide now needs
0.6 of the bend's own speed to start, or to be kicked again (`slow`). Eleven standing starts, metres in 25 s: 592 before, about 665 now. All 43 cars at three
places, before and after: stock dry 144.7 and 145.0 km/h, 202 and 200 of 326 corners drifted; max dry 155.7 and 156.3; stock wet the same.
Live, from the same standstill: 610 m in 25.6 s (before: not 480 m in 32 s). Traffic suite: 6 contacts in 130 runs (7 before), backed out 0.
