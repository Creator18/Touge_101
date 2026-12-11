// Pause menu (Esc while driving), in the car select's red / black / white style: a
// slanted list down the left, a panel on the right for multiplayer and the controls.
// Also the multiplayer bits on the road: toasts, the race countdown, the result card.
//
//   const pause = createPauseMenu({ items, mp, onOpen, onClose });
//   pause.open() / pause.close() / pause.toggle() / pause.isOpen / pause.key(e) → handled?

import { ransom } from './menu.js';
import { cleanCode } from './net.js';

export function createPauseMenu({ actions, mp, onOpen, onClose }) {
  const root = document.createElement('div');
  root.id = 'pause';
  root.hidden = true;
  root.innerHTML = `
    <div class="ps-shade"></div><div class="ps-slab"></div>
    <header class="ps-title">${ransom('PAUSE', 11)}</header>
    <nav class="ps-list"></nav>
    <section class="ps-panel" data-p="mp">
      <h2><span>MULTIPLAYER</span></h2>
      <div class="ps-body"></div>
    </section>
    <section class="ps-panel" data-p="assists">
      <h2><span>ASSISTS</span></h2>
      <div class="ps-body"></div>
    </section>
    <section class="ps-panel" data-p="controls">
      <h2><span>CONTROLS</span></h2>
      <dl class="ps-keys">
        <dt>W / ↑</dt><dd>Throttle</dd><dt>S / ↓</dt><dd>Brake · reverse</dd><dt>A D / ← →</dt><dd>Steer</dd>
        <dt>Shift / Space</dt><dd>Handbrake</dd><dt>Q / E</dt><dd>Shift down / up (manual box)</dd><dt>R</dt><dd>Rev cap (off → 3000 … 7000)</dd><dt>Backspace</dt><dd>Back to the start</dd>
        <dt>N</dt><dd>New road (solo)</dd><dt>Tab</dt><dd>Race standings</dd><dt>U · P</dt><dd>Mute · sound settings</dd><dt>Esc</dt><dd>Pause</dd>
      </dl>
    </section>
    <footer class="ps-foot"><span><kbd>▲</kbd><kbd>▼</kbd>SELECT</span><span><kbd>ENTER</kbd>OK</span><span><kbd>ESC</kbd>BACK</span></footer>`;
  document.body.appendChild(root);
  const list = root.querySelector('.ps-list');
  const mpBody = root.querySelector('[data-p="mp"] .ps-body');
  const asBody = root.querySelector('[data-p="assists"] .ps-body');
  // Multiplayer and the assists are set in free roam only, never mid-race.
  const roam = () => actions.freeRoam();
  let sel = 0, panel = null, mpView = 'menu', mpError = '', mpCode = '', mpStatus = '', raceMin = 3, inviteMode = 'roam';

  // The items, rebuilt each time the menu opens (some depend on being online).
  const ITEMS = () => [
    { id: 'resume', label: 'RESUME' },
    { id: 'reset', label: 'RESET CAR', sub: 'back on the road where you are' },
    !mp.connected && { id: 'restart', label: 'RESTART', sub: 'from the start of the road' },
    mp.connected && roam() && { id: 'catch', label: `CATCH UP TO P${mp.rivalNo}`, sub: 'rolling start beside them' },
    { id: 'mp', label: 'MULTIPLAYER', tag: mp.connected ? 'ONLINE' : mp.linking ? '…' : '', lock: !roam() },
    { id: 'assists', label: 'ASSISTS', lock: !roam() },
    { id: 'controls', label: 'CONTROLS' },
    { id: 'sound', label: 'SOUND', tag: actions.soundOn() ? 'ON' : 'OFF' },
    { id: 'select', label: 'CAR SELECT', sub: mp.connected || mp.linking ? 'leaves the room' : '' },
  ].filter(Boolean);
  let items = [];
  function renderList() {
    items = ITEMS();
    sel = Math.min(sel, items.length - 1);
    list.innerHTML = items.map((it, i) => `<button class="ps-item${i === sel ? ' on' : ''}${it.lock ? ' lock' : ''}" data-i="${i}" style="--k:${i}">
      <span class="ps-label">${it.label}</span>${it.tag ? `<span class="ps-tag">${it.tag}</span>` : ''}${it.lock ? '<span class="ps-sub">free roam only</span>' : it.sub ? `<span class="ps-sub">${it.sub}</span>` : ''}</button>`).join('');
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
      case 'assists': showPanel(panel === 'assists' ? null : 'assists'); break;
      case 'controls': showPanel(panel === 'controls' ? null : 'controls'); break;
      case 'sound': actions.toggleSound(); renderList(); break;
      case 'select': mp.leave(); actions.carSelect(); break;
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

  // ---- the multiplayer panel ----
  function renderMp() {
    const tiles = (s) => [...s.padEnd(4, ' ')].map((c) => `<b>${c.trim() || '&nbsp;'}</b>`).join('');
    let h = '';
    if (mp.connected) {
      h = `<div class="ps-vs"><small>RACING WITH</small><b>${esc(mpStatus || 'RIVAL')}</b></div><p class="ps-invite">${inviteText()}</p>`;
      if (mp.role === 'host') {
        h += `<div class="ps-row"><small>RACE LENGTH</small>${[3, 5, 10].map((n) => `<button class="ps-chip${n === raceMin ? ' on' : ''}" data-min="${n}">${n} MIN</button>`).join('')}</div>
          <button class="ps-btn go" data-a="race">${mp.racing ? 'RESTART RACE' : 'START RACE'}</button>`;
      } else h += `<p class="ps-note">The host starts the races. Free roam till then.</p>`;
      h += `<button class="ps-btn" data-a="leave">LEAVE ROOM</button>`;
    } else if (mpView === 'hosting') {
      h = `<p class="ps-note">Tell your friend this code:</p><div class="ps-code">${tiles(mpCode)}</div>
        <p class="ps-invite">${inviteText()}</p>
        <p class="ps-status">${esc(mpStatus)}</p><button class="ps-btn" data-a="leave">CANCEL</button>`;
    } else if (mpView === 'join') {
      h = `<p class="ps-note">Type the host's 4-letter code:</p>
        <input class="ps-input" maxlength="4" autocomplete="off" spellcheck="false" value="${esc(mpCode)}" placeholder="····" />
        <p class="ps-status">${esc(mpError || mpStatus)}</p>
        <button class="ps-btn go" data-a="dojoin">JOIN!</button><button class="ps-btn" data-a="back">BACK</button>`;
    } else {
      h = `<p class="ps-note">Two players, one road. One hosts a room, the other joins with its code.</p>
        ${mpError ? `<p class="ps-status err">${esc(mpError)}</p>` : ''}
        <div class="ps-row"><small>INVITE TO</small>${[['roam', 'FREE ROAM'], ['race', 'A RACE']].map(([k, l]) => `<button class="ps-chip${k === inviteMode ? ' on' : ''}" data-mode="${k}">${l}</button>`).join('')}</div>
        ${inviteMode === 'race' ? `<div class="ps-row"><small>RACE LENGTH</small>${[3, 5, 10].map((n) => `<button class="ps-chip${n === raceMin ? ' on' : ''}" data-min="${n}">${n} MIN</button>`).join('')}</div>` : ''}
        <button class="ps-btn go" data-a="host">HOST A ROOM</button><button class="ps-btn" data-a="join">JOIN A ROOM</button>`;
    }
    mpBody.innerHTML = h;
    mpBody.querySelectorAll('[data-a]').forEach((b) => b.addEventListener('click', () => mpAction(b.dataset.a)));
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
    else if (a === 'race') { mp.startRace(raceMin); close(); }
  }
  const inviteText = () => (mp.invite?.mode === 'race' ? `RACE INVITE · ${mp.invite.minutes} MIN · starts when they join` : 'FREE ROAM INVITE · same road, race any time');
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
      if (e.code === 'Escape') { if (panel) showPanel(null); else close(); return true; }
      if (e.target instanceof HTMLInputElement) return true;
      if (e.code === 'ArrowDown' || e.code === 'KeyS') { sel = (sel + 1) % items.length; mark(); }
      else if (e.code === 'ArrowUp' || e.code === 'KeyW') { sel = (sel - 1 + items.length) % items.length; mark(); }
      else if (e.code === 'Enter' || e.code === 'Space') activate();
      return true;
    },
    // From the multiplayer side (multiplayer.js ui.*).
    mpStatus(text) { mpStatus = text; if (panel === 'mp') renderMp(); },
    mpConnected(name) { mpStatus = name; mpView = 'menu'; if (!root.hidden) { renderList(); if (panel === 'mp') renderMp(); } },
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
  return {
    toast(text) {
      toastEl.textContent = text; toastEl.classList.add('on'); pop(toastEl);
      clearTimeout(toastT); toastT = setTimeout(() => toastEl.classList.remove('on'), 2600);
    },
    countdown(n) {
      if (n == null) { countEl.classList.remove('on'); return; }
      countEl.innerHTML = `<b>${n}</b>`; countEl.classList.add('on'); countEl.classList.toggle('go', n === 'GO'); pop(countEl);
    },
    // A penalty: a slanted card slammed in from the right. `mine`: red (it's you), else
    // ink (the other car). { who, metres, seconds?, how, n, mine }
    penalty(p) {
      const cost = `−${Math.round(p.metres)} M${p.seconds ? ` · −${p.seconds} S` : ''}`;
      penEl.innerHTML = `<div class="mp-burst"></div>
        <div class="mp-head">${ransom('PENALTY', 7 + (p.n || 0))}</div>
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
      const m = (x) => `${(Math.max(0, x) / 1000).toFixed(2)} KM`;
      resEl.innerHTML = `<div class="mh-big">${r.tie ? 'DEAD HEAT!' : r.win ? 'YOU WIN!' : 'YOU LOSE…'}</div>
        <div class="mh-rows"><div><small>YOU</small><b>${m(r.mine)}</b>${r.penMine ? `<i>−${Math.round(r.penMine)} M PEN</i>` : ''}</div><div><small>${r.rival.toUpperCase()}</small><b>${m(r.theirs)}</b>${r.penTheirs ? `<i>−${Math.round(r.penTheirs)} M PEN</i>` : ''}</div></div>`;
      resEl.classList.add('on'); resEl.classList.toggle('lose', !r.win && !r.tie); pop(resEl);
    },
  };
}
