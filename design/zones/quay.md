# Quay: concrete, edge kerb, bollards, fenders, ladders (upgrade item 83)

Built 2026-12-28 (`src/world/harbour.js`, `src/world/ports.js`, world.js). Researched 2026-12-28. Sizes of the zones and placing are in `harbour.md` and `port.md`; this sheet is only about the quay itself.

## Built
A pale cast concrete strip along the water, old asphalt with patches behind it, a white line between; the edge has a kerb in yellow and black, bollards, rubber fenders, tyres and ladders, with weed and a wet band below. Lamps, ring buoys, parked cars in marked bays. Seen on seed 5 (m 1480 to 3424) by day, at night and in snow; rain not looked at. The whole harbour: frame 8.1/5.9/6.6 ms against 6.5/5.1/5.6, triangles 1.48M against 1.23M.

**Identity:** a very big, flat, stained slab with a painted kerb at its edge, a dark wet band down its wall, and iron and rubber at a steady beat.
**Not this:** a clean grey table. The stains, joints and patches are what make it a quay.

## References (kept: `refs/quay/`, 6 pictures)
Three are Japanese aerial photos (Yaizu and Shimizu), three are French street views. **No free close photo of a Japanese bollard, fender or ladder was found**, so those parts rest on `harbour.md` and memory.

| picture | what to take from it |
|---|---|
| `fishing-quay-from-above` | long quay: pale strip at the edge, darker patched asphalt behind, joints across it, gear left on it |
| `town-quay-and-boats` | the quay is also the car park: rows of cars and marked bays along the back |
| `container-quay-edge` | port quay: pale concrete edge strip, dark asphalt lanes with white lines behind |
| `basin-walls-with-bollards` | wall faces across a basin: pale top, brown-black tide band below, regular vertical marks |
| `small-harbour-quay-edge` | slab at eye height: warm grey, the edge a clean line against the water, gentle fall to it |
| `quay-across-water` | long low quay as a dark strip with one machine standing on it |

## What every real one does and ours doesn't (the brief)
1. **Two materials.** A pale concrete strip at the edge (about 3 to 10 m wide by eye), darker asphalt or old concrete behind. Ours is one tone.
2. **Cast in panels.** Joints across and along, single panels lighter or darker, patches.
3. **A tide band on the wall:** pale and dry at the top, brown in the middle, near black with weed and shells at the water. Ours is one colour down to the sea.
4. **Fenders hang on the wall, not beside it**, with chain and a rust streak below each.
5. **Bollards have a shape:** a neck and a wider mushroom or a single bent-over head, on a square foot. Ours is a short post.
6. **Ropes.** Every moored boat has at least two lines to the quay. Nothing says "harbour" more cheaply.
7. **The kerb stops** at ladders, bollards and steps, and its paint is worn on the top edge.
8. **Life rings, a hose box, a rubbish drum, cars** stand at the back, not along the edge.
9. **Steps** cut into the wall where small boats land.

## Sizes
| thing | real | source | ours |
|---|---|---|---|
| edge strip | 3 to 10 m | by eye on aerial photos | none |
| apron at a fish market | about 10 m | measured on aerial photo | same tone as the rest |
| panel | about 5 to 10 m | from memory | none |
| kerb | 15 to 25 cm high, 20 to 30 wide | from memory | 0.22 x 0.35 |
| paint bars | about 1 to 2 m | from memory | 2 m |
| big mooring post for large ships | 109 cm high (2000 kN type) | port institute, search summary | 0.22 radius, small |
| fishing harbour bollard | 35 to 50 cm high | from memory | fine |
| bollard spacing | 10 to 25 m | from memory | 16 m |
| ladder | 40 to 45 cm wide, rungs at 30 cm | from memory | fine |

**The port needs big bollards** (0.9 to 1.1 m high, every 25 m); the harbour keeps small ones.

