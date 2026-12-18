// Pause menu (Backspace while driving), a manga page like the car select: a vertical title
// strip, the items as a two-column grid of panels, an open sub-page (multiplayer, controls...)
// laid over the grid as one big panel.
// Also the multiplayer bits on the road: toasts, the race countdown, the result card.
//
//   const pause = createPauseMenu({ items, mp, onOpen, onClose });
//   pause.open() / pause.close() / pause.toggle() / pause.isOpen / pause.key(e) → handled?

import { ransom } from './menu.js';
import { cleanCode } from '../net/net.js';

export function createPauseMenu({ actions, mp, onOpen, onClose }) {
  const root = document.createElement('div');
  root.id = 'pause';
  root.hidden = true;
  root.innerHTML = `
    <div class="ps-shade"></div><div class="ps-page"></div>
    <aside class="ps-strip"><div class="ps-strip-jp">一時停止</div><header class="ps-title">PAUSE</header><div class="ps-strip-sfx">シーン…</div></aside>
    <div class="ps-idle"><div class="ps-idle-sfx">シーン…</div><p class="ps-idle-narr">— the road waits.</p></div>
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
      <h2><span>SETTINGS</span></h2>
      <div class="ps-body"></div>
    </section>
    <section class="ps-panel" data-p="controls">
      <h2><span>CONTROLS</span></h2>
      <dl class="ps-keys">
        <dt>W / ↑</dt><dd>Throttle</dd><dt>S / ↓</dt><dd>Brake · reverse</dd><dt>A D / ← →</dt><dd>Steer</dd>
        <dt>Shift / Space</dt><dd>Handbrake</dd><dt>Q / E</dt><dd>Shift down / up (manual box)</dd><dt>R</dt><dd>Rev cap (off → 3000 … 7000)</dd><dt>Backspace</dt><dd>Pause menu (RESTART: back to the start)</dd>
        <dt>N</dt><dd>New road (solo)</dd><dt>Tab</dt><dd>Race standings</dd><dt>U</dt><dd>Mute</dd>
      </dl>
    </section>
    <footer class="ps-foot"><span><kbd>▲</kbd><kbd>▼</kbd>CHOOSE</span><span><kbd>ENTER</kbd>OK</span><span><kbd>BKSP</kbd>BACK</span><em class="ps-narr">— the road waits.</em></footer>`;
  document.body.appendChild(root);
  const list = root.querySelector('.ps-list');
  const mpBody = root.querySelector('[data-p="mp"] .ps-body');
  const asBody = root.querySelector('[data-p="assists"] .ps-body');
  const drBody = root.querySelector('[data-p="drift"] .ps-body');
  const stBody = root.querySelector('[data-p="settings"] .ps-body');
  let raceKind = 'grip', runMin = 3, raceOpen = false;
  // Multiplayer and the assists are set in free roam only, never mid-race.
  const roam = () => actions.freeRoam();
  let sel = 0, panel = null, mpView = 'menu', mpError = '', mpCode = '', mpStatus = '', raceMin = 3, inviteMode = 'roam';

  // The items, rebuilt each time the menu opens (some depend on being online).
  const ITEMS = () => [
    { id: 'resume', label: 'RESUME', sub: 'back to the road' },
    { id: 'reset', label: 'RESET CAR', sub: 'back on the road where you are' },
    !mp.connected && { id: 'restart', label: 'RESTART', sub: 'from the start of the road' },
    mp.connected && roam() && { id: 'catch', label: `CATCH UP TO P${mp.rivalNo}`, sub: 'rolling start beside them' },
    !mp.linking && { id: 'drift', label: 'DRIFT RUN', sub: 'solo · stack drift points', lock: !roam() },
    !mp.connected && { id: 'auto', label: 'AUTO DRIVE', sub: actions.autoDrive() ? 'any drive key takes it back' : 'sit back · cinematic cameras', tag: actions.autoDrive() ? 'ON' : '', lock: !roam() },
    { id: 'mp', label: 'MULTIPLAYER', sub: 'up to six cars', tag: mp.connected ? 'ONLINE' : mp.linking ? '…' : '', lock: !roam() },
    { id: 'assists', label: 'ASSISTS', sub: 'ABS · TC · rev match', lock: !roam() },
    { id: 'controls', label: 'CONTROLS', sub: 'keys and pads' },
    { id: 'settings', label: 'SETTINGS', sub: 'sound · sky · quality', tag: actions.soundOn() ? '' : 'MUTED' },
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
    panel = p;
    root.querySelectorAll('.ps-panel').forEach((el) => el.classList.toggle('open', el.dataset.p === p));
    if (p === 'mp') renderMp();
    if (p === 'assists') renderAssists();
    if (p === 'drift') renderDrift();
    if (p === 'settings') renderSettings();
  }
  // A locked item shakes instead of opening.
  function nope(i) {
    const b = list.querySelectorAll('.ps-item')[i];
    if (b) { b.classList.remove('shake'); void b.offsetWidth; b.classList.add('shake'); }
  }

  function activate() {
    const it = items[sel];
    if (!it) return;
    if (it.lock) { nope(sel); return; }
    switch (it.id) {
      case 'resume': close(); break;
      case 'reset': actions.resetCar(); close(); break;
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
    asBody.querySelectorAll('[data-as]').forEach((b) => b.addEventListener('click', () => {
      if (!roam()) return;
      actions.setAssist(b.dataset.as); renderAssists();
      const nb = asBody.querySelector(`[data-as="${b.dataset.as}"] b`); nb?.classList.add('pop');
    }));
  }

  // ---- settings: sound on/off and each part of the mix ----
  const VOLUMES = [['master', 'MASTER', 1], ['engine', 'ENGINE', 1.5], ['whine', 'GEARBOX WHINE', 2], ['pops', 'EXHAUST POPS', 1.5],
    ['tyres', 'TYRES', 1.5], ['wind', 'WIND', 1.5], ['weather', 'RAIN & THUNDER', 2], ['music', 'MUSIC', 2]];
  function renderSettings() {
    const st = actions.sound.settings, on = actions.soundOn();
    const tr = actions.traffic?.get();
    const gf = actions.gfx?.get();
    stBody.innerHTML = `${gf ? `<div class="ps-row"><small>FRAME RATE</small>${[['30', '30'], ['45', '45'], ['60', '60'], ['max', 'MAX']].map(([v, l]) => `<button class="ps-chip${String(gf.fps) === v ? ' on' : ''}" data-gfx="fps:${v}">${l}</button>`).join('')}</div>
      <div class="ps-row"><small>QUALITY</small>${[['high', 'HIGH'], ['low', 'LOW']].map(([v, l]) => `<button class="ps-chip${gf.quality === v ? ' on' : ''}" data-gfx="quality:${v}">${l}</button>`).join('')}</div>
      <p class="ps-note">A lower frame rate keeps a slow laptop steady (the car handles the same). LOW quality draws fewer pixels, less smoke and softer shadows.</p>` : ''}${actions.traffic ? `<div class="ps-row"><small>TRAFFIC</small>${['off', 'low', 'medium', 'high'].map((d) => `<button class="ps-chip${d === tr ? ' on' : ''}" data-traffic="${d}">${d.toUpperCase()}</button>`).join('')}</div>
      <p class="ps-note">Cars ahead in your lane (keep left) and coming the other way, called out before you meet them. Free roam only.</p>` : ''}
      ${actions.climate ? (() => { const L = actions.climate.lock(), O = actions.climate.options; return [['time', 'TIME OF DAY'], ['season', 'SEASON'], ['weather', 'WEATHER']].map(([k, label]) => `<div class="ps-row ps-wrap"><small>${label}</small>${O[k].map((v) => `<button class="ps-chip${v === L[k] ? ' on' : ''}" data-clim="${k}:${v}">${v.toUpperCase()}</button>`).join('')}</div>`).join(''); })() + '<p class="ps-note">CYCLE / AUTO: the day turns, a new season every day, the weather changes as it likes.</p>' : ''}
      <div class="ps-row"><small>SOUND</small>${[[true, 'ON'], [false, 'OFF']].map(([v, l]) => `<button class="ps-chip${v === on ? ' on' : ''}" data-snd="${v ? 1 : 0}">${l}</button>`).join('')}</div>
      <div class="ps-vols${on ? '' : ' muted'}">${VOLUMES.map(([k, label, max]) => `<label class="ps-vol"><span>${label}</span>
        <input type="range" min="0" max="${max}" step="0.01" value="${st[k]}" data-vol="${k}" style="--fill:${((st[k] / max) * 100).toFixed(1)}%" />
        <b data-volv="${k}">${Math.round(st[k] * 100)}%</b></label>`).join('')}</div>
      <button class="ps-btn" data-reset="1">RESET TO DEFAULT</button>`;
    stBody.querySelectorAll('[data-clim]').forEach((b) => b.addEventListener('click', () => { const [k, v] = b.dataset.clim.split(':'); actions.climate.set(k, v); renderSettings(); }));
    stBody.querySelectorAll('[data-gfx]').forEach((b) => b.addEventListener('click', () => { const [k, v] = b.dataset.gfx.split(':'); actions.gfx.set(k, v); renderSettings(); }));
    stBody.querySelectorAll('[data-traffic]').forEach((b) => b.addEventListener('click', () => { actions.traffic.set(b.dataset.traffic); renderSettings(); }));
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
    stBody.querySelector('[data-reset]').addEventListener('click', () => { for (const [k] of VOLUMES) actions.sound.setSetting(k, actions.sound.defaults[k]); renderSettings(); });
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
        <p class="ps-status">${esc(mpStatus)}</p><button class="ps-btn" data-a="leave">CANCEL</button>`;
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
      inp.focus();
      inp.addEventListener('input', () => { inp.value = cleanCode(inp.value); mpCode = inp.value; });
      inp.addEventListener('keydown', (e) => { if (e.key === 'Enter') { e.preventDefault(); mpAction('dojoin'); } e.stopPropagation(); });
    }
  }
  async function mpAction(a) {
    mpError = '';
    if (a === 'host') {
      mpView = 'hosting'; mpCode = ''; mpStatus = 'opening a room…'; renderMp();
      try { mpCode = await mp.host({ mode: inviteMode, minutes: raceMin }); } catch (e) { mpView = 'menu'; mpError = e.message; }
      renderMp(); renderList();
    } else if (a === 'join') { mpView = 'join'; mpCode = ''; renderMp(); }
    else if (a === 'dojoin') {
      if (mpCode.length !== 4) { mpError = 'the code is 4 letters'; renderMp(); return; }
      mpStatus = 'calling the host…'; renderMp();
      try { await mp.join(mpCode); mpStatus = 'connected, loading their car…'; } catch (e) { mpError = e.message; mpStatus = ''; }
      renderMp(); renderList();
    } else if (a === 'back') { mpView = 'menu'; renderMp(); }
    else if (a === 'leave') { mp.leave(); mpView = 'menu'; mpStatus = ''; renderMp(); renderList(); }
    else if (a === 'raceopen' || a === 'raceclose') { raceOpen = a === 'raceopen'; renderMp(); }
    else if (a === 'race') { raceOpen = false; mp.startRace(raceMin, raceKind); close(); }
  }
  const inviteText = () => (mp.invite?.mode === 'race' ? `RACE INVITE · ${mp.invite.minutes} MIN · starts a few seconds after the last one joins`
    : mp.invite?.mode === 'drift' ? `DRIFT RACE INVITE · ${mp.invite.minutes} MIN · starts a few seconds after the last one joins` : 'FREE ROAM INVITE · same road, race any time');
  const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);

  function open() {
    if (!root.hidden) return;
    root.hidden = false;
    root.classList.remove('in'); void root.offsetWidth; root.classList.add('in');
    sel = 0; renderList(); showPanel(null);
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
      if (e.target instanceof HTMLInputElement) return true;
      if (e.code === 'Backspace') { if (panel) showPanel(null); else close(); return true; } // (back a step; text boxes keep it)
      if (e.code === 'ArrowDown' || e.code === 'KeyS') { sel = (sel + 1) % items.length; mark(); }
      else if (e.code === 'ArrowUp' || e.code === 'KeyW') { sel = (sel - 1 + items.length) % items.length; mark(); }
      else if (e.code === 'Enter' || e.code === 'Space') activate();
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
  let toastT = 0;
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
    toast(text) {
      toastEl.textContent = text; toastEl.classList.add('on'); pop(toastEl);
      clearTimeout(toastT); toastT = setTimeout(() => toastEl.classList.remove('on'), 2600);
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
        <div class="mp-head">${ransom('反則!! PENALTY')}</div>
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
      const m = (x) => `${(Math.max(0, x) / 1000).toFixed(2)} KM`;
      placeCard(r, (x, k) => x.dnf
        ? `<div class="dnf"><small>DNF · ${escH(String(x.name).toUpperCase())}</small><b>${m(x.value)}</b><i>LEFT</i></div>`
        : `<div${x.me ? ' class="me"' : ''}><small>${ORD(k + 1)} · ${escH(String(x.name).toUpperCase())}</small><b>${m(x.value)}</b>${x.pen ? `<i>−${Math.round(x.pen)} M PEN</i>` : ''}</div>`);
    },
  };
}
