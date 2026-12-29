# Ramen stall, yatai (upgrade item 70)

Built 2026-12-28 (`src/world/town.js`, world.js). Researched 2026-12-28.

## Built
Only after dark: glowing sheets, hip roof, sign on top, cloth, dark figures on stools, lanterns, smoke, warm light on the ground.

**Identity:** a glowing tent-sized lantern on a dark pavement: low dark roof with a lit box sign on top, milky plastic sheets all round, people's backs as shadows inside.
**Not this:** an open cart under a flat board with nobody at it.

## References (no picture kept, no `refs` folder)
**No free-licence photo found.** I studied 16 night pictures of about 25 stalls in Fukuoka (Nakasu, Nagahama, Tenjin) on the prefecture tourism board's photo pages, `crossroadfukuoka.jp/business/photo/2389` to `2407`. They may be used free with credit after agreeing to terms, which also forbid passing them on: **that agreement is for the user to make, so I kept none and only describe them.** The user can open the page numbers below in a browser.

| page | what to take from it |
|---|---|
| 2399 | **the one to build from.** One stall alone on an empty wide pavement: hip roof, red-yellow sign box on the ridge, red curtain behind clear sheets, warm bulbs along the eave, red lanterns at the front corners, one sheet flung out sideways like a tail, black road round it |
| 2404 | two side by side, straight on: sheets pale gold, menu poster in the middle, pink-red lanterns at both ends, beer crate as a step |
| 2392 | open front: yellow curtain with huge black and red letters, five backs on a bench, wooden legs, roof edge just above the heads |
| 2401 | white curtain strips with writing under the eave, folding ladder and chairs leaning on the sheet, blue sign box |
| 2402, 2406 | the hut kind: wooden panels below, sliding windows above, dark green or cream; two people bending in at the hatch |
| 2389 | inside: bulbs, bottles, steam, everything within arm's reach |

## What every real one does and ours doesn't (the brief)
1. **It is closed in.** Clear or milky sheets hang from the roof edge to the ground on three or four sides. Ours is open.
2. **The whole body glows** from inside; shapes of people show through. Ours has one light strip.
3. **A lit sign box on the roof**, about 1.2 x 0.5 m, red, yellow, white or blue. Ours has none.
4. **The roof is a low hip with a wide edge**, not a flat board.
5. **People.** A stall without backs on stools is closed.
6. **The curtain is large and loud**: red, yellow or white with big letters, half a metre to one metre deep. Navy is for soba shops and sushi bars, less for these.
7. **It spills over**: crates, gas bottle, water tank, chairs, bicycle, a menu board, cables to a post.
8. **It stands on the pavement or a plaza edge, facing walkers**, not behind a wall. **Ours is inside the lot behind a 1.25 m wall**, so from the car the lower half is hidden.

## Sizes
| thing | real | source | ours |
|---|---|---|---|
| plan | up to 3.0 wide, 2.5 deep, seats and kitchen included | Fukuoka city rule, read | 2.9 x 1.8 roof |
| extra gear | within 5 x 3 m | same | none |
| pavement left free | 2 m | same | - |
| hours | 17:00 to 04:00 | same | dark only: right |
| seats | about 7 or 8 | search summary | 3 |
| eave height | about 2.0 to 2.2 m | by eye, against people | 2.33 |
| ridge | about 2.6 to 2.8 m | by eye | flat |
| sign box top | about 3.2 to 3.4 m | by eye | none |
| wheels | two, hidden behind sheets and boards when open | by eye, encyclopedia | 2, r 0.28 |

No written height was found in the rules or by search.

## Colours (from the night pictures)
| part | hex |
|---|---|
| sheet, brightest | `#f4e8cd` `#dcaf63` |
| sheet, middle | `#ceb084` `#99733f` |
| sheet near the ground | `#694621` `#3a240b` |
| red curtain lit from behind | `#cb6537` `#6d2614` |
| yellow curtain | `#d0ab49` with near-black letters |
| hut boards | `#182013` dark green, cream `#c2bfb3` |
| lantern | pink-red `#ec6549` to `#fbd49e` in the middle |
| roof | near black, `#2a2622` |

## Joints
Roof edge to sheet: a pole with clips, bulbs just behind it. Sheet to ground: loose, folds outward, weighed down with crates. Sign box to roof: two short legs. Cart to ground: wheels chocked, legs folded down. Cable: from the sign up to a pole or a box on the pavement.

## Kinds (`hash(ch('yatai'), t.i0, side)`)
1. **Sheeted stall** 60 %. 2. **Open front with a long curtain and bench**, sheets at the sides 25 %. 3. **Wooden hut with windows** 15 %. Sign colours: red-yellow, white with black, blue with white, yellow.

## Driver's view
At 60 m it is a warm patch 18 px high and 20 wide with a coloured dot above. At 20 m 100 px with the sign: shadows and lanterns read. The eye finds it because it is **warm while konbini and street lamps are cold**. Details inside are never seen for more than half a second: silhouettes, not faces.

## Wet, snow, night, seasons
Rain: sheets all closed, drops shine, gold reflection on the pavement: the best picture of all. Snow: a cap on the roof, steam from the vent. Winter: all sheets down. Summer: front open. Day: gone, or a folded box under blue sheeting at the kerb.

## How others simplify it
From memory: older films and manga use the small pushed cart with one red lantern and one customer in a pool of light on an empty road. That is a different, lonelier object, and ours is nearer to it. See question 1.

## Today (world.js, inside the `lot` branch)
**Works:** night only, warm strip, two red lanterns, stools, size. **Wrong:** the brief. No letters, no people, no steam.

## Must not change
Drawn only in `nightProps`, `nightGlow`, `nightLight` (visible above 0.35 lamps). The 60 % draw and its place in the `tr()` order. Pavement clear enough that nothing sits in the car's collision line.

## Build brief, large to small
1. Lot front opened for it (no wall for 5 m), stall 1.5 m behind the pavement edge, long side to the road. 2. Hip roof 3.2 x 2.6, eave 2.1, ridge 2.7. 3. Sheets: 8 to 10 tall facets a side, slightly folded, glow brightest at the top third, darker towards the ground (vertex colours on a night-glow material). 4. Four to six dark figure shapes just inside: head, shoulders, stool. 5. Sign box, lettered with plain words (ラーメン, おでん, ぎょうざ), no real shop's name. 6. Curtain behind or under the eave. 7. Five bulbs, two lanterns. 8. Crates, gas bottle, bench, leaning ladder, cable. 9. Steam: two or three slow pale puffs only if a cheap way exists already. 10. Warm fan of light on the ground.
About 700 to 1000 triangles, night only.

## Risks
Glow over dark figures: figures must be drawn in front of the glowing sheet, not behind it, or they vanish. Bloom can wash out letters. A new texture for letters: one shared small sheet for all stalls.

## Questions for the user
1. **Fukuoka's glowing tent, or the lonely old pushcart with one lantern?** (I advise the tent in town and the pushcart, rarely, in a lay-by on the pass.) 2. May there be people as still dark shapes? There are none elsewhere in the game as far as I saw. 3. Will you look at the tourism board's photo terms yourself, if you want pictures kept in the project?

## Not found
Free photo; heights; a drawing of the folded cart; daytime state.
Sources: Fukuoka city stall rules (`city.fukuoka.lg.jp/keizai/yatai`), read; Fukuoka Prefecture Tourist Association photo pages, viewed; Wikipedia "Yatai (food cart)", read; seats and hours also in search summaries.
