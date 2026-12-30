# 152, part: the gearbox panel (bottom left, instead of WEIGHT)

**BUILT 2026-12-28; see "As built" at the end, which wins where it differs from the draft in section 6.** Asked for by the user, 2026-12-28.

**Identity:** your left hand, drawn: a glance says which car this is and what the gearbox just did.
**Not this:** a second gear number; a photo-real lever; a gate the car doesn't have.

Marks: **(S)** page read, **(S*)** search extract only, **(P)** seen in a photo, **(M)** measured in the game, **(E)** my estimate.

## 1. What is there now
- WEIGHT covers 189 x 110 px of 1280 x 720, at the bottom left (M). Drawn at 290 x 170 and scaled by .65.
- The gear is one figure on the black stamp in the dash. It changes the moment a shift begins; nothing shows the shift itself.
- The physics has a real shift (drive.js `shiftTo`): `gear` changes at once, `shifting` counts down `shiftTime` with the drive cut, then `sync` while the clutch comes back over `clutchIn`. **The gear it came from is not kept:** the panel must remember it.

| Kind (specs.js `BOXES`) | cut + clutch back, s | a lever's whole path |
|---|---|---|
| old slow box | .35 + .30 | 21 frames at 60 |
| old | .28 + .25 | 17 |
| manual | .22 + .22 | 13 |
| single-clutch paddle | .10 + .12 | (6) |
| race | .05 + .06 | (3) |
| twin-clutch | .03 + .08 | (2) |

So a lever can be followed by eye in every manual car. A paddle can't: it must hold its drawn pose longer than the shift lasts (E: .15 s).

## 2. What the photos show
166 pictures from Wikimedia Commons looked at in contact sheets: 108 manual levers, 58 cockpits (24 or so of cars in the game or close relatives); and 27 gate diagrams.

