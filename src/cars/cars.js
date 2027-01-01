import { glare, lensGeometry, lensMaterial } from '../effects/lamps.js';
import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { GRADIENT, createKitMaterials, assignKitMaterials, setKitColours } from './kit/materials.js';
import { RIM_STYLES, buildRim } from './kit/rims.js';
import { OUT_OF, rememberWheel, shapeWheel, addWhiteWall } from './kit/wheels.js';
import { AERO_OPTIONS, createSurface, buildAero } from './kit/aero.js';
import { BODYWORK_DEFAULTS, prepareBodywork, applyBodywork, bodyworkOffsets } from './kit/bodywork.js';
import { SECTIONS, assembleBody, ATLAS_COLS, ATLAS_ROWS } from './kit/sections.js';
import { buildLowPoly } from './lowpoly.js';
import { buildSpec } from '../driving/specs.js';

export { RIM_STYLES, AERO_OPTIONS, SECTIONS };

// Every car model. `paint` / `rims` are the palette colours of the body paint and rims
// in that model's texture; `mirrors` is a box around the wing mirrors (body-local
// metres) so they can be cut out, or null if the model has none.
const OUTLINE_BOLD = 1.5;

export const MODELS = [
  {
    // The GT86's twin, a Subaru BRZ (2019) in the ARS GT wide kit on Apex VS-5RS rims, boiled
    // down by tools/lowpoly-convert.mjs (brz) and laid into the F599 file's palette and layout
    // by lowpoly.js; its own wheels kept. (Id kept: saves, races and the AI know it by it.)
    // 2.57 m wheelbase, 1.66 m track. (The old GT86 model: toyota-gt86/gt86_lp.glb.)
    id: 'toyota-gt86', name: 'Tsubame Ryu',
    url: './assets/models/ferrari-f599/source/ferrari-f599.glb', build: buildLowPoly('./assets/models/subaru-brz/brz_lp.glb'),
    paint: [110, 15, 31], rims: [138, 141, 145],
    mirrors: null,
    config: { paint: '#e2541c', rims: '#2a2c30' }, // orange, dark wheels
    physics: { likeTrack: 1.81 }, // drive like the F599 the handling was tuned on (drive.js)
  },
  {
    // Ferrari Daytona SP3, the same way (~5 k triangles). 2.64 m wheelbase, 1.69 m track.
    id: 'ferrari-daytona-sp3', name: 'Vespertino Aurora',
    url: './assets/models/ferrari-f599/source/ferrari-f599.glb', build: buildLowPoly('./assets/models/ferrari-daytona-sp3/sp3_lp.glb', { wheel: { // clean built wheels (its own came out as a tangle): 265/30 R20 front, 345/30 R21 rear
      front: { radius: 0.338, rimRadius: 0.255, width: 0.255 }, rear: { radius: 0.358, rimRadius: 0.27, width: 0.33 } } }),
    paint: [110, 15, 31], rims: [138, 141, 145],
    mirrors: null,
    config: { paint: '#b0101c', rims: '#2a2c30' }, // rosso, dark wheels
    physics: { likeTrack: 1.81 }, // drive like the F599 the handling was tuned on (drive.js)
  },
  {
    // 1963 Alpine A110 (low-poly model by KrStolorz, Sketchfab), cut to ~7 k triangles the
    // same way. Its own size: 2.11 m wheelbase, 1.30 m track.
    id: 'alpine-a110', name: 'Brisant Mistral',
    url: './assets/models/ferrari-f599/source/ferrari-f599.glb', build: buildLowPoly('./assets/models/alpine-a110/alpine_lp.glb'),
    paint: [110, 15, 31], rims: [138, 141, 145],
    mirrors: null,
    config: { paint: '#457dba' }, // Alpine blue
    physics: { likeTrack: 1.81 }, // drive like the F599 the handling was tuned on (drive.js)
  },
  {
    // Mazda RX-7 (FD), cut from a 34 k-triangle Sketchfab model to ~6.5 k the same way.
    // Its own size: 2.38 m wheelbase, 1.42 m track.
    id: 'mazda-rx7', name: 'Kitsune Hibana',
    url: './assets/models/ferrari-f599/source/ferrari-f599.glb', build: buildLowPoly('./assets/models/mazda-rx7/rx7_lp.glb', { wheel: { // clean built wheels (its converted rims came out faceted), sized to its own
      front: { radius: 0.401, rimRadius: 0.29, width: 0.27 }, rear: { radius: 0.404, rimRadius: 0.29, width: 0.27 } } }),
    paint: [110, 15, 31], rims: [138, 141, 145],
    mirrors: null,
    config: { paint: '#f4f1e8', rims: '#c9ccd2', wheelScale: 0.88, rideHeight: -0.06 }, // white, silver wheels; a size smaller than the model's own, the body down over them
    physics: { likeTrack: 1.81 }, // drive like the F599 the handling was tuned on (drive.js)
  },
  {
    // Lotus Elise S1 (Sketchfab, 750 k triangles, doors posed open: tools/fixlotus.mjs swings
    // them shut about their hinges first), cut to ~8 k. 2.33 m wheelbase, 1.42 m track.
    id: 'lotus-elise', name: 'Ashcombe Wren',
    url: './assets/models/ferrari-f599/source/ferrari-f599.glb', build: buildLowPoly('./assets/models/lotus-elise/elise_lp.glb',
      { wheel: { radius: 0.335, rimRadius: 0.235, width: 0.205 } }), // clean built wheels (its own weld into lumps)
    paint: [110, 15, 31], rims: [138, 141, 145],
    mirrors: null,
    config: { paint: '#f2c230', rims: '#2a2c30' }, // yellow, dark wheels
    physics: { likeTrack: 1.81 }, // drive like the F599 the handling was tuned on (drive.js)
  },
  {
    // Porsche Cayman S (981), cut from a 90 k-triangle Sketchfab model to ~6.6 k the same
    // way. Its own size: 2.42 m wheelbase, 1.48 m track.
    id: 'porsche-cayman', name: 'Falkner Lynx',
    url: './assets/models/ferrari-f599/source/ferrari-f599.glb', build: buildLowPoly('./assets/models/porsche-cayman/cayman_lp.glb', { wheel: { // clean built wheels (its converted rims came out jagged): 235/40 R19 front, 265/40 R19 rear
      front: { radius: 0.34, rimRadius: 0.242, width: 0.228 }, rear: { radius: 0.351, rimRadius: 0.247, width: 0.259 } } }),
    paint: [110, 15, 31], rims: [138, 141, 145],
    mirrors: null,
    config: { paint: '#1d3f8f', rims: '#c9ccd2' }, // sapphire blue, silver wheels
    physics: { likeTrack: 1.81 }, // drive like the F599 the handling was tuned on (drive.js)
  },
  {
    // Nissan IDx NISMO (the 2013 concept), cut from a 90 k-triangle Sketchfab model to
    // ~7.3 k the same way. Its own size: 2.47 m wheelbase, 1.48 m track.
    id: 'nissan-idx', name: 'Akatsuki Zero',
    url: './assets/models/ferrari-f599/source/ferrari-f599.glb', build: buildLowPoly('./assets/models/nissan-idx/idx_lp.glb', { wheel: { // clean built wheels (its own rims came out a flat disc), wider at the back
      front: { radius: 0.279, rimRadius: 0.205, width: 0.255 }, rear: { radius: 0.278, rimRadius: 0.205, width: 0.29 } } }),
    paint: [110, 15, 31], rims: [138, 141, 145],
    mirrors: null,
    config: { paint: '#eef0f2', rims: '#2a2c30' }, // white, dark wheels
    physics: { likeTrack: 1.81 }, // drive like the F599 the handling was tuned on (drive.js)
  },
  {
    // Nissan GT-R (R35), cut from a 330 k-triangle Sketchfab model (full chassis and cabin).
    // Its own wheels are kept (detailed ten-spokes, ~900 triangles each), not the built
    // ones. 2.79 m wheelbase, 1.68 m track.
    id: 'nissan-gtr', name: 'Akatsuki Oni',
    url: './assets/models/ferrari-f599/source/ferrari-f599.glb', build: buildLowPoly('./assets/models/nissan-gtr/gtr_lp.glb'),
    paint: [110, 15, 31], rims: [138, 141, 145],
    mirrors: null,
    config: { paint: '#d0651a', rims: '#2a2c30' }, // orange, dark wheels
    physics: { likeTrack: 1.81 },
  },
  {
    // Dodge Viper SRT (Sketchfab, 290 k triangles), its own five-spoke wheels kept and its
    // stripes in the metal block. 2.59 m wheelbase, 1.66 m track.
    id: 'dodge-viper', name: 'Ironside Brute',
    url: './assets/models/ferrari-f599/source/ferrari-f599.glb', build: buildLowPoly('./assets/models/dodge-viper/viper_lp.glb'),
    paint: [110, 15, 31], rims: [138, 141, 145],
    mirrors: null,
    config: { paint: '#b3121d', rims: '#4a4d52' }, // red, gunmetal wheels
    physics: { likeTrack: 1.81 },
  },
  {
    // Mitsubishi Lancer Evolution (a 10 k-triangle low-poly model): body cut to budget, its
    // wheels left whole. 2.57 m wheelbase, 1.50 m track.
    id: 'mitsubishi-evo', name: 'Shirasagi Gale',
    url: './assets/models/ferrari-f599/source/ferrari-f599.glb', build: buildLowPoly('./assets/models/mitsubishi-evo/evo_lp.glb'),
    paint: [110, 15, 31], rims: [138, 141, 145],
    mirrors: null,
    config: { paint: '#c8102e', rims: '#8a8d91' }, // red, grey wheels
    physics: { likeTrack: 1.81 },
  },
  {
    // Toyota AE86 Sprinter Trueno (Sketchfab, 670 k triangles, most of it tyre tread), its
    // own wheels kept. 2.29 m wheelbase, 1.34 m track.
    id: 'toyota-ae86', name: 'Tsubame Kumo',
    url: './assets/models/ferrari-f599/source/ferrari-f599.glb', build: buildLowPoly('./assets/models/toyota-ae86/ae86_lp.glb'),
    paint: [110, 15, 31], rims: [138, 141, 145],
    mirrors: null,
    config: { paint: '#f4f1e8', rims: '#a7aaaf' }, // white, silver wheels
    physics: { likeTrack: 1.81 },
  },
  {
    // Toyota GR Supra (A90; Sketchfab, 1.6 M triangles with its cabin), its own wheels kept.
    // 2.58 m wheelbase, 1.64 m track.
    id: 'toyota-supra', name: 'Tsubame Raijin',
    url: './assets/models/ferrari-f599/source/ferrari-f599.glb', build: buildLowPoly('./assets/models/toyota-supra/supra_lp.glb'),
    paint: [110, 15, 31], rims: [138, 141, 145],
    mirrors: null,
    config: { paint: '#c4111d', rims: '#b4b7bc' }, // red, silver wheels
    physics: { likeTrack: 1.81 },
  },
  {
    // Suzuki Carry truck (ST40, 1984), a 7.9 k-triangle Sketchfab model cut to ~5.5 k.
    // Cab-over kei truck with an open bed. 1.84 m wheelbase, 1.05 m track.
    id: 'suzuki-carry-truck', name: 'Kogarashi Mule',
    url: './assets/models/ferrari-f599/source/ferrari-f599.glb', build: buildLowPoly('./assets/models/suzuki-carry-truck/carry84_lp.glb'),
    paint: [110, 15, 31], rims: [138, 141, 145],
    mirrors: null,
    config: { paint: '#f4f3ee', rims: '#d4d6d8' }, // white, silver steel wheels
    physics: { likeTrack: 1.81 },
  },
  {
    // Suzuki Carry Van (DE51V, 1991-99), a 158 k-triangle Sketchfab model cut to ~7.7 k.
    // Blind (panel) van: no rear side windows. 1.81 m wheelbase, 1.13 m track.
    id: 'suzuki-carry-van', name: 'Kogarashi Mule Van',
    url: './assets/models/ferrari-f599/source/ferrari-f599.glb', build: buildLowPoly('./assets/models/suzuki-carry-van/carryvan_lp.glb'),
    paint: [110, 15, 31], rims: [138, 141, 145],
    mirrors: null,
    config: { paint: '#eef0ee', rims: '#8a6a3a' }, // white, bronze Watanabes
    physics: { likeTrack: 1.81 },
  },
  {
    id: 'ford-mustang-67', name: "Halvorsen Comet '67",
    url: './assets/models/ferrari-f599/source/ferrari-f599.glb', build: buildLowPoly('./assets/models/ford-mustang-67/mustang67_lp.glb'),
    paint: [110, 15, 31], rims: [138, 141, 145],
    mirrors: null,
    config: { paint: '#eeece3', rims: '#b4b7bc' }, // Wimbledon White (the GT500's), silver wheels
    physics: { likeTrack: 1.81 },
  },
  {
    id: 'ford-mustang-hoonicorn', name: 'Halvorsen Comet Brawler',
    url: './assets/models/ferrari-f599/source/ferrari-f599.glb', build: buildLowPoly('./assets/models/ford-mustang-hoonicorn/hoonicorn_lp.glb'),
    paint: [110, 15, 31], rims: [138, 141, 145],
    mirrors: null,
    config: { paint: '#1c1d1f', rims: '#f2f2f2' }, // the black Climbkhana livery, white wheels
    physics: { likeTrack: 1.81 },
  },
  {
    // Audi R8 (first generation, Type 42, 4.2 FSI V8; Sketchfab, 33 k triangles), its own
    // wheels kept, the side blades in the metal block. 2.64 m wheelbase, 1.58 m track.
    id: 'audi-r8', name: 'Falkner Blitz',
    url: './assets/models/ferrari-f599/source/ferrari-f599.glb', build: buildLowPoly('./assets/models/audi-r8/r8_lp.glb'),
    paint: [110, 15, 31], rims: [138, 141, 145],
    mirrors: null,
    config: { paint: '#eeeeea', rims: '#b4b7bc' }, // Ibis White, silver wheels
    physics: { likeTrack: 1.81 },
  },
  {
    // Chevrolet Corvette C7 Stingray (Sketchfab, 1 M triangles), its own wheels and calipers
    // kept, the targa roof panel black. 2.71 m wheelbase, 1.58 m track.
    // (A separate entry from the stylized 'Corvette Stingray'.)
    id: 'corvette-c7', name: 'Ironside Sable',
    url: './assets/models/ferrari-f599/source/ferrari-f599.glb', build: buildLowPoly('./assets/models/corvette-c7/c7_lp.glb'),
    paint: [110, 15, 31], rims: [138, 141, 145],
    mirrors: null,
    config: { paint: '#1d4f8c', rims: '#b4b7bc' }, // Laguna Blue (the launch colour, and the model's own), silver wheels
    physics: { likeTrack: 1.81 },
  },
  {
    id: 'koenigsegg-jesko', name: 'Norrsken Valkyr',
    url: './assets/models/ferrari-f599/source/ferrari-f599.glb', build: buildLowPoly('./assets/models/koenigsegg-jesko/jesko_lp.glb'),
    paint: [110, 15, 31], rims: [138, 141, 145],
    mirrors: null,
    config: { paint: '#f05a14', rims: '#2a2c30' }, // orange (the model's own), carbon-dark wheels
    physics: { likeTrack: 1.81 },
  },
  {
    id: 'ferrari-488-gt3', name: 'Vespertino Corsa GT',
    url: './assets/models/ferrari-f599/source/ferrari-f599.glb', build: buildLowPoly('./assets/models/ferrari-488-gt3/f488gt3_lp.glb'),
    paint: [110, 15, 31], rims: [138, 141, 145],
    mirrors: null,
    config: { paint: '#c4111d', rims: '#2a2c30' }, // rosso corsa, dark wheels
    physics: { likeTrack: 1.81 },
  },
  {
    id: 'mercedes-amg-gt3', name: 'Falkner Stahl GT',
    url: './assets/models/ferrari-f599/source/ferrari-f599.glb', build: buildLowPoly('./assets/models/mercedes-amg-gt3/amggt3_lp.glb'),
    paint: [110, 15, 31], rims: [138, 141, 145],
    mirrors: null,
    config: { paint: '#1c2a52', rims: '#2a2c30' }, // the livery's navy (AMG silver '#b9bdc2' is the other obvious pick), dark wheels
    physics: { likeTrack: 1.81 },
  },
  {
    // Toyota GR86 (ZN8, EU; Sketchfab, 320 k triangles with its cabin and engine), its own
    // wheels kept. 2.53 m wheelbase, 1.55 m track.
    id: 'toyota-gr86', name: 'Tsubame Ryu II',
    url: './assets/models/ferrari-f599/source/ferrari-f599.glb', build: buildLowPoly('./assets/models/toyota-gr86/gr86_lp.glb'),
    paint: [110, 15, 31], rims: [138, 141, 145],
    mirrors: null,
    config: { paint: '#b3121a', rims: '#2e3033' }, // Ignition Red, dark grey wheels
    physics: { likeTrack: 1.81 },
  },
  {
    // Toyota GR86 with a GT-spec wide-body kit, carbon bonnet, roof and wing (Sketchfab game
    // rip, 480 k triangles), its own BBS-style mesh wheels kept. 2.53 m wheelbase, 1.65 m track.
    id: 'toyota-gr86-widebody', name: 'Tsubame Ryu II Wide',
    url: './assets/models/ferrari-f599/source/ferrari-f599.glb', build: buildLowPoly('./assets/models/toyota-gr86-widebody/gr86wb_lp.glb', { untilt: { front: 3.8, rear: 5 } }), // (the rip's stance camber, measured)
    paint: [110, 15, 31], rims: [138, 141, 145],
    mirrors: null,
    config: { paint: '#0b3a93', rims: '#c9cbce' }, // deep blue (the kit car's), silver mesh wheels
    physics: { likeTrack: 1.81 },
  },
  {
    // Porsche 911 Carrera (996.1; Sketchfab, 83 k triangles with its cabin), its own wheels
    // kept. 2.37 m wheelbase, 1.48 m track.
    id: 'porsche-911-996', name: 'Falkner Heron',
    url: './assets/models/ferrari-f599/source/ferrari-f599.glb', build: buildLowPoly('./assets/models/porsche-911-996/p996_lp.glb'),
    paint: [110, 15, 31], rims: [138, 141, 145],
    mirrors: null,
    config: { paint: '#c1121f', rims: '#b8babd' }, // Guards Red, silver wheels
    physics: { likeTrack: 1.81 },
  },
  {
    // Honda NSX-R (NA2, 2002; a game rip, 52 k triangles), its own wheels kept.
    // 2.57 m wheelbase, 1.52 m track.
    id: 'honda-nsx-r', name: 'Shirasagi Tsurugi R',
    url: './assets/models/ferrari-f599/source/ferrari-f599.glb', build: buildLowPoly('./assets/models/honda-nsx-r/nsxr_lp.glb'),
    paint: [110, 15, 31], rims: [138, 141, 145],
    mirrors: null,
    config: { paint: '#f2f0ea', rims: '#c9cbce' }, // Championship White, silver wheels
    physics: { likeTrack: 1.81 },
  },
  {
    // Ford Focus RS (Mk3, 2016; a game rip, 85 k triangles with its cabin), its own wheels
    // kept. 2.66 m wheelbase, 1.52 m track.
    id: 'ford-focus-rs', name: 'Halvorsen Vane RS',
    url: './assets/models/ferrari-f599/source/ferrari-f599.glb', build: buildLowPoly('./assets/models/ford-focus-rs/focusrs_lp.glb'),
    paint: [110, 15, 31], rims: [138, 141, 145],
    mirrors: null,
    config: { paint: '#1f5fb0', rims: '#2a2c30' }, // Nitrous Blue, dark wheels
    physics: { likeTrack: 1.81 },
  },
  {
    // Nissan Fairlady Z (S30, 1978; an OBJ conversion, 230 k triangles, cabin and cage
    // dropped). 2.47 m wheelbase, 1.57 m track.
    id: 'nissan-fairlady-z-s30', name: "Akatsuki Hime '78",
    url: './assets/models/ferrari-f599/source/ferrari-f599.glb', build: buildLowPoly('./assets/models/nissan-fairlady-z-s30/s30_lp.glb',
      { wheel: { radius: 0.315, rimRadius: 0.178, width: 0.195 } }), // clean built wheels (its fine cross-spoke rims crumple when simplified): 195/70 R14
    paint: [110, 15, 31], rims: [138, 141, 145],
    mirrors: null,
    config: { paint: '#8e1414', rims: '#b8babd' }, // the model's dark red, chrome-ish wheels
    physics: { likeTrack: 1.81 },
  },
  {
    // Alfa Romeo 4C (Type 960, 2018; a game rip, 78 k triangles, cabin dropped), its own
    // wheels kept. 2.38 m wheelbase, 1.64 m track.
    id: 'alfa-romeo-4c', name: 'Ardesia Quadra',
    url: './assets/models/ferrari-f599/source/ferrari-f599.glb', build: buildLowPoly('./assets/models/alfa-romeo-4c/alfa4c_lp.glb'),
    paint: [110, 15, 31], rims: [138, 141, 145],
    mirrors: null,
    config: { paint: '#a3101b', rims: '#2a2c30' }, // a deep Italian red, dark wheels
    physics: { likeTrack: 1.81 },
  },
  {
    // Honda S2000 (AP1, 2001, on 18" aftermarket rims; a game rip, 217 k triangles, cabin and
    // engine dropped). 2.40 m wheelbase, 1.47 m track.
    id: 'honda-s2000', name: 'Shirasagi Hayate',
    url: './assets/models/ferrari-f599/source/ferrari-f599.glb', build: buildLowPoly('./assets/models/honda-s2000/s2000_lp.glb'),
    paint: [110, 15, 31], rims: [138, 141, 145],
    mirrors: null,
    config: { paint: '#b8121e', rims: '#c9cbce' }, // New Formula Red, silver wheels
    physics: { likeTrack: 1.81 },
  },
  {
    // McLaren 765LT (2020; vecarz, 237 k triangles, cabin and engine bay dropped), its own
    // wheels kept. 2.67 m wheelbase, 1.66 m track.
    id: 'mclaren-765lt', name: 'Carrow Longtail',
    url: './assets/models/ferrari-f599/source/ferrari-f599.glb', build: buildLowPoly('./assets/models/mclaren-765lt/mcl765_lp.glb'),
    paint: [110, 15, 31], rims: [138, 141, 145],
    mirrors: null,
    config: { paint: '#f2701e', rims: '#2a2c30' }, // papaya orange, dark wheels
    physics: { likeTrack: 1.81 },
  },
  {
    // W Motors Lykan HyperSport (2015; Ddiaz Design, CC BY-NC-SA 4.0), its own wheels kept.
    // 2.63 m wheelbase. Red, as the film car.
    id: 'w-motors-lykan', name: 'Sahra Dhib',
    url: './assets/models/ferrari-f599/source/ferrari-f599.glb', build: buildLowPoly('./assets/models/w-motors-lykan/lykan_lp.glb'),
    paint: [110, 15, 31], rims: [138, 141, 145],
    mirrors: null,
    config: { paint: '#d21414', rims: '#33363b' },
    physics: { likeTrack: 1.81 },
  },
  {
    // Bugatti Atlantic concept (2015; Ddiaz Design, CC BY-NC-SA 4.0), its own wheels kept. Deep French blue.
    id: 'bugatti-atlantic', name: 'Clairmont Atoll',
    url: './assets/models/ferrari-f599/source/ferrari-f599.glb', build: buildLowPoly('./assets/models/bugatti-atlantic/atlantic_lp.glb'),
    paint: [110, 15, 31], rims: [138, 141, 145],
    mirrors: null,
    config: { paint: '#1f3a5f', rims: '#c4c8ce' },
    physics: { likeTrack: 1.81 },
  },
  {
    // Dodge Challenger SRT Hellcat with the LB-Works wide body (2015; Ddiaz Design, CC BY-NC-SA 4.0).
    // 2.95 m wheelbase. Sublime green, black wheels.
    id: 'dodge-challenger-hellcat', name: 'Ironside Havoc Wide',
    url: './assets/models/ferrari-f599/source/ferrari-f599.glb', build: buildLowPoly('./assets/models/dodge-challenger-hellcat/hellcat_lp.glb'),
    paint: [110, 15, 31], rims: [138, 141, 145],
    mirrors: null,
    config: { paint: '#8fdc1e', rims: '#25262b' },
    physics: { likeTrack: 1.81 },
  },
  {
    // Mazda RX-7 with the VeilSide C-II kit (1993; Ddiaz Design, CC BY-NC-SA 4.0), its silver splash cut into the
    // paint's own facets. 2.43 m wheelbase.
    id: 'mazda-rx7-veilside', name: 'Kitsune Hibana Comet',
    url: './assets/models/ferrari-f599/source/ferrari-f599.glb', build: buildLowPoly('./assets/models/mazda-rx7-veilside/rx7vs_lp.glb'),
    paint: [110, 15, 31], rims: [138, 141, 145],
    mirrors: null,
    config: { paint: '#d3161b', rims: '#a9acb2' },
    physics: { likeTrack: 1.81 },
  },
  {
    // Mazda RX-7 with the VeilSide Fortune body (uzb_rx7, CC BY 4.0). Orange over black.
    id: 'mazda-rx7-fortune', name: 'Kitsune Hibana Ember',
    url: './assets/models/ferrari-f599/source/ferrari-f599.glb', build: buildLowPoly('./assets/models/mazda-rx7-fortune/rx7han_lp.glb'),
    paint: [110, 15, 31], rims: [138, 141, 145],
    mirrors: null,
    config: { paint: '#f26a12', rims: '#d8dade' },
    physics: { likeTrack: 1.81 },
  },
  {
    // Porsche 911 (964) with the RWB wide body (1991; Ddiaz Design, CC BY-NC-SA 4.0). 2.27 m wheelbase. Gold wheels.
    id: 'porsche-911-rwb', name: 'Falkner Heron Rauh',
    url: './assets/models/ferrari-f599/source/ferrari-f599.glb', build: buildLowPoly('./assets/models/porsche-911-rwb/rwb964_lp.glb'),
    paint: [110, 15, 31], rims: [138, 141, 145],
    mirrors: null,
    config: { paint: '#e33a1c', rims: '#b08a2a' },
    physics: { likeTrack: 1.81 },
  },
  {
    // Mercedes-Benz SLS AMG (2010; Dave Love, CC BY 4.0). 2.68 m wheelbase. Silver.
    id: 'mercedes-sls', name: 'Falkner Gull',
    url: './assets/models/ferrari-f599/source/ferrari-f599.glb', build: buildLowPoly('./assets/models/mercedes-sls/sls_lp.glb'),
    paint: [110, 15, 31], rims: [138, 141, 145],
    mirrors: null,
    config: { paint: '#b9bdc2', rims: '#8d9096' },
    physics: { likeTrack: 1.81 },
  },
  {
    // Koenigsegg One:1 (2014; Ddiaz Design, CC BY-NC-SA 4.0). 2.66 m wheelbase. Silver over carbon.
    id: 'koenigsegg-one1', name: 'Norrsken Paragon',
    url: './assets/models/ferrari-f599/source/ferrari-f599.glb', build: buildLowPoly('./assets/models/koenigsegg-one1/one1_lp.glb'),
    paint: [110, 15, 31], rims: [138, 141, 145],
    mirrors: null,
    config: { paint: '#b9bbbe', rims: '#33363b' },
    physics: { likeTrack: 1.81 },
  },
  {
    // Apollo Project EVO (2022; OUTPISTON, CC BY-NC-SA 4.0). About 2.7 m wheelbase. Burnt orange.
    id: 'apollo-evo', name: 'Sturmhof Zenith',
    url: './assets/models/ferrari-f599/source/ferrari-f599.glb', build: buildLowPoly('./assets/models/apollo-evo/apollo_lp.glb'),
    paint: [110, 15, 31], rims: [138, 141, 145],
    mirrors: null,
    config: { paint: '#c9551a', rims: '#8d9096' },
    physics: { likeTrack: 1.81 },
  },
  {
    id: 'ferrari-f599', name: 'Vespertino Tempesta',
    url: './assets/models/ferrari-f599/source/ferrari-f599.glb',
    paint: [110, 15, 31], rims: [138, 141, 145],
    mirrors: { minX: 0.86, minY: 0.9, maxY: 1.1, minZ: -0.02, maxZ: 0.3 },
  },
  {
    id: 'corvette-stingray', name: 'Ironside Marlin',
    url: './assets/models/corvette-stingray/source/corvette-stingray.glb',
    paint: [201, 179, 138], rims: [138, 141, 145],
    mirrors: null,
  },
  {
    id: 'porsche-panamera', name: 'Falkner Grand',
    url: './assets/models/porsche-panamera/source/porsche-panamera.glb',
    paint: [110, 15, 31], rims: [138, 141, 145],
    mirrors: { minX: 0.86, minY: 0.88, maxY: 1.14, minZ: 0.2, maxZ: 0.64 },
  },
  {
    id: 'honda-civic-type-r', name: 'Shirasagi Kite R',
    url: './assets/models/honda-civic-type-r/source/honda-civic-type-r.glb',
    paint: [20, 40, 79], rims: [110, 115, 120],
    mirrors: { minX: 0.88, minY: 0.9, maxY: 1.1, minZ: 0.52, maxZ: 0.88 },
  },
];
if (MODELS.length > ATLAS_COLS * ATLAS_ROWS) throw new Error(`${MODELS.length} models outgrow the ${ATLAS_COLS}x${ATLAS_ROWS} palette atlas: raise ATLAS_ROWS in kit/sections.js`);

