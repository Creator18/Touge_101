// Car select: a full-screen menu over the showroom, drawn as a page of manga: ink on
// paper, panels with gutters, a vertical title strip, the car in a big slanted panel
// (index.html clips the 3D view to it), narration captions, katakana sound effects, key
// hints in speech balloons. Everything is plain DOM + CSS (menu.css lays out the garage,
// manga.css draws the page).
//
//   const menu = createCarMenu({ cars, onPick(i), onDrive(), onGarage() })
//     cars: [{ id, name, maker, country, paint, dims: { length, width, height, wheelbase, track } }]
//   menu.set(i)        show car i as the chosen one (animates the panels)
//   menu.show(on)      overlay on / off
//   menu.askName(n)    ask the driver's name (resolves with it, or null)
//   menu.confirm()     play the "go" wipe; resolves when the screen is covered

const COUNTRY = { JP: 'JAPAN', IT: 'ITALY', DE: 'GERMANY', FR: 'FRANCE', GB: 'BRITAIN', US: 'U.S.A.', SE: 'SWEDEN' };
// The country in kanji (old-style names, as a manga would letter them) for the vertical strip.
const LAND = { JP: '日本', IT: '伊太利', DE: '独逸', FR: '仏蘭西', GB: '英国', US: '米国', SE: '瑞典' };
// The made-up makers in katakana.
const KANA = { Tsubame: 'ツバメ', Kitsune: 'キツネ', Akatsuki: 'アカツキ', Shirasagi: 'シラサギ', Kogarashi: 'コガラシ', Vespertino: 'ヴェスペルティーノ',
  Brisant: 'ブリザン', Ashcombe: 'アシュコム', Falkner: 'ファルクナー', Ironside: 'アイアンサイド', Halvorsen: 'ハルヴォルセン', Norrsken: 'ノルシェン', Ardesia: 'アルデジア' };
const SFX = ['ブォン!!', 'ギャン!!', 'ドドド…', 'ヴォォン!', 'キュイーン', 'バババッ'];

// Hand-lettered heading (was a ransom-note title; the name stays for its callers).
export function ransom(text) {
  return `<span class="mg-letter">${text}</span>`;
}

