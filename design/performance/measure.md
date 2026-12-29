# Measure everything

Built 2026-12-28 (.claude/skills/optimize/scripts/perf-run.js, gpu-time.js). Researched 2026-12-28. No game was run for this sheet. Every figure still to be taken is
marked "to measure". First of the ten sheets; the others use its stretches and its table.

## Built
a measuring drive that reports each part of a frame, a GPU timer, and a log of every step of making road. Figures in baseline.csv (Apple M5, 60 Hz screen). Not measured: a slow Windows laptop, race and multiplayer, a 20 km drive.

## What exists today

| Tool | What it gives | What it misses |
|---|---|---|
| `scripts/perf-probe.js` in the `optimize` skill (`__perf.start(20)`, `report()`) | frame times p50/p95/p99/max, frames over 33 and 50 ms, long tasks, draw calls and triangles of the whole frame, programs, geometries, textures, heap | which part of the frame was slow; GPU time; 2D canvases (speed lines, minimap); buffer uploads; when a spike happened and what was being built |
| `window.__dev`, `__autopilot`, `__frameHook` (index.html) | renderer, `placeAt(m, lane)`, a test driver, a callback each frame | a fixed route; a fixed weather and hour |
| `drawnFrames`, drive log (localhost) | frames drawn, how the car moved | timings. The log also writes while you measure: turn it off or keep it on for every run, never mix |
| `research.md` baseline | harbour: ~355 calls, ~1 M triangles, 105 programs, ~250 geometries, 34 textures, heap 220–260 MB, at 1024×768 ratio 1 | any frame time (the pane was hidden) |

**The probe has three blind spots worth fixing first.**
1. It takes one count a second. A heavy frame between two samples is not seen. Count every frame, keep the maximum and the median.
2. It times the gap between display frames. At 60 Hz with vertical sync a 5 ms frame and a 15 ms frame both read 16.7. So an
   improvement can be real and invisible. The time spent **inside** the loop has to be taken too.
3. Its fixed array holds 250 frames a second; on a faster screen with no cap it would fill early.

## What established sources say

| Point | Source |
|---|---|
| `renderer.info` resets on every `render` call unless `autoReset` is false; this game renders several times a frame (shadow, mirror, scene, hull, lens) | three.js r170, WebGLRenderer docs |
| A long task is over 50 ms. The Long Tasks view gives little about the cause and can miss work split into several tasks in one frame | web.dev; Chrome's Long Animation Frames guide |
| Long Animation Frames measure the whole late frame and name the script behind it | same guide (Chrome and Edge only) |
| Reading results back (`getError`, `readPixels`, `get…Parameter`) can stall for 1 ms or far more, so a probe must not do it in the frame | MDN, WebGL best practices |
| GPU time: `EXT_disjoint_timer_query_webgl2`, one `TIME_ELAPSED` query at a time, read some frames later, thrown away if `GPU_DISJOINT` is set | Khronos registry |
| Who has it: about 70 % of Chrome reports, 62 % of Macs, 82 % of Windows, practically no Safari, Firefox or iPhone | Web3D Survey, read 2026-12-28 |
| `measureUserAgentSpecificMemory` needs a cross-origin isolated page, which serve.py does not provide | MDN |
| Slow Roads (the nearest relative) relied on Chrome's profiler plus reports from real players, and those reports found problems its author's machine did not show | web.dev case study |

## What to record

**A. Per frame, always:** gap between frames; time inside the loop; `calls`, `triangles`; bytes sent to the GPU (count in a wrapper round
`gl.bufferData`/`bufferSubData`, dev only); chunks finished this frame; `programs.length`.

**B. Per part, by `performance.mark`/`measure` round the existing calls in the loop** (names as in index.html):
driver · audio · camera/tremble · multiplayer · railway · traffic · climate · `course.update` (split: stream, rest) · tyre marks/rings/wakes/blobs ·
HUD · mirror · scene · hull · lens · minimap · speed lines.
These are CPU times. The scene figure is the cost of *asking* for the drawing, not of drawing it.

**C. GPU, where the extension exists:** one query round one pass per frame, passes taken in turn (shadow+scene, hull, lens, mirror). Shadow and scene are
in one `render` call; separate them by a run with `shadowMap.autoUpdate = false` after one good shadow.

**D. The three quick tests that say what is limiting** (from the skill):

| Test | If the frame gets much faster | 
|---|---|
| pixel ratio 0.5 | pixels are the limit: 114, 115, 121 |
| hull pass off, then shadow pass off (dev only) | draw calls or triangles: 113, 115 |
| world paused but still drawn | the logic or the streaming: 116, 119 |

