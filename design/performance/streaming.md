# World building and streaming

Built 2026-12-28 (src/world/world.js, ink.js, england.js). Researched 2026-12-28; nothing timed. world.js, trees.js and roadside.js are changing this week, so functions are named, not lines.
**Likely the most important sheet for how the game feels**: a chunk that takes too long is a visible jerk at 150 km/h.

## Built
chunks are made in named steps; land, England, city, plants and trees pause inside their loops; ink edges found 12 times faster with the same result. The longest work in one frame fell from 69 to 26 ms on the same road, 12-14 in a city and an old capital. A pagoda or castle is still one step of about 19 ms.

## Today

`course.update` → `stream(centres, budget)` once a frame. Chunks are 64 samples = 128 m. `terrain` is wanted 900 samples (1,800 m) ahead, `detail` 500 (1,000 m).
A chunk is a generator (`make`): it works in steps until the frame's 6 ms are spent, nearest first. During the opening picture the budget is larger.

| Step | Can it pause? | Note |
|---|---|---|
| `buildTerrain(k)` | **no: one step**, called plainly, not with `yield*` | cliffs, verge, pavement, bank, mountain, coast, asphalt, paint, tunnels, bridges, waterfalls, and every `geometry()`. The comment in `stream` calls the first step the biggest |
| headland, shore, gorge, paddies, tea, moor, shingle | yes | but each `.geometry()` + `computeVertexNormals` is one step |
| `buildDetail(k)` | yes, about 35 places | `mergeGeometries` is one step |
| `lift` | every 1,024 vertices | then normals, box and sphere at once |
| `ink` → `creaseEdges` | every 512 triangles | builds three text keys and several small objects **per triangle** |
| `chunks.add` | — | all buffers of the chunk go to the GPU on the next draw, together |

**The budget only decides when to stop starting steps.** A step of 40 ms is a 40 ms jerk whatever the budget.
**The urgent rule:** a chunk within 1.5 chunks is finished at once, without a limit. That should only happen after a warp or reset, or if building falls behind. At 250 km/h (69 m/s) a chunk passes every 1.8 s, so in steady driving one terrain and one detail chunk must be made every 1.8 s: about 110 frames, or 650 ms of budget. Whether that is enough is *to measure*.

Costs every frame even when nothing is built: `stream` walks all `sections` keys (thousands) calling `centres.some`; builds, sorts and filters `want` lists; walks both chunk maps. `drop` rebuilds `Object.values(GEO).flat()` **for every object** of a dropped chunk.

## What established sources say

- web.dev: the main thread does one task at a time; over 50 ms is long; cut work into parts and give way between them.
- Slow Roads: road worked out far ahead, expensive work scheduled and spread, only what will be needed; pieces that will be passed again are kept; buffers reused on a treadmill.
- MDN: an `ArrayBuffer` handed to or from a worker is moved, not copied. The sender loses it.
- three.js r170: changing a buffer's size is not possible, replace or preallocate; buffers upload at first use in a draw.
- MDN: do uploads before drawing starts, or between pipelines (said of textures; sensible for buffers too, from memory).
- Chrome's `scheduler.yield` is about input between tasks. A game drawing every frame already has its own rhythm; the generator with a budget is the right tool here.
- Baseline skill research: a worker alone does not cure upload stalls; limit how much is added per frame.

## Options, best first