export function createCarMenu({ cars, onPick, onDrive, onGarage }) {
  const root = document.createElement('div');
  root.id = 'carmenu';
  // Extent of each measurement over all the cars, so the bars compare them.
  const KEYS = [['length', 'LENGTH'], ['wheelbase', 'WHEELBASE'], ['track', 'TRACK'], ['height', 'HEIGHT']];
  const range = Object.fromEntries(KEYS.map(([k]) => {
    const vals = cars.map((c) => c.dims[k]);
    return [k, [Math.min(...vals), Math.max(...vals)]];
  }));

  // The backdrop goes under the (see-through) canvas, the rest over it.
  const bg = document.createElement('div');
  bg.id = 'carmenu-bg';
  // the car's panel: paper, a screentone floor and focus lines (the 3D view is clipped into it)
  bg.innerHTML = `<div class="cm-carp"><div class="cm-floor"></div><div class="cm-focus"></div></div>`;
  document.body.prepend(bg);
  const n2 = (i) => String(i + 1).padStart(2, '0');
  root.innerHTML = `
    <aside class="cm-strip">
      <div class="cm-strip-jp">愛車選択</div><div class="cm-title">CHOOSE YOUR RIDE</div>
      <div class="cm-count"><small>No.</small><b class="cm-n">01</b><span>/ ${String(cars.length).padStart(2, '0')}</span></div>
    </aside>
    <div class="cm-chap"><span class="cm-chap-no">第 <b class="cm-n">01</b> 話 · CHAPTER</span><span class="cm-chap-name"></span></div>
    <div class="cm-sfx"></div><div class="cm-sfx2">ギュッ</div>
    <nav class="cm-list">${cars.map((c, i) => `
      <button class="cm-item" data-i="${i}"><span class="cm-idx">${n2(i)}</span><span class="cm-name">${c.name}</span></button>`).join('')}
    </nav>
    <section class="cm-card">
      <div class="cm-namep">
        <div class="cm-maker"><span class="cm-flag"></span><span class="cm-makername"></span></div>
        <h1 class="cm-big"><span class="cm-big-shadow"></span><span class="cm-big-text"></span></h1>
        <div class="cm-kana"></div>
        <div class="cm-swatch"><i></i><span>FACTORY COLOUR</span></div>
        <div class="cm-land"></div>
      </div>
      <div class="cm-statp">
        <div class="cm-stats-hd"><span>諸元 · SPEC SHEET</span><span>m</span></div>
        <div class="cm-stats">${KEYS.map(([k, label]) => `
          <div class="cm-stat" data-k="${k}"><span class="cm-sl">${label}</span><span class="cm-bar"><i></i></span><b class="cm-sv"></b></div>`).join('')}
        </div>
      </div>
    </section>
    <button class="cm-arrow left" aria-label="previous car"></button>
    <button class="cm-arrow right" aria-label="next car"></button>
    <footer class="cm-keys">
      <span class="cm-key"><kbd>◀</kbd><kbd>▶</kbd>SELECT<small>えらぶ</small></span>
      <span class="cm-key"><kbd>G</kbd>TUNE<small>チューン</small></span>
      <span class="cm-key go"><span><small>ENTER</small>出発!! DRIVE</span></span>
    </footer>
    <div class="cm-ask" hidden>
      <div class="cm-ask-box">
        <header class="cm-ask-title"><b>誰が走る?</b>WHO'S DRIVING?</header>
        <label class="cm-ask-label">DRIVER NAME · 名前</label>
        <input class="cm-ask-input" maxlength="14" autocomplete="off" spellcheck="false" placeholder="YOUR NAME" />
        <div class="cm-ask-acct" hidden>
          <label class="cm-ask-label">PASSWORD · 合言葉 <small>empty = guest, saved in this browser only</small></label>
          <input class="cm-ask-pass" type="password" maxlength="64" autocomplete="current-password" placeholder="••••••" />
        </div>
        <p class="cm-ask-who" hidden><span></span><button class="cm-ask-out">LOG OUT</button></p>
        <p class="cm-ask-err"></p>
        <div class="cm-ask-keys"><button class="cm-ask-go"><kbd>ENTER</kbd>LET'S GO!</button><button class="cm-ask-reg" hidden>REGISTER</button><button class="cm-ask-back"><kbd>ESC</kbd>BACK</button></div>
      </div>
    </div>
    <div class="cm-wipe"><div class="w1"></div><div class="w2"><div class="cm-focus"></div></div><div class="w3"><span>出発!!<small>LET'S GO!</small></span></div></div>`;
  document.body.appendChild(root);

  const $ = (q) => root.querySelector(q);
  const items = [...root.querySelectorAll('.cm-item')];
  let cur = -1;

  function set(i) {
    i = ((i % cars.length) + cars.length) % cars.length;
    if (i === cur) return;
    const c = cars[i];
    cur = i;
    items.forEach((el, k) => el.classList.toggle('on', k === i));
    items[i].scrollIntoView({ block: 'nearest' });
    root.querySelectorAll('.cm-n').forEach((e) => (e.textContent = String(i + 1).padStart(2, '0')));
    $('.cm-chap-name').textContent = c.name;
    $('.cm-makername').textContent = c.maker.toUpperCase();
    $('.cm-flag').textContent = COUNTRY[c.country] ?? '';
    $('.cm-land').textContent = LAND[c.country] ?? '';
    $('.cm-kana').textContent = `${KANA[c.maker] ?? c.maker}・${c.model}`;
    $('.cm-sfx').textContent = SFX[i % SFX.length];
    $('.cm-big-text').textContent = $('.cm-big-shadow').textContent = c.model.toUpperCase();
    // the name as big as its panel allows (long ones step down till they fit)
    const big = $('.cm-big');
    big.style.fontSize = '';
    for (let px = parseFloat(getComputedStyle(big).fontSize); big.scrollWidth > big.clientWidth && px > 22; ) big.style.fontSize = `${(px *= 0.92).toFixed(1)}px`;
    $('.cm-swatch i').style.background = c.paint;
    for (const [k] of KEYS) {
      const el = root.querySelector(`.cm-stat[data-k="${k}"]`);
      const [lo, hi] = range[k], v = c.dims[k];
      el.querySelector('i').style.width = `${(22 + 78 * (hi > lo ? (v - lo) / (hi - lo) : 1)).toFixed(0)}%`;
      el.querySelector('.cm-sv').textContent = `${v.toFixed(2)} m`;
    }
    // replay the card's entrance
    const card = $('.cm-card');
    card.classList.remove('enter');
    void card.offsetWidth;
    card.classList.add('enter');
  }

  items.forEach((el) => el.addEventListener('click', () => onPick(+el.dataset.i)));
  $('.cm-arrow.left').addEventListener('click', () => onPick(cur - 1));
  $('.cm-arrow.right').addEventListener('click', () => onPick(cur + 1));
  $('.cm-key.go').addEventListener('click', () => onDrive());
  root.querySelectorAll('.cm-key')[1].addEventListener('click', () => onGarage());
  let wheelT = 0;
  root.addEventListener('wheel', (e) => {
    if (e.target.closest('.cm-list')) return; // the list scrolls itself
    const now = performance.now();
    if (now - wheelT < 220) return;
    wheelT = now;
    onPick(cur + (e.deltaY > 0 ? 1 : -1));
  }, { passive: true });

  // Ask who's driving (pre-filled with `name`): resolves with the name, or null on Esc.
  // acct (optional, src/net/account.js): with it, a password logs in, REGISTER claims the name,
  // and no password plays as a guest. Resolves with { name, synced } (synced: the save was replaced), or null.
  function askName(name = '', acct = null) {
    const box = $('.cm-ask'), inp = $('.cm-ask-input'), err = $('.cm-ask-err'), pass = $('.cm-ask-pass');
    const on = !!acct?.enabled;
    let user;
    const paint = () => {
      user = on ? acct.user : null;
      inp.value = user ?? name; inp.readOnly = !!user; pass.value = ''; err.textContent = '';
      $('.cm-ask-acct').hidden = $('.cm-ask-reg').hidden = !on || !!user;
      $('.cm-ask-who').hidden = !user;
      if (user) $('.cm-ask-who span').textContent = `SAVED TO ACCOUNT ${user.toUpperCase()}`;
    };
    paint();
    box.hidden = false;
    box.classList.remove('in'); void box.offsetWidth; box.classList.add('in');
    setTimeout(() => { inp.focus(); inp.select(); }, 30);
    return new Promise((resolve) => {
      let busy = false;
      const done = (v) => { box.hidden = true; inp.onkeydown = inp.oninput = pass.onkeydown = null; resolve(v); };
      const run = async (fn, v) => {
        busy = true; err.textContent = '…';
        try { await fn(v, pass.value); done({ name: v, synced: true }); }
        catch (e) { err.textContent = e.message; busy = false; }
      };
      const go = (reg) => {
        if (busy) return;
        const v = inp.value.replace(/\s+/g, ' ').trim();
        if (!v) { err.textContent = 'TYPE A NAME FIRST'; inp.focus(); return; }
        if (on && !user && (reg || pass.value)) run(reg ? acct.register : acct.login, v);
        else done({ name: v, synced: false });
      };
      inp.oninput = () => { inp.value = inp.value.replace(/[<>&"]/g, ''); err.textContent = ''; };
      inp.onkeydown = pass.onkeydown = (e) => {
        e.stopPropagation(); // (the page's keys don't see what's typed here)
        if (e.key === 'Enter') { e.preventDefault(); go(false); }
        else if (e.key === 'Escape') { e.preventDefault(); if (!busy) done(null); }
      };
      $('.cm-ask-go').onclick = () => go(false);
      $('.cm-ask-reg').onclick = () => go(true);
      $('.cm-ask-back').onclick = () => { if (!busy) done(null); };
      $('.cm-ask-out').onclick = async () => { if (busy) return; busy = true; await acct.logout().catch(() => {}); busy = false; paint(); inp.focus(); };
    });
  }
  function confirm() {
    root.classList.add('going');
    return new Promise((r) => setTimeout(r, 900));
  }
  function show(on) { root.hidden = bg.hidden = !on; document.body.classList.toggle('menu', on); }
  function tuning(on) { root.classList.toggle('tuning', on); }
  return { set, show, confirm, askName, tuning, get index() { return cur; }, el: root };
}
