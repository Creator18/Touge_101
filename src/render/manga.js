// Manga speed lines: ink wedges radiating in from the edges of the frame toward
// the car, drawn on a 2D canvas over the 3D view. Each line is born, holds and fades in a
// moment; how many are born, how long and bold they are, how close they reach in toward
// the car and how fast they flicker all follow the speed. A gentle cruise gives a few
// faint, slow lines at the edges; flat out the frame fills with thick, quick strokes
// closing in round the car.
//
//   const speed = createSpeedLines();      // adds its canvas over the 3D view, under the HUD
//   speed.update(dt, kmh, fx, fy, clear)
//     fx, fy, clear: focus point and the radius kept clear (px)
//   speed.update(dt, kmh, fx, fy, clear, { level: angle })   level streaks along the car's path instead (a side view), clear of the car

import { frame } from '../ui/frame.js';

const smooth = (t) => t * t * (3 - 2 * t);

export function createSpeedLines() {
  const canvas = document.createElement('canvas');
  canvas.className = 'speedlines';
  Object.assign(canvas.style, { position: 'fixed', left: '0', top: '0', width: '100%', height: '100%', pointerEvents: 'none' });
  document.body.prepend(canvas); // first in the page: under the HUD panels, over the 3D view
  const g = canvas.getContext('2d');
  let w = 0, h = 0;
  function resize() {
    const dpr = Math.min(devicePixelRatio, 2);
    w = frame.w;
    h = frame.h;
    canvas.width = Math.round(w * dpr);
    canvas.height = Math.round(h * dpr);
    g.setTransform(dpr, 0, 0, dpr, 0, 0);
  }
  resize();
  addEventListener('resize', resize);

  const lines = [];
  let spawn = 0, drawn = true;
  function born(k) {
    return {
      a: Math.random() * Math.PI * 2,
      // Where the wedge's point stops, in units of the clear radius: far out when slow,
      // reaching in close round the car when fast.
      reach: 1.05 + Math.random() * (1.5 - 0.7 * k),
      width: (0.8 + Math.random() * 2.6) * (0.55 + 2.2 * k),
      life: (0.55 - 0.42 * k) * (0.6 + Math.random() * 0.8),
      ink: (0.35 + 0.65 * Math.random()) * (0.18 + 0.72 * k),
      white: Math.random() < 0.12, // a few white strokes among the ink, as in print
      age: 0,
    };
  }
  // A side view's streaks: a few long strokes along the way it goes, sharp at both ends.
  const streaks = []; let next = 0;
  function level(dt, kmh, fx, fy, clear, angle) {
    const k = smooth(Math.min(1, Math.max(0, (kmh - 40) / 120))), c = Math.cos(angle), s = Math.sin(angle), span = Math.hypot(w, h);
    lines.length = 0; next -= dt * k;
    if (k > 0.02 && next <= 0 && streaks.length < 12) { next = 0.035 + 0.05 * Math.random(); const up = Math.random() < 0.72; streaks.push({ y: (up ? -1 : 1) * (clear * 0.85 + Math.random() * h * 0.42), x: (Math.random() - 0.5) * span, l: span * (0.18 + 0.35 * Math.random()), w: 0.8 + 2.4 * Math.random() * k, life: 0.12 + 0.14 * Math.random(), age: 0, white: Math.random() < 0.3 }); }
    for (let i = streaks.length - 1; i >= 0; i--) if ((streaks[i].age += dt) > streaks[i].life) streaks.splice(i, 1);
    g.clearRect(0, 0, w, h); drawn = streaks.length > 0;
    for (const q of streaks) {
      const a = (0.25 + 0.5 * k) * Math.sin(Math.PI * Math.min(1, 0.15 + q.age / q.life)), x = q.x - q.age * span * 1.6, P = (u, v) => [fx + c * u - s * v, fy + s * u + c * v];
      if (a <= 0.02) continue;
      g.fillStyle = q.white ? `rgba(255,255,255,${a})` : `rgba(12,12,14,${a})`; g.beginPath(); g.moveTo(...P(x - q.l / 2, q.y)); g.lineTo(...P(x + q.l * 0.2, q.y - q.w)); g.lineTo(...P(x + q.l / 2, q.y)); g.lineTo(...P(x + q.l * 0.2, q.y + q.w)); g.closePath(); g.fill();
    }
  }
  function update(dt, kmh, fx, fy, clear, { level: angle = null } = {}) {
    if (angle != null) return level(dt, kmh, fx, fy, clear, angle);
    const k = smooth(Math.min(1, Math.max(0, (kmh - 25) / 190)));
    if (kmh > 25) spawn += dt * (14 + 520 * k * k);
    for (; spawn >= 1; spawn--) lines.push(born(k));
    for (let i = lines.length - 1; i >= 0; i--) if ((lines[i].age += dt) > lines[i].life) lines.splice(i, 1);
    if (!lines.length) { if (drawn) { g.clearRect(0, 0, w, h); drawn = false; } return; }
    g.clearRect(0, 0, w, h);
    drawn = true;
    const R = Math.hypot(Math.max(fx, w - fx), Math.max(fy, h - fy)) + 20;
    for (const l of lines) {
      const t = l.age / l.life;
      const alpha = l.ink * Math.sin(Math.PI * Math.min(1, t * 1.4)); // quick in, slower out
      if (alpha <= 0.01) continue;
      const cx = Math.cos(l.a), cy = Math.sin(l.a);
      const r0 = clear * l.reach;
      if (r0 >= R) continue;
      // A long thin wedge: sharp at its point near the car, widest off the frame's edge.
      const half = (l.width * R) / (R - r0 + 1) / 2 + l.width / 2;
      g.fillStyle = l.white ? `rgba(255,255,255,${alpha})` : `rgba(12,12,14,${alpha})`;
      g.beginPath();
      g.moveTo(fx + cx * r0, fy + cy * r0);
      g.lineTo(fx + cx * R - cy * half, fy + cy * R + cx * half);
      g.lineTo(fx + cx * R + cy * half, fy + cy * R - cx * half);
      g.closePath();
      g.fill();
    }
  }
  return { update, canvas };
}
