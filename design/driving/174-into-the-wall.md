# 174. Auto drive runs straight into a wall

Asked for by the owner: "the autodriver sometimes runs straight into a wall. I cannot pinpoint when this happens".

## Catching it

`.claude/skills/racing-ai/scripts/wall-lab.js` drives the real car, with the game's own traffic, on the real road, taking forks as the game does. `mix(n)` makes drive number n out of
a road, a place on it, a car, its parts, the weather and the traffic. Every knock against something that stands still is kept with its last 6 seconds: place, speed, angle, pedals, wheel, what the driver was thinking.
What counts is `head`: how much speed the nose took straight on, in m/s. A brush along the rail is nearly 0.

The first 240 drives (726 km): 63 knocks, 23 of them nose first, 7 hard.

## Why it did it

1. **It drove on a road that was no longer there.** At a fork, once the car is well into the arm it took, that arm becomes the road. The driver had read the road before that and
   went on by its old copy: straight at a wall that, on its copy, wasn't there. It now reads the road again whenever that happens.
2. **It counted on more braking than the car has.** The plan braked at the most the tyres could ever do. Real cars got 80-90 % of it (the front axle locks first), a kei truck about half.
   It now plans on 80 % (`planBrk`), less on snow and ice (`planLow`), and on what the car's own brake balance lets it do (`drive.js can`).
3. **Too fast into a bend, the slide stayed on the power.** The drift pilot has a least amount of throttle that holds a slide. Far too fast, that carried the car wide into the wall.
   The floor now fades out, and past 3 m/s too fast it gives up the slide for the brakes (`quit`).
4. **Short, sharp kinks were smoothed away.** Crossroads corners and castle-town kinks (10-15 m radius, a few metres long) were evened out with the road on both sides, so they looked gentle.
   They now count at their own sharpness (`tightK`), and no line may be planned much straighter than the road itself there (`kinkK`).
5. **Pulling away, it pointed itself at the far wall.** Standing metres off its line, it steered almost square across the road at full throttle to get back. Now 35 degrees at most (`offMax`).
6. **No last look.** However it came about, nothing asked: *turning away as hard as I can and braking, do I still hit it?* That is asked now, every step (`guard`), and if so the brakes come first.
   This is the one that helps most, because it doesn't care about the cause.
7. **Following its line by the wrong measure.** The plan has a point every 6 m along the *middle of the road*. Hugging the inside of a 10 m corner, a car passes those metres half as fast again
   as its own; the line seemed bent the other way, and it straightened the wheel half way round. It now measures to the line itself (`onLine`).
8. **Braking while turning.** The plan took what a perfect tyre would have left for the brakes. Real cars have less (`both`).
9. **A sharp corner straight after another bend.** Nobody swings from one to the other at once: a quarter of the speed is kept in hand for a corner of 15 m radius (`kinkV`), but only where it
   turns like a corner; the drift road's 30 degree kinks are driven nearly straight and keep their pace (`sqA`, `sqB`).
10. **Waiting for a slide whose bend was over**, at times on full power, into the next bend, which turned the other way. It lets go now (`over`).
11. **Stuck against the wall for good.** At English crossroads the road gave its edge up to 18 m on the wrong side of the car (`edgeAt` in world.js), so turning round found no room and sat there.
12. **Backing out over and over** between two stopped cars (80-113 times): with no room behind, `turnround.js` now works it out from between them (`free`), past the one in front.
    If there is a way on but the driver finds it too tight, it used to wait there for good (85 tries in one drive); after 1.5 s standing still it is now driven past at a walk (`TURN.walk`).
13. **Slides handed over half way.** A slide too fast for its bend was given up at 10-25 degrees, and the grip driver, which can't hold a slide, took it into the wall.
    It is given up only when nearly straight now (`quitB`); past 20 degrees the drift pilot keeps the car even if the last look sees a wall (`guardB`).

The race rival has 2 and 4-9 as well (`race/brain-a.js`; 1 and 10-12 are not its business).

## As built

Every batch is of drives nobody had tuned on, 120 s each: any car, parts, weather and traffic, the old driver and the new on the same ones. They vary a lot from batch to batch, so all are here.
`knocks` are over 2.5 m/s.

| drives | | knocks | nose first | hard (over 5 m/s) | km |
|---|---|---|---|---|---|
| 5000-5199, before 13 | old | 43 | 15 | 9 | 627 |
| | new | 15 | 5 | 2 | 638 |
| 6000-6159, before 13 | old | 23 | 6 | 4 | 494 |
| | new | 24 | 9 | 3 | |
| 6000-6159, with 13 (found here, so no longer fresh) | new | 14 | 4 | 1 | 494 |
| **7000-7159, fresh, with 13** | old | 41 | 17 | 7 | 470 |
| | new | 17 | 4 | 3 | 481 |
| the same again, jams settled as in 12 | new | 12 | 2 | 1 | 479 |

The middle batch is why 13 was looked for: there the first twelve had gained nothing.

- **Race rival** (the twelve, without 13: it doesn't drift), 50 duels: nose first 46 -> 16, hard 21 -> 6, touches between cars 17 -> 8, same distance.
- **Traffic suite:** oncoming 1 touch -> 0, medium 1 -> 0, high 1 -> 2; pace the same.
- **Every car**, three hardest builds (wet, dry, snow): cars lost 4 -> 2, same pace.
- **Jams:** in 240 drives in two pile-ups on ice, at most 6 back-outs; none stuck for good.
- **The price, on the drift roads:** 70 % of bends drifted against 74 %, 123 km/h against 125; bends of 80-160 m radius 68 km/h against 70.5. A car lost 5 times in 96 runs against 2 (this number swings by about 6 from one run to the next).

- **Started standing in the other lane**, heavy traffic, 80 times: 79 get going, as with the old driver.
- **On screen** (seed 1, the English crossroads at 49.9 km and on for a kilometre, rain): no hits; the driver takes 0.1 ms of a frame (19 ms once, as it starts). The pane was out of view, so the frame times there are not to be trusted.

What is left: in the fresh batch the four nose first were two English crossroads on snow, one knock from another car, and a swerve round a car into a house. In pile-ups on ice
it still knocks into walls: 21 times in 80 drives of 90 s (the old driver was not run on these).

**Checking again:** `.claude/skills/racing-ai/scripts/batch/` (`browser.sh`, then `batch.mjs`; the kinds are listed at its top). Fewer than about 150 drives say nothing.
