// Car sounds with Web Audio. Each car has an engine voice (recorded loops blended by revs
// and throttle, see BANK below), a recorded tyre squeal (assets/sounds/tyres), gearbox whine,
// exhaust pops on a lift, and wind; contacts thud. Everything follows the physics state, so
// what you hear is what the car is doing: revs, throttle, tyres past their grip, speed.
// The mix is adjustable (audio.settings, saved between visits; soundPanel() edits it).
//
//   const audio = createAudio();
//   const v = audio.voice();             // one per car
//   v.update(dt, driver.state, { pan, gain });   // every frame
//   const F = audio.voice().feel;        // what it is playing, as numbers (feel.js)
//   audio.thud(strength, pan);           // a hit (m/s closing speed)
//   audio.beep(freq, seconds);           // start lights
//   audio.bell(vol, pan); audio.rumble(level);   // a level crossing's bell, a train going by
//   audio.toggle();                      // mute / unmute
//   audio.setSetting('engine', 0.8);     // see DEFAULTS / PRESETS
//
// Browsers only start sound after a click or key press: until then it's silent, and the
// first input anywhere on the page starts it (audio.needsGesture says whether it's waiting).

import { createFeel } from './feel.js';

let noiseBuffer = null;
function noise(ctx) {
  if (noiseBuffer) return noiseBuffer;
  const len = ctx.sampleRate * 2;
  noiseBuffer = ctx.createBuffer(1, len, ctx.sampleRate);
  const d = noiseBuffer.getChannelData(0);
  for (let i = 0; i < len; i++) d[i] = Math.random() * 2 - 1;
  return noiseBuffer;
}

// What can be tuned. Volumes are multipliers on the stock mix.
export const DEFAULTS = {
  master: 0.5,   // overall volume
  engine: 1,     // engine loops
  tone: 0.7,     // 0 muffled (as from the cabin) … 1 raw (open exhaust)
  pitch: 0,      // engine pitch offset, semitones
  whine: 1,      // gearbox whine
  pops: 0.6,     // exhaust pops and crackle when you lift at high revs (0 = off)
  tyres: 1,      // tyre squeal
  wind: 1,       // wind noise
  road: 1,       // the road under the tyres, and what knocks them
  music: 1,      // background music (menu and driving)
  weather: 1,    // rain, wind and thunder
};
export const PRESETS = {
  Stock: {},
  Track: { tone: 1, pitch: 1, whine: 1.4, pops: 1, engine: 1.15 },
  Cabin: { tone: 0.25, whine: 0.5, pops: 0.3, wind: 0.6, road: 0.7, tyres: 0.8 },
  Calm: { master: 0.3, engine: 0.7, pops: 0, whine: 0.5, tyres: 0.7, wind: 0.6, road: 0.7 },
};
const SETTINGS_KEY = 'soundSettings';
// The stock mix under the settings: engine (and its gearbox whine) and tyres sit lower,
// whatever the saved settings are.
const ENGINE_MIX = 0.58, TYRE_MIX = 0.55, ROAD_MIX = 2.4;
// ...and the music a little higher.
const MUSIC_MIX = 1.35;

