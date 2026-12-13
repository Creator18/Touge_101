# Sources and inspiration (Dec 2026)

## Existing agent skills reviewed
- **openai/plugins game-playtest**: boot → first actionable screen → exercise controls →
  screenshot key states → review UI separately from rendering → findings by severity,
  each with what the player sees, repro, why it matters, likely owning subsystem.
  3D checks (camera reset, resize, context loss, streaming stalls, collision vs mesh).
  Weak: no runnable commands, no fallback, nothing on feel, fairness or multiplayer.
  *Taken:* UI vs render split, "likely owner" field.
- **Claude-Code-Game-Studios playtest-report / bug-report / soak-test**: S1–S4 severity
  separate from priority; frequency bands Always/Often/Sometimes/Rare; soak categories
  (leaks, perf drift, state build-up). Weak: human tester only, generic.
  *Taken:* frequency bands, soak step.
- **jonmumm game-qa**: "expose, don't guess" (read state via window hooks, not pixels),
  deterministic seeds, two-client multiplayer sync checks. *Taken:* use `__dev` hooks.
- **opusgamelabs game-qa**: "verify gameplay, not just that the page loads".
- **fagemx playtest**: anti-sycophancy rules (never claim comprehensive coverage, state
  confidence). *Taken:* rule 5.
None covered racing judgement, desync/result agreement, a visual-defect taxonomy,
device-tier budgets, or a style guard — this skill adds those.

## Methodology
- Severity A/B/C (game testing tradition), Blocker/Critical/Major/Minor, P0–P3; same bug
  → same severity from two testers (objectivity test).
- Bug report fields (Gorniak, Game Developer "How to Report Bugs"): title naming element
  + place, steps, expected vs actual, build, reproducibility, platform, evidence.
- Useful feedback (B.Scotch): what happened, why it's a problem, repro, what did NOT
  trigger it; reproduce once yourself.
- Web "certification" stand-in: CrazyGames technical requirements (≤ 20 s to gameplay,
  Chrome/Edge, 4 GB Chromebook smooth, iOS audio unlock on gesture, safe areas).
- Heuristics: HEP (43), PLAY (~50, prune per genre), GAP (first-time experience) —
  Desurvire et al.; Swink's Game Feel six parts.
- Racing: camera height/lookahead (Art of Rally), Initial D track analysis (lines,
  width, camber), anti-rubber-banding (Black Rock / Pure GDC), Soren Johnson on AI
  fairness ("if fairness questions creep in, change the game").
- Multiplayer QA: Unity Boss Room conditions (100–150 ms desktop, 200–300 mobile,
  5–10 % loss; probe 500–1000 ms), Unreal 500 ms + 10 % loss; relay-only tests via
  `iceTransportPolicy: 'relay'`; lifecycle (join/leave/host leaves/full room).
- Visual defect taxonomies: arXiv 2312.08418 (missing/corrupt texture, z-fighting,
  z-clipping, geometry corruption, tear, black screen, camera clipping, holes, geometry
  clipping), arXiv 2510.03591 (LOD/culling pops).
- What makes reports useless (gamedev.net, GDC 2026 Cronin): "it broke", vague titles,
  opinions without cause, defending the design; playtesting ≠ QA → separate sections.
- Common pre-release misses: dev-machine-only fps, no soak, LAN-only multiplayer, cold
  cache first run, tab-switch dt explosions, finish-line edge cases, ties, unvisited
  seeds.
