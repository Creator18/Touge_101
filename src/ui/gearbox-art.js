// The gearbox panel's drawings (gearbox.js moves them): flat ink on paper, no 3D. The volume is
// all in the drawing: light from the upper left, a heavy outline, solid black on the side away
// from the light, tapered hatching where the form turns, a gleam left as bare paper, edges with
// thickness, shadows that fall on what is below. design/ui/152-gearbox-panel.md

const f1 = (v) => (Math.round(v * 10) / 10).toString();
// One stroke of a nib: thin at both ends, w at its fattest, bowed sideways by `bow`.
const nib = (x0, y0, x1, y1, w = 2, bow = 0) => {
  const dx = x1 - x0, dy = y1 - y0, l = Math.hypot(dx, dy) || 1, nx = -dy / l, ny = dx / l, mx = (x0 + x1) / 2 + nx * bow, my = (y0 + y1) / 2 + ny * bow;
  return `M${f1(x0)} ${f1(y0)} Q${f1(mx + nx * w)} ${f1(my + ny * w)} ${f1(x1)} ${f1(y1)} Q${f1(mx - nx * w)} ${f1(my - ny * w)} ${f1(x0)} ${f1(y0)} Z`;
};
const strokes = (list, cls = 'gi') => `<path class="${cls}" d="${list.map((s) => nib(...s)).join('')}"/>`;
// Hatching along an arc round (cx, cy): short strokes pointing inwards, longest in the middle.
const arcHatch = (cx, cy, r, a0, a1, n, len, w = 1.3, cls = 'gi', sq = 1) => strokes(Array.from({ length: n }, (_, i) => {
  const t = i / (n - 1), a = ((a0 + (a1 - a0) * t) * Math.PI) / 180, L = len * (0.45 + 0.55 * Math.sin(Math.PI * t)), c = Math.cos(a), s = Math.sin(a) * sq;
  return [cx + c * r, cy + s * r, cx + c * (r - L), cy + s * (r - L), w];
}), cls);

// ---- the plate, seen from the seat: the page's up is away from you, leaning right ----
export const PITCH = 45, THROW = 39, LEAN = -0.26, FLAT = 0.66;
export const onPlate = (x, y) => [x + LEAN * y, FLAT * y]; // (y: + towards you)
const TILT = `matrix(1 0 ${LEAN} ${FLAT} 0 0)`;
const rr = (x, y, w, h, r) => `M${x + r} ${y}h${w - 2 * r}a${r} ${r} 0 0 1 ${r} ${r}v${h - 2 * r}a${r} ${r} 0 0 1 ${-r} ${r}h${-(w - 2 * r)}a${r} ${r} 0 0 1 ${-r} ${-r}v${-(h - 2 * r)}a${r} ${r} 0 0 1 ${r} ${-r}Z`;
const HALF = 8.5;
function slotPath(planes) { // planes: [x, has a far slot, has a near slot], left to right
  const a = HALF, n = planes.length, e = THROW + 3;
  let d = `M${planes[0][0] - a} ${a}V${-a}`;
  for (const [x, far] of planes) if (far) d += `H${x - a}V${-e}a${a} ${a} 0 0 1 ${2 * a} 0V${-a}`;
  d += `H${planes[n - 1][0] + a}V${a}`;
  for (const [x, , near] of [...planes].reverse()) if (near) d += `H${x + a}V${e}a${a} ${a} 0 0 1 ${-2 * a} 0V${a}`;
  return `${d}Z`;
}
const bolt = (x, y) => { const [X, Y] = onPlate(x, y); return `<g transform="translate(${f1(X)} ${f1(Y)})"><ellipse class="gi" cx=".8" cy="1.8" rx="6" ry="4.4"/><ellipse class="gp gl" rx="5.6" ry="4"/><path class="gi" d="M-2.4 -.3L-.6 -2 2 -1.6 2.6 .4 .6 2 -2 1.5Z"/></g>`; };

