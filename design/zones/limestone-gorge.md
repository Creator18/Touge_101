# English limestone gorge: research and build brief (zone-list E2)

No project files changed, no photos fetched, Commons not called. Scripts and data: `/private/tmp/claude-501/s/698970227014/scratchpad/gorge/`.

**Tags:** [S] page or PDF text read. [X] search extract only. [M] measured by me. [I] inferred, no source.

**How [M] was done.** Road, cliffs, car parks and buildings come from OpenStreetMap (api.openstreetmap.org). Heights come from AWS Terrarium z15 tiles (`s3.amazonaws.com/elevation-tiles-prod`), about 3 m per pixel, whose headers name Environment Agency 2 m lidar. Limits:
- Distances are from the road's **centre line**. "South" and "north" are nominal, because the road winds.
- Bare-ground lidar rounds vertical faces and cannot show overhangs, so real faces are steeper.
- Cheddar is measured from 900 to 2,100 m down the road, every 25 m. Above 750 m the tiles fall back to a coarse model, so I ignored them.
- Winnats fell on the coarse model, so I give no Winnats sections. The 1 m government lidar service refused me (rate limit).

## Findings

### 1. Cross-section
- [S] Cheddar's south cliffs reach 120 m, mostly vertical and aligned on joints. The beds dip about 20° into them, which keeps them stable. The north side is cut back almost to the dip, in steep bedding slabs. The section is an asymmetric V, and the floor "meanders between rock buttresses". [GCR vol. 12 ch. 5](https://data.jncc.gov.uk/data/c144ac6d-f6d0-44e6-8356-62b6a9d62c96/gcr-v12-karst-and-caves-of-great-britain-c5.pdf)
- [S] Maximum depth 137 m. [Wikipedia](https://en.wikipedia.org/wiki/Cheddar_Gorge)
- [S] Winnats: under 1 km long, cliffs up to 100 m, scree over most lower slopes, floor falling from 400 to 250 m. [GCR ch. 4](https://data.jncc.gov.uk/data/c144ac6d-f6d0-44e6-8356-62b6a9d62c96/gcr-v12-karst-and-caves-of-great-britain-c4.pdf)
- [S] Burrington: smaller cliffs, beds dipping about 60° north (same ch. 5).
- [X] Gordale: overhanging walls about 100 m high, narrowing inward. [Wikipedia](https://en.wikipedia.org/wiki/Gordale_Scar)

[M] Cheddar, 10th / 50th / 90th percentile:

| | sheer side | grassy side |
|---|---|---|
| centre line to foot of slope (+2.5 m) | 6 / 12 / 21 m | 6 / 9 / 21 m |
| to +20 m | 18 / 27 / 42 | 26 / 36 / 74 |
| to +50 m | 36 / 54 / 131 | 61 / 81 / 154 |
| to +80 m | 51 / 82 / 139 | 105 / 124 / 166 |
| highest within 240 m | 96 / 131 / 148 | 71 / 112 / 128 |
| steepest slope | 51 / 69 / 75° | 36 / 50 / 60° |
| skyline angle from road | 40 / 50 / 60° | 29 / 36 / 43° |

- [M] Wall to wall: floor 17 / 24 / 36 m; at +20 m, 53 / 65 / 127 m; at +50 m, 111 / 132 / 227 m. Narrowest found: floor 15 m, 45 m at +20.
- [M] The sides swap locally: for about 100 m near 1,900 m the north side is the steeper.
- [M] The mouth opens over about 550 m. The north wall's height 60 m out falls from about 40 m to nothing; the south side still has a 30 m bank.

### 2. Road
- [M] 15 bends in 1.25 km, one per 83 m. Median radius about 39 m, tightest 16 to 23 m. Most turn 20 to 80°; three turn 108 to 148°.
- [M] Median gap between bends about 17 m; longest near-straight 65 m.
- [M] Average gradient 7.3 %; over 50 m lengths, median 7.5 % and 90th percentile 12.6 %.
- [S] Maximum 16 % at Cheddar and over 28 % at [Winnats](https://en.wikipedia.org/wiki/Winnats_Pass). Both exceed the game's 10 %.
- [M] The real road's heading swings through about 200°, so it cannot be copied. Use its rhythm only.
- [M] OSM tags: Cheddar two lanes, 20 mph at the mouth, 30 mph in the gorge, 60 mph above. Winnats has no lane markings. OSM draws walls beside Winnats and hardly any barrier in Cheddar.
- [M] 14 car parks touch the road in the last 1.7 km, typically 40 to 90 m long. Two measured 7 and 10 m deep. They sit on both sides, on the insides of the floor.
- [X] After rockfall, a bund of about 300 tonnes was planned for one car park, costing 9 of 37 spaces. [Parking Review](https://www.transportxtra.com/publications/parking-review/news/73565/cheddar-gorge-parking-area-to-be-made-safer)
- **Not found:** carriageway width. 5.5 to 6.5 m is my guess [I]. The game's 9 m (`track.js`) will look wide.

### 3. Rock
- [S] Major joints run NNW to SSE and set the lines of the walls (GCR ch. 5).
- [S] Colours by bed: pale grey massive-bedded oolite, white oolite, dark grey-black splintery limestone, massive grey limestone. [BGS](https://www2.bgs.ac.uk/mendips/rocks/lowerC_rocks.htm)
- [S] One Mendip section has beds of 1 to 2 ft; shaly partings reach 2 in. [BGS memoir](https://webapps.bgs.ac.uk/memoirs/docs/B01668.html)
- [X] High Rock is about 100 m tall. [Mountain Project](https://mountainproject.com/area/108047452/high-rock)
- [S] No collapse debris lies in Cheddar's floor; Winnats has scree.
- [M] OSM maps cave mouths at road level and high on the walls. [S] Gordale's upper fall comes through a rock arch. [GCR](https://geoguide.scottishgeologytrust.org/p/gcr12/gcr12_malhamcoveandgordalescar)
- **Not found:** joint spacing, buttress and pinnacle widths, streak or lichen colours. Take these from photos.
- [I] Outline against other rocks:
  - limestone: upright, flat-topped, square-shouldered, with continuous level lines and narrow dark slots
  - granite: rounded, sparse curved cracks
  - gritstone: low, brown, one tier, bulging
  - basalt: narrow columns, no beds

### 4. Growth and animals
- [S] Yew, elder, pussy willow and turkey oak on ledges; gnarled yew, whitebeam and holly lower down; hazel, hawthorn, blackthorn and bramble scrub; springy short turf. [Cheddar fact sheet](https://dc0s12ea1xc9j.cloudfront.net/organisation/3/entities/files/81/Cheddar-Gorge-2015-A4-Education-Fact-Sheet---Living-Things-in-Cheddar-Gorge.pdf)
- [X] Cliff whitebeams of one kind grow 5 to 10 m, rooted in crevices. [Avon Gorge](https://avongorge.org.uk/?p=3377) Ancient yews grow on the face and top edge of limestone cliffs. [BSBI](https://bsbi.org/wp-content/uploads/dlm_uploads/Swaledale_relict_woodland.pdf)
- [S] Goats and feral Soay sheep; peregrine, raven, buzzard, kestrel (Wikipedia). [X] Jackdaws. [National Trust](https://nationaltrust.org.uk/visit/somerset/cheddar-gorge/things-to-see-and-do-at-cheddar-gorge)
- [X] About 250 diseased ash felled at the top of the gorge. [Nub News](https://cheddar.nub.news/news/local-news/b3135-at-top-of-cheddar-gorge-reopens-after-250-dangerous-ash-dieback-infected-trees-removed)
- [I] Ledge yews 3 to 5 m, ash 8 to 14 m on the floor. Ivy hangs in clefts. Winter: bare ash, black-green yew and ivy. Autumn: yellow ash, buff whitebeam, straw turf. Spring: whitebeam silver.

### 5. Works of people
- [X] Loose rock is removed by rope teams during closures. [BMC](https://thebmc.co.uk/cheddar-gorge-closure) My searches found no mention of netting. That is not proof there is none.
- [S] 274 steps up the side and a watchtower on top (Wikipedia). [X] The tower opened in 1908 and has 48 steps. [Countryfile](https://www.countryfile.com/go-outdoors/walks/cheddar-gorge-somerset) At 0.19 m a step that is about 9 m, so 10 to 12 m overall [I].
- [M] Mouth buildings: typically 5 to 9 m deep, 8 to 17 m long, 2 to 7 m from the centre line by OSM. Two tearooms: 6.4 × 13.9 and 4.7 × 15.8 m.
- [X] One early 19th-century cottage: painted rubble, double Roman tiles, brick end stacks. [Historic England](https://historicengland.org.uk/listing/the-list/list-entry/1059077)
- [X] Lime kilns: draw arch about 2 × 3 m on [one](https://historicengland.org.uk/listing/the-list/list-entry/1021013); top 5.5 m up on [another](https://historicengland.org.uk/listing/the-list/list-entry/1020890).

### 6. Pictures
- [S] Mayo's 1930s railway poster is one-tone, the rock face filling the sheet, tiny cars and people at bottom left. [Dealer](https://www.originalrailwayposters.co.uk/product/cheddar-gorgemayo) [X] It was made from a charcoal drawing. [Science Museum](https://collection.sciencemuseumgroup.org.uk/objects/co229485/this-england-of-ours-the-mendips-at-chedder-gorge)
- [S] Ward's *Gordale Scar* (3.3 × 4.2 m) bends perspective to raise the cliffs and puts animals in the foreground for scale. [Tate](https://www.tate.org.uk/art/research-publications/the-sublime/james-ward-gordale-scar-a-view-of-gordale-in-the-manor-of-east-malham-in-craven-yorkshire-r1105589)
- **Not found:** a racing game with such a gorge, or text on how many values artists used.
- [I] Draw it in three values plus sky: lit face, shaded face, near-black clefts. Clefts get the heavy line; beds get thin broken lines; leave large faces blank.

### 7. Light
[M] Share of the Cheddar floor in direct sun, by **solar** hour, from terrain and sun geometry:

| | 9 | 11 | 12 | 13 | 15 | 17 |
|---|---|---|---|---|---|---|
| June | 47 % | 90 | 93 | 97 | 97 | 57 |
| Equinox | 0 | 23 | 40 | 57 | 70 | 13 |
| December | 0 | 0 | 0 | 7 | 3 | - |

- [I] Cheddar's sheer wall faces roughly north, so it is mostly in shade; the grassy side takes the sun.
- [I] Night: no lamps beyond the mouth; headlights sweep pale rock. Rain: rock darkens in vertical streaks, clefts drip. Mist: lies on the floor and cuts off the rims. Snow: on ledges and turf, not faces.

## Build brief (largest to smallest; all figures [I] unless tagged)

**1. Land and ends.** Total 900 to 1,400 m.
- The sheer wall is the hill side. The seaward side becomes a **limestone spur** between road and sea: grassy inner slope, crest 90 to 130 m out, then falling behind to the sea.
- *Entry, 200 to 250 m:* the spur rises from road level as a turf nose with small outcrops. The hill grows a 10, then 25, then 60 m scar. The first bend hides the interior.
- *Exit, 300 to 500 m:* the spur drops in two or three steps until the sea shows. The mouth hamlet goes here.
- One mid-gorge gap, 40 to 60 m long, where a dry side valley cuts the spur down to about 12 m and shows sea.

**2. Sections** [distance from centre line, height above road]. Tarmac edge is at 4.5. Based on the measured places, then sharpened into tiers.

| place | sheer side | grassy side |
|---|---|---|
| **Narrow** (60 to 90 m long) | [6,0.4] [8,3] [10,16] [15,18] [17,42] [24,46] [27,74] [38,80] [60,98] [120,108] | [6,0.5] [9,4] [21,20] [30,28] [51,50] [70,72] [100,84] |
| **Middle** (120 to 200 m) | [8,0.5] [14,3] [24,14] [27,30] [38,34] [42,60] [60,66] [87,82] [140,105] | [7,0.5] [12,4] [36,20] [75,50] [110,70] |
| **Wide** (70 to 120 m) | [14,0.4] [20,3] [24,20] [60,26] [110,34] [117,55] [150,85] | [18,0.5] [26,5] [45,18] [80,36] [115,52] |

- Order: entry, middle, narrow, middle, wide, narrow, middle, narrow, exit. Blend over 25 to 40 m, never at one line.
- Once per gorge, let the grassy side carry a 25 m scar for about 100 m [M basis].
- If the height costs too much, scale heights to 0.75 but keep the distances. Skyline angles must stay above 40° (sheer) and 28° (grassy).

**3. Rock face rule.**
1. *Beds:* one set of parallel planes for the whole gorge, dipping about 20° **into the sheer wall**. Along the road they look nearly level (0 to 5°).
2. *Bed thickness:* mostly 0.8 to 2.5 m; one massive band of 6 to 10 m per tier; a few thin packs of 0.3 to 0.6 m. Partings are 0.1 to 0.3 m dark set-backs. Every fourth to sixth becomes a ledge 1 to 4 m wide.
3. *Joints:* two upright sets, about 75° apart, fixed to the compass, not the road. On bends the wall therefore steps in and out like a saw.
4. *Buttresses:* 8 to 22 m wide, 3 to 9 m proud, flat-fronted, running up through one or two tiers. Clefts 1 to 4 m wide and 3 to 8 m deep, narrowing upward.
5. *Pinnacles:* two to four per gorge, 5 to 9 m wide, 15 to 30 m high, split from the wall by a cleft, flat or notched on top.
6. *Unlike `cliff.md`:* beds **do** carry on from one buttress to the next at the same height. Faces are bigger, squarer and calmer.
7. *Grassy side:* turf at 32 to 45°, broken by bedding slabs 10 to 30 m long lying almost along the slope, and short scars 2 to 6 m high.
8. *Foot:* turf and scree aprons at 32 to 36° under clefts only. Blocks 0.3 to 2 m, squared.

**4. Road rhythm.**
- One bend per 70 to 95 m. Radius mostly 30 to 50 m; two or three of 16 to 22 m turning 90 to 109°. Alternate directions so the heading stays inside 54°.
- Links 10 to 35 m; one straight of 65 to 80 m, in the wide part.
- Gradient 6 to 8 %, easing to 3 % in the tightest bends, 10 % for one 80 m pitch.
- Put a buttress on the inside of each tight bend and the tallest wall facing the driver on its outside.

**5. Landmarks,** one every 150 to 250 m, never two in one view:
- high wall, the tallest, facing a tight bend
- pinnacle group
- through-arch or eyehole high up, 4 to 6 m
- road-level cave mouth, 3 to 5 m wide, 2.5 to 4 m high
- lookout tower on the rim above the mouth
- lime kiln, 5 to 6 m high, in the wide part or the mouth
- step flight up the slope beside the hamlet

**6. Within 10 m of the road.**
- No kerb inside the gorge: worn edge, 0.5 to 1.5 m of short turf or grit, then rock or bank.
- Squared boulders 0.6 to 1.2 m, every 3 to 5 m along lay-bys only.
- Low dry stone wall, 0.9 to 1.1 m, on the spur side at the ends and in the gap.
- Three to five gravel lay-bys, 40 to 80 m × 7 to 10 m; one with a turfed rubble bund 1.5 to 2 m high.
- Faded centre dashes; none in the narrow places. Signs: one falling-rocks triangle at each end, a bend triangle, 30 mph entering and 20 mph at the hamlet. Check against `speed-signs.md` and `curve-signs.md`.
- Hamlet: four to seven buildings, 5 to 9 × 8 to 17 m, two storeys, painted or bare rubble, clay double Roman tiles, brick stacks, one tearoom with outdoor tables. Keep at least 7 m from the centre line.
- Ledge trees every 12 to 25 m of ledge, in clefts and on tier tops. Goats in threes to sixes on ledges and slope, some near the road. Jackdaws circling.

**7. Palette: proposed, NOT sampled. Replace from photos.**

| use | hex | use | hex |
|---|---|---|---|
| clean fresh face | `#dcd8ca` | yew | `#26382b` |
| lit weathered face | `#bfc0b6` | ivy | `#35502f` |
| shaded face | `#868c8e` | ash | `#6f8f45` |
| dark beds | `#6c7072` | whitebeam | `#a3b392` |
| cleft | `#34393c` | turf, summer | `#83a04c` |
| water streak | `#55595a` | turf, winter | `#9a9561` |
| rust stain (under 5 %) | `#b8835a` | scree | `#c9c6b9` |
| wet face | `#747a7b` | clay tile | `#a9583c` |

**8. Must NOT appear.** Nets, sprayed concrete, rock bolts, concrete lattice, white guardrail, cedars or anything Japanese; columns; rounded boulders; heather or brown gritstone; honey-coloured Cotswold stone; a stream along the road; street lamps inside; real names, cheese shops or cave-show branding.

**9. Risks.**

| risk | do this |
|---|---|
| Reads as the Japanese cliff | Pale colour, level beds running through, flat tops, ledge yews. Compare both in one screenshot. |
| Beds read as brickwork | Vary thickness 4:1, never stagger joints like masonry, break only about one bed length in four. |
| Spur looks like a dumped wall | Long tapering ends, stepped crest, outcrops before it starts; check from the sea side and 1 km back. |
| Land folds over itself on 14 to 22 m bends | Inner wall points cross the bend centre at 10 to 20 m. Limit inner-side reach to about 0.7 × radius, or build the inside buttress as its own mesh. |
| Two high walls cost too much | They also hide things: cull what lies behind. Full facets below 35 m, half to 80 m, flat bands above. |
| Dark, dull driving | Keep the sheer face's shade light and cool. Use the wide place and the gap as light breaks. |
| Camera or shadow trouble in narrows | Keep the lowest 4 m clear beyond 6 m from the centre line; test every camera at the tightest point. |
| Blind bends unfair with traffic | Turf aprons, not rock, on the inside of the three tightest bends. |
| Holes behind relief | Solid backing behind every piece; run `hole-test.js`. |

## Still needed from photos
Joint spacing, pinnacle size, ledge depth, all colours, carriageway width, and whether netting exists. Good subjects: Cheddar's High Rock and the pinnacles downstream, Winnats from the road, Burrington's Rock of Ages, Gordale's inner walls.

---

## As built (E2, 2026-12-29)

Files: `src/world/limestone.js` (both walls, sea cliff, what stands there), with `moor.js` (the hill behind the wall),
`england.js` (ledge trees, houses at the mouth), `trees.js` (`ledge`, a light tree), `world.js` (kind `gorge`, road shape).

**From the photos** (seven looked at so far, six of the road through Cheddar): square prows stand one behind another
like stage flats; trees pack the clefts and sit on every ledge; warm grey rock, blue-black water streaks, gold on the
upper edges; small caves at road level; blocks along the verge. The report's colours were replaced by these.

- **Road:** bends of 17–25 m, 28–52 m and a few of 52–82 m, short links, one straight now and then; 1.1–1.2 km long.
- **Walls:** masses about 14 m wide, clefts between, three tiers with ledges on the hill's side (36 % of ledges missing, so
  some faces run 40 m); grass with scars on the sea's side, a crest 60–80 m out, a cliff behind it to the sea.
  Wide, middle and narrow places every 90 m in the report's order; heights about 0.85 of the real ones.
- **Gaps:** about one every 840 m the spur is cut down and the sea shows.
- **Stands in it:** pinnacles, road-level caves, a lookout tower near each end, lime kilns, sheep, squared blocks,
  white houses and rubble barns under clay tiles where it opens out.
- **Checked:** realm laws on seeds 7 and 21 all 0; no holes in 843,000 points from above, no cracks; from the road
  (`back-test.js`, new) 4 of 8,000 rays met a surface from behind, all at one place where nothing shows; streaming worst
  10.9 ms, 1.17 M triangles loaded (downs 1.03 M); Japan's first realm identical on seeds 7, 42, 101; summer, autumn,
  evening, night and morning looked at.
- **Snow:** looked at half settled: white on the verge and ledges, the faces bare, ash trees leafless.
- **Not done then:** through-arch and lay-bys (see the upgrade pass below), jackdaws.

## Upgrade pass (2026-12-30)

**What was wrong** (nine driver's views): big blank slab faces; ivy in ruler-straight rectangles; walls meeting the turf in a clean
line; lonely grey cubes on the verge; no lay-bys, no arch.

**What the photos do** (Cheddar, Trow Gill, Cave Dale): faces split by upright joints into ribs, long bed cracks sloping slightly right
across, a toothed skyline, ivy hanging in ragged drapes, fans of white stone through the turf at the foot, scrub in the clefts,
gravel lay-bys with cars in a row under the wall.

**Built** (`limestone.js`, `layby.js`, `world.js`):
- each mass is 2 to 5 **ribs**, each up to 1 m proud or back, its top broken off at its own height (a sixth of them stand 2 to 5 m up as teeth);
- a dark tapering **crack** where ribs meet; **beds** at one set of heights for the whole gorge, 5.5 % along the road, every fourth unbroken;
- **ivy** hangs from cleft rims in tongues of small leaves, laid on the rock itself;
- **foot:** stone fans under clefts, chips and a few boulders thickest at the wall, brambles along it, white stones through the slope's turf;
- a **natural arch** out on the first ledge, about one every 900 m (sky shows through it from the road);
- **lay-bys**: on straights of 54 m or more, 4.9 m of trodden stone, up to seven bays, about half taken, P sign and bin.

**A trap fixed:** the rock's triangles chose their front by a rough point behind the wall. The side walls of clefts run nearly across the
road, where that point is ambiguous, so some faced backwards and showed sky. They now take their front from the sheet's own order (`back()`).

**Checked:** 0 holes in 513,620 points (seed 49183) and 335,013 (seed 21), 0 cracks in 150,780; 10,000 level rays, 0 real see-through
places in those followed up; 0 clashes on both seeds; realm laws, leaks and overlaps 0 (seed 7); worst streaming step 10.2 ms (another
system's house); 1920 x 1080 rockiest view 6.05 to 6.99 ms. Day, evening, night, autumn and settling snow looked at.
**Not checked:** a live drive at speed, a weak laptop, auto drive past the lay-bys. **Not done:** jackdaws.
