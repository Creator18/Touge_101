# Tunnel lining: vault, wall panels, walkway kerb, gutter covers (upgrade item 31)

Built 2026-12-28 (`src/world/tunnel.js`, `lining`). Researched 2026-12-28.

## Built
- Pours of 10 m with a dark joint that is part of the mesh, panels to 2.5 m, grime with an uneven top edge, kerb, lids, two cables a side, stains and
  lime at one joint in three, greener toward the mouths. Kinds: `panel` (some with a blue stripe), `bare` (forest), `stone`; England is brown stone.
- Its material (`boreMat`) takes no snow or rain.
- **Kept:** the kerb's 0.35 m width, since the barrier is the wall.

Below is the research as it was written before building.

**Identity:** one smooth grey arch marked by a dark ring every ten metres or so, a pale band of panels along each wall up to about
2.5 m, a low grey kerb at its foot, and dirt that gathers along every edge.
**Not this:** a clean cream corridor with a lid. Ours has the parts in the right order; it lacks the curve, the joints and the dirt.

## References
About 45 interior pictures looked at, two dozen from the ministry's inspection manual. Kept: `refs/tunnel-lining/`, `refs/tunnel-lights/`.

| picture | what to take from it |
|---|---|
| Kanaihara tunnel, R303 (Shiga prefecture; words only) | **the one to build from**, same view under orange and under white light: true arch, thin dark ring joints, pale wall band with a blue stripe low down, high kerb, black cable runs along both sides of the crown |
| `tunnel-lining/streaks` | black and white runs from the joint where arch meets wall, down to the floor; ring joints as dark lines; a puddle at the foot |
| `tunnel-lining/panels-kerb` | tall panels with a black gap between, a dark dirty line under them, kerb with a worn round edge, its top in slabs with moss and grit in the joints |
| `tunnel-lining/panels-frame` | older panels in two rows, rust along the rail between |
| `tunnel-lining/seep` | one level crack, three black tongues of damp under it, all different widths |
| `tunnel-lights/sodium-wet` | bare lining, no panels: dark damp columns, grit heaped on the walkway, wet strip on the road |
| Manriki-Yahata tunnel, Yamanashi (words only) | new: white tiles about 2.5 m high, thin dark lines ring by ring over the grey vault and down through the tiles, kerb in plain blocks, concrete road |
| Daizokyoji-yama tunnel, Yamanashi (words only) | orange: the panel band is the brightest surface, the vault nearly black above the lamps |

## What every real one does and ours doesn't (the brief)
1. **It is round.** The wall curves from about knee to waist height up. Ours is upright to 4.1 m, then five flat planes.
2. **Ring joints are dark lines**, thin, all the way round, a pour apart, and dirtiest. Ours are 3.5 cm steps every 10 m: right spacing,
   but only the ink pass draws them.
3. **The panel band is made of panels**: upright gaps, a rail at the top edge, now and then one dull, patched or missing.
4. **Dirt has a place**: a dark fringe over the kerb, fading out by about 1 m; soot on the crown; runs only at joints and cracks.
5. **Cables run along it**: one or two black lines each side near the lamps. They pull the eye down the tunnel.
6. **The vault above the lamps is dark.** The light goes down.
7. **Kerb and walkway are heavy**: a real step with a lit top edge and black joints across it.
8. **Near the mouths it is different**: daylight, wetter, greener, leaves blown in for the first 10 to 15 m (the last from memory).

## Sizes
| thing | real | source |
|---|---|---|
| panels, top edge | 2.5 m over the road (ours 2.9) | MLIT Hokuriku 10-9 |
| walkway | 0.75 wide, 0.25 high (ours 0.35 and 0.17) | same, table 10.6 |
| raised walkway in big tunnels | 0.75 wide, 0.90 high | same |
| headroom for cars | 4.5 m (4.8 on freight routes); fans, lamps and signs must stay above it | same |
| brightness of wall against road | panels: about equal, up to 1.5; bare concrete at least 0.6 | Nagano 6-5 |
| pour (ring) length | about 10 m; shorter exists | from memory; photos agree by eye |
| panel | about 1 m wide and the full height; or two or more rows, with level joints as well (Yamanashi) | by eye |

An arch for our size, from the "half circle on top" rule: centre 1.4 m up, radius 5.45. That gives half-widths 5.45 up to 1.4 m high, 5.34 at 2.5,
4.73 at 4.1, 4.09 at 5, 2.92 at 6, crown 6.85. The present crown is 6.8, so fans still fit.

## Colours (light / middle / dark, sampled)
| surface | under orange | under white |
|---|---|---|
| panels | `#d27300` `#c96c04` `#bf6200`; `#f0b64b` `#eaae40` `#dca13b` | `#eeeaeb` `#e5dfe1` `#d9cacd`; `#949492` `#898987` `#7f807b` |
| vault | `#261003` `#1a0d05` `#130804` above lamps; `#76442d` `#663526` `#4d2929` | `#d0cfca` `#b6b5b0` `#95928b`; `#9fa28f` `#828574` `#636357` |
| road | `#d57500` `#cb6c00` `#ad5400` | `#918f90` `#858587` `#747579` |
| runs, damp | | `#767060` `#343631` `#27291e` |
| kerb | | `#817b87` `#7d737c` `#564f56` |

**Relation to keep:** panel : road : vault about 1 : 0.8 : 0.4. Orange light leaves two hues only, orange and near black: paint surfaces
grey and let the light colour them. The game's `0xd2cbb5` panels, `0x5a5752` vault and `0x878174` grime band already sit close to this.

