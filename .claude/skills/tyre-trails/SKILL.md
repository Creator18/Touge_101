---
name: tyre-trails
description: The white spiky trail that streams off the tyres under acceleration in this three.js touge racer (src/effects/wake.js), and any effect laid along a car's path. Use for anything about the tyre trail, tire trail, wake, white trail, acceleration trail, spikes, spikiness, needles, speed trail, "it looks segmented", "make it continuous", "the spikes look flat", "they had height", trail width, length, colour, or how it reacts to speed and throttle; also before adding a new ribbon, slash or streak effect. Gives the owner's rules, how the trail is built, the mistakes already made, and a lab that freezes one frame and compares the old and new trail from fixed cameras.
---

# Tyre trails

**Switched off since 2026-12-26** at the owner's request (`TYRE_TRAILS = false` in index.html).
Don't turn it back on unasked; the notes below are for if it returns.

Three separate things come off a tyre. Settle which one is meant before touching anything:

| what the player sees | file | when |
|---|---|---|
| **white spiky trail** | `src/effects/wake.js` | on the throttle, tyre gripping |
| black marks on the road | `src/effects/skids.js` | tyre past its grip |
| white curved bursts | `src/effects/smokering.js` | tyre smoking (slide, brake) |

This skill is about the first. `layWake()` in index.html feeds it, for every car.

## What the owner asked for (all of it holds at once)

1. **Continuous.** One line per tyre: no gaps, no separate dashes, no rim across it.
2. **Spiky**, and the spikes grow with acceleration (here: speed × throttle).
3. **Height.** The spikes stand up off the road. Flat zigzag edges are not spikes.
4. **Falls off.** Spikes are largest at the tyre and shrink steadily to nothing at the tail,
   never big and small by turns.
5. **Not a strip.** Thin, about half a second long, never a white band down the road.
6. Crisp cel: solid fills and ink. No fades, no glow, no dust.

Fixing one by breaking another is how this went wrong twice. Check all six every time.

## How it is built

- **Line**: a joined ribbon through the tyre's own past positions. It carries continuity, so
  the spikes never have to. Loose ends come to a point.
- **Spikes**: solid needles rooted on the line. Each has a nose, two feet, a raised ridge and
  a lifted tip: four faces, one side lit, the other in shade.
- **Ink, then fill**: one mesh draws every outline, a second draws every fill on top. Overlaps
  become one shape instead of a stack of outlined pieces. The fill writes depth.
- **Fall-off**: every spike starts full size and shrinks with age, so size depends only on
  distance behind the tyre. They alternate sides, not sizes; `jitter` stays slight.
- **`hold`** bridges a flicker of throttle or grip, so the line isn't chopped up.

All the numbers are in `TRAIL` at the top of wake.js, in metres, seconds and degrees.

| to change | use |
|---|---|
| taller | `rake` (tip height = len × sin rake), then `ridge` |
| spikier / calmer | `len`, `splay`; `gap` for how many |
| heavier line | `width` (above ~0.12 it starts to read as a strip) |
| longer trail | `life`; keep `points` and `spikes` enough for top speed |

## Traps (each one happened)

- **Spikes alone** never join up: at any spacing they read as dashes.
- **Merging the outlines made the spikes flat.** Their own ink had been giving them depth. If
  the ink is shared, depth must come from the lit and shaded sides.
- **A tilted flat triangle vanishes** edge-on from the side, and looks flat from above.
- **Blunt roots** look like a row of saw blades from the side. Hence the nose.
- **Mixing big and small spikes** for "rhythm" broke the fall-off; the owner rejected it.
- **Judging from one camera.** From behind, flat and tall look nearly the same.

## The loop

1. Drive, load `scripts/trail-lab.js`, and lay the committed version beside the new one:
   `git show HEAD:src/effects/wake.js > <a .txt file the page can fetch>`; delete it after.
2. `lab.run()`, then screenshot `game`, `behind`, `side`, `quarter`. If a wall or bank is in
   the way of `side`, run again further on. `lab.info()` gives the tip height.
3. Look at: a straight at full throttle, a bend (`lab.run(1.5, 'KeyA')`), part throttle, and
   coming out of a slide. Then the player's own camera, last: that one decides.
4. No new console errors; `lab.cost()` well under 1 ms.
5. Show the owner the picture and say in plain words what changed.

Editing any .js reloads the page: wait for the drive to come back before testing.
`references/references.md` has the outside sources and what each was good for.

The ring smoke and the drift afterimage were rebuilt on 2026-12-28 (puffs, dust, per-tyre amounts; stencil-inked
ghosts) and put back the same day: the owner likes the first ones better. Don't rework either unasked.
`scripts/cv.js` lets the AI drive with the driving camera on and holds a picture in a slide.
