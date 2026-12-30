# E6. Half-timbered market town: research and build brief

**Tags.** [S] page or document text I read. [X] search extract only, page not opened. [M] measured or counted by me. [I] my inference or proposal. [C] from the project's own files.

**How the measuring was done.** Street widths, frontages and slopes come from 14 OpenStreetMap extracts (about 0.93 km square each) plus public AWS terrain tiles (about 3 m per pixel). A script cast a ray left and right every 5 m to the nearest building outline. Outlines depend on who mapped them, and may include jetties or roof overhang, so trust them to about 1 m. Slopes are over 50 m.

**Not done.** No photographs were looked at and no colours sampled. Nothing was run in the game and no project file was changed. Geograph, Flickr, Panoramax, Wikimedia Commons, the Art Institute and overpass-api were not touched.

---

## A. What matters most

1. **The road needs almost no cheating.** Real main streets in these towns are mostly 14 to 18 m wall to wall [M]. The game's 9 m carriageway plus two 2.7 m pavements is **14.4 m, so house fronts stand 7.2 m from the road's middle** [I]. The boulevard is about 26 m wall to wall [C]. That halving is what makes this a different place.
2. **Really narrow lanes are side views, never the road.** The Shambles is 3 to 7 m wide and Ledbury's Church Lane 2.5 to 4 m [M]. Show them as alleys off the street. Do not stretch one to 9 m.
3. **Don't drive through a medieval arch.** The gates I found are signed about 2 to 3 m high or wide. At Warwick's West Gate the main road passes beside the gate and only the footway goes through [S]. Copy that.
4. **Style: the Welsh Marches** (Herefordshire and Shropshire). Square panels with corner braces, brown or silver oak on cream and ochre, clay tile roofs, some brick fronts. Black-and-white everywhere is largely a 19th-century fashion, and is also the theme-park version.
5. **The picture is made by three things:** the dark shadow line under each jetty running down both sides, a saw-tooth of gables on the sky, and a market place that opens suddenly from the narrow street. The hall on posts stands beside the road.
6. **The memorable corner is a climbing double bend**, modelled on Wyle Cop in Shrewsbury: left then right, on a hill, between tall fronts.
7. **It is cheap.** Timbers can be flat strips. A near three-storey trial house came to 452 to 523 triangles, against about 1,820 for one Georgian house [M].
8. **Two traps.** A tiered timber belfry (Pembridge) will read as a Japanese pagoda. Timber grids without gables, diagonals and jetties will read as the game's own Japanese townhouses.

---

## B. Findings

### B1. Street widths, wall to wall

Metres, as 10th / 50th / 90th percentile. Slope is median / maximum. All [M].

| Town, street | Width | Slope % |
|---|---|---|
| Ludlow, Broad St | 10.1 / 18.3 / 22.0 | 6.7 / 8.2 |
| Ludlow, Mill St | 17.9 / 20.3 / 22.6 | 8.4 / 10.7 |
| Ludlow, Old St | 10.6 / 13.4 / 23.1 | 7.2 / 8.1 |
| Ludlow, King St | 5.3 / 6.1 / 14.4 | |
| Shrewsbury, Wyle Cop | 12.1 / 17.5 / 32.4 | 6.4 / 10.2 |
| Shrewsbury, High St | 9.8 / 10.4 / 14.0 | |
| Shrewsbury, Mardol | 5.2 / 9.1 / 10.3 | |
| Shrewsbury, Butcher Row | 5.8 / 6.6 / 8.4 | |
| Ledbury, High St | 14.9 / 21.7 / 32.2 | |
| Ledbury, Church Lane | 2.5 / 4.0 / 15.5 | |
| Tewkesbury, High St | 11.9 / 18.0 / 22.6 | nearly flat |
| Tewkesbury, Church St | 9.7 / 14.5 / 28.0 | nearly flat |
| Lavenham, High St | 13.0 / 15.6 / 23.2 | 4.3 / 7.3 |
| Lavenham, Water St | 7.0 / 9.2 / 28.2 | |
| Chester, Lower Bridge St | 13.4 / 18.1 / 24.9 | 4.1 / 6.6 |
| Chester, Bridge St | 23.1 / 26.6 / 33.0 | |
| York, Shambles | 3.1 / 4.3 / 6.8 | |
| York, Goodramgate | 6.7 / 7.8 / 13.7 | |
| Stratford, High St | 13.7 / 15.9 / 20.5 | |
| Stratford, Sheep St | 13.2 / 14.6 / 16.8 | |
| Much Wenlock, High St | 7.1 / 9.7 / 27.5 | |
| Warwick, High St | 12.4 / 14.3 / 20.4 | |
| Warwick, Jury St | 13.0 / 14.8 / 18.9 | |
| Rye, Mermaid St | 3.7 / 7.6 / 21.3 | 10.7 / 13.3 |
| Nantwich, Hospital St | 7.3 / 10.3 / 30.4 | |

