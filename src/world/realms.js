// The countries of the road (design/world/r0-countries.md; laws: .claude/skills/english-region). Any number of them, in turn: the road is cut into runs of RB
// stretches, each run one country's, and the last stretch of every run is the shore road, the only way from one into the next. Which country a stretch
// lies in goes by its number alone (so the road can forget and grow again: 160). A new country is an entry in REALMS, its kinds of place (world.js), and
// its far land (backdrop.js); until `open` is true no road goes there, but createWorld(seed, { countries: ['japan', 'england', 'riviera'] }) does.
//
//   id, open
//   towns    a town (or Greece's white rim, the Riviera's red coast) stands at either end of its run (so forks and crossroads keep off the last two stretches)
//   ways     what an arm of a fork or crossroads can lead to (null: the open country). None: no forks there
//   crosses  what a crossroads can be come to from
//   tunnels  what its tunnels are called: [Japanese, Latin]; [null, name]: one line
//   shore    how far it has a say in the shore road's look: of the two countries a shore road joins, the one with the higher (so, in their order: each has its own front as one comes to it)
export const REALMS = [
  { id: 'japan', open: true, shore: 0, towns: false, ways: ['town', 'village', 'tea', 'forest', 'freeway', null], crosses: ['town', 'village', 'tea', 'forest', null], tunnels: null },
  { id: 'england', open: true, shore: 1, towns: true, ways: ['cotswold', 'moor', 'downs', 'gorge', 'holloway'], crosses: ['cotswold', 'moor', 'downs', 'gorge', 'holloway', 'mill'],
    tunnels: [[null, 'HOLLINS'], [null, 'FELLGATE'], [null, 'ASHCOMBE'], [null, 'GREYSTONE'], [null, 'WINDY NAB']] },
  { id: 'riviera', open: true, shore: 2, towns: true, ways: ['perche', 'clue', 'firs', 'alpe'], crosses: ['vignes'],
    tunnels: [[null, 'ROCHE ROUSSE'], [null, 'MALPEY'], [null, 'LES CIGALES'], [null, 'SAINT-ELME'], [null, 'COL DU PIN']] },
  { id: 'greece', open: true, shore: 3, towns: true, ways: ['mani', 'pillars', 'ruins', 'slate'], crosses: ['olives'],
    tunnels: [['ΑΣΠΡΟΒΡΑΧΟΣ', 'ASPROVRACHOS'], ['ΠΥΡΓΑΚΙ', 'PYRGAKI'], ['ΠΛΑΤΑΝΟΣ', 'PLATANOS'], ['ΜΑΥΡΗ ΠΕΤΡΑ', 'MAVRI PETRA'], ['ΑΝΕΜΟΣ', 'ANEMOS']] },
];
const mod = (a, n) => ((a % n) + n) % n;

// drift: the drift road is Japan from end to end. countries: ids, in the order they come (default: every open one).
export function createRealms({ drift = false, countries = null } = {}) {
  const L = drift ? [REALMS[0]] : countries ? countries.map((id) => { const r = REALMS.find((q) => q.id === id); if (!r) throw new Error(`no such country: ${id}`); return r; }) : REALMS.filter((r) => r.open);
  const RB = 8, R0 = 4, N = L.length; // (stretch 0, the start, is R0 stretches into the first country's run)
  const run = (st) => Math.floor((st + R0) / RB), pos = (st) => mod(st + R0, RB), of = (st) => L[mod(run(st), N)];
  const isShore = (st) => N > 1 && pos(st) === RB - 1;
  const owner = (st) => { if (!isShore(st)) return of(st); const a = of(st), b = of(st + 1); return b.shore > a.shore ? b : a; }; // (whose the roadside is: the shore road's too)
  const visit = (st, id) => (run(st) - L.findIndex((r) => r.id === id)) / N; // (which of a country's runs: 0 the first; asked for from another country's it is a fraction, and a hand of its own)
  return { list: L, RB, run, pos, of, isShore, owner, visit };
}
