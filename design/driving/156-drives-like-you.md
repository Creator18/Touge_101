# 156. Auto drive that drives like you

Research only, 2026-12-29. No game code was changed. Tags: **[S#]** sourced, **[D]** derived, **[M]** measured from `logs/*.jsonl`, **[code]** read in the source, **[E]** my estimate. Sources marked "extract" at the end were seen only as search extracts.

## 1. Findings first

**A. Learn habits, not key presses.** Keep today's planner, which looks where every car will be and re-plans every 0.1 s. Measure about a dozen habits from your driving and let them set the planner's numbers. A network that copies your keys needs far more driving than we have, drifts off once it makes a mistake, and cannot promise not to crash (section 2).

**B. We hardly have any of your driving.** The logs hold 20.9 minutes marked 'you', but the car is moving in only 5.8 of them. Most of that looks like scripted tests. What I trust is **1.8 minutes and 5 clean bends** [M]. No habit can be set from that today.

**C. Two things already show, faintly.** You slow down by lifting, not braking. In right-hand bends you mostly stay in your own lane, where auto drive cuts across to the inside (section 3). The first also appears in the older 8-minute S30 log summarised in `ai-map.md`.

**D. The log needs five more fields before you drive for it**, or that driving cannot teach passing, following or wet habits (section 8). It also marks scripted key presses as 'you'.

**E. About 15–30 minutes of ordinary driving would do for bends, lifting, braking and line** [D/E]. Passing and drifting need their own events and will take longer.

## 2. How others did it

### Games

| Game | What it learns | What went wrong, or what to take |
|---|---|---|
| Forza 1–4, Drivatar from Microsoft Research | A small Bayesian network trained on the console; output is steering and throttle along the racing line [S1] | Weak on tracks and cars it had not seen [S1] |
| Forza 5 onward, cloud | Track cut into pieces of 12 bend types. Position, speed and consistency per piece. Old data counts less. On unknown roads it uses your average for that bend type [S1] | **The closest match to an endless road: store by kind of bend, not by place** |
| Same, safety | A layer between Drivatar and car cuts aggression and blocks reversing, doughnuts and grass cuts [S1]. Some things it is "not even allowed to record" [S4]. Rewinding wipes the lesson for that piece [S1] | **Filter what is learnt and limit what is done.** Players still complained of ramming [S6, X1, X2] |
| Real Racing 3 | A friend's race is replayed by an AI you can hit and push off line [S8] | A recorded lap needs the same road. Ours is endless |
| Wangan Midnight Maximum Tune | A solid ghost that mimics the player's style [S9] | Method not published |
| Killer Instinct Shadow | Stores every situation and what you did; finds the nearest among 40+ measures. Basic after 3 matches, up to 40 kept [S11] | Works for separate decisions. A car needs a steady hand 20 or more times a second. **Its idea fits passing: "in a gap like this, you went"** |
| Tekken 8 ghost | Copies habits, more accurate the more you play [S10]. A later patch added delete and on/off [X3] | **Give the player reset and on/off** |
| Gran Turismo B-Spec | A driver you direct, not one that copies you. Players complained of early braking and timid passing [X4] | Not a model for this |
| Gran Turismo Sophy | Not your style: learnt by trial. A large penalty for any contact made it timid [S12] | Keep the planner's gap rules; do not add a big blanket penalty |

### Methods

| Approach | Data it needs | Off its data | Safe in traffic | In a browser | Verdict |
|---|---|---|---|---|---|
| **Habit numbers set the planner** | tens of bends [M, section 7] | falls back to the default | planner's own rules stay | almost free | **Use this** |
| Planner weights learnt from you (inverse reinforcement learning) | hundreds of planning moments: one study tested on 944 + 369 [S33] | good: still a planner | yes | moderate; hard to explain to the player | Later, for line and gap weights |
| Nearest past case (Shadow) | few cases for simple choices | poor where no case is near | only as a chooser among safe gaps | cheap | Later, for passing |
| Line distributions (ProMP) with a network driving | 10 laps on each of 5 tracks per driver [S14] | new tracks only with extra steps [S15] | not tested with other cars | heavier | Borrow the idea: a line has a middle **and a spread** |
| Copying keys (behaviour cloning) | about 26–30 million examples in one road project, and copying alone still hit or got stuck behind a parked car [S23] | errors grow with the square of time [S20] | no promise | small to run | No |
| Copying with corrections (DAgger) | an expert to correct it: in a kart game, almost no falls after 5 rounds [S20] | good | no promise | you would have to coach it | No |
| GAIL | few examples, but 1.5–75 million practice steps [S21] | good inside its simulator | no promise | no | No |
| Trial learning held near a driver's line | 2.98 million samples to start [S18] | good | not tested with other cars | no | No |

Three facts decide it:
- **Copying keys picks up the wrong cause.** Given its own past actions, a copier learns to repeat them and does well on paper but worse on the road [S22]. Key taps every 0.2 s invite exactly that.
- **Copy the plan, not the pedals.** The large road project output a path and left the pedals to a controller, because different cars need different pedals for the same path [S23]. Our cars run from about 40 to over 1,000 hp.
- **Judges were fooled more by the planned driver than by the copier.** With ProMoD (line first, network second) people misjudged 42 % of laps; with plain copying 22 %, with DAgger 24 % [S14]. 50 % would be pure guessing.

### What separates one driver from another

- **A professional against software on the same track** [S16]: peak sideways grip 16.5 against 13.7 m/s², full throttle taken up at 75 % of the bend's sideways peak against 33 %, coasting 2.0 against 3.7 s, brake release 3.6 times as sharp. One lap each.
- **Race-driver studies** use steering and braking aggressiveness [S14], brake point, share of full throttle and exit speed [S41]. Segers's four groups are performance, smoothness, response and consistency [S17].
- **Lines on ordinary roads:** among 62 drivers, how much they cut bends and where they sit in the lane varied a lot, and what they said about their own style barely predicted it [S30].
- **Following:** a common starting point is a 1.6 s gap [S31]. The last 5–10 s of behaviour matter [S31].
- **Passing:** 30 drivers facing oncoming cars 6–10 s away showed "substantial individual differences" [S35]. Giving up a pass depended on the gap, wanted speed, waiting time, the bend, age and gender (100 drivers, 670 passes) [S36].
- **Pedals are a signature:** 15 drivers were told apart with under 8 minutes of driving and every sensor [S27]; 276 drivers at 76.8 % from 3 minutes of pedals each [S29]. That was choosing between people, not driving like them.
- **Steering reversals** measure how often you correct, not how well [X5]. Keys inflate them, so keyboard and wheel must be scored apart [D].

**People do not always want themselves back.** In a 15-person study, 9 preferred a style other than their own on at least one task, usually a calmer one, and people were poor at naming their own style [S26, X6]. In a 24-person study over 20 % preferred a more aggressive copy and over 25 % a calmer one [S25]. So offer a small **calmer ↔ mine** slider.

## 3. Your logs, honestly [M]

| Group | Time | Moving above 30 km/h | Judgement |
|---|---|---|---|
| Elise (28 Dec) and two Daytona SP3 stretches | 188 s | 110 s | Your hands: taps of uneven length, lifting, reversing out, U-turns |
| Civic (four stretches, one with 44 s of weaving) and 765LT | 761 s | 142 s | Unsure. Every Civic page starts the same way: about 20 s of auto drive, then keys. No braking; long parked spells |
| GT86, Cayman, other Civic, S2000, 4C | 302 s | 95 s | Almost certainly tests: 94 % full throttle, no steering above 40 km/h |

These groups are my reading of the patterns, not something the log states. **Please say if the Civic drives on the night of 26–27 December were yours.** Stretches under 20 rows are left out.

A trap in the figures: the log writes about **17 rows a second, not 20**, because it waits for the next frame. Use the `t` field, never row counts.

### Trusted stretches against auto drive in the same three sessions

Above 60 km/h, first 3 s after take-over dropped: you 88 s, auto drive 829 s. Ranges are 95 %, from resampling 5 s blocks.

| Habit | You | Auto drive | Can it be read? |
|---|---|---|---|
| Time braking | 3 % (1–6) | 19 % (16–22) | **Clear, for these minutes** |
| Time coasting, no pedal | 35 % (21–50) | 6 % (5–8) | **Clear, for these minutes** |
| Time flat out | 56 % (41–70) | 65 % (60–70) | No: ranges overlap |
| Time sliding, 12–60° | 10 % (4–17) | 2 % (1–3) | Differs, but one SP3 slide supplies much of it; may be loss of control |
| Time right of the centre line | 31 % (18–44) | 51 % (47–56) | Probably. Traffic is not in the log, so the reason is unknown |
| Middle position, + = left, our lane | +1.3 m (0.2–2.1) | 0.0 m (−0.2–0.1) | Probably |

### Per bend

A bend here is a radius under 250 m for at least 20 m. You have 9: one driven backwards, three with a hit, **five clean**. Auto drive has 96 in the same sessions and 1,325 in all logs.

| Habit | You | Auto drive, same sessions | Can it be read? |
|---|---|---|---|
| Share of the car's grip the road's bend asks for | .48, .50, .68, .86, .96 (middle .68) | middle .85, half lie in .72–1.11 | No: 5 bends |
| Position at the tightest point, right-hand bends | +3.2 m (5 forward bends, 2 with a hit; one of the five at −1.0) | −2.3 m (47) | A hint: you keep your lane, it cuts across |
| Same, left-hand bends | −0.5 m (3, one with a hit) | +2.2 m (49) | No |
| Lift point, brake point, throttle pick-up | 3 to 5 usable each | 80 or more | No |
| Bends drifted (radius under 90 m) | 1 of 4 forward, and it ended in a hit | 15 of 64 | No |
| Steering press, above 40 km/h | 82 presses, middle 0.18 s, 39 % under 0.15 s | analogue, so no presses | Tap length: yes. Its link to bends: no |
| Wheel reversals over 0.1 rad | 39 a minute | 26 a minute | Weak: 101 s |

"Share of grip" here is speed² × the road's bend ÷ the car's sideways limit. It overstates a cut bend, for both drivers. The game should measure the car's own path (section 4). Car limits were worked out from today's `specs.js` with the `can` formula; the Civic and GT86 logs predate the grip change of 28 December, so never mix them in.

### The older S30 summary

`ai-map.md` describes an 8-minute drive on 16 December: flat out 81 %, 11 s of braking in all (2 %), taps of 0.05 s, about 7 per bend, a 0.15 s handbrake stab into drifts at 86–134 km/h, 5 spins in 25 slides. That raw log is no longer in `logs/`, so I could not check it. It agrees on lifting. It came before the tyre, brake and grip changes, so use it as a hint, not as data.

### Not readable at all yet

Following distance, passing gaps, wet and snow habits, gear habits, your setup, and anything about how you differ between cars.

## 4. The habits

Every figure is a **share of what this car can do on this surface**. `driver.can` gives sideways and braking limits against the GT86, and auto drive already works out the road's grip `mu` [code]. So: sideways limit = 1.05 × `can.lat` × `mu` g, braking limit = 1.19 × `can.brk` × `mu` g. From those, today's settings mean: grip mode plans 1.05 of the sideways limit, clear-road mode 1.14, braking .88 [D].

"Default" is today's behaviour, so a new player gets today's auto drive. Ranges are [E] unless the top is today's own setting. `k` is explained in section 5.

| # | Habit | From the log | Unit-free form and range | Default | Drives | k |
|---|---|---|---|---|---|---|
| 1 | **Corner share** | `kmh`, course direction; 90th percentile in the bend, slide under 10° | sideways g ÷ limit, .55–1.05 (1.14 on clear road) | 1.05 / 1.14 planned | `aLat`, `aLo`, `aHi` = 1.05 × share, in `P` and `PUSH` | 8 |
| 2 | **Braking share** | fall in `kmh` while `brk` > .05, no hit or wall | g ÷ limit, .4–.88 | .88 | `aBrk` = 1.19 × share | 8 |
| 3 | **Lift or brake** | share of slowing done with no pedal | 0–1 | auto's own figure from the lab | new term: a coasting part before the braking curve in `vtPlan`, using `aCoast` | 10 |
| 4 | **Early or late** | time from first lift or brake to the bend, ÷ time the car needs at its limit | .8–3 | 1 | checks 2 and 3; extra room in `vtPlan` if still off | 10 |
| 5 | **Throttle pick-up** | how far through the bend `thr` passes .5 after the slowest point | 0 = start, 1 = end | lab figure | new gate on the throttle; `gasOn` for how fast | 10 |
| 6 | **Bend cutting** | `lat` at entry, tightest, exit, with the sign of `k`; left and right apart | −1 own edge … +1 inside edge | lab figure | new pull on the free line `n`, blended with lane keeping | 6 |
| 7 | **Home position** | middle `lat` on straights, no car near | metres ÷ 4.5, .1–.6 | today's line | same term, on straights | 6 |
| 8 | **Use of the other lane** | share of time with `lat` < 0, no car near | 0–.5 | lab figure | `wOnc` × 1–3; only ever more careful than now | 6 |
| 9 | **Following gap** | *needs traffic in the log* | seconds, .8–2.5 | today's | `CRAFT.follow`, `aFol` | 6 events |
| 10 | **Passing nerve** | *needs traffic*: seconds in hand to the oncoming car, for passes taken and refused | margin, 1.0–4 s | today's | `oncM`, `wOnc`, `wSwitch`; raise only | 10 events |
| 11 | **Drift appetite** | share of bends under 90 m, clear road, drifted over .4 s and kept | 0–1 | today's rate | new gate before the pilot's entry | 8 |
| 12 | **Drift angle** | 90th percentile `beta` in kept drifts | rad, .2–.40 | .38 | `DRIFT.beta`, `betaMin` | 5 drifts |
| 13 | **Drift entry speed** | share of grip at entry | .6–.9 g × car | .9 | `aD` | 5 drifts |
| 14 | **Straight-line appetite** | speed held on long clear straights ÷ top speed; `thr` | .6–1 | 1 | `vCap` | 6 |
| 15 | **Smoothness** | reversals of `wheel` per bend; tap length | keyboard and wheel stored apart | none | shown to the player only at first | – |

**Leave out for now**
- **The short handbrake stab.** It was tried on the AI's car before: the car barely turned and drifts fell from 9 to 5 (`ai-map.md`).
- **Tapping keys on purpose.** Auto drive's smooth wheel is safer. Tapping is how the keyboard works as much as it is you.
- **Gears.** Auto drive always turns on the automatic box [code], and the log does not say which box you had.

**Habit is not knob.** The planner aims at 1.05–1.14 of the limit, but its bends read about .75–.85 in the logs, because the drift cap, braking and line come in between. So each knob needs a curve measured once in the traffic lab: set the knob to five values, record the habit that comes out, and use the curve backwards. Without this, "drive at .7" will come out as something else.

**By kind of bend.** Following Forza, keep habits 1, 5 and 6 in three classes by radius (under 45 m, 45–90, 90–250), with left and right apart for 6. A class with few bends leans on your overall figure, and that leans on the default.

## 5. Learning, blending and storing

**What counts.** Only rows with real hands on the keys, moving forward above 30 km/h, on the road. Leave out:
- 3 s after taking over from auto drive: speed and line are still the AI's
- from 2 s before a hit or wall to 3 s after
- reversing, driving the wrong way, spins over 60°
- races, multiplayer, menus, and scripted input

This is Forza's rule: do not learn what you would not want back.

**Confidence.** For each habit, `c = n / (n + k)`, and the figure used is `c × yours + (1 − c) × default`. `n` counts clean bends (or passes, or drifts). This is standard shrinkage: a noisy average is pulled toward a common one, and it is right more often [S39]. `k` is how many bends the default is worth: the spread from bend to bend, squared, over the spread between drivers, squared. I measured the first on auto drive (corner share .25–.42, position 1–1.3 m, pick-up .43). The second is unknown, so every `k` in the table is [E].

| Clean bends | 0 | 5 (now) | 10 | 20 | 40 | 80 |
|---|---|---|---|---|---|---|
| Yours, at k = 8 | 0 % | 38 % | 56 % | 71 % | 83 % | 91 % |

- **Below 10 clean bends, use nothing**: show "still learning". Five bends would already move the car 38 % on noise.
- **Forgetting:** halve the weight of old bends every 150 bends, about half an hour, so it follows you as you improve. Forza also weighs old data less [S1].
- **Weather and car:** one overall figure, plus small differences for wet, snow and loose ground. Until a surface has 10 bends, use your dry share; `mu` already lowers the speed.
- **Change gently:** apply new figures at most once per bend, on a straight, never in a drift or while passing.
- **While auto drive is on, learn nothing.** Otherwise it learns from itself.

**Storage.** One small record of sums per habit, no raw driving: `{ v, physics, habits: { corner: { n, sum, sumSq } … } }`, 2–4 KB [E], under the key `touge101-style`.
- **Privacy:** any key starting `touge101-` is copied to the online save when you are logged in [code, `account.js`]. That lets the style follow you between machines. If you want it to stay on this one, pick a name without that prefix.
- Save every 30 s at most and when the page closes: each write starts an online save 3 s later [code].
- `physics` is a version number. After a change to tyres or grip, keep the figures but cut `n` to a quarter.
- **Reset**, **pause learning**, and **calmer ↔ mine** go in the pause menu.

**Where it plugs in.** A learner beside `driveLog.step` in `index.html`; it must be its own file, because the drive log is off outside localhost. `createAutoDrive` already takes `push`, `tune` and `drift`, but reads them once. The brain needs a small `setStyle()`, and `P` needs to be reachable for `aBrk`.

## 6. What style may never change

1. **Pedals and wheel only.** No grip, speed or position help.
2. **With traffic within `calmM`:** style may make it slower, earlier or wider, never faster or closer than today. Today's gaps (`wid`, `margin`, `grow`, `gapM`, `relK`, `oncM`) are the least allowed.
3. **The last-resort brake, the wreck and boxed-in rules, and backing out** never read style.
4. **Upper limits:** corner share and braking no higher than today's plan, drift angle .40 rad at most. The `ai-map.md` trials found spins at `aLat` 1.3 and snap-backs near .5 rad.
5. **Lifting instead of braking only on a clear road.** An earlier trial of longer lifting (`corrOver`) took random-traffic contacts from 9 to 14–17 in 36 runs [code comment]. In traffic, or whenever coasting will not slow it in time, brake as today.
6. **Grip always multiplies.** A brave dry driver does not stay brave on snow.
7. **Your crashes are not style.** If your habit crashes more than today's auto drive in the lab, pull it back toward the default until it does not.

**A clash for you to settle:** the skill's laws say "drift whenever it can". If you drift rarely, a true copy will too. I suggest a separate **DRIVES LIKE YOU** choice, with ordinary auto drive left as it is.

## 7. Tests and pass bars

**Style distance:** for each habit, the gap between two drivers' averages over the same bends, divided by the usual spread from bend to bend; then the average over habits. It is like the published play-style measure, which compares what players do in matching situations and picked the right style 93–99.8 % of the time in one racing game [S38].

**How many bends does that need?** I tried it on auto drive itself, treating the logs of 27 December (877 bends) and 29 December (422) as two drivers [M]. Different cars and roads help tell them apart, so take it as the easy case.

| Bends in each sample | 5 | 10 | 20 | 40 | 80 |
|---|---|---|---|---|---|
| Right driver judged nearer | 66 % | 76 % | 86 % | 91 % | 97 % |

So the blind check needs **40 bends to learn from and 40 kept back**. Auto drive meets 5.6 bends a minute; your trusted driving gave about 2.8 clean ones [M]. That makes **about 14–29 minutes** [D]. Passing needs about 20 passes, and drifting about 15 kept drifts [E].

| # | Test | Pass |
|---|---|---|
| 1 | **Blind check.** Learn from the first half of your bends. Run your-style and ordinary auto drive over the held-back bends: same road, car, weather, seeds | your-style nearer to you in at least 90 % of resamples, and its distance at least 25 % smaller |
| 2 | **Wrong driver.** Same, with a made-up driver's habits | your own profile is nearer to you than the made-up one |
| 3 | **Known driver.** Let auto drive with changed knobs play the player; learn from it | each habit within 10 % of its range after 40 bends. Needs no driving from you, so do it first |
| 4 | **Nothing learnt** | identical inputs to today's auto drive, tick for tick |
| 5 | **Traffic lab**, full suite, your profile and the extremes of every range | 0 contacts in scripted scenes, or no more than today where today already fails; random `medium` and `high` no worse on the same seeds (36 runs or more) |
| 6 | **Drift suite**, 24 starts | lost drifts per drift tried no worse than today |
| 7 | **Grip 1, .76, .6** | contacts, wall time and lost drifts at low grip no worse than at 1 |
| 8 | **Cars:** Carry truck, GT86, SP3, Jesko, one profile | produced corner share within .08 of the target; no spins |
| 9 | **Bad data:** 20 crashes, 5 minutes parked, wrong-way driving | no habit moves |
| 10 | **Your eye.** Six unmarked clips, three of each driver | you pick yourself in at least 5 of 6. A guesser does that 1 time in 9, so repeat it once |
| 11 | **Cost** | under .02 ms a frame; no save during a bend |

Test 10 comes second to test 1 on purpose, since people judge their own style poorly [X6].

## 8. Build order

1. **Log first** (`drivelog.js`):
   - nearest cars ahead, behind and oncoming: distance, side, speed
   - `mu`, and `can.lat`, `can.brk`
   - automatic box or not, setup, ABS and TC
   - road seed
   - a "test" mark for scripted input. `who` is 'you' whenever no AI is driving, so any script that presses keys counts as you [code]
2. Drive 15–30 minutes: dry, mountain road, one or two cars, half of it with traffic.
3. Learner and storage, showing the figures but changing nothing.
4. Lab curves from knob to habit, then test 3.
5. Habits 1, 2, 6, 7, 8. Run the suite after each one.
6. Habits 3, 4, 5.
7. Drift habits, then following and passing.

## 9. Traps

- **Copying the average hides the driver.** You are not the same in every bend. Later, let the target wander within your own spread, slowly, never in traffic.
- **Cause and effect.** You may lift because a car is in the way. Without traffic in the log, that reads as an early lifter.
- **Learning from bad moments.** 5.5 hits per km in the trusted stretches: without the filters, wall scrapes would read as braking.
- **Driving the wrong way** flips left and right and looks like lane habits. One of your nine bends was that.
- **Gear 1 at 166 km/h** shows in one SP3 stretch. I could not tell whether you did it or the box did. Leave out moments like it.
- **Physics changes** make old habits wrong: the brakes and grip changed on 28 December.
- **More data of one kind** does not fill gaps. Forty hairpins say nothing about fast sweepers.

## 10. Not found

- Microsoft's own page on how the first Drivatar worked: the old address is dead and the archive could not be opened. That part rests on one secondary article [S1].
- How much driving Drivatar needs. One reviewer spent nearly an hour before his profile was made [S7].
- How Wangan, Tekken or Asphalt do it inside.
- Any published style learning for keyboard racing with traffic and drifting together.
- Drift habits (angle, entry) as a measured mark of a driver.
- Typical spread between players for these habits, which would replace my `k` values.
- Seconds of gap accepted per driver when passing: the papers' summaries do not give them.

## Sources

"Opened" means the page was read through a reading tool that answers questions about it, so figures were not checked by eye against each page.

**Opened**
- S1 [How Forza's Drivatar actually works](https://gamedeveloper.com/design/how-forza-s-drivatar-actually-works)
- S2 [Microsoft blog pointing to the lost theory page](https://learn.microsoft.com/en-us/archive/blogs/research/forza-motorsport-game-engine-drivatar-ai)
- S3 [Xbox: Horizon 2 Drivatars](https://news.xbox.com/en-us/2014/09/30/games-forza-horizon-2-drivatars/)
- S4 [ScreenCrush: Greenawalt on what it may not learn](https://screencrush.com/forza-motorsport-5s-drivatars-will-drive-like-real-people-not-cheap-ai/)
- S5 [GamingBolt: no cheaters, seven levels](https://gamingbolt.com/?p=178429)
- S6 [Ctrl.blog: a friend's ramming Drivatar](https://www.ctrl.blog/entry/forza-drivatars/)
- S7 [Engadget: Drivatar hands-on](https://www.engadget.com/2013/11/06/forza-motorsport-5s-drivatar-system-tunes-the-competition/)
- S8 [Pocket Gamer: Real Racing 3 ghosts](https://www.pocketgamer.com/real-racing-3/real-racing-3s-asynchronous-multiplayer-turns-ghosts-into-ai-competitors)
- S9 [Wangan Midnight ghost battle](https://wanganmaxi-official.com/wanganmaxi6rr/en/system/ghost/)
- S10 [Bandai Namco: Super Ghost Battle](https://en.bandainamcoent.eu/tekken/news/tekken-8-discover-about-super-ghost-battles)
- S11 [The Shadow AI of Killer Instinct](https://gamedeveloper.com/programming/the-killer-groove-the-shadow-ai-of-killer-instinct)
- S12 [Sony AI: sportsmanship](https://ai.sony/blog/dont-cross-that-line-how-our-ai-agent-learned-sportsmanship)
- S13 [Sony AI: how to train your race car](https://ai.sony/blog/How-to-Train-Your-Race-Car)
- S14 [ProMoD: imitating race drivers](https://ar5iv.labs.arxiv.org/html/2001.08255)
- S15 [Adaptive human driver model](https://ar5iv.labs.arxiv.org/html/2203.01909)
- S16 [Professional driver against software](https://ar5iv.labs.arxiv.org/html/2005.10044)
- S17 [Benchmarking race drivers, cites Segers](https://ar5iv.labs.arxiv.org/html/2201.12939)
- S18 [Behaviour-constrained learning, race cars, 2026](https://arxiv.org/html/2604.03023v1) (first part only)
- S19 [Autonomous test driver with human likeness](https://arxiv.org/html/2412.03803v1)
- S20 [DAgger](https://ar5iv.labs.arxiv.org/html/1011.0686)
- S21 [GAIL](https://ar5iv.labs.arxiv.org/html/1606.03476)
- S22 [Causal confusion in imitation](https://ar5iv.labs.arxiv.org/html/1905.11979)
- S23 [ChauffeurNet](https://ar5iv.labs.arxiv.org/html/1812.03079)
- S24 [Neural driving style transfer](https://arxiv.org/html/2407.08073v1): two drivers, about 40,000 samples each
- S25 [MAVERIC, personal driving styles](https://ar5iv.labs.arxiv.org/html/2301.08595)
- S26 [Do you want your car to drive like you?](https://ar5iv.arxiv.org/html/1802.01636)
- S27 [Automobile driver fingerprinting](https://www.petsymposium.org/popets/2016/popets-2015-0029.php) (summary page)
- S28 [Driver identification by steering wheel](https://ar5iv.labs.arxiv.org/html/1909.03953)
- S29 [Behaviour signals for vehicles](https://www.cambridge.org/core/product/2CC95F77AD347E8EA21489D98EB4D92A/core-reader): its introduction says 89.6 %, its results 76.8 %
- S30 [Lateral driving of 62 drivers](https://arxiv.org/html/2402.13104v2) (first part only)
- S31 [Fitting car-following models](https://arxiv.org/html/2307.03340v2)
- S32 [Personal car-following with few events](https://ar5iv.labs.arxiv.org/html/2208.08002): under 60 % right below 6 events, 85.7 % at best
- S33 [Reward learning for a planner](https://ar5iv.labs.arxiv.org/html/1905.00229)
- S34 [Rewards that change with the situation](https://ar5iv.labs.arxiv.org/html/1912.03509)
- S35 [Overtaking decisions, 30 drivers](https://ar5iv.labs.arxiv.org/html/2403.19637)
- S36 [When drivers abort a pass](https://repository.tudelft.nl/islandora/object/uuid%3Acc9469e0-a921-464e-898e-d793bfd949e8) (summary page)
- S37 [Passing gaps in a simulator](https://repository.tudelft.nl/record/uuid:52ea8597-16d1-4596-bee5-ce393ce5fe0a) (summary page)
- S38 [A play-style measure](https://ar5iv.labs.arxiv.org/html/2110.00950)
- S39 [Shrinkage in online experiments](https://ar5iv.labs.arxiv.org/html/1904.12918)
- S40 [Two-point steering model on a car](https://ar5iv.labs.arxiv.org/html/1910.04862)
- S41 According to PubMed: Comparing driving behavior of humans and autonomous driving in a professional racing simulator, [DOI](https://doi.org/10.1371/journal.pone.0245320) (parts of the full text)

**Extract only**
- X1 [Forza forum on ramming](https://forums.forza.net/t/whats-with-intentional-ramming-by-drivatars/91002): forum closed in July 2026
- X2 [Horizon 6's "Bowie Knife99"](https://www.pcgamer.com/uk/games/racing/forza-horizon-6-players-are-being-terrorised-by-the-plague-that-is-bowie-knife99/)
- X3 [Tekken 8 update](https://comicbook.com/gaming/news/tekken-8-update-march-2025), or the other Tekken results in the same search; the extract did not tie the claim to one page
- X4 [B-Spec complaints](https://www.gtplanet.net/forum/threads/list-your-b-spec-complaints-here.162746/latest) and [too polite?](https://www.gtplanet.net/forum/threads/b-spec-bob-too-polite.223567)
- X5 [TU Delft on steering reversals](https://repository.tudelft.nl/file/File_466ff91b-40f6-41e1-b891-952e3faa6bab)
- X6 [S26's abstract, on people misjudging their own style](https://arxiv.org/abs/1802.01636)
- X7 [DIMRA, race-driver style measures](https://tuprints.ulb.tu-darmstadt.de/20218)
- X8 [Player imitation by evolution, 2009](https://www.academia.edu/2425132/Robust_player_imitation_using_multiobjective_evolution)
- X9 [Salvucci and Gray, two-point steering](https://journals.sagepub.com/doi/10.1068/p5343)

Not used for any claim: S2, S3, S5, S13, S19, S24, S28, S32, S34, S37, S40, X7–X9. They were read or seen and agree with the direction, or gave no figure worth quoting.


## As built (2026-12-29)

**For the developer only** (the owner's choice, 2026-12-29): the page and the learning exist on localhost, never for players, whose auto drive always drives its own way.

**Where:** pause > SETTINGS > AUTO DRIVE. IT DRIVES: its own way / like you / like you, calmer. LEARN FROM ME on or off. A line for each habit with you and plain auto drive marked on it. FORGET WHAT IT LEARNT. The default is its own way.

**Files:** `src/driving/style.js` (learner, blending, settings), hooks in `autobrain.js` (`opt.style`), page in `src/ui/pause.js`. Kept in `localStorage.driveStyle`, on this computer only; that name is not copied to the online save.

**Learning:** only while a person drives in free roam. Not auto drive, races, multiplayer, scripted keys, or within 3 s of a hit, a spin, reversing or facing the wrong way. Nothing is used before 10 clean bends; then it blends in as section 5 says.

| Habit | Drives | Told, from least to most | Came out |
|---|---|---|---|
| Corner share: hairpins / tight / sweepers | the plan's sideways g | .4 to 1 | .61–.96 / .52–.79 / .44–.69 |
| Braking share | the plan's braking | .4 to 1 | .37–.73 |
| Lifting instead of braking | how early it comes off the power | 0 to .9 | .18–.91 |
| Back on the power | throttle held to 42 % until then | 0 to .9 | .24–.42 of the way round |
| Straights | most throttle | .45 to 1 | .45–.99 |
| Bend cutting, home place | a pull on the line | their own figure | near it, once sure |
| Tight bends drifted | which bends the pilot takes | 0 to 1 | .09–.34 |
| Drift entry speed | the pilot's `aD` | .7 to 1 | .63–1.04 |
| Time in hand to a car coming | `oncT` | 0 to 1 s more | 2.9–4.3 s |
| Following gap | the "car ahead" brake | their own figure | **not confirmed** |

GT86, dry, 12 to 36 runs of a minute per setting.

**Tried and dropped**
- **Drift angle:** asking for less angle did not give less (.31 to .39 rad, the wrong way). It is measured, not used.
- **Dearer other lane (`wOnc`):** 1, 1.5, 2 and 3 gave identical runs. Extra seconds to oncoming cars does work.
- **Easing off with a car to pass:** slowed for a bend halfway through a pass, it swung back onto the car beside it. Pace habits now apply only with nothing to pass within 90 m.
- **Lifting on the edge of its curve** fluttered the throttle (787 on-offs in 24 minutes against plain's 199). Once off, the foot now stays off until 6 % slower: 261.
- **Late power from a standstill:** it could not climb away from a steep hairpin. The habit now counts only near the bend's speed.

### Tests

| # (section 7) | Result |
|---|---|
| 3 Known driver | Three made-up drivers; learnt on 43–49 bends, tried on other road. Distance to them, copy against plain: gentle .63 / 1.56, lifter .59 / 1.39, late braker .18 / 1.06. **Pass on being nearer (58–83 %). The 10 % per habit bar was not met everywhere:** the lifter's share came out .48 for .92, as few events were seen and it still leaned on the default. |
| 4 Nothing learnt | 0 of 19,208 inputs differ. Pass |
| 5 Traffic, 108 runs each | below. Pass |
| 7 Grip .76, .6 | 0 contacts; wall time no worse than plain, or within .6 s. Pass |
| 8 Cars: Carry truck, AE86, SP3, Jesko | 0 contacts, no more lost than plain except, in the first run, the AE86 lifter (2 against 1). Corner share per car not checked |
| 9 Bad data | crashes, parked, wrong way, auto drive: nothing learnt. Pass |
| **1, 2, 10 You** | **Not possible yet:** no driving of yours to hold back |
| 6 Drift suite, 24 starts | plain: 1 lost of 59; lifter: 2 of 30. Too few to tell apart |
| 11 Cost | .001 ms a frame. Pass |
| In the real game | a stand-in driver on the hands-on path: 16 bends learnt in about 2 minutes, saved, page and choice work; nothing learnt under auto drive |

Contacts with other cars:

| Style | Medium, 36 | High, 36 | Scripted, 36 |
|---|---|---|---|
| Plain auto drive | 10 | 24 | 0 |
| Gentle | 6 | 7 | 0 |
| Lifter | 10 | 12 | 0 |
| Late braker | 11 | 17 | 0 |
| Every habit at its far end | 4 | 1 | 0 (one back-out) |

**Worth its own look:** giving oncoming cars 1 s more took plain auto drive's medium-traffic contacts from 14 to 4 in 36 runs, for 7 % less speed. Not switched on.

**The drive log** (`src/dev/drivelog.js`) now also writes the three nearest cars, the road's grip, the car's limits, gearbox, setup, aids, road seed, and a mark for scripted keys.

**Lab:** `.claude/skills/racing-ai/scripts/style-lab.js` (`own`, `curves`, `known`, `same`, `safe`).

**Next:** the owner drives 15 to 30 minutes, half of it with traffic. Then tests 1, 2 and 10.
