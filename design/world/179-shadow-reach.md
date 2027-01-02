# 179. Shadows with no border

Asked for 2 January 2027: "you keep a fixed range around the car only within which you paint the shadows but it is detected too distinctly".
Later the same day: a distant tree without a shadow is fine, as long as it is not on camera.

## What was wrong

One shadow map, a box round the car. Everything beyond it was fully lit, so a shadow was cut off along a straight line on the road and the
hillside, and the line travelled with the car.

## As built

- **Near map** (as before, moving things too): ±40 m, its middle moved 20 m the way the camera looks.
- **Far map** (`src/render/farshadow.js`): 460 m across, its middle 150 m ahead of the camera. Only what stands still casts in it. It is drawn
  again when its middle has moved 10 m, when the sun has moved, or twice a second; its place goes by whole pixels so edges stay put.
- **No line anywhere** (`src/cars/kit/materials.js`): near goes over into far across the last fifth of the near box, and far fades out over its last
  ~100 m. The fade is in the shadow's colour, not its edge: a cel shadow stays hard.
- The far map hangs on a second sun without light; the shaders skip it, so the colours are as they were.
- Something off screen still casts if its shadow falls into the picture.
- Split screen: one far map for both halves, from between the two cars.

## Checked

| What | Result |
|---|---|
| Frame, near only → with far (ms) | olives 8.1 → 8.2, Mani 7.3 → 7.2, Cotswold 7.7 → 7.5, town 8.6 → 7.3: within the noise. Vineyards 11.2 → 7.8, noise too |
| Driving, 120 km/h, 180 frames | far map drawn in 10 of them; those frames 7.1 ms against 6.8 |
| Seen | Mani 9:00, vineyards, olives, Cotswold 9:30, 17:30 and 23:00, Japanese town 16:00, split screen, the smallest map (1024) |

Not measured: a weak machine. Not looked at: inside a tunnel, the wet road's mirror.

`shadow-reach.js` (near only beside both) and `shadow-drive.js` (pictures and cost on the move), in the build-zone scripts.
