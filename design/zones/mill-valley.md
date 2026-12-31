# English mill valley and canal: research and build brief (zone-list E3)

No project files changed, no photo files fetched, Commons and the other barred sites not called. Scripts and data are in `/private/tmp/claude-501/s/698970227014/scratchpad/mill/`. That folder includes a few public PDF reports, some of which contain pictures.

**Tags:** [S] page or PDF text read. [X] search extract only. [M] measured by me. [I] inferred, no source. [C] from this project's own files.

**How [M] was done.** Roads, canals, railways and buildings come from OpenStreetMap (api.openstreetmap.org). Heights come from AWS Terrarium z15 tiles, about 3 m per pixel; every tile header I checked names Environment Agency 2 m lidar. I used nine boxes of roughly 1.5 to 2 km:
- Calder: Charlestown, Hebden Bridge, Mytholmroyd, Todmorden
- Colne: Slaithwaite, Marsden
- Saltaire, Cromford, and New Mills (houses and side streets only)

Limits:
- Distances are from the road's **centre line**.
- Bare-ground lidar gives no building or chimney heights.
- House plots depend on how mappers split the rows.

**Refused:** Historic England, British Listed Buildings and the Historic England mills guide all refused automated reading. I did not try to get round that, so their facts are [X].

## Four things to know first
1. **The road is nearly level.** The A-roads have a median gradient of 0.5 to 2 %. The side streets climb at 10 to 23 %. The steepness is in what the driver looks at, not in what they drive.
2. **A canal is level and the game's land follows the road.** Each length of water needs its own fixed height, with a lock wherever the road has moved about 2.5 m.
3. **A sea lock does not fit the normal road.** The sea is 44.6 m below, which is about 17 locks. Use a canal terrace behind an outer ridge. A sea lock works only on a `low` (dipped) stretch.
4. **Mill chimneys do not smoke today.** Smoke comes from boat stoves and a few house flues in the cold months.

## Findings

### 1. Valley and road

[M] Main road, 10th / 50th / 90th percentile where three figures are given:

| | Charlestown (narrowest) | Hebden Bridge | Slaithwaite | Marsden | Todmorden |
|---|---|---|---|---|---|
| level floor (to +5 m each side) | 79 / 105 / 132 m | 156 / 195 / 294 | 277 / 339 / 539 | 283 / 332 / 445 | 238 / 303 / 435 |
| valley width at +20 m | 161 / 198 / 319 | 219 / 282 / 378 | 473 / 591 / 688 | 434 / 522 / 834 | 470 / 516 / 649 |
| near side: distance to +20 m / +50 m (median) | 81 / 180 | 64 / 135 | 141 / 264 | 110 / 290 | 174 / 315 |
| steepest 30 m, near side (median / 90th) | 35 / 40° | 31 / 35° | 16 / 21° | 22 / 31° | 26 / 30° |
| skyline angle, two sides (median) | 18 and 17° | 22 and 13° | 11 and 5° | 13 and 7° | 7 and 12° |
| canal: distance, height against road | 48 m, −0.3 | 24 m, −3.8 | 174 m, −20 | 201 m, −8 | 145 m, +1 |
| river: distance, height | 22 m, −2.5 | 84 m, −8.8 | 97 m, −24 | 124 m, −19 | 15 m, −0.4 |
| railway: distance, height | 52 m, +8 | 148 m, +3 | 294 m, +4 | 268 m, −1 | 181 m, +15 |

- [M] Charlestown packs road, river, canal and railway into about 100 m. **Copy this one.** Usual order: hill, road, river, canal, railway, hill. The railway sits highest.
- [M] Mean ground there, one side: +1.6 m at 10 m, +4.2 at 20, +8 at 45, +20 at 100, +54 at 200, +120 at 400.
- [M] Cromford's A6 floor is 125 / 156 / 531 m, with the canal 18 m below the road.

[M] Road shape:

| | bends per km | radius (median) | gradient over 50 m, median / 90th / max |
|---|---|---|---|
| Charlestown | 5.2 | 106 m | 1.3 / 4.3 / 7.2 % |
| Hebden Bridge | 3.0 | 78 m | 0.7 / 5.9 / 9.1 % |
| Slaithwaite | 1.7 | 109 m | 1.7 / 5.0 / 6.5 % |
| Marsden | 2.0 | 178 m | 2.1 / 5.0 / 9.4 % |
| Todmorden | 2.6 | 88 m | 0.7 / 3.1 / 5.7 % |

