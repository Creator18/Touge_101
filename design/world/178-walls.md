# 178: walls with a body

Asked for 2 January 2027: walls that are meant to be of a material must not look like "rectangles placed next to each other"; they need some physicality. Code: `src/world/masonry.js`.

## What was wrong (seen close up in 15 places, `wall-sheet.js`)
A smooth box with thin flat rectangles stuck 1 to 3 cm off it. An ink line needs two faces that share an edge; loose rectangles share none, so they look like stickers.

| Place | What is there | State |
|---|---|---|
| Mani (towers, houses, yards, field walls, church) | pale corner rectangles in strict turn, a few loose patches | **done** |
| Slate villages (houses, barn, church, bell tower, yards, gates, the wall along the road, the road's parapet) | the same, window frames flat too | **done**, with the stairs' low walls, the fountain and the old bridges |
| Vineyards, olive terraces (terrace walls, low road walls, houses, farm, shed, oratory, chapel's base, filling station's wall) | a grid of coloured rectangles in straight rows | **done** |
| Perched village (houses, street, gate, farms, terrace walls) | flat blocks and patches | **done**; the blank walls closing the gaps between houses, and the houses' sides there, still plain |
| Greek quay and crossroads, fir pass, ruins, pillars, rim | flat blocks and patches | **done** |
| England: Cotswold cottages, barns, church, dry stone walls, flint walls; boulevard's Bath stone and brick; the cove; the market town; the mill valley | flat patches, strips for corner stones, rectangles in four rows | **done**; painted and plastered fronts stay smooth, walls across far fields stay plain |
| Mani's and the red coast's parapets | plain or spotted | **done**; Mani's terrace steps still plain |
| Fine already | `bank.js` stone, `armour.js`, `bridge.js`, flint wall | keep |

## What real walls do
From about 50 photos opened: the repo's own (greek-towers `kit-4`, `vtt-3`; greek-slate `tsep-3`, `za-7`, `kape-3`; cotswold `almshouse-doors-and-drip-stones`; stone-bridge `aire-dark-courses`) and 20 new from Commons (categories Quoins, Restanques). Thin so far: brick, peeling plaster, granite; each is looked at before its own zone is built.

1. **Stones share their joints**, and the joints wander. Sizes differ by four to one in one wall; two thin stones often stand in for one.
2. **Pointing comes and goes** in large patches: here every stone shows, there the wall is nearly smooth (`kit-4`). More bare at the foot.
3. **Corner blocks go round the corner in one piece**, heights uneven, long and short only mostly by turns, near the wall's own colour.
4. **Stones stop at a dressed frame**; the frame stands out further than they do.
5. **Colour drifts in patches**, not stone by stone.
6. Coursed walls (`tsep-3`, `aire`) keep level beds but change height from course to course; here and there a tall stone takes two.
7. Plaster ends in a ragged edge with the stone behind it (`quoin-2`).

## The builder
The plain wall stays behind as mortar. Each stone is an outline of 4 or 5 corners, a leaning face 2 to 7 cm out, and sides down to the wall, its underside darker. `wall`, `corner`, `frame`, `hole`, `done`; `lite` for what stands further off (face and underside only).
Every stone comes from its key, so a wall is the same each time.

Two more, for walls that follow the road: `along` (a run of points, bends and leans with it, the beds unbroken over its joints) and `cap` (loose slabs on top, each its own length and height).
Zagori's stone is not Mani's (`tsep-3`, `kape-3`): level beds of thin, long, flat blocks, right up to the timber, no plaster; the yard walls' beds go with the slope.

Found on the way: on road behind the start a flat slab hung in the sky over the slate villages, and the ruins' cliffs had the same fault. Their cliffs pack place and height step into one number; for a negative place
the remainder was negative and every tower fell flat. Both fixed (`slate.js`, `ruins.js` `cliffAt`); no other zone does it that way.

## Dry walls along the road (`src/world/drywalls.js`)
`terraces` (faces of terraces, each leaning as the land does), `low` (a wall with two faces and ends), `piece` (a straight length), `ring` (the stones of a round arch). Laid in runs of twelve samples, so no course starts afresh every 2 m.
The restanques (`rest-3`, `rest-4`, `dry-1`): rough stones of very unlike sizes, no mortar; the vineyards get flat slabs on top, the Greek olive walls a ragged line of small ones. Provence's plastered houses (`quoin-2`): squared blocks at the corners and a rough foot, the stone showing where plaster has gone.

Two older faults found on the way, both mended: a road that **starts inside a zone** had the old coast's cliff standing through that zone's own hill (`world.js` `layoutOf` gave stretch 0 the coast whatever it was); and the perched village's terrace walls within 3 m of the road had no stones, because the point that tells which way a wall faces fell off the land.

`road-sheet.js`: nine views from the road on one page, by metres or by [zone, how far along].

## Cost (`stone-cost.js`, Mani's big village, the densest place there is)
| | triangles in the picture | middle time to draw |
|---|---|---|
| plain | 0.90 M | 5.9 ms |
| every stone full | 2.54 M | not measured |
| full near, simple further off | 1.58 M | 7.8 ms |

A second run gave 10.5 ms plain and 7.3 ms with stones: the machine's own ups and downs are larger than the stones' cost, so the times only say it is not large. Not measured: a weak machine, and a drive at speed.

The perched village (79,000 stones laid in reach): 1.9 to 2.3 M triangles plain, 3.0 to 3.1 M with stones. Middle time 7.9 against 21.2 ms in one run and 11.1 against 7.6 in the next; the same picture timed five times over: 10.5 to 11.1 ms. A fair comparison, by turns, is still to be made.

### By turns (2 January 2027)
Plain and stone built in turn at the same spot in the slate village, 202,000 stones in reach, the densest place found:

| | plain | with stones |
|---|---|---|
| everything in one mesh (4 rounds) | 2.05 M triangles, 9.9 to 11.5 ms | 3.76 M, 13.2 to 15.2 ms |
| stones in a mesh of their own (3 rounds) | 2.06 M, 8.6 to 13.4 ms | 3.22 M, 12.2 to 15.3 ms |

So the stones do cost there, roughly 2 to 4 ms on this machine; the earlier "not large" was too kind. Two savings since:
- They throw no shadow (the wall behind still does), so they are not drawn a second time for the sun: half a million triangles.
- Beyond 200 m they are not drawn. Left out from there, at 22 views in four zones, at most 0.15 % of the pixels change, all faintly. On the approach to the village that saves up to 1 M triangles; in its middle nothing, for all of it is nearer. On the low quality level the limit is 120 m (0.13 % at most in the twelve slate views; the other zones not measured at 120 m).

Two thirds of the stones there are the houses' own walls. Not measured: a weak machine, and a drive at speed.

## England, as built

`english.js` has one list of skins (`SKIN`): **brick** (long and short by turns, level courses, seen in patches with smooth pointing between), **bath** (squared blocks, thin joints, close colours), **rustic** (Bath stone's ground floor: deep channels), **block** (bays, gritstone), **cots** (uneven rubble), **barn**, **flint**. `clad(F, L, v0, v1, hex, skin)` lays one on any face; `quoin` turns a corner; `holed` keeps openings clear; `toothed` gives a wall that is built two metres at a time ends that the next length takes up, so no upright joint shows every two metres. `masonry.js` learnt `bond: 'brick' | 'ashlar'` and `free`. The cove's quay and piers are weed-dark as high as the tide, then damp, then dry.

## The rest, as built
Pillars: river cobbles, retaining rubble, squared corners on the monasteries. Ruins: squared courses at the old sites, dry stone on the plain terraces between them, stone ground floors in the town. Fir pass: walls and parapets. Rim: the lava foot of the houses. Quay: rubble sides, the hill houses' feet, terraces, stairs. Slate: the two bridges' faces up to the ring of each arch, the fountain.
Found on the way: in the slate village's square the outermost flagstones climbed the wall where it bends and stood there as a row of pyramids; the floor now ends where the wall begins.
Left plain on purpose: natural rock cuts (Mani's and the vineyards' road cuts). Not looked at close: the monasteries, the quay's town front.
