# Light and shadow

Built 2026-12-28 (index.html placeSun, materials.js). Researched 2026-12-28 from the code, the r170 source and published guides; nothing timed.

## Built
the shadow map moves by whole pixels of its own, so edges stay put; its size follows the quality level. Not built: leaving the shadow out deep in tunnels.

## Today

**Lights in every lit material, always:** sky light, sun, 2 player headlights (index.html), 4 headlights for other cars (headlights.js), 6 lamp lights handed from lamp to lamp (`lightLamps`, world.js).
That is **12 spot and point lights beside the sun, worked out for every lit pixel at noon as well**. In r170 a light at intensity 0 is still counted and its loop still runs. Taking it out of the scene, or `visible = false`, changes the count and recompiles every lit material. So the present design is the right defence against hitches, but it pays by day for lights that are off.

**The sun's shadow:** one map, 4096² high, 2048² low, PCF; box ±34 m round the car, depth 1–260 m; follows the car exactly; redrawn on every main draw, and once per half in split screen.
- 68 m / 4096 = 1.7 cm per texel; at 2048, 3.3 cm.
- At 4 bytes a texel: 64 MB and 16 MB.
- Culling is by mesh, so a 128 m chunk of land, trees or props is drawn whole into a 68 m box.
- At night the same light is the moon (strength 0.5, climate.js), so night shadows are meant. But the map is also redrawn deep in tunnels, in the gap between sunset and moonrise, and under full cloud (the sun is dimmed by up to 75 %, not to nothing).
- It is **not** snapped to whole texels, so shadow edges can crawl as you drive.

## What established sources say

| Point | Source |
|---|---|
| Keep zero-intensity lights rather than changing the count | three.js r170, How to update things |
| Shadow map size: better edges for computation time; `shadow.autoUpdate`/`needsUpdate` exist per light | three.js r170, LightShadow |
| Fit the light's box tightly, near and far too; **move it in whole-texel steps** or edges shimmer; keep its size constant | Microsoft, Common techniques to improve shadow depth maps |
| Too high a resolution can lose thin casters and cost a lot through poor texture access | same |
| Several maps for near and far (cascades), each drawing its own casters | Microsoft CSM; GPU Gems 3 ch. 10 |
| Depth-only passes gain from positions in their own buffer | AMD RDNA guide |
| Few dynamic lights | PlayCanvas |

## Options, best first

| # | Change | Expected gain | Risk |
|---|---|---|---|
| 1 | **Skip redrawing the shadow when it cannot be seen**: `shade` = 1 deep in a tunnel, and while sun or moon is close to nothing. Use `sun.shadow.autoUpdate = false`; never touch `castShadow` | a whole pass, but only there | the map goes stale: draw it once as the sun comes back, *before* it is visible. A frozen map stays fixed in the world, so the car's own shadow would be left behind: confirm the sun really adds nothing in the tunnel |
| 2 | **Skip lights that are off, without changing the count.** r170 already works out `directLight.visible` for each spot and point light (false when its colour is zero, or the pixel is out of its reach or cone). The toon `RE_Direct` ignores it: return at once when it is false | most of 12 light evaluations per pixel by day | light result identical, **but dots and hatching change**, because `mangaLit` would no longer count dead lamps (probably a repair, see 114; the user decides); a test per light is cheap on current GPUs, but measure on the slow laptop. It edits a shared shader chunk, like the existing toon patch: one place |
| 3 | **Snap the box to whole texels** in light space, with a fixed size | no speed; steadier edges, and it makes option 4 possible | low. The sun also turns slowly with the hour, which snapping does not hide |
| 4 | **2048² on high with a tighter, forward-shifted box** (e.g. 50 m, centred ahead of the car): 2.4 cm per texel | a quarter of the texels, 48 MB | shadow distance behind the car shrinks; the user must judge edges |
| 5 | **Cast only what can fall into the box.** Shadow sub-meshes: split the big chunk casters into 32 m strips, or clip casters by a list per chunk | about half or more of the shadow triangles | more meshes; use one caster mesh per strip, kept out of the main pass by `layers` or by a material drawing no colour |
| 6 | **Shadow every second frame** with the matrix kept from the frame it was drawn in | half the pass | the car's own shadow lags half a frame at speed. Only for low, only if the car keeps its blob |
| 7 | **Fewer lamp lights: 6 → 4** and the other cars' 4 → 2, fixed at start by quality | a third fewer terms everywhere | tunnel lamps pop sooner; look change at night, user decides. Changing it later recompiles, so set it at load |
| 8 | Cascades | sharper near, longer far | more passes: not for speed. Only if longer shadows are wanted |

Options 1 and 3 leave the picture as it is; 2 needs one decision. **Option 2 may be the largest single gain for built-in graphics**, and that is a guess to check: put a dev switch that sets the counts to 0 at load and compare by day.

**Per-region light counts** (a day program with no lamps, a night program with them) would be faster still but needs both sets compiled at the start and switched at dusk. Keep as a fallback if option 2 does not deliver.

## Traps

- `renderer.shadowMap.enabled` toggled for a lit draw changes the program. The hull pass can do it because its material is unlit.
- `mapSize` must be a power of two, and changing it means disposing the map (as `applyGfx` does): a one-frame cost, menu only.
- `normalBias` 0.05 was tuned at 1.7 cm texels; larger texels need it checked again for light leaks at wheels and kerbs.
- Tree shadows use a `customDepthMaterial`; every split mesh must carry it.
- Split screen: the two halves have different boxes, so each needs its own redraw. "Every second frame" there means one half per frame, and each half must then keep its **own** map. Leave split screen as it is at first.
- The mirror reuses the frame's shadow map (autoUpdate off). It is drawn *before* the main view, so it uses last frame's.
- `mangaLit` runs in the same light loop: skipping dead lights there also changes where dots and hatching appear (114). Do the look decision first.

## Must not change

Shadow direction and sharpness near the car, tunnel and street lamps lighting the car as it passes, headlight pools, no pop when lights change hands.

## How to measure

1. GPU time (or frame gap uncapped) at noon on a flat road with: all as now; lamp and car lights removed at load. Repeat at ratio 1.5.
2. Shadow pass: `shadowMap.autoUpdate` false after one frame, standing still: calls, triangles and time saved. In cedars, city, moor.
3. Triangles in the shadow pass from chunks lying mostly outside the box (dev count).
4. Shimmer: 60 km/h, low sun, record a guard-rail shadow before and after snapping.
5. Night rain with 4 traffic cars, high and low.

## Build brief

(1) the two switches above and their figures; (2) snapping; (3) shadow paused in deep tunnels, redrawn before the way out; (4) dead-light skip, after the `mangaLit` decision; (5) caster strips for land and trees; (6) offer 2048 with the smaller box as a side-by-side.

## Questions

1. Should dots and hatching ignore lamps that are off or out of reach? *Recommend yes: it is both faster and likely what was meant.*
2. Is a shadow distance of 34 m to the side worth 4096², or is 25 m enough? *Recommend testing 50 m at 2048.*

## Sources and gaps

three.js r170 docs and source (lights setup, WebGLShadowMap); Microsoft shadow depth maps and CSM pages; GPU Gems 3 ch. 10; AMD RDNA guide; PlayCanvas; NVIDIA. Not found: measured cost of idle lights in r170. Branch cost on old built-in graphics is from memory.
