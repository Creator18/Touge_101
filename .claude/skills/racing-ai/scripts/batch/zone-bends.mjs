// Of batch.mjs "zones": how many bends are drifted, by radius, in the older zones and the newer: node zone-bends.mjs out.json
import fs from 'fs';
const T = {}, E = [25, 35, 45, 60, 80, 100, 130];
for (const [k, r] of Object.entries(JSON.parse(fs.readFileSync(process.argv[2])))) { if (r.err || !r.each) continue; const w = k.split('|')[0] + (/riviera/.test(r.zone) ? ' riviera' : /greece/.test(r.zone) ? ' greece' : ' old'); for (const [R, L, s, v] of r.each) { const b = E.findIndex((e) => R <= e), ang = (L / R) * 57.3, q = (T[w] ??= {})[b + (ang > 45 ? 'L' : 's')] ??= [0, 0, 0]; q[0]++; q[1] += s > 0.5; q[2] += v; } }
console.log('radius up to'.padEnd(18), E.flatMap((e) => [e + ' <45°', e + ' >45°']).map((x) => x.padStart(13)).join(''));
for (const w of Object.keys(T).sort()) console.log(w.padEnd(18), E.flatMap((e, b) => ['s', 'L'].map((a) => T[w][b + a])).map((q) => (q ? `${Math.round((100 * q[1]) / q[0])}%/${q[0]} ${Math.round(q[2] / q[0])}` : '-').padStart(13)).join(''));
