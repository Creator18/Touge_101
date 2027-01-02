import * as THREE from 'three';
import { straw } from './coast.js';
import { Cache } from './memory.js';

// England's chalk downs (design/zones/chalk-downs.md), the sea side: smooth turf running out to the edge of a white
// cliff. The edge winds in and out (bays and headlands) and rises and falls in a slow wave, so that the next white face
// stands in front of the driver, not under the road. (The land side, the downs themselves: moor.js, painted by `turf` here.)
//
//   const chalk = createChalk({ … });
//   chalk.own(i)                  is the land over i … i + 1 on the sea side drawn here, from 2.4 m out to the water?
//   chalk.ground(i, o)            its height there (null: not here). o: m from the road's edge
//   chalk.edge(i)                 how far out the water begins (null: not here)
//   chalk.lip(X)                  { o, Y }: the cliff's edge at sample X, Y in real metres above the sea
//   yield* chalk.build(i0, i1, T) turf, face, flints, falls and beach into `T`
//   chalk.milk(i0, i1, lap)      the white water off its foot, into surf.js's lap
//   chalk.marks(i0, i1)           dev: headlands, dips and falls
//
// X, i: samples along the road. Y: real metres above the sea, once lift() is done with it. All from hash(), no rand().

const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x)), mix = (a, b, t) => a + (b - a) * t;
const ease = (a, b, x) => { const t = clamp((x - a) / (b - a)); return t * t * (3 - 2 * t); };
const CELL = 4, COL = 2, HOLD = 14, RIB = 2.3, GULLY = 0.4; // (RIB: samples to a rib of the face; GULLY: half the cleft between two)
const TURF = [0x7b8a4a, 0x889650, 0x949f56, 0xa0a75d, 0xaeb068], DEEP = [0x64803f, 0x6d8846], PLOUGH = [0xb39d7e, 0xbba688, 0xa99374], CREST = [0xd8ccb2, 0xe0d6c0], CORN = [0xd0b264, 0xd8bc70, 0xc7a85b];
const CHALK = [0xeff0ec, 0xf4f4f0, 0xe9ebe8], FRESH = [0xf9f8f4], FOOT = [0xb7bcae, 0xa9b0a4], SOIL = [0x84694a, 0x907553, 0x775d42], FLINT = [0x8d8f92, 0x7c7f84, 0x9a9b9b], RUST = [0xd0a468, 0xc39250, 0xdab67e], DIM = [0xc9d2de, 0xbfc9d8], WORN = [0xb3ab74, 0xa7a069, 0x9d9562], TREAD = [0xe9e2cf, 0xded5bf, 0xefe9da];
const SHINGLE = [0xb9b4a8, 0xaaa59a, 0xc9c4b7], WEED = [0x4b4f44, 0x565848, 0x42463f, 0x5f5e4c], ROCK = [0x9a9a8c, 0x8a8b7f, 0xacab9b];

// How a down lies above the road: [m in from the hill's foot, m up], its smooth back and its steep side.
const BACK = [[0, 0], [40, 7], [100, 17], [180, 30], [280, 45], [430, 60], [630, 68], [950, 52]], SCARP = [[0, 0], [22, 5], [60, 27], [100, 52], [140, 67], [190, 75], [300, 80], [950, 58]];
const along = (L, d) => { let k = 1; while (k < L.length - 1 && L[k][0] < d) k++; return mix(L[k - 1][1], L[k][1], ease(-0.35, 1.35, (d - L[k - 1][0]) / (L[k][0] - L[k - 1][0])) * 0.35 + 0.65 * clamp((d - L[k - 1][0]) / (L[k][0] - L[k - 1][0]))); };

export function downland({ hash, ch, DS }) {
  const n2 = (name, x, y, sx, sy) => { const c = ch(name), u = x / sx, v = y / sy, a = Math.floor(u), b = Math.floor(v), s = ease(0, 1, u - a), t = ease(0, 1, v - b); return mix(mix(hash(c, a, b), hash(c, a + 1, b), s), mix(hash(c, a, b + 1), hash(c, a + 1, b + 1), s), t) * 2 - 1; };
  const n1 = (name, X, s) => n2(name, X, 0, s, 1);
  // A dry valley running down to the road: 0 … 1 at its middle.
  const COMBE = 170;
  const combe = (i, d) => { let v = 0; const q = Math.floor(i / COMBE); for (let k = q - 1; k <= q + 1; k++) { const h = (n) => hash(ch('combe'), k, n); if (h(0) > 0.75) continue; const x = (i - (k + 0.2 + 0.6 * h(1)) * COMBE) * DS - (h(2) - 0.5) * d * 0.5, w = 38 + 26 * h(3) + 0.2 * d; v = Math.max(v, (0.55 + 0.45 * h(4)) * (1 - ease(0, w, Math.abs(x)))); } return v; };
  const steep = (i) => ease(0.12, 0.42, n1('scarp', i, 260));
  const up = (i, d) => { const x = i * DS, s = steep(i); return (mix(along(BACK, d), along(SCARP, d), s) * (1 + 0.3 * n2('downBack', x, d * 0.7, 430, 420)) + 1.3 * n2('downRoll', x, d, 60, 50) * ease(6, 40, d)) * (1 - 0.6 * combe(i, d) * ease(4, 60, d) * (1 - ease(260, 460, d))); };
  // A ploughed or a sown field, here and there, on the smooth back: its number, or 0.
  const FIELD = 150;
  const sown = (i, o) => { const k = Math.floor(i / FIELD), h = (n) => hash(ch('downField'), k, n); if (h(0) > 0.42 || steep(i) > 0.05) return 0; const a = k * FIELD + 12 + 30 * h(1), b = a + 60 + 45 * h(2), lo = 62 + 30 * h(3), hi = lo + 70 + 90 * h(4); return i > a && i < b && o > lo && o < hi ? (h(5) < 0.55 ? 1 : 2) : 0; };
  function turf(i, side, o, flat, id, k = 0, om = o) { // (flat: 1 level … 0 upright; k: its row)
    const x = i * DS, h = (n) => hash(ch('turfBit'), id, n), pick = (L, v) => new THREE.Color(L[Math.floor(clamp(v, 0, 0.999) * L.length)]);
    if (flat < (side < 0 && o > 20 ? 0.4 : 0.62)) return pick(flat < 0.5 ? CHALK : CREST, h(0)).multiplyScalar(0.97 + 0.05 * h(1)); // (where it is too steep for turf the chalk shows)
    const f = side < 0 && flat > 0.93 ? sown(Math.floor(i / COL) * COL, om) : 0, stripe = Math.floor(i / COL) & 1;
    if (f) { const v = n2('plough', x, o, 40, 22); return (f === 1 && v > 0.3 ? pick(CREST, h(0)) : pick(f === 1 ? PLOUGH : CORN, 0.5 + 0.5 * v)).multiplyScalar((stripe ? 1.025 : 0.965) * (0.98 + 0.04 * h(1))); }
    const v = 0.6 * n2('turfDrift', x + o * 0.7, o, 120, 60) + 0.35 * n2('turfDrift2', x, o, 34, 20), low = side < 0 ? combe(i, Math.max(0, o - 20)) : 0;
    const c = low + 0.25 * v > 0.52 ? pick(DEEP, h(0)) : pick(TURF, 0.52 + 0.62 * v + 0.1 * (h(0) - 0.5));
    if (n2('hatch', x, o, 90, 46) > 0.28) c.multiplyScalar(stripe ? 0.93 : 1.035); // (brushed on, down the fall of the hill, in patches)
    if (flat < 0.9 && k & 1) c.multiplyScalar(0.92); // (sheep tracks along a steep side)
    return straw(c.multiplyScalar(0.98 + 0.04 * h(1)));
  }
  return { n1, n2, up, combe, steep, turf };
}