const PLATES = { round: { r: 58, ring: 9 }, soft: { r: 26, ring: 8 }, square: { r: 9, bolts: 1 }, race: { r: 16, bolts: 1 } };
let uid = 0;
// planes for the slots, numbers: [{ gear, name, x, far }]; hidden: reverse's own plate, if it must stay out of sight
export function gate(box, planes, numbers) {
  const P = PLATES[box.plate], id = `gb${++uid}`, x0 = planes[0][0] - 31, w = planes[planes.length - 1][0] + 32 - x0, h = 2 * THROW + 58, y0 = -h / 2, r = Math.min(P.r, w / 2 - 1, h / 2 - 1), t = 6;
  const plate = rr(x0, y0, w, h, r), slot = slotPath(planes), R = P.ring ?? 5;
  const collar = rr(x0 - R, y0 - R * 1.2, w + R * 2, h + R * 2.4, r + R);
  const c = (x, y) => onPlate(x0 + x, y0 + y);
  // A gleam across the metal, broken by the slots (they are drawn after it).
  const sweep = [0.6, 0.68, 0.8].map((k, i) => { const [ax, ay] = c(w * k + 14, 7 + i * 3), [bx, by] = c(w * k - 26, h - 9 - i * 3); return [ax, ay, bx, by, i === 1 ? 2.6 : 1.1]; });
  const low = Array.from({ length: 9 }, (_, i) => { const [ax, ay] = c(w - 6 - i * 7, h - 5 - (i < 3 ? (3 - i) * (r > 30 ? 9 : 2.4) : 0)); return [ax, ay, ax + 5 + (9 - i) * 0.7, ay - 6 - (9 - i) * 1.1, 1.3]; });
  const bolts = P.bolts ? [[10, 11], [w - 10, 11], [10, h - 11], [w - 10, h - 11]].map(([x, y]) => bolt(x0 + x, y0 + y)).join('') : '';
  return `<defs><clipPath id="${id}"><path transform="${TILT}" d="${slot}"/></clipPath><clipPath id="${id}p"><path transform="${TILT}" d="${plate}"/></clipPath></defs>
    <g transform="translate(0 ${t + 3})"><path class="gi gk" transform="${TILT}" d="${collar}"/></g>
    <path class="${P.ring ? 'gi' : 'gp gk'}" transform="${TILT}" d="${collar}"/>
    ${P.ring ? `<path class="gw" transform="translate(-1 -.5) ${TILT}" d="${rr(x0 - R * 0.55, y0 - R * 0.7, w + R * 1.1, h + R * 1.4, r + R * 0.6)}" pathLength="100" stroke-dasharray="26 9 3 62" stroke-dashoffset="22"/>` : ''}
    <g transform="translate(0 ${t - 2})"><path class="gi" transform="${TILT}" d="${plate}"/></g>
    <path class="gp gk" transform="${TILT}" d="${plate}"/>
    <g clip-path="url(#${id}p)">${strokes(sweep.map((s) => [...s.slice(0, 4), s[4] * 0.42]))}${strokes(low)}</g>${bolts}
    <path class="gp gk" transform="${TILT}" d="${slot}"/>
    <g clip-path="url(#${id})"><rect class="gp" x="-160" y="-60" width="320" height="120"/>${strokes(Array.from({ length: 84 }, (_, i) => [-150 + i * 3.6, -60, -150 + i * 3.6, 60, 0.75]))}<path class="gi" transform="translate(1.5 7.5) ${TILT}" d="${slot}"/></g>
    <path class="gl gn" transform="${TILT}" d="${slot}"/>
    ${numbers.map(({ gear, name, x, far }) => { const [X, Y] = onPlate(x, far ? -THROW - 21 : THROW + 21); return `<g class="gb-num" data-g="${gear}" transform="translate(${f1(X + (far ? 12 : -8))} ${f1(Y + (far ? 1 : -1))})"><ellipse rx="11.5" ry="9.5"/><text y="6.2">${name}</text></g>`; }).join('')}`;
}

