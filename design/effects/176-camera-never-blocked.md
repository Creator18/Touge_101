# 176b. The cinematic camera is never blocked

Asked for by the owner, 1 January 2027: in the cinematic view the camera "should never be at a position where an obstruction can come between car and camera".

## What was wrong

Measured with `camera-lab.js` (new): auto drive on screen, every frame looked at with eight sight lines from the lens to the car, 21 kinds of zone in all four countries, 32 s each, with traffic (40,320 frames).
**The car was partly hidden in 4.24 % of the frames**, half or more of it in 2.63 %; worst in the vineyards (9.2 %), the sunken lane (8.5 %) and the high pass (8.3 %), up to 1.45 s at a time.

1. A moving shot was looked at once, where the car stood at the cut. Whatever came along the road after that, a tree, a post, a house corner, came between.
2. A planted shot was looked at from three or four places of the car, and one of them might be hidden.
3. It cut only after the car had been hidden for 0.3 to 1.3 s: by rule too late.
4. Other cars counted where they were, not where they were going.

## What it does now (`cinecam.js`)

- **Before a shot**: the car is driven on in thought, along the road and at its speed, and the camera with it, for as long as the shot may last. Anything between on the way, and the shot is not taken, or only for as long as it is clear (at least 2.2 s).
  A planted camera needs the whole way clear, every 5 m, from the cut to where it lets the car go, with the car up to 0.9 m either side of its line.
- **Other cars** are worked out ahead along the road at their own speed, a little larger the further ahead.
- **During a shot**: the next 1.1 s is looked at, a piece each frame. If something will come between (the car took another line, somebody pulled out), another shot is got ready and cut to before it does.
- **This frame**: looked at too, before it is drawn. If something is between after all, it cuts at once to the first shot that is clear; failing all, close behind the roof (`close`), where nothing fits between.
- The shots, lenses, sides and rhythm of item 151 are as they were.

## As built (2 January 2027)

| | before | after |
|---|---|---|
| partly hidden, 21 zones of road 3, 32 s each | 4.24 % | 0.02 % (7 frames, all at one tree: below) |
| half or more hidden | 2.63 % | 0.00 % |
| the same zones and the end of the freeway once more, trees cut back, 20 s each, close-ups looked at too | | 0 of 26,400 frames |
| road 11, never used while building it, at night, 20 places, 24 s each, close-ups looked at too | not measured | 0 of 28,800 frames |

- **That one tree** hung into the lane as low as 0.3 m over the tarmac. Trees are now cut back from over every carriageway (`trim` in world.js, `CLEAR` in trees.js): what hangs under 4.7 m goes up out of the way or back to the road's edge, whichever is nearer.
  Japan's road structure order keeps 4.5 m clear; the rest is for the camber. Trees on a middle strip are left alone.
- **Cost**: 3.4 ms a frame at first, 0.4 to 0.5 ms on average now (99 of 100 frames under 4 ms; measured in a hidden pane). Nearly all of it was small meshes, whose every triangle three.js walks for each ray: they get the same map of triangles as the big ones, and a mesh's box and each cell's height are tried first.
- Another car sharing the picture pulls the aim less the further off it is: it could push our own car out of the frame for a few frames after a cut.
- `camera-lab.js` also counts frames with the car out of the picture. A planted camera lets it drive out at the end of its shot: that is meant.
- Not measured: races and online, and frame times with the pane in front.

## Smooth, and only for what stands still (2 January 2027)

The owner: sharp, unstable movements to avoid obstacles are not the way; a car passing between is fine, the camera minds **what stands still**.

What made it jerk, measured (`camera-lab.js` `moves()`): not the walls. As soon as any other car came within 15 m, side, front and drone shots jumped out to more than twice their
distance and the aim swung to that car; and traffic about to pass between cut shots off after 0.2 to 0.9 s.

- Traffic neither moves nor cuts the camera. Only when a shot is chosen, a place where a car will drive through the lens within 2.5 s is passed over.
- What the camera must rise over (a barrier, a bank) is seen 1.2 s ahead and taken in one slow lift, and it is high enough from a shot's first frame.
- The standing camera turns like a head with weight; its lead goes over as the car goes by instead of jumping; letting go of the car is softer; the aim moves over slowly when a slide begins.

| six places, 20 s each | before | after |
|---|---|---|
| hardest shove of the camera against the car | 7,645 m/s² | 19 m/s² |
| jerky frames (over 60 m/s², or the aim over 900 deg/s²) | 89 | 1 |
| shots under a second | 7 of 47 | 0 of 35 |
| car hidden by something standing | 0 | 0 |

Thirty-two kinds of zone in all four countries, 14 s each: never over 21 m/s², hidden in no frame, four shots under a second. In one (ruins) a passing car went through the lens for 4 frames.
The aim's last jumps were mended after that and seven of those zones run again: hardest turn 26,029 → 1,546 deg/s², which is a car passing right by the lens.
Not measured: races and online.
