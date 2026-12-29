# Shingle and sea wall (England; upgrade item 17)

**Identity:** a promenade on a sea wall, and in front of it a steep brown-grey beach of stones in stepped ridges, cut into
bays by dark timber groynes, with a few boats drawn up. The same shingle runs on under the boulevard's bank, the village's
limestone cliff and the moor.
**Not this:** a smooth tan plain with a straight water line; sand.

## References (refs/shingle/, titles, authors, licences and links in credits.txt, 2026-12-27)
About 260 photos fetched and looked over as contact sheets, about 80 of them larger (Brighton and Hove, Eastbourne, Seaford, Chesil,
Bexhill, Cromer and the Norfolk coast, Kent, Devon, Hampshire); 12 kept. Commons' search was down, so they came from whole
categories. Not found that way: Hastings, Deal, Sidmouth, Blackpool.

## What real ones do (and ours didn't)
1. The beach is steep and stepped: a level top by the wall, a storm ridge, then ledge below ledge, each left by a tide.
2. Every groyne has two levels: shingle heaped on one side, scoured on the other. So the water's edge is a row of teeth.
3. Pale and warm where dry, a clear dark band where wet; stones of every colour, coarser on the ridge; weed lies in lines.
4. Groynes are planks between square posts that stand above them, black-green towards the water, often with a beacon
   (red can or green cone) at the end. Some are plain rounded concrete.
5. The wall is one of a few kinds: flint between dressed bands under green cast-iron railings (Hove), concrete that curls
   over at the top, or broad steps. It has a coping, joints, and a pier where the kind changes.
6. Beach huts stand in runs, with open beach between. Sea kale grows in blue-grey heaps on the level top.

| thing | real | in game |
|---|---|---|
| wall above the shingle | 1-4 m | about 1.5 m (the road is only 2.6 m above the sea) |
| beach, wall to water | 20-60 m | 31-41 m; 14-24 m under the banks |
| ridge | 0.5-3 m over the level top | about 0.6 m |
| groynes | 30-80 m apart, 20-60 m long | about 48 m apart, 27-34 m long |
| posts | 0.25-0.3 m square, about 2 m apart | 0.28 m, 2.1 m |

## What is built (src/world/shingle.js)
- All England's ground on the sea side from `from(i)` out: 5.6 m (shore road), 50 m (boulevard), 95 m (moor, village).
  One kind runs into the next beside the tunnels, up to Japan's own shore. Its ends lie on world.js's section.
- Heights are real metres above the sea (`drop()` undoes `lift()`), because the shore road's land is squashed 17 to 1.
- `wall()` the three walls; `rows()` the beach; `groyne()`, `boats()`. Near the road (`dress()`): chips and stones, weed,
  sea kale, tufts, lobster pots. The water, breakers and wash are surf.js's.
- The boulevard's bank ends in a low earth cliff in places; the village's stands on a limestone cliff with grassy ledges.
- `england.js`: the huts stand in runs, on the new ground. **Fewer huts than before**, so the beach shows from the road.
  A hut's floor is the ground at its anchor to the metre: on this squashed land anything else is off by up to a metre.
- `world.js`: a strip of land painted sea blue between the moor and the village is now rock.
- Dev: `course.shingleMarks(a, b)` lists walls, groynes and boats; `shingle(a, b)` in `hole-test.js`.
- To look: seed 7 (1490-4114 m shore; 4236 boulevard; 4908 moor; 7158 village), 13 (2920), 20 (2664).

## Checked (seeds 7, 13, 20; 25 places)
- `shingle()`: nothing missing; its control finds the open sea. Crack test: 0.
- Placing height against drawn ground: within 0.4 m nearly everywhere; single points 0.7-0.9 m, and up to 4 m by a
  bridge and at bends on the moor above this (moor.md found the same there; not compared again).
- Clash audit (seed 7, 1500-3300 m): only huts' and railings' own parts. Groynes, boats and stones are not `props`, so it
  does not see them; they start 1 m beyond the huts' steps.
- Realm lab (seed 7): no leaks, no overlaps, nothing in the road.
- Speed (seed 7, 2300-2600 m, in a hidden pane, so rough): 4-5.7 ms a view against 3-3.8; 79 % more triangles in view.
  Later build steps the same (14-15 ms); the very first one 295 ms against 221.
- Seen in all four seasons, rain cloud, snow, fog, evening, night. Not driven at speed.

## Left for later
- Promenade flags (23); huts, shelters, railings. (The green railings and orange huts turn red-brown in autumn: the season's
  colouring takes them for leaves.)
