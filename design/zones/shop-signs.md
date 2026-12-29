# Shop signs, vertical signs, billboards (upgrade item 73)

Built 2026-12-28 (`src/world/city.js`, world.js). Researched 2026-12-28. The buildings: `shop-buildings.md`. Roof boards also stand among `rooftops.md`.

## Built
One picture with 49 invented signs: bands, floor boxes, tall signs, roof boards; stacks of boxes up the edge, standing boxes, boards and banners at foot level. Duller by day, bright by night, a few dead. Light on the walk before open shops.

**Identity:** light boxes of many sizes stacked up a building's edge like books on end, over a bright band across each shop; big plain letters, few colours each, no two alike.
**Not this:** one coloured plank on every building with the same seven words.
**Rule from the brief:** no real name, logo, mascot or livery may be copied. The kept pictures show real ones for shape and layout only; `credits.txt` says so.

## References (kept: `refs/shop-signs/`)
About 40 useful street pictures from Panoramax (CC BY-SA 4.0), and the Tokyo sign rules read directly.

| picture | what to take from it |
|---|---|
| `dusk-stacked-signs` | **the one to build from.** White box 0.8 x 4 m with black letters; beside it stacked cubes, one per floor; a thin green one with a telephone number; a lit band across each shop; a front with paper lanterns in orange |
| `dusk-sign-row` | the same street end-on: eight or more side by side, all starting well above heads, at different heights |
| `dusk-round-lamps` | round lamps up a front, a tube-letter sign in red, strips of bulbs |
| `daylight-sign-column` | by day: white and red painted columns, a bit dirty, letters clear, no glow |
| `cloth-banner` | red cloth banner on a pole, plastic sandwich board, menus in frames |
| `stair-mouth-night` | a stair with a lit board over it, a tall menu light, a small standing light box on a mat |
| `driver-floor-numbers` | from the road: a red front with floor numbers 3F, 4F, 5F as big as windows |
| `driver-wall-board` | a wall-sized board with one huge number: it reads from 80 m; nothing else does |
| `green-light-shop` | cheap printed strips over a shop, bluish tube light on goods outside |

## What every real one does and ours doesn't (the brief)
1. **A stack, not a plank**: one projecting frame carries a box per floor, each a different shop; a few are blank white.
2. **Four levels**: roof board; projecting stack; band over the shop; things at foot level (board, banner, menu light). Ours has the first two.
3. **Bright field, dark letters** more often than the reverse: white, yellow, pale green first; then red, black, blue.
4. **Letter size is one thing per sign**: huge, with a small second line.
5. **They are boxes with depth**, thin metal edge, bracket, a gap to the wall. Ours is a plank with a picture on each side: near enough.
6. **By day they are dull.** Lit ones only glow after dusk. Ours shine at full strength at noon.
7. **They thin out** away from the centre: ordinary streets have one small one per building.

## Kinds of layout (generic; invent every word)
| kind | shape | layout | usual colours |
|---|---|---|---|
| floor stack | 0.8 to 1.0 wide, boxes 0.6 to 1.2 high | one word or a round mark in each | each its own |
| tall single | 0.8 x 3 to 6 | letters one under another, small round mark on top | white with black; red with white |
| shop band | full width x 0.8 to 1.2 | big word, small line, round mark left | yellow/black, white/red, wood/black |
| eating place | band as boards, paper lanterns, short cloth curtain | brush letters | brown, black, warm light |
| clinic, chemist, school | plain box | word and an arrow or cross | white with green or blue |
| parking | small square | one white letter on blue, or price lines | blue; yellow with black |
| price wall | whole wall | one number and one word | red and yellow |
| roof board | 6 to 10 x 2.5 to 3.5 | one word, one colour field | any |
| standing box | 0.5 x 1.2, on the walk | round picture, three words | white, lit |
| cloth banner | 0.45 x 1.6 to 1.8 | letters down | red with white |

## Sizes
**Read directly** in the Tokyo government's sign guide (2026 edition): a projecting sign reaches at most **1 m over the road land and 1.5 m from the wall**; its foot at least **3.5 m above a walk** (2.5 if it sticks out no more than 0.5), **4.5 m above a road with no walk**; its top at most **52 m** up (33 in housing zones). On a roof: no higher than **two thirds of the height it stands on**, and not past the walls. On a wall: at most **100 square metres each** in shopping zones, **three tenths of the wall** all together, not over windows. A sign on its own post: 10 m high, 13 for a shop's own name.

