// Each car's own figures and the parts that can go on it.
//
//   buildSpec(id, config) → the full drive.js spec for that car with the parts in config
//   partsFor(id)          → [{ key, label, options: [[value, name], ...] }] for the garage
//   statsFor(id, config)  → { mass, hp, nm, front, layout, kgPerHp, ... } to show
//
// Stock figures are the real car's (kerb weight, weight split, power and torque and
// where they peak, redline, gear and final-drive ratios, drive layout); the upgrades
// are the swaps and kits really done to that car, each a fixed step: an engine tier
// is a whole engine spec, not a power slider. Everything the handling was tuned on
// (drive.js BASE: a 1550 kg car) is scaled to each car's own mass, so roll per g,
// brake and diff behaviour carry over and the differences that remain are the car's.
import { BASE_SPEC } from './drive.js';

const HP = 745.7; // W

// Engine tiers: { name, hp, at (rpm of peak power), nm, from, to (rpm span of peak
// torque), redline, kg (added mass), l: litres (a rotary at twice its chambers), turbo: [size, share of the
// torque made before the boost arrives], blown (belt-driven: no wait), second: rpm where a second turbo joins }.
// Common tier options for every car (their numbers below are per car).
const BRAKES = [['stock', 'Stock'], ['pads', 'Sport pads + lines'], ['bbk', 'Big brake kit'], ['race', 'Race (6-pot, 2-piece discs)']];
const BRAKE_GAIN = { stock: 1, pads: 1.1, bbk: 1.25, race: 1.4 };
const TYRES = [['stock', 'Stock'], ['sport', 'Sport (200 tw)'], ['semi', 'Semi-slick'], ['slick', 'Slick'], ['rain', 'Rain'], ['winter', 'Winter']];
const TYRE_GRIP = { sport: 1.04, semi: 1.12, slick: 1.2, rain: 0.97, winter: 0.87 }; // (stock: the car's own)
// Winter tyres go on every car by themselves while it is winter (index.html sets it; a setting turns it off).
export const SEASONAL = { winter: false };
const graded = (config) => (SEASONAL.winter ? 'winter' : pick(config, 'tyreGrade', TYRES));
const WEIGHT = [['stock', 'Stock'], ['light', 'Light (carbon bonnet, buckets)'], ['stripped', 'Stripped (no interior, cage)']];
const FINAL = [['short', 'Short'], ['stock', 'Stock'], ['long', 'Long']];
const FINAL_GAIN = { short: 1.12, stock: 1, long: 0.9 };
// Limited-slip diffs: preload (N·m) and lock-up per N·m of drive / of engine braking,
// at the 1550 kg the base was tuned on (scaled to each car's mass).
const DIFFS = {
  open: { name: 'Open', preload: 0, accel: 0.02, decel: 0 },
  helical: { name: 'Helical (Torsen)', preload: 0, accel: 0.19, decel: 0.17 },
  oneway: { name: '1-way LSD', preload: 60, accel: 0.35, decel: 0.01 },
  onehalf: { name: '1.5-way LSD', preload: 80, accel: 0.3, decel: 0.12 },
  twoway: { name: '2-way LSD', preload: 120, accel: 0.4, decel: 0.35 },
  active: { name: 'Active e-diff', preload: 70, accel: 0.32, decel: 0.1, live: true },
};

