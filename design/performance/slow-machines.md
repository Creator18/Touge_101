# Slower machines

Built 2026-12-28 (src/render/quality.js, src/ui/pause.js, climate.js setView). Researched 2026-12-28; no slow machine was available to me. Do this after 113–118: a tier should only remove what cannot be made cheaper.

## Built
one table of five levels; AUTO (the default) steps down when the middle frame is late, goes back if that did not help, tries a step up after 20 good seconds and remembers one that failed. Low has closer haze (0.6). Paused draws ten pictures a second. Tested with a simulation of eleven kinds of machine, not on a slow computer. Not built: the first-start test (AUTO reacts within about 12 s instead), fewer lamps on low.

## Today

- Two settings, `high` and `low` (`applyGfx`, index.html). No middle, no automatic choice. The default is `high` with no cap, so a new player on a weak laptop starts at the heaviest setting and must find the menu.
- low changes: pixel ratio 1.5 → 1; lens samples 2 → 0; shadow 4096² → 2048²; mirror 0.4 → 0.25; smoke rings 48 → 24. It does **not** change the canvas antialiasing, the lights, the hull, view distance, sky, rain or traffic.
- Frame cap 30 / 45 / 60 / none, by skipping display frames.
- Paused: full pictures at full rate.
- No `powerPreference`, so the browser picks the graphics chip.

## What established sources say

| Point | Source |
|---|---|
| Offer quality settings; players on weak hardware are many. In Slow Roads only 52 % of players got above 55 frames a second; it lets them lower the settings, and pointed them to the menu when the rate stayed low | MDN; web.dev |
| Automatic resolution: average the **GPU** time over a number of frames, move in steps, separate waiting times for up and down, a floor and a ceiling | Unity HDRP |
| Set a time budget; pixels go with the *square* of the scale; make targets at the largest size once and draw into a part | Unreal |
| Too low a floor is noticed | Meta, dynamic resolution guide (seen in search results, page not read) |
| `powerPreference: 'high-performance'` is a hint for two-chip laptops | three.js docs |
| Display frames can come at 60, 75, 120 or 144 a second; they stop in hidden tabs | MDN |
| Chrome's Energy Saver lowers the display rate; there is no direct way to know, only to watch the time between frames | Chrome for Developers |
| Low-power mode limits pages to 30 a second on iPhone, on purpose; Mac Safari has been reported to do so too | WebKit bug 168837; CSS-Tricks |
| Phones: keep antialiasing in tile memory; avoid extra passes | Apple |

## The tiers (proposal; figures to be set from 112)

| | low (old built-in chips, phones) | **mid (new)**: recent laptops | high |
|---|---|---|---|
| Pixel ratio | 0.75–1 | 1–1.25 | up to 1.5 |
| Samples | 0 | 2 | 2–4 |
| Shadow | 1024–2048, tight box | 2048 | 2048–4096 |
| Hull | near only | near and middle | all that shows |
| Lamp lights / other cars' | 3 / 1 | 4 / 2 | 6 / 4 |
| Mirror | off or 0.25 | 0.25 | 0.4 |
| View: detail | 600 m, haze to match | 800 m | 1,000 m |
| Ghosts / rings | 6 / 24 | 8 / 32 | 12 / 48 |
| Sky clouds | 2 layers | 4 | 4 |
| Aim | steady 30, 60 if possible | 60 | 60 and more |

Numbers that change programs (lights, samples, defines) are fixed **at load**. Numbers that only resize or hide may change in play.
A shorter view is only honest if the haze closes in with it, or chunks pop up. It changes the look: ask.

## Automatic resolution

**Signal.** Best: GPU time queries. They exist on most Windows Chrome and Edge, about 60 % of Macs, hardly on Safari, Firefox or phones. Otherwise the gap between frames, which can only say "too slow", never "how much room is left". So without queries, go up by trial and remember what failed.

