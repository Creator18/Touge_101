// Boils a detailed car model down to the game's low-poly style, offline:
//
//   node tools/lowpoly-convert.mjs <car>        (car: gt86 | sp3 | alpine | rx7 | lotus | cayman | idx | gtr | viper | evo | ae86 | supra | carry84 | carryvan | mustang67 | hoonicorn | r8 | c7 | jesko | f488gt3 | amggt3 | gr86 | gr86wb | p996 | nsxr | focusrs | s30 | alfa4c | s2000 | brz | mcl765 | rx7vs | atlantic | hellcat | lykan | rwb964 | one1 | apollo | sls | rx7han, see CARS below)
//
// Needs @gltf-transform/core, @gltf-transform/extensions and meshoptimizer: npm i them in a
// scratch folder and run a copy of this script from there (the game itself has no npm).
//
// Output (assets/models/<car>/<car>_lp.glb), read by lowpoly.js:
//   - exterior only, facing +z, left = +x, wheels on y = 0, in metres;
//   - one mesh per palette block (body_paint, body_trim, ...), its material named after
//     the block, the triangles cut down to a budget (meshoptimizer: quadric collapse,
//     falling back to vertex clustering when parts won't collapse further);
//   - each wheel split out and centred on its hub (Wheel_FL_tyre, Wheel_FL_rim, ...,
//     node at the hub), brake calipers kept with the body (they don't spin);
//   - symmetric (unless a car says asymmetric: true): each body block is cut down the
//     middle, its left half simplified with the centre seam pinned, then mirrored, so
//     the low-poly car is exactly the same both sides; the left wheels are mirrors of
//     the right ones, on hubs placed symmetrically.
// The budgets put every car at ~6 k triangles, like the stylized models in the garage.
import { NodeIO, Document } from '@gltf-transform/core';
import { ALL_EXTENSIONS } from '@gltf-transform/extensions';
import { MeshoptSimplifier } from 'meshoptimizer';

const ROOT = process.env.ROOT ?? 'C:/Users/HP/Documents/racing/'; // the repo, with a / at the end (ROOT=… node …)
// Triangles per block (body) and per wheel part.
const BUDGET = { paint: 2600, trim: 1500, glass: 320, metal: 420, head: 140, tail: 160, amber: 60, caliper: 60 };
const WHEEL_BUDGET = { tyre: 110, rim: 220 };
const WHEEL_BLOCKS = new Set(['tyre', 'rim']);

