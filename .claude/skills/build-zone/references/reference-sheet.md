# Reference sheet template: design/zones/<zone>.md

```markdown
# <Zone name>

**Identity:** one line: what place this is and what the driver feels passing it.
**Not this:** things that would make it read wrong (other countries, eras, a specific game's look).

## References
| file | what it shows | take from it |
|---|---|---|
| refs/<name>-1.jpg | wide view from the water | quay edge stripe, boat density |

## Landmarks (silhouettes from 300 m+)
- <landmark>: shape, colour, how often (e.g. one per zone, at the harbour mouth)

## Scale table (metres, from the photos or published specs)
| asset | L | W | H | notes |
|---|---|---|---|---|
| container (40 ft) | 12.2 | 2.44 | 2.59 | stacks 4–6 high |

## Palette (sampled hex)
| use | hex |
|---|---|
| quay concrete | #c9c4b8 |

## Ground
- the surfaces and their edges (e.g. concrete apron, a yellow and black kerb at the water)

## Layout rules
- what sits where relative to the road and the water, spacing, slot sizes

## Clutter (near the road only)
- ...

## Night
- what lights up, colour temperature, what goes dark

## Road
- how the road behaves here (straightness, grade, barriers, what the driver can touch)
```

## Where to get references

- **Wikimedia Commons** (free licences, direct image URLs): `scripts/fetch-refs.sh`.
  Search in English and with the Japanese place type (漁港 fishing port, 造船所 shipyard,
  コンテナターミナル container terminal).
- **Published specs** for the scale table: manufacturer or port-authority pages,
  Wikipedia infoboxes (ship lengths, crane outreach, lighthouse heights).
- Look at every image before using it. A reference you haven't looked at is not a reference.
