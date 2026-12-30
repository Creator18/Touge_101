// A page of views of any .glb car, for bringing a new one in: the source model as it is, or with each material (or a list of them)
// picked out in its own colour, so one can see which part is which. In the browser pane, on a running game:
//   const L = await import('/tools/car-sheet.js');
//   await L.sheet('/assets/source/x.glb')                          its own colours          L.close()
//   await L.sheet(url, { parts: true })                            a colour a material, with a key
//   await L.sheet(url, { only: /Light/ })                          the ones matched in red, the rest pale and see-through
//   await L.sheet('/assets/models/x/x_lp.glb', { blocks: '#c0151d' })   a converted car, in its blocks' colours and flat facets, in this paint
//   await L.sheet(url, { views: [[30, 12, 1]], at: [0.5, 0.6, 2] })   views: [yaw, pitch, zoom]; at: look here (share of the box, −1…1)
import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
const VIEWS = [[30, 14, 1], [90, 6, 1], [0, 8, 1.3], [180, 8, 1.3], [215, 20, 1], [0, 89, 1]];
let page = null, R = null; const got = new Map();
export function close() { page?.remove(); page = null; }
export async function sheet(url, { views = VIEWS, parts = false, only = null, skip = null, blocks = null, rims = '#8d9096', at = [0, 0, 0], cols = 3 } = {}) {
  if (!got.has(url)) got.set(url, new GLTFLoader().loadAsync(url)); const src = (await got.get(url)).scene;
  const rows = Math.ceil(views.length / cols), W = Math.floor(innerWidth / cols), H = Math.floor(innerHeight / rows);
  R ??= new THREE.WebGLRenderer({ antialias: true, preserveDrawingBuffer: true }); R.setPixelRatio(1); R.setSize(W, H);
  const s = new THREE.Scene(); s.background = new THREE.Color('#e9ecf2'); s.add(src, new THREE.HemisphereLight(0xffffff, 0x8890a0, 2.6)); const sun = new THREE.DirectionalLight(0xffffff, 2.4); sun.position.set(3, 5, 4); s.add(sun);
  src.updateMatrixWorld(true); const box = new THREE.Box3(), names = [];
  src.traverse((o) => { if (!o.isMesh) return; const m = (o.userData.own ??= o.material), n = m.name; o.visible = !/UnderLighting/.test(n) && !(skip?.test(n)); if (o.visible) box.expandByObject(o); if (o.visible && !names.includes(n)) names.push(n); });
  const paint = new Map(names.map((n, i) => [n, new THREE.MeshLambertMaterial({ color: new THREE.Color().setHSL((i * 0.381) % 1, 0.75, i % 2 ? 0.35 : 0.6), side: THREE.DoubleSide })]));
  const hot = new THREE.MeshLambertMaterial({ color: '#e0102a', side: THREE.DoubleSide }), pale = new THREE.MeshLambertMaterial({ color: '#8fa0b8', transparent: true, opacity: 0.12, depthWrite: false, side: THREE.DoubleSide });
  const flat = (c) => new THREE.MeshLambertMaterial({ color: c, flatShading: true }), B = blocks && { paint: flat(blocks), trim: flat('#25262b'), glass: flat('#3d5563'), metal: flat('#b4b8be'), head: flat('#fff6c8'), tail: flat('#ff2020'), amber: flat('#ff9a20'), caliper: flat('#c81e1e'), rim: flat(rims), tyre: flat('#1b1b1f') };
  src.traverse((o) => { if (o.isMesh) o.material = B ? B[o.userData.own.name] ?? hot : parts ? paint.get(o.userData.own.name) ?? pale : only ? (only.test(o.userData.own.name) ? hot : pale) : o.userData.own; });
  const c = box.getCenter(new THREE.Vector3()), half = box.getSize(new THREE.Vector3()).multiplyScalar(0.5), r = half.length(); c.add(half.multiply(new THREE.Vector3(...at)));
  close(); page = document.createElement('canvas'); page.width = W * cols; page.height = H * rows; page.style.cssText = 'position:fixed;left:0;top:0;z-index:99999'; const g = page.getContext('2d');
  views.forEach(([yaw, pitch, zoom = 1], i) => { const a = (yaw * Math.PI) / 180, b = (pitch * Math.PI) / 180, cam = new THREE.PerspectiveCamera(20, W / H, r * 0.05, r * 30), d = (r * 4) / zoom; cam.position.set(c.x + d * Math.sin(a) * Math.cos(b), c.y + d * Math.sin(b), c.z + d * Math.cos(a) * Math.cos(b)); cam.lookAt(c); R.render(s, cam); g.drawImage(R.domElement, (i % cols) * W, Math.floor(i / cols) * H); });
  if (parts) { g.font = '11px sans-serif'; names.forEach((n, i) => { const y = 4 + i * 15; g.fillStyle = '#fff'; g.fillRect(2, y, 260, 15); g.fillStyle = '#' + paint.get(n).color.getHexString(); g.fillRect(4, y + 2, 12, 11); g.fillStyle = '#000'; g.fillText(n.replace(/^.*201\d_?|^.*1993_?/, '').slice(0, 40) || n, 20, y + 11); }); }
  document.body.append(page); src.traverse((o) => { if (o.isMesh) { o.material = o.userData.own; o.visible = true; } });
  return { size: box.getSize(new THREE.Vector3()).toArray().map((v) => +v.toFixed(4)), names };
}
