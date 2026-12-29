// Several look.js shots on one page (build-zone): (await import('…/sheet.js')).default() after fresh.js; then
//   S0(cols, rows); S(eye, target, fov) …;   and take one screenshot. document.getElementById('sheet').remove() when done.
export default function sheet() {
  document.getElementById('sheet')?.remove();
  const c = document.createElement('canvas'); c.id = 'sheet'; c.width = 1280; c.height = 720; c.style = 'position:fixed;inset:0;width:1280px;height:720px;z-index:99999';
  document.body.append(c);
  const x = c.getContext('2d'); let n = 0, C = 2, R = 2;
  window.S0 = (cols = 2, rows = 2) => { n = 0; C = cols; R = rows; x.fillRect(0, 0, 1280, 720); };
  window.S = (eye, to, fov) => { O.L.shot(eye, to, fov); x.drawImage(__dev.renderer.domElement, (n % C) * 1280 / C, Math.floor(n / C) * 720 / R, 1280 / C, 720 / R); return ++n; };
}
