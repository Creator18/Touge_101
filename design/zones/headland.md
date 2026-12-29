# The headland and its sea cliffs (upgrade item 9)

**Identity:** past the rock on the sea side the land runs on as a wooded cape, and ends in a sheer face over deep water:
upright buttresses with clefts between them, wood to the very edge, dark wet rock and white water at the foot, and
stacks standing off the points.
**Not this:** a smooth striped curtain; a rock slope painted blue where it should be under water; lone trees along a lawn.

## References (refs/headland/, titles, authors, licences and links in credits.txt, 2026-12-27)
About 210 photos looked through, about half of them of cliffs (Ashizuri, Kitayamazaki, Sandanbeki, Osezaki, Jogasaki,
Tojinbo, Unosu, Uradome, Kamui, Muroto, Nishi-Izu, the Oki islands, Oga).

| file | place | shows |
|---|---|---|
| ashizuri-9, ashizuri-16 | Cape Ashizuri | half green, half rock; the edge of the green ragged; ledges and low rocks at the foot |
| kitayama-3, -4, -8 | Kitayamazaki | one point behind another; stacks and an arch off them; pines on the stacks |
| sandan-12, sandan-14 | Sandanbeki | masses standing in front of each other; rust in patches; a wave-cut shelf, wide foam |
| ose-4 | Osezaki | pale ribs with green gullies between them, wood running down behind |
| jogab-1, jogab-13 | Jogasaki | a stack: sheer jointed sides, a flat green top |
| tojinbo-5, tojinbo-13 | Tojinbo | columns snapped off at different heights |
| unosu-4 | Unosu | a wooded flank coming almost to the water beside sheer cliffs |
| uradome-12, tsukinoura-4, tsukinoura-16 | Uradome; Anatoshi-iso (Goishi coast); Akadokura | tilted ribs; an arch with bushes on it; pines along a brow |
| chibu-14, kamui-7 | Oki, Kamui | bands of rock; a needle off the point |

## What real ones do (and ours didn't)
1. The face is steep, from the brow to the water. It isn't a slope that turns to rock halfway.
2. Rock stands in upright masses 8 to 20 m wide, some forward, some back, with dark clefts between.
3. In plan there are points and coves; along the top, towers, notches, and dells where the wood comes down.
4. The wood is closed and ends at the edge, low and wind-cropped there. It spills down the gullies, not the noses.
5. The lowest few metres are dark and wet, with a ledge here and there and white water all along.
6. Off a point there are more rocks: one tall stack, several low ones, now and then an arch.

## How it is built (src/world/headland.js)
From 20 m out (a row of world.js's section) to the water, wherever the sea side is a cliff.

| part | built |
|---|---|
| outline | `brow`: 54 to 156 m out, from noise (points, coves); dells every 170 m or so bring it down to about 15 m over the sea |
| **its end over a tunnel** | the brow swings in to the road as the land changes (`cliffness`): this end is what the driver sees |
| its end at a bridge | back to the plain section over 60 m, a rocky foot |
| face | buttresses of about 10 m (`rib`); columns (narrow, snapped), beds (hard and soft bands), blocks (ledges), the same kind as the roadside rock there |
| panels | every panel is broken about a point standing out or in |
| wood | rows in from the brow, so the edge is always closed; more trees where the ground is steep; pines on some noses |
| sea | a site each 60 m, on the point: stack, arch or low rocks; foam round all of it |

- **It is a mesh of its own, built in steps** (`make` in world.js). In one piece it took up to 9 ms.
- **Trees stand on `drawn(X).y(o)`**, the facets themselves. A formula for the same shape was up to 4 m off.
- **lift() squeezes everything between the sea and a low road.** `rise(z)` gives the height to draw at so a stack
  or a tree keeps its real height there.
- The sea writes no depth, so anything drawn under it shows through: nothing goes below `SEA`.
- The old cedars out there still take their `rand()` draws but aren't drawn.

## Checked (2026-12-27)
- `hole-test.js` (new; a control over open sea fails, as it must): no holes at 77773 884–1668, 95761 666–999 and
  1041–1486, 5 1105–1423, 3 817–1159, 17 2260–2950.
- `crack-test.js` beside the road, 77773 860–1700: none.
- `ground-test.js`, 77773: 97 % of 400 points within 1 m; up to 7 m on the steep end over the tunnel.
- Building: 0.1 ms a step, 2.3 at most. Drawing: 6.4 ms a frame, 6.0 without it; 169,000 more triangles.
- A 2 cm step of the camera changes 4.4 % of pixels, 4.5 % without it (before the wood was thickened).
- Looked at from the sea, from the air and from the road; summer, autumn, winter and night; drawn at 1920×1080.
- Not driven at speed. Not seen in spring, rain or snow. `clash-audit.js` can't see this module.

## Left for later
- The beach that runs up to the headland, and the strip painted as sea in front of it: item 10.
