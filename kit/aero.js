import * as THREE from 'three';
import { mesh, sideExtrude, topExtrude, box, loftX, range } from './geo.js';

export const AERO_OPTIONS = {
  spoiler: ['none', 'ducktail', 'gt-wing', 'swan-neck', 'time-attack'],
  hood: ['stock', 'vents', 'scoop'],
  splitter: ['none', 'lip', 'race'],
  skirts: ['none', 'skirts', 'race'],
  diffuser: ['none', 'fins', 'race'],
  mirrors: ['stock', 'race', 'none'],
};

// Raycasts against the stock body (body-local space, metres) so parts sit on it.
// `L` is the car's layout (see measureLayout in cars.js): bumpers, axles, width, height.
// Every part below is positioned relative to it, so the kit fits any car.
// `glassGeometry` (optional) lets parts tell glass from paint, e.g. to keep a ducktail
// off a fastback's rear window.
export function createSurface(geometry, L, glassGeometry = null) {
  const probe = new THREE.Mesh(geometry, new THREE.MeshBasicMaterial({ side: THREE.DoubleSide }));
  const glassProbe = glassGeometry && new THREE.Mesh(glassGeometry, probe.material);
  const rc = new THREE.Raycaster();
  const cast = (origin, dir, fallback) => {
    rc.set(origin, dir);
    const hit = rc.intersectObject(probe, false)[0];
    return hit ? hit.point : fallback;
  };
  return {
    L,
    top: (x, z) => cast(new THREE.Vector3(x, 5, z), new THREE.Vector3(0, -1, 0), { y: L.top * 0.7 }).y,
    front: (x, y) => cast(new THREE.Vector3(x, y, 10), new THREE.Vector3(0, 0, -1), { z: L.front }).z,
    back: (x, y) => cast(new THREE.Vector3(x, y, -10), new THREE.Vector3(0, 0, 1), { z: L.rear }).z,
    side: (y, z) => cast(new THREE.Vector3(5, y, z), new THREE.Vector3(-1, 0, 0), { x: L.half }).x,
    glass(x, z) {
      if (!glassProbe) return false;
      rc.set(new THREE.Vector3(x, 5, z), new THREE.Vector3(0, -1, 0));
      const hit = rc.intersectObject(glassProbe, false)[0];
      return !!hit && hit.point.y >= this.top(x, z) - 0.005;
    },
  };
}

// Each builder returns a Group in body-local space. 'aero' parts follow the chosen
// finish (carbon or paint).
export function buildAero(slot, option, s) {
  const g = new THREE.Group();
  g.name = `${slot}-${option}`;
  const fn = BUILDERS[slot]?.[option];
  if (fn) fn(g, s, s.L);
  return g;
}

// Half-width of the body where a part mounts (sections from other models can make the
// tail or nose narrower than the car's widest point).
const localHalf = (s, L, y, z) => Math.min(L.half, s.side(y, z));

// Handy derived spots.
const rearOverhang = (L) => L.ra.z - L.rear;     // rear axle to back bumper
const trunkZ = (L, t) => L.rear + t * rearOverhang(L);

