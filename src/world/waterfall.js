import { WATER, WATER_GLSL } from './water.js';
import * as THREE from 'three';
import { toon, canvasSign, COL } from './track.js';
import { Solid } from './solid.js';
import { Cache } from './memory.js';

// Roadside waterfalls (design/zones/waterfall.md; world.js decides where: waterfallSite, and
// hollows the cliff out for each: coveW). A stream comes over the wooded cliff in a notch,
// spreads white down a face of black wet rock, jumping clear at its ledges, into a small pool
// beside the road, and runs under it down to the sea. Three types, one picked per site: a
// fan (Oshinkoshin), a curtain (Maruo), a plume (Biwa, Ōgama).
//
// Drawn as Hokusai drew them: one white mass at the lip that splits into stripes on the way
// down, white strands edged in deep blue over a dark ground, spray as small round dots, the
// boil at the foot as rounded, outlined lobes. No stock shapes stand in for water.
//
//   const falls = createWaterfalls({ S, DS, HALF, MTN, VAL, SEA, landPt, section, heightAt, hash, ch, random, geo: () => GEO });
//   const at = falls.build(i, { land, props });   // rock, boulders, trees into the chunk's own meshes
//   group.add(...at.meshes)                       // the water, the spray, the sign
//   falls.inStream(i, x, z, r)                    // would a tree of radius r stand in the stream?
//   falls.update(time, lamps, winter)
//
// Heights here are before the road's rise and fall (world.js lift()), like all the land.

const WATER_Y = -0.5;      // the pool, m from the road
const BED = 8.5;           // m the rock face is built out to each side of the middle
const ROCK = { wet: 0x383d42, sheen: 0x515a61, damp: 0x55514a, moss: 0x55753c };
const NAMES = ['白糸の滝', '乙女の滝', '不動の滝', '竜神の滝', '霧降の滝', '琴音の滝'];
// The strands of each type: where along the road (m from the middle) and how wide (half, m)
// at the lip and the foot, how much water, and how far down the face it starts (0: the lip).
const TYPES = [
  { name: 'fan', lip: [16, 19], notch: 2.6, strands: [
    { s0: -1.3, s1: -2.3, w0: 0.6, w1: 2.4, dens: 0.92 }, { s0: 1.5, s1: 2.5, w0: 0.45, w1: 1.9, dens: 0.8 }, { s0: -4.4, s1: -5.6, w0: 0.22, w1: 0.6, dens: 0.42, from: 0.12 }] },
  { name: 'curtain', lip: [15, 18], notch: 3.6, strands: [
    { s0: -0.2, s1: -0.1, w0: 2.7, w1: 3.4, dens: 0.8 }, { s0: 3.9, s1: 4.7, w0: 0.25, w1: 0.6, dens: 0.42, from: 0.08 }] },
  { name: 'plume', lip: [16, 20], notch: 1.5, strands: [
    { s0: 0.7, s1: -0.9, w0: 0.7, w1: 2.0, dens: 0.95 }, { s0: 2.3, s1: 2.7, w0: 0.16, w1: 0.45, dens: 0.4, from: 0.25 }, { s0: -2.7, s1: -3.5, w0: 0.15, w1: 0.5, dens: 0.38, from: 0.4 }] },
];
const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
const smooth = (a, b, x) => { const t = clamp((x - a) / (b - a)); return t * t * (3 - 2 * t); };
const mix = (a, b, t) => a + (b - a) * t;

// A grey field of soft vertical-ish cells that tiles both ways: what the streaks are cut from.
function streakTexture(random) {
  const W = 128, H = 256, r = random(4711), data = new Uint8Array(W * H);
  const oct = [[8, 4, 0.55], [18, 7, 0.3], [40, 12, 0.15]].map(([nx, ny, k]) => ({ nx, ny, k, v: Float32Array.from({ length: nx * ny }, r) }));
  const ease = (t) => t * t * (3 - 2 * t);
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    let s = 0;
    for (const { nx, ny, k, v } of oct) {
      const fx = (x / W) * nx, fy = (y / H) * ny, ix = Math.floor(fx), iy = Math.floor(fy), tx = ease(fx - ix), ty = ease(fy - iy);
      const g = (a, b) => v[(b % ny) * nx + (a % nx)];
      s += k * mix(mix(g(ix, iy), g(ix + 1, iy), tx), mix(g(ix, iy + 1), g(ix + 1, iy + 1), tx), ty);
    }
    data[y * W + x] = clamp((s - 0.5) * 1.7 + 0.5) * 255;
  }
  const t = new THREE.DataTexture(data, W, H, THREE.RedFormat);
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearMipmapLinearFilter;
  t.generateMipmaps = true; t.needsUpdate = true;
  return t;
}

