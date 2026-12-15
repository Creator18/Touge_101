// Draws the first load's logo (splash.js) on an OffscreenCanvas, off the page's thread, so
// the sketch-in stays smooth while the page is busy loading the cars and building the road.
import { runSketch } from './splash-gl.js';

let view = null;
onmessage = ({ data }) => {
  if (data.view) view = data.view;
  if (data.canvas && !runSketch(data.canvas, data.logo, () => view, () => postMessage('drawn'), (f) => requestAnimationFrame(f))) postMessage('drawn');
};
