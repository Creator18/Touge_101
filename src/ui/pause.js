// Pause menu (Backspace while driving), a manga page like the car select: a vertical title
// strip, the items as a two-column grid of panels, an open sub-page (multiplayer, controls...)
// laid over the grid as one big panel.
// Also the lines on the road: the narration box, the race countdown, the result card.
//
//   const pause = createPauseMenu({ items, mp, onOpen, onClose });
// All of it works by keys alone: arrows (or WASD) over the grid; in a sub-page up and down go
// between its rows (the row in hand is black), left and right change the row's value, Enter
// presses, Backspace or Esc goes back. Text sizes: manga.css, top.
//
//   pause.open(id?, tab?) / pause.close() / pause.toggle() / pause.isOpen / pause.key(e) → handled?

import { ransom } from './menu.js';
import { cleanCode } from '../net/net.js';
import { icon } from './hud.js';
import { HABITS } from '../driving/style.js';

export function createPauseMenu({ actions, mp, onOpen, onClose }) {
  const root = document.createElement('div');
  root.id = 'pause';
  root.hidden = true;
  root.innerHTML = `
    <div class="ps-shade"></div><div class="ps-page"></div>
    <aside class="ps-strip"><header class="ps-title">PAUSE</header><div class="ps-strip-sfx">SHHH…</div></aside>
    <div class="ps-idle"><div class="ps-idle-sfx">SHHH…</div><p class="ps-idle-narr">— the road waits.</p></div>
    <nav class="ps-list"></nav>
    <section class="ps-panel" data-p="mp">
      <h2><span>MULTIPLAYER</span></h2>
      <div class="ps-body"></div>
    </section>
    <section class="ps-panel" data-p="drift">
      <h2><span>DRIFT RUN</span></h2>
      <div class="ps-body"></div>
    </section>
    <section class="ps-panel" data-p="assists">
      <h2><span>ASSISTS</span></h2>
      <div class="ps-body"></div>
    </section>
    <section class="ps-panel" data-p="settings">
      <h2><span>SETTINGS</span></h2><nav class="ps-tabs"></nav>
      <div class="ps-body"></div>
    </section>
    <section class="ps-panel" data-p="controls">
      <h2><span>CONTROLS</span></h2>
      <div class="ps-body"><div class="ps-cols">
        <div><h3>DRIVE</h3><dl class="ps-keys">
          <dt>W ↑</dt><dd>Throttle</dd><dt>S ↓</dt><dd>Brake, then reverse</dd><dt>A D ← →</dt><dd>Steer</dd><dt>SHIFT SPACE</dt><dd>Handbrake</dd>
          <dt>Q E</dt><dd>Gear down, up (manual)</dd><dt>TAB</dt><dd>Race standings</dd><dt>BKSP ESC</dt><dd>This menu</dd></dl></div>
        <div><h3>CAR</h3><dl class="ps-keys">
          <dt>B</dt><dd>ABS on, off</dd><dt>R</dt><dd>Rev cap</dd><dt>C</dt><dd>Clear tyre marks</dd><dt>N</dt><dd>New road (solo)</dd></dl>
          <h3>SOUND</h3><dl class="ps-keys"><dt>U</dt><dd>Mute</dd><dt>P</dt><dd>Sound settings</dd><dt>Y</dt><dd>Radio</dd></dl></div>
        <div><h3>VIEW</h3><dl class="ps-keys"><dt>T</dt><dd>Camera</dd><dt>X</dt><dd>Look back (hold)</dd><dt>V</dt><dd>Forces on the car</dd></dl>
          <h3>ON THE DASH</h3><dl class="ps-keys ps-pics">${[['throttle', 'Throttle'], ['brake', 'Brake'], ['handbrake', 'Handbrake'], ['grip', 'Tyre grip'], ['temp', 'Tyre heat'], ['slip', 'Slip angle']].map(([k, l]) => `<dt>${icon(k)}</dt><dd>${l}</dd>`).join('')}</dl></div>
      </div></div>
    </section>
    <footer class="ps-foot"></footer>`;
  document.body.appendChild(root);
  const list = root.querySelector('.ps-list');
  const mpBody = root.querySelector('[data-p="mp"] .ps-body');
  const asBody = root.querySelector('[data-p="assists"] .ps-body');
  const drBody = root.querySelector('[data-p="drift"] .ps-body');
  const stBody = root.querySelector('[data-p="settings"] .ps-body');
  let raceKind = 'grip', runMin = 3, raceOpen = false;
  // Multiplayer and the assists are set in free roam only, never mid-race.
  const roam = () => actions.freeRoam();
  let sel = 0, ripe = 0, tab = 'picture', panel = null, mpView = 'menu', mpError = '', mpCode = '', mpStatus = '', raceMin = 3, inviteMode = 'roam';

  const long = () => actions.longRun;
  // The items, rebuilt each time the menu opens (some depend on being online).
  const ITEMS = () => [
    { id: 'resume', label: 'RESUME', sub: 'back to the road' },
    { id: 'reset', label: 'RESET CAR', sub: 'back on the road where you are' },
    !mp.linking && (long()?.on ? { id: 'long', label: 'END THE RUN', sub: 'back to free roam', tag: 'ON' } : { id: 'long', label: 'LONG RUN', sub: long()?.best.metres ? `damage counts · best ${(long().best.metres / 1000).toFixed(1)} km` : 'damage counts · points are money', lock: !roam() }),
    !mp.connected && !long()?.on && { id: 'restart', label: 'RESTART', sub: 'from the start of the road' },
    mp.connected && roam() && { id: 'catch', label: `CATCH UP TO P${mp.rivalNo}`, sub: 'rolling start beside them' },
    !mp.linking && { id: 'drift', label: 'DRIFT RUN', sub: 'solo · stack drift points', lock: !roam() || long()?.on },
    !mp.connected && { id: 'auto', label: 'AUTO DRIVE', sub: actions.autoDrive() ? 'any drive key takes it back' : 'sit back · cinematic cameras', tag: actions.autoDrive() ? 'ON' : '', lock: !roam() || long()?.on },
    { id: 'mp', label: 'MULTIPLAYER', sub: 'up to six cars', tag: mp.connected ? 'ONLINE' : mp.linking ? '…' : '', lock: !roam() || long()?.on },
    { id: 'assists', label: 'ASSISTS', sub: 'ABS · TC · rev match', lock: !roam() },
    { id: 'controls', label: 'CONTROLS', sub: 'keys and pads' },
    { id: 'settings', label: 'SETTINGS', sub: 'picture · display · camera · road · sound', tag: actions.soundOn() ? '' : 'MUTED' },
    { id: 'select', label: 'CAR SELECT', sub: mp.connected || mp.linking ? 'leaves the room' : 'back to the garage' },
    actions.account?.() && { id: 'logout', label: 'LOG OUT', sub: `account ${actions.account().toUpperCase()} · to car select` },
  ].filter(Boolean);
  let items = [];
  function renderList() {
    items = ITEMS();
    sel = Math.min(sel, items.length - 1);
    list.innerHTML = items.map((it, i) => `<button class="ps-item${i === sel ? ' on' : ''}${it.lock ? ' lock' : ''}" data-i="${i}" style="--k:${i}">
      <i class="ps-speed"></i><span class="ps-no">${String(i + 1).padStart(2, '0')}</span><span class="ps-label">${it.label}</span>${it.sub ? `<span class="ps-sub">${it.sub}</span>` : ''}${it.tag ? `<span class="ps-tag">${it.tag}</span>` : ''}${it.lock ? '<span class="ps-stamp">FREE ROAM ONLY</span>' : ''}</button>`).join('');
    list.querySelectorAll('.ps-item').forEach((b) => {
      b.addEventListener('mouseenter', () => { sel = +b.dataset.i; mark(); });
      b.addEventListener('click', () => { sel = +b.dataset.i; activate(); });
    });
  }
  const mark = () => list.querySelectorAll('.ps-item').forEach((b, i) => b.classList.toggle('on', i === sel));
  function showPanel(p) {
    if (p !== panel) row = 0;
    panel = p;
    root.querySelectorAll('.ps-panel').forEach((el) => el.classList.toggle('open', el.dataset.p === p));
    if (p === 'mp') renderMp();
    if (p === 'assists') renderAssists();
    if (p === 'drift') renderDrift();
    if (p === 'settings') renderSettings();
    hints();
  }
  // ---- a sub-page by keys: its rows are the settings, buttons and boxes in it, top to bottom ----
  let row = 0;
  const ROWS = '.ps-row, .ps-vol, .ps-opt, .ps-btn, .ps-input';
  const page = () => root.querySelector('.ps-panel.open .ps-body');
  const rows = () => [...(page()?.querySelectorAll(ROWS) ?? [])];
  // Mark the row in hand (again, after a sub-page was drawn anew).
  function hold(scroll = false) {
    const l = rows();
    row = Math.max(0, Math.min(row, l.length - 1));
    l.forEach((e, i) => e.classList.toggle('at', i === row));
    if (scroll) l[row]?.scrollIntoView({ block: 'nearest' });
  }
  function step(d) {
    const l = rows();
    if (!l.length) { root.querySelector('.ps-panel.open')?.scrollBy(0, d * 60); return; }
    row = (row + d + l.length) % l.length;
    hold(true);
    if (l[row].matches('.ps-input')) l[row].focus(); else if (document.activeElement?.closest?.('#pause')) document.activeElement.blur();
  }
  // Left and right: the next choice, or the bar a twentieth on.
  function change(d) {
    const e = rows()[row];
    if (!e) return;
    if (e.matches('.ps-row')) {
      const c = [...e.querySelectorAll('.ps-chip')], on = c.findIndex((x) => x.classList.contains('on'));
      c[(Math.max(0, on) + d + c.length) % c.length]?.click();
    } else if (e.matches('.ps-vol')) {
      const i = e.querySelector('input'), by = Math.max(+i.step, (i.max - i.min) / 20);
      i.value = +i.value + d * by; i.dispatchEvent(new Event('input'));
    } else if (e.matches('.ps-opt')) e.click();
  }
  function press() {
    const e = rows()[row];
    if (e?.matches('.ps-opt, .ps-btn')) e.click(); else change(1);
  }
  root.addEventListener('mousemove', (e) => { const h = panel && e.target.closest?.(ROWS); const i = h ? rows().indexOf(h) : -1; if (i >= 0 && i !== row) { row = i; hold(); } });
  function hints() {
    const k = (keys, t) => `<span>${keys.map((x) => `<kbd>${x}</kbd>`).join('')}${t}</span>`;
    root.querySelector('.ps-foot').innerHTML = !panel ? k(['▲', '▼', '◀', '▶'], 'CHOOSE') + k(['ENTER'], 'OK') + k(['BKSP'], 'DRIVE ON')
      : (rows().length ? k(['▲', '▼'], 'ROW') + k(['◀', '▶'], 'CHANGE') + k(['ENTER'], 'OK') : '') + (panel === 'settings' ? k(['Q', 'E'], 'PAGE') : '') + k(['BKSP'], 'BACK');
    hold();
  }
  // Left, right, up and down as the grid lies: two columns, a last single one spans both.
  function move(dx, dy) {
    const n = items.length, last = n % 2 ? n - 1 : -1;
    if (dx) { if (sel !== last) sel ^= 1; }
    else {
      const col = sel === last ? 0 : sel % 2, rowsN = Math.ceil(n / 2), y = (Math.floor(sel / 2) + dy + rowsN) % rowsN;
      sel = Math.min(n - 1, y * 2 + col);
    }
    mark();
  }

  // A locked item shakes instead of opening.
  function nope(i) {
    const b = list.querySelectorAll('.ps-item')[i];
    if (b) { b.classList.remove('shake'); void b.offsetWidth; b.classList.add('shake'); }
  }

  function activate() {
    const it = items[sel];
    if (!it || performance.now() < ripe) return; // (not the key press that opened it)
    if (it.lock) { nope(sel); return; }
    switch (it.id) {
      case 'resume': close(); break;
      case 'reset': actions.resetCar(); close(); break;
      case 'long': close(); if (long().on) long().stop(); else long().start(); break;
      case 'restart': actions.restart(); close(); break;
      case 'mp': showPanel(panel === 'mp' ? null : 'mp'); break;
      case 'catch': if (mp.catchUp()) close(); else nope(sel); break;
      case 'drift': showPanel(panel === 'drift' ? null : 'drift'); break;
      case 'auto': actions.toggleAuto(); close(); break;
      case 'assists': showPanel(panel === 'assists' ? null : 'assists'); break;
      case 'controls': showPanel(panel === 'controls' ? null : 'controls'); break;
      case 'settings': showPanel(panel === 'settings' ? null : 'settings'); break;
      case 'select': mp.leave(); actions.carSelect(); break;
      case 'logout': mp.leave(); actions.logout().then(actions.carSelect); break;
    }
  }

  // ---- the assists panel: each row cycles its value on click ----
  function renderAssists() {
    asBody.innerHTML = actions.assists().map((a) => `<button class="ps-opt" data-as="${a.id}"><span>${a.label}</span><b class="${a.off ? 'off' : ''}">${a.value}</b></button>`).join('')
      + '<p class="ps-note">Set here in free roam; they stay as you leave them.</p>';
    hold();
    asBody.querySelectorAll('[data-as]').forEach((b) => b.addEventListener('click', () => {
      if (!roam()) return;
      actions.setAssist(b.dataset.as); renderAssists();
      const nb = asBody.querySelector(`[data-as="${b.dataset.as}"] b`); nb?.classList.add('pop');
    }));
  }

  // ---- settings: sound on/off and each part of the mix ----
  const VOLUMES = [['master', 'MASTER', 1], ['engine', 'ENGINE', 1.5], ['whine', 'GEARBOX WHINE', 2], ['pops', 'EXHAUST POPS', 1.5],
    ['tyres', 'TYRES', 1.5], ['wind', 'WIND', 1.5], ['road', 'ROAD', 1.5], ['weather', 'RAIN & THUNDER', 2], ['music', 'MUSIC', 2]];
  const TABS = ['picture', 'display', 'camera', 'road', actions.style && 'auto', 'sound'].filter(Boolean), TAB_NAME = { auto: 'AUTO DRIVE' };
  let sureForget = false;
  const turn = (t) => { tab = t; row = 0; sureForget = false; renderSettings(); hints(); };
  root.querySelector('.ps-tabs').innerHTML = TABS.map((t) => `<button data-tab="${t}">${TAB_NAME[t] ?? t.toUpperCase()}</button>`).join('');
  root.querySelectorAll('[data-tab]').forEach((b) => b.addEventListener('click', () => turn(b.dataset.tab)));
  const camPc = (v) => `${Math.round(v * 100)}%`, camDeg = (v) => `${v > 0 ? '+' : ''}${v}°`;
  // What it has learnt: each habit on a line between two words, you as a drop of ink, plain auto drive as a tick.
  function habitLines(h) {
    const mean = (ks) => { const l = ks.map((k) => h[k]).filter((q) => q.n > 0), n = l.reduce((a, q) => a + q.n, 0); return n ? l.reduce((a, q) => a + q.yours * q.n, 0) / n : null; };
    const own = (ks) => ks.reduce((a, k) => a + HABITS[k].own, 0) / ks.length;
    return [['CORNERS', 'easy', 'on the limit', ['corner0', 'corner1', 'corner2'], 0.2, 1.1], ['BRAKES', 'gentle', 'hard', ['brake'], 0.2, 1],
      ['SLOWING', 'on the brake', 'lifting off', ['lift'], 0, 1], ['BACK ON THE POWER', 'early', 'late', ['pick'], 0, 1], ['IN A BEND', 'keeps wide', 'cuts it', ['cutL', 'cutR'], -0.8, 0.8],
      ['STRAIGHTS', 'easy', 'flat out', ['pace'], 0.3, 1], ['DRIFTS', 'never', 'every bend', ['drift'], 0, 1]].map(([name, lo, hi, ks, a, b]) => {
      const at = (v) => `${(Math.max(0, Math.min(1, (v - a) / (b - a))) * 100).toFixed(0)}%`, me = mean(ks);
      return `<div class="ps-habit"><b>${name}</b><small>${lo}</small><span><u style="left:${at(own(ks))}"></u>${me == null ? '' : `<i style="left:${at(me)}"></i>`}</span><small>${hi}</small></div>`;
    }).join('');
  }
  function renderSettings() {
    const st = actions.sound.settings, on = actions.soundOn();
    const tr = actions.traffic?.get(), gf = actions.gfx?.get(), D = actions.display, C = actions.camera?.get();
    // A row of choices: [value, label] each, the one in use marked.
    const choice = (label, attr, now, opts, wrap = '') => `<div class="ps-row ${wrap}"><small>${label}</small>${opts.map(([v, l]) => `<button class="ps-chip${String(v) === String(now) ? ' on' : ''}" data-${attr}${v}">${l}</button>`).join('')}</div>`;
    const caps = (l) => l.map((v) => [v, v.toUpperCase()]), note = (t) => `<p class="ps-note">${t}</p>`;
    const bar = (k, l, min, max, by, show) => `<label class="ps-vol"><span>${l}</span><input type="range" min="${min}" max="${max}" step="${by}" value="${C[k]}" data-camv="${k}" style="--fill:${(((C[k] - min) / (max - min)) * 100).toFixed(1)}%" /><b data-camt="${k}">${show(C[k])}</b></label>`;
    const PAGES = {
      picture: () => (gf ? choice('FRAME RATE', 'gfx="fps:', gf.fps, [['30', '30'], ['45', '45'], ['60', '60'], ['max', 'MAX']])
          + choice('QUALITY', 'gfx="quality:', gf.quality, caps(['auto', 'high', 'medium', 'low']))
          + note('AUTO finds the picture this computer can keep up with. A lower frame rate steadies a slow laptop; the car handles the same.') : ''),
      display: () => (D ? choice('SHOW', 'disp="level:', D.get().level, caps(D.levels)) + note('Clean: speed, gear and the next corner. Driver: also map, score and clock. Full: everything.')
          + choice('SIZE', 'disp="size:', D.get().size, D.sizes.map((v) => [v, `${v * 100}%`]))
          + choice('NIGHT PAPER', 'disp="night:', D.get().night ? 1 : 0, [[1, 'DIMMED'], [0, 'WHITE']])
          + choice('MOTION', 'disp="calm:', D.get().calm ? 1 : 0, [[0, 'LIVELY'], [1, 'CALM']]) : '')
        + (actions.leftPanel ? choice('BOTTOM LEFT', 'left="', actions.leftPanel.get(), caps(['gearbox', 'weight'])) : ''),
      camera: () => (C ? choice('VIEW', 'cam="view:', C.view, Object.entries(actions.camera.views).map(([v, o]) => [v, o.label]), 'ps-wrap')
        + choice('IN A DRIFT', 'cam="drift:', C.drift, [['going', "WHERE I'M GOING"], ['nose', 'BEHIND THE CAR']], 'ps-wrap')
        + bar('move', 'MOVEMENT', 0, 1, 0.01, camPc) + bar('shake', 'SHAKE', 0, 1, 0.01, camPc) + bar('lens', 'LENS', -8, 12, 1, camDeg) : ''),
      road: () => (actions.climate ? [['time', 'TIME OF DAY'], ['season', 'SEASON'], ['weather', 'WEATHER']].map(([k, l]) => choice(l, `clim="${k}:`, actions.climate.lock()[k], caps(actions.climate.options[k]), 'ps-wrap')).join('')
          + note('Cycle and auto: the day turns, each day is a new season, the weather changes as it likes.') : '')
        + (actions.traffic ? choice('TRAFFIC', 'traffic="', tr, caps(['off', 'low', 'medium', 'high'])) + note('Cars ahead in your lane and coming the other way. Free roam only.') : ''),
      auto: () => { if (!actions.style) return ''; const y = actions.style.get(), short = y.bends < y.least, left = Math.ceil(y.least - y.bends);
        return choice('IT DRIVES', 'style="as:', y.as, [['own', 'ITS OWN WAY'], ['mine', 'LIKE YOU'], ['calmer', 'LIKE YOU, CALMER']], 'ps-wrap')
          + choice('LEARN FROM ME', 'style="learn:', y.learn ? 1 : 0, [[1, 'ON'], [0, 'OFF']])
          + note(short ? `Still learning: ${left} more clean bend${left === 1 ? '' : 's'} before it can drive like you. Until then it drives its own way.` : `Learnt from ${Math.round(y.bends)} clean bends. The more you drive, the closer it gets.`)
          + `<div class="ps-habits">${habitLines(y.habits)}</div><p class="ps-key"><i></i>you <u></u>auto drive</p>`
          + `<button class="ps-btn" data-forget="1">${sureForget ? 'SURE? PRESS AGAIN' : 'FORGET WHAT IT LEARNT'}</button>`; },
      sound: () => `${choice('SOUND', 'snd="', on ? 1 : 0, [[1, 'ON'], [0, 'OFF']])}<div class="ps-vols${on ? '' : ' muted'}">${VOLUMES.map(([k, label, max]) => `<label class="ps-vol"><span>${label}</span>
        <input type="range" min="0" max="${max}" step="0.01" value="${st[k]}" data-vol="${k}" style="--fill:${((st[k] / max) * 100).toFixed(1)}%" />
        <b data-volv="${k}">${Math.round(st[k] * 100)}%</b></label>`).join('')}</div>
      <button class="ps-btn" data-reset="1">RESET TO DEFAULT</button>`,
    };
    TABS.forEach((t) => root.querySelector(`[data-tab="${t}"]`).classList.toggle('on', t === tab));
    stBody.innerHTML = PAGES[tab]();
    stBody.querySelectorAll('[data-disp]').forEach((b) => b.addEventListener('click', () => { const [k, v] = b.dataset.disp.split(':'); D.set(k, k === 'level' ? v : k === 'size' ? +v : v === '1'); renderSettings(); }));
    stBody.querySelectorAll('[data-clim]').forEach((b) => b.addEventListener('click', () => { const [k, v] = b.dataset.clim.split(':'); actions.climate.set(k, v); renderSettings(); }));
    stBody.querySelectorAll('[data-gfx]').forEach((b) => b.addEventListener('click', () => { const [k, v] = b.dataset.gfx.split(':'); actions.gfx.set(k, v); renderSettings(); }));
    stBody.querySelectorAll('[data-style]').forEach((b) => b.addEventListener('click', () => { const [k, v] = b.dataset.style.split(':'); actions.style.set(k, k === 'learn' ? v === '1' : v); renderSettings(); }));
    stBody.querySelector('[data-forget]')?.addEventListener('click', () => { if (sureForget) actions.style.forget(); sureForget = !sureForget; renderSettings(); });
    stBody.querySelectorAll('[data-traffic]').forEach((b) => b.addEventListener('click', () => { actions.traffic.set(b.dataset.traffic); renderSettings(); }));
    stBody.querySelectorAll('[data-cam]').forEach((b) => b.addEventListener('click', () => { const [k, v] = b.dataset.cam.split(':'); actions.camera.set(k, v); renderSettings(); }));
    stBody.querySelectorAll('[data-camv]').forEach((inp) => inp.addEventListener('input', () => { const k = inp.dataset.camv, v = +inp.value; actions.camera.set(k, v); inp.style.setProperty('--fill', `${((v - inp.min) / (inp.max - inp.min) * 100).toFixed(1)}%`); stBody.querySelector(`[data-camt="${k}"]`).textContent = k === 'lens' ? camDeg(v) : camPc(v); }));
    stBody.querySelectorAll('[data-left]').forEach((b) => b.addEventListener('click', () => { actions.leftPanel.set(b.dataset.left); renderSettings(); }));
    stBody.querySelectorAll('[data-snd]').forEach((b) => b.addEventListener('click', () => {
      if ((b.dataset.snd === '1') !== actions.soundOn()) actions.toggleSound();
      renderSettings(); renderList();
    }));
    stBody.querySelectorAll('[data-vol]').forEach((inp) => inp.addEventListener('input', () => {
      const k = inp.dataset.vol, v = +inp.value;
      actions.sound.setSetting(k, v);
      inp.style.setProperty('--fill', `${((v / +inp.max) * 100).toFixed(1)}%`);
      stBody.querySelector(`[data-volv="${k}"]`).textContent = `${Math.round(v * 100)}%`;
    }));
    stBody.querySelector('[data-reset]')?.addEventListener('click', () => { for (const [k] of VOLUMES) actions.sound.setSetting(k, actions.sound.defaults[k]); renderSettings(); });
    hold();
  }

  // ---- the solo drift run ----
  function renderDrift() {
    const best = +(localStorage.getItem('touge101-drift-best') || 0);
    drBody.innerHTML = `<p class="ps-note">A fresh road of tight bends, against the clock. Hold a slide to build the multiplier, link the next one before it drops. Crash mid-drift and that drift's points are gone.</p>
      <div class="ps-row"><small>TIME LIMIT</small>${[3, 5, 10].map((n) => `<button class="ps-chip${n === runMin ? ' on' : ''}" data-run="${n}">${n} MIN</button>`).join('')}</div>
      <p class="ps-invite">BEST · ${best.toLocaleString('en-US')} PTS</p>
      <button class="ps-btn go" data-go="1">START DRIFT RUN</button>`;
    drBody.querySelectorAll('[data-run]').forEach((b) => b.addEventListener('click', () => { runMin = +b.dataset.run; renderDrift(); }));
    drBody.querySelector('[data-go]').addEventListener('click', () => { if (!roam()) return; close(); actions.driftRun(runMin); });
    hold();
  }

  // ---- the multiplayer panel ----
  function renderMp() {
    const tiles = (s) => [...s.padEnd(4, ' ')].map((c) => `<b>${c.trim() || '&nbsp;'}</b>`).join('');
    let h = '';
    if (mp.connected) {
      // Online, free roam is the default: the race setup only once the host asks for it.
      h = `<div class="ps-vs"><small>FREE ROAM · ${mp.players}/6</small><b>${mp.names.map(esc).join('<br>')}</b></div>
        ${mp.code && mp.players < 6 ? `<p class="ps-note">More can join with code <b>${esc(mp.code)}</b></p>` : ''}<p class="ps-invite">${inviteText()}</p>`;
      if (mp.role === 'host' && !raceOpen) h += `<button class="ps-btn" data-a="raceopen">CHALLENGE TO A RACE…</button>`;
      else if (mp.role === 'host') {
        h += `<div class="ps-row"><small>RACE</small>${[['grip', 'GRIP · DISTANCE'], ['drift', 'DRIFT · POINTS']].map(([k, l]) => `<button class="ps-chip${k === raceKind ? ' on' : ''}" data-kind="${k}">${l}</button>`).join('')}</div>
          <div class="ps-row"><small>RACE LENGTH</small>${[3, 5, 10].map((n) => `<button class="ps-chip${n === raceMin ? ' on' : ''}" data-min="${n}">${n} MIN</button>`).join('')}</div>
          <button class="ps-btn go" data-a="race">${raceKind === 'drift' ? 'START DRIFT RACE' : 'START RACE'}</button><button class="ps-btn" data-a="raceclose">NOT NOW</button>`;
      } else h += `<p class="ps-note">The host starts the races. Free roam till then.</p>`;
      h += `<button class="ps-btn" data-a="leave">LEAVE ROOM</button>`;
    } else if (mpView === 'hosting' || (mp.role === 'host' && mp.code)) {
      h = `<p class="ps-note">Tell your friends this code (up to 6 players):</p><div class="ps-code">${tiles(mp.code || mpCode)}</div>
        <p class="ps-invite">${inviteText()}</p>
        <p class="ps-status">${esc(mpStatus)}</p>${mp.code || mpCode ? '<button class="ps-btn go" data-a="copy">COPY THE CODE</button>' : ''}<button class="ps-btn" data-a="leave">CANCEL</button>`;
    } else if (mpView === 'join') {
      h = `<p class="ps-note">Type the host's 4-letter code:</p>
        <input class="ps-input" maxlength="4" autocomplete="off" spellcheck="false" value="${esc(mpCode)}" placeholder="····" />
        <p class="ps-status">${esc(mpError || mpStatus)}</p>
        <button class="ps-btn go" data-a="dojoin">JOIN!</button><button class="ps-btn" data-a="back">BACK</button>`;
    } else {
      h = `<p class="ps-note">Up to six players, one road. One hosts a room, the others join with its code.</p>
        ${mpError ? `<p class="ps-status err">${esc(mpError)}</p>` : ''}
        <div class="ps-row"><small>INVITE TO</small>${[['roam', 'FREE ROAM'], ['race', 'A RACE'], ['drift', 'DRIFT RACE']].map(([k, l]) => `<button class="ps-chip${k === inviteMode ? ' on' : ''}" data-mode="${k}">${l}</button>`).join('')}</div>
        ${inviteMode !== 'roam' ? `<div class="ps-row"><small>RACE LENGTH</small>${[3, 5, 10].map((n) => `<button class="ps-chip${n === raceMin ? ' on' : ''}" data-min="${n}">${n} MIN</button>`).join('')}</div>` : ''}
        <button class="ps-btn go" data-a="host">HOST A ROOM</button><button class="ps-btn" data-a="join">JOIN A ROOM</button>`;
    }
    mpBody.innerHTML = h;
    mpBody.querySelectorAll('[data-a]').forEach((b) => b.addEventListener('click', () => mpAction(b.dataset.a)));
    mpBody.querySelectorAll('[data-kind]').forEach((b) => b.addEventListener('click', () => { raceKind = b.dataset.kind; renderMp(); }));
    mpBody.querySelectorAll('[data-mode]').forEach((b) => b.addEventListener('click', () => { inviteMode = b.dataset.mode; renderMp(); }));
    mpBody.querySelectorAll('[data-min]').forEach((b) => b.addEventListener('click', () => { raceMin = +b.dataset.min; renderMp(); }));
    const inp = mpBody.querySelector('.ps-input');
    if (inp) {
      if (row === rows().indexOf(inp)) inp.focus();
      inp.addEventListener('input', () => { inp.value = cleanCode(inp.value); mpCode = inp.value; });
      inp.addEventListener('keydown', (e) => {
        if (e.key === 'Enter') { e.preventDefault(); mpAction('dojoin'); }
        else if (e.key === 'ArrowDown' || e.key === 'ArrowUp') { e.preventDefault(); step(e.key === 'ArrowDown' ? 1 : -1); }
        else if (e.key === 'Escape' || (e.key === 'Backspace' && !inp.value)) { e.preventDefault(); mpAction('back'); }
        e.stopPropagation();
      });
    }
    hints();
  }
  async function mpAction(a) {
    mpError = '';
    if (a === 'host') {
      mpView = 'hosting'; mpCode = ''; mpStatus = 'opening a room…'; renderMp();
      try { mpCode = await mp.host({ mode: inviteMode, minutes: raceMin }); } catch (e) { mpView = 'menu'; mpError = e.message; }
      renderMp(); renderList();
    } else if (a === 'join') { mpView = 'join'; mpCode = ''; row = 0; renderMp(); }
    else if (a === 'dojoin') {
      if (mpCode.length !== 4) { mpError = 'the code is 4 letters'; renderMp(); return; }
      mpStatus = 'calling the host…'; renderMp();
      try { await mp.join(mpCode); mpStatus = 'connected, loading their car…'; } catch (e) { mpError = e.message; mpStatus = ''; }
      renderMp(); renderList();
    } else if (a === 'back') { mpView = 'menu'; row = 0; renderMp(); }
    else if (a === 'copy') { navigator.clipboard?.writeText(mp.code || mpCode).then(() => { const b = mpBody.querySelector('[data-a="copy"]'); if (b) b.textContent = 'COPIED!'; }, () => {}); }
    else if (a === 'leave') { mp.leave(); mpView = 'menu'; mpStatus = ''; renderMp(); renderList(); }
    else if (a === 'raceopen' || a === 'raceclose') { raceOpen = a === 'raceopen'; renderMp(); }
    else if (a === 'race') { raceOpen = false; mp.startRace(raceMin, raceKind); close(); }
  }
  const inviteText = () => (mp.invite?.mode === 'race' ? `RACE INVITE · ${mp.invite.minutes} MIN · starts a few seconds after the last one joins`
    : mp.invite?.mode === 'drift' ? `DRIFT RACE INVITE · ${mp.invite.minutes} MIN · starts a few seconds after the last one joins` : 'FREE ROAM INVITE · same road, race any time');
  const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);

  // open('settings', 'sound') goes straight to a sub-page; open('select') only has that item in hand.
  function open(id, page) {
    if (!root.hidden) return;
    root.hidden = false;
    root.classList.remove('in'); void root.offsetWidth; root.classList.add('in');
    sel = 0; ripe = performance.now() + 250; renderList();
    if (id) { sel = Math.max(0, items.findIndex((it) => it.id === id)); mark(); }
    if (page) tab = page;
    showPanel(page ? id : null);
    onOpen?.();
  }
  function close() {
    if (root.hidden) return;
    root.hidden = true;
    showPanel(null);
    onClose?.();
  }
  return {
    get isOpen() { return !root.hidden; },
    // A race started or ended while open: lock / unlock the items.
    refresh() {
      if (root.hidden) return;
      renderList();
      if ((panel === 'mp' || panel === 'assists') && !roam()) showPanel(null);
    },
    open, close, toggle() { (root.hidden ? open : close)(); },
    // Keys while open (index.html sends them here first).
    key(e) {
      if (root.hidden) return false;
      if (e.target instanceof HTMLInputElement && e.target.type !== 'range') return true; // (a text box keeps its keys)
      const c = e.code, dx = c === 'ArrowRight' || c === 'KeyD' ? 1 : c === 'ArrowLeft' || c === 'KeyA' ? -1 : 0;
      const dy = c === 'ArrowDown' || c === 'KeyS' ? 1 : c === 'ArrowUp' || c === 'KeyW' ? -1 : 0;
      if (c === 'Backspace' || c === 'Escape') { if (e.repeat) return true; if (panel) { if (panel === 'mp' && mpView === 'join' && !mp.connected) mpAction('back'); else showPanel(null); } else close(); }
      else if (c === 'Enter' || c === 'Space') { if (!e.repeat) { if (panel) press(); else activate(); } }
      else if (panel === 'settings' && (c === 'KeyQ' || c === 'KeyE' || c === 'Tab')) turn(TABS[(TABS.indexOf(tab) + (c === 'KeyQ' || e.shiftKey ? -1 : 1) + TABS.length) % TABS.length]);
      else if (dy) { if (panel) step(dy); else move(0, dy); }
      else if (dx) { if (panel) change(dx); else move(dx, 0); }
      return true;
    },
    // From the multiplayer side (multiplayer.js ui.*).
    mpStatus(text) { mpStatus = text; if (panel === 'mp') renderMp(); },
    // Linked: straight back to the road (free roam), not left on the menu.
    mpConnected(name) { mpStatus = name; mpView = 'menu'; raceOpen = false; close(); },
    roster() { if (!root.hidden && panel === 'mp') renderMp(); },
    mpClosed(reason) { mpView = 'menu'; mpStatus = ''; if (reason) mpError = reason; if (!root.hidden) { renderList(); if (panel === 'mp') renderMp(); } },
  };
}

