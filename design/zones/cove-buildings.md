# Cornish/Devon cove buildings: build, position, inclination

**No project files edited.** Helper scripts and extracted texts are in `/private/tmp/claude-501/s/698970227014/scratchpad/bldtxt/` (measuring scripts `pos.py`, `pos2.py`).

**Tags**
- [S] source text read by me (Wikipedia list articles were read through a page-summarising tool).
- [X] search-engine extract only. Historic England and British Listed Buildings refuse automated reading, so I did not open them.
- [M] measured by me from the OpenStreetMap footprints and height tiles already saved for the existing sheet: 12 places, 2,129 buildings within 260 m of the harbours, 1,197 within 150 m.
- [D] scaled or read off a survey drawing.
- [E] my estimate or arithmetic.

**Limits of [M]:** the tiles have about 3 m pixels, so steps under about 0.5 m and wall faces are blurred. The 260 m set includes some modern houses. Slope at a house is the best-fit plane over a 15 m radius.

## Six findings that change the current sheet
1. **Real storeys are lower than 2.4 m.** 2 Church Hill, Port Isaac: ground floor at 50.28, first floor at 52.34, so **2.06 m floor to floor**. Ceilings are 2.00 m below and 2.1 to 2.2 m above, doors 1.76 to 1.84 m. [D] One building, but surveyed. ([statement, pp. 15-16](https://docs.planning.org.uk/20240220/5/S8E33WFGKRR00/d9wr1wknyt8cxa7y.pdf))
2. **The upper floor meets the ground behind.** In the same house the rear alley is at 52.17 to 52.66, level with the first floor. Behind it a stone wall holds ground at 54.44 to 54.94, **about 2.2 m higher**. [D]
3. **Rows run along the contour more strictly as slope increases** (table in B). On gentle ground they face any way.
4. **Hips are common, not 1 in 8.** About 37 of Mousehole's 92 listed entries have a hip, half-hip or one hipped end (my count). [S] ([list](https://en.wikipedia.org/wiki/Listed_buildings_in_Mousehole)) Boscastle harbour: most roofs hipped. [S] ([appraisal](https://map.cornwall.gov.uk/reports_conservation_areas/Boscastle.pdf))
5. **About 1 in 6 Mousehole entries has outside steps to a first-floor door** (about 16 of 92, my count). [S] This supports the sheet's figure.
6. **Terraces are irregular.** The median rise from one house to the next uphill is 2.2 to 6.2 m by village, not a constant 5.2 to 5.5 m. [M]

## A. BUILD

**Size**

| item | figure |
|---|---|
| frontage, depth | 3.4 / 5.2 / 9.3 m (10th/50th/90th, Polperro); depth 5 to 6 m [M, existing sheet] |
| 2 Church Hill | front wing about 4.0 m wide; whole plan about 11 m deep, in two builds [D, assuming 1:50 at A3; door widths agree] |
| plan type | one room deep, one or two rooms wide: 4 Roscarrock Hill [X](https://historicengland.org.uk/listing/the-list/list-entry/1291076), Willy Wilcox [X](https://historicengland.org.uk/listing/the-list/list-entry/1160726), one-room pair at Ten Steps [X](https://historicengland.org.uk/listing/the-list/list-entry/1161152) |
| storeys | Polperro mostly 2 or 3, some 4 near the harbour, many single-storey sheds in The Coombes [S](https://map.cornwall.gov.uk/reports_conservation_areas/Polperro-Conservation-Area-Appraisal.pdf). Mevagissey core map tags: 94 two-storey, 70 three, 15 one, 3 four [M] |
| eaves [E] | two storeys 4.2 to 4.8 m; three 6.3 to 7.2 m; add 1.8 to 2.2 m where a cellar shows |
| ridge above eaves [E] | 5.5 m deep at 35 / 40°: 1.9 / 2.3 m. Two-storey ridge about 6.2 to 7.1 m |

**Roof**
- **Pitch:** 35 to 40° at Polperro, gabled or hipped. [S] The only thatch pitch found was about 50°, from Suffolk. [X](https://www.midsuffolk.gov.uk/documents/d/asset-library-54706/roof-coverings-traditional-materials-repairs-and-detailing-guidance) No separate figures for scantle, rag or Welsh slate: use 35 to 40° for all slate [E].
- **Scantle slate:** small pieces 305 mm down to 203 or 152 mm long, courses shrinking to the ridge. Rag slates are much larger, some two feet square. [S] ([SPAB note](https://www.spab.org.uk/sites/default/files/SPAB%20Technical%20advice%20note-Slating%20in%20South%20West%20England.pdf))
- **Edges, same source [S]:**
  - One or two courses of big slates at the eaves, throwing water clear where there is no gutter. Eaves overhang 50 to 75 mm; verge about 50 mm over a mortar fillet, no bargeboard.
  - Exposed verges may be weighted with bedded stones or bricks (St Ives).
  - Hips are mitred, sometimes with a mortar roll; ridges are usually clay tile.
  - Cement-slurried roofs are typical of the region, though only a repair.
- **Boscastle:** several roofs bitumen-coated. [S]
- **Dormers:** the local type is a **half dormer breaking the eaves with a single raking (lean-to) roof** and slate cheeks. Gabled dormers with glazed cheeks belong to later villas. [S] ([Port Isaac appraisal](https://www.portwennonline.com/files/Port-Isaac-CAA-endorsed-2008.pdf); Boscastle)
- **Gable or eaves to street:** both occur. Boscastle's upper village has a striking row of gable-fronted houses. [S]
- **Outshuts:** single-storey, plus small pitched roofs on sides and backs. [S] (Boscastle; Port Isaac)

**Walls**
- **Rubble:** rear wall 0.55 to 0.6 m, ground-floor front about 0.35 m, timber-stud upper front about 0.15 m at 2 Church Hill. [D] Use 0.55 to 0.6 m generally, so windows sit 0.15 to 0.3 m deep [E].
- **Cob:** typically about 0.6 m [X](https://irep.ntu.ac.uk/23408/1/192471_Sustainable%20earth%20walls%20to%20meet%20the%20building%20regulations.pdf), on a stone plinth 0.3 to 0.45 m high [X](https://www.scribd.com/document/721331209/Building-Regs-Pamphlet). Cadgwith walls claimed up to 4 ft (weak source). [X](https://www.cornwalls.co.uk/cadgwith)
- **House-wall batter:** not found. Use 0 to 2° lean on old gables only [E].
- **Slate hanging:** on the exposed face, very often **above the ground floor only**, with a strong outward kick at the bottom edge. At corners slates run slightly past the neighbouring face. [S SPAB] Port Isaac examples: 13 and 15 Middle Street, 50 Fore Street. [X] Mevagissey: 7 and 9 Cliff Street, three storeys, jettied. [X](https://historicengland.org.uk/listing/the-list/list-entry/1290237)
- **Mixed walls in one house:** 2 Church Hill has rubble, a stuccoed wing, one brick-patched side and one slate-hung side. [S]
- **Tarred plinth:** the Ship Inn, Mousehole. [S]
- **Quoins:** granite in the west. At Port Isaac brick dressings are early, because brick arrived as ship's ballast. [S]

**Openings**
- **Measured at 2 Church Hill [D]:**

| window | sill above floor | height | width |
|---|---|---|---|
| ground-floor shop | 0.86 m | 1.09 m | about 1.07 m |
| first-floor sash | 0.69 m | 1.35 m | about 0.78 m |
| rear | 0.58 m | 0.84 m | - |

- With storeys this low, upper window heads sit almost at the eaves. Some Mousehole windows break above them. [S]
- **Heads:** timber or stone lintels on earlier houses, slate or brick arches later. [S Boscastle]
- **Pattern:** irregular on earlier houses, regular on later ones. [S Port Isaac] Two-window fronts are common.
- **Doors:** plank doors, a flat slate hood on iron brackets, few true porches. [S Port Isaac]

**Chimneys**
- Polperro stacks narrow upward. [S] Port Isaac stacks are mostly brick with clay pots, a few slatestone. 5-7 Church Hill has an outside brick stack corbelled out **above** the ground floor. [S]
- Early Boscastle houses have large stone stacks projecting from the front or gable. [X](https://historicengland.org.uk/listing/the-list/list-entry/1273649)
- **No stack sizes found.** [E]: stone 0.9 to 1.1 m square, brick 0.6 × 0.9 m, 0.9 to 1.4 m above ridge, pots 0.3 to 0.45 m, on gable ends and party walls.

**Cellar houses**
- St Ives survey: a distinct local type, fish cellar on the ground floor, home above, **outside stair**. [S](https://www.cornwall.gov.uk/media/ee1kwbt1/st-ives_report_main2.pdf)
- Variants at Mousehole [S]: upper floor on granite posts over an open ground floor (1 and 2 Wesley Square); three storeys jettied over an open ground floor (Abbey Place); three houses round a court with three outside stairs (16-20 Duck Street).

**Gutters:** eaves were often gutterless; now cast iron or plastic, with downpipes on the front. [S/D]

**Yorkshire contrast:** pantiles, stone copings and kneelers, taller one-bay houses. [S](https://en.wikipedia.org/wiki/Listed_buildings_in_Fylingdales) Never use kneelers in the Cornish version.

## B. POSITION

**Which way they face [M]** (party-walled rows, all 12 places)

| ground slope | row within 30° of contour | diagonal | straight up the slope |
|---|---|---|---|
| 0-5° | 44 % | 28 % | 28 % |
| 5-10° | 58 | 13 | 30 |
| 10-15° | 53 | 23 | 23 |
| 15-20° | 68 | 19 | 14 |
| 20-25° | 78 | 5 | 16 |
| 25-32° | 86 | 0 | 14 |

- Single buildings are looser: above 20°, about 65 % have their long side along the contour and 25 to 35 % run up the slope, gable to the drop.
- **Rule:** above 20°, eaves to the sea for 4 in 5. The rest are rows on a climbing lane or end-on single houses. Avoid diagonals above 20°.
- Polperro's appraisal agrees: streets largely follow the contours, and buildings face the harbour or the road. [S]

**Slope and density [M]** (150 m circles, 12 places)

| slope | buildings per hectare | ground covered |
|---|---|---|
| 0-5° | 41 | 22 % |
| 5-15° | 23-28 | 21-23 % |
| 15-20° | 23 | 14 % |
| 20-25° | 17 | 13 % |
| 25-32° | 11 | 8 % |
| over 32° | 5 | 4 % |

- **Median slope under a house in the core:** Polperro 21°, Clovelly 21°, Runswick 19°, Robin Hood's Bay 16°, Boscastle 15°, Staithes 15°, Cadgwith 14°, Mevagissey 14°, Coverack 12°, Port Isaac 9°, Mousehole 7.5°.
- 98 % of houses stand on ground under about 34 to 37° even in the steepest places. **Stop building at 35°.**

**Distance to the lane [M]** (nearest wall to lane centre, core medians): Staithes 0.9, Robin Hood's Bay 0.9, Clovelly 1.3, Mevagissey 1.6, Polperro 1.8, Mousehole 2.1, Port Isaac 2.2, Boscastle 3.6, Coverack 4.6, Cadgwith 5.3 m. In the tight villages the wall **is** the lane edge. Port Isaac has almost no pavements. [S]

**Alleys**
- Called drangs or opes at Port Isaac. Squeeze-Belly Alley is about 18 in (0.46 m) at its tightest. [X](https://visitcornwall.com/places/port-isaac) The rear alley at 2 Church Hill is about 0.9 to 1.1 m wide, cobbled, falling about 7 %. [D]
- Some pass **under** a room: Brook Cottage, Port Isaac [S]; 89 High Street, Clovelly [X](https://historicengland.org.uk/listing/the-list/list-entry/1104492).
- Stepped paths, end to end: 12 / 22 / 39 % (10th/50th/90th, 103 paths). [M]

**Tiers [M]** (from each house straight uphill to the next, core)

| place | clear gap 10/50/90 % | rise 10/50/90 % |
|---|---|---|
| Robin Hood's Bay | 1.4 / 3.5 / 18 m | 1.4 / 2.8 / 6.4 m |
| Clovelly | 2.2 / 5.0 / 32 | 2.1 / 5.2 / 20 |
| Mousehole | 1.5 / 5.0 / 20 | 1.2 / 2.2 / 4.7 |
| Polperro | 2.0 / 6.5 / 26 | 2.9 / 5.4 / 15 |
| Mevagissey | 2.0 / 8.0 / 31 | 2.0 / 5.4 / 13 |
| Port Isaac | 2.8 / 14 / 33 | 2.1 / 4.3 / 8.9 |

The long tail is gardens and rock. Use 2 to 4 tiers [E], pinching together and spreading apart, never a constant pitch.

**Where nobody builds**
- Valley sides too steep and left wooded (Polperro). [S]
- Port Isaac: steep fields behind Church Hill and south of Rose Hill, the stream strip, the cliff edge. The flat valley floor was packed first; the cliff sides came later, in the 19th century. [S]
- Cliff streets are thinly built on the seaward side, so views open there. [S]

**Special buildings**
- **Fish cellars:** at the harbour corners, irregular plan round a yard (Port Isaac). [S]
- **Inns:** where the main street meets the harbour. The Golden Lion is three storeys plus attic, among the largest buildings. [S]
- **Chapels:** up an alley with a gable facing across the village (St John's, Polperro), or above the fish cellars at the foot of the hill (Roscarrock Hill, 1836-7), with a cellar below and **two flights of steps** up. [S]
- **Rocket house:** beside the approach road, Boscastle. [S]
- **Coastguard terraces and villas:** higher or on the headland, regular fronts, bays and dormers aimed at the sea, while older cottages tuck into the bank for shelter. [S Port Isaac] Large detached houses with balconies off Talland Hill. [S]
- **Lifeboat house:** no new siting figures found.

## C. INCLINATION

**Across the slope: rise over a 5.5 m deep house [E, arithmetic]**

| slope | rise front to back | answer |
|---|---|---|
| under 5° | under 0.5 m | one level; one or two doorsteps |
| 5-10° | 0.5-1.0 m | floor cut in at the back, 2 to 4 steps at the front |
| 10-18° | 1.0-1.8 m | half-buried rear wall, or a low cellar showing downhill |
| **18-25°** | **1.8-2.6 m** | **a full storey: upper door at the back, or an extra storey below** |
| 25-35° | 2.6-3.9 m | full storey plus a retaining wall behind, narrow area or alley between |

**Patterns with real examples**
1. **Rear wall is the retaining wall.** 2 Church Hill's ground-floor rear walls hold up the hillside. [S] Willy Wilcox Cottage backs onto rock. [X]
2. **Two storeys to the upper lane, three to the drop.** Manor House, North Cliff, 5 and 7 Church Hill (Port Isaac); Hillside (Polperro).
3. **One storey to the street, two or three to the garden:** noted as general in Port Isaac. [S] Corner Cottage and East Cottage, Mousehole. [S]
4. **Raised forecourt:** a flagged platform on a rubble wall in front of the door, cellar door in the wall below. Clovelly 107 and 108, 23, 85, 97 and 98. [X]
5. **Upper floor entered straight from the road.** Marine Terrace area, Boscastle: built into the hill with the second storey at road level. [S]

**Along the frontage**
- **Row gradient, core median and 90th percentile [M]:** Clovelly 19.5 / 48 %, Port Isaac 11 / 24, Robin Hood's Bay 9 / 22, Mousehole 6 / 14, Polperro 5 / 20, Mevagissey 4 / 20.
- **Ground step between neighbours [M]:** median 0.3 to 0.7 m in most villages, 90th percentile 1.0 to 1.9 m. **Clovelly 1.6 m median, 4.3 m at the 90th.**
- **Rule [E]:** step = lane gradient × frontage. For 5.2 m: 5 % gives 0.26 m, 10 % 0.5 m, 20 % 1.0 m, 25 % 1.3 m. Floor, sills, eaves and ridge all move by the same step. Then add ±0.1 to 0.4 m to eaves and ridge, because houses were built separately.
- Below about 4 %, houses share a floor and the plinth or doorstep takes the fall.
- **At each step:** the uphill house shows a triangle or band of party wall above its neighbour's roof, with a mortar fillet where slate meets wall. The stack often stands on that wall [E].
- **Foot of the wall:** walls run into the ground and the lane slopes across them, with no visible level skirt [E]. Exception: Beadle and Downhill Cottages, Robin Hood's Bay, on a **stepped plinth**. [S]
- **Doors:** 0 to 3 steps on gentle lanes; five at Shirley House, Robin Hood's Bay [S]; full flights of 9 to 12 to an upper floor [E].
- **Row ends:** the downhill end shows a full gable, often one storey taller, a natural place for the cellar door or outside stair. Mixed ends are normal, such as Florence Place, Mousehole: one end hipped, one gabled. [S]

**Bends and corners**
- Corners are **cut away at ground level with the upper floor jettied over**, to widen the road: 1 and 2 Church Hill, the Harbour Shop, the fish cellars, 32 Fore Street (Port Isaac). [S]
- Clovelly 43-44: rounded corner holding the basement door. [X](https://historicengland.org.uk/listing/the-list/list-entry/1165041)
- The Birdcage, Port Isaac: polygonal hipped house on the slope. [S]
- Adjoining houses turn a median of 1 to 7°, mostly under 10°, with occasional right-angle returns. [M] On a curve, keep each front straight and make plans wedge-shaped. The surveyed plan has no two parallel party walls. [D]

**Street gradients**

| street | figure |
|---|---|
| Clovelly High Street | 20 % official [X](https://www.clovelly.co.uk/?p=171); 17 % average with 30 % maximum in a cycling source [X](https://roadcyclinguk.com/sportive/ten-uks-steepest-climbs.html/7); 25 % over 30 m [M] |
| Talland Hill, Polperro | 21 % average, 33 % steepest 30 m [M] |
| Church Hill, Port Isaac | 31 % steepest 30 m [M]; 26.8 % maximum, crowd-sourced [X](https://bikeclimbs.com/climb/united-kingdom/england/cornwall/port-isaac/port-isaac-church-hill-to-st-endellion) |
| Rose Hill; Back Hill, Port Isaac | 21 % each [M] |
| Cliff Street; Polkirt Hill, Mevagissey | 24 %; 18 % [M] |
| New Road, Robin Hood's Bay | 23 % [M] |
| Lansallos Street, Polperro | 5 % average, 13 % steepest [M] |

**Retaining walls**
- **Material:** local slatestone; vertically coursed on New Road, Boscastle. Port Isaac's Pentus Wall holds up the road, takes in a natural outcrop, and has stores cut into the cliff below. [S]
- **Heights:** 2.2 m measured behind 2 Church Hill. [D] General [E]: 0.6 to 1.2 m garden walls, 1.8 to 2.5 m behind houses, 3 to 5.5 m only under roads and quays.
- **Thickness (dry stone):** 0.45 m for a 0.9 m wall; 0.9 to 1.2 m for a 1.5 to 1.8 m wall in poor or loaded ground. [S](https://conservationhandbooks.com/dry-stone-walling-introduction/retaining-walls-and-stone-hedges/retaining-walls/)
- **Batter:** about 1 in 6 in general guidance [X]; Cornish hedges about 1 in 4 at the foot, easing to vertical. [X] Mortared village walls look nearer 1 in 10 to 1 in 20 [E].

**Steps and gardens**
- Slatestone with slate treads, or granite; simple iron rails. Port Isaac has cobbled steps with an iron rail fixed to the Golden Lion. [S]
- One Mevagissey flight tagged with 21 steps climbs 4.3 m, about 0.2 m a riser. [M, weak] Use rise 0.18 to 0.21, going 0.26 to 0.30 for house stairs; long treads of 0.6 to 1.2 m on stepped lanes [E].
- Front gardens are tiny and walled (Middle Lane, Dolphin Street). Larger gardens lie behind, steep and terraced. [S]

## D. Named buildings

PI = Port Isaac, P = Polperro, M = Mousehole, C = Clovelly, RHB = Robin Hood's Bay.

| building | facts | slope answer |
|---|---|---|
| 2 Church Hill, PI | about 4.0 × 11 m; floors 50.28 / 52.34; gabled slate [D] | cut in; first floor level with rear alley; 2.2 m wall behind |
| 5-7 Church Hill, PI | slate-hung, corbelled brick stack [S] | 2 + basement to hill, 3 to Middle Street [X](https://britishlistedbuildings.co.uk/101115094-5-and-7-church-hill-st-endellion) |
| Manor House, PI | slate-hung side and garden faces [S] | 2 to Church Hill, 3 to garden |
| North Cliff, 5 Roscarrock Hill, PI | weatherboard and slate [X](https://historicengland.org.uk/listing/the-list/list-entry/1129882) | 3 to harbour, 2 to road |
| 4 Rose Hill, PI | hung harbour face [X](https://historicengland.org.uk/listing/the-list/list-entry/1115056) | 2 to road, 2 + basement below |
| Hill Cottage, 9 Rose Hill, PI | 2 storeys, 4 windows [X](https://historicengland.org.uk/listing/the-list/list-entry/1115055) | cut in; ground also rises to one side |
| Old chapel, Roscarrock Hill, PI | 1837, rubble, hipped [S] | cellar below, two stone flights up |
| Hillside, Talland Hill, P | rag slate [X](https://britishlistedbuildings.co.uk/101329053-hillside-polperro) | 3 to harbour, 2 to road |
| Ten Steps and The Cottage, P | mirrored one-room pair [X] | over cellars; steps and retaining walls in front |
| Gull Cottage, P | two rooms, 2 storeys + basement [X](https://historicengland.org.uk/listing/the-list/list-entry/1140753) | flight up to the door over the store |
| Quay Road house, P | rubble, wide former cellar doors [X](https://historicengland.org.uk/listing/the-list/list-entry/1329087) | 3 straight up from the harbour |
| Captain's Cabin, P | 3 storeys [X](https://historicengland.org.uk/listing/the-list/list-entry/1140768) | main floor over cellars |
| Couch's House, P | scantle slate, gable to street, half dormer [X](https://britishlistedbuildings.co.uk/101140766-couchs-house-polperro) | street level |
| 107-108 High Street, C | flagged forecourt [X](https://historicengland.org.uk/listing/the-list/list-entry/1104496) | wall in front; basement door on the falling side |
| 43-44 High Street, C | 2 storeys, 3 windows [X] | basement appears to the right and rear |
| 45-47 High Street, C | [X](https://historicengland.org.uk/listing/the-list/list-entry/1104522) | built over the street; two steep stone flights |
| 4-8 Vivian Terrace, M | early 19th-century row [X](https://britishlistedbuildings.co.uk/101219351-4-8-vivian-terrace-including-6-brook-street-vivian-place-penzance) | stepped down the hill |
| Jamaica Cottages, M | 2 storeys, hipped [S] | basement on the low side only |
| Bayview, M | granite [S] | outside stair to central door, basement door beneath |
| Corner Cottage, M | hipped [S] | 1 storey to road, 2 to front |
| Corfingle pair, Portloe | rubble, slate [X](https://historicengland.org.uk/listing/the-list/list-entry/1141045) | 2 + basement each, stepping up |
| Rock Cottage, Mevagissey | half-hipped, 2 storeys [X](https://historicengland.org.uk/listing/the-list/list-entry/1211814) | on rock over the beach; rear door to road |
| Gallery Cottage, RHB | 2 storeys, 3 bays [S] | upper door by steps and a **bridge** |
| 1 and 2 Wesley Square, Staithes | 2 bays [S](https://en.wikipedia.org/wiki/Listed_buildings_in_Hinderwell) | 4 to river, 3 behind |

## E. What matters most, ranked (my judgement from the above)
1. Back of the house in the hill, front in the open: different storey counts front and rear.
2. Every house has its own floor, eaves and ridge height.
3. Lane slope sets the step; the ground line cuts across each wall at an angle.
4. Along the contour above 20°, mixed on the flat.
5. Walls right on the lane edge, 2 to 4 m between facing fronts.
6. Low storeys (2.05 to 2.3 m), upper windows tight under the eaves.
7. A retaining wall, then a narrow alley, then the next house.
8. Upper doors: outside stairs, short bridges, back lanes.
9. Cellar doors low in the downhill face.
10. Hips, half-hips and gables mixed in one group.
11. Thin roof edges: 50 to 75 mm, no bargeboards or deep soffits.
12. Fronts turning a few degrees, wedge plans, cut-away corners with jetties.
13. Packed on the low ground, thinning by 25°, almost nothing past 35°.
14. Slate hanging above the ground floor on the weather face; different faces of one house in different finishes.
15. Later villas and coastguard rows higher, more regular, facing the sea.

**Common mistakes:** level boxes on a visible skirt; one floor height for a whole row; a house resting on its uphill edge with air below; identical storeys on all sides; even terraces like stadium seats; rows running diagonally across a steep slope; a flat apron round every house; 2.7 m storeys; large evenly spaced windows; thick overhanging roofs; every roof gabled; a wide clear strip between house and road; Yorkshire kneelers or pantiles mixed in.

**Placement recipe [E]:** (1) sample the ground at the four corners; (2) set the main floor 0 to 0.3 m above the lane at the door; (3) extend all walls 0.5 m below the lowest corner; (4) if the back is over 1.8 m higher, give it an upper door and alley; (5) if the front drops over 1.8 m, add a cellar storey with a door; (6) in between, bury the rear wall and use steps; (7) take each neighbour's floor from its own door, never from the row.

## Not found
- Surveyed eaves and ridge heights; chimney sizes; house-wall batter; pitch by slate type; measured step rise and going; frontage widths from any written source.
- Conservation appraisals for Mousehole, Mevagissey and Portloe: the council register lists no document link. None is recorded for Clovelly.
- Coverack and Cadgwith list descriptions. The North York Moors appraisals exist, but that site refused reading before, so I left it.
- **Best next step for true roof heights:** the Environment Agency's 1 m surface and terrain height data, one subtracted from the other. I did not download it because it needs the owner's approval.

## What the photos show (studied 29 December 2026, `refs/cove-buildings/`)

How a house meets sloping ground, seen again and again:

- **Floors and eaves stay level; the foot takes the slope.** On a lane that climbs, the window
  rows and the gutter are level over one house and the tarred foot goes from about 0.2 m deep at the uphill
  end to about 1.2 m at the downhill end (mousehole-9). The next house steps up as a whole, with a clean
  vertical joint in wall and roof (mousehole-9, -13; meva-28, -35).
- **A door too high for the lane gets an outside stair** along the front: about 8 stone steps on a solid
  rubble base, small landing, thin black rail, the ground-floor window beside it (mousehole-8). A few
  steps square to the door do for a small difference (meva-17).
- **The low end shows an extra storey**: a cellar window or door below the main door's floor
  (mousehole-8, isaac-12). At the high end the lane may cut the lower window short (mousehole-11).
- **A house on rock sits on the rock**: the wall is built down onto an outcrop that is left showing at
  the lane (meva-10).
- **The path beside a drop has a wall**, waist high, rubble, plants hanging over its face (meva-8, -22).
- **A hill house has its own level shelf**: garden or flags in front, wall and hedge at the edge, steep
  bank below, scrub close behind (isaac-27, -45, -46).
- **Roofs in tiers**: fronts of one tier look over the ridges of the one below; ridges mostly run along
  the hill with a gable-on house breaking the line now and then (rhb-33, isaac-26).
- **Gaps are narrow**: 1.5 to 2 m flagged or stepped passages with a gutter pipe on each corner (mousehole-8).

How the houses look:

- Wall mixes: whitewashed rubble with a black foot; bare granite or slate rubble with dressed
  corner stones; whole front hung with grey-khaki slates; smooth painted render; **stone or white below and
  painted boards or render above, the upper part standing out 0.1 to 0.2 m** (meva-8, -10; mousehole-10, -12, -17).
- Boards are cream, salmon or mustard; one house in a row at most. Window surrounds are black, white, or a
  strong blue-green (mousehole-9, -12, -15).
- Hipped roofs have a thick red-clay hip line (mousehole-15); roofs carry moss (dark green) or orange lichen.
- Stacks stand at the gable and on the party line, brick over white render, one or two pale pots.
- Every front has a gutter line and a pipe from eaves to foot, black or white.
- Pots and tubs of plants stand along the foot, on cobbles between wall and lane.

## What was wrong with ours (first pass)

1. Hill houses stood on raw grass: no cut, no shelf, no wall, no garden, no steps.
2. Big blank gables with no window, slate hanging, stack or roof edge.
3. Every house in a row at one floor level with the same eaves, although the lane climbs.
4. Retaining walls ragged, in green and brown patches, with no coping or parapet.
5. No gutters, pipes, tarred foot, verge or ridge detail; windows flat on the wall.
6. Hill bare grass where the real one is dark woodland down to the back walls.
7. No passages or stairs between houses, so nothing showed how people get up the hill.