// d: drive layout; m: kerb kg; fw: front share; r: gear ratios; fd: final drive;
// grip: stock tyre (1 = the base's sports tyre); stagger: rear grip vs front (wider
// rears); brake: stock brakes vs the base's; cdA, clA: drag and downforce areas (m²);
// diff: stock diff, diffs: the ones that fit; split: AWD share to the front, couple:
// how hard the centre coupling holds the axles together (0..1);
// centre: one run by a computer (etss: the GT-R's, rear drive until it slips or launches; acd: the Evo's).
export const CARS = {
  'toyota-gt86': {
    d: 'RWD', m: 1250, fw: 0.53, r: [3.626, 2.188, 1.541, 1.213, 1.0, 0.767], fd: 4.1, grip: 0.92, stagger: 1, brake: 0.95, cdA: 0.61, clA: 0.1,
    diff: 'helical', diffs: ['open', 'helical', 'oneway', 'onehalf', 'twoway'], tyre: 'Michelin Primacy HP 215/45 R17',
    engines: [
      { name: 'FA20 2.0 flat-4', l: 2, hp: 200, at: 7000, nm: 205, from: 6400, to: 6600, redline: 7450 },
      { name: 'FA20 + headers & tune', l: 2, hp: 225, at: 7100, nm: 225, from: 4400, to: 6800, redline: 7450 },
      { name: 'FA20 supercharger kit', l: 2, hp: 300, at: 7000, nm: 300, from: 4000, to: 6600, redline: 7450, kg: 12, blown: true },
      { name: 'FA20 turbo kit', l: 2, hp: 360, at: 6500, nm: 420, from: 3800, to: 6000, redline: 7200, kg: 20, turbo: [1.4, 0.5] },
    ],
  },
  'ferrari-daytona-sp3': {
    d: 'RWD', m: 1570, fw: 0.42, r: [3.08, 2.19, 1.63, 1.29, 1.03, 0.84, 0.69], fd: 4.44, grip: 1.08, stagger: 1.15, brake: 1.2, cdA: 0.7, clA: 0.9,
    diff: 'active', diffs: ['active', 'onehalf', 'twoway'], tyre: 'Pirelli P Zero Corsa 265/30 R20 · 345/30 R21',
    engines: [
      { name: 'F140HC 6.5 V12', l: 6.5, hp: 829, at: 9250, nm: 697, from: 6000, to: 7250, redline: 9500 },
      { name: 'F140HC + track calibration', l: 6.5, hp: 860, at: 9300, nm: 715, from: 6000, to: 7300, redline: 9500 },
    ],
  },
  'alpine-a110': {
    d: 'RWD', m: 680, fw: 0.38, r: [3.61, 2.33, 1.61, 1.21, 0.97], fd: 4.375, grip: 0.82, stagger: 1.1, brake: 0.85, cdA: 0.55, clA: 0,
    diff: 'open', diffs: ['open', 'oneway', 'onehalf', 'twoway'], tyre: 'Michelin XAS 165 R13 front, 185/70 R13 rear (period)',
    engines: [
      { name: '1296 cc 1300G (Gordini)', l: 1.3, hp: 105, at: 6750, nm: 108, from: 5000, to: 5500, redline: 7200 },
      { name: '1565 cc 1600S', l: 1.57, hp: 138, at: 6000, nm: 144, from: 5000, to: 5000, redline: 7000 },
      { name: '1796 cc Group 4 (Mignotet)', l: 1.8, hp: 172, at: 7200, nm: 175, from: 5500, to: 5500, redline: 7600 },
    ],
  },
  'mazda-rx7': {
    d: 'RWD', m: 1280, fw: 0.5, r: [3.483, 2.015, 1.391, 1.0, 0.719], fd: 4.1, grip: 0.98, stagger: 1, brake: 1, cdA: 0.6, clA: 0.15,
    diff: 'helical', diffs: ['open', 'helical', 'oneway', 'onehalf', 'twoway'], tyre: 'Bridgestone Potenza 225/50 R16',
    engines: [
      { name: '13B-REW twin-turbo rotary', l: 2.6, hp: 280, at: 6500, nm: 314, from: 5000, to: 5000, redline: 8000, turbo: [1.2, 0.6], rotary: true, second: 4500 },
      { name: '13B-REW ported, intake & exhaust', l: 2.6, hp: 330, at: 7000, nm: 340, from: 5000, to: 6500, redline: 8000, turbo: [1.2, 0.6], rotary: true, second: 4500 },
      { name: '13B single turbo (T78)', l: 2.6, hp: 450, at: 7000, nm: 480, from: 5000, to: 6800, redline: 8500, kg: 10, turbo: [2, 0.45], rotary: true },
      { name: '20B three-rotor swap', l: 3.9, hp: 520, at: 7500, nm: 560, from: 5500, to: 7000, redline: 9000, kg: 30, turbo: [2, 0.45], rotary: true },
    ],
  },
  'lotus-elise': {
    d: 'RWD', m: 725, fw: 0.38, r: [3.17, 1.84, 1.31, 1.03, 0.76], fd: 3.94, grip: 1, stagger: 1.12, brake: 0.9, cdA: 0.6, clA: 0,
    diff: 'open', diffs: ['open', 'helical', 'oneway', 'onehalf', 'twoway'], tyre: 'Yokohama A539 185/55 R15 · 205/50 R16',
    engines: [
      { name: 'Rover K-series 1.8', l: 1.8, hp: 120, at: 5500, nm: 165, from: 3000, to: 3000, redline: 7000 },
      { name: 'K-series 1.8 VVC', l: 1.8, hp: 145, at: 7000, nm: 174, from: 4500, to: 4500, redline: 7200 },
      { name: 'Honda K20 swap', l: 2, hp: 220, at: 7800, nm: 206, from: 6500, to: 6500, redline: 8200, kg: 5 },
      { name: 'K20 supercharged', l: 2, hp: 300, at: 7800, nm: 280, from: 4500, to: 7000, redline: 8200, kg: 18, blown: true },
    ],
  },
  'porsche-cayman': {
    d: 'RWD', m: 1320, fw: 0.45, r: [3.31, 1.95, 1.41, 1.13, 0.95, 0.81], fd: 3.89, grip: 1.04, stagger: 1.12, brake: 1.1, cdA: 0.62, clA: 0.2,
    diff: 'oneway', diffs: ['open', 'oneway', 'onehalf', 'twoway', 'active'], tyre: 'Michelin Pilot Sport 235/40 R19 · 265/40 R19',
    engines: [
      { name: '3.4 flat-6 (981 S)', l: 3.4, hp: 325, at: 7400, nm: 370, from: 4500, to: 5800, redline: 7800 },
      { name: 'GTS power kit', l: 3.4, hp: 340, at: 7400, nm: 380, from: 4750, to: 5800, redline: 7800 },
      { name: '3.8 flat-6 (GT4) swap', l: 3.8, hp: 385, at: 7400, nm: 420, from: 4750, to: 6000, redline: 7800, kg: 15 },
      { name: '3.8 Clubsport, headers', l: 3.8, hp: 425, at: 7600, nm: 440, from: 5000, to: 6250, redline: 8000, kg: 15 },
    ],
  },
  'nissan-idx': {
    d: 'RWD', m: 1200, fw: 0.53, r: [3.626, 2.188, 1.541, 1.213, 1.0, 0.767], fd: 4.1, grip: 1, stagger: 1.08, brake: 1, cdA: 0.62, clA: 0.15,
    diff: 'helical', diffs: ['open', 'helical', 'oneway', 'onehalf', 'twoway'], tyre: '225/40 R19 · 245/40 R19 (concept)',
    engines: [
      { name: '1.6 DIG-T (concept)', l: 1.6, hp: 200, at: 5600, nm: 250, from: 2000, to: 5200, redline: 6600, turbo: [1, 0.5] },
      { name: 'SR20DET (S15) swap', l: 2, hp: 250, at: 6400, nm: 275, from: 4800, to: 4800, redline: 7500, kg: 15, turbo: [1.2, 0.5] },
      { name: 'SR20DET big turbo', l: 2, hp: 380, at: 7000, nm: 420, from: 4500, to: 6500, redline: 7800, kg: 20, turbo: [2, 0.45] },
    ],
  },
  'ferrari-f599': {
    d: 'RWD', m: 1690, fw: 0.47, r: [3.15, 2.18, 1.57, 1.19, 0.94, 0.76], fd: 4.18, grip: 1.05, stagger: 1.12, brake: 1.15, cdA: 0.67, clA: 0.3,
    diff: 'active', diffs: ['active', 'onehalf', 'twoway'], tyre: 'Pirelli P Zero 245/40 R19 · 305/35 R20',
    engines: [
      { name: 'F140C 6.0 V12', l: 6, hp: 612, at: 7600, nm: 608, from: 5600, to: 5600, redline: 8400 },
      { name: 'F140FE (599 GTO spec)', l: 6, hp: 661, at: 8250, nm: 620, from: 6500, to: 6500, redline: 8650 },
      { name: 'Novitec twin supercharger', l: 6, hp: 888, at: 7300, nm: 820, from: 5800, to: 6500, redline: 8400, kg: 25, blown: true },
    ],
  },
  'corvette-stingray': {
    d: 'RWD', m: 1496, fw: 0.5, r: [2.97, 2.07, 1.43, 1.0, 0.71, 0.57, 0.48], fd: 3.42, grip: 1.04, stagger: 1.12, brake: 1.05, cdA: 0.65, clA: 0.25,
    diff: 'active', diffs: ['open', 'oneway', 'onehalf', 'twoway', 'active'], tyre: 'Michelin Pilot Super Sport 245/35 R19 · 285/30 R20',
    engines: [
      { name: 'LT1 6.2 V8', l: 6.2, hp: 455, at: 6000, nm: 624, from: 4600, to: 4600, redline: 6600 },
      { name: 'LT1 cam & headers', l: 6.2, hp: 520, at: 6400, nm: 650, from: 4800, to: 5200, redline: 6800 },
      { name: 'LT4 supercharged (Z06) swap', l: 6.2, hp: 650, at: 6400, nm: 881, from: 3600, to: 4400, redline: 6600, kg: 30, blown: true },
      { name: 'LT4 pulley & tune', l: 6.2, hp: 750, at: 6500, nm: 950, from: 3800, to: 4800, redline: 6600, kg: 30, blown: true },
    ],
  },
  'porsche-panamera': {
    d: 'AWD', split: 0.35, couple: 0.5, m: 1995, fw: 0.54, r: [5.97, 3.24, 2.08, 1.42, 1.05, 0.84, 0.68, 0.53], fd: 2.86, grip: 1.02, stagger: 1.1, brake: 1.05, cdA: 0.7, clA: 0.1,
    diff: 'active', diffs: ['open', 'onehalf', 'active'], tyre: 'Pirelli P Zero 275/40 R20 · 315/35 R20',
    engines: [
      { name: '2.9 V6 twin-turbo (4S)', l: 2.9, hp: 440, at: 6000, nm: 550, from: 1750, to: 5500, redline: 6800, turbo: [1, 0.5] },
      { name: '4S power kit', l: 2.9, hp: 480, at: 6000, nm: 600, from: 1900, to: 5500, redline: 6800, turbo: [1, 0.5] },
      { name: '4.0 V8 twin-turbo (Turbo) swap', l: 4, hp: 550, at: 5750, nm: 770, from: 1960, to: 4500, redline: 6800, kg: 30, turbo: [1, 0.5] },
      { name: '4.0 V8, Turbo S tune', l: 4, hp: 630, at: 6000, nm: 820, from: 2300, to: 4500, redline: 6800, kg: 30, turbo: [1.1, 0.5] },
    ],
  },
  'honda-civic-type-r': {
    d: 'FWD', m: 1380, fw: 0.62, r: [3.625, 2.115, 1.529, 1.125, 0.911, 0.734], fd: 4.111, grip: 1.02, stagger: 1, brake: 1.05, cdA: 0.68, clA: 0.2,
    diff: 'helical', diffs: ['open', 'helical', 'oneway', 'twoway'], tyre: 'Continental SportContact 6 245/30 R20',
    engines: [
      { name: 'K20C1 2.0 turbo', l: 2, hp: 320, at: 6500, nm: 400, from: 2500, to: 4500, redline: 7000, turbo: [1, 0.5] },
      { name: 'K20C1 + Hondata, intake', l: 2, hp: 360, at: 6500, nm: 460, from: 2800, to: 4800, redline: 7000, turbo: [1, 0.5] },
      { name: 'K20C1 big turbo kit', l: 2, hp: 450, at: 6800, nm: 520, from: 3800, to: 6000, redline: 7400, kg: 10, turbo: [2, 0.45] },
    ],
  },
  'nissan-gtr': {
    d: 'AWD', split: 0.02, centre: 'etss', m: 1752, fw: 0.54, r: [4.056, 2.301, 1.595, 1.248, 1.001, 0.796], fd: 3.7, grip: 1.04, stagger: 1.08, brake: 1.15, cdA: 0.6, clA: 0.3,
    diff: 'onehalf', diffs: ['open', 'oneway', 'onehalf', 'twoway'], tyre: 'Dunlop SP Sport Maxx GT 255/40 R20 · 285/35 R20',
    engines: [
      { name: 'VR38DETT 3.8 V6 twin-turbo', l: 3.8, hp: 570, at: 6800, nm: 637, from: 3300, to: 5800, redline: 7100, turbo: [1.1, 0.5] },
      { name: 'Stage 1: ECU, downpipes', l: 3.8, hp: 640, at: 6800, nm: 760, from: 3500, to: 5800, redline: 7100, turbo: [1.1, 0.5] },
      { name: 'Stage 2: NISMO GT3 turbos', l: 3.8, hp: 750, at: 6800, nm: 820, from: 3800, to: 6000, redline: 7100, kg: 5, turbo: [1.5, 0.45] },
      { name: 'Stage 4: big turbos, built block', l: 3.8, hp: 1000, at: 7000, nm: 1050, from: 4300, to: 6500, redline: 7600, kg: 15, turbo: [2, 0.45] },
    ],
  },
  'dodge-viper': {
    d: 'RWD', m: 1520, fw: 0.49, r: [2.26, 1.58, 1.19, 1.0, 0.77, 0.63], fd: 3.55, grip: 1.1, stagger: 1.12, brake: 1.2, cdA: 0.75, clA: 0.9,
    diff: 'onehalf', diffs: ['open', 'oneway', 'onehalf', 'twoway'], tyre: 'Kumho Ecsta V720 295/25 R19 · 355/30 R19 (ACR)',
    engines: [
      { name: '8.4 V10', l: 8.4, hp: 645, at: 6200, nm: 813, from: 5000, to: 5000, redline: 6400 },
      { name: '8.4 V10 cold air & tune', l: 8.4, hp: 680, at: 6300, nm: 840, from: 4800, to: 5200, redline: 6500 },
      { name: 'Twin-turbo kit (Hennessey)', l: 8.4, hp: 1000, at: 6200, nm: 1150, from: 4000, to: 5200, redline: 6500, kg: 25, turbo: [1.5, 0.5] },
    ],
  },
  'mitsubishi-evo': {
    d: 'AWD', split: 0.5, centre: 'acd', m: 1560, fw: 0.6, r: [2.857, 1.95, 1.444, 1.096, 0.761], fd: 4.687, grip: 1, stagger: 1, brake: 1.05, cdA: 0.7, clA: 0.15,
    diff: 'active', diffs: ['open', 'oneway', 'onehalf', 'active'], tyre: 'Yokohama Advan A13 245/40 R18',
    engines: [
      { name: '4B11T 2.0 turbo', l: 2, hp: 295, at: 6500, nm: 407, from: 3000, to: 4500, redline: 7000, turbo: [1.3, 0.5] },
      { name: 'FQ-330 tune', l: 2, hp: 330, at: 6500, nm: 437, from: 3200, to: 4500, redline: 7000, turbo: [1.3, 0.5] },
      { name: 'FQ-400 (stage 2)', l: 2, hp: 403, at: 6500, nm: 525, from: 3500, to: 5000, redline: 7000, turbo: [1.6, 0.5] },
      { name: '4B11 built, big turbo', l: 2, hp: 500, at: 7000, nm: 600, from: 4300, to: 6000, redline: 7500, kg: 10, turbo: [2, 0.45] },
    ],
  },
  'toyota-ae86': {
    d: 'RWD', m: 940, fw: 0.53, r: [3.587, 2.022, 1.384, 1.0, 0.861], fd: 4.3, grip: 0.86, stagger: 1, brake: 0.85, cdA: 0.6, clA: 0,
    diff: 'open', diffs: ['open', 'oneway', 'onehalf', 'twoway'], tyre: 'Bridgestone 185/60 R14 (period)',
    engines: [
      { name: '4A-GE 1.6 16V', l: 1.6, hp: 128, at: 6600, nm: 149, from: 5200, to: 5200, redline: 7600 },
      { name: '4A-GE 20V Silvertop', l: 1.6, hp: 158, at: 7400, nm: 162, from: 5200, to: 5600, redline: 8000 },
      { name: '4A-GE 20V Blacktop, ITBs', l: 1.6, hp: 185, at: 7800, nm: 180, from: 6000, to: 6400, redline: 8400 },
      { name: '4A-GE turbo kit', l: 1.6, hp: 240, at: 7000, nm: 260, from: 4800, to: 6000, redline: 7600, kg: 12, turbo: [1.4, 0.5] },
    ],
  },
  'toyota-supra': {
    d: 'RWD', m: 1520, fw: 0.5, r: [5.25, 3.36, 2.17, 1.72, 1.32, 1.0, 0.82, 0.64], fd: 3.15, grip: 1.04, stagger: 1.1, brake: 1.05, cdA: 0.65, clA: 0.15,
    diff: 'active', diffs: ['open', 'oneway', 'onehalf', 'twoway', 'active'], tyre: 'Michelin Pilot Super Sport 255/35 R19 · 275/35 R19',
    engines: [
      { name: 'B58 3.0 straight-6 turbo', l: 3, hp: 340, at: 6000, nm: 500, from: 1600, to: 4500, redline: 7000, turbo: [1, 0.5] },
      { name: 'B58 (2021 update)', l: 3, hp: 382, at: 6000, nm: 500, from: 1800, to: 5000, redline: 7000, turbo: [1, 0.5] },
      { name: 'Stage 2: tune, downpipe', l: 3, hp: 450, at: 6000, nm: 650, from: 2500, to: 5000, redline: 7000, turbo: [1, 0.5] },
      { name: 'Big turbo (Pure 800)', l: 3, hp: 650, at: 6800, nm: 750, from: 4000, to: 6200, redline: 7400, kg: 8, turbo: [2, 0.45] },
    ],
  },
  'suzuki-carry-truck': {
    d: 'RWD', m: 590, fw: 0.58, r: [3.818, 2.294, 1.500, 1.0], fd: 5.125, grip: 0.74, stagger: 1, brake: 0.7, cdA: 0.9, clA: 0,
    diff: 'open', diffs: ['open', 'oneway', 'onehalf', 'twoway'], tyre: '5.00-12 4PR LT bias (period)',
    engines: [
      { name: 'F5A 543 cc 3-cyl', l: 0.54, hp: 28, at: 5500, nm: 39, from: 3500, to: 3500, redline: 6000 },
      { name: 'F6A 657 cc swap', l: 0.66, hp: 42, at: 6000, nm: 57, from: 3500, to: 3500, redline: 6500, kg: 5 },
      { name: 'F6A turbo swap (Jimny JA11)', l: 0.66, hp: 64, at: 6000, nm: 88, from: 3500, to: 4000, redline: 6800, kg: 15, turbo: [1, 0.6] },
      { name: 'F6A turbo, big turbo & ECU', l: 0.66, hp: 100, at: 7000, nm: 120, from: 4300, to: 5500, redline: 7500, kg: 20, turbo: [1.6, 0.5] },
    ],
  },
  'suzuki-carry-van': {
    d: 'RWD', m: 780, fw: 0.55, r: [3.652, 2.200, 1.425, 1.0, 0.865], fd: 5.375, grip: 0.78, stagger: 1, brake: 0.75, cdA: 0.95, clA: 0,
    diff: 'open', diffs: ['open', 'oneway', 'onehalf', 'twoway'], tyre: '145R12 6PR LT',
    engines: [
      { name: 'F6A 657 cc 3-cyl', l: 0.66, hp: 42, at: 6000, nm: 57, from: 3500, to: 3500, redline: 6500 },
      { name: 'F6A turbo (Every turbo)', l: 0.66, hp: 64, at: 6000, nm: 85, from: 3500, to: 4000, redline: 6800, kg: 12, turbo: [1, 0.6] },
      { name: 'F6A twin-cam turbo (Alto Works) swap', l: 0.66, hp: 64, at: 6500, nm: 103, from: 4000, to: 4500, redline: 7500, kg: 15, turbo: [1, 0.6] },
      { name: 'K6A turbo, boost-up & ECU', l: 0.66, hp: 95, at: 6800, nm: 135, from: 3800, to: 5000, redline: 7500, kg: 15, turbo: [1.2, 0.55] },
    ],
  },
  'ford-mustang-67': {
    d: 'RWD', m: 1340, fw: 0.56, r: [2.78, 1.93, 1.36, 1.0], fd: 3.25, grip: 0.8, stagger: 1, brake: 0.85, cdA: 0.78, clA: 0,
    diff: 'open', diffs: ['open', 'helical', 'oneway', 'onehalf', 'twoway'], tyre: 'Firestone Wide Oval F70-14 (period)',
    engines: [
      { name: '289 V8 4V (C-code)', l: 4.7, hp: 225, at: 4800, nm: 414, from: 3200, to: 3200, redline: 5500 },
      { name: '390 GT V8 (S-code)', l: 6.4, hp: 320, at: 4800, nm: 579, from: 3200, to: 3200, redline: 5500, kg: 45 },
      { name: '428 Police Interceptor (Shelby GT500)', l: 7, hp: 355, at: 5400, nm: 569, from: 3200, to: 3200, redline: 5800, kg: 50 },
      { name: 'Coyote 5.0 crate swap (restomod)', l: 5, hp: 460, at: 7000, nm: 569, from: 4600, to: 4600, redline: 7500, kg: 20 },
    ],
  },
  'ford-mustang-hoonicorn': {
    d: 'AWD', split: 0.4, couple: 0.6, m: 1360, fw: 0.52, r: [2.92, 2.11, 1.65, 1.36, 1.14, 0.97], fd: 4.1, grip: 1.12, stagger: 1, brake: 1.2, cdA: 0.85, clA: 0.6,
    diff: 'twoway', diffs: ['oneway', 'onehalf', 'twoway'], tyre: 'Toyo Proxes R888R 295/35 R18',
    engines: [
      { name: 'Roush Yates 410 V8 twin-turbo, methanol (V2)', l: 6.7, hp: 1400, at: 7000, nm: 1695, from: 4800, to: 6200, redline: 7800, turbo: [1.5, 0.5] },
      { name: 'Roush Yates 410 V8, NA (V1, 2014)', l: 6.7, hp: 845, at: 8000, nm: 976, from: 6200, to: 6200, redline: 8500 },
    ],
  },
  'audi-r8': {
    d: 'AWD', split: 0.15, couple: 0.35, m: 1560, fw: 0.44, r: [4.373, 2.709, 1.878, 1.411, 1.126, 0.928], fd: 3.462, grip: 1.04, stagger: 1.12, brake: 1.1, cdA: 0.68, clA: 0.15,
    diff: 'onehalf', diffs: ['open', 'oneway', 'onehalf', 'twoway'], tyre: 'Pirelli P Zero 235/35 R19 · 295/30 R19',
    engines: [
      { name: '4.2 FSI V8', l: 4.2, hp: 414, at: 7800, nm: 430, from: 4500, to: 6000, redline: 8250 },
      { name: '4.2 FSI ECU & exhaust', l: 4.2, hp: 445, at: 7900, nm: 455, from: 4500, to: 6200, redline: 8250 },
      { name: '4.2 FSI supercharger kit', l: 4.2, hp: 560, at: 7500, nm: 540, from: 4500, to: 6500, redline: 8250, kg: 20, blown: true },
    ],
  },
  'corvette-c7': {
    d: 'RWD', m: 1496, fw: 0.5, r: [2.29, 1.61, 1.21, 1.0, 0.85, 0.71, 0.57], fd: 3.73, grip: 1.06, stagger: 1.12, brake: 1.1, cdA: 0.62, clA: 0.25,
    diff: 'active', diffs: ['open', 'oneway', 'onehalf', 'twoway', 'active'], tyre: 'Michelin Pilot Super Sport 245/35 R19 · 285/30 R20 (Z51)',
    engines: [
      { name: 'LT1 6.2 V8 (performance exhaust)', l: 6.2, hp: 460, at: 6000, nm: 630, from: 4600, to: 4600, redline: 6600 },
      { name: 'LT1 intake, headers & tune', l: 6.2, hp: 500, at: 6200, nm: 670, from: 4600, to: 5000, redline: 6600 },
      { name: 'LT1 cam & headers', l: 6.2, hp: 540, at: 6500, nm: 690, from: 4800, to: 5400, redline: 6900 },
      { name: 'LT1 ProCharger', l: 6.2, hp: 650, at: 6400, nm: 800, from: 4500, to: 5500, redline: 6800, kg: 18, blown: true },
    ],
  },
  'koenigsegg-jesko': {
    d: 'RWD', m: 1420, fw: 0.44, r: [3.81, 3.24, 2.76, 2.35, 2.0, 1.7, 1.45, 1.23, 1.04], fd: 3.4, grip: 1.12, stagger: 1.15, brake: 1.3, cdA: 0.78, clA: 2.2,
    diff: 'active', diffs: ['active', 'onehalf', 'twoway'], tyre: 'Michelin Pilot Sport Cup 2 R 265/35 R20 · 325/30 R21',
    engines: [
      { name: '5.0 V8 twin-turbo (95 RON)', l: 5, hp: 1280, at: 7800, nm: 1000, from: 2700, to: 6000, redline: 8500, turbo: [1.3, 0.5] },
      { name: '5.0 V8 twin-turbo on E85', l: 5, hp: 1600, at: 7800, nm: 1500, from: 5100, to: 5100, redline: 8500, turbo: [1.3, 0.5] },
    ],
  },
  'ferrari-488-gt3': {
    d: 'RWD', m: 1260, fw: 0.42, r: [2.55, 2.0, 1.65, 1.4, 1.19, 1.0], fd: 3.46, grip: 1.2, stagger: 1.05, brake: 1.35, cdA: 0.85, clA: 1.8,
    diff: 'onehalf', diffs: ['oneway', 'onehalf', 'twoway'], tyre: 'Pirelli P Zero DHD slick 300/680 R18 · 310/710 R18',
    engines: [
      { name: 'F154CB 3.9 V8 twin-turbo (GT3 BoP)', l: 3.9, hp: 550, at: 6750, nm: 650, from: 3500, to: 6000, redline: 7250, turbo: [1.1, 0.5] },
      { name: 'BoP relief (more boost)', l: 3.9, hp: 580, at: 6750, nm: 690, from: 3500, to: 6000, redline: 7250, turbo: [1.1, 0.5] },
      { name: 'Unrestricted (no BoP)', l: 3.9, hp: 620, at: 7000, nm: 730, from: 3800, to: 6250, redline: 7500, turbo: [1.1, 0.5] },
    ],
  },
  'mercedes-amg-gt3': {
    d: 'RWD', m: 1285, fw: 0.47, r: [2.72, 2.11, 1.73, 1.46, 1.21, 1.0], fd: 3.38, grip: 1.2, stagger: 1.05, brake: 1.35, cdA: 0.85, clA: 1.8,
    diff: 'onehalf', diffs: ['oneway', 'onehalf', 'twoway'], tyre: 'Pirelli P Zero DHD slick 30/68-18 · 31/71-18',
    engines: [
      { name: 'M159 6.2 V8 (GT3 BoP)', l: 6.2, hp: 520, at: 6250, nm: 600, from: 4500, to: 5500, redline: 7200 },
      { name: 'BoP relief (bigger restrictor)', l: 6.2, hp: 550, at: 6500, nm: 630, from: 4500, to: 5750, redline: 7200 },
      { name: 'Unrestricted (no BoP)', l: 6.2, hp: 600, at: 7000, nm: 660, from: 4750, to: 6000, redline: 7500 },
    ],
  },
  'toyota-gr86': {
    d: 'RWD', m: 1275, fw: 0.53, r: [3.626, 2.188, 1.541, 1.213, 1.0, 0.767], fd: 4.3, grip: 0.98, stagger: 1, brake: 1, cdA: 0.61, clA: 0.1,
    diff: 'helical', diffs: ['open', 'helical', 'oneway', 'onehalf', 'twoway'], tyre: 'Michelin Pilot Sport 4 215/40 R18',
    engines: [
      { name: 'FA24 2.4 flat-4', l: 2.4, hp: 231, at: 7000, nm: 250, from: 3700, to: 3700, redline: 7400 },
      { name: 'FA24 + headers & tune', l: 2.4, hp: 255, at: 7200, nm: 270, from: 3800, to: 6400, redline: 7600 },
      { name: 'FA24 supercharger kit', l: 2.4, hp: 330, at: 7000, nm: 330, from: 4000, to: 6500, redline: 7500, kg: 12, blown: true },
      { name: 'FA24 turbo kit', l: 2.4, hp: 400, at: 6500, nm: 450, from: 3800, to: 6000, redline: 7400, kg: 20, turbo: [1.4, 0.5] },
    ],
  },
  'toyota-gr86-widebody': {
    // the GR86 on a wide-body kit: carbon bonnet, roof and wing, wider tyres, big brakes, downforce
    d: 'RWD', m: 1240, fw: 0.53, r: [3.626, 2.188, 1.541, 1.213, 1.0, 0.767], fd: 4.3, grip: 1.1, stagger: 1.04, brake: 1.2, cdA: 0.72, clA: 0.5,
    diff: 'onehalf', diffs: ['open', 'helical', 'oneway', 'onehalf', 'twoway'], tyre: 'Yokohama Advan A052 265/35 R18 · 275/35 R18',
    engines: [
      { name: 'FA24 2.4 flat-4', l: 2.4, hp: 231, at: 7000, nm: 250, from: 3700, to: 3700, redline: 7400 },
      { name: 'FA24 + headers & tune', l: 2.4, hp: 255, at: 7200, nm: 270, from: 3800, to: 6400, redline: 7600 },
      { name: 'FA24 supercharger kit', l: 2.4, hp: 330, at: 7000, nm: 330, from: 4000, to: 6500, redline: 7500, kg: 12, blown: true },
      { name: 'FA24 turbo kit', l: 2.4, hp: 400, at: 6500, nm: 450, from: 3800, to: 6000, redline: 7400, kg: 20, turbo: [1.4, 0.5] },
    ],
  },
  'porsche-911-996': {
    d: 'RWD', m: 1320, fw: 0.38, r: [3.82, 2.2, 1.52, 1.22, 1.02, 0.84], fd: 3.44, grip: 0.96, stagger: 1.15, brake: 1, cdA: 0.58, clA: 0.05,
    diff: 'open', diffs: ['open', 'oneway', 'onehalf', 'twoway'], tyre: 'Michelin Pilot Sport 205/50 ZR17 · 255/40 ZR17',
    engines: [
      { name: 'M96/01 3.4 flat-6', l: 3.4, hp: 296, at: 6800, nm: 350, from: 4600, to: 4600, redline: 7300 },
      { name: 'M96/03 3.6 (996.2) swap', l: 3.6, hp: 316, at: 6800, nm: 370, from: 4250, to: 4250, redline: 7300, kg: 5 },
      { name: '3.8 stroker, cams, headers', l: 3.8, hp: 360, at: 7000, nm: 410, from: 4500, to: 5500, redline: 7400, kg: 5 },
      { name: 'Mezger 3.6 (GT3) swap', l: 3.6, hp: 355, at: 7200, nm: 370, from: 5000, to: 5000, redline: 7800, kg: 10 },
    ],
  },
  'honda-nsx-r': {
    d: 'RWD', m: 1270, fw: 0.42, r: [3.066, 1.956, 1.428, 1.125, 0.914, 0.717], fd: 4.235, grip: 1.0, stagger: 1.1, brake: 1.05, cdA: 0.6, clA: 0.25,
    diff: 'onehalf', diffs: ['open', 'oneway', 'onehalf', 'twoway'], tyre: 'Bridgestone Potenza RE070 215/45 R16 · 255/40 R17',
    engines: [
      { name: 'C32B 3.2 V6 VTEC', l: 3.2, hp: 290, at: 7300, nm: 304, from: 5300, to: 5300, redline: 8000 },
      { name: 'C32B + ITBs, headers & tune', l: 3.2, hp: 320, at: 7800, nm: 320, from: 5500, to: 6500, redline: 8300 },
      { name: 'C32B supercharger kit', l: 3.2, hp: 400, at: 7500, nm: 390, from: 4500, to: 6500, redline: 8000, kg: 15, blown: true },
      { name: 'C32B twin-turbo', l: 3.2, hp: 480, at: 7000, nm: 480, from: 4500, to: 6000, redline: 7800, kg: 25, turbo: [1.4, 0.5] },
    ],
  },
  'ford-focus-rs': {
    d: 'AWD', split: 0.45, couple: 0.5, m: 1530, fw: 0.59, r: [3.23, 2.1, 1.49, 1.0, 0.86, 0.69], fd: 4.06, grip: 1.0, stagger: 1, brake: 1.05, cdA: 0.72, clA: 0.15,
    diff: 'active', diffs: ['open', 'oneway', 'onehalf', 'active'], tyre: 'Michelin Pilot Sport 4S 235/35 R19',
    engines: [
      { name: 'EcoBoost 2.3 turbo', l: 2.3, hp: 350, at: 6000, nm: 440, from: 2000, to: 4500, redline: 6800, turbo: [1, 0.5] },
      { name: 'EcoBoost + intake, downpipe & tune', l: 2.3, hp: 400, at: 6000, nm: 540, from: 2500, to: 4500, redline: 6800, turbo: [1, 0.5] },
      { name: 'EcoBoost hybrid turbo', l: 2.3, hp: 480, at: 6500, nm: 600, from: 3000, to: 5000, redline: 7000, kg: 5, turbo: [1.4, 0.5] },
    ],
  },
  'nissan-fairlady-z-s30': {
    d: 'RWD', m: 1150, fw: 0.53, r: [3.321, 2.077, 1.308, 1.0, 0.864], fd: 3.7, grip: 0.82, stagger: 1, brake: 0.8, cdA: 0.75, clA: 0,
    diff: 'open', diffs: ['open', 'oneway', 'onehalf', 'twoway'], tyre: 'Bridgestone 195/70 HR14',
    engines: [
      { name: 'L28E 2.8 straight-6', l: 2.8, hp: 150, at: 5200, nm: 221, from: 4000, to: 4000, redline: 6000 },
      { name: 'L28 triple Webers, cam & headers', l: 2.8, hp: 220, at: 6800, nm: 260, from: 4800, to: 5500, redline: 7200 },
      { name: 'L28 3.1 stroker race build', l: 3.1, hp: 280, at: 7500, nm: 300, from: 5500, to: 6500, redline: 8000 },
      { name: 'RB26 swap', l: 2.6, hp: 330, at: 6800, nm: 370, from: 4400, to: 5500, redline: 7600, kg: 40, turbo: [1.2, 0.5] },
    ],
  },
  'alfa-romeo-4c': {
    // carbon tub, mid-engine, 6-speed twin-clutch; staggered tyres
    d: 'RWD', m: 1100, fw: 0.4, r: [3.82, 2.37, 1.65, 1.18, 0.91, 0.72], fd: 3.55, grip: 1.0, stagger: 1.12, brake: 1.05, cdA: 0.62, clA: 0.1,
    diff: 'open', diffs: ['open', 'oneway', 'onehalf', 'twoway'], tyre: 'Pirelli P Zero 205/45 R17 · 235/40 R18',
    engines: [
      { name: '1750 TBi 1.75 turbo', l: 1.75, hp: 240, at: 6000, nm: 350, from: 2200, to: 4250, redline: 6500, turbo: [1, 0.5] },
      { name: '1750 TBi + intake, exhaust & tune', l: 1.75, hp: 280, at: 6000, nm: 400, from: 2500, to: 4500, redline: 6800, turbo: [1, 0.5] },
      { name: '1750 TBi hybrid turbo', l: 1.75, hp: 340, at: 6500, nm: 430, from: 3000, to: 5000, redline: 7000, kg: 5, turbo: [1.4, 0.5] },
    ],
  },
  'honda-s2000': {
    // front-mid engine behind the axle, 50:50, Torsen LSD, 6-speed manual (final drive 4.1 × the box's own 1.16 reduction)
    d: 'RWD', m: 1260, fw: 0.5, r: [3.133, 2.045, 1.481, 1.161, 0.971, 0.811], fd: 4.756, grip: 0.98, stagger: 1.1, brake: 1, cdA: 0.6, clA: 0,
    diff: 'onehalf', diffs: ['open', 'oneway', 'onehalf', 'twoway'], tyre: 'Bridgestone Potenza S-02 205/55 R16 · 225/50 R16',
    engines: [
      { name: 'F20C 2.0 VTEC', l: 2, hp: 240, at: 8300, nm: 208, from: 7500, to: 7500, redline: 9000 },
      { name: 'F20C + intake, header & tune', l: 2, hp: 265, at: 8500, nm: 220, from: 7500, to: 7800, redline: 9200 },
      { name: 'F22C1 2.2 (AP2) swap', l: 2.2, hp: 240, at: 7800, nm: 220, from: 6500, to: 6500, redline: 8200 },
      { name: 'F20C turbo kit', l: 2, hp: 360, at: 7500, nm: 340, from: 4500, to: 7000, redline: 8500, kg: 15, turbo: [1.4, 0.5] },
    ],
  },
  'mclaren-765lt': {
    // carbon tub, mid-engine, 7-speed twin-clutch; Trofeo R semi-slicks. The real car's open diff
    // leans on brake steer, which isn't modelled: open spins it (lab: held β47°, lift β29°), so a
    // 1.5-way stands in by default. Brakes 1.2 (1.3 locked the fronts for 0.05 s).
    d: 'RWD', m: 1339, fw: 0.42, r: [3.98, 2.61, 1.91, 1.48, 1.16, 0.91, 0.69], fd: 3.8, grip: 1.12, stagger: 1.15, brake: 1.2, cdA: 0.72, clA: 0.9,
    diff: 'onehalf', diffs: ['open', 'onehalf', 'twoway'], tyre: 'Pirelli P Zero Trofeo R 245/35 R19 · 305/30 R20',
    engines: [
      { name: 'M840T 4.0 V8 twin-turbo', l: 4, hp: 745, at: 7500, nm: 800, from: 5000, to: 6000, redline: 8500, turbo: [1.1, 0.5] },
      { name: 'M840T + tune & downpipes', l: 4, hp: 820, at: 7500, nm: 880, from: 4500, to: 6500, redline: 8500, turbo: [1.1, 0.5] },
    ],
  },
  'w-motors-lykan': {
    // carbon body, Ruf flat six behind the seats, 7-speed twin clutch (the 997 Turbo's own ratios: W Motors gives none)
    d: 'RWD', m: 1400, fw: 0.42, r: [3.91, 2.29, 1.58, 1.18, 0.94, 0.79, 0.62], fd: 3.44, grip: 1.08, stagger: 1.15, brake: 1.2, cdA: 0.7, clA: 0.05,
    diff: 'onehalf', diffs: ['open', 'onehalf', 'twoway', 'active'], tyre: 'Pirelli P Zero 255/35 R19 · 335/30 R20',
    engines: [
      { name: 'Ruf 3.75 flat-6 twin-turbo', l: 3.75, hp: 740, at: 7100, nm: 960, from: 4000, to: 4500, redline: 7500, turbo: [1.4, 0.45] },
      { name: 'Ruf 3.75 Clubsport tune', l: 3.75, hp: 766, at: 7100, nm: 980, from: 4000, to: 4700, redline: 7500, turbo: [1.4, 0.45] },
      { name: 'Ruf 3.75, bigger turbos', l: 3.75, hp: 900, at: 7200, nm: 1050, from: 4500, to: 5500, redline: 7600, kg: 5, turbo: [1.7, 0.4] },
    ],
  },
  'bugatti-atlantic': {
    // front-mid V8 and a transaxle, as shown; no figures were given for the engine, so it has the VW group's 4.0 of that year
    // and the AMG GT's gears
    d: 'RWD', m: 1650, fw: 0.47, r: [3.40, 2.19, 1.63, 1.29, 1.03, 0.84, 0.63], fd: 3.67, grip: 1.06, stagger: 1.12, brake: 1.2, cdA: 0.7, clA: 0.1,
    diff: 'active', diffs: ['active', 'onehalf', 'twoway'], tyre: 'Michelin Pilot Super Sport 265/35 R20 · 305/30 R21',
    engines: [
      { name: '4.0 V8 twin-turbo', l: 4, hp: 542, at: 5900, nm: 770, from: 1960, to: 4500, redline: 6800, turbo: [1.1, 0.5] },
      { name: '4.0 V8 (Turbo S tune)', l: 4, hp: 621, at: 6000, nm: 820, from: 2300, to: 5000, redline: 6800, turbo: [1.2, 0.5] },
      { name: '4.0 V8 stage 2', l: 4, hp: 685, at: 6100, nm: 991, from: 2800, to: 4700, redline: 6800, turbo: [1.3, 0.45] },
      { name: '4.0 V8, bigger turbos', l: 4, hp: 800, at: 6500, nm: 1050, from: 3500, to: 5200, redline: 7000, kg: 5, turbo: [1.6, 0.42] },
    ],
  },
  'dodge-challenger-hellcat': {
    // supercharged V8, six-speed Tremec by hand, plate LSD; wide body and wide tyres
    d: 'RWD', m: 2038, fw: 0.57, r: [2.26, 1.58, 1.19, 1.00, 0.77, 0.63], fd: 3.70, grip: 1, stagger: 1.12, brake: 1.1, cdA: 0.95, clA: 0.25,
    diff: 'onehalf', diffs: ['open', 'onehalf', 'twoway'], tyre: 'Pirelli P Zero 275/35 R20 · 345/30 R20',
    engines: [
      { name: '6.2 supercharged HEMI V8', l: 6.2, hp: 707, at: 6000, nm: 881, from: 4000, to: 4800, redline: 6200, blown: true },
      { name: 'HPE850: smaller pulley, headers', l: 6.2, hp: 852, at: 6200, nm: 1146, from: 4200, to: 4800, redline: 6500, blown: true },
      { name: 'HPE1000: 4.5 l supercharger', l: 6.2, hp: 1032, at: 6500, nm: 1338, from: 4500, to: 5000, redline: 6700, kg: 15, blown: true },
    ],
  },
  'mazda-rx7-veilside': {
    d: 'RWD', m: 1300, fw: 0.5, r: [3.483, 2.015, 1.391, 1.0, 0.719], fd: 4.1, grip: 1, stagger: 1.05, brake: 1.05, cdA: 0.62, clA: 0.2,
    diff: 'helical', diffs: ['open', 'helical', 'oneway', 'onehalf', 'twoway'], tyre: 'Toyo Proxes T1 235/40 R18 · 255/40 R18',
    engines: [
      { name: '13B-REW single turbo', l: 2.6, hp: 370, at: 7000, nm: 400, from: 4800, to: 6200, redline: 8000, turbo: [1.6, 0.45], rotary: true },
      { name: '13B-REW twin-turbo (stock)', l: 2.6, hp: 255, at: 6500, nm: 294, from: 5000, to: 5000, redline: 8000, turbo: [1.2, 0.6], rotary: true, second: 4500 },
      { name: '13B street-port, S366 single', l: 2.6, hp: 480, at: 7300, nm: 500, from: 5000, to: 6700, redline: 8500, kg: 5, turbo: [2, 0.42], rotary: true },
      { name: '13B bridge-port, EFR, E85', l: 2.6, hp: 580, at: 7800, nm: 590, from: 5200, to: 6800, redline: 8800, kg: 5, turbo: [2, 0.42], rotary: true },
    ],
  },
  'mazda-rx7-fortune': {
    d: 'RWD', m: 1330, fw: 0.5, r: [3.483, 2.015, 1.391, 1.0, 0.719], fd: 4.1, grip: 1.02, stagger: 1.1, brake: 1.15, cdA: 0.68, clA: 0.15,
    diff: 'helical', diffs: ['open', 'helical', 'oneway', 'onehalf', 'twoway'], tyre: 'Pirelli P Zero Nero 255/30 R19 · 315/25 R19',
    engines: [
      { name: '13B-REW, T04Z single turbo', l: 2.6, hp: 395, at: 7000, nm: 430, from: 4900, to: 6300, redline: 8000, turbo: [1.8, 0.45], rotary: true },
      { name: '13B-REW twin-turbo (stock)', l: 2.6, hp: 261, at: 6500, nm: 294, from: 5000, to: 5000, redline: 8000, turbo: [1.2, 0.6], rotary: true, second: 4500 },
      { name: '13B bridge-port, T04Z', l: 2.6, hp: 503, at: 7600, nm: 510, from: 5200, to: 6900, redline: 8600, kg: 5, turbo: [2, 0.42], rotary: true },
    ],
  },
  'porsche-911-rwb': {
    // air-cooled 964 Carrera 2, five-speed G50, on tyres a class wider than it left the factory with
    d: 'RWD', m: 1320, fw: 0.39, r: [3.50, 2.06, 1.41, 1.09, 0.87], fd: 3.44, grip: 1.05, stagger: 1.18, brake: 1.05, cdA: 0.75, clA: 0.4,
    diff: 'helical', diffs: ['open', 'helical', 'onehalf', 'twoway'], tyre: 'Pirelli P Zero 265/35 R18 · 335/30 R18',
    engines: [
      { name: 'M64 3.6 flat-6', l: 3.6, hp: 247, at: 6100, nm: 310, from: 4800, to: 4800, redline: 6900 },
      { name: 'M64 3.8 kit, cams, exhaust', l: 3.8, hp: 300, at: 6500, nm: 350, from: 5000, to: 5200, redline: 7100 },
      { name: 'M64 3.6 supercharged', l: 3.6, hp: 350, at: 6200, nm: 400, from: 4500, to: 5400, redline: 6900, kg: 15, blown: true },
      { name: 'M64 3.8 supercharged', l: 3.8, hp: 400, at: 6400, nm: 498, from: 4600, to: 5300, redline: 7000, kg: 18, blown: true },
    ],
  },
  'mercedes-sls': {
    // dry-sump V8 behind the front axle, seven-speed twin clutch at the back, plate LSD
    d: 'RWD', m: 1620, fw: 0.47, r: [3.40, 2.19, 1.63, 1.29, 1.03, 0.84, 0.72], fd: 3.67, grip: 1.03, stagger: 1.08, brake: 1.15, cdA: 0.75, clA: -0.1,
    diff: 'onehalf', diffs: ['open', 'onehalf', 'twoway'], tyre: 'Continental SportContact 5 P 265/35 R19 · 295/30 R20',
    engines: [
      { name: 'M159 6.2 V8', l: 6.2, hp: 563, at: 6800, nm: 650, from: 4750, to: 4900, redline: 7200 },
      { name: 'M159 + tune, headers, exhaust', l: 6.2, hp: 606, at: 6900, nm: 697, from: 4700, to: 5000, redline: 7400 },
      { name: 'M159 supercharged, stage 1', l: 6.2, hp: 750, at: 6900, nm: 887, from: 3800, to: 5000, redline: 7200, kg: 45, blown: true },
      { name: 'M159 supercharged, stage 2', l: 6.2, hp: 825, at: 7000, nm: 896, from: 4000, to: 5600, redline: 7300, kg: 45, blown: true },
    ],
  },
  'koenigsegg-one1': {
    // one metric horsepower a kilogram; seven-speed twin clutch, electronic diff (gears estimated from its speed in each)
    d: 'RWD', m: 1360, fw: 0.44, r: [3.13, 2.10, 1.52, 1.17, 0.95, 0.81, 0.711], fd: 3.45, grip: 1.12, stagger: 1.2, brake: 1.2, cdA: 0.9, clA: 1.87,
    diff: 'active', diffs: ['active', 'onehalf', 'twoway'], tyre: 'Michelin Pilot Sport Cup 2 265/35 R19 · 345/30 R20',
    engines: [
      { name: '5.0 V8 twin-turbo, E85', l: 5, hp: 1341, at: 7500, nm: 1371, from: 5800, to: 6200, redline: 8250, turbo: [1.5, 0.5] },
      { name: '5.0 V8, more boost', l: 5, hp: 1430, at: 7600, nm: 1430, from: 5500, to: 6500, redline: 8250, turbo: [1.6, 0.5] },
      { name: '5.0 V8, bigger turbos', l: 5, hp: 1578, at: 7800, nm: 1500, from: 5500, to: 6900, redline: 8500, kg: 5, turbo: [1.8, 0.45] },
    ],
  },
  'apollo-evo': {
    // racing chassis, V12 without turbos, six-speed sequential on paddles (gears estimated from its top speed)
    d: 'RWD', m: 1380, fw: 0.45, r: [2.80, 2.00, 1.55, 1.27, 1.08, 0.94], fd: 3.62, grip: 1.14, stagger: 1.14, brake: 1.3, cdA: 1, clA: 3.1,
    diff: 'onehalf', diffs: ['onehalf', 'twoway'], tyre: 'Michelin Pilot Sport Cup 2 R 265/35 R20 · 325/30 R21',
    engines: [
      { name: '6.3 V12', l: 6.3, hp: 800, at: 8300, nm: 765, from: 6500, to: 6900, redline: 8500 },
      { name: '6.3 V12 + open exhaust & tune', l: 6.3, hp: 830, at: 8400, nm: 780, from: 6500, to: 7100, redline: 8700 },
      { name: '6.3 V12 race build', l: 6.3, hp: 880, at: 8600, nm: 790, from: 6700, to: 7400, redline: 9000 },
    ],
  },
};