- [M] One true town corner, in Todmorden: about 132° at about 17 m radius.
- [M] Side streets: median 4 to 6 %, 90th percentile 11 to 17 %, 99th percentile 15 to 23 %.
- [M] Speed limits in OSM: 20 mph in centres, 30 through settlements, 40 between, 60 on open moor.
- [M] Nearest house wall to centre line: median 7 to 11 m. Between Charlestown and Slaithwaite, 29 to 75 % of the road has a building within 20 m on at least one side.
- **Not found:** carriageway width.

### 2. Mills

| mill | figures | source |
|---|---|---|
| Large (Salts, 1853) | front 166 m long, 22 m high, 60 bays, four storeys and basement, so **2.77 m a bay**; two square towers above the eaves; hipped slate; bracketed cornice | [S] [Saltaire Village](https://saltairevillage.info/Saltaire_WHS_Salts_Mill.html) |
| Early steam (Brunswick) | 28 bays, six storeys, 16 × 92 m, so 3.3 m a bay | [S] [Wikipedia](https://en.wikipedia.org/wiki/Cotton_mill) |
| Water-powered (Masson) | 21 bays, five storeys, 43.8 × 8.4 m, so 2.1 m a bay | [S] [Wikipedia](https://en.wikipedia.org/wiki/Masson_Mill) |
| Late, wide (Houldsworth; Kent) | 35 m deep; 84.6 × 43.9 m | [S] same cotton mill page |
| Early Pennine (Ebor, 1819) | read off its scale drawing: **storey 2.96 m, window 1.78 m high, 1.05 m of wall between, 10.9 m deep, wall 0.63 m, roof 28°, ridge 2.95 m over eaves, eaves about 9 m** | [M] from [survey, fig. 6](https://archaeologydataservice.ac.uk/catalogue/adsdata/arch-1976-1/dissemination/pdf/northern1-390811_1.pdf) |

- [M] Long blocks still standing: about 30 / 38 / 60 m long, 10 / 13 / 21 m deep. Whole sites are 60 to 150 m long.
- [S] Ebor's front: one window a bay, a continuous sill band one course thick, flush lintels, paired gutter brackets, roof of sandstone in shrinking courses.
- [I] Later storeys are 4 to 4.8 m. Salts works out near 4.5 to 5 m.
- [S] Later mills had taller windows and a **water tank on top of the stair tower**, at least 4.6 m above the highest sprinkler (cotton mill page).
- **Weaving sheds** [S]:
  - column grid 3 × 6 m; 3.5 m to the gutter beam, 4.6 m to the ridge
  - slate slope 30°, facing south; glazed slope steeper, facing north
  - [Pendle shed study](https://www.pendle.gov.uk/download/downloads/id/11485/northern_lights_pennine_lancashire_weaving_shed_study_-_full_report.pdf)
- **Engine and boiler houses** [S]: early beam engines had tall narrow houses; later ones were broader, with large round-headed windows. Boiler houses were one storey with wide arches. [Pendle mills study](https://www.pendle.gov.uk/download/downloads/id/11487/pendle_textile_mills_study.pdf)
- **"Double-pile"** in the listings I read describes houses (two rooms deep), not mills. For mills, use one gable, or two parallel gables with a valley on deep blocks [I].

**Chimneys**

| | height | shape | source |
|---|---|---|---|
| Ebor | 62.2 m | octagonal on a square base, moulding on 16 brackets, brick cap with iron straps | [S] same survey |
| Lister | 76 m | | [S] [Wikipedia](https://en.wikipedia.org/wiki/Lister_Mills) |
| Salts | 68 m, or 250 ft in another account | lost its ornamental top | [X] |
| Slaithwaite | about 30 m | octagonal, two string courses, cornice | [S] [list](https://en.wikipedia.org/wiki/Listed_buildings_in_Colne_Valley_(central_area)) |
| Three at Sowerby Bridge | about 15, 30, 35 m | octagonal, two of them recorded as tapering | [X] Historic England |
| Dean Clough | 90.5 m | octagonal | [X] Historic England |

- [S] Early ones were stone, short and square. Later ones were brick, round and tapered, often with an elaborate wider top (Pendle).
- [X] Old Town Mill's is round stone with a moulded crown.
- [M] One Hebden base is 5.4 × 5.3 m. OSM maps five chimneys in the 1.4 km Hebden box and four at Slaithwaite.
- **Not found:** taper, wall thickness, or how many survive overall.

### 3. Terraces
- [M] About 4,000 party-walled houses, nearly all in seven of the places: **frontage 4.3 / 5.0 / 6.3 m, depth 6.6 / 8.4 / 11.4 m**. Rows of three or more are typically 4 to 7 houses long; the longest tenth reach 9 to 22.
- [S] Over-and-under dwellings: four, five or even six storeys, one dwelling on top of another, the upper entered from higher ground behind. [Hebden Bridge conservation appraisal](https://new.calderdale.gov.uk/sites/default/files/2023-06/hebden-bridge-conservation-area.pdf)
- [M] Ground drop across one Hebden house: median 1.6 m, 90th percentile 4.4 m, 97th 5.2 m. That is two storeys, so the numbers agree.
- [S] Many rows run diagonally up the hill, and some taper to a wedge. [Local account](https://www.elmetfarmhouse.co.uk/higgledy-piggledy-hebden-bridge-houses/)
- [S] From the appraisal:
  - stone slate on roofs before about 1800, blue slate after
  - almost no render, brick or red tile
  - very tall retaining walls
  - setts in unadopted streets and ginnels, tarmac on ordinary roads
  - railings of alternate straight and wavy bars
  - stone cleaning began in the 1970s
- [S] Sandstone runs from light cream to rich gold and darkens in smoke to "almost black dark brown", with orange iron stains. [Bradford](https://www.bradford.gov.uk/media/2256/stoneelevations.pdf)
- [S] An outhouse with toilet and coal store stood at the back of some Todmorden rows ([X] for this one).
- [M] Hebden box: 2.8 km of sett-surfaced ways and 39 flights of steps.
- **Not found:** storey height (use 2.7 to 2.9 m [I]), ginnel width (1.2 to 1.8 m [I]), chimney stack sizes, Yorkshire sett sizes. Other councils quote 200 × 100 × 100 mm [X].

### 4. Canal

| part | figure | source |
|---|---|---|
| Water width, Rochdale | 10.4 / 11.3 / 12.6 m at Hebden | [M] |
| Huddersfield Narrow | typically 8 to 9 m, with pinches of 3 to 5 | [M] |
| Leeds and Liverpool | 12.4 / 13.9 / 15.5 m | [M] |
| Boat limits, Rochdale | 21.96 m long, 1.19 m draught, **1.83 m headroom** | [S] [Canal & River Trust](https://canalrivertrust.org.uk/canals-and-rivers/rochdale-canal/boating-on-the-rochdale-canal) |
| Towpath | its line runs 7 to 8 m from mid-canal, so about 2 to 3 m wide; three OSM width tags of 2.9 to 3.5 m | [M], width [I] |
| Preferred towpath width | 2 m, urban minimum 1.8 m | [X] Inland Waterways Association |
| Broad lock | 22 × 4.3 m | [S] [Tuel Lane](https://en.wikipedia.org/wiki/Tuel_Lane_Lock) |
| Narrow lock | about 22 × 2.1 to 2.2 m | [S] [Wikipedia](https://en.wikipedia.org/wiki/Narrowboat) |
| Lock fall | mostly 2.2 to 3.1 m; Rochdale locks all given one fall, about 3 m | [M]; [X] |
| Spacing | Marsden flight: 76 to 154 m; elsewhere mostly 245 to 570 m | [M] |
| Lock gate | about 3 tonnes each on the Rochdale | [X] Canal & River Trust |
| Canal bridges | 12 to 18 m long, 4.9 to 7.5 m wide; one tagged humpback is 12.1 × 4.9 m | [M] |
| Narrowboat | 2.08 m wide, 9 to 22 m long | [S] narrowboat page |

- [S] Bridges: hammer-dressed stone, one arch, string course, **parapet with a round coping**, some ending in a rounded buttress; one has a setted deck. Some locks have a stone footbridge and steps at the tail. ([Colne](https://en.wikipedia.org/wiki/Listed_buildings_in_Colne_Valley_(central_area)) and [Hebden](https://en.wikipedia.org/wiki/Listed_buildings_in_Hebden_Royd) lists.) [X] Arches are elliptical.
- [S] Canal milestone: rectangular post with a curved head and a round sunk face.
- [S] Roses and castles were common on boats by 1900 but not on every canal.
- **Not found:** water depth, balance beam size, weir sizes, arch span and rise. My figures below are [I].

### 5. Viaduct

| | length | arches | pitch | drop to lowest ground |
|---|---|---|---|---|
| Slaithwaite | 147 m [M] | 15 [X] | 9.8 m | 18 m [M] |
| Crimble | 212 m [M] | not found | | 18 m [M] |
| Lydgate, Todmorden | 148 m [M] | 13 [X] | 11.4 m | about 14 m [M] |
| Charlestown | 109 m [M] | not found | | about 7 m [M] |
| Lockwood | about 340 m | 32 | | 37 m average, 41 m max [S] [Wikipedia](https://en.wikipedia.org/wiki/Lockwood_Viaduct) |

- [S] The Colne viaducts have 9 m spans, round arches and coursed rubble, and were widened about 1890. [National Transport Trust](https://www.nationaltransporttrust.org.uk/heritage-sites/heritage-detail/longwood-and-three-other-viaducts)
- [I] Pitch less span leaves piers about 0.8 m thick at the springing, thicker below. Two-track width is 8.5 m (Lockwood [S]).
- [X] At Gauxholme a cast-iron span of 102 ft (31 m) crosses the canal. That is a precedent for one wide bay over our road.

### 6. Roadside within 10 m
- [M] OSM draws walls far more than any other barrier (Marsden: 237 walls, 26 retaining walls, 49 fences, 3 hedges).
- [S] A646 milestones: a thin stone flag with an arched head, pointing hands and distances.
- [I] Kerb 0.12 to 0.15 m high and 0.15 to 0.3 m wide, flags 1.8 to 2.5 m wide, soot-dark wall 1.0 to 1.4 m, iron handrails on steps, short iron bollards at ginnel mouths.
- **Not found:** local lamp heights. Keep the realm's 4.5 to 5 m column on the town street and leave the open canal reach unlit.

### 7. Growth, weather, light
- [M] Woodland is the largest mapped cover in the Hebden box (62 ha, against 31 of housing). At Marsden it is heath. [S] Wooded hillsides, open fields above, then moor (appraisal).
- [I] Oak, birch and sycamore on the slopes; alder and willow at the water; buddleia and ferns on walls; bramble. Mallards, geese, a heron. [X] Peregrines nest on Lister's chimney.

[M] Share of the A-road in direct sun, by solar hour (terrain only):

| | 9 | 11 | 12 | 13 | 15 | 17 |
|---|---|---|---|---|---|---|
| June, all four places | 100 | 100 | 100 | 100 | 100 | 100 |
| Equinox, Charlestown | 87 | 100 | 100 | 100 | 100 | 52 |
| December, Charlestown | 0 | 6 | 23 | 42 | 26 | - |
| December, Hebden Bridge | 61 | 82 | 76 | 30 | 0 | - |

**Smoke, then and now**
- [S] One resident recalls the town vanishing under "a great yellow black murk" by breakfast before smoke control. Others describe coal smoke hanging low from boat chimneys today. [Forum](https://hebdenbridge.co.uk/forum/2019/011.html)
- [X] Smoke control covers most of the district's towns.
- **Decision: today.** Mill chimneys cold. Thin grey smoke from about half the boats and one house in fifteen, autumn and winter only, lying flat below roof height. No steam.

**Night** [I]: warm lamps on the street, doubled in the canal. One mill is flats with scattered warm windows; one is dark. Chimneys and viaduct are black shapes. No aircraft lights.

### 8. Pictures
- [S] Lowry's stated palette was flake white, ivory black, vermilion, Prussian blue and yellow ochre, on a pure white ground. The pale gaps between things do the work, and a row of buildings reads as one plane until a tower breaks it. [Study](https://www.thehistoryofart.org/ls-lowry/painting-technique/) His *Industrial Landscape* sets the real Stockport viaduct in an invented town.
- [S] He was struck by a mill's black framework of "rows of yellow-lit windows" against a damp afternoon sky. [Wikipedia](https://en.wikipedia.org/wiki/Industrial_Landscape)
- [S] Trevor Grimshaw drew canals, viaducts and chimneys in black and grey graphite. [Gallery](https://wendyjlevy.com/gallery-artists/trevor-grimshaw/) Peter Brook painted Pennine snow with a spare palette. [Gallery](https://www.contemporarysix.co.uk/blog/60-the-art-of-peter-brook-snowy-scenes-quiet/)
- **Railway posters:** I found none of a mill town. The nearest is a 1924 cotton poster showing machinery indoors [X].
- **Games:** *Thank Goodness You're Here!* is set in an invented northern town [X]. I found no racing game with a mill valley.
- [I] Four tones make it read:
  1. pale sky or mist
  2. mid-grey hillside
  3. near-black walls and stacks
  4. one light line of water

  Colour goes only on boats and doors.

## How it sits beside the sea

**Recommended: canal terrace behind an outer ridge.** The hill side carries the terraces. The sea side becomes the valley floor (canal, mills, river, railway ledge), closed by a wooded ridge. The ridge hides the sea except at one gap and at the ends.

**Later variant: mill port at a river mouth** with a basin and sea lock, only on a `low` stretch. Real precedent: Ulverston, a short canal to Morecambe Bay with one 34 m sea lock [S] [Wikipedia](https://en.wikipedia.org/wiki/Ulverston_Canal). It would overlap the Japanese harbour and E5, so leave it out of the first build.

## Build brief (largest to smallest; all figures [I] unless tagged)

**1. Land and ends.** Total 1,400 to 1,700 m.

| metres | place |
|---|---|
| 0 to 150 | gritstone tunnel, wooded clough; a chimney top shows over the trees |
| 150 to 450 | **Terraces**: stacked rows up the hill, canal opens on the other side |
| 450 to 800 | **Locks**: three-lock flight, long mill rising from the water, humpback bridge |
| 800 to 880 | **Gap**: the ridge drops to about +3 m for 60 to 80 m; canal on a stone embankment; sea in view; overflow weir spilling down |
| 880 to 1,000 | **Viaduct** over road and canal |
| 1,000 to 1,300 | **Mill street**: mill one side, shops and terraces the other, the square corner |
| 1,300 to 1,600 | ridge fades over 200 m or more, walls and pasture, out by tunnel or stone bridge |

**2. Sections** [distance from centre line, height above road]. The game's `OFFS` start at the road edge, so subtract 4.5.

*Sea side, canal reach.* `w` is that length of water's own level, 0.8 to 3.4 m below the road.

| from to | what |
|---|---|
| 4.5 to 7.0 | kerb 0.12, flags |
| 7.0 to 7.4 | wall, 1.0 m above the flags, retaining on the canal side |
| 7.4 to 9.5 | grass bank down to w +0.5 |
| 9.5 to 12.0 | towpath, w +0.5 |
| 12.0 to 23.0 | water, 11 m, stone edges |
| 23.3 to 37 | mill wall straight from the water, or yard at w +0.6 |
| 37 to 60 | weaving sheds, yards |
| 62 to 71 | river, about 3 m below the yard |
| 78 to 87 | railway ledge, +8 |
| 120 | ridge crest, +24 to +30, trees above |
| 175 to 190 | sea |

- The crest stands about 13 to 14° from the road. Trees bring it to the measured 13 to 18°.
- The seaward face comes out at about 45 to 52°. Make it a wooded crag, not a grass slope.
- `OFFS[VAL]` ends at 170, so it needs one or two more rows.

*Hill side, stacked terraces:* [4.5,0] [7,0.12] [8,0.2] [17,0.3] [17.3,5.5] [23,5.8] [32,6.2] [32.3,11.5] [38,12] [47,12.4] [47.3,18] [60,20] [100,40] [160,66] [240,95].
- Each step is a retaining wall two storeys high with a street on top.
- Between rows use wooded bank at 28 to 35°.
- `OFFS[MTN]` ends at 20, so this needs new rows or its own mesh.

*Open reach, hill side:* [8,0.8] [15,2.8] [30,6.6] [60,12] [100,24] [150,42] [200,58]. Slightly steeper than Charlestown [M basis].

**3. Canal rule.**
1. Water, edges and locks are their own mesh, level and marked `final`. Never use the land profile for the vertical sides.
2. Each length has one height. When the road has moved 2.4 to 2.8 m from it, place a lock.
3. Limit this zone's road to 4 %, with one 6 % pitch at the exit. At 3 % a lock falls every 80 to 90 m, which matches Marsden [M].
4. Heights just under road level are squashed by `lift()`. Check the bank against the water at every lock.
5. At the tunnels the canal goes into its own low stone arch, 4.5 m wide and 3 m high. It must not just stop.

**4. Road rhythm.**
- Five to seven bends per km, radius 60 to 130 m, turning 15 to 40°. Tighter than real, for driving.
- One corner of 80 to 100° at 18 to 22 m round a mill's end, in the mill street.
- Two straights of 120 to 160 m: beside the locks, and through the viaduct.
- Keep heading inside 54°: bend out before the square corner.

**5. Mills.** One large and two or three small.

| | large | small |
|---|---|---|
| plan | 55 to 75 × 15 to 18 m | 30 to 40 × 10.5 to 13 m |
| storeys | 5 × 4.0 m | 3 to 4 × 3.1 m |
| bay | 2.8 m | 2.5 m |
| window | 1.5 × 2.4 m, 4 × 6 panes | 1.2 × 1.8 m |
| roof | 28 to 30° slate, or two gables with a valley | 28° stone slate |

- Sill band on every floor, flush lintels, corner stones, paired gutter brackets.
- Stair tower 5 × 5 m, rising 5 to 6 m over the eaves, tank or flat cap on top.
- Loading doors one above another in one bay, with a hoist beam.
- Engine house 7 × 12 × 9 m, with two or three round-headed windows 1.6 × 5 m.
- Weaving shed: six to ten ridges **6 m** apart, 3.5 m to the gutter, 4.6 m to the ridge. Glass faces north by the compass, not the road.
- About one window in eight boarded or bricked up.

**6. Chimneys.** Three to five per zone, no two alike: one of 55 to 62 m, two of 28 to 36 m, one square stump of 12 to 15 m.
- Octagonal stone: base 5.4 m square and 6 to 8 m high, sloped shoulders, shaft 4.4 m narrowing to 2.8 m at 60 m. Two string courses, 16 brackets, coping, short brick cap with iron straps.
- One round brick with a wider moulded top. Three iron bands on one of them.
- Stand them behind or beside the mill, never in the roof.

**7. Terraces.** 5.0 m plots, 8.4 m deep, rows of 4 to 12, storeys 2.8 m, roof 32 to 35°.
- **Over-and-under:** four storeys to the lower street, two to the upper, ridge about 14 m over the lower street. Doors on both streets.
- Two or three rows step up the hill. One runs diagonally, each house 0.5 to 0.8 m above the last. One wedge-shaped end house.
- Flat fronts, door on the pavement, one or two windows a floor, stone sill and lintel. A stack on each party wall with four to six pots.
- Back yards 4 × 5 m, wall 1.8 m, outhouse 1.5 × 2 m, washing line.
- A ginnel with steps and a handrail every 40 to 60 m.

**8. Locks and bridges.**
- Chamber 22 × 4.3 m, walls 2 m wide with rounded copings, 3.4 to 4 m deep empty.
- Two gates at each end, meeting in a shallow V. Balance beams 5 m long and 0.35 m square, black with white ends.
- Overflow channel 1.5 m wide beside it, one white step. Lock cottage at the top lock only.
- Humpback bridge: 14 m long, 5 m wide, arch 6.5 m wide and 3 m over the water, crown 1.2 to 1.5 m over its ends, round coping.
- Boats: 12 to 18 × 2.08 m, cabin top 1.3 m over the water, chimney 0.5 m. Six to ten moored, 8 to 15 m apart, plus one afloat at walking pace. Colours: deep green, navy, oxblood, one ochre. No readable names.

**9. Viaduct.** 11 to 13 arches at 11 m pitch, 9.5 m clear, 8.5 m wide, deck 16 to 18 m above the road. Piers 1.5 m at the springing, widening downward.
- The road needs **one bay of 15 to 16 m**, with at least 6 m clear over the full width. Copy the wider masonry of `bridge.js`, not the narrow bays.
- Empty track, or a plain two-car train later. Not the Japanese train.

**10. Within 10 m of the road.** Kerb and flags in the built parts. Grit verge and dark wall elsewhere. Setts only on side-street mouths, ginnels, yards and the humpback. Realm lamps every 28 to 35 m on the mill street. Phone box, pillar box and one arched milestone with marks but no place name. Signs: 30 mph at the ends, 20 in the street, one bend sign, white-on-black chevrons at the square corner.

**11. Landmarks,** one each 200 to 300 m: tall chimney, stacked terraces, lock flight, large mill, sea gap, viaduct, square corner. The 60 m chimney may stay in view through several bends, as the Tor does.

**12. Reused and new.**

| reused [C] | new |
|---|---|
| `face, sash, door, steps, railings, slope, wall, fieldWall, gate, pillar, phone, column, bench` | mill, chimney, weaving shed, engine house |
| roof and stack work from `coastguard` (no bays, a plain row) | flat-fronted terrace and over-and-under row |
| `church` (dark stone chapel), `barn` with `moor` above the houses | lock, canal, towpath, humpback bridge |
| stone road viaduct masonry in `bridge.js` | railway viaduct across the road |
| gritstone portals, moor walls, oak and thorn trees, `W.plume` made small | narrowboat, retaining-wall streets |

`victorian` always draws bays, stone trim and a front garden, so it is wrong for this zone except for one better row.

**13. Palette.** *Sampled earlier in this project's sheets* [C]; the rest is **proposed, not sampled**.

| use | hex | | use | hex | |
|---|---|---|---|---|---|
| sooty gritstone | `#6d6250` | [C] list | canal, day | `#4d5a4a` | proposed |
| gritstone, mid | `#7a7260` | sampled | canal, sky glint | `#a9b5b3` | proposed |
| gritstone, lighter | `#857c69` | [C] list | setts, dry / wet | `#77736a` / `#45464a` | proposed |
| soot, deepest | `#3a352e` | proposed | flags | `#a7a196` | sampled |
| cleaned stone | `#b39a6e` | proposed | brick chimney | `#7d4a3a` | proposed |
| iron stain | `#9a6a3e` | proposed | wood, summer | `#4f6b3c` | proposed |
| blue slate | `#4a4d55` | sampled | moor top | `#8a8150` | sampled |
| stone slate | `#7d7562` | sampled | mist | `#c9cdca` | proposed |

Share of walls: 55 % sooty, 30 % mid, 15 % cleaned. Clean whole houses, stopping dead at the party wall. Keep cleaned stone greyer than Bath and Cotswold stone.

**14. Must NOT appear.** Real town, mill or canal names; brands; a copy of Salts, Lister or Wainhouse. Honey stone, thatch, timber framing, red clay roofs, white render rows, big bay windows. Smoking factory chimneys, clogs-and-caps figures, cobbled main road. Anything Japanese, including concrete banks and guardrail. Glass office blocks.

**15. Risks.**

| risk | do this |
|---|---|
| Dark and dreary | Pale sky and mist behind, light water, cleaned houses, coloured doors and boats. Keep lit walls at `#6d6250` or lighter. |
| Reads as the Japanese industrial bay | Stone, gables, window grids, no steel pipes or striped stacks. Compare both in one shot. |
| Canal tilts or floats | Fixed levels, a lock test: water flat within 1 cm, bank gap under 5 cm. |
| Water looks like the sea | Still, narrow, green-brown, hard stone edges, mirrored walls. |
| Ridge looks like a dumped wall | Long tapers, uneven crest, wood over it, the gap with worked stone sides. Check from the sea and 1 km back. |
| Window count too heavy | Draw mill windows in the wall shader where possible. Model them only within about 40 m. |
| Terraces float on the slope | Each row sits on its own retaining wall. Split a row wherever the road rises more than 0.8 m along it. |
| Viaduct pier in the road | Test the wide bay against `limit + margin` on the real bend. Place it only on the straight. |
| Chimneys pop in | Draw them as far as the terrain reaches (1.8 km), not at the 1 km detail limit. |
| Square corner unfair with traffic | Open the inside with a yard and low wall. Place chevrons 40 m before. |
| Slate or doors turn colour in autumn | Keep greens dark and blue-leaning, as the realm rule says. |

## Still needed from photos
Colours of every surface; chimney taper and tops; pane patterns; balance beams and paddle gear; humpback arch shape; over-and-under fronts from below; ginnels; wavy-bar railings; canal at night; snow on setts.

**Likely Wikimedia Commons categories** (names guessed, not checked, because Commons was off limits): Hebden Bridge; Rochdale Canal; Locks on the Rochdale Canal; Huddersfield Narrow Canal; Slaithwaite; Marsden, West Yorkshire; Todmorden; Salts Mill; Saltaire; Cromford Mill; New Lanark; Mill chimneys in England; Narrowboats; Slaithwaite Viaduct; Lydgate Viaduct; Terraced houses in West Yorkshire; Weaving sheds.

## Not found or not verified
Carriageway width, lamp heights, chimney taper, balance beam and weir sizes, water depth, humpback arch size, ginnel and stack sizes, local sett size, number of surviving chimneys, and a mill-town railway poster. Later-mill storey height is worked out, not read. Cleaning dates outside Hebden Bridge are unconfirmed. Rossendale and New Lanark were not measured in any detail: Rossendale gave only building sizes, New Lanark nothing.

## As built (E3, 2026-12-29)

Files: `src/world/mill.js` (the plan and the land: canal, banks, terraces' shelves, ridge, sea cliff, viaduct, chimneys),
`src/world/millworks.js` (mills, sheds, houses, steps, locks, bridges, boats), with `england.js` (draws them), `moor.js` (the hill
behind), `surf.js` (`canal` water), `pavement.js` (flags), `world.js` (kind `mill`, road shape, short swells of the road flattened).

- **Road:** about 1.4 km, long gentle bends beside the water; steepest 10 % at its ends.
- **Canal:** level reaches 0.65 to 3.2 m below the road, 9 or 10 locks of 1.7 to 2.6 m, two humpback bridges, 22 to 24 boats,
  a low tunnel mouth at each end. Iron railings stand on two thirds of it, so the driver sees the water; a stone wall on the rest.
- **Buildings:** one big mill of five floors and seven or eight smaller, saw-tooth sheds, cottage rows on the far bank, about 400
  terrace houses in up to three steps up the hill, five chimneys of four kinds. Three soot tones, about 15 % cleaned.
- **Landmarks:** a viaduct across road and water (lowest over the road about 16 m), and a gap in the ridge where the sea shows.
- **Checked:** realm laws on seeds 7, 21, 101 all 0; holes 1 in 731,000 points (a lock's edge, nothing to see), 18 points of
  crack under 0.1 m at the kerb, not visible; things standing in each other (`solid-clash.js`, new, seeds 7 and 21): only party
  walls, as meant; Japan identical on seeds 7, 42, 101; streaming about 9 ms at worst apart from one stray 17 to 20 ms frame per
  run, at a different place each time; 1.0 to 1.19 M triangles loaded. All seasons and four times of day looked at.
- **Fixed in the check:** lock beams went into the mill wall behind them (cut short there now); a boat scraped a wall; full oaks
  three rows deep cost 0.4 M triangles (front row only now).
- **Not done:** the river, a railway ledge, the square corner, smoke from stacks and boats, milestones, a chapel. **Colours come from
  the written research; no mill photos seen yet** (Commons is still sending the gorge set). Compare when they arrive.

## Upgrade pass (2026-12-30)

What was wrong: the houses stood along the road only, on flat ground, and the slope across the water was empty wood.

- **Streets cut into the slope** (`P.hangs`): two or three terraces one above the other across the canal, each on its own shelf and
  retaining wall, 48 to 90 m out. **Streets that climb** (`P.climbs`): two rows face to face up a setted lane, each house stepped up
  from the last. On seed 42: 5 hillside streets, 6 climbing ones, 694 houses. The roadside wall opens where a lane meets the road.
- **Each row has its own habits** (`habit`), after a photo of a Yorkshire row: a third have stacks of brick with tall dark pots, a third
  soot-black lintels and sills; the rest are stone and pale. Stone greyer than before; coursed stone on near fronts; windows in end gables.
- **Lighter far things:** `farHouse`, and `plainFar` in trees.js (same crown, few boughs) for woods more than 38 m out.
- **Fixed:** a phone box stood round a lamp column at 6,174 m on seed 42 (boxes now go midway between lamps).
- **Checked (seed 42):** 0 holes in 466,861 points; nothing over 0.5 m into anything else except the big mill's hoist, which hangs
  over a boat as it should; nothing in the road; realm laws 0 on seeds 42 and 101; worst streaming frame 11.7 ms, p99 7.4.
  At 1920 x 1080 on this laptop 6.5 to 8.7 ms a frame (7.0 on the moor just before). Day, evening, night, autumn, snow looked at.
- **Not checked:** a drive at speed, a weak laptop. **Not built:** river, railway ledge, smoke, milestones, chapel. Only nine photos
  arrived from Commons (one told us much).
