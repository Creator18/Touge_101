import { RIM_STYLES, AERO_OPTIONS, MODELS } from './cars.js';

const DONOR_OPTIONS = [['own', 'Stock'], ...MODELS.map((m) => [m.id, m.name])];

// Tuning panel for a car. Calls onChange(config) whenever anything changes.
const FIELDS = [
  { section: 'Colours' },
  { key: 'paint', label: 'Paint', type: 'color' },
  { key: 'trim', label: 'Trim', type: 'color' },
  { key: 'rims', label: 'Rims', type: 'color' },
  { key: 'tyres', label: 'Tyres', type: 'color' },
  { section: 'Windows' },
  { key: 'windowTint', label: 'Tint colour', type: 'color' },
  { key: 'glassTint', label: 'Tint dark', type: 'range', min: 0, max: 0.95, step: 0.05 },
  { section: 'Lights' },
  { key: 'headlights', label: 'Brightness', type: 'range', min: 0, max: 5, step: 0.1 },
  { section: 'Stance' },
  { key: 'rideHeight', label: 'Ride height', type: 'range', min: -0.08, max: 0.15, step: 0.005 },
  { key: 'wheelScale', label: 'Wheel size', type: 'range', min: 0.85, max: 1.25, step: 0.01 },
  { key: 'track', label: 'Track width', type: 'range', min: -0.04, max: 0.15, step: 0.005 },
  { key: 'camber', label: 'Camber °', type: 'range', min: -10, max: 5, step: 0.5 },
  { section: 'Body swap' },
  { key: 'frontFrom', label: 'Front', type: 'select', options: DONOR_OPTIONS },
  { key: 'cabinFrom', label: 'Cabin', type: 'select', options: DONOR_OPTIONS },
  { key: 'rearFrom', label: 'Rear', type: 'select', options: DONOR_OPTIONS },
  { section: 'Parts' },
  { key: 'rimStyle', label: 'Rim style', type: 'select', options: RIM_STYLES },
  { key: 'spoiler', label: 'Spoiler', type: 'select', options: AERO_OPTIONS.spoiler },
  { key: 'hood', label: 'Hood', type: 'select', options: AERO_OPTIONS.hood },
  { key: 'splitter', label: 'Splitter', type: 'select', options: AERO_OPTIONS.splitter },
  { key: 'skirts', label: 'Side skirts', type: 'select', options: AERO_OPTIONS.skirts },
  { key: 'diffuser', label: 'Diffuser', type: 'select', options: AERO_OPTIONS.diffuser },
  { key: 'mirrors', label: 'Mirrors', type: 'select', options: AERO_OPTIONS.mirrors },
  { key: 'aeroFinish', label: 'Aero finish', type: 'select', options: ['carbon', 'paint'] },
  { section: 'Bodywork' },
  { key: 'widebody', label: 'Widebody', type: 'range', min: 0, max: 1, step: 0.05 },
  { key: 'frontBumper', label: 'Front bumper', type: 'range', min: 0, max: 0.2, step: 0.01 },
  { key: 'rearBumper', label: 'Rear bumper', type: 'range', min: 0, max: 0.2, step: 0.01 },
  { key: 'hoodBulge', label: 'Hood bulge', type: 'range', min: 0, max: 0.08, step: 0.005 },
  { key: 'roofChop', label: 'Roof chop', type: 'range', min: 0, max: 0.08, step: 0.005 },
  { section: 'Look' },
  { key: 'shading', label: 'Shading', type: 'select', options: ['cel', 'realistic'] },
  { key: 'outline', label: 'Outlines', type: 'checkbox' },
  { key: 'outlineWidth', label: 'Outline width', type: 'range', min: 0.002, max: 0.014, step: 0.001 },
  { key: 'edges', label: 'Ink lines', type: 'checkbox' },
];

const PAINTS = ['#6e0f1f', '#d62828', '#f2b705', '#1d6fd6', '#2a9d4b', '#f0f0f0', '#202020', '#ff6a00', '#7b2cbf'];

export function createGarage(container, config, defaults, onChange) {
  const inputs = {};
  container.innerHTML = '<b>Garage</b>';

  for (const f of FIELDS) {
    if (f.section) {
      container.insertAdjacentHTML('beforeend', `<div class="section">${f.section}</div>`);
      continue;
    }
    const row = document.createElement('label');
    row.className = 'row';
    const name = document.createElement('span');
    name.textContent = f.label;
    let input;
    if (f.type === 'select') {
      input = document.createElement('select');
      for (const o of f.options) input.add(Array.isArray(o) ? new Option(o[1], o[0]) : new Option(o, o));
    } else {
      input = document.createElement('input');
      input.type = f.type;
      if (f.type === 'range') Object.assign(input, { min: f.min, max: f.max, step: f.step });
    }
    const value = document.createElement('span');
    value.className = 'value';
    row.append(name, input, value);
    container.appendChild(row);

    const read = () => (f.type === 'checkbox' ? input.checked : f.type === 'range' ? Number(input.value) : input.value);
    input.addEventListener('input', () => {
      config[f.key] = read();
      show();
      onChange(config);
    });
    const show = () => { value.textContent = f.type === 'range' ? Number(config[f.key]).toFixed(f.step < 0.01 ? 3 : 2) : ''; };
    inputs[f.key] = { input, f, show };
  }

  const buttons = document.createElement('div');
  buttons.className = 'buttons';
  const reset = Object.assign(document.createElement('button'), { textContent: 'Reset' });
  const random = Object.assign(document.createElement('button'), { textContent: 'Random' });
  buttons.append(reset, random);
  container.appendChild(buttons);

  function sync() {
    for (const { input, f, show } of Object.values(inputs)) {
      if (f.type === 'checkbox') input.checked = config[f.key];
      else input.value = config[f.key];
      show();
    }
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
      rims: pick(['#8a8d91', '#202020', '#d4af37', '#f0f0f0', '#d62828']),
      windowTint: pick(['#2e4152', '#1f3d2b', '#4a3a1c', '#3a2d4f', '#333333', '#1c3f5c']),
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
}