const CARS = {
  // Toyota GT86 (SketchUp export: units ~1/113 m, nose toward −z, lots of invisible
  // edge-line materials). Blocks by material name, else by colour and transparency.
  gt86: {
    src: 'assets/source/toyota_gt-86.glb', out: 'assets/models/toyota-gt86/gt86_lp.glb',
    tyreDiameter: 0.634, flip: true,
    block(m) {
      const n = m.getName(), [r, g, b, a] = m.getBaseColorFactor();
      if (a < 0.02) return null; // SketchUp edge lines, invisible
      if (n === 'black1') return null; // the black backs of every panel, just under the paint
      if (n === 'body') return 'paint';
      if (n === 'tires') return 'tyre';
      if (n === 'wheel1') return 'rim';
      if (n === 'tail_light' || n === 'textured_reflect') return 'tail';
      if (r > 0.6 && g < 0.1 && b < 0.1) return 'tail';          // red lens / lamp
      if (r > 0.9 && g > 0.25 && g < 0.5 && b < 0.1) return 'amber';
      if (m.getAlphaMode() === 'BLEND' && a < 0.9) return 'glass';
      const lum = (r + g + b) / 3;
      return lum > 0.55 ? 'metal' : 'trim';
    },
    lamps: { headZ: 1.75, tailZ: -1.9 },
    // The cabin: whatever's in it (seats, headliner, dash) dark, so the windows read dark.
    cabin: { x: 0.68, y: [0.35, 1.3], z: [-1.0, 0.75], roofY: 1.1 },
  },
  // Ferrari Daytona SP3 (2.2 M triangles, full interior, metres, nose +z).
  sp3: {
    src: 'C:/Users/HP/AppData/Local/Temp/claude/s/162927695482/scratchpad/sp3/source/fixV.glb', out: 'assets/models/ferrari-daytona-sp3/sp3_lp.glb',
    block(m) {
      return {
        Carpaint: 'paint',
        Carbon_EXT: 'trim', Black_Plastic: 'trim', Metal_Black: 'trim', Black_GLoss: 'trim', Black_Base: 'trim', Grill: 'trim', Rubber: 'trim', material: 'trim', material_54: 'trim',
        Glass: 'glass', window: 'glass',
        Metal_Brushed: 'metal', Chrome: 'metal', Exhaust: 'metal', Mirror: 'metal',
        TYRE: 'tyre', Alloy_Silver: 'rim', DISC: 'rim', Caliper: 'caliper', BREMBO: 'caliper',
      }[m.getName()] ?? null;
    },
    lamps: { headZ: 1.62, headMaxY: 0.8, headMinX: 0.35, tailZ: -2.05, tailMinY: 0.62, from: ['glass', 'metal'] },
    // Thick panels and many shells: as the Lotus, only the outer skin, welded coarser,
    // so quadric collapse reaches the budget instead of the crumpling fallback.
    outerOnly: ['paint', 'trim', 'metal'], weld: 0.003, // (its curved glass is one sheet: keep all of it)
  },
  // 1963 Alpine A110 (low-poly Sketchfab model, but 16 k triangles and rigged: skinning is
  // baked in the bind pose, wheels found by the bone each vertex hangs on).
  alpine: {
    src: 'assets/source/1963_alpine_renault_a110_lp.glb', out: 'assets/models/alpine-a110/alpine_lp.glb',
    block(m) {
      return {
        Paint_metallic: 'paint', Chrom: 'metal', Underbody: 'trim', Headlight: 'head', Glass: 'glass', Rubber: 'tyre',
        Black_plastic: 'trim', Interior_1: 'trim', Interior_2: 'trim', Interior_3: 'trim', Tail_lights: 'tail',
        Orange_plastic: 'amber', Reflector: 'metal', Steel: 'rim', Aluminium: 'rim',
      }[m.getName()] ?? null;
    },
    wheelBone: /^[FB]_wheel/,
  },
  // Mazda RX-7 FD (Sketchfab, Blender export, 34 k triangles, materials unnamed: told
  // apart by looking at each one). Material.005 is a black shell just under the paint;
  // .015 the brake discs (the clean wheels replace them).
  rx7: {
    src: 'assets/source/mazda_rx-7_car.glb', out: 'assets/models/mazda-rx7/rx7_lp.glb',
    tyreDiameter: 0.636,
    block(m) {
      return {
        'Material.007': 'paint', 'Material.003': 'glass', 'Material.006': 'trim', 'Material': 'trim', 'Material.001': 'trim',
        'Material.009': 'metal', 'Material.002': 'metal', 'Material.017': 'metal',
        'Material.008': 'head', 'Material.016': 'tail', 'Material.019': 'tail', 'Material.018': 'amber',
        'Material.011': 'tyre', 'Material.014': 'rim',
      }[m.getName()] ?? null;
    },
    // The smoked lens material is also used up front: only the back end is tail light.
    retag: (b, [, y, z]) => (b === 'tail' && z > -1.6 ? 'trim' : b === 'metal' && z < -1.85 && y > 0.45 ? 'tail' : b),
  },
  // Lotus Elise S1 (Sketchfab "3k followers", FBX in cm, 750 k triangles, nose toward -z).
  // The source has its doors open and front wheels steered: tools/fixlotus.mjs closes the
  // doors about their hinges (tools/doorhinge.mjs finds them) and straightens the wheels first:
  //   node tools/doorhinge.mjs assets/source/3k_followers.glb  → JSON;  node tools/fixlotus.mjs assets/source/3k_followers.glb assets/source/lotus_fixed.glb '<JSON>'
  // Wheels are the Layer2_ nodes (their black is tyre, chrome and logo the rim).
  lotus: {
    src: 'assets/source/lotus_fixed.glb', out: 'assets/models/lotus-elise/elise_lp.glb', flip: true,
    scale: 0.947, // the model is a touch big: to the Elise's 3.78 m
    // Its paint is many separate shells that quadric collapse can't take below ~12 k, and
    // the rough fallback crumples them: a bigger budget keeps the smooth result.
    budget: { paint: 5000 },
    outerOnly: ['paint', 'trim', 'metal', 'glass'], weld: 0.003,
    keepFacing: /Layer9_CAR\.black/, // the hard top: its faces are wound inward
    block(m, node) {
      const n = m.getName().replace('CAR.', '');
      if (/Layer2_/.test(node)) return n === 'black' ? 'tyre' : 'rim';
      return {
        carros: 'paint', black: 'trim', chrome: 'metal', verre: 'glass', logo: 'metal', mirroir: 'metal',
        feu: 'tail', 'feu-2': 'amber', ecusson: 'metal', plaque: 'metal',
        'lamp-avant-bas': 'head', 'lamp-avant-haut': 'head', 'lamp-avant-milieu': 'head',
        'lamp-arr-rouge': 'tail', 'lamp-arr-orange': 'amber', 'lamp-arr-bas': 'metal',
      }[n] ?? null; // gris: the cabin's grey trim, unseen behind dark glass
    },
  },
  // Nissan IDx NISMO (2013 concept; Sketchfab, Blender export): every mesh node is a bare
  // Object_N under a parent that says what it is; the paint and trim are textured.
  idx: {
    src: 'assets/source/nissan_idx_nismo.glb', out: 'assets/models/nissan-idx/idx_lp.glb',
    scale: 1.63, // to the concept's 4.1 m
    straighten: true, // its wheels are modelled with camber and toe (the rears unevenly, 4.5° and 8.6°)
    // Its lamps are painted into the body texture, not modelled apart: the silver strip
    // across the nose is the headlamps, the red strip across the tail the tail lamps.
    uvBlock(b, parent, u, v) {
      const p = parent.replace('NISSAN_IDX_NISMO_', ''), inR = (u0, u1, v0, v1) => u >= u0 && u <= u1 && v >= v0 && v <= v1;
      if (p === 'body_unref_unblend 1.001_10' && inR(0.28, 0.47, 0.62, 0.72)) return 'head';
      if (p === 'body_unref_unblend_9' && inR(0.44, 0.66, 0.6, 0.72)) return 'tail';
      return b;
    },
    block(m, node, parent) {
      const p = parent.replace('NISSAN_IDX_NISMO_', '');
      if (/^TYRE_/.test(p)) return 'tyre';
      if (/^Circle\.0/.test(p)) return 'rim';
      if (/^SPOILER_/.test(p)) return 'trim';
      return {
        body_matte_unblend_1: 'paint', 'body_matte_unblend 1_2': 'trim', 'body_matte_unblend 2_3': 'trim',
        body_ref_blend_6: 'paint', 'body_ref_unblend.001_7': 'paint', 'body_ref_unblend 1_8': 'trim',
        body_unref_unblend_9: 'trim', 'body_unref_unblend 1.001_10': 'trim',
        bonnet_matte_unblend_12: 'paint', bonnet_ref_unblend_13: 'paint', bonnet_unref_unblend_14: 'trim',
        glass_15: 'glass', number_plate_17: 'metal', body_plating_unblend_4: 'metal', 'body_plating_unblend 1_5': 'metal',
      }[p] ?? null; // the dash, a seat, the dash lights, decals: inside, or too small
    },
  },
  // Porsche Cayman S (981), a Sketchfab export (FBX inside, tiny units): generic material
  // names, but its nodes say what each part is.
  cayman: {
    src: 'assets/source/2014_porsche_cayman_s_981.glb', out: 'assets/models/porsche-cayman/cayman_lp.glb',
    tyreDiameter: 0.68,
    block(m, node) {
      const part = node.replace(/^.*Mesh_lod0M_/, '').replace(/_High.*$/, '').replace(/^C:M_BrakeDisc.*/, 'BrakeDisc');
      const mat = m.getName();
      if (part === 'Glass_Lights') return mat.includes('glass_mat') ? 'glass' : 'tail';
      return {
        Paint_Metal: 'paint', Paint_Plastic: 'paint', Chassis: 'trim', Rim: 'rim', Tire: 'tyre',
        Caliper: 'caliper', GlassColor_Red: 'tail', LightCluster: 'head', LightCluster_High_middle: 'head',
        LightRefracted: 'head', Opaque_AluminiumRough_ExhaustGlow: 'trim', LicensePlate: 'metal', // (the black grilles and vents)
        Glass_Mirrors: 'metal',
      }[part] ?? null; // brake discs, badges, the engine: not seen in the low-poly car
    },
    // the light clusters are front and back alike: the back ones are tail lights
    retag: (b, [, , z]) => (b === 'head' && z < 0 ? 'tail' : b),
  },
  // Nissan GT-R (R35), Sketchfab (FBX inside, metres, nose +z): full chassis, engine and
  // cabin; each wheel is a tyre node (3_Wheel), a rim node (r35_wheel_05a_20x11) and a
  // brake node. The fronts are modelled steered. Its rims are detailed ten-spokes: they
  // get a bigger budget than the usual wheel so the spokes survive.
  gtr: {
    // Many separate panels: pinned edges on the skin (or quadric collapse bridges the
    // arches and folds the nose), outward faces only, welded a bit coarser.
    lockBorder: ['paint', 'glass', 'head', 'tail'], outerOnly: ['paint', 'trim', 'metal'], weld: 0.002,
    src: 'assets/source/nissan_skyline_gtr_r35.glb', out: 'assets/models/nissan-gtr/gtr_lp.glb',
    straighten: true, wheelBudget: { tyre: 160, rim: 900, trim: 80 }, wheelBacking: true, clearWheels: true, budget: { trim: 2400, caliper: 240, tail: 400 },
    block(m, node, parent) {
      const n = m.getName(), p = parent;
      if (/^3_Wheel/.test(p)) return n === 'Scene_-_Root.002' ? 'tyre' : n === 'amdb11_caliper.002' ? 'caliper' : /amdb11_(brake|misc)/.test(n) ? 'trim' : null; // (the discs: dark behind the spokes)
      if (/^r35_wheel_05a/.test(p)) return 'rim';
      // under the hood, in the cabin, under the car, the lamp covers (they'd hide the lamps)
      if (/engbaycrap|engine|turbos|intercooler|radiator|rollcage|dash|seat|doorpanel|parkingbrake|signalstalk|steer|pedal|intmirror|lightglass/.test(p)) return null;
      if (n === 'Meo_turbo_chrome') return /exhaust/.test(p) ? 'metal' : 'trim';
      if (n === 'mirror') return /mirror_/.test(p) ? 'metal' : null;
      return {
        r35_paint: 'paint', r35_misc: 'trim', r35_chassis: 'trim', r35_cf: 'trim', grille: 'trim', r35_mesh: 'trim',
        Meo_turbo_Gray: 'trim', Meo_turbo_black: 'trim', Meo_turbo_matblack: 'trim', 'r35_signal_R_2017.001': 'trim',
        r35_glass: 'glass', r35_lights: 'head', r35_highbeam: 'head', r35_headlight: 'head', r35_signal_R: 'amber',
        r35_taillight_2017: 'tail', r35_signal_R_2017: 'tail', r35_badges: 'metal', // (badges fill cut-outs: kept)
      }[n] ?? null; // the cabin plastics, suspension ('material')
    },
  },
  // Dodge Viper SRT (Sketchfab "free", same kit as the GT-R: metres, nose +z, chassis,
  // engine and cabin modelled). Wheels are the Object_4.* nodes: tyre, five-spoke rim,
  // disc, caliper. Its stripes (painted2) are their own material: kept, in the metal block.
  viper: {
    lockBorder: ['paint', 'glass', 'head', 'tail'], outerOnly: ['paint', 'trim', 'metal'], weld: 0.002, // (as the GT-R)
    src: 'assets/source/dodge_viper_srt_free.glb', out: 'assets/models/dodge-viper/viper_lp.glb',
    wheelBudget: { tyre: 160, rim: 900, trim: 80 }, wheelBacking: true, clearWheels: true, budget: { trim: 2400, caliper: 240, tail: 400 },
    block(m, node, parent) {
      const n = m.getName(), p = parent.replace('srtviper_', '');
      if (/^Object_4/.test(parent)) return n === 'Scene_-_Root.002' ? 'tyre' : n === 'CSR2_Wheel1A_Rim' ? 'rim' : n === 'amdb11_caliper.002' ? 'caliper' : /amdb11_(brake|misc)/.test(n) ? 'trim' : null;
      const hidden = /interior|seat|doorpanel|steering|brakepedal|gauges|_int$|engine|intake|strutbar|fueltank|heatshield|radiator|driveshaft|transfercase|transmission|shock|^hub_|arm_|tierod|swaybar|halfshaft|^strut_|subframe|spring|^diff(_F)?$|_gts|trunkbadge|headlightglass/;
      if (hidden.test(p)) return null; // (the GTS wing and splitter sit on top of the plain ones)
      if (n === 'RRViper_turbo_chrome') return /exhaust|headlight/.test(p) ? 'metal' : 'trim';
      if (n === 'gavril_signal_L') return /headlight/.test(p) ? 'amber' : 'tail';
      return {
        pickup: 'paint', RRViper_turbo_painted2: 'metal', RRViper_turbo_black: 'trim', RRViper_turbo_matblack: 'trim',
        pickup_glass: 'glass', gavril_drl: 'head', gavril_lowbeam: 'head', gavril_highbeam: 'head',
        gavril_taillight_lowhighbeam_L: 'tail', gavril_chmsl: 'tail', pickup_taillightglass_L: 'tail', pickup_signalglass_R: 'amber',
        Viper_Badge: 'metal', // (badges fill cut-outs: kept)
      }[n] ?? null;
    },
  },
  // Mitsubishi Lancer Evolution (Sketchfab, already low-poly: 10 k triangles, one mesh,
  // FBX units, nose +z). Six materials only: 'Tires' is also the black trim, 'Silver'
  // the rims and the silver trim, told apart by whether they sit in a wheel (retag).
  // Its rims are the best part (~1.3 k triangles each): kept nearly whole.
  evo: {
    src: 'assets/source/mitsubishi_evo.glb', out: 'assets/models/mitsubishi-evo/evo_lp.glb',
    scale: 0.00718, // tyres 0.645 m across (235/45 R17)
    wheelBudget: { tyre: 240, rim: 1400, trim: 80 }, wheelBacking: true, clearWheels: true, // (whole: it's low-poly already)
    block(m) {
      return { material: 'paint', Glass: 'glass', 'Front.Lights': 'head', 'Back.Lights': 'tail', Tires: 'tyre', Silver: 'rim' }[m.getName()] ?? null;
    },
    retag(b, [x, y, z]) {
      if (b !== 'tyre' && b !== 'rim') return b;
      const hubZ = z > 0 ? EVO_HUB.f : EVO_HUB.r;
      const inWheel = Math.abs(x) > EVO_HUB.x && Math.hypot(y - EVO_HUB.y, z - hubZ) < EVO_HUB.r0;
      return inWheel ? b : b === 'tyre' ? 'trim' : 'metal';
    },
  },
  // Toyota AE86 Sprinter Trueno (Sketchfab, French material names, metres but small,
  // nose +z). Tyres are 355 k triangles of tread; rims (jante) 7 k each, kept detailed.
  ae86: {
    lockBorder: ['paint', 'glass', 'head', 'tail'], outerOnly: ['paint', 'trim', 'metal'], weld: 0.002, // (as the GT-R)
    src: 'assets/source/toyota_ae86_trueno.glb', out: 'assets/models/toyota-ae86/ae86_lp.glb',
    tyreDiameter: 0.587, // 185/60 R14
    wheelBudget: { tyre: 320, rim: 900, trim: 80 }, wheelBacking: true, budget: { trim: 2400, tail: 400 }, clearWheels: true,
    block(m) {
      return {
        // (apex and trueno: the decals, filling cut-outs in the hatch)
        carrosserie: 'paint', apex: 'paint', trueno: 'paint', noir_gloss: 'trim', noir_mat: 'trim', CHROME2: 'trim', chrome: 'metal', miroir: 'metal', plate: 'metal',
        vitres: 'glass', phares: 'head', blanc: 'head', warnings: 'amber', lumier_jaune: 'amber', vitre_AV3: 'amber',
        taillights: 'tail', pneu: 'tyre', jante: 'rim',
      }[m.getName()] ?? null; // the lamp covers and decals
    },
  },
  // Toyota GR Supra (A90; Sketchfab "with interior", 1.6 M triangles, metres but ~18 %
  // oversize, nose +z). Material names carry a long prefix; parts are Plane.NNN nodes.
  // Each wheel node holds the tyre, the rim (rimDark, its lip rimB) and the brake disc;
  // the calipers are nodes of their own. chrome.001 is a see-through layer over the
  // whole car (dropped), glass_clear the lamp covers (dropped: they'd hide the lamps).
  supra: {
    // (as the GT-R; its glass is two-layered, and unpinned its tyres collapse over the rims)
    lockBorder: ['paint', 'glass', 'head', 'tail', 'tyre'], outerOnly: ['paint', 'trim', 'metal', 'glass'], weld: 0.002,
    errorCap: { default: 0.004, tyre: 0.03 }, brakes: /^Plane\.0(74|16|18|20)/, // (its discs sit in the wheel nodes)
    src: 'assets/source/toyota_gr_supra.glb', out: 'assets/models/toyota-supra/supra_lp.glb',
    tyreDiameter: 0.68, // 275/35 R19
    wheelBudget: { tyre: 200, rim: 1100, trim: 80 }, wheelBacking: true, clearWheels: true, budget: { trim: 2400, caliper: 240, tail: 500 },
    block(m, node, parent) {
      const n = m.getName().replace('Toyota_Supra_2020_with_Interior_noTTo3Ds_', '').replace(/\.00\d$/, '');
      if (/^Plane\.0(74|16|18|20)$/.test(parent)) // the wheels
        return n === 'tire' ? 'tyre' : n === 'rimDark' || n === 'rimB' ? 'rim' : n === 'chrome' ? null : 'trim'; // (disc and hub: dark, behind the spokes; chrome: the see-through layer)
      if (/^Plane\.0(69|15|17|19)$/.test(parent)) return n === 'Color_A11' ? 'caliper' : n === 'gold' ? null : 'trim';
      if (parent === 'Plane.031' || parent === 'Plane.048') return null; // the cabin tub and dash, in black
      if (n === 'chrome') return parent === 'Plane.046' ? 'metal' : null; // (only the mirror glass is solid)
      if (n === 'Material' && parent === 'Plane.004') return 'trim'; // the roof's carbon strip ('Material.001')
      return {
        carpaint: 'paint', plasticblack: 'trim', plasticGlossy: 'trim', plasticblack_matt: 'trim', plasticblackD: 'trim', reflect: 'trim',
        glass_dark: 'glass', reflectLed: 'head', glass_orange_bump: 'head', glass_clear_002: 'amber',
        glass_red: 'tail', glassRedIllumTexT: 'tail', reflect_bumpL: 'tail', glass_bumpL: 'tail', reflect_bumpG: 'tail',
        metal_def: 'metal', Untitled2: 'metal', plasticBB: 'metal', Color_A022: 'metal', // (badges fill cut-outs: kept)
      }[n === 'glass_clear' && /\.002$/.test(m.getName()) ? 'glass_clear_002' : n] ?? null; // the cabin, the lamp covers, badges
    },
    // the lamp internals run front to back: the back ones are tail lamps
    retag: (b, [, , z]) => (b === 'head' && z < 0 ? 'tail' : b),
  },
  // Suzuki Carry truck (ST30/ST40, 1984; Sketchfab, already low-poly: 7.9 k triangles,
  // metres, nose toward -z). Cab-over: the cab is a closed shell with black glass, so no
  // interior to drop. The open bed (Cube.014) is a solid box: floor, sides, tailgate.
  carry84: {
    src: 'assets/source/1984_suzuki_kei_truck.glb', out: 'assets/models/suzuki-carry-truck/carry84_lp.glb',
    flip: true,
    wheelBudget: { tyre: 300, rim: 222 },
    block(m) {
      const n = m.getName();
      if (/^TireRing/.test(n)) return 'tyre';
      if (/^(PAINT|JAWIRRR|PLASTIC)/.test(n)) return n.startsWith('PAINT') ? 'paint' : 'trim'; // (JAWIRRR: the frame rails under the bed)
      return {
        glass: 'glass', thing: 'trim', '71Mtl.001': 'trim', // (the cab floor; the rear bumper)
        'Material.001': 'head', 'Material.002': 'amber', yellow: 'amber', red_thing: 'tail',
        material: 'metal', material_0: 'metal', mirror_mirror: 'metal', exahust: 'metal', 'Rims2Mtl.001': 'rim',
      }[n] ?? null; // Material.003: the tailgate lettering, on top of the tailgate
    },
  },
  // Suzuki Carry Van (DD51V/DE51V, 1991-99; a game-mod model on Sketchfab: 158 k
  // triangles, metres but ~5 % oversize, nose +z, full cabin and chassis, Watanabe rims).
  // Its rear side windows are panelled over (the blind van): that glass becomes paint.
  carryvan: {
    src: 'assets/source/suzuki_carry_blind_van.glb', out: 'assets/models/suzuki-carry-van/carryvan_lp.glb',
    scale: 0.955, // to the van's 1.395 m width (3.30 m long)
    lockBorder: ['paint', 'glass', 'head', 'tail'], outerOnly: ['paint', 'trim', 'metal'], weld: 0.002,
    errorCap: { default: 0.015 }, wheelBudget: { tyre: 160, rim: 420, trim: 40 }, wheelBacking: true, clearWheels: true, budget: { paint: 1600, trim: 1100, caliper: 120 },
    block(m) {
      return {
        'MAINBODY.007': 'paint', 'Black.007': 'trim', 'black.009': 'trim', 'CHASSIS.007': 'trim',
        'Chrome.005': 'metal', 'mirrors.009': 'metal', 'mirror.007': 'metal', 'window.007': 'glass',
        'focos_front.007': 'head', 'signal.005': 'amber', 'rearlight.007': 'tail', 'FM3_CALIPERRS.003': 'caliper',
        'Tyre.007': 'tyre', 'EXT_rim.007': 'rim', 'WatanabeMaterial__1953.007': 'rim',
      }[m.getName()] ?? null; // the cabin (dash, seats, wheel), suspension, brake discs, a one-sided red marker
    },
    // (and the SUZUKI lettering on the nose, which mirrored would read backwards: it sits on the paint)
    retag: (b, [x, y, z]) => (b === 'glass' && Math.abs(x) > 0.55 && z < 0.3 ? 'paint' : b === 'trim' && z > 1.35 && y > 0.66 && y < 0.82 && Math.abs(x) < 0.3 ? null : b),
  },
  // Ford Mustang '67 fastback (Sketchfab, Blender export, cm, nose +z, 60 k triangles).
  // Each axle's wheels are one node (Tyre_low, WheelRim, ...); the livery panels (Door,
  // Vent, Sideskirt: blue) are materials of their own: all paint.
  mustang67: {
    lockBorder: ['paint', 'glass', 'head', 'tail'], outerOnly: ['paint', 'trim', 'metal'], weld: 0.002, // (as the GT-R)
    src: 'assets/source/67_mustang.glb', out: 'assets/models/ford-mustang-67/mustang67_lp.glb',
    scale: 0.0096, // to the fastback's 4.62 m (tyres then 0.65 m across, as its F70-14s)
    wheelBudget: { tyre: 200, rim: 900, trim: 80 }, wheelBacking: true, clearWheels: true, budget: { trim: 2000, caliper: 200, tail: 300, metal: 1000, head: 360 },
    brakes: /^BrakeDisc|^BrakeCaliber/,
    block(m, node) {
      const n = m.getName();
      if (/^Headlight_Inner|^Headlight_back\.00[45]/.test(node) && /GlassYellow|GlassBlue/.test(n)) return null; // (behind the lamp glass)
      if (/^AxleRear/.test(node)) return null;
      if (/^HeadlightSmall(_back)?\.005/.test(node) && n === 'GlassHeadlight') return 'amber'; // the parking / turn lamps
      return {
        Body: 'paint', Bonnet: 'paint', BumperFront: 'paint', BumperRear: 'paint', Tailgate: 'paint', Door: 'paint', Sideskirt: 'paint', Vent: 'paint',
        Floor: 'trim', Mesh: 'trim', BlackPolished: 'trim', Rubber: 'trim', 'Material.005': 'trim', BrakeDisc: 'trim', BrakeDiscInner: 'trim',
        Chrome: 'metal', ChromeFlat: 'metal', Mirror: 'metal', NumberPlate: 'metal', Material: 'metal',
        Glass: 'glass', GlassHeadlight: 'head', Emissive01: 'head',
        Glass_TailLight: 'tail', EmissiveRed: 'tail', TailLightInside: 'tail', TailLightInsideDark: 'tail', 'Material.001': 'tail', 'Material.002': 'tail',
        Tread: 'tyre', SideWall: 'tyre', Wheel: 'rim', BrakeCaliber: 'caliper',
      }[n] ?? null; // the cabin (Interior), the rear axle
    },
    retag: (b, [, , z]) => (b === 'head' && z < 0 ? 'tail' : b), // (the white reflectors in the back bumper)
  },
  // Ford Mustang Hoonicorn V2 (Ken Block's 1965 AWD twin-turbo; Sketchfab tribute, rigged
  // but unskinned, nose +z, units ~2.7 to the metre). Its livery is a dozen decal
  // materials over the paint (all paint here); the twin turbos and intake that stand
  // through the bonnet are kept (metal, trim), the cabin and its roll cage are not.
  hoonicorn: {
    lockBorder: ['paint', 'glass', 'head', 'tail'], outerOnly: ['paint', 'trim', 'metal'], weld: 0.002, // (as the GT-R)
    errorCap: { default: 0.004 }, // (the decals' edges stall the pinned skin)
    src: 'assets/source/hoonicorn_fixed.glb', out: 'assets/models/ford-mustang-hoonicorn/hoonicorn_lp.glb',
    scale: 0.3663, // to its 107.1 in wheelbase (tyres then 0.67 m across)
    wheelBudget: { tyre: 200, rim: 900, trim: 80 }, wheelBacking: true, clearWheels: true, budget: { paint: 2000, glass: 240, trim: 2400, caliper: 200, tail: 300, metal: 900 },
    block(m, node) {
      const n = m.getName();
      if (/^Object_(76|78|80|82|84|86|88|92|94|96|98|100|102|104|108|110|112|114|116|118|120|124|126|128|130|132|134|136)$/.test(node)) // the wheels
        return /^Tire/.test(n) && n !== 'Tire_Bolts' ? 'tyre' : n === 'Caliper' || n === 'Tail_Lights' ? 'caliper' : 'rim';
      if (node === 'Object_68') return null; // the headliner (it pokes through the roof)
      if (/^Sticker_|^Body_Paint$/.test(n)) return 'paint'; // (the livery decals fill cut-outs in the paint)
      return {
        Carbon_Fiber_1: 'trim', Carbon_Fiber_2: 'trim', Carbon_Fiber_3: 'trim', Glossy_Black: 'trim', Under_Shell: 'trim', Chassis: 'trim',
        Metal: 'metal', Back_Logo: 'metal',
        Glass: 'glass', Window_Sticker: 'glass', Lights: 'head', Light_2: 'head', Tail_Lights: 'tail',
      }[n] ?? null; // the seats, dash, suspension, the rivet decals (Leather, Black_Plastic, Inner_Rim, Bolts)
    },
    // (the aerial on the roof: a spike once simplified)
    retag(b, [x, y, z]) {
      if (b === 'head' && z < 1.5) return null; // (Light_2 is also the little studs round the rear window)
      if (b === 'trim' && y > 1.3) return null;
      if (b === 'glass' && (z > 1.5 || z < -2)) return null; // the lamp covers (they'd hide the lamps)
      // the tail lamps sit in cups of the rear panel: once simplified, the cups close over them
      if (b === 'trim' && z < -2.2 && Math.abs(x) > 0.55 && Math.abs(x) < 0.71 && y > 0.53 && y < 0.66) return null;
      // the roll cage and whatever else is in the cabin
      if ((b === 'metal' || b === 'trim') && Math.abs(x) < 0.68 && y > 0.3 && y < 1.2 && z > -1.6 && z < 0.7) return null;
      return b;
    },
  },
  // Audi R8 (first generation, Type 42, 4.2 FSI V8, 2008; Sketchfab, OBJ-derived, 33 k
  // triangles, ~5.5x oversize, nose +z). Materials are bare 'MeshpartNMtl' names, told apart
  // by looking at each: 2 the paint, 25 the black grilles, 30 the underbody and dark bits,
  // 8 the glass, 64 the lamp housings front and back, 20 and 26 the headlamp lenses,
  // 36 the side blades (35 a duplicate under them), 55 the door frames and jambs (the
  // window surrounds: kept), 63/7 the cabin and door cards.
  r8: {
    lockBorder: ['paint', 'glass', 'head', 'trim'], errorCap: 0.004, // (pinned edges: the window surrounds and arches stay closed)
    src: 'assets/source/audi_r8.glb', out: 'assets/models/audi-r8/r8_lp.glb',
    tyreDiameter: 0.64, // 235/35 R19 front (0.647 m), 295/30 R19 rear: a touch under, as the model runs long
    wheelBudget: { tyre: 200, rim: 700, trim: 80 }, wheelBacking: true, budget: { trim: 2000, tail: 300 },
    block(m) {
      return {
        Meshpart2Mtl: 'paint', Meshpart25Mtl: 'trim', Meshpart30Mtl: 'trim', Meshpart55Mtl: 'trim', Meshpart63Mtl: 'cab', Meshpart42Mtl: 'trim',
        Meshpart8Mtl: 'glass', Meshpart36Mtl: 'metal', Meshpart52Mtl: 'metal', Meshpart5Mtl: 'metal', Meshpart3Mtl: 'metal',
        Meshpart65Mtl: 'metal', Meshpart60Mtl: 'metal',
        Meshpart64Mtl: 'head', Meshpart20Mtl: 'head', Meshpart26Mtl: 'head',
        Meshpart24Mtl: 'tail', Meshpart49Mtl: 'tail', Meshpart1Mtl: 'amber', Meshpart6Mtl: 'amber',
        Tire1Mtl: 'tyre', Rim1Mtl: 'rim',
      }[m.getName()] ?? null; // the door cards (7), dials, the lamp covers (16), the blade's twin (35)
    },
    // The cabin (63) only where it closes the pillars, by the side windows.
    // The lamp housings run front to back: the back ones are tail lamps. The tail lamps'
    // clear covers are in the glass: tail too. The amber material is also the nose badge.
    retag: (b, [x, y, z]) => (b === 'cab' ? (Math.abs(x) > 0.6 ? 'trim' : null) : b === 'head' && z < 0 ? 'tail' : b === 'glass' && z < -1.7 && y < 0.88 ? 'tail' : b === 'amber' && z > 2 ? 'metal' : b),
  },
  // Chevrolet Corvette C7 Stingray (Sketchfab, FBX inside, 1 M triangles, half-centimetre
  // units, nose +z): materials named for what they are. Each wheel node holds the rim, lug
  // nuts, centre badge, tyre and disc; the calipers are nodes of their own.
  c7: {
    // (as the GT-R, with its trim pinned too: unpinned, the floor pan shrinks off the arches)
    lockBorder: ['paint', 'glass', 'head', 'tail', 'trim'], outerOnly: ['paint', 'trim', 'metal'], weld: 0.002,
    errorCap: 0.004,
    src: 'assets/source/chevrolet_corvette_c7.glb', out: 'assets/models/corvette-c7/c7_lp.glb',
    // To the C7's 4.49 m long, 1.24 m high. (Its wheels are modelled a size big: the tyres come
    // out 0.72 m across where the Z51's 245/35 R19 and 285/30 R20 are 0.65 and 0.68 m.)
    scale: 0.00503,
    // (its skin and trim are big, many-holed sheets: they need the bigger budgets to
    // collapse cleanly instead of falling back to the crumpling clustering)
    wheelBudget: { tyre: 160, rim: 900, trim: 80 }, wheelBacking: true, clearWheels: true, budget: { trim: 3300, caliper: 240, tail: 400, glass: 400 },
    brakes: /Brake (Disc|Caliper)/,
    block(m, node) {
      const n = m.getName();
      if (/^Rim [FR][LR]_/.test(node)) return 'rim'; // (rim, lug nuts, centre badge)
      return {
        Car_Paint: 'paint', Car_Paint_2: 'trim', // (the targa roof panel: black)
        Glossy_Plastic: 'trim', Plastic: 'trim', Rubber: 'trim', WindowBorder: 'trim', Exhaust_Housing: 'trim', LicensePlate_Frame: 'trim',
        // the floor pan with its arch liners, and the vent grilles: their insides are the point
        // (outerOnly would drop them), so they're trim only after that ('under', see retag)
        Undercarriage: 'under', Mesh: 'under',
        Chrome: 'metal', Side_Mirrors: 'metal', Exhaust: 'metal', License_Plate: 'metal', CorvetteWingEmblem: 'metal', // (badges fill cut-outs: kept)
        Windows: 'glass',
        Reflectors: 'refl', Headlight_Cover: 'head', // (its smoked cover is the lamp's face: the lamp)
        Tail_Lights_Red_Cover: 'tail', Tail_Lights_Red_Cover_2: 'tail', Spoiler_Light_Cover: 'tail',
        Blinker_Glass_Cover: 'amber', Side_Reflectors_Cover: 'amber',
        TireMaterial: 'tyre', Brake_Caliper: 'caliper',
      }[n] ?? null; // the cabin, wipers, brake discs (behind the spokes' backing), the shadow plane, the lamp
      // internals under the headlamp cover, the reverse-lamp covers (they'd hide the tail lamps)
    },
    // The lamp reflectors run front to back: the back ones are the tail lamps; the front ones
    // (35 k triangles of chrome cups) go, under the headlamp cover.
    // The side markers: amber in front, red behind.
    retag: (b, [, , z]) => (b === 'under' ? 'trim' : b === 'refl' ? (z < 0 ? 'tail' : null) : (b === 'head' || b === 'amber') && z < 0 ? 'tail' : b),
  },
  // Koenigsegg Jesko Attack (Sketchfab, FBX inside: metres under a 0.01 node, nose +z).
  // Parts are SK_/SM_ nodes (doors, hood, fenders, ...), each split into one mesh per
  // material. The paint is MI_1361040001_002 (orange); Exhaust1 is a palette atlas used
  // for every black/grey part; the wheels (carbon rims) are the Ani_Wheel_FL133,
  // Ani_Disc_Scale_FR9, Rim_101 (rear left) and Ani_Wheel_BR152 nodes.
  jesko: {
    lockBorder: ['paint', 'glass', 'head', 'tail'], outerOnly: ['paint', 'trim', 'metal'], weld: 0.002,
    src: 'assets/source/2023_koenigsegg_jesko_attack.glb', out: 'assets/models/koenigsegg-jesko/jesko_lp.glb',
    tyreDiameter: 0.728, // 325/30 R21 (rear; fronts 265/35 R20)
    wheelBudget: { tyre: 200, rim: 700, trim: 80 }, wheelBacking: true, clearWheels: true, budget: { trim: 5000, caliper: 240, tail: 400, head: 600 },
    brakes: /Caliper|Brake_101/,
    keepFacing: /SideSkirts_101_MI_Exhaust_019|Dashboard_0(04|18)_|Spoiler_101/,
    block(m, node, parent) {
      const n = m.getName().replace(/^Attack/, ''), p = parent.replace(/^Attack:/, '');
      if (/^(Ani_Wheel_FL|Ani_Disc_Scale_FR|SK_Rim_101|Ani_Wheel_BR)/.test(p)) // the wheels
        return n === 'MI_ChangeA_Tyre1' ? 'tyre' : n === 'MI_Change_Brake1' ? 'trim' : 'rim'; // (carbon rim, its centre; the disc dark)
      if (n === 'MI_Change_Brake1') return 'caliper';
      if (n === 'MI_Engine_Plastic_A1') return 'trim'; // (the engine's covers: seen through the vents behind the doors and over the rear wheels)
      if (/Cabin|Stitch|Dashboard1|Engine1|Engine_A1|Tinfoil|Engine_Grid_[AB]/.test(n)) return null; // inside
      if (n === 'MI_Light1') return /Light_F/.test(p) ? 'head' : /SideMirror/.test(p) ? 'amber' : 'tail';
      return {
        MI_1361040001_002: 'paint', MI_Paint1: 'paint', MI_Carbon_A1: 'trim', MI_Exhaust1: 'trim', MI_Engine_Grid_C1: 'trim', gruid_alt: 'trim',
        MI_Glass1: 'glass', MI_Mirror1: 'metal', MI_Logo1: 'metal', // (badges fill cut-outs: kept)
      }[n] ?? null; // the lamp covers (Glass_Light1: they'd hide the lamps)
    },
  },
  // Ferrari 488 GT3 (Sketchfab, metres). The car sits turned 37° about y in its scene, its
  // parts under mirroring nodes: ferrari_488_gt3_fixed.glb is it turned straight (nose +z) by
  // its axles, the mirrored parts rewound, textures dropped (tools/fixturn.mjs, −37.21°).
  // Parts are bare Object_N nodes: told apart by material (mat_220 the livery = paint,
  // mat_219/218 carbon) and, for the brakes, by node.
  f488gt3: {
    lockBorder: ['paint', 'glass', 'head', 'tail'], outerOnly: ['paint', 'trim', 'metal'], weld: 0.002, errorCap: 0.003,
    src: 'assets/source/ferrari_488_gt3_fixed.glb', out: 'assets/models/ferrari-488-gt3/f488gt3_lp.glb',
    tyreDiameter: 0.71, // 310/710 R18 slicks (rear; fronts 300/680 R18)
    wheelBudget: { tyre: 200, rim: 900, trim: 80 }, wheelBacking: true, clearWheels: true, budget: { paint: 3200, trim: 3000, caliper: 240, tail: 400, head: 400 },
    // The lamps are chrome housings (mat_217) under clear covers (Window): both lit, front and back.
    lamps: { headZ: 1.55, headMaxY: 0.78, headMinX: 0.05, tailZ: -2.0, tailMinY: 0.6, from: ['glass', 'metal'] },
    // (the two roof aerials: thin sticks, and they'd make the car 30 cm taller)
    retag: (b, [x, y]) => (b === 'trim' && y > 1.2 && Math.abs(x) < 0.06 ? null : b),
    brakes: /^Object_(161|164|167|170|173|176|179|182)$/,
    block(m, node) {
      const n = m.getName();
      if (n === 'mat_232') return /^Object_(167|170|173|176)$/.test(node) ? 'caliper' : 'trim'; // (the discs: dark)
      return {
        mat_220: 'paint', // the livery (one colour here); its decals and numbers (mat_37, mat_73) are sheets laid over it: left out
        mat_219: 'trim', mat_218: 'trim', mat_236: 'trim', mat_263: 'trim', mat_217: 'metal',
        Window: 'glass', AR3DMat_PBR_Light_Cool_White: 'head', mat_262: 'metal', mat_50: 'tail',
        mat_235: 'tyre', mat_75: 'rim', mat_228: 'metal',
      }[n] ?? null; // the cabin, the invisible (alpha 0) wheel covers
    },
  },
  // Mercedes-AMG GT3 Evo (Sketchfab, a racing livery, metres, nose toward +x): the _fixed
  // copy is it turned to nose +z, textures dropped (tools/fixturn.mjs, −90°). Parts are bare
  // Object_N nodes, told apart by material (MI_Mercedes_AMG_GT3_Evo_*).
  amggt3: {
    lockBorder: ['paint', 'glass', 'head', 'tail'], outerOnly: ['paint', 'trim', 'metal'], weld: 0.002, errorCap: { default: 0.003, head: 0.02 },
    src: 'assets/source/mercedes-amg_gt3_red_bull_racing_fixed.glb', out: 'assets/models/mercedes-amg-gt3/amggt3_lp.glb',
    tyreDiameter: 0.71, // 31/71-18 slicks (rear; fronts 30/68-18)
    wheelBudget: { tyre: 200, rim: 900, trim: 80 }, wheelBacking: true, clearWheels: true, budget: { paint: 2600, trim: 3000, caliper: 240, tail: 400, head: 300 },
    brakes: /^Object_(62|66|70)$/,
    block(m) {
      const n = m.getName().replace('MI_Mercedes_AMG_GT3_Evo_', '').replace('MI_Carbon_Fiber_Tile_Tow_Normalmap_', 'Carbon_');
      return {
        Livery: 'paint', // the race livery: one colour here
        Exterior_Details: 'trim', Carbon_Exterior_Details: 'trim', Grille_Logo: 'trim', WorldGridMaterial: 'trim',
        windows_Glass_Inst: 'glass', Lights: 'head', Brake_Disc_Inst: 'trim', Caliper_Inst: 'caliper',
        Tyre_Inst: 'tyre', Rim_Inst: 'rim',
      }[n] ?? null; // the cabin, engine, suspension, the lamp covers, the window stickers, screws
    },
    // the lamp units are one material: the back ones are tail lamps
    retag: (b, [, , z]) => (b === 'head' && z < 0 ? 'tail' : b),
  },
  // Toyota GR86 (ZN8, EU; Sketchfab, FBX inside, 1/100 units, nose +z). Parts are named
  // by their parent node (T:SM_Bumper_F_101_..., T:SK_Door_FL_..., polySurfaceN for the
  // wheels). The black plastics share a swatch texture (Pastic_Ext, Black_Color_CP); the
  // lamps are Light_Map under clear covers (dropped: they'd hide the lamps). Each wheel:
  // a tire node, a rim of many polySurface nodes ('material'), the disc and caliper ('disk').
  gr86: {
    lockBorder: ['paint', 'glass', 'head', 'tail'], outerOnly: ['paint', 'trim', 'metal'], weld: 0.002, // (as the GT-R)
    src: 'assets/source/2022_toyota_gr86_-_eu.glb', out: 'assets/models/toyota-gr86/gr86_lp.glb',
    tyreDiameter: 0.629, // 215/40 R18
    wheelBudget: { tyre: 200, rim: 900, trim: 80 }, wheelBacking: true, clearWheels: true, budget: { trim: 2400, caliper: 240, tail: 400, head: 300 },
    // The hood, boot lid and doors are double-skinned; their inner panels are unwrapped into
    // a sliver along the bottom of the paint's UV map: dropped, or they poke through the skin.
    uvBlock: (b, parent, u, v) => (b === 'paint' && /^T:SK_(Hood|Trunk|Door)/.test(parent) && v < 0.035 ? null : b),
    block(m, node, parent) {
      const n = m.getName(), part = parent.replace(/^T:/, '').replace(/_10\d_.*$/, '');
      if (n === 'disk') return /^polySurface6(11|13|20|23|26|34|37|38|40|42|46|47|48|50|53|54)$/.test(parent) ? null : 'caliper'; // (the discs: dark backing behind the spokes instead)
      if (part === 'SK_Exhaust') return 'metal';
      if (n === 'Light_Map') return part === 'SM_Light_F' ? 'head' : part === 'SM_Bumper_F' ? 'amber' : part === 'SK_Trunk' ? 'metal' : 'tail'; // (bumper corners: side markers; trunk: the plate lamp)
      if (n === 'glass') return part === 'SM_Bumper_F' ? 'amber' : /^S[MK]_(Body|Door)/.test(part) ? 'glass' : null; // (the lamp covers)
      if (n === 'mirror') return part.startsWith('SM_SideMirror') ? 'metal' : null; // (not the one inside)
      return {
        CAR_Paint: 'paint', Pastic_Ext: 'trim', Black_Color_CP: 'trim', red_glass: 'tail', logos: 'metal',
        tyre: 'tyre', material: 'rim',
      }[n] ?? null; // the cabin (Cabin_1_Met, lether, Dashboard, grile), the engine bay, the plate lamp's cover
    },
  },
  // Toyota GR86 with a GT-spec wide-body kit (Sketchfab, a game rip: FBX inside, 1/100
  // units, nose +z). Parts are GT86_1:<Part>_Geo_lodA_... nodes, named for what they are
  // (Kit1_Paint, Hood1b_Paint, Wing1b_Carbon1, ...); the carbon hood, roof and wing go to
  // trim. The lamps are one mesh (Kit1_Light) and their clear covers (Light_Glasss), told
  // apart by where they sit (the covers give the lamps their outer shape; the insides alone
  // collapse inside out); the emissive twin is dropped. Each wheel hangs under its caliper
  // node: TireBlur the tyre, R_BBC_C1/C2 the mesh rim, the drilled disc dropped.
  gr86wb: {
    // (as the GT-R, but the lamps outward faces only too, and pinned edges may move 4 mm
    // where they stall; the tail lamps unpinned, or they fold)
    lockBorder: ['paint', 'glass', 'head'], outerOnly: ['paint', 'trim', 'metal', 'head', 'tail'], weld: 0.002, errorCap: 0.004,
    src: 'assets/source/2023_xeno_gtspec_wide_body_toyota_gr86_zn8.glb', out: 'assets/models/toyota-gr86-widebody/gr86wb_lp.glb',
    tyreDiameter: 0.65, // 275/35 R18
    wheelBudget: { tyre: 200, rim: 900, trim: 80 }, wheelBacking: true, clearWheels: true, budget: { trim: 2400, caliper: 240, tail: 400, head: 300, paint: 2200 },
    // The paint's hidden faces (panel backs, shut faces) are unwrapped into one corner of its UV map: dropped.
    uvBlock: (b, parent, u, v) => (b === 'paint' && /Kit1_Paint/.test(parent) && u > 0.8 && v > 0.95 ? null : b),
    block(m, node, parent) {
      const n = m.getName().replace('GT86_1Toyota_GR86TNR1_2023', ''), part = parent.replace(/^GT86_1:/, '').replace(/_Geo_lodA.*$/, '');
      if (/^emiss|^Interior|^Engine|^SeatBelt|^Textured|^Grille(Alpha|NoAlpha[59])|WindowInside/.test(part)) return null; // the cabin, the engine bay, the emissive twins
      if (/TireBlur/.test(n)) return 'tyre';
      if (/^R_BBC_C[12]$|^BBC_Badges$/.test(n)) return 'rim';
      if (/Calliper|^phong5$/.test(n)) return 'caliper';
      if (/BrakeDisc/.test(n)) return null; // (dark backing behind the spokes instead)
      return {
        PaintTNR_Material1: 'paint', Carbon1_Material1: 'trim', Coloured_Material1: 'trim', Base_Material_002: 'trim', glass_surr: 'trim',
        GrilleAlpha2B_Material1: 'trim', GrilleNoAlpha1B_Material1: 'trim', GrilleNoAlpha3B_Material1: 'trim', GrilleNoAlpha4B_Material1: 'trim', GrilleNoAlpha6A_Material1: 'trim',
        BadgeB_Material1: 'metal', Wing1b_Badge_Material1: 'metal', ManufacturerPlateB_Material1: 'metal', SpecularTintB_Material1: 'metal', // (badges fill cut-outs: kept; the tint: exhaust tips)
        Window_Material1: 'glass', LightB_Material1: 'head', Light_Glasss: 'head', red_glass: 'tail',
      }[n] ?? null;
    },
    // the lamp mesh runs front to back: the back ones are tail lamps, the bumper corners side markers
    retag: (b, [x, , z]) => (b !== 'head' ? b : z < 0 ? 'tail' : Math.abs(x) > 0.86 ? 'amber' : b),
  },
  // Porsche 911 Carrera (996), Sketchfab (FBX inside, 1/100 units, nose +z): four meshes. The
  // body's black parts, lamps, plates and badges are one textured mesh ('chassis', told apart
  // by where they sit on its texture); the wheels share the cabin's mesh and texture
  // ('Interior': tyres, rims, discs and calipers picked out by texture, kept only in the
  // wheels; of the cabin only the floor pan, seen from below). The clear lamp covers
  // (glass_light) are the lamps.
  p996: {
    lockBorder: ['paint', 'glass', 'head', 'tail'], outerOnly: ['paint', 'trim', 'metal'], weld: 0.002, // (as the GT-R)
    src: 'assets/source/2000_porsche_911_carrera_996.glb', out: 'assets/models/porsche-911-996/p996_lp.glb',
    scale: 100, // to the 996's 4.43 m (its tyres are modelled 0.62 m across, a touch under the real 205/50 R17's 0.64)
    wheelBudget: { tyre: 200, rim: 900, trim: 80 }, wheelBacking: true, clearWheels: true, budget: { trim: 2400, caliper: 240, tail: 400, head: 300 },
    block(m) {
      return { CarPaint: 'paint', chassis: 'trim', glass_light: 'head', windows: 'glass', D_Glass: 'glass', Interior: 'int' }[m.getName()] ?? null; // ('material': a lens inside the headlamps)
    },
    uvBlock(b, parent, u, v) {
      const inR = (u0, u1, v0, v1) => u >= u0 && u <= u1 && v >= v0 && v <= v1;
      if (b === 'int') { // the cabin's texture: the wheel parts
        if (inR(0, 0.41, 0.05, 0.14)) return 'tyre';
        if (inR(0.2, 0.32, 0.13, 0.25)) return null; // the brake discs (dark backing behind the spokes instead)
        if (inR(0.9, 0.99, 0.77, 0.88)) return 'caliper';
        if (inR(0.33, 0.62, 0.05, 0.27) || inR(0.68, 0.74, 0.3, 0.52) || inR(0.85, 0.91, 0.3, 0.58) || inR(0.56, 0.62, 0.37, 0.43)) return 'rim';
        return 'int';
      }
      if (b !== 'trim') return b;
      if (inR(0.62, 0.76, 0.095, 0.135) || inR(0.7, 0.83, 0, 0.055)) return 'amber'; // side markers
      if (inR(0.67, 1, 0.19, 0.42) || inR(0.74, 0.88, 0.08, 0.21) || inR(0.84, 0.99, 0.4, 0.54) || inR(0.94, 1, 0, 0.06)) return 'head'; // the headlamp insides
      if (inR(0, 0.26, 0, 0.11) || inR(0.46, 0.58, 0.37, 0.4)) return 'tail'; // tail lamps, third brake light
      if (inR(0.46, 0.58, 0.2, 0.25) || inR(0.46, 0.58, 0.45, 0.5) || inR(0.69, 0.77, 0.62, 0.73) || inR(0.47, 0.56, 0.31, 0.35)
        || inR(0.58, 0.62, 0.25, 0.28) || inR(0.38, 0.65, 0, 0.035) || inR(0.03, 0.28, 0.54, 0.69)) return 'metal'; // plates, crest, script, exhausts, mirror glass
      return b;
    },
    retag(b, [x, y, z]) {
      const inWheel = Math.abs(x) > 0.55 && Math.hypot(y - 0.31, Math.abs(z) - 1.18) < 0.34;
      if (b === 'tyre' || b === 'rim' || b === 'caliper') return inWheel ? b : null;
      if (b === 'int') return y < 0.25 && !inWheel ? 'trim' : null; // the floor pan
      if (b === 'head' && z < 0) return 'tail';
      return b;
    },
  },
  // Honda NSX-R (NA2, 2002; a game rip, 52 k triangles, metres, nose +z, right-hand drive).
  // Parts named by node (LOD_A_<PART>_mm_<layer>); the BONNETCAM_HOOD is a copy of the HOOD.
  nsxr: {
    lockBorder: ['paint', 'glass', 'head', 'tail'], weld: 0.002,
    src: 'assets/source/2002_honda_nsx-r.glb', out: 'assets/models/honda-nsx-r/nsxr_lp.glb',
    tyreDiameter: 0.612, // 215/45 R16 front (the rears, 225/50 R17, come out a touch small)
    wheelBudget: { tyre: 200, rim: 900, trim: 80 }, wheelBacking: true, clearWheels: true, budget: { trim: 2400, caliper: 240, tail: 400, head: 300 },
    block(m, node, parent) {
      const p = parent.replace(/^LOD_A_/, '');
      if (p.startsWith('BONNETCAM_HOOD')) return null;
      const layer = p.match(/_mm_([a-z]+)/)?.[1];
      if (layer === 'ext') return p.startsWith('EXHAUST') ? 'metal' : 'paint';
      if (layer === 'misc') return p.startsWith('BRAKE_CALIPER') ? 'caliper' : p.startsWith('MIRROR_GLASS') ? 'metal' : 'trim';
      if (layer === 'windows') return p.startsWith('HEADLIGHT') ? 'head' : 'glass';
      if (layer === 'lights') return 'lights'; // sorted by where they sit (retag)
      if (p.startsWith('CHASSIS_mm_chassis')) return 'shell'; // an inner hull just under the paint: only its floor and arch liners kept
      return { tyre: 'tyre', wheel: 'rim', badges: 'metal', chassis: 'trim' }[layer] ?? null; // (the cabin, the brake discs)
    },
    retag(b, [x, y, z]) {
      if (b === 'shell') return y < 0.3 || Math.hypot(y - 0.31, Math.abs(z) - 1.28) < 0.42 ? 'trim' : null;
      if (b !== 'lights') return b;
      if (z > 1.3) return y < 0.65 && Math.abs(x) > 0.75 ? 'amber' : 'head';
      if (z < -1.85) return 'tail';
      return Math.abs(x) > 0.8 ? 'amber' : 'trim';
    },
  },
  // Ford Focus RS (Mk3, 2016; a game rip, 85 k triangles with its cabin, in cm under a
  // 1/100 node, nose +z, left-hand drive). Lamps by where they sit.
  focusrs: {
    lockBorder: ['paint', 'glass', 'head', 'tail'], weld: 0.002,
    src: 'assets/source/2016_ford_focus_rs.glb', out: 'assets/models/ford-focus-rs/focusrs_lp.glb',
    tyreDiameter: 0.647, // 235/35 R19
    wheelBudget: { tyre: 200, rim: 900, trim: 80 }, wheelBacking: true, clearWheels: true, brakes: /SM_Brake/, budget: { trim: 2400, caliper: 240, tail: 400, head: 300 },
    block(m, node, parent) {
      const n = m.getName().replace(/^FocusMAT_/, '');
      if (/SM_Interior|SteeringWheel/.test(parent)) return null; // the cabin
      if (n === 'Ford_FocusRS_2016_Base_004') return 'paint';
      if (n === 'Tire_Hub1') return 'rim';
      if (n === 'phong1') return 'tyre';
      if (n === 'Tire_Brake1') return 'caliper';
      if (n === 'Lights1') return /FrontKit/.test(parent) ? 'head' : /RearKit/.test(parent) ? 'tail' : 'amber'; // (the mirror repeaters)
      if (n === 'Light_glass') return 'lens'; // the clear covers, sorted by where they sit (retag)
      if (n === 'red_glass') return 'tail';
      if (n === 'glass_N') return 'metal'; // the reversing lamps
      if (n === 'Glass1') return 'glass';
      if (n === 'Details_EXT1') return 'metal';
      return { Details_MAT1: 'trim', Ford_FocusRS_2016_CarPaint2_002: 'trim', Alpha_02: 'trim', Details_Grid_05: 'trim', Details_Chassis_0000_002: 'trim' }[n] ?? null; // (the discs, Details_INT1)
    },
    retag(b, [x, y, z]) {
      if (y > 1.5) return null; // the whip aerial
      if (b !== 'lens') return b;
      return z > 1.6 ? 'head' : z < -1.75 ? 'tail' : null;
    },
    cabin: { x: 0.62, y: [0.45, 1.3], z: [-1.0, 0.9], roofY: 1.25 },
  },
  // Nissan Fairlady Z (S30, 1978; an OBJ conversion, 230 k triangles, every part merged,
  // materials unnamed, nose +z, with a cabin and roll cage). Blocks by material.
  s30: {
    lockBorder: ['paint', 'glass', 'head', 'tail'], weld: 0.002,
    src: 'assets/source/nissan_fairlady_z_s30240z_1978.glb', out: 'assets/models/nissan-fairlady-z-s30/s30_lp.glb',
    tyreDiameter: 0.629, // 195/70 R14
    wheelBudget: { tyre: 200, rim: 700, trim: 80 }, wheelBacking: true, clearWheels: true, brakes: /^$/, budget: { trim: 2000, metal: 900, caliper: 120, tail: 300, head: 300 },
    block(m) {
      return {
        'Material.001': 'paint', Material: 'glass', 'Material.009': 'head',
        'Material.011': 'tyre', 'Material.023': 'rim', 'Material.021': 'rim', 'Material.018': 'rim', 'Material.042': 'caliper',
        'Material.035': 'metal', 'Material.007': 'metal', 'Material.029': 'metal', 'Material.037': 'metal', 'plate_d-dds': 'metal',
        'Material.003': 'trim', 'Material.012': 'trim', 'Material.030': 'trim', 'Material.034': 'trim', 'Material.005': 'trim',
        'Material.006': 'lamp', 'Material.024': 'lamp', 'Material.002': 'amber',
      }[m.getName()] ?? null; // the cabin, roll cage, gauges, brake discs
    },
    retag(b, [x, y, z]) {
      if (b === 'lamp') return z < -1.6 ? 'tail' : z > 1.6 ? 'amber' : 'amber';
      if (b === 'metal' && z > 1.75 && y > 0.5 && y < 0.8 && Math.abs(x) > 0.45) return 'head'; // the headlamp buckets
      // The headlamp buckets' walls are paint: as paint they simplify flat across the lamp.
      // Their own block leaves a locked edge round the mouth (lamp at |x| 0.707, y 0.571, r 0.1).
      if (b === 'paint' && z > 1.7 && z < 2.1 && Math.hypot(Math.abs(x) - 0.707, y - 0.571) < 0.112) return 'metal';
      return b;
    },
  },
  // Alfa Romeo 4C (Type 960, 2018; a game rip, 78 k triangles, 1/100 units, nose +z). Parts
  // are told apart by material (exterior paint, carbon, chassis, lamps...) and node name
  // (the calipers share the misc material); the cabin (c_int:) and brake rotors go.
  alfa4c: {
    lockBorder: ['paint', 'glass', 'head'], outerOnly: ['paint', 'trim', 'metal', 'head', 'tail'], weld: 0.002, errorCap: 0.004,
    src: 'assets/source/2018_alfa_romeo_4c.glb', out: 'assets/models/alfa-romeo-4c/alfa4c_lp.glb',
    tyreDiameter: 0.63, // 205/45 R17 front, 235/40 R18 rear: one size here
    wheelBudget: { tyre: 200, rim: 900, trim: 80 }, wheelBacking: true, clearWheels: true, budget: { trim: 2200, caliper: 160, tail: 300, head: 300, paint: 2400 },
    block(m, node, parent) {
      const n = m.getName(), part = node + ' ' + parent;
      if (/c_int:/.test(part)) return null; // the cabin
      if (/BRAKE_CALIPER/.test(part)) return 'caliper';
      return {
        cVehicle_Exterior_mm_ext1: 'paint', cVehicle_Exterior_mm_badges1: 'paint', // (badges: decals on the paint, kept as paint so no holes)
        Carbon: 'trim', cVehicle_Exterior_mm_chassis1: 'trim', cVehicle_Exterior_mm_misc1: 'trim', glass_surr: 'trim', cVehicle_Exterior_mm_cab1: 'trim',
        cVehicle_Exterior_mm_windows1: 'glass',
        cVehicle_Exterior_mm_lights1: 'lamp', Light_glass: 'lamp', Emiss: 'tail',
        cVehicle_Exterior_mm_wheel1: 'rim', cVehicle_Exterior_mm_tyre1: 'tyre',
      }[n] ?? null; // (rotors: the dark wheel backing instead)
    },
    retag: (b, [, , z]) => (b !== 'lamp' ? b : z > 0 ? 'head' : 'tail'),
  },
  // Honda S2000 (AP1, 2001, on TNR 18" rims; a game rip, 217 k triangles, 1/100 units, nose
  // +z). Parts are h:<Part>_Geo_lodA nodes (as the wide-body GR86); the cabin, engine,
  // seat belts and the lamp covers' inside twins (WindowInside) go. Lamps by where they sit.
  s2000: {
    lockBorder: ['paint', 'glass', 'head'], outerOnly: ['paint', 'trim', 'metal', 'head', 'tail'], weld: 0.002, errorCap: 0.004,
    src: 'assets/source/2001_honda_s2000.glb', out: 'assets/models/honda-s2000/s2000_lp.glb',
    scale: 100,
    wheelBudget: { tyre: 200, rim: 900, trim: 80 }, wheelBacking: true, clearWheels: true, budget: { trim: 2400, caliper: 240, tail: 400, head: 300, paint: 2400 },
    block(m, node, parent) {
      const n = m.getName().replace('hHonda_S2000TNR0_2001', ''), part = parent.replace(/^h:/, '').replace(/_Geo_lodA.*$/, '');
      if (/^(Interior|Engine|SeatBelt|Kit0_WindowInside)/.test(part)) return null;
      if (/TireBlur/.test(n)) return 'tyre';
      if (/TNR_Rim/.test(n)) return 'rim';
      if (/Calliper/.test(n)) return 'caliper';
      if (/BrakeDisc/.test(n)) return null; // (dark backing behind the spokes instead)
      return {
        PaintTNR_Material1: 'paint', Coloured_Material1: 'trim', Base_Material1: 'trim', Carbon1_Material1: 'trim', glass_surr: 'trim',
        Grille7A_Material1: 'trim', Grille8A_Material1: 'trim', Grille9A_Material1: 'trim',
        BadgeA_Material1: 'metal', ManufacturerPlateA_Material1: 'metal', // (badges and plate fill cut-outs: kept)
        Window_Material1: 'glass', LightA_Material1: 'lights', orange_glass: 'amber', red_glass: 'tail',
      }[n] ?? null;
    },
    retag(b, [x, y, z]) {
      if (b === 'glass' && z > 1.4 && y < 0.8) return 'head'; // the headlamp covers
      if (b !== 'lights') return b;
      return z > 1.4 ? 'head' : z < -1.6 ? 'tail' : 'amber';
    },
  },
  // McLaren 765LT (2020; vecarz, 237 k triangles, units ~1.25 m, nose +z). Materials are
  // mostly ext_black_N, told apart by colouring each on its own: _39 the paint, _39.001 /
  // _39.002 the black trim, _0 the floor and arch liners, _23 / _43 / _44 the glass, _34 rims,
  // _33 tyres, _36 calipers, _32 the discs (dropped). ext_black is the cabin tub and inner
  // shell under the paint, black_p_2 the engine bay: dropped with the rest of the cabin.
  mcl765: {
    lockBorder: ['paint', 'glass', 'head'], outerOnly: ['paint', 'trim', 'metal', 'head', 'tail'], weld: 0.002, errorCap: 0.004,
    src: 'assets/source/mclaren_765lt.glb', out: 'assets/models/mclaren-765lt/mcl765_lp.glb',
    tyreDiameter: 0.7, // 305/30 R20 rear (0.691 m; fronts 245/35 R19): a touch over, as the model runs short
    wheelBudget: { tyre: 200, rim: 900, trim: 80 }, wheelBacking: true, clearWheels: true, budget: { trim: 2400, caliper: 240, tail: 400, head: 300, paint: 2400 },
    block(m) {
      return {
        ext_black_39: 'paint',
        'ext_black_39.001': 'trim', 'ext_black_39.002': 'trim', ext_black_0: 'trim', ext_black_37: 'trim', ext_black_5: 'trim', ext_black_30: 'trim', ext_black_1: 'trim',
        ext_black_38: 'trim', ext_black_45: 'trim', fengxi_black: 'trim', door_black: 'trim', rain_wap: 'trim', black_plastic: 'trim', black_hook: 'trim',
        black_luosi: 'trim', paiqi_inside: 'trim', rear_light_black_shell: 'trim',
        silver: 'metal', paiqi: 'metal', mirror: 'metal', logo: 'metal', ext_black_41: 'metal', // (exhaust tips, mirror glass, badge, plates)
        ext_black_23: 'glass', ext_black_43: 'glass', ext_black_44: 'glass',
        head_light_shell: 'head', glass_head_light_2: 'head', head_light_big_group: 'head', ext_black_8: 'head', head_light_small_group: 'amber',
        glass_rear_light_01: 'tail', glass_rear_light_002: 'tail', material: 'tail', ext_black_42: 'tail', ext_black_9: 'red',
        ext_black_34: 'rim', ext_black_33: 'tyre', ext_black_36: 'caliper',
      }[m.getName()] ?? null; // the cabin, the engine bay, the discs, the clear (alpha 0) lamp cover, _24 (bits spread round the arches: as rim they blew the wheel backing up)
    },
    retag: (b, [, , z]) => (b !== 'red' ? b : z < -1.6 ? 'tail' : null), // (the red lenses: the tail lamps; the rest sit in the cabin)
  },
  // Subaru BRZ (2019) in the Artisan Spirits ARS GT kit, on Apex VS-5RS rims (a game rip,
  // 236 k triangles, 1/100 units, nose +z): the GT86's twin, drawn for it. suba:<Part>_Geo_lodA
  // nodes as the S2000; the rims are JANTES (+ ECROUS lug nuts, VIS_CENTRAL centre screws).
  brz: {
    lockBorder: ['paint', 'glass', 'head'], outerOnly: ['paint', 'trim', 'metal', 'head', 'tail'], weld: 0.002, errorCap: 0.004,
    src: 'assets/source/2019_subaru_brz_artisan_spirits_ars_gt_body_kit.glb', out: 'assets/models/subaru-brz/brz_lp.glb',
    scale: 100, straighten: true, // its wheels are modelled with stance camber
    wheelBudget: { tyre: 200, rim: 900, trim: 80 }, wheelBacking: true, clearWheels: true, budget: { trim: 2400, caliper: 240, tail: 400, head: 300, paint: 2400 },
    block(m, node, parent) {
      const n = m.getName().replace(/^(suba|S)Subaru_BRZtSTNR[03]_2020/, ''), part = parent.replace(/^suba:/, '').replace(/_Geo_lodA.*$/, '');
      if (/^(Interior|Kit3_Engine|SeatBelt|Kit3_WindowInside)/.test(part)) return null;
      if (/TireBlur/.test(n)) return 'tyre';
      if (/^ApexVS5RS/.test(n)) return 'rim';
      if (/Calliper|^calipers_B$/.test(n)) return 'caliper';
      if (/BrakeDisc|^phong7$/.test(n)) return null; // (dark backing behind the spokes instead)
      return {
        PaintTNR_Material1: 'paint', Coloured_Material1: 'trim', Base_Material1: 'trim', Carbon1_Material1: 'trim', Carbon1_Material_006: 'trim', glass_surr: 'trim',
        Grille1D_Material1: 'trim', Grille5A_Material1: 'trim', Grille6A_Material1: 'trim', Grille7A_Material1: 'trim', Grille8A_Material1: 'trim', Grille9A_Material1: 'trim',
        BadgeD_Material1: 'metal', Wing3b_Badge_Material1: 'metal', ManufacturerPlateD_Material1: 'metal',
        Window_Material1: 'glass', LightD_Material1: 'lights', red_glass: 'tail',
      }[n] ?? null;
    },
    retag(b, [x, y, z]) {
      if (b === 'glass' && z > 1.4 && y < 0.8) return 'head'; // the headlamp covers
      if (b !== 'lights') return b;
      return z > 1.4 ? 'head' : z < -1.6 ? 'tail' : 'amber';
    },
  },
  // Six by Ddiaz Design (Sketchfab, CC BY-NC-SA 4.0; game rips laid out as the S2000, 1/100 units, nose +z). Each wheel is one
  // material: tyre, rim and disc told apart on its texture (wheelSplit; the disc dropped: dark backing instead).
  // Mazda RX-7 (FD, 1993) in VeilSide's Combat C-II kit, the red car of the first Fast & Furious film (174 k triangles).
  rx7vs: {
    lockBorder: ['paint', 'glass', 'head'], seen: true, weld: 0.002, errorCap: { default: 0.004, paint: 0.008, trim: 0.006 },
    livery: { cell: 0.07, block: (r, g, b) => (g > 90 && b > 90 ? 'metal' : 'paint') }, // the silver splashes
    src: 'assets/source/1993_veilside_c-ii_mazda_rx-7_fast__furious.glb', out: 'assets/models/mazda-rx7-veilside/rx7vs_lp.glb',
    scale: 100,
    wheelBudget: { tyre: 200, rim: 700, trim: 80 }, wheelBacking: true, clearWheels: true, budget: { trim: 1800, caliper: 180, tail: 300, head: 240, paint: 2400 },
    block(m) {
      const n = m.getName().replace(/^F1Mazda_RX7F1_1993_?|_Material1$/g, '');
      if (/Wheel1A/.test(n)) return 'rim';
      return {
        Paint: 'paint', Base: 'trim', Coloured: 'trim', TexturedA: 'trim', Carbon1: 'trim', phong2: 'trim', Grille1A: 'trim', Grille2A: 'trim', Grille3A: 'trim', Grille4A: 'trim',
        ManufacturerPlateA: 'metal', Window: 'glass', LightA: 'lights', light_glass: 'lens', red_glass: 'tail', orange_glass: 'amber', CalliperGloss: 'caliper',
      }[n] ?? null;
    },
    wheelSplit: (u, v, r) => (u > 0.26 && u < 0.65 && v > 0.35 && r < 0.55 ? null : u > 0.915 && v < 0.35 && r < 0.8 ? 'rim' : r > 0.62 ? 'tyre' : 'rim'),
    retag(b, [x, y, z]) {
      if (b === 'lights' || b === 'lens') return z > 1 ? (b === 'lens' || y > 0.5 ? 'head' : 'amber') : z < -1.6 ? 'tail' : null;
      return b;
    },
  },
  // Bugatti Atlantic (the 2015 concept that was never shown; 273 k triangles, luggage and all).
  atlantic: {
    lockBorder: ['paint', 'glass', 'head'], seen: true, ease: { paint: [4600, 0.0008] }, weld: 0.002, errorCap: 0.004,
    src: 'assets/source/2015_bugatti_atlantic_-_concept_car.glb', out: 'assets/models/bugatti-atlantic/atlantic_lp.glb',
    scale: 100,
    wheelBudget: { tyre: 200, rim: 700, trim: 80 }, wheelBacking: true, clearWheels: true, budget: { trim: 2000, caliper: 240, tail: 300, head: 300, paint: 3000, metal: 700 },
    block(m) {
      const n = m.getName().replace(/^Bugatti_AtlanticConcept_2015_?|_Material$/g, '');
      if (/Wheel1A/.test(n)) return 'rim';
      return {
        Paint: 'paint', Base: 'trim', Coloured: 'trim', TexturedA: 'trim', Carbon1M: 'trim', Grille1A: 'trim', Grille2A: 'trim', Grille3A: 'trim', Grille4A: 'trim', Grille5A: 'trim',
        phong2: 'metal', BadgeA: 'metal', ManufacturerPlateA: 'metal', Window: 'glass', LightA: 'lights', RED_GLASS: 'tail', CallipersCalliperA_Zone: 'caliper',
      }[n] ?? null;
    },
    wheelSplit: (u, v, r) => (u > 0.26 && u < 0.65 && v > 0.35 && r < 0.65 ? null : u > 0.955 && v < 0.35 && r < 0.85 ? 'rim' : r > 0.68 ? 'tyre' : 'rim'),
    retag: (b, [, y, z]) => (b === 'glass' && z > 1.3 && y < 0.8 ? null : b !== 'lights' ? b : z > 1 ? 'head' : z < -1.6 ? 'tail' : null), // (the lamps' covers off)
  },
  // Dodge Challenger SRT Hellcat (2015) in Liberty Walk's LB-WORKS arches and wing (140 k triangles).
  hellcat: {
    lockBorder: ['paint', 'glass', 'head'], seen: true, ease: { paint: [4000, 0.0025] }, weld: 0.002, errorCap: { default: 0.004, paint: 0.008, trim: 0.006 },
    src: 'assets/source/2015_dodge_challenger_srt_hellcat_lbworks.glb', out: 'assets/models/dodge-challenger-hellcat/hellcat_lp.glb',
    scale: 100,
    wheelBudget: { tyre: 200, rim: 700, trim: 80 }, wheelBacking: true, clearWheels: true, budget: { trim: 2000, caliper: 180, tail: 300, head: 300, paint: 3000 },
    block(m) {
      const n = m.getName().replace(/^(Hellcat)?Dodge_(LB)?ChallengerSRTHellcat_2015_?|_Material1$/g, '');
      if (/3DWheel/.test(n)) return 'rim';
      return {
        Paint: 'paint', Base: 'trim', Coloured: 'trim', Carbon2: 'trim', Grille1A: 'trim', Grille2A: 'trim', Grille3A: 'trim', Grille4A: 'trim',
        ManufacturerPlate_Geo_lodA: 'metal', Window: 'glass', LightA: 'lights', Glass_Light: 'lens', red_glass: 'tail', orange_glass: 'amber', CalliperGloss: 'caliper', Caliper_Color: 'caliper',
      }[n] ?? null;
    },
    wheelSplit: (u, v, r) => (r < 0.6 && v > 0.35 && u > 0.26 && u < 0.65 ? null : r > 0.72 ? 'tyre' : 'rim'),
    retag(b, [x, y, z]) {
      if (b === 'lights' || b === 'lens') return z > 1.5 ? 'head' : z < -1.8 ? 'tail' : null;
      return b;
    },
  },
  // W Motors Lykan HyperSport (2015; 130 k triangles).
  lykan: {
    lockBorder: ['paint', 'glass', 'head'], seen: true, weld: 0.002, errorCap: { default: 0.004, paint: 0.008, trim: 0.006 },
    src: 'assets/source/2015_w_motors_lykan_hypersport.glb', out: 'assets/models/w-motors-lykan/lykan_lp.glb',
    scale: 100,
    wheelBudget: { tyre: 200, rim: 700, trim: 80 }, wheelBacking: true, clearWheels: true, budget: { trim: 2300, caliper: 180, tail: 300, head: 300, paint: 2200 },
    block(m) {
      const n = m.getName().replace(/^WWMotors_LykanHyperSportRewardRecycled_2015_?|_Material1$/g, '');
      if (/Wheel1A/.test(n)) return 'rim';
      if (/^CalliperGloss/.test(n)) return 'caliper';
      if (/^ManufacturerP/.test(n)) return 'metal';
      return { Paint: 'paint', Base: 'trim', Coloured: 'trim', Carbon1: 'trim', Grille1A: 'trim', Grille2A: 'trim', Window: 'glass', LightA: 'lights', Red_glass: 'tail' }[n] ?? null;
    },
    wheelSplit: (u, v, r) => (u > 0.26 && u < 0.65 && v > 0.35 && r < 0.65 ? null : u > 0.8 && u < 0.905 && v < 0.2 && r < 0.86 ? 'rim' : r > 0.76 ? 'tyre' : 'rim'),
    retag: (b, [, y, z]) => (b === 'glass' && z > 1.3 && y < 0.85 ? null : b !== 'lights' ? b : z > 1 ? 'head' : z < -1.4 ? 'tail' : null), // (the lamps' covers off)
  },
  // Porsche 911 (964, 1991) with RWB's riveted wide arches and wing (240 k triangles).
  rwb964: {
    lockBorder: ['paint', 'glass', 'head'], seen: true, ease: { paint: [5600, 0.0012] }, weld: 0.002, errorCap: 0.004,
    src: 'assets/source/1991_rwb_porsche_911_964.glb', out: 'assets/models/porsche-911-rwb/rwb964_lp.glb',
    scale: 100,
    wheelBudget: { tyre: 200, rim: 700, trim: 80 }, wheelBacking: true, clearWheels: true, budget: { trim: 2000, caliper: 180, tail: 300, head: 300, paint: 7000 },
    block(m, node) {
      const n = m.getName().replace(/^RWBPorsche_RWB964RewardRecycled_1991_?|_Material1$/g, '');
      if (/Wheel2A/.test(n)) return 'rim';
      if (/^CallipersCalliperA|^phong2/.test(n)) return 'caliper';
      if (/SeatBelt/.test(node)) return null;
      return {
        Paint: 'paint', Base: 'trim', Coloured: 'trim', GrilleAlpha1A: 'trim', GrilleAlpha2A: 'trim', GrilleNoAlpha4A: 'trim', GrilleNoAlpha5A: 'trim', GrilleNoAlpha6A: 'trim',
        GrilleNoAlpha7A: 'trim', GrilleNoAlpha8A: 'trim', GrilleNoAlpha9A: 'trim', ManufacturerPlateA: 'metal', Window: 'glass', LightA: 'lights', red_glass: 'tail',
      }[n] ?? null;
    },
    wheelSplit: (u, v, r) => (u > 0.26 && u < 0.66 && v > 0.35 && r < 0.55 ? null : (u > 0.86 && v < 0.35 && r < 0.81) || r < 0.6 ? 'rim' : r > 0.7 ? 'tyre' : 'rim'),
    retag(b, [x, y, z]) {
      if (b === 'glass' && z > 1.2 && y < 0.85) return Math.abs(x) < 0.75 && y > 0.5 ? 'head' : 'amber'; // the covers of the round lamps and the bumper's indicators
      if (b !== 'lights') return b;
      return z > 1 ? (y > 0.5 ? 'head' : 'amber') : z < -1.6 ? 'tail' : null;
    },
  },
  // Koenigsegg One:1 (2014; 140 k triangles). The hollow carbon spokes are the body's carbon, on nodes of their own (polySurfaceN).
  one1: {
    lockBorder: ['paint', 'glass', 'head'], seen: true, weld: 0.002, errorCap: { default: 0.004, paint: 0.008, trim: 0.006 },
    src: 'assets/source/2014_koenigsegg_one-1.glb', out: 'assets/models/koenigsegg-one1/one1_lp.glb',
    scale: 100,
    wheelBudget: { tyre: 200, rim: 700, trim: 80 }, wheelBacking: true, clearWheels: true, budget: { trim: 3500, caliper: 180, tail: 300, head: 300, paint: 2300 },
    block(m, node) {
      const n = m.getName().replace(/^(untitled)?Koenigsegg_One1_2014_?|_Material1?$/g, '');
      if (/Wheel1A/.test(n) || (n === 'Carbon1' && /^polySurface/.test(node))) return 'rim';
      if (/SeatBelt/.test(node)) return null;
      return {
        Paint: 'paint', Base: 'trim', Coloured: 'trim', Carbon1: 'trim', Grille1A: 'trim', Grille2A: 'trim', Grille3A: 'trim',
        ManufacturerPlateA: 'metal', Window: 'glass', LightA: 'lights', red_glass: 'tail', CalliperGloss: 'caliper', phong2: 'caliper',
      }[n] ?? null;
    },
    wheelSplit: (u, v, r) => (u > 0.26 && u < 0.65 && v > 0.35 && r < 0.62 ? null : r > 0.755 && !(u > 0.84 && v < 0.2) ? 'tyre' : 'rim'),
    retag: (b, [, y, z]) => (b === 'glass' && z > 1.2 && y < 0.82 ? null : b !== 'lights' ? b : z > 1 ? 'head' : z < -1.4 && y < 0.95 ? 'tail' : null), // (the lamps' covers off)
  },
  // Apollo Project EVO (2022; OUTPISTON, Sketchfab, CC BY-NC-SA 4.0; 310 k triangles, on one skeleton: its skin stands it upright). Open at the back: the engine's
  // hind end and the exhausts are kept.
  apollo: {
    lockBorder: ['paint', 'glass', 'head'], seen: true, ease: { paint: [6300, 0.0025] }, weld: 0.002, errorCap: { default: 0.004, paint: 0.008, trim: 0.006 },
    src: 'assets/source/2022_apollo_project_evo.glb', out: 'assets/models/apollo-evo/apollo_lp.glb',
    wheelBudget: { tyre: 200, rim: 700, trim: 80 }, wheelBacking: true, clearWheels: true, budget: { trim: 6300, caliper: 180, tail: 300, head: 300, paint: 3600, metal: 450 },
    brakes: /^Object_(39|40|43|44|47|48|51|52)$/,
    block(m, node) {
      const n = m.getName();
      if (/^Object_(143|145|153|179|181|189)$/.test(node)) return null; // the seats
      return {
        Paint: 'paint', Base: 'trim', Coloured: 'trim', Carbon1: 'trim', TexturedA: 'trim', EngineA: 'engine', Grille1A: 'trim', Grille2A: 'trim', Grille3A: 'trim', Grille4A: 'trim', Grille5A: 'trim', Grille6A: 'trim', Grille7A: 'trim',
        SpecularTintA: 'metal', ManufacturerPlateA: 'metal', GlassMtl: 'glass', LightA: 'lights', CaliperAZone: 'caliper', CaliperAZonePaint: 'caliper', Wheel1A: 'rim',
      }[n] ?? null;
    },
    wheelSplit: (u, v, r) => (u > 0.26 && u < 0.65 && r < 0.57 && v < 0.65 ? null : r > 0.72 && !(u > 0.915 && v > 0.38 && v < 0.5) ? 'tyre' : 'rim'),
    retag(b, [, y, z]) {
      if (b === 'engine') return z < -1.45 ? 'trim' : null;
      if (b === 'glass' && (z > 1.5 || z < -1.5)) return z > 0 ? 'head' : 'tail';
      return b !== 'lights' ? b : z > 1 ? 'head' : z < -1.4 ? 'tail' : null;
    },
  },
  // Mercedes-Benz SLS AMG (C197, 2010; Dave Love, Sketchfab, CC BY 4.0; 170 k triangles with its cabin, metres).
  sls: {
    lockBorder: ['paint', 'glass', 'head'], seen: true, weld: 0.002, errorCap: { default: 0.004, paint: 0.008, trim: 0.006 },
    src: 'assets/source/2010_mercedes_sls_amg.glb', out: 'assets/models/mercedes-sls/sls_lp.glb',
    wheelBudget: { tyre: 200, rim: 700, trim: 80 }, wheelBacking: true, clearWheels: true, budget: { trim: 1800, caliper: 180, tail: 300, head: 300, paint: 3400, metal: 650 },
    block(m) {
      const n = m.getName().replace(/\.\d+$/, '');
      return {
        Carpaint: 'paint', Plastic: 'trim', Mechanics: 'trim', Grid1: 'trim', Chrome: 'metal', Chrome2: 'metal', Grid2: 'metal', EXT_PLATE_plastic: 'metal', Mirror: 'metal',
        Glass_Windows: 'glass', Lights_Front: 'head', Lights_Rear: 'tail', Glass_Clear: 'lens', Brake_Caliper: 'caliper', Rim: 'rim', Tyre: 'tyre',
      }[n] ?? null;
    },
    retag(b, [, , z]) {
      if (b === 'lens') return z > 1 ? 'head' : z < -1.4 ? 'tail' : null;
      return b === 'head' && z < 1 ? 'amber' : b; // (the indicators in the mirrors)
    },
  },
  // Han's Mazda RX-7 from the third Fast & Furious film: the FD in VeilSide's Fortune kit (uzb_rx7, Sketchfab, CC BY 4.0; 8 k
  // triangles already, metres). Tyres and discs share the black parts' material: told apart by where they are.
  rx7han: {
    seen: true, weld: 0.001,
    src: 'assets/source/hans_mazda_rx7.glb', out: 'assets/models/mazda-rx7-fortune/rx7han_lp.glb',
    wheelBudget: { tyre: 400, rim: 480, trim: 80 }, wheelBacking: true, budget: { paint: 3000, trim: 4000, glass: 400, head: 200, tail: 300, amber: 200 },
    block(m) {
      const n = m.getName();
      if (/Calipers/.test(n)) return 'caliper';
      if (/Rims/.test(n)) return 'rim';
      if (/_Body$/.test(n)) return 'paint';
      if (/_Body2$/.test(n)) return 'trim';
      if (/MatGeneral/.test(n)) return 'general';
      if (/MatWM/.test(n)) return 'glass';
      if (/BrakeLight/.test(n)) return 'tail';
      if (/Blinker/.test(n)) return 'amber';
      if (/HeadLights/.test(n)) return 'head';
      return /Reverse/.test(n) ? 'metal' : null; // (the lamp covers: they'd hide the lamps)
    },
    pretag(b, [x, y, z], p) { // (raw, before the wheels are found; the arch liners reach behind the wheels: every corner is asked)
      if (b === 'general') {
        for (const h of [1.205, -1.25]) if (Math.abs(x) > 0.63 && [0, 3, 6].every((k) => Math.hypot(p[k + 1] - 0.32, p[k + 2] - h) < 0.345)) return Math.hypot(y - 0.32, z - h) > 0.21 ? 'tyre' : null;
        return 'trim';
      }
      return b === 'head' && z < 0 ? 'metal' : b;
    },
  },
};
// The Evo's wheels, in car space (m): hubs at y, front and rear z, outboard of |x|, radius.
const EVO_HUB = { y: 0.322, f: 1.30, r: -1.27, x: 0.6, r0: 0.34 };

