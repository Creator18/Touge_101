# Touge 101

A low-poly, cel-shaded mountain-pass racing game in the browser (three.js, plain ES modules, no build step).

## Run it

Needs Python 3 (any recent version) and a modern browser.

```
python tools/serve.py 5173
```

Add `--lan` to play from another device on the same network (it prints the address).

Then open http://localhost:5173. Pick a car on the select screen (← → to turn the ring, G to tune, Enter to drive).

## Driving

- W / ↑ throttle, S / ↓ brake and reverse, A D / ← → steer, Shift / Space handbrake
- Braking: tap S for a light brake; hold it for hard braking that still steers. With ABS on, holding S goes to full pedal and the ABS keeps the wheels from locking (the shortest stop). With ABS off, holding S stops at a firm pedal just short of locking on a dry road; in the wet or snow, or light over a crest, it can still lock. Double-tap S and hold to stamp on the brakes (full pedal: with ABS off the wheels lock)
- B turns ABS on or off (also under ASSISTS in the pause menu; saved)
- Q / E shift (with the manual gearbox)
- R steps the rev cap (off → 3000 → … → 7000 rpm), any time while driving
- Backspace back to start, N new road, Enter leave the car
- Esc pauses. The pause menu has the driving assists (gearbox, traction control, ABS, rev-match, rev cap, steering, suspension; the rev cap is also on R) and multiplayer. Both are only available in free roam, not during a race.
- In a race: Tab shows the standings

## Traffic

In free roam the road has traffic. Japan keeps left, so cars going your way are ahead of you in the left lane (slower: overtake them), and cars coming the other way are in the right lane. A pop-up on the left calls each one out about 260 m before you meet it, with its lane and the distance counting down. Hit one hard and it's knocked loose and slides to a stop.

You can set the density (off, low, medium, high) under Settings in the pause menu, and it's saved. Races and drift runs have the road to themselves. Online, each player sees their own traffic.

## Multiplayer

Esc → MULTIPLAYER. One player hosts a room and gets a 4-letter code; the other joins with it. The host picks the invite:

- **Free roam**: both drive the same road. CATCH UP TO P1/P2 in the pause menu puts you beside the other car at its speed. The host can still start a race at any time.
- **Race**: a grip race (distance down the road) starts as soon as the guest is on the road.
- **Drift race**: a drift race starts as soon as the guest is on the road.

Once connected, the host can start either kind of race from the same panel.

## Drift races

Drift races run on a twistier road: tight bends one after another, short straights.

- **Drift points**: slide the car (past about 12° above 25 km/h). Points come from the angle × speed × the multiplier, and they bank when the slide ends.
- **Multiplier**: it goes up a step for every 2 s you hold a drift, and a step when you start the next drift within 2.5 s. Wait longer and it drops a step, then another every 2.5 s, back to ×1.
- **Crash**: hitting a barrier or the other car mid-drift (or spinning round, or a reset) loses that drift's points, and the multiplier goes back to ×1.
- **Score**: drift points + 60 points for every second in the lead + 1,500 for leading at the flag. Highest score wins.
- **Solo**: Esc → DRIFT RUN is the same thing alone, against the clock and your best score.

The connection is peer-to-peer (WebRTC through PeerJS). Some strict networks block it without a TURN server.

## Project layout

```
index.html            the page: loads everything below and runs the frame loop
src/
  world/              the endless road and its land (world.js), road pieces and shared
                      materials (track.js), day/night and weather (climate.js), traffic
  driving/            the car physics (drive.js), drift scoring
  cars/               the car list and loading (cars.js), low-poly builds, tuning panel;
    kit/              shared parts (rims, bodywork, materials)
    procedural/       the fully procedural car
  effects/            skid marks, tyre smoke, spray, contact shadow
  render/             ink outlines, shared shader effects, speed lens, manga speed lines,
                      the wet road's mirror
  ui/                 HUD, minimap, car select, pause menu, their styles (menu.css)
  audio/              engine, tyres, wind, weather, music
  net/                peer-to-peer link and two-player rooms
  race/               races, car-to-car contact, the AI drivers and engineers
  dev/                dev helpers loaded from the console (autopilot, turn tests)
assets/
  models/             the car models the game loads
  sounds/             engine and tyre recordings, music
  source/             original downloads the low-poly models were made from (not deployed)
tools/                dev server (serve.py) and the model conversion scripts (Node)
.github/workflows/     itch.yml: on every push to main, uploads index.html, src/ and
                      assets/models + sounds to itch.io with butler
```

