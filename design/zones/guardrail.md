# Guardrail, posts, reflectors (upgrade item 43)

Built 2026-12-28 (src/world/roadside.js, placed in world.js). Written 2026-12-28. The game was read, not run, for this sheet: look before building.

## Built
A pressed beam with two bulges on posts every 4 m, its section drawn by six faces of its own tone; white, some lengths weathered, zinc on about a quarter of the passes. Reflectors on stems over it, closer the tighter the bend, white on the driver's left and orange on the right; they throw the headlamps back at night. Ends curl off the road into a plate, with a striped board facing traffic. It stops at bridges, tunnels, crossings, towns, forests and in England. Not built: guard cable by the sea, ropes in snow.

**Identity:** one long pressed-steel ribbon with two bulges and a dark valley between them, held in front of short round grey posts,
its height never changing, bending with the road; every so often a small round reflector stands above it.
**Not this:** a flat white plank with its posts lost behind it.

## References (refs/guardrail/, authors, licences and links in credits.txt)
About 550 street-level frames (Nikko, Hakone, Izu, Okutama, Hiei, Hokkaido, Fuji, Noto) were gone through small; roughly 80 show a rail
[my count, by eye], 12 were kept and studied large. Six more pictures from Wada, Abo and Shomaru passes were already in the repo's verge
and paint research. All kept ones are from the driver's own height.

| file | shows |
|---|---|
| white-rail-grey-posts | the plain one: two bright bands, dark valley, posts darker, grass at the foot, line of the road beside it |
| yellowed-rail | the same rail gone cream and yellow-brown along both bulges; posts still pale |
| bend-rail-on-old-kerb-chevrons-behind | outside of a bend: grey rail, posts set in an old weedy kerb, chevron boards on their own posts behind |
| joint-sleeve-orange-bands | orange band on each post, an orange ball reflector on a stem, a plain sleeve where two rails meet |
| bolted-foot-posts | posts on small splayed bolted feet, a post every couple of metres, orange bands making a dotted line |
| outside-of-bend-round-reflectors | rail as a thin pale line under green, small round reflectors above |
| cut-end-red-orange-marker | the end facing traffic: short flat end piece, red-and-white marker with an orange bar |
| checkered-end-cover | the end wrapped in a red-and-white checkered cushion, yellow on top; leaning old board behind |
| double-beam-flared-end | two rails, one above the other, each with a big flat end plate; ochre top edge |
| guard-cable-over-the-sea | the other kind: pale thick end posts, thin posts, five ropes, sea seen straight through |
| night-rail-both-sides | headlights: the rail is the brightest thing on the road after the white line, posts glow too |
| night-string-of-reflectors | reflectors as separate white dots, going round the bend long before the rail can be seen |

## What every real one does and ours doesn't (the brief)
1. **It has a section.** Two bulges and a valley: from the car, light band, dark line, light band, dark underside. Ours is one flat face.
2. **It is higher.** The real beam's middle is 0.60 m up and its top 0.775. Ours runs 0.33 to 0.63, about 0.12 too low.
3. **There is air behind it.** The beam is held off the post by a bracket; from the car's height the post's round cap shows just behind the upper bulge. Ours is flat on.
4. **Posts are seen below the beam**, clean pale-grey uprights with grass or a kerb at the foot. Ours are there but stand taller than the beam.
5. **It has reflectors**: round ones on stems above the rail, closer together the tighter the bend. Ours has none, day or night.
6. **It ends.** A flat or rounded end piece, often with a marker. Ours is sliced off like a plank.
7. **It is joined**: a lap or sleeve every 4 m with bolt heads. Seen only close to.
8. **It ages in lines**: ochre along the upper edges, dirt in the valley, green at the foot. Never evenly all over.