export function createChalk({ S, DS, HALF, VAL, SEA, OFFS, landPt, section, ravine, regionW, liftY, elevation, hash, ch, land, hillAt, clear }) {
  const { n1, n2, turf, steep } = land;
  const memo = (max, f) => { const m = new Cache(); return (k) => { let v = m.get(k); if (v === undefined) { if (m.size > max) m.clear(); m.set(k, v = f(k)); } return v; }; };
  const drop = (Y, z) => { const e = elevation(z), y = SEA + Y; return y >= e && e > SEA ? y - e : y <= SEA ? y : SEA + (Y * -SEA) / Math.max(1, e - SEA); }; // (what lift() will make Y of)
  const base = (i) => HALF + S(i).lay;
  const cell = memo(20000, (q) => { for (let n = 0; n <= CELL; n++) { const i = q * CELL + n; if (regionW(i, 'downs') < 0.999 || S(i).tun >= 0 || ravine(i) > 0) return false; } return true; });
  const own = (i) => cell(Math.floor(i / CELL));
  const free = memo(40000, (i) => { if (!own(i) || !own(i - 1)) return 0; let n = 1; while (n < HOLD && own(i + n) && own(i - 1 - n)) n++; return ease(0, HOLD, n); });
  const lerp = (f, X) => { const a = Math.floor(X + 1e-9), t = X - a; return t < 1e-6 ? f(a) : mix(f(a), f(a + 1), t); };
  const hold = (X) => lerp(free, X);
  const place = (X, o, y) => { const a = Math.floor(X + 1e-9), t = X - a, p = landPt(a, VAL, base(a) + o, 0); if (t > 1e-6) { const q = landPt(a + 1, VAL, base(a + 1) + o, 0); p[0] = mix(p[0], q[0], t); p[2] = mix(p[2], q[2], t); } p[1] = y === undefined ? 0 : drop(y, p[2]); return p; };
  const roadY = memo(40000, (i) => elevation(S(i).z) - SEA);
  const plain = memo(20000, (i) => section(i, VAL).map((q) => [q[0] - base(i), liftY(q[1], landPt(i, VAL, q[0], 0)[2]) - SEA]));
  const plainY = (i, o) => { const s = plain(i); let k = 1; while (k < s.length - 1 && s[k][0] < o) k++; return Math.max(0, mix(s[k - 1][1], s[k][1], clamp((o - s[k - 1][0]) / Math.max(1e-6, s[k][0] - s[k - 1][0])))); };

  // ---- the edge ----
  // Points of land, sharp-ended, with round bays between them that come in near the road: their number, middle and reach.
  const POINT = 190;
  const point = memo(3000, (k) => { const h = (n) => hash(ch('chalkPoint'), k, n); return { X: (k + 0.22 + 0.56 * h(0)) * POINT, w0: 40 + 32 * h(1), w1: 40 + 32 * h(2), out: 104 + 46 * h(3), high: -3.5 + 6 * h(4) }; });
  const cape = (X) => { let v = 0, best = null; const q = Math.floor(X / POINT); for (let k = q - 1; k <= q + 1; k++) { const p = point(k), t = 1 - Math.abs(X - p.X) / (X < p.X ? p.w0 : p.w1); if (t > v) { v = t; best = p; } } return [v, best]; };
  const wind = (X) => { const [t, p] = cape(X), near = 32 + 6 * n1('chalkBay', X, 70), o = t > 0 ? near + (p.out - near) * (0.75 * t ** 1.5 + 0.25 * ease(0, 0.5, t)) : near; return clamp(o + (6 * n1('chalkNick', X, 13) + 3.4 * n1('chalkNick2', X, 5)) * ease(0, 0.2, t + 0.12), 25, 150); }; // m out
  const lip = (X) => { const o = wind(X), [t, p] = cape(X), low = -15 - 4 * n1('chalkDip', X, 90), d = t > 0 ? mix(low, p.high, ease(0.15, 1, t)) : low; return { o, Y: Math.max(11, lerp(roadY, X) + d + 0.8 * n1('chalkRag', X, 6)) }; }; // (low in the bays: the next white face is seen across them)
  // The face: ribs a few metres wide with clefts between them, cut across by the beds; each bed of each rib stands out or lies
  // back by itself, so it ends in a ledge or hangs over. Slow buttresses (`rib`) carry all of it.
  const joint = (k) => (k + 0.84 * (hash(ch('chalkPan'), k) - 0.5)) * RIB;
  const ribAt = (X) => { let k = Math.floor(X / RIB); while (joint(k + 1) <= X) k++; while (joint(k) > X) k--; return k; };
  const BED = [0, 0.1, 0.25, 0.42, 0.6, 0.79, 1], FACE = 2 * (BED.length - 1) - 1; // (rows: a bed's top and its foot, close to the next one's top)
  const down = (X, r) => { if (r <= 0) return 0; if (r >= FACE) return 1; const n = (r + 1) >> 1; return BED[n] + 0.045 * n1(`chalkBed${n}`, X, 13) + 0.04 * n1(`chalkBedB${n}`, X, 2.1) + (r & 1 ? -0.012 : 0.008); }; // (0 at the top … 1 at the foot)
  const stand = (k, b) => { const h = (n) => hash(ch('chalkOut'), k, b, n), g = hash(ch('chalkSlab'), k >> 1, b); return 0.55 * (h(0) - 0.5) + (g < 0.13 ? -1.3 : g > 0.92 ? 0.7 : 0); }; // (some have come away two ribs wide)
  const cleft = (k, b) => (hash(ch('chalkGone'), k, b >> 1) < 0.38 ? 0.06 : 0.3 + 2.1 * hash(ch('chalkCleft'), k) ** 2 * (0.6 + 0.6 * hash(ch('chalkCleftB'), k, b))); // (many run only part of the way down)
  const sway = memo(60000, (key) => { const k = Math.floor(key / 16), r = key - k * 16; return r <= 0 ? 0 : sway(key - 1) * 0.94 + 0.34 * (hash(ch('chalkSway'), k, (r + 1) >> 1) - 0.5) * (r & 1 ? 1 : 0.15); }); // (and none of them runs straight: samples along the road)
  const slide = (X, r) => { const k = ribAt(X), a = X - joint(k), l = joint(k + 1) - joint(k), t = clamp((a - GULLY) / Math.max(0.05, l - 2 * GULLY)); return mix(sway(k * 16 + r), sway((k + 1) * 16 + r), t); };
  const rib = (X, b) => 3.1 * (1 - 2 * Math.abs(n1('chalkRib', X + 0.5 * n1('chalkRibLean', b, 3), 6.4)));
  const jut = (X, r) => {
    const b = r >> 1, k = ribAt(X), a = X - joint(k), z = joint(k + 1) - X, s = stand(k, b), deep = (q) => Math.min(stand(q - 1, b), stand(q, b)) - cleft(q, b);
    return 0.9 * rib(X, b) + (a < GULLY ? mix(deep(k), s, a / GULLY) : z < GULLY ? mix(deep(k + 1), s, z / GULLY) : s);
  };
  // A scar: where a piece has broken out lately and the rock shows ochre: how much, at X and u down the face.
  const SCAR = 74, scar = (X, u) => { let v = 0; const q = Math.floor(X / SCAR); for (let k = q - 1; k <= q + 1; k++) { const h = (n) => hash(ch('chalkScar'), k, n); if (h(0) > 0.42) continue; v = Math.max(v, 1 - Math.hypot((X - (k + 0.2 + 0.6 * h(1)) * SCAR) / (3 + 5 * h(2)), (u - 0.12 - 0.5 * h(3)) / (0.12 + 0.2 * h(4)))); } return v; };

  // Where some of it has come down: a cone of rubble against the foot.
  const FALL = 210;
  const fall = memo(3000, (k) => { const h = (n) => hash(ch('chalkFall'), k, n); return h(0) < 0.8 ? { X: (k + 0.15 + 0.7 * h(1)) * FALL, w: 5 + 11 * h(2), H: 3.5 + 8.5 * h(3) ** 1.5 } : null; });
  const cone = (X) => { let v = 0; const q = Math.floor(X / FALL); for (let k = q - 1; k <= q + 1; k++) { const f = fall(k); if (f) v = Math.max(v, f.H * (1 - Math.abs(X - f.X) / f.w) * (0.86 + 0.14 * n1('coneBump', X, 1.7))); } return v; };

  // ---- a column of points, from the verge to the water: [o, Y] ----
  const TOP = [0, 0.03, 0.065, 0.11, 0.165, 0.23, 0.305, 0.39, 0.485, 0.59, 0.7, 0.81, 0.91, 1], REST = 5, TOPS = TOP.length + 3, ROWS = TOPS + 1 + FACE + REST, LIP = TOPS - 1, TOE = LIP + 1 + FACE, PATH = TOP.length - 1; // (after TOP: the path's far side, the worn strip, the edge)
  const AT = [2.4, 4.2, 5.6, 7.2, 9.5, 12, 15, 17, 20, 24, 28, 34, 40, 40.05, 50, 62, 75]; // (where the land is somebody else's next: world.js's own rows)
  const PLAIN = [...AT, 75, ...Array.from({ length: FACE }, (_, r) => 75 + (20 * (r + 1)) / FACE), 95, 105, 112, 120, 120.05];
  const nickAt = (X) => { const k = ribAt(X); return Math.max(0, 1 - (X - joint(k)) / GULLY) * cleft(k, 0) + Math.max(0, 1 - (joint(k + 1) - X) / GULLY) * cleft(k + 1, 0); };
  const brink = memo(40000, (X) => lip(X).o + jut(X, 0) - 0.5 * nickAt(X)), safe = memo(20000, (q) => { let v = 1e9; for (let e = -4; e <= 4; e++) v = Math.min(v, brink((q + e) / 2)); for (let k = ribAt(q / 2 - 2); joint(k) < q / 2 + 2; k++) v = Math.min(v, brink(joint(k))); return v; }); // (the edge; and the furthest in that it comes within 4 m of there)
  const shelf = (X) => Math.max(1.5, (9 + 22 * cape(X)[0] + 13 * n1('chalkShelf', X, 26)) * (1 + 0.3 * n1('chalkShelf2', X, 3.1)) + 2.4 * n1('chalkShelf3', X, 1.3)); // how far the worn rock runs out from the foot, m
  function column(X) {
    const h = hold(X), P = [];
    if (h < 1) { const a = Math.floor(X + 1e-9), t = X - a; PLAIN.forEach((o) => P.push([o, t < 1e-6 ? plainY(a, o) : mix(plainY(a, o), plainY(a + 1, o), t)])); if (h <= 0) return P; }
    const L = lip(X), y0 = lerp((i) => plainY(i, 2.4), X), C = [], c = cone(X), foot = 1.4 + c, tall = L.Y - 0.5 - foot, nick = nickAt(X), e0 = brink(X), rim = Math.min(e0, lerp(safe, X * 2)), walk = 4 + 2.4 * n1('chalkWalk', X, 19), wide = 0.75 + 0.35 * n1('chalkWalkW', X, 7);
    const top = (o, t = clamp((o - 2.4) / (L.o - 2.4))) => C.push([o, mix(y0, L.Y, 0.55 * ease(-0.12, 0.9, t) + 0.45 * t - 0.55 * ease(-0.12, 0.9, 0) * (1 - t)) + 0.7 * n2('downLip', X * DS, o, 46, 30) * ease(5, 20, o) * (1 - ease(0.8, 1, t))]);
    for (const t of TOP) top(mix(2.4, rim - walk - wide, t)); top(rim - walk + wide); top(rim - 0.5 - 0.3 * n1('chalkWorn', X, 4)); const Y0 = L.Y - 0.55 * nick; C.push([e0, Y0]);
    C.push([e0 - 0.16, Y0 - 0.5]); // (the turf hangs a little over)
    for (let r = 1; r <= FACE; r++) { const u = down(X, r); C.push([L.o + jut(X, r) + tall * 0.17 * u + (r > 1 ? 0.9 : 0.35), L.Y - 0.5 - tall * u, slide(X, r)]); }
    const f = C[TOE][0], b = (5 + 4 * n1('chalkBeach', X, 24)) * (1 - 0.6 * cape(X)[0]), w = shelf(X), s0 = f + 5 + c * 1.9 + b;
    C.push([f + 1.2 + c * 1.1, 1.2 + c * 0.32], [f + 3.4 + c * 1.6 + b * 0.5, 0.85], [s0, 0.5], [s0 + w * (0.5 + 0.12 * n1('chalkPool', X, 2)), 0.42 + 0.22 * n1('chalkSlabY', X, 1.7)], [s0 + w, 0.03]);
    return h >= 1 ? C : C.map((p, k) => [mix(P[k][0], p[0], h), mix(P[k][1], p[1], h), (p[2] ?? 0) * h]);
  }
  const col = memo(20000, column); // (keyed by X: samples and the steps between panels)
  const pt = (X, k) => { const p = col(X)[k]; return place(X + (p[2] ?? 0), p[0], p[1]); };
  const edge = (i) => (own(i) && own(i - 1) ? base(i) + col(i)[ROWS - 1][0] : null);
  const ground = (i, o) => {
    if (o < 2.4 || !own(i)) return null; const C = col(i); if (o > C[ROWS - 1][0]) return null;
    let k = 1; while (k < ROWS - 1 && C[k][0] < o) k++; const a = C[k - 1], b = C[k]; return drop(mix(a[1], b[1], clamp((o - a[0]) / Math.max(1e-6, b[0] - a[0]))), landPt(i, VAL, base(i) + o, 0)[2]);
  };

  // ---- what stands there and is seen from far off ----
  // Of the points of land: one in every few has the striped lighthouse standing in the sea off it, another the old one on its top.
  const rank = memo(3000, (k) => { const X = Math.round(point(k).X); return own(X) && hold(X) > 0.95 ? 0.001 + hash(ch('chalkRank'), k) : null; });
  const isLow = (k, sg) => { const v = rank(k); if (v === null) return false; for (let q = k - 3; q <= k + 3; q++) { const w = q === k ? null : rank(q); if (w !== null && (w - v) * sg < 0) return false; } return true; };
  const role = memo(3000, (k) => { if (isLow(k, 1)) return 'sea'; if (!isLow(k, -1)) return null; for (let q = k - 2; q <= k + 2; q++) if (isLow(q, 1)) return null; return 'top'; }); // (never the two together)
  // On the downs behind: a windmill, a clump of beeches, a figure cut in the steep side. One to a length of SIGHT samples, in turn.
  const SIGHT = 330;
  const sight = memo(3000, (k) => { const h = (n) => hash(ch('downSight'), k, n), X = Math.round((k + 0.2 + 0.6 * h(0)) * SIGHT); if (!own(X) || hold(X) < 0.95) return null; const kind = steep(X) > 0.7 ? 'figure' : ((k % 2) + 2) % 2 ? 'mill' : 'clump'; let d = 85, best = -1; if (kind !== 'figure') for (let q = 36; q <= 170; q += 6) { const p = hillAt(X, q), y = p[1] - hillAt(X, 0)[1], v = (y + (kind === 'mill' ? 9 : 7)) / (q + 22) + 0.012 * hash(ch('sightSet'), k, q); if (v > best) { best = v; d = q; } } return { k, X, kind, d }; }); // (on the skyline, as the road sees it)
  const C = (hex, k = 1) => new THREE.Color(hex).multiplyScalar(k);
  // A round tower at (x, z), its foot at Y0: R [[radius, height] …], n-sided; hue(ring, side) → colour.
  function tower(T, x, z, Y0, R, n, hue, turn = 0) {
    const P = R.map(([w, y]) => Array.from({ length: n }, (_, q) => { const a = turn + (q / n) * 6.2832, zz = z + Math.sin(a) * w; return [x + Math.cos(a) * w, drop(Y0 + y, z), zz]; }));
    for (let k = 0; k + 1 < R.length; k++) { const m = [x, (P[k][0][1] + P[k + 1][0][1]) / 2 - (R[k][0] - R[k + 1][0]) * 0.4, z]; for (let q = 0; q < n; q++) { const f = (q + 1) % n; T.quad(P[k][q], P[k][f], P[k + 1][f], P[k + 1][q], hue(k, q), Math.abs(R[k][1] - R[k + 1][1]) < 0.02 ? [x, P[k][0][1] + (R[k][0] > R[k + 1][0] ? -5 : 5), z] : m, -1); } }
  }
  function rod(T, a, b, w, c) { // a square bar between two points in real metres [x, Y, z]
    const d = [0, 1, 2].map((q) => b[q] - a[q]), l = Math.hypot(...d) || 1, u = d.map((v) => v / l), s = Math.abs(u[1]) > 0.9 ? [1, 0, 0] : [u[2], 0, -u[0]], sl = Math.hypot(...s), e = s.map((v) => (v / sl) * w), f = [u[1] * e[2] - u[2] * e[1], u[2] * e[0] - u[0] * e[2], u[0] * e[1] - u[1] * e[0]];
    const at = (p, i, j) => { const q = [0, 1, 2].map((n) => p[n] + i * e[n] + j * f[n]); return [q[0], drop(q[1], q[2]), q[2]]; }, m = [0, 1, 2].map((n) => (a[n] + b[n]) / 2), M = [m[0], drop(m[1], m[2]), m[2]], S4 = [[-1, -1], [1, -1], [1, 1], [-1, 1]];
    for (let q = 0; q < 4; q++) { const [i, j] = S4[q], [g, h] = S4[(q + 1) % 4]; T.quad(at(a, i, j), at(a, g, h), at(b, g, h), at(b, i, j), c, M, -1); }
  }
  function seaLight(T, k) { // red and white, standing on the rocks off the point (design/zones/chalk-downs.md: 43 m)
    const X = point(k).X, o = Math.min(168, wind(X) + 34), p = place(X, o), W = 0xf2eee4, R = 0xb8382e, G = 0x8d8c84, N = 12;
    const rings = [[7.4, -1], [7.2, 1.4], [5.4, 1.6], [5.2, 6.5], [3.9, 6.7], [3.7, 14], [3.45, 14.01], [3.15, 24], [3.1, 24.01], [2.95, 33], [3.7, 33.6], [3.7, 34.3], [2.2, 34.32], [2.1, 37.4], [2.5, 37.6], [0.4, 40.2], [0.12, 42.2]], hue = [G, G, 0xa19f94, 0xb2afa2, W, W, R, R, W, W, 0xd9d4c8, 0xd9d4c8, 0x2f4450, R, R, R];
    tower(T, p[0], p[2], 0, rings, N, (r, q) => C(hue[r], 0.96 + 0.06 * hash(ch('lightTone'), r, q)));
    for (const [r, y] of [[2.98, 18.5], [3.1, 28.5], [3.75, 10.5]]) for (const a of [0.3, 3.4]) { const x = p[0] + Math.cos(a) * r, z = p[2] + Math.sin(a) * r; rod(T, [x, y, z], [x, y + 1.6, z], 0.42, C(0x3b4248)); }
    for (let q = 0; q < 26; q++) { const h = (n) => hash(ch('lightRock'), k * 32 + q, n), a = h(0) * 6.28, d = 7 + 13 * h(1), w = 0.8 + 2.2 * h(2) ** 2; tower(T, p[0] + Math.cos(a) * d, p[2] + Math.sin(a) * d, -0.6, [[w * 1.1, 0], [w * (0.8 + 0.3 * h(3)), 0.8 + 0.5 * w], [w * 0.4, 0.9 + 0.75 * w], [0.01, 0.92 + 0.75 * w]], 5, () => C(h(4) < 0.4 ? 0x77785f : 0xa9a690, 0.92 + 0.12 * h(5)), h(6) * 6); }
  }
  // The lamps lit after dark, one group each, at their real heights: the lens and two beams going round (not for the land's mesh: world.js).
  const lamps = (i0, i1) => { const out = []; for (let k = Math.floor(i0 / POINT) - 1; k <= Math.floor(i1 / POINT); k++) { const X = point(k).X, w = role(k); if (w !== 'sea' || X < i0 || X >= i1) continue; const p = place(X, Math.min(168, wind(X) + 34)); out.push([p[0], SEA + 35.9, p[2], hash(ch('lampTurn'), k) * 6.283]); } return out; };
  function topLight(T, k) { // an old, short one of grey granite near the edge, a low house beside it
    const X = point(k).X - 3, o = lip(X).o * 0.6, q = place(X, o), Y0 = liftY(ground(Math.round(X), o) ?? 0, q[2]) - SEA - 0.4, N = 12, g = (r, s) => C([0xb3aea2, 0xa7a297, 0xbdb8ab][Math.floor(hash(ch('oldLight'), r * 16 + s) * 3)]);
    tower(T, q[0], q[2], Y0, [[4.3, -1.5], [4.2, 0.6], [3.9, 0.62], [3.75, 3.6], [3.6, 6.6], [3.5, 9.4], [4.1, 9.8], [4.1, 10.5], [2.5, 10.52], [2.4, 12.8], [2.8, 13], [0.3, 14.7], [0.1, 15.6]], N, (r, s) => (r === 8 ? C(0x3a4e58) : r > 8 ? C(0x5c6468) : r > 5 ? C(0xe9e4d8) : g(r, s)));
    const x0 = q[0] - 8.6, W = 4.4, D2 = 3.4, H = 3.6, v = (x, y, z) => [x0 + x, drop(Y0 + y, q[2]), q[2] + z], wall = C(0xece7da), roof = C(0x6b7176), M = v(0, 1, 0);
    for (const s of [-1, 1]) { T.quad(v(-W, -1.5, s * D2), v(W, -1.5, s * D2), v(W, H, s * D2), v(-W, H, s * D2), wall, M, -1); T.quad(v(-W - 0.3, H - 0.15, s * (D2 + 0.35)), v(W + 0.3, H - 0.15, s * (D2 + 0.35)), v(W + 0.3, H + 2.7, 0), v(-W - 0.3, H + 2.7, 0), roof, M, -1); T.quad(v(s * W, -1.5, -D2), v(s * W, -1.5, D2), v(s * W, H, D2), v(s * W, H, -D2), wall, M, -1); T.tri(v(s * W, H, -D2), v(s * W, H, D2), v(s * W, H + 2.6, 0), wall, M, -1); for (const x of [-2.6, 0, 2.6]) T.quad(v(x - 0.45, 1, s * (D2 + 0.03)), v(x + 0.45, 1, s * (D2 + 0.03)), v(x + 0.45, 2.4, s * (D2 + 0.03)), v(x - 0.45, 2.4, s * (D2 + 0.03)), C(0x3b4a54), M, -1); }
  }
  function mill(T, s) { // a smock mill: brick below, eight white-boarded sides above, a boat-shaped cap, four sails to the sea wind
    const p = hillAt(s.X, s.d), h = (n) => hash(ch('millBit'), s.k, n), Y0 = liftY(p[1], p[2]) - SEA - 0.3, black = h(0) < 0.3, body = black ? 0x34373a : 0xf0ece0, rings = [[3.7, -1.5], [3.55, 2.6], [3.75, 2.62], [3.75, 2.8], [3.2, 2.82]]; for (let q = 1; q <= 6; q++) rings.push([3.2 - 0.2 * q, 2.8 + 1.4 * q]);
    tower(T, p[0], p[2], Y0, rings, 8, (r, q) => (r < 1 ? C(0xa4553c, 0.93 + 0.12 * hash(ch('millBrick'), q)) : r < 4 ? C(0xe9e4d6) : C(body, (r & 1 ? 0.95 : 1) * (0.97 + 0.05 * hash(ch('millTone'), r, q)))), 0.39);
    const turn = 0.5 * (h(1) - 0.5), f = [Math.cos(turn), Math.sin(turn)], g = [-f[1], f[0]], at = (a, y, b) => [p[0] + f[0] * a + g[0] * b, Y0 + y, p[2] + f[1] * a + g[1] * b], v = (a, y, b) => { const q = at(a, y, b); return [q[0], drop(q[1], p[2]), q[2]]; }, M = v(0, 11.6, 0);
    const cap = [[-2.7, 0.5, 13.2], [-1.4, 1.9, 14.1], [0.4, 2.15, 14.3], [2, 1.7, 13.8], [3, 0.7, 13]]; for (let q = 0; q + 1 < cap.length; q++) { const [a, w, y] = cap[q], [a2, w2, y2] = cap[q + 1]; for (const e of [-1, 1]) { T.quad(v(a, 11.1, e * w), v(a2, 11.1, e * w2), v(a2, 12.3, e * w2 * 0.92), v(a, 12.3, e * w * 0.92), C(body, 1.0), M, -1); T.quad(v(a, 12.3, e * w * 0.92), v(a2, 12.3, e * w2 * 0.92), v(a2, y2, 0), v(a, y, 0), C(black ? 0x3d4144 : 0xdcd7c9), M, -1); } }
    T.quad(v(3, 11.1, -0.7), v(3, 11.1, 0.7), v(3, 12.3, 0.64), v(3, 12.3, -0.64), C(body), M, -1); T.tri(v(3, 12.3, -0.64), v(3, 12.3, 0.64), v(3, 13, 0), C(body), M, -1);
    const hub = [4.1, 12.4], spin = h(2) * 1.57; rod(T, at(2.4, 12.3, 0), at(hub[0] + 0.3, hub[1], 0), 0.3, C(0x4a4a48));
    for (let q = 0; q < 4; q++) { // (each: a stock, a lattice of bars on its trailing side)
      const a = spin + q * 1.5708, c = Math.cos(a), d = Math.sin(a), P = (l, w, e = 0) => at(hub[0] + e, hub[1] + d * l + c * w, c * l - d * w), white = C(0xf4f1e8); rod(T, P(0, 0), P(8.7, 0), 0.13, white);
      rod(T, P(1.6, 1.85, 0.12), P(8.6, 1.85, 0.12), 0.06, white); for (let n = 0; n < 9; n++) { const l = 1.6 + n * 0.875; rod(T, P(l, -0.35), P(l, 1.85, 0.12), 0.06, white); } rod(T, P(1.6, 0.92, 0.06), P(8.6, 0.92, 0.06), 0.045, white);
    }
    for (const [a, y] of [[0, 4.6], [0, 7.6], [0, 0.2]]) { const wd = y < 1 ? 0.55 : 0.36, x = 3.35 - (y > 1 ? 0.143 * (y - 2.8) : -0.12), hgt = y < 1 ? 2.1 : 1.1; T.quad(v(x, y, -wd), v(x, y, wd), v(x - 0.1, y + hgt, wd), v(x - 0.1, y + hgt, -wd), C(0x39434a), M, -1); }
  }
  // Cut in the turf of the steep side: a running hare, in strokes of white. [along, up], ending at each null; about 60 m long.
  const HARE = [[[-24, 4], [-15, 13], [-3, 17], [9, 15], [18, 18], [25, 20]], [[25, 20], [30, 17], [28, 12.5], [20, 11]], [[23, 20], [16, 28], [11, 30]], [[26, 21], [22, 30], [19, 34]], [[-24, 4], [-19, 0], [-8, 5], [6, 6], [20, 11]], [[-22, 3], [-33, -2], [-41, -8]], [[-17, 1], [-25, -7], [-35, -11]], [[16, 9], [27, 3], [36, 2]], [[12, 7], [20, -1], [30, -4]], [[-24, 5], [-28, 8]]];
  function figure(T, s) {
    const flip = hash(ch('hareWay'), s.k) < 0.5 ? -1 : 1, on = (u, v) => { const p = hillAt(s.X + (flip * u) / DS, 76 + v * 1.15); return [p[0], drop(liftY(p[1], p[2]) - SEA + 0.22, p[2]), p[2]]; };
    HARE.forEach((L, n) => { for (let q = 0; q + 1 < L.length; q++) { const [a, b] = [L[q], L[q + 1]], l = Math.hypot(b[0] - a[0], b[1] - a[1]), N = Math.ceil(l / 2.2), nx = -(b[1] - a[1]) / l, ny = (b[0] - a[0]) / l, w = n === 0 ? 1.5 : 1.15, P = (t, e) => { const taper = (n > 4 && q === L.length - 2 ? 1 - 0.65 * t : 1) * w * e; return on(mix(a[0], b[0], t) + nx * taper, mix(a[1], b[1], t) + ny * taper); }; for (let k = 0; k < N; k++) T.quad(P(k / N, -1), P((k + 1) / N, -1), P((k + 1) / N, 1), P(k / N, 1), C(0xf3efe3, 0.97 + 0.04 * hash(ch('hareTone'), n * 8 + q, k))); } });
  }

  // A chalk path trodden up the down: from the road's fence slantwise to the brow, worn wide where it is steep.
  const TRACK = 210, track = memo(3000, (k) => { const h = (n) => hash(ch('downTrack'), k, n), X = Math.round((k + 0.2 + 0.6 * h(0)) * TRACK), run = (h(1) < 0.5 ? -1 : 1) * (50 + 60 * h(2)); return h(3) < 0.8 && own(X) && own(Math.round(X + run)) && hold(X) > 0.95 && hold(Math.round(X + run)) > 0.95 ? { k, X, run, up: 120 + 90 * h(4) } : null; });
  function path(T, s) {
    const N = 60, P = []; for (let q = 0; q <= N; q++) { const t = q / N, d = 1 + s.up * t, i = s.X + s.run * (0.75 * t + 0.25 * t * t) + 9 * n1('trackBend', s.k * 40 + t * 5, 1); P.push([i, d]); }
    const at = (i, d) => { const p = hillAt(i, d); return [p[0], drop(liftY(p[1], p[2]) - SEA + 0.16, p[2]), p[2]]; };
    for (let q = 0; q < N; q++) { const [a, b] = [P[q], P[q + 1]], di = (b[0] - a[0]) * DS, dd = b[1] - a[1], l = Math.hypot(di, dd), v = n1('trackBare', s.k * 90 + q, 6); { const p = hillAt(a[0], a[1]); if (v < -0.8 || (clear && !clear(a[0], -VAL, p[0], p[2], 3))) continue; } const w = (0.5 + 0.35 * n1('trackWide', s.k * 90 + q, 4) + (v > 0.4 ? 0.5 : 0)), w2 = (0.5 + 0.35 * n1('trackWide', s.k * 90 + q + 1, 4) + (n1('trackBare', s.k * 90 + q + 1, 6) > 0.4 ? 0.5 : 0)), nx = -dd / l / DS, nd = di / l; T.quad(at(a[0] - nx * w, a[1] - nd * w), at(b[0] - nx * w2, b[1] - nd * w2), at(b[0] + nx * w2, b[1] + nd * w2), at(a[0] + nx * w, a[1] + nd * w), v > -0.42 ? tint(TREAD, s.k * 99 + q, 21, 0.07) : straw(tint(WORN, s.k * 99 + q, 21))); }
  }
  // ---- the build ----
  // A piece of the face, always wound one way: some of it hangs over, and T.tri would turn that to look up (and leave a hole).
  function face(T, a, b, c, d, k1, k2 = k1) { T.p.push(...a, ...c, ...b, ...a, ...d, ...c); for (const k of [k1, k1, k1, k2, k2, k2]) T.c.push(k.r, k.g, k.b); }
  function roof(T, q, Y, w, turn, c) { const y = drop(Y, q[2]), P = Array.from({ length: 5 }, (_, n) => { const a = turn + (n / 5) * 6.2832; return [q[0] + Math.cos(a) * w, y, q[2] + Math.sin(a) * w]; }); for (let n = 1; n < 4; n++) T.tri(P[0], P[n], P[n + 1], c); }
  function zip(T, P, Q, hue) { let a = 0, b = 0; while (a < P.length - 1 || b < Q.length - 1) { const go = b >= Q.length - 1 || (a < P.length - 1 && P[a + 1][0] + P[a][0] <= Q[b + 1][0] + Q[b][0]), t = go ? [P[a], P[a + 1], Q[b]] : [P[a], Q[b + 1], Q[b]]; T.tri(t[0][1], t[1][1], t[2][1], hue(...t, (t[0][0] + t[1][0] + t[2][0]) / 3, go)); if (go) a++; else b++; } }
  const real = (p) => liftY(p[1], p[2]);
  const flatOf = (a, b, c) => { const ux = b[0] - a[0], uy = real(b) - real(a), uz = b[2] - a[2], vx = c[0] - a[0], vy = real(c) - real(a), vz = c[2] - a[2], nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nz = ux * vy - uy * vx; return Math.abs(ny) / (Math.hypot(nx, ny, nz) || 1); };
  const tint = (L, a, b, by = 0.05) => new THREE.Color(L[Math.floor(hash(ch('chalkHue'), a, b) * L.length)]).multiplyScalar(1 - by / 2 + by * hash(ch('chalkTone'), a, b));
  function* build(i0, i1, T) {
    for (let i = i0; i < i1; i += CELL) {
      if (!own(i)) continue;
      const X = [i, i + CELL]; // the face's own columns: the cell's ends, each cleft and both its shoulders
      for (let k = Math.floor(i / RIB) - 2; k <= (i + CELL) / RIB + 2; k++) for (const s of [-GULLY, 0, GULLY]) { const x = joint(k) + s; if (x > i + 0.03 && x < i + CELL - 0.03) X.push(x); }
      X.sort((a, b) => a - b);
      const line = (k, L) => L.map((x) => [x, pt(x, k)]), grid = [i, i + COL, i + CELL], every = Array.from({ length: CELL + 1 }, (_, q) => i + q);
      for (let k = 0; k < LIP; k++) { const oa = col(i + COL)[k][0], ob = col(i + COL)[k + 1][0]; zip(T, line(k, k === 0 ? every : grid), line(k + 1, k + 1 === LIP ? X : grid), (a, b, c, m, near) => {
        const id = Math.round(m * 6) * 40 + k + 7e6, o = mix(oa, ob, near ? 0.33 : 0.67), g = turf(m, VAL, o, flatOf(a[1], b[1], c[1]), id, k); if (k < PATH - 1 || hold(m) < 0.6) return g;
        const v = n1('chalkTread', m, 13); // (worn: the path along the edge, bare chalk or trodden grass; and the last strip before the drop)
        return k === PATH ? (v > -0.3 ? tint(TREAD, id, 11) : straw(tint(WORN, id, 11))) : k === LIP - 1 ? (hash(ch('chalkBite'), id) < 0.2 ? tint(CREST, id, 12) : straw(tint(WORN, id, 12, 0.12))) : n1('chalkDry', m, 9) > (k === LIP - 2 ? -0.35 : 0.35) ? straw(g.lerp(tint(WORN, id, 13), 0.6)) : g;
      }); }
      for (let n = 0; n < X.length - 1; n++) {
        const a = X[n], b = X[n + 1], m = (a + b) / 2, k = ribAt(m), gully = Math.min(m - joint(k), joint(k + 1) - m) < GULLY, A = col(a), B = col(b), on = hold(m) > 0.5;
        const fresh = hash(ch('chalkNew'), k >> 1) < 0.2, key = Math.round(m * 9);
        for (let r = LIP; r < ROWS - 1; r++) {
          const y = (A[r][1] + B[r][1] + A[r + 1][1] + B[r + 1][1]) / 4, q = r - LIP - 1, u = down(m, q), P4 = [pt(a, r), pt(a, r + 1), pt(b, r + 1), pt(b, r)]; let c, d;
          if (r === LIP) c = tint(SOIL, k, 1, 0.12);
          else if (r < TOE) {
            const ledge = q & 1, over = (A[r + 1][0] + B[r + 1][0] - A[r][0] - B[r][0]) / 2, s = scar(m, u);
            c = tint(fresh ? FRESH : CHALK, k * 8 + (q >> 1), 2, 0.05); if (gully) c.lerp(tint(DIM, k, 3), 0.25);
            if (ledge && over < -0.35) c = tint(DIM, k, 4).multiplyScalar(0.86); // (under a bed that hangs over)
            d = c.clone(); if (s > 0) { c.lerp(tint(RUST, key, r), Math.min(0.8, 1.7 * s * (0.4 + hash(ch('chalkStain'), key, r)))); d.lerp(tint(RUST, key, r + 40), Math.min(0.8, 1.7 * s * (0.4 + hash(ch('chalkStain'), key, r + 40)))); } else if (q === 0) { c.lerp(tint(hash(ch('chalkTop'), k) < 0.12 ? WORN : CREST, k, 6), 0.55); d.lerp(tint(CREST, k, 6), 0.25); } else d.multiplyScalar(0.985); // (weathered under the turf)
            if (y < 4.5) for (const e of [c, d]) e.lerp(tint(FOOT, k, 7), 0.75 * (1 - y / 4.5));
          } else if (r === TOE) c = cone(m) > 0.4 ? tint(CHALK, key, 5, 0.14) : tint(SHINGLE, key, 6, 0.1); else if (r === TOE + 1) c = tint(cone(m) > 0.8 ? CREST : SHINGLE, key, 7, 0.08);
          else if (r === TOE + 2) { c = tint(SHINGLE, key, 8, 0.1).multiplyScalar(0.86); }
          else { const v = (e) => n2('chalkWeed', m * DS, r * 9 + e, 7, 6), P = (e) => (v(e) > 0.12 ? tint(ROCK, key, r + e, 0.12) : tint(WEED, key, r + e, 0.14)); c = P(0); d = P(4); }
          if (!on && r > LIP) { c = tint(y < 1.5 ? ROCK : CHALK, k, 9, 0.08); d = undefined; }
          if (hash(ch('chalkCut'), key, r) < 0.5) face(T, P4[0], P4[1], P4[2], P4[3], c, d ?? c); else face(T, P4[1], P4[2], P4[3], P4[0], c, d ?? c);
        }
      }
      // flints: nodules in rows along the beds, a few on each rib, most rows broken off
      if (hold(i + 2) > 0.6) for (let k = ribAt(i); joint(k) < i + CELL; k++) {
        const a = joint(k) + GULLY, b = joint(k + 1) - GULLY; if (a < i || a >= i + CELL || b - a < 0.4 || hold(b) < 0.6) continue; const A = col(a), B = col(b), topY = Math.min(A[LIP + 2][1], B[LIP + 2][1]), low = Math.max(A[TOE][1], B[TOE][1]) + 1.5; let q = 0;
        const on = (C, yy) => { let r = LIP + 2; while (r < TOE && C[r][1] > yy) r++; const p = C[r - 1], s = C[r], t = clamp((p[1] - yy) / Math.max(1e-6, p[1] - s[1])); return [mix(p[0], s[0], t), yy, r, mix(p[2] ?? 0, s[2] ?? 0, t)]; };
        for (let y = 3; y < 95; y += 2.6 + 2.8 * hash(ch('flintGap'), q), q++) {
          const main = hash(ch('flintBed'), q) < 0.3; if (hash(ch('flintAt'), q, k >> 1) > (main ? 0.85 : 0.3)) continue; const Y = y + 1.3 * n1('flintDip', a, 60); if (Y > topY - 0.8 || Y < low) continue;
          for (let e = 0; e < 3; e++) {
            const h = (n) => hash(ch('flintBit'), k * 128 + q, e * 8 + n), t = (e + 0.15 + 0.4 * h(0)) / 3, w = (main ? 0.1 : 0.06) + 0.13 * h(1), g = (main ? 0.15 : 0.1) + 0.1 * h(2), dy = 0.2 * (h(3) - 0.5); if (h(4) > (main ? 0.85 : 0.6)) continue;
            const at = (tt, yy) => { const p = on(A, yy), z = on(B, yy); return p[2] === z[2] && !((p[2] - LIP - 1) & 1 ^ 1) ? place(mix(a, b, tt) + mix(p[3], z[3], tt), mix(p[0], z[0], tt) + 0.1, yy) : null; }, Q = [at(t, Y + dy + g), at(t - 0.02, Y + dy), at(t + w, Y + dy - 0.05), at(t + w * 0.9, Y + dy + g * 0.8)]; if (Q.some((p) => !p)) continue;
            face(T, ...Q, tint(FLINT, k * 64 + q, e, 0.14));
          }
        }
      }
      // what lies at the foot: white blocks fresh from the face, brown weedy ones out on the rock
      if (hold(i + 2) > 0.6) for (let e = 0; e < 9; e++) {
        const h = (n) => hash(ch('chalkBlock'), i * 16 + e, n), x = i + CELL * h(0), a = Math.floor(x), C = col(a), D = col(a + 1), t = x - a, near = h(1) < 0.45 || cone(x) > 1, r = near ? TOE + (h(2) < 0.5 ? 0 : 1) : TOE + 3, v = h(3), p = [0, 1].map((n) => mix(mix(C[r][n], D[r][n], t), mix(C[r + 1][n], D[r + 1][n], t), v)), w = (near ? 0.35 : 0.3) + (near ? 0.9 : 0.8) * h(4) ** 2.2, q = place(x, p[0], p[1]), c = near ? tint(CHALK, i + e, 14, 0.12) : tint(h(5) < 0.4 ? ROCK : WEED, i + e, 14, 0.12);
        tower(T, q[0], q[2], p[1] - 0.2, [[w * 1.05, 0], [w * (0.75 + 0.3 * h(6)), 0.2 + 0.7 * w], [w * 0.3, 0.25 + w]], 5, (n, m) => c.clone().multiplyScalar(n ? 1.05 : 0.88 + 0.1 * h(8 + m)), h(7) * 6); roof(T, q, p[1] - 0.2 + 0.25 + w, w * 0.3, h(7) * 6, c);
      }
      if ((i / CELL) % 4 === 3) yield;
    }
    for (let k = Math.floor(i0 / POINT) - 1; k <= Math.floor(i1 / POINT); k++) { const X = point(k).X, w = role(k); if (w && X >= i0 && X < i1) (w === 'sea' ? seaLight : topLight)(T, k); }
    for (let k = Math.floor(i0 / SIGHT) - 1; k <= Math.floor(i1 / SIGHT); k++) { const s = sight(k); if (s && s.X >= i0 && s.X < i1 && s.kind !== 'clump') (s.kind === 'mill' ? mill : figure)(T, s); }
    for (let k = Math.floor(i0 / TRACK) - 1; k <= Math.floor(i1 / TRACK); k++) { const s = track(k); if (s && s.X >= i0 && s.X < i1) path(T, s); }
  }
  // The milk in the sea: a band of water off the foot, white with chalk, then green (surf.js, the sheet's fourth kind).
  // (Its first row lies under the beach: between two samples the cliff can step back some metres from the line the others are on.)
  function milk(i0, i1, out) {
    const row = (i) => { const e = edge(i); if (e === null) return null; const w = (96 + 46 * n1('chalkMilk', i, 40)) * hold(i); return [-7, -2, 0.34 * w, 0.68 * w, w].map((d) => landPt(i, VAL, e + d, SEA + 0.115)); };
    let A = row(i0); for (let i = i0; i < i1; i++) { const B = row(i + 1); if (A && B) for (let n = 0; n < 4; n++) for (const [p, m, j] of [[A[n], n, i], [B[n], n, i + 1], [B[n + 1], n + 1, i + 1], [A[n], n, i], [B[n + 1], n + 1, i + 1], [A[n + 1], n + 1, i]]) { out.p.push(...p); out.k.push(4, Math.max(0, m - 1) / 3, 0, j * DS); out.g.push(0, 0, 0); } A = B; }
  }
  const marks = (a, b) => { const out = []; for (let k = Math.floor(a / TRACK); k * TRACK < b; k++) { const s = track(k); if (s) out.push({ track: s.X * DS, to: Math.round((s.X + s.run) * DS), up: Math.round(s.up) }); } for (let k = Math.floor(a / POINT); k * POINT < b; k++) if (role(k)) out.push({ m: Math.round(point(k).X * DS), light: role(k) }); for (let k = Math.floor(a / SIGHT); k * SIGHT < b; k++) { const s = sight(k); if (s) out.push({ m: s.X * DS, sight: s.kind }); } for (let X = a; X < b; X += 25) if (own(X)) { const L = lip(X); out.push({ m: X * DS, out: Math.round(L.o), high: Math.round(L.Y) }); } for (let k = Math.floor(a / FALL); k * FALL < b; k++) { const f = fall(k); if (f && own(Math.floor(f.X))) out.push({ fall: Math.round(f.X * DS), wide: Math.round(f.w * 2 * DS), H: +f.H.toFixed(1) }); } return out; };
  const spot = (i, o) => { const a = Math.floor(i), t = i - a, C = col(a); let y = ground(a, o), p = place(i, o); if (y === null) return null; if (t > 0.01) y = mix(y, ground(a + 1, o) ?? y, t); p[1] = y; return p; };
  return { hollow: land.combe, steep, own, ground, edge, lip, spot, lamps, sight, wide: (i) => (own(i) ? col(i)[LIP][0] : 0), SIGHT, build, milk, marks };
}