const WHEELS = ['Wheel_FL', 'Wheel_FR', 'Wheel_RL', 'Wheel_RR'];
const AERO_SLOTS = ['spoiler', 'hood', 'splitter', 'skirts', 'diffuser', 'mirrors'];

// Palette colours shared by every model (paint and rims vary per model, see MODELS).
const SRC = {
  paint: [110, 15, 31],
  trim: [28, 28, 28],
  rims: [138, 141, 145],
  tyres: [28, 28, 28],
  windows: [16, 22, 28],
};

// Stock config for a model: the shared defaults with that model's own paint and rims.
export function defaultConfigFor(id) {
  const model = MODELS.find((m) => m.id === id);
  return { ...DEFAULT_CONFIG, paint: rgbHex(model.paint), rims: rgbHex(model.rims), ...model.config };
}

export const DEFAULT_CONFIG = {
  // Colours
  paint: '#6e0f1f',
  trim: '#1c1c1c',
  rims: '#8a8d91',
  tyres: '#1c1c1c',
  windowTint: '#2e4152', // tint colour of the windows
  glassTint: 0.3,        // tint darkness: 0 = tint colour, 1 = blacked out
  headlights: 2,         // emissive strength of head/tail lights
  // Stance
  rideHeight: 0,         // body offset in metres (negative = lowered)
  wheelScale: 1,
  rimSize: 0,            // inches more or less across the rim, the tyre as tall as before (kit/wheels.js)
  tyreWidth: 0,          // mm wider or narrower
  tyreWall: 'black',     // 'black' | 'line' | 'white' | 'wide'
  track: 0,              // extra wheel offset outward, metres
  camber: 0,             // degrees, negative = tops of wheels tilt in
  // Body sections: 'own' or the id of the model to borrow that section from
  frontFrom: 'own',
  cabinFrom: 'own',
  rearFrom: 'own',
  // Parts
  rimStyle: 'stock',
  spoiler: 'none',
  hood: 'stock',
  splitter: 'none',
  skirts: 'none',
  diffuser: 'none',
  mirrors: 'stock',
  aeroFinish: 'carbon',  // 'carbon' | 'paint'
  // Bodywork
  ...BODYWORK_DEFAULTS,
  // Performance parts (driving/specs.js partsFor: what each car can take); 'stock' = as built
  engine: 'stock',
  diff: 'stock',
  brakes: 'stock',
  tyreGrade: 'stock',
  weight: 'stock',
  final: 'stock',
  // Look
  shading: 'cel',        // 'cel' | 'realistic'
  outline: true,         // silhouette outlines (drawn by the viewer)
  outlineWidth: 0.006, // × OUTLINE_BOLD when drawn
  edges: true,           // ink lines along hard creases
};

