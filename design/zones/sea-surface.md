# Sea surface

Built 2026-12-28 (`src/world/surf.js` (sea), sky.js SKY, climate.js). Researched 2026-12-28. Read with `water.md` (breakers, shallows, lap: built, and not touched here).

## Built
Takes the sky's colour in hard steps, a dark line at the horizon, level wind bands past 260 m, white horses by wind (none in a calm, rows in a storm), grey under rain, and a road of light in dashes under sun and moon. Drawn after the land, so it is only worked out where it shows; mirrors are laid over it see-through. Seen on seeds 9, 7, 5 at all hours, in cloud, rain and storm. Driver's view 5.9 ms against 5.8.

**Identity:** a flat blue plane that takes its colour from the sky, darkest in a hard line at the horizon, broken by long level bands of wind, with one bright road of light under the sun.
**Not this:** one even blue to the horizon; the same sea in calm and storm; whitecaps on a still day; round soft sparkles; a mirror; waves drawn far out.

## References (refs/sea-surface/, details in credits.txt)
**About the photos.** Kept pictures are public domain or CC0. Many of the photos studied are on Geograph (CC BY-SA 2.0). Its robots
file turns away named crawlers; I found that only after the photos had been fetched. So no copy is kept
here, nothing more was fetched, and they are given as links to open by hand. Colours marked G were sampled from them.

| picture | take from it |
|---|---|
| effect-of-the-sun, cloudy-sky-sea, brig-on-the-water (Le Gray, 1856–57) | **the ones to build from.** Sea far darker than sky; the light lies in a wide pool made of short level dashes, broken by dark bands; its far edge is a thin bright line at the horizon |
| great-wave-sete | whole sea dark, only foam and one patch of light are pale |
| susaki-low-tide (Hiroshige) | sea as flat pale blue with a dark band at the front edge and another at the horizon |
| coast at Kingston, https://www.geograph.org.uk/photo/6279014 | clear day: near water darker and greyer, **a darker blue stripe close to the horizon**, then paler sky; long thin level bands, no waves to be seen past a few hundred metres |
| flat calm, https://www.geograph.org.uk/photo/576333 | calm: pale silver, almost the sky's colour; black rocks stand out |
| white horses, https://www.geograph.org.uk/photo/8040452 | wind: white dashes in rows, **many near, crowding into lines far off**, all level |
| rough sea, https://www.geograph.org.uk/photo/1578267 and https://www.geograph.org.uk/photo/4132117 | rough: deep navy or flat grey-green, never bright blue; foam lace round rocks |
| sunset paths, https://www.geograph.org.uk/photo/4976553 and https://www.geograph.org.uk/photo/5786024 | low sun: one narrow gold road straight to the viewer, the rest nearly black |
| skerries, https://www.geograph.org.uk/photo/5827733 | dark rock with a white collar on the sea side |

About 40 of the 89 sea photos fetched really show open sea; the rest are roads, pubs and beaches the search brought up. Some opened large, the rest judged from small copies.

## What every real one does that ours doesn't (the brief)
1. **It answers the sky.** Blue under blue, grey under grey, orange under evening, nearly black at night. Ours is `0x3f7fae` always, changed only by light and fog.
2. **A road of light under the sun or moon.** Ours has none at any hour. This is the largest single thing missing.
3. **A dark line at the horizon** on clear days, a lost horizon on hazy ones.
4. **Broad level bands**: ruffled dark, smooth pale. Ours has small facets near, then nothing beyond 620 m.
5. **It answers the wind.** Calm has no white at all; storm is covered in it. Our whitecaps are the same in all weathers.
6. **White collars** round islands, rocks, boats. Ours meet the water with a bare edge.
7. **Rain dulls it**: no sparkle, one flat grey-green, horizon gone.

## Real sizes
| thing | figure | source |
|---|---|---|
| calm, rippled | waves 0 to 0.1 m | sea state table |
| slight, moderate, rough | 0.5–1.25, 1.25–2.5, 2.5–4 m | same |
| first scattered white horses | wind 3.4–5.4 m/s | Beaufort table |
| fairly frequent | 5.5–7.9 m/s | same |
| many, some spray | 8–10.7 m/s | same |
| foam drawn out in streaks along the wind | from 13.9 m/s | same |
| Inland Sea | 15–55 km wide, 38 m deep on average | encyclopedia page |

