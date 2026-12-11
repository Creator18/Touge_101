import { RIM_STYLES, AERO_OPTIONS, MODELS } from './cars.js';
import { partsFor, statsFor } from '../driving/specs.js';

// Tuning panel for a car. Calls onChange(config) whenever anything changes.
//
//   const garage = createGarage(container, config, defaults, onChange, id);
//   garage.key(e)   → true if the panel used the key (W/S or ↑/↓ pick a row, A/D or ←/→
//                     change it, Enter toggles / presses)
//
// Performance parts are the ones that car can really take (driving/specs.js), each a
// fixed swap, not a slider; colours are picked from a few swatches, the factory one first.

const DONOR_OPTIONS = [['own', 'Stock'], ...MODELS.map((m) => [m.id, m.name])];
const opts = (list) => list.map((o) => (Array.isArray(o) ? o : [o, o]));

const PAINTS = ['#f4f1e8', '#101012', '#8a8d91', '#3b3e44', '#c4111d', '#6e0f1f', '#e2541c', '#f2c230',
  '#2a9d4b', '#1f4d2e', '#457dba', '#1d6fd6', '#1d3f8f', '#7b2cbf', '#d4af37'];
const RIMS = ['#8a8d91', '#c9ccd2', '#f0f0f0', '#2a2c30', '#4a4d52', '#d4af37', '#b8732e', '#d62828'];
const TRIMS = ['#1c1c1c', '#2e2e30', '#5a5d63', '#8a8d91'];
const TYRES = ['#1c1c1c', '#2a2a2a', '#3a3a3a'];
const TINTS = ['#2e4152', '#1c3f5c', '#1f3d2b', '#4a3a1c', '#3a2d4f', '#333333'];

function fields(id, defaults) {
  const sw = (key, list) => {
    const own = (defaults[key] ?? list[0]).toLowerCase();
    return [own, ...list.filter((c) => c.toLowerCase() !== own)];
  };
  return [
    { section: 'Performance' },
    ...partsFor(id).map((p) => ({ key: p.key, label: p.label, type: 'choice', options: p.options, perf: true })),
    { type: 'specs' },
    { section: 'Colours' },
    { key: 'paint', label: 'Paint', type: 'swatch', options: sw('paint', PAINTS) },
    { key: 'rims', label: 'Rims', type: 'swatch', options: sw('rims', RIMS) },
    { key: 'trim', label: 'Trim', type: 'swatch', options: sw('trim', TRIMS) },
    { key: 'tyres', label: 'Tyres', type: 'swatch', options: sw('tyres', TYRES) },
    { section: 'Windows' },
    { key: 'windowTint', label: 'Tint colour', type: 'swatch', options: sw('windowTint', TINTS) },
    { key: 'glassTint', label: 'Tint dark', type: 'range', min: 0, max: 0.95, step: 0.05 },
    { section: 'Lights' },
    { key: 'headlights', label: 'Brightness', type: 'range', min: 0, max: 5, step: 0.1 },
    { section: 'Stance' },
    { key: 'rideHeight', label: 'Ride height', type: 'range', min: -0.08, max: 0.15, step: 0.005 },
    { key: 'wheelScale', label: 'Wheel size', type: 'range', min: 0.85, max: 1.25, step: 0.01 },
    { key: 'track', label: 'Track width', type: 'range', min: -0.04, max: 0.15, step: 0.005 },
    { key: 'camber', label: 'Camber °', type: 'range', min: -10, max: 5, step: 0.5 },
    { section: 'Body swap' },
    { key: 'frontFrom', label: 'Front', type: 'choice', options: DONOR_OPTIONS },
    { key: 'cabinFrom', label: 'Cabin', type: 'choice', options: DONOR_OPTIONS },
    { key: 'rearFrom', label: 'Rear', type: 'choice', options: DONOR_OPTIONS },
    { section: 'Parts' },
    { key: 'rimStyle', label: 'Rim style', type: 'choice', options: opts(RIM_STYLES) },
    { key: 'spoiler', label: 'Spoiler', type: 'choice', options: opts(AERO_OPTIONS.spoiler) },
    { key: 'hood', label: 'Hood', type: 'choice', options: opts(AERO_OPTIONS.hood) },
    { key: 'splitter', label: 'Splitter', type: 'choice', options: opts(AERO_OPTIONS.splitter) },
    { key: 'skirts', label: 'Side skirts', type: 'choice', options: opts(AERO_OPTIONS.skirts) },
    { key: 'diffuser', label: 'Diffuser', type: 'choice', options: opts(AERO_OPTIONS.diffuser) },
    { key: 'mirrors', label: 'Mirrors', type: 'choice', options: opts(AERO_OPTIONS.mirrors) },
    { key: 'aeroFinish', label: 'Aero finish', type: 'choice', options: opts(['carbon', 'paint']) },
    { section: 'Bodywork' },
    { key: 'widebody', label: 'Widebody', type: 'range', min: 0, max: 1, step: 0.05 },
    { key: 'frontBumper', label: 'Front bumper', type: 'range', min: 0, max: 0.2, step: 0.01 },
    { key: 'rearBumper', label: 'Rear bumper', type: 'range', min: 0, max: 0.2, step: 0.01 },
    { key: 'hoodBulge', label: 'Hood bulge', type: 'range', min: 0, max: 0.08, step: 0.005 },
    { key: 'roofChop', label: 'Roof chop', type: 'range', min: 0, max: 0.08, step: 0.005 },
    { section: 'Look' },
    { key: 'shading', label: 'Shading', type: 'choice', options: opts(['cel', 'realistic']) },
    { key: 'outline', label: 'Outlines', type: 'checkbox' },
    { key: 'outlineWidth', label: 'Outline width', type: 'range', min: 0.002, max: 0.014, step: 0.001 },
    { key: 'edges', label: 'Ink lines', type: 'checkbox' },
  ];
}

