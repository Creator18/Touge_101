# 175. Light from its sources

The owner's words: the glowing source, the volumetric light, and the place where the light joins the car must each look correct; cars and streets.

## What was wrong
- Beams were hard grey wedges from a tiny circle inside the lamp, lying across the car's own bumper. Your own car had none.
- Headlamp glass was flat white paper with ink lines; tail lamps went pink under braking and hardly glowed.
- Street pools and cones were soft blobs; no dazzle at any lamp, so a row of them was nothing 100 m off.
- Your own windows mirrored a daytime sky at night and blazed white.

## What real lamps and drawn ones do
- A beam shows only by what is in the air: nearly nothing on a clear night, all of it in rain and fog (en.wikipedia.org/wiki/Light_beam).
- A dipped beam has a flat, sharp top. In fog, seen head on: two hot discs, a low wide glow, light spreading to the sides under that top (refs/lamps/fn-2).
- A street lamp in mist: a hot disc, then a broad dim cone; the dazzle swells with the damp (fn-8 … fn-12).
- Tail lamps: saturated red with paler strips inside, never pink (rear-5, rear-6, rear-8).
- Cel films: a white-hot core with an edge, the lamp's colour round it, then a soft pass; the colour goes outward from the hottest part (animationobsessive.substack.com/p/dangerous-light; cgworld.jp/regular/202110-pga-010.html: dazzle is strongest in rain, and differs lamp by lamp).
- Photos: `design/world/refs/lamps/` (titles in the .txt files).

## As built (1 Jan 2027)
- `src/effects/lamps.js`, shared by all: `lensGeometry`/`lensMaterial` (the lamp's own glass, lit: white heart, its colour, a rim), `glare`/`glareCards`/`cardMaterial` (the dazzle: a hot part with an edge, soft outside, a glint when looked straight into from some way off, never smaller than a few pixels), `beam` (starts as the glass itself, as wide, high and swept back as it is; flat top; thins out and flattens into steps of tone; ends at the road), `AIR` (how much is in the air, from the weather).
- `cars.js` measures each headlamp's glass (`lampShape`: width, height, slant). `headlights.js` hangs glass, dazzle, beam and the real spotlights on the **sprung body**, so they lean and dive with it. Old cars burn warm, new ones white (`OLD`). The spotlights sit 14 cm ahead of the nose, or they would light the car's own paint.
- Tail lamps: running is red without a white heart, braking has one. Names kept: `tail-lens…` (afterimage.js reads it), `tail-halo`. Everything of a lamp has `userData.light` (left out of aero and the afterimages).
- Streets: `glares` in world.js for street, freeway, fork, crossroad and sea-front lamps; `D.flare(u, v, w, size, colour)` in the shared kit (harbour.js) for every lantern of England, the Riviera, the harbours and the refinery; `lamps.flares` in tunnels. Pools lie in three tones and bend with the road (a flat one left a hole where the road is crowned); warm lamps throw warm pools.
- Far stand-in cars use the same dazzle. Window glass mirrors the sky only by day.

## Checked
- All 43 cars, front and rear; six cars in clear night, rain and fog, from the side, chase, oncoming and close; day with and without brakes.
- Town, city, freeway, boulevard, sea front, market, hill village, village, tunnel, refinery, container port at night.
- Cost at 1088×612: 0–0.1 ms from the chase camera, 0.1–0.5 ms looking into the beams; about 60 more draws at night. The number of real lights is unchanged.

## Not looked at
- Split screen, online and race cars after dark (same code path), and the fishing harbour's and Greek shrines' dazzle up close.
- A beam is not cut by a car standing in it.

Tool: `.claude/skills/build-zone/scripts/lamp-sheet.js` (`ready(ids)`, then `Q.sheet`).
