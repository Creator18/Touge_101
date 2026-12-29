# 152. The UI: driving display, menus, car select, settings, race and drift screens

Researched 2026-12-28. Not built, and not checked on screen: the findings below are read or worked out from the code. Code: `src/ui/` (`manga.css` is the look, `menu.css` the older layout under it), `src/driving/drift.js`, `src/driving/points.js`, `src/world/traffic.js` (warning), `src/race/race.js` (rank, board). The language of the look: `design/ui/manga/README.md`; that page stays the law.

**Identity:** a page of manga laid over the road: ink, paper, dots, slanted cut, brush shouts. The same page, better printed.
**Not this:** a redesign; colour; glass, glow or rounded cards; Japanese text; more boxes; brush lettering for small print.

Marks: (S) sourced, (M) measured from a picture, (C) read or worked out from the code, (E) my estimate. "px at 1080" means real pixels in a 1920x1080 picture; "css px" means the number in the style sheet.

## What the game does now (C)
**Good, keep:** one strong style on every screen; picked item is black with paper text (17 : 1); solid paper behind nearly every figure, so the road never spoils it; digits in Caveat Brush, readable; dash moves only by transform; map drawn 30 times a second, not every frame; locked items say why; one key for back.

**The number that explains most of it:** driving display and pause menu are drawn at **0.65 of their laid-out size** (`UI_SIZE`, `index.html` line 1821). At 1920x1080 a css px is therefore 0.975 real px.

| text | css px | px at 1080 | wanted (S, below) |
|---|---|---|---|
| THROTTLE, BRAKE, SLIP..., PEDALS, TYRES | 8 | **7.8** | 18 |
| ABS, TC, units, FRONT / REAR, steering caption | 9 | **8.8** | 18 |
| RPM, map distances, RUN / TOTAL, panel tags | 10 | **9.8** | 18 |
| pause menu's second lines and key hints | 12 | 11.7 | 18 |
| settings notes | 13 | 12.7 | 18 |
| corner call | 16 | 15.6 | 26 (read at speed) |
| pedal and tyre figures | 21 | 20.5 | 18 |
| km/h | 72 | 70 | good |

The car select is drawn at full size: its 11 css px are 16.5, its 13 are 19.5. Nearly right.

**Ground covered:** dash 11.3 %, steering 6.4, weight 5.1, map 4.9 of the laid-out page; together 28 %, times 0.65 squared = **12 % of the screen**, plus the card at top right.

**Weak:**
1. **Small print can't be read**, as the table shows. Making everything bigger would cover the road; so fewer words, larger.
2. **Everything is equally loud.** Throttle percentage, front / rear weight, steering angle and speed are all on, all the time.
3. **The dash hides the rear tyres at low speed.** Its top edge is at 80.5 % of the height; the rear tyres touch the road at 96 % when standing, 86 % at 70 km/h, 82 % at 100. Tyre smoke, ring smoke and marks begin just there. (New camera in item 150: work it out again.)
4. **Shouts collide.** The drift burst (14 % down) and the message strip (18 % down) are both in the middle; "REGION", "JOINED", "ABS OFF" are printed over the drift score. The strip shows one message; a second wipes out the first.
5. **The pause sub-pages can't be worked by keyboard.** Up and down move the hidden list behind; Enter shuts the page; Tab is swallowed. Assists, settings, drift run and rooms need the mouse. The grid has two columns, but left and right do nothing.
6. **Keys not told:** B (ABS), C (clear marks), V (forces), P (a second sound page), Y (radio), and **Enter, which ends the drive**. Esc does not open the menu.
7. **Settings are one long scroll**, with sound in two places. Nothing for display size, what is shown, camera (150), shake or flashes.
8. **Paper at night.** Paper is near white; 12 % of a dark picture is bright. Real dashboards dim.
9. **The mid grey is weak:** `--tone` on paper is **2.6 : 1**, used for the losing title, dropped multiplier, hints. Small text at 55 % ink is 4.1.
10. **Two styles left over:** the "click for sound" strip (system font), the free-camera help and name tags in the viewer.
11. **Reduced motion covers three things** only; the DRIFT burst, wheel slide, COUNTER!! and SHIFT!! shake for as long as they last.
12. Waste: `#speedo`, `#steer` and `#weight` each carry four drop-shadow filters over a picture that changes every frame; and an old set of meters in `hud.js` still exists, hidden. Measure before calling it slow.

