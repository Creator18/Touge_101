# Line weight (upgrade item 123)

Built 2026-12-28 (src/world/ink.js). Researched 2026-12-28. Read `lines-overview.md` first.

## Built
each edge is one thin quad that decides on the graphics chip whether it is an outer line (2.2 px at 720, 0.62 of that on the lit side), an inner one (1.15) or none; straight runs are joined into one stroke; inner lines break once or twice and free ends taper; never thinner than 1.25 px, only fainter; never wider than its faces have room for. Trees, guardrails and ridges have outer lines for the first time. Not built: crossed corners.

**Identity:** one firm outer line, thinner lines inside, heavier on the shaded side, opening up on the lit side.
**Not this:** a technical drawing, or a wobble laid over everything.

## What was looked at
| source | what it shows |
|---|---|
| Shogakukan course, part 1 | an even line looks flat; near thick, far thin; **lit edges thin, shaded edges thick**; a freehand line is warmer than a ruled one |
| MAEDAX school, hot-spring lesson | first listed fault: **the rocks' outline is far too thick**; good version has a thin steady outline and few inner lines |
| Primula_, working assistant | 10 px for characters, 5 px for backgrounds, frames 12 to 14 px, on a B4 page |
| Too Corporation guide | frame lines 0.5 to 0.8 mm; G-pen for figures, mapping pen for places |
| Takekuma on pens | thin even pen for places is the tradition; Otomo made figures equally thin, which reads as cold |
| *Sand Land*, two panels, measured | below |
| Arc System Works slides | width stored per vertex: none, standard, double; big volumes thick, delicate parts thin; second smooth normals to stop breaks at corners |
| Yukinoco, tips 7164 | background lines thinner than the figure's; white space round it |

## Measured
Stroke widths in two *Sand Land* panels, scaled as if the panel were our screen (1280 wide). "Heaviest" is the width only 5 strokes in 100 exceed; it includes some small blacks.

| part | middle stroke | heaviest | area inked |
|---|---|---|---|
| near rock, shaded side | 2.2 to 3.1 | 6.6 to 9.3 | 19 to 29 % |
| rock in the middle | 2.0 to 2.3 | 5.5 to 6.0 | 11 to 22 % |
| far rock | 2.0 | 4.3 | 5 % |
| **lit face alone** | **1.6** | 3.8 | **2 %** |
| open ground | 2.7 (a few dashes) | 4.4 | 1 % |

So the ordinary stroke hardly changes with distance in this artist's work; **the heavy strokes and the amount of ink do**. In the MAEDAX picture (1224 px) far rocks and roof are 1.0 to 1.5, and near paving reaches 4.2. The measure is rough: scans, one threshold, two artists.

**Assistants' pen on our screen.** B4 at 600 dpi is 8598 px high (the 600 is my assumption). 5 px is 0.058 % of the page height. A game screen is one panel, not a page: taking a panel as a third of the page gives 0.17 %: **1.3 px at 720, 1.9 px at 1080** for places; double, 2.5 and 3.8, for the subject.

