// The dash, bottom middle, drawn loose on the road: no panel behind it, every part has its own
// paper edge instead, so it reads on snow and on dark tarmac alike. A flat rev arc filled with ink as the revs climb,
// the redline hatched, a peak-hold tick; under it the speed and the gear on its black stamp,
// which turns inside out when it's time to shift. A wing each side (FULL display only): pedals
// and tyres as bars with a small picture each, a figure only when it's out of its range.
// Plain DOM + SVG, updated every frame, but it only writes what changed.
//
//   const hud = createHud(root);
//   hud.update(dt, { kmh, rpm, redline, rpmCap, gear, abs, tc, absOn, tcOn, throttle, brake, handbrake, grip, tyreC, tyreOff, slip });

const NS = 'http://www.w3.org/2000/svg';
const el = (tag, attrs = {}, parent) => {
  const e = document.createElementNS(NS, tag);
  for (const [k, v] of Object.entries(attrs)) e.setAttribute(k, v);
  parent?.appendChild(e);
  return e;
};
const div = (cls, parent, text) => {
  const e = document.createElement('div');
  if (cls) e.className = cls;
  if (text != null) e.textContent = text;
  parent?.appendChild(e);
  return e;
};

// The arc, in the middle part's own box (W wide): a slice of a big circle, so it stays low.
const W = 340, R = 210, HALF = 152, TOP = 17;
const CX = W / 2, CY = TOP + R;
const A0 = Math.PI / 2 + Math.asin(HALF / R), SPAN = 2 * Math.asin(HALF / R);
const PEAK_HOLD = 0.9;             // s the peak waits after a drop
const PEAK_FALL = 0.45;            // s it then takes to fall (eased in: let go, it drops)
const pointAt = (pct, r) => {
  const a = A0 - (SPAN * pct) / 100;
  return [CX + r * Math.cos(a), CY - r * Math.sin(a)];
};
const arcPath = (r, from = 0, to = 100) => {
  const [x0, y0] = pointAt(from, r), [x1, y1] = pointAt(to, r);
  return `M ${x0.toFixed(2)} ${y0.toFixed(2)} A ${r} ${r} 0 0 1 ${x1.toFixed(2)} ${y1.toFixed(2)}`;
};
const setLine = (l, pct, r0, r1) => {
  const [a, b] = pointAt(pct, r0), [c, d] = pointAt(pct, r1);
  l.setAttribute('x1', a); l.setAttribute('y1', b); l.setAttribute('x2', c); l.setAttribute('y2', d);
};

// The wings' pictures, inked, 26 x 26. The CONTROLS page names them.
export const ICONS = {
  throttle: '<path d="M9 3h8l3 17H8Z" class="k"/><path d="M10 7h7M10 11h8M9 15h9" class="w"/><path d="M4 24h18" class="l"/>',
  brake: '<path d="M4 8h18l2 11H2Z" class="k"/><path d="M8 9v9M13 9v9M18 9v9" class="w"/><path d="M13 8V2" class="l"/>',
  handbrake: '<path d="M4 20 19 4l4 4L9 22Z" class="k"/><path d="M19 9l-8 8" class="w"/><path d="M2 24h14" class="l"/>',
  grip: '<path d="M6 2h14v22H6Z" class="k"/><path d="M6 7l7 3 7-3M6 13l7 3 7-3M6 19l7 3 7-3" class="w"/>',
  temp: '<path d="M10 3h6v12a6 6 0 1 1-6 0Z" class="p"/><circle cx="13" cy="19" r="3.4" class="k"/><path d="M13 18V8" class="l"/>',
  slip: '<path d="M8 2h9l2 8v13H6V10Z" class="k" transform="rotate(28 13 13)"/><path d="M3 24 V3M3 3l-2 4M3 3l2 4" class="l"/>',
};
export const icon = (k) => `<svg class="hi" viewBox="0 0 26 26"><g class="ho">${ICONS[k]}</g>${ICONS[k]}</svg>`;