// Stock body pieces of every model loaded so far, so any car can borrow sections of
// another (see kit/sections.js). Filled by loadCar; ensureDonors() loads the rest.
const DONORS = new Map();
let donorsLoading = null;

export function ensureDonors() {
  donorsLoading ??= Promise.all(MODELS.filter((m) => !DONORS.has(m.id)).map((m) => loadDonor(m.id)));
  return donorsLoading;
}
// One model's stock pieces, loaded once (applyConfig asks for a section's donor that
// isn't loaded yet, so a car can borrow without every model being loaded first).
const donorLoads = new Map();
function loadDonor(id) {
  if (!donorLoads.has(id)) donorLoads.set(id, loadCar(id));
  return donorLoads.get(id);
}

const BODY_ROLES = ['body', 'window', 'lamp', 'mirror', 'mirrorWindow'];

const EDGE_ANGLE = 22; // degrees between faces before a crease gets an ink line
const edgeMaterial = new THREE.LineBasicMaterial({ color: 0x000000 });
edgeMaterial.userData.outlineParameters = { visible: false };

// Loads a car model by id and gives it the same userData shape as createCar():
//   parts        – { name: object } for each component (body + four wheels)
//   wheels       – wheel objects (spin on local X)
//   frontPivots  – front wheels (steer on Y)
// plus userData.tuning, used by applyConfig().
// Each file is fetched once; every car gets its own copy out of it (paint, dents and kits
// change the geometry and the materials).
const files = new Map();
const readModel = (url) => {
  if (!files.has(url)) files.set(url, fetch(url).then((r) => { if (!r.ok) throw new Error(`${url}: ${r.status}`); return r.arrayBuffer(); }).catch((e) => { files.delete(url); throw e; }));
  return files.get(url).then((buf) => new GLTFLoader().parseAsync(buf, url.slice(0, url.lastIndexOf('/') + 1)));
};
// A model as it comes out of its file, with its palette's pixels: for the parked cars (world/parked.js).
export async function openModel(id) {
  const info = MODELS.find((m) => m.id === id), gltf = await readModel(info.url), scene = info.build ? await info.build(gltf.scene) : gltf.scene;
  let map = null; scene.traverse((o) => { if (o.isMesh && o.material.name !== 'Car_Glass') map = o.material.map; });
  return { info, scene, base: readPixels(map.image), src: { ...SRC, paint: info.paint, rims: info.rims } };
}
export async function loadCar(id, config = defaultConfigFor(id)) {
  const info = MODELS.find((m) => m.id === id);
  const gltf = await readModel(info.url);
  const model = info.build ? await info.build(gltf.scene) : gltf.scene;
  const src = { ...SRC, paint: info.paint, rims: info.rims };

  const car = new THREE.Group();
  car.name = id;
  car.add(model);

  // Wheels are children of the body; lift them to the top level so each can be shown,
  // hidden, exploded and tuned on its own. Steer (Y), then camber (Z), then spin (X).
  const wheels = WHEELS.map((n) => model.getObjectByName(n)).filter(Boolean);
  const body = wheels[0].parent;
  for (const w of wheels) {
    model.attach(w);
    w.rotation.order = 'YZX';
  }
  // Some models scale the body node; bake that into the geometry so body-local units are
  // metres for every car (the kit and bodywork rely on it).
  bakeScale(body);
  for (const w of wheels) bakeScale(w);

  // Centre on x/z and sit on the ground.
  const bounds = new THREE.Box3().setFromObject(model);
  const centre = bounds.getCenter(new THREE.Vector3());
  model.position.set(-centre.x, -bounds.min.y, -centre.z);
  car.updateMatrixWorld(true);
  // The body's outline on the ground (model space, z forward; ox/oz: model to car), for
  // keeping the whole car, nose to tail, off the barriers (drive.js, traffic.js).
  const outline = { front: bounds.max.z, rear: bounds.min.z, left: bounds.max.x, right: bounds.min.x, ox: -centre.x, oz: -centre.z, height: bounds.max.y - bounds.min.y };

  const lift = model.position.y;
  const wheelBase = wheels.map((w) => {
    const b = new THREE.Box3().setFromObject(w);
    const centreY = lift + w.position.y;
    return { pos: w.position.clone(), radius: centreY - b.min.y, gap: b.min.y };
  });

  // Sort meshes by role.
  const bodyMeshes = [];
  const wheelMeshes = [];
  let glass = null;
  const glassMeshes = [];
  let mainMat = null;
  model.traverse((o) => {
    if (!o.isMesh) return;
    o.castShadow = true;
    o.receiveShadow = true;
    if (o.material.name === 'Car_Glass') {
      glass = o.material;
      o.castShadow = false;
      glassMeshes.push(o);
    } else {
      mainMat = o.material;
      (wheels.includes(o) ? wheelMeshes : bodyMeshes).push(o);
    }
  });

  const image = mainMat.map.image;
  const base = readPixels(image);
  // The body draws from an atlas holding every model's palette, so borrowed sections
  // keep their own texture; the wheels use this model's palette directly.
  const bodyLook = makeLook(mainMat, image.width * ATLAS_COLS, image.height * ATLAS_ROWS);
  const wheelLook = makeLook(mainMat, image.width, image.height);
  const shell = bodyMeshes[0];

  // Measure the car and sample its stock surface before anything is cut or reshaped.
  const layout = measureLayout(shell.geometry, wheelBase, info.mirrors);
  const surface = createSurface(shell.geometry.clone(), layout);

  // Cut the fused body into pieces we can treat separately: the mirrors, then the
  // windows (painted onto the body in one palette colour).
  const mb = info.mirrors;
  const mirrors = mb && splitTriangles(shell, (c) =>
    Math.abs(c.x) > mb.minX && c.y > mb.minY && c.y < mb.maxY && c.z > mb.minZ && c.z < mb.maxZ, 'mirrors');
  const isWindow = (c, rgb) => near(rgb, src.windows);
  const shellWindows = splitTriangles(shell, isWindow, 'windows', base);
  const mirrorWindows = mirrors && splitTriangles(mirrors, isWindow, 'windows', base);

  // Record the stock pieces (body-local) so this and every other car can use them, then
  // empty the originals: the visible body is always rebuilt from sections.
  car.updateMatrixWorld(true);
  const toBody = (m) => {
    const g = m.geometry.clone();
    g.applyMatrix4(new THREE.Matrix4().copy(body.matrixWorld).invert().multiply(m.matrixWorld));
    return g;
  };
  const pieces = { body: bodyMeshes, window: [shellWindows], lamp: glassMeshes, mirror: [mirrors], mirrorWindow: [mirrorWindows] };
  const donor = {
    id, index: MODELS.indexOf(info), layout, src, base,
    emissive: mainMat.emissiveMap ? readPixels(mainMat.emissiveMap.image) : null,
    geos: Object.fromEntries(Object.entries(pieces).map(([k, ms]) => [k, ms.filter(Boolean).map(toBody)])),
  };
  if (!DONORS.has(id)) DONORS.set(id, donor);
  for (const m of Object.values(pieces).flat().filter(Boolean)) {
    m.geometry = emptyGeometry();
    m.castShadow = false;
  }

  const asm = Object.fromEntries(BODY_ROLES.map((role) => {
    const m = new THREE.Mesh(emptyGeometry(), mainMat);
    m.name = `body-${role}`;
    m.castShadow = role !== 'lamp';
    m.receiveShadow = true;
    return [role, m];
  }));
  body.add(asm.body, asm.window, asm.lamp, asm.mirror);
  asm.mirror.add(asm.mirrorWindow);

  // Each wheel: split the stock rim from the tyre, and measure where a new rim goes.
  const rimMounts = wheels.map((w) => {
    const side = Math.sign(w.position.x) || 1;
    const stock = splitTriangles(w, (c, rgb) => near(rgb, src.rims), 'stock-rim', base);
    if (stock) wheelMeshes.push(stock);
    const outer = extremeX(stock ? stock.geometry : w.geometry, side);
    const rimR = maxRadius(stock ? stock.geometry : w.geometry);
    const tyreInner = minRadius(w.geometry, rimR + 0.005) ?? rimR * 1.1;
    const custom = new THREE.Group();
    custom.position.x = outer - side * 0.004;
    custom.rotation.y = side * Math.PI / 2;
    w.add(custom);
    const mount = { wheel: w, stock, custom, radius: tyreInner - 0.003, style: null };
    mount.shape = rememberWheel(mount, maxRadius(w.geometry), OUT_OF[id]);
    { const P = w.geometry.attributes.position, ix = w.geometry.index?.array ?? P.array.keys(); let x = 0; for (const k of ix) if (k < P.count && Math.hypot(P.getY(k), P.getZ(k)) < rimR * 0.6) x = Math.max(x, side * P.getX(k)); mount.hub = Math.max(0, side * custom.position.x - x); } // (how far in from the rim's face the car's own hub stands)
    return mount;
  });
  for (const m of [wheelLook.standard, wheelLook.toon]) addWhiteWall(m);

  // Bolt-on parts ride on the body (so they follow ride height and the exploded view).
  const kitRoot = new THREE.Group();
  kitRoot.name = 'kit';
  body.add(kitRoot);
  const kitSlots = Object.fromEntries(AERO_SLOTS.map((s) => {
    const g = new THREE.Group();
    g.name = s;
    kitRoot.add(g);
    return [s, { group: g, option: null }];
  }));


  const parts = {};
  if (body) {
    body.userData.explode = new THREE.Vector3(0, 0, 0);
    parts.body = body;
  }
  for (const w of wheels) {
    const side = Math.sign(w.position.x) || 1;
    w.userData.explode = new THREE.Vector3(side * 0.9, 0, 0);
    parts[w.name] = w;
  }

  const kitMats = createKitMaterials();
  const tailGlow = { value: TAIL_OFF };
  for (const m of [bodyLook.standard, bodyLook.toon]) addTailGlow(m, tailGlow);
  offsetSurfaces([bodyLook.standard, bodyLook.toon, wheelLook.standard, wheelLook.toon,
    ...Object.values(kitMats).flatMap((p) => [p.standard, p.toon])]);

  car.userData = {
    model: info,
    outline,
    parts,
    wheels,
    frontPivots: wheels.filter((w) => w.name.startsWith('Wheel_F')),
    tuning: {
      lift, body, bodyBaseY: body ? body.position.y : 0, wheelBase,
      bodyMeshes: [asm.body, asm.mirror], wheelMeshes, glass,
      glassMeshes: [asm.lamp], windowMeshes: [asm.window, asm.mirrorWindow], mirrors: asm.mirror, shell: asm.body,
      ...createGlass(), base, bodyLook, wheelLook, donor, asm, hybridKey: null, tailGlow,
      surface, layout, src, rimMounts, kitRoot, kitSlots, kitMats, bodyworkGeos: [], bodyworkKey: null,
      ownMaterials: [bodyLook.standard, bodyLook.toon, wheelLook.standard, wheelLook.toon,
        ...Object.values(kitMats).flatMap((p) => [p.standard, p.toon])],
    },
  };
  applyConfig(car, config);
  return car;
}

