# Gravel lots and sheds (upgrade item 71)

Built 2026-12-28 (`src/world/town.js`, world.js). Researched 2026-12-28. Country gravel is in `dirt-track.md` and `lay-by.md`; the stall that stands here at night is `ramen-stall.md`; vending machines `konbini.md`.

## Built
Four kinds: monthly parking, plot for sale, machines at the pavement, workshop yard. Faceted gravel, weeds, rope on short posts.

**Identity:** a gap in the street: grey stones and weeds, a few cars, a rope or a low fence, and the bare side wall of the next house.
**Not this:** a walled garden with nothing in it.

## References (kept: `refs/gravel-lots/`, 11 pictures)
About 25 lots and 10 sheds seen. Free pictures of small garden sheds close up were thin.

| picture | what to take from it |
|---|---|
| `gravel-lot-in-town` | **the one to build from.** One car wide-parked on brown-grey gravel, weeds along the edges and in the middle, open to the pavement with no kerb, flags and a tent at the back, blank house wall beside it |
| `gravel-beside-house` | gravel as it really is: pale chips lying in patches on dark earth, bald wheel lines, a strip of concrete lids at the road edge |
| `rope-fence-lot` | thin posts with two ropes, large empty reddish-grey yard |
| `weedy-lot-low-fence` | white pipe barrier, grass knee high, dirt track in |
| `worn-verge-lot`, `grey-yard-lot` | machines and cars on a yard with no clear edge to the road |
| `small-car-park`, `corner-car-lot`, `lot-with-post-fence` | rented car parks: a row of cars against a wall, posts and a bar at the front, a signboard with a phone number |
| `empty-lot-green-barriers` | freshly cleared plot, asphalted, green folding barriers and cones along the front |
| `ribbed-metal-shed` | big metal shed: ribbed pale walls, blue plastic sheet over the roof ridge, sliding windows, hedge in front |
| `../town-house/gable-front-shade` | a white 3 m garden shed next to a house |

## What every real one does and ours doesn't (the brief)
1. **Gravel.** Ours has no ground of its own at all: the plot shows the town's plain ground behind a wall.
2. **Open to the road.** No wall in front; a rope, chain, bar or a few posts. **Ours has the same block wall and gate as a house.**
3. **Cars.** Three to six in a row, backs to the wall. Ours has none.
4. **Wheel lines**: two bald, darker bands from the entrance; stones pushed to the sides.
5. **Weeds** along every edge and in the middle where no car stands.
6. **You see the neighbours' plain sides**: pipes, small windows, sheet metal, the ghost of a pulled-down house.
7. **A board**: a monthly parking sign with number plates 1 to 6 on the wall, or "for sale".
8. **Vending machines stand at the pavement**, on a slab, facing the road. Ours stand behind the wall, which hides them up to 1.25 m.
9. **Sheds are ribbed metal or a small steel cupboard on blocks**, usually with something leaning on them. Ours is a plain grey box with a slab roof.

## Sizes
| thing | real | source | ours |
|---|---|---|---|
| gravel layer | 10 to 12 cm for cars; stones 2 to 4 cm | home service guide, search summary | none |
| bay | 2.5 x 5.0 m | search summary | none |
| rope or bar height | 0.7 to 0.9 m, posts every 1.5 to 2.5 m | by eye | none |
| small steel shed | for example 1.32 wide, 0.905 deep, 1.90 high; 1.6 to 1.9 high in general | Inaba, search summary | 2.6 x 2.0 x 2.2 |
| large garden shed | about 2.2 to 3 wide, 2.1 to 2.4 high | from memory | as ours |
| metal workshop shed | 5 to 8 wide, 4 to 5 high | by eye | none |
| signboard | 0.9 x 0.6 or 1.8 x 0.9 m | by eye | none |

## Colours
| part | hex as photographed |
|---|---|
| gravel, dull day | `#7f7c69` `#6b6857`; chips `#5f5f5b`, earth between `#3b3b36` `#2b2b26` |
| reddish yard | `#7e726a` `#655d56` |
| bare earth and dead grass | `#5e6257` `#515347` |
| weeds | `#828f4c` `#5b613a` |
| ribbed metal | `#6f7069` shade, start `#b9b8ae` |

