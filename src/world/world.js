import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import {
  HALF, STEP, TUNNEL_W, SURFACES, COL, FUJI, TUNNEL_NAMES, random, smooth, toon, Tris, Props, makeFuji, mirrorInSea,
  canvasSign, warningArrow, chevron, speedLimit, plaque, banner,
} from './track.js';
import { addCut } from '../render/fx.js';
import { createPorts } from './ports.js';
import { createEngland } from './england.js';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';

// The city's towers from tools/buildings-convert.mjs: per building, a geometry per colour
// (y up, base centred on the origin) and its size. None (plain blocks only) if it won't load.
const BUILDINGS = await new GLTFLoader().loadAsync('./assets/models/buildings/buildings.glb').then((g) => g.scene.children.map((n) => {
  const parts = [];
  n.traverse((o) => { if (o.isMesh) parts.push({ geo: o.geometry, colour: o.material.color.getHex() }); });
  return { parts, size: new THREE.Box3().setFromObject(n).getSize(new THREE.Vector3()) };
})).catch((e) => { console.warn('city buildings:', e); return []; });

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
const RAVINE_FLOOR = -19;  // m: the ravine under an arch bridge
const RIVER_BED = -6.5;    // m: the river's bed under a river bridge
const RIVER_Y = -4.6;      // m: its water
const C = 64;             // samples per chunk
const NEAR = 2.6;         // past this far beyond the road edge, the land runs straight across the coast
const BOUND = 0.95;       // the most the road heads away from the coast's line, rad
const S_CAP = 8;          // samples between the mountain's facet columns
const FUJI_BEARING = 0.55; // Fuji: ahead, this far round toward the sea (rad)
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
  uWetLand: { value: 0 },
  uZero: { value: 0 },
  lamps: 0,                // street lights on (0 … 1)
  petals: 'spring',        // what falls round the camera: 'spring' petals, 'fall' leaves, or nothing
  sunShafts: 1,            // the golden-hour shafts through the trees
  grip: 1,                 // the road's grip, wet or snowy
};
// The surfaces as the weather has them (same names: the HUD and sound go by name).
const WET = Object.fromEntries(Object.entries(SURFACES).map(([k, v]) => [k, { ...v }]));
export function setClimate(c) {
  if (c.season) CL.uSeason.value.set(...c.season);
  if (c.snow != null) CL.uSnow.value = c.snow;
  if (c.roadSnow != null) CL.uRoadSnow.value = c.roadSnow;
  if (c.wet != null) { CL.uWet.value = c.wet; CL.uWetLand.value = c.wet * 0.35; }
  for (const k of ['lamps', 'petals', 'sunShafts']) if (c[k] != null) CL[k] = c[k];
  if (c.grip != null && c.grip !== CL.grip) {
    CL.grip = c.grip;
    for (const k of Object.keys(SURFACES)) WET[k].grip = SURFACES[k].grip * (k === 'grass' ? 0.5 + 0.5 * c.grip : c.grip);
  }
}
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
    vec3 momiji = mh < 0.42 ? vec3(0.66, 0.08, 0.04) : mh < 0.78 ? vec3(0.8, 0.32, 0.05) : vec3(0.78, 0.58, 0.1);
    fall = mix(fall, momiji * (0.62 + l * 1.9), leafy * 0.85);
    vec3 winter = mix(c, vec3(0.6, 0.58, 0.58), pink);
    winter = mix(winter, vec3(l) * vec3(0.95, 1.0, 0.9) * 1.15, green * 0.7);
    c = c * uSeason.x + summer * uSeason.y + fall * uSeason.z + winter * uSeason.w;
    c *= 1.0 - 0.45 * uWet;
    c = mix(c, vec3(0.86, 0.89, 0.95), uSnow * smoothstep(0.35, 0.75, wN.y));
    diffuseColor.rgb = c;
  }
`;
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
export function puddleAt(x, z) {
  const wetG = CL.uWet.value * (1 - CL.uRoadSnow.value);
  if (wetG <= 0.4) return 0;
  const qx = x * 0.11, qz = z * 0.11, ix = Math.floor(qx), iz = Math.floor(qz);
  const fx = qx - ix, fz = qz - iz, sx = fx * fx * (3 - 2 * fx), sz = fz * fz * (3 - 2 * fz);
  const h0 = puddleHash(ix, iz) + (puddleHash(ix + 1, iz) - puddleHash(ix, iz)) * sx;
  const h1 = puddleHash(ix, iz + 1) + (puddleHash(ix + 1, iz + 1) - puddleHash(ix, iz + 1)) * sx;
  return smoothstep3(0.5, 0.72, h0 + (h1 - h0) * sz) * smoothstep3(0.4, 0.9, wetG);
}
// Standing water: the tread can't clear it all, so a puddle grips less than the wet road
// around it (about 0.7 of it, at full depth). Same name: HUD and sound treat it as asphalt.
const PUDDLE_LOSS = 0.3;
const puddles = [];
function puddleSurface(base, depth) {
  const k = Math.round(depth * 10);
  if (!k) return base;
  const p = puddles[k];
  if (p && p.base === base.grip) return p.s;
  const s = { ...base, grip: base.grip * (1 - PUDDLE_LOSS * (k / 10)) };
  puddles[k] = { base: base.grip, s };
  return s;
}
const WET_FRAG = /* glsl */ `
  {
    float wetG = uWet * (1.0 - uSnow);
    if (wetG > 0.01) {
      vec2 q = vWetP * 0.11;
      vec2 fq = fract(q), iq = floor(q);
      float h00 = puddleHash(iq), h10 = puddleHash(iq + vec2(1, 0)), h01 = puddleHash(iq + vec2(0, 1)), h11 = puddleHash(iq + vec2(1, 1));
      vec2 sq = fq * fq * (3.0 - 2.0 * fq);
      float puddle = smoothstep(0.5, 0.72, mix(mix(h00, h10, sq.x), mix(h01, h11, sq.x), sq.y)) * smoothstep(0.4, 0.9, wetG);
      outgoingLight *= 1.0 - (0.12 + 0.18 * puddle) * wetG;
      if (uReflOn > 0.01 && vReflP.w > 0.0) {
        vec3 Vw = normalize(vViewPosition);
        float fres = pow(1.0 - clamp(dot(normalize(normal), Vw), 0.0, 1.0), 2.0);
        vec2 rip = vec2(sin(vWetP.x * 3.1 + vWetP.y * 1.7), sin(vWetP.y * 2.9 - vWetP.x * 1.3)) * 0.004 * (1.0 - 0.7 * puddle);
        vec2 ruv = vReflP.xy / vReflP.w + rip;
        vec3 refl = texture2D(uReflTex, ruv).rgb;
        // (140 m: reflect.js FADE culls by it)
        float fade = (1.0 - smoothstep(0.4, 2.0, abs(vWorldY - uReflY))) * (1.0 - smoothstep(60.0, 140.0, length(vViewPosition)));
        fade *= step(0.0, ruv.x) * step(ruv.x, 1.0) * step(0.0, ruv.y) * step(ruv.y, 1.0);
        float k = uReflOn * wetG * fade * (0.1 + 0.22 * fres + 0.18 * puddle);
        outgoingLight = mix(outgoingLight, refl, clamp(k, 0.0, 0.45));
      }
    }
  }
`;
// road: true (the road: its own wet and snow), 'dry' (the road under a tunnel's roof), or
// false (the land and everything on it).
function addSeason(mat, road = false) {
  const prev = mat.onBeforeCompile;
  mat.onBeforeCompile = (shader, r) => {
    prev?.call(mat, shader, r);
    shader.uniforms.uSeason = CL.uSeason;
    shader.uniforms.uSnow = road === 'dry' ? CL.uZero : road ? CL.uRoadSnow : CL.uSnow;
    shader.uniforms.uWet = road === 'dry' ? CL.uZero : road ? CL.uWet : CL.uWetLand;
    shader.fragmentShader = 'uniform vec4 uSeason; uniform float uSnow; uniform float uWet;\n'
      + shader.fragmentShader.replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>\n${SEASON_FRAG}`);
    if (road === true) {
      Object.assign(shader.uniforms, { uReflTex: REFL.tex, uReflMat: REFL.mat, uReflY: REFL.y, uReflOn: REFL.on });
      shader.vertexShader = 'uniform mat4 uReflMat; varying vec2 vWetP; varying vec4 vReflP; varying float vWorldY;\n' + shader.vertexShader.replace('#include <worldpos_vertex>',
        '#include <worldpos_vertex>\n  { vec4 wp = modelMatrix * vec4(transformed, 1.0); vWetP = wp.xz; vWorldY = wp.y; vReflP = uReflMat * wp; }');
      shader.fragmentShader = 'uniform sampler2D uReflTex; uniform float uReflY, uReflOn; varying vec2 vWetP; varying vec4 vReflP; varying float vWorldY;\n'
        + shader.fragmentShader.replace('#include <opaque_fragment>', `${WET_FRAG}\n#include <opaque_fragment>`).replace('void main() {', `${PUDDLE_HASH}\nvoid main() {`);
    }
  };
  const key = mat.customProgramCacheKey?.call(mat) ?? '';
  mat.customProgramCacheKey = () => key + (road === 'dry' ? '|seasonDry' : road ? '|seasonRoad' : '|season');
  mat.needsUpdate = true;
  return mat;
}
const SUN = SUN_DIR;
const BROADLEAF = [0x3f6b35, 0x4d7a3a, 0x355e30, 0x5a8540, 0x46703a];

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
export const CAUSEWAY_NAMES = ['SHIOKAZE-MICHI', 'NAGISA-DORI', 'AONAMI-KAIDO', 'UMIBE-MICHI', 'SHIONO-DORI'];
export const FOREST_NAMES = ['SUGI-RINDO', 'KOKE-RINDO', 'MOMI-RINDO', 'KASHI-RINDO', 'SHIDA-RINDO'];
export const INDUSTRY_NAMES = ['KAIHIN-KOGYO', 'MINAMI-KOMBINATO', 'HAMA-KOGYO', 'SEIREN-JO', 'KITA-UMEDATE'];
export const TEA_NAMES = ['CHABATAKE-DAI', 'MIDORI-NO-OKA', 'KAORI-HARA', 'SHINCHA-ZAKA', 'WAKABA-DAI'];
export const PORT_NAMES = ['HIGASHI-FUTO', 'MINATO-FUTO', 'KAIUN-FUTO', 'OKINO-FUTO', 'SEIRYU-FUTO'];
export const BOULEVARD_NAMES = ['QUEENS PARADE', 'ALBION TERRACE', 'WELLINGTON PARADE', 'MARLBOROUGH ROW', 'KINGSWAY', 'REGENCY CRESCENT'];
export const COTSWOLD_NAMES = ['ASHCOMBE', 'NETHERWOLD', 'LITTLE BRAMPTON', 'COLNWICK', 'UPPER HAYLE'];
export const MOOR_NAMES = ['HAWKSDALE PASS', 'GREYMIRE FELL', 'WINDY NAB', 'HOLLINS PASS', 'BLACKSIKE MOOR'];
export const SHORE_NAMES = ['THE SEA WALL', 'MARINE PARADE', 'THE ESPLANADE', 'SHINGLE ROAD'];
const ENG_TUNNEL_NAMES = [[null, 'HOLLINS'], [null, 'FELLGATE'], [null, 'ASHCOMBE'], [null, 'GREYSTONE'], [null, 'WINDY NAB']];
export const VILLAGE_NAMES = ['TANAKA-MURA', 'ODA-MURA', 'KITANO-MURA', 'MIZUHO-MURA', 'SASABE-MURA', 'NOGI-MURA', 'HATANO-MURA'];
function makePath(seed, style = 'coast') {
  const drift = style === 'drift';
  const mix = (a) => { a = Math.imul(a ^ (a >>> 16), 0x45d9f3b); a = Math.imul(a ^ (a >>> 16), 0x45d9f3b); return ((a ^ (a >>> 16)) >>> 0) / 4294967296; };
  // A harbour (a fishing port) or a port (container terminal and shipyard): the road comes
  // down to the water there (elevation's dip), so never right next to the start.
  const pick = (st) => {
    const u = mix((seed * 7919 + st * 104729 + 31) | 0);
    return u < 0.18 ? 'town' : u < 0.32 ? 'village' : u < 0.39 ? 'tea' : Math.abs(st) < 2 ? null : u < 0.46 ? 'harbour' : u < 0.52 ? 'port' : u < 0.58 ? 'causeway' : u < 0.66 ? 'forest' : u < 0.72 ? 'industry' : null;
  };
  // Realms (.claude/skills/english-region): runs of RB stretches with one country's look,
  // Japan and England in turn; the last stretch of each run is the shore road, one long
  // straight along a sea wall, and the only way from one realm into the other. The start
  // (stretch 0) is R0 stretches into a Japanese run.
  const RB = 8, R0 = 4;
  const realmPos = (st) => (((st + R0) % RB) + RB) % RB;
  const isShore = (st) => !drift && realmPos(st) === RB - 1;
  const realmOf = (st) => (drift || !(Math.floor((st + R0) / RB) & 1) ? 'japan' : 'england');
  // England: a boulevard town first thing off the shore road at either end, then moor
  // passes between the towns and villages (never two towns running).
  const pickE = (st) => {
    const p = realmPos(st);
    if (p === 0 || p === RB - 2) return 'boulevard';
    const u = mix((seed * 6131 + st * 92821 + 77) | 0);
    return u < 0.5 ? 'moor' : u < 0.75 ? 'boulevard' : 'cotswold';
  };
  const townE = (st) => pickE(st) !== 'moor';
  // (never two in a row: the road between is the mountains again)
  const regionOf = (st) => {
    if (st === 0 || drift) return null;
    if (isShore(st)) return 'shore';
    if (realmOf(st) === 'england') { const p = realmPos(st); return p !== 0 && p !== RB - 2 && townE(st) && townE(st - 1) ? 'moor' : pickE(st); }
    return isShore(st - 1) ? pick(st) : pick(st - 1) ? null : pick(st);
  };
  // About 60% of the towns are a city instead: blocks of buildings and 90° crank corners;
  // half of those an old capital (古都): palace halls, pagodas, wooden townhouses.
  const cityOf = (st) => regionOf(st) === 'town' && mix((seed * 31 + st * 7177 + 5) | 0) < 0.6;
  const oldOf = (st) => cityOf(st) && mix((Math.floor(mix((seed * 53 + st * 3391 + 11) | 0) * 4294967296) ^ 0x5bd1e995) | 0) < 0.5; // (hashed twice: once clusters)
  // st, bl: which stretch of road a sample is on (stretches are the roads between
  // tunnels, numbered from 0 at the start, up ahead and down behind) and, inside a tunnel,
  // how far through it the sample is, 0 → 1 in index order: the land changes there.
  const fwd = [{ x: 0, z: 0, h: 0, k: 0, tun: -1, br: -1, lay: 0, st: 0, bl: 0 }];
  const bwd = [];
  const tunnels = [];  // { a, b, name }: first and last sample
  const bridges = [];  // { a, b, kind }: first and last sample over the ravine or river
  const laybys = [];   // first sample of each lay-by's 33
  const gen = (d) => ({ d, rand: random(seed * 7919 + (d > 0 ? 13 : 977)), sinceTun: 140, sinceBr: 200, sinceLay: 60, first: true, st: 0 });
  const gens = { 1: gen(1), [-1]: gen(-1) };
  const last = (d) => (d > 0 ? [fwd[fwd.length - 1], fwd.length - 1] : bwd.length ? [bwd[bwd.length - 1], -bwd.length] : [fwd[0], 0]);
  function push(d, k, tun, lay, st, bl, br = -1) {
    const [s, i] = last(d);
    const h = s.h + (d * (s.k + k) * DS) / 2;
    const hm = (s.h + h) / 2;
    const n = { x: s.x + d * DS * Math.sin(hm), z: s.z + d * DS * Math.cos(hm), h, k, tun, br, lay, st, bl };
    (d > 0 ? fwd : bwd).push(n);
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
    const tame = reg === 'forest' || reg === 'moor' ? null : reg; // (a forest track, a moor pass: wind like the mountain road)
    const low = reg === 'harbour' || reg === 'port' || reg === 'causeway' || reg === 'industry' || reg === 'shore'; // (down by the water: long, nearly straight, no bridges)
    const shore = reg === 'shore'; // (the shore road: longer than the land streams ahead, so the next realm is out of sight from either end)
    const long = low || reg === 'forest' || reg === 'tea'; // (and runs on for a couple of km: no bridge, the next tunnel far off)
    if (g.first) { g.first = false; straight(d > 0 ? 40 : 30); }
    else {
      const u = r();
      if (shore ? g.sinceTun > 1300 && g.sinceBr > 1300 : long ? g.sinceTun > 1100 || (g.sinceTun > 800 && u < 0.2) : (g.sinceTun > (reg ? 260 : 320) && u < (reg ? 0.2 : 0.14) && Math.abs(s.h) < 0.55) || (reg && g.sinceTun > 520 && g.sinceBr > 60 && Math.abs(s.h) < 0.85)) {
        // Through a spur: a long, gentle stretch, straight before and after.
        straight(6);
        const n = 35 + Math.floor(r() * 40);
        const dh = THREE.MathUtils.clamp((r() - 0.5) * 0.5 - (d * s.x) / 400, -0.3, 0.3);
        const names = realmOf(g.st) === 'england' || shore ? ENG_TUNNEL_NAMES : TUNNEL_NAMES;
        tunnel = { a: Infinity, b: -Infinity, name: names[Math.floor(r() * names.length)] };
        // Stretch before and after (in index order) and how far through, in index order.
        const lo = d > 0 ? g.st : g.st - 1;
        for (let j = 0; j < n; j++) seg.push([(d * dh) / (n * DS), tunnels.length, 0, lo, d > 0 ? (j + 0.5) / n : 1 - (j + 0.5) / n]);
        straight(6, g.st + d);
        g.sinceTun = 0;
      } else if (cityOf(g.st) && g.sinceBr > 120 && g.sinceTun > 60 && u >= 0.2 && u < 0.45) {
        // Over a canal: a short girder bridge that keeps to the city's own stretch.
        straight(6);
        const n = 10 + Math.floor(r() * 5);
        bridge = { a: Infinity, b: -Infinity, kind: 'river' };
        for (let j = 0; j < n; j++) seg.push([0, -1, 0, g.st, 0, bridges.length]);
        straight(6);
        g.sinceBr = 0;
      } else if (!long && g.sinceBr > 300 && g.sinceTun > ((reg === 'boulevard' || reg === 'cotswold') ? 400 : 80) && u >= 0.14 && u < 0.24 && Math.abs(s.h) < 0.6) { // (an English town runs on a while first)
        // Over a ravine: a bridge, a near-straight span with straights before and after.
        // Like a tunnel it is a transition: the land changes from one stretch's to the next
        // down in the ravine under it.
        straight(6);
        const n = 18 + Math.floor(r() * 16);
        const dh = THREE.MathUtils.clamp((r() - 0.5) * 0.16 - (d * s.x) / 600, -0.1, 0.1);
        // Two kinds: a red steel arch over a deep ravine, or a low concrete girder bridge on
        // piers over a wide river (picked from its own numbers: the road's layout stays).
        bridge = { a: Infinity, b: -Infinity, kind: random(seed * 31 + bridges.length * 101 + (d > 0 ? 7 : 3))() < 0.5 ? 'river' : 'arch' };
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
      } else if (drift ? u < 0.36 : u < (reg === 'town' || reg === 'boulevard' ? 0.8 : tame ? 0.7 : 0.55)) straight(drift ? 4 + Math.floor(r() * 9) : 5 + Math.floor(r() * (r() < 0.3 ? 50 : 22)));
      else {
        const p = r();
        const R = tame ? (reg === 'village' ? 120 + r() * 200 : 140 + r() * 220) : drift
          ? (p < 0.5 ? 12 + r() * 13 : p < 0.88 ? 25 + r() * 25 : 50 + r() * 40)
          : (p < 0.28 ? 14 + r() * 16 : p < 0.72 ? 30 + r() * 45 : 80 + r() * 140);
        // Toward a heading picked at random, pulled back toward the coast's line the
        // farther the road has wandered off it.
        const target = THREE.MathUtils.clamp((r() * 2 - 1) * BOUND - (d * s.x) / 260, -BOUND, BOUND);
        let dh = target - s.h;
        const least = drift ? 0.7 : 0.3; // (a drift road's bends turn further)
        if (Math.abs(dh) < least) { dh = dh >= 0 ? least + 0.15 : -least - 0.15; if (Math.abs(s.h + dh) > BOUND) dh = -dh; }
        bend(dh, R);
      }
    }
    if (tunnel) tunnels.push(tunnel);
    if (bridge) bridges.push(bridge);
    let layFirst = Infinity;
    let st = g.st;
    for (const [k, tun, sh, s1, bl, br = -1] of seg) {
      const through = tun >= 0 || br >= 0; // in a tunnel or on a bridge: between two stretches
      if (!through && s1 !== undefined) st = s1; // after one: the next stretch
      const i = push(d, k, tun, sh, through ? s1 : st, through ? bl : 0, br);
      if (tun >= 0) { tunnels[tun].a = Math.min(tunnels[tun].a, i); tunnels[tun].b = Math.max(tunnels[tun].b, i); }
      if (br >= 0) { bridges[br].a = Math.min(bridges[br].a, i); bridges[br].b = Math.max(bridges[br].b, i); }
      if (sh > 0) layFirst = Math.min(layFirst, i);
    }
    if (lay) laybys.push(layFirst - (d > 0 ? 0 : 0));
    g.st = st;
    g.sinceTun += seg.length;
    g.sinceBr += seg.length;
    g.sinceLay += seg.length;
  }
  return {
    get(i) {
      while (i >= fwd.length) grow(1);
      while (-i - 1 >= bwd.length) grow(-1);
      return i >= 0 ? fwd[i] : bwd[-i - 1];
    },
    range: () => [-bwd.length, fwd.length - 1],
    tunnels, bridges, laybys, regionOf, cityOf, oldOf, realmOf, isShore,
  };
}

export function createWorld(seed = 1, { style = 'coast' } = {}) {
  const path = makePath(seed, style);
  const S = (i) => path.get(i);
  // How much sample i is in a town / a village (1 in one, 0 → 1 through the tunnel into it).
  // A causeway's sea comes in only past the tunnel (its hill stays solid over the bore):
  // the headland it leaves tapers away into the water over CAUSE_IN samples.
  const CAUSE_IN = 40, causeCache = new Map();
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
  const DIRT_IN = [15, 60], dirtCache = new Map();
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
  // How much sample i is in England (its shore road included): the Japanese roadside
  // (houses, shrines, sakura, cedars, guardrail, ...) stays out where this is over 0.5.
  const ENG_KINDS = ['shore', 'boulevard', 'cotswold', 'moor'];
  const eng = (i) => regionW(i, 'shore') + regionW(i, 'boulevard') + regionW(i, 'cotswold') + regionW(i, 'moor');
  // The mountain side has an open gutter (mizo) under a wooded bank — except where it's a
  // town's, a village's or a port's (their own edges: no gutter, so no grates, no gutter grip).
  const woodedBank = (i) => !inTown(i) && !inVillage(i) && regionW(i, 'port') <= 0.5 && regionW(i, 'causeway') <= 0.5 && regionW(i, 'forest') <= 0.5 && regionW(i, 'industry') <= 0.5 && regionW(i, 'tea') <= 0.5 && eng(i) <= 0.5;
  // How much of this side is a quay (a harbour's sea side, either side of a port) or a
  // causeway's rock bank: no trees, no houses.
  const quayW = (i, side) => regionW(i, 'port') + regionW(i, 'causeway') + regionW(i, 'industry') + regionW(i, 'tea') + (side === VAL ? regionW(i, 'harbour') : 0);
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
  // A point on the land `off` metres out from the centre line on `side`: along the
  // normal for the first metres past the edge, then straight across the coast.
  function landPt(i, side, off, y) {
    const p = S(i);
    const base = HALF + (side === VAL ? p.lay : 0) + NEAR;
    const o = Math.min(off, base);
    return [p.x + Math.cos(p.h) * o * side + (off > base ? side * (off - base) : 0), y, p.z - Math.sin(p.h) * o * side];
  }
  const absK = (i, span) => { let m = 0; for (let j = -span; j <= span; j++) m = Math.max(m, Math.abs(S(i + j).k)); return m; };
  // (a bridge counts too: the roadside keeps clear of both)
  const tunnelNear = (i, span) => { for (let j = -span; j <= span; j++) { const p = S(i + j); if (p.tun >= 0 || p.br >= 0) return true; } return false; };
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
  const BRIDGE_RAIL = HALF + 0.75; // the bridge's parapet rail, from the centre line
  // Barriers, measured from the centre line: guardrail on the valley side (out past a
  // lay-by), the foot of the cliff on the mountain side, walls in a tunnel.
  const limit = (i, side) => { const p = S(i); return p.tun >= 0 ? TUNNEL_W : p.br >= 0 ? BRIDGE_RAIL : inTown(i) ? TOWN_WALL - 0.15 : eng(i) > 0.5 ? HALF + 1.0 : regionW(i, 'forest') > 0.5 && !isCliff(i, side) ? HALF + 0.4 : (isCliff(i, side) ? HALF + 1.05 : HALF + 0.85) + (side === VAL ? p.lay : 0); };

  // ---- what's where: found by walking along the centre line from the last answer ----
  function scan(x, z) {
    const [a, b] = path.range();
    let best = 0, bd = Infinity;
    for (let j = a; j <= b; j++) { const p = S(j), d = (p.x - x) ** 2 + (p.z - z) ** 2; if (d < bd) { bd = d; best = j; } }
    return best;
  }
  function climb(hint, x, z) {
    const d = (j) => { const p = S(j); return (p.x - x) ** 2 + (p.z - z) ** 2; };
    let i = hint.i, di = d(i);
    if (di > 80 * 80) { i = scan(x, z); di = d(i); }
    for (let a = d(i + 1); a < di; a = d(i + 1)) { i++; di = a; }
    for (let a = d(i - 1); a < di; a = d(i - 1)) { i--; di = a; }
    hint.i = i;
    return i;
  }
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
  // The road part asphalt, part dirt (where a forest track begins): grip and drag between
  // the two, in steps (the tyres ask 360 times a second: no new object each time).
  const mixCache = new Map();
  function dirtMix(T, w) {
    if (w > 0.97) return T.dirt;
    const k = Math.round(w * 10), a = T.asphalt, b = T.dirt, key = `${k}|${a.grip}|${b.grip}`;
    let m = mixCache.get(key);
    if (!m) {
      const f = k / 10, lerp = (q) => a[q] + (b[q] - a[q]) * f;
      m = { name: f < 0.5 ? 'asphalt' : 'dirt', grip: lerp('grip'), rolling: lerp('rolling'), drag: lerp('drag') };
      if (mixCache.size > 200) mixCache.clear();
      mixCache.set(key, m);
    }
    return m;
  }
  function surface(x, z, hint) {
    const h = nearest(x, z, hint);
    const a = Math.abs(h.d);
    const p = S(h.i);
    const T = p.tun >= 0 ? SURFACES : WET; // (dry in a tunnel)
    if (a <= HALF) { const w = dirtW(h.i); return w > 0 ? dirtMix(T, w) : T === WET ? puddleSurface(T.asphalt, puddleAt(x, z)) : T.asphalt; }
    const side = Math.sign(h.d);
    if (regionW(h.i, 'forest') > 0.5 && p.tun < 0 && p.br < 0) return a <= HALF + 0.95 ? T.dirt : T.grass;
    if (side === VAL && a <= HALF + p.lay) return T === WET ? puddleSurface(T.asphalt, puddleAt(x, z)) : T.asphalt;
    if (a > HALF + 30) return T.grass;
    if (p.tun >= 0) return T.shoulder;
    return isCliff(h.i, side) || (side === MTN && a <= HALF + 0.95 && woodedBank(h.i)) ? T.gutter : T.shoulder;
  }
  function collide(x, z, hint) {
    const h = nearest(x, z, hint);
    const side = Math.sign(h.d) || 1;
    const lim = limit(h.i, side) + (limit(h.i + 1, side) - limit(h.i, side)) * h.u;
    const pen = Math.abs(h.d) - lim;
    if (!(pen > 0)) return null;
    // Bare rock at the foot of a cliff (not a tunnel wall, a bridge rail or the concrete
    // lattice): its base slopes, so a hit there rides the car up it a little.
    const p = S(h.i), rock = p.tun < 0 && p.br < 0 && isCliff(h.i, side) && noise(`lattice${side}`, h.i) < 0.35;
    return { nx: -side * h.lx, nz: -side * h.lz, pen, rock };
  }

  // ---- the land, in cross-sections along the road ----
  // Each stretch between tunnels has its own lie of the land: the sea-side (+x, VAL) is
  // the valley falling to the sea or a cliff (with a headland beyond it, then the sea),
  // the mountain side (−x, MTN) a cliff or a wooded bank; so cliff and trees can swap
  // sides, or you run between trees on both sides, or between two cliffs. Stretch 0 (the
  // start) is the classic coast. Inside a tunnel one stretch's land morphs into the next,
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
    industry: { name: 'industry', val: 'industry', mtn: 'industry' }, tea: { name: 'tea', val: 'tea', mtn: 'tea' },
    ...Object.fromEntries(['shore', 'boulevard', 'cotswold', 'moor'].map((k) => [k, { name: k, val: k, mtn: k }])),
  };
  const layoutOf = (st) => {
    if (st === 0) return LAYOUTS[0];
    const reg = path.regionOf(st);
    if (reg) return REGION_LAYOUT[reg];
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
  // A village: rice paddies out across a flat plain, to a low sea cliff on the coast side.
  const VILL_M = [[0.1, 0.015, 'shoulder', 0], [0.9, 0, 'verge', 0], [2.4, -0.3, 'paddy', 0.05], [20, -0.35, 'paddy', 0.05]];
  const VILL_V = [[0.1, 0.015, 'shoulder', 0], [0.9, 0, 'verge', 0], [2.4, -0.3, 'paddy', 0.05], [95, -0.4, 'paddy', 0.08], [112, -0.6, 'verge', 0.2],
    [130, -9, 'rock', 2], [150, -32, 'rock', 2], [170, -44.5, 'sea', 0]];
  // A fishing harbour: the road along the top of a concrete apron, the quay's edge QUAY_H m
  // out from the road's edge, a sheer wall down to the water (the road is down by the sea
  // there: elevation's dip). A port: the same, wider (the container yard and the cranes).
  const QUAY_H = 40, QUAY_P = 120;
  const HARB_V = [[0.1, 0.015, 'shoulder', 0], [0.9, 0, 'verge', 0], [2.4, 0.05, 'quay', 0], [QUAY_H, 0.12, 'quay', 0], [QUAY_H + 0.05, -44.5, 'quay', 0], [QUAY_H + 0.06, -44.5, 'sea', 0], [170, -44.5, 'sea', 0]];
  const PORT_V = [[0.1, 0.015, 'shoulder', 0], [0.9, 0, 'verge', 0], [2.4, 0.05, 'quay', 0], [QUAY_P, 0.12, 'quay', 0], [QUAY_P + 0.05, -44.5, 'quay', 0], [QUAY_P + 0.06, -44.5, 'sea', 0], [170, -44.5, 'sea', 0]];
  const PORT_M = [[0.1, 0.015, 'shoulder', 0], [0.9, 0, 'verge', 0], [2.4, 0.05, 'quay', 0], [20, 0.1, 'quay', 0]];
  // A causeway (海中道路): the road on a low bank out across the sea, rock armour down
  // into the water both sides. (The road is ~2.6 m above the sea there, and the land
  // between is squashed ~17× by the lift: -10 here is ~2 m above the water, -30 under 1.)
  const CAUSE = [[0.1, 0.015, 'shoulder', 0], [0.9, 0, 'verge', 0], [1.15, -0.3, 'rock', 0], [2.4, -10, 'rock', 0], [4.2, -30, 'rock', 0], [5.6, -44.5, 'sea', 0], [170, -44.5, 'sea', 0]];
  // A forest track (林道): a raised dirt mound along each edge (the earth graded off the
  // track), then the wood close in, up the mountain side and down toward the sea on the other.
  const FOREST_M = [[0.1, 0.02, 'dirt', 0], [0.25, 0.06, 'dirt', 0], [0.75, 0.32, 'dirt', 0.03], [0.9, 0.42, 'dirt', 0.04], [1.15, 0.52, 'dirt', 0.05], [2.4, 0.45, 'woods', 0.2], [4.2, 1, 'woods', 0.4], [7.2, 2, 'woods', 0.8], [12, 4, 'forest', 1.4], [20, 8, 'forest', 2]];
  const FOREST_V = [[0.1, 0.02, 'dirt', 0], [0.25, 0.06, 'dirt', 0], [0.75, 0.3, 'dirt', 0.03], [0.9, 0.4, 'dirt', 0.04], [1.15, 0.48, 'dirt', 0.05], [2.4, 0.05, 'woods', 0.2], [6, -2, 'woods', 0.8], [14, -7, 'forest', 2], [28, -16, 'forest', 3],
    [50, -28, 'forest', 4], [80, -38, 'forest', 3], [110, -43, 'beach', 1], [145, -44.5, 'sea', 0], [170, -44.5, 'sea', 0]];
  // An industrial bay (コンビナート): paved flat both sides, down by the water (the dip),
  // the sea-side apron out to a sheer wall 120 m off.
  const IND_V = [[0.1, 0.015, 'shoulder', 0], [0.9, 0, 'verge', 0], [2.4, 0.05, 'pave', 0], [120, 0.12, 'pave', 0], [120.05, -44.5, 'pave', 0], [120.06, -44.5, 'sea', 0], [170, -44.5, 'sea', 0]];
  const IND_M = [[0.1, 0.015, 'shoulder', 0], [0.9, 0, 'verge', 0], [2.4, 0.05, 'pave', 0], [20, 0.1, 'pave', 0]];
  // Tea terraces (茶畑): rows of tea on the soil, rising gently up the mountain side and
  // falling slowly toward the sea on the other.
  const TEA_M = [[0.1, 0.015, 'shoulder', 0], [0.9, 0, 'verge', 0], [2.4, 0.1, 'teafloor', 0], [7.2, 0.8, 'teafloor', 0.05], [12, 1.6, 'teafloor', 0.1], [20, 3, 'teafloor', 0.2]];
  const TEA_V = [[0.1, 0.015, 'shoulder', 0], [0.9, 0, 'verge', 0], [2.4, -0.1, 'teafloor', 0], [12, -1.2, 'teafloor', 0.1], [28, -3.5, 'teafloor', 0.3], [50, -7, 'teafloor', 0.4],
    [75, -16, 'slope', 2], [95, -30, 'slope', 3], [120, -42, 'beach', 1], [145, -44.5, 'sea', 0], [170, -44.5, 'sea', 0]];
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
  const OFFS = {
    // (5.6, 9.5, 15, 17: closer across the house plots, so a house's terrace has crisp edges)
    [MTN]: [0.1, 0.25, 0.75, 0.9, 1.15, 2.4, 4.2, 5.6, 7.2, 9.5, 12, 15, 17, 20],
    [VAL]: [0.1, 0.25, 0.75, 0.9, 1.15, 2.4, 4.2, 5.6, 7.2, 9.5, 12, 15, 17, 20, 28, 40, 40.05, 50, 75, 95, 120, 120.05, 145, 170], // (40.05, 120.05: the quays' walls)
  };
  const sample = (prof, o) => {
    if (o <= prof[0][0]) return prof[0];
    for (let k = 1; k < prof.length; k++) {
      const q = prof[k];
      if (o <= q[0]) { const a = prof[k - 1], f = (o - a[0]) / (q[0] - a[0]); return [o, a[1] + (q[1] - a[1]) * f, q[2], a[3] + (q[3] - a[3]) * f]; }
    }
    return prof[prof.length - 1];
  };
  const PROFILE = {
    [MTN]: { cliff: OFFS[MTN].map((o) => sample(CLIFF, o)), other: OFFS[MTN].map((o) => sample(WOOD, o)), town: OFFS[MTN].map((o) => sample(TOWN_M, o)), village: OFFS[MTN].map((o) => sample(VILL_M, o)), harbour: OFFS[MTN].map((o) => sample(WOOD, o)), port: OFFS[MTN].map((o) => sample(PORT_M, o)), causeway: OFFS[MTN].map((o) => sample(CAUSE, o)), forest: OFFS[MTN].map((o) => sample(FOREST_M, o)), industry: OFFS[MTN].map((o) => sample(IND_M, o)), tea: OFFS[MTN].map((o) => sample(TEA_M, o)),
      shore: OFFS[MTN].map((o) => sample(SHORE_M, o)), boulevard: OFFS[MTN].map((o) => sample(BOUL_M, o)), cotswold: OFFS[MTN].map((o) => sample(COTS_M, o)), moor: OFFS[MTN].map((o) => sample(MOOR_M, o)) },
    [VAL]: { cliff: OFFS[VAL].map((o) => sample([...CLIFF, ...HEADLAND], o)), other: OFFS[VAL].map((o) => sample(VALLEY, o)), town: OFFS[VAL].map((o) => sample(TOWN_V, o)), village: OFFS[VAL].map((o) => sample(VILL_V, o)), harbour: OFFS[VAL].map((o) => sample(HARB_V, o)), port: OFFS[VAL].map((o) => sample(PORT_V, o)), causeway: OFFS[VAL].map((o) => sample(CAUSE, o)), forest: OFFS[VAL].map((o) => sample(FOREST_V, o)), industry: OFFS[VAL].map((o) => sample(IND_V, o)), tea: OFFS[VAL].map((o) => sample(TEA_V, o)),
      shore: OFFS[VAL].map((o) => sample(SHORE_V, o)), boulevard: OFFS[VAL].map((o) => sample(BOUL_V, o)), cotswold: OFFS[VAL].map((o) => sample(COTS_V, o)), moor: OFFS[VAL].map((o) => sample(MOOR_V, o)) },
  };
  // The land as laid out (sectionRaw), and as built (section): the same, but cut and
  // filled level under each house, a terrace the house stands on.
  const sections = new Map(), rawSections = new Map();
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
        return Math.abs(lx) <= h.w / 2 + 1.3 && lz >= -h.d / 2 - 1.1 && lz <= h.d / 2 + 3.1 ? [q[0], h.pad, q[2]] : q;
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
    const shift = side === VAL ? S(i).lay : 0;
    const ws = ['town', 'village', 'harbour', 'port', 'causeway', 'forest', 'industry', 'tea', ...ENG_KINDS].map((kind) => [kind, regionW(i, kind)]).filter(([, w]) => w > 0);
    const wsum = ws.reduce((a, [, w]) => a + w, 0);
    sec = OFFS[side].map((o, k) => {
      const c = P.cliff[k];
      // (the wooded or valley side, or a region's own ground: a town's or village's level
      // ground, a harbour's or port's quay)
      const o0 = P.other[k];
      let v = o0;
      if (wsum > 0) {
        let y = o0[1] * (1 - wsum), n = o0[3] * (1 - wsum), kind = o0[2];
        for (const [r, w] of ws) { const q = P[r][k]; y += q[1] * w; n += q[3] * w; if (w > 0.5) kind = q[2]; }
        v = [o, y, kind, n];
      }
      const y = v[1] + (c[1] - v[1]) * w, nz = v[3] + (c[3] - v[3]) * w;
      let oo = o, yy = y + nz * noise(`${side}${k}`, i);
      // A rock face is rough: each point of it pushed in or out and up or down a little,
      // sample to sample (a lumpier, slower wobble on top), never past its neighbours.
      if (w > 0.5 && k >= 5) {
        const r = (w - 0.5) * 2 * (noise(`lattice${side}`, i) >= 0.35 ? 0.12 : 1), gap = Math.min(o - OFFS[side][k - 1], (OFFS[side][k + 1] ?? o + 3) - o);
        const jo = (hash(ch(`rough${side}`), i, k) - 0.5) * 0.8 + 0.5 * noise(`roughO${side}${k}`, i, 3);
        const jy = (hash(ch(`roughY${side}`), i, k) - 0.5) * 2 + 0.6 * noise(`roughY${side}${k}`, i, 3);
        oo += r * gap * 0.38 * Math.max(-1, Math.min(1, jo));
        yy += r * (0.35 + 0.035 * Math.abs(y)) * jy;
      }
      return [HALF + shift + oo, yy, w > 0.5 ? c[2] : v[2]];
    });
    // Under a bridge the land falls away into the ravine: rock walls down to a mossy floor
    // (a river runs along it, down to the sea).
    const f = ravine(i);
    if (f > 0 && ravineKind(i) === 'river') {
      // a wide river valley: grassy banks down to a shingle bed under the water
      sec = sec.map((q, k) => {
        const floor = RIVER_BED + 0.6 * noise(`riv${side}`, i + k * 7);
        const y = q[1] + (Math.min(q[1], floor) - q[1]) * f;
        return [q[0], y, y < RIVER_Y + 0.6 ? 'beach' : f > 0.15 ? 'verge' : q[2]];
      });
    } else if (f > 0) {
      sec = sec.map((q, k) => {
        const floor = RAVINE_FLOOR + 2.5 * noise(`rav${side}`, i + k * 7);
        const y = q[1] + (Math.min(q[1], floor) - q[1]) * f;
        return [q[0], y, f > 0.85 && y < floor + 1 ? 'moss' : f > 0.15 ? 'rock' : q[2]];
      });
    }
    if (rawSections.size > 60000) rawSections.clear();
    rawSections.set(key, sec);
    return sec;
  }
  function heightAt(i, side, off, raw = false) {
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
      const p = S(i), base = HALF + (side === VAL ? p.lay : 0) + NEAR;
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
  function ringPoint(m, r) {
    const [x0, y0, z0] = cliffTop(m * S_CAP);
    const ridge = ridgeAt(m * S_CAP), u = RING_U[r];
    const jr = hash(ch('jr'), m, r) - 0.5, jh = hash(ch('jh'), m, r) - 0.5, jz = hash(ch('jz'), m, r) - 0.5;
    const wt = regionW(m * S_CAP, 'town') + regionW(m * S_CAP, 'boulevard'), wv = regionW(m * S_CAP, 'village') + 0.6 * (regionW(m * S_CAP, 'cotswold') + regionW(m * S_CAP, 'shore')); // (England: the fells close behind its moors)
    const wc = Math.max(path.cityOf(S(m * S_CAP).st) ? wt : 0, regionW(m * S_CAP, 'port'), regionW(m * S_CAP, 'industry')); // (a city or a port: flat ground far back, the hills only on the horizon)
    const uu = u * (1 - Math.max(wt * [0.8, 0.4, 0.12, 0, 0, 0][r], wc * [1, 1, 1, 1, 0.8, 0.35][r])) * (1 - wv * [1, 0.97, 0.85, 0.55, 0.3, 0.15][r]);
    let y = y0 + (ridge - y0) * uu + jh * 16 * (1 - uu * 0.5) * (1 - 0.9 * wv * (r < 3 ? 1 : 0)) * (1 - wc * (r < 4 ? 1 : 0));
    y += (-44.5 - y) * regionW(m * S_CAP, 'causeway'); // (a causeway: open sea on that side too)
    // Behind a bridge the ravine runs on up into the mountain as a valley, climbing and
    // narrowing inland until it is gone by the ridge.
    let v = 0, kind = null;
    for (let q = -S_CAP / 2; q <= S_CAP / 2; q += 2) { const f = ravine(m * S_CAP + q); if (f > v) { v = f; kind = ravineKind(m * S_CAP + q); } }
    if (v > 0) {
      const vr = v * [1, 0.85, 0.6, 0.35, 0.1, 0][r];
      const floor = kind === 'river' ? RIVER_BED + 3 + RING_D[r] * 0.09 : RAVINE_FLOOR + 4 + RING_D[r] * 0.14;
      y += (Math.min(y, floor) - y) * vr;
    }
    return [x0 - RING_D[r] * (1 + jr * 0.2), y, z0 + jz * 5];
  }
  // A point on the mountain above sample i: across ring r → r+1 (r = -1: from the cliff top).
  function capPoint(i, r, u) {
    const m = Math.floor(i / S_CAP), f = (i - m * S_CAP) / S_CAP;
    const ring = (q) => {
      if (q < 0) return cliffTop(i);
      const a = ringPoint(m, q), b = ringPoint(m + 1, q);
      return [a[0] + (b[0] - a[0]) * f, a[1] + (b[1] - a[1]) * f, a[2] + (b[2] - a[2]) * f];
    };
    const a = ring(r), b = ring(r + 1);
    return [a[0] + (b[0] - a[0]) * u, a[1] + (b[1] - a[1]) * u, a[2] + (b[2] - a[2]) * u];
  }

  // ---- waterfalls ----
  // Now and then a stream comes down the cliff on the mountain side as a waterfall, runs
  // under the road (which crosses it on a short bridge: a concrete parapet on the sea
  // side) and out down the slope to the sea. Sites on a fixed grid, each decided from its
  // own number: only on the classic coast (cliff above, open slope below), on a gentle
  // stretch, away from tunnels, bridges and lay-bys.
  const WF_GRID = 120;
  const wfCache = new Map();
  function waterfallSite(k) {
    if (wfCache.has(k)) return wfCache.get(k);
    let site = null;
    const i = k * WF_GRID + Math.floor(hash(ch('wfAt'), k) * 60) - 30;
    if (i > 60 && hash(ch('wf'), k) < 0.32 && !tunnelNear(i, 30) && absK(i, 6) < 1 / 45) {
      let ok = true;
      for (let j = -6; j <= 7 && ok; j++) ok = isCliff(i + j, MTN) && !isCliff(i + j, VAL) && !(S(i + j).lay > 0);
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

  // ---- shared materials and parts ----
  const groundMat = toon({ vertexColors: true });
  groundMat.userData.outlineParameters = { visible: false };
  // The road itself: the same, but never cut away for the camera (fx.js); everything else
  // round it is, where it comes between the camera and the car.
  const roadMat = groundMat.clone();
  roadMat.userData.outlineParameters = { visible: false };
  const roadDryMat = groundMat.clone(); // (under a tunnel's roof: never wet)
  roadDryMat.userData.outlineParameters = { visible: false };
  addCut(groundMat);
  addSeason(groundMat); addSeason(roadMat, true); addSeason(roadDryMat, 'dry');
  const propMat = toon({ vertexColors: true });
  addCut(propMat);
  addSeason(propMat);
  const farMat = addSeason(toon({ vertexColors: true }));
  farMat.userData.outlineParameters = { visible: false };
  const lampMat = new THREE.MeshBasicMaterial({ vertexColors: true });
  lampMat.userData.outlineParameters = { visible: false };
  const glowMat = new THREE.MeshBasicMaterial({ color: 0xfff3c4 });
  const windowGlowMat = new THREE.MeshBasicMaterial({ color: 0xffbd70 }); // lit shoji at golden hour
  const storeGlowMat = new THREE.MeshBasicMaterial({ color: 0xeef8ff }); // a konbini's bright glass front
  // (by day the glass reads as glass, a lit interior behind a blue-grey sheen; white only after dark)
  const STORE_DAY = new THREE.Color(0xa9c1cf), STORE_NIGHT = new THREE.Color(0xeef8ff);
  storeGlowMat.userData.outlineParameters = { visible: false };
  // Konbini signs: a few made-up chains' colours, 24 HOURS and コンビニ.
  const konbiniSignMat = [['#1f8a5c', '#2d4fa8'], ['#d2342c', '#26364f'], ['#7a3fb0', '#93c43a'], ['#1aa0c8', '#f0a020']].map(([a, b]) => {
    const tex = canvasSign((g2, w, h) => {
      g2.fillStyle = '#ffffff'; g2.fillRect(0, 0, w, h);
      g2.fillStyle = a; g2.fillRect(0, 0, w, h * 0.22);
      g2.fillStyle = b; g2.fillRect(0, h * 0.78, w, h * 0.22);
      g2.fillStyle = a; g2.font = `900 ${Math.round(h * 0.26)}px sans-serif`; g2.textAlign = 'center'; g2.textBaseline = 'middle';
      g2.fillText('コンビニ', w / 2, h * 0.43);
      g2.fillStyle = b; g2.font = `900 ${Math.round(h * 0.16)}px sans-serif`;
      g2.fillText('24 HOURS', w / 2, h * 0.65);
    }, 128, 96);
    const m = new THREE.MeshBasicMaterial({ map: tex });
    m.userData.outlineParameters = { visible: false };
    m.userData.tex = tex;
    return m;
  });
  // City advertising, bright in any light: wide billboards and tall hanging signs (kanban,
  // their words stacked top to bottom).
  const adMat = ([txt, bg, fg], w, h) => {
    const tex = canvasSign((g2, cw, chh) => {
      g2.fillStyle = bg; g2.fillRect(0, 0, cw, chh);
      g2.strokeStyle = fg; g2.lineWidth = 4; g2.strokeRect(5, 5, cw - 10, chh - 10);
      g2.fillStyle = fg; g2.textAlign = 'center'; g2.textBaseline = 'middle';
      const chars = [...txt];
      if (chh > cw) { const s = Math.min(cw * 0.7, (chh * 0.86) / chars.length); g2.font = `900 ${Math.round(s)}px sans-serif`; chars.forEach((c, n) => g2.fillText(c, cw / 2, chh * 0.07 + s * (n + 0.5))); }
      else { g2.font = `900 ${Math.round(Math.min(chh * 0.62, (cw * 0.86) / chars.length))}px sans-serif`; g2.fillText(txt, cw / 2, chh / 2); }
    }, w, h);
    const m = new THREE.MeshBasicMaterial({ map: tex });
    m.userData.outlineParameters = { visible: false };
    m.userData.tex = tex;
    return m;
  };
  const billboardMat = [['ラーメン', '#d2342c', '#fff5d0'], ['カラオケ', '#7a3fb0', '#ffe14a'], ['コーヒー', '#3b2a20', '#f2e6d0'], ['大セール', '#f0c020', '#d2342c'], ['ゲーム', '#1aa0c8', '#ffffff'], ['ホテル', '#1f2a44', '#f0a0c8'], ['焼肉', '#111111', '#ff6a2a'], ['ドラッグ', '#2fae5a', '#ffffff']].map((a) => adMat(a, 256, 96));
  const kanbanMat = [['居酒屋', '#d2342c', '#ffffff'], ['カラオケ', '#1f2a44', '#ffe14a'], ['麻雀', '#2fae5a', '#ffffff'], ['焼肉', '#111111', '#ff8a3a'], ['薬局', '#1aa0c8', '#ffffff'], ['ラーメン', '#f0c020', '#c01818'], ['寿司', '#f2f2ee', '#1f2a44']].map((a) => adMat(a, 64, 256));
  // City surfaces, tinted by the colours they're given: a facade (one 4 m x 3.1 m tile a
  // floor: the slab band, panel joints, a little grime) and the pavement (its tiles, the
  // yellow tactile strip; u across it, kerb to wall, v along it every 2 m).
  const tiled = (draw) => { const t = canvasSign(draw, 128, 128); t.wrapS = t.wrapT = THREE.RepeatWrapping; return t; };
  const facadeTex = tiled((g2, w, h) => {
    const rr = random(77);
    g2.fillStyle = '#ececec'; g2.fillRect(0, 0, w, h);
    for (let q = 0; q < 500; q++) { g2.fillStyle = `rgba(0,0,0,${0.03 + rr() * 0.05})`; g2.fillRect(rr() * w, rr() * h, 1 + rr() * 3, 1 + rr() * 6); }
    g2.fillStyle = '#c4c4c4'; g2.fillRect(0, h - 15, w, 15);
    g2.fillStyle = '#9c9c9c'; g2.fillRect(0, h - 16, w, 2); g2.fillRect(0, h - 2, w, 2);
    g2.fillStyle = '#b4b4b4'; g2.fillRect(0, 0, 2, h); g2.fillRect(w / 2 - 1, 0, 2, h - 15); g2.fillRect(0, h * 0.42, w, 1);
  });
  const walkTex = tiled((g2, w, h) => {
    g2.fillStyle = '#cdc8be'; g2.fillRect(0, 0, w, h);
    g2.fillStyle = '#a7a298'; for (let q = 0; q <= w; q += 16) { g2.fillRect(q, 0, 1, h); g2.fillRect(0, q, w, 1); }
    g2.fillStyle = '#e2bd2a'; g2.fillRect(24, 0, 18, h);
    g2.fillStyle = '#c89f18'; for (let y = 3; y < h; y += 6) for (let x = 27; x < 42; x += 6) g2.fillRect(x, y, 3, 3);
    g2.fillStyle = '#8f8b84'; g2.fillRect(0, 0, 6, h); // the kerb's top
  });
  const facadeMat = addSeason(addCut(toon({ vertexColors: true, map: facadeTex })));
  // The towers behind a city: a 16 m x 12.4 m tile of windows (4 x 4), some of them lit
  // after dark (the emissive map, its strength set by the climate).
  const towerTex = tiled((g2, w, h) => {
    const rr = random(91);
    g2.fillStyle = '#e8e8e8'; g2.fillRect(0, 0, w, h);
    for (let a = 0; a < 4; a++) for (let b = 0; b < 4; b++) { g2.fillStyle = rr() < 0.3 ? '#8a96a4' : '#4a525c'; g2.fillRect(a * 32 + 4, b * 32 + 8, 24, 16); }
    g2.fillStyle = '#c2c2c2'; for (let b = 0; b < 4; b++) g2.fillRect(0, b * 32 + 28, w, 4);
  });
  const towerGlow = tiled((g2, w, h) => {
    const rr = random(92);
    g2.fillStyle = '#000000'; g2.fillRect(0, 0, w, h);
    for (let a = 0; a < 4; a++) for (let b = 0; b < 4; b++) if (rr() < 0.45) { g2.fillStyle = rr() < 0.7 ? '#ffc070' : '#e8f4ff'; g2.fillRect(a * 32 + 4, b * 32 + 8, 24, 16); }
  });
  const towerMat = addSeason(addCut(toon({ vertexColors: true, map: towerTex, emissive: 0xffffff, emissiveMap: towerGlow, emissiveIntensity: 0 })));
  const walkMat = addSeason(addCut(toon({ map: walkTex })));
  glowMat.userData.outlineParameters = { visible: false };
  const mirrorMat = toon({ color: 0xcfe3f0, emissive: 0x334455 });
  mirrorMat.userData.outlineParameters = { visible: false };
  const plaqueBlue = toon({ color: 0x23426b });
  const bannerRed = toon({ color: 0xd2402e });
  const signTex = {
    left: canvasSign((g) => warningArrow(g, 1)), right: canvasSign((g) => warningArrow(g, -1)),
    chevL: canvasSign((g) => chevron(g, 1), 64, 96), chevR: canvasSign((g) => chevron(g, -1), 64, 96),
    limit: canvasSign(speedLimit),
  };
  const signMat = Object.fromEntries(Object.entries(signTex).map(([k, t]) => {
    const m = toon({ map: t, transparent: true, alphaTest: 0.5, side: THREE.DoubleSide });
    m.userData.outlineParameters = { visible: false };
    return [k, m];
  }));
  // Painted words on the road (スピード落とせ before a hairpin, 40 after a tunnel) and
  // small plates by it (hairpin numbers, kilometre posts): textures made as needed, kept.
  const madeMats = new Map();
  function madeMat(key, make) {
    let m = madeMats.get(key);
    if (!m) { m = make(); m.userData.outlineParameters = { visible: false }; madeMats.set(key, m); }
    return m;
  }
  // (the lines run far to near: the first one is read last, nearest the driver)
  const roadText = (lines) => (g2, w, h) => {
    g2.fillStyle = '#f4f2ea'; g2.textAlign = 'center'; g2.textBaseline = 'middle';
    const n = lines.length, lh = h / n;
    lines.forEach((t, k) => {
      g2.save();
      g2.translate(w / 2, lh * (k + 0.5));
      g2.scale(1, 2.4); // stretched along the road, so it reads in perspective
      const size = Math.min(w * 0.92 / Math.max(1, [...t].length * 0.95), lh / 2.6);
      g2.font = `900 ${Math.round(size)}px sans-serif`;
      g2.fillText(t, 0, 0);
      g2.restore();
    });
  };
  const paintMat = (key, lines) => madeMat(`paint:${key}`, () => addSeason(toon({
    map: canvasSign(roadText(lines), 128, 256), emissive: 0x4a4a46, transparent: true, alphaTest: 0.35, depthWrite: false, side: THREE.DoubleSide,
    polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -3,
  }), true));
  const plateMat = (key, draw, w = 128, h = 96) => madeMat(`plate:${key}`, () => toon({ map: canvasSign(draw, w, h), side: THREE.DoubleSide }));
  // A hairpin's number plate: white on blue, as on the old mountain passes.
  const hairpinPlate = (n) => plateMat(`hp${n}`, (g2, w, h) => {
    g2.fillStyle = '#f4f4f0'; g2.fillRect(0, 0, w, h);
    g2.fillStyle = '#1f4f9e'; g2.fillRect(5, 5, w - 10, h - 10);
    g2.fillStyle = '#ffffff'; g2.textAlign = 'center'; g2.textBaseline = 'middle';
    g2.font = '900 40px sans-serif'; g2.fillText(`No.${n}`, w / 2, h * 0.42);
    g2.font = '700 17px sans-serif'; g2.fillText('ヘアピンカーブ', w / 2, h * 0.8);
  });
  // A kilometre post's plate (kiro-posuto): the distance from the start, black on white.
  const kmPlate = (n) => plateMat(`km${n}`, (g2, w, h) => {
    g2.fillStyle = '#2f8a4e'; g2.fillRect(0, 0, w, h);
    g2.fillStyle = '#f6f6f2'; g2.fillRect(6, 6, w - 12, h - 12);
    g2.fillStyle = '#1b1b1b'; g2.textAlign = 'center'; g2.textBaseline = 'middle';
    g2.font = '900 54px sans-serif'; g2.fillText(String(n), w / 2, h * 0.45);
    g2.font = '700 16px sans-serif'; g2.fillText('km', w / 2, h * 0.83);
  });
  const parkingSign = plateMat('P', (g2, w, h) => {
    g2.fillStyle = '#1f4f9e'; g2.fillRect(0, 0, w, h);
    g2.strokeStyle = '#ffffff'; g2.lineWidth = 5; g2.strokeRect(6, 6, w - 12, h - 12);
    g2.fillStyle = '#ffffff'; g2.textAlign = 'center'; g2.textBaseline = 'middle';
    g2.font = '900 80px sans-serif'; g2.fillText('P', w / 2, h * 0.52);
  }, 128, 128);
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
    g2.font = '900 30px sans-serif'; g2.fillText('K7', 52, h / 2 + 2);
    g2.fillStyle = '#ffffff'; g2.font = '900 34px sans-serif'; g2.fillText('海岸線', 160, h * 0.38);
    g2.font = '700 15px sans-serif'; g2.fillText('COAST ROUTE', 160, h * 0.74);
    g2.beginPath(); g2.moveTo(228, h / 2 - 14); g2.lineTo(248, h / 2); g2.lineTo(228, h / 2 + 14); g2.fill();
    g2.fillRect(212, h / 2 - 5, 18, 10);
  }, 256, 96);
  const toiletSign = plateMat('wc', (g2, w, h) => {
    g2.fillStyle = '#ffffff'; g2.fillRect(0, 0, w, h);
    g2.fillStyle = '#1b1b1b'; g2.textAlign = 'center'; g2.textBaseline = 'middle';
    g2.font = '900 30px sans-serif'; g2.fillText('トイレ', w / 2, h / 2);
  }, 128, 48);
  // Rockfall netting: diamond wire mesh draped over the rock face (repeats, v = metres up).
  const netTex = canvasSign((g2, w, h) => {
    g2.clearRect(0, 0, w, h);
    g2.strokeStyle = '#3a3d40'; g2.lineWidth = 3;
    g2.beginPath(); g2.moveTo(0, 0); g2.lineTo(w, h); g2.moveTo(w, 0); g2.lineTo(0, h); g2.stroke();
    g2.lineWidth = 2; g2.strokeRect(0, 0, w, h);
  }, 32, 32);
  netTex.wrapS = netTex.wrapT = THREE.RepeatWrapping;
  const netMat = toon({ map: netTex, transparent: true, alphaTest: 0.3, side: THREE.DoubleSide });
  netMat.userData.outlineParameters = { visible: false };
  // A ramen stall's paper lanterns (only out after dark) and the steam off an onsen.
  const lanternGlowMat = new THREE.MeshBasicMaterial({ color: 0xff5a2a });
  lanternGlowMat.userData.outlineParameters = { visible: false };
  const stallLightMat = new THREE.MeshBasicMaterial({ color: 0xffc070 });
  stallLightMat.userData.outlineParameters = { visible: false };
  const nightGroups = []; // groups shown only after dark (the ramen stalls)
  const steamGeo = new THREE.IcosahedronGeometry(1, 0);
  const steamMat = toon({ color: 0xf4f1ec, transparent: true, opacity: 0.5, depthWrite: false });
  steamMat.userData.outlineParameters = { visible: false };
  const steams = []; // { mesh, seeds }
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
          gl_FragColor = vec4(uColor * edge * along * dust * vS * seen, 1.0);
        }`,
      transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, fog: false,
    });
    m.userData.outlineParameters = { visible: false };
    return m;
  };
  const SHAFT = new THREE.Color(0xb0702c);
  const sunShaftMat = beamMat(0xb0702c, 0); // golden-hour light
  const lampConeMat = beamMat(0x24170a, 1);
  const poolMat = new THREE.ShaderMaterial({
    uniforms: { uColor: { value: new THREE.Color(0xff9a3c) } },
    vertexShader: `attribute float strength; varying float vS; varying vec2 vUv;
      void main() { vUv = uv; vS = strength; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`,
    fragmentShader: `uniform vec3 uColor; varying float vS; varying vec2 vUv;
      void main() { float r = length(vUv * 2.0 - 1.0); float a = 1.0 - smoothstep(0.0, 1.0, r); gl_FragColor = vec4(uColor * a * a * vS, 1.0); }`,
    transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide,
    polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2,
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
  const LENS_OFF = new THREE.Color(0x55585c), LENS_ON = new THREE.Color(0xfff1d0), POOL_ON = new THREE.Color(0x9a7a4c), CONE_ON = new THREE.Color(0x2c2416);
  // In a town the street lights are the old sodium ones: orange.
  const townLensMat = streetLensMat.clone();
  townLensMat.userData.outlineParameters = { visible: false };
  const townPoolMat = poolMat.clone();
  townPoolMat.uniforms = { uColor: { value: new THREE.Color(0) } };
  townPoolMat.userData.outlineParameters = { visible: false };
  const townConeMat = beamMat(0x000000, 1);
  const S_LENS_ON = new THREE.Color(0xffb04a), S_POOL_ON = new THREE.Color(0xb0602a), S_CONE_ON = new THREE.Color(0x3c240c);
  // Running water (river bridges, waterfalls): flat cel blue with white streaks that run
  // downstream (the texture scrolls in update()). Its v coordinate is metres downstream.
  function waterTexture(fall) {
    const c = document.createElement('canvas');
    c.width = 64; c.height = 256;
    const x = c.getContext('2d');
    x.fillStyle = fall ? '#8fcde0' : '#3f86a8';
    x.fillRect(0, 0, 64, 256);
    const r = random(fall ? 91 : 37);
    x.fillStyle = fall ? '#f4fbff' : '#a9d6e6';
    for (let n = 0; n < (fall ? 26 : 14); n++) {
      const w = fall ? 2 + r() * 5 : 6 + r() * 14, h = fall ? 40 + r() * 90 : 6 + r() * 10;
      const px = r() * 64, py = r() * 256;
      for (const dy of [0, -256, 256]) x.fillRect(px, py + dy, w, h); // wraps top to bottom
    }
    const t = new THREE.CanvasTexture(c);
    t.wrapS = t.wrapT = THREE.RepeatWrapping;
    t.colorSpace = THREE.SRGBColorSpace;
    t.magFilter = THREE.NearestFilter;
    return t;
  }
  const riverTex = waterTexture(false), fallTex = waterTexture(true);
  const riverMat = toon({ map: riverTex, side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -1 });
  const fallMat = toon({ map: fallTex, side: THREE.DoubleSide, emissive: 0x3a6a78, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 });
  riverMat.userData.outlineParameters = fallMat.userData.outlineParameters = { visible: false };
  // Splash where a waterfall lands: white droplets thrown up and out, falling back,
  // over and over (each its own phase), inked like everything else.
  const splashMat = toon({ color: 0xffffff, emissive: 0x9fbac4 });
  const splashGeo = new THREE.IcosahedronGeometry(1, 0);
  const SPLASH_N = 70;
  const splashes = []; // { mesh, seeds }
  // Water quads with their own uv (u across the flow, v metres downstream / 4).
  class Water {
    constructor() { this.p = []; this.uv = []; }
    quad(a, b, c, d, ua, ub, uc, ud) { this.p.push(...a, ...b, ...c, ...a, ...c, ...d); this.uv.push(...ua, ...ub, ...uc, ...ua, ...uc, ...ud); }
    geometry() {
      const g = new THREE.BufferGeometry();
      g.setAttribute('position', new THREE.Float32BufferAttribute(this.p, 3));
      g.setAttribute('uv', new THREE.Float32BufferAttribute(this.uv, 2));
      g.computeVertexNormals();
      return g;
    }
  }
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
  const shaftGeometry = (ground, top, r, k) => beamGeometry(ground, top, r * 1.25, r, k);
  // A flat quad of lamplight: centre c, half-extents along u and v (vectors), brightness k.
  function poolGeometry(c, u, v, k) {
    const p = [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([a, b]) => [c[0] + u[0] * a + v[0] * b, c[1] + u[1] * a + v[1] * b, c[2] + u[2] * a + v[2] * b]);
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.Float32BufferAttribute([...p[0], ...p[1], ...p[2], ...p[0], ...p[2], ...p[3]], 3));
    geo.setAttribute('uv', new THREE.Float32BufferAttribute([0, 0, 1, 0, 1, 1, 0, 0, 1, 1, 0, 1], 2));
    geo.setAttribute('normal', new THREE.Float32BufferAttribute(new Array(18).fill(0).map((_, n) => (n % 3 === 1 ? 1 : 0)), 3));
    geo.setAttribute('strength', new THREE.Float32BufferAttribute(new Array(6).fill(k), 1));
    return geo;
  }
  // A small upright sign: centre c, along the road (t = [tx, tz]), w x h m, facing the
  // point `to` (level with it); uv 0..1 reading left to right as seen from there.
  function plateGeometry(c, [tx, tz], to, w, h) {
    let ax = tx * w / 2, az = tz * w / 2;
    const nx = to[0] - c[0], nz = to[2] - c[2];
    if (ax * nz - az * nx < 0) { ax = -ax; az = -az; } // (along x up must face `to`)
    const p = [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([a, b]) => [c[0] + ax * a, c[1] + (h / 2) * b, c[2] + az * a]);
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.Float32BufferAttribute([...p[0], ...p[1], ...p[2], ...p[0], ...p[2], ...p[3]], 3));
    geo.setAttribute('uv', new THREE.Float32BufferAttribute([0, 0, 1, 0, 1, 1, 0, 0, 1, 1, 0, 1], 2));
    return geo;
  }
  // The tunnels' fittings' signs, lit: 消火器 (fire extinguisher) and 非常電話 (emergency phone).
  const fittingSign = (txt, bg) => {
    const tex = canvasSign((g2, w, h) => {
      g2.fillStyle = bg; g2.fillRect(0, 0, w, h);
      g2.strokeStyle = '#ffffff'; g2.lineWidth = 3; g2.strokeRect(3, 3, w - 6, h - 6);
      g2.fillStyle = '#ffffff'; g2.textAlign = 'center'; g2.textBaseline = 'middle';
      g2.font = `900 ${Math.round(h * 0.56)}px "Yu Gothic", "Meiryo", sans-serif`;
      g2.fillText(txt, w / 2, h * 0.54);
    }, 128, 48);
    const m = new THREE.MeshBasicMaterial({ map: tex });
    m.userData.outlineParameters = { visible: false };
    m.userData.tex = tex;
    return m;
  };
  const fireSignMat = fittingSign('消火器', '#c8302a'), sosSignMat = fittingSign('非常電話', '#1f8a55');
  const shared = [fireSignMat, sosSignMat, fireSignMat.userData.tex, sosSignMat.userData.tex, splashMat, splashGeo, riverTex, fallTex, riverMat, fallMat, windowGlowMat, storeGlowMat, ...konbiniSignMat, ...konbiniSignMat.map((m) => m.userData.tex), ...billboardMat, ...kanbanMat, ...[...billboardMat, ...kanbanMat].map((m) => m.userData.tex), groundMat, roadMat, roadDryMat, propMat, farMat, facadeTex, walkTex, facadeMat, walkMat, towerTex, towerGlow, towerMat, lampMat, glowMat, mirrorMat, plaqueBlue, bannerRed, sunShaftMat, lampConeMat, poolMat, streetLensMat, streetPoolMat, streetConeMat, townLensMat, townPoolMat, townConeMat, lanternGlowMat, stallLightMat, steamGeo, steamMat, netTex, netMat, ...Object.values(signTex), ...Object.values(signMat)];

  // ---- the road rises and falls ----
  // The height of the road is a smooth function of z (the road always heads along +z, so
  // each z is one place on the road): a few long swells over each other, up to ~10%
  // steep, the start on a level spot. Everything built is lifted by it afterwards (see
  // lift): land at road height by the full amount, down toward the sea by less, so the
  // shore stays on the water.
  const EP = [0, 1, 2].map((k) => (hash(ch('elev'), k) < 0.5 ? 1 : -1) * Math.PI / 2);
  const E0 = (z) => 9 * Math.sin(z / 310 + EP[0]) + 6 * Math.sin(z / 150 + EP[1]) + 2.2 * Math.sin(z / 63 + EP[2]);
  const Ez0 = E0(0);
  // Down by the water: in a harbour or a port the road comes down to DIP m below its usual
  // height (the quays a couple of metres above the sea), easing down over RAMP samples
  // before the tunnel into it and back up after. The swells flatten out on the way.
  const DIP = 42, RAMP = 420;
  const lowSt = (st) => { const r = path.regionOf(st); return r === 'harbour' || r === 'port' || r === 'causeway' || r === 'industry' || r === 'shore'; };
  const lowAt = (i) => { const p = S(i); return lowSt(p.st) || (p.bl > 0 && lowSt(p.st + 1)); };
  const dipCache = new Map();
  function dipW(i) {
    let w = dipCache.get(i);
    if (w !== undefined) return w;
    let dist = RAMP;
    if (lowAt(i)) dist = 0;
    else for (let j = 1; j < RAMP; j++) if (lowAt(i + j) || lowAt(i - j)) { dist = j; break; }
    w = smooth(1 - dist / RAMP);
    if (dipCache.size > 50000) dipCache.clear();
    dipCache.set(i, w);
    return w;
  }
  // The sample at z (the road always heads along +z, so z only grows along it), fractional.
  function sampleAtZ(z) {
    // (only over the road planned so far: far-off scenery past it takes the end's weight)
    const [r0, r1] = path.range();
    if (z >= S(r1).z) return r1;
    if (z <= S(r0).z) return r0;
    let lo, hi;
    if (z >= 0) { lo = 0; hi = 64; while (S(Math.min(hi, r1)).z < z) { lo = hi; hi *= 2; } hi = Math.min(hi, r1); }
    else { hi = 0; lo = -64; while (S(Math.max(lo, r0)).z > z) { hi = lo; lo *= 2; } lo = Math.max(lo, r0); }
    while (hi - lo > 1) { const m = (lo + hi) >> 1; if (S(m).z <= z) lo = m; else hi = m; }
    const a = S(lo).z, b = S(hi).z;
    return lo + (b > a ? THREE.MathUtils.clamp((z - a) / (b - a), 0, 1) : 0);
  }
  const lowW = (z) => { const f = sampleAtZ(z), i = Math.floor(f), a = dipW(i); return a + (dipW(i + 1) - a) * (f - i); };
  const elevation = (z) => { const w = lowW(z); return w > 0 ? (E0(z) - Ez0) * (1 - w) - DIP * w : E0(z) - Ez0; };
  const liftY = (y, z) => y + elevation(z) * THREE.MathUtils.clamp((y - SEA) / -SEA, 0, 1);
  // Where the road dips toward the sea (harbours, ports) the land between road and sea is
  // squashed flat; liftY per vertex would squash the houses and trees on it too. There
  // an object moves with the ground under it instead, keeping its shape.
  const groundCache = new Map(), gHint = { i: 0 };
  function groundY(x, z) {
    const key = Math.round(x) * 100003 + Math.round(z);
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
  function liftRigidY(x, y, z) {
    // (only where the road dips to the sea: elsewhere, a bridge's rib over a ravine would be
    // pulled toward the ravine floor under it, off the deck)
    const e = elevation(z), w = lowW(z);
    if (w === 0) return liftY(y, z);
    const t = (v) => THREE.MathUtils.clamp((v - SEA) / -SEA, 0, 1);
    return y + e * (t(y) + (t(groundY(x, z)) - t(y)) * w);
  }
  // A harbour's or a port's quays and water (ports.js), built where they stand.
  // England's roadside, buildings and backdrop (england.js).
  const england = createEngland({ S, DS, HALF, VAL, MTN, pt, landPt, plotFrame, liftY, landHeightXZ, heightAt, nearest, limit, regionW, eng, random, hash, ch, tunnelNear, absK, noise });
  const ports = createPorts({ S, DS, HALF, VAL, MTN, SEA, limit, nearest, landPt, quayY: elevation, random, hash, ch, regionOf: path.regionOf, QUAY: { harbour: QUAY_H, port: QUAY_P } });
  let sharedGeo = null;
  function* lift(o) {
    sharedGeo ??= new Set(Object.values(GEO).flat());
    {
      if (!o.isMesh || o.name === 'reflection' || o.userData.final) return; // (final: built where it stands, e.g. a harbour's boats on the water)
      if (o.position.lengthSq() === 0 && !sharedGeo.has(o.geometry) && !o.userData.lifted) {
        const p = o.geometry.attributes.position, an = o.geometry.attributes.anchor;
        for (let i = 0; i < p.count; i++) {
          p.setY(i, an ? liftRigidY(an.getX(i), p.getY(i), an.getY(i)) : liftY(p.getY(i), p.getZ(i)));
          if ((i & 1023) === 1023) yield;
        }
        if (an) o.geometry.deleteAttribute('anchor');
        if (!o.userData.keepNormals && !an) o.geometry.computeVertexNormals(); // (anchored pieces only move up, so their own normals hold)
        o.geometry.computeBoundingBox();
        o.geometry.computeBoundingSphere();
        o.userData.lifted = true;
      } else o.position.y = liftY(o.position.y, o.position.z);
    }
  }
  // ---- ink: manga detail lines along the creases of the land and everything on it ----
  // Only edges shared by two faces that meet at more than `deg` degrees: a chunk's open
  // borders (where it meets the next chunk) get no line, so no seams are drawn.
  const inkMat = addCut(new THREE.LineBasicMaterial({ color: 0x15100c, transparent: true, opacity: 0.6 }));
  inkMat.userData.outlineParameters = { visible: false };
  shared.push(inkMat);
  function* creaseEdges(geo, deg) {
    const p = geo.attributes.position, idx = geo.index, n = idx ? idx.count : p.count;
    const cosT = Math.cos((deg * Math.PI) / 180), open = new Map(), out = [];
    const v = [0, 0, 0].map(() => new THREE.Vector3()), nrm = new THREE.Vector3(), e1 = new THREE.Vector3(), e2 = new THREE.Vector3();
    const key = (q) => `${Math.round(q.x * 500)},${Math.round(q.y * 500)},${Math.round(q.z * 500)}`;
    const smooth = idx ? null : geo.attributes.normal;
    for (let t = 0; t < n; t += 3) {
      if (t % 1536 === 1533) yield;
      for (let k = 0; k < 3; k++) v[k].fromBufferAttribute(p, idx ? idx.getX(t + k) : t + k);
      nrm.crossVectors(e1.subVectors(v[1], v[0]), e2.subVectors(v[2], v[0]));
      const len = nrm.length();
      if (!(len > 1e-9)) continue;
      nrm.divideScalar(len);
      const ks = [key(v[0]), key(v[1]), key(v[2])];
      // The normals the faces are shaded with, where they are their own (unindexed):
      // a crease shaded smooth (a clump of leaves) is drawn as round, so gets no line.
      const sm = smooth ? [0, 1, 2].map((k) => [smooth.getX(t + k), smooth.getY(t + k), smooth.getZ(t + k)]) : null;
      for (let k = 0; k < 3; k++) {
        const a = ks[k], b = ks[(k + 1) % 3];
        const ek = a < b ? `${a}|${b}` : `${b}|${a}`;
        const other = open.get(ek);
        if (other) {
          open.delete(ek);
          const s0 = other.s?.[a], s1 = sm?.[k];
          const soft = s0 && s1 && s0[0] * s1[0] + s0[1] * s1[1] + s0[2] * s1[2] > cosT;
          if (!soft && other.f[0] * nrm.x + other.f[1] * nrm.y + other.f[2] * nrm.z < cosT) {
            const A = v[k], B = v[(k + 1) % 3];
            out.push(A.x, A.y, A.z, B.x, B.y, B.z);
          }
        } else open.set(ek, { f: [nrm.x, nrm.y, nrm.z], s: sm && { [a]: sm[k], [b]: sm[(k + 1) % 3] } });
      }
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(out, 3));
    return g;
  }
  function* ink(o) {
    if (!o.isMesh || o.userData.inked) return;
    const deg = o.material === propMat || o.material === facadeMat || o.material === towerMat ? 24 : o.material === walkMat ? 32 : o.material === groundMat || o.material === roadMat || o.material === roadDryMat ? 32 : 0;
    if (!deg) return;
    const lines = new THREE.LineSegments(yield* creaseEdges(o.geometry, deg), inkMat);
    lines.raycast = () => {};
    lines.matrixAutoUpdate = false;
    o.add(lines);
    o.userData.inked = true;
  }
  // A chunk made in steps (built a section at a time, then its meshes lifted and inked a slice at a time), so a far one
  // can be spread over several frames instead of hitching one. Returns the chunk when done.
  function* make(kind, k) {
    const chk = kind === 'terrain' ? buildTerrain(k) : yield* buildDetail(k);
    yield;
    const meshes = [];
    chk.group.traverse((o) => meshes.push(o));
    for (const o of meshes) { yield* lift(o); yield; }
    for (const o of meshes) { yield* ink(o); yield; }
    return chk;
  }
  // The road under (x, z): its height, slope (dy/dx, dy/dz) and how it curves (second
  // derivatives), for the physics.
  const groundOut = { y: 0, gx: 0, gz: 0, hxx: 0, hxz: 0, hzz: 0 };
  function ground(x, z) {
    const y = elevation(z);
    groundOut.y = y;
    groundOut.gz = elevation(z + 0.5) - elevation(z - 0.5);
    groundOut.hzz = elevation(z + 1) - 2 * y + elevation(z - 1);
    return groundOut;
  }
  const GEO = {
    trunk: new THREE.CylinderGeometry(0.16, 0.26, 2.6, 5),
    blossom: new THREE.IcosahedronGeometry(1.5, 0),
    cedar: [new THREE.ConeGeometry(2, 3.6, 7), new THREE.ConeGeometry(1.55, 3.2, 7), new THREE.ConeGeometry(1, 2.8, 7)],
    rock: new THREE.DodecahedronGeometry(1, 0),
    pole: new THREE.CylinderGeometry(0.12, 0.16, 9, 6),
    post: new THREE.CylinderGeometry(0.06, 0.06, 0.85, 6),
    signPost: new THREE.CylinderGeometry(0.04, 0.04, 2.6, 5),
    crossArm: new THREE.BoxGeometry(2, 0.12, 0.12),
    sign: new THREE.PlaneGeometry(1, 1),
    mirrorDisc: new THREE.CircleGeometry(0.36, 12),
    hipRoof: new THREE.ConeGeometry(1, 1, 4).rotateY(Math.PI / 4), // square pyramid, half-side 1/√2
    frustum: new THREE.CylinderGeometry(0.85, 1, 1, 4, 1).rotateY(Math.PI / 4), // a castle's stone base: half-side 1/√2 at the foot
    keiWheel: new THREE.CylinderGeometry(0.28, 0.28, 0.18, 10).rotateZ(Math.PI / 2),
  };
  // Lay-by vending machines: [body, brand band]; the drinks in their windows.
  const VEND = [[0xf4f4f2, 0xd6402f], [0xd6402f, 0xf4f4f2], [0x2f62b0, 0xf4f4f2], [0xf0c020, 0x2a2d33], [0x2fae5a, 0xf4f4f2]];
  const DRINKS = [0xd6402f, 0xf0c020, 0x2fae5a, 0x2f62b0, 0xf4f4f2, 0x8a5a30, 0xe07a20];

  // ---- a chunk's land, road and tunnels (seen from far: built out into the fog) ----
  const chunkRand = (kind, c) => random(Math.floor(hash(ch(kind), c) * 4294967296) | 0);
  function buildTerrain(c) {
    const i0 = c * C, i1 = i0 + C;
    S(i1 + 200); S(i0 - 200); // the centre line planned well past both ends
    const rand = chunkRand('terrain', c);
    const tone = (hex, amount) => new THREE.Color(hex).multiplyScalar(1 + (rand() - 0.5) * amount);
    const pick = (arr) => arr[Math.floor(rand() * arr.length)];
    let cityNow = false; // (a city's ground: paved over, not green)
    const colourOf = (kind, y) => {
      if (cityNow && /forest|woods|verge|slope|paddy|yard|rock|moss/.test(kind)) return tone(pick([0x8f8b84, 0x9b9993, 0x86827b]), 0.06);
      switch (kind) {
        case 'gutter': case 'base': return tone(COL.concrete, 0.06);
        case 'rock': return tone(pick(COL.rock), 0.1);
        case 'moss': return tone(COL.moss, 0.15);
        case 'forest': return tone(pick(COL.forest), 0.12);
        case 'woods': return tone(0x4f6b34, 0.14); // shaded floor of the wood
        case 'shoulder': return tone(0x6c6c68, 0.08);
        case 'verge': return tone(pick(COL.grass), 0.1);
        case 'slope': return tone(y < -26 ? 0x5c8a45 : pick(COL.grass), 0.12);
        case 'beach': return tone(COL.sand, 0.08);
        case 'pave': return tone(0x9b9993, 0.05);
        case 'yard': return tone(0x8f8778, 0.08);
        case 'teafloor': return tone(pick([0x6e5a40, 0x67543c, 0x75603f]), 0.06);
        case 'tea': return tone(pick([0x33574e, 0x30534a, 0x375c52]), 0.06); // (evergreen: see the tea rows)
        case 'dirt': return tone(pick([0x8a6e4b, 0x7f6444, 0x927552]), 0.06);
        case 'quay': return tone(pick([0xc3beb2, 0xbdb8ac, 0xc9c4b8]), 0.04); // (sun-bleached harbour concrete)
        case 'paddy': return tone(pick([0x6f9b3d, 0x648f37, 0x7aa447, 0x5d8a3a]), 0.05);
        case 'prom': return tone(pick([0xa7a196, 0xaea89c, 0x9f998e]), 0.04); // (flagstones)
        case 'seawall': return tone(0xb5ae9e, 0.05);
        case 'shingle': return tone(pick([0xc7b89a, 0xbdae90, 0xcfc2a6]), 0.05);
        case 'field': return tone(pick([0x6f9a45, 0x76a04b, 0x67913f]), 0.08);
        case 'moor': return tone(pick([0x8a8150, 0x7d7a45, 0x6b5a3e, 0x857a4a]), 0.08); // (bleached grass, heather)
        case 'fell': return tone(pick([0x6f7a4c, 0x7b7f55, 0x66704a]), 0.1);
        default: return tone(COL.sea, 0.05);
      }
    };
    const g = new THREE.Group();
    const own = [];
    const land = new Tris(), road = new Tris(), roadIn = new Tris(), bore = new Tris(), lamps = new Tris();
    const glow = [], pools = [], fireSigns = [], sosSigns = [];
    const props = new Props(), far = new Props();

    for (let i = i0; i < i1; i++) {
      const j = i + 1;
      cityNow = regionW(i, 'town') > 0.5 && path.cityOf(S(i).st);
      for (const side of [MTN, VAL]) {
        const a = section(i, side), b = section(j, side);
        const edge = side === VAL ? HALF + S(i).lay : HALF, edgeJ = side === VAL ? HALF + S(j).lay : HALF;
        // (not on a bridge: its deck edge is there, the land far below)
        if (!(ravine(i) > 0.01 || ravine(j) > 0.01)) land.quad(pt(i, side * edge, 0.015), landPt(i, side, a[0][0], a[0][1]), landPt(j, side, b[0][0], b[0][1]), pt(j, side * edgeJ, 0.015), tone(isCliff(i, side) ? COL.concrete : dirtW(i) > 0.5 ? 0x86694a : 0x6c6c68, 0.06));
        for (let k = 0; k < a.length - 1; k++) {
          land.quad(
            landPt(i, side, a[k][0], a[k][1]), landPt(i, side, a[k + 1][0], a[k + 1][1]),
            landPt(j, side, b[k + 1][0], b[k + 1][1]), landPt(j, side, b[k][0], b[k][1]),
            colourOf(a[k + 1][2], a[k + 1][1]),
          );
        }
      }
    }
    // The mountain: from the cliff top (every sample) to the first ring of facets
    // (every S_CAP), then ring to ring up over the ridge.
    for (let m = i0 / S_CAP; m < i1 / S_CAP; m++) {
      const c1 = ringPoint(m, 0);
      const plain = inVillage(m * S_CAP), wet = regionW(m * S_CAP, 'causeway') > 0.5, tea = regionW(m * S_CAP, 'tea') > 0.5;
      cityNow = regionW(m * S_CAP, 'town') > 0.5 && path.cityOf(S(m * S_CAP).st) || regionW(m * S_CAP, 'industry') > 0.5; // (an industrial bay: paved far back too)
      const en = eng(m * S_CAP) > 0.5, moorish = regionW(m * S_CAP, 'moor') > 0.5;
      const near = wet ? 'sea' : tea ? 'tea' : plain ? 'paddy' : en ? (moorish ? 'moor' : 'field') : 'forest';
      for (let i = m * S_CAP; i < (m + 1) * S_CAP; i++) land.tri(cliffTop(i), cliffTop(i + 1), c1, colourOf(near, 0));
      land.tri(cliffTop((m + 1) * S_CAP), ringPoint(m + 1, 0), c1, colourOf(near, 0));
      for (let r = 0; r < RING_D.length - 1; r++) {
        const kind = wet ? 'sea' : en ? (r < 1 ? near : r < 3 ? 'moor' : r === 3 ? 'fell' : 'rock') : tea && r < 2 ? 'tea' : cityNow && r < 4 ? 'yard' : plain && r < 2 ? 'paddy' : plain && r === 2 ? 'verge' : r === 0 || r === 4 ? 'forest' : r === 1 ? (hash(ch('mix'), m) < 0.6 ? 'forest' : 'moss') : 'rock';
        land.tri(ringPoint(m, r), ringPoint(m + 1, r), ringPoint(m + 1, r + 1), colourOf(kind, 0));
        land.tri(ringPoint(m, r), ringPoint(m + 1, r + 1), ringPoint(m, r + 1), colourOf(kind, 0));
      }
    }

    // The road: four lane strips, the lay-by, white edge lines; down the middle a yellow
    // line through the bends and the tunnels (no overtaking), white dashes on the straights.
    const lanes = [-HALF, -HALF / 2, 0, HALF / 2, HALF];
    const white = new THREE.Color(COL.white), yellow = new THREE.Color(COL.yellow);
    const roadOut = road;
    for (let i = i0; i < i1; i++) {
      const j = i + 1;
      const road = S(i).tun >= 0 && S(j).tun >= 0 ? roadIn : roadOut; // (dry under the roof)
      const dw = (dirtW(i) + dirtW(j)) / 2; // (a forest track: the asphalt crumbles away to dirt)
      for (let l = 0; l < 4; l++) {
        const tar = tone(rand() < 0.04 ? COL.patch : COL.asphalt, 0.06), mud = tone(0x86694a, 0.08);
        road.quad(pt(i, lanes[l], 0.02), pt(i, lanes[l + 1], 0.02), pt(j, lanes[l + 1], 0.02), pt(j, lanes[l], 0.02), dw > 0 ? tar.lerp(mud, Math.min(1, dw * (0.8 + 0.4 * hash(ch('crumble'), i, l)))) : tar);
      }
      if (dw > 0.5) for (const c of [-HALF * 0.75, -HALF * 0.25, HALF * 0.25, HALF * 0.75]) for (const e of [-0.75, 0.75]) { // the wheel ruts
        const o = c + e;
        road.quad(pt(i, o - 0.28, 0.024), pt(i, o + 0.28, 0.024), pt(j, o + 0.28, 0.024), pt(j, o - 0.28, 0.024), tone(0x6a5238, 0.08));
      }
      if (dw > 0.35) continue; // (no paint on dirt)
      const li = S(i).lay, lj = S(j).lay;
      if (li > 0 || lj > 0) road.quad(pt(i, VAL * HALF, 0.021), pt(i, VAL * (HALF + li), 0.021), pt(j, VAL * (HALF + lj), 0.021), pt(j, VAL * HALF, 0.021), tone(COL.asphalt, 0.05));
      for (const s of [1, -1]) road.quad(pt(i, s * (HALF - 0.32), 0.028), pt(i, s * (HALF - 0.17), 0.028), pt(j, s * (HALF - 0.17), 0.028), pt(j, s * (HALF - 0.32), 0.028), white);
      if (absK(i, 12) > 1 / 110 || S(i).tun >= 0) road.quad(pt(i, -0.08, 0.028), pt(i, 0.08, 0.028), pt(j, 0.08, 0.028), pt(j, -0.08, 0.028), eng(i) > 0.5 ? white : yellow); // (England: a solid white line, not Japan's yellow)
      else if (((i % 5) + 5) % 5 < 2) road.quad(pt(i, -0.07, 0.028), pt(i, 0.07, 0.028), pt(j, 0.07, 0.028), pt(j, -0.07, 0.028), white);
    }

    // Wear: short ink strokes scattered down the road (tyre streaks, tar seams, cracks),
    // mostly along it and in the wheel tracks: worn asphalt in the comic's line, and
    // something to rush past at speed. Each a thin diamond, tapering at both ends.
    // (hashed per sample, not rand(), so the rest of the chunk's layout doesn't move)
    const ink = ch('wear');
    const ptf = (s, off, y) => { // pt() between samples
      const i = Math.floor(s), f = s - i, a = pt(i, off, y), b = pt(i + 1, off, y);
      return [a[0] + (b[0] - a[0]) * f, y, a[2] + (b[2] - a[2]) * f];
    };
    for (let i = i0; i < i1; i++) {
      const road = S(i).tun >= 0 && S(i + 1).tun >= 0 ? roadIn : roadOut;
      for (let k = 0; k < 3; k++) {
        if (hash(ink, i, k * 7) > 0.36) continue; // ~1 stroke a sample (2 m)
        const r = (q) => hash(ink, i, k * 7 + q);
        // in a wheel track (each lane's two, ±0.8 m about its middle) or anywhere across
        const track = (r(1) < 0.5 ? -1 : 1) * HALF / 2 + (r(2) < 0.5 ? -0.8 : 0.8);
        const off = r(3) < 0.65 ? track + (r(4) - 0.5) * 0.5 : (r(4) * 2 - 1) * (HALF - 0.45);
        const cross = r(5) < 0.12; // now and then a crack across the grain
        const len = cross ? 0.25 + r(6) * 0.45 : 0.5 + r(6) * 1.7; // m
        const drift = cross ? (r(7) < 0.5 ? -1 : 1) * (0.3 + r(8) * 0.5) : (r(7) - 0.5) * 0.18; // m sideways over its length
        const w = 0.05 + r(9) * 0.06;
        const s0 = i + r(10), s1 = s0 + len / DS, sm = (s0 + s1) / 2;
        const lo = Math.min(off, off + drift), hi = Math.max(off, off + drift);
        if (lo < -(HALF - 0.36) || hi > HALF - 0.36) continue; // (clear of the edge lines)
        const c = new THREE.Color(0x16130f).multiplyScalar(0.95 + r(11) * 0.1);
        road.quad(ptf(s0, off, 0.024), ptf(sm, off + drift / 2 + w / 2, 0.024), ptf(s1, off + drift, 0.024), ptf(sm, off + drift / 2 - w / 2, 0.024), c);
      }
    }

    // Tunnels that begin in this chunk, whole.
    for (const tun of path.tunnels) {
      if (tun.a < i0 || tun.a >= i1) continue;
      const len = tun.b - tun.a + 1;
      const inner = [[-TUNNEL_W, 0], [-TUNNEL_W, 4.1], [-TUNNEL_W * 0.82, 5.6], [-TUNNEL_W * 0.45, 6.5], [0, 6.8], [TUNNEL_W * 0.45, 6.5], [TUNNEL_W * 0.82, 5.6], [TUNNEL_W, 4.1], [TUNNEL_W, 0]];
      // The hillside over the bore, from the cliff (−, the mountain side) across to the
      // valley slope (+).
      // Each side, bottom to top: tucked into a cliff (or the wooded bank), or standing out
      // over the valley slope; inside, it follows the land as it changes.
      const sideShell = (i, side) => {
        const w = cliffness(i, side), n = noise(`shell${side}`, i);
        const cl = [[TUNNEL_W + 2.5, 0], [TUNNEL_W + 3, 6 + n], [TUNNEL_W + 3.2, 8.5 + n]];
        const va = [[TUNNEL_W + 11, -6], [TUNNEL_W + 7, -1.5], [TUNNEL_W + 3.5, 5.5 + n]];
        return cl.map((c, k) => [side * VAL * (va[k][0] + (c[0] - va[k][0]) * w), va[k][1] + (c[1] - va[k][1]) * w]);
      };
      const outerAt = (i) => {
        const n = (k) => noise(`shell${k}`, i);
        return [
          ...sideShell(i, MTN),
          [-(TUNNEL_W * 0.6), 10 + n(2) * 1.5], [0, 11 + n(3) * 2], [TUNNEL_W * 0.6, 10 + n(4) * 1.5],
          ...sideShell(i, VAL).reverse(),
        ];
      };
      const W = (i, o, y) => pt(i, o * VAL, y);
      // A point `d` m out along the road from sample i (dir: ±1, the way out at a portal).
      const Wd = (i, o, y, d, dir) => { const [tx, tz] = tangent(i), p = W(i, o, y); return [p[0] + tx * dir * d, y, p[2] + tz * dir * d]; };
      const TW = TUNNEL_W;
      // The lining from the panel top up over the vault and down to the other side's,
      // pushed out `d` m (each 10 m pour of the lining sits a little in or out of the last,
      // so its joints show as fine steps: inked rings down the tunnel).
      const vault = [[-TW, 2.9], ...inner.slice(1, -1), [TW, 2.9]];
      const outward = (p, d) => {
        if (p[1] <= 4.1 + 1e-6) return [p[0] + Math.sign(p[0]) * d, p[1]];
        const l = Math.hypot(p[0], p[1] - 3);
        return [p[0] + (p[0] / l) * d, p[1] + ((p[1] - 3) / l) * d];
      };
      const POUR = 0.035, ringD = (s) => (Math.floor(s / 5) % 2) * POUR;
      // Each wall, floor up: the kerb of the inspection walk (with the gutter at its foot),
      // a panelled dado, light so the walls read (grimy where the spray hits), then bare lining.
      const dado = (g) => [[g * (TW - 0.35), 0.015], [g * (TW - 0.35), 0.17], [g * (TW - 0.04), 0.17], [g * (TW - 0.04), 0.55], [g * (TW - 0.04), 2.9]];
      const DADO_COL = [0xbdb9ae, 0xa29e94, 0x878174, 0xd2cbb5];
      const joint = (i, dFrom, dTo, fwd) => { // the step at a pour joint, facing the side it is seen from
        if (dFrom === dTo) return;
        const [tx, tz] = tangent(i), ref = [S(i).x + tx * fwd, 3.2, S(i).z + tz * fwd];
        for (let k = 0; k < vault.length - 1; k++) bore.quad(W(i, ...outward(vault[k], dFrom)), W(i, ...outward(vault[k + 1], dFrom)), W(i, ...outward(vault[k + 1], dTo)), W(i, ...outward(vault[k], dTo)), tone(0x4a4843, 0.04), ref, 1);
      };
      const lamp = (i, g, d = 0) => { // a luminaire on the wall's haunch: its dark housing and lens
        const [tx, tz] = tangent(i), [x, , z] = W(i, g * (TW - 0.06), 0), yaw = Math.atan2(tx, tz);
        props.add(new THREE.BoxGeometry(0.2, 0.44, 1.6), 0x3b3d40, x, 3.68, z, yaw);
        const [lx, , lz] = W(i, g * (TW - 0.165), 0);
        const a = [lx - tx * 0.68, 3.52, lz - tz * 0.68], b = [lx + tx * 0.68, 3.52, lz + tz * 0.68];
        lamps.quad(a, b, [b[0], 3.84, b[2]], [a[0], 3.84, a[2]], new THREE.Color(d ? 0xffe2a8 : 0xffd890), [S(i).x, 3.6, S(i).z], 1);
      };
      const plateAt = (list, i, g, y, w, h, inset) => list.push(plateGeometry(W(i, g * (TW - inset), y), tangent(i), W(i, 0, y), w, h));
      for (let s = 0; s < len; s++) {
        const i = tun.a + s, j = i + 1;
        const mid = [S(i).x, 3.2, S(i).z];
        const d = ringD(s), dark = d ? 0.93 : 1;
        for (const g of [-1, 1]) {
          const dd = dado(g);
          for (let k = 0; k < dd.length - 1; k++) bore.quad(W(i, ...dd[k]), W(i, ...dd[k + 1]), W(j, ...dd[k + 1]), W(j, ...dd[k]), tone(DADO_COL[k], 0.04), mid, 1);
          const top = outward([g * TW, 2.9], d);
          bore.quad(W(i, ...dd[4]), W(i, ...top), W(j, ...top), W(j, ...dd[4]), tone(0x6a6760, 0.04), mid, 1);
          // the gutter's covers along the kerb's foot
          bore.quad(W(i, g * (TW - 0.62), 0.03), W(i, g * (TW - 0.36), 0.03), W(j, g * (TW - 0.36), 0.03), W(j, g * (TW - 0.62), 0.03), tone(0x4d4b46, 0.05));
        }
        for (let k = 0; k < vault.length - 1; k++) {
          // Grimy concrete: dark in there, lit by its lamps.
          const col = (k === 0 || k === vault.length - 2 ? tone(0x77746c, 0.04) : tone(0x5a5752, 0.05)).multiplyScalar(dark);
          const a = outward(vault[k], d), b = outward(vault[k + 1], d);
          bore.quad(W(i, ...a), W(i, ...b), W(j, ...b), W(j, ...a), col, mid, 1);
        }
        if (s % 5 === 0 && s > 0) joint(i, ringD(s - 1), d, d > ringD(s - 1) ? 1 : -1);
        if (s === len - 1) joint(j, d, 0, -1); // (the last pour back to the portal's)
        const oa = outerAt(i), ob = outerAt(j);
        for (let k = 0; k < oa.length - 1; k++) {
          land.quad(W(i, ...oa[k]), W(i, ...oa[k + 1]), W(j, ...ob[k + 1]), W(j, ...ob[k]), colourOf(oa[k + 1][1] > 8 ? 'forest' : 'rock', 0), mid, -1);
        }
        // Delineators: little reflectors on the kerb every 10 m, a string of dots into the dark.
        if (s % 5 === 0) for (const g of [-1, 1]) {
          const [tx, tz] = tangent(i), [x, , z] = W(i, g * (TW - 0.356), 0);
          lamps.quad([x - tx * 0.07, 0.07, z - tz * 0.07], [x + tx * 0.07, 0.07, z + tz * 0.07], [x + tx * 0.07, 0.13, z + tz * 0.07], [x - tx * 0.07, 0.13, z - tz * 0.07], new THREE.Color(0xfff0d0), mid, 1);
        }
        // Sodium lamps along both walls, each throwing a cone of light down onto the road
        // and a pool of light on the road and the wall round it; near the portals more of
        // them (the entrance lighting, for eyes coming in out of the day).
        if (s % 5 === 2) {
          const [tx, tz] = tangent(i);
          for (const o of [-TUNNEL_W + 0.06, TUNNEL_W - 0.06]) {
            const sg = Math.sign(o);
            lamp(i, sg);
            const k = 0.75 + rand() * 0.35;
            glow.push(beamGeometry(W(i, sg * (TUNNEL_W - 2.4), 0.03), W(i, sg * (TUNNEL_W - 0.3), 3.5), 1.9, 0.14, k));
            const across = W(i, sg * 1, 0), c0 = W(i, 0, 0);
            const n = [across[0] - c0[0], 0, across[2] - c0[2]];
            pools.push(poolGeometry(W(i, sg * (TUNNEL_W - 2), 0.035), [tx * 3, 0, tz * 3], [n[0] * 2.4, 0, n[2] * 2.4], 0.28 * k));
            pools.push(poolGeometry(W(i, sg * (TUNNEL_W - 0.04), 2.9), [tx * 2.6, 0, tz * 2.6], [0, 1.9, 0], 0.22 * k));
          }
        } else if (s % 5 === 0 && (s < 16 || s >= len - 16) && s > 0 && s < len - 1) for (const g of [-1, 1]) lamp(i, g, 1);
        // Every 50 m a fire extinguisher cabinet (its red lamp over it), sides in turn; every
        // 100 m an emergency phone on the mountain side, its sign lit.
        if (s % 25 === 9 && s < len - 3 && eng(i) <= 0.5) { // (Japan's tunnel fittings: not in England's)
          const g = (s - 9) % 50 ? 1 : -1, [tx, tz] = tangent(i), [x, , z] = W(i, g * (TW - 0.08), 0);
          props.add(new THREE.BoxGeometry(0.08, 0.95, 0.75), 0xe4dfd0, x, 1.2, z, Math.atan2(tx, tz));
          plateAt(fireSigns, i, g, 1.48, 0.62, 0.26, 0.125);
          const [rx, , rz] = W(i, g * (TW - 0.06), 0);
          lamps.quad([rx - tx * 0.1, 1.82, rz - tz * 0.1], [rx + tx * 0.1, 1.82, rz + tz * 0.1], [rx + tx * 0.1, 2.02, rz + tz * 0.1], [rx - tx * 0.1, 2.02, rz - tz * 0.1], new THREE.Color(0xff3a24), mid, 1);
        }
        if (s % 50 === 24 && s < len - 3 && eng(i) <= 0.5) {
          const [tx, tz] = tangent(i), [x, , z] = W(i, -(TW - 0.09), 0);
          props.add(new THREE.BoxGeometry(0.1, 1.1, 0.8), 0xe9e6dc, x, 1.25, z, Math.atan2(tx, tz));
          plateAt(sosSigns, i, -1, 1.6, 0.68, 0.24, 0.145);
        }
      }
      // Jet fans hung in pairs from the crown: one pair mid-way in a shorter tunnel, every
      // 100 m in a long one (none within 40 m of a portal).
      const fanAt = len < 40 || eng(tun.a) > 0.5 ? [] : len < 90 ? [Math.round(len / 2)] : Array.from({ length: Math.floor((len - 40) / 50) + 1 }, (_, n) => 20 + n * 50).filter((s) => s <= len - 20);
      for (const s of fanAt) {
        const i = tun.a + s, [tx, tz] = tangent(i), yaw = Math.atan2(tx, tz);
        for (const g of [-1.25, 1.25]) {
          const [x, , z] = W(i, g, 0);
          props.anchor = [x, z];
          props.add(new THREE.CylinderGeometry(0.55, 0.55, 3, 10), 0xc9cdd0, x, 5.75, z, yaw, null, Math.PI / 2);
          props.add(new THREE.CylinderGeometry(0.47, 0.47, 3.08, 10), 0x2b2d30, x, 5.75, z, yaw, null, Math.PI / 2); // (the dark intakes)
          for (const e of [-1.42, 1.42]) props.add(new THREE.CylinderGeometry(0.62, 0.62, 0.2, 10), 0x8d9296, x + tx * e, 5.75, z + tz * e, yaw, null, Math.PI / 2);
          for (const e of [-0.9, 0.9]) props.add(new THREE.BoxGeometry(0.1, 0.8, 0.1), 0x6b6e72, x + tx * e, 6.6, z + tz * e, yaw);
          props.anchor = null;
        }
      }
      // Portals: a concrete headwall standing out from the hillside, a ring round the bore
      // standing out of that, the name plaque over it.
      const RING_W = 0.8, HW_D = 0.5, RING_D = 0.85;
      // (England's portals in gritstone: dressed voussoirs round the bore, a coursed headwall)
      const grit = eng(tun.a) > 0.5, pc = (jp, en) => (grit ? en : jp);
      const ring = inner.map((p) => outward(p, RING_W));
      for (const [s, dir] of [[0, -1], [len, 1]]) {
        const i = tun.a + s;
        const oa = outerAt(i);
        const [tx, tz] = tangent(i);
        const P = (p, d) => Wd(i, p[0], p[1], d, dir);
        const out = [S(i).x + tx * dir * 5, 3, S(i).z + tz * dir * 5];
        const axis = (d) => Wd(i, 0, 3, d, dir);
        const shellFor = (k) => oa[Math.min(oa.length - 1, Math.round((k / (inner.length - 1)) * (oa.length - 1)))];
        for (let k = 0; k < inner.length - 1; k++) {
          const a = inner[k], b = inner[k + 1], ra = ring[k], rb = ring[k + 1], sa = shellFor(k), sb = shellFor(k + 1);
          land.quad(P(a, 0), P(b, 0), P(sb, 0), P(sa, 0), tone(pc(0xcfccc3, 0x6f6857), 0.04), out, 1);                      // (behind it all)
          land.quad(P(a, 0), P(b, 0), P(b, RING_D), P(a, RING_D), tone(pc(0xb8b4a9, 0x8a8272), 0.04), axis(RING_D / 2), 1);  // the ring: inside,
          land.quad(P(a, RING_D), P(b, RING_D), P(rb, RING_D), P(ra, RING_D), tone(pc(0xdedad0, k % 2 ? 0x958c77 : 0xa79e88), 0.03), out, 1);   // its face,
          land.quad(P(ra, HW_D), P(rb, HW_D), P(rb, RING_D), P(ra, RING_D), tone(pc(0xa6a297, 0x7a7260), 0.04), axis(RING_D / 2), -1); // its rim
          land.quad(P(ra, HW_D), P(rb, HW_D), P(sb, HW_D), P(sa, HW_D), tone(pc(0xc4c0b5, 0x857c69), 0.04), out, 1);       // the headwall's face
          land.quad(P(sa, 0), P(sb, 0), P(sb, HW_D), P(sa, HW_D), tone(pc(0x9d998f, 0x6f6857), 0.04), axis(HW_D / 2), -1);   // and its edge
        }
        for (const k of [0, inner.length - 1]) { // the headwall's foot, each side
          const r = ring[k], sh = shellFor(k);
          land.quad(P(r, 0), P(sh, 0), P(sh, HW_D), P(r, HW_D), tone(pc(0x8f8b82, 0x655e50), 0.04), P([r[0], 6], HW_D / 2), -1);
        }
        // the kerb's and the dado's ends
        for (const g of [-1, 1]) {
          land.quad(P([g * (TW - 0.35), 0.015], 0), P([g * TW, 0.015], 0), P([g * TW, 0.17], 0), P([g * (TW - 0.35), 0.17], 0), tone(0xa29e94, 0.04), out, 1);
          land.quad(P([g * (TW - 0.04), 0.17], 0), P([g * TW, 0.17], 0), P([g * TW, 2.9], 0), P([g * (TW - 0.04), 2.9], 0), tone(0xa29e94, 0.04), out, 1);
        }
        const [hx, , hz] = W(i, 0, 0);
        const yaw = Math.atan2(tx, tz);
        const tex = canvasSign((gg) => plaque(gg, tun.name), 256, 64);
        const face = toon({ map: tex });
        own.push(tex, face);
        const m = new THREE.Mesh(new THREE.BoxGeometry(3.4, 0.85, 0.08), [plaqueBlue, plaqueBlue, plaqueBlue, plaqueBlue, face, face]);
        m.position.set(hx + tx * dir * (HW_D + 0.045), 8.15, hz + tz * dir * (HW_D + 0.045));
        m.rotation.y = yaw;
        g.add(m);
      }
    }

    // ---- water: river bridges and waterfalls ----
    const water = new Water(), falls = new Water();
    const lerp3 = (A, B, t) => [A[0] + (B[0] - A[0]) * t, A[1] + (B[1] - A[1]) * t, A[2] + (B[2] - A[2]) * t];
    // A point `off` from the centre line on `side`, `dy` over the land, at fractional sample fi.
    const lpOff = (fi, side, off, dy) => { const a = Math.floor(fi); return lerp3(landPt(a, side, off, heightAt(a, side, off) + dy), landPt(a + 1, side, off, heightAt(a + 1, side, off) + dy), fi - a); };
    // Section point k of each sample (its own offset and height), moved by dOff / dy.
    const lpK = (fi, side, k, dOff, dy) => { const a = Math.floor(fi), sa = section(a, side)[k], sb = section(a + 1, side)[k]; return lerp3(landPt(a, side, sa[0] + dOff, sa[1] + dy), landPt(a + 1, side, sb[0] + dOff, sb[1] + dy), fi - a); };
    const dist3 = (A, B) => Math.hypot(A[0] - B[0], A[1] - B[1], A[2] - B[2]);
    // A strip of water along a list of points (centre line of the flow, each with its
    // half-width in samples), sample-centred at fi; v runs downstream in metres / 4.
    // `ridge` = [height, width, colour]: a rocky lip raised along both banks.
    function stream(into, fi, pts, ridge) {
      let v = 0;
      const rr = random(Math.floor(fi * 13) + 5);
      for (let n = 0; n < pts.length - 1; n++) {
        const [p0, w0] = pts[n], [p1, w1] = pts[n + 1];
        const a0 = p0(fi - w0), b0 = p0(fi + w0), a1 = p1(fi - w1), b1 = p1(fi + w1);
        const dv = dist3(lerp3(a0, b0, 0.5), lerp3(a1, b1, 0.5)) / 4;
        into.quad(a0, b0, b1, a1, [0, v], [1, v], [1, v + dv], [0, v + dv]);
        if (ridge) {
          const [h, w, col] = ridge, out = (P, Q, k) => lerp3(P, Q, -k / Math.max(dist3(P, Q), 0.1)); // past P, away from Q
          const k0 = w * 0.35;
          // a chain of uneven rocks along each bank, overlapping into one lumpy ridge
          for (const [P, Q] of [[out(a0, b0, k0), out(a1, b1, k0)], [out(b0, a0, k0), out(b1, a1, k0)]]) {
            const n = Math.max(1, Math.ceil(dist3(P, Q) / (w * 0.7)));
            for (let m = 0; m < n; m++) {
              const R = lerp3(P, Q, (m + rr()) / n), r = w * (0.45 + rr() * 0.3);
              props.add(GEO.rock || new THREE.IcosahedronGeometry(1, 0), tone(col, 0.18), R[0], R[1] + h * 0.15, R[2], rr() * 6,
                new THREE.Vector3(r, h * (0.8 + rr() * 0.5), r * (1 + rr() * 0.6)), rr() - 0.5);
            }
          }
        }
        v += dv;
      }
    }

    // A river bridge: a low concrete girder bridge on piers over a wide river, with a
    // light steel railing; the river runs under it from the mountain out to the sea.
    function riverBridge(br) {
      // (England's: a gritstone arch bridge, a solid parapet, arches springing off cutwater piers)
      const stone = eng(br.a) > 0.5;
      const len = br.b - br.a + 1, concrete = stone ? 0x8a8272 : 0xcfccc3, RAIL = 0xe2e4e6, W = (i, o, y) => pt(i, o, y);
      for (let s = 0; s < len; s++) {
        const i = br.a + s, j = i + 1, mid = [S(i).x, -0.5, S(i).z], ct = tone(concrete, 0.04);
        for (const sd of [1, -1]) {
          land.quad(W(i, sd * HALF, 0.02), W(j, sd * HALF, 0.02), W(j, sd * HALF, 0.2), W(i, sd * HALF, 0.2), ct, mid, 1);
          land.quad(W(i, sd * HALF, 0.2), W(j, sd * HALF, 0.2), W(j, sd * (HALF + 1.4), 0.2), W(i, sd * (HALF + 1.4), 0.2), ct);
          // the deck's edge beam, a darker band down to the girders
          land.quad(W(i, sd * (HALF + 1.4), 0.2), W(j, sd * (HALF + 1.4), 0.2), W(j, sd * (HALF + 1.4), -1.2), W(i, sd * (HALF + 1.4), -1.2), tone(stone ? 0x7a7260 : 0xa9a59c, 0.04), mid, -1);
          const a = W(i, sd * BRIDGE_RAIL, 0), b = W(j, sd * BRIDGE_RAIL, 0);
          if (stone) { // the parapet: a stone wall and its coping
            props.beam([a[0], 0.2, a[2]], [b[0], 0.2, b[2]], 0.85, 0.45, tone(0x857c69, 0.05).getHex());
            props.beam([a[0], 1.05, a[2]], [b[0], 1.05, b[2]], 0.15, 0.55, 0x9a917d);
            continue;
          }
          // railing: top and middle rails on a post every sample
          props.beam([a[0], 1.0, a[2]], [b[0], 1.0, b[2]], 0.09, 0.09, RAIL);
          props.beam([a[0], 0.55, a[2]], [b[0], 0.55, b[2]], 0.06, 0.06, RAIL);
          props.beam([a[0], 0.2, a[2]], [a[0], 1.0, a[2]], 0.08, 0.08, RAIL);
        }
        if (!stone) land.quad(W(i, -(HALF + 1.4), -1.2), W(j, -(HALF + 1.4), -1.2), W(j, HALF + 1.4, -1.2), W(i, HALF + 1.4, -1.2), tone(concrete, 0.04), [S(i).x, -10, S(i).z], 1);
      }
      if (stone) {
        // Piers every 6 samples with a cutwater at each end, segmental arches between them
        // (springing a little over the water, the crown under the deck): the barrel, its
        // voussoir ring and the spandrel walls up to the deck on each face.
        const Wf = (fi, o, y) => { const a = Math.floor(fi), A = W(a, o, y), B = W(a + 1, o, y), t = fi - a; return [A[0] + (B[0] - A[0]) * t, y, A[2] + (B[2] - A[2]) * t]; };
        const piers = []; for (let s = 5; s < len - 3; s += 6) piers.push(s);
        const SPRING = RIVER_Y + 0.6, CROWN = -1.2, RISE = CROWN - SPRING, OE = HALF + 1.4;
        for (const s of piers) {
          const i = br.a + s, [tx, tz] = tangent(i), yaw = Math.atan2(tx, tz), c0 = W(i, 0, 0), foot = RIVER_BED - 1;
          props.add(new THREE.BoxGeometry(OE * 2 + 0.2, CROWN - foot, DS), concrete, c0[0], (foot + CROWN) / 2, c0[2], yaw);
          for (const sd of [1, -1]) { const e = W(i, sd * (OE + 0.1), 0); props.add(new THREE.BoxGeometry(1.4, RIVER_Y + 1.3 - foot, 1.4), 0x7a7260, e[0], (foot + RIVER_Y + 1.3) / 2, e[2], yaw + Math.PI / 4); }
          const up = W(i, -(OE + 0.9), 0);
          props.add(new THREE.IcosahedronGeometry(0.55, 0), 0xf2f7f9, up[0], RIVER_Y + 0.1, up[2], 0, new THREE.Vector3(1.6, 0.5, 1));
        }
        const ends = [0, ...piers, len];
        for (let q = 0; q < ends.length - 1; q++) {
          const ua = br.a + ends[q] + (q === 0 ? 0 : 0.5), ub = br.a + ends[q + 1] - (q === ends.length - 2 ? 0 : 0.5);
          const c = (ub - ua) * DS, R = (c * c / 4 + RISE * RISE) / (2 * RISE), N = 10;
          const pts = Array.from({ length: N + 1 }, (_, k) => { const t = k / N, x = (t - 0.5) * c; return [ua + (ub - ua) * t, SPRING + Math.sqrt(Math.max(0, R * R - x * x)) - (R - RISE)]; });
          const mid = Wf((ua + ub) / 2, 0, SPRING - 3);
          for (let k = 0; k < N; k++) {
            const [f0, y0] = pts[k], [f1, y1] = pts[k + 1];
            land.quad(Wf(f0, -OE, y0), Wf(f1, -OE, y1), Wf(f1, OE, y1), Wf(f0, OE, y0), tone(0x6f6857, 0.05), mid, 1); // the barrel
            for (const sd of [1, -1]) {
              const ctr = Wf(f0, 0, (y0 + y1) / 2);
              land.quad(Wf(f0, sd * OE, y0), Wf(f1, sd * OE, y1), Wf(f1, sd * OE, CROWN), Wf(f0, sd * OE, CROWN), tone(concrete, 0.04), ctr, -1); // the spandrel
              land.quad(Wf(f0, sd * (OE + 0.03), y0), Wf(f1, sd * (OE + 0.03), y1), Wf(f1, sd * (OE + 0.03), Math.min(CROWN, y1 + 0.55)), Wf(f0, sd * (OE + 0.03), Math.min(CROWN, y0 + 0.55)), tone(k % 2 ? 0x958c77 : 0xa79e88, 0.03), ctr, -1); // its voussoirs
            }
          }
        }
      }
      // piers: a pair of round columns on a footing, a cap beam across under the deck
      if (!stone) for (let s = 5; s < len - 3; s += 6) {
        const i = br.a + s, [tx, tz] = tangent(i), yaw = Math.atan2(tx, tz), c0 = W(i, 0, 0);
        const foot = RIVER_BED - 1, top = -1.2, h = top - foot;
        for (const sd of [1, -1]) { const c = W(i, sd * (HALF - 0.8), 0); props.add(new THREE.CylinderGeometry(0.7, 0.8, h, 10), concrete, c[0], foot + h / 2, c[2]); }
        props.add(new THREE.BoxGeometry((HALF + 1.0) * 2, 0.9, 1.5), concrete, c0[0], top - 0.45, c0[2], yaw);
        props.add(new THREE.BoxGeometry((HALF + 0.4) * 2, 1.2, 3.4), 0xb9b5ab, c0[0], RIVER_Y - 0.5, c0[2], yaw); // the footing, awash
        // white water breaking on the footing's upstream end
        const up = W(i, -(HALF + 0.9), 0);
        props.add(new THREE.IcosahedronGeometry(0.55, 0), 0xf2f7f9, up[0], RIVER_Y + 0.1, up[2], 0, new THREE.Vector3(1.6, 0.5, 1));
      }
      for (const s of [0, len]) {
        const i = br.a + s, [tx, tz] = tangent(i), c0 = W(i, 0, 0), dir = s === 0 ? -1 : 1;
        props.add(new THREE.BoxGeometry((HALF + 1.6) * 2, 5, 2.4), concrete, c0[0] + tx * dir * 0.7, -3.4, c0[2] + tz * dir * 0.7, Math.atan2(tx, tz));
        // wing walls: the bank held up along each side, from the deck's edge down into the river
        const f0 = s === 0 ? br.a : br.b + 1 - (BANK + 1.5), f1 = f0 + BANK + 1.5;
        for (const sd of [1, -1]) {
          const A = ptF(f0, sd * (HALF + 1.55), 0), B = ptF(f1, sd * (HALF + 1.55), 0);
          props.beam([A[0], RIVER_BED - 1, A[2]], [B[0], RIVER_BED - 1, B[2]], 0.2 - (RIVER_BED - 1), 0.35, tone(concrete, 0.04));
        }
      }
      // The water: level across the river bed (the banks rise out of it), then down the
      // slope to the sea where the land falls away below the bed.
      const yW = (y) => (y < RIVER_BED - 0.8 ? y + 0.25 : RIVER_Y);
      for (let q = br.a; q <= br.b; q++) {
        const deep = Math.min(ravine(q), ravine(q + 1));
        if (deep < 0.05) continue;
        for (const side of [MTN, VAL]) {
          const a = section(q, side), b = section(q + 1, side);
          for (let k = 0; k < a.length - 1; k++) {
            const ys = [a[k][1], a[k + 1][1], b[k + 1][1], b[k][1]];
            if (Math.min(...ys) > RIVER_Y + 0.3) continue;
            if (Math.max(...ys) < RIVER_BED - 0.8 && deep < 0.9) continue; // down the slope: only the middle of the river
            const P = [landPt(q, side, a[k][0], yW(ys[0])), landPt(q, side, a[k + 1][0], yW(ys[1])), landPt(q + 1, side, b[k + 1][0], yW(ys[2])), landPt(q + 1, side, b[k][0], yW(ys[3]))];
            const v = (o) => (side * o) / 4, u0 = (q * DS) / 4, u1 = ((q + 1) * DS) / 4;
            water.quad(P[0], P[1], P[2], P[3], [u0, v(a[k][0])], [u0, v(a[k + 1][0])], [u1, v(b[k + 1][0])], [u1, v(b[k][0])]);
          }
        }
        // under the deck, joining the two sides
        const am = section(q, MTN)[0], av = section(q, VAL)[0], bm = section(q + 1, MTN)[0], bv = section(q + 1, VAL)[0];
        water.quad(landPt(q, MTN, am[0], RIVER_Y), landPt(q, VAL, av[0], RIVER_Y), landPt(q + 1, VAL, bv[0], RIVER_Y), landPt(q + 1, MTN, bm[0], RIVER_Y),
          [(q * DS) / 4, -am[0] / 4], [(q * DS) / 4, av[0] / 4], [((q + 1) * DS) / 4, bv[0] / 4], [((q + 1) * DS) / 4, -bm[0] / 4]);
      }
    }

    // A waterfall down the cliff on the mountain side; the stream runs under the road and
    // out of a culvert down the slope on the sea side to the water.
    function waterfall(i) {
      const c = i + 0.5, top = section(i, MTN).length - 1, BASE_K = 4;
      // down the cliff face, a little proud of the rock, widening as it falls
      const fall = [];
      for (let k = top; k >= BASE_K; k--) {
        const t = (top - k) / (top - BASE_K);
        fall.push([(fi) => lpK(fi, MTN, k, -0.35 - 0.25 * t, 0.05), 0.45 + 0.75 * t]);
      }
      stream(falls, c, fall, [0.75, 0.9, 0x7b6250]);
      // the splash, at the foot of the fall
      {
        const B = lpK(c, MTN, BASE_K, -0.9, 0.0), [ux, uz] = tangent(i);
        const ox = -Math.cos(S(i).h) * MTN, oz = Math.sin(S(i).h) * MTN; // toward the road
        const mesh = new THREE.InstancedMesh(splashGeo, splashMat, SPLASH_N);
        mesh.position.set(B[0], B[1], B[2]);
        mesh.frustumCulled = false;
        mesh.userData.inked = true;
        const rs = random(i * 17 + 1), seeds = [];
        for (let n = 0; n < SPLASH_N; n++) {
          const a = (rs() - 0.5) * 2.6; // fan out round the road side
          const sp = 1.0 + rs() * 2.4, along = (rs() - 0.5) * 3.4;
          seeds.push({ ph: rs(), rate: 0.9 + rs() * 0.8, vx: (ox * Math.cos(a) + ux * Math.sin(a)) * sp, vz: (oz * Math.cos(a) + uz * Math.sin(a)) * sp,
            vy: 2.8 + rs() * 4.0, x0: ux * along, z0: uz * along, r: 0.14 + rs() * 0.24 });
        }
        splashes.push({ mesh, seeds });
        g.add(mesh);
        // a ring of white spikes, the splash's crown, standing in the pool
        for (let n = 0; n < 9; n++) {
          const a = (n / 9) * Math.PI * 2, rr2 = 0.9 + rs() * 0.5, ht = 0.6 + rs() * 0.9;
          const x = B[0] + (ux * Math.cos(a) + ox * Math.sin(a)) * rr2 * 1.4, z = B[2] + (uz * Math.cos(a) + oz * Math.sin(a)) * rr2;
          props.add(new THREE.ConeGeometry(0.22, ht, 4), 0xf4f8fa, x, B[1] + ht / 2 - 0.1, z, rs() * 6, null, (rs() - 0.5) * 0.6);
        }
      }
      // the pool it lands in, filling the gutter at the cliff's foot, into a drain grate
      const gy = -0.12;
      stream(water, c, [[(fi) => lpOff(fi, MTN, HALF + 1.15, 0.1), 1.6], [(fi) => { const a = Math.floor(fi); return lerp3(landPt(a, MTN, HALF + 0.1, gy), landPt(a + 1, MTN, HALF + 0.1, gy), fi - a); }, 1.6]]);
      const g0 = landPt(i - 1, MTN, HALF + 0.5, -0.32), g1 = landPt(i + 2, MTN, HALF + 0.5, -0.32);
      props.beam(g0, g1, 0.14, 0.62, 0x1b1f22);
      // white water where it lands
      const rf = random(i * 7 + 3);
      for (let n = 0; n < 5; n++) {
        const p = landPt(i - 1 + Math.floor(rf() * 3), MTN, HALF + 0.8 + rf() * 0.6, 0);
        const r = 0.35 + rf() * 0.45;
        props.add(new THREE.IcosahedronGeometry(r, 0), 0xf2f7f9, p[0], 0.05 + r * 0.3, p[2], rf() * 6, new THREE.Vector3(1, 0.7, 1));
      }
      // the road crosses it: a concrete parapet in place of the guardrail on the sea side
      const pa = pt(i - 3, HALF + 0.95, 0), pb = pt(i + 4, HALF + 0.95, 0);
      props.beam(pa, pb, 0.8, 0.36, 0xd6d2c8);
      props.beam([pa[0], 0.8, pa[2]], [pb[0], 0.8, pb[2]], 0.08, 0.44, 0xb8b3a8);
      // the culvert's mouth in a headwall down the bank, and the stream on down the slope
      const oh = HALF + 3.2, yh = heightAt(i, VAL, oh), [tx, tz] = tangent(i), yaw = Math.atan2(tx, tz);
      const hw = landPt(i, VAL, oh, yh);
      const hwc = lerp3(hw, landPt(i + 1, VAL, oh, yh), 0.5);
      props.add(new THREE.BoxGeometry(0.5, 2.4, 4.6), 0xcfccc3, hwc[0], yh + 0.2, hwc[2], yaw);
      const mo = landPt(i, VAL, oh + 0.2, yh);
      const moc = lerp3(mo, landPt(i + 1, VAL, oh + 0.2, yh), 0.5);
      props.add(new THREE.BoxGeometry(0.2, 1.0, 1.7), 0x101417, moc[0], yh - 0.05, moc[2], yaw);
      const down = [[(fi) => lpOff(fi, VAL, oh + 0.35, 0.18), 0.45]];
      const sec = section(i, VAL);
      for (let k = 0; k < sec.length; k++) {
        if (sec[k][0] <= oh + 0.8) continue;
        if (sec[k][1] < SEA + 0.4) break;
        const t = Math.min(1, (sec[k][0] - oh) / 60);
        down.push([(fi) => lpK(fi, VAL, k, 0, 0.16), 0.45 + 0.9 * t]);
      }
      stream(water, c, down, [0.35, 0.6, 0x6f6a5c]);
      for (let n = 0; n < 3; n++) {
        const p = landPt(i + Math.floor(rf() * 2), VAL, oh + 0.6 + rf() * 0.8, 0);
        props.add(new THREE.IcosahedronGeometry(0.3 + rf() * 0.25, 0), 0xf2f7f9, p[0], yh - 0.45, p[2], rf() * 6, new THREE.Vector3(1, 0.6, 1));
      }
    }
    for (let k = Math.floor(i0 / WF_GRID) - 1; k <= Math.floor(i1 / WF_GRID) + 1; k++) {
      const w = waterfallSite(k);
      if (w && w.i >= i0 && w.i < i1) waterfall(w.i);
    }

    // Bridges that begin in this chunk, whole: a red steel through-arch over the ravine.
    // The concrete deck under the road with a kerb and a red parapet rail each side, an
    // arch rib over each kerb carrying the deck on hangers, braced across overhead,
    // concrete abutments at the ends; the river along the ravine floor below.
    for (const br of path.bridges) {
      if (br.a < i0 || br.a >= i1) continue;
      if (br.kind === 'river') { riverBridge(br); continue; }
      const len = br.b - br.a + 1;
      const RED = 0xc23a2c, concrete = 0xcfccc3, RISE = 9.5, RIB = HALF + 1.25;
      const W = (i, o, y) => pt(i, o, y);
      const archY = (s) => 1.0 + RISE * Math.sin(Math.PI * THREE.MathUtils.clamp(s / len, 0, 1));
      for (let s = 0; s < len; s++) {
        const i = br.a + s, j = i + 1;
        const mid = [S(i).x, -0.5, S(i).z];
        const ct = tone(concrete, 0.04);
        for (const sd of [1, -1]) {
          // kerb: its inner face, top, outer face down to the deck's underside
          land.quad(W(i, sd * HALF, 0.02), W(j, sd * HALF, 0.02), W(j, sd * HALF, 0.22), W(i, sd * HALF, 0.22), ct, mid, 1);
          land.quad(W(i, sd * HALF, 0.22), W(j, sd * HALF, 0.22), W(j, sd * (HALF + 1.6), 0.22), W(i, sd * (HALF + 1.6), 0.22), ct);
          land.quad(W(i, sd * (HALF + 1.6), 0.22), W(j, sd * (HALF + 1.6), 0.22), W(j, sd * (HALF + 1.6), -1.3), W(i, sd * (HALF + 1.6), -1.3), ct, mid, -1);
          // parapet: a red rail on posts
          const a = W(i, sd * BRIDGE_RAIL, 0), b = W(j, sd * BRIDGE_RAIL, 0);
          props.beam([a[0], 1.0, a[2]], [b[0], 1.0, b[2]], 0.12, 0.12, RED);
          props.beam([a[0], 0.6, a[2]], [b[0], 0.6, b[2]], 0.07, 0.07, RED);
          props.add(GEO.post, RED, a[0], 0.62, a[2]);
          // the arch rib, and a hanger down to the deck every other sample
          const ra = W(i, sd * RIB, 0), rb = W(j, sd * RIB, 0);
          props.beam([ra[0], archY(s) - 0.3, ra[2]], [rb[0], archY(s + 1) - 0.3, rb[2]], 0.6, 0.55, RED);
          if (s % 2 === 1) props.beam([ra[0], 0.22, ra[2]], [ra[0], archY(s) - 0.3, ra[2]], 0.12, 0.12, RED);
        }
        // the deck's underside
        land.quad(W(i, -(HALF + 1.6), -1.3), W(j, -(HALF + 1.6), -1.3), W(j, HALF + 1.6, -1.3), W(i, HALF + 1.6, -1.3), tone(concrete, 0.04), [S(i).x, -10, S(i).z], 1);
        // braced across overhead where the arch is high enough (well over any car)
        if (s % 3 === 0 && archY(s) > 7.5) {
          const l = W(i, -RIB, 0), r2 = W(i, RIB, 0);
          props.beam([l[0], archY(s) - 0.2, l[2]], [r2[0], archY(s) - 0.2, r2[2]], 0.35, 0.35, RED);
        }
      }
      // abutments: a concrete block under each end of the deck, down into the bank
      for (const s of [0, len]) {
        const i = br.a + s, [tx, tz] = tangent(i), c0 = W(i, 0, 0), dir = s === 0 ? -1 : 1;
        props.add(new THREE.BoxGeometry((HALF + 1.8) * 2, 7, 2.2), concrete, c0[0] + tx * dir * 0.6, -4.8, c0[2] + tz * dir * 0.6, Math.atan2(tx, tz));
        // the rib's feet
        for (const sd of [1, -1]) { const f = W(i, sd * RIB, 0); props.add(new THREE.BoxGeometry(1.2, 1.4, 1.6), concrete, f[0], 0.45, f[2], Math.atan2(tx, tz)); }
      }
      // the river down the ravine floor, from the mountain out toward the sea
      const im = Math.round((br.a + br.b) / 2);
      for (const side of [MTN, VAL]) {
        for (let q = im - 2; q < im + 2; q++) {
          const a = section(q, side), b = section(q + 1, side);
          for (let k = 0; k < a.length - 1; k++) {
            if (a[k][1] > RAVINE_FLOOR + 3 || b[k][1] > RAVINE_FLOOR + 3) continue;
            land.quad(landPt(q, side, a[k][0], a[k][1] + 0.3), landPt(q, side, a[k + 1][0], a[k + 1][1] + 0.3), landPt(q + 1, side, b[k + 1][0], b[k + 1][1] + 0.3), landPt(q + 1, side, b[k][0], b[k][1] + 0.3), tone(0x3f86a8, 0.05));
          }
        }
      }
      // and under the deck, joining the two sides
      for (let q = im - 2; q < im + 2; q++) {
        const am = section(q, MTN)[0], av = section(q, VAL)[0], bm = section(q + 1, MTN)[0], bv = section(q + 1, VAL)[0];
        land.quad(landPt(q, MTN, am[0], am[1] + 0.3), landPt(q, VAL, av[0], av[1] + 0.3), landPt(q + 1, VAL, bv[0], bv[1] + 0.3), landPt(q + 1, MTN, bm[0], bm[1] + 0.3), tone(0x3f86a8, 0.05));
      }
    }

    // Now and then a small wooded island offshore.
    if (rand() < 0.3) {
      const p = S(i0 + Math.floor(rand() * C));
      const h = 14 + rand() * 30;
      far.add(new THREE.ConeGeometry(30 + rand() * 40, h, 6), tone(0x55804a, 0.15).getHex(), p.x + 520 + rand() * 320, h / 2 - 45, p.z + (rand() - 0.5) * 100, rand() * 6);
    }

    const landMesh = new THREE.Mesh(land.geometry(), groundMat);
    landMesh.receiveShadow = landMesh.castShadow = true;
    g.add(landMesh);
    if (road.p.length) { const roadMesh = new THREE.Mesh(road.geometry(), roadMat); roadMesh.receiveShadow = true; g.add(roadMesh); }
    if (roadIn.p.length) { const m = new THREE.Mesh(roadIn.geometry(), roadDryMat); m.receiveShadow = true; g.add(m); }
    if (bore.p.length) { const m = new THREE.Mesh(bore.geometry(), groundMat); m.receiveShadow = m.castShadow = true; g.add(m); } // it keeps the sun out
    if (lamps.p.length) g.add(new THREE.Mesh(lamps.geometry(), lampMat));
    if (glow.length) {
      const m = new THREE.Mesh(mergeGeometries(glow), lampConeMat);
      m.userData.keepNormals = true;
      m.renderOrder = 5;
      g.add(m);
    }
    if (pools.length) {
      const m = new THREE.Mesh(mergeGeometries(pools), poolMat);
      m.userData.keepNormals = true;
      m.renderOrder = 4;
      g.add(m);
    }
    for (const [list, mat] of [[fireSigns, fireSignMat], [sosSigns, sosSignMat]]) if (list.length) g.add(new THREE.Mesh(mergeGeometries(list), mat));
    if (props.list.length) g.add(props.mesh(propMat));
    if (water.p.length) { const m = new THREE.Mesh(water.geometry(), riverMat); m.receiveShadow = true; g.add(m); }
    if (falls.p.length) { const m = new THREE.Mesh(falls.geometry(), fallMat); m.renderOrder = 2; g.add(m); }
    if (far.list.length) {
      const m = far.mesh(farMat);
      m.castShadow = false;
      g.add(m, mirrorInSea(m.geometry, SEA, 260, true));
      own.push(g.children.at(-1).material);
    }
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
  const houseCache = new Map();
  function houseSite(k, side) {
    const key = k * 2 + (side > 0 ? 1 : 0);
    if (houseCache.has(key)) return houseCache.get(key);
    let site = null;
    const r = random(Math.floor(hash(ch(`house${side}`), k) * 4294967296) | 0);
    const i = k * HOUSE_GRID + Math.floor(r() * 6) - 3;
    const q = noise(`hamlet${side}`, i, 90);
    const vill = regionW(i, 'village') > 0.99;
    const chance = regionW(i, 'town') > 0 || quayW(i, side) > 0 || eng(i) > 0 ? 0 : vill ? 0.86 : regionW(i, 'village') > 0 ? 0 : regionW(i, 'harbour') > 0.99 ? 0.8 : q > 0.2 ? 0.7 : q > -0.1 ? 0.1 : 0; // (a fishing village's houses up its wooded bank)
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
  const townCache = new Map(), sagCache = new Map();
  const xz = (q) => [q[0], q[2]];
  // How far the wall line between boundaries k*G and (k+1)*G bows behind the chord.
  function townSag(k, side) {
    const key = k * 2 + (side > 0 ? 1 : 0);
    if (sagCache.has(key)) return sagCache.get(key);
    const i0 = k * TOWN_GRID, i1 = i0 + TOWN_GRID;
    const A = xz(pt(i0, side * TOWN_WALL, 0)), B = xz(pt(i1, side * TOWN_WALL, 0));
    let nx = -(B[1] - A[1]), nz = B[0] - A[0];
    const l = Math.hypot(nx, nz) || 1; nx /= l; nz /= l;
    const c = S(i0 + TOWN_GRID / 2);
    if ((c.x - A[0]) * nx + (c.z - A[1]) * nz < 0) { nx = -nx; nz = -nz; } // (toward the road)
    let sag = 0;
    for (let j = i0 + 1; j < i1; j++) { const P = xz(pt(j, side * TOWN_WALL, 0)); sag = Math.max(sag, -((P[0] - A[0]) * nx + (P[1] - A[1]) * nz)); }
    if (sagCache.size > 20000) sagCache.clear();
    sagCache.set(key, sag);
    return sag;
  }
  // City expressway crossings: at some plot boundaries on a city straight an elevated
  // expressway crosses over the road on piers; the plots either side are left open.
  const overpassAt = (k) => {
    const b = k * TOWN_GRID;
    return hash(ch('ovp'), k) < 0.3 && path.cityOf(S(b).st) && !path.oldOf(S(b).st) && regionW(b - 12, 'town') > 0.99 && regionW(b + 12, 'town') > 0.99 && absK(b, 6) < 1 / 200 && !tunnelNear(b, 12);
  };
  // Now and then an end of the expressway goes on into a ramp that winds down around a
  // tower to the street, passing under its own upper turn (where the land out there is
  // flat enough). HR: its radius at the middle of the deck.
  const HR = 22, HTURNS = 1.25, helixCache = new Map();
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
          if (!(g > -1.5 && g < 2) || Math.abs(nearest(x, z, { i: b }).d) < TOWN_WALL + 4) { ok = false; break; } // (flat, and clear of the street)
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
  const cornerOff = (b, side) => TOWN_WALL + 0.06 + Math.max(townSag(b / TOWN_GRID - 1, side), townSag(b / TOWN_GRID, side));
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
  const lmCache = new Map();
  // An industrial bay's plant: one on each side every IND_GRID samples, decided from its
  // own number (kind, size, how far back), facing the road. Pure and cached, as the
  // landmarks: drawn by the chunk its sample falls in, listed in footprints() for the audit.
  const IND_GRID = 25, indCache = new Map();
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
    const sk = side > 0 ? 1 : 0, w = 17, R = Math.hypot(w, w) / 2;
    for (let n = 0; n < 4 && !lm; n++) {
      const j = K * 300 + 2 * Math.floor(hash(ch('oldLm'), K * 4 + n, sk) * 150);
      if (!path.oldOf(S(j).st) || regionW(j, 'town') < 0.99) continue;
      for (const off of [90, 110, 130, 75]) {
      if (lm) break;
      const [x, , z] = landPt(j, side, off, 0), yaw = Math.atan2(-side * Math.cos(S(j).h), side * Math.sin(S(j).h));
      const ys = [[-1, -1], [1, -1], [-1, 1], [1, 1], [0, 0]].map(([a, c]) => landHeightXZ(x + Math.cos(yaw) * a * w / 2 + Math.sin(yaw) * c * w / 2, z - Math.sin(yaw) * a * w / 2 + Math.cos(yaw) * c * w / 2, side, j));
      let ok = Math.min(...ys) >= -2.5;
      for (let q = j - 120; q <= j + 120 && ok; q += 2) if (Math.hypot(S(q).x - x, S(q).z - z) < TOWN_WALL + 12 + R) ok = false;
      if (ok) lm = { j, x, z, w, R, yaw, lo: Math.min(...ys), hi: Math.max(...ys), kind: hash(ch('oldLmK'), K, sk) < 0.5 ? 'pagoda' : 'castle' };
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
        if (side * nearest(x, z, { i }).d < TOWN_WALL - 0.05) ok = false;
      }
      if (wMin < 7) ok = false;
      if (ok) {
        const r = random(Math.floor(hash(ch(`town${side}`), k) * 4294967296) | 0);
        const u = r();
        let type = path.oldOf(S(i).st) ? (u < 0.1 ? 'lot' : 'tower') : path.cityOf(S(i).st) ? (u < 0.1 ? 'konbini' : u < 0.16 ? 'lot' : 'tower') : u < 0.13 ? 'konbini' : u < 0.24 ? 'lot' : 'house';
        if (type === 'konbini' && wMin < 12) type = 'house'; // (too pinched on a curve's inside)
        if (type === 'house' && wMin < 9.2) type = 'lot';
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
  const SHRINE_GRID = 150, shrineCache = new Map();
  function shrineSite(k) {
    if (shrineCache.has(k)) return shrineCache.get(k);
    let site = null;
    const r = random(Math.floor(hash(ch('shrine'), k) * 4294967296) | 0);
    const i = k * SHRINE_GRID + 20 + Math.floor(r() * (SHRINE_GRID - 40));
    if (Math.abs(i) > 60 && r() < 0.45 && style !== 'drift') {
      let ok = absK(i, 9) < 1 / 70 && !tunnelNear(i, 14) && !waterfallNear(i, 12);
      for (let j = i - 9; j <= i + 9 && ok; j++) ok = !isCliff(j, MTN) && regionW(j, 'town') === 0 && regionW(j, 'village') === 0 && regionW(j, 'port') === 0 && regionW(j, 'causeway') === 0 && regionW(j, 'industry') === 0 && regionW(j, 'tea') === 0 && eng(j) === 0;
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
  const RAIL_GRID = 600, RAIL_P = 30, railCache = new Map(); // RAIL_P: the portals, m out from the centre line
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
  // Hairpins (a bend tight enough for a curve mirror) are numbered from the start line,
  // each way: No.1, No.2, … as on the old passes.
  const hairStart = (b) => Math.abs(S(b).k) > 1 / 38 && Math.abs(S(b - 1).k) <= 1 / 38 && absK(b + 6, 6) > 1 / 26;
  const hairs = { up: [], down: [], upTo: 0, downTo: -1 };
  function hairpinNo(b) {
    if (b >= 0) { while (hairs.upTo <= b) { if (hairStart(hairs.upTo)) hairs.up.push(hairs.upTo); hairs.upTo++; } return hairs.up.indexOf(b) + 1; }
    while (hairs.downTo >= b) { if (hairStart(hairs.downTo)) hairs.down.push(hairs.downTo); hairs.downTo--; }
    return hairs.down.indexOf(b) + 1;
  }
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
  function hipRoof(w, d, o, rh) {
    const ex = w / 2 + o, ez = d / 2 + o, rl = Math.max(0.15, (w - d) / 2);
    const E = [[-ex, 0, ez], [ex, 0, ez], [ex, 0, -ez], [-ex, 0, -ez]], R0 = [-rl, rh, 0], R1 = [rl, rh, 0];
    const tris = [E[0], E[1], R1, E[0], R1, R0, E[2], E[3], R0, E[2], R0, R1, E[1], E[2], R1, E[3], E[0], R0, E[0], E[3], E[2], E[0], E[2], E[1]];
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(tris.flat(), 3));
    return g;
  }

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
    const facades = [], towers = []; // (city buildings' bodies: facadeBox)
    const addSign = (mat, w, h, x, y, z, yaw) => {
      const m = new THREE.Mesh(GEO.sign, mat);
      m.scale.set(w, h, 1);
      m.position.set(x, y, z);
      m.rotation.y = yaw;
      m.castShadow = true;
      signs.add(m);
    };
    yield;
    // A sign on a post: its face a little in front of the post, so the post never shows
    // across it (only behind, from the back).
    const postSign = (mat, w, h, x, y, z, yaw) => addSign(mat, w, h, x + Math.sin(yaw) * 0.07, y, z + Math.cos(yaw) * 0.07, yaw);
    const yawAt = (i) => { const [tx, tz] = tangent(i); return Math.atan2(tx, tz); };
    yield;
    // Paint on the road: a strip `len` m along it from fractional sample f, `w` wide, its
    // middle `off` m left of the centre line, reading for traffic going `dir` (+1: up the
    // samples, the left lane; -1: the other way).
    const decals = new Map(); // material → geometries
    function decal(mat, f, len, off, w, dir) {
      for (let j = Math.floor(f); j <= Math.ceil(f + len / DS); j++) if (dirtW(j) > 0.35 || eng(j) > 0.5) return; // (no paint on dirt, as the lines; none of Japan's in England)
      const n = Math.max(2, Math.ceil(len / DS) + 1), pos = [], uv = [];
      for (let k = 0; k < n; k++) {
        const t = k / (n - 1), ff = f + (t * len) / DS;
        for (const e of [1, -1]) { // its left edge, then its right (as the driver sees it)
          pos.push(...ptF(ff, off + e * dir * (w / 2), 0.03));
          uv.push(e > 0 ? 0 : 1, dir > 0 ? t : 1 - t);
        }
      }
      const idx = [];
      for (let k = 0; k < n - 1; k++) { const a = k * 2; idx.push(a, a + 2, a + 1, a + 1, a + 2, a + 3); }
      const geo = new THREE.BufferGeometry();
      geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
      geo.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
      geo.setAttribute('normal', new THREE.Float32BufferAttribute(new Array(pos.length).fill(0).map((_, q) => (q % 3 === 1 ? 1 : 0)), 3));
      geo.setIndex(idx);
      if (!decals.has(mat)) decals.set(mat, []);
      decals.get(mat).push(geo.toNonIndexed());
    }
    const nightProps = new Props(), nightGlow = [], nightLight = []; // (a ramen stall: only out after dark)
    const roadClear = (f0, f1) => { for (let j = Math.floor(f0) - 1; j <= Math.ceil(f1) + 1; j++) if (S(j).tun >= 0 || S(j).br >= 0) return false; return true; };

    yield;
    // White guardrail along the open sides (not under a cliff), posts every 4 m.
    for (let i = i0; i < i1; i++) {
      const j = i + 1;
      if (S(i).tun >= 0 || S(j).tun >= 0) continue;
      if (S(i).br >= 0 && S(j).br >= 0) continue; // a bridge has its own parapet
      if (inTown(i) || inTown(j)) continue; // (a town has its walls)
      if (eng(i) > 0.5 || eng(j) > 0.5) continue; // (England: its walls and railings, england.js)
      if (regionW(i, 'forest') > 0.5 || regionW(j, 'forest') > 0.5) continue; // (a forest track: the trees are its edge)
      if (railNear(i, 4)) continue; // (a level crossing: the gates instead)
      if (S(i).br >= 0 || S(j).br >= 0) { // the last length, on to the bridge's railing
        const [k, kb] = S(i).br >= 0 ? [j, i] : [i, j];
        for (const side of [VAL, MTN]) {
          if (isCliff(k, side)) continue;
          const a = pt(k, side * (limit(k, side) + 0.1), 0), b = pt(kb, side * (BRIDGE_RAIL - 0.05), 0);
          props.beam([a[0], 0.48, a[2]], [b[0], 0.48, b[2]], 0.3, 0.07, COL.rail);
        }
        continue;
      }
      for (const side of [VAL, MTN]) {
        if (isCliff(i, side) || isCliff(j, side)) continue;
        if (side === MTN && shrineNear(i, 1)) continue; // (a gap for the shrine's steps)
        if (side === VAL && waterfallNear(i, 3)) continue; // the stream crossing's parapet
        const a = pt(i, side * (limit(i, side) + 0.1), 0), b = pt(j, side * (limit(j, side) + 0.1), 0);
        props.beam([a[0], 0.48, a[2]], [b[0], 0.48, b[2]], 0.3, 0.07, COL.rail);
        if (i % 2 === 0) { const p = pt(i, side * (limit(i, side) + 0.2), 0); props.add(GEO.post, COL.post, p[0], 0.42, p[2]); }
      }
    }
    yield;
    // Slope protection: a concrete lattice on some stretches of cliff.
    for (let i = i0; i < i1; i++) for (const side of [MTN, VAL]) {
      if (tunnelNear(i, 1) || waterfallNear(i, 6) || noise(`lattice${side}`, i) < 0.35) continue;
      const j = i + 1;
      if (!isCliff(i, side) || !isCliff(j, side)) continue;
      const sec = section(i, side), secJ = section(j, side);
      for (let k = 5; k <= 7; k++) props.beam(landPt(i, side, sec[k][0] - 0.1, sec[k][1] + 0.05), landPt(j, side, secJ[k][0] - 0.1, secJ[k][1] + 0.05), 0.3, 0.3, 0xcfcac0);
      if (i % 3 === 0) for (let k = 4; k < 7; k++) props.beam(landPt(i, side, sec[k][0] - 0.1, sec[k][1]), landPt(i, side, sec[k + 1][0] - 0.1, sec[k + 1][1]), 0.3, 0.3, 0xcfcac0);
    }
    yield;
    // Drain grates across the open gutters (mizo) at a cliff's or a wooded bank's foot.
    for (let i = i0 + ((5 - (i0 % 5)) % 5); i < i1; i += 5) for (const side of [MTN, VAL]) {
      if (tunnelNear(i, 1) || waterfallNear(i, 4)) continue;
      const wood = side === MTN && !isCliff(i, side) && woodedBank(i);
      if (!isCliff(i, side) && !wood) continue;
      const [x, , z] = pt(i, side * (HALF + 0.5), 0);
      props.add(new THREE.BoxGeometry(0.72, 0.05, 1.1), 0x34373a, x, 0.02, z, yawAt(i));
    }
    yield;
    // Rockfall netting: wire mesh pinned over some bare rock faces, a cable along its top
    // on anchor posts.
    const netOn = (i, side) => isCliff(i, side) && isCliff(i + 1, side) && !tunnelNear(i, 1) && !waterfallNear(i, 4)
      && noise(`lattice${side}`, i) < 0.35 && noise(`net${side}`, i, 22) > 0.2;
    {
      const pos = [], uv = [];
      for (let i = i0; i < i1; i++) for (const side of [MTN, VAL]) {
        if (!netOn(i, side)) continue;
        const j = i + 1, sec = section(i, side), secJ = section(j, side);
        if (Math.min(sec.length, secJ.length) < 9) continue;
        const P = (ii, s2, k) => landPt(ii, side, s2[k][0] - 0.25, s2[k][1] + (k === 4 ? 0.05 : 0.1));
        for (let k = 4; k < 8; k++) {
          const a = P(i, sec, k), b = P(j, secJ, k), c2 = P(j, secJ, k + 1), d = P(i, sec, k + 1);
          pos.push(...a, ...b, ...c2, ...a, ...c2, ...d);
          const u0 = (i * DS) / 0.9, u1 = (j * DS) / 0.9;
          uv.push(u0, a[1] / 0.9, u1, b[1] / 0.9, u1, c2[1] / 0.9, u0, a[1] / 0.9, u1, c2[1] / 0.9, u0, d[1] / 0.9);
        }
        const t0 = P(i, sec, 8), t1 = P(j, secJ, 8);
        props.beam([t0[0], t0[1] + 0.1, t0[2]], [t1[0], t1[1] + 0.1, t1[2]], 0.06, 0.06, 0x4a4d50);
        if (i % 4 === 0) props.add(new THREE.CylinderGeometry(0.07, 0.07, 1.4, 5), 0x6a6d70, t0[0], t0[1] + 0.6, t0[2]);
      }
      if (pos.length) {
        const geo = new THREE.BufferGeometry();
        geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
        geo.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
        geo.computeVertexNormals();
        const net = new THREE.Mesh(geo, netMat);
        net.receiveShadow = true;
        g.add(net);
      }
    }
    yield;
    // The rock face itself: outcrops bulging from it and ledges along its strata, the same
    // lumpy chains as a waterfall's banks (not where the face is netted in concrete).
    for (let i = i0; i < i1; i++) for (const side of [MTN, VAL]) {
      const j = i + 1;
      if (tunnelNear(i, 1) || !isCliff(i, side) || !isCliff(j, side) || waterfallNear(i, 2)) continue;
      if (noise(`lattice${side}`, i) >= 0.35 || netOn(i, side)) continue;
      const sec = section(i, side), secJ = section(j, side), top = Math.min(sec.length, secJ.length) - 1;
      if (top < 5) continue;
      // outcrops
      for (let n = 0; n < 2; n++) {
        if (rand() < 0.35) continue;
        const k = 5 + Math.floor(rand() * (top - 5)), f = rand(), t = rand(); // (not down by the gutter)
        const lo = landPt(i, side, sec[k][0] + (sec[k + 1][0] - sec[k][0]) * t, sec[k][1] + (sec[k + 1][1] - sec[k][1]) * t);
        const hi = landPt(j, side, secJ[k][0] + (secJ[k + 1][0] - secJ[k][0]) * t, secJ[k][1] + (secJ[k + 1][1] - secJ[k][1]) * t);
        const P = [lo[0] + (hi[0] - lo[0]) * f, lo[1] + (hi[1] - lo[1]) * f, lo[2] + (hi[2] - lo[2]) * f];
        const sz = 0.45 + rand() * 0.8;
        props.add(GEO.rock, tone(pick(COL.rock), 0.15), P[0], P[1], P[2], rand() * 6, new THREE.Vector3(sz * (1 + rand() * 0.6), sz * (0.6 + rand() * 0.5), sz), (rand() - 0.5) * 0.8);
      }
      // ledges: two strata per stretch, lumpy rock chains along the face
      for (const tag of ['a', 'b']) {
        if (noise(`strata${side}${tag}`, i) < 0.45) continue;
        const k = 4 + Math.floor(hash(ch(`strataK${side}${tag}`), Math.floor(i / 40)) * (top - 4));
        const A = landPt(i, side, sec[k][0] - 0.1, sec[k][1]), B = landPt(j, side, secJ[k][0] - 0.1, secJ[k][1]);
        for (let m = 0; m < 3; m++) {
          const f = (m + rand()) / 3, r = 0.35 + rand() * 0.25;
          props.add(GEO.rock, tone(pick(COL.rock), 0.2), A[0] + (B[0] - A[0]) * f, A[1] + (B[1] - A[1]) * f, A[2] + (B[2] - A[2]) * f, rand() * 6,
            new THREE.Vector3(r * 1.6, r * 0.7, r * 1.2), (rand() - 0.5) * 0.5);
        }
      }
    }
    yield;
    // Boulders that have come down at the foot of the cliff.
    for (let n = 0; n < C / 6; n++) {
      const i = i0 + Math.floor(rand() * C);
      const side = rand() < 0.5 ? MTN : VAL;
      if (tunnelNear(i, 1) || rand() < 0.5 || !isCliff(i, side)) continue;
      const s = 0.25 + rand() * 0.5;
      const [x, , z] = pt(i, side * (HALF + (side === VAL ? S(i).lay : 0) + 1.6 + rand() * 0.6), 0);
      props.add(GEO.rock, pick(COL.rock), x, s * 0.4, z, rand() * 6, new THREE.Vector3(s, s * 0.7, s));
    }
    yield;
    // Utility poles on the valley side every 36 m, wires to the one before.
    const poleTops = (i) => {
      if (tunnelNear(i, 6) || S(i).lay > 0 || regionW(i, 'forest') > 0.5 || railNear(i, 8)) return null; // (no power line out in the forest)
      if (regionW(i, 'boulevard') > 0.3 || regionW(i, 'shore') > 0.3) return null; // (England's towns and sea front: cables underground)
      const side = !isCliff(i, VAL) ? VAL : !isCliff(i, MTN) ? MTN : 0;
      if (!side) return null;
      const off = inTown(i) ? TOWN_WALL - 0.55 : limit(i, side) + 1.3; // (in a town: on the pavement, before the walls)
      const [x, , z] = pt(i, side * off, 0);
      const y0 = heightAt(i, side, off) - 0.3;
      const yaw = yawAt(i) + Math.PI / 2;
      return { x, z, y0, yaw, tops: [-0.8, 0, 0.8].map((f) => [x + Math.sin(yaw) * f, y0 + 8.5, z + Math.cos(yaw) * f]) };
    };
    yield;
    // In a town they come every 18 m and carry more: a second, lower arm with the
    // low-voltage and phone lines sagging between, a transformer drum on some.
    const isPole = (j) => ((j % 18) + 18) % 18 === 0 || (inTown(j) && ((j % 9) + 9) % 9 === 0);
    // (a wire goes with its poles, `pa` and `pb`, so it always meets their arms; its middle with
    // the first, never the ground under it, which off a causeway is the sea bed and kinks it up)
    const sag = (a, b, dip, w, col, pa, pb) => {
      const m = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2 - dip, (a[2] + b[2]) / 2];
      props.beam(a, m, w, w, col, [pa, pa]); props.beam(m, b, w, w, col, [pa, pb]);
    };
    for (let i = i0 + ((9 - (i0 % 9)) % 9); i < i1; i += 9) {
      if (!isPole(i)) continue;
      const p = poleTops(i);
      if (!p) continue;
      props.add(GEO.pole, eng(i) > 0.5 ? 0x5e4a36 : 0xb2aea6, p.x, p.y0 + 4.5, p.z); // (England's: creosoted timber)
      props.add(GEO.crossArm, 0x6e6a63, p.x, p.y0 + 8.4, p.z, p.yaw);
      const pj = isPole(i - 9) ? i - 9 : i - 18, prev = poleTops(pj);
      const pa = prev && [prev.x, prev.z], pb = [p.x, p.z];
      if (prev) p.tops.forEach((t, k) => props.beam([prev.tops[k][0], prev.tops[k][1] - 0.15, prev.tops[k][2]], [t[0], t[1] - 0.15, t[2]], 0.03, 0.03, 0x2a2a2a, [pa, pb]));
      if (!inTown(i)) continue;
      const sx = Math.sin(p.yaw), sz = Math.cos(p.yaw);
      props.add(GEO.crossArm, 0x6e6a63, p.x, p.y0 + 7.0, p.z, p.yaw, new THREE.Vector3(0.7, 1, 1));
      if (hash(ch('transformer'), i) < 0.4) {
        props.add(new THREE.CylinderGeometry(0.3, 0.3, 0.85, 8), 0x8c9096, p.x - sx * 0.45, p.y0 + 6.1, p.z - sz * 0.45);
        props.add(new THREE.CylinderGeometry(0.33, 0.33, 0.06, 8), 0x6e7277, p.x - sx * 0.45, p.y0 + 6.55, p.z - sz * 0.45);
      }
      if (prev && inTown(pj)) {
        for (const f of [-0.5, 0.5]) sag([prev.x + Math.sin(prev.yaw) * f, prev.y0 + 6.95, prev.z + Math.cos(prev.yaw) * f], [p.x + sx * f, p.y0 + 6.95, p.z + sz * f], 0.35, 0.025, 0x2a2a2a, pa, pb);
        sag([prev.x, prev.y0 + 5.6, prev.z], [p.x, p.y0 + 5.6, p.z], 0.5, 0.06, 0x1d1d1d, pa, pb); // the phone cable, thick and black
      }
    }

    yield;
    // Signs: yellow curve warnings before the tight bends, chevrons round them, curve
    // mirrors at the blind ones, speed limits after the start and tunnels.
    // Every post goes where it's clear: searched along the road near where it's wanted
    // (and on either side) for a stretch with no tunnel mouth or bridge, waterfall
    // crossing, lay-by, house plot, utility pole or other sign, standing on the ground
    // there; against a cliff only if nothing else will do (then in the gutter, under the
    // rock face). Trees keep clear of the posts (nearHouse).
    const postAt = [];
    const poleNear = (j) => { if (inTown(j)) { const m = ((j % 9) + 9) % 9; return m <= 2 || m >= 7; } const m = ((j % 18) + 18) % 18; return m <= 2 || m >= 16; };
    let postEng = false; // (England's roadside has none of Japan's posts: only its own lamps)
    function postSpot(i, prefer, out, order, cliffOk = true, margin = 1) {
      for (const pass of cliffOk ? [0, 1] : [0]) for (const d of order) for (const side of [prefer, -prefer]) {
        const j = i + d;
        if (tunnelNear(j, 6) || waterfallNear(j, 7) || railNear(j, 6) || poleNear(j) || (side === MTN && shrineNear(j, 6))) continue;
        if (!postEng && eng(j) > 0.5) continue;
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
        props.add(GEO.signPost, 0xb8b8b8, w.x, w.y + 1.3, w.z);
        postSign(turn > 0 ? signMat.left : signMat.right, 0.95, 0.95, w.x, w.y + 2.35, w.z, yawAt(w.j) + Math.PI);
      }
      for (let k = b; k <= end; k += 3) {
        // on the rail at the outside of the bend (inside the parapet on a bridge)
        if (tunnelNear(k, 1) && S(k).br < 0) continue;
        if (S(k).tun >= 0 || waterfallNear(k, 4)) continue;
        const off = S(k).br >= 0 ? BRIDGE_RAIL - 0.12 : limit(k, outside) + 0.15;
        const [x, , z] = pt(k, outside * off, 0);
        addSign(turn > 0 ? signMat.chevL : signMat.chevR, 0.45, 0.68, x, 1.1, z, yawAt(k) + Math.PI);
      }
      if (absK(b + 6, 6) > 1 / 26) {
        const sp = postSpot(Math.round((b + end) / 2), outside, 0.6, AROUND);
        if (sp) {
          const { x, y, z } = sp;
          props.add(new THREE.CylinderGeometry(0.05, 0.05, 2.9, 6), 0xf07a1a, x, y + 1.45, z);
          const face = yawAt(sp.j) + Math.PI;
          props.add(new THREE.CylinderGeometry(0.42, 0.42, 0.1, 12), 0xf07a1a, x, y + 3.1, z, face, null, Math.PI / 2);
          const m = new THREE.Mesh(GEO.mirrorDisc, mirrorMat);
          m.position.set(x + Math.sin(face) * 0.06, y + 3.1, z + Math.cos(face) * 0.06);
          m.rotation.y = face;
          signs.add(m);
        }
      }
      if (hairStart(b) && eng(b) <= 0.5) { // (Japan's hairpin dressing: none on an English pass)
        // Its number on a plate before it, スピード落とせ painted in the lane coming up to
        // it (both ways), and red-and-white kerbs round its inside.
        const no = hairpinNo(b);
        // (clear of every curve mirror, a neighbouring chunk's too: each stands mid-bend)
        const mirrorNear = (j) => { for (let bb = j - 130; bb <= j + 12; bb++) { if (!(Math.abs(S(bb).k) > 1 / 38 && Math.abs(S(bb - 1).k) <= 1 / 38) || absK(bb + 6, 6) <= 1 / 26) continue; let e = bb; while (Math.abs(S(e).k) > 1 / 38 && e - bb < 120) e++; if (Math.abs(Math.round((bb + e) / 2) - j) <= 7) return true; } return false; };
        const hp = postSpot(b - 9, VAL, 0.7, [0, -1, 1, -2, 2, -3, 3, -4, 4, -6, 5, -8, -10, -12, -14, -16].filter((d) => !mirrorNear(b - 9 + d)));
        if (hp && no > 0) {
          props.add(GEO.signPost, 0xb8b8b8, hp.x, hp.y + 1.3, hp.z);
          postSign(hairpinPlate(no), 0.78, 0.58, hp.x, hp.y + 2.33, hp.z, yawAt(hp.j) + Math.PI);
        }
        const slow = paintMat('slow', ['落とせ', 'スピード']);
        if (roadClear(b - 20, b - 14)) decal(slow, b - 20, 7, HALF / 2, 2.4, 1);
        if (roadClear(end + 14, end + 20)) decal(slow, end + 14, 7, -HALF / 2, 2.4, -1);
        const inside = turn; // (+: the left, VAL side)
        for (let f = b + 1; f < end - 1; f += 0.5) {
          const k = Math.floor(f);
          if (S(k).tun >= 0 || S(k).br >= 0 || (inside === VAL && S(k).lay > 0) || path.cityOf(S(k).st)) continue; // (a city corner has its kerb)
          const A = ptF(f, inside * (HALF - 0.2), 0.0), B = ptF(f + 0.5, inside * (HALF - 0.2), 0.0);
          props.beam(A, B, 0.06, 0.38, Math.round(f * 2) % 2 ? 0xd8262a : 0xf2f2ee);
        }
      }
    }
    for (const i of [12, ...path.tunnels.map((t) => t.b + 8)]) {
      if (i < i0 || i >= i1) continue;
      const sp = postSpot(i, VAL, 0.7, [0, 1, 2, 3, 4, 5, 6, 8, 10, 12, 14]);
      if (!sp) continue;
      props.add(GEO.signPost, 0xb8b8b8, sp.x, sp.y + 1.3, sp.z);
      postSign(signMat.limit, 0.8, 0.8, sp.x, sp.y + 2.3, sp.z, yawAt(sp.j) + Math.PI);
    }
    yield;
    // A 40 painted in the lane past the start and every tunnel (with the speed limit sign).
    for (const i of [14, ...path.tunnels.map((t) => t.b + 10)]) {
      if (i < i0 || i >= i1 || !roadClear(i, i + 3)) continue;
      decal(paintMat('40', ['40']), i, 5, HALF / 2, 2.2, 1);
    }
    yield;
    // Kilometre posts (kiro-posuto) every kilometre, on the valley side where there's room.
    for (let i = i0 + ((((500 - i0) % 500) + 500) % 500); i < i1; i += 500) {
      if (i === 0) continue;
      const sp = postSpot(i, VAL, 0.55, AROUND);
      if (!sp) continue;
      props.add(new THREE.BoxGeometry(0.16, 0.95, 0.16), 0xf2f2ee, sp.x, sp.y + 0.47, sp.z, yawAt(sp.j));
      addSign(kmPlate(Math.round(Math.abs(i) * DS / 1000)), 0.42, 0.32, sp.x, sp.y + 1.15, sp.z, yawAt(sp.j) + Math.PI);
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
    const LAMP_EVERY = 22, LAMP_H = 6.3, ARM = 1.9;
    const lamps = [], lensGeos = [], poolGeos = [], coneGeos = [];
    const townGeos = { lens: [], pool: [], cone: [] }; // (the sodium ones)
    const lampSegs = []; // pole foot → lamp head, for the trees to keep clear of
    for (let i = i0 + ((((7 - i0) % (LAMP_EVERY / 2)) + LAMP_EVERY / 2) % (LAMP_EVERY / 2)); i < i1; i += LAMP_EVERY / 2) {
      if (regionW(i, 'forest') > 0.5) continue; // (no street lights on a forest track)
      // England: Victorian lamp columns along a boulevard's pavement and the sea front's
      // promenade (gas-warm, twice as many), none out on its moors and lanes.
      const vic = regionW(i, 'boulevard') > 0.5 || regionW(i, 'shore') > 0.5;
      if (eng(i) > 0.5 && !vic) continue;
      const town = vic || inTown(i) || regionW(i, 'harbour') > 0.5 || regionW(i, 'port') > 0.5 || regionW(i, 'industry') > 0.5; // (sodium by the water too)
      if (!town && ((i - 7) % LAMP_EVERY + LAMP_EVERY) % LAMP_EVERY !== 0) continue; // (twice as many in a town)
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
        const ci = regionW(i, 'shore') > 0.5 ? 0x2f6b5a : 0x1c1e20; // (seaside green; black in town)
        props.anchor = [sp.x, sp.z];
        props.add(new THREE.CylinderGeometry(0.2, 0.27, 1.0, 8), ci, sp.x, foot + 0.5, sp.z);
        props.add(new THREE.CylinderGeometry(0.06, 0.09, LH - foot - 1.0, 7), ci, sp.x, (foot + 1.0 + LH) / 2 - 0.2, sp.z);
        props.add(new THREE.BoxGeometry(0.62, 0.05, 0.06), ci, sp.x, LH - 0.55, sp.z, yaw + Math.PI / 2);
        props.add(new THREE.CylinderGeometry(0.2, 0.13, 0.62, 6), 0xe8dcb8, sp.x, LH - 0.05, sp.z); // the glazing
        props.add(new THREE.ConeGeometry(0.27, 0.3, 6), ci, sp.x, LH + 0.4, sp.z);
        props.add(new THREE.SphereGeometry(0.05, 6, 4), ci, sp.x, LH + 0.6, sp.z);
        props.anchor = null;
      } else {
        props.add(new THREE.CylinderGeometry(0.08, 0.12, LAMP_H - foot, 7), 0x9a9ea3, sp.x, (foot + LAMP_H) / 2, sp.z);
        props.add(new THREE.CylinderGeometry(0.15, 0.15, 0.25, 7), 0x7d8186, sp.x, sp.y + 0.1, sp.z); // its base
        props.beam([sp.x, LAMP_H - 0.35, sp.z], [sp.x + ix * 0.6, LAMP_H - 0.05, sp.z + iz * 0.6], 0.08, 0.08, 0x9a9ea3); // the arm, curving up
        props.beam([sp.x + ix * 0.6, LAMP_H - 0.05, sp.z + iz * 0.6], [hx, LAMP_H + 0.02, hz], 0.07, 0.07, 0x9a9ea3);
        props.add(new THREE.BoxGeometry(0.36, 0.15, 0.72), 0x6a6e73, hx + ix * 0.2, LAMP_H + 0.06, hz + iz * 0.2, yaw); // the head
      }
      const lens = new THREE.BoxGeometry(0.28, 0.03, 0.6);
      lens.rotateY(yaw); lens.translate(hx + ix * 0.2, LH - 0.03, hz + iz * 0.2);
      (town ? townGeos.lens : lensGeos).push(lens);
      // the pool on the road under it (kept on the asphalt), and the cone down to it
      const out = Math.hypot(sp.x - c0.x, sp.z - c0.z), lat = Math.max(0, HALF - 2.4);
      const cx = sp.x + ix * (out - lat), cz = sp.z + iz * (out - lat);
      (town ? townGeos.pool : poolGeos).push(poolGeometry([cx, 0.04, cz], [tx * 5.5, 0, tz * 5.5], [ix * 2.4, 0, iz * 2.4], 1));
      (town ? townGeos.cone : coneGeos).push(beamGeometry([hx + ix * 0.9, 0.05, hz + iz * 0.9], [hx + ix * 0.2, LH - 0.1, hz + iz * 0.2], 2.6, 0.2, 1));
      postAt.push([hx, hz]); // (the trees keep clear of the head too)
      lampSegs.push([sp.x, sp.z, hx + ix * 0.4, hz + iz * 0.4]);
      lamps.push({ i: sp.j, x: hx + ix * 0.2, z: hz + iz * 0.2, y: LH - 0.25, sodium: town });
    }
    if (lensGeos.length) {
      signs.add(new THREE.Mesh(mergeGeometries(lensGeos), streetLensMat));
      const pool = new THREE.Mesh(mergeGeometries(poolGeos), streetPoolMat);
      pool.userData.keepNormals = true; pool.renderOrder = 4;
      const cone = new THREE.Mesh(mergeGeometries(coneGeos), streetConeMat);
      cone.userData.keepNormals = true; cone.renderOrder = 5;
      g.add(pool, cone);
    }
    if (townGeos.lens.length) {
      signs.add(new THREE.Mesh(mergeGeometries(townGeos.lens), townLensMat));
      const pool = new THREE.Mesh(mergeGeometries(townGeos.pool), townPoolMat);
      pool.userData.keepNormals = true; pool.renderOrder = 4;
      const cone = new THREE.Mesh(mergeGeometries(townGeos.cone), townConeMat);
      cone.userData.keepNormals = true; cone.renderOrder = 5;
      g.add(pool, cone);
    }

    yield;
    // The lay-by: a row of vending machines glowing at the back, a torii framing the view,
    // stone lanterns, a bench looking out.
    const layGlow = [];
    for (const first of path.laybys) {
      const i = first + 16;
      if (i < i0 || i >= i1) continue;
      const yaw = yawAt(i);
      const [tx, tz] = tangent(i);
      const lx = Math.cos(S(i).h) * VAL, lz = -Math.sin(S(i).h) * VAL;
      const back = HALF + LAY_W - 0.2;
      const at = (along, off) => { const p = pt(i + Math.round(along / DS), VAL * off, 0); return [p[0], p[2]]; };
      // A box `w` across (+: out toward the back), `h` high, `d` along, its middle `a` m along
      // and `o` m out from (x, z); a glowing one goes in layGlow.
      const bx = (w, h, d, col, x, z, a, o, y) => props.add(new THREE.BoxGeometry(w, h, d), col, x + tx * a + lx * o, y, z + tz * a + lz * o, yaw);
      const glow = (w, h, d, x, z, a, o, y) => { const b = new THREE.BoxGeometry(w, h, d); b.rotateY(yaw); b.translate(x + tx * a + lx * o, y, z + tz * a + lz * o); layGlow.push(b); };
      // Every other one is a scenic parking area instead (展望駐車場): bays marked out with
      // wheel stops, a small rest house with toilets, a P sign, lamps; the vending machines stay.
      const parking = hash(ch('parking'), first) < 0.5;
      if (parking) {
        for (let along = -3; along <= 12.6; along += 2.6) {
          const [x, z] = at(along, HALF + 3.3);
          props.add(new THREE.BoxGeometry(3.4, 0.03, 0.12), 0xeeeeea, x, 0.03, z, yaw);
          if (along < 12) { const [wx, wz] = at(along + 1.3, HALF + 4.55); bx(0.16, 0.12, 1.5, 0xc4c0b6, wx, wz, 0, 0, 0.06); } // wheel stop
        }
        {
          // the rest house: cream walls on a dark wood base, corner posts, a pyramid roof
          // of slate tiles (hōgyō) with deep eaves, a lit sign band over the two doors
          const [x, z] = at(-8.2, back - 1.4);
          const wood = 0x4a3828;
          bx(3.0, 0.2, 4.1, 0x9a968e, x, z, 0, -0.1, 0.1);              // its slab
          bx(2.6, 2.4, 3.6, 0xe9e3d3, x, z, 0, 0, 1.4);                 // walls
          bx(2.64, 0.6, 3.64, 0x6b5a4a, x, z, 0, 0, 0.5);               // wood base
          for (const a of [-1.8, 1.8]) for (const o of [-1.3, 1.3]) bx(0.14, 2.4, 0.14, wood, x, z, a, o, 1.4);
          for (const f of [-0.85, 0.85]) {
            bx(0.06, 1.9, 0.75, 0x6a4a32, x, z, f, -1.32, 1.15);         // doors
            bx(0.04, 0.24, 0.24, f < 0 ? 0x2f62b0 : 0xd6402f, x, z, f, -1.34, 2.32); // 男 / 女
          }
          for (const a of [-1.83, 1.83]) bx(0.9, 0.32, 0.04, 0xcfe3ea, x, z, a, 0.2, 2.05); // frosted windows
          bx(3.6, 0.12, 4.6, 0x2b2f36, x, z, 0, 0, 2.66);               // the eaves
          props.add(GEO.hipRoof, 0x4a5566, x, 2.72 + 0.55, z, yaw, new THREE.Vector3(1.8 * Math.SQRT2, 1.1, 2.3 * Math.SQRT2));
          bx(0.16, 0.3, 0.16, 0x2b2f36, x, z, 0, 0, 3.9);               // its finial
          addSign(toiletSign, 1.1, 0.42, x - lx * 1.36, 2.32, z - lz * 1.36, Math.atan2(-lx, -lz));
        }
        {
          const [x, z] = at(13, back - 0.3);
          props.add(GEO.signPost, 0xb8b8b8, x, 1.3, z);
          postSign(parkingSign, 0.8, 0.8, x, 2.45, z, yaw + Math.PI);
          postSign(parkingName, 1.5, 0.5, x, 1.5, z, yaw + Math.PI);
        }
        for (const along of [-3, 6]) { // lamps: a pole, an arm out over the bays, the head
          const [x, z] = at(along, back - 0.1);
          props.add(new THREE.CylinderGeometry(0.07, 0.1, 5, 6), 0x9a9ea3, x, 2.5, z);
          bx(1.2, 0.08, 0.08, 0x9a9ea3, x, z, 0, -0.55, 4.98);
          bx(0.62, 0.14, 0.32, 0x4a4e53, x, z, 0, -1.15, 4.95);
          bx(0.52, 0.03, 0.24, 0xf2eedc, x, z, 0, -1.15, 4.87);
        }
      }
      if (!parking) {
        // A wayside shrine: the torii (black-footed pillars, the kasagi's ends turned up, a
        // gold-edged plaque, a straw rope with paper streamers) on stepping stones, a pair
        // of stone lanterns lit inside, an ema rack, a stone water basin, a cherry tree.
        const put = (geo, col, x, z, a, o, y, sc = null, tilt = 0) => props.add(geo, col, x + tx * a + lx * o, y, z + tz * a + lz * o, yaw, sc, tilt);
        const ink = 0x1d1f24, stone = 0xa7a39a, stoneDark = 0x8f8b83, wood = 0x5a4232;
        {
          const [x, z] = at(0, back + 0.2);
          for (const f of [-1.6, 1.6]) {
            put(new THREE.CylinderGeometry(0.18, 0.2, 3.6, 8), COL.torii, x, z, f, 0, 1.8);
            put(new THREE.CylinderGeometry(0.25, 0.25, 0.4, 8), ink, x, z, f, 0, 0.2);   // nemaki
          }
          bx(0.3, 0.25, 4.2, COL.torii, x, z, 0, 0, 3.0);                 // nuki
          bx(0.4, 0.3, 4.9, COL.torii, x, z, 0, 0, 3.72);                 // kasagi
          bx(0.42, 0.14, 4.9, ink, x, z, 0, 0, 3.94);                     // its black top
          for (const s of [-1, 1]) {                                      // its ends, swept up
            put(new THREE.BoxGeometry(0.4, 0.3, 0.7), COL.torii, x, z, s * 2.75, 0, 3.8, null, -s * 0.25);
            put(new THREE.BoxGeometry(0.42, 0.14, 0.75), ink, x, z, s * 2.78, 0, 4.03, null, -s * 0.25);
          }
          bx(0.2, 0.45, 0.3, COL.torii, x, z, 0, 0, 3.35);                // gakuzuka
          bx(0.05, 0.6, 0.48, 0xc9a227, x, z, 0, -0.13, 3.35);            // the plaque, gold-edged
          bx(0.06, 0.48, 0.36, ink, x, z, 0, -0.15, 3.35);
          put(new THREE.CylinderGeometry(0.09, 0.09, 3.1, 6), 0xcdb67a, x, z, 0, 0, 2.72, null, Math.PI / 2); // shimenawa
          for (const a of [-1.05, -0.35, 0.35, 1.05]) for (const [dy, da] of [[0, 0], [-0.13, 0.06], [-0.26, 0]]) bx(0.02, 0.14, 0.1, 0xf6f4ee, x, z, a + da, 0, 2.58 + dy); // shide
          for (const o of [-1.3, -2.5, -3.7]) bx(1.0, 0.05, 1.3, 0xb5b0a5, x, z, (o === -2.5 ? 0.12 : -0.08), o, 0.03); // stepping stones
        }
        for (const along of [-3.4, 3.4]) { // stone lanterns (tōrō)
          const [x, z] = at(along, back - 0.3);
          put(new THREE.CylinderGeometry(0.4, 0.46, 0.22, 6), stoneDark, x, z, 0, 0, 0.11);
          put(new THREE.CylinderGeometry(0.13, 0.17, 0.9, 8), stone, x, z, 0, 0, 0.67);
          put(new THREE.CylinderGeometry(0.36, 0.24, 0.2, 6), stone, x, z, 0, 0, 1.22);
          bx(0.46, 0.46, 0.46, stone, x, z, 0, 0, 1.55);
          glow(0.48, 0.18, 0.22, x, z, 0, 0, 1.57);                       // its light, through both sides
          put(new THREE.CylinderGeometry(0.66, 0.6, 0.06, 6), stoneDark, x, z, 0, 0, 1.81);
          put(new THREE.ConeGeometry(0.6, 0.34, 6), stoneDark, x, z, 0, 0, 2.0);
          put(new THREE.SphereGeometry(0.1, 8, 6), stone, x, z, 0, 0, 2.24);
        }
        {
          const [x, z] = at(-7, back - 0.6); // the ema rack: wooden plaques hung on two rails under a little roof
          for (const a of [-0.75, 0.75]) bx(0.08, 1.6, 0.08, wood, x, z, a, 0, 0.8);
          bx(0.55, 0.06, 1.9, 0x3b3a38, x, z, 0, 0, 1.63);
          for (const y of [0.95, 1.3]) {
            bx(0.04, 0.04, 1.5, wood, x, z, 0, 0, y);
            for (let k = 0; k < 6; k++) bx(0.02, 0.16, 0.19, k % 4 === 1 ? 0xd9a08a : 0xd9b98a, x, z, -0.6 + k * 0.24, -0.04, y - 0.1);
          }
        }
        {
          const [x, z] = at(12, back - 0.7); // the water basin (chōzubachi), a bamboo spout running into it
          bx(0.9, 0.2, 1.2, 0x9a968e, x, z, 0, 0, 0.1);
          bx(0.7, 0.5, 1.0, stoneDark, x, z, 0, 0, 0.45);
          bx(0.56, 0.02, 0.86, 0x5a8ab0, x, z, 0, 0, 0.71);
          bx(0.08, 1.0, 0.08, 0x8aa040, x, z, 0.62, 0, 0.5);
          put(new THREE.CylinderGeometry(0.04, 0.04, 0.8, 6), 0x8aa040, x, z, 0.28, 0, 0.95, null, Math.PI / 2);
        }
        {
          const [x, z] = at(6.2, back - 0.5); // a cherry tree
          props.add(GEO.trunk, 0x4a3828, x, 1.3, z, yaw);
          put(GEO.blossom, 0xf2b8c8, x, z, 0, 0, 3.0, new THREE.Vector3(1, 0.7, 1));
          put(GEO.blossom, 0xf7cad6, x, z, 0.7, -0.4, 3.5, new THREE.Vector3(0.6, 0.5, 0.6));
          put(GEO.blossom, 0xeaa6ba, x, z, -0.8, 0.3, 2.6, new THREE.Vector3(0.6, 0.45, 0.6));
        }
      }
      {
        // Three vending machines (自販機) in this lay-by's mix of colours: a brand band on
        // top, a lit window of drinks on three shelves, the coin panel and the pickup slot;
        // a can bin beside them.
        const k0 = Math.floor(hash(ch('vend'), first) * VEND.length);
        for (let q = 0; q < 3; q++) {
          const [body, band] = VEND[(k0 + q * 2) % VEND.length];
          const [x, z] = at(-14 + q * 1.15, back - 0.5);
          bx(0.75, 1.8, 1.0, body, x, z, 0, 0, 0.9);
          bx(0.79, 0.22, 1.03, band, x, z, 0, -0.01, 1.68);
          glow(0.02, 0.64, 0.84, x, z, 0, -0.385, 1.22);
          for (let r = 0; r < 3; r++) {
            const y = 1.0 + r * 0.2;
            bx(0.06, 0.02, 0.84, 0x8a8f96, x, z, 0, -0.39, y - 0.08);   // shelf
            for (let c = 0; c < 6; c++) bx(0.05, 0.13, 0.08, DRINKS[(c + r * 2 + q + k0) % DRINKS.length], x, z, -0.34 + c * 0.136, -0.405, y);
          }
          bx(0.03, 0.5, 0.3, 0x2a2d33, x, z, 0.28, -0.385, 0.62);       // coins and notes
          bx(0.03, 0.18, 0.55, 0x15171b, x, z, -0.12, -0.385, 0.25);    // the pickup slot
          bx(0.03, 0.08, 1.0, 0x3a3d42, x, z, 0, -0.38, 0.04);          // kick plate
        }
        const [x, z] = at(-14.9, back - 0.5);
        bx(0.5, 0.85, 0.45, 0x2f62b0, x, z, 0, 0, 0.43);                // the can bin
        bx(0.52, 0.12, 0.47, 0xf4f4f2, x, z, 0, 0, 0.7);
        bx(0.02, 0.1, 0.16, 0x15171b, x, z, 0, -0.25, 0.7);             // its hole
      }
      {
        // a slatted bench on a steel frame, its back to the road, looking out at the view
        const [x, z] = at(parking ? -4.6 : 9, back - 0.9);
        const wood = 0x9a6a42, steel = 0x3a3d42;
        for (let s = 0; s < 3; s++) bx(0.12, 0.05, 1.8, wood, x, z, 0, -0.15 + s * 0.14, 0.45);
        for (const y of [0.66, 0.84]) bx(0.05, 0.12, 1.8, wood, x, z, 0, -0.33, y);
        for (const f of [-0.7, 0.7]) {
          bx(0.5, 0.04, 0.05, steel, x, z, f, -0.06, 0.41);
          for (const o of [-0.26, 0.14]) bx(0.05, 0.4, 0.05, steel, x, z, f, o, 0.2);
          bx(0.04, 0.5, 0.05, steel, x, z, f, -0.36, 0.66);
        }
      }
    }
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
      const stone = 0x9d978c, verm = 0xc93a26;
      // the torii
      {
        const [x, y, z] = P(HALF + 2.3);
        for (const f of [-1.25, 1.25]) props.add(new THREE.CylinderGeometry(0.15, 0.17, 3.4, 8), verm, x + rx * f, y + 1.6, z + rz * f);
        props.add(new THREE.BoxGeometry(3.4, 0.22, 0.24), verm, x, y + 2.75, z, yaw);   // nuki
        props.add(new THREE.BoxGeometry(4.1, 0.26, 0.34), verm, x, y + 3.38, z, yaw);   // kasagi
        props.add(new THREE.BoxGeometry(4.4, 0.12, 0.36), 0x1d1f24, x, y + 3.57, z, yaw);
        props.beam([x - rx * 1.15, y + 2.45, z - rz * 1.15], [x + rx * 1.15, y + 2.45, z + rz * 1.15], 0.09, 0.09, 0xe3d6a8); // shimenawa
      }
      // stone steps up the bank, each a slab sunk into the slope
      for (let off = HALF + 3.0; off < HALF + 12.6; off += 0.5) {
        const [x, y, z] = P(off), [, y2] = P(off + 0.5);
        const top = Math.max(y, y2) + 0.08;
        props.add(new THREE.BoxGeometry(1.9, top - y + 0.5, 0.52), stone, x, (top + y - 0.5) / 2, z, yaw);
      }
      // lanterns either side of the foot, jizo statues in a row on one side
      for (const f of [-1.9, 1.9]) {
        const [x0, y, z0] = P(HALF + 2.9), x = x0 + rx * f, z = z0 + rz * f;
        props.add(new THREE.BoxGeometry(0.6, 0.25, 0.6), 0x9a968e, x, y + 0.12, z, yaw);
        props.add(new THREE.CylinderGeometry(0.12, 0.16, 0.8, 6), 0xa7a39a, x, y + 0.65, z);
        props.add(new THREE.BoxGeometry(0.5, 0.4, 0.5), 0xa7a39a, x, y + 1.25, z, yaw);
        props.add(new THREE.ConeGeometry(0.5, 0.36, 4), 0x8f8b83, x, y + 1.63, z, yaw + Math.PI / 4);
      }
      const jf = sr() < 0.5 ? -1 : 1;
      for (let n = 0; n < 3; n++) {
        const [x0, y, z0] = P(HALF + 3.4 + n * 0.55), x = x0 + rx * jf * 2.7, z = z0 + rz * jf * 2.7;
        props.add(new THREE.CylinderGeometry(0.17, 0.22, 0.55, 7), 0x8e8a82, x, y + 0.28, z);
        props.add(new THREE.SphereGeometry(0.16, 7, 5), 0x8e8a82, x, y + 0.7, z);
        props.add(new THREE.ConeGeometry(0.24, 0.22, 7), 0xc8322a, x, y + 0.48, z);          // red bib
      }
      // the hall at the top, on a stone base
      {
        const [x, y] = P(HALF + 13.6), [, yb] = P(HALF + 12.6), [hx, , hz] = P(HALF + 13.6);
        const base = Math.max(y, yb) + 0.3;
        props.add(new THREE.BoxGeometry(3.2, base - y + 1.2, 2.8), stone, x, (base + y - 1.2) / 2, hz, yaw);
        props.add(new THREE.BoxGeometry(2.3, 1.7, 1.9), 0x6e3b24, hx, base + 0.85, hz, yaw);
        props.add(new THREE.BoxGeometry(1.2, 1.1, 0.05), 0xd8c9a2, hx - ux * 0.96, base + 0.85, hz - uz * 0.96, yaw); // its doors
        props.add(gableRoof(2.3, 1.9, 0.45, 0.9), 0x3d4148, hx, base + 1.7, hz, yaw);
        props.add(new THREE.BoxGeometry(0.7, 0.45, 0.4), 0x5a3a22, hx - ux * 1.45, base + 0.22, hz - uz * 1.45, yaw); // offering box
      }
    }

    // A causeway's rock armour: four rough rows of boulders down each bank, the last at
    // the water's edge, kept off the street lights' poles.
    for (let i = i0; i < i1; i++) {
      if (regionW(i, 'causeway') < 0.99 || tunnelNear(i, 3)) continue;
      for (const side of [VAL, MTN]) for (let k = 0; k < 4; k++) {
        const h = (n) => hash(ch('rip' + n), i, k * 2 + (side > 0 ? 1 : 0));
        const off = HALF + 2.1 + k * 1.3 + (h(0) - 0.5) * 0.5, r = (k ? 0.6 : 0.5) + h(1) * (k ? 0.45 : 0.3);
        const [x, , z] = landPt(i, side, off, 0);
        if (lampSegs.some(([ax, az]) => Math.hypot(ax - x, az - z) < r + 0.5)) continue;
        props.add(GEO.rock, tone(COL.rock[Math.floor(h(3) * COL.rock.length)], 0.16), x, heightAt(i, side, off) + r * 0.15, z, h(2) * 6, new THREE.Vector3(r * 1.25, r * 0.8, r), (h(4) - 0.5) * 0.6);
      }
    }

    yield;
    // Trees: a row of sakura lining the valley side of the road, more down the slope,
    // cedars lower down and across the mountain above the cliffs, a few sakura among them.
    // No tree on a house's plot: its foot and its crown (radius r) kept clear of the
    // house, its terrace and garden front ("houses should not overlap with trees either").
    const treeHint = { i: i0 };
    function nearHouse(x, z, r) {
      const ni = nearest(x, z, treeHint).i;
      if (waterfallNear(ni, Math.ceil((4 + r) / DS))) return true; // (nor in a stream)
      const sh = shrineNear(ni, 14);
      if (sh) { // (nor on a shrine's steps, its hall or round its torii)
        const ex = sh.top[0] - sh.foot[0], ez = sh.top[1] - sh.foot[1], u = THREE.MathUtils.clamp(((x - sh.foot[0]) * ex + (z - sh.foot[1]) * ez) / (ex * ex + ez * ez), 0, 1.15);
        if (Math.hypot(x - sh.foot[0] - ex * u, z - sh.foot[1] - ez * u) < r + 3.2) return true;
      }
      for (const q of postAt) if (Math.hypot(q[0] - x, q[1] - z) < r + 1.4) return true; // (nor through a sign)
      for (const [ax, az, bx, bz] of lampSegs) { // nor through a street light, pole or arm
        const ex = bx - ax, ez = bz - az, u = THREE.MathUtils.clamp(((x - ax) * ex + (z - az) * ez) / (ex * ex + ez * ez), 0, 1);
        if (Math.hypot(x - ax - ex * u, z - az - ez * u) < r + 1.6) return true;
      }
      if (inTown(ni) && (path.cityOf(S(ni).st) || Math.abs(nearest(x, z, treeHint).d) < TOWN_WALL + 24)) return true; // (a town's plots: no trees; a city: none at all)
      for (let K = Math.round(ni / 300) - 1; K <= Math.round(ni / 300) + 1; K++) for (const sd of [VAL, MTN]) { // (nor on an old capital's pagoda or castle, out past the city's end)
        const l = oldLandmark(K, sd);
        if (l && Math.hypot(l.x - x, l.z - z) < l.R + r + 2) return true;
      }
      for (const side of [VAL, MTN]) for (const h of plotsNear(ni, side)) {
        const [lx, lz] = h.frame.local(x, z);
        if (h.town) { if (Math.abs(lx) < h.w / 2 + r && Math.abs(lz) < h.d / 2 + r) return true; continue; }
        const beside = hash(ch('onsen'), Math.round(h.i)) < 0.25 ? 4.5 : 3.2; // (and its bath, beside it)
        if (Math.abs(lx) < h.w / 2 + beside + r && lz > -h.d / 2 - 1.1 - r && lz < h.d / 2 + 3.1 + r) return true;
      }
      return false;
    }
    function sakura(x, y, z, own = false) {
      if (!own && nearHouse(x, z, 4)) return;
      props.anchor = [x, z];
      const s = (0.8 + rand() * 0.6) * 1.35;
      const lean = (rand() - 0.5) * 0.3;
      const yaw = rand() * Math.PI * 2;
      // Tilted about its foot, so the foot stays where it's planted.
      const hl = 1.3 * s;
      props.add(GEO.trunk, COL.trunk, x + Math.sin(yaw) * Math.sin(lean) * hl, y + Math.cos(lean) * hl, z + Math.cos(yaw) * Math.sin(lean) * hl, yaw, new THREE.Vector3(s, s, s), lean);
      const puffs = 3 + Math.floor(rand() * 3);
      for (let k = 0; k < puffs; k++) {
        const a = (k / puffs) * Math.PI * 2 + rand();
        const r = k === 0 ? 0 : 1.1 * s;
        const ps = s * (0.7 + rand() * 0.45);
        props.add(GEO.blossom, tone(pick(COL.sakura), 0.08).getHex(), x + Math.cos(a) * r, y + s * (2.9 + rand() * 0.9), z + Math.sin(a) * r, rand() * 6, new THREE.Vector3(ps, ps * 0.8, ps));
      }
      for (let k = 0; k < 7; k++) {
        const a = rand() * Math.PI * 2, r = rand() * 2.6 * s;
        const px = x + Math.cos(a) * r, pz = z + Math.sin(a) * r, py = y + 0.06;
        const q = 0.18 + rand() * 0.2;
        petals.tri([px, py, pz], [px + q, py, pz + q * 0.3], [px + q * 0.2, py, pz + q], tone(pick(COL.sakura), 0.1));
      }
      props.anchor = null;
    }
    function cedar(x, y, z) {
      if (nearHouse(x, z, 2.8)) return;
      const s = 0.8 + rand() * 0.7;
      const sc = new THREE.Vector3(s, s, s);
      props.add(GEO.trunk, COL.trunk, x, y + 1.3 * s, z, 0, sc);
      const green = tone(COL.cedar, 0.2).getHex();
      props.anchor = [x, z];
      GEO.cedar.forEach((cg, k) => props.add(cg, green, x, y + s * (3.4 + k * 1.7), z, rand() * 6, sc));
      props.anchor = null;
    }
    yield;
    // A bamboo grove (takebayashi): a cluster of tall green culms, leaning a little, their
    // feathery tops high over the road.
    const bambooZone = (i, side) => side === MTN && noise('bamboo', i, 45) > 0.15;
    function bamboo(x, y, z, n = 5) {
      if (nearHouse(x, z, 1.5)) return;
      props.anchor = [x, z];
      for (let q = 0; q < n; q++) {
        const bx = x + (rand() - 0.5) * 1.6, bz = z + (rand() - 0.5) * 1.6;
        const h = 8 + rand() * 4, lean = (rand() - 0.5) * 0.12, yaw = rand() * 6;
        const col = tone(pick([0x6f9a3e, 0x7ea845, 0x5f8a36]), 0.1).getHex();
        props.add(new THREE.CylinderGeometry(0.055, 0.075, h, 5), col, bx + Math.sin(yaw) * Math.sin(lean) * h / 2, y + h / 2, bz + Math.cos(yaw) * Math.sin(lean) * h / 2, yaw, null, lean);
        for (let m = 1; m < 4; m++) props.add(new THREE.CylinderGeometry(0.085, 0.085, 0.06, 5), 0x9fbf6a, bx + Math.sin(yaw) * Math.sin(lean) * h * m / 4, y + h * m / 4, bz + Math.cos(yaw) * Math.sin(lean) * h * m / 4); // nodes
        const tx = bx + Math.sin(yaw) * Math.sin(lean) * h, tz = bz + Math.cos(yaw) * Math.sin(lean) * h;
        for (let m = 0; m < 3; m++) { const q = 0.5 - m * 0.08; props.add(GEO.blossom, tone(0x8db650, 0.12).getHex(), tx + (rand() - 0.5) * 1.4, y + h - 0.6 - m * 1.3, tz + (rand() - 0.5) * 1.4, rand() * 6, new THREE.Vector3(q, q * 0.75, q)); }
      }
      props.anchor = null;
    }
    yield;
    // Broadleaf trees: tall, a wide crown; `lx, lz` leans the crown that far (m) over
    // toward the road.
    function broadleaf(x, y, z, lx, lz) {
      if (nearHouse(x, z, 2) || nearHouse(x + lx * 0.2, z + lz * 0.2, 4.5) || nearHouse(x + lx * 0.5, z + lz * 0.5, 4.5) || nearHouse(x + lx, z + lz, 4.5)) return;
      props.anchor = [x, z];
      const s = 0.9 + rand() * 0.5, tall = 2 + rand() * 0.6;
      const top = y + 2.6 * s * tall, green = pick(BROADLEAF);
      // A limb of the tree from a (bottom) to b (top), radius scaled by w.
      const limb = (a, b, w) => {
        const dx = b[0] - a[0], dy = b[1] - a[1], dz = b[2] - a[2], len = Math.hypot(dx, dy, dz);
        props.add(GEO.trunk, COL.trunk, (a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2, Math.atan2(dx, dz), new THREE.Vector3(w, len / 2.6, w), Math.atan2(Math.hypot(dx, dz), dy));
      };
      // The trunk stands up (barely leaning toward the light over the road); a bough or
      // two carries the crown out over the road.
      const fork = [x + lx * 0.08, y + 2.6 * s * tall * 0.62, z + lz * 0.08];
      limb([x, y, z], [fork[0], top - 0.5 * s, fork[2]], s);
      for (const f of [0.45, 0.8]) limb(fork, [x + lx * f, top - 0.3 * s + (rand() - 0.5) * 0.6, z + lz * f], s * 0.42);
      const puffs = 4 + Math.floor(rand() * 3);
      for (let k = 0; k < puffs; k++) {
        const a = (k / puffs) * Math.PI * 2 + rand(), r = k === 0 ? 0 : (1.3 + rand() * 0.7) * s;
        const ps = s * (0.95 + rand() * 0.5), f = 0.15 + rand() * 0.75;
        props.add(GEO.blossom, tone(green, 0.12).getHex(), x + lx * f + Math.cos(a) * r, top + (rand() - 0.2) * 1.4 * s, z + lz * f + Math.sin(a) * r, rand() * 6, new THREE.Vector3(ps * 1.2, ps * 0.75, ps * 1.2));
      }
      props.anchor = null;
    }
    yield;
    // Where a tree stands: the lowest ground across its foot (a metre or so), a little
    // under it, so on a slope no side of the trunk stands on air.
    const footY = (i, side, off, sink = 0.35) => Math.min(heightAt(i, side, off - 0.7), heightAt(i, side, off), heightAt(i, side, off + 0.7)) - sink;
    for (const side of [VAL, MTN]) {
      const open = (i) => !isCliff(i, side) && !tunnelNear(i, 4) && !(side === VAL && S(i).lay > 0) && regionW(i, 'town') === 0 && regionW(i, 'village') === 0 && quayW(i, side) === 0 && eng(i) <= 0.5; // (England plants its own: england.js)
      // Where the wood is thick (and at the road's edge), the trees close in overhead.
      const thick = (i) => regionW(i, 'forest') > 0.5 || noise(`canopy${side}`, i, 30) > 0.05;
      for (let i = i0 + ((4 - (i0 % 4)) % 4); i < i1; i += 4) {
        if (!open(i) || onHousePlot(i, side, limit(i, side) + 3)) continue;
        if (bambooZone(i, side)) { // a bamboo grove comes down to the road
          const off = limit(i, side) + 2 + rand() * 2, [x, , z] = landPt(i, side, off, 0);
          bamboo(x, footY(i, side, off), z, 4 + Math.floor(rand() * 3));
          continue;
        }
        if (thick(i)) {
          // A row of tall trees right by the rail, crowns reaching out over the road.
          for (const f of [0, 2]) {
            const off = limit(i, side) + (regionW(i, 'forest') > 0.5 ? 1.2 + rand() * 1.2 : 1.6 + rand() * 1.4); // (a forest track's: just behind its mound)
            const [x, , z] = landPt(i + f, side, off, 0);
            const reach = 2.4 + rand() * 2.2, h = S(i + f).h;
            broadleaf(x, footY(i + f, side, off), z, -Math.cos(h) * side * reach, Math.sin(h) * side * reach);
          }
          continue;
        }
        if (rand() < (side === VAL ? 0.4 : 0.55)) continue;
        const off = limit(i, side) + 2.2 + rand() * 1.5;
        const [x, , z] = landPt(i, side, off, 0);
        sakura(x, footY(i, side, off), z);
      }
      // Behind the first row: the wood itself.
      for (let n = 0; n < (side === VAL ? 34 : 46) * (regionW(i0 + C / 2, 'forest') > 0.5 ? 2.5 : 1); n++) {
        const i = i0 + Math.floor(rand() * C);
        if (tunnelNear(i, 2) || isCliff(i, side) || regionW(i, 'village') > 0 || (regionW(i, 'town') > 0 && side === VAL) || quayW(i, side) > 0 || eng(i) > 0) continue;
        const off = Math.max(limit(i, side) + 3.5, HALF + (side === VAL ? S(i).lay : 0) + 5) + rand() * (side === VAL ? 36 : 16);
        if (onHousePlot(i, side, off)) continue;
        const [x, , z] = landPt(i, side, off, 0);
        const y = footY(i, side, off, 0.45), q = rand();
        if (bambooZone(i, side) && q < 0.75) { bamboo(x, y, z); continue; }
        if (q < (thick(i) ? 0.5 : 0.15)) broadleaf(x, y, z, 0, 0);
        else if (q < 0.7) sakura(x, y, z);
        else cedar(x, y, z);
      }
    }
    yield;
    // Lower down the valley slope: cedars.
    for (let n = 0; n < 22; n++) {
      const i = i0 + Math.floor(rand() * C);
      if (isCliff(i, VAL) || regionW(i, 'village') > 0 || regionW(i, 'town') > 0 || quayW(i, VAL) > 0 || eng(i) > 0) continue;
      const off = HALF + 36 + rand() * 32; // on the slope, short of the beach (~80 m)
      const [x, , z] = landPt(i, VAL, off, 0);
      cedar(x, footY(i, VAL, off, 0.45), z);
    }
    yield;
    // Over a sea-side cliff: cedars across the headland.
    for (let n = 0; n < 40; n++) {
      const i = i0 + Math.floor(rand() * C);
      if (!isCliff(i, VAL) || tunnelNear(i, 2) || eng(i) > 0) continue;
      const off = HALF + S(i).lay + 21 + rand() * 80;
      const [x, , z] = landPt(i, VAL, off, 0);
      cedar(x, footY(i, VAL, off, 0.6), z);
    }
    for (let n = 0; n < 70; n++) {
      const i = i0 + Math.floor(rand() * C);
      const q = rand();
      const r = q < 0.4 ? -1 : q < 0.75 ? 0 : 1;
      const [x, y, z] = capPoint(i, r, 0.08 + rand() * 0.84);
      if (path.bridges.some((b) => i > b.a - 3 * S_CAP && i < b.b + 3 * S_CAP)) continue; // not over a bridge's valley
      if ((regionW(i, 'village') > 0 || regionW(i, 'port') > 0 || regionW(i, 'industry') > 0 || regionW(i, 'tea') > 0) && r < 1) continue; // (the plain is fields; a port's, paved; tea's, rows)
      if (regionW(i, 'causeway') > 0) continue; // (the sea)
      if (eng(i) > 0) continue; // (England's fells: open, no cedar)
      if (rand() < 0.15) sakura(x, y - 0.9, z);
      else cedar(x, y - 0.9, z);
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
    england.draw({ props, windows, anchored, rand }, i0, i1); // (England's: its own plan, england.js)
    yield;
    const storeGlass = [];
    for (let k = Math.floor(i0 / TOWN_GRID) - 1; k <= Math.ceil(i1 / TOWN_GRID) + 1; k++) {
      for (const side of [VAL, MTN]) {
        const t = townSite(k, side);
        if (t && t.i >= i0 && t.i < i1) townPlot(t);
      }
      yield;
      const b = k * TOWN_GRID;
      if (b >= i0 && b < i1 && overpassAt(k)) {
        // The deck 8 m up, square across the road and 80 m out each side (in pieces, so it
        // follows the land's rise; on past the edge of view): steel girders under it, a
        // blue-grey fascia, parapets with sound-barrier panels on top, lamps along it, the
        // route board on its fascia both ways, hammerhead piers with their drainpipes.
        const DY = 7.6, DECK = 0x9c9a94, PARA = 0xb9b6ae, FASCIA = 0x5c7a8a, GIRDER = 0x6d6f72, PANEL = 0xa9c1cf, POST = 0x6d7075;
        const oLo = -(helixAt(k, -1)?.o ?? 80), oHi = helixAt(k, 1)?.o ?? 80; // (it stops where a ramp takes over)
        for (let o = oLo; o < oHi; o += 10) {
          const o1 = Math.min(o + 10, oHi), A = pt(b, o, DY), B = pt(b, o1, DY);
          props.beam(A, B, 1.1, 9, DECK);
          for (const e of [-2.6, 0, 2.6]) props.beam(ptF(b + e / DS, o, DY - 0.75), ptF(b + e / DS, o1, DY - 0.75), 0.75, 0.45, GIRDER);
          for (const e of [-4.3, 4.3]) {
            props.beam(ptF(b + e / DS, o, DY + 1.1), ptF(b + e / DS, o1, DY + 1.1), 0.9, 0.3, PARA);
            props.beam(ptF(b + (e * 1.06) / DS, o, DY + 0.15), ptF(b + (e * 1.06) / DS, o1, DY + 0.15), 0.8, 0.1, FASCIA);
            props.beam(ptF(b + e / DS, o, DY + 2.0), ptF(b + e / DS, o1, DY + 2.0), 1.5, 0.08, PANEL);
            const [qx, , qz] = ptF(b + e / DS, o, 0);
            props.add(new THREE.BoxGeometry(0.16, 1.7, 0.16), POST, qx, DY + 2.85, qz, yawAt(b));        // a panel post
            props.add(new THREE.BoxGeometry(0.2, 0.1, 0.2), POST, qx, DY + 3.55, qz, yawAt(b));
          }
          if (Math.round(o / 10) % 2 === 0) for (const e of [-3.9, 3.9]) {                               // lamps, every 20 m
            const [lx, , lz] = ptF(b + e / DS, o + 5, 0), [hx, , hz] = ptF(b + (e * 0.8) / DS, o + 5, 0);
            props.add(new THREE.CylinderGeometry(0.07, 0.1, 4.2, 6), POST, lx, DY + 1.1 + 2.1, lz);
            props.add(new THREE.BoxGeometry(0.3, 0.14, 0.9), 0x4a4e53, hx, DY + 5.3, hz, yawAt(b));
            props.add(new THREE.BoxGeometry(0.24, 0.03, 0.7), 0xf2eedc, hx, DY + 5.22, hz, yawAt(b));
          }
        }
        {
          const [tx, tz] = tangent(b), y = yawAt(b);
          for (const s of [-1, 1]) {                                                    // the route board, facing each way
            const [x, , z] = ptF(b + (s * 4.62) / DS, 0, 0);
            props.add(new THREE.BoxGeometry(6.2, 2.4, 0.1), 0x3a3d42, x, DY + 0.5, z, y);
            addSign(xwaySign, 6, 2.25, x + tx * s * 0.07, DY + 0.5, z + tz * s * 0.07, s > 0 ? y : y + Math.PI);
          }
        }
        for (const o of [-72, -50, -28, -(TOWN_WALL + 1.4), TOWN_WALL + 1.4, 28, 50, 72]) {
          const [px, , pz] = pt(b, o, 0);
          if (o < oLo || o > oHi) continue; // (past where a ramp takes over)
          if (Math.abs(nearest(px, pz, { i: b }).d) < HALF + 1.5) continue; // (not in the road where it bends back under)
          const [tx, tz] = tangent(b);
          props.add(new THREE.BoxGeometry(1.6, DY + 4.8, 1.9), 0xa8a59e, px, (DY - 7.2) / 2, pz, yawAt(b));       // the column
          props.add(new THREE.BoxGeometry(2.0, 1.2, 9.4), DECK, px, DY - 0.6 - 0.75, pz, yawAt(b));             // its hammerhead
          props.add(new THREE.BoxGeometry(2.1, 0.18, 1.0), GIRDER, px, DY - 1.4 - 0.6, pz, yawAt(b));           // (its top step)
          props.add(new THREE.CylinderGeometry(0.08, 0.08, DY + 4, 6), POST, px + tx * 1.05, (DY - 4) / 2 - 1.2, pz + tz * 1.05); // a drainpipe
        }
        // the winding ramps off its ends: deck, parapets and piers around a tower
        for (const sd of [VAL, MTN]) {
          const hx = helixAt(k, sd);
          if (!hx) continue;
          const { C, e1, e2 } = hx, PHI = HTURNS * Math.PI * 2, N = 120; // (fine enough that the slabs read as one curve)
          const at = (f, r) => { const c = Math.cos(f), s = Math.sin(f); return [C[0] + r * (c * e1[0] + s * e2[0]), C[1] + r * (c * e1[1] + s * e2[1])]; };
          const yOf = (f) => DY - (DY - 0.4) * Math.min(f / PHI, 1);
          for (let q = 0; q < N; q++) {
            const f0 = (q / N) * PHI, f1 = ((q + 1) / N) * PHI, y0 = yOf(f0), y1 = yOf(f1);
            const [x0, z0] = at(f0, HR), [x1, z1] = at(f1, HR);
            props.beam([x0, y0, z0], [x1, y1, z1], 1.1, 9, 0x9c9a94);
            for (const e of [-4.3, 4.3]) { const [a0, b0] = at(f0, HR + e), [a1, b1] = at(f1, HR + e), [c0, d0] = at(f0, HR + e * 1.06), [c1, d1] = at(f1, HR + e * 1.06); props.beam([a0, y0 + 1.1, b0], [a1, y1 + 1.1, b1], 0.9, 0.3, PARA); props.beam([c0, y0 + 0.15, d0], [c1, y1 + 0.15, d1], 0.8, 0.1, FASCIA); }
            if (q % 10 === 5 && y0 > 2.5) props.add(new THREE.BoxGeometry(1.6, y0 + 6, 3.2), 0xa8a59e, x0, (y0 - 6) / 2, z0, Math.atan2(x1 - x0, z1 - z0));
          }
          // and out onto the street at the foot
          const [fx, fz] = at(PHI, HR), d0 = [Math.cos(PHI) * e2[0] - Math.sin(PHI) * e1[0], Math.cos(PHI) * e2[1] - Math.sin(PHI) * e1[1]];
          props.beam([fx, 0.4, fz], [fx + d0[0] * 6, 0.4, fz + d0[1] * 6], 1.1, 9, 0x9c9a94); // (short: within the ground kept clear)
          const tr = random(Math.floor(hash(ch('hlxB'), k, sd > 0 ? 1 : 0) * 4294967296) | 0), H = 3.1 * (9 + Math.floor(tr() * 8));
          facadeBox(14, H + 0.5, 14, tone([0xb9b4aa, 0x7d8288, 0xd8d2c4, 0xa9b4bc][Math.floor(tr() * 4)], 0.05).getHex(), C[0], (H - 0.5) / 2, C[1], Math.atan2(e2[0], e2[1]), 0.5);
        }
      }
    }
    yield;
    // A city fills in: more buildings wherever there's room (corners, the rows behind the
    // street front), each clear of every bit of road, the plots, the expressways and each other.
    const placed = [];
    for (const small of [false, true]) for (let j = i0; j < i1; j += 2) {
      if (regionW(j, 'town') < 0.99 || !path.cityOf(S(j).st) || tunnelNear(j, 3)) continue;
      for (const side of [VAL, MTN]) for (const off of small ? [TOWN_WALL + 4.5, TOWN_WALL + 11, TOWN_WALL + 18, TOWN_WALL + 26] : [TOWN_WALL + 7, TOWN_WALL + 16, TOWN_WALL + 25, TOWN_WALL + 36, TOWN_WALL + 48]) {
        const fr = random(Math.floor(hash(ch(small ? 'fillS' : 'fill'), j * 2 + (side > 0 ? 1 : 0), off) * 4294967296) | 0);
        const w = small ? 5.5 + fr() * 2.5 : 8 + fr() * 6, d = small ? 5.5 + fr() * 2.5 : 8 + fr() * 6, R = Math.hypot(w, d) / 2;
        const [x, , z] = pt(j, side * off, 0);
        let ok = !underDeck(x, z, Math.round(j / TOWN_GRID), 4.5 + R + 1) && placed.every((q) => Math.hypot(q[0] - x, q[1] - z) > q[2] + R + 0.8);
        for (let q = j - 60; q <= j + 60 && ok; q += 2) if (Math.hypot(S(q).x - x, S(q).z - z) < TOWN_WALL + R + 1) ok = false;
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
          props.add(new THREE.BoxGeometry(w, hi - lo + 0.5, d), 0x9d978c, x, (lo - 0.5 + hi) / 2, z, yaw);
          if (small || fr() < 0.5) oldBuilding('machiya', at, yaw, w, d, hi, fr);
          else oldBuilding('hall', at, yaw, w - 3.6, Math.min(d - 3.6, (w - 3.6) / 1.3), hi, fr);
          continue;
        }
        const floors = small ? 2 + Math.floor(fr() * 4) : fr() < 0.4 ? 2 + Math.floor(fr() * 3) : 5 + Math.floor(fr() * 10), FH = 3.1, H = floors * FH;
        const body = tone([0xb9b4aa, 0x9a9890, 0xd8d2c4, 0x7d8288, 0xc4b59a, 0x8f7f6c, 0xa9b4bc][Math.floor(fr() * 7)], 0.06).getHex();
        const bx = (bw, bh, bd, col, lx, y, lz) => { const [px, pz] = at(lx, lz); props.add(new THREE.BoxGeometry(bw, bh, bd), col, px, y, pz, yaw); };
        facadeBox(w, H + (hi - lo) + 0.5, d, body, x, (lo - 0.5 + hi + H) / 2, z, yaw, hi - lo + 0.5);
        const n = Math.max(2, Math.round(w / 2.4));
        for (let f = 1; f < floors; f++) for (let q = 0; q < n; q++) {
          const wx = -w / 2 + (w * (q + 0.5)) / n, wy = hi + f * FH + 1.5;
          if (fr() < 0.5) { const gg = new THREE.BoxGeometry(1.4, 1.5, 0.05); gg.rotateY(yaw); const [px, pz] = at(wx, d / 2 + 0.05); gg.translate(px, wy, pz); windows.push(anchored(gg, px, pz)); }
          else bx(1.4, 1.5, 0.06, 0x2c323a, wx, wy, d / 2 + 0.03);
        }
        bx(w + 0.1, 0.5, d + 0.1, new THREE.Color(body).multiplyScalar(0.8).getHex(), 0, hi + H + 0.25, 0);
        if (fr() < 0.55) roofBoard(at, yaw, 0, Math.min(w - 1, 8), hi + H + 0.5, d / 2 - 1.2, fr);
        else bx(1.6, 1.4, 1.6, 0xb9bcc0, (fr() - 0.5) * (w - 2), hi + H + 1.2, 0);
        if (floors >= 5 && fr() < 0.6) {
          const sx = (fr() < 0.5 ? -1 : 1) * (w / 2 - 0.7), sh = Math.min(H - 4, 4 + fr() * 7);
          bx(0.3, sh, 1.2, 0x3a3d42, sx, hi + 3.6 + sh / 2, d / 2 + 0.75);
          adSign(kanbanMat[Math.floor(fr() * kanbanMat.length)], 1.05, sh - 0.3, at, yaw, sx, hi + 3.6 + sh / 2, d / 2 + 0.75, true);
        }
      }
    }
    yield;
    // The city behind: towers on out over the land on both sides (up the hillside too, not
    // into the sea), so from its streets it's buildings all the way back, not hills.
    {
      const placedB = [];
      for (let j = i0; j < i1; j += 2) {
        if (regionW(j, 'town') < 0.99 || !path.cityOf(S(j).st)) continue;
        // (an old capital: its landmarks near here, everything else clear of them; each drawn
        // by the chunk its sample's in)
        const old = path.oldOf(S(j).st), lms = [];
        if (old) for (let K = Math.floor(j / 300) - 1; K <= Math.floor(j / 300) + 1; K++) for (const sd of [VAL, MTN]) {
          const l = oldLandmark(K, sd);
          if (!l) continue;
          lms.push(l);
          if (l.j !== j) continue;
          const at2 = (lx, lz) => [l.x + Math.cos(l.yaw) * lx + Math.sin(l.yaw) * lz, l.z - Math.sin(l.yaw) * lx + Math.cos(l.yaw) * lz];
          props.add(new THREE.BoxGeometry(l.w, l.hi - l.lo + 0.5, l.w), 0x9d978c, l.x, (l.lo - 0.5 + l.hi) / 2, l.z, l.yaw);
          oldBuilding(l.kind, at2, l.yaw, l.w, l.w, l.hi, random(Math.floor(hash(ch('oldLmR'), K, sd > 0 ? 1 : 0) * 4294967296) | 0));
        }
        for (const side of [VAL, MTN]) for (let off = 30; off < 260; off += 10) {
          const br = random(Math.floor(hash(ch('cityB'), j * 2 + (side > 0 ? 1 : 0), off) * 4294967296) | 0);
          const w = 9 + br() * 9, d = 9 + br() * 9, R = Math.hypot(w, d) / 2;
          const [x, , z] = landPt(j, side, off + (br() - 0.5) * 8, 0);
          let ok = [...placed, ...placedB].every((q) => Math.hypot(q[0] - x, q[1] - z) > q[2] + R + 0.8) && !underDeck(x, z, Math.round(j / TOWN_GRID), 4.5 + R + 1)
            && lms.every((l) => Math.hypot(l.x - x, l.z - z) > l.R + R + 1);
          for (let q = j - 120; q <= j + 120 && ok; q += 2) if (Math.hypot(S(q).x - x, S(q).z - z) < TOWN_WALL + 12 + R) ok = false;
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
            const at2 = (lx, lz) => [x + Math.cos(yaw) * lx + Math.sin(yaw) * lz, z - Math.sin(yaw) * lx + Math.cos(yaw) * lz];
            props.add(new THREE.BoxGeometry(w, hi - lo + 0.5, d), 0x9d978c, x, (lo - 0.5 + hi) / 2, z, yaw);
            if (br() < 0.45) oldBuilding('hall', at2, yaw, w - 3.6, Math.min(d - 3.6, (w - 3.6) / 1.3), hi, br, off > 90);
            else oldBuilding('machiya', at2, yaw, w, d, hi, br, off > 90);
            continue;
          }
          // now and then a little park instead: a lawn behind a low kerb and a few sakura
          if (off < 130 && hash(ch('park'), Math.floor(j / 24), side > 0 ? 1 : 0) < 0.25) {
            props.add(new THREE.BoxGeometry(w + 1, 0.4, d + 1), 0x8f8b84, x, hi + 0.2, z, yaw);
            props.add(new THREE.BoxGeometry(w, 0.42, d), tone(0x6f9b3d, 0.08).getHex(), x, hi + 0.21, z, yaw);
            for (let t = 2 + Math.floor(br() * 3); t > 0; t--) {
              const lx = (br() - 0.5) * (w - 4), lz = (br() - 0.5) * (d - 4);
              sakura(x + Math.cos(yaw) * lx + Math.sin(yaw) * lz, hi + 0.4, z - Math.sin(yaw) * lx + Math.cos(yaw) * lz, true);
            }
            continue;
          }
          const H = (br() < 0.35 ? 8 + br() * 10 : 18 + br() * 45) + (side === MTN ? Math.min(25, (hi - lo) * 0.6) : 0);
          // About half the tall ones a modelled tower, fitted to the plot (a little stretched
          // up or down towards H), sunk to the plot's low corner like the blocks.
          if (H > 18 && BUILDINGS.length && br() < 0.5) {
            const b = BUILDINGS[Math.floor(br() * BUILDINGS.length)];
            const s = Math.min(w / b.size.x, d / b.size.z), sy = Math.min(s * 1.3, Math.max(s * 0.8, (H + hi - lo) / b.size.y));
            for (const p of b.parts) props.add(p.geo, tone(p.colour, 0.04).getHex(), x, lo - 0.5, z, yaw, new THREE.Vector3(s, sy, s));
            continue;
          }
          const body = tone([0xb9b4aa, 0x9a9890, 0xd8d2c4, 0x7d8288, 0xc4b59a, 0xa9b4bc, 0x8c95a0][Math.floor(br() * 7)], 0.06).getHex();
          facadeBox(w, H + (hi - lo) + 1, d, body, x, lo - 1 + (H + hi - lo + 1) / 2, z, yaw, hi - lo + 1, towers, 16, 12.4);
          if (br() < 0.3) roofBoard((lx, lz) => [x + Math.cos(yaw) * lx + Math.sin(yaw) * lz, z - Math.sin(yaw) * lx + Math.cos(yaw) * lz], yaw, 0, Math.min(w - 2, 10), hi + H, d / 2 - 1.5, br);
        }
      }
    }
    yield;
    // A city's pavements: raised 15 cm behind a kerb, from just off the road's edge to the
    // wall line, both sides, wherever the city runs (not on its bridges or into a tunnel).
    {
      const pos = [], uvs = [], KERB = HALF + 0.35, TOP = 0.15;
      const on = (j) => regionW(j, 'town') > 0.99 && path.cityOf(S(j).st) && !tunnelNear(j, 2);
      for (let j = i0; j < i1; j++) {
        if (!on(j) || !on(j + 1)) continue;
        for (const side of [VAL, MTN]) {
          const v0 = (j * DS) / 2, v1 = ((j + 1) * DS) / 2;
          const quad = (a, b, c, d, ua, ub) => { // a, b at j; c, d at j + 1
            const t = side > 0 ? [a, c, b, b, c, d] : [a, b, c, b, d, c];
            const tu = side > 0 ? [[ua, v0], [ua, v1], [ub, v0], [ub, v0], [ua, v1], [ub, v1]] : [[ua, v0], [ub, v0], [ua, v1], [ub, v0], [ub, v1], [ua, v1]];
            t.forEach((q) => pos.push(...q)); tu.forEach((q) => uvs.push(...q));
          };
          // the top, kerb to wall; the kerb's face down to the road
          quad(pt(j, side * KERB, TOP), pt(j, side * TOWN_WALL, TOP), pt(j + 1, side * KERB, TOP), pt(j + 1, side * TOWN_WALL, TOP), 0.05, 1);
          quad(pt(j, side * KERB, -0.05), pt(j, side * KERB, TOP), pt(j + 1, side * KERB, -0.05), pt(j + 1, side * KERB, TOP), 0, 0.04);
        }
      }
      if (pos.length) {
        const gw = new THREE.BufferGeometry();
        gw.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
        gw.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
        gw.computeVertexNormals();
        const m = new THREE.Mesh(gw, walkMat);
        m.receiveShadow = true;
        g.add(m);
      }
    }
    if (storeGlass.length) { const m = new THREE.Mesh(mergeGeometries(storeGlass), storeGlowMat); m.userData.keepNormals = true; g.add(m); }
    yield;
    // The rice paddies' ridges (aze), across the fields every few metres, round the houses.
    for (let i = i0 + ((6 - (i0 % 6)) % 6); i < i1; i += 6) {
      if (!inVillage(i) || tunnelNear(i, 3) || railNear(i, 12)) continue;
      for (const side of [VAL, MTN]) {
        let from = null;
        const reach = side === VAL ? 92 : 19;
        for (let o = limit(i, side) + 1.6; o <= HALF + reach + 0.01; o += 2.5) {
          const free = !onHousePlot(i, side, o) && !waterfallNear(i, 3);
          if (free && from === null) from = o;
          if ((!free || o + 2.5 > HALF + reach) && from !== null) {
            const to = free ? o : o - 2.5;
            if (to - from > 2) {
              const a = landPt(i, side, from, heightAt(i, side, from) + 0.02), b = landPt(i, side, to, heightAt(i, side, to) + 0.02);
              props.beam(a, b, 0.22, 0.4, tone(0x6d6440, 0.1).getHex());
            }
            from = null;
          }
        }
      }
    }
    // ---- a level crossing: the line across the paddies, between two tunnel portals ----
    // (the gates, lamps and trains: railway.js)
    for (let k = Math.floor(i0 / RAIL_GRID); k <= Math.floor((i1 - 1) / RAIL_GRID); k++) {
      const s = railSite(k);
      if (!s || s.i < i0 || s.i >= i1) continue;
      const P = s.P, yaw = Math.atan2(s.nx, s.nz);
      const R = (off, y, t = 0) => [s.x + s.nx * off + s.tx * t, y, s.z + s.nz * off + s.tz * t];
      const BALLAST = 0x8b867d, SLEEPER = 0x9c9890, STEEL = 0x5f5c58, CONC = 0xa7a49c, DARK = 0x3b3e41;
      // (in 3 m pieces: lift raises only a piece's ends, so one long beam would hang off the road's dips and crests)
      const line = (o0, o1, y, t, h, w, col) => { const n = Math.ceil(Math.abs(o1 - o0) / 3); for (let q = 0; q < n; q++) props.beam(R(o0 + (o1 - o0) * q / n, y, t), R(o0 + (o1 - o0) * (q + 1) / n, y, t), h, w, col); };
      for (const sd of [VAL, MTN]) {
        // the ballast bank (its top just under the sleepers) out from the road's edge to the tunnel, sleepers and the rails on it
        line(sd * HALF, sd * (P + 10), -1.1, 0, 0.98, 3.2, BALLAST);
        for (let o = HALF + 0.3; o < P + 10; o += 0.62) props.add(new THREE.BoxGeometry(2.0, 0.14, 0.22), SLEEPER, ...R(sd * o, -0.07), yaw);
        // the portal: two piers and a lintel round the opening, the concrete tube behind it
        // (dark inside, a black end wall the train runs on through), and the hill over all of it
        const at = (off, y, t = 0) => R(sd * off, y, t);
        for (const t of [-2.7, 2.7]) props.add(new THREE.BoxGeometry(1.2, 5.8, 1.0), CONC, ...at(P, 2.6, t), yaw);
        props.add(new THREE.BoxGeometry(6.6, 1.1, 1.0), CONC, ...at(P, 5.0, 0), yaw);
        props.add(new THREE.BoxGeometry(7.4, 0.35, 1.3), CONC, ...at(P, 5.7, 0), yaw);
        for (const t of [-2.45, 2.45]) props.add(new THREE.BoxGeometry(0.5, 5.0, 10), DARK, ...at(P + 5.3, 2.0, t), yaw);
        props.add(new THREE.BoxGeometry(5.4, 0.5, 10), DARK, ...at(P + 5.3, 4.65, 0), yaw);
        // (the hill's earth over the tube where it comes out of the dome by the portal)
        for (const t of [-3.05, 3.05]) props.add(new THREE.BoxGeometry(0.8, 5.6, 9.4), 0x55703f, ...at(P + 5.6, 2.2, t), yaw);
        props.add(new THREE.BoxGeometry(6.9, 0.8, 9.4), 0x55703f, ...at(P + 5.6, 5.0, 0), yaw);
        props.add(new THREE.BoxGeometry(4.6, 5.2, 0.3), 0x08090a, ...at(P + 10.3, 2.0, 0), yaw);
        const dome = new THREE.SphereGeometry(1, 16, 7, 0, Math.PI * 2, 0, Math.PI / 2);
        props.add(dome, 0x55703f, ...at(P + 20, -0.6, 0), yaw, new THREE.Vector3(17, 10.5, 18.5));
        for (let n = 0; n < 7; n++) { // cedars up the hill
          const u = (rand() - 0.5) * 1.3, v = rand() * 0.75, h = 1 - u * u - v * v;
          if (h < 0.15) continue;
          const [x, , z] = at(P + 20 + v * 18.5 * (rand() < 0.4 ? -0.3 : 1), 0, u * 17);
          cedar(x, -0.6 + 10.5 * Math.sqrt(h) - 0.8, z);
        }
      }
      // the rails, right through (flush with the road across it), and the crossing's
      // panels between them, with a stop line before it in each direction
      for (const t of [-0.535, 0.535]) line(-(P + 10), P + 10, -0.02, t, 0.09, 0.07, STEEL);
      // (flat planes just over the asphalt at 0.02 and its paint at 0.028: any lower and they flicker through it)
      // (each corner goes with the ground under it, as a beam's do: added whole, a 9 m panel stays level
      // where the road tilts across it, half sunk in the asphalt and half standing out of it)
      const flat = (w, d, col, off, y, t = 0) => {
        props.add(new THREE.PlaneGeometry(w, d).rotateX(-Math.PI / 2), col, ...R(off, y, t), yaw);
        const g = props.list.at(-1), p = g.attributes.position, an = g.attributes.anchor;
        for (let q = 0; q < p.count; q++) an.setXY(q, p.getX(q), p.getZ(q));
      };
      flat(2.3, 2 * HALF, 0x5d5b56, 0, 0.034);
      for (const sd of [VAL, MTN]) flat(0.45, HALF - 0.5, 0xf2f0ea, sd * HALF / 2, 0.032, -sd * 6.5);
    }
    // ---- an industrial bay: the boundary walls, a pipe rack, and the plants behind ----
    const CONC = 0xa9a7a0, STEEL = 0x9da3a8, RAIL = 0xd8b23a;
    for (let i = i0; i < i1; i += 2) {
      if (regionW(i, 'industry') < 0.99 || tunnelNear(i, 3)) continue;
      for (const side of [VAL, MTN]) { // a plain concrete wall, a pilaster every 8 m
        const off = HALF + 3.6, a = landPt(i, side, off, heightAt(i, side, off)), b = landPt(i + 2, side, off, heightAt(i + 2, side, off));
        props.beam(a, b, 2.6, 0.22, tone(CONC, 0.04).getHex());
        if (i % 4 === 0) props.beam([a[0], a[1], a[2]], [a[0], a[1] + 2.8, a[2] + 0.001], 0.5, 0.5, CONC);
      }
      if (i % 6 === 0) { // the pipe rack behind the sea-side wall: a bent every 12 m, three pipes along
        const y = heightAt(i, VAL, HALF + 6), p0 = landPt(i, VAL, HALF + 5.2, y), p1 = landPt(i, VAL, HALF + 7.4, y);
        props.beam(p0, [p0[0], y + 6, p0[2] + 0.001], 0.3, 0.3, STEEL);
        props.beam(p1, [p1[0], y + 6, p1[2] + 0.001], 0.3, 0.3, STEEL);
        props.beam([p0[0], y + 5.7, p0[2]], [p1[0], y + 5.7, p1[2]], 0.3, 0.3, STEEL);
        [[5.5, 0x9da3a8], [6.3, 0xc4a24a], [7.1, 0xdcdcd6]].forEach(([o, col]) => {
          const q0 = landPt(i, VAL, HALF + o, y + 6), q1 = landPt(i + 6, VAL, HALF + o, heightAt(i + 6, VAL, HALF + 6) + 6);
          props.beam(q0, q1, 0.45, 0.45, col);
        });
      }
    }
    for (let k = Math.floor(i0 / IND_GRID) - 1; k <= Math.ceil(i1 / IND_GRID) + 1; k++) for (const side of [VAL, MTN]) for (const row of [0, 1]) {
      const t = industrySite(k, side, row);
      if (!t || t.i < i0 || t.i >= i1) continue;
      const rr = random(Math.floor(hash(ch('indR'), k, (side > 0 ? 1 : 0) + row * 2) * 4294967296) | 0);
      const { x, z, yaw, L, D, H, y0 } = t, c = Math.cos(yaw), sn = Math.sin(yaw);
      const at = (lx, lz) => [x + c * lx + sn * lz, z - sn * lx + c * lz];
      const add = (geo, col, lx, y, lz, sc = null) => { const [px, pz] = at(lx, lz); props.add(geo, col, px, y0 + y, pz, yaw, sc); };
      const bm = (l0, y0_, z0, l1, y1, z1, hh, ww, col) => { const [ax, az] = at(l0, z0), [bx, bz] = at(l1, z1); props.beam([ax, y0 + y0_, az], [bx, y0 + y1, bz], hh, ww, col); };
      const light = (w, hh, d, lx, y, lz) => { const gg = new THREE.BoxGeometry(w, hh, d); gg.rotateY(yaw); const [px, pz] = at(lx, lz); gg.translate(px, y0 + y, pz); windows.push(gg); };
      const toRoad = -side; // (local x toward the road)
      const white = [0xe6e3da, 0xdcdcd4, 0xe8e0cc][Math.floor(rr() * 3)];
      props.anchor = [x, z];
      if (t.kind === 'tank') { // a storage tank: shell, low cone roof, a band, rail round the top, a stair up its side
        const r = D / 2 - 0.5;
        add(new THREE.CylinderGeometry(r, r, H, 18), white, 0, H / 2, 0);
        add(new THREE.CylinderGeometry(r * 0.12, r, r * 0.16, 18), tone(white, 0.1).multiplyScalar(0.85).getHex(), 0, H + r * 0.08, 0);
        add(new THREE.CylinderGeometry(r + 0.04, r + 0.04, 1.4, 18), [0x3f6fa8, 0xd0702a, 0x3f6fa8][Math.floor(rr() * 3)], 0, H * 0.62, 0);
        add(new THREE.CylinderGeometry(r + 0.1, r + 0.1, 0.9, 18, 1, true), RAIL, 0, H + 0.45, 0);
        bm(toRoad * (r + 0.7), 0, -r * 0.8, toRoad * (r + 0.7), H, r * 0.8, 0.3, 0.9, 0x8d939a);
        for (let q = 0; q < 4; q++) { const an = (q / 4) * Math.PI * 2 + rr(); light(0.45, 0.3, 0.45, Math.cos(an) * r, H + 1, Math.sin(an) * r); }
        add(new THREE.BoxGeometry(D + 1, 0.8, L + 1), CONC, 0, 0.4, 0); // its bund
      } else if (t.kind === 'column') { // process columns in a steel frame, a lit platform every 6 m
        add(new THREE.BoxGeometry(14, 1, 14), CONC, 0, 0.5, 0);
        [[-3, -3, 1.2, 1], [3, -2, 1.6, 0.8], [-1, 4, 1, 0.65]].forEach(([lx, lz, r, f]) => {
          add(new THREE.CylinderGeometry(r, r, H * f, 12), white, lx, 1 + (H * f) / 2, lz);
          add(new THREE.CylinderGeometry(r * 0.3, r, r * 0.6, 12), white, lx, 1 + H * f + r * 0.3, lz);
        });
        const top = H * 0.8;
        for (const [lx, lz] of [[-5, -5], [5, -5], [5, 5], [-5, 5]]) bm(lx, 1, lz, lx, top, lz + 0.001, 0.35, 0.35, STEEL);
        for (let y = 7; y <= top; y += 6) {
          add(new THREE.BoxGeometry(10.4, 0.25, 10.4), 0x7b8086, 0, y, 0);
          for (const [l0, z0, l1, z1] of [[-5.2, -5.2, 5.2, -5.2], [5.2, -5.2, 5.2, 5.2], [5.2, 5.2, -5.2, 5.2], [-5.2, 5.2, -5.2, -5.2]]) bm(l0, y + 0.9, z0, l1, y + 0.9, z1, 0.08, 0.08, RAIL);
          for (const [lx, lz] of [[-5.2, -4], [-5.2, 4], [5.2, -4], [5.2, 4], [0, 5.2], [0, -5.2]]) light(0.4, 0.3, 0.4, lx, y + 1.6, lz);
        }
        bm(4.6, 1, 0, 4.6, H * 0.9, 0.001, 0.4, 0.4, 0xc4a24a);
      } else if (t.kind === 'plant') { // a plant hall: a lit window band on the road side, a roller door, roof units and a short stack
        add(new THREE.BoxGeometry(D, H, L), tone(0xbfc2bd, 0.06).getHex(), 0, H / 2, 0);
        add(new THREE.BoxGeometry(D + 0.4, 0.5, L + 0.4), 0x5e6f80, 0, H + 0.25, 0);
        for (const f of [0.35, 0.72]) light(0.06, 0.9, L * 0.8, toRoad * (D / 2 + 0.04), H * f, 0);
        for (let lz = -L / 2 + 2; lz < L / 2; lz += 6) for (const sx of [-1, 1]) light(0.4, 0.3, 0.4, sx * (D / 2 + 0.2), H + 0.6, lz); // (lamps along the roof's edges)
        add(new THREE.BoxGeometry(0.12, 4.5, 6), 0x8d939a, toRoad * (D / 2 + 0.06), 2.25, -L * 0.28);
        for (let q = 0; q < 3; q++) add(new THREE.BoxGeometry(2.5, 1.4, 3), 0x9aa0a6, (rr() - 0.5) * (D - 4), H + 1.2, (rr() - 0.5) * (L - 5));
        const sz = (rr() - 0.5) * (L - 6);
        add(new THREE.CylinderGeometry(0.7, 0.9, 10, 10), STEEL, 0, H + 5, sz);
        light(0.3, 0.3, 0.3, toRoad * 0.9, H + 9.6, sz);
      } else if (t.kind === 'sphere') { // a gas sphere on legs, a stair up to its top
        const r = D / 2 - 0.8, cy = H - r;
        add(new THREE.SphereGeometry(r, 14, 10), white, 0, cy, 0);
        for (let q = 0; q < 8; q++) { const a = (q / 8) * Math.PI * 2; add(new THREE.CylinderGeometry(0.3, 0.3, cy, 6), STEEL, Math.cos(a) * r * 0.85, cy / 2, Math.sin(a) * r * 0.85); }
        add(new THREE.CylinderGeometry(r + 0.06, r + 0.06, 1.2, 14), [0x3f6fa8, 0xd0702a][Math.floor(rr() * 2)], 0, cy, 0);
        bm(toRoad * (r + 1.2), 0, -r, toRoad * (r + 1.2), cy, r * 0.2, 0.3, 0.9, 0x8d939a);
        light(0.5, 0.3, 0.5, 0, H + 0.3, 0);
      } else if (t.kind === 'stack') { // a tall stack: red and white bands at the top, a red light, a plume
        const rad = (y) => 2.4 - 1.1 * (y / H);
        add(new THREE.BoxGeometry(6, 2, 6), CONC, 0, 1, 0);
        add(new THREE.CylinderGeometry(rad(H), rad(0), H, 12), 0xe8e7e2, 0, H / 2, 0);
        for (const [f0, f1] of [[0.76, 0.84], [0.92, 1]]) add(new THREE.CylinderGeometry(rad(H * f1) + 0.06, rad(H * f0) + 0.06, H * (f1 - f0), 12), 0xc8372d, 0, H * (f0 + f1) / 2, 0);
        light(0.5, 0.5, 0.5, toRoad * (rad(H * 0.96) + 0.25), H * 0.96, 0);
        const dx = rr() < 0.5 ? -1 : 1;
        for (let q = 0; q < 4; q++) add(new THREE.IcosahedronGeometry(2.2 + q * 1.1, 0), 0xf2f2ee, dx * q * 2.2, H + 2 + q * 3.4, q * 0.8);
      } else { // a flare tower: a tapering lattice, the flame at the tip
        for (const [sx, sz] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) bm(sx * 2.2, 0, sz * 2.2, sx * 0.6, H, sz * 0.6, 0.25, 0.25, 0xb8463a);
        for (let y = 6; y < H; y += 6) {
          const w = 2.2 - 1.6 * (y / H);
          for (const [l0, z0, l1, z1] of [[-w, -w, w, -w], [w, -w, w, w], [w, w, -w, w], [-w, w, -w, -w]]) bm(l0, y, z0, l1, y, z1, 0.15, 0.15, 0xb8463a);
        }
        add(new THREE.CylinderGeometry(0.4, 0.5, 3, 8), STEEL, 0, H + 1.5, 0);
        const fl = new THREE.ConeGeometry(1.1, 4.5, 7); fl.rotateY(yaw); const [fx, fz] = at(0, 0); fl.translate(fx, y0 + H + 5.2, fz); windows.push(fl);
      }
      props.anchor = null;
    }
    // ---- tea terraces: rows of tea along the slope, soil between, a frost fan here and there ----
    // A row (a kamaboko hedge, clipped round on top): a rounded-box section swept from a to b,
    // lumpy along its top, the new leaves lighter on the crown, closed at both ends. Deep
    // blue-greens: tea is evergreen, and the season shader turns only leafy greens.
    const TEA_ARC = [0, 0.2, 0.4, 0.6, 0.8, 1], TEA_W = 1.25, TEA_H = 1.05, TEA_N = 6;
    const teaRow = (a, b, key) => {
      const ux = b[0] - a[0], uz = b[2] - a[2], L = Math.hypot(ux, uz), vx = uz / L, vz = -ux / L;
      const P = [];
      for (let n = 0; n <= TEA_N; n++) {
        const f = n / TEA_N, row = [];
        for (let k = 0; k < TEA_ARC.length; k++) {
          const th = Math.PI * TEA_ARC[k], c = Math.cos(th), sn = Math.sin(th);
          const sx = Math.sign(c) * Math.abs(c) ** 0.65, sy = sn ** 0.5;
          const r = n === 0 || n === TEA_N ? 1 : 1 + (hash(ch('teaLump'), key, n * 8 + k) - 0.5) * 0.3 + (n % 2 ? 0.08 : -0.06) * sn; // (bush by bush; the ends kept, so rows meet)
          row.push([a[0] + ux * f + vx * sx * TEA_W / 2 * r, a[1] + (b[1] - a[1]) * f - 0.25 + sy * TEA_H * r, a[2] + uz * f + vz * sx * TEA_W / 2 * r]);
        }
        P.push(row);
      }
      const pos = [], col = [], cc = new THREE.Color();
      const tri = (p, q, r, hex) => { pos.push(...p, ...q, ...r); cc.setHex(hex); for (let t = 0; t < 3; t++) col.push(cc.r, cc.g, cc.b); };
      const crown = new THREE.Color(0x5a7e7a), flank = tone(0x2e504a, 0.08), end = 0x284540;
      for (let n = 0; n < TEA_N; n++) for (let k = 0; k < TEA_ARC.length - 1; k++) {
        const top = k > 0 && k < TEA_ARC.length - 2, hex = (top ? crown.clone().multiplyScalar(0.86 + 0.28 * hash(ch('teaFlush'), key, n * 8 + k)) : flank).getHex(); // (the new leaves patchy on the crown)
        tri(P[n][k], P[n][k + 1], P[n + 1][k + 1], hex); tri(P[n][k], P[n + 1][k + 1], P[n + 1][k], hex);
      }
      for (const [n, flip] of [[0, true], [TEA_N, false]]) for (let k = 1; k < TEA_ARC.length - 1; k++) { // the ends: a fan
        const A = P[n][0], B = P[n][k], C = P[n][k + 1];
        flip ? tri(A, C, B, end) : tri(A, B, C, end);
      }
      const gg = new THREE.BufferGeometry();
      gg.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
      gg.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
      const an = new Float32Array(pos.length / 3 * 2);
      for (let v = 0; v < pos.length / 3; v++) { an[v * 2] = pos[v * 3]; an[v * 2 + 1] = pos[v * 3 + 2]; } // (each vertex with the ground under it, like a beam)
      gg.setAttribute('anchor', new THREE.BufferAttribute(an, 2));
      gg.computeVertexNormals();
      props.list.push(gg);
    };
    for (const side of [VAL, MTN]) {
      const far = side === VAL ? 48 : 18.5;
      for (let i = i0 - (i0 % 4 + 4) % 4; i < i1; i += 4) {
        if (regionW(i, 'tea') < 0.99 || regionW(i + 4, 'tea') < 0.99 || tunnelNear(i, 4) || isCliff(i, side)) continue;
        for (let n = 0, off = HALF + 3.2; off < HALF + far; n++, off += 1.9) {
          if (hash(ch('teaGap'), Math.floor(i / 20), n * 2 + (side > 0 ? 1 : 0)) < 0.08) continue; // (a path across now and then)
          const a = landPt(i, side, off, heightAt(i, side, off)), b = landPt(i + 4, side, off, heightAt(i + 4, side, off));
          teaRow(a, b, i * 64 + n * 2 + (side > 0 ? 1 : 0));
        }
        if (hash(ch('teaFan'), i, side > 0 ? 1 : 0) < 0.3) { // a frost fan on its pole, over a gap between two rows
          const off = HALF + 4.15 + 1.9 * Math.floor(hash(ch('teaFanO'), i, side > 0 ? 1 : 0) * ((far - 4) / 1.9)), y = heightAt(i, side, off);
          const [fx, , fz] = landPt(i, side, off, 0), [tx, tz] = tangent(i);
          props.add(new THREE.CylinderGeometry(0.07, 0.09, 6.5, 6), 0xc9ccd0, fx, y + 3.25, fz);
          props.add(new THREE.BoxGeometry(0.35, 0.35, 0.7), 0xdedfe0, fx, y + 6.6, fz, Math.atan2(tx, tz) + 0.6);
          const fan = new THREE.CylinderGeometry(0.55, 0.55, 0.06, 10); fan.rotateX(Math.PI / 2);
          props.add(fan, 0x8a8f94, fx + tx * 0.4, y + 6.6, fz + tz * 0.4, Math.atan2(tx, tz) + 0.6, null, -0.35);
        }
      }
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
    // A building's body in the facade texture, its tiles a floor high from `floor0` (the
    // height of the ground floor's floor above the box's bottom).
    function facadeBox(w, h, d, color, x, y, z, yaw, floor0 = 0, list = facades, pw = 4, ph = 3.1) {
      const g0 = new THREE.BoxGeometry(w, h, d), uv = g0.attributes.uv;
      const dims = [[d, h], [d, h], [w, d], [w, d], [w, h], [w, h]];
      for (let f = 0; f < 6; f++) for (let q = 0; q < 4; q++) { const n = f * 4 + q; uv.setXY(n, (uv.getX(n) * dims[f][0]) / pw, f === 2 || f === 3 ? (uv.getY(n) * dims[f][1]) / pw : (uv.getY(n) * dims[f][1] - floor0) / ph); }
      const g1 = g0.toNonIndexed();
      g1.rotateY(yaw);
      g1.translate(x, y, z);
      const c = new THREE.Color(color), arr = new Float32Array(g1.attributes.position.count * 3);
      for (let q = 0; q < arr.length; q += 3) { arr[q] = c.r; arr[q + 1] = c.g; arr[q + 2] = c.b; }
      g1.setAttribute('color', new THREE.BufferAttribute(arr, 3));
      list.push(g1);
    }
    yield;
    // An ad face on a frame: facing the road (or, side on, both ways along it).
    function adSign(mat, w, h, at, yaw, lx, y, lz, sideOn = false) {
      for (const f of sideOn ? [-1, 1] : [0]) {
        const m = new THREE.Mesh(GEO.sign, mat);
        m.scale.set(w, h, 1);
        const [x, z] = at(lx + f * 0.17, lz + (sideOn ? 0 : 0.08));
        m.position.set(x, y, z);
        m.rotation.y = yaw + f * Math.PI / 2;
        signs.add(m);
      }
    }
    yield;
    // A billboard up on a roof: its steel frame and legs, the ad facing the road.
    function roofBoard(at, yaw, lx, w, y, lz, rr) {
      const h = Math.min(3.2, w * 0.38), box = (bw, bh, bd, col, bx, by, bz) => { const [x, z] = at(bx, bz); props.add(new THREE.BoxGeometry(bw, bh, bd), col, x, by, z, yaw); };
      box(w + 0.3, h + 0.3, 0.2, 0x3a3d42, lx, y + 1.2 + h / 2, lz - 0.12);
      for (const sx of [-w / 3, w / 3]) box(0.16, 1.4, 0.16, 0x4a4d52, lx + sx, y + 0.6, lz - 0.3);
      adSign(billboardMat[Math.floor(rr() * billboardMat.length)], w, h, at, yaw, lx, y + 1.2 + h / 2, lz);
    }
    yield;
    // The old capital (古都, design/zones/oldcap.md): a building in a local frame (at: local →
    // world [x, z], its +z toward the road) on ground y0, w across and d deep.
    //   machiya: a wooden townhouse, lattice below, a low ochre floor above, tiled roofs
    //   hall:    a palace hall on a stone platform, columns, a hip-and-gable roof, gold ridge ends
    //   pagoda:  five storeys of dark wood under near-equal roofs, a bronze spire
    //   castle:  a white keep of four storeys on its sloping stone base
    // far: the silhouette and its colours only (out behind the street). Returns the top.
    function oldBuilding(kind, at, yaw, w, d, y0, rr, far = false) {
      const box = (bw, bh, bd, col, lx, y, lz, tilt = 0) => { const [x, z] = at(lx, lz); props.add(new THREE.BoxGeometry(bw, bh, bd), col, x, y, z, yaw, null, tilt); };
      const roof = (fn, rw, rd, o, rh, col, y, lz = 0, ry = 0) => { const [x, z] = at(0, lz); props.add(fn(rw, rd, o, rh), col, x, y, z, yaw + ry); };
      const lit = (bw, bh, lx, y, lz) => { const gg = new THREE.BoxGeometry(bw, bh, 0.05); gg.rotateY(yaw); const [x, z] = at(lx, lz); gg.translate(x, y, z); windows.push(gg); };
      const post = (r, h, c, lx, y, lz) => { const [x, z] = at(lx, lz); props.add(new THREE.CylinderGeometry(r, r, h, 8), c, x, y, z); };
      const PLASTER = 0xf1ece0, OCHRE = 0xd9c79a, DARK = 0x2b2119, VERM = COL.torii, GOLD = 0xd4a52a, STONE = 0x9d978c;
      const tiles = tone([0x7c8288, 0x3e4858, 0x568a94][Math.floor(rr() * 3)], 0.05).getHex(), ridgeC = new THREE.Color(tiles).multiplyScalar(0.6).getHex();
      // A hip-and-gable roof (irimoya): the hip, a gable riding on it, the ridge, its end tiles.
      const irimoya = (rw, rd, o, rh, y, col = tiles, gold = false) => {
        roof(hipRoof, rw, rd, o, rh, col, y);
        const gw = rw * 0.55, gd = Math.max(1, 0.72 * (rd / 2 + o) - 0.5), top = y + rh * 0.64 + rh * 0.75;
        roof(gableRoof, gw, gd, 0.25, rh * 0.75, col, y + rh * 0.64);
        box(gw + 0.7, 0.3, 0.35, new THREE.Color(col).multiplyScalar(0.6).getHex(), 0, top, 0);
        for (const s of [-1, 1]) box(0.3, gold ? 0.8 : 0.45, 0.3, gold ? GOLD : DARK, s * (gw / 2 + 0.3), top + (gold ? 0.5 : 0.3), 0);
        return top + 0.6;
      };
      if (kind === 'machiya') {
        const H1 = 3.0, H2 = 2.4, f0 = y0 + 0.3, wood = tone(0x4a3626, 0.08).getHex();
        box(w, 0.3, d, STONE, 0, y0 + 0.15, 0);
        box(w, H1, d, wood, 0, f0 + H1 / 2, 0);
        box(w - 0.1, H2, d - 0.6, rr() < 0.7 ? OCHRE : PLASTER, 0, f0 + H1 + H2 / 2, -0.3);
        roof(gableRoof, w, d, 0.45, 1.5, tiles, f0 + H1 + H2);
        box(w + 1, 0.2, 0.3, ridgeC, 0, f0 + H1 + H2 + 1.55, 0);
        box(w + 0.1, 0.08, 1.05, tiles, 0, f0 + H1 + 0.15, d / 2 + 0.3, 0.3);             // the hisashi between the floors
        if (far) return f0 + H1 + H2 + 1.6;
        const door = (rr() - 0.5) * Math.max(0, w - 2.6);
        for (let x = -w / 2 + 0.2; x < w / 2 - 0.15; x += 0.13) if (Math.abs(x - door) > 0.75) box(0.045, H1 - 0.7, 0.05, DARK, x, f0 + 0.2 + (H1 - 0.7) / 2, d / 2 + 0.04); // the lattice (koshi)
        box(w, 0.12, 0.08, DARK, 0, f0 + H1 - 0.45, d / 2 + 0.05);
        lit(1.3, 2.0, door, f0 + 1.0, d / 2 + 0.02);                                         // the doorway, lit
        box(1.4, 0.75, 0.03, [0x1e2c4a, 0x6a1f1f, 0x2f4a2a, 0xe8e2d4][Math.floor(rr() * 4)], door, f0 + 1.95, d / 2 + 0.07); // its noren
        for (let q = 0, n = Math.max(1, Math.round(w / 3)); q < n; q++) {                 // slot windows upstairs (mushiko-mado)
          const x = -w / 2 + (w * (q + 0.5)) / n;
          box(1.4, 0.6, 0.05, DARK, x, f0 + H1 + 1.25, d / 2 - 0.58);
          for (let b = -2; b <= 2; b++) box(0.09, 0.6, 0.07, OCHRE, x + b * 0.26, f0 + H1 + 1.25, d / 2 - 0.56);
        }
        for (const s of [-1, 1]) {                                                          // the curved bamboo fence at its foot (inuyarai)
          const ex = s < 0 ? -w / 2 + 0.2 : w / 2 - 0.2, sx = door + s * 0.9, len = Math.abs(ex - sx);
          if (len > 0.6) box(len, 0.5, 0.25, 0x8a6a3e, (ex + sx) / 2, y0 + 0.5, d / 2 + 0.2, -0.35);
        }
        if (rr() < 0.45) {                                                                  // a paper lantern by the door
          const ln = new THREE.CylinderGeometry(0.2, 0.2, 0.5, 10); ln.rotateY(yaw); const [x, z] = at(door + 0.85, d / 2 + 0.35); ln.translate(x, f0 + 2.3, z); windows.push(ln);
          box(0.3, 0.05, 0.3, DARK, door + 0.85, f0 + 2.57, d / 2 + 0.35);
        }
        return f0 + H1 + H2 + 1.6;
      }
      if (kind === 'hall') {
        const red = rr() < 0.5, P = 1.0, HC = 4.2, f0 = y0 + P;               // vermilion with a copper roof, or dark wood with white panels
        const frame = red ? VERM : 0x3f2c20, roofC = red ? tone(0x568a94, 0.05).getHex() : tone(0x4a4f55, 0.05).getHex();
        box(w + 1.8, P, d + 1.8, STONE, 0, y0 + P / 2, 0);
        box(3.4, P / 2, 1.3, STONE, 0, y0 + P / 4, d / 2 + 1.55);                // its steps
        box(w, HC, d, PLASTER, 0, f0 + HC / 2, 0);
        box(w + 0.3, 0.4, d + 0.3, frame, 0, f0 + HC - 0.2, 0);                 // the head beam
        box(w + 1.0, 0.55, d + 1.0, DARK, 0, f0 + HC + 0.27, 0);                // the bracket band
        const top = irimoya(w, d, 1.7, 2.4, f0 + HC + 0.55, roofC, true);
        if (far) return top;
        const bays = Math.max(3, Math.round(w / 2.6)), sides = Math.max(2, Math.round(d / 2.6));
        for (let t = 0; t <= bays; t++) for (const s of [-1, 1]) post(0.24, HC, frame, -w / 2 + (w * t) / bays, f0 + HC / 2, s * (d / 2 + 0.1));
        for (let q = 1; q < sides; q++) for (const s of [-1, 1]) post(0.24, HC, frame, s * (w / 2 + 0.1), f0 + HC / 2, -d / 2 + (d * q) / sides);
        for (let t = 0; t < bays; t++) {
          const x = -w / 2 + (w * (t + 0.5)) / bays, bw = (w / bays) * 0.78;
          if (rr() < 0.45) lit(bw, HC * 0.62, x, f0 + HC * 0.38, d / 2 + 0.04);
          else box(bw, HC * 0.62, 0.06, red ? 0x8f2a1c : DARK, x, f0 + HC * 0.38, d / 2 + 0.04);
          box(bw, 0.06, 0.08, frame, x, f0 + HC * 0.72, d / 2 + 0.06);
        }
        box(w + 0.3, 0.12, 0.1, GOLD, 0, f0 + HC - 0.42, d / 2 + 0.17);         // a gilt band along the front
        return top;
      }
      if (kind === 'pagoda') {
        const s = Math.min(w, d) * 0.6, WOOD = 0x3f2c20, roofC = tone(0x4a4f55, 0.05).getHex();
        box(s + 2.6, 0.9, s + 2.6, STONE, 0, y0 + 0.45, 0);
        let y = y0 + 0.9;
        for (let t = 0; t < 5; t++) {
          const bs = s * (1 - t * 0.07), h = t === 0 ? 3.6 : 3.0;
          box(bs, h, bs, WOOD, 0, y + h / 2, 0);
          if (!far) {
            box(bs + 0.06, 0.5, bs + 0.06, DARK, 0, y + h - 0.25, 0);          // the bracket band
            if (t === 0) { lit(1.4, 2.0, 0, y + 1.1, bs / 2 + 0.02); box(1.6, 2.2, 0.06, 0x5a3d28, 0, y + 1.1, bs / 2 + 0.01); }
            if (t > 0) for (const [rw, rd, rz] of [[bs + 0.5, 0.06, bs / 2 + 0.22], [bs + 0.5, 0.06, -bs / 2 - 0.22]]) box(rw, 0.45, rd, DARK, 0, y + 0.25, rz); // the railing over the roof below
          }
          roof(hipRoof, bs, bs, 1.6, 1.1, roofC, y + h);
          y += h + (t < 4 ? 0.55 : 1.1);
        }
        post(0.13, 7, GOLD, 0, y + 3.5, 0);                                     // the spire (sōrin), its rings
        for (let q = 0; q < 9; q++) post(0.42 - q * 0.015, 0.14, GOLD, 0, y + 0.6 + q * 0.5, 0);
        return y + 7;
      }
      // castle
      const BH = 6, STONE_C = 0xb5a88c, roofC = tone(0x8a9096, 0.04).getHex();
      let tw = w * 0.8, td = tw / 1.35;
      { const [x, z] = at(0, 0); props.add(GEO.frustum, STONE_C, x, y0 + BH / 2, z, yaw, new THREE.Vector3((tw + 2) * Math.SQRT1_2, BH, (td + 2) * Math.SQRT1_2)); }
      let y = y0 + BH, top = y;
      for (let t = 0; t < 4; t++) {
        const th = 3.0;
        box(tw, th, td, PLASTER, 0, y + th / 2, 0);
        if (!far) for (let q = 0, n = Math.max(2, Math.round(tw / 2.4)); q < n; q++) box(0.7, 0.55, 0.06, DARK, -tw / 2 + (tw * (q + 0.5)) / n, y + th * 0.55, td / 2 + 0.02);
        if (t < 3) {
          roof(hipRoof, tw, td, 0.9, 1.1, roofC, y + th);
          if (t === 1 || (t === 0 && !far)) {                                   // a gable on the front face (chidori-hafu)
            const gd = Math.min(3.2, tw * 0.4);
            roof(gableRoof, 2.6, gd, 0.2, 1.3, roofC, y + th + 0.05, td / 2 - 0.5, Math.PI / 2);
            box(gd * 0.6, 0.5, 0.05, PLASTER, 0, y + th + 0.4, td / 2 + 1.03);    // (its white face)
          }
          y += th + 0.75;
          tw *= 0.8; td *= 0.8;
        } else top = irimoya(tw, td, 0.9, 1.6, y + th, roofC, true);
      }
      return top;
    }
    // A stone lantern (tōrō) at a world point, lit inside.
    function stoneLantern(x, y0, z, yaw) {
      props.add(new THREE.CylinderGeometry(0.4, 0.46, 0.22, 6), 0x8f8b83, x, y0 + 0.11, z);
      props.add(new THREE.CylinderGeometry(0.13, 0.17, 0.9, 8), 0xa7a39a, x, y0 + 0.67, z);
      props.add(new THREE.CylinderGeometry(0.36, 0.24, 0.2, 6), 0xa7a39a, x, y0 + 1.22, z);
      props.add(new THREE.BoxGeometry(0.46, 0.46, 0.46), 0xa7a39a, x, y0 + 1.55, z, yaw);
      const gg = new THREE.BoxGeometry(0.48, 0.18, 0.22); gg.rotateY(yaw); gg.translate(x, y0 + 1.57, z); windows.push(gg);
      props.add(new THREE.ConeGeometry(0.6, 0.34, 6), 0x8f8b83, x, y0 + 1.95, z);
      props.add(new THREE.SphereGeometry(0.1, 8, 6), 0xa7a39a, x, y0 + 2.19, z);
    }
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
        const ry = Math.atan2(-(bz - az), bx - ax), ux = (bx - ax) / len, uz = (bz - az) / len;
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
      if (t.type === 'house' || t.type === 'lot') {
        const gx = fl + 3.2 + tr() * Math.max(0, fr - fl - 6.4);
        wallRun([fl, fz], [gx - 1.4, fz], 1.25);
        wallRun([gx + 1.4, fz], [fr, fz], 1.25);
        for (const sx of [-1.4, 1.4]) box(0.38, 1.5, 0.38, 0x8f8b84, gx + sx, y0 + 0.65, fz - 0.12); // gate posts
        if (tr() < 0.7) {                                                                           // a sliding gate, half open
          const gw = 1.25, gc = gx - 1.2 + gw / 2, GATE = 0x4a4744;
          for (const y of [0.15, 1.05]) box(gw, 0.05, 0.05, GATE, gc, y0 + y, fz - 0.4);
          for (let q = 0; q <= 6; q++) box(0.03, 0.9, 0.03, GATE, gc - gw / 2 + (q * gw) / 6, y0 + 0.6, fz - 0.4);
        }
        box(0.26, 0.16, 0.03, 0xe8e2d4, gx - 1.4, y0 + 1.15, fz + 0.08);                           // the nameplate
        if (tr() < 0.6) box(0.32, 0.4, 0.2, tone(0xb53a2a, 0.1).getHex(), gx + 1.4, y0 + 1.15, fz - 0.42); // a postbox, inside the post
      }
      if (t.type === 'house') {
        // Three kinds of house: the classic two-storey (a tiled roof, solar panels and a TV
        // aerial now and then), the single-storey bungalow (hiraya: glazed sliding doors on to
        // a wooden deck under a porch roof) and the modern flat-roofed box (a wood-slat panel,
        // a long window strip, a glass balcony).
        const hd = 6 + tr() * 1.6, floors = tr() < 0.8 ? 2 : 1, H = floors * 2.75;
        const style = floors === 1 ? 'bungalow' : tr() < 0.3 ? 'modern' : 'classic';
        const lzc = front - 2.8 - hd / 2, hz = lzc + hd / 2;
        // Room for the house and its eaves (0.55) between the side walls, a path's width spare.
        const [lo0, hi0] = span(lzc - hd / 2 - 0.6, hz + 0.6), lo = lo0 + 0.75, hi = hi0 - 0.75;
        const hw = Math.min(7 + tr() * 2.4, hi - lo);
        const lx = lo + hw / 2 + tr() * Math.max(0, hi - lo - hw);
        const siding = style === 'modern'
          ? tone([0xf0efea, 0x4a4d52, 0xd8d4cc, 0x8a8478][Math.floor(tr() * 4)], 0.04).getHex()
          : tone([0xe8e0cf, 0xd9d2c3, 0xc9c3b6, 0xb8a58a, 0xe2ddd2, 0x9fa3a6][Math.floor(tr() * 6)], 0.05).getHex();
        const trim = style === 'modern' ? 0x2a2c30 : [0xf1f0ea, 0x5a4a3a, 0x3a3d42][Math.floor(tr() * 3)];
        const base = y0 + 0.35;
        box(hw + 0.1, 0.5, hd + 0.1, 0x8e887c, lx, y0 + 0.1, lzc);
        box(hw, H, hd, siding, lx, base + H / 2, lzc);
        for (const sx of [-1, 1]) for (const sz of [-1, 1]) box(0.14, H, 0.14, trim, lx + sx * hw / 2, base + H / 2, lzc + sz * hd / 2); // corner boards
        if (floors === 2) box(hw + 0.08, 0.12, hd + 0.08, trim, lx, base + 2.75, lzc);                               // the band between the floors
        // A carport down the wider side when there's room: aluminium posts, a clear roof,
        // most often a kei car under it.
        const gapR = hi0 - 0.12 - (lx + hw / 2), gapL = lx - hw / 2 - (lo0 + 0.12);
        const carSide = Math.max(gapR, gapL) >= 2.6 ? (gapR >= gapL ? 1 : -1) : 0;
        const dx = lx + hw / 2 - hw / (hw > 8 ? 6 : 4);
        for (let f = 0; f < floors; f++) {
          const wy = base + 1.35 + f * 2.75, n = hw > 8 ? 3 : 2;
          if (style === 'modern' && f === 1) {                                     // the long window strip
            const sw = hw - 1.7, sx = lx - hw / 2 + 0.4 + sw / 2;
            box(sw + 0.16, 1.06, 0.06, 0x2a2c30, sx, wy, hz + 0.02);
            if (tr() < 0.6) glassAt(windows, sw, 0.9, sx, wy, hz + 0.06); else box(sw, 0.9, 0.06, 0x2c323a, sx, wy, hz + 0.05);
            for (let q = 1; q < 4; q++) box(0.05, 0.9, 0.05, 0x2a2c30, sx - sw / 2 + (sw * q) / 4, wy, hz + 0.09);
            continue;
          }
          for (let q = 0; q < n; q++) {
            const wx = lx - hw / 2 + (hw * (q + 0.5)) / n;
            if (f === 0 && q === n - 1) continue; // (the door's there)
            if (style === 'bungalow') {                                            // glazed sliding doors, floor to head
              box(1.75, 2.05, 0.06, 0xdcdad4, wx, base + 1.03, hz + 0.02);
              if (tr() < 0.6) glassAt(windows, 1.6, 1.9, wx, base + 1.0, hz + 0.06); else box(1.6, 1.9, 0.06, 0x2c323a, wx, base + 1.0, hz + 0.05);
              box(0.05, 1.9, 0.05, 0xdcdad4, wx, base + 1.0, hz + 0.09);
              continue;
            }
            box(1.3, 1.15, 0.06, style === 'modern' ? 0x2a2c30 : 0xf1f0ea, wx, wy, hz + 0.02);
            if (tr() < 0.55) glassAt(windows, 1.12, 0.98, wx, wy, hz + 0.06); else box(1.12, 0.98, 0.06, 0x2c323a, wx, wy, hz + 0.05);
            box(0.04, 0.98, 0.04, 0xdcdad4, wx, wy, hz + 0.09);                       // the sliding sashes' meeting rail
            box(1.46, 0.07, 0.2, 0xcfcac0, wx, wy - 0.62, hz + 0.1);                   // the sill
            if (style === 'classic' && tr() < 0.45) box(1.5, 0.26, 0.22, 0x8d8f92, wx, wy + 0.72, hz + 0.11); // a storm-shutter box over it
          }
          for (const sx of [-1, 1]) for (const sz of [-1, 1]) if (tr() < 0.65) {  // windows down the sides
            box(0.06, 1.0, 1.1, style === 'modern' ? 0x2a2c30 : 0xf1f0ea, lx + sx * (hw / 2 + 0.02), wy, lzc + sz * hd / 4);
            box(0.06, 0.85, 0.95, 0x2c323a, lx + sx * (hw / 2 + 0.05), wy, lzc + sz * hd / 4);
          }
        }
        box(0.95, 2.0, 0.08, 0x5b3d27, dx, base + 1.0, hz + 0.04);                  // the door
        if (style !== 'bungalow') box(1.5, 0.1, 1.0, style === 'modern' ? 0x2a2c30 : 0x6d6a64, dx, base + 2.25, hz + 0.5); // its canopy
        if (style === 'modern') {                                                    // the wood-slat panel up one end
          const x0 = lx + hw / 2 - 1.1;
          for (let q = 0; q <= 8; q++) box(0.05, H - 0.2, 0.06, 0x7a5236, x0 + q * 0.12, base + H / 2, hz + 0.06);
        }
        if (style === 'bungalow') {                                                  // the deck and its porch roof
          const d0 = lx - hw / 2 + 0.2, d1 = dx - 0.65, dw = d1 - d0, dc = (d0 + d1) / 2;
          if (dw > 1.5) {
            box(dw, 0.12, 1.1, 0x8b6a4a, dc, base - 0.1, hz + 0.55);
            for (let q = 1; q < Math.round(dw / 0.5); q++) box(0.02, 0.125, 1.1, 0x6e5238, d0 + q * 0.5, base - 0.1, hz + 0.55); // board lines
            for (const px of [d0 + 0.1, d1 - 0.1]) box(0.12, 2.45, 0.12, 0x5a4232, px, base + 1.17, hz + 1.05);
            const [x, z] = at(dc, hz + 0.65);
            props.add(new THREE.BoxGeometry(dw + 0.3, 0.08, 1.4), 0x4a5566, x, base + 2.5, z, yaw, null, 0.12);
          }
        }
        if (style === 'classic' && tr() < 0.65) {                                  // a balcony
          const bw = hw * 0.55, bx = lx - hw / 2 + bw / 2 + 0.3;
          box(bw, 0.12, 0.95, 0xcfcbc3, bx, base + 2.75, hz + 0.48);
          box(bw, 0.95, 0.06, 0xdedcd6, bx, base + 3.25, hz + 0.93);
          // the laundry pole across it, and some washing out now and then
          box(bw - 0.3, 0.04, 0.04, 0xb8bcc0, bx, base + 4.55, hz + 0.75);
          for (const sx of [-1, 1]) box(0.04, 0.9, 0.04, 0xb8bcc0, bx + sx * (bw / 2 - 0.2), base + 4.15, hz + 0.75);
          if (tr() < 0.55) for (let q = 0; q < 4; q++) if (tr() < 0.7) box(0.45, 0.6, 0.03, tone([0xf2f0ea, 0x6d8fbf, 0xe0b04a, 0xd77a7a, 0x9fc28f][Math.floor(tr() * 5)], 0.05).getHex(), bx - bw / 2 + 0.6 + q * (bw - 1) / 3, base + 4.2, hz + 0.75);
        }
        if (style === 'modern' && tr() < 0.6) {                                    // a glass balcony, cantilevered
          const bw = hw * 0.45, bx = lx - hw / 2 + bw / 2 + 0.3;
          box(bw, 0.14, 1.0, 0x2a2c30, bx, base + 2.75, hz + 0.5);
          box(bw, 0.9, 0.04, 0x9fb8c4, bx, base + 3.27, hz + 0.98);
          box(bw + 0.04, 0.05, 0.06, 0x2a2c30, bx, base + 3.74, hz + 0.98);
        }
        if (style === 'modern') {
          box(hw + 0.1, 0.35, hd + 0.1, trim, lx, base + H + 0.17, lzc);           // the parapet
          box(1.4, 0.7, 1.2, 0xc9c9c4, lx - hw / 4, base + H + 0.6, lzc - hd / 4); // a plant box on the roof
        } else {
          const tiles = tone([0x3e4858, 0x34383f, 0x6a4636, 0x45573e, 0x2f3a52][Math.floor(tr() * 5)], 0.08).getHex();
          const roofH = style === 'bungalow' ? 1.0 + tr() * 0.3 : 1.25 + tr() * 0.4, gable = tr() < 0.4, ridgeY = base + H + roofH;
          props.add((gable ? gableRoof : hipRoof)(hw, hd, 0.55, roofH), tiles, ...((p) => [p[0], base + H, p[1]])(at(lx, lzc)), yaw);
          const darkT = new THREE.Color(tiles).multiplyScalar(0.6).getHex();
          box(gable ? hw + 1.14 : Math.max(0.3, hw - hd) + 0.3, 0.14, 0.26, darkT, lx, ridgeY + 0.02, lzc);        // the ridge cap
          if (gable) for (const sx of [-1, 1]) for (const sz of [-1, 1]) {                     // barge boards up the gable's edges
            const [ax, az] = at(lx + sx * (hw / 2 + 0.57), lzc + sz * (hd / 2 + 0.55)), [bx, bz] = at(lx + sx * (hw / 2 + 0.57), lzc);
            props.beam([ax, base + H - 0.08, az], [bx, ridgeY - 0.08, bz], 0.16, 0.07, 0x50483f);
          }
          // gutters along the eaves
          for (const sz of [-1, 1]) box(hw + 1.1, 0.1, 0.12, 0x9ea2a6, lx, base + H - 0.04, lzc + sz * (hd / 2 + 0.6));
          const run = hd / 2 + 0.55, slope = Math.atan2(roofH, run);
          if (style === 'classic' && tr() < 0.35) {                                // solar panels on the front slope
            const pw = Math.min(3.0, hw * 0.4), f = 0.45, [x, z] = at(lx, hz + 0.55 - f * run);
            props.add(new THREE.BoxGeometry(pw, 0.06, 1.6), 0x1f2a44, x, base + H + f * roofH + 0.09, z, yaw, null, slope);
            for (let q = 1; q < 4; q++) { const [x2, z2] = at(lx - pw / 2 + (pw * q) / 4, hz + 0.55 - f * run); props.add(new THREE.BoxGeometry(0.03, 0.07, 1.6), 0x9aa4b0, x2, base + H + f * roofH + 0.1, z2, yaw, null, slope); }
          }
          if (tr() < 0.45) {                                                       // a TV aerial on the ridge
            const ax = lx + (gable ? hw / 4 : 0);
            box(0.05, 1.7, 0.05, 0xb8bcc0, ax, ridgeY + 0.85, lzc);
            for (const [y, l] of [[1.2, 1.0], [1.45, 0.8], [1.65, 0.6]]) box(l, 0.03, 0.03, 0xb8bcc0, ax, ridgeY + y, lzc);
            box(0.03, 0.03, 1.3, 0xb8bcc0, ax, ridgeY + 1.45, lzc);
          }
        }
        // a downpipe at a front corner (the carport's side: the water heater goes on the other)
        const pxs = carSide || (tr() < 0.5 ? -1 : 1);
        box(0.08, H + 0.3, 0.08, 0x9ea2a6, lx + pxs * (hw / 2 + 0.06), base + H / 2 - 0.15, hz + 0.08);
        // the entrance: two steps up to the door, a little lamp beside it, potted plants
        box(1.4, 0.16, 0.5, 0x9a958c, dx, base - 0.27, hz + 0.32);
        box(1.2, 0.16, 0.35, 0xa29d94, dx, base - 0.11, hz + 0.2);
        glassAt(windows, 0.16, 0.22, dx - 0.72, base + 1.85, hz + 0.08);
        box(0.22, 0.3, 0.06, 0x2c2c2c, dx - 0.72, base + 1.85, hz + 0.04);
        for (const sx of [-0.95, 0.95]) if (tr() < 0.6) {
          const [x, z] = at(dx + sx, hz + 0.35);
          props.add(new THREE.CylinderGeometry(0.17, 0.13, 0.32, 8), 0xb5653e, x, y0 + 0.16, z);
          props.add(GEO.blossom, tone(0x3e6a35, 0.12).getHex(), x, y0 + 0.5, z, tr() * 6, new THREE.Vector3(0.2, 0.18, 0.2));
        }
        // the meter box and the water heater down the side away from the carport, the air-con unit
        box(0.06, 0.5, 0.4, 0xd6d4ce, lx - pxs * (hw / 2 + 0.03), base + 1.0, lzc + hd / 4);
        if (tr() < 0.6) box(0.45, 1.2, 0.5, 0xe9e7e2, lx - pxs * (hw / 2 + 0.3), y0 + 0.6, lzc - hd / 4);
        if (carSide !== 1 && lx + hw / 2 + 0.95 < hi0 - 0.12) box(0.8, 0.55, 0.32, 0xe6e4de, lx + hw / 2 + 0.5, y0 + 0.3, lzc); // the air-con unit
        if (carSide) {
          const gap = carSide > 0 ? gapR : gapL, cw = Math.min(gap - 0.3, 3.0);
          const cx = lx + carSide * (hw / 2 + 0.15 + cw / 2), czc = hz - 1.6, cd = 5.0, ALU = 0xcfcfca;
          const ox = cx + carSide * (cw / 2 - 0.06);
          for (const pz of [-cd / 2 + 0.2, 0, cd / 2 - 0.2]) box(0.1, 2.3, 0.1, ALU, ox, y0 + 1.15, czc + pz);
          box(0.1, 0.14, cd, ALU, ox, y0 + 2.33, czc);
          box(cw + 0.2, 0.05, cd + 0.1, 0x9fb8c4, cx, y0 + 2.42, czc);
          box(cw, 0.03, cd - 0.3, 0x5a5d62, cx, y0 + 0.015, czc);                  // its concrete
          if (tr() < 0.75) {                                                       // a kei car, nose to the road
            const col = [0xf2f2ee, 0xc0c4c8, 0x2a2d33, 0xd8c9a0, 0x7fa7c9, 0xb83a32][Math.floor(tr() * 6)];
            box(1.45, 0.72, 3.3, col, cx, y0 + 0.62, czc + 0.2);
            box(1.33, 0.55, 1.9, 0x2c323a, cx, y0 + 1.24, czc);
            box(1.37, 0.1, 1.7, col, cx, y0 + 1.55, czc - 0.05);
            box(1.0, 0.1, 0.05, 0xf2f2ee, cx, y0 + 0.7, czc + 1.86);               // its plate and grille line
            for (const wx of [-0.66, 0.66]) for (const wz of [-1.0, 1.15]) { const [x, z] = at(cx + wx, czc + wz); props.add(GEO.keiWheel, 0x1d1f24, x, y0 + 0.28, z, yaw); }
          }
        } else {
          // a clipped shrub in the yard, on the far side from the house
          const sz = front - 1.3, sx = lx < (fl + fr) / 2 ? t.lineX(t.eR, sz) - 1.1 : t.lineX(t.eL, sz) + 1.1;
          props.add(GEO.blossom, tone(0x3e6a35, 0.12).getHex(), ...((p) => [p[0], y0 + 0.6, p[1]])(at(sx, sz)), tr() * 6, new THREE.Vector3(0.55, 0.5, 0.55));
          // a clipped garden pine (niwaki) in the yard's other front corner now and then
          if (tr() < 0.5) {
            const qx = lx < (fl + fr) / 2 ? t.lineX(t.eL, sz) + 1.2 : t.lineX(t.eR, sz) - 1.2;
            box(0.16, 1.6, 0.16, 0x5a4232, qx, y0 + 0.8, sz);
            for (const [dy, r2] of [[1.35, 0.6], [1.95, 0.45], [2.4, 0.3]]) props.add(GEO.blossom, tone(0x2f5a32, 0.1).getHex(), ...((p) => [p[0], y0 + dy, p[1]])(at(qx + (tr() - 0.5) * 0.3, sz)), tr() * 6, new THREE.Vector3(r2, r2 * 0.45, r2));
          }
        }
      } else if (t.type === 'tower' && old) {
        // An old capital's street front: a row of machiya on the pavement line, or on a wide
        // plot a palace hall set back behind its white wall (tsuiji-bei), a gate and lanterns.
        const hd0 = Math.min(D - 1.5, 9 + tr() * 4);
        const [lo, hi] = span(front - 0.4 - hd0, front - 0.4), hw = hi - lo - 0.3, lx = (lo + hi) / 2;
        if (hw > 13 && tr() < 0.45) {
          const fz = front - 0.45, WALLH = 2.0, tiles = 0x4a4f55;
          for (const [a, b] of [[lo + 0.15, lx - 1.8], [lx + 1.8, hi - 0.15]]) if (b - a > 0.3) {
            box(b - a, 0.4, 0.56, 0x9d978c, (a + b) / 2, y0 + 0.2, fz);
            box(b - a, WALLH - 0.4, 0.5, 0xd9c79a, (a + b) / 2, y0 + 0.4 + (WALLH - 0.4) / 2, fz);
            for (let q = 0; q < 3; q++) box(b - a, 0.05, 0.52, 0xf1ece0, (a + b) / 2, y0 + 1.1 + q * 0.22, fz);   // its white lines (sujibei)
            box(b - a + 0.2, 0.3, 0.95, tiles, (a + b) / 2, y0 + WALLH + 0.15, fz);                              // its tiled cap
          }
          for (const s of [-1, 1]) box(0.36, 3.2, 0.36, 0x3f2c20, lx + s * 1.6, y0 + 1.6, fz);                  // the gate
          box(4.0, 0.3, 0.45, 0x3f2c20, lx, y0 + 3.0, fz);
          box(3.0, 0.08, 0.06, 0xd4a52a, lx, y0 + 2.8, fz + 0.24);
          { const [x, z] = at(lx, fz); props.add(gableRoof(4.0, 1.4, 0.4, 0.9), tiles, x, y0 + 3.15, z, yaw); }
          const hwB = Math.min(hw - 4, 18), hdB = Math.min(8, hwB / 1.3), lzB = -D / 2 + 1.9 + hdB / 2;
          box(hw, 0.04, fz - 0.3 - (lzB + hdB / 2 + 2.2), 0xddd6c6, lx, y0 + 0.02, (fz - 0.3 + lzB + hdB / 2 + 2.2) / 2); // the gravel court
          oldBuilding('hall', (a, b) => at(lx + a, lzB + b), yaw, hwB, hdB, y0, tr);
          for (const s of [-1, 1]) { const [x, z] = at(lx + s * 2.6, fz - 1.6); stoneLantern(x, y0, z, yaw); }
        } else {
          let x = lo + 0.15;
          while (hi - 0.15 - x >= 4.5) {
            const rem = hi - 0.15 - x, mw = rem < 9 ? rem : rem < 13 ? rem / 2 : 5 + tr() * 2.5, mx = x + mw / 2;
            oldBuilding('machiya', (a, b) => at(mx + a, front - 0.4 - hd0 / 2 + b), yaw, mw - 0.1, hd0, y0, tr);
            x += mw;
          }
        }
      } else if (t.type === 'tower') {
        // A city building right on the pavement, low-rise or tall at random: a lit shop
        // front with an awning, rows of windows, a vertical sign (kanban) on the taller ones,
        // the clutter on the roof.
        const floors = tr() < 0.4 ? 2 + Math.floor(tr() * 2) : 4 + Math.floor(tr() * 9), FH = 3.1, H = floors * FH;
        const hd = Math.min(D - 1.5, 9 + tr() * 5), lzc = front - 0.4 - hd / 2, hz = lzc + hd / 2;
        const [lo, hi] = span(lzc - hd / 2, hz), hw = hi - lo - 0.3, lx = (lo + hi) / 2;
        const body = tone([0xb9b4aa, 0x9a9890, 0xd8d2c4, 0x7d8288, 0xc4b59a, 0x8f7f6c][Math.floor(tr() * 6)], 0.06).getHex();
        const bright = [0xd8262a, 0xf0b020, 0x1aa0c8, 0x2fae5a, 0xe04a90, 0xf2f2ee][Math.floor(tr() * 6)];
        { const [x, z] = at(lx, lzc); facadeBox(hw, H, hd, body, x, y0 + H / 2, z, yaw); }
        glassAt(storeGlass, hw - 1.2, 2.1, lx, y0 + 1.35, hz + 0.06);
        box(hw - 0.4, 0.14, 1.2, bright, lx, y0 + 2.75, hz + 0.6);                     // the awning
        const n = Math.max(2, Math.round(hw / 2.4));
        for (let f = 1; f < floors; f++) for (let q = 0; q < n; q++) {
          const wx = lx - hw / 2 + (hw * (q + 0.5)) / n, wy = y0 + f * FH + 1.5;
          if (tr() < 0.5) glassAt(windows, 1.4, 1.5, wx, wy, hz + 0.06); else box(1.4, 1.5, 0.06, 0x2c323a, wx, wy, hz + 0.04);
        }
        if (floors >= 4) {
          const sx = tr() < 0.5 ? lo + 0.7 : hi - 0.7, sh = Math.min(H - 4, 4 + tr() * 7);
          box(0.3, sh, 1.2, bright, sx, y0 + 3.6 + sh / 2, hz + 0.75);
          adSign(kanbanMat[Math.floor(tr() * kanbanMat.length)], 1.05, sh - 0.3, at, yaw, sx, y0 + 3.6 + sh / 2, hz + 0.75, true);
        }
        if (tr() < 0.45) roofBoard(at, yaw, lx, Math.min(hw - 1, 8), y0 + H + 0.5, hz - 1.2, tr);
        box(hw + 0.1, 0.5, hd + 0.1, new THREE.Color(body).multiplyScalar(0.8).getHex(), lx, y0 + H + 0.25, lzc); // the parapet
        box(1.6, 1.4, 1.6, 0xb9bcc0, lx + (tr() - 0.5) * (hw - 2), y0 + H + 1.2, lzc - hd / 4);   // a water tank or plant room
        box(1.2, 0.8, 0.9, 0xc9c9c4, lx + (tr() - 0.5) * (hw - 2), y0 + H + 0.9, lzc + hd / 4);   // air-con
      } else if (t.type === 'lot') {
        // A gravel lot: a pair of vending machines inside the wall, a little shed at the back.
        const vl = t.lineX(t.eL, front - 0.75);
        for (const [k, body] of [[0, 0xf4f4f2], [1, 0x2f62b0]]) {
          const vx = vl + 1.2 + k * 1.15;
          box(1.05, 1.85, 0.75, body, vx, y0 + 0.93, front - 0.75);
          glassAt(windows, 0.85, 0.2, vx, y0 + 1.62, front - 0.36);
        }
        const shx = span(-front + 0.75, -front + 3.25)[1] - 1.75;
        box(2.6, 2.2, 2, 0x8d8a80, shx, y0 + 1.1, -front + 2);
        box(2.9, 0.12, 2.3, 0x3f4a55, shx, y0 + 2.26, -front + 2);
        if (tr() < 0.6) {
          // A ramen stall (yatai) wheeled out for the night: a wooden cart with its counter
          // and stools, a roof, a navy noren and red paper lanterns.
          const cz = front - 3.3, cx = (t.lineX(t.eL, cz) + t.lineX(t.eR, cz)) / 2 + 1.2;
          const nb = (w, ht, d, col, lx, y, lz) => { const [x, z] = at(lx, lz); nightProps.add(new THREE.BoxGeometry(w, ht, d), col, x, y, z, yaw); };
          nb(2.3, 0.85, 1.0, 0x7a4a2a, cx, y0 + 0.62, cz);                 // the cart
          nb(2.6, 0.07, 1.45, 0x5a3a22, cx, y0 + 1.08, cz + 0.15);         // its counter
          for (const wx of [-0.8, 0.8]) { const [x, z] = at(cx + wx, cz - 0.55); nightProps.add(new THREE.CylinderGeometry(0.28, 0.28, 0.08, 10), 0x2a2420, x, y0 + 0.28, z, yaw, null, Math.PI / 2); }
          for (const [px, pz] of [[-1.2, -0.45], [1.2, -0.45], [-1.2, 0.75], [1.2, 0.75]]) nb(0.07, 1.2, 0.07, 0x4a3020, cx + px, y0 + 1.7, cz + pz);
          nb(2.9, 0.1, 1.8, 0x3b3a38, cx, y0 + 2.33, cz + 0.15);           // the roof
          nb(2.5, 0.42, 0.03, 0x1e2c4a, cx, y0 + 2.07, cz + 0.98);         // the noren
          for (let q = -1; q <= 1; q++) { const [x, z] = at(cx + q * 0.7, cz + 1.25); nightProps.add(new THREE.CylinderGeometry(0.17, 0.19, 0.45, 8), 0x5a3018, x, y0 + 0.24, z, yaw); } // stools
          const light = new THREE.BoxGeometry(2.2, 0.04, 0.25); light.rotateY(yaw); { const [x, z] = at(cx, cz + 0.4); light.translate(x, y0 + 2.26, z); } nightLight.push(light);
          for (const lx2 of [-1.15, 1.15]) { // the lanterns, hung off the front corners
            const ln = new THREE.SphereGeometry(0.2, 8, 6); ln.scale(1, 1.25, 1);
            const [x, z] = at(cx + lx2, cz + 1.0); ln.translate(x, y0 + 1.78, z); nightGlow.push(ln);
          }
        }
      } else {
        // The konbini: a white box with a stripe band, a lit glass front, its car park out
        // front (open to the road, low kerbs at its sides) and a lit sign on a pole.
        const si = Math.floor(tr() * 4), scheme = [[0x1f8a5c, 0x2d4fa8], [0xd2342c, 0x26364f], [0x7a3fb0, 0x93c43a], [0x1aa0c8, 0xf0a020]][si];
        const sd = 8.5, H = 4.1, park = 6.5;
        const lzc = front - park - sd / 2, fzs = lzc + sd / 2;
        const [blo, bhi] = span(lzc - sd / 2 - 0.1, fzs + 0.5);
        const sw = Math.min(14.2, bhi - blo - 1.0), cx = (blo + bhi) / 2;
        const [plo, phi] = span(front - park, front);
        box(phi - plo - 0.3, 0.06, park, 0x4a4d52, (plo + phi) / 2, y0 + 0.03, front - park / 2);           // the car park
        for (let x = plo + 1.3; x < phi - 1; x += 2.6) box(0.1, 0.07, 4.6, 0xeeeeea, x, y0 + 0.05, fzs + 2.6);
        for (let x = plo + 2.6; x < phi - 1.5; x += 2.6) box(1.3, 0.14, 0.2, 0xb9b5ab, x, y0 + 0.1, fzs + 0.75); // wheel stops
        box(sw, 0.4, sd, 0x7b7c80, cx, y0 + 0.2, lzc);
        box(sw, H, sd, 0xf3f2ed, cx, y0 + 0.4 + H / 2, lzc);
        box(sw + 0.1, 0.45, sd + 0.1, 0xe4e3de, cx, y0 + 0.4 + H + 0.2, lzc);             // the parapet
        [scheme[0], 0xffffff, scheme[1]].forEach((c, n) => {
          box(sw + 0.14, 0.24, 0.05, c, cx, y0 + 0.4 + H - 0.25 - n * 0.24, fzs + 0.04);
          for (const sx of [-1, 1]) box(0.05, 0.24, sd + 0.14, c, cx + sx * (sw / 2 + 0.04), y0 + 0.4 + H - 0.25 - n * 0.24, lzc);
        });
        glassAt(storeGlass, sw - 1.6, 2.5, cx, y0 + 0.4 + 1.4, fzs + 0.06);
        for (let x = -sw / 2 + 0.8; x <= sw / 2 - 0.8 + 0.01; x += (sw - 1.6) / 6) box(0.1, 2.6, 0.08, 0x2a2c30, cx + x, y0 + 0.4 + 1.4, fzs + 0.09);
        box(1.9, 2.4, 0.1, 0x3a3d42, cx, y0 + 0.4 + 1.2, fzs + 0.1);                      // the automatic doors
        // the canopy over the front, its edge in the stripe colour
        box(sw - 0.4, 0.12, 1.5, 0xe9e8e3, cx, y0 + 0.4 + 2.95, fzs + 0.75);
        box(sw - 0.4, 0.22, 0.06, scheme[0], cx, y0 + 0.4 + 2.9, fzs + 1.5);
        // posters in the windows, bins by the door
        for (let q = 0; q < 3; q++) box(0.6, 0.8, 0.02, tone([0xe8c547, 0xd94a3a, 0x3a7fd0, 0xf2f2f2][Math.floor(tr() * 4)], 0.05).getHex(), cx - sw / 2 + 1.4 + q * 0.9, y0 + 0.4 + 1.1, fzs + 0.12);
        [0x2f62b0, 0x3c8f4c, 0x8a8d90].forEach((c, q) => box(0.5, 0.95, 0.5, c, cx - 1.6 - q * 0.6, y0 + 0.88, fzs + 0.42));
        // up on the roof: the air-con units
        for (let q = 0; q < 3; q++) box(1.3, 0.8, 0.9, 0xc9c9c4, cx - sw / 2 + 2 + q * 1.8, y0 + 0.4 + H + 0.8, lzc - 1.5);
        // the car park's light
        // (at the car park's road corner, across from the sign)
        const signLeft = tr() < 0.5, lpz = front - 0.9;
        const lpx = signLeft ? t.lineX(t.eR, lpz) - 0.9 : t.lineX(t.eL, lpz) + 0.9;
        box(0.14, 5, 0.14, 0x8c9096, lpx, y0 + 2.5, lpz);
        box(0.35, 0.12, 0.6, 0x5c6066, lpx, y0 + 5.05, lpz - 0.25);
        glassAt(windows, 0.3, 0.06, lpx, y0 + 4.98, lpz - 0.25);
        for (const [k, body] of [[0, 0xd6402f], [1, 0xf4f4f2]]) {
          const vx = cx + sw / 2 - 0.7 - k * 1.15;
          box(1.05, 1.85, 0.75, body, vx, y0 + 0.93, fzs + 0.45);
          glassAt(windows, 0.85, 0.2, vx, y0 + 1.62, fzs + 0.84);
        }
        // the sign, side on to the road so it's seen coming, just inside the plot's corner
        const sz = front - 1.05, sx = signLeft ? t.lineX(t.eL, sz) + 1.2 : t.lineX(t.eR, sz) - 1.2;
        box(0.2, 6.2, 0.2, 0x8c9096, sx, y0 + 3.1, sz);
        box(0.42, 1.5, 1.9, 0xe8e8e4, sx, y0 + 6.6, sz);
        for (const f of [-1, 1]) {
          const m = new THREE.Mesh(GEO.sign, konbiniSignMat[si]);
          m.scale.set(1.7, 1.3, 1);
          const [x, z] = at(sx + f * 0.22, sz);
          m.position.set(x, y0 + 6.6, z);
          m.rotation.y = yaw + f * Math.PI / 2;
          signs.add(m);
        }
      }
    }
    function house(h) {
      const hr = random(Math.floor(h.seed * 4294967296) | 0);
      const W = h.w, D = h.d;
      const at = h.frame, yaw = at.yaw; // the front (local +z) faces the road
      const box = (w, ht, d, col, lx, y, lz) => { const [x, z] = at(lx, lz); props.add(new THREE.BoxGeometry(w, ht, d), col, x, y, z, yaw); };
      // the ground under a point of the plot, as the land mesh has it (houses stand past
      // NEAR, where the land runs straight across the coast, not along the road's normal)
      const groundAt = (lx, lz) => { const [x, z] = at(lx, lz); return landHeightXZ(x, z, h.side, h.i); };
      const win = (w, ht, lx, y, lz, ry = 0) => {
        const gg = new THREE.BoxGeometry(w, ht, 0.05);
        gg.rotateY(yaw + ry);
        const [x, z] = at(lx, lz);
        gg.translate(x, y, z);
        windows.push(anchored(gg, ...(props.anchor ?? [x, z])));
      };
      // Shoji: a lit panel with its timber lattice over it (two bars each way).
      const shoji = (w, ht, lx, y, lz, ry = 0) => {
        win(w, ht, lx, y, lz, ry);
        const nx = Math.sin(ry) * 0.04, nz = Math.cos(ry) * 0.04; // just proud of the panel
        const along = (t) => [lx + Math.cos(ry) * t + nx, lz - Math.sin(ry) * t + nz];
        for (const t of [-w / 6, w / 6]) { const [x2, z2] = along(t); box2(0.04, ht, 0.04, 0x2b2119, x2, y, z2, ry); }
        for (const v of [-ht / 6, ht / 6]) { const [x2, z2] = along(0); box2(w, 0.04, 0.04, 0x2b2119, x2, y + v, z2, ry); }
        for (const v of [-ht / 2, ht / 2]) { const [x2, z2] = along(0); box2(w + 0.08, 0.06, 0.06, 0x2b2119, x2, y + v, z2, ry); }
      };
      // As box, turned a further ry about the vertical.
      const box2 = (w, ht, d, col, lx, y, lz, ry) => { const [x, z] = at(lx, lz); props.add(new THREE.BoxGeometry(w, ht, d), col, x, y, z, yaw + ry); };
      // Roof lines: the eave board round the edge, tile courses round the slopes, and
      // the hips (corner ridges) down from the ridge ends.
      const roofLines = (y0, w, d, o, rh, col) => {
        const ex = w / 2 + o, ez = d / 2 + o, rl = Math.max(0.15, (w - d) / 2);
        const dark = new THREE.Color(col).multiplyScalar(0.55).getHex();
        const ring = (t, th, lift, c) => {
          const ax = ex - (ex - rl) * t, az = ez * (1 - t), y = y0 + rh * t + lift;
          box2(2 * ax, th, 0.07, c, 0, y, az + 0.02, 0);
          box2(2 * ax, th, 0.07, c, 0, y, -az - 0.02, 0);
          if (az > 0.2) { box2(0.07, th, 2 * az, c, ax + 0.02, y, 0, 0); box2(0.07, th, 2 * az, c, -ax - 0.02, y, 0, 0); }
        };
        ring(0, 0.16, -0.06, 0x2a2018);                       // eave board
        for (const t of [0.22, 0.42, 0.62, 0.8]) ring(t, 0.05, 0.035, dark); // tile courses
        for (const sx of [-1, 1]) for (const sz of [-1, 1]) {
          const [ax, az] = at(sx * ex, sz * ez), [bx, bz] = at(sx * rl, 0);
          props.beam([ax, y0 + 0.02, az], [bx, y0 + rh + 0.02, bz], 0.13, 0.16, 0x262a31);
        }
      };
      const plaster = tone(0xece3d0, 0.06).getHex(), timber = 0x3a291d, boards = 0x45311f;
      const tiles = (() => { const q = hr(); return tone(q < 0.6 ? 0x3e4858 : q < 0.85 ? 0x34383f : 0x6a4636, 0.1).getHex(); })();

      // The floor just above the highest ground under the house; the stone base up from the
      // lowest (a terrace wall on a slope).
      const F = h.floor;
      const baseH = F - h.lo + 0.5;
      box(W + 0.9, baseH, D + 0.9, tone(0x8e887c, 0.08).getHex(), 0, F - baseH / 2, 0);
      // Walls, charred boards along the bottom, timber posts and the head beam.
      box(W, 2.6, D, plaster, 0, F + 1.3, 0);
      box(W + 0.06, 0.85, D + 0.06, boards, 0, F + 0.42, 0);
      const bays = Math.max(3, Math.round(W / 1.8));
      for (const zz of [-D / 2, D / 2]) for (let t = 0; t <= bays; t++) box(0.17, 2.6, 0.17, timber, -W / 2 + (W * t) / bays, F + 1.3, zz + Math.sign(zz) * 0.05);
      for (const xx of [-W / 2, W / 2]) for (const t of [-D / 6, D / 6]) box(0.17, 2.6, 0.17, timber, xx + Math.sign(xx) * 0.05, F + 1.3, t);
      box(W + 0.14, 0.2, D + 0.14, timber, 0, F + 2.5, 0);
      box(W + 0.1, 0.1, D + 0.1, timber, 0, F + 2.0, 0);   // nageshi: the band at lintel height
      box(W + 0.1, 0.08, D + 0.1, timber, 0, F + 0.88, 0); // along the top of the boards
      // Shoji toward the road, most of them lit; a dark lattice in the others.
      const doorBay = Math.floor(bays / 2);
      for (let t = 0; t < bays; t++) {
        const lx = -W / 2 + (W * (t + 0.5)) / bays, ww = (W / bays) * 0.72;
        if (t === doorBay) {
          // the entrance (genkan): sliding wooden doors with a lattice, a lit transom over them
          box(ww * 1.15, 1.9, 0.07, 0x5a3f2a, lx, F + 0.95, D / 2 + 0.06);
          for (const q of [-1, 0, 1]) box(0.04, 1.8, 0.04, 0x2b2119, lx + q * ww * 0.28, F + 0.95, D / 2 + 0.11);
          for (const v of [0.5, 1.0, 1.5]) box(ww * 1.1, 0.04, 0.04, 0x2b2119, lx, F + v, D / 2 + 0.11);
          win(ww, 0.3, lx, F + 2.1, D / 2 + 0.07);
          continue;
        }
        if (hr() < 0.6) shoji(ww, 1.05, lx, F + 1.45, D / 2 + 0.06);
        else box(ww, 1.05, 0.06, 0x2a221c, lx, F + 1.45, D / 2 + 0.06);
      }
      for (const sx of [-1, 1]) if (hr() < 0.5) shoji(1.0, 0.8, sx * (W / 2 + 0.06), F + 1.5, 0, sx * Math.PI / 2);
      // Engawa (the veranda) along the front, a stepping stone up to it.
      box(W * 0.86, 0.14, 1.1, 0x8b6a4a, 0, F - 0.03, D / 2 + 0.6);
      box(1.0, 0.22, 0.55, 0x9c968c, 0, F - 0.32, D / 2 + 1.45);
      // Hipped tile roof, its ridge cap.
      const two = !h.thatch && hr() < 0.3, rh = h.thatch ? 3.1 + hr() * 0.5 : two ? 0.95 : 1.5 + hr() * 0.5;
      if (h.thatch) {
        // An old farmhouse: a tall, thick thatched roof, a dark ridge along its top.
        const straw = tone(0x9a8656, 0.1).getHex();
        props.add(hipRoof(W, D, 1.2, rh), straw, ...((p) => [p[0], F + 2.5, p[1]])(at(0, 0)), yaw);
        props.add(hipRoof(W + 0.3, D + 0.3, 1.25, 0.35), tone(0x6e5f3c, 0.08).getHex(), ...((p) => [p[0], F + 2.38, p[1]])(at(0, 0)), yaw); // the thick eave
        box(Math.max(0.6, W - D) + 0.9, 0.5, 0.8, 0x3b3226, 0, F + 2.5 + rh - 0.05, 0);
        // the ridge pinned down by pairs of crossed timbers along it
        const rl = Math.max(0.6, W - D) + 0.9;
        for (let q = 0; q <= Math.max(2, Math.round(rl / 0.9)); q++) {
          const qx = -rl / 2 + (rl * q) / Math.max(2, Math.round(rl / 0.9));
          for (const sg of [-1, 1]) props.add(new THREE.BoxGeometry(0.09, 0.95, 0.09), 0x2e261c, ...((p) => [p[0], F + 2.5 + rh + 0.3, p[1]])(at(qx, sg * 0.2)), yaw, null, -sg * 0.5);
        }
      } else {
        props.add(hipRoof(W, D, 0.95, rh), tiles, ...((p) => [p[0], F + 2.6, p[1]])(at(0, 0)), yaw);
        roofLines(F + 2.6, W, D, 0.95, rh, tiles);
        box(Math.max(0.3, W - D) + 0.5, 0.22, 0.42, 0x262a31, 0, F + 2.6 + rh + 0.04, 0);
        // onigawara: the tall ornamental tiles capping each end of the ridge
        for (const sx of [-1, 1]) box(0.26, 0.55, 0.5, 0x2a2e35, sx * (Math.max(0.3, W - D) / 2 + 0.25), F + 2.6 + rh + 0.2, 0);
      }
      if (two) {
        // A smaller upper floor on the lower roof, under its own roof.
        const w2 = W * 0.58, d2 = D * 0.62, f2 = F + 2.75;
        box(w2, 2.1, d2, plaster, 0, f2 + 1.05, 0);
        for (const zz of [-d2 / 2, d2 / 2]) for (const t of [-0.5, 0, 0.5]) box(0.15, 2.1, 0.15, timber, t * w2, f2 + 1.05, zz + Math.sign(zz) * 0.05);
        box(w2 + 0.12, 0.18, d2 + 0.12, timber, 0, f2 + 2.0, 0);
        for (const t of [-0.25, 0.25]) if (hr() < 0.75) shoji(w2 * 0.3, 0.8, t * w2, f2 + 1.15, d2 / 2 + 0.06);
        const rh2 = 1.2 + hr() * 0.3;
        props.add(hipRoof(w2, d2, 0.75, rh2), tiles, ...((p) => [p[0], f2 + 2.1, p[1]])(at(0, 0)), yaw);
        roofLines(f2 + 2.1, w2, d2, 0.75, rh2, tiles);
        box(Math.max(0.3, w2 - d2) + 0.4, 0.2, 0.36, 0x262a31, 0, f2 + 2.1 + rh2 + 0.04, 0);
      }
      // The garden front, along the front edge of the terrace: a low stone wall with a gap
      // for the path, or a clipped hedge, a wall's or hedge's height above the terrace.
      const gz = D / 2 + 2.6; // on the front edge of the terrace
      const span = (lx, w) => { const ys = [-w / 2, 0, w / 2].map((t) => groundAt(lx + t, gz)); return [Math.min(...ys), Math.max(...ys)]; };
      const stand = (w, ht, d, col, lx) => {
        const [lo, hi] = span(lx, w);
        if (hi - lo > 1.2) return;
        const bottom = lo - 0.4, top = hi + ht;
        box(w, top - bottom, d, col, lx, (top + bottom) / 2, gz);
      };
      if (hr() < 0.55) {
        const half = (W + 2.4) / 2, seg = half - 0.8;
        for (const sx of [-1, 1]) stand(seg, 0.65, 0.4, 0x9a9488, sx * (0.8 + seg / 2));
      } else {
        stand(W + 2.2, 0.75, 0.7, tone(0x3f6a34, 0.15).getHex(), 0);
      }
      // A stone lantern by the path; now and then a sakura beside the house.
      if (hr() < 0.6) {
        const lx = W / 2 - 0.4, lz = D / 2 + 1.7, y = groundAt(lx, lz);
        box(0.5, 0.2, 0.5, 0x9a968e, lx, y + 0.1, lz);
        box(0.18, 0.75, 0.18, 0xa7a39a, lx, y + 0.55, lz);
        box(0.42, 0.36, 0.42, 0xa7a39a, lx, y + 1.1, lz);
        const [x, z] = at(lx, lz);
        props.add(new THREE.ConeGeometry(0.45, 0.32, 4), 0x8f8b83, x, y + 1.44, z, yaw + Math.PI / 4);
      }
      // Firewood stacked under the eaves down one side.
      const woodSide = hr() < 0.5 ? -1 : 1;
      if (hr() < 0.55) {
        const lx = woodSide * (W / 2 + 0.45);
        box(0.6, 1.2, D * 0.55, 0x7a5a3a, lx, F - 0.15, -D * 0.1);
        box(0.62, 0.06, D * 0.55 + 0.02, 0xb08a5c, lx, F + 0.45, -D * 0.1);
      }
      // Now and then a kura: the white storehouse, a dark tiled base, its own tile roof,
      // set back beside the house on the side away from the firewood.
      let kuraSide = 0;
      // Now and then a little open-air bath (rotenburo) beside the house, steam curling off
      // it, on the side away from the firewood (instead of a kura there). It sits on a
      // level stone terrace joined to the house's own stone base, as high as the ground
      // under it gets, so the slope never cuts through the pool.
      if (hash(ch('onsen'), Math.round(h.i)) < 0.25) {
        const sx = -woodSide, lx = sx * (W / 2 + 2.35), lz = -D / 4;
        const ys = [-1, 0, 1].flatMap((a) => [-1, 0, 1].map((b) => groundAt(lx + a * 1.9, lz + b * 2.4)));
        const lo = Math.min(...ys), hi = Math.max(...ys);
        if (hi - lo < 8) {
          kuraSide = sx;
          const gy = Math.max(hi + 0.12, F - 0.3); // (level with the house's own base, or above)
          box(3.8, gy - lo + 0.5, 4.8, 0x8e887c, lx, (gy + lo - 0.5) / 2 - 0.02, lz);  // the terrace
          box(2.4, 0.3, 3.2, 0x6f7d86, lx, gy + 0.05, lz);                           // the water
          for (let q = 0; q < 12; q++) {
            const a = (q / 12) * Math.PI * 2, [x, z] = at(lx + Math.cos(a) * 1.4, lz + Math.sin(a) * 1.85), r = 0.28 + hr() * 0.2;
            props.add(GEO.rock, tone(pick(COL.rock), 0.15).getHex(), x, gy + 0.15, z, hr() * 6, new THREE.Vector3(r, r * 0.7, r));
          }
          const [px, pz] = at(lx, lz);
          const mesh = new THREE.InstancedMesh(steamGeo, steamMat, 10);
          mesh.position.set(px, gy, pz);
          mesh.frustumCulled = false;
          mesh.userData.inked = true;
          const seeds = [];
          for (let q = 0; q < 10; q++) seeds.push({ ph: q / 10 + hr() * 0.08, rate: 0.1 + hr() * 0.08, x0: (hr() - 0.5) * 1.6, z0: (hr() - 0.5) * 2.4, dx: (hr() - 0.5) * 1.6, dz: (hr() - 0.5) * 1.6, r: 0.7 + hr() * 0.5 });
          steams.push({ mesh, seeds });
          g.add(mesh);
        }
      }
      if (hr() < 0.35 && !kuraSide) {
        const sx = -woodSide, kw = 2.8, kd = 3.4, lx = sx * (W / 2 + 3.1), lz = -D / 4;
        const ys = [-1, 1].flatMap((a) => [-1, 1].map((b) => groundAt(lx + a * kw / 2, lz + b * kd / 2)));
        const lo = Math.min(...ys), hi = Math.max(...ys);
        if (hi - lo < 0.9) {
          kuraSide = sx;
          const kb = hi + 0.1;
          box(kw + 0.3, kb - lo + 0.4, kd + 0.3, 0x8e887c, lx, (kb + lo - 0.4) / 2, lz);  // its stone base
          box(kw, 3.2, kd, 0xf1ede4, lx, kb + 1.6, lz);
          box(kw + 0.06, 1.1, kd + 0.06, 0x2c2e33, lx, kb + 0.55, lz);                  // namako: the dark tiled skirt
          for (let q = 1; q < 4; q++) box(kw + 0.08, 0.04, kd + 0.08, 0xd8d4ca, lx, kb + q * 0.27, lz);
          box(0.8, 0.7, 0.08, 0x2c2e33, lx, kb + 2.4, lz + kd / 2 + 0.03);                // a shuttered window
          box(1.1, 1.9, 0.1, 0x3a2f25, lx, kb + 0.95, lz + kd / 2 + 0.05);                // the heavy door
          props.add(gableRoof(kd, kw, 0.45, 1.1), tiles, ...((p) => [p[0], kb + 3.2, p[1]])(at(lx, lz)), yaw + Math.PI / 2);
          box(0.22, 0.2, kd + 1.0, 0x262a31, lx, kb + 4.33, lz);
        }
      }
      if (hr() < 0.45) {
        // beside the house, its crown clear of the eaves; not where it would reach out
        // over the road
        const sx = kuraSide ? -kuraSide : hr() < 0.5 ? -1 : 1, lx = sx * (W / 2 + 5.2), [x, z] = at(lx, 0);
        const [ex, ez] = at(lx, 4), hh = nearest(ex, ez, { i: h.i });
        if (h.side * hh.d > limit(hh.i, h.side) + 0.5) sakura(x, groundAt(lx, 0) - 0.35, z, true);
      }
    }

    yield;
    // Shafts of sun slanting down through gaps in the canopy: only where the side of the
    // road toward the sun is open wood (thick, no cliff, no tunnel), coming down out of
    // those trees across the road. The sun is low, so they run long and shallow; each
    // one's whole length (sampled along it) has to stay over that wood, not a cliff.
    const shafts = [];
    for (let i = i0; i < i1; i += 3) {
      if (tunnelNear(i, 6)) continue;
      const p = S(i);
      // Which side the sun is on: VAL's outward direction is (cos h, -sin h).
      const toward = SUN[0] * Math.cos(p.h) - SUN[2] * Math.sin(p.h);
      if (Math.abs(toward) < 0.25) continue; // sun along the road: no gap to slant through
      const side = toward > 0 ? VAL : MTN;
      const wood = (j) => !isCliff(j, side) && noise(`canopy${side}`, j, 30) > 0.05 && !(side === VAL && S(j).lay > 0) && S(j).tun < 0 && eng(j) <= 0.5; // (England has no roadside wood for them)
      if (!wood(i) || noise('shaftOn', i, 14) < -0.35 || rand() < 0.3) continue;
      // From the far half of the road (or its sun-side edge) up toward the sun.
      const off = side * HALF * (-0.9 + rand() * 1.5);
      const [gx, , gz] = pt(i, off, 0);
      const len = Math.min(30, (6 + rand() * 3) / SUN[1]); // long and low at golden hour
      // The along-road samples the shaft passes over must all be that same open wood.
      const along = SUN[0] * Math.sin(p.h) + SUN[2] * Math.cos(p.h); // metres along the road per metre of shaft
      let ok = true;
      for (let t = 0.25; t <= 1.001 && ok; t += 0.25) ok = wood(i + Math.round((along * len * t) / DS));
      if (!ok) continue;
      shafts.push(shaftGeometry([gx, 0.02, gz], [gx + SUN[0] * len, 0.02 + SUN[1] * len, gz + SUN[2] * len], 0.45 + rand() * 0.9, 0.6 + rand() * 0.9));
    }
    if (shafts.length) {
      const m = new THREE.Mesh(mergeGeometries(shafts), sunShaftMat);
      m.userData.keepNormals = true;
      m.renderOrder = 5;
      g.add(m);
    }

    if (nightProps.list.length) {
      const night = new THREE.Group();
      night.add(nightProps.mesh(propMat));
      if (nightGlow.length) night.add(new THREE.Mesh(mergeGeometries(nightGlow), lanternGlowMat));
      if (nightLight.length) night.add(new THREE.Mesh(mergeGeometries(nightLight), stallLightMat));
      night.visible = CL.lamps > 0.35;
      nightGroups.push(night);
      g.add(night);
    }
    for (const [mat, geos] of decals) { // the paint on the road
      const m = new THREE.Mesh(mergeGeometries(geos), mat);
      m.userData.keepNormals = true; m.renderOrder = 3; m.receiveShadow = true;
      g.add(m);
    }
    if (props.list.length) g.add(props.mesh(propMat));
    const quay = new Props();
    ports.draw(quay, i0, i1);
    if (quay.list.length) { const m = quay.mesh(propMat); m.userData.final = true; g.add(m); }
    if (facades.length) { const m = new THREE.Mesh(mergeGeometries(facades), facadeMat); m.castShadow = m.receiveShadow = true; g.add(m); }
    if (towers.length) { const m = new THREE.Mesh(mergeGeometries(towers), towerMat); m.receiveShadow = true; g.add(m); }
    if (petals.p.length) { const m = new THREE.Mesh(petals.geometry(), groundMat); m.receiveShadow = true; g.add(m); }
    g.add(signs);
    return { group: g, own, lamps };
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
  // The sea draws first and writes no depth, so what lies mirrored under it shows through.
  const seaMat = toon({ vertexColors: true, depthWrite: false });
  seaMat.userData.outlineParameters = { visible: false };
  const sea = new THREE.Mesh(seaTris.geometry(), seaMat);
  sea.name = 'sea';
  sea.renderOrder = -1;
  sea.receiveShadow = true;
  sea.frustumCulled = false;
  group.add(sea);
  // Far mountains along the far shore and Fuji across the bay keep pace with you along
  // the coast: so far off, they'd barely move anyway, and this way they never run out.
  const backdrop = new THREE.Group();
  backdrop.name = 'backdrop';
  {
    const rand = random(seed * 53 + 11);
    const tone = (hex, amount) => new THREE.Color(hex).multiplyScalar(1 + (rand() - 0.5) * amount);
    const far = new Props();
    for (let k = 0; k < 28; k++) {
      const z = -2800 + k * 200 + rand() * 140, x = 1000 + rand() * 650;
      const r = rand(), h = 90 + rand() * 160, sides = 5 + Math.floor(rand() * 3), yaw = rand() * 6, col = tone(0x7f9db0, 0.12).getHex();
      if (Math.abs(Math.atan2(x, z) - FUJI_BEARING) < 0.32) continue; // keep Fuji's view open
      far.add(new THREE.ConeGeometry(160 + r * 160, h, sides), col, x, h / 2 - 46, z, yaw);
    }
    const mesh = far.mesh(farMat);
    mesh.castShadow = false;
    mesh.frustumCulled = false;
    const refl = mirrorInSea(mesh.geometry, SEA, 260, true);
    refl.frustumCulled = false;
    shared.push(refl.material);
    backdrop.add(mesh, refl);
    const fuji = makeFuji(0, 0, random(seed * 31 + 7));
    fuji.position.set(Math.sin(FUJI_BEARING) * FUJI.distance, 0, Math.cos(FUJI_BEARING) * FUJI.distance);
    fuji.traverse((o) => { if (o.isMesh) o.frustumCulled = false; });
    backdrop.add(fuji);
  }
  group.add(backdrop);
  // England's (england.js): the fells and the Tor. One realm's backdrop at a time: on the
  // shore road between realms one sinks into the sea's far edge as the other rises.
  const backdropE = england.backdrop(random(seed * 59 + 13), mirrorInSea, SEA);
  shared.push(backdropE.refl.material, backdropE.mat);
  group.add(backdropE.group);
  const shoreSpans = new Map();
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
  // How much of England's backdrop (0 → 1) at sample i: 1 in England, 0 in Japan, between
  // over the middle third of the shore road.
  function englandView(i) {
    const p = S(i), st = p.bl > 0.5 ? p.st + 1 : p.st;
    if (!path.isShore(st)) return path.realmOf(st) === 'england' ? 1 : 0;
    const { a, b } = shoreSpan(st, i), u = THREE.MathUtils.clamp((i - a) / Math.max(1, b - a), 0, 1);
    const t = path.realmOf(st - 1) === 'england' ? 1 - u : u; // (0 at its Japanese end)
    return smooth(THREE.MathUtils.clamp((t - 0.35) / 0.3, 0, 1));
  }
  const squash = (g, k) => { g.visible = k > 0.01; g.scale.y = Math.max(k, 0.01); g.position.y = SEA * (1 - g.scale.y); };

  // ---- streaming ----
  const terrain = new Map(), detail = new Map();
  const chunks = new THREE.Group();
  chunks.name = 'chunks';
  group.add(chunks);
  function drop(ch) {
    chunks.remove(ch.group);
    ch.group.traverse((o) => { if (o.geometry && !Object.values(GEO).flat().includes(o.geometry)) o.geometry.dispose(); });
    for (const x of ch.own) x.dispose();
  }
  const AHEAD = { terrain: 900, detail: 500 }, BEHIND = { terrain: 200, detail: 125 };
  const KEEP = { terrain: 15, detail: 9 }; // chunks either way: room to look round without rebuilding
  // How far you can see (the fog's far edge, m: setReach): in mist the road ahead is built
  // only as far as it shows, and chunks beyond it are hidden (fewer draws).
  let reach = Infinity;
  const ahead = (kind) => Math.min(AHEAD[kind], Math.ceil(reach / DS) + (kind === 'terrain' ? 2 : 1) * C);
  const tmp = new THREE.Vector3();
  const pending = new Map(); // chunks part-made (make), by kind + index
  let missing = 0, left = 0, budget = 6; // chunks wanted near the camera and not yet made (last stream), and anywhere in reach; ms a frame to make them
  // Streams the road round one or more viewpoints ([sample index, direction] each: a
  // split screen has one per view); chunks near any of them stay.
  function stream(centres, budgetMs) {
    const t0 = performance.now();
    const cis = centres.map(([i]) => Math.floor(i / C));
    const near = (k, keep) => cis.some((ci) => Math.abs(k - ci) <= keep);
    for (const [map, kind] of [[terrain, 'terrain'], [detail, 'detail']]) {
      for (const [k, chk] of map) if (!near(k, KEEP[kind])) { drop(chk); map.delete(k); }
    }
    const show = Math.ceil(reach / DS / C) + 1; // (chunks past the fog: not drawn)
    for (const map of [terrain, detail]) for (const [k, chk] of map) chk.group.visible = near(k, show);
    for (const key of sections.keys()) {
      const si = Math.floor(key / 2);
      if (!centres.some(([i]) => Math.abs(si - i) <= (KEEP.terrain + 2) * C)) sections.delete(key);
    }
    const want = [], seen = new Set();
    for (const [i, dir] of centres) {
      const ci = Math.floor(i / C);
      for (const [map, kind] of [[terrain, 'terrain'], [detail, 'detail']]) {
        const a = Math.floor((i + dir * ahead(kind)) / C), b = Math.floor((i - dir * BEHIND[kind]) / C);
        for (let k = Math.min(a, b); k <= Math.max(a, b); k++) {
          if (map.has(k) || seen.has(kind + k)) continue;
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
      const id = w.kind + w.k, urgent = w.d <= 1.5;
      let g = pending.get(id);
      if (!urgent && performance.now() - t0 > (g ? budgetMs : 1)) break;
      if (!g) pending.set(id, (g = make(w.kind, w.k)));
      let r;
      do r = g.next(); while (!r.done && (urgent || performance.now() - t0 < budgetMs));
      if (!r.done) break;
      pending.delete(id);
      w.map.set(w.k, r.value);
      chunks.add(r.value.group);
    }
    missing = want.filter((w) => w.d <= 2.5 && !w.map.has(w.k)).length; // (the next ~250 m either way)
    left = want.filter((w) => !w.map.has(w.k)).length;
    return want.length;
  }
  stream([[0, 1]], Infinity); // everything round the start, before the first frame

  // ---- falling petals around the camera ----
  const prand = random(seed * 17 + 3);
  const COUNT = 700, BOX = 46;
  const petalPos = new Float32Array(COUNT * 3), petalVel = new Float32Array(COUNT * 3);
  for (let k = 0; k < COUNT; k++) {
    petalPos.set([(prand() - 0.5) * BOX, prand() * 14, (prand() - 0.5) * BOX], k * 3);
    petalVel.set([0.6 + prand() * 0.8, -(0.35 + prand() * 0.4), 0.2 + prand() * 0.5], k * 3);
  }
  const petalGeo = new THREE.BufferGeometry();
  petalGeo.setAttribute('position', new THREE.BufferAttribute(petalPos, 3));
  const petalPts = new THREE.Points(petalGeo, new THREE.PointsMaterial({ color: 0xf7bfd3, size: 0.08, sizeAttenuation: true }));
  petalPts.material.userData.outlineParameters = { visible: false };
  petalPts.frustumCulled = false;
  group.add(petalPts);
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
  const TUNNEL_LAMP = new THREE.Color(0xffb45c), STREET_LAMP = new THREE.Color(0xffdcaa), SODIUM_LAMP = new THREE.Color(0xffa04a);
  function lightLamps(i, fx, fz) {
    lampAt.length = 0;
    for (let j = i - 14; j <= i + 16; j++) {
      const p = S(j);
      if (p.tun < 0 || (j - path.tunnels[p.tun].a) % 5 !== 2) continue;
      for (const o of [-TUNNEL_W + 0.5, TUNNEL_W - 0.5]) {
        const [x, , z] = pt(j, o, 0);
        lampAt.push({ x, y: liftY(3.3, z), z, d: Math.hypot(x - fx, z - fz), k: 9, reach: LAMP_REACH, col: TUNNEL_LAMP, dist: 15 });
      }
    }
    if (CL.lamps > 0.01) {
      const ci = Math.floor(i / C);
      for (let c = ci - 1; c <= ci + 1; c++) for (const q of detail.get(c)?.lamps ?? []) {
        if (Math.abs(q.i - i) > 30) continue;
        lampAt.push({ x: q.x, y: liftY(q.y, q.z), z: q.z, d: Math.hypot(q.x - fx, q.z - fz), k: 34 * CL.lamps, reach: STREET_REACH, col: q.sodium ? SODIUM_LAMP : STREET_LAMP, dist: 24 });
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
  let shade = 0;
  const coverHint = { i: 0 };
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
  const _sm = new THREE.Matrix4(), _sv = new THREE.Vector3(), _sq = new THREE.Quaternion(), _ss = new THREE.Vector3();
  function update(dt, camera, more = []) {
    time += dt;
    const centres = more.map((cam, n) => {
      const h = (views[n] ??= { i: 0 });
      const ii = climb(h, cam.position.x, cam.position.z);
      cam.getWorldDirection(tmp);
      const [ux, uz] = tangent(ii);
      return [ii, tmp.x * ux + tmp.z * uz >= 0 ? 1 : -1];
    });
    const c = camera.position;
    const i = climb(view, c.x, c.z);
    camera.getWorldDirection(tmp);
    const [tx, tz] = tangent(i);
    stream([[i, tmp.x * tx + tmp.z * tz >= 0 ? 1 : -1], ...centres], budget);
    sea.position.set(c.x, 0, c.z);
    const ev = englandView(i);
    backdrop.position.set(0, 0, c.z); backdropE.group.position.set(0, 0, c.z);
    squash(backdrop, 1 - ev); squash(backdropE.group, ev);
    if (reach <= 1400) backdrop.visible = backdropE.group.visible = false; // (lost in the mist anyway)
    petalPts.position.y = elevation(c.z);
    sunShaftMat.uniforms.uTime.value = lampConeMat.uniforms.uTime.value = streetConeMat.uniforms.uTime.value = townConeMat.uniforms.uTime.value = time;
    // The climate (setClimate): lamps on or off, the shafts only in low sun, what falls.
    streetLensMat.color.lerpColors(LENS_OFF, LENS_ON, CL.lamps);
    storeGlowMat.color.lerpColors(STORE_DAY, STORE_NIGHT, CL.lamps);
    streetPoolMat.uniforms.uColor.value.copy(POOL_ON).multiplyScalar(CL.lamps);
    streetConeMat.uniforms.uColor.value.copy(CONE_ON).multiplyScalar(CL.lamps);
    townLensMat.color.lerpColors(LENS_OFF, S_LENS_ON, CL.lamps);
    townPoolMat.uniforms.uColor.value.copy(S_POOL_ON).multiplyScalar(CL.lamps);
    townConeMat.uniforms.uColor.value.copy(S_CONE_ON).multiplyScalar(CL.lamps);
    // after dark: the ramen stalls open
    towerMat.emissiveIntensity = CL.lamps * 0.85; // (the city's windows light up)
    for (let n = nightGroups.length - 1; n >= 0; n--) {
      if (gone(nightGroups[n].userData, nightGroups[n])) { nightGroups.splice(n, 1); continue; }
      if (!nightGroups[n].parent?.parent) continue;
      nightGroups[n].visible = CL.lamps > 0.35;
    }
    // the steam off the onsen pools, rising and thinning
    for (let n = steams.length - 1; n >= 0; n--) {
      const { mesh, seeds } = steams[n];
      if (gone(steams[n], mesh)) { steams.splice(n, 1); continue; }
      if (!mesh.parent?.parent) continue;
      if (mesh.position.distanceToSquared(c) > 160 * 160) continue;
      seeds.forEach((d, k) => {
        const t = (time * d.rate + d.ph) % 1, s2 = d.r * Math.sin(Math.PI * t) * (0.6 + t);
        _sm.compose(_sv.set(d.x0 + d.dx * t, 0.3 + t * 3.6, d.z0 + d.dz * t), _sq.identity(), _ss.set(s2, s2 * 0.8, s2));
        mesh.setMatrixAt(k, _sm);
      });
      mesh.instanceMatrix.needsUpdate = true;
    }
    sunShaftMat.uniforms.uColor.value.copy(SHAFT).multiplyScalar(CL.sunShafts);
    petalPts.visible = (CL.petals === 'spring' && ev < 0.5) || CL.petals === 'fall'; // (no sakura in England: its autumn leaves still fall)
    petalPts.material.color.set(CL.petals === 'fall' ? 0xd2541c : 0xf7bfd3);
    petalPts.material.size = 0.08;
    riverTex.offset.y = -time * 0.18; // (v is downstream: the streaks run with the water)
    fallTex.offset.y = -time * 1.4;
    for (let n = splashes.length - 1; n >= 0; n--) {
      const { mesh, seeds } = splashes[n];
      if (gone(splashes[n], mesh)) { splashes.splice(n, 1); continue; }
      if (!mesh.parent?.parent) continue;
      if (mesh.position.distanceToSquared(c) > 200 * 200) continue;
      seeds.forEach((d, k) => {
        const t = (time * d.rate + d.ph) % 1, T = t * 1.1;
        const y = d.vy * T - 4.9 * T * T;
        const s = d.r * (1 - t * 0.7) * (y < -0.2 ? 0 : 1);
        _sm.compose(_sv.set(d.x0 + d.vx * T, Math.max(y, -0.2), d.z0 + d.vz * T), _sq.identity(), _ss.set(s, s * 1.3, s));
        mesh.setMatrixAt(k, _sm);
      });
      mesh.instanceMatrix.needsUpdate = true;
    }
    // Light and shade follow a point a little ahead of the camera (about where the car is).
    const fx = c.x + tmp.x * 6, fz = c.z + tmp.z * 6;
    const fi = climb(phys2, fx, fz);
    lightLamps(fi, fx, fz);
    shade = tunnelDepth(fi);
    for (let k = 0; k < COUNT; k++) {
      const o = k * 3;
      petalPos[o] += (petalVel[o] + Math.sin(time * 1.7 + k) * 0.5) * dt;
      petalPos[o + 1] += petalVel[o + 1] * dt;
      petalPos[o + 2] += (petalVel[o + 2] + Math.cos(time * 1.3 + k) * 0.4) * dt;
      for (const [ax, cc] of [[0, c.x], [2, c.z]]) {
        const rel = petalPos[o + ax] - cc;
        if (rel > BOX / 2) petalPos[o + ax] -= BOX;
        else if (rel < -BOX / 2) petalPos[o + ax] += BOX;
      }
      if (petalPos[o + 1] < -1) petalPos[o + 1] += 15;
    }
    petalGeo.attributes.position.needsUpdate = true;
  }

  function dispose() {
    for (const map of [terrain, detail]) { for (const chk of map.values()) drop(chk); map.clear(); }
    group.traverse((o) => {
      if (o.geometry) o.geometry.dispose();
      const mats = Array.isArray(o.material) ? o.material : o.material ? [o.material] : [];
      for (const m of mats) m.dispose();
    });
    for (const x of shared) x.dispose();
    for (const geo of Object.values(GEO).flat()) geo.dispose();
  }

  // Start in the left lane (traffic keeps left), behind the line.
  const s0 = S(0), [t0x, t0z] = tangent(0);
  const start = { x: s0.x + Math.cos(s0.h) * 2.2 - t0x * 6, z: s0.z - Math.sin(s0.h) * 2.2 - t0z * 6, heading: Math.atan2(t0x, t0z) };
  // Pose on the road `metres` from the start line, `lane` m to the left of centre.
  function at(metres, lane = 2.2) {
    const i = Math.round(metres / DS), p = S(i), [tx, tz] = tangent(i);
    return { x: p.x + Math.cos(p.h) * lane, z: p.z - Math.sin(p.h) * lane, heading: Math.atan2(tx, tz) };
  }
  // To the centimetre (between samples, not to the nearest one: race finishes are judged on it).
  function metresAt(x, z) {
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
  return {
    group, surface, collide, start, at, update, dispose, seed, style, metresAt, endless: true,
    // Chunks still to make close round the camera (0: the next ~250 m is all built; further
    // out streams in as you drive), and the ms a frame spent making them (more while the
    // car is held at the start: index.html).
    building: () => missing, streaming: () => left, setBudget: (ms) => { budget = ms; },
    // The same road for one more car (driver.setWorld): its own lookups, same answers.
    forCar() {
      const hint = { i: 0 };
      return { surface: (x, z) => surface(x, z, hint), collide: (x, z) => collide(x, z, hint), ground, start, at, metresAt: (x, z) => climb(hint, x, z) * DS };
    },
    ground, elevation,
    get shade() { return shade; },     // 0 → 1: how far into a tunnel (dim the daylight)
    // Roofed over (in a tunnel) near (x, z)? Returns a test (px, pz) → true under the
    // roof, good for points within ~40 m, or null when there's no tunnel about (so rain
    // and snow can stop at the portal).
    coverNear(x, z) {
      const i0 = nearest(x, z, coverHint).i;
      let any = false;
      for (let j = i0 - 30; j <= i0 + 30 && !any; j++) any = S(j).tun >= 0;
      if (!any) return null;
      return (px, pz) => {
        let j = i0;
        for (let n = 0; n < 3; n++) {
          const p = S(j), dj = Math.round(((px - p.x) * Math.sin(p.h) + (pz - p.z) * Math.cos(p.h)) / DS);
          if (!dj) break;
          j += Math.max(-40, Math.min(40, dj));
        }
        return S(j).tun >= 0;
      };
    },
    length: 4000, // a nominal "lap" for the test driver: the road goes on
    get tunnels() { return path.tunnels.filter((t) => t.a >= 0).map((t) => t.a * DS); },
    get bridges() { return path.bridges.filter((b) => b.a >= 0).map((b) => b.a * DS); },
    get bridgeKinds() { return path.bridges.filter((b) => b.a >= 0).map((b) => ({ m: b.a * DS, kind: b.kind })); },
    // Dev: where the waterfalls are, in metres along the road.
    waterfalls(k0 = 0, k1 = 60) { const out = []; for (let k = k0; k < k1; k++) { const w = waterfallSite(k); if (w) out.push(w.i * DS); } return out; },
    setReach(far) { reach = Math.max(120, far); },
    get chunks() { return { terrain: terrain.size, detail: detail.size }; },
    get laybys() { return path.laybys.map((i) => ({ m: (i + 16) * DS, parking: hash(ch('parking'), i) < 0.5 })); }, // (dev)
    get bamboo() { const o = []; for (let i = -2000; i < 2000; i += 10) if (noise('bamboo', i, 45) > 0.15 && !isCliff(i, MTN) && !regionW(i, 'town') && !regionW(i, 'village') && !eng(i) && !tunnelNear(i, 10)) o.push(i * DS); return o; }, // (dev)
    landmarks(k0 = -20, k1 = 60) { const out = []; for (let K = k0; K < k1; K++) for (const sd of [VAL, MTN]) { const l = oldLandmark(K, sd); if (l) out.push({ m: l.j * DS, side: sd, kind: l.kind, x: l.x, z: l.z, y: l.lo }); } return out; }, // (dev)
    get shrines() { const out = []; for (let k = -30; k <= 30; k++) { const t = shrineSite(k); if (t) out.push(t.i * DS); } return out; }, // (dev)
    // Level crossings over metres a … b (railway.js runs their gates and trains):
    // { m, x, z, nx, nz (the line, toward the sea side), tx, tz (the road), P (portals, m
    // out), half (the road's half-width) }; y(x, z) is the rail's height there.
    crossings(a, b) {
      const out = [];
      for (let k = Math.floor(a / DS / RAIL_GRID); k <= Math.floor(b / DS / RAIL_GRID); k++) {
        const s = railSite(k);
        if (s && s.i * DS >= a && s.i * DS <= b) out.push({ ...s, m: s.i * DS, half: HALF, y: (x, z) => liftY(0.07, z) });
      }
      return out;
    },
    // The town or village at `metres` along the road, if any: { kind, name }.
    regionAt(metres) {
      const p = S(Math.round(metres / DS));
      if (p.tun >= 0 || p.br >= 0) return null;
      const kind = path.regionOf(p.st);
      if (!kind) return null;
      const city = path.cityOf(p.st), old = path.oldOf(p.st), names = old ? OLD_NAMES : city ? CITY_NAMES : kind === 'town' ? TOWN_NAMES : kind === 'harbour' ? HARBOUR_NAMES : kind === 'port' ? PORT_NAMES : kind === 'causeway' ? CAUSEWAY_NAMES : kind === 'forest' ? FOREST_NAMES : kind === 'industry' ? INDUSTRY_NAMES : kind === 'tea' ? TEA_NAMES : kind === 'boulevard' ? BOULEVARD_NAMES : kind === 'cotswold' ? COTSWOLD_NAMES : kind === 'moor' ? MOOR_NAMES : kind === 'shore' ? SHORE_NAMES : VILLAGE_NAMES;
      return { kind, city, old, realm: path.realmOf(p.st), name: names[((p.st * 7 + seed) % names.length + names.length) % names.length], stretch: p.st };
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
    englandView: (metres) => englandView(Math.round(metres / DS)),
    eng: (metres) => eng(Math.round(metres / DS)),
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
    // Dev: how far a point is outside the barrier line on its side (m; < 0: inside it, on the road).
    roadClear(x, z) { const h = nearest(x, z, { i: climb(view, x, z) }), side = h.d >= 0 ? VAL : MTN; return side * h.d - limit(h.i, side); },
    // Dev: where the houses are, in metres along the road (and which side).
    houses(k0 = 0, k1 = 200) { const out = []; for (let k = k0; k < k1; k++) for (const side of [VAL, MTN]) { const h = houseSite(k, side); if (h) out.push({ m: h.i * DS, side }); } return out; },
  };
}
