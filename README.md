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
