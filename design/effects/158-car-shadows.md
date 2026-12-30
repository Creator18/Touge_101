# 158. The shadow round every vehicle

Built 29 December 2026: `src/effects/blob.js` (`HALO`), called from `updateBlobs` in `index.html`.

**Identity:** black under the car, a dark edge that follows its body, then a few pen strokes that stop raggedly.
**Not this:** a blurred oval, or a shadow that is wider than the car's own height could make.

## What was wrong
- Two patches lay on each other: the hard black one (kept, the owner's rule: always on, never changes colour) and an older blurred oval
  1.25 times the car's size.
- The blurred one floated 2 mm over the road, inside the road's own layers, so it showed in scraps and changed as the car moved.
- Only the player's and rivals' cars had it. Traffic did not.
- It ignored the car's shape, the weather and the car leaving the ground. The road under the bumpers was bright.

## What real cars do (photos in `design/zones/refs/parked-cars`: sun, cloud, shade, rain, night)
| light | what is seen |
|---|---|
| full sun | the sun's own hard shadow does the work; beside the sill on the sunny side only a thin dark line, a hand wide at most |
| overcast | no direction; darkest under the body, fading out about 20 to 50 cm past it, following the outline |
| under a viaduct | the same, longest fade, the tyres sit in it |
| wet road | the dark band stays; the reflection starts beyond it |

By sum: a long wall 1.2 m high takes 50 % of an even sky's light at its foot, 38 % at 0.3 m, 31 % at 0.5 m, 15 % at 1.2 m.
Manga (`design/manga-lines/line-shadow.md`): solid black only under the car; tone as strokes, **along the road under cars**, firm at the
shadow and thinning away from it.

## As built
- **Outline**: the body below 0.75 m seen from above, 6 to 22 corners, once per model (about 1 to 2 ms, then kept).
- **Flat step**: from the middle to 5 cm (full sun) … 12 cm (only sky light) past the body; takes 42 … 62 % of the light.
- **Strokes**: 6 cm apart, along the car, out to 20 … 50 cm, thinner outward, ragged ends; far off they become an even tone, so nothing crawls.
- **Sky share**: from the sun's strength and how deep in a tunnel the car is.
- **In the air**: spreads and fades, gone at 1.4 m. The black patch stays.
- **Everyone has it**: player, rivals, traffic, other players. Off in the car select (black plinth).
- Cost: one more small draw per car.

Looked at: sun, cloud, rain, night, tunnel, a car 0.45 m up, a turned car, AE86, Carry truck, Evo, 488; outline sizes of all 34 models.
**Not looked at:** a multiplayer game, and live traffic (it goes through the same call).

## Paint and lamplight (29 December 2026)

Two faults the owner saw: the road's lines lay on top of the shadow, and in tunnels the black patch wasn't black.
- **Paint**: `lift()` raises everything that lies on the road, so the lines end up 0.040 m above it, while the patch was at 0.031 and the tyre marks at 0.034. Now the tyre marks are at 0.044, the pen strokes at 0.046 and the patch at 0.050. Keep that order: paint, tyre marks, strokes, patch.
- **Tunnels**: the patch was drawn, but the lamps' pools of light are *added* to what is already on screen and came after it, so they turned black into brown. Light lying on the road is now `renderOrder` 0.9 (tunnel wash, street lamps, town, port, crossing) and the patch is drawn after it (1). A new pool of light on the road must use 0.9 as well.

Looked at: a centre line, road words and arrows under the car by day; two tunnels (orange and white lamps) by day and night; the open road at night.

## 29 December 2026: gone mid-turn, and which way the strokes run
- "The shadows are disappearing sometimes mid turn / when the car happens to slide." Measured on real slides with `tools/shadow-lab.js` (the driver's own physics on the road): the patch and the strokes stay 85–100 % visible all through, as before this change. What went was the **sun's** shadow, when the car came into the shade of a cliff or trees, while the strokes stayed in their narrow, faint full-sun form.
- So the strokes now ask the sun's shadow map how much of the car stands in shade (8 points just over its roof, in the vertex shader) and take their under-cloud width and weight there.
- Both parts also follow the road's curve (`uBend`) and count as 0.1 m nearer the eye.
- The strokes run along the way the car moves (`uGo`), sliding too, not along the way it points.

## 29 December 2026, later: gone in every drift (the real cause)
- Seen again by the owner. `shadow-lab.js` could not show it: it drives without the game's afterimages. `tools/slide-shots.js` presses the keys in the running game and shows the frames; there both the patch and the strokes were missing from about 30° of slide.
- **Cause:** each afterimage has an invisible twin that only writes depth. It was an opaque material, so it was drawn before every see-through thing whatever its `renderOrder`, and the shadow behind it failed the depth test.
- **Fix:** the twins are now drawn among the see-through things, after the shadow (`afterimage.js`, `depthMat`). The ghosts also leave out the pixels that look onto the patch, so it stays black and isn't tinted by a ghost standing over it. The afterimages themselves look as before.
- Looked at: slides to the left and right, 10° to a full spin, one car, full sun.