**To start from:** gravel `#8f8b80` with facets `#a19d92` and `#77736a`; wheel lines `#6a665d`; earth `#5b5448`; weeds `#8aa04e` (turns orange-brown in autumn, as it should); shed white-grey `#c4c4bc`, or brown `#6a5a4c`; blue sheet `#2f5fa0`; rope black-yellow, seen as `#8a7a3a` from any distance.

## Joints
| where | what happens |
|---|---|
| gravel to pavement | no kerb; stones spill 0.3 to 0.5 m onto the pavement slab, a dip where cars cross |
| gravel to walls | a weed strip 0.2 to 0.4 wide |
| shed to ground | on four concrete blocks with a dark gap 0.1 high |
| machine to ground | concrete pad 0.1 high, cable to the pole |
| lot to house next door | sheet fence or that house's own block wall |

## Kinds (`hash(ch('lot'), t.i0, side)`)
1. **Rented car park**, gravel, cars, rope bays, board 45 %. 2. **Empty weedy plot**, bar across, for-sale board 20 %. 3. **Vending machine corner**, two or three machines at the pavement, a bin, a bench 20 %, and the night stall prefers this one. 4. **Workshop yard**, ribbed shed, small truck, drums, pipe stacks 15 %.

## Driver's view
The lot starts 6.85 m from the centre line. The camera at 2.2 m sees its ground at a shallow angle: at 20 m a 5 m deep strip is only about 15 px high. **So the ground needs colour patches, not stones**; cars, board, machines and the open sky do the work. Lots are the breathing gaps in the street, together with the bungalows, and where hills show.

## Wet, snow, night, seasons
Rain: puddles in the wheel lines, gravel two tones darker. Snow: untouched white sheet except two tracks: very clear sign that nobody has been there. Night: black hole with one cold glow from the machines (ours lights only a strip; the whole display front should glow, about 0.75 x 0.8 m). Autumn: weeds orange, silver grass at the back; spring: a carpet of small green.

## How others simplify it
From memory: background art shows gravel as flat grey with a few loose chips drawn at the near edge and one or two tufts. Same here.

## Today (world.js, `lot` branch of `townPlot`)
**Works:** the idea, the machines' size and light, the shed's place at the back, the stall. **Wrong:** the brief. The code's own comment says "a gravel lot", but no gravel is drawn.

## Must not change
`townSite`'s lot share (it also catches plots too narrow for a house). `tr()` order: machines, shed, stall. The front collision line stays even without a wall: put a bar or posts exactly there so the player sees why he cannot drive in. Pavement (`pavement.md`).

## Build brief, large to small
1. **Ground patch**: a sheet of large irregular facets 0.04 above the plot, three gravel tones, wheel lines, earth and weed edge, a ragged front lip. 2. No front wall; bar, rope or posts on the line. 3. Two to five cars from the shared set (`carports.md`), backs to the rear wall. 4. Machines at the pavement on a pad, full front lit. 5. Shed: small steel type with a door seam and blocks, or a ribbed 5 m workshop with a shallow gable on the wide plots. 6. Board with a P or plain lettering. 7. Weeds as small tufts along edges. 8. Drums, crates, tyre stack, cones.
About 400 for the ground and clutter, 200 a shed, 250 a car.

## Risks
A gravel sheet close to the terrain sheet flickers: 0.04 m up and tucked under at the edges. An open lot looks like a place to turn round: the bar must be seen in time, with a reflector for the headlights. Weeds in the same green as hedges vanish.

## Questions for the user
1. **Should the player be able to drive into some lots?** Real ones invite it, but the collision line is at the front of every plot. (I advise: not in this item.) 2. How many cars: half full? 3. May some lots have the blank wall of a pulled-down house's neighbour in full view, a little shabby?

## Not found
Close free photo of a small garden shed; night picture of machines at a lot; official stone or rope sizes.
Sources: curama.jp gravel guide, Inaba sheds (search summaries); street views, `credits.txt`.
