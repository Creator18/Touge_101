# God rays across sky, sea and road

Built 2026-12-28 (src/world/weather.js, surf.js (lightPool), lens.js). Researched 2026-12-28. The forest shafts (`sun-shafts.md`, `sunShaftMat` in world.js) are built and stay as they are.

## Built
ribbons along the live sun direction from three gaps, only in broken cloud for a while at a time and after rain; a lit patch on the sea; the lens glare takes the sky's glow colour and is a third weaker. Not built: lit patch on land.

**Identity:** a dark broken cloud with one bright gap, and under it a pale fan of unequal bars, light and dark by turns, coming down to a shining patch on the sea.
**Not this:** gold beams from a sun in a clear sky; an even starburst; rays in front of near trees and the car; rays with nothing for them to come through; rays that light nothing.

## References (refs/god-rays/, details in credits.txt)
**About the photos.** Kept pictures are public domain or CC0. Many of the photos studied are on Geograph (CC BY-SA 2.0). Its robots
file turns away named crawlers; I found that only after the photos had been fetched. So no copy is kept
here, nothing more was fetched, and they are given as links to open by hand. Colours marked G were sampled from them.

| picture | take from it |
|---|---|
| rays over the sea, https://www.geograph.org.uk/photo/8322353 | **the one to build from.** Sun hidden; heavy dark bars of cloud; from one bright slit about a dozen rays fan down, of unequal width, soft both sides, **grey-gold and only a little brighter than the dark between**; they end at the horizon |
| light on the sea, https://www.geograph.org.uk/photo/661881 | grey day: one faint wide beam and a **long flat white patch** on dark water under it. The patch is far brighter than the beam |
| sunset over a wind farm, https://www.geograph.org.uk/photo/8223776 | far away: rays as a short bright orange block between a level cloud and the horizon, one edge slanting |
| Falmouth Bay, https://www.geograph.org.uk/photo/5691758 | near and high: long pale bars, steeper on one side of the gap than on the other |
| two broad bars in rain air, https://www.geograph.org.uk/photo/4350431 | only two, very wide, upright, no fan: the sun is high |
| river mouth, https://www.geograph.org.uk/photo/8123794 | warm evening: gaps glow yellow, thin rays, glitter on the water |
| sunbeam on a hillside, https://www.geograph.org.uk/photo/3967606 | **over land the lit patch is what you see**: one field bright green, all else dull |
| solar-effect, light-on-sea (Le Gray) | the veil under the cloud and the light pool on the water |
| stormy-sky | paint: rays as broad flat veils |

46 ray photos fetched; about 30 truly show rays; only the first three in the table were opened large, the rest judged from small copies.

## What every real one does that ours doesn't (the brief)
1. **They need broken cloud.** Ours are strongest in a clear sky and fade as cloud grows: strength is (1 − cloud) × (1 − night). **That is the wrong way round.**
2. **They come through a gap.** Ours count the whole sky as open, clouds included, so only land and trees shape them.
3. **Unequal bars, dark ones as well as light.** Ours is a smooth glow cut by treetops.
4. **They land:** a white patch on the sea, one lit field, a lit stretch of road. Ours light nothing.
5. **They take the hour's colour**: grey-white by day, gold at evening, silver by moon. Ours is one fixed orange-gold (`0xffb35c`).
6. **They stay behind.** Rays over the sea are kilometres off, behind near trees and cars. Ours are added over everything near the sun on screen.
7. **They are seldom.** That is part of why people look.

## Real facts
| thing | figure | source |
|---|---|---|
| direction | the rays are almost parallel; the fan is perspective | encyclopedia page |
| warm colour | near sunset light crosses about 40 times as much air as at noon | same |
| opposite the sun | rays can close again on the far side, rarely | same |
| cloud base they hang from | 500–1500 m | `sky.md` |

A ray 200 m wide at 6 km is about 2° or 22 px; a gap 1 km wide gives a fan of 6 to 12 of them.

## Colours, light / middle / dark (all G)
| what | colour |
|---|---|
| ray, and the air between | `81786f / 676362 / 56555b`; `54575e / 4d5057 / 434752` |
| cloud they come from, dark part | `687180 / 454d5a / 344152` |
| sea under them | `7c7b69 / 45413e / 121526` |
| evening ray, sea and cloud round it | `faf599 / ffdb82 / f5b681`; `657074 / 546c76`; `7f94a9 / 7790a6` |