// Applies a (partial) config to a car from loadCar(). Cheap enough to call every
// time a slider moves; parts and bodywork only rebuild when their settings change.
export function applyConfig(car, config) {
  car.userData.settle?.(); // (being driven: level first, drive.js; its springs lift it again on the next step)
  const t = car.userData.tuning;
  const c = { ...defaultConfigFor(car.userData.model.id), ...config };
  // Its figures with these parts, for the next driver made for it (drive.js).
  car.userData.config = c;
  car.userData.spec = buildSpec(car.userData.model.id, c);
  const SRC = t.src;
  const cel = c.shading === 'cel';

  // --- Body sections (front / cabin / rear, each from any loaded model) ---
  const lacking = [];
  const picks = Object.fromEntries(SECTIONS.map((s) => {
    const want = c[`${s}From`];
    if (want && want !== 'own' && !DONORS.has(want) && MODELS.some((m) => m.id === want)) lacking.push(want);
    return [s, (want && want !== 'own' && DONORS.get(want)) || t.donor];
  }));
  // A section from a model not loaded yet: its own for now, the borrowed one once it's in.
  if (lacking.length) Promise.all(lacking.map(loadDonor)).then(() => applyConfig(car, car.userData.config), () => {});
  const hybridKey = SECTIONS.map((s) => picks[s].id).join('|');
  if (hybridKey !== t.hybridKey) {
    const geos = assembleBody(t.donor.layout, picks);
    for (const role of BODY_ROLES) {
      t.asm[role].geometry.dispose();
      t.asm[role].geometry = geos[role];
    }
    t.bodyworkGeos = prepareBodywork(BODY_ROLES.map((r) => geos[r]));
    // Re-measure and re-sample the new shape so bodywork and bolt-on parts fit it.
    // The outer shape includes the glass (a fastback's boot is mostly rear window).
    const stock = geos.window.attributes.position.count ? mergeGeometries([geos.body, geos.window], false) : geos.body.clone();
    const box = new THREE.Box3().setFromBufferAttribute(stock.attributes.position);
    if (geos.mirror.attributes.position.count) box.union(new THREE.Box3().setFromBufferAttribute(geos.mirror.attributes.position));
    t.layout = measureLayout(box, t.wheelBase, mirrorBox(geos.mirror));
    t.surface = createSurface(stock, t.layout, geos.window.attributes.position.count ? geos.window.clone() : null);
    t.bodyworkKey = null;
    for (const k of Object.values(t.kitSlots)) k.option = null;
    t.hybridKey = hybridKey;
  }

  // --- Bodywork (reshapes the stock geometry) ---
  const bwKey = JSON.stringify(Object.keys(BODYWORK_DEFAULTS).map((k) => c[k]));
  const bodyworkChanged = bwKey !== t.bodyworkKey;
  if (bodyworkChanged) {
    applyBodywork(t.bodyworkGeos, c, t.layout);
    t.bodyworkKey = bwKey;
  }
  const off = bodyworkOffsets(c);

  // --- Paint & materials ---
  const windowColour = new THREE.Color(c.windowTint).lerp(new THREE.Color(0x020304), c.glassTint);
  paintAtlas(t.bodyLook, [...DONORS.values()], (d) => [
    [d.src.paint, hex(c.paint)],
    [d.src.trim, hex(c.trim)],
    [d.src.windows, hex('#' + windowColour.getHexString())],
  ]);
  repaint(t.wheelLook, t.base, [[SRC.rims, hex(c.rims)], [SRC.tyres, hex(c.tyres)]]);
  for (const m of t.bodyMeshes) m.material = cel ? t.bodyLook.toon : t.bodyLook.standard;
  for (const m of t.wheelMeshes) m.material = cel ? t.wheelLook.toon : t.wheelLook.standard;
  t.bodyLook.toon.emissiveIntensity = t.bodyLook.standard.emissiveIntensity = c.headlights;

  // Glossy glass in both shading modes.
  t.windowGlass.color.copy(windowColour);
  for (const m of t.windowMeshes) m.material = t.windowGlass;
  for (const m of t.glassMeshes) m.material = t.lampGlass;

  // --- Aero parts ---
  for (const slot of AERO_SLOTS) {
    const k = t.kitSlots[slot];
    const option = c[slot];
    if (k.option !== option) {
      k.group.clear();
      if (!(slot === 'mirrors' && option === 'stock')) k.group.add(buildAero(slot, option, t.surface));
      k.option = option;
    }
  }
  if (t.mirrors) t.mirrors.visible = c.mirrors === 'stock';
  t.kitSlots.splitter.group.position.z = off.front;
  t.kitSlots.spoiler.group.position.z = -off.rear;
  t.kitSlots.diffuser.group.position.z = -off.rearEdge;
  t.kitSlots.hood.group.position.y = off.hood;
  setKitColours(t.kitMats, c);
  assignKitMaterials(t.kitRoot, t.kitMats, { cel, aeroFinish: c.aeroFinish });

  // --- Rims ---
  let wheelsReshaped = false;
  for (const r of t.rimMounts) {
    const reshaped = shapeWheel(r, r.shape, c);
    wheelsReshaped ||= reshaped;
    if (r.style !== c.rimStyle || reshaped) {
      r.custom.clear();
      r.custom.add(buildRim(c.rimStyle, r.radius, r.hub));
      r.style = c.rimStyle;
    }
    if (r.stock) r.stock.visible = c.rimStyle === 'stock';
    assignKitMaterials(r.custom, t.kitMats, { cel, aeroFinish: c.aeroFinish });
  }

  // --- Ride height & stance ---
  if (t.body) {
    t.body.position.y = t.bodyBaseY + c.rideHeight;
    t.body.userData.home = t.body.position.clone();
  }
  car.userData.wheels.forEach((w, i) => {
    const b = t.wheelBase[i];
    const side = Math.sign(b.pos.x) || 1;
    w.scale.setScalar(c.wheelScale);
    // Keep the tyre on the ground as it grows or shrinks.
    w.position.set(b.pos.x + side * (c.track + off.wheelTrack), b.gap + b.radius * c.wheelScale - t.lift, b.pos.z);
    w.rotation.z = side * THREE.MathUtils.degToRad(-c.camber);
    w.userData.home = w.position.clone();
  });

  // --- Silhouette outlines (drawn by the viewer's OutlineEffect), per car ---
  // Drawn half again as thick as the garage's width setting: a bolder ink line round the
  // car (saved settings keep their slider value). The tremble flag (fx.js) is kept.
  for (const m of t.ownMaterials) m.userData.outlineParameters = { visible: c.outline, thickness: c.outlineWidth * OUTLINE_BOLD, tremble: m.userData.outlineParameters?.tremble };

  // --- Ink lines along creases ---
  const inked = [...t.bodyMeshes, ...t.windowMeshes, ...t.wheelMeshes];
  t.kitRoot.traverse((o) => o.isMesh && inked.push(o));
  for (const r of t.rimMounts) r.custom.traverse((o) => o.isMesh && inked.push(o));
  for (const m of inked) updateEdges(m, c.edges, bodyworkChanged || (wheelsReshaped && t.wheelMeshes.includes(m)));
}

