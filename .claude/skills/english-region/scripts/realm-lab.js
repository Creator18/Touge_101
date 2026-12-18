// Realm lab (.claude/skills/english-region): checks the realm laws on a world built
// off-screen, and renders views of it. Runs in the browser pane (preview_eval); works from
// the car-select showroom (it borrows __dev.renderer; no login needed).
//
//   const L = await import('/.claude/skills/english-region/scripts/realm-lab.js?v=1');
//   await L.setup(1);                   // a world for seed 1 (call again after a reload)
//   L.realms(); L.shoreLengths(); L.leaks(); L.audit(); L.sweep([1, 2, 3, 4, 5])
//   await L.show(5200, { look: 40 })   // render from 5200 m along the road, overlaid on the page
//   L.hide()                           // remove the overlay (then preview_screenshot shows the game)
//
// Bars (SKILL.md): every Japan↔England change has a shore stretch between; every shore
// ≥ 2500 m; no Japanese system in England and no English site in Japan; no English site
// overlapping another or inside the road's barrier line.
let S = null;

export async function setup(seed = 1, { style = 'coast' } = {}) {
  const THREE = await import('three');
  const W = await import(`/src/world/world.js?v=${Date.now()}`);
  if (S?.w) { S.scene.remove(S.w.group); S.w.dispose(); }
  const w = W.createWorld(seed, { style });
  const scene = new THREE.Scene();
  scene.background = new THREE.Color(0xcfe4f2);
  scene.fog = new THREE.Fog(0xcfe4f2, 200, 2100);
  scene.add(new THREE.HemisphereLight(0xffffff, 0x667755, 1.4));
  const sun = new THREE.DirectionalLight(0xfff2dd, 2.2);
  sun.position.set(300, 300, 200);
  scene.add(sun, w.group);
  const cam = new THREE.PerspectiveCamera(60, 16 / 9, 0.5, 12000);
  S = { THREE, w, scene, cam, seed };
  return { seed, realms: realms().length };
}

// Realm runs over metres a … b: [{ realm, st, from, to }].
export function realms(a = -12000, b = 60000) { return S.w.realms(a / 2, b / 2); }
export function shoreLengths(a, b) { return realms(a, b).filter((r) => r.realm === 'shore').map((r) => Math.round(r.to - r.from)); }

// Law checks: direct Japan↔England boundaries, short shores.
export function laws(a = -12000, b = 60000) {
  const R = realms(a, b), out = { direct: 0, shortShores: [], shores: 0 };
  for (let k = 1; k < R.length; k++) if (R[k].realm !== 'shore' && R[k - 1].realm !== 'shore' && R[k].realm !== R[k - 1].realm) out.direct++;
  for (const r of R) if (r.realm === 'shore') { out.shores++; if (r.to - r.from < 2500 && k0(r, R)) out.shortShores.push(Math.round(r.to - r.from)); }
  return out;
}
const k0 = (r, R) => r !== R[0] && r !== R[R.length - 1]; // (a run cut by the range's ends isn't short)

// Leaks: Japan's roadside in England (sampled from the built chunks' dev lists and site
// lists), England's sites in Japan.
export function leaks(a = -12000, b = 60000) {
  const w = S.w, out = { shrinesInEngland: 0, housesInEngland: 0, englishInJapan: 0, bambooInEngland: 0 };
  for (const m of w.shrines) if (w.eng(m) > 0.5) out.shrinesInEngland++;
  for (const m of w.bamboo) if (w.eng(m) > 0.5) out.bambooInEngland++;
  for (const f of w.footprints(a / 2, b / 2)) {
    const m = w.metresAt(f.x, f.z), e = w.eng(m);
    if ((f.src === 'house' || f.src === 'shrine' || f.src === 'town') && e > 0.5) out.housesInEngland++;
    if (f.src === 'england' && e < 0.5) out.englishInJapan++;
  }
  return out;
}

