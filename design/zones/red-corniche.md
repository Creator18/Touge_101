# Red-rock corniche (R1, the Riviera)

**In one line:** a narrow road carved in 1901–03 round every headland and inlet of a red porphyry coast: dark green maquis,
orange-red crags above and below, a low tan parapet, umbrella pines, blue sea, and one long arched rail viaduct behind a beach.

The model is the Esterel corniche between Saint-Raphaël and Théoule. Photos: `refs/red-corniche/*.txt` (Commons lists; the pictures
themselves stay out of the repo). Eight sets looked at: the coast road (`cor`→`cdo`), Cap Roux, Anthéor cove and its viaduct,
the calanques, villas, umbrella pines. Names in the game are made up.

## What every real one does
- **Rock** comes in rounded buttress masses split by deep vertical cracks and dark hollows, standing out of maquis skirts. Never a
  smooth slope, never thin needles. The big crags crown the slopes; the shore is a low shelf of knobbly ribs running out as fingers.
- **The road** follows the land exactly: out round a headland, back into the inlet, with a high curved retaining wall over the inlet's
  head. On the hill side a rough orange cutting 3–8 m high stands close to the tarmac, its layers slanting.
- **The parapet** is low, masonry, tan, ends painted white; between two lengths there is just gravel and maquis.
- **The railway** runs beside the road behind the beach, on arches, and goes straight into the hill at both ends.
- **Pines**: umbrella pines stand alone or in threes by the road; slopes carry looser, darker maritime pine. Villas are few, pale, tiled.

## Scale
| what | real size | from |
|---|---|---|
| viaduct | 123 m long, 9 round arches of 10 m, 25 m high; built 1860–62 | [Wikiwand](https://wikiwand.com/de/articles/Viadukt_von_Anth%C3%A9or), [Structurae](https://structurae.net/structures/antheor-viaduct) |
| road | two lanes, built 1901–03 | [esterel-cotedazur](https://www.esterel-cotedazur.com/?p=31267), [OSM](https://www.openstreetmap.org/way/118640857) |
| parapet | ~0.55 m high, 0.4 m thick | measured against cars in the photos |
| roadside cutting | 3–9 m high | same |
| crags | 25–90 m masses; the summits 200–450 m | names and heights on the photo pages |
| umbrella pine | 12–20 m, crown over 8 m, bare for about half its height | [Wikipedia](https://en.wikipedia.com/wiki/Stone_Pine), [RHS](https://www.rhs.org.uk/plants/13122/i-pinus-pinea-i/details); bare part from the photos |
| villa | 9–14 m × 8–10 m, two floors, eaves ~6.5 m, roof pitch ~18° | photos |

## Colours (sampled, then leaned to cel)
Rock lit `#e8a771 #dc9c70`, in shade `#ac6c53 #745350`, in the game `#d9774f #cf6845 #e08c5e #c25f42`; clefts `#8f4535`; wet foot `#6e3b36`.
Maquis `#3b411f` → bluish `#3d6350 #4a7058` (stays green in autumn). Dry grass `#c4ab63`. Gravel `#c29d7a`. Parapet `#d3b98d`.
Viaduct walls `#976b5e` → `#c98871`, stone rings and corners `#e2d2ae`, under the arches `#a87a68`. Inlets turquoise, open sea deep blue.
Villas `#f3e9d6 #efc9a4 #e8b98a #e9c7bd`, roofs `#c9693f #d47a4c`, shutters `#5f8f9a #7d9a86`.

## The road (one visit, ~1.6 km)
Out of a tunnel at 37 m → headland → tight outer bend over the sea → **first inlet**, a wall holding the road over its head →
second headland → a **rock cut** → down 30 m → **the beach**, 160 m straight at 7 m with the viaduct on the hill side → up →
headland → **second inlet** → headland → tunnel. Grades up to 10 %.

## Within
10 m: parapet, cutting, gravel, bushes, umbrella pines. 50 m: the next headland across the inlet, the viaduct, villas.
200 m and more: the crags on the hill, stacks and skerries in the sea.

## Not here
No kerbs, crash barriers of steel, palms on the open cliff (only by villas), lavender, olive terraces (R2), burnt trees, ferries, real names.

## As built (31 December 2026)
`src/world/redcoast.js` (road, land, crags, plants, colours) and `src/world/redworks.js` (viaduct, broken rock face, parapet, beach, villas), wired
in `world.js` like the lakeside. Names: `course.redMarks(a, b)`, `redOwn(i)`, `redFoot(i)`, `redCoast()`.
- **Rock beside the road** is a layer of its own over the land: leaning buttresses 1.7 m wide, each its own depth, dark joints between, green only on real ledges.
- **Crags**: 20 groups of 6–9 split masses with broken rock at the foot; stacks in the sea end 12 cm under the water (deeper, their ink lines showed through it).
- **Viaduct**: nine arches; one end stands on a stone abutment, the other springs from the rock.
- **Beach**: straw shades and loungers, a mesh of their own that is put away in winter. Things below road level must be built with `drop()`, or they come out half height.
- **Hill colours** are olive, in big drifts: a bluish or bright green turned in autumn or read as stripes.
- **Joins**: in the Riviera the hill over a tunnel and the rock of a gorge take the red coast's colours (`azur` in tunnel.js, gorge.js).

Checked: the 18 old roads identical; no holes or cracks over 1.9 km (the two tests had gone blind when the land became two-sided, now mended); nothing in the
road's space and no crag in the viaduct or a villa, over 8 visits (4 of them the mirrored way); auto drive through the whole visit, 60 fps, 99 % of frames under 23 ms; day, evening, night, summer, autumn, winter looked at.

Known: `pickR` gives every other Riviera stretch this coast until R2–R5 exist; the stretches between still look Japanese. The Riviera stays closed.
