// England, the second realm (.claude/skills/english-region, design/zones/england.md):
// what stands along its road. The shore road's promenade railings, benches and beach huts
// and the seafront villas across from them; a boulevard's Georgian and Victorian terraces
// behind area railings, plane trees and the odd church spire, pillar box or phone box; a
// stone village's cottages behind dry stone walls among oaks; the moor's walls, field
// barns, crags and fingerposts. And the realm's backdrop: the fells along the far shore
// and the Tor with its ruined tower.
//
// Sites sit on a fixed grid along the road (GRID samples, each side), each decided from
// its own number alone (hash of its key), tested against the road (limit + margin, on its
// nearest road) and the sites just before it (oriented boxes), so every chunk agrees on
// them; a chunk draws the sites whose middle sample is inside it. Built at land height
// before the lift (each building anchored at its centre, so it moves whole).
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { toon } from './track.js';
import { englishKit } from './english.js';

const GRID = 12; // samples per site cell (24 m)
// Palette (design/zones/england.md, sampled from the reference photos)
const COTS = [0xbfa271, 0xc4a877, 0xb59866], GRIT = [0x7a7260, 0x857c69, 0x6f6857];
const SEA_IRON = 0x2a6468, TREE = [0x55833e, 0x4d7a3c, 0x5f8a44, 0x497439];

// Oriented-box overlap (separating axes): boxes { x, z, yaw, hw, hd }.
function obbOverlap(a, b, grow = 0) {
  const axes = [a.yaw, a.yaw + Math.PI / 2, b.yaw, b.yaw + Math.PI / 2];
  const corners = (q) => { const c = Math.cos(q.yaw), s = Math.sin(q.yaw), w = q.hw + grow, d = q.hd + grow; return [[-w, -d], [w, -d], [w, d], [-w, d]].map(([lx, lz]) => [q.x + lx * c + lz * s, q.z - lx * s + lz * c]); };
  const A = corners(a), B = corners(b);
  for (const t of axes) {
    const ax = Math.sin(t), az = Math.cos(t);
    const pa = A.map(([x, z]) => x * ax + z * az), pb = B.map(([x, z]) => x * ax + z * az);
    if (Math.max(...pa) < Math.min(...pb) || Math.max(...pb) < Math.min(...pa)) return false;
  }
  return true;
}

