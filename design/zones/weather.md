# Rain, snow, fog, lying snow, petals and leaves

Built 2026-12-28 (src/world/weather.js, climate.js, world.js (snowOn, WET_FRAG)). Researched 2026-12-28. Costs draw on `design/performance/weather-effects.md` (option numbers below are its own). Nothing has been timed.

## Built
rain, snow, petals and leaves are placed in the vertex shader (nothing sent each frame) and stay out of tunnels; rain leans with the car up to about 65 degrees and thins straight ahead; rings on the wet road; snow lies in hard-edged patches that draw back; two wheel tracks a lane; mist sheets over the valleys on still mornings; far slanting showers. No frame cost measured in any weather. Not built: snow lips on roofs, leaves in gutters.

**Identity:** weather is seen in what it does to the land first (tone, distance, wet, white), in the falling things second.
**Not this:** straight thin lines hung round a moving car; one even fog; a road as white as the field; a thin white film on everything; square pink dots.

## References (refs/weather/, details in credits.txt)
**About the photos.** Kept pictures are public domain or CC0. Many of the photos studied are on Geograph (CC BY-SA 2.0). Its robots
file turns away named crawlers; I found that only after the photos had been fetched. So no copy is kept
here, nothing more was fetched, and they are given as links to open by hand. Colours marked G were sampled from them.

| picture | take from it |
|---|---|
| driving-rain (Hiroshige) | **the one to build rain from.** Bundles of long lines at one steep slant; trees behind in two flat greys |
| sudden-shower | thin dark lines at two slightly different slants; far bank one flat grey shape |
| rain-white-lines | rain light over dark things: it shows only before the dark |
| night-rain-pine | broad upright bars of tone, few single lines |
| shower on its way, https://www.geograph.org.uk/photo/5498962 | **a far shower: flat blue-grey curtain from cloud to ground, one soft slanting edge**, hills behind it gone, bright sky beside it |
| flooded road, https://www.geograph.org.uk/photo/3873241 | water lies in sheets along the edge, mirror-flat, with ragged ends |
| foggy road, https://www.geograph.org.uk/photo/7394832 | grey, no blue; verge colour holds longest at the near edge; road fades to nothing at about 100 m |
| valley fog, https://www.geograph.org.uk/photo/7333383 and https://www.geograph.org.uk/photo/7665834 | **a level white layer with a hard flat top**, land standing out above |
| morning-mist (Hiroshige) | mist drawn by leaving things out: near figures full, all else flat grey |
| lane in thaw, https://www.geograph.org.uk/photo/4794948 | **the one to build road snow from.** Two dark wheel tracks, a white strip between with footprints, white edges, green showing through on the verge |
| street in snow, https://www.geograph.org.uk/photo/2202952 | car tops, roofs and hedges thick white; walls dark: white lies only on tops |
| iced branch, https://www.geograph.org.uk/photo/3305899 | snow as a pad on the upper side, with an underside in shade |
| last patches, https://www.geograph.org.uk/photo/3377929 | melting: isolated patches in hollows and shade |
| evening-snow, snow-canal | black sky at the top, land white, round flakes few and large |
| fallen blossom in a street, https://www.geograph.org.uk/photo/7338986 | **petals thick on the pavement and gutter, thinner on the road, the car's own path swept** |
| blossom under a tree, https://www.geograph.org.uk/photo/6147392 | a pink disc as wide as the crown |
| maple leaves, https://www.geograph.org.uk/photo/4774485 | flat overlapping shapes, many colours at once, not one orange |

139 weather photos fetched; about 90 useful; some opened large, the rest judged from small copies. Falling rain itself hardly shows in any photo: that part leans on the prints.

## What every real one does that ours doesn't (the brief)
**Rain.** (1) From a moving car it comes **at** you. Real drops fall at 2 m/s (drizzle) to 9 m/s (largest); at 100 km/h (28 m/s) they lean 70° or more. Ours lean only with the wind and fall at 17 m/s. (2) It strikes: rings in puddles, a pale mist over the road, spray behind cars. Ours vanishes. (3) Far showers. None in ours. (4) It shows against dark things only.
**Fog.** (5) It lies in layers with a flat top. Ours is one even distance fade. (6) It is grey-white, a little warm at dawn.
**Lying snow.** (7) It lies on tops, with an edge and thickness. Ours is a blend by slope, so half-tones appear. (8) Roads show wheel tracks. Ours is even white, but on dirt. (9) It melts in patches: road, then south slopes, then verge; hollows and shade last. Ours fades everywhere at once.
**Snowfall.** (10) Near flakes large and few, far ones a grey veil. Ours are all one size.
**Petals and leaves.** (11) They turn, slip sideways and flash; ours are square dots of one colour. (12) They rush up over the car and swirl behind it. Ours drift by. (13) They gather in gutters and corners, and the road's middle is clear.

## Real sizes
| thing | figure | source |
|---|---|---|
| drop, drizzle and large | 0.5 mm at 2 m/s; 5 mm at 9 m/s | encyclopedia page |
| snowflake clumps | up to 75–100 mm reported; single crystals to 18 mm | same |
| fog | sight under 1 km; above that it is called mist | same |
| valley fog | a layer up to a few hundred feet (about 100 m) deep, late autumn and winter nights, thickest just after sunrise | same |
| blizzard | sight under 400 m, wind 16 m/s or more, three hours | same |
| petal, maple leaf | about 15 mm; 50–70 mm | general knowledge |
| snowflake fall | about 1–2 m/s | general knowledge; ours 1.3–3.3 |

