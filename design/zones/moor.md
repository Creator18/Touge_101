# Moor, crags and pasture (England; upgrade item 16)

**Identity:** a pass road between dry stone walls under a big open fell: drifts of heather and bleached grass, a line of
gritstone along its shoulder; or, in the village's country, bright walled fields with sheep, the moor above the last wall.
**Not this:** each facet of the hill its own brown; a blank green slope; grey balls for rocks.

## References (refs/moor/, titles, authors, licences and links in credits.txt, 2026-12-27)
272 photos fetched and looked over as contact sheets, 16 of them closer (Buttertubs, Hardknott, Honister, Snake, Kirkstone,
Winnats and Wrynose passes, Stanage, Birchen Edge, High Neb, Bleaklow, Kinder, Goathland Moor, Hole of Horcum, Crinkle Crags,
Malham, Swaledale, the Cotswolds, Dartmoor); 12 kept. Two that Commons gave only at 330 px were kept at that size.

## What real ones do (and ours didn't)
1. The colour lies in drifts tens of metres across with clean edges: heather, bleached grass, bracken, rushes in the wet.
2. The fell is broad and rounded, cut by narrow side valleys (cloughs), green down their beds.
3. The rock is a line, not a scatter: a gritstone edge along a shoulder, in courses with upright joints and flat tops, and
   its fallen blocks lie below it, fewer the farther down.
4. Rocks out on the moor are flat slabs, stacked or half sunk.
5. Pasture is one green to a field, some mown in stripes. Walls run straight up the hill to a last wall (the head-dyke);
   above that it is moor. Pale limestone breaks through here and there.
6. Bracken is green in summer, rust in autumn; the grass goes to straw.

| thing | real | in game |
|---|---|---|
| gritstone edge | 5-25 m high, up to km long | 8-15 m, 65-160 m long, 46-108 m up the moor (150-212 over pasture) |
| courses / buttresses | 1-3 m / 2-6 m wide | 1.7-2.8 m / 2-5.6 m |
| head-dyke | where the good land ends | 84-124 m up |
| hill wall | 1.2-1.5 m | 1.15 m |
| sheep | about 1.2 m long | about 1.4 m nose to tail |

## What is built (src/world/moor.js)
- The ground from 2.4 m out, down to 95 m and up over the ridge, in one net; every thing on it stands on the net's facets.
  Behind England's boulevard towns and its shore road only the hill is new.
- Ground: `sort()` says what grows at a point, `colour()` paints a facet (bare rock where it is steep). A plant's own shades
  go in patches too: a shade drawn for each facet is what made the old one confetti.
- Rock: `cliff()` the edges, `pile()` the outcrops. Near the road (`dress()`): heather cushions, tussocks, bracken, sheep.
- A valley behind a bridge now has sides of about 46 degrees. (With columns this close the old rule cut a slot with upright walls.)
- `england.js`: its ball rocks are gone (their draws of `rand()` are kept); `england.clear()` keeps stones and sheep off
  plots and walls. `world.js`: the verge in England goes to straw in autumn, not to red.
- Dev: `course.moorMarks(a, b)` lists edges and outcrops; `moor(a, b)` in `hole-test.js`.
- To look: seed 7 (4908-8442 m: moor, bridge, then pasture from 7158), 13 (6114-11828), 12 (7092-9212), 26 (6426-9722).

## Checked (seeds 6, 7, 13, 20, 26: 21 places; the hills at 7 region ends on seed 7)
- `moor()`: nothing missing; its control fails as it must. (Twice the control found nothing because it did not reach the sea.)
  Crack test: 0.
- Placing height against drawn ground: worst 0.56 m away from bends and bridges. There it is still up to 6 m out where
  the land's lines cross, and 10 m at one point (seed 7, 8346 m); the places compared with the old build (seed 7) read the same there.
- Clash audit (seed 7, 6200-7900 m): only England's own walls, gates and trees against each other. The new stones, sheep and
  hill walls are not `props`, so it does not see them.
- Realm lab (seed 7): no leaks, no overlaps, nothing in the road.
- Speed (seed 7): driver's view 4.8 ms (4.7 before), others the same; 39 % more triangles in the driver's view. First build
  step 173 ms (135-164 before), later steps the same. (Measured just before the heather got its sprigs, a few more triangles.)
- Seen in all four seasons, rain, snow, morning fog, evening and night. Not driven at speed.

## Left for later
- Shingle and sea wall (17), oaks and thorns (41), barns, roadside walls and gates (103), the Tor and the far fells (108).