// ---- on the road: toasts, countdown, result, penalties ----
const escH = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
export function createMpHud() {
  const root = document.createElement('div');
  root.id = 'mphud';
  root.innerHTML = `<div class="mh-toast"></div><div class="mh-count"></div><div class="mh-result"></div><div class="mh-pen"></div>`;
  document.body.appendChild(root);
  const penEl = root.querySelector('.mh-pen');
  let penT = 0;
  const toastEl = root.querySelector('.mh-toast'), countEl = root.querySelector('.mh-count'), resEl = root.querySelector('.mh-result');
  const said = []; // the line on show, then those waiting
  let sayT = 0;
  function say() {
    clearTimeout(sayT);
    toastEl.classList.toggle('on', said.length > 0);
    if (!said.length) return;
    toastEl.textContent = said[0]; pop(toastEl);
    sayT = setTimeout(() => { said.shift(); say(); }, 2200);
  }
  const pop = (el) => { el.classList.remove('pop'); void el.offsetWidth; el.classList.add('pop'); };
  // A drift race's card: the verdict, then each driver's score broken down.
  const pts = (n) => Math.round(n).toLocaleString('en-US');
  const ORD = (n) => `${n}${['ST', 'ND', 'RD'][n - 1] ?? 'TH'}`;
  // A race's result: your place, then everyone in order.
  function placeCard(r, row) {
    resEl.innerHTML = `<div class="mh-big">${r.place === 1 ? 'YOU WIN!' : `${ORD(r.place)} PLACE`}</div>
      <div class="mh-rows${r.n > 2 ? ' many' : ''}">${r.rows.map(row).join('')}</div>`;
    resEl.classList.add('on'); resEl.classList.toggle('lose', r.place !== 1); pop(resEl);
  }
  function driftResult(r) {
    const line = (who, x) => `<div><small>${escH(who)}</small><b>${pts(x.total)}</b>
      <i class="dr">DRIFT ${pts(x.drift)}${x.lead ? ` · LEAD ${pts(x.lead)}` : ''}${x.bonus ? ` · FLAG +${pts(x.bonus)}` : ''}</i></div>`;
    if (r.solo) {
      resEl.innerHTML = `<div class="mh-big">${r.record ? 'NEW BEST!' : 'FINISH!'}</div>
        <div class="mh-rows">${line('YOU', r.me)}<div><small>BEST</small><b>${pts(Math.max(r.best, r.me.total))}</b></div></div>`;
      resEl.classList.add('on'); resEl.classList.remove('lose'); pop(resEl);
      return;
    }
    placeCard(r, (x, k) => x.dnf
      ? `<div class="dnf"><small>DNF · ${escH(String(x.name).toUpperCase())}</small><b>${pts(x.line.total)}</b><i>LEFT</i></div>`
      : line(`${ORD(k + 1)} · ${String(x.name).toUpperCase()}`, x.line).replace('<div>', `<div${x.me ? ' class="me"' : ''}>`));
  }
  return {
    // The narration box, top middle: one line at a time, 2.2 s each, three waiting at most. News
    // of the same thing (ABS on, ABS off) takes its older line's place.
    toast(text) {
      const kind = (t) => t.split(' · ')[0], same = said.findIndex((t) => kind(t) === kind(text));
      if (same >= 0) said[same] = text; else said.push(text);
      while (said.length > 4) said.splice(1, 1);
      if (same === 0 || said.length === 1) say();
    },
    countdown(n) {
      if (n == null) { countEl.classList.remove('on'); return; }
      countEl.innerHTML = `<b>${n}</b>`; countEl.classList.add('on'); countEl.classList.toggle('go', n === 'GO'); countEl.classList.toggle('fin', n === 'FINISH'); pop(countEl);
    },
    // A penalty: a slanted card slammed in from the right. `mine`: red (it's you), else
    // ink (the other car). { who, metres, seconds?, how, n, mine }
    penalty(p) {
      const cost = `−${Math.round(p.metres)} M${p.seconds ? ` · −${p.seconds} S` : ''}`;
      penEl.innerHTML = `<div class="mp-burst"></div>
        <div class="mp-head">${ransom('PENALTY!!')}</div>
        <div class="mp-who"><small>${p.mine && p.who === 'YOU' ? 'ON' : 'TO'}</small>${escH(String(p.who).toUpperCase())}${p.n > 1 ? `<em>×${p.n}</em>` : ''}</div>
        <div class="mp-cost">${cost}</div>
        <div class="mp-why">${escH(String(p.how || 'contact').toUpperCase())} · OVERTAKING CONTACT</div>`;
      penEl.classList.toggle('theirs', !p.mine);
      penEl.classList.remove('on', 'out'); void penEl.offsetWidth; penEl.classList.add('on');
      clearTimeout(penT);
      penT = setTimeout(() => { penEl.classList.add('out'); penT = setTimeout(() => penEl.classList.remove('on', 'out'), 350); }, 3600);
    },
    result(r) {
      if (!r) { resEl.classList.remove('on'); return; }
      if (r.kind === 'drift') return driftResult(r);
      if (r.kind === 'long') { // (a long run's end: how far, what it earned)
        resEl.innerHTML = `<div class="mh-big">${r.record ? 'NEW BEST!' : 'WRECKED!'}</div>
          <div class="mh-rows"><div class="me"><small>ROAD</small><b>${(r.metres / 1000).toFixed(2)} KM</b></div><div><small>BEST</small><b>${(r.best / 1000).toFixed(2)} KM</b></div><div><small>EARNED</small><b>${pts(r.earned)}</b></div></div>
          <div class="mh-next">ENTER · NEW RUN &nbsp; BACKSPACE · FREE ROAM</div>`;
        resEl.classList.add('on'); resEl.classList.remove('lose'); pop(resEl); return;
      }
      const m = (x) => `${(Math.max(0, x) / 1000).toFixed(2)} KM`;
      placeCard(r, (x, k) => x.dnf
        ? `<div class="dnf"><small>DNF · ${escH(String(x.name).toUpperCase())}</small><b>${m(x.value)}</b><i>LEFT</i></div>`
        : `<div${x.me ? ' class="me"' : ''}><small>${ORD(k + 1)} · ${escH(String(x.name).toUpperCase())}</small><b>${m(x.value)}</b>${x.pen ? `<i>−${Math.round(x.pen)} M PEN</i>` : ''}</div>`);
    },
  };
}
