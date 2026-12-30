# E7 "Lakeside": research and build brief

No project file was changed. Working files are in `/private/tmp/claude-501/s/698970227014/scratchpad/lake/`: scripts, `meas.txt`, and `mirror.png` (my own diagram).

**Tags**
- **[S]** page or document I read
- **[X]** search extract only
- **[M]** measured or calculated by me, from OpenStreetMap and about 3 m height tiles, or from the game's own formulas
- **[C]** the project's own code or sheets
- **[I]** my judgement

**Signs.** "Going out" means driving +z. The lake is then on the driver's left, next to the near lane. The hill is on the right.

## 1. What matters most

1. **Put the lake on the sea side (`VAL`), about 40 m above the sea, behind its own far fell shore.** Close both ends with the wooded spurs the tunnels go through. The distant fells, the Tor, the low sun and the driver's near lane are all on that side already [C]. On the land side the road would look like the top of a dam.
2. **Give the lake its own fixed level and the road its own authored height.** With the usual calming the road still wanders a median 17.8 m within one lake length [M], so it cannot stay by the water.
3. **A real lake road is rarely right at the water.** On the roads measured, only 0–3 % of the way is within 8 m of it [M]. Usually there is a 10–40 m strip of trees, grass or shingle. The wall straight at the water is the exception, so use it once and make it count.
4. **The memory is the crag corner:** 101° right at 28 m radius, rock on the inside, a low wall and deep water on the outside. The view bursts open there.
5. **The existing `canal` water cannot be scaled up.** Add a sibling material, `surf.lake`. For each pixel it tests the reflected ray against three upright "curtains" standing for the far shore. In my own small renderer that got 98.5 % of lake pixels right, with no second scene pass [M]. It has not been tried in the game or on a GPU.
6. **Paint the lake mostly the colour of the sky.** In the test view the mirror was 72 % sky, 15 % wood and 12 % fell [M].

## 2. Real lakes and roads

### Lakes [S]
Length km / greatest width km / greatest depth m / surface m above sea. Source: https://en.wikipedia.org/wiki/List_of_lakes_of_the_Lake_District

| lake | figures | lake | figures |
|---|---|---|---|
| Ullswater | 11.8 / 1.02 / 63 / 145 | Windermere | 16.8 / 1.6 / 64 / 39 |
| Derwentwater | 4.6 / 1.91 / 22 / 75 | Coniston | 8.7 / 0.73 / 56 / 43.6 |
| Thirlmere | 6.0 / 0.78 / 46 / 178 | Haweswater | 6.9 / 0.9 / 57 / 246 |
| Bassenthwaite | 6.2 / 1.1 / 19 / 68 | Wastwater | 4.8 / 0.82 / 76 / 61 |
| Crummock | 4.0 / 0.85 / 44 / 98 | Buttermere | 2.0 / 0.54 / 29 / 100 |
| Grasmere | 1.6 / 0.6 / 21.5 / 63 | Rydal | 1.2 / 0.36 / 18 / 53 |

**A lake just above the sea is real.**
- Loch Morar's surface is at 9 m. Its outflow is a few hundred metres long, and it has wooded islands [S] https://en.wikipedia.org/wiki/Loch_Morar
- Loe Pool, about 50 ha, sits behind a shingle bar [S] https://en.wikipedia.org/wiki/Loe_Pool

### Fourteen roads [M]
Only the parts within 120 m of the water are counted. Distances are from the road's centre line. Three figures are the 10th / 50th / 90th percentile unless the heading says otherwise.

| road | km | m to water | m over water (max) | grade % over 50 m, 50/90/99th | bends per km | bend radius, tightest 5 / 25 / 50 % | longest straight m | lake width m |
|---|---|---|---|---|---|---|---|---|
| Ullswater A592 | 5.6 | 12/22/54 | 1.8/3.8/11.1 (20) | 1.4/5.6/10.9 | 6.6 | 49/71/94 | 630 | 635/835/1039 |
| Derwentwater B5289 | 1.8 | 16/38/103 | 1.9/5.9/12 (15) | 1.6/4.6/6.8 | 3.8 | 69/86/100 | 555 | 302/1645/1795 |
| Thirlmere A591 | 2.9 | 28/56/87 | 10.7/11.4/23.7 (32) | 0.8/3.4/4.8 | 1.4 | 71/104/125 | 1600 | 375/490/585 |
| Thirlmere west road | 5.4 | 33/55/100 | 9.8/10.7/11.8 | 1.0/2.6/4.4 | 6.3 | 38/60/85 | 435 | 425/595/675 |
| Windermere A592 | 2.5 | 36/80/110 | 3/18/26 | 2.2/6.3/7.7 | 4.0 | 73/96/134 | 630 | 661/825/957 |
| Coniston east | 1.0 | 14/36/113 | 2.1/9.6/16.6 | 2.1/7.7/9.9 | 11.2 | 39/49/76 | 185 | 617/665/739 |
| Crummock B5289 | 2.6 | 12/62/97 | 4.1/7.8/20 | 2.3/6.4/10.1 | 10.5 | 34/58/79 | 545 | 583/825/975 |
| Buttermere B5289 | 1.2 | 19/85/104 | 7.5/24/31 | 2.7/11.4/16.2 | 13.0 | 42/61/98 | 180 | 505/555/671 |
| Bassenthwaite A66 | 8.2 | 19/49/91 | 3.7/4.8/11 | 0.4/2.9/– | 1.1 | –/112/146 | 2980 | 615/925/1075 |
| Wastwater | 4.7 | 18/37/96 | 3.5/8.7/16 | 2.2/6.0/8.3 | 9.1 | 38/60/84 | 480 | 505/695/785 |
| Haweswater | 5.7 | 36/64/98 | 2.6/12.6/29 | 4.2/–/– | 7.7 | 49/71/86 | 480 | 195/595/725 |
| Llyn Gwynant A498 | 1.6 | 12/27/60 | 0.9/3.7/12.5 | 2.1/7.1/9.5 | 4.3 | 56/65/75 | 670 | 155/360/475 |
| Rydal A591 | 1.2 | 13/40/74 | 1.9/4.3/7.3 | 2.1/4.6/6.0 | 9.7 | 69/83/92 | 170 | 125/335/364 |
| Loch Lomond A82 (comparison only) | 4.9 | 11/16/32 | 0.4/2.9/10 | 2.9/8.4/13.2 | 4.9 | 58/88/101 | 615 | 1145/1260/1525 |

