# Sea road (causeway, 海中道路; upgrade item 15: its rock armour)

**Identity:** a low road out across open sea on a bank of packed stone; water both sides, islands on the horizon.
**Not this:** round boulders all alike, scattered over bare brown earth.

## References (refs/causeway/, titles, authors, licences and links in credits.txt, 2026-12-27; the older .txt lists stay)
About 340 photos fetched and looked over (Kaichu-doro, Umi no Nakamichi, Japanese breakwaters and tetrapods, the
Berneray, Vatersay and Benbecula causeways, Churchill Barriers, Canso, Rømø, Afsluitdijk, rock armour elsewhere); 13 kept.
Those that Commons gave only at 330 px were kept at that size.

## What real ones do (and ours didn't)
1. The stones are quarried: long, flat-faced, sharp-edged, about 1.5 to 2 times as long as high. No balls.
2. They are packed. Neighbours touch; only dark joints show between, never the earth.
3. Pale and dry above; a dark wet band; weed at the waterline. The colour goes by height, not by stone.
4. A ragged line of blocks stands along the crest, beside the road: that is what a driver sees of it.
5. Japan has other sorts too: smaller stone set close by hand under a concrete coping with shrubs in the joints
   (Kaichu-doro), and a low parapet with tetrapods heaped at the water.
6. Lengths end at a concrete rib, or at steps down to the water.

| thing | real | in game |
|---|---|---|
| road above the water | 2-4 m | 2.6 m |
| slope | 1:1.5 to 1:2 | about 1:1.5, crown level to 2.4 m out |
| armour block | 0.8-2.5 m | 0.85-3 m long, courses about 1 m |
| set stone | 0.4-1 m | 0.5-1.15 m, courses 0.55 m |
| tetrapod | 1.5-4 m | about 2 m |

## What is built (src/world/armour.js; the bank itself is `CAUSE` in world.js)
- Three sorts in lengths of about 100 m, each side its own: `blocks` (half), `set`, `tetra`; ribs between, steps at a third.
- Stones in a course share their edges with the next course, so there is nothing to see between them. Then blocks tipped
  on top, blocks along the crest, blocks in the water, and a spill round the corner of the headland at each end.
- The verge's kerbs, dirt and weeds (`verge.js`) now run along a causeway too.
- **Built where it stands** (`userData.final`). The land between road and sea is squashed 17 times here, and `lift` finds
  the ground under a prop to the nearest metre: a boulder on this slope could end up 2-3 m in the air. One did.
- **Cut off at the water.** The sea writes no depth, so ink lines under it show through.
- Dev: `course.armourMarks(a, b, side)`; `causeway(a, b)` in `hole-test.js`.
- To look: seed 39 (1340-3568 m), 83 (1566-3092), 80 (1800-3540), 28 (1600-2480), 45 (1380-1980).

## Checked (seeds 28, 39, 45, 80, 83: 9 places)
- `causeway()`: nothing missing; its control fails as it must. Crack test: 0. Placing height against drawn ground: worst 0.37 m.
- Clash audit (seeds 39 and 83): only lamp arms over the road and pole crossarms, as before. The stones are not `props`, so
  it does not see them. (Run it once the game's own road has finished building, or it lists that road's trees as well.)
- Speed (seed 39, two runs each): driver's view 6.4-6.7 ms (6.2 before), others 3.2-4.2 (3.2-3.3). 19-27 % more triangles.
  First build step 203-232 ms (182-189 before), later steps the same. A 2 cm step sideways changes 2.6-2.8 % of the
  picture (1.9-2.4 before).
- Seen in spring, winter, on a wet autumn evening and a summer night. Not seen: snow lying on the stones. Not driven at speed.

## Left for later
- Guardrail (43), poles (44), street lights (45), islands (107).
