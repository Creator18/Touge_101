# 180. Only what a camera can see is drawn

Asked for 2 January 2027: "implement frustum culling for all cameras, driver camera and cinematic cameras as well".

## What was there

three.js already left out every piece whose bounding **sphere** is outside the picture, for every camera: in the Cotswolds 455,000 of 1,008,000
triangles were sent. Two things slipped through. A stretch of road with its houses is long and low, so its sphere reaches far over
what it holds. And the sun's near shadow map drew everything round the car, also what throws no shadow into the picture (about 250,000 triangles a frame).

## As built (`src/render/cull.js`)

- **The box too.** Anything with a sphere over 10 m is also tried by its box (3 m to spare, for what sways, ink lines and glows). The test sits
  where every drawing asks: driver, cinematic, each half of the split screen, the wet road's mirror, the ink's pass, both shadow maps.
- **Shadow casters.** Each piece's box is drawn out along the light; if all of it misses what the camera sees, it is left out of the near map. What is
  off screen and throws its shadow into the picture stays. The far map keeps everything: it is drawn now and then, and the camera turns meanwhile.
- The mountains and their reflections are now tested too. Still never tested (small, and their shaders place them): sky, clouds, birds, sea, tyre
  marks, smoke, the car's halo and lamp beams.

## Checked

The same picture with the test off and on, twelve ways round, high and low beside the car (`cull-look.js`): **no pixel differs in any of 108 pictures**.
Mean per picture, with the near shadows and ink:

| Place, hour | Draw calls | Thousand triangles |
|---|---|---|
| Cotswold 7:00 | 161 → 145 | 782 → 687 |
| Cotswold 17:30 | 183 → 168 | 810 → 713 |
| Cotswold 23:00 | 183 → 169 | 722 → 641 |
| Boulevard 17:00 | 178 → 163 | 848 → 754 |
| Mani 9:00 | 131 → 108 | 1053 → 879 |
| Slate 16:00 | 126 → 111 | 1600 → 1460 |
| Japanese town 8:00 | 126 → 113 | 610 → 511 |
| Rice village 17:00 | 191 → 174 | 1187 → 1086 |
| Tea 8:00 | 177 → 164 | 1517 → 1343 |

The game's own cameras on the move, four driver's views and nine from auto drive's cinematic cameras (7 to 115 m from the car): no pixel differs either.
Not looked at: split screen and the wet mirror picture by picture (they go through the same test).

Not done: cutting the 128 m pieces smaller. About 40 % of what is sent in the Cotswolds belongs to pieces only partly in view; smaller ones would send fewer
triangles but need more draw calls. Worth measuring on a weak machine only. `cull-audit.js` counts it.
