# Per-frame logic: physics, traffic, drivers, online, HUD, minimap

Built 2026-12-28 (src/ui/minimap.js). Researched 2026-12-28; nothing timed.

## Built
the map is drawn 30 times a second. The rest of the frame logic costs under 1 ms together.

## Today, in the order of the loop

| Part | Work each frame | Suspicion |
|---|---|---|
| Physics (`drive.js`) | at least 360 steps a second: a frame is cut into ticks of up to 1/60 s and those into equal steps of up to 1/360 s; per tick, `surface()` for four wheels and up to 3 collision passes × 6 corners; `dt` limited to 1/15 s | probably well under 1 ms; must be known |
| Driver AI (`autobrain`) | new plan every 0.1 s: 70 points, 60 rounds | **a small spike 10 times a second** rather than an even cost |
| Tremble | `setTremble` walks every mesh of the car | avoidable walk |
| Underside | `shadeUnderside` walks every car every frame | avoidable walk |
| Traffic | `at()` objects, `[...live]`, `agents` rebuilt; all cars in full wherever they are | garbage |
| Online | send 20 Hz, traffic 10 Hz, JSON text; `new Vector3` in update | small |
| Climate, streaming | 118, 116 | |
| HUD | text written only when changed: good. Needles and weight by transform | browser style work: measure |
| **Minimap** | whole canvas redrawn each frame, 290×236 × up to 4 squared, ~93 samples, many separate strokes | likely the largest 2D cost beside speed lines |
| Pause | the world waits, but the full picture is drawn every frame | heat and battery (121) |

**A fault found on the way:** the minimap never draws tunnels in the endless world. `inTunnel` (minimap.js) expects `{a, b}` spans, but the `tunnels` getter in world.js returns plain distances, so no test is ever true. That getter also filters and maps the full list **for each sample**. Fix both at once: give the minimap spans, worked out once per redraw. (Look: tunnels would then appear as solid ink, as the file's own comment says they should.)

## What established sources say

- Fiedler, *Fix Your Timestep*: fixed physics steps, limit how many are caught up per frame to avoid the spiral where slow physics makes itself slower; show a blend of the last two states to avoid small jerks. The game does it the "semi-fixed" way: every frame is cut evenly, so nothing is left over and nothing needs blending, and the limit of 1/15 s stops the spiral (below 15 frames a second the car runs in slow motion). The price: step length depends on the frame rate a little, so two machines never compute exactly the same run. That is today's behaviour and not for this item to change.
- web.dev / MDN: read layout before writing, never in turns; draw repeated canvas shapes once and copy; layer still and moving parts on separate canvases; avoid text drawing in the loop.
- web.dev OffscreenCanvas: a canvas can be drawn in a worker. The splash does so. For the minimap it adds a copy of the road data; not needed first.
- Slow Roads: no new objects in the loop; the road as a midline makes contact tests cheap. Same design here.
- Skill: update far traffic less often; keep scratch objects.

## Options, best first

| # | Change | Expected gain | Risk |
|---|---|---|---|
| 1 | **Minimap at 20 Hz**, drawn one third as often, its arrow still turned each frame by CSS if it shows | two thirds of its cost | jerky map at high zoom: draw a slightly larger map and slide it between redraws |
| 2 | **One path per stroke style** in the minimap: casing, paper, tunnel | fewer canvas calls | joints between styles look alike if line caps match |
| 3 | **Remember lists**: each car's meshes for tremble and underside, found once when the car is made or its parts change | no walks | must be renewed when garage parts, lamps or models change |
| 4 | **Scratch arrays** for "other cars + traffic", `agents`, `at()` | less garbage (117) | someone may keep a reference across frames |
| 5 | **Spread the AI plan** over frames (a generator, like chunks), or rivals' plans on different frames | removes the 10 Hz spike | **changes decisions slightly**: must pass the racing-ai lab. Stagger only, first |
| 6 | **Far traffic at half rate** beyond 300 m, moved by blending | with many cars only | collisions and online sync must use the true position. Only if traffic shows up in figures |
| 7 | HUD needles: one canvas or `will-change: transform` on the few moving parts | less style work | more layers cost memory; measure |
| 8 | Physics inner loop: no `Vector2` per tick | small | the numbers must be bit-identical: run the handling lab |

## Must not change: hard limits

- **360 Hz and the order of operations in `step`.** `a+b+c` in another order gives another number, and drift feel and online replays depend on it. Proof: in the headless lab with a set `dt`, the same key script over 60 s gives the same final position to the last digit.
- Input is read once per frame, before physics.
- Online rates and message formats (multiplayer skill). Race results.
- AI pass bars in the racing-ai skill.

## Traps

- Throttling by "every third frame" is 20 Hz at 60 but 48 Hz at 144. Use time, not frame counts.
- All 20 Hz things on the same frame make a spike: give each its own offset.
- Work skipped while hidden must catch up without a jump when shown.
- Timers (`setInterval`) run beside the frame and can land in the middle of it: keep all in the loop.
- `performance.now()` is coarsened by browsers (~0.1 ms, from memory): add up 100 frames for small parts.

## How to measure

1. Marks per part (112), standing, 150 km/h alone, with 8 traffic cars, with auto drive, with one rival, two online.
2. Physics alone in the headless lab: 60 s of driving, ms per simulated second.
3. AI: longest single plan, not the mean.
4. Minimap and HUD: run with each hidden and not updated; compare in-loop time **and** the gap, since the browser paints outside the loop.
5. 60, 120 and 144 Hz screens, or the cap: per-frame logic must not grow with rate except physics, which stays near 360 a second.

## Build brief

(1) marks; (2) tunnels on the minimap and one span list; (3) options 1–4 (no change to play); (4) HUD if it shows; (5) AI staggering with its lab; (6) leave physics unless it takes over 1.5 ms on the slow laptop.

## Questions

1. Show tunnels on the minimap as solid ink? *Recommend yes; it was the intention.*
2. Minimap at 20 Hz with sliding, or simply 30 Hz? *Recommend 30 Hz first; simplest.*

## Sources and gaps

G. Fiedler, Fix Your Timestep; MDN Optimizing canvas, requestAnimationFrame; web.dev OffscreenCanvas, Slow Roads; the project's own skills. Not found: published costs of a canvas map like this. I did not run the labs.