// Aero, the real car's: [cd, length m, clA m², front share, ride-height gain 1/m].
//   cd × the frontal area measured off the model (drive.js / aero.js, scaled to the length)
//   is the drag area. clA: + downforce, − lift (most road cars lift, more at the nose);
//   front: the front axle's share of it. Height gain: underbody / diffuser cars only.
//   Downforce from "kg at v": clA = kg·g / (½ρv²). P published, E estimated (the
//   car-aero skill's references/cars.md has every source).
const AERO = {
  'toyota-gt86':            [0.37, 4.37, 1.1, 0.36, 2],    // drawn as the BRZ in the ARS GT kit: GT wing + front lip, ~170 kg @ 180, wing-heavy; as the GR86 wide kit, less splitter E (stock GT86: Cd .27 P, −0.2 lift E)
  'ferrari-daytona-sp3':    [0.49, 4.686, 1.22, 0.4, 2],   // 230 kg @ 200 P; Cd back-solved from 340 km/h top speed (no active aero) E
  'alpine-a110':            [0.34, 3.85, -0.25, 0.65, 0],  // 1963 Berlinette: all E
  'mazda-rx7':              [0.29, 4.285, -0.43, 0.67, 0], // Mazda: CLf .16 / CLr .08 (lift) P
  'lotus-elise':            [0.41, 3.785, 0.05, 0.5, 0],   // Lotus: ~5 kg each end @ 160 P
  'porsche-cayman':         [0.3, 4.38, -0.26, 0.61, 0],   // Cayman S, Sport Auto: −30 / −19 kg @ 200 P
  'nissan-idx':             [0.4, 0, -0.35, 0.6, 0],       // concept: all E, model's own size
  'ferrari-f599':           [0.336, 4.665, 0.37, 0.4, 1],  // Ferrari: 70 kg @ 200, Cd .336 P; split E
  'corvette-stingray':      [0.33, 4.49, -0.06, 0.6, 0],   // C7 Z51: CL +.03 (lift), Tadge Juechter P
  'porsche-panamera':       [0.29, 5.05, -0.05, 0.6, 0],   // Cd P; lift E (active spoiler)
  'honda-civic-type-r':     [0.33, 4.56, 0.1, 0.45, 0],    // FK8: "negative lift" P, figures E
  'nissan-gtr':             [0.26, 4.71, 0.19, 0.45, 1],   // 80 kg @ 299 km/h, Cd .26 P; split E
  'dodge-viper':            [0.544, 4.46, 1.82, 0.4, 3],   // ACR: 695 kg @ 285 km/h, Cd .544 P; split E
  'mitsubishi-evo':         [0.345, 4.505, 0, 0.5, 0],     // Evo X: Cd P; lift E (~0)
  'toyota-ae86':            [0.35, 4.205, -0.45, 0.6, 0],  // Trueno liftback: Cd P?; lift E
  'toyota-supra':           [0.29, 4.379, -0.05, 0.55, 0], // GR Supra A90: Cd P; lift E
  'suzuki-carry-truck':     [0.5, 3.395, -0.15, 0.55, 0],  // all E
  'suzuki-carry-van':       [0.42, 3.395, -0.15, 0.55, 0], // all E
  'ford-mustang-67':        [0.47, 4.613, -0.6, 0.6, 0],   // all E (1960s fastback: lifts)
  'ford-mustang-hoonicorn': [0.6, 4.75, 1.0, 0.4, 2],      // all E (splitter, wing: ~125 kg @ 160)
  'audi-r8':                [0.36, 4.426, 0.27, 0.29, 2],  // Audi: 140 kg @ 330 (40 F / 100 R), Cd .36 P
  'corvette-c7':            [0.33, 4.49, -0.06, 0.6, 0],   // C7 Z51 (as above) P
  'koenigsegg-jesko':       [0.45, 4.61, 2.7, 0.4, 4],     // Attack: 800 kg @ 250 P; Cd, split E
  'ferrari-488-gt3':        [0.42, 4.71, 3.0, 0.4, 5],     // GT3: ~1000 kg @ 210-250, ClA ~3 E
  'mercedes-amg-gt3':       [0.42, 4.746, 3.0, 0.4, 5],    // GT3: as above E
  'toyota-gr86':            [0.27, 4.265, -0.15, 0.6, 0],  // Cd P?; lift E
  'toyota-gr86-widebody':   [0.38, 4.33, 1.3, 0.38, 3],    // kit + wing: ~200 kg @ 180, 38/62 (Verus CFD) E
  'porsche-911-996':        [0.3, 4.43, -0.15, 0.33, 0],   // Cd P; lift E (rear about 2× front)
  'honda-nsx-r':            [0.32, 4.43, 0.2, 0.65, 0],    // NA2: below-zero lift both ends P; 38 kg @ 200 P?; split eased from 87 %
  'ford-focus-rs':          [0.355, 4.39, 0, 0.5, 0],      // Ford: zero lift both ends P
  'nissan-fairlady-z-s30':  [0.44, 4.115, -0.45, 0.7, 0],  // Cd P? (.40-.467); big nose lift E
  'alfa-romeo-4c':          [0.335, 3.99, 0.05, 0.5, 0],   // Cd .335, "negative lift" P; size E
  'honda-s2000':            [0.33, 4.135, 0, 0.5, 0],      // AP1 roof up: Cd .33 P?; Honda's "zero lift" flat floor P?
  'mclaren-765lt':          [0.36, 4.6, 0.9, 0.4, 2],      // active long-tail wing, 25 % over the 720S P; ~260 kg @ 250, Cd, split E
  // The nine of December 2026 (design/cars/new-cars.md):
  'w-motors-lykan':         [0.31, 4.495, 0.05, 0.45, 1],  // no figures given: E (Cd set toward its 395 km/h)
  'bugatti-atlantic':       [0.35, 0, 0.1, 0.45, 1],    // a show car: all E
  'dodge-challenger-hellcat': [0.41, 5.017, 0.25, 0.5, 1], // the kit's splitter and boot wing: all E
  'mazda-rx7-veilside':     [0.34, 4.33, 0.2, 0.35, 0],    // FD with kit and wing: E
  'mazda-rx7-fortune':      [0.36, 4.35, 0.15, 0.4, 0],    // wider still: E
  'porsche-911-rwb':        [0.4, 4.25, 0.41, 0.35, 1],    // big rear wing: ~80 kg @ 200 E
  'mercedes-sls':           [0.36, 4.638, -0.1, 0.55, 0],  // Cd P; lift E
  'koenigsegg-one1':        [0.43, 4.5, 1.87, 0.42, 4],    // 610 kg @ 260 P; Cd, split E
  'apollo-evo':             [0.55, 0, 3.1, 0.42, 5],       // 1350 kg @ 300 P; Cd, split E
};
// Wings that move (design/physics/144-aerodynamics.md): m/s it goes up and down at, s it takes, what it adds: rear m², drag m².
// brake: stands on end under braking. Speeds: owners' and makers' figures for the 911; the rest estimates.
const WINGS = {
  'porsche-911-996': { up: 33.3, down: 16.7, time: 3, rear: 0.07, drag: 0.005 },
  'porsche-cayman': { up: 33.3, down: 22, time: 3, rear: 0.05, drag: 0.005 },
  'porsche-panamera': { up: 25, down: 16.7, time: 3, rear: 0.04, drag: 0.005 },
  'mercedes-sls': { up: 33.3, down: 22, time: 3, rear: 0.1, drag: 0.005 },
  'mclaren-765lt': { up: 27.8, down: 14, time: 0.35, rear: 0.5, drag: 0.35, brake: true },
};
const FLOOR = { 'ferrari-488-gt3': 0.06, 'mercedes-amg-gt3': 0.06, 'dodge-viper': 0.07 }; // m of air under the splitter at rest (estimates)
const LIMITED = { 'toyota-supra': 250 }; // km/h: the maker's limiter (gone with a tuned engine)
// Aero bodywork from the garage (kit/aero.js parts), on top of the car's own:
// [Δ downforce front m², Δ rear m², Δ drag area m², Δ ride-height gain 1/m]. Wings at
// L/D ~4-5, a splitter or diffuser higher, all E (car-aero skill, research.md §7).
// Widebody, mirrors and borrowed body sections change the measured shape instead.
const AERO_PARTS = {
  spoiler: { ducktail: [0, 0.12, 0.01, 0], 'gt-wing': [0, 0.55, 0.12, 0], 'swan-neck': [0, 0.65, 0.12, 0], 'time-attack': [0, 1.1, 0.28, 0] },
  splitter: { lip: [0.12, 0, 0.01, 0.5], race: [0.35, 0, 0.03, 1.5] },
  diffuser: { fins: [0, 0.05, 0, 0], race: [0.1, 0.15, 0.01, 1.5] },
  skirts: { skirts: [0.02, 0.02, 0, 0.5], race: [0.05, 0.05, 0.005, 1] },
};
const aeroOf = (id, config = {}) => {
  const a = AERO[id];
  if (!a) return {};
  let f = a[2] * a[3], r = a[2] * (1 - a[3]), extra = 0, height = a[4];
  for (const [key, opts] of Object.entries(AERO_PARTS)) {
    const d = opts[config[key]];
    if (d) { f += d[0]; r += d[1]; extra += d[2]; height += d[3]; }
  }
  const clA = f + r;
  return { wing: WINGS[id] ?? null, floor: FLOOR[id] ?? 0,
    topSpeed: engineOf(CARS[id], config) === CARS[id].engines[0] ? (LIMITED[id] ?? 0) / 3.6 : 0,
    cd: a[0], len: a[1], clAF: f, clAR: r, clA, aeroFront: Math.abs(clA) > 1e-6 ? f / clA : a[3], aeroHeight: height, cdAExtra: extra };
};