// English sites: overlaps between them and intrusions into the barrier line.
export function audit(a = -12000, b = 60000) {
  const F = S.w.footprints(a / 2, b / 2).filter((f) => f.src === 'england');
  const corners = (q) => { const c = Math.cos(q.yaw), s = Math.sin(q.yaw); return [[-q.hw, -q.hd], [q.hw, -q.hd], [q.hw, q.hd], [-q.hw, q.hd]].map(([lx, lz]) => [q.x + lx * c + lz * s, q.z - lx * s + lz * c]); };
  const sep = (A, B, yaws) => yaws.some((t) => { const ax = Math.sin(t), az = Math.cos(t), pa = A.map(([x, z]) => x * ax + z * az), pb = B.map(([x, z]) => x * ax + z * az); return Math.max(...pa) < Math.min(...pb) + 0.05 || Math.max(...pb) < Math.min(...pa) + 0.05; });
  let overlaps = 0, intrusions = 0;
  const bad = [];
  for (let p = 0; p < F.length; p++) {
    const A = corners(F[p]);
    for (const [x, z] of A) if (S.w.roadClear(x, z) < 0.3) { intrusions++; bad.push({ kind: F[p].kind, m: Math.round(S.w.metresAt(x, z)), why: 'road' }); break; }
    for (let q = p + 1; q < F.length; q++) {
      if (Math.hypot(F[p].x - F[q].x, F[p].z - F[q].z) > 80) continue;
      if (!sep(A, corners(F[q]), [F[p].yaw, F[p].yaw + Math.PI / 2, F[q].yaw, F[q].yaw + Math.PI / 2])) { overlaps++; bad.push({ kind: `${F[p].kind}/${F[q].kind}`, m: Math.round(S.w.metresAt(F[p].x, F[p].z)), why: 'overlap' }); }
    }
  }
  const kinds = {};
  for (const f of F) kinds[f.kind] = (kinds[f.kind] ?? 0) + 1;
  return { sites: F.length, kinds, overlaps, intrusions, bad: bad.slice(0, 12) };
}

// All of the above over several seeds.
export async function sweep(seeds = [1, 2, 3, 4, 5], a = -6000, b = 30000) {
  const out = [];
  for (const sd of seeds) { await setup(sd); const l = laws(a, b), k = leaks(a, b), u = audit(a, b); out.push({ seed: sd, ...l, ...k, sites: u.sites, overlaps: u.overlaps, intrusions: u.intrusions }); }
  return out;
}

// Render the world from `m` metres along the road (driver's eye by default) and overlay it.
export async function show(m, { lane = 2.2, h = 1.6, look = 30, dy = 0, yaw = 0, side = 0, overhead = 0 } = {}) {
  const { THREE, w, scene, cam } = S;
  const p = w.at(m, lane), q = w.at(m + look, lane), y = w.elevation(p.z);
  if (overhead) { cam.position.set(p.x - 30, y + overhead, p.z - 30); cam.lookAt(p.x, y, p.z); }
  else {
    cam.position.set(p.x + side * Math.cos(p.heading), y + h, p.z - side * Math.sin(p.heading));
    const dir = Math.atan2(q.x - p.x, q.z - p.z) + yaw;
    cam.lookAt(p.x + Math.sin(dir) * look, w.elevation(q.z) + h + dy, p.z + Math.cos(dir) * look);
  }
  w.setReach(2100);
  for (let k = 0; k < 600; k++) { w.update(0.016, cam); if (!w.building() && !w.streaming()) break; await new Promise((r) => setTimeout(r, 0)); }
  const R = __dev.renderer, sz = R.getSize(new THREE.Vector2());
  cam.aspect = sz.x / sz.y; cam.updateProjectionMatrix();
  R.render(scene, cam);
  let img = document.getElementById('__shotimg');
  if (!img) { img = document.createElement('img'); img.id = '__shotimg'; img.style.cssText = 'position:fixed;inset:0;width:100vw;height:100vh;z-index:99999;object-fit:cover'; document.body.appendChild(img); }
  img.src = R.domElement.toDataURL('image/jpeg', 0.85);
  return { m, region: w.regionAt(m), englandView: w.englandView(m) };
}
export function hide() { document.getElementById('__shotimg')?.remove(); }
export const state = () => S;
