import * as THREE from 'three';
import { straw, autumn } from './coast.js';
import { Cache } from './memory.js';

// England's open land (design/zones/moor.md): the moor and the pasture, from the verge down to the sea and from the
// verge up over the fell. Big drifts of heather, bleached grass and bracken with clean edges; broad backs with narrow
// side valleys (cloughs) cut into them; a gritstone edge along a shoulder, coursed and jointed, its boulders lying
// below it; walled fields, each its own green, up to a last wall (the head-dyke) with the moor above it; sheep.
//
//   const moor = createMoor({ … });
//   moor.hill(m)                is block m (S_CAP samples) of the hill drawn here (else world.js's plain facets)?
//   moor.own(i, side)           is the land from sample i to i + 1 drawn here, from 2.4 m out (to 20 m up, 95 m down)?
//   moor.ground(i, side, o)     its height there (null: not here). o: m from the road's edge
//   moor.at(i, d)               [x, y, z] of the hill d metres in from its foot, 20 m from the road (as mountain.at)
//   moor.build(i0, i1, land)    (generator) ground, rock and field walls into `land`
//   moor.dress(i0, i1, T)       (generator) near the road: heather hummocks, tussocks, sheep into `T`
//   moor.marks(i0, i1)          its edges and outcrops: [{ kind, m, side, o }]
//
// (i, o): samples along the road, metres out. All from hash(), no rand().

const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x)), mix = (a, b, t) => a + (b - a) * t;
const ease = (a, b, x) => { const t = clamp((x - a) / (b - a)); return t * t * (3 - 2 * t); };
const CELL = 4, COL = 2, FOOT = 20, END = 95, SLOT = 150, CLOUGH = 58, FIELD = 45, FIELD_AT = 4; // (FIELD, FIELD_AT: england.js's field walls)
// (each holds all of world.js's OFFS from 2.4 on, and D its RING_D, or the ends would not meet)
const OUT = { 1: [2.4, 4.2, 5.6, 7.2, 9.5, 12, 15, 17, 20, 24, 28, 31, 34, 37, 40, 45, 50, 55, 60, 65, 70, 75, 81, 88, 95], [-1]: [2.4, 4.2, 5.6, 7.2, 9.5, 12, 15, 17, 20] };
const D = [0, 5, 11, 17, 23, 30, 38, 46, 55, 65, 75, 87, 100, 113, 126, 140, 160, 182, 205, 230, 262, 300, 340, 380, 460, 560, 720, 950], COARSE = 15; // (from D[COARSE] on, a column every 4 samples)
const HEATHER = [0x5b4b46, 0x64534c, 0x6c5b50, 0x665155], BLOOM = [0x7f5b70, 0x78546a, 0x886478], BENT = [0x969058, 0xa09761, 0xa99f68, 0xb2a871, 0xbab07a], BRACKEN = [0x71803c, 0x687637, 0x7d8842], SWARD = [0x6f8545, 0x788e4a, 0x819650], TWIG = [0x5a5340, 0x625a45, 0x574c43], TIP = [0x7a5f66, 0x716748, 0x82657a, 0x6a6244], RUSH = [0x6e7442, 0x666c3c];
const GRIT = [0x8b8579, 0x7d776b, 0x979083, 0x726c61], LIME = [0xb3ad9d, 0xa7a191, 0xbfb9a8], SCREE = [0x8f897c, 0x857f72, 0x99927f], PEAT = [0x4c3d31, 0x54443a];
const PASTURE = [0x6f9a45, 0x82ac50, 0x628e40, 0x8cae58, 0x779f4a, 0x84a453], HAY = [0xa3ae5c, 0xb0b768];
const WALL = [0x8a8274, 0x7c7567, 0x968e7e], COTS = [0xc2a878, 0xb59b6c, 0xccb486];