## Colours
| part | hex as photographed |
|---|---|
| slab, sun, near | `#b1aaa1` `#a9a299` `#a09990` |
| slab from above | `#7f8470` `#646a5c` (patched, older), port strip `#9da48f` |
| wall across the basin | `#d0cbc2` top, `#a2998e` middle, `#6f665e` low |
| harbour water | `#163933` to `#365347`; under blue sky `#71a2bc` |

**To start from:** edge strip `#bdb6aa`, `#b3aca0`; asphalt behind `#85837d`, `#7b7a75`; joints `#8f8a80`; wall `#b9b2a6` / `#8f8474` / `#4b463f`; weed line `#3f4a47` (leaning to blue); iron `#3c3f44`; rust streak `#8a5a3c`; kerb yellow `#e0b92c`, black `#2b2b2d`. All hold in autumn; keep any weed away from true green.

## Joints
| where | what happens |
|---|---|
| slab to wall | the edge strip turns down 30 cm as a lip, a shadow line below it |
| wall to water | darkest band, 0.8 to 1 m high, uneven top |
| fender to wall | flat backing, chain up to a ring under the lip |
| kerb to bollard | 0.5 m gap each side |
| quay to road land | a gutter or a low step, then the wall or rail; cars park here |

## Kinds (`hash(ch('quayBit'), st, k)` per 32 m)
Harbour: plain 45 %, ladder 25 %, steps 10 %, tyre fenders instead of rubber blocks 20 %. Port: rubber block fenders 1.5 to 2 m tall every 12 m, big bollards, no steps.

## Driver's view
The road is 40 m from the wall in a harbour (1 m = 16 px) and 120 m in a port (5 px). The road camera sees **the slab's surface and kerb, never the near wall**; the wall shows only on arms and across the basin. So: panels and edge strip first, bollards (6 to 8 px in a harbour) for the beat, wall bands only where the player can look back at them. Fender detail beyond a dark block is wasted.

## Wet, snow, night, seasons
Wet: puddles collect along joints; darker slab, kerb yellow glows. Snow: lies on the slab in one sheet, broken by tyre tracks and the bare kerb front. Night: orange or white poles along the back, pools of light at even gaps (from memory). `ports.js` draws nothing that glows today: a list for lit parts has to be passed in, and **items 85, 87, 89, 90, 92 all need the same route, so build it once here**.

## How others simplify it
From memory: painted-look games use one flat slab colour, a lighter edge and three or four big cracks or patches; the striped kerb does the rest.

## Today (ports.js `edgeKit`, quay surface in world.js)
**Works:** the yellow and black kerb, bollard beat, ladder share, following the curve. **Wrong:** the brief, mainly 1, 3 and 6.

## Must not change
Quay depth, height above the sea, `cuts`, the crane rail lines at 3 and 33 m, the order of `r()` calls in the planner (new choices from `hash`).

## Build brief, large to small
1. Edge strip and panels as vertex colours on the slab (no new pieces if the mesh has rows there). 2. Three wall bands. 3. Bollard with foot, neck and head, two sizes. 4. Fender with backing and streak. 5. Mooring ropes from the boat planner's own positions: two sagging three-piece lines a boat. 6. Back-of-quay things: life ring post, drum, hose box, parked cars if traffic models can be reused still. 7. Steps.
About 350 triangles per 32 m, ropes 24 a boat.

## Risks
Slab rows too coarse for panels; thin joints flicker beyond 60 m, so make them colour changes and not lines. Ropes crossing the kerb at odd heights.

## Questions for the user
1. Parked cars on the harbour quay? (I advise yes, 3 to 8 a stretch: the photos are full of them.) 2. Ropes on all boats or only near the road? (Near ones only.)

## Not found
Free close photos of fittings; a Japanese drawing with kerb and ladder sizes.
Sources: aerial photos of the Geospatial Information Authority of Japan, street views (`refs/quay/credits.txt`), port and airport institute note on mooring posts (search summary only).