const carOf = (id) => CARS[id] ?? CARS['ferrari-f599'];
const pick = (config, key, list) => (list.some(([v]) => v === config?.[key]) ? config[key] : 'stock');

// What each car can be fitted with, for the garage.
export function partsFor(id) {
  const c = carOf(id);
  return [
    { key: 'engine', label: 'Engine', options: c.engines.map((e, i) => [i === 0 ? 'stock' : `e${i}`, `${e.name} · ${e.hp} hp`]) },
    { key: 'diff', label: c.d === 'FWD' ? 'Front diff' : 'Rear diff', options: c.diffs.map((d) => [d === c.diff ? 'stock' : d, `${DIFFS[d].name}${d === c.diff ? ' (stock)' : ''}`]) },
    { key: 'brakes', label: 'Brakes', options: BRAKES },
    { key: 'tyreGrade', label: 'Tyres', options: TYRES.map(([v, n]) => [v, v === 'stock' ? `Stock: ${c.tyre}` : n]) },
    { key: 'weight', label: 'Weight', options: WEIGHT.map(([v, n]) => [v, v === 'stock' ? 'Stock' : `${n} −${weightCut(c, v)} kg`]) },
    { key: 'final', label: 'Final drive', options: FINAL.map(([v, n]) => [v, `${n} ${(c.fd * FINAL_GAIN[v]).toFixed(2)}`]) },
  ];
}
const weightCut = (c, v) => (v === 'light' ? Math.round(c.m * 0.035 / 5) * 5 : v === 'stripped' ? Math.round(c.m * 0.08 / 5) * 5 : 0);
const engineOf = (c, config) => {
  const k = config?.engine;
  const i = k && k !== 'stock' ? Number(String(k).slice(1)) : 0;
  return c.engines[i] ?? c.engines[0];
};
const diffOf = (c, config) => {
  const k = config?.diff;
  return DIFFS[k && k !== 'stock' && c.diffs.includes(k) ? k : c.diff];
};