## Real sizes
| part | size | source |
|---|---|---|
| beam, ordinary mountain road (grade C / B) | 0.35 m high, steel 2.3 / 3.2 mm, pieces 4.33 m long on 4 m posts | [maker] |
| beam's middle above the ground | 0.60 m, so 0.425 to 0.775 | [maker] |
| post | round tube 114 mm across, top at 0.70 m, domed cap | [maker] |
| post spacing | 4 m in earth, 2 m when set in concrete (a kerb, wall or bridge) | [maker] |
| bracket between post and beam | 70 mm wide, 300 long; the beam's face stands about 0.16 m in front of the post's middle [read off the drawing] | [maker] |
| strongest kinds | beam 0.50 m with three bulges; a round tube above it on the very strongest | [maker] |
| guard cable | 3 to 5 ropes of 18 mm, 0.13 m apart; posts every 6 m in earth, 4 m in concrete, top about 0.74 to 0.87 m | [maker] |
| pipe fence | grade C: rails of 49 mm tube, posts 114 mm every 3 m | [maker] |
| reflector (delineator) | round, 70 to 100 mm, 0.9 m above the road (national rule allows 0.5 to 1.0) | [Nagano], [MLIT 1984] |
| reflector colour | white on the left of the road, orange on the right and on medians | [Nagano], [MLIT 1984] |
| reflector spacing | 1.1 x root(R - 15), 40 m at most: 5 m up to R 50, 7.5 to R 80, 10 to R 125, 15 to R 245, 20 to R 405 | [Nagano] |

The road's left is the driver's left here (VAL when driving forward), so white dots run on his side. In the photographs both colours turn up on
both sides: many are two-faced. Do not agonise over it; white left and orange right is the rule and helps the driver read the road.

## Values and colours
Measured from the frames under grey or broken cloud, so they come out duller than in sun.

| part | dark | mid | light | to start from |
|---|---|---|---|---|
| white rail (Nikko) | `#5f5a57` | `#8b8986` | `#fdfaf0` in sun | bulge `#ecebe4`, valley `#a9a9a4`, underside `#85857f` |
| galvanised rail (Hakone, cloud) | `#3e4241` | `#676766` | `#82827e` | bulge `#b4b7b4`, valley `#7f8381` |
| yellowed rail, in shade | `#0d0b0a` | `#614d3d` | `#b8a07f` | a touch over the white: `#d8c9a6` on the edge strip only |
| posts | `#4f514e` | `#737b76` | `#818988` | `#a6aba8`, a clear step darker than the beam |
| old kerb under it | `#39392f` | `#48483c` | `#656456` | the verge's kerb as built |
| reflective band, orange | | | | `#f08a24` [by eye] |
| night, near | | `#977c77` | `#aeafab`, burnt out in places | let the headlamps do it |

National landscape guidance offers three quiet colours for scenic roads: dark brown (Munsell 10YR 2/1), dark grey (10YR 3/0.2), grey-beige
(10YR 6/1). As screen colours about `#38302a`, `#494846`, `#9b938a` [my conversion]. White is still what most people picture.

## Joints
- **To the ground:** three ways. Driven straight into earth, grass round it; set in the low concrete kerb; bolted on a small splayed foot on concrete.
  Ours already stands in the verge's kerb or turf: keep that.
- **Beam to post:** bracket behind the valley, bolt in the valley's middle. The post's cap is level with the middle of the upper bulge.
- **Beam to beam:** overlap at a post, laid so the free edge points away from traffic [by eye].
- **To a bridge or tunnel:** it runs on to the parapet's face, or stops against the portal wall. tunnel-portal.md asks for the second.
- **At its ends:** curves back away from the road in a short length, or a flat rounded plate. At a lay-by or shrine gap both sides get one.

## Kinds that differ in outline
| kind | where | reads as |
|---|---|---|
| W beam, white or bare zinc | everywhere in the hills | two pale bands |
| cable | coasts with a view, snow country (snow blows through) | row of posts, view open |
| brown pipe fence | parks, scenic roads, Nikko | two or three thin dark lines |
| double W beam | outside of bad bends at Hakone | a wall 0.8 m high |

Suggested sharing out [mine]: W beam by default; cable along the open sea; brown pipe at scenic pull-ins if the user wants a third.

## What the driver sees (1280x720, camera 2.2 m up)
- At 6 m the beam is 38 lines high, each bulge about 14, the valley 8 to 10. At 20 m: 11 lines. At 40 m: 6. At 80 m: 3, one pale stripe.
- The camera is above the beam, so the upper bulge's top is lit by the sky and is the lightest thing; it looks down over the edge on to post caps.
- A post (11 cm) is 12 px wide at 6 m, under 2 px at 40 m. A 100 mm reflector is 11 px at 6 m, 1.6 px at 40 m: by day only the near ones count.
- At 100 km/h, 4 m posts pass seven a second: the flicker below the beam is what gives speed. Keep the gap under the beam open and dark.
- On the outside of a bend it draws the bend's shape against the drop. That long pale curve matters more than any detail on it.

