// The first drive: three speech balloons, one after another (go and steer, the handbrake, the
// menu), each gone once it's done, and never shown again after that.
//
//   const first = createFirstDrive();      // null once all three have been seen
//   first?.update(dt, { kmh, steer, handbrake, menu });

const KEY = 'touge101-first-drive';
const key = (...k) => k.map((x) => `<kbd>${x}</kbd>`).join('');
const STEPS = [
  { html: `${key('W')}GO ${key('A', 'D')}STEER`, when: () => true, done: (s) => s.go && s.turned },
  { html: `${key('SPACE')}HANDBRAKE, IN A BEND`, when: (s) => s.kmh > 50, done: (s) => s.handbrake, most: 20 },
  { html: `${key('ESC')}MENU: CAMERA, WEATHER, ASSISTS`, when: () => true, done: (s) => s.menu, most: 9 },
];

export function createFirstDrive() {
  let at = +(localStorage.getItem(KEY) ?? 0), t = 0, gap = 1.5, shown = false;
  if (at >= STEPS.length || localStorage.getItem('touge101-points')) return null; // (has driven before)
  const el = document.createElement('div');
  el.id = 'firstdrive';
  document.body.append(el);
  const s = { go: false, turned: false };
  return {
    update(dt, now) {
      const step = STEPS[at];
      if (!step) return;
      Object.assign(s, now);
      s.go ||= now.kmh > 20; s.turned ||= Math.abs(now.steer) > 0.3;
      if (!shown) {
        if ((gap -= dt) > 0 || !step.when(s)) return;
        el.innerHTML = step.html; el.classList.add('on'); shown = true; t = 0;
      }
      t += dt;
      if (t > 1 && (step.done(s) || t > (step.most ?? Infinity))) {
        el.classList.remove('on'); shown = false; gap = 1.2;
        localStorage.setItem(KEY, ++at);
      }
    },
  };
}
