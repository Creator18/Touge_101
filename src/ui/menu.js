// Car select: a full-screen menu over the showroom, in a red / black / white comic-book
// style (slanted cut-out panels, a big condensed name, ransom-note title, halftone).
// The 3D side (the roulette ring of cars on turntables) lives in index.html; this is the
// overlay, keys and mouse. Everything is plain DOM + CSS (menu.css).
//
//   const menu = createCarMenu({ cars, onPick(i), onDrive(), onGarage() })
//     cars: [{ id, name, maker, country, paint, dims: { length, width, height, wheelbase, track } }]
//   menu.set(i)        show car i as the chosen one (animates the panels)
//   menu.show(on)      overlay on / off
//   menu.askName(n)    ask the driver's name (resolves with it, or null)
//   menu.confirm()     play the "go" wipe; resolves when the screen is covered

const COUNTRY = { JP: 'JAPAN', IT: 'ITALY', DE: 'GERMANY', FR: 'FRANCE', GB: 'BRITAIN', US: 'U.S.A.', SE: 'SWEDEN' };

// The title, each letter its own cut-out (ransom-note style): a few looks, a slight tilt.
export function ransom(text, seed = 7) {
  let s = seed;
  const rnd = () => ((s = (s * 16807) % 2147483647) / 2147483647);
  const looks = ['ink', 'paper', 'red', 'paper', 'ink', 'outline'];
  return [...text].map((ch) => {
    if (ch === ' ') return '<span class="r-gap"></span>';
    const look = looks[Math.floor(rnd() * looks.length)];
    const rot = (rnd() - 0.5) * 14, dy = (rnd() - 0.5) * 8, size = 0.88 + rnd() * 0.3;
    const font = ['a', 'b', 'c'][Math.floor(rnd() * 3)];
    return `<span class="r-ch r-${look} r-f${font}" style="transform:translateY(${dy.toFixed(1)}px) rotate(${rot.toFixed(1)}deg);font-size:${size.toFixed(2)}em">${ch}</span>`;
  }).join('');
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
  bg.innerHTML = `<div class="cm-burst"></div><div class="cm-dots"></div>
    <div class="cm-shard s1"></div><div class="cm-shard s2"></div><div class="cm-shard s3"></div>`;
  document.body.prepend(bg);
  root.innerHTML = `
    <div class="cm-slab"></div>
    <header class="cm-title">${ransom('CHOOSE YOUR RIDE')}</header>
    <div class="cm-count"><b class="cm-n">01</b><span>/ ${String(cars.length).padStart(2, '0')}</span></div>
    <nav class="cm-list">${cars.map((c, i) => `
      <button class="cm-item" data-i="${i}"><span class="cm-idx">${String(i + 1).padStart(2, '0')}</span><span class="cm-name">${c.name}</span></button>`).join('')}
    </nav>
    <section class="cm-card">
      <div class="cm-maker"><span class="cm-flag"></span><span class="cm-makername"></span></div>
      <h1 class="cm-big"><span class="cm-big-shadow"></span><span class="cm-big-text"></span></h1>
      <div class="cm-swatch"><i></i><span>FACTORY COLOUR</span></div>
      <div class="cm-stats">${KEYS.map(([k, label]) => `
        <div class="cm-stat" data-k="${k}"><span class="cm-sl">${label}</span><span class="cm-bar"><i></i></span><b class="cm-sv"></b></div>`).join('')}
      </div>
      <div class="cm-slash"></div>
    </section>
    <button class="cm-arrow left" aria-label="previous car">◀</button>
    <button class="cm-arrow right" aria-label="next car">▶</button>
    <footer class="cm-keys">
      <span class="cm-key"><kbd>◀</kbd><kbd>▶</kbd>SELECT</span>
      <span class="cm-key"><kbd>G</kbd>TUNE</span>
      <span class="cm-key go"><kbd>ENTER</kbd>DRIVE!</span>
    </footer>
    <div class="cm-ask" hidden>
      <div class="cm-ask-slab"></div>
      <div class="cm-ask-box">
        <header class="cm-ask-title">${ransom("WHO'S DRIVING?", 5)}</header>
        <label class="cm-ask-label">DRIVER NAME</label>
        <input class="cm-ask-input" maxlength="14" autocomplete="off" spellcheck="false" placeholder="YOUR NAME" />
        <p class="cm-ask-err"></p>
        <div class="cm-ask-keys"><button class="cm-ask-go"><kbd>ENTER</kbd>LET'S GO!</button><button class="cm-ask-back"><kbd>ESC</kbd>BACK</button></div>
      </div>
    </div>
    <div class="cm-wipe"><div class="w1"></div><div class="w2"></div><div class="w3"><span>LET'S GO!</span></div></div>`;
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
    $('.cm-n').textContent = String(i + 1).padStart(2, '0');
    $('.cm-makername').textContent = c.maker.toUpperCase();
    $('.cm-flag').textContent = COUNTRY[c.country] ?? '';
    $('.cm-big-text').textContent = $('.cm-big-shadow').textContent = c.model.toUpperCase();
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
  function askName(name = '') {
    const box = $('.cm-ask'), inp = $('.cm-ask-input'), err = $('.cm-ask-err');
    box.hidden = false;
    box.classList.remove('in'); void box.offsetWidth; box.classList.add('in');
    inp.value = name; err.textContent = '';
    setTimeout(() => { inp.focus(); inp.select(); }, 30);
    return new Promise((resolve) => {
      const done = (v) => { box.hidden = true; inp.onkeydown = inp.oninput = null; $('.cm-ask-go').onclick = $('.cm-ask-back').onclick = null; resolve(v); };
      const go = () => {
        const v = inp.value.replace(/\s+/g, ' ').trim();
        if (!v) { err.textContent = 'TYPE A NAME FIRST'; inp.focus(); return; }
        done(v);
      };
      inp.oninput = () => { inp.value = inp.value.replace(/[<>&"]/g, ''); err.textContent = ''; };
      inp.onkeydown = (e) => {
        e.stopPropagation(); // (the page's keys don't see what's typed here)
        if (e.key === 'Enter') { e.preventDefault(); go(); }
        else if (e.key === 'Escape') { e.preventDefault(); done(null); }
      };
      $('.cm-ask-go').onclick = go;
      $('.cm-ask-back').onclick = () => done(null);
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