**Weak spots in the table**
- Bassenthwaite is a dual carriageway, and its slip roads spoil the tightest bend figures.
- Haweswater and Wastwater include other small roads. Haweswater grades are unreliable.

**What it shows [M]**
- **Tightest real bends:**
  - Thirlmere west: 28 m through 86°, 33 m through 72°, 41 m through 117°
  - Crummock: 30 m through 89°. Wastwater: 29 m through 60°.
  - Ullswater: 47 m through 83°. Buttermere: 45 m through 71°.
- **Straights:** the median is only 20–150 m, with one long one per lake.
- **Mapped wall or fence on the lake side, within 9 m:** Thirlmere west 95 % of the way, Buttermere 69, Crummock 67, Derwentwater 51, Coniston 43, Ullswater 27. Mapping is uneven.
- **Trees mapped on the lake side:** Thirlmere 98 %, Bassenthwaite 74, Lomond 74, Ullswater 60, Coniston 53, Wastwater 15, Crummock 4. Both the wooded shore and the bare one are real.
- **Mapped speed limits:** Ullswater 60 (40 and 20 in the village), Borrowdale road 40, A591 40 and 60, Windermere 50.

### Crags cut by the road [M]
Hill height above the road at each distance from the centre line.

| place | water from centre | road over water | 6 m | 8 | 10 | 12 | 15 | 20 | 25 | 30 | 40 |
|---|---|---|---|---|---|---|---|---|---|---|---|
| **Stybarrow, Ullswater** (54.552, -2.9486) | 3.0–5.4 m | 5.4–6.1 m | 9 | 13 | 18 | 22 | 26 | 31 | 35 | 38 | 44 |
| **Hause Point, Crummock** (54.552, -3.2974) | 9–11 | 6 | 5 | 8 | 10 | 13 | 17 | 22 | 25 | 26 | 26 |
| Loch Lomond, Pulpit Rock (56.222, -4.696) | 11–14 | 4–7.6 | 7 | – | 10 | 12 | 15 | 18 | 23 | 26 | 31 |
| Derwentwater (54.574, -3.132) | 20 | 7.7 | 4 | 6 | 8 | 10 | 13 | 17 | 20 | 24 | 30 |

- Stybarrow stands at about 60–65° at its foot, and the road there is nearly straight. Hause Point has a 46 m bend beside it.
- The tiles smooth rock, so real faces are steeper than this.
- The game corner combines Stybarrow's section with a tighter bend of the Thirlmere or Crummock kind [I].

### Fells
**Hill side: median rise in m at 10/20/40/80/150/300 m from the road [M]**

| lake | rise |
|---|---|
| Ullswater | 2/4/8/14/24/51 |
| Derwentwater | 2/5/10/23/55/111 |
| Thirlmere | 3.6/8/16/34/66/146 |
| Crummock | 2.5/5/11/23/44/117 |

The steepest 9 m of hillside is 15–35° at the median and 25–49° at the 90th percentile.

**Far side: median rise in m at 50/100/200/300/500/800 m behind the far waterline [M]**

| lake | rise |
|---|---|
| Ullswater | 15/28/49/67/137/214 |
| Buttermere | 12/24/65/113/236/398 |
| Gwynant | 29/41/57/102/235/353 |
| Wastwater (the Screes) | 27/56/117/184/311/439 |
| Thirlmere | 7/20/64/117/204/224 |

### Islands [M]

