# Where to go on from (31 December 2026)

## Now (31 December 2026)

Pushed: everything up to and including R0b.

In the last push: **R0**, any number of countries (world/r0-countries.md), the Riviera's skyline (zones/riviera-skyline.md), and snow that no longer lies in a grid on flat ground.

In it too: **R1**, the red-rock corniche (zones/red-corniche.md).

And **R0b**, the Riviera's sea front (zones/sea-front.md).

Not pushed yet: **R2**, the perched village (zones/perched-village.md), **R3**, the red gorge (zones/red-gorge.md), **R4**, the forest pass (zones/forest-pass.md), **R5**, the high pass
(zones/high-pass.md), and **the Riviera opened** (world/r0-countries.md): every road now runs Japan, England, Riviera, so zones past the first Japanese stretch have moved.

**174 is half done (paused 31 December 2026, nothing committed).** Causes and fixes so far: driving/174-into-the-wall.md (results and "As built" still to write).
- Measured: 240 fresh drives each way, old -> new: knocks 56 -> 23, nose first 23 -> 6, hard 14 -> 3, same distance. Race rival (brain-a.js has the same fixes), 60 duels: nose first 49 -> 23, same distance.
  Traffic suite as before. Drift suite: 124 km/h as before, about 70 % of bends drifted against 76-79 % before (giving a slide up when far too fast, `quit` 3, costs that).
- Since that run, and NOT yet checked on fresh drives: `edgeAt` in world.js (English crossroads gave an edge up to 18 m on the wrong side, so the turn-round sat still); the last look follows the
  road properly inside a tight bend; `kinkV` 0.1, `both` 1, `onLine` 1 (autobrain.js and brain-a.js); `over` 1 (driftpilot.js: a slide that never came ends when its bend does).
- In the middle of: does `onLine` 1 help (and `kinkV` 0.1 or 0.25)? Test corner: seed 1, m 49890-49910, an English crossroads, R 10 m straight after a left bend, all cars 8-15 km/h too fast.
  24 runs each: onLine 0 sum 38, 1 sum 54 (noise); grip only 107 -> 78. Drift suite: 7+6 slides lost with it, 3+4 without. The 96-run test was stopped before it ended. No clear gain = set it to 0.
- Then: backing up over and over between two wrecks (`mix(3236)`, rnd 3: 80 times, car 31 degrees across the road at lat -0.6, wrecks 4 m behind and 2 m ahead); race duels again; bend-lab, car-matrix,
  a drive with a style; a last fresh batch; a live look with frame times; finish the write-up, ai-map.md, the racing-ai skill, tick 174.

After that, as it was: **174** (auto drive sometimes drives straight into a wall: upgrade-list.md, not a priority), then Greece from G0. To see a closed country: `window.__countries = ['riviera', 'japan']` in the console, then `__dev.buildRoad(3)`.

Pushed on 30 December 2026 (14298b7); the upgrade passes of the gorge (E2), the mill valley (E3) and the sunken lane (E4), and design/world/boats-wanted.md came after it, uncommitted. In that push: solid cars, RX-7 stance, car shadow, the cove's houses, the market town (E6),
the suspension, the shared water (water.js), the anime colours, the lakeside (E7), the gear stick's new shaft.

How often each English zone comes up (E8) is done too: **all English zones have moved** on every road; find them with `find-zone.js`.

Nine new cars are in (design/cars/new-cars.md), and the chalk downs' upgrade pass (E1) is done.

Next, in order: E1–E4 done (159, auto drive in every car, is done: design/driving/159-auto-drive-every-car.md), 171, 160 and 161 done, 170 and 162 done, 172 done, 165–169 done, R0, R0b, R1 to R5 done and the Riviera open, then **174** and Greece (design/zone-list.md).
