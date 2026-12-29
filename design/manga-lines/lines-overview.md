# How manga draws a place (upgrade item 122)

Built 2026-12-28 (src/world/ink.js, src/cars/kit/materials.js). Researched 2026-12-28. This is the first of five: `line-weight.md` (123), `line-distance.md` (124), `line-materials.md` (125), `line-shadow.md` (126). Motion and frame time are item 127; the risks are noted in each sheet.

## Built
followed as recommended: Toriyama leads (bold facets, clear strokes), full colour with ink on top, scenery clearly thinner than the car. The outline copy of the scenery is gone; one line system draws outer edges, creases and feet.

**Identity:** a few sure outlines, large areas left empty, marks gathered where light turns to shade, black where things meet the ground, and one thing (the car) drawn harder than everything else.
**Not this:** every edge of every object traced in the same thin line.

## What was looked at
About 200 manga pages and panels by some 40 artists, on review, essay and publisher-backed sites; 6 teaching articles with step pictures; 2 working assistants' notes; one studio's slides; papers on line drawing. **Manga pages are copyrighted: they are described here, and none is kept in the repo.** Most pages were 300 to 650 px wide: good for composition and values, too small for true line widths. The widths come from two Toriyama panels (about 1165 px wide) and one teaching picture (1224 px).

| kind | artist and work | what it teaches |
|---|---|---|
| touge | Shigeno, *Initial D* | night cliff is one flat tone with short broken dashes running the way the car goes; no outline on the cliff; its foot falls into black; road lines, guardrail top, lamps, smoke and car body stay white |
| racing | Mochizuki, *Wild 7* | at speed the road becomes long wedges to the vanishing point, buildings vanish, each bike sits on a solid black ellipse |
| desert, low poly | Toriyama, *Sand Land* | **the closest model for our game**: rocks are facets. Lit facet: white with a few ticks. Shade facet: strokes in one direction. Distance: a few dashes. Sky empty |
| walking, town | Taniguchi, *The Walking Man*, *A Zoo in Winter* | thin, almost even line; depth from tone and white, not from thick lines; trees are closed clumps of small loops |
| high mountain | Taniguchi, *Summit of the Gods* | black rock marks run down the slope against bare white snow; the sky is one tone darker than the snow |
| town and hill road | Asano, *Nijigahara Holograph* and others | black tree masses with white sunlit leaves; toned asphalt with a white line; thick dark joints in a stone wall |
| town | Ito, *Uzumaki* | roof tiles drawn row by row on the nearest roof only; hills solid black |
| period country | Mori, *Emma* | tall grass in front as long tapering blades from a black base; far trees as pale tone with no line |
| wood | Urushibara, *Mushishi* | near trunks hatched round their form, the gap between them solid black |
| retaining wall | *5 Centimeters per Second* manga | **a concrete wall left entirely white**, only joints and a wavy top edge of leaves; tufts at its foot |
| field | *Saturn Apartments* | wheat: full plants at the front, ticks in the middle, bare white, then a thin dark hedge line at the back |
| temple wood | *Japan as Viewed by 17 Creators* | cedars black all the way up, lanterns and paving left white in front |
| flood, town | Saito, *Japan Sinks* | shade side of roofs hatched, water dark with horizontal strokes, clouds hatched in clumps |
| hard-boiled desert | Saito, *Golgo 13* | medium hill outline, broken dashes on its face, vehicles black |
| science fiction | Otomo, *Akira*; Nihei, *Blame!* | thin equal lines with bands of black windows; or black everywhere with light only on edges |
| sea | Igarashi, *Children of the Sea*; Taniguchi shore | rows of short level strokes with white bands; rain as uneven slanted strokes |
| samurai | Kojima, *Lone Wolf and Cub* | slopes as groups of dry brush strokes, white between; ground strokes follow the movement |

Also looked at: *Attack on Titan*, *Berserk*, *Vinland Saga*, *Nausicaa*, *Maison Ikkoku*, *Spriggan*, *Domu*, *Dragon Head*, *Sunny*, *GoGo Monster*, *The Drifting Classroom*, *Appleseed*, *Battle Angel*, *Twin Spica*, work by Mizuki, and others.

