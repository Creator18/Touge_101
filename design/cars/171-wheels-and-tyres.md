# 171. Wheels and tyres in the garage

The owner's choice: tyre width, rim size, black or white walled tyres, rim colours. No body kits or spoilers for now.

## What real wheels do
- **Plus sizing:** a bigger rim gets a lower tyre, so the whole wheel stays as tall as it was (en.wikipedia.org/wiki/Plus_sizing; moderntiredealer.com/articles/9135). So rim size here never changes the car's height or gearing.
- **White walls:** from wide (about 2 1/2 in and more, up to the 1950s) to about 1 in, then thin lines of about 3/8 in from the 1960s (en.wikipedia.org/wiki/Whitewall_tire; performanceplustire.com/Blog/whitewall-width-guide; cokertire.com/blog/whitewall-tires).

## As built (30 Dec 2026)
- `src/cars/kit/wheels.js` reshapes each car's own wheel model. Rim -2 to +3 in; width -30 to +60 mm, four tenths of it outward (none on the '67 Mustang and the RWB, whose tyres already fill the arches); walls black, white line, white, wide white. At least 22 mm of tyre side always stays.
- The white is in the wheel's own material (a `wall` figure on each point), not a ring laid on top, so it cannot flicker.
- Garage, Wheels tab: rim colours (17), rim size, tyre width, tyre wall, whole-wheel size. Saved for each car and sent to other players with the rest of its set-up. **Looks only:** driving is unchanged.
- The deep-dish rim looked empty on cars with a solid hub (RX-7, Fairlady Z and others): its spokes now stand just in front of each car's own hub.

**Checked:** all 43 cars at both extremes, tyres on the ground, no console errors; in a live drive at 100 km/h (blur clean, white wall steady), at full lock standing, after a reload, the garage panel at 16:9.
**Not checked:** two players online with it (the message was read, not run); tyre marks stay as wide as before; wet and snow looks.
