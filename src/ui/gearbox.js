import { gate as drawGate, lever as drawLever, stick as drawStick, wheel as drawWheel, onPlate, PITCH, THROW, STEP } from './gearbox-art.js';

// The gearbox, bottom left: your left hand, drawn (design/ui/152-gearbox-panel.md).
// Three faces, by what the car has:
//   GATE     an H pattern: the lever leaves its slot, crosses, leans on the new gear, drops in
//   STICK    a lever that rocks and springs back, with the gears going by beside it
//   PADDLES  two blades behind the wheel; the one pulled goes black
// Drawn in gearbox-art.js: 2D ink, no 3D.
// A lever follows the physics' own shift (state.shifting / spec.shiftTime), so it lands when
// the gear does at any frame rate. Paddles and sticks are quicker than the eye, so they hold
// their pose a moment longer than the shift lasts. In still gear nothing is redrawn.

// Reverse: 'ul' in a plane of its own left of 1st, 'dr' lower right (under the last gear up
// if that slot is free, else in a plane of its own). hide: reverse's place was never
// confirmed for this car, so it shows only while you are in it. long: the lever, px.
const gate = (rev, plate, knob, long, more) => ({ face: 'gate', rev, plate, knob, long, ...more });
const paddles = (blade, wheel, hub, spokes, more) => ({ face: 'paddles', blade, wheel, hub, spokes, ...more });
const BOXES = {
  'toyota-gt86': gate('ul', 'soft', 'collar', 62), 'toyota-gr86': gate('ul', 'soft', 'collar', 62), 'toyota-gr86-widebody': gate('ul', 'race', 'collar', 62),
  'porsche-911-996': gate('ul', 'soft', 'tall', 68), 'ford-focus-rs': gate('ul', 'round', 'leather', 62),
  'honda-s2000': gate('dr', 'round', 'barrel', 48), 'honda-civic-type-r': gate('dr', 'soft', 'drop', 56), 'honda-nsx-r': gate('dr', 'round', 'titan', 54),
  'toyota-ae86': gate('dr', 'square', 'ball', 68, { thin: true }), 'nissan-fairlady-z-s30': gate('dr', 'soft', 'wood', 68, { thin: true }),
  'mazda-rx7': gate('dr', 'round', 'leather', 60), 'mitsubishi-evo': gate('dr', 'race', 'leather', 62), 'lotus-elise': gate('dr', 'race', 'polished', 62, { thin: true }),
  'suzuki-carry-truck': gate('dr', 'square', 'ball', 70, { thin: true }), 'suzuki-carry-van': gate('dr', 'square', 'ball', 70, { thin: true }),
  'corvette-c7': gate('dr', 'soft', 'pear', 60), 'corvette-stingray': gate('dr', 'soft', 'pear', 60), 'ford-mustang-67': gate('ul', 'square', 'ball', 68),
  'dodge-viper': gate('dr', 'round', 'leather', 58, { hide: true }), 'alpine-a110': gate('dr', 'square', 'ball', 66, { thin: true, hide: true }),
  'ford-mustang-hoonicorn': { face: 'stick', hand: true }, 'nissan-idx': { face: 'stick' },
  'ferrari-f599': paddles('long', 'round', 'round', 'three', { dial: true }), 'ferrari-daytona-sp3': paddles('long', 'flat', 'shield', 'three', { dial: true, mark: true }), 'nissan-gtr': paddles('long', 'round', 'round', 'wide'),
  'porsche-cayman': paddles('small', 'round', 'round', 'three'), 'porsche-panamera': paddles('small', 'round', 'shield', 'wide'), 'audi-r8': paddles('small', 'flat', 'round', 'three'),
  'alfa-romeo-4c': paddles('road', 'flat', 'shield', 'three'), 'toyota-supra': paddles('road', 'round', 'shield', 'wide'), 'koenigsegg-jesko': paddles('road', 'flat', 'round', 'thin', { mark: true }),
  'mclaren-765lt': paddles('horn', 'flat', 'round', 'thin'), 'ferrari-488-gt3': paddles('race', 'race'), 'mercedes-amg-gt3': paddles('race', 'race'),
  'dodge-challenger-hellcat': gate('dr', 'soft', 'ball', 60), 'mazda-rx7-veilside': gate('dr', 'round', 'ball', 60), 'mazda-rx7-fortune': gate('dr', 'round', 'titan', 52), 'porsche-911-rwb': gate('ul', 'round', 'leather', 56),
  'w-motors-lykan': paddles('road', 'round', 'shield', 'three'), 'bugatti-atlantic': paddles('long', 'flat', 'shield', 'three'), 'mercedes-sls': paddles('road', 'flat', 'round', 'three'), 'koenigsegg-one1': paddles('road', 'flat', 'shield', 'thin'), 'apollo-evo': paddles('race', 'race'),
};