// ---- knobs: 0,0 is the middle of the head, the stalk goes down from it ----
const seen = (xs, x) => { const u = [...new Set(xs)].sort((a, b) => a - b); return (u.indexOf(x) - (u.length - 1) / 2) * (17 / Math.max(2, u.length - 1)); };
const cut = (nums, y, cls, ry = 0.62) => { const xs = nums.map((n) => n.x), X = (x) => f1(seen(xs, x)); return `<path class="${cls}" transform="translate(0 ${y}) matrix(1 0 -.12 ${ry} 0 0)" d="M${X(Math.min(...xs))} 0H${X(Math.max(...xs))}${nums.map((n) => `M${X(n.x)} 0V${n.far ? -6.5 : 6.5}`).join('')}"/>`; };
const disc = (y, rx, ry, dark) => `<ellipse class="gi" cx=".6" cy="${y + 1.6}" rx="${rx + 1}" ry="${ry + 0.8}"/><ellipse class="${dark ? 'gi gwl' : 'gp gl'}" cy="${y}" rx="${rx}" ry="${ry}"/>`;
const HALO = (d) => `<path class="gh" d="${d}"/>`;
const ring = (y, w, h = 5) => `<path class="gp gl" d="M${-w} ${y}q${w} ${w * 0.45} ${2 * w} 0v${h}q${-w} ${w * 0.45} ${-2 * w} 0Z"/><path class="gi" d="M${w * 0.25} ${y + w * 0.2}q${w * 0.4} -1 ${w * 0.75} ${-w * 0.2}v${h}q${-w * 0.35} ${w * 0.2} ${-w * 0.75} ${w * 0.22}Z"/>`;
// leather: black, with the light caught in strokes down its left shoulder, a stitched seam
const skin = (d, lights) => `${HALO(d)}<path class="gi" d="${d}"/>${strokes(lights, 'gp')}`;
const ORB = (r) => `M${-r} 0A${r} ${r} 0 1 1 ${r} 0A${r} ${r} 0 1 1 ${-r} 0Z`;
// polished or satin metal: bare paper, a black crescent low on the right, hatching off its edge
const metalBall = (r, chrome) => `${HALO(ORB(r))}<path class="gp gk" d="${ORB(r)}"/>
  <path class="gi" d="M${f1(r * 0.93)} ${f1(-r * 0.3)}A${r} ${r} 0 0 1 ${f1(-r * 0.5)} ${f1(r * 0.86)}A${f1(r * 1.25)} ${f1(r * 1.25)} 0 0 0 ${f1(r * 0.93)} ${f1(-r * 0.3)}Z"/>
  ${chrome ? `<path class="gi" d="M${f1(-r * 0.86)} ${f1(r * 0.12)}Q${f1(-r * 0.2)} ${f1(-r * 0.22)} ${f1(r * 0.66)} ${f1(-r * 0.08)}Q${f1(-r * 0.1)} ${f1(r * 0.2)} ${f1(-r * 0.74)} ${f1(r * 0.42)}Z"/>` : arcHatch(0, 0, r * 0.72, -15, 115, 9, r * 0.36, 1.1)}
  ${strokes([[-r * 0.3, r * 0.84, r * 0.72, r * 0.42, 1.1, 3]], 'gp')}`;
