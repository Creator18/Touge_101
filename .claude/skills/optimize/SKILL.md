---
name: optimize
description: Performance and frame-pacing work for this three.js (r170, WebGL2) touge racing game — an endless streamed road with cel shading, outlines, sun shadows, headlights, traffic and multiplayer. Use for anything about FPS, frame rate, slow, laggy, stutter, hitch, jank, freeze, spikes, frame drops, long frames, GPU or CPU bound, draw calls, triangles, shader compile stalls, chunk streaming cost, memory leaks, dispose, garbage collection, pixel ratio, shadows, the outline pass, lights, quality settings or tiers, low-end laptops, integrated GPUs, phones, battery, or "it runs badly on my friend's machine". Gives the measure-first protocol, a runnable frame-time probe, budgets per device tier, this codebase's known hot spots, and the fixes in order of payoff with the traps that make things worse.
---

# Optimize

The goal is not a high average FPS; it is **no visible hitches at speed on the weakest
machine anyone plays on**. A 60 fps average with a 120 ms spike every chunk reads as
"laggy" at 150 km/h. Work on the tail (p99, spikes), then the average.

`references/research.md` has the sources and numbers. `scripts/perf-probe.js` measures.

## The loop (never skip a step)

1. **Fix the conditions.** Same seed, same route (autopilot or a fixed driver name zone
   warp), same window size, same quality setting, on mains power, browser pane VISIBLE
   (a hidden pane throttles rAF — numbers become junk), audio suspended if irrelevant.
2. **Baseline** with `scripts/perf-probe.js` (20 s while driving). Record p50/p95/p99,
   max, frames > 33 ms and > 50 ms, long tasks, draw calls, triangles, programs,
   geometries, textures, heap.
3. **Classify the bottleneck** before touching anything:
   - Spikes only (p50 fine, p99/max bad) → hitch: chunk build, shader compile, texture
     upload, GC. Check long tasks and whether `programs` grew during the run.
   - Everything slow, and dropping pixel ratio to 0.5 helps a lot → **GPU fill-bound**
     (pixel ratio, shadows, outline, post).
   - Dropping pixel ratio changes nothing, `scene.overrideMaterial` / skipping render
     changes nothing → **CPU-bound** (JS: physics, AI, traffic, streaming, traversal).
   - Draw calls in the high hundreds+ → **draw-call bound** (CPU side of rendering).
4. **Change one thing.** Re-measure under identical conditions.
5. **Keep it only if** p99 and spike count improve or hold, the average doesn't regress,
   nothing looks different (screenshot both), and leak counters stay flat. Otherwise
   revert. Write the before/after numbers in the commit message.

## Budgets

| | target | warning |
|---|---|---|
| frame (60 Hz) | p95 ≤ 16.7 ms | p99 > 25 ms |
| spikes | 0 frames > 50 ms per 20 s of driving | any > 100 ms |
| long tasks | ≤ 2 per 20 s, none > 80 ms | chunk build > 50 ms |
| draw calls (incl. shadow + outline passes) | ≤ 600 high / ≤ 300 low | > 1000 |
| programs | flat after the first minute | grows while driving = compile hitches |
| geometries / textures | flat over a long drive (±10 %) | climbing = leak |
| JS heap | flat over 20 km | sawtooth > 50 MB = garbage churn |
| pixel ratio | ≤ 1.5 high, 1 low | > 2 never |

Device tiers to think about: **high** = desktop dGPU; **mid** = recent laptop iGPU
(Iris Xe / Radeon 680M) — the realistic friend's machine; **low** = old iGPU (UHD 620),
4 GB Chromebook, phones. `gfx.quality` today is `high` | `low`.

## This codebase's hot spots (check these first)

- **Chunk streaming** (`world.js stream(centres, budgetMs)`): nearest chunks build at
  once, the rest within a ms budget per frame. Builds are synchronous on the main
  thread (geometry generation + `mergeGeometries` + `lift`). A single chunk over budget
  is a spike. First fixes: cap to one chunk finalisation per frame beyond the near ring;
  pre-build further ahead in the budget; then move pure geometry generation to a Worker
  (typed arrays transferred back, Mesh made on the main thread).