// Each car's grip against the shared tyre, [sideways, lengthways], solved so its skidpad g and its stop from 100 km/h
// come out as the real car's (scripts/grip-lab.js; design/physics/147-all-together.md). M: published tests; E: no test
// found, a figure for its tyre, weight and year. Where
// one figure can't give both the real stop and the real launch (765LT, 599, Civic, GR86, Jesko, SP3: launches are timed on
// sticky, warmed strips) it sits between. Cars left out already sit where such cars do. Garage tyres gain on top.
const GRIP = {
  'toyota-gt86': [0.986, 0.891], 'toyota-gr86': [1.019, 0.814], 'porsche-911-996': [0.917, 0.959], 'nissan-gtr': [0.938, 0.823], 'honda-civic-type-r': [1.026, 0.781], // M
  'ferrari-f599': [0.868, 0.864], 'mitsubishi-evo': [1.055, 0.749], 'corvette-c7': [0.977, 0.793], 'honda-s2000': [0.904, 0.941], 'mclaren-765lt': [1.068, 0.701], // M
  'porsche-cayman': [0.991, 0.789], 'toyota-supra': [1.002, 0.791], 'audi-r8': [0.952, 0.757], 'corvette-stingray': [0.973, 0.807], 'porsche-panamera': [0.938, 0.832], 'ford-focus-rs': [1.041, 0.79], // E
  'alfa-romeo-4c': [0.923, 0.937], 'honda-nsx-r': [0.983, 0.845], 'mazda-rx7': [1.005, 0.886], 'lotus-elise': [0.962, 0.8], 'nissan-idx': [1.009, 0.872], 'toyota-gr86-widebody': [1.005, 0.749], // E
  'ferrari-daytona-sp3': [0.954, 0.804], 'dodge-viper': [0.996, 0.804], 'koenigsegg-jesko': [0.978, 0.773], 'ford-mustang-hoonicorn': [1, 0.782], 'ferrari-488-gt3': [1.001, 0.793], 'mercedes-amg-gt3': [1.005, 0.799], // E
  'w-motors-lykan': [1.005, 0.709], 'bugatti-atlantic': [0.951, 0.808], 'dodge-challenger-hellcat': [0.843, 0.893], 'mazda-rx7-veilside': [1.014, 0.818], 'mazda-rx7-fortune': [0.944, 0.884], // E
  'porsche-911-rwb': [1.011, 0.725], 'mercedes-sls': [0.952, 0.849], 'koenigsegg-one1': [0.994, 0.778], 'apollo-evo': [1.015, 0.741], // E
};

