---
name: racing-ai
description: Review and improve the AI drivers of this touge racing game — mainly auto drive (src/driving/autodrive.js + autobrain.js: weaving through traffic, collision avoidance, drifting through clear corners, getting unstuck) and the race rival brain it forks (src/race/brain-a.js). Use for anything about the auto drive or AI driving badly: crashing into traffic, timid waiting or reversing, not overtaking, swerving into oncoming cars, spinning, not drifting, getting stuck, slow lap pace, or before and after ANY change to autobrain.js / autodrive.js / the traffic agents in world/traffic.js. Measures with a headless traffic lab (real car physics, scripted traffic that follows traffic.js's rules, fixed scenarios plus seeded random traffic) and keeps the owner's laws as pass/fail bars.
---

# Racing AI

The AI only ever presses pedals and turns the wheel of the same physics car the player
drives. Everything it does — weaving, braking, drifting — has to come out of planning
plus those inputs. Work on it like an AI engineer with a test track: **measure, find the
one cause, change the smallest thing, re-measure every scenario.**

Read `references/ai-map.md` (the code, the knobs, the baseline numbers) and, for the
techniques and sources, `references/research.md`.

## Design laws (the owner's; each is a lab bar that can fail)

| Law | How it's judged | Bar |
|---|---|---|
| Inputs only: no teleports while driving, no scripted yaw, no grip or speed cheats | code review | the brain returns `{throttle, brake, steer, handbrake}` and nothing else; no reset at all: when truly stuck (integrated stuck timer) it reverses out by itself |
| Line on the go: the line is re-planned live around the traffic, never a fixed racing line | code review | re-plan ≤ 0.1 s, from where the car actually is |
| Weave, don't wait: pass slower traffic when a gap exists instead of queuing, reversing and restarting | `suite()` | reverse 0 s in every scripted scenario; `held` only when the road is truly shut |
| Don't crash | `suite()` | 0 contacts in all scripted scenarios; random `medium` ≤ 3 and `high` ≤ 6 per 9 runs, and never more than before a change |
| Unstuck by itself | `blocked`, `wreck*` | reverses out (≤ 3.5 s or 7 m, stops for a car behind), nose turned so the tail swings toward its own lane; `unsticks` counted as `resets` |
| Turns round | `scripts/turn-lab.js` | facing the wrong way after a crash or spin, from every start: away again, 0 contacts, almost no barrier |
| Drives like the owner only when asked | `scripts/style-lab.js` `same`, `safe`, `known` | no style: input for input the plain auto drive; any style: 0 contacts scripted, random traffic no worse than plain |
| Adapt to the road | `driftSuite({grip})`, `suite({grip})` at 1, 0.76, 0.6 | slower and safer as grip falls: lost drifts, contacts and barrier s at low grip no worse than at grip 1 |
| Drift whenever it can: slides through clear corners, grip near traffic | `driftSuite()` (24 starts) | corners drifted, pts/run up; lost drifts (crash + spin) and barrier seconds down; never worse than before a change |
| Pace | `avgKmh` | no scenario slower than before a change without a safety reason |

## The loop

1. **Baseline.** Dev server (`preview_start racing`). Then, in `preview_eval` (each eval
   is limited to 30 s, so run the suite as a background job and poll):
   ```js
   for (let i = 0; i < 25 && !window.__dev?.course?.(); i++) await new Promise(r => setTimeout(r, 1000));
   const L = await import('/.claude/skills/racing-ai/scripts/traffic-lab.js?v=1'); // bump v after edits
   window.__job = { done: false };
   (async () => { try { window.__job.r = await L.suite(); } catch (e) { window.__job.err = String(e.stack || e); } window.__job.done = true; })();
   ```
   then `window.__job.done && L.table(window.__job.r)` in later evals. A full suite
   (9 scenarios × 3 starts × 3 seeds for the random ones, 60 s each) takes a few minutes.
   Keep the `table()` lines: they are the before.
2. **Find the cause** of a failure before touching anything:
   `L.run({ scenario, from, seed, trace: true })` logs every 0.1 s (gap choice, lead,
   speeds, agents). `dumpAt: t` snapshots the brain's corridor at t s. Name one
   mechanism, with the numbers: a gap planned that the car can't physically reach in
   time, an agent whose prediction was wrong (oncoming cars brake for us), a swing back
   onto the car being passed, pushed slides near traffic, the lead brake missing a slow
   closer, etc.
3. **Change the smallest thing** that removes the cause for every scenario. Prefer a knob
   in `TRAFFIC` / `PUSH` with an ablation (on/off over the suite) to new logic.
4. **Re-run the whole suite**, not just the failing scenario. Report before/after per
   scenario. A regression elsewhere must be resolved, not footnoted. Keep a knob only if
   the suite says so; write the ablation result in the knob's comment.
5. **Watch it** on screen too (pause → AUTO DRIVE in free roam): the lab's agents are
   scripted copies; the real traffic has more variety. With the pane hidden, the game
   runs at a few fps, so trust the lab for numbers.

## Where problems usually come from (complaint → look at)

| Complaint | Look at |
|---|---|
| Hits the car it is passing | the DP's `wSwitch` / `stepK` (swing back too early), `gapM` + `relK` (nose-to-tail window), `margin` / `grow` |
| Head-on with oncoming traffic | `oncM`, `wOnc`, oncoming block window; pushed slides near traffic (`calmM`: grip within it) |
| Drives into a wall, sits against one, backs out again and again | `scripts/batch/` kinds `walls`, `corner`, `busy`; `design/driving/174-into-the-wall.md` lists the twelve causes found |
| Queues behind slow traffic | gap cost too high (`wOnc`, `wNarrow`), blocker speed cap applied too far back |
| Reverses / stop-start loops | standstill handling (handbrake hold, not brake: the automatic box turns brake-at-0 into reverse), stuck timer |
| Spins on its own | `PUSH` (`aLat`, `slipOk`, `slide*`) too hot for the car; drift-push active near traffic |
| Never drifts | `slideClear` never true (someone always due beside us before the bend is over), the pilot's entry gate (`vCap` × 1.1, `lead`), handbrake tap too short (`hbMin`) |
| Drift into the inside wall | entry steering adding lock toward the bend on top of the handbrake (it rotates the travel too) |
| Drift runs wide / plows | too fast for the bend (`aD`, `aApp`, `kEntryThr`, `kBrake`), throttle not lifting on the line (`kLine`) |
| Snap back / pendulum after a drift | yaw damping cut while "past the angle" (exit's target ramps to 0: the cut must only apply while the angle grows), slide near steering lock (0.6 rad: keep `beta` ≲ 0.4) |
| Brakes for nothing | lead logic: `tMeet`/`gap` skip rule, lateral overlap width |

## Traps

- **Test every car, not the GT86** (`scripts/car-matrix.js`): the driver must know the car from `driver.limits()`, `can`, `rpmIn`, never from fixed figures.

- **Lab agents must follow traffic.js.** Traffic stops for the player when the player
  is in its lane ahead; oncoming cars brake. If traffic.js rules change, change the lab's
  agents too, or the numbers lie.
- **Random scenarios need seeds.** Compare the same seeds before and after, and look at
  sums over 9 runs; one run is noise.
- **Contacts are counted once per scrape** (1 s debounce), road-frame boxes 4.4 × 1.85 m.
- **Don't tune for one start position.** `froms` 0 / 3000 / 6000 cover the town, the
  mountain and the coast; corners differ.
- **A big blanket collision penalty makes the AI timid** (GT Sophy): fix the specific
  mechanism instead.
- **Drift numbers are chaotic.** The same knobs differ by ±6 lost drifts per 12 runs
  across page reloads; compare on 24 starts (`froms: [...Array(24)].map((_, i) => i * 700 + 350)`)
  within one page session, and trust a change only with a mechanism seen in a trace.
- **The lab road is fixed** (`LAB_ROAD` 7, its own world); `road: 'screen'` uses the
  on-screen one. Baselines are per road.
- **Reload the page after a lab run before judging the car on screen**: the lab's `winter` option changes the
  tyres of the whole game.
- **The lab pins grip** (`grip` option, default 1, via `setClimate`). The live weather moves
  grip from 1 down to 0.55 and changes every result: unpinned runs aren't comparable.
- **A plan re-anchors on the car after a slide**, so `latErr` stays small even when the
  car hits the wall: judge line-keeping by `lat` against the road width, not `latErr`.
- Shared with the race rival (`race/brain-a.js`): auto drive is a fork. A fix that
  belongs to both must be made in both, and race duels re-checked (`race/train.js`).
