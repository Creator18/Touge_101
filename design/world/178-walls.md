# 178: walls with a body

Asked for 2 January 2027: walls that are meant to be of a material must not look like "rectangles placed next to each other"; they need some physicality. Code: `src/world/masonry.js`.

## What was wrong (seen close up in 15 places, `wall-sheet.js`)
A smooth box with thin flat rectangles stuck 1 to 3 cm off it. An ink line needs two faces that share an edge; loose rectangles share none, so they look like stickers.

| Place | What is there | State |
|---|---|---|
| Mani (towers, houses, yards, field walls, church) | pale corner rectangles in strict turn, a few loose patches | **done** |
| Slate villages (houses, barn, church, bell tower, yards, gates, the wall along the road, the road's parapet) | the same, window frames flat too | **done**; stairs, fountain and bridges still plain |
| Vineyards, olive terraces | a grid of coloured rectangles in straight rows | to do |
| Perched village, quay, fir pass, ruins, pillars, rim | flat blocks and patches | to do |
| Cove's sea walls and stone houses | one blank face, few patches | to do |
| Cotswold, boulevard, market (brick), mill | smooth card, no material at all | to do |
| Mani's and the red coast's parapets, Mani's terrace steps | plain or spotted | to do |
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

## Cost (`stone-cost.js`, Mani's big village, the densest place there is)
| | triangles in the picture | middle time to draw |
|---|---|---|
| plain | 0.90 M | 5.9 ms |
| every stone full | 2.54 M | not measured |
| full near, simple further off | 1.58 M | 7.8 ms |

A second run gave 10.5 ms plain and 7.3 ms with stones: the machine's own ups and downs are larger than the stones' cost, so the times only say it is not large. Not measured: a weak machine, and a drive at speed.
