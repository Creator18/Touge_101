import * as THREE from 'three';
import { FALL, VALLEY as MISTS } from './weather.js';
import { inkEdges, inkMaterial, INK } from './ink.js';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import {
  HALF, STEP, TUNNEL_W, SURFACES, COL, TUNNEL_NAMES, random, smooth, toon, Tris, Props,
  canvasSign, banner,
} from './track.js';
import { addCut } from '../render/fx.js';
import { createPorts } from './ports.js';
import { createDocks } from './harbour.js';
import { createWorks } from './works.js';
import { createBackdrop, farTris } from './backdrop.js';
import { createEngland } from './england.js';
import { englishKit } from './english.js';
import { createWaterfalls } from './waterfall.js';
import { createCliffs, TOP as ROCK_TOP } from './cliff.js';
import { createLattice } from './lattice.js';
import { createNets, MESH } from './net.js';
import { createCliffTop } from './clifftop.js';
import { createMountain } from './mountain.js';
import { createCoast, straw } from './coast.js';
import { createBank } from './bank.js';
import { createLean } from './lean.js';
import { createRough } from './rough.js';
import { createHeadland } from './headland.js';
import { createShore } from './shore.js';
import { createGorge } from './gorge.js';
import { createPaddies, paddyMaterials, paddyGeometry } from './paddies.js';
import { createArmour } from './armour.js';
import { createMoor } from './moor.js';
import { createShingle } from './shingle.js';
import { createChalk, downland } from './chalk.js';
import { createLimestone } from './limestone.js';
import { createMill } from './mill.js';
import { createHolloway, TIGHT, LEAD } from './holloway.js';
import { createCove, coveLegs } from './cove.js';
import { createLake, lakeLegs, LAKE_END } from './lake.js';
import { createRedcoast, redLegs, RED_END } from './redcoast.js';
import { createPerche, perLegs, PER_END } from './perche.js';
import { createRim, rimLegs, RIM_END } from './rim.js';
import { createMani, maniLegs, MANI_END } from './mani.js';
import { createPillars, pillarLegs, PILLAR_END } from './pillars.js';
import { createRuins, ruinLegs, RUIN_END } from './ruins.js';
import { createSlate, slateLegs, SLATE_END } from './slate.js';
import { createCut } from './canalcut.js';
import { createOlives, oliveLegs, OLIVE_END } from './olives.js';
import { createVines, vineLegs, VINE_END } from './vines.js';
import { createRedgorge, gorgeLegs, GORGE_END } from './redgorge.js';
import { createFirpass, firLegs, FIR_END } from './firpass.js';
import { createHighpass, highLegs, HIGH_END } from './highpass.js';
import { ROOF, ROOFS } from '../cars/kit/materials.js';
import { createSeafront, FRONT_V, FRONT_M } from './seafront.js';
import { frontWorks } from './frontworks.js';
import { createQuayfront, QUAY_V, QUAY_M } from './quayfront.js';
import { quayWorks, castle } from './quayworks.js';
import { createHellas } from './hellas.js';
import { createLakeView } from './lakeview.js';
import { createMarket, marketLegs, MARKET_LOW, MARKET_HIGH } from './market.js';
import { createAsphalt } from './asphalt.js';
import { oliveSigns } from './greekroads.js';
import { vineSigns } from './frenchroads.js';
import { createIce } from './ice.js';
import { createPaint } from './paint.js';
import { createDirt, Sheet } from './dirt.js';
import { createTea, teaMaterial, teaGeometry, TEA_UP } from './tea.js';
import { surfMaterials, lapGeometry, lapMesh, riverGeometry } from './surf.js';
import { createVerge } from './verge.js';
import { createKerbs } from './kerbs.js';
import { createPavement } from './pavement.js';
import { createEdge } from './edge.js';
import { createLayby } from './layby.js';
import { isIn, parkedCars } from './parked.js';
import { createTrees, hollow } from './trees.js';
import { createRoadside } from './roadside.js';
import { createRest } from './rest.js';
import { createTown } from './town.js';
import { createCity } from './city.js';
import { createOldTown } from './oldtown.js';
import { createShrines } from './shrine.js';
import { createHouses } from './house.js';
import { Solid } from './solid.js';
import { hillTop, line, panel, portal } from './crossing.js';
import { createTunnels } from './tunnel.js';
import { createForks } from './fork.js';
import { createCrossroads } from './crossroad.js';
import { createJumps } from './jumps.js';
import { createCrestWalls } from './crestwall.js';
import { createFreeway } from './freeway.js';
import { createAvenue } from './avenue.js';
import { createWide } from './wide.js';
import { createBridges } from './bridge.js';
import { WIDE, NOSE, APPROACH, outOf, beltOf, profile, freewayLegs, avenueLegs } from './lanes.js';
import { createRealms } from './realms.js';
import { createOutdoors } from './outdoors.js';
import { createBirds } from './birds.js';
import { Cache, remember } from './memory.js';
import { glareCards, cardMaterial } from '../effects/lamps.js';

// An endless coast road, generated as you drive: the same world as track.js (cliff and
// forest rising on one side, guardrail, sakura and the slope down to the sea on the
// other, tunnels through the spurs, a lay-by now and then, Fuji far across the water),
// but open-ended, both ways from the start line.
//
//   const world = createWorld(seed, { style }); same interface as createTrack ('drift':
//                                            a twistier road, for drift races):
//   world.surface(x, z), world.collide(x, z), world.start, world.at(metres, lane),
//   world.update(dt, camera)                 streams the land in and out around the camera
//   world.metresAt(x, z)                     how far along the road a point is
//
// The centre line is planned a segment at a time (straights, bends with eased-in
// curvature, tunnel and lay-by stretches) and kept as plain numbers, so it costs nothing
// to plan far ahead; the physics and the test driver work off that alone. Only the
// meshes are streamed: in chunks of 128 m, the land and road out to ~1.8 km ahead of where
// the camera looks (into the fog), the roadside (rails, signs, trees) out to ~1 km, a few
// hundred metres behind; chunks farther away are thrown out. Everything in a chunk comes
// from the seed and the chunk's number, so a chunk rebuilt later is the same chunk.
//
// The coast runs along +z with the sea toward +x, and the road's heading never strays
// more than ~55° from it, so the road never doubles back on itself. Past the first few
// metres the land runs straight across the coast (±x), so no two stretches of land
// can fold over each other, however the road winds.

const DS = STEP;
const SEA = -44.6;
const VAL = 1, MTN = -1;  // sea on the driver's left (traffic keeps left: the left lane has the view)
const LAY_W = 6;
const CROSS_FILLET = 6;   // (m: a crossroads' corners)
const CROSS_J = 4;        // (samples either side of its middle that are the junction itself)
const RAVINE_FLOOR = -19;  // m: the ravine under an arch bridge
const RIVER_BED = -6.5;    // m: the river's bed under a river bridge
const RIVER_Y = -4.6;      // m: its water
const C = 64;             // samples per chunk
const NEAR = 2.6;         // past this far beyond the road edge, the land runs straight across the coast
const BOUND = 0.95;       // the most the road heads away from the coast's line, rad
const S_CAP = 8;          // samples between the mountain's facet columns
// Toward the sun: golden hour, low (13° up) over the sea, ahead and well round to the
// left of the road (bearing 0.85 rad from +z toward +x, past Fuji). index.html puts the
// sun light here, the sky's sun disc and the god rays; the forest shafts slant along it.
// Where the sun (or at night the moon) is: climate.js moves it through the day (the same
// array, so everything that reads it follows). Built at golden hour, low over the sea.
export const SUN_DIR = (() => { const b = 0.85, e = 13 * Math.PI / 180; return [Math.sin(b) * Math.cos(e), Math.sin(e), Math.cos(b) * Math.cos(e)]; })();

// ---- the season, the weather on the land, and the lamps (climate.js sets them) ----
// The land and everything on it are recoloured in their shaders (SEASON_FRAG): sakura
// pink to summer green, autumn reds and ochres, bare white in winter; snow settles on
// whatever faces up; rain darkens the road. Grip follows the road: wet, or snow on it.
const CL = {
  uSeason: { value: new THREE.Vector4(1, 0, 0, 0) }, // spring, summer, fall, winter weights
  uSnow: { value: 0 },     // snow lying on the land
  uRoadSnow: { value: 0 }, // and on the road
  uWet: { value: 0 },      // the road wet
  uWetT: { value: 0 },     // …where the wheels run: they have it dry first once the rain stops
  uWetLand: { value: 0 },
  uZero: { value: 0 },
  uRain: { value: 0 }, uTime: { value: 0 }, // rain falling now: its rings on the wet road
  uHour: { value: 12 },    // what o'clock it is, 0-24 (hours.js)
  uRetro: { value: 0 },    // how far signs and reflectors throw the headlamps back (at night)
  fog: new THREE.Vector2(200, 2100), // the scene's fog
  haze: 0,                 // rain, snow or fog in the air: a street lamp's cone shows
  lamps: 0,                // street lights on (0 … 1)
  petals: 'spring',        // what falls round the camera: 'spring' petals, 'fall' leaves, or nothing
  sunShafts: 1,            // the shafts of sun through the trees
  shaftTint: 0xffd9a8,     // and their colour
  grip: 1,                 // the road's grip, wet or snowy
  wind: { x: 0, z: 0, gust: 0 }, // m/s at a car on an open road, and how it gusts (0-1: a storm) (design/physics/133-air.md)
  fresh: 0, ice: 0, frosty: false, frostStep: '', // snow falling now (0-1); black ice where it lies (ice.js); anything white or frozen at all
  sky: { air: 20, road: 28, wet: 0, snow: 0, rain: 0, ice: 0 }, // °C of the air and the road's surface, and what lies on it (the tyres' heat)
};
// The surfaces as the weather has them (same names: the HUD and sound go by name).
// Most of what water takes, the first of it takes: the share of it (0-1) at a wetness of w.
export const soaked = (w) => 1 - Math.exp(-4 * w);
const WET_LOSS = 0.26; // (at 60 km/h: design/physics/131-water.md)
const WET = Object.fromEntries(Object.entries(SURFACES).map(([k, v]) => [k, { ...v }]));
export function setClimate(c) {
  if (c.season) CL.uSeason.value.set(...c.season);
  if (c.snow != null) CL.uSnow.value = c.snow;
  if (c.roadSnow != null) CL.uRoadSnow.value = c.roadSnow;
  if (c.wet != null) { CL.uWet.value = c.wet; CL.uWetLand.value = c.wet * 0.35; CL.uWetT.value = Math.max(0, 1.6 * c.wet - 0.6, Math.min(c.wet, Math.max(c.rain ?? c.wet, 1.5 * (c.roadSnow ?? 0)))); CL.sky.rain = c.rain ?? 0; }
  for (const k of ['lamps', 'petals', 'sunShafts', 'shaftTint', 'haze']) if (c[k] != null) CL[k] = c[k];
  if (c.lamps != null) CL.uRetro.value = c.lamps;
  if (c.hour != null) CL.uHour.value = c.hour; if (c.day != null) CL.day = c.day;
  if (c.wind) Object.assign(CL.wind, c.wind);
  if (c.rain != null) { CL.uRain.value = c.rain; CL.uTime.value = (CL.uTime.value + (c.dt ?? 0)) % 1000; }
  if (c.fog) { CL.fog.set(...c.fog); INK.reach.value = Math.min(1, 0.22 + c.fog[1] / 1500) * (1 - 0.25 * (c.rain ?? 0)) * (1 - 0.3 * Math.min(1, c.snow ?? 0)); } // (mist, rain and snow take the lines away)
  if (c.season) INK.bare.value = c.season[3] > 0.5 ? 1 : 0;
  INK.sun.value.set(...SUN_DIR);
  if (c.air != null) Object.assign(CL.sky, { air: c.air, road: c.road, wet: c.wet ?? 0, snow: c.roadSnow ?? 0 });
  if (c.roadSnow != null) {
    CL.fresh = c.fresh ?? 0; CL.ice = CL.sky.ice = c.ice ?? 0; CL.frosty = c.roadSnow > 0.01 || CL.ice > 0.01 || CL.uSnow.value > 0.05;
    const step = [c.roadSnow * 50, CL.uSnow.value * 25, CL.fresh * 10, CL.ice * 10, CL.sky.air * 2].map(Math.round).join();
    if (step !== CL.frostStep) { CL.frostStep = step; frosts.clear(); wetRoads.clear(); for (const k of Object.keys(WET)) snowed(WET[k], CL.frosty ? (k === 'paint' ? roadFrost(0, 4, 0) : landFrost()) : null, SURFACES[k]); }
  }
  if (c.grip != null && (c.grip !== CL.grip || (c.wet ?? 0) !== CL.wetWas)) {
    CL.wetWas = c.wet ?? 0;
    CL.grip = c.grip;
    const rain = Math.min(1, (1 - c.grip) / WET_LOSS), film = soaked(CL.wetWas) * (1 - CL.uRoadSnow.value);
    for (const [k, q] of Object.entries(SURFACES)) if (!q.wet) WET[k].damp = film; // (loose ground lets it through)
    for (const [k, q] of Object.entries(SURFACES)) WET[k].grip = q.wet ? Math.min(q.grip + (q.wet - q.grip) * rain, c.grip) : q.grip * (k === 'paint' && c.grip < 1 ? 0.83 * c.grip : c.grip);
  }
}
// Snow and ice underfoot (design/physics/132-snow-ice.md). A surface's `frost`: { cover (0-1, how much of it is white or
// frozen), depth (mm), mix: shares of [packed, fresh, slush, ice at -8 °C, ice at -1 °C] }. What that is worth is each tyre's own
// (specs.js SNOW_MU). Its peak slip, and what a slide past it costs, come with it.
const FROST_WIDE = [1.6, 2, 1.4, 1.2, 1.2], FROST_FALL = [0.5, 0, 0.7, 1.8, 2], frosts = new Map();
const frostOf = (cover, depth, fresh, ice = 0) => {
  const air = CL.sky.air, melt = smoothstep3(-2, 2, air), warm = Math.min(1, Math.max(0, (air + 8) / 7)), snow = 1 - ice;
  return { cover, depth, mix: [snow * (1 - melt) * (1 - fresh), snow * (1 - melt) * fresh, snow * melt, ice * (1 - warm), ice * warm] };
};
const snowed = (q, F, plain = q) => {
  q.frost = F && F.cover > 0.01 ? F : undefined; const c = q.frost ? F.cover : 0, over = (a, K) => (a ?? 1) * (1 - c) + c * F.mix.reduce((s, m, n) => s + m * K[n], 0);
  if (!c) { q.wide = plain.wide; q.fall = plain.fall; q.plough = plain.plough; return q; }
  q.wide = over(plain.wide, FROST_WIDE); q.fall = over(plain.fall, FROST_FALL); q.plough = (plain.plough ?? 0) * (1 - c) + c * F.mix[1] * 0.1 * smoothstep3(15, 40, F.depth); return q;
};
// On the road, lat m from the middle, track (0-1) in a wheel track: worn thin there while it snows a little, with the wet road
// showing; packed hard in a blizzard. Deepest along the edges. ice: how much of a sheet of black ice is there.
const packedAt = (R) => smoothstep3(0.5, 0.8, R); // (the shader's too: SNOW_TRACK)
function roadFrost(track, lat, ice) {
  track = Math.round(track * 10); ice = Math.round(ice * CL.ice * 10); const edge = Math.abs(lat) > 3.4 ? 1 : 0, key = (track * 11 + ice) * 2 + edge; let F = frosts.get(key);
  if (F === undefined) {
    const R = CL.uRoadSnow.value, w = track / 10, k = ice / 10, off = smoothstep3(0.04, 0.36, R), cover = off * (1 - w + w * (0.31 + 0.69 * packedAt(R)));
    const all = Math.max(cover, k); F = all > 0.01 ? frostOf(all, R * 60 * ((edge ? 1.8 : 1) * (1 - w) + 0.15 * w), (edge ? 0.6 : 0.25) * (1 - w) + CL.fresh * (0.4 * (1 - w) + 0.15), all > 0 ? Math.max(0, 1 - cover) * k : 0) : null;
    frosts.set(key, F);
  }
  return F;
}
const landFrost = () => { const L = CL.uSnow.value; return frostOf(smoothstep3(0.07, 0.6, L), 90 * L, 0.45 + 0.5 * CL.fresh); }; // (beside it: nobody has driven there)
// Snow lies or it doesn't: whatever faces up enough is white, with a hard edge, in straight-sided patches; as it melts
// the patches draw back, first from what faces the noon sun. On the road (vLat: metres across it) the wheels have worn
// two tracks a lane. High up it lies on steeper ground too (from about 95 m over the sea).
const SNOW_GLSL = /* glsl */ `
  #define SNOW_TONE vec3(0.86, 0.89, 0.95)
  float triW(float x) { return abs(fract(x) * 2.0 - 1.0) * 2.0 - 1.0; }
  float snowOn(vec3 n) {
    if (uSnow < 0.01) return 0.0;
    vec3 w = cameraPosition - (vec4(vViewPosition, 0.0) * viewMatrix).xyz;
    vec2 g = w.xz + vec2(9.0 * triW(w.z * 0.031 + w.x * 0.012), 10.0 * triW(w.x * 0.027 - w.z * 0.0093)); // (bent by slower waves, and more here than there: unbent, the patches fell into a grid on flat sand)
    float p = 0.3 * triW(g.x * 0.071 + g.y * 0.023) + 0.26 * triW(g.y * 0.093 - g.x * 0.041) + 0.2 * triW(g.x * 0.19 + g.y * 0.13 + w.y * 0.11) + 0.24 * triW(w.x * 0.0113 + w.z * 0.0171);
    float q = n.y + 0.24 * p - 0.1 * n.z + 0.26 * smoothstep(0.35, 0.6, n.y) * smoothstep(50.0, 110.0, w.y), line = mix(1.3, 0.42, min(1.0, uSnow * SNOW_K)), a = clamp(fwidth(p) * 0.24, 0.006, 0.12);
    float on = smoothstep(line - a, line + a, q) * smoothstep(0.0, 0.12, uSnow);
    return on SNOW_TRACK;
  }
`;
const SEASON_FRAG = /* glsl */ `
  {
    vec3 wN = normalize((vec4(normal, 0.0) * viewMatrix).xyz);
    vec3 c = diffuseColor.rgb;
    float pink = smoothstep(0.08, 0.2, c.r - c.g) * step(0.25, c.b) * step(c.g * 0.8, c.b);
    float green = smoothstep(0.015, 0.07, c.g - max(c.r, c.b));
    float leafy = green * smoothstep(0.06, 0.16, c.g); // (the dark cedars stay evergreen)
    float l = dot(c, vec3(0.3, 0.59, 0.11));
    vec3 summer = mix(c, vec3(0.07, 0.22, 0.04) * (0.7 + c.g), pink);
    summer = mix(summer, c * vec3(0.85, 1.08, 0.75), green);
    vec3 fall = mix(c, mix(vec3(0.72, 0.09, 0.02), vec3(0.85, 0.38, 0.03), smoothstep(0.5, 0.75, c.g)), pink);
    // momiji: each tree (its own shade of green) turns crimson, orange or gold
    float mh = fract(c.r * 37.0 + c.b * 11.0);
    vec3 momiji = mh < 0.42 ? vec3(0.66, 0.08, 0.04) : mh < 0.78 ? vec3(0.8, 0.32, 0.05) : mh < 0.94 ? vec3(0.78, 0.58, 0.1) : vec3(0.52, 0.38, 0.13); // (the last: grass gone to straw, see coast.js)
    fall = mix(fall, momiji * (0.62 + l * 1.9), leafy * 0.85);
    vec3 winter = mix(c, vec3(0.6, 0.58, 0.58), pink);
    winter = mix(winter, vec3(l) * vec3(0.95, 1.0, 0.9) * 1.15, green * 0.7);
    c = c * uSeason.x + summer * uSeason.y + fall * uSeason.z + winter * uSeason.w;
    c *= 1.0 - 0.45 * WET_DARK;
    c = mix(c, SNOW_TONE, snowOn(wN));
    diffuseColor.rgb = c;
  }
`;
// For what keeps its leaves: no green turns, and what flowered pink is plain green from summer on.
const EVER_FRAG = SEASON_FRAG.replace('float green = ', 'float green = 0.0 * ').replace('vec3 fall = mix(c,', 'vec3 fall = summer, fall0 = mix(c,').replace('vec3 winter = mix(c,', 'vec3 winter = summer, winter0 = mix(c,');
// The wet road's mirror (reflect.js draws it): what's round the road seen faintly in
// it, wobbled a little by ripples, clearer in the puddles (soft patches along the road,
// where the asphalt is darker too); faint looking straight down, a touch more at a
// glancing angle. Fades where the road is off the mirror's plane, and far away.
export const REFL = { tex: { value: null }, mat: { value: new THREE.Matrix4() }, y: { value: 0 }, on: { value: 0 } };
// The puddles are where the tyres find them too (puddleAt below, the same sums in JS):
// a sine-free hash of small whole numbers, so the GPU and JS agree on where each one is.
const PUDDLE_HASH = /* glsl */ `
  float puddleHash(vec2 c) {
    c = c - vec2(97.0, 89.0) * floor(c / vec2(97.0, 89.0));
    float n = c.x * 57.0 + c.y * 113.0;
    float a = n * 0.1031;
    float b = fract(a) * (a + 33.33);
    return fract(b);
  }
  float puddleField(vec2 facet) {
    vec2 q = facet * 0.7 * 0.11, fq = fract(q), iq = floor(q), sq = fq * fq * (3.0 - 2.0 * fq);
    return mix(mix(puddleHash(iq), puddleHash(iq + vec2(1, 0)), sq.x), mix(puddleHash(iq + vec2(0, 1)), puddleHash(iq + vec2(1, 1)), sq.x), sq.y);
  }
`;
const f32 = Math.fround;
function puddleHash(cx, cy) {
  cx -= 97 * Math.floor(cx / 97);
  cy -= 89 * Math.floor(cy / 89);
  const n = f32(f32(cx * 57) + f32(cy * 113));
  const a = f32(n * f32(0.1031));
  const b = f32(f32(a - Math.floor(a)) * f32(a + f32(33.33)));
  return b - Math.floor(b);
}
const smoothstep3 = (e0, e1, x) => { const t = Math.min(1, Math.max(0, (x - e0) / (e1 - e0))); return t * t * (3 - 2 * t); };
// How deep in a puddle (0..1) the road is at world x, z, with the weather as it is now.
export function puddleAt(x, z, wetG = CL.uWet.value * (1 - CL.uRoadSnow.value)) {
  if (wetG <= 0.4) return 0;
  const qx = x * 0.11, qz = z * 0.11, ix = Math.floor(qx), iz = Math.floor(qz);
  const fx = qx - ix, fz = qz - iz, sx = fx * fx * (3 - 2 * fx), sz = fz * fz * (3 - 2 * fz);
  const h0 = puddleHash(ix, iz) + (puddleHash(ix + 1, iz) - puddleHash(ix, iz)) * sx;
  const h1 = puddleHash(ix, iz + 1) + (puddleHash(ix + 1, iz + 1) - puddleHash(ix, iz + 1)) * sx;
  return smoothstep3(0.5, 0.72, h0 + (h1 - h0) * sz) * smoothstep3(0.4, 0.9, wetG);
}
// Are the wheels' own tracks there (0-1), lat m from the middle? The same sums as the shader's worn().
function wornAt(x, z, lat) {
  const y = 0.5 * (x + z), f = (v) => Math.abs((v - Math.floor(v)) * 2 - 1), a = Math.abs(lat);
  return a < 0.05 ? 0 : 1 - smoothstep3(0.2, 0.28, Math.min(Math.abs(a - 1.45), Math.abs(a - 3.05)) + 0.07 * (f(y * 0.31) + f(y * 0.83 + 0.3) - 1));
}
// The wet road at a spot: its grip at 60 km/h, how soaked it is (damp, 0-1) and how deep it stands (pool, mm). What that is
// worth at the speed you go, and on what tyres, is drive.js's. Same name: HUD and sound treat it as asphalt.
const RUT = 0.015; // m, a snow rut at its deepest
const POOL_MM = 7, wetRoads = new Map();
function wetRoad(x, z, lat, ice = 0) {
  const all = CL.uWet.value, dry = 1 - CL.uRoadSnow.value, track = all === CL.uWetT.value && !CL.frosty ? 0 : wornAt(x, z, lat), w = all + (CL.uWetT.value - all) * track;
  const F = CL.frosty ? roadFrost(track, lat, ice) : null, fk = F ? 1 + (Math.round(track * 10) * 11 + Math.round(ice * CL.ice * 10)) * 2 + (Math.abs(lat) > 3.4 ? 1 : 0) : 0;
  const base = Math.round((CL.grip + WET_LOSS * soaked(all)) * 200), n = Math.round(w * 20), k = Math.round(puddleAt(x, z, w * dry) * 10), key = ((base * 21 + n) * 11 + k) * 250 + fk;
  let q = wetRoads.get(key);
  if (!q) {
    if (wetRoads.size > 3000) wetRoads.clear();
    wetRoads.set(key, q = { ...SURFACES.asphalt, grip: Math.max(0.3, base / 200 - WET_LOSS * soaked(n / 20)), damp: soaked(n / 20), pool: (POOL_MM * k) / 10 }); if (F) snowed(q, F, SURFACES.asphalt);
  }
  q.damp = soaked(n / 20) * dry; return q;
}
const WET_FRAG = /* glsl */ `
  {
    float wetG = WET_HERE * (1.0 - uSnow);
    if (wetG > 0.01) {
      // (the same field as puddleAt, read at the corners of 0.7 m facets and laid flat between them: straight-edged
      // pools, a damp rim round each)
      vec2 fc = vWetP / 0.7, fi = floor(fc), ff = fc - fi;
      float up = step(ff.x, ff.y);
      float fa = puddleField(fi), fb = puddleField(fi + vec2(1.0)), fd = puddleField(fi + vec2(1.0 - up, up));
      float lie = up > 0.5 ? fa + (fd - fa) * ff.y + (fb - fd) * ff.x : fa + (fd - fa) * ff.x + (fb - fd) * ff.y;
      float aa = fwidth(vWetP.x) + fwidth(vWetP.y); aa = clamp(aa * 0.05, 0.004, 0.11);
      float puddle = (0.35 * smoothstep(0.55 - aa, 0.55 + aa, lie) + 0.65 * smoothstep(0.61 - aa, 0.61 + aa, lie)) * smoothstep(0.4, 0.9, wetG);
      outgoingLight *= 1.0 - (0.12 + 0.2 * puddle) * wetG;
      // Where drops strike: small six-sided rings that open and go, near the car.
      float nigh = length(vViewPosition);
      if (uRain > 0.03 && nigh < 26.0) {
        vec2 rc = vWetP / 0.42, ri = floor(rc); float rh = puddleHash(ri), rt = uTime * 2.6 + rh * 17.0, rn = floor(rt), rk = fract(rt), rg = puddleHash(ri + rn * vec2(3.0, 7.0));
        if (rg < 0.55 * uRain) {
          vec2 e = abs(rc - ri - 0.3 - 0.4 * vec2(fract(rg * 91.0), fract(rg * 57.0))); float hx = max(e.x * 0.866 + e.y * 0.5, e.y), rr = 0.04 + 0.17 * rk, aw = fwidth(rc.x) + fwidth(rc.y);
          outgoingLight += (1.0 - smoothstep(0.02, 0.02 + aw + 0.01, abs(hx - rr))) * (1.0 - rk) * (min(0.1, 0.012 + 1.3 * outgoingLight.g) + 0.25 * outgoingLight) * (1.0 + puddle) * (1.0 - smoothstep(8.0, 26.0, nigh)) * 0.75;
        }
      }
      if (uReflOn > 0.01 && vReflP.w > 0.0) {
        vec3 Vw = normalize(vViewPosition);
        float fres = pow(1.0 - clamp(dot(normalize(normal), Vw), 0.0, 1.0), 2.0);
        vec2 rip = vec2(sin(vWetP.x * 3.1 + vWetP.y * 1.7), sin(vWetP.y * 2.9 - vWetP.x * 1.3)) * 0.004 * (1.0 - 0.7 * puddle);
        vec2 ruv = vReflP.xy / vReflP.w + rip;
        vec3 refl = texture2D(uReflTex, ruv).rgb;
        // (140 m: reflect.js FADE culls by it)
        float fade = (1.0 - smoothstep(0.4, 2.0, abs(vWorldY - uReflY))) * (1.0 - smoothstep(60.0, 140.0, length(vViewPosition)));
        fade *= step(0.0, ruv.x) * step(ruv.x, 1.0) * smoothstep(0.0, 0.14, ruv.y) * step(ruv.y, 1.0); // (eased out at the mirror's foot: on a slope it ends short of the car)
        float k = uReflOn * wetG * fade * (0.03 + 0.12 * fres + (0.24 + 0.1 * fres) * puddle); // (damp road: a sheen; the pools: a mirror)
        outgoingLight = mix(outgoingLight, refl, clamp(k, 0.0, 0.45));
      }
    }
  }
`;
// road: true (the road: its own wet and snow), 'dry' (the road under a tunnel's roof), 'evergreen' (leaves that keep
// their green: cedar, bamboo, pine, clipped hedges), or
// false (the land and everything on it).
function addSeason(mat, road = false) {
  const prev = mat.onBeforeCompile;
  mat.onBeforeCompile = (shader, r) => {
    prev?.call(mat, shader, r);
    shader.uniforms.uSeason = CL.uSeason;
    const onRoad = road === true || road === 'dry';
    shader.uniforms.uSnow = road === 'dry' ? CL.uZero : onRoad ? CL.uRoadSnow : CL.uSnow;
    shader.uniforms.uWet = road === 'dry' ? CL.uZero : onRoad ? CL.uWet : CL.uWetLand;
    const snow = SNOW_GLSL.replace('SNOW_K', road === true ? '1.7' : '1.0').replace('SNOW_TRACK', road === true ? '* (1.0 - 0.86 * worn() * (1.0 - 0.75 * smoothstep(0.5, 0.8, uSnow)))' : '').replace('0.86, 0.89, 0.95', road === true ? '0.74, 0.77, 0.82' : '0.86, 0.89, 0.95');
    shader.fragmentShader = shader.fragmentShader.replace('void main() {', `${road === true ? 'varying float vLat; varying vec2 vWetP;\nfloat worn() { float y = 0.5 * (vWetP.x + vWetP.y), k = 0.07 * (abs(fract(y * 0.31) * 2.0 - 1.0) + abs(fract(y * 0.83 + 0.3) * 2.0 - 1.0) - 1.0), d = min(abs(abs(vLat) - 1.45), abs(abs(vLat) - 3.05)) + k, a = fwidth(vLat) + 0.02; return abs(vLat) < 0.05 ? 0.0 : 1.0 - smoothstep(0.24 - a, 0.24 + a, d); }\n' : ''}${snow}\nvoid main() {`);
    if (road === true) shader.uniforms.uWetT = CL.uWetT;
    shader.fragmentShader = `uniform vec4 uSeason; uniform float uSnow; uniform float uWet;\n#define WET_HERE ${road === true ? 'mix(uWet, uWetT, worn())\n#define WET_DARK (1.0 - exp(-4.0 * WET_HERE))\nuniform float uWetT;' : 'uWet\n#define WET_DARK uWet'}\n` // (WET_DARK: asphalt stays dark until it is all but dry, as its grip stays low: soaked())
      + shader.fragmentShader.replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>\n${road === 'evergreen' ? EVER_FRAG : SEASON_FRAG}`);
    if (road === true) {
      Object.assign(shader.uniforms, { uRain: CL.uRain, uTime: CL.uTime, uReflTex: REFL.tex, uReflMat: REFL.mat, uReflY: REFL.y, uReflOn: REFL.on });
      shader.vertexShader = 'attribute float lat; varying float vLat; uniform mat4 uReflMat; varying vec2 vWetP; varying vec4 vReflP; varying float vWorldY;\n' + shader.vertexShader.replace('#include <worldpos_vertex>',
        '#include <worldpos_vertex>\n  { vec4 wp = modelMatrix * vec4(transformed, 1.0); vWetP = wp.xz; vLat = lat; vWorldY = wp.y; vReflP = uReflMat * wp; }');
      shader.fragmentShader = 'uniform sampler2D uReflTex; uniform float uReflY, uReflOn, uRain, uTime; varying vec4 vReflP; varying float vWorldY;\n'
        + shader.fragmentShader.replace('#include <opaque_fragment>', `${WET_FRAG}\n#include <opaque_fragment>`).replace('void main() {', `${PUDDLE_HASH}\nvoid main() {`);
    }
  };
  const key = mat.customProgramCacheKey?.call(mat) ?? '';
  mat.customProgramCacheKey = () => key + (road === 'dry' ? '|seasonDry' : road === 'evergreen' ? '|seasonEver' : road ? '|seasonRoad' : '|season');
  mat.needsUpdate = true;
  return mat;
}
// The same road with ruts in it (dirt.js): attribute rut = (how much a wheel track, how deep in a puddle).
function addRuts(mat) {
  const prev = mat.onBeforeCompile, key = mat.customProgramCacheKey();
  mat.onBeforeCompile = (shader, r) => {
    prev.call(mat, shader, r);
    shader.vertexShader = 'attribute vec2 rut; varying vec2 vRut;\n' + shader.vertexShader.replace('#include <worldpos_vertex>', '#include <worldpos_vertex>\n  vRut = rut;');
    shader.fragmentShader = 'varying vec2 vRut;\n' + shader.fragmentShader
      .replace('#define WET_HERE mix(uWet, uWetT, worn())', '#define WET_HERE uWet')
      .replace('snowOn(wN)', 'snowOn(wN) * (1.0 - 0.8 * smoothstep(0.35, 0.65, vRut.x))')
      .replace('outgoingLight *= 1.0 - (0.12', 'puddle = max(0.45 * puddle, smoothstep(0.5, 0.56, vRut.y) * smoothstep(0.4, 0.9, wetG));\n      outgoingLight *= 1.0 - (0.12');
  };
  mat.customProgramCacheKey = () => key + '|ruts';
}
const SUN = SUN_DIR;
// The trees' leaves (trees.js): no darker, or their shaded facets stay green in autumn; the cherries nearly white, but
// pink enough for SEASON_FRAG to know them.
const BROADLEAF = [0x4f7c3a, 0x5a8540, 0x48753c, 0x68913f, 0x568043, 0x769a48], BLOSSOM = [0xf3d3de, 0xf5dae3, 0xefc9d6], SUGI = [0x2c5240, 0x2f5a3e, 0x294a38, 0x355c3c];

// ---- the centre line ----
// style 'drift' (drift races): bend after bend, tighter and turning further, short
// straights between, no lay-bys; tunnels and bridges as usual.
// Regions: now and then a stretch between two tunnels (or bridges) is a small mountain
// town (houses and a konbini behind block walls, both sides) or a farming village out on
// a flat plain (old houses among the rice paddies). Their roads are gentler.
export const TOWN_NAMES = ['HINOKI-MACHI', 'KAWABE-MACHI', 'TAKASE-MACHI', 'ISHIZAKA-MACHI', 'MOMIJI-MACHI', 'SAKAI-MACHI', 'YUZAWA-MACHI'];
export const CITY_NAMES = ['AKARI-CHO', 'HOSHINO-KU', 'YOZORA-CHO', 'KANDA-BASHI', 'SAKURADA-KU', 'TSUKI-MACHI'];
export const OLD_NAMES = ['MIYAKO-ZAKA', 'SHIRAKABE-CHO', 'KOGANE-MACHI', 'HANAZONO-KYO', 'AKANE-KYO'];
export const HARBOUR_NAMES = ['ISOBE-KO', 'URASHIMA-KO', 'KAMOME-KO', 'SHIOYA-KO', 'AJIRO-KO', 'NAGIHAMA-KO'];
export const FREEWAY_NAMES = ['WANGAN LINE', 'BAYSIDE EXPRESSWAY', 'MINATO LOOP', 'TOKO LINE', 'KAIGAN EXPRESSWAY'];
export const CAUSEWAY_NAMES = ['SHIOKAZE-MICHI', 'NAGISA-DORI', 'AONAMI-KAIDO', 'UMIBE-MICHI', 'SHIONO-DORI'];
export const FOREST_NAMES = ['SUGI-RINDO', 'KOKE-RINDO', 'MOMI-RINDO', 'KASHI-RINDO', 'SHIDA-RINDO'];
export const INDUSTRY_NAMES = ['KAIHIN-KOGYO', 'MINAMI-KOMBINATO', 'HAMA-KOGYO', 'SEIREN-JO', 'KITA-UMEDATE'];
export const TEA_NAMES = ['CHABATAKE-DAI', 'MIDORI-NO-OKA', 'KAORI-HARA', 'SHINCHA-ZAKA', 'WAKABA-DAI'];
export const PORT_NAMES = ['HIGASHI-FUTO', 'MINATO-FUTO', 'KAIUN-FUTO', 'OKINO-FUTO', 'SEIRYU-FUTO'];
export const BOULEVARD_NAMES = ['QUEENS PARADE', 'ALBION TERRACE', 'WELLINGTON PARADE', 'MARLBOROUGH ROW', 'KINGSWAY', 'REGENCY CRESCENT'];
export const COTSWOLD_NAMES = ['ASHCOMBE', 'NETHERWOLD', 'LITTLE BRAMPTON', 'COLNWICK', 'UPPER HAYLE'];
export const MOOR_NAMES = ['HAWKSDALE PASS', 'GREYMIRE FELL', 'WINDY NAB', 'HOLLINS PASS', 'BLACKSIKE MOOR'];
export const MILL_NAMES = ['SOOTHILL VALLEY', 'CLOUGHDEN', 'WEIRBRIDGE', 'BLACKSHAW MILLS', 'HARROWDEN LOCKS'];
export const HOLLOW_NAMES = ['HARTSTONGUE LANE', 'BADGER HOLLOW', 'BEECHEN HANGER', 'DIMMOCK LANE', 'FERNHILL HOLLOW'];
export const MARKET_NAMES = ['LEDWARDINE', 'TEMBRIDGE', 'WYRELOW', 'CLEOMARKET', 'ARDENBURY'];
export const LAKE_NAMES = ['ELDERMERE', 'HOLLINWATER', 'BIRKMERE', 'SKELWATER', 'THORNMERE'];
export const TSUJI_NAMES = ['JIZO-TSUJI', 'YANAGI-TSUJI', 'TORII-TSUJI', 'SUZUKAKE-TSUJI', 'MATSUBA-TSUJI'], CROSS_NAMES = ['HOLLY CROSS', 'TINKERS CROSS', 'WHEATSHEAF CROSS', 'OLD GALLOWS CROSS', 'FOUR ELMS'];
export const FRONT_NAMES = ['PROMENADE DES PALMES', 'BOULEVARD DU MIDI', 'QUAI DES MIMOSAS', 'PROMENADE DU LARGE']; // (the Riviera's shore road)
export const QUAY_NAMES = ['PARALIA', 'AKTI MIAOULI', 'PALIO LIMANI', 'AKTI THALASSA']; // (Greece's)
export const HIGH_NAMES = ['COL DE LA SERRE', 'CAMP DES AIGLES', 'LES CASERNES', 'PENTE NOIRE', 'BERGERIE HAUTE']; // (invented too)
export const FIR_NAMES = ['COL DE MALAVENTE', 'BOIS NOIR', 'LES GRANDS SAPINS', 'LACETS DU LOUP', 'FORÊT DE L’OURSIÈRE']; // (invented too)
export const CLUE_NAMES = ['GORGES ROUGES', 'CLUE DE L’AIGLE', 'PONT DU VERTIGE', 'LA TÊTE ROUGE', 'GORGES DU CIEL']; // (invented too)
export const RIM_NAMES = ['ASPROVRACHOS', 'ANO MERIA', 'KALDERA', 'PSILI ANEMI', 'MAVRO KYMA']; // (invented, like the rest)
export const SLATE_NAMES = ['ANO PETRADES', 'KAMARA', 'PLATANIA', 'VRYSOCHORI', 'MESO PYRGOS'];
export const VIGNE_NAMES = ['LA RIBAUDE', 'LES RESTAGNES', 'VALCROS', 'LA BASTIDE ROUSSE', 'COSTEBELLE'], CROISEE_NAMES = ['LES QUATRE CHEMINS', 'CROIX DES VIGNES', 'LE PLAN', 'LES PLATANES', 'SAINT-AUBAIN'];
export const OLIVE_NAMES = ['ELAIOCHORI', 'KATO AMMOS', 'LIOFYTO', 'AGIA THALASSA', 'PERIVOLIA'], STAVRI_NAMES = ['STAVRODROMI', 'TRIA PLATANIA', 'PALIA LIOTRIVIA', 'KAMINIA', 'AGIOS STAVROS'];
export const RUIN_NAMES = ['ELAIONAS', 'KASTRINO', 'PETRINI PYLI', 'ANO KRISSA', 'STYLARIA'];
export const PILLAR_NAMES = ['PETROSTYLA', 'ANO VRACHOS', 'KASTRAKIA', 'MAVRI SPILIA', 'AETOFOLIA'];
export const MANI_NAMES = ['PYRGOKORFI', 'ANO PYRGOS', 'PETROVOUNI', 'KATO MOURTZA', 'SKOTINO KAVO'];
export const PERCHE_NAMES = ['VILLAGE DU ROC', 'COL DES OLIVIERS', 'SAINTE ROSALINE', 'HAUTE ROCHE', 'LES RESTANQUES']; // (invented, like the rest)
export const CORNICHE_NAMES = ['CORNICHE ROUGE', 'CAP VERMEIL', 'CALANQUE DES PINS', 'ROCHE FAUVE', 'POINTE BRULANTE'];
export const COVE_NAMES = ['PENHALLOW COVE', 'PORTH TREEN', 'CARRICK QUAY', 'TREWIDDEN COVE', 'PORTH KERRIS'];
export const GORGE_NAMES = ['RAVENSCAR GORGE', 'YEWDALE GORGE', 'HOLLOW SCAR', 'WHITEBEAM COMBE', 'JACKDAW GORGE'];
export const DOWNS_NAMES = ['WHITECLIFF DOWN', 'HARROW DOWN', 'SEVEN BROWS', 'SKYLARK HILL', 'COOMBE BEACON'];
export const SHORE_NAMES = ['THE SEA WALL', 'MARINE PARADE', 'THE ESPLANADE', 'SHINGLE ROAD'];
export const VILLAGE_NAMES = ['TANAKA-MURA', 'ODA-MURA', 'KITANO-MURA', 'MIZUHO-MURA', 'SASABE-MURA', 'NOGI-MURA', 'HATANO-MURA'];
// The road forgets (design/world/160-living-road.md): cut(d, c) drops everything past sample c on one side (d: -1 behind, 1 ahead), always just
// outside a tunnel far from every camera. What grows there afterwards is another road: each cut has a number of its own (its era), and all
// that is drawn by lot for a stretch grown since then is drawn with it. Era 0 is the road as the seed first gives it. Which country
// a stretch lies in goes by its number alone, so there is still a shore road between any two. The same cuts give the same road again (past).
function makePath(seed, style = 'coast', countries = null) {
  const drift = style === 'drift', realms = createRealms({ drift, countries });
  const eras = new Map(), side = { [-1]: { st: -Infinity, n: 0 }, 1: { st: Infinity, n: 0 } }, past = []; // (the kept stretches' own; what grows past either end)
  const era = (st) => eras.get(st) ?? (st <= side[-1].st ? side[-1].n : st >= side[1].st ? side[1].n : 0);
  const seedOf = (st) => { const n = era(st); return n ? (seed + n * 1000003) | 0 : seed; };
  const mix = (a) => { a = Math.imul(a ^ (a >>> 16), 0x45d9f3b); a = Math.imul(a ^ (a >>> 16), 0x45d9f3b); return ((a ^ (a >>> 16)) >>> 0) / 4294967296; };
  // A harbour (a fishing port) or a port (container terminal and shipyard): the road comes
  // down to the water there (elevation's dip), so never right next to the start.
  const pick = (st, n = era(st)) => {
    const u = mix(((n ? (seed + n * 1000003) | 0 : seed) * 7919 + st * 104729 + 31) | 0);
    return u < 0.18 ? 'town' : u < 0.32 ? 'village' : u < 0.39 ? 'tea' : Math.abs(st) < 2 && !n ? null : u < 0.46 ? 'harbour' : u < 0.52 ? 'port' : u < 0.58 ? 'causeway' : u < 0.66 ? 'forest' : u < 0.72 ? 'industry' : u < 0.82 ? 'freeway' : null;
  };
  // Countries, in runs of RB stretches, a shore road between each and the next (realms.js).
  const { RB, pos: realmPos, isShore } = realms, realmOf = (st) => realms.of(st).id;
  // England: a town first thing off the shore road at either end; between them the country, five places a visit, dealt two
  // visits at a time: the stone village in both, every other kind once, and one of them, each in its turn, twice (once in each).
  // So a kind is never away for more than two visits. Each hand is laid so that the village never lies against the first town.
  const WILD = ['moor', 'downs', 'mill', 'gorge', 'holloway', 'cove', 'lake'], VILLAGE = 'cotswold';
  const hands = new Map();
  function hand(v, seed, key = `${v}:${seed}`) {
    let h = hands.get(key); if (h) return h;
    const n = RB - 3, two = Math.floor(v / 2), deal = (L, salt) => { const c = L.slice(); for (let k = c.length - 1; k > 0; k--) { const q = Math.floor(mix((seed * 6131 + salt * 92821 + k * 7349 + 77) | 0) * (k + 1)); [c[k], c[q]] = [c[q], c[k]]; } return c; };
    const turn = deal(WILD, 5000 + Math.floor(two / WILD.length)), twice = turn[((two % WILD.length) + WILD.length) % WILD.length], rest = deal(WILD.filter((k) => k !== twice), two * 2);
    h = deal([VILLAGE, twice, ...(v & 1 ? rest.slice(n - 2) : rest.slice(0, n - 2))], 900000 + v);
    if (h[0] === VILLAGE) { const q = 1 + Math.floor(mix((seed * 4241 + v * 51749 + 13) | 0) * (n - 1)); [h[0], h[q]] = [h[q], h[0]]; }
    hands.set(key, h); return h;
  }
  const laneFlip = (st) => mix((seedOf(st) * 733 + st * 9176 + 41) | 0) < 0.5; // (a sunken lane laid the other way round: holloway.js)
  const coveFlip = (st) => mix((seedOf(st) * 911 + st * 6563 + 17) | 0) < 0.5, coves = new Map(); // (a fishing cove, the other way round; st → { flip, knots: [[sample, m above the sea] …], quay: [a, b] }: cove.js; a market town's too: market.js)
  // (each visit's other town: a half-timbered one, its low end by the shore road, so it is climbed on the way in or run down on the way out)
  const marketFirst = (st) => mix((seed * 577 + realms.run(st) * 8513 + 29) | 0) < 0.5;
  const pickE = (st) => { const p = realmPos(st); return p === 0 || p === RB - 2 ? ((p === 0) === marketFirst(st) ? 'market' : 'boulevard') : hand(realms.visit(st, 'england'), seed)[p - 1]; };
  // The Riviera's: the red coast at either end, off the shore road; between them the hills behind it and the vineyards by the sea, each once. The high pass is never next to
  // the coast: from the sea it is up through something first. The vineyards are the open road, where it forks or is crossed, so they never come last (as Greece's olive hills).
  const INLAND = ['perche', 'clue', 'firs', 'alpe', 'vignes'], tours = new Map();
  function tour(v) {
    let h = tours.get(v); if (h) return h; const L = INLAND, n = L.length;
    for (let t = 0; t < 60; t++) { h = L.slice(); for (let k = n - 1; k > 0; k--) { const q = Math.floor(mix((seed * 5347 + Math.floor(v * 64) * 60493 + t * 15731 + k * 7349 + 101) | 0) * (k + 1)); [h[k], h[q]] = [h[q], h[k]]; } if (h[0] !== 'alpe' && h[n - 1] !== 'alpe' && h[n - 1] !== 'vignes') break; }
    tours.set(v, h); return h;
  }
  const pickR = (st) => { const p = realmPos(st); return st === 0 ? null : p === 0 || p === RB - 2 ? 'corniche' : tour(realms.visit(st, 'riviera'))[p - 1]; };
  // Greece's: the white rim at either end, off the shore road; between them the other five places, each once. The olive hills are the country's open road, where it forks
  // or is crossed, so they never come last: an arm must have room for a place of its own before the rim.
  const HELLAS = ['mani', 'pillars', 'ruins', 'slate', 'olives'], odysseys = new Map();
  function odyssey(v) {
    let h = odysseys.get(v); if (h) return h; const n = HELLAS.length;
    for (let t = 0; t < 60; t++) { h = HELLAS.slice(); for (let k = n - 1; k > 0; k--) { const q = Math.floor(mix((seed * 6857 + Math.floor(v * 64) * 48271 + t * 15731 + k * 7349 + 211) | 0) * (k + 1)); [h[k], h[q]] = [h[q], h[k]]; } if (h[n - 1] !== 'olives') break; }
    odysseys.set(v, h); return h;
  }
  const pickG = (st) => { const p = realmPos(st); return st === 0 ? null : p === 0 || p === RB - 2 ? 'rim' : odyssey(realms.visit(st, 'greece'))[p - 1]; };
  // Grown again (era > 0): a visit's places from a hand of their own, none that this visit has already, none like its neighbour, and nothing with its own
  // heights against a kept market town that was built to meet the open country. All of a side's kinds are one chain from where it began, worked out from
  // what was put down there and then (had: the visit's kinds so far; near, high: its last neighbour): asked for from the road as it lies, they would
  // depend on what else had been cut, or laid, by the time they were asked, and a friend's road be another one.
  const inVisit = (s, st) => realmPos(s) > 0 && realmPos(s) < RB - 2 && Math.abs(s - st) < RB;
  function chained(e, d, st) {
    for (let q = e.from; (st - q) * d >= 0; q += d) if (!e.chain.has(q)) e.chain.set(q, isShore(q) ? 'shore' : link(e, d, q));
    return e.chain.get(st);
  }
  function link(e, d, st) {
    const first = st === e.from, near = first ? e.near : e.chain.get(st - d);
    const at = realmOf(st); if (at === 'riviera' || at === 'greece') return linkG(e, d, st, at); if (at !== 'england') return at !== 'japan' || (near && !isShore(st - d)) ? null : pick(st, e.n);
    const p = realmPos(st); if (p === 0 || p === RB - 2) return pickE(st);
    const had = new Set(inVisit(e.from, st) || first ? e.had : []); for (let s = st - d; inVisit(s, st) && (s - e.from) * d >= 0; s -= d) had.add(e.chain.get(s));
    const h = hand(realms.visit(st, 'england'), (seed + e.n * 1000003) | 0), fits = (k) => k !== near && !(p === 1 && k === VILLAGE) && !(first && e.high && ['cove', 'lake'].includes(k)), L = h.map((_, n) => h[(p - 1 + n) % h.length]);
    return L.find((k) => fits(k) && !had.has(k)) ?? L.find(fits);
  }
  // Greece's and the Riviera's: the visit's own order, from where the road is, less what it has had.
  function linkG(e, d, st, at) {
    const sea = at === 'riviera', p = realmPos(st); if (p === 0 || p === RB - 2) return (sea ? pickR : pickG)(st); const near = st === e.from ? e.near : e.chain.get(st - d);
    const had = new Set(inVisit(e.from, st) || st === e.from ? e.had : []); for (let s = st - d; inVisit(s, st) && (s - e.from) * d >= 0; s -= d) had.add(e.chain.get(s));
    const h = (sea ? tour : odyssey)(realms.visit(st, at)), L = h.map((_, n) => h[(p - 1 + n) % h.length]), fits = (k) => k !== near && !((k === 'olives' || k === 'vignes') && had.has(k));
    return L.find((k) => fits(k) && !had.has(k)) ?? L.find(fits);
  }
  const regrown = (st) => { const d = st >= side[1].st ? 1 : -1; return chained(side[d], d, st); };
  // (never two in a row: the road between is the mountains again)
  const marketFlip = (st) => realmPos(st) !== 0, marketTop = (st) => (['cove', 'lake'].includes(regionOf(marketFlip(st) ? st - 1 : st + 1)) ? 37 : MARKET_HIGH);
  // m above the sea at either end (in index order) of a stretch whose road has heights of its own
  const ends = new Map(), regs = new Map(); // (of the stretches kept at a cut; what each stretch is, once asked)
  const endsOf = (st) => ends.get(st) ?? endsNow(st), endsNow = (st) => { const k = regionOf(st); return k === 'cove' ? [37, 37] : k === 'lake' ? [LAKE_END, LAKE_END] : k === 'corniche' ? [RED_END, RED_END] : k === 'perche' ? [PER_END, PER_END] : k === 'rim' ? [RIM_END, RIM_END] : k === 'mani' ? [MANI_END, MANI_END] : k === 'pillars' ? [PILLAR_END, PILLAR_END] : k === 'ruins' ? [RUIN_END, RUIN_END] : k === 'slate' ? [SLATE_END, SLATE_END] : k === 'olives' || k === 'stavri' ? [OLIVE_END, OLIVE_END] : k === 'vignes' || k === 'croisee' ? [VINE_END, VINE_END] : k === 'clue' ? [GORGE_END, GORGE_END] : k === 'firs' ? [FIR_END, FIR_END] : k === 'alpe' ? [HIGH_END, HIGH_END] : k === 'market' ? (marketFlip(st) ? [marketTop(st), MARKET_LOW] : [MARKET_LOW, marketTop(st)]) : null; };
  const regionOf = (st) => { let k = regs.get(st); if (k === undefined) regs.set(st, k = regionNow(st)); return k; };
  const regionNow = (st) => {
    if (drift || (st === 0 && !era(0))) return null;
    if (isShore(st)) return 'shore';
    const f = forks.find((q) => q.st + 1 === st || (q.x && (q.st === st || q.st - 1 === st))); if (f) return st > f.st ? beyond(f, st) : st < f.st ? before(f, st) : f.kind;
    if (era(st)) return regrown(st);
    if (realmOf(st) === 'england') return pickE(st);
    if (realmOf(st) === 'riviera') return pickR(st);
    if (realmOf(st) === 'greece') return pickG(st);
    if (realmOf(st) !== 'japan') return null; // (a country with no places of its own yet)
    return isShore(st - 1) ? pick(st) : pick(st - 1) ? null : pick(st);
  };
  // About 60% of the towns are a city instead: blocks of buildings and 90° crank corners;
  // half of those an old capital (古都): palace halls, pagodas, wooden townhouses.
  const cityOf = (st) => regionOf(st) === 'town' && mix((seedOf(st) * 31 + st * 7177 + 5) | 0) < 0.6;
  const oldOf = (st) => cityOf(st) && mix((Math.floor(mix((seedOf(st) * 53 + st * 3391 + 11) | 0) * 4294967296) ^ 0x5bd1e995) | 0) < 0.5; // (hashed twice: once clusters)
  // st, bl: which stretch of road a sample is on (stretches are the roads between
  // tunnels, numbered from 0 at the start, up ahead and down behind) and, inside a tunnel,
  // how far through it the sample is, 0 → 1 in index order: the land changes there.
  const forks = []; // (Forks, below)
  const up = [{ x: 0, z: 0, h: 0, k: 0, tun: -1, br: -1, lay: 0, st: 0, bl: 0 }], down = [];
  let base = 0; // (up[0] is this sample; down[0] the one before it)
  const tunnels = [];  // { a, b, name }: first and last sample
  const bridges = [];  // { a, b, kind }: first and last sample over the ravine or river
  const laybys = [];   // first sample of each lay-by's 33
  const wides = [];    // the wide stretches: { st, kind, a, b } (first and last sample, tapers and all)
  const pullins = [];  // England's, on a moor road's straights: { first, n, D } (its first sample, how many, how deep: m)
  const RUN = 250; // (samples: no stretch is shorter. A bridge right after a tunnel left a 60 m moor between a lake and a town 11 m lower: a wall in the road)
  const gen = (d) => ({ d, n: 0, rand: random(seed * 7919 + (d > 0 ? 13 : 977)), sinceTun: 140, sinceBr: 200, sinceLay: 60, sincePull: 90, first: true, st: 0 });
  const gens = { 1: gen(1), [-1]: gen(-1) };
  const last = (d) => (d > 0 ? (up.length ? [up[up.length - 1], base + up.length - 1] : [down[0], base - 1]) : down.length ? [down[down.length - 1], base - down.length] : [up[0], base]);
  function push(d, k, tun, lay, st, bl, br = -1, wd = 0, wk = null) {
    const [s, i] = last(d);
    const h = s.h + (d * (s.k + k) * DS) / 2;
    const hm = (s.h + h) / 2;
    const n = { x: s.x + d * DS * Math.sin(hm), z: s.z + d * DS * Math.cos(hm), h, k, tun, br, lay, st, bl };
    if (wk) { n.lm = lay; n.wd = wd; n.wk = wk; } // (wide: as much further out on both sides; wd: how far out of its taper)
    (d > 0 ? up : down).push(n);
    return i + d;
  }
  function grow(d) {
    const g = gens[d], r = g.rand;
    const [s] = last(d);
    const seg = []; // [k, tunnel, lay-by shift]; k in the order the samples are laid (d)
    const straight = (n, st) => { for (let j = 0; j < n; j++) seg.push([0, -1, 0, st]); };
    // A bend that changes the heading by dh (in the order laid), radius R at its tightest,
    // the curvature eased in and out over a third of R or so.
    const bend = (dh, R) => {
      const sg = d * Math.sign(dh), a = Math.abs(dh);
      let kk = 1 / R;
      const nr = Math.max(3, Math.min(12, Math.round((R * 0.35) / DS)));
      if (a < kk * DS * nr) kk = a / (DS * nr);
      const nc = Math.max(0, Math.round((a - kk * DS * nr) / (kk * DS)));
      for (let j = 0; j < nr; j++) seg.push([(sg * kk * (j + 0.5)) / nr, -1, 0]);
      for (let j = 0; j < nc; j++) seg.push([sg * kk, -1, 0]);
      for (let j = nr - 1; j >= 0; j--) seg.push([(sg * kk * (j + 0.5)) / nr, -1, 0]);
    };
    let tunnel = null, bridge = null, lay = false;
    const reg = regionOf(g.st); // (a town or a village: gentler, and over in a km or so)
    const tame = reg === 'forest' || reg === 'moor' || reg === 'gorge' || reg === 'holloway' || reg === 'cove' || reg === 'market' || reg === 'lake' || reg === 'corniche' || reg === 'perche' || reg === 'rim' || reg === 'mani' || reg === 'pillars' || reg === 'ruins' || reg === 'slate' || reg === 'olives' || reg === 'vignes' || reg === 'clue' || reg === 'firs' || reg === 'alpe' || reg === 'freeway' ? null : reg; // (a forest track, a moor pass: wind like the mountain road)
    const low = reg === 'harbour' || reg === 'port' || reg === 'causeway' || reg === 'industry' || reg === 'shore'; // (down by the water: long, nearly straight, no bridges)
    const shore = reg === 'shore'; // (the shore road: longer than the land streams ahead, so the next realm is out of sight from either end)
    const open = reg === 'downs'; // (fast: long sweeps and straights)
    const vale = reg === 'mill'; // (a valley's own road: easy bends, straights by the water)
    const deep = reg === 'gorge'; // (a bend every 80 m or so, one way and then the other)
    const lane = reg === 'holloway'; // (a sunken lane, then a wood: bends one after another, one of them tight)
    const cove = reg === 'cove'; // (down to a harbour and up again: a road laid out in one go, cove.js)
    const free = reg === 'freeway'; // (three lanes each way, laid out in one go: lanes.js)
    const mart = reg === 'market' || reg === 'lake' || reg === 'corniche' || reg === 'perche' || reg === 'rim' || reg === 'mani' || reg === 'pillars' || reg === 'ruins' || reg === 'slate' || reg === 'olives' || reg === 'vignes' || reg === 'clue' || reg === 'firs' || reg === 'alpe'; // (a town street, a lakeside, laid out in one go too: market.js, lake.js)
    const long = free || cove || mart || lane || deep || vale || low || reg === 'forest' || reg === 'tea' || open; // (and runs on for a couple of km: no bridge, the next tunnel far off)
    if (g.first) { g.first = false; straight(d > 0 ? 40 : 30); }
    else {
      const u = r(), held = !mart && g.after === g.st && Math.min(g.sinceTun, g.sinceBr) < 440, grand = g.avenue !== g.st && cityOf(g.st) && !oldOf(g.st); // (grand: a modern city whose avenue is still to come) // (just past a fork: what comes next may lie by the sea, and the road eases down to it from 420 samples off)
      if (held && !cityOf(g.st) && !free) { const to = THREE.MathUtils.clamp((r() * 2 - 1) * 0.8 - s.x / 260, -0.9, 0.9); if (u < 0.5 || Math.abs(to - s.h) < 0.3) straight(6 + Math.floor(r() * 18)); else bend(to - s.h, reg === null || reg === 'forest' || reg === 'gorge' || reg === 'moor' || reg === 'holloway' ? 26 + r() * 70 : 110 + r() * 160); }
      else if (!grand && (!held || (free && g.coved === g.st)) && (cove || mart || free ? g.coved === g.st : shore ? g.sinceTun > 1300 && g.sinceBr > 1300 : lane ? Math.min(g.sinceTun, g.sinceBr) > 600 || (Math.min(g.sinceTun, g.sinceBr) > 575 && u < 0.3) : vale ? Math.min(g.sinceTun, g.sinceBr) > 760 || (Math.min(g.sinceTun, g.sinceBr) > 680 && u < 0.2) : deep ? Math.min(g.sinceTun, g.sinceBr) > 620 || (Math.min(g.sinceTun, g.sinceBr) > 480 && u < 0.12) : open ? Math.min(g.sinceTun, g.sinceBr) > 900 || (Math.min(g.sinceTun, g.sinceBr) > 620 && u < 0.2) : long ? g.sinceTun > 1100 || (g.sinceTun > 800 && u < 0.2) : (g.sinceTun > (reg ? 260 : 320) && g.sinceBr > RUN && u < (reg ? 0.2 : 0.14) && Math.abs(s.h) < 0.55) || (reg && g.sinceTun > 520 && g.sinceBr > RUN && Math.abs(s.h) < 0.85))) {
        if (crossable(g, reg)) return layCross(g);
        if (forkable(g, reg)) return layFork(g);
        // Through a spur: a long, gentle stretch, straight before and after.
        straight(6);
        const n = 35 + Math.floor(r() * 40);
        const dh = THREE.MathUtils.clamp((r() - 0.5) * 0.5 - (d * s.x) / 400, -0.3, 0.3);
        const names = tunnelNames(g.st);
        tunnel = { a: Infinity, b: -Infinity, name: names[Math.floor(r() * names.length)] };
        // Stretch before and after (in index order) and how far through, in index order.
        const lo = d > 0 ? g.st : g.st - 1;
        for (let j = 0; j < n; j++) seg.push([(d * dh) / (n * DS), tunnels.length, 0, lo, d > 0 ? (j + 0.5) / n : 1 - (j + 0.5) / n]);
        straight(6, g.st + d);
        g.sinceTun = 0;
      } else if (free) {
        // Out of the tunnel on two lanes, the taper on a straight, then the freeway, and the same back again.
        g.coved = g.st; const W = WIDE.freeway, lead = APPROACH, n = 1150 + Math.floor(r() * 500); if (Math.abs(s.h) > 0.02) bend(-s.h, 160);
        const n0 = seg.length, K = [...Array(lead + W.taper).fill(0), ...freewayLegs(r, 0, d * s.x, DS, n), ...Array(W.taper + lead).fill(0)], N = K.length, i0 = last(d)[1];
        for (let j = 0; j < N; j++) { const t = Math.min(1, Math.max(0, Math.min(j + 0.5 - lead, N - lead - j - 0.5) / W.taper)), q = [d * K[j], -1, outOf('freeway', t)]; q.wd = t; q.wk = 'freeway'; seg.push(q); }
        wides.push(d > 0 ? { st: g.st, kind: 'freeway', a: i0 + 1 + n0, b: i0 + n0 + N } : { st: g.st, kind: 'freeway', a: i0 - n0 - N, b: i0 - 1 - n0 });
      } else if (cove) {
        g.coved = g.st; const flip = coveFlip(g.st), L = coveLegs(flip, r), knots = []; let q0 = 0, q1 = 0; if (d < 0) L.reverse();
        for (const [k, l] of L.entries()) { // [m, heading, R into the next (index order), m above the sea at its start and end, the quay?]
          if (k) { const R = d > 0 ? L[k - 1].R : l.R; bend(l.h - (k === 1 ? s.h : L[k - 1].h), R); }
          knots.push([seg.length, d > 0 ? l.Y[0] : l.Y[1]]); if (l.quay) q0 = seg.length; straight(Math.round(l.m / DS)); knots.push([seg.length, d > 0 ? l.Y[1] : l.Y[0]]); if (l.quay) q1 = seg.length;
        }
        const i0 = last(d)[1], X = (n) => i0 + d * n; coves.set(g.st, { flip, knots: knots.map(([n, Y]) => [X(n), Y]).sort((a, b) => a[0] - b[0]), quay: [X(q0), X(q1)].sort((a, b) => a - b) });
      } else if (mart) {
        g.coved = g.st; const V = reg === 'lake' ? lakeLegs(coveFlip(g.st), r) : reg === 'corniche' ? redLegs(coveFlip(g.st), r) : reg === 'perche' ? perLegs(coveFlip(g.st), r) : reg === 'rim' ? rimLegs(coveFlip(g.st), r) : reg === 'mani' ? maniLegs(coveFlip(g.st), r) : reg === 'pillars' ? pillarLegs(coveFlip(g.st), r) : reg === 'ruins' ? ruinLegs(coveFlip(g.st), r) : reg === 'slate' ? slateLegs(coveFlip(g.st), r) : reg === 'olives' ? oliveLegs(r) : reg === 'vignes' ? vineLegs(r) : reg === 'clue' ? gorgeLegs(coveFlip(g.st), r) : reg === 'firs' ? firLegs(coveFlip(g.st), r) : reg === 'alpe' ? highLegs(coveFlip(g.st), r) : marketLegs(marketFlip(g.st), r, marketTop(g.st)); bend((d > 0 ? V.h0 : V.h1) - s.h, 80); straight(6); const n0 = seg.length, K = d > 0 ? V.K : V.K.slice().reverse(); for (const k of K) seg.push([k, -1, 0]);
        const i0 = last(d)[1], X = d > 0 ? (n) => i0 + n0 + n : (n) => i0 - n0 - V.n + n; coves.set(g.st, { flip: V.flip, knots: V.knots.map(([n, Y]) => [X(n), Y]), span: [X(0), X(V.n)], at: V.at });
      } else if (grand && !held && g.sinceTun > 70 && g.sinceBr > 60) {
        // A modern city's avenue, once: three lanes each way, laid out in one go, from the two-lane streets and back to them.
        g.avenue = g.st; const W = WIDE.avenue, lead = APPROACH, n = 250 + Math.floor(r() * 210), to = THREE.MathUtils.clamp((d * -s.x) / 500 + (r() - 0.5) * 0.4, -0.45, 0.45); straight(4); if (Math.abs(to - s.h) > 0.04) bend(to - s.h, 34 + r() * 20);
        const n0 = seg.length, K = [...Array(lead + W.taper).fill(0), ...avenueLegs(r, to, d * s.x, DS, n), ...Array(W.taper + lead).fill(0)], N = K.length, i0 = last(d)[1];
        for (let j = 0; j < N; j++) { const t = Math.min(1, Math.max(0, Math.min(j + 0.5 - lead, N - lead - j - 0.5) / W.taper)), q = [d * K[j], -1, outOf('avenue', t)]; q.wd = t; q.wk = 'avenue'; seg.push(q); }
        g.sinceTun = -N; g.sinceBr = Math.max(60, g.sinceBr) - N; // (some streets after it, before the city ends)
        wides.push(d > 0 ? { st: g.st, kind: 'avenue', a: i0 + 1 + n0, b: i0 + n0 + N } : { st: g.st, kind: 'avenue', a: i0 - n0 - N, b: i0 - 1 - n0 });
      } else if (cityOf(g.st) && !held && g.sinceBr > 120 && g.sinceTun > 60 && u >= 0.2 && u < 0.45) {
        // Over a canal: a short girder bridge that keeps to the city's own stretch.
        straight(6);
        const n = 10 + Math.floor(r() * 5);
        bridge = { a: Infinity, b: -Infinity, kind: 'river' };
        for (let j = 0; j < n; j++) seg.push([0, -1, 0, g.st, 0, bridges.length]);
        straight(6);
        g.sinceBr = 0;
      } else if (!long && g.sinceBr > 300 && g.sinceTun > ((reg === 'boulevard' || reg === 'cotswold') ? 400 : RUN) && u >= 0.14 && u < 0.24 && Math.abs(s.h) < 0.6) { // (an English town runs on a while first)
        // Over a ravine: a bridge, a near-straight span with straights before and after.
        // Like a tunnel it is a transition: the land changes from one stretch's to the next
        // down in the ravine under it.
        straight(6);
        const n = 18 + Math.floor(r() * 16);
        const dh = THREE.MathUtils.clamp((r() - 0.5) * 0.16 - (d * s.x) / 600, -0.1, 0.1);
        // Two kinds: a red steel arch over a deep ravine, or a low concrete girder bridge on
        // piers over a wide river (picked from its own numbers: the road's layout stays;
        // counted along its own way, so that it's the same bridge wherever on the road you start).
        bridge = { a: Infinity, b: -Infinity, kind: random(seed * 31 + (g.spans = (g.spans ?? -1) + 1) * 101 + (d > 0 ? 7 : 3) + g.n * 7907)() < 0.5 ? 'river' : 'arch' };
        const lo = d > 0 ? g.st : g.st - 1;
        for (let j = 0; j < n; j++) seg.push([(d * dh) / (n * DS), -1, 0, lo, d > 0 ? (j + 0.5) / n : 1 - (j + 0.5) / n, bridges.length]);
        straight(6, g.st + d);
        g.sinceBr = 0;
      } else if (cityOf(g.st)) {
        // A city block, then a crank corner at a crossing: the heading swings from one side
        // of the coast's line to the other (a 90-105° turn; past BOUND the land can't follow).
        // Mostly; now and then a medium bend or a wide sweeper between the blocks instead,
        // to a heading inside the same ±0.9.
        straight(12 + Math.floor(r() * 16));
        const p = r();
        if (p < 0.65) {
          const to = (s.h > 0.15 ? -1 : s.h < -0.15 ? 1 : r() < 0.5 ? -1 : 1) * 0.9;
          bend(to - s.h, 9 + r() * 5);
        } else {
          const to = THREE.MathUtils.clamp(s.h + (r() < 0.5 ? -1 : 1) * (0.35 + r() * 0.5), -0.9, 0.9);
          bend(to - s.h, p < 0.85 ? 30 + r() * 30 : 80 + r() * 80);
        }
      } else if (!drift && !reg && g.sinceLay > 260 && u < 0.3 && Math.abs(s.h) < 0.7) {
        straight(4);
        for (let j = 0; j <= 32; j++) seg.push([0, -1, LAY_W * (j < 4 ? smooth(j / 4) : j > 28 ? smooth((32 - j) / 4) : 1)]);
        straight(4);
        lay = true;
        g.sinceLay = 0;
      } else if (low) {
        // Along the quays: long straights, and now and then a wide easy bend back toward the
        // coast's line (the quays follow the road, so the road stays near it).
        straight(30 + Math.floor(r() * 40));
        const to = THREE.MathUtils.clamp((r() - 0.5) * (shore ? 0.1 : 0.3) - (d * s.x) / 300, -0.2, 0.2);
        if (Math.abs(to - s.h) > 0.04) bend(to - s.h, (shore ? 900 : 500) + r() * 400);
      } else if (lane && g.lead !== g.st && (() => { const q = (laneFlip(g.st) === (d > 0) ? 562 - g.sinceTun : g.sinceTun) * 1.11, back = laneFlip(g.st) === (d > 0); return back ? q > TIGHT[1] - 6 && q < TIGHT[1] + 50 : q > LEAD[0] && q < LEAD[1]; })()) { // (swings out first)
        g.lead = g.st; const to = (s.h > 0 ? 1 : -1) * 0.92; if (Math.abs(to - s.h) > 0.12) bend(to - s.h, 40 + r() * 14); straight(3);
      } else if (lane && g.tight !== g.st && (() => { const q = (laneFlip(g.st) === (d > 0) ? 562 - g.sinceTun : g.sinceTun) * 1.11; return q > TIGHT[0] && q < TIGHT[1]; })()) { // (the tight bend, in the wood's glade)
        g.tight = g.st; const to = (s.h > 0 ? -1 : 1) * 0.92; bend(to - s.h, 17 + r() * 3);
      } else if (lane && u < 0.4) straight(5 + Math.floor(r() * 16));
      else if (deep && u < 0.42) straight(r() < 0.12 ? 28 + Math.floor(r() * 12) : 4 + Math.floor(r() * 12));
      else if (vale && u < 0.5) straight(r() < 0.4 ? 40 + Math.floor(r() * 36) : 8 + Math.floor(r() * 16));
      else if (open && u < 0.4) straight(28 + Math.floor(r() * (r() < 0.25 ? 200 : 80)));
      else if (drift ? u < 0.36 : u < (reg === 'town' || reg === 'boulevard' ? 0.8 : tame ? 0.7 : 0.55)) straight(drift ? 4 + Math.floor(r() * 9) : 5 + Math.floor(r() * (r() < 0.3 ? 50 : 22)));
      else {
        const p = r();
        const R = lane ? (p < 0.62 ? 30 + r() * 28 : 58 + r() * 32) : vale ? (p < 0.1 ? 24 + r() * 10 : 52 + r() * 75) : deep ? (p < 0.26 ? 17 + r() * 8 : p < 0.85 ? 28 + r() * 24 : 52 + r() * 30) : open ? (p < 0.14 ? 60 + r() * 35 : 120 + r() * 130) : tame ? (reg === 'village' ? 120 + r() * 200 : 140 + r() * 220) : drift
          ? (p < 0.5 ? 12 + r() * 13 : p < 0.88 ? 25 + r() * 25 : 50 + r() * 40)
          : (p < 0.28 ? 14 + r() * 16 : p < 0.72 ? 30 + r() * 45 : 80 + r() * 140);
        // Toward a heading picked at random, pulled back toward the coast's line the
        // farther the road has wandered off it.
        const target = THREE.MathUtils.clamp((r() * 2 - 1) * (vale ? 0.62 : BOUND) - (d * s.x) / 260, -BOUND, BOUND);
        let dh = target - s.h;
        const least = drift ? 0.7 : 0.3; // (a drift road's bends turn further)
        if (Math.abs(dh) < least) { dh = dh >= 0 ? least + 0.15 : -least - 0.15; if (Math.abs(s.h + dh) > BOUND) dh = -dh; }
        bend(dh, R);
      }
    }
    // England's lay-bys: beside a straight that is there anyway, so the road itself stays as it was. (From hash, not r().)
    const pull = (reg === 'moor' || deep) && !tunnel && !bridge && seg.length >= 27 && seg.every((q) => q[0] === 0 && q[1] < 0 && !(q[4] > 0)) && g.sinceTun > 24 && g.sinceBr > 24 && g.sincePull > 150 && mix((seed * 419 + last(d)[1] * 7879 + 3) | 0) < 0.75;
    if (pull) { const n = Math.min(35, seg.length - 6), o = 3; for (let j = 0; j < n; j++) seg[o + j][2] = (deep ? 4.9 : 3.5) * smooth(Math.min(1, (j + 1) / 5, (n - j) / 5)); }
    if (tunnel) tunnels.push(tunnel);
    if (bridge) bridges.push(bridge);
    let layFirst = Infinity;
    let st = g.st;
    for (const q of seg) {
      const [k, tun, sh, s1, bl, br = -1] = q;
      const through = tun >= 0 || br >= 0; // in a tunnel or on a bridge: between two stretches
      if (!through && s1 !== undefined) st = s1; // after one: the next stretch
      const i = push(d, k, tun, sh, through ? s1 : st, through ? bl : 0, br, q.wd, q.wk);
      if (tun >= 0) { tunnels[tun].a = Math.min(tunnels[tun].a, i); tunnels[tun].b = Math.max(tunnels[tun].b, i); }
      if (br >= 0) { bridges[br].a = Math.min(bridges[br].a, i); bridges[br].b = Math.max(bridges[br].b, i); }
      if (sh > 0) layFirst = Math.min(layFirst, i);
    }
    if (lay) laybys.push(layFirst - (d > 0 ? 0 : 0));
    if (pull) pullins.push({ first: layFirst, n: seg.filter((q) => q[2] > 0).length, D: deep ? 4.9 : 3.5, loose: deep });
    g.sincePull = pull ? 0 : g.sincePull + seg.length;
    g.st = st;
    g.sinceTun += seg.length;
    g.sinceBr += seg.length;
    g.sinceLay += seg.length;
  }
  // ---- Forks (design/world/161-forks.md) ----
  // Where the road comes to two tunnels side by side. The stem runs dead along the coast's line; at F its two arms part, mirror images of each other
  // (so sample for sample they are as far along, and at the same z), and run into the hill at a, one FORK_W beside the other, to come out as two
  // different roads. arms[0] keeps to the mountain, arms[1] to the sea. What the numbered samples are: up to `mid`, half way through the tunnels, always
  // arms[0], all the land being laid along that; from there on the arm that was taken last. So taking the other changes nothing before mid, and nothing
  // past it can be seen from where it is done: the bend in the tunnel hides it. route(i) is the way to drive: the arm taken, from F on.
  const FORK_R = 70, FORK_TH = 0.295, FORK_W = 27, FORK_N = 100;
  // A bend's curvatures, sample by sample, that turn by exactly dh from a straight to a straight.
  const turnBy = (dh, R) => { const nr = Math.max(3, Math.min(12, Math.round((R * 0.35) / DS))), nc = Math.max(0, Math.round((Math.abs(dh) * R) / DS) - nr), k = dh / (DS * (nr + nc)), L = []; for (let j = 0; j < nr; j++) L.push((k * (j + 0.5)) / nr); for (let j = 0; j < nc; j++) L.push(k); for (let j = nr - 1; j >= 0; j--) L.push((k * (j + 0.5)) / nr); return L; };
  const flatOf = (n) => Array(n).fill(0);
  const STEMS = [null, 'moor', 'downs', 'olives', 'vignes'], waysOf = (st) => realms.of(st).ways, tunnelNames = (st) => realms.owner(st).tunnels ?? TUNNEL_NAMES;
  const forkable = (g, reg) => !drift && g.d > 0 && STEMS.includes(reg) && !isShore(g.st) && !isShore(g.st + 1) && waysOf(g.st) && (!realms.of(g.st).towns || realmPos(g.st + 1) < RB - 2) && mix((seedOf(g.st) * 1709 + g.st * 60493 + 23) | 0) < 0.85;
  // What an arm leads to: never the same as the other's, or as the stem; nothing by the water or with heights of its own (the road before the fork would feel it).
  function beyond(f, st) {
    const L = waysOf(st).filter((k) => k !== null ? k !== f.stem && k !== f.kinds[1 - f.took] : f.kinds[1 - f.took] !== null).filter((k) => !(k === VILLAGE && realmPos(st) === 1));
    return f.kinds[f.took] !== undefined ? f.kinds[f.took] : L[Math.floor(mix((seedOf(st) * 2741 + st * 7487 + 61) | 0) * L.length)];
  }
  const ahead = () => side[1];
  // What stretch st was first dealt, and the kinds an arm can lead to: in Greece and on the Riviera rather those the visit hasn't had (the other countries' draw from all).
  const dealt = (st) => (realmOf(st) === 'greece' ? pickG(st) : realmOf(st) === 'riviera' ? pickR(st) : pickE(st));
  const fresh = (f, L) => { if (realmOf(f.st) !== 'greece' && realmOf(f.st) !== 'riviera') return L; const N = L.filter((k) => !f.had.includes(k)); return N.length > 1 ? N : N.length ? [N[0], L.find((k) => k !== N[0])] : L; };
  // ---- Crossroads (design/world/170-crossroads.md) ----
  // Two roads crossing at a right angle, each at 45° to the coast's line, so that all four arms keep going along it: two on ahead, two back. It is a
  // fork looking on and a fork looking back, meeting at X, on a stretch of its own (st) between two pairs of tunnels. Seen from above the arms are
  // two V's, tip to tip: arms[0] on the mountain's side, arms[1] on the sea's; straight over is from the one to the other. The numbered samples between
  // the two mids are the line halfway between the arms (not a road: the land is laid along it); past either mid, the arm taken last on that side.
  // took: ahead; tookB: behind. q(i): the sample as far beyond X as i is from it.
  const CROSS_W = 48, CROSS_R = 34, CROSS_TH = Math.PI / 4, CROSS_N = 40;
  const crossOff = (z) => { const S1 = Math.sin(CROSS_TH), xs = CROSS_W / 2 - CROSS_R * (1 - Math.cos(CROSS_TH)), zs = xs / Math.tan(CROSS_TH), a = Math.abs(z); // [m from the middle line, heading, curvature]
    if (a <= zs) return [a * Math.tan(CROSS_TH), CROSS_TH, 0]; const q = S1 - (a - zs) / CROSS_R; if (q <= 0) return [CROSS_W / 2, 0, 0]; const h = Math.asin(q); return [CROSS_W / 2 - CROSS_R * (1 - Math.cos(h)), h, 1 / CROSS_R]; };
  const crossable = (g, reg) => !drift && g.d > 0 && g.st > 0 && realms.of(g.st).crosses?.includes(reg) && ![0, 1, 2].some((q) => isShore(g.st + q)) && (!realms.of(g.st).towns || (realmPos(g.st + 2) < RB - 2 && realmPos(g.st + 2) > 1)) && realmOf(g.st + 2) === realmOf(g.st) && mix((seedOf(g.st) * 2333 + g.st * 40129 + 71) | 0) < 0.4;
  // What the arm behind leads to: as beyond().
  function before(f, st) {
    if (f.kindsB[f.tookB] !== undefined) return f.kindsB[f.tookB];
    const o = f.kindsB[1 - f.tookB], L = waysOf(st).filter((k) => k !== o).filter((k) => !(k === VILLAGE && realmPos(st) === 1));
    return L[Math.floor(mix((seedOf(st) * 2741 + st * 7487 + 67) | 0) * L.length)];
  }
  function layCross(g) {
    push(1, 0, -1, 0, g.st, 0); push(1, 0, -1, 0, g.st, 0);
    const r = g.rand, [s0] = last(1), realm = realmOf(g.st), names = tunnelNames(g.st), st = g.st + 1, stem = regionOf(g.st);
    for (const k of [...(Math.abs(s0.h) > 1e-9 ? turnBy(-s0.h, 80) : []), ...flatOf(16)]) push(1, k, -1, 0, g.st, 0);
    const [s, F] = last(1), N = FORK_N, pickN = (k) => Math.floor(mix((seed * 397 + F * 6151 + g.n * 1543 + k) | 0) * 1e6), way = -Math.sign(s.x || r() - 0.5);
    const a0 = F + OUT + 1, b0 = a0 + N - 1, X = b0 + CROSS_N, a = X + CROSS_N, b = a + N - 1, e = b + OUT, mid = a + N / 2, m0 = 2 * X - mid;
    const boreOf = (...D) => { const L = D.flatMap(([dh, R]) => turnBy(dh, R)), q = Math.floor((N - L.length) / 2); return [...flatOf(q), ...L, ...flatOf(N - L.length - q)]; };
    const n0 = 2 + 4 * pickN(5), pair = (w) => { const L = [names[Math.floor(r() * names.length)]]; do L[1] = names[Math.floor(r() * names.length)]; while (L[1] === L[0]); return L; };
    const f = { x: true, F, a0, b0, m0, X, a, b, mid, e, st, stem, kind: realm === 'england' ? 'cross' : realm === 'greece' ? 'stavri' : realm === 'riviera' ? 'croisee' : 'tsuji', nose: X + 4, tun: tunnels.length + 1, tunB: tunnels.length, took: pickN(9) & 1, tookB: pickN(11) & 1, n: [n0, n0 + 1], nB: [n0 + 2, n0 + 3], kinds: [], kindsB: [], keptB: {}, names: pair(), namesB: pair(), q: (i) => (i < X ? 2 * X - i : i) };
    // the middle line, then the arms either side of it
    const inn = [...flatOf(OUT), ...boreOf([way * 0.34, 135], [-way * 0.34, 135])], rest = [...flatOf(a - b0 - 1), ...boreOf([way * (0.46 + 0.1 * r()), 205]), ...flatOf(OUT)], half = CROSS_W / 2;
    // (the way in swings out and back: round it the crossing can't be seen from the far end, and it lies square to the coast's line)
    const line = [{ x: s.x + (f.tookB ? -half : half), z: s.z, h: 0, k: 0 }]; for (const k of [...inn, ...rest]) { const p = line.at(-1), h = p.h + ((p.k + k) * DS) / 2, hm = (p.h + h) / 2; line.push({ x: p.x + DS * Math.sin(hm), z: p.z + DS * Math.cos(hm), h, k }); }
    const mk = (i, x, z, h, k, more) => { const back = i < m0, on = i >= mid; return { x, z, h, k, tun: i >= a && i <= b ? f.tun : i >= a0 && i <= b0 ? f.tunB : -1, br: -1, lay: 0, lm: 0, cx: i > b0 && i < a ? 1 : 0, st: i < m0 ? g.st : i > b ? st + 1 : st, bl: back ? (i >= a0 ? (i - a0 + 0.5) / (m0 - a0 + 1) : 0) : on && i <= b ? (i - mid + 0.5) / (b - mid + 1) : 0, ...more }; };
    const edge = (d, h) => Math.max(0, d + HALF / Math.cos(h) - HALF);
    f.line = line.map((p, j) => { const i = F + j, [d, h] = i > b0 && i < a ? crossOff((i - X) * DS) : [half, 0], z = Math.abs(i - X) * DS, r1 = CROSS_FILLET, c = (HALF + r1) * Math.SQRT2; let o = edge(d, h); if (z < r1 * Math.SQRT1_2) o = Math.max(o, c - Math.sqrt(r1 * r1 - z * z) - HALF); return mk(i, p.x, p.z, p.h, p.k, { lay: o, lm: o }); });
    f.arms = [-1, 1].map((sg) => line.map((p, j) => { const i = F + j, [d, h, k] = i > b0 && i < a ? crossOff((i - X) * DS) : [half, 0, 0], way = i < X ? -1 : 1, c = Math.cos(p.h), q = Math.sin(p.h), ease = i < m0 ? smooth(Math.max(0, (i - a0 - 8) / (m0 - a0 - 8))) : i >= mid ? smooth(Math.max(0, (b - 8 - i) / (b - 8 - mid))) : 1, L = CROSS_W * ease;
      return mk(i, p.x + c * d * sg, p.z - q * d * sg, p.h + sg * way * h, p.k - sg * k, { lay: sg < 0 ? L : 0, lm: sg < 0 ? 0 : L, gap: CROSS_W }); }));
    tunnels.push({ a: a0, b: b0, name: f.namesB[f.tookB], fork: true, back: true }, { a, b, name: '', fork: true });
    { const c = ahead(), from = c.chain ? c.from : 0; f.had = [f.kind]; for (let q = g.st; q >= from && inVisit(q, g.st); q--) f.had.push(c.chain ? chained(c, 1, q) : dealt(q)); if (c.chain && inVisit(from, g.st)) f.had.push(...c.had); }
    const L = waysOf(g.st).filter((k) => !(k === VILLAGE && realmPos(st + 1) === 1) && (k === null || k !== stem)), Q = fresh(f, L), at = (k, M) => M[Math.floor(mix((seed * 1301 + F * 4447 + k) | 0) * M.length)];
    f.kinds[0] = at(3, Q); f.kinds[1] = at(7, Q.filter((k) => k !== f.kinds[0])); f.kindsB[f.tookB] = stem; f.kindsB[1 - f.tookB] = at(13, L.filter((k) => !f.kinds.includes(k)));
    f.hadB = [f.kind, stem, ...f.kinds]; forks.push(f);
    for (let i = F + 1; i < m0; i++) up.push(f.arms[f.tookB][i - F]);
    for (let i = m0; i < mid; i++) up.push(f.line[i - F]);
    beyondMid(f);
  }
  // The same on the other side: the arm behind that was taken, and the road it leads back to. (The road one came by was laid the other way, and can't be
  // laid again from here: what lies behind each arm is put by as it was, and brought out again, until the crossroads itself is forgotten.)
  function putBy(f, arm) {
    const [r0] = [base - down.length], L = [], near = (M) => new Map([...M].filter(([q]) => q < f.st)), part = (A) => A.map((e, n) => [n, e]).filter(([, e]) => Number.isFinite(e.a) && e.a <= f.F);
    for (let i = f.m0 - 1; i >= r0; i--) L.push(get(i));
    f.keptB[arm] = { L, tunnels: part(tunnels), bridges: part(bridges), laybys: laybys.filter((e) => e <= f.F), pullins: pullins.filter((e) => e.first <= f.F), wides: wides.filter((e) => e.a <= f.F), forks: forks.filter((q) => q.F < f.F), regs: near(regs), ends: near(ends), eras: near(eras), coves: near(coves), side: side[-1], gen: { ...gens[-1] }, rand: gens[-1].rand };
  }
  function beforeMid(f) {
    putBy(f, 1 - f.tookB); const K = f.keptB[f.tookB];
    const [, r1] = [0, base + up.length - 1], A = f.arms[f.tookB], n = f.nB[f.tookB], last1 = get(r1).st, gone = (i) => i <= f.F;
    for (let q = f.st; q <= last1; q++) { const k = era(q), e = endsOf(q); if (e) ends.set(q, e); regionOf(q); eras.set(q, k); }
    for (const M of [regs, ends, eras, coves]) for (const q of [...M.keys()]) if (q < f.st) M.delete(q);
    if (f.m0 >= base) { up.splice(0, f.m0 - base); base = f.m0; down.length = 0; } else down.length = base - f.m0;
    if (K) for (const p of K.L) down.push(p); else for (let i = f.m0 - 1; i > f.F; i--) down.push(A[i - f.F]);
    for (const L of [tunnels, bridges]) for (let q = 0; q < L.length; q++) if (Number.isFinite(L[q].a) && gone(L[q].a)) L[q] = { a: Infinity, b: -Infinity, name: '', kind: '' };
    for (const L of [laybys, pullins, wides]) { let w = 0; for (const e of L) if (!gone(e.first ?? e.a ?? e)) L[w++] = e; L.length = w; }
    { let w = 0; for (const q of forks) if (q === f || q.F > f.F) forks[w++] = q; forks.length = w; }
    tunnels[f.tunB].name = f.namesB[f.tookB];
    if (K) {
      for (const [M, k] of [[tunnels, 'tunnels'], [bridges, 'bridges']]) for (const [q, e] of K[k]) M[q] = e; laybys.push(...K.laybys); pullins.push(...K.pullins); wides.push(...K.wides); forks.unshift(...K.forks);
      for (const [M, k] of [[regs, 'regs'], [ends, 'ends'], [eras, 'eras'], [coves, 'coves']]) for (const [q, e] of K[k]) M.set(q, e);
      side[-1] = K.side; gens[-1] = K.gen; side[1].st = Math.max(side[1].st, f.st + 1); return;
    }
    side[-1] = { st: f.st - 1, n, from: f.st - 1, had: f.hadB, near: f.kind, high: false, chain: new Map([[f.st - 1, f.kindsB[f.tookB]]]) }; side[1].st = Math.max(side[1].st, f.st + 1);
    gens[-1] = { d: -1, n, rand: random((seed * 7919 + 977 + n * 15485863) | 0), sinceTun: OUT, sinceBr: 400, sinceLay: 60, sincePull: 90, first: false, st: f.st - 1, after: f.st - 1 };
  }
  function layFork(g) {
    push(1, 0, -1, 0, g.st, 0); push(1, 0, -1, 0, g.st, 0); // (out of whatever bend came before)
    const r = g.rand, [s0] = last(1), tun = tunnels.length, names = tunnelNames(g.st);
    const lead = [...(Math.abs(s0.h) > 1e-9 ? turnBy(-s0.h, 80) : []), ...flatOf(26)]; for (const k of lead) push(1, k, -1, 0, g.st, 0);
    const [s, F] = last(1), name = Math.floor(r() * names.length), over = turnBy(FORK_TH, FORK_R), side = (n) => { let x = 0, h = 0, k0 = 0; for (const k of [...over, ...flatOf(n), ...over.map((q) => -q)]) { const h1 = h + ((k0 + k) * DS) / 2; x += DS * Math.sin((h + h1) / 2); h = h1; k0 = k; } return x; };
    let n = 0; while (side(n) < FORK_W / 2) n++;
    const out = [...over, ...flatOf(n), ...over.map((q) => -q), ...flatOf(5)], a = F + out.length + 1, mid = a + FORK_N / 2, b = a + FORK_N - 1, e = b + OUT;
    const way = -Math.sign(s.x || r() - 0.5), bore = turnBy(way * (0.46 + 0.1 * r()), 205), before = Math.floor((FORK_N - bore.length) / 2), inn = [...flatOf(before), ...bore, ...flatOf(FORK_N - bore.length - before)];
    const n0 = 2 + 2 * Math.floor(mix((seed * 397 + F * 6151 + g.n * 1543 + 5) | 0) * 1e6), f = { F, a, b, mid, e, st: g.st, stem: regionOf(g.st), tun, nose: a, took: mix((seed * 881 + F * 3571 + 9) | 0) < 0.5 ? 0 : 1, n: [n0, n0 + 1], kinds: [], names: [names[name], names[(name + 1 + Math.floor(r() * (names.length - 1))) % names.length]] };
    f.arms = [-1, 1].map((sg) => { const L = [s]; for (const [j, k] of [...out.map((k) => sg * k), ...inn, ...flatOf(OUT)].entries()) { const p = L.at(-1), i = F + 1 + j, h = p.h + ((p.k + k) * DS) / 2, hm = (p.h + h) / 2; L.push({ x: p.x + DS * Math.sin(hm), z: p.z + DS * Math.cos(hm), h, k, tun: i >= a && i <= b ? tun : -1, br: -1, lay: 0, st: i > b ? g.st + 1 : g.st, bl: i >= mid && i <= b ? (i - mid + 0.5) / (b - mid + 1) : 0 }); } return L; });
    // how far across from one arm's middle the other's far edge is (along the normal): the land and what stands on it begin out there
    const far = (A, B, j, sg) => { const p = A[j], nx = Math.cos(p.h) * sg, nz = -Math.sin(p.h) * sg; for (let m = Math.max(0, j - 14); m < Math.min(B.length - 1, j + 14); m++) { const u = B[m], v = B[m + 1], c = (q) => (q.x - p.x) * nz - (q.z - p.z) * nx, cu = c(u), cv = c(v); if (cu * cv <= 0 && cu !== cv) { const t = cu / (cu - cv), x = u.x + (v.x - u.x) * t, z = u.z + (v.z - u.z) * t; return [(x - p.x) * nx + (z - p.z) * nz, Math.cos(p.h - u.h)]; } } return [0, 1]; };
    for (let i = F + 1; i <= b; i++) {
      const j = i - F, ease = i < mid ? 1 : smooth(Math.max(0, (b - 8 - i) / (b - 8 - mid)));
      for (const w of [0, 1]) { const [d, c] = far(f.arms[w], f.arms[1 - w], j, w ? -1 : 1), L = Math.max(0, d + HALF / c - HALF) * ease; if (w) f.arms[1][j].lm = i < mid ? 0 : L; else { f.arms[0][j].lay = L; f.arms[0][j].gap = d; if (f.nose === a && d > 2 * HALF + 2.6) f.nose = i; } }
    }
    for (let i = F + 1; i < a; i++) f.arms[0][i - F].fk = i < f.nose ? 1 : 2;
    tunnels.push({ a, b, name: '', fork: true }); forks.push(f);
    { const e = ahead(), from = e.chain ? e.from : 0; f.had = []; for (let q = g.st; q >= from && inVisit(q, g.st); q--) f.had.push(e.chain ? chained(e, 1, q) : dealt(q)); if (e.chain && inVisit(from, g.st)) f.had.push(...e.had); } // (what the visit has had: from the chain, not from the road, some of which may be gone)
    const L = fresh(f, waysOf(g.st).filter((k) => (k === null || k !== f.stem) && !(k === VILLAGE && realmPos(g.st + 1) === 1))), q = Math.floor(mix((seed * 1301 + F * 4447 + 3) | 0) * L.length); f.kinds = [L[q], L[(q + 1 + Math.floor(mix((seed * 2203 + F * 911 + 7) | 0) * (L.length - 1))) % L.length]];
    for (let i = F + 1; i < mid; i++) up.push(f.arms[0][i - F]);
    beyondMid(f);
  }
  // From mid on: the arm taken, and the road it leads to (which grows from numbers of its own, so it is the same one each time it is taken).
  function beyondMid(f) {
    const [r0] = [base - down.length], A = f.arms[f.took], n = f.n[f.took], gone = (i) => i > f.e;
    for (let q = get(r0).st; q <= f.st; q++) { const k = era(q), e = endsOf(q); if (e) ends.set(q, e); regionOf(q); eras.set(q, k); }
    for (const M of [regs, ends, eras, coves]) for (const q of [...M.keys()]) if (q > f.st) M.delete(q);
    if (f.mid >= base) up.length = f.mid - base; else { down.splice(0, base - f.mid); base = f.mid; up.length = 0; }
    for (let i = f.mid; i <= f.e; i++) up.push(A[i - f.F]);
    for (const L of [tunnels, bridges]) for (let q = 0; q < L.length; q++) if (Number.isFinite(L[q].a) && gone(L[q].a)) L[q] = { a: Infinity, b: -Infinity, name: '', kind: '' };
    for (const L of [laybys, pullins, wides]) { let w = 0; for (const e of L) if (!gone(e.first ?? e.a ?? e)) L[w++] = e; L.length = w; }
    { let w = 0; for (const q of forks) if (!gone(q.F)) forks[w++] = q; forks.length = w; }
    tunnels[f.tun].name = f.names[f.took];
    side[1] = { st: f.st + 1, n, from: f.st + 1, had: f.had, near: f.stem, high: false, chain: new Map([[f.st + 1, f.kinds[f.took]]]) }; side[-1].st = Math.min(side[-1].st, get(r0).st - 1);
    gens[1] = { d: 1, n, rand: random((seed * 7919 + 13 + n * 15485863) | 0), sinceTun: OUT, sinceBr: 400, sinceLay: 60, sincePull: 90, first: false, st: f.st + 1, after: f.st + 1 };
  }
  // Takes an arm of a fork: true if that changed the road past its middle.
  function choose(f, arm, d = 1) { if (!forks.includes(f) || (d < 0 ? !f.x || f.tookB === arm : f.took === arm)) return false; if (d < 0) { f.tookB = arm; beforeMid(f); past.push([4 + arm, f.F]); return true; } f.took = arm; beyondMid(f); past.push([2 + arm, f.F]); return true; }
  const forkAt = (i) => { for (const f of forks) if (i > f.F && i <= f.e) return f; return null; };
  // (from an arm on one side to the other arm on that side: round the corner, not to its point and back)
  const TURN = 4, crank = (f, i) => { const A = f.arms[f.took], p = A[f.X - TURN - f.F], q = A[f.X + TURN - f.F], X = f.line[f.X - f.F], sg = f.took ? 1 : -1, L = Math.hypot(p.x - X.x, p.z - X.z), t = (i - f.X) / TURN, h = sg * t * CROSS_TH; return { ...f.line[i - f.F], x: X.x + sg * L * (Math.SQRT2 - Math.cos(h)), z: X.z + L * Math.sin(sg * h), h, k: sg / L }; };
  const route = (i) => { const f = forks.length ? forkAt(i) : null; return f ? f.x && f.took === f.tookB && Math.abs(i - f.X) < TURN ? crank(f, i) : f.arms[f.x && i < f.X ? f.tookB : f.took][i - f.F] : get(i); };
  const get = (i) => {
    while (i >= base + up.length) grow(1);
    while (i < base - down.length) grow(-1);
    return i >= base ? up[i - base] : down[base - 1 - i];
  };
  const OUT = 6; // (samples of straight road kept outside the tunnel's far end)
  // The place to cut on side d, for something at least `far` samples from sample i: just outside the first tunnel that far off (null: none built yet).
  function cutAt(i, d, far) {
    let c = null; for (const t of tunnels) { if (!Number.isFinite(t.a) || (t.fork && (t.back ? d > 0 : d < 0))) continue; /* (a fork goes whole) */ const q = d < 0 ? t.a - OUT : t.b + OUT; if ((q - i) * d >= far && (c === null || (q - c) * d < 0)) c = q; }
    return c;
  }
  function cut(d, c) {
    const s = get(c), t = tunnels.find((q) => (d < 0 ? q.a - OUT : q.b + OUT) === c); if (!t || drift) return false;
    get(c + d); get(c - d * 200); const n = past.length + 1, [r0, r1] = [base - down.length, base + up.length - 1];
    // (what the visit has already: behind, back to the last cut there; ahead, only what is sure to be laid by now: a fork up there may or may not have been come to)
    const q0 = s.st - d, to = d > 0 ? side[-1].from ?? -Infinity : get(c + 200).st, near = regionOf(q0), high = near === 'market' && endsOf(q0).includes(MARKET_HIGH), had = []; for (let q = q0; inVisit(q, s.st) && (q - to) * d >= 0; q -= d) had.push(regionOf(q));
    // what is kept stays what it is, whatever it was drawn by
    const in0 = d < 0 ? s.st + 1 : get(r0).st, in1 = d < 0 ? get(r1).st : s.st - 1;
    for (let q = in0; q <= in1; q++) { const e = endsOf(q), k = era(q); if (e) ends.set(q, e); regionOf(q); eras.set(q, k); }
    for (const M of [regs, ends, eras, coves]) for (const q of [...M.keys()]) if ((q - s.st) * d >= 0) M.delete(q);
    if (d < 0) { if (c >= base) { up.splice(0, c - base); base = c; down.length = 0; } else down.length = base - c; }
    else if (c >= base) up.length = c - base + 1; else { down.splice(0, base - 1 - c); base = c + 1; up.length = 0; }
    const gone = (a) => (a - c) * d > 0;
    for (const L of [tunnels, bridges]) for (let q = 0; q < L.length; q++) if (Number.isFinite(L[q].a) && gone(L[q].a)) L[q] = { a: Infinity, b: -Infinity, name: '', kind: '' }; // (the others keep their numbers)
    for (const L of [laybys, pullins, wides]) { let w = 0; for (const e of L) if (!gone(e.first ?? e.a ?? e)) L[w++] = e; L.length = w; }
    { let w = 0; for (const q of forks) if (!gone(q.X ?? q.a)) forks[w++] = q; forks.length = w; }
    side[d] = { st: s.st, n, from: s.st, had, near, high, chain: new Map() }; if (d < 0) side[1].st = Math.max(side[1].st, in1 + 1); else side[-1].st = Math.min(side[-1].st, in0 - 1);
    gens[d] = { d, n, rand: random((seed * 7919 + (d > 0 ? 13 : 977) + n * 15485863) | 0), sinceTun: t.b - t.a + 1 + 2 * OUT, sinceBr: 400, sinceLay: 60, sincePull: 90, first: false, st: s.st, after: t.fork ? s.st : undefined };
    if (t.back) { const f = forks.find((q) => q.tunB === tunnels.indexOf(t)); if (f) { f.keptB = {}; f.nB[f.tookB] = n; f.kindsB[f.tookB] = undefined; f.kindsB[f.tookB] = before(f, f.st - 1); side[d].chain.set(s.st, f.kindsB[f.tookB]); } }
    else if (t.fork) { const f = forks.find((q) => q.tun === tunnels.indexOf(t)); if (f) { f.n[f.took] = n; f.kinds[f.took] = undefined; f.kinds[f.took] = beyond(f, f.st + 1); side[d].chain.set(s.st, f.kinds[f.took]); } }
    past.push([d, c]); return true;
  }
  return {
    wideOf: (i) => { for (const w of wides) if (i >= w.a && i <= w.b) { if (w.n0 === undefined) { const N = Math.ceil(NOSE * WIDE[w.kind].taper) + APPROACH; w.n0 = w.a + N; w.n1 = w.b - N + 1; } return w; } return null; },
    get, cut, cutAt, past, era, forks, forkAt, route, choose, range: () => [base - down.length, base + up.length - 1],
    tunnels, bridges, laybys, pullins, wides, laneFlip, coves, endsOf, regionOf, cityOf, oldOf, realmOf, isShore, realms,
  };
}

// past: the cuts already made in this road, in order ([[side, sample] …]: course.past), to have the same road again; near: metres to start from then.
export function createWorld(seed = 1, { style = 'coast', past = [], near = 0, countries = null } = {}) {
  const memory = remember();
  const path = makePath(seed, style, countries);
  for (const [d, c] of past) { if (d >= 2) { path.get(c + 8); const f = path.forks.find((q) => q.F === c); if (!f) break; path.choose(f, (d - 2) & 1, d >= 4 ? -1 : 1); continue; } path.get(c + d * 8); if (!path.cut(d, c)) break; } // ([side, where it was cut], or [2 + the arm taken, where the fork is])
  const HOME = past.length ? Math.round(near / DS) : 0; // (what is built first is built round here)
  const S = (i) => path.get(i);
  // How much sample i is in a town / a village (1 in one, 0 → 1 through the tunnel into it).
  // A causeway's sea comes in only past the tunnel (its hill stays solid over the bore):
  // the headland it leaves tapers away into the water over CAUSE_IN samples.
  const CAUSE_IN = 40, causeCache = new Cache();
  function causeW(i) {
    let w = causeCache.get(i);
    if (w !== undefined) return w;
    const p = S(i);
    w = 0;
    if (path.regionOf(p.st) === 'causeway' && p.tun < 0 && !(p.bl > 0)) {
      let d = CAUSE_IN;
      for (let j = 1; j < CAUSE_IN; j++) if (S(i - j).tun >= 0 || S(i + j).tun >= 0) { d = j; break; }
      w = smooth(d / CAUSE_IN);
    }
    if (causeCache.size > 50000) causeCache.clear();
    causeCache.set(i, w);
    return w;
  }
  // How much the road at sample i is a forest track's dirt: none in a tunnel or on a
  // bridge, the asphalt giving way to it from DIRT_IN[0] to DIRT_IN[1] samples past them.
  const DIRT_IN = [15, 60], dirtCache = new Cache();
  function dirtW(i) {
    let w = dirtCache.get(i);
    if (w !== undefined) return w;
    const p = S(i);
    w = 0;
    if (path.regionOf(p.st) === 'forest' && p.tun < 0 && p.br < 0 && !(p.bl > 0)) {
      let d = DIRT_IN[1];
      for (let j = 1; j < DIRT_IN[1]; j++) { const a = S(i - j), b = S(i + j); if (a.tun >= 0 || a.br >= 0 || b.tun >= 0 || b.br >= 0) { d = j; break; } }
      w = smooth(THREE.MathUtils.clamp((d - DIRT_IN[0]) / (DIRT_IN[1] - DIRT_IN[0]), 0, 1));
    }
    if (dirtCache.size > 50000) dirtCache.clear();
    dirtCache.set(i, w);
    return w;
  }
  const regionW = (i, kind) => {
    if (kind === 'causeway') return causeW(i);
    const p = S(i), a = path.regionOf(p.st) === kind ? 1 : 0;
    if (!(p.bl > 0)) return a;
    const b = path.regionOf(p.st + 1) === kind ? 1 : 0;
    return a + (b - a) * smooth(p.bl);
  };
  const inTown = (i) => regionW(i, 'town') > 0.5, inVillage = (i) => regionW(i, 'village') > 0.5;
  const ENG_KINDS = ['shore', 'boulevard', 'cotswold', 'moor', 'downs', 'gorge', 'mill', 'holloway', 'cove', 'market', 'lake', 'cross', 'corniche', 'perche', 'clue', 'firs', 'alpe', 'rim', 'mani', 'pillars', 'ruins', 'slate', 'olives', 'stavri', 'vignes', 'croisee'];
  // How much of sample i belongs to one country (a shore road is whole one of the two it joins: realms.js), 0 → 1 through the tunnel into it.
  // eng: England's, its look. abroad: anywhere but Japan, whose roadside (houses, shrines, sakura, cedars, guardrail …) stays out where this is over 0.5.
  const partOf = (i, is) => { const p = S(i), a = is(p.st) ? 1 : 0; if (!(p.bl > 0)) return a; const b = is(p.st + 1) ? 1 : 0; return a + (b - a) * smooth(p.bl); };
  const isEng = (st) => path.realms.owner(st).id === 'england', isAbroad = (st) => path.realms.owner(st).id !== 'japan';
  const eng = (i) => partOf(i, isEng), abroad = (i) => partOf(i, isAbroad);
  const azur = (i) => partOf(i, (st) => path.realms.owner(st).id === 'riviera'); // (the Riviera's)
  const greek = (i) => partOf(i, (st) => path.realms.owner(st).id === 'greece'); // (Greece's, its shore road too: hellas.js)
  const quayF = (i) => partOf(i, (st) => path.isShore(st) && path.realms.owner(st).id === 'greece'); // (its sea front: quayfront.js)
  const frontW = (i) => partOf(i, (st) => path.isShore(st) && path.realms.owner(st).id === 'riviera'); // (the Riviera's sea front: seafront.js)
  const engW = (i, kind) => (kind === 'shore' ? partOf(i, (st) => path.isShore(st) && isEng(st)) : regionW(i, kind)); // (only an English shore road has England's villas, huts and lamps)
  // The mountain side has an open gutter (mizo) under a wooded bank — except where it's a
  // town's, a village's or a port's (their own edges: no gutter, so no grates, no gutter grip).
  const woodedBank = (i) => !inTown(i) && !inVillage(i) && regionW(i, 'port') <= 0.5 && regionW(i, 'causeway') <= 0.5 && regionW(i, 'forest') <= 0.5 && regionW(i, 'industry') <= 0.5 && regionW(i, 'tea') <= 0.5 && regionW(i, 'tsuji') <= 0.5 && regionW(i, 'freeway') <= 0.5 && abroad(i) <= 0.5;
  // How much of this side is a quay (a harbour's sea side, either side of a port) or a
  // causeway's rock bank: no trees, no houses.
  const quayW = (i, side) => regionW(i, 'port') + regionW(i, 'freeway') + regionW(i, 'causeway') + regionW(i, 'industry') + regionW(i, 'tea') + (side === VAL ? regionW(i, 'harbour') : 0);
  const TOWN_WALL = HALF + 2.35; // the block walls along a town's road, from the centre line
  const group = new THREE.Group();
  group.name = 'world';

  // ---- deterministic noise, by sample number ----
  const H0 = Math.imul(seed | 0, 0x9e3779b1) ^ 0x5bd1e995;
  function hash(a, b = 0, c = 0) {
    let h = H0 ^ Math.imul(a | 0, 0x85ebca6b);
    h = Math.imul(h ^ (h >>> 15), 0x2c1b3c6d) ^ Math.imul(b | 0, 0xcc9e2d51);
    h = Math.imul(h ^ (h >>> 12), 0x297a2d39) ^ Math.imul(c | 0, 0x1b873593);
    h = Math.imul(h ^ (h >>> 15), 0x85ebca6b);
    h ^= h >>> 13;
    h = Math.imul(h, 0xc2b2ae35);
    h ^= h >>> 16;
    return (h >>> 0) / 4294967296;
  }
  const ids = new Map();
  const ch = (name) => {
    let v = ids.get(name);
    if (v === undefined) { v = 0x811c9dc5; for (const c of name) v = Math.imul(v ^ c.charCodeAt(0), 16777619); ids.set(name, v); }
    return v;
  };
  const noise = (name, i, span = 8) => {
    const c = ch(name), f = i / span, k = Math.floor(f);
    const a = hash(c, k) * 2 - 1, b = hash(c, k + 1) * 2 - 1;
    return a + (b - a) * smooth(f - k);
  };

  // ---- along the road ----
  const tangent = (i) => { const h = S(i).h; return [Math.sin(h), Math.cos(h)]; };
  // A point `off` metres to the left of the centre line (along the road's normal).
  const pt = (i, off, y) => { const p = S(i); return [p.x + Math.cos(p.h) * off, y, p.z - Math.sin(p.h) * off]; };
  // The same at a fractional sample f (between samples).
  const ptF = (f, off, y) => {
    const i = Math.floor(f), u = f - i, a = S(i), b = S(i + 1), h = a.h + (b.h - a.h) * u;
    return [a.x + (b.x - a.x) * u + Math.cos(h) * off, y, a.z + (b.z - a.z) * u - Math.sin(h) * off];
  };
  // Along one arm of a fork (makePath: Forks): the first keeps to the mountain, the second to the sea; anywhere else, the road.
  const armS = (w) => (i) => { const f = path.forks.length ? path.forkAt(i) : null; return f && i < f.e ? f.arms[w][i - f.F] : S(i); }, /* (the last sample is where the way taken goes on as the ordinary road: never the other arm's) */ SA = armS(0), SB = armS(1);
  const ptOf = (G) => (i, off, y) => { const p = G(i); return [p.x + Math.cos(p.h) * off, y, p.z - Math.sin(p.h) * off]; }, ptA = ptOf(SA), ptB = ptOf(SB);
  const ptFOf = (G) => (f, off, y) => { const i = Math.floor(f), u = f - i, a = G(i), b = G(i + 1), h = a.h + (b.h - a.h) * u; return [a.x + (b.x - a.x) * u + Math.cos(h) * off, y, a.z + (b.z - a.z) * u - Math.sin(h) * off]; };
  // How far out on `side` the road's own edge is moved: by a lay-by, or by a fork's other arm (toward the mountain only inside its tunnel: lm).
  // An avenue's pavement (and all beyond it) stands further out than its tarmac by the strip its trees are in.
  const outBy = (p, side) => (side === VAL ? p.lay : p.lm ?? 0) + (p.wk === 'avenue' ? beltOf('avenue', p.wd) : 0), streetOut = (i) => { const p = S(i); return p.wk ? outBy(p, 1) : 0; };
  // A point on the land `off` metres out from the centre line on `side`: along the
  // normal for the first metres past the edge, then straight across the coast.
  function landPt(i, side, off, y) {
    const p = S(i);
    const base = HALF + outBy(p, side) + NEAR;
    const o = Math.min(off, base);
    return [p.x + Math.cos(p.h) * o * side + (off > base ? side * (off - base) : 0), y, p.z - Math.sin(p.h) * o * side];
  }
  const absK = (i, span) => { let m = 0; for (let j = -span; j <= span; j++) m = Math.max(m, Math.abs(S(i + j).k)); return m; };
  // (a bridge counts too: the roadside keeps clear of both)
  const tunnelNear = (i, span) => { for (let j = -span; j <= span; j++) { const p = S(i + j); if (p.tun >= 0 || p.br >= 0 || p.cx) return true; } return false; };
  // How far down into the ravine the land under a bridge sample goes: 0 at the abutments
  // (the bank stays up at road level under the first two spans, so it meets the deck's
  // walkway with no gap), 1 across the middle of the span.
  const BANK = 2.5; // samples
  const ravine = (i) => {
    const p = S(i);
    if (p.br < 0) return 0;
    const b = path.bridges[p.br], n = b.b - b.a + 1, e = Math.min(i - b.a + 0.5, b.b - i + 0.5) - BANK;
    return smooth(THREE.MathUtils.clamp(e / ((n - 2 * BANK) * (b.kind === 'river' ? 0.12 : 0.24)), 0, 1));
  };
  const ravineKind = (i) => { const p = S(i); return p.br >= 0 ? path.bridges[p.br].kind : null; };
  // Wide roads (lanes.js): the cross-section at sample i, or between two (null: an ordinary road).
  const wideAt = (f) => { const i = Math.floor(f), a = S(i); if (!a.wk) return null; const b = S(i + 1), t = f - i; return profile(a.wk, a.wd + ((b.wk ? b.wd : 0) - a.wd) * t, HALF); };
  const BRIDGE_RAIL = HALF + 0.75; // the bridge's parapet rail, from the centre line
  // Barriers, measured from the centre line: guardrail on the valley side (out past a
  // lay-by), the foot of the cliff on the mountain side, walls in a tunnel.
  // (an avenue's: the pipe fence behind its kerb, once there is room for one)
  const limit = (i, side) => { const p = S(i); return p.wk === 'avenue' ? HALF + p.lay + THREE.MathUtils.lerp(TOWN_WALL - HALF - 0.15, 0.62, smooth(THREE.MathUtils.clamp((p.wd - 0.3) / 0.3, 0, 1))) : p.wk === 'freeway' ? HALF + p.lay + 0.85 - 0.8 * Math.min(1, p.wd * 6) : p.tun >= 0 ? TUNNEL_W : p.br >= 0 ? BRIDGE_RAIL : p.wk || inTown(i) ? TOWN_WALL - 0.15 + (p.wk ? outBy(p, side) : 0) : abroad(i) > 0.5 ? HALF + 1.0 + (side === VAL ? p.lay : 0) : regionW(i, 'forest') > 0.5 && !isCliff(i, side) ? HALF + 0.4 : (isCliff(i, side) ? HALF + 1.05 : HALF + 0.85) + (side === VAL ? p.lay : 0); };

  // ---- what's where: found by walking along the centre line from the last answer ----
  function scan(x, z) {
    const [a, b] = path.range();
    let best = a, bd = Infinity;
    for (let j = a; j <= b; j++) { const p = S(j), d = (p.x - x) ** 2 + (p.z - z) ** 2; if (d < bd) { bd = d; best = j; } }
    return best;
  }
  function climb(hint, x, z) {
    const d = (j) => { const p = S(j); return (p.x - x) ** 2 + (p.z - z) ** 2; };
    const [r0, r1] = path.range(); // (a hint from before the road there was forgotten: never grown back just to look)
    let i = Math.min(r1, Math.max(r0, hint.i)), di = d(i);
    if (di > 80 * 80) { i = scan(x, z); di = d(i); }
    for (let a = d(i + 1); a < di; a = d(i + 1)) { i++; di = a; }
    for (let a = d(i - 1); a < di; a = d(i - 1)) { i--; di = a; }
    hint.i = i;
    return i;
  }
  // Where across an ordinary lane (as if the road had two) a place on a wide one is: every lane has its own two wheel tracks.
  function laneLat(f, d) { const P = wideAt(f), a = Math.abs(d); if (!P || a > P.edge + 0.3 || a < P.in) return Math.sign(d || 1) * 4.2; let b = 0; for (let n = 1; n < P.lanes.length; n++) if (P.w[n] > 0 && Math.abs(a - P.lanes[n]) < Math.abs(a - P.lanes[b])) b = n; return Math.sign(d || 1) * Math.max(0.4, Math.min(4.2, 2.25 + a - P.lanes[b])); }
  const phys = { i: 0 }, view = { i: 0 }, phys2 = { i: 0 };
  const hit = { i: 0, u: 0, d: 0, lx: 0, lz: 0 };
  // `hint`: where the last lookup for this car ended (each car keeps its own, so two cars
  // far apart don't each send the other's lookups back to a full scan).
  function nearest(x, z, hint = phys) {
    const c = climb(hint, x, z);
    let bestD = Infinity;
    for (let i = c - 2; i <= c + 1; i++) {
      const a = S(i), b = S(i + 1);
      const ex = b.x - a.x, ez = b.z - a.z;
      const u = THREE.MathUtils.clamp(((x - a.x) * ex + (z - a.z) * ez) / (ex * ex + ez * ez), 0, 1);
      const px = a.x + ex * u, pz = a.z + ez * u;
      const dist = Math.hypot(x - px, z - pz);
      if (dist < bestD) {
        bestD = dist;
        hit.i = i;
        hit.u = u;
        const h = a.h + (b.h - a.h) * u;
        hit.lx = Math.cos(h);
        hit.lz = -Math.sin(h);
        hit.d = (x - px) * hit.lx + (z - pz) * hit.lz;
      }
    }
    return hit;
  }
  // The same for a car: at a fork, on whichever arm is nearer (hit.f, hit.arm), its number and place across counted along that arm, and hit.lay what lies
  // beside the edge there that can be driven on (a lay-by; not the other arm).
  function onRoad(x, z, hint = phys) {
    const F = path.forks; if (!F.length) { nearest(x, z, hint); hit.f = null; hit.arm = 0; hit.lay = S(hit.i).lay; return hit; }
    const c = climb(hint, x, z), f = path.forkAt(c) ?? path.forkAt(c + 4) ?? path.forkAt(c - 4); if (!f) { nearest(x, z, hint); hit.f = null; hit.arm = 0; hit.lay = S(hit.i).lay; return hit; }
    let best = Infinity;
    const seg = (a, b, i, w) => {
      const ex = b.x - a.x, ez = b.z - a.z, u = THREE.MathUtils.clamp(((x - a.x) * ex + (z - a.z) * ez) / (ex * ex + ez * ez), 0, 1), px = a.x + ex * u, pz = a.z + ez * u, l = Math.hypot(x - px, z - pz);
      if (l < best) { best = l; const h = a.h + (b.h - a.h) * u; hit.i = i; hit.u = u; hit.arm = w; hit.lx = Math.cos(h); hit.lz = -Math.sin(h); hit.d = (x - px) * hit.lx + (z - pz) * hit.lz; }
    };
    for (let i = c - 2; i <= c + 1; i++) if (i < f.F || i >= f.e) seg(S(i), S(i + 1), i, 0);
    for (let w = 0; w < 2; w++) {
      const A = f.arms[w], n = A.length - 1, d = (j) => (A[j].x - x) ** 2 + (A[j].z - z) ** 2; let j = Math.min(n, Math.max(0, c - f.F)); while (j < n && d(j + 1) < d(j)) j++; while (j > 0 && d(j - 1) < d(j)) j--;
      for (let q = Math.max(0, j - 1); q <= Math.min(n - 1, j); q++) seg(A[q], A[q + 1], f.F + q, w);
    }
    hit.f = hit.i >= f.F && hit.i < f.e ? f : null; if (hit.f) hint.i = hit.i; /* (half way through, the numbers go over to the other arm: a car on this one was stuck at the last before) */ hit.lay = hit.f ? 0 : S(hit.i).lay; return hit;
  }
  // Between a fork's arms: the inner side of either.
  const between2 = (h, side) => h.f && !h.f.x && h.i < h.f.a && side === (h.arm ? MTN : VAL);
  let shutForks = false; // (a race, or more than one player: only the arm that is the road now is open)
  // Ground of several kinds at once (dirt.js under): grip and the rest between them, in tenths (the tyres ask often: no
  // new object each time).
  const mixCache = new Cache(), MIX = ['dirt', 'gravel', 'grass', 'earth', 'asphalt'], share = [0, 0, 0, 0, 0, 0], FIELDS = [['grip', 1], ['wide', 1], ['fall', 1], ['rolling', 0], ['drag', 0], ['plough', 0]], POOL = 12; // (mm: a rut's puddle)
  let mixGrip = 1;
  function mixed(T, W) {
    const age = CL.grip + CL.frostStep; if (mixGrip !== age) { mixCache.clear(); mixGrip = age; }
    const pool = T === WET ? Math.round(W[5] * smoothstep3(0.4, 0.9, CL.uWet.value * (1 - CL.uRoadSnow.value)) * 5) : 0; let key = (T === WET ? 1 : 0) * 6 + pool, sum = 0, most = 0; for (let n = 0; n < 5; n++) { const q = Math.round(W[n] * 10); W[n] = q; sum += q; key = key * 11 + q; if (q > W[most]) most = n; }
    let m = mixCache.get(key);
    if (!m) { m = { name: ['dirt', 'loose', 'turf', 'loose', 'asphalt'][most] }; // (its own names: loose and turf in the middle of a track are still the road)
      for (const [f, plain] of FIELDS) m[f] = MIX.reduce((a, k, n) => a + (T[k][f] ?? plain) * W[n], 0) / sum; if (pool) m.pool = (POOL * pool) / 5; if (T === WET && CL.frosty) { const F = roadFrost(0.8 * (W[0] / sum), 0, 0); if (F) snowed(m, F, { ...m }); } mixCache.set(key, m); }
    return m;
  }
  // Clean asphalt beside a track: the dirt carried out on to it is grit under the tyres until the rain takes it.
  const dusty = [];
  function dustOn(k) { return dusty[k] ??= { ...SURFACES.asphalt, grip: 1 - 0.012 * k }; }
  function surface(x, z, hint) {
    const h = onRoad(x, z, hint);
    let a = Math.abs(h.d);
    const p = S(h.i);
    const T = p.tun >= 0 || rouge.holed(h.i) ? SURFACES : WET; // (dry in a tunnel, and under a rib of the red gorge)
    if (h.f?.x && h.f.q(h.i) < h.f.a) { const q = crossroads.pen(h, x, z); return q < 0 ? T === WET && (CL.grip < 1 || CL.frosty) ? wetRoad(x, z, h.d, 0) : T.asphalt : q < 0.5 ? T.shoulder : T.grass; }
    if (a <= HALF && !p.wk) { if (a > HALF - 0.15 && hairKerb(h.i, Math.sign(h.d)) && edge.surface(h.i + h.u, Math.sign(h.d), a) === 'paint') return T.paint; if (dirt.on(h.i)) return mixed(T, dirt.under(h.i + h.u, h.d, share)); if (T === WET && (CL.grip < 1 || CL.frosty)) return wetRoad(x, z, h.d, CL.ice > 0.01 ? ice.at((h.i + h.u) * DS, h.d) : 0); const g = regionW(h.i, 'forest') > 0 ? Math.round(10 * dirt.dust(h.i)) : 0; return g ? dustOn(g) : T.asphalt; }
    if (p.wk && a <= HALF + p.lay + (S(h.i + 1).lay - p.lay) * h.u) return T === WET && (CL.grip < 1 || CL.frosty) ? wetRoad(x, z, laneLat(h.i + h.u, h.d)) : T.asphalt;
    const side = Math.sign(h.d); if (between2(h, side)) return h.i < h.f.nose ? T.asphalt : a < HALF + 0.5 ? T.shoulder : T.grass;
    if (h.f && h.arm && side === VAL && h.i < h.f.a) a += p.lay; // (its outside is the road's own edge, moved out by the first arm's reckoning)
    const on = edge.surface(h.i + h.u, side, a); if (on) return T[on]; // (a kerb, a walk, a gutter)
    if (regionW(h.i, 'forest') > 0.5 && p.tun < 0 && p.br < 0) return dirt.on(h.i) && a <= HALF + 0.95 ? T.earth : T.grass;
    if (side === VAL && !p.wk && a <= HALF + h.lay) return T === WET ? wetRoad(x, z, h.d) : T.asphalt;
    if (a > HALF + 30 || p.wk === 'avenue') return p.wk && a < HALF + 30 ? T.shoulder : T.grass;
    if (p.tun >= 0) return T.shoulder;
    const o = a - HALF - (side === VAL ? p.lay : 0), v = verge.surface(h.i + h.u, side, o); if (v) return T[v]; // (verge.js: what it drew there)
    if (p.br < 0 && eng(h.i) > 0.5 && o > 0.1 && !inTown(h.i)) return T.grass; // (England's verges are turf up to the tarmac)
    return isCliff(h.i, side) || (side === MTN && a <= HALF + 0.95 && woodedBank(h.i)) ? T.gutter : T.shoulder;
  }
  // The air a car is in: how dense (warm air and high roads thin it) and the wind, by how open the road is there. Gusts go
  // by the clock on the wall, so two players in one storm get the same one; nothing in them is quicker than a hand can answer.
  const HIGH = [['freeway', 60], ['forest', 700], ['tea', 500], ['moor', 500], ['downs', 120], ['gorge', 260], ['mill', 140], ['holloway', 170], ['cove', 60], ['lake', 160], ['corniche', 60], ['perche', 90], ['rim', 200], ['mani', 120], ['pillars', 130], ['ruins', 130], ['slate', 130], ['olives', 110], ['stavri', 110], ['vignes', 110], ['croisee', 110], ['clue', 200], ['firs', 110], ['alpe', 150], ['cotswold', 150], ['cross', 150], ['market', 40], ['town', 100], ['village', 150]], LOW = ['harbour', 'port', 'causeway', 'industry', 'shore'];
  const gustN = (k, n) => { const i = Math.floor(k), f = k - i, u = f * f * (3 - 2 * f), h = (q) => 2 * puddleHash(q % 9973, n) - 1; return h(i) + (h(i + 1) - h(i)) * u; };
  function openness(i) {
    const p = S(i); if (p.tun >= 0) return 0; if (p.br >= 0) return 1.5;
    if (inTown(i)) return 0.5; const w = regionW(i, 'forest'); if (w > 0.5) return 0.3;
    if (LOW.some((k) => regionW(i, k) > 0.5)) return 1.2; return isCliff(i, 1) && isCliff(i, -1) ? 0.5 : 1;
  }
  const airs = (hint) => { const A = { rho: 1.2, x: 0, z: 0 }; let alt = null;
    return (x, z) => {
      const h = nearest(x, z, hint), i = h.i, W = CL.wind; let up = 300; for (const [k, m] of HIGH) if (regionW(i, k) > 0.5) up = m; for (const k of LOW) if (regionW(i, k) > 0.5) up = 5;
      alt = alt == null ? up : alt + (up - alt) * 0.0006; A.rho = (353 / (CL.sky.air + 273)) * Math.exp(-alt / 8400);
      const mean = Math.hypot(W.x, W.z); if (mean < 0.05) { A.x = A.z = 0; return A; }
      const q = h.u * DS, open = (openness(i) * (DS - q) + openness(i + 1) * q) / DS, t = (Date.now() / 1000) % 100000, g = 0.55 * gustN(t / 4, 1) + 0.3 * gustN(t / 1.5, 2) + 0.15 * gustN(t / 0.7, 3), side = gustN(t / 5, 4);
      const w = Math.floor(t / 30), at = t - w * 30 - 4 - 18 * puddleHash(w % 9973, 7), shove = at > 0 && at < 1.5 ? (at < 1.25 ? at / 1.25 : (1.5 - at) / 0.25) : 0; // (now and then one slow push, let go of all at once)
      const k = open * (1 + 0.6 * g + 0.45 * W.gust * shove), c = 0.35 * open * side; A.x = W.x * k - W.z * c; A.z = W.z * k + W.x * c; return A;
    }; };
  // The ground's height across the road's edge at x, z, for a wheel there (edge.js): into P.
  function relief(x, z, hint, P) {
    const h = onRoad(x, z, hint), side = Math.sign(h.d) || 1;
    if (h.f?.x && h.f.q(h.i) < h.f.a) { edge.read(h.i + h.u, side, 0, P); P.nx = side * h.lx; P.nz = side * h.lz; return; }
    edge.read(h.i + h.u, side, between2(h, side) ? 0 : Math.abs(h.d) + (h.f && h.arm && side === VAL && h.i < h.f.a ? S(h.i).lay + (S(h.i + 1).lay - S(h.i).lay) * h.u : 0), P); P.nx = side * h.lx; P.nz = side * h.lz;
  }
  // The road's own small bumps (rough.js). spot(): where a car is on the road, once a tick; at(): what a wheel meets there.
  let bumps = null;
  const rough = (hint) => ({
    s: 0, d: 0, k: 0, tx: 0, tz: 1, nx: 1, nz: 0, on: false, wet: 0, snow: 0,
    spot(x, z) { const h = onRoad(x, z, hint), p = S(h.i); this.s = (h.i + h.u) * DS; this.d = h.d; this.k = h.f ? h.f.arms[h.arm][h.i - h.f.F].k : p.k; this.nx = h.lx; this.nz = h.lz; this.tx = -h.lz; this.tz = h.lx; if (p.wk) this.d = laneLat(h.i + h.u, h.d); this.on = !!p.wk || Math.abs(h.d) < 9 && h.lay === 0 && !h.f || Math.abs(h.d) < 4.5; this.wet = p.tun >= 0 ? 0 : CL.sky.wet; this.snow = p.tun >= 0 ? 0 : CL.sky.snow; },
    at(s, d) { const h = bumps.at(s, d, this.wet, this.snow); this.tack = bumps.tack; return h; }, tack: 1,
    // The side of a rut worn in lying snow: how steeply it falls, that way across the road (0: none).
    rut(x, z, d) {
      const R = CL.uRoadSnow.value; if (!(this.snow > 0.05)) return 0; const a = Math.abs(d), q = a < 2.25 ? a - 1.45 : a - 3.05, y = 0.5 * (x + z), f = (v) => Math.abs((v - Math.floor(v)) * 2 - 1), e = (Math.abs(q) + 0.07 * (f(y * 0.31) + f(y * 0.83 + 0.3) - 1) - 0.24) / 0.12;
      return e * e >= 1 ? 0 : (-Math.sign(q) * Math.sign(d) * RUT * Math.min(1, R * 1.2) * 0.9375 * (1 - e * e) ** 2) / 0.12;
    },
  });
  function collide(x, z, hint, boxes = true) { // (boxes: what stands in a lay-by too; drive.js asks for those by solids())
    const h = onRoad(x, z, hint);
    const side = Math.sign(h.d) || 1;
    if (h.f) { const q = collideFork(h, side, x, z, boxes); if (q !== undefined) return q; }
    if (S(h.i).wk) { const m = median(h); if (m) return m; }
    const lim = limit(h.i, side) + (limit(h.i + 1, side) - limit(h.i, side)) * h.u;
    const pen = Math.abs(h.d) - lim, box = boxes && side === VAL && S(h.i).lay > 0 && !S(h.i).wk ? layby.hit(h.i, x, z) : null; // (what stands in a lay-by, and the cars parked there)
    if (box && box.pen > pen) return box;
    if (!(pen > 0)) return null;
    // Bare rock at the foot of a cliff (not a tunnel wall, a bridge rail or the concrete
    // lattice): its base slopes, so a hit there rides the car up it a little.
    const p = S(h.i), rock = p.tun < 0 && p.br < 0 && isCliff(h.i, side) && !lattice.held(h.i, side); if (p.wk === 'freeway') return { nx: -side * h.lx, nz: -side * h.lz, pen, rock: false, kind: 'concrete' };
    const kind = rock ? 'rock' : p.tun < 0 && abroad(h.i) > 0.5 && jumps.wall(h.i, side) > 0 ? 'stone' : p.tun >= 0 ? 'concrete' : p.br >= 0 ? 'rail' : inTown(h.i) || regionW(h.i, 'market') > 0.5 ? 'house' : regionW(h.i, 'downs') + regionW(h.i, 'gorge') + regionW(h.i, 'holloway') > 0.5 ? 'bank' /* (a mill valley's: stone) */ : abroad(h.i) > 0.5 ? 'stone' : isCliff(h.i, side) ? 'concrete' : regionW(h.i, 'forest') > 0.5 ? 'bank' : 'rail'; // (what it is: hit.js WALLS)
    return { nx: -side * h.lx, nz: -side * h.lz, pen, rock, kind };
  }

  // The middle barrier of a wide road: pushed back to the side it was hit from; its end met nose on, back along the road.
  function median(h) {
    const p = S(h.i), M = WIDE[p.wk].mid, a = Math.abs(h.d), w = path.wideOf(h.i), u = h.i + h.u; if (a >= M || u < w.n0 || u >= w.n1) return null;
    const part = p.wk === 'avenue' ? avenue.partAt(w, u) : [w.n0, w.n1]; if (!part) return null; // (open at a crossing)
    const side = Math.sign(h.d) || 1, fore = (u - part[0]) * DS, aft = (part[1] - u) * DS, end = Math.min(fore, aft), pen = M - a, kind = p.wk === 'avenue' ? 'stone' : 'concrete';
    if (end < pen + 0.6) { const e = fore < aft ? -1 : 1; return { nx: e * -h.lz, nz: e * h.lx, pen: end, rock: false, kind }; }
    return { nx: side * h.lx, nz: side * h.lz, pen, rock: false, kind };
  }

  // At a fork, up to its mouths: the outsides are the road's own, the insides shut from the tip on. undefined: as anywhere (in the tunnels).
  function collideFork(h, side, x, z, boxes) {
    const f = h.f; if (f.x) return f.q(h.i) >= f.a ? undefined : crossroads.hit(h, x, z, boxes, shutForks);
    if (shutForks && h.arm !== f.took && h.i >= f.nose + 6) { const p = f.arms[h.arm][h.i - f.F], pen = (h.i + h.u - f.nose - 6) * DS; if (pen < 4) return { nx: -Math.sin(p.h), nz: -Math.cos(p.h), pen, rock: false, kind: 'rail' }; }
    const box = boxes ? forks.hit(f, x, z) : null; if (h.i >= f.a) return undefined;
    const inside = between2(h, side), lim = inside ? (h.i < f.nose + 1 ? Infinity : HALF + 0.85) : limit(h.i, side) - (side === VAL ? S(h.i).lay : 0), pen = Math.abs(h.d) - lim;
    if (box && box.pen > pen) return box; if (!(pen > 0)) return null;
    const cliff = !inside && isCliff(h.i, side), en = abroad(h.i) > 0.5;
    return { nx: -side * h.lx, nz: -side * h.lz, pen, rock: cliff && !lattice.held(h.i, side), kind: cliff ? 'rock' : en ? 'stone' : 'rail' };
  }

  // A wide road's middle barrier, where it begins and ends: a box, so a car's side can't close over it between two corners.
  const noses = new Map(), MIDW = WIDE.avenue.mid - 0.04;
  function noseOf(i) {
    const w = path.wideOf(i); let end = i < w.n0 + 8 && i > w.n0 - 8 ? w.n0 : i > w.n1 - 8 && i < w.n1 + 8 ? w.n1 : null;
    if (w.kind === 'avenue') { // (an avenue's middle begins and ends at every crossing: both noses there)
      const g = end === null ? avenue.plan(w).gaps.find(([a, b]) => i > a - 8 && i < b + 8) : null, k = g ? `${g[0]}` : end; if (k === null) return null; let L = noses.get(k);
      if (!L) { if (noses.size > 40) noses.clear(); L = (g ? [[g[0], -1], [g[1], 1]] : [[end, end === w.n0 ? 1 : -1]]).map(([e, to]) => { const s = S(e), x = Math.sin(s.h), z = Math.cos(s.h), hl = 4; return { x: s.x + x * to * (hl + 0.25), z: s.z + z * to * (hl + 0.25), ax: x, az: z, hl, hw: MIDW }; }); noses.set(k, L); } return L;
    }
    if (end === null) return null; let L = noses.get(end); if (!L) { if (noses.size > 40) noses.clear(); const s = S(end), d = (end === w.n0 ? 1 : -1) * 4, x = Math.sin(s.h), z = Math.cos(s.h); noses.set(end, L = [{ x: s.x + x * d, z: s.z + z * d, ax: x, az: z, hl: 5.4, hw: WIDE[w.kind].mid }]); } return L; // (from its chequered drums)
  }
  // The boxes near a point that a car's own side could be run into by a corner of: [{ x, z, ax, az, hl, hw }] or null (drive.js).
  const solids = (x, z, hint) => { const i = climb(hint ?? phys, x, z), f = path.forks.length ? path.forkAt(i) : null; if (f) return f.x ? crossroads.solids(f, i) : Math.abs(i - f.nose) < 6 ? forks.solids(f) : null; if (S(i).wk) return noseOf(i); return S(i).lay > 0 || S(i + 3).lay > 0 || S(i - 3).lay > 0 ? layby.solids(i) : null; };

  // ---- the land, in cross-sections along the road ----
  // Each stretch between tunnels has its own lie of the land: the sea-side (+x, VAL) is
  // the valley falling to the sea or a cliff (with a headland beyond it, then the sea),
  // the mountain side (−x, MTN) a cliff or a wooded bank; so cliff and trees can swap
  // sides, or you run between trees on both sides, or between two cliffs. Stretch 0 (the
  // start) is the classic coast unless it is a zone. Inside a tunnel one stretch's land morphs into the next,
  // out of sight. Each side is a list of [offset from the road edge, height, kind].
  const LAYOUTS = [
    { name: 'coast', val: 'valley', mtn: 'cliff' },
    { name: 'swapped', val: 'cliff', mtn: 'wood' },
    { name: 'woods', val: 'valley', mtn: 'wood' },
    { name: 'gorge', val: 'cliff', mtn: 'cliff' },
  ];
  const REGION_LAYOUT = {
    town: { name: 'town', val: 'town', mtn: 'town' }, village: { name: 'village', val: 'village', mtn: 'village' },
    harbour: { name: 'harbour', val: 'harbour', mtn: 'wood' }, port: { name: 'port', val: 'port', mtn: 'port' },
    causeway: { name: 'causeway', val: 'causeway', mtn: 'causeway' },
    forest: { name: 'forest', val: 'forest', mtn: 'forest' },
    industry: { name: 'industry', val: 'industry', mtn: 'industry' }, tea: { name: 'tea', val: 'tea', mtn: 'tea' }, tsuji: { name: 'tsuji', val: 'tsuji', mtn: 'tsuji' }, freeway: { name: 'freeway', val: 'freeway', mtn: 'freeway' },
    ...Object.fromEntries(ENG_KINDS.map((k) => [k, { name: k, val: k, mtn: k }])),
  };
  const layoutOf = (st) => {
    const reg = path.regionOf(st);
    if (reg) return REGION_LAYOUT[reg]; // (the start too, where it lies in a zone: else the coast's cliff stands through the zone's own hill)
    if (st === 0) return LAYOUTS[0];
    const u = hash(ch('layout'), st);
    return LAYOUTS[u < 0.34 ? 0 : u < 0.56 ? 1 : u < 0.8 ? 2 : 3];
  };
  // How much of a cliff side `side` is at sample i (0 or 1, in between inside tunnels).
  function cliffness(i, side) {
    const p = S(i), key = side === VAL ? 'val' : 'mtn';
    const a = layoutOf(p.st)[key] === 'cliff' ? 1 : 0;
    if (!(p.bl > 0)) return a;
    const b = layoutOf(p.st + 1)[key] === 'cliff' ? 1 : 0;
    return a + (b - a) * smooth(p.bl);
  }
  const isCliff = (i, side) => cliffness(i, side) > 0.5;
  // Profiles, [offset, height, kind, noise], sampled on each side's own offsets.
  const CLIFF = [
    [0.1, 0.03, 'gutter', 0], [0.25, -0.3, 'gutter', 0], [0.75, -0.3, 'gutter', 0], [0.9, 0.05, 'gutter', 0],
    [1.15, 0.05, 'base', 0], [2.4, 5, 'rock', 1.6], [4.2, 12, 'rock', 2.6], [7.2, 20, 'rock', 3.4], [12, 26, 'moss', 3.6], [20, 33, 'forest', 3],
  ];
  const HEADLAND = [ // past a sea-side cliff: wooded top, then down to the water
    [28, 38, 'forest', 3], [40, 44, 'forest', 4], [50, 46, 'forest', 4], [75, 38, 'forest', 5], [95, 24, 'forest', 5],
    [120, 2, 'slope', 4], [145, -26, 'rock', 3], [170, -44.5, 'sea', 0],
  ];
  const VALLEY = [
    [0.9, 0.015, 'shoulder', 0], [2.6, -0.35, 'verge', 0.1], [6, -4, 'slope', 1], [14, -12, 'slope', 2.4], [28, -23, 'slope', 3.4],
    [50, -34, 'slope', 4], [80, -41, 'beach', 1.2], [110, -44.5, 'sea', 0], [170, -44.5, 'sea', 0],
  ];
  const WOOD = [ // a wooded bank rising gently behind an open concrete gutter (mizo)
    [0.1, 0.03, 'gutter', 0], [0.25, -0.3, 'gutter', 0], [0.75, -0.3, 'gutter', 0], [0.9, 0.05, 'gutter', 0],
    [1.15, 0.05, 'base', 0], [2.4, 0.5, 'verge', 0.3], [4.2, 1.4, 'woods', 0.6], [7.2, 3, 'woods', 1], [12, 6, 'woods', 1.6], [20, 11, 'forest', 2.2],
  ];
  // A town: level ground both sides (a pavement, then the plots), the mountains rising
  // behind on one side and the slope down to the sea past the plots on the other.
  const TOWN_M = [[0.1, 0.03, 'pave', 0], [1.15, 0.05, 'pave', 0], [2.4, 0.08, 'yard', 0], [20, 0.25, 'yard', 0.05]];
  const TOWN_V = [[0.1, 0.03, 'pave', 0], [1.15, 0.05, 'pave', 0], [2.4, 0.08, 'yard', 0], [22, 0.15, 'yard', 0.05], [28, -4, 'slope', 1],
    [50, -30, 'slope', 3], [80, -41, 'beach', 1.2], [110, -44.5, 'sea', 0], [170, -44.5, 'sea', 0]];
  // A village: rice paddies in tiers (paddies.js), down to a bluff over the sea and gently up to the wood. Where a
  // railway crosses, the land is level (villFlat).
  const VILL_M = [[0.1, 0.015, 'shoulder', 0], [0.9, 0, 'verge', 0], [2.4, -0.3, 'paddy', 0.05], [9.5, 0.1, 'paddy', 0], [20, 1.3, 'paddy', 0]];
  const VILL_V = [[0.1, 0.015, 'shoulder', 0], [0.9, 0, 'verge', 0], [2.4, -0.3, 'paddy', 0.05], [9.5, -0.6, 'paddy', 0], [20, -1.6, 'paddy', 0], [40, -4.2, 'paddy', 0.3], [75, -10.2, 'paddy', 0.3], [95, -13.5, 'paddy', 0.3],
    [120.05, -41.5, 'rock', 0], [145, -44.5, 'sea', 0], [170, -44.5, 'sea', 0]];
  const villFlat = (o, y) => (o < 2.5 ? y : o <= 95 ? -0.35 : y);
  // A fishing harbour: the road along the top of a concrete apron, the quay's edge QUAY_H m
  // out from the road's edge, a sheer wall down to the water (the road is down by the sea
  // there: elevation's dip). A port: the same, wider (the container yard and the cranes).
  const QUAY_H = 40, QUAY_P = 120;
  const HARB_V = [[0.1, 0.015, 'shoulder', 0], [0.9, 0, 'verge', 0], [2.4, 0.05, 'quay', 0], [QUAY_H, 0.12, 'quay', 0], [QUAY_H + 0.05, -44.5, 'quay', 0], [QUAY_H + 0.06, -44.5, 'sea', 0], [170, -44.5, 'sea', 0]];
  const PORT_V = [[0.1, 0.015, 'shoulder', 0], [0.9, 0, 'verge', 0], [2.4, 0.05, 'quay', 0], [QUAY_P, 0.12, 'quay', 0], [QUAY_P + 0.05, -44.5, 'quay', 0], [QUAY_P + 0.06, -44.5, 'sea', 0], [170, -44.5, 'sea', 0]];
  const PORT_M = [[0.1, 0.015, 'shoulder', 0], [0.9, 0, 'verge', 0], [2.4, 0.05, 'quay', 0], [20, 0.1, 'quay', 0]];
  // A causeway (海中道路): the road on a low bank out across the sea, a level crown, then down into the water at about
  // 1 in 1.5, both sides. (The road is 2.6 m above the sea there, and what lies between is squashed 17 times by the
  // lift: -20 here is 1.2 m down.) armour.js packs the stones on it.
  const CAUSE = [[0.1, 0.015, 'shoulder', 0], [0.9, 0, 'verge', 0], [2.4, -0.02, 'verge', 0], [4.2, -20, 'armour', 2], [5.6, -36, 'armour', 3], [7.2, -46.2, 'armour', 0], [9.5, -47.5, 'sea', 0], [170, -47.5, 'sea', 0]];
  // A forest track (林道): a raised dirt mound along each edge (the earth graded off the
  // track), then the wood close in, up the mountain side and down toward the sea on the other.
  const FOREST_M = [[0.1, 0.02, 'dirt', 0], [0.25, 0.06, 'dirt', 0], [0.75, 0.32, 'dirt', 0.03], [0.9, 0.42, 'dirt', 0.04], [1.15, 0.52, 'dirt', 0.05], [2.4, 0.45, 'woods', 0.2], [4.2, 1, 'woods', 0.4], [7.2, 2, 'woods', 0.8], [12, 4, 'forest', 1.4], [20, 8, 'forest', 2]];
  const FOREST_V = [[0.1, 0.02, 'dirt', 0], [0.25, 0.06, 'dirt', 0], [0.75, 0.3, 'dirt', 0.03], [0.9, 0.4, 'dirt', 0.04], [1.15, 0.48, 'dirt', 0.05], [2.4, 0.05, 'woods', 0.2], [6, -2, 'woods', 0.8], [14, -7, 'forest', 2], [28, -16, 'forest', 3],
    [50, -28, 'forest', 4], [80, -38, 'forest', 3], [110, -43, 'beach', 1], [145, -44.5, 'sea', 0], [170, -44.5, 'sea', 0]];
  // An industrial bay (コンビナート): paved flat both sides, down by the water (the dip),
  // the sea-side apron out to a sheer wall 120 m off.
  const IND_V = [[0.1, 0.015, 'shoulder', 0], [0.9, 0, 'verge', 0], [2.4, 0.05, 'pave', 0], [120, 0.12, 'pave', 0], [120.05, -44.5, 'pave', 0], [120.06, -44.5, 'sea', 0], [170, -44.5, 'sea', 0]];
  const IND_M = [[0.1, 0.015, 'shoulder', 0], [0.9, 0, 'verge', 0], [2.4, 0.05, 'pave', 0], [20, 0.1, 'pave', 0]];
  // Tea fields (茶畑, tea.js): a hill of tea rising from the road, and on the other side one rolling down to a bank
  // above the shore.
  const TEA_M = [[0.1, 0.015, 'shoulder', 0], [0.9, 0, 'verge', 0], [2.4, 0.25, 'teafloor', 0], [7.2, 1.5, 'teafloor', 0.05], [12, 3.1, 'teafloor', 0.1], [20, 6.2, 'teafloor', 0.2]];
  const TEA_V = [[0.1, 0.015, 'shoulder', 0], [0.9, 0, 'verge', 0], [2.4, -0.15, 'teafloor', 0], [12, -1.7, 'teafloor', 0.1], [28, -5, 'teafloor', 0.3], [50, -11.5, 'teafloor', 0.4],
    [75, -36.5, 'slope', 1.5], [95, -41, 'beach', 1], [120, -44.5, 'sea', 0], [170, -44.5, 'sea', 0]];
  // England (design/zones/england.md). The shore road: a kerb, a flagged promenade to a sea
  // wall (its face 5.6 → 7.2 m out), shingle, the sea; a grass bank on the other side. The
  // barrier is the kerb (limit): the promenade's benches, lamps and railings are beyond it.
  const SHORE_V = [[0.1, 0.03, 'prom', 0], [0.25, 0.15, 'prom', 0], [2.4, 0.17, 'prom', 0], [5.6, 0.2, 'prom', 0], [7.2, -30, 'seawall', 0], [9.5, -40, 'shingle', 0.2], [28, -43, 'shingle', 0.3], [50, -44.5, 'sea', 0], [170, -44.5, 'sea', 0]];
  const SHORE_M = [[0.1, 0.015, 'shoulder', 0], [0.9, 0.02, 'verge', 0], [2.4, 0.1, 'verge', 0.02], [7.2, 0.6, 'field', 0.1], [12, 2, 'field', 0.3], [20, 5, 'field', 0.6]];
  // A boulevard: a kerb, a broad flagged pavement out to the terraces' railings, level.
  const BOUL_M = [[0.1, 0.03, 'prom', 0], [0.25, 0.15, 'prom', 0], [7.2, 0.18, 'prom', 0], [9.5, 0.2, 'yard', 0], [20, 0.3, 'yard', 0.05]];
  const BOUL_V = [[0.1, 0.03, 'prom', 0], [0.25, 0.15, 'prom', 0], [7.2, 0.18, 'prom', 0], [9.5, 0.2, 'yard', 0], [22, 0.2, 'yard', 0.05], [28, -4, 'slope', 1],
    [50, -30, 'slope', 3], [80, -41, 'shingle', 1.2], [110, -44.5, 'sea', 0], [170, -44.5, 'sea', 0]];
  // A stone village: a verge, the wall, pasture rolling away.
  const COTS_M = [[0.1, 0.015, 'shoulder', 0], [0.9, 0.02, 'verge', 0], [2.4, 0.05, 'field', 0.05], [12, 0.6, 'field', 0.3], [20, 1.4, 'field', 0.5]];
  const COTS_V = [[0.1, 0.015, 'shoulder', 0], [0.9, 0.02, 'verge', 0], [2.4, 0, 'field', 0.05], [28, -1.5, 'field', 0.4], [50, -4, 'field', 0.8], [95, -12, 'field', 2],
    [120, -26, 'rock', 2], [145, -40, 'shingle', 1], [170, -44.5, 'sea', 0]];
  // A moor pass: the wall at the verge, open moor up the fellside and down to sea crags.
  const MOOR_M = [[0.1, 0.015, 'shoulder', 0], [0.9, 0.03, 'verge', 0], [2.4, 0.2, 'moor', 0.2], [4.2, 0.8, 'moor', 0.4], [7.2, 2, 'moor', 0.8], [12, 4.5, 'moor', 1.4], [20, 9, 'moor', 2.2]];
  const MOOR_V = [[0.1, 0.015, 'shoulder', 0], [0.9, 0.03, 'verge', 0], [2.4, -0.2, 'moor', 0.2], [6, -2.5, 'moor', 0.8], [14, -9, 'moor', 2], [28, -19, 'moor', 3],
    [50, -30, 'moor', 4], [80, -38, 'rock', 3], [110, -44.5, 'sea', 0], [170, -44.5, 'sea', 0]];
  // The chalk downs: a verge, turf running up over the down, and out to the edge of a white cliff (chalk.js winds it).
  const DOWN_M = [[0.1, 0.015, 'shoulder', 0], [0.9, 0.02, 'verge', 0], [2.4, 0.08, 'field', 0.03], [7.2, 0.5, 'field', 0.1], [12, 1.3, 'field', 0.15], [20, 3, 'field', 0.2]];
  const DOWN_V = [[0.1, 0.015, 'shoulder', 0], [0.9, 0.02, 'verge', 0], [2.4, -0.03, 'field', 0.03], [20, -0.6, 'field', 0.15], [50, -2, 'field', 0.4], [75, -3.2, 'field', 0.5], [95, -42.6, 'chalk', 0.6], [120, -44.5, 'sea', 0], [170, -44.5, 'sea', 0]];
  // A mill valley: a kerb and flags; the rest is mill.js.
  const MILL_M = [[0.1, 0.03, 'prom', 0], [0.25, 0.15, 'prom', 0], [2.4, 0.17, 'prom', 0], [7.2, 0.6, 'field', 0.1], [12, 1.4, 'field', 0.15], [20, 3, 'field', 0.2]];
  const MILL_V = [[0.1, 0.03, 'prom', 0], [0.25, 0.15, 'prom', 0], [2.4, 0.17, 'prom', 0], [20, -0.4, 'field', 0.15], [50, -2, 'field', 0.4], [75, -4, 'field', 0.5], [95, -40, 'rock', 0.6], [120, -44.5, 'sea', 0], [170, -44.5, 'sea', 0]];
  // A lakeside: turf to the road's edge; the lake and all round it is lake.js. (Where it runs out into the next stretch: a wooded spur.)
  const CAPE_V = [...DOWN_V.filter((p) => p[0] <= 20), [28, -2.2, 'field', 0.3], [40, -6.5, 'field', 0.4], [50, -11, 'field', 0.5], [75, -22, 'field', 0.5], [95, -34, 'field', 0.6], [120, -44.5, 'field', 0], [170, -44.5, 'sea', 0]]; // (the Riviera's, over its tunnels: a green cape running down to rocks; the places have land of their own)
  const LAKE_V = [...DOWN_V.filter((p) => p[0] < 2.4), [2.4, 0.05, 'field', 0], [20, 3, 'field', 0.3], [50, 10, 'field', 0.5], [75, 16, 'field', 0.6], [95, 20, 'field', 0.6], [120, 25, 'field', 0.6], [145, 28, 'field', 0.6], [170, 30, 'field', 0.6]];
  // A market town: a kerb, a narrow flagged pavement to the house fronts; the rest is market.js.
  const MARK_M = [[0.1, 0.03, 'prom', 0], [0.25, 0.15, 'prom', 0], [2.4, 0.17, 'prom', 0], [7.2, 0.25, 'field', 0], [12, 0.4, 'field', 0], [20, 1, 'field', 0.1]];
  const MARK_V = [[0.1, 0.03, 'prom', 0], [0.25, 0.15, 'prom', 0], [2.4, 0.17, 'prom', 0], [20, 0.2, 'field', 0], [50, -2, 'field', 0.2], [75, -10, 'field', 0.5], [95, -40, 'rock', 0.6], [120, -44.5, 'sea', 0], [170, -44.5, 'sea', 0]];
  // A crossroads' hollow (crossroad.js): level ground round it, the wood behind; toward the sea level for a way, then down.
  const CROSS_M = [[0.1, 0.015, 'shoulder', 0], [0.9, 0.02, 'verge', 0], [2.4, 0.05, 'verge', 0], [12, 0.3, 'verge', 0.05], [20, 1.6, 'woods', 0.2]];
  const CROSS_V = [[0.1, 0.015, 'shoulder', 0], [0.9, 0.02, 'verge', 0], [2.4, 0.05, 'verge', 0], [20, 0.1, 'verge', 0.05], [28, -2.5, 'slope', 0.6], [50, -20, 'slope', 2], [80, -39, 'beach', 1.2], [110, -44.5, 'sea', 0], [170, -44.5, 'sea', 0]];
  // A freeway: the deck's edge, its wall down to the city's ground, that level a long way out, then down to the sea.
  const FREE_M = [[0.1, 0.02, 'deck', 0], [0.75, 0.02, 'deck', 0], [0.9, -0.5, 'quay', 0], [1.15, -8.6, 'quay', 0], [2.4, -8.8, 'yard', 0], [20, -8.9, 'yard', 0]];
  const FREE_V = [...FREE_M, [120, -9, 'yard', 0], [120.05, -44.5, 'quay', 0], [120.06, -44.5, 'sea', 0], [170, -44.5, 'sea', 0]];
  const OFFS = {
    // (5.6, 9.5, 15, 17: closer across the house plots, so a house's terrace has crisp edges)
    [MTN]: [0.1, 0.25, 0.75, 0.9, 1.15, 2.4, 4.2, 5.6, 7.2, 9.5, 12, 15, 17, 20],
    [VAL]: [0.1, 0.25, 0.75, 0.9, 1.15, 2.4, 4.2, 5.6, 7.2, 9.5, 12, 15, 17, 20, 28, 40, 40.05, 50, 75, 95, 120, 120.05, 145, 170], // (40.05, 120.05: the quays' walls)
  };
  const COAST_A = OFFS[VAL].indexOf(2.4), COAST_B = OFFS[VAL].indexOf(75), HEAD_A = OFFS[VAL].indexOf(20), MOOR_B = OFFS[VAL].indexOf(95); // (the rows coast.js draws)
  const sample = (prof, o) => {
    if (o <= prof[0][0]) return prof[0];
    for (let k = 1; k < prof.length; k++) {
      const q = prof[k];
      if (o <= q[0]) { const a = prof[k - 1], f = (o - a[0]) / (q[0] - a[0]); return [o, a[1] + (q[1] - a[1]) * f, q[2], a[3] + (q[3] - a[3]) * f]; }
    }
    return prof[prof.length - 1];
  };
  const PROFILE = {
    [MTN]: { cliff: OFFS[MTN].map((o) => sample(CLIFF, o)), other: OFFS[MTN].map((o) => sample(WOOD, o)), town: OFFS[MTN].map((o) => sample(TOWN_M, o)), village: OFFS[MTN].map((o) => sample(VILL_M, o)), harbour: OFFS[MTN].map((o) => sample(WOOD, o)), port: OFFS[MTN].map((o) => sample(PORT_M, o)), causeway: OFFS[MTN].map((o) => sample(CAUSE, o)), forest: OFFS[MTN].map((o) => sample(FOREST_M, o)), industry: OFFS[MTN].map((o) => sample(IND_M, o)), tea: OFFS[MTN].map((o) => sample(TEA_M, o)), freeway: OFFS[MTN].map((o) => sample(FREE_M, o)), tsuji: OFFS[MTN].map((o) => sample(CROSS_M, o)), cross: OFFS[MTN].map((o) => sample(COTS_M, o)),
      shore: OFFS[MTN].map((o) => sample(SHORE_M, o)), boulevard: OFFS[MTN].map((o) => sample(BOUL_M, o)), cotswold: OFFS[MTN].map((o) => sample(COTS_M, o)), moor: OFFS[MTN].map((o) => sample(MOOR_M, o)), downs: OFFS[MTN].map((o) => sample(DOWN_M, o)), gorge: OFFS[MTN].map((o) => sample(DOWN_M, o)), mill: OFFS[MTN].map((o) => sample(MILL_M, o)), holloway: OFFS[MTN].map((o) => sample(DOWN_M, o)), cove: OFFS[MTN].map((o) => sample(DOWN_M, o)), market: OFFS[MTN].map((o) => sample(MARK_M, o)), lake: OFFS[MTN].map((o) => sample(DOWN_M, o)), corniche: OFFS[MTN].map((o) => sample(DOWN_M, o)), perche: OFFS[MTN].map((o) => sample(DOWN_M, o)), rim: OFFS[MTN].map((o) => sample(DOWN_M, o)), mani: OFFS[MTN].map((o) => sample(DOWN_M, o)), pillars: OFFS[MTN].map((o) => sample(DOWN_M, o)), ruins: OFFS[MTN].map((o) => sample(DOWN_M, o)), slate: OFFS[MTN].map((o) => sample(DOWN_M, o)), olives: OFFS[MTN].map((o) => sample(DOWN_M, o)), stavri: OFFS[MTN].map((o) => sample(DOWN_M, o)), vignes: OFFS[MTN].map((o) => sample(DOWN_M, o)), croisee: OFFS[MTN].map((o) => sample(DOWN_M, o)), clue: OFFS[MTN].map((o) => sample(DOWN_M, o)), firs: OFFS[MTN].map((o) => sample(DOWN_M, o)), alpe: OFFS[MTN].map((o) => sample(DOWN_M, o)), front: OFFS[MTN].map((o) => sample(FRONT_M, o)), quay: OFFS[MTN].map((o) => sample(QUAY_M, o)) },
    [VAL]: { cliff: OFFS[VAL].map((o) => sample([...CLIFF, ...HEADLAND], o)), other: OFFS[VAL].map((o) => sample(VALLEY, o)), town: OFFS[VAL].map((o) => sample(TOWN_V, o)), village: OFFS[VAL].map((o) => sample(VILL_V, o)), harbour: OFFS[VAL].map((o) => sample(HARB_V, o)), port: OFFS[VAL].map((o) => sample(PORT_V, o)), causeway: OFFS[VAL].map((o) => sample(CAUSE, o)), forest: OFFS[VAL].map((o) => sample(FOREST_V, o)), industry: OFFS[VAL].map((o) => sample(IND_V, o)), tea: OFFS[VAL].map((o) => sample(TEA_V, o)), freeway: OFFS[VAL].map((o) => sample(FREE_V, o)), tsuji: OFFS[VAL].map((o) => sample(CROSS_V, o)), cross: OFFS[VAL].map((o) => sample(COTS_V, o)),
      shore: OFFS[VAL].map((o) => sample(SHORE_V, o)), boulevard: OFFS[VAL].map((o) => sample(BOUL_V, o)), cotswold: OFFS[VAL].map((o) => sample(COTS_V, o)), moor: OFFS[VAL].map((o) => sample(MOOR_V, o)), downs: OFFS[VAL].map((o) => sample(DOWN_V, o)), gorge: OFFS[VAL].map((o) => sample(DOWN_V, o)), mill: OFFS[VAL].map((o) => sample(MILL_V, o)), holloway: OFFS[VAL].map((o) => sample(DOWN_V, o)), cove: OFFS[VAL].map((o) => sample(DOWN_V, o)), market: OFFS[VAL].map((o) => sample(MARK_V, o)), lake: OFFS[VAL].map((o) => sample(LAKE_V, o)), corniche: OFFS[VAL].map((o) => sample(CAPE_V, o)), perche: OFFS[VAL].map((o) => sample(CAPE_V, o)), rim: OFFS[VAL].map((o) => sample(CAPE_V, o)), mani: OFFS[VAL].map((o) => sample(CAPE_V, o)), clue: OFFS[VAL].map((o) => sample(CAPE_V, o)), firs: OFFS[VAL].map((o) => sample(CAPE_V, o)), pillars: OFFS[VAL].map((o) => sample(CAPE_V, o)), ruins: OFFS[VAL].map((o) => sample(CAPE_V, o)), slate: OFFS[VAL].map((o) => sample(CAPE_V, o)), olives: OFFS[VAL].map((o) => sample(CAPE_V, o)), stavri: OFFS[VAL].map((o) => sample(CAPE_V, o)), vignes: OFFS[VAL].map((o) => sample(CAPE_V, o)), croisee: OFFS[VAL].map((o) => sample(CAPE_V, o)), alpe: OFFS[VAL].map((o) => sample(CAPE_V, o)), front: OFFS[VAL].map((o) => sample(FRONT_V, o)), quay: OFFS[VAL].map((o) => sample(QUAY_V, o)) },
  };
  // The land as laid out (sectionRaw), and as built (section): the same, but cut and
  // filled level under each house, a terrace the house stands on.
  const sections = new Cache(), rawSections = new Cache();
  function section(i, side) {
    const key = i * 2 + (side === VAL ? 1 : 0);
    let sec = sections.get(key);
    if (sec) return sec;
    sec = sectionRaw(i, side);
    const k0 = Math.round(i / HOUSE_GRID);
    for (let k = k0 - 1; k <= k0 + 1; k++) {
      const h = houseSite(k, side);
      if (!h || Math.abs(i - h.i) * DS > h.w / 2 + 6) continue;
      const loc = h.frame.local;
      sec = sec.map((q) => {
        const [x, , z] = landPt(i, side, q[0], 0), [lx, lz] = loc(x, z);
        if (Math.abs(lx) > h.w / 2 + 1.3 || lz < -h.d / 2 - 1.1 || lz > h.d / 2 + 3.1) return q;
        return [q[0], Math.abs(lx) <= h.w / 2 + 0.3 && lz >= -h.d / 2 - 0.2 && lz <= h.d / 2 + 2.0 ? h.pad : Math.min(h.pad, q[1]), q[2]]; // (near the yard's edge only cut, not filled: its stone wall holds it up)
      });
    }
    if (sections.size > 60000) sections.clear();
    sections.set(key, sec);
    return sec;
  }
  function sectionRaw(i, side) {
    const key = i * 2 + (side === VAL ? 1 : 0);
    let sec = rawSections.get(key);
    if (sec) return sec;
    const w = cliffness(i, side), P = PROFILE[side];
    const shift = outBy(S(i), side);
    const ws = ['town', 'village', 'harbour', 'port', 'causeway', 'forest', 'industry', 'tea', 'tsuji', 'freeway', ...ENG_KINDS].map((kind) => [kind, regionW(i, kind)]).filter(([, w]) => w > 0), fw = frontW(i); for (const [name, w] of [['front', fw], ['quay', quayF(i)]]) if (w > 0) for (const q of ws) if (q[0] === 'shore') { if (q[1] - w < 1e-6) q[0] = name; else { q[1] -= w; ws.push([name, w]); } break; }
    const wsum = ws.reduce((a, [, w]) => a + w, 0);
    const cove = side === MTN && w > 0.5 ? coveW(i) : 0, line = regionW(i, 'village') > 0 ? railNear(i, 44) : null, level = line ? 1 - smoothstep3(15, 42, Math.abs(i - line.i)) : 0, mix1 = (a, b, t) => a + (b - a) * t;
    sec = OFFS[side].map((o, k) => {
      const c = P.cliff[k];
      // (the wooded or valley side, or a region's own ground: a town's or village's level
      // ground, a harbour's or port's quay)
      const o0 = P.other[k];
      let v = o0;
      if (wsum > 0) {
        let y = o0[1] * (1 - wsum), n = o0[3] * (1 - wsum), kind = o0[2];
        for (const [r, w] of ws) { const q = P[r][k]; y += (r === 'village' && level > 0 ? mix1(q[1], villFlat(o, q[1]), level) : q[1]) * w; n += q[3] * w; if (w > 0.5) kind = q[2] === 'armour' && w < 0.985 && o0[2] !== 'sea' ? 'slope' : q[2]; }
        if (wsum > 0.99 && ws.every(([, w]) => w <= 0.5)) kind = P[ws[0][0]][k][2]; // (half one place, half the next: it was open sea there, a blue strip down the hill) // (the headland a causeway leaves: grass, down to its stones)
        v = [o, y, kind, n];
      }
      const y = v[1] + (c[1] - v[1]) * w, nz = v[3] + (c[3] - v[3]) * w;
      let oo = o, yy = y + nz * noise(`${side}${k}`, i);
      if (cove > 0) { oo += (COVE[k][0] - oo) * cove; yy += (COVE[k][1] - yy) * cove; }
      // A rock face is rough: each point of it pushed in or out and up or down a little,
      // sample to sample (a lumpier, slower wobble on top), never past its neighbours.
      if (w > 0.5 && k >= 5) {
        const r = (1 - cove) * (w - 0.5) * 2 * (lattice.held(i, side) || lattice.held(i - 1, side) ? 0.12 : 1), gap = Math.min(o - OFFS[side][k - 1], (OFFS[side][k + 1] ?? o + 3) - o);
        const jo = (hash(ch(`rough${side}`), i, k) - 0.5) * 0.8 + 0.5 * noise(`roughO${side}${k}`, i, 3);
        const jy = (hash(ch(`roughY${side}`), i, k) - 0.5) * 2 + 0.6 * noise(`roughY${side}${k}`, i, 3);
        oo += r * gap * 0.38 * Math.max(-1, Math.min(1, jo));
        yy += r * (0.35 + 0.035 * Math.abs(y)) * jy;
      }
      return [HALF + shift + oo, yy, w > 0.5 ? c[2] : v[2]];
    });
    // Under a bridge the land falls away into a valley (gorge.js).
    if (ravine(i) > 0) sec = sec.map((q) => { const y = gorge.yAt(i, side, q[0]); return y === null ? q : [q[0], y, 'rock']; });
    if (rawSections.size > 60000) rawSections.clear();
    rawSections.set(key, sec);
    return sec;
  }
  function heightAt(i, side, off, raw = false) {
    return (raw ? null : lime.ground(i, side, off - HALF - (side === VAL ? S(i).lay : 0)) ?? mill.ground(i, side, off - HALF - (side === VAL ? S(i).lay : 0)) ?? holl.ground(i, side, off - HALF - (side === VAL ? S(i).lay : 0)) ?? cove.ground(i, side, off - HALF - (side === VAL ? S(i).lay : 0)) ?? market.ground(i, side, off - HALF - (side === VAL ? S(i).lay : 0)) ?? lake.ground(i, side, off - HALF - (side === VAL ? S(i).lay : 0)) ?? red.ground(i, side, off - HALF - (side === VAL ? S(i).lay : 0)) ?? perche.ground(i, side, off - HALF - (side === VAL ? S(i).lay : 0)) ?? rim.ground(i, side, off - HALF - (side === VAL ? S(i).lay : 0)) ?? mani.ground(i, side, off - HALF - (side === VAL ? S(i).lay : 0)) ?? teeth.ground(i, side, off - HALF - (side === VAL ? S(i).lay : 0)) ?? delphi.ground(i, side, off - HALF - (side === VAL ? S(i).lay : 0)) ?? zagor.ground(i, side, off - HALF - (side === VAL ? S(i).lay : 0)) ?? elia.ground(i, side, off - HALF - (side === VAL ? S(i).lay : S(i).lm ?? 0)) ?? vine.ground(i, side, off - HALF - (side === VAL ? S(i).lay : S(i).lm ?? 0)) ?? rouge.ground(i, side, off - HALF - (side === VAL ? S(i).lay : 0)) ?? sapin.ground(i, side, off - HALF - (side === VAL ? S(i).lay : 0)) ?? alpe.ground(i, side, off - HALF - (side === VAL ? S(i).lay : 0)) ?? front.ground(i, side, off - HALF - outBy(S(i), side)) ?? quay.ground(i, side, off - HALF - outBy(S(i), side)) ?? (side === VAL ? chalk.ground(i, off - HALF - S(i).lay) ?? shingle.ground(i, off - HALF - S(i).lay) : null) ?? (moor.own(i) ? moor.ground(i, side, off - HALF - (side === VAL ? S(i).lay : 0)) : paddies.own(i, side) ? paddies.ground(i, side, off - HALF - (side === VAL ? S(i).lay : 0)) : tea.own(i, side) && (side === MTN || off - HALF - S(i).lay < 75) ? tea.ground(i, side, off - HALF - (side === VAL ? S(i).lay : 0)) : side === VAL ? coast.ground(i, off - HALF - S(i).lay) ?? headland.ground(i, off - HALF - S(i).lay) ?? shore.ground(i, off - HALF - S(i).lay) : bank.ground(i, off - HALF)) ?? (off - HALF < 2.4 && dirt.own(i, side) ? dirt.ground(i, side, off - HALF) : null)) ?? plainAt(i, side, off, raw);
  }
  function plainAt(i, side, off, raw = false) {
    const sec = raw ? sectionRaw(i, side) : section(i, side);
    if (off <= sec[0][0]) return sec[0][1];
    for (let k = 1; k < sec.length; k++) {
      if (off <= sec[k][0]) return sec[k - 1][1] + (sec[k][1] - sec[k - 1][1]) * ((off - sec[k - 1][0]) / (sec[k][0] - sec[k - 1][0]));
    }
    return sec[sec.length - 1][1];
  }
  // The land's height at a world point (x, z) on `side`, as the land mesh has it, found
  // near sample `hint`. Past NEAR beyond the edge the land's lines run straight across the
  // coast (landPt), so a point there is not "off metres along sample i's normal": find
  // the two samples whose across-lines it falls between, and its offset along each.
  function landHeightXZ(x, z, side, hint, raw = false) {
    let best = null;
    const across = (i) => {
      const p = S(i), base = HALF + outBy(p, side) + NEAR;
      return { z: p.z - Math.sin(p.h) * base * side, x0: p.x + Math.cos(p.h) * base * side, base };
    };
    let a = across(hint - 30);
    for (let i = hint - 30; i < hint + 30; i++) {
      const b = across(i + 1);
      if (a.z !== b.z && (z - a.z) * (z - b.z) <= 0) {
        const t = (z - a.z) / (b.z - a.z);
        const oa = a.base + (x - a.x0) * side, ob = b.base + (x - b.x0) * side;
        if (oa >= a.base - 0.01 && ob >= b.base - 0.01) {
          const ya = heightAt(i, side, oa, raw), y = ya + (heightAt(i + 1, side, ob, raw) - ya) * t;
          const d = Math.abs(i - hint);
          if (!best || d < best.d) best = { y, d };
        }
      }
      a = b;
    }
    if (best) return best.y;
    // nearer the road: along the normal
    const h = nearest(x, z, { i: hint });
    return heightAt(h.i, side, Math.abs(h.d), raw);
  }
  // The mountain above the cliffs: big facets, in columns every S_CAP samples, running
  // inland from the cliff top up to a ridge (higher here and there in peaks) and down its
  // far side into the haze.
  const RING_D = [30, 75, 140, 230, 380, 950];
  const RING_U = [0.3, 0.58, 0.8, 0.94, 1, 0.7];
  const cliffTop = (i) => { const sec = section(i, MTN), t = sec[sec.length - 1]; return landPt(i, MTN, t[0], t[1]); };
  const ridgeAt = (i) => 135 + 55 * noise('ridge', i, 110) + 30 * noise('ridge2', i, 36) + 90 * Math.max(0, noise('peak', i, 70));
  // The height at ring r above sample i, the cliff's top there being y0 (jh: a facet corner's own offset).
  function ringY(i, r, y0, jh = 0) {
    const ridge = ridgeAt(i), u = RING_U[r];
    const wt = regionW(i, 'town') + regionW(i, 'boulevard'), wv = regionW(i, 'village') + 0.6 * (regionW(i, 'cotswold') + regionW(i, 'cross') + regionW(i, 'shore')); // (England: the fells close behind its moors)
    const wc = Math.max(path.cityOf(S(i).st) ? wt : 0, regionW(i, 'port'), regionW(i, 'industry'), regionW(i, 'freeway')); // (a city or a port: flat ground far back, the hills only on the horizon)
    const uu = u * (1 - Math.max(wt * [0.8, 0.4, 0.12, 0, 0, 0][r], wc * [1, 1, 1, 1, 0.8, 0.35][r])) * (1 - wv * [1, 0.97, 0.85, 0.55, 0.3, 0.15][r]) * (1 - regionW(i, 'tea') * [0.62, 0.52, 0.3, 0.1, 0, 0][r]);
    let y = y0 + (ridge - y0) * uu + jh * 16 * (1 - uu * 0.5) * (1 - 0.9 * wv * (r < 3 ? 1 : 0)) * (1 - wc * (r < 4 ? 1 : 0));
    y += (-44.5 - y) * regionW(i, 'causeway'); // (a causeway: open sea on that side too)
    // Behind a bridge the ravine runs on up into the mountain as a valley, climbing and
    // narrowing inland until it is gone by the ridge.
    const { v, kind } = valleyAt(i);
    if (v > 0) {
      const vr = v * [1, 0.85, 0.6, 0.35, 0.1, 0][r];
      const floor = kind === 'river' ? RIVER_BED + 3 + RING_D[r] * 0.09 : RAVINE_FLOOR + 4 + RING_D[r] * 0.14;
      y += (Math.min(y, floor) - y) * vr;
    }
    return y;
  }
  function valleyAt(i) {
    let v = 0, kind = null;
    for (let q = -S_CAP / 2; q <= S_CAP / 2; q += 2) { const f = ravine(i + q); if (f > v) { v = f; kind = ravineKind(i + q); } }
    return { v, kind };
  }
  function ringPoint(m, r) {
    const [x0, y0, z0] = cliffTop(m * S_CAP);
    const jr = hash(ch('jr'), m, r) - 0.5, jh = hash(ch('jh'), m, r) - 0.5, jz = hash(ch('jz'), m, r) - 0.5;
    return [x0 - RING_D[r] * (1 + jr * 0.2), ringY(m * S_CAP, r, y0, jh), z0 + jz * 5];
  }
  // Japan's wooded mountain (mountain.js): spurs, gullies and a closed canopy. The plain facets above are
  // kept for England's fells, a city's or an industrial bay's flat ground and the open sea.
  const mountain = createMountain({ S, DS, S_CAP, RING_D, cliffTop, ringY, ringPoint, noise, hash, ch,
    on: (m) => { const i = m * S_CAP; return !(regionW(i, 'causeway') > 0 || abroad(i) > 0 || regionW(i, 'industry') > 0 || regionW(i, 'freeway') > 0 || (regionW(i, 'town') > 0 && path.cityOf(S(i).st))); },
    // How bare of trees column m of a neighbouring region is, d metres in: a city or an industrial bay on the hills behind its flat ground; England's side thins out to open grass.
    thin: (m, d, up) => {
      const i = m * S_CAP, city = Math.max(regionW(i, 'industry'), regionW(i, 'freeway'), path.cityOf(S(i).st) ? regionW(i, 'town') : 0);
      return regionW(i, 'causeway') > 0 ? 1 : 0.15 + 2 * Math.max(abroad(i), d > 250 || (d > 60 && up > 22) ? 0 : city);
    },
    valley: (i) => valleyAt(i).v,
    plain: (i) => Math.min(1, regionW(i, 'village') + regionW(i, 'town') + regionW(i, 'boulevard') + regionW(i, 'port') + 0.5 * regionW(i, 'tea')),
    inStream: (i, d) => { if (gorge.stream(i, d)) return true; const w = waterfallNear(Math.round(i), 5); return !!w && Math.abs(i - w.i - 0.5) < 2.4 + d * 0.01; },
    fields: (i) => (paddies.own(i, MTN) ? 62 : tea.own(i, MTN) ? TEA_UP : 0), tended: (i, d) => tea.tended(i, d), // (paddies.js and tea.js draw them)
    taken: (i, x, z, r) => { const s = shrineNear(Math.round(i), 14); return !!s && Math.hypot(x - s.top[0], z - s.top[1]) < r + 9; } });
  // A point on the mountain above sample i: across ring r → r+1 (r = -1: from the cliff top).
  function capPoint(i, r, u) {
    if (moor.hill(Math.floor(i / S_CAP))) return moor.at(i, r < 0 ? RING_D[0] * u : RING_D[r] + (RING_D[r + 1] - RING_D[r]) * u);
    if (mountain.on(Math.floor(i / S_CAP))) return mountain.at(i, r < 0 ? RING_D[0] * u : RING_D[r] + (RING_D[r + 1] - RING_D[r]) * u);
    const m = Math.floor(i / S_CAP), f = (i - m * S_CAP) / S_CAP;
    const ring = (q) => {
      if (q < 0) return cliffTop(i);
      const a = ringPoint(m, q), b = ringPoint(m + 1, q);
      return [a[0] + (b[0] - a[0]) * f, a[1] + (b[1] - a[1]) * f, a[2] + (b[2] - a[2]) * f];
    };
    const a = ring(r), b = ring(r + 1);
    return [a[0] + (b[0] - a[0]) * u, a[1] + (b[1] - a[1]) * u, a[2] + (b[2] - a[2]) * u];
  }

  // England's moor and pasture (moor.js), on both sides: from the verge down to the sea, and up over the fell.
  const downs = downland({ hash, ch, DS });
  const chalk = createChalk({ S, DS, HALF, VAL, SEA, OFFS: OFFS[VAL], landPt, section, ravine, regionW, hash, ch, land: downs, liftY: (y, z) => liftY(y, z), elevation: (z) => elevation(z), hillAt: (i, d) => moor.at(i, d), clear: (...a) => england.clear(...a) });
  const lime = createLimestone({ S, DS, HALF, VAL, MTN, SEA, landPt, section, ravine, regionW, hash, ch, liftY: (y, z) => liftY(y, z), elevation: (z) => elevation(z), moor: { at: (i, d) => moor.at(i, d), spot: (i, side, o) => moor.spot(i, side, o) } });
  const mill = createMill({ S, DS, HALF, VAL, MTN, SEA, landPt, section, ravine, regionW, hash, ch, liftY: (y, z) => liftY(y, z), elevation: (z) => elevation(z), moor: { at: (i, d) => moor.at(i, d), spot: (i, side, o) => moor.spot(i, side, o) } });
  const holl = createHolloway({ S, DS, HALF, VAL, MTN, SEA, landPt, section, ravine, regionW, hash, ch, flip: path.laneFlip, liftY: (y, z) => liftY(y, z), elevation: (z) => elevation(z), moor: { at: (i, d) => moor.at(i, d), spot: (i, side, o) => moor.spot(i, side, o) } });
  const cove = createCove({ S, DS, HALF, VAL, MTN, SEA, landPt, section, ravine, regionW, hash, ch, coves: path.coves, liftY: (y, z) => liftY(y, z), elevation: (z) => elevation(z), moor: { at: (i, d) => moor.at(i, d), spot: (i, side, o) => moor.spot(i, side, o) } });
  const market = createMarket({ S, DS, HALF, VAL, MTN, SEA, landPt, section, ravine, regionW, hash, ch, coves: path.coves, liftY: (y, z) => liftY(y, z), elevation: (z) => elevation(z), moor: { at: (i, d) => moor.at(i, d), spot: (i, side, o) => moor.spot(i, side, o) } });
  const lake = createLake({ S, DS, HALF, VAL, MTN, SEA, landPt, section, ravine, regionW, hash, ch, coves: path.coves, tunnels: path.tunnels, liftY: (y, z) => liftY(y, z), elevation: (z) => elevation(z), moor: { at: (i, d) => moor.at(i, d), spot: (i, side, o) => moor.spot(i, side, o) } });
  const red = createRedcoast({ other: () => [perche, rouge, sapin, alpe, vine], S, DS, HALF, VAL, MTN, SEA, landPt, section, ravine, regionW, azur, hash, ch, coves: path.coves, liftY: (y, z) => liftY(y, z), elevation: (z) => elevation(z), moor: { at: (i, d) => moor.at(i, d), spot: (i, side, o) => moor.spot(i, side, o), hill: (i) => moor.hill(Math.floor(i / S_CAP)) } });
  const perche = createPerche({ stand: (x, y, z) => stand(x, y, z), red: () => red, S, DS, HALF, VAL, MTN, SEA, landPt, section, ravine, regionW, hash, ch, coves: path.coves, liftY: (y, z) => liftY(y, z), elevation: (z) => elevation(z), moor: { at: (i, d) => moor.at(i, d), spot: (i, side, o) => moor.spot(i, side, o), hill: (i) => moor.hill(Math.floor(i / S_CAP)) } }); // (the village on its rock)
  const rim = createRim({ stand: (x, y, z) => stand(x, y, z), red: () => red, S, DS, HALF, VAL, MTN, SEA, landPt, section, ravine, regionW, hash, ch, coves: path.coves, liftY: (y, z) => liftY(y, z), elevation: (z) => elevation(z), moor: { at: (i, d) => moor.at(i, d), spot: (i, side, o) => moor.spot(i, side, o), hill: (i) => moor.hill(Math.floor(i / S_CAP)) } }); // (Greece's white town on a crater's edge)
  const mani = createMani({ stand: (x, y, z) => stand(x, y, z), red: () => red, S, DS, HALF, VAL, MTN, SEA, landPt, section, ravine, regionW, hash, ch, coves: path.coves, liftY: (y, z) => liftY(y, z), elevation: (z) => elevation(z), moor: { at: (i, d) => moor.at(i, d), spot: (i, side, o) => moor.spot(i, side, o), hill: (i) => moor.hill(Math.floor(i / S_CAP)) } }); // (Greece's coast of stone towers)
  const rouge = createRedgorge({ S, DS, HALF, VAL, MTN, SEA, landPt, section, ravine, regionW, hash, ch, coves: path.coves, liftY: (y, z) => liftY(y, z), elevation: (z) => elevation(z), moor: { at: (i, d) => moor.at(i, d), spot: (i, side, o) => moor.spot(i, side, o), hill: (i) => moor.hill(Math.floor(i / S_CAP)) } }); // (the red gorge)
  const front = createSeafront({ S, DS, HALF, VAL, MTN, SEA, landPt, pt, section, ravine, on: frontW, noise, hash, ch, liftY: (y, z) => liftY(y, z), elevation: (z) => elevation(z) });
  const sapin = createFirpass({ stand: (x, y, z) => stand(x, y, z), S, DS, HALF, VAL, MTN, SEA, landPt, section, ravine, regionW, hash, ch, coves: path.coves, liftY: (y, z) => liftY(y, z), elevation: (z) => elevation(z), moor: { at: (i, d) => moor.at(i, d), spot: (i, side, o) => moor.spot(i, side, o) } }); // (the forest pass)
  const teeth = createPillars({ stand: (x, y, z) => stand(x, y, z), S, DS, HALF, VAL, MTN, SEA, landPt, section, ravine, regionW, hash, ch, coves: path.coves, liftY: (y, z) => liftY(y, z), elevation: (z) => elevation(z), moor: { at: (i, d) => moor.at(i, d), spot: (i, side, o) => moor.spot(i, side, o) } }); // (Greece's rock pillars)
  const delphi = createRuins({ stand: (x, y, z) => stand(x, y, z), S, DS, HALF, VAL, MTN, SEA, landPt, section, ravine, regionW, hash, ch, coves: path.coves, liftY: (y, z) => liftY(y, z), elevation: (z) => elevation(z), moor: { at: (i, d) => moor.at(i, d), spot: (i, side, o) => moor.spot(i, side, o) } }); // (Greece's ruins above the olive sea)
  const zagor = createSlate({ stand: (x, y, z) => stand(x, y, z), S, DS, HALF, VAL, MTN, SEA, landPt, section, ravine, regionW, hash, ch, coves: path.coves, liftY: (y, z) => liftY(y, z), elevation: (z) => elevation(z), moor: { at: (i, d) => moor.at(i, d), spot: (i, side, o) => moor.spot(i, side, o) } }); // (Greece's slate villages)
  const elia = createOlives({ stand: (x, y, z) => stand(x, y, z), S, DS, HALF, VAL, MTN, SEA, landPt, section, ravine, regionW, hash, ch, coves: path.coves, crossOf: (st) => path.forks.find((f) => f.x && f.st === st) ?? null, liftY: (y, z) => liftY(y, z), elevation: (z) => elevation(z), moor: { at: (i, d) => moor.at(i, d), spot: (i, side, o) => moor.spot(i, side, o) } }); // (Greece's olive hills, and the land of its crossroads)
  const vine = createVines({ stand: (x, y, z) => stand(x, y, z), S, DS, HALF, VAL, MTN, SEA, landPt, section, ravine, regionW, hash, ch, coves: path.coves, crossOf: (st) => path.forks.find((f) => f.x && f.st === st) ?? null, liftY: (y, z) => liftY(y, z), elevation: (z) => elevation(z), moor: { at: (i, d) => moor.at(i, d), spot: (i, side, o) => moor.spot(i, side, o) } }); // (the Riviera's vineyards, and the land of its crossroads)
  const alpe = createHighpass({ stand: (x, y, z) => stand(x, y, z), S, DS, HALF, VAL, MTN, SEA, landPt, section, ravine, regionW, hash, ch, coves: path.coves, liftY: (y, z) => liftY(y, z), elevation: (z) => elevation(z), moor: { at: (i, d) => moor.at(i, d), spot: (...a) => moor.spot(...a) } });
  const quay = createQuayfront({ S, DS, HALF, VAL, MTN, SEA, landPt, pt, section, ravine, on: quayF, noise, hash, ch, moor: { at: (i, d) => moor.at(i, d) }, liftY: (y, z) => liftY(y, z), elevation: (z) => elevation(z) }); castle(quay);
  const isthmus = createCut({ elia, moorAt: (i, d) => moor.at(i, d), DS, VAL, MTN, SEA, S, HALF, hash, ch }); // (the canal cut across the olive hills, and its bridge)
  const hellas = createHellas({ taken: (i, side, o) => elia.inCut(i, 4) || (rim.own(i) || mani.own(i) || teeth.own(i) || delphi.own(i) || zagor.own(i) || elia.own(i) ? side === VAL || o < 150 : quay.taken(i, o)), S, DS, VAL, MTN, on: greek, moor: { at: (i, d) => moor.at(i, d), hill: (i) => moor.hill(Math.floor(i / S_CAP)) }, limit, heightAt, pt, tunnelNear, ravine, hash, ch, toon: (o) => addCut(toon(o)), canvasSign });
  const moor = createMoor({ hellas, sapin: () => sapin, teeth: () => teeth, delphi: () => delphi, zagor: () => zagor, elia: () => elia, vine: () => vine, alpe: () => alpe, market: () => market, mere: () => lake, red: () => red, perche: () => perche, rim: () => rim, mani: () => mani, rouge: () => rouge, downs, chalk, lime: () => lime, mill: () => mill, holl: () => holl, cove: () => cove, S, DS, S_CAP, HALF, VAL, MTN, SEA, landPt, section, ringY, ringPoint, ravine, regionW, eng: abroad, azur, hash, ch, valley: (i) => valleyAt(i).v, liftY: (y, z) => liftY(y, z), elevation: (z) => elevation(z), clear: (...a) => front.clear(...a) && quay.clear(...a) && england.clear(...a) });

  // The slope down to the sea (coast.js): its spurs, scrub and bank, wherever the plain slope runs clear.
  const otherLand = ['town', 'village', 'harbour', 'port', 'causeway', 'forest', 'industry', 'tea', 'tsuji', 'freeway', ...ENG_KINDS];
  const plainLand = (i) => ravine(i) === 0 && otherLand.every((k) => regionW(i, k) === 0);
  // The headland past a sea-side cliff (headland.js), out to the brow and down to the water.
  const headland = createHeadland({ S, DS, HALF, VAL, SEA, elevation: (z) => elevation(z), OFFS: OFFS[VAL], landPt, section, cliffness, noise, hash, ch, base: (i, off) => plainAt(i, VAL, off), kindOf: (i) => cliffs.kindOf(i),
    clear: (i) => ravine(i) === 0 && abroad(i) === 0 && ['harbour', 'port', 'causeway', 'industry', 'freeway'].every((k) => regionW(i, k) === 0) });
  // England's sea wall and shingle (shingle.js).
  const shingle = createShingle({ S, DS, HALF, VAL, SEA, OFFS: OFFS[VAL], landPt, section, regionW, eng, taken: (i) => regionW(i, 'downs') > 0 || regionW(i, 'gorge') > 0 || regionW(i, 'mill') > 0 || regionW(i, 'holloway') > 0 || regionW(i, 'cove') > 0 || regionW(i, 'market') > 0 || regionW(i, 'lake') > 0 || regionW(i, 'corniche') > 0 || regionW(i, 'perche') > 0 || regionW(i, 'rim') > 0 || regionW(i, 'mani') > 0 || regionW(i, 'pillars') > 0 || regionW(i, 'ruins') > 0 || regionW(i, 'slate') > 0 || regionW(i, 'olives') > 0 || regionW(i, 'stavri') > 0 || regionW(i, 'vignes') > 0 || regionW(i, 'croisee') > 0 || regionW(i, 'clue') > 0 || regionW(i, 'firs') > 0 || regionW(i, 'alpe') > 0 || frontW(i) > 0 || quayF(i) > 0 || ravine(i) > 0 || gorge.edge(i) !== null || gorge.own(i) || gorge.apron(i) || headland.own(i) || shore.own(i) || coast.own(i), liftY: (y, z) => liftY(y, z), elevation: (z) => elevation(z), turf: (X, o) => new THREE.Color([0x67913f, 0x6f9a45, 0x76a04b, 0x7ea650][Math.min(3, Math.floor(clamp01(0.5 + 0.6 * noise(`turf${Math.round(o / 7)}`, X, 10)) * 4))]).multiplyScalar(0.97 + 0.06 * hash(ch('turf'), Math.round(X * 2), Math.round(o))), noise, hash, ch });
  const clamp01 = (x) => Math.min(1, Math.max(0, x)), SHING = Object.fromEntries([5.6, 50, 95].map((o) => [o, OFFS[VAL].indexOf(o)])); // (the row it begins at)
  // The shore (shore.js), from the slope's foot out: the open coast's, a town's, a forest's.
  const shore = createShore({ S, DS, HALF, VAL, SEA, OFFS: OFFS[VAL], landPt, section, noise, hash, ch, taken: headland.own, elevation: (z) => elevation(z), footY: (i, o) => heightAt(i, VAL, HALF + S(i).lay + o) - 0.3,
    open: (i) => ravine(i) === 0 && abroad(i) === 0 && cliffness(i, VAL) === 0 && otherLand.every((k) => k === 'town' || k === 'forest' || k === 'tea' || regionW(i, k) === 0),
    stream: (i, r) => { const w = waterfallNear(Math.round(i), 12); return !!w && Math.abs(i - w.i) * DS < 5 + r; }, blocky: (i) => regionW(i, 'town') > 0.6, bank: (i) => coast.edge(i) });
  const coast = createCoast({ taken: headland.own, beach: (i, o) => (shore.own(i) ? shore.sand(i, o) : null), DS, HALF, VAL, OFFS: OFFS[VAL], S, landPt, noise, hash, ch, base: (i, off) => plainAt(i, VAL, off),
    slope: (i) => (isCliff(i, VAL) || !plainLand(i) ? 0 : cliffness(i, VAL) > 0 ? 1 : 2),
    busy: (i) => !!waterfallNear(i, 4) || plotsNear(i, VAL).some((h) => Math.abs(i - h.i) * DS < h.w / 2 + 7) });

  // The wooded bank on the mountain side and the floor of the wood (bank.js).
  // Where the cherries stand (design/zones/sakura.md): by a lay-by, a village, a shrine, and one long row on the valley
  // side in every 700 m of road. Anywhere else a cherry is a wild one, alone in the wood.
  const cherryRow = (i) => { const b = Math.floor(i / 350), a = b * 350 + 240 * hash(ch('cherryRow'), b); return i >= a && i <= a + 50 + 30 * hash(ch('cherryRow'), b, 1); };
  const cherryAt = (i, side) => {
    if (abroad(i) > 0) return false;
    if (side === VAL && cherryRow(i)) return true;
    for (const d of [-20, -10, 0, 10, 20]) if (S(i + d).lay > 0 || regionW(i + d, 'village') > 0) return true;
    return false;
  };
  const bambooZone = (i, side) => side === MTN && noise('bamboo', i, 45) > 0.15;
  // The valleys under the bridges (gorge.js), from the mountain's foot to the sea.
  const gorge = createGorge({ hellas, S, DS, HALF, MTN, VAL, SEA, bridges: path.bridges, ravine, landPt, section, shore, mountain: { at: (i, d) => (moor.hill(Math.floor(i / S_CAP)) ? moor.at(i, d) : mountain.at(i, d)) }, elevation: (z) => elevation(z), eng: abroad, azur, noise, hash, ch });
  // The bridges: red steel arches, girders, England's stone ones (bridge.js).
  const bridgework = createBridges({ S, DS, HALF, WATER: RIVER_Y, ptF, bridges: path.bridges, gorge, eng: abroad, zone: (i) => ['cotswold', 'boulevard'].find((k) => regionW(i - 8, k) > 0.5) ?? 'moor', hash, ch });
  // The tunnels: the hill over them, their portals, the inside (tunnel.js).
  const forkOf = (t) => (t.fork ? path.forks.find((f) => (t.back ? f.a0 : f.a) === t.a) ?? null : null);
  const tunnelsOf = (G, twin) => createTunnels({ hellas, twin, forkOf, S: G, DS, HALF, TW: TUNNEL_W, VAL, MTN, ptF: ptFOf(G), landPt, heightAt, capPoint, isCliff, tunnels: path.tunnels, eng: abroad, azur, rouge: () => red, regionW, old: (i) => regionW(i, 'town') > 0.5 && path.oldOf(S(i).st), noise, hash, ch, canvasSign, toon });
  const tunnelwork = tunnelsOf(SA, false), tunnelTwin = tunnelsOf(SB, true); // (the second arm of a fork's)
  // A village's rice paddies (paddies.js).
  const paddies = createPaddies({ S, DS, HALF, MTN, VAL, SEA, OFFS, landPt, section, sectionRaw, mountain, liftY: (y, z) => liftY(y, z), elevation: (z) => elevation(z), noise, hash, ch, seaEdge: (i) => seaEdge(i, VAL), rail: (i, span) => railNear(i, span),
    village: (i) => regionW(i, 'village') === 1 && ravine(i) === 0 && !tunnelNear(i, 2) && cliffness(i, VAL) === 0 && cliffness(i, MTN) === 0,
    houses: (a, b, side) => { const out = []; for (let k = Math.floor(a / HOUSE_GRID) - 1; k <= Math.ceil(b / HOUSE_GRID) + 1; k++) { const h = houseSite(k, side); if (h && h.i > a - 8 && h.i < b + 8) out.push(h); } return out; } });
  // The tea fields (tea.js).
  const tea = createTea({ S, DS, HALF, MTN, VAL, SEA, landPt, section, mountain, liftY: (y, z) => liftY(y, z), elevation: (z) => elevation(z), noise, hash, ch,
    tea: (i, side) => regionW(i, 'tea') === 1 && ravine(i) === 0 && !tunnelNear(i, 2) && cliffness(i, side) === 0 });
  const forestFloor = (i) => regionW(i, 'forest') > 0.5 && !tunnelNear(i, 1) && ravine(i) === 0;
  const bank = createBank({ DS, HALF, MTN, S, landPt, noise, hash, ch, base: (i, off, side = MTN) => plainAt(i, side, off), forest: forestFloor, bamboo: (i) => bambooZone(i, MTN),
    wooded: (i) => ravine(i) === 0 && otherLand.every((k) => k === 'harbour' || regionW(i, k) === 0) && cliffness(i, MTN) === 0 && !tunnelNear(i, 2),
    fringe: (i) => woodedBank(i) && !isCliff(i, MTN) && cliffness(i, MTN) === 0 && ravine(i) === 0 && !tunnelNear(i, 2) && !shrineNear(i, 4) && !railNear(i, 6),
    busy: (i) => !!waterfallNear(i, 4) || !!shrineNear(i, 6) || railNear(i, 6) || plotsNear(i, MTN).some((h) => Math.abs(i - h.i) * DS < h.w / 2 + 7) });
  const onFloor = (i, side) => !isCliff(i, side) && abroad(i) <= 0.5 && ((side === MTN && woodedBank(i)) || forestFloor(i)); // (the strips world.js draws itself: the same leaves on the ground)

  // ---- waterfalls ----
  // Now and then a stream comes down the cliff on the mountain side as a waterfall
  // (waterfall.js builds it; design/zones/waterfall.md), into a pool in a hollow of its own
  // (coveW), runs under the road (a parapet each side) and out down the slope to the sea. Sites on a fixed grid, each decided from its
  // own number: only on the classic coast (cliff above, open slope below), on a gentle
  // stretch, away from tunnels, bridges and lay-bys.
  const WF_GRID = 120;
  const wfCache = new Cache();
  function waterfallSite(k) {
    if (wfCache.has(k)) return wfCache.get(k);
    let site = null;
    const i = k * WF_GRID + Math.floor(hash(ch('wfAt'), k) * 60) - 30;
    if (i > 60 && hash(ch('wf'), k) < 0.32 && !tunnelNear(i, 30) && absK(i, 6) < 1 / 45) {
      let ok = true;
      for (let j = -9; j <= 10 && ok; j++) ok = isCliff(i + j, MTN) && !isCliff(i + j, VAL) && !(S(i + j).lay > 0);
      if (ok) site = { i };
    }
    if (wfCache.size > 5000) wfCache.clear();
    wfCache.set(k, site);
    return site;
  }
  // The waterfall within `span` samples of sample i, if any.
  function waterfallNear(i, span) {
    const k0 = Math.round(i / WF_GRID);
    for (let k = k0 - 1; k <= k0 + 1; k++) { const w = waterfallSite(k); if (w && Math.abs(w.i - i) <= span) return w; }
    return null;
  }

  // The hollow a waterfall stands in: the cliff set back from the road and steeper, its foot
  // down in the pool. Its section, [offset, height] at each of OFFS[MTN]; coveW: how much of it
  // sample i has (all of it 7 m either side of the fall, none past 17 m).
  const COVE = [[0.1, 0.03], [0.45, 0.03], [0.8, 0.03], [1.25, 0.03], [1.6, -1.6], [8.4, -1.5], [9.0, 5], [9.5, 10], [10, 15], [11, 19], [13, 23], [15.5, 27], [17.3, 29.5], [20, 33]];
  const COVE_REACH = 10; // samples
  function coveW(i) {
    const w = waterfallNear(i, COVE_REACH);
    return w ? 1 - smoothstep3(3.5, 8.5, Math.abs(i - w.i - 0.5)) : 0;
  }
  const waterfalls = createWaterfalls({ S, DS, HALF, MTN, VAL, SEA, landPt, section, heightAt, hash, ch, random, geo: () => GEO });

  // Slope protection: a concrete lattice over some stretches of cliff (lattice.js).
  const lattice = createLattice({ S, DS, HALF, VAL, landPt, section, hash, ch, noise,
    can: (i, side) => isCliff(i, side) && isCliff(i + 1, side) && !tunnelNear(i, 2) && !waterfallNear(i, COVE_REACH + 1) && abroad(i) < 0.5 });
  // The cliffs' bare rock (cliff.js). Not where the face is held by the concrete lattice, nor
  // right behind a waterfall (it builds its own).
  const bareRock = (i, side) => !tunnelNear(i, 2) && ravine(i) < 0.01 && ravine(i + 1) < 0.01 && !(side === MTN && waterfallNear(i, 4)) && !lattice.held(i, side);
  // Rockfall netting over some of the bare rock (net.js).
  const nets = createNets({ S, DS, HALF, VAL, landPt, section, hash, ch, noise, geo: () => GEO,
    can: (i, side) => noise(`net${side}`, i, 22) > 0.2 && isCliff(i, side) && isCliff(i + 1, side) && bareRock(i, side) && !waterfallNear(i, COVE_REACH + 1) });
  const cliffs = createCliffs({ S, DS, HALF, MTN, VAL, landPt, section, hash, ch, noise, isCliff, bare: bareRock, netted: nets.on, inCove: (i) => coveW(i) > 0 });
  // The road's edge (verge.js): kerbs, soft edges and gutters, wherever the roadside is Japan's open road.
  const asphalt = createAsphalt({ S: SA, HALF, VAL, DS, path, regionW, eng: abroad, dirtW, absK, pt: ptA, hash, ch, noise }), asphaltB = createAsphalt({ S: SB, HALF, VAL, DS, path, regionW, eng: abroad, dirtW, absK, pt: ptB, hash, ch, noise }); bumps = createRough({ DS, felt: asphalt.felt, seed });
  // A forest track's surface and the heaps along it (dirt.js); the asphalt breaks up into it.
  const dirt = createDirt({ S, DS, HALF, MTN, VAL, section, landPt, pt, dirtW, asphalt, noise, hash, ch, forest: (i) => regionW(i, 'forest') > 0.5 && !tunnelNear(i, 1), plot: (i, side) => onHousePlot(i, side, HALF + 1.6) });
  asphalt.breaks(dirt);
  const ice = createIce({ S, DS, path, pt, hash, ch, isCliff, dirtOn: (i) => dirt.on(i), elevation: (z) => elevation(z), CL }); // (black ice)
  const verge = createVerge({ DS, HALF, MTN, VAL, S, section, landPt, colour: coast.colour, isCliff, noise, hash, ch,
    plain: (i, side) => !tunnelNear(i, 1) && !inTown(i) && abroad(i) === 0 && dirtW(i) === 0 && !(ravine(i) > 0.005) && !railNear(i, 5) && coveW(i) === 0 && !(side === VAL && waterfallNear(i, 3))
      && ['town', 'port', 'industry', 'forest', 'freeway'].every((k) => regionW(i, k) === 0) && (regionW(i, 'causeway') === 0 || regionW(i, 'causeway') > 0.99) && !(side === VAL && regionW(i, 'harbour') > 0),
    gutter: (i, side) => side === MTN && woodedBank(i), soft: (i) => regionW(i, 'village') > 0 || regionW(i, 'tea') > 0,
    lidded: (i, side) => side === MTN && shrineNear(i, 2), drain: (i) => asphalt.drain(i), tunnel: (i) => S(i - 11).tun >= 0 || S(i + 11).tun >= 0 || tunnelNear(i, 4), busy: (i, side, o) => onHousePlot(i, side, HALF + (side === VAL ? S(i).lay : 0) + o) });
  // A city's pavements and England's flagstones (pavement.js); their kerbs sink before a shop or a car park.
  const pave = createPavement({ S, DS, HALF, MTN, VAL, OFFS, section, pt, landPt, regionW: (i, kind) => (kind === 'shore' && frontW(i) + quayF(i) > 0 ? 0 : regionW(i, kind)), path, tunnelNear, ravine, noise, hash, ch,
    sites: (i, side) => { const k = Math.floor(i / TOWN_GRID), out = []; for (let q = k - 1; q <= k + 1; q++) { const s = townSite(q, side); if (s && (s.type === 'konbini' || s.type === 'lot')) out.push({ i: s.i, half: s.type === 'konbini' ? 2 : 1 }); } return out; } });
  // Lay-bys (layby.js).
  const layby = createLayby({ S, DS, HALF, VAL, path, pt, heightAt, isCliff, eng: abroad, asphalt, hash, ch, noise });
  // A causeway's rock armour (armour.js).
  const armour = createArmour({ S, DS, HALF, MTN, VAL, SEA, landPt, section, liftY: (y, z) => liftY(y, z), noise, hash, ch, on: (i, side) => regionW(i, 'causeway') > 0.99 && !tunnelNear(i, 3), near: (i) => regionW(i, 'causeway') > 0.3 });
  // The wood at the top of the cliffs (clifftop.js).
  const cliffTops = (blocked) => createCliffTop({ S, DS, HALF, VAL, landPt, section, hash, ch, noise, isCliff, faced: cliffs.faced, kindOf: cliffs.kindOf, netted: nets.on, blocked,
    clear: (i, side) => !tunnelNear(i, 2) && abroad(i) <= 0.5 && !(ravine(i) > 0.01) });

  // ---- shared materials and parts ----
  const groundMat = toon({ vertexColors: true });
  groundMat.userData.outlineParameters = { visible: false };
  // The road itself: the same, but never cut away for the camera (fx.js); everything else
  // round it is, where it comes between the camera and the car.
  const roadMat = groundMat.clone(); roadMat.defines.INKED = 1;
  roadMat.userData.outlineParameters = { visible: false };
  const roadDryMat = groundMat.clone(); roadDryMat.defines.INKED = 1; // (under a tunnel's roof: never wet)
  roadDryMat.userData.outlineParameters = { visible: false };
  const boreMat = groundMat.clone(); boreMat.defines.INKED = 1; // (a tunnel's inside: no snow or rain on it)
  groundMat.defines.INKED = 3; // (a few ticks on lit rock too: cars/kit/materials.js)
  addCut(groundMat); addCut(boreMat);
  addSeason(groundMat); addSeason(roadMat, true); addSeason(roadDryMat, 'dry'); addSeason(boreMat, 'dry');
  // A forest track: the road's, but snow lies thinner in the wheel tracks and rain stands in the ruts (dirt.js: `rut`).
  const dirtMat = groundMat.clone(); dirtMat.defines.INKED = 1;
  dirtMat.userData.outlineParameters = { visible: false };
  dirtMat.onBeforeCompile = roadMat.onBeforeCompile; dirtMat.customProgramCacheKey = roadMat.customProgramCacheKey; addRuts(dirtMat);
  const propMat = toon({ vertexColors: true });
  addCut(propMat);
  propMat.userData.outlineParameters = { visible: false }; // (its lines: ink.js)
  addSeason(propMat);
  const parked = parkedCars({ look: (m) => { addCut(m); addSeason(m); } });
  const farMat = hollow(addSeason(toon({ vertexColors: true })));
  { // (`gone`, 0..1: when a facet loses its leaves, as trees.js's `drop`; 0, or none given: it stays)
    const prev = farMat.onBeforeCompile, key = farMat.customProgramCacheKey(); farMat.customProgramCacheKey = () => key + '|gone';
    farMat.onBeforeCompile = (sh, r) => { prev.call(farMat, sh, r); sh.uniforms.uSeason = CL.uSeason; sh.vertexShader = 'attribute float gone; uniform vec4 uSeason;\n' + sh.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n  if (gone > 0.0 && gone < uSeason.z * 0.16 + uSeason.w * 0.985) transformed = vec3(0.0);'); };
  }
  const oldtown = createOldTown();
  const trees = createTrees({ toon: (o) => addCut(toon(o)), addSeason, CL }), roadside = createRoadside({ toon, addCut, addSeason, hash, ch, CL }), rest = createRest({ toon, hash, ch, CL }), shrines = createShrines({ CL }), houses = createHouses({ toon: (o) => addCut(toon(o)), CL }), town = createTown({ toon: (o) => addCut(toon(o)), CL }), city = createCity({ toon, skin: (m) => addSeason(addCut(m)), CL });
  const rice = paddyMaterials(toon, CL), teaMat = teaMaterial(toon, CL);
  const surf = surfMaterials(toon); // (all the water but the waterfalls')
  const SEA_FOOT = { beach: 0xcbb98d, shingle: 0xa3977c, rock: 0x6f695f, chalk: 0xb3b09a, armour: 0x4a453b, slope: 0x7a8a52, moor: 0x6f695f, forest: 0x6f695f }; // (what goes down into the sea)
  // Where the sea meets anything but a beach or the headland: m out from the centre line, and whether it is a wall.
  const seaEdge = (i, side) => {
    if (side === VAL && ((shingle.own(i) && shingle.own(i - 1)) || (front.own(i) && front.own(i - 1)))) return null; // (shingle.js, or seafront.js, draws that water)
    if (side === VAL) { const w = quay.edge(i); if (w) return w; }
    if (side === VAL) { const w = chalk.edge(i) ?? lime.edge(i) ?? mill.edge(i) ?? holl.edge(i) ?? cove.edge(i) ?? market.edge(i) ?? lake.edge(i) ?? red.edge(i) ?? perche.edge(i) ?? rim.edge(i) ?? mani.edge(i) ?? teeth.edge(i) ?? delphi.edge(i) ?? zagor.edge(i) ?? elia.edge(i) ?? vine.edge(i) ?? rouge.edge(i) ?? sapin.edge(i) ?? alpe.edge(i); if (w !== null) return { o: w, wall: false, clear: red.own(i) || perche.own(i) || rim.own(i) || mani.own(i) || teeth.own(i) || delphi.own(i) || zagor.own(i) || elia.own(i) || vine.own(i) || rouge.own(i) || sapin.own(i) || alpe.own(i) }; }
    const g = gorge.edge(i); if (g !== null) return side === VAL ? { o: g, wall: false } : null;
    if (ravine(i) > 0 || (side === VAL && (shore.own(i) || shore.own(i - 1) || headland.own(i) || headland.own(i - 1)))) return null;
    const a = section(i, side), k = a.findIndex((p) => p[1] < SEA + 0.12); if (k < 1) return null;
    const p = a[k - 1], q = a[k], t = (p[1] - SEA - 0.12) / Math.max(1e-6, p[1] - q[1]); return { o: p[0] + (q[0] - p[0]) * t, wall: (p[1] - q[1]) > (q[0] - p[0]) };
  };
  farMat.userData.outlineParameters = { visible: false };
  const everMat = addSeason(toon({ vertexColors: true }), 'evergreen'); everMat.userData.outlineParameters = { visible: false }; // (watered lawns and flower beds)
  const weedMat = addSeason(toon({ vertexColors: true, side: THREE.DoubleSide })); // (blades and leaves, seen from both sides)
  weedMat.userData.outlineParameters = { visible: false };
  const lampMat = new THREE.MeshBasicMaterial({ vertexColors: true });
  lampMat.userData.outlineParameters = { visible: false };
  const glowMat = new THREE.MeshBasicMaterial({ color: 0xfff3c4 });
  const windowGlowMat = new THREE.MeshBasicMaterial({ color: 0xffbd70 }); // lit shoji at golden hour
  // City surfaces, tinted by the colours they're given: a facade (one 4 m x 3.1 m tile a
  // floor: the slab band, panel joints, a little grime) and the pavement (its tiles, the
  // yellow tactile strip; u across it, kerb to wall, v along it every 2 m).
  const tiled = (draw) => { const t = canvasSign(draw, 128, 128); t.wrapS = t.wrapT = THREE.RepeatWrapping; return t; };
  glowMat.userData.outlineParameters = { visible: false };
  const bannerRed = toon({ color: 0xd2402e });
  // Small plates by the road (hairpin numbers, kilometre posts): textures made as needed, kept.
  const madeMats = new Map();
  function madeMat(key, make) {
    let m = madeMats.get(key);
    if (!m) { m = make(); m.userData.outlineParameters = { visible: false }; madeMats.set(key, m); }
    return m;
  }
  const plateMat = (key, draw, w = 128, h = 96) => madeMat(`plate:${key}`, () => toon({ map: canvasSign(draw, w, h), side: THREE.DoubleSide }));
  // A hairpin's number plate: white on blue, as on the old mountain passes.
  const hairpinPlate = (n, up) => plateMat(`hp${n}`, (g2, w, h) => { // (as at Irohazaka: the number large, a little picture of the bend, the height above the sea)
    g2.fillStyle = '#f4f4f0'; g2.fillRect(0, 0, w, h);
    g2.fillStyle = '#1f4f9e'; g2.fillRect(7, 7, w - 14, h - 14);
    g2.fillStyle = '#ffffff'; g2.textBaseline = 'middle'; g2.textAlign = 'center';
    g2.font = '900 104px "Arial Narrow", Arial, sans-serif'; g2.fillText(String(n), w * 0.36, h * 0.36);
    g2.strokeStyle = '#ffffff'; g2.lineWidth = 15; g2.lineCap = 'round'; g2.beginPath(); g2.moveTo(w * 0.68, h * 0.56); g2.lineTo(w * 0.68, h * 0.3); g2.arc(w * 0.785, h * 0.3, w * 0.105, Math.PI, 0); g2.lineTo(w * 0.89, h * 0.56); g2.stroke();
    g2.fillStyle = '#f4f4f0'; g2.fillRect(7, h * 0.66, w - 14, h * 0.3); g2.fillStyle = '#1f4f9e';
    g2.font = '700 30px sans-serif'; g2.fillText('ヘアピンカーブ', w / 2, h * 0.745); g2.font = '700 25px Arial, sans-serif'; g2.fillText(`${up} m`, w / 2, h * 0.875);
  }, 256, 256);
  const parkingSign = plateMat('P', (g2, w, h) => {
    g2.fillStyle = '#1f4f9e'; g2.fillRect(0, 0, w, h);
    g2.strokeStyle = '#ffffff'; g2.lineWidth = 5; g2.strokeRect(6, 6, w - 12, h - 12);
    g2.fillStyle = '#ffffff'; g2.textAlign = 'center'; g2.textBaseline = 'middle';
    g2.font = '900 80px sans-serif'; g2.fillText('P', w / 2, h * 0.52);
  }, 128, 128);
  const viewPost = plateMat('viewpost', (g2, w, h) => { // a lay-by's wooden post: 展望台, a lookout
    g2.fillStyle = '#7a6442'; g2.fillRect(0, 0, w, h); g2.fillStyle = '#f3ead6'; g2.textAlign = 'center'; g2.textBaseline = 'middle'; g2.font = '900 34px serif';
    ['展', '望', '台'].forEach((c, n) => g2.fillText(c, w / 2, h * (0.2 + 0.29 * n)));
  }, 40, 320);
  const parkingName = plateMat('parkname', (g2, w, h) => {
    g2.fillStyle = '#5a3a22'; g2.fillRect(0, 0, w, h);
    g2.fillStyle = '#f3ead6'; g2.textAlign = 'center'; g2.textBaseline = 'middle';
    g2.font = '900 30px serif'; g2.fillText('展望駐車場', w / 2, h * 0.4);
    g2.font = '700 12px sans-serif'; g2.fillText('SCENIC PARKING', w / 2, h * 0.78);
  }, 192, 64);
  // The expressway's name board on its fascia: white on green, a route shield, an arrow.
  const xwaySign = plateMat('xway', (g2, w, h) => {
    g2.fillStyle = '#1f6b3a'; g2.fillRect(0, 0, w, h);
    g2.strokeStyle = '#ffffff'; g2.lineWidth = 4; g2.strokeRect(5, 5, w - 10, h - 10);
    g2.fillStyle = '#ffffff'; g2.beginPath();
    for (let q = 0; q < 6; q++) { const a = Math.PI / 6 + (q * Math.PI) / 3; g2.lineTo(52 + Math.cos(a) * 30, h / 2 + Math.sin(a) * 30); }
    g2.fill();
    g2.fillStyle = '#1f6b3a'; g2.textAlign = 'center'; g2.textBaseline = 'middle';
    g2.font = '900 22px sans-serif'; g2.fillText('101', 52, h / 2 + 2);
    g2.fillStyle = '#ffffff'; g2.font = '900 34px sans-serif'; g2.fillText('海岸線', 160, h * 0.38);
    g2.font = '700 15px sans-serif'; g2.fillText('COAST ROUTE', 160, h * 0.74);
    g2.beginPath(); g2.moveTo(228, h / 2 - 14); g2.lineTo(248, h / 2); g2.lineTo(228, h / 2 + 14); g2.fill();
    g2.fillRect(212, h / 2 - 5, 18, 10);
  }, 256, 96);
  // Rockfall netting (net.js): diamond mesh, one diamond a repeat. Blended, not cut out, so that from
  // the road its wires run together into a pale veil and don't flicker.
  const netTex = canvasSign((g2, w, h) => {
    g2.clearRect(0, 0, w, h);
    g2.fillStyle = 'rgba(255,255,255,0.17)'; g2.fillRect(0, 0, w, h);
    g2.strokeStyle = 'rgba(255,255,255,0.95)'; g2.lineWidth = 4;
    for (const [x, y] of [[0, 0], [w, 0], [0, h], [w, h]]) { g2.beginPath(); g2.moveTo(x - w / 2, y); g2.lineTo(x, y - h / 2); g2.lineTo(x + w / 2, y); g2.lineTo(x, y + h / 2); g2.closePath(); g2.stroke(); }
  }, 64, 64);
  netTex.wrapS = netTex.wrapT = THREE.RepeatWrapping; netTex.anisotropy = 8;
  const netMat = toon({ map: netTex, vertexColors: true, transparent: true, depthWrite: false, side: THREE.DoubleSide });
  netMat.userData.outlineParameters = { visible: false };
  const ropeMat = toon({ vertexColors: true, side: THREE.DoubleSide });
  ropeMat.userData.outlineParameters = { visible: false };
  // A ramen stall's paper lanterns (only out after dark).
  // A lighthouse after dark (chalk.js): the lens, and two beams in five flat steps of light, sweeping round once in twenty seconds.
  const lightLens = new THREE.CylinderGeometry(2.28, 2.36, 2.7, 12, 1, true), lightBeam = (() => { const p = [], c = [], T3 = [[2, 18, 0.26], [18, 48, 0.16], [48, 92, 0.09], [92, 145, 0.045], [145, 205, 0.018]]; for (const s of [-1, 1]) for (const [a, b, l] of T3) for (const [ux, uy] of [[0, 1], [1, 0]]) { const A = 0.9 + a * 0.045, B = 0.9 + b * 0.045, q = [[s * a, -A], [s * b, -B], [s * b, B], [s * a, A]].map(([x, w]) => [x, uy * w, ux * w]); for (const n of [0, 1, 2, 0, 2, 3]) { p.push(...q[n]); c.push(l, l * 0.94, l * 0.74); } } const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(c, 3)); return g; })();
  lightLens.userData.shared = lightBeam.userData.shared = true;
  const lightBeamMat = new THREE.MeshBasicMaterial({ vertexColors: true, blending: THREE.AdditiveBlending, transparent: true, depthWrite: false, side: THREE.DoubleSide, fog: false }); lightBeamMat.userData.outlineParameters = { visible: false };
  const outdoors = createOutdoors({ toon, CL, propMat });
  const birds = createBirds({ toon, CL, S, hash, ch, pt, elevation: (z) => elevation(z), regionW, country: (i) => path.realms.owner(S(i).st).id, side: VAL }); group.add(birds.group);
  const nightGroups = []; // groups shown only after dark (the ramen stalls)
  // Light you can see: soft additive beams (sun shafts through the trees, the cones under
  // the tunnel lamps) and pools of lamplight on the tunnel's road and walls.
  const beamMat = (color, mode) => {
    const m = new THREE.ShaderMaterial({
      uniforms: { uColor: { value: new THREE.Color(color) }, uTime: { value: 0 }, uMode: { value: mode } },
      vertexShader: `attribute float strength;
        varying float vS; varying vec2 vUv; varying vec3 vN; varying vec3 vW;
        void main() {
          vUv = uv; vS = strength;
          vec4 w = modelMatrix * vec4(position, 1.0);
          vW = w.xyz; vN = normalize(mat3(modelMatrix) * normal);
          gl_Position = projectionMatrix * viewMatrix * w;
        }`,
      fragmentShader: `uniform vec3 uColor; uniform float uTime; uniform float uMode;
        varying float vS; varying vec2 vUv; varying vec3 vN; varying vec3 vW;
        void main() {
          vec3 v = cameraPosition - vW;
          float d = length(v);
          // Brightest through the middle of the beam, fading to nothing at its edges.
          float edge = pow(abs(dot(normalize(vN), v / d)), 2.2);
          // Sun shafts fade in from the canopy and out before the ground; lamp cones are
          // brightest at the lamp.
          float along = uMode < 0.5 ? smoothstep(0.0, 0.35, vUv.y) * smoothstep(1.0, 0.7, vUv.y) : 0.2 + 0.8 * vUv.y * vUv.y;
          float dust = 0.78 + 0.22 * sin(uTime * 0.8 + vW.x * 0.6 + vW.z * 0.45 + vUv.y * 7.0);
          float seen = smoothstep(0.4, 2.5, d) * (1.0 - smoothstep(90.0, 280.0, d));
          float a = edge * along; if (uMode > 0.5) { float n = a * 5.0; a = mix(a, (floor(n) + smoothstep(0.75, 1.0, fract(n))) / 5.0, smoothstep(0.05, 0.3, a)); } // (a lamp's: flat tones, as a car's beam: lamps.js)
          gl_FragColor = vec4(uColor * a * dust * vS * seen, 1.0);
        }`,
      transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, fog: false,
    });
    m.userData.outlineParameters = { visible: false };
    return m;
  };
  // Shafts of sun through the trees (design/zones/sun-shafts.md): flat ribbons that lie along the sun wherever it
  // stands now and turn to the camera, each with the spot it lands on. Bright looking toward the sun, faint across it,
  // nearly nothing from behind. ray: across (-1..1), along (0 foot .. 1 leaves), half-width (below 0: the spot on the
  // ground); wood: the way out to the trees it comes through (hidden while the sun is on the other side).
  const sunShaftMat = new THREE.ShaderMaterial({
    uniforms: { uColor: { value: new THREE.Color(0) }, uTime: { value: 0 }, uSun: { value: new THREE.Vector3(0, 1, 0) } },
    vertexShader: `attribute float strength; attribute vec3 ray; attribute vec3 wood; uniform vec3 uSun;
      varying float vS; varying vec2 vUv; varying vec3 vW; varying float vSpot;
      void main() {
        vec3 foot = (modelMatrix * vec4(position, 1.0)).xyz; float w = abs(ray.z); vSpot = step(ray.z, 0.0);
        vec3 flat_ = normalize(vec3(uSun.x, 0.0, uSun.z) + 1e-4);
        vec3 p;
        if (vSpot > 0.5) p = foot + (flat_ * (ray.y * 2.0 - 1.0) * w / max(uSun.y, 0.3) + vec3(-flat_.z, 0.0, flat_.x) * ray.x * w) * 1.15 + vec3(0.0, 0.05, 0.0);
        else { vec3 c = foot + uSun * ray.y * min(24.0, wood.z / max(uSun.y, 0.05)); p = c + normalize(cross(uSun, cameraPosition - c)) * ray.x * w; }
        float c = dot(normalize(foot - cameraPosition), uSun);
        vS = strength * smoothstep(0.12, 0.4, dot(flat_.xz, wood.xy)) * (0.12 + 0.3 * smoothstep(-1.0, 0.0, c) + 0.75 * smoothstep(0.0, 0.95, c));
        if (vSpot > 0.5) vS = strength * 0.3 * smoothstep(0.12, 0.4, dot(flat_.xz, wood.xy));
        vUv = ray.xy; vW = p; gl_Position = projectionMatrix * viewMatrix * vec4(p, 1.0);
      }`,
    fragmentShader: `uniform vec3 uColor; uniform float uTime; varying float vS; varying vec2 vUv; varying vec3 vW; varying float vSpot;
      void main() {
        float d = length(cameraPosition - vW), a;
        if (vSpot > 0.5) { float r = length(vec2(vUv.x, vUv.y * 2.0 - 1.0)); a = 1.0 - smoothstep(0.72, 0.8, r); }
        else a = (1.0 - smoothstep(0.35, 1.0, abs(vUv.x))) * smoothstep(1.0, 0.55, vUv.y) * smoothstep(-0.02, 0.06, vUv.y) * (0.82 + 0.18 * sin(uTime * 0.7 + vW.x * 0.5 + vW.z * 0.4 + vUv.y * 6.0));
        gl_FragColor = vec4(uColor * a * vS * smoothstep(1.0, 6.0, d) * (1.0 - smoothstep(90.0, 220.0, d)), 1.0);
      }`,
    transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, fog: false,
  });
  sunShaftMat.userData.outlineParameters = { visible: false };
  const poolMat = new THREE.ShaderMaterial({
    uniforms: { uColor: { value: new THREE.Color(0xff9a3c) } },
    vertexShader: `attribute float strength; varying float vS; varying vec2 vUv;
      void main() { vUv = uv; vS = strength; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`,
    fragmentShader: `uniform vec3 uColor; varying float vS; varying vec2 vUv;
      void main() { float r = length(vUv * 2.0 - 1.0); float w = fwidth(r) + 0.02, a = 0.5 * smoothstep(0.36 + w, 0.36 - w, r) + 0.24 * smoothstep(0.66 + w, 0.66 - w, r) + 0.16 * smoothstep(1.0, 0.7, r); gl_FragColor = vec4(uColor * a * vS, 1.0); } // (flat tones, the last one fading out)`,
    transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide,
    polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -6,
  });
  poolMat.userData.outlineParameters = { visible: false };
  // Street lights: the lens (dark by day, lit at dusk), the pool it throws on the road and
  // the faint cone of light down to it (both only when they're on).
  const streetLensMat = new THREE.MeshBasicMaterial({ color: 0x55585c });
  streetLensMat.userData.outlineParameters = { visible: false };
  const streetPoolMat = poolMat.clone();
  streetPoolMat.uniforms = { uColor: { value: new THREE.Color(0) } };
  streetPoolMat.userData.outlineParameters = { visible: false };
  const streetConeMat = beamMat(0x000000, 1);
  const streetGlow = { value: 0 }, glareMat = cardMaterial(streetGlow), boreGlareMat = cardMaterial({ value: 0.75 }); boreGlareMat.name = 'tunnel glare'; // (the dazzle round every street lamp: lamps.js)
  const LENS_OFF = new THREE.Color(0x55585c), LENS_ON = new THREE.Color(0xf4fbff), POOL_ON = new THREE.Color().setRGB(0.15, 0.19, 0.22), CONE_ON = new THREE.Color().setRGB(0.17, 0.2, 0.23); // (white, as today's lamps are)
  // In a town the street lights are the old sodium ones: orange.
  const townLensMat = streetLensMat.clone();
  townLensMat.userData.outlineParameters = { visible: false };
  const townPoolMat = poolMat.clone();
  townPoolMat.uniforms = { uColor: { value: new THREE.Color(0) } };
  townPoolMat.userData.outlineParameters = { visible: false };
  const townConeMat = beamMat(0x000000, 1);
  // An old town's lanterns throw gold light (perchworks.js: a pool of negative strength).
  const goldPoolMat = poolMat.clone(); goldPoolMat.uniforms = { uColor: { value: new THREE.Color(0) } }; goldPoolMat.userData.outlineParameters = { visible: false };
  const G_POOL_ON = new THREE.Color().setRGB(0.55, 0.39, 0.17);
  const S_LENS_ON = new THREE.Color(0xffd08a), S_POOL_ON = new THREE.Color().setRGB(0.46, 0.3, 0.11), S_CONE_ON = new THREE.Color().setRGB(0.24, 0.15, 0.055);
  // Running water (river bridges; waterfalls have their own, waterfall.js): flat cel blue with white streaks that run
  // downstream (the texture scrolls in update()). Its v coordinate is metres downstream.
  // A beam from `a` (uv.y 0, radius ra) to `b` (uv.y 1, radius rb), of brightness k.
  function beamGeometry(a, b, ra, rb, k) {
    const dir = new THREE.Vector3(b[0] - a[0], b[1] - a[1], b[2] - a[2]);
    const len = dir.length();
    const geo = new THREE.CylinderGeometry(rb, ra, len, 10, 1, true);
    geo.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir.normalize()));
    geo.translate((a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2);
    geo.setAttribute('strength', new THREE.Float32BufferAttribute(new Array(geo.attributes.position.count).fill(k), 1));
    return geo;
  }
  // A sheet of lamplight: centre c, half-extents along u and v (vectors), brightness k. In squares of 2 m or so, so that it bends with the road
  // it lies on (one flat piece dips under a crowned or a rising road, and the light has a hole in it).
  function poolGeometry(c, u, v, k, wash = 0) { // (wash: light thrown up a wall, this piece from part wash[0] to wash[1] of its height: brightest at the foot, each lamp's a shallow arch)
    const m = Math.max(1, Math.min(14, Math.round(Math.hypot(...u) / 0.9))), n = Math.max(1, Math.min(14, Math.round(Math.hypot(...v) / 0.9))), P = [], T = [], I = [];
    for (let j = 0; j <= n; j++) for (let i = 0; i <= m; i++) { const a = (i / m) * 2 - 1, b = (j / n) * 2 - 1; P.push(c[0] + u[0] * a + v[0] * b, c[1] + u[1] * a + v[1] * b, c[2] + u[2] * a + v[2] * b); if (wash) { const t = wash[0] + (wash[1] - wash[0]) * (j / n); T.push(0.5 + 0.19 * a * (0.35 + 0.65 * t), 0.56 + 0.44 * t); } else T.push(i / m, j / n); if (i < m && j < n) { const q = j * (m + 1) + i; I.push(q, q + 1, q + m + 2, q, q + m + 2, q + m + 1); } }
    const geo = new THREE.BufferGeometry(), N = P.length / 3; geo.setIndex(I);
    geo.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); geo.setAttribute('uv', new THREE.Float32BufferAttribute(T, 2));
    geo.setAttribute('normal', new THREE.Float32BufferAttribute(new Array(N * 3).fill(0).map((_, q) => (q % 3 === 1 ? 1 : 0)), 3)); geo.setAttribute('strength', new THREE.Float32BufferAttribute(new Array(N).fill(k), 1));
    return geo;
  }
  const shared = [waterfalls, ...outdoors.mats, ...surf.all, ...rice.all, teaMat, windowGlowMat, lightBeamMat, groundMat, roadMat, roadDryMat, propMat, farMat, everMat, lampMat, glowMat, bannerRed, sunShaftMat, poolMat, streetLensMat, streetPoolMat, streetConeMat, glareMat, boreGlareMat, townLensMat, townPoolMat, townConeMat, goldPoolMat, netTex, netMat, ropeMat];
  shared.push(boreMat, ice.mat, ...tunnelwork.mats, ...trees.mats, ...roadside.mats, ...rest.mats, ...shrines.mats, ...houses.mats, ...town.mats, ...city.mats);

  // ---- the road rises and falls ----
  // The height of the road is a smooth function of z (the road always heads along +z, so
  // each z is one place on the road): a few long swells over each other, up to ~10%
  // steep, the start on a level spot. Everything built is lifted by it afterwards (see
  // lift): land at road height by the full amount, down toward the sea by less, so the
  // shore stays on the water.
  const EP = [0, 1, 2].map((k) => (hash(ch('elev'), k) < 0.5 ? 1 : -1) * Math.PI / 2);
  const E0 = (z) => 9 * Math.sin(z / 310 + EP[0]) + 6 * Math.sin(z / 150 + EP[1]) + 2.2 * Math.sin(z / 63 + EP[2]) + 0.6 * Math.sin(z / 22 + EP[0]); // (the last: short crests and dips, 5 % of a car's weight at 80 km/h)
  const Ez0 = E0(0);
  // Down by the water: in a harbour or a port the road comes down to DIP m below its usual
  // height (the quays a couple of metres above the sea), easing down over RAMP samples
  // before the tunnel into it and back up after. The swells flatten out on the way.
  const DIP = 42, RAMP = 420;
  const lowSt = (st) => { const r = path.regionOf(st); return r === 'harbour' || r === 'port' || r === 'causeway' || r === 'industry' || r === 'shore'; };
  const lowAt = (i) => { const p = S(i); return lowSt(p.st) || (p.bl > 0 && lowSt(p.st + 1)); };
  const dipCache = new Cache();
  function dipW(i) {
    let w = dipCache.get(i);
    if (w !== undefined) return w;
    if (lowAt(i)) w = 1;
    else { // (between two of them, both pull: with only the nearer one the road met itself in a sharp ridge half way)
      let up = 0, down = 0;
      for (let j = 1; j < RAMP && !(up && down); j++) { if (!up && lowAt(i + j)) up = smooth(1 - j / RAMP); if (!down && lowAt(i - j)) down = smooth(1 - j / RAMP); }
      w = 1 - (1 - up) * (1 - down);
    }
    if (dipCache.size > 50000) dipCache.clear();
    dipCache.set(i, w);
    return w;
  }
  // The sample at z (the road always heads along +z, so z only grows along it), fractional.
  let zAt = 0;
  function sampleAtZ(z) {
    // (only over the road planned so far: far-off scenery past it takes the end's weight)
    const [r0, r1] = path.range();
    if (z >= S(r1).z) return r1;
    if (z <= S(r0).z) return r0;
    let lo = r0, hi = r1;
    { let w = 64, m = Math.min(r1 - 1, Math.max(r0, zAt)); if (S(m).z <= z) { lo = m; while (lo + w < r1 && S(lo + w).z <= z) { lo += w; w *= 2; } hi = Math.min(r1, lo + w); } else { hi = m; while (hi - w > r0 && S(hi - w).z > z) { hi -= w; w *= 2; } lo = Math.max(r0, hi - w); } } // (outward from the last answer)
    while (hi - lo > 1) { const m = (lo + hi) >> 1; if (S(m).z <= z) lo = m; else hi = m; }
    zAt = lo;
    const a = S(lo).z, b = S(hi).z;
    return lo + (b > a ? THREE.MathUtils.clamp((z - a) / (b - a), 0, 1) : 0);
  }
  const lowW = (z) => { const f = sampleAtZ(z), i = Math.floor(f), a = dipW(i); return a + (dipW(i + 1) - a) * (f - i); };
  // In a mill valley the road keeps to the water's pace: the short swells go out of it, coming back over the last of it either end.
  const CALM = 70, calmCache = new Cache(), Ecalm = (z) => 9 * Math.sin(z / 310 + EP[0]) + 1.6 * Math.sin(z / 150 + EP[1]);
  function calmAt(i) {
    let w = calmCache.get(i); if (w !== undefined) return w; w = 0;
    const even = regionW(i, 'mill') > 0 ? 'mill' : regionW(i, 'freeway') > 0 ? 'freeway' : null; if (even) { let d = CALM; for (let j = 1; j < CALM; j++) if (!(regionW(i + j, even) > 0) || !(regionW(i - j, even) > 0)) { d = j; break; } w = smooth(d / CALM); }
    if (calmCache.size > 50000) calmCache.clear(); calmCache.set(i, w); return w;
  }
  const calmW = (z) => { const f = sampleAtZ(z), i = Math.floor(f), a = calmAt(i); return a + (calmAt(i + 1) - a) * (f - i); };
  const swellY = (z) => { const e = E0(z), c = calmW(z); return (c > 0 ? e + (Ecalm(z) - e) * c : e) - Ez0; };
  // At a fishing cove the road has heights of its own (path.coves): down from the cliff top to the quay and up again; the way to it eases to the height of that end (path.endsOf). A market town's the same.
  const coveCache = new Cache(), coveSt = (i) => { const p = S(i); return path.endsOf(p.st) ? p.st : p.bl > 0 && path.endsOf(p.st + 1) ? p.st + 1 : null; };
  const coveRaw = (V, i) => { const K = V.knots; if (i <= K[0][0]) return K[0][1]; for (let k = 1; k < K.length; k++) if (i <= K[k][0]) return K[k - 1][1] + (K[k][1] - K[k - 1][1]) * (i - K[k - 1][0]) / Math.max(1, K[k][0] - K[k - 1][0]); return K.at(-1)[1]; };
  function coveAt(i) { // [how much of it, the road's height there]
    let c = coveCache.get(i); if (c) return c; const st = coveSt(i);
    if (st !== null) { const V = path.coves.get(st); let y = path.endsOf(st)[i - path.range()[0] < path.range()[1] - i ? 1 : 0]; if (V) { y = 0; for (let n = -7; n <= 7; n++) y += coveRaw(V, i + n) / 15; } c = [1, SEA + y]; }
    else { // (between two of them: each pulls the more the nearer it is)
      let a = null, b = null, wa = 0, wb = 0; for (let j = 1; j < RAMP && (a === null || b === null); j++) { if (a === null && (a = coveSt(i + j)) !== null) wa = smooth(1 - j / RAMP); if (b === null && (b = coveSt(i - j)) !== null) wb = smooth(1 - j / RAMP); }
      const top = 1 - (1 - wa) * (1 - wb); { const a1 = wa * (1 - wb), b1 = wb * (1 - wa); wa = a1; wb = b1; } // (right beside one, that one alone: no step where a short stretch lies between two)
      c = [top, SEA + (wa + wb > 0 ? ((a !== null ? wa * path.endsOf(a)[0] : 0) + (b !== null ? wb * path.endsOf(b)[1] : 0)) / (wa + wb) : 0)];
    }
    if (coveCache.size > 50000) coveCache.clear(); coveCache.set(i, c); return c;
  }
  // Crests a fast car leaves the ground over (jumps.js): a fold in the land, where the swell has a top.
  const JUMP_KINDS = new Set(['open', 'tea', 'forest', 'moor', 'downs', 'gorge', 'holloway']);
  const jumps = createJumps({ S, DS, HALF, path, swell: (z) => swellY(z), limit, hash, ch, on: style !== 'drift',
    level: (i) => !(dipW(i) > 0) && !(coveAt(i)[0] > 0) && !(calmAt(i) > 0), kindAt: (i) => { const k = path.regionOf(S(i).st) ?? 'open'; return JUMP_KINDS.has(k) && !(S(i).bl > 0) ? k : undefined; },
    tall: (i, side) => S(i).tun >= 0 || (isCliff(i, side) && isCliff(i + 1, side)) });
  const elevation = (z) => {
    const w = lowW(z), e0 = w > 0 ? swellY(z) * (1 - w) - DIP * w : swellY(z); if (style === 'drift') return e0;
    const f = sampleAtZ(z), e = e0 + jumps.rise(f), i = Math.floor(f), a = coveAt(i), b = coveAt(i + 1), t = f - i, c = a[0] + (b[0] - a[0]) * t; return c > 0 ? e * (1 - c) + (a[1] + (b[1] - a[1]) * t) * c : e;
  };
  const liftY = (y, z) => y + elevation(z) * THREE.MathUtils.clamp((y - SEA) / -SEA, 0, 1);
  // How it leans in its bends (lean.js), added to all that is built and to the ground the wheels stand on. Not at a
  // level crossing: the rails and the train run level.
  const lean = createLean({ memory, S, DS, HALF, sampleAtZ, elevation, flat: (i) => { for (const f of path.forks) if (i > f.F - 14 && i < f.e + 14) return i > f.F && i <= f.e ? 0 : smooth((i <= f.F ? f.F - i : i - f.e) / 14); const r = railNear(i, 45); return r ? smooth(THREE.MathUtils.clamp((Math.abs(i - r.i) - 12) / 30, 0, 1)) : 1; },
    level: (i) => regionW(i, 'village') > 0.01 || regionW(i, 'harbour') > 0.01 || regionW(i, 'port') > 0.01 });
  const leanAt = lean.at;
  // (light pools on the road are renderOrder 0.9: before the cars' shadows and tyre marks at 1)
  const SPREAD = 1.5; // (the lines and mats on the road stand this much further off it than they were drawn: see lift)
  // Where the road dips toward the sea (harbours, ports) the land between road and sea is
  // squashed flat; liftY per vertex would squash the houses and trees on it too. There
  // an object moves with the ground under it instead, keeping its shape.
  const groundCache = new Cache(), gHint = { i: 0 };
  function groundY(x, z) {
    // (at the very point, to the centimetre: remembered by the metre, a thing by a ledge stood high or low by what had been built before it)
    const key = Math.round(x * 100) * 100000007 + Math.round(z * 100);
    let g = groundCache.get(key);
    if (g === undefined) {
      const h = nearest(x, z, gHint);
      gHint.i = h.i;
      const side = h.d >= 0 ? 1 : -1, off = Math.abs(h.d);
      // (a bridge's ribs, rails and kerbs stand on its deck, not on the ravine floor below)
      g = off <= HALF || (S(h.i).br >= 0 && off <= HALF + 3) ? 0 : landHeightXZ(x, z, side, h.i);
      if (groundCache.size > 200000) groundCache.clear();
      groundCache.set(key, g);
    }
    return g;
  }
  // (x, z): the object's anchor, so all of it moves alike.
  // (a builder whose things stand lower than the road says where each one's foot is, before the lift: then it rises whole by what its foot does)
  const stood = new Map(), F32 = new Float32Array(2), footKey = (x, z) => { F32[0] = x; F32[1] = z; return F32[0] * 1048576 + F32[1]; }; let footK = NaN, footUp = 0;
  const stand = (x, y, z) => { if (stood.size > 60000) { let n = 30000; for (const k of stood.keys()) { if (!n--) break; stood.delete(k); } } F32[1] = z; stood.set(footKey(x, z), liftY(y, F32[1]) - y); footK = NaN; };
  function liftRigidY(x, y, z) {
    const key = footKey(x, z); if (key !== footK) { footK = key; footUp = stood.get(key); } if (footUp !== undefined) return y + footUp;
    // (only where the road dips to the sea: elsewhere, a bridge's rib over a ravine would be
    // pulled toward the ravine floor under it, off the deck)
    const e = elevation(z), w = lowW(z);
    if (w === 0) return liftY(y, z);
    const t = (v) => THREE.MathUtils.clamp((v - SEA) / -SEA, 0, 1);
    return y + e * (t(y) + (t(groundY(x, z)) - t(y)) * w);
  }
  // A harbour's or a port's quays and water (ports.js), built where they stand.
  // England's roadside, buildings and backdrop (england.js).
  const england = createEngland({ crestWall: (i, side) => crest.high(i, side) > 0, chalk, lime, mill, holl, cove, market, lake, red, perche, rim, mani, teeth, delphi, zagor, elia, canal: isthmus, vine, rouge, sapin, alpe, front, quay, hillAt: (i, d) => moor.at(i, d), hillOn: (i) => moor.hill(Math.floor(i / S_CAP)), S, DS, HALF, VAL, MTN, pt, landPt, plotFrame, liftY, landHeightXZ, heightAt, nearest, limit, regionW: engW, eng, random, hash, ch, tunnelNear, absK, noise });
  const farland = createBackdrop({ random, SEA, season: CL.uSeason, fog: CL.fog }); shared.push(...farland.mats);
  const docks = createDocks({ toon }); docks.make(CL); const works = createWorks({ CL }); shared.push(...docks.mats, ...works.mats);
  const ports = createPorts({ S, DS, HALF, VAL, MTN, SEA, limit, nearest, landPt, quayY: elevation, random, hash, ch, regionOf: path.regionOf, QUAY: { harbour: QUAY_H, port: QUAY_P } });
  // Whatever is solid is drawn from both sides: where a piece has no back (under an eave, inside an awning, a wall one skin thick) its inside
  // shows, never a hole through to what is behind (see-through.js finds the places). Shadows are still cast by the backs, as from one side.
  const solid = new WeakSet(), twoSided = (o) => { for (const M of [].concat(o.material ?? [])) if (M && !solid.has(M)) { solid.add(M); if (M.side === THREE.FrontSide && !M.transparent && M.depthWrite && !(M.alphaTest > 0) && !M.isShaderMaterial && !M.userData.oneSided) { M.side = THREE.DoubleSide; M.shadowSide = THREE.BackSide; } } };
  let sharedGeo = null;
  function* lift(o) {
    if (o.isMesh) twoSided(o);
    sharedGeo ??= new Set(Object.values(GEO).flat());
    {
      if (!o.isMesh || o.name === 'reflection') return;
      if (o.userData.final || o.userData.lifted) { // (stands at its own height already: it only leans with the road)
        if (o.name === 'steam') { const c = o.geometry.attributes.aC; for (let i = 0; i < c.count; i++) c.setY(i, c.getY(i) + lean.on(c.getX(i), c.getY(i), c.getZ(i))); return; } // (its puffs are placed by their mouths, aC, and it has its own bounds: house.js)
        const p = o.geometry.attributes.position; if (o.position.lengthSq() > 0 || !p || sharedGeo.has(o.geometry)) return;
        for (let i = 0; i < p.count; i++) { const e = lean.on(p.getX(i), p.getY(i), p.getZ(i)); if (e) p.setY(i, p.getY(i) + e); if ((i & 1023) === 1023) yield; }
        o.geometry.computeBoundingBox(); o.geometry.computeBoundingSphere(); return;
      } // (final: built where it stands, e.g. a harbour's boats on the water)
      if (o.position.lengthSq() === 0 && !sharedGeo.has(o.geometry) && !o.userData.lifted) {
        const p = o.geometry.attributes.position, an = o.geometry.attributes.anchor;
        for (let i = 0; i < p.count; i++) {
          let y = an ? liftRigidY(an.getX(i), p.getY(i), an.getY(i)) : liftY(p.getY(i), p.getZ(i));
          if (!an && p.getY(i) > 0.02) y += Math.min(p.getY(i) - 0.02, 0.008) * SPREAD; // (what lies on the road, a little higher off it: on a crown, or where the lean changes, a long piece would cut into it)
          p.setY(i, y + lean.on(p.getX(i), y, p.getZ(i)));
          if ((i & 1023) === 1023) yield;
        }
        if (an) o.geometry.deleteAttribute('anchor');
        if (!o.userData.keepNormals && !an) o.geometry.computeVertexNormals(); // (anchored pieces only move up, so their own normals hold)
        o.geometry.computeBoundingBox();
        o.geometry.computeBoundingSphere();
        o.userData.lifted = true;
      } else { const y = liftY(o.position.y, o.position.z); o.position.y = y + lean.on(o.position.x, y, o.position.z); }
    }
  }
  // ---- ink: the lines of the land and everything on it (ink.js): outer edges, and inner ones along the creases ----
  // Only edges shared by two faces: a chunk's open borders (where it meets the next chunk) get no line, so no seams.
  const inkMat = inkMaterial();
  shared.push(inkMat);
  const footAt = (i) => (x, z) => { const h = nearest(x, z, { i }); const y = liftY(landHeightXZ(x, z, Math.sign(h.d) || 1, h.i), z); return y + lean.on(x, y, z); }; // (i: a sample near by)
  const inkOf = (o, i) => {
    const m = o.material;
    if (m === propMat || o.name === 'outdoors' || m === city.wallMat || o.name === 'roadside') return { crease: 24, contour: 9, foot: footAt(i) };
    if (m === groundMat || m === boreMat || m === roadMat || m === roadDryMat) return { crease: 32, contour: 16 };
    if (o.name === 'trees') return { leaf: true, contour: 14, foot: footAt(i) };
    return null;
  };
  function* ink(o, i) {
    if (!o.isMesh || o.userData.inked) return null;
    const how = inkOf(o, i); if (!how) return null;
    const geo = yield* inkEdges(o.geometry, how); o.userData.inked = true; if (!geo) return null;
    geo.boundingSphere = o.geometry.boundingSphere?.clone() ?? null; geo.boundingBox = o.geometry.boundingBox?.clone() ?? null;
    const lines = new THREE.Mesh(geo, inkMat);
    lines.name = 'ink'; lines.raycast = () => {}; lines.userData.once = lines.userData.noMirror = true;
    lines.matrixAutoUpdate = false;
    if (o.name === 'outdoors') outdoors.ink(o, lines);
    o.add(lines); return lines;
  }
  // A finished mesh's colours and normals in fewer bytes (a corner 24 instead of 36): 16 bits a colour, 8 a normal.
  function pack(geo) {
    const n = geo.attributes.normal, c = geo.attributes.color;
    if (n?.array instanceof Float32Array && n.itemSize === 3) { const A = n.array, B = new Int8Array(n.count * 4); for (let i = 0, j = 0; i < A.length; i += 3, j += 4) { B[j] = Math.round(A[i] * 127); B[j + 1] = Math.round(A[i + 1] * 127); B[j + 2] = Math.round(A[i + 2] * 127); } geo.setAttribute('normal', new THREE.BufferAttribute(B, 4, true)); }
    if (c?.array instanceof Float32Array && c.itemSize === 3) {
      const A = c.array, B = new Uint16Array(c.count * 4);
      for (let i = 0, j = 0; i < A.length; i += 3, j += 4) { if (A[i] > 1.02 || A[i + 1] > 1.02 || A[i + 2] > 1.02) return; B[j] = Math.min(65535, A[i] * 65535 + 0.5); B[j + 1] = Math.min(65535, A[i + 1] * 65535 + 0.5); B[j + 2] = Math.min(65535, A[i + 2] * 65535 + 0.5); B[j + 3] = 65535; }
      geo.setAttribute('color', new THREE.InterleavedBufferAttribute(new THREE.InterleavedBuffer(B, 4), 3, 0, true)); // (still three to the shader: four would be a program of its own)
    }
  }
  // A chunk made in steps (built a section at a time, then its meshes lifted and inked a slice at a time), so a far one
  // can be spread over several frames instead of hitching one. Returns the chunk when done.
  function* make(kind, k) {
    const chk = yield* (kind === 'terrain' ? buildTerrain(k) : buildDetail(k));
    yield;
    if (kind === 'terrain') { // (the headland: a mesh of its own, so it can be built in steps)
      const t = new Tris(), wood = yield* headland.build(k * C, (k + 1) * C, t);
      const beach = yield* shore.build(k * C, (k + 1) * C, t), valley = yield* gorge.build(k * C, (k + 1) * C, t);
      const farm = yield* paddies.build(k * C, (k + 1) * C, t), leaf = yield* tea.build(k * C, (k + 1) * C, t); yield* moor.build(k * C, (k + 1) * C, t); yield* chalk.build(k * C, (k + 1) * C, t); yield* lime.build(k * C, (k + 1) * C, t); yield* mill.build(k * C, (k + 1) * C, t); yield* holl.build(k * C, (k + 1) * C, t); yield* cove.build(k * C, (k + 1) * C, t); yield* market.build(k * C, (k + 1) * C, t); yield* lake.build(k * C, (k + 1) * C, t); yield* red.build(k * C, (k + 1) * C, t); yield* perche.build(k * C, (k + 1) * C, t); yield* rim.build(k * C, (k + 1) * C, t); yield* mani.build(k * C, (k + 1) * C, t); yield* teeth.build(k * C, (k + 1) * C, t); yield* delphi.build(k * C, (k + 1) * C, t); yield* zagor.build(k * C, (k + 1) * C, t); yield* elia.build(k * C, (k + 1) * C, t); yield* isthmus.build(k * C, (k + 1) * C, t); yield* vine.build(k * C, (k + 1) * C, t); yield* rouge.build(k * C, (k + 1) * C, t); yield* sapin.build(k * C, (k + 1) * C, t); yield* alpe.build(k * C, (k + 1) * C, t); const stones = yield* shingle.build(k * C, (k + 1) * C, t), lawn = new Tris(), bay = yield* front.build(k * C, (k + 1) * C, t, lawn); yield* quay.build(k * C, (k + 1) * C, t);
      const lap = { p: [], k: [], g: [] }, canal = mill.water(k * C, (k + 1) * C), torrent = rouge.water(k * C, (k + 1) * C), burn = alpe.water(k * C, (k + 1) * C), green = zagor.water(k * C, (k + 1) * C);
      chalk.milk(k * C, (k + 1) * C, lap); cove.jade(k * C, (k + 1) * C, lap); red.jade(k * C, (k + 1) * C, lap); perche.jade(k * C, (k + 1) * C, lap); rouge.jade(k * C, (k + 1) * C, lap); sapin.jade(k * C, (k + 1) * C, lap); teeth.jade(k * C, (k + 1) * C, lap); delphi.jade(k * C, (k + 1) * C, lap); zagor.jade(k * C, (k + 1) * C, lap); elia.jade(k * C, (k + 1) * C, lap); isthmus.jade(k * C, (k + 1) * C, lap); vine.jade(k * C, (k + 1) * C, lap); alpe.jade(k * C, (k + 1) * C, lap);
      for (const side of [VAL, MTN]) lapGeometry({ i0: k * C, i1: (k + 1) * C, DS, side, edge: (i) => seaEdge(i, side), at: (i, off) => landPt(i, side, off, SEA + 0.13), out: lap });
      yield;
      const put = (geo, mat) => { const m = new THREE.Mesh(geo, mat); m.name = 'headland'; m.receiveShadow = true; chk.group.add(m); return m; };
      if (t.p.length) put(t.geometry(), groundMat).castShadow = true;
      if (lawn.p.length) put(lawn.geometry(), everMat);
      yield;
      for (const w of [wood, beach.wood, valley.wood?.pos.length ? valley.wood : null, farm.wood, leaf.wood]) if (w) { const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.Float32BufferAttribute(w.pos, 3)); geo.setAttribute('color', new THREE.Float32BufferAttribute(w.rgb, 3)); geo.computeVertexNormals(); put(geo, farMat); }
      for (const [geo, mat] of [[beach.water?.sheet, surf.sheet], [beach.water?.wave, surf.wave], [stones?.sheet, surf.sheet], [stones?.wave, surf.wave], [bay?.sheet, surf.sheet], [bay?.wave, surf.wave], [lap.p.length ? lapMesh(lap) : null, surf.sheet], [valley.water ? riverGeometry(valley.water.p, valley.water.w) : null, surf.river], [canal ? riverGeometry(canal.p, canal.w) : null, surf.canal], [torrent ? riverGeometry(torrent.p, torrent.w) : null, surf.river], [burn ? riverGeometry(burn.p, burn.w) : null, surf.river], [green ? riverGeometry(green.p, green.w) : null, surf.river]]) if (geo) { const m = put(geo, mat); m.name = 'surf'; m.renderOrder = -0.5; m.userData.keepNormals = true; }
      if (farm.fields) { const m = put(paddyGeometry(farm.fields), rice.field); m.name = 'paddy'; m.userData.keepNormals = true; }
      if (leaf.rows) put(teaGeometry(leaf.rows), teaMat).name = 'tea';
      yield;
    } else { const near = yield* paddies.dress(k * C, (k + 1) * C); if (near) { const m = new THREE.Mesh(paddyGeometry(near), rice.stand); m.name = 'rice'; m.receiveShadow = true; m.userData.keepNormals = true; chk.group.add(m); }
      const rows = yield* tea.dress(k * C, (k + 1) * C); if (rows) { const m = new THREE.Mesh(teaGeometry(rows), teaMat); m.name = 'tea'; m.receiveShadow = true; chk.group.add(m); }
      const heath = new Tris(); yield* moor.dress(k * C, (k + 1) * C, heath); yield* shingle.dress(k * C, (k + 1) * C, heath); yield* lime.dress(k * C, (k + 1) * C, heath, moor.kit); yield* mill.dress(k * C, (k + 1) * C, heath, moor.kit); yield* holl.dress(k * C, (k + 1) * C, heath, moor.kit); yield* cove.dress(k * C, (k + 1) * C, heath, moor.kit); yield* market.dress(k * C, (k + 1) * C, heath, moor.kit); yield* lake.dress(k * C, (k + 1) * C, heath, moor.kit); yield* red.dress(k * C, (k + 1) * C, heath, moor.kit); yield* perche.dress(k * C, (k + 1) * C, heath, moor.kit); yield* rim.dress(k * C, (k + 1) * C, heath, moor.kit); yield* mani.dress(k * C, (k + 1) * C, heath, moor.kit); yield* teeth.dress(k * C, (k + 1) * C, heath, moor.kit); yield* delphi.dress(k * C, (k + 1) * C, heath, moor.kit); yield* zagor.dress(k * C, (k + 1) * C, heath, moor.kit); yield* elia.dress(k * C, (k + 1) * C, heath, moor.kit); yield* vine.dress(k * C, (k + 1) * C, heath, moor.kit); yield* rouge.dress(k * C, (k + 1) * C, heath, moor.kit); yield* sapin.dress(k * C, (k + 1) * C, heath, moor.kit); yield* alpe.dress(k * C, (k + 1) * C, heath, moor.kit); if (heath.p.length) { const m = new THREE.Mesh(heath.geometry(), farMat); m.name = 'moor'; m.receiveShadow = true; chk.group.add(m); } }
    if (kind !== 'terrain') { const beds = new Tris(); yield* front.dress(k * C, (k + 1) * C, beds); if (beds.p.length) { const m = new THREE.Mesh(beds.geometry(), everMat); m.name = 'moor'; m.receiveShadow = true; chk.group.add(m); } }
    const meshes = [];
    chk.group.traverse((o) => meshes.push(o));
    for (const o of meshes) { yield* lift(o); yield; }
    chk.ink = []; for (const o of meshes) { const l = yield* ink(o, k * C + C / 2); if (l) chk.ink.push(l); yield; }
    for (const o of meshes) if (o.isMesh && !sharedGeo.has(o.geometry)) { pack(o.geometry); yield; }
    for (const [list, final] of chk.carsHere ?? []) for (const c of list) if (isIn(c, CL.uHour.value, CL.day ?? 0)) chk.group.add(parked.stand(c, final ? (x, y, z) => y + leanAt(x, z) : (x, y, z, an) => (an ? liftRigidY(an[0], y, an[1]) : liftY(y, z)) + leanAt(x, z)));
    if (kind === 'terrain') for (const [x, y, z, turn] of chalk.lamps(k * C, (k + 1) * C)) { const g = new THREE.Group(), beam = new THREE.Mesh(lightBeam, lightBeamMat); beam.renderOrder = 3; g.add(new THREE.Mesh(lightLens, glowMat), beam); g.position.set(x, y + leanAt(x, z), z); g.userData.turn = turn; g.visible = CL.lamps > 0.35; nightGroups.push(g); chk.group.add(g); }
    return chk;
  }
  // The road under (x, z): its height, slope (dy/dx, dy/dz) and how it curves (second
  // derivatives), for the physics.
  const groundOut = { y: 0, gx: 0, gz: 0, hxx: 0, hxz: 0, hzz: 0 };
  function ground(x, z) {
    const e0 = elevation(z), e1 = elevation(z + 1), e_ = elevation(z - 1), L = leanAt;
    const y = L(x, z), xp = L(x + 1, z), xm = L(x - 1, z), zp = L(x, z + 1), zm = L(x, z - 1);
    groundOut.y = e0 + y;
    groundOut.gx = (xp - xm) / 2;
    groundOut.gz = (e1 - e_ + zp - zm) / 2;
    groundOut.hxx = xp - 2 * y + xm;
    groundOut.hzz = e1 - 2 * e0 + e_ + zp - 2 * y + zm;
    groundOut.hxz = (L(x + 1, z + 1) - L(x + 1, z - 1) - L(x - 1, z + 1) + L(x - 1, z - 1)) / 4;
    return groundOut;
  }
  // A frost fan's parts: the pole 1 m tall (stretched), the rest true to size.
  const TEA_FAN = (() => {
    const pole = new THREE.CylinderGeometry(0.065, 0.09, 1, 6); pole.translate(0, 0.5, 0);
    const arm = new THREE.BoxGeometry(0.16, 0.14, 0.62), motor = new THREE.CylinderGeometry(0.17, 0.17, 0.44, 8); motor.rotateX(Math.PI / 2);
    const blades = [0.1, 0.8, 1.5].map((turn) => { // a hub, and each blade a leaf of four facets, twisted
      const p = []; for (let b = 0; b < 3; b++) { const a = turn + b * 2.094, c = Math.cos(a), s = Math.sin(a), P = [[0.07, -0.05, 0.05], [0.07, 0.05, -0.02], [0.34, -0.15, 0.1], [0.36, 0.14, -0.07], [0.62, -0.03, 0.03], [0.6, 0.1, -0.04]].map(([r, w, f]) => [c * r - s * w, s * r + c * w, f]); for (const t of [[0, 2, 1], [1, 2, 3], [2, 4, 3], [3, 4, 5]]) for (const q of [t, [t[0], t[2], t[1]]]) p.push(...q.flatMap((e) => P[e])); }
      const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); return g; });
    return { pole, arm, motor, blades, box: new THREE.BoxGeometry(0.22, 0.42, 0.3) };
  })();
  const GEO = {
    trunk: new THREE.CylinderGeometry(0.16, 0.26, 2.6, 5),
    blossom: new THREE.IcosahedronGeometry(1.5, 0),
    cedar: [new THREE.ConeGeometry(2, 3.6, 7), new THREE.ConeGeometry(1.55, 3.2, 7), new THREE.ConeGeometry(1, 2.8, 7)],
    rock: new THREE.DodecahedronGeometry(1, 0),
    post: new THREE.CylinderGeometry(0.06, 0.06, 0.85, 6),
    signPost: new THREE.CylinderGeometry(0.04, 0.04, 2.6, 5),
    sign: new THREE.PlaneGeometry(1, 1),
    keiWheel: new THREE.CylinderGeometry(0.28, 0.28, 0.18, 10).rotateZ(Math.PI / 2),
  };

  // The Riviera's land seaward of a tunnel, from 20 m out: broken ground, its foot bare rock. Smooth where it meets the places on either side.
  const capeIn = (i) => { let n = 0; while (n < 8 && S(i - n - 1).tun >= 0 && S(i + n + 1).tun >= 0) n++; return n / 8; };
  function cape(land, i, k, a, b) {
    const N = Math.max(1, Math.round((a[k + 1][0] - a[k][0]) / 5)), at = (j, L, q) => { const t = q / N, o = L[k][0] + (L[k + 1][0] - L[k][0]) * t, f = capeIn(j) * Math.max(0, Math.min(1, (o - L[HEAD_A][0]) / 12, (L[MOOR_B + 1][0] - o) / 6)) * (0.35 + 0.65 * Math.min(1, (o - L[HEAD_A][0]) / 55)), n = 1.9 * Math.sin(j * 0.29 + o * 0.21) + 1.3 * Math.sin(j * 0.83 - o * 0.37 + 2) + 1.6 * (hash(ch('cape'), j, Math.round(o * 4)) - 0.5); const y = L[k][1] + (L[k + 1][1] - L[k][1]) * t; return landPt(j, VAL, o, Math.max(y + f * n, Math.min(y, SEA + 0.7))); }; // (no pools behind the water's edge)
    for (let q = 0; q < N; q++) { const p = [at(i, a, q), at(i, a, q + 1), at(i + 1, b, q + 1), at(i + 1, b, q)], put = (x, y, z, n) => land.tri(x, y, z, moor.colour(i, VAL, 90, x, y, z, i * 64 + k * 8 + q + n, 90, (x[1] + y[1] + z[1]) / 3 < SEA + 4.5 + 3 * Math.sin(i * 0.4))); if ((i + q) & 1) { put(p[0], p[1], p[2], 0); put(p[0], p[2], p[3], 5e5); } else { put(p[0], p[1], p[3], 0); put(p[1], p[2], p[3], 5e5); } }
  }

  // ---- a chunk's land, road and tunnels (seen from far: built out into the fog) ----
  const chunkRand = (kind, c) => random(Math.floor(hash(ch(kind), c) * 4294967296) | 0);
  function* buildTerrain(c) {
    const i0 = c * C, i1 = i0 + C;
    S(i1 + 200); S(i0 - 200); // the centre line planned well past both ends
    const rand = chunkRand('terrain', c);
    const tone = (hex, amount) => new THREE.Color(hex).multiplyScalar(1 + (rand() - 0.5) * amount);
    const pick = (arr) => arr[Math.floor(rand() * arr.length)];
    let earthNow = false; // (beside a forest track: a ditch of earth, not concrete)
    let cityNow = false; // (a city's ground: paved over, not green)
    const colourOf = (kind, y) => {
      if (cityNow && /forest|woods|verge|slope|paddy|yard|rock|moss/.test(kind)) return tone(pick([0x8f8b84, 0x9b9993, 0x86827b]), 0.06);
      switch (kind) {
        case 'gutter': case 'base': return tone(earthNow ? (y < -0.1 ? 0x463a2b : 0x64533d) : COL.concrete, 0.06);
        case 'rock': return tone(pick(COL.rock), 0.1);
        case 'moss': return tone(COL.moss, 0.15);
        case 'armour': return tone(0x4a453b, 0.08); // (what shows between the stones)
        case 'forest': return tone(pick(COL.forest), 0.12);
        case 'woods': return tone(0x4f6b34, 0.14); // shaded floor of the wood
        case 'shoulder': return tone(0x6c6c68, 0.08);
        case 'verge': return tone(pick(COL.grass), 0.1);
        case 'slope': return tone(y < -26 ? 0x5c8a45 : pick(COL.grass), 0.12);
        case 'beach': return tone(COL.sand, 0.08);
        case 'pave': return tone(0x9b9993, 0.05); case 'deck': return tone(0x77746c, 0.04);
        case 'yard': return tone(0x8f8778, 0.08);
        case 'teafloor': return tone(pick([0x6e5a40, 0x67543c, 0x75603f]), 0.06);
        case 'tea': return tone(pick([0x33574e, 0x30534a, 0x375c52]), 0.06); // (evergreen: see the tea rows)
        case 'dirt': return tone(pick([0x8a6e4b, 0x7f6444, 0x927552]), 0.06);
        case 'quay': return tone(pick([0xc3beb2, 0xbdb8ac, 0xc9c4b8]), 0.04); // (sun-bleached harbour concrete)
        case 'paddy': return tone(pick([0x6f9b3d, 0x648f37, 0x7aa447, 0x5d8a3a]), 0.05);
        case 'prom': return tone(pick([0xa7a196, 0xaea89c, 0x9f998e]), 0.04); // (flagstones)
        case 'seawall': return tone(0xb5ae9e, 0.05);
        case 'shingle': return tone(pick([0xc7b89a, 0xbdae90, 0xcfc2a6]), 0.05);
        case 'chalk': return tone(pick([0xe3dccb, 0xe9e2d2, 0xdcd4c0]), 0.05);
        case 'field': return tone(pick([0x6f9a45, 0x76a04b, 0x67913f]), 0.08);
        case 'moor': return tone(pick([0x8a8150, 0x7d7a45, 0x6b5a3e, 0x857a4a]), 0.08); // (bleached grass, heather)
        case 'fell': return tone(pick([0x6f7a4c, 0x7b7f55, 0x66704a]), 0.1);
        default: return tone(COL.sea, 0.05);
      }
    };
    const g = new THREE.Group();
    const own = [];
    // How far across the road each corner is (where the wheels wear the snow away).
    const across = (geo, a, S = SA) => {
      const P = geo.attributes.position.array, L = new Float32Array(P.length / 3); let j = a;
      for (let k = 0; k < L.length; k++) {
        const x = P[k * 3], z = P[k * 3 + 2]; let p, d;
        for (let n = 0; n < 40; n++) { p = S(j); d = (x - p.x) * Math.sin(p.h) + (z - p.z) * Math.cos(p.h); const q = Math.round(d / DS); if (!q) break; j += q; }
        L[k] = (x - p.x) * Math.cos(p.h) - (z - p.z) * Math.sin(p.h);
      }
      if (S(a).wk || S(a + C).wk) for (let k = 0; k < L.length; k += 3) { const m = (L[k] + L[k + 1] + L[k + 2]) / 3, z = (P[k * 3 + 2] + P[k * 3 + 5] + P[k * 3 + 8]) / 3, f = sampleAtZ(z); if (!S(Math.floor(f)).wk) continue; const e = laneLat(f, m) - m; for (let q = 0; q < 3; q++) L[k + q] += e; } // (each lane with wheel tracks of its own)
      geo.setAttribute('lat', new THREE.BufferAttribute(L, 1)); return geo;
    };
    const land = new Tris(), road = new Tris(), roadIn = new Tris(), bore = new Tris(), lamps = new Tris();
    const props = new Props(), isles = farTris();

    yield 'plan';
    for (let i = i0; i < i1; i++) {
      if (i > i0 && !(i & 15)) yield 'land';
      const j = i + 1;
      cityNow = (regionW(i, 'town') > 0.5 && path.cityOf(S(i).st)) || regionW(i, 'freeway') > 0.5; earthNow = dirtW(i) > 0.4;
      for (const side of [MTN, VAL]) {
        const a = section(i, side), b = section(j, side);
        if (front.own(i) || quay.own(i)) { for (let k = 0; k < a.length - 1; k++) colourOf(a[k + 1][2], a[k + 1][1]); continue; } // (seafront.js)
        const edge = HALF + outBy(S(i), side), edgeJ = HALF + outBy(S(j), side);
        // (not on a bridge: its deck edge is there, the land far below)
        const heaps = dirt.own(i, side), vergeRows = heaps ? 6 : pave.own(i, side) || verge.own(i, side); // (verge.js, or dirt.js, draws these; their rand() draws are still taken)
        if (S(i).wk !== 'freeway' && !(ravine(i) > 0.01 || ravine(j) > 0.01)) { const c = tone(isCliff(i, side) ? COL.concrete : dirtW(i) > 0.5 ? 0x86694a : 0x6c6c68, 0.06); if (!vergeRows && !(S(i).tun >= 0 && S(j).tun >= 0)) land.quad(pt(i, side * edge, 0.015), landPt(i, side, a[0][0], a[0][1]), landPt(j, side, b[0][0], b[0][1]), pt(j, side * edgeJ, 0.015), c); }
        // (where two roads run together the land is measured from the one and its edge is the other's, whose corners fall elsewhere: a strip under both, or the sky shows between)
        if (path.forks.length && outBy(S(i), side) + outBy(S(j), side) > 0 && !S(i).wk && path.forkAt(i) && !(ravine(i) > 0.01)) land.quad(pt(i, side * (edge - 0.4), -0.03), pt(i, side * (edge + 0.3), -0.03), pt(j, side * (edgeJ + 0.3), -0.03), pt(j, side * (edgeJ - 0.4), -0.03), new THREE.Color(0x63625d));
        const rock = cliffs.faced(i, side) && !cliffs.last(i, side) ? cliffs.kb(i, side) : 99; // (from there up to ROCK_TOP: cliff.js)
        for (let k = 0; k < a.length - 1; k++) {
          if (gorge.own(i) || (side === VAL && k >= COAST_B && gorge.apron(i))) { colourOf(a[k + 1][2], a[k + 1][1]); continue; } // (gorge.js)
          if (k >= rock && k < ROCK_TOP) continue;
          if (S(i).tun >= 0 && S(j).tun >= 0 && a[k + 1][0] < HALF + 0.92) { colourOf(a[k + 1][2], a[k + 1][1]); continue; } // (the tunnel's own floor: tunnel.js)
          if (k < 6 && S(i).tun >= 0 && S(j).tun >= 0 && /verge|slope|woods|paddy|tea|dirt|field|moor|moss/.test(a[k + 1][2])) { // (nothing grows in a tunnel)
            colourOf(a[k + 1][2], a[k + 1][1]);
            land.quad(landPt(i, side, a[k][0], a[k][1]), landPt(i, side, a[k + 1][0], a[k + 1][1]), landPt(j, side, b[k + 1][0], b[k + 1][1]), landPt(j, side, b[k][0], b[k][1]), new THREE.Color(0x77746c).multiplyScalar(0.96 + 0.08 * hash(ch('tunnelEdge'), i >> 2, k)));
            continue;
          }
          if (k >= 4 && (holl.own(i) || cove.own(i) || lake.own(i) || red.own(i) || perche.own(i) || rim.own(i) || mani.own(i) || teeth.own(i) || delphi.own(i) || zagor.own(i) || elia.own(i) || vine.own(i) || rouge.own(i) || sapin.own(i) || alpe.own(i))) { colourOf(a[k + 1][2], a[k + 1][1]); continue; } // (holloway.js)
          if (k >= 5 && market.own(i)) { colourOf(a[k + 1][2], a[k + 1][1]); continue; } // (market.js)
          if (side === VAL && k >= 5 && (chalk.own(i) || lime.own(i) || mill.own(i))) { colourOf(a[k + 1][2], a[k + 1][1]); continue; } // (chalk.js)
          if (side === VAL && k > 5 && shingle.own(i) && k >= SHING[shingle.from(i)]) { colourOf(a[k + 1][2], a[k + 1][1]); continue; } // (shingle.js)
          if (k >= 5 && moor.own(i) && (side === MTN || k < MOOR_B)) { colourOf(a[k + 1][2], a[k + 1][1]); continue; } // (moor.js)
          if (k >= 5 && paddies.own(i, side)) { colourOf(a[k + 1][2], a[k + 1][1]); continue; } // (paddies.js)
          if (k >= 5 && (side === MTN || k < COAST_B) && tea.own(i, side)) { colourOf(a[k + 1][2], a[k + 1][1]); continue; } // (tea.js)
          if (k < vergeRows - 1) { colourOf(a[k + 1][2], a[k + 1][1]); continue; } // (verge.js)
          if (side === MTN && k >= 5 && bank.own(i)) { colourOf(a[k + 1][2], a[k + 1][1]); continue; } // (bank.js)
          if (side === VAL && k >= COAST_A && k < COAST_B && coast.own(i)) { colourOf(a[k + 1][2], a[k + 1][1]); continue; } // (coast.js)
          if (side === VAL && k >= COAST_B && shore.own(i)) { colourOf(a[k + 1][2], a[k + 1][1]); continue; } // (shore.js)
          if (side === VAL && k >= HEAD_A && headland.own(i)) { colourOf(a[k + 1][2], a[k + 1][1]); continue; } // (headland.js)
          if (side === VAL && k >= HEAD_A && k <= MOOR_B && azur(i) > 0.5 && S(i).tun >= 0 && S(j).tun >= 0 && a[k + 1][2] !== 'sea' && b[k + 1][2] !== 'sea' && !front.own(i) && !headland.own(i) && !shingle.own(i)) { colourOf(a[k + 1][2], 0); cape(land, i, k, a, b); continue; }
          if (a[k + 1][2] === 'sea' && b[k + 1][2] === 'sea') { // (the sea is its own mesh: surf.js)
            colourOf('sea', a[k + 1][1]);
            let f = k; while (f > 0 && a[f][2] === 'sea') f--; // (what the land was, before the sea)
            if (Math.max(a[k][1], b[k][1]) > SEA + 0.2) land.quad(landPt(i, side, a[k][0], a[k][1]), landPt(i, side, a[k + 1][0], a[k + 1][1]), landPt(j, side, b[k + 1][0], b[k + 1][1]), landPt(j, side, b[k][0], b[k][1]), new THREE.Color(SEA_FOOT[a[f][2]] ?? COL.concrete).multiplyScalar(0.95 + 0.1 * hash(ch('seaFoot'), i, k)));
            continue;
          }
          land.quad(
            landPt(i, side, a[k][0], a[k][1]), landPt(i, side, a[k + 1][0], a[k + 1][1]),
            landPt(j, side, b[k + 1][0], b[k + 1][1]), landPt(j, side, b[k][0], b[k][1]),
            a[k + 1][2] === 'sea' && eng(i) > 0.5 && k > 4 ? (colourOf('sea', 0), new THREE.Color(0x6f695f).multiplyScalar(0.94 + 0.12 * hash(ch('seaFoot'), i, k))) : // (land over one zone's sea, the next one's cliff)
            red.own(i) && k < 4 ? (colourOf(a[k + 1][2], 0), red.verge(i, side, k)) : perche.own(i) && k < 4 ? (colourOf(a[k + 1][2], 0), perche.verge(i, side, k)) : rim.own(i) && k < 4 ? (colourOf(a[k + 1][2], 0), rim.verge(i, side, k)) : mani.own(i) && k < 4 ? (colourOf(a[k + 1][2], 0), mani.verge(i, side, k)) : teeth.own(i) && k < 4 ? (colourOf(a[k + 1][2], 0), teeth.verge(i, side, k)) : delphi.own(i) && k < 4 ? (colourOf(a[k + 1][2], 0), delphi.verge(i, side, k)) : zagor.own(i) && k < 4 ? (colourOf(a[k + 1][2], 0), zagor.verge(i, side, k)) : elia.own(i) && k < 4 ? (colourOf(a[k + 1][2], 0), elia.verge(i, side, k)) : vine.own(i) && k < 4 ? (colourOf(a[k + 1][2], 0), vine.verge(i, side, k)) : rouge.own(i) && k < 4 ? (colourOf(a[k + 1][2], 0), rouge.verge(i, side, k)) : sapin.own(i) && k < 4 ? (colourOf(a[k + 1][2], 0), sapin.verge(i, side, k)) : alpe.own(i) && k < 4 ? (colourOf(a[k + 1][2], 0), alpe.verge(i, side, k, a[k + 1][2])) :
            k < 4 && a[k + 1][2] === 'verge' && eng(i) > 0.5 ? cove.verge(i, side, k, holl.verge(i, side, k, straw(colourOf('verge', 0)))) : (k === 3 || k === 4) && /moor|field/.test(a[k + 1][2]) ? (colourOf(a[k + 1][2], 0), cove.verge(i, side, k, holl.verge(i, side, k, moor.verge(i, side)))) : k > 4 && /moor|field/.test(a[k + 1][2]) ? (colourOf(a[k + 1][2], 0), moor.colour(i + 0.5, side, (OFFS[side][k] + OFFS[side][k + 1]) / 2, landPt(i, side, a[k][0], a[k][1]), landPt(i, side, a[k + 1][0], a[k + 1][1]), landPt(j, side, b[k + 1][0], b[k + 1][1]), i * 32 + k + (side > 0 ? 8e6 : 0), OFFS[side][k] + 0.5)) : k >= ROCK_TOP && k < 13 && isCliff(i, side) && isCliff(j, side) && eng(i) <= 0.5 ? (colourOf(a[k + 1][2], 0), new THREE.Color(0x455a30).multiplyScalar(1 + 0.16 * noise(`topFloor${side}`, i + k * 5, 6))) : k >= 4 && k < ROCK_TOP && lattice.held(i, side) ? (colourOf(a[k + 1][2], 0), new THREE.Color(0x56743f).multiplyScalar(1 + 0.13 * noise(`cut${side}`, i + k * 5, 7))) : side === VAL && a[k + 1][2] === 'slope' && eng(i) <= 0.5 ? (colourOf('slope', 0), coast.colour(i + 0.5, (OFFS[VAL][k] + OFFS[VAL][k + 1]) / 2)) : side === VAL && k >= COAST_A && k < 22 && /sea|beach/.test(a[k + 1][2]) && a[k][1] > -42 && plainLand(i) ? (colourOf('sea', 0), (OFFS[VAL][k] + OFFS[VAL][k + 1]) / 2 < coast.edge(i) ? coast.colour(i + 0.5, OFFS[VAL][k] + 10) : coast.sand(i, OFFS[VAL][k] + 10)) : k >= 4 && /woods|forest/.test(a[k + 1][2]) && onFloor(i, side) ? (colourOf('woods', 0), (side === MTN && plotsNear(i, MTN).length && !bank.own(i) && plotsNear(i, MTN).some((h) => Math.abs(i - h.i) * DS < h.w / 2 + 7) ? bank.rough : (q, o) => bank.colour(q, side, o))(i + 0.5, (OFFS[side][k] + OFFS[side][k + 1]) / 2)) : colourOf(a[k + 1][2], a[k + 1][1]), // (over a cliff: the shaded floor of the wood; round a lattice: a grown-over cut, its colour in broad patches)
          );
        }
      }
    }
    yield 'land';
    for (const side of [MTN, VAL]) { cliffs.build(i0, i1, side, land); yield 'cliff'; lattice.build(i0, i1, side, land); yield 'lattice'; }
    // The mountain: from the cliff top (every sample) to the first ring of facets
    // (every S_CAP), then ring to ring up over the ridge.
    verge.build(i0, i1, land);
    yield 'verge';
    pave.build(i0, i1, land);
    yield 'pave';
    const track = new Sheet();
    dirt.build(i0, i1, track, land);
    yield 'dirt';
    bank.build(i0, i1, land);
    yield 'bank';
    const hills = mountain.build(i0, i1, land); yield 'mountain';
    const afar = [hills, red.woods(i0, i1), perche.woods(i0, i1), rim.growth(i0, i1), rim.afar(i0, i1), mani.growth(i0, i1), teeth.woods(i0, i1), delphi.woods(i0, i1), zagor.woods(i0, i1), elia.woods(i0, i1), vine.woods(i0, i1), rouge.woods(i0, i1), sapin.woods(i0, i1), hellas.scrub(i0, i1), quay.afar(i0, i1), coast.build(i0, i1, land)].filter(Boolean); yield 'coast'; // (the woods seen from afar, both sides)
    for (let m = i0 / S_CAP; m < i1 / S_CAP; m++) {
      if (mountain.on(m) || moor.hill(m)) { cityNow = false; for (let n = 0; n < S_CAP + 1 + 2 * (RING_D.length - 1); n++) colourOf('forest', 0); continue; } // (its draws of rand() still taken, so nothing after moves)
      const c1 = ringPoint(m, 0);
      const plain = inVillage(m * S_CAP), wet = regionW(m * S_CAP, 'causeway') > 0.5, tea = regionW(m * S_CAP, 'tea') > 0.5;
      cityNow = regionW(m * S_CAP, 'town') > 0.5 && path.cityOf(S(m * S_CAP).st) || regionW(m * S_CAP, 'industry') > 0.5 || regionW(m * S_CAP, 'freeway') > 0.5; // (an industrial bay: paved far back too)
      const en = eng(m * S_CAP) > 0.5, moorish = regionW(m * S_CAP, 'moor') > 0.5;
      const wetTri = (a, b, c, kind) => { const top = Math.max(a[1], b[1], c[1]), k = colourOf(kind === 'sea' && top > SEA + 2.5 ? 'forest' : kind, 0); if (kind !== 'sea' || top > SEA + 0.6) land.tri(a, b, c, k); }; // (a causeway's inland water is the sea itself)
      const near = wet ? 'sea' : tea ? 'tea' : plain ? 'paddy' : en ? (moorish ? 'moor' : 'field') : 'forest';
      for (let i = m * S_CAP; i < (m + 1) * S_CAP; i++) wetTri(cliffTop(i), cliffTop(i + 1), c1, near);
      wetTri(cliffTop((m + 1) * S_CAP), ringPoint(m + 1, 0), c1, near);
      const paved = cityNow, y0 = cliffTop(m * S_CAP)[1];
      for (let r = 0; r < RING_D.length - 1; r++) {
        cityNow = paved && Math.max(ringPoint(m, r + 1)[1], ringPoint(m + 1, r + 1)[1]) - y0 < 30; // (its flat ground is paved, not the hills behind)
        const kind = wet ? 'sea' : en ? (r < 1 ? near : r < 3 ? 'moor' : r === 3 ? 'fell' : 'rock') : tea && r < 2 ? 'tea' : cityNow && r < 4 ? 'yard' : plain && r < 2 ? 'paddy' : plain && r === 2 ? 'verge' : r === 0 || r === 4 ? 'forest' : r === 1 ? (hash(ch('mix'), m) < 0.6 ? 'forest' : 'moss') : 'rock';
        wetTri(ringPoint(m, r), ringPoint(m + 1, r), ringPoint(m + 1, r + 1), kind);
        wetTri(ringPoint(m, r), ringPoint(m + 1, r + 1), ringPoint(m, r + 1), kind);
      }
    }

    // The road: the lay-by, its surface (asphalt.js; a forest track's is dirt.js), its lines and words (paint.js).
    const roadOut = road;
    for (let i = i0; i < i1; i++) {
      const j = i + 1;
      const road = (S(i).tun >= 0 && S(j).tun >= 0) || (rouge.holed(i) && rouge.holed(j)) ? roadIn : roadOut; // (dry under the roof)
      const dw = (dirtW(i) + dirtW(j)) / 2; // (a forest track: the asphalt breaks up into dirt)
      for (let n = 0; n < 12; n++) rand(); // (draws once spent on the asphalt's colours: still taken, so nothing after moves)
      if (dw > 0.5) for (let n = 0; n < 8; n++) rand(); // (…and on a forest track's ruts: dirt.js)
      if (dw > 0.35) continue;
      if (S(i).lay > 0 || S(j).lay > 0) if (abroad(i) <= 0.5) rand(); // (a lay-by's colour, once: layby.js draws it)
    }

    const under = (i) => ((S(i).tun >= 0 && S(i + 1).tun >= 0) || (rouge.holed(i) && rouge.holed(i + 1)) ? roadIn : roadOut); // (dry under a tunnel's roof)
    const roadB = new Tris(), fk = path.forks.filter((f) => f.e >= i0 && f.F <= i1), ends = [...wide.spans(i0, i1), ...fk.flatMap((f) => [...(f.x && f.tookB === 1 ? [[f.F, f.m0 - 40]] : []), ...(f.x ? [[f.X - CROSS_J, f.X + CROSS_J]] : []), ...(f.took === 1 ? [[f.mid + 40, f.e]] : [])])].sort((a, b) => a[0] - b[0]), spans = []; { let a = i0; for (const [q, e] of ends) { if (q > a) spans.push([a, Math.min(q, i1)]); a = Math.max(a, Math.min(e, i1)); } if (a < i1) spans.push([a, i1]); } // (a fork's first arm ends a little past the middle of its tunnel when the other is the one that goes on)
    for (const [a, b] of spans) asphalt.build(a, b, under); yield 'asphalt';
    for (const [a, b] of spans) paint.build(a, b, under, (i, what) => (what === 'edge1' && (S(i).fk === 1 || S(i + 1).fk === 1)) || crossroads.bare(i, what)); yield 'paint';
    if (fk.length) { forks.build(i0, i1, { land, road: roadB, roadIn }); crossroads.build(i0, i1, { land, road: roadB, roadIn, under }); yield 'fork'; }
    layby.build(i0, i1, under, land); yield 'layby';

    // Tunnels that begin in this chunk, whole (tunnel.js).
    const works = new Tris(), wakes = { p: [], w: [] };
    for (const tun of path.tunnels) {
      if (tun.a < i0 || tun.a >= i1) continue;
      const len = tun.b - tun.a + 1;
      // (as many draws of rand() as the first tunnels took: what comes after keeps its place)
      const pours = Math.floor((len - 1) / 5); for (let q = 36 * len + 8 * pours + (pours & 1 ? 8 : 0) + 2 * Math.floor((len + 2) / 5) + 108; q > 0; q--) rand();
      const made = tunnelwork.build(path.tunnels.indexOf(tun), { land, bore, lamps, kit: works });
      if (made.leaves) afar.push(made.leaves);
      g.add(...made.meshes); own.push(...made.own);
      if (tun.fork) { const two = tunnelTwin.build(path.tunnels.indexOf(tun), { land, bore, lamps, kit: works }); g.add(...two.meshes); own.push(...two.own); }
    }

    yield 'tunnels';
    // ---- waterfalls ----
    for (let k = Math.floor(i0 / WF_GRID) - 1; k <= Math.floor(i1 / WF_GRID) + 1; k++) {
      const w = waterfallSite(k);
      if (w && w.i >= i0 && w.i < i1) g.add(...waterfalls.build(w.i, { land, props }).meshes);
    }

    yield 'falls';
    // Bridges that begin in this chunk, whole (bridge.js).
    for (const [n, br] of path.bridges.entries()) {
      if (br.a < i0 || br.a >= i1) continue;
      const len = br.b - br.a + 1, stone = abroad(br.a) > 0.5; // (as many draws as the first bridges took: what comes after keeps its place)
      for (let q = br.kind !== 'river' ? 2 * len : stone ? 5 * len + 4 + 50 * (1 + Math.max(0, Math.ceil((len - 8) / 6))) : 4 * len + 4; q > 0; q--) rand();
      bridgework.wakes(n, bridgework.build(n, works), wakes);
    }
    if (wakes.p.length) { const m = new THREE.Mesh(riverGeometry(wakes.p, wakes.w), surf.pier); m.name = 'surf'; m.renderOrder = -0.4; m.userData.keepNormals = true; m.receiveShadow = true; g.add(m); }
    wide.build(i0, i1, { road, works }); yield 'wide';
    if (works.p.length) { const m = new THREE.Mesh(works.geometry(), propMat); m.castShadow = m.receiveShadow = true; g.add(m); }

    // Now and then a small wooded island offshore.
    if (rand() < 0.3) {
      const p = S(i0 + Math.floor(rand() * C)); for (let q = 0; q < 3; q++) rand(); // (as many draws as before)
      farland.island(random(seed * 97 + i0), p.x + 520 + rand() * 320, p.z + (rand() - 0.5) * 100, isles); rand();
    }

    yield 'bridges';
    const landMesh = new THREE.Mesh(land.geometry(), groundMat);
    landMesh.receiveShadow = landMesh.castShadow = true;
    g.add(landMesh);
    yield 'landMesh';
    if (afar.length) {
      const geo = new THREE.BufferGeometry(), all = (k) => new THREE.Float32BufferAttribute(afar.length > 1 ? [].concat(...afar.map((w) => w[k])) : afar[0][k], 3);
      geo.setAttribute('position', all('pos')); geo.setAttribute('color', all('rgb')); geo.computeVertexNormals(); if (afar.some((w) => w.gone)) { const A = new Float32Array(geo.attributes.position.count); let n = 0; for (const w of afar) { if (w.gone) A.set(w.gone, n); n += w.pos.length / 3; } geo.setAttribute('gone', new THREE.BufferAttribute(A, 1)); }
      const m = new THREE.Mesh(geo, farMat); m.receiveShadow = true; g.add(m);
    }
    { const m = ice.build(i0, i1); if (m) g.add(m); }
    if (road.p.length) { const roadMesh = new THREE.Mesh(across(road.geometry(), i0), roadMat); roadMesh.receiveShadow = true; g.add(roadMesh); }
    if (roadB.p.length) { const m = new THREE.Mesh(across(roadB.geometry(), i0, SB), roadMat); m.receiveShadow = true; g.add(m); }
    yield 'roadMesh';
    if (track.p.length) { const m = new THREE.Mesh(track.geometry(), dirtMat); m.receiveShadow = true; g.add(m); }
    if (roadIn.p.length) { const m = new THREE.Mesh(roadIn.geometry(), roadDryMat); m.receiveShadow = true; g.add(m); }
    if (bore.p.length) { const m = new THREE.Mesh(bore.geometry(), boreMat); m.receiveShadow = m.castShadow = true; g.add(m); } // it keeps the sun out
    if (lamps.p.length) g.add(new THREE.Mesh(lamps.geometry(), lampMat));
    if (lamps.flares) { const m = new THREE.Mesh(glareCards(lamps.flares), boreGlareMat); m.name = 'glare'; m.renderOrder = 6; m.userData.keepNormals = true; m.raycast = () => {}; g.add(m); }
    if (props.list.length) g.add(props.mesh(propMat));
    if (isles.p.length) for (const m of farland.mesh(isles)) { m.userData.final = true; g.add(m); }
    return { group: g, own };
  }

  // ---- a chunk's roadside: rails, signs, trees (built nearer in) ----
  // ---- houses: now and then a hamlet of old Japanese houses by the road ----
  // Plots on a fixed grid along the road (every HOUSE_GRID samples, each side), each
  // decided from its own number alone, so every chunk (and the trees in it) agrees on
  // where the houses are. Mostly in hamlets (where a slow noise is high), the odd one
  // on its own; never on a cliff, in a lay-by or near a tunnel, and only where the
  // ground under it is fairly even (a slope is taken up by a stone terrace wall).
  const HOUSE_GRID = 14;
  const HOUSE_FALL = 12; // m: the most the ground may fall across a plot (they're hillside houses)
  const houseCache = new Cache();
  function houseSite(k, side) {
    const key = k * 2 + (side > 0 ? 1 : 0);
    if (houseCache.has(key)) return houseCache.get(key);
    let site = null;
    const r = random(Math.floor(hash(ch(`house${side}`), k) * 4294967296) | 0);
    const i = k * HOUSE_GRID + Math.floor(r() * 6) - 3;
    const q = noise(`hamlet${side}`, i, 90);
    const vill = regionW(i, 'village') > 0.99;
    const chance = regionW(i, 'town') > 0 || quayW(i, side) > 0 || abroad(i) > 0 ? 0 : vill ? 0.86 : regionW(i, 'village') > 0 ? 0 : regionW(i, 'harbour') > 0.99 ? 0.8 : q > 0.2 ? 0.7 : q > -0.1 ? 0.1 : 0; // (a fishing village's houses up its wooded bank)
    if (i > 40 && r() < chance) {
      const w = 7 + r() * 3 + (vill ? 1.5 : 0), d = 5 + r() * 2 + (vill ? 1 : 0);
      const span = Math.ceil((w / 2 + 3) / DS);
      let ok = !tunnelNear(i, span + 10) && !waterfallNear(i, span + 8) && !railNear(i, span + 12);
      for (let j = -span; j <= span && ok; j++) ok = !isCliff(i + j, side) && !(side === VAL && S(i + j).lay > 0);
      if (ok) {
        const offF = limit(i, side) + 4.5 + r() * (vill ? 14 : 3); // the front wall, from the centre line (a village's set back among its fields)
        // The land under the house as laid out; the house gets a level terrace cut into it
        // (section()), at the mean of it, so nothing of the house runs into the hill.
        const at = plotFrame(i, side, offF, d);
        const yAt = (a, b) => { const [x, z] = at(a, b); return landHeightXZ(x, z, side, i, true); };
        let lo = Infinity, hi = -Infinity, sum = 0, n = 0;
        for (const a of [-w / 2 - 0.45, 0, w / 2 + 0.45]) for (const b of [-d / 2 - 0.45, 0, d / 2 + 0.45]) {
          const y = yAt(a, b); lo = Math.min(lo, y); hi = Math.max(hi, y); sum += y; n++;
        }
        // Nothing of the plot (eaves, garden wall, lantern) comes within the rail: on a bend
        // a corner can swing toward the road, so each one is checked against its nearest road.
        let clear = true;
        for (const a of [-w / 2 - 1.3, 0, w / 2 + 1.3]) for (const b of [-d / 2 - 1, d / 2 + 1, d / 2 + 2.8]) {
          const [x, z] = at(a, b), hh = nearest(x, z, { i });
          if (side * hh.d < limit(hh.i, side) + 0.8) clear = false;
        }
        const pad = sum / n;
        if (clear && hi - lo < HOUSE_FALL) site = { i, side, w, d, offF, lo: pad, pad, floor: pad + 0.35, frame: at, seed: r(), thatch: vill && r() < 0.45 };
      }
    }
    if (houseCache.size > 20000) houseCache.clear();
    houseCache.set(key, site);
    return site;
  }
  // A house's plot frame: its centre past the front wall, local +z toward the road;
  // at(lx, lz) gives the world (x, z) of a point of the plot.
  function plotFrame(i, side, offF, d) {
    const [cx, , cz] = landPt(i, side, offF + d / 2, 0);
    const road = pt(i, 0, 0);
    const yaw = Math.atan2(road[0] - cx, road[2] - cz);
    const fx = Math.sin(yaw), fz = Math.cos(yaw), rx = Math.cos(yaw), rz = -Math.sin(yaw);
    const at = (lx, lz) => [cx + rx * lx + fx * lz, cz + rz * lx + fz * lz];
    at.yaw = yaw;
    at.local = (x, z) => [(x - cx) * rx + (z - cz) * rz, (x - cx) * fx + (z - cz) * fz];
    return at;
  }
  // A town's plots: TOWN_GRID samples long on both sides, behind the wall line, each a
  // small house in its yard behind a block wall with a gate, a gravel lot, or a konbini
  // with its car park. A plot runs from one boundary sample to the next, its sides along
  // the road's normal there, so neighbours share their side lines exactly (no gaps, no
  // overlaps, on a curve too). Its front runs straight from corner to corner; where the
  // road curves away from it that chord would cut across the pavement, so both corners at
  // a boundary are set back by the larger bow of the two plots meeting there.
  const TOWN_GRID = 8, TOWN_D = 16;
  const townCache = new Cache(), sagCache = new Cache();
  const xz = (q) => [q[0], q[2]];
  // How far the wall line between boundaries k*G and (k+1)*G bows behind the chord.
  function townSag(k, side) {
    const key = k * 2 + (side > 0 ? 1 : 0);
    if (sagCache.has(key)) return sagCache.get(key);
    const i0 = k * TOWN_GRID, i1 = i0 + TOWN_GRID;
    const at = (j) => xz(pt(j, side * (TOWN_WALL + streetOut(j)), 0)), A = at(i0), B = at(i1);
    let nx = -(B[1] - A[1]), nz = B[0] - A[0];
    const l = Math.hypot(nx, nz) || 1; nx /= l; nz /= l;
    const c = S(i0 + TOWN_GRID / 2);
    if ((c.x - A[0]) * nx + (c.z - A[1]) * nz < 0) { nx = -nx; nz = -nz; } // (toward the road)
    let sag = 0;
    for (let j = i0 + 1; j < i1; j++) { const P = at(j); sag = Math.max(sag, -((P[0] - A[0]) * nx + (P[1] - A[1]) * nz)); }
    if (sagCache.size > 20000) sagCache.clear();
    sagCache.set(key, sag);
    return sag;
  }
  // City expressway crossings: at some plot boundaries on a city straight an elevated
  // expressway crosses over the road on piers; the plots either side are left open.
  const overpassAt = (k) => {
    const b = k * TOWN_GRID;
    return hash(ch('ovp'), k) < (S(b).wk ? 0.06 : 0.3) && path.cityOf(S(b).st) && !path.oldOf(S(b).st) && regionW(b - 12, 'town') > 0.99 && regionW(b + 12, 'town') > 0.99 && absK(b, 6) < 1 / 200 && !tunnelNear(b, 12);
  };
  // Now and then an end of the expressway goes on into a ramp that winds down around a
  // tower to the street, passing under its own upper turn (where the land out there is
  // flat enough). HR: its radius at the middle of the deck.
  const HR = 22, HTURNS = 1.25, helixCache = new Cache();
  const helixAt = (k, sd) => {
    const key = k * 2 + (sd > 0 ? 1 : 0);
    if (helixCache.has(key)) return helixCache.get(key);
    let hx = null;
    if (overpassAt(k) && hash(ch('hlx'), k, sd > 0 ? 1 : 0) < 0.7) {
      // (the city road winds: try it nearer or further out, turning either way, first fit)
      const b = k * TOWN_GRID, [tx, tz] = tangent(b), t0 = hash(ch('hlxT'), k, sd > 0 ? 1 : 0) < 0.5 ? 1 : -1;
      for (const ho of [40, 52, 64, 80]) for (const turn of [t0, -t0]) {
        if (hx) break;
        const E = pt(b, sd * ho, 0), F = pt(b, sd * (ho + 1), 0);
        const ul = Math.hypot(F[0] - E[0], F[2] - E[2]), ux = (F[0] - E[0]) / ul, uz = (F[2] - E[2]) / ul;
        const C = [E[0] + tx * turn * HR, E[2] + tz * turn * HR];
        let ok = true;
        for (let a = 0; a < 12 && ok; a++) for (const r of [0, HR - 4.5, HR + 4.5]) {
          const x = C[0] + r * Math.cos((a * Math.PI) / 6), z = C[1] + r * Math.sin((a * Math.PI) / 6);
          const g = landHeightXZ(x, z, sd, b);
          if (!(g > -1.5 && g < 2) || Math.abs(nearest(x, z, { i: b }).d) < TOWN_WALL + 4 + streetOut(b)) { ok = false; break; } // (flat, and clear of the street)
        }
        if (ok) hx = { b, o: ho, C, e1: [-tx * turn, -tz * turn], e2: [ux, uz] };
      }
    }
    if (helixCache.size > 2000) helixCache.clear();
    helixCache.set(key, hx);
    return hx;
  };
  // (and nothing built under its deck where the road bends back beneath it, nor in a ramp's turns)
  const underDeck = (x, z, k, clear) => {
    for (let kk = k - 8; kk <= k + 8; kk++) {
      if (!overpassAt(kk)) continue;
      for (const sd of [VAL, MTN]) { const hx = helixAt(kk, sd); if (hx && Math.hypot(x - hx.C[0], z - hx.C[1]) < HR + 4.5 + clear) return true; }
      const b = kk * TOWN_GRID, [ax, , az] = pt(b, -80, 0), [bx, , bz] = pt(b, 80, 0);
      const ex = bx - ax, ez = bz - az, u = THREE.MathUtils.clamp(((x - ax) * ex + (z - az) * ez) / (ex * ex + ez * ez), 0, 1);
      if (Math.hypot(x - ax - ex * u, z - az - ez * u) < clear) return true;
    }
    return false;
  };
  // How near a city's tall middle a place is (0 … 1): one every 300 m or so, to one side of the road.
  const cityUp = (j, o) => { let m = 0; const K = Math.floor(j / 150); for (let q = K - 1; q <= K + 1; q++) { const s = hash(ch('cityMid'), q, 1) < 0.5 ? 1 : -1, dj = (j - q * 150 - 50 - 50 * hash(ch('cityMid'), q, 2)) * DS, d = o - s * (95 + 40 * hash(ch('cityMid'), q, 3)); m = Math.max(m, (0.55 + 0.45 * hash(ch('cityMid'), q, 4)) * Math.exp(-(dj * dj + d * d) / 9800)); } return m; };
  const cornerOff = (b, side) => TOWN_WALL + streetOut(b) + 0.06 + Math.max(townSag(b / TOWN_GRID - 1, side), townSag(b / TOWN_GRID, side));
  // A town plot's footprint: the part of it every depth has (what it builds in), as an
  // oriented box { x, z, yaw, hw, hd }.
  function townBox(t) {
    const [lo, hi] = t.span(-t.d / 2, t.d / 2), [x, z] = t.frame((lo + hi) / 2, 0);
    return { x, z, yaw: t.frame.yaw, hw: (hi - lo) / 2 - 0.05, hd: t.d / 2 - 0.05 };
  }
  // Do two oriented boxes overlap (in xz)? Separating axes: each box's two.
  function boxesOverlap(p, q) {
    const pts = (t) => { const c = Math.cos(t.yaw), s = Math.sin(t.yaw); return [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([u, v]) => [t.x + u * t.hw * c + v * t.hd * s, t.z - u * t.hw * s + v * t.hd * c]); };
    const A = pts(p), B = pts(q);
    for (const poly of [A, B]) for (let k = 0; k < 2; k++) {
      const nx = poly[k + 1][1] - poly[k][1], nz = poly[k][0] - poly[k + 1][0];
      const pa = A.map(([x, z]) => x * nx + z * nz), pb = B.map(([x, z]) => x * nx + z * nz);
      if (Math.max(...pa) <= Math.min(...pb) || Math.max(...pb) <= Math.min(...pa)) return false;
    }
    return true;
  }
  // An old capital's landmark, a pagoda or a castle keep, one a side every 600 m: at the first
  // of four fixed samples, the first of 90, 110, 130, 75 m out where the land is and no road comes near (the
  // fill-in stops short of 65 m). Everything else in the city behind keeps clear of it.
  const lmCache = new Cache();
  // An industrial bay's plant: one on each side every IND_GRID samples, decided from its
  // own number (kind, size, how far back), facing the road. Pure and cached, as the
  // landmarks: drawn by the chunk its sample falls in, listed in footprints() for the audit.
  const IND_GRID = 25, indCache = new Cache();
  const IND_KINDS = [['tank', 0.3], ['column', 0.48], ['plant', 0.66], ['sphere', 0.76], ['stack', 0.88], ['flare', 1]];
  // (row 1: a second row farther back on the sea side's wide apron)
  function industrySite(k, side, row = 0) {
    const key = (k * 2 + (side > 0 ? 1 : 0)) * 2 + row;
    if (indCache.has(key)) return indCache.get(key);
    let site = null;
    if (row && side !== VAL) { indCache.set(key, site); return site; }
    const sk = (side > 0 ? 1 : 0) + row * 2, h = (n) => hash(ch('ind' + n), k, sk);
    const i = k * IND_GRID + Math.round((h(0) - 0.5) * 6);
    if (regionW(i - 15, 'industry') > 0.99 && regionW(i + 15, 'industry') > 0.99 && !tunnelNear(i, 20)) {
      const kind = IND_KINDS.find(([, p]) => h(1) < p)[0], u = h(2);
      const [L, D, H] = kind === 'tank' ? [14 + 8 * u, 14 + 8 * u, 10 + 6 * h(4)] : kind === 'column' ? [14, 14, 22 + 12 * u] : kind === 'plant' ? [24 + 10 * u, 16 + 6 * h(4), 10 + 5 * h(5)]
        : kind === 'sphere' ? [13 + 3 * u, 13 + 3 * u, 18 + 3 * u] : kind === 'stack' ? [6, 6, 45 + 25 * u] : [5, 5, 40 + 15 * u];
      const [from, room] = row ? [55, 45] : [9, 40], off = HALF + from + D / 2 + h(3) * Math.max(0, room - D);
      const [x, , z] = landPt(i, side, off, 0);
      site = { i, side, kind, x, z, yaw: S(i).h, L, D, H, y0: heightAt(i, side, off), k, row };
    }
    if (indCache.size > 4000) indCache.clear();
    indCache.set(key, site);
    return site;
  }
  function oldLandmark(K, side) {
    const key = K * 2 + (side > 0 ? 1 : 0);
    if (lmCache.has(key)) return lmCache.get(key);
    let lm = null;
    const sk = side > 0 ? 1 : 0, kind = hash(ch('oldLmK'), K, sk) < 0.5 ? 'pagoda' : 'castle', w = kind === 'castle' ? 30 : 18, R = Math.hypot(w, w) / 2;
    for (let n = 0; n < 4 && !lm; n++) {
      const j = K * 300 + 2 * Math.floor(hash(ch('oldLm'), K * 4 + n, sk) * 150);
      if (!path.oldOf(S(j).st) || regionW(j, 'town') < 0.99) continue;
      for (const off of [90, 110, 130, 75]) {
      if (lm) break;
      const [x, , z] = landPt(j, side, off, 0), yaw = Math.atan2(-side * Math.cos(S(j).h), side * Math.sin(S(j).h));
      const ys = [[-1, -1], [1, -1], [-1, 1], [1, 1], [0, 0]].map(([a, c]) => landHeightXZ(x + Math.cos(yaw) * a * w / 2 + Math.sin(yaw) * c * w / 2, z - Math.sin(yaw) * a * w / 2 + Math.cos(yaw) * c * w / 2, side, j));
      let ok = Math.min(...ys) >= -2.5;
      for (let q = j - 120; q <= j + 120 && ok; q += 2) if (Math.hypot(S(q).x - x, S(q).z - z) < TOWN_WALL + streetOut(q) + 12 + R) ok = false;
      if (ok) lm = { j, x, z, w, R, yaw, lo: Math.min(...ys), hi: Math.max(...ys), kind };
      }
    }
    if (lmCache.size > 400) lmCache.clear();
    lmCache.set(key, lm);
    return lm;
  }
  function townSite(k, side) {
    const key = k * 2 + (side > 0 ? 1 : 0);
    if (townCache.has(key)) return townCache.get(key);
    let site = null;
    const i0 = k * TOWN_GRID, i1 = i0 + TOWN_GRID, i = i0 + TOWN_GRID / 2, D = TOWN_D;
    let ok = absK(i, 5) < (path.cityOf(S(i).st) ? 1 / 8 : 1 / 30) && !overpassAt(k) && !overpassAt(k + 1);
    for (let j = i0 - 2; j <= i1 + 2 && ok; j++) ok = regionW(j, 'town') > 0.99 && S(j).tun < 0 && S(j).br < 0;
    if (ok) {
      const oL = cornerOff(i0, side), oR = cornerOff(i1, side);
      const FL = xz(pt(i0, side * oL, 0)), FR = xz(pt(i1, side * oR, 0));
      const BL = xz(pt(i0, side * (oL + D), 0)), BR = xz(pt(i1, side * (oR + D), 0));
      // The plot's frame: +z square to the front chord, toward the road; the front at z = D/2.
      let nx = -(FR[1] - FL[1]), nz = FR[0] - FL[0];
      const l = Math.hypot(nx, nz); nx /= l; nz /= l;
      if ((S(i).x - FL[0]) * nx + (S(i).z - FL[1]) * nz < 0) { nx = -nx; nz = -nz; }
      const cx = (FL[0] + FR[0]) / 2 - nx * D / 2, cz = (FL[1] + FR[1]) / 2 - nz * D / 2;
      if (underDeck(cx, cz, k, 19)) ok = false; // (half a plot plus half the deck)
      const yaw = Math.atan2(nx, nz), rx = nz, rz = -nx;
      const at = (lx, lz) => [cx + rx * lx + nx * lz, cz + rz * lx + nz * lz];
      at.yaw = yaw;
      at.local = (x, z) => [(x - cx) * rx + (z - cz) * rz, (x - cx) * nx + (z - cz) * nz];
      // Its two side lines in the frame (e0 at the boundary i0, e1 at i1), front point first.
      let e0 = [at.local(...FL), at.local(...BL)], e1 = [at.local(...FR), at.local(...BR)];
      const lineX = (e, lz) => { const [[x0, z0], [x1, z1]] = e; return x0 + ((x1 - x0) * (z0 - lz)) / (z0 - z1); };
      const [eL, eR] = e0[0][0] < e1[0][0] ? [e0, e1] : [e1, e0];
      // Free width between the sides over lz in [z0, z1]: [lo, hi].
      const span = (z0, z1) => [Math.max(lineX(eL, z0), lineX(eL, z1)), Math.min(lineX(eR, z0), lineX(eR, z1))];
      const [lo, hi] = span(-D / 2, D / 2), wMin = hi - lo;
      // The front must stay behind the wall line all along (the road's edge is short of it).
      for (const f of [0, 0.25, 0.5, 0.75, 1]) {
        const x = FL[0] + (FR[0] - FL[0]) * f, z = FL[1] + (FR[1] - FL[1]) * f;
        const n = nearest(x, z, { i }); if (side * n.d < TOWN_WALL + Math.min(streetOut(n.i), streetOut(n.i + 1)) - 0.05) ok = false;
      }
      if (wMin < 7) ok = false;
      if (ok) {
        const r = random(Math.floor(hash(ch(`town${side}`), k) * 4294967296) | 0);
        const u = r();
        let type = path.oldOf(S(i).st) ? (u < 0.1 ? 'lot' : 'tower') : path.cityOf(S(i).st) ? (u < 0.1 ? 'konbini' : u < 0.16 ? 'lot' : 'tower') : u < 0.13 ? 'konbini' : u < 0.24 ? 'lot' : 'house';
        if (type === 'konbini' && wMin < 12) type = 'house'; // (too pinched on a curve's inside)
        if (type === 'house' && wMin < 9.2) type = 'lot';
        if (type === 'tower' && wMin > 11 && !path.oldOf(S(i).st) && hash(ch('plotPark'), k, side > 0 ? 1 : 0) < 0.055) type = 'park'; // (a pocket park)
        site = {
          i, i0, i1, side, type, d: D, w: Math.max(...[eL[0][0], eL[1][0]].map((x) => -x), eR[0][0], eR[1][0]) * 2,
          offF: Math.min(oL, oR), frame: at, span, lineX, e0, e1, eL, eR,
          pad: landHeightXZ(cx, cz, side, i), seed: r(), town: true,
        };
      }
    }
    // Where the road doubles back (a crank corner), the plots on its inside fan in on each
    // other: one that overlaps any of the plots just before it is left empty.
    if (site) for (let q = 1; q <= 4 && site; q++) { const o = townSite(k - q, side); if (o && boxesOverlap(townBox(site), townBox(o))) site = null; }
    if (townCache.size > 20000) townCache.clear();
    townCache.set(key, site);
    return site;
  }
  // Every plot near sample i on `side`: the hamlet's and the village's houses, a town's plots.
  function plotsNear(i, side) {
    const out = [];
    const k0 = Math.round(i / HOUSE_GRID);
    for (let k = k0 - 1; k <= k0 + 1; k++) { const h = houseSite(k, side); if (h) out.push(h); }
    if (regionW(i, 'town') > 0) {
      const t0 = Math.round(i / TOWN_GRID);
      for (let k = t0 - 2; k <= t0 + 2; k++) { const t = townSite(k, side); if (t) out.push(t); }
    }
    return out;
  }
  // Is (sample i, `off` m out on `side`) on a house plot (house, garden and a margin)?
  function onHousePlot(i, side, off) {
    for (const h of plotsNear(i, side)) {
      if (h.town) { if (i > h.i0 - 0.2 && i < h.i1 + 0.2 && off > h.offF - 0.2 && off < h.offF + h.d + 1) return true; continue; }
      if (Math.abs(i - h.i) * DS < h.w / 2 + 5.3 && off > h.offF - 4 && off < h.offF + h.d + 3) return true;
    }
    return false;
  }
  // ---- small shrines: stone steps up the wooded bank to a hall, a torii at the foot ----
  // Sites on a fixed grid (every SHRINE_GRID samples), each decided from its own number:
  // only on the mountain side where it's a wooded bank (no cliff, town or village), on a
  // gentle stretch, clear of tunnels, bridges, waterfalls and houses.
  const SHRINE_GRID = 150, shrineCache = new Cache();
  function shrineSite(k) {
    if (shrineCache.has(k)) return shrineCache.get(k);
    let site = null;
    const r = random(Math.floor(hash(ch('shrine'), k) * 4294967296) | 0);
    const i = k * SHRINE_GRID + 20 + Math.floor(r() * (SHRINE_GRID - 40));
    if (Math.abs(i) > 60 && r() < 0.45 && style !== 'drift') {
      let ok = absK(i, 9) < 1 / 70 && !tunnelNear(i, 14) && !waterfallNear(i, 12);
      for (let j = i - 9; j <= i + 9 && ok; j++) ok = !isCliff(j, MTN) && regionW(j, 'town') === 0 && regionW(j, 'village') === 0 && regionW(j, 'port') === 0 && regionW(j, 'causeway') === 0 && regionW(j, 'industry') === 0 && regionW(j, 'tea') === 0 && regionW(j, 'freeway') === 0 && abroad(j) === 0;
      if (ok) for (const h of plotsNear(i, MTN)) if (Math.abs(h.i - i) < 16) ok = false;
      if (ok) {
        const a = landPt(i, MTN, HALF + 2.3, 0), b = landPt(i, MTN, HALF + 14, 0);
        // The torii's lintel ends and the lanterns and jizo either side stay outside the rail
        // line, on a bend too (checked against each one's nearest road).
        let ux = b[0] - a[0], uz = b[2] - a[2];
        const ul = Math.hypot(ux, uz); ux /= ul; uz /= ul;
        for (const [off, half] of [[HALF + 2.3, 2.2], [HALF + 2.9, 2.2], [HALF + 3.4, 2.95]]) for (const f of [-half, half]) {
          const q = landPt(i, MTN, off, 0), x = q[0] + uz * f, z = q[2] - ux * f, hh = nearest(x, z, { i });
          if (-hh.d < limit(hh.i, MTN) + 0.3) ok = false;
        }
        if (ok) site = { i, foot: [a[0], a[2]], top: [b[0], b[2]], seed: r() };
      }
    }
    if (shrineCache.size > 4000) shrineCache.clear();
    shrineCache.set(k, site);
    return site;
  }
  const shrineNear = (i, span) => {
    for (let k = Math.floor((i - span) / SHRINE_GRID); k <= Math.floor((i + span) / SHRINE_GRID); k++) {
      const s = shrineSite(k);
      if (s && Math.abs(s.i - i) <= span) return s;
    }
    return null;
  };
  // Level crossings (踏切): a single line across a village's paddies, straight across the
  // road, out of a tunnel through a low hill on one side and into another on the other
  // (so only the stretch between the portals is ever built). One at most every RAIL_GRID
  // samples, on a straight, level-ish piece of village road clear of lay-bys and tunnels.
  // The trains themselves run in railway.js.
  const RAIL_GRID = 600, RAIL_P = 30, railCache = new Cache(); // RAIL_P: the portals, m out from the centre line
  function railSite(k) {
    if (railCache.has(k)) return railCache.get(k);
    let site = null;
    const r = random(Math.floor(hash(ch('rail'), k) * 4294967296) | 0);
    for (let n = 0; n < 12 && !site; n++) {
      const i = k * RAIL_GRID + 40 + Math.floor(r() * (RAIL_GRID - 80));
      if (Math.abs(i) > 120 && style !== 'drift') {
        let ok = absK(i, 12) < 1 / 140 && !tunnelNear(i, 40) && !waterfallNear(i, 30);
        for (let j = i - 30; j <= i + 30 && ok; j += 2) ok = regionW(j, 'village') > 0.99 && S(j).lay === 0;
        if (ok) {
          const p = S(i);
          site = { i, x: p.x, z: p.z, nx: Math.cos(p.h), nz: -Math.sin(p.h), tx: Math.sin(p.h), tz: Math.cos(p.h), P: RAIL_P };
        }
      }
    }
    if (railCache.size > 4000) railCache.clear();
    railCache.set(k, site);
    return site;
  }
  const railNear = (i, span) => {
    for (let k = Math.floor((i - span) / RAIL_GRID); k <= Math.floor((i + span) / RAIL_GRID); k++) {
      const s = railSite(k);
      if (s && Math.abs(s.i - i) <= span) return s;
    }
    return null;
  };
  // (paint.js: the lines and words on the road)
  const paintOf = (G, pt, asphalt) => createPaint({ memory, S: G, DS, HALF, VAL, path, regionW, eng: abroad, azur: (i) => Math.max(azur(i), greek(i)), gold: (i) => regionW(i, 'ruins') > 0.99 && delphi.own(i) && delphi.old(i) > 0.2, dirtW, absK, pt, tunnelNear, railNear, asphalt, hash, ch, noise, gone: dirt.gone }), paint = paintOf(SA, ptA, asphalt), paintB = paintOf(SB, ptB, asphaltB);
  const forks = createForks({ S, path, DS, HALF, TW: TUNNEL_W, VAL, MTN, ptA, ptB, asphaltB, paintB, straw, colour: coast.colour, noise, hash, ch, eng: abroad, greek, azur, toon: (o) => addCut(toon(o)), canvasSign, yawAt: (i) => S(i).h }); // (fork.js)
  const crest = createCrestWalls({ S, HALF, VAL, MTN, jumps, limit, pt, eng: abroad, regionW, hash, ch, toon: (o) => addCut(toon(o)), canvasSign, tunnelNear, heightAt, MESH, hellas }); // (crestwall.js)
  const avenue = createAvenue({ S, path, DS, HALF, VAL, MTN, pt, wideAt, hash, ch, deckAt: (i) => overpassAt(Math.round(i / TOWN_GRID)), drives: (i, side) => { const k = Math.floor(i / TOWN_GRID), out = []; for (let q = k - 1; q <= k + 1; q++) { const s = townSite(q, side); if (s && (s.type === 'konbini' || s.type === 'lot')) out.push({ i: s.i, half: s.type === 'konbini' ? 2 : 1 }); } return out; }, toon: (o) => addCut(toon(o)), basic: (o) => new THREE.MeshBasicMaterial(o), canvasSign }); // (avenue.js)
  const wide = createWide({ S, path, DS, HALF, VAL, MTN, pt, wideAt, noise, hash, ch, avenue }); // (wide.js)
  const freeway = createFreeway({ S, path, DS, VAL, MTN, pt, nearest, landHeightXZ, hash, ch, halfAt: (i) => wideAt(i)?.half ?? HALF, toon: (o) => addCut(toon(o)), canvasSign, basic: (o) => new THREE.MeshBasicMaterial(o) }); // (freeway.js)
  const crossroads = createCrossroads({ S, path, DS, HALF, TW: TUNNEL_W, VAL, MTN, J: CROSS_J, R: CROSS_FILLET, ptA, ptB, asphalt, asphaltB, paintB, noise, hash, ch, eng: abroad, greek, azur, toon: (o) => addCut(toon(o)), canvasSign, nameOf: (f) => api.regionAt(f.X * DS)?.name }); // (crossroad.js)
  asphalt.verges((i) => verge.own(i, MTN) > 0 && verge.kind(i, MTN) === 'gutter');
  // (kerbs.js: red and white round the inside of a hairpin; slim beside a gutter's slot)
  const kerbs = createKerbs({ S, DS, HALF, VAL, path, dirtW, pt, hash, ch, slim: (i, side) => isCliff(i, side) || isCliff(i + 1, side) || (side === MTN && (woodedBank(i) || woodedBank(i + 1))) || verge.kind(i, side) === 'gutter' });
  // Hairpins (a bend tight enough for a curve mirror) are numbered from the start line,
  // each way: No.1, No.2, … as on the old passes.
  const hairStart = (b) => Math.abs(S(b).k) > 1 / 38 && Math.abs(S(b - 1).k) <= 1 / 38 && absK(b + 6, 6) > 1 / 26;
  const hairs = { up: [], down: [], upTo: 0, downTo: -1 };
  function hairpinNo(b) {
    if (b >= 0) { while (hairs.upTo <= b) { if (hairStart(hairs.upTo)) hairs.up.push(hairs.upTo); hairs.upTo++; } return hairs.up.indexOf(b) + 1; }
    while (hairs.downTo >= b) { if (hairStart(hairs.downTo)) hairs.down.push(hairs.downTo); hairs.downTo--; }
    return hairs.down.indexOf(b) + 1;
  }
  // The hairpin kerb beside sample i on that side, { sec } or null; and all the shapes a wheel meets there (edge.js).
  const hairKerbs = new Cache();
  function hairKerb(i, side) {
    const key = i * 2 + (side > 0 ? 1 : 0); let v = hairKerbs.get(key);
    if (v === undefined) {
      v = null; const tight = (j) => Math.abs(S(j).k) > 1 / 38;
      if (tight(i) || tight(i - 1)) {
        let b = tight(i) ? i : i - 1, e = b; while (tight(b - 1) && i - b < 125) b--;
        if (hairStart(b) && abroad(b) <= 0.5) { while (tight(e) && e - b < 120) e++; const turn = Math.sign(S(b + 3).k) || 1; if (turn === side) for (const r of kerbs.runs(b, e, turn)) if (i >= r.from && i < r.to) v = { sec: kerbs.section(r.from, r.to, turn) }; }
      }
      if (hairKerbs.size > 4000) hairKerbs.clear(); hairKerbs.set(key, v);
    }
    return v;
  }
  const edge = createEdge({ S, HALF, VAL, TUNNEL_W, verge, pave, front, quay, kerbs, hairKerb, bridgeAt: (i) => { const n = S(i).br, b = path.bridges[n]; return b ? { a: b.a, b: b.b, kind: bridgework.kindOf(n) } : null; } });
  // A gable roof (kirizuma): two slopes meeting at a ridge along x, flat triangular ends;
  // eaves w x d plus overhang o, ridge rh above.
  function gableRoof(w, d, o, rh) {
    const ex = w / 2 + o, ez = d / 2 + o;
    const A = [-ex, 0, ez], B = [ex, 0, ez], C = [ex, 0, -ez], Dd = [-ex, 0, -ez], R0 = [-ex, rh, 0], R1 = [ex, rh, 0];
    const tris = [A, B, R1, A, R1, R0, C, Dd, R0, C, R0, R1, B, C, R1, Dd, A, R0, A, Dd, C, A, C, B];
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(tris.flat(), 3));
    return g;
  }
  // A hipped roof: eaves w x d (plus overhang o all round) at y = 0, ridge rh above.

  function* buildDetail(c) {
    const i0 = c * C, i1 = i0 + C;
    S(i1 + 200); S(i0 - 200);
    const rand = chunkRand('detail', c);
    const tone = (hex, amount) => new THREE.Color(hex).multiplyScalar(1 + (rand() - 0.5) * amount);
    const pick = (arr) => arr[Math.floor(rand() * arr.length)];
    const g = new THREE.Group();
    const own = [];
    const props = new Props();
    const petals = new Tris();
    const signs = new THREE.Group();
    const addSign = (mat, w, h, x, y, z, yaw, roll = 0) => {
      const m = new THREE.Mesh(GEO.sign, mat);
      m.scale.set(w, h, 1);
      m.position.set(x, y, z);
      m.rotation.y = yaw; m.rotation.z = roll;
      m.castShadow = true;
      signs.add(m);
    };
    yield;
    // A sign on a post: its face a little in front of the post, so the post never shows
    // across it (only behind, from the back).
    const postSign = (mat, w, h, x, y, z, yaw) => addSign(mat, w, h, x + Math.sin(yaw) * 0.07, y, z + Math.cos(yaw) * 0.07, yaw);
    const yawAt = (i) => { const [tx, tz] = tangent(i); return Math.atan2(tx, tz); };
    yield;

    yield;
    // The guardrail along the open sides (not under a cliff; roadside.js): a pressed beam on posts every 4 m, reflectors
    // over it, closer together the tighter the bend: white on the driver's left, orange on his right.
    const K = roadside.kit((x, y, z) => liftRigidY(x, y, z));
    const railOn = (i, side) => { // is there a rail from sample i to the next?
      const j = i + 1; if (S(i).cx || S(j).cx) return false; // (crossroad.js)
      if (S(i).wk === 'freeway' || S(j).wk === 'freeway') return false; // (its walls: wide.js)
      if (S(i).tun >= 0 || S(j).tun >= 0 || (S(i).br >= 0 && S(j).br >= 0)) return false; // (a bridge has its own parapet)
      if (inTown(i) || inTown(j)) return false; // (a town has its walls)
      if (abroad(i) > 0.5 || abroad(j) > 0.5) return false; // (England: its walls and railings, england.js)
      if (regionW(i, 'forest') > 0.5 || regionW(j, 'forest') > 0.5) return false; // (a forest track: the trees are its edge)
      if (railNear(i, 4)) return false; // (a level crossing: the gates instead)
      if (S(i).br >= 0) return !isCliff(j, side);
      if (S(j).br >= 0) return !isCliff(i, side);
      return !(isCliff(i, side) || isCliff(j, side) || (side === MTN && shrineNear(i, 1)) || (side === VAL && waterfallNear(i, 3))); // (gaps for a shrine's steps and the stream crossing's parapet)
    };
    for (const side of [VAL, MTN]) for (let i = i0; i < i1; i++) {
      if (!railOn(i, side)) continue;
      const j = i + 1, q = (k) => { const h = S(k).h; return { p: pt(k, side * (S(k).br >= 0 ? BRIDGE_RAIL - 0.05 : limit(k, side) + 0.14), 0), n: [-Math.cos(h) * side, Math.sin(h) * side] }; }, a = q(i), b = q(j);
      const zinc = hash(ch('railKind'), Math.floor(i / 260)) < 0.25, old = hash(ch('railAge'), Math.floor(i / 11), side) < 0.24, tone_ = zinc ? 'zinc' : old ? 'old' : 'white';
      K.rail(a, b, tone_, 0.96 + 0.05 * hash(ch('railTone'), i >> 1, side));
      if (i % 2 === 0 && S(i).br < 0) K.post(a, zinc ? 0x969b99 : 0xa9aeab);
      const R = 1 / Math.max(1e-4, Math.abs(S(i).k)), step = R < 50 ? 2 : R < 110 ? 4 : R < 300 ? 8 : 16;
      if (i % step === 0 && S(i).br < 0) K.reflector(a, side === VAL ? 0xfff6e2 : 0xff8a1c);
      const free = (k) => S(k).tun < 0 && S(k).br < 0; // (at a portal or a bridge it just stops against it)
      if (!railOn(i - 1, side) && free(i) && free(i - 1)) { const d = [a.p[0] - b.p[0], a.p[2] - b.p[2]], l = Math.hypot(...d); K.railEnd(a, [d[0] / l, d[1] / l], tone_, side === VAL); }
      if (!railOn(j, side) && free(j) && free(j + 1)) { const d = [b.p[0] - a.p[0], b.p[2] - a.p[2]], l = Math.hypot(...d); K.railEnd(b, [d[0] / l, d[1] / l], tone_, side === MTN); }
    }
    yield;
    // Scrub round the edge of the concrete lattices (lattice.js).
    for (const side of [MTN, VAL]) for (const { p: [x, y, z], r: R, h } of lattice.dress(i0, i1, side))
      props.add(GEO.blossom, new THREE.Color([0x3f6b35, 0x4d7a3a, 0x355e30, 0x5a8540][Math.floor(h * 4)]).multiplyScalar(0.94 + 0.12 * h).getHex(), x, y, z, h * 40, new THREE.Vector3(R * (1 + h * 0.4), R * 0.72, R));
    yield;
    // Rockfall netting over some of the bare rock (net.js).
    for (const side of [MTN, VAL]) {
      const n = nets.build(i0, i1, side, { props, leaves: petals });
      if (!n) continue;
      const geo = new THREE.BufferGeometry();
      geo.setAttribute('position', new THREE.Float32BufferAttribute(n.pos, 3));
      geo.setAttribute('uv', new THREE.Float32BufferAttribute(n.uv, 2));
      geo.setAttribute('color', new THREE.Float32BufferAttribute(n.color, 3));
      geo.computeVertexNormals();
      const net = new THREE.Mesh(geo, netMat), ropes = new THREE.Mesh(n.ropes.geometry(), ropeMat);
      net.receiveShadow = ropes.receiveShadow = true;
      g.add(net, ropes);
    }
    yield;
    // On the bare rock (cliff.js): green in its clefts and over its edge, rubble at its foot.
    for (const side of [MTN, VAL]) for (const q of cliffs.dress(i0, i1, side)) {
      const [x, y, z] = q.p, R = q.r;
      if (q.kind === 'leaf') props.add(GEO.blossom, new THREE.Color([0x3f6b35, 0x4d7a3a, 0x355e30, 0x5a8540][Math.floor(q.h * 4)]).multiplyScalar(0.94 + 0.12 * q.h).getHex(), x, y, z, q.h * 40, new THREE.Vector3(R * (1 + q.h * 0.4), R * 0.72, R));
      else props.add(GEO.rock, COL.rock[Math.floor(q.h * 4)], x, y, z, q.h * 40, new THREE.Vector3(R * 1.2, R * 0.75, R), (q.h - 0.5) * 0.7);
    }
    yield;
    // Utility poles on the valley side every 36 m, wires to the one before.
    const poleTops = (i) => {
      if (tunnelNear(i, 6) || S(i).lay > 0 || S(i).wk || regionW(i, 'forest') > 0.5 || regionW(i, 'freeway') > 0 || railNear(i, 8)) return null; // (no power line out in the forest)
      if (regionW(i, 'boulevard') > 0.3 || regionW(i, 'shore') > 0.3 || regionW(i, 'downs') > 0.3 || regionW(i, 'gorge') > 0.3 || regionW(i, 'mill') > 0.3 || regionW(i, 'holloway') > 0.3 || regionW(i, 'cove') > 0.3 || regionW(i, 'market') > 0.3 || regionW(i, 'lake') > 0.3 || regionW(i, 'corniche') > 0.3 || regionW(i, 'perche') > 0.3 || regionW(i, 'rim') > 0.3 || regionW(i, 'mani') > 0.3 || regionW(i, 'pillars') > 0.3 || regionW(i, 'ruins') > 0.3 || regionW(i, 'slate') > 0.3 || regionW(i, 'olives') > 0.3 || regionW(i, 'stavri') > 0.3 || regionW(i, 'vignes') > 0.3 || regionW(i, 'croisee') > 0.3 || regionW(i, 'clue') > 0.3 || regionW(i, 'firs') > 0.3 || regionW(i, 'alpe') > 0.3) return null; // (England's towns and sea front: cables underground)
      const side = !isCliff(i, VAL) ? VAL : !isCliff(i, MTN) ? MTN : 0;
      if (!side) return null;
      const off = inTown(i) ? TOWN_WALL - 0.55 : limit(i, side) + (regionW(i, 'causeway') > 0.5 ? 0.85 : 1.3); // (a causeway: on its narrow crown; in a town: on the pavement, before the walls)
      const [x, , z] = pt(i, side * off, 0);
      const y0 = heightAt(i, side, off) - 0.3;
      const yaw = yawAt(i) + Math.PI / 2;
      const g = (q) => hash(ch('poleLean'), i, q) - 0.5;
      return { x, z, y0, yaw, toward: -side, lean: [g(0) * 0.4, g(1) * 0.4], arms: abroad(i) > 0.5 ? [-0.5, 0.5] : [-0.45, 0.3, 1.05] };
    };
    yield;
    // In a town they come every 18 m and carry more: a second, lower arm with the
    // low-voltage and phone lines sagging between, a transformer drum on some.
    const polesAt = [];
    const isPole = (j) => ((j % 18) + 18) % 18 === 0 || (inTown(j) && ((j % 9) + 9) % 9 === 0);
    // (a wire hangs between its poles' own lifted tops, never from the ground under it, which off a causeway is the sea bed)
    for (let i = i0 + ((9 - (i0 % 9)) % 9); i < i1; i += 9) {
      if (!isPole(i)) continue;
      const p = poleTops(i);
      if (!p) continue;
      const wood = abroad(i) > 0.5, town = inTown(i); // (England's: creosoted timber)
      polesAt.push([p.x, p.z]);
      K.pole(p, { wood, town, drum: !wood && hash(ch('transformer'), i) < (town ? 0.4 : 0.12), sleeve: town || hash(ch('sleeve'), i) < 0.7 });
      const pj = isPole(i - 9) ? i - 9 : i - 18, prev = poleTops(pj);
      if (!prev) continue;
      const A = K.hang(prev), B = K.hang(p), up = (q, v) => [v[0], liftRigidY(q.x, v[1], q.z), v[2]], n = Math.min(A.thin.length, B.thin.length), span = Math.hypot(p.x - prev.x, p.z - prev.z) / 36;
      for (let k = 0; k < n; k++) K.wire(up(prev, A.thin[k]), up(p, B.thin[k]), 0.38 * span * span + 0.04 * k, 0.017);
      if (wood) continue;
      K.wire(up(prev, A.phone), up(p, B.phone), 0.6 * span * span, 0.026); // the phone cable, thick and black
      if (town && inTown(pj)) for (const k of [0, 1]) K.wire(up(prev, A.low[k]), up(p, B.low[k]), 0.35 * span, 0.022);
    }

    yield;
    // Signs: yellow curve warnings before the tight bends, chevrons round them, curve
    // mirrors at the blind ones, speed limits after the start and tunnels.
    // Every post goes where it's clear: searched along the road near where it's wanted
    // (and on either side) for a stretch with no tunnel mouth or bridge, waterfall
    // crossing, lay-by, house plot, utility pole or other sign, standing on the ground
    // there; against a cliff only if nothing else will do (then in the gutter, under the
    // rock face). Trees keep clear of the posts (nearHouse).
    const postAt = [], boardAt = polesAt; // (boardAt: trees keep off these too, at less distance)
    const poleNear = (j) => { if (inTown(j)) { const m = ((j % 9) + 9) % 9; return m <= 2 || m >= 7; } const m = ((j % 18) + 18) % 18; return m <= 2 || m >= 16; };
    let postEng = false; // (England's roadside has none of Japan's posts: only its own lamps)
    function postSpot(i, prefer, out, order, cliffOk = true, margin = 1) {
      for (const pass of cliffOk ? [0, 1] : [0]) for (const d of order) for (const side of [prefer, -prefer]) {
        const j = i + d;
        if (tunnelNear(j, 6) || waterfallNear(j, COVE_REACH) || railNear(j, 6) || poleNear(j) || (side === MTN && shrineNear(j, 6))) continue;
        if (!postEng && abroad(j) > 0.5) continue;
        if (side === VAL && (S(j - 3).lay > 0 || S(j).lay > 0 || S(j + 3).lay > 0)) continue;
        const cliff = isCliff(j - 1, side) || isCliff(j, side) || isCliff(j + 1, side);
        if (cliff !== (pass === 1)) continue;
        const off = cliff ? HALF + 0.85 : limit(j, side) + out;
        if (onHousePlot(j, side, off + margin)) continue;
        const [x, , z] = pt(j, side * off, 0);
        if (postAt.some((q) => Math.hypot(q[0] - x, q[1] - z) < 4)) continue;
        postAt.push([x, z]);
        return { j, side, x, z, y: cliff ? -0.1 : heightAt(j, side, off) };
      }
      return null;
    }
    const BEFORE = [0, -1, -2, -3, -4, -5, -6, -7, -8, -10, -12, 1, 2, 3];
    const AROUND = [0, -1, 1, -2, 2, -3, 3, -4, 4, -6, 6, -8, 8];
    for (let b = i0; b < i1; b++) {
      if (!(Math.abs(S(b).k) > 1 / 38 && Math.abs(S(b - 1).k) <= 1 / 38)) continue;
      let end = b;
      while (Math.abs(S(end).k) > 1 / 38 && end - b < 120) end++;
      const turn = Math.sign(S(b + 3).k) || 1; // + left
      const outside = -turn;
      const w = postSpot(b - 22, VAL, 0.7, BEFORE);
      if (w) {
        K.diamond(w.x, w.y, w.z, yawAt(w.j) + Math.PI, turn > 0);
      }
      // Chevron boards round the outside, black on yellow, one every 12 m on its own post just over the rail (at a cliff's
      // foot at the gutter's back lip, on a bridge outside its parapet), each turned to the cars still some way back.
      const toward = (x, z, j) => { const [ax, , az] = pt(j, 0, 0); return Math.atan2(ax - x, az - z); };
      for (let k = b; k <= end + 2; k += 6) {
        if (tunnelNear(k, 1) && S(k).br < 0) continue;
        if (S(k).tun >= 0 || waterfallNear(k, 4)) continue;
        const cliff = S(k).br < 0 && isCliff(k, outside), off = S(k).br >= 0 ? BRIDGE_RAIL + 0.14 : cliff ? HALF + 0.98 : limit(k, outside) + 0.42, [x, , z] = pt(k, outside * off, 0);
        if (postAt.some((q) => Math.hypot(q[0] - x, q[1] - z) < 1.1)) continue;
        const h = (q) => hash(ch('chevron'), k, q);
        boardAt.push([x, z]);
        K.board(x, cliff || S(k).br >= 0 ? 0 : heightAt(k, outside, off), z, toward(x, z, k - 16) + (h(0) - 0.5) * 0.12, turn > 0, { low: cliff ? 1.05 : 1.12 - Math.min(0, cliff || S(k).br >= 0 ? 0 : heightAt(k, outside, off)), tilt: h(1) < 0.2 ? (h(2) - 0.5) * 0.14 : 0, age: h(3) < 0.2 ? 1 : 0, gb: eng(k) > 0.5, fr: azur(k) > 0.5 });
      }
      if (absK(b + 6, 6) > 1 / 26) {
        const sp = postSpot(Math.round((b + end) / 2), outside, 0.6, AROUND);
        if (sp) {
          const { x, y, z } = sp, h = (q) => hash(ch('mirror'), sp.j, q), a = toward(x, z, sp.j - 15), c = toward(x, z, sp.j + 15), half = Math.atan2(Math.sin(a) + Math.sin(c), Math.cos(a) + Math.cos(c));
          let total = 0; for (let k = b; k < end; k++) total += Math.abs(S(k).k) * DS; // (a hairpin has two)
          const twist = (q) => q + 0.5 * Math.atan2(Math.sin(half - q), Math.cos(half - q)); // (a mirror looks half way between the car and what it shows)
          K.mirror(x, y, z, total > 1.9 ? [twist(a), twist(c)] : [half], h, turn);
        }
      }
      if (hairStart(b) && abroad(b) <= 0.5) { // (Japan's hairpin dressing: none on an English pass)
        // Its number on a plate before it, and red-and-white kerbs round its inside.
        const no = hairpinNo(b);
        // (clear of every curve mirror, a neighbouring chunk's too: each stands mid-bend)
        const mirrorNear = (j) => { for (let bb = j - 130; bb <= j + 12; bb++) { if (!(Math.abs(S(bb).k) > 1 / 38 && Math.abs(S(bb - 1).k) <= 1 / 38) || absK(bb + 6, 6) <= 1 / 26) continue; let e = bb; while (Math.abs(S(e).k) > 1 / 38 && e - bb < 120) e++; if (Math.abs(Math.round((bb + e) / 2) - j) <= 7) return true; } return false; };
        const hp = postSpot(b - 9, VAL, 0.7, [0, -1, 1, -2, 2, -3, 3, -4, 4, -6, 5, -8, -10, -12, -14, -16].filter((d) => !mirrorNear(b - 9 + d)));
        if (hp && no > 0) {
          const face = yawAt(hp.j) + Math.PI;
          K.at(hp.x, hp.z, () => { K.stem(hp.x, hp.y, hp.z, 2.6); K.box(hp.x + Math.sin(face) * 0.055, hp.y + 2.3, hp.z + Math.cos(face) * 0.055, face, 0.78, 0.78, 0.025, 0x9ea3a3); });
          addSign(hairpinPlate(no, Math.round(elevation(hp.z) - SEA)), 0.76, 0.76, hp.x + Math.sin(face) * 0.075, hp.y + 2.3, hp.z + Math.cos(face) * 0.075, face);
        }
        const kerb = kerbs.build(b, end, turn); // (kerbs.js)
        if (kerb) { const m = new THREE.Mesh(kerb.geometry(), propMat); m.receiveShadow = true; g.add(m); }
      }
    }
    for (const i of [12, ...path.tunnels.map((t) => t.b + 8)]) {
      if (i < i0 || i >= i1) continue;
      const sp = postSpot(i, VAL, 0.7, [0, 1, 2, 3, 4, 5, 6, 8, 10, 12, 14]);
      if (!sp) continue;
      K.disc(sp.x, sp.y, sp.z, yawAt(sp.j) + Math.PI, hash(ch('limitPair'), i) < 0.35 ? ['limit', 'nopass'] : ['limit']);
    }
    yield;
    // Kilometre stakes (kiro-posuto): a low yellow three-sided post every kilometre on the valley side, its number down both
    // front faces, and a stub every 100 m between.
    for (let i = i0 + ((((50 - i0) % 50) + 50) % 50); i < i1; i += 50) {
      if (i === 0 || abroad(i) > 0.5) continue;
      if (i % 500) { if (railOn(i, VAL) && S(i).br < 0) { const [x, , z] = pt(i, VAL * (limit(i, VAL) - 0.16), 0); K.stub(x, 0, z); } continue; }
      const sp = postSpot(i, VAL, 0.3, AROUND);
      if (sp) K.stake(sp.x, Math.max(sp.y, sp.side === VAL ? 0 : sp.y), sp.z, yawAt(sp.j) + Math.PI, Math.round(Math.abs(i) * DS / 1000));
    }
    yield;
    // Street lights, on at dusk (climate.js): every ~44 m a grey pole behind the rail, its
    // arm reaching out over the road's edge with the lamp head on the end; on the mountain
    // side where it can be (the utility poles keep to the valley side, and their wires
    // run well above the lamps on it). Each stands only where it's clear (postSpot: no
    // tunnel mouth, bridge, waterfall, lay-by, house plot, utility pole or sign near), never
    // against a cliff (boulders come down at its foot), and the trees planted after it
    // keep clear of its pole and its head (postAt). The nearest few really light the road
    // (lightLamps).
    const LAMP_EVERY = 22, LAMP_H = 7.6, ARM = 2.0;
    const lamps = [], lensGeos = [], poolGeos = [], coneGeos = [], glares = []; // (glares: lamps.js glareCards)
    const townGeos = { lens: [], pool: [], cone: [] }; // (the sodium ones)
    const lampSegs = []; // pole foot → lamp head, for the trees to keep clear of
    const ED = docks.kit(); // (England's things: english.js, built into this)
    const carsHere = []; // cars parked (parked.js): [list, already where they stand?]
    for (let i = i0 + ((((7 - i0) % (LAMP_EVERY / 2)) + LAMP_EVERY / 2) % (LAMP_EVERY / 2)); i < i1; i += LAMP_EVERY / 2) {
      if (regionW(i, 'forest') > 0.5 || regionW(i, 'freeway') > 0 || S(i).wk) continue; // (no street lights on a forest track; a freeway's own: freeway.js)
      // England: Victorian lamp columns along a boulevard's pavement and the sea front's
      // promenade (gas-warm, twice as many), none out on its moors and lanes.
      const vic = regionW(i, 'boulevard') > 0.5 || engW(i, 'shore') > 0.5 || mill.lit(i);
      if (abroad(i) > 0.5 && !vic) continue;
      const town = vic || inTown(i) || regionW(i, 'harbour') > 0.5 || regionW(i, 'port') > 0.5 || regionW(i, 'industry') > 0.5; // (sodium by the water too)
      if (!town && ((i - 7) % LAMP_EVERY + LAMP_EVERY) % LAMP_EVERY !== 0) continue; // (twice as many in a town)
      // On a pass they are few, with real dark between: at a bend, a tunnel's mouth, a bridge, a lay-by, a crossing, a hamlet.
      if (!town && !(absK(i, 9) > 1 / 60 || tunnelNear(i, 16) || regionW(i, 'village') > 0 || railNear(i, 18) || shrineNear(i, 10) || [-12, 0, 12].some((d) => S(i + d).br >= 0 || S(i + d).lay > 0))) continue;
      // (kept off the chunk's ends: the next chunk's trees can't see it)
      postEng = vic;
      const seaFront = vic && regionW(i, 'shore') > 0.5; // (on the promenade, by its railings; a boulevard's at the pavement's edge: both beyond the barrier)
      const sp = postSpot(i, seaFront ? VAL : MTN, seaFront ? 3.5 : vic ? 0.5 : town ? -0.45 : 0.75, [0, 1, -1, 2, -2, 3, -3].filter((d) => i + d >= i0 + 5 && i + d <= i1 - 6), false, town ? 0.25 : 1);
      postEng = false;
      if (!sp) continue;
      const c0 = S(sp.j), ix = -Math.cos(c0.h) * sp.side, iz = Math.sin(c0.h) * sp.side; // toward the road
      const [tx, tz] = tangent(sp.j);
      const yaw = Math.atan2(ix, iz);
      const LH = vic ? 4.9 : LAMP_H, AR = vic ? -0.2 : ARM; // (a column's lantern sits on top of it)
      const foot = sp.y - 0.3, hx = sp.x + ix * AR, hz = sp.z + iz * AR;
      if (vic) { // a cast-iron column: fluted base, slim shaft, crosspiece, lantern and finial
        const ci = regionW(i, 'shore') > 0.5 ? 0x2a6468 : 0x1c1e20; // (seaside green; black in town)
        ED.place(sp.x, foot + 0.02, sp.z, yaw); englishKit(ED).column(LH - 0.05 - foot, { hex: ci, two: seaFront });
      } else {
        K.lamp(sp.x, foot, sp.z, ix, iz, LAMP_H, AR);
      }
      const lens = new THREE.BoxGeometry(0.28, 0.03, 0.6);
      lens.rotateY(yaw); lens.translate(hx + ix * 0.2, LH - 0.03, hz + iz * 0.2);
      if (!vic) (town ? townGeos.lens : lensGeos).push(lens); // (a column's lantern lights up itself)
      // the pool on the road under it (kept on the asphalt), and the cone down to it
      const out = Math.hypot(sp.x - c0.x, sp.z - c0.z), lat = Math.max(0, HALF - 2.4);
      const cx = sp.x + ix * (out - lat), cz = sp.z + iz * (out - lat);
      (town ? townGeos.pool : poolGeos).push(poolGeometry([cx, 0.04, cz], [tx * (vic ? 5.5 : 10.5), 0, tz * (vic ? 5.5 : 10.5)], [ix * (vic ? 2.4 : 3.1), 0, iz * (vic ? 2.4 : 3.1)], 1));
      (town ? townGeos.cone : coneGeos).push(beamGeometry([hx + ix * 0.9, 0.05, hz + iz * 0.9], [hx + ix * 0.2, LH - 0.1, hz + iz * 0.2], 2.6, 0.2, 1));
      postAt.push([hx, hz]); // (the trees keep clear of the head too)
      lampSegs.push([sp.x, sp.z, hx + ix * 0.4, hz + iz * 0.4]);
      if (vic) for (const s of seaFront ? [-1, 1] : [0]) glares.push([sp.x + tx * s * 0.58, LH - (seaFront ? 0.25 : 0.07), sp.z + tz * s * 0.58, 1.7, 1.7, 0xffc873, 0, sp.x, sp.z]); else glares.push([hx + ix * 0.2, LH - 0.08, hz + iz * 0.2, 2.6, 2.2, town ? 0xffa23e : 0xdcebff, 0.25]);
      lamps.push({ i: sp.j, x: hx + ix * 0.2, z: hz + iz * 0.2, y: LH - 0.25, sodium: town });
    }
    for (const p of front.lamps(i0, i1)) { // (the Riviera's sea front: three globes on a white post)
      const { x, z, ix, iz } = p, H = 6.4, [tx, tz] = tangent(p.i), o = 1.5 + 2.2; frontWorks(ED, front).lamp(p, H);
      poolGeos.push(poolGeometry([x + ix * o, 0.04, z + iz * o], [tx * 8, 0, tz * 8], [ix * 2.9, 0, iz * 2.9], 1)); coneGeos.push(beamGeometry([x + ix * 1.2, 0.05, z + iz * 1.2], [x, H - 0.2, z], 2.4, 0.3, 1));
      for (const [u, v] of [[-0.62, -0.5], [0.62, -0.5], [0, 0.05]]) glares.push([x + Math.cos(p.yaw) * u, H + v, z - Math.sin(p.yaw) * u, 1.5, 1.5, 0xfff0cc, 0, x, z]);
      lamps.push({ i: p.i, x, z, y: H - 0.2, sodium: false }); lampSegs.push([x, z, x + ix * 0.3, z + iz * 0.3]);
    }
    for (const p of quay.lamps(i0, i1)) { // (Greece's: an iron post with three lanterns)
      const { x, z, ix, iz } = p, [tx, tz] = tangent(p.i), o = p.o ?? 1.35 + 2.2, [ra, rb] = p.r ?? [8, 2.9], W = quayWorks(ED, quay), H = W.LAMP; W.lamp(p);
      townGeos.pool.push(poolGeometry([x + ix * o, p.py ?? 0.04, z + iz * o], [tx * ra, 0, tz * ra], [ix * rb, 0, iz * rb], 1)); townGeos.cone.push(beamGeometry([x + ix * 1.2, 0.05, z + iz * 1.2], [x, H - 0.2, z], 2.4, 0.3, 1));
      for (const [u, v] of W.LANTERNS) glares.push([x + Math.cos(p.yaw) * u, H + v, z - Math.sin(p.yaw) * u, 1.5, 1.5, 0xffc873, 0, x, z]);
      lamps.push({ i: p.i, x, z, y: H - 0.2, sodium: true }); lampSegs.push([x, z, x + ix * 0.3, z + iz * 0.3]);
    }
    for (const [x, y, z, ix = -0.25, iz = -0.97, wood] of [...forks.lamps(i0, i1), ...crossroads.lamps(i0, i1)]) { // (one on a fork's island, over the stem)
      const yaw = Math.atan2(ix, iz), hx = x + ix * ARM, hz = z + iz * ARM;
      if (wood) { // (Greece's: a shade on an iron arm from the wooden pole that carries the wires, and it glows warm)
        K.at(x, z, () => { K.tube([[x, y - 0.9, z, 0.15], [x, LAMP_H + 0.9, z, 0.1]], 7, 0x8a6a50); K.tube([[x, LAMP_H - 0.5, z, 0.035], [hx + ix * 0.2, LAMP_H + 0.06, hz + iz * 0.2, 0.03]], 5, 0x6f7a78); K.box(hx + ix * 0.2, LAMP_H + 0.05, hz + iz * 0.2, yaw, 0.34, 0.1, 0.66, 0x6f7a78); });
        const lens = new THREE.BoxGeometry(0.28, 0.03, 0.6); lens.rotateY(yaw); lens.translate(hx + ix * 0.2, LAMP_H - 0.02, hz + iz * 0.2); townGeos.lens.push(lens);
        townGeos.pool.push(poolGeometry([hx + ix, 0.06, hz + iz], [0, 0, 7], [6, 0, 0], 1)); townGeos.cone.push(beamGeometry([hx + ix * 0.9, 0.05, hz + iz * 0.9], [hx + ix * 0.2, LAMP_H - 0.1, hz + iz * 0.2], 2.6, 0.2, 1));
        glares.push([hx + ix * 0.2, LAMP_H - 0.08, hz + iz * 0.2, 2.3, 2, 0xffc873, 0.15]); lamps.push({ i: Math.round(sampleAtZ(z)), x: hx + ix * 0.2, z: hz + iz * 0.2, y: LAMP_H - 0.25, sodium: true }); lampSegs.push([x, z, hx, hz]); continue;
      }
      K.lamp(x, y - 0.3, z, ix, iz, LAMP_H, ARM);
      const lens = new THREE.BoxGeometry(0.28, 0.03, 0.6); lens.rotateY(yaw); lens.translate(hx + ix * 0.2, LAMP_H - 0.03, hz + iz * 0.2); lensGeos.push(lens);
      poolGeos.push(poolGeometry([hx + ix * 3, 0.04, hz + iz * 3], [0, 0, 7], [6, 0, 0], 1)); coneGeos.push(beamGeometry([hx + ix * 0.9, 0.05, hz + iz * 0.9], [hx + ix * 0.2, LAMP_H - 0.1, hz + iz * 0.2], 2.6, 0.2, 1));
      glares.push([hx + ix * 0.2, LAMP_H - 0.08, hz + iz * 0.2, 2.6, 2.2, 0xdcebff, 0.25]);
      lamps.push({ i: Math.round(sampleAtZ(z)), x: hx + ix * 0.2, z: hz + iz * 0.2, y: LAMP_H - 0.25, sodium: false }); lampSegs.push([x, z, hx, hz]);
    }
    for (const q of [...freeway.lamps(i0, i1), ...avenue.lamps(i0, i1)]) for (const [n, [ix, iz]] of q.arms.entries()) { // (a freeway's: tall, one arm over each way)
      const { x, z, foot, H, reach } = q, [tx, tz] = tangent(q.i), yaw = Math.atan2(ix, iz), hx = x + ix * (reach + 0.2), hz = z + iz * (reach + 0.2); if (n === 0) K.at(x, z, () => K.tube([[x, foot, z, 0.13], [x, foot + 0.9, z, 0.13], [x, foot + 0.95, z, 0.095], [x, H - 1.1, z, 0.065]], 7, 0xaeb3b3));
      K.at(x, z, () => { K.tube([[x, H - 1.1, z, 0.06], [x + ix * reach * 0.2, H - 0.45, z + iz * reach * 0.2, 0.055], [x + ix * reach * 0.5, H - 0.12, z + iz * reach * 0.5, 0.05], [x + ix * reach, H, z + iz * reach, 0.045]], 6, 0xaeb3b3); K.box(hx, H + 0.02, hz, yaw, 0.3, 0.12, 0.8, 0x757b7e); });
      const lens = new THREE.BoxGeometry(0.28, 0.03, 0.7); lens.rotateY(yaw); lens.translate(hx, H - 0.06, hz); townGeos.lens.push(lens);
      const o = q.arms.length > 1 ? 6.6 : 5; townGeos.pool.push(poolGeometry([x + ix * o, 0.04, z + iz * o], [tx * 13, 0, tz * 13], [ix * 6, 0, iz * 6], 1)); townGeos.cone.push(beamGeometry([hx + ix * 2, 0.05, hz + iz * 2], [hx, H - 0.1, hz], 4.2, 0.2, 1));
      glares.push([hx, H - 0.1, hz, 3.0, 2.5, 0xffa23e, 0.25]);
      lamps.push({ i: q.i, x: hx, z: hz, y: H - 0.25, sodium: true }); if (n === 0) lampSegs.push([x, z, hx, hz]);
    }
    if (poolGeos.length) {
      if (lensGeos.length) signs.add(new THREE.Mesh(mergeGeometries(lensGeos), streetLensMat));
      const pool = new THREE.Mesh(mergeGeometries(poolGeos), streetPoolMat);
      pool.userData.keepNormals = true; pool.renderOrder = 0.9;
      const cone = new THREE.Mesh(mergeGeometries(coneGeos), streetConeMat);
      cone.userData.keepNormals = true; cone.renderOrder = 5;
      g.add(pool, cone);
    }
    if (townGeos.pool.length) {
      if (townGeos.lens.length) signs.add(new THREE.Mesh(mergeGeometries(townGeos.lens), townLensMat));
      const pool = new THREE.Mesh(mergeGeometries(townGeos.pool), townPoolMat);
      pool.userData.keepNormals = true; pool.renderOrder = 0.9;
      const cone = new THREE.Mesh(mergeGeometries(townGeos.cone), townConeMat);
      cone.userData.keepNormals = true; cone.renderOrder = 5;
      g.add(pool, cone);
    }

    yield;
    // What stands in a lay-by (its ground, bays, stops, cars and boards: layby.js), all on its pads: vending machines and a
    // rest house at one end, or a wayside shrine; a bench looking out.
    const layGlow = [], R = rest.kit(), Z = shrines.kit(), HK = houses.kit((x, y, z) => liftRigidY(x, y, z)), TR = rest.kit(), TK = town.kit(HK, TR), CK = city.kit(HK, TK, TR), OT = oldtown.kit(HK), townPools = [], warmPools = [], grove = trees.grove((...a) => trim(...a));
    // A stone lantern of a house's or a town plot's: it moves with that (props.anchor).
    const lanternAt = (kind, h, x, y, z, yaw) => { Z.place(x, y, z, yaw); if (props.anchor) Z.B.anchor = Z.G.anchor = props.anchor; Z.lantern(kind, h); };
    for (const first of path.laybys) {
      const i = first + 16;
      if (i < i0 || i >= i1) continue;
      const yaw = yawAt(i);
      const [tx, tz] = tangent(i);
      const lx = Math.cos(S(i).h) * VAL, lz = -Math.sin(S(i).h) * VAL;
      const back = HALF + LAY_W - 0.2, site = layby.site(i);
      let H = 0.12; // (the pad's top)
      const at = (along, off) => (props.anchor = site.P(along, off - HALF)); // (one object: it moves with the ground at its own spot)
      // A box `w` across (+: out toward the back), `h` high, `d` along, its middle `a` m along
      // and `o` m out from (x, z); a glowing one goes in layGlow.
      const bx = (w, h, d, col, x, z, a, o, y) => props.add(new THREE.BoxGeometry(w, h, d), col, x + tx * a + lx * o, y + H, z + tz * a + lz * o, yaw);
      const glow = (w, h, d, x, z, a, o, y) => { const b = new THREE.BoxGeometry(w, h, d); b.rotateY(yaw); b.translate(x + tx * a + lx * o, y + H, z + tz * a + lz * o); layGlow.push(b); };
      // Every other one is a scenic parking area instead (展望駐車場): bays marked out with
      // wheel stops, a small rest house with toilets, a P sign, lamps; the vending machines stay.
      const parking = hash(ch('parking'), first) < 0.5;
      if (parking) {
        { // the toilet house, or (where there is a view) every other time an open shelter: rest.js
          const [x, z] = at(-15, back - 1.6), q = (n) => hash(ch('restHouse'), first, n), front = Math.atan2(-lx, -lz);
          if (site.wall || q(9) < 0.5) R.toilets(x, H, z, front, q); else R.shelter(x, H, z, front, q);
        }
        { // the P board, at the way in, behind the rail; two lamps behind it too
          const g0 = (along, o) => (site.wall ? 0.03 : heightAt(i + Math.round(along / DS), VAL, HALF + LAY_W + o)), out = site.wall ? 0.66 : 1.35; // (under a cliff: at its foot)
          {
            const [x, z] = at(-26, HALF + LAY_W + out), y = g0(-26, out);
            props.add(GEO.signPost, 0xb8b8b8, x, y + 1.3, z);
            postSign(parkingSign, 0.8, 0.8, x, y + 2.45, z, yaw + Math.PI);
            if (!site.wall) postSign(parkingName, 1.5, 0.5, x, y + 1.5, z, yaw + Math.PI);
          }
          if (!site.wall) addSign(viewPost, 0.18, 1.5, ...((p) => [p[0], H + 1.32, p[1]])(site.P(-9.7, 5.45 - 0.125)), Math.atan2(-lx, -lz));
          for (const along of [-11, 7]) { // a pole, an arm out over the bays, the head
            const [x, z] = at(along, HALF + LAY_W + out); H = g0(along, out);
            props.add(new THREE.CylinderGeometry(0.07, 0.1, 5.4, 6), 0x9a9ea3, x, H + 2.3, z);
            bx(1.9, 0.08, 0.08, 0x9a9ea3, x, z, 0, -0.9, 4.98);
            bx(0.62, 0.14, 0.32, 0x4a4e53, x, z, 0, -1.85, 4.95);
            bx(0.52, 0.03, 0.24, 0xf2eedc, x, z, 0, -1.85, 4.87);
          }
          H = 0.12;
        }
      }
      if (!parking) {
        H = 0.16;
        // A wayside shrine (shrine.js), gathered within some eight metres at two depths: a gate that frames the view with a stone box
        // beside it; or a little red Inari, gates and foxes before a painted box; or only the box, under a tree.
        const q = (n) => hash(ch('wayside'), first, n), front = Math.atan2(-lx, -lz), t = q(0), kind = t < 0.45 ? 'view' : t < 0.78 ? 'inari' : 'box', put = (a, o, f, turn = 0, y = H) => { const [x, z] = site.P(a, o); Z.place(x, y, z, front + turn); f(); }, on = (n) => (e) => q(n + e);
        put(2, 5.95, () => { for (let k = 0; k < 9; k++) for (let e = 0; e < 2; e++) Z.B.quad([-5 + k * 1.1, 0.012, -0.75 + e * 0.72], [-3.9 + k * 1.1, 0.012, -0.75 + e * 0.72], [-3.9 + k * 1.1, 0.012, -0.03 + e * 0.72], [-5 + k * 1.1, 0.012, -0.03 + e * 0.72], [0xa39c8a, 0x9b9482, 0xaaa391, 0x8d8a72][Math.floor(q(200 + k * 2 + e) * 3.99)], [0, -3, 0]); }); // (its gravel)
        const slab = (a, o) => put(a, o, () => Z.B.lathe(0, 0, [[0.36, -0.02], [0.34, 0.045]], 7, [0x8f8b80, 0x9a968b][Math.round(a + o * 3) & 1], { turn: a + o }));
        for (const [a, o, m] of [[-6, 5.9, 0.4], [6.9, 6.35, 0.3]]) props.add(GEO.blossom, 0x4d7a3a, ...((p) => [p[0], H + 0.16, p[1]])(props.anchor = site.P(a, o)), q(90) * 6, new THREE.Vector3(m * 1.2, m * 0.7, m));
        if (kind === 'view') {
          put(0, 5.9, () => Z.torii({ w: 3.0, h: 4.0 })); for (const o of [4.6, 5.25]) slab(0, o); for (const a of [-2.5, 2.5]) put(a, 5.45, () => Z.lantern('flared', 2.0, { turn: a }));
          put(4.1, 6.15, () => Z.box(on(20)), 0.12); put(5.9, 5.55, () => Z.basin(on(30)), -0.15); put(-4.6, 6.1, () => Z.ema(on(40)), 0.1);
        } else if (kind === 'inari') {
          for (let k = 0; k < 3; k++) put(0, 4.75 + k * 0.62, () => Z.torii({ w: 1.5 - k * 0.1, h: 2.35 - k * 0.16, rope: k === 0, plaque: k === 0 })); put(0, 6.45, () => Z.box(on(20), true)); for (const a of [-1.35, 1.35]) put(a, 5.95, () => Z.fox(0.95), a < 0 ? 0.3 : -0.3);
          for (const a of [-2.4, 2.4]) put(a, 5.5, () => Z.lantern('standard', 1.8, { turn: a })); for (const a of [-3.5, -4.2, 3.4]) put(a, 6.1, () => Z.banner(), 0.2); put(4.9, 5.6, () => Z.basin(on(30)), -0.12); put(-5.5, 6.0, () => Z.ema(on(40), true), 0.15);
        } else {
          put(-0.6, 6.1, () => Z.box(on(20)), 0.08); for (const o of [4.7, 5.35]) slab(-0.6, o); put(1.0, 5.75, () => Z.lantern('flared', 1.7)); put(3.4, 6.1, () => Z.jizo(3, on(50), true), -0.08); put(-2.6, 5.7, () => Z.pillar(1.7), 0.1);
        }
        { const [x, z] = (props.anchor = site.P(7.6, 6.3)); grove.put('smallCherry', q(3), x, H, z, front + Math.PI * 0.9, 0.8, 0.86, 0xf4d3de); } // a cherry, leaning in from the outer end
      }
      {
        // Three vending machines, one always the brown kind parks ask for, and two bins (rest.js).
        H = 0.12;
        const q = (k) => (n) => hash(ch('vend'), first, k * 64 + n + 1), front = Math.atan2(-lx, -lz), kinds = [['red', 'wood', 'white'], ['wood', 'blue', 'red'], ['white', 'wood', 'pink'], ['wood', 'white', 'blue']][Math.floor(hash(ch('vend'), first) * 4)];
        kinds.forEach((kind, k) => { const [x, z] = at(-21.2 + k * 1.15, back - 0.5 + 0.03 * (q(k)(7) - 0.5)); R.vending(x, H, z, front, kind, q(k)); });
        for (const k of [0, 1]) { const [x, z] = at(-22.08, back - 0.4 - k * 0.5); R.bin(x, H, z, front, q(5 + k)); }
      }
      {
        H = parking ? 0.12 : 0.16;
        const view = Math.atan2(lx, lz), q = (k) => (n) => hash(ch('bench'), first, k * 64 + n);
        if (!parking) { const [x, z] = at(9.7, back - 0.9); R.bench(x, H, z, view, q(0), { back: true }); }
        else if (!site.wall) { // plank benches in a line, looking out; now and then a picnic table instead of the second
          { const [x, z] = at(-11.15, back - 0.85); R.bench(x, H, z, view, q(0)); }
          const [x, z] = at(-6.35, back - 0.95); if (q(1)(9) < 0.3) R.picnic(x, H, z, view, q(1)); else R.bench(x, H, z, view, q(1));
        }
      }
      props.anchor = null;
    }
    for (const e of path.pullins) { // England's: a P board at the way in, against the wall, and a bin at the far end
      const mid = e.first + (e.n >> 1) + 1; if (mid < i0 || mid >= i1) continue;
      const s = layby.site(mid), yaw = yawAt(mid), end = (e.n - 9) * DS / 2, up = (a, o) => heightAt(mid + Math.round(a / DS), VAL, HALF + e.D + o);
      { const a = -end - 0.5, k = e.loose ? 1.5 : 0.72, [x, z] = (props.anchor = s.P(a, e.D + k)), y = up(a, k); props.add(GEO.signPost, 0x9a9ea0, x, y + 1.3, z); postSign(parkingSign, 0.62, 0.62, x, y + 2.35, z, yaw + Math.PI); }
      { const a = end - 2, k = e.loose ? 1.5 : 0.62, [x, z] = (props.anchor = s.P(a, e.D + k)), y = up(a, k); props.add(new THREE.CylinderGeometry(0.27, 0.24, 0.85, 8), 0x2f4a38, x, y + 0.42, z); props.add(new THREE.CylinderGeometry(0.3, 0.3, 0.09, 8), 0x223529, x, y + 0.88, z); }
      props.anchor = null;
    }
    R.solid.into(props); for (const m of R.meshes()) g.add(m);
    if (R.lights.length) { const m = new THREE.Mesh(mergeGeometries(R.lights.map(([x, y, z, a, b]) => poolGeometry([x, 0.16, z], [a, 0, 0], [0, 0, b], 0.8))), streetPoolMat); m.renderOrder = 0.9; g.add(m); }
    if (layGlow.length) signs.add(new THREE.Mesh(mergeGeometries(layGlow), glowMat));

    yield;
    // Shrines (shrineSite) whose foot is in this chunk: a torii at the foot of the bank,
    // stone lanterns and jizo statues either side, stone steps up to a small hall.
    for (let k = Math.floor(i0 / SHRINE_GRID); k <= Math.floor(i1 / SHRINE_GRID); k++) {
      const s = shrineSite(k);
      if (!s || s.i < i0 || s.i >= i1) continue;
      const i = s.i, sr = random(Math.floor(s.seed * 4294967296) | 0);
      let ux = s.top[0] - s.foot[0], uz = s.top[1] - s.foot[1];
      const ul = Math.hypot(ux, uz); ux /= ul; uz /= ul;           // up the bank
      const rx = uz, rz = -ux, yaw = Math.atan2(ux, uz);           // across it
      const P = (off) => { const p = landPt(i, MTN, off, 0); return [p[0], heightAt(i, MTN, off), p[2]]; };
      // Three kinds, by their gates: a red row of them up the stair to a painted hall; one of grey stone; one of bare logs gone silver.
      const q = (n) => hash(ch('shrineAs'), k, n), kind = q(0) < 0.62 ? 'red' : q(0) < 0.86 ? 'stone' : 'log', front = Math.atan2(-ux, -uz), c = Math.cos(front), sn = Math.sin(front), E = HALF;
      const put = (off, f, fn, turn = 0, up = 0) => { const [x, y, z] = P(off); Z.place(x + c * f, y + up, z - sn * f, front + turn); fn(); }, on = (n) => (e) => q(n + e), B = Z.B;
      for (const [o, w] of [[1.75, 1.25], [2.35, 1.1], [2.9, 1.0]]) for (let m = 0; m < 3; m++) put(E + o, -w + (m + 0.5) * w * 2 / 3, () => B.box(-w / 3 + 0.015, w / 3 - 0.015, -0.15, 0.05 + 0.02 * q(m + o * 20), -0.28, 0.28, [0x8f8b80, 0x99958a, 0x84806f][Math.floor(q(m * 7 + o * 9) * 2.99)], { inset: 0.012 })); // slabs from the road's edge
      const gates = kind === 'red' ? 4 + Math.floor(q(1) * 3.99) : 1; for (let m = 0; m < gates; m++) { const z = 0.945 ** m; put(E + 2.3 + m * (9.2 / Math.max(6, gates)), 0, () => Z.torii({ w: 2.5 * z, h: 3.5 * z, kind, rope: m === 0, plaque: m === 0 })); }
      // the stair: old slabs, dark and mossy below their noses, leaves in their corners, rough stones down each side
      for (let off = E + 3.1, m = 0; off < E + 12.7; off += 0.4, m++) {
        const [, y] = P(off), [, y2] = P(off + 0.4), t = Math.max(y, y2) + 0.07 - y, h = (n) => q(300 + m * 9 + n);
        put(off + 0.2, (h(0) - 0.5) * 0.05, () => { const W = 0.94 + 0.05 * h(1), y0 = P(off)[1] - P(off + 0.2)[1]; B.box(-W, W, y0 - 0.4, y0 + t, -0.24, 0.21, [0x55573f, 0x4b4f38, 0x605f4c][Math.floor(h(2) * 2.99)], { inset: 0.02, top: [0x7d7a6b, 0x86836f, 0x757363, 0x6c7050][Math.floor(h(3) * 3.99)] }); for (let n = 0; n < 2; n++) if (h(4 + n) < 0.55) { const u = (n ? 1 : -1) * (0.45 + 0.4 * h(6 + n)), w = 0.1 * h(5), d = 0.05 + 0.03 * h(7); B.tri([u - d, y0 + t + 0.012, w], [u + d, y0 + t + 0.012, w + 0.02], [u + 0.01, y0 + t + 0.03, w - d], [0x8a5a34, 0xa36a3a, 0x6e4a30][m % 3]); } });
        if (m % 2 === 0) for (const f of [-1, 1]) put(off + 0.3, f * (1.13 + 0.08 * h(8)), () => { const R = 0.2 + 0.1 * q(600 + m + (f > 0 ? 40 : 0)); B.lathe(0, 0, [[R, -0.3], [R * 1.05, 0.05 + t * 0.5], [R * 0.6, 0.16 + t * 0.6]], 6, (z, j) => [0x7d796c, 0x6e6b5f, 0x55603a, 0x87836f][(j + z * 3 + m) % 4], { turn: m }); });
      }
      if (kind !== 'red') for (let off = E + 3.4, m = 0; off < E + 12; off += 1.7, m++) { const a = P(off)[1], b = P(off + 1.7)[1]; put(off, 0.86, () => { B.tube([[0, -0.1, 0, 0.022], [0, 0.98, 0, 0.022]], 5, 0x8d918e); if (off + 1.7 < E + 12) B.tube([[0, 0.98, 0, 0.024], [0, 0.98 + b - a, -1.7, 0.024]], 5, 0x9ea29f, { cap: false }); }); } // a pipe to hold on to
      const jf = sr() < 0.5 ? -1 : 1, lamp = kind === 'red' ? 'standard' : kind === 'stone' ? 'flared' : 'square';
      for (const f of [-1.9, 1.9]) put(E + 2.95, f, () => Z.lantern(lamp, 1.95, { turn: f }));
      put(E + 3.95, jf * 2.42, () => Z.jizo(q(5) < 0.4 ? 2 : 3, on(60)), -jf * 0.15); put(E + 2.25, -jf * 2.2, () => Z.pillar(1.9 + 0.5 * q(6)), jf * 0.1);
      for (const f of [-1.45, 1.45]) put(E + 11.9, f, () => (kind === 'red' ? Z.fox(1.05) : Z.lantern('square', 1.5)), kind === 'red' ? -f * 0.2 : 0, 0.05);
      if (kind === 'red') for (const [o, f] of [[3.7, -1.6], [5.4, 1.6], [7.2, -1.6]]) put(E + o, f, () => Z.banner(), f > 0 ? 0.3 : -0.2);
      { const [x, y, z] = P(E + 13.6), base = Math.max(y, P(E + 12.6)[1]) + 0.3; Z.place(x, base - 0.12, z, front); Z.hall(on(80), kind === 'red'); }
      for (let m = 0; m < 22; m++) { // undergrowth right up to it
        const f = (m % 2 ? 1 : -1) * (1.75 + 1.35 * q(700 + m)), off = E + 4.6 + 9.5 * q(730 + m), R = 0.35 + 0.4 * q(760 + m), [x, y, z] = P(off); if (Math.abs(f) < 1.9 && off > E + 11.3) continue; if (f * jf > 0 && off < E + 5) continue;
        props.add(GEO.blossom, [0x3f6b35, 0x35602f, 0x2f5529, 0x4a7538][m % 4], x + c * f, y + R * 0.25, z - sn * f, m * 2.4, new THREE.Vector3(R * 1.2, R * 0.75, R));
      }
      for (const f of [-1, 1]) { const off = E + (f > 0 ? 6.2 : 9.4) + 1.6 * q(8 + f), d = f * (4.0 + 0.7 * q(12 + f)), [x, y, z] = P(off), X = x + c * d, W = z - sn * d; props.anchor = [X, W]; grove.put('giant', q(14 + f), X, y - 0.1, W, q(16 + f) * 6.28, 0.9, 0.92, 0x35604a); props.anchor = null; } // two old cedars over it all
    }

    // A causeway's rock armour (armour.js), built where it stands.
    if (regionW(i0, 'causeway') + regionW((i0 + i1) >> 1, 'causeway') + regionW(i1, 'causeway') > 0) {
      const { stone, green } = yield* armour.dress(i0, i1);
      for (const [t, mat] of [[stone, groundMat], [green, farMat]]) if (t) { const m = new THREE.Mesh(t.geometry(), mat); m.name = 'armour'; m.castShadow = m.receiveShadow = true; m.userData.final = true; g.add(m); }
    }

    yield;
    // Trees: a row of sakura lining the valley side of the road, more down the slope,
    // cedars lower down and across the mountain above the cliffs, a few sakura among them.
    // No tree on a house's plot: its foot and its crown (radius r) kept clear of the
    // house, its terrace and garden front ("houses should not overlap with trees either").
    const treeHint = { i: i0 };
    // Trees are cut back from over the road, as lorries and the highways office keep them: what hangs into the room over the lanes goes up out of it or back to the road's edge, whichever is nearer.
    const trimHint = { i: i0 }, trimAt = { x: NaN, z: NaN, near: false };
    function trim(P, k, ax, az) {
      const edge = () => { const p = S(hit.i); return HALF + (p.wk ? p.lay : 0) + 0.3; };
      if (ax !== trimAt.x || az !== trimAt.z) { const d = Math.abs(nearest(ax, az, trimHint).d), e = edge(); trimAt.x = ax; trimAt.z = az; trimAt.near = d > e && d < e + 9; } // (one on the middle strip stays as it is)
      if (!trimAt.near) return;
      const h = nearest(P[k], P[k + 2], trimHint), e = edge(), into = e - Math.abs(h.d); if (into <= 0) return;
      const up = 4.7 - P[k + 1]; if (up < into) P[k + 1] = 4.7; else { const s = Math.sign(h.d) * into; P[k] += h.lx * s; P[k + 2] += h.lz * s; }
    }
    function nearHouse(x, z, r, plots = true) {
      const ni = nearest(x, z, treeHint).i;
      if (waterfallNear(ni, Math.ceil((4 + r) / DS))) return true; // (nor in a stream)
      const wf = waterfallNear(ni, 50);
      if (wf && waterfalls.inStream(wf.i, x, z, r)) return true;
      const sh = shrineNear(ni, 14);
      if (sh) { // (nor on a shrine's steps, its hall or round its torii)
        const ex = sh.top[0] - sh.foot[0], ez = sh.top[1] - sh.foot[1], u = THREE.MathUtils.clamp(((x - sh.foot[0]) * ex + (z - sh.foot[1]) * ez) / (ex * ex + ez * ez), 0, 1.15);
        if (Math.hypot(x - sh.foot[0] - ex * u, z - sh.foot[1] - ez * u) < r + 2.3) return true;
      }
      for (const q of postAt) if (Math.hypot(q[0] - x, q[1] - z) < r + 1.4) return true; // (nor through a sign)
      for (const q of boardAt) if (Math.hypot(q[0] - x, q[1] - z) < r + 0.4) return true;
      for (const [ax, az, bx, bz] of lampSegs) { // nor through a street light, pole or arm
        const ex = bx - ax, ez = bz - az, u = THREE.MathUtils.clamp(((x - ax) * ex + (z - az) * ez) / (ex * ex + ez * ez), 0, 1);
        if (Math.hypot(x - ax - ex * u, z - az - ez * u) < r + 1.6) return true;
      }
      if (inTown(ni) && (path.cityOf(S(ni).st) || Math.abs(nearest(x, z, treeHint).d) < TOWN_WALL + 24)) return true; // (a town's plots: no trees; a city: none at all)
      for (let K = Math.round(ni / 300) - 1; K <= Math.round(ni / 300) + 1; K++) for (const sd of [VAL, MTN]) { // (nor on an old capital's pagoda or castle, out past the city's end)
        const l = oldLandmark(K, sd);
        if (l && Math.hypot(l.x - x, l.z - z) < l.R + r + 2) return true;
      }
      if (plots) for (const side of [VAL, MTN]) for (const h of plotsNear(ni, side)) {
        const [lx, lz] = h.frame.local(x, z);
        if (h.town) { if (Math.abs(lx) < h.w / 2 + r && Math.abs(lz) < h.d / 2 + r) return true; continue; }
        const beside = hash(ch('onsen'), Math.round(h.i)) < 0.25 ? 5.2 : 3.4; // (and its bath, beside it)
        if (Math.abs(lx) < h.w / 2 + beside + r && lz > -h.d / 2 - 1.1 - r && lz < h.d / 2 + 3.1 + r) return true;
      }
      return false;
    }
    // (a tree not wanted where it falls still takes its draws of rand(), so nothing after it moves; it just isn't drawn.
    // What it looks like is hashed from where it stands: trees.js)
    const stood = []; // (where they stand: [x, z])
    let quiet = false;
    const hush = (on) => { quiet = on; };
    const burn = (n) => { while (n-- > 0) rand(); };
    const treeHash = (x, z) => { const k = Math.round(x * 8) + Math.round(z * 8) * 7919; return (q) => hash(ch('tree'), k, q); };
    const hued = (list, h, q) => new THREE.Color(list[Math.floor(h(q) * list.length)]).multiplyScalar(0.93 + 0.14 * h(q + 1)).getHex();
    const between = (f, j) => { const i = Math.floor(j), t = j - i, a = f(i); if (t < 1e-6) return a; const b = f(i + 1); return Array.isArray(a) ? a.map((v, k) => v + (b[k] - v) * t) : a + (b - a) * t; }; // (between two samples)
    const landF = (j, side, off) => between((i) => landPt(i, side, off, 0), j), highF = (j, side, off) => between((i) => heightAt(i, side, off), j);
    const facing = (i, side) => S(i).h + (side === VAL ? Math.PI : 0); // (a shape's front, +x, toward the road)
    // A cherry: the wide old one where there's room for it, else a small one. at: { i, side, off } by the road (its petals then lie on the ground there).
    function cherry(x, y, z, own, at) {
      const h = treeHash(x, z), wide = !own && !nearHouse(x, z, 6), s = wide ? 0.88 + 0.26 * h(0) : 0.74 + 0.16 * h(0), R = (wide ? 5.4 : 4.3) * s;
      grove.put(wide ? 'cherry' : 'smallCherry', h(1), x, y, z, (at ? facing(Math.round(at.i), at.side) : h(2) * 6.28) + (h(3) - 0.5) * 0.9, s, s * (0.94 + 0.14 * h(4)), hued(BLOSSOM, h, 5));
      for (let k = 0; k < (at ? 110 : 26); k++) { // petals: a veil under it, a line along the road's edge
        const g = (q) => hash(ch('petal'), Math.round(x * 8) * 31 + Math.round(z * 8), k * 6 + q), q = 0.05 + 0.08 * g(2);
        let px, py, pz;
        if (at) {
          const edge = k > 64, a = g(0) * 6.28, r = R * 1.15 * Math.sqrt(g(1)), off = edge ? HALF - 0.12 - 0.5 * g(1) ** 2 : Math.max(0.3, at.off - Math.cos(a) * r * 1.05), j = Math.min(i1 - 0.02, Math.max(i0, at.i + (edge ? (g(0) - 0.5) * 9 : Math.sin(a) * r) / DS));
          if (off < HALF && Math.abs(Math.abs(off - HALF / 2) - 0.85) < 0.3) continue; // (the wheels keep their tracks clear)
          if (off < HALF) [px, , pz] = between((i) => pt(i, off * at.side, 0), j); else [px, , pz] = landF(j, at.side, off);
          py = off < HALF + 0.3 ? 0.03 : highF(j, at.side, off) + 0.05;
        } else { const a = g(0) * 6.28, r = R * Math.sqrt(g(1)); px = x + Math.cos(a) * r; pz = z + Math.sin(a) * r; py = y + 0.06; }
        const t = g(3) * 6.28, c = Math.cos(t) * q, n = Math.sin(t) * q;
        petals.tri([px, py, pz], [px + c, py, pz + n], [px + c * 0.4 - n, py, pz + n * 0.4 + c], new THREE.Color(BLOSSOM[Math.floor(g(4) * BLOSSOM.length)]));
      }
    }
    // A tree with leaves. front: it stands at the road's edge (a wall of leaves, a vase, flat plates); else one of the wood behind.
    function leafy(x, y, z, front, yaw, size = 1) {
      const h = treeHash(x, z), q = h(0), hex = hued(BROADLEAF, h, 5), mh = 0.93 * h(7), sy = 0.94 + 0.16 * h(4);
      if (!front) return grove.put(q < 0.25 ? 'layered' : 'plain', h(1), x, y, z, h(2) * 6.28, size * (0.8 + 0.4 * h(3)), size * (0.8 + 0.4 * h(3)) * sy, hex, mh);
      let kind = q < 0.56 ? 'wall' : q < 0.8 ? 'vase' : 'layered', s = size * (0.88 + 0.26 * h(3));
      if (kind === 'vase' && nearHouse(x, z, 5.4 * s)) kind = 'wall';
      if (kind === 'wall' && nearHouse(x, z, 4.4 * s)) { kind = 'layered'; s = 0.75; }
      if (kind === 'layered' && nearHouse(x, z, 3.4 * s)) return;
      grove.put(kind, h(1), x, y, z, yaw + (h(2) - 0.5) * 0.7, s, s * sy, hex, mh);
    }
    function sakura(x, y, z, own = false, at = null) {
      if (!own && nearHouse(x, z, 4)) return;
      if (!quiet) stood.push([x, z]);
      burn(3); burn(6 * (3 + Math.floor(rand() * 3)) + 35);
      if (quiet) return;
      if (own || (at && cherryAt(Math.floor(at.i), at.side))) return cherry(x, y, z, own, at);
      const h = treeHash(x, z);
      if (h(9) < (at ? 0.07 : 0.05)) return grove.put('wildCherry', h(1), x, y, z, h(2) * 6.28, 0.85 + 0.3 * h(3), 0.85 + 0.35 * h(3), hued(BLOSSOM, h, 5));
      leafy(x, y, z, !!at?.row, at?.row ? facing(Math.floor(at.i), at.side) : 0, 0.86);
    }
    function cedar(x, y, z, kind = 'cedar') {
      if (nearHouse(x, z, 2.8)) return;
      if (!quiet) stood.push([x, z]);
      burn(5);
      if (quiet) return;
      const h = treeHash(x, z), s = 0.86 + 0.24 * h(0);
      grove.put(kind === 'cedar' && h(6) < 0.12 ? 'youngCedar' : kind, h(1), x, y, z, h(2) * 6.28, s, s * (0.95 + 0.14 * h(3)), hued(SUGI, h, 4));
    }
    yield;
    // Bamboo (takebayashi): pale poles close together, black between them, plumes nodding out over the road.
    const CULM = [0x9fb05e, 0x8fa552, 0xa8b46e, 0x7f9a52, 0x94a86a], PLUME = [0x86a63c, 0x78993a, 0x94ae48, 0x6d8e38];
    function culm(x, y, z, h, dx, dz, front) {
      const old = h(8), H = 9.5 + 4.5 * h(1);
      if (old < 0.05) return grove.culm(x, y, z, H * 0.8, Math.cos(h(2) * 6.28), Math.sin(h(2) * 6.28), 5 + 2 * h(3), 0.05, 0xb5a878, null, h, false); // (a dead one, leaning across)
      grove.culm(x, y, z, H, dx, dz, 1.1 + 1.9 * h(3) * (front ? 1.2 : 0.8), 0.05 + 0.02 * h(4), old < 0.14 ? 0xc4b860 : hued(CULM, h, 5), hued(PLUME, h, 9), h, front);
    }
    function bamboo(x, y, z, n = 5) {
      if (nearHouse(x, z, 1.5)) return;
      burn(19 * n);
      if (quiet) return;
      for (let q = 0; q < n; q++) { const g = treeHash(x + q * 3.1, z), a = g(12) * 6.28; culm(x + (g(13) - 0.5) * 3, y, z + (g(14) - 0.5) * 3, g, Math.cos(a), Math.sin(a), false); }
    }
    yield;
    function broadleaf(x, y, z, lx, lz, at = null) { // lx, lz: how far (m) it leaned over the road, when it stands there
      if (nearHouse(x, z, 2) || nearHouse(x + lx * 0.2, z + lz * 0.2, 4.5) || nearHouse(x + lx * 0.5, z + lz * 0.5, 4.5) || nearHouse(x + lx, z + lz, 4.5)) return;
      if (!quiet) stood.push([x, z]);
      burn(5); burn(7 * (4 + Math.floor(rand() * 3)) - 1);
      if (quiet) return;
      if (at && cherryAt(Math.floor(at.i), at.side)) { if (at.n === 0) cherry(x, y, z, false, at); return; }
      leafy(x, y, z, !!at, at ? facing(Math.floor(at.i), at.side) : 0, at ? 1 + 0.3 * noise(`tall${at.side}`, at.i, 16) : 1);
    }
    yield;
    // Where a tree stands: the lowest ground across its foot (a metre or so), a little
    // under it, so on a slope no side of the trunk stands on air.
    const footY = (i, side, off, sink = 0.35) => Math.min(heightAt(i, side, off - 0.7), heightAt(i, side, off), heightAt(i, side, off + 0.7)) - sink;
    const footF = (j, side, off, sink = 0.35) => between((i) => footY(i, side, off, sink), j);
    const setBack = (i, side) => (side === MTN ? bank.back(i) : 0);
    for (const side of [VAL, MTN]) {
      yield 'roadside trees';
      const open = (i) => !isCliff(i, side) && !tunnelNear(i, 4) && !(side === VAL && S(i).lay > 0) && regionW(i, 'town') === 0 && regionW(i, 'village') === 0 && quayW(i, side) === 0 && abroad(i) <= 0.5; // (England plants its own: england.js)
      // Where the wood is thick (and at the road's edge), the trees close in overhead.
      const thick = (i) => regionW(i, 'forest') > 0.5 || noise(`canopy${side}`, i, 30) > 0.05;
      // Planted cedar (bank.js says where) comes down to the road in ranks, the first row green to the ground.
      const ranked = (i) => side === MTN && bank.stand(i) === 'sugi' && !cherryAt(i, side);
      for (let i = i0 + ((4 - (i0 % 4)) % 4); i < i1; i += 4) {
        if (!open(i) || onHousePlot(i, side, limit(i, side) + 3)) continue;
        if (ranked(i)) for (let k = 0; k < 5; k++) {
          const h = (q) => hash(ch('sugiRow'), i * 5 + k, q), j = i + (k + 0.5 + (h(0) - 0.5) * 0.5) * 0.8, r = k & 1, off = limit(i, side) + 1.7 + r * 2.6 + (h(1) - 0.5) * 0.7 + setBack(Math.min(i1 - 1, Math.floor(j)), side), [x, , z] = landF(j, side, off);
          if (j >= i1 || h(2) < 0.08 || nearHouse(x, z, 2.2)) continue;
          stood.push([x, z]);
          const s = (0.94 + 0.12 * noise('sugiAge', i, 40)) * (0.96 + 0.08 * h(3));
          grove.put(r ? 'cedar' : 'edgeCedar', h(4), x, footF(j, side, off), z, facing(i, side) + (h(5) - 0.5) * 0.6, s, s * (0.97 + 0.06 * h(6)), hued(SUGI, h, 7));
        }
        if (bambooZone(i, side)) { // a bamboo grove comes down to the road
          burn(1); { const off = limit(i, side) + 3 + setBack(i, side), [x, , z] = landPt(i, side, off, 0), n = 4 + Math.floor(rand() * 3); if (!nearHouse(x, z, 1.5)) burn(19 * n); }
          const c = Math.cos(S(i).h) * side, n = Math.sin(S(i).h) * side;
          for (let k = 0; k < 6; k++) for (let r = 0; r < 6; r++) { // poles 1.3 m apart, six deep
            const h = (q) => hash(ch('take'), i * 6 + k, r * 97 + q), j = i + ((k + h(90)) / 6) * 4, off = limit(i, side) + 1.6 + setBack(Math.min(i1 - 1, Math.floor(j)), side) + r * 1.35 + (h(91) - 0.5) * 1.1;
            if (j >= i1 || !bambooZone(Math.floor(j), side) || h(92) < 0.12) continue;
            const [x, , z] = landF(j, side, off);
            if (nearHouse(x, z, 0.7)) continue;
            if (r === 0) stood.push([x, z]);
            const t = (h(93) - 0.5) * 0.9, a = Math.cos(t), b = Math.sin(t);
            culm(x, footF(j, side, off, 0.2), z, h, -c * a + n * b, n * a + c * b, r < 2);
          }
          continue;
        }
        if (thick(i)) {
          // A row of tall trees right by the rail, crowns reaching out over the road.
          for (const f of [0, 2]) {
            const off = limit(i, side) + (regionW(i, 'forest') > 0.5 ? 1.2 + rand() * 1.2 : 1.6 + rand() * 1.4) + setBack(i + f, side); // (a forest track's: just behind its mound)
            const [x, , z] = landPt(i + f, side, off, 0);
            const reach = 2.4 + rand() * 2.2, h = S(i + f).h;
            if (ranked(i)) { hush(true); broadleaf(x, 0, z, -Math.cos(h) * side * reach, Math.sin(h) * side * reach); hush(false); continue; }
            broadleaf(x, footY(i + f, side, off), z, -Math.cos(h) * side * reach, Math.sin(h) * side * reach, { i: i + f, side, off, n: f });
          }
          continue;
        }
        if (rand() < (side === VAL ? 0.4 : 0.55)) continue;
        const off = limit(i, side) + 2.2 + rand() * 1.5 + setBack(i, side);
        const [x, , z] = landPt(i, side, off, 0);
        if (ranked(i)) hush(true);
        sakura(x, footY(i, side, off), z, false, { i, side, off, row: true });
        hush(false);
      }
      // Behind the first row: the wood itself.
      for (let n = 0; n < (side === VAL ? 34 : 46) * (regionW(i0 + C / 2, 'forest') > 0.5 ? 2.5 : 1); n++) {
        const i = i0 + Math.floor(rand() * C);
        if (tunnelNear(i, 2) || isCliff(i, side) || regionW(i, 'village') > 0 || (regionW(i, 'town') > 0 && side === VAL) || quayW(i, side) > 0 || abroad(i) > 0) continue;
        const off = Math.max(limit(i, side) + 3.5, HALF + (side === VAL ? S(i).lay : 0) + 5) + rand() * (side === VAL ? 36 : 16);
        if (onHousePlot(i, side, off)) continue;
        const [x, , z] = landPt(i, side, off, 0);
        const y = footY(i, side, off, 0.45), q = rand();
        hush(side === VAL ? regionW(i, 'forest') === 0 && !coast.wooded(i, off - HALF - S(i).lay) : bank.inner(i, off - HALF)); // (the bank's wood: bank.js)
        if (bambooZone(i, side) && q < 0.75) { bamboo(x, y, z); hush(false); continue; }
        if (q < (thick(i) ? 0.5 : 0.15)) broadleaf(x, y, z, 0, 0);
        else if (q < 0.7) sakura(x, y, z, false, { i, side, off });
        else cedar(x, y, z);
        hush(false);
      }
    }
    yield;
    // Clipped azaleas behind the rail on the way into a village and by a lay-by: flat-topped bands, a third of them in flower in spring.
    for (const side of [VAL, MTN]) for (let b = Math.floor(i0 / 16); b * 16 < i1; b++) {
      const h = (q) => hash(ch('azalea'), b * 2 + (side > 0 ? 1 : 0), q), a = b * 16 + 1 + Math.floor(h(0) * 3), e = a + 6 + Math.floor(h(1) * 7);
      if (h(2) > 0.7 || a < i0 || !cherryAt(a, side) || !cherryAt(e, side)) continue;
      const Q = [];
      for (let i = a; i <= Math.min(e, i1); i++) {
        const off = limit(i, side) + 0.95, y = heightAt(i, side, off), [x, , z] = landPt(i, side, off, 0);
        if (isCliff(i, side) || tunnelNear(i, 3) || S(i).lay > 0 || S(i).br >= 0 || quayW(i, side) > 0 || regionW(i, 'village') > 0 || regionW(i, 'town') > 0 || y < -0.5 || y > 0.8 || nearHouse(x, z, 0.8) || (side === MTN && bank.own(i))) { if (Q.length) break; continue; }
        Q.push({ p: [x, y, z], n: [Math.cos(S(i).h) * side, -Math.sin(S(i).h) * side], w: hash(ch('azaleaW'), i, side) });
      }
      const pink = [0xd0609a, 0xe08fb6, 0xf0c6d8][Math.floor(h(4) * 3)];
      if (Q.length > 3) grove.hedge(Q, { d: 0.85, h: 0.68, hex: hued([0x47733a, 0x3f6a34], h, 5), rough: 0.07, bloom: h(3) < 0.4 ? (k, f, t) => (hash(ch('bloom'), (b * 16 + k) * 12 + f * 2 + t, side) < (f === 2 ? 0.35 : 0.62) && hash(ch('bloomAt'), b * 16 + k, side) < 0.75 ? pink : null) : null });
    }
    yield;
    // Lower down the valley slope: cedars.
    for (let n = 0; n < 22; n++) {
      const i = i0 + Math.floor(rand() * C);
      if (isCliff(i, VAL) || regionW(i, 'village') > 0 || regionW(i, 'town') > 0 || quayW(i, VAL) > 0 || abroad(i) > 0) continue;
      const off = HALF + 36 + rand() * 32; // on the slope, short of the beach (~80 m)
      const [x, , z] = landPt(i, VAL, off, 0);
      hush(regionW(i, 'forest') === 0 && !coast.wooded(i, off - HALF - S(i).lay));
      cedar(x, footY(i, VAL, off, 0.45), z);
      hush(false);
    }
    yield;
    // The wood along the top of the cliffs, right to the rock's edge (clifftop.js: hashed, no rand()).
    { const top = cliffTops(nearHouse); for (const side of [MTN, VAL]) yield* top.build(i0, i1, side, props); }
    yield;
    // The wooded bank's undergrowth and trunks (bank.js: hashed, no rand()).
    {
      const wood = yield* bank.plant(i0, i1, { stood, blocked: (x, z, r, i, side, o) => (i === undefined ? nearHouse(x, z, r) : (onHousePlot(Math.floor(i), side, HALF + (side === VAL ? S(Math.floor(i)).lay : 0) + o + r) && !(side === MTN && plainAt(Math.floor(i), MTN, HALF + o + 0.7) - plainAt(Math.floor(i), MTN, HALF + o - 0.4) > 0.75)) || nearHouse(x, z, r, false)) });
      if (wood) {
        const geo = new THREE.BufferGeometry();
        geo.setAttribute('position', new THREE.Float32BufferAttribute(wood.pos, 3)); geo.setAttribute('color', new THREE.Float32BufferAttribute(wood.rgb, 3)); geo.computeVertexNormals();
        const m = new THREE.Mesh(geo, weedMat); m.receiveShadow = true; g.add(m);
      }
    }
    yield;
    // Over a sea-side cliff: cedars across the headland.
    for (let n = 0; n < 40; n++) {
      const i = i0 + Math.floor(rand() * C);
      if (!isCliff(i, VAL) || tunnelNear(i, 2) || abroad(i) > 0) continue;
      const off = HALF + S(i).lay + 21 + rand() * 80;
      const [x, , z] = landPt(i, VAL, off, 0);
      hush(headland.own(i)); // (its own wood: headland.js)
      cedar(x, footY(i, VAL, off, 0.6), z);
      hush(false);
    }
    for (let n = 0; n < 70; n++) {
      const i = i0 + Math.floor(rand() * C);
      const q = rand();
      const r = q < 0.4 ? -1 : q < 0.75 ? 0 : 1;
      const [x, y, z] = capPoint(i, r, 0.08 + rand() * 0.84);
      if (path.bridges.some((b) => i > b.a - 3 * S_CAP && i < b.b + 3 * S_CAP)) continue; // not over a bridge's valley
      if ((regionW(i, 'village') > 0 || regionW(i, 'port') > 0 || regionW(i, 'industry') > 0 || regionW(i, 'tea') > 0 || regionW(i, 'freeway') > 0) && r < 1) continue; // (the plain is fields; a port's, paved; tea's, rows)
      if (regionW(i, 'causeway') > 0) continue; // (the sea)
      if (regionW(i, 'freeway') > 0 && r < 3) continue; // (the city)
      if (abroad(i) > 0) continue; // (England's fells: open, no cedar)
      // (where mountain.js has its own wood, none is drawn: only its draws of rand() are taken, so nothing after moves)
      const own = mountain.on(Math.floor(i / S_CAP));
      hush(own);
      if (rand() < 0.15) sakura(x, y - 0.9, z);
      else cedar(x, y - 0.9, z);
      hush(false);
    }
    yield;
    // Houses on this chunk's plots.
    const windows = [];
    yield;
    // (lift: a window moves with the ground at its anchor, as its house does)
    const anchored = (gg, ax, az) => { const an = new Float32Array(gg.attributes.position.count * 2); for (let q = 0; q < an.length; q += 2) { an[q] = ax; an[q + 1] = az; } gg.setAttribute('anchor', new THREE.BufferAttribute(an, 2)); return gg; };
    for (let k = Math.floor(i0 / HOUSE_GRID) - 1; k <= Math.ceil(i1 / HOUSE_GRID) + 1; k++) {
      for (const side of [VAL, MTN]) {
        const h = houseSite(k, side);
        if (h && h.i >= i0 && h.i < i1) { props.anchor = h.frame(0, 0); house(h); props.anchor = null; }
      }
      yield;
    }
    yield* england.draw({ props, rand, grove, kit: ED }, i0, i1); yield 'england'; crossroads.dressEnglish(i0, i1, { ED, E: englishKit(ED), elia, vine, K, addSign, grove, lowest: (x, z, side) => landHeightXZ(x, z, side < 0 ? MTN : VAL, Math.round(sampleAtZ(z))), shut: shutForks }); oliveSigns(i0, i1, { elia, addSign, signs: forks.signs }); vineSigns(i0, i1, { vine, addSign, signs: forks.azurSigns }); ED.B.into(props); if (ED.B.cars) carsHere.push([ED.B.cars]); for (const m of outdoors.meshes(ED.B.outs, hash(ch('hours'), i0) * 0.9 - 0.45)) g.add(m); /* (what is out only at its hours: outdoors.js) */ for (const m of ED.meshes()) g.add(m); for (const [L, mat] of [[ED.pools.map((q) => [q[0], q[1], q[2], (q[3] ?? 1) < 0 ? -q[3] : (q[3] ?? 1) * 0.6, q[4]]), goldPoolMat]]) if (L.length) { const m = new THREE.Mesh(mergeGeometries(L.map((q) => poolGeometry(...q))), mat); m.renderOrder = 0.9; g.add(m); } // (England's: its own plan, england.js)
    yield;
    for (let k = Math.floor(i0 / TOWN_GRID) - 1; k <= Math.ceil(i1 / TOWN_GRID) + 1; k++) {
      for (const side of [VAL, MTN]) {
        const t = townSite(k, side);
        if (t && t.i >= i0 && t.i < i1) townPlot(t);
      }
      yield;
      const b = k * TOWN_GRID;
      if (b >= i0 && b < i1 && overpassAt(k)) {
        // The deck 8 m up, square across the road and 80 m out each side, its steel by the city; where it stops, a ramp takes over (city.js).
        const DY = 7.6, oLo = -(helixAt(k, -1)?.o ?? 80), oHi = helixAt(k, 1)?.o ?? 80, [ox, , oz] = pt(b, 0, 0), [ax, , az] = pt(b, 1, 0), hex = [0x3a7a7c, 0x5c7a8a, 0x7a4a40, 0xb0aa98][Math.floor(hash(ch('xwaySteel'), S(b).st) * 4)], xr = ((key) => (n) => hash(key, k, Math.round(n * 100)))(ch('xway')), l0 = TK.lights.length;
        const yw = Math.atan2(ax - ox, az - oz); CK.place(ox, 0, oz, yw, null); CK.deck({ o0: oLo, o1: oHi, y: DY, hex }); for (const [o, sd] of [[oLo, -1], [oHi, 1]]) if (!helixAt(k, sd)) CK.deckEnd(o, DY);
        {
          const [tx, tz] = tangent(b), y = yawAt(b);
          for (const s of [-1, 1]) {                                                    // the route board, facing each way
            const [x, , z] = ptF(b + (s * 4.76) / DS, 0, 0);
            props.add(new THREE.BoxGeometry(6.2, 2.4, 0.16), 0x3a3d42, x, DY + 0.5, z, y);
            addSign(xwaySign, 6, 2.25, x + tx * s * 0.1, DY + 0.5, z + tz * s * 0.1, s > 0 ? y : y + Math.PI);
          }
        }
        const wall = TOWN_WALL + streetOut(b); for (const o of [-72, -50, -28 - streetOut(b) / 2, -(wall + 1.4), wall + 1.4, 28 + streetOut(b) / 2, 50, 72]) {
          const [px, , pz] = pt(b, o, 0);
          if (o < oLo || o > oHi) continue; // (past where a ramp takes over)
          if (Math.abs(nearest(px, pz, { i: b }).d) < HALF + 1.5) continue; // (not in the road where it bends back under)
          CK.pier(o, DY, { lit: Math.abs(o) < 30 });
        }
        for (const e of [-1, 1]) { const o = e * (TOWN_WALL + streetOut(b) + 3.6), [px, , pz] = pt(b, e * 16, 0); if (Math.abs(nearest(px, pz, { i: b }).d) > 14) CK.under(o, e * 25, xr, e > 0 ? 1 : 100); }
        pour(l0, yw);
        // the winding ramps off its ends, a few trees in the middle
        for (const sd of [VAL, MTN]) {
          const hx = helixAt(k, sd);
          if (!hx) continue;
          const { C, e1, e2 } = hx, PHI = HTURNS * Math.PI * 2;
          const at = (f, r) => { const c = Math.cos(f), s = Math.sin(f); return [C[0] + r * (c * e1[0] + s * e2[0]), C[1] + r * (c * e1[1] + s * e2[1])]; };
          CK.place(0, 0, 0, 0, null); CK.ramp({ at, yOf: (f) => DY - (DY - 0.4) * Math.min(f / PHI, 1), R0: HR, PHI, hex, dir: e1[0] * e2[1] - e1[1] * e2[0] });
          for (let q = 0; q < 6; q++) { const a = xr(300 + q + sd * 20) * 6.28, r = 3 + 10 * xr(320 + q + sd * 20), x = C[0] + Math.cos(a) * r, z = C[1] + Math.sin(a) * r, g = treeHash(x, z); grove.put(q % 3 ? 'plain' : 'vase', g(0), x, landHeightXZ(x, z, sd, b) - 0.1, z, g(1) * 6.28, 0.8, 0.85, hued(BROADLEAF, g, 2), g(3)); }
        }
      }
    }
    yield;
    // A city fills in: more buildings wherever there's room (corners, the rows behind the
    // street front), each clear of every bit of road, the plots, the expressways and each other.
    const placed = [];
    for (const small of [false, true]) for (let j = i0; j < i1; j += 2) {
      if (j % 16 === 0) yield 'city fill';
      if (regionW(j, 'town') < 0.99 || !path.cityOf(S(j).st) || tunnelNear(j, 3)) continue;
      for (const side of [VAL, MTN]) for (const off of small ? [TOWN_WALL + 4.5, TOWN_WALL + 11, TOWN_WALL + 18, TOWN_WALL + 26] : [TOWN_WALL + 7, TOWN_WALL + 16, TOWN_WALL + 25, TOWN_WALL + 36, TOWN_WALL + 48]) {
        const fr = random(Math.floor(hash(ch(small ? 'fillS' : 'fill'), j * 2 + (side > 0 ? 1 : 0), off) * 4294967296) | 0);
        const w = small ? 5.5 + fr() * 2.5 : 8 + fr() * 6, d = small ? 5.5 + fr() * 2.5 : 8 + fr() * 6, R = Math.hypot(w, d) / 2;
        const [x, , z] = pt(j, side * (off + streetOut(j)), 0);
        let ok = !underDeck(x, z, Math.round(j / TOWN_GRID), 4.5 + R + 1) && placed.every((q) => Math.hypot(q[0] - x, q[1] - z) > q[2] + R + 0.8);
        for (let q = j - 60; q <= j + 60 && ok; q += 2) if (Math.hypot(S(q).x - x, S(q).z - z) < TOWN_WALL + streetOut(q) + R + 1) ok = false;
        for (let kk = Math.round(j / TOWN_GRID) - 4; kk <= Math.round(j / TOWN_GRID) + 4 && ok; kk++) for (const sd of [VAL, MTN]) {
          const t = townSite(kk, sd);
          if (!t) continue;
          const [lx, lz] = t.frame.local(x, z);
          if (Math.abs(lx) < t.w / 2 + R && Math.abs(lz) < t.d / 2 + R) ok = false;
        }
        if (!ok) continue;
        // facing the road: +z of its frame toward the centre line
        const nx = -side * Math.cos(S(j).h), nz = side * Math.sin(S(j).h), rx = nz, rz = -nx, yaw = Math.atan2(nx, nz);
        const at = (lx, lz) => [x + rx * lx + nx * lz, z + rz * lx + nz * lz];
        const ys = [[-1, -1], [1, -1], [-1, 1], [1, 1]].map(([a, c]) => landHeightXZ(...at((a * w) / 2, (c * d) / 2), side, j));
        const lo = Math.min(...ys), hi = Math.max(...ys);
        if (lo < -2.5 || hi - lo > 2.5) continue; // (not off the edge of the land, nor up a bank)
        placed.push([x, z, R]);
        if (path.oldOf(S(j).st)) { // (an old capital: townhouses and halls, on a stone footing where the land slopes)
          oldBlock(small || fr() < 0.5, x, hi, z, yaw, w, d, hi - lo, Math.floor(fr() * 1e9), 1);
          continue;
        }
        const id = Math.floor(fr() * 1e9), l0 = TK.lights.length; CK.place(x, hi, z, yaw);
        CK.block({ w, d, floors: small ? 2 + Math.floor(fr() * 4) : fr() < 0.4 ? 2 + Math.floor(fr() * 3) : 5 + Math.floor(fr() * 10), foot: hi - lo, r: (n) => hash(id, Math.round(n * 100), 7) }); pour(l0, yaw);
      }
    }
    yield;
    // The city behind: towers on out over the land on both sides (up the hillside too, not
    // into the sea), so from its streets it's buildings all the way back, not hills.
    {
      const placedB = [];
      for (let j = i0; j < i1; j += 2) {
        if (j % 4 === 0) yield 'city behind';
        if (regionW(j, 'town') < 0.99 || !path.cityOf(S(j).st)) continue;
        // (an old capital: its landmarks near here, everything else clear of them; each drawn
        // by the chunk its sample's in)
        const old = path.oldOf(S(j).st), lms = [];
        if (old) for (let K = Math.floor(j / 300) - 1; K <= Math.floor(j / 300) + 1; K++) for (const sd of [VAL, MTN]) {
          const l = oldLandmark(K, sd);
          if (!l) continue;
          lms.push(l);
          if (l.j !== j) continue;
          HK.place(l.x, l.hi, l.z, l.yaw); const lr = (n) => hash(ch('oldLmR'), K * 2 + (sd > 0 ? 1 : 0), Math.round(n * 100)), o = l.kind === 'pagoda' ? OT.pagoda({ r: lr, foot: l.hi - l.lo + 0.5 + HK.level(-l.w / 2, l.w / 2, l.w / 2, { w0: -l.w / 2 }).fall }) : OT.castle({ S: l.w, r: lr, foot: l.hi - l.lo + 0.5 + HK.level(-l.w / 2, l.w / 2, l.w / 2, { w0: -l.w / 2 }).fall });
          oldTrees(o.trees, l.x, l.hi, l.z, l.yaw, l.w / 2, (x, z) => landHeightXZ(x, z, sd, j));
        }
        for (const side of [VAL, MTN]) for (let off = 30; off < 260; off += 10) {
          const br = random(Math.floor(hash(ch('cityB'), j * 2 + (side > 0 ? 1 : 0), off) * 4294967296) | 0);
          const up = old ? 0 : cityUp(j, side * off), w = (9 + br() * 9) * (1 + 0.4 * up), d = (9 + br() * 9) * (1 + 0.4 * up), R = Math.hypot(w, d) / 2;
          const [x, , z] = landPt(j, side, off + streetOut(j) + (br() - 0.5) * 8, 0);
          let ok = [...placed, ...placedB].every((q) => Math.hypot(q[0] - x, q[1] - z) > q[2] + R + 0.8) && !underDeck(x, z, Math.round(j / TOWN_GRID), 4.5 + R + 1)
            && lms.every((l) => Math.hypot(l.x - x, l.z - z) > l.R + R + 1);
          for (let q = j - 120; q <= j + 120 && ok; q += 2) if (Math.hypot(S(q).x - x, S(q).z - z) < TOWN_WALL + streetOut(q) + 12 + R) ok = false;
          for (let kk = Math.round(j / TOWN_GRID) - 6; kk <= Math.round(j / TOWN_GRID) + 6 && ok; kk++) for (const sd of [VAL, MTN]) {
            const t = townSite(kk, sd);
            if (!t) continue;
            const [lx, lz] = t.frame.local(x, z);
            if (Math.abs(lx) < t.w / 2 + R && Math.abs(lz) < t.d / 2 + R) ok = false;
          }
          if (!ok) continue;
          const yaw = Math.atan2(-side * Math.cos(S(j).h), side * Math.sin(S(j).h));
          const ys = [[-1, -1], [1, -1], [-1, 1], [1, 1], [0, 0]].map(([a, c]) => landHeightXZ(x + Math.cos(yaw) * a * w / 2 + Math.sin(yaw) * c * d / 2, z - Math.sin(yaw) * a * w / 2 + Math.cos(yaw) * c * d / 2, side, j));
          const lo = Math.min(...ys), hi = Math.max(...ys);
          if (lo < -2.5) continue; // (the shore: no further)
          placedB.push([x, z, R]);
          if (old) {
            oldBlock(br() > 0.3, x, hi, z, yaw, w, d, hi - lo, Math.floor(br() * 1e9), off > 70 ? 2 : 1);
            continue;
          }
          // now and then a little park instead: a lawn behind a low kerb and a few sakura
          if (off < 130 && hash(ch('park'), Math.floor(j / 24), side > 0 ? 1 : 0) < 0.25) {
            props.add(new THREE.BoxGeometry(w + 1, 0.4, d + 1), 0x8f8b84, x, hi + 0.2, z, yaw);
            props.add(new THREE.BoxGeometry(w, 0.42, d), tone(0xb4a482, 0.06).getHex(), x, hi + 0.21, z, yaw);
            for (let t = 2 + Math.floor(br() * 3); t > 0; t--) {
              const lx = (br() - 0.5) * (w - 4), lz = (br() - 0.5) * (d - 4);
              sakura(x + Math.cos(yaw) * lx + Math.sin(yaw) * lz, hi + 0.4, z - Math.sin(yaw) * lx + Math.cos(yaw) * lz, true);
            }
            continue;
          }
          const id = Math.floor(br() * 1e9), H = 10 + br() * 17 + up * (30 + br() * 62) + (side === MTN ? Math.min(25, (hi - lo) * 0.6) : 0);
          CK.place(x, hi, z, yaw); CK.tower({ w, d, H, foot: hi - lo, far: off > 170 ? 1 : 0, r: (n) => hash(id, Math.round(n * 100), 9) });
        }
        // and farther still, plain shapes in the haze
        if (!old && j % 10 === 0) for (const side of [VAL, MTN]) for (const off of [285, 330, 380, 440, 510]) {
          const br = random(Math.floor(hash(ch('cityFar'), j * 2 + (side > 0 ? 1 : 0), off) * 4294967296) | 0), [x, , z] = landPt(j, side, off + (br() - 0.5) * 30, 0), w = 16 + br() * 14, d = 16 + br() * 12; let ok = placedB.every((q) => Math.hypot(q[0] - x, q[1] - z) > q[2] + 16);
          for (let q = j - 260; q <= j + 260 && ok; q += 4) if (Math.hypot(S(q).x - x, S(q).z - z) < 250) ok = false; if (!ok) continue; const y = landHeightXZ(x, z, side, j); if (y < -2.5) continue; placedB.push([x, z, 16]);
          const id = Math.floor(br() * 1e9), yaw = Math.atan2(-side * Math.cos(S(j).h), side * Math.sin(S(j).h)); CK.place(x, y, z, yaw); CK.tower({ w, d, H: 14 + br() * 20 + cityUp(j, side * off * 0.6) * (30 + br() * 60), foot: 6, far: 2, r: (n) => hash(id, Math.round(n * 100), 9) });
        }
      }
    }
    yield;
    // ---- a level crossing: the line across the paddies, between two tunnel portals ----
    // (the gates, lamps and trains: railway.js)
    for (let k = Math.floor(i0 / RAIL_GRID); k <= Math.floor((i1 - 1) / RAIL_GRID); k++) {
      const s = railSite(k);
      if (!s || s.i < i0 || s.i >= i1) continue;
      const P = s.P, yaw = Math.atan2(s.nx, s.nz);
      const R = (off, y, t = 0) => [s.x + s.nx * off + s.tx * t, y, s.z + s.nz * off + s.tz * t];
      // (crossing.js: stones, sleepers and rails, the planks across the road, a stone mouth and its hill at each end)
      const B = new Solid(), hh = (a, b = 0) => hash(ch('crossing') + k * 7919, a, b), n2 = (sd) => (a, b = 0) => hash(ch('crossing') + k * 7919, a, b + (sd > 0 ? 5000 : 0));
      B.k = 1; line(B, R, -HALF - 0.36, -(P + 10), n2(1)); line(B, R, HALF + 0.36, P + 10, n2(-1)); panel(B, R, HALF, hh);
      for (const sd of [VAL, MTN]) {
        const at = (off, y, t = 0) => R(sd * off, y, t), [px, , pz] = at(P, 0);
        B.place(px, 0, pz, Math.atan2(-sd * s.nx, -sd * s.nz)); portal(B, n2(sd));
        for (let n = 0; n < 7; n++) { // cedars up the hill
          const u = (rand() - 0.5) * 1.3, v = rand() * 0.75, h = 1 - u * u - v * v;
          if (h < 0.15) continue;
          const back = Math.max(4, 20 + v * 18.5 * (rand() < 0.4 ? -0.3 : 1)), [x, , z] = at(P + back, 0, u * 17);
          const top = hillTop(u * 17, -back); if (top > 1.5) cedar(x, top - 0.7, z);
        }
        for (let n = 0; n < 9; n++) { const u = -6.4 + n * 1.6 + 1.2 * (hh(n, 20) - 0.5), b = 0.9 + 1.4 * hh(n, 21), [x, , z] = at(P + b, 0, u), q = 0.7 + 0.6 * hh(n, 22); props.add(GEO.blossom, [0x3f6b35, 0x4d7a3a, 0x355e30, 0x5a8540][n % 4], x, hillTop(u, -b) + 0.25, z, n * 2.1, new THREE.Vector3(q * 1.2, q * 0.75, q)); } // bushes over the wall
        // four yellow posts at the road's corners, and on one side the relay hut
        for (const t of [-1.75, 1.75]) { const [x, , z] = at(HALF + 0.75, 0, t); B.place(x, 0, z, yaw); B.box(-0.06, 0.06, -0.6, 0.72, -0.06, 0.06, 0xd9a520, { inset: 0.01 }); B.box(-0.065, 0.065, 0.42, 0.55, -0.065, 0.065, 0x1c1c1e, { open: 'tb' }); }
        if (sd === MTN) { const [x, , z] = at(HALF + 4.2, 0, 2.6); B.place(x, 0, z, Math.atan2(-s.tx, -s.tz)); B.box(-0.75, 0.75, -1.6, 0.02, -0.5, 0.5, 0x97938a); B.box(-0.62, 0.62, 0.02, 1.75, -0.38, 0.38, 0xb5b8b0, { k: 1 }); B.box(-0.7, 0.7, 1.75, 1.86, -0.46, 0.46, 0x7d837f, { inset: 0.05 }); B.box(-0.5, 0.5, 0.15, 1.6, 0.38, 0.4, 0xa4a8a0); B.box(-0.01, 0.01, 0.15, 1.6, 0.4, 0.41, 0x4c504c); B.box(0.08, 0.12, 0.8, 1.0, 0.4, 0.43, 0x3a3d3a); for (const u of [-0.3, 0.3]) for (let q = 0; q < 4; q++) B.box(u - 0.12, u + 0.12, 1.3 + q * 0.06, 1.33 + q * 0.06, 0.4, 0.41, 0x4c504c); }
      }
      yield 'crossing'; B.into(props);
      const flat = (w, d, col, off, y, t = 0) => {
        props.add(new THREE.PlaneGeometry(w, d).rotateX(-Math.PI / 2), col, ...R(off, y, t), yaw);
        const g = props.list.at(-1), p = g.attributes.position, an = g.attributes.anchor;
        for (let q = 0; q < p.count; q++) an.setXY(q, p.getX(q), p.getZ(q));
      };
      for (const sd of [VAL, MTN]) flat(0.45, HALF - 0.5, 0xf2f0ea, sd * HALF / 2, 0.032, -sd * 6.5);
    }
    // ---- an industrial bay: the boundary walls, a pipe rack, and the plants behind ----
    if (regionW(i0, 'industry') > 0 || regionW(i1, 'industry') > 0) {
      const D = docks.kit(), W = D.W = works.kit(D, { lift: liftRigidY });
      W.bay({ landPt, heightAt, HALF, VAL, MTN, S, ok: (i, m) => regionW(i, 'industry') > 0.99 && !tunnelNear(i, m), h: (n, i) => hash(ch('bay'), n, i) }, i0, i1);
      for (let k = Math.floor(i0 / IND_GRID) - 1; k <= Math.ceil(i1 / IND_GRID) + 1; k++) for (const side of [VAL, MTN]) for (const row of [0, 1]) {
        const t = industrySite(k, side, row); if (!t || t.i < i0 || t.i >= i1) continue; yield 'plant';
        const r = random(Math.floor(hash(ch('indR'), k, (side > 0 ? 1 : 0) + row * 2) * 4294967296) | 0), { L, D: d, H, kind } = t; D.place(t.x, t.y0, t.z, t.yaw + (side > 0 ? Math.PI : 0)); // (+u toward the road)
        if (kind === 'tank') { if (r() < 0.45) { W.bund(d / 2, L / 2); W.tank(0, 0, d / 2 - 2, H, r, { num: 1 + Math.floor(r() * 60) }); } else W.farm({ rows: 2, cols: 2, R: (d / 2 - 1.5 - 2.4) / 2, h: H, gap: 2.4, r }); }
        else if (kind === 'column') W.column({ H, r }); else if (kind === 'plant') W.plant({ D: d, L, H, r }); else if (kind === 'sphere') W.sphere({ R: d / 2 - 1.6, cy: H - d / 2 + 1.6, r }); else if (kind === 'stack') W.stack({ H, r }); else W.flare({ H, r });
      }
      D.B.into(props); if (D.B.cars) carsHere.push([D.B.cars]); for (const m of [...D.meshes(), ...W.meshes()]) g.add(m); if (D.smokes.length) g.add(houses.smoke(D.smokes, (x, y, z) => liftRigidY(x, y, z)));
      glares.push(...D.flares);
      if (D.pools.length) { const m = new THREE.Mesh(mergeGeometries(D.pools.map((q) => poolGeometry(...q))), streetPoolMat); m.renderOrder = 0.9; g.add(m); }
    }
    // ---- the tea fields' frost fans and sheds (tea.js) ----
    for (const q of tea.things(i0, i1)) {
      const { x, y, z, yaw } = q, r = (n) => hash(ch('teaPart'), q.key * 2 + (q.side > 0 ? 1 : 0), n), sn = Math.sin(yaw), cs = Math.cos(yaw), at = (a, f) => [x + cs * a + sn * f, z - sn * a + cs * f];
      props.anchor = [x, z];
      if (q.kind === 'fan') { // a steel pole, an arm leaning out from its top, a finned motor and three twisted blades looking down over the rows
        const H = 6.1 + 0.9 * r(0), white = r(1) < 0.75 ? 0xdcdfe0 : 0xb9bec2, tip = 0.5;
        props.add(TEA_FAN.pole, white, x, y - 0.3, z, 0, new THREE.Vector3(1, H + 0.3, 1));
        { const [a, b] = at(0, 0.16); props.add(TEA_FAN.arm, 0xaab0b4, a, y + H + 0.12, b, yaw, null, -0.75); }
        { const [a, b] = at(0, 0.5); props.add(TEA_FAN.motor, 0x8b9196, a, y + H + 0.36, b, yaw, null, tip); }
        { const [a, b] = at(0, 0.92); props.add(TEA_FAN.blades[Math.floor(r(2) * 3)], 0xe9ecec, a, y + H + 0.13, b, yaw, null, tip); }
        if (r(3) < 0.4) { const [a, b] = at(0.17, 0); props.add(TEA_FAN.box, 0xc9c6ba, a, y + 1.5, b, yaw); }
      } else { // a tea shed: old boards, a rusty tin roof, the door toward the road
        const box = (bw, bh, bd, c, a, b, up) => { const [px, pz] = at(a, b); props.add(new THREE.BoxGeometry(bw, bh, bd), c, px, y + up, pz, yaw); }, wood = [0x7d6b56, 0x877763, 0x6f6152][Math.floor(r(0) * 3)], roof = [0x8c4f38, 0x7a5a48, 0x5f7480][Math.floor(r(1) * 3)];
        box(4.6, 1.4, 3.6, 0x96918a, 0, 0, -0.62); box(4.2, 2.3, 3.2, wood, 0, 0, 1.2); box(1.5, 1.8, 0.08, 0x4a3f34, -0.9, 1.62, 1); box(0.9, 0.7, 0.08, 0x39434a, 1.1, 1.62, 1.4);
        for (const a of [-2.1, -0.05, 2.1]) box(0.14, 2.3, 0.14, 0x5a4c3d, a, 1.62, 1.2);
        props.add(gableRoof(4.2, 3.2, 0.5, 1), roof, x, y + 2.35, z, yaw);
      }
      props.anchor = null;
    }
    if (windows.length) {
      // (every window anchored: those not set by their house, at their own centre)
      const ctr = new THREE.Vector3();
      const all = windows.map((gg) => { if (gg.attributes.anchor) return gg; gg.computeBoundingBox(); gg.boundingBox.getCenter(ctr); return anchored(gg, ctr.x, ctr.z); });
      const m = new THREE.Mesh(mergeGeometries(all), windowGlowMat);
      m.userData.keepNormals = true;
      g.add(m);
    }
    yield;
    // Trees on an old capital's plots: [u, w, kind, size, height] in the plot's frame; ground: the land's height, for those past `half`.
    function oldTrees(list, x0, y0, z0, yaw, half = 1e9, ground = null) {
      const c = Math.cos(yaw), s = Math.sin(yaw);
      for (const [u, w, kind, k, v = 0] of list) {
        const x = x0 + c * u + s * w, z = z0 - s * u + c * w, g = treeHash(x, z), y = Math.max(Math.abs(u), Math.abs(w)) > half && ground ? ground(x, z) - 0.05 : y0 + v;
        if (kind === 'pine') grove.put('niwaki', g(0), x, y, z, g(2) * 6.28, k * 1.7, k * 1.7, hued([0x2f5a40, 0x2b5340, 0x35604a], g, 3)); else if (kind === 'cherry') grove.put('smallCherry', g(0), x, y, z, g(2) * 6.28, k, k, hued(BLOSSOM, g, 3));
        else grove.put(kind === 'maple' ? 'plain' : 'wall', g(0), x, y, z, g(2) * 6.28, k * 0.75, k * 0.75, hued([0x4a7a3a, 0x55803e, 0x3f6e38], g, 3));
      }
    }
    // An old capital's blocks behind the street (oldtown.js): two or three townhouses side by side, or a hall. far: 1 over the front row's roofs, 2 in the distance.
    function oldBlock(homes, x, y, z, yaw, w, d, drop, id, far) {
      const r = (n) => hash(id, Math.round(n * 100), 5); HK.place(x, y, z, yaw);
      if (!homes && w > 13) { OT.hall({ w: w - 3.6, d: Math.min(d - 3.6, (w - 3.6) / 1.3), r, far, low: drop + 0.5 }); return; }
      const n = Math.max(1, Math.round(w / 6.5)); for (let k = 0; k < n; k++) HK.within(-w / 2 + (w * (k + 0.5)) / n, 0, 0, 0, () => OT.machiya({ w: w / n - 0.05, d, r: (q) => r(q + 1000 * k), far, ends: [k === 0, k === n - 1], low: drop + 0.5 }));
    }
    // The light that things built since n0 throw on the ground (their frame turned by yaw).
    function pour(n0, yaw) { for (let q = n0; q < TK.lights.length; q++) { const [x, y, z, a, b, k = 0.8] = TK.lights[q]; (k < 0 ? warmPools : townPools).push(poolGeometry([x, y + 0.12, z], [a * Math.cos(yaw), 0, -a * Math.sin(yaw)], [b * Math.sin(yaw), 0, b * Math.cos(yaw)], Math.abs(k))); } }
    // A town plot (townSite): its frame's +z toward the road, the front (wall line) at
    // lz = d / 2, its sides the lines t.eL / t.eR (not square on a curve): everything is
    // sized and placed to fit between them, clear of the neighbours' walls.
    function townPlot(t) {
      const tr = random(Math.floor(t.seed * 4294967296) | 0);
      const at = t.frame, yaw = at.yaw, D = t.d, y0 = t.pad, span = t.span;
      const box = (w, ht, d, col, lx, y, lz, ry = 0) => { const [x, z] = at(lx, lz); props.add(new THREE.BoxGeometry(w, ht, d), col, x, y, z, yaw + ry); };
      const glassAt = (list, w, ht, lx, y, lz, ry = 0) => { const gg = new THREE.BoxGeometry(w, ht, 0.05); gg.rotateY(yaw + ry); const [x, z] = at(lx, lz); gg.translate(x, y, z); list.push(gg); };
      const front = D / 2;
      // The block wall (burokku-bei): grey concrete blocks, a row of patterned blocks along
      // it, a darker cap. Between two points of the frame, at any angle.
      const old = path.oldOf(S(t.i).st); // (an old capital's walls: white plaster under a tiled cap)
      const BLOCK = old ? 0xf1ece0 : tone(0xaaa69d, 0.05).getHex(), CAP = old ? 0x3e4858 : 0x83807a, PATTERN = old ? 0xd8cfb8 : 0x6f6c66;
      const wallRun = ([ax, az], [bx, bz], ht, pattern = true) => {
        const len = Math.hypot(bx - ax, bz - az);
        if (len < 0.3) return;
        if (old) { if (t.type !== 'tower' && ht > 1) { const [cx, cz] = at(0, 0); HK.place(cx, y0, cz, yaw); HK.within((ax + bx) / 2, 0, (az + bz) / 2, Math.atan2(-(bz - az), bx - ax), () => { HK.anchor(null); OT.wall(-len / 2, len / 2, 0, { h: 1.7, tint: 0xe4dccb }); }); } return; } // (an old capital's: earth walls under tiles)
        const ry = Math.atan2(-(bz - az), bx - ax), ux = (bx - ax) / len, uz = (bz - az) / len;
        // on a slope: down in steps of about a block, each length by its own lower end
        const [wx0, wz0] = at(ax, az), [wx1, wz1] = at(bx, bz), dropW = Math.abs(liftRigidY(wx0, y0, wz0) - liftRigidY(wx1, y0, wz1));
        if (dropW > 0.15 && len > 1.6) {
          const n = Math.min(Math.floor(len / 0.8), Math.round(dropW / 0.2) || 1);
          for (let k = 0; k < n; k++) { const f = (k + 0.5) / n, l = len / n, X = ax + (bx - ax) * f, Z = az + (bz - az) * f; box(l, ht + 0.35, 0.16, BLOCK, X, y0 + ht / 2 - 0.275, Z, ry); box(l + 0.02, 0.07, 0.22, CAP, X, y0 + ht - 0.07, Z, ry); }
          return;
        }
        const mx = (ax + bx) / 2, mz = (az + bz) / 2;
        box(len, ht, 0.16, BLOCK, mx, y0 + ht / 2 - 0.1, mz, ry);
        box(len + 0.02, 0.07, 0.22, CAP, mx, y0 + ht - 0.07, mz, ry);
        if (pattern) for (let d = 0.8; d < len - 0.4; d += 1.6) box(0.36, 0.3, 0.18, PATTERN, ax + ux * d, y0 + ht - 0.45, az + uz * d, ry);
      };
      const fz = front - 0.08, fl = t.lineX(t.eL, fz), fr = t.lineX(t.eR, fz);
      // Side walls: each plot builds the one on its i0 boundary (shared with the plot
      // before), and the i1 one too where no plot follows. Inset 0.6 from the front, the
      // gate posts' room.
      // A full wall unless both plots either side are konbini car parks (a low kerb then).
      const sideWall = (e, tall) => { const p = (lz) => [t.lineX(e, lz), lz]; wallRun(p(front - 0.15), p(-front + 0.6), tall ? 1.15 : 0.35, false); };
      const kk = Math.round(t.i0 / TOWN_GRID), prev = townSite(kk - 1, t.side), next = townSite(kk + 1, t.side);
      sideWall(t.e0, t.type !== 'konbini' || (prev && prev.type !== 'konbini'));
      if (!next) sideWall(t.e1, t.type !== 'konbini');
      // Houses, shops and lots: town.js (every choice from this plot's own numbers).
      const pr = ((key, id) => (n) => hash(key, id, Math.round(n * 100)))(ch('town' + t.type), kk * 2 + (t.side > 0 ? 1 : 0)), [px0, pz0] = at(0, 0), lights0 = TK.lights.length;
      const plot = () => { TK.place(px0, y0, pz0, yaw); const [a, b] = span(-front + 0.4, front - 0.2); return { lo: a + 0.12, hi: b - 0.12, fl, fr, front, back: -front, r: pr, old, no: kk + (t.side > 0 ? 3 : 0) }; };
      if (t.type === 'house') {
        const o = TK.house(plot());
        if (o.garden && o.space > 1.7) { const [x, z] = at(...o.garden), g = treeHash(x, z); grove.put('dome', g(0), x, y0 + 0.05, z, g(1) * 6.28, 1, 1, g(2) < 0.3 ? [0xd982ac, 0xc9649c, 0xefc4d6][Math.floor(g(3) * 3)] : hued([0x3e6a35, 0x48743a], g, 4)); } // (one in three an azalea)
        if (o.free && pr(170) < 0.5) { const [x, z] = at(...o.corner), g = treeHash(x, z), k = 0.78 + 0.2 * g(1); grove.put('niwaki', g(0), x, y0, z, g(2) * 6.28, k, k, hued([0x2f5a40, 0x2b5340, 0x35604a], g, 3)); }
      } else if (t.type === 'tower' && old) {
        // An old capital's street front: a row of machiya on the pavement line, or on a wide
        // plot a palace hall set back behind its white wall (tsuiji-bei), a gate and lanterns.
        const [lo, hi] = span(-front + 0.4, front - 0.2), hw = hi - lo; HK.place(px0, y0, pz0, yaw);
        if (hw > 13.5 && pr(1) < 0.45) {
          const o = OT.court({ lo, hi, front: front - 0.1, back: -front, r: (n) => pr(n + 2000) }); oldTrees(o.trees, px0, y0, pz0, yaw);
          for (const [u, w] of o.lanterns) { const [x, z] = at(u, w); lanternAt('standard', 2.2, x, y0, z, yaw); }
        } else {
          const dep = Math.min(D - 1.5, 9 + pr(2) * 3), n = Math.max(1, Math.round(hw / 6.1)), cut = Array.from({ length: n + 1 }, (_, k) => lo + 0.05 + (hw - 0.1) * (k + (k && k < n ? (pr(10 + k) - 0.5) * 0.3 : 0)) / n), old2 = (q) => q && q.type === 'tower';
          for (let k = 0; k < n; k++) HK.within((cut[k] + cut[k + 1]) / 2, 0, front - 0.45 - dep / 2, 0, () => OT.machiya({ w: cut[k + 1] - cut[k] - 0.04, d: dep, r: (q) => pr(q + 3000 + 500 * k), ends: [k === 0 , k === n - 1] }));
        }
      } else if (t.type === 'tower') { // a city's street front: two or three narrow buildings side by side (city.js)
        const [a, b] = span(-front + 1, front); CK.place(px0, y0, pz0, yaw); CK.row({ lo: a + 0.1, hi: b - 0.1, front, back: -front, r: pr, mood: hash(ch('cityMood'), S(t.i).st) });
      } else if (t.type === 'park') {
        const [a, b] = span(-front + 0.5, front - 0.2); CK.place(px0, y0, pz0, yaw);
        for (const [u, w, kind] of CK.park({ lo: a + 0.12, hi: b - 0.12, front, back: -front, r: pr })) { const [x, z] = at(u, w), g = treeHash(x, z), s = { big: 0.82, huge: 1.2, small: 0.6, cherry: 0.8 }[kind] * (0.94 + 0.12 * g(1)); if (kind === 'cherry') grove.put('smallCherry', g(0), x, y0, z, g(2) * 6.28, s, s, hued(BLOSSOM, g, 3)); else grove.put(kind === 'huge' ? 'wall' : kind === 'big' ? 'vase' : 'plain', g(0), x, y0, z, yaw - Math.PI / 2, s, s, hued(BROADLEAF, g, 3), g(4)); }
      } else if (t.type === 'lot') {
        const o = TK.lot(plot());
        if (o.stall && pr(171) < 0.7) TK.lights.push(TK.stall(o.stall[0], o.stall[1], (n) => pr(n + 7000)));
      } else {
        const o = plot(), [plo, phi] = span(front - 8, front), [slo, shi] = span(-front + 0.5, front - 7.6);
        TK.shop({ ...o, lo: slo + 0.1, hi: shi - 0.1, plo: plo + 0.1, phi: phi - 0.1 });
      }
      pour(lights0, yaw);
    }
    // An old house on its plot (house.js): its draws in the order they always had, so the same plot keeps its size of roof, its wood, store and tree.
    function house(h) {
      const hr = random(Math.floor(h.seed * 4294967296) | 0), W = h.w, D = h.d, at = h.frame, yaw = at.yaw, id = Math.round(h.i) * 2 + (h.side > 0 ? 1 : 0), key = ch('oldHouse'), q = (n) => hash(key, id, Math.round(n * 100));
      // (on a slope: the yard's higher front corner sets the level, and what the ground does is told from there)
      const Y = h.pad, eL = at(-W / 2 - 0.95, D / 2 + 2.72), eR = at(W / 2 + 0.95, D / 2 + 2.72), up = ([x, z]) => liftRigidY(x, Y, z) - Y, own = up(eL) >= up(eR) ? eL : eR, own0 = up(own);
      const groundAt = (lx, lz) => { const [x, z] = at(lx, lz), y = landHeightXZ(x, z, h.side, h.i); return y + (liftY(y, z) - y) - own0; };
      for (let k = 0; k < 3; k++) tone(0x808080, 0.1); // (the chunk's own draws, kept in step for what is built after it)
      const tq = hr(), roofs = tq < 0.6 ? [0x454c57, 0x4b525b, 0x40464f] : tq < 0.85 ? [0x3a3d42, 0x35383d] : [0x6a4636, 0x5f4034], hex = roofs[Math.floor(q(1) * roofs.length)];
      const bays = Math.max(3, Math.round(W / 1.8)); for (let t = 0; t < bays; t++) if (t !== Math.floor(bays / 2)) hr(); hr(); hr();
      const two = !h.thatch && hr() < 0.3; hr(); if (h.thatch) { tone(0x808080, 0.1); tone(0x808080, 0.1); } if (two) { hr(); hr(); hr(); }
      const walled = hr() < 0.55; if (!walled) rand(); const lit = hr() < 0.6, woodSide = hr() < 0.5 ? -1 : 1, wood = hr() < 0.55;
      const kq = q(2), kind = two ? 'two' : kq < 0.55 ? 'hipgable' : kq < 0.83 ? 'gable' : 'hip';
      const stand = (lx, y, lz, turn, f) => { const [x, z] = at(lx, lz); HK.place(x, y, z, yaw + turn); HK.anchor(own); f(); };
      let g0; stand(0, Y, 0, 0, () => {
        const thatchQ = q(3); g0 = h.thatch ? HK.farm({ W, D, r: q, fresh: q(4) < 0.16, ridge: thatchQ < 0.5 ? 'saddle' : thatchQ < 0.75 ? 'cross' : thatchQ < 0.93 ? 'bamboo' : 'iris' }) : HK.old({ W, D, kind, roof: hex, porch: q(5) < 0.32, r: q });
        if (g0.smoke && q(6) < 0.45) HK.steam(...g0.smoke, { n: 5, size: 0.8, smoke: true, r: q });
      });
      // The bath's or the storehouse's own place beside it, away from the firewood.
      let kuraSide = 0; const sx = -woodSide, clear = (lx, lz, a, b) => [-1, 1].every((s) => [-1, 1].every((t) => { const [x, z] = at(lx + s * a, lz + t * b), n = nearest(x, z, { i: h.i }); return h.side * n.d > limit(n.i, h.side) + 0.7; }));
      const under = (lx, lz, a, b) => { const ys = [-1, 0, 1].flatMap((s) => [-1, 0, 1].map((t) => groundAt(lx + s * a, lz + t * b))); return [Math.min(...ys), Math.max(...ys)]; };
      if (hash(ch('onsen'), Math.round(h.i)) < 0.25) {
        const lx = sx * (W / 2 + 3.05), lz = -D / 4, [lo, hi] = under(lx, lz, 1.95, 2.5);
        if (hi - lo < 8 && clear(lx, lz, 2, 2.5)) {
          kuraSide = sx; const gy = Math.max(hi + 0.06, Y + 0.02), bq = q(7); for (let k = 0; k < 12; k++) tone(pick(COL.rock), 0.15);
          stand(lx, gy, lz, 0, () => { HK.yard({ u0: -1.98, u1: 1.98, w0: -2.5, w1: 2.5, r: (n) => q(n + 3000), lift: 0.02, hex: [0x8a8478, 0x7f7a6f, 0x959084], ground: (u, w) => groundAt(lx + u, lz + w) - gy }); HK.bath({ kind: bq < 0.6 ? 'green' : bq < 0.85 ? 'tub' : 'milky', r: (n) => q(n + 4000) }); });
        }
      }
      if (hr() < 0.35 && !kuraSide) {
        const lx = sx * (W / 2 + 3.25), lz = -D / 4, [lo, hi] = under(lx, lz, 1.7, 2.2);
        if (hi - lo < 1.5 && clear(lx, lz, 1.9, 2.7)) { kuraSide = sx; stand(lx, hi, lz, 0, () => HK.kura({ kind: q(8) < 0.16 ? 'black' : 'white', roof: hex, r: (n) => q(n + 5000), foot: hi - lo + 0.4 })); }
      }
      // The yard on its stone walls, and what closes it toward the road: a wall, a hedge on its edging, half and half, or a bamboo screen by a bath.
      const u0 = -W / 2 - 0.95, u1 = W / 2 + 0.95, w0 = -D / 2 - 0.75, w1 = D / 2 + 2.72, front = D / 2 + 2.42; let drop = 0; for (let k = 0; k <= 6; k++) drop = Math.max(drop, Y - groundAt(u0 + (u1 - u0) * k / 6, w1 + 0.1));
      stand(0, Y, 0, 0, () => {
        HK.yard({ u0, u1, w0, w1, r: q, ground: (u, w) => groundAt(u, w) - Y, hex: h.thatch ? [0x8a7655, 0x80704f, 0x94805e] : [0x9b937f, 0x928a76, 0xa39b88] });
        const shut = drop > 0.95, u = Math.max(u0 + 1.8, Math.min(u1 - 1.8, g0.dx)), half = 0.75, gq = q(9), kindG = walled ? (gq < 0.62 ? 'wall' : 'half') : gq < 0.75 ? 'hedge' : 'fence', gate = !shut && !h.thatch && q(10) < 0.2, parts = shut ? [[u0 + 0.1, u1 - 0.1]] : [[u0 + 0.1, u - half - 0.3], [u + half + 0.3, u1 - 0.1]];
        if (!shut) HK.entry({ u, w: front, to: [g0.dx, D / 2 + 0.5], gate, half, roof: hex, r: q });
        parts.forEach(([a, b], n) => {
          if (b - a < 0.5) return; const as = kindG === 'half' ? (n ? 'hedge' : 'wall') : kindG, rr = (m) => q(m + 6000 + n * 1500);
          if (as === 'wall') HK.lowWall(a, b, front, rr, { h: 0.6 }); else if (as === 'fence') HK.bambooFence(a, b, front, rr, { h: 1.15 });
          else { const m = Math.max(3, Math.round((b - a) / 1.1)), tg = treeHash(...at(0, front)), red = tg(0) < 0.16; // (one in six of the red photinia)
            grove.hedge(Array.from({ length: m }, (_, k) => { const lx = a + 0.12 + (b - a - 0.24) * k / (m - 1), [x, z] = at(lx, front), [x1, z1] = at(lx, front + 1); return { p: [x, Y + 0.06 + own0 - up([x, z]), z], n: [x1 - x, z1 - z], w: hash(ch('hedge'), Math.round(x * 8), Math.round(z * 8)) }; }), { d: 0.62, h: 1.0, hex: red ? 0x8a3f34 : hued([0x3f6a34, 0x38602f, 0x4a7640], tg, 1) }); }
        });
      });
      if (lit) { const lx = (g0.dx > 0 ? -1 : 1) * (W / 2 - 0.5), lz = D / 2 + 1.55, [x, z] = at(lx, lz), low = hash(ch('gardenLamp'), Math.round(x * 4), Math.round(z * 4)) < 0.45; lanternAt(low ? 'snow' : 'square', low ? 0.95 : 1.45, x, Y + 0.05 + own0 - up([x, z]), z, yaw); }
      if (wood) stand(woodSide * (W / 2 + 0.36), Y + 0.05, -D * 0.12, woodSide * Math.PI / 2, () => HK.wood({ L: Math.min(3.4, D * 0.55), h: q(11) < 0.5 ? 1.25 : 1.1, r: q }));
      if (hr() < 0.45) {
        // a cherry beside the house, its crown clear of the eaves; not where it would reach out over the road
        const s = kuraSide ? -kuraSide : hr() < 0.5 ? -1 : 1, lx = s * (W / 2 + 5.2), [x, z] = at(lx, 0), [ex, ez] = at(lx, 4), hh = nearest(ex, ez, { i: h.i });
        if (h.side * hh.d > limit(hh.i, h.side) + 0.5) sakura(x, landHeightXZ(x, z, h.side, h.i) - 0.35, z, true);
      }
    }

    yield;
    // Shafts of sun slanting down through gaps in the canopy: only where the side of the
    // road toward the sun is open wood (thick, no cliff, no tunnel), coming down out of
    // those trees across the road. The sun is low, so they run long and shallow; each
    // one's whole length (sampled along it) has to stay over that wood, not a cliff.
    // Sun through the trees: every 40 to 90 m of wood one gap in the crowns lets a family of shafts down.
    const shafts = { p: [], ray: [], wood: [], k: [] };
    for (let b = Math.floor(i0 / 30); b * 30 < i1; b++) for (const side of [MTN, VAL]) {
      const h = (q) => hash(ch('shaft'), b * 2 + (side > 0 ? 1 : 0), q), i = b * 30 + Math.floor(h(0) * 30);
      const wood = (j) => !isCliff(j, side) && (noise(`canopy${side}`, j, 30) > 0.05 || regionW(j, 'forest') > 0.5 || bambooZone(j, side)) && !(side === VAL && S(j).lay > 0) && S(j).br < 0 && !inTown(j) && regionW(j, 'village') === 0 && abroad(j) <= 0.5; // (England has no roadside wood for them)
      if (i < i0 || i >= i1 || h(1) < 0.18 || tunnelNear(i, 6) || !wood(i) || !wood(i - 5) || !wood(i + 5)) continue;
      const out = [Math.cos(S(i).h) * side, -Math.sin(S(i).h) * side], top = 7.5 + 2.5 * h(2);
      for (let q = 0, n = 5 + Math.floor(h(3) * 5); q < n; q++) {
        const g = (e) => h(10 + q * 5 + e), j = i + (g(0) - 0.5) * 6, [x, , z] = between((e) => pt(e, side * HALF * (-0.75 + 1.7 * g(1)), 0), Math.min(i1 - 1, Math.max(i0, j))), w = 0.12 + 0.5 * g(2) ** 2;
        for (const r of [w, -w * 1.1]) for (const [u, t] of [[-1, 0], [1, 0], [1, 1], [-1, 0], [1, 1], [-1, 1]]) { shafts.p.push(x, 0.02, z); shafts.ray.push(u, t, r); shafts.wood.push(out[0], out[1], top); shafts.k.push(0.55 + 0.45 * g(3)); }
      }
    }
    if (shafts.p.length) {
      const geo = new THREE.BufferGeometry();
      for (const [name, list, n] of [['position', shafts.p, 3], ['ray', shafts.ray, 3], ['wood', shafts.wood, 3], ['strength', shafts.k, 1]]) geo.setAttribute(name, new THREE.Float32BufferAttribute(list, n));
      const m = new THREE.Mesh(geo, sunShaftMat);
      m.userData.keepNormals = true;
      m.frustumCulled = false; // (they reach far past their feet)
      m.renderOrder = 5;
      g.add(m);
    }

    const stalls = TK.night(); // (a food stall: only out after dark)
    if (stalls.length) {
      const night = new THREE.Group();
      night.add(...stalls);
      night.visible = CL.lamps > 0.35;
      nightGroups.push(night);
      g.add(night);
    }
    if (path.wides.some((w) => w.b >= i0 && w.a < i1)) { // (what stands along a freeway: freeway.js)
      const glow = []; yield* freeway.dress(i0, i1, { K, HK, CK, addSign, pour, lens: (x, y, z, yaw, w, l, i) => { const q = new THREE.BoxGeometry(w, 0.05, l); q.rotateY(yaw); q.translate(x, y, z); glow.push(q); const c = Math.cos(S(i).h), s = Math.sin(S(i).h), sd = (x - S(i).x) * c - (z - S(i).z) * s > 0 ? 1 : -1, [px, , pz] = pt(i, sd * 8, 0); warmPools.push(poolGeometry([px, 0.04, pz], [s * 7, 0, c * 7], [c * 6, 0, -s * 6], 0.75)); glares.push([x, y - 0.05, z, 1.8, 1.4, 0xffa23e]); if ((i & 7) < 3) lamps.push({ i, x, z, y: y - 0.2, sodium: true }); } });
      if (glow.length) g.add(new THREE.Mesh(mergeGeometries(glow), townLensMat)); yield 'freeway'; avenue.dress(i0, i1, { K, HK, addSign, grove, stood: [] }); yield 'avenue';
    }
    if (path.forks.some((f) => f.x && f.X >= i0 && f.X < i1)) { crossroads.dress(i0, i1, { K, TK, HK, TR, Z, grove, addSign, group: g, liftRigidY, shut: shutForks }); yield 'crossroads'; }
    Z.B.into(props); for (const m of Z.meshes()) g.add(m); HK.B.into(props); for (const m of outdoors.meshes(HK.B.outs, hash(ch('hours'), i0) * 0.9 - 0.45)) g.add(m); if (HK.B.cars) carsHere.push([HK.B.cars]); for (const m of [...HK.meshes(), ...TK.meshes(), ...CK.meshes(), ...TR.meshes()]) g.add(m); TR.solid.into(props);
    if (TR.lights.length) townPools.push(...TR.lights.map(([x, y, z, a, b]) => poolGeometry([x, y + 0.14, z], [a, 0, 0], [0, 0, b], 0.8)));
    for (const [L, mat] of [[townPools, streetPoolMat], [warmPools, townPoolMat]]) if (L.length) { const m = new THREE.Mesh(mergeGeometries(L), mat); m.renderOrder = 0.9; g.add(m); }
    if (props.list.length) g.add(props.mesh(propMat));
    if (path.forks.some((f) => f.e >= i0 && f.F - 60 <= i1)) { // (what stands at a fork: fork.js)
      forks.detail(i0, i1, { K, addSign, cedar, limit, heightAt, closed: () => shutForks, tree: (kind, q, x, y, z, yaw, s, sy, hex, mh = -1) => { stood.push([x, z]); grove.put(kind, q, x, y, z, yaw, s, sy, hex, mh); }, shrine: (...a) => hellas.shrine(a[0], null, ...a.slice(1)),
        bush: (x, y, z, r, h) => props.add(GEO.blossom, new THREE.Color([0x3f6b35, 0x4d7a3a, 0x355e30, 0x5a8540][Math.floor(h * 3.99)]).multiplyScalar(0.92 + 0.14 * h).getHex(), x, y, z, h * 40, new THREE.Vector3(r * (1 + h * 0.4), r * 0.72, r)),
        grove: (x, y, z, h) => { stood.push([x, z]); grove.put(h < 0.5 ? 'dome' : 'thorn', h, x, y, z, h * 60, 0.75 + 0.3 * h, 0.75 + 0.3 * h, [0x55693a, 0x5f7340, 0x4d6035][Math.floor(h * 2.99)]); } }); yield 'fork things'; }
    { // what stands beside a crest a car can fly over, and the warning before it (crestwall.js)
      const net = { pos: [], uv: [], color: [] }; crest.build(i0, i1, K, { net }); crest.signs(i0, i1, addSign, K);
      const lamps = []; hellas.dress(i0, i1, { K, addSign, glow: (x, y, z, yaw, w, h, d, ax, az) => { const q = new THREE.BoxGeometry(w, h, d); q.rotateY(yaw); q.translate(x, y, z); q.setAttribute('anchor', new THREE.Float32BufferAttribute(Array.from({ length: q.attributes.position.count * 2 }, (_, k) => (k & 1 ? az : ax)), 2)); lamps.push(q); glares.push([x, y, z, 0.9, 0.9, 0xffb050, 0, ax, az]); } }); if (lamps.length) g.add(new THREE.Mesh(mergeGeometries(lamps), townLensMat));
      if (net.pos.length) { const G = new THREE.BufferGeometry(); for (const [k, n, l] of [['position', net.pos, 3], ['uv', net.uv, 2], ['color', net.color, 3]]) G.setAttribute(k, new THREE.Float32BufferAttribute(n, l)); G.computeVertexNormals(); g.add(new THREE.Mesh(G, netMat)); } yield 'crest'; }
    for (const m of [...grove.meshes(), ...K.meshes()]) { g.add(m); yield; }
    if (ED.smokes.length) g.add(houses.smoke(ED.smokes, (x, y, z) => liftRigidY(x, y, z)));
    { const t = layby.detail(i0, i1); if (t?.cars) carsHere.push([t.cars]); if (t?.p.length) { const m = new THREE.Mesh(t.geometry(), propMat); m.castShadow = m.receiveShadow = true; g.add(m); } }
    const docked = new Props(), D = docked.D = docks.kit(); D.W = works.kit(D);
    ports.draw(docked, i0, i1); D.B.into(docked); if (D.B.cars) carsHere.push([D.B.cars, true]); for (const m of [...D.meshes(), ...D.W.meshes()]) { m.userData.final = true; g.add(m); }
    for (const warm of [0, 1]) { const L = D.pools.filter((q) => +(q[3] < 0) === warm); if (L.length) { const m = new THREE.Mesh(mergeGeometries(L.map((q) => poolGeometry(q[0], q[1], q[2], Math.abs(q[3] ?? 1)))), warm ? townPoolMat : streetPoolMat); m.renderOrder = 0.9; m.userData.final = true; g.add(m); } } // (below 0: a warm lamp's)
    if (D.flares.length) { const m = new THREE.Mesh(glareCards(D.flares), glareMat); m.name = 'glare'; m.renderOrder = 6; m.userData.final = true; m.raycast = () => {}; g.add(m); }
    if (docked.list.length) { const m = docked.mesh(propMat); m.userData.final = true; g.add(m); }
    for (const edges of [verge.detail(i0, i1), dirt.detail(i0, i1), pave.detail(i0, i1)]) {
      if (!edges) continue;
      const geo = new THREE.BufferGeometry();
      geo.setAttribute('position', new THREE.Float32BufferAttribute(edges.pos, 3)); geo.setAttribute('color', new THREE.Float32BufferAttribute(edges.rgb, 3)); geo.computeVertexNormals();
      const m = new THREE.Mesh(geo, weedMat); m.receiveShadow = true; g.add(m);
    }
    yield;
    if (petals.p.length) { const m = new THREE.Mesh(petals.geometry(), groundMat); m.receiveShadow = true; g.add(m); }
    g.add(signs);
    glares.push(...ED.flares);
    if (glares.length) { const m = new THREE.Mesh(glareCards(glares), glareMat); m.name = 'glare'; m.renderOrder = 6; m.castShadow = m.receiveShadow = false; m.raycast = () => {}; m.userData.keepNormals = true; g.add(m); }
    return { group: g, own, lamps, carsHere };
  }

  // ---- the sea, and what's far across it (these move with the camera) ----
  const seaTris = new Tris();
  {
    const R = 14000, seg = 48, col = new THREE.Color(COL.sea);
    for (let k = 0; k < seg; k++) {
      const a0 = (k / seg) * Math.PI * 2, a1 = ((k + 1) / seg) * Math.PI * 2;
      for (const [r0, r1] of [[0, 600], [600, 1400], [1400, 3000], [3000, R]]) {
        seaTris.quad(
          [Math.cos(a0) * r0, SEA, Math.sin(a0) * r0], [Math.cos(a0) * r1, SEA, Math.sin(a0) * r1],
          [Math.cos(a1) * r1, SEA, Math.sin(a1) * r1], [Math.cos(a1) * r0, SEA, Math.sin(a1) * r0], col,
        );
      }
    }
  }
  // The sea draws after the land (so it is only worked out where it shows) and writes no depth; what is mirrored in it is laid over it, see-through (backdrop.js).
  { const m = surf.lake, prev = m.onBeforeCompile; // (what the lake mirrors turns with the season as the land does)
    m.onBeforeCompile = (sh, r) => { prev(sh, r); Object.assign(sh.uniforms, { uSeason: CL.uSeason, uSnow: CL.uSnow, uWet: CL.uWetLand }); sh.fragmentShader = 'uniform vec4 uSeason; uniform float uSnow, uWet;\n#define WET_DARK uWet\n' + sh.fragmentShader.replace('void main() {', `${SNOW_GLSL.replace('SNOW_K', '1.0').replace('SNOW_TRACK', '')}\nvoid main() {`).replace('/*SEASON*/', SEASON_FRAG); }; }
  const lakeView = createLakeView({ lake, S, SEA, hash, ch, group, land: farMat, water: surf.lake, map: surf.lakeMap });
  const sea = new THREE.Mesh(seaTris.geometry(), surf.sea);
  sea.name = 'sea';
  sea.renderOrder = 0.1;
  sea.receiveShadow = true;
  sea.frustumCulled = false;
  group.add(sea); group.add(ice.first);
  // Far mountains along the far shore and Fuji across the bay keep pace with you along
  // the coast: so far off, they'd barely move anyway, and this way they never run out.
  // (backdrop.js; one country's at a time: on the shore road between two, one sinks into the sea's far edge as the other rises.)
  const far = new Map(path.realms.list.map((r) => { const g = farland[r.id](seed); group.add(g); return [r.id, g]; }));
  const shoreSpans = new Cache();
  function shoreSpan(st, i) { // first and last sample of shore stretch st (found from sample i on it)
    let sp = shoreSpans.get(st);
    if (sp) return sp;
    let a = i, b = i;
    while (a > i - 4000 && S(a - 1).st === st) a--;
    while (b < i + 4000 && S(b + 1).st === st) b++;
    sp = { a, b };
    if (shoreSpans.size > 64) shoreSpans.clear();
    shoreSpans.set(st, sp);
    return sp;
  }
  // Whose far land shows at sample i: [this country's, that one's, how much of the second (0 → 1)]: from the one to the other over the middle third of a shore road.
  function farView(i) {
    const p = S(i), st = p.bl > 0.5 ? p.st + 1 : p.st, A = path.realmOf(st);
    if (!path.isShore(st)) return [A, A, 0];
    const { a, b } = shoreSpan(st, i), u = THREE.MathUtils.clamp((i - a) / Math.max(1, b - a), 0, 1);
    return [A, path.realmOf(st + 1), smooth(THREE.MathUtils.clamp((u - 0.35) / 0.3, 0, 1))];
  }
  const viewOf = (i, id) => { const [A, B, t] = farView(i); return (A === id ? 1 - t : 0) + (B === id ? t : 0); };
  const squash = (g, k) => { g.visible = k > 0.01; g.scale.y = Math.max(k, 0.01); g.position.y = SEA * (1 - g.scale.y); };

  // ---- streaming ----
  const terrain = new Map(), detail = new Map();
  const chunks = new THREE.Group();
  chunks.name = 'chunks';
  group.add(chunks);
  function drop(ch) {
    chunks.remove(ch.group);
    sharedGeo ??= new Set(Object.values(GEO).flat());
    ch.group.traverse((o) => { if (o.geometry && !o.geometry.userData.shared && !sharedGeo.has(o.geometry)) o.geometry.dispose(); });
    for (const x of ch.own) x.dispose();
  }
  const AHEAD = { terrain: 900, detail: 500 }, BEHIND = { terrain: 200, detail: 125 };
  const INK_CHUNKS = 4; // (ink.js: no line past about 410 m)
  const KEEP = { terrain: 15, detail: 9 }; // chunks either way: room to look round without rebuilding
  // How far you can see (the fog's far edge, m: setReach): in mist the road ahead is built
  // only as far as it shows, and chunks beyond it are hidden (fewer draws).
  let reach = Infinity;
  const ahead = (kind) => Math.min(AHEAD[kind], Math.ceil(reach / DS) + (kind === 'terrain' ? 2 : 1) * C);
  const tmp = new THREE.Vector3();
  const pending = new Map(); // chunks part-made (make), by kind + index
  let pruned = '';
  let missing = 0, left = 0, budget = 6; // chunks wanted near the camera and not yet made (last stream), and anywhere in reach; ms a frame to make them
  // Streams the road round one or more viewpoints ([sample index, direction] each: a
  // split screen has one per view); chunks near any of them stay.
  function stream(centres, budgetMs) {
    const t0 = performance.now();
    const cis = centres.map(([i]) => Math.floor(i / C));
    const near = (k, keep) => cis.some((ci) => Math.abs(k - ci) <= keep);
    for (const [map, kind] of [[terrain, 'terrain'], [detail, 'detail']]) {
      for (const [k, chk] of map) if (!near(k, KEEP[kind])) { drop(chk); map.delete(k); if (centres.length === 1 && budgetMs < 50) break; } // (one a frame: freeing takes time too)
    }
    const show = Math.ceil(reach / DS / C) + 1; // (chunks past the fog: not drawn)
    for (const map of [terrain, detail]) for (const [k, chk] of map) { chk.group.visible = near(k, show); const on = near(k, 1) ? 2 : near(k, INK_CHUNKS) ? 1 : 0; if (chk.inkOn !== on) { chk.inkOn = on; for (const l of chk.ink) { const u = l.geometry.userData, n = on > 1 ? u.all : u.far; l.visible = on > 0 && n > 0; l.geometry.instanceCount = n; } } } // (past the lines' reach: none drawn)
    if (cis.join() !== pruned) { pruned = cis.join(); for (const key of sections.keys()) { // (only when a view has moved on a chunk)
      const si = Math.floor(key / 2);
      if (!centres.some(([i]) => Math.abs(si - i) <= (KEEP.terrain + 2) * C)) sections.delete(key);
    } }
    const want = [], seen = new Set();
    for (const [i, dir] of centres) {
      const ci = Math.floor(i / C);
      for (const [map, kind] of [[terrain, 'terrain'], [detail, 'detail']]) {
        const a = Math.floor((i + dir * ahead(kind)) / C), b = Math.floor((i - dir * BEHIND[kind]) / C);
        for (let k = Math.min(a, b); k <= Math.max(a, b); k++) {
          if ((map.has(k) && !map.get(k).stale) || seen.has(kind + k)) continue;
          seen.add(kind + k);
          want.push({ map, kind, k, d: Math.min(...cis.map((c) => Math.abs(k - c))) + (kind === 'detail' ? 0.5 : 0) });
        }
      }
    }
    for (const id of pending.keys()) if (!seen.has(id)) pending.delete(id); // (passed by before it was done)
    want.sort((p, q) => p.d - q.d);
    for (const w of want) {
      // The chunks round the camera at once; the rest in steps within the frame's budget,
      // nearest first. A new chunk starts only at the top of a frame (its first step, the
      // land's or the first section's, is the biggest), so it never lands on top of other work.
      const id = w.kind + w.k, urgent = w.d <= 1.5 && !w.map.has(w.k); // (one that is only out of date stands until the new one is made)
      let g = pending.get(id);
      if (!urgent && performance.now() - t0 > (g ? budgetMs : 1)) break;
      if (!g) pending.set(id, (g = make(w.kind, w.k)));
      let r;
      const log = globalThis.__chunkLog; // (dev: perf-run.js: how long each step took)
      do { const q = log && performance.now(); r = g.next(); log?.(w.kind, w.k, performance.now() - q, urgent, r.done, r.value); } while (!r.done && (urgent || performance.now() - t0 < budgetMs));
      if (!r.done) break;
      pending.delete(id);
      if (w.map.has(w.k)) drop(w.map.get(w.k));
      w.map.set(w.k, r.value);
      chunks.add(r.value.group);
    }
    missing = want.filter((w) => w.d <= 2.5 && !w.map.has(w.k)).length; // (the next ~250 m either way)
    left = want.filter((w) => !w.map.has(w.k)).length;
    return want.length;
  }
  stream([[HOME, 1]], Infinity); // everything round the start, before the first frame

  const petalAt = [0, 0];
  // Roofed lengths of road near the camera, as straight pieces, for what falls (weather.js).
  let roofAt = NaN;
  function roofs(i) {
    if (Math.abs(i - roofAt) < 3) return; roofAt = i; const L = []; rouge.roofs(Math.round(i), ROOF, ROOFS);
    for (let j = Math.floor((i - 40) / 8) * 8; j < i + 44 && L.length < 12; j += 8) {
      let a = j, b = j + 8; while (a < b && S(a).tun < 0 && !rouge.holed(a)) a++; while (b > a && S(b).tun < 0 && !rouge.holed(b)) b--; if (b <= a) continue;
      for (const G of path.forks.length && path.forkAt(a) ? [SA, SB] : [S]) { const p = G(a), q = G(b), ux = (q.x - p.x) / Math.hypot(q.x - p.x, q.z - p.z), uz = (q.z - p.z) / Math.hypot(q.x - p.x, q.z - p.z), e = a === j ? 2.5 : 0, f = b === j + 8 ? 2.5 : 0;
      L.push([p.x - ux * e, p.z - uz * e, q.x + ux * f, q.z + uz * f]); }
    }
    FALL.setCover(L);
  }
  let petalNow = 0; // (falling petals and leaves: weather.js; this says where)
  // In a tunnel, the lamps nearest the camera really light: they light the car (and the
  // walls round it) as it passes under them. A few lights handed on from lamp to lamp,
  // faded out before they move, so nothing pops.
  const LAMP_LIGHTS = 6, LAMP_REACH = 22;
  const lampLights = Array.from({ length: LAMP_LIGHTS }, () => {
    const l = new THREE.PointLight(0xffb45c, 0, 15, 1.6);
    group.add(l);
    return l;
  });
  const lampAt = [];
  // After dark the street lights nearest the car take them over too.
  const TUNNEL_LAMP = new THREE.Color(0xffb45c), WHITE_LAMP = new THREE.Color(0xe4ece8), STREET_LAMP = new THREE.Color(0xe2ecf4), SODIUM_LAMP = new THREE.Color(0xffa04a);
  function lightLamps(i, fx, fz) {
    const on = path.forks.length ? onRoad(fx, fz, { i }) : null, twin = on?.f && on.arm === 1, TW_ = twin ? tunnelTwin : tunnelwork, ptL = twin ? ptB : ptA; // (a fork's second arm has lamps of its own)
    lampAt.length = 0;
    for (let j = i - 14; j <= i + 16; j++) {
      const p = S(j);
      if (p.tun < 0 || (j - path.tunnels[p.tun].a) % 5 !== 2) continue;
      for (const q of TW_.lights(j)) {
        const [x, , z] = ptL(j, q.o * VAL, 0);
        lampAt.push({ x, y: liftY(q.y, z) + leanAt(x, z), z, d: Math.hypot(x - fx, z - fz), k: q.o ? 11 : 16, reach: LAMP_REACH, col: q.white ? WHITE_LAMP : TUNNEL_LAMP, dist: 15 });
      }
    }
    if (CL.lamps > 0.01) {
      const ci = Math.floor(i / C);
      for (let c = ci - 1; c <= ci + 1; c++) for (const q of detail.get(c)?.lamps ?? []) {
        if (Math.abs(q.i - i) > 30) continue;
        lampAt.push({ x: q.x, y: liftY(q.y, q.z) + leanAt(q.x, q.z), z: q.z, d: Math.hypot(q.x - fx, q.z - fz), k: 46 * CL.lamps, reach: STREET_REACH, col: q.sodium ? SODIUM_LAMP : STREET_LAMP, dist: 27 });
      }
    }
    lampAt.sort((a, b) => a.d - b.d);
    lampLights.forEach((l, k) => {
      const q = lampAt[k];
      l.intensity = q ? q.k * (1 - smooth(THREE.MathUtils.clamp((q.d - q.reach * 0.6) / (q.reach * 0.4), 0, 1))) : 0;
      if (q) { l.position.set(q.x, q.y, q.z); l.color.copy(q.col); l.distance = q.dist; }
    });
  }
  const STREET_REACH = 46;
  // How deep inside a tunnel the camera is: 0 outside, 1 from ~20 m in.
  let shade = 0, holeEcho = 0;
  function tunnelDepth(i) {
    const p = S(i);
    if (p.tun < 0) return 0;
    const t = path.tunnels[p.tun];
    return smooth(THREE.MathUtils.clamp(Math.min(i - t.a, t.b - i) / 10, 0, 1));
  }
  let time = 0;
  // `more`: other cameras that need the road round them too (a split screen).
  const views = [];
  // Whether an animated thing's chunk is gone: out of the scene after being in it, or never
  // arrived (a chunk still being made is out of it for a few frames: stream, make).
  function gone(e, o) {
    if (o.parent?.parent) { e.live = true; return false; }
    return e.live || (e.born ??= time) < time - 30;
  }
  // The road forgets: once somewhere is far enough behind (a cut is FAR samples off at least, 3.2 km; the land shows to 1.9 km),
  // what lies past the next tunnel that way goes, and another road grows there if it is ever driven back to. Only where someone has been, or
  // seen: road nobody has looked at yet may as well stay. (setForget: a drive alone, never a race, a room or a split screen)
  const FAR = 1600, SEEN = 950;
  let forgets = false, seenLo = Infinity, seenHi = -Infinity;
  function forget(at) {
    let done = 0;
    for (const i of at) { S(i - SEEN); S(i + SEEN); seenLo = Math.min(seenLo, i - SEEN); seenHi = Math.max(seenHi, i + SEEN); }
    if (!forgets || at.length > 1) return 0;
    for (const d of [-1, 1]) {
      const c = path.cutAt(at[0], d, FAR); if (c === null || (d < 0 ? seenLo >= c : seenHi <= c)) continue;
      const s = climb({ i: at[0] }, api.start.x, api.start.z), lost = (s - c) * d > 0;
      if (!path.cut(d, c)) continue;
      if (d < 0) seenLo = c; else seenHi = c;
      done++; memory.forget(); pending.clear(); pruned = ''; roofAt = NaN;
      if (lost) { const p = at2(c - d * 60); api.start = { x: p.x, z: p.z, heading: p.heading }; } // (RESTART: where it started is gone; the oldest open road there is instead)
    }
    return done;
  }
  const at2 = (i) => at(i * DS, 1.8);
  // A car this far into a fork's tunnel has chosen that arm: from the middle on, the road is now the one it leads to. All of what changes is out of
  // sight round the tunnel's bend; the chunks of it that stood stay until the new ones are made. If the road changed: the metre it is another road from.
  const TAKEN = 22, takeHint = { i: 0 };
  function takeArm(x, z, now = false) {
    if (!path.forks.length || shutForks) return false;
    const h = onRoad(x, z, takeHint), f = h.f; if (f?.x && h.i < f.X) return takeBack(f, h, now); if (!f || h.arm === f.took || h.i < (now ? f.nose : f.mid - TAKEN) || h.i > f.mid + 30 || Math.abs(h.d) > 8) return false;
    path.choose(f, h.arm); api.turns++; seenHi = f.e; memory.forget(); pending.clear(); pruned = ''; roofAt = NaN;
    for (const map of [terrain, detail]) for (const [k, chk] of map) if ((k + 1) * C > f.a) chk.stale = true;
    api.onForget?.(); return f.nose * DS;
  }
  // The same at a crossroads, for an arm that leads back: how far the road is another one, up to this metre (as a negative number: from there on down).
  function takeBack(f, h, now) {
    if (h.arm === f.tookB || h.i > (now ? f.X - CROSS_J : f.m0 + TAKEN) || h.i < f.m0 - 30 || Math.abs(h.d) > 8) return false;
    path.choose(f, h.arm, -1); api.turns++; seenLo = f.F + 1; memory.forget(); pending.clear(); pruned = ''; roofAt = NaN;
    for (const map of [terrain, detail]) for (const [k, chk] of map) if (k * C <= f.b0) chk.stale = true;
    api.onForget?.(); return { below: (f.X - CROSS_J) * DS };
  }
  function setForks(open) { if (shutForks === !open) return; shutForks = !open; pending.clear(); for (const f of path.forks) { for (const n of f.x ? [f.X - 9, f.X + 9] : [f.nose + 7]) { const chk = detail.get(Math.floor(n / C)); if (chk) chk.stale = true; } } }
  function update(dt, camera, more = []) {
    time += dt; if (path.forks.length) crossroads.update(view.i);
    const centres = more.map((cam, n) => {
      const h = (views[n] ??= { i: 0 });
      const ii = climb(h, cam.position.x, cam.position.z);
      cam.getWorldDirection(tmp);
      const [ux, uz] = tangent(ii);
      return [ii, tmp.x * ux + tmp.z * uz >= 0 ? 1 : -1];
    });
    const c = camera.position;
    const i = climb(view, c.x, c.z);
    if (forget([i, ...centres.map((q) => q[0])])) api.onForget?.();
    camera.getWorldDirection(tmp);
    const [tx, tz] = tangent(i);
    stream([[i, tmp.x * tx + tmp.z * tz >= 0 ? 1 : -1], ...centres], budget);
    if (style !== 'drift') lakeView.update(i);
    sea.position.set(c.x, 0, c.z);
    const jv = viewOf(i, 'japan');
    for (const [id, g] of far) { g.position.set(0, 0, c.z); squash(g, viewOf(i, id)); if (reach <= 700) g.visible = false; } // (lost in the mist anyway)
    sunShaftMat.uniforms.uTime.value = streetConeMat.uniforms.uTime.value = townConeMat.uniforms.uTime.value = time;
    // The climate (setClimate): lamps on or off, the shafts only in low sun, what falls.
    streetLensMat.color.lerpColors(LENS_OFF, LENS_ON, CL.lamps); streetGlow.value = CL.lamps; glareMat.visible = CL.lamps > 0.01;
    streetPoolMat.uniforms.uColor.value.copy(POOL_ON).multiplyScalar(CL.lamps);
    streetConeMat.uniforms.uColor.value.copy(CONE_ON).multiplyScalar(CL.lamps * (0.14 + 1.3 * CL.haze)); // (a hint of a cone on a clear night, all of it where there is something in the air)
    townLensMat.color.lerpColors(LENS_OFF, S_LENS_ON, CL.lamps);
    townPoolMat.uniforms.uColor.value.copy(S_POOL_ON).multiplyScalar(CL.lamps); goldPoolMat.uniforms.uColor.value.copy(G_POOL_ON).multiplyScalar(CL.lamps);
    townConeMat.uniforms.uColor.value.copy(S_CONE_ON).multiplyScalar(CL.lamps * (0.25 + 1.3 * CL.haze));
    // after dark: the ramen stalls open
    for (let n = nightGroups.length - 1; n >= 0; n--) {
      if (gone(nightGroups[n].userData, nightGroups[n])) { nightGroups.splice(n, 1); continue; }
      if (!nightGroups[n].parent?.parent) continue;
      nightGroups[n].visible = CL.lamps > 0.35; if (nightGroups[n].userData.turn !== undefined) nightGroups[n].rotation.y = nightGroups[n].userData.turn - time * 0.314;
    }
    lightBeamMat.color.setScalar(CL.lamps * (0.6 + 0.6 * CL.haze));
    sunShaftMat.uniforms.uColor.value.set(CL.shaftTint).multiplyScalar(0.44 * CL.sunShafts); sunShaftMat.uniforms.uSun.value.set(...SUN); sunShaftMat.visible = CL.sunShafts > 0.02;
    { let near = CL.petals === 'fall'; if (CL.petals === 'spring') for (let d = -12; d <= 24 && !near; d += 6) near = cherryAt(i + d, VAL) || cherryAt(i + d, MTN); if (CL.petals === 'fall') for (let d = -12; d <= 24 && !near; d += 6) near = regionW(i + d, 'city') < 0.5 && regionW(i + d, 'port') < 0.5 && regionW(i + d, 'causeway') < 0.5 && S(i + d).tun < 0; petalNow += ((near && (CL.petals === 'fall' || jv > 0.5) ? 1 : 0) - petalNow) * Math.min(1, dt * 0.8); // (they fall where trees shed them; no sakura but in Japan)
      const v2 = Math.min(1, Math.hypot(c.x - petalAt[0], c.z - petalAt[1]) / Math.max(dt, 0.004) / 30); petalAt[0] = c.x; petalAt[1] = c.z;
      Object.assign(FALL.petals, { amount: petalNow < 0.02 ? 0 : petalNow, autumn: CL.petals === 'fall' ? 1 : CL.petals === 'spring' ? 0 : FALL.petals.autumn, ground: elevation(c.z), push: [c.x + tmp.x * 6, elevation(c.z) + 0.6, c.z + tmp.z * 6, v2] }); }
    { const a = zagor.arch(i); surf.archAt.uArch.value.set(a ? a.w : 0, a ? a.h : 1, 0, a ? a.L : 0); if (a) surf.archAt.uSpan.value.set(a.x, a.z, a.t[0], a.t[1]); }
    roofs(i);
    { const y = teeth.mist(view.i) ?? zagor.mist(view.i); MISTS.at = y === null ? null : SEA + y; MISTS.more = 2; }
    surf.tick(time); rice.tick(time); docks.update(time); works.update(time); houses.update(time); outdoors.update(time, camera, (m) => gone(m.userData, m)); birds.update(time, i, camera);
    waterfalls.update(time, CL.lamps, CL.uSeason.value.w);
    // Light and shade follow a point a little ahead of the camera (about where the car is).
    const fx = c.x + tmp.x * 6, fz = c.z + tmp.z * 6;
    const fi = climb(phys2, fx, fz);
    lightLamps(fi, fx, fz);
    shade = tunnelDepth(fi); holeEcho = rouge.holed(Math.round(fi)) ? 0.75 : 0;
  }

  function dispose() {
    lakeView.dispose();
    for (const map of [terrain, detail]) { for (const chk of map.values()) drop(chk); map.clear(); }
    group.traverse((o) => {
      if (o.geometry) o.geometry.dispose();
      const mats = Array.isArray(o.material) ? o.material : o.material ? [o.material] : [];
      for (const m of mats) m.dispose();
    });
    for (const x of [...shared, ...parked.mats]) x.dispose();
    for (const geo of Object.values(GEO).flat()) geo.dispose();
  }

  // Start in the left lane (traffic keeps left), behind the line.
  const s0 = S(HOME), [t0x, t0z] = tangent(HOME);
  const start = { x: s0.x + Math.cos(s0.h) * 2.2 - t0x * 6, z: s0.z - Math.sin(s0.h) * 2.2 - t0z * 6, heading: Math.atan2(t0x, t0z) };
  // Pose on the road `metres` from the start line, `lane` m to the left of centre.
  function at(metres, lane = 2.2) {
    const i = Math.round(metres / DS), p = path.route(i), tx = Math.sin(p.h), tz = Math.cos(p.h); // (at a fork: along the arm that is the road now)
    return { x: p.x + Math.cos(p.h) * lane, z: p.z - Math.sin(p.h) * lane, heading: Math.atan2(tx, tz) };
  }
  // To the centimetre (between samples, not to the nearest one: race finishes are judged on it).
  function metresAt(x, z) {
    if (path.forks.length) { const h = onRoad(x, z, view); if (h.f) return (h.i + h.u) * DS; }
    const i = climb(view, x, z);
    let best = Infinity, m = i * DS;
    for (const j of [i - 1, i]) {
      const a = S(j), b = S(j + 1), ex = b.x - a.x, ez = b.z - a.z;
      const u = THREE.MathUtils.clamp(((x - a.x) * ex + (z - a.z) * ez) / (ex * ex + ez * ez), 0, 1);
      const d = (a.x + ex * u - x) ** 2 + (a.z + ez * u - z) ** 2;
      if (d < best) { best = d; m = (j + u) * DS; }
    }
    return m;
  }
  const api = {
    // Which cuts this road has had (createWorld's past), and whether it may have more; api.onForget is called after each.
    get past() { return path.past.map((q) => [...q]); }, setForget: (on) => { forgets = on && style !== 'drift'; }, get kept() { const [a, b] = path.range(); return [a * DS, b * DS]; }, memory, path,
    jumps, group, surface, sky: () => CL.sky, air: airs(phys), relief: (x, z, P) => relief(x, z, phys, P), rough: rough(phys), collide, solids, start, at, update, dispose, seed, style, metresAt, endless: true,
    // Chunks still to make close round the camera (0: the next ~250 m is all built; further
    // out streams in as you drive), and the ms a frame spent making them (more while the
    // car is held at the start: index.html).
    building: () => missing, streaming: () => left, setBudget: (ms) => { budget = ms; },
    // The same road for one more car (driver.setWorld): its own lookups, same answers.
    forCar() {
      const hint = { i: 0 };
      return { surface: (x, z) => surface(x, z, hint), sky: () => CL.sky, air: airs(hint), relief: (x, z, P) => relief(x, z, hint, P), rough: rough(hint), collide: (x, z, _, boxes) => collide(x, z, hint, boxes), solids: (x, z) => solids(x, z, hint), ground, start, at, metresAt: (x, z) => { if (path.forks.length) { const h = onRoad(x, z, hint); if (h.f) return Math.round(h.i + h.u) * DS; } return climb(hint, x, z) * DS; } };
    },
    ground, elevation,
    get echo() { return Math.max(shade, holeEcho); }, // (the same for the ear: the red gorge's short holes ring too, though daylight reaches through them)
    get shade() { return shade; },     // 0 → 1: how far into a tunnel (dim the daylight)
    length: 4000, // a nominal "lap" for the test driver: the road goes on
    edgeAt: (m, side) => { const i = Math.round(m / DS), p = S(i), l = limit(i, side), own = l - (path.forks.length && path.forkAt(i) && p.tun < 0 && (path.forkAt(i).x || side === VAL) ? outBy(p, side) : 0); return own > HALF ? own : l; }, // (not every kind of road counts the other arm in its limit: there it is the limit itself) m from the centre line to what stops a car on that side (+1 = left)
    stands: (m0, m1) => avenue.standsIn(Math.floor(m0 / DS), Math.ceil(m1 / DS)), // (cars pulled up at the kerb of an avenue: traffic.js)
    avenuePlan: (m) => { const w = path.wideOf(Math.round(m / DS)); return w ? { a: w.a, b: w.b, n0: w.n0, n1: w.n1, ...avenue.plan(w) } : null; }, // (dev)
    freewayPlan: (m) => { const w = path.wideOf(Math.round(m / DS)); return w ? freeway.plan(w) : null; }, // (dev)
    wide: (m) => { const f = m / DS, P = wideAt(f); if (!P) return null; const s = S(Math.floor(f)), w = path.wideOf(Math.floor(f)); return { ...P, kind: s.wk, t: s.wd, split: f >= w.n0 && f <= w.n1, n0: w.n0 * DS, n1: w.n1 * DS, a: w.a * DS, b: w.b * DS }; }, // (lanes.js: what a driver, the traffic and the map need to know of it)
    inTunnel: (m) => S(Math.round(m / DS)).tun >= 0 || rouge.holed(Math.round(m / DS)),
    get tunnels() { return path.tunnels.filter((t) => t.a >= 0 && t.b > 0).map((t) => t.a * DS); },
    get bridges() { return path.bridges.filter((b) => b.a >= 0 && b.b > 0).map((b) => b.a * DS); },
    get bridgeKinds() { return path.bridges.filter((b) => b.a >= 0 && b.b > 0).map((b) => ({ m: b.a * DS, kind: b.kind })); },
    turns: 0, takeArm, setForks, /* (turns: how many times the road has become another one at a fork: who keeps a copy of it looks here) */ get forksShut() { return shutForks; }, get forks() { return forks.marks(); }, get crossroads() { return crossroads.marks(); }, get junctions() { return path.forks.filter((f) => f.x).map((f) => crossroads.junctionOf(f, shutForks)); }, armAt: (m, lane, w) => { const p = (w ? SB : SA)(Math.round(m / DS)); return { x: p.x + Math.cos(p.h) * lane, z: p.z - Math.sin(p.h) * lane, heading: p.h }; }, onArm: (x, z) => { const h = onRoad(x, z, { i: climb(view, x, z) }); return { m: (h.i + h.u) * DS, d: h.d, arm: h.f ? h.arm : -1, took: h.f?.took }; }, // (forks: fork.js)
    // Dev: where the waterfalls are, in metres along the road.
    waterfalls(k0 = 0, k1 = 60) { const out = []; for (let k = k0; k < k1; k++) { const w = waterfallSite(k); if (w) out.push(w.i * DS); } return out; },
    setReach(far) { reach = Math.max(120, far); },
    get chunks() { return { terrain: terrain.size, detail: detail.size }; },
    layMarks: () => layby.marks(), // (layby.js)
    get laybys() { return path.laybys.map((i) => ({ m: (i + 16) * DS, parking: hash(ch('parking'), i) < 0.5 })); }, // (dev)
    // Dev: the runs of bare rock over metres a … b: [{ kind, side, from, to }].
    slopeMarks: (a, b) => coast.marks(a / DS, b / DS), // (the rock on the sea-side slope: metres along, metres out)
    // Dev: the road's edge over metres a … b, in runs: [{ side, kind, from, to }] (kind '' = not verge.js's).
    armourMarks: (a, b, side) => armour.marks(Math.round(a / DS), Math.round(b / DS), side), // (armour.js: its lengths)
    shingleMarks: (a, b) => shingle.marks(Math.round(a / DS), Math.round(b / DS)), shingleOwn: (i) => shingle.own(i), shingleFrom: (i) => shingle.from(i), shingleEdge: (i) => shingle.edge(i), // (shingle.js)
    weightOf: (m, kind) => regionW(Math.round(m / DS), kind),
    quayFront: () => quay, quayMarks: (a, b) => quay.marks(Math.round(a / DS), Math.round(b / DS)), seaFront: () => front, frontMarks: (a, b) => front.marks(Math.round(a / DS), Math.round(b / DS)), frontOwn: (i) => front.own(i), frontFoot: (i) => front.edge(i), // (seafront.js)
    greekMarks: (a, b) => hellas.marks(Math.round(a / DS), Math.round(b / DS)), hellas,
    limeMarks: (a, b) => lime.marks(Math.round(a / DS), Math.round(b / DS)), limeOwn: (i) => lime.own(i), limeFoot: (i) => lime.edge(i), millMarks: (a, b) => mill.marks(Math.round(a / DS), Math.round(b / DS)), millOwn: (i) => mill.own(i), millFoot: (i) => mill.edge(i), hollMarks: (a, b) => holl.marks(Math.round(a / DS), Math.round(b / DS)), hollOwn: (i) => holl.own(i), hollFoot: (i) => holl.edge(i), coveMarks: (a, b) => cove.marks(Math.round(a / DS), Math.round(b / DS)), coveOwn: (i) => cove.own(i), coveFoot: (i) => cove.edge(i), marketMarks: (a, b) => market.marks(Math.round(a / DS), Math.round(b / DS)), marketOwn: (i) => market.own(i), marketFoot: (i) => market.edge(i), lakeMarks: (a, b) => lake.marks(Math.round(a / DS), Math.round(b / DS)), lakeOwn: (i) => lake.own(i), lakeFoot: (i) => lake.edge(i), redMarks: (a, b) => red.marks(Math.round(a / DS), Math.round(b / DS)), redOwn: (i) => red.own(i), redFoot: (i) => red.edge(i), redCoast: () => red, perMarks: (a, b) => perche.marks(Math.round(a / DS), Math.round(b / DS)), perOwn: (i) => perche.own(i), perFoot: (i) => perche.edge(i), perched: () => perche, rimMarks: (a, b) => rim.marks(Math.round(a / DS), Math.round(b / DS)), rimOwn: (i) => rim.own(i), rimFoot: (i) => rim.edge(i), rimmed: () => rim, maniMarks: (a, b) => mani.marks(Math.round(a / DS), Math.round(b / DS)), maniOwn: (i) => mani.own(i), maniFoot: (i) => mani.edge(i), towered: () => mani, pillarMarks: (a, b) => teeth.marks(Math.round(a / DS), Math.round(b / DS)), pillarOwn: (i) => teeth.own(i), pillarFoot: (i) => teeth.edge(i), toothed: () => teeth, ruinMarks: (a, b) => delphi.marks(Math.round(a / DS), Math.round(b / DS)), ruinOwn: (i) => delphi.own(i), ruinFoot: (i) => delphi.edge(i), ruined: () => delphi, oliveMarks: (a, b) => elia.marks(Math.round(a / DS), Math.round(b / DS)), oliveOwn: (i) => elia.own(i), oliveFoot: (i) => elia.edge(i), olived: () => elia, vineMarks: (a, b) => vine.marks(Math.round(a / DS), Math.round(b / DS)), vineOwn: (i) => vine.own(i), vineFoot: (i) => vine.edge(i), vined: () => vine, slateMarks: (a, b) => zagor.marks(Math.round(a / DS), Math.round(b / DS)), slateOwn: (i) => zagor.own(i), slateFoot: (i) => zagor.edge(i), slated: () => zagor, clueMarks: (a, b) => rouge.marks(Math.round(a / DS), Math.round(b / DS)), clueOwn: (i) => rouge.own(i), clueFoot: (i) => rouge.edge(i), gorged: () => rouge, firMarks: (a, b) => sapin.marks(Math.round(a / DS), Math.round(b / DS)), firOwn: (i) => sapin.own(i), firFoot: (i) => sapin.edge(i), wooded: () => sapin, highMarks: (a, b) => alpe.marks(Math.round(a / DS), Math.round(b / DS)), highOwn: (i) => alpe.own(i), highFoot: (i) => alpe.edge(i), alped: () => alpe, lakeView: () => lakeView, marketTown: () => market, // (limestone.js)
    chalkMarks: (a, b) => chalk.marks(Math.round(a / DS), Math.round(b / DS)), chalkOwn: (i) => chalk.own(i), chalkFoot: (i) => chalk.edge(i), // (chalk.js)
    moorMarks: (a, b) => moor.marks(Math.round(a / DS), Math.round(b / DS)), moorOwn: (i) => moor.own(i), moorAt: (i, d) => moor.at(i, d), moorHill: (i) => moor.hill(Math.floor(i / S_CAP)), // (moor.js)
    teaMarks: (a, b, side) => tea.marks(Math.round(a / DS), Math.round(b / DS), side), teaOwn: (i, side) => tea.own(i, side), teaThings: (a, b) => tea.things(Math.round(a / DS), Math.round(b / DS)), // (tea.js: its fields)
    paddyMarks: (a, b, side) => paddies.marks(Math.round(a / DS), Math.round(b / DS), side), // (paddies.js: its cells)
    paddyFoot: (i) => (paddies.own(i, VAL) && paddies.own(i, MTN) ? Math.min(seaEdge(i, VAL)?.o ?? 1e3, seaEdge(i + 1, VAL)?.o ?? 1e3, HALF + 144) : null), // (where its bluff meets the sea, m from the centre line)
    paintMarks: (a, b) => paint.marks(Math.floor(a / DS), Math.ceil(b / DS)).map(({ i, ...o }) => ({ m: i * DS, ...o })), // (paint.js: lines, words, crossings)
    dirtMarks: (a, b) => dirt.marks(Math.floor(a / DS), Math.ceil(b / DS)).map(({ i, ...o }) => ({ m: i * DS, ...o })), // (dirt.js: kinds of track, drains, heaps)
    iceMarks: (a, b) => ice.marks(Math.floor(a / DS), Math.ceil(b / DS)), // (ice.js: where a cold night's black ice lies)
    birds, outdoors, // (what is put out and taken in: .now(), .all)
    asphaltMarks: (a, b) => asphalt.marks(Math.floor(a / DS), Math.ceil(b / DS)).map(({ i, ...o }) => ({ m: i * DS, ...o })), // (asphalt.js: lengths, repairs, nets, covers)
    tunnelMarks: () => tunnelwork.marks(), bridgeMarks: (a, b) => bridgework.marks(a / DS, b / DS), // (bridge.js)
    gorgeMarks: (a, b) => gorge.marks(a / DS, b / DS), // (gorge.js: the valleys under the bridges)
    shoreEdge: (m, lay) => (lay ? S(Math.floor(m / DS)).lay : shore.edge(m / DS)),
    shoreMarks: (a, b) => shore.marks(a / DS, b / DS), // (shore.js: its runs by kind)
    headlandMarks: (a, b) => headland.marks(a / DS, b / DS), // (headland.js: its runs, and the rocks in the sea off it)
    headlandBrow: (m, lay = false) => (lay ? S(Math.floor(m / DS)).lay : headland.own(Math.floor(m / DS)) ? headland.edge(m / DS) : null), landAt: (i, off) => landPt(i, off < 0 ? MTN : VAL, Math.abs(off), 0), gorgeEdge: (i) => gorge.edge(i), // (hole-test.js)
    bankRuns: (a, b) => bank.marks(a / DS, b / DS), // (bank.js: [{ kind: 'edge wood', from, to }], m)
    vergeRuns(a, b) {
      const out = [];
      for (const side of [MTN, VAL]) { let r = null; for (let i = Math.floor(a / DS); i <= b / DS; i++) {
        const kind = verge.own(i, side) ? verge.kind(i, side) + (isCliff(i, side) ? ' cliff' : '') + (regionW(i, 'village') > 0 ? ' village' : regionW(i, 'tea') > 0 ? ' tea' : '') + (side === VAL && S(i).lay > 0 ? ' layby' : '') : '';
        if (r?.kind !== kind) out.push(r = { side, kind, from: i * DS, to: i * DS });
        r.to = (i + 1) * DS;
      } }
      return out;
    },
    paveMarks: (a, b) => pave.marks(Math.round(a / DS), Math.round(b / DS)).map(({ i, ...o }) => ({ m: i * DS, ...o })), // (pavement.js: kinds, drops)
    kerbMarks(a, b) { const out = []; for (let i = Math.floor(a / DS); i < b / DS; i++) if (hairStart(i) && abroad(i) <= 0.5) { let e = i; while (Math.abs(S(e).k) > 1 / 38 && e - i < 120) e++; const turn = Math.sign(S(i + 3).k) || 1; for (const r of kerbs.runs(i, e, turn)) out.push({ from: r.from * DS, to: r.to * DS, side: turn, slim: verge.kind((r.from + r.to) >> 1, turn) === 'gutter' }); } return out; }, // (kerbs.js)
    gutterMarks: (a, b, side = MTN) => [...verge.gutter.marks(Math.round(a / DS), Math.round(b / DS), side), ...asphalt.marks(Math.round(a / DS), Math.round(b / DS)).filter((q) => q.kind === 'drain')].map(({ i, ...o }) => ({ m: i * DS, ...o })), // (gutter.js: kinds, basins; drains across the road)
    mountainMarks: (a, b) => mountain.marks(a / DS, b / DS), // (its rock towers and landslips, m: for looking at them)
    rockFaces(a, b) {
      const out = [];
      for (const side of [MTN, VAL]) { let r = null; for (let i = Math.floor(a / DS); i <= Math.ceil(b / DS); i++) {
        const k = cliffs.faced(i, side) ? cliffs.kindOf(i) : null;
        if (r && r.kind !== k) { r.to = i * DS; out.push(r); r = null; }
        if (k && !r) r = { kind: k, side, from: i * DS, to: b };
      } if (r) out.push(r); }
      return out.filter((r) => r.to - r.from >= 20);
    },
    // Dev: the rockfall nets over metres a … b: [{ kind, old, side, from, to }].
    netRuns(a, b) {
      const out = new Set();
      for (const side of [MTN, VAL]) for (let i = Math.floor(a / DS); i <= Math.ceil(b / DS); i++) { const r = nets.run(i, side); if (r) out.add(r); }
      return [...out].map((r) => ({ kind: r.kind, old: r.old, side: r.side, from: r.a * DS, to: r.b * DS }));
    },
    // Dev: the runs of cliff held by the concrete lattice over metres a … b: [{ kind, side, from, to }].
    latticeRuns(a, b) {
      const out = [];
      for (const side of [MTN, VAL]) { let r = null; for (let i = Math.floor(a / DS); i <= Math.ceil(b / DS); i++) {
        const on = lattice.siteAt(i, side);
        if (r && r.kind !== on?.kind) { r.to = i * DS; out.push(r); r = null; }
        if (on && !r) r = { kind: on.kind, side, from: i * DS, to: b };
      } if (r) out.push(r); }
      return out;
    },
    get bamboo() { const o = []; for (let i = -2000; i < 2000; i += 10) if (noise('bamboo', i, 45) > 0.15 && !isCliff(i, MTN) && !regionW(i, 'town') && !regionW(i, 'village') && !abroad(i) && !tunnelNear(i, 10)) o.push(i * DS); return o; }, // (dev)
    landmarks(k0 = -20, k1 = 60) { const out = []; for (let K = k0; K < k1; K++) for (const sd of [VAL, MTN]) { const l = oldLandmark(K, sd); if (l) out.push({ m: l.j * DS, side: sd, kind: l.kind, x: l.x, z: l.z, y: l.lo }); } return out; }, // (dev)
    get shrines() { const out = []; for (let k = -30; k <= 30; k++) { const t = shrineSite(k); if (t) out.push(t.i * DS); } return out; }, // (dev)
    // Level crossings over metres a … b (railway.js runs their gates and trains):
    // { m, x, z, nx, nz (the line, toward the sea side), tx, tz (the road), P (portals, m
    // out), half (the road's half-width) }; y(x, z) is the rail's height there.
    get climate() { return CL; }, // (lamps: 0 by day … 1 at night)
    lean, S, // (lean.js: bank(i), stray(i), at(x, z); S(i): a sample of the road)
    crossings(a, b) {
      const out = [];
      for (let k = Math.floor(a / DS / RAIL_GRID); k <= Math.floor(b / DS / RAIL_GRID); k++) {
        const s = railSite(k);
        if (s && s.i * DS >= a && s.i * DS <= b) out.push({ ...s, m: s.i * DS, half: HALF, y: (x, z) => liftY(0.07, z) + leanAt(x, z) });
      }
      return out;
    },
    // The town or village at `metres` along the road, if any: { kind, name }.
    regionAt(metres) {
      const p = S(Math.round(metres / DS));
      if (p.tun >= 0 || p.br >= 0) return null;
      const kind = path.regionOf(p.st);
      if (!kind) return null;
      const city = path.cityOf(p.st), old = path.oldOf(p.st), names = old ? OLD_NAMES : city ? CITY_NAMES : kind === 'town' ? TOWN_NAMES : kind === 'harbour' ? HARBOUR_NAMES : kind === 'port' ? PORT_NAMES : kind === 'causeway' ? CAUSEWAY_NAMES : kind === 'freeway' ? FREEWAY_NAMES : kind === 'forest' ? FOREST_NAMES : kind === 'industry' ? INDUSTRY_NAMES : kind === 'tea' ? TEA_NAMES : kind === 'boulevard' ? BOULEVARD_NAMES : kind === 'cotswold' ? COTSWOLD_NAMES : kind === 'moor' ? MOOR_NAMES : kind === 'downs' ? DOWNS_NAMES : kind === 'mill' ? MILL_NAMES : kind === 'holloway' ? HOLLOW_NAMES : kind === 'cove' ? COVE_NAMES : kind === 'lake' ? LAKE_NAMES : kind === 'corniche' ? CORNICHE_NAMES : kind === 'perche' ? PERCHE_NAMES : kind === 'rim' ? RIM_NAMES : kind === 'mani' ? MANI_NAMES : kind === 'pillars' ? PILLAR_NAMES : kind === 'ruins' ? RUIN_NAMES : kind === 'slate' ? SLATE_NAMES : kind === 'olives' ? OLIVE_NAMES : kind === 'stavri' ? STAVRI_NAMES : kind === 'vignes' ? VIGNE_NAMES : kind === 'croisee' ? CROISEE_NAMES : kind === 'clue' ? CLUE_NAMES : kind === 'firs' ? FIR_NAMES : kind === 'alpe' ? HIGH_NAMES : kind === 'market' ? MARKET_NAMES : kind === 'gorge' ? GORGE_NAMES : kind === 'shore' ? (path.realms.owner(p.st).id === 'riviera' ? FRONT_NAMES : path.realms.owner(p.st).id === 'greece' ? QUAY_NAMES : SHORE_NAMES) : kind === 'tsuji' ? TSUJI_NAMES : kind === 'cross' ? CROSS_NAMES : VILLAGE_NAMES;
      return { kind, city, old, realm: path.realmOf(p.st), name: names[((p.st * 7 + path.era(p.st) * 3 + seed) % names.length + names.length) % names.length], stretch: p.st };
    },
    // Dev: where the regions are: [{ kind, from, to }] in metres, over samples a … b.
    // Dev (realm lab): the realm and shore-ness of each stretch over samples a … b.
    realms(a = -2000, b = 6000) {
      const out = [];
      for (let i = a; i <= b; i++) {
        const p = S(i), r = path.isShore(p.st) ? 'shore' : path.realmOf(p.st), last = out[out.length - 1];
        if (last && last.realm === r) last.to = i * DS; else out.push({ realm: r, st: p.st, from: i * DS, to: i * DS });
      }
      return out;
    },
    englandView: (metres) => viewOf(Math.round(metres / DS), 'england'), farView: (metres) => farView(Math.round(metres / DS)),
    eng: (metres) => eng(Math.round(metres / DS)), abroad: (metres) => abroad(Math.round(metres / DS)),
    regions(a = -2000, b = 6000) {
      const out = [];
      for (let i = a; i <= b; i++) {
        const k = path.regionOf(S(i).st), last = out[out.length - 1];
        if (k && S(i).tun < 0 && S(i).br < 0) { if (last && last.kind === k && last.to === (i - 1) * DS) last.to = i * DS; else out.push({ kind: k, city: path.cityOf(S(i).st), old: path.oldOf(S(i).st), from: i * DS, to: i * DS }); }
      }
      return out;
    },
    // Dev: the street lights built so far ({ i: sample, x, z, y }).
    get streetLamps() { return [...detail.values()].flatMap((c) => c.lamps ?? []); },
    // Dev: the land's height at a world point near sample i (as the houses use it).
    landHeightXZ: (x, z, side, metres) => landHeightXZ(x, z, side, Math.round(metres / DS)),
    // Dev (the zone audit, .claude/skills/build-zone): every placed site over samples a … b
    // as oriented boxes { src, kind, x, z, yaw, hw, hd, y0, y1, margin, group, side }.
    footprints(a = -2000, b = 6000) {
      const out = [], box = (src, kind, f, hw, hd, y0, y1, extra = {}) => { const [x, z] = f(0, 0); out.push({ src, kind, x, z, yaw: f.yaw, hw, hd, y0, y1, margin: 0, ...extra }); };
      for (let k = Math.floor(a / HOUSE_GRID); k <= Math.ceil(b / HOUSE_GRID); k++) for (const side of [VAL, MTN]) {
        const h = houseSite(k, side);
        if (h) box('house', h.thatch ? 'thatch' : 'house', h.frame, h.w / 2, h.d / 2, h.pad, h.pad + 6, { side, i: h.i });
      }
      for (let k = Math.floor(a / TOWN_GRID); k <= Math.ceil(b / TOWN_GRID); k++) for (const side of [VAL, MTN]) {
        if (regionW(k * TOWN_GRID, 'town') === 0) continue;
        const t = townSite(k, side);
        if (!t) continue;
        out.push({ src: 'town', kind: t.type, ...townBox(t), y0: t.pad, y1: t.pad + 4, margin: 0, side, i: t.i });
      }
      for (let k = Math.floor(a / SHRINE_GRID); k <= Math.ceil(b / SHRINE_GRID); k++) {
        const s = shrineSite(k);
        if (!s) continue;
        // the torii at the foot (its lintel 4.4 m wide), then the lanterns, jizo, steps and hall
        const P = (off) => { const q = landPt(s.i, MTN, off, 0); return [q[0], q[2]]; };
        const [fx, fz] = s.foot, [tx, tz] = s.top, yaw = Math.atan2(tx - fx, tz - fz);
        const [ax, az] = P(HALF + 2.75), [bx, bz] = P(HALF + 15.2);
        out.push({ src: 'shrine', kind: 'torii', x: fx, z: fz, yaw, hw: 2.2, hd: 0.2, y0: 0, y1: 3.7, margin: 0, side: MTN, i: s.i, group: `shrine${k}` });
        out.push({ src: 'shrine', kind: 'grounds', x: (ax + bx) / 2, z: (az + bz) / 2, yaw, hw: 2.95, hd: Math.hypot(bx - ax, bz - az) / 2, y0: 0, y1: 8, margin: 0, side: MTN, i: s.i, group: `shrine${k}` });
      }
      for (let k = Math.floor(a / IND_GRID); k <= Math.ceil(b / IND_GRID); k++) for (const side of [VAL, MTN]) for (const row of [0, 1]) { // an industrial bay's plants
        const t = industrySite(k, side, row);
        if (t) out.push({ src: 'industry', kind: t.kind, x: t.x, z: t.z, yaw: t.yaw, hw: t.D / 2, hd: t.L / 2, y0: t.y0, y1: t.y0 + t.H, margin: 1, side, i: t.i });
      }
      for (let K = Math.floor(a / 300); K <= Math.ceil(b / 300); K++) for (const side of [VAL, MTN]) { // an old capital's pagoda or castle, on its plinth
        const l = oldLandmark(K, side);
        if (l) out.push({ src: 'oldcap', kind: l.kind, x: l.x, z: l.z, yaw: l.yaw, hw: l.w / 2, hd: l.w / 2, y0: l.lo, y1: l.hi + 30, margin: 0, side, i: l.j });
      }
      out.push(...ports.footprints(a, b)); // (a harbour's or a port's: final heights)
      out.push(...england.footprints(a, b)); // (England's: terraces, cottages, barns, huts)
      return out;
    },
    // Dev (forget-lab.js): one look at the road from sample i, as update() has every frame; and one chunk made afresh, as a number for all its points.
    lookFrom: (i) => forget([i]),
    chunkPrint(kind, k, full = false) { // (full: every mesh's points themselves)
      const g = make(kind, k); let r; do r = g.next(); while (!r.done); let h = 7, n = 0; r.value.group.updateMatrixWorld(true);
      if (full) { const L = []; r.value.group.traverse((o) => { const a = o.geometry?.attributes.position?.array; if (a) L.push(a.slice(), Array.from(o.matrixWorld.elements).slice(0, 15)); }); drop(r.value); return L; }
      r.value.group.traverse((o) => { const a = o.geometry?.attributes.position?.array; if (!a) return; const e = o.matrixWorld.elements; for (const v of [e[0], e[2], e[12], e[13], e[14]]) h = (Math.imul(h, 31) + Math.round(v * 100)) | 0; n += a.length / 3; for (let q = 0; q < a.length; q += 1) h = (Math.imul(h, 31) + Math.round(a[q] * 100)) | 0; });
      drop(r.value); return `${n}:${h}`;
    },
    // Dev: how far a point is outside the barrier line on its side (m; < 0: inside it, on the road).
    roadClear(x, z) { const h = nearest(x, z, { i: climb(view, x, z) }), side = h.d >= 0 ? VAL : MTN; return side * h.d - limit(h.i, side); },
    // Dev: where the houses are, in metres along the road (and which side).
    houses(k0 = 0, k1 = 200) { const out = []; for (let k = k0; k < k1; k++) for (const side of [VAL, MTN]) { const h = houseSite(k, side); if (h) out.push({ m: h.i * DS, side }); } return out; },
  };
  memory.close();
  return api;
}
