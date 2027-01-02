import * as THREE from 'three';
import { crownFacets } from './mountain.js';
import { Cache } from './memory.js';
import { ROCK as RED } from './redcoast.js';
import { LIME } from './perche.js';

// The tunnels (upgrade items 29 to 35; design/zones/tunnel-*.md, gritstone-portal.md), each whole, from the chunk it begins in.
//
//   hill     a spur of the mountain that was there before the road: it climbs away from each mouth, joins the mountain on one
//            side, runs down to the sea on the other, and is wooded (England: grass, crag, a dry stone wall over it)
//   portal   a wall with an outline of its own set into that hill. Japan: a concrete wall whose ends go into the rock or are cut
//            off and held by a wing wall; a round concrete arch; an old stone one. England: gritstone, with band and parapet
//   inside   a true arch in pours of ten metres, a band of panels, a kerb; lamps high on the curve, their light in one wash;
//            a pair of jet fans; red boxes and phones in the wall. Old ones and England's: stone, and (England) lamps down the middle
//
//   const tunnels = createTunnels({ … });
//   tunnels.build(n, { land, bore, lamps, kit, wash, signs })   → { leaves: { pos, rgb }, meshes, own }
//   tunnels.lights(j)       where the lamps of sample j really light from: [{ o, y }]
//   tunnels.marks()         what is where
//
// o: m across from the road's middle, + toward the sea; y: up; u: m along from the tunnel's first sample. All from hash().

const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x)), mix = (a, b, t) => a + (b - a) * t, ease = (a, b, x) => { const t = clamp((x - a) / (b - a)); return t * t * (3 - 2 * t); };
const CY = 1.4; // the arch's centre; its radius is the barrier line
const FLOOR = [0x36512d, 0x3b5830, 0x324a2b], LEAF = [0x3f6b35, 0x4d7a3a, 0x3a6433, 0x5a8540, 0x46703a, 0x55803c, 0x688f45], CEDAR = [0x2c5240, 0x2f5a45, 0x294a3a, 0x315643], CHERRY = [0xf7c3d6, 0xf2a9c4];
const MEADOW = [0x5f8440, 0x668b44, 0x587c3c], ROCK = [0x75664f, 0x6b5c47, 0x80705a, 0x645743], MOOR = [0x6f9a45, 0x67913f, 0x76994a, 0x7d8f49], HEATHER = [0x6d5560, 0x75605a];
const WALL = [0xc2beb3, 0xbcb8ad, 0xc8c4b9, 0xb7b3a8], RUN = [0x8e8a80, 0x99958b], COPE = 0x8b877e, LIP = 0xd8d4c8, JOINT = 0x3f3d39;
const STONE = {
  grit: { block: [0x978a72, 0xa39677, 0x887b64, 0x7d715c, 0xaa9675, 0x8e8169, 0x736852], ring: [0xa39a88, 0xaba28e, 0x989080, 0xb0a792], cope: [0x8b8778, 0x959080], soot: 0x413a31 },
  gray: { block: [0x86847c, 0x929087, 0x78766e, 0x6b6962, 0x9a978d, 0x7f7d75], ring: [0xa5a297, 0xada99e, 0x9b988d], cope: [0x8f8c82, 0x85827a], soot: 0x3f3e3a },
};

let shapes = null;
function makeShapes() {
  let seed = 11;
  const R = () => { const v = Math.sin(seed++ * 91.7) * 43758.5453; return v - Math.floor(v); }, crown = (...a) => crownFacets(R, ...a, false), many = (n, f) => Array.from({ length: n }, f);
  return {
    round: many(8, () => crown(7, [[0.78, -0.55, 0.7], [1.05, 0.05, 0.9], [0.66, 0.62, 1.1]], 0.92, 0.3)),
    far: many(8, () => crown(6, [[0.95, -0.3, 0.8], [0.72, 0.5, 1.08]], 0.9, 0.3)),
    cedar: many(6, () => [...crown(6, [[1, 0, 0.78]], 1.75, 0.3), ...crown(5, [[0.7, 1.05, 1.02]], 2.75, 0.3)]),
  };
}

// ---- the lit signs, all on one picture ----
const CELL = { door: [2, 2, 150, 280], phone: [160, 2, 150, 280], hydrant: [318, 2, 192, 150], strip: [318, 160, 60, 150], exit: [2, 300, 300, 100] };
function drawSigns(g) {
  const jp = '"Yu Gothic", "Hiragino Sans", "Meiryo", sans-serif', text = (t, x, y, s, c, w = 900) => { g.fillStyle = c; g.font = `${w} ${s}px ${jp}`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(t, x, y); };
  const box = (x, y, w, h, c) => { g.fillStyle = c; g.fillRect(x, y, w, h); };
  g.fillStyle = '#1b1918'; g.fillRect(0, 0, 512, 512);
  // the red door: two leaves, three white tiles low on the left, the plate, the button
  box(2, 2, 150, 280, '#b3240f'); box(2, 2, 150, 10, '#7a160a'); box(75, 12, 4, 270, '#6e1409'); box(2, 268, 150, 14, '#7d1a0c');
  ['消', '火', '器'].forEach((t, k) => { box(20, 120 + k * 46, 40, 40, '#f3e6cf'); text(t, 40, 141 + k * 46, 31, '#a5200e'); });
  box(90, 130, 48, 66, '#efe2ca'); for (let k = 0; k < 4; k++) box(95, 138 + k * 14, 38, 5, '#7c6a58');
  g.fillStyle = '#2b2320'; g.beginPath(); g.arc(114, 68, 17, 0, 7); g.fill(); g.fillStyle = '#e8d8bd'; g.beginPath(); g.arc(114, 68, 10, 0, 7); g.fill();
  // the phone's grey door: its lit strip, the green sign with the handset
  box(160, 2, 150, 280, '#a5997f'); box(160, 2, 150, 8, '#6e6757'); box(172, 20, 126, 40, '#f4fff2'); text('非常電話', 235, 41, 27, '#0f6a48');
  box(172, 74, 126, 126, '#0f6a48'); box(190, 92, 90, 66, '#f4fff2'); g.strokeStyle = '#10201a'; g.lineWidth = 13; g.lineCap = 'round'; g.beginPath(); g.arc(235, 152, 34, Math.PI * 1.17, Math.PI * 1.83); g.stroke(); text('SOS', 235, 180, 28, '#f4fff2'); box(290, 216, 9, 30, '#4d473c');
  // the hydrant's: wide, three tiles across the top
  box(318, 2, 192, 150, '#b3240f'); box(318, 2, 192, 7, '#7a160a'); box(412, 60, 4, 92, '#6e1409'); ['消', '火', '栓'].forEach((t, k) => { box(334 + k * 56, 16, 44, 40, '#f3e6cf'); text(t, 356 + k * 56, 37, 31, '#a5200e'); }); box(330, 78, 64, 50, '#9d1e0c'); box(430, 78, 64, 50, '#9d1e0c');
  // the green sign that sticks out over the phone
  box(318, 160, 60, 150, '#0f6a48'); box(324, 166, 48, 48, '#f4fff2'); g.lineWidth = 8; g.beginPath(); g.arc(348, 206, 17, Math.PI * 1.17, Math.PI * 1.83); g.stroke(); ['電', '話'].forEach((t, k) => text(t, 348, 238 + k * 42, 34, '#f4fff2'));
  // which way out: the running figure, an arrow each way
  box(2, 300, 300, 100, '#eefbea'); box(108, 306, 88, 88, '#0f7a4e'); g.strokeStyle = '#eefbea'; g.lineWidth = 9; g.lineJoin = 'round';
  g.fillStyle = '#eefbea'; g.beginPath(); g.arc(160, 322, 8, 0, 7); g.fill(); g.beginPath(); g.moveTo(154, 336); g.lineTo(145, 358); g.lineTo(158, 370); g.lineTo(152, 386); g.moveTo(145, 358); g.lineTo(136, 372); g.lineTo(122, 372); g.moveTo(154, 338); g.lineTo(170, 350); g.lineTo(180, 344); g.moveTo(152, 338); g.lineTo(136, 342); g.lineTo(130, 354); g.stroke();
  g.fillStyle = '#0f7a4e'; for (const s of [-1, 1]) { const x = 152 + s * 98; g.beginPath(); g.moveTo(x + s * 38, 350); g.lineTo(x + s * 6, 324); g.lineTo(x + s * 6, 340); g.lineTo(x - s * 34, 340); g.lineTo(x - s * 34, 360); g.lineTo(x + s * 6, 360); g.lineTo(x + s * 6, 376); g.fill(); }
}

