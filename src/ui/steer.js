// Steering, bottom right, loose on the road with a paper edge of its own: a sports steering wheel in ink (flat-bottomed rim,
// stitched grips at quarter to three, drilled spokes, the 12 o'clock stripe) turning with the
// car's actual front-wheel angle through that car's own steering ratio, trembling as the front
// tyres let go, curved speed lines trailing the rim while it spins, and a COUNTER!! stamp while
// a countersteer is on.
//
//   const steer = createSteer(document.getElementById('steer'));
//   steer.update(dt, { angle, ratio, light, counter });   // rad, :1, 0..1 (how light the wheel has gone), bool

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
  root.innerHTML = `<div class="st-pn">
    <svg class="st-wheel-svg" viewBox="0 0 160 160">
      <defs>
        <pattern id="st-perf" width="4" height="4" patternUnits="userSpaceOnUse"><circle cx="2" cy="2" r=".8" class="st-perfdot"/></pattern>
      </defs>
      <path class="st-blur b1" d=""/><path class="st-blur b2" d=""/><path class="st-blur b3" d=""/>
      <g class="st-wheel">
        <g class="st-ho"><path d="M ${C - 58} ${C + 2} L ${C - 22} ${C - 4} L ${C - 20} ${C + 20} L ${C - 56} ${C + 22} Z"/>
        <path d="M ${C + 58} ${C + 2} L ${C + 22} ${C - 4} L ${C + 20} ${C + 20} L ${C + 56} ${C + 22} Z"/>
        <path d="M ${C - 12} ${C + 22} L ${C + 12} ${C + 22} L ${C + 16} ${C + 54} L ${C - 16} ${C + 54} Z"/><path class="r" d="${rim}"/><path class="g" d="${arcD(232, 308, 62)}"/><path class="g" d="${arcD(52, 128, 62)}"/></g>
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
        <text class="st-emb" x="${C}" y="${C + 7}">101</text>
      </g>
    </svg>
    <div class="st-counter">COUNTER!!</div>
  </div>`;
  const wheel = root.querySelector('.st-wheel');
  const blurs = [...root.querySelectorAll('.st-blur')];
  const pn = root.querySelector('.st-pn');
  wheel.style.transformOrigin = `${C}px ${C}px`;
  let lastRot = NaN, spin = 0, clock = 0, shook = false;

  return {
    update(dt, { angle = 0, ratio = 13, light = 0, counter = false }) {
      clock += dt;
      const shake = Math.max(0, light - 0.62) * 7;              // the fronts past their peak: a tremble, growing
      const rot = (-angle * ratio * 180) / Math.PI;              // wheel, clockwise degrees
      if (!Number.isNaN(lastRot) && dt > 0) spin += ((rot - lastRot) / dt - spin) * (1 - Math.exp(-dt / 0.08));
      if (rot !== lastRot) wheel.style.transform = `rotate(${rot.toFixed(1)}deg)`;
      if (shake > 0.05 || shook) { wheel.style.transform = `rotate(${(rot + shake * Math.sin(clock * 88)).toFixed(1)}deg)`; shook = shake > 0.05; }
      lastRot = rot;
      // Speed lines trailing the 12 o'clock stripe while the wheel spins, longer the faster.
      const len = Math.min(110, Math.abs(spin) * 0.12);
      blurs.forEach((b, k) => {
        if (len < 12) { b.setAttribute('d', ''); return; }
        const l = len * (1 - k * 0.25), from = rot - Math.sign(spin) * l, r = 70 + k * 5;
        b.setAttribute('d', arcD(Math.min(from, rot), Math.max(from, rot), r));
      });
      pn.classList.toggle('counter', !!counter);
    },
  };
}