// How far under the middle of its head each knob ends: the shaft is screwed in there.
const NECK = { ball: 18, wood: 18, polished: 17, titan: 19.5, leather: 20, collar: 20, pear: 20, tall: 25, drop: 19, barrel: 23 };
const KNOBS = {
  ball: () => `${HALO(ORB(19))}<path class="gi" d="${ORB(19)}"/><path class="gp" d="M-13.5 -5.5C-12 -12 -6 -15.5 .5 -15C-4 -12.5 -7.5 -9.5 -9 -4.5C-10 -2 -14 -2.5 -13.5 -5.5Z"/>${strokes([[-3, 15.5, 14, 7.5, 1.3, 4], [4.5, -14, 9.5, -11, 1.1, -1]], 'gp')}`,
  wood: () => `${metalBall(19)}<path class="gl" d="M-17 -5Q-6 -13 11 -9M-17.500 1Q-4 -7 15 -3M-16 7Q-5 0 9 3M-6 -12Q0 -15 7 -13"/>`,
  polished: () => `${metalBall(18, true)}`,
  titan: (n) => `${metalBall(20.5)}${cut(n, -7.5, 'gl gl2', 0.8)}`,
  leather: (n) => `${skin('M-7.500 21C-8.500 17 -11 15 -14 12C-20 4 -20 -8 -13 -14Q0 -21 13 -14C20 -8 20 4 14 12C11 15 8.500 17 7.500 21Q0 24 -7.500 21Z', [[-16, -5, -13, 8, 2], [-12, -1, -7, 17, 1.4], [14, 6, 8, 17, 0.9]])}<path class="gw gs" d="M2 0Q3.500 12 2.500 22"/>${disc(-10, 12.5, 6.6)}${cut(n, -10, 'gl gt', 0.5)}`,
  collar: (n) => `${KNOBS.leather(n)}${ring(15, 10, 4)}`,
  pear: (n) => `${skin('M-8 21C-10 17 -13 16 -17 11C-23 1 -21 -11 -13 -16Q0 -22 13 -16C21 -11 23 1 17 11C13 16 10 17 8 21Q0 24 -8 21Z', [[-19, -4, -15, 9, 2.2], [-14.5, 0, -8.5, 17, 1.4], [17, 5, 10, 17, 1]])}<path class="gw gs" d="M-1 0Q1 12 0 22"/>${disc(-11, 14.5, 7.6)}<ellipse class="gi" cy="-11" rx="12" ry="5.900"/>${cut(n, -11, 'gw gt', 0.5)}`,
  tall: (n) => `${skin('M-7 26C-7 21 -8 18 -11 13C-17 4 -17 -8 -11 -13Q0 -19 11 -13C17 -8 17 4 11 13C8 18 7 21 7 26Q0 29 -7 26Z', [[-13.5, -4, -10.5, 9, 1.9], [-8.5, 12, -5, 24, 1.5], [11.5, 7, 7, 20, 0.9]])}<path class="gw gs" d="M2 0Q3 14 2.500 27"/>${disc(-9.5, 10.5, 5.6)}${cut(n, -9.5, 'gl gt', 0.45)}`,
  drop: (n) => { const d = 'M-7 20C-8 17 -11 14 -14 9C-20 0 -17 -11 -10 -15Q0 -19 10 -15C17 -11 20 0 14 9C11 14 8 17 7 20Q0 23 -7 20Z'; return `${HALO(d)}<path class="gp gk" d="${d}"/><path class="gi" d="M15.500 -8C18 0 14 8 11 12C8 16 7 18 7 20Q4 22 1 21.500C3 15 11 11 12.500 -3Z"/>${strokes([[8, 6, 0, 17, 1.2], [6, 3, -3, 14, 1], [-13, 0, -7, 14, 1.2, -2]])}${disc(-10.5, 10.5, 5.2, true)}${cut(n, -10.5, 'gw gt', 0.45)}`; },
  barrel: (n) => { const d = 'M-12 22Q0 28 12 22V12L14.500 9V-8Q14 -13 10 -15Q0 -19 -10 -15Q-14 -13 -14.500 -8V9L-12 12Z'; return `${HALO(d)}<path class="gp gk" d="${d}"/><path class="gi" d="M7 25Q10 24 12 22V12L14.500 9V-8L10 -12L8 2Z"/><path class="gl" d="M-14.500 6Q0 12.500 14.500 6M-14.500 9.500Q0 16 14.500 9.500M-12 13Q0 19 12 13"/>${strokes([[4.5, -5, 4, 8, 1.1], [1, -4, 0.5, 8, 0.8], [-11, -8, -11, 5, 1.2]])}${disc(-11, 11.5, 5.2, true)}${cut(n, -11, 'gw gt', 0.45)}`; },
};
// The shaft: a lever milled from one flat bar, as race shifters are (design/ui/152-gearbox-panel.md). It tapers from
// its foot (0,0) to its top (0,-T); half as wide as `a` at the foot and `b` at the top. Bare metal in front with its
// edges cut at a slant, the bar's thickness black down the right, pockets milled right through, a bolt at the foot,
// a threaded collar and a lock nut under the knob.
function shaft(T, a = 6.6, b = 4.9, knob = '') {
  const n = T - 9.5, w = (y) => a + ((b - a) * Math.max(0, y)) / n, P = (k, y) => `${f1(k * w(y))} ${f1(-y)}`, D = 3, s0 = n > 26 ? 8 : 5, s1 = n - 4, gap = 4.5, m = s1 - s0 > 38 ? 3 : s1 - s0 > 17 ? 2 : 1, each = (s1 - s0 - gap * (m - 1)) / m;
  const front = `M${P(-1, -5)}L${P(-1, n)}H${f1(w(n))}L${P(1, -5)}Q0 9 ${P(-1, -5)}Z`, back = `M${P(1, -5)}L${P(1, n)}l${D} 1.500L${f1(a + D)} 3.500Z`;
  // A pocket with round ends, leaning in with the taper; through it the dark, and the far edge's thickness catching light.
  const pocket = (y0, y1, k, dx = 0) => { const q0 = w(y0) * k, q1 = w(y1) * k; return `M${f1(dx - q0)} ${f1(-y0 - q0 * 0.7)}A${f1(q0)} ${f1(q0)} 0 0 0 ${f1(dx + q0)} ${f1(-y0 - q0 * 0.7)}L${f1(dx + q1)} ${f1(-y1 + q1 * 0.7)}A${f1(q1)} ${f1(q1)} 0 0 0 ${f1(dx - q1)} ${f1(-y1 + q1 * 0.7)}Z`; };
  const holes = Array.from({ length: m }, (_, i) => { const y0 = s0 + i * (each + gap), y1 = y0 + each; return `<path class="gi" d="${pocket(y0, y1, 0.5)}"/>${strokes([[w(y0) * 0.34, -y0 - 2.4, w(y1) * 0.34, -y1 + 2.4, 0.9]], 'gp')}`; }).join('');
  return `<path class="gh" style="stroke-width:4" d="M${f1(-a)} 5L${f1(-w(n))} ${f1(-T)}H${f1(w(n) + D)}L${f1(a + D)} 5Z"/>${knob}<path class="gi gk" d="${back}"/><path class="gp gk" d="${front}"/>
    <path class="gl" d="M${f1(w(0) * 0.76)} 4L${f1(w(n) * 0.76)} ${f1(-n)}"/>${strokes([[-w(2) * 0.77, -2, -w(n) * 0.77, -n + 2, 1.1]])}${holes}
    <circle class="gi" cx=".5" cy="-.6" r="3.200"/><circle class="gp" cy="-1.100" r="2.300"/><path class="gl" d="M-1.200 0L1.200 -2.200"/>
    <path class="gp gk" d="M${f1(-b - 2)} ${f1(-n)}H${f1(b + 2)}V${f1(-n - 4.5)}H${f1(-b - 2)}Z"/><path class="gi" d="M${f1(b * 0.3)} ${f1(-n)}H${f1(b + 2)}V${f1(-n - 4.5)}H${f1(b * 0.3)}Z"/>
    <path class="gp gk" d="M${f1(-b + 0.6)} ${f1(-n - 4.5)}H${f1(b - 0.6)}V${f1(-T - 0.5)}H${f1(-b + 0.6)}Z"/><path class="gl" d="M${f1(-b + 0.6)} ${f1(-n - 6.4)}L${f1(b - 0.6)} ${f1(-n - 7.2)}M${f1(-b + 0.6)} ${f1(-n - 8.6)}L${f1(b - 0.6)} ${f1(-n - 9.4)}"/>`;
}
// A lever standing in its slot: 0,0 is where it goes through the plate.
export function lever(box, numbers) {
  const L = box.long, thin = box.thin ? 0.92 : 1;
  return `<g data-shade>${strokes([[3, 4, 34, 15, 1.1], [7, 2.500, 36, 12.500, 0.9], ...[0, 1, 2, 3, 4, 5].map((i) => [33 + i * 4.4, 21 - Math.abs(i - 2.5) * 1.6, 38 + i * 4.4, 10 + Math.abs(i - 2.5) * 1.2, 1.2])])}</g>
    <ellipse class="gi" cx="1.500" cy="3" rx="11.500" ry="6.800"/>
    <g data-stalk>${shaft(L - NECK[box.knob], 6.6 * thin, 4.9 * thin, `<g transform="translate(0 ${-L})">${KNOBS[box.knob](numbers)}</g>`)}</g>`;
}