// Gives the glass something to reflect (e.g. a PMREM-filtered RoomEnvironment).
// Only the glass uses it, so the paint keeps its own look.
export function setGlassEnvironment(car, envMap) {
  const t = car.userData.tuning;
  for (const m of [t.windowGlass, t.lampGlass]) {
    m.envMap = envMap;
    m.needsUpdate = true;
  }
}

// Adds (or refreshes) a LineSegments child drawing the mesh's hard edges.
function updateEdges(mesh, show, geometryChanged) {
  let lines = mesh.children.find((o) => o.userData.isEdges);
  if (lines && geometryChanged && mesh.geometry.userData.stockPosition) {
    lines.geometry.dispose();
    lines.geometry = seamlessEdges(mesh.geometry);
  }
  if (!lines && show) {
    lines = new THREE.LineSegments(seamlessEdges(mesh.geometry), edgeMaterial);
    lines.userData.isEdges = true;
    lines.raycast = () => {};
    mesh.add(lines);
  }
  if (lines) lines.visible = show;
}

// Crease lines for a mesh, minus the ones lying along a body-swap seam: the two sections
// meet there edge to edge, so a line would only mark the join, not a crease.
function seamlessEdges(geometry) {
  const edges = new THREE.EdgesGeometry(geometry, EDGE_ANGLE);
  const seams = geometry.userData.seams;
  if (!seams?.length) return edges;
  const p = edges.attributes.position;
  const keep = [];
  for (let i = 0; i < p.count; i += 2) {
    const z0 = p.getZ(i);
    const z1 = p.getZ(i + 1);
    if (seams.some((z) => Math.abs(z0 - z) < 2e-3 && Math.abs(z1 - z) < 2e-3)) continue;
    keep.push(p.getX(i), p.getY(i), z0, p.getX(i + 1), p.getY(i + 1), z1);
  }
  const out = new THREE.BufferGeometry();
  out.setAttribute('position', new THREE.Float32BufferAttribute(keep, 3));
  edges.dispose();
  return out;
}