**Rule** (from the skill, matching Unity's shape):
- Window of 30 frames; ignore frames in which a chunk was finished, a program compiled, or the tab came back; ignore 2 s after a load or warp.
- **Down** one step when the middle value has been over the budget (target 16.7 ms: over 18.5) for 1.5–3 s.
- **Up** one step after 20 s with room: GPU time under 70 % of the budget; without queries, no late frame at all.
- At least 10 s between changes; if a step up fails within 10 s, bar it for the rest of the zone.
- Steps: 1.5, 1.25, 1.0, 0.85, 0.7. Not below 0.7 at 720p: ink lines break.
- **First ask whether pixels are the problem.** If one step down gains under 5 %, the CPU is the limit: go back and stop.

**Mechanism.** `setPixelRatio` rebuilds canvas and lens targets: a small hitch, so only by this slow rule. Smoother: keep the lens target at full size, draw into a smaller viewport of it, and let the lens pass stretch it. Only possible where all driving goes through the lens (114, option 2). The final pass must clamp its reads at the used edge. **Dots, hatching and line width should keep their size in output pixels**; multiply them by the scale, or the paper texture jumps with every step.

## Choosing a tier at first start

1. Do **not** guess from chip names: lists age (the one common package stopped being updated, see the skill's research) and names are often hidden.
2. Measure: in the intro, after `warmUp`, time ~40 real frames of the finished view, hidden behind the paper. Over 25 ms: low. Over 14 ms, or a high-resolution screen on battery: mid. Else high. Save it with the screen size; offer "test again" in the menu.
3. Player's choice always wins, and AUTO is a choice in the menu.
4. If on low the rate stays under 30 for 10 s: one quiet line pointing to the settings and to hardware acceleration in the browser.

## Battery and heat

- **Paused, and menus without motion: draw once, then only on change** or at 10 a second. Easiest saving here, invisible.
- Default cap 60 on screens faster than that, unless the player asks for more.
- Cap 45 on a 60 Hz screen gives uneven steps (one, one, two…). 30 is even. *Offer 30 / 60 / full by screen.*
- The game cannot reliably know it is on battery (the Battery API is missing in Safari and Firefox: from memory). Do not depend on it.
- At a halved display rate the physics must still run its 360 steps a second: it does, down to 15 frames a second.
- `powerPreference: 'high-performance'` helps two-chip laptops, and drains them. Recommend it for high only; it is fixed when the canvas is made.

## Traps

- Going up and down for ever: the up-rule above, and a bar after a failed step.
- Reacting to streaming spikes by lowering resolution: wrong cure, and it adds its own hitch.
- Changing quality in a race or online countdown: hold until after.
- A quality level must never alter grip, collision, traffic or what a rival can see: a shorter view in fog-free races is an unfair handicap, so keep signs and cars visible as far as on high.
- Every tier has its own set of programs: warm-up must run for the chosen one.
- Split screen doubles the work: use one tier lower there.
- Test low on a *slow* machine. A fast one with low settings proves nothing about CPU limits. Chrome's CPU slowdown (4×) is a rough stand-in; there is none for the GPU.

## Must not change

high stays as it is today. mid should not be told from high at a glance in motion. The manga look holds on low: outlines on the cars, three-step shading, dots.

## How to measure

1. Reference drive (112) on each tier, on this Mac with 4× CPU slowdown, and on at least one real Windows laptop with built-in graphics.
2. Automatic resolution: log every change with its reason over 20 minutes across zones. Good: fewer than one change a minute, none up-down-up.
3. Energy: macOS Activity Monitor "energy impact", or battery % over 30 minutes at a fixed route: paused before/after, cap 60 against none.
4. Pictures of all tiers at five places side by side, for the user to judge.

## Build brief

(1) pause at a low rate, today; (2) cap choices by screen; (3) mid tier from a single table instead of `low ? a : b` in many places; (4) first-start test; (5) automatic resolution after the lens path is settled; (6) the hint line.

## Questions

1. Which is worse on a weak laptop: a softer picture or 30 frames a second? *Recommend softer picture first, down to 0.85, then 30.*
2. May low have a shorter view with closer haze? *Recommend yes, but show it first.*
3. Are phones a target? *Recommend no for now: no touch controls were looked at.*
4. AUTO as the default? *Recommend yes.*

## Sources and gaps

MDN WebGL best practices, requestAnimationFrame; three.js r170 docs; Unity HDRP 17 and Unreal dynamic resolution pages; web.dev Slow Roads; Chrome: Memory and Energy Saver; WebKit bug 168837; CSS-Tricks on low-power mode; web3dsurvey.com; Apple WWDC20. Apple gives no statement on Mac Safari that I could find. Thresholds are the skill's and mine, to be tuned. Intel and Arm guides refuse automated readers.
