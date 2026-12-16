// Driving HUD: a tachometer (the manga speedo panel: an ink arc filled as the revs climb,
// the redline hatched, a peak-hold tick, km/h hand-lettered in the middle, the gear a stamp) and a stack
// of segmented meters (throttle, brake, grip, tyre temperature, slip), each in a little
// card with scanlines and corner brackets. Plain DOM + SVG; updated every frame, but it
// only writes what changed (lit ticks flip a data attribute, CSS does the fading).
//
//   const hud = createHud(document.getElementById('speedo'), document.getElementById('meters'));
//   hud.update(dt, { kmh, rpm, redline, rpmCap, gear, throttle, brake, grip, tyreC, slip });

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

// Tach geometry (the manga speedo panel, centred at the bottom with a wing each side): an arc of radius R over SPAN radians around
// (CX, CY), from the lower left (0 %) over the top to the lower right (100 %).
const CX = 135, CY = 150 - Math.sqrt(100 * 100 - 95 * 95), R = 100;
const A0 = Math.PI + Math.atan2(150 - CY, 95), SPAN = 2 * A0 - Math.PI;
const PEAK_HOLD = 0.9;             // s the peak waits after a drop
const PEAK_FALL = 0.45;            // s it then takes to fall (eased in: let go, it drops)
const pointAt = (pct, r) => {
  const a = A0 - (SPAN * pct) / 100;
  return [CX + r * Math.cos(a), CY - r * Math.sin(a)];
};
const arcPath = (r, from = 0, to = 100) => {
  const [x0, y0] = pointAt(from, r), [x1, y1] = pointAt(to, r);
  const large = (SPAN * (to - from)) / 100 > Math.PI ? 1 : 0;
  return `M ${x0.toFixed(2)} ${y0.toFixed(2)} A ${r} ${r} 0 ${large} 1 ${x1.toFixed(2)} ${y1.toFixed(2)}`;
};
const setLine = (l, pct, r0, r1) => {
  const [a, b] = pointAt(pct, r0), [c, d] = pointAt(pct, r1);
  l.setAttribute('x1', a); l.setAttribute('y1', b); l.setAttribute('x2', c); l.setAttribute('y2', d);
};

