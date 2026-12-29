# Machiya townhouses (upgrade item 79)

Built 2026-12-28 (`src/world/oldtown.js`, world.js). Researched 2026-12-28. The zone is in `oldcap.md`; tiles close up in `tiled-house.md`; ordinary modern street houses in `town-house.md`.

## Built
Rows of two to four townhouses a plot, no gap, ridges stepping, lean-to roofs nearly meeting. Five kinds (slits upstairs, full upper floor, single storey, home, glass front); every bay is filled with something else: fine or coarse lattice, boards, plaster, paper doors with a bench, a shutter. Bamboo screens, rails, pots, side wings, cloth curtains, lit lanterns. Seen on seed 52 (m 1534 to 2428) in spring, autumn, snow and at night. 832k triangles in view against 538k before (other towns are at 1.2 to 1.6 million), frame 6.9/4.6/5.8 ms against 7.1/3.9/5.1.

**Identity:** a dark, low shopfront of posts and lattice under one long lean-to roof, a pale strip of upper wall, then the heavy tiled roof; the same three bands run on from house to house.
**Not this:** a dark box with vertical stripes.

## References (kept: `refs/machiya/`, 10 pictures)
About 45 houses seen: 25 street views in Kyoto and Nara, 18 archive photos of the old streets of Kanazawa (looked at as previews, not kept; one is already in `../tiled-house/machiya`), and the coloured drawings of the types in Kyoto City's townhouse booklet (described only). Close pictures of the curved bamboo screens at the foot of the wall were thin.

| picture | what to take from it |
|---|---|
| `low-upper-floor-slits` | **the older type to build from.** Upper floor only half height, ochre, with rows of plastered slits; black shopfront; wooden horse-rail in front |
| `two-houses-ochre` | **the later type.** Full upper floor, ochre panels between dark posts, wide wooden windows; two neighbours at different heights, both with the lean-to at nearly the same level |
| `fine-lattice-close` | lattice: thin square bars on a white stone foot, black gaps; a plain cream wall above; a thin roof line between |
| `dark-house-red-gutter` | single-storey front, black boards with a slatted window, copper-brown gutter and pipe, a metal shutter in the same front, air conditioner standing outside |
| `side-wall-tall-house` | the side: dark boards below, ribbed metal above; the lean-to only at the front |
| `white-plaster-row` | white houses, a wooden balcony, shop banners, no gap between houses |
| `glazed-shopfront` | front replaced by glass doors with thin bars; car park beside |
| `house-between-blocks` | one survivor between two concrete buildings: bare cream side wall, white upper floor |
| `row-on-wide-road` | dark houses with gables to the side, seen across four lanes: roofs and one dark band is all that reads |
| `long-low-row` | one long building split into several homes, small porches in front |

## What every real one does and ours doesn't (the brief)
1. **The front is divided into bays by posts** about 1.8 m apart (3 or 4 bays), and **every bay is filled with something else**: door, fine lattice, coarse lattice, a panel of plaster, a shutter, a bench folded up. **Ours is one even comb across the whole width.**
2. **Lattice boxes stand out** 0.15 to 0.3 m from the wall on a low stone or board foot. Ours is stuck on the wall down to the ground.
3. **The lean-to is a real tiled roof**: thick front edge with a row of tile ends, exposed rafters below, a dark board under it, a gutter. **Ours is a single flat board.**
4. **A band of short boards or slats hangs under the lean-to** (15 to 30 cm). It hides the top of the lattice and makes the shade line.
5. **Upper floor in two types**: low, with plastered slits; or full height, with a long wooden window. Ours is always the same two windows.
6. **Side wings**: a short projecting wall at each end of the upper floor, holding the eave. Very clear on the northern streets, seen in about half there.
7. **Plaster shows only between timbers**; posts and beams frame it. Ours is a plain coloured box.
8. **No gap, no two the same height**: neighbours touch, ridges step by 0.3 to 1 m, while the lean-to lines nearly meet.
9. **Wide eaves with rafters**, about 0.8 to 1 m. Ours 0.45.
10. **Small life at the foot**: potted plants, a bench, a horse-rail, a bicycle, meter box, pipe, air conditioner behind a wooden grille.
11. **Roofs are grey tile.** Ours are sometimes copper blue; not seen on any house roof (green copper is seen on the lean-to only).

## Sizes
| thing | real | source | ours |
|---|---|---|---|
| lot width | 5.4 to 7.3 m, deep and narrow | from memory | 5 to 7.5 |
| ground floor to lean-to | 2.4 to 2.8 m | by eye | 3.3 |
| lean-to depth | 0.9 to 1.2 m | by eye | 1.05 |
| low upper floor, wall seen | 1.0 to 1.4 m | by eye from the drawings and `low-upper-floor-slits` | none |
| full upper floor, wall seen | 1.9 to 2.3 m | same height as the ground floor, Kyoto City booklet (read directly) | 2.4 |
| roof pitch | about 25 degrees (4.5 in 10) | from memory | rise 1.5 over half the depth: about 15 to 18 degrees |
| lattice | bars 25 to 35 mm, gaps 1 to 2 times that | by eye | 45 mm at 130 mm |
| stone or board foot | 0.2 to 0.5 m | by eye | 0.3 |
| horse-rail | 0.7 to 0.9 high, posts every 0.5 to 0.9 | by eye | none |
| side wing | 0.5 to 0.7 deep, full upper floor high | by eye | none |

