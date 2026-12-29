# Sky, sun, moon, clouds

Built 2026-12-28 (`src/world/sky.js` (new), climate.js, index.html). Researched 2026-12-28. Costs draw on `design/performance/shading.md`. Nothing has been timed.

## Built
Clouds are low-poly shapes, not noise: level bases, heaped tops, rows shrinking to the horizon by true perspective, one draw of about 20k facets sorted once. Three flat tones from the hour (orange and violet at sunset, dark with a pale rim at night). Fair heaps, long banks when cloudy, a 10 km heap out to sea on summer afternoons and in storms, combed streaks in autumn, a grey ceiling with level bars in rain and snow. They drift, and they stop the god rays by themselves. Sun and moon 2 degrees, one soft glow, eight moon phases (one a night, moonlight unchanged), stars of three sizes, a pink band opposite a low sun, a drawn fork for lightning. Seen on seed 7 at every hour and in every weather but fog and blizzard.

**Identity:** a few flat bands of colour, and in them a few big clouds with level bottoms and heaped tops, lined up smaller and smaller to the horizon, lit on the sun's side in the sun's own colour.
**Not this:** hard rings round the sun; torn crumbs of cloud with ink round each; white clouds at sunset; a sky full of cloud down to a cut line, then bare; clouds that never move; a full moon in the same place every night.

## References (refs/sky/, details in credits.txt)
**About the photos.** Kept pictures are public domain or CC0. Many of the photos studied are on Geograph (CC BY-SA 2.0). Its robots
file turns away named crawlers; I found that only after the photos had been fetched. So no copy is kept
here, nothing more was fetched, and they are given as links to open by hand. Colours marked G were sampled from them.

| picture | take from it |
|---|---|
| fair-weather clouds over a bay, https://www.geograph.org.uk/photo/7263094 | **the one to build from, day.** Big ones overhead, each row smaller and closer, crowding just above the land; **flat grey bottoms all at one level**, white heaped tops; at least half the sky is empty |
| Gullane Sands, https://www.geograph.org.uk/photo/5718186 | a bank of cloud along the horizon, level bottom |
| storm cloud, https://www.geograph.org.uk/photo/3034790 | the tower: cauliflower top, dark blue-grey lower half, deep sky beside it |
| anvil at dusk, https://www.geograph.org.uk/photo/5652365 | one far cloud lit **salmon pink** against lilac sky, small dark bars in front of it |
| sunset clouds, https://www.geograph.org.uk/photo/5243473 and https://www.geograph.org.uk/photo/6650246 | **the ones to build from, evening.** Clouds orange-red where lit, dark brown-violet elsewhere, long and level; sky behind is the paler thing |
| rows of small cloud, https://www.geograph.org.uk/photo/6372177 | ripples run to a vanishing point: perspective does the work |
| mares' tails, https://www.geograph.org.uk/photo/4907714 | thin combed streaks, all one way |
| evening from a beach, https://www.geograph.org.uk/photo/7096002 | sky away from the sunset: blue-grey, a **pink band**, then grey at the horizon |
| moonlit lane, https://www.geograph.org.uk/photo/8417491 | the moon is tiny; sky deep blue, not black |
| sky-study-paris, cloud-photograph | dark undersides, bright edges toward the sun |
| cloud-bars-study, evening-cloud-bars, moon-river | cloud as a few level bars; print sky: strong colour at the top edge, blank middle, warm at the horizon |

100 sky photos fetched, about 70 of them truly of sky; some opened large, the rest judged from small copies.

**The game's own sky** was looked at by copying its shader's sums into a small offline program, not in the game. What follows about rings, crumbs and the cut line comes from that picture and must be confirmed on screen.

## What every real one does that ours doesn't (the brief)
1. **Clouds take the light.** Ours are 85 % white at every hour, so they are white at sunset. This is the biggest fault.
2. **Flat bottoms at one height, heaped tops.** Ours come from noise: no top or bottom.
3. **They shrink in rows to the horizon.** Ours stop at about 4° with a cut, over an empty strip.
4. **Few and large, with rest between.** Ours break into crumbs, each outlined in black.
5. **They move.** Ours are fixed: the shader has no time in it.
6. **One soft glow round the sun.** Ours has hard rings at about 6° and 10°.
7. **The sun and moon are small.** Ours are about 3.6–4.1° across; the real ones 0.53°.
8. **The moon has phases, and rises and sets.** Ours is always full, in one place.
9. **Clouds hide stars and moon, and at night are dark with a pale rim.** Ours are grey, brighter than the sky.
10. **Opposite the sunset there is a pink band** 10–20° up, over blue-grey. Ours has none.
11. **Weather has its own clouds**: grey sheet for rain, tower for storm. Ours only thickens the same crumbs.

## Real sizes
| thing | figure | source |
|---|---|---|
| base of fair-weather cloud | 500–1500 m in one temperate study; usually under 550 m, up to 2400 m | encyclopedia page |
| cloud rows | can run 480 km | same |
| high streak cloud | about 7 km up near the poles, higher elsewhere | same |
| pink band opposite the sun | 10–20° above the horizon | same |
| sun and moon | about 0.53°: 6 px at 720p; **ours 41–46 px** | general knowledge; ours worked out |
| a cloud 500 m wide with its base at 1000 m | 28° wide overhead, 9° at 3 km, 3° at 10 km | worked out |