## Wear, weather, seasons, night
- Ochre along top edges, black streaks under bolts, moss in the valley under trees, vines pushing through from behind in summer.
- Now and then a dented length, or one new bright piece among old ones.
- Snow lies on the top edge and in the valley as thin lines; ploughed snow buries it to the beam. In snow country some posts are red-and-white poles.
- **Night:** dipped headlamps make the near rail blaze, then it fades. Reflectors answer from much farther (dipped lamps show one at 40 m by the rule):
  the string of dots shows the bend before anything else does. This is the biggest gain in the whole item.

## Prints, anime, games
No guardrail in woodblock prints, naturally. Touge comics and arcade racers draw the rail as two parallel lines with a dark one between and posts
as short ticks [from memory, not checked today]. That agrees with the photographs.

## What the game draws today (world.js, "White guardrail along the open sides"; line numbers move)
| part | now | |
|---|---|---|
| beam | `props.beam`, flat 0.3 x 0.07, middle at 0.48, `COL.rail` 0xf3f3ef, 12 triangles per 2 m | **Wrong:** flat, too low, one colour |
| post | `GEO.post` radius 0.06, 0.85 high, every 4 m, 0xd7d7d2, 0.1 m behind the beam | **Wrong:** taller than the beam, nearly its colour. Size and spacing **right** |
| reflectors, bands, caps, ends | none (only tunnels have reflectors, every 10 m) | **Missing** |
| where it runs | all open sides but cliffs, towns, tunnels, England, forest, crossings, the shrine gap, the waterfall | **Keep** |
| last length to a bridge | bends in to the bridge's own rail | **Keep** |

**Must not change:** the line it stands on (`limit + 0.1`; the crash limit is measured from the same number), the gaps, the order of `tone()`/`rand()`.

## Build brief, large to small
1. A swept W strip through the same points: six long faces (lip, bulge, slope into valley, slope out, bulge, underside), 12 triangles per 2 m, the
   same as today's plank. Bake the light/dark of each face into its colour so it reads even in flat light. Raise it to 0.425 to 0.775.
2. Posts to 0.70 m, 0.057 radius, a step darker, a low cap; middle 0.16 m behind the face.
3. Reflectors above the rail at 0.9 m, on a thin stem, by the spacing rule from the road's own curvature. White left, orange right. At night they
   glow by distance to the car, like the tunnel's do.
4. Ends: one flared end piece, a red-white-orange marker on those facing traffic.
5. Ochre edge on some lengths, one length in thirty newer, chosen by hash. Orange post bands on some passes only.
6. Later, with the user's word: guard cable along the open sea.

## Risks
- **Shimmer:** at 80 m the beam is three lines; its six faces must fade to one mean colour with distance, or it will crawl.
- **Ink:** the outline shader inks creases above 24 degrees. Four inked lines along every rail to the horizon would be black mush: allow only the
  top and bottom edge, or build it with smooth normals.
- **Two sides:** its back is seen across a hairpin. Draw both faces or give it a plain back.
- **Tight bends:** 2 m steps are fine at R 26 (2 cm off the true arc).
- **Chevrons** (item 46) hang on the rail's line now: raising the rail covers their lower edge. Do the two together or in that order.
- Snow whitening works by the normal: only the lip and slope out will whiten. That is right.

## Ask the user first
1. White rail as now, bare zinc grey, or white in most places and zinc on some passes? (Suggested: white, with zinc on a few.)
2. Guard cable along the sea, for the view? It changes what a stretch looks like more than anything else here.
3. Reflectors at night: soft dots, or bright enough to steer by?
4. Orange bands on posts: a strong, very Hakone look. Everywhere, some passes, none?

## Not found, or thin
- No good close picture of a bolt, a bracket or the back of a rail from a free source; the drawing served instead.
- Snow against a rail: only a few Hokkaido frames from a lorry. The brown pipe fence: one picture (not free to keep here).
- The Road Association's own fence standard is sold, not free. Heights come from a maker that builds to it. The Sendai city drawing was no longer at its address.

## Written sources
- [maker] Shinko Kenzai, guard fence catalogue, November 2024, pages 5 to 9, 32, 55 to 57 (shinkokenzai.co.jp).
- [Nagano] Nagano Prefecture, road design manual, chapter 6-2, section 4 (pref.nagano.lg.jp, 6-2fuzoku.pdf).
- [MLIT 1984] Standard for installing delineators, 16 April 1984 (mlit.go.jp/road/sign/kijyun/pdf/19840416shisennyuudouhyou.pdf; read through a search summary only).
