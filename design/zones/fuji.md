# Fuji, far mountains, offshore islands

Built 2026-12-28 (`src/world/backdrop.js` (new), sky.js). Researched 2026-12-28.

## Built
Far land takes its light and haze from the live sky, and fades into it in bad weather. Fuji: 44 gullied spokes, snow in uneven fingers whose line moves with the season (bare in summer, red at some summer and autumn dawns), a shoulder on its right, cloud across it or on its top on some days. Two continuous ranges in place of 28 cones. Islets with cliffs, flat pines, stacks and white collars. Size of Fuji kept.

**Identity:** one lone wide cone, straight near the top and flaring to nothing at the foot, its white cap ending in long ragged fingers, standing above lower overlapping ranges that are each a flat paler blue.
**Not this:** a steep tooth; an even zigzag collar of snow; full snow in August; a pale day-blue mountain against an orange sky; a row of separate cones; islands like limpets.

## References (refs/fuji/, details in credits.txt)
**About the photos.** Kept pictures are public domain or CC0. Many of the photos studied are on Geograph (CC BY-SA 2.0). Its robots
file turns away named crawlers; I found that only after the photos had been fetched. So no copy is kept
here, nothing more was fetched, and they are given as links to open by hand. Colours marked G were sampled from them.

| picture | take from it |
|---|---|
| fuji-oblique-may (space station, 28 May local time) | **the one to build from.** Side view: wide cone; late-spring snow only in fingers, long in the gullies, bare rock ridges between; lit side white-grey, far side flat deep blue; a banner of cloud off one side at the summit |
| fuji-april-hoei | full cap, edge in 30 or more thin spikes of very unequal length; **the snow reaches lower on some sides**; the bite of the 1707 crater on the south-east flank |
| fuji-april-shadow | spikes again; straight ridges from rim to foot; notched crater rim |
| fuji-december-cloud (14 December) | thin, streaky cap, half grey: early winter is not the whitest time |
| fuji-ranges-april | the ranges round it: long branching ridges, not cones |
| satta-peak (Hiroshige) | our road's own view: cone in **two flat tones**, no detail, a far range as one low line with a few peaks, cloud bars level across |
| red-fuji (Hokusai) | late summer or autumn: brick red, white only in thin streaks at the top, dark green foot, rows of small flat clouds behind |
| shower-below-summit | cloud banks lower than the summit |
| miho-small-fuji | small grey-white Fuji over a bay: it still commands the picture |
| skerries, https://www.geograph.org.uk/photo/5827733 | offshore rock: steep on one side, turf cap, stacks beside it, white water on the weather side |

**I have no open photograph of Fuji from the ground.** Thirty-six street photos round Yamanaka, Gotemba, Izu and Shonan were looked at: cloud, night or trees hid it in all of them. Shape below comes from the space photos, slope studies and prints.

## What every real one does that ours doesn't (the brief)
1. **Snow changes through the year.** Ours is the same in every season.
2. **The cap ends in fingers of very unequal length**, in gullies. Ours is an even zigzag, one tooth to each second spoke.
3. **It wears the hour's colour.** Ours is mixed 42 % with a fixed day-blue (`0xcfe4f2`), so it is pale blue at sunset and at night.
4. **One side lit, one in flat shade.** Ours is so hazed that the sides are close to equal (to confirm in the game).
5. **Slightly uneven**: the Hoei shoulder on one flank, a notched rim.
6. **Cloud lies across it**: a belt low down, a banner or cap at the top. Ours has a fixed mist cylinder at the foot.
7. **Far mountains are continuous ranges** in overlapping layers. Ours are 28 separate cones of 5 to 7 sides.
8. **Islands have a cliff, a flat dark crown, and white at the waterline.** Ours are one six-sided green cone.

## Real sizes
| thing | real | ours |
|---|---|---|
| height | 3776 m | 1650 m, set 7.4 km away |
| angle above the horizon | 7.1° at 30 km, 4.1° at 50 km, 2.4° at 80 km (worked out) | **12.6°, 145 px high; about 690 px wide at the base** |
| slope near the top | about 28–31° each side (summit angle 117–124°) | about 33° in the upper half |
| shape | upper part straight, lower part a logarithmic curve | straight plus cubic: close enough |
| first snow | about 2 October on average since 1894; 2024 the latest, on 6 or 7 November (sources differ by a day) | always |
| snow lies | about five months a year | always |
| Hoei crater | about halfway down the south-east flank | none |
| Matsushima | some 260 small pine islands | one cone in 3 chunks of 10 |

