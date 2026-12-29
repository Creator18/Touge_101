# 143. Brakes: bias, heat and fade, ABS as real units do it, handbrake

Research only, 2026-12-28. Tags: **[S#]** sourced, **[D]** derived, **[M]** measured on a headless copy of the game's physics (see 135; the project was not edited), **[E]** estimate.

## 1. What the game does now

| Thing | Now | Where |
|---|---|---|
| Strength | 8600 N·m at 1550 kg, by mass and a per-car factor; garage parts +10, 25, 40 % | specs.js:531 |
| Bias | front 52–75 %, from weight split and tyre grip | specs.js:536 |
| Delay | none past the key's own ramp | index.html `FOOT` |
| Heat, fade | none | |
| ABS | holds each wheel at exactly 1.15 × peak slip | drive.js:716–720 |
| Rear pressure limit (EBD) | none beyond the fixed bias | |
| Handbrake | 2600 N·m a rear wheel by mass; clutch and centre coupling open | drive.js:711 |
| Drums | same as discs | |

ABS now [M]: slip sits between .109 and .113 through the whole stop. No real unit does that. It never pulses.

## 2. What real cars do

**One stop is cheap; a mountain is not.** Heat into a disc = energy ÷ (mass × 500 J/kg K). The GT86's front disc is 294 × 24 mm and 6.9 kg [S1]. One stop from 100 with driver: +50 °C [D].

A hard downhill: braking from 90 to 45 km/h every 8 s on a 7 % slope, ambient 20 °C, front discs [D, my model: air cooling 20 + 9 v^0.8 W/m²K, plus glow]:

| | 1 min | 2 | 3 | 5 | Cooling time |
|---|---|---|---|---|---|
| GT86 | 219 °C | 338 | 412 | 488 | 166 s |
| AE86 | 249 | 379 | 455 | 527 | 150 |
| GT-R (110→50) | 258 | 396 | 479 | 560 | 156 |
| '67 Mustang | 229 | 362 | 450 | 549 | 201 |
| Carry (65→35) | 141 | 218 | 269 | 325 | 181 |

Owners' readings agree in size: 392–394 °C at a track day in a Clio, another "500+" before ducts [S2, forum].

**Fade.** Pads lose friction above their range. A good street-track pad: 0.41 average from 0 to 500 °C [S3]. Ordinary pads go off somewhere from 300 °C [E]. A train pad fell from .6 to .2 between 180 and 350 °C [S4]: the shape, not our numbers. Car and Driver tested by sets of five stops from 100 mph until pedal effort, travel or distance grew [S5].

**Fluid.** Boils at 205 °C dry, 140 wet (DOT 3); 230 and 155 (DOT 4) [S6, S7]. Then the pedal goes to the floor. It takes many minutes, and lags the pad by a long way; it peaks after stopping [S7].

**ABS.** Watches wheel deceleration and slip; dumps pressure, holds, then rebuilds 5–10 times slower than the first press [S8, one slide deck]. Real wheels swing between about 5 and 20 % slip, several times a second [E, 4–8]. A patent gives 2–4 Hz for a forced slow mode [S9]. On most surfaces it shortens the stop; on loose gravel it lengthened it by 27 % on average [S10], because a locked wheel ploughs up a wedge.

**Which cars have it.** No ABS: AE86, old A110, '67 Mustang, Carrys, early Elise. GT3: adjustable race ABS.

**Bias.** Wanted front share = b/L + z·h/L at deceleration z (in g). GT86 at 1 g: .53 + .18 = .71. Cars after about 2000 set a high rear share and let EBD hold the rears just below the fronts' slip [E].

**Handbrake.** Holds the rear only, by cable. Road cars' small drum inside the disc is weak when hot; rally "hydraulic" ones lock at once [E].

## 3. How simulators do it

- One heat store per disc (four numbers), one fade curve. Steps once a frame is enough.
- ABS as a valve with memory. A bang-bang rule at 360 Hz works: tried below.
- Fluid temperature: a second slow store. Rarely worth it.

## 4. The gap, by how much it is felt

1. **Downhill has no price.** Brake as late as you like for ten minutes. In every touge story the brakes are the clock.
2. **ABS has no pulse**, so nothing says "you are at the limit": no judder, no chirp.
3. Hot rear or front shifts the balance as it goes on.
4. Pedal lag .1–.2 s: hidden inside the key ramp.
5. Drums (Carry, rear of the Mustang): fade sooner, grab.

**A rule question for the owner:** he excluded *wear*. Heat fade is not wear: it comes back when the disc cools. It is written here as in scope. Make it an aid switch ("brake heat") if he does not want it.

## 5. Recommended model

**A. ABS that cycles.** Tried [M], 80–0 km/h:

| | Now, m | Cycling, m | Cycles a second | Slip, 10–90 % |
|---|---|---|---|---|
| GT86 dry | 20.9 | 22.1 (+6 %) | 5.6 | .04–.14 |
| GT86 wet | 26.3 | 28.1 | 5.6 | .04–.16 |
| GT-R dry | 17.0 | 17.4 (+2 %) | 7.6 | .04–.14 |
| 488 dry | 14.5 | 14.8 | 2.8 (barely needed) | .03–.06 |
| Carry dry | 31.1 | 33.2 | 2.8 | .04–.15 |

```
sl = (|v| - |u|) / max(|v|,3) / peakRatio          // 1 = best slip
if sl > 1.35            mode = dump                 // p -= 8/s
if dump and sl < 1.0    mode = build, tb = 0
build: p += (tb < .03 ? 3 : 1.2) per second         // tuned by the trial
v < 1.5 m/s: off.   brake torque *= p
rears: both use the lower p of the two (select-low)  // steadier; not tried
```
It is honest: it works through brake torque, not by setting wheel speed. The `floor` clamp goes.
Report `s.absOn` and each p for the sound and the pedal light (146).
Newer cars: rebuild 2.0/s, dump at 1.2. Older (996, S2000, C5 age): as above.
Default off for cars that never had it, if the owner agrees; the aid switch stays for all.

**B. Disc heat.**
```
Q     = brakeForce * |u| * .9                       // W into the disc, .1 to the pad
hA    = area * (20 + 9 * v^.8)                      // W/K; area .19 m2 at 6.9 kg, by mass^(2/3)
T    += (Q - hA*(T-Ta) - 5.7e-8*.55*area*(TK^4 - TaK^4)) * dt / (disc * (450 + .35 T))
mu(T) = 1 below knee; falls to 'low' over 'span'; .92 below 60 C for race pads
```

| Pads | Knee °C | Span | Low | Basis |
|---|---|---|---|---|
| Drum, old lining | 230 | 200 | .5 | E |
| Stock road | 330 | 250 | .55 | E |
| Sport pads + lines (garage) | 480 | 250 | .7 | S3 / E |
| Big kit: disc × 1.5 | 480 | 250 | .7 | E |
| Race: disc × 1.7 | 650 | 250 | .8, .85 when cold | E |

| Front disc, kg | |
|---|---|
| Carry 3.6, A110 4, AE86 4.6, Elise 5 | E |
| GT86, S2000, RX-7 6.9–7.5 | S1 / E |
| 996 8.5, Evo 9, Civic R 9.5, C7 9 | E |
| Viper 11, GT-R 11.5, F599 (carbon-ceramic) 7 at 800 J/kg K | E |
| 488 GT3 12, '67 Mustang 7.5 | E |

Rear discs .7 of these.
On that table a stock GT86 begins to fade after about two minutes of flat-out downhill, and has lost a sixth of its bite by three [D]. Most drives will never see it. That is right.

**C. EBD** for cars after 2000: rear p held so rear slip ≤ front slip. Lets base bias go rearward by .04.

**D. Handbrake:** leave. Scale by rear disc fade.

## 6. Traps

- **Law: a normal S press must not lock the fronts.** Fade lowers torque only, so it cannot break it. Cold race pads neither.
- The held foot (`FOOT`) eases off when it feels lock. With faded brakes the player gets less than he asks; the foot should press harder up to the full pedal, as people do.
- Bang-bang ABS at 360 Hz with a stiff wheel can chatter near walking pace; hence the 1.5 m/s cut-out.
- Fading fronts move balance rearward: a hot car may start to turn in under braking. Real, but run `trailBrake` hot.
- AI does not know its brakes are fading. Give it T, or it will run wide on every long descent. Traffic stays without.
- Reset temperatures on respawn and at race start.

## 7. Tests

| Test | Now | Pass |
|---|---|---|
| ABS cycles a second, GT86 dry | 0.5 | 4–8 |
| ABS longer than perfect hold | – | 2–8 % |
| ABS slip range | .109–.113 | .03–.20 |
| Steer while in ABS at 80, .4 g | works | no spin, line held |
| One stop from 100, front disc, GT86 | – | +45 to +60 °C |
| Descent above, 3 min, GT86 stock | – | 380–440 °C, 10–20 % less brake |
| Same, sport pads | – | under 3 % less |
| Cruise at 60 after it, 3 min | – | below 200 °C, full bite |
| Lab `brake.hold`, ABS off, hot and cold | pass | pass |
| Fresh stops, all cars | table in 135 | same ± 1 % with ABS off |

**Not found:** friction against temperature for any stock pad on these cars; disc weights except the GT86's; measured downhill disc temperatures in Japan; ABS dry and wet gains (NHTSA's file refused). NHTSA's site refused; not used beyond search extracts.

