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
// torque), redline, kg (added mass), turbo (softer bottom end) }.
// Common tier options for every car (their numbers below are per car).
const BRAKES = [['stock', 'Stock'], ['pads', 'Sport pads + lines'], ['bbk', 'Big brake kit'], ['race', 'Race (6-pot, 2-piece discs)']];
const BRAKE_GAIN = { stock: 1, pads: 1.1, bbk: 1.25, race: 1.4 };
const TYRES = [['stock', 'Stock'], ['sport', 'Sport (200 tw)'], ['semi', 'Semi-slick'], ['slick', 'Slick']];
const TYRE_GRIP = { sport: 1.04, semi: 1.12, slick: 1.2 }; // (stock: the car's own)
const WEIGHT = [['stock', 'Stock'], ['light', 'Light (carbon bonnet, buckets)'], ['stripped', 'Stripped (no interior, cage)']];
const FINAL = [['short', 'Short'], ['stock', 'Stock'], ['long', 'Long']];
const FINAL_GAIN = { short: 1.12, stock: 1, long: 0.9 };
// Limited-slip diffs: preload (N·m) and lock-up per N·m of drive / of engine braking,
// at the 1550 kg the base was tuned on (scaled to each car's mass).
const DIFFS = {
  open: { name: 'Open', preload: 0, accel: 0.02, decel: 0 },
  helical: { name: 'Helical (Torsen)', preload: 15, accel: 0.25, decel: 0.06 },
  oneway: { name: '1-way LSD', preload: 60, accel: 0.35, decel: 0.01 },
  onehalf: { name: '1.5-way LSD', preload: 80, accel: 0.3, decel: 0.12 },
  twoway: { name: '2-way LSD', preload: 120, accel: 0.4, decel: 0.35 },
  active: { name: 'Active e-diff', preload: 70, accel: 0.32, decel: 0.1 },
};

