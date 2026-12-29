# Tunnel lights: lamps, cones, pools (upgrade item 32)

Built 2026-12-28 (`src/world/tunnel.js`; the real lights: `lightLamps` in world.js takes them from `tunnels.lights(j)`). Researched 2026-12-28.

## Built
- Small trays on the curve at 4.75 m; one deep orange for lens, wash and real light. The round blobs and cones are gone: one additive **wash** over
  walls and road, stronger under each lamp and near the mouths, fading out where the day comes in.
- Kinds: pairs, staggered (forest), white LED (half of the tunnels at towns and ports). England: one row down the middle, gold.
- **Lesson:** the wash at 0.34 burnt the pale panels to yellow; 0.17 is right.
- **Not built:** a flickering lamp (about one in sixteen is simply dead).

Below is the research as it was written before building.

**Identity:** two strings of small orange lights high on the curve, running together at the far end; crowded and brighter at the mouths;
everything under them orange, everything above them nearly black.
**Not this:** big cream light boxes on the side walls, each with a fuzzy ball of light on the panel below it.

## References (kept: `refs/tunnel-lights/`)
| picture | what to take from it |
|---|---|
| Kanaihara, before and after (Shiga; words only) | **the one to build from.** Lamps at about "ten and two o'clock", bright small squares in dark housings, unlit ones between; the light on the walls is an even wash, not spots. Same view in white LED: greyer, only one side lit |
| `luminaire` | a flat tray, front sloping down, rusty rim, glass front, two brackets, cable from above; lamps in a row, one of three lit |
| `sodium-wet` | a dozen or more lights as two dotted lines; the far mouth a white disc; road gold where wet |
| `refs/tunnel-fans/pair` | lamps on a continuous ledge with the cable tray |
| Daizokyoji-yama (Yamanashi; words only) | the lay-by inside is lit **white** while the rest is orange; vault black above |
| Manriki-Yahata (Yamanashi; words only) | new LED tunnel: small white lamps far apart on one side |
| `refs/lattice/port-13` | seen from outside by day: two rows of dots |
| `refs/gutter/kerb-tunnel` | short tunnel glowing orange in daylight |

## What real ones do and ours doesn't (the brief)
1. **They hang on the curve, above headroom**: 4 to 5 m up or more, tilted down. Ours sit upright on the wall at 3.7 m.
2. **The lens is small** and by far the brightest thing; the housing is a grey tray seen as a dark edge.
3. **Light falls as a wash**, a band on the panels and a band on the road, slightly stronger under each lamp. No round spots.
4. **Entrance lighting is a lot more light**, tailing off inward. Ours adds lamps for 30 m but no more light on road or wall.
5. **Some are off or tired**: one dead, one whiter, one flickering at most.
6. **The colour is one deep orange.** Our lenses are cream (`#ffd890`), our pools `#ff9a3c`: they belong to two different lamps.

## Sizes and rules
| thing | real | source |
|---|---|---|
| height | 4 to 5 m or more | Nagano 6-5, MLIT |
| layouts | facing pairs, staggered, centre line, one side. Pairs: busy, bright tunnels; staggered: quiet ones | same |
| example | 4.8 m high, 21.6 m apart, staggered (LED, Tokushima) | search summary only, page not opened |
| flicker | worst at 5 to 18 a second; none below 2.5. Not an issue in tunnels under 30 s | Nagano 6-5 |
| spacings to avoid at 60 / 80 / 100 km/h | 0.9-3.3 / 1.2-4.4 / 1.5-5.6 m | same |
| entrance zone at 60 km/h | 25 m at 58 cd/m2, down to 35 over 65 m, down to 2.3 over 130 m | same |
| artificial light starts | about 10 m in from the mouth | same |
| needed from | 50 m of tunnel | same |
| housing | about 0.6 to 0.8 long, 0.35 to 0.4 high, 0.2 deep | by eye |