// ---- the counter: the gears on a drum, turning behind a window ----
export const STEP = 33;
function drum(x, y, gears, w = 38, h = 50) {
  const id = `gb${++uid}`, n = ['R', 'N', ...Array.from({ length: gears }, (_, i) => i + 1)], l = x - w / 2, t = y - h / 2;
  return `<clipPath id="${id}"><path d="${rr(l, t, w, h, 4)}"/></clipPath>
    <path class="gi" d="${rr(l - 6, t - 5, w + 14, h + 13, 8)}"/><path class="gp gk" d="${rr(l - 6, t - 6, w + 12, h + 12, 8)}"/><path class="gp gk" d="${rr(l, t, w, h, 4)}"/>
    <g clip-path="url(#${id})"><g transform="translate(${x} ${y})"><g data-strip>${n.map((s, i) => `<text class="gb-roll" y="${i * STEP + 11.5}">${s}</text><path class="gl" d="M${-w / 2} ${(i + 0.5) * STEP}h5M${w / 2} ${(i + 0.5) * STEP}h-5"/>`).join('')}</g></g>
      ${strokes(Array.from({ length: 11 }, (_, i) => [l + 1 + i * 3.8, t - 1, l + 1 + i * 3.8, t + 9 + (i % 2) * 2, 1.5]))}${strokes(Array.from({ length: 11 }, (_, i) => [l + 1 + i * 3.8, t + h + 1, l + 1 + i * 3.8, t + h - 11 - (i % 2) * 2, 1.8]))}
      <path class="gi" d="M${l} ${t}h${w}v3.500q${-w / 2} 4 ${-w} 0ZM${l} ${t + h}h${w}v-4q${-w / 2} -4 ${-w} 0Z"/></g>`;
}