// d: drive layout; m: kerb kg; fw: front share; r: gear ratios; fd: final drive;
// grip: stock tyre (1 = the base's sports tyre); stagger: rear grip vs front (wider
// rears); brake: stock brakes vs the base's; cdA, clA: drag and downforce areas (m²);
// diff: stock diff, diffs: the ones that fit; split: AWD share to the front, couple:
// how hard the centre coupling holds the axles together (0..1).
export const CARS = {
  'toyota-gt86': {
    d: 'RWD', m: 1250, fw: 0.53, r: [3.626, 2.188, 1.541, 1.213, 1.0, 0.767], fd: 4.1, grip: 0.92, stagger: 1, brake: 0.95, cdA: 0.61, clA: 0.1,
    diff: 'helical', diffs: ['open', 'helical', 'oneway', 'onehalf', 'twoway'], tyre: 'Michelin Primacy HP 215/45 R17',
    engines: [
      { name: 'FA20 2.0 flat-4', hp: 200, at: 7000, nm: 205, from: 6400, to: 6600, redline: 7450 },
      { name: 'FA20 + headers & tune', hp: 225, at: 7100, nm: 225, from: 4400, to: 6800, redline: 7450 },
      { name: 'FA20 supercharger kit', hp: 300, at: 7000, nm: 300, from: 4000, to: 6600, redline: 7450, kg: 12, turbo: true },
      { name: 'FA20 turbo kit', hp: 360, at: 6500, nm: 420, from: 3800, to: 6000, redline: 7200, kg: 20, turbo: true },
    ],
  },
  'ferrari-daytona-sp3': {
    d: 'RWD', m: 1570, fw: 0.42, r: [3.08, 2.19, 1.63, 1.29, 1.03, 0.84, 0.69], fd: 4.44, grip: 1.08, stagger: 1.15, brake: 1.2, cdA: 0.7, clA: 0.9,
    diff: 'active', diffs: ['active', 'onehalf', 'twoway'], tyre: 'Pirelli P Zero Corsa 265/30 R20 · 345/30 R21',
    engines: [
      { name: 'F140HC 6.5 V12', hp: 829, at: 9250, nm: 697, from: 6000, to: 7250, redline: 9500 },
      { name: 'F140HC + track calibration', hp: 860, at: 9300, nm: 715, from: 6000, to: 7300, redline: 9500 },
    ],
  },
  'alpine-a110': {
    d: 'RWD', m: 680, fw: 0.38, r: [3.61, 2.33, 1.61, 1.21, 0.97], fd: 4.375, grip: 0.82, stagger: 1.1, brake: 0.85, cdA: 0.55, clA: 0,
    diff: 'open', diffs: ['open', 'oneway', 'onehalf', 'twoway'], tyre: 'Michelin XAS 165 R13 front, 185/70 R13 rear (period)',
    engines: [
      { name: '1296 cc 1300G (Gordini)', hp: 105, at: 6750, nm: 108, from: 5000, to: 5500, redline: 7200 },
      { name: '1565 cc 1600S', hp: 138, at: 6000, nm: 144, from: 5000, to: 5000, redline: 7000 },
      { name: '1796 cc Group 4 (Mignotet)', hp: 172, at: 7200, nm: 175, from: 5500, to: 5500, redline: 7600 },
    ],
  },
  'mazda-rx7': {
    d: 'RWD', m: 1280, fw: 0.5, r: [3.483, 2.015, 1.391, 1.0, 0.719], fd: 4.1, grip: 0.98, stagger: 1, brake: 1, cdA: 0.6, clA: 0.15,
    diff: 'helical', diffs: ['open', 'helical', 'oneway', 'onehalf', 'twoway'], tyre: 'Bridgestone Potenza 225/50 R16',
    engines: [
      { name: '13B-REW twin-turbo rotary', hp: 280, at: 6500, nm: 314, from: 5000, to: 5000, redline: 8000, turbo: true },
      { name: '13B-REW ported, intake & exhaust', hp: 330, at: 7000, nm: 340, from: 5000, to: 6500, redline: 8000, turbo: true },
      { name: '13B single turbo (T78)', hp: 450, at: 7000, nm: 480, from: 5000, to: 6800, redline: 8500, kg: 10, turbo: true },
      { name: '20B three-rotor swap', hp: 520, at: 7500, nm: 560, from: 5500, to: 7000, redline: 9000, kg: 30, turbo: true },
    ],
  },
  'lotus-elise': {
    d: 'RWD', m: 725, fw: 0.38, r: [3.17, 1.84, 1.31, 1.03, 0.76], fd: 3.94, grip: 1, stagger: 1.12, brake: 0.9, cdA: 0.6, clA: 0,
    diff: 'open', diffs: ['open', 'helical', 'oneway', 'onehalf', 'twoway'], tyre: 'Yokohama A539 185/55 R15 · 205/50 R16',
    engines: [
      { name: 'Rover K-series 1.8', hp: 120, at: 5500, nm: 165, from: 3000, to: 3000, redline: 7000 },
      { name: 'K-series 1.8 VVC', hp: 145, at: 7000, nm: 174, from: 4500, to: 4500, redline: 7200 },
      { name: 'Honda K20 swap', hp: 220, at: 7800, nm: 206, from: 6500, to: 6500, redline: 8200, kg: 5 },
      { name: 'K20 supercharged', hp: 300, at: 7800, nm: 280, from: 4500, to: 7000, redline: 8200, kg: 18, turbo: true },
    ],
  },
  'porsche-cayman': {
    d: 'RWD', m: 1320, fw: 0.45, r: [3.31, 1.95, 1.41, 1.13, 0.95, 0.81], fd: 3.89, grip: 1.04, stagger: 1.12, brake: 1.1, cdA: 0.62, clA: 0.2,
    diff: 'oneway', diffs: ['open', 'oneway', 'onehalf', 'twoway', 'active'], tyre: 'Michelin Pilot Sport 235/40 R19 · 265/40 R19',
    engines: [
      { name: '3.4 flat-6 (981 S)', hp: 325, at: 7400, nm: 370, from: 4500, to: 5800, redline: 7800 },
      { name: 'GTS power kit', hp: 340, at: 7400, nm: 380, from: 4750, to: 5800, redline: 7800 },
      { name: '3.8 flat-6 (GT4) swap', hp: 385, at: 7400, nm: 420, from: 4750, to: 6000, redline: 7800, kg: 15 },
      { name: '3.8 Clubsport, headers', hp: 425, at: 7600, nm: 440, from: 5000, to: 6250, redline: 8000, kg: 15 },
    ],
  },
  'nissan-idx': {
    d: 'RWD', m: 1200, fw: 0.53, r: [3.626, 2.188, 1.541, 1.213, 1.0, 0.767], fd: 4.1, grip: 1, stagger: 1.08, brake: 1, cdA: 0.62, clA: 0.15,
    diff: 'helical', diffs: ['open', 'helical', 'oneway', 'onehalf', 'twoway'], tyre: '225/40 R19 · 245/40 R19 (concept)',
    engines: [
      { name: '1.6 DIG-T (concept)', hp: 200, at: 5600, nm: 250, from: 2000, to: 5200, redline: 6600, turbo: true },
      { name: 'SR20DET (S15) swap', hp: 250, at: 6400, nm: 275, from: 4800, to: 4800, redline: 7500, kg: 15, turbo: true },
      { name: 'SR20DET big turbo', hp: 380, at: 7000, nm: 420, from: 4500, to: 6500, redline: 7800, kg: 20, turbo: true },
    ],
  },
  'ferrari-f599': {
    d: 'RWD', m: 1690, fw: 0.47, r: [3.15, 2.18, 1.57, 1.19, 0.94, 0.76], fd: 4.18, grip: 1.05, stagger: 1.12, brake: 1.15, cdA: 0.67, clA: 0.3,
    diff: 'active', diffs: ['active', 'onehalf', 'twoway'], tyre: 'Pirelli P Zero 245/40 R19 · 305/35 R20',
    engines: [
      { name: 'F140C 6.0 V12', hp: 612, at: 7600, nm: 608, from: 5600, to: 5600, redline: 8400 },
      { name: 'F140FE (599 GTO spec)', hp: 661, at: 8250, nm: 620, from: 6500, to: 6500, redline: 8650 },
      { name: 'Novitec twin supercharger', hp: 888, at: 7300, nm: 820, from: 5800, to: 6500, redline: 8400, kg: 25, turbo: true },
    ],
  },
  'corvette-stingray': {
    d: 'RWD', m: 1496, fw: 0.5, r: [2.97, 2.07, 1.43, 1.0, 0.71, 0.57, 0.48], fd: 3.42, grip: 1.04, stagger: 1.12, brake: 1.05, cdA: 0.65, clA: 0.25,
    diff: 'active', diffs: ['open', 'oneway', 'onehalf', 'twoway', 'active'], tyre: 'Michelin Pilot Super Sport 245/35 R19 · 285/30 R20',
    engines: [
      { name: 'LT1 6.2 V8', hp: 455, at: 6000, nm: 624, from: 4600, to: 4600, redline: 6600 },
      { name: 'LT1 cam & headers', hp: 520, at: 6400, nm: 650, from: 4800, to: 5200, redline: 6800 },
      { name: 'LT4 supercharged (Z06) swap', hp: 650, at: 6400, nm: 881, from: 3600, to: 4400, redline: 6600, kg: 30, turbo: true },
      { name: 'LT4 pulley & tune', hp: 750, at: 6500, nm: 950, from: 3800, to: 4800, redline: 6600, kg: 30, turbo: true },
    ],
  },
  'porsche-panamera': {
    d: 'AWD', split: 0.35, couple: 0.5, m: 1995, fw: 0.54, r: [5.97, 3.24, 2.08, 1.42, 1.05, 0.84, 0.68, 0.53], fd: 2.86, grip: 1.02, stagger: 1.1, brake: 1.05, cdA: 0.7, clA: 0.1,
    diff: 'active', diffs: ['open', 'onehalf', 'active'], tyre: 'Pirelli P Zero 275/40 R20 · 315/35 R20',
    engines: [
      { name: '2.9 V6 twin-turbo (4S)', hp: 440, at: 6000, nm: 550, from: 1750, to: 5500, redline: 6800, turbo: true },
      { name: '4S power kit', hp: 480, at: 6000, nm: 600, from: 1900, to: 5500, redline: 6800, turbo: true },
      { name: '4.0 V8 twin-turbo (Turbo) swap', hp: 550, at: 5750, nm: 770, from: 1960, to: 4500, redline: 6800, kg: 30, turbo: true },
      { name: '4.0 V8, Turbo S tune', hp: 630, at: 6000, nm: 820, from: 2300, to: 4500, redline: 6800, kg: 30, turbo: true },
    ],
  },
  'honda-civic-type-r': {
    d: 'FWD', m: 1380, fw: 0.62, r: [3.625, 2.115, 1.529, 1.125, 0.911, 0.734], fd: 4.111, grip: 1.02, stagger: 1, brake: 1.05, cdA: 0.68, clA: 0.2,
    diff: 'helical', diffs: ['open', 'helical', 'oneway', 'twoway'], tyre: 'Continental SportContact 6 245/30 R20',
    engines: [
      { name: 'K20C1 2.0 turbo', hp: 320, at: 6500, nm: 400, from: 2500, to: 4500, redline: 7000, turbo: true },
      { name: 'K20C1 + Hondata, intake', hp: 360, at: 6500, nm: 460, from: 2800, to: 4800, redline: 7000, turbo: true },
      { name: 'K20C1 big turbo kit', hp: 450, at: 6800, nm: 520, from: 3800, to: 6000, redline: 7400, kg: 10, turbo: true },
    ],
  },
  'nissan-gtr': {
    d: 'AWD', split: 0.25, couple: 0.55, m: 1752, fw: 0.54, r: [4.056, 2.301, 1.595, 1.248, 1.001, 0.796], fd: 3.7, grip: 1.04, stagger: 1.08, brake: 1.15, cdA: 0.6, clA: 0.3,
    diff: 'onehalf', diffs: ['open', 'oneway', 'onehalf', 'twoway'], tyre: 'Dunlop SP Sport Maxx GT 255/40 R20 · 285/35 R20',
    engines: [
      { name: 'VR38DETT 3.8 V6 twin-turbo', hp: 570, at: 6800, nm: 637, from: 3300, to: 5800, redline: 7100, turbo: true },
      { name: 'Stage 1: ECU, downpipes', hp: 640, at: 6800, nm: 760, from: 3500, to: 5800, redline: 7100, turbo: true },
      { name: 'Stage 2: NISMO GT3 turbos', hp: 750, at: 6800, nm: 820, from: 3800, to: 6000, redline: 7100, kg: 5, turbo: true },
      { name: 'Stage 4: big turbos, built block', hp: 1000, at: 7000, nm: 1050, from: 4300, to: 6500, redline: 7600, kg: 15, turbo: true },
    ],
  },
  'dodge-viper': {
    d: 'RWD', m: 1520, fw: 0.49, r: [2.26, 1.58, 1.19, 1.0, 0.77, 0.63], fd: 3.55, grip: 1.1, stagger: 1.12, brake: 1.2, cdA: 0.75, clA: 0.9,
    diff: 'onehalf', diffs: ['open', 'oneway', 'onehalf', 'twoway'], tyre: 'Kumho Ecsta V720 295/25 R19 · 355/30 R19 (ACR)',
    engines: [
      { name: '8.4 V10', hp: 645, at: 6200, nm: 813, from: 5000, to: 5000, redline: 6400 },
      { name: '8.4 V10 cold air & tune', hp: 680, at: 6300, nm: 840, from: 4800, to: 5200, redline: 6500 },
      { name: 'Twin-turbo kit (Hennessey)', hp: 1000, at: 6200, nm: 1150, from: 4000, to: 5200, redline: 6500, kg: 25, turbo: true },
    ],
  },
  'mitsubishi-evo': {
    d: 'AWD', split: 0.5, couple: 0.75, m: 1560, fw: 0.6, r: [2.857, 1.95, 1.444, 1.096, 0.761], fd: 4.687, grip: 1, stagger: 1, brake: 1.05, cdA: 0.7, clA: 0.15,
    diff: 'active', diffs: ['open', 'oneway', 'onehalf', 'active'], tyre: 'Yokohama Advan A13 245/40 R18',
    engines: [
      { name: '4B11T 2.0 turbo', hp: 295, at: 6500, nm: 407, from: 3000, to: 4500, redline: 7000, turbo: true },
      { name: 'FQ-330 tune', hp: 330, at: 6500, nm: 437, from: 3200, to: 4500, redline: 7000, turbo: true },
      { name: 'FQ-400 (stage 2)', hp: 403, at: 6500, nm: 525, from: 3500, to: 5000, redline: 7000, turbo: true },
      { name: '4B11 built, big turbo', hp: 500, at: 7000, nm: 600, from: 4300, to: 6000, redline: 7500, kg: 10, turbo: true },
    ],
  },
  'toyota-ae86': {
    d: 'RWD', m: 940, fw: 0.53, r: [3.587, 2.022, 1.384, 1.0, 0.861], fd: 4.3, grip: 0.86, stagger: 1, brake: 0.85, cdA: 0.6, clA: 0,
    diff: 'open', diffs: ['open', 'oneway', 'onehalf', 'twoway'], tyre: 'Bridgestone 185/60 R14 (period)',
    engines: [
      { name: '4A-GE 1.6 16V', hp: 128, at: 6600, nm: 149, from: 5200, to: 5200, redline: 7600 },
      { name: '4A-GE 20V Silvertop', hp: 158, at: 7400, nm: 162, from: 5200, to: 5600, redline: 8000 },
      { name: '4A-GE 20V Blacktop, ITBs', hp: 185, at: 7800, nm: 180, from: 6000, to: 6400, redline: 8400 },
      { name: '4A-GE turbo kit', hp: 240, at: 7000, nm: 260, from: 4800, to: 6000, redline: 7600, kg: 12, turbo: true },
    ],
  },
  'toyota-supra': {
    d: 'RWD', m: 1520, fw: 0.5, r: [5.25, 3.36, 2.17, 1.72, 1.32, 1.0, 0.82, 0.64], fd: 3.15, grip: 1.04, stagger: 1.1, brake: 1.05, cdA: 0.65, clA: 0.15,
    diff: 'active', diffs: ['open', 'oneway', 'onehalf', 'twoway', 'active'], tyre: 'Michelin Pilot Super Sport 255/35 R19 · 275/35 R19',
    engines: [
      { name: 'B58 3.0 straight-6 turbo', hp: 340, at: 6000, nm: 500, from: 1600, to: 4500, redline: 7000, turbo: true },
      { name: 'B58 (2021 update)', hp: 382, at: 6000, nm: 500, from: 1800, to: 5000, redline: 7000, turbo: true },
      { name: 'Stage 2: tune, downpipe', hp: 450, at: 6000, nm: 650, from: 2500, to: 5000, redline: 7000, turbo: true },
      { name: 'Big turbo (Pure 800)', hp: 650, at: 6800, nm: 750, from: 4000, to: 6200, redline: 7400, kg: 8, turbo: true },
    ],
  },
  'suzuki-carry-truck': {
    d: 'RWD', m: 590, fw: 0.58, r: [3.818, 2.294, 1.500, 1.0], fd: 5.125, grip: 0.74, stagger: 1, brake: 0.7, cdA: 0.9, clA: 0,
    diff: 'open', diffs: ['open', 'oneway', 'onehalf', 'twoway'], tyre: '5.00-12 4PR LT bias (period)',
    engines: [
      { name: 'F5A 543 cc 3-cyl', hp: 28, at: 5500, nm: 39, from: 3500, to: 3500, redline: 6000 },
      { name: 'F6A 657 cc swap', hp: 42, at: 6000, nm: 57, from: 3500, to: 3500, redline: 6500, kg: 5 },
      { name: 'F6A turbo swap (Jimny JA11)', hp: 64, at: 6000, nm: 88, from: 3500, to: 4000, redline: 6800, kg: 15, turbo: true },
      { name: 'F6A turbo, big turbo & ECU', hp: 100, at: 7000, nm: 120, from: 4300, to: 5500, redline: 7500, kg: 20, turbo: true },
    ],
  },
  'suzuki-carry-van': {
    d: 'RWD', m: 780, fw: 0.55, r: [3.652, 2.200, 1.425, 1.0, 0.865], fd: 5.375, grip: 0.78, stagger: 1, brake: 0.75, cdA: 0.95, clA: 0,
    diff: 'open', diffs: ['open', 'oneway', 'onehalf', 'twoway'], tyre: '145R12 6PR LT',
    engines: [
      { name: 'F6A 657 cc 3-cyl', hp: 42, at: 6000, nm: 57, from: 3500, to: 3500, redline: 6500 },
      { name: 'F6A turbo (Every turbo)', hp: 64, at: 6000, nm: 85, from: 3500, to: 4000, redline: 6800, kg: 12, turbo: true },
      { name: 'F6A twin-cam turbo (Alto Works) swap', hp: 64, at: 6500, nm: 103, from: 4000, to: 4500, redline: 7500, kg: 15, turbo: true },
      { name: 'K6A turbo, boost-up & ECU', hp: 95, at: 6800, nm: 135, from: 3800, to: 5000, redline: 7500, kg: 15, turbo: true },
    ],
  },
  'ford-mustang-67': {
    d: 'RWD', m: 1340, fw: 0.56, r: [2.78, 1.93, 1.36, 1.0], fd: 3.25, grip: 0.8, stagger: 1, brake: 0.85, cdA: 0.78, clA: 0,
    diff: 'open', diffs: ['open', 'helical', 'oneway', 'onehalf', 'twoway'], tyre: 'Firestone Wide Oval F70-14 (period)',
    engines: [
      { name: '289 V8 4V (C-code)', hp: 225, at: 4800, nm: 414, from: 3200, to: 3200, redline: 5500 },
      { name: '390 GT V8 (S-code)', hp: 320, at: 4800, nm: 579, from: 3200, to: 3200, redline: 5500, kg: 45 },
      { name: '428 Police Interceptor (Shelby GT500)', hp: 355, at: 5400, nm: 569, from: 3200, to: 3200, redline: 5800, kg: 50 },
      { name: 'Coyote 5.0 crate swap (restomod)', hp: 460, at: 7000, nm: 569, from: 4600, to: 4600, redline: 7500, kg: 20 },
    ],
  },
  'ford-mustang-hoonicorn': {
    d: 'AWD', split: 0.4, couple: 0.6, m: 1360, fw: 0.52, r: [2.92, 2.11, 1.65, 1.36, 1.14, 0.97], fd: 4.1, grip: 1.12, stagger: 1, brake: 1.2, cdA: 0.85, clA: 0.6,
    diff: 'twoway', diffs: ['oneway', 'onehalf', 'twoway'], tyre: 'Toyo Proxes R888R 295/35 R18',
    engines: [
      { name: 'Roush Yates 410 V8 twin-turbo, methanol (V2)', hp: 1400, at: 7000, nm: 1695, from: 4800, to: 6200, redline: 7800, turbo: true },
      { name: 'Roush Yates 410 V8, NA (V1, 2014)', hp: 845, at: 8000, nm: 976, from: 6200, to: 6200, redline: 8500 },
    ],
  },
  'audi-r8': {
    d: 'AWD', split: 0.15, couple: 0.35, m: 1560, fw: 0.44, r: [4.373, 2.709, 1.878, 1.411, 1.126, 0.928], fd: 3.462, grip: 1.04, stagger: 1.12, brake: 1.1, cdA: 0.68, clA: 0.15,
    diff: 'onehalf', diffs: ['open', 'oneway', 'onehalf', 'twoway'], tyre: 'Pirelli P Zero 235/35 R19 · 295/30 R19',
    engines: [
      { name: '4.2 FSI V8', hp: 414, at: 7800, nm: 430, from: 4500, to: 6000, redline: 8250 },
      { name: '4.2 FSI ECU & exhaust', hp: 445, at: 7900, nm: 455, from: 4500, to: 6200, redline: 8250 },
      { name: '4.2 FSI supercharger kit', hp: 560, at: 7500, nm: 540, from: 4500, to: 6500, redline: 8250, kg: 20, turbo: true },
    ],
  },
  'corvette-c7': {
    d: 'RWD', m: 1496, fw: 0.5, r: [2.29, 1.61, 1.21, 1.0, 0.85, 0.71, 0.57], fd: 3.73, grip: 1.06, stagger: 1.12, brake: 1.1, cdA: 0.62, clA: 0.25,
    diff: 'active', diffs: ['open', 'oneway', 'onehalf', 'twoway', 'active'], tyre: 'Michelin Pilot Super Sport 245/35 R19 · 285/30 R20 (Z51)',
    engines: [
      { name: 'LT1 6.2 V8 (performance exhaust)', hp: 460, at: 6000, nm: 630, from: 4600, to: 4600, redline: 6600 },
      { name: 'LT1 intake, headers & tune', hp: 500, at: 6200, nm: 670, from: 4600, to: 5000, redline: 6600 },
      { name: 'LT1 cam & headers', hp: 540, at: 6500, nm: 690, from: 4800, to: 5400, redline: 6900 },
      { name: 'LT1 ProCharger', hp: 650, at: 6400, nm: 800, from: 4500, to: 5500, redline: 6800, kg: 18, turbo: true },
    ],
  },
  'koenigsegg-jesko': {
    d: 'RWD', m: 1420, fw: 0.44, r: [3.81, 3.24, 2.76, 2.35, 2.0, 1.7, 1.45, 1.23, 1.04], fd: 3.4, grip: 1.12, stagger: 1.15, brake: 1.3, cdA: 0.78, clA: 2.2,
    diff: 'active', diffs: ['active', 'onehalf', 'twoway'], tyre: 'Michelin Pilot Sport Cup 2 R 265/35 R20 · 325/30 R21',
    engines: [
      { name: '5.0 V8 twin-turbo (95 RON)', hp: 1280, at: 7800, nm: 1000, from: 2700, to: 6000, redline: 8500, turbo: true },
      { name: '5.0 V8 twin-turbo on E85', hp: 1600, at: 7800, nm: 1500, from: 5100, to: 5100, redline: 8500, turbo: true },
    ],
  },
  'ferrari-488-gt3': {
    d: 'RWD', m: 1260, fw: 0.42, r: [2.55, 2.0, 1.65, 1.4, 1.19, 1.0], fd: 3.46, grip: 1.2, stagger: 1.05, brake: 1.35, cdA: 0.85, clA: 1.8,
    diff: 'onehalf', diffs: ['oneway', 'onehalf', 'twoway'], tyre: 'Pirelli P Zero DHD slick 300/680 R18 · 310/710 R18',
    engines: [
      { name: 'F154CB 3.9 V8 twin-turbo (GT3 BoP)', hp: 550, at: 6750, nm: 650, from: 3500, to: 6000, redline: 7250, turbo: true },
      { name: 'BoP relief (more boost)', hp: 580, at: 6750, nm: 690, from: 3500, to: 6000, redline: 7250, turbo: true },
      { name: 'Unrestricted (no BoP)', hp: 620, at: 7000, nm: 730, from: 3800, to: 6250, redline: 7500, turbo: true },
    ],
  },
  'mercedes-amg-gt3': {
    d: 'RWD', m: 1285, fw: 0.47, r: [2.72, 2.11, 1.73, 1.46, 1.21, 1.0], fd: 3.38, grip: 1.2, stagger: 1.05, brake: 1.35, cdA: 0.85, clA: 1.8,
    diff: 'onehalf', diffs: ['oneway', 'onehalf', 'twoway'], tyre: 'Pirelli P Zero DHD slick 30/68-18 · 31/71-18',
    engines: [
      { name: 'M159 6.2 V8 (GT3 BoP)', hp: 520, at: 6250, nm: 600, from: 4500, to: 5500, redline: 7200 },
      { name: 'BoP relief (bigger restrictor)', hp: 550, at: 6500, nm: 630, from: 4500, to: 5750, redline: 7200 },
      { name: 'Unrestricted (no BoP)', hp: 600, at: 7000, nm: 660, from: 4750, to: 6000, redline: 7500 },
    ],
  },
  'toyota-gr86': {
    d: 'RWD', m: 1275, fw: 0.53, r: [3.626, 2.188, 1.541, 1.213, 1.0, 0.767], fd: 4.3, grip: 0.98, stagger: 1, brake: 1, cdA: 0.61, clA: 0.1,
    diff: 'helical', diffs: ['open', 'helical', 'oneway', 'onehalf', 'twoway'], tyre: 'Michelin Pilot Sport 4 215/40 R18',
    engines: [
      { name: 'FA24 2.4 flat-4', hp: 231, at: 7000, nm: 250, from: 3700, to: 3700, redline: 7400 },
      { name: 'FA24 + headers & tune', hp: 255, at: 7200, nm: 270, from: 3800, to: 6400, redline: 7600 },
      { name: 'FA24 supercharger kit', hp: 330, at: 7000, nm: 330, from: 4000, to: 6500, redline: 7500, kg: 12, turbo: true },
      { name: 'FA24 turbo kit', hp: 400, at: 6500, nm: 450, from: 3800, to: 6000, redline: 7400, kg: 20, turbo: true },
    ],
  },
  'toyota-gr86-widebody': {
    // the GR86 on a wide-body kit: carbon bonnet, roof and wing, wider tyres, big brakes, downforce
    d: 'RWD', m: 1240, fw: 0.53, r: [3.626, 2.188, 1.541, 1.213, 1.0, 0.767], fd: 4.3, grip: 1.1, stagger: 1.04, brake: 1.2, cdA: 0.72, clA: 0.5,
    diff: 'onehalf', diffs: ['open', 'helical', 'oneway', 'onehalf', 'twoway'], tyre: 'Yokohama Advan A052 265/35 R18 · 275/35 R18',
    engines: [
      { name: 'FA24 2.4 flat-4', hp: 231, at: 7000, nm: 250, from: 3700, to: 3700, redline: 7400 },
      { name: 'FA24 + headers & tune', hp: 255, at: 7200, nm: 270, from: 3800, to: 6400, redline: 7600 },
      { name: 'FA24 supercharger kit', hp: 330, at: 7000, nm: 330, from: 4000, to: 6500, redline: 7500, kg: 12, turbo: true },
      { name: 'FA24 turbo kit', hp: 400, at: 6500, nm: 450, from: 3800, to: 6000, redline: 7400, kg: 20, turbo: true },
    ],
  },
  'porsche-911-996': {
    d: 'RWD', m: 1320, fw: 0.38, r: [3.82, 2.2, 1.52, 1.22, 1.02, 0.84], fd: 3.44, grip: 0.96, stagger: 1.15, brake: 1, cdA: 0.58, clA: 0.05,
    diff: 'open', diffs: ['open', 'oneway', 'onehalf', 'twoway'], tyre: 'Michelin Pilot Sport 205/50 ZR17 · 255/40 ZR17',
    engines: [
      { name: 'M96/01 3.4 flat-6', hp: 296, at: 6800, nm: 350, from: 4600, to: 4600, redline: 7300 },
      { name: 'M96/03 3.6 (996.2) swap', hp: 316, at: 6800, nm: 370, from: 4250, to: 4250, redline: 7300, kg: 5 },
      { name: '3.8 stroker, cams, headers', hp: 360, at: 7000, nm: 410, from: 4500, to: 5500, redline: 7400, kg: 5 },
      { name: 'Mezger 3.6 (GT3) swap', hp: 355, at: 7200, nm: 370, from: 5000, to: 5000, redline: 7800, kg: 10 },
    ],
  },
  'honda-nsx-r': {
    d: 'RWD', m: 1270, fw: 0.42, r: [3.066, 1.956, 1.428, 1.125, 0.914, 0.717], fd: 4.235, grip: 1.0, stagger: 1.1, brake: 1.05, cdA: 0.6, clA: 0.25,
    diff: 'onehalf', diffs: ['open', 'oneway', 'onehalf', 'twoway'], tyre: 'Bridgestone Potenza RE070 215/45 R16 · 255/40 R17',
    engines: [
      { name: 'C32B 3.2 V6 VTEC', hp: 290, at: 7300, nm: 304, from: 5300, to: 5300, redline: 8000 },
      { name: 'C32B + ITBs, headers & tune', hp: 320, at: 7800, nm: 320, from: 5500, to: 6500, redline: 8300 },
      { name: 'C32B supercharger kit', hp: 400, at: 7500, nm: 390, from: 4500, to: 6500, redline: 8000, kg: 15, turbo: true },
      { name: 'C32B twin-turbo', hp: 480, at: 7000, nm: 480, from: 4500, to: 6000, redline: 7800, kg: 25, turbo: true },
    ],
  },
  'ford-focus-rs': {
    d: 'AWD', split: 0.45, couple: 0.5, m: 1530, fw: 0.59, r: [3.23, 2.1, 1.49, 1.0, 0.86, 0.69], fd: 4.06, grip: 1.0, stagger: 1, brake: 1.05, cdA: 0.72, clA: 0.15,
    diff: 'active', diffs: ['open', 'oneway', 'onehalf', 'active'], tyre: 'Michelin Pilot Sport 4S 235/35 R19',
    engines: [
      { name: 'EcoBoost 2.3 turbo', hp: 350, at: 6000, nm: 440, from: 2000, to: 4500, redline: 6800, turbo: true },
      { name: 'EcoBoost + intake, downpipe & tune', hp: 400, at: 6000, nm: 540, from: 2500, to: 4500, redline: 6800, turbo: true },
      { name: 'EcoBoost hybrid turbo', hp: 480, at: 6500, nm: 600, from: 3000, to: 5000, redline: 7000, kg: 5, turbo: true },
    ],
  },
  'nissan-fairlady-z-s30': {
    d: 'RWD', m: 1150, fw: 0.53, r: [3.321, 2.077, 1.308, 1.0, 0.864], fd: 3.7, grip: 0.82, stagger: 1, brake: 0.8, cdA: 0.75, clA: 0,
    diff: 'open', diffs: ['open', 'oneway', 'onehalf', 'twoway'], tyre: 'Bridgestone 195/70 HR14',
    engines: [
      { name: 'L28E 2.8 straight-6', hp: 150, at: 5200, nm: 221, from: 4000, to: 4000, redline: 6000 },
      { name: 'L28 triple Webers, cam & headers', hp: 220, at: 6800, nm: 260, from: 4800, to: 5500, redline: 7200 },
      { name: 'L28 3.1 stroker race build', hp: 280, at: 7500, nm: 300, from: 5500, to: 6500, redline: 8000 },
      { name: 'RB26 swap', hp: 330, at: 6800, nm: 370, from: 4400, to: 5500, redline: 7600, kg: 40, turbo: true },
    ],
  },
  'alfa-romeo-4c': {
    // carbon tub, mid-engine, 6-speed twin-clutch; staggered tyres
    d: 'RWD', m: 1100, fw: 0.4, r: [3.82, 2.37, 1.65, 1.18, 0.91, 0.72], fd: 3.55, grip: 1.0, stagger: 1.12, brake: 1.05, cdA: 0.62, clA: 0.1,
    diff: 'open', diffs: ['open', 'oneway', 'onehalf', 'twoway'], tyre: 'Pirelli P Zero 205/45 R17 · 235/40 R18',
    engines: [
      { name: '1750 TBi 1.75 turbo', hp: 240, at: 6000, nm: 350, from: 2200, to: 4250, redline: 6500, turbo: true },
      { name: '1750 TBi + intake, exhaust & tune', hp: 280, at: 6000, nm: 400, from: 2500, to: 4500, redline: 6800, turbo: true },
      { name: '1750 TBi hybrid turbo', hp: 340, at: 6500, nm: 430, from: 3000, to: 5000, redline: 7000, kg: 5, turbo: true },
    ],
  },
  'honda-s2000': {
    // front-mid engine behind the axle, 50:50, Torsen LSD, 6-speed manual
    d: 'RWD', m: 1260, fw: 0.5, r: [3.133, 2.045, 1.481, 1.161, 0.971, 0.811], fd: 4.1, grip: 0.98, stagger: 1.1, brake: 1, cdA: 0.6, clA: 0,
    diff: 'onehalf', diffs: ['open', 'oneway', 'onehalf', 'twoway'], tyre: 'Bridgestone Potenza S-02 205/55 R16 · 225/50 R16',
    engines: [
      { name: 'F20C 2.0 VTEC', hp: 240, at: 8300, nm: 208, from: 7500, to: 7500, redline: 9000 },
      { name: 'F20C + intake, header & tune', hp: 265, at: 8500, nm: 220, from: 7500, to: 7800, redline: 9200 },
      { name: 'F22C1 2.2 (AP2) swap', hp: 240, at: 7800, nm: 220, from: 6500, to: 6500, redline: 8200 },
      { name: 'F20C turbo kit', hp: 360, at: 7500, nm: 340, from: 4500, to: 7000, redline: 8500, kg: 15, turbo: true },
    ],
  },
  'mclaren-765lt': {
    // carbon tub, mid-engine, 7-speed twin-clutch; Trofeo R semi-slicks. The real car's open diff
    // leans on brake steer, which isn't modelled: open spins it (lab: held β47°, lift β29°), so a
    // 1.5-way stands in by default. Brakes 1.2 (1.3 locked the fronts for 0.05 s).
    d: 'RWD', m: 1339, fw: 0.42, r: [3.98, 2.61, 1.91, 1.48, 1.16, 0.91, 0.69], fd: 3.8, grip: 1.12, stagger: 1.15, brake: 1.2, cdA: 0.72, clA: 0.9,
    diff: 'onehalf', diffs: ['open', 'onehalf', 'twoway'], tyre: 'Pirelli P Zero Trofeo R 245/35 R19 · 305/30 R20',
    engines: [
      { name: 'M840T 4.0 V8 twin-turbo', hp: 745, at: 7500, nm: 800, from: 5000, to: 6000, redline: 8500, turbo: true },
      { name: 'M840T + tune & downpipes', hp: 820, at: 7500, nm: 880, from: 4500, to: 6500, redline: 8500, turbo: true },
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
};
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
  return { cd: a[0], len: a[1], clAF: f, clAR: r, clA, aeroFront: Math.abs(clA) > 1e-6 ? f / clA : a[3], aeroHeight: height, cdAExtra: extra };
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
  const B = BASE_SPEC, k = st.mass / B.mass; // things that scale with mass
  const df = diffOf(c, config);
  const grip = pick(config, 'tyreGrade', TYRES) === 'stock' ? c.grip : Math.max(c.grip, TYRE_GRIP[config.tyreGrade]);
  const fd = c.fd * FINAL_GAIN[pick(config, 'final', FINAL)];
  // Lighter weight comes out of the cabin and panels: the split barely moves.
  const fw = c.fw + (e.kg ?? 0) * (c.fw > 0.5 ? 1 : 0.5) / st.mass * 0.5;
  const scaleDiff = (d) => ({ preload: d.preload * k, accel: d.accel, decel: d.decel });
  const peak = Math.max(...torqueCurve(e).map((p) => p[1]));
  const redline = e.redline;
  const caps = [0];
  for (let r = 3000; r < redline - 300; r += 1000) caps.push(r);
  return {
    ...B,
    id,
    mass: st.mass,
    frontWeight: fw,
    drive: c.d,
    awdSplit: c.split ?? 0.5,
    awdCouple: c.couple ?? 0.5,
    tyre: { ...B.tyre, mu: B.tyre.mu * grip, muLong: B.tyre.muLong * grip, rearGrip: c.stagger },
    antiRoll: B.antiRoll.map((v) => v * k),
    setups: Object.fromEntries(Object.entries(B.setups).map(([n, s]) => [n, { ...s, antiRoll: s.antiRoll.map((v) => v * k) }])),
    bumpStop: B.bumpStop * k,
    engine: {
      ...B.engine,
      redline,
      torque: torqueCurve(e),
      inertia: B.engine.inertia * Math.min(1.4, Math.max(0.45, peak / 600)),
      friction: [B.engine.friction[0] * peak / 800, B.engine.friction[1] * peak / 800],
    },
    gears: c.r,
    finalDrive: fd,
    clutchTorque: peak * 1.25,
    upshiftRpm: redline - 350,
    downshiftRpm: Math.max(1700, Math.round(redline * 0.27)),
    rpmCaps: caps,
    diff: scaleDiff(df),
    diffFront: c.d === 'AWD' ? scaleDiff(DIFFS.open) : scaleDiff(df),
    brakeTorque: B.brakeTorque * k * c.brake * BRAKE_GAIN[pick(config, 'brakes', BRAKES)],
    // Brake bias follows the car, as real ones are set up: the front's share of the load
    // while braking at the tyres' limit (static split + transfer h/L ≈ 0.19 × ~1.2 g × tyre
    // grip). A light nose (rear engine) gets more rear brake, a nose-heavy FWD more front.
    // On the 1550 kg base (fw 0.47, grip 1.05) it comes out at its tuned 0.68.
    brakeFront: Math.min(0.75, Math.max(0.52, fw + 0.19 * 1.2 * grip - 0.03)),
    handbrakeTorque: B.handbrakeTorque * k,
    cdA: c.cdA,
    clA: c.clA,
    ...aeroOf(c === CARS[id] ? id : 'ferrari-f599', config),
  };
}
