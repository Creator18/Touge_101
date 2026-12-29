# 146. Feeling it: sound, rumble and body movement from the physics

Research only, 2026-12-28. Tags: **[S#]** sourced, **[D]** derived, **[E]** estimate, **[code]** read in the source.
The camera is item 150; the ring smoke 148. This sheet covers what the player hears, feels in a pad, and sees the body do.

## 1. What the game does now [code]

| Channel | Now | Where |
|---|---|---|
| Engine | one car's recordings (BAC Mono) for all cars, pitched by revs, mixed by the **pedal** | src/audio/audio.js:70–100, 176–190 |
| Limiter | a loop faded in over the last 7 % of revs | audio.js:189 |
| Gearbox whine | by road speed | audio.js:193 |
| Pops | on a lift from high revs | audio.js:199 |
| Tyre squeal | from the worst wheel's *mark* value, so it starts at 1.1 × the grip peak; full at about twice it | audio.js:202–208 |
| Light scrub | same trigger; not lighter slip at all | audio.js:214 |
| Wind | grows with v² | audio.js:216 |
| Road noise | **none** | |
| Gravel, grass, kerb, joints, puddles | none | |
| Suspension knocks, bottoming, landing | none | |
| Turbo, dump valve, clutch judder, ABS, brake squeal | none | |
| Gearshift | none; the revs just change | |
| Pad | no support at all: no input, no rumble | |
| Body | heave, pitch, roll of the springs, true size; no engine shake, no wheel movement | drive.js:912–918 |

Two faults matter. **The tyres are silent until they have already let go**, so the squeal says "too late", never "nearly". And with the engine off-throttle at speed the car is almost silent, for want of road noise.

## 2. What real cars do

**Speed is heard.** Take engine sound away and drivers think they are slower, and drive faster: found at 100 and 120 km/h, though one simulator study found no effect [S1]. Below about 600 Hz sound carries much of it [S1].

**Road noise** beats the engine above about 40 km/h in a normal car [S2]. It grows about 30 dB per tenfold speed, between 13 and 50 by car [S3]: ×2 speed, +9 dB. A 2025 test gives 15–16 dB from 30 to 80 km/h [S2].

**Squeal** comes from tread blocks sticking and slipping sideways. It appears within a band of *sideways slip speed*, whatever the road speed [S4]. So it needs sin(slip) × v, not slip alone: a slow hairpin squeals at more angle than a fast bend. Japanese low-drag tyres squeal sooner [S4]. No frequency found; the game's recording at 1.4 kHz is high for a road tyre, 600–1000 Hz [E]. Wet and loose ground do not squeal; they hiss and crunch.

**The front going light** (140) comes before the limit: aligning torque falls first.

**Hands and seat.** Body on springs 1–2 Hz, wheels 10–15 [137]. Feel through the wheel and body is useful from 10 to 50 Hz [S5]; drivers judge the road surface by it [S6].

**Other games.** GT7: slip comes as a shudder that rises to a buzz; ABS as catch-and-release in the brake trigger [S7]. F1 22: the triggers stiffen on lock-up or wheelspin; kerbs are felt on their own side [S8].

**Browsers.** `playEffect('dual-rumble', {strongMagnitude, weakMagnitude, duration})`; Chrome and Edge yes, Firefox no, iPhone no [S9]. A new call replaces the last [S9]. So call it at 20–30 Hz with 60 ms length, and look for `vibrationActuator.effects` first.

## 3. How to do it cheaply

All inputs are once a frame, from the state. Sounds are Web Audio nodes already in use: noise → band-pass → gain. About six more nodes for the player's car, two for others. No recordings needed for road, gravel, wind, ABS or knocks. Physics gives *peaks between frames*, so keep the largest value per frame in the 360 Hz loop: `s.peak.load[i]`, `s.peak.bump`.

## 4. The gap, by how much it is felt

1. **Tyres talking before the limit**, front and rear with different voices.
2. **Road noise** with speed and surface.
3. Knocks and landing.
4. **Turbo whistle and dump valve**, once 141 gives boost.
5. ABS pulse (143), kerb, joints.
6. Engine heard under load, not under pedal; a dip at each shift.
7. Rumble: only for players with a pad, which the game does not yet read. Keyboard is the owner's input. Last.
8. Every car with its own engine: a job of its own (recordings and licences).

## 5. Recommended model

**A. Tyres.** Per axle, on dry hard ground:
```
u    = work                                    // slip over peak slip, max of the axle's two, load-weighted
vs   = |v| * sin(slip)                         // sideways slip speed, m/s
talk = smooth(.65, 1.0, u) * smooth(.4, 1.2, vs)          // 0..1 before the limit
cry  = smooth(1.0, 1.9, u) * smooth(1.0, 3.0, vs)          // past it
gain = load share * (.18*talk + .5*cry^1.3)
pitch: front .80 + .15*u ; rear .68 + .15*u    // of the present loop: about 1.1-1.3 and .95-1.15 kHz
under pure braking or wheelspin: use kn, rougher (add 25 Hz tremble)
```
Front = higher; it means "running wide". Rear = lower; "stepping out". Use the present squeal loop twice.
`s.light` (140) adds a dry scrub noise at 300–500 Hz from .5 up.
Louder with tyre heat over the window +3 dB; wet: no squeal, a hiss at 2–4 kHz by water depth (131).

**B. Road.**
```
road = k_surface * (v/22)^1.5                  // +9 dB per doubling
asphalt smooth: k .10, band 250 Hz + 900 Hz ; coarse k .16, 180 + 700 ; tunnel: x1.6 with .4 s echo
gravel k .35 low-pass 1.5 kHz plus random stones, 5 + 2v a second ; grass k .2, 400 Hz ; snow k .12, 200 Hz
```
[all E; mix by ear so that at 60 km/h, throttle shut, road noise is clearly there]

**C. Blows.** From each wheel's peak spring rate of change and the bump stop:
`knock = clamp((peakLoad/static - 1.6) / 1.5, 0, 1)` → present `thud` with low-pass 120–300 Hz, panned to the wheel. Body on the road: scrape (noise 1–3 kHz) while in contact.

**D. Engine by load.** Mix on/off by torque ÷ full torque from 141, not pedal. Cut to 'off' for the shift's open time, a gear clack at the end (20 ms, 200 Hz + 1.2 kHz). Auto-blip gives its own flare.
Turbo: sine + narrow noise, 2.5–9 kHz by √boost × revs, gain .03·boost²; dump: noise sweep 6 → 1.5 kHz, .25 s, when boost > .4 and throttle shuts.
ABS: 30 ms ticks at the valve's true cycles.

**E. Body picture.** Keep the true spring movement: never exaggerate in the physics. For the eye, multiply only what is drawn, body roll and pitch × 1.0–1.3, as a setting [E]. Add wheels moving in their arches (137), and an engine rock of .3° × torque share about the long axis on front-engined cars: the '67 Mustang 1.2° [E].

**F. Pad, if one is ever added.**

| Event | Strong (low) | Weak (high) |
|---|---|---|
| Front talk / cry | 0 | .15–.4 |
| Rear slide | .2–.5 | 0 |
| ABS | .3 at its own beat | 0 |
| Kerb, joint | knock | .2 |
| Limiter | 0 | .25 |
| Hit | .4–1, 120 ms | .5 |

**Per type:** kei: more road and engine, thin (k × 1.4). Old cars: × 1.3, less damping, more creak. GT: × .7. Race: × 1.8, stones on the floor, gearbox whine × 3.

## 6. Traps

- With slip steering a held key sits near the peak for whole corners. `talk` at full volume would drone. Hold it at −15 dB under the engine, and duck it 3 dB after 1.5 s of steady slip.
- Squeal from the *worst* wheel makes an unloaded inside wheel scream. Weight by load.
- Sound must never lead the physics: read state after the step, no smoothing over 50 ms.
- Remote cars send no wheel data; give them only `cry` from their slip angle.
- A compressor on the master will pump when a knock hits. Give knocks their own path.
- English only on any setting name; the settings panel's look belongs to 152.
- Rumble at full strength for long is unpleasant and drains pads: cap the sum at .6.

## 7. Tests

| Test | Now | Pass |
|---|---|---|
| Slow lock-on at 80 km/h: first tyre sound at | > 100 % of grip | 75–90 % |
| Time from first sound to the peak, held key | < 0 | .15–.4 s |
| Blind test: running wide or stepping out? 10 clips | cannot tell | 8 of 10 |
| Level at 100 against 50 km/h, throttle shut | wind only | +8 to +12 dB |
| 15° slide at 20 km/h and 90 km/h | same | quieter at 20 |
| 30 cm landing | silent | a thump within 1 frame (17 ms) |
| Six cars at once, CPU of audio | – | under 1 ms a frame |
| Straight at 80 on dry | no squeal | no squeal |

**Not found:** measured squeal frequency or loudness against slip for car tyres; any published mix from Forza or GT; the text of the Japanese squeal paper beyond its abstract.

## Sources
- S1 https://www.frontiersin.org/journals/psychology/articles/10.3389/fpsyg.2024.1391271/full (review; search extract)
- S2 https://czasopisma.pan.pl/Content/134212 and https://dael.euracoustics.org/confs/fa2025/data/articles/000474.pdf (search extract)
- S3 https://www.trl.co.uk/uploads/trl/documents/LR601.pdf (search extract)
- S4 Nippon Gomu Kyokaishi vol. 67 no. 2, squeal in cornering, https://www.jstage.jst.go.jp/browse/gomu/67/2/_contents/-char/en (abstract, search extract)
- S5 https://arxiv.org/html/2504.11097v1 (search extract)
- S6 https://bura.brunel.ac.uk/bitstream/2438/1294/3/s4.pdf (search extract)
- S7 https://www.playstation.com/en-us/editorial/how-gran-turismo-7-harnesses-the-power-of-ps5/ (search extract)
- S8 https://blog.playstation.com/2022/06/20/how-ps5s-dualsense-controller-is-making-ea-sports-f1-22-an-incredibly-authentic-racing-experience/ (search extract)
- S9 https://developer.mozilla.org/en-US/docs/Web/API/GamepadHapticActuator/playEffect and https://caniuse.com/mdn-api_gamepadhapticactuator_playeffect (search extract)


## As built (28 Dec 2026)

- New `src/audio/feel.js`: the car's state in, sound levels out, no audio in it, so it can be measured. `audio.js` plays them.
- **Tyres** speak before they let go, one voice per axle: front higher (running wide), rear lower (stepping out), weighted by load. **Changed from section 5:** they start at .35 of peak slip, not .65, because at .65 the tyre already gives 96 to 100 % of its grip. No squeal in the wet or snow.
- **Road noise** by speed and ground (tarmac, gutter, pavement, dirt with stones, grass, snow), a hiss in the wet, and a tunnel echo. New ROAD slider in the pause menu.
- **Blows:** each wheel's sudden load gives a thud on its side; scraping sills and roof are heard. Blows have their own way out so they don't duck the rest.
- **Engine** follows what it is really given: silent throttle during a shift and on the limiter, a clack as the gear goes home, turbo whistle and dump valve, ABS ticks.
- **Body:** engines that lie along the car lean it at full throttle: 1.2 degrees on the '67 Mustang, .2 to .8 on the others (estimates).

| Test | Before | Now | Bar |
|---|---|---|---|
| First tyre sound, wheel wound on slowly at 80 | after the peak | 72 to 86 % of best g | 75 to 90 %: **AMG GT3 72 and Hoonicorn 73, just early** |
| Warning before the peak, held key | none | .22 to .37 s (RX-7 2.2) | .15 to .4 |
| Road noise, 100 against 50 km/h | none | +8.5 dB | +8 to +12 |
| 15 degree slide, 20 against 90 km/h | same | a third as loud | quieter at 20 |
| 30 cm drop | silent | a thump | within a frame |
| Hard cornering and braking | | no false knocks | none |
| Sound, ms a frame, one car | | .08 | under 1 (six cars) |
| 34 cars, both setups; kerbs | | 68 of 68; 33 miss, as before | |

Loudness on a tap (GT86, stock mix, dB): engine at 60 shut -28, full -25; road at 60 -35, at 100 -28, at 200 -21; tyres near the limit -40, held past it -20.
The 72 to 86 % range is from all 34 cars before the last rise in tyre volume; three were rerun after it and came out about 2 points earlier.

**Left out:** gamepad rumble (the game reads no gamepad), an engine recording for each car (needs recordings and licences), extra body roll for show.
**Not done:** the blind listening test. Nobody has judged the mix by ear. Not tried: six cars at once, multiplayer, split screen, the tunnel echo.
