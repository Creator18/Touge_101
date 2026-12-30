# Water, everywhere (src/world/surf.js; waterfalls: waterfall.js)

From the user's brief for cel-shaded water attacks (2026-12-27), its shared look and its breaking wave; asked for on all
the water in the world.

**The look:** opaque, in hard bands: deep, shallow, light, then flat white foam with a hard edge. The pattern always
travels the way the water does. No soft gradients, no soft foam, no glass.
**Ours differs from the brief on purpose:** blues nearer the sea's own (0x3f7fae) than its deep navy, so the water stays
quieter than the car; bloom and tone mapping stay the game's; waves live 13 s, one arriving every 4.3 s, not 3 s; about
2 m high; noise is linear over a lattice of triangles, so its edges are straight facets, to match the low-poly land.

| water | what it does |
|---|---|
| breakers | solid, 15 points round the profile: rise, lean, throw the lip and tuck it under, peel along, break into foam. Water falls down the face; an inked line under the lip; spray off it |
| shallows | light to shallow blue with straight-cut edges; scraps of old foam drifting in |
| swash | runs up the sand with a foam edge, draws back; the wet sand dries from its edges inward |
| sea | slow chop drifting in, a few whitecaps; plain beyond 600 m, where the reflections take over |
| lap | light water and foam along quays, sea walls, rocks, causeways, the English shore |
| rivers | the estuaries and the ravine streams: foam at the banks, white water where steep |
| waterfall | same shape as before, with the new bands |

`surf.tick(time)` drives all but the waterfall. Not done: foam round boats, piers and islands.

Rivers since item 11: a quiet pool shows broad soft patches and hardly any foam; white and dark-inked water only where
`steep` (aR.w) passes about 0.25, at the falls and just under them.

## One core (2026-12-29)

The owner: all water in the world should be more or less one shader, each with its own tweaks. `src/world/water.js` is that core: the
palette, the straight-edged noise and `water(n, a, b, foam, stain, how)`, which lays the bands deep → shallow → light → foam with an inked
line under the white. Everything wet starts from it and adds only what is its own:

| water | its own |
|---|---|
| sea | the sky in it in steps, wind bands, white horses, the sun's road; the core's bands inside about 600 m |
| breakers, shallows, swash, lap | the shape of the wave; milk off chalk cliffs |
| rivers, bridge piers | the current; white where steep |
| canal | a dark peat stain, the far bank upside down |
| cove harbour | a green stain, nearly still |
| lake | a slate stain, the far shore's mirror where no wind lies, a thin lap of foam at the stones |
| waterfalls | streaks from their own texture, in the core's colours |
| flooded paddies | thin over mud: 30% of the bands under the sky's mirror |

Colours put in after three's `fog_fragment` place are screen colours (sRGB), those before it are linear: `pow(c, 0.4545)` to carry a band over.
