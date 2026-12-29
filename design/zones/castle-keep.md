# Castle keep (upgrade item 82)

Built 2026-12-28 (`src/world/oldtown.js`, world.js). Researched 2026-12-28. Placing is in `oldcap.md`.

## Built
A yard 30 m across on a low curved stone base, white walls and a corner turret, and the keep behind on its own curved base: three or four storeys, gables two and one on all four sides, a rounded one on some, paired barred windows, black boards or tiles on half of them, gold ends, pines and cherries. Landmarks now need a little more room, so a few stand elsewhere than before. Not floodlit.

**Identity:** white tower of stacked roofs, each storey with its own pointed or rounded gable, on a stone base that curves outward to the ground.
**Not this:** a white pagoda. The keep is wide, heavy and full of gables; the pagoda is thin and has none.

## References (kept: `refs/castle-keep/`, 4 pictures)
**No free photo of a keep was found that I may keep.** The main sources were measured drawings (south front, two cross sections, floor plans) in the city plan for rebuilding Nagoya's keep in wood, about 14 archive photos of Kanazawa's castle turrets, walls and gates, three in snow (previews, not kept), a small castle in the background of a print, and street views of castle walls.

| picture | what to take from it |
|---|---|
| `rubble-wall-close` | big stones of mixed size, small stones in the gaps, moss from the top, lean away from the road |
| `cut-stone-wall` | cut stone in rough courses, dark joints, bushes on top |
| `wall-ends-at-bridge` | the corner: long and short stones in turn, a clean sharp edge that curves |
| `low-moat-wall` | low flat-faced wall under trees round a palace park |

From the drawings and archive photos, in words: each storey's lower roof is short and carries gables: two rounded ones low down, one large pointed one in the middle above, a pair of pointed ones, then a single one: **the number changes 2, 1, 2, 1 from floor to floor**. Windows are small, in pairs, with vertical bars, level with the wall. A dark timber line runs up the corners in Kanazawa, and the lower wall there is dark tile squares with white joints. White plaster also covers the underside of the eaves. Fish ornaments stand on both ridge ends. Turret and long two-storey gallery sit on one continuous wall with a green moat below.

## What every real one does and ours doesn't (the brief)
1. **Curved stone base**: steep at the top, flat at the foot. **Ours is a straight cone.**
2. **Stones**: patchwork with corner blocks. Ours is one flat tone.
3. **The base is wider than the first storey only at its foot**: wall stands at the stone's edge.
4. **Gables on all four sides**, large, changing in number. Ours: one a storey on the front only.
5. **Windows on all sides**, paired, barred. Ours front only, square and dark.
6. **Roof edges lift at the corners**, eaves white below. Ours straight.
7. **It is never alone**: a gatehouse, a turret, a stretch of white wall on stone, a moat, pines. Ours stands on a field.
8. **Dark parts**: a boarded lower half (black castles) or tile squares. White-only is one kind.
9. **Top storey has a gallery or a row of windows** all round and the biggest gable on the short sides.

## Sizes (Nagoya's great keep, read directly from the city plan)
| thing | real | ours |
|---|---|---|
| ground to ridge | 48.0 m | about 24 |
| stone base | 11.9 m (19.6 from the moat floor) | 6 |
| base to ridge | 36.1 m | 18 |
| storeys, outside width by depth | 37.0 x 32.8, 37.0 x 32.8, 27.6 x 23.4, 21.2 x 17.0, 17.0 x 12.7 | 13.6 x 10, each 0.8 of the one below |
| storey heights | 3.9, 6.9, 7.6, 6.9, 4.4 | 3.0 each |
| eave overhang | 1.9 to 2.2 | 0.9 |
| lowest roof slope | 5.9 in 10, about 30 degrees | flatter |
| small keep beside it | 24.1 to the ridge, base 7.7, two storeys 26.0 x 17.9 and 17.8 x 9.9 | none |
| gallery wall between them | 2.9 high on a 6.9 base | none |