## Colours
| part | hex as photographed |
|---|---|
| lattice and boards in shade | `#1b2426` `#0c181e`; lit old wood `#795c4c` `#49342b` |
| red-brown painted wood (northern streets) | `#503f3c` `#41261c` |
| grey weathered boards | `#898281` `#555256` |
| ochre plaster | `#c3b887` lit; cream `#746b5f` in shade |
| tiles | as `tiled-house.md` |

**To start from:** wood dark `#3a2c22`, warm `#5c4030`, red `#5a2f24`, weathered `#7d746a`; lattice `#2b2119`; ochre `#d3bd84`, cream `#e4d9bf`, white `#ece7db`; tiles `#6d7278`, `#5b6067`. One wood per house, not per part. None of these changes in autumn (checked). A copper lean-to must be `#568a94`; a truer `#6c8f86` turns brown in autumn.

## Joints
| where | what happens |
|---|---|
| house to house | no gap; the higher roof's edge lies over the lower, a strip of side wall in boards shows above |
| lean-to to wall | flashing of three tile rows and a pale line |
| lattice to ground | stone foot, then a paved strip about 0.5 wide, then the gutter cover |
| roof end | a doubled tile roll at the edge, small ornament at the ridge end |
| end of a row | full side wall: boards or ribbed metal to 2 to 3 m, plaster above |

## Kinds (`hash(ch('machiya'), t.i0, side)`)
Low upper floor with slits 30 %; full upper floor, long window 35 %; single storey 10 %; house without a shop (small window, more wall) 10 %; behind a boarded wall with a pine over it 7 %; front rebuilt with glass or a shutter 8 %. Bays: door 1, then draw the rest from fine lattice, coarse lattice, half-height lattice over boards, plaster panel, shutter. **Neighbours never the same.**

## Driver's view
The row starts about 8 m from the centre. At 20 m and 32 px a metre: a post is 4 px, a lattice bar 1 px, the gap 1 to 2 px. **So lattice reads as a tone with a faint comb, and only within 15 m.** Model bars at 60 mm spaced 150 mm in groups, posts 120 mm, and leave a black sheet behind. What reads at 50 m: roof, pale strip, lean-to edge, dark band. The lean-to's front edge must therefore be thick and lit (0.12 m, 1.5 px at 50).

## Wet, snow, night, seasons
Rain: wood nearly black, stone foot shining, drops from the gutterless edge. Snow: two white bands (roof and lean-to), black fronts: the best season for these. Night: light comes **through** the lattice, so warm bars and black bars; the slits above stay dark; one paper lantern by the door. Ours lights only the doorway: add a lit sheet behind one or two bays. Autumn: reed blinds taken down, persimmon tree over a side wall.

## How others simplify it
From memory: painted backgrounds draw three horizontal bands and put real lattice only on the nearest house; the rest get four or five vertical strokes a bay.

## Today (world.js `oldBuilding('machiya')`)
**Works:** size, row on the pavement line, three bands, noren, lantern, night doorway. **Wrong:** the brief; also the ridge ornament is missing and the roof is too flat.

## Must not change
Draw order of `rr()`; plot sizes; `far` version stays a silhouette (but give it two tones and the lean-to); noren without words is fine; `windows` for lit parts; snow and wet handling.

## Build brief, large to small
1. Heights and roof: pitch 25 degrees, eaves 0.9, two storey types, ridge steps. 2. Lean-to as a slab with a thick front edge, tile rolls as facets every 0.6 m, dark underside, hanging board. 3. Posts and bays. 4. Fillings per bay, lattice boxes standing out 0.2. 5. Upper floor: framed plaster, slits or window, side wings. 6. Stone foot, horse-rail or bamboo screen on 30 %, bench, pots. 7. Light behind the lattice. 8. Side wall for row ends.
Budget: about 900 a near house (lattice 250), 120 far.

## Risks
Fine bars shimmer: fade to a flat dark panel past 60 m. Too much black: keep one lit wood tone on posts. Lean-to over the pavement: at 2.5 m high it must stay outside the car's collision line.

## Questions for the user
1. Dark brown (Kyoto) or red-brown (northern streets)? (I advise mostly dark brown with whole short runs of red-brown.) 2. A few rebuilt or shuttered fronts, or only pretty ones? (I advise 8 %.) 3. Shop names on the noren?

## Not found
Measured drawings with heights; close free photo of a bamboo screen; free night photo.
Sources: Kyoto City, townhouse booklet "iroha" (2022, read directly, pages 7 and 8); Kyoto City landscape type list (read directly); Kanazawa City image archive (previews); street views, `refs/machiya/credits.txt`.
