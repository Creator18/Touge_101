# 172. Jumps that stay on the road

Asked for by the owner, 30 December 2026: "the car's should be allowed to jump to some extent as well but we cannot let the vehicles leave the track … if … there is a turn up ahead and the car might
exceed and leave the road, then we must have some physical obstruction tall enough that will limit the car and keep it on the road after hitting".

## Research

- **Why nothing flew.** The sharpest crest on the road was as round as a circle of 538 m: a car leaves the ground where v² / R is more than g, so at 260 km/h. The physics was ready (item 145).
- **Real jumps.** Rally Finland's longest are about 50 m ([Ostberg, 2017](https://www.topgear.com/car-news/motorsport/video-watch-record-breaking-rally-jump)), Colin's Crest 45 m at some 103 mph
  ([Brynildsen, 2016](https://jalopnik.com/it-was-probably-the-co-driver-s-idea-1759307548)). In the photos most cars are half a metre to a metre up: nose level or a little down,
  wheels hanging, the shadow well away from the car.
- **What stands at a road's edge that tall.** Hokkaido's snow fences: zinc boards tilted between steel posts, 3 to 4 m, right behind the kerb. Rockfall fences: a low concrete wall, posts in it, ropes and netting.
  An English estate's stone wall, over 2 m, a strip of grass at its foot. Japan's sign for a bumpy road: the yellow diamond with two humps.
- Photos: `design/world/refs/jumps/` (Wikimedia Commons, licences in the .txt files). Commons' search was too busy for most of the list, so this is thinner than usual: some 30 of use.
  **Not found**: heights and radii of real rally crests; real hump-bridge radii; a real Japanese road known for its jumps.

## How it works

- **`src/world/jumps.js`** puts a fold in the land where the road runs straight over the top of a swell, or level: up a ramp of 3 to 7 %, over a top of 80 m radius, down again. Nobody is pushed into the air: the car flies
  because the ground falls away. The same shape lifts everything beside the road.
- **How big.** For each place it works out every flight beforehand, both ways along the road: every speed up to what the strongest car could have there after the bends before it, three places across, a little to
  either side of straight on. It takes the strongest of four shapes whose longest flight is under 70 m and 2.2 m high; where none is, there is no crest.
- **What stands there.** Where one of those flights comes to the road's edge more than 35 cm up, `crestwall.js` puts something 1.25 m higher than the flight, at least 2.1 m: a snow fence (Japan, open side), a rockfall
  fence (hill side), a log crib (forest track), a stone wall (England, in the stone of the place). Nowhere else. Rock faces and tunnels are tall already.
- A sign some 70 m before, both ways.
- **How often**: 3 to 11 in the first 30 km on six seeds. Not in towns, villages, by the water, at bridges, tunnels, lay-bys, forks or crossroads.
- **Same for everyone**: chosen by the length of road alone.

## The landing

The first landing was wrong: at 160 km/h the GT86 was thrown up again by 31 cm with its nose 12 degrees in the air. A tyre carries at most four times its load here, so the body went on down through where the road is, and
the tyre gave it all back. A real car's floor meets the road. It did here only on kerbs; now it does everywhere (`FLOOR` in `drive.js`), scrapes, and gives back 15 %. After: 3 cm, 3.5 degrees.

## Checked

| What | Result |
|---|---|
| GT86, 110 / 140 / 180 / 220 km/h over a forest fold | 9 / 18 / 28 / 41 m long, 0.08 / 0.28 / 0.60 / 1.02 m high |
| Launched crooked, three cars, both ways, 11 crests, to top speed | 264 runs: 0 over a barrier, 0 rolled; highest hit 1.31 m up; three at 39 to 45 cm where only the ordinary fence stands |
| Handling, 43 cars, both set-ups | no fails |
| Bounce on the ordinary road, RX-7 / GT86 / Carry van | 5.7 / 5.6 / 5.0 mm, no wheel off the road |
| Auto drive, 4 cars over 11 crests, against the same road made flat | same pace, same wall time, no more lost slides (before it was told a car in the air can't brake: two more each for the two fastest) |
| Race rival, six crests | 0.26 s of wall, 0.22 s flat |
| Replay, 2 seeds, 60 and 120 km | the same road |
| Holes at 18 crests | none from this (1 to 6 specks far down the cliffs at five of them, there before too) |
| Finding a crest | 24 ms at worst, once each |
| Live, 165 km/h | 0.69 m high, worst frame 20 ms |

Kerb lab, 43 cars: 40 lines miss (73 at the last count, item 137, perhaps counted a little differently): no worse.

Not checked: two real players; a weak laptop; the owner's own hands on it.