export function createAudio() {
  const AC = window.AudioContext || window.webkitAudioContext;
  if (!AC) return { voice: () => ({ update() {}, dispose() {} }), thud() {}, beep() {}, bell() {}, rumble() {}, music() {}, holdMusic() {}, ambience() {}, thunder() {}, toggle() {}, setSetting() {}, settings: { ...DEFAULTS }, get on() { return false; }, needsGesture: false };
  const ctx = new AC();
  let saved = {};
  try { saved = JSON.parse(localStorage.getItem(SETTINGS_KEY) || '{}'); } catch {}
  const settings = { ...DEFAULTS, ...saved };
  const master = ctx.createGain();
  // A gentle compressor keeps two engines and a crash from clipping.
  const comp = ctx.createDynamicsCompressor();
  comp.threshold.value = -14; comp.ratio.value = 4; comp.attack.value = 0.005; comp.release.value = 0.2;
  master.connect(comp).connect(ctx.destination);
  // Blows (a wheel up a kerb, a landing, a crash) have their own way out, or each would duck everything else.
  const blows = ctx.createGain(), limit = ctx.createDynamicsCompressor();
  limit.threshold.value = -8; limit.ratio.value = 12; limit.attack.value = 0.002; limit.release.value = 0.08;
  blows.connect(limit).connect(ctx.destination);
  let on = localStorage.getItem('sound') !== 'off';
  master.gain.value = blows.gain.value = on ? settings.master : 0;

  const wake = () => { if (ctx.state === 'suspended') ctx.resume(); };
  for (const ev of ['pointerdown', 'keydown']) addEventListener(ev, wake, { capture: true });

  const set = (param, value, tc = 0.03) => param.setTargetAtTime(value, ctx.currentTime, tc);

  // ---- engine: recorded loops (assets/sounds/bac-mono, from markeasting/engine-audio) ----
  // Four loops: on and off the throttle, each at low and high revs. Every frame each is
  // pitched from the rpm it was recorded at to the engine's revs, and they're mixed with
  // equal-power crossfades: low → high across 3000–6500 rpm, off → on with the throttle.
  // A limiter loop comes in at the redline; gearbox whine follows road speed.
  const BANK = {
    on_low: { rpm: 1000, vol: 0.18, secs: 9.383729 }, off_low: { rpm: 1000, vol: 0.18, secs: 5.937062 },
    on_high: { rpm: 1000, vol: 0.18, secs: 11.149042 }, off_high: { rpm: 1000, vol: 0.18, secs: 9.491667 },
    limiter: { vol: 0.12 }, tranny_on: { vol: 0.08, secs: 10 }, tranny_off: { vol: 0.05, secs: 2.275193 },
  };
  // `secs`: the turn of a packed loop (.m4a). Encoders put silence at both ends, so each was
  // packed with a quarter second of itself before and after: any whole turn inside it joins up
  // (tools/pack-loops.py). Those without are exact as they are (.wav).
  const LEAD = 0.15;
  const buffers = {};
  const load = (k, url) => fetch(url).then((r) => r.arrayBuffer()).then((b) => ctx.decodeAudioData(b))
    .then((buf) => { buffers[k] = buf; }).catch((err) => console.warn(`sound: ${url} not loaded`, err));
  // Tyres: a steady squeal loop and the bite at its start, cut from the handbrake-turn
  // recording in assets/sounds/tyres (squeal around 1.4 kHz, rumble filtered out).
  const loaded = Promise.all([
    ...Object.keys(BANK).map((k) => load(k, `./assets/sounds/bac-mono/${k}.${BANK[k].secs ? 'm4a' : 'wav'}`)),
    load('squeal', './assets/sounds/tyres/squeal_loop.wav'),
    load('chirp', './assets/sounds/tyres/squeal_chirp.wav'),
  ]);
  const fade = (x, a, b) => {
    const t = Math.min(1, Math.max(0, (x - a) / (b - a)));
    return [Math.cos((1 - t) * 0.5 * Math.PI), Math.cos(t * 0.5 * Math.PI)]; // [to b, to a]
  };

  function voice() {
    const out = ctx.createGain();
    const pan = ctx.createStereoPanner();
    out.connect(pan).connect(master);
    // Engine bus: the loops go through a low-pass, the "tone" setting (cabin … open pipe).
    const eng = ctx.createGain();
    const etone = ctx.createBiquadFilter();
    etone.type = 'lowpass'; etone.Q.value = 0.5;
    eng.connect(etone).connect(out);

    // Engine loops, started (each from its own point, so two cars don't phase) once loaded.
    const loops = {};
    loaded.then(() => {
      if (disposed) return;
      for (const k of Object.keys(BANK)) {
        if (!buffers[k]) continue;
        const src = ctx.createBufferSource();
        src.buffer = buffers[k];
        src.loop = true;
        const g = ctx.createGain();
        g.gain.value = 0;
        src.connect(g).connect(k.startsWith('tranny') ? out : eng);
        const { secs } = BANK[k];
        if (secs) { src.loopStart = LEAD; src.loopEnd = LEAD + secs; }
        src.start(0, secs ? LEAD + Math.random() * secs : Math.random() * buffers[k].duration);
        loops[k] = { src, g };
      }
      if (buffers.squeal) {
        for (const c of Object.values(cries)) {
          c.src = ctx.createBufferSource();
          c.src.buffer = buffers.squeal; c.src.loop = true;
          c.src.connect(c.g);
          c.src.start(0, Math.random() * buffers.squeal.duration);
        }
      }
    });
    let disposed = false, thr = 0, lastThr = 0, popsLeft = 0, chirpReady = true, wobble = 0;

    // Tyres: the recorded squeal, one for each axle (feel.js): the front higher, the rear lower, both from before the
    // grip gives out. Under them a soft band-passed noise: the front scrubbing as the steering goes light.
    const feel = createFeel(), cries = {};
    for (const k of ['front', 'rear']) {
      const g = ctx.createGain(), lp = ctx.createBiquadFilter(); g.gain.value = 0;
      lp.type = 'lowpass'; lp.frequency.value = 2000; g.connect(lp).connect(out); cries[k] = { g, lp, src: null };
    }
    const tyreSrc = ctx.createBufferSource();
    tyreSrc.buffer = noise(ctx); tyreSrc.loop = true;
    const tbp = ctx.createBiquadFilter();
    tbp.type = 'bandpass'; tbp.frequency.value = 400; tbp.Q.value = 2;
    const tyre = ctx.createGain(); tyre.gain.value = 0;
    tyreSrc.connect(tbp).connect(tyre).connect(out);
    tyreSrc.start();

    // Wind: low-passed noise growing with the square of speed.
    const windSrc = ctx.createBufferSource();
    windSrc.buffer = noise(ctx); windSrc.loop = true;
    windSrc.playbackRate.value = 0.7;
    const wlp = ctx.createBiquadFilter();
    wlp.type = 'lowpass'; wlp.frequency.value = 500;
    const wind = ctx.createGain(); wind.gain.value = 0;
    windSrc.connect(wlp).connect(wind).connect(out);
    windSrc.start();

    // The road: a low band and a high one of the same noise, set by what it is driving on; stones under it on a track,
    // a hiss in the wet, and the floor or the sills when they touch down.
    const roadSrc = ctx.createBufferSource(); roadSrc.buffer = noise(ctx); roadSrc.loop = true;
    const band = (type, f, q) => { const b = ctx.createBiquadFilter(), g = ctx.createGain(); b.type = type; b.frequency.value = f; b.Q.value = q; g.gain.value = 0; roadSrc.connect(b).connect(g).connect(out); return { b, g }; };
    const lowRoad = band('bandpass', 250, 0.7), highRoad = band('bandpass', 900, 0.8), wetRoad = band('bandpass', 3000, 0.6), scrape = band('bandpass', 1900, 0.9);
    roadSrc.start(0, Math.random());
    // Turbo: a whistle that climbs with the boost.
    const turbo = ctx.createOscillator(), tg0 = ctx.createGain(); turbo.type = 'sine'; tg0.gain.value = 0; turbo.connect(tg0).connect(out); turbo.start();
    // A tunnel: what the car says comes back off the walls.
    const echo = ctx.createGain(), delay = ctx.createDelay(0.5), back = ctx.createGain(), dull = ctx.createBiquadFilter();
    echo.gain.value = 0; delay.delayTime.value = 0.085; back.gain.value = 0.5; dull.type = 'lowpass'; dull.frequency.value = 2200;
    out.connect(echo).connect(delay).connect(dull).connect(pan); dull.connect(back).connect(delay);

    return {
      feel, out, // (dev: what it plays, and where to listen to it)
      update(dt, s, { pan: p = 0, gain = 1, tunnel = 0 } = {}) {
        const F = feel.update(dt, s, { tunnel });
        if (ctx.state !== 'running') return;
        const S = settings;
        const eg = gain * S.engine * ENGINE_MIX;
        const rpm = Math.max(800, s.rpm || 0);
        const redline = s.redline || 8400;
        // The throttle as heard: what the engine is really given (nothing while the clutch is open for a shift, or on
        // the limiter), eased a touch so a lift doesn't click.
        const pedal = F.load;
        thr += (pedal - thr) * Math.min(1, dt * 20);
        set(etone.frequency, 700 * Math.pow(18000 / 700, S.tone), 0.05);
        const [high, low] = fade(rpm, 3000, 6500);
        const [on, off] = fade(thr, 0, 1);
        const mix = { on_low: on * low, off_low: off * low, on_high: on * high, off_high: off * high };
        for (const [k, w] of Object.entries(mix)) {
          const l = loops[k];
          if (!l) continue;
          set(l.src.detune, (rpm - BANK[k].rpm) * 0.2 + S.pitch * 100, 0.01);
          set(l.g.gain, w * BANK[k].vol * eg, 0.02);
        }
        if (loops.limiter) set(loops.limiter.g.gain, Math.min(1, Math.max(0, (rpm - redline * 0.93) / (redline * 0.07))) * BANK.limiter.vol * eg, 0.02);
        const v = s.vel ? s.vel.length() : 0;
        const moving = s.gear > 0 && v > 1 ? 1 : 0;
        const wg = gain * S.whine * ENGINE_MIX;
        if (loops.tranny_on) { set(loops.tranny_on.src.detune, v * 25 - 400, 0.05); set(loops.tranny_on.g.gain, on * moving * BANK.tranny_on.vol * wg, 0.05); }
        if (loops.tranny_off) { set(loops.tranny_off.src.detune, v * 18 - 900, 0.05); set(loops.tranny_off.g.gain, off * moving * BANK.tranny_off.vol * wg, 0.05); }

        // Exhaust pops: snapping off the throttle from high revs leaves a burst of crackle
        // that thins out as the revs fall.
        if (S.pops > 0) {
          if (lastThr > 0.6 && pedal < 0.15 && rpm > 4500) popsLeft = 0.5 + Math.random() * 0.6;
          if (popsLeft > 0) {
            popsLeft -= dt;
            if (rpm > 3000 && Math.random() < dt * 14 * Math.min(1, popsLeft * 2)) pop(out, S.pops * gain);
          }
        }
        lastThr = pedal;

        const tg = gain * S.tyres * TYRE_MIX;
        wobble += dt;
        for (const k of ['front', 'rear']) {
          const c = cries[k]; if (!c.src) continue;
          set(c.g.gain, F[k] * tg, 0.04);
          const shake = F.spin > 0.3 ? Math.sin(wobble * 157) * 0.03 * F.spin : 0; // (a spinning or locked tyre chatters)
          set(c.src.playbackRate, F[k + 'Pitch'] + Math.sin(wobble * (k === 'front' ? 7.3 : 5.9)) * 0.012 + shake, 0.05);
          set(c.lp.frequency, k === 'front' ? 5000 : 2600, 0.1);
        }
        const cry = Math.max(F.frontCry, F.rearCry);
        // The bite: a sharp chirp when the tyres break away, re-armed once they grip again.
        if (chirpReady && cry > 0.45 && v > 8 && buffers.chirp) { chirpReady = false; oneShot(buffers.chirp, out, 0.3 * tg * F.dry, (F.frontCry > F.rearCry ? 0.95 : 0.8) + Math.random() * 0.1); }
        if (cry < 0.12) chirpReady = true;
        set(tyre.gain, F.scrub * 0.22 * tg, 0.06);
        // the road, the wet, the stones
        const rg = gain * S.road;
        set(lowRoad.g.gain, F.road * ROAD_MIX * rg, 0.08); set(highRoad.g.gain, F.road * ROAD_MIX * 0.45 * rg, 0.08);
        set(lowRoad.b.frequency, F.low, 0.1); set(highRoad.b.frequency, F.high, 0.1);
        set(wetRoad.g.gain, F.hiss * 0.22 * rg, 0.12); set(scrape.g.gain, F.scrape * 0.5 * rg, 0.02);
        if (F.stones > 0 && Math.random() < dt * F.stones * (5 + 2 * v)) pebble(out, (0.03 + Math.random() * 0.07) * rg);
        if (F.knock) thud(F.knock * 5 * rg, Math.max(-1, Math.min(1, p + F.knockPan * -0.35)), 120 + 180 * F.knock);
        if (F.abs) tick(out, 0.09 * rg, 95, 0.03);
        if (F.clack) tick(out, 0.07 * F.clack * wg, 200, 0.02, 1200);
        set(turbo.frequency, F.whistleHz, 0.05); set(tg0.gain, F.whistle * 0.012 * eg, 0.05);
        if (F.dump) sweep(out, 0.16 * F.dump * eg);
        set(echo.gain, tunnel * 0.4, 0.2);
        set(wind.gain, Math.min(0.3, (v / 60) ** 2 * 0.22) * gain * S.wind, 0.2);
        set(wlp.frequency, 300 + v * 12, 0.2);
        set(pan.pan, Math.max(-1, Math.min(1, p)), 0.1);
      },
      dispose() {
        disposed = true;
        for (const l of Object.values(loops)) l.src.stop();
        for (const c of Object.values(cries)) c.src?.stop(); tyreSrc.stop(); windSrc.stop(); roadSrc.stop(); turbo.stop(); dull.disconnect();
        out.disconnect();
      },
    };
  }

  function oneShot(buf, dest, g, rate = 1) {
    const src = ctx.createBufferSource();
    src.buffer = buf; src.playbackRate.value = rate;
    const gn = ctx.createGain(); gn.gain.value = g;
    src.connect(gn).connect(dest);
    src.start();
  }

  // A short dry knock: a tone and, with `click` (Hz), a sharper one on top.
  function tick(dest, g, f, secs, click = 0) {
    const t = ctx.currentTime;
    for (const [hz, a] of click ? [[f, 1], [click, 0.4]] : [[f, 1]]) {
      const o = ctx.createOscillator(), og = ctx.createGain();
      o.type = 'triangle'; o.frequency.value = hz; og.gain.setValueAtTime(g * a, t); og.gain.exponentialRampToValueAtTime(0.0005, t + secs * 2);
      o.connect(og).connect(dest); o.start(t); o.stop(t + secs * 2 + 0.01);
    }
  }
  // A stone off the floor.
  function pebble(dest, g) { tick(dest, g, 1400 + Math.random() * 2600, 0.006 + Math.random() * 0.01); }
  // The turbo let go: a breath of air, falling.
  function sweep(dest, g) {
    const t = ctx.currentTime, src = ctx.createBufferSource(), bp = ctx.createBiquadFilter(), gn = ctx.createGain();
    src.buffer = noise(ctx); bp.type = 'bandpass'; bp.Q.value = 1.5; bp.frequency.setValueAtTime(6000, t); bp.frequency.exponentialRampToValueAtTime(1500, t + 0.25);
    gn.gain.setValueAtTime(0.0001, t); gn.gain.exponentialRampToValueAtTime(g, t + 0.02); gn.gain.exponentialRampToValueAtTime(0.0005, t + 0.28);
    src.connect(bp).connect(gn).connect(dest); src.start(t, Math.random()); src.stop(t + 0.3);
  }

  // One exhaust pop: a few ms of band-passed noise with a low thump under it.
  function pop(dest, g) {
    const t = ctx.currentTime;
    const src = ctx.createBufferSource();
    src.buffer = noise(ctx);
    const bp = ctx.createBiquadFilter();
    bp.type = 'bandpass'; bp.frequency.value = 500 + Math.random() * 1100; bp.Q.value = 1.2;
    const gn = ctx.createGain();
    const peak = (0.12 + Math.random() * 0.18) * g;
    gn.gain.setValueAtTime(peak, t);
    gn.gain.exponentialRampToValueAtTime(0.001, t + 0.03 + Math.random() * 0.05);
    src.connect(bp).connect(gn).connect(dest);
    src.start(t, Math.random() * 1.5); src.stop(t + 0.1);
    const o = ctx.createOscillator();
    o.type = 'sine'; o.frequency.setValueAtTime(110, t); o.frequency.exponentialRampToValueAtTime(50, t + 0.06);
    const og = ctx.createGain();
    og.gain.setValueAtTime(peak * 0.9, t);
    og.gain.exponentialRampToValueAtTime(0.001, t + 0.07);
    o.connect(og).connect(dest);
    o.start(t); o.stop(t + 0.08);
  }

  function thud(strength, p = 0, tone = 0) { // (tone: Hz it is muffled to; left out, by how hard it is)
    if (ctx.state !== 'running' || strength < 0.3) return;
    const t = ctx.currentTime;
    const src = ctx.createBufferSource();
    src.buffer = noise(ctx);
    const lp = ctx.createBiquadFilter();
    lp.type = 'lowpass'; lp.frequency.value = tone || 180 + Math.min(900, strength * 90);
    const g = ctx.createGain();
    const peak = Math.min(1, 0.15 + strength * 0.08);
    g.gain.setValueAtTime(peak, t);
    g.gain.exponentialRampToValueAtTime(0.001, t + 0.18 + Math.min(0.4, strength * 0.03));
    const pan = ctx.createStereoPanner();
    pan.pan.value = p;
    src.connect(lp).connect(g).connect(pan).connect(blows);
    src.start(t, Math.random());
    src.stop(t + 0.7);
    // A knock under it: the body panel.
    const o = ctx.createOscillator();
    o.type = 'sine'; o.frequency.setValueAtTime(90, t); o.frequency.exponentialRampToValueAtTime(40, t + 0.15);
    const og = ctx.createGain();
    og.gain.setValueAtTime(peak * 0.8, t);
    og.gain.exponentialRampToValueAtTime(0.001, t + 0.2);
    o.connect(og).connect(pan);
    o.start(t); o.stop(t + 0.25);
  }

  function beep(freq = 660, secs = 0.18) {
    if (ctx.state !== 'running') return;
    const t = ctx.currentTime;
    const o = ctx.createOscillator();
    o.type = 'square'; o.frequency.value = freq;
    const g = ctx.createGain();
    g.gain.setValueAtTime(0.12, t);
    g.gain.setValueAtTime(0.12, t + secs - 0.02);
    g.gain.linearRampToValueAtTime(0, t + secs);
    o.connect(g).connect(master);
    o.start(t); o.stop(t + secs);
  }

  // A level crossing's bell (kan, kan): a struck bell, bright and quick to fade; vol 0..1.
  function bell(vol = 1, p = 0) {
    if (ctx.state !== 'running' || vol < 0.02) return;
    const t = ctx.currentTime, g = ctx.createGain(), pan = ctx.createStereoPanner();
    pan.pan.value = p;
    g.gain.setValueAtTime(0.16 * vol, t);
    g.gain.exponentialRampToValueAtTime(0.001, t + 0.35);
    g.connect(pan).connect(master);
    for (const [f, a] of [[880, 1], [2210, 0.45], [3530, 0.2]]) {
      const o = ctx.createOscillator(), og = ctx.createGain();
      o.type = 'sine'; o.frequency.value = f; og.gain.value = a;
      o.connect(og).connect(g); o.start(t); o.stop(t + 0.4);
    }
  }
  // A train going by: a low rumble and the wheels' clatter, level 0..1 (call every frame).
  let rumbleG = null;
  function rumble(level) {
    if (ctx.state !== 'running') return;
    if (!rumbleG) {
      const src = ctx.createBufferSource(); src.buffer = noise(ctx); src.loop = true;
      const lp = ctx.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 260;
      rumbleG = ctx.createGain(); rumbleG.gain.value = 0;
      src.connect(lp).connect(rumbleG).connect(master); src.start();
    }
    set(rumbleG.gain, Math.min(1, level) * 0.7, 0.08);
  }

  // Music: a looped track (the car select's, or the low one under the driving), faded in
  // and out, under the master volume and the Music setting
  // (so the mute key and the master slider take it too). Loaded the first time it's asked for.
  const musicGain = ctx.createGain(); musicGain.gain.value = 0; musicGain.connect(master);
  let musicSrc = null, musicWant = false, musicBuf = null, musicUrl = null, musicVol = 0.5;
  // The radio (radio.js) playing: the game's own music steps aside (and comes back after).
  let musicHeld = false;
  const musicLevel = () => (musicHeld ? 0 : musicVol * MUSIC_MIX * settings.music);
  function music(url, play = true, vol = 0.5) {
    musicWant = play; musicVol = vol;
    if (!play) { set(musicGain.gain, 0, 0.25); return; }
    const start = () => {
      if (!musicWant) return;
      if (!musicSrc) {
        musicSrc = ctx.createBufferSource();
        musicSrc.buffer = musicBuf; musicSrc.loop = true;
        // Each time round, skip the encoder's silence at the front (a gap at the seam).
        const d = musicBuf.getChannelData(0);
        let i = 0;
        while (i < d.length && Math.abs(d[i]) < 0.001) i++;
        if (i < musicBuf.sampleRate * 0.2) { musicSrc.loopStart = i / musicBuf.sampleRate; musicSrc.loopEnd = musicBuf.duration; }
        musicSrc.connect(musicGain);
        musicSrc.start();
      }
      set(musicGain.gain, musicLevel(), 0.4);
    };
    if (musicBuf && musicUrl === url) return start();
    if (musicSrc) { musicSrc.stop(); musicSrc.disconnect(); musicSrc = null; } // (another track)
    musicUrl = url;
    fetch(url).then((r) => r.arrayBuffer()).then((b) => ctx.decodeAudioData(b))
      .then((buf) => { musicBuf = buf; start(); }).catch((err) => console.warn(`music: ${url} not loaded`, err));
  }

  // Weather: rain (bright noise, hissing on the road, with a softer patter under it),
  // a gusting wind, and thunder (a crack and a long low roll).
  let amb = null;
  function ambience({ rain = 0, wind = 0 } = {}) {
    if (ctx.state !== 'running') return;
    if (!amb) {
      const mk = (type, f, q) => { const b = ctx.createBiquadFilter(); b.type = type; b.frequency.value = f; b.Q.value = q; return b; };
      const src = ctx.createBufferSource(); src.buffer = noise(ctx); src.loop = true;
      const hiss = ctx.createGain(); hiss.gain.value = 0;
      src.connect(mk('highpass', 2400, 0.5)).connect(mk('lowpass', 9000, 0.4)).connect(hiss).connect(master);
      const src2 = ctx.createBufferSource(); src2.buffer = noise(ctx); src2.loop = true; src2.playbackRate.value = 0.5;
      const patter = ctx.createGain(); patter.gain.value = 0;
      src2.connect(mk('bandpass', 700, 0.8)).connect(patter).connect(master);
      const src3 = ctx.createBufferSource(); src3.buffer = noise(ctx); src3.loop = true; src3.playbackRate.value = 0.3;
      const gust = ctx.createGain(); gust.gain.value = 0;
      src3.connect(mk('lowpass', 380, 1.2)).connect(gust).connect(master);
      for (const x of [src, src2, src3]) x.start(0, Math.random() * 2);
      amb = { hiss, patter, gust, t: 0 };
    }
    amb.t += 1 / 60;
    const S = settings.weather;
    set(amb.hiss.gain, rain * 0.16 * S, 0.3);
    set(amb.patter.gain, rain * 0.1 * S, 0.3);
    set(amb.gust.gain, wind * (0.5 + 0.5 * Math.sin(amb.t * 0.7) * Math.sin(amb.t * 0.23)) * 0.35 * S, 0.3);
  }
  function thunder(strength = 1) {
    if (ctx.state !== 'running') return;
    const t = ctx.currentTime;
    const src = ctx.createBufferSource(); src.buffer = noise(ctx); src.playbackRate.value = 0.25;
    const lp = ctx.createBiquadFilter(); lp.type = 'lowpass';
    lp.frequency.setValueAtTime(900, t); lp.frequency.exponentialRampToValueAtTime(90, t + 3.5);
    const g = ctx.createGain();
    const peak = 0.55 * strength * settings.weather;
    g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(peak, t + 0.06);
    g.gain.setValueAtTime(peak * 0.6, t + 0.5); g.gain.exponentialRampToValueAtTime(0.001, t + 4.5);
    src.connect(lp).connect(g).connect(master);
    src.start(t, Math.random() * 1.5); src.stop(t + 4.6);
  }

  return {
    voice, thud, beep, bell, rumble, music, ambience, thunder,
    holdMusic(v) { musicHeld = !!v; if (musicWant) set(musicGain.gain, musicLevel(), 0.5); },
    toggle() { on = !on; localStorage.setItem('sound', on ? 'on' : 'off'); for (const g of [master, blows]) set(g.gain, on ? settings.master : 0, 0.05); return on; },
    settings,
    setSetting(k, v) {
      if (!(k in DEFAULTS)) return;
      settings[k] = v;
      localStorage.setItem(SETTINGS_KEY, JSON.stringify(settings));
      if (k === 'master' && on) for (const g of [master, blows]) set(g.gain, v, 0.05);
      if (k === 'music' && musicWant) set(musicGain.gain, musicLevel(), 0.1);
    },
    applyPreset(name) { for (const [k, v] of Object.entries({ ...DEFAULTS, ...PRESETS[name] })) this.setSetting(k, v); },
    get on() { return on; },
    levels: () => ({ master: master.gain.value, music: musicGain.gain.value, compReduction: comp.reduction }), // (dev)
    get needsGesture() { return ctx.state !== 'running'; },
    ctx,
  };
}