## Colours, light / middle / dark
| what | colour |
|---|---|
| spring snow, lit, close | `f0e7de / ece4d9 / e6dcd2` |
| snow seen through much air | `eee6e4 / b5bdc8 / 71778d` |
| bare upper rock | `91847c / 716c73 / 626671` |
| shaded flank through air | `4c6e9e / 073c8c / 002b83` |
| forest foot through air | `5f799c / 567299 / 4f6d93` |
| far ranges through air | `5e7796 / 4b6d92 / 41648e` |

These are taken from above, through the whole air: use the order (snow, then rock, then forest, all pulled to blue), not the exact blues.

## Kinds
**Fuji by season:** spring, deep cap to about half height with long fingers; summer, bare, brown-red to blue-grey, a few streaks at the rim at most; autumn, brick at the hours of low sun, a thin cap appearing late; winter, streaky at first, then a full cap.
**Ranges:** near (dark blue-green, spurs visible), middle (flat blue), far (paler, long level top).
**Islands:** pine-capped rock with a cliff; low wooded hump; bare stack or skerry group.

## From the driver's seat
Fuji holds more of the screen than anything but the road, and it is always there on the sea side: 3 tones and 12 to 16 good fingers are enough. Far mountains stand 4–11° high (45–125 px): the skyline is all that is read. An island at 600 m, 90 m wide, is about 97 px wide; its cliff must be 4 m high to be 4 px.

## Night, weather
Night: a flat shape a little **lighter or darker than the sky**, snow faintly blue. Cloudy: top cut off by the cloud base. Rain, fog, storm: gone. Today it disappears suddenly when view distance falls under 1400 m; it should fade into the sky colour first.

## Prints, animation, games
Every print makes Fuji two or three flat tones with one outline or none, and gives the detail to the near things. Far ranges are one flat tone each. Games: none looked at for this sheet.

## What the game draws today
`makeFuji` (22 spokes, 11 rings, 72 foot hills, mist cylinder), 28 cones, one island cone at a time, all mirrored. **Works:** lone mountain across the water, profile, mirror, low cost (about 900 triangles before its mirror). **Wrong:** points 1 to 8.

**Must not change:** bearing and place of Fuji, gap kept clear in the ranges, mirrors, no ink, `rand()` order (add a new random stream for new parts; do not take from the old one), same seed same world.

## Build brief, large to small
1. **Live haze.** Take haze and shade out of the baked colours: keep a clean vertex colour and a haze amount per vertex, and mix to the live horizon colour in the shader. One change serves Fuji, ranges and the English backdrop (108).
2. **Two sides.** Haze 0.42 down to about 0.3 on the lit side so light and shade part. At evening the lit snow may go pink-gold.
3. **Snow by season** as one uniform (snow line height), with a baked per-vertex finger value: compare the two, hard edge. No new shapes needed if each spoke pair has a gully line down it. Raise spokes from 22 to about 40.
4. **Hoei shoulder** and an uneven rim, small.
5. **Cloud:** replace the fixed cylinder by one belt of flat-bottomed cloud pieces in the live cloud colour (109), and a cap or banner on some days.
6. **Ranges:** two continuous strips with a skyline from summed noise, spurs folded forward; middle one in front of the far one, gap for Fuji kept. About 60 columns by 4 rows each.
7. **Islands:** three kinds above, taller cliff on the sea side, 6–14 flat pine crowns, one to three rocks, foam collar (106).

**Budget:** Fuji about 1,800 triangles, ranges 1,000, island 300 each; draws as today or fewer (ranges and Fuji can share one material).

## Risks
Mirrors must take the same live colours. A backdrop that changes colour with the hour must match the sky band behind it exactly at the foot, or the mountain floats. A smaller Fuji would lose a loved view.

## How to check
Same spot, four seasons by four hours, then cloud and fog. Look at the foot against the sky. Grey-scale test: near land, ranges, Fuji, sky must be four separate steps.

## Questions
1. Fuji is about three times as tall in the view as from 50 km. Keep it? *Recommend yes: prints enlarge it as well, and it is the game's landmark. Only soften the upper slope from 33° to about 31°.*
2. Bare Fuji in summer? *Recommend yes, with a few streaks, since many players may miss it without snow.*
3. Red Fuji at some summer and autumn dawns? *Recommend yes, rare.*

## Not found
Ground photos of Fuji and of Pacific islands under an open licence from a site that allows this. No days-visible-per-month figure was confirmed.

## Sources
NASA crew photographs, `eol.jsc.nasa.gov` (public domain; NASA's other image hosts refuse and were left); encyclopedia pages on Mount Fuji and Matsushima; an abstract giving the summit angle; Karátson and others 2010 on volcano profiles (abstract); Japan Meteorological Agency and weather news on first snow; museums as credited; `src/world/track.js`, `src/world/world.js`.
