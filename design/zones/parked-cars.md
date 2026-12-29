# Parked cars, the game's own (goes with `src/world/parked.js`)

BUILT 2026-12-28 (`src/world/parked.js`), steps 1 to 6 of the build order. **Left out:** 7 snow skin and the black rectangle (cars take the world's own snow), 8 reflectors, turned front wheels, English pull-ins half in the grass, night side lights. How the game's own models stand in lay-bys, carports, lots, under viaducts, on quays, in workshop yards and in England. The places have their own sheets: `lay-by.md`, `carports.md`, `konbini.md`, `gravel-lots.md`, `quay.md`.

**Identity:** a heavy thing somebody left: tail over the wheel stop, black under the sills, a degree or two crooked, usually white, facing the way out.
**Not this:** a showroom row; every colour equally common; a car set down on a line with light under its tyres.

**Marks on numbers:** [S] sourced, link at the end. [M] counted or measured from photos. [E] estimate.

## References (kept: `refs/parked-cars/`, 10 pictures, credits in `credits.txt`)
About 1,100 Commons pictures gone through as thumbnails, all looked at; 97 opened larger. Most show places, not cars. Commons' robots.txt closes `/w/`, where `fetch-refs.sh` calls its API, so its plain category pages were read instead: **the script needs that settled before its next use.** The two English pictures came from Commons, not from Geograph, where they were first posted.

| picture | what to take from it |
|---|---|
| `tyre-against-stop-viaduct` | **the one to build from.** Tyre touches the stop, bumper hangs well past it, no light anywhere under the car |
| `tail-over-wheel-stop` | the same from behind: two stops, one per wheel; reflectors low in the bumper |
| `seaside-lot-from-above` | rows from above: mostly white, all backed in, each turned a little differently, bays left empty |
| `konbini-one-out-one-in` | nose out and nose in side by side, U-shaped double lines, black shade under both |
| `konbini-rain` | wet lot: dark smears of the cars in the ground, pale roofs |
| `konbini-night` | a parked car against a lit shop is a dark shape; only plate and lamp glass answer |
| `snow-loaf-kei` | heavy load: a slab on roof, windscreen and bonnet, sides bare |
| `snow-lot-from-above` | thin fall: **a black dry rectangle where a car stood**, tracks curving out |
| `dales-tails-to-verge` | Yorkshire: noses to the road, back wheels at the grass; a Civic hatch like ours |
| `english-lay-by` | two cars a length or more apart, along the hedge, facing with the traffic |

## What every real one does: the brief
1. **In Japan a car beside a wall, fence or drop is backed in, nose out.** 111 of 114 in such rows [M].
2. **At a konbini it goes both ways**: about 31 nose to the glass, 18 nose out, 63 % [M]. Shops ask for nose in because of fumes and noise [S1]; nobody must obey.
3. **The bumper hangs over the stop.** The tyre touches it or stops just short. The car stands nearer the wall than people think.
4. **There is black under it.** Ground under the body is 1 to 45 % as bright as the ground beside it, mostly 10 to 30 % [M, 7 cars].
5. **Straight, but never perfect**, and off centre in its bay. On gravel or grass, clearly looser.
6. **White first, then silver, black.** Red, blue and yellow are single accents.
7. **Rows have holes.** Cars gather near the door or at one end; they do not spread evenly.
8. **English lay-by: parallel, close to the kerb or grass, facing with the traffic**, all four wheels on the hard ground.

## How they stand
| place | nose | from the back edge | turn (spread / most) | sideways in bay |
|---|---|---|---|---|
| Japan, straight bays at wall, fence, rail | **out 95 %** [M] | tail 0.3-0.5 m from wall [E] | 1.5° / 4° [M, by eye from above] | ±0.15 m, most 0.3 [E] |
| konbini bays | **to the glass 63 %** [M] | bumper 0.3-0.6 past the stop's face [M/E] | 1.5° / 4° | ±0.15 |
| lay-by, slanted | **to the view 90 %** [E]: the slant is made for driving in | nose 0.4-0.6 past the stop's face | 2° / 5° [E] | ±0.15 |
| lay-by along the road | with the traffic 95 % [E] | side 0.3-0.5 m off the back kerb [E] | 1.5° / 3° | along ±0.5 |
| house carport | out 75 % [E, two photos only] | 0.4-0.8 m from house | 1° / 3° | 0.6-0.9 m left on the driver's side [E] |
| rented gravel lot | out 95 % [M] | tail 0.4-1.0 | 3° / 7° [E] | ±0.3 |
| under a viaduct | out 95 % [M] | tyre at the stop | 1.5° / 4° | 0.4 m or more off a pillar [E] |
| quay | along the sheds or backed to the wall 80 % | **4 m or more from the edge** [E] | 4° / 12° [E] | loose |
| workshop yard | out, to the road 90 % (9 of 9) [M] | tail 0.3-1 from wall, bumpers 0.4-0.7 apart | 3° / 8° | tight |
| England, lay-by | with the traffic 90 % [M, about 14] | **tyres 0.15-0.4 m from kerb or grass** [M by eye] | 1.5° / 4° | gaps 3-12 m |
| England, open pull-in by a wall | about half in, half out, 0.6-1.2 m from the wall [M, about 15 / E] | wheels at the grass | 4° / 10° | 1-2.5 m between doors |

**Straddling:** not seen in any lay-by here. On an open verge about 1 in 6 has two wheels on the grass [E]. Never on a raised kerb: the Highway Code bars it in London and Scotland and allows it elsewhere only where signed [S2]; Japanese photos show none.
**Front wheels:** straight on about 85 %, turned 8-15° on 12 %, 20-28° on 3 % [M, rough]. A Focus in snow stands with about 25° on. Skip it if the merged model cannot do it; do not add it everywhere.

## Tyre, stop and kerb
- Stops: `lay-by.md` (0.60 x 0.16 x 0.10). A car news site gives 9-15 cm high, half of them 12-13 [S3].
- Place each car **by its wheels, not its length**: outer edge of the tyre 0-0.12 m from the stop's face, touching in 60 %. The models know their wheels (`wheels[].position`, tyre radius about 0.32).
- Then bumper past the stop's face = overhang minus tyre radius: **about 0.3-0.45 m at the tail, 0.45-0.6 m at the nose** [E]. Check it against each model; a low nose (S2000, RX-7, Elise, Cayman) must clear 0.10 m or stop short of the block.
- **Ours is wrong here.** In `town.js` the konbini stop runs from `by + 0.45` to `by + 0.62` and the car's end is at `by + 0.75`: the whole car stands in front of the stop, its tyres about 0.7 m short. Move the stop's face to about `by + 0.85` and let the bumper reach about `by + 0.4`. Lay-by stops: same test.
- Kerb: a wheel stands beside it, never through it. **All four tyres on one plane**; if the ground breaks there (gutter lip, pavement edge), move the car 0.3 m, do not tilt it.

## How full
| place | today | use | why |
|---|---|---|---|
| Japan lay-by, slanted | 0.36 a bay | **0.30**, gathered at one end | [E] |
| Japan lay-by, along | 0.42 | **0.25** | [E] |
| shrine pull-out | 0.55 for one | 0.40 | [E] |
| house, car at home | 0.68 | **0.65** day, 0.85 night if it can change | [E], agrees with `carports.md` |
| konbini | 0.55 a bay, one kept empty | **0.45**; one shop in six empty, one in eight nearly full | [M, rough, about 90 lots] |
| rented lot | 0.58 | **0.65** | [M, rough] |
| under a viaduct | fixed | **0.65**; every third span bikes or nothing | [M, rough: 44 pictures, cars in about 16] |
| quay | 0.68 a bay | **0.30**, in groups of 2-4 at the back | cars in about 1 of 10 quay pictures [M] |
| workshop | one van | **3-5 cars** | 5 and 4 in the two seen [M] |
| England pull-in | 0.6 one, 0.24 two | **0.45**: one 0.30, two 0.11, three 0.04 | about 62 of 183 lay-by pictures had any vehicle, half of those lorries or snack vans [M]; walkers' spots are fuller |

Photographers choose their moment, so these lean toward the interesting. Treat as ±0.1.

## Colours
Published shares, per cent. "New cars" is not the same as cars on the road, where silver is commoner.

| | white | black | silver | grey | blue | red | brown, beige | green | yellow, gold | other |
|---|---|---|---|---|---|---|---|---|---|---|
| Japan, Axalta report, January 2023 [S4] | 38 | 18 | 10 | 7 | 9 | 5 | 4 | 4 | 2 | 3 |
| Japan, Axalta 2023 edition [S5] | 37 | 17 | 9 | 8 | | | | | | |
| **my count, 195 cars, photos about 2005-2025** [M] | 36 | 22 | 23 | 4 | 6 | 6 | 5 for all the rest | | | |
| UK new cars 2025, SMMT [S6] | 13.1 | 23.0 | 6.3 | 27.6 | 15.2 | 5.8 | | 4.9 | 0.5 | |
| UK new cars 2024, SMMT [S7] | 14.9 | 21.7 | 6.3 | 27.8 | 15.0 | 7.0 | | 3.5 | 0.6 | |

**Use** (own weighting of the above, older cars allowed for):

| | Japan | hex | England | hex |
|---|---|---|---|---|
| white | **38** | `e8e8e4` 26, `f0efe9` 12 | 14 | `e6e6e2` |
| black | **20** | `22252a` | 21 | `23262b` |
| silver | **15** | `b9bdc1` | 12 | `b4b8bc` |
| grey | **8** | `8b9096` 4, `56646c` 4 | 24 | `6b7076` 14, `4a4f55` 10 |
| blue | **8** | `2c3e5c` 5, `7fa3b8` 3 | 17 | `27406b` 12, `5f8db0` 5 |
| red | **6** | `a5392f` | 10 | `96302a` |
| beige | **4** | `cdbf98` | 1 | `b8ab8c` |
| yellow | **1** | `d9b13a` | 1 | `d2aa35` |

Green (4-5 % in life) is left out on purpose: autumn turns it orange (`lay-by.md`). Its share went to blue and grey. Hexes are the game's own or [E], not sampled.
`PAINTS` is drawn evenly today: 20 % white, and beige as common as black. **Weight it.** No two cars side by side in red, blue or yellow.
**By model** [E]: Carry truck white 85, silver 10, blue 5. Carry van white 60, silver 22, black 15, blue 3 (the kei vans and trucks in the photos were nearly all white or silver). AE86 white 60, red 15, black 15, silver 10. Evo white 40, silver 25, blue 12, red 13, black 10. S30 white 30, silver 20, red 15, blue 15, beige 20. Others: the table.
**Under the car** `#0a0a0e` to `#302f34` where asphalt is `#595758` to `#7b7a78` in dry weather; `#3e424b` on wet ground of `#858d98` [M].

## Which car where (per cent, all [E])
The list has no family hatch or tall wagon, so the two Carrys carry everyday life and the sports cars must stay the exception outside the pass. Kei vehicles are 38 % of all vehicles in Shizuoka, about 48 % of kei and ordinary cars together [S8, my sum].

| | house | konbini | pass lay-by | rented lot, viaduct | quay | workshop |
|---|---|---|---|---|---|---|
| suzuki-carry-van | 24 | 28 | 12 | 28 | 26 | 20 |
| suzuki-carry-truck | 14 | 17 | 8 | 10 | **44** | 12 |
| nissan-idx | 12 | 12 | 5 | 12 | 8 | 3 |
| honda-civic-type-r | 11 | 12 | 11 | 14 | 8 | 6 |
| mitsubishi-evo | 9 | 8 | 12 | 10 | 5 | 13 |
| toyota-ae86 | 12 | 8 | 15 | 6 | 6 | 17 |
| toyota-gr86 | 8 | 7 | 14 | 8 | 3 | 4 |
| honda-s2000 | 4 | 3 | 8 | 3 | 0 | 8 |
| mazda-rx7 | 3 | 2 | 8 | 3 | 0 | 9 |
| toyota-supra | 2 | 2 | 3 | 5 | 0 | 3 |
| nissan-fairlady-z-s30 | 1 | 1 | 4 | 1 | 0 | 5 |

England, lay-by and pull-in: ford-focus-rs 44, honda-civic-type-r 24, porsche-cayman 9, porsche-911-996 8, lotus-elise 6, porsche-panamera 6, alpine-a110 3.
**Never the same model twice in one group**, Carrys and the Focus excepted, those in different paint. At most one of S30, RX-7, Supra, S2000 at one place, except on the pass. The IDx was a show car only; it stands in for an ordinary small saloon, so keep it out of the foreground. Our Panamera is 5.03 m and the Civic 2.1 m over the mirrors: not under a carport 2.4 wide, not in a kei bay.

## Joints
| where | what happens |
|---|---|
| tyre to ground | flat on it for 0.12-0.18 m; sink the model **0.01-0.015 m**. No gap, no visible cut |
| under the body | a dark sheet from front axle to rear bumper, 0.1 m inside the outline, 0.02-0.03 up; darkest across the tyres, softer outward |
| sun shadow | joins that dark sheet with no light line between |
| tyre to stop | touching; stop's shadow runs into the tyre's |
| tyre to gravel | gravel 0.02 m up the tyre, a pale rut behind each wheel |
| tyre to grass, England | blades in front of the lower tyre, 0.05-0.1 m |
| pillar, wall | never closer than the mirror needs: body box plus 0.25 m |

## Snow, rain, night
**Snow.**
- Thin fall (2-3 cm): roof, bonnet and boot white, glass patchy, sides clean.
- Middling (8-15 cm): one unbroken white skin over roof, windscreen and bonnet, edges rounded, a lump on each mirror; doors, wheels and side glass still show. Best for the game: load 0.10 roof, 0.07 windscreen and bonnet.
- Deep: a slab about half the car's height on a kei in Hokkaido [M]. Not on our roads.
- **The ground under the car stays dark.** In a lay-by one empty bay with a bare black rectangle 4.2 x 1.7 m and two curved tracks tells the whole story.
- Cars under a carport or viaduct have none.
- **Wipers up:** in none of about 45 snowy cars seen. Weathernews says it is common in snow country, others advise against it [S9]. 10 %, or leave out: a wiper is 1 px at 20 m.

**Rain.** Car a little darker and sharper in its highlights; its colour smeared straight down in the wet ground, strongest for white cars and lamps. Ground just under it a little drier and darker. No wipers moving, no lamps.
**Night.** Lamps off, windows black. Against a lit shop: a silhouette with one bright edge along the roof. In our headlights: **two red reflectors low in the rear bumper (0.4-0.6 m up [M by eye]), the plate, then lamp glass**, only while lit; nothing glows by itself. In England the law wants side lights on a car left on a road or in a lay-by where the limit is over 30 mph [S2]; 1 car in 4 dim red and white, no more, or they read as traffic.

## What makes a parked car look pasted on
1. Light under the tyres or a hard shadow beginning beside the car, not under it.
2. Tail or nose a metre short of its stop, or a tyre inside it.
3. Turn exactly 0, exact centre, equal gaps.
4. Even colours: a red, a blue, a green, a beige.
5. The same sports car three times in one street.
6. Cleaner, brighter, more saturated or more inked than the scenery round it. Parked paint: saturation x 0.85, value never above the player's car.
7. Fitted to the road's slope and not to its bay's.
8. White car, no snow, on a white lot; or snow on a car under a roof.
9. A bay nobody could drive out of: another car, pole or bench within 5 m of the nose.

## Kinds of group (`hash(ch('parked'), …)`)
**alone at one end 35 %, pair side by side 25 %, row of 3-4 with one hole 30 %, scattered 10 %.** Quay: pair or row only. England: alone 65, two well apart 25, three 10.

## Driver's view
720 lines, 45° lens, `lay-by.md`'s way of reckoning: a car 1.4 m high is 61 px at 20 m, 30 at 40 m, 15 at 80 m; a gap of 5 cm under a tyre is 2 px at 20 m; a 2° turn shifts the far end 0.15 m, 6 px at 20 m. So at speed one reads: **white or dark block, black line beneath, which way it faces.** Stop, reflector and wheel angle are for the player who pulls in.

## Build order
1. Weighted paints and models per place. 2. Dark sheet under the car, tyres sunk 1 cm. 3. Stand by wheels against the stop; move the konbini stop. 4. Nose shares: walls 0.95 out, konbini 0.63 in. 5. Fill, groups, no doubles. 6. Turn and offset from a bell curve, not an even draw. 7. Snow skin and the black rectangle. 8. Reflectors.

## Not found, not sure
- No published paint shares for all cars **on the road** in either country, only new cars. No count of nose in or out for Japan; magazines say "nearly all" back in [S10].
- A US study measured how parked cars really stand; its site refused, so angle and offset are by eye.
- Few free pictures of house carports, of cars right beside a dry stone wall, and of lay-bys at night. Those rows are estimates.
- Height of rear reflectors in UN rule 48 not confirmed. Model overhangs not measured.

## Sources
[S1] kuruma-news.jp/post/830859 (search summary). [S2] Highway Code 239, 244, 248-252, gov.uk/highway-code/waiting-and-parking-238-to-252. [S3] bestcarweb.jp/news/51931 (search summary). [S4] kuruma-news.jp/post/601550. [S5] trafficnews.jp/post/538823. [S6] smmt.co.uk/?p=67889. [S7] smmt.co.uk/?p=58724. [S8] pref.shizuoka.jp, vehicles at 1 April 2026 (search summary). [S9] weathernews.jp/news/202601/200086, kuruma-news.jp/post/996883 (search summaries). [S10] bestcarweb.jp/feature/column/704853. Bays, stops, English lay-by sizes: `lay-by.md`.
