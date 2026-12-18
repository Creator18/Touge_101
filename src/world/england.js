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

const GRID = 12; // samples per site cell (24 m)
const TOR_BEARING = 0.42, TOR_DIST = 3000; // the Tor: ahead and round toward the sea, across the bay (m)
// Palette (design/zones/england.md, sampled from the reference photos)
const BATH = [0xd8b77a, 0xcfae72, 0xc9a66b], BATH_SHADE = 0x9c7f50;
const STUCCO = [0xe9e2d0, 0xefe9dc, 0xe4dccb];
const BRICK = [0x8e4a36, 0x9a5640, 0x7f4231];
const COTS = [0xbfa271, 0xc4a877, 0xb59866], GRIT = [0x7a7260, 0x857c69, 0x6f6857];
const SLATE = 0x4a4d55, STONESLATE = 0x7d7562, POTS = 0xc8693a, SASH = 0xeeeae0, GLASS = 0x2d3138;
const DOORS = [0x1f2a3a, 0x5a1f22, 0x22302a, 0x1c1e20];
const IRON = 0x1c1e20, SEA_IRON = 0x2f6b5a;
const HUTS = [0xe8a0a0, 0x9fc7e0, 0xf2e2a0, 0xa8d8b0, 0xf0f0ea, 0xc8b0e0, 0xf0b884];
const TREE = [0x4d7a3a, 0x46703a, 0x557f3f, 0x3f6b35], TRUNK = 0x5a4a3c;