- **Shader programs**: any new material feature combination (fog patch, vertex colours,
  alphaTest, transparent, a new define) compiles on first sight → a hitch the first time
  a zone/car appears. Warm up behind the loading/countdown: render one of each material
  variant with culling off once, or `renderer.compileAsync(scene, camera)`. Watch
  `programs` in the probe.
- **Light count**: three.js recompiles every lit material when the number of lights
  changes (or a light's `visible`/`castShadow` toggles). The headlight pool
  (`effects/headlights.js`, fixed 3 SpotLights) and the player's headlight must stay in
  the scene always, driven only by `intensity`. Never add/remove lights at runtime.
- **Outline** (`render/outline-effect.js`): a second drawing, for cars only since December 2026. The scenery's lines are
  instanced quads (`world/ink.js`), about 1 ms of GPU time in a dense street; far pieces draw only their large edges.
- **Sun shadow**: 4096² map on high (2048² low), PCF. Every caster renders again into
  the shadow map. Keep the shadow camera frustum tight around the car and texel-snapped;
  far props needn't cast; consider `castShadow=false` on small clutter.
- **Speed lens / road mirror** (`render/lens.js`, `reflect.js`): extra render targets;
  already scaled by quality. The mirror re-renders the scene when wet.
- **Traffic, rivals, multiplayer proxies**: per-car meshes with lamps and outlines;
  each car is several draw calls × (main + shadow + outline).
- **Per-frame allocation**: `new THREE.Vector3()`, array spreads, `.map` in update loops
  → GC spikes. Use module-level scratch objects.
- **Dispose**: dropped chunks must dispose geometries (and per-chunk materials/textures).
  Shared materials must not be disposed. Check `geometries` stays flat.

## What was done in December 2026 (items 112-121; read before changing any of it)

- `scripts/perf-run.js` drives a stretch and reports the parts of a frame; `scripts/gpu-time.js` times the GPU. Chunk
  steps are named by the string after `yield` in world.js: `window.__chunkLog` gets each one's time. **Any new builder that can
  take over ~5 ms must yield inside its loops**; a step cannot be cut from outside.
- `src/render/quality.js` is the only table of levels, and holds AUTO. Nothing in it may change a shader.
- `pack(geo)` in world.js stores normals and colours small; `src/world/ink.js` finds the ink edges with typed arrays.
- The warm-up reaches nearly every program (138 at the start, 140 after seven zones, night and snow). A new material must be
  in the scene, or shown by `climate.warm`, when it runs.
- Lamps with no light are stepped over in the toon shader; the count of lights never changes.
- Figures: `design/performance/baseline.csv`.

## Fixes in order of payoff

1. Remove hitches: warm-up compile, fixed light count, chunk build split/capped.
2. Cut draw calls: merge static per chunk (already mostly done), instancing for repeated
   props (trees, poles, barriers) via InstancedMesh/BatchedMesh, fewer outlined meshes.
3. GPU: pixel ratio per tier, shadow map size/frustum, outline only near, mirror scale.
4. CPU: allocation-free loops, cheaper traffic/AI updates far away (update at lower rate
   past 300 m), avoid scene traversal per frame.
5. Tiers: add `mid`; optional auto-downgrade with hysteresis (step down after 3 s with
   p95 > 20 ms, step up only after 20 s comfortable, ≥ 10 s cooldown, ignore 2 s after a
   zone loads). Always keep the manual setting.

## Traps

- Toggling `light.visible` or `castShadow` to "save" lights → recompiles everything.
- `material.needsUpdate = true` in a loop → recompile.
- Changing `renderer.setPixelRatio` every frame → reallocates render targets.
- Averages hide hitches; a fix that lifts average FPS but adds spikes is a regression.
- Measuring with the pane hidden, or two game instances in one tab (multiplayer tests),
  then comparing to a single-instance run.
- Merging a whole chunk with a wrong bounding sphere → never culled, or culled wrongly
  (call `computeBoundingSphere` after the final edit, e.g. after `lift`).
- Disposing a shared material/texture with a chunk → black or missing objects later.
- Don't change the look to win frames (outline weight, palette, cel bands) without the
  user's say — the manga look is the product.