// Steering box: turns of the wheel for one of the road wheels (design/physics/140-steering.md). 996, S2000 and GT-R
// published by owners or makers, the rest estimates by kind. The hands' speed goes through it.
const RATIO = { 'toyota-gt86': 13, 'toyota-gr86': 13, 'toyota-gr86-widebody': 13, 'toyota-ae86': 18, 'alpine-a110': 16, 'mazda-rx7': 15, 'lotus-elise': 16, 'porsche-911-996': 16.9, 'porsche-cayman': 15, 'porsche-panamera': 14,
  'nissan-gtr': 15, 'honda-civic-type-r': 12, 'mitsubishi-evo': 13, 'suzuki-carry-truck': 18, 'suzuki-carry-van': 18, 'ferrari-f599': 12, 'ferrari-daytona-sp3': 12, 'mclaren-765lt': 12, 'koenigsegg-jesko': 12, 'ferrari-488-gt3': 12, 'mercedes-amg-gt3': 12,
  'ford-mustang-hoonicorn': 12, 'dodge-viper': 16, 'corvette-c7': 14, 'corvette-stingray': 14, 'ford-mustang-67': 20, 'honda-s2000': 13.9, 'honda-nsx-r': 16, 'ford-focus-rs': 13, 'nissan-fairlady-z-s30': 17, 'nissan-idx': 14, 'toyota-supra': 14, 'audi-r8': 15, 'alfa-romeo-4c': 15,
  'w-motors-lykan': 13.8, 'bugatti-atlantic': 13.5, 'dodge-challenger-hellcat': 14.4, 'mazda-rx7-veilside': 16.6, 'mazda-rx7-fortune': 16, 'porsche-911-rwb': 18.5, 'mercedes-sls': 13.6, 'koenigsegg-one1': 13, 'apollo-evo': 12.5 };

// Brakes (design/physics/143-brakes.md): each front disc's weight, kg (the GT86's 6.9 is published, the rest estimates
// by size), and what is on it. A pad loses its bite over its knee, down to `low` across `span`, and gets it back as the
// disc cools: heat, not wear. cold: a race pad's bite below 60 °C.
const DISC = { 'suzuki-carry-truck': 3.6, 'suzuki-carry-van': 3.6, 'alpine-a110': 4, 'toyota-ae86': 4.6, 'lotus-elise': 5, 'nissan-fairlady-z-s30': 5.5, 'toyota-gt86': 6.9, 'toyota-gr86': 7.2, 'toyota-gr86-widebody': 7.5,
  'honda-s2000': 7, 'mazda-rx7': 7.5, 'ford-mustang-67': 7.5, 'nissan-idx': 7, 'alfa-romeo-4c': 7, 'honda-nsx-r': 7.5, 'porsche-911-996': 8.5, 'mitsubishi-evo': 9, 'corvette-c7': 9, 'corvette-stingray': 9, 'ford-focus-rs': 9.5,
  'honda-civic-type-r': 9.5, 'porsche-cayman': 9, 'toyota-supra': 10, 'audi-r8': 11, 'dodge-viper': 11, 'nissan-gtr': 11.5, 'porsche-panamera': 13, 'ford-mustang-hoonicorn': 11,
  'ferrari-f599': 11, 'ferrari-daytona-sp3': 11, 'mclaren-765lt': 11, 'koenigsegg-jesko': 12, 'ferrari-488-gt3': 12, 'mercedes-amg-gt3': 12,
  'w-motors-lykan': 11, 'bugatti-atlantic': 11, 'dodge-challenger-hellcat': 13, 'mazda-rx7-veilside': 7.5, 'mazda-rx7-fortune': 9, 'porsche-911-rwb': 9, 'mercedes-sls': 12, 'koenigsegg-one1': 12, 'apollo-evo': 12 }; // (carbon-ceramic: 7 kg that holds as much heat as 11 of iron)
const PADS = {
  drum: { knee: 230, span: 200, low: 0.5, cold: 1 }, road: { knee: 330, span: 250, low: 0.55, cold: 1 },
  sport: { knee: 480, span: 250, low: 0.7, cold: 1 }, race: { knee: 650, span: 250, low: 0.8, cold: 0.92 },
};
const PADS_OF = { 'suzuki-carry-truck': ['road', 'drum'], 'suzuki-carry-van': ['road', 'drum'], 'ford-mustang-67': ['road', 'drum'], 'ferrari-488-gt3': ['race', 'race'], 'mercedes-amg-gt3': ['race', 'race'], 'ford-mustang-hoonicorn': ['race', 'race'],
  'ferrari-f599': ['sport', 'sport'], 'ferrari-daytona-sp3': ['sport', 'sport'], 'mclaren-765lt': ['sport', 'sport'], 'koenigsegg-jesko': ['sport', 'sport'], 'nissan-gtr': ['sport', 'sport'], 'dodge-viper': ['sport', 'sport'],
  'w-motors-lykan': ['sport', 'sport'], 'bugatti-atlantic': ['sport', 'sport'], 'dodge-challenger-hellcat': ['sport', 'sport'], 'mazda-rx7-fortune': ['sport', 'sport'], 'mercedes-sls': ['sport', 'sport'], 'koenigsegg-one1': ['sport', 'sport'], 'apollo-evo': ['sport', 'sport'] };
const OLD_ABS = new Set(['mazda-rx7', 'mazda-rx7-veilside', 'mazda-rx7-fortune', 'porsche-911-rwb', 'honda-nsx-r', 'porsche-911-996', 'honda-s2000', 'suzuki-carry-van', 'lotus-elise', 'toyota-ae86', 'alpine-a110', 'ford-mustang-67', 'suzuki-carry-truck', 'nissan-fairlady-z-s30']);
function brakesOf(id, grade) {
  const kg = (DISC[id] ?? 7) * ({ bbk: 1.5, race: 1.7 }[grade] ?? 1);
  const own = PADS_OF[id] ?? ['road', 'road'], [f, r] = grade === 'race' ? ['race', 'race'] : grade === 'pads' || grade === 'bbk' ? own.map((k) => (k === 'race' ? k : 'sport')) : own;
  return { disc: [kg, 0.7 * kg], pads: [PADS[f], PADS[r]], abs: OLD_ABS.has(id) ? { dump: 1.35, build: 1.2 } : { dump: 1.2, build: 2 } };
}

// For the ears and the eye (design/physics/146-feeling-it.md; estimates): how loud the road is inside, and how far the
// engine's twist leans the body at full throttle, ° (engines that lie along the car, in front).
const LOUD = { kei: 1.4, muscle: 1.3, classic: 1.3, light: 1.3, hachi: 1.3, race: 1.4 }, HUSHED = new Set(['ferrari-f599', 'porsche-panamera']);
const ROCK = { 'ford-mustang-67': 0.4, 'ford-mustang-hoonicorn': 0.8, 'dodge-viper': 0.6, 'nissan-fairlady-z-s30': 0.5, 'corvette-c7': 0.4, 'corvette-stingray': 0.4, 'toyota-gt86': 0.25, 'toyota-gr86': 0.25, 'toyota-gr86-widebody': 0.25,
  'mazda-rx7': 0.25, 'nissan-idx': 0.3, 'ferrari-f599': 0.3, 'toyota-supra': 0.3, 'honda-s2000': 0.3, 'nissan-gtr': 0.3, 'porsche-panamera': 0.2, 'mercedes-amg-gt3': 0.3,
  'dodge-challenger-hellcat': 0.5, 'mazda-rx7-veilside': 0.25, 'mazda-rx7-fortune': 0.25, 'mercedes-sls': 0.3, 'bugatti-atlantic': 0.3 };

// The driven tyre's rolling radius, m, from its real size (the model's wheels may be drawn a little bigger or smaller:
// the gearing must still give the real car's speed in each gear). Sizes that don't say it outright:
const ROLLING = { 'suzuki-carry-truck': 0.275, 'suzuki-carry-van': 0.263, 'ford-mustang-67': 0.322, 'ferrari-488-gt3': 0.349, 'mercedes-amg-gt3': 0.349 };
export function rollingOf(id) {
  if (ROLLING[id]) return ROLLING[id];
  const sizes = [...(CARS[id]?.tyre ?? '').matchAll(/(\d{3})\/(\d{2}) ?Z?H?R(\d{2})/g)], s = CARS[id]?.d === 'FWD' ? sizes[0] : sizes.at(-1);
  return s ? 0.97 * (s[3] * 12.7 + (s[1] * s[2]) / 100) / 1000 : null;
}

