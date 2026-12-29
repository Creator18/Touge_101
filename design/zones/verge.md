# The road's edge (upgrade item 7)

**Identity:** the tired edge of an old pass road: stained asphalt outside the white line, dirt drifted against a
low concrete kerb, weeds in its joints, and a concrete gutter (mizo) at the foot of the cliff.
**Not this:** a clean grey ribbon and then a stripe of mown lawn; grates lying on top of the ground; grass in tunnels.

## References (refs/verge/, titles, authors, licences and links in credits.txt, 2026-12-27)
About 180 photos fetched, many of them not of a road's edge (Izu, Ashinoko, Norikura and other skylines; the Abo,
Shomaru, Jukkoku, Wada, Kamikake passes; Torikura and Kurokura forest roads).

| file | place | shows |
|---|---|---|
| wada-11, wada-12 | Wada Pass | the rail standing in a low concrete kerb, dirt and weeds along it |
| wada-13 | Wada Pass | growth spilling over broken concrete |
| abo-10, abo-13 | Abo Pass | wet stained strip outside the line; leaves along the rail |
| izu-12 | Izu Skyline | a ragged edge: old asphalt, bare earth, dry grass |
| toge-6, toge-7 | Kamikake Pass | leaves drifted over the edge, a mossy gutter lip |
| toge-11 | old Shimizu tunnel road | growth crowding the asphalt on both sides |
| shomaru-1, torikura-2 | Shomaru, Torikura | a narrow dirty edge; gravel going over to turf |

## What real ones do (and ours didn't)
1. The guardrail stands in a low concrete kerb, or straight in the turf.
2. Outside the white line is a strip of older, stained asphalt with a broken edge.
3. Dirt, gravel and leaves drift against whatever stops them.
4. Weeds come up in the joints and lean over from behind the rail.
5. Under a cliff or a wooded bank runs a concrete gutter, lidded in places.

## How it is built (src/world/verge.js)
| edge | where | built |
|---|---|---|
| kerb | sea side and open mountain side, in runs | 0.8 to 1.17 m out, 0.15 m high, dirt drifted against it |
| soft | between the kerbs; always in villages and tea fields | ragged asphalt, dirt and gravel, a low mound of turf |
| gutter | foot of cliffs and wooded banks | dark bed, runs of lids, steel gratings, end walls |

- Close to: joints, litter, grass blades, broad-leaved rosettes, a few flowers. Two-sided `weedMat`, no ink.
- It draws in place of the land's own strips out to 1.15 m (cliff) or 2.4 m. The land still takes its `rand()` draws.
- All kinds share one ground height at 1.5 m out (`KNEE`) and the ends of a run take the land's own profile. Without
  that, blue cracks showed where a kerb ran on into a soft edge.
- Not in towns, ports, England, tunnels, streams or beside the railway: `plain` in world.js.
- Tunnels no longer have grass along the walls: concrete there.
- Turf and blades are `straw` in autumn (see slope.md), here and at the cliff's foot.

## Checked (2026-12-27)
- `crack-test.js`: no cracks at 77773 700–1300 and 2450–2950, 9 620–980, 42 1570–1930, or 360 m each of 2, 5 and 34890.
- Hole test 77773 1130–1250: 0 of 900 rays.
- Building: 0.6 ms a chunk (0.7 at most); the close detail 2.2 ms (3.1 at most), about 14,000 triangles a chunk.
- Drawing: 4.9–5.3 ms a frame with it, 4.5–6.0 without: no clear difference. 75,000 to 104,000 more triangles drawn.
- A 2 cm step of the camera changes 0.86 % of pixels noticeably.
- Clash audit 77773 1100–1350: nothing solid from the verge can be seen by it (it only reads Props). Three older
  drawers cross the barrier line there; not looked into.
- Looked at in summer, autumn and winter, and at night; 1280×720 and 1920×1080; seeds 9, 42,
  34890, 77773. An English street on seed 2 has none of it.
- Left: a small green patch at tunnel mouths; at 77773 994 the gutter turns abruptly into the lay-by.
- Fixed with item 8: beside a wooded bank the turf turned red in autumn, not straw. It was darkened after `straw`,
  and scaling a colour changes which autumn colour the shader gives it. `straw` and `autumn` go last.