// A small panel to tune the mix: sliders for each setting, presets, saved as you go.
export function soundPanel(audio) {
  const el = document.createElement('div');
  el.id = 'soundPanel';
  Object.assign(el.style, { position: 'fixed', right: '12px', top: '12px', zIndex: 60, width: '250px', display: 'none',
    background: '#fbf6ea', color: '#111', border: '3px solid #111', boxShadow: '5px 5px 0 #111', padding: '10px 12px',
    font: '600 12px system-ui' });
  const rows = [
    ['master', 'Volume', 0, 1, 0.01], ['engine', 'Engine', 0, 1.5, 0.01], ['tone', 'Tone: cabin → open pipe', 0, 1, 0.01],
    ['pitch', 'Engine pitch (semitones)', -6, 6, 0.5], ['whine', 'Gearbox whine', 0, 2, 0.01], ['pops', 'Exhaust pops', 0, 1.5, 0.01],
    ['tyres', 'Tyre squeal', 0, 1.5, 0.01], ['wind', 'Wind', 0, 1.5, 0.01], ['road', 'Road and knocks', 0, 1.5, 0.01], ['music', 'Music', 0, 2, 0.01],
  ];
  el.innerHTML = `<div style="font:900 14px system-ui;letter-spacing:2px;margin-bottom:6px">SOUND <span style="float:right;font-weight:600;font-size:11px;letter-spacing:0">P closes · U mutes</span></div>
    <div id="sp-presets" style="display:flex;gap:4px;margin-bottom:8px"></div>`
    + rows.map(([k, label, a, b, st]) => `<label style="display:block;margin:5px 0">${label} <span data-v="${k}" style="float:right"></span>
      <input type="range" data-k="${k}" min="${a}" max="${b}" step="${st}" style="width:100%;accent-color:#e8541c"></label>`).join('');
  const pre = el.querySelector('#sp-presets');
  for (const name of Object.keys(PRESETS)) {
    const b = document.createElement('button');
    b.textContent = name;
    Object.assign(b.style, { flex: 1, font: '800 11px system-ui', background: '#fff', border: '2px solid #111', padding: '3px 0', cursor: 'pointer' });
    b.onclick = () => { audio.applyPreset(name); sync(); };
    pre.appendChild(b);
  }
  const fmt = (k, v) => k === 'pitch' ? (v > 0 ? '+' : '') + v : Math.round(v * 100) + '%';
  function sync() {
    for (const inp of el.querySelectorAll('input')) {
      const k = inp.dataset.k;
      inp.value = audio.settings[k];
      el.querySelector(`[data-v="${k}"]`).textContent = fmt(k, audio.settings[k]);
    }
  }
  el.addEventListener('input', (e) => {
    const k = e.target.dataset.k;
    if (!k) return;
    audio.setSetting(k, +e.target.value);
    el.querySelector(`[data-v="${k}"]`).textContent = fmt(k, +e.target.value);
  });
  // Keys typed while dragging a slider shouldn't drive the car.
  el.addEventListener('keydown', (e) => e.stopPropagation());
  sync();
  document.body.appendChild(el);
  return { el, toggle() { el.style.display = el.style.display === 'none' ? '' : 'none'; sync(); }, get open() { return el.style.display !== 'none'; } };
}
