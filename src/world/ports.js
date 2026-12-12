// Harbours and ports: what stands on a harbour's or a port's quay and out on the water.
// A fishing harbour (refs: design/zones/harbour.md): boats moored along the quay, a
// pontoon, a slipway with boats hauled up, the fish market shed and the co-op's ice plant,
// crates, nets and floats, and out on the water a breakwater of tetrapods with its red and
// white lights. A port (design/zones/port.md): ship-to-shore cranes over a container ship,
// the container yard with its gantries and light towers, warehouses and tanks across the
// road, and in some a shipyard: a hull on the building berth under a goliath crane, a ship
// fitting out under jib cranes, steel blocks.
//
// Each stretch is planned once, as data: items with their footprints (oriented boxes),
// each placed only where it fits (on the quay, clear of the road; or on the water) and
// clear of everything placed before it, with a few tries each (the build-zone skill). A
// chunk then draws the items anchored in it. Everything is built where it stands (final
// world coordinates: the quays are down at the water, past the land's lift).
import * as THREE from 'three';
import { Tris } from './track.js';

const YEL = 0xe8c22a, INK = 0x2b2b2d, IRON = 0x3c3f44, CONC = 0xb9b4a8, RUBBER = 0x1d1d1f;
const BOX_COLS = [0x2d5f9a, 0xb5372e, 0xd9772b, 0x3f7f4e, 0x8b8f93, 0xe9e6dc, 0x7a4a2c, 0x2f8a8c, 0x9c2f5a, 0x23486e, 0xc9a227];
const SEG_M = 32; // m of quay edge per edge-furniture item

