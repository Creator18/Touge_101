# The high pass (R5)

**In one line:** out of the last larches the road crosses one great bare slope of shale, guard stones along its edge, runs between the ruined barracks of an old
camp, over a pass of turf and stone with a refuge and a chapel, and down again.

Photos: `refs/high-pass/*.txt` (Commons lists; the pictures stay out of the repo). 158 looked at: Bonette and its Cime, the Camp des Fourches, Cayolle, Iseran, Agnello, Galibier,
Izoard, Lombarda. The pass in the game is made up.

## What the real ones do
1. **One huge smooth slope.** The hill is a single plane of dark grey shale, hardly any boulders, going up to a small crown of rock (`bonette`, `cime`, `izoard-1`, `izoard-13`).
2. **Straight ribs run down it from top to bottom**: grass on their backs, bare stones between; grass wins low down and stone wins high up.
3. **The road is one thin line across it**: a cut face above, a lip of pale gravel, a dry wall or nothing below. No steel rail.
4. **Guard stones** are rough dark boulders stood on end, knee to hip high, every two or three metres (`iseran`). By turns with them, a low wall of rough pale stones.
5. **A military road**: at the Camp des Fourches it runs between two rows of one-storey barracks of ochre stone with broad pale joints, 45° roofs of dark corrugated steel, brick
   chimneys. Most stand open to the sky: jagged gables, square windows with nothing behind, a few planks at the ridge. A square tower with a flat top.
6. **The larches stop in a line**: bright green, thin, apart; below it woods, above it single small ones, then only juniper flat on the ground (`izoard-10`, `izoard-3`).
7. **The top is wide and level**, gravel and turf in patches, a stone with a round head on steps (Cayolle), a refuge of grey stone with red shutters, a low chapel with a square
   tower (`iseran`), cars standing about on the gravel.
8. **Across the valley a jagged grey ridge** over green, scree in streaks, old snow lying in the gullies till late summer (`agnello`, `galibier-2`, `galibier-7`).
9. **You see the road again and again below you** as short pale pieces (`galibier-11`, `galibier-7`).
10. **A wooden pole each forty steps or so**, taller than a person, to show the road's edge under snow (`cayolle`, `galibier-1`, `galibier-4`).
11. **A curved dry wall** holds the road up where it swings round a hollow (`izoard-3`).
12. **Arched distance signs**, blue head, white below, on every kilometre.
13. In winter and spring the road runs in a cut of snow; the slope is white with the ribs showing through (`izoard-4`, `izoard-6`).

## Scale
| what | m | from |
|---|---|---|
| guard stone | 0.7-1 high, 0.5-0.7 wide, 2-3 apart | cars and cyclists beside them, `iseran` (no printed figure found) |
| rough low wall | 0.6-0.8 high | the same |
| snow pole | 2.1-2.5 high, red or orange band | French road signs' figures |
| barrack | 21 x 7, eaves 2.75, ridge about 5.8 | doorways, about 2 high, `fourches` |
| tower | 4.6 square, 6.6 high | the same |
| refuge | 15 x 9.5, two floors and a roof | its door, `iseran` |
| chapel | 5.4 x 9, tower 7.4 | people before it, `iseran` |
| pass stone | 3.2 on four steps | people, `cayolle` |
| larch at the line | 6-15 | known size of the kind |
| slope | 33-38 degrees | shale lying at rest; `izoard-1` |
| climb | 6.5 % on average, 10-12 % at worst | Bonette, printed figures |

## The road
About 2 km, up 75 m and down again: three great sweeps out round the noses of the hill, two bowls going in, a level street between the barracks, the pass. Bends R84-150, so it is
faster than the forest pass and there is nothing solid at its edge but stones.

## Not here
Real names and arms, race paint on the road, stickers on the pass sign, flags, camper vans, marmots, ski lifts, steel rails.

## Colours (from the photos, lifted for the toon ramp)
| Thing | Game |
|---|---|
| shale, light / dark | `#a39d95` / `#7d7a78` |
| turf, dry turf, wet turf | `#9fae5a`, `#c2ae66`, `#7fa24c` |
| gravel lip | `#b8b0a2` |
| barrack stone / joints | `#cfa366` / `#e3c896` |
| corrugated roof | `#747e8a`, a sheet in fourteen rusty |
| guard stone | `#8e8f93` |
| refuge stone, shutters | `#aaa79d`, `#b5392e` |
| larch | `#7fae52` |
| old snow | `#f1f5fa` |

## As built (31 Dec 2026)
Kind `alpe`. `src/world/highpass.js` lays it out, `src/world/highworks.js` builds what stands in it. About 2.3 km between its tunnels, from 37 m up to 112 m over the sea and back; the longest and
highest place on the Riviera.

- **The slope** is one plane from the road up, two metres to a column, with ribs that run from top to bottom: turf on their backs, shale between, shale winning with height. The face cut
  for the road lies in four broken beds with slabs standing out.
- **Old snow is the ground itself coloured**, in the hollows between the ribs. White patches laid on top looked like surfboards.
- **The valley** has a floor with a stream and a far side of its own, 40 to 50 degrees, up to a jagged ridge of 150 m with scree, snow and a second road in zigzags. The valley closes at both
  ends, where the sea shows.
- **Larches** stand close in the valley and stop between 34 and 74 m; above that only juniper. They go gold in autumn and bare in winter.
- **The camp**: ten buildings in two rows and a bit, a street 104 m long. Four keep their steel roofs; six are open, built as real walls half a metre thick with a stone face inside and out,
  a ridge beam from one standing gable to the next, rafters and boards where they have lasted. Everything is turned square to the road's edge: the land's own columns are not square to it.
- **The col**: refuge (lit at night), chapel, pass stone, name board, parked cars. Guard stones, rough low walls and nothing by turns; snow poles; arched distance signs.
- **Turf is tawny in autumn**, not red: it uses the same mark as the coast's grass.
- **In winter snow now lies on steeper ground the higher it is** (from about 95 m over the sea, everywhere in the world). Before, this slope stayed bare above a white road.

Checked: five roads, both ways round: road clear, buildings at least 7.3 m from the middle and none closer than 1.4 m to another, no tree in a building, two trees of 6,000 more than half a metre
off the ground (in a bend's lean); no holes or cracks along the whole of it; 18 old roads the same as before; auto drive over it 16.7 ms typical, 24 ms at the 99th percentile, two frames over
50 ms (the first, and one while new shaders were made). Looked at in all four seasons, day, evening, night and rain.
