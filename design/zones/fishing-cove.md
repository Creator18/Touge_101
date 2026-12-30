# E5, English fishing cove: research and build brief

No project files were changed. No photos were fetched, and Commons and the other barred sites were not called. **I looked at no photographs**, only plans I drew myself from map data, so every colour and fine shape below still needs photos. Scripts, data and plans are in `/private/tmp/claude-501/s/698970227014/scratchpad/cove/`. That folder also holds three public PDFs and a copy of three.js r170, fetched from the game's own CDN address to count triangles.

**Tags:** [S] page or PDF text read. [X] search extract only. [M] measured by me. [I] inferred or proposed. [C] from this project's files.

**How [M] was done.** OpenStreetMap (api.openstreetmap.org, 12 boxes of about 1.2 km) for roads, buildings and piers. AWS Terrarium z15 tiles, about 3 m a pixel, for heights.
- Heights are above the tiles' zero, which I take as mean sea level [I].
- Tiles round off narrow walls and steep faces, so pier crests and cliffs are really higher and steeper.
- House plots depend on how mappers split the rows.

**Refused automated reading, and left alone:** North York Moors park, Port Isaac heritage site, cornwalls.co.uk. Redcar council's PDF downloaded once but held only map labels, and its page then refused. I did not open Historic England or British Listed Buildings, so their facts are [X].

## Four things to know first
1. **The road should go down and up again.** Real cove roads do exactly that, and it is what sets this zone apart from the Japanese harbour.
2. **The road must turn inland round the cove.** A straight coast road with a harbour beside it is the Japanese harbour again.
3. **The present dip cannot do it.** It needs a level of its own per sample (see "Road level").
4. **The pier is small.** 60 to 135 m long and 4 to 12 m wide, against our Japanese breakwater's 260 to 400 m [C].

## Findings

### 1. Twelve places
[M] Harbour piers and the settlement round them:

| place | pier or breakwater: length × width | crest, 50th / 90th pct | buildings within 150 m |
|---|---|---|---|
| Polperro | 60 × 4.2 m, plus a 61 m quay | 2.2 / 2.3 m | 216 |
| Port Isaac | two arms, 64 and 56 m | up to 2.2 | 264 |
| Mousehole | drawn as coastline, not measured | - | 117 |
| Clovelly | **135 × 9.6 m, curved** | 5.3 / 6.5 | 55 |
| Boscastle | 48 × 9.7 m | up to 6.3 | 34 |
| Mevagissey | inner 64 × 6.7 and 119 × 8.2; outer 131 to 147 × 7 to 12 | 1.2 to 2.8 / 1.7 to 3.5 | 223 |
| Mullion | 126 × 8.8 (quay and west pier together), 43 × 6.8 | 2.0 / 4.0 | 22 |
| Coverack | 116 × 11.7, hooked, quay included | 4.2 / 8.4 | 65 |
| Staithes | rock arms, 164 and 298 m, 22 to 27 wide | 2.3 to 2.7 / 4.2 | 96 |
| Robin Hood's Bay | no harbour: a slip and one long low wall | - | 144 |
| Cadgwith, Runswick | no pier: boats on the beach | - | 81, 25 |