**So ours is the size of a small keep.** Smaller surviving keeps are 15 to 30 m high (from memory), so 24 to 30 is honest for a middle one.
Proportion for ours at 28 m: base 7; storeys 15 x 12, 15 x 12 (no step), 11.5 x 9, 8.5 x 6.5; heights 3.2, 4.2, 4.2, 3.4; roofs between; top roof 4.

## Colours
| part | hex as photographed |
|---|---|
| base stones | `#565558` `#48474a` `#3c393c`, single ones reddish and greenish |
| white plaster | near white in sun |
| tiles in glare | `#6b6864` `#4f4e4c`; look almost white from some sides |
| moat | `#5a653f` `#4c512a` |

**To start from:** stone `#8d877c`, `#79756d`, `#6a6862`, `#97886f`; joints `#4a4742`; plaster `#eeeae0`; boards `#2e2a28`; tile `#6b7075`; window bars `#3b3733`; moat `#4a5a45` (check when built); ornament `#c79a3c`, or green copper `#568a94` for the roofs of one kind. Greys and whites do not change in autumn.

## Joints
| where | what happens |
|---|---|
| wall to base | a dark sill line, boxes with floor slits hang over the edge |
| base corner | long blocks laid in turn, lighter |
| gable to roof | valley on both sides, white face, dark edge board, ornament below the peak |
| base to ground | straight into the moat, or into grass |

## Kinds (`hash(ch('keepKind'), K, side)`)
White 50 %, black-boarded lower halves with white strips 30 %, white with tile-square lower wall 20 %. Four storeys 60 %, three 40 %.

## Driver's view
75 to 130 m out: 28 m is 140 to 240 px, a storey 25 to 35 px, a gable 3 m wide 20 to 26 px (**worth building**), a window 0.6 m 4 px, a base stone 0.8 m 5 to 7 px, worth a patchwork of about 1.2 m facets. Trees hide the lowest third.

## Wet, snow, night, seasons
Snow: roofs vanish into white walls; only windows, gable edges and stone stay: keep dark edges strong. Night: floodlit from below is the usual look (from memory). Spring: cherries along the moat are the classic picture.

## How others simplify it
From memory: game and film versions exaggerate the base curve and gables, and cut storeys to three or four. Our look allows the same.

## Today (world.js `oldBuilding('castle')`)
**Works:** height class, white and stone contrast, gold ends. **Wrong:** the brief.

## Must not change
Landmark spacing, footprint 17 (the wall foot of 7 m base with 2.5 m curve makes 20 x 17: check against `l.w` first), draw order.

## Build brief, large to small
1. Base: four rings of points giving the curve, facets in four greys, corner blocks. 2. Storeys with the real step pattern (first two equal). 3. Roofs with lifted corners and white undersides. 4. Gables: pointed on two sides 2-1, on the other two 1-1, one rounded over the entrance. 5. Paired barred windows all round. 6. Boards or tile squares. 7. Top roof with ornaments. 8. Companions inside the footprint or as a second plot: low gate-turret, 15 m of white wall on a 3 m stone base, five pines.
About 1800; far version 450.

## Risks
Gables cut into roofs give flicker where planes meet: end them cleanly in the slope. Footprint growth. White on white in snow.

## Questions for the user
1. **Taller?** 28 to 30 m instead of 24. (I advise yes.) 2. White, black or both? (Both.) 3. Room for a wall and a turret beside it, that is a bigger site? (I advise yes, it does more than any detail.)

## Not found
A free photo of a whole keep; measurements of the smaller keeps.
Sources: City of Nagoya, basic plan for the wooden keep, chapter 6 (read directly: tables 6.1, drawings 6-24 and 6-68); Kanazawa City image archive (previews); Matsue City castle report (opened, no sizes in the part read); street views, `refs/castle-keep/credits.txt`.
