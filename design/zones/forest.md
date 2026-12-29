# Forest track (林道)

**Identity:** a dirt forestry track through thick broadleaf wood; trunks at the edge, canopy overhead.

Refs: `refs/forest/` (forest roads in autumn and snow). Attribution in the .txt file.

- Surface: `dirt` (track.js) grip 0.68 of asphalt, rolling 0.015, drag 0.015: packed earth and grit. Wet scales it like asphalt.
- Transition: asphalt → dirt from 30 m to 120 m past each tunnel or bridge (`DIRT_IN`), grip and colour together; paint stops once it's mostly dirt.
- Edge: no guardrail; heaps of earth and turf (0.3-0.9 m, `dirt-track.md`) along each side are the barrier (`limit` = HALF + 0.4, its foot); the trees stand just behind its crest.
- Road shape: bends like the mountain road (not the regions' gentle ones), no lay-bys.
- No street lights, no power line. Palette: the track's surface is dirt.js, `dirt-track.md` (wheel tracks palest, not darkest).