export function createHud(root) {
  root.replaceChildren();
  const wrap = div('mtach', root);
  const mid = div('m-mid', wrap);
  const svg = el('svg', { viewBox: `0 0 ${W} 138`, width: W, height: 138, class: 'tach-svg', fill: 'none' }, mid);
  const defs = el('defs', {}, svg);
  const hat = el('pattern', { id: 'm-hat', width: 6, height: 6, patternUnits: 'userSpaceOnUse', patternTransform: 'rotate(45)' }, defs);
  el('rect', { width: 3, height: 6, class: 'm-hatk' }, hat);
  for (const c of ['m-edge', 'm-arc', 'm-tube']) el('path', { d: arcPath(R), class: c }, svg); // paper edge, ink, paper inside
  const band = el('path', { class: 'm-band' }, svg);
  // The revs: one thick ink stroke drawn along the arc up to the needle.
  const fill = el('path', { d: arcPath(R), pathLength: 100, class: 'm-fill', 'stroke-dasharray': '0 100' }, svg);
  const labels = el('g', { class: 'm-label' }, svg);
  const capMark = el('line', { class: 'm-cap' }, svg);
  const peak = el('line', { class: 'm-peak' }, svg);
  const kmhEl = div('m-kmh', mid);
  const kb = document.createElement('b'); kb.textContent = '0'; kmhEl.append(kb);
  const unit = document.createElement('small'); unit.textContent = 'km/h'; kmhEl.append(unit);
  const gear = div('m-gear', mid, 'N');
  // ABS and TC: only while at work, or when switched off.
  const aids = div('m-aids', mid);
  const abs = document.createElement('span'); abs.textContent = 'ABS';
  const tc = document.createElement('span'); tc.textContent = 'TC';
  aids.append(abs, tc);
  // The wings: every bar grows outward from the middle.
  const wing = (cls) => div(`m-wing ${cls}`, wrap);
  const meter = (w, pic, unitText, kind = '') => {
    const r = div(`m-rd ${kind}`, w);
    r.innerHTML = icon(pic);
    const bar = div('m-rbar', r), b = document.createElement('b');
    r.append(b);
    return { r, b, bar, f: div('m-rf', bar), unit: unitText };
  };
  const lw = wing('m-left'), rw = wing('m-right');
  const thr = meter(lw, 'throttle'), brk = meter(lw, 'brake', '', 'hatch'), hb = meter(lw, 'handbrake', '', 'flag');
  const gripR = meter(rw, 'grip', '%'), tyreR = meter(rw, 'temp', '°', 'temp'), slipR = meter(rw, 'slip', '°');
  div('m-win', tyreR.bar); // the working window, 60–110 °C

  let scale = 0, shown = 0, peakV = 0, held = 0, fallFrom = 0, fallT = -1, fillV = -1, wingT = 0;
  function setScale(redline) {
    const s = Math.ceil((redline + 600) / 1000) * 1000;
    if (s === scale) return;
    scale = s;
    band.setAttribute('d', arcPath(R, (redline / scale) * 100, 100));
    labels.replaceChildren();
    for (let r = 0; r <= scale; r += 1000) {
      const pct = (r / scale) * 100;
      setLine(el('line', {}, labels), pct, R - 13, R - 7);
      const [lx, ly] = pointAt(pct, R - 26);
      el('text', { x: lx.toFixed(1), y: (ly + 6).toFixed(1) }, labels).textContent = r / 1000;
    }
  }
  const text = (e, v) => { if (e.textContent !== v) e.textContent = v; };
  const bar = (m, v) => { const t = `scaleX(${Math.max(0, Math.min(1, v)).toFixed(3)})`; if (m.t !== t) m.f.style.transform = m.t = t; };
  // A tyre reading: its figure only when it's out of its range.
  const reading = (m, v, max, out) => { bar(m, v / max); m.r.classList.toggle('low', out); text(m.b, out ? `${Math.round(v)}${m.unit}` : ''); };

  return {
    update(dt, { kmh: v, rpm, redline, rpmCap, gear: g, abs: hasAbs, tc: hasTc, absOn = false, tcOn = false, throttle = 0, brake = 0, handbrake = 0, grip = 1, tyreC = 0, tyreOff = false, slip = 0 }) {
      setScale(redline);
      const target = Math.max(0, Math.min(100, (rpm / scale) * 100));
      // Quick, no overshoot: an arc that swings past would show revs that aren't there.
      shown += (target - shown) * (1 - Math.exp(-dt / 0.06));
      // Peak hold, as on an audio meter: rides the needle up, waits after a drop, then falls.
      if (shown >= peakV) { peakV = shown; held = 0; fallT = -1; }
      else if (fallT < 0) { held += dt; if (held > PEAK_HOLD) { fallT = 0; fallFrom = peakV; } }
      else {
        fallT += dt / PEAK_FALL;
        peakV = fallFrom + (shown - fallFrom) * Math.min(1, fallT) ** 2.2; // ease-in
        if (fallT >= 1) { peakV = shown; fallT = -1; held = 0; }
      }
      const f = Math.round(shown * 4) / 4;
      if (f !== fillV) { fill.setAttribute('stroke-dasharray', `${f} 100`); fillV = f; }
      const pk = peakV - shown > 1;
      peak.style.opacity = pk ? Math.min(1, (peakV - shown - 1) / 3) : 0;
      if (pk) setLine(peak, peakV, R - 11, R + 11);
      if (rpmCap > 0) { setLine(capMark, (rpmCap / scale) * 100, R - 13, R + 13); capMark.style.display = ''; }
      else capMark.style.display = 'none';
      text(kb, String(Math.round(v)));
      text(gear, g < 0 ? 'R' : g === 0 ? 'N' : String(g));
      abs.className = !hasAbs ? 'off' : absOn ? 'on' : '';
      tc.className = !hasTc ? 'off' : tcOn ? 'on' : '';
      wrap.classList.toggle('shift', rpm > redline * 0.92);
      bar(thr, throttle); bar(brk, brake); bar(hb, handbrake > 0.1 ? 1 : 0);
      hb.r.classList.toggle('on', handbrake > 0.1);
      if ((wingT += dt) > 0.1) { // ten times a second: readable, not flickering
        wingT = 0;
        reading(gripR, grip * 100, 100, grip < 0.6);
        reading(tyreR, tyreC, 150, tyreOff);
        reading(slipR, slip, 60, slip > 35);
      }
    },
  };
}