const car = CARS[process.argv[2]];
if (!car) throw new Error(`usage: node tools/lowpoly-convert.mjs <${Object.keys(CARS).join('|')}>`);
await MeshoptSimplifier.ready;
const path = (p) => (p.includes(':') ? p : ROOT + p);
const doc = await new NodeIO().registerExtensions(ALL_EXTENSIONS).read(path(car.src));

// ---- every triangle, in world space: { p: [9], block, wheel (bone-based, alpine) } ----
const mul = (m, p) => [m[0] * p[0] + m[4] * p[1] + m[8] * p[2] + m[12], m[1] * p[0] + m[5] * p[1] + m[9] * p[2] + m[13], m[2] * p[0] + m[6] * p[1] + m[10] * p[2] + m[14]];
const tris = [];
const pictures = new Map(), PNG = car.livery ? (await import('pngjs')).PNG : null; // (npm i pngjs too, for a car with a livery)
const picture = (m) => { if (!pictures.has(m)) pictures.set(m, PNG.sync.read(Buffer.from(m.getBaseColorTexture().getImage()))); return pictures.get(m); };
const skipped = new Set();
const parentOf = new Map(); // (some exports name only the parent of each mesh node)
for (const n of doc.getRoot().listNodes()) for (const c of n.listChildren()) parentOf.set(c, n);
for (const node of doc.getRoot().listNodes()) {
  const mesh = node.getMesh();
  if (!mesh) continue;
  const M = node.getWorldMatrix(), skin = node.getSkin();
  const joints = skin?.listJoints(), ibm = skin?.getInverseBindMatrices();
  const jm = joints?.map((j, k) => { const b = ibm.getElement(k, []); const w = j.getWorldMatrix(); const o = new Array(16).fill(0); for (let r = 0; r < 4; r++) for (let c = 0; c < 4; c++) for (let q = 0; q < 4; q++) o[c * 4 + r] += w[q * 4 + r] * b[c * 4 + q]; return o; });
  for (const prim of mesh.listPrimitives()) {
    const mat = prim.getMaterial();
    const block = mat ? car.block(mat, node.getName(), parentOf.get(node)?.getName() ?? '') : null;
    if (!block) { skipped.add(mat?.getName()); continue; }
    const pos = prim.getAttribute('POSITION'), idx = prim.getIndices();
    const UV = car.uvBlock || car.wheelSplit ? prim.getAttribute('TEXCOORD_0') : null, parent = parentOf.get(node)?.getName() ?? '';
    const pic = car.livery && block === 'paint' ? picture(mat) : null, TC = pic && prim.getAttribute('TEXCOORD_0');
    const J = prim.getAttribute('JOINTS_0'), W = prim.getAttribute('WEIGHTS_0');
    const n = idx ? idx.getCount() : pos.getCount();
    const vert = (i) => {
      const p = pos.getElement(i, []);
      if (!skin || !J) return { v: mul(M, p), bone: '' };
      const j = J.getElement(i, []), w = W.getElement(i, []);
      const v = [0, 0, 0]; let best = 0;
      for (let k = 0; k < 4; k++) {
        if (!w[k]) continue;
        const q = mul(jm[j[k]], p);
        for (let c = 0; c < 3; c++) v[c] += q[c] * w[k];
        if (w[k] > w[best]) best = k;
      }
      return { v, bone: joints[j[best]].getName() };
    };
    for (let t = 0; t < n; t += 3) {
      const a = [0, 1, 2].map((k) => vert(idx ? idx.getScalar(t + k) : t + k));
      const skinUV = pic && [0, 1, 2].map((k) => TC.getElement(idx ? idx.getScalar(t + k) : t + k, [])); // (a livery on the paint's texture: laid on at the end)
      const bone = car.wheelBone ? a.map((x) => x.bone).find((b) => car.wheelBone.test(b)) ?? '' : '';
      let b = block, uv = null;
      if (UV) { // lamps painted into a texture: picked out by where they sit on it
        let u = 0, v = 0;
        for (let k = 0; k < 3; k++) { const e = UV.getElement(idx ? idx.getScalar(t + k) : t + k, []); u += e[0] / 3; v += e[1] / 3; }
        if (car.uvBlock) b = car.uvBlock(block, parent, u - Math.floor(u), v - Math.floor(v));
        uv = [u - Math.floor(u), v - Math.floor(v)];
      }
      if (b) tris.push({ p: a.flatMap((x) => x.v), block: b, bone, node: node.getName(), uv, pic, skinUV });
    }
  }
}
// A few broken triangles in some sources (non-finite positions): leave them out.
for (let i = tris.length - 1; i >= 0; i--) if (tris[i].p.some((v) => !Number.isFinite(v))) tris.splice(i, 1);
console.log('dropped materials:', [...skipped].join(' ') || '(none)');
if (process.env.PROBE) { // where each block sits (raw), to set orientation and lamp cuts
  const acc = {};
  for (const t of tris) { const a = (acc[t.block] ??= { n: 0, lo: [1e9, 1e9, 1e9], hi: [-1e9, -1e9, -1e9], s: [0, 0, 0] }); a.n++; for (let k = 0; k < 9; k++) { const c = k % 3; a.lo[c] = Math.min(a.lo[c], t.p[k]); a.hi[c] = Math.max(a.hi[c], t.p[k]); a.s[c] += t.p[k] / 3; } }
  for (const [b, a] of Object.entries(acc)) console.log(b.padEnd(8), a.n, 'mean', a.s.map((v) => (v / a.n).toFixed(2)).join(','), 'lo', a.lo.map((v) => v.toFixed(2)).join(','), 'hi', a.hi.map((v) => v.toFixed(2)).join(','));
}

