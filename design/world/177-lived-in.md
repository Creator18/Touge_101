# 177. Lived in: places where someone is at home

The owner's words: the towns and villages "are seeming pretty dead to me even when there is traffic". No people walking about; the places must feel as if someone lives there.

Sections 1 to 7 are the research, written before anything was built: the code was read for them, not run. What is built since is in section 8.

How to read it: **Read** = on the page linked. **Snippet** = only the search result or abstract was seen. **Seen** = in a photograph. **Inferred** = my own conclusion.

## The short answer

- The places already hold many signs of life: pots, washing, tables, bicycles, parked cars. What they lack is **change**.
- Each window, shutter, shop, table and sheet is set once by its seed, and stays so at 8 in the morning, at 3 at night, in rain and in snow.
- All lit windows brighten together in one 30 second step, and then none of them changes until morning.
- A village with everything set out and nothing ever altered reads as a place people have left. That is the feeling described. (Inferred.)
- So the first money goes on windows that come on and go off one by one, then smoke, washing that comes in, shutters that open and close, and sound. More clutter comes last.

## 1. What is there now

Files are in `src/world/` unless another folder is given.

### The clock everything hangs on

| What | Where | Effect |
|---|---|---|
| Four parts of the day, 150 s each, 30 s blend; a day is 10 minutes; a new season each morning | `climate.js:33`, `:110-127` | There is no hour, only four states |
| `lamps`: morning 0, day 0, evening 0.15, night 1 | `climate.js:42,46,50,54` | For two minutes of evening the windows sit at 15 %, then all rise together |
| `lamps` also rises in fog and storm | `climate.js:238` | Good; keep |
| One uniform (`uRetro`, called `uLamps` in shaders) drives every window, sign and glow | `world.js:155,178` | One number for all: nothing can differ |
| Wind, stronger in rain and storm | `climate.js:240-242` | There to use; cloth and house steam do not read it |
| Groups shown only after dark, or hidden in winter | `world.js:4215` | The pattern for things that come and go already exists |

### Place by place

- **Japan, city.** There: Windows drawn in the shader, about 1 flat in 4 or 5 lit, offices in runs (`city.js:47-69`); shops of five types, lanterns, awnings (`:127-143`). Changes:
  Glow only. Missing or wrong: Any timetable; shop shutters by hour; half-drawn curtains.
- **Japan, town.** There: 30 % of panes lit (`town.js:72`), air-con, meters, washing (`:73-79`), pots, aerials, bicycles, carports. Changes: Ramen stall after dark (`:286`,
  `world.js:3909`). Missing or wrong: Washing hangs out at night, in rain and in snow.
- **Japan, paddy village and tea.** There: Paper windows glow (`house.js:23`), firewood (`:254`), drying racks, scarecrows, egrets (`paddies.js:249,282,288`). Changes: Farm smoke
  and bath steam (`house.js:29-41`, `world.js:3843`), rice in the wind. Missing or wrong: Smoke drifts one fixed way, not with the wind; nothing hung at the eaves.
- **Japan, fishing harbour and port.** There: Nets, coils, flags on boats (`harbour.js:98,128`), works plumes and flame (`works.js:191-209`). Changes: Plumes, blinking lights,
  small things that flutter round lamps (`harbour.js:36-37`). Missing or wrong: Gulls; homes that differ from sheds at night.
- **England, boulevard and villages.** There: Panes on or off by seed (`english.js:23`), washing and vegetable beds at cottages (`:180-200`), phone and pillar boxes. Changes: Glow
  only. Missing or wrong: **No smoke from any chimney**; blinds; bins; milk, post, cats.
- **England, market town.** There: Stalls, hall, tubs, pump (`market.js:172-175`), flower boxes (`markethouses.js:35-42`). Changes: Glow only. Missing or wrong: Stalls stand full at
  midnight and in snow.
- **England, cove.** There: Pots, crates, nets (`coveworks.js:144-165`), a pub nearly all lit (`:89`). Changes: Glow, boats. Missing or wrong: Gulls and smoke, both planned in
  `fishing-cove.md`, not built.
- **England, mill valley.** There: Mill and terrace windows (`millworks.js:21`), sheep (`moor.js:299`). Changes: Glow only. Missing or wrong: Smoke planned in `mill-valley.md:175`, not
  built; sheep are still.
- **Riviera, perched village.** There: 52 % lit (`perchworks.js:21`), shutters open or shut by seed, cafe tables (`:101-108`). Changes: Glow only. Missing or wrong: Shutters that answer the
  hour; washing in the lanes; pots on sills.
- **Riviera, sea front and corniche.** There: Awnings, balconies, chairs, parasols (`frontworks.js:28-39,84-126`). Changes: Beach cloth goes in winter (`world.js:3527`). Missing or wrong:
  Parasols stay open at night.
- **Greece, rim village and sea front.** There: 40 % lit (`rimworks.js:23`, `quayworks.js:22`), doors, jars, tables, bougainvillea, kiosk. Changes: Glow, pools. Missing or wrong: Shutters
  by hour, washing, scooters, cats.
- **Greece, Mani towers.** There: Slits 36 % lit (`maniworks.js:20`), jars and seats (`:52`). Changes: Glow only. Missing or wrong: Little; it should stay quiet (section 2).
- **Greece, slate villages.** There: 24 % lit (`slateworks.js:57`), bulbs under the plane tree (`:105`). Changes: Glow only. Missing or wrong: Smoke, wood stacks by the door.
- **Greece, olive hills and town by the ruins.** There: Shutters, tables, crates, nets, hives (`oliveworks.js:59-99`). Changes: Glow only. Missing or wrong: Nets and crates do not follow
  the harvest month.
