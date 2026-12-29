---
name: upgrade-look
description: Research and rebuild the look of one existing thing in this low-poly, cel-shaded Japanese touge racer, from the largest surface (cliffs, slopes, asphalt) to the smallest prop (tunnel lights, shrines, signs, houses). Use whenever the user wants something in the world to look better, more real, more detailed or "not slop", says "next on the list", "do the next one", "upgrade the tunnels / bridges / trees / houses", or asks what is left to improve. Works through design/upgrade-list.md one item at a time.
---

# Upgrade the look of one thing

The method that made the waterfall (`design/zones/waterfall.md`, `src/world/waterfall.js`),
for anything in the world. For a whole new zone use `build-zone`; its rules on placement,
lifting and audits hold here too.

## Read these together, before starting any item

The design side and the zone side are used **in conjunction**, never one without the other:

| Side | Read | It decides |
|---|---|---|
| Zone | `build-zone/SKILL.md` + its `references/codebase-map.md`; the zone's sheet in `design/zones/`; `english-region` for anything in England | real sizes, placement, land, seasons, audits |
| Design | `design/ui/manga/README.md` (the game's drawn language), the design principles below, any design skill or guide the session offers | silhouette, values, colour, composition, what to leave out |

**Design principles for the world**
- **Few confident shapes.** Name the three planes that make the thing recognisable; get those right first.
- **One light.** Each form has a lit plane, a side plane and a shadow plane, clearly apart in value.
- **One dominant colour, one support, one small accent** per thing, taken from the photos.
- **Rest and detail.** Detail gathers at one or two places (a joint, an edge, a doorway); the rest stays calm.
- **The car is the hero.** Scenery stays lower in contrast and saturation than the car and the road's lines,
  and leads the eye along the road.
- **Far things are paler and simpler**: three to five depth layers.
- **It sits in a manga page**: black ink on the creases that matter, no texture where a facet can say it.

## The rules

1. **One item at a time.** Take the next open item in `design/upgrade-list.md` (or the one the
   user names), finish it, mark it, then go straight on to the next (the user's word, 2026-12-28).
   Where a sheet has an open question for the user, take the recommended choice and write it down.
2. **Low poly is the art direction, not a budget.** Every surface is flat facets with visible
   edges. Use as many as the form needs, and let their sizes vary: large calm planes broken by
   small ones at edges and joints. Never smooth-shade, never hide a crude shape under a texture.
   A test: in a still, can you see the facets, *and* tell what the thing is made of?
3. **Research is most of the work.** Dozens of photos of real ones, looked at, and written up.
   While one item is built, background researchers do step 2 for the items after it, one after another without stopping, and leave a sheet headed
   "RESEARCH, NOT BUILT YET" (asked for by the user, 2026-12-27 and 28). Start an item by reading its sheet, then send them on.
   If its research is still midway, take it over yourself from the researcher's notes and send the researcher on; don't wait.
4. **Look at it, don't reason about it.** Nothing is done until it has been seen in the game from
   where the player sees it, and every fault found there is fixed and looked at again.

## The steps

### 1. See what is there
Drive to it and look with `build-zone/scripts/look.js`: the driver's view on the approach, close up,
from the far side. Read the code that draws it. Write down what is wrong in plain words
("flat vertical strips", "spikes on the road's edge"), and what already works: keep that.

### 2. Study real ones
- `build-zone/scripts/fetch-refs.sh "Category:<place>" <name> <n> design/zones/refs/<item>`: at least
  five real places, 40 or more photos for a large surface, 15 or more for a small prop. Whole
  Commons categories of one place beat searches. One request at a time.
- `build-zone/scripts/contact-sheet.py` puts them on one page. Look at every sheet, then open the
  telling ones full size.
- Answer, in `design/zones/<item>.md`:
  - What does **every** real one do that ours doesn't? (This list is the brief.)
  - What are its real sizes in metres?
  - Where are the light, middle and dark values? Sample the colours.
  - What happens at each **joint**: its foot, its top, its ends, where it meets the next thing?
  - What kinds are there? Pick two to four that differ in silhouette, not just in colour.
  - How do prints, anime backgrounds and good low-poly games simplify it?

### 3. Build it
- **Large to small**: the big form first (silhouette, main planes), then the middle breaks, then
  small pieces only where the player passes close.
- **Structure before noise.** Real things break along a logic: rock along its joints and beds, wood
  along its grain, concrete at its pours. Random jitter on a grid always looks like a jittered grid.
- **Group and leave gaps.** Even spacing and equal sizes read as fake. Many small, some medium,
  one or two large; clumps with bare space between.
- **Colour follows form**: vary it by layer, column or part, never per facet at random.
- **Values first**: check that the light, middle and dark masses read in grey.
- **Joints are where slop shows.** Bury edges in what they touch, or build the piece that covers the
  joint (rubble at a foot, a cap on a wall, leaves over an edge).
- Same seed, same world: place by `hash(ch('name'), …)`. Take care not to change the order of `rand()`
  calls that other things depend on.
- Anything collidable, or that others stand on, keeps its line: a car stops at `limit(i, side)`.

### 4. Look, fault, fix, repeat
At least three rounds. Hunt for: floating or sunken pieces, slivers where two surfaces graze,
repeats you can count, straight lines nature wouldn't draw, a primitive you can still name
(cone, box, ball), noise that hides the form at speed, ink lines so dense they turn black.

### 5. Check
- Day, night, one other season; 1280×720 and 1920×1080; several places and another seed.
- The driver's view at speed: still frames 0.1 s apart must not shimmer.
- `hole-test.js` (build-zone) after changing any ground or rock surface: no ray may go in through it.
- `clash-audit.js` round it: no unintended clash, nothing inside the barrier line.
- Frame time and chunk build time before and after, on the same stretch (`optimize` skill). Give the
  numbers. A large surface may cost triangles; it may not cost smoothness.
- No new console errors; neighbouring zones look the same as before.

### 6. Close it
Write what was learned in the item's sheet, mark it in `design/upgrade-list.md`, put the time and
season locks back to `cycle`, and show the user before and after. Say what was not checked.