| island | area ha | box m | ground above water m | to mainland m |
|---|---|---|---|---|
| Rampsholme | 0.70 | 148×70 | 2.1 | 252 |
| **Heron Island, Rydal** | 0.30 | 104×39 | 3.1 | 66 |
| **Norfolk Isle** | 0.13 | 51×33 | 4.0 | 230 |
| Wall Holm | 0.09 | 42×29 | 2.5 | 220 |
| Lingy Holm | 0.05 | 36×16 | 1.4 | 45 |
| Derwent Isle | 3.47 | 261×174 | 10.7 | 127 |
| Lord's Island | 3.33 | 251×178 | 7.2 | 62 |
| Hawes How | 2.41 | 193×167 | 19.9 | 83 |

- Peel Island has parallel ridges of rock along its length, with trees covering them "like a green tuffet" [S] https://en.wikipedia.org/wiki/Peel_Island,_Cumbria
- Derwent Isle's house is mostly hidden by trees [S] https://visitkeswick.com/explore/lakes/islands-of-derwentwater

### Boathouses, piers and boats
**Buildings**
- **42 buildings at the waterline [M]:** length 9.6/13/21.5 m and width 4.6/6.9/10.9 m (10/50/90th). Not all are certainly boathouses. The eight mapped as one run from 5.9×3.7 to 16.2×5.9 m, typically about 10×6.
- **An Ullswater boathouse:** slate rubble with some sandstone, corner stones, slate roof, lake entrance under a loggia [S] https://en.wikipedia.org/wiki/Listed_buildings_in_Matterdale
- **A Windermere example:** two storeys, wet dock, timber doors, outside stair, walkway [S] https://lakedistrict.gov.uk/wp-content/uploads/2026/02/2025_05_07-REPORT-and-PPT-06-7.2025.5066.pdf
- **Wray Castle:** slate rubble, L-shaped, stone quays, enclosed dock, corrugated iron roof [X].
- **54 piers [M]:** length 10/17/39 m, about 3 m wide. Steamer piers are 36–53 m.

**Boats**
- **Gondola:** 25.6 × 4.1 m, about 8 knots, mahogany saloon, gilded bow [S] National Trust page on the steam yacht's design and construction
- **Lady of the Lake (1877):** 29.8 m [S] https://www.ullswater-steamers.co.uk/about/our-steamers
- **Windermere clinker rowing skiffs:** almost 6 m, larch, four seats [X].
- **Windermere 17 ft racing class:** 17 ft at the waterline [X].

### Buildings and character
- **Ullswater:** large Victorian houses, now mostly hotels, in parkland with striking non-native trees running down to the water. Big boathouses are a strong feature. The lake is dark and brooding in wind, and genteel with coloured sails and steamers in sun [S] https://lakedistrict.gov.uk/wp-content/uploads/2026/01/11.-Ullswater.pdf
- **Thirlmere:** wind funnels down it and makes white horses and foam streaks while other lakes are mirror calm. Dense conifers [S] https://lakedistrict.gov.uk/wp-content/uploads/2026/01/10.-Thirlmere.pdf
- **Shores:** silty, shingled or rocky, sometimes meeting scree. Reed fringe, then wet wood, then dry oakwood. Oak, birch, sycamore, hazel, holly [S] https://lakedistrict.gov.uk/wp-content/uploads/2026/02/Lake-District-National-Park-Landscape-Character-Assessment-and-Guidelines-May-2021.pdf
- **A real lake-facing hotel form:** Glenridding House is rendered, square, two storeys, with corner stones and a hipped slate roof [S, Wikipedia, listed buildings in Patterdale].
- **Local building style:** green slate-stone walls, roofs with courses that shrink toward the ridge, and round slate-stone chimneys [X] https://www.lakedistrict.gov.uk/planning/planningpolicies/design-code/new-homes/identity

## 3. Hard question 1: how the lake can be there

### Recommendation: sea side, held up behind a far shore

| | lake on the sea side | lake on the land side |
|---|---|---|
| backdrop | three fell walls and the Tor are already there, bearings -0.3 to 3.35 rad [C] | nothing beyond the land [C] |
| evening sun | low over this side, so a glitter path and back-lit fells [C] | front-lit fells only |
| the sea | hidden by the far shore | 45 m below on the other side, so the road looks like a dam. Needs a second ridge to hide it |
| near lane | next to the water | across the road from it |
| code | new rows past the road's edge on one side | moor.js hill rows must be replaced as well |

### Why it works in the code [C]
- `mill.js` already owns its own columns out to about 146 m, through `own / ground / edge`. A new `lake.js` does the same, further out.
- `OFFS[VAL]` stops at 170 m, so the lake needs its own rows from about 5 m to 1,100 m.
- Past `NEAR`, land runs straight out in ±x. Lay the lake out in **world plan (x, z)**, not in distance from the road. Otherwise every bend bends the far shore.
- `liftY` squashes heights between the sea and 0. Use `drop() / real()` as mill.js does. The water must be its own `final` mesh, so it stays dead level.
- Distant fells are drawn relative to the camera, and stand behind the far crest without extra work.

### Section out from the wall straight [I, from the measured ranges]

