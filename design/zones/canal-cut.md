# The canal cut (G9): a bridge over a sheer slot in pale rock

**In one line:** the olive hills open onto a flat straw plateau, and the road crosses, without warning, a dead-straight slot 37 m deep with turquoise water at its foot.

Model: the Corinth Canal. Not a zone: one straight leg of the olive hills (`olives`), once on each visit to Greece.

## What is measured, and by whom

| What | Real | Source | Ours |
|---|---|---|---|
| Water, width at the surface | 24.6 m | canal company; Wikipedia | 24 m (12 samples) |
| Height of the bridges over the water | about 45 m | Wikipedia | 37 m: the road's height at the olive hills' far end |
| Walls, highest | about 79 m (Wikipedia's 90 m disagrees with the canal company and the seismologists) | canal company; Gkika 2005 | 37 m, as the land lies |
| Walls, slope | 75° (Gkika 2005); 80° (Wikipedia) | | 78° |
| So the gap at the rim | worked out: 24 + 2 x 37 / tan 78° | | about 40 m |
| Rock | layers of silty marl, marly sandstone, conglomerate and marly limestone; light yellow marl over grey to bluish grey marl | Tselentis 2005 | as said |
| Faults | 52 main ones in 6.3 km, near upright: about one in 120 m | Tselentis 2005 | one every 60 to 120 m; the layers step there |
| Motorway bridge beside it | concrete, 190 m, main span 110 m, 16.7 to 18.7 m wide | lifting contractor, 2026 | not built |
| Retaining walls at the water's edge | along more than half of it | Wikipedia | a low masonry foot, broken by gaps |
| Old road bridge: span, depth of truss | **not found** | | read off the photos: truss about 4 m deep |

## What every photo shows (77 looked at: refs/canal-cut, `can` and `bri`)

1. **Dead straight.** Both walls, the waterline and the far bridge run to one vanishing point. Any bend kills it.
2. **One wall lit, one in shade.** Cream against brown, and the shadow of the far rim lies along the lit wall or on the water.
3. **Layers run along the wall**, tilted a few degrees, thin and many, and break at the faults: an upright seam with the stripes a metre or two out of step across it. This is what makes it rock and not concrete.
4. **Not a clean plane.** Shallow upright ribs and stains; the top 3 to 8 m is softer, redder earth, laid back to 45 to 60°, often with a ledge.
5. **A green line at the water**: bushes on the masonry foot, both sides. A few single bushes on the wall; now and then a whole tree hanging from a ledge.
6. **The water is opaque turquoise**, darker where the wall's shadow lies. No beach, no surf.
7. **The rim comes suddenly.** Dry straw grass runs flat to the edge, a wire fence on posts a few metres back, pines behind. From the road there is nothing to see until the railing.
8. **The next bridge** is always in the picture, thin and flat across the slot, and it gives the scale.
9. The old bridge: steel deck truss under the road, pale grey, riveted; the road between two kerbs, a footway each side, grey railings of thin uprights with a stout post every 2 m or so.
10. At its ends: a yellow-kerbed pull-off, a kiosk with parasols, flags, lamps on tall poles.
11. At night small orange lamps stand along the waterline and mirror in it.

## The plan

- **Road:** a new straight leg `isthmus`, about 130 m, at 37 m, between `level` and `run`.
- **The slot** lies across the road from the sea to some 500 m inland, at a right angle to it. The land beside it is levelled to a plateau (36 to 44 m), or the walls would grow with the hill.
- **The bridge:** deck truss below the road (Warren with uprights, about 4 m deep), stone abutments in the rim, footways outside the barrier line, grey railings. Nothing over the road.
- **Second bridge:** a thin one about 250 m inland, for scale; far scenery, never driven.
- **Water:** the shared shader (surf.js), calm, opaque turquoise; the shaded side darker.
- **Night:** lamps at the waterline, two poles at the bridge's ends.

## What not to do

No arch or cables (wrong bridge). No ship until the owner's models come. No bungee tower. No bend in the slot. No see-through railing planes: real bars.

## Where the cut must be let in

- `olives.js`: the leg, its land tables, `col0`, trees, things, `jade`; `build` leaves the slot's samples out.
- `moor.js`: the hill behind (from 95 m in): its cells at the slot left out, `top` and `back` lowered to the plateau.
- `world.js`: the road's own ground and shoulder under the deck, barrier kind on the bridge, heights asked for by trees and wheels, far trees, traffic's and auto drive's road edge, the sea's own mesh, tunnels' spurs near it.
- Checks: hole-test and crack-test over the leg, deck-test, clash test, the country laws, auto drive, live drive.

## As built (1 January 2027)

Files: `src/world/canalcut.js` (walls, water, plants; bridge, fence, lamps, second bridge), `olives.js` (the straight leg `isth`, its plateau, `slot`, `inCut`), and the slot left open in `moor.js`, `oliveworks.js` (poles) and the hillside scrub (`world.js`).

- **Where**: each stretch of olive hills without a fork or crossroads. The road runs dead straight over a slot 40 m wide, 37 m above the water.
- **Walls**: real layers, pale thick ones and thin hard ones that jut out, tilted a little, all stepping together at a fault every 60 to 120 m; blue marl low down; soft red earth on top; a masonry foot. The rock's own plane is straight: when it followed the soil's depth, every layer waved.
- **Bridge**: deck truss under the road, footways, stone abutments, a lamp at each end. Its **railings are ochre yellow**, as on the real road bridge (photos `veh-*`, which came after the plan); grey ones were not noticed from the driver's seat.
- **Not as the plan**: the slot goes about 950 m inland instead of 500 and ends in a slope of earth; the walls' layers show from the footway and from outside cameras, only as a glimpse from the driver's seat.
- **Looked at**: road 5, all three slots by day; the first one also at night, in autumn rain and in falling snow (not with snow lying).
- **Checked**: no holes in the land beside it, no cracks, no gaps in the walls within 230 m of the bridge, nothing on the deck, no clashes at the bridge; laws of the countries clean; roads 1 and 5 come out the same every time; Japan unchanged; auto drive over it dry, wet and in snow without a touch. 1.6 M triangles loaded there.
- **Left as it is**: on roads 2 and 4 the olive hills' first 4 m stop 1 to 3 m short of the waterline, 125 m out; sea shows there beside sea (older than the canal).
- **Not checked**: frame times on screen, and driving it live.

## Sources

- Canal company: https://corinthcanal.com/the-canal/specifications/?lang=en (width at the surface 24.60 m, depth 8 m; search extract only)
- https://en.wikipedia.org/wiki/Corinth_Canal (read)
- G.-A. Tselentis, F. Gkika, "Boundary element slope instability modeling of Corinth Canal", 2005: https://www.witpress.com/Secure/elibrary/papers/CE05/CE05028FU.pdf (passages on rock and faults read)
- F. Gkika, G.-A. Tselentis, L. Danciu, "Seismic risk assessment of Corinth Canal", 2005: https://www.witpress.com/Secure/elibrary/papers/CE05/CE05029FU.pdf (passages on shape read)
- "Corinthos Canal Bridge: lifting for bearings replacement", 2026: https://hiscs.gr/wp-content/uploads/2026/07/Jacking-Lifting-of-Corinthos-Canal-Bridge.pdf (passages on size read)
- Refused automatic reading: structurae.net, core.ac.uk. Under repair: the AGU landslide blog.

**Photos:** each file's page is in `refs/canal-cut/*.txt`, with author and licence.
