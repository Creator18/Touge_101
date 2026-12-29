// Short-range minimap, the mock-up's manga panel in the top-left corner: a slanted panel
// inked all round with a paper gutter outside, an even dot screentone inside, dashed range
// rings every 100 m, and the road inked as a black casing with paper inside and a dashed
// centre line, from a little behind the car to ~330 m ahead, turned so "up" is where the
// camera looks. Hairpins fill grey, tunnels solid ink. The car is an ink arrowhead. A
// caption under the panel calls the next corner: which way (an arrow that bends as the corner
// does), how tight, how far; inked solid when it's four seconds off.
//
//   const map = createMinimap(document.getElementById('minimap'));
//   map.update(course, carPosition, camera);   // every frame while driving

import * as THREE from 'three';

const AHEAD = 330, BEHIND = 40, STEP = 4;   // m
const W = 290, H = 236;                     // css px (the canvas; the panel inside it)
// The panel: inset from the screen's corner, its right side cut on a slant.
const PANEL = [[16, 16], [266, 16], [238, 206], [16, 206]];
const CX = 104, CY = 172;                   // the car on the panel
const PX = (CY - 14) / AHEAD;               // px per m: the far end just fits
const DS = 2;                               // the world's metres per centre-line sample
const INK = '#111111', PAPER = '#f7f4ec', RED = '#9b978e'; // ink, paper and a mid screentone grey (hairpins)

// Bend radius → the word (hairpins fill grey).
const GRADES = [
  { r: 55, word: 'HAIRPIN', red: true, turn: 'M29 38V15A8.5 8.5 0 0 0 12 15V24', head: 'M2 22H22L12 37Z' },
  { r: 95, word: 'TIGHT', turn: 'M29 38V15H17', head: 'M19 5V25L3 15Z' },
  { r: 170, word: 'MEDIUM', turn: 'M27 38V25L16 13', head: 'M6 21 23 6 5 3Z' },
  { r: Infinity, word: 'EASY', turn: 'M27 38V25L16 13', head: 'M6 21 23 6 5 3Z' },
];
const CALL_S = 4, CALL_M = 60;               // the call is inked solid this many seconds off (and at least this far)
const turnPic = (g, left) => `<svg class="mm-turn" viewBox="0 0 40 40"${left ? '' : ' style="transform:scaleX(-1)"'}><path d="${g.turn}"/><path class="h" d="${g.head}"/></svg>`;
const grade = (radius) => GRADES.find((g) => radius < g.r);