## Rules in numbers
| line | share of screen height | px at 720 | px at 1080 |
|---|---|---|---|
| car, outer (**keep today's default**, 0.45 %) | 0.35 to 0.45 % | 2.5 to 3.2 | 3.8 to 4.9 |
| car, inner | 0.15 to 0.2 % | 1.1 to 1.4 | 1.6 to 2.2 |
| scenery within 20 m, outer, shaded side | 0.3 % | 2.2 | 3.2 |
| the same, lit side | 0.17 % | 1.2 | 1.8 |
| scenery within 20 m, inner | 0.15 % | 1.1 | 1.6 |
| material mark | 0.14 to 0.2 % | 1.0 to 1.4 | 1.5 to 2.2 |
| speed line (as today) | 0.1 to 1.3 % | 0.8 to 9 | scales |

- **Outer to inner 2 to 1. Shaded to lit about 1.8 to 1. Car to scenery at the same distance about 1.5 to 1, and over 2 to 1 against anything beyond 40 m.**
- **Taper**: free ends thin to nothing over the last 15 to 25 % of the stroke. Joined corners do not taper.
- **Breaks**: inner lines 25 to 40 % missing, in one or two gaps of 5 to 20 % of the length; lit outer line one gap at most; shaded outer line and anything touching the sky unbroken.
- **Overrun**: near built corners may cross by 2 to 4 px at 720. Only within 25 m; sparingly.
- **Unevenness**: width varies ±15 % slowly along a line; position moves at most 0.4 px. Man-made lines straight, rock and earth lines rougher.
- **Colour**: near-black warm brown as today (`#15100c`), at 85 to 100 % near instead of 60 %: solid but thin reads as ink, thick but pale reads as dirt.

## What our game does wrong
1. Crease lines are drawn as graphics-card lines: **always exactly one device pixel**, so on a sharp screen they are thinner still, and at 60 % they are grey.
2. The scenery hull is 2.2 px at 720 against the car's 3.2, at any distance. Both grow up to 1.8 times on upright edges (3.8 and 5.8 px) because width is not corrected for 16:9. The garage lets the player set the car's outline from 0.003 to 0.021 (after the x 1.5 in `cars.js`), so a thin choice falls below the scenery.
3. Hull corners split on flat-shaded shapes, which is nearly everything in a low-poly world.
4. Every edge over the angle is drawn whole, including both edges of a thin board: small props turn into dark knots.
5. No side is lit or shaded; no ends taper.
6. `creaseEdges` skips an open border, so cards, sheets and cut ends have no line.
7. The moving "tremble" is for cars only. Keep it so: a trembling landscape would crawl.

## Build brief, large to small
1. **New scenery line.** At chunk build, `creaseEdges` already finds edges. Store for each: two ends, the two facet normals, a kind (outer only / crease / border), a random number. Draw as one instanced thin quad per edge, **one draw per chunk**.
2. **Choose in the vertex shader**: if one facet faces the camera and the other does not, it is an outer line; if both face it and the edge is a crease, inner; if neither, fold it away. This needs all edges that could become contours, not only sharp ones.
3. **Width** from the table × distance (`line-distance.md`) × light side (dot of facet normal and sun). Set in pixels of height, corrected for 16:9 and field of view (45° plus up to 14° with speed).
4. **Never thinner than 1.2 device px in geometry**; when the rule asks for less, keep 1.2 and lower the opacity by the same share. This is what stops sparkling.
5. **Taper and breaks** in the fragment shader from position along the edge and the random number. They stay fixed to the object.
6. **Push the quad slightly toward the camera** so it does not fight its own surface.
7. **Switch the hull off for scenery**; keep it for cars, with corrected width and smooth second normals.
8. **Leave-out list**: no inner lines on anything whose smaller side is under 6 px on screen; none on both sides of a board thinner than 4 px.
9. Join edges in one straight run into a single stroke before breaking them, or every triangle side will get its own gap.

Cheaper fallback if the edge count is too high: keep the hull with smooth normals and per-vertex width for outer lines, and use quads for creases only.

## Risks
- **Popping**: an edge switching from outer to inner changes width at once. Blend over a small range of facing angle.
- **Edge count**: round or leafy meshes have thousands. Trees need a different way (`line-materials.md`). Set a cap per chunk and count it.
- **Building time per chunk**: storing more edges adds to streaming work; keep the step-by-step generator and share results between repeated shapes.
- **Crossings**: a house standing in the ground has no shared edge there. Use the black foot in `line-shadow.md` rather than a screen pass.
- **Frame time**: should fall, since the second drawing of all scenery goes; **this is a guess until measured**. Compare at the same frozen view, with item 114's measure.

## Questions for the user
1. Outer scenery line 2.2 px at 720: right, or finer (1.6)?
2. Crossed corners like a draughtsman's sketch: a little on near buildings, or never?
3. Is black for the car and warm brown-black for places fine, or one ink for all?

## Sources
As in `lines-overview.md`: archives 151224, 151280, 155067; tips 2373, 2366, 7164; too.com/manga/en/inking.html; tcj.com (Takekuma); diviningcomics.substack.com; docswell.com/s/ASW_Academy/5LVY67-GG-Toonline-Eng. The quad method in the brief is a known one but written from memory, not from a source read here. The taper, break and overrun figures are by eye.
