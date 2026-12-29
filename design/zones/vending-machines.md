# Vending machines and can bins (upgrade item 49)

Built 2026-12-28 (src/world/rest.js, placed in world.js). Written 2026-12-28. The game was read, not run, for this sheet: look before building.

## Built
Three machines shoulder to shoulder on low blocks, one always the brown kind, the lit case (a drawn sheet: three rows of drinks over white price strips) filling the upper half, poster, coin panel and flap below, two bins with round holes. At night the cases light the pad in front. No real brands.

**Identity:** a row of tall cabinets shoulder to shoulder, each one strong colour, the top half a lit glass case with three straight rows of drinks and a
line of price tags under each row; below, a printed picture, a coin panel at the right and a long dark flap. At night the only light for miles.
**Not this:** white boxes with a coloured stripe on top and a small window in the middle.

## References (refs/vending-machines/, authors, licences and links in credits.txt)
About 35 frames near mapped machines and 6 photographs by one free photographer were studied; four kept. **Machines: good. Night by the road: fair.
Bins: none found clearly**, so the bin below is from memory. None shows a machine in a mountain lay-by.

| file | shows |
|---|---|
| brown-machine-front | **the one to build from**: whole front, square on. Brown wood-print cabinet of the "scenery" kind: right for a pass |
| two-pink-machines-by-a-car-park | how they stand: on two low concrete blocks each, a hand apart, facing the car park; printed all over, sides too |
| row-of-machines-with-people | eight machines against an old shop, people beside them for scale (their faces blurred by me); a wire bin; one machine leaning on worn blocks |
| lit-machines-from-the-road-at-night | how they look from the driving seat: a small, hard, white-blue row of lights |

## What every real one does and ours doesn't (the brief)
1. **The glass case reaches almost to the top** and takes the whole upper half and four fifths of the width. Ours is small, with a brand band above it.
2. **Three rows of ten**, packed tight, bottles above and cans below. Ours has three rows of six with gaps.
3. **A white strip with price tags and buttons runs under each row.** These three bright lines read better than the drinks. Ours has none.
4. **The whole cabinet is one colour or one print**, sides as well; not white with a stripe.
5. **Below the glass**: a printed poster at the left, coin and card panel in a red ring at the right, the flap low down, half to two thirds wide.
6. **It stands on feet or two blocks**, with a dark gap under it. Ours sits flat.
7. **The bin stands beside it**, one or two, with round holes.
8. A cable and a small pole with a meter somewhere near [from memory].

## Real sizes
| part | size | source |
|---|---|---|
| height | 1.83 m, all makes | [Suntory, summary], [Tokorozawa, summary] |
| width | 1.03 to 1.34 m for 20 to 42 kinds; one of 29 kinds is 1.18 | same |
| depth | 0.66 to 0.87 m; that one 0.73 | same |
| glass case | from about 0.88 to 1.76 m up; 80 % of the width | [by eye, brown-machine-front] |
| three rows | about 0.27 m apart | [by eye] |
| flap | about 0.30 to 0.46 m up, 0.55 m wide | [by eye] |
| coin panel | 0.75 to 1.0 m up, right side | [by eye] |
| gap between two | about 5 cm | [by eye, two-pink-machines] |
| blocks under it | 0.10 to 0.15 high, two per machine | [by eye] |
| fixing | bolted down against falling, by a standard | [Miyagi police, summary] |
| bins | at least one for each machine, plastic or metal | [Miyagi police, summary] |
| bin | about 0.35 to 0.5 wide, 0.4 deep, 0.9 to 1.0 high, two round holes of 9 cm | [from memory] |

## Values and colours
| part | measured | to start from |
|---|---|---|
| brown scenery cabinet, shade | `#4a2c24`, `#4f302d`, `#59382f` | `#5c3a2c` |
| pink print, shade | `#9c243d`, `#c9455c` | `#d8506a` with pale flowers |
| red | | `#c8202c` |
| case, day | pale, blue-white: `#babfc0` | `#dfe9ee` |
| price strips | | `#f4f4f0` with yellow or white tags |
| flap | `#767e80` | `#3a3f42`, steel edge `#8a9294` |
| bin | | grey `#8d9294`, blue `#2f62b0` or orange [from memory] |