const W = 290, H = 170;
const HOLD = 0.16; // s: a pulled paddle or a rocked stick stays put at least this long
const name = (g) => (g < 0 ? 'R' : g === 0 ? 'N' : String(g));
const clamp01 = (v) => Math.min(1, Math.max(0, v));
const ease = (v) => { v = clamp01(v); return v * v * (3 - 2 * v); };

// Where each gear is on the plate: x of its plane, y - away from you, + towards you.
export function layout(box, gears) {
  const own = box.rev === 'ul', up = Math.ceil(gears / 2);         // (own: reverse has a plane before 1st)
  const under = box.rev === 'dr' && gears % 2 === 1;               // (the slot below the last gear is free)
  const planes = up + (own || (box.rev === 'dr' && !under) ? 1 : 0), x0 = (-(planes - 1) * PITCH) / 2, at = {};
  for (let g = 1; g <= gears; g++) at[g] = { x: x0 + (Math.floor((g - 1) / 2) + (own ? 1 : 0)) * PITCH, y: g % 2 ? -THROW : THROW };
  at[-1] = own ? { x: x0, y: -THROW } : { x: x0 + (planes - 1) * PITCH, y: THROW };
  at[0] = { x: at[Math.min(3, gears)].x, y: 0 };                   // the springs rest between 3rd and 4th
  return { at, planes };
}

// Where the lever is, p (0 to 1) of the way through a shift from a to b.
export function leverAt(a, b, p, out) {
  if (p >= 1) { out.x = b.x; out.y = b.y; return out; }
  const press = b.y * 0.66;                                        // it leans on the gear before it drops in
  if (Math.abs(a.x - b.x) < 0.5) {
    out.x = b.x;
    out.y = p < 0.45 ? a.y + (press - a.y) * ease(p / 0.45) : p < 0.8 ? press : press + (b.y - press) * ease((p - 0.8) / 0.2);
    return out;
  }
  if (p < 0.25) { out.x = a.x; out.y = a.y * (1 - ease(p / 0.25)); }
  else if (p < 0.45) { out.x = a.x + (b.x - a.x) * ease((p - 0.25) / 0.2); out.y = 0; }
  else { out.x = b.x; out.y = p < 0.62 ? press * ease((p - 0.45) / 0.17) : p < 0.8 ? press : press + (b.y - press) * ease((p - 0.8) / 0.2); }
  return out;
}

// The name goes under a gate's knob, which may stand over it, and over a wheel's rim.
const TAG = '<text class="gb-mode" x="2" y="20"></text>';
const MIDDLE = [142, 109]; // the plate's middle, in the panel
function plate(box, gears) {
  const { at } = layout(box, gears), numbers = Object.entries(at).filter(([g]) => +g !== 0).map(([g, s]) => ({ gear: +g, name: name(+g), x: s.x, far: s.y < 0 }));
  const planesOf = (list) => [...new Set(list.map((n) => n.x))].sort((a, b) => a - b).map((x) => [x, list.some((n) => n.x === x && n.far), list.some((n) => n.x === x && !n.far)]);
  const face = (list, key) => `<g data-plate="${key}">${drawGate(box, planesOf(list), list)}</g>`, known = box.hide ? numbers.filter((n) => n.gear > 0) : numbers;
  // With reverse unproved there are two plates, and the one that has it shows only while you are in it.
  return `<g transform="translate(${MIDDLE.join(' ')})">${face(known, 'all')}${box.hide ? face(numbers, 'rev') : ''}<g class="gb-streaks"><path class="gi"/></g><g data-lever>${drawLever(box, known)}</g></g>`;
}