// ---- the stick ----
export function stick(box, gears) {
  const bellows = (x, y, s) => [0, 1, 2, 3].map((i) => { const w = (23 - i * 4.2) * s, Y = y - i * 7.5 * s; return `<path class="gi gwl" d="M${x - w} ${Y}Q${x - w - 3 * s} ${Y - 5 * s} ${x - w + 4 * s} ${Y - 7.5 * s}H${x + w - 4 * s}Q${x + w + 3 * s} ${Y - 5 * s} ${x + w} ${Y}Q${x} ${Y + 9 * s} ${x - w} ${Y}Z"/>${strokes([[x - w + 2 * s, Y - 2 * s, x - w * 0.2, Y + 2.4 * s, 1.3 * s, 1]], 'gp')}`; }).join('');
  const base = (x, w) => `<g transform="translate(${x} 128)"><path class="gi gk" transform="translate(0 7) ${TILT}" d="${rr(-w / 2, -44, w, 88, 8)}"/><path class="gp gk" transform="${TILT}" d="${rr(-w / 2, -44, w, 88, 8)}"/>${strokes([[w / 2 - 14, 24, w / 2 - 4, 8, 1.4], [w / 2 - 20, 25, w / 2 - 7, 5, 1.2], [w / 2 - 26, 25, w / 2 - 12, 6, 1]])}${bolt(-w / 2 + 9, -34)}${bolt(w / 2 - 9, -34)}${bolt(-w / 2 + 9, 34)}${bolt(w / 2 - 9, 34)}</g>`;
  const x = box.hand ? 84 : 96;
  return `${base(x, 96)}${box.hand ? base(156, 40) : ''}
    <path class="gi" transform="translate(${x - 78} 0)" d="M46 117h12v3.500h-12ZM35 136h12v3.500h-12ZM39.250 131.750h3.500v12h-3.500Z"/>
    <g transform="translate(${x} 130)"><g data-stick><g transform="translate(0 -14)">${shaft(56, 7, 5.2, `<g transform="translate(0 -74)">${KNOBS.ball()}</g>`)}</g></g></g>
    ${bellows(x, 136, 1)}
    ${box.hand ? `<g transform="translate(156 132)"><g data-hand><path class="gst" d="M0 0V-70" stroke-width="10"/><path class="gsi" d="M0 0V-70" stroke-width="6.500"/><path class="gsp" d="M-1.300 0V-70" stroke-width="2.500"/><path class="gh" d="${rr(-7.5, -112, 15, 46, 7)}"/><path class="gi" d="${rr(-7.5, -112, 15, 46, 7)}"/>${strokes([[-4.5, -108, -4.5, -70, 1.8], ...[0, 1, 2, 3, 4].map((i) => [-6, -102 + i * 7.5, 6, -101 + i * 7.5, 0.9, -2])], 'gp')}</g></g>${bellows(156, 136, 0.55)}` : ''}
    ${drum(box.hand ? 219 : 208, 96, gears)}`;
}

