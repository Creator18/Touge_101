import * as THREE from 'three';
// Somebody is at home (design/world/177-lived-in.md): every window has its own hours. One comes on at five, the next at half past seven; upstairs goes on as
// downstairs goes off; after midnight a few are left; early in the morning the kitchens. Nothing is rebuilt and nothing fades: each room is switched.
//
// The day is squeezed (climate.js): morning 6-10, day 10-16, evening 16-20, the first half of the night 20-23 and the rest of it 23-6.
// ROOM: for a vertex shader with the uniforms uHour (0-24), uLamps (0 day, 1 night) and uSeason. id: a room's own number (0-1); home: 1 where somebody
// spends the evening, 0 where a light is rare; trade: 1 for an inn or a shop, lit all evening.
export const ROOM = /* glsl */ `
  float rh(float a, float b) { return fract(sin(a * 127.1 + b * 311.7) * 43758.5453); }
  float roomOn(float id, float home, float trade) {
    float a = rh(id, 1.0), b = rh(id, 2.0), c = rh(id, 3.0), e = uHour < 12.0 ? uHour + 24.0 : uHour, dusk = 0.7 * uSeason.y - 0.6 * uSeason.w;
    if (trade > 0.5) return max(step(16.1 + 0.7 * a + dusk, e) * step(e, 22.8 + 1.2 * b), step(8.5, uHour) * step(uHour, 17.0) * step(0.2, uLamps));
    float on = home * step(mix(16.0, 19.9, pow(a, 1.25)) + dusk, e) * step(e, c < 0.12 ? 31.0 : mix(21.0, 25.2, pow(b, 1.4)));
    on = max(on, home * step(0.7, c) * step(5.5 + 0.9 * a, uHour) * step(uHour, 7.1 + 1.4 * b));            // (the kitchens, before work)
    on = max(on, (1.0 - home) * step(c, 0.11) * step(21.6 + 1.2 * a, e) * step(e, 23.0 + 1.5 * b));         // (upstairs, going to bed)
    on = max(on, (1.0 - home) * step(0.94, c) * step(18.0 + 1.5 * a, e) * step(e, 19.6 + 1.8 * b));         // (in and out again)
    return max(on, home * step(a, 0.4) * step(8.0, uHour) * step(uHour, 17.0) * step(0.22, uLamps));         // (a dark day: fog, a storm)
  }
  // What colour its lamp is (own: what the house was built with), how strong, and now and then a television.
  vec3 roomLamp(float id, vec3 own, float t) {
    float c = rh(id, 5.0), e = uHour < 12.0 ? uHour + 24.0 : uHour; vec3 w = c < 0.68 ? own : c < 0.84 ? vec3(1.0, 0.74, 0.46) : c < 0.93 ? vec3(0.72, 0.86, 1.0) : vec3(0.86, 0.36, 0.2);
    w *= 0.55 + 0.45 * rh(id, 6.0);
    if (rh(id, 8.0) < 0.085 && e > 18.8 && e < 24.6) { float k = floor(t * 0.7 + id * 50.0), s = floor(t * 0.1 + id * 9.0); if (rh(s, 2.0) < 0.35) k = s; w = vec3(0.42, 0.62, 0.86) * (0.4 + 0.6 * rh(mod(k, 97.0), id + 1.0)); }
    return w;
  }
  // How much of a lit window's light shows: nearly all of it, before the street lamps are on too: weaker, and it is lost in the sunset.
  float roomGlow() { return max(uLamps, 0.88); }
`;
// A number for a place (0-1), for things that have none of their own.
export const roomId = (x, y, z) => { const s = Math.sin(Math.round(x * 4) * 12.9898 + Math.round(y * 4) * 78.233 + Math.round(z * 4) * 37.719) * 43758.5453; return s - Math.floor(s); };
// For a Solid's geometry whose windows are marked (marks: where each one's six points begin): aRoom = [number + 1, across 0-1, up 0-1]; 0: not a window; + 4: somebody is
// home there whatever the house was built with. Seven houses in eight (by their anchor) have a room or two in use of an evening.
export function setRooms(g, marks = []) {
  const P = g.attributes.position, A = new Float32Array(P.count * 3);
  const H = g.attributes.anchor, K = g.attributes.color, homes = new Map();
  for (const s of marks) {
    if (s + 6 > P.count) continue;
    let x = 0, y = 0, z = 0; for (let k = s; k < s + 6; k++) { x += P.getX(k) / 6; y += P.getY(k) / 6; z += P.getZ(k) / 6; }
    const id = roomId(x, y, z), dx = P.getX(s) - x, dz = P.getZ(s) - z;
    for (let k = s; k < s + 6; k++) { A[k * 3] = 1 + id; A[k * 3 + 1] = (P.getX(k) - x) * dx + (P.getZ(k) - z) * dz > 0 ? 0 : 1; A[k * 3 + 2] = P.getY(k) > y ? 1 : 0; }
  }
  if (H && K) {
    for (const s of marks) if (s + 6 <= P.count) { const k = `${H.getX(s).toFixed(1)},${H.getY(s).toFixed(1)}`, h = homes.get(k) ?? homes.set(k, { lit: 0, all: [], q: roomId(H.getX(s), 0, H.getY(s)) }).get(k); h.all.push(s); if (K.getX(s) > 0.5) h.lit++; }
    for (const h of homes.values()) if (h.q > 0.125) for (let n = h.lit, e = h.q > 0.55 && h.all.length > 3 ? 2 : 1; n < e; n++) { const s = h.all[Math.floor(((h.q * 97 + n * 0.41) % 1) * h.all.length)]; if (A[s * 3] < 3) for (let k = s; k < s + 6; k++) A[k * 3] += 4; }
  }
  g.setAttribute('aRoom', new THREE.BufferAttribute(A, 3)); return g;
}
// The vertex shader's part for those: vRoom.x 0 dark, 1 lit, -1 no window; .y its curtain, from the side (below 0: a blind, from the top). own: what colour its lamp is, home: 1 where somebody spends the evening.
export const ROOMS = { decl: `uniform float uLamps, uHour, uRoomT; uniform vec4 uSeason; attribute vec3 aRoom; varying vec2 vPane; flat varying vec2 vRoom; flat varying vec3 vLamp;\n${ROOM}`,
  frag: 'varying vec2 vPane; flat varying vec2 vRoom; flat varying vec3 vLamp;\n',
  body: (home, own, cloth = 0.5) => `
  vRoom = vec2(-1.0, 0.0); vPane = aRoom.yz; vLamp = vec3(0.0);
  if (aRoom.x > 0.5) { float here = step(3.0, aRoom.x), id = aRoom.x - 1.0 - 4.0 * here, c = rh(id, 11.0), w = 0.16 + 0.44 * rh(id, 12.0); vRoom = vec2(roomOn(id, max(here, ${home}), 0.0), c > ${cloth.toFixed(2)} ? 0.0 : c < ${(cloth * 0.55).toFixed(2)} ? w : -w); vLamp = roomLamp(id, ${own}, uRoomT) * roomGlow(); }\n`,
  cloth: 'float cloth = vRoom.y > 0.0 ? step(vPane.x, vRoom.y) : vRoom.y < 0.0 ? step(1.0 + vRoom.y, vPane.y) : 0.0;\n',
  uniforms: (s, CL) => Object.assign(s.uniforms, { uLamps: CL.uRetro, uHour: CL.uHour, uSeason: CL.uSeason, uRoomT: CL.uTime }) };
