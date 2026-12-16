// Steering, bottom right, a manga panel. Left: a sports steering wheel in ink (flat-bottomed
// rim, stitched grips at quarter to three, drilled spokes, the 12 o'clock stripe) turning
// with the car's actual front-wheel angle, geared so full lock is 1¼ turns each way, with
// curved speed lines trailing the rim while it spins. Right: the front axle from above, both
// tyres turned to the real angle, the angle in degrees, the keys held as two chips (to see
// where the input and the wheels differ), and a 逆ハン stamp while a countersteer is on.
//
//   const steer = createSteer(document.getElementById('steer'));
//   steer.update(dt, { angle, lock, input, counter });   // rad, rad, -1..1 (+ = left), bool

const TURNS = 1.25;                         // wheel turns at full lock
const C = 80;                               // the wheel's centre in its 160 × 160 viewBox
const polar = (deg, r) => {                 // deg clockwise from 12 o'clock
  const a = (deg * Math.PI) / 180;
  return [C + r * Math.sin(a), C - r * Math.cos(a)];
};
const arcD = (d0, d1, r) => {
  const [x0, y0] = polar(d0, r), [x1, y1] = polar(d1, r);
  return `M ${x0.toFixed(1)} ${y0.toFixed(1)} A ${r} ${r} 0 ${Math.abs(d1 - d0) > 180 ? 1 : 0} ${d1 > d0 ? 1 : 0} ${x1.toFixed(1)} ${y1.toFixed(1)}`;
};