A spike with a flat p50 is none of these: look at chunks finished, bytes uploaded, programs and heap in that frame.

## The stretches

Same seed, 1280×720 window (the frame is always 16:9), Chrome, mains power, other apps closed, pane visible, no cap, one game tab, radio and music off.
Warm up for 60 s, then 20 s measured, three times; report the middle run. Do not use a run where the machine was hot or the pane lost focus.

| Set | Runs | Why |
|---|---|---|
| **1. The reference drive** | start road, autopilot, 20 km without a break | hitches, leaks, streaming; the one figure to quote |
| **2. Zones** | harbour, port, city, town, village, cedars, pass with tunnels, causeway, tea/paddies, England: shore, boulevard, village, moor. Clear, summer, 14:00 | draw calls and triangles differ most here |
| **3. Conditions** | one zone (the worst of set 2) in: night dry, night rain, day rain, snow, fog, sun ahead, four seasons | effects and lamps; seasons should differ little |
| **4. States** | standing still, 60, 150, 250 km/h, long drift, pause menu, split screen, mirror on, two cars online | speed lines, lens, ghosts, second view |
| **5. Quality** | set 1 and the worst of sets 2–4 on high and on low; pixel ratio 1, 1.5 and 0.5 | what a tier buys |

About 45 runs of 20 s plus set 1. A small script that sets seed, zone, hour, weather and speed, waits, measures and prints one JSON line makes this a
half-hour job and makes it repeatable. **That script is the main thing to build here.** Counts (calls, triangles, geometries) are valid even with a
hidden pane; times are not.

## The table to fill (one row per run)

`commit · date · machine · browser · screen Hz · set/zone · conditions · quality · ratio | gap p50 p95 p99 max | >33 >50 | in-loop p50 p95 max | GPU scene/hull/lens/mirror | calls med max | triangles med max | MB uploaded med max | programs start→end | geometries start→end | textures | heap min→max | longest late frame and its script`

Keep it as `design/performance/baseline.csv` so later runs can be compared by a script, and note the seed.

## How to compare two versions

- Run old, new, old, new. If the two olds differ by more than the claimed gain, the gain is not shown.
- Judge by p99, spikes, then in-loop time, then counts. Counts are exact, so for 113 they are the main proof.
- A screenshot pair at five fixed places (`placeAt`, fixed hour, `dt` 0), compared pixel by pixel. Rain, petals and sea move: freeze their time for the pair.

## Traps

- A probe that allocates makes its own garbage. Preallocate its arrays; build the report after the run.
- The first drive after a load includes shader compiling. Measure it once on purpose (120), then exclude it.
- `renderer.info` counts neither 2D canvases nor uploads.
- Chrome's software drawing (no hardware acceleration) looks like a slow game. Record the GPU name once per machine, outside the frame.
- Laptop heat: the fifth run is slower than the first. Alternate versions, do not run all of one first.
- Battery saver halves the display rate in Chrome; low-power mode does the same on iPhone. Neither is a game fault (121).

## Must not change

The game itself. All marks and counters stay behind a dev switch and cost nothing when off. No `finish` or read-back in normal play.

## Build brief

1. Extend the probe: every-frame counts, in-loop time, upload bytes, chunks finished, late-frame records, optional GPU queries.
2. Add the marks in the loop behind one flag; a named hook from `stream` when a chunk completes (kind, k, steps, ms, longest step).
3. Write the run script with sets 1–5 and the CSV.
4. Run it; put the ten worst findings at the top of the CSV's note. **Then reorder items 113–121 by what it shows.** The orders in those sheets are my reading of the code, not measurements.

## Questions

1. Which other machine can be used for the slow end? *Recommend: any friend's Windows laptop with built-in graphics, in Chrome.*
2. May the game send anonymous frame-time figures from friends' machines? *Recommend: no; print the report for them to copy.*
3. Is 60 frames a second the target on every machine? *Recommend: yes for high and mid, a steady 30 allowed on low.*

## Sources and gaps

three.js r170 docs (WebGLRenderer, disposal); MDN: WebGL best practices, PerformanceLongTaskTiming, measureUserAgentSpecificMemory; web.dev: Optimize long tasks,
Slow Roads; Chrome for Developers: Long Animation Frames; Khronos: EXT_disjoint_timer_query_webgl2; web3dsurvey.com. Intel's and Arm's guides refuse automated
readers and were left alone. From memory: the vertical-sync remark and the heat advice.
