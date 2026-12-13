import * as THREE from 'three';
import { SUN_DIR, setClimate } from './world.js';

// Time of day, the season and the weather.
//
// The day runs in four parts, MORNING → DAY → EVENING → NIGHT, SEGMENT seconds each,
// each blending into the next over its last BLEND seconds: the sun (at night the moon)
// moves, the sky, haze and light change colour, and the street lights come on at dusk.
// Each new morning brings the next season (spring → summer → fall → winter): the trees
// turn (world.js recolours them), snow lies in winter. The weather changes now and then,
// at random, by what the season brings:
//
//   spring  clear, cloudy, showers, the odd fog
//   summer  clear, hazy cloud, rain showers, thunderstorms
//   fall    clear, cloudy, rain, fog
//   winter  clear (snow still lying), cloudy, snow, blizzards
//
// The road follows the weather: rain wets it (darker, less grip) and it dries slowly
// after; snow settles on it while it snows. `grip` (1 dry) goes to the tyres through
// world.js's surfaces.
//
//   const climate = createClimate({ scene, sun, hemi, camera, audio });
//   climate.update(dt, { shade, sky })   every frame; sky: the sky material's uniforms
//   climate.view()                       { segment, season, weather, grip, night, ... }
//   climate.lock = { time: 'cycle' | 'morning' | …, season: 'cycle' | 'spring' | …, weather: 'auto' | 'clear' | … }
//   climate.snapshot() / climate.adopt(s)   (online: the guest takes the host's)

export const SEGMENTS = ['morning', 'day', 'evening', 'night'];
export const SEASONS = ['spring', 'summer', 'fall', 'winter'];
export const WEATHERS = ['clear', 'cloudy', 'rain', 'storm', 'fog', 'snow', 'blizzard'];
const SEGMENT = 150, BLEND = 30; // s

const dir = (az, el) => { const e = el * Math.PI / 180; return new THREE.Vector3(Math.sin(az) * Math.cos(e), Math.sin(e), Math.cos(az) * Math.cos(e)); };
const C = (h) => new THREE.Color(h);
// The look of each part of the day (clear weather). The coast runs along +z with the sea
// toward +x: the sun comes up over the mountains and sets over the sea.
const LOOKS = {
  morning: {
    sun: dir(-2.2, 14), sunColor: C(0xffd6ae), sunI: 2.5, hemiSky: C(0xa8bce0), hemiGround: C(0x5a4a3c), hemiI: 0.62,
    zenith: C(0x5582c2), mid: C(0xbccbe2), horizon: C(0xf3c9a6), glow: C(0xffdcb4), disc: C(0xfff6e4), fog: C(0xe6cfbc), lamps: 0,
  },
  day: {
    sun: dir(0.4, 58), sunColor: C(0xfff3e0), sunI: 3.0, hemiSky: C(0xbcd2f0), hemiGround: C(0x6a5a46), hemiI: 0.78,
    zenith: C(0x2d6cc4), mid: C(0x8db4e4), horizon: C(0xcde0ef), glow: C(0xfff6dc), disc: C(0xffffff), fog: C(0xc6d9e8), lamps: 0,
  },
  evening: { // the golden hour the road was first built for
    sun: new THREE.Vector3(...SUN_DIR), sunColor: C(0xffb066), sunI: 3.1, hemiSky: C(0x8ea4d4), hemiGround: C(0x5c3b2a), hemiI: 0.62,
    zenith: C(0x3d5f9c), mid: C(0x9fa6c4), horizon: C(0xf4ab70), glow: C(0xffc27a), disc: C(0xfff0cc), fog: C(0xe7b48c), lamps: 0.15,
  },
  night: { // moonlight
    sun: dir(2.4, 42), sunColor: C(0x8ea8ff), sunI: 0.5, hemiSky: C(0x34487a), hemiGround: C(0x101018), hemiI: 0.42,
    zenith: C(0x050a1a), mid: C(0x0c1730), horizon: C(0x1b2746), glow: C(0x34466e), disc: C(0xe6ecff), fog: C(0x141d33), lamps: 1,
  },
};
// The weather: cloud cover (greys the sky, dims the sun), rain, snow, how thick the
// haze closes in, lightning, wind.
const WEATHER = {
  clear: { cloud: 0, rain: 0, snow: 0, fog: 0, storm: 0 },
  cloudy: { cloud: 0.65, rain: 0, snow: 0, fog: 0.12, storm: 0 },
  rain: { cloud: 0.82, rain: 0.6, snow: 0, fog: 0.3, storm: 0 },
  storm: { cloud: 1, rain: 1, snow: 0, fog: 0.45, storm: 1 },
  fog: { cloud: 0.5, rain: 0, snow: 0, fog: 1, storm: 0 },
  snow: { cloud: 0.72, rain: 0, snow: 0.55, fog: 0.4, storm: 0 },
  blizzard: { cloud: 0.92, rain: 0, snow: 1, fog: 0.75, storm: 0.3 },
};
const CHANCES = {
  spring: { clear: 0.45, cloudy: 0.25, rain: 0.24, fog: 0.06 },
  summer: { clear: 0.5, cloudy: 0.15, rain: 0.22, storm: 0.13 },
  fall: { clear: 0.4, cloudy: 0.25, rain: 0.2, fog: 0.15 },
  winter: { clear: 0.35, cloudy: 0.2, snow: 0.3, blizzard: 0.15 },
};
const SEASON_W = { spring: [1, 0, 0, 0], summer: [0, 1, 0, 0], fall: [0, 0, 1, 0], winter: [0, 0, 0, 1] };
const LOCK_KEY = 'touge101-climate';

