# Nets, floats, crates, drums (upgrade item 88)

Built 2026-12-28 (`src/world/harbour.js`, `src/world/ports.js`, world.js). Researched 2026-12-28. Where the piles stand is in `harbour.md`.

## Built
Net heaps, tubs, crates, floats, pots and drums, set in one fisher's corner at a time; rows of small sheds; fish pens beyond the wall. Seen on seed 5 (m 1480 to 3424) by day, at night and in snow; rain not looked at. The whole harbour: frame 8.1/5.9/6.6 ms against 6.5/5.1/5.6, triangles 1.48M against 1.23M.

**Identity:** big soft heaps under sheets, strings of round floats, stacks of stackable tubs, all in groups by the owner.
**Not this:** neat cubes spread evenly over the quay.

## References (kept: `refs/harbour-gear/`, 6 pictures)
**Thin.** Five Japanese aerial photos and one French quay. They show the size, colour and placing of heaps well; **no free close photo of nets, floats or tubs was found**, so their shapes are from memory.

| picture | what to take from it |
|---|---|
| `dark-nets-and-frames` | best one: black heaps 5 to 8 m across on open concrete, one brown, two square float frames laid out for repair, a line of heaps along the quay wall |
| `gear-by-market` | dozens of pale round and square bundles in rows, with dark gaps between |
| `white-net-piles` | white heaps by the shed's end wall |
| `gear-behind-shed` | long timbers, frames and scrap in parallel lines |
| `fish-pens-offshore` | square floating pens, single and in rows of six, dots of buoys round them |
| `net-bin-on-quay` | green net bin with a net hanging over its side |

## What every real one does and ours doesn't (the brief)
1. **Nets are heaps, not boxes**: low, wide, sagging domes with folds, some under a blue or dark sheet held by ropes and tyres.
2. **They are big.** Ours is a 2.6 m block; real ones on open quays are 5 to 8 m.
3. **Nets are mostly black, dark brown or white**, then blue. Ours are green.
4. **Floats hang on a rope**, in strings or in a net bag. Ours are loose balls.
5. **Tubs stack inside each other**, with rims: the stack has a stripe every 10 to 15 cm.
6. **Things stand by owner:** one fisherman's heap, floats, tubs and drum in one group; then a gap.
7. **Anchors, poles with flags, traps, rope coils**: small things with strong shapes.
8. **Fish pens** lie offshore as squares on the water. We have none.

## Sizes
| thing | real | source | ours |
|---|---|---|---|
| net heap | 5 to 8 m across, 1 to 1.5 high | measured across on aerial photo; height from memory | 2.6 x 1.8 x 1.35 |
| bundle by the market | 1.5 to 3 m | measured on aerial photo | same class |
| float frame, ashore | 6 to 7 m square | measured on aerial photo | none |
| pen on the water | 10 to 20 m square | by eye on aerial photo | none |
| round float | 30 cm; small ones 10 to 20 | from memory | 0.64 across |
| tub | 60 to 120 cm, 30 to 60 high | from memory | 1.1 x 0.7 x 0.32 |
| drum | 58 x 88 cm | from memory | same |

## Colours
| part | hex as photographed |
|---|---|
| dark net | `#525964` `#4c535e` (hazy photo, darker in truth) |
| white net | `#b9bda8` |
| net bin | `#344d48` |

**To start from:** nets `#34383d`, `#4a3f38`, `#b9b8ac`, `#33587f`, sheet `#2f6ea3`; floats orange `#e8792a`, yellow `#e2b83a`, black `#2a2b2d`; tubs `#2d6fb5`, `#dd6a2e`, `#e9e6da`, `#2f8a8c`; drums `#2b5fa5`, `#b33a2e`, rust `#8a5236`. **All present greens change in autumn (nets `#2f6d4a` to tan, crates and floats `#3b9a5a` to orange): replace them.**

## Joints
| where | what happens |
|---|---|
| heap to ground | thin spread edge, a pallet corner showing, a wet stain |
| sheet to heap | rope across, tyres on it |
| float string | lies over the heap and trails off on the slab |
| tub to tub | rim over rim, top one tipped |

## Kinds (`hash(ch('gear'), j, n)`)
Net heap 35 % (a third of them under a sheet), tub stacks 25 %, floats in a string or bag 15 %, drums 8 %, traps in a stack 7 %, poles with flags 5 %, rope coils and anchors 5 %.

## Driver's view
10 to 38 m from the road: 1 m is 65 to 17 px. A 3 m heap is 50 to 200 px, a float 5 to 20 px, a tub rim 2 to 8 px. **These are the nearest things in the harbour after the rail**, so they earn real shape within 25 m.

## Wet, snow, night, seasons
Snow turns heaps into soft mounds: good. Rain darkens nets to near black. Nothing glows. In winter more sheets, in summer nets spread flat to dry.

## How others simplify it
From memory: a net is a faceted dome with two tones and a few rope lines; the floats' colour says "fishing" from far off.

## Today (ports.js `gearPile`)
**Works:** four kinds, sizes of tubs and drums. **Wrong:** the brief.

## Must not change
Footprint 2.8 x 2.2 m, `y1` 1.8, `r()` order. **Bigger heaps need their own new placing step after the old ones** (a `place('quay', ...)` with 5 x 4 m), which leaves all old positions alone.

## Build brief, large to small
1. Heap: 5 x 7 grid of points on a dome with random folds, two tones, flat facets. 2. Sheet kind with ropes and tyres. 3. Large heap as a new item, 0 to 3 a harbour. 4. Tub stacks with rims. 5. Float string of 8 to 12. 6. Traps, poles, coils, anchor. 7. A group of pens on the water, 6 to 12 squares, 150 m or more out, if the breakwater leaves room.
Heap 90 triangles, group 300, pens 60 each.

## Risks
Dark heaps with dark outlines become blobs: keep two tones at least 15 % apart.

## Questions for the user
1. Fish pens offshore? (I advise yes, cheap and very Japanese.)

## Not found
Close photos. Sources: aerial photos and one street view (`refs/harbour-gear/credits.txt`).