## Joints
| where | what happens |
|---|---|
| road to kerb | asphalt, a strip of flush gutter lids or a slot, then the kerb's upright face |
| kerb top to panels | usually a strip of bare, dirty concrete 0.3 to 0.5 m high (by eye), panels set over it with a dark edge: our grimy skirt is right. In one picture the panels stand straight on the walkway, black dirt along the line |
| panels to vault | a rail, 5 cm proud, dark line of dirt over it |
| ring to ring | dark line, sometimes a sheet metal gutter strapped across (one such band shows in the Kanaihara picture) |
| panels at a cabinet | panels stop, the box sits in a frame of bare concrete |
| at the mouth | the kerb ramps down and out, the panels stop 1 to 3 m inside |

## Kinds
Change with the age of the tunnel, `hash(ch('lining'), tun)`:
1. **Panelled** (most): cream or pale grey, optional thin blue stripe at about 1 m.
2. **Bare**: no panels, ribs of damp, more dirt. For forest and village tunnels.
3. **Tiled**: small pale tiles: draw as plain panels with a slightly cooler white. Only colour, so lowest priority.
4. **Brick or stone** for the old portal kind: same arch, courses hinted by three or four tones. Also the base for England.

## What the driver sees
- Tunnels last 70 to 148 m (code): 3 to 6 s at 90 km/h. The view is a tube shrinking to a point: **lines along it and rings across it are
  everything**, and the curve only shows through them.
- The camera at 2.2 m sees the kerb's top and the lower wall at a grazing angle: panel gaps 2 cm wide are 1.3 px at 10 m. Draw gaps 4 to 5 cm
  wide, and let them end by about 30 m, or have only every third one.
- A step of 3.5 cm is 2 px at 10 m. Ring joints need a drawn dark band of 6 to 10 cm to hold.
- Rings 10 m apart at 90 km/h pass 2.5 times a second: a beat, not a flicker.

## Wear, wet, snow, night
Damp columns and white lime at one joint in three; a puddle strip under the worst. The road is dry inside (`roadIn`), wet tracks carried in for
10 to 20 m in rain or snow. Snow: none inside; in hard cold, icicles and ice at leaks (inspection manual). Night and day look the same
except near the mouths.

## How others simplify it
Nothing usable found on anime or games. My judgement: two tones for the vault (each ring one of them), one for the panels, one dark fringe.

## What the game draws today (world.js, "Tunnels that begin in this chunk, whole")
- `inner`, `vault`, `dado`, `POUR`, `ringD`, `joint`; per 2 m sample some 30 quads (read off the loops, not counted exactly); colours through `tone()`.
- **Works, keep:** order of parts, 10 m pours with alternate tone, light panels against a dark vault, dry road, delineators on the kerb.
- **Wrong:** boxy profile; panels one endless sheet; clean everywhere but one band; no cables; gutter lids a flat strip with no joints.
- England's tunnels use this same lining (see `gritstone-portal.md`).

## Must not change
- `TUNNEL_W` 5.45 is where a car stops, at road level. The curve may start only above the tallest car (about 1.4 m): the figures above do.
- The kerb already reaches 0.35 m inside that line. A true 0.75 m walkway would stand in the car's way by 0.75 m, so **keep 0.35** unless the
  line moves (not proposed). How far a car's side goes into it today was not checked.
- `rand()` draws in the chunk; new choices by hash. `lightLamps` and `tunnelDepth` count samples: leave them.

## Build brief, large to small
1. One function `boreAt(k)` with 11 to 13 points for the arch, used by portal, lining, lamps and fans.
2. Rings: 5 samples each, alternate tone, a dark joint 8 cm wide **as part of the mesh**, not on top.
3. Wall band to 2.5 m: panels grouped per ring (say 5 of 2 m), gaps on near ones only, top rail, fringe of grime with an uneven top edge.
4. Kerb: rounded by one chamfer facet, top lighter, joints every 2 m; flush lids as in `gutter.js`.
5. Two cable lines each side, at about 4.6 and 5.2 m, 6 cm thick, one box in a while.
6. Runs, seeps and one patched panel: 2 to 4 places a tunnel, grouped, never evenly.
7. First 12 m at each mouth: greener, wetter, leaves at the kerb.
Budget: 6000 to 9000 triangles a tunnel; today is roughly 5000 (estimate from the loops, not measured).

## Risks
- Shimmer from thin upright lines at grazing angles: test at 0.1 s steps, and moving sideways too.
- Ink: each step draws a line. Eleven arch points times rings can fill the far end with black. Keep the far end flat in tone and depth.
- Point lights (six) light by vertex-flat facets: big planes jump in brightness as a light passes. Look at it before settling facet size.
- Tall traffic near the wall: at 4.1 m up the wall is now 0.7 m closer. Lorries in lane should clear it; check.

## Questions for the user
1. The blue stripe (seen in one tunnel): a nice local touch, or too much?
2. How dirty? Suggested: mostly calm, with two or three bad places a tunnel.

## Not found
Panel sizes in writing; ring length in writing; a wide photo of a short pass tunnel's inside.
Sources: [MLIT inspection manual, 2024](https://www.mlit.go.jp/road/sisaku/yobohozen/tenken/yobo7_20.pdf);
[Hokuriku ch. 10](https://www.hrr.mlit.go.jp/gijyutu/kaitei/sekkei_r/02Split/10.pdf);
[Nagano 6-5](https://www.pref.nagano.lg.jp/gijukan/infra/kensetsu/gijutsu/documents/6-5fuzoku.pdf);
[Shiga](https://www.pref.shiga.lg.jp/ha35/35327.html);
Yamanashi [1](https://www.pref.yamanashi.jp/kanjo/daizou.html), [2](https://www.pref.yamanashi.jp/kanjo/kanri/manriki.html).
