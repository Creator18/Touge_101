# Touge 101

A low-poly, cel-shaded mountain-pass racing game in the browser (three.js, plain ES modules, no build step).

## Run it

Needs Python 3 (any recent version) and a modern browser.

```
python serve.py 5173
```

Then open http://localhost:5173. Pick a car on the select screen (← → to turn the ring, G to tune, Enter to drive).

## Driving

- W / ↑ throttle, S / ↓ brake and reverse, A D / ← → steer, Shift / Space handbrake
- Q / E shift (with the manual gearbox)
- R steps the rev cap (off → 3000 → … → 7000 rpm), any time while driving
- Backspace back to start, N new road, Enter leave the car
- Esc pauses. The pause menu has the driving assists (gearbox, traction control, ABS, rev-match, rev cap, steering, suspension; the rev cap is also on R) and multiplayer. Both are only available in free roam, not during a race.
- In a race: Tab shows the standings

## Multiplayer

Esc → MULTIPLAYER. One player hosts a room and gets a 4-letter code; the other joins with it. The host picks the invite:

- **Free roam**: both drive the same road. CATCH UP TO P1/P2 in the pause menu puts you beside the other car at its speed. The host can still start a race at any time.
- **Race**: the race starts as soon as the guest is on the road.

The connection is peer-to-peer (WebRTC through PeerJS). Some strict networks block it without a TURN server.
