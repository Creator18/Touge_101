---
name: multiplayer
description: Netcode for this touge racing game's peer-to-peer multiplayer (PeerJS / WebRTC star through the host, up to 6 cars). Use for anything about multiplayer, netcode, lag, latency, rubberbanding, jitter, stutter or teleporting remote cars, desync, packet loss, interpolation, extrapolation, dead reckoning, snapshot buffers, clock offset, TURN / STUN / NAT, relays, room codes, joining or leaving, host leaving, race results disagreeing between players, contact between players, bandwidth, or message formats in src/net/net.js and src/net/multiplayer.js. Covers the rules with real numbers, the codebase map, a two-client browser test harness with a network simulator and pass/fail thresholds, and the next upgrades in order.
---

# Multiplayer netcode

Two to six friends on one endless road, over WebRTC, one of them hosting from a laptop.
The job of the netcode is: **every other car moves like a car** (no jerks, no snaps, no
freezes) and **every screen agrees on who won**. Read `references/codebase-map.md` before
editing, `references/research.md` for the reasoning and sources behind every number here.

## How it works now (keep this shape)

- **Star through the host.** `net.js` links each guest to the host by PeerJS; the host
  relays guest↔guest messages. P1 = host, P2…P6 = guests. The host is also the referee
  (race start, grid, contact stewarding, results).
- **Each player simulates only its own car.** Remote cars are *kinematic proxies*: never
  physics bodies driven by the network, never fed to the local physics as anything but
  a solid to push *your own* car off (race.js `carContact`). Contact is felt by both
  sides because each pushes itself.
- **20 Hz state** (`SEND_HZ`): position, yaw, velocity (`v`), yaw rate, wheels, steer,
  roll/pitch, revs, plus `ts` = sender's `performance.now()` in ms.
- **State goes on an unreliable, unordered channel** (`net.sendFast`, a negotiated
  RTCDataChannel `{ordered:false, maxRetransmits:0, id:100}` named `state`). Lost is
  lost; the next one is 50 ms behind. Everything else (hello, race start, results,
  penalties) goes on PeerJS's reliable channel. PeerJS 1.5.4's `reliable:false` is NOT
  unreliable (it only sets `ordered`), which is why the channel is negotiated by hand.
- **Snapshot interpolation on the sender's clock** (`take` / `showRival` in
  multiplayer.js):
  1. Per sender, clock offset `off` = the smallest `arrival − ts` seen, taken at once
     when smaller, crept up by 0.2 %/msg otherwise (handles clock drift, ignores late
     packets). Jitter `jit` = EMA(0.1) of `arrival − ts − off`.
  2. Render time `t = now − off − delay`, with
     `delay = clamp(1.5/SEND_HZ + 2.5·jit + 0.01, 0.09, 0.35)` s, eased, not jumped.
  3. Between the two snapshots around `t`: cubic **Hermite** on x/z using both
     velocities (no corner-cutting, no speed pulsing), linear y, shortest-arc yaw.
  4. Past the newest snapshot: carry on along velocity and yaw rate for ≤ 0.25 s
     (`EXTRAP`), then hold.
  5. What's drawn (`shown`) chases that target with `1 − exp(−dt/0.07)` per frame
     (frame-rate independent), predicted forward by velocity so it doesn't trail; a
     gap > 6 m (`SNAP`) snaps (respawn, warp).
- **One world for everyone.** The host's sky: `climate.snapshot()` (clock as shown, running
  or held, season, weather, wetness, road/land snow, the weather mix) in the welcome and
  once a second; a guest `adopt`s it, its own locks and weather rolls set aside (not
  saved) until the room closes (`adopt(null)`). Grip depends on wetness, so it must match.
  The host's traffic (`traffic.link`): the host spawns round every player (each its
  own share, gone when out of range of all), slows for every player, and sends each guest
  the cars within 900 m at 10 Hz (`t:'tr'`, unreliable); guests show them ~0.2 s behind
  (Hermite, like the cars) and report knocks (`t:'th'`, reliable) which the host applies.
  The host's traffic density rules; guests' own traffic is off while linked.
- `mp.netStats()` → per remote car `{delay ms, jitter ms, buffered, extrap ms, err m}`.

## Rules (with the numbers)

1. **Never move a remote car straight to the newest packet.** That's rubberbanding by
   definition. Always render in the past from a buffer.
2. **Buffer ≥ 2 send intervals of delay** (Valve `cl_interp_ratio 2`, Mirror
   `bufferTimeMultiplier 2`); 3–4 when loss is > 2 %. The jitter term adds on top.
3. **Timestamps from the sender, not arrival.** Arrival time carries the network's
   jitter straight into motion. Use a real clock (`performance.now()`), not the frame
   clock (it stalls on long frames).
4. **Interpolate with velocity (Hermite), not lerp.** Lerp between 50 ms-apart samples
   pulses the speed at 20 Hz and cuts corners at 50 m/s.
5. **Extrapolate briefly, then stop.** Dead reckoning is fine ≤ 250 ms; past that a car
   at 50 m/s is 12 m wrong. Cap and hold.