function roll(season) {
  let r = Math.random();
  for (const [k, p] of Object.entries(CHANCES[season])) { if ((r -= p) <= 0) return k; }
  return 'clear';
}

export function createClimate({ scene, sun, hemi, audio } = {}) {
  let saved = {};
  try { saved = JSON.parse(localStorage.getItem(LOCK_KEY) || '{}'); } catch {}
  const lock = { time: 'cycle', season: 'cycle', weather: 'auto', ...saved.lock };
  // Where the clock and calendar are (kept across reloads).
  let t = saved.t ?? SEGMENT * 2 + 20;         // seconds into the day (starts in the evening)
  let seasonI = saved.season ?? 0;
  let weather = saved.weather ?? 'clear';
  let rollT = 40 + Math.random() * 60;         // till the weather may change
  const W = { ...WEATHER[weather] };           // the weather as it is now, easing toward `weather`
  let wet = W.rain, roadSnow = W.snow * 0.8, landSnow = seasonI === 3 ? 0.6 : 0;
  const seasonW = new THREE.Vector4(...SEASON_W[SEASONS[seasonI]]);
  let flash = 0, nextBolt = 6, saveT = 0;
  let toast = null; // what changed, for the HUD to call out
  // Online, a guest follows the host's sky (adopt): its own locks and rolls are set aside
  // till the room closes. { run }: whether the host's clock is running.
  let remote = null;

  // ---- falling rain and snow round the camera ----
  const RAIN_N = 4200, SNOW_N = 3600, BOX = 56, TALL = 26;
  const rainPos = new Float32Array(RAIN_N * 6);
  const rainSeed = new Float32Array(RAIN_N * 3);
  for (let k = 0; k < RAIN_N; k++) rainSeed.set([Math.random() * BOX, Math.random() * TALL, Math.random() * BOX], k * 3);
  const rainGeo = new THREE.BufferGeometry();
  rainGeo.setAttribute('position', new THREE.BufferAttribute(rainPos, 3));
  const rainMat = new THREE.LineBasicMaterial({ color: 0xbcd0e6, transparent: true, opacity: 0.5, depthWrite: false, fog: false });
  rainMat.userData.outlineParameters = { visible: false };
  const rain = new THREE.LineSegments(rainGeo, rainMat);
  rain.frustumCulled = false; rain.visible = false; rain.renderOrder = 6;
  const snowPos = new Float32Array(SNOW_N * 3), snowSeed = new Float32Array(SNOW_N * 4);
  for (let k = 0; k < SNOW_N; k++) snowSeed.set([Math.random() * BOX, Math.random() * TALL, Math.random() * BOX, Math.random() * 6.28], k * 4);
  const snowGeo = new THREE.BufferGeometry();
  snowGeo.setAttribute('position', new THREE.BufferAttribute(snowPos, 3));
  const flake = (() => {
    const c = document.createElement('canvas'); c.width = c.height = 32;
    const g = c.getContext('2d');
    const gr = g.createRadialGradient(16, 16, 0, 16, 16, 16);
    gr.addColorStop(0, 'rgba(255,255,255,1)'); gr.addColorStop(0.5, 'rgba(255,255,255,0.9)'); gr.addColorStop(1, 'rgba(255,255,255,0)');
    g.fillStyle = gr; g.fillRect(0, 0, 32, 32);
    return new THREE.CanvasTexture(c);
  })();
  const snowMat = new THREE.PointsMaterial({ color: 0xffffff, size: 0.16, map: flake, transparent: true, depthWrite: false, sizeAttenuation: true, fog: false });
  snowMat.userData.outlineParameters = { visible: false };
  const snowPts = new THREE.Points(snowGeo, snowMat);
  snowPts.frustumCulled = false; snowPts.visible = false; snowPts.renderOrder = 6;
  scene.add(rain, snowPts);
  let fallT = 0;

  // ---- the mix of the day's looks at time t ----
  const look = {
    sun: new THREE.Vector3(), sunColor: new THREE.Color(), hemiSky: new THREE.Color(), hemiGround: new THREE.Color(),
    zenith: new THREE.Color(), mid: new THREE.Color(), horizon: new THREE.Color(), glow: new THREE.Color(), disc: new THREE.Color(), fog: new THREE.Color(),
    sunI: 0, hemiI: 0, lamps: 0,
  };
  const weights = [0, 0, 0, 0];
  function dayMix() {
    const L = SEGMENT * 4;
    const tt = remote || lock.time === 'cycle' ? ((t % L) + L) % L : SEGMENTS.indexOf(lock.time) * SEGMENT + SEGMENT * 0.4;
    const seg = Math.floor(tt / SEGMENT), into = tt - seg * SEGMENT;
    const b = THREE.MathUtils.smoothstep(into, SEGMENT - BLEND, SEGMENT);
    weights.fill(0);
    weights[seg] += 1 - b; weights[(seg + 1) % 4] += b;
    const ks = ['sunColor', 'hemiSky', 'hemiGround', 'zenith', 'mid', 'horizon', 'glow', 'disc', 'fog'];
    for (const k of ks) look[k].setRGB(0, 0, 0);
    look.sun.set(0, 0, 0); look.sunI = look.hemiI = look.lamps = 0;
    SEGMENTS.forEach((name, n) => {
      const w = weights[n];
      if (!w) return;
      const L0 = LOOKS[name];
      for (const k of ks) { look[k].r += L0[k].r * w; look[k].g += L0[k].g * w; look[k].b += L0[k].b * w; }
      look.sun.addScaledVector(L0.sun, w);
      look.sunI += L0.sunI * w; look.hemiI += L0.hemiI * w; look.lamps += L0.lamps * w;
    });
    // between the day and the night the sun has set and the moon's not up: dimmer
    const dusk = 4 * Math.min(weights[2], weights[3]) * Math.max(weights[2], weights[3]) + 4 * Math.min(weights[3], weights[0]) * Math.max(weights[3], weights[0]);
    look.sunI *= 1 - 0.6 * Math.min(1, dusk);
    look.sun.normalize();
    return { seg, b };
  }
  const grey = new THREE.Color();
  const greyed = (c, k, bright) => { grey.setRGB(1, 1, 1).multiplyScalar(c.r * 0.3 + c.g * 0.59 + c.b * 0.11).multiplyScalar(bright); return c.lerp(grey, k); };

  const CALLS = { clear: 'CLEARING UP', cloudy: 'CLOUDING OVER', rain: 'RAIN · WET ROAD', storm: 'THUNDERSTORM · WET ROAD', fog: 'FOG ROLLING IN', snow: 'SNOW · SLIPPERY', blizzard: 'BLIZZARD · ICY ROAD' };
  function setWeather(w, why) {
    if (w === weather) return;
    weather = w;
    toast = why ?? null;
  }

  function update(dt, { shade = 0, sky = null, camera = null, cover = null } = {}) {
    // The clock; a new day brings the next season.
    const before = Math.floor(t / (SEGMENT * 4)), segBefore = Math.floor(t / SEGMENT) % 4;
    const runs = remote ? remote.run : lock.time === 'cycle';
    if (runs) t += dt;
    const day = Math.floor(t / (SEGMENT * 4)), seg = Math.floor(t / SEGMENT) % 4;
    if (remote) { if (seg !== segBefore && runs) toast = SEGMENTS[seg].toUpperCase(); } // (season and weather: the host's)
    else if (day !== before && lock.season === 'cycle') {
      seasonI = (seasonI + 1) % 4;
      toast = `${SEASONS[seasonI].toUpperCase()} COMES`;
      if (lock.weather === 'auto') { setWeather(roll(SEASONS[seasonI])); rollT = 60 + Math.random() * 120; }
    } else if (seg !== segBefore && lock.time === 'cycle') toast = SEGMENTS[seg].toUpperCase();
    if (!remote && lock.season !== 'cycle') seasonI = SEASONS.indexOf(lock.season);
    const season = SEASONS[seasonI];
    // The weather changes now and then (what the season brings).
    if (remote) { /* the host's */ } else if (lock.weather === 'auto') {
      if ((rollT -= dt) <= 0) {
        rollT = 70 + Math.random() * 150;
        const w = roll(season);
        if (w !== weather) setWeather(w, CALLS[w]);
      }
      if (!CHANCES[season][weather]) setWeather(roll(season)); // (out of season: the season's own)
    } else weather = lock.weather;
    const target = WEATHER[weather];
    const ease = Math.min(1, dt / 18);
    for (const k of Object.keys(W)) W[k] += (target[k] - W[k]) * ease;
    // The season's colours turn over a few seconds; snow lies in winter.
    const sw = SEASON_W[season];
    seasonW.x += (sw[0] - seasonW.x) * Math.min(1, dt / 6); seasonW.y += (sw[1] - seasonW.y) * Math.min(1, dt / 6);
    seasonW.z += (sw[2] - seasonW.z) * Math.min(1, dt / 6); seasonW.w += (sw[3] - seasonW.w) * Math.min(1, dt / 6);
    const lie = season === 'winter' ? 0.55 + 0.45 * Math.min(1, W.snow * 1.5) : 0;
    landSnow += (lie - landSnow) * Math.min(1, dt / (lie > landSnow ? 25 : 60));
    // The road: wet with the rain (and the melt), dries slowly; snow on it while it snows.
    const wetTo = Math.max(W.rain, landSnow > 0.3 && season !== 'winter' ? 0.5 : 0);
    wet += (wetTo - wet) * Math.min(1, dt / (wetTo > wet ? 14 : 70));
    roadSnow += (W.snow * 0.85 - roadSnow) * Math.min(1, dt / (W.snow > roadSnow ? 30 : 50));
    const cold = season === 'winter' ? 0.03 : 0;
    const grip = Math.max(0.55, 1 - 0.24 * wet - 0.42 * roadSnow - cold);

    // The light.
    dayMix();
    const night = weights[3];
    const bright = 1 - 0.85 * night;
    const cl = W.cloud;
    for (const k of ['zenith', 'mid', 'horizon', 'glow', 'fog']) greyed(look[k], cl * 0.85, k === 'zenith' ? 0.75 : 0.95);
    look.glow.multiplyScalar(1 - cl * 0.8);
    SUN_DIR[0] = look.sun.x; SUN_DIR[1] = look.sun.y; SUN_DIR[2] = look.sun.z;
    // lightning
    if (W.storm > 0.5 && (nextBolt -= dt) <= 0) {
      nextBolt = 4 + Math.random() * 12;
      flash = 1;
      const delay = 0.4 + Math.random() * 2.5;
      setTimeout(() => audio?.thunder?.(0.6 + Math.random() * 0.4), delay * 1000);
    }
    flash = Math.max(0, flash - dt * 3.2);
    const fl = flash > 0 ? flash * (0.6 + 0.4 * Math.sin(flash * 40)) : 0;
    sun.color.copy(look.sunColor);
    sun.intensity = look.sunI * (1 - 0.75 * cl);
    hemi.color.copy(look.hemiSky).lerp(grey.setRGB(0.6, 0.62, 0.66).multiplyScalar(bright), cl * 0.5);
    hemi.groundColor.copy(look.hemiGround);
    hemi.intensity = (look.hemiI * (1 + 0.15 * cl) + fl * 2.5) * (1 - 0.8 * shade);
    if (scene.fog) {
      scene.fog.color.copy(look.fog);
      // Valley mist on a still morning (more in spring and fall), lifting as the day warms.
      const mist = weights[0] * (0.6 * seasonW.x + 0.35 * seasonW.y + 0.7 * seasonW.z + 0.45 * seasonW.w) * (1 - W.rain * 0.5);
      const f = Math.max(W.fog, mist);
      scene.fog.near = THREE.MathUtils.lerp(180, 12, f) * (1 - 0.35 * night);
      scene.fog.far = THREE.MathUtils.lerp(2100, 230, Math.pow(f, 0.7)) * (1 - 0.3 * night);
      if (scene.background?.isColor) scene.background.copy(look.fog);
    }
    if (sky) {
      sky.zenith.value.copy(look.zenith).lerp(grey.setRGB(1, 1, 1), fl * 0.6);
      sky.mid.value.copy(look.mid).lerp(grey.setRGB(1, 1, 1), fl * 0.5);
      sky.horizon.value.copy(look.horizon);
      sky.glow.value.copy(look.glow);
      sky.disc.value.copy(look.disc).multiplyScalar(1 - cl * 0.9);
      sky.sunDir.value.copy(look.sun);
      if (sky.night) sky.night.value = night * (1 - cl);
      if (sky.cloud) sky.cloud.value = cl;
    }
    const lamps = Math.max(look.lamps, Math.min(1, cl * W.fog * 0.6 + W.storm * 0.5));
    setClimate({
      season: [seasonW.x, seasonW.y, seasonW.z, seasonW.w], snow: landSnow, roadSnow, wet, grip,
      lamps, petals: season === 'spring' || season === 'fall' ? season : 'none', sunShafts: weights[2] * (1 - cl),
    });

    // Rain and snow round the camera.
    if (camera) {
      fallT += dt;
      const cp = camera.position;
      rain.visible = W.rain > 0.03;
      if (rain.visible) {
        const n = Math.floor(RAIN_N * Math.min(1, W.rain)), wind = 2 + W.storm * 5, sp = 17, len = 0.7;
        for (let k = 0; k < n; k++) {
          const s0 = rainSeed[k * 3], s1 = rainSeed[k * 3 + 1], s2 = rainSeed[k * 3 + 2];
          const y = TALL - ((s1 + fallT * sp) % TALL);
          const x = ((s0 + fallT * wind - cp.x) % BOX + BOX) % BOX - BOX / 2;
          const z = ((s2 - cp.z) % BOX + BOX) % BOX - BOX / 2;
          const o = k * 6;
          if (cover?.(cp.x + x, cp.z + z)) { rainPos[o + 1] = rainPos[o + 4] = -1e5; continue; } // (under a tunnel's roof: none)
          rainPos[o] = cp.x + x; rainPos[o + 1] = cp.y - 8 + y; rainPos[o + 2] = cp.z + z;
          rainPos[o + 3] = cp.x + x - wind / sp * len; rainPos[o + 4] = cp.y - 8 + y + len; rainPos[o + 5] = cp.z + z;
        }
        rainGeo.setDrawRange(0, n * 2);
        rainGeo.attributes.position.needsUpdate = true;
        rainMat.opacity = 0.35 + 0.25 * W.rain;
        rainMat.color.setRGB(0.74, 0.82, 0.9).multiplyScalar(0.35 + 0.65 * bright + fl);
      }
      snowPts.visible = W.snow > 0.03;
      if (snowPts.visible) {
        const n = Math.floor(SNOW_N * Math.min(1, W.snow)), wind = 0.6 + W.storm * 9, sp = 1.3 + W.storm * 2;
        for (let k = 0; k < n; k++) {
          const s0 = snowSeed[k * 4], s1 = snowSeed[k * 4 + 1], s2 = snowSeed[k * 4 + 2], ph = snowSeed[k * 4 + 3];
          const y = TALL - ((s1 + fallT * sp) % TALL);
          const x = ((s0 + fallT * wind + Math.sin(fallT * 0.9 + ph) * 0.8 - cp.x) % BOX + BOX) % BOX - BOX / 2;
          const z = ((s2 + Math.cos(fallT * 0.7 + ph) * 0.8 - cp.z) % BOX + BOX) % BOX - BOX / 2;
          snowPos[k * 3] = cp.x + x; snowPos[k * 3 + 1] = cover?.(cp.x + x, cp.z + z) ? -1e5 : cp.y - 8 + y; snowPos[k * 3 + 2] = cp.z + z;
        }
        snowGeo.setDrawRange(0, n);
        snowGeo.attributes.position.needsUpdate = true;
        snowMat.color.setRGB(1, 1, 1).multiplyScalar(0.4 + 0.6 * bright);
      }
    }
    audio?.ambience?.({ rain: W.rain * (1 - 0.85 * shade), wind: (W.storm * 0.7 + W.snow * W.storm) * (1 - 0.85 * shade) }); // (muffled in a tunnel)

    if (!remote && (saveT += dt) > 3) { saveT = 0; save(); } // (the host's sky isn't ours to keep)
    view.cache = { season, weather, grip, night, wet, roadSnow, lamps, cloud: cl, sunVisible: (1 - cl) * (1 - night) };
  }
  function save() { localStorage.setItem(LOCK_KEY, JSON.stringify({ t, season: seasonI, weather, lock })); }
  function view() {
    const L = SEGMENT * 4, tt = remote || lock.time === 'cycle' ? ((t % L) + L) % L : SEGMENTS.indexOf(lock.time) * SEGMENT;
    return { ...(view.cache ?? {}), segment: SEGMENTS[Math.floor(tt / SEGMENT)] };
  }
  return {
    update, view,
    get lock() { return lock; },
    setLock(k, v) { lock[k] = v; if (k === 'time' && v !== 'cycle') t = SEGMENTS.indexOf(v) * SEGMENT + SEGMENT * 0.4; save(); },
    takeToast() { const x = toast; toast = null; return x; },
    // The sky as it is here, for the guests: the clock as shown (a held time: that time),
    // whether it runs, the season, the weather, how far it's come in, the road and the land.
    snapshot() {
      const runs = remote ? remote.run : lock.time === 'cycle';
      const tt = remote || runs ? t : SEGMENTS.indexOf(lock.time) * SEGMENT + SEGMENT * 0.4;
      const r2 = (x) => Math.round(x * 100) / 100;
      return [Math.round(tt * 10) / 10, runs ? 1 : 0, seasonI, WEATHERS.indexOf(weather), r2(wet), r2(roadSnow), r2(landSnow), ...Object.values(W).map(r2)];
    },
    // Follow the host's (null: back to our own, as we left it).
    adopt(s) {
      if (!s) { if (remote) { remote = null; rollT = 40 + Math.random() * 60; } return; }
      const [tt, run, si, wi, wt, rs, ls, ...w] = s;
      remote = { run: !!run };
      if (Math.abs(tt - t) > 2) t = tt;
      seasonI = si;
      const was = weather;
      weather = WEATHERS[wi] ?? weather;
      if (weather !== was) toast = CALLS[weather] ?? null;
      wet = wt ?? wet; roadSnow = rs ?? roadSnow; landSnow = ls ?? landSnow;
      Object.keys(W).forEach((k, n) => { if (w[n] != null) W[k] = w[n]; });
    },
  };
}