if (car.pretag) { for (const t of tris) t.block = car.pretag(t.block, [0, 1, 2].map((k) => (t.p[k] + t.p[k + 3] + t.p[k + 6]) / 3), t.p); for (let i = tris.length - 1; i >= 0; i--) if (!tris[i].block) tris.splice(i, 1); }

// ---- into car space: nose +z, metres, wheels on the ground, centred ----
const box = (list) => {
  const lo = [Infinity, Infinity, Infinity], hi = [-Infinity, -Infinity, -Infinity];
  for (const t of list) for (let k = 0; k < 9; k++) { lo[k % 3] = Math.min(lo[k % 3], t.p[k]); hi[k % 3] = Math.max(hi[k % 3], t.p[k]); }
  return { lo, hi };
};
let scale = car.scale ?? 1;
if (car.tyreDiameter) { const b = box(tris.filter((t) => t.block === 'tyre')); scale = car.tyreDiameter / (b.hi[1] - b.lo[1]); }
for (const t of tris) for (let k = 0; k < 9; k += 3) {
  let [x, y, z] = [t.p[k] * scale, t.p[k + 1] * scale, t.p[k + 2] * scale];
    if (car.flip) { x = -x; z = -z; }
  t.p[k] = x; t.p[k + 1] = y; t.p[k + 2] = z;
}
{
  const all = box(tris), ground = box(tris.filter((t) => t.block === 'tyre' || t.bone || (car.wheelSplit && t.block === 'rim'))).lo[1];
  const cx = (all.lo[0] + all.hi[0]) / 2, cz = (all.lo[2] + all.hi[2]) / 2;
  for (const t of tris) for (let k = 0; k < 9; k += 3) { t.p[k] -= cx; t.p[k + 1] -= ground; t.p[k + 2] -= cz; }
  const b = box(tris);
  console.log('size (m):', b.hi.map((v, k) => (v - b.lo[k]).toFixed(2)).join(' × '));
}
const centre = (t) => [(t.p[0] + t.p[3] + t.p[6]) / 3, (t.p[1] + t.p[4] + t.p[7]) / 3, (t.p[2] + t.p[5] + t.p[8]) / 3];
// Lamps with no material of their own, picked out by where they are.
if (car.lamps) {
  const L = car.lamps, from = L.from ?? ['glass', 'metal'];
  for (const t of tris) {
    if (!from.includes(t.block)) continue;
    const [x, y, z] = centre(t);
    if (z > L.headZ && y < (L.headMaxY ?? 0.8) && Math.abs(x) > (L.headMinX ?? 0.3)) t.block = 'head';
    else if (z < L.tailZ && y > (L.tailMinY ?? 0.5)) t.block = 'tail';
  }
}