export function createSteer(root) {
  // The rim: a circle of radius 62 with its bottom cut flat at y = C + 52.
  const fx = Math.sqrt(62 * 62 - 52 * 52);
  const rim = `M ${(C - fx).toFixed(1)} ${C + 52} A 62 62 0 1 1 ${(C + fx).toFixed(1)} ${C + 52} Z`;
  const tyre = (x) => `<g class="st-tyre" data-x="${x}"><rect x="${x - 7}" y="17" width="14" height="30" rx="2"/><line x1="${x - 7}" y1="24" x2="${x + 7}" y2="24"/><line x1="${x - 7}" y1="32" x2="${x + 7}" y2="32"/><line x1="${x - 7}" y1="40" x2="${x + 7}" y2="40"/></g>`;
  root.innerHTML = `<div class="st-pn">
    <div class="st-tone"></div>
    <div class="st-tag"><b>操舵</b>STEER</div>
    <svg class="st-wheel-svg" viewBox="0 0 160 160">
      <defs>
        <pattern id="st-perf" width="4" height="4" patternUnits="userSpaceOnUse"><circle cx="2" cy="2" r=".8" fill="#f7f4ec"/></pattern>
      </defs>
      <circle class="st-lock" cx="${C}" cy="${C}" r="74"/>
      <path class="st-blur b1" d=""/><path class="st-blur b2" d=""/><path class="st-blur b3" d=""/>
      <g class="st-wheel">
        <path class="st-spoke" d="M ${C - 58} ${C + 2} L ${C - 22} ${C - 4} L ${C - 20} ${C + 20} L ${C - 56} ${C + 22} Z"/>
        <path class="st-spoke" d="M ${C + 58} ${C + 2} L ${C + 22} ${C - 4} L ${C + 20} ${C + 20} L ${C + 56} ${C + 22} Z"/>
        <path class="st-spoke" d="M ${C - 12} ${C + 22} L ${C + 12} ${C + 22} L ${C + 16} ${C + 54} L ${C - 16} ${C + 54} Z"/>
        <circle class="st-hole" cx="${C - 44}" cy="${C + 10}" r="3.2"/><circle class="st-hole" cx="${C - 33}" cy="${C + 9}" r="3.2"/>
        <circle class="st-hole" cx="${C + 44}" cy="${C + 10}" r="3.2"/><circle class="st-hole" cx="${C + 33}" cy="${C + 9}" r="3.2"/>
        <circle class="st-hole" cx="${C}" cy="${C + 42}" r="3.2"/>
        <path class="st-rim" d="${rim}"/>
        <path class="st-grip" d="${arcD(232, 308, 62)}"/><path class="st-grip" d="${arcD(52, 128, 62)}"/>
        <path class="st-perf" d="${arcD(234, 306, 62)}"/><path class="st-perf" d="${arcD(54, 126, 62)}"/>
        <path class="st-stitch" d="${arcD(232, 308, 55)}"/><path class="st-stitch" d="${arcD(52, 128, 55)}"/>
        <path class="st-shine" d="${arcD(-40, 40, 66)}"/>
        <rect class="st-mark" x="${C - 4.5}" y="${C - 71}" width="9" height="18"/>
        <rect class="st-hub" x="${C - 24}" y="${C - 18}" width="48" height="42" rx="15"/>
        <path class="st-hub-in" d="M ${C - 16} ${C + 14} Q ${C} ${C + 20} ${C + 16} ${C + 14}"/>
        <text class="st-emb" x="${C}" y="${C + 7}">峠</text>
      </g>
    </svg>
    <div class="st-side">
      <svg class="st-axle" viewBox="0 0 100 64">
        <path class="st-nose" d="M 6 60 L 8 22 Q 12 6 50 4 Q 88 6 92 22 L 94 60"/>
        <line class="st-ax" x1="20" y1="32" x2="80" y2="32"/>
        ${tyre(20)}${tyre(80)}
      </svg>
      <div class="st-cap">前輪 FRONT TYRES</div>
      <div class="st-deg"><b>0°</b><i></i></div>
      <div class="st-keys"><span class="kl">◀</span><span class="kr">▶</span><small>KEYS</small></div>
    </div>
    <div class="st-counter">逆ハン!!<small>COUNTER</small></div>
  </div>`;
  const wheel = root.querySelector('.st-wheel');
  const blurs = [...root.querySelectorAll('.st-blur')];
  const tyres = [...root.querySelectorAll('.st-tyre')];
  const deg = root.querySelector('.st-deg b'), side = root.querySelector('.st-deg i');
  const pn = root.querySelector('.st-pn');
  const kl = root.querySelector('.kl'), kr = root.querySelector('.kr');
  wheel.style.transformOrigin = `${C}px ${C}px`;
  tyres.forEach((t) => { t.style.transformOrigin = `${t.dataset.x}px 32px`; });
  let lastRot = NaN, lastDeg = '', spin = 0;

  return {
    update(dt, { angle = 0, lock = 0.6, input = 0, counter = false }) {
      const f = Math.max(-1, Math.min(1, angle / lock));       // + = left
      const rot = -f * TURNS * 360;                              // wheel, clockwise degrees
      if (!Number.isNaN(lastRot) && dt > 0) spin += ((rot - lastRot) / dt - spin) * (1 - Math.exp(-dt / 0.08));
      if (rot !== lastRot) {
        wheel.style.transform = `rotate(${rot.toFixed(1)}deg)`;
        const tyreRot = `rotate(${(-angle * 180 / Math.PI).toFixed(1)}deg)`;
        tyres.forEach((t) => { t.style.transform = tyreRot; });
      }
      lastRot = rot;
      // Speed lines trailing the 12 o'clock stripe while the wheel spins, longer the faster.
      const len = Math.min(110, Math.abs(spin) * 0.12);
      blurs.forEach((b, k) => {
        if (len < 12) { b.setAttribute('d', ''); return; }
        const l = len * (1 - k * 0.25), from = rot - Math.sign(spin) * l, r = 70 + k * 5;
        b.setAttribute('d', arcD(Math.min(from, rot), Math.max(from, rot), r));
      });
      const a = Math.round(Math.abs(angle) * 180 / Math.PI);
      const dv = `${a}°`;
      if (dv !== lastDeg) { deg.textContent = dv; lastDeg = dv; side.textContent = a === 0 ? '' : angle > 0 ? '左 L' : '右 R'; }
      kl.classList.toggle('on', input > 0.05);
      kr.classList.toggle('on', input < -0.05);
      pn.classList.toggle('counter', !!counter);
    },
  };
}
