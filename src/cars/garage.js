import { RIM_STYLES, AERO_OPTIONS, MODELS } from './cars.js';
import { TYRE_WALLS } from './kit/wheels.js';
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
const RIMS = ['#8a8d91', '#c9ccd2', '#f0f0f0', '#2a2c30', '#4a4d52', '#101012', '#d4af37', '#8a6a3a', '#b8732e', '#d62828', '#e2541c', '#f2c230', '#2f7d4a', '#1d6fd6', '#1d3f8f', '#7b2cbf', '#e88fae'];
const TRIMS = ['#1c1c1c', '#2e2e30', '#5a5d63', '#8a8d91'];
const TYRES = ['#1c1c1c', '#2a2a2a', '#3a3a3a'];
const TINTS = ['#2e4152', '#1c3f5c', '#1f3d2b', '#4a3a1c', '#3a2d4f', '#333333'];

// Values shown in plain units instead of raw model numbers.
const pct = (v) => `${Math.round(v * 100)}%`;
const cm = (v, sign = false) => `${sign && v > 0 ? '+' : ''}${(v * 100).toFixed(1).replace(/\.0$/, '')} cm`;

// One line each, shown under the sheet for the focused row: what it does, in plain words.
const HINTS = {
  engine: 'More power. Heavier engines shift weight forward.',
  diff: 'How the driven wheels share power. Tighter diffs push the car out of corners and slide more easily.',
  brakes: 'Stronger brakes stop sooner, but lock up more easily if you stamp on them.',
  tyreGrade: 'Grippier tyres corner and brake harder. Harder tyres slide sooner. Slicks float in the rain; rain tyres overheat in the dry.',
  weight: 'A lighter car speeds up, stops and turns better.',
  final: 'Shorter gearing pulls harder but tops out sooner. Longer is the reverse.',
  paint: 'Body colour. The first swatch is the factory colour.',
  rims: 'Wheel colour.', trim: 'Bumpers, grilles and other plastic parts.', tyres: 'Tyre sidewall colour.',
  windowTint: 'Glass colour.', glassTint: 'How dark the windows are.', headlights: 'Headlight brightness at night.',
  rimStyle: 'Wheel design.', wheelScale: 'The whole wheel, tyre and all, bigger or smaller. Looks only.',
  rimSize: 'A bigger rim leaves a thinner tyre; a smaller one a taller tyre. Looks only.', tyreWidth: 'Wider or narrower tyres and rims. Looks only.',
  tyreWall: 'The side of the tyre: black, a thin white line, or a white wall.',
  rideHeight: 'Lower or raise the body. Looks only.', track: 'Push the wheels out toward the arches. Looks only.',
  camber: 'Tilt the wheels in at the top, the stance look. Looks only.',
  spoiler: 'Rear wing: rear downforce at speed, and drag. Alone it pushes the nose wide: balance it with a splitter.', hood: 'Bonnet style.', splitter: 'Front lip: front downforce at speed.', skirts: 'Side skirts: seal the floor, a little downforce.',
  diffuser: 'Rear diffuser: downforce from the floor.', mirrors: 'Mirror style (changes the drag).', aeroFinish: 'Bare carbon or body colour for the add-on parts.',
  widebody: 'Flared arches (a wider car: more drag).', frontBumper: 'Stretch the front bumper.', rearBumper: 'Stretch the rear bumper.',
  hoodBulge: 'Raise a bulge in the bonnet.', roofChop: 'Lower the roof line.',
  frontFrom: 'Use another car\'s front end on this one.', cabinFrom: 'Use another car\'s cabin.', rearFrom: 'Use another car\'s rear end.',
  shading: 'Cel (flat, comic) or realistic shading on this car.', outline: 'Thick ink outline around the car.',
  outlineWidth: 'How thick the outline is.', edges: 'Thin ink lines on the panel edges.',
};

// The tabs, and the rows in each.
const TABS = ['Speed', 'Paint', 'Wheels', 'Body', 'More'];

