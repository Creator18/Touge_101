# Memory

Built 2026-12-28 (src/world/world.js pack, src/render/cinecam.js). Researched 2026-12-28; nothing measured beyond the skill's baseline (about 250 geometries, 34 textures, heap 220–260 MB in the harbour).

## Built
normals and colours packed small, one chunk dropped a frame, the camera grid in typed arrays. The heap on the baseline road fell from about 2500 to 1500 MB. Not checked: a 20 km drive.

## Today

**Where the bytes are.** Most world meshes are without an index: every triangle has three corners of its own, each with position, normal and colour as 32-bit floats: **36 bytes a corner, 108 a triangle** (trees 40 a corner). One million stored triangles is then 108 MB on the GPU, and three.js keeps the arrays in JavaScript as well: 216 MB in all.
Building first collects numbers in plain JavaScript arrays, then copies them into typed arrays, so for a moment there are two or three copies.

**What is freed:** `drop` disposes a chunk's geometries and its `own` materials and textures. Shared shapes (`GEO`) are kept. This is right.

**What only grows, or might:**

| Thing | Where | Size |
|---|---|---|
| `madeMats`: number plates for kilometre posts, hairpins and the like | world.js | one 128×96 canvas and texture each: ~50 KB, plus the canvas. Without limit |
| path `fwd` / `bwd` | road path | small; grows with distance |
| maps of sites, plans and runs in builder modules | several modules | not all checked: look for those without a size limit |
| `sections` (≤ 60,000), `groundCache` (≤ 200,000), others | world.js | limited, but clearing one all at once causes a burst of recalculation later |
| outline materials, one per source material | outline-effect.js | its own `cleanupCache` removes unused ones |
| decoded sounds | audio.js | `tranny_on.wav` is 81 s stereo: **~31 MB** once decoded at 48 kHz; the other engine sounds ~15 MB |
| shadow map | index.html | 64 MB high, 16 MB low (4 bytes a texel) |
| screen targets | lens, canvas | see 114 |

**Garbage in the loop** (many small objects each frame): `emitPair` filters and clones, `updateBlobs` filter, `shadeUnderside` `[].concat`, `[...(others), ...(traffic)]` several times, traffic `agents` and `at()`, the `tunnels` getter called for each minimap sample, `stream`'s lists, `setClimate`, vectors in `drive.update` and multiplayer. In building: `creaseEdges` text keys and objects, `push` arrays.

## What established sources say

- three.js: removing a mesh frees nothing; dispose geometry, material and texture yourself; `renderer.info.memory` shows leaks; a program goes when its **last** material is disposed.
- MDN: there is no way to ask how much video memory there is; budget carefully; delete eagerly; handle a lost context; assume depth formats round up to 4 bytes.
- V8: new objects are cheap if they die young; survivors are copied, then moved to the old generation; full collections are partly done on other threads, but still take main-thread pauses. Garbage from half-built chunks **lives across frames**, so it is the expensive kind.
- Slow Roads: allocate loop memory once and reuse; big collections cost several frames; `map` and `Object.keys` make arrays each time; reuse geometry buffers.
- meshoptimizer: normals commonly fit 8 bits a part; positions 16 bits; the GPU unpacks them. AMD: positions in a separate stream help depth passes (three.js does this already: one buffer per attribute).

## Options, best first

| # | Change | Gain | Risk |
|---|---|---|---|
| 1 | **Normals as `Int8` ×4 and colours as `Uint8` ×4, both normalized** | corner 36 → 20 bytes: **−44 %** in memory, upload and vertex reading | colours: values above 1 are cut off, and 8 bits of *linear* colour can show steps in darks. Check the palette's range; else half-floats (corner 24 bytes) or a square-root encoding in the shader. Normals: invisible in three-step shading, but compare the hull. Readers of `attributes.color.array` must change |
| 2 | **Let the JavaScript copy go** after upload (`attribute.onUpload` with an empty array) for meshes nobody reads again | about half of world memory | camera blockers, raycasts, `ink`, the mirror's bounds, and a lost context need the data. Bounds must exist already. Only for named meshes |
| 3 | **Share the decoded sounds' cost**: shorten `tranny_on` to a loop of ~10 s, mono for engine sounds | ~35 MB of heap | listen for the seam (120) |
| 4 | **Cap `madeMats`**: keep the last ~40 plates, dispose the oldest that no chunk uses; or one atlas redrawn in place | stops the slow leak | never dispose one still on a sign |
| 5 | **Scratch objects in the per-frame list above** | fewer small collections | low; mind scratch shared between nested calls |
| 6 | **Building without text keys and `push`** (116, options 3 and 6) | the largest source of long-lived garbage | see 116 |
| 7 | **Index shared corners** | up to a third fewer bytes on smooth meshes | flat facets need separate normals, so land gains little. Not worth it now |
| 8 | **Reuse chunk buffers** (treadmill) | fewer allocations | chunks differ much in size; medium effort; after 1 |
| 9 | Handle `webglcontextlost` / `restored`: message and reload | saves a dead black screen | low |

## Traps

- Three-byte attributes are padded or slow: always use four (4-byte alignment).
- `mergeGeometries` refuses mixed array types: change **all** makers of a material together, GLB parts too.
- `computeVertexNormals` on an `Int8` attribute rounds as it adds up: compute in floats, convert once at the end of `lift`.
- `ink` reads normals for its "soft crease" test: run it before conversion, or allow for rounding.
- Chunk-owned materials: if a dropped chunk held the last material of its kind, its **program is deleted** and the next chunk compiles it again, a hitch every time. Keep one hidden material of each kind alive (`own` in `buildTerrain` holds tunnel name plates and one more material per chunk: check both).
- `performance.memory` is Chrome only and coarse. It does not count GPU buffers.
- Pausing the garbage collector is not possible; making less is the only tool.

## Must not change

Colours on screen (check dark greens, asphalt at night and snow), facets, outlines, collision.

## How to measure

1. Add a dev total: sum of `byteLength` over live attributes, split by mesh name; same for textures and canvases. Harbour, city, cedars, moor.
2. 60 km with autopilot, noted each km: geometries, textures, programs, heap after settling, size of `madeMats` and each module map. **Flat to ±10 %** apart from zone differences: compare the same zone type early and late.
3. Heap sawtooth over 60 s at a steady 100 km/h: height and period; Chrome's allocation profile for the ten biggest makers.
4. Warp back and forth between two places 20 times: counts must return exactly.
5. After option 1: screenshots at noon, sunset, night, snow; bytes by group.

## Build brief

(1) byte counter and long-drive log; (2) fix real leaks found, `madeMats` first; (3) loop scratch objects; (4) option 1 as one change, behind a switch until the pictures match; (5) sounds with 120; (6) context-lost message.

## Questions

1. Lowest machine memory to support? *Recommend 8 GB shared, so aim for ≤ 400 MB for the whole tab's own data on low.*
2. May engine sounds become mono? *Recommend yes; they are panned by the game anyway.*

## Sources and gaps

three.js r170 docs (disposal, BufferAttribute); MDN WebGL best practices, decodeAudioData; V8 blog "Orinoco"; web.dev Slow Roads; meshoptimizer readme; AMD RDNA guide.
Byte figures are arithmetic from formats and file lengths. The 400 MB figure is my proposal. Not verified: which module maps lack a limit; whether any palette colour exceeds 1.
