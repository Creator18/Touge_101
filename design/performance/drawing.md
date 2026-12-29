# Drawing: draw calls, merging, instancing, culling, distance

Built 2026-12-28 (src/render/outline-effect.js). Researched 2026-12-28 from the code and published guides; nothing timed.

## Built
outlines are drawn from their own flat list, so the scene is walked once instead of twice; about 30 % fewer draw calls on the baseline road. No change of outline distance: that belongs to items 122-127.

## What the game does today

| Part | Where | Effect |
|---|---|---|
| Land, road, props are merged per 128 m chunk and per material | `buildTerrain`, `buildDetail`, `Props`, `Tris` in world.js | good: the right basic design |
| Everything outlined is drawn again as a black hull | `OutlineEffect.render` → `renderOutline` (outline-effect.js) | a second full pass over the scene |
| Every inked mesh gets a child `LineSegments` | `ink` in world.js | one more draw per inked mesh; in the mirror these were a third of its draws (comment in reflect.js) |
| Shadow casters draw again | sun shadow | see 115 |
| Wet road: scene drawn again into the mirror every other frame | reflect.js | already trims lines and far things |
| Small things stay separate meshes: signs, mirror discs, lamps' glows, some shrines and shop parts | `buildDetail` | one draw each, times passes |
| Trees merged per chunk, not instanced; `Props.add` copies the model's vertices for each placing | trees.js, world.js | few draws, many bytes (117) |
| Culling is by whole mesh, so by whole chunk | three.js default | a chunk half in view is drawn whole |
| Two distances of detail: `terrain` to 1,800 m, `detail` to 1,000 m; mist hides chunks beyond `reach` | `stream` | no simpler version of a far chunk |
| `scene.traverse` runs twice a frame for the hull (once to swap materials, once to swap back) and visits hidden chunks | outline-effect.js | CPU cost that grows with object count, whether seen or not |
| Cars: 14–20 pieces each | GLB models | about 15–20 draws × scene, hull, shadow |

Baseline from the skill: about 355 calls and 1 M triangles in the harbour, everything counted. That is already inside the 600 budget, so **on a
desktop draw calls are probably not the first problem**. City, night traffic and split screen are unknown (112).

## What established sources say

- Each draw has a CPU price; merging what shares a material is the standard cure. The three.js manual's example goes from under 20 frames a second to smooth by merging about 19,000 boxes.
- PlayCanvas: keep calls low, particularly on mobile; back-face culling on is cheaper than off.
- `InstancedMesh`: many copies of one shape, one draw; its bounding sphere covers all copies, and must be recomputed after moves.
- `BatchedMesh` (r170): many shapes, one material, each piece culled and sorted on the CPU; uses `WEBGL_multi_draw`, with a slower fallback. Support: ~100 % Chrome, Edge and Safari, **about 2 % Firefox** (Web3D Survey).
- `LOD` has a hysteresis setting against flicker at the border. LOD saves triangles, not draws.
- Slow Roads: fine geometry only in the corridor by the road, coarse land far off, because the player stays on the road. The same is true here.
- AMD: position data in a stream of its own helps depth-only passes; sort draws by pipeline. NVIDIA: keep early depth tests working; `discard` defeats them.
- Apple (WWDC20): draw all opaque things first, then those that discard, then see-through ones; do not interleave. Order among opaque things does not matter on their GPUs.

## Options, best first