// ---- the wheel, and the paddles behind it (0,0 is its middle) ----
const BLADES = {
  small: 'M30 -14L49 -38Q59 -47 66 -36L73 -10Q75 14 63 24L30 16Z',
  road: 'M30 -14L47 -50Q57 -62 66 -48L74 -12Q77 18 63 30L30 16Z',
  long: 'M32 -10L43 -46Q50 -66 62 -58Q70 -50 73 -12Q75 26 60 48Q50 56 45 44L32 14Z',
  horn: 'M30 -6L48 -14Q51 -54 68 -68Q82 -38 76 -8Q71 18 58 26L30 14Z',
  race: 'M36 -17L70 -23Q79 -21 79 -12V10Q79 20 70 20L36 16Z',
};
const SIGN = { small: [59, -22], road: [59, -31], long: [57, -36], horn: [66, -38], race: [66, -2] };
function blade(kind, side) {
  const d = BLADES[kind], [sx, sy] = SIGN[kind], metal = kind !== 'long';
  const hatch = [[72, 6, 60, 20, 1.6], [70, 0, 55, 17, 1.4], [67, -4, 51, 13, 1.2], [63, -7, 48, 8, 1]];
  return `<g data-pad="${side}"><g transform="scale(${side} 1)"><path class="gi gk" transform="translate(${side > 0 ? 4 : -1} 4.500)" d="${d}"/><path class="gb-blade gk" d="${d}"/><g class="gb-tone">${strokes(hatch)}${metal ? strokes([[sx - 14, sy + 14, sx - 3, sy - 10, 1.1], [sx - 10, sy + 16, sx - 7, sy + 8, 0.9]]) : ''}</g></g>
    <path class="gb-sign" d="M${side * sx - 6} ${sy}h12${side > 0 ? `M${sx} ${sy - 6}v12` : ''}"/></g>`;
}
const arc = (r, a0, a1) => { const p = (a) => { const t = (a * Math.PI) / 180; return `${f1(Math.sin(t) * r)} ${f1(-Math.cos(t) * r)}`; }; return `M${p(a0)}A${r} ${r} 0 ${Math.abs(a1 - a0) > 180 ? 1 : 0} ${a1 > a0 ? 1 : 0} ${p(a1)}`; };
const mirror = (s) => `${s}<g transform="scale(-1 1)">${s}</g>`;
export function wheel(box, gears) {
  const C = 'translate(136 98)', pads = blade(box.blade, -1) + blade(box.blade, 1);
  if (box.wheel === 'race') { // a GT3 car's: a carbon plate between two grips, buttons, shift lights, a screen
    const body = 'M-62 -58Q0 -70 62 -58L66 -46L50 -26Q42 0 50 24L62 44Q56 56 40 57H-40Q-56 56 -62 44L-50 24Q-42 0 -50 -26L-66 -46Z';
    const grip = 'M60 -52C84 -56 96 -44 98 -22C100 4 96 30 84 46C78 54 66 54 58 47';
    const knob = (x, y, r = 7) => `<ellipse class="gi" cx="${x + 1.5}" cy="${y + 3}" rx="${r + 1}" ry="${r}"/><circle class="gp gl" cx="${x}" cy="${y}" r="${r}"/><path class="gi" d="M${x + r * 0.8} ${y - r * 0.3}A${r} ${r} 0 0 1 ${x - r * 0.4} ${y + r * 0.88}Q${x + r * 0.6} ${y + r * 0.6} ${x + r * 0.8} ${y - r * 0.3}Z"/>`;
    const side = `<path class="gr-o" d="${grip}" stroke-width="27"/><path class="gr-i" d="${grip}" stroke-width="22"/><path class="gp" d="${nib(86, -44, 96, -4, 2.6, -3)}${nib(95, 4, 88, 32, 1.7, -2)}"/><path class="gw gs" d="M70 -46C82 -46 86 -36 87 -20C89 4 86 24 76 38"/>`;
    return `<g transform="${C}">${pads}${mirror(side)}<path class="gi gk" transform="translate(2 6)" d="${body}"/><path class="gp gk" d="${body}"/>
      ${strokes([[58, 42, 40, 55, 1.6], [54, 34, 32, 55, 1.4], [49, 27, 26, 53, 1.1], [-60, -46, -44, -56, 1.2], [-54, -42, -36, -57, 1]])}
      ${[-3, -2, -1, 0, 1, 2, 3].map((i) => `<circle class="${Math.abs(i) < 2 ? 'gi' : 'gp gl'}" cx="${i * 9}" cy="-51" r="3.200"/>`).join('')}
      ${knob(-43, -39)}${knob(43, -39)}${knob(-35, -19, 6)}${knob(35, -19, 6)}${knob(-35, 18, 6)}${knob(35, 18, 6)}${knob(-41, 40)}${knob(41, 40)}${drum(0, 0, gears, 38, 52)}<path class="gl" d="M-22 42h44"/></g>`;
  }
  const flat = box.wheel === 'flat', R = 88, w = 21;
  const rim = flat ? 'M-52 71A88 88 0 1 1 52 71Q46 76 38 76H-38Q-46 76 -52 71Z' : `M0 ${-R}A${R} ${R} 0 1 1 -.1 ${-R}Z`;
  const arms = { // the right-hand spoke, and what goes down
    three: ['M24 -8L58 -4L80 -10V14L58 12L24 24Z', 'M-15 26H15L11 52L17 80H-17L-11 52Z'],
    wide: ['M24 -14L54 -13L80 -18V18L62 22L24 30Z', 'M-18 26H18L14 50L24 80H-24L-14 50Z'],
    thin: ['M26 -4L79 -10L80 8L52 12L26 20Z', ''],
  }[box.spokes];
  const arm = `<path class="gi gk" transform="translate(1.500 5)" d="${arms[0]}"/><path class="gp gk" d="${arms[0]}"/>${strokes([[76, 10, 60, 11, 1.3], [74, 6, 54, 9, 1.1], [36, -4, 70, -2, 0.8]])}`;
  const leg = '<path class="gi gk" transform="translate(1.500 4)" d="M12 28L26 24L46 66L30 76Z"/><path class="gp gk" d="M12 28L26 24L46 66L30 76Z"/>' + strokes([[24, 30, 40, 64, 1.2], [20, 32, 34, 66, 1]]);
  const hub = box.hub === 'round' ? 'M-38 0A38 38 0 1 1 38 0A38 38 0 1 1 -38 0Z' : 'M-33 -32Q0 -40 33 -32Q40 -6 33 14Q26 36 12 41H-12Q-26 36 -33 14Q-40 -6 -33 -32Z';
  return `<g transform="${C}"><path fill="url(#${box.dots})" d="${rim}"/>${pads}${mirror(arm)}${arms[1] ? `<path class="gi gk" transform="translate(2 3)" d="${arms[1]}"/><path class="gp gk" d="${arms[1]}"/>${strokes([[10, 46, 14, 78, 1.4], [6, 48, 9, 78, 1.1], [2, 52, 4, 78, 0.8]])}` : mirror(leg)}
    <path class="gr-o" d="${rim}" stroke-width="${w + 5}"/><path class="gr-i" d="${rim}" stroke-width="${w}"/>
    <path class="gr-o" d="${arc(R, 58, 118)}" stroke-width="${w + 9}"/><path class="gr-o" d="${arc(R, -58, -118)}" stroke-width="${w + 9}"/><path class="gr-i" d="${arc(R, 58, 118)}" stroke-width="${w + 5}"/><path class="gr-i" d="${arc(R, -58, -118)}" stroke-width="${w + 5}"/>
    <path class="gp" d="${taper(92, -84, -18, 3.4)}${taper(92, -12, 34, 2.2)}${taper(81, 128, 160, 1.8)}${taper(94, 62, 100, 2.2)}"/><path class="gw gs" d="${arc(80, 60, 116)}${arc(80, -60, -116)}"/>
    ${box.mark ? '<path class="gp gl" d="M-5 -99h10v22h-10Z"/>' : ''}
    <path class="gi" transform="translate(2 5)" d="${hub}"/><path class="gh" d="${hub}"/><path class="gi" d="${hub}"/>${arcHatch(0, 0, 36, 165, 262, 12, 8, 1.6, 'gp', 0.97)}${strokes([[14, 37, 33, 18, 1.2, 3]], 'gp')}
    ${box.dial ? '<circle class="gi" cx="46" cy="24" r="8"/><circle class="gp gl" cx="45" cy="22.500" r="6.500"/><path class="gi" d="M43.500 16h3v9h-3Z"/>' : ''}
    ${drum(0, 0, gears, 36, 46)}</g>`;
}
// A gleam along the rim: an arc that swells and thins.
function taper(r, a0, a1, w) {
  const p = (rad, a) => { const t = (a * Math.PI) / 180; return `${f1(Math.sin(t) * rad)} ${f1(-Math.cos(t) * rad)}`; }, m = (a0 + a1) / 2, k = 1 / Math.cos(((a1 - a0) * Math.PI) / 360);
  return `M${p(r, a0)}Q${p((r + w * 0.5) * k, m)} ${p(r, a1)}Q${p((r - w * 0.5) * k - w * 0.6, m)} ${p(r, a0)}Z`;
}
