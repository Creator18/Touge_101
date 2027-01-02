// Camera lab: is the car ever hidden in the cinematic view? On screen, auto drive on, the frames stepped by hand (step-frames.js); every frame is looked at
// with sight lines of its own from the lens to eight points of the car (design/effects/176-camera-never-blocked.md).
//   const C = await import('/.claude/skills/racing-ai/scripts/camera-lab.js'); await C.go(metres, seconds)   → { frames, hidden, half, shots, worst }
import * as THREE from 'three';
import * as F from './step-frames.js';
const a = new THREE.Vector3(), b = new THREE.Vector3(), W = (ms) => new Promise((r) => setTimeout(r, ms));
export const all = {};
const traffic_ = (d, o) => { const g = d.traffic()?.group; for (; o; o = o.parent) if (o === g) return true; return false; }; // (a passing car may come between)
const lensIn = (d, a) => (d.traffic()?.all ?? []).some((c) => { if (!c.visible || Math.hypot(c.position.x - a.x, c.position.z - a.z) > 4) return false; b.copy(a); c.worldToLocal(b); return Math.abs(b.x) < 0.95 && Math.abs(b.z) < 2.3 && b.y > 0 && b.y < 1.35; });
export async function go(metres, seconds = 20, { traffic = null, name = null, limit = 24000 } = {}) {
  const d = window.__dev, lat = 1.8; F.take(); window.__autopilot = null; d.setAuto(false);
  d.placeAt(metres, lat); await F.run(0.3, { draw: 99 }); d.setAuto(true); await W(5);
  const car = d.car(), out = { frames: 0, hidden: 0, half: 0, cuts: 0, shots: {}, long: 0, worst: [] }; let run = 0, last = '', ms = 0, top = 0;
  const pts = []; for (const f of [-1.7, 0, 1.7]) for (const s of [-0.6, 0.6]) pts.push([f, s, 0.7]); pts.push([0, 0, 1.15], [0, 0, 0.5]);
  const r = await F.run(seconds, { draw: 9999, limit, each: (t) => {
    const cam = window.__cine; if (!cam?.shot) return; d.traffic()?.group.updateMatrixWorld(true); // (only drawing does it otherwise: undrawn frames had the cars where they were)
    if (lensIn(d, d.camera().position)) out.inCar = (out.inCar ?? 0) + 1; const k = cam.shot, h = car.rotation.y, S = Math.sin(h), C = Math.cos(h); let n = 0, m = 0;
    a.copy(d.camera().position); const near = /wheel|nose/.test(k);
    for (const [f, s, u] of near ? [[1.2, 0, 0.5], [-1.2, 0, 0.5], [0, 0, 0.8]] : pts) { b.set(car.position.x + S * f + C * s, car.position.y + u, car.position.z + C * f - S * s); m++; if (cam.solidBetween(a, b) && !traffic_(d, cam.by)) n++; }
    { // in the picture at all? (the car's middle inside the frame, and not looked down on from overhead)
      const cm = d.camera(); cm.updateMatrixWorld(); b.copy(car.position); b.y += 0.6; const drop = (a.y - b.y) / Math.max(1, a.distanceTo(b)); b.project(cm); if (Math.abs(b.x) > 1 || Math.abs(b.y) > 1 || b.z > 1 || drop > 0.75) { out.lost = (out.lost ?? 0) + 1; (out.lostAt ??= []).length < 6 && out.lostAt.push([k, Math.round(d.course().metresAt(car.position.x, car.position.z)), +b.x.toFixed(1), +b.y.toFixed(1), +drop.toFixed(2), +t.toFixed(1)]); }
    }
    { // how it moves between cuts: the camera's own place against the car (m/s²) and where it points (deg/s²), and how long each shot lasts
      const cm = d.camera(), o = [a.x - car.position.x, a.y - car.position.y, a.z - car.position.z], g = cm.getWorldDirection(new THREE.Vector3()).toArray(), M = (out.move ??= { acc: [], turn: [], len: [], worst: [] }), P = M.p; if (P && P.n === cam.log.length && P.p) { const dt = 1 / 60, v = o.map((x, i) => (x - P.o[i]) / dt), w = g.map((x, i) => (x - P.g[i]) / dt * 57.3), u = P.v ? Math.hypot(...v.map((x, i) => x - P.v[i])) / dt : null, tn = P.w ? Math.hypot(...w.map((x, i) => x - P.w[i])) / dt : null; if (u != null && P.on++ > 2) { M.acc.push(u); M.turn.push(tn); if (u > 60 || tn > 900) M.worst.push([k, Math.round(d.course().metresAt(car.position.x, car.position.z)), Math.round(u), Math.round(tn), +(P.since / 60).toFixed(2)]); } M.p = { ...P, o, g, v, w, since: P.since + 1 }; } else { if (P && P.n !== cam.log.length) M.len.push([+(P.since / 60).toFixed(2), P.k]); M.p = { n: cam.log.length, o, g, p: true, on: 0, since: P && P.n === cam.log.length ? P.since : 0, k }; } }
    const q = (out.shots[k] ??= [0, 0, 0]); out.frames++; q[0]++; if (k !== last || cam.log.length !== out.n) { out.cuts++; last = k; out.n = cam.log.length; }
    if (n) { out.hidden++; q[1]++; if (n >= m / 2) { out.half++; q[2]++; } if (++run === 1) { let o = cam.by ?? d.car(), who = []; for (let q = o; q && who.length < 6; q = q.parent) who.push(q.name || q.type); const b = new THREE.Box3().setFromObject(o), z = b.getSize(new THREE.Vector3()), T = (window.__dev.traffic()?.all ?? []).some((c) => { let q = o; while (q) { if (q === c) return true; q = q.parent; } return false; }); out.worst.push([k, Math.round(d.course().metresAt(car.position.x, car.position.z)), 1, n, (T ? 'TRAFFIC ' + JSON.stringify([cam.late, o.position.y]) : '') + who.join('<') + ' ' + [z.x, z.y, z.z].map((v) => v.toFixed(1)) + ' ' + a.distanceTo(car.position).toFixed(1) + ' m · ' + cam.log.slice(-2).map((l) => l.shot + '@' + l.m).join(' ')]); } else { const w = out.worst.at(-1); w[2] = run; w[3] = Math.max(w[3], n); } out.long = Math.max(out.long, run); } else run = 0;
  } });
  out.worst.sort((x, y) => y[2] * y[3] - x[2] * x[3]); out.worst.length = Math.min(6, out.worst.length); Object.assign(out, r); if (name) all[name] = out; return out;
}
// Zones one after another in the background (an eval ends at 30 s): list [[name, metres] …]; poll `job`
export const job = { done: true };
export function tour(list, seconds = 20, opts = {}) { Object.assign(job, { done: false, err: null, at: '' }); (async () => { try { for (const [name, m] of list) { job.at = name; await go(m, seconds, { ...opts, name }); } } catch (e) { job.err = String(e.stack || e); } job.done = true; })(); }
export function table() { let f = 0, h = 0, hh = 0; const L = Object.entries(all).map(([k, o]) => { f += o.frames; h += o.hidden; hh += o.half; return `${k.padEnd(22)} ${String(o.frames).padStart(5)} hidden ${((100 * o.hidden) / o.frames).toFixed(1).padStart(5)}% half ${((100 * o.half) / o.frames).toFixed(1).padStart(5)}% longest ${(o.long / 60).toFixed(2)} s cuts ${o.cuts} out of picture ${o.lost ?? 0}  ${Object.entries(o.shots).map(([s, q]) => `${s} ${q[0]}/${q[1]}`).join(' · ')}`; }); return [...L, `ALL ${f} frames, hidden ${((100 * h) / f).toFixed(2)}%, half ${((100 * hh) / f).toFixed(2)}%`].join('\n'); }

// How smooth it was: move() after go() or tour(): worst one frame in a hundred and worst of all, place (m/s² against the car) and aim (deg/s²); shots under 1 s, and the jerks by shot.
export function moves() { return Object.entries(all).map(([k, o]) => { const M = o.move, q = (L, p) => Math.round(L.slice().sort((a, b) => a - b)[Math.min(L.length - 1, Math.floor(L.length * p))] ?? 0), by = {}; for (const w of M.worst) by[w[0]] = (by[w[0]] ?? 0) + 1; return { zone: k, acc99: q(M.acc, 0.99), accMax: q(M.acc, 1), turn99: q(M.turn, 0.99), turnMax: q(M.turn, 1), jerks: M.worst.length, by, short: M.len.filter((l) => l[0] < 1).map((l) => l.join(' ')), shots: M.len.length, hidden: o.hidden, lost: o.lost ?? 0, inCar: o.inCar ?? 0, eg: M.worst.slice().sort((a, b) => b[2] - a[2]).slice(0, 4) }; }); }
