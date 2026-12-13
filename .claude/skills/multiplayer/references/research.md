# Research behind the rules (Dec 2026)

## Canonical sources
- **Valve, Source Multiplayer Networking** (developer.valvesoftware.com/wiki/Source_Multiplayer_Networking):
  entity interpolation renders 100 ms in the past = 2 × 50 ms snapshots (`cl_interp_ratio 2`);
  raise to 3–4 on lossy links so one lost snapshot doesn't starve the buffer.
- **Glenn Fiedler, Gaffer on Games — Snapshot Interpolation / State Synchronization /
  Networked Physics** (gafferongames.com): buffer ~3 × send interval; Hermite
  interpolation using velocity removes the 10 Hz/20 Hz "pulsing"; extrapolation is only
  OK for 50–250 ms; error smoothing (his 0.95/0.85 per-frame factors) — convert to
  `exp(-dt/τ)` for variable frame rates; unreliable UDP-style transport for state.
- **Mirror (Unity) snapshot interpolation**: `bufferTimeMultiplier` 2, catch-up +2 % /
  slow-down −4 % time scale when the buffer drifts beyond ±1 send interval; dynamic
  multiplier = (sendInterval + jitterStdDev)/sendInterval + 1. Our adaptive delay is the
  same idea expressed in seconds.
- **Murphy, "Believable Dead Reckoning for Networked Games" (Game Engine Gems 2)**:
  projective velocity blending — blend from the old projection to the new over a fixed
  time instead of snapping.
- **Gabriel Gambetta, Fast-Paced Multiplayer** (gabrielgambetta.com): client prediction,
  server reconciliation, entity interpolation, lag compensation — the vocabulary.
- **Rocket League (GDC 2018, Jared Cone)**: physics at 120 Hz, input prediction for the
  local car, other cars extrapolated — racing/vehicle games accept extrapolation error
  because delay = distance at speed.

## WebRTC specifics
- PeerJS 1.5.4 `DataConnection` options: `reliable` maps to `{ordered: !!reliable}` only;
  it never sets `maxRetransmits`/`maxPacketLifeTime`, so it's still reliable. Hence the
  negotiated channel.
- SCTP over DTLS over UDP; keep messages < ~1200 B to avoid fragmentation; `bufferedAmount`
  growing = sending faster than the link — drop state, don't queue it.
- TURN over TCP/TLS (port 443 fallback on strict networks) turns everything reliable at the
  transport layer → head-of-line blocking; detectable via `getStats()` candidate pairs.
- Star topology through a home host: upload is the cap; 6 × 20 Hz × JSON is ~1.4 Mbit/s.

## Community consensus (r/gamedev, gamedev.net, Gaffer comments, Mirror/Fish-Net discords)
- "Rubberbanding" on remote entities is almost always (a) moving to latest packet,
  (b) timestamps from arrival, (c) reliable-ordered transport stalls, or (d)
  frame-rate-dependent lerp. Fix those before touching send rate.
- Never simulate remote players locally with physics to "predict" them in a P2P game.
- Measure with an overlay (buffer depth, delay, extrapolating time, correction size,
  snaps/minute) and a network conditioner (clumsy on Windows, `tc netem` on Linux, or a
  send-path shim like `__netSim`).

## Existing "multiplayer" agent skills reviewed
Community skills (davila7/claude-code-templates, vudovn game-dev skills and similar) are
generic tables of architectures with no code, no numbers, no tests and weak trigger words.
This skill differs: concrete constants, the actual code paths, a runnable harness with
pass/fail bars, and an ordered upgrade list.
