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

