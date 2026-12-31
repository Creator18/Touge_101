import { WIDE } from './lanes.js';

// What stands along a freeway (item 168; design/world/165-wide-roads.md): its lamps, sign gantries, noise walls, the cover over part of it, the streets
// that cross above, and the city either side of its wall. The road itself: wide.js. Everything is hashed from the stretch and its place in it.
//
//   const freeway = createFreeway({ … });
//   freeway.plan(w)                one stretch: { over: [samples], shelter: [a, b] | null, gantries: [{ i, sd, k }], lamps: [samples] }
//   freeway.lamps(i0, i1)          [{ i, x, z, foot, H, reach, arms: [[ix, iz], …] }]
//   freeway.dress(i0, i1, { K, HK, CK, addSign, lens, pour })     a generator: all the rest
// In a frame at sample i: u toward the sea (what `d` is), v up, w onward along the road.

const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x)), mix = (a, b, t) => a + (b - a) * t;
const HALFW = WIDE.freeway.half, WALL = HALFW + 0.12, CREAM = 0xd8d3c4, STEEL = 0x8b9296, GROUND = 8.8;
const PAINT = [0x3f7f86, 0x4a6f9a, 0x7f8f7a, 0xa89f8c]; // (a bridge's steel)
const CELLM = 21; // (m: the city's lots)