// Brake lights. The model's glow map paints the tail-light rims pure red (head lights
// white, indicators orange), so the shader picks out the red glow and scales it: dark
// with the brakes off, bright with them on. The lamp centres share a dark palette
// colour with the rest of the car, so a red lens is laid over each lamp as well, and
// every lamp gets a soft halo that only shows while it is lit.
// With the headlights on they burn low all the time (runningLamps: 0 by day, 1 at night), and the brakes stand out from that.
const TAIL_OFF = 0.06, TAIL_RUN = 1.5, TAIL_ON = 6;
let running = 0;
export function runningLamps(level) { running = level; }
function addTailGlow(material, uniform) {
  material.onBeforeCompile = (shader) => {
    shader.uniforms.tailGlow = uniform;
    shader.fragmentShader = 'uniform float tailGlow;\n' + shader.fragmentShader.replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>
      #ifdef USE_EMISSIVEMAP
        vec3 tailTex = texture2D(emissiveMap, vEmissiveMapUv).rgb;
        float isTail = smoothstep(0.2, 0.4, tailTex.r - max(tailTex.g, tailTex.b) * 2.0);
        totalEmissiveRadiance *= mix(1.0, tailGlow, isTail);
        // Lit, the lamp runs hot: a little orange-white in the core, not just flat red.
        totalEmissiveRadiance += isTail * smoothstep(1.0, 6.0, tailGlow) * vec3(0.0, 0.12, 0.03);
        // Off, a tail lamp is deep red, not lit-looking: darken its own colour too.
        diffuseColor.rgb *= mix(1.0, clamp(0.3 + tailGlow * 0.12, 0.0, 1.0), isTail);
      #endif`);
  };
  material.customProgramCacheKey = () => 'tailGlow';
  material.needsUpdate = true;
}

// Brake lights from the brake pedal (0..1): on as soon as the pedal is touched. An LED
// light comes on almost at once and goes off as fast.
// Where a car's headlamps are, in the car's own space: one Vector3 per lamp (two or
// more, both sides). Found from the lamp glass (the body's 'lamp' part), else from what
// glows white on the body's texture, else from glowing lamp parts, else guessed from the
// car's size; the glass (or glow) is split into its separate lamps (lampsOf). Cached
// until the body changes.
export function headLamps(car) {
  const t = car.userData?.tuning, body = t?.asm?.body, geo = body?.geometry;
  const key = geo?.uuid ?? 'none';
  if (car.userData.headLamps?.key === key) return car.userData.headLamps.pts;
  const pos0 = car.position.clone(), rot0 = car.rotation.clone(), sc0 = car.scale.clone();
  car.position.set(0, 0, 0); car.rotation.set(0, 0, 0); car.scale.set(1, 1, 1);
  car.updateWorldMatrix(true, true); // car space = world space while we look
  const tris = [];
  const addTri = (a, b, c) => {
    const ctr = a.clone().add(b).add(c).divideScalar(3);
    if (ctr.z > 0) tris.push({ p: [a.clone(), b.clone(), c.clone()], ctr, area: b.clone().sub(a).cross(c.clone().sub(a)).length() / 2 + 1e-9 });
  };
  const eachTri = (g, m, keep) => {
    const p = g.attributes.position, n = g.index ? g.index.count : p.count, at = (k) => (g.index ? g.index.getX(k) : k);
    for (let i = 0; i < n; i += 3) {
      if (keep && !keep(at(i), at(i + 1), at(i + 2))) continue;
      addTri(...[0, 1, 2].map((q) => new THREE.Vector3().fromBufferAttribute(p, at(i + q)).applyMatrix4(m)));
    }
  };
  car.traverse((o) => { if (o.isMesh && /lamp$/i.test(o.name) && o.geometry.attributes.position) eachTri(o.geometry, o.matrixWorld); });
  let pts = lampsOf(tris);
  const tex = t?.bodyLook?.standard?.emissiveMap, uv = geo?.attributes.uv;
  if (!pts && tex?.image && uv) {
    tris.length = 0;
    const glow = readPixels(tex.image).data, { width: w, height: h } = tex.image;
    eachTri(geo, body.matrixWorld, (i0, i1, i2) => {
      const u = (uv.getX(i0) + uv.getX(i1) + uv.getX(i2)) / 3, v = (uv.getY(i0) + uv.getY(i1) + uv.getY(i2)) / 3;
      const px = Math.min(w - 1, Math.max(0, Math.floor(u * w))), py = Math.min(h - 1, Math.max(0, Math.floor((tex.flipY ? 1 - v : v) * h)));
      const o = (py * w + px) * 4;
      return glow[o] >= 170 && glow[o + 1] >= 160 && glow[o + 2] >= 120; // white-ish glow only
    });
    pts = lampsOf(tris);
  }
  if (!pts) {
    const found = [];
    car.traverse((o) => {
      const m = o.isMesh && !Array.isArray(o.material) ? o.material : null;
      if (!m?.emissive || m.emissiveMap || !o.visible || (m.emissiveIntensity ?? 0) < 0.5) return;
      const e = m.emissive;
      if (e.r < 0.6 || e.g < 0.6 || e.b < 0.4) return;
      const bx = new THREE.Box3().setFromObject(o), ctr = bx.getCenter(new THREE.Vector3()).setZ(bx.max.z); // lens face
      if (ctr.z > 0) found.push(ctr);
    });
    if (found.some((p) => p.x < 0) && found.some((p) => p.x > 0)) pts = found;
  }
  if (!pts) {
    const box = new THREE.Box3();
    car.traverse((o) => { if (o.isMesh && !o.userData.light) box.expandByObject(o, false); });
    const sz = box.getSize(new THREE.Vector3());
    pts = [-1, 1].map((s) => new THREE.Vector3(s * sz.x * 0.33, box.min.y + sz.y * 0.42, box.max.z - 0.12));
  }
  const inv = body ? body.matrixWorld.clone().invert() : null;
  // Bulbs set back in an open pod (no lens, e.g. the 4C): out to the pod's rim, so the
  // beam starts at the skin, not inside the nose. (Moves no other car.)
  const bp = geo?.attributes.position, v = new THREE.Vector3();
  if (bp) for (const q of pts) {
    let z = q.z;
    for (let i = 0; i < bp.count; i++) {
      v.fromBufferAttribute(bp, i).applyMatrix4(body.matrixWorld);
      if (v.z > z && v.z - q.z < 0.5 && Math.hypot(v.x - q.x, v.y - q.y) < 0.12) z = v.z;
    }
    q.z = z;
  }
  car.position.copy(pos0); car.rotation.copy(rot0); car.scale.copy(sc0);
  car.updateWorldMatrix(true, true);
  for (const q of pts) { const s = q.shape; if (!s) q.shape = { x: q.x, y: q.y, z: q.z, w: 0.13, h: 0.13, sx: 0, sy: 0, n: new THREE.Vector3(0, 0, 1), tris: null }; }
  // (what they hang on: the sprung body, as it lies now)
  car.userData.headLamps = { key, pts, on: body ?? car, inv: body ? inv : new THREE.Matrix4() };
  return pts;
}
// Lamps out of lit triangles: the pieces that touch (a shared corner, to the cm) are one
// lamp; its centre, area-weighted, brought forward to its lens face. Of the lamps at least a third the size of a side's
// biggest, the highest is the headlamp; one more level with it is kept too (twin round
// lamps). Bumper lamps, indicators and stray texels are left out. Null unless
// there's a lamp each side.
function lampsOf(tris) {
  if (!tris.length) return null;
  const parent = tris.map((_, i) => i), find = (i) => (parent[i] === i ? i : (parent[i] = find(parent[i])));
  const owner = new Map();
  tris.forEach((tr, i) => tr.p.forEach((p) => {
    const k = `${Math.round(p.x * 100)},${Math.round(p.y * 100)},${Math.round(p.z * 100)}`, j = owner.get(k);
    if (j === undefined) owner.set(k, i); else parent[find(i)] = find(j);
  }));
  const lamps = new Map();
  tris.forEach((tr, i) => {
    const r = find(i);
    if (!lamps.has(r)) lamps.set(r, { c: new THREE.Vector3(), area: 0, front: -Infinity, tris: [] });
    const l = lamps.get(r); l.tris.push(tr);
    l.c.addScaledVector(tr.ctr, tr.area);
    l.area += tr.area;
    l.front = Math.max(l.front, ...tr.p.map((p) => p.z));
  });
  const pts = [];
  for (const side of [-1, 1]) {
    const list = [...lamps.values()].map((l) => ({ area: l.area, tris: l.tris, c: l.c.clone().divideScalar(l.area).setZ(l.front) })).filter((l) => l.c.x * side > 0.1).sort((a, b) => b.area - a.area);
    if (!list.length) return null;
    const big = list.filter((l) => l.area >= list[0].area * 0.35), top = big.reduce((m, l) => (l.c.y > m.c.y ? l : m));
    pts.push(...big.filter((l) => Math.abs(l.c.y - top.c.y) < 0.12).slice(0, 2).map((l) => Object.assign(l.c, { shape: lampShape(l.tris) })));
  }
  return pts;
}

