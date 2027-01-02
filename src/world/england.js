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
import { coveWorks } from './coveworks.js';
import { marketWorks } from './marketworks.js';
import { lakeWorks } from './lakeworks.js';
import { millWorks } from './millworks.js';
import { redWorks } from './redworks.js';
import { perchWorks } from './perchworks.js';
import { rimWorks } from './rimworks.js';
import { maniWorks } from './maniworks.js';
import { pillarWorks } from './pillarworks.js';
import { ruinWorks } from './ruinworks.js';
import { slateWorks } from './slateworks.js';
import { canalWorks } from './canalcut.js';
import { oliveWorks } from './oliveworks.js';
import { vineWorks } from './vineworks.js';
import { gorgeWorks } from './gorgeworks.js';
import { firWorks } from './firworks.js';
import { highWorks } from './highworks.js';
import { frontWorks } from './frontworks.js';
import { quayWorks } from './quayworks.js';
import { Cache } from './memory.js';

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
  const { crestWall, chalk, lime, mill, holl, cove, market, lake, red, perche, rim, mani, teeth, delphi, zagor, elia, canal, vine, rouge, sapin, alpe, front, quay, hillAt, S, DS, HALF, VAL, MTN, pt, landPt, liftY, landHeightXZ, heightAt, nearest, limit, regionW, eng, random, hash, ch, tunnelNear, absK, noise } = ctx;
  const HUES = { datepalm: 0x568f5a, fanpalm: 0x5f9a5c, palm: 0x5c9160, cypress: 0x2f5f49, umbrella: 0x4f8a4e };
  const KINDS = ['boulevard', 'cotswold', 'moor', 'shore', 'downs', 'gorge', 'mill', 'holloway', 'cove', 'market', 'lake'];
  const cache = new Cache(), churchCache = new Cache();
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
    } else if (kind === 'downs') { // (coastguards' cottages above the sea, flint barns under the hill)
      if (side === MTN && ((k % 34) + 34) % 34 === 17) { type = 'coastguard'; w = 20.8 + 10.4 * Math.floor(r() * 2); d = 7.6; offF = HALF + 9; H = 10; }
      else if (side === MTN && u < 0.05) { type = 'barn'; w = 12 + r() * 4; d = 6.4; offF = HALF + 10 + r() * 7; H = 8; }
    } else if (kind === 'gorge') { // (a few houses where the gorge opens out: white ones and rubble barns, all under clay tiles)
      if (lime.own(i - 9) && lime.own(i + 9) && lime.deep(i) < 0.004 && lime.deep(i + 9) < 0.03 && lime.deep(i - 9) < 0.03 && u < 0.8) { if (r() < 0.6) { type = 'coastguard'; w = 10.4 + 5.2 * Math.floor(r() * 2); d = 6.6; offF = HALF + 5.5 + r() * 2; H = 10; } else { type = 'barn'; w = 9 + r() * 4; d = 6; offF = HALF + 6 + r() * 4; H = 8; } }
    } else if (kind === 'holloway') { // (white cottages in the hedged part, set back over the bank)
      if (holl.own(i - 8) && holl.own(i + 8) && holl.part(i).hedge > 0.98 && holl.part(i - 6).hedge > 0.98 && holl.part(i + 6).hedge > 0.98 && holl.hold(i) >= 1 && u < 0.3) { type = 'coastguard'; w = 10.4; d = 6.6; offF = HALF + 6.6 + r() * 3; H = 9; }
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
    if (type !== 'church' && hi - lo > (type === 'barn' || type === 'coastguard' || type === 'cottage' || type === 'row' ? 2.2 : type === 'huts' ? 1.2 : type === 'villa' ? 6 : 1.6)) return null;
    const [x, z] = at(0, 0);
    const doorX = (r() - 0.5) * Math.max(0, w - 3); // (a cottage's door: the verge wall opens opposite it)
    const dug = kind === 'downs' ? lo + (type === 'coastguard' ? 0.12 : 0.3) * (hi - lo) : hi; // (on a down a house is dug into the slope behind, not propped up in front)
    return { k, i, side, kind, type, w, d, offF, H, yard, frame: at, x, z, yaw: at.yaw, hw: ww / 2, hd: d / 2 + front / 2, lo, pad: type === 'villa' ? lo : type === 'huts' ? landHeightXZ(Math.round(x), Math.round(z), side, i) : dug, // (the huts: on the shingle as lift() will find it, to the metre)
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
        doors.forEach((doorU, b) => { const u = -W / 2 + (b + 0.5) * w, first = b === 0, last = b === n - 1; if (n > 1) { level(u - w / 2, u + w / 2, F); const lo = low(u - w / 2, u + w / 2, -F, F); if (lo < -0.05) B.box(u - w / 2 - 0.05, u + w / 2 + 0.05, lo - 0.4, 0, -F - 0.05, F + 0.05, 0x8b8579); } E.cottage({ u, W: w, D: d, r, ends: [first && free[0], last && free[1]], stacks: [first && free[0], true], doorU, ground, out, drop: 0.55 * r(), row: n > 1, no: s.k + b + (s.side > 0 ? 1 : 0) }); for (const [a, c] of [[u - w / 2 + 0.3, doorU - 0.95], [doorU + 0.95, u + w / 2 - 0.3]]) if (c - a > 0.7 && r() < 0.75) { const f = [0xd98aa8, 0xe9e4ee, 0xa98fd0, 0xe6c76a][Math.floor(r() * 4)]; green(a, c, F + 0.42, { d: 0.5, h: 0.42, rough: 0.22, hex: 0x567a40, bloom: (k) => (hash(ch('bed'), s.k * 9 + b, k) < 0.24 ? f : null) }); } });
      } else if (s.type === 'coastguard' && s.kind === 'downs') { const out = s.offF - HALF - 3.5; terrace(10.4, (o, c) => E.coastguard({ ...o, D: d, r })); level(-W / 2, W / 2, F + out); E.plot({ W, F, out, r, n: Math.round(W / 5.2), ground });
      } else if (s.type === 'coastguard') E.coastguard({ W, D: d, r, ground, tile: s.kind === 'gorge' || s.kind === 'holloway' });
      else if (s.type === 'barn') E.barn({ W, D: d, r, moor: s.kind === 'moor', flint: s.kind === 'downs' || s.kind === 'gorge', ground });
      if (s.type === 'barn' && s.kind === 'downs') E.fold({ W, F, out: Math.min(7, s.offF - HALF - 3.6), r, ground });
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
      if (kind === 'gorge' || kind === 'mill' || kind === 'holloway' || kind === 'cove' || kind === 'market' || kind === 'lake') continue; // (limestone.js, mill.js)
      if (kind === 'downs') { // a low turf bank along the verge, worn to the chalk in places; posts and two wires on it, now and then left out
        flatOn(); const turn = (S(i + 2).h - S(i - 2).h);
        for (const side of [VAL, MTN]) {
          const lay = side === VAL ? S(i).lay : 0, layJ = side === VAL ? S(j).lay : 0, sc = (q) => hash(ch('downBank'), q, side), grown = (q) => { for (let n = 1; n <= 7; n++) for (const e of [-n, n]) if (kindOf(q + e) !== 'downs' || S(q + e).tun >= 0 || S(q + e).br >= 0 || tunnelNear(q + e, 2)) return (n - 1) / 7; return 1; }, hgt = (q) => (0.46 + 0.16 * noise(`downBankH${side}`, q, 9)) * grown(q), row = (q, l) => [[1.02, -0.1], [1.32, 0.86], [1.85, 1], [2.55, -0.1]].map(([o, v]) => { const p = along(q, side, HALF + o + l); return [p[0], p[1] + v * hgt(q), p[2]]; }), A = row(i, lay), Bz = row(j, layJ), ref = [(A[0][0] + Bz[3][0]) / 2, A[0][1] - 3, (A[0][2] + Bz[3][2]) / 2], bare = noise(`downBare${side}`, i, 11) > 0.42;
          const turf = (q) => [0x7f9450, 0x8c9d56, 0x96a55b][Math.floor(sc(i * 4 + q) * 3)], mid = (u, v, t) => u.map((e, n) => e + (v[n] - e) * t);
          for (let q = 1; q < 3; q++) B.quad(A[q], Bz[q], Bz[q + 1], A[q + 1], turf(q), ref);
          if (!bare) B.quad(A[0], Bz[0], Bz[1], A[1], turf(0), ref);
          else { // (worn through: a ragged white patch under a lip of turf, its edge never level)
            const lipAt = (q) => 0.3 + 0.55 * hash(ch('downScrape'), q, side), U = mid(A[0], A[1], lipAt(i)), V = mid(Bz[0], Bz[1], lipAt(j)), k = 0.35 + 0.3 * sc(i * 4 + 6), Lm = mid(A[0], Bz[0], k), Um = mid(U, V, k), pick = (n) => (hash(ch('downScrape'), i * 4 + n, side + 9) < 0.62 ? [0xe3dccb, 0xd8d0bc, 0xcdc4ad][Math.floor(sc(i * 9 + n) * 3)] : turf(0));
            B.quad(U, V, Bz[1], A[1], turf(0), ref); B.tri(A[0], Lm, U, pick(0), ref); B.tri(Lm, Um, U, pick(1), ref); B.tri(Lm, Bz[0], Um, pick(2), ref); B.tri(Bz[0], V, Um, pick(3), ref);
          }
          if (hash(ch('downFence'), i >> 6, side) < 0.2) continue;
          const post = (q, l) => { const p = along(q, side, HALF + 1.6 + l); return [p[0], p[1] + hgt(q) * 0.92, p[2]]; }, a0 = post(i, lay), b0 = post(j, layJ), wood = [0x8f8676, 0x857c6c, 0x9a9180][Math.floor(sc(i * 4 + 3) * 3)], tall = 1.02 + 0.1 * sc(i * 4 + 5);
          B.box(a0[0] - 0.055, a0[0] + 0.055, a0[1] - 0.3, a0[1] + tall, a0[2] - 0.055, a0[2] + 0.055, wood);
          for (const h of [0.5, 0.92]) B.bar([a0[0], a0[1] + h, a0[2]], [b0[0], b0[1] + h, b0[2]], 0.018, 0.018, 0x6d6c68);
          if (Math.abs(turn) > 0.04 && i % 4 === 0 && Math.sign(turn) === -side) { const p = along(i, side, HALF + 1.15 + lay); B.box(p[0] - 0.07, p[0] + 0.07, p[1] - 0.2, p[1] + 1.0, p[2] - 0.05, p[2] + 0.05, 0xf1eee5); B.box(p[0] - 0.075, p[0] + 0.075, p[1] + 0.62, p[1] + 0.82, p[2] - 0.055, p[2] + 0.055, 0x26282a); } // (a marker post on the outside of a bend)
        }
        continue;
      }
      for (const side of [VAL, MTN]) {
        if (kind === 'shore' && side === VAL) {
          // the promenade railings: two rails on cast-iron standards every 2 m, open where steps go down
          const off = HALF + 5.45, A = along(i, side, off), B = along(j, side, off);
          const gone = stairs.has(i) || (S(j).tun >= 0); flatOn(); { const q = landPt(i, side, off - 0.8, 0); kit.B.nx = q[0] - A[0]; kit.B.nz = q[2] - A[2]; } E.rail(A, B, { end: gone || stairs.has(i - 1), open: gone }); kit.B.nx = kit.B.nz = 0; // (it stands on the very edge: its height is the walk's, not the beach's)
         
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
        if (crestWall(i, side)) { /* a high wall there: crestwall.js */ }
        else if (!gate && !door && hedged(i, kind)) { // a hedge of hawthorn in place of the wall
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
    yield* valley(); yield* lane(); yield* harbour(); yield* town(); yield* shoreside(); yield* redcoast(); yield* seafront(); yield* quayside(); yield* perched(); yield* whitetown(); yield* towercoast(); yield* pillarland(); yield* ruinland(); yield* slateland(); yield* oliveland(); yield* vineland(); yield* redgorge(); yield* forestpass(); yield* highpass();
    for (let k = Math.floor(i0 / chalk.SIGHT) - 1; k <= Math.floor(i1 / chalk.SIGHT); k++) { // a clump of beeches on the brow of a down
      const s = chalk.sight(k); if (!s || s.kind !== 'clump' || s.X < i0 || s.X >= i1) continue; const put = [];
      for (let q = 0; q < 34; q++) { const h = (n) => hash(ch('beech'), k * 64 + q, n), a = h(0) * 6.283, t = Math.sqrt(h(1)) * 23, p = hillAt(s.X + (Math.cos(a) * t) / DS, s.d + Math.sin(a) * t * 0.8); if (put.some((e) => Math.hypot(e[0] - p[0], e[1] - p[2]) < 5.2)) continue; put.push([p[0], p[2]]); const z = (1.25 + 0.35 * h(2)) * (1.12 - 0.4 * (t / 23) ** 2); grove.put('oak', h(3), p[0], p[1] - 0.3, p[2], h(4) * 6.28, z, z * 1.12, [0x5c7a3c, 0x66843f, 0x547038][Math.floor(h(5) * 3)], 0.9 + 0.1 * h(6)); }
    }
    for (let i = i0; i < i1; i++) if (kindOf(i) === 'gorge' && lime.own(i)) for (const side of [VAL, MTN]) for (let t = 0; t < 4; t++) { // the gorge: yews, ashes and whitebeams, thick in the clefts, few along the ledges
      const s = lime.shelf(i, side, t), h = (n) => hash(ch(`limeTree${side}`), i * 4 + t, n); if (!s || (side === VAL && lime.gap(i) > 0.3 && h(8) < 0.9) || h(0) > (s.cleft ? 0.62 : t ? 0.13 : 0.05) || (t === 0 && s.o < 6.8) || lime.deep(i) < 0.05 && h(9) < 0.8) continue;
      const kind = h(1) < 0.36 ? 'yew' : h(1) < 0.78 ? 'ash' : 'beam', z = (t ? 0.34 : 0.42) + 0.3 * h(2) + (kind === 'ash' ? 0.1 : 0), p = s.p; if (!clearOfSites(p[0], p[2], 3.5)) continue;
      const big = t === 0 && h(6) < 0.45, k = big ? (kind === 'yew' ? 1.7 : 1) : 1.55; grove.put(big ? (kind === 'yew' ? 'yew' : 'oak') : 'ledge', h(3), p[0], p[1] - 0.25, p[2], h(4) * 6.28, k * z * (kind === 'yew' ? 1.15 : 0.95), k * z * (kind === 'yew' ? 0.85 : 1.2), kind === 'yew' ? [0x35513a, 0x3e5b40][h(5) < 0.5 ? 0 : 1] : kind === 'ash' ? [0x7d9c48, 0x8aa651, 0x6f8f45][Math.floor(h(5) * 3)] : [0x93a874, 0x87a06a][h(5) < 0.5 ? 0 : 1], kind === 'yew' ? 0.35 : 0.9);
    }
    for (let i = i0; i < i1; i++) if (kindOf(i) === 'downs' && chalk.own(i)) for (const side of [VAL, MTN]) { // thorns, bent by the wind off the sea, few; scrub crowded in the hollows of the hill
      const h = (n) => hash(ch(`downThorn${side}`), i, n);
      if (side === MTN) for (let q = 0; q < 9; q++) { const g = (n) => hash(ch('downScrub'), i * 16 + q, n), d = 6 + 190 * g(0) ** 1.2, e = i + g(1), deep = chalk.hollow(e, d); if (deep + 0.34 * noise('downScrubAt', i + d * 0.8, 17) + 0.2 * noise('downScrubB', i * 3 - d, 11) < 0.5) continue; const p = hillAt(e, d), z = 1.1 + 2.1 * g(2) ** 1.5; if (clearOfSites(p[0], p[2], 3)) grove.put('dome', g(3), p[0], p[1] - 0.25 * z, p[2], g(4) * 6.28, z, z * (0.7 + 0.3 * g(5)), [0x476034, 0x3f562f, 0x557040, 0x5f7844][Math.floor(g(6) * 4)], g(7) < 0.4 ? -1 : 0.96); }
      if (h(0) > 0.012 + 0.03 * Math.max(0, noise('downThorns', i, 40))) continue; const o = side === VAL ? 8 + h(1) * (chalk.wide(i) - 18) : 8 + 60 * h(1) ** 1.4, p = side === VAL ? chalk.spot(i, o) : o < 20 ? along(i, side, HALF + o) : hillAt(i, o - 20); if (!p || !clearOfSites(p[0], p[2], 3)) continue;
      const z = 0.6 + 0.4 * h(2); grove.put('thorn', h(3), p[0], p[1] - 0.35 * z, p[2], (h(4) - 0.5) * 0.5, z, z, [0x55693a, 0x5f7340, 0x4d6035][Math.floor(h(5) * 3)], 0.9); if (h(6) < 0.7) grove.put('dome', h(7), p[0] - 0.4, p[1] - 0.2, p[2] + 0.3, h(8) * 6, 0.8 * z, 0.6 * z, 0x4a6136, 0.96);
    }
    const oaks = [];
    for (const side of [VAL, MTN]) {
      for (let n = 0; n < 9; n++) {
        const i = i0 + Math.floor(rand() * (i1 - i0)), kind = kindOf(i), r0 = rand(), o = rand(), sz = 0.5 + rand() * 1.3;
        if (!kind || kind === 'boulevard' || kind === 'shore' || kind === 'downs' || kind === 'gorge' || kind === 'mill' || kind === 'holloway' || kind === 'cove' || kind === 'market' || kind === 'lake' || tunnelNear(i, 4)) continue;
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

    // The sunken lane and the beech wood (holloway.js): its trees and its clipped banks.
    function* lane() {
      let c = 0; for (const t of holl.trees(i0, i1)) { const [x, y, z] = t.p; if (!clearOfSites(x, z, ({ oak: 7, plain: 5, arch: 7, beech: 6, beechFar: 6, beechOver: 6, pollard: 7 }[t.kind] ?? 2.5) * t.z)) continue; grove.put(t.kind, t.q, x, y - 0.3, z, t.yaw, t.z, t.zy, t.hex, t.mh); if (++c % 40 === 0) yield 'beech wood'; }
      for (const Q of holl.hedges(i0, i1)) grove.hedge(Q, { d: 1.25, h: 1.3, hex: 0x5f8240, rough: 0.42 });
      const seen = new Set(); for (let i = i0; i < i1; i += 4) { const P = holl.own(i) ? holl.plan(i) : null; if (!P || seen.has(P)) continue; seen.add(P);
        for (const [n, g] of holl.gates(P.st).entries()) { const X = P.flip ? P.b - (g.u * (P.b - P.a)) / 625 : P.a + (g.u * (P.b - P.a)) / 625, i2 = Math.round(X); if (i2 < i0 || i2 >= i1) continue; // a field gate in each gap in the banks, a fingerpost by the first
          const A = along(i2 - 1, g.side, HALF + 2.3), Z = along(i2 + 1, g.side, HALF + 2.3); kit.place(A[0], (A[1] + Z[1]) / 2, A[2], Math.atan2(-(Z[2] - A[2]), Z[0] - A[0])); E.gate({ L: Math.hypot(Z[0] - A[0], Z[2] - A[2]), metal: n === 1, stone: 0x6a5a48, r: seed(i2 * 3 + 2) }); if (n === 0) street(i2 + 4, -g.side, 'finger'); }
        const V = holl.viewAt(P); if (V >= i0 && V < i1 && holl.own(V)) { const [x, y, z] = along(V, VAL, HALF + 3.6); kit.place(x, y + 0.02, z, yawAt(V) + Math.PI / 2); E.bench(); } }
    }
    // The fishing cove (cove.js lays it out, coveworks.js builds it).
    function* harbour() {
      yield* cove.ready(i0, i1); const Vs = cove.near(i0, i1); if (!Vs.length) return; const W = coveWorks(kit, E, cove), rs = (n) => random(Math.floor(hash(ch('coveWork'), n) * 4294967296) | 0), here = (X) => X >= i0 && X < i1; let n = 0;
      for (const V of Vs) { const id = V.P.st * 4096;
        for (const s of V.houses) if (here(s.X)) { W.frame(s); (W[s.kind] ?? W.house)(s, rs(id + s.k)); if (++n % 4 === 0) yield 'cove house'; }
        for (const g of W.terraces(V, i0, i1)) yield g;
        for (const g of W.walls(V, i0, i1)) yield g;
        for (const [q, p] of V.piers.entries()) for (let k = 0; k + 1 < p.line.length; k++) if (here(cove.along(V.P, p.line[k][1]))) { W.pier(V.P, p, k, rs(id + 3000 + q * 100 + k)); if (k % 6 === 5) yield 'cove pier'; }
        for (const b of V.boats) if (here(b.X)) { W.boat(b, rs(id + 3500 + b.seed)); if (++n % 4 === 0) yield 'cove boat'; }
        for (const g of W.gear(V, i0, i1, rs(id + 3900))) yield g;
      }
      let c = 0; for (const t of cove.trees(i0, i1)) { const [x, y, z] = t.p; grove.put(t.kind, t.q, x, y - 0.3, z, t.yaw, t.z, t.zy, t.hex, t.mh); if (++c % 50 === 0) yield 'cove scrub'; }
    }
    // The lakeside (lake.js lays it out, lakeworks.js builds it).
    function* shoreside() {
      const Ps = lake.near(i0, i1); if (!Ps.length) return; const W = lakeWorks(kit, E, lake), rs = (n) => random(Math.floor(hash(ch('lakeWork'), n) * 4294967296) | 0), here = (X) => X >= i0 && X < i1;
      for (const P of Ps) { const V = lake.things(P), id = P.st * 512; for (const g of W.walls(P, i0, i1)) yield g; for (const g of W.crag(P, i0, i1)) yield g; for (const [k, what] of ['boathouse', 'hotel', 'jetty'].entries()) if (here(V[what].X)) { W[what](V[what], rs(id + k)); yield 'lake ' + what; } for (const [k, b] of V.boats.entries()) if (here(b.X)) { W.boat(b, rs(id + 20 + k)); yield 'lake boat'; } W.bits(P, here, rs(id + 60)); yield 'lake bits'; }
      let c = 0; for (const t of lake.trees(i0, i1)) { const [x, y, z] = t.p; grove.put(t.kind, t.q, x, y - 0.25, z, t.yaw, t.z, t.zy, t.hex, t.mh); if (++c % 25 === 0) yield 'lake trees'; }
    }
    // Greece's sea front (quayfront.js lays it out, quayworks.js builds it).
    function* quayside() {
      if (![i0, (i0 + i1) >> 1, i1 - 1].some((i) => quay.own(i))) return; const W = quayWorks(kit, quay), rs = (n) => random(Math.floor(hash(ch('quayWork'), n) * 4294967296) | 0); let n = 0;
      for (const l of quay.lots(i0, i1)) { const r = rs(l.k); W[l.kind === 'house' && l.row ? 'up' : l.kind](l, r); if (l.row < 3 || ++n % 8 === 0) yield 'quay ' + l.kind; }
      yield* W.walls(i0, i1); yield 'quay walls'; let c = 0; for (const w of quay.walk(i0, i1)) { W.item(w); if (++c % 6 === 0) yield 'quay walk'; } W.lights(i0, i1); yield 'quay lights';
      B.k = 1; kit.place(0, 0, 0, 0); for (const t of quay.trees(i0, i1)) { grove.put(t.kind, t.q, t.p[0], t.p[1] - 0.15, t.p[2], t.yaw, t.z, t.zy, t.hex ?? HUES[t.kind], -1); if (++c % 25 === 0) yield 'quay trees'; }
    }
    // The Riviera's sea front (seafront.js lays it out, frontworks.js builds it).
    function* seafront() {
      if (![i0, (i0 + i1) >> 1, i1 - 1].some((i) => front.own(i))) return; const W = frontWorks(kit, front), R = redWorks(kit, front), rs = (n) => random(Math.floor(hash(ch('frontWork'), n) * 4294967296) | 0);
      for (const l of front.lots(i0, i1)) { const r = rs(l.k); if (l.kind === 'palace') for (const g of W.palace(l, r)) yield g; else if (l.kind === 'block') W.block(l, r); else if (l.kind === 'modern') W.modern(l, r); else if (l.kind === 'villa') R.villa({ ...l, lo: l.Y - 0.3 }, r); yield 'front ' + l.kind; }
      W.rail(i0, i1); yield 'front rail'; let c = 0; for (const w of front.walk(i0, i1)) { W.item(w); if (++c % 12 === 0) yield 'front walk'; }
      B.k = 1; kit.place(0, 0, 0, 0); for (const t of front.trees(i0, i1)) grove.put(t.kind, t.q, t.p[0], t.p[1] - 0.1, t.p[2], t.yaw, t.z, t.zy, t.hex ?? HUES[t.kind], -1); yield 'front palms';
    }
    // The Riviera's perched village (perche.js lays it out, perchworks.js builds it).
    function* perched() {
      const Ps = perche.near(i0, i1); if (!Ps.length) return; const W = perchWorks(kit, perche), R = redWorks(kit, perche), rs = (n) => random(Math.floor(hash(ch('perWork'), n) * 4294967296) | 0), here = (X) => X >= i0 && X < i1; let n = 0;
      for (const P of Ps) { const V = perche.things(P), id = P.st * 512; yield 'village plan'; for (const g of R.rock(P, i0, i1)) yield g; for (const g of R.parapet(P, i0, i1)) yield g; for (const g of W.walls(P, i0, i1)) yield g;
        for (const s of [...V.houses, ...V.street, ...V.farms]) if (here(s.X)) { W[s.kind ?? 'house'](s, rs(id + s.k)); if (++n % 4 === 0) yield 'village house'; } if (here(V.church.X)) { W.church(V.church, rs(id + 400)); yield 'village church'; } for (const g of W.square(P, here)) yield g; }
      B.k = 1; kit.place(0, 0, 0, 0); let c = 0; for (const t of perche.trees(i0, i1)) { const [x, y, z] = t.p; grove.put(t.kind, t.q, x, y - 0.2, z, t.yaw, t.z, t.zy, t.hex, t.mh); if (++c % 25 === 0) yield 'olives'; }
    }
    // Greece's olive hills (olives.js lays them out, oliveworks.js builds on them).
    function* oliveland() {
      const Ps = elia.near(i0, i1); if (!Ps.length) return; const W = oliveWorks(kit, elia), rs = (n) => random(Math.floor(hash(ch('oliWork'), n) * 4294967296) | 0), here = (e) => e && e.X >= i0 && e.X < i1; let n = 0;
      for (const P of Ps) { const V = elia.things(P), id = P.st * 4096; yield 'olive plan'; for (const f of ['stones', 'edge', 'poles']) for (const g of W[f](P, i0, i1)) yield g;
        for (const s of [...V.homes, ...V.hamlet]) if (here(s)) { W.house(s, rs(id + s.k)); yield 'olive house'; }
        { const park = []; for (const s of V.cars) if (here(s)) { W.car(s, rs(id + 2000 + s.k), park); yield 'parked'; } }
        for (const s of V.hives) if (here(s)) W.hive(s); for (const k of ['cafe', 'chapel', 'shrine', 'board']) if (here(V[k])) { W[k](V[k]); yield k; } if (P.slot && here({ X: P.slot[0] })) { const C = canalWorks(kit, elia, canal); for (const k of ['bridge', 'edge', 'second']) { C[k](P); yield 'canal'; } } }
      B.k = 1; kit.place(0, 0, 0, 0); let c = 0; for (const t of canal.plants(i0, i1)) { const [x, y, z] = t.p; grove.put(t.kind, t.q, x, y, z, t.yaw, t.z, t.zy, t.hex, t.mh); if (++c % 40 === 0) yield 'canal green'; } for (const t of elia.trees(i0, i1)) { const [x, y, z] = t.p; grove.put(t.kind, t.q, x, y - 0.1, z, t.yaw, t.z, t.zy, t.hex, t.mh); if (t.tree && t.o < 40 && elia.wood(t.X) > 0.5 && ++n % 2) { W.net(t, n + i0); kit.place(0, 0, 0, 0); } if (++c % 25 === 0) yield 'olives'; } }
    // The Riviera's vineyards (vines.js lays them out, vineworks.js builds on them).
    function* vineland() {
      const Ps = vine.near(i0, i1); if (!Ps.length) return; const W = vineWorks(kit, vine), rs = (n) => random(Math.floor(hash(ch('vinWork'), n) * 4294967296) | 0), here = (e) => e && e.X >= i0 && e.X < i1;
      for (const P of Ps) { const V = vine.things(P), id = P.st * 4096; yield 'vine plan'; for (const f of ['stones', 'edge', 'poles']) for (const g of W[f](P, i0, i1)) yield g; W.posts(P, i0, i1);
        for (const [n, k] of ['bastide', 'mas', 'tasting', 'shed', 'oratory'].entries()) if (here(V[k])) { W[k](V[k], rs(id + n)); yield k; }
        for (const s of V.huts) if (here(s)) W.hut(s, rs(id + 100 + s.k)); for (const k of ['km', 'gate']) for (const s of V[`${k}s`]) if (here(s)) W[k](s); yield 'huts';
        { const park = []; for (const s of V.cars) if (here(s)) { W.car(s, rs(id + 200 + s.k), park); yield 'parked'; } } }
      let c = 0; for (const r of vine.rows(i0, i1)) { W.row(grove, r); if (++c % 6 === 0) yield 'vines'; }
      B.k = 1; kit.place(0, 0, 0, 0); for (const t of vine.trees(i0, i1)) { const [x, y, z] = t.p; grove.put(t.kind, t.q, x, y, z, t.yaw, t.z, t.zy, t.hex, t.mh); if (++c % 25 === 0) yield 'pines'; } }
    // Greece's slate villages (slate.js lays them out, slateworks.js builds on them).
    function* slateland() {
      const Ps = zagor.near(i0, i1); if (!Ps.length) return; const W = slateWorks(kit, zagor), rs = (n) => random(Math.floor(hash(ch('slaWork'), n) * 4294967296) | 0), here = (e) => e && e.X >= i0 && e.X < i1; let n = 0;
      for (const P of Ps) { const V = zagor.things(P), id = P.st * 4096; yield 'slate plan'; for (const f of ['parapet', 'stones', 'paving']) for (const g of W[f](P, i0, i1)) yield g;
        for (const s of [...V.homes, ...V.low]) if (here(s)) { W.house(s, rs(id + s.k)); yield 'slate house'; if (s.wall) { W.yard(s); yield 'yard'; } }
        { const park = []; for (const s of V.cars) if (here(s)) { W.car(s, rs(id + 2000 + s.k), park); yield 'parked'; } }
        for (const [k, f] of [['stacks', 'stack'], ['stairs', 'stairs']]) for (const s of V[k]) if (here(s)) { W[f](s); if (++n % 3 === 0) yield 'stones'; }
        for (const k of ['church', 'tower', 'plane', 'fountain', 'bridge', 'three', 'barn', 'shrine', 'board', 'sign']) if (here(V[k])) { W[k](V[k]); yield k; } }
      B.k = 1; kit.place(0, 0, 0, 0); let c = 0; for (const t of zagor.trees(i0, i1)) { const [x, y, z] = t.p; grove.put(t.kind, t.q, x, y - (t.high ? 0 : 0.25), z, t.yaw, t.z, t.zy, t.hex, t.mh, t.high ? 0 : 1); if (++c % 25 === 0) yield 'wood'; } }
    // Greece's ruins above the olive sea (ruins.js lays them out, ruinworks.js builds on them).
    function* ruinland() {
      const Ps = delphi.near(i0, i1); if (!Ps.length) return; const W = ruinWorks(kit, delphi), rs = (n) => random(Math.floor(hash(ch('ruiWork'), n) * 4294967296) | 0), here = (e) => e && e.X >= i0 && e.X < i1; let n = 0;
      for (const P of Ps) { const V = delphi.things(P), id = P.st * 4096; yield 'ruins plan'; for (const f of ['arches', 'stones', 'kerb', 'channel', 'cityWall']) for (const g of W[f](P, i0, i1)) yield g;
        for (const s of [...V.homes, ...V.low, ...V.hamlet]) if (here(s)) { W.house(s, rs(id + s.k)); if (++n % 2 === 0) yield 'town house'; }
        { const park = []; for (const s of V.cars) if (here(s)) { W.car(s, rs(id + 2000 + s.k), park); yield 'parked'; } }
        for (const k of ['tholos', 'temple', 'treasury', 'gate', 'crag', 'shrine', 'board']) if (here(V[k])) { W[k](V[k]); yield 'ruin'; } for (const [k, f] of [['floors', 'oblong'], ['rows', 'rows'], ['towers', 'tower']]) for (const s of V[k]) if (here(s)) { W[f](s); yield 'ruin'; } }
      B.k = 1; kit.place(0, 0, 0, 0); let c = 0; for (const t of delphi.trees(i0, i1)) { const [x, y, z] = t.p; grove.put(t.kind, t.q, x, y - 0.2, z, t.yaw, t.z, t.zy, t.hex ?? HUES[t.kind], t.mh); if (++c % 25 === 0) yield 'olives'; } }
    // Greece's rock pillars (pillars.js lays them out, pillarworks.js builds on them).
    function* pillarland() {
      const Ps = teeth.near(i0, i1); if (!Ps.length) return; const W = pillarWorks(kit, teeth), rs = (n) => random(Math.floor(hash(ch('pilWork'), n) * 4294967296) | 0), here = (e) => e && e.X >= i0 && e.X < i1; let n = 0;
      for (const P of Ps) { const V = teeth.things(P), id = P.st * 4096; yield 'pillar plan'; for (const g of W.teeth(P, i0, i1)) yield g; for (const s of V.houses) if (here(s)) { W.house(s, rs(id + s.k)); if (++n % 2 === 0) yield 'pillar house'; }
        for (const s of V.rocks) if (s.cap && here(s)) { for (const g of W.monastery(s, rs(id + 3000 + s.seed % 64))) yield g; if (s.kind === 'net') { const Z = V.rocks.find((q) => q.kind === 'giant' && q.side === MTN && q.H > 80 && Math.hypot(q.x - s.x, q.z - s.z) < 260 && q.X !== s.X); if (Z) W.cable(s, Z); } } if (here(V.shrine)) W.shrine(V.shrine); if (here(V.board)) W.board(V.board); }
      B.k = 1; kit.place(0, 0, 0, 0); let c = 0; for (const t of teeth.trees(i0, i1)) { const [x, y, z] = t.p; grove.put(t.kind, t.q, x, y - 0.25, z, t.yaw, t.z, t.zy, t.hex ?? HUES[t.kind], t.mh); if (++c % 25 === 0) yield 'oaks'; } }
    // Greece's tower coast (mani.js lays it out, maniworks.js builds it).
    function* towercoast() {
      const Ps = mani.near(i0, i1); if (!Ps.length) return; const W = maniWorks(kit, mani), R = redWorks(kit, mani), rs = (n) => random(Math.floor(hash(ch('maniWork'), n) * 4294967296) | 0), here = (e) => e && e.X >= i0 && e.X < i1; let n = 0;
      for (const P of Ps) { const V = mani.things(P), id = P.st * 4096; yield 'mani plan'; for (const g of R.parapet(P, i0, i1)) yield g; for (const s of V.homes) if (here(s)) { W[s.kind](s, rs(id + s.k)); if (++n % 2 === 0) yield 'mani house'; }
        for (const k of ['church', 'chapel', 'light']) if (here(V[k])) { W[k](V[k]); yield 'mani ' + k; } for (const s of V.shrines) if (here(s)) W.shrine(s); for (const s of V.lanes) if (here(s)) { W.lane(s); if (++n % 8 === 0) yield 'mani lane'; } for (const L of V.poles) W.wires(L, i0, i1); yield 'mani wires'; if (here(V.quay)) for (const g of W.harbour(P, V)) yield g; }
      let c = 0; for (const t of mani.trees(i0, i1)) { const [x, y, z] = t.p; B.k = 1; kit.place(0, 0, 0, 0); grove.put(t.kind, t.q, x, y - 0.2, z, t.yaw, t.z, t.zy, t.hex ?? HUES[t.kind], -1); if (++c % 25 === 0) yield 'mani trees'; } }
    // Greece's white rim (rim.js lays it out, rimworks.js builds it).
    function* whitetown() {
      const Ps = rim.near(i0, i1); if (!Ps.length) return; const W = rimWorks(kit, rim), R = redWorks(kit, rim), rs = (n) => random(Math.floor(hash(ch('rimWork'), n) * 4294967296) | 0), here = (e) => e && e.X >= i0 && e.X < i1; let n = 0;
      for (const P of Ps) { const V = rim.things(P), id = P.st * 4096; yield 'rim plan'; for (const g of R.parapet(P, i0, i1)) yield g; for (const g of W.edges(P, i0, i1)) yield g; for (const s of V.houses) if (here(s)) { W[s.kind](s, rs(id + s.k)); if (++n % 4 === 0) yield 'rim house'; } for (const l of V.lanes) if (here(l)) { W.lane(P, l); yield 'rim stairs'; }
        if (here(V.church)) { W.church(V.church); yield 'rim church'; } for (const s of V.court) if (here(s)) W.court(s); for (const s of V.chapels) if (here(s)) { W.little(s); yield 'rim chapel'; } for (const s of V.mills) if (here(s)) { W.mill(s); yield 'rim mill'; } if (here(V.light)) { W.light(V.light); yield 'rim light'; } if (here(V.quay)) for (const g of W.quay(P, V)) yield g; }
      let c = 0; for (const t of rim.trees(i0, i1)) { const [x, y, z] = t.p; if (t.white) W.wash(t.p, t.z); B.k = 1; kit.place(0, 0, 0, 0); grove.put(t.kind, t.q, x, y - 0.2, z, t.yaw, t.z, t.zy, t.hex ?? HUES[t.kind], -1); if (++c % 25 === 0) yield 'rim trees'; }
    }
    // The Riviera's forest pass (firpass.js lays it out, firworks.js builds it).
    function* forestpass() {
      const Ps = sapin.near(i0, i1); if (!Ps.length) return; const W = firWorks(kit, sapin), here = (X) => X >= i0 && X < i1, rs = (n) => random(Math.floor(hash(ch('firWork'), n) * 4294967296) | 0);
      for (const P of Ps) { const V = sapin.things(P), id = P.st * 512; yield 'pass plan'; for (const g of W.courses(P, i0, i1)) yield g; for (const g of W.parapet(P, i0, i1)) yield g; for (const s of V.shelters) if (here(s.X)) { W.shelter(s); yield 'pass shelter'; } for (const s of V.hotels) if (here(s.X)) { W.hotel(s, rs(id + s.k)); yield 'pass hotel'; } for (const s of V.piles) if (here(s.X)) W.pile(s); for (const s of V.drains) if (here(s.X)) W.drain(s); if (here(V.lift.X)) { W.lift(V.lift); yield 'pass lift'; } if (here(V.stone.X)) W.stone(V.stone); if (here(V.board.X)) W.board(V.board); const group = []; for (const s of V.cars) if (here(s.X)) W.car(s, rs(id + 90 + s.k), group); yield 'pass things'; }
      B.k = 1; kit.place(0, 0, 0, 0); let c = 0; for (const t of sapin.trees(i0, i1)) { const [x, y, z] = t.p; grove.put(t.kind, t.q, x, y - 0.25, z, t.yaw, t.z, t.zy, t.hex, t.mh); if (++c % 25 === 0) yield 'firs'; }
    }
    // The Riviera's high pass (highpass.js lays it out, highworks.js builds it).
    function* highpass() {
      const Ps = alpe.near(i0, i1); if (!Ps.length) return; const W = highWorks(kit, alpe), here = (X) => X >= i0 && X < i1, rs = (n) => random(Math.floor(hash(ch('highWork'), n) * 4294967296) | 0);
      for (const P of Ps) { const V = alpe.things(P), id = P.st * 512; yield 'high plan'; for (const g of W.fir.courses(P, i0, i1)) yield g; for (const g of W.edges(P, i0, i1)) yield g; for (const s of V.camp) if (here(s.X)) { W[s.kind](s, rs(id + s.k)); yield 'high camp'; } if (here(V.refuge.X)) { W.refuge(V.refuge, rs(id + 40)); yield 'high refuge'; } if (here(V.chapel.X)) { W.chapel(V.chapel); yield 'high chapel'; } if (here(V.stone.X)) W.stone(V.stone); if (here(V.board.X)) W.board(V.board); for (const s of V.posts) if (here(s.X)) W.post(s); for (const s of V.drains) if (here(s.X)) W.drain(s); const group = []; for (const s of V.cars) if (here(s.X)) W.car(s, rs(id + 90 + s.k), group); yield 'high things'; }
      B.k = 1; kit.place(0, 0, 0, 0); let c = 0; for (const t of alpe.trees(i0, i1)) { const [x, y, z] = t.p; grove.put(t.kind, t.q, x, y - 0.25, z, t.yaw, t.z, t.zy, t.hex, t.mh); if (++c % 25 === 0) yield 'larches'; }
    }
    // The Riviera's red gorge (redgorge.js lays it out, gorgeworks.js builds it).
    function* redgorge() {
      const Ps = rouge.near(i0, i1); if (!Ps.length) return; const W = gorgeWorks(kit, rouge), R = redWorks(kit, rouge), here = (X) => X >= i0 && X < i1;
      for (const P of Ps) { const V = rouge.things(P); yield 'gorge plan'; for (const g of R.parapet(P, i0, i1)) yield g; for (const g of W.courses(P, i0, i1)) yield g; for (const h of V.holes) if (here(h.X)) for (const g of W.rib(P, h)) yield g; for (const a of V.arches) if (here(a.X)) { W.arch(a); yield 'gorge arch'; } if (here(V.bridge.X)) for (const g of W.bridge(V.bridge)) yield g; if (here(V.head.X)) { W.head(V.head); yield 'gorge head'; } }
      B.k = 1; kit.place(0, 0, 0, 0); for (const [x, y, z, s, a, b] of W.tufts) grove.put('dome', a, x, y, z, b * 6.283, s, s, [0x5f8a4c, 0x4f7a46, 0x73994f, 0xe0b93a][Math.floor(b * 3.3)], -1); let c = 0; for (const t of rouge.trees(i0, i1)) { const [x, y, z] = t.p; grove.put(t.kind, t.q, x, y - 0.2, z, t.yaw, t.z, t.zy, t.hex, t.mh); if (++c % 25 === 0) yield 'gorge trees'; }
    }
    // The Riviera's red corniche (redcoast.js lays it out, redworks.js builds it).
    function* redcoast() {
      const Ps = red.near(i0, i1); if (!Ps.length) return; const W = redWorks(kit, red), rs = (n) => random(Math.floor(hash(ch('redWork'), n) * 4294967296) | 0), here = (X) => X >= i0 && X < i1;
      for (const P of Ps) { const V = red.things(P); yield 'red plan'; for (const g of W.rock(P, i0, i1)) yield g; for (const g of W.parapet(P, i0, i1)) yield g; W.beach(P, i0, i1); if (here(V.rail.X)) for (const g of W.viaduct(V.rail)) yield g; for (const v of V.villas) if (here(v.X)) { W.villa(v, rs(P.st * 512 + v.k)); yield 'villa'; } }
      let c = 0; for (const t of red.trees(i0, i1)) { const [x, y, z] = t.p; grove.put(t.kind, t.q, x, y - 0.3, z, t.yaw, t.z, t.zy, t.hex, t.mh); if (++c % 25 === 0) yield 'red trees'; }
    }
    // The market town (market.js lays it out, marketworks.js builds it).
    function* town() {
      yield* market.ready(i0, i1); const Vs = market.near(i0, i1); if (!Vs.length) return; const W = marketWorks(kit, E, market), here = (X) => X >= i0 && X < i1, rs = (n) => random(Math.floor(hash(ch('markWork'), n) * 4294967296) | 0); let n = 0;
      for (const V of Vs) for (const s of V.lots) if (here(s.X)) { W.frame(s); W[s.kind](s, rs(V.P.st * 4096 + s.k)); if (++n % 4 === 0) yield 'market house'; }
      for (const V of Vs) { for (const g of V.gaps) if (here(g.X)) W.gap(g, rs(V.P.st * 4096 + Math.round(g.X))); W.yardWall(V, i0, i1); } yield 'market walls';
      let c = 0; for (const t of market.trees(i0, i1)) { const [x, y, z] = t.p; grove.put(t.kind, t.q, x, y - 0.25, z, t.yaw, t.z, t.zy, t.hex, t.mh); if (++c % 40 === 0) yield 'market trees'; }
      for (const Q of market.hedges(i0, i1)) grove.hedge(Q, { d: 0.75, h: 1.25, hex: 0x4c6f38, rough: 0.1 });
    }
    // The mill valley (mill.js lays it out, millworks.js builds it).
    function* valley() {
      const Ps = mill.near(i0, i1); if (!Ps.length) return; const W = millWorks(kit, E, { drop: mill.drop }), rs = (n) => random(Math.floor(hash(ch('millWork'), n) * 4294967296) | 0), here = (X) => X >= i0 && X < i1;
      for (const V of Ps) {
        let n = 0; for (const s of V.houses) if (here(s.X)) { W.frame(s); W.house(s, rs(s.seed)); if (++n % 6 === 0) yield 'mill terrace'; }
        for (const q of V.blocks) if (q.front && here(q.front.X)) { W.frame(q.front); W.mill(q.front, rs(V.st * 512 + q.k)); yield 'mill'; }
        for (const s of V.steps ?? []) if (here(s.X)) { W.frame(s); W.steps(s); }
        for (const l of V.lots) if (l.W && here(l.X)) { W.frame(l); if (l.kind === 'mill') W.mill(l, rs(V.st * 512 + 100 + l.k)); else W.shed(l, rs(V.st * 512 + 100 + l.k)); yield 'mill'; }
        for (const l of V.locks) if (here(l.X)) { const a = mill.flat(l.X - 6, VAL, 0), b = mill.flat(l.X + 6, VAL, 0), g = Math.sign(l.up), L = Math.hypot(b[0] - a[0], b[2] - a[2]), t = [(b[0] - a[0]) / L * g, (b[2] - a[2]) / L * g], c = mill.flat(l.X, VAL, (mill.GATE[0] + mill.GATE[1]) / 2); W.frame({ x: c[0], z: c[2], Y: l.lo, u: t, w: [-g, 0] }); W.lock({ L: L / 2, W: mill.GATE[1] - mill.GATE[0], up: l.hi - l.lo, full: l.full, tight: V.lots.some((q) => q.kind !== 'trees' && Math.abs(q.X - l.X) < q.half + 8) ? -g : 0 }); }
        for (const b of V.bridges) if (here(b.X)) { const c = mill.flat(b.X, VAL, 13), x0 = c[0] - 13, g = mill.roadY(b.X), f = mill.at(b.X, VAL, 31), end = mill.real(f); W.bridge({ x: c[0], z: c[2], x0, water: b.W, P: [[2.95, g + 0.22], [8, b.W + 3.75], [13, b.W + 4.15], [18, b.W + 3.7], [31, end + 0.08]], foot: (o) => { const p = mill.at(b.X, VAL, Math.max(2.5, o)); return mill.real(p); } }); }
        for (const b of V.boats) if (here(b.X)) { const c = mill.flat(b.X, VAL, b.o), d = b.L / 2 / DS, p = mill.flat(b.X - d, VAL, b.o), q = mill.flat(b.X + d, VAL, b.o), L = Math.hypot(q[0] - p[0], q[2] - p[2]), r = rs(b.seed), g = r() < 0.5 ? 1 : -1, u = [(q[0] - p[0]) / L * g, (q[2] - p[2]) / L * g]; W.frame({ x: (p[0] + q[0]) / 2 * 0.5 + c[0] * 0.5, z: c[2], Y: b.W, u, w: [-u[1], u[0]] }); W.boat(b.L, r); }
      }
      yield 'mill valley';
      // the wall along the road: by the water all the way, up the hill's side between the terraces
      for (let i = i0; i < i1; i++) { const V = mill.own(i) ? mill.stand(mill.plan(i)) : null; if (!V || tunnelNear(i, 2)) continue; for (const side of [VAL, MTN]) { if (side === MTN && (mill.blockAt(V, i + 0.5) || mill.blockAt(V, i) || mill.blockAt(V, i + 1) || mill.laneAt(V, i + 0.5))) continue; if (side === VAL && V.bridges.some((b) => Math.abs(b.X - i - 0.5) < 1.6 / Math.cos(S(i).h))) continue; const A = mill.at(i, side, 2.62), Q = mill.at(i + 1, side, 2.62); if (!A || !Q) continue; const l = Math.hypot(Q[0] - A[0], Q[2] - A[2]) || 1, n = [-(Q[2] - A[2]) / l, (Q[0] - A[0]) / l], g = Math.sign((S(i).x - A[0]) * n[0] + (S(i).z - A[2]) * n[1]) || 1; (side === VAL && mill.railed(V, i + 0.5) ? W.railing : W.parapet)(A, Q, [n[0] * g, n[1] * g], i * 2 + (side > 0 ? 1 : 0), { h: side === VAL ? 1.0 : 1.15 }); } }
      for (let i = i0; i < i1; i++) if (mill.lit(i)) { /* (between two lamps, which stand at 7 in every 11) */ if (((i % 187) + 187) % 187 === 67) street(i, MTN, 'pillar'); if (((i % 231) + 231) % 231 === 100) street(i, MTN, 'phone'); }
      B.k = 1; kit.place(0, 0, 0, 0); let c = 0;
      for (const t of mill.trees(i0, i1)) { const V = mill.plan(Math.max(i0, Math.min(i1 - 1, i0))) ?? Ps[0], [x, y, z] = t.p; if (!mill.clear(x, z, t.near ? 3.6 : 3, V)) continue; if (t.near) grove.put('oak', t.q, x, y - 0.25, z, t.yaw, t.z * 0.62, t.zy * 0.72, t.hex, 0.9); else grove.put(t.far ? 'plainFar' : 'plain', t.q, x, y - 0.4, z, t.yaw, t.z, t.zy, t.hex, 0.9); if (++c % 60 === 0) yield 'mill woods'; }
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
    out.push(...mill.footprints(a, b)); return out;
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