// No panel behind it: a copy of all that stands still, in paper and a little fatter, goes under
// the drawing as its edge. (What moves carries its own.)
const EDGE = 9;
function edge(svg) {
  const under = document.createElementNS(svg.namespaceURI, 'g');
  under.setAttribute('class', 'gb-edge');
  for (const c of svg.children) if (c.tagName === 'g') under.append(c.cloneNode(true));
  under.querySelectorAll('defs, clipPath, text, [data-lever], [data-stick], [data-hand], [data-strip], [data-shade], [data-plate="rev"], .gb-num, .gb-streaks, .gb-tone, .gb-sign').forEach((e) => e.remove());
  svg.querySelector('defs').after(under);
  const of = [...under.querySelectorAll('path, ellipse, circle, rect')].map((e) => { const c = getComputedStyle(e); return [e, c.stroke === 'none' ? 0 : parseFloat(c.strokeWidth) || 0, c.fill === 'none' || e.classList.contains('gr-o') || e.classList.contains('gr-i')]; });
  for (const [e, w, line] of of) { if (e.closest('[clip-path]')) { e.remove(); continue; } e.removeAttribute('class'); e.setAttribute('style', `fill:${line ? 'none' : 'var(--paper)'};stroke:var(--paper);stroke-width:${w + EDGE}px`); }
}

