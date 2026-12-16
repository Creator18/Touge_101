# Racing / traffic AI: what the literature and shipped games do

Condensed from a web research pass (2026-12-16). [unverified] = from memory or a secondary source.

## The core lesson
Planning around one car at a time makes a driver pull out, tuck in, pull out again (Melder,
"Heat Vision"). Every source fixes it the same way: **score candidate paths against the
time-indexed predicted positions of every nearby car; braking is the fallback when no
path survives.**

## 1. Multi-obstacle local planning
- **Frenet lattice** (Werling et al., ICRA 2010): road frame (s along, d across). Candidates =
  quintic d(t) to (d1, 0, 0) at T; quartic s(t) for speed keeping. Cost = jerk + time + end
  offset + speed error. Filter limits → collision check → cheapest. PythonRobotics: offsets
  every 1 m, T 4–5 s, dt 0.2 s, K_J 0.1, K_T 0.1, K_D 1, 2 m radius checks.
  https://github.com/AtsushiSakai/PythonRobotics/blob/master/PathPlanning/FrenetOptimalTrajectory/frenet_optimal_trajectory.py
- **Prediction-indexed collision check**: each car moves at constant speed along its lane
  (good for lane-keeping traffic). Hard margin 0.3–0.5 m beyond bodies (invalid), soft margin
  cost w·exp(−clearance/σ), σ ≈ 1 m; grow margin 0.1–0.2 m per second of lookahead.
- **Driver San Francisco** (Game AI Pro 3 ch. 17): grid of nodes every few m over ~100 m, one per
  lane; cost = near a predicted vehicle + angle change + lane type (oncoming lane penalised by
  personality) + arrival time; node speed limits from turn angle, propagated back with max
  decel; 5 best seeds rolled out with simplified physics, nudged along a potential field.
  http://www.gameaipro.com/GameAIPro3/GameAIPro3_Chapter17_The_AI_of_Driver_San_Francisco.pdf
- **Corridor by DP** (Liniger et al. 2015, MPCC): a 1-D DP over lateral position picks the pass
  side per opponent (left/right combinations without 2^N enumeration); the chosen route is a
  convex corridor the tracker/optimiser stays in. https://arxiv.org/abs/1711.07300
- TUM graph planner (race lattice, follow/overtake, 212 km/h): https://github.com/TUMFTM/GraphBasedLocalTrajectoryPlanner

## 2. Game racing AI mechanisms
- **TORCS tutorial robot**: opponents −50..+200 m; catch distance v·gap/(v−v_opp); threat when
  lateral < 1.0 m and longitudinal < 2.0 m; overtake offset moves 0.1 m/tick away from the car;
  **full brake only if the distance to brake to the opponent's speed exceeds the gap.**
  https://godidier.github.io/drafts/torcs-ai-tuto-06.html
- **Heat Vision** (Game AI Pro ch. 41): 1-D array across the road; each car writes heat spread
  by relative speed; racing line and drafting cone remove heat; smooth, then roll a ball
  downhill with momentum → passes several cars in one move, no overtake states.
  http://www.gameaipro.com/GameAIPro/GameAIPro_Chapter41_The_Heat_Vision_System_for_Racing_AI.pdf
- **Architecture** (Game AI Pro ch. 38): utility-scored behaviours with hysteresis; overtake
  looks for a window, handles several targets, anticipates gaps; abort when the gap closes,
  then no re-try for a few s; **recovery from an integrated stuck score over seconds**, not one tick.
  https://www.gameaipro.com/GameAIPro/GameAIPro_Chapter38_An_Architecture_Overview_for_AI_in_Racing_Games.pdf
- **GT Sophy**: a big blanket collision penalty made agents timid (braked behind, pulled aside);
  penalising only at-fault contact fixed it. → collisions invalid, proximity cost mild, or
  "wait behind" always wins. https://ai.sony/blog/dont-cross-that-line-how-our-ai-agent-learned-sportsmanship
- Midtown Madness: route forks left/right at each obstacle, tree scored by blocked/on-road/turning.

## 3. Passing against oncoming traffic
- AASHTO (TxDOT): passer ~19 km/h faster; 1 s gap to the passed car; ≥ 1 s clearance to the
  oncoming car on return; abort decision 1 s then 3.4 m/s² braking. Passing sight distance
  ~150 m at 50 km/h, ~245 m at 80, ~305 m at 100.
  https://www.txdot.gov/manuals/des/rdw/chapter-4--basic-design-criteria/4-11-sight-distance/4-11-3-passing-sight-distance.html
- Gap acceptance: T_pass = (gaps + lengths)/Δv; TTA = d_oncoming/(v_ego + v_onc); accept if
  TTA > T_pass + 1–2 s. At 100 + 60 km/h, 1 s ≈ 45 m. A time-indexed planner gets this for free:
  the in-oncoming-lane candidate goes invalid when the oncoming car will be there; there must
  always be a valid escape candidate (tuck back in / drop behind).
- Blind corners: a phantom oncoming car at the edge of visibility (arXiv 2105.08169) [abstract only].

## 4. Metrics and scenarios
- Contacts per km by type (rear-end weighted by Δv², side, head-on); min TTC per encounter
  (SSAM conflict threshold 1.5 s); min clearance; return clearance to oncoming (≥ 1 s); time
  below 90 % of the free profile; catch-to-pass time; passes/aborts; stuck events (v < 2 m/s
  > 3 s with no obstacle); lateral dither (sign changes of the target per 10 s).
- Scenarios: single slow car (straight / hairpin), convoy 3–5 cars 15–30 m apart, oncoming
  appearing mid-pass (TTA = T_pass ± 1 s), stopped car past a blind corner (either lane),
  car pulling out, lane blocked with oncoming beside the gap, wreck across 60 % of the road,
  traffic both ways. Seeded, fixed step, compared to a no-traffic run.