## Colours, light / middle / dark (all G)
| what | colour |
|---|---|
| far shower, bright sky beside it, land under it | `87afd2 / 7aa0c5 / 6a96c3`; `d8ebf9 / b4d6f1`; `768d9f / 2f689d / 235787` |
| foggy air, verge, road | `b5b6b8 / b0b1b3 / a8a9ab`; `5b562e / 4a4728 / 3d371f`; `5d5d5b / 565654 / 4e4e4c` |
| old snow on a road, wheel track | `cccdcf / bec1c6 / 94989b`; `363530 / 302d28 / 2a2722` |
| fallen petals on grass | `c1a7c4 / a498a6 / 827787` |

Note: petals on the ground are lilac-grey, not pink; road snow is grey, not white.

## Kinds
Rain: **drizzle** (veil, few lines), **rain**, **downpour** (bundles, spray, far curtain). Snow: **big slow flakes**, **blizzard** (small, near level). Fog: **valley layer**, **sea fog bank off the water**, **thick all round**. Snow cover: **fresh** (all tops), **driven** (tracks), **old** (patches).

## From the driver's seat
A petal of 15 mm at 5 m is 2 px; a leaf of 60 mm is 8 px. So petals must be drawn about 60 mm to be seen (ours are 80 mm). Snow thickness of 0.15 m on a roof edge at 40 m is 2.4 px: enough for a white edge and a shade line. Tracks 0.3 m wide at 20 m, seen at a low angle, still give a clear dark line.

## Prints, animation, games
Prints: bundles of lines at one slant, flat greys, few large flakes. Animation: speed is told by the change of slant (from memory). No game was looked at for this sheet.

## What the game draws today
Works: easing of weather, rain darkening the road, wet mirror, morning mist by season, petals only near cherries, petals lying under cherries, grip tied to all of it. **Must not change:** the grip rules, chances of weather, dry tunnels, readability of the road at speed, petals only by cherries.

## Build brief, large to small
1. **Lying snow with a hard edge.** One threshold on slope plus a facet noise: white or not, two whites (sun, shade). On melting, the threshold moves so patches shrink into hollows and shade.
2. **Road in snow:** two tracks per lane in each direction, darker and wetter, from the road's own across value as dirt already does; edge banks. Grip unchanged unless asked.
3. **Snow on made things:** roofs, walls, rails, sign tops and branch pads already facing up get the white; a 0.1–0.2 m lip on roofs only.
4. **Fog layer:** a height term in the fog, flat top at a level per valley, two steps. **Or** 3–6 long flat sheets of mist per chunk in still mornings. Try the sheets first: no change to every material.
5. **Far shower:** one to three flat slanting curtains, hung under the cloud (109), over sea or fells.
6. **Rain:** move to the vertex shader; add the car's own speed so that lines lean and lengthen with it (cap the length); two sizes; draw in loose bundles. Strikes: small flat rings on wet road within 25 m.
7. **Snowfall:** same shader; near flakes larger and few, faceted (six-sided), soft texture dropped.
8. **Petals and leaves:** small folded pieces of 2 triangles that turn; three to five colours; pushed by the car's passage. Leaves in gutters, thinner on the driven line, wet ones flat and dark.

## Cost per frame
| part | today | after |
|---|---|---|
| rain | up to 4,200 lines moved in JavaScript, about **100 KB sent every frame** in full rain, one draw | one draw, almost nothing sent (option 1) |
| snow | 3,600 points, about **43 KB** a frame | same saving |
| petals | 700 points, about **8 KB, worked out and sent even when hidden** | 400 pieces of 2 triangles, nothing sent, off when not in season (option 3) |
| road strikes | none | one draw, about 300 rings, vertex shader |
| lying snow, tracks | already in the ground shader | one noise read more; ground covers most of the screen, so **measure this one** |
| mist sheets | none | 3–6 see-through layers: pixel cost where they overlap; keep to 2 deep |
| fog with height | in every fogged material | a few sums per pixel everywhere, and all programs compile again: the reason to try sheets first |
| far curtain | none | one draw |

Do the shader move first with the look unchanged, measure, then change the look. Rain and snow should also be shown once at warm-up (option 2), or the first shower may hitch. Drops in tunnels need the replacement for `cover()` given there.

## Risks
Leaning rain at speed can turn into a tunnel of lines and hide the road: cap at about 65° and keep it thin near the middle of the view. White road and white field: tracks and posts must guide the driver. Mist sheets cut hard where they meet land: end them inside the slope. Wind times total time makes drops jump: keep a running offset. Mirrors and split view need their own camera value.

## How to check
0, 100 and 200 km/h in rain, day and night, in and out of a tunnel. Snow: from first flakes to last patch, sped up. Fog: from above and inside the valley. Frame time before and after on the same stretch, in rain.

## Questions
1. Rain that leans with the car's speed? *Recommend yes, capped; it is the strongest single change.*
2. Dark wheel tracks on snowy roads as looks only, or with more grip? *Recommend looks only for now; grip belongs to `car-physics`.*
3. Valley fog as sheets first? *Recommend yes.*
4. Leaves everywhere in autumn, or only near trees that shed them? *Recommend near trees, as with petals.*

## Not found
Open photos of a Japanese mountain road in heavy snow or in cedar-forest rain; measured speed of falling petals. The well-known film title about petal speed is no measurement.

## Sources
Encyclopedia pages on rain, snow, snowflakes, fog; museums as credited; Geograph links; `src/world/climate.js`, `src/world/world.js`.