export function createWaterfalls({ S, DS, HALF, MTN, VAL, SEA, landPt, section, heightAt, hash, ch, random, geo }) {
  const U = { ...WATER, uT: { value: 0 }, uNight: { value: 0 }, uWinter: { value: 0 }, uStreak: { value: streakTexture(random) } };

  // ---- the water: one material, one mesh a fall ----
  // aW: x across (m), y downstream (seconds of falling, so the streaks stretch and speed up as
  // the water does), z how far to the strand's edge (0 middle .. 1), w how much water (0..1).
  // aK: 0 the sheet, 1 the white in front of it, 2 the pool (aW.x, y: m; z: m from the foot).
  const waterMat = toon({ color: 0xffffff, side: THREE.DoubleSide });
  waterMat.onBeforeCompile = (sh) => {
    Object.assign(sh.uniforms, U);
    sh.vertexShader = 'attribute vec4 aW; attribute vec2 aK; varying vec4 vW; varying vec2 vK;\n'
      + sh.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n  vW = aW; vK = aK;');
    sh.fragmentShader = /* glsl */ `
      ${WATER_GLSL}
      uniform float uNight, uWinter; uniform sampler2D uStreak; varying vec4 vW; varying vec2 vK;
      #define W_WHITE (uFoam * vec3(0.98, 1.0, 1.0))
      #define W_LIGHT mix(uLight, uFoam, 0.12)
      #define W_THIN uShallow
      #define W_INK (uDeep * vec3(0.5, 0.35, 0.26))
      #define P_DEEP uDeep
      #define P_POOL mix(uDeep, uShallow, 0.6)
      #define P_RING mix(uLight, uFoam, 0.15)
      float glowK = 0.0;
      vec3 fallColour() {
        if (vK.x > 1.5) { // the pool: foam at the foot, rings going out, two flat tones
          float n = texture2D(uStreak, vW.xy * vec2(0.16, 0.13) + vec2(uT * 0.012, -uT * 0.02)).r;
          float n2 = texture2D(uStreak, vW.yx * vec2(0.31, 0.27) - uT * 0.03).r;
          float d = vW.z + (n - 0.5) * 1.5 + (n2 - 0.5) * 0.7;
          glowK = 0.55;
          if (d < 0.75) return W_WHITE;
          if (d < 0.86) return W_INK;
          if (d < 1.15) return W_THIN;
          float ring = fract(vW.z * 0.85 + (n - 0.5) * 0.9 - uT * 0.55);
          float thin = 0.2 * (1.0 - smoothstep(1.0, 5.5, vW.z));
          if (ring < thin && n2 > 0.36) return P_RING;
          return n > 0.53 ? P_DEEP : P_POOL;
        }
        float f = texture2D(uStreak, vec2(vW.x * 0.34 + vK.y, vW.y * 0.42 - uT * 0.42)).r * 0.62
                + texture2D(uStreak, vec2(vW.x * 0.87 + vK.y * 3.1, vW.y * 0.8 - uT * 0.8)).r * 0.38;
        float dens = vW.w - 0.16 * uWinter, edge = smoothstep(0.45, 1.0, vW.z);
        float h = f - mix(0.66, 0.2, dens) - edge * 0.42;
        glowK = 1.0;
        if (vK.x > 0.5) { if (h < 0.17) discard; return W_WHITE; }
        if (h < 0.0) discard;
        if (h < 0.035) return W_INK;
        if (h < 0.09) return W_THIN;
        if (h < 0.14) return W_LIGHT;
        return W_WHITE;
      }
      ` + sh.fragmentShader
      .replace('#include <map_fragment>', 'vec3 fallC = fallColour(); diffuseColor.rgb = mix(fallC, fallC * vec3(0.86, 0.95, 1.06), uWinter);')
      // (bright in the shade of the cliff by day; by night lit from the foot, as Maruo is)
      .replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\n  totalEmissiveRadiance += fallC * glowK * mix(0.34, 0.0, uNight) + fallC * vec3(1.0, 0.86, 0.66) * glowK * uNight * vGlow;');
    sh.vertexShader = 'attribute float aGlow; varying float vGlow;\n' + sh.vertexShader.replace('vW = aW;', 'vW = aW; vGlow = aGlow;');
    sh.fragmentShader = 'varying float vGlow;\n' + sh.fragmentShader;
  };
  waterMat.customProgramCacheKey = () => 'waterfall';
  waterMat.userData.outlineParameters = { visible: false };

  // ---- the spray: lobed white puffs off the boil, and fine round drops ----
  const sprayMat = new THREE.ShaderMaterial({
    fog: true,
    uniforms: { ...THREE.UniformsUtils.clone(THREE.UniformsLib.fog), ...U },
    vertexShader: /* glsl */ `
      attribute vec3 aBase; attribute vec3 aVel; attribute vec4 aSeed; // seed: phase, rate, size, kind
      uniform float uT; varying vec2 vQ; varying vec3 vS; varying float vGlowY;
      #include <fog_pars_vertex>
      void main() {
        float t = fract(uT * aSeed.y + aSeed.x), life = t / aSeed.y;
        vec3 c = aBase; float size = aSeed.z;
        if (aSeed.w > 0.5) { c += aVel * life; c.y -= 4.9 * life * life; size *= c.y < aBase.y - 0.1 ? 0.0 : 1.0 - 0.5 * t; }
        else { c += aVel * (1.0 - (1.0 - t) * (1.0 - t)); size *= 0.35 + 0.65 * smoothstep(0.0, 0.35, t); }
        vQ = position.xy * 2.0; vS = vec3(t, aSeed.x, aSeed.w); vGlowY = c.y;
        vec4 mvPosition = modelViewMatrix * vec4(c, 1.0);
        mvPosition.xy += position.xy * 2.0 * size;
        gl_Position = projectionMatrix * mvPosition;
        #include <fog_vertex>
      }`,
    fragmentShader: /* glsl */ `
      uniform float uNight; varying vec2 vQ; varying vec3 vS; varying float vGlowY;
      #include <fog_pars_fragment>
      float lobes(vec2 q) { // a mound of round lobes, each its own size; it sinks together as it ages, never into separate balls
        float age = smoothstep(0.45, 1.0, vS.x), k0 = 1.0 - 0.6 * age, d = length(q - vec2(0.0, -0.16)) - 0.42 * k0;
        for (int k = 0; k < 5; k++) {
          float h = fract(sin(float(k) * 12.99 + vS.y * 78.2) * 437.5), a = -0.35 + float(k) * 0.96 + h * 0.4;
          vec2 c = vec2(cos(a), sin(a) * 0.8) * (0.42 + 0.12 * h) * k0 + vec2(0.0, -0.16);
          d = min(d, length(q - c) - (0.17 + 0.19 * h) * k0);
        }
        return d;
      }
      void main() {
        vec3 c = vec3(0.90, 0.95, 0.97);
        if (vS.z > 0.5) { if (dot(vQ, vQ) > 1.0) discard; }
        else {
          float d = lobes(vQ);
          if (d > 0.0 || vS.x > 0.93) discard;
          if (d > -0.045 * (1.0 - 0.6 * smoothstep(0.45, 1.0, vS.x))) c = vec3(0.10, 0.20, 0.28);
          else if (lobes(vQ + vec2(0.10, 0.16)) > -0.03) c = vec3(0.50, 0.70, 0.79);
        }
        c *= mix(vec3(1.0), vec3(0.60, 0.57, 0.53), uNight);
        gl_FragColor = vec4(c, 1.0);
        #include <colorspace_fragment>
        #include <fog_fragment>
      }`,
  });
  sprayMat.userData.outlineParameters = { visible: false };
  const quad = new THREE.PlaneGeometry(1, 1);

  const signMats = new Map();
  function signMat(k) {
    if (!signMats.has(k)) {
      const tex = canvasSign((g, w, h) => {
        g.fillStyle = '#3a2c22'; g.fillRect(0, 0, w, h);
        g.strokeStyle = '#2a1f18'; g.lineWidth = 3;
        for (let n = 1; n < 4; n++) { g.beginPath(); g.moveTo(0, (h * n) / 4 + 3); g.bezierCurveTo(w * 0.3, (h * n) / 4 - 5, w * 0.7, (h * n) / 4 + 8, w, (h * n) / 4); g.stroke(); } // (the grain)
        g.fillStyle = '#f2ede0'; g.textAlign = 'center'; g.textBaseline = 'middle';
        g.font = `900 ${Math.round(h * 0.62)}px "Hiragino Mincho ProN", "Yu Mincho", "MS Mincho", serif`;
        g.fillText(NAMES[k], w / 2, h * 0.53);
      }, 384, 112);
      const m = toon({ map: tex });
      m.userData.tex = tex;
      signMats.set(k, m);
    }
    return signMats.get(k);
  }

  // The stream below the road: how far along the road it has wandered, `off` m out; and whether
  // (x, z) is within r of its bed (trees keep out of it: on a bend it isn't the nearest sample's).
  const streamS = (off) => 0.7 * Math.sin((off - HALF - 3.2) * 0.13);
  const beds = new Cache();
  function inStream(i, x, z, r) {
    if (!beds.has(i)) {
      if (beds.size > 200) beds.clear();
      const b = [];
      for (let o = HALF + 3; o < 120; o += 2) { const f = i + 0.5 + streamS(o) / DS, a = Math.floor(f), p = landPt(a, VAL, o, 0), q = landPt(a + 1, VAL, o, 0); b.push([mix(p[0], q[0], f - a), mix(p[2], q[2], f - a)]); }
      beds.set(i, b);
    }
    return beds.get(i).some(([bx, bz]) => (bx - x) ** 2 + (bz - z) ** 2 < (r + 2.2) ** 2);
  }

  function build(i, { land, props }) {
    const GEO = geo();
    const rnd = random(Math.floor(hash(ch('wfBuild'), i) * 4294967296) | 0);
    const type = TYPES[Math.floor(hash(ch('wfType'), i) * TYPES.length)];
    const flip = hash(ch('wfFlip'), i) < 0.5 ? -1 : 1;
    const H = mix(...type.lip, rnd());
    const strands = type.strands.map((q) => ({ ...q, s0: q.s0 * flip, s1: q.s1 * flip, from: q.from ?? 0, wob: rnd() * 6, seed: rnd() * 7 }));
    const c = i + 0.5, tone = (hex, k) => new THREE.Color(hex).multiplyScalar(1 + (rnd() - 0.5) * k);
    const L3 = (A, B, t) => [mix(A[0], B[0], t), mix(A[1], B[1], t), mix(A[2], B[2], t)];
    // A place by s (m along the road from the middle), off (m from the centre line), y.
    const at = (s, off, y, side = MTN) => { const f = c + s / DS, a = Math.floor(f); return L3(landPt(a, side, off, y), landPt(a + 1, side, off, y), f - a); };

    // The cliff's own face at (s, y): how far off it stands at that height.
    const faceAt = (a, y) => {
      const sec = section(a, MTN);
      for (let k = 6; k < sec.length; k++) if (y <= sec[k][1]) {
        const p = sec[k - 1], q = sec[k];
        return y < p[1] ? p[0] : mix(p[0], q[0], (y - p[1]) / Math.max(0.01, q[1] - p[1]));
      }
      return sec[sec.length - 1][0];
    };
    const face = (s, y) => { const f = c + s / DS, a = Math.floor(f); return mix(faceAt(a, y), faceAt(a + 1, y), f - a); };

    // ---- the rock: built out from the face in ledges, near-black where it's wet ----
    const nl = 3, ledges = Array.from({ length: nl }, (_, k) => ({ y: H * (0.2 + 0.26 * k + (rnd() - 0.5) * 0.12), d: 0.45 + rnd() * 0.5, tilt: (rnd() - 0.5) * 0.35, ph: rnd() * 6 }));
    const lipAt = (s) => H + 0.35 * Math.sin(s * 1.9 + ledges[0].ph) + 1.5 * smooth(type.notch * 0.8, type.notch + 2.2, Math.abs(s - strands[0].s0 * 0.4));
    const rough = (s, y) => {
      const col = Math.floor(s / 1.15 + 40 + 0.3 * Math.sin(y * 0.7)), row = Math.floor(y / 1.7 + (col % 3) * 0.4);
      return (hash(ch('wfCol'), i, col) - 0.5) * 0.55 + (hash(ch('wfRow'), i * 31 + col, row) - 0.5) * 0.4;
    };
    const ledgeY = (l, s) => l.y + l.tilt * s + 0.4 * Math.sin(s * 0.8 + l.ph);
    const bulge = (s, y) => {
      const e = 1 - smooth(6.3, BED, Math.abs(s)), over = smooth(lipAt(s) - 0.2, lipAt(s) + 0.8, y);
      let b = 0.3 + rough(s, y);
      for (const l of ledges) b += l.d * smooth(0.25, -0.35, y - ledgeY(l, s));
      return mix(-1.8, b, e) * (1 - over) - 0.7 * over;
    };
    const rockOff = (s, y) => face(s, y) - bulge(s, y);
    const path = (q, y) => { const t = clamp((H - y) / (H - WATER_Y)); return { s: mix(q.s0, q.s1, t) + (type.name === 'plume' ? 0.55 : 0.28) * (Math.sin(t * 5 + q.wob) + 0.5 * Math.sin(t * 12 + q.wob * 2)) * Math.min(1, t * 2.5), w: mix(q.w0, q.w1, Math.pow(t, 0.75)), t }; };
    const wetness = (s, y) => { let m = 0; for (const q of strands) { const p = path(q, y); m = Math.max(m, 1 - smooth(p.w + 0.2, p.w + 2.4, Math.abs(s - p.s))); } return m; };
    const NS = 30, NY = 26, mid = at(0, HALF - 2, 6);
    const grid = [];
    for (let r = 0; r <= NY; r++) {
      const row = [];
      for (let n = 0; n <= NS; n++) {
        const s0 = mix(-BED, BED, n / NS), top = lipAt(s0) + 1.1, y0 = mix(-1.6, top, r / NY);
        const s = s0 + (n % NS ? (hash(ch('wfJs'), i * 40 + n, r) - 0.5) * 0.34 : 0), y = y0 + (r % NY ? (hash(ch('wfJy'), i * 40 + n, r) - 0.5) * 0.5 : 0);
        const off = rockOff(s, y);
        row.push({ p: at(s, off, y), s, y, off });
      }
      grid.push(row);
    }
    // How far off the rock really stands at (s, y): the nearest corner of the facets around it,
    // so the sheet lies on them and no corner of rock cuts through it.
    const built = (s, y) => {
      const n = clamp(((s + BED) / (2 * BED)) * NS, 0, NS - 0.01), r = clamp(((y + 1.6) / (lipAt(s) + 2.7)) * NY, 0, NY - 0.01), n0 = Math.floor(n), r0 = Math.floor(r), fn = n - n0, fr = r - r0;
      const o = (a, b) => grid[b][a].off;
      const flat = mix(mix(o(n0, r0), o(n0 + 1, r0), fn), mix(o(n0, r0 + 1), o(n0 + 1, r0 + 1), fn), fr);
      return mix(flat, Math.min(o(n0, r0), o(n0 + 1, r0), o(n0, r0 + 1), o(n0 + 1, r0 + 1)), 0.6);
    };
    for (let r = 0; r < NY; r++) for (let n = 0; n < NS; n++) {
      const A = grid[r][n], B = grid[r][n + 1], C = grid[r + 1][n + 1], D = grid[r + 1][n];
      const s = (A.s + C.s) / 2, y = (A.y + C.y) / 2, wet = wetness(s, y) + (hash(ch('wfWet'), i * 7 + Math.floor(s / 0.9 + 30), Math.floor(y / 2.3)) - 0.5) * 0.7;
      // moss on the damp rock beside the water, thickest in strips and along the ledges
      const mossy = hash(ch('wfMoss'), i * 7 + Math.floor(s / 1.3 + 30), Math.floor(y / 3.4)) + 0.25 * smooth(0.3, 0.9, y / H);
      const hex = wet > 0.3 ? (hash(ch('wfSheen'), i * 7 + Math.floor(s / 0.57 + 40), Math.floor(y / 4.5 + s)) < 0.16 ? ROCK.sheen : ROCK.wet) : mossy > 0.78 && y > 1 ? ROCK.moss : wet > -0.2 ? ROCK.damp : COL.rock[Math.floor(rnd() * COL.rock.length)];
      land.quad(A.p, B.p, C.p, D.p, tone(hex, wet > 0.3 ? 0.16 : 0.14), mid, 1);
    }

    // ---- the water ----
    const P = [], W = [], K = [], G = [];
    const vert = (p, w, k, seed, glow) => { P.push(...p); W.push(...w); K.push(k, seed); G.push(glow); };
    const tri4 = (a, b, d, e) => { for (const v of [a, b, d, a, d, e]) vert(...v); };
    const glowAt = (y) => 0.16 + 0.62 * Math.exp(-Math.max(0, y) / 7);
    const landings = [];
    const NX = 8, ND = 44;
    for (const q of strands) {
      const yTop = q.from ? mix(H, 0, q.from) : H + 2.2;
      const cols = Array.from({ length: NX + 1 }, (_, n) => {
        const u = (n / NX) * 2 - 1, out = [];
        let off = Infinity;
        for (let r = 0; r <= ND; r++) {
          const y = mix(yTop, WATER_Y - 0.05, Math.pow(r / ND, 0.92)), p = path(q, y), s = p.s + u * p.w * (1 - 0.6 * smooth(H + 0.2, H + 2.2, y));
          // it runs down the rock, and where the rock falls away under it carries on through the air
          off = Math.min(built(s, y) - 0.14, off + 0.085);
          const drop = Math.max(0, yTop - y);
          const split = 1 - 0.3 * smooth(0.1, 0.45, p.t) + 0.16 * smooth(0.75, 1, p.t); // whole at the lip, in stripes below, white again at the foot
          out.push({ p: at(s, off, y), f: at(s, off - 0.14, y), w: [s, Math.sqrt(drop + 0.35), Math.abs(u), q.dens * (q.dens > 0.6 ? split : 1)], g: glowAt(y), s, y, off });
        }
        // (and leans out before a ledge, so its edge bends over it instead of stepping)
        for (let r = ND - 1; r >= 0; r--) if (out[r].off > out[r + 1].off + 0.2) {
          const v = out[r]; v.off = out[r + 1].off + 0.2; v.p = at(v.s, v.off, v.y); v.f = at(v.s, v.off - 0.14, v.y);
        }
        return out;
      });
      for (let r = 0; r < ND; r++) for (let n = 0; n < NX; n++) {
        const a = cols[n][r], b = cols[n + 1][r], d = cols[n + 1][r + 1], e = cols[n][r + 1];
        tri4([a.p, a.w, 0, q.seed, a.g], [b.p, b.w, 0, q.seed, b.g], [d.p, d.w, 0, q.seed, d.g], [e.p, e.w, 0, q.seed, e.g]);
        if (q.dens > 0.6) tri4([a.f, a.w, 1, q.seed + 0.41, a.g], [b.f, b.w, 1, q.seed + 0.41, b.g], [d.f, d.w, 1, q.seed + 0.41, d.g], [e.f, e.w, 1, q.seed + 0.41, e.g]);
      }
      for (const col of cols) { const z = col[ND]; landings.push({ s: z.s, off: z.off, k: q.dens > 0.6 ? 0 : 0.55 }); }
    }

    // the boulders: half sunk round the foot and along the banks, a few right in the boil
    const stones = [];
    const rock = (s, off, r, y = WATER_Y) => {
      if (off - r * 1.1 < HALF + 1.5) return;
      if (stones.some((z) => Math.hypot(z.s - s, z.off - off) < (z.r + r) * 0.8)) return;
      stones.push({ s, off, r, y });
      const p = at(s, off, y + r * 0.12);
      props.add(GEO.rock, tone(rnd() < 0.7 ? 0x3d3f42 : 0x55524c, 0.2), p[0], p[1], p[2], rnd() * 6, new THREE.Vector3(r * (0.9 + rnd() * 0.5), r * (0.65 + rnd() * 0.3), r * (0.85 + rnd() * 0.4)), (rnd() - 0.5) * 0.7);
    };
    for (const q of strands) for (const sd of [-1, 1]) rock(q.s1 + sd * (q.w1 + 0.4 + rnd() * 0.5), rockOff(q.s1, 0.2) - 0.5 - rnd() * 0.5, 0.65 + rnd() * 0.6);
    for (let n = 0; n < 16; n++) { const sd = rnd() < 0.5 ? -1 : 1, s = sd * (3.8 + rnd() * 5.2); rock(s, HALF + 2.3 + rnd() * 5, 0.25 + Math.pow(rnd(), 2) * 0.75, Math.max(WATER_Y, heightAt(Math.round(c + s / DS), MTN, HALF + 4) + 0.1)); }
    for (let n = 0; n < 7; n++) rock((rnd() - 0.5) * 8, HALF + 2.2 + rnd() * 2.8, 0.22 + rnd() * 0.3);

    // the pool, from the parapet to the rock (m from the nearest place the water lands: aW.z)
    const footD = (s, off) => { let m = 9; for (const l of landings) m = Math.min(m, Math.hypot(l.s - s, (l.off - off) * 0.9) + l.k); for (const z of stones) if (z.y < WATER_Y + 0.05) m = Math.min(m, Math.hypot(z.s - s, z.off - off) - z.r * 1.05 + 0.62); return Math.max(0, m); };
    const PS = 40, PO = 18, pv = [];
    for (let a = 0; a <= PS; a++) for (let b = 0; b <= PO; b++) {
      const s = mix(-9.5, 9.5, a / PS), off = mix(HALF + 1.2, HALF + 8.8, b / PO);
      pv.push([at(s, off, WATER_Y), [s, off - HALF, footD(s, off), 1], 2, 0, 0.34]);
    }
    for (let a = 0; a < PS; a++) for (let b = 0; b < PO; b++) { const k = a * (PO + 1) + b; tri4(pv[k], pv[k + PO + 1], pv[k + PO + 2], pv[k + 1]); }

    // ---- the green: crowns crowding the lip, shrubs down the sides and over the bank ----
    const leaf = [0x3f6b35, 0x4d7a3a, 0x355e30, 0x5a8540, 0x46703a];
    const puff = (s, off, y, r) => { const p = at(s, off, y); props.add(GEO.blossom, tone(leaf[Math.floor(rnd() * leaf.length)], 0.14), p[0], p[1], p[2], rnd() * 6, new THREE.Vector3(r * (1 + rnd() * 0.4), r * (0.65 + rnd() * 0.2), r)); };
    const ground = (s, off) => { const f = c + s / DS, a = Math.floor(f); return mix(heightAt(a, MTN, off), heightAt(a + 1, MTN, off), f - a); };
    const lipOff = (s) => face(s, Math.min(H + 1, 30));
    const lead = strands[0];
    for (const sd of [-1, 1]) for (let n = 0; n < 4; n++) { // stones holding the stream in at the lip, green behind them
      const y = H + 0.1 + n * 0.75, r = 0.75 - n * 0.09 + rnd() * 0.25, s = lead.s0 + sd * (lead.w0 * (1 - 0.6 * smooth(0.2, 2.2, y - H)) + r * 0.8), p = at(s, rockOff(s, y) + 0.1, y);
      props.add(GEO.rock, tone(n < 2 ? ROCK.wet : ROCK.damp, 0.2), p[0], p[1], p[2], rnd() * 6, new THREE.Vector3(r * 1.1, r * 0.8, r), (rnd() - 0.5) * 0.5);
      if (n > 0) puff(s + sd * (r + 0.3), rockOff(s, y) + 0.5, y + 0.35, 0.55 + rnd() * 0.35);
    }
    for (let n = 0; n < 4; n++) puff(lead.s0 + (n - 1.5) * 0.8, rockOff(lead.s0, H + 2.2) + 0.7, H + 2.7 + rnd() * 0.4, 0.7 + rnd() * 0.3); // (the stream comes out from under these)
    for (const sd of [-1, 1]) {
      const edge = strands[0].s0 * 0.4 + sd * (type.notch + 1.4);
      for (let n = 0; n < 4; n++) { // small trees leaning over the notch
        const s = edge + sd * (n * 1.9 + rnd() * 0.7), y = lipAt(s) + 0.4, o = lipOff(s) + 0.6 + rnd() * 1.4, a = at(s, o, y - 0.8), b = at(s - sd * 0.7, o - 1.1, y + 2 + rnd());
        const len = Math.hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2]);
        props.anchor = [a[0], a[2]];
        props.add(GEO.trunk, COL.trunk, (a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2, Math.atan2(b[0] - a[0], b[2] - a[2]), new THREE.Vector3(0.6, len / 2.6, 0.6), Math.atan2(Math.hypot(b[0] - a[0], b[2] - a[2]), b[1] - a[1]));
        for (let m = 0; m < 4; m++) puff(s - sd * (0.7 + (rnd() - 0.3) * 1.3), o - 1.1 + (rnd() - 0.5) * 1.6, y + 1.7 + rnd() * 1.5, 0.75 + rnd() * 0.45);
        props.anchor = null;
      }
      for (let n = 0; n < 4; n++) { // shrubs in clumps down the sides, big above and trailing off below, bare rock between
        const y0 = H * (0.17 + 0.28 * n + (rnd() - 0.5) * 0.18), s1 = sd * (6.4 + rnd() * 2.4 - 0.9 * smooth(0.5, 1, y0 / H)), big = 0.55 + rnd() * 0.5, m = 3 + Math.floor(rnd() * 4);
        for (let k = 0; k < m; k++) {
          const s = s1 + (rnd() - 0.5) * 1.7 * big, y = y0 - k * 0.42 * big - rnd() * 0.3, r = big * (1 - 0.6 * (k / m)) * (0.8 + rnd() * 0.4);
          if (wetness(s, y) < 0.35) puff(s, Math.min(rockOff(s, y), face(s, y)) + r * 0.3, y, r);
        }
      }
      for (let n = 0; n < 7; n++) { // and on the bank where the hollow meets the road's cliff
        const s = sd * (8.5 + rnd() * 4.5), off = HALF + 2.4 + rnd() * 5, y = ground(s, off);
        if (y < WATER_Y + 0.3 || y > 8 || Math.abs(ground(s, off - 0.5) - y) > 0.5) continue; // (not off a steep face: it would hang in the air)
        puff(s, off, y + 0.1, 0.3 + rnd() * 0.4);
      }
    }

    // ---- the roadside: a parapet at the barrier line, the name board standing behind it ----
    // One pale wall in pours of 4 m, its road face leaning back, a dark foot, tears from its top, a finished block at each end
    // (design/zones/concrete-parapets.md). open: the old kind, a beam on short upright bars with the light between them.
    const wall = (a, b, off, side, h, open) => {
      const B = new Solid(), g = side === VAL ? 1 : -1, r = (k, q = 0) => hash(ch('parapet') + side, i, k * 64 + q), T = [0xbfbdb4, 0xb7b5ac, 0xc5c3b9, 0xb2b0a8], FOOT = 0x7c7d73, n = Math.round((b - a) / 4), L = (b - a) / n;
      B.F = (u, v, w) => at(g * u, off - w, v, side); const u0 = g > 0 ? a : -b, moss = side === MTN ? 0x6f7a55 : 0x7c7d73;
      const run = (S, x0, x1, hex) => { const m = Math.max(1, Math.round((x1 - x0) / 2)), in_ = (x) => [x, (S[0][1] + S.at(-1)[1]) / 2, 0]; for (let q = 0; q < m; q++) { const p = x0 + (x1 - x0) * q / m, e = x0 + (x1 - x0) * (q + 1) / m; for (let k = 0; k + 1 < S.length; k++) B.quad([p, S[k][1], S[k][0]], [e, S[k][1], S[k][0]], [e, S[k + 1][1], S[k + 1][0]], [p, S[k + 1][1], S[k + 1][0]], hex(k), in_((p + e) / 2)); } };
      for (let k = 0; k < n; k++) {
        const x0 = u0 + k * L + (k ? 0.012 : 0.2), x1 = u0 + (k + 1) * L - (k < n - 1 ? 0.012 : 0.2), hex = T[Math.floor(r(k) * 3.99)], top = new THREE.Color(hex).multiplyScalar(1.07).getHex();
        if (open) {
          run([[0.17, -0.4], [0.17, 0.09], [0.165, 0.24], [-0.14, 0.24], [-0.14, -0.4]], x0, x1, (q) => (q === 1 ? FOOT : q === 2 ? top : hex)); run([[0.15, h - 0.17], [0.15, h - 0.02], [0.13, h], [-0.13, h], [-0.15, h - 0.02], [-0.15, h - 0.17], [0.15, h - 0.17]], x0, x1, (q) => (q === 2 ? top : hex));
          const m = Math.round((x1 - x0) / 0.36); for (let q = 0; q <= m; q++) { const x = x0 + 0.1 + (x1 - x0 - 0.2) * q / m, e = q === 0 || q === m ? 0.1 : 0.075; B.box(x - e, x + e, 0.23, h - 0.16, -0.1, 0.11, q % 5 === 2 ? T[3] : hex, { open: 'tb' }); }
        } else run([[0.17, -0.4], [0.17, 0], [0.165, 0.05], [0.155, 0.17], [0.125, h - 0.03], [0.095, h], [-0.115, h], [-0.145, h - 0.03], [-0.145, -0.4]], x0, x1, (q) => (q < 2 ? 0x66675f : q === 2 ? moss : q === 5 ? top : hex));
        const face = (v) => 0.165 - 0.045 * Math.max(0, v / h) + 0.006; if (!open) {
          for (let q = 0; q < 4; q++) { const x = x0 + (q === 0 ? 0.03 : 0.3 + r(k, q) * (x1 - x0 - 0.5)), w = 0.04 + 0.07 * r(k, q + 9), d = h * (0.35 + 0.5 * r(k, q + 5)); B.tri([x, h - 0.03, face(h)], [x + w * 2, h - 0.03, face(h)], [x + w, h - 0.03 - d, face(h - d)], new THREE.Color(hex).multiplyScalar(0.8).getHex(), [x, h / 2, 0]); }
          if (r(k, 20) < 0.4) { const x = x0 + 0.5 + r(k, 21) * (x1 - x0 - 1.4), v = 0.2 + 0.1 * r(k, 22), w = 0.35 + 0.4 * r(k, 23), q = Math.min(h - 0.06, v + 0.25); B.quad([x, v, face(v)], [x + w, v, face(v)], [x + w * 0.94, q, face(q)], [x + 0.04, q, face(q)], 0xb0a08a, [x, v, 0]); }
        }
        { const x = (x0 + x1) / 2; B.quad([x - 0.07, 0.02, 0.18], [x + 0.07, 0.02, 0.18], [x + 0.07, 0.13, 0.177], [x - 0.07, 0.13, 0.177], 0x23241f, [x, 0, 0]); } // (it lets the water out)
      }
      for (const [q, x] of [u0, u0 + n * L].entries()) { B.box(x - 0.24, x + 0.24, -0.4, h + 0.13, -0.2, 0.2, T[q], { open: 'b' }); B.box(x - 0.27, x + 0.27, h + 0.13, h + 0.2, -0.23, 0.23, T[2], { inset: 0.06, open: '' }); B.box(x - 0.13, x + 0.13, h * 0.42, h * 0.42 + 0.17, 0.19, 0.212, 0x4a4f45); }
      B.into(props);
    };
    wall(-12, 12, HALF + 1.25, MTN, 0.6, false);
    wall(-7, 7, HALF + 1.1, VAL, 0.8, true);
    const nameK = Math.floor(hash(ch('wfName'), i) * NAMES.length), s0 = -10.6, off0 = HALF + 2.0;
    const A = at(s0 - 0.35, off0 - 0.28, 0), B = at(s0 + 0.35, off0 + 1.35, 0), yaw = Math.atan2(B[0] - A[0], B[2] - A[2]);
    for (const p of [A, B]) props.add(new THREE.CylinderGeometry(0.075, 0.085, 3.5, 6), 0x5a4636, p[0], 0.35, p[2]);
    const boardAt = L3(A, B, 0.5), back = at(-40, HALF - 2, 0), nx = Math.cos(yaw), nz = -Math.sin(yaw);
    const fs = nx * (back[0] - boardAt[0]) + nz * (back[2] - boardAt[2]) > 0 ? 1 : -1; // (the side oncoming cars see)
    props.add(new THREE.BoxGeometry(0.07, 0.6, 2.0), 0x3a2c22, boardAt[0], 1.6, boardAt[2], yaw);
    const sign = new THREE.Mesh(new THREE.PlaneGeometry(1.9, 0.54), signMat(nameK));
    sign.position.set(boardAt[0] + nx * fs * 0.05, 1.6, boardAt[2] + nz * fs * 0.05);
    sign.rotation.y = Math.atan2(nx * fs, nz * fs);

    // ---- under the road and on down the slope to the sea ----
    const oh = HALF + 3.2, yh = heightAt(i, VAL, oh), hw = at(0, oh, yh, VAL), h0 = S(i).h;
    props.add(new THREE.BoxGeometry(0.5, 1.7, 3.6), 0xb7b5ac, hw[0], yh - 0.2, hw[2], h0);
    const mo = at(0, oh + 0.2, yh, VAL);
    props.add(new THREE.BoxGeometry(0.2, 1.0, 1.9), 0x101417, mo[0], yh - 0.05, mo[2], h0);
    const run = [], sLow = streamS;
    for (let o = oh + 0.32; o < 118 && run.length < 110; o += o < oh + 12 ? 1 : 1.25) { const y = heightAt(Math.round(c), VAL, o); if (y < SEA + 0.3) break; run.push([o, y]); }
    let v = 0;
    for (let n = 0; n + 1 < run.length; n++) {
      const [o0, y0] = run[n], [o1, y1] = run[n + 1], w0 = 0.75 + Math.min(1.1, (o0 - oh) * 0.03), w1 = 0.75 + Math.min(1.1, (o1 - oh) * 0.03), dv = Math.hypot(o1 - o0, y1 - y0) * 0.3;
      const N = 4, e = (o, w, vv, k) => { const u = (k / N) * 2 - 1, s = sLow(o) + u * w, f = c + s / DS, a = Math.floor(f), y = mix(heightAt(a, VAL, o), heightAt(a + 1, VAL, o), f - a); return [at(s, o, y + (o < oh + 12 ? 0.16 : 0.26), VAL), [s, vv, Math.abs(u), 0.86], 0, 2.3, 0.05]; };
      for (let k = 0; k < N; k++) tri4(e(o0, w0, v, k), e(o0, w0, v, k + 1), e(o1, w1, v + dv, k + 1), e(o1, w1, v + dv, k));
      v += dv;
      if (o0 > oh + 13 && n % 2) continue; // (short steps here, to lie on the ground's folds)
      for (const sd of [-1, 1]) if (rnd() < 0.62) { // stones along its banks: uneven, with gaps
        const s = sLow(o0) + sd * (w0 + 0.25 + rnd() * 0.7), r = 0.22 + Math.pow(rnd(), 2) * 0.75, f = Math.round(c + s / DS), p = at(s, o0 + rnd(), heightAt(f, VAL, o0) + r * 0.2, VAL);
        props.add(GEO.rock, tone(rnd() < 0.6 ? 0x4b4a47 : 0x69645b, 0.2), p[0], p[1], p[2], rnd() * 6, new THREE.Vector3(r * (1 + rnd() * 0.5), r * 0.75, r), (rnd() - 0.5) * 0.6);
      }
    }

    const wg = new THREE.BufferGeometry();
    wg.setAttribute('position', new THREE.Float32BufferAttribute(P, 3));
    wg.setAttribute('aW', new THREE.Float32BufferAttribute(W, 4));
    wg.setAttribute('aK', new THREE.Float32BufferAttribute(K, 2));
    wg.setAttribute('aGlow', new THREE.Float32BufferAttribute(G, 1));
    wg.computeVertexNormals();
    const water = new THREE.Mesh(wg, waterMat);
    water.name = 'waterfall';
    water.receiveShadow = true;

    // ---- the spray ----
    const O = at(0, HALF + 5, WATER_Y), base = [], vel = [], seed = [];
    const big = landings.filter((l) => l.k === 0), out = [at(0, 1, 0), at(0, 2, 0)], ox = out[0][0] - out[1][0], oz = out[0][2] - out[1][2];
    const spray = (l, size, kind, vy, vo, vs, rate) => {
      const p = at(l.s + (rnd() - 0.5) * 0.7, l.off - 0.25 - rnd() * 0.35, WATER_Y + (kind ? 0.05 : size * 0.3)), a = (rnd() - 0.5) * vs;
      base.push(p[0] - O[0], p[1] - O[1], p[2] - O[2]);
      vel.push(ox * vo - oz * a, vy, oz * vo + ox * a);
      seed.push(rnd(), rate, size, kind);
    };
    for (let n = 0; n < 26; n++) spray(big[Math.floor(rnd() * big.length)], 0.5 + rnd() * 0.65, 0, 0.5 + rnd() * 1.3, 0.3 + rnd() * 0.9, 1.4, 0.42 + rnd() * 0.3);
    for (let n = 0; n < 70; n++) spray(big[Math.floor(rnd() * big.length)], 0.025 + rnd() * 0.035, 1, 1.6 + rnd() * 2.6, 0.4 + rnd() * 1.5, 2.6, 0.9 + rnd() * 0.5);
    const sg = new THREE.InstancedBufferGeometry();
    sg.index = quad.index; sg.setAttribute('position', quad.attributes.position);
    sg.setAttribute('aBase', new THREE.InstancedBufferAttribute(new Float32Array(base), 3));
    sg.setAttribute('aVel', new THREE.InstancedBufferAttribute(new Float32Array(vel), 3));
    sg.setAttribute('aSeed', new THREE.InstancedBufferAttribute(new Float32Array(seed), 4));
    sg.instanceCount = seed.length / 4;
    sg.boundingSphere = new THREE.Sphere(new THREE.Vector3(), 9);
    const mist = new THREE.Mesh(sg, sprayMat);
    mist.position.set(...O);
    mist.renderOrder = 2;
    mist.userData.inked = true;
    return { meshes: [water, mist, sign], type: type.name };
  }

  function update(time, lamps, winter) { U.uT.value = time % 3600; U.uNight.value = clamp(lamps); U.uWinter.value = winter; }
  function dispose() {
    waterMat.dispose(); sprayMat.dispose(); quad.dispose(); U.uStreak.value.dispose();
    for (const m of signMats.values()) { m.userData.tex.dispose(); m.dispose(); }
  }
  return { build, inStream, update, dispose };
}
