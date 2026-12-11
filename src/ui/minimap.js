// Short-range minimap, drawn as a manga panel cut into the top-left corner of the screen:
// it bleeds off the top and left edges and ends in two hard slanted cuts (no box), inked
// along those cuts with a white gutter outside, as panels on a manga page. Cream paper
// with a halftone screentone inside; the road
// inked black-and-white from a little behind the car to ~330 m ahead, turned so "up" is
// where the camera looks. How tight each stretch bends is drawn the manga way: hatch
// marks across the road, denser the tighter, and the one spot colour (red) for hairpins.
// Tunnels are solid black. Dashed range arcs every 100 m and ticks along the road give
// distances; a caption box hanging off the panel calls the next corner: which way, how
// tight, how far — enough to set up the braking.
//
//   const map = createMinimap(document.getElementById('minimap'));
//   map.update(course, carPosition, camera);   // every frame while driving

import * as THREE from 'three';

const AHEAD = 330, BEHIND = 40, STEP = 4;   // m
const W = 290, H = 236;                     // css px (the canvas; the panel inside it)
// The panel: the screen's corner, along the top, a slanted cut down to the left, a
// second slanted cut back to the left edge. Only the two cuts are inked.
const PANEL = [[0, 0], [276, 0], [214, 204], [0, 226]];
const CX = 104, CY = 172;                   // the car on the panel
const PX = (CY - 14) / AHEAD;               // px per m: the far end just fits
const DS = 2;                               // the world's metres per centre-line sample
const INK = '#0d0b0b', PAPER = '#fbf7f0', RED = '#e0141f'; // the car select's red, black and white

// Bend radius → how hard: hatch spacing (px between marks, 0 = none) and the word.
const GRADES = [
  { r: 55, hatch: 3, word: 'HAIRPIN', red: true },
  { r: 95, hatch: 4.5, word: 'TIGHT' },
  { r: 170, hatch: 8, word: 'MEDIUM' },
  { r: Infinity, hatch: 0, word: 'EASY' },
];
const grade = (radius) => GRADES.find((g) => radius < g.r);

