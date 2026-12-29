# Rice paddies and their ridges (upgrade item 13)

**Identity:** a village on a terraced slope. Dead-level fields step down to a bluff over the sea and gently up to the
wood, each held by a grassy bank (aze) or a stone wall. Spring: sky lying in the water between rows of seedlings.
Summer: thick green rice. Fall: gold, with cut fields and sheaves on racks. Winter: stubble and thin water.
**Not this:** a flat striped lawn with brown bars every 12 m; a grid of equal boxes; blank yards along the road.

## References (refs/paddy/, titles, authors, licences and links in credits.txt, 2026-12-27)
About 160 photos fetched and looked over (Oyama Senmaida, Maruyama, Hamanoura, Shiroyone, Doya, Niigata, Akita, Nagano,
plains and roadsides); 12 kept.

## What real ones do (and ours didn't)
1. Every field is level and has its own height. The slope is all in the banks.
2. Fields bend along the slope; sizes vary; the lines between them wander round houses.
3. Banks are rounded, grassy, with a dark line at the water. High ones are often stone.
4. Spring water shows the pale sky, a few clouds, the hills and some mud. Some fields are not planted yet.
5. Ripe rice is a thick block with crisp edges, higher than its bank. Cut fields show rows of stubble; sheaves hang on racks.
6. A pale farm lane runs down through them. A few bent pines stand at the sea's edge.

## What is built (src/world/paddies.js)
- Eight tiers seaward (2.4 to 95 m from the road), seven inland (to 82 m). Lines bend aside for each house's yard, which
  is next to the road or behind one row of fields with a path in. Where a railway crosses, level grass.
- Heights are worked out as they will stand and turned back with `drop()`, the inverse of `liftY`. That has two
  branches: above the road's level it is a plain shift. Forget it and pines fly.
- The year is in the shader (`paddyMaterials`): one mesh, water, rice, stubble and snow by `uSeason`. `CUT`: the share
  of fields already cut in the fall. What a season lacks is folded away to one point.
- Close to (`dress`): seedlings and leaf tips in the first three tiers, racks, scarecrows, egrets.
- The bluff from 95 m out: grass brow, rock in buttresses, a shelf of boulders. Faces are turned by a point inside the
  land, never by 'up': rock that overhangs would show the sea through.
- Dev: `course.paddyMarks(a, b, side)`, `course.paddyFoot(i)`; `village(a, b)` in `hole-test.js`.
- To look: seed 12 (738-1668 m, railways at 1064 and 1392), 16 (452-1488), 48, 33, 9 (railway at 842).

## Checked (seeds 9, 10, 12, 16, 33, 48: 12 places)
- `village()`: nothing missing; its control (`past: 30`) fails as it must. Crack test: 0.
- Placing height against drawn ground: 1 to 9 of 500 rays off by over 0.8 m in most places, on banks. In seed 10's
  village 3 on the mountain side, 125 before.
- Frame time (summer, two runs each): driver's view 6.4-6.7 ms (3.7-5.3 before), from the air 5.2-5.3 (3.7-4.1).
  130,000-157,000 more triangles. First build step 274-295 ms (200 before); later steps the same.
- A 2 cm step sideways changes 2.0-2.6 % of the picture (1.9-2.4 before).
- Seen in all four seasons, at night and in the evening. Not seen: snow lying on the fields, steady rain; not driven at speed.

## Left for later
- The houses, their yards' contents, and the railway are their own items.