// Gearboxes (design/physics/142-gearbox-and-diffs.md): [s with the clutch open, s for it to come back in].
// (auto: ZF's eight-speed, about .2 s in all; it holds the drive on through the change, as a twin clutch does)
const BOXES = { auto: [0.045, 0.15], manual: [0.22, 0.22], old: [0.28, 0.25], slow: [0.35, 0.3], twin: [0.03, 0.08], paddle: [0.1, 0.12], race: [0.05, 0.06] };
const BOX_OF = { 'w-motors-lykan': 'twin', 'bugatti-atlantic': 'twin', 'mercedes-sls': 'twin', 'koenigsegg-one1': 'twin', 'apollo-evo': 'race', 'mazda-rx7-veilside': 'old', 'mazda-rx7-fortune': 'old', 'porsche-911-rwb': 'old', // (the Hellcat: manual)
  'toyota-ae86': 'old', 'alpine-a110': 'old', 'mazda-rx7': 'old', 'nissan-fairlady-z-s30': 'old', 'ford-mustang-67': 'slow', 'suzuki-carry-truck': 'slow', 'suzuki-carry-van': 'slow',
  'toyota-supra': 'auto', 'nissan-idx': 'auto', // (the Supra's ZF; the IDx's CVT with six set steps)
  'nissan-gtr': 'twin', 'mclaren-765lt': 'twin', 'porsche-cayman': 'twin', 'porsche-panamera': 'twin', 'alfa-romeo-4c': 'twin', 'ferrari-daytona-sp3': 'twin', 'koenigsegg-jesko': 'twin',
  'ferrari-f599': 'paddle', 'audi-r8': 'paddle', 'ferrari-488-gt3': 'race', 'mercedes-amg-gt3': 'race', 'ford-mustang-hoonicorn': 'race' };
const OLD = new Set(['toyota-ae86', 'alpine-a110', 'nissan-fairlady-z-s30', 'ford-mustang-67', 'suzuki-carry-truck', 'suzuki-carry-van']); // looser gears and joints

// rpm → N·m at full throttle, through peak torque (from..to) and peak power (at).
function torqueCurve(e) {
  const atNm = Math.min(e.nm, (e.hp * HP) / (e.at * (2 * Math.PI / 60)));
  const to = Math.min(e.to, e.at - 150), from = Math.min(e.from, to);
  const pts = [[0, e.nm * (e.turbo ? 0.35 : 0.55)], [1000, e.nm * (e.turbo ? 0.42 : 0.62)]];
  if (e.turbo) pts.push([Math.max(1500, from * 0.7), e.nm * 0.72]);
  else pts.push([Math.max(1500, from * 0.55), e.nm * 0.82]);
  pts.push([from, e.nm], [to, e.nm], [e.at, atNm]);
  const red = Math.max(e.redline, e.at + 100);
  pts.push([red, atNm * Math.min(0.9, (0.92 * e.at) / red)], [red + 600, 0]); // power falls off past its peak
  // in rpm order, each point past the last
  const out = [];
  for (const p of pts) if (!out.length || p[0] > out[out.length - 1][0]) out.push(p);
  return out;
}

// Where each car's weight is (design/physics/139-weight.md): [centre of gravity (m), yaw inertia (× m L²)]. Published for the
// GT86, GR86 and C7 (and from sister cars for the 996 and Cayman); the others are estimates from what kind of car it is
// (cars of the 1960s turned about less: k² ÷ ab was near 0.8 in 1969, about 1 today).
const WEIGHTS = {
  'toyota-gt86': [0.46, 0.25], 'toyota-gr86': [0.455, 0.25], 'toyota-gr86-widebody': [0.445, 0.25], 'toyota-ae86': [0.5, 0.25], 'toyota-supra': [0.48, 0.25],
  'ferrari-daytona-sp3': [0.43, 0.22], 'ferrari-f599': [0.48, 0.24], 'ferrari-488-gt3': [0.4, 0.22], 'mercedes-amg-gt3': [0.41, 0.24],
  'alpine-a110': [0.46, 0.25], 'mazda-rx7': [0.47, 0.23], 'lotus-elise': [0.47, 0.22], 'alfa-romeo-4c': [0.45, 0.22], 'honda-nsx-r': [0.46, 0.22], 'honda-s2000': [0.47, 0.23],
  'porsche-cayman': [0.475, 0.22], 'porsche-911-996': [0.485, 0.26], 'porsche-panamera': [0.54, 0.27], 'audi-r8': [0.47, 0.22], 'mclaren-765lt': [0.44, 0.22], 'koenigsegg-jesko': [0.43, 0.22],
  'nissan-idx': [0.5, 0.25], 'nissan-gtr': [0.495, 0.25], 'nissan-fairlady-z-s30': [0.49, 0.22], 'honda-civic-type-r': [0.53, 0.27], 'ford-focus-rs': [0.54, 0.27], 'mitsubishi-evo': [0.52, 0.27],
  'dodge-viper': [0.47, 0.24], 'corvette-c7': [0.45, 0.24], 'corvette-stingray': [0.45, 0.24], 'ford-mustang-67': [0.53, 0.21], 'ford-mustang-hoonicorn': [0.45, 0.25],
  'suzuki-carry-truck': [0.55, 0.24], 'suzuki-carry-van': [0.6, 0.26],
  'w-motors-lykan': [0.45, 0.22], 'bugatti-atlantic': [0.46, 0.24], 'dodge-challenger-hellcat': [0.53, 0.25], 'mazda-rx7-veilside': [0.46, 0.23], 'mazda-rx7-fortune': [0.46, 0.23],
  'porsche-911-rwb': [0.47, 0.25], 'mercedes-sls': [0.47, 0.24], 'koenigsegg-one1': [0.43, 0.22], 'apollo-evo': [0.42, 0.22],
};
const TALL = new Set(['suzuki-carry-truck', 'suzuki-carry-van', 'porsche-panamera', 'honda-civic-type-r', 'ford-focus-rs', 'mitsubishi-evo', 'ford-mustang-67', 'dodge-challenger-hellcat']); // (more of the weight at the sides: saloons, hatches, vans)
const DRIVER = 75, SEAT = 0.1; // kg; how far a seated driver's middle is over the car's

// How each kind of car rides (design/physics/137-suspension.md): hz: bounce, front and rear; damping, of critical; gap, droop: m of travel
// to the stops, squashed and hanging; wheel: kg of one wheel and what moves with it, front and rear (under 1: × the car's quarter);
// tyre: N/m of the tyre as a spring. anti: share of the dive the front links carry, of the tail's rise in braking, and of its
// squat under power (a stock GT86 57 %, a C4 Corvette 51-62 %).
// damping: share of critical, slowly (body leaning and settling, up to .08 m/s), and for what is quicker than that (bumps, kerbs): 137-suspension.md, Bounce.
const RIDES = {
  kei: { hz: [1.5, 1.9], damping: [0.48, 0.2], gap: 0.06, droop: 0.06, wheel: [22, 30], tyre: 157e3, anti: [0.2, 0.2, 0.2] },
  muscle: { hz: [1.2, 1.35], damping: [0.45, 0.2], gap: 0.07, droop: 0.08, wheel: [38, 60], tyre: 200e3, anti: [0.2, 0.2, 0.4] }, // (a live axle: heavy behind)
  classic: { hz: [1.2, 1.35], damping: [0.48, 0.2], gap: 0.07, droop: 0.08, wheel: [32, 34], tyre: 180e3, anti: [0.2, 0.25, 0.2] },
  light: { hz: [1.5, 1.4], damping: [0.52, 0.22], gap: 0.07, droop: 0.08, wheel: [22, 26], tyre: 165e3, anti: [0.2, 0.1, 0.1] },
  hachi: { hz: [1.3, 1.5], damping: [0.56, 0.23], gap: 0.06, droop: 0.08, wheel: [27, 42], tyre: 190e3, anti: [0.2, 0.2, 0.4] },
  sports: { hz: [1.5, 1.65], damping: [0.65, 0.28], gap: 0.05, droop: 0.07, wheel: [0.105, 0.105], tyre: 210e3, anti: [0.25, 0.3, 0.5] },
  // (the engine behind: a light nose needs the stiffer springs, or it stands up under power. A 996's front works out at 1.7, an NSX's at 1.6)
  tail: { hz: [1.7, 1.6], damping: [0.65, 0.28], gap: 0.05, droop: 0.07, wheel: [0.105, 0.105], tyre: 210e3, anti: [0.25, 0.3, 0.4] },
  hatch: { hz: [1.55, 1.7], damping: [0.68, 0.3], gap: 0.05, droop: 0.07, wheel: [0.11, 0.11], tyre: 260e3, anti: [0.2, 0.3, 0.5] },
  super: { hz: [1.8, 2.0], damping: [0.7, 0.32], gap: 0.04, droop: 0.055, wheel: [0.108, 0.108], tyre: 273e3, anti: [0.3, 0.3, 0.5] },
  race: { hz: [2.8, 3.0], damping: [0.66, 0.38], gap: 0.025, droop: 0.035, wheel: [38, 42], tyre: 305e3, anti: [0.4, 0.4, 0.4] },
};
const RIDE_OF = {
  'suzuki-carry-truck': 'kei', 'suzuki-carry-van': 'kei', 'ford-mustang-67': 'muscle', 'nissan-fairlady-z-s30': 'classic', 'alpine-a110': 'light', 'toyota-ae86': 'hachi',
  'honda-civic-type-r': 'hatch', 'mitsubishi-evo': 'hatch', 'ford-focus-rs': 'hatch', 'nissan-gtr': 'hatch', 'porsche-panamera': 'hatch',
  'ferrari-daytona-sp3': 'super', 'ferrari-f599': 'super', 'audi-r8': 'super', 'mclaren-765lt': 'super', 'corvette-c7': 'super', 'corvette-stingray': 'super', 'ford-mustang-hoonicorn': 'super', 'toyota-gr86-widebody': 'super',
  'ferrari-488-gt3': 'race', 'mercedes-amg-gt3': 'race', 'koenigsegg-jesko': 'race', 'dodge-viper': 'race',
  'porsche-911-996': 'tail', 'porsche-cayman': 'tail', 'honda-nsx-r': 'tail', 'lotus-elise': 'tail', 'alfa-romeo-4c': 'tail', 'porsche-911-rwb': 'tail',
  'w-motors-lykan': 'super', 'bugatti-atlantic': 'super', 'dodge-challenger-hellcat': 'super', 'mercedes-sls': 'super', 'koenigsegg-one1': 'race', 'apollo-evo': 'race',
}; // (the rest: sports)
// How each axle's links hold its wheels (design/physics/138-suspension-geometry.md; estimates placed by the sources there).
// rc: roll centre, m up. gain: camber taken back, of the body's roll. roll: toe-in of the wheel pressed up, ° per ° of
// roll; side: toe-in ° per kN of side force toward the car. jack: the links lift the body with it. live: one solid axle,
// both wheels upright on the road, twisted by the propshaft.
const FRONTS = {
  strut: { rc: 0.06, gain: 0.25, roll: -0.04, side: -0.06, jack: 1 },
  wish: { rc: 0.05, gain: 0.65, roll: -0.03, side: -0.04, jack: 1 },
  race: { rc: 0.04, gain: 0.7, roll: 0.01, side: 0.01, jack: 1 },
};
const REARS = {
  multi: { rc: 0.095, gain: 0.65, roll: 0.03, side: 0.03, jack: 1 },
  strut: { rc: 0.105, gain: 0.45, roll: 0.02, side: -0.02, jack: 1 }, // (a Chapman strut; and the 996's soft multi-link)
  live: { rc: 0.26, gain: 1, roll: 0.04, side: 0, live: true },
  leaf: { rc: 0.26, gain: 1, roll: 0, side: 0, live: true },
  swing: { rc: 0.28, gain: 1.3, roll: 0, side: -0.03, jack: 1 },
  race: { rc: 0.06, gain: 0.7, roll: 0.01, side: 0.01, jack: 1 },
};
const AXLES = { // front, rear (the rest: wishbones in front, multi-link or wishbones behind)
  'toyota-gt86': ['strut', 'multi'], 'toyota-gr86': ['strut', 'multi'], 'toyota-gr86-widebody': ['strut', 'multi'], 'toyota-supra': ['strut', 'multi'], 'nissan-idx': ['strut', 'multi'],
  'mitsubishi-evo': ['strut', 'multi'], 'ford-focus-rs': ['strut', 'multi'], 'honda-civic-type-r': ['strut', 'multi'], 'porsche-911-996': ['strut', 'strut'], 'porsche-cayman': ['strut', 'strut'],
  'nissan-fairlady-z-s30': ['strut', 'strut'], 'alfa-romeo-4c': ['wish', 'strut'], 'toyota-ae86': ['strut', 'live'], 'suzuki-carry-truck': ['strut', 'leaf'], 'suzuki-carry-van': ['strut', 'leaf'],
  'ford-mustang-67': ['wish', 'leaf'], 'alpine-a110': ['wish', 'swing'], 'ferrari-488-gt3': ['race', 'race'], 'mercedes-amg-gt3': ['race', 'race'], 'koenigsegg-jesko': ['race', 'race'], 'dodge-viper': ['race', 'race'],
  'w-motors-lykan': ['strut', 'multi'], 'porsche-911-rwb': ['strut', 'strut'], 'koenigsegg-one1': ['race', 'race'], 'apollo-evo': ['race', 'race'],
};
// Standing camber, ° (− leans in at the top), and rear toe-in, ° a wheel.
const STAND = { kei: [0, 0], muscle: [0, 0], classic: [0, -0.5], light: [0, -2], hachi: [-0.5, 0], sports: [-1, -1.5], tail: [-1, -1.5], hatch: [-1, -1.3], super: [-1, -1.5], race: [-3, -2.5] };
const axlesOf = (id) => { const [f, r] = AXLES[id] ?? ['wish', 'multi'], st = STAND[RIDE_OF[id] ?? 'sports']; return [{ ...FRONTS[f], camber: st[0], toe: 0 }, { ...REARS[r], camber: st[1], toe: REARS[r].live ? 0 : 0.12 }]; };
const rideOf = (id, mass) => { const r = RIDES[RIDE_OF[id] ?? 'sports']; return { ...r, wheel: r.wheel.map((w) => (w < 1 ? Math.min(52, Math.max(26, (w * mass) / 4)) : w)) }; };

