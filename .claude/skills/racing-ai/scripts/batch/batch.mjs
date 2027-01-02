// The auto driver's checks, several at once, each in a tab of its own in a hidden browser (browser.sh), the game's server on 5173.
//   node batch.mjs out.json '["name", {knobs}, "kind", arg]' …      at most 4–6 at a time
// name: what to call these settings; the same name in two parts is added up. knobs: over autobrain.js P (drift: {…} over driftpilot.js DRIFT, turn: {…} over turnround.js TURN).
//   kind "walls"  arg [a, b] or { list: [..] }: drives number a to b of wall-lab.js mix(), 120 s each
//        "corner" arg [a, b]: seed 1's English crossroads at 49.9 km, eight cars, from a little nearer each time
//        "busy"   arg [n, a, b]: drive n in heavy traffic, its dice a to b, 90 s (does it stay stuck?)
//        "wrong"  arg [a, b]: drives a to b started at a standstill in the other lane, heavy traffic, 45 s (does it get going?); { list: [a, b], at: { seed, from, carId, env, … } }: all at one place
//        "zones"  arg { seeds, only, cars, envs, densities, rnds }: every zone of those roads from end to end (zone-lab.js; batch/zones.mjs puts them in a table)
//        "race"   arg [a, b]: duels of the race rival (knobs over brain-a.js P)
//        "suite"  arg [seeds] · "drift" arg metres offset · "bend" arg { cars, roads } · "cars" arg [rows]: the other labs
import fs from 'fs';
const [,, out, ...S] = process.argv, B = 'http://127.0.0.1:9333', wait = (ms) => new Promise((r) => setTimeout(r, ms));
const imap = /<script type="importmap">([\s\S]*?)<\/script>/.exec(await (await fetch('http://localhost:5173/')).text())[1];
const code = fs.readFileSync(new URL('./page.js', import.meta.url), 'utf8'), t0 = Date.now(), all = {};
await Promise.all(S.map(async (s) => {
  const t = await (await fetch(B + '/json/new?' + encodeURIComponent('http://localhost:5173/tools/none.html'), { method: 'PUT' })).json();
  const w = new WebSocket(t.webSocketDebuggerUrl), P = {}; let id = 0;
  w.onmessage = (e) => { const m = JSON.parse(e.data); P[m.id]?.(m); }; w.onclose = () => { console.log('the tab closed', s); process.exit(1); }; await new Promise((r) => (w.onopen = r));
  const ev = async (x) => { const r = await new Promise((r) => { P[++id] = r; w.send(JSON.stringify({ id, method: 'Runtime.evaluate', params: { expression: x, awaitPromise: true, returnByValue: true } })); }); return r.result.exceptionDetails ? 'ERR ' + JSON.stringify(r.result.exceptionDetails).slice(0, 400) : r.result.result.value; };
  await wait(800); await ev(`document.write('<base href="/"><script type="importmap">'+${JSON.stringify(imap)}+'<\\/script>')`);
  const go = await ev(code.replace('__ARGS__', s)); if (go !== 'go') console.log(s, go);
  while ((await ev('__B.done')) === false) await wait(1000);
  const e = await ev('__B.err||""'); if (e) console.log(s, e);
  Object.assign(all, JSON.parse(await ev('JSON.stringify(__B.out)'))); w.onclose = null; await fetch(B + '/json/close/' + t.id);
}));
fs.writeFileSync(out, JSON.stringify(all, null, 1)); console.log(Object.keys(all).length, 'in', (Date.now() - t0) / 1000, 's');
// the sums
const T = {}, f = (x) => +x.toFixed(1);
for (const [k, r] of Object.entries(all)) {
  const [v, kind] = k.split('|'); if (typeof r === 'string' || Array.isArray(r)) { console.log(k); console.log([].concat(r).join('\n').split('\n').map((l) => l.slice(0, 230)).join('\n')); continue; }
  const t = (T[v + ' ' + kind] ??= { n: 0, err: 0, km: 0, hits: 0, nose: 0, hard: 0, sum: 0, wallS: 0, backed: 0, most: 0, contacts: 0 }); t.n++; if (r.err) { t.err++; console.log(k, r.err.slice(0, 200)); continue; }
  const H = (r.hits ?? r.walls).filter((h) => h.dv > 2.5); t.km += r.km; t.hits += H.length; t.nose += H.filter((h) => h.head > 2.5).length; t.hard += H.filter((h) => h.head > 5).length; t.sum += H.reduce((a, h) => a + h.head, 0);
  t.wallS += r.wallS ?? r.barrierA + r.barrierB; t.backed += r.backed ?? 0; t.most = Math.max(t.most, r.backed ?? 0); t.contacts += r.contacts ?? r.bumps ?? 0;
}
for (const k of Object.keys(T).sort()) console.log(k.padEnd(18), Object.entries(T[k]).map(([a, b]) => a + ' ' + f(b)).join(' · '));
process.exit(0);
