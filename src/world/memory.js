// What the road remembers (item 160, design/world/160-living-road.md). Everything beside the road is worked out from the
// number of the sample it stands at, and kept so it is worked out once. When a length of road is forgotten and grows again as another one, those
// numbers mean something else: all of it is emptied, and works itself out again as it is asked for.
//   const memory = remember();   before a world is made: every Cache made from here on belongs to it
//   memory.close();              the world is made
//   memory.forget();             empty them all (and call what was given to onForget)
let open = null;
export class Cache extends Map { constructor() { super(); open?.push(this); } }
export function remember() {
  const mine = [], calls = [], before = open; open = mine;
  return { close() { open = before; }, onForget(f) { calls.push(f); }, forget() { for (const m of mine) m.clear(); for (const f of calls) f(); }, get size() { return mine.reduce((n, m) => n + m.size, 0); }, get count() { return mine.length; } };
}
