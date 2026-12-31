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
import { taken, lean } from './parked.js';
import * as THREE from 'three';
import { LOOKS, PALETTES } from './works.js';
import { Cache } from './memory.js';

const SEG_M = 32; // m of quay edge per edge-furniture item

export function createPorts(ctx) {
  const { S, DS, VAL, MTN, SEA, limit, nearest, landPt, quayY, random, hash, ch, regionOf, QUAY } = ctx;
  const plans = new Cache();
  const clamp = THREE.MathUtils.clamp, pick = (l, q) => l[Math.min(l.length - 1, Math.floor(q * l.length))], colA = new THREE.Color(), colB = new THREE.Color();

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
    const yQ = (z) => quayY(z) + 0.14, yTop = (z, e) => quayY(z) + 0.05 + 0.07 * (1 - e / Q) + 0.035; // (the slab's top; what stands on it)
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
        const lad = r() < 0.3, tyres = hash(ch('quayBit'), st, j) < 0.3;
        items.push({ i: k0, kind: 'edge', build: (P) => {
          for (let k = k0; k < k1; k++) { // one sample's length at a time, following the curve
            const s0 = eAt(k), s1 = eAt(k + 1), [nx, nz] = nAt(k), len = Math.hypot(s1[0] - s0[0], s1[1] - s0[1]);
            P.D.place((s0[0] + s1[0]) / 2, yTop((s0[1] + s1[1]) / 2, 0), (s0[1] + s1[1]) / 2, Math.atan2(-nz, nx)); P.D.edge(len + 0.02, k, { big: kind === 'port', ladder: lad && k === Math.floor((k0 + k1) / 2), tyres });
          }
        } });
      }
    }
    // The quay's own surface: a pale concrete strip along the water in cast panels, old asphalt behind it, a white line between, patches and stains.
    const rowsE = kind === 'harbour' ? [0.3, 4, 8, 8.2, 14, 20, 26, 32, Q - 2.5] : [0.3, 4, 9, 14, 19, 24, 29, 36, 36.25, 44, 52, 60, 68, 76, 84, 92, 100, 108, Q - 2.5];
    for (let j = a; j < b; j += segS) items.push({ i: j, kind: 'slab', build: (P) => {
      const V = (k, e) => { const p = landPt(k, VAL, ctx.HALF + S(k).lay + Q - e, 0); return [p[0], yTop(p[2], e), p[2]]; }, D = P.D; D.place(0, 0, 0, 0);
      for (let k = j; k < Math.min(b, j + segS); k += 2) {
        const end = clamp((Math.min(k - a, b - k) - 1) / 12, 0, 1), k2 = Math.min(b, k + 2);
        for (let q = 0; q + 1 < rowsE.length; q++) {
          const h1 = hash(ch('panel'), k >> 1, q + st * 40), h2 = hash(ch('patch'), k >> 3, (q >> 1) + st * 40), pale = rowsE[q + 1] <= (kind === 'port' ? 36 : 8.05), line = rowsE[q + 1] - rowsE[q] < 0.5;
          let c = line ? 0xe4e0d4 : pale ? [0xbdb6aa, 0xb3aca0, 0xc4bdb1, 0xb8b1a5][Math.floor(h1 * 4)] : h2 < 0.16 ? 0x6f6e6a : h2 > 0.9 ? 0x9a978f : [0x85837d, 0x7f7e78, 0x8a8882][Math.floor(h1 * 3)];
          if (pale && !line && h2 < 0.2) c = 0xa39c8f; c = colA.setHex(0xb9b1a0).lerp(colB.setHex(c), end).getHex();
          D.B.quad(V(k, rowsE[q]), V(k2, rowsE[q]), V(k2, rowsE[q + 1]), V(k, rowsE[q + 1]), c, [V(k, 5)[0], -999, V(k, 5)[2]]);
        }
      }
    } });
    if (kind === 'port') for (let j = a; j < b; j += segS) items.push({ i: j, kind: 'fence', build: (P) => { // the terminal's fence by the road
      const D = P.D, V = (k, e, v) => { const p = landPt(k, VAL, ctx.HALF + S(k).lay + Q - e, 0); return [p[0], yTop(p[2], e) + v, p[2]]; }; D.place(0, 0, 0, 0);
      for (let k = j; k < Math.min(b, j + segS); k++) { const e = Q - 3.4, c = k % 2 ? 0xa9a7a0 : 0xb1aea6, p = V(k, e, 0), q = V(k + 1, e, 0); D.B.bar([p[0], p[1] + 0.3, p[2]], [q[0], q[1] + 0.3, q[2]], 1.2, 0.2, c); D.B.bar([p[0], p[1] + 0.8, p[2]], [p[0], p[1] + 2.5, p[2]], 0.07, 0.07, 0x8d959a); for (const v of [1.3, 1.9, 2.45]) D.B.bar([p[0], p[1] + v, p[2]], [q[0], q[1] + v, q[2]], 0.035, 0.035, 0x8d959a); for (let t = 1; t < 5; t++) { const m = [0, 1, 2].map((n) => p[n] + (q[n] - p[n]) * t / 5); D.B.bar([m[0], m[1] + 0.9, m[2]], [m[0], m[1] + 2.45, m[2]], 0.022, 0.022, 0x8d959a); } }
    } });
    if (kind === 'port') { // the crane rails, along the apron
      for (let j = a; j + segS <= b; j += segS) items.push({ i: j, kind: 'rails', build: (P) => {
        for (let k = j; k < j + segS; k++) for (const sd of [-3, -33]) {
          const p0 = spot(k, sd), p1 = spot(k + 1, sd); P.D.place(0, 0, 0, 0); P.D.B.bar([p0.x, yQ(p0.z) + 0.03, p0.z], [p1.x, yQ(p1.z) + 0.03, p1.z], 0.08, 0.35, 0x55575b);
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
      const wall = (P, x, z, yaw, o, lit) => { const D = P.D, rr = random(o.seed); D.place(x, SEA, z, yaw); D.breakwater({ ...o, r: rr }); if (lit) D.within(-0.6, 2.8, (o.headTo ?? 1) * (o.len / 2 - 3.6), 0, () => D.light(lit === 'red', rr)); };
      const bw = (P, jj, sdTo, lightAt, turn) => { // (turn: its blocks on the side of the later samples)
        const p0 = at(jj, -1), p1 = at(jj, sdTo), L = Math.hypot(p1.x - p0.x, p1.z - p0.z);
        wall(P, (p0.x + p1.x) / 2, (p0.z + p1.z) / 2, p0.yaw + Math.PI / 2 + (turn ? Math.PI : 0), { len: L, seed: jj * 31 + st, headTo: turn ? -1 : 1 }, lightAt);
      };
      if (place('edge', 0, armA(j0, D), (P) => bw(P, j0, D, null), 'breakwater')) cutAt(j0 - 6, j0 + 6);
      { // the main breakwater, along the coast from the arm's end
        const p0 = at(j0, D), p1 = at(j1, D), L = Math.hypot(p1.x - p0.x, p1.z - p0.z), yaw = at(Math.floor((j0 + j1) / 2), D).yaw; // (local +x: out to sea)
        const fp = () => [{ x: (p0.x + p1.x) / 2, z: (p0.z + p1.z) / 2, yaw, hw: 10, hd: L / 2 - 6, y0: SEA - 4, y1: SEA + 6, group: 'breakwater', water: true }];
        place('water', 0, fp, (P) => {
          wall(P, (p0.x + p1.x) / 2, (p0.z + p1.z) / 2, yaw, { len: L, seed: st * 13 }, 'red');
        }, 'breakwater');
      }
      const j2 = Math.min(b - 6, j1 + Math.floor((45 + r() * 20) / DS)); // past the entrance
      if (j2 < b - 8 && place('edge', 0, armA(j2, D - 10), (P) => bw(P, j2, D - 10, 'white', true), 'breakwater')) cutAt(j2 - 6, j2 + 6);
      // A pontoon out into the basin, small boats either side of it.
      const jp = j0 + Math.floor((j1 - j0) * (0.35 + r() * 0.3)), pLen = 34;
      if (place('water', 1, () => { const p = at(jp, pLen / 2 + 3); return [{ ...p, yaw: p.yaw + Math.PI / 2, hw: 1.6, hd: pLen / 2 + 1.5, y0: SEA - 1, y1: SEA + 1.5 }]; }, (P) => {
        const p = at(jp, 0); P.D.place(p.x, SEA, p.z, p.yaw + Math.PI / 2); P.D.pontoon({ q0: 0.2, w0: 8, w1: pLen + 3.5, up: yTop(p.z, 0) - SEA, r: random(jp) });
      }, 'pontoon')) {
        cutAt(jp - 2, jp + 2);
        for (const s of [-1, 1]) for (let k = 0; k < 6; k++) {
          const Lb = 5 + r() * 2.5, out = 10.5 + k * 4.6 + r() * 0.6;
          const c = at(jp, out), F0 = { x: c.x + Math.sin(c.yaw) * s * (2.6 + Lb / 2 + 0.6), z: c.z + Math.cos(c.yaw) * s * (2.6 + Lb / 2 + 0.6) };
          const yaw = c.yaw + (s > 0 ? Math.PI : 0);
          if (r() < 0.2) continue;
          place('water', 0.3, () => [{ x: F0.x, z: F0.z, yaw, hw: Lb * 0.17 + 0.1, hd: Lb / 2 + 0.6, y0: SEA - 0.5, y1: SEA + 2, water: true }], (P) => { P.D.place(F0.x, SEA, F0.z, yaw); P.D.skiff({ L: Lb, r: random(k * 97 + jp), far: true }); }, 'smallboat');
        }
      }
      // A slipway or two, small boats hauled up at its head.
      for (let n = 0; n < 2; n++) {
        const js = a + 20 + Math.floor(r() * (len - 40));
        const ok = place('edge', 1, () => { const p = at(js, 7); return [{ ...p, hw: 8.5, hd: 4.5, y0: SEA - 2, y1: yQ(p.z) + 0.5, water: true }]; }, (P) => {
          const p = at(js, -0.3); P.D.place(p.x, yTop(p.z, 0), p.z, p.yaw + Math.PI / 2); P.D.ramp({ len: 16, wide: 8, drop: 3.8, up: yTop(p.z, 0) - SEA, r: random(js) });
        }, 'slipway');
        if (!ok) continue;
        cutAt(js - 3, js + 3);
        for (const s of [-1, 1]) { // hauled-up boats on cradles beside its head, on the quay
          const c = at(js + s * 4, -6), Lb = 6 + r() * 1.5;
          place('quay', 0.8, () => [{ ...c, hw: 1.6, hd: Lb / 2 + 0.6, y0: yQ(c.z), y1: yQ(c.z) + 3 }], (P) => {
            const D = P.D, rr = random(js * 3 + s); D.place(c.x, yQ(c.z), c.z, c.yaw); D.cradle(Lb, 0.95); D.within(0, 0.95, 0, 0, () => D.skiff({ L: Lb, r: rr, bottom: rr() < 0.5 ? 0x8c3a30 : 0x2f5f8f }));
          }, 'hauled');
        }
      }
      // The fish market shed on the quay by the water, and the co-op's ice plant.
      for (let n = 0; n < 8; n++) {
        const j = a + 10 + Math.floor(r() * (len - 20)), w = 34 + r() * 18, d = 13;
        const c = at(j, -(d / 2 + 4));
        if (place('quay', 1.5, () => [{ ...c, hw: d / 2 + 0.5, hd: w / 2 + 0.5, y0: yQ(c.z), y1: yQ(c.z) + 7.5 }], (P) => { P.D.place(c.x, yQ(c.z), c.z, c.yaw + Math.PI / 2); P.D.market({ w, d, r: random(j) }); }, 'fishmarket')) break;
      }
      for (let n = 0; n < 8; n++) {
        const j = a + 10 + Math.floor(r() * (len - 20)), w = 16, d = 11;
        const c = at(j, -(Q - 14));
        const ok = place('quay', 1.5, () => {
          const t = { ...c, x: c.x + Math.cos(c.yaw) * 2.2, z: c.z - Math.sin(c.yaw) * 2.2, hw: d / 2 + 2.3, hd: w / 2, y0: yQ(c.z), y1: yQ(c.z) + 10.5 };
          return [t];
        }, (P) => { P.D.place(c.x, yQ(c.z), c.z, c.yaw + Math.PI / 2); P.D.ice({ w, d, r: random(j) }); }, 'iceplant');
        if (ok) break;
      }
      // Gear sheds back by the road, gear piles near the water.
      // Rows of cars parked nose to the road, gear sheds wall to wall, lamps down the middle, the fishermen's things in groups by the water.
      for (let n = 0; n < Math.floor(len / 70); n++) {
        const j = a + Math.floor(r() * len), m = 4 + Math.floor(r() * 7), c = at(j, -(Q - 9.8));
        place('quay', 0.6, () => [{ ...c, hw: 2.5, hd: m * 1.35, y0: yQ(c.z), y1: yQ(c.z) + 2 }], (P) => {
          const D = P.D, rr = random(j * 23); D.place(c.x, yQ(c.z), c.z, c.yaw - Math.PI / 2); const U = m * 1.35;
          for (let k = 0; k <= m; k++) D.B.quad([-U + k * 2.7 - 0.06, 0.0, 2.4], [-U + k * 2.7 + 0.06, 0.0, 2.4], [-U + k * 2.7 + 0.06, 0.0, -2.4], [-U + k * 2.7 - 0.06, 0.0, -2.4], 0xdedacd, [0, -9, 0]);
          const cars = []; { const full = taken(m, 0.3, () => rr()); for (let k = 0; k < m; k++) if (full[k]) cars.push([-U + k * 2.7 + 1.35 + lean(0.15, 0.3, rr(), rr()), -0.25 + (rr() - 0.5) * 0.5, (rr() < 0.8 ? 0 : Math.PI) + lean(0.05, 0.14, rr(), rr())]); } D.cars(cars, rr);
        }, 'parking');
      }
      for (let n = 0; n < Math.floor(len / 28); n++) {
        const j = a + Math.floor(r() * len), w = 3.6 * (1 + Math.floor(r() * 5)), d = 4 + r(), c = at(j, -(Q - 10.5 - r() * 4));
        place('quay', 1, () => [{ ...c, hw: d / 2 + 0.6, hd: w / 2 + 0.3, y0: yQ(c.z), y1: yQ(c.z) + 3.8 }], (P) => { P.D.place(c.x, yQ(c.z), c.z, c.yaw - Math.PI / 2); P.D.sheds({ w, d, r: random(j * 5) }); }, 'gearshed');
      }
      for (let j = a + 12; j < b - 12; j += 19) { const c = at(j, -17); place('quay', 0.5, () => [{ ...c, hw: 0.4, hd: 0.4, y0: yQ(c.z), y1: yQ(c.z) + 9 }], (P) => { P.D.place(c.x, yQ(c.z), c.z, c.yaw + Math.PI / 2); P.D.lampPost(8, false); }, 'quaylamp'); }
      for (let n = 0; n < Math.floor(len / 40); n++) { const j = a + Math.floor(r() * len), c = at(j, -(8 + r() * (Q - 24))), yaw = c.yaw + (r() - 0.5) * 0.8; place('quay', 1, () => [{ ...c, yaw, hw: 3.2, hd: 2.6, y0: yQ(c.z), y1: yQ(c.z) + 1.8 }], (P) => { P.D.place(c.x, yQ(c.z), c.z, yaw); P.D.pile(random(j * 7 + n)); }, 'gear'); }
      for (let n = 0; n < Math.floor(len / 16); n++) { // one man's corner: two to four lots side by side
        const j = a + Math.floor(r() * len), m = 2 + Math.floor(r() * 3), sd = -(3.2 + r() * 11);
        for (let k = 0; k < m; k++) { const c = at(j + k * 2 - m, sd + (r() - 0.5) * 0.8), yaw = c.yaw + Math.PI / 2 + (r() - 0.5) * 0.3; place('quay', 0.15, () => [{ ...c, yaw, hw: 1.5, hd: 1.15, y0: yQ(c.z), y1: yQ(c.z) + 1.8 }], (P) => { P.D.place(c.x, yQ(c.z), c.z, yaw); P.D.gear(random(j * 11 + n + k * 101)); }, 'gear'); }
      }
      for (let n = 0; n < Math.floor(len / 60); n++) { const j = a + Math.floor(r() * len), c = at(j, -2.2); place('quay', 0.2, () => [{ ...c, hw: 0.5, hd: 0.5, y0: yQ(c.z), y1: yQ(c.z) + 1.8 }], (P) => { P.D.place(c.x, yQ(c.z), c.z, c.yaw - Math.PI / 2); P.D.buoyPost(); }, 'ringbuoy'); }
      // Boats moored along the quay: fishing boats and small ones, bow either way, off the fenders.
      for (let j = a + 4; j < b - 4;) {
        if (r() < 0.4) { // a row of them, stern to the wall
          const m = 4 + Math.floor(r() * 5), Lr = 8.5 + r() * 4.5, sp = Lr * 0.255 + 0.9; let done = 0;
          for (let k = 0; k < m; k++) { const jm = j + Math.round((k + 0.5) * sp / DS), Lb = Lr * (0.92 + 0.16 * r()), c = at(j + (k + 0.5) * sp / DS > b ? b : jm, 1.5 + Lb / 2), off = (k + 0.5) * sp - (jm - j) * DS, x = c.x + Math.sin(c.yaw) * off, z = c.z + Math.cos(c.yaw) * off; if (place('water', 0.1, () => [{ x, z, yaw: c.yaw + Math.PI / 2, hw: Lb * 0.1275 + 0.1, hd: Lb / 2 + 0.4, y0: SEA - 1, y1: SEA + 8, water: true }], (P) => { P.D.place(x, SEA, z, c.yaw + Math.PI / 2); P.D.boat({ L: Lb, r: random(jm * 29 + k), moor: [[-1, 0, yTop(z, 0) - SEA + 0.35, 1.9]] }); }, 'fishingboat')) done++; }
          j += Math.round((m * sp + (done ? 4 : 8)) / DS); continue;
        }
        const big = r() < 0.6, Lb = big ? 9 + r() * 7 : 5 + r() * 2.5, B = big ? Lb * 0.27 : Lb * 0.34;
        const jm = j + Math.round((Lb / 2 + 1) / DS), c = at(jm, 0.8 + B / 2), flip = r() < 0.5 ? Math.PI : 0;
        const ok = r() < 0.82 && place('water', 0.5, () => [{ ...c, yaw: c.yaw + flip, hw: B / 2, hd: Lb / 2 + 0.5, y0: SEA - 1, y1: SEA + 8, water: true }], (P) => {
          const D = P.D, rr = random(jm * 13 + st), s = flip ? 1 : -1, moor = [1, -1].map((e) => [e, s, yTop(c.z, 0) - SEA + 0.35, 1.7 + B / 2]); D.place(c.x, SEA, c.z, c.yaw + flip);
          big ? D.boat({ L: Lb, r: rr, moor }) : D.skiff({ L: Lb, r: rr, moor });
        }, big ? 'fishingboat' : 'smallboat');
        j += Math.round((Lb + (ok ? 2 : 6)) / DS);
      }
      // And a few more moored out in the basin, two abreast.
      for (let n = 0; n < 10; n++) {
        const j = j0 + Math.floor(r() * (j1 - j0)), Lb = 10 + r() * 6, B = Lb * 0.27, c = at(j, 20 + r() * (D - 45)), yaw = c.yaw + (r() - 0.5) * 0.5;
        place('water', 2, () => [{ ...c, yaw, hw: B / 2, hd: Lb / 2 + 0.5, y0: SEA - 1, y1: SEA + 8, water: true }], (P) => { P.D.place(c.x, SEA, c.z, yaw); P.D.boat({ L: Lb, r: random(j * 17 + n), far: true }); }, 'fishingboat');
      }
      for (let n = 0; n < 6; n++) { const j = a + 40 + Math.floor(r() * Math.max(1, len - 80)), c = at(j, D + 55 + r() * 45), rows = 2, cols = 3 + Math.floor(r() * 3), size = 12; if (place('water', 4, () => [{ ...c, hw: rows * 7, hd: cols * 7, y0: SEA - 1, y1: SEA + 2, water: true }], (P) => { P.D.place(c.x, SEA, c.z, c.yaw); P.D.pens({ rows, cols, size, r: random(j) }); }, 'pens')) break; } // fish pens outside the wall
    }

    function planPort() {
      const len = b - a, look = pick(LOOKS, hash(ch('portLook'), st, 1)), pal = pick(PALETTES, hash(ch('portPal'), st, 1));
      // A shipyard at one end of some ports; the rest is the container terminal.
      const yard = len > 350 && r() < 0.6, yl = yard ? Math.floor(380 / DS) : 0, atStart = r() < 0.5;
      const ya = atStart ? a : b - yl, yb = ya + yl, ta = yard && atStart ? yb + 15 : a, tb = yard && !atStart ? ya - 15 : b;
      if (yard) planYard(ya, yb);
      // Ships alongside, the cranes over them.
      for (let j = ta + 10; j < tb - 40;) {
        const L0 = 150 + r() * 80, B = 26 + r() * 6, flip = r() < 0.5 ? Math.PI : 0; let L = L0, js = 0, ok = false;
        for (const [k, gap] of [[1, 1.5], [1, 4], [0.8, 4], [0.8, 7], [0.65, 7], [0.65, 10]]) { // (where the quay bends in, a shorter ship, or farther off it)
          if (ok) break;
          L = Math.max(118, L0 * k); js = j + Math.round(L / 2 / DS); if (js + Math.round(L / 2 / DS) > tb) continue;
          const c = at(js, gap + B / 2), len = L, js_ = js;
          ok = place('water', 0, () => [{ ...c, yaw: c.yaw + flip, hw: B / 2, hd: L / 2 + 2, y0: SEA - 4, y1: SEA + 38, water: true }], (P) => { P.D.place(c.x, SEA, c.z, c.yaw + flip); P.D.W.ship({ L: len, W: B, r: random(js_ * 7 + st), palette: pick(PALETTES, hash(ch('shipPal'), js_, st)), quay: flip ? 1 : -1, up: yQ(c.z) - SEA }); }, 'containership');
        }
        if (j + Math.round(118 / DS) > tb) break;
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
            const rr = random(jm * 3 + sd), D = P.D, U = span / 2 - 0.5; D.place(c.x, yQ(c.z), c.z, c.yaw);
            for (const u of [-U - 0.7, 6.95, 10.0]) for (let w = -blen / 2; w < blen / 2 - 1; w += 6.3) D.B.quad([u - 0.09, 0.05, w], [u + 0.09, 0.05, w], [u + 0.09, 0.05, w + (u > 7 ? 3.4 : 6.2)], [u - 0.09, 0.05, w + (u > 7 ? 3.4 : 6.2)], u < 0 ? 0xd8b23a : 0xdedacd, [0, -9, 0]);
            D.within(-1.5, 0, 0, 0, () => D.W.yard({ rows, bays, r: rr, palette: pal, near: sd < -53 ? 1 : 0, road: -1 }));
            const gw = (rr() - 0.5) * (blen - 14); D.within(0, 0, gw, 0, () => D.W.rtg({ span: span - 1, r: rr, hex: look.leg[0] === 0xecebe5 ? 0x7fa8c8 : look.leg[0] })); if (rr() < 0.6) D.within(8.5, 0, gw + 3 + rr() * 6, rr() < 0.5 ? 0 : Math.PI, () => D.W.trailer(rr, pal));
          }, 'yardblock');
        }
        // a light tower in the aisle
        const lt = at(j + Math.round((blen + 6) / DS), -52 - span / 2);
        place('quay', 1, () => [{ ...lt, hw: 2, hd: 2.8, y0: yQ(lt.z), y1: yQ(lt.z) + 34 }], (P) => { P.D.place(lt.x, yQ(lt.z), lt.z, lt.yaw); P.D.W.tower({ r: random(Math.round(lt.x)) }); }, 'lighttower');
        j += Math.round((blen + 14) / DS);
      }
      // A tug or two at the berths' ends.
      for (let n = 0; n < 2; n++) {
        const j = ta + Math.floor(r() * (tb - ta)), c = at(j, 1 + 4.4), yaw = c.yaw + (r() < 0.5 ? Math.PI : 0);
        place('water', 0.4, () => [{ ...c, yaw, hw: 4.3, hd: 13.5, y0: SEA - 2, y1: SEA + 16, water: true }], (P) => { P.D.place(c.x, SEA, c.z, yaw); P.D.W.tug(random(j)); }, 'tug');
      }
      // Across the road: warehouses and tanks.
      for (let n = 0; n < Math.floor(len / 18); n++) {
        const j = a + Math.floor(r() * len), p = S(j), tank_ = r() < 0.3;
        const off = 16 + r() * 70, [x, , z] = landPt(j, MTN, ctx.HALF + off, 0);
        if (tank_) {
          const R = 6.5 + r() * 3.5, h = 12 + r() * 6, rows = 1 + Math.floor(r() * 2), cols = 2 + Math.floor(r() * 3), t = 2 * R + 3.5; // a tank farm: all alike inside one low wall
          place('land', 3, () => [{ x, z, yaw: p.h, hw: rows * t / 2 + 2, hd: cols * t / 2 + 2, y0: yQ(z), y1: yQ(z) + h + 3 }], (P) => { P.D.place(x, yQ(z), z, p.h); P.D.W.farm({ rows, cols, R, h, r: random(j * 9) }); }, 'tank');
        } else {
          const w = 40 + r() * 50, d = 22 + r() * 18, h = 9 + r() * 6;
          place('land', 2, () => [{ x, z, yaw: p.h, hw: d / 2 + 3.4, hd: w / 2 + 0.8, y0: yQ(z), y1: yQ(z) + h + 3 }], (P) => { P.D.place(x, yQ(z), z, p.h + Math.PI / 2); P.D.W.warehouse({ w, d, h, r: random(j * 7), near: off < 50 }); }, 'warehouse');
        }
      }
      function craneAt(jc, raised) {
        const c = at(jc, -3);
        const g = `sts${jc}`;
        place('quay', 0.5, () => {
          const [x0, z0] = [c.x, c.z];
          const portal = { x: x0 - Math.cos(c.yaw) * 15, z: z0 + Math.sin(c.yaw) * 15, yaw: c.yaw, hw: 17, hd: 12, y0: yQ(z0), y1: yQ(z0) + 48, group: g, edgeM: 0 };
          const back = { x: x0 - Math.cos(c.yaw) * 45, z: z0 + Math.sin(c.yaw) * 45, yaw: c.yaw, hw: 14, hd: 6, y0: yQ(z0) + 40, y1: yQ(z0) + 62, group: g, where: 'quay' };
          const boom = raised ? null : { x: x0 + Math.cos(c.yaw) * 28.5, z: z0 - Math.sin(c.yaw) * 28.5, yaw: c.yaw, hw: 24.5, hd: 2, y0: yQ(z0) + 38, y1: yQ(z0) + 72, group: g, where: 'water', edgeM: 0 };
          return [portal, back, ...(boom ? [boom] : [])];
        }, (P) => { const rr = random(jc), D = P.D; D.place(c.x, yQ(c.z), c.z, c.yaw); D.W.sts({ g: 30, r: rr, raised, look, name: Math.floor(hash(ch('portLine'), st, 1) * 6) }); if (!raised) for (const u of [-8, -20]) if (rr() < 0.6) D.within(u, 0, (rr() - 0.5) * 12, rr() < 0.5 ? 0 : Math.PI, () => D.W.trailer(rr, pal)); }, 'stscrane');
      }
    }

    function planYard(ya, yb) {
      const mid = Math.floor((ya + yb) / 2);
      // The building berth along the quay, the goliath over it.
      const BL = 150, BB = 26, span = 62, c = at(mid, -(16 + span / 2)); // (clear of the jib cranes on the edge)
      place('quay', 1, () => [
        { ...c, hw: span / 2 + 3, hd: BL / 2 + 6, y0: yQ(c.z), y1: yQ(c.z) + 75, kind: 'berth' },
      ], (P) => {
        const rr = random(mid), D = P.D; D.place(c.x, yQ(c.z), c.z, c.yaw); D.W.berth({ L: BL, W: BB, r: rr });
        D.within(0, 0, (rr() - 0.5) * BL * 0.5, 0, () => D.W.goliath({ span, r: rr, look: Math.floor(hash(ch('goliath'), st, 1) * 3) })); for (const s of [-1, 1]) for (let w = -BL / 2 - 5; w < BL / 2 + 4; w += 8) D.B.box(s * span / 2 - 0.2, s * span / 2 + 0.2, 0, 0.08, w, w + 7.96, 0x55575b);
      }, 'goliath');
      // A ship fitting out at the quay, jib cranes over it.
      const L = 140 + r() * 40, B = 24 + r() * 4, js = mid, sc = at(js, 1.5 + B / 2);
      if (place('water', 0, () => [{ ...sc, hw: B / 2, hd: L / 2 + 2, y0: SEA - 4, y1: SEA + 30, water: true }], (P) => {
        P.D.place(sc.x, SEA, sc.z, sc.yaw); P.D.W.ship({ L, W: B, r: random(js * 5), quay: -1, up: yQ(sc.z) - SEA, fitting: true });
      }, 'fittingout')) {
        for (const f of [-0.36, -0.12, 0.14, 0.38]) {
          const jc = js + Math.round((f * L) / DS), cc = at(jc, -6);
          place('quay', 0.5, () => [{ ...cc, hw: 5.2, hd: 5.4, y0: yQ(cc.z), y1: yQ(cc.z) + 30, edgeM: 0 }], (P) => { const rr = random(jc); P.D.place(cc.x, yQ(cc.z), cc.z, cc.yaw); P.D.W.jib({ r: rr, look: hash(ch('jibLook'), st, 1) < 0.5 ? 0 : 1, len: 30 + rr() * 9, swing: (rr() - 0.5) * 2.4 }); }, 'jibcrane');
        }
      }
      // Steel blocks waiting on the quay.
      for (let n = 0; n < 14; n++) {
        const j = ya + Math.floor(r() * (yb - ya)), c2 = at(j, -(6 + r() * (Q - 14))), rr = random(j * 3 + n);
        const w = 7 + rr() * 5, d = 7 + rr() * 5, h = 3 + rr() * 4;
        place('quay', 1.2, () => [{ ...c2, hw: w / 2, hd: d / 2, y0: yQ(c2.z), y1: yQ(c2.z) + h + 0.4 }], (P) => {
          P.D.place(c2.x, yQ(c2.z), c2.z, c2.yaw); P.D.W.block({ w: w - 0.2, d: d - 0.2, h: h - 0.6, r: random(j * 3 + n) });
        }, 'steelblock');
      }
      // The fabrication halls across the road.
      for (let n = 0; n < 4; n++) {
        const j = ya + Math.floor(r() * (yb - ya)), p = S(j), off = 18 + r() * 40, [x, , z] = landPt(j, MTN, ctx.HALF + off, 0);
        const w = 70 + r() * 40, d = 34 + r() * 10, h = 24 + r() * 8;
        place('land', 4, () => [{ x, z, yaw: p.h, hw: d / 2 + 0.8, hd: w / 2 + 0.8, y0: yQ(z), y1: yQ(z) + h + 2 }], (P) => { P.D.place(x, yQ(z), z, p.h + Math.PI / 2); P.D.W.warehouse({ w, d, h, r: random(j), hall: true }); }, 'hall');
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