function fields(id, defaults) {
  const sw = (key, list) => {
    const own = (defaults[key] ?? list[0]).toLowerCase();
    return [own, ...list.filter((c) => c.toLowerCase() !== own)];
  };
  return [
    { tab: 0 },
    { type: 'specs' },
    ...partsFor(id).map((p) => ({ key: p.key, label: p.label, type: 'choice', options: p.options, perf: true })),
    { tab: 1 },
    { key: 'paint', label: 'Body', type: 'swatch', options: sw('paint', PAINTS) },
    { key: 'trim', label: 'Trim', type: 'swatch', options: sw('trim', TRIMS) },
    { key: 'tyres', label: 'Tyres', type: 'swatch', options: sw('tyres', TYRES) },
    { key: 'windowTint', label: 'Glass', type: 'swatch', options: sw('windowTint', TINTS) },
    { key: 'glassTint', label: 'Window tint', type: 'range', min: 0, max: 0.95, step: 0.05, fmt: pct },
    { key: 'headlights', label: 'Headlights', type: 'range', min: 0, max: 5, step: 0.1, fmt: (v) => `${v.toFixed(1)}×` },
    { tab: 2 },
    { key: 'rimStyle', label: 'Rim style', type: 'choice', options: opts(RIM_STYLES) },
    { key: 'rims', label: 'Rim colour', type: 'swatch', options: sw('rims', RIMS) },
    { key: 'rimSize', label: 'Rim size', type: 'range', min: -2, max: 3, step: 1, fmt: (v) => (v ? `${v > 0 ? '+' : '−'}${Math.abs(v)} in` : 'Stock') },
    { key: 'tyreWidth', label: 'Tyre width', type: 'range', min: -30, max: 60, step: 10, fmt: (v) => (v ? `${v > 0 ? '+' : '−'}${Math.abs(v)} mm` : 'Stock') },
    { key: 'tyreWall', label: 'Tyre wall', type: 'choice', options: TYRE_WALLS },
    { key: 'wheelScale', label: 'Wheel size', type: 'range', min: 0.85, max: 1.25, step: 0.01, fmt: pct },
    { key: 'rideHeight', label: 'Ride height', type: 'range', min: -0.08, max: 0.15, step: 0.005, fmt: (v) => cm(v, true) },
    { key: 'track', label: 'Wheels out', type: 'range', min: -0.04, max: 0.15, step: 0.005, fmt: (v) => cm(v, true) },
    { key: 'camber', label: 'Camber', type: 'range', min: -10, max: 5, step: 0.5, fmt: (v) => `${v}°` },
    { tab: 3 },
    { key: 'spoiler', label: 'Spoiler', type: 'choice', options: opts(AERO_OPTIONS.spoiler) },
    { key: 'hood', label: 'Bonnet', type: 'choice', options: opts(AERO_OPTIONS.hood) },
    { key: 'splitter', label: 'Splitter', type: 'choice', options: opts(AERO_OPTIONS.splitter) },
    { key: 'skirts', label: 'Side skirts', type: 'choice', options: opts(AERO_OPTIONS.skirts) },
    { key: 'diffuser', label: 'Diffuser', type: 'choice', options: opts(AERO_OPTIONS.diffuser) },
    { key: 'mirrors', label: 'Mirrors', type: 'choice', options: opts(AERO_OPTIONS.mirrors) },
    { key: 'aeroFinish', label: 'Kit finish', type: 'choice', options: opts(['carbon', 'paint']) },
    { key: 'widebody', label: 'Widebody', type: 'range', min: 0, max: 1, step: 0.05, fmt: pct },
    { key: 'frontBumper', label: 'Front bumper', type: 'range', min: 0, max: 0.2, step: 0.01, fmt: cm },
    { key: 'rearBumper', label: 'Rear bumper', type: 'range', min: 0, max: 0.2, step: 0.01, fmt: cm },
    { key: 'hoodBulge', label: 'Bonnet bulge', type: 'range', min: 0, max: 0.08, step: 0.005, fmt: cm },
    { key: 'roofChop', label: 'Roof chop', type: 'range', min: 0, max: 0.08, step: 0.005, fmt: cm },
    { tab: 4 },
    { section: 'Body swap' },
    { key: 'frontFrom', label: 'Front', type: 'choice', options: DONOR_OPTIONS },
    { key: 'cabinFrom', label: 'Cabin', type: 'choice', options: DONOR_OPTIONS },
    { key: 'rearFrom', label: 'Rear', type: 'choice', options: DONOR_OPTIONS },
    { section: 'Drawing style' },
    { key: 'shading', label: 'Shading', type: 'choice', options: opts(['cel', 'realistic']) },
    { key: 'outline', label: 'Outline', type: 'checkbox' },
    { key: 'outlineWidth', label: 'Outline width', type: 'range', min: 0.002, max: 0.014, step: 0.001, fmt: (v) => `${Math.round(v * 1000)}` },
    { key: 'edges', label: 'Ink lines', type: 'checkbox' },
  ];
}