export function createGearbox(el) {
  const calm = matchMedia('(prefers-reduced-motion: reduce)');
  let box = null, at = null, q = {}, pos = { x: 0, y: 0 }, from = { x: 0, y: 0 }, last = { x: 0, y: 0 };
  let gear = null, prevShifting = 0, age = 9, dir = 1, strip = 0, moving = false, tag = '', handOn = -1, drawn = {};

  function build(spec) {
    const gears = spec.gears.length;
    box = BOXES[spec.id] ?? paddles('road', 'round', 'round', 'three');
    const face = box.face === 'gate' ? plate(box, gears) : box.face === 'stick' ? drawStick(box, gears) : `<g transform="translate(8 3) scale(.83)">${drawWheel({ ...box, dots: `gb-dots-${spec.id}` }, gears)}</g>`;
    el.innerHTML = `<svg viewBox="0 0 ${W} ${H}"><defs><pattern id="gb-dots-${spec.id}" width="5" height="5" patternUnits="userSpaceOnUse" patternTransform="rotate(45)"><circle class="gi" cx="2.5" cy="2.5" r="1.35"/></pattern></defs>
      ${box.face === 'gate' ? TAG : ''}${face}${box.face === 'gate' ? '' : TAG}</svg>`;
    edge(el.firstElementChild);
    const one = (s) => el.querySelector(s);
    q = { lever: one('[data-lever]'), stalk: one('[data-stalk]'), all: one('[data-plate="all"]'), rev: one('[data-plate="rev"]'), nums: [...el.querySelectorAll('.gb-num')], streak: one('.gb-streaks path'),
      strip: one('[data-strip]'), stick: one('[data-stick]'), hand: one('[data-hand]'), tag: one('.gb-mode'), pads: { '-1': one('[data-pad="-1"]'), 1: one('[data-pad="1"]') } };
    at = box.face === 'gate' ? layout(box, gears).at : null;
    gear = null; age = 9; tag = ''; handOn = -1; drawn = {}; moving = false;
  }
  function place(g) { // straight into gear (a reset, a new car)
    if (at) { pos.x = at[g].x; pos.y = at[g].y; }
    strip = -(g + 1) * STEP;
    age = 9;
  }
  function mark(g) {
    if (!at) return;
    for (const n of q.nums) n.classList.toggle('on', +n.dataset.g === g);
    if (q.rev) { q.rev.style.display = g < 0 ? '' : 'none'; q.all.style.display = g < 0 ? 'none' : ''; }
  }
  const set = (node, key, v) => { if (node && drawn[key] !== v) { drawn[key] = v; node.style.transform = v; } };

  function moveLever(dt) {
    const [x, y] = onPlate(pos.x, pos.y), dx = x - last.x, dy = y - last.y, v = dt > 0 ? Math.hypot(dx, dy) / dt : 0;
    set(q.lever, 'lever', `translate(${x.toFixed(1)}px, ${y.toFixed(1)}px)`);
    // It turns about a point far below the plate: the knob goes further than the foot.
    set(q.stalk, 'stalk', `rotate(${(pos.x * 0.07 - pos.y * 0.07).toFixed(1)}deg) scaleY(${(1 - pos.y * 0.0016).toFixed(3)})`);
    // Speed lines behind the knob, only while it flies.
    const len = calm.matches || v < 160 ? 0 : Math.min(40, v * 0.05), ux = v ? dx / (v * dt) : 0, uy = v ? dy / (v * dt) : 0, kx = x, ky = y - box.long;
    const d = len ? [-12, -4, 4, 12].map((o, i) => { const l = len * (i % 2 ? 1 : 0.7), ax = kx - ux * 17 - uy * o, ay = ky - uy * 17 + ux * o, bx = ax - ux * l, by = ay - uy * l; return `M${ax.toFixed(1)} ${ay.toFixed(1)}l${(-uy * 1.6).toFixed(1)} ${(ux * 1.6).toFixed(1)}L${bx.toFixed(1)} ${by.toFixed(1)}Z`; }).join('') : '';
    if (drawn.s !== d) { drawn.s = d; q.streak.setAttribute('d', d); }
    last.x = x; last.y = y;
  }

  return {
    build,
    update(dt, s, spec) {
      if (!box) return;
      const g = s.gear;
      if (g !== gear || s.shifting > prevShifting + 1e-6) {
        const jump = gear === null || s.shifting <= 0 || calm.matches;
        if (gear !== null && g !== gear) dir = g > gear ? 1 : -1;
        gear = g;
        if (jump) place(g); else { from.x = pos.x; from.y = pos.y; age = 0; }
        mark(g);
        moving = true;
        if (jump && at) [last.x, last.y] = onPlate(pos.x, pos.y);
      }
      prevShifting = s.shifting;
      const t = s.auto ? 'AUTO' : 'MANUAL';
      if (t !== tag) q.tag.textContent = tag = t;
      if (q.hand) {
        const h = s.input?.handbrake ? 1 : 0;
        if (h !== handOn) { handOn = h; q.hand.style.transform = h ? 'rotate(-9deg) scaleY(.9)' : ''; }
      }
      if (!moving) return;
      age += dt;
      if (at) {
        const landed = s.shifting <= 0;
        if (landed) { pos.x = at[g].x; pos.y = at[g].y; } else if (!calm.matches) leverAt(from, at[g], 1 - s.shifting / spec.shiftTime, pos);
        const [x, y] = onPlate(pos.x, pos.y), rest = landed && last.x === x && last.y === y;
        moveLever(dt);
        if (rest) moving = false;
        return;
      }
      const hold = Math.max(HOLD, spec.shiftTime), on = age < hold, want = -(g + 1) * STEP;
      strip += (want - strip) * (calm.matches ? 1 : 1 - Math.exp(-dt * 24));
      if (Math.abs(want - strip) < 0.2) strip = want;
      set(q.strip, 'strip', `translateY(${strip.toFixed(1)}px)`);
      if (q.stick) { // up a gear: pulled back, so towards you and lower on the page
        const k = dir * (on ? ease(age / 0.045) : 1 - ease((age - hold) / 0.1));
        set(q.stick, 'stick', `rotate(${(-9 * k).toFixed(1)}deg) scaleY(${(1 - 0.1 * k).toFixed(3)})`);
      }
      for (const k of [-1, 1]) {
        const pad = q.pads[k];
        if (!pad) continue;
        const hit = on && k === dir;
        if (drawn[`p${k}`] !== hit) { drawn[`p${k}`] = hit; pad.classList.toggle('on', hit); }
        // Pulled: towards you, so bigger. McLaren's is one piece: the other side goes away.
        set(pad, `t${k}`, `scale(${hit ? 1.09 : on && box.blade === 'horn' ? 0.94 : 1})`);
      }
      if (age > hold + 0.12 && strip === want) moving = false;
    },
    get face() { return box?.face; },
    get pos() { return pos; },
    get still() { return !moving; },
  };
}
