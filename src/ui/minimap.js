// Short-range minimap, the mock-up's manga panel in the top-left corner: a slanted panel
// inked all round with a paper gutter outside, an even dot screentone inside, dashed range
// rings every 100 m, and the road inked as a black casing with paper inside and a dashed
// centre line, all of it within ~330 m of the car either way along the road (whichever way it is driven: item 162), turned so
// "up" is where the camera looks; the road behind the car is greyed. Hairpins fill grey, tunnels solid ink. The car is an ink arrowhead. A
// caption under the panel calls the next corner: which way (an arrow that bends as the corner
// does), how tight, how far; inked solid when it's four seconds off.
//
//   const map = createMinimap(document.getElementById('minimap'));
//   map.update(course, carPosition, camera);   // every frame while driving

import * as THREE from 'three';

const AHEAD = 330, STEP = 4;   // m
const W = 290, H = 236;                     // css px (the canvas; the panel inside it)
// The panel: inset from the screen's corner, its right side cut on a slant.
const PANEL = [[16, 16], [266, 16], [238, 206], [16, 206]];
const CX = 104, CY = 172;                   // the car on the panel
const TAKEN = 60, APART = 16, own = [0, 0], off = [0, 0]; // m each arm of a fork is moved out on the map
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
const FORK_PIC = '<svg class="mm-turn" viewBox="0 0 40 40"><path d="M20 39V26L9 13M20 26L31 13"/><path class="h" d="M3 18 14 9 2 4ZM37 18 26 9 38 4Z"/></svg>'; // (a fork: item 162)
const CROSS_PIC = '<svg class="mm-turn" viewBox="0 0 40 40"><path d="M20 39V12M9 22H31"/><path class="h" d="M20 1 27 13H13ZM1 22 12 15V29ZM39 22 28 15V29Z"/></svg>'; // (a crossroads: item 170)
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
  let way = 1, turn = 1, px = 0, pz = 0, pt = 0; // (which way along the road the car is going, and that eased; where it was)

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
      // Which way it is going: as it moves, or standing still as the camera looks; kept while it is across the road.
      { const h = course.at(m0, 0).heading, hx = Math.sin(h), hz = Math.cos(h), dt = Math.max(0.001, (now - pt) / 1000), vx = (car.x - px) / dt, vz = (car.z - pz) / dt, v = Math.hypot(vx, vz);
        const c = v > 2 && v < 150 ? (vx * hx + vz * hz) / v : dir.x * hx + dir.z * hz; if (Math.abs(c) > 0.35) way = Math.sign(c);
        turn = v > 150 || dt > 1 ? way : turn + (way - turn) * Math.min(1, dt / 0.25); px = car.x; pz = car.z; pt = now; }
      // At a fork the two arms lie closer than the map's lines are wide: they are drawn further apart than they are (as on any road map), and the car stays on its own.
      const forks = (course.forks ?? []).filter((f) => f.end > m0 - AHEAD - 90 && f.m < m0 + AHEAD);
      const apart = (m, w, h, out) => { let o = 0; for (const f of forks) if (m > f.m - (f.x ? 90 : 0) && m < f.end + 90) { const t = (a, b) => { const v = Math.min(1, Math.max(0, (m - a) / (b - a))); return v * v * (3 - 2 * v); }, back = f.x && m < f.X, took = back ? f.tookB : f.took, a = w ?? took;
          o = (a ? 1 : -1) * APART * (back ? t(f.X - 14, f.mouthB) : t(f.x ? f.X + 14 : f.m, f.mouth)) * (a !== took ? 1 : 1 - (back ? t(f.midB, f.endB - 90) : t(f.mid, f.end + 90))); } out[0] = Math.cos(h) * o; out[1] = -Math.sin(h) * o; return out; };
      { const on = forks.length ? course.onArm?.(car.x, car.z) : null; apart(m0, on?.arm, course.at(m0, 0).heading, own); }
      // Sample the centre line; curvature from the change of heading between samples.
      pts.length = 0;
      // (what lies past a fork isn't drawn until one of its arms has been taken, or it would be seen to change: then it unrolls)
      let known = Infinity, since = -Infinity; if (!course.forksShut) for (const f of forks) if (f.x && m0 > f.endB) since = Math.max(since, f.endB - Math.max(0, f.mouthB - TAKEN - m0) * 5); // (the same behind a crossroads)
      if (!course.forksShut) for (const f of forks) if (m0 < f.end) known = Math.min(known, f.end + Math.max(0, m0 - f.mouth - TAKEN) * 5);
      for (let d = Math.max(-AHEAD, Math.ceil((since - m0) / STEP) * STEP); d <= AHEAD && m0 + d <= known; d += STEP) {
        const p = course.at(m0 + d, 0); apart(m0 + d, undefined, p.heading, off);
        pts.push({ d, x: p.x + off[0] - own[0], z: p.z + off[1] - own[1], h: p.heading, k: 0, ks: 0, tun: inTunnel(course, m0 + d) });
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
      // A fork: the arm the road doesn't take, as far as it is known (it turns into the road once driven into: item 161). Under the road, its mouth opened after.
      const others = forks.flatMap((f) => (f.x ? [{ ...f, m: f.X, w: 1 - f.took, d: 1 }, { ...f, m: f.X, end: f.endB, mouth: f.mouthB, w: 1 - f.tookB, d: -1 }] : [{ ...f, w: 1 - f.took, d: 1 }])).map((f) => {
        const L = []; for (let m = f.m; (f.end - m) * f.d >= 0; m += STEP * f.d) { if (Math.abs(m - m0) > AHEAD) continue; const p = course.armAt(m, 0, f.w); apart(m + f.d * 0.01, f.w, p.heading, off); L.push([m, ...toMap(p.x + off[0] - own[0], p.z + off[1] - own[1])]); }
        const line = (w, style, from = f.m, to = f.d * Infinity) => { ctx.strokeStyle = style; ctx.lineWidth = w; ctx.beginPath(); let on = 0; for (const [m, x, y] of L) if ((m - from) * f.d >= 0 && (to - m) * f.d >= 0) (on++ ? ctx.lineTo : ctx.moveTo).call(ctx, x, y); if (on > 1) ctx.stroke(); };
        line(16, INK); line(20, INK, f.mouth); return [f, line];
      });
      stroke(16, INK, 0, mp.length - 1);
      // (each stretch of one style is one line: fewer strokes)
      const runs = (w, styleOf, from = 1, to = mp.length - 1, alpha = 1) => { for (let i = from, j; i <= to; i = j) { const s = styleOf(pts[i]); for (j = i + 1; j <= to && styleOf(pts[j]) === s;) j++; if (s) stroke(w, s, i - 1, j - 1, alpha); } };
      runs(20, (p) => (p.tun || grade(radius(p)).red ? INK : null)); // hairpins and tunnels get a heavier casing
      const fill = (p) => (p.tun ? INK : grade(radius(p)).red ? RED : PAPER), ahead = 0.725 + 0.275 * turn;
      const halves = [[1, iNow, 1.45 - ahead], [iNow + 1, mp.length - 1, ahead]]; if (turn < 0) halves.reverse(); // (behind the car: greyed; the way ahead over it)
      for (const [a, b, k] of halves) runs(9, fill, a, b, k);
      for (const [f, line] of others) { ctx.lineCap = 'butt'; line(9, PAPER, f.m, f.mouth); ctx.lineCap = 'round'; }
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
      while (pts[i0] && bendy(pts[i0])) i0 += way;
      // (a fork comes first if it's nearer than the corner: its own two bends are the fork)
      const fork = forks.filter((f) => (f.x ? (f.X - m0) * way > -10 : way > 0 && f.m > m0 - 10 && f.took >= 0)).sort((a, b) => Math.abs((a.X ?? a.nose) - m0) - Math.abs((b.X ?? b.nose) - m0))[0] ?? null, dFork = fork ? Math.max(0, fork.x ? (fork.X - m0) * way - 10 : fork.nose - m0) : Infinity;
      for (let i = i0; pts[i]; i += way) {
        if (Math.abs(pts[i].d) >= dFork - 60) break;
        if (!bendy(pts[i])) continue;
        let kMax = 0, sign = 0;
        for (let j = i; pts[j] && radius(pts[j]) < GRADES[2].r * 1.3; j += way) {
          if (Math.abs(pts[j].k) > kMax) { kMax = Math.abs(pts[j].k); sign = Math.sign(pts[j].k); }
        }
        const g = grade(1 / kMax);
        const left = sign * way > 0; // the world's heading grows turning toward +x: the driver's left (driven the other way: the right)
        call = `${turnPic(g, left)}<b>${g.word}</b><b>${Math.round(Math.abs(pts[i].d) / 10) * 10} m</b>`;
        if (Math.abs(pts[i].d) < Math.max(CALL_M, speed * CALL_S)) cls += ' now';
        break;
      }
      if (!call && fork) { call = `${fork.x ? CROSS_PIC : FORK_PIC}<b>${fork.x ? 'CROSSROADS' : 'FORK'}</b><b>${Math.round(dFork / 10) * 10} m</b>`; if (dFork < Math.max(CALL_M, speed * CALL_S)) cls += ' now'; }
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