export function createPorts(ctx) {
  const { S, DS, VAL, MTN, SEA, limit, nearest, landPt, quayY, random, hash, ch, regionOf, QUAY } = ctx;
  const plans = new Map();
  const clamp = THREE.MathUtils.clamp;

  // ---- geometry in a local frame: origin (x0, y0, z0), local +z along yaw ----
  function frame(P, x0, y0, z0, yaw) {
    const c = Math.cos(yaw), s = Math.sin(yaw);
    const at = (lx, lz) => [x0 + lx * c + lz * s, z0 - lx * s + lz * c];
    const F = {
      at, y0,
      geo(g, col, lx, ly, lz, ry = 0, scale = null, tilt = 0) { const [x, z] = at(lx, lz); P.add(g, col, x, y0 + ly, z, yaw + ry, scale, tilt); },
      box(w, h, d, col, lx, ly, lz, ry = 0, tilt = 0) { F.geo(new THREE.BoxGeometry(w, h, d), col, lx, ly, lz, ry, null, tilt); }, // (ly: its centre)
      cyl(rt, rb, h, col, lx, ly, lz, seg = 8) { F.geo(new THREE.CylinderGeometry(rt, rb, h, seg), col, lx, ly, lz); },
      rod(a, b, w, col, h = w) { // a, b: local [lx, ly, lz], centre line of the bar
        const [ax, az] = at(a[0], a[2]), [bx, bz] = at(b[0], b[2]);
        const dx = bx - ax, dy = b[1] - a[1], dz = bz - az, len = Math.hypot(dx, dy, dz);
        if (len < 1e-3) return;
        P.add(new THREE.BoxGeometry(w, h, len), col, (ax + bx) / 2, y0 + (a[1] + b[1]) / 2, (az + bz) / 2, Math.atan2(dx, dz), null, -Math.atan2(dy, Math.hypot(dx, dz)));
      },
    };
    return F;
  }
  // A lofted hull: ring(t) (t 0 stern → 1 bow) gives the section as points from the right
  // sheer down round the keel to the left sheer, and its mid height (faces turned out from it).
  function loft(n, ring) {
    const hull = new Tris(), deck = new Tris(), W = new THREE.Color(1, 1, 1);
    let prev = ring(0);
    { // the transom
      const p = prev.pts, cz = p[0][2], cy = prev.mid;
      for (let m = 0; m < p.length - 1; m++) hull.tri([0, cy, cz], p[m], p[m + 1], W, [0, cy, cz + 1], -1);
    }
    for (let k = 1; k <= n; k++) {
      const cur = ring(k / n), a = prev.pts, b = cur.pts, ref = [0, (prev.mid + cur.mid) / 2, (a[0][2] + b[0][2]) / 2];
      for (let m = 0; m < a.length - 1; m++) hull.quad(a[m], a[m + 1], b[m + 1], b[m], W, ref, -1);
      deck.quad(a[0], a[a.length - 1], b[b.length - 1], b[0], W, 'up');
      prev = cur;
    }
    return { hull: hull.geometry(), deck: deck.geometry() };
  }
  const section = (z, half, mid) => ({ mid, pts: [...half.map(([x, y]) => [x, y, z]), ...half.slice(0, -1).reverse().map(([x, y]) => [-x, y, z])] });
  // A boat's hull, origin at the waterline amidships, bow toward +z: length L, beam B,
  // freeboard D (higher toward the bow), draft T.
  function boatHull(L, B, D, T) {
    return loft(10, (t) => {
      const bow = t > 0.55 ? Math.pow((1 - t) / 0.45, 0.65) : 1, stern = 0.84 + 0.16 * Math.min(1, t / 0.3);
      const w = (B / 2) * bow * stern, sheer = D + 0.45 * D * Math.max(0, (t - 0.55) / 0.45) ** 2, keel = -T * (t > 0.8 ? 1 - ((t - 0.8) / 0.2) * 0.7 : 1);
      return section((t - 0.5) * L, [[w, sheer], [w * 0.97, 0], [w * 0.6, keel * 0.6], [0, keel]], (sheer + keel) / 2);
    });
  }
  function shipHull(L, B, D, T) {
    return loft(14, (t) => {
      const bow = t > 0.78 ? Math.pow((1 - t) / 0.22, 0.55) : 1, stern = t < 0.08 ? 0.82 + 0.18 * (t / 0.08) : 1;
      const w = (B / 2) * bow * stern, sheer = D + 1.5 * Math.max(0, (t - 0.85) / 0.15) ** 2;
      return section((t - 0.5) * L, [[w, sheer], [w, 0], [w * 0.97, -T * 0.8], [w * 0.75, -T], [0, -T]], (sheer - T) / 2);
    });
  }

  // ---- the assets (F: a frame at the item's base; local +z its length) ----
  // A Japanese coastal fishing boat: white FRP hull with a coloured sheer stripe, the
  // wheelhouse aft of midships, a mast forward of it, a steadying sail on a mast at the stern;
  // squid boats carry a line of big lamps.
  function fishingBoat(F, L, r, tint) {
    const B = L * 0.27, D = 1 + L * 0.06, T = L * 0.06;
    const hullCol = tint?.hull ?? (r() < 0.75 ? 0xf2f1ea : r() < 0.5 ? 0xd9e6ee : 0xeee3c6);
    const stripe = tint?.stripe ?? [0x2a5aa8, 0xb8322b, 0x2e7d5b, 0x1d3b6e][Math.floor(r() * 4)];
    const { hull, deck } = boatHull(L, B, D, T);
    F.geo(hull, hullCol, 0, 0, 0);
    F.geo(deck, tint?.deck ?? 0x7f98a8, 0, -0.35, 0);
    const { hull: band } = boatHull(L * 1.004, B * 1.02, D, T); // the stripe: a band just under the gunwale (the rest of it inside the hull)
    F.geo(band, stripe, 0, D * 0.76, 0, 0, new THREE.Vector3(1, 0.22, 1));
    const deckY = D - 0.35, hz = -L * 0.12, hl = L * 0.2, hw = B * 0.62;
    F.box(hw, 2, hl, tint?.house ?? 0xf6f5ef, 0, deckY + 1, hz); // wheelhouse
    F.box(hw + 0.04, 0.55, hl * 0.3, 0x1f2a33, 0, deckY + 1.45, hz + hl * 0.36); // its windows
    F.box(hw + 0.3, 0.12, hl + 0.4, tint?.roof ?? 0xf6f5ef, 0, deckY + 2.06, hz); // roof
    F.cyl(0.25, 0.25, 0.4, 0xf2f2f2, -hw * 0.2, deckY + 2.32, hz); // radar
    F.box(1.2, 0.06, 0.12, 0x333333, -hw * 0.2, deckY + 2.6, hz);
    const mz = hz + hl / 2 + 0.6;
    F.cyl(0.07, 0.09, 5.5, 0xe9e9e9, 0, deckY + 2.75, mz); // mast
    F.box(1.6, 0.07, 0.07, 0xe9e9e9, 0, deckY + 4.6, mz);
    F.cyl(0.12, 0.12, 0.18, 0xffd36a, 0, deckY + 5.55, mz);
    const sz = -L * 0.44; // the steadying sail at the stern
    F.cyl(0.06, 0.08, 4.5, 0xe9e9e9, 0, deckY + 2.25, sz);
    F.box(0.04, 3, 1.3, r() < 0.5 ? 0xf4f2ea : 0xc7463c, 0, deckY + 2.6, sz - 0.66);
    if (!tint && L > 8 && r() < 0.35) { // squid lamps, a row of them from the mast to the bow and the stern
      F.rod([0, deckY + 3.4, sz], [0, deckY + 3.4, L * 0.4], 0.03, 0x333333);
      for (let z = sz + 0.8; z < L * 0.4; z += 1.25) F.geo(new THREE.SphereGeometry(0.22, 6, 4), 0xfff1c4, 0, deckY + 3.1, z);
    } else if (!tint && r() < 0.4) { // or the catch flags (tairyō-bata) at the bow
      for (let k = 0; k < 2; k++) {
        const z = L * 0.3 - k * 0.5;
        F.cyl(0.04, 0.04, 3.4, 0xd8c08a, (k - 0.5) * 0.6, deckY + 1.7, z);
        F.box(0.02, 0.9, 1.4, [0xd62f2f, 0x2b5cb8, 0xf2c230, 0xffffff][Math.floor(r() * 4)], (k - 0.5) * 0.6, deckY + 2.9, z - 0.72);
      }
    }
    F.box(B * 0.5, 0.5, 1.2, 0x3567a5, 0, deckY + 0.25, -L * 0.33); // a tub or a hatch aft
  }
  // A small open boat: white hull, a blue deck, a console and an outboard at the stern.
  function smallBoat(F, L, r) {
    const B = L * 0.34, D = 0.75, T = 0.35;
    const { hull, deck } = boatHull(L, B, D, T);
    F.geo(hull, r() < 0.8 ? 0xf3f2ec : 0xdbe8ef, 0, 0, 0);
    F.geo(deck, 0x4f86b8, 0, -0.3, 0);
    F.box(0.7, 0.8, 0.6, 0xf3f2ec, 0, D + 0.1, -L * 0.05); // console
    F.box(0.45, 0.65, 0.5, 0x3a3d42, 0, D + 0.15, -L / 2 - 0.2); // outboard
    F.box(0.12, 0.8, 0.18, 0x3a3d42, 0, D - 0.4, -L / 2 - 0.3);
  }
  // A tetrapod: four tapered legs out of a centre toward the corners of a tetrahedron.
  const TETRA = [[1, 1, 1], [1, -1, -1], [-1, 1, -1], [-1, -1, 1]].map((v) => new THREE.Vector3(...v).normalize());
  const LEG = new THREE.CylinderGeometry(0.42, 0.85, 1.9, 6);
  function tetrapod(P, x, y, z, r, s = 1) {
    const q = new THREE.Quaternion().setFromEuler(new THREE.Euler(r() * 6.3, r() * 6.3, r() * 6.3));
    const col = new THREE.Color(0xa8a8a2).multiplyScalar(0.88 + r() * 0.2).getHex();
    for (const d0 of TETRA) {
      const d = d0.clone().applyQuaternion(q);
      P.add(LEG, col, x + d.x * 0.95 * s, y + d.y * 0.95 * s, z + d.z * 0.95 * s, Math.atan2(d.x, d.z), new THREE.Vector3(s, s, s), Math.acos(clamp(d.y, -1, 1)));
    }
  }
  // A harbour light: square base room, a round tower, gallery and lantern.
  function lighthouse(F0, red) {
    const c = red ? 0xc9312b : 0xf2f1ec, trim = red ? 0xf2f1ec : 0xc9312b;
    const F = { ...F0, box: (w, h, d, col, x, y, z, ry, t) => F0.box(w, h, d, col, x - 1.3, y, z, ry, t), cyl: (a, b, h, col, x, y, z, sg) => F0.cyl(a, b, h, col, x - 1.3, y, z, sg), geo: (g, col, x, y, z) => F0.geo(g, col, x - 1.3, y, z) };
    F.box(2.6, 2.4, 2.6, c, 0, 1.2, 0);
    F.box(0.9, 1.8, 0.06, 0x4a4f55, 0, 0.9, 1.31); // door
    F.cyl(1.05, 1.3, 8, c, 0, 6.4, 0, 12);
    F.cyl(1.7, 1.7, 0.2, trim, 0, 10.5, 0, 12); // gallery
    for (let k = 0; k < 10; k++) { const a = (k / 10) * Math.PI * 2; F.cyl(0.04, 0.04, 0.9, 0xdddddd, Math.cos(a) * 1.6, 11.05, Math.sin(a) * 1.6, 4); }
    F.cyl(0.75, 0.75, 1.3, 0x2c3a48, 0, 11.25, 0, 10); // lantern glass
    F.geo(new THREE.ConeGeometry(0.95, 0.8, 10), c, 0, 12.3, 0);
    for (let k = 0; k < 5; k++) F.box(0.5, 0.05, 0.05, 0x666666, 0, 2.9 + k * 1.3, -1.2); // ladder rungs
    F.box(0.05, 6.4, 0.05, 0x666666, 0.25, 5.8, -1.22); F.box(0.05, 6.4, 0.05, 0x666666, -0.25, 5.8, -1.22);
  }
  // A breakwater: rubble mound up out of the sea, a concrete cap with a parapet on the
  // seaward side (+x), tetrapods piled along it.
  function breakwater(P, F, len, r) {
    const sh = new THREE.Shape([new THREE.Vector2(-10, -3.5), new THREE.Vector2(10, -3.5), new THREE.Vector2(3.4, 0), new THREE.Vector2(-3.4, 0)]);
    const mound = new THREE.ExtrudeGeometry(sh, { depth: len, bevelEnabled: false });
    mound.translate(0, 0, -len / 2);
    F.geo(mound, 0x7d7a72, 0, -0.4, 0);
    F.box(6.2, 0.6, len, CONC, 0, -0.1, 0);
    F.box(1, 1.4, len, CONC, 2.6, 0.9, 0);
    const [ox, oz] = F.at(0, 0);
    for (let z = -len / 2 + 2; z < len / 2 - 2; z += 2.3) for (const row of [0, 1]) {
      const lx = 5 + row * 2.6 + (r() - 0.5) * 0.8, ly = row ? -1.6 : 0.2;
      const [x, wz] = F.at(lx, z + (r() - 0.5) * 0.8);
      tetrapod(P, x, F.y0 + ly, wz, r);
    }
    return [ox, oz];
  }
  // Quay edge: the yellow and black kerb, bollards, black fenders and ladders down the wall.
  // One sample's length of it (k: the sample, for the spacing).
  function edgeKit(F, len, k, ladder) {
    F.box(0.35, 0.22, len - 0.06, k % 2 ? INK : YEL, -0.5, 0.11, 0);
    if (k % 8 === 0) { F.cyl(0.22, 0.26, 0.55, IRON, -1.3, 0.27, 0, 8); F.cyl(0.32, 0.32, 0.1, IRON, -1.3, 0.6, 0, 8); }
    if (k % 4 === 2) F.box(0.3, 1.7, 0.9, RUBBER, 0.16, -1.05, 0);
    if (ladder) {
      F.box(0.07, 2.8, 0.07, 0xd0b020, 0.1, -1.3, -0.25); F.box(0.07, 2.8, 0.07, 0xd0b020, 0.1, -1.3, 0.25);
      for (let y = -2.5; y < 0.1; y += 0.4) F.box(0.06, 0.05, 0.5, 0xd0b020, 0.12, y, 0);
    }
  }
  // The fish market (oroshi-ichiba): a long open shed by the water, its roof on steel posts.
  function fishShed(F, w, d, r) {
    const roofY = 6.2, roof = r() < 0.5 ? 0xd9dde0 : 0x6f8fae;
    F.box(w, 0.25, d, 0xc8c4ba, 0, 0.12, 0); // floor slab
    for (let x = -w / 2 + 0.3; x <= w / 2 - 0.29; x += (w - 0.6) / Math.round((w - 0.6) / 6)) for (const z of [-d / 2 + 0.3, d / 2 - 0.3]) F.box(0.3, roofY, 0.3, 0x8d949b, x, roofY / 2, z);
    for (const s of [-1, 1]) F.box(w + 1, 0.15, d / 2 + 0.9, roof, 0, roofY + 0.55, s * (d / 4 + 0.2), 0, s * 0.12);
    F.box(w * 0.995, 1.4, 0.15, 0xf0efe8, 0, roofY - 0.7, -d / 2 + 0.3); // the back wall's band (a sign board)
    for (let k = 0; k < 9; k++) { // crate stacks and tubs on the floor
      const x = (r() - 0.5) * (w - 3), z = (r() - 0.5) * (d - 4), n = 1 + Math.floor(r() * 4), c = [0x2d6fb5, 0xe06a2b, 0x3b9a5a, 0xe9e3d0][Math.floor(r() * 4)];
      for (let m = 0; m < n; m++) F.box(1.1, 0.32, 0.7, c, x, 0.25 + 0.16 + m * 0.33, z);
    }
  }
  // The co-op's ice plant: a two-storey block with a chute out toward the quay and tanks on the roof.
  function icePlant(F, w, d) {
    F.box(w, 8, d, 0xe6e1d4, 0, 4, 0);
    F.box(w + 0.04, 0.6, d + 0.04, 0x2f5f9e, 0, 6.8, 0); // its blue band
    for (let x = -w / 2 + 2; x < w / 2 - 1; x += 3) F.box(1.4, 1, 0.06, 0x2c3640, x, 5.2, d / 2 + 0.01);
    F.box(3.6, 3.4, 0.08, 0x8f969c, -w / 4, 1.7, d / 2 + 0.02); // shutter
    F.rod([w / 4, 6, d / 2], [w / 4, 2.6, d / 2 + 4.5], 1.1, 0x9aa1a7); // ice chute
    F.cyl(1.1, 1.1, 2.2, 0xd8dcdf, -w / 4, 9.1, 0, 10); F.cyl(1.1, 1.1, 2.2, 0xd8dcdf, w / 4 - 1, 9.1, 0, 10);
  }
  // Nets heaped on a pallet, a pile of floats, crates, drums.
  function gearPile(F, r) {
    const k = r();
    if (k < 0.3) { F.box(2.6, 0.9, 1.8, [0x2f6d4a, 0x355d8e, 0x6b7d3a][Math.floor(r() * 3)], 0, 0.45, 0); F.box(2.1, 0.5, 1.4, 0x2a5a3f, 0.1, 1.1, -0.1); }
    else if (k < 0.55) { for (let m = 0; m < 9; m++) F.geo(new THREE.SphereGeometry(0.32, 6, 4), r() < 0.6 ? 0xf08a24 : 0x3f9a4f, (r() - 0.5) * 2, 0.3 + (m > 5 ? 0.45 : 0), (r() - 0.5) * 1.4); }
    else if (k < 0.8) { for (let m = 0; m < 4; m++) for (let n = 0; n < 1 + Math.floor(r() * 4); n++) F.box(1.05, 0.32, 0.68, [0x2d6fb5, 0xe06a2b, 0x3b9a5a][m % 3], (m % 2) * 1.1 - 0.55, 0.16 + n * 0.33, Math.floor(m / 2) * 0.72 - 0.36); }
    else for (let m = 0; m < 4; m++) F.cyl(0.29, 0.29, 0.88, r() < 0.5 ? 0x2b5fa5 : 0xb33a2e, (m % 2) * 0.62 - 0.31, 0.44, Math.floor(m / 2) * 0.62 - 0.31, 8);
  }
  // A small gear shed: corrugated walls and a lean-to roof.
  function gearShed(F, w, d, r) {
    const c = [0x8a8f86, 0x7d6a55, 0x5f7486][Math.floor(r() * 3)];
    F.box(w, 3, d, c, 0, 1.5, 0);
    F.box(w + 0.6, 0.12, d + 0.8, 0x5d636a, 0, 3.25, 0, 0, 0.08);
    F.box(w * 0.5, 2.3, 0.06, 0x3a3e44, 0, 1.15, d / 2 + 0.02);
  }
  // A slipway: a concrete ramp from the quay's edge down under the water (local +z out to sea).
  function ramp(F, len, w, drop) {
    const g = new THREE.BoxGeometry(w, 0.5, Math.hypot(len, drop));
    F.geo(g, 0xa8a398, 0, -drop / 2 - 0.2, len / 2, 0, null, Math.atan2(drop, len));
  }
  // A ship-to-shore container crane, red and white: two portal frames on the rails (local
  // x across the rails, waterside leg at x = 0, landside at -gauge), the boom out over the
  // water (+x) and back over the yard; booms of idle cranes raised.
  function stsCrane(F, gauge, r, raised) {
    const red = 0xc4352d, wht = 0xf1efe9, legH = 44, sp = 8;
    for (const z of [-sp, sp]) {
      for (const x of [0, -gauge]) { F.rod([x, 0, z], [x, legH, z], 1.6, (x === 0) === (z > 0) ? red : wht); F.box(2.4, 1.6, 3.6, IRON, x, 0.8, z); }
      F.rod([0, legH, z], [-gauge, legH, z], 1.8, red);
      F.rod([0, 14, z], [-gauge, 14, z], 1.2, wht);
      F.rod([0, 14, z], [-gauge, legH - 1, z], 0.6, wht);
    }
    for (const x of [0, -gauge]) F.rod([x, legH, -sp], [x, legH, sp], 1.6, wht);
    // the apex (A-frame) and the girder over the portal and back
    for (const z of [-sp + 1, sp - 1]) { F.rod([-gauge * 0.3, legH, z], [-gauge * 0.45, legH + 26, 0], 1.1, red); F.rod([-gauge * 0.75, legH, z], [-gauge * 0.45, legH + 26, 0], 1.1, red); }
    F.rod([-gauge - 22, legH + 3, 0], [0, legH + 3, 0], 3.2, wht, 2.8); // backreach girder
    F.box(10, 5, 9, wht, -gauge - 14, legH + 7, 0); // machinery house
    F.box(10.05, 0.6, 9.05, red, -gauge - 14, legH + 9.2, 0);
    const out = 52;
    if (raised) { // boom up, near vertical
      F.rod([0, legH + 3, 0], [6, legH + 3 + out * 0.97, 0], 2.8, red, 2.6);
      F.rod([-gauge * 0.45, legH + 26, 0], [5, legH + 3 + out * 0.7, 0], 0.4, 0x777777);
    } else {
      F.rod([0, legH + 3, 0], [out, legH + 3, 0], 2.8, red, 2.6);
      for (const x of [out * 0.45, out]) F.rod([-gauge * 0.45, legH + 26, 0], [x, legH + 4.5, 0], 0.35, 0x777777); // stays
      F.rod([-gauge - 22, legH + 4.5, 0], [-gauge * 0.45, legH + 26, 0], 0.35, 0x777777);
      const tx = 6 + r() * 30; // the trolley and its spreader
      F.box(4, 2.2, 4.4, wht, tx, legH + 1, 0);
      F.box(3, 2.6, 2.8, 0x2c3a48, tx, legH - 1.4, 1.4); // cab
      const sy = 14 + r() * 20;
      F.rod([tx, legH, -1], [tx, sy + 1, -1], 0.08, 0x333333); F.rod([tx, legH, 1], [tx, sy + 1, 1], 0.08, 0x333333);
      F.box(2.6, 0.8, 12.4, 0xd6a826, tx, sy, 0, Math.PI / 2);
    }
  }
  // A container: 12.2 × 2.6 × 2.44 m, its long side along local z.
  const BOX = new THREE.BoxGeometry(2.4, 2.55, 12.1);
  const boxCol = (r) => new THREE.Color(BOX_COLS[Math.floor(r() * BOX_COLS.length)]).multiplyScalar(0.92 + r() * 0.12).getHex();
  // A block of the yard: rows across (local x), bays along (z), stacks 1–4 high.
  function yardBlock(F, rows, bays, r) {
    for (let a = 0; a < rows; a++) for (let b = 0; b < bays; b++) {
      const n = r() < 0.08 ? 0 : 1 + Math.floor(r() * 4);
      for (let k = 0; k < n; k++) F.geo(BOX, boxCol(r), (a - (rows - 1) / 2) * 2.75, 1.28 + k * 2.6, (b - (bays - 1) / 2) * 12.6);
    }
  }
  // A rubber-tyred gantry over a block: legs on tyres either side, the girder across.
  function rtg(F, span, r) {
    const h = 18.5, c = r() < 0.5 ? 0xe9c22e : 0xd8dadc;
    for (const x of [-span / 2, span / 2]) {
      for (const z of [-4, 4]) { F.rod([x, 1.2, z], [x, h, z * 0.4], 0.9, c); F.box(1.1, 1.4, 2.2, RUBBER, x, 0.7, z); }
      F.rod([x, 1.4, -4.6], [x, 1.4, 4.6], 0.9, c);
    }
    for (const z of [-1.6, 1.6]) F.rod([-span / 2 - 0.5, h, z], [span / 2 + 0.5, h, z], 1.3, c, 1.8);
    F.box(3, 2.2, 2.4, 0xeeeeee, span / 2 - 2.5, h - 2.2, 0); F.box(3.6, 2.2, 3.6, c, (r() - 0.5) * span * 0.6, h + 1.6, 0);
  }
  function lightTower(F) {
    F.cyl(0.35, 0.6, 32, 0x9aa0a6, 0, 16, 0, 8);
    F.box(4.4, 1.4, 1.2, 0x6c7176, 0, 32.4, 0);
    F.box(4.2, 1, 0.1, 0xfdf4d8, 0, 32.2, 0.62);
  }
  // A container ship, bow toward +z: dark hull, white house aft with its funnel, the
  // containers in bays ahead of it and one aft.
  function containerShip(F, L, B, r) {
    const Fb = 7.5, T = 4;
    const hullC = [0x1f2f4a, 0x24272b, 0x6b2224, 0x2b4d3c][Math.floor(r() * 4)];
    const { hull, deck } = shipHull(L, B, Fb, T);
    F.geo(hull, hullC, 0, 0, 0);
    F.geo(deck, 0x7d3a2c, 0, -0.3, 0);
    F.geo(shipHull(L * 1.002, B * 1.01, Fb, T).hull, 0xa83228, 0, 0.1, 0, 0, new THREE.Vector3(1, 0.08, 1)); // the boot-top line, at the waterline
    const hz = -L * 0.32, hl = 14;
    for (let k = 0; k < 6; k++) {
      F.box(B - 6 - k * 0.6, 2.8, hl, 0xf2f1ec, 0, Fb + 1.4 + k * 2.8, hz);
      F.box(B - 5.9 - k * 0.6, 0.7, hl * 1.004, 0x2c3a48, 0, Fb + 2.1 + k * 2.8, hz);
    }
    F.box(B + 0.4, 2.4, 5, 0xf2f1ec, 0, Fb + 18, hz + 3); // the bridge, wings out to the sides
    F.box(B + 0.45, 0.8, 5.05, 0x2c3a48, 0, Fb + 18.3, hz + 3);
    const fc = [0xc4352d, 0x2b5fa5, 0xf2c230, 0x1d1d1f][Math.floor(r() * 4)];
    F.box(5, 9, 6, 0xf2f1ec, 0, Fb + 21, hz - 9); F.box(5.05, 2.2, 6.05, fc, 0, Fb + 23.5, hz - 9); // funnel
    const rows = Math.floor((B - 2) / 2.55), z0 = hz + hl / 2 + 2, z1 = L * 0.28; // (the bays stop where the bow narrows)
    for (let z = z0 + 6.3; z < z1; z += 13) {
      const top = 2 + Math.floor(r() * 5);
      F.box(B - 1.4, 0.8, 12.6, 0x5d6066, 0, Fb + 0.4, z); // hatch cover
      for (let a = 0; a < rows; a++) {
        const n = Math.max(0, top - (Math.abs(a - (rows - 1) / 2) > rows * 0.42 ? 1 : 0) - (r() < 0.12 ? 2 : 0));
        for (let k = 0; k < n; k++) F.geo(BOX, boxCol(r), (a - (rows - 1) / 2) * 2.55, Fb + 2.1 + k * 2.6, z);
      }
    }
    F.box(B * 0.6, 2.4, 3, hullC, 0, Fb + 1.2, L * 0.36); // the breakwater on the foredeck
  }
  // A level-luffing jib crane on a portal on the quay edge (local +x out over the water).
  function jibCrane(F, r) {
    const c = 0xf1efe9, red = 0xc4352d;
    for (const x of [-4, 4]) for (const z of [-4, 4]) F.rod([x, 0, z], [x * 0.4, 10, z * 0.4], 0.8, c);
    F.box(5, 1.2, 5, c, 0, 10.4, 0);
    F.cyl(1.4, 1.6, 14, c, 0, 18, 0, 10);
    F.box(7, 4.5, 4.5, c, -1.5, 26.8, 0); F.box(7.05, 0.8, 4.55, red, -1.5, 28.6, 0);
    F.box(2.4, 2.2, 2.4, 0x2c3a48, 2.4, 25.6, 2.2);
    const a = 0.5 + r() * 0.5, len = 36;
    const tip = [Math.cos(a) * len, 26 + Math.sin(a) * len, 0];
    F.rod([1, 26, 0], tip, 1.2, red); F.rod([-4, 30, 0], [-1, 36, 0], 0.8, c); F.rod([-1, 36, 0], tip, 0.3, 0x777777);
    F.box(3, 2, 3, 0x6f747a, -6, 26, 0); // counterweight
    F.rod([tip[0], tip[1], 0], [tip[0], tip[1] - 14 - r() * 10, 0], 0.08, 0x333333);
  }
  // The goliath crane over the building berth: two legs on rails along the quay, the box
  // girder across (local x), its trolleys.
  function goliath(F, span, r) {
    const h = 64, wht = 0xf1efe9, red = 0xc4352d;
    for (const x of [-span / 2, span / 2]) {
      for (const z of [-7, 7]) F.rod([x, 0, z], [x, h, z * 0.3], 2.6, wht);
      F.box(4, 2.4, 20, IRON, x, 1.2, 0);
    }
    F.box(span + 10, 9, 8, wht, 0, h + 4, 0);
    F.box(span + 10.1, 1.6, 8.1, red, 0, h + 7.4, 0);
    for (const x of [-span * 0.2, span * 0.25]) { F.box(6, 4, 10, 0xd8d8d8, x, h - 1.6, 0); F.rod([x, h - 3, 0], [x, 18 + r() * 20, 0], 0.15, 0x333333); }
  }
  // A ship on the building berth: the lower hull built, the upper blocks part done.
  function berthHull(F, L, B, r) {
    const { hull, deck } = shipHull(L, B, 6, 7);
    F.geo(hull, 0x9c4a2e, 0, 8.2, 0);
    F.geo(deck, 0x8a8f93, 0, 7.9, 0);
    for (let z = -L * 0.45; z < L * 0.42; z += 9) F.box(B * 0.5, 1.2, 2, 0x6a5a48, 0, 0.6, z); // keel blocks
    for (let z = -L * 0.3; z < L * 0.3; z += 13) if (r() < 0.6) { const h = 3 + r() * 4; F.box(B - 4, h, 11, r() < 0.5 ? 0x8b8f93 : 0x9c4a2e, 0, 14.2 + h / 2, z); }
  }
  // A port warehouse or a fabrication hall: long shed, low-pitched roof, roller doors.
  function warehouse(F, w, d, h, r, hall) {
    const c = hall ? 0x7f8f9c : [0xd9d6cc, 0xb9c4cc, 0xc8b89a][Math.floor(r() * 3)];
    F.box(w, h, d, c, 0, h / 2, 0);
    for (const s of [-1, 1]) F.box(w + 1, 0.3, d / 2 + 0.8, hall ? 0x5f6b75 : 0x8a9096, 0, h + 0.9, s * (d / 4 + 0.15), 0, s * 0.09);
    for (let x = -w / 2 + 6; x < w / 2 - 4; x += 12) F.box(4.8, Math.min(5.5, h - 2), 0.08, 0x5d646b, x, Math.min(5.5, h - 2) / 2, d / 2 + 0.03);
    F.box(w + 0.02, 1.2, d + 0.02, hall ? 0x2f5f9e : 0x8a8f86, 0, h - 1.6, 0);
  }
  function tank(F, rad, h) {
    F.cyl(rad, rad, h, 0xeeede6, 0, h / 2, 0, 18);
    F.geo(new THREE.ConeGeometry(rad * 1.02, 1.6, 18), 0xd9d8d0, 0, h + 0.8, 0);
    for (let k = 0; k < 7; k++) { const a = k * 0.33; F.box(1, 0.12, 1.4, 0x888888, Math.cos(a) * (rad + 0.6), 1 + k * (h / 7.4), Math.sin(a) * (rad + 0.6), -a); }
  }

  // ---- planning a stretch ----
  function stretchOf(i) {
    const st = S(i).st;
    if (plans.has(st)) return plans.get(st);
    const kind = regionOf(st);
    let plan = null;
    if (kind === 'harbour' || kind === 'port') plan = planStretch(st, kind, i);
    plans.set(st, plan);
    return plan;
  }
  function planStretch(st, kind, i) {
    let a = i, b = i;
    while (S(a - 1).st === st) a--;
    while (S(b + 1).st === st) b++;
    // (only where the stretch is fully itself: away from its tunnels, both ends)
    while (a < b && (S(a).tun >= 0 || S(a).bl > 0)) a++;
    while (b > a && (S(b).tun >= 0 || S(b).bl > 0)) b--;
    a += 40; b -= 40;
    const items = [], boxes = [];
    const pl = { st, kind, a, b, items, boxes };
    if (b - a < 60) return pl;
    const r = random(Math.floor(hash(ch(`port${kind}`), st) * 4294967296) | 0);
    const Q = QUAY[kind];
    // The quay's edge, sample by sample, and the way out to sea from it.
    const E = [], N = [];
    for (let j = a - 2; j <= b + 2; j++) { const p = landPt(j, VAL, Q + S(j).lay + ctx.HALF, 0); E.push([p[0], p[2]]); }
    for (let k = 0; k < E.length; k++) {
      const p = E[Math.max(0, k - 1)], q = E[Math.min(E.length - 1, k + 1)], ex = q[0] - p[0], ez = q[1] - p[1], l = Math.hypot(ex, ez);
      N.push([(VAL * ez) / l, (-VAL * ex) / l]);
    }
    const eAt = (j) => E[clamp(j - a + 2, 0, E.length - 1)], nAt = (j) => N[clamp(j - a + 2, 0, N.length - 1)];
    // Signed distance seaward of the edge (+ out on the water, - back on the quay).
    function seaward(x, z, j0) {
      let best = Infinity, sd = 0;
      for (let k = Math.max(0, j0 - a - 30); k < Math.min(E.length - 1, j0 - a + 34); k++) {
        const [ax, az] = E[k], [bx, bz] = E[k + 1], ex = bx - ax, ez = bz - az;
        const u = clamp(((x - ax) * ex + (z - az) * ez) / (ex * ex + ez * ez), 0, 1), px = ax + ex * u, pz = az + ez * u, d = Math.hypot(x - px, z - pz);
        if (d < best) { best = d; sd = Math.sign((x - px) * N[k][0] + (z - pz) * N[k][1]) * d; }
      }
      return sd;
    }
    const hint = { i: a };
    const corners = (t, m) => {
      const c = Math.cos(t.yaw), s = Math.sin(t.yaw), out = [];
      for (const [u, v] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) { const lx = u * (t.hw + m), lz = v * (t.hd + m); out.push([t.x + lx * c + lz * s, t.z - lx * s + lz * c]); }
      return out;
    };
    // where: 'quay' (VAL, on the quay, m clear of the edge and the road), 'land' (MTN, clear
    // of the road), 'water' (out past the edge), 'edge' (straddling it: only the stretch's ends checked)
    function placeable(t, where, m) {
      for (const [x, z] of corners(t, m)) {
        hint.i = clamp(hint.i, a - 200, b + 200);
        const h = nearest(x, z, hint);
        if (h.i < a || h.i > b) return false;
        if (where === 'edge') continue;
        if (where === 'land') { if (MTN * h.d - limit(h.i, MTN) < 4) return false; continue; }
        const sd = seaward(x, z, h.i);
        if (where === 'quay' && (sd > -0.0 || VAL * h.d - limit(h.i, VAL) < 4)) return false;
        if (where === 'water' && sd < 0) return false;
      }
      return true;
    }
    function sat(p, q) {
      if (p.y0 >= q.y1 || q.y0 >= p.y1) return false;
      const A = corners(p, 0), B = corners(q, 0);
      for (const poly of [A, B]) for (let k = 0; k < 4; k++) {
        const [x0, z0] = poly[k], [x1, z1] = poly[(k + 1) % 4], nx = z1 - z0, nz = x0 - x1;
        let amin = Infinity, amax = -Infinity, bmin = Infinity, bmax = -Infinity;
        for (const [x, z] of A) { const v = x * nx + z * nz; amin = Math.min(amin, v); amax = Math.max(amax, v); }
        for (const [x, z] of B) { const v = x * nx + z * nz; bmin = Math.min(bmin, v); bmax = Math.max(bmax, v); }
        if (amax <= bmin || bmax <= amin) return false;
      }
      return true;
    }
    const grow = (t, m) => ({ ...t, hw: t.hw + m, hd: t.hd + m });
    // Try to place: fp() gives the item's boxes for this try; all must fit and clear the rest.
    function place(where, margin, fp, build, kindName, tries = 1) {
      for (let n = 0; n < tries; n++) {
        const parts = fp(n);
        if (!parts) continue;
        if (!parts.every((t) => placeable(t, t.where ?? where, t.edgeM ?? margin))) continue;
        if (parts.some((t) => boxes.some((o) => o.group !== t.group || t.group == null ? sat(grow(t, margin), o) : false))) continue;
        const group = parts[0].group ?? `${kindName}${items.length}`;
        for (const t of parts) boxes.push({ ...t, group, kind: t.kind ?? kindName, src: kind });
        const c = parts[0];
        hint.i = nearest(c.x, c.z, hint).i;
        items.push({ i: hint.i, build, kind: kindName });
        return true;
      }
      return false;
    }
    const yQ = (z) => quayY(z) + 0.005;
    // A spot `along` samples in at `sd` m seaward of the edge, yawed along the edge (local +z
    // along the coast, local +x out to sea).
    const spot = (j, sd) => {
      const [ex, ez] = eAt(j), [nx, nz] = nAt(j);
      return { x: ex + nx * sd, z: ez + nz * sd, yaw: Math.atan2(nx, nz) - Math.PI / 2 };
    };
    // (yaw: local +z along the coast toward later samples, local +x = the sea normal)
    const fixYaw = (j, s) => { const [nx, nz] = nAt(j); return { ...s, yaw: Math.atan2(-nz, nx) }; };
    const at = (j, sd) => fixYaw(j, spot(j, sd));
    const cuts = []; // edge stretches (sample ranges) kept free of the kerb: arms, slipways, gangways
    const cutAt = (j0, j1) => cuts.push([j0, j1]);

    if (kind === 'harbour') planHarbour();
    else planPort();

    // The edge kit along the rest of the quay, SEG_M at a time.
    const segS = Math.round(SEG_M / DS);
    for (let j = a; j + segS <= b; j += segS) {
      const free = [];
      let k0 = null;
      for (let k = j; k <= j + segS; k++) {
        const cut = cuts.some(([c0, c1]) => k >= c0 && k <= c1);
        if (!cut && k0 == null) k0 = k;
        if ((cut || k === j + segS) && k0 != null) { if (k - k0 >= 2) free.push([k0, k]); k0 = null; }
      }
      for (const [k0, k1] of free) {
        const lad = r() < 0.3;
        items.push({ i: k0, kind: 'edge', build: (P) => {
          for (let k = k0; k < k1; k++) { // one sample's length at a time, following the curve
            const s0 = eAt(k), s1 = eAt(k + 1), [nx, nz] = nAt(k), len = Math.hypot(s1[0] - s0[0], s1[1] - s0[1]);
            const F = frame(P, (s0[0] + s1[0]) / 2, yQ(s0[1]), (s0[1] + s1[1]) / 2, Math.atan2(-nz, nx));
            edgeKit(F, len + 0.02, k, lad && k === Math.floor((k0 + k1) / 2));
          }
        } });
      }
    }
    if (kind === 'port') { // the crane rails, along the apron
      for (let j = a; j + segS <= b; j += segS) items.push({ i: j, kind: 'rails', build: (P) => {
        for (let k = j; k < j + segS; k++) for (const sd of [-3, -33]) {
          const p0 = spot(k, sd), p1 = spot(k + 1, sd), F = frame(P, 0, yQ(p0.z), 0, 0);
          F.rod([p0.x, 0.03, p0.z], [p1.x, 0.03, p1.z], 0.35, 0x55575b, 0.08);
        }
      } });
    }
    pl.seaward = seaward;
    return pl;

    function planHarbour() {
      // Out on the water: an arm out from the quay, the breakwater along the coast from its
      // end, the entrance, and a second arm with the white light.
      const D = 95 + r() * 30, len = b - a;
      const j0 = a + Math.floor(len * (0.1 + r() * 0.1)), j1 = Math.min(b - 30, j0 + Math.floor(Math.min(len * 0.6, 260 + r() * 140) / DS));
      const armA = (jj, sdTo) => () => {
        const p0 = at(jj, -2), p1 = at(jj, sdTo);
        const cx = (p0.x + p1.x) / 2, cz = (p0.z + p1.z) / 2;
        return [{ x: cx, z: cz, yaw: p0.yaw + Math.PI / 2, hw: 10, hd: Math.hypot(p1.x - p0.x, p1.z - p0.z) / 2, y0: SEA - 4, y1: yQ(cz) + 2, where: 'edge', group: 'breakwater', water: true }];
      };
      const bw = (P, jj, sdTo, lightAt) => {
        const p0 = at(jj, -1), p1 = at(jj, sdTo), L = Math.hypot(p1.x - p0.x, p1.z - p0.z);
        const F = frame(P, (p0.x + p1.x) / 2, SEA + 2.6, (p0.z + p1.z) / 2, p0.yaw + Math.PI / 2);
        F.y0 = SEA + 2.6;
        breakwater(P, F, L, random(jj * 31 + st));
        if (lightAt) { const u = 4 / L, G = frame(P, p1.x + (p0.x - p1.x) * u, SEA + 2.8, p1.z + (p0.z - p1.z) * u, p0.yaw + Math.PI / 2); lighthouse(G, lightAt === 'red'); }
      };
      if (place('edge', 0, armA(j0, D), (P) => bw(P, j0, D, null), 'breakwater')) cutAt(j0 - 6, j0 + 6);
      { // the main breakwater, along the coast from the arm's end
        const p0 = at(j0, D), p1 = at(j1, D), L = Math.hypot(p1.x - p0.x, p1.z - p0.z), yaw = at(Math.floor((j0 + j1) / 2), D).yaw; // (local +x: out to sea)
        const fp = () => [{ x: (p0.x + p1.x) / 2, z: (p0.z + p1.z) / 2, yaw, hw: 10, hd: L / 2 - 6, y0: SEA - 4, y1: SEA + 6, group: 'breakwater', water: true }];
        place('water', 0, fp, (P) => {
          const F = frame(P, (p0.x + p1.x) / 2, SEA + 2.6, (p0.z + p1.z) / 2, yaw); F.y0 = SEA + 2.6;
          breakwater(P, F, L, random(st * 13));
          const G = frame(P, p1.x - (p1.x - p0.x) / L * 10, SEA + 2.8, p1.z - (p1.z - p0.z) / L * 10, yaw); lighthouse(G, true);
        }, 'breakwater');
      }
      const j2 = Math.min(b - 6, j1 + Math.floor((45 + r() * 20) / DS)); // past the entrance
      if (j2 < b - 8 && place('edge', 0, armA(j2, D - 10), (P) => bw(P, j2, D - 10, 'white'), 'breakwater')) cutAt(j2 - 6, j2 + 6);
      // A pontoon out into the basin, small boats either side of it.
      const jp = j0 + Math.floor((j1 - j0) * (0.35 + r() * 0.3)), pLen = 34;
      if (place('water', 1, () => { const p = at(jp, pLen / 2 + 3); return [{ ...p, yaw: p.yaw + Math.PI / 2, hw: 1.6, hd: pLen / 2 + 1.5, y0: SEA - 1, y1: SEA + 1.5 }]; }, (P) => {
        const p = at(jp, pLen / 2 + 3), F = frame(P, p.x, SEA + 0.3, p.z, p.yaw + Math.PI / 2);
        F.box(3, 0.7, pLen, 0xb9b5aa, 0, 0, 0);
        for (let z = -pLen / 2 + 2; z < pLen / 2; z += 6) for (const x of [-1.4, 1.4]) F.cyl(0.18, 0.18, 2.4, 0x777777, x, 0.4, z, 6);
        const g0 = at(jp, -0.5), g1 = at(jp, 3.2); // the gangway down to it
        frame(P, 0, 0, 0, 0).rod([g0.x, yQ(g0.z) + 0.3, g0.z], [g1.x, SEA + 0.8, g1.z], 1.4, 0x9aa0a6, 0.15);
      }, 'pontoon')) {
        cutAt(jp - 2, jp + 2);
        for (const s of [-1, 1]) for (let k = 0; k < 6; k++) {
          const Lb = 5 + r() * 2.5, out = 6 + k * 4.6 + r() * 0.6;
          const c = at(jp, out), F0 = { x: c.x + Math.sin(c.yaw) * s * (2.6 + Lb / 2 + 0.6), z: c.z + Math.cos(c.yaw) * s * (2.6 + Lb / 2 + 0.6) };
          const yaw = c.yaw + (s > 0 ? Math.PI : 0);
          if (r() < 0.2) continue;
          place('water', 0.3, () => [{ x: F0.x, z: F0.z, yaw, hw: Lb * 0.17 + 0.1, hd: Lb / 2 + 0.6, y0: SEA - 0.5, y1: SEA + 2, water: true }], (P) => smallBoat(frame(P, F0.x, SEA, F0.z, yaw), Lb, random(k * 97 + jp)), 'smallboat');
        }
      }
      // A slipway or two, small boats hauled up at its head.
      for (let n = 0; n < 2; n++) {
        const js = a + 20 + Math.floor(r() * (len - 40));
        const ok = place('edge', 1, () => { const p = at(js, 7); return [{ ...p, hw: 8.5, hd: 4.5, y0: SEA - 2, y1: yQ(p.z) + 0.5, water: true }]; }, (P) => {
          const p = at(js, -0.3), F = frame(P, p.x, yQ(p.z), p.z, p.yaw + Math.PI / 2);
          ramp(F, 16, 8, 3.8);
        }, 'slipway');
        if (!ok) continue;
        cutAt(js - 3, js + 3);
        for (const s of [-1, 1]) { // hauled-up boats on cradles beside its head, on the quay
          const c = at(js + s * 4, -6), Lb = 6 + r() * 1.5;
          place('quay', 0.8, () => [{ ...c, hw: 1.6, hd: Lb / 2 + 0.6, y0: yQ(c.z), y1: yQ(c.z) + 3 }], (P) => {
            const F = frame(P, c.x, yQ(c.z), c.z, c.yaw);
            for (const z of [-Lb * 0.3, Lb * 0.25]) F.box(1.4, 0.6, 0.4, 0x6a5a48, 0, 0.3, z);
            smallBoat(frame(P, c.x, yQ(c.z) + 0.95, c.z, c.yaw), Lb, random(js * 3 + s));
          }, 'hauled');
        }
      }
      // The fish market shed on the quay by the water, and the co-op's ice plant.
      for (let n = 0; n < 8; n++) {
        const j = a + 10 + Math.floor(r() * (len - 20)), w = 34 + r() * 18, d = 13;
        const c = at(j, -(d / 2 + 4));
        if (place('quay', 1.5, () => [{ ...c, hw: d / 2 + 0.5, hd: w / 2 + 0.5, y0: yQ(c.z), y1: yQ(c.z) + 7.5 }], (P) => fishShed(frame(P, c.x, yQ(c.z), c.z, c.yaw + Math.PI / 2), w, d, random(j)), 'fishmarket')) break;
      }
      for (let n = 0; n < 8; n++) {
        const j = a + 10 + Math.floor(r() * (len - 20)), w = 16, d = 11;
        const c = at(j, -(Q - 14));
        const ok = place('quay', 1.5, () => {
          const t = { ...c, hw: d / 2, hd: w / 2, y0: yQ(c.z), y1: yQ(c.z) + 10.5 };
          return [t];
        }, (P) => icePlant(frame(P, c.x, yQ(c.z), c.z, c.yaw + Math.PI / 2), w, d), 'iceplant');
        if (ok) break;
      }
      // Gear sheds back by the road, gear piles near the water.
      for (let n = 0; n < Math.floor(len / 22); n++) {
        const j = a + Math.floor(r() * len), w = 4 + r() * 3, d = 3 + r() * 1.5, c = at(j, -(Q - 9 - r() * 8));
        place('quay', 1, () => [{ ...c, hw: w / 2 + 0.3, hd: d / 2 + 0.4, y0: yQ(c.z), y1: yQ(c.z) + 3.5 }], (P) => gearShed(frame(P, c.x, yQ(c.z), c.z, c.yaw - Math.PI / 2), w, d, random(j * 5)), 'gearshed');
      }
      for (let n = 0; n < Math.floor(len / 7); n++) {
        const j = a + Math.floor(r() * len), c = at(j, -(3.5 + r() * 14));
        const yaw = c.yaw + (r() - 0.5) * 0.6;
        place('quay', 0.6, () => [{ ...c, yaw, hw: 1.4, hd: 1.1, y0: yQ(c.z), y1: yQ(c.z) + 1.8 }], (P) => gearPile(frame(P, c.x, yQ(c.z), c.z, yaw), random(j * 11 + n)), 'gear');
      }
      // Boats moored along the quay: fishing boats and small ones, bow either way, off the fenders.
      for (let j = a + 4; j < b - 4;) {
        const big = r() < 0.6, Lb = big ? 9 + r() * 7 : 5 + r() * 2.5, B = big ? Lb * 0.27 : Lb * 0.34;
        const jm = j + Math.round((Lb / 2 + 1) / DS), c = at(jm, 0.8 + B / 2), flip = r() < 0.5 ? Math.PI : 0;
        const ok = r() < 0.82 && place('water', 0.5, () => [{ ...c, yaw: c.yaw + flip, hw: B / 2, hd: Lb / 2 + 0.5, y0: SEA - 1, y1: SEA + 8, water: true }], (P) => {
          const F = frame(P, c.x, SEA, c.z, c.yaw + flip), rr = random(jm * 13 + st);
          big ? fishingBoat(F, Lb, rr) : smallBoat(F, Lb, rr);
        }, big ? 'fishingboat' : 'smallboat');
        j += Math.round((Lb + (ok ? 2 : 6)) / DS);
      }
      // And a few more moored out in the basin, two abreast.
      for (let n = 0; n < 10; n++) {
        const j = j0 + Math.floor(r() * (j1 - j0)), Lb = 10 + r() * 6, B = Lb * 0.27, c = at(j, 20 + r() * (D - 45)), yaw = c.yaw + (r() - 0.5) * 0.5;
        place('water', 2, () => [{ ...c, yaw, hw: B / 2, hd: Lb / 2 + 0.5, y0: SEA - 1, y1: SEA + 8, water: true }], (P) => fishingBoat(frame(P, c.x, SEA, c.z, yaw), Lb, random(j * 17 + n)), 'fishingboat');
      }
    }

    function planPort() {
      const len = b - a;
      // A shipyard at one end of some ports; the rest is the container terminal.
      const yard = len > 350 && r() < 0.6, yl = yard ? Math.floor(380 / DS) : 0, atStart = r() < 0.5;
      const ya = atStart ? a : b - yl, yb = ya + yl, ta = yard && atStart ? yb + 15 : a, tb = yard && !atStart ? ya - 15 : b;
      if (yard) planYard(ya, yb);
      // Ships alongside, the cranes over them.
      for (let j = ta + 10; j < tb - 40;) {
        const L = 150 + r() * 80, B = 26 + r() * 6, js = j + Math.round(L / 2 / DS);
        if (js + Math.round(L / 2 / DS) > tb) break;
        const c = at(js, 1.5 + B / 2), flip = r() < 0.5 ? Math.PI : 0;
        const ok = place('water', 0, () => [{ ...c, yaw: c.yaw + flip, hw: B / 2, hd: L / 2 + 2, y0: SEA - 4, y1: SEA + 34, water: true }], (P) => containerShip(frame(P, c.x, SEA, c.z, c.yaw + flip), L, B, random(js * 7 + st)), 'containership');
        if (ok) { // its cranes
          const n = 2 + Math.floor(r() * 3);
          for (let k = 0; k < n; k++) {
            const jc = js + Math.round(((k + 0.5) / n - 0.5) * (L - 30) / DS), raised = r() < 0.25;
            craneAt(jc, raised);
          }
        }
        j += Math.round((L + 25 + r() * 40) / DS);
      }
      // Spare cranes, booms up, along the empty berths.
      for (let n = 0; n < 4; n++) craneAt(ta + 20 + Math.floor(r() * (tb - ta - 40)), true);
      // The yard: blocks of containers, each with its gantry, back from the cranes' reach.
      const rows = 6, span = rows * 2.75 + 6;
      for (let j = ta + 12; j < tb - 12;) {
        const bays = 5 + Math.floor(r() * 4), blen = bays * 12.6, jm = j + Math.round(blen / 2 / DS);
        for (const sd of [-52, -52 - span - 6]) {
          if (-sd + span / 2 > Q - 9) continue;
          const c = at(jm, sd - span / 2);
          place('quay', 1, () => [{ ...c, hw: span / 2, hd: blen / 2 + 2, y0: yQ(c.z), y1: yQ(c.z) + 21 }], (P) => {
            const rr = random(jm * 3 + sd), F = frame(P, c.x, yQ(c.z), c.z, c.yaw);
            const [bx, bz] = F.at(-1.5, 0); // the stacks, the trucks' lane on the seaward side
            yardBlock(frame(P, bx, yQ(c.z), bz, c.yaw), rows, bays, rr);
            const [gx, gz] = F.at(0, (rr() - 0.5) * (blen - 12));
            rtg(frame(P, gx, yQ(c.z), gz, c.yaw), span - 1, rr);
          }, 'yardblock');
        }
        // a light tower in the aisle
        const lt = at(j + Math.round((blen + 6) / DS), -52 - span / 2);
        place('quay', 1, () => [{ ...lt, hw: 2.4, hd: 1, y0: yQ(lt.z), y1: yQ(lt.z) + 34 }], (P) => lightTower(frame(P, lt.x, yQ(lt.z), lt.z, lt.yaw)), 'lighttower');
        j += Math.round((blen + 14) / DS);
      }
      // A tug or two at the berths' ends.
      for (let n = 0; n < 2; n++) {
        const j = ta + Math.floor(r() * (tb - ta)), c = at(j, 1 + 3.5), yaw = c.yaw + (r() < 0.5 ? Math.PI : 0);
        place('water', 1, () => [{ ...c, yaw, hw: 3.5, hd: 12, y0: SEA - 2, y1: SEA + 10, water: true }], (P) => fishingBoat(frame(P, c.x, SEA, c.z, yaw), 24, random(j), { hull: 0x1d1d1f, stripe: 0xc4352d, deck: 0x7d3a2c, house: 0xf2f1ec, roof: 0xc4352d }), 'tug');
      }
      // Across the road: warehouses and tanks.
      for (let n = 0; n < Math.floor(len / 18); n++) {
        const j = a + Math.floor(r() * len), p = S(j), tank_ = r() < 0.3;
        const off = 16 + r() * 70, [x, , z] = landPt(j, MTN, ctx.HALF + off, 0);
        if (tank_) {
          const rad = 7 + r() * 6, h = 12 + r() * 8;
          place('land', 3, () => [{ x, z, yaw: p.h, hw: rad + 1.5, hd: rad + 1.5, y0: yQ(z), y1: yQ(z) + h + 2 }], (P) => tank(frame(P, x, yQ(z), z, p.h), rad, h), 'tank');
        } else {
          const w = 40 + r() * 50, d = 22 + r() * 18, h = 9 + r() * 6;
          place('land', 4, () => [{ x, z, yaw: p.h, hw: d / 2 + 0.8, hd: w / 2 + 0.8, y0: yQ(z), y1: yQ(z) + h + 2 }], (P) => warehouse(frame(P, x, yQ(z), z, p.h + Math.PI / 2), w, d, h, random(j * 7)), 'warehouse');
        }
      }
      function craneAt(jc, raised) {
        const c = at(jc, -3);
        const g = `sts${jc}`;
        place('quay', 0.5, () => {
          const [x0, z0] = [c.x, c.z];
          const portal = { x: x0 - Math.cos(c.yaw) * 15, z: z0 + Math.sin(c.yaw) * 15, yaw: c.yaw, hw: 17, hd: 10, y0: yQ(z0), y1: yQ(z0) + 48, group: g, edgeM: 0 };
          const back = { x: x0 - Math.cos(c.yaw) * 45, z: z0 + Math.sin(c.yaw) * 45, yaw: c.yaw, hw: 14, hd: 6, y0: yQ(z0) + 40, y1: yQ(z0) + 62, group: g, where: 'quay' };
          const boom = raised ? null : { x: x0 + Math.cos(c.yaw) * 28.5, z: z0 - Math.sin(c.yaw) * 28.5, yaw: c.yaw, hw: 24.5, hd: 2, y0: yQ(z0) + 38, y1: yQ(z0) + 72, group: g, where: 'water', edgeM: 0 };
          return [portal, back, ...(boom ? [boom] : [])];
        }, (P) => stsCrane(frame(P, c.x, yQ(c.z), c.z, c.yaw), 30, random(jc), raised), 'stscrane');
      }
    }

    function planYard(ya, yb) {
      const mid = Math.floor((ya + yb) / 2);
      // The building berth along the quay, the goliath over it.
      const BL = 150, BB = 26, span = 62, c = at(mid, -(16 + span / 2)); // (clear of the jib cranes on the edge)
      place('quay', 1, () => [
        { ...c, hw: span / 2 + 3, hd: BL / 2 + 6, y0: yQ(c.z), y1: yQ(c.z) + 75, kind: 'berth' },
      ], (P) => {
        const rr = random(mid);
        berthHull(frame(P, c.x, yQ(c.z), c.z, c.yaw), BL, BB, rr);
        const [gx, gz] = frame(P, c.x, 0, c.z, c.yaw).at(0, (rr() - 0.5) * BL * 0.5);
        goliath(frame(P, gx, yQ(c.z), gz, c.yaw), span, rr);
        for (const s of [-1, 1]) { // its rails
          const F = frame(P, c.x, yQ(c.z), c.z, c.yaw);
          F.box(0.4, 0.08, BL + 10, 0x55575b, s * span / 2, 0.04, 0);
        }
      }, 'goliath');
      // A ship fitting out at the quay, jib cranes over it.
      const L = 140 + r() * 40, B = 24 + r() * 4, js = mid, sc = at(js, 1.5 + B / 2);
      if (place('water', 0, () => [{ ...sc, hw: B / 2, hd: L / 2 + 2, y0: SEA - 4, y1: SEA + 30, water: true }], (P) => {
        const rr = random(js * 5), F = frame(P, sc.x, SEA, sc.z, sc.yaw);
        const { hull, deck } = shipHull(L, B, 8, 5);
        F.geo(hull, 0x23282e, 0, 0, 0); F.geo(deck, 0x8a5a3a, 0, -0.3, 0);
        F.geo(shipHull(L * 1.002, B * 1.01, 8, 5).hull, 0x9c2f2a, 0, 0.1, 0, 0, new THREE.Vector3(1, 0.08, 1));
        for (let z = -L * 0.2; z < L * 0.38; z += 18) { F.box(B * 0.6, 1.6, 12, 0x3f6a8a, 0, 8.8, z); }
        for (let k = 0; k < 5; k++) F.box(B - 5, 2.8, 12, 0xf2f1ec, 0, 9.4 + k * 2.8, -L * 0.38);
        F.box(4, 8, 5, 0xf2f1ec, 0, 26, -L * 0.42); F.box(4.05, 2, 5.05, 0x2b5fa5, 0, 28.5, -L * 0.42);
        for (let z = -L * 0.15; z < L * 0.3; z += L * 0.15) { F.cyl(0.8, 1, 12, 0xe0c23a, B * 0.22, 14, z, 8); F.rod([B * 0.22, 19, z], [B * 0.22 - 4, 26, z + 10], 0.6, 0xe0c23a); } // deck cranes
      }, 'fittingout')) {
        for (const f of [-0.3, 0.3]) {
          const jc = js + Math.round((f * L) / DS), cc = at(jc, -6);
          place('quay', 0.5, () => [{ ...cc, hw: 5, hd: 5, y0: yQ(cc.z), y1: yQ(cc.z) + 30, edgeM: 0 }], (P) => jibCrane(frame(P, cc.x, yQ(cc.z), cc.z, cc.yaw), random(jc)), 'jibcrane');
        }
      }
      // Steel blocks waiting on the quay.
      for (let n = 0; n < 14; n++) {
        const j = ya + Math.floor(r() * (yb - ya)), c2 = at(j, -(6 + r() * (Q - 14))), rr = random(j * 3 + n);
        const w = 7 + rr() * 5, d = 7 + rr() * 5, h = 3 + rr() * 4;
        place('quay', 1.2, () => [{ ...c2, hw: w / 2, hd: d / 2, y0: yQ(c2.z), y1: yQ(c2.z) + h + 0.4 }], (P) => {
          const F = frame(P, c2.x, yQ(c2.z), c2.z, c2.yaw), q = random(j * 3 + n);
          F.box(w, h, d, q() < 0.5 ? 0x8b8f93 : 0x9c5a3a, 0, h / 2, 0); F.box(w * 0.9, 0.3, d * 0.9, 0x6e7378, 0, h + 0.15, 0);
        }, 'steelblock');
      }
      // The fabrication halls across the road.
      for (let n = 0; n < 4; n++) {
        const j = ya + Math.floor(r() * (yb - ya)), p = S(j), off = 18 + r() * 40, [x, , z] = landPt(j, MTN, ctx.HALF + off, 0);
        const w = 70 + r() * 40, d = 34 + r() * 10, h = 24 + r() * 8;
        place('land', 4, () => [{ x, z, yaw: p.h, hw: d / 2 + 0.8, hd: w / 2 + 0.8, y0: yQ(z), y1: yQ(z) + h + 2 }], (P) => warehouse(frame(P, x, yQ(z), z, p.h + Math.PI / 2), w, d, h, random(j), true), 'hall');
      }
    }
  }

  return {
    // Build the items anchored in samples i0 … i1 into P (final coordinates).
    draw(P, i0, i1) {
      const seen = new Set();
      for (let i = i0; i < i1; i += 8) {
        const st = S(i).st;
        if (seen.has(st)) continue;
        seen.add(st);
        const pl = stretchOf(i);
        if (!pl) continue;
        for (const it of pl.items) if (it.i >= i0 && it.i < i1) it.build(P);
      }
    },
    // The planned footprints over samples a … b (the zone audit).
    footprints(a, b) {
      const out = [], seen = new Set();
      for (let i = a; i <= b; i += 16) {
        const st = S(i).st;
        if (seen.has(st)) continue;
        seen.add(st);
        const pl = stretchOf(i);
        if (pl) for (const t of pl.boxes) out.push({ src: t.src, kind: t.kind, x: t.x, z: t.z, yaw: t.yaw, hw: t.hw, hd: t.hd, y0: t.y0, y1: t.y1, margin: 0, group: t.group, water: t.water, side: t.where === 'land' ? MTN : VAL });
      }
      return out;
    },
    plan: (i) => stretchOf(i),
  };
}