By day a ray is only about one step (some 20 of 255) brighter than its surroundings. The strength comes from the dark cloud, not from the ray.

## Kinds
**Ladder** (day, sun high behind cloud): 2–5 near-upright broad bars. **Fan** (sun low behind a bar of cloud): 6–12 rays. **Block** (evening, far): one bright slab under level cloud. **Upward fan** (just after sunset): faint rays rising from the horizon.

## From the driver's seat
Over the sea side they fill 10–25° of the view, 110–290 px, low in the sky. On the road one sees no beam, only the patch: a lit stretch of 40–80 m sweeping past, a second or two at speed. In the wet, the bright gap shows in the road: the wet mirror draws that already if the sky holds it.

## Seasons, night, weather
Best after rain, in storm breaks, on autumn evenings and winter afternoons. None in fog, in full overcast or in a clear sky. Moon rays: very faint, one kind only (ladder), or leave out.

## What the game draws today
`lens.js`: from each pixel 24 steps toward the sun over a mask of open sky (alpha 2), fading away from the sun; off when the sun is behind, off the screen, or in a tunnel. **Works:** the glare when the low sun stands behind trees or a ridge, and that it is off when not needed. **Wrong:** 1 to 7. As a glare through trees it is worth keeping, smaller and in the hour's colour.

**Must not change:** forest shafts; evening drive's warm glare (soften, not remove); the alpha marks unless `lens.js`, sea and sky change together.

## Build brief, large to small
1. **Decide when:** a value `gaps`, highest at half cloud (cloud about 0.4–0.7), zero at clear and full cover, raised for a minute or two after rain. Use it in place of the present strength for the sky rays.
2. **Rays as shapes.** One mesh: at two or three gaps of the broken bank (109), 5 to 9 flat ribbons each, all along the live sun direction, 4–7 km away over sea or fells, starting at the cloud's bright edge and ending at the horizon. Unequal widths (seeded), soft across, pale at the top, two tones. The same method as `sunShaftMat`. Drawn after sky, clouds, backdrop and sea, **with the depth test on**, so that near land hides them.
3. **Bright edge** on the cloud round the gap.
4. **Patch on the sea:** a long flat ellipse in `surf.sea`, made of the glints of `sea-surface.md`; its place comes from the gap and the sun direction.
5. **Patch on land:** one slow lit area over fells or slope (shared with cloud shadow, 108). On the road: later.
6. **Present lens glare:** colour from `look.glow`; clouds block it (clouds write alpha 1); strength down by about a third.

## Cost per frame
| part | cost |
|---|---|
| lens glare today | 24 picture reads on **every** pixel of the screen while the sun is ahead, on top of the lens's 6 |
| same, trimmed | off below 0.02 strength; 12 steps on low (`shading.md` option 4) |
| ray ribbons | one draw, under 200 triangles, see-through over perhaps a tenth of the screen; nothing when hidden |
| sea patch | a few sums per sea pixel |
| cloud edge | in the cloud's colour, free |

So the new rays should cost far less than the glare already there. Measure lens on and off with the sun ahead, first.

## Risks
Ribbons seen edge-on or crossing: keep all at one bearing band and turn them to face the camera about their own axis. Banding on dark sky: two clear tones look meant. If the backdrop writes no depth, ribbons may show over Fuji: test that. Light patch without a gap above it: tie both to the same seed. Rays every day would cheapen them.

## How to check
Evening and noon, half cloud, on the coast: stop, look, then turn round (nothing behind). Drive past trees: rays stay behind them. After rain: do they come and go slowly? Compare with solar-effect. Forest road: unchanged.

## Questions
1. Rays only in broken cloud, a few times an hour of play? *Recommend yes.*
2. Keep the old glare through trees in clear evenings? *Recommend yes, weaker.*
3. Lit patches that sweep the road now or later? *Recommend later: it touches every ground material.*
4. Order: needs the clouds of 109. *Recommend 109, then 106, then 111.*

## Not found
A photo of rays over a Japanese coast, or over a road from a car, under a usable licence.

## Sources
Encyclopedia page on crepuscular rays; Art Institute of Chicago and Cleveland Museum of Art (CC0); Geograph links; `sun-shafts.md`; `src/render/lens.js`, `src/world/climate.js`.