1. **Almost no road car shows its slots.** The lever comes out of a leather or rubber boot, and the pattern is printed on the **knob**. Open slots: the R8 with a manual box, a classic Ferrari-type plate, a race shifter, a pre-war car.
2. **So a gate drawn as open slots is a diagram, not a portrait.** It is still the right choice: slots are the only thing that shows *where* the lever is going. Draw the knob and lever as the car's own, the gate as a clean plate.
3. **The open plate that sells it** is the [R8's](https://commons.wikimedia.org/wiki/File:Boite_de_vitesses_Audi_R8.jpg): round plate, slots with rounded ends, fingers of metal between them, black below, lever leaning out of its slot. Light plate, black slots, light knob: it is ink and paper already.
4. **Knobs differ more than gates do.** Ball on a thin bare rod (old cars, the Elise), short fat cylinder (R8, S2000), leather pear with a pattern plate (Corvette, Supra manual), tall leather stick (996). The knob is what tells one car from another at 100 px.
5. **Lever lengths differ a lot:** long thin rods in the old cars, stubs barely above the console in the S2000.
6. **Reverse moves about; forward gears hardly do.** 1 up-left, 2 below it, 3 up, 4 below, in nearly every one. Reverse: up-left, down-left or down-right.
   - Corvette C7 (P, [knob](https://commons.wikimedia.org/wiki/File:2014_Chevy_Corvette_Stingray_in_7-speed_manual_transmission.jpg)): 1 3 5 7 over 2 4 6 R.
   - R8 manual (P): 1 3 5 over R 2 4 6.
7. **Paddles are seen from behind the wheel's spokes:** two long blades standing out past the rim's inside. [McLaren](https://commons.wikimedia.org/wiki/File:Steering_wheel_of_McLaren_MP4-12C.JPG): one piece on the wheel, curving out like horns.
8. **Paddle cars still have a selector** (GT-R, R8 R tronic, Supra, PDK): P R N D or A / M. It doesn't move when you shift, so it isn't the thing to draw.
9. **A race car's lever** stands high beside the wheel, a bare rod, moved by the whole forearm ([Mustang race car](https://commons.wikimedia.org/wiki/File:2024_Gran_Premio_Buenos_Aires_Shell,_Sunday_post_race._Ford_Mustang_of_Mariano_Werner_(3).jpg)).

## 3. Car by car
More marks: **(K)** general knowledge, no page read. All H-gates have 1st up on the left with 2nd below it; there is no dog-leg first among these cars.

| Gate | Cars | Reverse, and how sure |
|---|---|---|
| **B** `R 1 3 5` over `2 4 6` | GT86, both GR86s, 996, Focus RS | Up left. GT86/GR86 (S, [collar](https://manual.toyota.jp/86/2508/cv/ja_JP/contents/vhch04se020403.php), [side](https://kuruma-news.jp/post/197055)); 996 (S*, owners); Focus (K) |
| **C** `1 3 5` over `2 4 6 R` | S2000, Civic FK8, NSX-R | Down right. S2000 (S*, manual); Civic (S, same page as above); NSX-R (S, P, [Honda's own diagram of the 1997 six-speed](https://www.honda.co.jp/factbook/auto/NSX/19970206/ns97-004.html)) |
| **A** `1 3 5` over `2 4 R` | AE86, RX-7, S30, Evo X, Carry van, Elise | Down right under 5th. Elise (S, Lotus service notes: reverse shares 5th's plane); Carry (S*, older ones); the rest (K) |
| **D** `1 3 5 7` over `2 4 6 R` | both C7s | (P) and an owner (S) |
| **E** `R 1 3` over `2 4` | '67 Mustang | (K); its lock-out lever (S*) |
| four-speed | Carry truck | `1 3` over `2 4 R`, likely (S*) |
| **reverse not found** | Viper, A110 | Shown **only while in reverse**, so the panel never prints a gate nobody checked |

| Not an H | Cars | Notes |
|---|---|---|
| Paddles on the wheel | Cayman, Panamera, R8 R tronic, 4C, Jesko, Supra | Right is up, left is down: Cayman (S*), the others (K). The 4C has no lever at all, just four buttons (S*). The Jesko's have two steps (S, [Koenigsegg](https://www.koenigsegg.com/lst)) |
| Long paddles fixed to the column | 599, SP3 (K); GT-R up to 2016 (S*, on the wheel from 2017) | They stand still while the wheel turns |
| One-piece rocker | 765LT | Pull one side and the other goes away from you (K); horns seen on the 12C (P) |
| Short race paddles | 488 GT3, AMG GT3 | (S* for the AMG) |
| Lever, push and pull | Hoonicorn | Sadev six-speed (S); lever beside the hand brake (S*). Pull back for up: usual practice (K), not confirmed |
| Lever on the console | IDx Nismo | A CVT with a six-speed manual mode and matched revs (S*, [Wikipedia](https://en.wikipedia.org/wiki/Nissan_IDx) and [GoAuto](https://new.goauto.com.au/motor-show/tokyo/2013/15984.html)). Its shifter has a carbon surround (S*); no source mentions paddles. **The game had it as a manual** |

**Knobs:** ball on a thin bare rod (AE86, S30, A110, Carrys, Elise polished); round black on a long bent chrome lever (Mustang); short metal (S2000, Civic); solid titanium ball, pattern filled in yellow (NSX-R, S, [Honda](https://www.honda.co.jp/factbook/auto/nsx-r/200205/08.html)); leather pear (both C7s, P); leather (the rest, K).
**Throws:** S2000 36 mm, NSX five-speed 40 mm (S*, S). No other maker's figure found.
**Supra's box:** ZF's eight-speed; about 200 ms is the usual figure, 50 to 150 in sporty tunes (S*, [Wikipedia](https://en.wikipedia.org/wiki/ZF_8HP_transmission)). Used: .045 cut + .15 back.

## 4. How a shift moves
- Order (S*, patents on powered manual boxes): clutch opens as the old gear lets go; the lever crosses; the synchroniser brings the shaft to speed; the gear goes in; the clutch closes. The wait at the synchroniser is the longest part.
- So a lever does not glide. It **snaps out, crosses, leans on the new gear, drops in** (E, of `shiftTime`: out 0 to .3, across .3 to .5, press .5 to .8, home .8 to 1 with a small overshoot).
- Same-slot shifts (1 to 2, 3 to 4) go straight through; 2 to 3 is a dog-leg through the middle. An ordinary driver's straight shift takes .5 to 1 s, across the gate 1 to 2 (S*, Wikipedia "Shift time", its own source not checked). The game's times are a quick driver's.
- Lever springs rest in the middle, between 3 and 4. Neutral belongs there.

## 5. Other games
- No game or overlay with a moving H-gate on screen was found in four searches. BeamNG players asked for the 3D lever to move, and were told the two-way path is hard to map (S*). Overlays show the wheel and pedals; GRID's phone version puts plain up and down buttons at the edges (S*).
- So there is nothing to copy, and nothing that proves players read it. Test 1 in section 7 decides.

## 6. Recommended panel (draft)
- **One panel, three faces,** same paper shape, tag and place as WEIGHT (189 x 110 px): GATE (slots, knob, lever), STICK (sequential: one slot, lever rocks and springs back), PADDLES (wheel's lower half as a thin line, two blades, the pressed one goes solid black).
- **Gate drawn a little from behind,** as the driver sees it: far slots shorter. The lever leans from a point below the plate, so its knob travels further than its foot.
- **Figures:** gear numbers at the slot ends, 18 px high at 1080; the one engaged is solid black, the rest outlined. No other words but the tag.
- **Paddles:** `-` left, `+` right, the gear before and after small between them. The big figure stays in the dash: don't show it twice at the same size.
- **Ink:** one short burst of speed lines along the knob's path, only for the shift; gone in .2 s. With reduced motion the knob jumps to its slot and nothing streaks.
- **Money shift:** a refused downshift could knock the knob back out of the slot: only if the physics refuses it.
- **WEIGHT** stays in FULL, where the UI sheet already shrinks it to tyre bars.
- **Cost:** move with `transform` only, redraw nothing in still gear, no drop-shadow filter over it.
- **Bug found:** the Supra has no box in `BOX_OF`, so it shifts as an 8-speed manual. To be fixed with this.

## 7. Tests
1. Glance test: from a 1 s look at a paused frame, say the gear and which way the last shift went.
2. The knob reaches its slot within one frame of `shifting` reaching 0, at 30, 60 and 144 fps, for each kind of box; automatic, manual, skipped gears, reverse and reset all end in the right slot.
3. Two shifts inside one shift time never leave the lever between slots.
4. Tell five cars apart by the panel alone.
5. Under .1 ms a frame; no layout work while driving in one gear.
6. Night, snow, 1280 x 720 and 1920 x 1080; it covers no more of the road than WEIGHT does.

## 8. As built
`src/ui/gearbox-art.js` draws, `src/ui/gearbox.js` moves; styles in `manga.css` (`#gearbox`). WEIGHT is kept: pause > SETTINGS > LEFT PANEL.

**The look, by the owner's word:** the first version (flat slots, a thin circle for a wheel) was turned down: "better designs", "a little more volume", and it "still has to appear like a 2d drawing". So: **flat ink, no 3D rendering, no flat greys, no gradients.** Volume comes from the drawing:
- light from the upper left: heavy outline, solid black on the far side, strokes thin at both ends where a form turns, bare paper for a gleam;
- the plate has an edge, the slots a hatched far wall with black below, the lever a hatched shadow on the metal;
- the knob stands well above the plate, and may stand over the tag; anything black has a thin paper halo;
- wheels: fat rim with a gleam and stitched grips, screentone behind so the paddles stand out, edges on spokes and blades.

**What moves:** the lever follows the physics' `shifting`, so it lands with the gear. The knob goes further than the foot. Speed lines only while it flies. A pulled paddle goes black and larger for .16 s or the shift, whichever is longer; the gears roll by on a drum. The 765LT's other blade goes back. The Hoonicorn's hand brake lever moves with yours. AUTO or MANUAL stands under the tag.

**Car by car:** plate (round, soft, square, race), ten knobs, five blades, wheel and spokes in the `BOXES` table. A car that isn't in it gets a plain wheel with paddles. The Viper's and A110's reverse appears only while in reverse.

**Also changed:** specs.js has a new kind of box, `auto` [.045, .15], for the Supra and the IDx (both were manuals).

**Measured**
- 2,844 checks: every car, every gear up and down, skipped gears, reverse, three shifts inside one, reset in mid-shift, at 30, 60 and 144 fps: all end in the right place.
- In the running game: six shifts of the Elise, 14 frames each, each landing with its gear. Handling matrix 68 of 68.
- .002 ms a frame on average for a panel's update; the whole display at most .8 ms in undisturbed runs.
- Frame rate, 599, auto drive, frames over 33 ms: 44 and 24 with the panel, 121 with it hidden. The computer was busy with other programs, so this says only that the panel isn't what costs.
- Looked at: all 34 at rest; 18 in mid-shift; day and night; 1280 x 720 and 1920 x 1080.

**Not done:** the glance test with a person (test 1), snow, races, multiplayer, a hand-driven run. Unsourced shapes: wheel and blade outlines are drawn in the kind of each car, not traced from it.

## The shaft, redrawn (29 December 2026)

Asked for: a more modern stick shaft. Photos: `refs/stick/` (25 from Commons' "Gear sticks"; the race levers 16, 19 and 25 settled it).
What modern levers have that ours lacked: a flat bar rather than a round rod, tapering upwards; slots milled right through it;
edges cut at a slant; a bolt at the foot; a bare thread and a lock nut under the knob.

- `shaft()` in gearbox-art.js draws it once for every H-gate lever and both sequential sticks: bare metal in front, the bar's
  thickness black down the right, one to three pockets by its length, 2D ink like the rest.
- The knobs' long leather necks were cut from about 38-44 to 20-25, so the shaft shows. Rubber sleeves and the '67 Mustang's bent rod are gone.
- A thin paper edge along the shaft (4, not 9), and the numbers moved 4 px aside, so the gear you are in can be read beside it.