// Kinds of tyre (design/physics/135-tyres.md). ca: slip stiffness per rad, × load; along: × that lengthways; peakSlip (rad), peakRatio: slip of
// most grip; slideGrip, slideLong: grip left sliding sideways, and locked or spinning; side: N/m of the side wall. heat (136-tyre-heat.md): skin °C
// of full grip, grip lost 40 °C under and 50 °C over it, °C over the air at the start (warm: out of tyre warmers), core °C of its rated stiffness, cold bar; through: W/K from skin to core. tread: how well its
// grooves drain, as a share of a new road tyre's (the speed it floats at); wet: its rubber's grip on a wet road (131-water.md).
const TYRE_KINDS = {
  bias: { tread: 0.92, ca: 11, along: 1.4, peakSlip: 0.17, peakRatio: 0.15, slideGrip: 0.9, slideLong: 0.78, loadSensitivity: 0.15, side: 90e3, heat: { window: [15, 65], cold: 0.03, hot: 0.16, over: 0, core: 40, bar: 1.9 } },
  old: { ca: 15, along: 1.4, peakSlip: 0.15, peakRatio: 0.13, slideGrip: 0.88, slideLong: 0.75, loadSensitivity: 0.14, side: 110e3, heat: { window: [15, 65], cold: 0.03, hot: 0.16, over: 0, core: 40, bar: 2 } },
  road: { ca: 19, along: 1.4, peakSlip: 0.135, peakRatio: 0.12, slideGrip: 0.86, slideLong: 0.74, loadSensitivity: 0.12, side: 140e3, heat: { window: [20, 75], cold: 0.05, hot: 0.15, over: 0, core: 40, bar: 2.3 } },
  fast: { ca: 22, along: 1.4, peakSlip: 0.125, peakRatio: 0.11, slideGrip: 0.85, slideLong: 0.72, loadSensitivity: 0.12, side: 170e3, heat: { window: [30, 85], cold: 0.07, hot: 0.14, over: 0, core: 40, bar: 2.3 } },
  semi: { tread: 0.9, wet: 0.88, ca: 26, along: 1.4, peakSlip: 0.115, peakRatio: 0.1, slideGrip: 0.83, slideLong: 0.7, loadSensitivity: 0.1, side: 190e3, heat: { window: [50, 95], cold: 0.12, hot: 0.14, over: 15, core: 40, bar: 2 } },
  rain: { tread: 1.35, wet: 1.12, ca: 19, along: 1.4, peakSlip: 0.135, peakRatio: 0.12, slideGrip: 0.87, slideLong: 0.77, loadSensitivity: 0.12, side: 160e3, heat: { window: [10, 60], cold: 0.03, hot: 0.3, over: 0, core: 40, bar: 2.3 } }, // (deep grooves, soft rubber: it cooks on a dry road)
  winter: { tread: 1.25, wet: 0.95, ca: 15, along: 1.4, peakSlip: 0.15, peakRatio: 0.13, slideGrip: 0.88, slideLong: 0.77, loadSensitivity: 0.13, side: 120e3, heat: { window: [-12, 45], cold: 0.02, hot: 0.2, over: 0, core: 20, bar: 2.3 } }, // (studless: soft, deep-cut blocks that squirm on a dry road)
  slick: { tread: 0.55, wet: 0.7, ca: 30, along: 1.4, peakSlip: 0.105, peakRatio: 0.09, slideGrip: 0.82, slideLong: 0.68, loadSensitivity: 0.09, side: 210e3, heat: { window: [70, 110], cold: 0.22, hot: 0.16, warm: 70, core: 75, bar: 1.9, through: 50 } },
};
// Friction on winter ground, the tyre's own whatever it does on a dry road (design/physics/132-snow-ice.md, 5a): packed snow,
// fresh snow, slush, ice at -8 °C, ice at -1 °C.
const SNOW_MU = {
  winter: [0.40, 0.34, 0.50, 0.14, 0.09], road: [0.26, 0.24, 0.45, 0.10, 0.065], semi: [0.20, 0.20, 0.38, 0.08, 0.055], slick: [0.15, 0.16, 0.28, 0.06, 0.045],
};
const FITTED = { sport: 'fast', semi: 'semi', slick: 'slick', rain: 'rain', winter: 'winter' }; // the garage's grades
const kindOf = (c, grade) => TYRE_KINDS[FITTED[grade] ?? (/slick/i.test(c.tyre) ? 'slick' : /R888|A052|Trofeo|V720|Cup 2/.test(c.tyre) ? 'semi' : /bias|Wide Oval/.test(c.tyre) ? 'bias' : /period|145R12|70 HR14/.test(c.tyre) ? 'old' : /P Zero|Pilot S|Pilot Super|SportContact|Sport Maxx|A13|concept|RE070/.test(c.tyre) ? 'fast' : 'road')];

// Tread widths, m, front and rear, from the sizes on the side walls (inches or bias sizes: written out).
const WIDTHS = { 'suzuki-carry-truck': [0.127, 0.127], 'suzuki-carry-van': [0.145, 0.145], 'ford-mustang-67': [0.195, 0.195], 'mercedes-amg-gt3': [0.3, 0.31] };
function widthsOf(id, c) {
  if (WIDTHS[id]) return WIDTHS[id];
  const w = [...c.tyre.matchAll(/(\d{3})(?=\/\d| R1)/g)].map((q) => q[1] / 1000);
  return w.length ? [w[0], w.at(-1)] : [0.225, 0.225];
}

export function statsFor(id, config = {}) {
  const c = carOf(id), e = engineOf(c, config);
  const mass = c.m - weightCut(c, pick(config, 'weight', WEIGHT)) + (e.kg ?? 0);
  return {
    mass, hp: e.hp, nm: e.nm, at: e.at, redline: e.redline, engine: e.name,
    front: c.fw, layout: c.d, kgPerHp: mass / e.hp, gears: c.r.length,
    diff: diffOf(c, config).name, tyre: c.tyre,
  };
}

// The drive.js spec for this car with these parts.
export function buildSpec(id, config = {}) {
  const c = carOf(id), e = engineOf(c, config), st = statsFor(id, config);
  const B = BASE_SPEC, mass = st.mass + DRIVER, k = mass / B.mass; // things that scale with mass
  const [cg, yaw] = WEIGHTS[id] ?? [0.48, 0.25];
  const df = diffOf(c, config);
  const grade = graded(config), kind = kindOf(c, grade);
  const grip = grade === 'stock' ? c.grip : grade === 'rain' ? TYRE_GRIP.rain : grade === 'winter' ? TYRE_GRIP.winter * Math.min(1, c.grip) : Math.max(c.grip, TYRE_GRIP[grade]);
  const fd = c.fd * FINAL_GAIN[pick(config, 'final', FINAL)];
  // Lighter weight comes out of the cabin and panels: the split barely moves.
  const fw = c.fw + (e.kg ?? 0) * (c.fw > 0.5 ? 1 : 0.5) / st.mass * 0.5;
  const scaleDiff = (d) => ({ preload: d.preload * k, accel: d.accel, decel: d.decel });
  const peak = Math.max(...torqueCurve(e).map((p) => p[1]));
  const box = BOXES[BOX_OF[id] ?? 'manual'], drag = (e.l * 1e5) / (4 * Math.PI * 1000) * (e.rotary ? 0.8 : 1); // N·m per bar
  const redline = e.redline;
  const caps = [0];
  for (let r = 3000; r < redline - 300; r += 1000) caps.push(r);
  return {
    ...B,
    id,
    mass, // (with its driver)
    frontWeight: fw,
    ride: rideOf(id, mass),
    axles: axlesOf(id),
    cgOwn: (st.mass * cg + DRIVER * (cg + SEAT)) / mass,
    yawInertia: yaw, pitchInertia: 0.85 * yaw, rollInertia: TALL.has(id) ? 0.2 : 0.17,
    drive: c.d,
    awdSplit: c.split ?? 0.5,
    awdCouple: c.couple ?? 0.5,
    centre: c.centre,
    heat: { ...kind.heat, width: widthsOf(id, c) },
    tyre: { ...B.tyre, ...kind, snow: SNOW_MU[grade === 'winter' ? 'winter' : kind === TYRE_KINDS.semi ? 'semi' : kind === TYRE_KINDS.slick ? 'slick' : 'road'], mu: B.tyre.mu * grip * (GRIP[id]?.[0] ?? 1), muLong: B.tyre.muLong * grip * (GRIP[id]?.[1] ?? 1), rearGrip: c.stagger },
    antiRoll: B.antiRoll.map((v) => v * k),
    setups: Object.fromEntries(Object.entries(B.setups).map(([n, s]) => [n, { ...s, antiRoll: s.antiRoll.map((v) => v * k) }])),
    bumpStop: B.bumpStop * k,
    engine: {
      ...B.engine,
      redline,
      torque: torqueCurve(e),
      inertia: 0.05 + 0.075 * e.l,
      // On a shut throttle: rubbing (Heywood's fit) and pumping, bar × litres.
      friction: [(0.97 + 0.7) * drag, (0.15 / 1e3) * drag, (0.05 / 1e6) * drag],
      turbo: e.turbo ? { size: e.turbo[0], base: e.turbo[1], second: e.second } : null,
    },
    shiftTime: box[0], clutchIn: box[1], quickBox: box[0] < 0.05,
    shaft: { FWD: 14e3, RWD: 20e3, AWD: 25e3 }[c.d] * mass / 1500, play: OLD.has(id) ? 0.06 : 0.025,
    efficiency: { FWD: 0.94, RWD: 0.91, AWD: 0.88 }[c.d], // gears and bearings alone (a rolling road's 14 % has the tyres in it, and they are counted at the tyres)
    gears: c.r,
    finalDrive: fd,
    rolling: rollingOf(id),
    loud: HUSHED.has(id) ? 0.7 : LOUD[RIDE_OF[id]] ?? 1, rock: ROCK[id] ?? 0,
    clutchTorque: peak * 1.25,
    upshiftRpm: redline - 350,
    downshiftRpm: Math.max(1700, Math.round(redline * 0.27)),
    rpmCaps: caps,
    diff: scaleDiff(df),
    diffLive: !!df.live, // its lock follows how much the driven wheels slip
    diffFront: c.d === 'AWD' ? scaleDiff(DIFFS.open) : scaleDiff(df),
    brakeTorque: B.brakeTorque * k * c.brake * BRAKE_GAIN[pick(config, 'brakes', BRAKES)],
    // Brake bias follows the car, as real ones are set up: the front's share of the load
    // while braking at the tyres' limit (static split + transfer h/L ≈ 0.19 × ~1.2 g × tyre
    // grip). A light nose (rear engine) gets more rear brake, a nose-heavy FWD more front.
    // On the 1550 kg base (fw 0.47, grip 1.05) it comes out at its tuned 0.68.
    brakeFront: Math.min(0.75, Math.max(0.52, fw + 0.19 * 1.2 * grip - 0.03)),
    handbrakeTorque: B.handbrakeTorque * k,
    steerRatio: RATIO[id] ?? 14,
    brakes: brakesOf(id, pick(config, 'brakes', BRAKES)),
    cdA: c.cdA,
    clA: c.clA,
    ...aeroOf(c === CARS[id] ? id : 'ferrari-f599', config),
  };
}
