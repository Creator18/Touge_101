# Loading

Built 2026-12-28 (assets/sounds/bac-mono/*.m4a, tools/pack-loops.py, tools/release.py, src/audio/audio.js, cars.js). Researched 2026-12-28. File sizes are from disk; no load was timed.

## Built
engine sounds 22 MB to 0.9 (AAC with a quarter second of overlap, so loops have no seam); the train and house models are no longer fetched or uploaded; each car file is fetched once; the upload is 13.5 MB instead of about 36 and names all modules in the page head; shader error checks only on localhost. 2 to 4 programs still compile after the start. Not built: one minified file, smaller car files.

## What a first visit fetches today

| Part | Size | When | Note |
|---|---|---|---|
| **Engine sounds, WAV** | **~22 MB** | as soon as audio starts | `tranny_on.wav` alone is **14.3 MB: 81 s stereo**; on_high 2.1, off_high 1.8, on_low 1.8, off_low 1.1, tranny_off 0.4 |
| Train | 4.3 MB | at start, everyone (railway.js) | four 1024² PNGs; seen only near a level crossing |
| Cars | 0.11–0.40 MB each | car select loads all ~30 | same model read again for traffic, for each car |
| Buildings | 1.3 MB | **awaited at the top of world.js** | nothing of the world can start before it |
| Menu music | 0.66 MB | menu | |
| Own code | ~90 files, 2.2 MB unminified | one request each, found level by level | |
| three.js r170 | 1.3 MB unminified, from jsdelivr | start | a server sends it compressed; size on the wire not measured |
| Fonts | 5 families from Google, one Japanese (Zen Kaku Gothic New, three weights) | start | `display=swap`, preconnect present. Caveat Brush already asks for its few signs only |

serve.py sends `no-store`: right for work, but it means local load times say nothing about a hosted copy. On a slow 10 Mbit line, 22 MB of sound is about 18 s, longer than all the rest.

**Shader compiling.** `warmUp` draws everything once, hidden behind the paper, both through the lens and straight. Good, and it is what practitioners advise. It cannot reach what is not in the scene yet: rain and snow (hidden at the time), night-only or zone-only materials, the other realm, a rival's glass. The baseline saw programs go from 53 at the start road to 105 after a warp and nightfall: **half of the programs compile during play.**

## What established sources say

- MDN: start all compiles, then link, then ask for results; `KHR_parallel_shader_compile` allows waiting without blocking. three.js offers it as `compileAsync`; it helps only where the extension exists.
- three.js: info logs are read after each program's first use when `renderer.debug.checkShaderErrors` is on, which it is unless switched off. MDN lists such reads as blocking calls to avoid in production.
- three.js: compiling is slower on Windows, through Direct3D. ANGLE's readme shows Chrome on Windows uses Direct3D and on Mac uses Metal.
- `initTexture` uploads a texture before it is needed.
- V8: loading plain modules is fine for small apps under about 100 modules with a shallow tree; beyond that, bundle. MDN: `modulepreload` lets the browser fetch in parallel what it would otherwise find step by step.
- gltfpack: smaller numbers in the file load directly in three.js (`KHR_mesh_quantization`); `-c`/`-cc` compress further and need the meshopt decoder.
- MDN audio: AAC in an MP4 container plays in all major browsers; decoded sound always becomes raw samples in memory.
- Slow Roads: small first download, heavy start only after the player presses a button; image compression halved its bundle.
- web.dev fonts: WOFF2, only the characters needed, preconnect with `crossorigin`, self-host only with a good server.

## Options, best first

| # | Change | Gain | Risk |
|---|---|---|---|
| 1 | **Cut `tranny_on` to a clean 8–12 s loop** | ~12 MB and ~27 MB of heap | choose the piece by ear; the pitch slides, so repetition is hard to hear at volume 0.08 |
| 2 | **Compress the engine sounds** (AAC .m4a at ~128 kb/s, or mono WAV if seams are heard) | ~22 → under 1.5 MB | **encoders add silence at both ends**: loops click. Set `loopStart`/`loopEnd` past it, as the music code already does for its lead-in |
| 3 | **Train when it is needed**: first crossing within 2 km. Shrink its images (512², WebP) and quantize | 4.3 MB at start → 0; then ~1 MB | must be there in time; warm up its materials when it arrives, out of sight |
| 4 | **Read each car once** and share: a promise per address, `clone(true)` for each use, own materials only for paint | time and memory with traffic | anything that changes a shared geometry or material changes all cars. Paint, lamps, fx keys need copies |
| 5 | **Compile the rest early**: a list of every shared material in both realms and all seasons, drawn as one tiny triangle each during `warmUp` | no compile hitches in play | must have the *same* settings as in use: lights, fog, shadow, vertex colours, target format and samples. Program count before and after a tour of all zones is the test |
| 6 | **`checkShaderErrors = false`** in hosted copies | fewer blocking reads | errors become silent: keep on when local |
| 7 | **Fonts:** drop Zen Kaku if the English interface no longer needs it (it is the *body* face in manga.css, so replacing it is a design choice), or ask with `&text=` for the signs used | removes many small font pieces | user decides the face; keep figures readable |
| 8 | **A release build**: one minified file by esbuild, three.js included; hash in the name, cached for a year | ~90 requests → few; code perhaps a quarter of its size | adds a build step; keep running from plain files for work. Top-level `await` needs an ES-module target. Workers and `import.meta.url` need checking |
| 9 | Meanwhile: `modulepreload` for three.js and the ten biggest modules | fewer waiting rounds | list goes stale |
| 10 | Quantize cars and buildings with gltfpack (no `-c` at first) | about half | **it may merge meshes and rename nodes**; the code finds parts by name. Use its keep-names and keep-materials switches, one car first |

## Traps

- `world.js` awaits the buildings at top level: while it waits, every module that imports world.js waits too. Start the fetch in index.html, or move the wait into the course's creation.
- Lazy loading moves cost into play: parse, upload and compile then happen on the road. Load early in a quiet stretch.
- Only WAV loops exactly. Check each engine loop at idle and at the red line, in Chrome and Safari.
- Car select shows cars at once: load the chosen one first, neighbours next, the rest when idle.
- Hosting on itch.io copies files as they are: no compression set by us. Do it in the build.
- Firefox may ignore AAC if the system lacks it (MDN): keep a fallback or accept silence there.

## Must not change

Sound character, the pencil intro, car details and names, the order of materials that the paint code relies on.

## How to measure

1. Empty cache, a hosted copy or a local server *with* caching and compression; Chrome's "Fast 4G" and no limit. Note: first picture, car select usable, press Drive, control given. MB and requests at each.
2. Same with a warm cache.
3. Programs at the end of `warmUp`, then after a scripted warp through every zone × day/night × snow/rain. **Growth must be zero.** Name each newcomer (`program.name`, cache key).
4. Longest task from Drive to control.
5. Blind listening: old and new engine sounds at five engine speeds.

## Build brief

(1) sound: options 1–2; (2) train; (3) one read per car; (4) complete warm-up, with the tour as its test; (5) hosted switch for shader checks; (6) release build with the user's agreement; (7) model quantizing last.
Goal, my proposal: under 6 MB before the first drive, under 10 s to control on a 20 Mbit line with a middling laptop.

## Questions

1. May the project get a small build step for releases? *Recommend yes; work stays on plain files.*
2. Keep Zen Kaku as the body face? *Recommend keep the look, load only the letters used.*
3. Is Firefox important? *Recommend: should run, not tuned.*

## Sources and gaps

MDN: WebGL best practices, modulepreload, Audio codecs, decodeAudioData; Khronos KHR_parallel_shader_compile; three.js r170 docs and source; ANGLE readme; V8 "JavaScript modules"; gltfpack readme; web.dev: font best practices, Slow Roads. From memory: encoder silence, esbuild details, the size of a compressed three.js. Whether audio starts before the menu's first click was not traced.
