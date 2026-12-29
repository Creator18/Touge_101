# Shading: toon materials, ink, screen passes, pixel ratio

Built 2026-12-28 (src/cars/kit/materials.js). Researched 2026-12-28; nothing timed. Lights have their own sheet (115); how lines should look is 122–127.

## Built
the dots follow the strongest light that really lights a spot; lamps giving no light are skipped (about 0.6 ms less GPU time by day at 1080p). Pixel ratio is chosen by quality.js.

## What each pixel pays for today

| Step | Where | Note |
|---|---|---|
| Sky over the whole screen: colour, two noise clouds of four layers each | `makeSky` | drawn **first**, so it is also paid where the land will cover it |
| Toon material: 13 lights, sun shadow, three-step ramp, season colours, dots and hatching | kit/materials.js, SEASON_FRAG, WET_FRAG in world.js | the main cost; see 115 for the lights |
| `discard` for the camera cut-away (cone) on props, façades, towers | `addCut` | stops early depth tests on those materials |
| Hull pass | outline-effect.js | cheap shader; mostly hidden behind what is already drawn |
| Lens: draw into a half-float target with 2 samples, then one screen pass with 6 taps, 24 more towards the sun | lens.js | skipped when slow, no sun, no intro |
| Canvas made with `antialias: true` | index.html | its multisampled buffers exist even when the lens target has its own |
| Speed lines: full-screen 2D canvas, up to twice device resolution, cleared and refilled | render/manga.js | composited by the browser over the game; not in any three.js count |
| Pixel ratio: ≤ 1.5 high, 1 low | `pixelRatio()` | 1.5 means 2.25× the pixels of 1 |

Arithmetic for a full-HD frame at ratio 1.5: 4.7 M pixels. The lens target with two half-float samples, two depth samples and its resolved copy is roughly 160 MB if the driver
stores all of it; the canvas's own 4-sample buffers may add up to about 140 MB. (Estimate from format sizes. Drivers compress and round, and tile-based GPUs may not store samples.)

## What established sources say

- MDN: a smaller back buffer is the common, easy trade of sharpness for speed; do work in the vertex shader where it can be interpolated; tell the driver when attachments are finished with (three.js r170 already calls `invalidateFramebuffer` on its multisample targets).
- MDN: `alpha: false` can be *slower* on some systems. The canvas is see-through for the car select; no gain in changing it.
- NVIDIA: `discard` and clip can switch early depth tests off. Do not assume half precision is faster on desktop. WebGL2 Fundamentals: on phones `mediump` often is much faster, and breaks where range is short.
- AMD: 4× multisampling or less; clear whole targets.
- Apple: hidden pixels of opaque things are never shaded, whatever the order, if opaque things come first and discarding ones after.
- PlayCanvas: screen effects cost fill; think before enabling.
- MDN canvas: draw repeated shapes once, then copy; several stacked canvases are fine; avoid needless full redraws.

## Options, best first

| # | Change | Expected gain | Risk to the look |
|---|---|---|---|
| 1 | **Draw the sky only where there is sky.** Keep it last among opaque things, at the far plane, with depth test | the noise clouds disappear from every covered pixel: large on slopes, cedars, tunnels | see "the sea trap" below |
| 2 | **No canvas antialiasing where the lens target is always used.** Make the canvas without it and always draw the driving view through the 2-sample target | frees the canvas samples; one path instead of two, so half the program variants to warm up | the slow-speed picture goes from the driver's canvas samples (often 4) to 2: compare fences and wires; 4 samples on high if it shows. Car select and split screen draw to the canvas and would need the target too |
| 3 | **Shader variants without the camera cut** for land and everything more than ~15 m from the camera | early depth back on most pixels | none if chosen per chunk; one more program each |
| 4 | **God rays only when they add something**: `sunOn` under 0.02 counts as off; fewer steps on low (12) | 24 taps per pixel | banding at 12 steps; jitter with the existing dot pattern |
| 5 | **Speed-line canvas at ratio 1**, cleared only where drawn | browser compositing and 2D fill at speed | wedge edges a little softer. (It already skips frames with no lines) |
| 6 | **Season colour per vertex** where the choice is per leaf or facet | a few operations per pixel | high: patterns inside a facet would go; only with 124–125 |
| 7 | Draw road and near land first by `renderOrder` | less overdraw on non-tile GPUs | small; three.js already sorts opaque things front to back per object |

**The sea trap (option 1).** The sky is at `renderOrder` −10, the sea at −1. The sea writes no depth, and alpha 2 in the picture marks sky for the god rays. If the sky is simply moved to the end it paints over the sea. Two safe ways:
(a) draw sky after the solid land but before the sea and everything see-through, with the depth test on, and check that nothing solid is drawn after it that relied on its colour; the mirror and split view must do the same; or
(b) keep the order and make the shader cheap where it will be covered: cut the cloud noise below the lowest visible sky angle.
Try (a) first with the god-ray mask in view.

**A possible look fault to settle first.** `mangaLit` in kit/materials.js takes the *darkest* result over all lights, including lamps at zero. Any face turned away from a lamp that is off may then get dots and hatching by day. If tone is meant to follow the sun only, the fix is also cheaper. Test: count only the sun and compare. Any change here is the user's decision (126).

## Traps

- Dots and hatching are in screen pixels. A new pixel ratio changes their size on screen unless they are scaled with it. Dynamic resolution (121) must keep the pattern in *output* pixels.
- `renderer.setPixelRatio` and `lens.setSamples` rebuild targets: never inside the drive without a cooldown.
- Every define or `onBeforeCompile` variant is a program for scene, shadow or mirror: warm it up.
- The hull is antialiased only by multisampling. A picture-smoothing pass instead of samples would blur ink and dots.
- `gl_FragDepth` in the smoke rings also stops early depth, for those pixels only.
- Do not cut precision on desktop for its own sake.

## Must not change

Three-step shading, dots and hatching where they now belong, line weight, clouds' look, god rays when the sun is ahead, wet-road mirror.

## How to measure

1. Pixel ratio 0.5 / 1 / 1.5 at the same spot, GPU time or gap (cap off): time that grows with pixels is this sheet's.
2. Sky: replace the cloud noise by a flat colour (dev switch) at the start road, in cedars, in a tunnel. The difference is the most option 1 can give.
3. Lens on and off at 40 and 200 km/h; sun ahead and behind.
4. Speed lines off at 250 km/h; compare the *gap between frames*, since this cost is outside the loop.
5. Screenshots at ratios 1 and 1.5, day, sunset, night, rain.

## Build brief

(1) measure sky, lens, speed lines; (2) option 1a with the mask test; (3) options 4 and 5; (4) option 3; (5) option 2 as one careful step, since it touches every view; (6) hand the `mangaLit` test to 126.

## Questions

1. Is slightly softer antialiasing at walking pace acceptable for less memory? *Recommend: show both, side by side.*
2. Should tone follow the sun only? *Recommend yes; it looks like a slip, not a choice.*

## Sources and gaps

MDN WebGL best practices and Optimizing canvas; NVIDIA advanced API performance (shaders); AMD RDNA guide; Apple WWDC20 10602, 10632; WebGL2 Fundamentals (precision); PlayCanvas guidelines; three.js r170 source.
Not found: a published cost for a toon shader of this kind. Buffer sizes are my arithmetic.