export function createMoor({ hellas = null, sapin, teeth, delphi, zagor, elia, vine, alpe, market, mere, red, perche, rim, mani, rouge: clue, downs, chalk, lime, mill, holl, cove, S, DS, S_CAP, HALF, VAL, MTN, SEA, landPt, section, ringY, ringPoint, valley, ravine, regionW, eng, azur, liftY, elevation, clear, hash, ch }) {
  const memo = (max, f) => { const m = new Cache(); return (k) => { let v = m.get(k); if (v === undefined) { if (m.size > max) m.clear(); m.set(k, v = f(k)); } return v; }; };
  const n2 = (name, x, y, sx, sy) => { // smooth noise over a plane, -1 … 1
    const c = ch(name), u = x / sx, v = y / sy, a = Math.floor(u), b = Math.floor(v), s = ease(0, 1, u - a), t = ease(0, 1, v - b);
    return mix(mix(hash(c, a, b), hash(c, a + 1, b), s), mix(hash(c, a, b + 1), hash(c, a + 1, b + 1), s), t) * 2 - 1;
  };
  const base = (i, side) => HALF + (side === VAL ? S(i).lay : S(i).lm ?? 0);
  const drop = (Y, z) => { const e = elevation(z); return Y >= e ? Y - e : Y <= SEA ? Y : SEA + ((Y - SEA) * -SEA) / Math.max(1, e - SEA); }; // (what lift() will make Y of)
  const up = (p, dy) => [p[0], drop(liftY(p[1], p[2]) + dy, p[2]), p[2]];
  const lifted = (p) => [p[0], liftY(p[1], p[2]), p[2]];
  const wild = (i) => regionW(Math.round(i), 'moor'), tame = (i) => regionW(Math.round(i), 'cotswold') + regionW(Math.round(i), 'cross'), down = (i) => regionW(Math.round(i), 'downs'), deep = (i) => regionW(Math.round(i), 'gorge'), lane = (i) => regionW(Math.round(i), 'holloway'), port = (i) => regionW(Math.round(i), 'cove'), mart = (i) => regionW(Math.round(i), 'market'), tarn = (i) => regionW(Math.round(i), 'lake'), rouge = (i) => regionW(Math.round(i), 'corniche'), roc = (i) => regionW(Math.round(i), 'perche'), slot = (i) => regionW(Math.round(i), 'clue'), pine = (i) => regionW(Math.round(i), 'firs'), serre = (i) => regionW(Math.round(i), 'alpe'), brim = (i) => regionW(Math.round(i), 'rim'), keep = (i) => regionW(Math.round(i), 'mani'), crag = (i) => regionW(Math.round(i), 'pillars'), lore = (i) => regionW(Math.round(i), 'ruins'), roof = (i) => regionW(Math.round(i), 'slate'), silver = (i) => regionW(Math.round(i), 'olives') + regionW(Math.round(i), 'stavri'), vigne = (i) => regionW(Math.round(i), 'vignes') + regionW(Math.round(i), 'croisee'), vale = (i) => regionW(Math.round(i), 'mill') + lane(i) + port(i) + mart(i) + tarn(i) + rouge(i) + roc(i) + slot(i) + pine(i) + serre(i) + brim(i) + keep(i) + crag(i) + lore(i) + roof(i) + silver(i) + vigne(i); // (vale: the mill valley, mill.js, the same way) (deep: the limestone gorge; its walls are limestone.js, the hill behind them is here)
  // Whose hill it is at i: [its weight, its module, whether it has a far side of its own]. Over a tunnel two of them meet, each by its weight: taken one or the other, the hill
  // broke off there in a bare upright wall.
  const KIN = [[deep, () => lime()], [rouge, () => red(), 1], [roc, () => perche(), 1], [brim, () => rim(), 1], [keep, () => mani(), 1], [crag, () => teeth(), 1], [lore, () => delphi(), 1], [roof, () => zagor(), 1], [silver, () => elia(), 1], [vigne, () => vine(), 1], [slot, () => clue(), 1], [pine, () => sapin(), 1], [serre, () => alpe(), 1], [tarn, () => mere()], [mart, () => market()], [port, () => cove()], [lane, () => holl()], [(i) => regionW(Math.round(i), 'mill'), () => mill()]];
  const theirs = (i) => (deep(i) > 0.5 && lime().own(i)) || (vale(i) > 0.5 && (mill().own(i) || holl().own(i) || cove().own(i) || market().own(i) || mere().own(i) || red().own(i) || perche().own(i) || rim().own(i) || mani().own(i) || teeth().own(i) || delphi().own(i) || zagor().own(i) || elia().own(i) || vine().own(i) || clue().own(i) || sapin().own(i) || alpe().own(i))); // (down: the chalk's land side; its sea side is chalk.js)
  const land = memo(40000, (i) => wild(i) + tame(i) + down(i) + deep(i) + vale(i) > 0.999);
  const hill = memo(8000, (m) => { for (let n = 0; n <= S_CAP; n++) if (eng(m * S_CAP + n) < 0.999) return false; return true; }); // (behind England's towns and its shore road too)
  const cell = memo(20000, (q) => { for (let n = 0; n <= CELL; n++) { const i = q * CELL + n; if (!land(i) || S(i).tun >= 0 || ravine(i) > 0) return false; } return hill(Math.floor((q * CELL) / S_CAP)); });
  const own = (i) => cell(Math.floor(i / CELL));
  // How far sample i is from the end of a run of cells: 0 there (the land lies on world.js's own section), 1 from 12 on.
  const free = memo(40000, (i) => { if (!own(i) || !own(i - 1)) return 0; let n = 1; while (n < 12 && own(i + n) && own(i - 1 - n)) n++; return ease(0, 12, n); });

  // ---- the land's shape ----
  const along = (sec, off) => { let k = 1; while (k < sec.length - 1 && sec[k][0] < off) k++; const a = sec[k - 1], b = sec[k]; return mix(a[1], b[1], clamp((off - a[0]) / Math.max(1e-6, b[0] - a[0]))); };
  const smooth = memo(20000, (key) => { // the section, its own bumps taken off by averaging along the road
    const side = key & 1 ? VAL : MTN, i = key >> 1, Q = OUT[side], out = Q.map(() => 0); let n = 0;
    for (let q = -10; q <= 10; q += 2) { if (!own(i + q) && !own(i + q - 1)) continue; const s = section(i + q, side), b = base(i + q, side); Q.forEach((o, k) => { const g = side === VAL ? Math.min((o - 2.4) * 0.5, (END - o) * 0.5, 7) : Math.min((o - 2.4) * 0.4, (FOOT - o) * 0.4, 2); out[k] += (along(s, b + o - g) + along(s, b + o) + along(s, b + o + g)) / 3; }); n++; }
    return out.map((y) => y / Math.max(1, n));
  });
  const swell = (i, side, o) => { // what the land does on top of that
    const w = wild(i), x = i * DS;
    if (side === MTN && down(i) + deep(i) + vale(i) > 0.5) return ease(3, 12, o) * 0.35 * n2('downSwell', x, o, 38, 26);
    if (side === MTN) return ease(3, 12, o) * (mix(0.7, 1.3, w) * n2('moorRoll', x, o, 34, 26) + mix(0.12, 0.35, w) * n2('moorLump', x, o, 9, 7));
    return ease(3, 14, o) * (1 - ease(78, 94, o)) * (mix(1.5, 2.2, w) * n2('moorRollV', x, o, 52, 30) + mix(0.15, 0.5, w) * n2('moorLumpV', x, o, 11, 8) + ease(48, 60, o) * w * 1.6 * n2('moorLedge', x, o + 5 * n2('moorLedge2', x, o, 30, 30), 26, 6));
  };
  const column = memo(16000, (key) => { // the net's points at sample i, from the verge
    const side = key & 1 ? VAL : MTN, i = key >> 1, w = free(i), sec = section(i, side), b = base(i, side), sm = w > 0 ? smooth(key) : null;
    return OUT[side].map((o, k) => { const y = along(sec, b + o); return landPt(i, side, b + o, sm ? mix(y, sm[k] + swell(i, side, o), w * ease(2.4, 6, o) * (side === VAL ? 1 - ease(84, 95, o) : 1)) : y); });
  });
  const net = (i, side) => column(i * 2 + (side === VAL ? 1 : 0));

  // A gritstone edge: in some stretches of SLOT samples, a line along the hill's shoulder.
  const edge = memo(3000, (k) => {
    const h = (q) => hash(ch('moorEdge'), k, q); if (h(0) > 0.8 || azur(k * SLOT + 75) > 0 || hellas?.on(k * SLOT + 75) > 0) return null;
    const i = k * SLOT + 40 + 70 * h(1), L = 16 + 24 * h(2), w = wild(Math.round(i));
    for (let q = Math.floor((i - L) / S_CAP) - 3; q <= Math.ceil((i + L) / S_CAP) + 2; q++) if (!hill(q) || valley(q * S_CAP) > 0 || down(q * S_CAP) + deep(q * S_CAP) + vale(q * S_CAP) > 0) return null;
    return { k, i, L, d: mix(150, 46, w) + mix(50, 62, w) * h(3), H: 8 + 7 * h(4), lime: w < 0.5 };
  });
  const edgesNear = (i) => { const k = Math.floor(i / SLOT); return [edge(k), i % SLOT < 0 || i - k * SLOT < 10 ? edge(k - 1) : null].filter((e) => e && Math.abs(i - e.i) < e.L); };
  const edgeD = (e, i) => e.d + 9 * n2('edgeWind', i * DS, e.k * 90, 38, 60) + 2.4 * n2('edgeWind2', i * DS, e.k * 90, 9, 60) + 0.12 * (i - e.i) * DS * (hash(ch('edgeLean'), e.k) - 0.5);
  const edgeH = (e, i) => e.H * (1 - Math.pow(Math.abs(i - e.i) / e.L, 2.4)) * (0.8 + 0.25 * n2('edgeTall', i * DS, e.k * 70, 24, 60));
  // A clough: how deep in it (0 … 1).
  const cloughs = (i, d) => {
    let v = 0; const q = Math.floor(i / CLOUGH);
    for (let k = q - 1; k <= q + 1; k++) { const h = (n) => hash(ch('clough'), k, n); if (h(0) > 0.72) continue; const x = (i - (k * CLOUGH + 8 + 42 * h(1))) * DS - (0.3 * (h(2) - 0.5) * d + 9 * n2('cloughWind', k * 50, d, 60, 42)), w = 10 + 6 * h(3) + 0.11 * d; if (Math.abs(x) < w) v = Math.max(v, Math.pow(1 - Math.abs(x) / w, 1.25) * (0.6 + 0.4 * h(4))); }
    return v;
  };
  const relief = (i, d, w) => {
    const x = i * DS, k = mix(0.55, 1, w) * (1 - clamp(1 - w - tame(i)) * (1 - ease(50, 150, d))); // (behind a town: level first)
    let y = k * (13 * n2('fellBack', x + d * 0.25, d, 120, 150) * ease(8, 110, d) + 3 * n2('fellRoll', x, d, 40, 34) * ease(4, 40, d) + 0.5 * n2('fellLump', x, d, 11, 9) * ease(2, 10, d) * (1 - ease(150, 260, d)));
    y -= k * 15 * cloughs(i, d) * ease(4, 60, d) * (1 - 0.8 * ease(210, 360, d));
    for (const e of edgesNear(i)) { const s = d - edgeD(e, i), H = edgeH(e, i); y += H * (0.8 * ease(-3, 4, s) * (1 - ease(12, 95, s)) - 0.2 * ease(-34, -4, s) * (1 - ease(-3, 4, s))); }
    return y;
  };
  const ringAt = (d, R) => { let r = 0; while (r < R.length - 1 && d > R[r]) r++; const a = r ? R[r - 1] : 0; return [r, clamp((d - a) / (R[r] - a))]; };
  const RING = [30, 75, 140, 230, 380, 950];
  // A down doesn't stop at its last tunnel: the hill beyond it starts as low as the down and climbs away over the next 340 m.
  const downNear = memo(20000, (i) => { let v = 0; for (let q = -170; q <= 170; q += 10) if (Math.abs(q) < 170 && down(i + q) > 0) v = Math.max(v, down(i + q) * (1 - Math.abs(q) / 170)); return v; });
  const rise = memo(12000, (i) => { // the hill's column at sample i: every row of D
    const foot = own(i) || own(i - 1) ? net(i, MTN).at(-1) : (() => { const s = section(i, MTN).at(-1); return landPt(i, MTN, s[0], s[1]); })();
    let xs = 0, zs = 0, n = 0; for (let q = -8; q <= 8; q += 2) { const p = landPt(i + q, MTN, base(i, MTN) + FOOT, 0); xs += p[0]; zs += p[2]; n++; }
    const dales = []; for (let q = -48; q <= 48; q += 3) if (valley(i + q) > 0) dales.push(q); // (a bridge's valley runs up into the hill: its sides no steeper than this)
    const m = Math.floor(i / S_CAP), w = wild(i), v = valley(i), open = [0.62, 0.72, 0.84, 0.94, 1, 1], ys = RING.map((_, r) => { let y = ringY(i, r, foot[1]); for (const q of dales) y = Math.min(y, ringY(i + q, r, foot[1]) + Math.abs(q) * DS * 1.05); return y > foot[1] ? foot[1] + (y - foot[1]) * mix(1, open[r], w) : y; }); // (a moor climbs less steeply than Japan's mountain)
    let seam = 0; for (let q = m - 3; q <= m + 3; q++) if (!hill(q)) seam = Math.max(seam, 1 - clamp((i < q * S_CAP ? q * S_CAP - i : i > (q + 1) * S_CAP ? i - (q + 1) * S_CAP : 0) / 16));
    let dale = v; for (const q of dales) dale = Math.max(dale, 1 - ease(10, 48, Math.abs(q))); const c = Math.max(down(i), downNear(i)) * (1 - dale), pit = deep(i) + vale(i), kin = pit > 0 ? KIN.flatMap(([w, o, far]) => { const q = w(i); return q > 0 ? [[q, o(), far]] : []; }) : [], full = kin.reduce((n, [q]) => n + q, 0) || 1, high = kin.reduce((n, [q, o]) => n + q * o.top(i), 0) / full;
    const line = (d) => { const [r, t] = ringAt(d, RING); return mix(r ? ys[r - 1] : foot[1], ys[r], t); };
    return D.map((d) => {
      if (d === 0) return foot;
      const g = Math.min(d * 0.45, 28), t = ease(0, 26, d);
      let p = [mix(foot[0], xs / n, t) - d, c >= 1 ? foot[1] + downs.up(i, d) : mix((line(d - g) + line(d) + line(Math.min(950, d + g))) / 3 + relief(i, d, w) * (1 - v * (1 - ease(120, 330, d))), foot[1] + downs.up(i, d), c), mix(foot[2], zs / n, t)];
      if (pit > 0) p[1] = mix(p[1], foot[1] + high * (0.45 * ease(0, 130, d) + 0.55 * clamp(d / 130)) + (12 * n2('limeBack', i * DS, d, 260, 240) + 3 * n2('limeRoll', i * DS, d, 60, 50)) * ease(60, 240, d) + kin.reduce((n, [q, o, far]) => n + q * (far ? o.back(i, d) : -30 * ease(520, 950, d)), 0) / full, pit * (1 - dale));
      if (seam > 0) { // (beside the plain facets: their own line)
        const f = i / S_CAP - m, q = (s) => { if (s < 0) return foot; const a = ringPoint(m, s); if (!f) return a; const b = ringPoint(m + 1, s); return [0, 1, 2].map((k) => mix(a[k], b[k], f)); };
        const [r, u] = ringAt(d, RING), a = q(r - 1), b = q(r), s = seam >= 1 ? 1 : ease(0, 1, seam); p = [0, 1, 2].map((k) => mix(p[k], mix(a[k], b[k], u), s));
      }
      return p;
    });
  });
  // A point on the net's facets: rows Q, columns C(i), `step` samples apart; each square is cut the way `cut` says.
  const cut = (i, k) => hash(ch('moorCut'), i, k) < 0.5;
  function on(C, Q, step, i, o) {
    const c = Math.floor(i / step + 1e-9) * step, t = (i - c) / step, A = C(c), B = t > 1e-9 ? C(c + step) : A; let k = 0; while (k < Q.length - 2 && o > Q[k + 1]) k++;
    const u = clamp((o - Q[k]) / (Q[k + 1] - Q[k])), a = A[k], b = B[k], d = A[k + 1], e = B[k + 1];
    return [0, 1, 2].map((n) => (cut(c, k) ? (u <= t ? a[n] + t * (b[n] - a[n]) + u * (e[n] - b[n]) : a[n] + u * (d[n] - a[n]) + t * (e[n] - d[n])) : u + t <= 1 ? a[n] + t * (b[n] - a[n]) + u * (d[n] - a[n]) : e[n] + (1 - t) * (d[n] - e[n]) + (1 - u) * (b[n] - e[n])));
  }
  const at = (i, d) => on(rise, D, d > D[COARSE] ? 4 : COL, i, Math.min(d, 950));
  const spot = (i, side, o) => (side === MTN && o > FOOT ? at(i, o - FOOT) : on((c) => net(c, side), OUT[side], COL, i, o));
  const ground = (i, side, o) => (o < 2.4 || o > OUT[side].at(-1) || !own(i) ? null : spot(i, side, o)[1]);

  // ---- what grows where ----
  const lineAt = memo(4000, (n) => { // where field wall n (straight out from the road, england.js) meets the hill's foot
    const i = n * FIELD + FIELD_AT, p = S(i), o = HALF + (p.lm ?? 0) + 17, x = p.x + Math.cos(p.h) * o * MTN, z = p.z - Math.sin(p.h) * o * MTN; let best = [i, 1e9];
    for (let q = -16; q <= 16; q += 0.5) { if (!hill(Math.floor((i + q) / S_CAP))) continue; const s = spot(i + q, MTN, 17), e = Math.abs(s[2] - z); if (e < best[1]) best = [i + q, e]; }
    return { i: best[0], x, z };
  });
  const fieldOf = (i, side) => { let n = Math.floor((i - FIELD_AT) / FIELD); if (side === MTN) { if (i < lineAt(n).i) n--; else if (i >= lineAt(n + 1).i) n++; } return n; };
  const DYKE = (i) => 104 + 20 * n2('dyke', i * DS, 0, 130, 1); // m up from the road's edge
  const offWalls = (i, side, o, r) => { if (side !== MTN || o < 17 || tame(i) < 0.5) return true; const n = fieldOf(i, side); return Math.abs(o - DYKE(i)) > r + 1.5 && (o > DYKE(i) || Math.min(Math.abs(i - lineAt(n).i), Math.abs(i - lineAt(n + 1).i)) * DS > r + 1.5); }; // (clear of the hill's own walls by r m?)
  const tint = (list, a, b, by = 0.07) => new THREE.Color(list[Math.floor(hash(ch('moorHue'), a, b) * list.length)]).multiplyScalar(1 - by / 2 + by * hash(ch('moorTone'), a, b));
  function sort(i, side, o) { // the plant at (i, o)
    if (down(i) + deep(i) > 0.5) return 'turf';
    const x = i * DS, w = wild(i), d = side === MTN ? o - FOOT : 0, fine = 0.3 * n2('heathFine', x, o, 15, 9);
    if (w < 0.5 + 0.35 * n2('moorMarch', x, o, 40, 30) && !(side === MTN && o > DYKE(i))) return 'pasture';
    if (w > 0.5 && o < 5.2 + 2 * n2('moorVerge', x, 0, 14, 1)) return 'sward';
    const cl = side === MTN ? cloughs(i, d) : 0; if (cl + 0.5 * fine > 0.62) return 'sward';
    const v = n2('heath', x + o * 0.5, o, 74, 34) + fine + (side === MTN ? 0.3 * ease(40, 170, d) - 0.25 * ease(300, 380, d) : 0.05) - 0.5 * cl;
    if (v > 0.04) return v > 0.2 && n2('heathBloom', x, o, 46, 24) + fine > 0.3 ? 'bloom' : 'heather';
    if (d < 120 && n2('bracken', x - o * 0.4, o, 62, 36) + fine > 0.26) return 'bracken';
    if (n2('moorWet', x, o, 34, 22) + fine > 0.52) return 'rush';
    return 'bent';
  }
  const KIND = { heather: HEATHER, bloom: BLOOM, bracken: BRACKEN, sward: SWARD, rush: RUSH, bent: BENT };
  function colour(i, side, o, a, b, c, id, om, raw = false) { // (om: the middle of its row)
    const A = lifted(a), B = lifted(b), C = lifted(c), ux = B[0] - A[0], uy = B[1] - A[1], uz = B[2] - A[2], vx = C[0] - A[0], vy = C[1] - A[1], vz = C[2] - A[2], nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nz = ux * vy - uy * vx, flat = Math.abs(ny) / (Math.hypot(nx, ny, nz) || 1), x = i * DS;
    // (over a tunnel two kinds of land run into each other in patches, each as much as its weight; what is left is the coast's own)
    const blend = (L) => { const q = clamp(0.5 + 0.8 * n2('rocPatch', x, o, 26, 22) + 0.22 * (hash(ch('rocMix'), id) - 0.5), 0.001, 0.999); let t = 0; for (const [w, who] of L) { const k = w(i); if (k > 0 && q < (t += k)) return who(); } return null; };
    if (hellas && hellas.on(Math.round(i)) > 0.5) return (blend([[brim, rim], [keep, mani], [crag, teeth], [lore, delphi], [roof, zagor], [silver, elia]]) ?? hellas).paint([0, 1, 2].map((n) => (a[n] + b[n] + c[n]) / 3), raw ? 0.3 : flat, id);
    if (azur(Math.round(i)) > 0.5) { return (blend([[serre, alpe], [vigne, vine], [pine, sapin], [roc, perche], [slot, clue]]) ?? red()).paint([0, 1, 2].map((n) => (a[n] + b[n] + c[n]) / 3), raw ? 0.3 : flat, id); } // (red rock gives way to limestone over the tunnel)
    const s = sort(i, side, o); if (s === 'turf') return downs.turf(i, side, o, flat, id, id % 40, om);
    const low = side === VAL ? (A[1] + B[1] + C[1]) / 3 - SEA : 99, bare = 0.17 * n2('moorBare', x, o, 21, 24);
    if (low < 7 + 4 * n2('moorShore', x, 0, 20, 1) || flat < (side === VAL ? 0.44 : 0.46) + bare) { const L = s === 'pasture' && side === MTN ? LIME : GRIT; return new THREE.Color(L[Math.floor(clamp(0.5 + 0.7 * n2('rockHue', x, A[1] + B[1] + C[1], 22, 26), 0, 0.99) * L.length)]).multiplyScalar(0.95 + 0.1 * hash(ch('moorTone'), id, 1)); }
    if (side === MTN) for (const e of edgesNear(i)) { const q = o - FOOT - edgeD(e, i), H = edgeH(e, i); if (H > 2 && q > -4 - H * (1.1 + 0.9 * n2('screeAt', x, e.k * 30, 13, 9)) && q < 3) return tint(e.lime ? LIME : SCREE, id, 2, 0.16); }
    if (s === 'pasture') {
      const n = fieldOf(Math.floor(i / COL) * COL + 1, side), back = side === MTN && om < 17 ? 0 : side === VAL && om < 34 ? 1 : side === VAL ? 2 : 3, h = (q) => hash(ch('fieldHue'), n * 4 + back, q), hay = h(0) < 0.2 && side === VAL;
      const c = new THREE.Color((hay ? HAY : PASTURE)[Math.floor(h(1) * (hay ? 2 : 6))]).multiplyScalar(0.965 + 0.07 * hash(ch('moorTone'), id, 3));
      if (hay || h(2) < 0.3) c.multiplyScalar(Math.floor(i / COL) & 1 ? 1.07 : 0.93); // mown, up and down
      else if (n2('pastureRough', x, o, 26, 15) + 0.3 * n2('heathFine', x, o, 15, 9) > 0.5) c.multiplyScalar(0.86); // rushes the sheep leave
      return straw(c);
    }
    const L = KIND[s], g = new THREE.Color(L[Math.floor(clamp(0.5 + 0.75 * n2(`hue${s}`, x + o * 0.6, o, 30, 17) + 0.16 * (hash(ch('moorHue'), id, 0) - 0.5), 0, 0.999) * L.length)]).multiplyScalar(0.965 + 0.07 * hash(ch('moorTone'), id, 0)); return s === 'sward' ? straw(g) : s === 'bracken' ? autumn(g, 0.6) : g; // (bracken: rust in autumn)
  }

  // ---- rock ----
  // A block standing at p (its foot's middle): l along `yaw`, w deep, t high; four-sided, its corners knocked about.
  function block(T, p, l, w, t, yaw, col, key, { lean = 0, sides = 4, sink = 0.4, top = 0.93, rough = 0.17 } = {}) {
    const h = (q) => hash(ch('moorBlock'), key, q), c = Math.cos(yaw), s = Math.sin(yaw), R = sides === 4 ? [[-sink, 1.01], [t * 0.96, top]] : [[-sink, 0.94], [t * 0.42, 1.06], [t * 0.9, top]], Z = R.length - 1;
    const ring = R.map(([y, k], r) => Array.from({ length: sides }, (_, q) => {
      const a = ((q + 0.5) / sides) * 6.283, m = sides === 4 ? 1.414 : 1.08, j = (n) => (h(q * 12 + r * 4 + n) - 0.5) * (r === 2 ? 0.34 : 1) * (sides === 4 ? rough : 0.3), u = (Math.cos(a) * m * 0.5 * k + j(0)) * l + lean * y * 0.4, v = (Math.sin(a) * m * 0.5 * k + j(1)) * w;
      return up([p[0] + s * u + c * v, p[1], p[2] + c * u - s * v], y + (r ? j(2) * t * (sides === 4 ? 0.8 : 1.5) + (sides === 4 ? 0 : 0.5 * lean * u) : 0));
    })), mid = up(p, t * 0.45), tint2 = (k) => col.clone().multiplyScalar(k * (0.94 + 0.12 * h(90 + k * 10)));
    for (let z = 0; z < Z; z++) for (let q = 0; q < sides; q++) { const f = (q + 1) % sides, k = (Z > 1 && z ? 1 : 0.88) + 0.1 * h(60 + q); T.tri(ring[z][q], ring[z][f], ring[z + 1][f], tint2(k), mid, -1); T.tri(ring[z][q], ring[z + 1][f], ring[z + 1][q], tint2(k * 1.03), mid, -1); }
    for (let q = 1; q < sides - 1; q++) T.tri(ring[Z][0], ring[Z][q], ring[Z][q + 1], tint2(1.13), mid, -1);
  }
  const stone = (lime, key) => new THREE.Color((lime ? LIME : GRIT)[Math.floor(hash(ch('stoneHue'), key) * (lime ? 3 : 4))]);
  function* cliff(T, e) { // the edge: buttresses side by side, each of a few courses, gaps between them
    let n = 0, i = e.i - e.L;
    while (i < e.i + e.L) {
      const h = (q) => hash(ch('edgePut'), e.k, n * 16 + q), l = 2 + 3.6 * h(0) ** 1.3, j = i + l / DS / 2, H = edgeH(e, j);
      if (H > 1.6 && h(1) > 0.07) {
        const d = edgeD(e, j) + 1.1 * (h(2) - 0.5), a = at(j, d - 2.8), b = at(j, d + 4.2), p = at(j, d + 0.9), q0 = at(j - 4, edgeD(e, j - 4)), q = at(j + 4, edgeD(e, j + 4)), yaw = Math.atan2(q[0] - q0[0], q[2] - q0[2]) + 0.16 * (h(12) - 0.5);
        const tall = Math.max(1.4, b[1] - a[1] + 0.2 + 2.2 * h(3) * Math.min(1, H / 6)), N = Math.max(2, Math.round(tall / (1.7 + 1.1 * h(4)))), w = 6.2; let y = 0;
        for (let c = 0; c < N; c++) {
          const t = (tall / N) * (0.75 + 0.5 * h(5 + c)), g = hash(ch('edgeIn'), e.k * 64 + n, c), back = c * 0.16 + 0.7 * (g - 0.5), two = l > 3.4 && hash(ch('edgeTwo'), e.k * 64 + n, c) < 0.45, col = stone(e.lime, e.k * 4096 + n * 8 + c).multiplyScalar(c === 0 ? 0.84 : 0.92 + (0.14 * c) / N);
          for (const s of two ? [-0.25, 0.25] : [0]) { const o = [p[0] - back + Math.sin(yaw) * s * l, a[1] + y, p[2] + Math.cos(yaw) * s * l]; block(T, o, (two ? l * 0.49 : l) * (0.95 + 0.05 * g), w, t + 0.12, yaw, col, e.k * 65536 + n * 32 + c * 2 + (s > 0 ? 1 : 0), { sink: c === 0 ? 2 : 0.05, top: 0.98, rough: 0.07 }); }
          y += t;
        }
      }
      i += (l + (h(8) < 0.18 ? 0.8 + 1.4 * h(9) : 0.08)) / DS; if (++n % 12 === 0) yield;
    }
    for (let q = 0; q < e.L * 5; q++) { // what has fallen from it
      const h = (n) => hash(ch('edgeFall'), e.k * 1024 + q, n), j = e.i + (h(0) * 2 - 1) * e.L * 0.95, H = edgeH(e, j); if (H < 2) continue;
      const far = 3 + (8 + H * 2.6) * h(1) ** 1.7, r = 0.6 + 1.9 * h(2) ** 2.4, d = edgeD(e, j) - far; if (d < 3) continue;
      block(T, at(j, d), r * (1.2 + 0.7 * h(3)), r, r * (0.5 + 0.35 * h(4)), h(5) * 6.28, stone(e.lime, q + e.k * 999), e.k * 4096 + q + 7e6, { sides: 5, lean: 0.9 * (h(6) - 0.5), top: 0.62 });
    }
  }
  // Outcrops: a stack or two of slabs with others lying round it, half sunk.
  const TOR = 22;
  const tor = memo(8000, (key) => {
    const side = key & 1 ? VAL : MTN, k = key >> 1, h = (q) => hash(ch(`moorTor${side}`), k, q), i = k * TOR + 3 + 15 * h(0), w = wild(Math.round(i)); if (down(i) > 0 || deep(i) + vale(i) > 0 || !own(Math.floor(i)) || free(Math.round(i)) < 0.5 || h(1) > mix(0.22, 0.72, w)) return null;
    const lime = w < 0.5, o = lime ? (side === MTN ? 40 + 60 * h(2) : 52 + 26 * h(2)) : side === MTN ? 7 + 62 * h(2) ** 1.4 : 10 + 58 * h(2), size = lime ? 0.55 + 0.4 * h(3) : 0.8 + 1.1 * h(3) ** 1.6, p = spot(i, side, o);
    return clear(i, side, p[0], p[2], 2.6 * size) && offWalls(i, side, o, 2 * size) ? { i, side, o, size, lime, k, p } : null;
  });
  function pile(T, t) {
    const h = (q) => hash(ch('torPut'), t.k * 2 + (t.side > 0 ? 1 : 0), q), z = t.size, yaw = (h(0) - 0.5) * 0.9, key = (t.k * 2 + (t.side > 0 ? 1 : 0)) * 64 + 3e7, N = t.lime ? 0 : 1 + Math.floor(2.6 * h(1));
    for (let s = 0; s < N; s++) { let y = 0; const q0 = spot(t.i + (s - (N - 1) / 2) * 1.25 * z, t.side, t.o + 0.8 * z * (h(10 + s) - 0.5)); for (let c = 0; c < 2 + Math.floor(2.4 * h(20 + s)); c++) { const g = (n) => hash(ch('torSlab'), key + s * 8 + c, n), l = z * (3 - 0.45 * c + 1.1 * (g(0) - 0.5)), tt = z * (0.75 + 0.5 * g(1)); block(T, up([q0[0] + z * 0.5 * (g(2) - 0.5), q0[1], q0[2] + z * 0.6 * (g(3) - 0.5)], y), l, l * 0.72, tt + 0.08, yaw + 0.4 * (g(4) - 0.5), stone(t.lime, key + s * 8 + c).multiplyScalar(0.9 + 0.05 * c), key + s * 8 + c, { sides: 5, sink: c ? 0.05 : 1.2, top: 0.9 }); y += tt; } }
    for (let q = 0; q < 5 + 5 * h(2); q++) { const g = (n) => hash(ch('torLie'), key + q, n), a = g(0) * 6.283, r = z * (1.6 + 3.6 * g(1)), i = t.i + (Math.sin(a) * r * 1.4) / DS, o = Math.max(t.lime ? 24 : 5.4, t.o + Math.cos(a) * r), b = z * (0.45 + 0.8 * g(2) ** 1.5); if (!own(Math.floor(i))) continue; const p = spot(i, t.side, o); if (clear(i, t.side, p[0], p[2], b * 1.2) && offWalls(i, t.side, o, b)) block(T, p, b * (1.5 + 0.8 * g(3)), b * 1.15, b * (0.4 + 0.35 * g(4)), g(5) * 6.28, stone(t.lime, key + 40 + q), key + 32 + q, { sides: 5, lean: 0.9 * (g(6) - 0.5), top: 0.66 }); }
  }

  // ---- the build ----
  // Two lines of points, [i, point] each, not alike in number: the strip of facets between them.
  function zip(T, P, Q, hue) {
    let a = 0, b = 0;
    while (a < P.length - 1 || b < Q.length - 1) {
      const go = b >= Q.length - 1 || (a < P.length - 1 && P[a + 1][0] + P[a][0] <= Q[b + 1][0] + Q[b][0]), t = go ? [P[a], P[a + 1], Q[b]] : [P[a], Q[b + 1], Q[b]];
      T.tri(t[0][1], t[1][1], t[2][1], hue(...t, (t[0][0] + t[1][0] + t[2][0]) / 3, go)); if (go) a++; else b++;
    }
  }
  const seq = (i0, i1, step, f) => { const out = []; for (let i = i0; i <= i1; i += step) out.push([i, f(i)]); return out; };
  function wallRun(T, P, col, key) { // a dry stone wall along points on the ground
    for (let n = 0; n + 1 < P.length; n++) {
      const a = P[n], b = P[n + 1], l = Math.hypot(b[0] - a[0], b[2] - a[2]) || 1, sx = (-(b[2] - a[2]) / l) * 0.32, sz = ((b[0] - a[0]) / l) * 0.32, t = (q) => 1.15 + 0.16 * (hash(ch('hillWall'), key, q) - 0.5), c = new THREE.Color(col[Math.floor(hash(ch('hillWallHue'), key, n) * 3)]).multiplyScalar(0.94 + 0.12 * hash(ch('hillWallTone'), key, n)), M = up([(a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2], 0.3);
      const L = [-1, 1].map((s) => [a, b].map((p, q) => [up([p[0] + s * sx, p[1], p[2] + s * sz], -0.4), up([p[0] + s * sx * 0.75, p[1], p[2] + s * sz * 0.75], t(n + q))]));
      for (const s of L) T.quad(s[0][0], s[1][0], s[1][1], s[0][1], c, M, -1);
      T.quad(L[0][0][1], L[0][1][1], L[1][1][1], L[1][0][1], c.clone().multiplyScalar(1.1), M, -1);
    }
  }
  function* build(i0, i1, T) {
    const tinter = (side, oa, ob, k) => (a, b, c, i, near) => colour(i, side, mix(oa, ob, near ? 0.33 : 0.67), a[1], b[1], c[1], Math.round(i * 6) * 40 + k + (side > 0 ? 7e6 : 0), (oa + ob) / 2);
    const square = (A, B, i, step, k, hue) => { const a = [i, A[k]], b = [i + step, B[k]], d = [i, A[k + 1]], e = [i + step, B[k + 1]]; for (const [t, near] of cut(i, k) ? [[[a, b, e], true], [[a, e, d], false]] : [[[a, b, d], true], [[b, e, d], false]]) T.tri(t[0][1], t[1][1], t[2][1], hue(...t, (t[0][0] + t[1][0] + t[2][0]) / 3, near)); };
    for (let i = i0; i < i1; i += CELL) {
      if (!own(i)) continue;
      for (const side of theirs(i) ? [] : down(i) + deep(i) > 0.5 ? [MTN] : [VAL, MTN]) {
        const Q = OUT[side], K = Q.length - 1, line = (k, step) => seq(i, i + CELL, step, (c) => net(c, side)[k]);
        zip(T, line(0, 1), line(1, COL), tinter(side, Q[0], Q[1], 0)); // (every sample along the verge)
        for (let c = i; c < i + CELL; c += COL) { const A = net(c, side), B = net(c + COL, side); for (let k = 1; k < (side === VAL ? K - 1 : K); k++) square(A, B, c, COL, k, tinter(side, Q[k], Q[k + 1], k)); }
        if (side === VAL) zip(T, line(K - 1, COL), line(K, 1), tinter(side, Q[K - 1], Q[K], K)); // (and at the shore)
      }
    }
    yield;
    for (let m = i0 / S_CAP; m < i1 / S_CAP; m++) {
      if (!hill(m)) continue;
      const a = m * S_CAP, line = (k, step, lo, hi) => seq(lo, hi, step, (c) => rise(c)[k]);
      for (let c = a; c < a + S_CAP; c += CELL) { if (theirs(c)) continue; const w = own(c); zip(T, line(0, w ? COL : 1, c, c + CELL), line(1, COL, c, c + CELL), tinter(MTN, FOOT, FOOT + D[1], 40)); }
      for (let c = a; c < a + S_CAP; c += COL) { if (theirs(c)) continue; const A = rise(c), B = rise(c + COL); for (let k = 1; k < COARSE - 1; k++) square(A, B, c, COL, k, tinter(MTN, FOOT + D[k], FOOT + D[k + 1], 40 + k)); }
      for (let c = a; c < a + S_CAP; c += CELL) if (!theirs(c)) zip(T, line(COARSE - 1, COL, c, c + CELL), line(COARSE, 4, c, c + CELL), tinter(MTN, FOOT + D[COARSE - 1], FOOT + D[COARSE], 60));
      for (let c = a; c < a + S_CAP; c += 4) { if (silver(c) > 0 && elia().inCut(c)) continue; /* (the canal's cut goes on through the hill) */ const A = rise(c), B = rise(c + 4); for (let k = COARSE; k < D.length - 1; k++) square(A, B, c, 4, k, tinter(MTN, FOOT + D[k], FOOT + D[k + 1], 60 + k)); }
      if (m % 4 === 3) yield;
    }
    for (let k = Math.floor(i0 / SLOT) - 1; k <= Math.floor(i1 / SLOT); k++) { const e = edge(k); if (e && e.i >= i0 && e.i < i1) yield* cliff(T, e); }
    yield;
    for (const side of [VAL, MTN]) for (let k = Math.floor(i0 / TOR) - 1; k * TOR < i1; k++) { const t = tor(k * 2 + (side === VAL ? 1 : 0)); if (t && t.i >= i0 && t.i < i1) pile(T, t); }
    yield;
    // The hill's own walls, over the pasture: up from each field's, to the head-dyke along the moor's foot.
    const green = (i) => hill(Math.floor(i / S_CAP)) && tame(Math.floor(i)) > 0.97 && valley(Math.floor(i)) === 0;
    for (let i = i0; i < i1; i += COL) if (green(i) && green(i + COL)) wallRun(T, [spot(i, MTN, DYKE(i)), spot(i + COL, MTN, DYKE(i + COL))], COTS, 5e6 + i);
    for (let n = Math.floor((i0 - FIELD_AT) / FIELD); n * FIELD + FIELD_AT < i1; n++) {
      const f = n * FIELD + FIELD_AT; if (f < i0 || !own(f)) continue; const l = lineAt(n), i = l.i; if (!green(i) || !own(Math.floor(i))) continue;
      const P = []; for (let o = 17; o < DYKE(i); o += 4) P.push(spot(i, MTN, o)); P.push(spot(i, MTN, DYKE(i))); wallRun(T, P, COTS, 6e6 + n * 40);
    }
  }

  // ---- near the road ----
  function hummock(T, p, r, high, dark, tip, key, far) { // a cushion: dark twigs round its foot, the year's growth over the top
    const h = (q) => hash(ch('hummock'), key, q), N = far ? 5 : 7, turn = h(40) * 6.28, mid = up(p, high * 0.3);
    const R = (far ? [[1.04, -0.15], [0.74, 0.7]] : [[1.04, -0.15], [0.92, 0.42], [0.58, 0.84]]).map(([w, y], n) => Array.from({ length: N }, (_, q) => { const a = turn + ((q + 0.5 * n + 0.5 * (h(q + n * 8) - 0.5)) / N) * 6.283, d = r * w * (0.8 + 0.4 * h(q + n * 8 + 50)); return up([p[0] + Math.cos(a) * d, p[1], p[2] + Math.sin(a) * d], y * high * (0.82 + 0.36 * h(q + n * 8 + 80))); })), top = up([p[0] + 0.2 * r * (h(41) - 0.5), p[1], p[2]], high * (0.95 + 0.15 * h(42)));
    const c = (C, k, q) => C.clone().multiplyScalar(k * (0.92 + 0.16 * h(q + 110)));
    for (let q = 0; q < N; q++) { const f = (q + 1) % N; for (let n = 0; n < R.length - 1; n++) { const C = n || (far && (q & 1)) ? tip : dark, k = n ? 0.9 : 1; T.tri(R[n][q], R[n][f], R[n + 1][q], c(C, k, q + n * 16), mid, -1); T.tri(R[n][f], R[n + 1][f], R[n + 1][q], c(C, k * 1.04, q + n * 16 + 8), mid, -1); } T.tri(R.at(-1)[q], R.at(-1)[f], top, c(tip, 1.1, q + 32), mid, -1); }
    if (!far) tussock(T, up(p, high * 0.62), r * 0.8, tip.clone().multiplyScalar(1.12), key + 5e7); // (its sprigs)
  }
  // Gorse: two or three lumps grown into one bush, dark and prickly below, the flower thick on the shoulders and the crown.
  function gorse(T, p, r, key, far, bloom) {
    const h = (q) => hash(ch('gorseBit'), key, q), GREEN = [0x44592f, 0x3b4f2b, 0x506637, 0x4a5f31], GOLD = [0xf0c22e, 0xe6b423, 0xf6d04a], n = far ? 2 : 3, turn = h(0) * 6.283;
    for (let k = 0; k < n; k++) {
      const a = turn + k * 2.2 + h(1 + k), z = r * (k ? 0.62 + 0.2 * h(5 + k) : 1), o = k ? r * (0.55 + 0.25 * h(9 + k)) : 0, c = [p[0] + Math.cos(a) * o, p[1], p[2] + Math.sin(a) * o], high = z * (0.78 + 0.24 * h(13 + k)), N = far ? 6 : 8, mid = up(c, high * 0.3), lean = -0.16 * z;
      const R = (far ? [[0.98, -0.25], [1, 0.42], [0.52, 0.88]] : [[0.9, -0.3], [1.05, 0.26], [0.86, 0.66], [0.42, 0.93]]).map(([w, y], m) => Array.from({ length: N }, (_, q) => { const g = turn + ((q + 0.5 * m + 0.7 * (h(q + m * 9 + k * 40 + 20) - 0.5)) / N) * 6.283, d = z * w * (0.82 + 0.36 * h(q + m * 9 + k * 40 + 60)); return up([c[0] + Math.cos(g) * d + lean * y, c[1], c[2] + Math.sin(g) * d], y * high * (0.86 + 0.28 * h(q + m * 9 + k * 40 + 100))); })), crown = up([c[0] + lean * 1.1, c[1], c[2]], high * (1 + 0.1 * h(17 + k)));
      const hue = (m, q) => { const v = h(q * 3 + m * 31 + k * 50 + 140), y = m / (R.length - 1); return v < bloom * (y < 0.2 ? 0.06 : y < 0.6 ? 0.55 : 0.85) ? new THREE.Color(GOLD[Math.floor(h(q + m * 17 + 300) * 3)]) : new THREE.Color(GREEN[Math.floor(h(q + m * 17 + 300) * 4)]).multiplyScalar(0.86 + 0.3 * y); };
      const sprig = (e, f, g, col, q) => { const m = [0, 1, 2].map((t) => (e[t] + f[t] + g[t]) / 3), x = [0, 1, 2].map((t) => mix(m[t], mid[t], -0.24 - 0.2 * h(q + 400))), w = 0.34; T.tri([0, 1, 2].map((t) => mix(m[t], e[t], w)), [0, 1, 2].map((t) => mix(m[t], f[t], w)), x, col, mid, -1); T.tri([0, 1, 2].map((t) => mix(m[t], g[t], w)), [0, 1, 2].map((t) => mix(m[t], e[t], w)), x, col.clone().multiplyScalar(0.9), mid, -1); };
      for (let m = 0; m < R.length - 1; m++) for (let q = 0; q < N; q++) { const f = (q + 1) % N, A = [R[m][q], R[m][f], R[m + 1][q]], Z = [R[m][f], R[m + 1][f], R[m + 1][q]], c1 = hue(m, q * 2), c2 = hue(m, q * 2 + 1); T.tri(...A, c1, mid, -1); T.tri(...Z, c2, mid, -1); if (!far && m) { if (h(q + m * 9 + 500) < 0.7) sprig(...A, c1, q + m * 20); if (h(q + m * 9 + 560) < 0.7) sprig(...Z, c2, q + m * 20 + 9); } }
      for (let q = 0; q < N; q++) T.tri(R.at(-1)[q], R.at(-1)[(q + 1) % N], crown, hue(R.length - 1, q), mid, -1);
    }
  }
  function tussock(T, p, r, col, key, far) { // a fountain of long grass
    for (let q = 0, N = far ? 4 : 8; q < N; q++) { const h = (n) => hash(ch('tussock'), key, q * 8 + n), a = ((q + h(0)) * 6.283) / N, w = (far ? 0.24 : 0.17) * r, l = r * (0.7 + 0.5 * h(1)), x = Math.cos(a), z = Math.sin(a), y = r * (0.75 + 0.5 * h(2)); T.tri(up([p[0] - z * w, p[1], p[2] + x * w], -0.05), up([p[0] + z * w, p[1], p[2] - x * w], -0.05), up([p[0] + x * l, p[1], p[2] + z * l], y), col.clone().multiplyScalar(0.92 + 0.2 * h(3)), [p[0], p[1] - 9, p[2]], -1); }
  }
  function bents(T, p, r, col, key, far) { // the downs' long grass gone to straw: thin blades, nearly upright, all leaning from the sea
for (let q = 0, N = far ? 5 : 10; q < N; q++) { const h = (n) => hash(ch('bents'), key, q * 8 + n), a = h(0) * 6.283, d = r * 0.3 * Math.sqrt(h(1)), x = p[0] + Math.cos(a) * d, z = p[2] + Math.sin(a) * d, w = (far ? 0.075 : 0.045) * (0.8 + 0.5 * h(7)), t = h(4) * 3.14, l = r * (0.15 + 0.35 * h(2)), y = r * (0.55 + 0.6 * h(3)), g = col.clone().multiplyScalar(0.84 + 0.3 * h(6)), foot = [up([x - Math.cos(t) * w, p[1], z - Math.sin(t) * w], -0.12), up([x + Math.cos(t) * w, p[1], z + Math.sin(t) * w], -0.12)], spread = (h(5) - 0.5) * 0.7 * r; T.tri(...foot, up([x - l + Math.cos(a) * 0.2 * r, p[1], z + spread], y), g, [x, p[1] - 9, z], -1); }
  }
  function sheep(T, p, yaw, key, dark) {
    const c = Math.cos(yaw), s = Math.sin(yaw), h = (q) => hash(ch('sheepBit'), key, q), wool = new THREE.Color(0xddd7c6).multiplyScalar(0.92 + 0.12 * h(0)), face = new THREE.Color(dark ? 0x2b2725 : 0xc9bfa9), eats = h(1) < 0.68, P = (u, v, y) => up([p[0] + s * u + c * v, p[1], p[2] + c * u - s * v], y);
    const tube = (R, col, k = 6) => { const G = R.map(([u, y, w, t]) => Array.from({ length: k }, (_, q) => { const a = ((q + 0.5) / k) * 6.283; return P(u, Math.cos(a) * w, y + Math.sin(a) * t); })), mid = P((R[0][0] + R.at(-1)[0]) / 2, 0, (R[0][1] + R.at(-1)[1]) / 2);
      for (let n = 0; n < R.length - 1; n++) for (let q = 0; q < k; q++) { const f = (q + 1) % k, g = col.clone().multiplyScalar(0.94 + 0.1 * h(n * 8 + q + 9)); T.tri(G[n][q], G[n][f], G[n + 1][f], g, mid, -1); T.tri(G[n][q], G[n + 1][f], G[n + 1][q], g, mid, -1); }
      for (const g of [G[0], G.at(-1)]) for (let q = 1; q < k - 1; q++) T.tri(g[0], g[q], g[q + 1], col, mid, -1); };
    tube([[-0.58, 0.66, 0.2, 0.2], [-0.36, 0.68, 0.34, 0.32], [0.28, 0.67, 0.34, 0.32], [0.52, 0.7, 0.2, 0.22]], wool);
    if (eats) tube([[0.5, 0.66, 0.12, 0.13], [0.74, 0.34, 0.1, 0.11], [0.84, 0.1, 0.055, 0.06]], face, 5); else tube([[0.46, 0.78, 0.13, 0.14], [0.66, 0.98, 0.11, 0.12], [0.88, 0.9, 0.06, 0.06]], face, 5);
    for (const u of [-0.36, 0.34]) for (const v of [-0.17, 0.17]) tube([[u, 0.42, 0.05, 0.05], [u + 0.01, -0.05, 0.045, 0.045]].map(([a, y, w]) => [a, y, w, w]), face, 3);
  }
  function* dress(i0, i1, T) {
    for (const side of [VAL, MTN]) {
      for (let i = i0; i < i1; i++) {
        if (!own(i) || free(i) < 0.3 || deep(i) + vale(i) > 0.5) continue; // (limestone.js and mill.js dress their own)
        if (down(i) > 0.5) { // the downs: gorse in clumps with grass between, long pale grass along the bank
          for (let q = 0; q < 8; q++) {
            const key = i * 16 + q + (side > 0 ? 9e6 : 0), h = (n) => hash(ch('downDress'), key, n), wide = side === VAL ? chalk.wide(i) - 3 : 30, o = q < 5 ? 3.1 + 3.4 * h(0) : 7 + 26 * h(0), j = i + h(1); if (o > wide) continue;
            const p = side === VAL ? chalk.spot(j, o) : spot(j, side, o); if (!p || !clear(j, side, p[0], p[2], 0.9)) continue;
            const g = n2('gorse', j * DS, o + (side > 0 ? 300 : 0), 17, 9) + 0.5 * n2('gorseRun', j * DS, side * 50, 120, 50);
            if (g > 0.66 && o > 4.6 && q < 7) gorse(T, p, 0.55 + 0.75 * h(2) ** 1.4, key, o > 14, h(5) < 0.7 ? 0.95 : 0.25);
            else if (h(3) < (o < 6.6 ? 0.8 : 0.25)) bents(T, p, 0.34 + 0.34 * h(2), tint([0xb9b076, 0xaeaa68, 0xc4bb84, 0x9da562], key, 5, 0.12), key, o > 9);
          }
          if (i % 16 === 0) yield; continue;
        }
        for (let q = 0; q < 10; q++) {
          const key = i * 16 + q + (side > 0 ? 9e6 : 0), h = (n) => hash(ch('moorDress'), key, n), o = 3.9 + 26 * h(0) ** 1.5, j = i + h(1), s = sort(j, side, o), p = spot(j, side, o); let r = 0;
          if (s === 'heather' || s === 'bloom') { r = 0.4 + 0.55 * h(2); if (clear(j, side, p[0], p[2], r)) hummock(T, p, r, r * (0.72 + 0.3 * h(4)), tint(TWIG, key, 6), tint(s === 'bloom' && h(5) < 0.7 ? BLOOM : TIP, key, 5, 0.12), key, o > 11); }
          else if (s === 'bracken') { r = 0.4 + 0.5 * h(2); if (h(3) < 0.75 && clear(j, side, p[0], p[2], r)) hummock(T, p, r, r * 1.1, tint(BRACKEN, key, 6).multiplyScalar(0.72), tint(BRACKEN, key, 5, 0.14), key, o > 11); }
          else if (s === 'bent' || s === 'rush') { r = 0.5 + 0.55 * h(2); if (h(3) < 0.9 && clear(j, side, p[0], p[2], r * 0.4)) tussock(T, p, r, tint(KIND[s], key, 5, 0.12), key, o > 11); }
        }
        if (i % 16 === 0) yield;
      }
      for (let k = Math.floor(i0 / 30); k * 30 < i1; k++) { // sheep: a few together, or none
        const h = (q) => hash(ch(`flock${side}`), k, q), f = k * 30 + 30 * h(0); if (f < i0 || f >= i1 || h(1) > 0.62 || (side === VAL && down(f) > 0) || vale(f) > 0) continue; const moorish = wild(Math.floor(f)) > 0.5, o0 = side === VAL ? 12 + 30 * h(2) : 9 + 42 * h(2), n = moorish ? 1 + Math.floor(3 * h(3)) : 3 + Math.floor(6 * h(3));
        for (let q = 0; q < n; q++) { const g = (m) => hash(ch(`sheepAt${side}`), k * 16 + q, m), i = f + (g(0) - 0.5) * (moorish ? 6 : 13), o = o0 + (g(1) - 0.5) * 14; if (o < 5 || !own(Math.floor(i)) || (side === VAL && o > 60)) continue; const p = spot(i, side, o), u = spot(i, side, o + 1); if (Math.abs(liftY(u[1], u[2]) - liftY(p[1], p[2])) > 0.75 || !clear(i, side, p[0], p[2], 0.9) || !offWalls(i, side, o, 0.5)) continue; const t = side === MTN || side === VAL ? tor(Math.floor(i / TOR) * 2 + (side === VAL ? 1 : 0)) : null; if (t && Math.hypot(t.p[0] - p[0], t.p[2] - p[2]) < 6 * t.size + 1) continue; sheep(T, p, g(2) < 0.75 ? h(4) * 6.28 + 1.2 * (g(3) - 0.5) : g(3) * 6.28, k * 16 + q + (side > 0 ? 5e5 : 0), moorish); }
      }
      yield;
    }
  }
  const verge = (i, side) => straw(tint(wild(i) > 0.5 || down(i) > 0.5 ? SWARD : PASTURE, i * 2 + (side > 0 ? 1 : 0), 9)); // (the turf behind the road's wall, 1.2 to 2.4 m out)
  const marks = (a, b) => { const out = []; for (let k = Math.floor(a / SLOT) - 1; k * SLOT < b; k++) { const e = edge(k); if (e && e.i >= a && e.i < b) out.push({ kind: 'edge', m: Math.round(e.i * DS), d: Math.round(e.d), long: Math.round(e.L * 2 * DS), high: +e.H.toFixed(1) }); } for (const side of [VAL, MTN]) for (let k = Math.floor(a / TOR); k * TOR < b; k++) { const t = tor(k * 2 + (side === VAL ? 1 : 0)); if (t) out.push({ kind: 'tor', side, m: Math.round(t.i * DS), o: Math.round(t.o), size: +t.size.toFixed(1) }); } return out; };
  return { hill, own, ground, spot, kit: { hummock, gorse, bents, tussock, sheep, block, tint }, at, build, dress, marks, verge, colour };
}