function createTach(root) {
  const wrap = div('mtach', root);
  div('m-speed', wrap);
  const svg = el('svg', { viewBox: '0 0 270 170', width: 270, height: 170, class: 'tach-svg', fill: 'none' }, wrap);
  const defs = el('defs', {}, svg);
  const hat = el('pattern', { id: 'm-hat', width: 5, height: 5, patternUnits: 'userSpaceOnUse', patternTransform: 'rotate(45)' }, defs);
  el('rect', { width: 2, height: 5, fill: '#111' }, hat);
  el('path', { d: arcPath(R), class: 'm-arc' }, svg);
  const band = el('path', { class: 'm-band' }, svg);
  // The revs: one thick ink stroke drawn along the arc up to the needle.
  const fill = el('path', { d: arcPath(R), pathLength: 100, class: 'm-fill', 'stroke-dasharray': '0 100' }, svg);
  const labels = el('g', { class: 'm-label' }, svg);
  const capMark = el('line', { class: 'm-cap' }, svg);
  const peak = el('line', { class: 'm-peak' }, svg);
  const mid = div('m-kmh', wrap);
  const kb = document.createElement('b'); kb.textContent = '0'; mid.append(kb);
  const unit = document.createElement('small'); unit.textContent = 'km/h'; mid.append(unit);
  const rpmText = div('m-rpm', wrap, '0 RPM');
  const aids = div('m-aids', wrap);
  const abs = document.createElement('span'); abs.textContent = 'ABS';
  const tc = document.createElement('span'); tc.textContent = 'TC';
  aids.append(abs, tc);
  // The bottom of the arc: RPM, the gear stamp, the aids. SHIFT!! takes the unit's place.
  const foot = div('m-foot', wrap);
  foot.append(rpmText);
  const gear = div('m-gear', foot, 'N');
  foot.append(aids);
  const shift = div('m-shift', mid, 'SHIFT!!');
  // The wings: three sideways meters each, mirrored, every bar growing outward from the gauge.
  const wing = (cls, jp, en) => { const w = div(`m-wing ${cls}`, wrap); div('m-wt', w).innerHTML = `<b>${jp}</b>${en}`; return w; };
  const meter = (w, label, unit, kind = '') => {
    const r = div(`m-rd ${kind}`, w);
    const top = div('m-rt', r);
    div('m-rl', top, label);
    const b = document.createElement('b'); top.append(b);
    if (unit) { const u = document.createElement('small'); u.textContent = unit; b.after(u); }
    const bar = div('m-rbar', r);
    return { r, b, f: div('m-rf', bar), bar };
  };
  const lw = wing('m-left', 'ペダル', 'PEDALS'), rw = wing('m-right', 'タイヤ', 'TYRES');
  const thr = meter(lw, 'THROTTLE', '%'), brk = meter(lw, 'BRAKE', '%', 'hatch'), hb = meter(lw, 'HANDBRAKE', '', 'flag');
  const gripR = meter(rw, 'GRIP', '%'), tyreR = meter(rw, 'TYRE', '°C', 'temp'), slipR = meter(rw, 'SLIP', '°');
  div('m-win', tyreR.bar); // the working window, 60–110 °C

  let scale = 0, shown = 0, peakV = 0, held = 0, fallFrom = 0, fallT = -1, fillV = -1;
  function setScale(redline) {
    const s = Math.ceil((redline + 600) / 1000) * 1000;
    if (s === scale) return;
    scale = s;
    band.setAttribute('d', arcPath(R, (redline / scale) * 100, 100));
    labels.replaceChildren();
    for (let r = 0; r <= scale; r += 1000) {
      const [lx, ly] = pointAt((r / scale) * 100, R - 17);
      el('text', { x: lx.toFixed(1), y: (ly + 4.5).toFixed(1) }, labels).textContent = r / 1000;
    }
  }

  let wingT = 0;
  const setNum = (r, v) => { const t = String(Math.round(v)); if (r.b.textContent !== t) r.b.textContent = t; };
  const setRow = (r, v, max) => { const t = String(Math.round(v)); if (r.b.textContent !== t) r.b.textContent = t; r.f.style.transform = `scaleX(${Math.max(0, Math.min(1, v / max)).toFixed(3)})`; };
  return function update(dt, { kmh: v, rpm, redline, rpmCap, gear: g, abs: absOn, tc: tcOn, throttle = 0, brake = 0, handbrake = 0, grip = 1, tyreC = 0, slip = 0 }) {
    setScale(redline);
    const target = Math.max(0, Math.min(100, (rpm / scale) * 100));
    // Quick, no overshoot: an arc that swings past would show revs that aren't there.
    shown += (target - shown) * (1 - Math.exp(-dt / 0.06));
    // Peak hold, as on an audio meter: rides the needle up, waits after a drop, then falls.
    if (shown >= peakV) { peakV = shown; held = 0; fallT = -1; }
    else if (fallT < 0) { held += dt; if (held > PEAK_HOLD) { fallT = 0; fallFrom = peakV; } }
    else {
      fallT += dt / PEAK_FALL;
      const e = Math.min(1, fallT) ** 2.2; // ease-in
      peakV = fallFrom + (shown - fallFrom) * e;
      if (fallT >= 1) { peakV = shown; fallT = -1; held = 0; }
    }
    const f = Math.round(shown * 4) / 4;
    if (f !== fillV) { fill.setAttribute('stroke-dasharray', `${f} 100`); fillV = f; }
    setLine(peak, peakV, R - 9, R + 9);
    peak.style.opacity = Math.max(0, Math.min(1, (peakV - shown - 1) / 3));
    if (rpmCap > 0) { setLine(capMark, (rpmCap / scale) * 100, R - 12, R + 12); capMark.style.display = ''; }
    else capMark.style.display = 'none';
    const kv = String(Math.round(v));
    if (kb.textContent !== kv) kb.textContent = kv;
    const gv = g < 0 ? 'R' : g === 0 ? 'N' : String(g);
    if (gear.textContent !== gv) gear.textContent = gv;
    const rv = `${(Math.round(rpm / 100) * 100).toLocaleString('en-US')} RPM`;
    if (rpmText.textContent !== rv) rpmText.textContent = rv;
    abs.classList.toggle('off', absOn === false);
    tc.classList.toggle('off', tcOn === false);
    wrap.classList.toggle('shift', rpm > redline * 0.92);
    thr.f.style.transform = `scaleX(${Math.max(0, Math.min(1, throttle)).toFixed(3)})`;
    brk.f.style.transform = `scaleX(${Math.max(0, Math.min(1, brake)).toFixed(3)})`;
    hb.f.style.transform = `scaleX(${handbrake > 0.1 ? 1 : 0})`;
    hb.r.classList.toggle('on', handbrake > 0.1);
    if ((wingT += dt) > 0.1) { // the numbers ten times a second: readable, not flickering
      wingT = 0;
      setNum(thr, throttle * 100); setNum(brk, brake * 100); hb.b.textContent = handbrake > 0.1 ? 'ON' : 'OFF';
      setRow(gripR, grip * 100, 100); setRow(tyreR, tyreC, 130); setRow(slipR, slip, 60);
      gripR.r.classList.toggle('low', grip < 0.6);
      tyreR.r.classList.toggle('low', tyreC < 60 || tyreC > 110);
      slipR.r.classList.toggle('low', slip > 35);
    }
  };
}