6. **Corrections blend over time, never per-frame lerp factors.** `lerp(a,b,0.1)` per
   frame is frame-rate dependent; use `k = 1 − exp(−dt/τ)`, τ 50–100 ms. Snap only past
   a big distance.
7. **Unreliable for state, reliable for events.** A reliable/ordered channel stalls
   every later state behind one lost packet (head-of-line blocking) → a freeze then a
   burst → the classic "lag spike rubberband".
8. **Messages < 1200 bytes** (no IP fragmentation; SCTP over DTLS). One state message
   per car per tick today (~250 B JSON).
9. **The host's upload is the budget.** 6 players × 20 Hz × ~250 B × 5 recipients ≈
   1.4 Mbit/s up from one home laptop on JSON. Binary + batching cuts that ~5×
   (next steps).
10. **Racing trade-off: delay is distance.** 100 ms at 180 km/h = 5 m behind where the
    other driver sees himself. Close racing and contact feel that. Keep the delay at the
    adaptive minimum; don't raise `DELAY_MIN` to hide a bug.
11. **One referee, judging on truth, not on what it's shown.** Race results, start,
    penalties: decided by the host and sent reliably; clients display. Never compare
    your live position with another car's *shown* (delayed) one — that biases every
    verdict toward the judge (5 m at 180 km/h on a clean link, 17 m on a bad one).
    Final order: each player's own `fin` report (distance when *their* clock hit the
    flag, reliable), host waits ≤ `FIN_WAIT` s. Live ranks, gaps, drift lead points:
    `liveMetres(r)` = newest reported distance + pace × (time since sent + one-way trip
    from `net.rtt()`). Contact/stewards stay on shown positions (that's what touched).
12. **TURN over TCP/TLS is the worst case** (reliable underneath: head-of-line blocking
    again). If `getStats()` shows the selected candidate pair is `relay` over `tcp`,
    expect stalls; surface it (badge) rather than guess.

## When a change touches netcode: test it

Run `scripts/net-test.js` in the browser pane (instructions in its header). It hosts in
the page, joins from an iframe, drives the host on autopilot, and measures how the
guest sees the host's car on a clean link and under `window.__netSim` (dev hook in
`net.js sendFast`: `{ lag ms, jitter ms, loss 0..1 }`).

Pass bar (measured on the guest, 200 frames each):

| link | wobble (mean frame-to-frame speed deviation) | bad frames (> 30 %) | snaps (> 6 m) |
|------|------|------|------|
| clean | ≤ 4 % | ≤ 3 | 0 |
| 30 ± 80 ms, 3 % loss | ≤ 6 % | ≤ 6 | 0 |
| 80 ± 150 ms, 10 % loss | ≤ 8 % | ≤ 10 | ≤ 1 |

Also check `netStats()`: delay settles near 90–120 ms on clean, rises with jitter, comes
back down when the link clears (within ~10 s); `extrap` is 0 most of the time; `err`
< 0.5 m. Two copies of the game in one tab run ~30 fps; judge wobble, not fps.

Judgement check: `netStats()` gives `shownM` and `liveM`; in the two-client harness the
host's true distance is `__dev.course().metresAt(car)` in the same tab. Live error must
average < 0.5 m (Dec 2026: −0.08 m clean at 92 km/h, −0.17 m under 0–150 ms jitter +
10 % loss at 108 km/h, where the shown position lagged 7.75 m). A short race
(`__dev.mp().startRace(0.2)`) must show identical results on both screens, and appear
right at the flag (not after `FIN_WAIT`).

Baseline (Dec 2026, this design): clean 2.4 %/1/0, harsh link 3.5 %/4/0 with delay
348 ms, jitter 124 ms.

For a real two-machine test: both players open the deployed site, the host makes a room;
watch for the TURN case (rule 12) and compare the results screen on both machines.

## Next upgrades, in order of payoff

1. **Binary state + one batch per recipient per tick** (host sends one message with all
   other cars to each guest): ~50 B/car instead of ~250, fewer packets. `DataView` over
   an `ArrayBuffer`; quantise position to cm relative to the road, yaw to 16 bits.
2. **Detect relayed-TCP links** via `pc.getStats()` (candidate-pair → local candidate
   `candidateType: 'relay'`, `relayProtocol: 'tcp'`) and show it; raise `DELAY_MIN` for
   that peer only.
3. **Host leaving**: today the room ends. Host migration (lowest player no. becomes host,
   others re-link) only if it's actually hit in play.
4. **Contact events**: send a reliable `hit` with both cars' snapshot times so the host
   judges with the positions each side actually saw (lag compensation for the steward).
5. Smaller wins: send rate 30 Hz when ≤ 3 players; skip sending identical parked states.

## Don'ts

- Don't run remote cars through local physics or AI ("prediction") — it diverges and
  then snaps. Show what they sent.
- Don't add a second clock or `Date.now()` mixing; `performance.now()` both ends,
  offset estimated per sender.
- Raise `BUILD` in net.js whenever driving or a message changes: two versions in one room would each work out a different
  race. The host refuses another build, a guest leaves an old host.
- Don't widen `SNAP` to hide jumps — find why the gap appears (a respawn not sent as an
  event, the buffer starving).
- Don't send more often to fix stutter; stutter is almost always buffering/timing.