So ours, 10 m apart, gives 2.5 a second at 90 km/h and 5 at 180: **right at the edge, keep 10 m.** With 70 to 148 m tunnels the whole
length is entrance zone: bright at both ends, a little dimmer in the middle.

## Colours (sampled)
Lens centre `#f4fffa` (burnt out), edge `#ffee6e`, halo `#f9b300`; lit panels `#eaae40` or `#c96c04`; lit lining in Reigate `#e1b300`.
High pressure sodium is golden orange. **To start from:** lens `#ffc04a` with a near white core, pools and point lights `#ff9a3c`, cones very faint.
White LED kind: lens `#f4f6f2`, wash `#dfe3df`.

## Kinds
1. **Orange pairs** (default). 2. **Orange staggered**: every second lamp left out, for quiet forest tunnels. 3. **White LED**, small and one-sided, for new
tunnels by the city. Real Japan is moving from the first to the last (the ministry now makes LED the standard choice: search summary); orange is the touge mood.

## Driver's view
Lens 0.32 m high is 5 px at 40 m, then a dot: two dotted lines make the perspective. The lamp overhead leaves the picture about 5 m before it. The
road's gold sheen and the car's own changing light do more for speed than any cone. Light passing over the car: keep.

## Weather and night
Same day and night. Rain: gold streaks on the wet strip inside each mouth. From outside at night the mouth glows; by day the first 10 m are lit by
sky, bluish, then orange takes over: that edge is a beautiful thing and costs nothing (vertex colour).

## Today (world.js: `lamp`, `beamGeometry`, `poolGeometry`, `lampConeMat`, `poolMat`, `lightLamps`)
- Box 0.2 x 0.44 x 1.6 m at 3.68; lens quad; a cone, a road pool and a wall pool for each main lamp; six moving point lights (`k: 9`, reach 22 m).
- **Works:** handing over the point lights without pops; pools show the rhythm; the car is lit as it passes.
- **Wrong:** height, size, cream lens, round wall blobs (clear in the old screenshots), extra mouth lamps light nothing.
- The comment there says "sodium", so the intent is already orange.

## Must not change
`lightLamps` takes lamps at `(j - tunnel.a) % 5 === 2`: keep that rhythm, or change both together. `k = 0.75 + rand() * 0.35` is a chunk
`rand()` draw per lamp: keep drawing it. Six lights, no more. Season colours do not touch these materials.

## Build brief
1. Lamp: tray of 5 or 6 facets tilted about 40 degrees, on the arch at 4.7 to 5 m, 0.75 long, lens facing down and in.
2. One deep orange for lens, wash, point light; lens core paler.
3. Replace wall blobs by a **wash strip**: a band along the panels whose vertices are brighter under each lamp. Same on the road, wide and long.
4. Cones: nearly nothing, or only near the camera in rain or mist.
5. Mouth lamps between the main ones, and the wash there 1.5 times as strong, first 10 m cool daylight.
6. One dead lamp in about 15. Move `lampAt` height (3.3) and side to match.

## Risks
Additive strips stack and burn to white near the mouths; a wash strip needs `polygonOffset` like `poolMat` has; bloom or outline on lenses (keep
`outlineParameters` off); drawing order of additive layers through smoke. Tone of the car's paint under pure orange: check a blue car.

## Questions for the user
All orange, or a few white LED tunnels near the city? One flickering lamp somewhere: charming or annoying?

## Not found
A lamp maker's drawing for sodium types; the share of orange tunnels left; anything on how games or anime draw it.
Sources: [Nagano 6-5](https://www.pref.nagano.lg.jp/gijukan/infra/kensetsu/gijutsu/documents/6-5fuzoku.pdf);
[MLIT lighting](https://www1.mlit.go.jp/common/001087359.pdf); [MLIT inspection manual](https://www.mlit.go.jp/road/sisaku/yobohozen/tenken/yobo7_20.pdf);
[Shiga](https://www.pref.shiga.lg.jp/ha35/35327.html); [Yamanashi](https://www.pref.yamanashi.jp/kanjo/daizou.html).
