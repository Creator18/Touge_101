// Driving HUD: a tachometer (a half circle of ticks lit as the revs climb, the redline
// zone tinted before you get there, a peak-hold marker, km/h in the middle) and a stack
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

// Tach geometry in viewBox units: a half circle centred on (CX, CY), 0 → 100 % left to right.
const CX = 100, CY = 100, R = 84;
const TICKS = 41;                  // one every 2.5 %
const TICK_IN = R - 8, TICK_OUT = R + 8;
const PEAK_IN = R - 13, PEAK_OUT = R + 13;
const PEAK_HOLD = 0.9;             // s the peak waits after a drop
const PEAK_FALL = 0.45;            // s it then takes to fall (eased in: let go, it drops)
const pointAt = (pct, r) => {
  const a = Math.PI * (1 - pct / 100);
  return [CX + r * Math.cos(a), CY - r * Math.sin(a)];
};
const arcPath = (r, from = 0, to = 100) => {
  const [x0, y0] = pointAt(from, r), [x1, y1] = pointAt(to, r);
  return `M ${x0.toFixed(2)} ${y0.toFixed(2)} A ${r} ${r} 0 0 1 ${x1.toFixed(2)} ${y1.toFixed(2)}`;
};

function createTach(root) {
  const wrap = div('tach2', root);
  const svg = el('svg', { viewBox: '0 -6 200 122', class: 'tach-svg', fill: 'none' }, wrap);
  // Detail: thin guide arcs inside and outside the ticks, the redline band, minor ticks.
  el('path', { d: arcPath(R - 12), class: 't-guide' }, svg);
  el('path', { d: arcPath(R + 12), class: 't-guide dashed' }, svg);
  const band = el('path', { class: 't-band' }, svg);
  const minor = el('g', { class: 't-minor' }, svg);
  const major = el('g', { class: 't-major' }, svg);
  const labels = el('g', { class: 't-label' }, svg);
  const ticks = [];
  for (let i = 0; i < TICKS; i++) {
    const p = (i / (TICKS - 1)) * 100;
    const [x1, y1] = pointAt(p, TICK_IN), [x2, y2] = pointAt(p, TICK_OUT);
    ticks.push(el('line', { x1, y1, x2, y2, 'data-lit': 'false', class: 't-tick' }, svg));
  }
  const capMark = el('line', { class: 't-cap' }, svg);
  const peak = el('line', { class: 't-peak' }, svg);
  // The read-out in the middle.
  const mid = div('t-mid', wrap);
  const kmh = div('t-kmh', mid, '0');
  div('t-unit', mid, 'KM/H');
  const row = div('t-row', wrap);
  const gear = div('t-gear', row, 'N');
  const rpmText = div('t-rpm', row, '0 RPM');
  const shift = div('t-shift', row);
  div('dot', shift);
  shift.append('SHIFT');

  let scale = 0, shown = 0, peakV = 0, held = 0, fallFrom = 0, fallT = -1, lit = 0, danger = 100;
  function setScale(redline) {
    const s = Math.ceil((redline + 600) / 1000) * 1000;
    if (s === scale) return;
    scale = s;
    danger = (redline / scale) * 100;
    band.setAttribute('d', arcPath(R + 12, danger, 100));
    minor.replaceChildren(); major.replaceChildren(); labels.replaceChildren();
    for (let r = 0; r <= scale; r += 250) {
      const p = (r / scale) * 100, big = r % 1000 === 0;
      if (!big) {
        const [a, b] = pointAt(p, R - 12), [c, d] = pointAt(p, R - 15);
        el('line', { x1: a, y1: b, x2: c, y2: d }, minor);
        continue;
      }
      const [a, b] = pointAt(p, R - 12), [c, d] = pointAt(p, R - 19);
      el('line', { x1: a, y1: b, x2: c, y2: d, class: p > danger ? 'hot' : '' }, major);
      const [lx, ly] = pointAt(p, R - 26);
      const t = el('text', { x: lx, y: ly + 2.6, class: p > danger ? 'hot' : '' }, labels);
      t.textContent = r / 1000;
    }
    ticks.forEach((t, i) => t.classList.toggle('danger', (i / (TICKS - 1)) * 100 > danger));
  }

  return function update(dt, { kmh: v, rpm, redline, rpmCap, gear: g }) {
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
    const count = shown < 0.5 ? 0 : Math.floor((shown + 0.5) / (100 / (TICKS - 1))) + 1;
    if (count !== lit) {
      for (let i = Math.min(count, lit); i < Math.max(count, lit); i++) ticks[i].setAttribute('data-lit', String(i < count));
      lit = count;
    }
    const [p1x, p1y] = pointAt(peakV, PEAK_IN), [p2x, p2y] = pointAt(peakV, PEAK_OUT);
    peak.setAttribute('x1', p1x); peak.setAttribute('y1', p1y); peak.setAttribute('x2', p2x); peak.setAttribute('y2', p2y);
    peak.style.opacity = Math.max(0, Math.min(1, (peakV - shown - 1) / 3));
    if (rpmCap > 0) {
      const p = (rpmCap / scale) * 100, [a, b] = pointAt(p, R - 14), [c, d] = pointAt(p, R + 14);
      capMark.setAttribute('x1', a); capMark.setAttribute('y1', b); capMark.setAttribute('x2', c); capMark.setAttribute('y2', d);
      capMark.style.display = '';
    } else capMark.style.display = 'none';
    const kv = String(Math.round(v));
    if (kmh.textContent !== kv) kmh.textContent = kv;
    const gv = g < 0 ? 'R' : g === 0 ? 'N' : String(g);
    if (gear.textContent !== gv) gear.textContent = gv;
    const rv = `${Math.round(rpm / 100) * 100} RPM`;
    if (rpmText.textContent !== rv) rpmText.textContent = rv;
    shift.classList.toggle('on', rpm > redline * 0.92);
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
