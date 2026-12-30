# Anime cel colour (2026-12-29)

The owner: the colour scheme should align a bit more with anime cel shading, for everything so far and everything to come.

**What was found.** Few hard numbers exist in print. Guilty Gear Xrd (Motomura, GDC 2015) paints the shade colour as its own picture, chosen by
hand, never the light colour made darker. An 80.lv breakdown of anime scenes keeps a few main colours at one steady brightness and carries
saturation into the open shade. General guides name flat rich colour, hard-edged shade and a strong sky. The figures below are ours, set by eye.

**What it does.** `animeTone()` in `src/cars/kit/materials.js`, on every `toon()` material of the scenery, dial `ANIME[0]` (0 off, 1 full):

| | |
|---|---|
| greens, and the mud between green and brown | red x 0.78, blue x 1.5: a clean cooler green |
| colour strength | up to +22 % where there is some colour; true greys stay grey, what is already vivid is left |
| lit faces | x 1.08 |
| half shade / full shade | half of / all of x (0.9, 1.04, 1.5): shade turns blue-violet |

Not touched: cars (the player's paint), road markings' contrast, ink lines, water and sky (they have their own bands), lamps.

**For new work.** Mix the lit colour clean: one clear hue, not brown-grey. Never darken a colour by hand to make a shade; the shader does it, and
tints it. Few main colours to a place, at a like brightness; one small strong accent. Judge it with `ANIME[0]` at 1.
Time names for tests are morning, day, evening, night: any other name turns the whole picture black until a reload.
