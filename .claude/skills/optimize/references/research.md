# Research behind the optimize skill (Dec 2026)

## Canonical
- three.js manual, Optimize lots of objects: merging ~19k meshes → 1 took a scene from
  < 20 fps to 60. Cost: one material (use vertex colours), parts no longer movable.
- three.js manual, How to dispose of objects: removing from the scene frees nothing;
  dispose geometry, material, textures (material.dispose doesn't free its textures),
  render targets; a program is freed only when all its materials are.
- three.js manual, How to update things: changing presence of map/fog/vertexColors/
  shadow/alphaTest/transparent needs a new program; `needsUpdate` "can cause framerate
  jerkiness"; uniform values are free; buffers can't grow — preallocate + `setDrawRange`.
- MDN WebGL best practices: avoid `getError`/`readPixels`/`get*Parameter` per frame;
  `KHR_parallel_shader_compile`; RGB8 can be slow (use RGBA8); handle context loss.
- PlayCanvas guidelines: 100–200 draw calls for low-end mobile, thousands OK on desktop;
  fewer distinct materials; preallocate math objects.
- web.dev long tasks: > 50 ms is a long task; yield with `scheduler.yield()` / setTimeout.
- web.dev Slow Roads case study (endless road game, closest relative of this one):
  spread chunk generation over frames, generate ahead, pool chunks ("treadmill"), no
  allocations in the loop, full detail only in the corridor by the road; only 52 % of
  players had > 55 fps → user-facing view distance/detail settings.

## Hitches (community, discourse.threejs.org)
- `compileAsync` only helps with `KHR_parallel_shader_compile`; reliable fix: after load
  render once with everything visible and `frustumCulled=false`.
- Often the "compile" stutter is texture/geometry upload; `renderer.initTexture()`.
- Program count follows feature combinations, not material count; unifying materials
  cut compile from ~3.5 s to ~0.5 s in one report; Firefox compiles 4–5× slower.
- Adding/removing a light recompiles all lit materials; keep lights, fade intensity.
  (Reading of WebGLRenderer: `visible=false` also changes the light hash.)
- Workers: build typed arrays off-thread, transfer, create Mesh on main thread; workers
  alone don't fix upload stalls — cap finalisations per frame.

## GPU
- Pixel ratio cap 2 (3× DPR = 9× pixels); integrated GPUs often need 1 or less.
- Each forward light costs every lit fragment; 3 dynamic lights is already a stretch;
  fake distant lights with emissive sprites/geometry.
- Each shadowed light re-renders casters; 1024–2048 maps typical, quadratic memory;
  `shadowMap.autoUpdate=false` + manual refresh for static scenes.
- OutlineEffect / OutlinePass ≈ a second scene pass; reports of 60 → 30 fps.
- LOD helps triangle-bound scenes, not draw-call-bound ones.

## Measurement
- `renderer.info` (render.calls/triangles; memory.geometries/textures; programs.length).
- stats-gl with `trackGPU` (Chromium only for GPU timer queries).
- CPU vs GPU: skip render / `scene.overrideMaterial`, and pixel ratio 0.5.
- Track p95/p99/1 % lows and spike counts, not averages.

## Quality tiers
- Auto-scaling by FPS oscillates unless it uses hysteresis, a cooldown, 20+ frame
  windows, small steps, and ignores spikes right after loads. Keep a manual setting.
- detect-gpu tiers (0 < 15 fps … 3 ≥ 60) — data stopped updating Dec 2025.

## Existing optimization skills reviewed
MengTo optimize-threejs-games, majidmanzarpour threejs-debug-profiler, playableintelligence
threejs-perf, CloudAI-X threejs-performance: good checklists (renderer.info, instancing,
pixel ratio, dispose) but no runnable probe, no revert loop, no hitch focus, weak
triggers (FPS, laggy, stutter). This skill adds those plus this codebase's hot spots.

## Baseline (this machine, Dec 2026, high quality, 1024×768, pixel ratio 1)
Whole frame in the harbour: ~355 draw calls, ~1M triangles (all passes); ~105 programs after a
zone warp + night (53 on the start road), ~250 geometries, 34 textures, heap
~220–260 MB. Frame timings not captured (pane was hidden → throttled); take them with
the pane visible.