const BUILDERS = {
  spoiler: {
    ducktail(g, s, L) {
      // Lofted lip that follows the boot lid and kicks up at the back edge.
      const z1 = trunkZ(L, 0.175);
      // Start behind any rear window.
      let z0 = trunkZ(L, 0.46);
      while (z0 > z1 + 0.12 && s.glass(0, z0 + 0.02)) z0 -= 0.03;
      const z2 = trunkZ(L, 0.1);
      // Span only the flat of the boot lid: stop where the tail rolls off at the corners.
      const flat = (x) => s.top(x, z1) > s.top(0, z1) - 0.07 && s.top(x, z0) > s.top(0, z0) - 0.07;
      let halfW = localHalf(s, L, s.top(0, z0) - 0.06, z0) * 0.8;
      while (halfW > L.half * 0.3 && !flat(halfW)) halfW -= 0.02;
      const geo = loftX(range(-halfW, halfW, 13), (x) => {
        const k = 1 - Math.pow(Math.abs(x) / (halfW * 1.04), 4);
        const ya = s.top(x, z0);
        const yb = s.top(x, z1);
        return [[z0, ya + 0.012], [z0, ya - 0.015], [z1, yb - 0.015], [z2, yb + 0.03 + 0.06 * k]];
      });
      g.add(mesh(geo, 'paint'));
    },
    'gt-wing'(g, s, L) {
      const z = trunkZ(L, 0.345);
      wing(g, s, L, { y: s.top(0, z - 0.1) + 0.33, chord: 0.36, z, span: tailSpan(s, L, z) });
    },
    'swan-neck'(g, s, L) {
      const z = trunkZ(L, 0.345);
      const y = s.top(0, z - 0.1) + 0.29;
      const span = tailSpan(s, L, z);
      g.add(mesh(airfoil(z, y, 0.36, span), 'aero'));
      endplates(g, z + 0.02, y, 0.42, span / 2);
      for (const side of [-1, 1]) {
        const x = side * L.half * 0.42;
        const t = s.top(x, z - 0.06);
        // Post rises behind the wing, arches over and hangs the wing from its top.
        const post = sideExtrude([
          [z - 0.03, t - 0.02], [z - 0.1, t - 0.02], [z - 0.1, y + 0.1], [z - 0.18, y + 0.1],
          [z - 0.18, y + 0.035], [z - 0.23, y + 0.035], [z - 0.23, y + 0.15], [z - 0.03, y + 0.15],
        ], 0.022, x);
        g.add(mesh(post, 'aero'));
      }
    },
    'time-attack'(g, s, L) {
      const z = trunkZ(L, 0.36);
      const y = s.top(0, z - 0.1) + 0.49;
      const span = tailSpan(s, L, z) * 1.05;
      wing(g, s, L, { y, chord: 0.42, z, span });
      // Second element (flap) above and behind the main plane.
      const flap = airfoil(z - 0.3, y + 0.06, 0.18, span);
      g.add(mesh(flap, 'aero'));
    },
  },

  hood: {
    vents(g, s, L) {
      for (const side of [-1, 1]) {
        const x = side * L.half * 0.38;
        const z0 = L.fa.z - 0.44;
        const z1 = L.fa.z - 0.04;
        const y0 = s.top(x, z0);
        const y1 = s.top(x, z1);
        const angle = -Math.atan((y1 - y0) / (z1 - z0));
        const plate = box(0.32, 0.02, 0.42);
        plate.rotateX(angle);
        plate.translate(x, (y0 + y1) / 2 + 0.005, (z0 + z1) / 2);
        g.add(mesh(plate, 'rimInner'));
        for (let i = 0; i < 5; i++) {
          const t = (i + 0.5) / 5;
          const slat = box(0.32, 0.012, 0.05);
          slat.rotateX(angle - 0.5);
          slat.translate(x, y0 + (y1 - y0) * t + 0.025, z0 + (z1 - z0) * t);
          g.add(mesh(slat, 'aero'));
        }
      }
    },
    scoop(g, s, L) {
      const zb = L.fa.z - 0.74;
      const zf = L.fa.z - 0.22;
      const h = (z) => s.top(0, z);
      const shell = sideExtrude([
        [zf, h(zf) - 0.015], [zb, h(zb) - 0.015], [zb, h(zb) + 0.008], [zf, h(zf) + 0.1],
      ], 0.5);
      g.add(mesh(shell, 'paint'));
      g.add(mesh(box(0.42, 0.075, 0.02, 0, h(zf) + 0.05, zf - 0.005), 'rimInner'));
    },
  },

  splitter: {
    lip(g, s, L) {
      g.add(mesh(splitterPlate(s, L, 0.07, 0.85), 'aero'));
    },
    race(g, s, L) {
      g.add(mesh(splitterPlate(s, L, 0.17, 0.9), 'aero'));
      const ay = L.fa.y;
      for (const side of [-1, 1]) {
        const xe = side * L.half * 0.88;
        const zf = s.front(side * L.half * 0.8, ay * 0.9);
        // End plates on the splitter and two canards on each bumper corner.
        g.add(mesh(box(0.015, 0.1, 0.25, xe, ay * 0.64, zf - 0.02), 'aero'));
        for (const [y, len] of [[ay * 1.05, 0.2], [ay * 1.34, 0.15]]) {
          const c = box(len, 0.012, 0.12);
          c.rotateZ(side * 0.25);
          c.rotateY(side * -0.4);
          c.translate(side * L.half * 0.82, y, s.front(side * L.half * 0.78, y) - 0.04);
          g.add(mesh(c, 'aero'));
        }
      }
    },
  },

  skirts: {
    skirts(g, s, L) { skirt(g, s, L, 0.44, 0.12, 0.035); },
    race(g, s, L) {
      skirt(g, s, L, 0.3, 0.16, 0.06);
      const { z0 } = skirtSpan(L);
      for (const side of [-1, 1]) {
        // Little upturned winglet ahead of each rear wheel.
        g.add(mesh(box(0.012, 0.09, 0.14, side * (sillX(s, L) + 0.07), L.ra.y * 0.58, z0 + 0.08), 'aero'));
      }
    },
  },

  diffuser: {
    fins(g, s, L) { diffuser(g, s, L, 1.2, 5, 0.11, false); },
    race(g, s, L) { diffuser(g, s, L, 1.5, 7, 0.17, true); },
  },

  mirrors: {
    race(g, s, L) {
      const { x: mx, y, z } = L.mirror;
      for (const side of [-1, 1]) {
        const x = side * mx;
        g.add(mesh(box(0.13, 0.02, 0.03, x + side * 0.06, y, z), 'aero'));
        const pod = sideExtrude([[z + 0.08, y + 0.015], [z - 0.08, y - 0.01], [z - 0.08, y + 0.07], [z + 0.02, y + 0.06]], 0.09, x + side * 0.16);
        g.add(mesh(pod, 'paint'));
      }
    },
  },
};