- [M] **Clovelly's pier is the one to copy.** About 75 m nearly straight, then it bends about 80° over its last 60 m, a J with its back to the sea.
- [M] Enclosed water, slightly under-counted: Polperro about 4,400 m², Mousehole 8,800 m² (83 × 180 m across), Mevagissey inner 5,000 m², Mullion 1,600 m².
- **Entrances:** Mousehole's is 11 m wide [S] [eOceanic](https://eoceanic.com/sailing/harbours/568/mousehole). Porthleven's inner gate is about 10 m [S] [eOceanic](https://eoceanic.com/sailing/harbours/564/).
- [S] Mousehole's mouth is **closed with heavy oak timbers in winter**, and Porthleven lowers timbers too. [X] Polperro has a 25-tonne gate of 1978.

**Plans, from my drawings [M]:**
- **Polperro:** a stream valley, two rows of houses along each side, piers across the mouth, a rock headland seaward.
- **Port Isaac:** a beach at the foot, houses packed up one stream cleft.
- **Mousehole:** an oval basin between two arms, houses in a tight knot behind.
- **Clovelly:** one street straight down a wooded cliff to the pier.
- **Cadgwith:** two coves with a rock lump between. [S] The lump is about 9 m high. [Wikipedia](https://en.wikipedia.org/wiki/Cadgwith)
- **Boscastle:** a long narrow inlet that bends, few houses near the water.
- **Staithes:** houses on the inside of a stream's bend, under a headland.

### 2. Tide and quay height

| | mean high springs | mean low springs | range |
|---|---|---|---|
| Newlyn | 5.6 m | 0.8 | 4.8 [S] [eOceanic](https://eoceanic.com/sailing/harbours/567/resources/) |
| Whitby | 5.6 | 0.8 | 4.8 [X] |
| Clovelly | 8.3 | 0.9 | 7.4 [S] [Visit My Harbour](https://www.visitmyharbour.com/harbour/clovelly/) |

- [S] Small Cornish harbours typically have 6 to 8 m of range. [Conserving Cornish harbours](https://www.designingbuildings.co.uk/wiki/Conserving_Cornish_harbours)
- Taking the game's sea as mid-tide at Newlyn, high springs is **+2.4 m** and low springs **-2.4 m** (worked out).
- [S] Clovelly dries completely, and tree trunks stand upright against its wall as fenders. Mousehole has about 2.7 m inside at high springs, sand with small boulders.

### 3. How piers are built
[S] from Conserving Cornish harbours, unless noted:
- **Oldest:** unshaped boulders with open joints.
- **About 1700 on:** squared stones **set on edge, upright**.
- **From mid-18th century:** large granite blocks laid flat, rubble inside.
- **Late 19th century:** mortar and concrete.
- Porthleven has a high seaward parapet (1855) and curved, chamfered corners. Mullion's west pier has a long moulding that throws waves back.
- Mullion's piers are granite, serpentine and elvan on concrete. The west one was planned at 180 ft (55 m). [Wikipedia](https://en.wikipedia.org/wiki/Mullion_Cove)
- [X] Boscastle's south-west wall is upright-set slate with natural rock in it.
- **Not found:** wall batter, parapet height, step sizes.

### 4. Roads into coves
[M] Through roads, height in metres by distance from the lowest point:

| | -500 | -300 | -100 | low | +100 | +300 | +500 | steepest 50 m |
|---|---|---|---|---|---|---|---|---|
| Cadgwith | 57 | 45 | 19 | **5.8** | 21 | 41 | 46 | 18.5 % |
| Boscastle (B3263) | 48 | 31 | 18 | **9.6** | 12 | 34 | 57 | 17.6 % |
| Mousehole | 17 | 17 | 12 | **7.7** | 16 | 36 | 55 | 13.6 % |
| Coverack | - | 11 | 14 | **5.8** | 10 | 26 | 50 | 13.6 % |
| Mevagissey | 7 | 7 | 4 | **3.0** | 6 | 27 | 43 | 16.7 % |

- [M] Side streets: median 9 to 10 % in Cornwall, 90th percentile 12 to 17 %. Paths and steps: 90th percentile 13 to 24 %.
- [M] Wall to wall across a street or alley: **1.5 to 3 m** at the narrow end, median 3 to 7 m in the tight villages.
- [S] Clovelly: the village stands 120 m above the harbour, with no cars on its cobbled street and goods moved on sledges. [Wikipedia](https://en.wikipedia.org/wiki/Clovelly)
- [S] Port Isaac and Staithes both claim an 18-inch (0.46 m) alley.

### 5. Cleft and cliffs
[M] Distance from the valley's lowest line to ground 20 m and 40 m higher, near the harbour head:

| | to +20 m, two sides | to +40 m | steepest 30 m |
|---|---|---|---|
| Polperro | 65 / 65 | 115 / 105 | 27 / 38° |
| Boscastle | 25 / 90 | 75 / 125 | 28 / 34° |
| Cadgwith | 95 / 75 | 180 / 120 | 21 / 34° |
| Port Isaac | 95 / 60 | 185 / 100 | 18 / 29° |
| Mullion | 55 / 65 | 105 / 145 | 26 / 52° |

- One side is nearly always steeper.
- [M] Open cliff height 20 / 40 / 80 m in from the shore (medians): Polperro 14 / 25 / 47, Port Isaac 18 / 26 / 34, Cadgwith 23 / 34 / 45, Clovelly 26 / 39 / 58, Staithes 25 / 40 / 33.
- **Rock:**
  - Boscastle: folded slate and sandstone with white quartz seams [S] [Boscastle appraisal](https://map.cornwall.gov.uk/reports_conservation_areas/Boscastle.pdf)
  - Mullion: hornblende schist, serpentine to the south [S]
  - Port Isaac Bay: slates, partly purple and green [X]
  - Robin Hood's Bay: shale capped by sandstone [S] [Wikipedia](https://en.wikipedia.org/wiki/Robin_Hood%27s_Bay)
  - Polperro and Mousehole: colour not found
- [S] Lichen bands from the sea up: black, orange, yellow-orange, grey, then thrift. They widen on exposed rock. [MarLIN](https://www.marlin.ac.uk/habitats/detail/96/yellow_and_grey_lichens_on_supralittoral_rock) No heights are given.

### 6. Houses
- [M] Party-walled houses: frontage 10th / 50th / 90th percentile **3.4 / 5.2 / 9.3 m** at Polperro, medians 5.3 to 6.8 elsewhere; depth median **5 to 6 m**.
- [M] Ground drop across one building: median 3 to 6 m, 90th percentile 5 to 8 m. **That is a full storey**, so doors open at two levels.
- [S] Polperro, from its [appraisal](https://map.cornwall.gov.uk/reports_conservation_areas/Polperro-Conservation-Area-Appraisal.pdf):
  - two or three storeys, some four near the harbour; no two alike; roofs 35 to 40°, gabled or hipped, facing every way
  - local rubble, once bare or limewashed, now mostly rendered white; some lumpy render locally called "ripple"
  - Delabole slate, small pieces in shrinking courses, often washed over with cement
  - **chimneys that narrow toward the top**, with thin slates sticking out near the base
  - slate hung on weather walls; flat hoods over doors; sashes and side-hung casements; cellars for fish
  - chapel: a plain rendered gable
  - wooded valley sides today; old photographs show mostly bare grass
- [S] Boscastle: warehouses keep bare slate, houses are colour-washed, sometimes on the front only. Cobbles and slates set on edge in the old lane.
- [S] Robin Hood's Bay: sandstone and red tiles. [X] Pantiles, stone copings, brick stacks.
- [S] Pantiles belong to the east coast and are rare in the west. [Wikipedia](https://en.wikipedia.org/wiki/Pantile)
- [S] Cadgwith: stone or cob walls, thatch or slate.
- **Not found:** storey heights, and any reliable list of colour washes. The one source was a paint seller's blog.

### 7. Working buildings
- **Fish cellar** [X]: a square or irregular court, open ground floor on granite posts, net loft above, outside wooden stair (Coverack, Port Isaac, St Ives listings). Dimensions not found.
- **Huer's hut** [S]: a lookout on the cliff above Cadgwith.
- **Winch and capstan houses** [S]: Mullion, Cadgwith.
- **Lifeboat house** [X]: Cadgwith, about 1867, rubble with granite corners and a slate roof. Size not found.

### 8. Boats and gear

| | length × beam | source |
|---|---|---|
| Cornish lugger, two masts, pointed stern | 11.95 × 3.51 m | [S] [Barnabas](https://nationalhistoricships.org.uk/register/108/barnabas) |
| Small Mevagissey boat ("tosher") | 6.1 × 2.1 m | [X] |
| Pilot gig, six oars | 9.75 × 1.47 m | [X] |
| Coble: high bow, flat bottom, raking stern | 7.6 × 1.8 m; big ones 9 to 10.7 × 3.0 to 3.4 | [X]; [S] [archive](https://yorkshirecoastmaritimearchive.co.uk/extinct-yorkshire-fishing-craft/the-big-coble/) |
| Willow crab pot | 0.64 to 0.70 across, 0.37 to 0.44 high | [X] Museum Wales |

- [S] Polperro still has about 12 working boats. Staithes had 80 around 1900 and a few part-timers a century later.
- **Not found:** modern pot sizes, coble colours.

### 9. Life, weather, night
- [X] Herring gulls span 1.3 to 1.5 m, nest on roofs and lay from mid-April.
- [X] North Sea fog is commonest April to September. Nothing found on Cornish coves.
- [S] Mousehole's harbour light: a 3 m mast, **two green lights for open, three red for closed**. The village is known for its Christmas lights.
- [I] Growth: gorse, bracken, thrift, valerian on walls, tamarisk, fuchsia, wind-bent thorn. [S] A clump of tall Monterey pines on Polperro's skyline.

### 10. Pictures
- [S] Forbes's *Fish Sale*: the tide has just left, and **wet sand mirrors the sky** with lug sails behind. [Wikipedia](https://en.wikipedia.org/wiki/A_Fish_Sale_on_a_Cornish_Beach) [X] Browns, tans and greys (weak source).
- [S] The Staithes Group (about 1883 to 1907) worked outdoors on fisherfolk and breakers. [Brave Fine Art](https://bravefineart.com/blogs/art-movements-schools/the-staithes-group) [X] Laura Knight's tones there were muted and shadowy.
- [S] Purvis's Robin Hood's Bay poster: red roofs on a cliff, small orange boats on blue-grey sea, dark blue hills. [Print page](https://www.mediastorehouse.com/robin-hoods-bay-lner-poster-1923-1947/print/10015047.html)
- [S] The 1950 Staithes poster looks **down over a wall** at the houses. [Science Museum](https://collection.sciencemuseumgroup.org.uk/objects/co232143/yorkshire-coast-poster) That is our driver's view.
- [S] Lampitt's 1936 Cornwall poster builds the harbour from flat coloured rectangles. [Science Museum](https://collection.sciencemuseumgroup.org.uk/objects/co229175/cornwall-poster)
- [S] *Knights and Bikes* borrows Alfred Wallis: size follows importance, not scale. [Engadget](https://www.engadget.com/2018-05-23-knights-and-bikes-foam-sword-80s-nostalgia.html) No racing game with a cove was confirmed.
- [I] **Recipe:** near-white walls as separate small planes, dark slate between them, one deep sea colour, and small hot accents only on boats, buoys and doors.

## Decision: down and up again

| option | for | against |
|---|---|---|
| High road, looking down | no level change | cove passed in 10 s; pier never close |
| Dip to the quay and stay low | code exists | **is** the Japanese harbour's plan |
| **Down and up** | five real roads do it; view, arrival and climb out; works both ways | needs its own level and road script |

I drafted a road and tested it on simple land without houses or trees [M]:
- 1,258 m long, heading within -0.78 to +0.80 rad, radii 21 to 72 m, grade at most 8.3 %.
- It runs 247 m inland and ends 73 m seaward of its start.
- Pier head within 40° of the car's heading for 190 m one way and 310 m the other. Quay cottages: 370 and 430 m.
- The harbour lies only about 5 to 7° below the horizon. The feeling of height comes from the roofs beside you, not from the angle.

## Build brief (all [I] unless tagged)

### 1. Sequence

| metres | road | height above sea | what |
|---|---|---|---|
| 0 to 100 | out of a slate-stone tunnel, straight | 37 | cliff top, gorse, wall, open sea |
| 100 to 156 | 46° inland, R70 | 35 | **first sight of the harbour** |
| 156 to 276 | straight, 8 % down | 32 to 23 | huer's hut on a knoll seaward; low wall, long view |
| 276 to 356 | S-bend, 24° each way, R48 | 23 to 16 | first cottages; roofs level with the road |
| 356 to 486 | straight down | 16 to 7 | houses both sides, chapel gable above |
| 486 to 512 | 46°, R32 | 7 | slip and lifeboat house open up |
| 512 to 590 | **quay straight** | 6.5 | basin on one side, stacked village on the other |
| 590 to 606 | **45°, R21** | 6 | pub corner, stream under the road |
| 606 to 816 | straight, climbing | 6 to 20 | net loft and fish cellar, pier root, last cottages |
| 816 to 904 | S-bend, R55 | 20 to 25 | look back over the pier |
| 904 to 1,054 | straight, 8 % up | 27 to 35 | bracken, stone hedge, thorn |
| 1,054 to 1,258 | 45° back to the coast line, R72 | 36 | headland, pines, tunnel |

- Mirror and vary by seed: which leg is steeper, the S-bends, the quay's length (70 to 100 m).
- For a harder drive, tighten the pub corner to 70° at R18.

### 2. Road level
The usual swells reach about 13 % where they line up, and the road can stand anywhere from roughly 9 to 80 m above the sea [M, from the code]. Adding a 38 m drop on top gives grades of 11 to 20 % on a 600 m ramp. So:
1. Give each dipped stretch its own target level. Existing low stretches keep theirs.
2. For the cove, bring the road to **+37 m above the sea** before the tunnel, over the existing 420 samples. The swells are then zero inside.
3. Inside, follow the fixed profile above.
4. Do **not** add the cove to the `low` road rule, which makes it nearly straight. Use a scripted list of bends.

### 3. Sections
[metres from centre line, height in m **above the sea**]. The sea side runs straight out across the coast, as the game's land does. `OFFS` start at the road's edge, so subtract 4.5.

**Sea side**

| place | road | points |
|---|---|---|
| cliff top, m 60 | 37 | [5.5,37] [5.9,38.0 wall] [6.4,37] [12,35] [16,31] [19,20] [24,9] [30,2.5] [38,0] |
| descent, m 230 | 27 | [5.5,27] [5.9,27.8 low wall] [6.4,26.8] [11,23] [16,14] [22,5] [30,0] |
| roofs below, m 400 | 13 | [5.5,13] [5.9,14.0 wall] [6.4,12.6] [12,6.6] [21,6.4] [21.2,4.6] [24.5,4.6 quay edge] [24.7,0.8] then sand |
| **quay, m 550** | 6.3 | [5.5,6.4] [5.9,7.2 wall, with gaps] [6.2,4.6] [15,4.5 edge] [15.2,1.0] [45,0.3] [75,-0.9] [105,-1.6 pier line] [106,-3] |
| pier root, m 700 | 10 | [5.5,10] [5.9,11 wall] [6.4,9.6] [11,4.8] [26,4.6 yard] [26.2,0.6] then water |
| climb, m 980 | 31 | [5.5,31] [5.9,32.1 stone hedge] [7,31] [12,27] [17,15] [23,5] [31,0] |

**Hill side**

| place | points |
|---|---|
| cliff top | [5.6,37.1] [7,38.3] [15,41] [40,50] [90,66] [150,76] |
| descent | [5.6,27.2] [6.6,30] [10,33] [25,41] [60,60] [110,78] |
| **village, m 550** | [5.6,6.4] [7.2,6.4 fronts] [13,6.4] [13.3,11.6] [16,11.7 lane] [22,11.7] [22.3,17] [25,17.1 lane] [31,17.1] [31.3,22.5] [34,22.6] [40,22.6] [62,33] [100,50] [160,66] |
| lone houses, m 750 | [5.6,14.2] [6.4,16.2] [10,18] [30,29] [65,46] [110,60] |

- Each village step is a retaining wall 5.2 to 5.5 m high, with a lane on top and the next row standing on it. That is about a 30° slope, inside the measured 27 to 38°.
- Below the road at m 300 to 480, keep ridges no more than 1 m above the road. A cottage's floor must therefore sit about 6 m below it.
- Shape this land in plan, by distance along the coast and distance inland. Offset tables alone cannot make a harbour pocket.

### 4. Harbour
- Basin about **100 m wide by 90 m deep**, near Mousehole's area.
- **Main pier:** 95 to 110 m from the far flank, half straight, then curving 70 to 80° across the mouth. 6 m wide at the root, 5 m in the middle, 8 m round head. Top +4.6 m; parapet 1.1 m high and 0.6 m thick on the sea side only. Sides lean in about 1 in 10.
- **Second arm:** 28 m, 4 m wide, from the near flank. **Entrance 12 m.** Timber grooves in both heads; timbers in place in winter.
- Masonry: lower half boulders, middle upright-set slate, top granite blocks 1.0 × 0.5 m with rounded coping. Two flights of steps cut into the inner face. Iron ladders, wooden fender posts, granite bollards.
- **Slip:** 5 m wide, from +4.6 to -1.2 over 35 m (1 in 6), set cobbles with a smooth middle strip, a winch at the top.
- **Tide: fixed at half.** The inner half is wet sand with boats leaning on legs; the outer half is water. Weed from -2.4 to +2.4 m, black band to +3.6, orange to +5, grey above.
- Later variant by seed: high tide (all water, boats upright) or low (all sand). The game's sea stays where it is.
- Stream: 2 m wide, under the pub corner in a small stone arch, then a shallow channel over the sand.

### 5. Village
90 to 110 buildings: about 50 in three rows behind the quay, 25 down the first leg, 20 on the far flank, a few alone.
- Frontage 3.6 to 7 m (most about 5.2), depth 5.8 m. Storeys 2.4 m, two in three houses with two, the rest three.
- Roofs 35 to 40°. Four in five along the row, one in five gable to the sea. One in eight hipped. Step each house 0.3 to 1.2 m from its neighbour, and turn it 1 to 6°.
- Small deep-set windows, 0.9 × 1.05 m; the wall share stays above 80 %.
- Stacks 0.9 m wide at the foot and 0.65 at the top, one or two clay pots, thin slates at the base.
- Dark painted foot 0.4 m high, one house in three slate-hung on its sea face.
- Outside stair to an upper door on one in six. Alleys 1.5 to 2.5 m wide with steps, every 25 to 35 m.
- **One style for the whole zone:** Cornish slate and white. A Yorkshire version (sandstone, orange pantiles, cobles) by seed later, **never mixed**.

### 6. Scale table

| thing | size (m) |
|---|---|
| cottage, eaves / ridge | 4.9 / 7.0 (two storeys) |
| net loft | 12 × 6, bare stone, eaves 5.2, big upper door and hoist beam |
| fish cellar | court 18 × 15 outside, wings 5 deep, granite posts 0.35 square every 2.5, loft over |
| lifeboat house | 14 × 6.5, eaves 4, doors 3.6 × 3.8, slate, arched front |
| chapel | 11 × 8, gable 9.5, two tall windows, no tower |
| pub | 13 × 7, three storeys, blank hanging sign |
| huer's hut | 3.5 × 3, 2.4 to eaves, white, outside steps |
| winch house | 4 × 3.5 |
| harbour light | 3 m iron mast on the pier head |
| lugger; small boat; punt | 12 × 3.5, mast 10; 6.1 × 2.1; 3.6 × 1.5 |
| leaning legs | two posts 1.8 long |
| willow pot; modern pot | 0.65 × 0.42; 0.9 × 0.55 × 0.4 |
| fish box; buoy; net heap | 0.8 × 0.45 × 0.3; 0.35; 2 × 1.5 × 0.8 |
| gull | 0.6 long, 1.4 span |

### 7. Palette
**Nothing here is sampled from a photo.** "C" marks values already used in this project; the rest are proposed.

| use | hex | | use | hex |
|---|---|---|---|---|
| white wall | `#efeadd` C, `#e8e2d2` C | | slate roof, lit / dark | `#687077` C / `#575f66` C |
| cream, shell pink | `#ead9b4`, `#e2c3b0` | | cement-washed roof | `#9a9d98` |
| pale blue, pale green | `#bccdd3`, `#c5d0bd` | | clay ridge, pots | `#9b5a45` C, `#c8693a` C |
| bare slate-stone | `#77756c`, `#8a7f6c` | | cliff slate, lit / shade | `#6b6a6e` / `#474a52` |
| granite | `#a9a59b` | | purple / rust seam | `#6d5a62` / `#8c6a4c` |
| white quartz | `#d9d6cb` | | black / orange lichen | `#2e3030` / `#c98a34` |
| wet / dry sand | `#9a8f78` / `#c9b88f` | | weed | `#5a5a34` |
| harbour / deep water | `#5f8f8c` / `#2f5f78` | | gorse flower / bracken in autumn | `#e2b92c` / `#9a5f34` |
| doors, trim | `#2f5f8f`, `#1f2a3a`, `#8d3b32` | | hulls | `#f1efe6`, `#2f5f8f`, `#3d7f6d`, `#b8433a` |

Walls: 65 % white, 20 % colour-washed, 15 % bare stone. Never two washed houses side by side.

### 8. Landmarks

| about m | landmark |
|---|---|
| 120 | first view of pier and village |
| 250 | huer's hut |
| 430 | chapel gable over the roofs |
| 550 | curved pier, slip, lifeboat house |
| 640 | net loft and fish cellar |
| 860 | look back at the village |
| 1,120 | pine clump on the headland |

A sea stack 25 to 30 m high off one headland stays in view through several bends.

### 9. Within 10 m of the road
Low walls with upright "soldier" stones on top, one pillar box, one phone box, two benches, a handcart or sledge. Pots stacked five high, floats, coiled rope, washing lines, valerian on walls. Pavement 1.5 m on the quay only. Signs: 30 mph at both ends, 20 on the quay, one steep-hill triangle, one bend triangle. Parked cars only from the game's own models, two or three in one small yard.

### 10. Code

| reused [C] | new |
|---|---|
| `coastguard`'s white walls, slate rows and stacks as the starting point | `src/world/cove.js`: land and water edge in plan view, cliffs, `own / ground / edge / build / dress / marks` like `limestone.js` |
| `limestone.js` masses, ledges and join to neighbouring land, recoloured as slate | small varied cottage, near and far kinds; slate-hung wall; tapered stack |
| `chalk.js` milky water at the rock's foot; `surf.js` | curved masonry pier (sweep along a line), slip, steps, timbers |
| clinker boat in `shingle.js`, enlarged | lugger, small working boat, leaning boat on legs |
| `wall, fieldWall, gate, bench, pillar, phone, steps, door, sash`; moor hill, gorse, thorns; `hull`, `rope`, `heap`, `glowBox`, `pool` from `harbour.js` | net loft, fish cellar, lifeboat house, chapel, huer's hut, winch |

- Wire: `ENG_KINDS`, `DECK`, profiles, names, tunnel portal, scripted bends, target level. Check the `HIGH` / `LOW` lists in `world.js`.
- Do not use `D.boat`, `skiff`, `tetra`, `breakwater`, `market`, `ice`, `pontoon` or the yellow kerb. All read as Japan.
- Harbour pieces are `final`. The land goes through the same real-height conversion as `chalk.js`.

### 11. Triangles
[M] I ran the game's own builders: Cotswold cottage 1,215 to 1,440 each; coastguard row of three 1,660; Japanese boat 990 to 1,430; lamp column 625; phone box 464. **My trial cove cottage: 156 near, 30 far.** Those Cotswold cottages at 100 houses would cost about 140,000.

| part | budget |
|---|---|
| cliffs, land, sand | 30,000 |
| 35 near cottages with stairs, hoods and walls (about 260 each) | 9,000 |
| 70 far cottages (about 45) | 3,200 |
| six special buildings | 6,000 |
| pier, arm, quay, slip | 5,000 |
| 14 boats (about 350) | 5,000 |
| gear, walls, furniture | 9,000 |
| plants | 12,000 |
| **whole zone** | **about 80,000** |

Draw the pier, village mass and stack as far as the terrain (1.8 km), so they do not pop in at the bend.

### 12. Night and seasons
- **Night:** a third of windows lit, warm, in uneven clusters. Four or five wall lamps on the quay and none on the cliff. Two green lights on the pier head, three red when the timbers are in. Reflections in water and wet sand. One boat with a masthead light offshore.
- **Spring:** gorse, thrift, gulls on roofs. **Summer:** most boats out, valerian. **Autumn:** rust bracken, swell. **Winter:** timbers in, boats up on the slip and quay, spray over the parapet, smoke from one chimney in ten.
- **Fog:** a low bank in the mouth with the pier head fading. **Snow:** thin, roofs only, never on wet sand.
- Paint blues and greens dark or blue-leaning, or autumn will turn them brown.

### 13. Must NOT appear
- Tetrapods, concrete quay slabs, yellow and black kerbs, tyres, steel ladders with hoops.
- White plastic boats with big wheelhouses, squid lamps, catch flags, ice plant, open market shed, red and white tower lights, pontoons, guardrail, Japanese lettering.
- A long straight quay beside a straight road.
- Real village, pub or boat names; readable registration numbers; a copy of any one real harbour; a TV doctor's house.
- Honey stone, Bath fronts, thatch rows, chalk, stripy lighthouse, pirates, bunting everywhere, invented cars.

### 14. Risks

| risk | do this |
|---|---|
| Reads as the Japanese harbour | Bent road, curved stone pier, drying sand, stacked white houses. Compare both in one screenshot. |
| Harbour hidden behind roofs or its own flank | Keep the sight test in the audit: pier head seen for at least 150 m each way. Wall at 0.8 m from m 160 to 290. |
| Grade above 10 % | Fixed profile with swells off; check every seed. |
| Neighbouring stretches jolt to +37 m | Use the existing 840 m easing; test grades outside the tunnels too. |
| Land folds at the pocket's corners | Build in plan coordinates, then run hole, crack and back tests at m 486 to 610. |
| Car flies onto the quay | Barrier line stays at 5.5 m; gaps in the wall are drawn only. |
| 21 m bend at the foot of an 8 % hill | Brake warning sign 60 m before; open inside, so the exit is visible. |
| White walls burn out at noon | Keep lit white at `#efeadd` or darker; shaded sides blue-grey. |
| Toy-town | Uneven roof angles, bare stone among white, few bright colours. |
| Cottages float or sink | Every row on its own retaining wall; split where ground differs by more than 0.8 m. |
| Sand and water flicker where they meet | Floor crosses the sea once, at a clear slope. |

## For the owner to decide
1. Cornish only, or a Yorkshire version by seed later? **Recommended:** Cornish first.
2. Half tide fixed? **Recommended:** yes.
3. Strings of Christmas lights in winter? **Recommended:** leave out at first.

## Still needs photos
All colours; pier faces and heads; upright masonry; slate hanging; tapered stacks; "ripple" render; cellar posts; leaning boats; slip surface; weed and lichen bands; huer's hut; harbour at night; winter timbers.

**Likely Commons categories (guessed, not checked):** Polperro; Polperro Harbour; Port Isaac; Mousehole, Cornwall; Mousehole Harbour; Clovelly; Clovelly Harbour; Cadgwith; Boscastle Harbour; Mevagissey Harbour; Mullion Cove; Coverack; Staithes; Robin Hood's Bay; Runswick Bay; Luggers of the United Kingdom; Cobles; Lobster pots; Fishing cottages in Cornwall; Slate roofs in Cornwall; Huer's huts; Lifeboat stations in Cornwall.

## Not found or not verified
Pier batter and parapet sizes; Polperro's gate width; storey heights; fish cellar, lifeboat house and huer's hut sizes; slip gradients; verified colour washes; coble colours; modern pot sizes; lichen band heights; rock colour at Polperro and Mousehole; tide figures for Port Isaac and Staithes; Cornish fog season; a confirmed cove in a racing game. The road and sight tests used simple land, so repeat them in the game.

## As built: the houses and their ground (29 December 2026)

Files: `src/world/cove.js` (land, plan, woodland), `covehouses.js` (houses, shelves, stairs, alleys), `coveworks.js` (pub, chapel, loft,
lifeboat house, piers, boats, lane walls). Research and fault list: `cove-buildings.md`. Look for `coveMarks(a, b)` and `hole-test.js` `cove(a, b)`.

- **Hill**: six lanes one above another, each held by a stone wall with coping or a rail. They climb and dip on their own (walls about 2 to
  6 m), meander, and end at different places. Four rows of houses stand on them, then houses on their own shelves, thinning into dark woodland.
- **Floors**: each house takes its floor from the ground at its own door. Eaves are level; the tarred foot follows the lane. A
  door too high gets steps, or a stair along the front. Where the land falls a storey, there is a storey below with its own door.
  Windows are left out where land or a wall covers them.
- **Hill houses** are half dug in, half held up: shelf of grass or flags, stone wall, hedge or rail, steps down.
- **Stepped alleys** run straight up between houses, about 14 to a cove. They are placed first; the rows fill in between.
- **Looks**: white, colour wash, stone with dressed corners, slate-hung, painted boards over white; gables, hips, half hips, gable-on
  houses; hoods, bays, gutters and pipes, brick or stone stacks, windows through the eaves, side sheds.
- **Detail** in three steps: about 1,490 triangles a house on the quay row, 670 on the next two, 740 on the hill (with its shelf).

Checked on seeds 101, 21, 5, 9, 7 (12 stops): holes 0, cracks 0. Clashes left are houses against their own retaining wall (up to 0.6 m) and
tree crowns. Realm rules clean (seeds 7, 21); Japan unchanged to the digit (4 places). Worst build step 10.5 ms (seed 101) and 14.2 ms (seed 21); it was
47 ms before the plan was spread over frames. 4.8 ms a frame, 1.0 M triangles drawn (boulevard: 4.8 to 6.4 ms, 0.76 to 1.16 M). Looked at in summer, autumn,
winter and at night.

## As built: the quay, walls, sand and water (29 December 2026)

- **Quay wall** (`coveworks.js` `walls`): eight courses of stone, each of its own shade, darker where damp, weed on the foot, long flat edge
  stones with joints; timber ladders, fender posts, mooring rings, plants in the joints, one flight of steps down to the sand.
- **Lifeboat slip**: two bands of flat stone from the doors over the quay to its edge (`s.edge`), then a cobbled ramp with weed on its lower
  end down to the sand. Nothing else may stand on it (`s.foot`).
- **Quay floor**: worn in broad patches, no facet-by-facet flicker. The bank that holds the road up is one stone wall on both sides.
- **Sand**: broad patches, wet toward the water, shallow pools, weed left in lines by the tide, rusty chains. A pool or a weed patch is
  left out where the ground under its rim differs by more than 0.22 m (some once stood up against the wall like tents).
- **Harbour water**: its own kind in `surf.js`, small dim glints.

Checked again on seeds 101, 5, 9 (7 stops) with this version, and 7 and 21 before the last small changes: holes 0, cracks 0. Clashes left: the
steps against the wall they stand on, the slip against the edge stones, edge stones at bends. The four things 0.15 m inside the edge line are speed signs. Japan unchanged to the
digit. Worst build step 14.9 ms (seed 101), 12.1 ms (seed 21). Looked at by day and on a winter night.

**Boats are stand-ins.** The owner will get better boat models and they will replace these (said 29 December 2026). No more polish on
`coveworks.js` `boat(b, r)`; keep the swap simple: `M.boats` in `cove.js` gives each boat's place, heading, length `L`, height, `dry` (aground and
leaning) and `lug` (the two-masted one), and `boat(b, r)` is the only thing that draws them.

## Changed 29 December 2026: how the houses beside the legs sit in the hill
- Before: each stood on a stone box of its own, up to 3.6 m high, sticking out of the slope, its stair ending on the bare bank.
- Now the lowest lane runs on out of the village along both legs (`shelf`, `HILL_AT.bank` in cove.js), held by one long wall about 2.2 m high with flat stones on it. The houses stand on it in rows, dug into the hill behind, stepping up with the lane. A grass bank, then the road's own wall, below.
- Houses higher up on shelves of their own: the wall before them at most about 2 m (was 3.6), so more dug in than held up.
- Snow (the dark triangles on it): facets of grass just too steep for snow to lie. The slope behind the lane is gentler with a higher back wall, the hill's lumps are smaller, and where a lane's wall dies away into the hill it is stone, not steep grass. The road's own wall keeps upright to its end.
- The bare trees that were only poles in winter (`plain`, trees.js, used in every wood) have boughs now.
- Checked on seed 101 in full snow and in summer, both legs, the mirrored cove too: no holes.
- The photo search gave only 10 of Port Isaac, not studied: Commons was busy or found nothing for the rest.
