// The logo on the first load (index.html #loading), drawn in the way the car is at the start
// (render/lens.js's sketch): on the same paper, pencil streaks grow out from the middle
// where the logo has an edge, hatching in its darker parts, then the colour washes in
// behind in soft blots with the pencil showing through till the end. Red pencil on the red,
// graphite on the rest. The logo itself is design/logo's (the FREE ROAM badge's look).
//
// The drawing runs in splash-worker.js (splash-gl.js) where the browser can, here if not.
// Runs on its own as soon as the page has the canvas; index.html decides when the paper
// fades away: once root.dataset.drawn is set (drawn, and held a moment), or straight away
// if it can't draw. It stops drawing once #loading is gone.

import { runSketch } from './splash-gl.js';

const INK = '#111111', PAPER = '#f7f4ec', SHEET = '#f3eee2'; // (SHEET: lens.js's paper)

const root = document.getElementById('loading');
const canvas = root?.querySelector('canvas.splash');
if (canvas) start().catch(() => { root.dataset.drawn = 1; });

// The logo, flat, on the paper (logo units: 244 x 120; the badge's sizes, a little bigger).
function drawLogo(k) {
  const c = document.createElement('canvas');
  c.width = 244 * k; c.height = 120 * k;
  const g = c.getContext('2d');
  g.fillStyle = SHEET; g.fillRect(0, 0, c.width, c.height);
  g.scale(k, k); g.translate(-6, 0);
  g.translate(128, 60); g.rotate(-4 * Math.PI / 180); g.translate(-128, -60);
  const poly = (pts, fill) => { g.beginPath(); pts.forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y))); g.closePath(); g.fillStyle = fill; g.fill(); };
  const anton = (size) => `${size}px Anton, Impact, 'Arial Black', sans-serif`;
  poly([[24, 22], [230, 16], [218, 76], [31, 72]], INK); // ink on paper, as the menus
  g.lineJoin = 'round';
  g.font = anton(50); g.lineWidth = 3; g.strokeStyle = INK;
  g.fillStyle = INK; g.strokeText('TOUGE', 44, 71); g.fillText('TOUGE', 44, 71);       // (the hard shadow)
  g.strokeText('TOUGE', 40, 67); g.fillStyle = PAPER; g.fillText('TOUGE', 40, 67);
  g.font = anton(32); g.fillStyle = PAPER; g.fillText('101', 162, 67);
  poly([[64, 82], [212, 82], [207, 103], [59, 103]], INK);
  g.font = "900 12px 'Noto Sans JP', 'Yu Gothic', sans-serif"; g.fillStyle = PAPER; g.fillText('峠', 73, 98);
  g.font = anton(14.5); g.letterSpacing = '1.2px'; g.fillStyle = PAPER; g.fillText('MOUNTAIN PASS', 92, 98.5);
  return c;
}

async function start() {
  // (the fonts first, or the logo is drawn in the fallbacks; not for long)
  await Promise.race([
    Promise.all([document.fonts.load('50px Anton'), document.fonts.load("900 12px 'Noto Sans JP'", '峠')]),
    new Promise((r) => setTimeout(r, 1500)),
  ]).catch(() => {});
  const logo = drawLogo(6);
  const drawn = () => { root.dataset.drawn = 1; };
  const view = () => {
    const dpr = Math.min(devicePixelRatio, 1.5);
    return { w: Math.round(innerWidth * dpr), h: Math.round(innerHeight * dpr), cssW: innerWidth, cssH: innerHeight, dpr };
  };
  if (!canvas.transferControlToOffscreen) {
    if (!runSketch(canvas, logo, view, drawn, requestAnimationFrame, () => root.isConnected)) drawn();
    return;
  }
  const off = canvas.transferControlToOffscreen(), bmp = await createImageBitmap(logo);
  const worker = new Worker(new URL('./splash-worker.js', import.meta.url), { type: 'module' });
  worker.onmessage = drawn;
  worker.onerror = drawn;
  worker.postMessage({ view: view(), canvas: off, logo: bmp }, [off, bmp]);
  const resize = () => worker.postMessage({ view: view() });
  addEventListener('resize', resize);
  // done with it once the page has thrown the paper away
  const watch = setInterval(() => {
    if (root.isConnected) return;
    worker.terminate(); clearInterval(watch); removeEventListener('resize', resize);
  }, 500);
}