// How big a lamp's glass is and how it lies: { x, y, z (the middle of its face), w, h, sx, sy (z = … + sx x + sy y: how it is swept back), n (out of it), tris }. Null: nothing of it looks ahead.
function lampShape(list) {
  const box = new THREE.Box3(), n = new THREE.Vector3(), e = new THREE.Vector3(), f = new THREE.Vector3(), tris = []; let A = 0, X = 0, Y = 0, Z = 0;
  for (const { p, ctr, area } of list) { e.subVectors(p[1], p[0]).cross(f.subVectors(p[2], p[0])).normalize(); if (e.z < 0) e.negate(); if (e.z < 0.25) continue; n.addScaledVector(e, area); for (const q of p) box.expandByPoint(q); tris.push(p); const a = area * e.z; A += a; X += a * ctr.x; Y += a * ctr.y; Z += a * ctr.z; }
  if (!A) return null; X /= A; Y /= A; Z /= A; let xx = 1e-5, yy = 1e-5, xy = 0, xz = 0, yz = 0;
  for (const p of tris) for (const q of p) { const x = q.x - X, y = q.y - Y, z = q.z - Z; xx += x * x; yy += y * y; xy += x * y; xz += x * z; yz += y * z; }
  const D = xx * yy - xy * xy, lim = (v) => THREE.MathUtils.clamp(v, -1.4, 1.4), sx = D > 1e-9 ? lim((xz * yy - yz * xy) / D) : 0, sy = D > 1e-9 ? lim((yz * xx - xz * xy) / D) : 0, x = (box.min.x + box.max.x) / 2, y = (box.min.y + box.max.y) / 2;
  return { x, y, z: Z + sx * (x - X) + sy * (y - Y), w: THREE.MathUtils.clamp(box.max.x - box.min.x, 0.06, 0.6), h: THREE.MathUtils.clamp(box.max.y - box.min.y, 0.04, 0.34), sx, sy, n: n.normalize(), tris };
}

export function setBrakeLights(car, pedal, dt = 1 / 60) {
  const t = car?.userData?.tuning;
  const u = t?.tailGlow;
  if (!u) return;
  const want = pedal > 0.02 ? TAIL_ON : TAIL_OFF + (TAIL_RUN - TAIL_OFF) * running;
  u.value += (want - u.value) * (1 - Math.exp(-dt / 0.03));
  const lit = (u.value - TAIL_OFF) / (TAIL_ON - TAIL_OFF);
  for (const [g, k] of [[t.windowGlass, 1.6], [t.lampGlass, 2]]) if (g) g.envMapIntensity = k * (1 - 0.95 * running); // (the sky its glass mirrors is a day's: next to nothing of it after dark or in a tunnel)
  tailLamps(t);
  if (t.lampLevel) t.lampLevel.value = Math.max(lit, Math.min(1, lit / 0.24) * 0.42); // (burning low: well lit, but no white heart)
}

// Where a car's tail lamps are, in its own space (traffic.js: lamps and indicators of cars far off). Null: none found.
export function tailPoints(car) {
  const t = car?.userData?.tuning, mesh = t?.asm?.body; if (!mesh) return null; const { halos } = tailLamps(t); if (!halos.length) return null;
  car.updateWorldMatrix(true, true); const m = car.matrixWorld.clone().invert().multiply(mesh.matrixWorld); return halos.map((h) => h.position.clone().applyMatrix4(m));
}

// The tail lamps, found from the body triangles whose glow texel is red, grouped into
// lamps by touching triangles. Each lamp gets a halo at its centre, and a lens (a disc
// facing the way the lamp faces, as wide as its rim) when only the rim is red. Rebuilt
// whenever the body mesh is rebuilt (garage changes).
function tailLamps(t) {
  const mesh = t.asm?.body, geo = mesh?.geometry;
  if (!geo || t.lensKey === geo.uuid) return { lenses: t.lenses ?? [], halos: t.halos ?? [] };
  for (const l of [...(t.lenses ?? []), ...(t.halos ?? [])]) { l.removeFromParent(); if (l.name === 'tail-halo') l.material.dispose(); else l.geometry.dispose(); }
  t.lampLevel ??= { value: 0 }; t.lampMat ??= lensMaterial(0xffc49a, 0xff2210, 0xa80a0a, t.lampLevel);
  t.lensKey = geo.uuid;
  t.lenses = [];
  t.halos = [];
  const out = { lenses: t.lenses, halos: t.halos };
  const tex = t.bodyLook.standard.emissiveMap, pos = geo.attributes.position, uv = geo.attributes.uv;
  if (!tex?.image || !pos || !uv) return out;
  const glow = readPixels(tex.image).data;
  const { width: w, height: h } = tex.image;
  const redAt = (u, v) => {
    const px = Math.min(w - 1, Math.max(0, Math.floor(u * w)));
    const py = Math.min(h - 1, Math.max(0, Math.floor((tex.flipY ? 1 - v : v) * h)));
    const o = (py * w + px) * 4;
    return glow[o] > 150 && glow[o + 1] < 60 && glow[o + 2] < 60;
  };
  const isRed = (k) => redAt(uv.getX(k), uv.getY(k));
  const n = geo.index ? geo.index.count : pos.count;
  const at = (k) => (geo.index ? geo.index.getX(k) : k);
  const tris = [];
  for (let i = 0; i < n; i += 3) {
    const [i0, i1, i2] = [at(i), at(i + 1), at(i + 2)];
    const u = (uv.getX(i0) + uv.getX(i1) + uv.getX(i2)) / 3, v = (uv.getY(i0) + uv.getY(i1) + uv.getY(i2)) / 3;
    if (!redAt(u, v)) continue;
    const tri = [i0, i1, i2].map((k) => new THREE.Vector3().fromBufferAttribute(pos, k));
    if (tri[0].z + tri[1].z + tri[2].z > 0) continue; // tail lamps only (the rear half)
    tris.push(tri);
  }
  // Group into lamps: triangles whose corners (nearly) touch belong to the same lamp.
  const group = tris.map((_, i) => i);
  const root = (i) => (group[i] === i ? i : (group[i] = root(group[i])));
  for (let i = 0; i < tris.length; i++) {
    for (let j = i + 1; j < tris.length; j++) {
      if (root(i) === root(j)) continue;
      if (tris[i].some((p) => tris[j].some((q) => p.distanceToSquared(q) < 0.02 * 0.02))) group[root(i)] = root(j);
    }
  }
  const lamps = new Map();
  tris.forEach((tri, i) => { const r = root(i); if (!lamps.has(r)) lamps.set(r, []); lamps.get(r).push(tri); });
  const probe = new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ side: THREE.DoubleSide }));
  for (const lamp of lamps.values()) {
    const centre = new THREE.Vector3(), normal = new THREE.Vector3(), box = new THREE.Box3();
    let area = 0;
    for (const [p, q, r] of lamp) {
      centre.add(p).add(q).add(r);
      box.expandByPoint(p).expandByPoint(q).expandByPoint(r);
      const nrm = new THREE.Vector3().subVectors(q, p).cross(new THREE.Vector3().subVectors(r, p));
      area += nrm.length() / 2;
      normal.add(nrm.z > 0 ? nrm.negate() : nrm); // some models wind faces the other way
    }
    const size = box.getSize(new THREE.Vector3());
    if (area < 4e-4 || Math.max(size.x, size.y) < 0.04) continue; // a reflector or a stray texel, not a lamp
    centre.divideScalar(lamp.length * 3);
    normal.normalize();
    // Tail lights face backwards (-z). A red strip lying on the deck or roof (a third
    // brake light) still glows through the shader, but gets no halo or lens: from behind
    // a halo there would float above the car.
    if (normal.z > -0.3) continue;
    let radius = Infinity; // fill the rim's inner edge
    for (const tri of lamp) for (const p of tri) radius = Math.min(radius, p.distanceTo(centre));
    radius = Math.max(radius * 1.1, 0.03);
    // The rim is a bezel; the lamp face sits somewhere inside it. Find it by casting a
    // ray in at the centre (in the mesh's own space).
    const ray = new THREE.Raycaster(centre.clone().addScaledVector(normal, 0.5), normal.clone().negate(), 0, 1);
    const hit = ray.intersectObject(probe, false)[0];
    const face = hit ? hit.point.clone() : centre.clone();

    // Shaped like the lamp: a round lamp gets a round dazzle, a slim strip a streak.
    if (size.x > 3 * size.y) { const c = new THREE.Vector3(); let d = Infinity; for (const [p, q, r] of lamp) { c.copy(p).add(q).add(r).divideScalar(3); const e = Math.abs(c.x - centre.x); if (e < d) { d = e; face.copy(c); } } } // (a strip that bends round the tail: on it, not in its hollow)
    const halo = glare([Math.min(0.62, Math.max(0.24, size.x * 1.7)), Math.min(0.5, Math.max(0.15, size.y * 2.1))], 0xff2a18, normal, { level: t.lampLevel });
    halo.name = 'tail-halo'; halo.userData.light = true;
    halo.position.copy(face).addScaledVector(normal, 0.05);
    mesh.add(halo);
    t.halos.push(halo);
    // Its red glass, lit: a skin over it.
    const mid = box.getCenter(new THREE.Vector3()), skin = new THREE.Mesh(lensGeometry(lamp, { x: mid.x, y: mid.y, w: size.x, h: size.y }, normal), t.lampMat);
    skin.name = 'tail-lens-skin'; skin.userData.light = true; skin.raycast = () => {}; skin.renderOrder = 2; mesh.add(skin); t.lenses.push(skin);

    // A lamp whose face is red all over glows by itself (the shader): no lens needed.
    if (hit && isRed(hit.face.a) && isRed(hit.face.b) && isRed(hit.face.c)) continue;
    // Nor does a slim strip: a disc only fits a lamp it sits inside.
    if (radius > 0.6 * Math.min(size.x, size.y)) continue;
    const disc = new THREE.CircleGeometry(radius, 24), q = disc.attributes.position, rim = new Float32Array(q.count * 2); for (let k = 0; k < q.count; k++) { rim[k * 2] = q.getX(k) / radius; rim[k * 2 + 1] = q.getY(k) / radius; } disc.setAttribute('rim', new THREE.BufferAttribute(rim, 2));
    const lens = new THREE.Mesh(disc, t.lampMat); lens.userData.light = true; lens.raycast = () => {};
    lens.name = 'tail-lens';
    lens.position.copy(face).addScaledVector(normal, 0.006);
    lens.quaternion.setFromUnitVectors(new THREE.Vector3(0, 0, 1), normal);
    lens.renderOrder = 2;
    mesh.add(lens);
    t.lenses.push(lens);
  }
  probe.material.dispose();
  return out;
}

