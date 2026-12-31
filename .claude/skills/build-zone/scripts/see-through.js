// Polygons that can be seen through (build-zone): a face is drawn from one side only, so where its back is what a camera would meet first, the thing is
// hollow there. Every solid is drawn once in black where its front shows and in its own number where its back does; a numbered pixel is a fault.
//   const O = await (await import('/.claude/skills/build-zone/scripts/other-road.js')).default(7);
//   const S = await (await import('/.claude/skills/build-zone/scripts/see-through.js')).default(O);
//   await S.scan(9000, 9400)      → [{ m, view, px, mesh, at: [metres, across, up], n: [normal], hex, eye }]  one a place, the largest first
//   await S.show(9100, 'left')    the view with each fault in magenta, a canvas;  S.look(fault):           the same view as the game draws it, on the canvas
// Left out on purpose: what is drawn from both sides, glass and light (transparent), and leaves with a cut-out.
import * as THREE from 'three';
export const VIEWS = { // [metres along from the place, m across, m up] → looked at [along, across, up], lens
  seat: [[-14, 1.8, 1.3], [16, 1.0, 1.6], 62], back: [[14, -1.8, 1.3], [-16, -1.0, 1.6], 62], left: [[0, -3, 1.6], [6, 14, 3], 70], right: [[0, 3, 1.6], [6, -14, 3], 70],
  leftBack: [[0, -3, 1.6], [-8, 14, 3], 70], rightBack: [[0, 3, 1.6], [-8, -14, 3], 70], high: [[-18, 3.5, 7], [14, -4, 0], 60], highBack: [[18, -3.5, 7], [-14, 4, 0], 60], low: [[-9, 3.6, 0.45], [12, 0, 1.4], 55], over: [[-10, 0, 17], [12, 9, 0], 65], overR: [[-10, 0, 17], [12, -9, 0], 65],
};
// Before the road is made: S.trace() keeps, for every face built, the line of code that drew it (each fault then has `src`). Slower to build.
const made = new Map(), cellOf = (x, z) => (Math.round(x) + 4e6) * 8388608 + Math.round(z) + 4e6; let on = false;
export async function trace() {
  if (on) return; on = true; const [{ Solid }, { Tris, Props }] = await Promise.all([import('/src/world/solid.js'), import('/src/world/track.js')]);
  const known = new Map(), where = () => { const st = new Error().stack; let w = known.get(st); if (w === undefined) { const L = st.split('\n').slice(3).filter((l) => !/solid\.js|track\.js|see-through/.test(l)).slice(0, 3); w = L.map((l) => { const m = l.match(/([\w-]+)\.js[^:]*:(\d+):(\d+)/); return m ? `${m[1]}:${m[2]}:${m[3]}` : ''; }).join(' < '); known.set(st, w); } return w; };
  const keep = (P, n, src) => { for (let t = n; t < P.length; t += 9) { const k = cellOf((P[t] + P[t + 3] + P[t + 6]) * 20, (P[t + 2] + P[t + 5] + P[t + 8]) * 20); let e = made.get(k); if (!e) made.set(k, e = []); if (e.length < 24) e.push((P[t + 1] + P[t + 4] + P[t + 7]) / 3, src); } if (made.size > 3e6) for (const k of made.keys()) { made.delete(k); if (made.size < 2e6) break; } };
  Error.stackTraceLimit = 14;
  for (const C of [Solid, Tris]) { const was = C.prototype.tri; C.prototype.tri = function (...a) { const n = this.p.length; was.apply(this, a); keep(this.p, n, where()); }; }
  const add = Props.prototype.add; Props.prototype.add = function (...a) { add.apply(this, a); keep(this.list.at(-1).attributes.position.array, 0, where()); };
}
const drawnBy = (o, f) => { const p = o.geometry.attributes.position, q = [f.a, f.b, f.c], s = (g) => q.reduce((a, i) => a + g(i), 0), x = Math.round(s((i) => p.getX(i)) * 20), z = Math.round(s((i) => p.getZ(i)) * 20), y = s((i) => p.getY(i)) / 3; let best = '', d = 1e9; for (let a = -1; a < 2; a++) for (let b = -1; b < 2; b++) { const e = made.get(cellOf(x + a, z + b)); if (e) for (let n = 0; n < e.length; n += 2) if (Math.abs(e[n] - y) < d) { d = Math.abs(e[n] - y); best = e[n + 1]; } } return best; };
export default async function seeThrough(O, { W = 480, H = 270, far = 260, most = 10 } = {}) {
  const c = O.course, R = __dev.renderer, draw = R.render.__orig ?? R.render, rt = new THREE.WebGLRenderTarget(W, H), px = new Uint8Array(W * H * 4), ray = new THREE.Raycaster(); ray.layers.enableAll();
  const mats = new Map(), paint = (id) => { let m = mats.get(id); if (!m) mats.set(id, m = new THREE.ShaderMaterial({ side: THREE.DoubleSide, uniforms: { id: { value: new THREE.Vector3((id & 255) / 255, ((id >> 8) & 255) / 255, id ? 1 : 0) } },
    vertexShader: 'void main() { vec4 p = vec4(position, 1.0);\n#ifdef USE_INSTANCING\n p = instanceMatrix * p;\n#endif\n gl_Position = projectionMatrix * modelViewMatrix * p; }', fragmentShader: 'uniform vec3 id; void main() { gl_FragColor = gl_FrontFacing ? vec4(0.0, 0.0, 0.0, 1.0) : vec4(id, 1.0); }' })); return m; };
  const place = (m, [a, d, u]) => { const p = c.at(m + a, d); return new THREE.Vector3(p.x, c.ground(p.x, p.z).y + u, p.z); };
  const camera = (m, view) => { const [e, t, fov] = VIEWS[view], cam = new THREE.PerspectiveCamera(fov, 16 / 9, 0.3, far); cam.position.copy(place(m, e)); cam.lookAt(place(m, t)); cam.updateMatrixWorld(); return cam; };
  const seen = new Map(), masks = {};
  async function at(m, views = Object.keys(VIEWS)) {
    c.group.updateMatrixWorld(true); const list = [], kept = []; let id = 0;
    c.group.traverse((o) => {
      if (!o.isMesh || !o.visible) return; const M = [].concat(o.material)[0], g = o.geometry; if (!M) return;
      const odd = g.isInstancedBufferGeometry || (M.isShaderMaterial && !M.isMeshBasicMaterial); // (placed by its own shader: ink lines, the sea)
      const skip = odd || M.transparent || M.depthWrite === false || M.visible === false || M.alphaTest > 0; kept.push([o, o.material, o.visible]);
      if (skip) { o.visible = false; if (o.children.length) { o.visible = true; o.material = paint(0); o.layers.mask = o.layers.mask; } return; }
      if (M.side === THREE.DoubleSide && M.shadowSide !== THREE.BackSide) { // (world.js draws all that is solid from both sides, marked so: here it counts as one-sided, to find where a back shows)
        o.material = paint(0); return; } o.material = paint(++id); list[id] = o;
    });
    const out = [], bg = __dev.scene.background, clear = R.getClearColor(new THREE.Color()), alpha = R.getClearAlpha(), others = __dev.scene.children.filter((q) => q !== c.group && q.visible); others.forEach((q) => { q.visible = false; }); __dev.scene.background = null; const tm = R.toneMapping, auto = R.shadowMap.autoUpdate; R.shadowMap.autoUpdate = false;
    try {
      for (const v of views) {
        if (VIEWS[v][0][2] > 3 && [-24, -12, 0, 12, 24].some((e) => c.inTunnel?.(m + VIEWS[v][0][0] + e))) continue; // (the eye would be in the hill)
        const cam = camera(m, v); R.setRenderTarget(rt); R.setClearColor(0, 1); R.clear(); draw.call(R, __dev.scene, cam); R.readRenderTargetPixels(rt, 0, 0, W, H, px);
        // patches: pixels of one mesh that touch; one with no 2 x 2 block in it is the hair of light along an edge, and left out
        const ids = new Int32Array(W * H); for (let k = 0; k < W * H; k++) if (px[k * 4 + 2] > 200) ids[k] = px[k * 4] + px[k * 4 + 1] * 256;
        masks[v] = ids.slice();
        const patches = []; for (let k0 = 0; k0 < W * H; k0++) {
          const q = ids[k0], o = list[q]; if (!q) continue; const L = [k0], got = new Set(L); ids[k0] = 0;
          for (let s = 0; s < L.length; s++) { const k = L[s]; for (const j of [k % W ? k - 1 : -1, k % W < W - 1 ? k + 1 : -1, k - W, k + W]) if (j >= 0 && j < W * H && ids[j] === q) { ids[j] = 0; L.push(j); got.add(j); } }
          const thick = L.filter((k) => got.has(k + 1) && got.has(k + W) && got.has(k + W + 1)); if (o && thick.length) patches.push([L, thick, o]); }
        for (const [L, thick, o] of patches.sort((a, b) => b[0].length - a[0].length).slice(0, most)) { // (the largest of a view: a ray through a whole town takes its time)
          const cells = new Map(), N = Math.min(1 + (L.length >> 6), 4);
          for (let s = 0; s < N; s++) {
            const k = thick[Math.floor((s + 0.5) * thick.length / N)]; ray.setFromCamera(new THREE.Vector2(((k % W) + 1) / W * 2 - 1, (Math.floor(k / W) + 1) / H * 2 - 1), cam); ray.far = far;
            const h = ray.intersectObject(o, false)[0]; if (!h) continue; const f = h.face.normal.clone().transformDirection(o.matrixWorld); if (f.dot(ray.ray.direction) < 0) continue;
            const key = `${Math.round(h.point.x / 3)},${Math.round(h.point.y / 3)},${Math.round(h.point.z / 3)}`, e = cells.get(key); if (e) e.px += L.length / N; else cells.set(key, { px: L.length / N, h, f, o });
          }
          for (const [key, e] of cells) { const was = seen.get(key); if (was) { if (e.px > was.px) { was.px = Math.round(e.px); was.view = v; was.m = m; } continue; } const p = e.h.point, i = c.metresAt(p.x, p.z), s = c.at(i, 0), col = e.o.geometry.attributes.color, r = { m, view: v, px: Math.round(e.px), mesh: e.o.name || e.o.parent?.name || '?', at: [+i.toFixed(1), +((p.x - s.x) * Math.cos(s.heading) - (p.z - s.z) * Math.sin(s.heading)).toFixed(1), +(p.y - c.ground(s.x, s.z).y).toFixed(1)], n: [e.f.x, e.f.y, e.f.z].map((x) => +x.toFixed(2)), hex: col ? new THREE.Color(col.getX(e.h.face.a), col.getY(e.h.face.a), col.getZ(e.h.face.a)).getHexString() : '', zone: c.regionAt?.(m)?.kind ?? '', src: made.size ? drawnBy(e.o, e.h.face) : '' }; seen.set(key, r); out.push(r); }
        }
      }
    } finally { R.setRenderTarget(null); R.setClearColor(clear, alpha); R.shadowMap.autoUpdate = auto; R.toneMapping = tm; __dev.scene.background = bg; others.forEach((q) => { q.visible = true; }); for (const [o, mt, vis] of kept) { o.material = mt; o.visible = vis; } }
    return out;
  }
  async function scan(a, b, { step = 25, views } = {}) { const out = []; let last = -1e9; for (let m = a; m < b; m += step) { if (m - last >= 200) { await O.go(m + 100); last = m; } out.push(...await at(m, views)); } return out.sort((p, q) => q.px - p.px); }
  async function look(f, cam = camera(f.m, f.view)) { await O.go(f.m); c.update(0.001, cam); O.L.hold(false); O.L.hold(true); cam.far = 9000; cam.updateProjectionMatrix(); draw.call(R, __dev.scene, cam); return R.domElement; }
  // The view as it is drawn, every faulty pixel over it in magenta: a canvas.
  async function show(m, view) { await O.go(m); await at(m, [view]); const e = await look({ m, view }), g = document.createElement('canvas'); g.width = W * 2; g.height = H * 2; const x = g.getContext('2d'); x.drawImage(e, 0, 0, W * 2, H * 2); x.fillStyle = '#f0f'; const q = masks[view]; for (let k = 0; k < W * H; k++) if (q?.[k]) x.fillRect((k % W) * 2, (H - 1 - Math.floor(k / W)) * 2, 2, 2); return g; }
  return { at, scan, look, show, camera, seen, masks };
}
