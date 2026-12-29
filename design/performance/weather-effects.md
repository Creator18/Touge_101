# Water, weather and effects

Built 2026-12-28 (src/world/weather.js). Researched 2026-12-28; nothing timed.

## Built
rain, snow and petals are placed on the graphics chip: nothing is sent each frame. Not built: merging the drift ghosts.

## Today

| Effect | How it is done | Cost to suspect |
|---|---|---|
| Rain | 4,200 line pieces moved on the CPU every frame, all re-sent (~100 KB a frame) with a `cover()` test near tunnels (climate.js) | CPU and upload, only while raining |
| Snow | 3,600 points, same way (~43 KB) | same |
| Petals | 700 points moved on the CPU every frame, **also when none can be seen** (`update` in world.js) | small, but always |
| Sea | 14 km disc with a facet shader (surf.js); shore sheets and waves per chunk | pixels |
| Wet road | scene drawn again to 300 m, every other frame, ≤ 360 px high (reflect.js) | draw calls and vertices |
| Smoke rings | 48 (24 low) meshes, each its own material; the shape is found by stepping a ray in the shader; writes `gl_FragDepth`; never culled (smokering.js) | pixels near the camera; draws |
| Skid marks | one fixed ring of 8,000 quads (skids.js) | always drawn whole; when the ring wraps, nearly all is re-sent |
| Tyre trail | ribbon rebuilt and re-sent each frame per car, drawn twice (wake.js) | small per car |
| Drift ghosts | up to 12 × (5 pieces + 5 hull twins) (afterimage.js) | **up to 120 extra draws** while drifting |
| Lamp beams, light pools, halos | see-through, added light | layers of pixels at night in towns |
| Speed lines | full-screen 2D canvas | see 114 |

## What established sources say

- MDN: do in the vertex shader what can be worked out there. The usual form for falling things is: store a start point and speed once, send only the time, and wrap round the camera with `mod`.
- three.js: buffers can't grow, so make them full size and use `setDrawRange`; `addUpdateRange` with `needsUpdate` sends only a part. In r170 overlapping and neighbouring ranges are joined; with no range the whole array is sent.
- PlayCanvas: full-screen and layered effects cost fill.
- Apple: see-through things last; those that `discard` or change depth before them. NVIDIA: shader-written depth is a manual depth test, which they advise against where a hardware test would do.
- The two best rain talks I know (ATI's *Toyshop* demo and NVIDIA's rain sample) are from memory and were not read again.

## Options, best first

| # | Change | Expected gain | Risk |
|---|---|---|---|
| 1 | **Rain and snow in the vertex shader.** The loops in climate.js already use the right closed form (seed + time × speed, wrapped in a box round the camera), so the formula moves over almost word for word; seeds become attributes sent once. Uniforms: time, wind, sway, camera | CPU and upload go to almost nothing | `cover()` (no rain under roofs and in tunnels) needs a replacement, below. Today wind × total time makes all drops jump sideways whenever the wind changes; keep a running *offset* instead and that is cured too |
| 2 | **Warm up what is hidden.** Rain and snow are rightly `visible = false` in clear weather with a draw range by amount, but `warmUp` does not show them, so their programs may compile at the first shower | one hitch less | low: show them for the warm-up frame only |
| 3 | **Petals the same way**, off outside spring and below a small amount | always-on CPU cost | low |
| 4 | **Skids:** draw range = marks laid; two update ranges when the ring wraps; skip when nothing was added | vertices always, spikes on wrap | low |
| 5 | **Ghosts:** one merged mesh per ghost with vertex colours (body, glass, lamps, rims), hull as one more | 120 → 24 draws in a drift | see-through parts need the same fade; tail-lamp glow as a vertex value |
| 6 | **Smoke rings culled** with a true sphere; stop stepping early far off | draws and pixels with two cars drifting | medium: the look is prized; compare frame by frame |
| 7 | **Mirror only where water is seen**: skip when no wet road is in view or `wet` is low; already every other frame | a scene pass on wet roads | an old picture must not flash on return |
| 8 | **Sea disc:** fewer steps of its noise beyond ~1 km, where facets are smaller than a pixel | pixels at the coast | shimmer: fade the facets out, do not cut |

**Replacing `cover()`.** Only a few covers are near the camera at once: tunnel spans, station or petrol canopies. Send up to four boxes (centre, half size, turn) as uniforms and drop pieces inside to zero size. Or, simpler: fade all rain with the existing tunnel depth (`shade`) and keep the box test for the tunnel mouth alone. Try the simple one first; watch the mouth from outside and from inside.

## Traps

- Points and lines that are moved in the shader have a wrong bounding sphere: `frustumCulled = false` for these few only.
- `time` grows large: after an hour float precision makes motion jerky. Wrap it at a multiple of the box period.
- Camera cut or warp: with `mod` the rain is simply there. Better than today.
- Drops do not lean with the car's speed today. Doing so becomes free in the shader, but it is a look change: ask.
- Split screen: two cameras share one buffer; the camera uniform must be set per view (`onBeforeRender`), and the same for the mirror if rain shows in it.
- Online, weather is shared but drops need not be.
- Additive layers look the same in any order; smoke with depth does not.
- Making a material see-through or changing `alphaTest` in play compiles a new program.

## Must not change

How dense, long and fast the rain looks; dry tunnels; smoke, ghosts and trail as approved (trail has its own skill, `tyre-trails`).

## How to measure

1. `climate.update` time: clear, rain, storm, snow, blizzard; bytes uploaded per frame.
2. Draws and gap for a 10 s drift with ghosts and smoke, one car and two.
3. Skids: time and bytes at the moment the ring wraps (8,000 quads).
4. Wet town at night: mirror on and off; beams on and off.
5. Film the rain before and after at 0, 100 and 200 km/h and at a tunnel mouth.

## Build brief

(1) option 2, then 3; (2) 1 for snow, then rain; (3) 4; (4) 5; (5) measure smoke and the mirror, then decide on 6–8.

## Questions

1. Is it fine if rain fades with tunnel depth, not by exact roof edge? *Recommend trying it.*
2. May drift ghosts be reduced from 12 to 8 on low? *Recommend yes on low only.*

## Sources and gaps

MDN WebGL best practices; three.js r170 docs (BufferAttribute, How to update things) and source; PlayCanvas; NVIDIA; Apple WWDC20. Pattern in option 1 is common practice, given here from memory. No effect has been timed.