// A segmented meter. `color(value)` picks the fill: 'primary', 'warning', 'critical',
// 'brake' or 'cold'.
function createMeter(root, { label, segments = 12, unit = '%', max = 100, color, ticks = [0, 50, 100] }) {
  const card = div('meter', root);
  div('scan', card);
  for (const c of ['tl', 'tr', 'bl', 'br']) div(`corner ${c}`, card);
  const head = div('m-head', card);
  div('m-label', head, label);
  const val = div('m-val', head, '0');
  div('m-rule', card);
  const bar = div('m-segs', card);
  const segs = Array.from({ length: segments }, () => div('seg', bar));
  const scale = div('m-scale', card);
  for (const t of ticks) { const s = div('', scale); s.style.left = `${(t / max) * 100}%`; }
  let lastCount = -1, lastVariant = '', lastText = '';
  return function update(value) {
    const v = Math.max(0, Math.min(max, value));
    const count = Math.round((v / max) * segments);
    const variant = color(v);
    if (count !== lastCount || variant !== lastVariant) {
      segs.forEach((s, i) => {
        s.className = i < count ? `seg on ${variant}${i === count - 1 ? ' last' : ''}` : 'seg';
      });
      card.dataset.variant = variant;
      lastCount = count; lastVariant = variant;
    }
    const text = `${Math.round(value)}${unit}`;
    if (text !== lastText) { val.textContent = text; lastText = text; }
  };
}

export function createHud(tachRoot, meterRoot) {
  const tach = createTach(tachRoot);
  const level = (v) => (v < 30 ? 'critical' : v <= 60 ? 'warning' : 'primary');
  const meters = {
    throttle: createMeter(meterRoot, { label: 'Throttle', color: () => 'primary' }),
    brake: createMeter(meterRoot, { label: 'Brake', color: () => 'brake' }),
    grip: createMeter(meterRoot, { label: 'Grip', color: level }),
    tyre: createMeter(meterRoot, { label: 'Tyre temp', unit: '°C', max: 130, ticks: [0, 65, 130],
      color: (c) => (c < 60 ? 'cold' : c > 110 ? 'critical' : c > 100 ? 'warning' : 'primary') }),
    slip: createMeter(meterRoot, { label: 'Slip angle', unit: '°', max: 60, ticks: [0, 30, 60],
      color: (a) => (a > 35 ? 'critical' : a > 15 ? 'warning' : 'primary') }),
  };
  return {
    update(dt, d) {
      tach(dt, d);
      meters.throttle(d.throttle * 100);
      meters.brake(d.brake * 100);
      meters.grip(d.grip * 100);
      meters.tyre(d.tyreC);
      meters.slip(d.slip);
    },
  };
}