function offsetSurfaces(materials) {
  for (const m of materials) {
    m.polygonOffset = true;
    m.polygonOffsetFactor = 1;
    m.polygonOffsetUnits = 1;
  }
}

// Glossy glass: windows are opaque (the model has no interior to see into), the
// headlight covers are clear.
function createGlass() {
  const gloss = { metalness: 0, roughness: 0.04, clearcoat: 1, clearcoatRoughness: 0.02, ior: 1.5 };
  const windowGlass = new THREE.MeshPhysicalMaterial({
    ...gloss, name: 'WindowGlass', envMapIntensity: 1.6,
    polygonOffset: true, polygonOffsetFactor: 1, polygonOffsetUnits: 1,
  });
  const lampGlass = new THREE.MeshPhysicalMaterial({
    ...gloss, name: 'LampGlass', color: 0x0b1118, envMapIntensity: 2,
    transparent: true, opacity: 0.22, depthWrite: false, side: THREE.DoubleSide,
  });
  for (const m of [windowGlass, lampGlass]) m.userData.outlineParameters = { visible: false };
  return { windowGlass, lampGlass };
}

// Moves every triangle for which test(centroid, paletteRGB) is true out of `mesh` into a
// new child mesh (same material), which is returned — or null if nothing matched.
function splitTriangles(mesh, test, name, base) {
  const g = mesh.geometry;
  const pos = g.attributes.position;
  const uv = g.attributes.uv;
  const index = g.index ? g.index.array : [...Array(pos.count).keys()];
  const keep = [];
  const take = [];
  const c = new THREE.Vector3();
  const rgb = [0, 0, 0];
  for (let i = 0; i < index.length; i += 3) {
    c.set(0, 0, 0);
    let u = 0;
    let v = 0;
    for (let k = 0; k < 3; k++) {
      const a = index[i + k];
      c.x += pos.getX(a) / 3;
      c.y += pos.getY(a) / 3;
      c.z += pos.getZ(a) / 3;
      if (uv) {
        u += uv.getX(a) / 3;
        v += uv.getY(a) / 3;
      }
    }
    if (base) {
      const px = Math.min(base.width - 1, Math.max(0, Math.floor(u * base.width)));
      const py = Math.min(base.height - 1, Math.max(0, Math.floor(v * base.height)));
      const o = (py * base.width + px) * 4;
      rgb[0] = base.data[o];
      rgb[1] = base.data[o + 1];
      rgb[2] = base.data[o + 2];
    }
    (test(c, rgb) ? take : keep).push(index[i], index[i + 1], index[i + 2]);
  }
  if (!take.length) return null;
  const split = g.clone();
  g.setIndex(keep);
  split.setIndex(take);
  const out = new THREE.Mesh(split, mesh.material);
  out.name = `${mesh.name || 'mesh'}_${name}`;
  out.castShadow = mesh.castShadow;
  out.receiveShadow = true;
  mesh.add(out);
  return out;
}

// Car dimensions in body-local metres, used to fit the kit and bodywork to any model.
function measureLayout(shape, wheelBase, mirrorBox) {
  let b = shape;
  if (shape.isBufferGeometry) {
    shape.computeBoundingBox();
    b = shape.boundingBox;
  }
  const axle = (front) => {
    const ws = wheelBase.filter((w) => (w.pos.z > 0) === front);
    const avg = (f) => ws.reduce((sum, w) => sum + f(w), 0) / ws.length;
    return { z: avg((w) => w.pos.z), y: avg((w) => w.pos.y), r: avg((w) => w.radius) };
  };
  const L = {
    front: b.max.z, rear: b.min.z, top: b.max.y,
    half: Math.max(-b.min.x, b.max.x),
    fa: axle(true), ra: axle(false),
    track: wheelBase.reduce((sum, w) => sum + Math.abs(w.pos.x), 0) / wheelBase.length, // wheel centre x
  };
  L.mirror = mirrorBox
    ? { x: mirrorBox.minX + 0.02, y: (mirrorBox.minY + mirrorBox.maxY) / 2 - 0.05, z: (mirrorBox.minZ + mirrorBox.maxZ) / 2 }
    : { x: L.half * 0.9, y: L.top * 0.72, z: L.fa.z - 1.3 };
  return L;
}

// Box around the right-hand mirror (same shape as MODELS[].mirrors), or null.
function mirrorBox(g) {
  const p = g.attributes.position;
  const b = { minX: Infinity, minY: Infinity, maxY: -Infinity, minZ: Infinity, maxZ: -Infinity };
  let n = 0;
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i);
    if (x <= 0) continue;
    n++;
    b.minX = Math.min(b.minX, x);
    b.minY = Math.min(b.minY, p.getY(i));
    b.maxY = Math.max(b.maxY, p.getY(i));
    b.minZ = Math.min(b.minZ, p.getZ(i));
    b.maxZ = Math.max(b.maxZ, p.getZ(i));
  }
  return n ? b : null;
}

function emptyGeometry() {
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(0), 3));
  return g;
}

// Folds an object's scale into its (and its direct mesh children's) geometry.
function bakeScale(obj) {
  const s = obj.scale.clone();
  if (s.x === 1 && s.y === 1 && s.z === 1) return;
  const m = new THREE.Matrix4().makeScale(s.x, s.y, s.z);
  if (obj.isMesh) obj.geometry.applyMatrix4(m);
  for (const child of obj.children) {
    child.position.multiply(s);
    if (child.isMesh) child.geometry.applyMatrix4(m);
  }
  obj.scale.set(1, 1, 1);
}

function rgbHex([r, g, b]) {
  return '#' + [r, g, b].map((v) => v.toString(16).padStart(2, '0')).join('');
}

function near(rgb, ref) {
  return Math.abs(rgb[0] - ref[0]) <= 2 && Math.abs(rgb[1] - ref[1]) <= 2 && Math.abs(rgb[2] - ref[2]) <= 2;
}

function usedVertices(g) {
  return g.index ? new Set(g.index.array) : [...Array(g.attributes.position.count).keys()];
}

function extremeX(g, side) {
  const p = g.attributes.position;
  let best = -Infinity;
  for (const i of usedVertices(g)) best = Math.max(best, p.getX(i) * side);
  return best * side;
}

function maxRadius(g) {
  const p = g.attributes.position;
  let r = 0;
  for (const i of usedVertices(g)) r = Math.max(r, Math.hypot(p.getY(i), p.getZ(i)));
  return r;
}

function minRadius(g, above) {
  const p = g.attributes.position;
  let r = Infinity;
  for (const i of usedVertices(g)) {
    const d = Math.hypot(p.getY(i), p.getZ(i));
    if (d > above) r = Math.min(r, d);
  }
  return Number.isFinite(r) ? r : null;
}

function canvasTexture(width, height) {
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const tex = new THREE.CanvasTexture(canvas);
  tex.flipY = false;
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.magFilter = tex.minFilter = THREE.NearestFilter;
  tex.generateMipmaps = false;
  return { canvas, tex };
}

// A paint texture of the given size, with standard and toon materials using it. When it
// is larger than the model's own palette (the body atlas) it gets its own glow atlas.
function makeLook(src, width, height) {
  const { canvas, tex } = canvasTexture(width, height);
  const atlas = width !== src.map.image.width;
  const glow = atlas && src.emissiveMap ? canvasTexture(width, height) : null;
  const emissiveMap = glow ? glow.tex : src.emissiveMap;

  const standard = src.clone();
  standard.map = tex;
  standard.emissiveMap = emissiveMap;
  const toon = new THREE.MeshToonMaterial({
    map: tex,
    gradientMap: GRADIENT,
    emissive: src.emissive.clone(),
    emissiveMap,
    emissiveIntensity: src.emissiveIntensity,
    side: src.side,
  });
  return { canvas, tex, standard, toon, glow };
}

function readPixels(image) {
  const c = document.createElement('canvas');
  c.width = image.width;
  c.height = image.height;
  const ctx = c.getContext('2d');
  ctx.drawImage(image, 0, 0);
  return ctx.getImageData(0, 0, c.width, c.height);
}

function repaint(look, base, swaps) {
  look.canvas.getContext('2d').putImageData(swapped(base, swaps), 0, 0);
  look.tex.needsUpdate = true;
}

// Repaints each donor's palette into its cell of the atlas (and copies its glow map).
function paintAtlas(look, donors, swapsFor) {
  const ctx = look.canvas.getContext('2d');
  for (const d of donors) {
    const x = (d.index % ATLAS_COLS) * d.base.width;
    const y = Math.floor(d.index / ATLAS_COLS) * d.base.height;
    ctx.putImageData(swapped(d.base, swapsFor(d)), x, y);
    if (look.glow && d.emissive && !look.glow.drawn?.has(d.id)) {
      look.glow.canvas.getContext('2d').putImageData(d.emissive, x, y);
      (look.glow.drawn ??= new Set()).add(d.id);
      look.glow.tex.needsUpdate = true;
    }
  }
  look.tex.needsUpdate = true;
}

function swapped(base, swaps) {
  const out = new ImageData(new Uint8ClampedArray(base.data), base.width, base.height);
  const px = out.data;
  for (let i = 0; i < px.length; i += 4) {
    for (const [src, dst] of swaps) {
      if (near([px[i], px[i + 1], px[i + 2]], src)) {
        px[i] = dst[0];
        px[i + 1] = dst[1];
        px[i + 2] = dst[2];
        break;
      }
    }
  }
  return out;
}

function hex(s) {
  const n = parseInt(s.replace('#', ''), 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}