export function createMinimap(root) {
  const canvas = document.createElement('canvas');
  const dpr = Math.min(2, window.devicePixelRatio || 1);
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
    p.fillStyle = INK;
    p.fillRect(0, 0, W, H);
    // Red halftone, the dots swelling toward the top (the panel's "sky").
    p.fillStyle = 'rgba(224,20,31,.55)';
    for (let y = 0; y < H; y += 5) for (let x = (y / 5) % 2 ? 2.5 : 0; x < W; x += 5) {
      const r = 0.3 + 1.25 * Math.max(0, 1 - y / (H * 0.8)) ** 1.5;
      p.beginPath(); p.arc(x, y, r, 0, Math.PI * 2); p.fill();
    }
    // A few speed-line strokes fanning out of the top edge.
    p.strokeStyle = 'rgba(251,247,240,.13)';
    p.lineWidth = 1;
    for (let k = 0; k < 14; k++) {
      const x = 10 + k * 13 + (k % 3) * 3;
      p.beginPath(); p.moveTo(x, 0); p.lineTo(W / 2 + (x - W / 2) * 0.55, 26 + (k % 4) * 6); p.stroke();
    }
  }

  const pts = [];
  const dir = { x: 0, z: 1 };
  let lastCall = '';

  return {
    update(course, car, camera) {
      if (!course?.at || !course.metresAt) return;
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
      // Dashed range arcs every 100 m, with hand-lettered distances.
      ctx.strokeStyle = 'rgba(251,247,240,.35)';
      ctx.lineWidth = 0.9;
      ctx.setLineDash([3, 3]);
      ctx.font = "10px Anton, Impact, 'Arial Black', sans-serif";
      ctx.fillStyle = 'rgba(251,247,240,.7)';
      for (const r of [100, 200, 300]) {
        ctx.beginPath(); ctx.arc(cx, cy, r * PX, Math.PI * 1.08, Math.PI * 1.92); ctx.stroke();
        ctx.fillText(`${r}`, cx + r * PX * Math.cos(-0.3 * Math.PI) + 3, cy + r * PX * Math.sin(-0.3 * Math.PI));
      }
      ctx.setLineDash([]);
      // The road: a heavy ink casing, paper inside it (tunnels solid ink, behind the car
      // greyed), then hatching across the bends.
      ctx.lineCap = 'round'; ctx.lineJoin = 'round';
      const stroke = (w, style, from, to, alpha = 1) => {
        ctx.strokeStyle = style; ctx.lineWidth = w; ctx.globalAlpha = alpha;
        ctx.beginPath();
        for (let i = from; i <= to; i++) (i === from ? ctx.moveTo : ctx.lineTo).call(ctx, ...mp[i]);
        ctx.stroke(); ctx.globalAlpha = 1;
      };
      const iNow = pts.findIndex((p) => p.d >= 0);
      stroke(13, RED, 0, mp.length - 1);
      for (let i = iNow + 1; i < mp.length; i++) { // hairpins and tunnels get a white edge
        const p = pts[i];
        if (!(p.tun || grade(radius(p)).red)) continue;
        ctx.strokeStyle = PAPER; ctx.lineWidth = 13;
        ctx.beginPath(); ctx.moveTo(...mp[i - 1]); ctx.lineTo(...mp[i]); ctx.stroke();
      }
      stroke(7, PAPER, 0, iNow, 0.45);
      for (let i = iNow + 1; i < mp.length; i++) {
        const p = pts[i];
        const g = grade(radius(p));
        ctx.strokeStyle = p.tun ? INK : g.red ? RED : PAPER;
        ctx.lineWidth = 7;
        ctx.beginPath(); ctx.moveTo(...mp[i - 1]); ctx.lineTo(...mp[i]); ctx.stroke();
      }
      // Hatching: short ink strokes across the road, spaced by how tight the bend is.
      ctx.strokeStyle = INK;
      ctx.lineWidth = 1.1;
      let run = 0;
      for (let i = Math.max(1, iNow); i < mp.length; i++) {
        const [x0, y0] = mp[i - 1], [x1, y1] = mp[i];
        const seg = Math.hypot(x1 - x0, y1 - y0);
        const g = grade(radius(pts[i]));
        if (!g.hatch || pts[i].tun) { run = 0; continue; }
        const nx = -(y1 - y0) / (seg || 1), ny = (x1 - x0) / (seg || 1);
        for (run += seg; run >= g.hatch; run -= g.hatch) {
          const t = 1 - (run - g.hatch) / (seg || 1), x = x0 + (x1 - x0) * t, y = y0 + (y1 - y0) * t;
          ctx.beginPath(); ctx.moveTo(x - nx * 3.2 + ny, y - ny * 3.2 - nx); ctx.lineTo(x + nx * 3.2 - ny, y + ny * 3.2 + nx); ctx.stroke();
        }
      }
      // Ticks across the road every 100 m.
      ctx.strokeStyle = PAPER;
      ctx.lineWidth = 2;
      for (let i = iNow; i < pts.length - 1; i++) {
        if (pts[i].d <= 0 || pts[i].d % 100 !== 0) continue;
        const [x, y] = mp[i], [x1, y1] = mp[i + 1], a = Math.atan2(y1 - y, x1 - x) + Math.PI / 2;
        ctx.beginPath(); ctx.moveTo(x - Math.cos(a) * 8, y - Math.sin(a) * 8); ctx.lineTo(x + Math.cos(a) * 8, y + Math.sin(a) * 8); ctx.stroke();
      }
      // The car: a white arrowhead, inked and with a red offset, motion streaks behind.
      const arrow = (ox, oy) => { ctx.beginPath(); ctx.moveTo(cx + ox, cy - 10 + oy); ctx.lineTo(cx + 7 + ox, cy + 7 + oy); ctx.lineTo(cx + ox, cy + 3 + oy); ctx.lineTo(cx - 7 + ox, cy + 7 + oy); ctx.closePath(); };
      ctx.fillStyle = RED; arrow(2.5, 2.5); ctx.fill();
      ctx.fillStyle = PAPER; ctx.strokeStyle = INK; ctx.lineWidth = 2; ctx.lineJoin = 'miter'; arrow(0, 0); ctx.stroke(); ctx.fill();
      ctx.strokeStyle = PAPER; ctx.lineWidth = 1.2;
      for (const sx of [-3, 0, 3]) { ctx.beginPath(); ctx.moveTo(cx + sx, cy + 9); ctx.lineTo(cx + sx * 1.3, cy + 17 + Math.abs(sx)); ctx.stroke(); }
      ctx.restore();
      // The cuts: a white gutter outside, a heavy ink rule on the edge, a fine rule inside.
      const cut = (width, style, off) => {
        ctx.strokeStyle = style; ctx.lineWidth = width; ctx.lineJoin = 'miter';
        ctx.beginPath();
        const [a, b, c, d] = PANEL;
        ctx.moveTo(b[0] + off, b[1] - 10); ctx.lineTo(c[0] + off * 0.75, c[1] + off * 0.75); ctx.lineTo(d[0] - 10, d[1] + off);
        ctx.stroke();
      };
      cut(12, RED, 6);
      cut(5, PAPER, 0);
      cut(1.2, PAPER, -6);

      // The caption: the next corner worth braking for — not the one the car is in.
      let call = '';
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
        call = `<span class="mm-arrow">${left ? '◀' : '▶'}</span><span class="${g.red ? 'mm-red' : ''}">${g.word}</span> ${left ? 'LEFT' : 'RIGHT'} <b>${Math.round(pts[i].d / 10) * 10}m</b>${g.red ? '!' : ''}`;
        break;
      }
      if (!call) call = 'CLEAR AHEAD';
      if (call !== lastCall) { callout.innerHTML = call; lastCall = call; }
    },
  };
}

const tmp = new THREE.Vector3();
function inTunnel(course, m) {
  const t = course.tunnels;
  if (!t?.length) return false;
  const i = m / DS;
  for (const r of t) if (i >= r.a && i <= r.b) return true;
  return false;
}
// The panel's outline (bleeding past the screen's edges on the top and left).
function panelPath(ctx) {
  ctx.beginPath();
  ctx.moveTo(-10, -10);
  ctx.lineTo(PANEL[1][0], -10);
  ctx.lineTo(PANEL[1][0], PANEL[1][1]);
  ctx.lineTo(...PANEL[2]);
  ctx.lineTo(...PANEL[3]);
  ctx.lineTo(-10, PANEL[3][1]);
  ctx.closePath();
}