## The ten rules they share
1. **People (for us, the car) and places are drawn with different lines.** A working assistant uses 10 px for characters and 5 px for backgrounds on the same page: **2 to 1**. Takekuma describes the same split by pen: G-pen for people, thin even maru-pen for places.
2. **Outline first, inside lines few.** One published study found that about half to two thirds of the lines artists draw are the outer contours; ridges, valleys and near-contours add about 15 to 30 % (search summary of Cole and others, 2008).
3. **Lit surfaces stay empty.** A lit rock face in *Sand Land* has 2 % ink; its shaded neighbours about 20 to 30 %.
4. **Marks gather where light turns to shade**, not evenly over the surface.
5. **Black sits low and in gaps**: under cars, at the cliff foot, between trunks, behind leaves, in cracks.
6. **Far means less, not just smaller**: fewer lines, broken lines, then a flat shape, then nothing.
7. **Each material has two or three marks of its own** and they show in patches, never all over.
8. **Lines break.** They stop short of corners, open on the lit side, and vanish in mist, snow and steam.
9. **What the panel does not need is left out**: the publisher's own lesson removes wires, far buildings and the crowd to make a street read.
10. **A gap of white or a plain area is kept round the subject.**

## By scene
| scene | inked | left out | white | black |
|---|---|---|---|---|
| road by day | edges, white lines, a few cracks, patches | surface grain | middle of the lane | under cars, drain slots |
| road at night | almost only pale things: lines, rail top, posts | texture beyond the lamps | lamp pool, paint, car | bushes, gaps, cliff foot |
| mountain | ridge, spurs, short strokes down the slope | single trees beyond about 150 m | sunlit side, snow | rock cracks, nearest forest base |
| sea | short level strokes, thicker and longer near | the middle distance | glitter band, foam | under the quay, rock foot |
| town | near building edges, windows, poles, sign frames | far fronts, most tiles | walls in sun | open shop fronts, under eaves |
| rain | uneven slanted strokes, splashes, upright reflections | far detail | reflections and drops | darker road edges |
| speed | streaks along travel, the car | roadside marks near the frame edge | the vanishing area | ellipses under vehicles |

## What our game does today
- **Two kinds of line that do not know about each other.** The outline pass draws a black hull 0.006 of half the screen: about 2.2 px at 720 and 3.2 px at 1080 up and down, and up to 1.8 times that sideways, because it is not corrected for the wide screen. `creaseEdges`/`ink` in `world.js` adds 1 px brown-black lines at 60 % on every edge sharper than 24° (32° for ground and road).
- **No line is nearer or farther**: a wall at 15 m and at 300 m carry the same width.
- **Backgrounds are nearly as heavy as the car.** The car's default outline is 0.006 x 1.5 = 0.009, about 3.2 px at 720; scenery is 2.2. That is 1.5 to 1 instead of 2 to 1, and scenery keeps it at every distance.
- **Ground, cliffs, leaves and grass get no outer line at all**, while the inside edges of a box do. That is upside down.
- **No breaks, no taper, no mark by material, and no solid black in the scenery.** Night only darkens. (Cars do have a flat near-black shadow under them, `src/effects/blob.js`, always on.)
- **Corrected 2026-12-28:** an earlier version of this sheet said the world has no tone or hatching. It has: `src/cars/kit/materials.js` changes three.js's toon shader for **every** toon material, land and cars alike. The middle step gets 45° dots every 5 device pixels (30 % darker inside a dot), the darkest step and cast shadows get bigger dots and diagonal hatching every 4.5 pixels (25 %). It is **fixed to the screen**, one direction everywhere, the same near and far.
- `src/render/manga.js` holds the speed lines only; no paper grain was found anywhere.
- What is already right: speed lines (wide at the frame, sharp toward the car), the clear car with black under it, the stepped shading, facets that suit Toriyama's method.