## Sources
- S1 https://www.supercheapauto.com.au/p/basco-brake-disc-rotor/SPO10484587.html (6.9 kg) and https://www.fensport.co.uk/products/front-brake-discs-genuine-toyota-gt86-brz (search extract)
- S2 https://cliosport.net/goto/post?id=7972338 (forum, search extract)
- S3 https://www.ferodoracing.com/products/car-racing/brake-pads/DS2500 (search extract)
- S4 https://www.mdpi.com/1996-1944/17/1/189 (search extract)
- S5 https://autos.yahoo.com/power-stop-040000782.html (search extract)
- S6 https://en.wikipedia.org/wiki/Brake_fluid (search extract)
- S7 https://publications.lib.chalmers.se/records/fulltext/162888.pdf (Neys, Chalmers thesis on brake temperature models)
- S8 https://www.scribd.com/presentation/531253351/Report-Template (weak; search extract)
- S9 US patent 8831850 (search extract)
- S10 SAE 1999-01-1287 (search extract)

## As built (2026-12-28)

- **ABS** is a valve per front wheel and one for both rears (select-low), as in A. Older cars dump at 1.35 and rebuild at 1.2 a second, newer ones 1.2 and 2.0. It no longer sets wheel speeds.
- **Disc heat and fade** as in B, on in every car (`specs.js` `DISC`, `PADS`, `PADS_OF`; `state.discs`, `state.bite`). Garage brakes change disc weight and pads. It is heat, not wear: it comes back as the disc cools. Back to 20 deg C on a reset.
- The AI presses harder as its brakes fade (`bite`, handed to it by autodrive.js and race.js `observe`).
- **Not built:** EBD (tried in 137: it let the rears go too early; with the ABS on the rears have their own valve), pedal lag, fluid boiling, ABS off by default on cars that never had it (owner's choice).

| Test | Result |
|---|---|
| ABS, dry, 80-0: GT86 / GT-R / S2000 / Carry | 22.2 / 18.4 / 20.3 / 38.5 m; 6.7 / 8.5 / 4.2 / 2.3 pulses a second; slip .03-.21 |
| Against the best steady pedal | 3-5 % shorter, dry and wet (it works each wheel by itself); Carry 5 % longer |
| Steering half lock with ABS working | no spin, slide angle under 6 deg |
| One stop from 100, front disc, GT86 | +46 deg C |
| 7 % descent, 3 min, GT86 stock | 405 deg C, 7 % less brake (sheet hoped for 10-20); 12-13 % after 3.5 min |
| Same, sport pads | no loss |
| 3 min at 60 after it | 161 deg C, full bite |
| Handling matrix, ABS off | 68 of 68, unchanged; stops the same |
| ABS on, dry, all cars | all pass; snow: GT86, Carry and S2000 miss a bar, no spins |
| Kerb lab / AI lab / cost | unchanged |

Test with `.claude/skills/car-physics/scripts/brake-lab.js`. Not tested: by hand, races, multiplayer. Not measured: how the AI copes on one long real descent.

**Owner, 2026-12-28: keep brake fade.** Heat is not wear; it stays on in every car.