// Panels modelled with thickness (an outer skin, an inner skin, edges): keep only the
// faces that look out of the car, so the skin simplifies as one sheet, not as slivers.
if (car.outerOnly) {
  let n = 0; const byNode = {};
  for (const t of tris) {
    if (!car.outerOnly.includes(t.block)) continue;
    const p = t.p, ux = p[3] - p[0], uy = p[4] - p[1], uz = p[5] - p[2], vx = p[6] - p[0], vy = p[7] - p[1], vz = p[8] - p[2];
    const nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nz = ux * vy - uy * vx;
    const [cx, cy, cz] = centre(t);
    // from the car's spine (a line along z at mid height, squashed toward the ends)
    const rx = cx, ry = cy - 0.55, rz = cz * 0.35;
    if (car.keepFacing?.test(t.node)) continue;
    if (nx * rx + ny * ry + nz * rz < -0.15 * Math.hypot(nx, ny, nz) * Math.hypot(rx, ry, rz)) { if (process.env.PROBE) (byNode[t.node] ??= [0])[0]++; t.block = null; n++; }
  }
  if (process.env.PROBE) console.log('inward by node', JSON.stringify(byNode));
  console.log('dropped', n, 'inward-facing triangles');
}

// Per-car fix-ups by position: retag(block, [x, y, z]) → block (null drops it).
if (car.retag) for (const t of tris) if (t.block) t.block = car.retag(t.block, centre(t));

