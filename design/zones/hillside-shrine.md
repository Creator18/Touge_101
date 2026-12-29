# Hillside shrine: torii, stone steps, hall (upgrade item 55)

Built 2026-12-28 (`src/world/shrine.js`, world.js). Researched 2026-12-28. The lanterns are `stone-lantern.md`, the Jizo `jizo.md`, the lay-by's shrine `wayside-shrine.md`.

## Built
Three kinds (a red row of gates up the stair, grey stone, bare logs), old mossy steps with rough side stones, hall, jizo, name pillar, foxes and banners at the red ones, undergrowth and two old cedars. Red about six in ten. Seen by day, night, winter and fall.

**Identity:** a red gate at the edge of dark trees, and through it a narrow stair of mossy stone going up, gate after gate, to something you cannot quite see.
**Not this:** a red goalpost in front of a clean grey staircase, with a brown shed in full view at the top.

## References (kept: `refs/hillside-shrine/`)
About 25 shrine pictures looked at (Kanazawa city's open archive, Library of Congress photographs around 1900, prints).

| picture | what to take from it |
|---|---|
| `red-gates-steps` (Ryukokuji, Kanazawa) | **the one to build from.** Six or so thin red gates one behind another up the stair, each smaller and higher; stair dark green-black with moss, edges worn round, brown leaves lying on every step, a pipe handrail; leaves close over the top; bright gap at the end |
| `red-gates-snow` (Yuwaku) | the gate itself: posts leaning inward, black feet, collar at the post's head, top beam in two layers with slanting cut ends turned up, short post in the middle; a small red hall 15 m behind; red rack of votive plaques; snow as a clean white line on each beam |
| `stone-steps` | worn grey steps with a low wall each side and a tall carved name pillar at the foot |
| `wide-steps` | a grander stair with stone side beams and a lantern each side at the top |
| Kanazawa shrine gate (non-commercial licence, words only) | orange-red gate with a grey metal-clad top, thick straw rope sagging between the posts with three tassels and white zigzag paper, standing right behind a road's kerb and hedge |
| Hakone, 1890 (rights unclear, words only) | on a mountain road: bare round logs, no paint, beam slightly bowed; a lantern on a stepped base each side; stone slabs across the path |

## What every real one does and ours doesn't (the brief)
1. **It is half hidden.** Trees stand right at both sides and meet over the stair. Ours stands in a cleared strip.
2. **The posts lean inward** (about 4 to 5 degrees) and stand on something: black band, stone ring.
3. **The top beam has two layers and rises at the ends**, ends cut on a slant. Ours is a straight bar with a flat black lid.
4. **There is more than one gate.** A row is what the eye follows uphill.
5. **The steps are old**: rounded noses, tilted slabs, moss on the risers, leaves in the corners, a stone beam or rough stones down each side.
6. **The hall has a roof bigger than itself**, sweeping forward over the steps, thin posts in front, a dark lattice, a rope with a bell.
7. **A stone name pillar** at the foot.

## Sizes
| thing | real | ours |
|---|---|---|
| gate opening against height | clear height under the lower beam about equal to the clear width | 2.2 wide, 2.64 high: near |
| lower beam sticks out past each post | about a fifth (of what length was not clear) | 0.45 m |
| a measured stone gate (Daita Hachiman, Tokyo) | posts 2.45 m long, 0.26 to 0.27 thick | 3.4 long, 0.30 to 0.34 |
| gate's stout to slender | about 1 : 9 | 1 : 10 |
| steps | rise 0.15 to 0.2, tread 0.3 to 0.35 (by eye) | tread 0.5, rise as the slope gives |
| small one-bay hall | about 1.5 to 2 m wide, 3 to 3.5 m to the ridge (from memory) | 2.3 x 1.9, 3.1 m |

Gate rules: search summaries of an architecture dictionary (JAANUS) and a survey report; the pages themselves were not reached.

## Colours (sampled: light / middle / dark)
| part | hex |
|---|---|
| red gate, shade of trees | `#7b484d` `#532728` `#391e17` |
| red gate, snow light | `#77262c` `#660d11` `#510f10` |
| orange-red gate, sun | `#bc6a54` `#ad593f` `#4c1f1a` |
| black foot | `#2f2e2c` `#232323` |
| mossy steps | `#4d4339` `#1f2817` `#13160f` |
| grey steps, sun | `#9f9fa1` `#605e5f` `#42413d` |

The real red is much darker than our `0xc93a26` in shade. Lit planes can stay near `#b8402c`; shade planes should fall to `#5a1a16`. **To start from:** steps `#6e6d60`, risers `#39402c`, stone `#8a867a`.

## Joints
| where | what happens |
|---|---|
| road edge to first step | gutter is lidded here (`lidded`), then a flat landing of slabs 1.5 to 2 m deep, leaves along its back |
| post to ground | black sleeve 0.4 m on a stone disc, moss round it |
| step to bank | side beam or rough stones, then ferns leaning in |
| stair to hall | small level court, stone edging, the hall on a base of 0.4 to 0.6 m |

## Kinds (`hash(ch('shrineKind'), k)`)
1. **Red row** (Inari): three to seven thin gates up the stair, small red hall. 2. **Stone and quiet**: one grey stone gate, wide old steps, brown hall. 3. **Bare wood** (Hakone): log gate gone silver, almost no hall in sight.
They differ in colour and number of gates, so all three read at speed.

## Driver's view
The gate, 3.4 m, is 37 px at 60 m, 74 at 30, 147 at 15. It stands about 7 m from the road's middle, so it leaves the picture some 10 m ahead. Posts 6 px at 30 m.
What counts, in order: **red against dark green; a second and third gate inside the first; dark stair.** The hall is read only as a roof shape.

## Wet, seasons, snow, night
Wet: steps black, shining edges. Autumn: leaves on treads. Snow: white caps on all beams and lanterns, stair one smooth ramp with a trodden line. Night: two lanterns lit, one lamp in the hall, otherwise dark: a good moment. Red's blue part must stay under 0x88 for the season shader.

## How others simplify it
Hiroshige's shrine prints looked at here use the gate as a flat dark frame cut by the picture's edge and one red patch behind. For us: silhouette first, no small carving.

## Today (world.js: `shrineSite`, "Shrines (shrineSite) whose foot is in this chunk")
Straight posts and beams, rope bar, about 19 slab steps 1.9 m wide, two unlit square lanterns, three Jizo, hall box with a gable roof, offering box. **Works:** the siting (gentle bend, wooded bank, clear of the rail), the foot-to-hall order, sizes of the gate. **Wrong:** the brief.

## Must not change
`shrineSite` and its seeds; the clear widths it checks (2.2 m each side at the gate, 2.95 at the lanterns); the audit boxes (gate 3.7 m high, grounds 2.95 half-width); the gutter's gap; `sr()` draws once for the Jizo side: keep it.

## Build brief, large to small
1. Trees and undergrowth right up to the stair, meeting above it (with items 36 to 42).
2. Gate builder `torii(kind, w, h)` shared with item 56 and the shore's: leaning 10-sided posts, two-layer beam in 5 pieces with rising ends, sleeve, disc, middle post, sagging rope of 6 pieces, paper zigzags.
3. More gates up the stair, each 5 to 8 % smaller, every 1.5 to 2 m, stopping short of the hall.
4. Steps: tread 0.36; each slab a tilted box with a chamfer on its nose, moss tone on risers, side stones; tread count follows from the slope.
5. Hall: forward-sweeping roof in 3 facets, two thin posts, lattice, rope, on its stone base.
6. Name pillar, leaves, a sagging red banner or two (kind 1).
About 2500 to 4000 triangles a shrine; there are few.

## Risks
Thin beams far away shimmer (0.22 m is 2.4 px at 60 m): keep beams at least 0.26. Steps at 0.36 m draw many ink lines: chamfers small, far steps merged. Gates over the stair cross tree crowns: clear a tunnel shape, not a strip.

## Questions for the user
1. Red row as the common kind, with stone and bare wood as rarer finds? 2. May the player's headlights and the two lanterns be the only light there at night?

## Not found
A dimensioned drawing of a small hall or gate; a photo of a shrine stair seen from a moving car's height.
Sources: [Kanazawa image archive](https://open-imagedata.city.kanazawa.ishikawa.jp/); [survey of shrine gates, 2023](https://hibizaidan.jp/asset/pdf/report/report_r05_14hamada.pdf) and [JAANUS](https://projects.mcah.columbia.edu/jaanus/node/2276) (search summaries only).