export function createMinimap(root) {
  const canvas = document.createElement('canvas');
  const dpr = Math.min(4, (window.devicePixelRatio || 1) * 2); // (sharp when the UI zooms up on a big screen)
  canvas.width = W * dpr; canvas.height = H * dpr;
  canvas.style.width = `${W}px`; canvas.style.height = `${H}px`;
  root.appendChild(canvas);
  const callout = document.createElement('div');
  callout.className = 'mm-call';
  root.appendChild(callout);
  const ctx = canvas.getContext('2d');

  // The paper and its screentone, drawn once.
  const paper = document.createElement('canvas');
  paper.width = canvas.width; paper.height = canvas.height;
  {
    const p = paper.getContext('2d');
    p.scale(dpr, dpr);
    p.fillStyle = PAPER;
    p.fillRect(0, 0, W, H);
    // An even dot screentone (half strength, as in the mock-up).
    p.fillStyle = 'rgba(17,17,17,.5)';
    for (let y = 3; y < H; y += 6) for (let x = 3; x < W; x += 6) { p.beginPath(); p.arc(x, y, 1.1, 0, Math.PI * 2); p.fill(); }
  }

  const pts = [];
  const dir = { x: 0, z: 1 };
  let lastCall = '', next = 0;

  return {
    // speed: m/s; night: the paper dims (display.js)
    update(course, car, camera, speed = 0, night = false) {
      if (!course?.at || !course.metresAt) return;
      const now = performance.now(); if (now < next) return; next = Math.max(next + 33, now); // (30 times a second is enough)
      const m0 = course.metresAt(car.x, car.z);
      // Heading up: the camera's look, flattened (steadier than the car's own yaw in a slide).
      camera.getWorldDirection(tmp);
      const l = Math.hypot(tmp.x, tmp.z) || 1;
      dir.x = tmp.x / l; dir.z = tmp.z / l;
      // Screen right, seen from behind the car (the world's +x is on the left).
      const rx = -dir.z, rz = dir.x;
      const cx = CX, cy = CY;
      const toMap = (x, z) => {
        const dx = x - car.x, dz = z - car.z;
        return [cx + (dx * rx + dz * rz) * PX, cy - (dx * dir.x + dz * dir.z) * PX];
      };
      // Sample the centre line; curvature from the change of heading between samples.
      pts.length = 0;
      for (let d = -BEHIND; d <= AHEAD; d += STEP) {
        const p = course.at(m0 + d, 0);
        pts.push({ d, x: p.x, z: p.z, h: p.heading, k: 0, ks: 0, tun: inTunnel(course, m0 + d) });
      }
      for (let i = 1; i < pts.length - 1; i++) {
        const dh = Math.atan2(Math.sin(pts[i + 1].h - pts[i - 1].h), Math.cos(pts[i + 1].h - pts[i - 1].h));
        pts[i].k = dh / (2 * STEP);
      }
      // Smooth the curvature a little so one odd sample doesn't flash a grade.
      for (let pass = 0; pass < 2; pass++) {
        for (let i = 1; i < pts.length - 1; i++) pts[i].ks = (pts[i - 1].k + 2 * pts[i].k + pts[i + 1].k) / 4;
        for (let i = 1; i < pts.length - 1; i++) pts[i].k = pts[i].ks;
      }
      const radius = (p) => 1 / Math.max(1e-4, Math.abs(p.k));
      const mp = pts.map((p) => toMap(p.x, p.z));

      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, W, H);
      // The panel: paper inside the skewed frame.
      ctx.save();
      panelPath(ctx);
      ctx.clip();
      ctx.drawImage(paper, 0, 0, W, H);
      // Dashed range rings every 100 m, with hand-lettered distances.
      ctx.strokeStyle = 'rgba(17,17,17,.6)';
      ctx.lineWidth = 1;
      ctx.setLineDash([3, 5]);
      ctx.font = "900 18px 'Zen Kaku Gothic New', sans-serif";
      ctx.fillStyle = INK;
      for (const r of [100, 200, 300]) {
        ctx.beginPath(); ctx.arc(cx, cy, r * PX, 0, Math.PI * 2); ctx.stroke();
        if (r === 200) continue; // (two figures are enough)
        const tx = cx + r * PX * Math.cos(-0.3 * Math.PI) + 5, ty = cy + r * PX * Math.sin(-0.3 * Math.PI) + 6;
        ctx.setLineDash([]); ctx.strokeStyle = PAPER; ctx.lineWidth = 5; ctx.lineJoin = 'round'; ctx.strokeText(`${r} m`, tx, ty); ctx.fillText(`${r} m`, tx, ty);
        ctx.setLineDash([3, 5]); ctx.strokeStyle = 'rgba(17,17,17,.6)'; ctx.lineWidth = 1;
      }
      ctx.setLineDash([]);
      // The road: a heavy ink casing, paper inside it (tunnels solid ink, behind the car
      // greyed), then the centre line.
      ctx.lineCap = 'round'; ctx.lineJoin = 'round';
      const stroke = (w, style, from, to, alpha = 1) => {
        ctx.strokeStyle = style; ctx.lineWidth = w; ctx.globalAlpha = alpha;
        ctx.beginPath();
        for (let i = from; i <= to; i++) (i === from ? ctx.moveTo : ctx.lineTo).call(ctx, ...mp[i]);
        ctx.stroke(); ctx.globalAlpha = 1;
      };
      const iNow = pts.findIndex((p) => p.d >= 0);
      stroke(16, INK, 0, mp.length - 1);
      // (each stretch of one style is one line: fewer strokes)
      const runs = (w, styleOf) => { for (let i = iNow + 1, j; i < mp.length; i = j) { const s = styleOf(pts[i]); for (j = i + 1; j < mp.length && styleOf(pts[j]) === s;) j++; if (s) stroke(w, s, i - 1, j - 1); } };
      runs(20, (p) => (p.tun || grade(radius(p)).red ? INK : null)); // hairpins and tunnels get a heavier casing
      stroke(9, PAPER, 0, iNow, 0.45);
      runs(9, (p) => (p.tun ? INK : grade(radius(p)).red ? RED : PAPER));
      // The dashed centre line.
      ctx.strokeStyle = INK; ctx.lineWidth = 1.5; ctx.lineCap = 'butt'; ctx.setLineDash([6, 6]);
      ctx.beginPath();
      for (let i = 0; i < mp.length; i++) (i ? ctx.lineTo : ctx.moveTo).call(ctx, ...mp[i]);
      ctx.stroke(); ctx.setLineDash([]);
      // The car: an ink arrowhead edged in paper.
      ctx.beginPath(); ctx.moveTo(cx, cy - 12); ctx.lineTo(cx + 8, cy + 6); ctx.lineTo(cx, cy + 1); ctx.lineTo(cx - 8, cy + 6); ctx.closePath();
      ctx.fillStyle = INK; ctx.strokeStyle = PAPER; ctx.lineWidth = 2; ctx.lineJoin = 'miter'; ctx.fill(); ctx.stroke();
      ctx.restore();
      // The frame: a paper gutter outside, a heavy ink rule on the edge.
      ctx.lineJoin = 'miter';
      panelPath(ctx); ctx.strokeStyle = PAPER; ctx.lineWidth = 12; ctx.stroke();
      panelPath(ctx); ctx.strokeStyle = INK; ctx.lineWidth = 3.5; ctx.stroke();

      if (night) { ctx.globalCompositeOperation = 'source-atop'; ctx.fillStyle = 'rgba(17,17,17,.14)'; ctx.fillRect(0, 0, W, H); ctx.globalCompositeOperation = 'source-over'; }

      // The caption: the next corner worth braking for — not the one the car is in.
      let call = '', cls = 'mm-call';
      const bendy = (p) => radius(p) < GRADES[2].r;
      let i0 = iNow;
      while (i0 < pts.length && bendy(pts[i0])) i0++;
      for (let i = i0; i < pts.length; i++) {
        if (!bendy(pts[i])) continue;
        let kMax = 0, sign = 0;
        for (let j = i; j < pts.length && radius(pts[j]) < GRADES[2].r * 1.3; j++) {
          if (Math.abs(pts[j].k) > kMax) { kMax = Math.abs(pts[j].k); sign = Math.sign(pts[j].k); }
        }
        const g = grade(1 / kMax);
        const left = sign > 0; // the world's heading grows turning toward +x: the driver's left
        call = `${turnPic(g, left)}<b>${g.word}</b><b>${Math.round(pts[i].d / 10) * 10} m</b>`;
        if (pts[i].d < Math.max(CALL_M, speed * CALL_S)) cls += ' now';
        break;
      }
      if (!call) { call = '<b>CLEAR AHEAD</b>'; cls += ' clear'; }
      if (callout.className !== cls) callout.className = cls;
      if (call !== lastCall) { callout.innerHTML = call; lastCall = call; }
    },
  };
}

const tmp = new THREE.Vector3();
const inTunnel = (course, m) => !!course.inTunnel?.(m);
// The panel's outline.
function panelPath(ctx) {
  ctx.beginPath();
  PANEL.forEach((p, i) => (i ? ctx.lineTo(...p) : ctx.moveTo(...p)));
  ctx.closePath();
}