| thing | ours | against the rule |
|---|---|---|
| projecting sign | 1.2 deep, foot at 3.6 | sound; 1.35 m from the wall, within 1.5 |
| length | up to 11 m, one piece | real ones are that long only as stacks |
| roof board | up to 8 x 3, on two legs | sound; too bare |

By eye: box 0.15 to 0.3 thick, standing board and banner sizes above.

## Colours (sampled light / middle / dark)
Lit white at dusk `#a0bfc2` `#a6b7b1`; green box `#acd6d5` `#15d100` `#03b401`; orange front `#ff9621` `#c0670d` `#573f27`; tube red `#fa0347` `#8b2d47`; yellow band by day `#f6f159` `#dcd32e`; blue print `#313a71` `#202c68`.
**By day** use about 80 % of these strengths; let night bring the glow. Pure green `#15d100` is rare: one in a street.

## How it meets building and ground
Two or three steel brackets to the wall, the stack 0.1 to 0.2 m off it; cable down the wall. Standing boxes and banners stand on the walk within 0.6 m of the front, on a square weight, never in the walking middle or near the kerb.

## Driver's view
Projecting signs face the driver: the best-placed thing in the street. At 1.05 m wide: 11 px at 60 m, 23 at 30. A letter 0.7 m high is 8 px at 60 m, 15 at 30, so a word is read from about 40 m. Bands and wall boards face across the road, seen at a slant: colour only. A roof board of 3 m is 19 px at 100 m. At speed: **colour blocks at different heights, one or two readable words.**

## Night, seasons, weather
Night is their hour: even light across the face, spill on wall and walk, one in ten dark or flickering (flicker off by default). Rain: long colour streaks in the wet road, worth more than any sign detail. Snow: a line along the top of each box. Sale banners in July and at New Year; lanterns for summer festivals.

## Today (`world.js`: `adMat`, `billboardMat`, `kanbanMat`, `adSign`, `roofBoard`)
Eight roof boards and seven tall signs, each with a plain word for a kind of shop (ramen, karaoke, coffee, chemist...), a 4-pixel frame, one heavy font. No real names: right. Material ignores light, so always full brightness. Each face is its own mesh (two per sign). **Works:** the placing, the generic words, the bracket of colour. **Wrong:** the brief.
**A question of language:** the user's rule "English only" is about the game's own screens; these Japanese words are scenery and were left in place earlier.

## Must not change
No real brands, ever. Draw order: `tr()` and `fr()` pick the words; new choices from `hash`. Signs must not hang over the carriageway: the front is 2.35 m from the road's edge, so 1.35 m is safe. Reused materials must stay in the `shared` list.

## Build brief
1. One picture sheet (2048 x 1024) with about 40 invented faces in the ten layouts, and one mesh per chunk using parts of it: fewer draw calls than now. 2. Stack builder: frame, 3 to 7 boxes, sizes varied, some blank. 3. Bands over shops (item 72 leaves the space). 4. Foot-level pieces: standing box, sandwich board, banner in two bent facets, menu light. 5. Roof boards on real frames (item 74). 6. Day and night strength from the climate; soft pool of colour on the walk from the nearest few only. 7. Density by city and by distance from its middle.
Words: made up of shop kinds and invented place names (the game's own city names).

## Risks
Small text shimmers: mipmaps, no line under 0.06 m on the face. Too many colours fight with traffic lights and the player's car: keep one bright sign to three plain. Glow pictures and bloom: cap white at about 90 %. An invented name can match a real shop: use kinds and place names, not people's names.

## Questions for the user
1. Japanese words on scenery signs as now, or some in English letters too? 2. May one or two of the user's own jokes or car-club names appear? 3. How loud: one neon street in some cities, or all moderate?

## Not found, and thin places
Few rain-at-night street pictures; no snow. Real sizes of sign boxes come from the rules and by eye, not from a maker's list.
Sources: [Tokyo outdoor sign guide, 2026](https://www.toshiseibi.metro.tokyo.lg.jp/documents/d/toshiseibi/kou-siori2026-all_booklet) (read directly, pages 12 to 19); `refs/shop-signs/credits.txt`.