// A prism along local x (length len, centred) of a convex profile [[z, y], ...]; faces
// wound outward (checked per face against the centroid).
function prismGeo(prof, len) {
  const pos = [], h = len / 2, n = prof.length;
  const cz = prof.reduce((a, p) => a + p[0], 0) / n, cy = prof.reduce((a, p) => a + p[1], 0) / n;
  const tri = (a, b, c) => {
    const ux = b[0] - a[0], uy = b[1] - a[1], uz = b[2] - a[2], vx = c[0] - a[0], vy = c[1] - a[1], vz = c[2] - a[2];
    const nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nz = ux * vy - uy * vx;
    const mx = (a[0] + b[0] + c[0]) / 3, my = (a[1] + b[1] + c[1]) / 3 - cy, mz = (a[2] + b[2] + c[2]) / 3 - cz;
    if (nx * mx + ny * my + nz * mz < 0) pos.push(...a, ...c, ...b); else pos.push(...a, ...b, ...c);
  };
  for (let k = 1; k < n - 1; k++) { // the two end caps
    tri([-h, prof[0][1], prof[0][0]], [-h, prof[k][1], prof[k][0]], [-h, prof[k + 1][1], prof[k + 1][0]]);
    tri([h, prof[0][1], prof[0][0]], [h, prof[k + 1][1], prof[k + 1][0]], [h, prof[k][1], prof[k][0]]);
  }
  for (let k = 0; k < n; k++) { // the sides
    const p = prof[k], q = prof[(k + 1) % n];
    tri([-h, p[1], p[0]], [h, p[1], p[0]], [h, q[1], q[0]]);
    tri([-h, p[1], p[0]], [h, q[1], q[0]], [-h, q[1], q[0]]);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  return g;
}
// A pitched roof over a w × d box (ridge along x), rise rh, overhang o: profile from eave to eave.
const gableGeo = (w, d, rh, o, t = 0.18) => prismGeo([[-(d / 2 + o), 0], [d / 2 + o, 0], [d / 2 + o, t], [0, rh + t], [-(d / 2 + o), t]], w + 2 * o);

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
  // The boulevard's church: one per 26 cells, in a churchyard three cells wide, set back.
  // Its side: the hashed one, else the other if it won't fit there.
  const spireOf = (b) => b * 26 + Math.floor(hash(ch('spire'), b) * 26);
  const churchNear = (k) => { for (const b of new Set([Math.floor((k - 1) / 26), Math.floor((k + 1) / 26)])) { const kc = spireOf(b); if (Math.abs(k - kc) <= 1) return kc; } return null; };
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
      if (asChurch) { type = 'church'; w = 13; d = 26; offF = HALF + 15; H = 36; yard = Math.min(chordOf(k - 1, k + 1, side, HALF + 3) * 0.95, 64); }
      else if (kc != null && churchSide(kc) === side) return k === kc ? plan(k, side, i, kind, true) : null; // (the churchyard's cells)
      else if (u < 0.92) {
        type = hash(ch('engStyle'), block, side) < 0.55 ? 'georgian' : 'victorian';
        offF = HALF + (type === 'georgian' ? 8.6 : 10.2); d = type === 'georgian' ? 11 : 9; w = chord(offF); H = type === 'georgian' ? 15 : 10;
      }
    } else if (kind === 'cotswold') {
      // a village core: cottages joined in rows on one building line; between the cores,
      // fields with the odd barn or a cottage on its own
      if (noise('village', i, 90) > 0.1) { if (u < 0.9) { type = 'row'; w = chord(HALF + 4.2); d = 5.8; offF = HALF + 4.2; H = 9; } }
      else if (u < 0.12) { type = 'cottage'; w = 7 + r() * 3; d = 5.8; offF = HALF + 4.5 + r() * 2; H = 9; }
      else if (u < 0.3) { type = 'barn'; w = 9 + r() * 3; d = 6; offF = HALF + 8 + r() * 6; H = 8; }
    } else if (kind === 'moor') {
      if (u < 0.07) { type = 'barn'; w = 8 + r() * 3; d = 5.6; offF = HALF + 9 + r() * 22; H = 7; }
    } else if (kind === 'shore') {
      // the huts in one row along the shingle, a gap at the cell's end for the steps down
      if (side === VAL) { if (u < 0.8) { type = 'huts'; offF = HALF + 13; d = 2.4; w = 2.9 * (Math.floor(chord(offF) / 2.9) - 1); H = 3; } }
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
    }
    // (a seafront villa stands on the foot of the bank: its floor at the front, its back dug in)
    if (type !== 'church' && hi - lo > (type === 'barn' || type === 'cottage' || type === 'row' ? 2.2 : type === 'huts' ? 1.2 : type === 'villa' ? 6 : 1.6)) return null;
    const [x, z] = at(0, 0);
    const doorX = (r() - 0.5) * Math.max(0, w - 3); // (a cottage's door: the verge wall opens opposite it)
    return { k, i, side, kind, type, w, d, offF, H, yard, frame: at, x, z, yaw: at.yaw, hw: ww / 2, hd: d / 2 + front / 2, lo, pad: type === 'villa' ? lo : hi, doorX, seed: r() };
  }

  // ---- drawing ----
  function draw(D, i0, i1) {
    const { props: P, windows, anchored, rand } = D;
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
      building(s);
    }
    // the gap at a hut row's +x end: the sample the steps come down at, and the sea wall's distance out there
    function hutGap(s) {
      const [x, z] = s.frame(s.w / 2 + 1.45, s.d / 2), ig = nearest(x, z, { i: s.i }).i;
      const R = landPt(ig, VAL, HALF + 5.6, 0), off = Math.abs(nearest(R[0], R[2], { i: ig }).d);
      return { ig, off };
    }
    const stairs = new Set(placed.filter((s) => s.type === 'huts').map((s) => hutGap(s).ig)); // (the railing opens there)
    const doorAt = new Set(placed.filter((s) => s.type === 'cottage' || s.type === 'row').map((s) => { const [x, z] = s.frame(s.doorX, s.d / 2); return s.side * 100000 + nearest(x, z, { i: s.i }).i; })); // (the verge wall opens there)
    const clearOfSites = (x, z, r) => !placed.some((s) => { const [lx, lz] = s.frame.local(x, z); return Math.abs(lx) < s.w / 2 + r && Math.abs(lz) < s.d / 2 + r + 2; });

    // A building in its plot frame (local +z toward the road; its front at lz = d/2).
    function building(s) {
      const at = s.frame, yaw = at.yaw, hr = random(Math.floor(s.seed * 4294967296) | 0);
      const hp = (arr) => arr[Math.floor(hr() * arr.length)];
      P.anchor = at(0, 0);
      const box = (w, h, d, col, lx, y, lz, ry = 0) => { if (w <= 0 || h <= 0 || d <= 0) return; const [x, z] = at(lx, lz); P.add(new THREE.BoxGeometry(w, h, d), col, x, y, z, yaw + ry); };
      const geo = (g, col, lx, y, lz, ry = 0) => { const [x, z] = at(lx, lz); P.add(g, col, x, y, z, yaw + ry); };
      const cyl = (r0, r1, h, col, lx, y, lz, seg = 7) => geo(new THREE.CylinderGeometry(r0, r1, h, seg), col, lx, y, lz);
      const lit = (w, h, lx, y, lz, ry = 0) => { const g = new THREE.BoxGeometry(w, h, 0.05); g.rotateY(yaw + ry); const [x, z] = at(lx, lz); g.translate(x, y, z); windows.push(anchored(g, ...P.anchor)); };
      // A sash window on the front (face at lz = f): white frame, glass (lit or dark), a bar each way.
      const sash = (lx, y, w, h, f, frame = SASH) => {
        box(w + 0.18, h + 0.18, 0.06, frame, lx, y, f + 0.03);
        if (hr() < 0.3) lit(w, h, lx, y, f + 0.07); else box(w, h, 0.05, GLASS, lx, y, f + 0.07);
        box(0.05, h, 0.04, frame, lx, y, f + 0.1);
        box(w, 0.05, 0.04, frame, lx, y + h * 0.08, f + 0.1);
        box(w + 0.3, 0.08, 0.16, frame, lx, y - h / 2 - 0.12, f + 0.08); // the sill
      };
      const stack = (lx, y, lz, wd, pots) => { // a chimney stack and its pots
        box(wd, 1.5, 0.75, s.chimneyCol ?? 0x8e8270, lx, y + 0.75, lz);
        box(wd + 0.12, 0.12, 0.87, 0x6f665a, lx, y + 1.5, lz);
        for (let q = 0; q < pots; q++) cyl(0.11, 0.13, 0.55, POTS, lx - wd / 2 + (q + 0.5) * (wd / pots), y + 1.85, lz, 6);
      };
      const W = s.w, Dd = s.d, F = Dd / 2, y0 = s.pad;
      const gAt = (lx, lz) => { const [x, z] = at(lx, lz); return landHeightXZ(x, z, s.side, s.i); };
      // Steps from a door sill at height `top` down to the ground in front of the face at lz = f
      // (dir +1: toward the road; -1: away from it), when it lies more than 0.3 m lower.
      const steps = (lx, top, f, wd, col = 0xb8b2a6, dir = 1) => {
        const drop = top - gAt(lx, f + dir * 0.8);
        if (drop <= 0.3) return;
        const n = Math.min(12, Math.ceil(drop / 0.19)), rise = drop / n;
        for (let q = 0; q < n; q++) box(wd, rise * (n - q) + 0.1, 0.32, col, lx, top - drop - 0.1 + (rise * (n - q) + 0.1) / 2, f + dir * (0.16 + q * 0.3));
      };
      // The neighbours in the row: one sharing each end wall, if it is the same kind of house
      const mate = (end) => { for (const q of [-1, 1]) { const o = site(s.k + q, s.side); if (o && o.type === s.type && Math.sign(at.local(o.x, o.z)[0]) === end) return o; } return null; };
      const endFree = [-1, 1].map((e) => !mate(e)); // [-x end, +x end]: the end of a terrace
      if (s.lo < y0 - 0.05) box(W + 0.1, y0 - s.lo + 0.4, Dd + 0.1, s.type === 'georgian' || s.type === 'church' ? BATH_SHADE : 0x8b8579, 0, (y0 + s.lo - 0.4) / 2, 0); // the plinth over the fall

      if (s.type === 'georgian' || s.type === 'villa') {
        // Rusticated raised ground floor, two storeys over (the first the tallest), the
        // attic behind a balustraded parapet in a slate mansard; chimney stacks on the
        // party walls; three windows a bay; first-floor balconettes; a door a bay.
        const stucco = s.type === 'villa';
        const col = stucco ? hp(STUCCO) : hp(BATH), band = stucco ? 0xf5f1e6 : 0xe0c58f, base = stucco ? 0xd9d1bf : BATH_SHADE;
        const g0 = y0 + 0.9, fl = [g0, g0 + 3.6, g0 + 7.2, g0 + 10.2 + (stucco ? 3 : 0)];
        const E = fl[3];
        const nb = Math.max(2, Math.round(W / 6.2)), bw = W / nb;
        box(W, 0.9, Dd, base, 0, y0 + 0.45, 0);                       // basement storey face
        box(W, 3.6, Dd, tone(base, 0.04), 0, g0 + 1.8, 0);              // the rusticated ground floor
        for (let v = 0.6; v < 3.6; v += 0.6) box(W + 0.02, 0.05, 0.02, 0x8a6f45, 0, g0 + v, F + 0.01); // its channelled joints
        box(W, E - fl[1], Dd, col, 0, (fl[1] + E) / 2, 0);              // the upper storeys
        box(W + 0.08, 0.22, 0.12, band, 0, fl[1], F + 0.04);            // string course
        box(W + 0.34, 0.34, Dd + 0.3, band, 0, E + 0.17, 0);            // cornice
        box(W, 0.9, 0.24, col, 0, E + 0.79, F - 0.08);                  // parapet
        box(W + 0.1, 0.1, 0.32, band, 0, E + 1.27, F - 0.08);
        geo(prismGeo([[-Dd / 2 + 0.3, 0], [Dd / 2 - 0.5, 0], [Dd / 2 - 1.6, 2.5], [-Dd / 2 + 1.4, 2.5]], W - 0.1), SLATE, 0, E + 0.34, 0); // the mansard
        for (let b = 0; b < nb; b++) {
          const cx = -W / 2 + (b + 0.5) * bw, doorAt = b % 2 ? -1 : 1;
          for (let q = -1; q <= 1; q++) {
            const wx = cx + q * bw / 3.2;
            if (q === doorAt) { // the door: fanlight, surround, steps down to the pavement
              box(1.0, 2.3, 0.08, hp(DOORS), wx, g0 + 1.15, F + 0.04);
              box(1.0, 0.45, 0.06, SASH, wx, g0 + 2.55, F + 0.05);
              box(1.5, 0.22, 0.2, band, wx, g0 + 2.9, F + 0.1);
              for (const e of [-0.66, 0.66]) box(0.14, 2.8, 0.12, band, wx + e, g0 + 1.4, F + 0.08);
              for (let st = 0; st < 3; st++) box(1.5, 0.3, 0.4, 0xb8b2a6, wx, y0 + 0.15 + st * 0.3, F + 1.0 - st * 0.35);
            } else sash(wx, g0 + 1.9, 1.05, 1.9, F);
            sash(wx, fl[1] + 1.8, 1.1, 2.2, F);
            box(1.3, 0.05, 0.5, IRON, wx, fl[1] + 0.55, F + 0.25); box(1.3, 0.05, 0.05, IRON, wx, fl[1] + 1.15, F + 0.5); // a balconette
            sash(wx, fl[2] + 1.45, 1.0, 1.5, F);
            if (stucco) sash(wx, fl[2] + 4.4, 1.0, 1.5, F);
          }
          box(1.2, 1.1, 0.9, SLATE, cx, E + 1.7, F - 1.15); // a dormer
          box(0.85, 0.75, 0.05, GLASS, cx, E + 1.7, F - 0.68);
          if (stucco && b % 2 === 0) { box(bw * 0.7, E - g0, 0.9, col, cx, (g0 + E) / 2, F + 0.45); box(bw * 0.72, 0.2, 1.0, band, cx, E, F + 0.45); } // a full-height bow
        }
        s.chimneyCol = stucco ? 0xd9d1bf : 0xb89a63;
        // stacks on the party walls: the one on a shared wall drawn once (by the house on its -x side)
        for (let b = 0; b <= nb; b++) if ((b % 2 === 0 && b > 0 && b < nb) || (b === 0 && endFree[0]) || b === nb) stack(-W / 2 + b * bw + (b === 0 ? 0.6 : b === nb && endFree[1] ? -0.6 : 0), E + 2.7, 0, 1.8, 3);
        for (const e of [0, 1]) if (endFree[e]) box(0.55, E - g0 + 1.3, 0.14, band, (e ? 1 : -1) * (W / 2 - 0.27), (g0 + E + 1.3) / 2, F + 0.07); // the end of the terrace: a pilaster
        // the area railings at the back of the pavement, a gate at each door
        const rz = F + 1.75;
        box(W, 0.06, 0.05, IRON, 0, y0 + 1.05, rz); box(W, 0.06, 0.05, IRON, 0, y0 + 0.15, rz);
        for (let x = -W / 2; x <= W / 2; x += 0.42) box(0.035, 1.05, 0.035, IRON, x, y0 + 0.6, rz);
      } else if (s.type === 'victorian') {
        // Two storeys in red brick (or painted stucco), two-storey canted bays under little
        // slate roofs, stone sills and lintels, a slate roof with stacks on the party walls,
        // a low front wall with railings before a strip of garden.
        const painted = hr() < 0.3, col = painted ? hp(STUCCO) : hp(BRICK), trim = 0xe6dfcf;
        const g0 = y0 + 0.45, E = g0 + 6.0;
        const nb = Math.max(2, Math.round(W / 5.2)), bw = W / nb;
        box(W, 0.45, Dd, 0x8b8579, 0, y0 + 0.22, 0);
        box(W, E - g0, Dd, col, 0, (g0 + E) / 2, 0);
        box(W + 0.1, 0.2, 0.1, trim, 0, E - 0.1, F + 0.04);
        geo(gableGeo(W, Dd, 3.2, 0.3), SLATE, 0, E, 0);
        for (let b = 0; b < nb; b++) {
          const cx = -W / 2 + (b + 0.5) * bw, bx = cx - bw * 0.16, dx = cx + bw * 0.32;
          box(2.4, 5.6, 0.85, col, bx, g0 + 2.8, F + 0.42);             // the bay
          geo(prismGeo([[-0.45, 0], [0.45, 0], [0, 0.6]], 2.6), SLATE, bx, g0 + 5.6, F + 0.42);
          for (const y of [g0 + 1.4, g0 + 4.2]) sash(bx, y, 1.6, 1.7, F + 0.85, trim);
          box(1.0, 2.3, 0.08, hp(DOORS), dx, g0 + 1.15, F + 0.04);       // the door, its fanlight and hood
          box(1.0, 0.4, 0.06, SASH, dx, g0 + 2.5, F + 0.05);
          box(1.4, 0.18, 0.4, trim, dx, g0 + 2.85, F + 0.2);
          sash(dx, g0 + 4.2, 0.9, 1.5, F, trim);
          box(1.1, 0.25, 0.6, 0xb8b2a6, dx, y0 + 0.12, F + 0.3);       // the step
        }
        s.chimneyCol = painted ? 0xd9d1bf : 0x7f4231;
        for (let b = 0; b <= nb; b++) if ((b % 2 === 0 && b > 0 && b < nb) || (b === 0 && endFree[0]) || b === nb) stack(-W / 2 + b * bw + (b === 0 ? 0.5 : b === nb && endFree[1] ? -0.5 : 0), E + 2.4, 0, 1.4, 2);
        for (const e of [0, 1]) if (endFree[e]) box(0.45, E - g0, 0.12, trim, (e ? 1 : -1) * (W / 2 - 0.22), (g0 + E) / 2, F + 0.06); // quoins at the terrace's end
        const rz = F + 2.7; // the front wall and its railings
        box(W, 0.6, 0.3, painted ? 0xd9d1bf : 0x8e4a36, 0, y0 + 0.3, rz);
        box(W, 0.05, 0.05, IRON, 0, y0 + 1.15, rz);
        for (let x = -W / 2; x <= W / 2; x += 0.5) box(0.03, 0.55, 0.03, IRON, x, y0 + 0.88, rz);
      } else if (s.type === 'church') {
        // A stone church: the nave running back from the road under a steep slate roof,
        // the tower at its front with a clock, broach spire on top.
        const col = hp(BATH), n0 = y0;
        box(W, 9, Dd - 6, col, 0, n0 + 4.5, -3);
        geo(gableGeo(Dd - 6, W, 6.5, 0.35), SLATE, 0, n0 + 9, -3, Math.PI / 2);
        for (let z = -Dd / 2 + 2; z < Dd / 2 - 7; z += 3.4) for (const sx of [-1, 1]) { box(0.05, 3.6, 1.2, GLASS, sx * (W / 2 + 0.03), n0 + 4.8, z); box(0.06, 0.5, 1.2, 0xe0c58f, sx * (W / 2 + 0.04), n0 + 6.9, z); }
        const T = 5.6, tz = F - T / 2, th = 21;
        box(T, th, T, col, 0, n0 + th / 2, tz);
        box(T + 0.3, 0.35, T + 0.3, 0xe0c58f, 0, n0 + th, tz);
        for (const [sx, sz] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) box(0.8, th * 0.7, 0.8, tone(col, 0.03), sx * T / 2, n0 + th * 0.35, tz + sz * T / 2); // buttresses
        box(1.5, 2.9, 0.1, hp(DOORS), 0, n0 + 1.45, F + 0.05);
        box(1.1, 2.6, 0.06, GLASS, 0, n0 + th - 3.2, F + 0.04);
        const face = new THREE.CylinderGeometry(1.0, 1.0, 0.08, 14); face.rotateX(Math.PI / 2);
        geo(face, 0xf2efe6, 0, n0 + th - 7, F + 0.06); // the clock face
        const spire = new THREE.ConeGeometry(T * 0.62, 15, 8); spire.rotateY(Math.PI / 8);
        geo(spire, SLATE, 0, n0 + th + 7.5, tz);
        cyl(0.04, 0.04, 1.6, 0xc9a227, 0, n0 + th + 15.6, tz, 4);
        // its churchyard: a wall along the pavement with a gateway at the path, the path to
        // the door, headstones in rows either side
        const Y = s.yard || W + 6, wz = F + s.offF - HALF - 3.4, gap = 2.4, wc = hp(COTS);
        // the yard levelled at the church's floor, held up by its wall where the ground falls
        let ylo = y0;
        for (const a of [-Y / 2, -Y / 4, 0, Y / 4, Y / 2]) for (const b of [F, (F + wz) / 2, wz]) ylo = Math.min(ylo, gAt(a, b));
        box(Y, y0 - ylo + 0.5, wz - F - 0.25, 0x8b8579, 0, (y0 + ylo - 0.5) / 2 - 0.04, (F + wz - 0.25) / 2);
        box(Y, 0.06, wz - F - 0.25, 0x6f8f4a, 0, y0 - 0.02, (F + wz - 0.25) / 2); // its turf
        const wl = Math.min(ylo, gAt(0, wz + 0.4)) - 0.3;
        for (const sx of [-1, 1]) box((Y - gap) / 2, y0 + 1.1 - wl, 0.5, wc, sx * (gap / 2 + (Y - gap) / 4), (y0 + 1.1 + wl) / 2, wz);
        for (const sx of [-1, 1]) { box(0.6, y0 + 1.6 - wl, 0.6, wc, sx * (gap / 2 + 0.3), (y0 + 1.6 + wl) / 2, wz); box(0.8, 0.2, 0.8, 0xe0c58f, sx * (gap / 2 + 0.3), y0 + 1.7, wz); }
        steps(0, y0, wz + 0.25, gap - 0.2);
        box(1.8, 0.06, wz - F, 0xb8b2a6, 0, y0 + 0.03, (F + wz) / 2);
        for (let row = 0; row < 3; row++) for (let q = 0; q < 12; q++) {
          const sx = q % 2 ? 1 : -1, lx = sx * (W / 2 + 2 + Math.floor(q / 2) * 2.2), lz = F + 2 + row * 3 + hr() * 0.6;
          if (Math.abs(lx) > Y / 2 - 1.5 || lz > wz - 1.2 || hr() < 0.3) continue;
          box(0.6 + hr() * 0.2, 0.7 + hr() * 0.4, 0.12, hp([0x9a9486, 0x8b8579, 0xa8a090]), lx, y0 + 0.4, lz, (hr() - 0.5) * 0.15);
        }
      } else if (s.type === 'cottage' || s.type === 'row') {
        // Cotswold stone, a storey and a half under a steep stone-slate roof (52°), stone
        // stacks on the gables, one or two dormers, mullioned windows, a stone door hood.
        const col = hp(COTS), Hw = 4.6, rh = (Dd / 2) * Math.tan(52 * Math.PI / 180);
        box(W, Hw, Dd, col, 0, y0 + Hw / 2, 0);
        geo(gableGeo(W, Dd, rh, 0.25, 0.22), STONESLATE, 0, y0 + Hw, 0);
        // gable stacks (in a row, one on each shared gable, drawn by the cottage on its -x side)
        const row = s.type === 'row';
        for (const sx of [-1, 1]) if (row ? sx > 0 || endFree[0] : hr() < 0.8) { const ex = sx > 0 && row && !endFree[1] ? W / 2 : sx * (W / 2 - 0.2); box(0.9, rh + 1.6, 0.8, tone(col, 0.05), ex, y0 + Hw + (rh + 1.6) / 2 - 0.4, 0); cyl(0.12, 0.14, 0.5, POTS, ex, y0 + Hw + rh + 1.45, 0, 6); }
        const mull = (lx, y, w, h) => { box(w + 0.2, h + 0.2, 0.06, tone(col, 0.04) , lx, y, F + 0.03); if (hr() < 0.3) lit(w, h, lx, y, F + 0.07); else box(w, h, 0.05, GLASS, lx, y, F + 0.07); for (let m = 1; m < 3; m++) box(0.08, h, 0.06, col, lx - w / 2 + (m * w) / 3, y, F + 0.1); box(w + 0.4, 0.14, 0.12, tone(col, 0.06), lx, y + h / 2 + 0.12, F + 0.08); };
        const doorX = s.doorX;
        box(0.95, 2.05, 0.08, hp(DOORS), doorX, y0 + 1.02, F + 0.04);
        steps(doorX, y0, F, 1.1);
        // the path out to the lane through the verge wall's gateway (the wall opens there: draw())
        const vz = F + s.offF - HALF - 1.35, ns = 3;
        for (let q = 0; q < ns; q++) { const z0 = F + 0.4 + (q * (vz - F - 0.4)) / ns, z1 = F + 0.4 + ((q + 1) * (vz - F - 0.4)) / ns; box(1.1, 0.08, z1 - z0, 0xb8ad94, doorX, gAt(doorX, (z0 + z1) / 2) + 0.02, (z0 + z1) / 2); }
        geo(prismGeo([[-0.35, 0], [0.35, 0], [0, 0.4]], 1.5), STONESLATE, doorX, y0 + 2.25, F + 0.3);
        for (const lx of [-W / 2 + 1.5, W / 2 - 1.5]) if (Math.abs(lx - doorX) > 1.4) mull(lx, y0 + 1.5, 1.5, 1.0);
        mull(doorX + (doorX > 0 ? -2 : 2) * Math.min(1, (W - 4) / 4), y0 + 3.4, 1.3, 0.9);
        const nd = W > 8.5 ? 2 : 1;
        for (let q = 0; q < nd; q++) { // dormers on the front slope
          const dx = nd === 1 ? 0 : (q ? 1 : -1) * W / 4, dz = F - 1.0, dy = y0 + Hw + 0.6;
          box(1.4, 1.4, 1.6, col, dx, dy + 0.3, dz);
          geo(gableGeo(1.4, 1.6, 0.9, 0.12, 0.12), STONESLATE, dx, dy + 1.0, dz, Math.PI / 2);
          box(0.8, 0.8, 0.05, GLASS, dx, dy + 0.3, dz + 0.82);
        }
      } else if (s.type === 'barn') {
        // A field barn: rough stone, a big cart door, slit vents, stone slates at 35°.
        const col = s.kind === 'moor' ? hp(GRIT) : hp(COTS), Hw = 4.4, rh = (Dd / 2) * Math.tan(35 * Math.PI / 180);
        box(W, Hw, Dd, col, 0, y0 + Hw / 2, 0);
        geo(gableGeo(W, Dd, rh, 0.2, 0.2), s.kind === 'moor' ? 0x5d5a52 : STONESLATE, 0, y0 + Hw, 0);
        box(2.8, 3.2, 0.1, 0x3a2f26, 0, y0 + 1.6, F + 0.04);
        steps(0, y0, F, 3.0, tone(col, 0.08));
        box(3.2, 0.35, 0.16, tone(col, 0.1), 0, y0 + 3.4, F + 0.08);
        for (const lx of [-W / 2 + 1.3, W / 2 - 1.3]) box(0.14, 0.7, 0.05, 0x1f1c18, lx, y0 + 2.6, F + 0.04);
        for (const lx of [-W / 2 + 2, 0, W / 2 - 2]) box(0.7, 0.12, 0.25, tone(col, 0.1), lx, y0 + 2.1, -F - 0.1); // throughstones
      } else if (s.type === 'huts') {
        // A row of beach huts on the shingle, doors to the sea, pastel boards, white trim.
        const n = Math.round(W / 2.9);
        for (let q = 0; q < n; q++) {
          const cx = -W / 2 + (q + 0.5) * 2.9, c = hp(HUTS);
          box(0.3, 0.4, Dd + 0.2, 0x6d6255, cx - 0.85, y0 + 0.2, 0); box(0.3, 0.4, Dd + 0.2, 0x6d6255, cx + 0.85, y0 + 0.2, 0);
          box(2.0, 2.2, Dd, c, cx, y0 + 1.5, 0);
          geo(gableGeo(Dd, 2.0, 0.8, 0.12, 0.1), 0xf0f0ea, cx, y0 + 2.6, 0, Math.PI / 2);
          box(1.1, 1.8, 0.06, new THREE.Color(c).multiplyScalar(0.75).getHex(), cx, y0 + 1.35, -F - 0.03);
          for (const e of [-0.95, 0.95]) box(0.08, 2.2, 0.08, 0xf0f0ea, cx + e, y0 + 1.5, -F - 0.02);
          steps(cx, y0 + 0.4, -F, 1.0, 0x8a7a62, -1);
        }
        // the steps down from the promenade to the shingle, in the gap at the row's end
        const gp = hutGap(s), gx = W / 2 + 1.45, top = heightAt(gp.ig, VAL, HALF + 5.45), bot = gAt(gx, F + 1);
        // (anchored on the promenade, so it moves with the road where it dips to the sea; its
        // foot is where the lifted shingle will be, measured from there)
        const z0 = F + s.offF - gp.off, z1 = F + 1, [wx, wz] = at(gx, z0), lb = liftY(bot, wz) - (liftY(top, wz) - top);
        if (top - lb > 0.4) {
          P.anchor = [wx, wz];
          const n = Math.min(30, Math.ceil((top - lb) / 0.19));
          for (let q = 0; q < n; q++) { const t = q / n, h = (top - lb) * (1 - t) + 0.1; box(1.5, h, (z0 - z1) / n + 0.05, 0xb5ae9e, gx, lb - 0.1 + h / 2, z0 - (z0 - z1) * (t + 0.5 / n)); }
          P.anchor = at(0, 0);
        }
      }
      P.anchor = null;
    }

    // ---- the roadside, sample by sample ----
    const kindOf = (i) => KINDS.find((q) => regionW(i, q) > 0.5);
    const along = (i, side, off) => landPt(i, side, off, ground(i, side, off)); // (on the land's own lines: the promenade's edge)
    const out = (i, side, off) => { const [x, , z] = pt(i, side * off, 0); return [x, landHeightXZ(x, z, side, i), z]; }; // (straight out along the road's normal)
    const clearOfFacades = (x, z, r) => !placed.some((s) => { const [lx, lz] = s.frame.local(x, z); return Math.abs(lx) < s.w / 2 + r && Math.abs(lz) < s.d / 2 + r; });
    const shelterAt = (i) => ((i % 286) + 286) % 286 === 144; // (half-way between two lamps: they stand every 11 samples, from 7)
    const fieldWall = (A, B, col) => P.beam([A[0], A[1] - 0.15, A[2]], [B[0], B[1] - 0.15, B[2]], 1.25, 0.6, col);
    for (let i = i0; i < i1; i++) {
      const j = i + 1, a = S(i), b = S(j);
      if (a.tun >= 0 || b.tun >= 0 || a.br >= 0 || b.br >= 0) continue;
      const kind = kindOf(i);
      if (!kind || kindOf(j) !== kind || tunnelNear(i, 2)) continue;
      for (const side of [VAL, MTN]) {
        if (kind === 'shore' && side === VAL) {
          // the promenade railings: two rails on cast-iron standards every 2 m, open where steps go down
          const off = HALF + 5.45, A = along(i, side, off), B = along(j, side, off);
          if (!stairs.has(i)) {
            P.beam([A[0], A[1] + 1.0, A[2]], [B[0], B[1] + 1.0, B[2]], 0.07, 0.07, SEA_IRON);
            P.beam([A[0], A[1] + 0.5, A[2]], [B[0], B[1] + 0.5, B[2]], 0.05, 0.05, SEA_IRON);
          }
          P.add(new THREE.CylinderGeometry(0.045, 0.09, 1.1, 6), SEA_IRON, A[0], A[1] + 0.55, A[2]);
          let nearShelter = false;
          for (let d = -5; d <= 5; d++) if (shelterAt(i + d)) nearShelter = true;
          if (shelterAt(i)) shelter(i);
          else if (((i % 20) + 20) % 20 === 0 && !nearShelter && (((i - 7) % 11) + 11) % 11 >= 3 && (((i - 7) % 11) + 11) % 11 <= 8) { // (never at a lamp: they stand every 11 samples, from 7) // a bench facing the sea
            const [x, y, z] = along(i, side, HALF + 4.4), yaw = yawAt(i) + Math.PI / 2;
            P.anchor = [x, z];
            P.add(new THREE.BoxGeometry(1.8, 0.06, 0.45), 0x8a6a48, x, y + 0.45, z, yaw);
            P.add(new THREE.BoxGeometry(1.8, 0.4, 0.05), 0x8a6a48, x - Math.sin(yaw) * 0.25, y + 0.75, z - Math.cos(yaw) * 0.25, yaw);
            for (const e of [-0.8, 0.8]) P.add(new THREE.BoxGeometry(0.06, 0.45, 0.5), SEA_IRON, x + Math.cos(yaw) * e, y + 0.22, z - Math.sin(yaw) * e, yaw);
            P.anchor = null;
          }
          continue;
        }
        if (kind === 'boulevard') {
          // plane trees along the pavement, every 16 m, the sides staggered (their crowns clear of the facades)
          if (((i + (side > 0 ? 0 : 4)) % 8 + 8) % 8 === 0) {
            const [x, y, z] = along(i, side, HALF + 2.5);
            if (clearOfFacades(x, z, 4.8)) tree(x, y, z, 1.7, 'plane');
          }
          if (side === MTN && ((i % 198) + 198) % 198 === 133) street(i, side, 'pillar'); // (between two lamps)
          if (side === VAL && ((i % 140) + 140) % 140 === 70) street(i, side, 'phone');
          continue;
        }
        // stone walls along the verge: the shore's low sea-front wall, the village's and moor's dry
        // stone. A field gate beside each field wall now and then (none onto the moor's falling
        // sea side), and a gateway at each cottage's path.
        const off = HALF + 1.35, A = along(i, side, off), B = along(j, side, off), key = side * 100000;
        const gm = ((i - FIELD_AT - 1) % FIELD + FIELD) % FIELD;
        const gate = kind !== 'shore' && !(kind === 'moor' && side === VAL) && gm < 2 && hash(ch('gate'), Math.floor((i - FIELD_AT - 1) / FIELD), side) < 0.5;
        const door = kind === 'cotswold' && (doorAt.has(key + i) || doorAt.has(key + j));
        if (!gate && !door) {
          const hgt = kind === 'shore' ? 0.75 : 1.15, col = kind === 'moor' ? tone(pick(GRIT), 0.06) : kind === 'shore' ? 0xb5ae9e : tone(pick(COTS), 0.06);
          P.beam([A[0], A[1] - 0.15, A[2]], [B[0], B[1] - 0.15, B[2]], hgt + 0.15, 0.62, col);
          if (kind === 'shore') P.beam([A[0], A[1] + hgt, A[2]], [B[0], B[1] + hgt, B[2]], 0.2, 0.44, 0x9c968a); // the coping
          else { // the coping: stones set on edge along the top, each its own shade, leaning a little
            const yaw = Math.atan2(B[0] - A[0], B[2] - A[2]), dark = new THREE.Color(col).multiplyScalar(0.8);
            for (let q = 0; q < 4; q++) {
              const f = (q + 0.5) / 4, x = A[0] + (B[0] - A[0]) * f, y = A[1] + (B[1] - A[1]) * f, z = A[2] + (B[2] - A[2]) * f;
              P.add(new THREE.BoxGeometry(0.46, 0.24, 0.4), dark.clone().multiplyScalar(0.85 + rand() * 0.3).getHex(), x, y + hgt + 0.1, z, yaw, null, (rand() - 0.5) * 0.12);
            }
            P.beam([A[0], A[1] + hgt * 0.45, A[2]], [B[0], B[1] + hgt * 0.45, B[2]], 0.1, 0.66, dark.getHex()); // the throughstone course
          }
        } else if (gate && gm === 0) { // a field gate: two posts and five bars
          const yaw = Math.atan2(B[0] - A[0], B[2] - A[2]);
          P.anchor = [A[0], A[2]];
          for (const e of [0, 2 * DS]) P.add(new THREE.BoxGeometry(0.5, 1.4, 0.5), kind === 'moor' ? GRIT[0] : COTS[0], A[0] + Math.sin(yaw) * e, A[1] + 0.7, A[2] + Math.cos(yaw) * e, yaw);
          for (let q = 0; q < 5; q++) P.add(new THREE.BoxGeometry(0.06, 0.08, 2 * DS - 0.6), 0x9a8a72, A[0] + Math.sin(yaw) * DS, A[1] + 0.3 + q * 0.22, A[2] + Math.cos(yaw) * DS, yaw);
          P.anchor = null;
        }
        if (kind === 'cotswold' && (doorAt.has(key + i + 1) !== doorAt.has(key + i - 1)) && !doorAt.has(key + i)) // a gatepost at each side of a cottage's gateway
          P.add(new THREE.BoxGeometry(0.5, 1.55, 0.6), tone(COTS[0], 0.05), A[0], A[1] + 0.62, A[2], Math.atan2(B[0] - A[0], B[2] - A[2]));
        if (kind === 'shore' || tunnelNear(i, 14)) continue; // (no field wall down into a river's ravine by a bridge)
        // The fields: a wall straight out from the verge every FIELD samples to a back wall
        // along the road, so each parcel is closed. Each piece is drawn only where it is clear
        // of the buildings, along its whole length.
        const Ob = BACK(side), col = kind === 'moor' ? GRIT[1] : COTS[1];
        const clear = (P0, P1) => clearOfSites(P0[0], P0[2], 0.6) && clearOfSites(P1[0], P1[2], 0.6) && clearOfSites((P0[0] + P1[0]) / 2, (P0[2] + P1[2]) / 2, 0.6);
        const own = (Q) => { const h = nearest(Q[0], Q[2], { i }); return Math.sign(h.d) === side && side * h.d > limit(h.i, side) + 1 && Math.abs(h.i - i) < 40; };
        if (fieldLine(i)) {
          const n = Math.ceil((Ob - HALF - 1.7) / 4);
          let prev = out(i, side, HALF + 1.7);
          for (let q = 1; q <= n; q++) {
            const cur = out(i, side, HALF + 1.7 + ((Ob - HALF - 1.7) * q) / n);
            if (clear(prev, cur) && own(cur)) fieldWall(prev, cur, col);
            prev = cur;
          }
        }
        const A2 = out(i, side, Ob), B2 = out(j, side, Ob);
        if (Math.hypot(B2[0] - A2[0], B2[2] - A2[2]) > 1 && clear(A2, B2) && own(A2) && own(B2)) fieldWall(A2, B2, col); // (none where a tight bend folds it back)
        const fm = ((i % 260) + 260) % 260;
        if (kind === 'moor' && side === MTN && ((fm === 100 && fieldGap(i) > 3) || (fm === 106 && fieldGap(i - 6) <= 3))) street(i, side, 'finger');
      }
    }
    // trees and rocks off the road: oaks in the village's fields (never two crowns in one), a lone
    // thorn and crags on the moor (clear of the walls)
    const oaks = [];
    for (const side of [VAL, MTN]) {
      for (let n = 0; n < 9; n++) {
        const i = i0 + Math.floor(rand() * (i1 - i0)), kind = kindOf(i), r0 = rand(), o = rand(), sz = 0.5 + rand() * 1.3;
        if (!kind || kind === 'boulevard' || kind === 'shore' || tunnelNear(i, 4)) continue;
        const off = HALF + 4 + o * (side === VAL ? 44 : 15), Ob = BACK(side), [x, y1, z] = out(i, side, off), y = y1 - 0.2;
        if (!clearOfSites(x, z, 4)) continue;
        const R = kind === 'cotswold' ? 1.2 : r0 < 0.12 ? 0.8 : sz * 1.3 + 0.3; // (the trunk, or the crag's reach)
        if ((fieldGap(i) * DS < R + 0.4 && off < Ob) || Math.abs(off - Ob) < R + 0.4 || off - HALF - 1.7 < R) continue;
        if (kind === 'cotswold') {
          if (r0 >= 0.6 || oaks.some((q) => Math.hypot(q[0] - x, q[1] - z) < 11)) continue;
          oaks.push([x, z]); tree(x, y, z, 1 + rand() * 0.4, 'oak');
        } else if (r0 < 0.12) tree(x, y, z, 0.55, 'thorn');
        else if (r0 < 0.75) P.add(new THREE.DodecahedronGeometry(1, 0), tone(0x8b8579, 0.15), x, y + sz * 0.35, z, rand() * 6, new THREE.Vector3(sz * 1.3, sz * 0.7, sz));
      }
    }

    // A tree: trunk and a crown of faceted puffs (plane: a tall clean stem, its crown lifted
    // over the lamps, pruned narrow along the street; oak: broad; thorn: small and bent with
    // the wind off the sea).
    function tree(x, y, z, s, sort) {
      P.anchor = [x, z];
      const c = pick(TREE);
      if (sort === 'plane') {
        const base = 6.0, k = s / 1.7; // (the crown's underside: over a lamp's finial at 5.5)
        P.add(new THREE.CylinderGeometry(0.2 * k, 0.32 * k, base + 2.5, 6), 0x8d8370, x, y + (base + 2.5) / 2, z);
        for (let q = 0; q < 4; q++) {
          const a = (q / 4) * Math.PI * 2 + rand(), ps = 2.3 * k * (0.9 + rand() * 0.1);
          P.add(new THREE.IcosahedronGeometry(1, 0), tone(c, 0.12), x + Math.cos(a) * 2.0 * k, y + base + ps * 0.8, z + Math.sin(a) * 2.0 * k, rand() * 6, new THREE.Vector3(ps, ps * 0.8, ps));
        }
        const pt2 = 2.8 * k;
        P.add(new THREE.IcosahedronGeometry(1, 0), tone(c, 0.12), x, y + base + 4.3 * k, z, rand() * 6, new THREE.Vector3(pt2, pt2 * 0.85, pt2));
        P.anchor = null;
        return;
      }
      const stem = sort === 'oak' ? 2.6 : 1.2, crown = sort === 'oak' ? 4.0 : 1.5;
      P.add(new THREE.CylinderGeometry(0.16 * s, 0.26 * s, stem * s + 1.5, 6), TRUNK, x, y + (stem * s + 1.5) / 2, z);
      const lean = sort === 'thorn' ? 1.2 : 0;
      const n = sort === 'thorn' ? 2 : 5;
      for (let q = 0; q < n; q++) {
        const a = (q / n) * Math.PI * 2 + rand(), r = q === 0 ? 0 : crown * s * 0.55;
        const ps = crown * s * (0.65 + rand() * 0.3);
        P.add(new THREE.IcosahedronGeometry(1, 0), tone(c, 0.12), x + Math.cos(a) * r - lean, y + stem * s + crown * s * (q === 0 ? 0.9 : 0.55) + rand(), z + Math.sin(a) * r, rand() * 6, new THREE.Vector3(ps, ps * 0.8, ps));
      }
      P.anchor = null;
    }
    // A promenade shelter (6 × 3 m): four cast-iron posts, a glazed screen on the road side, a
    // bench facing the sea, a hipped roof.
    function shelter(i) {
      const [x, y, z] = along(i, VAL, HALF + 3.5), h = yawAt(i);
      const fx = Math.sin(h), fz = Math.cos(h), nx = Math.cos(h) * VAL, nz = -Math.sin(h) * VAL; // along, and out to sea
      const at2 = (u, v) => [x + fx * u + nx * v, z + fz * u + nz * v];
      P.anchor = [x, z];
      for (const u of [-2.8, 2.8]) for (const v of [-1.2, 1.2]) { const [px, pz] = at2(u, v); P.add(new THREE.CylinderGeometry(0.07, 0.1, 2.6, 6), SEA_IRON, px, y + 1.3, pz); }
      { const [px, pz] = at2(0, -1.2); P.add(new THREE.BoxGeometry(0.06, 1.7, 5.6), 0x9fb8c0, px, y + 1.25, pz, h); }
      { const [px, pz] = at2(0, -0.85); P.add(new THREE.BoxGeometry(0.45, 0.06, 5.2), 0x8a6a48, px, y + 0.45, pz, h); }
      P.add(new THREE.BoxGeometry(3.3, 0.22, 6.3), 0xf0f0ea, x, y + 2.62, z, h); // the fascia
      const roof = new THREE.ConeGeometry(1, 1, 4); roof.rotateY(Math.PI / 4);
      P.add(roof, 0x5e6b70, x, y + 2.73 + 0.45, z, h, new THREE.Vector3(1.75 * Math.SQRT2, 0.9, 3.25 * Math.SQRT2));
      P.anchor = null;
    }
    // Street furniture: a pillar box, a phone box, a fingerpost.
    function street(i, side, what) {
      const off = what === 'finger' ? HALF + 2.2 : HALF + 1.6, [x, y, z] = along(i, side, off), yaw = yawAt(i);
      if (!clearOfSites(x, z, 0.8)) return;
      P.anchor = [x, z];
      if (what === 'pillar') {
        P.add(new THREE.CylinderGeometry(0.27, 0.3, 1.45, 10), 0xc8202a, x, y + 0.72, z);
        P.add(new THREE.SphereGeometry(0.3, 10, 5, 0, Math.PI * 2, 0, Math.PI / 2), 0xc8202a, x, y + 1.45, z);
        P.add(new THREE.CylinderGeometry(0.34, 0.34, 0.12, 10), 0x1c1e20, x, y + 0.06, z);
        P.add(new THREE.BoxGeometry(0.32, 0.05, 0.05), 0x1c1e20, x - Math.cos(yaw) * side * 0.27, y + 1.15, z + Math.sin(yaw) * side * 0.27, yaw + Math.PI / 2);
      } else if (what === 'phone') {
        P.add(new THREE.BoxGeometry(1.0, 2.4, 1.0), 0xc8202a, x, y + 1.2, z, yaw);
        P.add(new THREE.BoxGeometry(1.1, 0.25, 1.1), 0xc8202a, x, y + 2.5, z, yaw);
        P.add(new THREE.BoxGeometry(0.7, 1.4, 1.04), 0x9fb8c0, x, y + 1.45, z, yaw);
        P.add(new THREE.BoxGeometry(1.04, 1.4, 0.7), 0x9fb8c0, x, y + 1.45, z, yaw);
        P.add(new THREE.BoxGeometry(1.06, 0.18, 1.06), 0x1c1e20, x, y + 2.25, z, yaw);
      } else {
        P.add(new THREE.BoxGeometry(0.13, 2.4, 0.13), 0xf0eee6, x, y + 1.2, z, yaw);
        for (const [e, h] of [[0.3, 2.1], [-0.4, 1.8]]) P.add(new THREE.BoxGeometry(0.06, 0.2, 1.0), 0xf0eee6, x, y + h, z + e * 0, yaw + e * 2);
        P.add(new THREE.SphereGeometry(0.1, 6, 4), 0xc8202a, x, y + 2.45, z);
      }
      P.anchor = null;
    }
  }

  // ---- the backdrop: the fells along the far shore, the Tor across the bay ----
  function backdrop(rand, mirror, SEA) {
    const g = new THREE.Group();
    g.name = 'backdrop-england';
    const sky = new THREE.Color(0xcfe4f2);
    const haze = (hex, k) => new THREE.Color(hex).multiplyScalar(1 + (rand() - 0.5) * 0.08).lerp(sky, k);
    const list = [];
    const add = (geo, col, x, y, z, yaw = 0, sx = 1, sy = 1, sz = 1) => {
      const gg = geo.index ? geo.toNonIndexed() : geo;
      gg.scale(sx, sy, sz); gg.rotateY(yaw); gg.translate(x, y, z);
      const c = new THREE.Color(col), arr = new Float32Array(gg.attributes.position.count * 3);
      for (let q = 0; q < arr.length; q += 3) { arr[q] = c.r; arr[q + 1] = c.g; arr[q + 2] = c.b; }
      gg.setAttribute('color', new THREE.BufferAttribute(arr, 3));
      gg.deleteAttribute('uv'); gg.computeVertexNormals();
      list.push(gg);
    };
    // The fells: rounded domes, faceted, crags grey at the tops, hazed with distance.
    for (let k = 0; k < 28; k++) {
      const z = -4200 + k * 320 + rand() * 200, x = 2300 + rand() * 2600, R = 520 + rand() * 480, h = 240 + rand() * 520;
      if (Math.abs(Math.atan2(x, z) - TOR_BEARING) < 0.12 && Math.hypot(x, z) < 6000 && h > 380) continue; // (the Tor stands clear against them)
      const k2 = THREE.MathUtils.clamp((Math.hypot(x, z) - 2000) / 5000, 0, 1) * 0.3 + 0.38;
      add(new THREE.SphereGeometry(1, 9, 4, 0, Math.PI * 2, 0, Math.PI / 2), haze([0x6f7a4c, 0x7b7f55, 0x66704a][k % 3], k2), x, SEA - 2, z, rand() * 6, R, h, R * (0.7 + rand() * 0.5));
      if (rand() < 0.7) add(new THREE.ConeGeometry(R * 0.32, h * 0.32, 5), haze(0x8b8579, k2), x + (rand() - 0.5) * R * 0.3, SEA + h * 0.84, z + (rand() - 0.5) * R * 0.3, rand() * 6);
    }
    // The Tor: a steep lone hill out of the flat levels, terraced flanks, a roofless tower.
    const [tx, tz] = [Math.sin(TOR_BEARING) * TOR_DIST, Math.cos(TOR_BEARING) * TOR_DIST];
    add(new THREE.CylinderGeometry(900, 1100, 6, 16), haze(0x7a9a52, 0.3), tx, SEA + 1, tz);            // the levels
    const prof = [[560, 0], [470, 40], [380, 90], [300, 150], [220, 205], [150, 245], [85, 272], [30, 285]];
    for (let q = 0; q < prof.length - 1; q++) {
      const [r0, y0] = prof[q], [r1, y1] = prof[q + 1];
      add(new THREE.CylinderGeometry(r1, r0, y1 - y0, 11), haze(q % 2 ? 0x6f9043 : 0x7a9a4a, 0.22), tx, SEA + 4 + (y0 + y1) / 2, tz, q * 0.3, 1, 1, 0.72);
    }
    add(new THREE.BoxGeometry(11, 26, 11), haze(0x9a907a, 0.18), tx, SEA + 4 + 285 + 13, tz, 0.3);
    add(new THREE.BoxGeometry(13, 2, 13), haze(0x8a8070, 0.18), tx, SEA + 4 + 285 + 26, tz, 0.3);
    add(new THREE.BoxGeometry(4, 9, 11.5), haze(0x5a5448, 0.2), tx, SEA + 4 + 285 + 6, tz, 0.3);           // its open arch
    // (past the fog, as Fuji is: its own haze baked into the colours)
    const mat = toon({ vertexColors: true, fog: false });
    const mesh = new THREE.Mesh(mergeGeometries(list), mat);
    mesh.castShadow = false; mesh.frustumCulled = false;
    const refl = mirror(mesh.geometry, SEA, 300, true);
    refl.frustumCulled = false;
    g.add(mesh, refl);
    return { group: g, refl, mat };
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
  return { site, draw, backdrop, footprints };
}
