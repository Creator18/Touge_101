# 155. Auto drive getting stuck

## What real drivers do (looked up 28 Dec 2026)

- An obstruction on your side: the oncoming car goes first, then you (Highway Code rule 163; Japan the same by
  custom). Once you have started round it and can't get back, the other driver waits.
- Stop far enough back to steer round without reversing ("tyres and tarmac", about 2 m by one UK guide, tight for a
  12 m turning circle).
- Self-driving papers name the same fault: a planner that never commits sits and oscillates in front of the gap.

Sources: gov.uk Highway Code 159-203, passmefast.co.uk (passing parked cars), smartdriving.co.uk (space),
arXiv 2412.13305 (narrow roads), arXiv 1909.12914 (dense traffic), sompo-direct.co.jp (narrow roads).

## Causes found

1. The last-resort brake for a car ahead looked at where our car was, not where it was going. Stopped 3.6 m behind
   the wreck and 2.06 m across, with 2.10 m needed, it never let the car creep out along its own (clear) plan.
2. Nose to nose with a car that had stopped for us it left ~1 m, waited 3 s, then backed a blind 7 m and came back.
3. **Season changes**: turning to or from winter fits other tyres, which makes a new driver object. Auto drive kept
   reading the old one, so the car stopped for good. (Seen in the real game, not in the lab.)
4. **Traffic off, then on**: a game loaded with traffic off never loaded any cars until a reload.

## As built

- `autobrain.js`: `swingAt(x)` is how far across a car gets in x m on full lock. With that much room and a plan
  clear round a stopped car, it creeps out at 3 m/s, wheel over first, nose up to ~30 degrees. 5.5 m kept to a
  stopped wreck or a stopped oncoming car. The planner's first steps from a standstill use the same figure.
- `autodrive.js`: boxed in (`brain.boxed`), it backs up after 0.6 s, only until there is room, with a third in hand.
- `index.html`: `autoRefit` gives auto drive the new driver after new tyres, parts or a car swap.
- `traffic.js`: `prepare()` no longer blocks itself when there is nothing to load.

## Measured (lab road 7, GT86, 60 s runs)

| | before | after |
|---|---|---|
| wreck + oncoming, 12 starts x 15-25 C: back-outs, stopped, km/h | 8, 46 s, 92 | 0, 0 s, 108 |
| wreck + oncoming, 3 starts x 15, 20, 25 C | 4, 24.5 s, 84 | 0, 0 s, 99 |
| medium traffic, 36 runs: contacts, back-outs, stopped | 8, 2, 10.6 s | 8, 2, 7.7 s |
| high traffic, 36 runs: contacts, back-outs, stopped | 23, 12, 68 s | 23, 11, 45 s |
| other scripted scenarios | 0 contacts, 0 back-outs | the same |

Real game (seed 9, Elise, high traffic, 67 s): three cars wrecked in our lane, all passed; no stop, reverse or hit;
season to winter and back on the way.

## Still there

- Lying snow on summer tyres (lab start 6000): slides to the edge and can't pull away (9 back-outs before, 12
  after). On winter tyres, which the game fits in winter by itself: none.
- Contacts in random traffic are as before: they happen mid-pass at speed, another cause.
