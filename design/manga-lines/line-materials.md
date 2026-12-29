# Line by material (upgrade item 125)

Built 2026-12-28 (src/cars/kit/materials.js, src/world/track.js toon({ marks })). Researched 2026-12-28. Read `lines-overview.md`, `line-weight.md` and `line-distance.md` first.

## Built
strokes down the slope on rock, earth, thatch and leaves in full; faint on buildings and things; a few ticks on lit rock; along the road on level ground; none on water. Cracks, joints, stains and patches are the real ones built in items 1-111. Not built: loops of leaves, ink grass blades, strokes on water, a drawing sheet.

**Identity:** two or three marks for each material, placed in patches at the edge between light and shade.
**Not this:** a texture laid evenly over everything.

## What was looked at
| material | where | how it is drawn |
|---|---|---|
| rock, faceted | *Sand Land*; mountain lesson (Sato); MAEDAX rocks | one direction of strokes per facet, turned at each edge; ridge line zigzags and splits light from shade; strokes run down the slope; outline drawn last; stones overlap and differ in size |
| cliff at night | *Initial D* | short broken dashes along travel, broken joints, no outline |
| rock, dark | *Summit of the Gods*, Taniguchi's shore | black in the cracks, white snow or foam against it |
| broadleaf trees | *The Walking Man*; *5 Centimeters per Second*; Asano; silhouette lesson | closed wavy clumps of small loops, denser below; white sunlit leaves cut out of black; branches seen through gaps |
| leaves near | leaf lesson (Sato) | never finish every leaf; gaps black; one or two layers of strokes for shade |
| cedar wood | *17 Creators* | trunks black upward, few white edges, black behind |
| grass and field | *Emma*; *Saturn Apartments*; grass lesson (text partly read) | tufts from a dark base, blades tapering up; whole plants only in front |
| ground | Yukinoco forest article | strokes in one direction; fallen leaves are left white with strokes round them |
| water | Taniguchi; *Children of the Sea*; *Japan Sinks* | short level strokes, longer near; white bands; upright white cuts for reflections |
| tiles | *Uzumaki*; *Japan Sinks* | near roof full rows; others only rows of strokes on the shade side and the eave edge |
| wood | *Uzumaki*; Mizuki's houses | board lines, a few grain strokes at ends and knots |
| concrete | *5 Centimeters per Second*; Otomo | **left blank**, joints only, stains from the top edge, tufts at the foot |
| stone wall | Asano; *17 Creators* | thick dark joints that vary, stone faces nearly empty |
| asphalt | *Initial D*; Asano; MAEDAX paving | short strokes along the road, thicker at the sides, flat tone, bare in the middle |
| metal | *Initial D* rail; *Akira* | long clean lines, white band next to dark band, no texture |

## Marks and sizes
Lengths are on the object, in metres, so they shrink with distance. Width on screen follows the rules (1.0 to 1.4 px at 720, 1.5 to 2.2 at 1080). "Cover" is the share of the surface carrying marks at all. **All by eye from the pages, turned into metres by me.**

| material | mark | length | spacing | direction | cover, lit / shade | lines inside |
|---|---|---|---|---|---|---|
| **rock cliff** | parallel strokes, plus Y-shaped cracks | 0.5 to 1.8 | 0.12 to 0.25 | down the face, turned 15 to 40° per facet | 5 % / 60 % | facet edges broken, a third missing |
| **earth slope** | short curved ticks | 0.2 to 0.6 | loose groups of 3 to 7 | downhill | 5 / 25 | root and rill lines |
| **block wall, concrete** | joints; stain strokes from the top and drain holes; pits in threes | stains 0.4 to 1.2 | joints as built | straight down | 0 to 3 / 20 | near joints full, far ones every second course |
| **stone wall** | thick joints with black corners | – | – | round each stone | 0 / 15 | 3 to 6 cm wide joints, widening at the bottom |
| **asphalt** | dashes; one crack with side branches; patch outlines | 0.15 to 0.6 | groups 2 to 5 m apart | along the road | 3 / 15, more at the edges | none in the middle 1.5 m of each lane |
| **pavement, kerb** | joints, a chip at some corners | as built | as built | – | 0 / 10 | front edge heavier |
| **broadleaf** | scalloped clump edge; loops of 3 to 5 leaves | loops 0.15 to 0.35 | – | hanging | 5 / 45 | black gaps, 5 to 10 % of the crown |
| **cedar, pine** | drooping comb strokes | 0.3 to 0.8 | 0.1 to 0.2 | out and down | 5 / 60 | branch layers |
| **trunk, bark** | long broken strokes; cherry: short level ones | 0.3 to 1.0 | 0.05 to 0.1 | along (cherry across) | 0 / 40 | shade side outline doubled |
| **grass** | tufts of 3 to 7 tapering blades | 0.15 to 0.5 | tufts 0.5 to 3 m | up, leaning one way | 5 / 25 | dark base |
| **rice, tea** | rows: ticks on the shade side of each row | 0.1 to 0.3 | row by row | up | 0 / 40 | row edge line |
| **sea** | level strokes, thin at both ends | 0.6 to 4 | closer toward the horizon, then none | level | 0 / 25 | foam as empty shape with a broken edge |
| **river** | long strokes following the flow, V behind stones | 0.5 to 2 | bundles | flow | 5 / 25 | white water empty |
| **timber** | board lines, grain at ends | 0.2 to 0.6 | board width | along | 2 / 25 | dark under each board edge |
| **roof tiles** | rows; cap circles at the eave | tile pitch 0.27 to 0.3 (from memory) | near full, else one patch in three | down the slope | 10 / 50 | ridge heavy, eave heavy |
| **thatch** | combed strokes, cut edge dense | 0.3 to 0.8 | 0.05 to 0.1 | down | 5 / 40 | thick dark eave |
| **metal** (rail, poles, signs) | highlight edge, rust strokes at bolts | 0.05 to 0.2 | – | – | 0 / 10 | long, clean, unbroken |
| **glass** | 2 or 3 slanted streaks | a third of the pane | – | all one way | black pane, white streaks | frame |
| **snow on anything** | **no marks**; only the lower edge line, broken | – | – | – | 0 / 5 | marks beneath vanish |