## Model credits

The cars and city towers were made from these downloads (Sketchfab), cut down to low poly and recoloured. The files as downloaded are in
`assets/source`; the changed ones are in `assets/models`. NC: not for commercial use. SA: changed versions keep the same licence.

| Model | Author | Licence |
|---|---|---|
| [1963 Alpine Renault A110 (LP)](https://sketchfab.com/3d-models/1963-alpine-renault-a110-lp-3e484a40d9be49d5b6f94c259b88c9be) | KrStolorz | [SKETCHFAB Standard](https://sketchfab.com/licenses) |
| [1984 Suzuki Kei Truck](https://sketchfab.com/3d-models/1984-suzuki-kei-truck-c08fd6d5410b4a4099043033907616bd) | Hubcap1235 | [CC-BY-4.0](http://creativecommons.org/licenses/by/4.0/) |
| [1991 RWB Porsche 911 964](https://sketchfab.com/3d-models/1991-rwb-porsche-911-964-9f712de78b164191a556729086a29d03) | Ddiaz Design | [CC-BY-NC-SA-4.0](http://creativecommons.org/licenses/by-nc-sa/4.0/) |
| [1993 VeilSide C-II Mazda RX-7 Fast & Furious](https://sketchfab.com/3d-models/1993-veilside-c-ii-mazda-rx-7-fast-furious-e145e48775b8460da9de844769cc407b) | Ddiaz Design | [CC-BY-NC-SA-4.0](http://creativecommons.org/licenses/by-nc-sa/4.0/) |
| [2000 Porsche 911 Carrera (996)](https://sketchfab.com/3d-models/2000-porsche-911-carrera-996-537f06116f1f40d7bc0de28a7ab653da) | Ddiaz Design | [CC-BY-NC-SA-4.0](http://creativecommons.org/licenses/by-nc-sa/4.0/) |
| [2001_honda_s2000](https://sketchfab.com/3d-models/2001-honda-s2000-4ac879f5d6d7424b9e053f4b9354341e) | 007 | [CC-BY-4.0](http://creativecommons.org/licenses/by/4.0/) |
| [2002 Honda NSX-R](https://sketchfab.com/3d-models/2002-honda-nsx-r-8670a689a4434bafb03986329c0ce101) | OUTPISTON | [CC-BY-NC-SA-4.0](http://creativecommons.org/licenses/by-nc-sa/4.0/) |
| [2010 Mercedes SLS AMG](https://sketchfab.com/3d-models/2010-mercedes-sls-amg-fa3fd5eeea674f37bb03283f2c53d563) | Dave Love SketchFab | [CC-BY-4.0](http://creativecommons.org/licenses/by/4.0/) |
| [2014 Koenigsegg One-1](https://sketchfab.com/3d-models/2014-koenigsegg-one-1-d21c0d3ee5094938889a26d7215b91e5) | Ddiaz Design | [CC-BY-NC-SA-4.0](http://creativecommons.org/licenses/by-nc-sa/4.0/) |
| [2014 Porsche Cayman S (981)](https://sketchfab.com/3d-models/2014-porsche-cayman-s-981-03e383400bb74626bcdedbbe198a5849) | Ddiaz Design | [CC-BY-NC-SA-4.0](http://creativecommons.org/licenses/by-nc-sa/4.0/) |
| [2015 Bugatti Atlantic - Concept Car](https://sketchfab.com/3d-models/2015-bugatti-atlantic-concept-car-cc04ce7b78ef4fb3b1c7ee9a232fb220) | Ddiaz Design | [CC-BY-NC-SA-4.0](http://creativecommons.org/licenses/by-nc-sa/4.0/) |
| [2015 Dodge Challenger SRT Hellcat LB★WORKS](https://sketchfab.com/3d-models/2015-dodge-challenger-srt-hellcat-lbworks-1d07da39e8fd4700a2d9a49949bcfd1e) | Ddiaz Design | [CC-BY-NC-SA-4.0](http://creativecommons.org/licenses/by-nc-sa/4.0/) |
| [2015 W Motors Lykan HyperSport](https://sketchfab.com/3d-models/2015-w-motors-lykan-hypersport-02da7dcf2943476082ce103581600c94) | Ddiaz Design | [CC-BY-NC-SA-4.0](http://creativecommons.org/licenses/by-nc-sa/4.0/) |
| [2016 Ford Focus RS](https://sketchfab.com/3d-models/2016-ford-focus-rs-27e25fcead154e62a1dd8e92ccedb691) | Ddiaz Design | [CC-BY-NC-SA-4.0](http://creativecommons.org/licenses/by-nc-sa/4.0/) |
| [2018 Alfa Romeo 4C Type 960](https://sketchfab.com/3d-models/2018-alfa-romeo-4c-type-960-0b21093485e242358f40c2d060a488bb) | Ddiaz Design | [CC-BY-NC-SA-4.0](http://creativecommons.org/licenses/by-nc-sa/4.0/) |
| [2019 Subaru BRZ Artisan Spirits ARS GT Body Kit](https://sketchfab.com/3d-models/2019-subaru-brz-artisan-spirits-ars-gt-body-kit-028e771c6193460db5b2d072611f6e6b) | Ddiaz Design | [CC-BY-NC-SA-4.0](http://creativecommons.org/licenses/by-nc-sa/4.0/) |
| [2022 Apollo Project Evo](https://sketchfab.com/3d-models/2022-apollo-project-evo-a40c43d3c65c42faa8793cbe59adb17b) | OUTPISTON | [CC-BY-NC-SA-4.0](http://creativecommons.org/licenses/by-nc-sa/4.0/) |
| [2022 Toyota GR86 - EU](https://sketchfab.com/3d-models/2022-toyota-gr86-eu-2724aadbf88b4706a26cf7d1b2332d0c) | Ddiaz Design | [CC-BY-NC-SA-4.0](http://creativecommons.org/licenses/by-nc-sa/4.0/) |
| [2023 Koenigsegg Jesko Attack](https://sketchfab.com/3d-models/2023-koenigsegg-jesko-attack-18240b21b4d747c7b7e86a404c3a195a) | Ddiaz Design | [CC-BY-NC-SA-4.0](http://creativecommons.org/licenses/by-nc-sa/4.0/) |
| [2023 XENO GTspec Wide Body Toyota GR86 (ZN8)](https://sketchfab.com/3d-models/2023-xeno-gtspec-wide-body-toyota-gr86-zn8-e60d6a3c73bf42369c045099ef0adf07) | Ddiaz Design | [CC-BY-NC-SA-4.0](http://creativecommons.org/licenses/by-nc-sa/4.0/) |
| [3K FOLLOWERS](https://sketchfab.com/3d-models/3k-followers-d244c2298cc74fdb9a5bef4ebb661b5c) | Stéphane Agullo | [CC-BY-4.0](http://creativecommons.org/licenses/by/4.0/) |
| ['67 Mustang](https://sketchfab.com/3d-models/67-mustang-e06683c225c24937bb0dab09a17840da) | Nick Broad | [CC-BY-4.0](http://creativecommons.org/licenses/by/4.0/) |
| [Audi R8](https://sketchfab.com/3d-models/audi-r8-0e5c6feed3ff489093e33e686dd8f796) | Randomness | [CC-BY-4.0](http://creativecommons.org/licenses/by/4.0/) |
| [Chevrolet Corvette (C7)](https://sketchfab.com/3d-models/chevrolet-corvette-c7-2b509d1bce104224b147c81757f6f43a) | Martin Trafas | [CC-BY-4.0](http://creativecommons.org/licenses/by/4.0/) |
| [Dodge Viper SRT [Free]](https://sketchfab.com/3d-models/dodge-viper-srt-free-b4234b7970fa464faaecaf637acb0912) | Black Snow | [CC-BY-4.0](http://creativecommons.org/licenses/by/4.0/) |
| [Ferrari 296 GT3 · www.vecarz.com](https://sketchfab.com/3d-models/ferrari-296-gt3-wwwvecarzcom-a463226115184535928ec75660c6571f) | vecarz | [CC-BY-NC-4.0](http://creativecommons.org/licenses/by-nc/4.0/) |
| [hans Mazda rx7](https://sketchfab.com/3d-models/hans-mazda-rx7-a8ff7482a421428b8a017f577264406a) | uzb_rx7 | [CC-BY-4.0](http://creativecommons.org/licenses/by/4.0/) |
| [Hoonicorn- A tribute to Ken Block (Updated)](https://sketchfab.com/3d-models/hoonicorn-a-tribute-to-ken-block-updated-e645466636304e5c86e91103608aed38) | Chaserfan | [CC-BY-4.0](http://creativecommons.org/licenses/by/4.0/) |
| [Low Poly Skyscrapers](https://sketchfab.com/3d-models/low-poly-skyscrapers-4d51f4281a8649528569021411820d28) | exleute | [CC-BY-4.0](http://creativecommons.org/licenses/by/4.0/) |
| [Mazda RX-7 (Car)](https://sketchfab.com/3d-models/mazda-rx-7-car-404b2aefdf084f01bc3d75559c9c4088) | Anokino | [CC-BY-4.0](http://creativecommons.org/licenses/by/4.0/) |
| [Mclaren 765LT · www.vecarz.com](https://sketchfab.com/3d-models/mclaren-765lt-wwwvecarzcom-2c9a88b5c2c845509cc18b2cfe631954) | vecarz | [CC-BY-NC-SA-4.0](http://creativecommons.org/licenses/by-nc-sa/4.0/) |
| [Mercedes-AMG GT3 Red Bull Racing](https://sketchfab.com/3d-models/mercedes-amg-gt3-red-bull-racing-035f061cb6624effbc483d5f9b5ecaba) | VTX | [CC-BY-NC-SA-4.0](http://creativecommons.org/licenses/by-nc-sa/4.0/) |
| [Mitsubishi EVO](https://sketchfab.com/3d-models/mitsubishi-evo-058614e054e74f2d8084879f262123cb) | Serjogasan | [CC-BY-4.0](http://creativecommons.org/licenses/by/4.0/) |
| [Nissan Fairlady Z S30(240Z) 1978](https://sketchfab.com/3d-models/nissan-fairlady-z-s30240z-1978-0d9286ebb8cc426e993e1d398b874a34) | Lexyc16 | [CC-BY-NC-4.0](http://creativecommons.org/licenses/by-nc/4.0/) |
| [Nissan IDX Nismo](https://sketchfab.com/3d-models/nissan-idx-nismo-258e8dca96404ab8b450c75cd110b5b6) | All-Wide | [CC-BY-4.0](http://creativecommons.org/licenses/by/4.0/) |
| [Nissan Skyline GTR r35](https://sketchfab.com/3d-models/nissan-skyline-gtr-r35-7b142ea3376e4811a326256c59bbc7a2) | Black Snow | [CC-BY-4.0](http://creativecommons.org/licenses/by/4.0/) |
| [Skyscraper Bliuds](https://sketchfab.com/3d-models/skyscraper-bliuds-a72c0808b6d34d6cb7d51044edd922dc) | Ben  hé  Lin | [CC-BY-NC-ND-4.0](http://creativecommons.org/licenses/by-nc-nd/4.0/) |
| [Suzuki Carry Blind Van](https://sketchfab.com/3d-models/suzuki-carry-blind-van-f1ab63b5a2d94e4ebf9023a06f8aff71) | Dave Love SketchFab | [CC-BY-4.0](http://creativecommons.org/licenses/by/4.0/) |
| [Toyota AE86 Trueno](https://sketchfab.com/3d-models/toyota-ae86-trueno-da86f9fb5e6149878b433f8a2b81443a) | StanBox | [CC-BY-NC-4.0](http://creativecommons.org/licenses/by-nc/4.0/) |
| [Toyota GR Supra](https://sketchfab.com/3d-models/toyota-gr-supra-9231f2d5e71a43dd87603dc0b339d99d) | thelightning | [CC-BY-4.0](http://creativecommons.org/licenses/by/4.0/) |
| [Toyota GT-86](https://sketchfab.com/3d-models/toyota-gt-86-27a7c524abec49059f9542a0a04ffad9) | Car2022 | [CC-BY-4.0](http://creativecommons.org/licenses/by/4.0/) |

The F599, Corvette Stingray, Panamera, Civic Type R and Daytona SP3 came as zip files that name no author or licence.