let lastTab = 0; // (kept when you switch cars)

export function createGarage(container, config, defaults, onChange, id) {
  container.innerHTML = '<b>Garage</b><div class="g-tabs"></div><div class="g-body"></div><div class="g-help"></div>'
    + '<div class="g-hint"><kbd>Q</kbd><kbd>E</kbd> tab · <kbd>W</kbd><kbd>S</kbd> pick · <kbd>A</kbd><kbd>D</kbd> change</div>';
  const tabBar = container.querySelector('.g-tabs'), body = container.querySelector('.g-body'), help = container.querySelector('.g-help');
  const tabEls = TABS.map((t, i) => {
    const b = Object.assign(document.createElement('button'), { textContent: t, tabIndex: -1 });
    b.onclick = () => showTab(i);
    tabBar.appendChild(b);
    return b;
  });
  const pages = TABS.map(() => body.appendChild(Object.assign(document.createElement('div'), { className: 'g-page' })));
  let page = pages[0], tab = 0;
  const rows = []; // focusable: { el, f, tab, step(dir), show() }
  let cur = 0;
  let specsEl = null;
  const stock = statsFor(id, {});

  const change = (key, v) => { config[key] = v; onChange(config); };

  for (const f of fields(id, defaults)) {
    if (f.tab !== undefined) { tab = f.tab; page = pages[tab]; continue; }
    if (f.section) {
      page.insertAdjacentHTML('beforeend', `<div class="section">${f.section}</div>`);
      continue;
    }
    if (f.type === 'specs') {
      specsEl = document.createElement('div');
      specsEl.className = 'g-specs';
      page.appendChild(specsEl);
      continue;
    }
    const row = document.createElement('div');
    row.className = `row g-${f.type}${f.perf ? ' g-perf' : ''}`;
    const name = document.createElement('span');
    name.className = 'g-label';
    name.textContent = f.label;
    row.appendChild(name);
    const r = { el: row, f, tab };

    if (f.type === 'choice') {
      // ◀ value ▶: cycles through the options
      const box = document.createElement('div');
      box.className = 'g-cycle';
      box.innerHTML = '<button class="g-prev" tabindex="-1"></button><span class="g-val"></span><button class="g-next" tabindex="-1"></button><span class="g-pips"></span>';
      row.appendChild(box);
      const val = box.querySelector('.g-val'), pips = box.querySelector('.g-pips');
      pips.innerHTML = '<i></i>'.repeat(f.options.length);
      const idx = () => Math.max(0, f.options.findIndex(([v]) => v === config[f.key]));
      r.step = (dir) => {
        const n = f.options.length;
        change(f.key, f.options[(idx() + dir + n) % n][0]);
        r.show();
        if (f.perf) showSpecs();
      };
      r.show = () => {
        const i = idx();
        // "(stock)" / "Stock: …" / "Stock 4.10" become a STOCK tag beside the name
        const name = f.options[i][1], stock = f.options[i][0] === 'stock' || /\(stock\)/i.test(name);
        const text = name.replace(/\s*\(stock\)/i, '').replace(/^stock:?\s*(?=\S)/i, '').trim();
        val.innerHTML = '';
        val.append(Object.assign(document.createElement('span'), { textContent: text }));
        if (stock && !/^stock$/i.test(text)) val.insertAdjacentHTML('beforeend', '<em>Stock</em>');
        [...pips.children].forEach((p, k) => p.classList.toggle('on', k === i));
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
        value.textContent = f.fmt ? f.fmt(Number(config[f.key])) : Number(config[f.key]).toFixed(f.step < 0.01 ? 3 : 2);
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
    page.appendChild(row);
    rows.push(r);
  }

  const buttons = document.createElement('div');
  buttons.className = 'buttons';
  const reset = Object.assign(document.createElement('button'), { textContent: 'Reset all', tabIndex: -1 });
  const random = Object.assign(document.createElement('button'), { textContent: 'Random look', tabIndex: -1 });
  buttons.append(reset, random);
  container.insertBefore(buttons, container.querySelector('.g-hint'));
  // The two buttons are a row too: A/D picks one, Enter presses it.
  let btn = 0;
  const btnRow = { el: buttons, f: { type: 'buttons' }, tab: -1, step: () => { btn = 1 - btn; btnRow.show(); },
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
    // a tile per figure: the number big, a slanted bar for where it sits (scaled to the fastest cars)
    const tile = (label, v, unit, bar, delta = '') =>
      `<div class="g-tile"><span>${label}</span><b>${v}<small>${unit}</small></b>${delta}<i style="--k:${Math.max(0.04, Math.min(1, bar))}"></i></div>`;
    specsEl.innerHTML = `
      <div class="g-eng"><span>${s.engine}</span></div>
      <div class="g-tiles">
        ${tile('Power', s.hp, 'hp', s.hp / 1300, d(s.hp, stock.hp, ''))}
        ${tile('Torque', s.nm, 'N·m', s.nm / 1100, d(s.nm, stock.nm, ''))}
        ${tile('Weight', s.mass, 'kg', 1 - (s.mass - 700) / 1500, d(s.mass, stock.mass, '', true))}
        ${tile('kg / hp', s.kgPerHp.toFixed(2), '', 1 - (s.kgPerHp - 1) / 9)}
      </div>
      <div class="g-chips"><em>${s.layout}</em><em>${s.gears}-speed</em><em>${s.diff}</em><em>${fr}/${100 - fr} F/R</em><em>redline ${s.redline}</em></div>`;
  }

  // Only the open tab's rows (and the buttons) can be picked.
  const live = () => rows.filter((r) => r.tab === lastTab || r.tab === -1);
  function focus(i, scroll = true) {
    cur = Math.max(0, Math.min(rows.length - 1, i));
    rows.forEach((r, k) => r.el.classList.toggle('focus', k === cur));
    if (scroll) rows[cur].el.scrollIntoView({ block: 'nearest' });
    const r = rows[cur];
    help.textContent = r.f.type === 'buttons' ? 'Reset puts the whole car back to factory. Random look changes only the looks.' : HINTS[r.f.key] ?? '';
  }
  function move(dir) {
    const l = live(), k = l.indexOf(rows[cur]);
    focus(rows.indexOf(l[Math.max(0, Math.min(l.length - 1, k + dir))]));
  }
  function showTab(i) {
    lastTab = (i + TABS.length) % TABS.length;
    pages.forEach((p, k) => { p.hidden = k !== lastTab; });
    tabEls.forEach((b, k) => b.classList.toggle('on', k === lastTab));
    body.scrollTop = 0;
    focus(rows.indexOf(live()[0]), false);
  }

  function key(e) {
    if (e.ctrlKey || e.metaKey || e.altKey) return false;
    const r = rows[cur];
    switch (e.code) {
      case 'KeyW': case 'ArrowUp': move(-1); return true;
      case 'KeyS': case 'ArrowDown': move(1); return true;
      case 'KeyQ': showTab(lastTab - 1); return true;
      case 'KeyE': case 'Tab': showTab(lastTab + (e.shiftKey ? -1 : 1)); return true;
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
      rimSize: pick([-1, 0, 0, 1, 2]),
      tyreWidth: pick([0, 0, 10, 20, 30, 40]),
      tyreWall: pick(['black', 'black', 'black', 'line', 'white', 'wide']),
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
  showTab(lastTab);
  return { key, focus };
}