## Colours, light / middle / dark (all G)
| what | colour |
|---|---|
| fair cloud top | `fdfeff / f7f8fd / eaeef7` |
| sky high, sky low | `6ca6e6 / 639fde / 5c98d7`, `e3ecf5 / a3d1ff / 99cffe` |
| storm cloud, lit side and dark side | `9a9a9a / 808485 / 5e6872`, `2f3f4f / 233040 / 16202c` |
| sunset cloud | `cc7600 / 923607 / 512719`, sky between `d6b37b / cba76d` |
| after sunset | cloud `f26f41 / 775e59 / 49515c`, sky `344758 / 2c4758 / 283e55` |
| away from the sunset | `a79aab / a097aa` high, `a7969e / 94949c` pink, `918b8d / 8b8589` low |

## Kinds
**Fair heaps** (clear day): 8–14 big, 20–40 small far ones. **Broken bank** (cloudy): long level shapes with gaps, the sky for god rays (111). **Sheet** (rain, snow): one grey ceiling, two or three darker level bars, no outlines. **Tower** (summer afternoon, storm): one or two, far out to sea or behind the hills, flat anvil top. **Streaks** (autumn, fair morning): thin combed lines, high. One kind at a time, at most two.

## From the driver's seat
Sky fills 35–50 % of the open road's picture (an estimate). Low sky, 0–20°, is where the driver looks: draw the clouds there and leave the zenith nearly bare. No cloud shape under about 20 px; no more than 5 with detail.

## Seasons and night
Spring: soft, few edges. Summer: towers. Autumn: streaks, rippled rows. Winter: low broken grey, or hard clear blue. Night: sky darkest overhead, a touch paler at the horizon; 150–300 stars in three sizes, none in haze; a faint pale rim on cloud near the moon.

## Prints, animation, games
Prints: a dark band along the top edge fading fast, blank paper, a warm band low; clouds as flat level bars. Animated film backgrounds love the huge summer tower with crisp, few lobes (from memory). No game was looked at for this sheet.

## What the game draws today
`makeSky`: full-screen shader. **Works:** flat printed bands of colour, the four hours' palettes, warm-lilac-blue evening, lightning flash. **Wrong:** 1 to 11.
**Must not change:** the four palettes, bands, the sun's direction and what depends on it (shadows, evening over the sea), the alpha 2 mark that god rays use, the sky drawn with no outline.

## Two ways to make the clouds
| | A: better noise in the shader | B: clouds as low-poly shapes (**recommended**) |
|---|---|---|
| look | still noise; flat bottoms hard to get | designed lobes, visible facets like the land, true rows |
| light | faked | each facet gets light, middle or dark by its side to the sun |
| cost per pixel | **8 noise look-ups on every sky pixel, also those later hidden by land** | plain colour under small cloud areas; the noise goes |
| draws | 0 more | 1 more, about 4,000 triangles, drawn right after the sky with no depth write |
| god rays | sky says "open" even where cloud is | clouds write alpha 1, so they block rays by themselves (check with `lens.js`) |
| motion | noise moves cheaply | one slow turn or slide of the group |

Shapes: 6 to 8 hand-shaped clouds of 60–120 facets each (lobes over a cut flat base), placed as copies with stretch and turn on rings at 2, 4 and 7 km, base heights by true perspective. Colour in the shader from three live tones.

## Build brief, large to small
1. Take the cloud noise out; put in B for fair and broken skies, all from a fixed seed.
2. Cloud colour from the hour: lit tone from sun colour, shade tone from `mid` and `zenith`; at night darker than the sky.
3. Sheet for rain and snow: grey in the sky shader with two or three level bands.
4. Glow: one smooth falloff, or steps so small that no ring shows.
5. Sun about 2° across (23 px), moon the same, with phase as a second dark disc: eight phases, one step each night.
6. Pink band opposite the sun at morning and evening.
7. Drift about 0.1° a second at most; faster in storm.
8. Stars in three sizes. Tower and streaks. Lightning as one drawn white fork in the far cloud, 0.15 s.

## Cost per frame
Today: every pixel of the screen pays colour, bands and two four-step noise sums (8 noise calls, 32 hash sums), even in a cedar wood where almost no sky is seen. After: colour and bands only, plus one draw. Expected to be **cheaper than today** in every view. To measure: dev switch, clouds on and off, at the open coast, in cedars, in a tunnel; if the figure is lost in noise, say so. `shading.md` option 1 (sky only where there is sky) still helps, but far less once the noise is gone; mind its sea trap.

## Risks
Facets smoothed by bloom or lost at small sizes; clouds in front of Fuji (they must lie behind it: draw order); wet-road mirror and split view must draw them too; a cloud over the sun must dim the disc and rays together.

## How to check
Turn full circle on the spot at each hour and each weather. Look for rings, cut lines, repeated shapes, flicker. Sunset: no white anywhere in the clouds. Then squint: car first, cloud last.

## Questions
1. Clouds as faceted shapes in place of the drawn noise? *Recommend yes.*
2. Ink round clouds? *Recommend none, or one thin broken line under the base only; leave it to the manga items (122–127).*
3. Sun 2° across, half of now? *Recommend yes; the real 0.53° would be lost.*
4. Moon phases by night count? *Recommend yes; keep moonlight strength the same so that night driving does not change.*

## Not found
Open photos of Japanese summer towers or of the sky over Fuji's coast.

## Sources
Encyclopedia pages on heaped cloud, high streak cloud, the pink band, the moon's apparent size; museums as credited; Geograph links; `index.html` (`makeSky`), `src/world/climate.js`, `src/render/lens.js`.