## Build brief, large to small
1. **One line system for scenery**: contour and crease together, with width, fade and breaks (`line-weight.md`). Scenery hull off.
2. **Keep the car's line and thin the scenery**: about 1.5 to 1 beside the car, over 2 to 1 beyond 40 m.
3. **Distance rule** for every line (`line-distance.md`).
4. **Fewer inner lines**: only between a lit and a shaded facet, or a true corner.
5. **Hatching on shade facets of cliffs, walls and slopes, and black at feet and gaps** (`line-shadow.md`).
6. **Material marks** in the order asphalt, cliff, trees, grass, walls, water, roofs (`line-materials.md`).
7. **Weather and night sets**, last.

Try it on one 300 m stretch with cliff, trees, rail and one house, and compare the same frozen frame before and after, by day and night, before rolling it out.

## Technology in one table
| way | good | bad | use here |
|---|---|---|---|
| inverted hull (today; also Guilty Gear) | width and colour per vertex, steady in motion | draws everything twice, breaks at hard corners unless given a second set of smooth normals, no line where two meshes cross | cars only |
| edges stored as thin quads, chosen in the vertex shader | contour and crease, taper, breaks, distance; fixed to the object | edge data to build per chunk; no line where meshes cross | **scenery** |
| edges found on screen from depth and normals | catches everything, fixed cost, finds crossings | constant load on every pixel, even width, hard to control, flickers on far detail | small helper for near crossings only, if needed |
| marks in a texture, thinner copies nested in the smaller sizes (Praun and others, 2001) | hatching that stays put and keeps its density | needs suitable surface coordinates | hatching |
| marks fixed to the screen (**today's dots and hatching**) | cheapest | swims over the world when the camera moves | speed lines and sky; whether to keep it on the world is the user's call |

## Risks
- **Shimmer**: many 1 px lines at speed are the worst case. Fewer, fading lines should be calmer than today, but this must be filmed at 200 km/h (item 127).
- **Too grey**: pages balance because half the paper is white. Keep saturated colour; ink is an addition of 5 to 15 % of the picture, not a grey wash.
- **Frame time**: everything new must be paid for by removing the scenery hull. Not measured.
- The game was not run for this research; faults are read from the code.

## Questions for the user
1. Which taste leads: **Toriyama** (bold facets, clear hatching; my recommendation), **Shigeno** (dark, dashed, fast) or **Taniguchi** (thin, quiet)?
2. Should colour stay full, with ink added on top (recommended), or be reduced toward a printed page?
3. May scenery lines become clearly thinner than the car's?

## Sources
Shogakukan course: clipstudio.net/oekaki/archives/151224 and /151280. MAEDAX school: /archives/155067. Silhouette method: /archives/152939. Mountain and leaf lessons (Sato Yuko): nlab.itmedia.co.jp/cont/articles/3273500 and /3275097. Computer backgrounds for manga: cgworld.jp/feature/202003-cgw259t1manga-2.html and -3.html. Assistants' notes: tips.clip-studio.com/en-us/articles/2373, 2366, 7164, 6272. Pens: too.com/manga/en/inking.html; Takekuma at tcj.com ("The Artist's Touch"). Pages: Anime News Network, "House of 1000 Manga" columns; diviningcomics.substack.com (*Sand Land*); nippon.com (Taniguchi, Shigeno). Arc System Works line slides: docswell.com/s/ASW_Academy/5LVY67-GG-Toonline-Eng. Cole and others 2008: gfx.cs.princeton.edu/pubs/Cole_2008_WDP. Praun and others 2001: hhoppe.com/proj/hatching.

**Could not see:** natalie.mu, kodansha.us, bunshun pictures and core.ac.uk refused; publishers' scrambled readers were not tried. No full *Initial D* chapter, no *Wangan Midnight* or *Capeta* pages were studied. No old prints were fetched; those already kept under `design/zones/refs/` (`broadleaf`, `cedars`, `river-piers`, `sakura`, `shrubs`) can stand in.