| # | Change | Expected gain | Risk |
|---|---|---|---|
| 1 | **Make `buildTerrain` a generator** with a pause after each part (each side's land, cliff, verge, pave, bank, mountain, coast, asphalt, paint, tunnel, bridge, waterfall) and before each `geometry()` | the biggest single step becomes ten to twenty | low if the *order* of random draws stays. State shared between two half-made chunks must not be module-level scratch |
| 2 | **Hand a finished chunk over in pieces**: add its meshes over several frames, at most ~1 MB or 2 meshes a frame, far chunks only | flattens the upload spike | far chunk appears in parts inside the haze: show land first, or use `group.visible` per part. Alternatively upload hidden, with the draw range at 0 |
| 3 | **Rewrite `creaseEdges` without text keys**: round corners to integers, give each distinct corner a number through an open-addressed `Int32Array` table, edges as pairs of numbers, normals in a `Float32Array` reused between calls | probably the largest share of `ink` time and of the garbage | must give the same edges: compare output arrays for 50 chunks, exactly |
| 4 | **Stop scanning `sections` every frame**: prune only when the camera's chunk changes; same for the wanted list | steady saving each frame | low |
| 5 | `drop`: one shared `Set` of GEO; drop at most one chunk a frame | a smaller spike | low |
| 6 | **Write straight into typed arrays** in `Tris` (grow by doubling, reuse) instead of `push` then copy | time and garbage | medium: many callers read `t.p` as arrays |
| 7 | **A build worker** | takes nearly all of it off the main thread | high, see below |
| 8 | Keep a few dropped chunks' built arrays for turning back | helps U-turns only | memory |

**Work estimate before a worker:** options 1–5 keep one thread and are testable one at a time. Do them, measure, and only then decide on 7.

### If a worker is needed

- What it needs: the path, `S`, `section`, noise and hash, all the builder modules, and the buildings' geometry. world.js is one large closure that also makes materials and lights; the pure part must be split off first. That is the real work.
- What stays outside: physics asks `ground`, `surface`, `walls`, `landHeightXZ` **now**, so the main thread keeps its own copy of the road's rules. Both must give identical results: same browser, same code, same seed, so yes, provided no builder depends on *which chunks were built before*. Caches cleared by size (`groundCache`, memos) must be pure functions.
- Result: per mesh, arrays plus a material *name*; plus lists such as lamps, walls, animated things.
- Workers cannot use an import map: bare `'three'` will not resolve inside (from memory; bundle it, or use a relative address). The splash screen already starts a module worker, so the hosting side is known to work.
- Messages arrive between frames; adding must still obey option 2.
- Rapid warps: number the requests and throw away stale answers.

## Traps

- **Determinism.** `chunkRand(kind, c)` gives each chunk its stream; later parts take their draws in order. The code already keeps "their rand() draws are still taken" where a part was replaced. Any reordering moves trees and houses, and players online would see different worlds if their versions differ.
- Two generators alive at once: every shared scratch vector or list used across a `yield` is a hidden bug. Test: build chunks interleaved and one at a time; compare hashes of all vertex arrays.
- Things other code reads from a chunk (lamps, walls) must not appear before its meshes, or the reverse.
- A budget raised on fast machines is fine; lowered on slow ones it means holes in the road. Building must keep a **minimum** pace tied to speed.
- `lift` changes heights after building; bounding spheres only after it.
- Split screen: two centres, twice the demand.
- Multiplayer and races start with a warp: this is where the urgent path runs. Cover it with the existing intro or countdown.

## Must not change

Any vertex, colour or place; collision; the road at any seed; that ground is always there under the wheels.

## How to measure

1. Dev log per chunk: kind, k, zone, number of steps, total ms, **longest step and its name**. Drive 20 km at 150 and at 250 km/h. List the 20 longest steps.
2. Backlog: `building()` and `streaming()` each second; it must return to 0.
3. Bytes uploaded in the frame after `chunks.add`, with that frame's length.
4. Cost of `stream` in frames where nothing is built.
5. Vertex hash of 200 chunks (all zones, both realms, three seeds) before and after each change: **must be identical**.
6. Goal: no step over 4 ms on this Mac (a slow laptop may be 3–4 times slower, from memory), no frame over 33 ms on set 1 of `measure.md`.

## Build brief

(1) the step log and the hash test; (2) options 4 and 5; (3) option 3, proof by hash; (4) option 1, proof by hash and interleaving; (5) option 2; (6) measure; (7) decide on typed arrays or the worker with figures in hand.

## Questions

1. May a far chunk appear in two or three parts inside the haze? *Recommend yes, land first.*
2. If a worker is needed, may world.js be split into rules, builders and scene? *Recommend waiting until the look items are finished; it would clash with this week's edits.*

## Sources and gaps

web.dev Optimize long tasks and Slow Roads; Chrome: scheduler.yield; MDN Transferable objects, WebGL best practices; three.js r170 docs and source. No step has been timed: the ranking rests on code reading and the comment in `stream`.
