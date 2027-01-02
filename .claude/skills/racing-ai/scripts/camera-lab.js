// Camera lab: is the car ever hidden in the cinematic view? On screen, auto drive on, the frames stepped by hand (step-frames.js); every frame is looked at
// with sight lines of its own from the lens to eight points of the car (design/effects/176-camera-never-blocked.md).
//   const C = await import('/.claude/skills/racing-ai/scripts/camera-lab.js'); await C.go(metres, seconds)   → { frames, hidden, half, shots, worst }
import * as THREE from 'three';
import * as F from './step-frames.js';
const a = new THREE.Vector3(), b = new THREE.Vector3(), W = (ms) => new Promise((r) => setTimeout(r, ms));
export const all = {};
export async function go(metres, seconds = 20, { traffic = null, name = null, limit = 24000 } = {}) {
  const d = window.__dev, lat = 1.8; F.take(); window.__autopilot = null; d.setAuto(false);
  d.placeAt(metres, lat); await F.run(0.3, { draw: 99 }); d.setAuto(true); await W(5);
  const car = d.car(), out = { frames: 0, hidden: 0, half: 0, cuts: 0, shots: {}, long: 0, worst: [] }; let run = 0, last = '', ms = 0, top = 0;
  const pts = []; for (const f of [-1.7, 0, 1.7]) for (const s of [-0.6, 0.6]) pts.push([f, s, 0.7]); pts.push([0, 0, 1.15], [0, 0, 0.5]);
  const r = await F.run(seconds, { draw: 9999, limit, each: (t) => {
    const cam = window.__cine; if (!cam?.shot) return; d.traffic()?.group.updateMatrixWorld(true); // (only drawing does it otherwise: undrawn frames had the cars where they were)
    const k = cam.shot, h = car.rotation.y, S = Math.sin(h), C = Math.cos(h); let n = 0, m = 0;
    a.copy(d.camera().position); const near = /wheel|nose/.test(k);
    for (const [f, s, u] of near ? [[1.2, 0, 0.5], [-1.2, 0, 0.5], [0, 0, 0.8]] : pts) { b.set(car.position.x + S * f + C * s, car.position.y + u, car.position.z + C * f - S * s); m++; if (cam.solidBetween(a, b)) n++; }
    { // in the picture at all? (the car's middle inside the frame, and not looked down on from overhead)
      const cm = d.camera(); cm.updateMatrixWorld(); b.copy(car.position); b.y += 0.6; const drop = (a.y - b.y) / Math.max(1, a.distanceTo(b)); b.project(cm); if (Math.abs(b.x) > 1 || Math.abs(b.y) > 1 || b.z > 1 || drop > 0.75) { out.lost = (out.lost ?? 0) + 1; (out.lostAt ??= []).length < 6 && out.lostAt.push([k, Math.round(d.course().metresAt(car.position.x, car.position.z)), +b.x.toFixed(1), +b.y.toFixed(1), +drop.toFixed(2), +t.toFixed(1)]); }
    }
    const q = (out.shots[k] ??= [0, 0, 0]); out.frames++; q[0]++; if (k !== last || cam.log.length !== out.n) { out.cuts++; last = k; out.n = cam.log.length; }
    if (n) { out.hidden++; q[1]++; if (n >= m / 2) { out.half++; q[2]++; } if (++run === 1) { let o = cam.by ?? d.car(), who = []; for (let q = o; q && who.length < 6; q = q.parent) who.push(q.name || q.type); const b = new THREE.Box3().setFromObject(o), z = b.getSize(new THREE.Vector3()), T = (window.__dev.traffic()?.all ?? []).some((c) => { let q = o; while (q) { if (q === c) return true; q = q.parent; } return false; }); out.worst.push([k, Math.round(d.course().metresAt(car.position.x, car.position.z)), 1, n, (T ? 'TRAFFIC ' + JSON.stringify([cam.late, o.position.y]) : '') + who.join('<') + ' ' + [z.x, z.y, z.z].map((v) => v.toFixed(1)) + ' ' + a.distanceTo(car.position).toFixed(1) + ' m · ' + cam.log.slice(-2).map((l) => l.shot + '@' + l.m).join(' ')]); } else { const w = out.worst.at(-1); w[2] = run; w[3] = Math.max(w[3], n); } out.long = Math.max(out.long, run); } else run = 0;
  } });
  out.worst.sort((x, y) => y[2] * y[3] - x[2] * x[3]); out.worst.length = Math.min(6, out.worst.length); Object.assign(out, r); if (name) all[name] = out; return out;
}
// Zones one after another in the background (an eval ends at 30 s): list [[name, metres] …]; poll `job`
export const job = { done: true };
export function tour(list, seconds = 20, opts = {}) { Object.assign(job, { done: false, err: null, at: '' }); (async () => { try { for (const [name, m] of list) { job.at = name; await go(m, seconds, { ...opts, name }); } } catch (e) { job.err = String(e.stack || e); } job.done = true; })(); }
export function table() { let f = 0, h = 0, hh = 0; const L = Object.entries(all).map(([k, o]) => { f += o.frames; h += o.hidden; hh += o.half; return `${k.padEnd(22)} ${String(o.frames).padStart(5)} hidden ${((100 * o.hidden) / o.frames).toFixed(1).padStart(5)}% half ${((100 * o.half) / o.frames).toFixed(1).padStart(5)}% longest ${(o.long / 60).toFixed(2)} s cuts ${o.cuts} out of picture ${o.lost ?? 0}  ${Object.entries(o.shots).map(([s, q]) => `${s} ${q[0]}/${q[1]}`).join(' · ')}`; }); return [...L, `ALL ${f} frames, hidden ${((100 * h) / f).toFixed(2)}%, half ${((100 * hh) / f).toFixed(2)}%`].join('\n'); }