## What good practice says
| rule | figure | source |
|---|---|---|
| smallest text, computer | **18 px at 1080** (letter height from the bottom of g to the top of h) | (S) Xbox guideline 101, learn.microsoft.com |
| smallest text, television | 26 px at 1080 | (S) same |
| letters inside key pictures | same sizes | (S) same |
| text can grow | to 200 % | (S) same |
| a decorated font | offer a plain one too | (S) same |
| capitals | fine for one or two words, not for sentences | (S) same |
| line length, spacing | 80 letters at most, 1.5 lines apart | (S) same |
| contrast | 4.5 : 1; large (36 px and up) 3 : 1; locked 3 : 1; high-contrast mode 7 : 1; measured at the worst spot of a pattern | (S) guideline 102 |
| menus | all of it by keys alone; focus goes where you'd expect in a grid; single lists go round; same hints in the same place | (S) guideline 112 |
| motion | switch 0.1 s; panel in 0.2 to 0.3 s; leaves faster than it comes; 0.5 s "a real drag" | (S) nngroup.com/articles/animation-duration |
| one look at an instrument | usually no more than 1.2 to 1.5 s | (S, search summary) Green, University of Michigan |
| corner of the eye | about ten letters are taken in at the centre, under two at the side; more letter space helps | (S, search summary) Legge, University of Minnesota |
| situation | show rare things only when they matter | (S) bugnet.io |
| comics | even gutters = steady; wide = pause; slanted or broken panel = action, seldom; plan what is seen first | (S) clipstudio.net 160963 |

**Persona 5**, the best-known loud menu: its director says it was at first impossible to read, and it was worked over many times (S, search summary, gamesradar.com). A critic names letters on many moving slants and too bold a face in too little space; the follow-up used a plain sans and steadier lines (S, inverse.com). Lesson: **one slant, one shout, plain small print.** Its text on lines that lead the eye: siliconera.com (search summary; the page refused me).
**Forza Horizon 5** lets you switch off parts of the display and the moving menu background (S, search summary, news.xbox.com, gamespot.com). **Split/Second** left the speedometer out and a reviewer did not miss it (S, search summary, kotaku.com).
**Rally calls:** direction, tightness, then distance; too early is as bad as too late (S, search summary, forums). Our corner call has the right order.
I found no words from the designers of Forza, Gran Turismo or Initial D about their displays; Gran Turismo's manual page came back empty.

## Pictures studied
208 small pictures from Wikimedia Commons looked at (107 of free racing games, 101 of dials, head-up displays and manga); 8 game screens opened large. Few manga pages there are free, so the page rules come from the README and text above.

