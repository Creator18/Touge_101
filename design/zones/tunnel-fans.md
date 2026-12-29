# Jet fans (upgrade item 33)

Built 2026-12-28 (`src/world/tunnel.js`). Researched 2026-12-28.

## Built
- One pair in tunnels from 80 m: open tubes with a thick rim, hub and blades inside, four bands, slanting rods. None in England.

Below is the research as it was written before building.

**Identity:** two short, fat steel tubes side by side under the crown, open at both ends, a dark hole with a hub and blades inside, slung on thin
slanting rods.
**Not this:** solid grey drums with a black lid at each end, on two posts.

## References (kept: `refs/tunnel-fans/`, ministry guideline)
| picture | what to take from it |
|---|---|
| `pair` | **the one to build from**, the driver's view: thick bright rim, hub and blades in the hole, two raised bands round the body, slanting rods from rim height to the vault, cable looping between; steel takes the lamps' orange, vault dark behind |
| `casing` | one from the side: three sections bolted at flanges, small maker's letters, slack safety chains beside the rods |
| `blades` | the inside: a big smooth hub, twisted blades, stay bars |
| Daizokyoji-yama, Yamanashi (words only) | against the dark vault the pair is nearly a silhouette: a lit crescent on the lower edge, black discs, thin curved lines |

About eight fan pictures looked at.

## What real ones do and ours doesn't (the brief)
1. **They are open.** A thick rim, then depth, then hub and blades. Ours close with a flat dark disc that sticks out of the end.
2. **They hang on slanting rods** in V shape at two places along the body, plus slack chains. Ours: upright bars.
3. **Bands**: two or three flanges, not only at the ends. Middle section is the fan, end sections are silencers.
4. **They catch orange light from below and beside**, and are dark on top.

## Sizes
| thing | real (type JFX-1000) | ours |
|---|---|---|
| bore | 1.03 m | 0.94 |
| outside | 1.2 m | 1.1 (flanges 1.24) |
| length | up to 2.8 m | 3.0 |
| weight | up to 950 kg | |
| air speed out | at least 35 m/s, either way | |
| casing | stainless steel | light grey |

Source: Hiroshima Expressway's order specification. Other makers' bores run about 0.8 to 1.75 m (search summary). So **our size is right.**

Headroom: nothing may hang under 4.5 m (4.8 on freight routes). Ours, centre 5.75, reach down to 5.13: fine. On the round arch (crown 6.85) the
tube of 1.2 m at 1.25 m sideways and 5.75 up stays only about 0.3 m clear of the lining. That fits,
but the rods are short; lowering the centre to 5.5 (underside 4.9) gives them room and still clears 4.8.

## Would a tunnel this short have them?
**In truth no.** Our tunnels are 70 to 148 m. The ministry's own example: 3 km of tunnel at 10,000 vehicles a day needed 13 by the 2001 rules and none by
those of 2013. They are here for the picture, and it is a good one: keep one pair, in the longer tunnels only, as now.

## Colours (sampled, orange light)
Lit `#d89a47`, middle `#806548`, dark `#79422d`. Hole near black. Paint: `#b9bcbd`, bands `#9a9fa2`, inside `#2b2d30`, hub `#6b6e72`.

## Driver's view
1.2 m is 20 px at 40 m, 39 px at 20 m; it leaves the top of the picture about 6 m away. So: rim, hole and hub read; blades only as six dark wedges; bolts,
letters and chains do not. The outline does the rest. The underside is what is seen last: give it one lighter facet row.

## Weather, night, wear
Same day and night. Soot streaks behind each end, a rust run at a flange. A slow turn of the blades: most stand still in real life; still is right.

## Simplified elsewhere
No drawn or game example was found. My judgement: open tube, dark inside, disc with a hub.

## Today (world.js, the fans in the tunnel block)
None below 80 m of tunnel or in England; the pair midway. 10-sided cylinders. **Works:** size, place, pair, dark ends. **Wrong:** items 1 to 3 above.

## Must not change
Position is above every camera and car: no barrier. Keep any `rand()` draw count; a new choice by `hash(ch('fan'), tun)`.

## Build brief
1. Tube: 12 sides, outer wall, thick rim ring (0.09 m), inner wall going 0.7 m in, then a disc with six two-tone wedges and a hub cone.
2. Two raised bands at a third and two thirds, plus the rims.
3. Four slanting rods a side of 5 cm, in V; one small foot plate each on the vault, normal to the arch.
4. One cable from lining to body; a soot fan on the crown at each end.
5. Colours lit from below: painted into the facets. About 350 to 450 triangles each.

## Risks
Rods of 5 cm are 1.6 px at 20 m: they may crawl; fade or thicken. The outline can fill the hole: keep the inner parts dark and close in tone. Both ends are
seen (two-way road, mirrors, cinema camera): build both.

## Question for the user
Keep fans although real short tunnels have none? Suggested: yes, one pair from 80 m up.

## Not found
A dimensioned drawing of the rods; the rule for spacing and gap to the lining.
Sources: [MLIT jet fan guideline](https://www.mlit.go.jp/common/001237282.pdf) (pp. 12, 39, 54);
[Hiroshima Expressway](https://www.h-exp.or.jp/wp-content/uploads/9kiki-4jf.pdf);
[MLIT on ventilation rules](https://www.mlit.go.jp/common/001176829.pdf); [Yamanashi](https://www.pref.yamanashi.jp/kanjo/daizou.html).