- The A44 through Pembridge is about 9.7 to 13 m, opening to about 26 m [M]. Weobley's narrow part is about 7.2 m, but the village is thinly mapped [M].
- Mapped speed limits are 20 to 30 mph. Main streets are asphalt; setts and cobbles are in the alleys [M, from map tags].

### B2. Market places
- **Ledbury is the model.** The street is 15 to 17 m wide and opens abruptly at one end to 32 to 43 m. It then narrows as a wedge, roughly 34, 32, 25, 22, 19.6, 17, 15 m, over about 100 m [M]. The Royal Commission calls it a "triangular market-place" [S, [Ledbury](https://www.british-history.ac.uk/rchme/heref/vol2/pp100-114)].
- The Market House stands beside the carriageway. Its near side is about 8.5 m from the road's middle, and the wall behind is about 29 m away [M].
- Stalls became buildings. Stratford's Middle Row grew from stalls down the middle of Bridge Street around 1275 [S, [Stratford Society](https://www.stratfordsociety.co.uk/files/History_of_Bridge_Street.pdf)].

### B3. The climbing double bend
Wyle Cop climbs 10.5 m in 110 m (9.6 %). It turns 38° left at about 45 m radius, then 36° right at about 67 m. The street is 11.8 to 17 m wide there [M]. Ludlow's Bull Ring has one sharper turn of 102 to 121° at its head [M].

### B4. Plots and fronts
- Fronts as mapped are typically 4 to 5 m (10th percentile), 7.5 to 8 m (median) and 15 to 20 m (90th) [M]. Shrewsbury Mardol 4.9 / 8.0 / 19.2, Wyle Cop 4.0 / 7.5 / 15.1, Ledbury High St 4.8 / 7.5 / 16.2, Tewkesbury Church St 5.0 / 7.5 / 16.5, Stratford Sheep St 7.3 / 10 / 16.4.
- Buildings run back a median of 15 to 28 m from the street [M].
- Stratford's plots of 1196 were 3½ by 12 perches: 17.6 × 60.4 m, later split [S, same Stratford source].
- Passages through buildings are common. My map boxes hold 92 in Shrewsbury, 81 in York, 28 in Ludlow, 27 in Tewkesbury and 19 in Ledbury [M].

### B5. The timber frame
From the Royal Commission's [York survey](https://www.british-history.ac.uk/node/105931) [S], converted to metres. It describes York; I use it for sizes, not for regional style.

| Part | Real size |
|---|---|
| Bay width | 3.0 to 3.7 m |
| Depth of a range along the street | 4.9 to 6.4 m |
| Depth of a gable-end house | 9 to 12 m, three bays |
| Wall posts between (studs), 15th century | 0.13 to 0.15 m wide, 0.45 to 0.6 m apart |
| Close-set studs | 0.18 to 0.20 m wide, same gap |
| Studs, 17th century | 0.10 to 0.13 m at about 0.38 m |
| Braces | 0.25 to 0.30 m wide |
| Floor beams seen under a jetty | 0.15 × 0.10 m up to 0.22 × 0.13 m, laid flat, ends rounded |
| Windows | 0.6 to 1.5 m wide, sill about 1.1 m |

- About half the houses stood gable to the street and half with eaves to it. Gable-end houses were usually three storeys, and wider fronts had twin gables [S].
- Later owners put brick fronts on, cut the jetties back, plastered over and inserted sash windows [S]. That is the honest reason for Georgian fronts in the row.
- **Jetty overhang:** about 0.3 m on one York house [S, [node 105964](https://www.british-history.ac.uk/node/105964)]; usually about 0.4 m, up to 1.2 m [S, [Designing Buildings](https://www.designingbuildings.co.uk/wiki/Jetty)].

### B6. Regional patterns

| Pattern | Where, and what it says | Use here |
|---|---|---|
| Square panels, corner braces | Western England and the Marches | **The standard, about 70 % of timber fronts** |
| Close studding | From the 13th century, common mid-15th to late 17th; a show of wealth. A middle rail is common in the Midlands | About 1 in 5: inn and best houses |
| Decorative panels (lozenges, stars, quatrefoils) | West and north-west, later and rich | One or two fronts |
| Herringbone | Northern school; also on two sides of Ledbury's hall | Hall end only |
| Wealden: recessed centre, jettied ends, one roof | South-east | Not used |

Sources: [Close studding](https://en.wikipedia.org/wiki/Close_studding), [Timber framing](https://en.wikipedia.org/wiki/Timber_framing), [Wealden hall house](https://en.wikipedia.org/wiki/Wealden_hall_house) [S].

### B7. Colour
- "There is no evidence that timbers were blackened before the 19th century." Unpainted oak goes silver-grey; paint, where used, was earth red or ochre. Panels were yellow or ochre limewash, or pink with sand in it [S, [Herefordshire Through Time](https://htt.herefordshire.gov.uk/herefordshires-past/the-post-medieval-period/architecture/buildings-1500-1750/building-materials)].
- At Lavenham limewash goes over timber and plaster alike [X].
- Brick refronting is part of the story. The Commission's text mentions it 44 times for Leominster, 16 for Ledbury, 7 for Pembridge and 3 for Weobley [M, counted in the text].

### B8. Halls on posts

| Hall | Facts |
|---|---|
| **Ledbury** | Outline 16.6 × 8.7 m [M]. Two storeys on 16 tapered posts with stone plinths: 7 on each long side and 1 more in the middle of each end. Curved braces, upper floor projecting all round, herringbone on two sides and square panels elsewhere, tiled roof [S]. Begun about 1617, finished 1668 [S, [town council](https://www.ledburytowncouncil.gov.uk/en-gb/what-we-do/the-market-house)] |
| Hereford (lost) | 25.6 × 10.4 m, 27 posts in 3 rows of 9 [S, [public buildings](https://htt.herefordshire.gov.uk/herefordshires-past/the-post-medieval-period/architecture/buildings-1500-1750/public-buildings)] |
| [Pembridge](https://www.british-history.ac.uk/node/104839) | About 1520. 8 posts, stone-slate hipped roof, once had an upper floor, stands "in the middle of the road" [S]. A mapped roof of 12.3 × 6.1 m is probably it [M, unconfirmed] |
| [Leominster](https://www.british-history.ac.uk/node/104824) | 1633. 4 bays by 2, oak columns with Ionic heads, arches with pendants. Later moved [S] |
| [Llanidloes](https://en.wikipedia.org/wiki/Old_Market_Hall,_Llanidloes) | 5 bays, open cobbled ground floor [S] |
| [Titchfield](https://www.wealddown.co.uk/buildings/market-hall-from-titchfield/) | Close studding with brick infill, gabled [S] |
| [Thaxted](https://en.wikipedia.org/wiki/Thaxted_Guildhall) | About 1390 to 1410, three storeys, jettied on three sides [S] |
| Wymondham | 1617 to 1618, octagonal, 8 posts and one in the middle [X] |

Other outlines [M]: Much Wenlock Guildhall 25.7 × 11.9 m, Ludlow Buttercross 16.7 × 9.2 m, Shrewsbury Old Market Hall 31.6 × 12.6 m (stone).

### B9. Other buildings
- **Gates.** Ludlow Broad Gate is signed 8 ft 6 in to 9 ft high and 6 ft wide. York's Bootham Bar is signed 9 ft 6 in. Rye Landgate has a 2 m width limit and an outline of 17.7 × 8.6 m [M, map tags]. Broad Gate has twin drum towers with a later house built over it [X].
- **Warwick West Gate:** "A429 High Street passes to the south of the structure but the pedestrian footway passes through the archway" [S, [council page](https://www.warwickshire.gov.uk/westgate)].
- **Alms-houses:** Ledbury St Katherine's 64.6 × 10.1 m, Ludlow Hosyers 40.3 × 15.2 m, Nantwich Wright's 27.8 × 9.8 m, Tewkesbury Russell 22.8 × 8.2 m [M].
- **Inn:** the Feathers at Ledbury has close-set framing, three main bays and each upper floor projecting [S, Ledbury survey].
- **Rows of small shops:** Tewkesbury's Abbey Lawn terrace (late 15th century) and Shrewsbury's Abbot's House, which has a wide arch to the rear [X].
- **Pembridge belfry:** octagonal base and three shrinking stages with pyramid roofs [S]. Avoid it.

### B10. Posters and games
- John Chater's *Herefordshire* poster (about 1955): a street of half-timbered shops, a church spire at the end, rolling fields behind [S, [Science Museum Group](https://collection.sciencemuseumgroup.org.uk/objects/co232721/herefordshire)]. **Build this composition once.**
- Jack Merriott's *Shrewsbury*: the market hall with timber houses to the right [S, [same collection](https://collection.sciencemuseumgroup.org.uk/objects/co228963/shrewsbury)].
- Game artists hide module joints under the timbers [S, [80.lv house](https://80.lv/articles/how-to-create-a-realistic-tudor-house-on-a-floating-island/)] and work to a 0.5 m grid with 3 m walls [S, [80.lv market](https://80.lv/articles/medieval-market-a-detailed-guide-on-stylized-environment-art-in-unreal-engine)].
- I found nothing usable on how racing games or animation backgrounds draw such streets.

### B11. Trial view
I drew four flat-shaded test views at 1280 × 720 with an assumed 60° lens, no ink and no shadows [M]. They are my own drawings, not photos.
- Fronts at 7.2 m read at once as a close, leaning street. At the boulevard's 13.1 m the squeeze is gone.
- Square panels stay clean into the distance. Close studding blurs to grey from roughly 60 to 80 m.
- Black-and-white reads strongest but looks harsh. Brown oak on cream, ochre and pink still reads.
- A lit shop at the foot of every house is monotonous.

---

## C. What it must not share with its neighbours

| | Boulevard | Stone village | **This zone** |
|---|---|---|---|
| Wall to wall | about 26 m | open, detached | **14.4 m, pinch 12.6 m** |
| Fronts | flat Bath stone, sash windows | rubble stone, small | **framed, stepping out floor by floor** |
| Skyline | level parapets | separate gables | **saw-tooth gables, leaning, uneven** |
| Roof | slate | stone slate | **red-brown clay tile, a few stone slate** |
| Road | level, gentle | gentle | **8 % climb, two bends of about 60°** |
| Street things | plane trees, railings, columns | dry stone walls, oaks | **bracket lanterns, hanging signs, posts, pump** |

---

## D. The road, 1,110 m

Checked by script [M]: heading stays between -32° and +34° (0.59 rad against the 0.95 limit), radii 35 m or more, slope 8 % at most, peak rise 24.8 m. An earlier draft broke the heading limit; this one replaces it. It has **not** been tried in the game's road generator. I did not check that slopes can be scripted this precisely in `elevation`.

"Sea" is the VAL side, "hill" the MTN side. Bend signs may be mirrored.

| Metres | Bend | Slope | What is there |
|---|---|---|---|
| 0–110 | straight | 1 % | Tunnel mouth, orchard and brick garden walls, alms-houses on the hill side |
| 110–145 | -32°, R 63 | 1 % | **Town gate.** Road swings round it; the footway goes through the arch |
| 145–165 | straight | 1 % | First houses close in |
| 165–200 | +24°, R 84 | 1 % | **Pinch:** 12.6 m wall to wall. Hides what comes next |
| 200–350 | -5° | 1 % | **Market place** on the sea side, opening at once and tapering away. Hall at 224–240. Inn with coach arch opposite |
| 350–490 | -6° | 1 % | Lower street at 14.4 m. Best saw-tooth run. Two alleys to the sea |
| 490–530 | -9°, R 255 | 2 % | Street tilts; brick Georgian front closes the view |
| 530–580 | straight | 6 % | Foot of the climb |
| 580–618 | **+62°, R 35** | 8 % | **First half of the double bend** |
| 618–644 | straight | 8 % | Tall three-storey corner house ahead |
| 644–680 | **-58°, R 36** | 8 % | **Second half** |
| 680–810 | -4° | 5 % | Top street, church spire at its head: the poster view |
| 810–890 | straight | 2 % | Church yard, last shops |
| 890–940 | +30°, R 95 | 0 | Houses thin out; long view to sea |
| 940–1,110 | +2° | -1 % | Cottages, garden walls, orchard, tunnel |

**Driving the other way.** The spire is behind you. The double bend is a braking corner downhill. The market place widens gradually, then slams shut at the pinch, and the gate is the last thing seen. Both directions have a different surprise, so half the visits can be laid backwards, as `laneFlip` does for the sunken lane [C].

### Sight past the inside wall [M, calculated]

| Radius | Wall at 7.2 m, inner lane | Outer lane |
|---|---|---|
| 30 m | 34 m | 51 m |
| 35 m | 36 m | 54 m |
| 45 m | 42 m | 61 m |
| 70 m | 52 m | 75 m |

**Set the inside fronts of the two tight bends back to 10 m from the road's middle.** At 35 m radius that gives the inner lane about 46 m. Fill the gap with a widened pavement, a pump and a mounting block, no taller than 1 m.

---

## E. Cross-sections

Offsets are metres from the **road's edge** (4.5 m from the middle), then height. This is how the profiles are written.

**Street, both sides:**
`[0.1, 0.03], [0.25, 0.13], [2.7, 0.16], [3.0, 0.18], [20, 0.25]`

**Market place, sea side:**
`[0.1, 0.03], [0.25, 0.13], [2.4, 0.16], [22, 0.3], [40, 0.4], [50, -4], [75, -20], [95, -32], [120, -44.5]`, then as the boulevard.

- The boulevard's sea side starts to fall at 22 m [C]. Houses behind the market place need flat ground to about 36 m, so this profile holds level to 40 m.
- The market place must be on the sea side, because the hill side's near land rows only reach 20 m [C].

**Setback of the sea-side fronts through the market place**, from the road's middle:

| At | 200 | 205 | 225 | 245 | 265 | 285 | 305 | 320 | 330 |
|---|---|---|---|---|---|---|---|---|---|
| m | 7.2 | 26 | 24 | 19 | 15 | 12 | 10 | 8 | 7.2 |

**Clearances**
- Ground-floor walls at 7.2 m. At the pinch 6.3 m, which is the planner's minimum corner distance [C].
- Two jetties of 0.45 m bring the top floor to 6.3 m. At the pinch allow **one** jetty of 0.4 m, so 5.9 m.
- Nothing overhangs the carriageway (4.5 m) or the 5.5 m barrier. Underside of the first jetty at 2.6 m or more.
- Barrier stays at 5.5 m. Register ground footprints with the planner and check jetties separately.

---

## F. The houses

| Item | Build it at |
|---|---|
| Front width | 5 to 9 m, mostly 6 to 7.5, a few 4.5 |
| Depth | 9 to 12 m |
| Storey heights | 2.7 / 2.55 / 2.35 m [I, no source found] |
| Floors | two 45 %, three 55 %; three round the market place and bends |
| Jetty | 0.40 to 0.50 m per floor, on about 70 % of timber fronts |
| Roof pitch | 52° gable to the street, 48° eaves to it |
| Timbers | studs 0.16, corner posts 0.22, sill beam 0.26 high, braces 0.20 m |
| Panel spacing | square 0.95 m; close 0.42 m |
| Upper windows | 1.7 × 1.0 m in 4 lights, sill 0.95 m above the floor |
| Shop windows | 1.35 m high, sill 0.75 m; door 0.95 × 2.05 m |
| Chimney | brick, 0.7 × 0.9 m, 1.1 m above the ridge, two clay pots |
| Lean | 0 to 2° sideways, 3° on two chosen houses |
| Ridge sag | 0.10 to 0.20 m in the middle |

**Mix along the street**
- 60 % brown or silver oak on cream, ochre or pinkish panels.
- 20 to 25 % dark timber on white, never three in a row.
- 15 to 20 % brick Georgian or plain plastered fronts, standing flat with no jetty.
- Half gables to the street, in runs of 2 to 4 so the saw-tooth reads. Neighbouring ridges differ by 0.4 to 1.2 m.
- **Ground floors:** 45 % shop, 30 % house door and small window, 15 % passage or arch, 10 % blank with a bench or barrel.

**Lean.** Shear the upper floors sideways and leave the ground floor upright. At 2° the eaves move about 0.27 m, so neighbours in a run must share a direction or have the gap filled. Never lean a house further toward the road.

**On the slope.** At 8 %, a 7.3 m house steps 0.58 m. Keep each plot level and step house by house, using the terrace helpers in `england.js`. Add a stone plinth up to 0.6 m and one or two door steps.

---

## G. Landmarks

1. **Market hall (224–240 m).** 16.4 × 8.6 m, long side to the road, front posts 8.2 m from the road's middle.
   - Posts: 16, each 0.38 m square on a stone block 0.6 m square and 0.45 m high.
   - Beam underside 3.2 m, upper room to 5.9 m, ridge about 10.5 m.
   - Curved braces drawn as two straight pieces. Square panels on the long sides, herringbone on the end facing the narrow street.
   - Open ground floor with setts; you see right through it. Two or three trestle tables and crates.
2. **Town gate (110–145 m).** On the inside of the bend. Two round sandstone towers about 5 m across and 8 m high, a room over the arch, tile roof. The arch is 2.6 m wide and 3 m high, over the footway only.
3. **Inn with coach arch**, opposite the hall. Three gables, 14 m wide, close-studded. Arch 3.0 m wide and 3.2 m high into a dark yard. Hanging picture sign, no words.
4. **Corner house (618–644 m).** Three storeys, jettied on two sides, with a diagonal beam and a carved post at the corner.
5. **Church** at the head of the top street. Reuse `church` with `spire: true`. Stand it 25 to 30 m back and visible from 680 m on. Stone, not timber.
6. **Alms-houses.** One low row of 6 doors, 28 × 8 m, brick with timber gables.
7. **Butter cross or pump** in the wide end of the market place. Three stone steps and a shaft, under 4 m.
8. **Alleys.** Four or five, 2.5 to 3.5 m wide, with setts and one lamp. Two on the sea side show water, one on the hill side frames the spire.

---

## H. Ground, signs and small things

- **Carriageway:** dark asphalt with patches. White centre dashes, double yellow edge lines. No yellow lines across the front of the market place.
- **Kerbs:** pale stone, 0.13 m high. **Pavement:** large grey-buff flags with a darker line at the house foot.
- **Market place floor:** setts in a warm grey, two flat drainage bands. Draw them as large facets in 3 or 4 tones, not single stones.
- **Signs:** hanging boards on iron brackets at 2.8 to 3.6 m, 0.7 × 0.9 m, with pictures only (boot, key, sheaf, fish, swan). Painted fascia boards with invented names at most.
- **Within 10 m of the car:** bench, barrel planters, pump, mounting block, bollards at the pinch, crates, sacks, one phone box. Only the game's own cars parked, in the market place, front out.
- **Lighting:** lanterns on wall brackets at 3.2 m, reaching out 0.6 m, every 20 to 24 m on alternate sides. Free-standing columns only in the market place.

---

## I. Colours (proposed, none sampled)

| Part | Hex |
|---|---|
| Brown oak | `#5a4a3c` `#6b5a48` |
| Silver oak | `#7a6b58` `#8a7f70` |
| Dark painted timber | `#241f1c` |
| Cream panels | `#e6d7b4` `#efe6cf` |
| Ochre panels | `#d9b878` |
| Pinkish panels | `#dcc3a0` |
| Under the jetty | `#3a3028` |
| Clay tile | `#96573f` `#8a4f3a` `#a0634a` |
| Brick | `#8e4a36` |
| Stone slate, plinths, hall blocks | `#9a9080` |
| Pots, glass, lit window, ironwork, doors | the existing English values |

- The toon shading darkens shaded walls a lot [C], so choose panels lighter than looks right.
- Check ochres and any greens against the autumn colour step.

---

## J. Drawing timber cheaply on flat facets

1. **Plaster box first.** One flat colour per floor, with each floor its own box stepped forward.
2. **Flat strips for most timber.** One quad each, 0.03 m in front of the plaster. They get no ink line, because ink needs two faces meeting at more than 24° [C]. Colour contrast draws them, which is right: inked studs would be a mess.
3. **Real boxes only where ink should fall:** sill beam, corner posts, jetty brackets, gable edge boards, hall posts.
4. **The jetty is the money shot.** A dark quad underneath, floor-beam ends every 0.55 m, a bracket at each end.
5. **Stack the layers** at 0.026, 0.030, 0.034, 0.05 and 0.06 m (stud, rail, brace, window, window bar) so nothing flickers.
6. **One panel grid per house.** Windows fill whole panels, so a stud never crosses glass. Braces run from the corner post down to the sill.
7. **Distance.** A 0.16 m stud is about 2.5 pixels at 40 m and 1 pixel at 100 m at 720p [M]. Beyond about 60 m, drop window bars and beam ends, and swap close studding for a wider spacing or a mid tone.
8. **Vary by rule, not by hand:** width, floors, gable or eaves, pattern, panel colour, timber colour, lean, ground floor. Refuse any house that matches either neighbour on three or more.

---

## K. Triangle budget

| Item [M] | Triangles |
|---|---|
| Near house, 3 floors, square panels | 452 to 475 |
| Near house, 3 floors, close studding | 500 to 523 |
| Near house, 2 floors | about 300 |
| Far house | 138 to 186 |
| Hall with 16 posts | 806 |
| Georgian house, one | about 1,820 |
| Church with spire | about 4,320 |
| Lamp column | 625 |

**Estimate for the whole zone** [I]:

| Part | Triangles |
|---|---|
| About 180 front-row houses at 480 | 86,000 |
| 60 back-row houses at 150 | 9,000 |
| 8 Georgian fronts | 15,000 |
| Hall, church, gate, inn arch, alms-houses | 10,000 |
| Ground, lanterns, small things | 15,000 |
| **Total** | **about 135,000, or 120 per metre of road** |

The boulevard's Georgian terraces alone run at about 7,900 per 24 m on one side, or 660 per metre for both [M]. Draw calls stay low if everything goes into the chunk's existing solid, line and glow batches. Suggested ceiling: 4,500 per 24 m chunk, landmarks excepted.

---

## L. Code: reuse, and what is new

**Reuse:** `church`, `georgian` (`houses: 1`, `style: 'brick'`), `door`, `sash`, `steps`, `bench`, `phone`, `pillar`, `finger`, `parkCar`, the terrace stepping in `england.js`, glow and light-pool helpers, and the flags in `pavement.js`. `casement` and `stack` exist but are internal to `english.js`.

**New:** a file such as `src/world/market.js` holding `timber()`, `hall()`, `gate()`, `innArch()`, `bracketLantern()`, `hangingSign()`, the setback table and the sequence. **`holloway.js` is the best pattern to copy**: a parts table by distance, a scripted tight bend, and a reversible layout.

**Places in `src/world/world.js` to wire** (line numbers as of today; the file is changing, so search by name):

| Line | What |
|---|---|
| 414, 428 | `DECK`, `pickE`: when the zone comes up |
| 479–510, 551–559 | road shape; tunnel and bridge spacing |
| 656 | `ENG_KINDS` |
| 726 | barrier distance; England's 5.5 m is right |
| 801 | height list |
| 844 | **hit kind: return `'house'` here.** England defaults to `'stone'`, and only rock, concrete, house and bank pull the chase camera in |
| 947–982 | land profiles |
| 1097, 1132 | town weight and flat land |
| 1189 | bridge style |
| 2403 | no overhead poles |
| 2545–2574 | lamps |
| 3782 | place names |

**Other files that test for `'boulevard'`:** `pavement.js` 40, `paint.js` 178 and 204, `shingle.js` 102, `bridge.js` 204, `tunnel.js` 85, `asphalt.js` 128, and `england.js` 40, 93, 103, 286 and 365.

---

## M. Night and seasons

- **Night.** About 1 window in 3 lit, small and warm, more upstairs than down. Bracket lanterns throw short pools. Two lamps hang under the hall so its posts stand black against light: this is the night picture. The inn is the brightest front. The church is dark except its door lamp.
- **Winter.** Snow on roofs, sill beams and hall blocks, and a thin line on each jetty ledge. None under the hall.
- **Spring.** Blossom in the orchard at both ends.
- **Summer.** A few hanging baskets, about one house in six.
- **Autumn.** Creeper on two brick fronts, leaves in the gutters by the church.
- **Rain.** The setts and the road under the lanterns should shine most.

---

## N. Must not appear

- Tiered belfry, or any stack of shrinking roofs.
- Long low fronts with even lattice and deep eaves. Keep gables, diagonals, jetties and brick stacks in every view.
- A medieval arch over the 9 m road.
- Black-and-white on every house, or thin planks on a modern box.
- Plane trees, area railings, crescents, Bath stone fronts.
- Dry stone field walls or rows of thatch.
- Real town, shop or pub names; readable brand signs; invented parked cars; bunting everywhere.
- Houses leaning into the road.

---

## O. Risks

| Risk | What to do |
|---|---|
| Camera ends up inside a wall | Hit kind `'house'`; test at 5.5 m from the middle, both camera distances |
| Traffic hidden on the double bend | Fronts back to 10 m inside; check traffic speeds there |
| Fine timbers shimmer | Distance rule in J7; test at 1280 × 720 at speed |
| Strips flicker against plaster | Fixed layers in J5; test at the far edge |
| Every house a lit shop | Ground-floor mix in F |
| Looks like a toy or theme park | Limit dark-on-white; keep brick and plaster fronts; lean mostly under 2° |
| Audit flags the jetties | Register ground footprints only; separate jetty check |
| Gaps where the terrace steps | Plinths and party walls carried 0.6 m below the lower plot |
| Market place floats over the falling land | Level to 40 m from the edge; check chunk seams at 200 and 330 m |
| Handling change at the hill | Drive every car up and down at speed |

---

## P. Decisions for the owner

1. **Where it comes in.** I recommend it takes the **second** town position (`p === RB - 2`), so each English visit opens on the boulevard and closes on this one. Alternative: alternate the two by visit.
2. **Colour.** I recommend mostly brown oak on cream and ochre. The alternative is the stronger black-and-white postcard look.
3. **Width.** I recommend 14.4 m with one 12.6 m pinch. Going to 16 m is easier to drive but loses much of the squeeze.
4. **Reversible layout.** I recommend yes.

---

## Q. Still needs photographs

No photo has been studied for this brief, and the owner's standard is dozens. Needed, with guessed Wikimedia Commons categories (not checked):
- Ledbury Market House, from below and end on: *Market House, Ledbury*
- Wyle Cop up and down, and Mardol: *Wyle Cop, Shrewsbury*
- Weobley and Pembridge streets: *Weobley*, *Pembridge*
- Undersides of jetties and corner posts: *Jettying*
- Tile roofs, ridges and stacks from above: *Church Lane, Ledbury*
- Ludlow Broad Gate, Warwick West Gate
- Any street at dusk and in rain
- Colour samples of oak, limewash, tile and brick in flat light

---

## R. Not found, not verified

- **Not found:** a measured lean angle; a sourced storey height; exact sizes of Thaxted, Wymondham and Titchfield halls; the width of Chester's Eastgate arch; proof of the often-repeated nine-foot jetty clearance rule.
- **Search extracts only:** Historic England's list and British Listed Buildings.
- **Would not load or read:** the Warwick gates page of the county history, one York survey page range, Wikipedia's Rye Landgate page, a Colchester timber-frame PDF, one poster shop page and one university site.
- **Not tested in the game:** the road, profiles, camera, traffic, ink, shadows and frame rate. The trial houses used the game's own builders outside the game.
- **Proposals, not facts:** storey heights, colour shares, setbacks, hall heights, gate size and all colours.

**Working files**, all in `/private/tmp/claude-501/s/698970227014/scratchpad/timber/`. The folder is temporary; copy out anything worth keeping.
- `/private/tmp/claude-501/s/698970227014/scratchpad/timber/scripts/house.mjs`: trial house and hall, a usable starting point
- `/private/tmp/claude-501/s/698970227014/scratchpad/timber/img/sheet.png`: the four test views
- `/private/tmp/claude-501/s/698970227014/scratchpad/timber/scripts/st2.py`: street widths

## P. What the photographs show (29 December 2026; 30 looked at, in `refs/market-town/`)

Places: Ludlow Broad Street and the Feathers, Shrewsbury (Ireland's Mansion, Hill's Lane, Fish Street), Tewkesbury, Ledbury, Pembridge, Lavenham, Warwick.
**Where this differs from the brief above, this section wins.**

1. **Street level is not timber.** Nearly every front has a different ground floor: painted shop fronts (cream, pale blue, dark green),
   white-painted brick, bare brick, or a stone plinth. Timber starts at the first jetty. A black tarred foot 0.3 to 0.5 m high runs along
   house after house.
2. **Slope is taken at the foot.** Floors and jetties are level per house; the shop front's lower panel (stall riser) gets taller downhill,
   from about 0.3 to 0.9 m on one front. Each house steps against its neighbour by a hand to half a metre, so the jetty lines are a staircase.
   Doors have one to three stone steps, or none at the high end.
3. **Panels are bigger and fewer than you think.** Storeys are two panels high, one mid rail. Close studding: gap about equal to twice the stud.
   Braces are what make it: big V or X pairs at the corners and beside windows, often straight, 45 to 60 degrees.
4. **Jetties**: 0.3 to 0.5 m, a heavy moulded beam (about 0.3 m), round beam ends under it like teeth, dark shade beneath. One or two, not always.
5. **Gables to the street come in pairs and threes**, on bays that stand out 0.5 m, with thick carved edge boards and a **tall thin spike**
   at the point (1 to 1.5 m). Those spikes make the skyline.
6. **Half of the houses are long and low with the eaves to the street**, roofs far bigger than walls, sagging, with small gabled dormers.
7. **Windows fill the width between posts**: rows of 3 to 6 tall leaded lights, dark, on brackets; first floors can be nearly all glass.
   Leading reads as a fine pale grid only within 20 m.
8. **Bracket lanterns, hanging signs with a scrolled iron arm, flower baskets, window boxes** on about one house in three.
9. **Neighbours clash on purpose**: a three-storey stone or brick Georgian front beside a low timber one. The step in height can be 5 m.
10. **Roofs**: small clay tiles, dark brown-purple with red patches and moss at the foot; bright red ones are the exception. Edges wavy.
11. **Chimneys** are big orange-red brick stacks at the gable end or behind the ridge, 1.5 to 2.5 m clear, with 2 to 5 clay pots.
12. **Exposed gable ends** show the full frame: tie beam, collar, queen posts, two big braces. Side walls are usually plain cream or white.
13. **Timber paint**: black dominates in Shrewsbury and Tewkesbury, brown in Ludlow, silver grey on restored houses. All three in one street is honest.
14. **Pembridge's hall** is a low open shed, 8 thick crooked posts with braces and one hipped stone-slate roof: simple, and it reads at once.
15. **Road**: patched dark asphalt, double yellow lines tight to a low pale kerb, flags or red-brown brick paving; setts only in the square and lanes.
16. **Church Lane**: cobbles, a church spire exactly at the end, two wooden bollards, houses leaning in from both sides.

### Sampled colours (middle value of a patch, as photographed)
| part | colour | photo |
|---|---|---|
| brown timber | `#584638` | broad-1 |
| tile (Ludlow) | `#595152` | broad-1 |
| tile (Shrewsbury) | `#8c898f` | shrews-2 |
| brick stack | `#fab776` | church-2 |
| brick wall | `#94755c` | lav-0 |
| silver oak | `#686869` | tewk-0 |
| black timber | `#2c3037` | ludlow-1 |
| pink limewash | `#b27c6f` | lav-0 |
| flags | `#90918d` | feathers-2 |
| setts | `#79787c` | ireland-0 |

(White and cream panels, moss and red tile were judged by eye: `#eee9dd`, `#e4dcc4`, `#6f7440`, `#9a5a44`.)

## P2. The second batch (18 more photographs)
- **A town gate** (Warwick's Eastgate) stands beside the road on its own paving: a big square tower, a pointed arch, a clock, battlements. The road goes past it.
- A row of brick fronts (Broad Street) among the timber; a house raised over the pavement with stone steps and a rail along it.
- Pembridge's hall: hipped roof, 8 posts, tables under it. A corner house with oriels stacked one over another. Carved edge boards with spikes.
- Cream panels between brown timber; creeper on brick; a covered alley under an upper floor; white square dormers.
- The Feathers: three bays, lozenge panels, a balcony, flower baskets.

## As built (29 December 2026)
- **Way through**, about 1.2 km: hedged lane, the gate tower beside the road, a close with the church, a narrow place where the fronts lean in, the market place widening to one side round a hall on posts, a lower street, out past alms-houses. Mirrored on every other visit. In the pause menu's places as MARKET.
- **Files:** market.js (layout, land, colour), markethouses.js (houses), marketworks.js (lanterns, signs, gap walls), marketmarks.js (hall, inn, gate, alms-houses, stalls, street things), marketsigns.js (32 invented shop names, 8 picture signs, the inn's board).
- **Figures:** no holes in either way round; neighbours touch at most 0.6 m, shoulder to shoulder; nothing inside the barrier line; Japan's half of the world unchanged; building while driving through at most 13 ms a step, as elsewhere; about 770k triangles, 184 draw calls.
- **Looked at:** by day, at night, in snow at night, rain at night, spring, autumn, both directions, plain and mirrored, seeds 21 and 101.
- **Not looked at:** with traffic on the road, and the wet road's mirror.