export function createGarage(container, config, defaults, onChange, id) {
  container.innerHTML = '<b>Garage</b><div class="g-hint"><kbd>W</kbd><kbd>S</kbd> pick · <kbd>A</kbd><kbd>D</kbd> change</div>';
  const rows = []; // focusable: { el, f, step(dir), show() }
  let cur = 0;
  let specsEl = null;
  const stock = statsFor(id, {});

  const change = (key, v) => { config[key] = v; onChange(config); };

  for (const f of fields(id, defaults)) {
    if (f.section) {
      container.insertAdjacentHTML('beforeend', `<div class="section">${f.section}</div>`);
      continue;
    }
    if (f.type === 'specs') {
      specsEl = document.createElement('div');
      specsEl.className = 'g-specs';
      container.appendChild(specsEl);
      continue;
    }
    const row = document.createElement('div');
    row.className = `row g-${f.type}${f.perf ? ' g-perf' : ''}`;
    const name = document.createElement('span');
    name.className = 'g-label';
    name.textContent = f.label;
    row.appendChild(name);
    const r = { el: row, f };

    if (f.type === 'choice') {
      // ◀ value ▶: cycles through the options
      const box = document.createElement('div');
      box.className = 'g-cycle';
      box.innerHTML = '<button class="g-prev" tabindex="-1">◀</button><span class="g-val"></span><button class="g-next" tabindex="-1">▶</button>';
      row.appendChild(box);
      const val = box.querySelector('.g-val');
      const idx = () => Math.max(0, f.options.findIndex(([v]) => v === config[f.key]));
      r.step = (dir) => {
        const n = f.options.length;
        change(f.key, f.options[(idx() + dir + n) % n][0]);
        r.show();
        if (f.perf) showSpecs();
      };
      r.show = () => {
        const i = idx();
        val.textContent = f.options[i][1];
        box.dataset.pos = `${i + 1}/${f.options.length}`;
      };
      box.querySelector('.g-prev').onclick = () => r.step(-1);
      box.querySelector('.g-next').onclick = () => r.step(1);
    } else if (f.type === 'swatch') {
      const box = document.createElement('div');
      box.className = 'g-swatches';
      const chips = f.options.map((c) => {
        const b = document.createElement('button');
        b.tabIndex = -1;
        b.style.background = c;
        b.title = c;
        b.onclick = () => { change(f.key, c); r.show(); };
        box.appendChild(b);
        return b;
      });
      row.appendChild(box);
      const idx = () => f.options.findIndex((c) => c.toLowerCase() === String(config[f.key]).toLowerCase());
      r.step = (dir) => {
        const n = f.options.length, i = idx();
        change(f.key, f.options[i < 0 ? 0 : (i + dir + n) % n]);
        r.show();
      };
      r.show = () => { const i = idx(); chips.forEach((b, k) => b.classList.toggle('on', k === i)); };
    } else if (f.type === 'range') {
      const input = Object.assign(document.createElement('input'), { type: 'range', min: f.min, max: f.max, step: f.step, tabIndex: -1 });
      const value = document.createElement('span');
      value.className = 'value';
      row.append(input, value);
      input.addEventListener('input', () => { change(f.key, Number(input.value)); r.show(); });
      r.step = (dir) => {
        const v = Math.min(f.max, Math.max(f.min, Number(config[f.key]) + dir * f.step));
        change(f.key, Math.round(v / f.step) * f.step);
        r.show();
        input.dispatchEvent(new Event('input'));
      };
      r.show = () => {
        input.value = config[f.key];
        value.textContent = Number(config[f.key]).toFixed(f.step < 0.01 ? 3 : 2);
      };
    } else if (f.type === 'checkbox') {
      const input = Object.assign(document.createElement('input'), { type: 'checkbox', tabIndex: -1 });
      row.appendChild(input);
      input.addEventListener('change', () => { change(f.key, input.checked); r.show(); });
      r.step = () => { change(f.key, !config[f.key]); r.show(); };
      r.press = r.step;
      r.show = () => { input.checked = !!config[f.key]; };
    }
    row.addEventListener('pointerdown', () => focus(rows.indexOf(r), false));
    container.appendChild(row);
    rows.push(r);
  }

  const buttons = document.createElement('div');
  buttons.className = 'buttons';
  const reset = Object.assign(document.createElement('button'), { textContent: 'Reset', tabIndex: -1 });
  const random = Object.assign(document.createElement('button'), { textContent: 'Random look', tabIndex: -1 });
  buttons.append(reset, random);
  container.appendChild(buttons);
  // The two buttons are a row too: A/D picks one, Enter presses it.
  let btn = 0;
  const btnRow = { el: buttons, f: { type: 'buttons' }, step: () => { btn = 1 - btn; btnRow.show(); },
    press: () => (btn ? random : reset).onclick(), show: () => { reset.classList.toggle('on', btn === 0); random.classList.toggle('on', btn === 1); } };
  rows.push(btnRow);

  // Live figures for the parts fitted, against stock.
  function showSpecs() {
    if (!specsEl) return;
    const s = statsFor(id, config);
    const d = (v, base, unit, flip = false) => {
      const x = Math.round(v - base);
      if (!x) return '';
      return `<em class="${(x > 0) !== flip ? 'up' : 'down'}">${x > 0 ? '+' : '−'}${Math.abs(x)}${unit}</em>`;
    };
    const fr = Math.round(s.front * 100);
    specsEl.innerHTML = `
      <div class="g-eng">${s.engine}</div>
      <div><span>Power</span><b>${s.hp} hp</b>${d(s.hp, stock.hp, '')}<i>@ ${s.at} rpm</i></div>
      <div><span>Torque</span><b>${s.nm} N·m</b>${d(s.nm, stock.nm, '')}<i>redline ${s.redline}</i></div>
      <div><span>Weight</span><b>${s.mass} kg</b>${d(s.mass, stock.mass, '', true)}<i>${fr}/${100 - fr} F/R</i></div>
      <div><span>kg / hp</span><b>${s.kgPerHp.toFixed(2)}</b></div>
      <div><span>Drive</span><b>${s.layout}</b><i>${s.gears}-speed · ${s.diff}</i></div>`;
  }

  function focus(i, scroll = true) {
    cur = Math.max(0, Math.min(rows.length - 1, i));
    rows.forEach((r, k) => r.el.classList.toggle('focus', k === cur));
    if (scroll) rows[cur].el.scrollIntoView({ block: 'nearest' });
  }

  function key(e) {
    if (e.ctrlKey || e.metaKey || e.altKey) return false;
    const r = rows[cur];
    switch (e.code) {
      case 'KeyW': case 'ArrowUp': focus(cur - 1); return true;
      case 'KeyS': case 'ArrowDown': focus(cur + 1); return true;
      case 'KeyA': case 'ArrowLeft': r.step(-1); return true;
      case 'KeyD': case 'ArrowRight': r.step(1); return true;
      case 'Enter': case 'Space': if (r.press) { r.press(); return true; } return false;
      default: return false;
    }
  }

  function sync() {
    for (const r of rows) r.show();
    showSpecs();
  }

  reset.onclick = () => {
    Object.assign(config, defaults);
    sync();
    onChange(config);
  };
  random.onclick = () => {
    const pick = (a) => a[Math.floor(Math.random() * a.length)];
    const range = (min, max) => min + Math.random() * (max - min);
    Object.assign(config, {
      paint: pick(PAINTS),
      rims: pick(RIMS),
      windowTint: pick(TINTS),
      glassTint: Math.round(range(0.1, 0.8) * 20) / 20,
      rideHeight: Math.round(range(-0.08, 0.04) * 200) / 200,
      wheelScale: Math.round(range(0.95, 1.15) * 100) / 100,
      track: Math.round(range(0, 0.1) * 200) / 200,
      camber: Math.round(range(-8, 0) * 2) / 2,
      rimStyle: pick(RIM_STYLES),
      spoiler: pick(AERO_OPTIONS.spoiler),
      hood: pick(AERO_OPTIONS.hood),
      splitter: pick(AERO_OPTIONS.splitter),
      skirts: pick(AERO_OPTIONS.skirts),
      diffuser: pick(AERO_OPTIONS.diffuser),
      mirrors: pick(AERO_OPTIONS.mirrors),
      aeroFinish: pick(['carbon', 'paint']),
      widebody: pick([0, 0, 0.5, 1]),
      frontBumper: pick([0, 0.05, 0.1]),
      rearBumper: pick([0, 0.05, 0.1]),
      hoodBulge: pick([0, 0.03, 0.06]),
      frontFrom: pick(['own', 'own', ...MODELS.map((m) => m.id)]),
      cabinFrom: pick(['own', 'own', ...MODELS.map((m) => m.id)]),
      rearFrom: pick(['own', 'own', ...MODELS.map((m) => m.id)]),
    });
    sync();
    onChange(config);
  };

  sync();
  focus(0, false);
  return { key, focus };
}