**Three habits that make it look drawn:**
1. Marks come **in families** of 3 to 7, never single and never evenly spread.
2. Each family leans on something: an edge, a crack, a joint, a shadow border.
3. **At least half of any large surface is empty**; on the lit side, nine tenths.

## What our game does wrong
- **No marks by material.** A cliff, a wall and a house differ only by colour and shape. The only marks are the shade dots and hatching printed over everything alike (`src/cars/kit/materials.js`; see `line-shadow.md`).
- Edges are treated alike: 24° for all props and buildings, 32° for ground and road. Rock, plaster and steel all get the same clean line.
- Leaves, grass, rice, tea and water get neither outline nor mark.
- Recent work on kerbs, paint, slopes and leaves already gives real joints and facets. Marks must use those, not cover them.

## Build brief, large to small
1. **Asphalt**: dashes and cracks along the road, thick at the edges. The largest surface on screen and always there. Bake as thin dark quads or into the road's own vertex data; no line in the driving line.
2. **Cliff and slope**: strokes on shade facets, direction from the facet's slope (`line-shadow.md` says how they are made); cracks at a few edges.
3. **Trees**: give each clump its own outer edge: a slightly larger dark back-facing copy with wavy rim, only within 60 m; loops as a small set of dark leaf shapes at the lower rim of each clump; black gaps between clumps.
4. **Grass**: a dark base and three tapering blades drawn as ink for one tuft in four, within 30 m.
5. **Walls and stone**: heavier joints that vary; stains under drain holes; concrete faces otherwise empty.
6. **Water**: level tapering strokes moving slowly with the waves, fixed to the water.
7. **Roofs, timber, thatch**: rows in patches.
8. **Metal, glass**: clean line and streaks.
9. **Snow switch**: marks fade with snow cover.

**One shared drawing sheet.** 8 families × 4 variants, dark shape on clear, about 1024 px square, made by code in the game's own hand; used by small quads placed at build time, one draw per chunk. Follow the zones in `line-distance.md`: full to 25 m, half to 60 m, none beyond 150 m.

## Risks
- **Noise**: the most likely failure. Build one material at a time and look at it at 100 km/h, not standing still.
- **Shimmer**: fine marks smaller than 1.2 px must fade, not thin. Smaller copies of the sheet must be made with **fewer, equally thick strokes**, as in Praun's nested hatching; ordinary shrinking gives grey mush.
- **Repeat**: four variants with turn and mirror; no two neighbours alike.
- **Hiding the road**: dashes must never look like paint, cracks never like an obstacle.
- **Cost**: transparent quads near the camera overlap; use cut-out shapes with smooth edges. A first guess is under 3,000 marks in view; not measured.
- Placement must use the seeded hash, so that every player in a room sees the same road.

## Questions for the user
1. Order: asphalt, cliff, trees first. Agreed?
2. Trees: full leaf loops as Taniguchi draws them, or simple scalloped edges with black gaps (recommended for low poly)?
3. Concrete walls almost blank, as on the pages: acceptable, or too plain?

## Sources
As in `lines-overview.md`: nlab 3273500 and 3275097; archives 155067, 152939, 164950 (partly read); tips 6272; Anime News Network columns; diviningcomics.substack.com; hhoppe.com/proj/hatching. Marks for rice, tea, thatch, river, glass, cherry bark and rust were **not seen in this research**; they are from memory and from the zone sheets, so check them against a picture before building.
