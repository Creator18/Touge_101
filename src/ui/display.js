// How much of the driving display is shown, how large, and how much it moves
// (pause > SETTINGS > DISPLAY). Kept in localStorage; the page's look follows classes on <html>:
//
//   level   'clean' speed, gear, revs, the next corner, shouts · 'driver' + map, score, clock
//           · 'full' + pedals, tyres, gearbox / weight, steering
//   size    1, 1.25, 1.5: the whole driving display and the pause menu
//   night   the paper dims once the headlights are on
//   calm    no shaking or slamming in, short fades (also when the system asks for less motion)

const KEY = 'touge101-display';
export const LEVELS = ['clean', 'driver', 'full'], SIZES = [1, 1.25, 1.5];
export const DISPLAY = { level: 'full', size: 1, night: true, calm: false };
try { Object.assign(DISPLAY, JSON.parse(localStorage.getItem(KEY) || '{}')); } catch {}
if (!LEVELS.includes(DISPLAY.level)) DISPLAY.level = 'full';
if (!SIZES.includes(DISPLAY.size)) DISPLAY.size = 1;

const less = matchMedia('(prefers-reduced-motion: reduce)');
export function applyDisplay() {
  const c = document.documentElement.classList;
  for (const l of LEVELS) c.toggle(`hud-${l}`, l === DISPLAY.level);
  c.toggle('calm', DISPLAY.calm || less.matches);
}
less.addEventListener?.('change', applyDisplay);
applyDisplay();

export function setDisplay(k, v) {
  DISPLAY[k] = v;
  localStorage.setItem(KEY, JSON.stringify(DISPLAY));
  applyDisplay();
}

// The paper dims with the headlights (0 day .. 1 night), over a couple of seconds (manga.css).
let dim = false;
export function nightPaper(lamps) {
  const on = DISPLAY.night && lamps > (dim ? 0.45 : 0.6);
  if (on !== dim) document.documentElement.classList.toggle('hud-night', (dim = on));
  return dim;
}