| m from centre | what | height over the lake |
|---|---|---|
| 0–4.5 | carriageway | +2.4 |
| 5.2–5.8 | wall | top +3.3 |
| 6–7 | wall foot, thin shingle | 0 |
| 7–400 or so | water | 0 |
| about 316–482 | far waterline: world x 470 ± 35 | 0 |
| next 50–100 m | wood, trees about 13 m | +3 to +30 |
| next 300 m | fell at 25–35°, with two or three spurs | rising |
| 700–850 | crest | +60 to +190 |
| 850–1,100 | seaward face, coarse wooded crag, down to the sea | -40 |

**How far the opposite shore can be.** 300–500 m is best. Real cases are Rydal 335, Gwynant 360, Thirlmere 490 and Buttermere 555 m [M]. Clear-weather haze there is about 5–17 % [M], so it keeps firm shapes. Beyond about 600 m it gets thin and costly.

**Crest height.** 110–190 m stands 8.6–11.9° up from the wall road. The distant fells stand 9.0–10.6° up [M]. **Drop the crest to 60–120 m in two places** so the paler fells show behind.

**Looking back.** Terrain is kept only about 400 m behind (15 chunks at most) [C]. Build the far shore as one coarse mesh for the whole lake, kept until the car is well into the next stretch. Otherwise it vanishes in the mirror and when turning round.

### How the lake ends
- **Each end:** over the last 150–200 m the far shoreline curves in and the water narrows to a **reedy, shingled head** against a wooded spur. The spur runs from the tunnel's own hill to the far ridge, and its crest hides the sea.
- **One end:** a small stream comes in through alders.
- **Other end (optional):** a low stone weir and an outflow going out of sight behind the spur.
- **Never** let the sheet stop at a straight edge or in open view.
- **The seaward face must be drawn.** Neighbouring stretches will see it as a headland.
- **Neighbours:** sea-side land blends back to its usual section at the tunnels, as mill.js `hold()` does.

### The road's level outside the zone [M, from the game's own height formula]

| eased over | worst 30 m grade, median / 90th / max |
|---|---|
| 840 m | 5.5 / 8.3 / 10.1 % |
| **420 m** | 5.1 / 8.2 / 10.3 % |
| 140 m | 7.5 / 14.2 / 19.5 % (too steep) |
| the usual road, for comparison | 7.8 / 9.4 / 10.3 % |

**Ease over at least 420 m outside the tunnels.** The fishing cove brief needs the same mechanism, so build it once.

## 4. Hard question 2: drawing the lake

### Why not what exists [C]
- `surf.canal` darkens a strip within about 4.6 m of the far bank and ignores where you look from. On a 400 m lake that would be a thin line at the far edge.
- `render/reflect.js` is a whole second scene pass, 360 px high, with 300 m range. It is too short and too dear.
- `surf.sea` is a disc fixed at -44.6 m, with surf logic.

### Recommendation: `surf.lake`, one level opaque sheet per lake
1. **Reflect the view ray** at each pixel off a level surface.
2. **Test it against three curtains:** wood edge, mid slope, crest. A small data texture (about 256–512 across, 8 rows) holds each one's distance and height along z. Fill it from **the same functions that build the far shore**, so the two cannot disagree.
3. **Hard steps to flat tones:** sky, wood, fell. A fourth row, indexed by bearing, covers the distant fells.
4. **Cards:** up to four near things (island, boathouse, pine point, hotel), each a centre, a half width and one outline row.

**Accuracy against a full ray march, sky or land right [M]**

| curtains | lake pixels right |
|---|---|
| 1 | 86.7 % |
| 2 | 93.7 % |
| **3** | **98.5 %** (97.8 % with the right tone too) |

The remaining errors were small ragged bits far along the shore.

**Why a plain flipped picture is wrong.** Each reflected point lies straight below its original, but the further an object stands from the water's edge, the more of its lower part is cut off [S] https://eclecticlight.co/2023/05/24/hard-reality-6-reflections-in-the-landscape/ . The curtains handle this.

### Strength by angle: three hard steps
Share of light the water reflects, eye 3.6 m above it [M]:

| distance | 5 m | 10 | 20 | 40 | 80 | 160 | 320 |
|---|---|---|---|---|---|---|---|
| mirror | 4 % | 14 | 34 | 57 | 76 | 87 | 93 |

So use a dark see-into band to about 15 m, a half tone to about 40 m, and full mirror beyond.