// car.seen: instead of outerOnly's guess, look: the car is drawn (flat, in here) from all round, and only what shows in some
// view is kept; what shows only its back is turned round. Finds the ledges, mirror backs and shut lines outerOnly throws away.
if (car.seen) {
  const N = car.seen === true ? 90 : car.seen, S = 0.004, W = 1400, zb = new Float32Array(W * W), who = new Int32Array(W * W), front = new Uint32Array(tris.length), back = new Uint32Array(tris.length);
  const solid = tris.map((t, i) => i).filter((i) => tris[i].block && !WHEEL_BLOCKS.has(tris[i].block));
  for (let v = 0; v < N; v++) {
    const dy = -0.35 + (1.35 * (v + 0.5)) / N, a = v * 2.39996, h = Math.sqrt(1 - dy * dy), d = [h * Math.sin(a), dy, h * Math.cos(a)]; // toward the eye; a little from below, mostly from the side and above
    const r = [d[2] / h, 0, -d[0] / h], u = [d[1] * r[2] - d[2] * r[1], d[2] * r[0] - d[0] * r[2], d[0] * r[1] - d[1] * r[0]];
    zb.fill(-1e9); who.fill(-1);
    for (const i of solid) {
      const p = tris[i].p, X = [], Y = [], Z = [];
      for (let k = 0; k < 9; k += 3) { const x = p[k], y = p[k + 1] - 0.6, z = p[k + 2]; X.push((x * r[0] + y * r[1] + z * r[2]) / S + W / 2); Y.push((x * u[0] + y * u[1] + z * u[2]) / S + W / 2); Z.push(x * d[0] + y * d[1] + z * d[2]); }
      const A = (X[1] - X[0]) * (Y[2] - Y[0]) - (X[2] - X[0]) * (Y[1] - Y[0]); if (Math.abs(A) < 1e-6) continue;
      const x0 = Math.max(0, Math.ceil(Math.min(...X) - 0.5)), x1 = Math.min(W - 1, Math.floor(Math.max(...X) - 0.5)), y0 = Math.max(0, Math.ceil(Math.min(...Y) - 0.5)), y1 = Math.min(W - 1, Math.floor(Math.max(...Y) - 0.5));
      for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) {
        const px = x + 0.5, py = y + 0.5, b = ((px - X[0]) * (Y[2] - Y[0]) - (X[2] - X[0]) * (py - Y[0])) / A, c = ((X[1] - X[0]) * (py - Y[0]) - (px - X[0]) * (Y[1] - Y[0])) / A; if (b < 0 || c < 0 || b + c > 1) continue;
        const z = Z[0] + b * (Z[1] - Z[0]) + c * (Z[2] - Z[0]) + (A > 0 ? 0.0005 : 0), q = y * W + x; if (z > zb[q]) { zb[q] = z; who[q] = A > 0 ? i * 2 : i * 2 + 1; }
      }
    }
    for (let q = 0; q < who.length; q++) if (who[q] >= 0) (who[q] & 1 ? back : front)[who[q] >> 1]++;
  }
  let gone = 0, turned = 0;
  for (const i of solid) { const t = tris[i]; if (!front[i] && !back[i]) { t.block = null; gone++; } else if (back[i] > 3 * front[i]) { const p = t.p; t.p = [p[0], p[1], p[2], p[6], p[7], p[8], p[3], p[4], p[5]]; turned++; } }
  console.log('never seen:', gone, 'triangles dropped;', turned, 'turned to face out');
}