## Joints
- **To the pad:** two concrete blocks or four steel feet with bolts; dark gap of 5 to 10 cm; leaves collect in it.
- **To the wall or fence behind:** 0.1 m clear.
- **To each other:** a 5 cm black line.
- **Cable:** up the back into a grey pipe.

## Kinds that differ in outline
full-width case (standard); narrow one; tall case with glass front and a lift inside; brown scenery kind for parks; one with a peaked rain roof over a
row [from memory]. For a pass: two or three machines, one of them brown, two bins.

## What the driver sees (1280x720, camera 2.2 m up)
- One machine is 1.8 m: 30 px at 40 m, 60 at 20. The case is 12 px high at 40 m: a white block with three brighter lines.
- Single drinks are 2 px at 40 m, 5 at 15: only a tremble of colour from the road. Parked in front, at 5 m, they are 14 px and must hold up.

## Wear, weather, seasons, night
Sun-faded reds, stickers half off, dead moths in the case, rust along the bottom edge, a machine a little out of line. Leaves and snow against the feet;
a cap of snow 0.1 m thick on top. **Night:** the case lights 1 to 2 m of ground in front, blue-white, and the front of the next machine; nothing else.

## Prints, anime, games
None in prints. In *Initial D* the drivers wait by machines at the top [from memory, not checked today]. Any lit machine in the dark says Japan at once.

## What the game draws today (world.js, "What stands in a lay-by")
| part | now | |
|---|---|---|
| place | in every Japanese lay-by, at one end on a concrete pad, facing the road, three in a row 1.15 m apart | **Works** |
| cabinet | 1.0 x 0.75 x 1.8 | **Right**; gap of 15 cm a little wide |
| colours | white with red, red with white, blue, yellow, green | Too clean and toy-like; no brown one |
| band | 0.22 high near the top | **Wrong** for a modern one |
| case | 0.84 x 0.64, middle 1.22 up, glowing, three shelves of six drinks | **Too low and too small** |
| price strips, poster, buttons | none | **Missing** |
| flap, coin panel, kick plate | there | **Works**; flap a little low |
| bin | 0.5 x 0.45 x 0.85, blue, white band, a dark square on the front | Hole should be round |
| solid | yes, by `world.solids` | **Keep** |
| England | a green round bin and a P board only | **Keep** |

**Must not change:** the pad, the machines' boxes in `world.solids`, one end only (the view stays open), the hash that picks colours.

## Build brief, large to small
1. Case 0.88 to 1.76 m up, 0.8 m wide; band gone. Three rows of ten drinks: bottles 0.22 high in the top row, cans 0.13 below.
2. Three white strips under the rows with small tags: the brightest lines on it.
3. Lower half: poster panel left, coin panel right with a red ring, flap at 0.38, all as thin boxes or one drawn sheet.
4. Colours: one brown wood, then red, white, blue, or a printed one with flowers. Same colour on the sides.
5. Feet 0.08 high, dark gap.
6. Drinks could be **one drawn sheet** for the case instead of 90 boxes. At 5 m the sheet reads as well and costs 2 triangles. Boxes only if the player can walk up.
7. Two bins, round holes, one a little askew.
8. Night: the case glows; a pale patch on the pad in front, 2 m deep. Reuse the lamp pool look.

## Risks
- Shimmer: price strips are 1 px at 60 m. Keep mipmaps.
- Glow in daylight: the case is lit by day too, but must not burn white.
- Brand names and logos: draw none that are real.

## Ask the user first
1. Two or three machines, and one always brown?
2. Drinks as a drawn sheet, or modelled one by one as now?
3. The light on the ground in front at night: yes?
4. Bins: keep blue, or grey?

## Not found, or thin
- A clear picture of a can bin; machines in a mountain lay-by; the ground lit by one at night. Suntory's own page refused to open; its sizes come from
  a search summary.

## Written sources
- [Suntory, summary] suntory.co.jp standard machines: sizes, seen in a search summary only; the page refused (403).
- [Tokorozawa, summary] city.tokorozawa.saitama.jp, kosodate_vending1.pdf; [Miyagi police, summary] police.pref.miyagi.jp, 04_shiyousho.pdf. Summaries only.