- **Game screens (8).** Map in a lower corner in 5, upper right in 3; speed lower right in 5, bottom middle in 3; nothing in the middle third of any. Lines and dials have no box behind them, and white figures vanish on snow and sky: our paper boxes are better. Look at [SuperTuxKart](https://commons.wikimedia.org/wiki/File:STK_track_5.png): one arc, one figure, readable at thumbnail size. [Stunt Rally](https://commons.wikimedia.org/wiki/File:Stunt_Rally_23.jpg): thin green text over leaves, unreadable. [Speed Dreams](https://commons.wikimedia.org/wiki/File:Speed-dreams-2.4.0-screenshot-multiplecars.jpg): pedals as two bars without words, understood at once.
- **Real head-up displays (21).** Two or three things: speed, next turn as an arrow with metres, limit. [Mazda](https://commons.wikimedia.org/wiki/File:Mazda_cx-9_active_driving_display_with_traffic_sign_recongnition.jpg), [BMW at night](https://commons.wikimedia.org/wiki/File:HUD_in_der_Nacht_in_einem_BMW_5er_%28E60%29_2.jpg).
- **Rev counters (about 25).** Figures 0 to 8, "x1000" said once, thick mark at each thousand, red zone as a solid band outside the figures. At night dark face, light marks. [Aftermarket dial](https://commons.wikimedia.org/wiki/File:Tachometer_01.JPG), [Nissan](https://commons.wikimedia.org/wiki/File:GA16-DE_Sunny_redline_cut-off.JPG). Our hatched band does the job of the red one.

## Brief
1. Read at a glance: three sizes, nothing smaller.
2. One loud thing at a time.
3. The road and rear tyres stay clear.
4. Every screen by keys alone.
5. Settings for how much you see and how much it moves.
6. Same feel: a player should say "sharper", not "new".

## Recommended design (E unless marked)
**Three text sizes, px at 1080:** small **18**, reading **26**, figures **40 to 72**. At today's 0.65 scale that is 18.5, 27 and 41 to 74 css px. Small is `--body` 900, letter space 0.06 em, one or two words. Brush only at 26 and over. Greys as text: ink at 65 % or more; `--tone` for lines and dots only. Gutters 10 to 14, border 3, slope 0.12, as now.

**Driving display: three levels** (setting DISPLAY; none removes anything for good):
| level | shows |
|---|---|
| CLEAN | speed, gear, rev arc; corner call; shouts |
| DRIVER | + map, score, clock |
| FULL (as now; stays the default) | + pedals and tyres, weight, steering |

**Dash.** Stays at the bottom in the middle, but **lower: no more than 100 px of 720** with its margin (130 plus 10 now), so its top is at 86 % or below. Speed 72; gear 48 on its black stamp, right next to it; rev arc flatter, band 1.5 times as thick, "x1000" once; the revs figure goes (the arc says it). SHIFT!! turns the **whole gear stamp** inside out, no shaking. Wings at FULL: bars without per cent figures, one small picture each (pedal, hand lever, tyre, thermometer) in place of 8 px words; a figure appears only when out of its range. ABS and TC show only while they work or when off.
**Weight:** car from above with four tyre bars; the numbers go. **Steering:** wheel and COUNTER!!; caption and key chips go. Each can then shrink to about 60 % of its width.
Aim: FULL covers 9 % or less (12 now), DRIVER 6 %, CLEAN 3 %.

**Map.** Ring figures only at 100 and 300 m, 18 px. **Corner call** is the second most important thing on the screen: arrow 40 px, word 26, metres 26; order as now. Called 4 s ahead, at least 60 m. The arrow bends as the corner does: slight, right angle, hairpin.

**Shouts: a stage manager.** One queue, four places, one loud thing in each:
| place | what | order when two want it |
|---|---|---|
| middle top | countdown, drift burst, result | in this order |
| left, 36 % down | ONCOMING!!, TRAFFIC AHEAD | oncoming first |
| right, under the score | bonuses, penalties | penalty first |
| **narration box, top middle at 3 %** (new) | region, joined, ABS, rev cap | queue of 3, 2.2 s each |
Burst comes in 0.15 s, jitters for 0.4 s, then **stands still** while its score counts; again on each step of the multiplier. Goes in 0.12 s. Drift burst no wider than 26 % of the picture and above the horizon line (30 % down).

**Night.** When the headlights are on, paper on driving panels goes to `#d9d4c6` (contrast with ink still 12 to 13 : 1) over 2 s. Dark version (ink panels, paper lines) as a setting only: it changes the look.

**Pause.** Same page and grid. Drawn at 0.8 of the page, not 0.65: small lines 15 css px then come to 18. Left, right, up, down follow the grid. **In a sub-page keys work the sub-page:** up and down between rows, left and right change the value, Enter presses, Backspace goes back; the row in hand is black. Hints at the foot change to match. Esc opens and shuts the menu too. Enter should not end a drive without asking.
**Settings in four tabs**, as page-edge labels: PICTURE (frame rate, quality), SOUND (all sliders; P opens this same page), ROAD (time, season, weather, traffic), **DISPLAY** (level; text size 100, 125, 150 %; night paper; camera and shake from 150; calm motion). Notes in sentence case, two lines at most.
**Controls:** all keys, in three groups: drive, car, view.

**Car select.** Nearly right. Labels of 11 css px go to 12.5. SFX over the car stands still after 0.6 s. Bars show lengths; add **what tells how it drives**: power, weight, driven wheels, from `specs.js`. G and Enter hints keep their places.
**Name box, rooms:** same sizes; room code already large; add COPY.

**Race.** Rank 64 css px stays. Gap to the car ahead in metres or seconds next to it, 26 px (now only on the TAB board). Board: 18 px text, own row black. **Result:** three beats, each a panel: FINISH (0.6 s), your place (0.8 s), table; Enter skips. Drift result counts up in 0.8 s: drift, lead, bonus, total.
**First drive:** three balloons, one after another, gone once done: accelerate and steer; handbrake; menu. Never again after.
**Leftovers:** sound strip as a speech balloon in the same fonts.

**Calm motion** (also on when the system asks for reduced motion): no jitter, no slam; fades 0.15 s; no full-screen flash.

## Order of work
1. Sizes and contrast. 2. Keys in sub-pages, Esc. 3. Shout manager. 4. Dash, lower. 5. Levels and settings tabs. 6. Night paper. 7. Race and result beats. 8. Car select, first drive, leftovers. Make a mock-up of steps 1 and 4 over a real picture first, beside the old one: they touch the feel most.

## Traps
- `menu.css` lies under `manga.css` with older rules (`skewX`, `rotate`): a new class may inherit them. Look for the old one first.
- `--k` is the page's slope, yet the pause list sets it to the item's number on each item.
- `zoom` also scales `--vh` positions set inside. Check places on screen at 1280x720, 1920x1080 and a narrow window.
- Caveat Brush is loaded with **digits and . : % + only**; a comma, minus or x falls back to Sedgwick.
- Fonts come from the web: check width before they load, and offline.
- Dots behind text lower its contrast: solid paper under words.
- 18 px capitals are wide: count words before drawing boxes. English only.
- Split screen hides half of the display; the auto-drive view hides it all: test both.
- The mock-up jpgs still show Japanese letters: not to be copied.
- Pictures in place of words: try them on someone who hasn't seen them, and name them on the Controls page.

## Frame cost
Fewer figures = fewer text changes. Draw the panel edges into the clip shape (ink shape behind paper shape) and drop the four filters on moving panels; animate only transform and opacity (web.dev/articles/animations-guide). Measure with the probe in `design/performance/measure.md`, display on and off, before and after; aim under 0.5 ms a frame for the lot. Take out the hidden old meters. No new full-screen layers.

## Check in motion
1. At 1920x1080 from 70 cm: read every word on every screen. From 2 m: speed, gear, corner call.
2. Screenshot, measure: no text under 18 px, no pair under 4.5 : 1 (3 : 1 when large or locked).
3. Start slowly, wheels spinning: both rear tyres and the smoke's birth in view.
4. Drift while a region name, a near miss and an oncoming car arrive together: nothing overlaps.
5. Unplug the mouse: start, pick a car, tune, change every setting, host a room, race, leave.
6. Night, snow, fog, low sun: panels readable, not dazzling.
7. Look at the road for 10 s, then say your gear and the next corner.
8. Three levels, three text sizes, calm motion, split screen, auto drive.
9. Old and new side by side: is it the same page?


## As built (28 Dec 2026)
**The owner's rule, given while it was being built: nothing in the bottom row sits in a box.** The dash, the gearbox or weight and the steering wheel are loose ink drawings on the road. Each part has a paper edge that follows its own outline, so it reads on snow and on dark tarmac. This replaces the panels in "Dash", "Weight" and "Steering" above.

- **Dash** (`hud.js`): low rev arc, speed, gear stamp that turns inside out at the shift; pedals and tyres as small pictures with bars, a figure only when out of range; ABS and TC only at work or when off. Its top is at 86% of the height, so the rear tyres are in view.
- **Gearbox, weight, steering**: no panel, no name tag, no figures. The gearbox's edge is a fatter paper copy of what stands still in it (`edge()` in `gearbox.js`).
- **Corner call**: an arrow bent like the corner, the word, the metres; inked solid from four seconds off, 60 m at least.
- **Display settings** (`display.js`): CLEAN / DRIVER / FULL, size 100 / 125 / 150%, paper dimmed at night, calm motion.
- **Menu**: all by keys (arrows over the grid, rows and values in a sub-page, Q and E between the five settings pages), Esc opens and shuts it, P goes to its sound page, Enter while driving opens it on CAR SELECT instead of ending the drive. All keys and the dash's pictures are on CONTROLS. COPY for a room code.
- **Shouts**: one queue at the top middle for places, players and switches; the drift burst under it stands still after a moment; penalties hide the points; the result's table comes after the place.
- **Car select**: power, weight and driven wheels in place of track and height. **First drive**: three balloons, once (`firstdrive.js`).
- The hidden old meters are gone, and the filters on the dash, weight and steering.

Checked on screen at 1280x720: day, snow, night, a slide with every shout at once, gate and paddle gearboxes, weight, CLEAN and FULL, size 150%, menu by keys, a drift run's countdown, a made-up result and penalty, car select. No word under 17.5 px (as on a 1080 screen) in the menu's DISPLAY page and the driving display. Frames, 9 s each: display off p99 19.0 ms, on 20.2 ms, none over 33.
**Not built:** dark panels, plain font for the brush lettering, drift result counting up, Enter to skip the result. **Not checked:** two players, split screen, DRIVER level and calm motion by eye, the sequential stick, 1920x1080, offline fonts.