- **All.** There: Parked cars never leave (`parked.js`); moving traffic. Changes: Traffic. Missing or wrong: **No sound of a place**: audio has rain, wind, thunder, trains, a crossing bell
  and cars (`src/audio/audio.js:13,357`).

Searched for in `src/world` and not found: TV flicker, satellite dishes, letterboxes on houses, scooters, cats, dogs, hens, gulls, swallows, carp streamers,
persimmons, wheelie bins, half-drawn blinds, washing that moves.

## 2. Findings

### What tells people a house is lived in

- **Read.** A Tokyo city survey of empty houses judged by: no nameplate, shutters closed, no curtains, post piled up or the slot taped, meters stopped, washing or none, weeds,
  abandoned cars and bicycles.
  [Musashino City](https://www.city.musashino.lg.jp/_res/projects/default_project/_page_/001/017/307/kodate-2.pdf)
- **Inferred.** Turned round, that is our list: curtains, a washing line, a tended door, a light at the door, a car that goes out and comes back.
- **Read.** An artist's guide for anime backgrounds treats laundry as a symbol of daily life; two or three towels can save a lonely picture, and the number of futons tells how many
  live there.
  [Clip Studio](https://www.clipstudio.net/oekaki/archives/160628)
- **Read.** The same series gives each flat a different set of things, and varies the air-con units.
  [flats](https://www.clipstudio.net/oekaki/archives/151775), [houses](https://www.clipstudio.net/oekaki/archives/160219)
- **Read.** Good background painters drew weeds and ordinary trees exactly, not as filler. [Totoro](https://animationobsessive.substack.com/p/defining-the-world-of-my-neighbor)

### Why a good-looking town reads as dead

- **Read.** A guide to game cities names uniformity and the lack of any routine or its traces.
  [Game Developer](https://gamedeveloper.com/design/a-beginner-s-guide-to-crafting-video-game-cities)
- **Snippet.** Film set decorators build up the history of whoever lives there, in layers. [NPR](https://www.npr.org/2013/02/21/172487286/for-film-set-decorators-tiny-details-count)
- **Snippet.** One game sold an empty English valley with the small personal details of its residents. [PlayStation](https://blog.playstation.com/?p=159802)
- **Inferred.** That valley is *meant* to feel abandoned. Belongings alone say "they were here"; something changing says "they are here".
- **Snippet.** Planners count doors: one or two premises per 100 m is a passive street; closed fronts make it dull.
  [Seattle study](https://issuu.com/gehlarchitects/docs/565_seattle_pspl/58), [ground floors](https://thecityateyelevel.com/stories/close-encounters-with-buildings/)
- **Seen.** Four Japanese home streets at night, lit by cold street lamps, with no house window lit: real streets, and they look deserted. Lamps do not bring a street to life; windows do.
- **Seen.** Arachova by day: parked and moving cars, all shutters closed, and it reads as dead but for one balcony of geraniums. This is exactly the owner's complaint, in a photograph.
- **Seen.** Oakham at night: every window lit in the same cold white. It reads as an office. All lit alike is as wrong as all dark.
- **Seen.** One closed grey shutter with weeds under it reads as abandoned. A row of shutters each at its own angle reads as lived in (Menton, Castellane).
- **Seen.** Sapporo flats: identical bays made into homes by five futons, a net, a reed blind, a dish, hangers, a curtain half drawn. A few bays are bare, which makes the others believable.

### Windows at night

- **Read.** One maker of a procedural city found that few windows should be truly black, that lit ones should be both scattered and in groups, and that small colour differences
  bring them to life.
  [Shamus Young](http://www.shamusyoung.com/twentysidedtale/?p=2954)
- **Snippet.** House lighting follows daylight and the number of people at home and awake. [Loughborough
  model](https://repository.lboro.ac.uk/articles/journal_contribution/Domestic_lighting_a_high-resolution_energy_demand_model/9567218)
- **Seen.** Fira at night: a black hill with many small separate warm points of differing strength, one turquoise pool, one bright arcade, very few white lights.
- **Read.** TV light follows the cuts of a film; random colours look false. [Adafruit](https://learn.adafruit.com/fake-tv-light-for-engineers/overview).
  **Snippet.** A patent for a fake TV uses still periods of varying length. [US7719435](https://patents.google.com/patent/US7719435)
- `town-house.md:83` already says most houses are dark, with one or two windows, and the porch lamp brightest. Keep that; change *which* ones.

### What reads at speed

- **Snippet.** Something that starts to move draws the eye and may suggest a living thing. [Abrams and Christ](https://pubmed.ncbi.nlm.nih.gov/12930472/).
  Others dispute how general this is. [Franconeri and Simons](https://visualcognition.psych.northwestern.edu/publications/FranconeriSimons_Motion.pdf)
- **Read.** At driving speed, signs and spacing must be large; fine detail is for walkers. [Gehl](https://www.asla.org/news-insights/conversations-on-landscape-architecture/jan-gehl)
- **Snippet, road-safety leaflets only.** Useful field of view is about 100 degrees at 40 km/h and 40 degrees at 100 km/h.
  [example](https://santabarbaraca.gov/sites/default/files/2026-08/08_Speeding_Narrows_Your_View.pdf)
- **Inferred, from our camera.** The lens is 45 degrees and opens to about 58 at speed (`index.html:229,1492`). On a 720-line picture a thing `s` metres high at `d` metres is about
  870 s/d lines at rest, 650 s/d at speed.

| Thing | Height | Distance | Lines at speed | Verdict |
|---|---|---|---|---|
| Lit window | 1.0-1.3 m | 50 m | 13-17 | Reads at any speed after dark, even at 2 lines, because it is bright |
| Smoke | 4-8 m | 200 m | 13-26 | Reads at any speed by day against hill or sky |
| Futons or sheets on a rail | 1.0-1.5 m, 2-4 m wide | 60 m | 11-16 | Reads to 80 km/h; at 120 only as a patch of colour |
| Shutter pair | 1.4-2.0 m | 50 m | 18-26 | Open or closed reads up to 80 |
| Flock of gulls, each 1.4 m across | 1.4 m | 100 m | 9 | Reads, because it moves |
| Parasol or awning | 2.5 m | 60 m | 27 | Reads at any speed |
| Scooter | 1.1 m | 30 m | 24 | Reads to 80 |
| Flower pot | 0.3-0.5 m | 30 m | 7-11 | Standing still and up to 40 only |
| Cat | 0.3 m | 15 m | 13 | Standing still only |
| Letterbox, meter, nameplate | 0.2-0.3 m | 15 m | 9-13 | Nearly wasted |

- **Inferred.** A house 20 m from the road, first seen at 120 m, is in view for about 11 s at 40 km/h, 5.5 s at 80 and 3.6 s at 120. One thing per house is all anyone takes in at speed.
- **Inferred.** So: light and motion for the fast driver; colour patches at first-floor height for the middle; small things only within 15 m of slow places (bends in a village,
  squares, lay-bys, junctions).
- **Seen.** Whole perched villages from across the valley (Coaraze, Peillon): no single trace can be made out. At that range only windows and smoke can speak.

### True and false, by country

**Japan**
- **Read.** Futons are aired on fine days from about 10:00 to 15:00. [Futon Tokyo](https://futontokyo.com/what-is-a-futon/cares-and-recommendations/)
- **Read.** Drying indoors is growing, above all among younger women, so not every balcony. [Panasonic](https://panasonic.jp/topics/2026/05/000001201.html)
- **Read.** Towns play a chime at dusk: 17:00 in winter and 18:00 in summer in [Suginami](https://www.city.suginami.tokyo.jp/s015/1539.html);
  16:00 from November to January in [Sagamihara](https://www.city.sagamihara.kanagawa.jp/kurashi/1026529/bousai/1008665/1008672.html).
- **Read.** Persimmons dry under the eaves from November into December. [Ministry of Agriculture](https://www.maff.go.jp/e/policies/market/dento_syoku/menu/korogaki.html)
- **Read.** Swallows nest at the eaves of houses and shops from about March to autumn. [Japan Up Close](https://japanupclose.web-japan.org/culture/c20210924_6.html)
- **Seen.** Carp streamers strung across a city street. Their dates (April to 5 May) and reed blinds in summer are general knowledge, not sourced here.

**England**
- **Read.** Bins go out from 18:00 the evening before, and come in by next day. [Oldham](https://www.oldham.gov.uk/putting_your_bins_out),
  [Norwich](https://www.norwich.gov.uk/bins-and-recycling/when-put-out-your-bins)
- **Read.** Roughly one home in ten has a wood stove. [Courthouse News](https://www.courthousenews.com/wood-stoves-heat-up-in-uk-as-households-hedge-against-soaring-costs/) So
  smoke from about one chimney in ten, in the cold months.
- **Seen.** Port Isaac: blinds at different heights and colours, one red door, a buoy by the step. The Albert at Hebden Bridge: the door stands open, curtains tied back, an awning,
  two chalkboards, flowers on the sills.
- **Seen.** London: overflowing bins and bags read as neglect, not as home.
- Wrong: washing on a Georgian front; smoke from every chimney in summer. (Inferred.)

**French Riviera**
- **Read.** Shutters close before the sun strikes and open at night in the heat. [SeLoger](https://edito.seloger.com/node/23127)
- **Read.** The angelus is rung about 7, 12 and 19, varying by parish.
  [Aleteia](https://fr.aleteia.org/2018/11/11/pourquoi-les-cloches-des-eglises-sonnent-elles-plusieurs-fois-a-certaines-heures-de-la-journee/)
- **Read.** Second homes are 17 % and empty homes 8 % of the region's housing, so about a quarter may honestly stay shut. [INSEE](https://www.insee.fr/fr/statistiques/8063078)
- **Read.** Washing at street windows is often banned by commune or building rules. [Tout sur mes
  finances](https://www.toutsurmesfinances.com/vie-pratique/a/etendage-du-linge-aux-fenetres-sur-son-balcon-dans-son-jardin-ce-que-dit-la-loi)
  So it belongs in back lanes of the old village, never on the sea-front hotels.
- **Seen.** Menton: about eight pots hooked on one house's shutters and sills, a row of pots on small yellow stools. Castellane: one balcony with ten planters, a reed screen,
  curtains tied back.

**Greece**
- **Read.** Summer quiet hours run from about 15:00 to 17:30. [To Vima](https://tovima.com/society/common-quiet-hours-in-effect-for-winter), [Greek
  Reporter](https://greekreporter.com/2024/06/04/the-once-sacred-greek-tradition-of-siesta-time/)
- **Read.** Vatheia in the Mani had 78 people in 2021 and is mostly abandoned. [Wikipedia](https://en.wikipedia.org/wiki/Vatheia) **The tower villages should stay almost dark.**
- **Read.** Olive nets are out from November into January. [Neos Kosmos](https://neoskosmos.com/en/179070/november-is-the-month-for-the-greeces-olive-harvest)
- **Read.** Swallows arrive about March. [Atlas Obscura](https://atlasobscura.com/articles/greek-swallow-songs)
- **Seen.** Corfu: washing across the lanes between second and third floors, sheets filled by the wind. Metsovo: capped chimneys on every roof, scooters against a rail, pickups.
  Areopoli: one small red car beside ruined walls is enough to say someone is there. Cats on doorsteps and walls.

## 3. The traces, country by country

Sizes marked * were measured against known things in a photograph or are common sizes; none was measured on site. Colours marked + were sampled from the photographs named in
  section 6; the rest are my choices for our palette.
Hours are real hours; section 4 says how to fit them to a 10 minute day. "Reads to" is the highest speed at which it is noticed.
Seasons: pinks with much blue turn green in our summer shader and leafy greens turn in autumn, so man-made things need the ever-green material or other hues.

### Japan

| Trace | Size (m)* | Colour | Hour | Season, weather | Where | Reads to |
|---|---|---|---|---|---|---|
| House window, lit | 1.6 x 1.1 | `#ffb060`, `#ffd28a`, 1 in 4 `#d8ecff` | 17-23, few to 1 | All; earlier in winter and storm | Ground floor first, upstairs after 20 | 120 |
| Porch lamp | 0.2 | `#ffdca0` | 17-22 | All | By the door | 80 |
| TV light | Whole pane | `#9fc4e8` to `#dfe9f2` | 19-24 | All | 1 lit home in 12 | 60 |
| Futons on a rail | 1.0 x 1.4 each | `#e2dad3`+, `#bdc9e3`+, `#c9a59f`+ | 10-15 | Dry, not winter storms | South balcony, over the rail | 80 |
| Washing on poles | 1.5-3 long, 0.6-0.9 drop | White, `#566761`+, pale blue | 8-17 | Dry only | Under the balcony roof | 60 |
| Reed blind | 0.9-1.8 x 1.8 | `#8f6531`+ | Day | June to September | Outside ground-floor window | 60 |
| Shop roller shutter | 2.7-5.4 x 2.5 | `#9aa3a6`, `#7f8f86` | Shut 20-9 | All | Shop fronts; never the convenience store | 100 |
| Bath and kitchen steam | 1-2 | `#f2f1ee` | 17-21 | Best in cold | Side wall vent, ramen shop | 50 |
| Farm smoke | 4-8 | `#d9dad8` | 6-8, 16-19 | Autumn, winter | Thatched ridge | 120 |
| Persimmon strings | 1.0-1.5 long, fruit 0.07 | `#d9692b` | Day | Nov, early Dec | Under farm eaves, rows of 5-10 strings | 60 |
| Carp streamers | 2-5 long | Black, `#c8402f`, `#3f6fae` | Day | Apr to 5 May, dry | Farm pole 6-8 high, river line | 100 |
| Vending machine | 1.0 x 1.85 | `#e6e7ef`+ | Night | All | Already there | 100 |

### England

| Trace | Size (m)* | Colour | Hour | Season, weather | Where | Reads to |
|---|---|---|---|---|---|---|
| Window, lit, curtain drawn | 1.0 x 1.5 | `#ffb968`, through curtain `#d98a5a` or `#c9b27a` | 16-23 winter, 21-23 summer | All | Front room first, bedroom last | 120 |
| Blind part down | 0.3-1.0 of pane | `#7f9bb7`+ shaded white, `#e8e4d8` | Day | All | Upstairs, each at its own height | 50 |
| Fanlight over the door | 0.9 x 0.4 | `#f0ede6`+ | 17-22 | All | Georgian and market-town doors | 60 |
| Chimney smoke | 3-6 | `#cfd2d4` | 7-9, 16-22 | Oct to Mar | 1 in 10; 1 in 5 in cove and mill valley | 120 |
| Wheelie bin | 0.58 x 0.73 x 1.07 | `#33403a`, `#2f3b4d`, lid `#6b4a33` | Evening to noon next day | All, one day in four | One per gate, in a loose line | 60 |
| Market stalls | 3 x 2.3 x 2.5 | As built | 8-16 | Not in snow or storm | Market place | 100 |
| Pub door open, lamp on | 1.0 x 2.0 | Inside `#ffb45e` | 12-23 | Shut in hard weather | Inn, cove pub | 60 |
| Washing line | 6-10 long, 1.8 high | White, `#8fa9c4`, `#b9534a` | 9-16 | Dry | Back gardens, cove terraces | 60 |
| Painted door | 0.9 x 2.0 | `#5b2b38`+, `#213154`+ | All | All | One in five differs from its row | 50 |
| Herring gulls | Span 1.3-1.5 | `#f2f2ee`, back `#9fa8ae` | Dawn to dusk | All | Cove roofs, quay, behind boats | 100 |

### French Riviera

| Trace | Size (m)* | Colour | Hour | Season, weather | Where | Reads to |
|---|---|---|---|---|---|---|
| Shutters closed or ajar | Leaf 0.5 x 1.6-2.0 | `#8e3437`+, `#7fa48c`, `#8fa3b0` | Closed 11-17 in summer and all night in winter | Heat, storm | Sunny side closes, shaded side stays open | 80 |
| Window lit behind open shutters | 1.0 x 1.7 | `#ffb766` | 19-24 | All | 1 or 2 per house | 120 |
| Light through closed slats | Strips 0.05 | `#e59a48` at a third | 21-24 | Winter | A few | 50 |
| Hooked flower pots | 0.25-0.35 | `#9b4b3b`+ pot, red and violet `#7e5693`+ | Day | Mar to Oct | Sills, shutters, balconies, 4-10 in a group | 40 |
| Cafe parasols and chairs | 2.5-3 wide, 2.4 high | As built | Open 9-22, folded after | Folded in rain and winter | Square, sea front | 100 |
| Shop awning | 3-5 wide, 1.2 out | As built | Out 9-19 | In for wind and rain | Shops | 100 |
| Washing in the lane | 2-4 long, 4-7 up | White, `#c65b45`, `#5f86ad` | 9-18 | Dry | Back lanes only | 50 |
| Chimney smoke | 3-5 | `#d6d7d6` | 17-22 | Dec to Feb | Perched village, farms, 1 in 12 | 120 |

### Greece

| Trace | Size (m)* | Colour | Hour | Season, weather | Where | Reads to |
|---|---|---|---|---|---|---|
| Window or door lit | 0.7-0.9 x 1.1-2.0 | `#ffae55`, `#ffc980`, few white | 19-1 summer, 17-23 winter | All | Small separate points, uneven strength | 120 |
| Terrace and taverna lamps | Bulb 0.08, string 6-12 | `#ffcf85` | 19-1 | Apr to Oct | Under plane tree, quay | 120 |
| Shutters closed | Leaf 0.45 x 1.4 | `#2f6f9f`, `#4f7f68`, `#baa78d`+ | 14-18 | Summer | Sea front, olive town | 80 |
| Washing | 3-6 long | White, `#3f79ab`, `#c94f3f` | 8-19 | Dry | Across lanes, flat roofs, under windows | 60 |
| Geraniums | 0.3-0.6 | `#9e5846`+ | Day | Mar to Nov | Balcony rail, painted tins by the door | 40 |
| Scooter | 1.8 x 0.7 x 1.1 | `#b8342c`, `#e8e6df`, `#3b5f86` | Gone by day, home at night | All | Wall end, quay, taverna | 80 |
| Chair by the door | 0.45 x 0.9 | `#3d76a8`, straw | 18-22 | Apr to Oct, dry | Beside doors in lanes | 40 |
| Stove smoke | 4-7 | `#d2d4d4` | 7-9, 16-23 | Oct to Apr | Slate villages 1 in 4, olive farms 1 in 10 | 120 |
| Stacked wood | 2-4 x 0.4 x 1.2 | `#8a6a4a`, ends `#c9a877` | All | High Oct, low Apr | Slate villages, under balconies | 60 |
| Olive nets and crates | 5 x 5 net, 0.5 crate | `#55704a` or black, `#3f79ab` | Day | Nov to mid Jan | Under trees by the road | 80 |
| Cat | 0.45 long, 0.3 high | `#c98b4a`, `#3a3836`, `#e9e4da` | Dusk, morning | Dry | Steps, walls, warm bonnets | Still |
| Mani tower, one light | 0.4 x 0.8 | `#ffae55` | 19-22 | All | One tower in eight, one lamp at a door | 120 |

## 4. Proposal, in order of effect for cost

All costs are estimates from reading the code. Rules kept: one merged mesh per chunk, shared materials, no new lights, no change to the number of lights, nothing rebuilt while driving.

**First, a shared hour (small; everything below uses it).** Add one uniform beside `uRetro`: an hour from 0 to 24, worked out from the four parts of the day so that the lively
  hours get the time.
Suggested: morning part = 6 to 10; day = 10 to 16; evening = 16 to 20; night = 20 to 6, of which the first 75 s are 20 to 23.
Online, it comes from the same shared clock, so all players see the same windows.

### Moves or changes

1. **Windows with their own hours**. Each pane gets a number (on time, off time, colour) compared with the hour in the shader. City: reuse its hash `h`. Others: a hash of the
  pane's place, or a spare channel. *Cost:* No draws, no triangles; a few shader lines.
2. **Chimney smoke** in England, Riviera, slate villages; all smoke bends to the wind. Japan's steam shader (`house.js:29-41`), with the climate's wind in place of the fixed +x.
  *Cost:* 1 draw per chunk that has it; about 400 triangles a plume.
3. **Sounds of a place**: dusk chime, church bell, crickets and cicadas, a distant dog, gulls, a radio from a window. Made in code like the crossing bell (`audio.js:357`); loud
  below 60 km/h, gone by 100. *Cost:* Nothing on the graphics card.
4. **Things that come in**: washing, parasols, market stalls, cafe chairs follow hour, rain and winter. One extra mesh per chunk, each thing shrunk to nothing in the shader by its
  own hours. *Cost:* 1 draw per chunk.
5. **Washing and awnings that stir**. Same mesh: bottom edge moves, top fixed, amount from the wind, almost still when calm. *Cost:* None beyond rank 4.
6. **Shutters and shop fronts by the hour**. Two states in the same mesh, one shrunk away; change only when far off or behind. *Cost:* About 20 triangles each.
7. **TV light** in 1 lit home in 12. In rank 1's shader: pale blue, sudden cuts every 1 to 6 s, some holds of 10 s. *Cost:* Nothing.
8. **Birds**: gulls in cove and harbours, swallows in Japan and Greece from spring. One small instanced mesh, wings moved in the shader; 8 to 20 birds near the car. *Cost:* 1 draw.
9. **Cars that go out and come home**, and English bins one day in four. Choose by the day's number when a chunk is built; never change one in view. *Cost:* Nothing.

How the windows should behave (rank 1). The figures are my judgement, to be tuned by eye; no source gave hourly shares.

| Hour | Homes with at least one light | Notes |
|---|---|---|
| 6-8 | 15-20 % | Kitchens; gone by full day |
| 16-18 | 10 to 35 % | One after another, a street takes two minutes, never a wave |
| 18-21 | 55-65 % | Mostly one or two windows a house; shops and inns full |
| 22-23 | 35 % | Upstairs now, downstairs going out |
| 0-5 | 5-8 % | One desk lamp, one bathroom, porch lamps |

- Evening must be stronger than today's 15 %: a lit pane should show at about half strength once its own time has come, whatever the street lamps do.
- Mix: 65 % warm, 15 % pale warm, 12 % cold white, 8 % tinted by a curtain. Strength from 0.45 to 1.0. In Greece and the Riviera fewer cold.
- In a third of lit panes a curtain or blind covers part: a flat darker shape with a straight edge, which suits the ink style.
- Now and then one pane within 150 m goes on or off as you pass: about one every 8 to 15 s in a village. Snap it, as a switch does; no fade.
- Totally dark houses: 1 in 8 in Japan and England, 1 in 4 on the Riviera, 7 in 8 in the Mani.

### Static

| Rank | What | Cost |
|---|---|---|
| 10 | **One bold sign per home, at first-floor height**: futons, planted balcony, reed blind, dish or painted door. Neighbours never have the same | 20-60 triangles each, in existing meshes |
| 11 | **Curtains by day**: half drawn, tied back, a blind at its own height, in the existing window shaders | Nothing |
| 12 | **Season things**: carp streamers, persimmons, reed blinds, wood stacks, olive nets in their months only | Group by season as `world.js:4215` does |
| 13 | **Scooters** in Greece and Riviera, bicycles in Japan, at places a driver slows | About 250 triangles, a few per chunk |
| 14 | **A cat on a wall**, still but for the tail, at squares and lay-bys | About 120 triangles |
| 15 | **Small things by doors** only within 15 m of slow road | Least effect; do last |

### Advised against

- **More clutter as the first step.** There is a good deal now and the places still read as dead; at speed it cannot be seen.
- **More windows lit, or all lit alike.** It reads as an office or a hotel. Variety and change matter more than number.
- **Everything coming on together.** That is today's fault.
- **Figures at windows or shadows on curtains** without the owner's word: close to the people he ruled out, and a repeated one looks false.
- **TV light in many colours or as a steady pulse.** It looks like an alarm.
- **Heaps of rubbish and overflowing bins.** They say neglect.
- **Cloth flapping in calm air, or all in step.** Worse than still cloth.
- **Washing on hotel fronts or Georgian terraces; flags and bunting everywhere.** False for the place.
- **A busy Mani.** Its silence is true. Give it one lamp and one car, and let the harbour carry the life.
- **New real lights, or anything rebuilt in view.** Breaks the cost rules, and changes must not be caught happening except a lamp being switched.

### Things to watch when building

- Cloth, smoke and shutters moved in a shader must follow the lift and shadow rules. Ink lines are made from the still shape, so moving cloth should have no ink line, or a painted edge.
- Far stand-ins of the same villages must use the same hour, or windows will jump where near meets far. I did not check the far versions.
- `world.js:1747` lights older paper windows by day too; the hour should govern them as well.

### Suggested order of work

1. The hour and the windows, in the Japan town and one perched or white village; look at 18:00, 21:00 and 2:00.
2. The same for all other places, with TV light and curtains.
3. Smoke everywhere with the wind.
4. Sounds.
5. Washing, parasols, stalls and shutters that come and go.
6. Birds, then one bold sign per home, then the rest.

## 5. Questions for the owner

1. The day lasts 10 minutes. May the hours be squeezed as above, so most of evening and night is spent in the lively hours?
2. Do you want sounds of places (chime, bells, birds, a dog), and should they give way fully to the engine?
3. Is a shadow crossing a curtain allowed now and then, or is that too near to people?
4. Are cats, hens and birds welcome? Only cats, gulls and swallows are proposed.
5. May the Mani villages and about a quarter of Riviera houses stay dark, as they really are?
6. Should festival things appear (carp streamers, Christmas lights in the cove and market town)?
7. Which place feels deadest to you? I would start there; otherwise with the Japan town and one Mediterranean village.

## 6. Photographs looked at

169 from Wikimedia Commons, nearly all on contact sheets and about ten at full size. Roughly 100 were of use; the rest were old prints, coats of arms, interiors or open sea.
They are kept outside the repository. Three files on Commons had first come from Geograph; they were served by Commons.

| Seen | Commons file |
|---|---|
| Japan, flats by day | Balconies of a Sapporo apartment building.jpg |
| Japan, old two-family house | 2 Tone HOUSE (25117816387).jpg |
| Japan, dark home street | The Quiet Sleeping-Blue Street.jpg |
| Japan, estate road at sunset | Heiwa Danchi (Public Housing) Kanoya 20210409.jpg |
| England, terrace lit all alike | 72-78 High Street, Oakham.jpg |
| England, cove houses | Around Port Isaac, Cornwall (461105) (9455426637).jpg |
| England, mill-town pub | Albert (2492980800).jpg |
| Riviera, lane with pots | Menton (54461127127).jpg |
| Inland Provence, balcony | Balcony France Castellane 2018.jpg |
| Riviera, perched village from afar | Peillon (Alpes-Maritimes).JPG |
| Greece, white town at night | Fira - panoramio - Emanuela Meme Giudic....jpg |
| Greece, mountain street | Arachova hoj03.jpg |
| Greece, washing in lanes | Korfu (GR), Korfu, Altstadt -- 2018 -- 1177.jpg |
| Greece, Mani | 20190508 326 areopolis.jpg |

## 7. Not checked

- The share of homes lit hour by hour in any country; the figures in section 4 are judgement.
- No good night photograph of a Riviera village or of ordinary English homes, and no photograph of chimney smoke, was found. Those rows rest on sources or judgement.
- Dates for carp streamers and reed blinds, and the use of wood stoves in the slate villages, are general knowledge.
- Shop hours are typical ones, not sourced by country.
- Frame time of anything proposed, and how today's villages look on screen.

## 8. As built

### The hour, and windows with their own hours (2 January 2027)

- **The hour**: `climate.js` works out 0 to 24 from the day's four parts, squeezed as section 4 proposes, and hands it on as `CL.uHour`. It comes from the shared clock, so everybody online should see the same windows (not tried with two players).
- **One set of rules** for all windows: `hours.js` (`ROOM`). A room is switched, never faded; nothing is rebuilt. Where somebody spends the evening the light comes on between 16 and 20 (earlier in winter, later in summer) and goes off between 21 and 1;
  one in eight of those stays on all night; a third have a light early in the morning. Of the other rooms one in ten is lit at bedtime. Shops and inns are lit from about 16 to 23. In fog or a storm some have a light on by day.
- **Variety**: lamp colour (two thirds as the house was built with, the rest paler, cold or behind a red curtain), strength, a curtain or a blind over part of about half the panes, by day too, and a television in one lit home in twelve (19 to 0:30).
- **Where**: all European places through harbour.js's `glow` (dark glass by day is a window; more than 1.5 m of it, lit, is a shop's or an inn's; panes side by side are one room's), Japan's town glass, paper windows and city towers (flats as homes, offices empty from six).
- Seven Japanese houses in eight have at least one room in use. The Mani's towers are nearly dark on purpose: 12 % of the slits, the rest never lit.
- **Looked at** (`build-zone/scripts/hours-sheet.js`: one place at several hours): England's market street, sea terrace and mill valley, an inn in the Riviera's firs, the Riviera and Greek sea fronts, Japan's city, town and farms, at 18:00, 21:00 and 2:00.
- **Not checked**: far stand-ins of villages (they may still go by the street lamps), the Mani and the rim village by eye, frame times.


### Smoke and steam with the wind (2 January 2027)

- **Chimneys with a fire** in England, the Riviera and Greece. Each kit says where its pots are (`D.smoke(u, v, w, share, size)`, harbour.js) and what share of them burn: 12 % of English stacks, 22 to 30 % in the cove and by the lake, 40 % in the mill valley, 12 to 15 % in the perched village and the vineyards (farms 30 %), 30 % in the slate villages, 60 % at the inns in the firs, 5 % on the sea fronts and the white rim.
  Lit in the cold months (all in winter, most in autumn, few in spring, none in summer), about 6 to 9 and 16 to 23, each at its own minute; a third keep the fire in all winter's day.
- **Drawn as the sky's clouds are**: twelve solid faceted lumps in a joined row, in the clouds' own colours of the hour (`SKY.lit`, `halfTone`, `dark`), swelling, bending with the real wind (`CL.wind`), then shrinking away. Never see-through. The first try, soft see-through blurs, read as smudges.
- **Japan's** thatched farms smoke from the gable morning and evening, all year, the same way; a bath's steam is a few thin strands.
- **An old fault found on the way**: since roads are banked (`lean`), every steam mesh had its bounds worked out again from the bare lump at the world's origin, so it was culled: no steam or farm smoke had been visible. It keeps its own bounds now and leans by its mouth.
- Triangles: 32 a lump, 384 a chimney; 25,000 in all around the paddy village.
- **Looked at** (`smoke-shot.js`: one plume close up; `hours-sheet.js` with `smoke: true`): England's lakeside, market and sea front, the Riviera's high farms and firs, a Greek slate village, a thatched farm and a bath, in winter and autumn, at 8:00, 13:00, 18:00 and 21:00.
- **Not checked**: a storm's wind, the cove, mill valley, perched village and vineyards close up, frame times.

### Things put out and taken in (2 January 2027)

- **How**: `B.out('wash', () => …)` (solid.js) keeps what is built in it apart, by habit; `outdoors.js` makes one mesh a habit for each piece of road and shows or hides it whole, so its lines and shadow go with it. Nothing changes in view: only more than 260 m off, or behind the camera; a clock set by hand changes all at once. Streets are up to 27 minutes early or late.

| Habit | Out | In for | Where |
|---|---|---|---|
| Parasols (tied up round the pole when shut) | 9 to 20 | Winter, rain, storm | The Riviera's hotel terrace and village square, Greek squares and quays |
| Café chairs (some left in piles when shut) | 8:30 to 0:30; winter 10 to 17 | Rain, storm | The same, and the café in the olives |
| Beach shades and loungers | 8:30 to 19:30 | Winter, rain, storm | The Riviera's beaches |
| Market goods and canvas (frames and boards stay) | 7:30 to 16:45 | Snow, storm | England's market street |
| Washing, two lots of neighbours | 8:40 to 17:35, 10:10 to 19 | Rain, a wet day, storm | Below |

- **Washing** is made by one hand (`pegged`, `underSill`): sheets, towels, shirts, trousers and small things, with gaps. Japan's balconies and the coastguards' gardens had some; new under upstairs windows in the perched village (never over the shop street), on the Greek houses up the hill and on their flat roofs, and on the olive farms' houses.
- **It stirs**: each piece swings from its line by `CL.wind`, its shadow and its ink line with it (the line has the same few lines of shader), almost still in calm air.
- Cost: on the Greek sea front 12 such meshes shown at a time, about 57,000 triangles, most of them chairs that were there before.
- **Looked at** (`hours-sheet.js` with `out`, `wash-shot.js`): England's market street, the perched village and its square, the Greek sea front, Japan's town, at 3:00, 12:00 and 22:00, and washing in a wind of 5 m/s.
- **Not checked**: rain, snow and winter by eye, the coastguards' gardens close up, frame times, a split screen (only the first camera decides what is in view).

### Shutters and shop fronts (done 2 January 2027)
Two more things on the same rules (`outdoors.js`: `leaves` for a window's pair of shutters, `roller` for a shop's).

| Habit | When | Where |
|---|---|---|
| Shutters to, the sunny lot | Summer 11:40 to 17:20 against the heat; every night 22:10 to 7:20; storm | The Riviera's sea front, perched village and vineyards, the Greek sea front, the olive farms |
| Shutters to, the others | Nights only: from 22:50 in summer, 21:25 otherwise, to 7:55; storm | The same |
| Roller down | 20:25 to 8:35 | About 60 % of the Riviera front's shops, half of the perched village's, Greek shops that are no café, shops in Japan's old capital (glass by day now, where a shutter was always down) |
| Awning out | 8:50 to 19:25; in for rain and storm | The Riviera's front and the perched village |

- The Greek cafés' canopies stay out: they serve until half past midnight.
- **Looked at** (`wash-shot.js` with `habit`, `hours-sheet.js` with `out`): the Greek sea front at 10:00, 14:00 and 23:36; the Riviera's sea front and the perched village at 10:00, 14:30, 23:30 and a winter's 18:30; the old capital at 12:00 and 23:00.
- **Not checked**: the vineyards' and olive farms' shutters close up, rain and storm by eye, frame times.
- **Found on the way**: since Greece opened, no road came to the Riviera's own sea front (zones/sea-front.md): every shore road it had a share in went to England or Greece. Put right the same day (world/r0-countries.md): the road from England to the Riviera is that front again. Looked at on seeds 3, 5 and 8, both ends; no holes in 342,000 points (seed 3, 16.7 to 17.5 km).

### Birds (done 2 January 2027)
`src/world/birds.js`. 36 photos looked at (`refs/birds/*.txt`, Commons; the pictures stay out of the repo).

| Bird | What the photos show | Where | When |
|---|---|---|---|
| Gull (span 1.4 m, drawn 1.6 times larger) | Head-on an M: arm up, hand down; white, grey back, black tips | Harbours and the cove always; most shore roads and the port; some on causeways, the red coast, the white rim, the lake | Daylight; not in hard wind or heavy rain |
| Black kite (1.5 m) | Flat wings, fingered ends, a pale patch before them, tail with a shallow notch; glides nearly all the time | 34 to 56 m over Japan's harbours, paddies and tea | The same |
| Swallow (0.33 m, drawn 0.55) | Scythe wings, dark above, white below, two streamers | Above the street in Japan's villages and towns, the perched village, slate villages, olives, the Cotswold and market towns | Spring and summer, daylight, no rain |

- A flock belongs to a spot on the road (every 180 m), each bird to its own wandering loop; the shader works out place, bank (from the turn itself), beat and glide from the time alone. They go in and come out only far off or behind the camera.
- **Nothing between car and camera:** gulls stay 12 m or more to the sea's side, kites far up, swallows above about 7 m.
- Real sizes were dots from a car, so gulls and swallows are larger than life. Speeds follow the wind-tunnel study of swallows (4 to 14 m/s, cheapest near 9; Park, Rosén and Hedenström 2001); **wing beats a second are set by eye**: the papers that measure them could not be read.
- Cost: at most one draw a kind, 70 to 102 triangles a bird, no shadows.
- **Looked at** (`bird-shot.js`): each kind close up; the cove, the harbour and the Riviera's front from behind the car. Out or in tested at 5:00, 11:00 and 23:00, in all seasons and three kinds of weather.
- **Not checked**: in motion at speed, frame times, a swallow's loop against the highest roofs. No birds sit on roofs or wires yet.

### Parked cars and bins that vary (done 2 January 2027)
- **Parked cars** (`isIn`, parked.js): four in ten seldom move; three in ten are mostly gone in working hours; three in ten mostly come by day. Worked out from the rule on 4,000 places: 71 to 85 % are there at any hour (before: always all), and about a quarter differ from one day to the next. Decided when a piece of road is made, far ahead, so none comes or goes in view. It holds everywhere cars stand, lay-bys and ports too.
- **Wheelie bins** (`bins`, outdoors.js) at the gates of England's Victorian terraces: each street has its own day in four, from 18:00 the evening before until noon. Most houses put out one or two, in green, navy or grey, some with a brown lid. A day is a season in this game, so at any time about a quarter of the streets have theirs out.
- The climate now tells the world which day it is (`CL.day`). With the time of day locked the day stands still, and so do these.
- **Looked at**: a boulevard's bins at 9:00 over four days. **Not checked**: the cars by eye at different hours, online (two players may see different cars parked), the cottages and coastguard rows have no bins.

### One sign of life per home (done 2 January 2027)
Each home has one thing big enough to read from a passing car, dealt along the street so that neighbours differ (`sign`, homely.js), and some have none: a street where every house shows something reads as a pattern.
- **Japan** (town.js): bedding over the balcony rail, planted boxes, washing, a reed blind (summer only), a dish; a small planted rail at an upper window where there is no balcony.
- **Greece's quay** (quayworks.js): planted balconies, washing, rugs over the rail. **Perched village** (perchworks.js): flower boxes on two houses in five.
- **England** (english.js): a door in a bold colour, a hanging basket or a flower box, on cottages and coastguard rows.
- Bedding, rugs and washing are out from 9:24 to 15:24 and never in rain, storm or on a wet day; flowers follow the seasons they had.
- **Looked at** at noon in summer: all four countries from the road, Japan's bedding, washing and plants close up; the quay in winter. No new errors.
- **Not checked**: what it costs in frame time; these things at night and in rain by eye (they follow the rules the washing was tested with); a dish and a reed blind close up.