export function createTunnels({ S, DS, HALF, TW, VAL, MTN, ptF, landPt, heightAt, capPoint, isCliff, tunnels, eng, azur = () => 0, rouge = null, hellas = null, regionW, old, noise, hash, ch, canvasSign, toon, twin = false, forkOf = () => null }) {
  // (twin: the same tunnels once more, for the second arm of a fork: its own mouth in the same hill, its own bore: design/world/161-forks.md. S, ptF: along that arm)
  const C = (hex, k = 1) => new THREE.Color(hex).multiplyScalar(k), pick = (L, r) => L[Math.floor(r * 0.9999 * L.length)];
  const key = ch('tunnel'), WE = 9.4, WA = 7.7; // (how far out the wall's end stands; the arch's outer side)
  // The bore, from one foot over the crown to the other: [o, y].
  const ARC = 10, arcAt = (R, a) => [-Math.cos(a) * R, CY + Math.sin(a) * R], A0 = Math.asin((2.5 - CY) / TW);
  const VAULT = Array.from({ length: ARC + 1 }, (_, k) => arcAt(TW, mix(A0, Math.PI - A0, k / ARC)));
  const ringOf = (R, n = 14) => [[-R, -0.35], ...Array.from({ length: n + 1 }, (_, k) => arcAt(R, (Math.PI * k) / n)), [R, -0.35]];

  // ---- what each one is ----
  const plans = new Cache();
  function plan(n) {
    if (plans.has(n)) return plans.get(n);
    const t = tunnels[n], F = forkOf(t), te = t.back ? 1 : 0 /* (the end with two mouths: a crossroads' has a pair of tunnels behind it too) */, ta = F && te ? t.b : t.a, tb = F ? ta : t.b /* (a fork's hill goes by the stem's land alone: what lies past it can change) */, L = (t.b - t.a + 1) * DS, h = (q) => hash(key, t.a, q), wood = regionW(ta, 'forest') > 0.5 || regionW(tb, 'forest') > 0.5, city = regionW(ta, 'industry') + regionW(tb, 'industry') + regionW(ta, 'port') + regionW(tb, 'port') > 0.5 || regionW(ta, 'town') + regionW(tb, 'town') > 0.5;
    const quaint = wood || regionW(ta, 'tea') + regionW(tb, 'tea') > 0.5 || old(ta) || old(tb), stone = h(1) < (quaint ? 0.55 : 0.12);
    const mouth = (e) => {
      const i = e ? t.b : t.a, f = e ? t.b + 1 : t.a, english = eng(i) > 0.5, open = { [-1]: !isCliff(i, MTN) && !(F && e === te && twin), 1: !isCliff(i, VAL) && !(F && e === te && !twin) }, q = hash(key, t.a, 20 + e);
      const kind = english ? 'grit' : stone ? 'stone' : open[-1] && open[1] && q < 0.4 ? 'arch' : 'wall';
      const top = kind === 'grit' ? 8.35 : kind === 'stone' ? 8.3 : 9.1 + 0.7 * hash(key, t.a, 22 + e), cut = {}; for (const s of [-1, 1]) cut[s] = kind === 'wall' && open[s] && hash(key, t.a, 24 + e * 2 + s) < 0.7 ? 2.3 + 0.8 * hash(key, t.a, 30 + e) : 0;
      return { e, i, f, dir: e ? 1 : -1, english, open, kind, top, cut, half: kind === 'arch' ? WA : WE, sub: ['grand', 'named', 'plain'][Math.floor(h(3) * 2.999)], face: english ? 'grass' : h(5 + e) < 0.42 && kind !== 'arch' && kind !== 'stone' ? 'lattice' : 'rock' };
    };
    const low = ['town', 'village', 'tea', 'cotswold', 'downs', 'mill', 'holloway', 'cove', 'market', 'lake', 'corniche', 'perche', 'rim', 'mani', 'pillars', 'ruins', 'slate', 'olives', 'stavri', 'vignes', 'croisee', 'clue', 'firs', 'alpe', 'boulevard', 'shore', 'harbour', 'port', 'industry', 'causeway'].reduce((s, k) => Math.max(s, (regionW(ta, k) + regionW(tb, k)) / 2), 0);
    const p = { n, t, L, h, F, te, took: F ? (te ? F.tookB : F.took) : 0, D: F ? S(ta).gap ?? F.arms[0][ta - F.F].gap : 0, from: F && te && F.tookB !== (twin ? 1 : 0) ? F.m0 - 40 - t.a : 0, stop: F && !te && F.took !== (twin ? 1 : 0) ? F.mid + 40 - t.a : Infinity, name: F ? (te ? F.namesB : F.names)[twin ? 1 : 0] : t.name, ends: [mouth(0), mouth(1)], crest: mix(24, 18, low) + 4 * (h(4) - 0.5), inside: stone ? 'stone' : wood ? 'bare' : 'panel', stripe: h(6) < 0.3, light: city && h(7) < 0.5 ? 'white' : wood || h(7) < 0.2 ? 'stagger' : 'pair' };
    plans.set(n, p);
    return p;
  }
  // The top of a mouth's wall at o.
  const outline = (m, o) => { const a = Math.abs(o), s = o < 0 ? -1 : 1; if (m.kind === 'arch') return a >= WA ? CY : CY + Math.sqrt(WA * WA - a * a); return m.top - (m.cut[s] ? m.cut[s] * clamp((a - 6.4) / (WE - 6.4)) : 0); };

  // ---- the hill ----
  const landY = (i, o) => { const s = o < 0 ? MTN : VAL, a = Math.abs(o); return s === MTN && a > HALF + 20 ? capPoint(i, -1, Math.min(1, (a - HALF - 20) / 30))[1] : heightAt(i, s, a); };
  const atF = (f, fn) => { const i = Math.floor(f + 1e-6), t = f - i; const a = fn(i); if (t < 1e-4) return a; const b = fn(i + 1); return Array.isArray(a) ? a.map((v, k) => mix(v, b[k], t)) : mix(a, b, t); };
  const spot = (f, o, y) => { const p = atF(f, (i) => landPt(i, o < 0 ? MTN : VAL, Math.abs(o), 0)); p[1] = y; return p; };
  // (a crossroads' samples run midway between its mouths, a fork's along its first arm: o is from the first arm's middle, ask spot and landY less this)
  const midway = (p, u) => (p.F?.x && (u < p.L / 2 ? 0 : 1) === p.te ? p.D / 2 : 0);
  function hillY(p, u, o) {
    const e = u < p.L / 2 ? 0 : 1, m = p.ends[e], v = e ? p.L - u : u, D = p.D, near = D && e === p.te && o > D / 2 ? D : 0, a = Math.abs(o - near), s = D && e === p.te ? (o < 0 ? -1 : o > D ? 1 : 0) : o < 0 ? -1 : 1;
    // (two mouths side by side: the top of the hill runs level from over one to over the other, and past the middle draws in to the one that goes on)
    const w = D && e !== p.te ? D * (1 - ease(0.5 * p.L, 0.85 * p.L, p.te ? p.L - u : u)) : D, wide = !D ? 0 : e !== p.te ? (p.took ? (o < 0 ? w : 0) : o > 0 ? w : 0) : o > 0 ? D : 0, c = Math.max(0, Math.abs(o) - wide);
    const crest = p.crest + 4.5 * noise('tunHill', p.t.a + u / DS, 13) - (o < 0 ? 0.16 * Math.min(c, 24) + 0.7 * Math.max(0, c - 24) : 0.5 * Math.max(0, Math.min(c, 30) - 5) + 1.15 * Math.max(0, c - 30)) + 1.6 * noise('tunHillO', o * 1.7 + p.t.a, 7);
    const E = m.half, edge = a <= E ? outline(m, o - near) - 0.5 : s && m.open[s] ? outline(m, s * E) - 0.5 - (m.kind === 'arch' ? 0.35 : 0.72) * (a - E) : m.top - 0.5 + (s ? 0.5 * (a - E) : 0);
    const steep = m.kind === 'arch' || m.english ? 0.3 : 1 - ease(E, E + 7, a), rise = v < 0 ? 0.85 * v : v < 3.2 ? v * mix(0.9, 1.85, steep) : 3.2 * mix(0.9, 1.85, steep) + 0.86 * (v - 3.2);
    return Math.min(crest, edge + rise);
  }
  const ROWS1 = [-62, -52, -44, -37, -31, -26, -21, -17, -13, -WE, -WA, -4.6, 0, 4.6, WA, WE, 13, 17, 21, 26, 31, 37, 44, 52, 61, 70], rowsOf = (p) => (!p.D ? ROWS1 : [...ROWS1.slice(0, 16), p.D / 2, ...[-WE, -WA, -4.6, 0, 4.6, WA, WE, 13, 17, 21, 26, 31, 37, 44, 52, 61, 70].map((o) => o + p.D)]);
  function hill(p, land, leaves) {
    const { t, L } = p, ROWS = rowsOf(p), N = Math.max(3, Math.round((L - 16) / 5)), US = [-12, -8.5, -5, -2.2, 0.2, 3.2, ...Array.from({ length: N + 1 }, (_, k) => 8 + ((L - 16) * k) / N), L - 3.2, L - 0.2, L + 2.2, L + 5, L + 8.5, L + 12];
    const f = (u) => t.a + u / DS, G = US.map((u) => ROWS.map((o) => { const w = o - midway(p, u), ly = atF(f(u), (i) => landY(i, w)), inner = u > 3.3 && u < L - 3.3 ? 1.5 * (hash(key, t.a * 7 + Math.round(u * 3), Math.round(o * 5) + 900) - 0.5) : 0, y0 = hillY(p, u, o) + inner, out = u < L / 2 ? -u : u - L, y = out > 2.2 && y0 > ly ? mix(y0, ly - 1.2, clamp((out - 2.2) / 9.8)) : y0; /* (before a mouth it comes down to the land, however low that lies) */ return { y, ly, p: spot(f(u), w, Math.max(y, ly - 2.5)) }; }));
    const dry = [0, 1].map((e) => (hellas?.on(p.ends[e].i) > 0.5 ? hellas : azur(p.ends[e].i) > 0.5 ? rouge() : null)), flatOf = (a, b, d) => { const u = [0, 1, 2].map((n) => b[n] - a[n]), v = [0, 1, 2].map((n) => d[n] - a[n]), nx = u[1] * v[2] - u[2] * v[1], ny = u[2] * v[0] - u[0] * v[2], nz = u[0] * v[1] - u[1] * v[0]; return Math.abs(ny) / (Math.hypot(nx, ny, nz) || 1); }; // (the Riviera's: the hills' own colours)
    const greens = (i, r, x) => (eng(i) > 0.5 ? pick(x > 0.58 ? HEATHER : MOOR, x > 0.58 ? r : (r + x * 0.8 + 1) % 1) : p.crest < 20 ? pick(MEADOW, r) : pick(FLOOR, r));
    for (let k = 0; k < US.length - 1; k++) for (let q = 0; q < ROWS.length - 1; q++) {
      const u = (US[k] + US[k + 1]) / 2, o = (ROWS[q] + ROWS[q + 1]) / 2, m = p.ends[u < L / 2 ? 0 : 1], v = m.e ? L - u : u;
      const two = p.D && m.e === p.te, oo = two && o > p.D / 2 ? o - p.D : o; if (v < 0.1 && (Math.abs(oo) < m.half || (two && o > 0 && o < p.D))) continue; // (the road and the wall; between two mouths side by side the wall runs on)
      const V = [G[k][q], G[k + 1][q], G[k + 1][q + 1], G[k][q + 1]]; if (V.every((w) => w.y < w.ly - 0.9)) continue;
      const cut = v > 0 && v < 3.2 && Math.abs(oo) < m.half + 4 && m.face !== 'grass' && m.kind !== 'arch', c = (x) => { const r = hash(key, t.a * 11 + k, q * 2 + x + 400); return cut ? (m.face === 'lattice' ? C(0x5d6b41, 0.94 + 0.12 * r) : C(pick(dry[u < L / 2 ? 0 : 1] ? (dry[u < L / 2 ? 0 : 1] === hellas ? hellas.STONE : regionW(p.ends[u < L / 2 ? 0 : 1].i, 'perche') > 0.5 ? LIME : RED) : ROCK, r), 0.95)) : C(v < 0 && m.english === false ? pick(MEADOW, r) : greens(m.i, r, noise('tunHeath', u + o * 1.3 + t.a, 11)), 0.94 + 0.12 * hash(key, t.a + k, q + x * 50 + 500)); };
      const [a, b, d, e] = V.map((w) => w.p), at3 = (x, y, z, w) => (dry[u < L / 2 ? 0 : 1] && !cut ? dry[u < L / 2 ? 0 : 1].paint([0, 1, 2].map((n) => (x[n] + y[n] + z[n]) / 3), Math.max(0.66, flatOf(x, y, z)), hash(key, t.a + k, q * 2 + w) * 1e6 | 0) : c(w));
      if (Math.abs(a[1] - d[1]) < Math.abs(b[1] - e[1])) { land.tri(a, b, d, at3(a, b, d, 0)); land.tri(a, d, e, at3(a, d, e, 1)); } else { land.tri(a, b, e, at3(a, b, e, 0)); land.tri(b, d, e, at3(b, d, e, 1)); }
    }
    // The wood on it: a closed canopy, one block of cedar in it now and then. (England: a dry stone wall over the top, stones.)
    shapes ??= makeShapes();
    const col = new THREE.Color(), place = (shape, x, y, z, rx, ry, color, shade, mh) => { for (const { v, s } of shape) { for (let k = 0; k < 9; k += 3) leaves.pos.push(x + v[k] * rx, y + v[k + 1] * ry, z + v[k + 2] * rx); const q = s * shade; let r = color.r * q; const g = color.g * q, b = color.b * q; if (mh >= 0) { let e = r * 37 + b * 11 - mh; e -= Math.round(e); r -= e / 37; if (r < 0) r += 1 / 37; } leaves.rgb.push(r, g, b, r, g, b, r, g, b); } };
    const gap = 5, few = p.crest < 20;
    for (let a = 0; a * gap < L - 7; a++) for (let q = -11; q < 14; q++) {
      const h = (x) => hash(ch('tunTree'), t.a * 64 + a, (q + 20) * 16 + x), u = 4.6 + (a + 0.5 + (q & 1 ? 0.25 : -0.25) + 0.6 * (h(0) - 0.5)) * gap, o = (q + 0.5 + 0.7 * (h(1) - 0.5)) * gap; if (u > L - 4.4) continue;
      const m = p.ends[u < L / 2 ? 0 : 1], v = m.e ? L - u : u; if (m.english || (few && Math.abs(noise('tunGrove', u * 0.6 + o * 0.35 + t.a, 9)) < 0.12)) continue;
      const off = midway(p, u), y = hillY(p, u, o), ly = atF(f(u), (i) => landY(i, o - off)); if (y < ly + 0.2 || y - ly < 0.8 && Math.abs(o) > 20) continue;
      const [x, , z] = spot(f(u), o - off, 0), near = v < 22 && Math.abs(o) < 20 + p.D, edge = v < 7 ? 0.62 : 1, cedar = hash(key, t.a + Math.floor(a / 6), Math.floor((q + 24) / 5) + 700) < 0.3, r = gap * edge * (0.54 + 0.26 * h(2) * h(2) + 0.06 * h(8)), pink = h(5) < 0.035;
      if (cedar) for (let w = 0; w < 2; w++) { col.set(pick(CEDAR, h(3 + w))); const rr = r * (w ? 0.72 : 0.85); place(shapes.cedar[Math.floor(h(4 + w) * 5.99)], x + w * 1.9, y + 0.3, z + w * 1.6, rr, rr * (1.15 + 0.5 * h(7 + w)), col, 0.95, -1); }
      else { col.set(pink ? pick(CHERRY, h(3)) : pick(LEAF, h(3))); const w = h(6); place((near ? shapes.round : shapes.far)[Math.floor(h(4) * 7.99)], x, y + r * 0.6, z, r, r * (0.95 + 0.42 * h(7)), col, 0.86 + 0.16 * h(9), pink ? -1 : w < 0.25 ? 0.2 : w < 0.7 ? 0.6 : 0.89); }
    }
    for (const m of p.ends) if (m.english) {
      const v = 9 + 3 * p.h(40 + m.e), u = m.e ? L - v : v, off = midway(p, u), at = (o) => { const y = hillY(p, u, o), ly = atF(f(u), (i) => landY(i, o - off)); return [y, ly]; };
      for (let o = -26; o < 34; o += 2) { const [y, ly] = at(o), [y2, ly2] = at(o + 2); if (Math.max(y - ly, y2 - ly2) < -0.2) continue; const A = (d, g) => spot(f(u + d), o - off, Math.max(y, ly) + g), B = (d, g) => spot(f(u + d), o + 2 - off, Math.max(y2, ly2) + g), M = A(0, 0.4), r = hash(key, t.a + Math.round(o), 800 + m.e), c = C(pick(STONE.grit.block, r), 1.05); for (const [d0, g0, d1, g1, k] of [[-0.3, -0.9, -0.2, 1.15, 1], [-0.2, 1.15, 0.2, 1.15, 1.12], [0.2, 1.15, 0.3, -0.9, 1]]) land.quad(A(d0, g0), B(d0, g0), B(d1, g1), A(d1, g1), c.clone().multiplyScalar(k), M, -1); }
    }
  }

  // ---- a mouth ----
  function portal(p, m, { land, kit, lamps }, meshes, own) {
    const { t } = p, over = twin && m.e === p.te ? p.D : 0 /* (from the first arm's middle to this one's) */, h = (q, k = 0) => hash(key, t.a * 2 + m.e, 1000 + q * 97 + k), i = m.f, [tx, tz] = [Math.sin(S(i).h), Math.cos(S(i).h)], stone = STONE[m.english ? 'grit' : 'gray'], masonry = m.kind === 'grit' || m.kind === 'stone';
    const P = (o, y, d) => { const q = ptF(i, o * VAL, y); return [q[0] + tx * m.dir * d, y, q[2] + tz * m.dir * d]; }, OUT = P(0, 3, 30), IN = P(0, 3, -30), D = 0.5;
    // a solid run through sections of [o, y, d], faces coloured by side
    const run = (R, colour, caps = null) => { for (let k = 0; k < R.length - 1; k++) { const A = R[k].map((q) => P(...q)), B = R[k + 1].map((q) => P(...q)), n = A.length, M = [0, 1, 2].map((x) => (A.reduce((s, q) => s + q[x], 0) + B.reduce((s, q) => s + q[x], 0)) / (2 * n)); for (let q = 0; q < n; q++) { const r = (q + 1) % n, c = colour(q, k); if (c) land.quad(A[q], B[q], B[r], A[r], c, M, -1); } } if (caps) for (const [r, r2] of [[R[0], R[1]], [R.at(-1), R.at(-2)]]) { const V = r.map((q) => P(...q)), M = P(...r2[0]); land.quad(...V, caps, M, -1); } };
    const box = (o0, o1, y0, y1, d0, d1, c, top = c, under = c) => { const R = (o) => [[o, y0, d0], [o, y0, d1], [o, y1, d1], [o, y1, d0]]; run([R(o0), R(o1)], (q) => (q === 0 ? under : q === 2 ? top : c), c); };
    // the wall's face between y0 and y1 from x0 to x1, down to the ring and up to the outline
    const RL = masonry ? 5.95 : TW + 0.2, circ = (x) => (Math.abs(x) >= RL ? -9 : CY + Math.sqrt(Math.max(0, RL * RL - x * x)));
    const cell = (x0, x1, y0, y1, c, runs = 0) => {
      const at = (x, t) => { const e = x + t * 1e-4; return [Math.max(y0, circ(e)), Math.min(y1, outline(m, e))]; }, [a0, a1] = at(x0, 1), [b0, b1] = at(x1, -1); if (a1 <= a0 && b1 <= b0) return;
      const a = P(x0, Math.min(a0, a1), D), b = P(x1, Math.min(b0, b1), D), cc = P(x1, b1, D), d = P(x0, a1, D);
      if (runs > 0 && a1 - a0 > 0.5 && b1 - b0 > 0.5) { const w = x1 - x0, l = Math.min(runs, a1 - a0 - 0.1, b1 - b0 - 0.1), pp = P(x0 + w * 0.18, mix(a1, b1, 0.18), D), q = P(x0 + w * 0.82, mix(a1, b1, 0.82), D), z = P(x0 + w * 0.5, mix(a1, b1, 0.5) - l, D); for (const T of [[a, b, z], [a, z, pp], [a, pp, d], [b, cc, q], [b, q, z]]) land.tri(...T, c, OUT, 1); land.tri(pp, z, q, C(pick(RUN, h(1, Math.round(x0 * 9)))), OUT, 1); }
      else land.quad(a, b, cc, d, c, OUT, 1);
    };
    const cell2 = (x0, x1, y0, y1, c, wet) => { const q = (x, y) => P(x, y, D), w = x1 - x0; if (!wet) return land.quad(q(x0, y0), q(x1, y0), q(x1, y1), q(x0, y1), c, OUT, 1); const a = q(x0, y0), b = q(x1, y0), cc = q(x1, y1), d = q(x0, y1), pp = q(x0 + w * 0.2, y1), e = q(x0 + w * 0.8, y1), z = q(x0 + w * 0.5, y1 - wet); for (const T of [[a, b, z], [a, z, pp], [a, pp, d], [b, cc, e], [b, e, z]]) land.tri(...T, c, OUT, 1); land.tri(pp, z, e, C(pick(RUN, h(49, Math.round(x0 * 9)))), OUT, 1); };
    const E = m.half;
    if (masonry) {
      for (let r = 0, y = -1.6; y < m.top - 0.05; r++) { const y1 = Math.min(m.top, y + 0.66 + 0.1 * h(2, r)); let x = -E, k = 0; while (x < E - 0.01) { let e = x + 1.0 + 1.2 * h(3, r * 40 + k); if (e > E - 0.6) e = E; const s = clamp((y - 5.4) / 3) * clamp(1 - Math.abs((x + e) / 2) / 7), c = C(pick(stone.block, h(4, r * 40 + k))).lerp(C(stone.soot), 0.42 * s + (y < 0.6 ? 0.25 : 0)); const cuts = [x, ...[-RL, -5.2, -4.4, -3.3, -2.2, -1.1, 0, 1.1, 2.2, 3.3, 4.4, 5.2, RL].filter((v) => v > x + 0.01 && v < e - 0.01), e]; for (let q = 0; q < cuts.length - 1; q++) cell(cuts[q], cuts[q + 1], y, y1, c); x = e; k++; } y = y1; }
      // the ring: long wedge stones, a keystone, standing on plain blocks
      const NR = m.english ? 25 : 19, R0 = TW - 0.09, R1 = 6.4, F = D + 0.1; for (let k = 0; k < NR; k++) { const a = (Math.PI * k) / NR, b = (Math.PI * (k + 1)) / NR, keyed = k === (NR - 1) / 2, r1 = keyed ? R1 + 0.3 : R1, f = keyed ? F + 0.1 : F, c = C(pick(stone.ring, h(5, k)), 0.93 + 0.1 * h(6, k)), q = (R, x) => arcAt(R, x), pp = (R, x, d) => P(...q(R, x), d); land.quad(pp(R0, a, f), pp(R0, b, f), pp(r1, b, f), pp(r1, a, f), c, OUT, 1); land.quad(pp(r1, a, f), pp(r1, b, f), pp(r1, b, D - 0.02), pp(r1, a, D - 0.02), C(stone.ring[0], 0.9), P(0, CY, 0.3), -1); land.quad(pp(R0, a, f), pp(R0, b, f), pp(R0, b, D - 0.06), pp(R0, a, D - 0.06), C(stone.ring[0], 0.6), P(0, CY, 0), 1); if (keyed) for (const x of [a, b]) land.quad(pp(R0, x, f), pp(r1, x, f), pp(r1, x, D), pp(R0, x, D), C(stone.ring[1], 0.8), pp(6, (a + b) / 2, D), -1); }
      for (const s of [-1, 1]) for (const [y0, y1, w] of [[-0.6, 0.6, 0.12], [0.6, CY, 0]]) { box(s * (TW - w * 0.3), s * (R1 + w), y0, y1, -0.7, F + w, C(pick(stone.ring, h(7, s + y0 * 3)), 0.92)); }
      // the band, the parapet and its coping, a pier each side
      const X = E + 0.1, y0 = m.top, K = (q) => C(pick(stone.cope, h(8, q))), par = m.english ? 0.95 : 0.6, plain = m.sub === 'plain' && m.english;
      for (let x = -X, k = 0; x < X - 0.01; k++) { const e = Math.min(X, x + 1.9); box(x, e, y0, y0 + 0.36, -0.2, D + (plain ? 0.14 : 0.3), K(k), C(stone.cope[0], 1.12), C(stone.soot)); for (let r = 0; r < 2; r++) box(x, e, y0 + 0.36 + (par * r) / 2, y0 + 0.36 + (par * (r + 1)) / 2, -0.1, D + 0.02, C(pick(stone.block, h(9, k * 2 + r))).lerp(C(stone.block[0]), 0.4)); box(x, e, y0 + 0.36 + par, y0 + 0.36 + par + 0.2, -0.18, D + 0.12, K(k + 30), C(stone.cope[1], 1.1)); x = e; }
      if (!plain) for (const s of [-1, 1]) { const o = s * 7.6; for (let r = 0; r < 7; r++) box(o - 0.62, o + 0.62, -1 + r * 1.34, -1 + (r + 1) * 1.34, D - 0.05, D + 0.26, C(pick(stone.block, h(10, r + s * 9)), 1.03)); box(o - 0.74, o + 0.74, y0 + 0.3, y0 + 0.5 + par, -0.25, D + 0.42, K(60 + s), C(stone.cope[1], 1.1)); }
      if (m.english && m.sub === 'named') { box(-2, 2, y0 + 0.34, y0 + 1.75, -0.2, D + 0.2, C(stone.ring[1]), C(stone.cope[1], 1.1)); for (const s of [-1, 1]) box(s * X - 0.55, s * X + 0.55, y0 + 0.34, y0 + 1.7, -0.25, D + 0.22, C(stone.ring[2]), C(stone.cope[1], 1.1)); }
    } else {
      const xs = [...new Set([-E, -8.4, -7.4, -6.4, -RL, -5.4, -4.7, -3.7, -2.6, -1.3, 0, 1.3, 2.6, 3.7, 4.7, 5.4, RL, 6.4, 7.4, 8.4, E].filter((x) => Math.abs(x) <= E))], lv = [-1.6, 2.4, 5, 7.4, 12];
      for (let k = 0; k < xs.length - 1; k++) for (let r = 0; r < 4; r++) { const x = (xs[k] + xs[k + 1]) / 2, top = Math.max(outline(m, x), 0), last = lv[r + 1] >= top - 0.4 && lv[r] < top, wet = last && h(11, k) < 0.62 ? 0.8 + 3.2 * h(12, k) * h(12, k) : 0; if (lv[r] > top) continue; const hi = last ? 99 : lv[r + 1]; if (r && lv[r] > top - 0.4) continue; cell(xs[k], xs[k + 1], lv[r], hi, C(pick(WALL, h(13, r)), 0.985 + 0.03 * h(14, k * 5 + r)).lerp(C(0x7d7a72), r === 0 ? 0.18 : 0), wet); }
      // the thin lip round the bore
      const A = ringOf(TW - 0.09), B = ringOf(TW + 0.42); for (let k = 0; k < A.length - 1; k++) { const f = D + 0.15; land.quad(P(...A[k], f), P(...A[k + 1], f), P(...B[k + 1], f), P(...B[k], f), C(LIP, 0.98 + 0.03 * h(15, k)), OUT, 1); land.quad(P(...B[k], f), P(...B[k + 1], f), P(...B[k + 1], D - 0.02), P(...B[k], D - 0.02), C(0xa6a297), P(0, CY, 0.3), -1); land.quad(P(...A[k], f), P(...A[k + 1], f), P(...A[k + 1], D - 0.06), P(...A[k], D - 0.06), C(0x8f8b82), P(0, CY, 0), 1); }
      // the coping along its top; on the arch the thickness of the shell
      const br = m.kind === 'arch' ? Array.from({ length: 13 }, (_, k) => arcAt(WA, (Math.PI * k) / 12)[0]) : [-E - 0.05, ...(m.cut[-1] ? [-6.4] : []), ...(m.cut[1] ? [6.4] : []), E + 0.05], th = m.kind === 'arch' ? 0.02 : 0.34, pr = m.kind === 'arch' ? 0.01 : 0.15;
      const base = (x) => (m.kind === 'arch' ? CY + Math.sqrt(Math.max(0, WA * WA - x * x)) : outline(m, x)); run(br.map((x) => [[x, base(x) - (m.kind === 'arch' ? 0.02 : 0), -1.2], [x, base(x), D + pr], [x, base(x) + th, D + pr], [x, base(x) + th, -1.2]]), (q) => (q === 0 ? (pr > 0.1 ? C(0x6d6a62) : null) : q === 2 ? C(m.kind === 'arch' ? 0xa8a499 : 0xa19d92) : C(COPE)), C(COPE));
      if (m.kind === 'arch') for (const s of [-1, 1]) land.quad(P(s * WA, -1.6, D), P(s * WA, CY, D), P(s * WA, CY, -1.2), P(s * WA, -1.6, -1.2), C(0x9a968b), P(0, 0, 0), -1);
      else if (h(16) < 0.55) { // a rail on the wall
        const y = (x) => outline(m, x) + th, rail = C(0x9aa0a0), o = -0.35, a = m.cut[-1] ? -6.2 : -E, b = m.cut[1] ? 6.2 : E, nn = Math.round((b - a) / 2); for (let k = 0; k <= nn; k++) { const x = mix(a, b, k / nn); box(x - 0.035, x + 0.035, y(x), y(x) + 1.05, o - 0.035, o + 0.035, rail); } for (const up of [0.55, 1.02]) box(a, b, y(0) + up, y(0) + up + 0.06, o - 0.03, o + 0.03, rail); }
    }
    // Two mouths side by side: one wall, from the one's to the other's.
    if (p.D && m.e === p.te && !twin) {
      const x0 = E, x1 = p.D - E, mid = p.D / 2, top = m.top, flat = (a, b, y0, y1, c) => land.quad(P(a, y0, D), P(b, y0, D), P(b, y1, D), P(a, y1, D), c, OUT, 1);
      if (masonry) {
        for (let r = 0, y = -1.6; y < top - 0.05; r++) { const y1 = Math.min(top, y + 0.66 + 0.1 * h(2, r)); let x = x0, k = 0; while (x < x1 - 0.01) { let e = x + 1.0 + 1.2 * h(41, r * 40 + k); if (e > x1 - 0.6) e = x1; flat(x, e, y, y1, C(pick(stone.block, h(42, r * 40 + k))).lerp(C(stone.soot), y < 0.6 ? 0.25 : 0)); x = e; k++; } y = y1; }
        const par = m.english ? 0.95 : 0.6; for (let n = 0; n < 5; n++) { const a = mix(x0 + 0.1, x1 - 0.1, n / 5), b = mix(x0 + 0.1, x1 - 0.1, (n + 1) / 5), K = C(pick(stone.cope, h(43, n))); box(a, b, top, top + 0.36, -0.2, D + 0.14, K, C(stone.cope[0], 1.12), C(stone.soot)); box(a, b, top + 0.36, top + 0.36 + par, -0.1, D + 0.02, C(pick(stone.block, h(44, n)))); box(a, b, top + 0.36 + par, top + 0.56 + par, -0.18, D + 0.12, K, C(stone.cope[1], 1.1)); }
        for (let r = 0; r < 7; r++) box(mid - 0.62, mid + 0.62, -1 + r * 1.34, -1 + (r + 1) * 1.34, D - 0.05, D + 0.26, C(pick(stone.block, h(45, r)), 1.03));
      } else {
        const lv = [-1.6, 2.4, 5, top], xs = Array.from({ length: 7 }, (_, k) => mix(x0, x1, k / 6)); for (let k = 0; k < 6; k++) for (let r = 0; r < 3; r++) cell2(xs[k], xs[k + 1], lv[r], lv[r + 1], C(pick(WALL, h(13, r)), 0.985 + 0.03 * h(46, k * 5 + r)).lerp(C(0x7d7a72), r === 0 ? 0.18 : 0), r === 2 && h(47, k) < 0.6 ? 0.7 + 1.4 * h(48, k) : 0);
        box(x0, x1, top, top + 0.34, -1.2, D + 0.15, C(COPE), C(0xa19d92), C(0x6d6a62));
        for (const x of [mix(x0, x1, 1 / 3), mix(x0, x1, 2 / 3)]) box(x - 0.03, x + 0.03, -1, top, D - 0.02, D + 0.012, C(0x77736a)); // (its joints, and the holes the hill drains by)
        for (let k = 0; k < 6; k++) for (const y of [3.3, 5.6]) { const x = (xs[k] + xs[k + 1]) / 2 + (y > 5 ? 0.4 : -0.3); box(x - 0.07, x + 0.07, y, y + 0.14, D - 0.02, D + 0.015, C(0x3a3833)); }
      }
      land.quad(P(x0, top - 2.3, -0.35), P(x1, top - 2.3, -0.35), P(x1, top + 0.1, -0.35), P(x0, top + 0.1, -0.35), C(0x7d7a72), IN, 1);
    }
    // the wall's back, so nothing shows between it and the hill
    { const xs = [-E, -6.4, -5.4, -4.5, -3.6, -2.7, -1.8, -0.9, 0, 0.9, 1.8, 2.7, 3.6, 4.5, 5.4, 6.4, E]; for (let k = 0; k < xs.length - 1; k++) { const y = (x) => outline(m, x * 0.9999) + 0.1, y0 = (x) => Math.min(y(x) - 0.05, Math.max(y(x) - 2.4, Math.abs(x) < TW + 0.1 ? CY + 0.06 + Math.sqrt((TW + 0.1) ** 2 - x * x) : -9)); /* (never down into the bore) */ land.quad(P(xs[k], y0(xs[k]), -0.35), P(xs[k + 1], y0(xs[k + 1]), -0.35), P(xs[k + 1], y(xs[k + 1]), -0.35), P(xs[k], y(xs[k]), -0.35), C(0x7d7a72), IN, 1); } }
    // open ground beside it: the earth held by a wing wall that falls away toward the driver
    for (const s of [-1, 1]) if (m.open[s] && m.kind !== 'arch') {
      const top = outline(m, s * E) - (masonry ? 0.9 : 0.15), far = top / 0.85, gy = (d) => Math.min(atF(i + (m.dir * d) / DS, (j) => landY(j, s * E + over - midway(p, m.e ? p.L : 0))), 0) - 1.2, N = 5, c = (k) => (masonry ? C(pick(stone.block, h(17, k + s * 7)), 0.98) : C(pick(WALL, h(18, k)), 0.96));
      const R = Array.from({ length: N + 1 }, (_, k) => { const d = mix(D - 0.1, far, k / N), y = Math.max(0.75, top - 0.85 * (d - D)); return [[s * (E - 0.42), gy(d), d], [s * (E + 0.05), gy(d), d], [s * (E + 0.05), y, d], [s * (E - 0.42), y, d]]; }); run(R, (q, k) => (q === 0 ? null : q === 2 ? null : c(k)), c(9));
      run(R.map((r) => [[s * (E - 0.52), r[2][1], r[0][2]], [s * (E + 0.12), r[2][1], r[0][2]], [s * (E + 0.12), r[2][1] + 0.2, r[0][2]], [s * (E - 0.52), r[2][1] + 0.2, r[0][2]]]), (q) => (q === 2 ? C(masonry ? stone.cope[1] : 0xa19d92, 1.05) : masonry ? C(stone.cope[0]) : C(COPE)), C(COPE)); }
    // ivy hanging over one corner
    if (h(20) < (masonry ? 0.8 : 0.5)) { const s = h(21) < 0.5 ? -1 : 1, x0 = m.kind === 'arch' ? 3 : 4.6 + h(22), G = m.english ? [0x3c5a34, 0x476a3a, 0x33502f] : [0x3f6b35, 0x4d7a3a, 0x35602f], up = masonry ? (m.english ? 1.5 : 1.1) : 0.42, dd = D + (masonry ? 0.36 : 0.2); for (let k = 0; k < 16; k++) { const x = s * (x0 + ((E - x0) * (k + 0.5)) / 16), y = outline(m, x) + up - 0.15, l = (0.5 + 2.3 * h(23, k) * (k / 16)) * (m.kind === 'arch' ? 0.6 : 1), w = 0.36 + 0.25 * h(24, k); land.tri(P(x - w, y + 0.1, dd), P(x + w, y + 0.12, dd), P(x + 0.3 * (h(25, k) - 0.5), y - l, dd + 0.05), C(pick(G, h(26, k)), 0.95 + 0.1 * h(27, k)), OUT, 1); land.tri(P(x - w, y + 0.1, dd), P(x + w, y + 0.12, dd), P(x, y + 0.28, -0.5), C(pick(G, h(28, k)), 1.08)); } }
    // the cut above it held by a lattice
    if (m.face === 'lattice') {
      const Y = (o, v) => hillY(p, m.e ? p.L - v : v, o + over), Q = (o, v, up) => P(o, Y(o, v) + up * 0.5, -v + up * 0.87), beam = (a, b, w) => { const [o0, v0] = a, [o1, v1] = b, dir = Math.abs(o1 - o0) > 0.1, W = (o, v, k) => (dir ? [o, v + k] : [o + k, v]); for (const [k0, u0, k1, u1, c] of [[-w, -0.1, -w, 0.24, 0xa5a197], [-w, 0.24, w, 0.24, 0xbcb8ad], [w, 0.24, w, -0.1, 0x8b877e]]) land.quad(Q(...W(o0, v0, k0), u0), Q(...W(o1, v1, k0), u0), Q(...W(o1, v1, k1), u1), Q(...W(o0, v0, k1), u1), C(c), Q((o0 + o1) / 2, (v0 + v1) / 2, 0), -1); };
      const a = m.cut[-1] ? -6.2 : -8.6, b = m.cut[1] ? 6.2 : 8.6, nn = Math.round((b - a) / 2.05); for (const v of [0.35, 1.25, 2.15, 3.05]) for (const [x, y] of [[a, 0], [0, b]]) beam([x, v], [y, v], 0.075); for (let k = 0; k <= nn; k++) { const x = mix(a, b, k / nn); beam([x, 0.3], [x, 3.1], 0.14); }
    }
    // the name
    const jp = !m.english, plate = (w, hh, y, d, tex) => { const mat = toon({ map: tex }); own.push(tex, mat); const pl = new THREE.Mesh(new THREE.PlaneGeometry(w, hh), mat); pl.position.set(...P(0, y, d)); pl.rotation.y = Math.atan2(tx * m.dir, tz * m.dir); meshes.push(pl); };
    if (jp) { const y = masonry ? m.top + 0.66 : 7.62 + (m.kind === 'arch' ? 0.28 : 0.42), d = D + (masonry ? 0.36 : 0.09); box(-1.5, 1.5, y - 0.35, y + 0.35, D - 0.05, d - 0.02, C(0x26282b)); plate(2.9, 0.62, y, d + 0.005, canvasSign((g) => { g.fillStyle = '#26282b'; g.fillRect(0, 0, 512, 110); g.strokeStyle = '#8f8a78'; g.lineWidth = 4; g.strokeRect(7, 7, 498, 96); g.fillStyle = '#e2dcc8'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.font = '700 66px "Hiragino Mincho ProN", "Yu Mincho", "MS PMincho", serif'; g.fillText([...`${p.name[0] ?? ''}トンネル`].join('\u200a'), 256, 58, 470); }, 512, 110)); }
    else if (m.sub === 'named') plate(3.6, 0.72, m.top + 1.05, D + 0.215, carved(p.name[1], '#aba28e', '#2f2a22'));
    else { const y = m.top + 0.36 + 0.475; box(-1.7, 1.7, y - 0.36, y + 0.36, D, D + 0.1, C(0x5a1d1a)); plate(3.2, 0.6, y, D + 0.115, carved(p.name[1], '#6e2320', '#e6d9b8')); }
    // what gathers at its foot: striped poles, a grey box
    if (jp) { for (const s of [-1, 1]) if (h(30, s + 1) < 0.75) { const o = s * 6.12; for (let k = 0; k < 6; k++) box(o - 0.05, o + 0.05, k * 0.4, (k + 1) * 0.4, D + 0.12, D + 0.22, C(k & 1 ? 0xb8342a : 0xe6e2d8)); }
      if (h(31) < 0.6 && !masonry) { const s = h(32) < 0.5 ? -1 : 1, o = s * 7.1; if (!m.open[s] || m.kind !== 'arch') { box(o - 0.36, o + 0.36, 0.5, 1.6, D, D + 0.32, C(0x8f9490), C(0xa3a8a3)); box(o - 0.05, o + 0.05, -0.4, 0.5, D + 0.02, D + 0.12, C(0x6b6e6c)); } } }
    // the kerb's end, ramped into the ground
    for (const s of [-1, 1]) { const q = [[s * (TW - 0.35), 0.01], [s * (TW - 0.35), 0.16], [s * (TW + 0.02), 0.19], [s * (TW + 0.02), 0.01]], A = q.map(([o, y]) => P(o, y, D + 0.15)), B = q.map(([o]) => P(o, 0.005, D + 1.6)), M = P(s * TW, -0.3, D + 0.4); land.quad(A[0], A[1], B[1], B[0], C(0xa29e94), M, -1); land.quad(A[1], A[2], B[2], B[1], C(0xb8b4a9), M, -1); }

  }
  const carved = (name, bg, ink) => canvasSign((g) => { g.fillStyle = bg; g.fillRect(0, 0, 512, 104); g.strokeStyle = ink; g.lineWidth = 3; g.strokeRect(9, 9, 494, 86); g.fillStyle = ink; g.textAlign = 'center'; g.textBaseline = 'middle'; g.font = '700 50px Georgia, "Times New Roman", serif'; g.fillText(`${name} TUNNEL`, 256, 55, 470); }, 512, 104);

  // ---- inside ----
  const english = (p, s) => p.ends[s < (p.t.b - p.t.a + 1) / 2 ? 0 : 1].english;
  // The lamps: at samples s % 5 = 2 (those that throw real light), and more near the mouths.
  const lampOn = (p, s, g) => (p.light === 'pair' || g === (Math.floor(s / 5) & 1 ? 1 : -1));
  function lights(j) { const n = S(j).tun, p = plan(n), s = j - p.t.a; if (s % 5 !== 2 || s > p.stop || s < p.from) return []; if (english(p, s)) return [{ o: 0, y: 5.6 }]; return [-1, 1].filter((g) => lampOn(p, s, g)).map((g) => ({ o: g * (TW - 1.5), y: 4.2, white: p.light === 'white' })); }
  const LAMP = Math.asin((4.75 - CY) / TW), LIGHT = { orange: [0xff9a3c, 0xffc458, 0xfff0c8], white: [0xcfd8d8, 0xeef4f2, 0xffffff], gold: [0xe8a838, 0xffd060, 0xfff4d0] };

  function lining(p, { bore, lamps, kit, wash, signs }) {
    const { t, L } = p, len = t.b - t.a + 1, h = (q, k = 0) => hash(key, t.a, 3000 + q * 211 + k), W = (f, o, y) => ptF(t.a + f, o * VAL, y);
    // Where it is cut across: a dark joint every five samples, a panel's joint at the others, room for a stain after some.
    const cuts = [-0.25]; for (let s = 0; s <= len; s++) { if (s) cuts.push(s); if (s < len) cuts.push(s + (s % 5 === 0 ? 0.045 : 0.02)); if (s % 5 === 0 && s < len) cuts.push(s + 0.2 + 0.35 * h(1, s)); } cuts.push(len + 0.25);
    const fringe = (f) => 0.66 + 0.22 * hash(key, t.a, 5000 + Math.round(f * 40));
    const inTw = TW - 0.045, wall = (f) => [[TW - 0.35, 0.012], [TW - 0.35, 0.15], [TW - 0.3, 0.19], [inTw, 0.19], [inTw, 0.52], [inTw, fringe(f)], [inTw, 1.0], [inTw, 1.13], [inTw, CY], [TW - 0.15, 2.5]];
    const KERB = [0x8d897f, 0xb8b4a9, 0x9a968b];
    for (let k = 0; k < cuts.length - 1 && cuts[k] < p.stop; k++) {
      if (p.from && cuts[k] < p.from) continue; // (only a fork's second bore begins inside: every other starts at its mouth, 0.5 m before its first sample)
      const a = cuts[k], b = cuts[k + 1], s = clamp(Math.floor((a + b) / 2), 0, len - 1), en = english(p, s), brick = en || p.inside === 'stone', bare = p.inside === 'bare' || brick, M = W((a + b) / 2, 0, 2.6), pour = Math.floor(s / 5), width = b - a, joint = width < 0.03 ? 1 : width < 0.06 ? 2 : 0, stain = !joint && Math.abs(a - (pour * 5 + 0.045)) < 1e-6;
      const mouth = 1 - clamp((Math.min(a, len - b) * DS) / 13), tone = (pour & 1 ? 0.94 : 1) * (0.98 + 0.04 * h(2, s)), bad = [-1, 1].map((g) => stain && h(3, pour * 2 + (g + 1) / 2) < (bare ? 0.6 : 0.36)), lime = h(4, pour) < 0.3;
      for (const g of [-1, 1]) {
        const A = wall(a), B = wall(b), r1 = h(5, s * 2 + (g + 1) / 2), wetted = bad[(g + 1) / 2];
        const panel = bare ? (brick ? pick(en ? [0x6a5a48, 0x7d6b55, 0x574a3b] : [0x77746a, 0x828076, 0x6c6a62], r1) : 0x8a877d) : r1 < 0.07 ? 0xb4ae9b : pick([0xd2cbb5, 0xcdc6b0, 0xd6cfba], r1);
        const col = [KERB[0], KERB[1], KERB[2], 0x807b6f, bare ? 0x6e6a5f : 0x8f8a7a, panel, !bare && p.stripe ? 0x5f86a8 : panel, panel, panel];
        for (let q = 0; q < 9; q++) {
          let c = C(col[q], q < 3 ? 1 : tone); if (joint && q > 2) c = joint === 2 ? C(bare ? 0x3b3934 : 0x4a463d) : bare ? c : c.multiplyScalar(0.8); if (joint && q < 3) c.multiplyScalar(0.72);
          if (wetted && q > 3) c.lerp(C(lime ? 0xc9c6bb : 0x3a3830), lime ? 0.55 : 0.62 - 0.05 * (9 - q)); if (mouth > 0 && q < 6) c.lerp(C(0x66724a), 0.34 * mouth);
          bore.quad(W(a, g * A[q][0], A[q][1]), W(a, g * A[q + 1][0], A[q + 1][1]), W(b, g * B[q + 1][0], B[q + 1][1]), W(b, g * B[q][0], B[q][1]), c, M, 1);
        }
        // the panels' top edge, dirt lying along it; the gutter's lids at the kerb's foot
        bore.quad(W(a, g * (TW - 0.15), 2.5), W(a, g * (TW - 0.11), 2.5), W(b, g * (TW - 0.11), 2.5), W(b, g * (TW - 0.15), 2.5), C(0x5c584e), [M[0], 9, M[2]], 1);
        // the floor from the asphalt to the kerb is the tunnel's own: the land under it is already turning into the next stretch's, ditch and all
        { const a = p.from && k && cuts[k - 1] < p.from ? p.from - 0.06 : cuts[k]; bore.quad(W(a, g * (HALF - 0.2), 0.013), W(a, g * (TW - 0.3), 0.021), W(b, g * (TW - 0.3), 0.021), W(b, g * (HALF - 0.2), 0.013), C(0x73716b, tone), W((a + b) / 2, g * (HALF + 0.3), 3), 1); }
        if (joint !== 1) bore.quad(W(a, g * (TW - 0.64), 0.028), W(a, g * (TW - 0.355), 0.028), W(b, g * (TW - 0.355), 0.028), W(b, g * (TW - 0.64), 0.028), joint ? C(0x24231f) : C(s & 1 ? 0x55534d : 0x5d5b54));
      }
      for (let q = 0; q < ARC; q++) {
        const v = VAULT[q], w = VAULT[q + 1], up = (v[1] + w[1]) / 2, dim = up < 4 ? 1 : up < 5 ? 0.86 : 0.74; let c = brick ? C(pick(en ? [0x54493d, 0x64574a, 0x443b32, 0x5a4a3c] : [0x5c5a53, 0x65635b, 0x53514b], h(6, s * 16 + q))) : C(q === 0 || q === ARC - 1 ? 0x77746c : 0x625f59, dim); c.multiplyScalar(tone);
        if (joint === 2) c = C(brick ? 0x2c2822 : 0x33312d); if (stain && (q < 3 ? bad[0] : q > ARC - 4 ? bad[1] : false)) c.lerp(C(lime ? 0xb8b5aa : 0x2b2a26), 0.6 - 0.12 * (q < 3 ? q : ARC - 1 - q));
        bore.quad(W(a, ...v), W(a, ...w), W(b, ...w), W(b, ...v), c, M, 1);
      }
      // two cables each side, sagging a little nowhere: they pull the eye along
      if (!en) for (const g of [-1, 1]) for (const [y, w] of [[4.15, 0.035], [5.35, 0.03]]) { const o = Math.sqrt(TW * TW - (y - CY) ** 2) - 0.09; bore.quad(W(a, g * o, y - w), W(a, g * (o - 0.02), y + w), W(b, g * (o - 0.02), y + w), W(b, g * o, y - w), C(0x1d1c1a), M, 1); bore.quad(W(a, g * o, y - w), W(a, g * (o + 0.09), y - w), W(b, g * (o + 0.09), y - w), W(b, g * o, y - w), C(0x141311), W(a, 0, -20), 1); }
    }
    // the lamps
    const mood = (s) => LIGHT[english(p, s) ? 'gold' : p.light === 'white' ? 'white' : 'orange'], box = (T, f, o, y, along, dirO, dirY, w, d0, d1, c, inner = c) => { // a flat box on the curve: w across it, from d0 to d1 off it
      const n = [dirO, dirY], tt = [-dirY, dirO], at = (df, a, d) => W(f + df / DS, o + tt[0] * a + n[0] * d, y + tt[1] * a + n[1] * d), M = at(0, 0, (d0 + d1) / 2), Q = [[-w, d0], [w, d0], [w, d1], [-w, d1]], A = Q.map((q) => at(-along, ...q)), B = Q.map((q) => at(along, ...q)); for (let q = 0; q < 4; q++) { const r = (q + 1) % 4; T.quad(A[q], B[q], B[r], A[r], q === 2 ? inner : c, M, -1); } T.quad(...A, c, M, -1); T.quad(...B, c, M, -1); };
    const arch = (g, y) => { const a = Math.asin((y - CY) / TW); return [g * Math.cos(a) * TW, y, -g * Math.cos(a), -Math.sin(a)]; };
    for (let s = p.from; s < Math.min(len, p.stop); s++) {
      const near = Math.min(s, len - 1 - s) < 16, main = s % 5 === 2, more = near && s % 5 === 0 && s > 0; if (!main && !more) continue; const en = english(p, s), [, lens, core] = mood(s);
      if (en) { if (!main) continue; box(kit, s, 0, 6.72, 0.42, 0, -1, 0.15, -0.12, 0.2, C(0x2b2925)); box(lamps, s, 0, 6.5, 0.36, 0, -1, 0.11, 0, 0.09, C(lens), C(core)); { const c = W(s, 0, 6.38); (lamps.flares ??= []).push([c[0], c[1], c[2], 1.7, 1.3, lens]); } continue; }
      for (const g of [-1, 1]) { if (main && !lampOn(p, s, g)) continue; if (more && p.light !== 'pair' && !lampOn(p, s, -g)) continue; const [o, y, dx, dy] = arch(g, 4.75), dead = h(8, s * 2 + (g + 1) / 2) < 0.06, out = 0.05; box(kit, s, o, y, 0.46, dx, dy, 0.22, out, 0.19, C(0x4a4a46), C(0x35342f)); box(kit, s - 0.17, o, y, 0.03, dx, dy, 0.1, -0.03, 0.06, C(0x35342f)); box(kit, s + 0.17, o, y, 0.03, dx, dy, 0.1, -0.03, 0.06, C(0x35342f)); if (dead) box(kit, s, o, y, 0.38, dx, dy, 0.15, 0.18, 0.205, C(0x6b675c)); else { box(lamps, s, o, y, 0.38, dx, dy, 0.15, 0.18, 0.205, C(lens), C(lens)); box(lamps, s, o, y, 0.26, dx, dy, 0.07, 0.2, 0.215, C(core)); { const c = W(s, o + dx * 0.26, y + dy * 0.26); (lamps.flares ??= []).push([c[0], c[1], c[2], 1.7, 1.3, lens]); } } }
    }
    // their light, one wash over walls and road: a little stronger under each lamp, stronger near the mouths, none where the day comes in
    const glow = (s, g) => { let k = 0; const c = Math.round((s - 2) / 5) * 5 + 2; for (const q of [c - 5, c, c + 5]) if (q >= 0 && q < len && (english(p, clamp(s, 0, len - 1)) || lampOn(p, q, g))) k += Math.exp(-(((s - q) * DS) ** 2) / 9); const e = Math.min(s, len - s) * DS; return (0.42 + 0.58 * Math.min(1, k)) * ease(0, 11, e) * (1 + 0.45 * (1 - ease(12, 34, e))); };
    const put = (A, ka, B, kb, col, ref) => { wash.quad(A, B, ka, kb, col, ref); };
    for (let s = p.from; s < Math.min(len, p.stop); s++) {
      const col = C(mood(s)[0]), M = W(s + 0.5, 0, 2.6), en = english(p, s);
      for (const g of [-1, 1]) {
        const k0 = glow(s, g), k1 = glow(s + 1, g), mh = VAULT[1], R = [[inTw, 0.19, 0.3], [inTw, CY, 0.72], [TW - 0.15, 2.5, 1]], V = [[VAULT[0], 0.7], [mh, 0.8], [VAULT[2], 0.42], [VAULT[3], en ? 0.5 : 0.08], [VAULT[4], en ? 0.75 : 0], ...(en ? [[VAULT[5], 1]] : [])], amp = en ? 0.085 : 0.17;
        for (let q = 0; q < 2; q++) { const [a, b] = [R[q], R[q + 1]]; put([W(s, g * a[0], a[1]), W(s, g * b[0], b[1])], [a[2] * k0 * amp, b[2] * k0 * amp], [W(s + 1, g * a[0], a[1]), W(s + 1, g * b[0], b[1])], [a[2] * k1 * amp, b[2] * k1 * amp], col, M); }
        for (let q = 0; q < V.length - 1; q++) { const [a, ka] = V[q], [b, kb] = V[q + 1], v = (z) => [g * Math.abs(z[0]), z[1]]; put([W(s, ...v(a)), W(s, ...v(b))], [ka * k0 * amp * 0.62, kb * k0 * amp * 0.62], [W(s + 1, ...v(a)), W(s + 1, ...v(b))], [ka * k1 * amp * 0.62, kb * k1 * amp * 0.62], col, M); }
        const D = [[TW - 0.36, 0.5], [3.3, 1], [1.6, 0.8], [0, 0.55]]; for (let q = 0; q < 3; q++) { const [a, ka] = D[q], [b, kb] = D[q + 1]; put([W(s, g * a, 0.034), W(s, g * b, 0.034)], [ka * k0 * 0.2, kb * k0 * 0.2], [W(s + 1, g * a, 0.034), W(s + 1, g * b, 0.034)], [ka * k1 * 0.2, kb * k1 * 0.2], col, M); }
      }
    }
    // ---- fittings ----
    const face = (cell, f, g, y, w, hh, inset) => { const c = W(f, g * (TW - inset), y), T = [W(f - w / 2 / DS, g * (TW - inset), y), W(f + w / 2 / DS, g * (TW - inset), y)]; signs.quad(CELL[cell], ...(g > 0 ? T : [T[1], T[0]]), y - hh / 2, y + hh / 2, W(f, 0, y)); };
    const cab = (f, g, y0, y1, w, d0, d1, c, top = c) => { const M = W(f, g * (TW - (d0 + d1) / 2), (y0 + y1) / 2), Q = [[d0, y0], [d1, y0], [d1, y1], [d0, y1]], A = Q.map(([d, y]) => W(f - w / 2 / DS, g * (TW - d), y)), B = Q.map(([d, y]) => W(f + w / 2 / DS, g * (TW - d), y)); for (let q = 0; q < 4; q++) { const r = (q + 1) % 4; kit.quad(A[q], B[q], B[r], A[r], q === 2 ? top : c, M, -1); } kit.quad(...A, c, M, -1); kit.quad(...B, c, M, -1); };
    for (let s = p.from; s < Math.min(len, p.stop); s++) {
      const M = W(s, 0, 3.2);
      if (s % 5 === 0) for (const g of [-1, 1]) lamps.quad(W(s - 0.03, g * (TW - 0.345), 0.2), W(s + 0.03, g * (TW - 0.345), 0.2), W(s + 0.03, g * (TW - 0.31), 0.29), W(s - 0.03, g * (TW - 0.31), 0.29), C(g < 0 ? 0xffb64a : 0xfff0d0), M, 1); // (reflectors on the kerb)
      if (english(p, s) || s >= len - 3) continue;
      if (s % 25 === 9) { // a red box: extinguishers, the alarm; its lamp
        const g = (s - 9) % 50 ? 1 : -1, big = len > 50 && s === 9 + 25 * Math.floor((len - 12) / 50), w = big ? 1.55 : 0.68, y0 = 0.36, y1 = big ? 1.62 : 1.66;
        cab(s, g, y0 - 0.06, y1 + 0.1, w + 0.14, -0.02, 0.09, C(0x1c1a18)); cab(s, g, y0, y1, w, 0.05, 0.13, C(0x8e1d0d), C(0xb02a16)); face(big ? 'hydrant' : 'door', s, g, (y0 + y1) / 2, w, y1 - y0, 0.14);
        const f = s - (w / 2 - 0.12) / DS, y = y1 + 0.24; cab(f, g, y - 0.08, y + 0.08, 0.16, 0.03, 0.12, C(0x2a2624)); const Q = Array.from({ length: 6 }, (_, k) => W(f + (Math.cos(k * 1.047) * 0.075) / DS, g * (TW - 0.2), y + Math.sin(k * 1.047) * 0.075)), A = W(f, g * (TW - 0.24), y); for (let k = 0; k < 6; k++) lamps.tri(A, Q[k], Q[(k + 1) % 6], C(0xff4a3a), M, 1);
        for (let k = 0; k < 6; k++) wash.tri([W(f, g * (TW - 0.06), y), W(f + (Math.cos(k * 1.047) * 0.62) / DS, g * (TW - 0.06), y + Math.sin(k * 1.047) * 0.5), W(f + (Math.cos((k + 1) * 1.047) * 0.62) / DS, g * (TW - 0.06), y + Math.sin((k + 1) * 1.047) * 0.5)], [0.5, 0, 0], C(0xff2a18), M);
      }
      if (s % 50 === 24) { cab(s, -1, 0.3, 1.86, 0.88, -0.02, 0.09, C(0x1c1a18)); cab(s, -1, 0.36, 1.78, 0.76, 0.05, 0.13, C(0x8d846f)); face('phone', s, -1, 1.07, 0.76, 1.42, 0.14); const f = s + 0.36, x = [W(f, -(TW - 0.12), 0), W(f, -(TW - 0.5), 0)]; signs.quad(CELL.strip, x[0], x[1], 2.2, 3.1, W(f - 5, 0, 2)); signs.quad(CELL.strip, x[1], x[0], 2.2, 3.1, W(f + 5, 0, 2)); }
      if (len > 50 && s === Math.floor(len / 2) + 3) { cab(s, 1, 2.02, 2.52, 1.42, 0.02, 0.17, C(0x5f6460)); face('exit', s, 1, 2.27, 1.36, 0.45, 0.18); }
    }
    // a pair of jet fans under the crown: open tubes, hub and blades inside, slung on slanting rods
    if (len >= 40 && len / 2 < p.stop - 2 && len / 2 > p.from + 2 && !english(p, 0)) {
      const s0 = Math.round(len / 2), n = 12, ST = [0xb9bcbd, 0x9a9fa2, 0x2b2d30, 0x6b6e72], HL = 1.45, y0 = 5.52;
      for (const g of [-1.22, 1.22]) {
        const R = (r, d, k) => { const a = ((k + 0.5) / n) * 6.2832; return W(s0 + d / DS, g + Math.cos(a) * r, y0 + Math.sin(a) * r); }, cy = (r0, d0, r1, d1, c, sign, M) => { for (let k = 0; k < n; k++) kit.quad(R(r0, d0, k), R(r0, d0, k + 1), R(r1, d1, k + 1), R(r1, d1, k), typeof c === 'function' ? c(k) : c, M, sign); }, mid = W(s0, g, y0), low = (hex) => (k) => C(hex, k >= n / 2 ? 1.1 : 0.72);
        cy(0.58, -HL, 0.58, HL, low(ST[0]), -1, mid); for (const d of [-HL + 0.09, -0.5, 0.5, HL - 0.09]) { const rr = Math.abs(d) > 1 ? 0.64 : 0.625; cy(rr, d - 0.09, rr, d + 0.09, low(ST[1]), -1, mid); for (const e of [-1, 1]) cy(0.57, d + e * 0.09, rr, d + e * 0.09, C(ST[1], 0.8), -1, W(s0 + d / DS, g, y0)); }
        for (const e of [-1, 1]) { const out = W(s0 + (e * 9) / DS, g, y0); cy(0.51, e * HL, 0.64, e * HL, C(0xd2d4d3), 1, out); cy(0.51, e * HL, 0.49, e * 0.6, C(0x3a3c3e), 1, mid); for (let k = 0; k < n; k++) kit.tri(W(s0 + (e * 0.62) / DS, g, y0), R(0.5, e * 0.6, k), R(0.5, e * 0.6, k + 1), C(k & 1 ? 0x2a2b2d : 0x1b1c1e), out, 1); for (let k = 0; k < n; k++) kit.tri(W(s0 + (e * 1.0) / DS, g, y0), R(0.2, e * 0.64, k), R(0.2, e * 0.64, k + 1), C(ST[3]), out, 1);
          for (const q of [-1, 1]) { const a = W(s0 + (e * 0.95) / DS, g + q * 0.55, y0 + 0.22), ox = g + q * 0.86, b = W(s0 + (e * 1.15) / DS, ox, CY + Math.sqrt(TW * TW - ox * ox)), w = W(s0 + (e * 1.0) / DS, g + q * 0.55, y0 + 0.22), z = W(s0 + (e * 1.2) / DS, ox, b[1]); kit.quad(a, w, z, b, C(0x84888a), W(s0 + (e * 9) / DS, g, y0), 1); kit.quad(a, w, z, b, C(0x55585a), mid, 1); const v = W(s0 + (e * 0.95) / DS, g + q * 0.6, y0 + 0.22), vb = W(s0 + (e * 1.15) / DS, ox + q * 0.05, b[1]); kit.quad(a, v, vb, b, C(0x84888a), out, 1); kit.quad(a, v, vb, b, C(0x55585a), mid, 1); } }
      }
    }
  }

  // ---- gathering light and signs as they are drawn ----
  class Wash { constructor() { this.p = []; this.c = []; } tri(P, K, col, ref) { const [a, b, c] = P, n = new THREE.Vector3().crossVectors(new THREE.Vector3(b[0] - a[0], b[1] - a[1], b[2] - a[2]), new THREE.Vector3(c[0] - a[0], c[1] - a[1], c[2] - a[2])), ok = n.x * (ref[0] - a[0]) + n.y * (ref[1] - a[1]) + n.z * (ref[2] - a[2]) >= 0; for (const k of ok ? [0, 1, 2] : [0, 2, 1]) { this.p.push(...P[k]); this.c.push(col.r * K[k], col.g * K[k], col.b * K[k]); } } quad(A, B, ka, kb, col, ref) { this.tri([A[0], A[1], B[1]], [ka[0], ka[1], kb[1]], col, ref); this.tri([A[0], B[1], B[0]], [ka[0], kb[1], kb[0]], col, ref); } }
  class Signs { constructor() { this.p = []; this.u = []; } quad([x, y, w, hh], l, r, y0, y1) { const u0 = x / 512, u1 = (x + w) / 512, v1 = 1 - y / 512, v0 = 1 - (y + hh) / 512, a = [l[0], y0, l[2]], b = [r[0], y0, r[2]], c = [r[0], y1, r[2]], d = [l[0], y1, l[2]]; this.p.push(...a, ...b, ...c, ...a, ...c, ...d); this.u.push(u0, v0, u1, v0, u1, v1, u0, v0, u1, v1, u0, v1); } }
  const washMat = new THREE.MeshBasicMaterial({ vertexColors: true, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, fog: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 }), signTex = canvasSign(drawSigns, 512, 512), signMat = new THREE.MeshBasicMaterial({ map: signTex });
  for (const m of [washMat, signMat]) m.userData.outlineParameters = { visible: false };

  function build(n, { land, bore, lamps, kit }) {
    const p = plan(n), leaves = { pos: [], rgb: [] }, meshes = [], own = [], wash = new Wash(), signs = new Signs();
    if (!twin) hill(p, land, leaves); for (const m of p.ends) if (m.e === p.te || (p.stop === Infinity && !p.from)) portal(p, m, { land, kit, lamps }, meshes, own); lining(p, { bore, lamps, kit, wash, signs });
    const mesh = (pos, extra, mat, order) => { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); for (const [k, v, s] of extra) g.setAttribute(k, new THREE.Float32BufferAttribute(v, s)); g.computeVertexNormals(); const m = new THREE.Mesh(g, mat); m.userData.keepNormals = true; if (order) m.renderOrder = order; meshes.push(m); };
    if (wash.p.length) mesh(wash.p, [['color', wash.c, 3]], washMat, 0.9); // (before the cars' shadows: blob.js)
    if (signs.p.length) mesh(signs.p, [['uv', signs.u, 2]], signMat);
    return { leaves: leaves.pos.length ? leaves : null, meshes, own };
  }
  const marks = () => tunnels.map((t, n) => { const p = plan(n); return { n, m: t.a * DS, to: (t.b + 1) * DS, L: p.L, crest: Math.round(p.crest), inside: p.inside, light: p.light, ends: p.ends.map((m) => `${m.kind}${m.english ? `/${m.sub}` : ''} ${m.face} open${m.open[-1] ? ' mtn' : ''}${m.open[1] ? ' sea' : ''}`) }; });
  return { build, lights, marks, plan, hillY: (n, u, o) => hillY(plan(n), u, o), mats: [washMat, signMat, signTex] };
}