// Wings span the tail they sit on.
function tailSpan(s, L, z) {
  return localHalf(s, L, s.top(0, z) - 0.12, z) * 1.8;
}

function airfoil(zLead, y, chord, span) {
  const c = chord;
  return sideExtrude([
    [zLead, y], [zLead - c * 0.15, y + 0.03], [zLead - c * 0.5, y + 0.035], [zLead - c, y + 0.015],
    [zLead - c * 0.5, y - 0.005], [zLead - c * 0.15, y - 0.012],
  ], span);
}

function endplates(g, zLead, y, chord, x) {
  for (const side of [-1, 1]) {
    const p = sideExtrude([
      [zLead + 0.03, y - 0.06], [zLead - chord, y - 0.04], [zLead - chord, y + 0.12], [zLead - 0.03, y + 0.09],
    ], 0.016, side * x);
    g.add(mesh(p, 'aero'));
  }
}

function wing(g, s, L, { y, chord, z, span = L.half * 1.8 }) {
  g.add(mesh(airfoil(z, y, chord, span), 'aero'));
  endplates(g, z + 0.02, y, chord + 0.04, span / 2);
  for (const side of [-1, 1]) {
    const x = side * L.half * 0.42;
    const t = s.top(x, z - 0.12);
    const upright = sideExtrude([
      [z - 0.02, t - 0.02], [z - 0.2, t - 0.02], [z - 0.26, y + 0.01], [z - 0.08, y + 0.01],
    ], 0.022, x);
    g.add(mesh(upright, 'aero'));
  }
}

function splitterPlate(s, L, reach, widthFrac) {
  const sampleY = L.fa.y * 0.7;
  const half = localHalf(s, L, L.fa.y * 0.9, L.fa.z + L.fa.r * 1.3) * widthFrac;
  const xs = range(-half, half, 11);
  const outline = xs.map((x) => [x, s.front(x * 0.95, sampleY) + reach * (1 - 0.35 * (x / half) ** 2)]);
  outline.push([half, L.front - 0.38], [-half, L.front - 0.38]);
  return topExtrude(outline, 0.025, L.fa.y * 0.48);
}

// Between the arches.
function skirtSpan(L) {
  return { z0: L.ra.z + L.ra.r * 1.15, z1: L.fa.z - L.fa.r * 1.15 };
}

function sillX(s, L) {
  const { z0, z1 } = skirtSpan(L);
  return Math.max(...range(z0 + 0.1, z1 - 0.1, 6).map((z) => s.side(L.fa.y * 0.93, z)));
}

function skirt(g, s, L, bottomFrac, height, thickness) {
  const x = sillX(s, L);
  const { z0, z1 } = skirtSpan(L);
  const y0 = L.fa.y * bottomFrac;
  for (const side of [-1, 1]) {
    g.add(mesh(box(thickness + 0.04, height, z1 - z0, side * (x + thickness / 2 - 0.02), y0 + height / 2, (z0 + z1) / 2), 'aero'));
  }
}

function diffuser(g, s, L, widthFrac, fins, finHeight, light) {
  const width = localHalf(s, L, L.ra.y * 0.9, L.ra.z - L.ra.r * 1.3) * widthFrac;
  const y = L.ra.y * 0.44;
  const zBack = s.back(0, y + 0.19) - 0.02;
  const zFront = L.rear + 0.6;
  g.add(mesh(box(width, 0.025, Math.abs(zBack - zFront), 0, y, (zBack + zFront) / 2), 'aero'));
  for (let i = 0; i < fins; i++) {
    const x = -width / 2 + 0.06 + ((width - 0.12) * i) / (fins - 1);
    const fin = sideExtrude([[zFront, y], [zBack, y], [zBack, y + finHeight], [zFront - 0.15, y + 0.01]], 0.015, x);
    g.add(mesh(fin, 'aero'));
  }
  if (light) g.add(mesh(box(0.14, 0.05, 0.02, 0, y + 0.06, zBack + 0.005), 'light'));
}