export function createFreeway({ S, path, DS, VAL, MTN, pt, nearest, landHeightXZ, hash, ch, halfAt, toon, canvasSign, basic }) {
  const key = ch('freewayKit'), h = (a, b = 0) => hash(key, a, b), plans = new Map();
  const near = (i0, i1, m = 0) => path.wides.filter((w) => w.kind === 'freeway' && w.b + m >= i0 && w.a - m < i1), yawAt = (i) => S(i).h;
  function plan(w) {
    let p = plans.get(w.a); if (p) return p; if (plans.size > 12) plans.clear();
    const a = w.n0, b = w.n1, n = b - a, over = [], gantries = [], lamps = [];
    const shelter = n > 700 && h(w.a, 1) < 0.65 ? ((s) => [s, s + 110 + Math.floor(50 * h(w.a, 3))])(a + Math.floor(n * (0.42 + 0.2 * h(w.a, 2)))) : null, covered = (i, m) => shelter && i > shelter[0] - m && i < shelter[1] + m;
    for (let i = a + 110 + Math.floor(90 * h(w.a, 4)), k = 0; i < b - 90; i += 260 + Math.floor(200 * h(w.a, 10 + k++))) if (!covered(i, 40)) over.push(i);
    const clear = (i, m) => over.every((o) => Math.abs(o - i) > m);
    for (let i = a + 8; i < b - 8; i += 20) if (!covered(i, 3) && clear(i, 6)) lamps.push(i);
    for (let i = a + 38, k = 0; i < b - 30; i += 80, k++) if (!covered(i, 14) && clear(i, 14) && h(i, 5) < 0.86) gantries.push({ i, sd: k % 2 ? 1 : -1, k });
    p = { over, shelter, gantries, lamps, covered, clear }; plans.set(w.a, p); return p;
  }
  // The wall above the parapet at sample i on side sd: 0 none, 1 ribbed, 2 clear.
  const screen = (w, p, i, sd) => { if (i < w.n0 + 4 || i > w.n1 - 4 || p.covered(i, 1)) return 0; const q = h(Math.floor((i - w.a) / 46) * 2 + (sd > 0 ? 1 : 0) + w.a * 3, 20); return sd === MTN ? (q < 0.34 ? 1 : q < 0.5 ? 2 : 0) : q < 0.1 ? 1 : q < 0.26 ? 2 : 0; };

  function* lamps(i0, i1) {
    for (const w of near(i0, i1)) {
      const p = plan(w);
      for (const i of p.lamps) if (i >= i0 && i < i1) { const [x, , z] = pt(i, 0, 0), c = Math.cos(S(i).h), s = Math.sin(S(i).h); yield { i, x, z, foot: 0.9, H: 11.4, reach: 2.4, arms: [[c, -s], [-c, s]] }; }
      for (const [a, b] of [[w.a + 6, w.n0 - 6], [w.n1 + 6, w.b - 6]]) for (let i = a, k = 0; i < b; i += 14, k++) if (i >= i0 && i < i1) { const sd = k % 2 ? VAL : MTN, o = halfAt(i) + 0.4, [x, , z] = pt(i, sd * o, 0), c = -sd * Math.cos(S(i).h), s = sd * Math.sin(S(i).h); yield { i, x, z, foot: 0.8, H: 10.4, reach: 2.6, arms: [[c, s]] }; }
    }
  }

  // ---- signs ----
  const mats = new Map(), mat = (id, w, hh, draw, glow) => { let m = mats.get(id); if (!m) mats.set(id, m = (glow ? basic : toon)({ map: canvasSign(draw, w, hh) })); return m; };
  const TOWNS = [['港町', 'Minatomachi'], ['星野', 'Hoshino'], ['夜空', 'Yozora'], ['桜田', 'Sakurada'], ['磯部港', 'Isobe Port'], ['海浜', 'Kaihin'], ['橋本', 'Hashimoto'], ['月島町', 'Tsukimachi']];
  const GREEN = '#0b6b41';
  const panel = (g, w, hh, c) => { g.fillStyle = '#eef1ea'; g.fillRect(0, 0, w, hh); g.fillStyle = c; g.beginPath(); g.roundRect(6, 6, w - 12, hh - 12, 14); g.fill(); };
  const words = (g, t, x, y, px, max, al = 'left', c = '#f7f8f2') => { g.font = `700 ${px}px sans-serif`; g.textAlign = al; g.textBaseline = 'middle'; g.fillStyle = c; g.fillText(t, x, y, max); };
  const shield = (g, x, y, r, t) => { g.fillStyle = '#f7f8f2'; g.beginPath(); g.moveTo(x - r, y - r); g.lineTo(x + r, y - r); g.lineTo(x + r, y + r * 0.2); g.quadraticCurveTo(x + r * 0.8, y + r, x, y + r * 1.15); g.quadraticCurveTo(x - r * 0.8, y + r, x - r, y + r * 0.2); g.fill(); g.fillStyle = GREEN; g.beginPath(); g.moveTo(x - r + 5, y - r + 5); g.lineTo(x + r - 5, y - r + 5); g.lineTo(x + r - 5, y + r * 0.2); g.quadraticCurveTo(x + r * 0.7, y + r - 6, x, y + r * 1.15 - 6); g.quadraticCurveTo(x - r * 0.7, y + r - 6, x - r + 5, y + r * 0.2); g.fill(); words(g, t, x, y + 4, r * 1.2, r * 1.6, 'center'); };
  const arrow = (g, x, y, l, a) => { g.save(); g.translate(x, y); g.rotate(a); g.fillStyle = '#f7f8f2'; g.fillRect(-8, -l * 0.4, 16, l * 0.95); g.beginPath(); g.moveTo(0, -l * 0.62); g.lineTo(32, -l * 0.18); g.lineTo(12, -l * 0.27); g.lineTo(-12, -l * 0.27); g.lineTo(-32, -l * 0.18); g.fill(); g.restore(); };
  const ahead = (n) => mat(`a${n}`, 512, 288, (g, w, hh) => { panel(g, w, hh, GREEN); const [a, b] = [TOWNS[n % 8], TOWNS[(n + 3) % 8]]; words(g, a[0], 34, 62, 72, 280); words(g, a[1], 36, 120, 36, 280); words(g, b[0], 34, 186, 72, 280); words(g, b[1], 36, 244, 36, 280); shield(g, 400, 82, 46, '12'); arrow(g, 400, 208, 120, 0); });
  const exit = (n) => mat(`e${n}`, 512, 288, (g, w, hh) => { panel(g, w, hh, GREEN); const a = TOWNS[(n + 5) % 8]; g.fillStyle = '#f7f8f2'; g.fillRect(30, 34, 138, 62); words(g, '出口', 99, 67, 48, 130, 'center', GREEN); words(g, `EXIT ${301 + (n % 9)}`, 184, 67, 40, 170); words(g, a[0], 34, 160, 84, 330); words(g, a[1], 36, 236, 42, 330); arrow(g, 424, 168, 190, -0.7); });
  const miles = (n) => mat(`m${n}`, 512, 288, (g, w, hh) => { panel(g, w, hh, GREEN); for (const k of [0, 1, 2]) { const a = TOWNS[(n + k * 3) % 8]; words(g, a[0], 34, 60 + k * 84, 58, 200); words(g, a[1], 220, 64 + k * 84, 26, 140); words(g, `${2 + k * 4 + (n % 3)}`, 440, 60 + k * 84, 62, 90, 'right'); words(g, 'km', 448, 68 + k * 84, 30, 50); } });
  const led = (n) => mat(`l${n}`, 512, 128, (g, w, hh) => { g.fillStyle = '#14161a'; g.fillRect(0, 0, w, hh); const [a, b, c] = [['この先 渋滞なし', '橋本まで 12分', '#ffb02e'], ['速度落とせ', 'カーブ注意', '#ff5a36'], ['横風注意', '走行注意', '#ffb02e']][n % 3]; words(g, a, 256, 38, 46, 480, 'center', c); words(g, b, 256, 92, 46, 480, 'center', n % 3 ? c : '#7be08a'); g.fillStyle = 'rgba(10,11,13,.5)'; for (let x = 0; x < w; x += 6) g.fillRect(x, 0, 2, hh); for (let y = 0; y < hh; y += 6) g.fillRect(0, y, w, 2); }, true);
  const sos = () => mat('sos', 128, 128, (g, w, hh) => { panel(g, w, hh, '#14804c'); words(g, 'SOS', 64, 44, 44, 100, 'center'); words(g, '非常電話', 64, 92, 26, 104, 'center'); });
  const limit80 = () => mat('80', 128, 128, (g) => { g.fillStyle = '#f4f4ee'; g.fillRect(0, 0, 128, 128); g.beginPath(); g.arc(64, 64, 52, 0, 7); g.lineWidth = 15; g.strokeStyle = '#c4252b'; g.stroke(); words(g, '80', 64, 69, 62, 84, 'center', '#23407f'); });

  // A cream frame over one carriageway, its corners round; what it says hangs from the beam, facing those who come.
  function gantry(q, { HK, addSign }) {
    const { i, sd, k } = q, B = HK.B, [x, , z] = pt(i, 0, 0), yaw = yawAt(i), face = sd > 0 ? Math.PI : 0, H = 7.5, o0 = 0, o1 = WALL + 0.95, c = 0.95;
    HK.place(x, 0, z, yaw); HK.anchor([x, z]);
    const U = (o) => sd * o, leg = (o, v0) => [U(o), v0, 0, 0.3], arc = (o, s) => [0.3, 0.7, 1.1, 1.4].map((t) => [U(o + s * c * (1 - Math.cos(t))), H - c + c * Math.sin(t), 0, 0.28]);
    B.tube([leg(o0, 1.0), leg(o0, H - c), ...arc(o0, 1), ...arc(o1, -1).reverse(), leg(o1, H - c), leg(o1, -0.6)], 8, CREAM);
    B.box(Math.min(U(o1 - 0.6), U(o1 + 0.4)), Math.max(U(o1 - 0.6), U(o1 + 0.4)), -0.9, -0.3, -0.45, 0.45, 0xb9b3a3); // (its bracket, off the wall's face)
    B.box(Math.min(U(1.4), U(o1 - 1.4)), Math.max(U(1.4), U(o1 - 1.4)), H + 0.95, H + 1.0, -0.03, 0.03, STEEL, { open: '' }); for (let t = 0; t <= 8; t++) { const u = U(mix(1.4, o1 - 1.4, t / 8)); B.box(u - 0.025, u + 0.025, H + 0.2, H + 1.0, -0.025, 0.025, STEEL, { open: 'b' }); }
    const hang = (m, o, w, hh, v = 6.95, back = 0x7d8584) => { const f = sd > 0 ? -0.42 : 0.42, t = Math.sign(f), u = U(o); B.box(u - w / 2, u + w / 2, v - hh / 2, v + hh / 2, Math.min(f, f - t * 0.1), Math.max(f, f - t * 0.1), back); for (const e of [-1, 1]) B.box(u + e * w * 0.3 - 0.05, u + e * w * 0.3 + 0.05, v - hh * 0.35, v + hh * 0.4, Math.min(0, f - t * 0.1), Math.max(0, f - t * 0.1), STEEL, { open: '' }); const P = B.F(u, v, f + t * 0.012); addSign(m, w - 0.02, hh - 0.02, P[0], P[1], P[2], yaw + face); };
    const type = Math.floor(h(i, 30) * 4), n = Math.floor(h(i, 31) * 24);
    if (type === 0) { hang(ahead(n), 5.0, 4.3, 2.42); hang(exit(n), 10.6, 4.3, 2.42); } else if (type === 1) hang(miles(n), 7.4, 4.6, 2.6); else if (type === 2) { hang(led(n), 7.3, 6.6, 1.65, 7.5, 0x202327); } else { hang(exit(n), 10.4, 4.3, 2.42); hang(ahead(n), 5.0, 4.3, 2.42); }
    if (h(i, 32) < 0.6) hang(limit80(), o1 - 1.9 + 1.1, 0.85, 0.85, 4.2);
  }

  // A street over the road: painted girders, a pale parapet, two piers clear of the walls; each end runs into a building.
  function bridge(i, { HK, CK }) {
    const B = HK.B, [x, , z] = pt(i, 0, 0), yaw = yawAt(i), hex = PAINT[Math.floor(h(i, 40) * 4)], v0 = 6.9, v1 = 8.6, L = 58, W = 5; HK.place(x, 0, z, yaw); HK.anchor([x, z]);
    const dim = (c, k) => ((((c >> 16) & 255) * k) << 16) | ((((c >> 8) & 255) * k) << 8) | ((c & 255) * k);
    for (const e of [-1, 1]) {
      const lo = (a, b) => [Math.min(e * a, e * b), Math.max(e * a, e * b)];
      B.box(-L, L, v0, v1, ...lo(W - 1.1, W - 0.8), hex, { open: '' }); B.box(-L, L, v0 - 0.06, v0 + 0.08, ...lo(W - 1.3, W - 0.6), dim(hex, 0.9), { open: '' });
      for (let u = -L + 1; u < L; u += 2.4) B.box(u - 0.06, u + 0.06, v0 + 0.1, v1, ...lo(W - 0.8, W - 0.62), dim(hex, 0.86), { open: 'bt' });
      B.box(-L, L, v1, v1 + 0.42, ...lo(W - 1.1, W), 0xb9b6ae, { open: '' }); B.box(-L, L, v1 + 0.42, v1 + 1.35, ...lo(W - 0.28, W - 0.04), 0xc9c4b6, { open: '' });
      for (let u = -L + 2; u < L; u += 2) B.box(u - 0.04, u + 0.04, v1 + 1.35, v1 + 2.5, ...lo(W - 0.2, W - 0.12), STEEL, { open: 'b' }); for (const v of [1.85, 2.46]) B.box(-L, L, v1 + v - 0.03, v1 + v + 0.03, ...lo(W - 0.19, W - 0.13), STEEL, { open: '' });
    }
    B.box(-L, L, v1, v1 + 0.34, -W + 1, W - 1, 0x55585a, { open: '' }); for (let u = -L + 2; u < L; u += 4.8) B.box(u - 0.1, u + 0.1, v0 + 0.5, v0 + 1.1, -W + 1.1, W - 1.1, dim(hex, 0.7), { open: '' });
    for (const u of [-HALFW - 3.4, HALFW + 3.4, -40, 40]) { B.box(u - 0.9, u + 0.9, -GROUND - 3, v0 - 1.3, -1.6, 1.6, 0x9f9a8e, { open: 'tb' }); B.box(u - 1.1, u + 1.1, v0 - 1.3, v0 - 0.12, -W + 0.6, W - 0.6, 0xa7a296); }
    const y = [-1, 1].map((e) => { const p = pt(i, e * (L + 7), 0); return [p[0], landHeightXZ(p[0], p[2], e, i), p[2]]; });
    y.forEach((p, q) => { const id = i * 2 + q; CK.place(p[0], p[1], p[2], yaw + (q ? -Math.PI / 2 : Math.PI / 2), [p[0], p[2]]); CK.tower({ w: 24, d: 17, H: 22 + 16 * h(id, 41), foot: 1, r: (n) => h(id * 131 + Math.round(n * 100), 42) }); });
  }

  // The city: a street grid of its own, square to the coast; a lot is built where it stands clear of the road.
  function* town(w, p, i0, i1, { CK, pour }) {
    const z0 = S(i0).z, z1 = S(i1).z, hint = { i: i0 }; let made = 0;
    for (let r = Math.ceil(z0 / CELLM - 0.5); (r + 0.5) * CELLM < z1; r++) {
      const cz = (r + 0.5) * CELLM; let i = i0; while (i < i1 && S(i + 1).z < cz) i++;
      if (i < w.a + 4 || i > w.b - 4 || r % 5 === 0) continue; // (every fifth row: a street)
      const c0 = Math.round(S(i).x / CELLM);
      for (let c = c0 - 21; c <= c0 + 8; c++) {
        if (((c % 6) + 6) % 6 === 0) continue;
        const id = r * 4099 + c, g = (n) => h(id, 50 + n), x = (c + 0.5) * CELLM + (g(0) - 0.5) * 2, z = cz + (g(1) - 0.5) * 2, q = nearest(x, z, hint), side = q.d > 0 ? VAL : MTN, off = Math.abs(q.d) - HALFW;
        if (off < 8 || (side === VAL && off > 104)) continue;
        const big = h(Math.floor(r / 7) * 31 + Math.floor(c / 9), 60), W = 13 + 6 * g(2), D = 13 + 6 * g(3), R = Math.hypot(W, D) / 2; if (off < R + 2) continue;
        if (g(4) < 0.06) continue; // (a yard)
        if (p.over.some((o) => { const s = S(o), dx = x - s.x, dz = z - s.z, a = dx * Math.sin(s.h) + dz * Math.cos(s.h), b = dx * Math.cos(s.h) - dz * Math.sin(s.h); return Math.abs(b) < 84 && Math.abs(a) < (Math.abs(b) > 48 ? 14 : 6) + R; })) continue;
        const front = off < 34, H = front ? 9 + 21 * g(5) ** 1.3 + (g(6) < 0.14 ? 22 : 0) : 11 + 22 * g(5) + (big < 0.3 ? 30 + 55 * g(6) : g(6) < 0.08 ? 40 : 0);
        const y = landHeightXZ(x, z, side, i), turn = Math.abs(x - S(i).x) > 0 && g(7) < 0.8 ? -side * Math.PI / 2 : g(7) < 0.9 ? 0 : Math.PI, across = turn !== 0 && turn !== Math.PI;
        CK.place(x, y, z, turn, [x, z]); CK.tower({ w: across ? D : W, d: across ? W : D, H, foot: 0.6, far: off > 150 ? 2 : off > 70 ? 1 : 0, r: (n) => h(id * 7 + Math.round(n * 100) * 0.013, 70 + Math.round(n * 100)) });
        if (++made % 6 === 0) yield 'freeway city';
      }
    }
  }

  // Panels on the parapet, two samples at a time; where a run begins or ends they step down.
  function screens(w, p, i0, i1, { K }) {
    const V = (i, o, y, sd) => pt(i, sd * o, y), both = (a, b, c, d, hex, k = 1) => K.quad(a, b, c, d, hex, k); // (one face: the world draws it from both sides)
    for (const sd of [VAL, MTN]) for (let i = i0 + (((w.a - i0) % 2) + 2) % 2; i < i1; i += 2) {
      const t = screen(w, p, i, sd); if (!t) continue; const e = !screen(w, p, i - 2, sd) || !screen(w, p, i + 2, sd), T = e ? 2.1 : 3.3, o = WALL + 0.34, P = V(i, o, 0, sd);
      K.box(P[0], (T + 0.9) / 2, P[2], yawAt(i), 0.12, T - 0.9, 0.14, STEEL);
      const rows = t === 1 ? [[1.1, 1.62, 0xa9aca6], [1.62, 1.72, 0x868a86], [1.72, 2.1, 0xb2b5af], [2.1, 2.2, 0x868a86], [2.2, 2.7, 0xa9aca6], [2.7, 2.8, 0x868a86], [2.8, 3.3, 0xb2b5af]] : [[1.1, 1.2, STEEL], [1.2, 2.05, 0xb4ccd4], [2.05, 2.12, STEEL], [2.12, 3.22, 0xbdd4da], [3.22, 3.3, STEEL]];
      for (const [a, b, hex] of rows) if (b <= T + 0.05) both(V(i, o, a, sd), V(i + 2, o, a, sd), V(i + 2, o, b, sd), V(i, o, b, sd), hex, 0.97 + 0.05 * h(i, sd + 80));
    }
  }
  // The cover: panels curving in from both walls, a slot open to the sky down the middle, a rib every eight metres, lamps along both haunches.
  const ARCH = [[WALL + 0.34, 1.08], [WALL + 0.34, 4.5], [WALL - 0.9, 6.1], [WALL - 3.4, 7.2], [2.6, 7.75]];
  function cover(p, i0, i1, { K, lens }) {
    if (!p.shelter) return; const [a, b] = p.shelter;
    for (let i = Math.max(i0, a); i < Math.min(i1, b); i++) {
      const rib = (i - a) % 4 === 0;
      for (const sd of [VAL, MTN]) {
        const V = (j, [o, y], g = 0) => pt(j, sd * (o + g), y + g * 0.5);
        for (let k = 0; k < 4; k++) { const hex = k === 0 ? 0x9ea29d : k === 3 ? 0x8f9694 : 0xb7cdd2, q = [V(i, ARCH[k]), V(i + 1, ARCH[k]), V(i + 1, ARCH[k + 1]), V(i, ARCH[k + 1])]; K.quad(...q, hex, 0.96 + 0.05 * h(i >> 1, k)); K.quad(q[3], q[2], q[1], q[0], hex, 0.9); }
        if (rib) { const [x, , z] = pt(i, 0, 0); for (let k = 0; k < 4; k++) { const n = [ARCH[k], ARCH[k + 1]].map(([o, y]) => pt(i, sd * (o - 0.14), y - (k > 1 ? 0.16 : 0))); K.tube(n.map((v, e) => [...v, 0.13]), 4, k ? 0x6f7a7c : 0x7b8486); } if (sd === VAL) K.tube([[...pt(i, 2.7, 7.6), 0.1], [...pt(i, -2.7, 7.6), 0.1]], 4, 0x6f7a7c); }
        K.quad(V(i, [2.6, 7.45]), V(i + 1, [2.6, 7.45]), V(i + 1, [2.6, 7.85]), V(i, [2.6, 7.85]), 0x6f7a7c); K.quad(V(i, [2.6, 7.85]), V(i + 1, [2.6, 7.85]), V(i + 1, [2.6, 7.45]), V(i, [2.6, 7.45]), 0x6f7a7c);
        if ((i - a) % 3 === 1) { const [x, , z] = pt(i + 0, sd * (WALL - 2.3), 0); K.box(x, 6.52, z, yawAt(i), 0.34, 0.1, 2.6, 0xd9d6cb, sd * 0.42); lens(x, 6.44, z, yawAt(i), 0.26, 2.4, i); }
      }
      if (i === a || i === b - 1) for (const sd of [VAL, MTN]) { // (its mouth: a pale band round it)
        const j = i === a ? i : i + 1; for (let k = 0; k < 4; k++) { const A = pt(j, sd * (ARCH[k][0] - 0.3), ARCH[k][1] - (k > 1 ? 0.45 : 0)), B2 = pt(j, sd * (ARCH[k + 1][0] - 0.3), ARCH[k + 1][1] - 0.45), C2 = pt(j, sd * (ARCH[k + 1][0] + 0.25), ARCH[k + 1][1] + 0.25), D = pt(j, sd * (ARCH[k][0] + 0.25), ARCH[k][1] + (k ? 0.25 : 0)); K.quad(A, B2, C2, D, 0xd8d3c4); K.quad(D, C2, B2, A, 0xd8d3c4); }
      }
    }
  }
  // Where the road parts: chequered drums at the barrier's end, soft orange posts before them; and what is fixed to the walls.
  function small(w, p, i0, i1, { K, addSign }) {
    for (const [n, s] of [[w.n0, -1], [w.n1, 1]]) {
      for (const [o, r, k] of [[0.9, 0.48, 0], [2.1, 0.4, 1]]) { const f = n * DS + s * o, i = Math.floor(f / DS); if (i < i0 || i >= i1) continue; const a = pt(i, 0, 0), b = pt(i + 1, 0, 0), t = f / DS - i, x = mix(a[0], b[0], t), z = mix(a[2], b[2], t); K.at(x, z, () => { K.tube([[x, 0, z, r], [x, 0.3, z, r], [x, 0.6, z, r], [x, 0.9, z, r], [x, 0.98, z, r * 0.8]], 10, (q, e) => (q === 3 ? 0xd6a81e : (q + e) % 2 ? 0xc8322a : 0xf0ead8)); if (!k) K.tube([[x, 0.95, z, 0.05], [x, 1.5, z, 0.05], [x, 1.52, z, 0.13], [x, 1.76, z, 0.13], [x, 1.84, z, 0.06]], 8, (q) => (q > 1 ? 0xffa526 : 0x3a3d40)); }); }
      for (let k = 2; k < 9; k++) { const i = n + s * k; if (i < i0 || i >= i1) continue; const [x, , z] = pt(i, 0, 0); K.at(x, z, () => K.tube([[x, 0, z, 0.09], [x, 0.05, z, 0.045], [x, 0.4, z, 0.045], [x, 0.55, z, 0.047], [x, 0.7, z, 0.047], [x, 0.8, z, 0.04]], 6, (q) => (q === 3 ? 0xf4f1e6 : 0xe2622a))); }
    }
    for (let i = i0; i < i1; i++) {
      if (i < w.n0 + 10 || i > w.n1 - 10 || p.covered(i, 0)) continue; const m = i - w.a;
      for (const sd of [VAL, MTN]) {
        const yaw = yawAt(i) + (sd > 0 ? Math.PI : 0);
        if (m % 250 === (sd > 0 ? 40 : 165)) { const [x, , z] = pt(i, sd * (WALL + 0.36), 0); K.at(x, z, () => { K.box(x, 1.55, z, yaw, 0.5, 0.9, 0.42, 0xdedbd0); K.box(x, 1.55, z, yaw, 0.38, 0.6, 0.46, 0x2f7f56); K.tube([[x, 1.9, z, 0.04], [x, 3.1, z, 0.04]], 5, STEEL); K.box(x, 2.85, z, yaw, 0.72, 0.72, 0.04, 0xeef1ea); }); addSign(sos(), 0.7, 0.7, x + Math.sin(yaw) * 0.028, 2.85, z + Math.cos(yaw) * 0.028, yaw); }
        else if (m % 25 === 5) { const [x, , z] = pt(i, sd * (WALL + 0.3), 0); K.at(x, z, () => { K.box(x, 1.24, z, yaw, 0.14, 0.26, 0.05, 0x4c5356); K.box(x + Math.sin(yaw) * 0.03, 1.29, z + Math.cos(yaw) * 0.03, yaw, 0.1, 0.1, 0.03, sd > 0 ? 0xf4f1e6 : 0xf4f1e6); }); }
      }
    }
  }

  function* dress(i0, i1, kit) {
    for (const w of near(i0, i1)) {
      const p = plan(w); screens(w, p, Math.max(i0, w.a), Math.min(i1, w.b), kit); cover(p, i0, i1, kit); small(w, p, i0, i1, kit); yield 'freeway walls';
      for (const q of p.gantries) if (q.i >= i0 && q.i < i1) gantry(q, kit); yield 'gantries';
      for (const i of p.over) if (i >= i0 && i < i1) bridge(i, kit); kit.HK.anchor(null); yield 'over'; yield* town(w, p, i0, i1, kit); kit.HK.anchor(null);
    }
  }
  return { plan, lamps, dress, screen };
}
