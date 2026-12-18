# Critiquing the English realm

A review checklist for the Victorian/English zones (shore, boulevard, cotswold, moor). It
covers what the audits can measure and what only a look can judge. Used by the
`victorian-critic` agent (`.claude/agents/victorian-critic.md`) and by anyone reviewing a change.

## 1. Measured (scripts)

| Check | Script | Bar |
|---|---|---|
| Realm laws, leaks | `realm-lab.js` `laws()`, `leaks()` | 0 / 0 |
| Site boxes overlap or enter the road | `realm-lab.js` `audit()` | 0 / 0 |
| **Any drawn piece clashes with another object** (walls, trees, lamps, poles, furniture, buildings, Japan's systems) | `build-zone/scripts/clash-audit.js` `run({ where: 'england' })` | every group judged: intended contact (named) or a defect |
| Pieces at ground level inside the barrier line | same, `intrusions` | 0 that a car can hit |

`clash-audit` groups clashes by the code that drew each side (`fn<fn file:line`). Read the
line it names before you judge a group. Coping on a wall, a field wall meeting the verge wall
and gate posts at a wall's gap are meant to touch. A wall through a barn, a crown in a
facade or a lamp in a doorway are defects.

## 2. Looked at (renders)

`realm-lab.js` `show(m, opts)`: driver's eye both directions (`yaw: Math.PI` looks back),
from the far lane (`lane: -2.2`), overhead (`overhead: 60`, and 150 for layout), and a
side view (`side: 8`). Do every zone, the shore with the Tor, and a zone entry from its
tunnel. Compare each with the photos in `design/zones/refs/england/`.

## 3. Does the layout make sense? (the part audits can't see)

Ask of every stretch: would a real English town, village or moor be laid out like this?

**Boulevard (Georgian / Victorian town)**
- Terraces run as continuous rows. A gap reads as a missing house unless it's a side
  street or a garden. Party walls line up, with no slivers or overlaps between cells, and
  roof lines step with the slope, not at random.
- Every front faces the road. Door, steps and area railings are on the road side; the
  backs never face the road.
- Pavement order from the kerb outward: kerb, pavement, trees and lamps in a line, then
  railings or front walls, then the facade. Trees and lamps sit in one line at a steady
  spacing. They don't block doors, stand in front gardens, or sit inside railings.
- The church stands back in its own churchyard and the spire reads from a distance. It's
  never crammed into a terrace or touching a house.
- Street furniture (pillar box, phone box) stands on the pavement, never in a garden, in
  the road, or against a door.

**Cotswold village**
- Cottages cluster along the road with their gable or front to it, near one another, not
  scattered evenly. Barns stand behind or apart, in fields.
- Dry-stone walls bound fields. Field walls join the verge wall at a corner and run to
  sensible places: another wall, a building's corner, the field edge. They don't cross
  gardens, stop in mid-field, or run into a cottage.
- Gates open from the road into a field: a gap in the wall with posts either side.
- Oaks stand in fields and hedgerows, never in a wall, a building or a gateway.

**Moor (fell pass)**
- It's open and sparse. The few walls follow the land, with the odd barn. Crags sit on
  slopes, not on the verge or the road line.
- The fingerpost stands at a turning or verge, readable from the road.

**Shore**
- Promenade order from the road outward: kerb, flagged promenade with lamps and benches,
  railings, sea wall, beach. Benches face the sea, lamps stand evenly, and the railings are
  continuous.
- Beach huts stand in a row on the beach or promenade edge, doors facing the sea.
- Villas across the road face the sea.

**Everywhere**
- Nothing floats or sinks: look at every footprint's corners on slopes, and at plinths.
- Nothing Japanese: no white guardrail, km posts, vending machines, cedars, sakura,
  concrete poles, or Japanese lamps.
- Lamps light at dusk, and windows glow at night only.
- Scale: doors about 2.1 m, storeys 3–3.5 m, pillar box 1.6 m, phone box 2.5 m. Use the
  reference sheet's table.
- Reads at 120 km/h: one landmark every 300–600 m, mid-scale detail from 50 m.

## 4. Reporting

Report only, never fix (the owner's rule: review findings are discussed first). For each
finding, give:
- severity (blocker / major / minor / polish);
- the zone, seed and metre mark (so it can be reproduced with `show(m)`), and the side;
- what's wrong and what a real place would have instead;
- the evidence: a clash-audit group, a number, or a screenshot path;
- the code that drew it (file:line from clash-audit or a grep).

Group findings by root cause: one planner rule usually explains many sightings.