### Look
- **Tones:** dark things reflect a little lighter, light things a little darker, both less strong in colour [X, painters' rule].
- **Calm:** clean mirror, with only a few thin level breaks near the shores.
- **Light wind:** edges break into level dashes and the image stretches downward. Reuse the `facets()` noise, stretched level.
- **Wind lanes and gust patches:** long flat shapes with **no mirror**, in one mid tone, lying along the wind. This does most to stop it looking like glass [I]. Streaks run with the wind and need it steady [S] https://blog.limnology.wisc.edu/?p=8406 . Lane spacing on lakes was not confirmed.
- **Low sun:** reuse the sea's sun road, at the lake's level. The path gets longer and narrower as the sun sinks. Gusts widen it and calm patches narrow it [S] https://psl.noaa.gov/outreach/education/science/glitter
- **Shore line:** one thin pale line where the far wood meets its reflection. No foam, no swell, no tide.
- **Ink:** outline the shore and objects, never the reflections [I].

**Fallback for single objects:** a flipped copy, as backdrop.js does. The lake would then have to skip writing depth and have no bed beneath it.

### How others draw it
- **LMS poster "Windermere from Bowness" and "Grasmere" (Norman Wilkinson, the latter about 1930):** lake in front, one small boat, fells rising behind [S, Science Museum Group pages].
- **LNER Ullswater posters (Littlejohns, Schabelsky):** lake with one mountain behind [S].
- **A Derwentwater poster:** trees, rocks and hills reflected in calm water [X].
- **Hasui's "Mt Fuji Reflected in Lake Kawaguchi":** dark pines framing a calm lake [X].
- **Forza Horizon 4's Derwentwater:** praised for the trees on the island, faulted for grass where the real shore has cobbles [S] https://racinggames.gg/article/forza-horizon-4-how-realistic-are-the-locations
- **Lesson [I]:** dark frame near, one small boat for scale, big light water, fells in two or three flat tones.
- **Not found:** any source on the technique of a flat-colour reflection.

## 5. The road, in metres

1,668 m long, about 13 chunks. The heading stays within -0.89 to +0.87 rad (limit 0.95) [M]. "Left" is toward the lake going out.

| m | going out | road over lake | what is there |
|---|---|---|---|
| 0–70 | out of the tunnel, straight | 9 → 8 | wooded spur, first glint between trunks |
| 70–126 | left 24°, R100 | 8 | reed head and stream below |
| 152–212 | right 34°, R74 | 7 → 6 | oak and birch, field wall |
| 212–256 | straight | 5 | trees close in on both sides, lake hidden |
| 256–308 | left 38°, R60 | 5 → 4 | out of the wood |
| 344–494 | long right 34°, R212 | 3 | shingle strip 10–30 m, alders, first full view |
| **494–684** | **wall straight, 190 m** | **2.4** | low wall, water at its foot, island off m 590 |
| 684–744 | left 56°, R45 | 2.4 → 4 | turns out toward the crag |
| 744–774 | straight under the crag | 5 | rock on the right |
| **774–840** | **CRAG CORNER: right 101°, R28** | **5.5** | rock inside, wall and deep water outside |
| 884–1034 | left 62°, R116 | 5 → 2.6 | boathouse bay |
| 1094–1150 | right 32°, R75 | 2.6 | pine point |
| 1150–1190 | left 36°, R48 | 2.6 | small shingle beach, boats drawn up |
| 1190–1300 | straight | 2.6 → 3 | jetty on the left, hotel on the right |
| 1300–1360 | right 40°, R63 | 3 → 6 | starts climbing |
| 1410–1470 | left 46°, R55 | 9 → 12 | the shelf |
| 1540–1598 | right 26°, R97 | 14 | top of the shelf |
| 1598–1668 | into the tunnel | 11 | wooded spur |

- Steepest 30 m is 8.0 % [M].
- **Rhythm:** wood (closed), sweep (open), wall straight (fast), crag (tight), bay (flowing), point (quick left-right), hotel straight, shelf (climbing).

**Cornering speeds at 0.9 g [M]:** R28 57 km/h, R45 72, R60 83, R100 107, R212 156.

**Seeing round the crag [M].** With rock 5 m inside the car's path you see 34 m ahead. With 8 m you see 43 m. So:
- Set the rock foot back at 7–8 m from the centre line, with a low ledge under 0.8 m in front.
- Put chevrons on the lake wall.
- Tell the AI and traffic about the short view.

**Both directions.** Distance over which each target is in view, ±36° of heading, hill blocking, no trees or walls counted [M]:

| target | going out | coming back |
|---|---|---|
| crag | 350 m | 630 m |
| boathouse at m 965 | **90 m only** | 376 m |
| island, 150 m off m 590 | 338 m | 486 m |
| pine point | 194 m | 264 m |
| jetty and hotel | 318 m | 166 m |

- **Move the boathouse to about m 1,020–1,050**, on the far horn of the bay, so it shows going out. I have not re-measured that position.
- **Lake as a share of the picture [M]:** wall straight 13–14 % both ways; crag corner 39 % out and 30 % back; shelf 0–7 % out and 11–18 % back.
- Going out, the crag is the big moment. Coming back, it is the shelf. To give the shelf a view both ways, swap its bends so it turns left (toward the lake) first [I], then re-run the heading limit.

### Cross-sections [I, built from section 2]
**Wall straight**
- No kerb. Grass or gravel edge from 4.5 m, wall 5.2–5.8 m.
- **Wall top 0.8–0.9 m above the road here.** From a 1.2 m eye in the near lane, 0.85 m lets you see water from about 33 m out; from the far lane, about 80 m. A 1.2 m wall hides the lake completely from that eye [M].
- Hill side: 1.5 m verge, field wall 1.2–1.4 m, bracken and oak.

**Crag corner**
- Rock foot 7–8 m, 60–65°, 25–30 m high by 15–20 m out, then easing under oak and heather.
- Lake side: wall 0.9–1.0 m, then a sheer 5.5 m stone face into dark water. No shingle.

**Boathouse bay**
- Lake side: a 10–40 m strip of verge, rough grass, alder and birch, shingle, reeds. Fence or low wall.

**Shelf**
- Road 9–14 m up, wall 0.9 m, wooded bank at 30–35° to the water. Leave gaps in the trees for the view.

**Hill side, everywhere but the crag**
- Rise 2/5/10/23/55/111 m at 10/20/40/80/150/300 m (Derwentwater's medians).

## 6. Scale table

| thing | size m | basis |
|---|---|---|
| lake wall | 0.5–0.6 thick, top 0.8–0.9 where the view matters, 1.1–1.2 elsewhere | [I]; no lakeside wall height found |
| crag | 25–30 high, about 90 long | [M] Stybarrow |
| island | 75 × 40, ground 3–4, trees 12–18, 130–160 off the wall | [M] ground, [I] trees |
| rock holm with two pines | 18 × 10, ground 1.5, 60–80 off the road | [I] |
| boathouse | 13 × 7, eaves about 4, ridge about 6.5, roof 35–40° | [M] plan, [I] heights |
| wet dock opening | 3 wide, 2.4 above water | [I] |
| small jetty | 17 × 2.5, deck 0.7 above water | [M] length, [I] rest |
| steamer pier | 36 × 3 | [M] |
| steam yacht | 25.6 × 4.1 | [S] |
| lake launch | 29.8 long | [S] |
| rowing skiff | 6 × 1.4 | [X] length, [I] beam |
| sailing boat | about 8 long, mast about 9 | [I] |
| hotel | 22 × 12, two to three storeys, hipped roof, ridge about 11 | [I] |
| slate cottage | 9–11 × 6, eaves 4.5 | [I] |
| Scots pine | 15–20; three or four taller at the point | [X] |
| oak | 15–20 [C]; on rock 8–12 | [I] |
| birch / alder / larch | 10–15 / 8–14 / 18–25 | [I], not found |
| reed bed | 1.5–2.2 tall, 5–15 deep | [I] |
| shingle strip | 2–8 wide, stones 0.05–0.3 | [I] |

## 7. Palette (proposed [I]; nothing sampled from photos)

| use | colours |
|---|---|
| lake sky mirror, day | `0xb4c6cf`, `0xa3b8c4` |
| wood in the mirror | `0x4c5f58` |
| fell in the mirror | `0x7f8c84` |
| near water, dark bed | `0x3b4a4a`, `0x4a5850` |
| wind lane | `0x8ea3ad` |
| shore line | `0xd5dcd8` |
| slate walls | `0x6f7873`, `0x7d857f`, `0x5f6865`, a few `0x8a8577` |
| slate roof | `0x5a6668`, `0x667274`, wet `0x465052` |
| crag | `0x7d7f7a`, `0x6b6e6c`, `0x92938b`, lichen `0xa3a88a` |
| fells | the realm's own `0x6f7a4c / 0x7b7f55 / 0x66704a`, rock `0x8b8579` [C] |
| shingle | `0x9a978d`, `0x86857e`, wet `0x65655f` |
| oak / birch / larch | `0x5f7a3a` / `0x86984a` / `0x6f8f4e` |
| Scots pine | needles `0x3f5a48`, upper trunk `0xb0714a` |
| reeds | `0x8f9a55`, winter `0xb7a673` |
| hotel render | `0xe6e0d2`, dark trim `0x39433f` |
| boat varnish / cream / tan sail | `0x7a4527` / `0xe9e2cf` / `0xa8593a` |

Man-made greens must lean blue. Otherwise the autumn and snow recolour catches them [C].

## 8. Landmarks and close detail

**In order of importance**
1. Crag corner, with a small oak leaning from a ledge
2. The lake with mirrored fells
3. Wooded island and pine holm
4. Boathouse with outside stair and dock
5. Pine point
6. Hotel lawn, jetty and moored steam yacht
7. Shelf view

**Within 10 m of the road**
- lake wall with stones on edge along the top; one repaired length in a different colour
- a gap with stone steps down to the shingle; field gate; footpath finger post
- slate milestone; small stone drain under the wall; chevrons at the crag
- upturned rowing boats; life-ring post by the jetty; bench facing the lake
- bracken, ferns and moss at the crag's foot; wet streaks on rock; fallen oak leaves
- hotel gate piers and board, invented name only; phone box or pillar box at the hotel; tree roots at the wall

**Moving things.** One launch crossing slowly far out, one or two sails, moored boats that bob slightly, a few ducks or swans near the reeds, sheep on the hill side. All carry simple V-shaped wakes that break the mirror.

## 9. Night, weather, seasons

- **Night:** no road lamps. Hotel windows, one jetty lamp, one far farm light, each **doubled in the water** as a broken vertical streak. Moon road on the lake. Fells one shade darker than the sky.
- **Morning:** mist lies on the water with the island afloat on it and clear fell tops above. Inversions follow cold clear nights, mostly in autumn and winter, and often form over water [X] https://hikingphotographer.uk/2024/10/how-to-see-a-temperature-inversion.html . Use a low flat bank of 3–8 m and keep the general fog lighter here. The game's morning fog can cut sight to about 230 m [C], which would erase the far shore.
- **Evening:** back-lit far fells, sun road, pale water.
- **Rain:** no mirror. One flat grey with the far shore dim.
- **Strong wind:** dark water, short white flecks, streaks. No breakers.
- **Spring:** daffodils in the hotel grass, bluebells under oak, fresh birch and larch.
- **Summer:** deep greens, bracken tall, sails out.
- **Autumn:** the best season. Rust bracken, gold larch and birch, dark pines, all repeated in the water.
- **Winter:** bare oaks, dark pines, snow on fells and wall tops. **The lake stays open and looks darker than the land.** Put a thin ice rim only in the reeds and bay.
- **Full ice:** real but rare. Windermere froze end to end in 1895, 9 inches thick in places [S] https://www.cumbriacountyhistory.org.uk/windermere-ice-great-freeze-1895-background . Do not make it the norm.

## 10. What must not appear

- surf, foam collars, tide marks, seaweed, lobster pots, harbour gear, sea-front railings
- canal edging, locks, narrowboats, towpath
- anything Japanese, including `farland.island`, which is a Japanese sea stack
- steel guardrail as the main barrier; road lamps; city kerbs
- real place, boat or hotel names; a copy of Gondola's serpent bow or of a real hotel
- parked cars other than the game's own
- palm trees, jet skis, modern marinas
- a perfect unbroken mirror in every weather, or a lake edge parallel to the road for more than the wall straight

**How it must differ from its neighbours**

| | moor | shore road | mill canal | lakeside |
|---|---|---|---|---|
| shape | open both sides | sea to the horizon | narrow, straight banks | wide water with a **shore opposite** |
| water | none | moving, surf | dark band by the bank | still, light, mirrors fells |
| trees | almost none | few | valley trees | oak, birch, pine at the water |
| stone | brown-grey walls | railings, shingle | gritstone | **green-grey slate** |
| road | wild, high | long straight | terrace | close to the water, then a crag |

## 11. Reuse and new work

| part | reuse [C] | new |
|---|---|---|
| lake water | sky colour, sun road and `facets()` from surf.js | `surf.lake`, curtain texture |
| near land and wall | `wall`, `fieldWall`, `gate`, `steps` in english.js | lakeside rows, low-wall variant, slate colours |
| crag | masses, ledges and joining method of limestone.js | grey volcanic colours, no gold or white |
| hill side | moor.js hill, bracken, sheep, kit | less heather, more oak and bracken |
| far shore | moor and backdrop fell shapes as a guide | one coarse mesh for the lake |
| trees | oak and thorn (trees.js), pine.js | birch, larch, alder; a Scots pine crown (flat top, orange trunk) |
| boathouse, hotel, cottage | roof, stack, sash, door, slope helpers | new slate buildings, round chimney |
| boats | clinker hull method in shingle.js | skiff, yacht, launch, sailing boat |
| road furniture | `finger`, `bench`, `phone`, `pillar`, chevrons | milestone, life-ring post |
| tunnels | gritstone portal | slate version |

I found no birch or larch in trees.js, pine.js or mountain.js by a text search. Check before building.

**Suggested files:** `src/world/lake.js` (land, level, road profile, far shore, curtain data) and `src/world/lakeworks.js` (boathouse, hotel, boats, jetties).

**Wiring points [C]** in `/Users/angshumanbasu/Documents/Touge_racing/Touge_101/src/world/world.js`:
- `ENG_KINDS`, `DECK`, `pickE`, road rules in `grow()`, `REGION_LAYOUT`, `PROFILE`
- `HIGH`, about 150–180 for the lake
- collision kind (`stone`), openness, sea edge
- the new fixed-level target beside `calmAt`
- the chains that ask `lime`, `mill` and `holl` in turn for `ground`, `edge`, `own`, `build` and `dress`

Elsewhere:
- england.js `KINDS` and its skip lists
- moor.js `vale / pit`
- cables-underground list, tunnel portal, names, hole-test, course marks

**Build order**
1. Fixed road level and easing
2. Land blockout, with both ends closed
3. Flat-colour lake sheet
4. Curtain mirror
5. Crag
6. Trees and island
7. Boathouse, hotel, boats
8. Weather and seasons

Check for sea showing over the crest after step 2, before any detail.

## 12. Triangle budget [I, from known costs in the project]

| part | triangles |
|---|---|
| near land, shore, wall | 18,000 |
| far shore, crest, seaward face | 7,000 |
| lake sheet | under 500 |
| crag | 5,000 |
| trees, hill side and lake side | 30,000 |
| far wood (blocks, not single trees) | 4,000 |
| island and holm | 3,500 |
| boathouse 2,500; hotel 3,000; two cottages 2,800 | 8,300 |
| boats and jetties | 5,000 |
| reeds, shingle, bracken, clutter | 8,000 |
| **total** | **about 90,000** |

- The planned cove is about 80,000 [C].
- Keep within the project's rules: +30 % of the city's view count, 3,000 per landmark, 25 ms per chunk build [C].
- The lake material's cost is per pixel: about four texture reads plus the cards. Measure it at the crag corner, where the lake fills 39 % of the picture.

## 13. Risks and fixes

| risk | fix |
|---|---|
| sea seen over or round the ends | test sight lines from every road sample at eye heights 1.2 m and 3.6 m, and from the free camera |
| far shore disappears behind | one long-lived mesh for the lake |
| mirror and land disagree | fill the curtains from the same functions |
| shimmer in thin reflections | minimum dash width in pixels; fade small detail with distance |
| looks like glass or metal | wind lanes, three strength steps, softened tones |
| looks like the sea | no foam, far shore always in view, light tone |
| ragged sheet edge at the shore | run the sheet under the land by 2–3 m |
| depth fighting far off | land falls clearly below the water, never level with it |
| car goes over the wall | keep `limit()` at the wall and the drop beyond it |
| crag corner unfair at speed | chevrons, 7–8 m set-back, entry bend R45 slows cars first |
| fog erases the view | lighter fog cap in the zone, low mist bank instead |
| two lakes in one deck feel the same | flip the island side, swap hotel and cottage, vary the crest dips |

## 14. What still needs photos

I looked at **no photos**. The task barred the usual photo sites and downloads. Before building, study about 30–40, mainly for:
1. **Lake walls:** height, top stones, colour, mortared or dry, what lies at the foot
2. **Stybarrow and Hause Point** from the driver's seat, both directions
3. **Boathouses:** gables, doors, dock arch, eaves
4. **The waterline:** shingle, roots, reeds, how the pale line looks
5. **Reflections** in calm, light wind and gusts, from 2–5 m above the water
6. **Island outlines**, including pines against oaks
7. **Lakeside hotels and slate cottages**
8. **Steam yacht and launch colours**
9. **Autumn and winter** colours of far shores

Likely Wikimedia Commons category names, guessed and unchecked: "Ullswater", "Derwent Water", "Stybarrow Crag", "Boathouses in Cumbria", "Crummock Water", "Thirlmere", "Islands of the Lake District".

## 15. Not verified, not found

**Not found**
- lakeside wall heights
- real carriageway widths, apart from map tags of 4 m (Thirlmere west) and 5 m (Gwynant)
- boathouse heights and door sizes
- steamer colours and beam
- lakeshore birch, alder and larch heights
- wind-lane spacing for lakes (one paper could not be opened)
- how prints or games technically draw reflections

**Not verified**
- the length of the steamer Raven
- the tops of two islands, which the tiles show as flat, so I left them out
- Historic England listing texts, seen only as search extracts

**Not tested in the game**
- the draft road, the sight distances, the mirror method, haze on the far shore, and all triangle figures

**Read only in part**
- limestone.js and holloway.js were not read line by line.
- Of your four model briefs I read mill-valley.md in full and most of fishing-cove.md. I did not read sunken-lane.md or market-town.md, so this brief's shape follows the first two.

## As built (29 December 2026)

Files: `src/world/lake.js` (plan, land, trees, dressing), `lakeview.js` (the far shore, and the pictures the water mirrors),
`lakeworks.js` (walls, crag, boathouse, jetty, hotel, boats), `surf.js` (`lake`: the shared water with a mirror and lamps).

**From the photos** (`refs/lakeside/`, about 45): dry-stone walls of long thin slates, mossed in patches; crags in leaning buttresses with
ledges of grass; Scots pines bare low down and orange above; mirror broken in level dashes; bracken rust and straw in winter; far shore a dark band of wood.

**What it took:**
- **Walls.** The wall's body is the dark of its joints; stones of 4 to 8 courses lie on it, 0.3 to 0.8 m long. Moss is olive and in patches. Stone must never be
  greener than `blend()` allows: the season shader takes it for a leaf and the wall turns to red brick in autumn.
- **Crag.** One continuous face laid over the land: buttresses about 4 m wide, 7 beds, each cut under, standing out, then a ledge; joints lean. Blocks glued to a smooth
  slope looked like a brick tower. Wind such a face one way for all of it (not by a point behind it), or the sides of its joints are inside out.
- **The hill behind it.** The rock's uneven height is only for the face: over the whole hill it made slopes too steep for snow to lie on.
- **Night.** Six lamps (jetty, yacht, hotel) are doubled in the water in broken level dashes (`lakeMap.lamps`).
- **Winter.** The far beeches have boughs of their own now; without leaves they were poles. This reaches the other English zones too.
- **Yacht** moored off the end of the jetty (it stood through it). The boats are stand-ins until the owner's models come.

**Figures** (seeds 101 and 7, which is mirrored): 0 holes in about 310,000 points, 0 cracks in about 178,000; one touching pair, the jetty and its own lamp;
realm laws clean on 5 seeds; Japan unchanged; building while driving at most 13.3 ms (99 % under 6.9 ms); a frame 6.1 ms by the lake wall, 5.1 ms elsewhere in England;
about 880,000 to 980,000 triangles in view, 160 to 220 draw calls.

**Left:** the arrow boards on the crag's bend reach 6 to 18 cm inside the barrier line, over the wall's top. Not tried: a drive by hand, low quality.
