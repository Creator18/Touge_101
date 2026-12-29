# Jizo statues (upgrade item 58)

Built 2026-12-28 (`src/world/shrine.js`, world.js). Researched 2026-12-28. The shrine they stand in: `hillside-shrine.md`.

## Built
Small statues with red caps and bibs in twos and threes by the stairs, and in the lay-by shed; none alone at the roadside.

**Identity:** small worn stone people with bald round heads, close together, each on its own block, wearing red cloth someone tied on.
**Not this:** three identical pegs with a red traffic cone round the neck.

## References (kept: `refs/jizo/`)
Some 20 pictures looked at, and about 45 of old stone monuments in general.

| picture | what to take from it |
|---|---|
| `seven-jizo-hall` (Kanazawa) | **the one to build from** for colour: seven in a row in an open-fronted wooden shed, red knitted caps and red bibs, flowers, paper lanterns, offering box; they nearly fill the opening |
| `children` (old stereo card) | one seated on a tall carved pedestal, children on the steps for scale; gravestones and thin wooden boards behind |
| Kyoto card (words only) | dozens packed on steps, all sizes, every one with a bib |
| Hiratsuka city museum sheets (words only) | roadside kinds: carved in relief on a boat-shaped slab, or standing free on a block |

## What every real one does and ours doesn't (the brief)
1. **It stands on a base**, a squared block, often a lotus ring on it. Ours stand on the grass.
2. **The bib hangs flat on the chest**, tied at the neck, wider at the bottom, and the stone shows at the sides and back. Ours is a full cone all round.
3. **The head is a big smooth egg** with no neck, long ears, sloping shoulders under it.
4. **A red cap** as often as not.
5. **No two are alike**: height, lean, cloth faded to pink or orange, one without its cloth.
6. **They have things in front**: flowers in two tubes, a cup, coins. And something behind: a bank, a wall, a shed.
7. **A stone slab behind the figure** (boat shape) is the common roadside form.

## Sizes
| thing | real | ours |
|---|---|---|
| boat-shaped slab with figure (Iga) | 0.94 high, 0.42 wide, 0.30 deep | none |
| standing figure (Omiya, 1647) | figure 0.55, with base 0.92 | 0.86, no base |
| small ones | about 0.43 with base | |
| seated | about 0.95 to 1.0 | none |
| grand | figure 1.6, with base 3.0 | not needed |

Read in museum sheets and search summaries.

## Colours
| part | hex |
|---|---|
| new cloth, sun | `#f0200e` |
| cloth in shade | `#c14347` `#aa2826` `#621c1e` |
| faded cloth | `#c98a80`, `#c77a4a` (by eye) |
| stone | `#b5aea6` `#7d7c84` `#55535e`; tan `#a08f78` |

**To start from:** cloth `#b8302a`, blue part under 0x88 for the season shader; stone `#97928a`, moss `#46502f` on the base.

## Joints
Base sunk 0.05 m in moss and leaves; a row stands on one long slab; path edge in front; bank or roots behind. In a shed: floor board 0.4 m up, roof out over the front by 0.5 m.

## Kinds
1. **Row of three to six** on one slab, bibs, one missing its cap. 2. **A single boat-shaped slab** by a rock, with a bib: smallest and commonest. 3. **Shed**: 1.8 x 1.0 m, 1.9 m high, tiled or bark roof, three to six inside. 4. **Seated one** on a pedestal with small ones round it.

## Driver's view
0.86 m is 9 px at 60 m, 19 at 30, 37 at 15; the bib 2.6, 5 and 10 px. At speed they are **a row of red dots at the foot of the trees**. That is enough: colour and count first, faces only for someone parked. Hidden by the guardrail wherever one runs in front, so they belong at gaps, landings and lay-bys.

## Wet, snow, night
Wet stone goes near black and the red stands out more. Snow: a tall soft cap on each head, bibs showing under it. Autumn: leaves on the base. Night: a candle or the shrine lanterns, nothing more.

## How others simplify it
No game or film example was studied for this one. From the photos: egg, bell, one flat red patch; the face is two short dark lines or nothing.

## Today (world.js, in the shrine block)
Three in a row on one side at the hillside shrine only, tapered 7-sided body, ball head, red cone. **Works:** size, count, place, red. **Wrong:** the brief.

## Must not change
The one `sr()` draw that picks the side. Clear width 2.95 m at the grounds. New choices from `hash(ch('jizo'), k * 8 + n)`.

## Build brief
1. Long mossy slab, a block each. 2. Body: 8-sided bell, shoulders in two facets, 0.55 to 0.7 high; egg head squashed 1.15 tall; two ear slivers. 3. Bib: five-sided curved patch over the front third only, 0.02 off the stone, two cord ends. 4. Cap on 60 %. 5. Vary height ±15 %, lean ±4 degrees, turn ±8. 6. Flower tubes and cups. 7. Kinds 2 and 3 for rare places: a gap in the rail, a bend, a tunnel mouth.
About 150 to 200 triangles each; the shed 400.

## Risks
Bib too near the stone fights with it: 0.02 m at 30 m is safe only because it is thicker than the depth step; check at 60. Fingers, staffs and faces: leave out. **Respect:** these are often put up for the dead, children and road victims. Nothing should knock them over or joke with them.

## Questions for the user
1. A single roadside one, now and then, outside shrines? 2. The little shed: yes?

## Not found
A freely licensed photo of a plain roadside Jizo in the open; measured bibs or sheds.
Sources: [Hiratsuka City Museum, stone Buddhas 16](https://www.hirahaku.jp/web_yomimono/sekibutsu/sekibutsu16.pdf), and sheets 19 and 27 of the same set.