## Colours, light / middle / dark
| what | colour |
|---|---|
| clear day, far stripe (G) | `81a1b6 / 7093b3 / 5681a3` |
| clear day, mid water (G) | `6a8eb2 / 5f88a8 / 4e799b` |
| under a big cloud (G) | `506b7e / 355469 / 253a4d` |
| rough, sunny (G) | `— / 576071 / 203747`, foam `e9eaee / cdd2d8 / a8bbb9` |
| rough, overcast (G) | `748891 / 6a7c7e / 60716b` |
| calm, overcast (G) | `cfd1ce / bcc0c1` |
| sunset: the road, and beside it (G) | `fdf497 / e1b461 / 97673f`, and `302b28 / 201f24 / 05060a` |

## Kinds
**Glass** (calm, morning, fog): pale, two or three wide bands, no white. **Breeze** (most days): today's blue, bands, a few white dashes. **Chop** (cloudy, rain): grey-green, more white. **Storm**: navy-grey, rows of white, streaks along the wind.

## From the driver's seat (720p, eye about 46 m above the water)
| distance | below the horizon | so |
|---|---|---|
| 260 m | 10°, 115 px | facets can be seen |
| 620 m | 4.2°, 48 px | today all pattern stops here: **the top 48 px are blank** |
| 1000 m | 2.6°, 30 px | bands only, each at least 60 m deep to be 2 px |
| 2100 m | 1.25°, 14 px | fog has taken it |

Beyond 600 m only bands, the horizon line and the light road can be read. Do not draw waves there.

## Seasons, night, weather
Moonlight gives a narrower, silver road. Night sea is darker than night sky. Snow does not lie on it; it goes slate. Fog: sea and sky become one colour with no line. Spring haze softens the line; clear winter days have the hardest one (this last from general knowledge, not from a dated photo).

## Prints, animation, games
Prints use three flat steps and ruled level lines; the sea is darkest at the bottom edge and at the horizon. Low-poly games usually do bands plus hard triangular glints. From memory: no game was looked at for this sheet.

## What the game draws today
14 km disc of 48 by 4 pieces, `surf.sea` shader, no depth written, drawn before the land; mirrors of Fuji, hills and islands lie on it. **Works:** the calm flat blue, slow drift, hard steps, mirrors. **Wrong:** points 1 to 7.

**Must not change:** shared blues of `water.md`, breakers, shore, lap, drift direction, mirrors, no depth write, quieter than the car.

## Build brief, large to small
1. **Colour from the sky.** Mix `COL.sea` 25–35 % toward the live horizon colour near the horizon and toward the zenith nearer; more when cloudy. Two hard steps, not a gradient.
2. **Horizon line:** a stripe about 15 % darker over the last 0.6°, fading out as fog closes in.
3. **Light road.** In the shader, compare the mirrored view direction with the sun's (the moon's at night). Break it with the facet noise already there, stretched flat (about 1 across to 5 along the shore). Two flat tones of `look.glow`. Width about 6° at low sun, 15° when the sun is high; thin at the horizon, wide and scattered near. Strength is the sun's visibility.
4. **Wind bands** 40 to 200 m deep and 300 to 1500 m long, ±7 % tone, from one slow noise, showing past 260 m where the facets fade.
5. **Whitecaps by wind:** none under light wind, then more; turn the threshold with `storm` and rain. Past 300 m draw them as level dashes to 800 m.
6. **Collars** round islands and rocks: a ring strip with the `lap` look. Boats may wait.
7. **Rain:** glints off, tone flattened, greyer.

**Budget:** one more noise read past 260 m, no new draws except one ring per island chunk. It is paid per sea pixel, up to about a third of the screen on the coast (an estimate). Stop facet noise where it has faded, as `design/performance/weather-effects.md` option 8 says.

## Risks
Shimmer far off (fade by distance; test while moving). Glints read as bloom: keep them under the bloom threshold. The road of light must line up with the drawn sun, and with the mirrors, which fix their own sky and sea colours (`uSky`, `uSeaCol`): those must take the same live colours or dark boxes will show.

## How to check
Stand still at the coast at morning, noon, evening, night, in cloud, rain, storm and fog. Drive at 150 km/h beside it and watch the far edge for flicker. Squint: is the car still first? Compare with effect-of-the-sun.

## Questions
1. Should the light road also show at midday, broad and scattered? *Recommend yes, faint.*
2. May storm turn the sea navy-grey, away from the game's blue? *Recommend yes; it is what makes a storm read.*
3. Foam round boats now or with the boats' own item? *Recommend later.*

## Not found
No open photo of the Pacific from a Japanese coast road in different weathers. Width of the sun's road is judged from photos, not measured.

## Sources
Encyclopedia pages on sea state, Beaufort scale, colour of water and the Seto Inland Sea; Art Institute of Chicago and Cleveland Museum of Art (CC0); Geograph links above; `src/world/surf.js`.