// Layers modelled on top of the paint (same triangle, other material) z-fight once
// simplified: the paint wins.
{
  const q = (t) => centre(t).map((v) => Math.round(v * 200)).join(',');
  const painted = new Set(tris.filter((t) => t.block === 'paint').map(q));
  let n = 0;
  for (const t of tris) if (t.block !== 'paint' && t.block && painted.has(q(t))) { t.block = null; n++; }
  if (n) console.log('dropped', n, 'triangles doubling the paint');
}
if (car.cabin) {
  const C = car.cabin;
  for (const t of tris) {
    if (t.block === 'glass' || t.block === 'paint') continue;
    const [x, y, z] = centre(t);
    if (Math.abs(x) < C.x && y > C.y[0] && y < C.y[1] && z > C.z[0] && z < C.z[1]) t.block = 'trim';
    // The headliner: faces looking down from just under the roof. Unseen, and once
    // simplified it pokes through the roof.
    if (C.roofY && t.block && t.block !== 'paint' && t.block !== 'glass' && y > C.roofY && Math.abs(x) < C.x && z > C.z[0] - 0.3 && z < C.z[1] + 0.3) {
      const p = t.p, ux = p[3] - p[0], uy = p[4] - p[1], uz = p[5] - p[2], vx = p[6] - p[0], vy = p[7] - p[1], vz = p[8] - p[2];
      const nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nz = ux * vy - uy * vx;
      if (ny < -0.5 * Math.hypot(nx, ny, nz)) t.block = null;
    }
  }
}

// ---- wheels: which hub each wheel triangle belongs to ----
const keyOf = ([x, , z], frontZ) => `${z > frontZ ? 'F' : 'R'}${x > 0 ? 'L' : 'R'}`;
const wheelTris = tris.filter((t) => (car.wheelBone ? t.bone : WHEEL_BLOCKS.has(t.block)));
const wb = box(wheelTris), midZ = (wb.lo[2] + wb.hi[2]) / 2;
const hubs = {};
for (const t of wheelTris) { const k = keyOf(centre(t), midZ); (hubs[k] ??= []).push(t); t.wheel = k; }
// Wheels modelled with camber or toe (car.straighten): each one turned about its tyre's
// centre so its axle runs straight across the car; the game sets its own camber, and a
// tilted wheel spun about a straight axle wobbles.
if (car.straighten) for (const [k, list] of Object.entries(hubs)) {
  const P = [];
  for (const t of list) if (t.block === 'tyre') for (let q = 0; q < 9; q += 3) P.push([t.p[q], t.p[q + 1], t.p[q + 2]]);
  const c = [0, 1, 2].map((i) => P.reduce((s, v) => s + v[i], 0) / P.length);
  const C = [[0, 0, 0], [0, 0, 0], [0, 0, 0]];
  for (const v of P) for (let i = 0; i < 3; i++) for (let j = 0; j < 3; j++) C[i][j] += (v[i] - c[i]) * (v[j] - c[j]);
  // the axle: the direction the tyre is thinnest in (smallest eigenvector, inverse iteration)
  const solve = (A, bv) => { const m = A.map((r, i) => [...r, bv[i]]); for (let i = 0; i < 3; i++) { let piv = i; for (let r = i + 1; r < 3; r++) if (Math.abs(m[r][i]) > Math.abs(m[piv][i])) piv = r; [m[i], m[piv]] = [m[piv], m[i]]; for (let r = 0; r < 3; r++) { if (r === i) continue; const f = m[r][i] / m[i][i]; for (let q = i; q < 4; q++) m[r][q] -= f * m[i][q]; } } return m.map((r, i) => r[3] / r[i]); };
  let ax = [1, 0.01, 0.01];
  for (let it = 0; it < 60; it++) { ax = solve(C, ax); const l = Math.hypot(...ax); ax = ax.map((v) => v / l); }
  if (ax[0] < 0) ax = ax.map((v) => -v);
  // rotation taking ax onto +x (Rodrigues), about the tyre's centre
  const [ux, uy, uz] = ax, kx = 0, ky = uz, kz = -uy, sn = Math.hypot(ky, kz), cs = ux;
  if (sn < 1e-6) continue;
  const nx = kx / sn, ny = ky / sn, nz = kz / sn, vc = 1 - cs;
  const R = [
    [cs + nx * nx * vc, nx * ny * vc - nz * sn, nx * nz * vc + ny * sn],
    [ny * nx * vc + nz * sn, cs + ny * ny * vc, ny * nz * vc - nx * sn],
    [nz * nx * vc - ny * sn, nz * ny * vc + nx * sn, cs + nz * nz * vc],
  ];
  // (the brake caliper and disc on that corner were steered with it: turned back too)
  const calipers = tris.filter((t) => (t.block === 'caliper' || /amdb11_(brake|misc)/.test(t.node)) && !t.wheel && Math.hypot(...centre(t).map((v, i) => v - c[i])) < 0.45);
  for (const t of [...list, ...calipers]) for (let q = 0; q < 9; q += 3) {
    const d = [t.p[q] - c[0], t.p[q + 1] - c[1], t.p[q + 2] - c[2]];
    for (let i = 0; i < 3; i++) t.p[q + i] = c[i] + R[i][0] * d[0] + R[i][1] * d[1] + R[i][2] * d[2];
  }
  console.log(`straightened ${k}: camber ${(Math.atan2(uy, ux) * 180 / Math.PI).toFixed(1)}°, toe ${(Math.atan2(uz, ux) * 180 / Math.PI).toFixed(1)}°`);
}
// A wheel all of one material (tyre, rim and disc on one texture): told apart by where each triangle sits on the texture and how
// far from the hub: wheelSplit(u, v, r) → 'tyre' | 'rim' | null, r: 0 the hub … 1 the tread.
if (car.wheelSplit) for (const list of Object.values(hubs)) {
  const b = box(list), y = (b.lo[1] + b.hi[1]) / 2, z = (b.lo[2] + b.hi[2]) / 2, R = (b.hi[2] - b.lo[2]) / 2;
  for (const t of list) { const c = centre(t); t.block = car.wheelSplit(...t.uv, Math.hypot(c[1] - y, c[2] - z) / R); }
  for (let i = list.length - 1; i >= 0; i--) if (!list[i].block) list.splice(i, 1);
}
const hubAt = Object.fromEntries(Object.entries(hubs).map(([k, list]) => { const b = box(list); return [k, b.lo.map((v, i) => (v + b.hi[i]) / 2)]; }));
const SYM = !car.asymmetric;
if (SYM) for (const end of ['F', 'R']) {
  const l = hubAt[end + 'L'], r = hubAt[end + 'R'];
  if (!l || !r) continue;
  const x = (l[0] - r[0]) / 2, y = (l[1] + r[1]) / 2, z = (l[2] + r[2]) / 2;
  hubAt[end + 'L'] = [x, y, z]; hubAt[end + 'R'] = [-x, y, z];
}
// Body panels reaching into a wheel (fender lips, arch liners) would show through open
// spokes: whatever of the body sits inside a tyre's cylinder goes (not the brakes).
if (car.clearWheels) {
  let n = 0;
  for (const [k, list] of Object.entries(hubs)) {
    const h = hubAt[k], ty = list.filter((t) => t.block === 'tyre');
    let R = 0, lo = Infinity, hi = -Infinity;
    for (const t of ty) for (let q = 0; q < 9; q += 3) { R = Math.max(R, Math.hypot(t.p[q + 1] - h[1], t.p[q + 2] - h[2])); lo = Math.min(lo, t.p[q]); hi = Math.max(hi, t.p[q]); }
    for (const t of tris) {
      if (t.wheel || !t.block || t.block === 'caliper' || (car.brakes ?? /amdb11/).test(t.node)) continue;
      const [x, y, z] = centre(t);
      if (x > lo && x < hi && Math.hypot(y - h[1], z - h[2]) < R * 0.92) { t.block = null; n++; }
    }
  }
  console.log('cleared', n, 'body triangles inside the wheels');
}
console.log('hubs:', Object.entries(hubAt).map(([k, c]) => `${k} ${c.map((v) => v.toFixed(2)).join(',')}`).join(' | '));
if (Object.keys(hubs).length !== 4) throw new Error('expected 4 wheels');