| # | Change | Gain (expected) | Risk |
|---|---|---|---|
| 1 | **Keep the hull list.** Hold a flat list of outlined meshes, updated when a chunk is added or dropped, and swap materials on visible chunks only | CPU time every frame; nothing drawn differently | low; cars, ghosts and signs added later must register |
| 2 | **Merge the ink of a chunk into one `LineSegments` per chunk and kind** instead of one per mesh | one draw per inked mesh saved | low; every parent has position 0 after `lift`, except meshes placed by `position`: bake their matrix |
| 3 | **Limit the hull by distance.** Past the distance where the hull is under half a pixel it draws nothing one can see | up to a scene's worth of draws for far chunks | medium: a look change if set wrong; needs hysteresis and screenshot proof; settle with 124 |
| 4 | **Merge the stragglers.** Signs that share a sheet: one texture atlas per chunk or per sign family, one mesh | many draws in towns | medium: sign textures are canvases made in many places (`madeMats`) |
| 5 | **Split big chunk meshes for culling and shadow** (four 32 m strips) | fewer vertices per pass, above all shadow | more draws; only for the largest meshes; see 115 |
| 6 | **Simple far chunks.** Beyond ~700 m build land from every second sample with no crease lines | triangles, build time, memory | medium-high: skyline and joins (gaps between fine and coarse edges) must be hidden with a skirt; rebuild as you approach |
| 7 | **Instance small repeated props** (posts, bollards, delineators, tea fans, cherry blossoms) | memory and build time more than draws | medium: `lift` bends per vertex, instances would take a height per copy instead |
| 8 | **Traffic: one merged body per car for far cars** (vertex colours, no lamps geometry) | 10–15 draws × passes per far car | medium: colours and night lamps must match at the switch |
| 9 | `BatchedMesh` for all props of one material across chunks | few draws, per-piece culling | high: fixed buffers, hull pass and season shader patches need testing; Firefox falls back |

Do 1 and 2 first. They cannot change the picture.

## Traps here

- **Do not merge across chunks.** Fewer draws, but culling, dropping and streaming get worse.
- After `lift` or any merge, recompute the bounding sphere, or a chunk vanishes at the screen edge.
- Material variants: a mesh with `instanceColor`, or an `InstancedMesh` of a material that is also used plainly, compiles **new programs** on first sight. Add them to `warmUp`.
- The hull needs normals and its own thickness setting per material (`userData.outlineParameters`). A merged mesh has only one.
- `inkMat` is see-through (opacity 0.6): merged ink sorts as one object against glass and water. Compare a harbour at night.
- The cut-away near the camera (`addCut`) must stay on every new material.
- Split screen draws everything twice, so any saving counts double there and any per-frame list must serve two cameras.
- Objects toggled by `visible` for animation (night groups, moving lamps) must not be merged away.

## Must not change

Silhouettes, outline thickness near the car, ink lines within the range you can see them, what casts a shadow, seasons, the order of random draws in `buildTerrain`/`buildDetail` (they decide where things stand).

## How to measure

1. Dev count by group: walk visible meshes once and group by name and material; print the 20 largest for harbour, city, village, cedars, boulevard. This decides options 4, 5 and 7.
2. `calls` and `triangles` per pass: read `renderer.info` before and after shadow+scene, hull, mirror, lens.
3. In-loop time of the two traverses alone, before and after option 1.
4. Five fixed screenshots; difference must be zero for 1 and 2.

## Build brief

(a) count by group; (b) options 1 and 2, proof by identical pictures; (c) the worst zone's stragglers; (d) hull distance with 124; (e) far chunks only if triangles prove to be a limit on the slow laptop. Target: ≤ 600 calls high in the worst zone by day with 8 traffic cars, ≤ 300 low.

## Questions

1. May far objects lose the black outline once it is thinner than half a pixel? *Recommend yes, tested in motion.*
2. Is a simpler far car acceptable past ~150 m? *Recommend yes if the switch can't be seen; otherwise leave it.*

## Sources and gaps

three.js r170 docs (InstancedMesh, BatchedMesh, LOD) and manual "Optimize lots of objects"; MDN WebGL best practices and WEBGL_multi_draw; web3dsurvey.com; PlayCanvas guidelines;
web.dev Slow Roads; AMD RDNA guide; NVIDIA advanced API performance (shaders); Apple WWDC20 10602 and 10632 transcripts. The gains are expectations from counting code paths, not measurements.
