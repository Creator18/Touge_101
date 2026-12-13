# Multiplayer codebase map

## src/net/net.js — the link
- `createNet(onMessage, onState)`: PeerJS wrapper. `host()` makes a room code (peer id
  prefix + 4 letters), `join(code)`, `leave()`.
- ICE servers: STUN + a TURN relay (for players on different networks / symmetric NAT).
- `conns` Map peer id → PeerJS DataConnection (reliable JSON). `send(msg, to?)`.
- `fast` Map peer id → negotiated RTCDataChannel `state` (`FAST` = `{negotiated:true,
  id:100, ordered:false, maxRetransmits:0}`), created in `attach` on open, on both ends
  (negotiated channels must be created by both sides with the same id).
- `sendFast(msg, to?)`: on the fast channel when open and `bufferedAmount < 64 kB`
  (drop when backed up — stale state is worthless), else PeerJS before it exists.
  Dev hook: `window.__netSim = { lag, jitter, loss }` delays/drops here.
- `MAX_PLAYERS` = 6.

## src/net/multiplayer.js — the game side
- Constants at the top: `SEND_HZ`, `DELAY_MIN/MAX`, `EXTRAP`, `SMOOTH`, `SNAP`, `clock`.
- `rivals` Map player no → `{ car, state, body, buf, off, jit, delay, shown, extrap, err,
  name, metres, dp, voice, seen }`. `window.__otherCars` mirrors the car meshes (dev).
- Host bookkeeping: `infos`, `slotOf` (peer → player no), `wanted`.
- `receive(m, src)` switch on `m.t`: `hello`, `join`, `left`, `s` (state → `take`; host
  relays it fast with the original `ts`), `hit` (host stewards), race messages.
- `take(r, m)`: clock offset / jitter / buffer (≤ 40, drops out-of-order).
- `herm(...)`, `showRival(r, dt)`: interpolation, extrapolation, smoothing, then wheels,
  steering, body roll, sound.
- `send()`: own state at `SEND_HZ` with `ts`.
- `liveMetres(r)` / `refreshTrips()` (every 2 s, `net.rtt`): where a rival is now, for
  ranks, gaps, lead points. `shownMetres` for the stewards. `fin` message + `race.fins`
  + `FIN_WAIT`: the final order from everyone's own distance at their flag.
- `world.metresAt(x, z)` is exact between road samples (2 m apart) — finishes depend on it.
- Race flow: `startRace` (host) → grid → countdown → run → flag → `result` (host
  verdict). Drift races add points (drift.js) and lead bonus.
- `api.netStats()` for tests/overlay.
- `shareTraffic(dt)` (host: link others, send `tr` per guest; guest: link with `onHit`),
  receive `tr` → `traffic.take`, `th` → `traffic.applyHit`. Sky: `cl` in every 20th state
  message + `sky` in the welcome → `climate.adopt`.

## src/world/traffic.js (online parts)
- `link(null | {role:'host', others} | {role:'guest', onHit})`, `snapshotFor(pos)`,
  `applyHit(h)`, `take(msg)`; guest proxies in `shown` (by car no `k`), spare cars per model.

## src/world/climate.js (online parts)
- `snapshot()` / `adopt(s | null)`; `remote` = following the host.

## index.html
- `mp = createMultiplayer(ctx)`; ctx gives scene, driveCar, course, ui callbacks, audio.
- `window.__dev.mp()` → the api; `window.__autopilot = (dt) => input` drives the local car.
- Multiplayer UI (room code, roster, badges, results) is P5-style DOM in index.html.

## race/race.js
- `carContact` pushes the local car off any solid (remote proxies included).
- `judge` stewards contact; the host runs it per pair.