export function createEngland(ctx) {
  const { S, DS, HALF, VAL, MTN, pt, landPt, liftY, landHeightXZ, heightAt, nearest, limit, regionW, eng, random, hash, ch, tunnelNear, absK, noise } = ctx;
  const KINDS = ['boulevard', 'cotswold', 'moor', 'shore'];
  const cache = new Map(), churchCache = new Map();
  const TERRACE = new Set(['georgian', 'victorian', 'villa', 'row']);
  // Field walls: one straight out from the verge every FIELD samples (clear of the poles,
  // which come every 18), a back wall along the road at BACK m out, closing the parcels.
  const FIELD = 45, FIELD_AT = 4;
  const fieldLine = (i) => ((i - FIELD_AT) % FIELD + FIELD) % FIELD === 0;
  const fieldGap = (i) => { const m = ((i - FIELD_AT) % FIELD + FIELD) % FIELD; return Math.min(m, FIELD - m); }; // samples to the nearest line
  const BACK = (side) => HALF + (side === VAL ? 34 : 17);
  const rnd = (name, ...k) => random(Math.floor(hash(ch(name), ...k) * 4294967296) | 0);

  // ---- the plan ----
  function site(k, side) {
    const key = k * 2 + (side > 0 ? 1 : 0);
    if (cache.has(key)) return cache.get(key);
    let s = null;
    const i = k * GRID + GRID / 2;
    const kind = KINDS.find((q) => regionW(i - GRID, q) > 0.99 && regionW(i + GRID, q) > 0.99);
    if (kind && !tunnelNear(i, GRID + 4)) s = plan(k, side, i, kind);
    // (never into a site just before it: on a bend's inside the cells fan in. A terrace
    // house is narrowed to fit, as a real terrace's plots taper round a bend; anything else goes)
    if (s) for (let q = 1; q <= 3 && s; q++) {
      const o = site(k - q, side);
      // (a terrace shares its party wall with the house before it: touching is fine)
      const grow = () => (TERRACE.has(s.type) && o.type === s.type ? -0.02 : 0.3);
      while (o && s && obbOverlap(s, o, grow())) { if (!TERRACE.has(s.type) || s.w < 6) s = null; else { s.w -= 0.5; s.hw = Math.max(s.w, s.yard) / 2; } }
    }
    if (cache.size > 20000) cache.clear();
    cache.set(key, s);
    return s;
  }
  // A plot straight out from the road at sample i, facing it (local +z toward the road, its
  // front at lz = d/2). (Not world.js plotFrame: its landPt runs along world x past NEAR,
  // which on an angled road skews a plot against the road and pulls it in by cos(heading).)
  function frame(i, side, offF, d) {
    const p = S(i), nx = Math.cos(p.h) * side, nz = -Math.sin(p.h) * side, o = offF + d / 2;
    const cx = p.x + nx * o, cz = p.z + nz * o;
    const yaw = Math.atan2(-nx, -nz), fx = Math.sin(yaw), fz = Math.cos(yaw), rx = Math.cos(yaw), rz = -Math.sin(yaw);
    const at = (lx, lz) => [cx + rx * lx + fx * lz, cz + rz * lx + fz * lz];
    at.yaw = yaw;
    at.local = (x, z) => [(x - cx) * rx + (z - cz) * rz, (x - cx) * fx + (z - cz) * fz];
    return at;
  }
  // a cell's frontage on a curve: its chord at the front line `off` out (cells c0 … c1)
  const chordOf = (k0, k1, side, off) => { const a = pt(k0 * GRID, side * off, 0), b = pt(k1 * GRID + GRID, side * off, 0); return Math.hypot(b[0] - a[0], b[2] - a[2]); };
  // The boulevard's church: at most one per 14 cells, where the road is near level, in a churchyard three cells wide, set back.
  // Its side: the hashed one, else the other if it won't fit there.
  const spireOf = (b) => b * 14 + Math.floor(hash(ch('spire'), b) * 14);
  const churchNear = (k) => { for (const b of new Set([Math.floor((k - 1) / 14), Math.floor((k + 1) / 14)])) { const kc = spireOf(b); if (Math.abs(k - kc) <= 1 && hash(ch('spireHere'), b) < 0.6) return kc; } return null; };
  function churchSide(kc) {
    if (churchCache.has(kc)) return churchCache.get(kc);
    const pref = hash(ch('spireSide'), kc) < 0.5 ? VAL : MTN;
    let out = 0;
    for (const side of [pref, -pref]) if (plan(kc, side, kc * GRID + GRID / 2, 'boulevard', true)) { out = side; break; }
    if (churchCache.size > 2000) churchCache.clear();
    churchCache.set(kc, out);
    return out;
  }
  function plan(k, side, i, kind, asChurch = false) {
    const r = rnd(`eng${side}`, k);
    const u = r();
    let type = null, w = 0, d = 0, offF = 0, H = 6, yard = 0;
    const chord = (off) => chordOf(k, k, side, off);
    if (kind === 'boulevard') {
      const block = Math.floor(k / 5); // (a terrace keeps one style for ~120 m)
      const kc = asChurch ? k : churchNear(k);
      if (asChurch) { type = 'church'; w = 46; d = 14.4; offF = HALF + 11.5; H = 36; yard = Math.min(chordOf(k - 1, k + 1, side, HALF + 3) * 0.95, 47); if (yard < 46) return null; }
      else if (kc != null && churchSide(kc) === side) return k === kc ? plan(k, side, i, kind, true) : null; // (the churchyard's cells)
      else if (u < 0.92) {
        type = hash(ch('engStyle'), block, side) < 0.55 ? 'georgian' : 'victorian';
        offF = HALF + (type === 'georgian' ? 8.6 : 10.2); d = type === 'georgian' ? 11 : 9; w = chord(offF); H = type === 'georgian' ? 15 : 10;
      }
    } else if (kind === 'cotswold') {
      // a village core: cottages joined in rows on one building line; between the cores,
      // fields with the odd barn or a cottage on its own
      const vq = Math.floor(k / 22);
      if (noise('village', i, 90) > -0.32 && k === vq * 22 + Math.floor(hash(ch('vchurch'), vq) * 22) && side === (hash(ch('vchurchSide'), vq) < 0.5 ? VAL : MTN)) { type = 'church'; w = 11.5; d = 22; offF = HALF + 9; H = 23; yard = Math.min(23, chord(HALF + 3) * 0.95); } // (the village's own church, a small one)
      else if (noise('village', i, 90) > -0.16) { if (u < 0.9) { type = 'row'; w = chord(HALF + 4.2); d = 5.8; offF = HALF + 4.2; H = 9; } }
      else if (u < 0.12) { type = 'cottage'; w = 7 + r() * 3; d = 5.8; offF = HALF + 4.5 + r() * 2; H = 9; }
      else if (u < 0.3) { type = 'barn'; w = 9 + r() * 3; d = 6; offF = HALF + 8 + r() * 6; H = 8; }
    } else if (kind === 'moor') {
      if (u < 0.07) { type = 'barn'; w = 8 + r() * 3; d = 5.6; offF = HALF + 9 + r() * 22; H = 7; }
    } else if (kind === 'shore') {
      // the huts in one row along the shingle, a gap at the cell's end for the steps down
      if (side === VAL) { if (u < 0.86 && noise('hutRun', i, 62) > -0.12) { // (in runs, with open beach between them)
        type = 'huts'; offF = HALF + 13; d = 2.4; w = 2.9 * (Math.floor(chord(offF) / 2.9) - 1); H = 3; } }
      else if (noise('seafront', i, 60) > -0.1 && u < 0.9) { type = 'villa'; offF = HALF + 14; d = 12; w = chord(offF); H = 17; }
    }
    if (!type || w < 5) return null;
    const at = frame(i, side, offF, d);
    // clear of the road: every corner and the front's middle, against its own nearest road
    const front = type === 'georgian' || type === 'villa' ? 1.8 : type === 'victorian' ? 2.8 : type === 'church' ? offF - HALF - 3 : 0.6; // (the area railings / front garden / churchyard)
    const ww = Math.max(w, yard);
    for (const a of [-ww / 2, 0, ww / 2]) for (const b of [-d / 2, d / 2 + front]) {
      const [x, z] = at(a, b), hh = nearest(x, z, { i });
      if (Math.sign(hh.d) !== side || side * hh.d < limit(hh.i, side) + 0.8) return null;
    }
    let lo = Infinity, hi = -Infinity;
    for (const a of [-w / 2, 0, w / 2]) for (const b of [-d / 2, 0, d / 2]) { const [x, z] = at(a, b), y = landHeightXZ(x, z, side, i, true); lo = Math.min(lo, y); hi = Math.max(hi, y); }
    if (type === 'church') { // (the churchyard is levelled to the church's floor: none of it may rise above)
      for (const a of [-yard / 2, -yard / 4, 0, yard / 4, yard / 2]) for (const b of [d / 2, d / 2 + front / 2, d / 2 + front]) { const [x, z] = at(a, b), y = landHeightXZ(x, z, side, i, true); lo = Math.min(lo, y); hi = Math.max(hi, y); }
      if (hi - lo > 3.5) return null;
      // (on a hill the yard is level with its upper end, walled up at the lower)
      const zs = [-yard / 2, 0, yard / 2].map((a) => liftY(0, at(a, d / 2)[1])), up = Math.max(...zs) - zs[1], down = zs[1] - Math.min(...zs);
      if (up > (kind === 'cotswold' ? 0.9 : 1.7) || down > 2.8) return null;
    }
    // (a seafront villa stands on the foot of the bank: its floor at the front, its back dug in)
    if (type !== 'church' && hi - lo > (type === 'barn' || type === 'cottage' || type === 'row' ? 2.2 : type === 'huts' ? 1.2 : type === 'villa' ? 6 : 1.6)) return null;
    const [x, z] = at(0, 0);
    const doorX = (r() - 0.5) * Math.max(0, w - 3); // (a cottage's door: the verge wall opens opposite it)
    return { k, i, side, kind, type, w, d, offF, H, yard, frame: at, x, z, yaw: at.yaw, hw: ww / 2, hd: d / 2 + front / 2, lo, pad: type === 'villa' ? lo : type === 'huts' ? landHeightXZ(Math.round(x), Math.round(z), side, i) : hi, // (the huts: on the shingle as lift() will find it, to the metre)
      doorX, seed: r() };
  }

  // Where a village plot's doors are along its front: a row is several cottages, each with its own; the verge wall opens opposite each.
  function doorsOf(s) {
    if (s.type === 'church' && s.kind === 'cotswold') return [0];
    if (s.type === 'cottage') return [Math.max(-s.w / 2 + 1.2, Math.min(s.w / 2 - 1.2, s.doorX))];
    if (s.type !== 'row') return [];
    const n = Math.max(1, Math.round(s.w / 8)), w = s.w / n; return Array.from({ length: n }, (_, b) => -s.w / 2 + (b + 0.5) * w + (hash(ch('rowDoor'), s.k * 4 + b, s.side) - 0.5) * (w - 3.2));
  }

  // ---- drawing ----
  function* draw(D, i0, i1) { // (in steps, as every chunk is built: world.js make)
    const { props: P, rand, grove, kit } = D, E = englishKit(kit), B = kit.B;
    const tone = (hex, a = 0.08) => new THREE.Color(hex).multiplyScalar(1 + (rand() - 0.5) * a).getHex();
    const pick = (arr) => arr[Math.floor(rand() * arr.length)];
    const yawAt = (i) => { const p = S(i); return p.h; };
    const ground = (i, side, off) => heightAt(i, side, off);
    const placed = [];
    for (let k = Math.floor(i0 / GRID) - 1; k <= Math.ceil(i1 / GRID) + 1; k++) for (const side of [VAL, MTN]) {
      const s = site(k, side);
      if (!s) continue;
      placed.push(s);
      if (s.i < i0 || s.i >= i1) continue;
      building(s); yield 'england house';
    }
    // the gap at a hut row's +x end: the sample the steps come down at, and the sea wall's distance out there
    function hutGap(s) {
      const [x, z] = s.frame(s.w / 2 + 1.45, s.d / 2), ig = nearest(x, z, { i: s.i }).i;
      const R = landPt(ig, VAL, HALF + 5.6, 0), off = Math.abs(nearest(R[0], R[2], { i: ig }).d);
      return { ig, off };
    }
    const stairs = new Set(placed.filter((s) => s.type === 'huts').map((s) => hutGap(s).ig)); // (the railing opens there)
    const doorAt = new Set(placed.flatMap((s) => doorsOf(s).map((u) => { const [x, z] = s.frame(u, s.d / 2); return s.side * 100000 + nearest(x, z, { i: s.i }).i; }))); // (the verge wall opens there)
    const clearOfSites = (x, z, r) => !placed.some((s) => { const [lx, lz] = s.frame.local(x, z); if (s.type === 'church') return Math.abs(lx) < s.hw + r && lz > -s.d / 2 - r - 2 && lz < s.d / 2 + s.offF - HALF; return Math.abs(lx) < s.w / 2 + r && Math.abs(lz) < s.d / 2 + r + 2; });

    // A building in its plot frame (english.js; +w toward the road, its front at w = d / 2).
    function building(s) {
      const at = s.frame, r = random(Math.floor(s.seed * 4294967296) | 0), W = s.w, d = s.d, F = d / 2, block = Math.floor(s.k / 5), h = (n) => hash(ch('engRow' + n), block, s.side);
      const gAt = (u, w) => { const [x, z] = at(u, w); return landHeightXZ(x, z, s.side, s.i); }, lifted = (u, w, y) => { const [x, z] = at(u, w); return liftY(y, z); };
      // On a slope each house stands level by the higher end of its own front; the ground is told from there (`level` before each).
      let own = 0; const ground = (u, w) => lifted(u, w, gAt(u, w)) - own;
      const level = (u0, u1, w) => { const a = lifted(u0, w, s.pad), b = lifted(u1, w, s.pad), u = a >= b ? u0 : u1; own = Math.max(a, b); B.anchor = at(u, w); return a - b; }, low = (u0, u1, w0, w1) => Math.min(...[u0, (u0 + u1) / 2, u1].flatMap((u) => [w0, (w0 + w1) / 2, w1].map((w) => ground(u, w))));
      // The neighbours in the row: one sharing each end wall, if it is the same kind of house
      const mate = (end) => { for (const q of [-1, 1]) { const o = site(s.k + q, s.side); if (o && o.type === s.type && Math.sign(at.local(o.x, o.z)[0]) === end) return o; } return null; };
      kit.place(s.x, s.pad, s.z, s.yaw);
      const fallL = s.type === 'huts' ? 0 : level(-W / 2, W / 2, F), free = [-1, 1].map((e) => !mate(e) || (e < 0 ? fallL : -fallL) > 0.12 ), foot = low(-W / 2, W / 2, -F, F); // [left end, right end]: the end of a terrace, or standing over the next house down the hill
      if ((s.lo < s.pad - 0.05 || foot < -0.05) && s.type !== 'huts' && !(Math.abs(fallL) >= 0.3 && ['georgian', 'villa', 'victorian', 'row'].includes(s.type))) B.box(-W / 2 - 0.05, W / 2 + 0.05, foot - 0.4, 0, -F - 0.05, F + 0.05, s.type === 'georgian' ? 0x9c7f50 : 0x8b8579); // the plinth over the fall
      const green = (u0, u1, w, o) => { const n = [Math.sin(s.yaw), Math.cos(s.yaw)], m = Math.max(1, Math.round((u1 - u0) / 1.1)); grove.hedge(Array.from({ length: m + 1 }, (_, q) => { const u = u0 + (u1 - u0) * q / m, [x, z] = at(u, w); return { p: [x, s.pad + Math.min(0.02, gAt(u, w) - s.pad), z], n, w: r() }; }), o); };
      // A terrace on a slope steps house by house, each on its own level; on the flat the block is drawn whole.
      const terrace = (width, draw) => {
        if (Math.abs(fallL) < 0.3) { draw({ W, free, ground }, 0); return; }
        const n = Math.max(2, Math.round(W / width)), w = W / n, tints = [r(), r()];
        for (let b = 0; b < n; b++) { const u0 = -W / 2 + b * w, c = u0 + w / 2, down = level(u0, u0 + w, F), lo = low(u0, u0 + w, -F, F); if (lo < -0.05) B.box(u0 - 0.05, u0 + w + 0.05, lo - 0.4, 0, -F - 0.05, F + 0.05, s.type === 'georgian' ? 0x9c7f50 : 0x8b8579); B.within(c, 0, 0, 0, () => draw({ W: w, houses: 1, from: b, tints, free: [b === 0 ? free[0] : down > 0.05, b === n - 1 ? free[1] : down < -0.05], ground: (u, v) => ground(u + c, v) }, c)); }
      };
      if (s.type === 'georgian') terrace(6.2, (o) => E.georgian({ D: d, r, style: h(0) < 0.34 ? 'brick' : 'bath', mid: ((s.k % 5) + 5) % 5 === 2, pierced: h(1) < 0.55, balcony: h(2) < 0.5, ...o }));
      else if (s.type === 'villa') { const q = h(3), turret = free[1] && r() < 0.45; terrace(6.2, (o) => E.georgian({ D: d, r, sea: { bow: q < 0.42 ? 'full' : q < 0.68 ? 'mid' : null, tent: h(4) < 0.5, first: ((s.k * 5) % 6 + 6) % 6, turret: turret && (o.from ?? 0) === 0 && !o.houses }, pierced: h(1) < 0.4, ...o })); }
      else if (s.type === 'victorian') terrace(5.2, (o, c) => { for (const [a, b, w] of E.victorian({ D: d, r, kind: h(5) < 0.3 ? 0 : h(5) < 0.6 ? 1 : 2, brick: h(6), ...o })) if (b - a > 0.6) green(a + c, b + c, w, { d: 0.55, h: 0.95, rough: 0.05, hex: [0x3f6236, 0x476b3a, 0x3a5a34][Math.floor(r() * 3)] }); });
      else if (s.type === 'church') {
        const village = s.kind === 'cotswold', Y = s.yard, wz = F + s.offF - HALF - (village ? 3.7 : 5); level(-Y / 2, Y / 2, wz); let lo = low(-Y / 2, Y / 2, -F, F); for (const a of [-Y / 2, -Y / 4, 0, Y / 4, Y / 2]) for (const b of [F, (F + wz) / 2, wz]) lo = Math.min(lo, ground(a, b));
        const z1 = wz - (village ? 0.5 : 0.25), zb = village ? F - 0.5 : -F, c = COTS[Math.floor(r() * 3)], base = Math.min(lo, ground(0, wz + 0.4)) - 0.3; B.box(-Y / 2, Y / 2, lo - 0.5, 0.01, zb, z1, 0x8b8579, { open: 'bt' }); { const n = Math.round(Y / 3), m = Math.max(2, Math.round((z1 - zb) / 3)); for (let q = 0; q < n; q++) for (let k = 0; k < m; k++) { const P2 = (e, t) => [-Y / 2 + Y * e / n, 0.02, zb + (z1 - zb) * t / m]; B.quad(P2(q, k + 1), P2(q + 1, k + 1), P2(q + 1, k), P2(q, k), [0x6f8f4a, 0x688846, 0x76964e][(q * 2 + k * 5 + (q >> 1)) % 3]); } } // the yard, level with the church's floor
        E.church({ D: d, r, spire: !village, yard: Y, wz, ground, along: village ? 0 : h(7) < 0.5 ? -1 : 1 });
        if (!village) for (const e of [-1, 1]) { const a0 = 1.75, n = Math.floor((Y / 2 - a0) / 2), l = (Y / 2 - a0) / n; if (base < -0.3) B.box(Math.min(e * a0, e * Y / 2), Math.max(e * a0, e * Y / 2), base, -0.1, wz - 0.33, wz + 0.33, 0x8f8468); for (let q = 0; q < n; q++) { const u = e > 0 ? a0 + q * l : -Y / 2 + q * l; E.wall([u, 0, wz], [u + l, 0, wz], [0, 1], (t) => hash(ch('yardWall'), s.k * 40 + q + (e > 0 ? 20 : 0), t), { hex: c }); } }
        const dr = -ground(0, wz + 1.6); if (dr > 0.2) E.steps(0, 0.02, wz + 1.25, 2.4, dr);
        for (const e of [-1, 1]) { const [x, z] = at(e * (Y / 2 - 4) * (village ? 0.8 : 0.45), F + (wz - F) * 0.42); grove.put('yew', r(), x, s.pad + own - liftY(s.pad, z), z, r() * 6, village ? 1 : 1.25, village ? 1 : 1.25, 0x2a4230); }
      } else if (s.type === 'cottage' || s.type === 'row') {
        const doors = doorsOf(s), n = doors.length, w = W / n, out = F + s.offF - HALF - 1.45;
        doors.forEach((doorU, b) => { const u = -W / 2 + (b + 0.5) * w, first = b === 0, last = b === n - 1; if (n > 1) { level(u - w / 2, u + w / 2, F); const lo = low(u - w / 2, u + w / 2, -F, F); if (lo < -0.05) B.box(u - w / 2 - 0.05, u + w / 2 + 0.05, lo - 0.4, 0, -F - 0.05, F + 0.05, 0x8b8579); } E.cottage({ u, W: w, D: d, r, ends: [first && free[0], last && free[1]], stacks: [first && free[0], true], doorU, ground, out, drop: 0.55 * r(), row: n > 1 }); for (const [a, c] of [[u - w / 2 + 0.3, doorU - 0.95], [doorU + 0.95, u + w / 2 - 0.3]]) if (c - a > 0.7 && r() < 0.75) { const f = [0xd98aa8, 0xe9e4ee, 0xa98fd0, 0xe6c76a][Math.floor(r() * 4)]; green(a, c, F + 0.42, { d: 0.5, h: 0.42, rough: 0.22, hex: 0x567a40, bloom: (k) => (hash(ch('bed'), s.k * 9 + b, k) < 0.24 ? f : null) }); } });
      } else if (s.type === 'barn') E.barn({ W, D: d, r, moor: s.kind === 'moor', ground });
      else if (s.type === 'huts') {
        E.huts({ W, D: d, r });
        // the steps down from the promenade to the shingle, in the gap at the row's end (anchored on the promenade, so they move with the road where it dips
        // to the sea; their foot is where the lifted shingle will be, measured from there)
        const gp = hutGap(s), gx = W / 2 + 1.45, top = heightAt(gp.ig, VAL, HALF + 5.45), bot = gAt(gx, F + 1), z0 = F + s.offF - gp.off, z1 = F + 1, [wx, wz] = at(gx, z0), lb = liftY(bot, wz) - (liftY(top, wz) - top), H = top - lb, L = z0 - z1;
        if (H > 0.4) { kit.place(wx, lb, wz, s.yaw); const n = Math.min(30, Math.ceil(H / 0.17)); for (let q = 0; q < n; q++) B.box(-0.75, 0.75, -0.4, H * (1 - q / n), -(q + 1) * L / n, -q * L / n, q % 2 ? 0xb5ae9e : 0xaca595); B.quad([-0.95, H + 0.75, 0], [-0.75, H + 0.75, 0], [-0.75, 0.7, -L], [-0.95, 0.7, -L], 0xc2bbab, [0, -9, 0]); for (const [u, e] of [[-0.95, -1], [-0.75, 1]]) B.quad([u, -0.4, 0], [u, H + 0.75, 0], [u, 0.7, -L], [u, -0.4, -L], 0xb0a999, [u - e, 1, -L / 2]); B.bar([0.68, H + 1.0, 0], [0.68, 0.95, -L], 0.06, 0.06, SEA_IRON); for (let q = 0; q <= 3; q++) B.bar([0.68, H * (1 - q / 3), -L * q / 3], [0.68, H * (1 - q / 3) + 0.97, -L * q / 3], 0.06, 0.06, SEA_IRON); }
      }
    }

    // ---- the roadside, sample by sample ----
    const kindOf = (i) => KINDS.find((q) => regionW(i, q) > 0.5);
    const hedged = (i, kind) => kind === 'cotswold' && hash(ch('hedged'), Math.floor(i / 34)) < 0.36; // (a third of the village's walls are hedges)
    const along = (i, side, off) => landPt(i, side, off, ground(i, side, off)); // (on the land's own lines: the promenade's edge)
    const out = (i, side, off) => { const [x, , z] = pt(i, side * off, 0); return [x, landHeightXZ(x, z, side, i), z]; }; // (straight out along the road's normal)
    const clearOfFacades = (x, z, r) => !placed.some((s) => { const [lx, lz] = s.frame.local(x, z); return Math.abs(lx) < s.w / 2 + r && Math.abs(lz) < s.d / 2 + r; });
    const seed = (n) => random(Math.floor(hash(ch('street'), n) * 4294967296) | 0), flatOn = () => { kit.place(0, 0, 0, 0); B.anchor = null; };
    const shelterAt = (i) => ((i % 286) + 286) % 286 === 144; // (half-way between two lamps: they stand every 11 samples, from 7)
    const fieldWall = (A, B2, col, n) => { flatOn(); E.fieldWall(A, B2, col, (q) => hash(ch('fieldWall'), n, q)); };
    for (let i = i0; i < i1; i++) {
      if (i % 8 === 0 && i > i0) yield 'england verge';
      const j = i + 1, a = S(i), b = S(j);
      if (a.tun >= 0 || b.tun >= 0 || a.br >= 0 || b.br >= 0) continue;
      const kind = kindOf(i);
      if (!kind || kindOf(j) !== kind || tunnelNear(i, 2)) continue;
      for (const side of [VAL, MTN]) {
        if (kind === 'shore' && side === VAL) {
          // the promenade railings: two rails on cast-iron standards every 2 m, open where steps go down
          const off = HALF + 5.45, A = along(i, side, off), B = along(j, side, off);
          const gone = stairs.has(i) || (S(j).tun >= 0); flatOn(); E.rail(A, B, { end: gone || stairs.has(i - 1), open: gone });
          let nearShelter = false;
          for (let d = -5; d <= 5; d++) if (shelterAt(i + d)) nearShelter = true;
          if (shelterAt(i)) { const [x, y, z] = along(i, VAL, HALF + 3.35); kit.place(x, y, z, yawAt(i) + Math.PI / 2); E.shelter(seed(i)); }
          else if (((i % 20) + 20) % 20 === 0 && !nearShelter && (((i - 7) % 11) + 11) % 11 >= 3 && (((i - 7) % 11) + 11) % 11 <= 8) { // (never at a lamp: they stand every 11 samples, from 7) // a bench facing the sea
            const [x, y, z] = along(i, side, HALF + 4.4), yaw = yawAt(i) + Math.PI / 2;
            kit.place(x, y, z, yaw); E.bench();
          }
          continue;
        }
        if (kind === 'boulevard') {
          // plane trees along the pavement, every 16 m, the sides staggered (their crowns clear of the facades)
          if (((i + (side > 0 ? 0 : 4)) % 8 + 8) % 8 === 0) {
            const [x, y, z] = along(i, side, HALF + 2.5);
            if (clearOfFacades(x, z, 4.8)) {
              const yaw = yawAt(i); tree(x, y, z, 1.7, 'plane'); // (in a square of earth with a stone edging)
              P.add(new THREE.BoxGeometry(1.5, 0.05, 1.5), 0x9a9184, x, y + 0.005, z, yaw); P.add(new THREE.BoxGeometry(1.26, 0.05, 1.26), 0x5a4a38, x, y + 0.02, z, yaw);
            }
          }
          if (side === MTN && ((i % 198) + 198) % 198 === 133) street(i, side, 'pillar'); // (between two lamps)
          if (side === VAL && ((i % 140) + 140) % 140 === 70) street(i, side, 'phone');
          continue;
        }
        // stone walls along the verge: the shore's low sea-front wall, the village's and moor's dry
        // stone. A field gate beside each field wall now and then (none onto the moor's falling
        // sea side), and a gateway at each cottage's path.
        const lay = side === VAL ? S(i).lay : 0, A = along(i, side, HALF + 1.35 + lay), B = along(j, side, HALF + 1.35 + (side === VAL ? S(j).lay : 0)), key = side * 100000; // (round the back of a lay-by)
        const gm = ((i - FIELD_AT - 1) % FIELD + FIELD) % FIELD;
        const gate = kind !== 'shore' && !(kind === 'moor' && side === VAL) && gm < 2 && hash(ch('gate'), Math.floor((i - FIELD_AT - 1) / FIELD), side) < 0.5;
        const door = kind === 'cotswold' && (doorAt.has(key + i) || doorAt.has(key + j));
        if (!gate && !door && hedged(i, kind)) { // a hedge of hawthorn in place of the wall
          rand(); rand(); for (let q = 0; q < 8; q++) rand();
          const w = (q) => hash(ch('hedgeW'), q, side), nx = Math.cos(S(i).h) * side, nz = -Math.sin(S(i).h) * side, up = (V) => [V[0], V[1] - 0.1, V[2]];
          const M = [(A[0] + B[0]) / 2, (A[1] + B[1]) / 2 - 0.1, (A[2] + B[2]) / 2];
          grove.hedge([{ p: up(A), n: [nx, nz], w: w(i * 2) }, { p: M, n: [nx, nz], w: w(i * 2 + 1) }, { p: up(B), n: [nx, nz], w: w(j * 2) }], { d: 1.15, h: 1.4, rough: 0.14, hex: new THREE.Color([0x4a7038, 0x527a3c, 0x446a36][Math.floor(w(Math.floor(i / 3)) * 3)]).getHex() });
        } else if (!gate && !door) {
          if (kind === 'shore') { P.beam([A[0], A[1] - 0.15, A[2]], [B[0], B[1] - 0.15, B[2]], 0.9, 0.62, 0xb5ae9e); P.beam([A[0], A[1] + 0.75, A[2]], [B[0], B[1] + 0.75, B[2]], 0.2, 0.44, 0x9c968a); } // the sea front's low wall and its coping
          else { // dry stone: its faces leaning in, stones on edge along the top; its colour drifts over some 20 m
            const L = kind === 'moor' ? GRIT : COTS, f = i / 11, q = Math.floor(f), c = new THREE.Color(L[Math.floor(hash(ch('wallC'), q, side) * 3)]).lerp(new THREE.Color(L[Math.floor(hash(ch('wallC'), q + 1, side) * 3)]), f - q), l = Math.hypot(B[0] - A[0], B[2] - A[2]) || 1, sg = Math.sign((S(i).x - A[0]) * -(B[2] - A[2]) + (S(i).z - A[2]) * (B[0] - A[0])) || 1;
            flatOn(); E.wall(A, B, [-(B[2] - A[2]) / l * sg, (B[0] - A[0]) / l * sg], (n) => hash(ch('stone'), i * 2 + (side > 0 ? 1 : 0), n), { hex: c.getHex(), lean: hash(ch('capLean'), i >> 5, side) < 0.5 ? 0.05 : -0.05 });
          }
        } else if (gate && gm === 0) { // a field gate: stone posts, wood in the village, tube on the moor; one in five stands open
          const g = seed(i * 2 + (side > 0 ? 1 : 0)), dx = B[0] - A[0], dz = B[2] - A[2], fwd = Math.atan2(-dz, dx), inward = Math.sin(fwd) * (S(i).x - A[0]) + Math.cos(fwd) * (S(i).z - A[2]) > 0; // (+w toward the road)
          const E0 = inward ? A : along(i + 2, side, HALF + 1.35 + (side === VAL ? S(i + 2).lay : 0)); kit.place(E0[0], E0[1], E0[2], inward ? fwd : fwd + Math.PI); E.gate({ L: 2 * DS, metal: kind === 'moor', stone: (kind === 'moor' ? GRIT : COTS)[0], r: g, open: g() < 0.2 });
        }
        if (kind === 'cotswold' && (doorAt.has(key + i + 1) !== doorAt.has(key + i - 1)) && !doorAt.has(key + i)) // a gatepost at each side of a cottage's gateway
          { kit.place(A[0], A[1], A[2], Math.atan2(B[0] - A[0], B[2] - A[2])); kit.B.box(-0.24, 0.24, -0.4, 1.5, -0.16, 0.16, 0xc8ab78, { inset: 0.02 }); kit.B.box(-0.29, 0.29, 1.5, 1.62, -0.21, 0.21, 0xd2ba8a, { inset: 0.05, open: '' }); }
        if (kind === 'shore' || tunnelNear(i, 14)) continue; // (no field wall down into a river's ravine by a bridge)
        // The fields: a wall straight out from the verge every FIELD samples to a back wall
        // along the road, so each parcel is closed. Each piece is drawn only where it is clear
        // of the buildings, along its whole length.
        const Ob = BACK(side), col = kind === 'moor' ? GRIT[1] : COTS[1];
        const clear = (P0, P1) => clearOfSites(P0[0], P0[2], 0.6) && clearOfSites(P1[0], P1[2], 0.6) && clearOfSites((P0[0] + P1[0]) / 2, (P0[2] + P1[2]) / 2, 0.6);
        const own = (Q) => { const h = nearest(Q[0], Q[2], { i }); return Math.sign(h.d) === side && side * h.d > limit(h.i, side) + 1 && Math.abs(h.i - i) < 40; };
        if (fieldLine(i)) {
          const F0 = HALF + 1.7 + lay, n = Math.ceil((Ob - F0) / 4);
          let prev = out(i, side, F0);
          for (let q = 1; q <= n; q++) {
            const cur = out(i, side, F0 + ((Ob - F0) * q) / n);
            if (clear(prev, cur) && own(cur)) fieldWall(prev, cur, col, i * 50 + q);
            prev = cur;
          }
        }
        const A2 = out(i, side, Ob), B2 = out(j, side, Ob);
        if (Math.hypot(B2[0] - A2[0], B2[2] - A2[2]) > 1 && clear(A2, B2) && own(A2) && own(B2)) fieldWall(A2, B2, col, i * 50 + 40 + side); // (none where a tight bend folds it back)
        const fm = ((i % 260) + 260) % 260;
        if (kind === 'moor' && side === MTN && ((fm === 100 && fieldGap(i) > 3) || (fm === 106 && fieldGap(i - 6) <= 3))) street(i, side, 'finger');
      }
    }
    // trees and rocks off the road: oaks in the village's fields (never two crowns in one), a lone
    // thorn and crags on the moor (clear of the walls)
    yield 'england fields';
    const oaks = [];
    for (const side of [VAL, MTN]) {
      for (let n = 0; n < 9; n++) {
        const i = i0 + Math.floor(rand() * (i1 - i0)), kind = kindOf(i), r0 = rand(), o = rand(), sz = 0.5 + rand() * 1.3;
        if (!kind || kind === 'boulevard' || kind === 'shore' || tunnelNear(i, 4)) continue;
        const off = HALF + 4 + o * (side === VAL ? 44 : 15), Ob = BACK(side), [x, y1, z] = out(i, side, off), y = y1 - 0.2;
        if (!clearOfSites(x, z, 4)) continue;
        const R = kind === 'cotswold' ? 1.2 : r0 < 0.12 ? 0.8 : sz * 1.3 + 0.3; // (the trunk, or the crag's reach)
        if ((fieldGap(i) * DS < R + 0.4 && off < Ob) || Math.abs(off - Ob) < R + 0.4 || off - HALF - 1.7 - (side === VAL ? S(i).lay : 0) < R) continue;
        if (kind === 'cotswold') {
          if (r0 >= 0.6 || oaks.some((q) => Math.hypot(q[0] - x, q[1] - z) < 11)) continue;
          oaks.push([x, z]); tree(x, y, z, 1 + rand() * 0.4, 'oak');
        } else if (r0 < 0.12) tree(x, y, z, 0.55, 'thorn');
        else if (r0 < 0.75) { tone(0x8b8579, 0.15); rand(); } // (its rocks: moor.js; the draws of rand() still taken, so nothing after moves)
      }
    }

    // A tree: trunk and a crown of faceted puffs (plane: a tall clean stem, its crown lifted
    // over the lamps, pruned narrow along the street; oak: broad; thorn: small and bent with
    // the wind off the sea).
    function tree(x, y, z, s, sort) { // (trees.js draws it; the old one's draws of rand() are still taken, so nothing after moves)
      for (let n = sort === 'plane' ? 19 : sort === 'thorn' ? 11 : 26; n > 0; n--) rand();
      const key = Math.round(x * 8) + Math.round(z * 8) * 7919, h = (q) => hash(ch('englishTree'), key, q), c = new THREE.Color(TREE[Math.floor(h(0) * TREE.length)]).multiplyScalar(0.94 + 0.12 * h(1)).getHex();
      const k = sort === 'plane' ? s / 1.7 : sort === 'oak' ? 0.82 + 0.2 * (s - 1) + 0.12 * h(2) : 0.95 + 0.4 * h(2);
      // (a thorn is swept by the wind off the sea: its lean, −x, inland)
      grove.put(sort, h(3), x, y, z, sort === 'thorn' ? (h(4) - 0.5) * 0.5 : h(4) * 6.28, k, k * (0.96 + 0.1 * h(5)), c, [0.8, 0.86, 0.95, 0.98, 0.6][Math.floor(h(6) * 5)]); // (rust and straw: no crimson in England)
    }
    // Street furniture (english.js): a pillar box, a phone box, a fingerpost, facing the road.
    function street(i, side, what) {
      const off = what === 'finger' ? HALF + 2.2 : HALF + 1.6, [x, y, z] = along(i, side, off), r = seed(i * 3 + 1);
      if (!clearOfSites(x, z, 0.8)) return;
      kit.place(x, y, z, yawAt(i) - side * Math.PI / 2);
      if (what === 'pillar') E.pillar(r); else if (what === 'phone') { E.phone(); kit.pool(0, 0.08, 0.9, 1.7, 1.5, 0.9); } else E.finger(r);
    }
  }

  // Dev (the realm lab): every English site over samples a … b as boxes, like footprints().
  function footprints(a, b) {
    const out = [];
    for (let k = Math.floor(a / GRID); k <= Math.ceil(b / GRID); k++) for (const side of [VAL, MTN]) {
      const s = site(k, side);
      if (s) out.push({ src: 'england', kind: s.type, x: s.x, z: s.z, yaw: s.yaw, hw: s.hw, hd: s.hd, y0: s.lo, y1: s.pad + s.H, margin: 0, side, i: s.i });
    }
    return out;
  }
  // Is (x, z), near sample i, clear of the plots and the field walls by r metres? (moor.js: its stones and sheep)
  function clear(i, side, x, z, r) {
    const k0 = Math.floor(i / GRID);
    for (let k = k0 - 4; k <= k0 + 4; k++) { const s = site(k, side); if (!s) continue; const [lx, lz] = s.frame.local(x, z); if (Math.abs(lx) < s.w / 2 + r + 0.5 && Math.abs(lz) < s.d / 2 + r + 2) return false; }
    const h = nearest(x, z, { i: Math.round(i) }), o = Math.abs(h.d);
    return o > HALF + 1.9 + (side === VAL ? S(h.i).lay : 0) + r && Math.abs(o - BACK(side)) > r + 0.5 && (o > BACK(side) || fieldGap(h.i) * DS > r + 1.4);
  }
  return { site, draw, footprints, clear };
}