// ---- simplify ----
const WELD = 1 / (car.weld ?? 0.0005); // vertices this close (m) become one
function simplify(list, target, orient = false, seam = false, slack = 2.5, block = '') {
  const map = new Map(), verts = [], idx = new Uint32Array(list.length * 3);
  list.forEach((t, n) => {
    for (let k = 0; k < 3; k++) {
      const x = t.p[k * 3], y = t.p[k * 3 + 1], z = t.p[k * 3 + 2];
      const key = `${Math.round(x * WELD)},${Math.round(y * WELD)},${Math.round(z * WELD)}`;
      let v = map.get(key);
      if (v === undefined) { v = verts.length / 3; map.set(key, v); verts.push(x, y, z); }
      idx[n * 3 + k] = v;
    }
  });
  const P = new Float32Array(verts);
  // On the centre seam exactly (the weld can pick a vertex a hair off it).
  if (seam) for (let v = 0; v < P.length; v += 3) if (Math.round(P[v] * WELD) === 0) P[v] = 0;
  const lock = seam ? Uint8Array.from({ length: P.length / 3 }, (_, v) => (P[v * 3] === 0 ? 1 : 0)) : null;
  // Faces modelled both ways round (SketchUp exports both sides of a face): keep one, the
  // one facing out from the middle of the car. Drop slivers welded down to a line.
  const kept = new Map();
  for (let n = 0; n < idx.length; n += 3) {
    const a = idx[n], b = idx[n + 1], c = idx[n + 2];
    if (a === b || b === c || a === c) continue;
    const key = [a, b, c].sort((u, v) => u - v).join(',');
    const ux = P[b * 3] - P[a * 3], uy = P[b * 3 + 1] - P[a * 3 + 1], uz = P[b * 3 + 2] - P[a * 3 + 2];
    const vx = P[c * 3] - P[a * 3], vy = P[c * 3 + 1] - P[a * 3 + 1], vz = P[c * 3 + 2] - P[a * 3 + 2];
    const nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nz = ux * vy - uy * vx;
    const rx = P[a * 3], ry = P[a * 3 + 1] - 0.6, rz = P[a * 3 + 2];
    const out = nx * rx + ny * ry + nz * rz;
    const prev = kept.get(key);
    // Skin panels (paint, glass) facing well into the car are turned round.
    const inward = orient && out < -0.3 * Math.hypot(nx, ny, nz) * Math.hypot(rx, ry, rz);
    if (!prev || out > prev.out) kept.set(key, { tri: inward ? [a, c, b] : [a, b, c], out: inward ? -out : out });
  }
  let I = new Uint32Array([...kept.values()].flatMap((k) => k.tri));
  if (I.length / 3 > target) {
    // Quadric collapse. Only if that can't get near the budget (lots of separate little
    // parts), cluster vertices instead: rougher, and it can crumple thin parts.
    // (car.lockBorder: panel edges stay put, so arches and shut lines can't be bridged
    // or folded; such a car gets a bigger budget instead)
    const opt = car.lockBorder?.includes(block) ? ['LockBorder'] : [];
    const quadric = (src) => (lock
      ? MeshoptSimplifier.simplifyWithAttributes(src, P, 3, new Float32Array(0), 0, [], lock, target * 3, 1, opt)
      : MeshoptSimplifier.simplify(src, P, 3, target * 3, 1, opt));
    let [J] = quadric(I);
    // Pinned edges stalled (lots of little cut-outs): let them move, but only as far as
    // car.errorCap (a fraction of the part's size), too little to bridge an arch.
    // ({ block: cap, default: cap } for a looser cap on some parts)
    const cap = typeof car.errorCap === 'object' ? car.errorCap[block] ?? car.errorCap.default : car.errorCap;
    if (J.length / 3 > target * slack && opt.length && cap) {
      [J] = lock
        ? MeshoptSimplifier.simplifyWithAttributes(I, P, 3, new Float32Array(0), 0, [], lock, target * 3, cap, [])
        : MeshoptSimplifier.simplify(I, P, 3, target * 3, cap, []);
      if (process.env.PROBE) console.log('  capped', J.length / 3);
    }
    // A little coarser still (car.ease = { block: [triangles, how far an edge may move, a fraction of the part's size] }):
    // on from the pinned result, so only its least needed edges go.
    const ease = car.ease?.[block], few = ease && (seam ? ease[0] / 2 : ease[0]);
    if (ease && J.length / 3 > few) {
      [J] = lock
        ? MeshoptSimplifier.simplifyWithAttributes(J, P, 3, new Float32Array(0), 0, [], lock, few * 3, ease[1], [])
        : MeshoptSimplifier.simplify(J, P, 3, few * 3, ease[1], []);
    }
    // Parts with open borders (panels modelled as separate shells) stall; let the borders
    // move too before giving up on quadric collapse.
    if (J.length / 3 > target * slack && car.looseBorders) [J] = quadric(J);
    if (process.env.PROBE) console.log('  quadric', I.length / 3, '→', J.length / 3, 'target', target);
    I = J.length / 3 > target * slack ? MeshoptSimplifier.simplifySloppy(I, P, 3, null, target * 3, 1)[0] : J;
  }
  // keep only the vertices used
  const remap = new Int32Array(P.length / 3).fill(-1), out = [], J = new Uint32Array(I.length);
  for (let i = 0; i < I.length; i++) {
    let v = remap[I[i]];
    if (v < 0) { v = remap[I[i]] = out.length / 3; out.push(P[I[i] * 3], P[I[i] * 3 + 1], P[I[i] * 3 + 2]); }
    J[i] = v;
  }
  return { P: new Float32Array(out), I: J };
}
// The left half (x >= 0) of a list of triangles, those across the middle cut at x = 0.
function clipHalf(list) {
  const out = [];
  for (const t of list) {
    const v = [0, 1, 2].map((k) => [t.p[k * 3], t.p[k * 3 + 1], t.p[k * 3 + 2]]);
    for (const q of v) if (Math.abs(q[0]) < 1e-3) q[0] = 0;
    const poly = [];
    for (let k = 0; k < 3; k++) {
      const a = v[k], b = v[(k + 1) % 3], ina = a[0] >= 0, inb = b[0] >= 0;
      if (ina) poly.push(a);
      if (ina !== inb && a[0] !== 0 && b[0] !== 0) { const f = a[0] / (a[0] - b[0]); poly.push([0, a[1] + (b[1] - a[1]) * f, a[2] + (b[2] - a[2]) * f]); }
    }
    for (let k = 1; k + 1 < poly.length; k++) out.push({ ...t, p: [...poly[0], ...poly[k], ...poly[k + 1]] });
  }
  return out;
}
// A half and its mirror image across x = 0 as one mesh, sharing the seam's vertices.
function withMirror({ P, I }) {
  const n = P.length / 3, map = new Uint32Array(n), out = Array.from(P);
  for (let v = 0; v < n; v++) {
    if (P[v * 3] === 0) map[v] = v;
    else { map[v] = out.length / 3; out.push(-P[v * 3], P[v * 3 + 1], P[v * 3 + 2]); }
  }
  const J = Array.from(I);
  for (let t = 0; t < I.length; t += 3) J.push(map[I[t]], map[I[t + 2]], map[I[t + 1]]);
  return { P: new Float32Array(out), I: new Uint32Array(J) };
}
// The mirror image across x = 0 alone (a whole wheel, about its own hub).
const mirrored = ({ P, I }) => {
  const Q = Float32Array.from(P); for (let v = 0; v < Q.length; v += 3) Q[v] = -Q[v];
  const J = new Uint32Array(I.length); for (let t = 0; t < I.length; t += 3) { J[t] = I[t]; J[t + 1] = I[t + 2]; J[t + 2] = I[t + 1]; }
  return { P: Q, I: J };
};

const outDoc = new Document();
const buf = outDoc.createBuffer();
const scene = outDoc.createScene();
let total = 0;
function write(name, block, { P, I }, at, from) {
  const prim = outDoc.createPrimitive()
    .setAttribute('POSITION', outDoc.createAccessor().setType('VEC3').setArray(P).setBuffer(buf))
    .setIndices(outDoc.createAccessor().setType('SCALAR').setArray(I).setBuffer(buf))
    .setMaterial(outDoc.createMaterial(block));
  scene.addChild(outDoc.createNode(name).setMesh(outDoc.createMesh(name).addPrimitive(prim)).setTranslation(at));
  total += I.length / 3;
  console.log(name.padEnd(18), String(from).padStart(8), '→', I.length / 3);
}
function add(name, block, list, target, at = [0, 0, 0], mirrorAs = null) {
  if (!list.length) return;
  const orient = !car.seen && (block === 'paint' || block === 'glass'); // (car.seen has turned them by looking)
  const body = !name.startsWith('Wheel_');
  // The surfaces you look at (paint, glass, lamps) keep a smooth result up to 3x their
  // budget rather than fall back to the crumpling one; dark trim and metal don't.
  const slack = block === 'trim' || block === 'metal' ? 2.5 : 3.2;
  let mesh = SYM && body
    ? withMirror(simplify(clipHalf(list), Math.ceil(target / 2), orient, true, slack, block))
    : simplify(list, target, orient, false, slack, block);
  for (let i = 0; i < mesh.P.length; i += 3) { mesh.P[i] -= at[0]; mesh.P[i + 1] -= at[1]; mesh.P[i + 2] -= at[2]; }
  if (car.livery && name === 'body_paint') { for (const [b, m] of livery(list, mesh)) write(b === 'paint' ? name : `body_${b}_livery`, b, m, at, list.length); return; }
  write(name, block, mesh, at, list.length);
  if (mirrorAs) write(mirrorAs.name, block, mirrored(mesh), mirrorAs.at, list.length);
}
// A livery (car.livery = { cell, block(r, g, b) }), laid on the paint once it is simplified, so that the shape is not touched: each facet
// that has two colours on it is cut, down to `cell` m, and every piece takes the block of the picture's colour there.
function livery(list, mesh) {
  const G = 0.03, grid = new Map(), key = (p) => p.map((v) => Math.floor(v / G)).join(), at = (P, a, b, c) => [0, 1, 2].map((k) => P[k] * a + P[3 + k] * b + P[6 + k] * c);
  for (const t of list) { // the picture as points, a centimetre apart, on the half that is kept
    const P = t.p, m = Math.max(1, Math.ceil(Math.max(Math.hypot(P[3] - P[0], P[4] - P[1], P[5] - P[2]), Math.hypot(P[6] - P[0], P[7] - P[1], P[8] - P[2]), Math.hypot(P[6] - P[3], P[7] - P[4], P[8] - P[5])) / 0.01));
    for (let i = 0; i < m; i++) for (let j = 0; i + j < m; j++) {
      const b = (i + 1 / 3) / m, c = (j + 1 / 3) / m, q = at(P, 1 - b - c, b, c); if (q[0] < -0.01) continue;
      const [u, v] = [0, 1].map((k) => { const w = t.skinUV[0][k] * (1 - b - c) + t.skinUV[1][k] * b + t.skinUV[2][k] * c; return w - Math.floor(w); }), o = (Math.min(t.pic.height - 1, Math.floor(v * t.pic.height)) * t.pic.width + Math.min(t.pic.width - 1, Math.floor(u * t.pic.width))) * 4;
      const k = key(q); if (!grid.has(k)) grid.set(k, []); grid.get(k).push([...q, car.livery.block(t.pic.data[o], t.pic.data[o + 1], t.pic.data[o + 2])]);
    }
  }
  const look = (q) => { const p = [Math.abs(q[0]), q[1], q[2]], c = p.map((v) => Math.floor(v / G)); let best = 0.06, b = 'paint'; for (let i = -1; i < 2; i++) for (let j = -1; j < 2; j++) for (let k = -1; k < 2; k++) for (const e of grid.get([c[0] + i, c[1] + j, c[2] + k].join()) ?? []) { const d = Math.hypot(e[0] - p[0], e[1] - p[1], e[2] - p[2]); if (d < best) { best = d; b = e[3]; } } return b; };
  const out = {}, put = (b, P) => (out[b] ??= []).push(...P);
  const cut = (P) => {
    const E = [0, 3, 6].map((a) => { const b = (a + 3) % 9; return Math.hypot(P[a] - P[b], P[a + 1] - P[b + 1], P[a + 2] - P[b + 2]); }), L = Math.max(...E), m = Math.max(2, Math.ceil(L / 0.025)), n = {}; let all = 0;
    for (let i = 0; i < m; i++) for (let j = 0; i + j < m; j++) { const b = (i + 1 / 3) / m, c = (j + 1 / 3) / m, k = look(at(P, 1 - b - c, b, c)); n[k] = (n[k] ?? 0) + 1; all++; }
    const [top, k] = Object.entries(n).sort((a, b) => b[1] - a[1])[0];
    if (k > 0.93 * all || L < car.livery.cell) return put(top, P);
    const i = E.indexOf(L) * 3, j = (i + 3) % 9, h = (i + 6) % 9, A = P.slice(i, i + 3), B = P.slice(j, j + 3), C = P.slice(h, h + 3), M = A.map((v, q) => (v + B[q]) / 2); cut([...A, ...M, ...C]); cut([...M, ...B, ...C]);
  };
  for (let t = 0; t < mesh.I.length; t += 3) cut([0, 1, 2].flatMap((k) => [...mesh.P.slice(mesh.I[t + k] * 3, mesh.I[t + k] * 3 + 3)]));
  return Object.entries(out).map(([b, P]) => [b, { P: new Float32Array(P), I: Uint32Array.from({ length: P.length / 3 }, (_, i) => i) }]);
}
const byBlock = {};
for (const t of tris) if (!t.wheel && t.block) (byBlock[t.block] ??= []).push(t);
for (const [b, list] of Object.entries(byBlock)) add(`body_${b}`, b, list, car.budget?.[b] ?? BUDGET[b] ?? 300);
for (const [k, list] of Object.entries(hubs)) {
  // Symmetric: each right wheel is simplified and its mirror image becomes the left one.
  if (SYM && k[1] === 'L' && hubs[k[0] + 'R']) continue;
  const twin = SYM && k[1] === 'R' && hubs[k[0] + 'L'] ? k[0] + 'L' : null;
  const parts = {};
  for (const t of list) (parts[t.block] ??= []).push(t);
  // Alpine: whatever hangs on a wheel bone spins with it; treat its blocks as tyre/rim.
  // Open spokes: a dark disc across the inboard end of the rim barrel, so the
  // inside of the body doesn't show through them (behind the caliper and disc).
  if (car.wheelBacking && parts.rim) {
    const h = hubAt[k], s = Math.sign(h[0]);
    let r = 0, inner = Infinity;
    for (const t of parts.rim) for (let q = 0; q < 9; q += 3) {
      r = Math.max(r, Math.hypot(t.p[q + 1] - h[1], t.p[q + 2] - h[2]));
      inner = Math.min(inner, s * t.p[q]);
    }
    const x = s * (inner + 0.01), R = r * 0.97, N = 20, back = [];
    for (let i = 0; i < N; i++) {
      const a0 = (i / N) * Math.PI * 2, a1 = ((i + 1) / N) * Math.PI * 2;
      const P = (a) => [x, h[1] + R * Math.sin(a), h[2] + R * Math.cos(a)];
      const [c, p0, p1] = [[x, h[1], h[2]], P(a0), P(a1)];
      back.push({ p: s > 0 ? [...c, ...p1, ...p0] : [...c, ...p0, ...p1], block: 'trim' }); // facing out
    }
    parts.trim = [...(parts.trim ?? []), ...back];
  }
  for (const [b, pl] of Object.entries(parts)) add(`Wheel_${k}_${b}`, b, pl, car.wheelBudget?.[b] ?? WHEEL_BUDGET[b] ?? 120, hubAt[k], twin && { name: `Wheel_${twin}_${b}`, at: hubAt[twin] });
}
console.log('total triangles:', total);
await new NodeIO().write(path(car.out), outDoc);
console.log('wrote', car.out);
