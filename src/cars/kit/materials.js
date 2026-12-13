import * as THREE from 'three';

// Three-band light ramp shared by every cel material.
export const GRADIENT = (() => {
  const t = new THREE.DataTexture(new Uint8Array([90, 170, 255]), 3, 1, THREE.RedFormat);
  t.minFilter = t.magFilter = THREE.NearestFilter;
  t.generateMipmaps = false;
  t.needsUpdate = true;
  return t;
})();

// The colour of a car's underside and of the shadow under it (blob.js): one flat colour,
// whatever the light ("don't make the undershadow change color").
export const UNDER_COLOUR = [0.03, 0.025, 0.035];
// UNDER_COLOUR is the colour as it shows on screen (sRGB). Shaders write it in linear,
// converted for wherever they're drawing (linearToOutputTexel): straight to the screen
// or into the speed lens's buffer (lens.js), which converts at the end. Written raw, it
// came out near-black on screen but lifted to a grey in the lens's buffer (at speed).
export const UNDER_LINEAR = UNDER_COLOUR.map((c) => (c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4));
const UNDER_Y = 0.3; // m: the body below this is underside (diffuser, exhaust, floor, the bumpers' lower lips)

// Cel shadows: on toon materials a directional shadow doesn't dim the light smoothly;
// it moves the surface onto the ramp's darkest band (like a face turned from the sun),
// with a crisp edge. Other materials keep three.js's usual shadows.
(() => {
  const C = THREE.ShaderChunk;
  if (C.lights_toon_pars_fragment.includes('toonShadow')) return;
  const line = C.lights_fragment_begin.split('\n').find((l) => l.includes('getShadow( directionalShadowMap'));
  if (!line) return;
  C.lights_fragment_begin = C.lights_fragment_begin.replace(line,
    `#ifdef TOON\n${line.replace('directLight.color *=', 'toonShadow =')}\n#else\n${line}\n#endif`);
  C.lights_toon_pars_fragment = C.lights_toon_pars_fragment
    .replace('struct ToonMaterial', 'float toonShadow = 1.0;\nfloat mangaLit = 1.0;\nstruct ToonMaterial')
    .replace('vec3 irradiance = getGradientIrradiance( geometryNormal, directLight.direction ) * directLight.color;',
      `float lit = dot( geometryNormal, directLight.direction ) * 0.5 + 0.5;
	lit = mix( min( lit, 0.2 ), lit, smoothstep( 0.42, 0.58, toonShadow ) );
	toonShadow = 1.0;
	mangaLit = min( mangaLit, lit );
	#ifdef USE_GRADIENTMAP
		float band = texture2D( gradientMap, vec2( lit, 0.0 ) ).r;
		#ifdef WORLD_TONE
			band = mix( band, 1.0, 0.4 ); // the shade stays near the paint's own colour; the tone below draws it
		#endif
		vec3 irradiance = vec3( band ) * directLight.color;
	#else
		vec3 irradiance = mix( vec3( 0.7 ), vec3( 1.0 ), step( 0.5, lit ) ) * directLight.color;
	#endif`);
  // Manga screentone, printed in screen pixels like real tone: the middle band of the ramp
  // gets a fine 45° dot screen, the darkest band (and cast shadows) bigger dots crossed with
  // diagonal hatching. Fully lit faces stay clean paper-white colour.
  C.opaque_fragment = `#ifdef TOON
	{
		vec2 px = gl_FragCoord.xy;
		vec2 q = vec2( px.x + px.y, px.x - px.y ) * ( 0.7071 / 5.0 );
		float d = length( fract( q ) - 0.5 );
		float mid = 1.0 - step( 0.6667, mangaLit );
		float deep = 1.0 - step( 0.3333, mangaLit );
		float dotMask = 1.0 - step( 0.24 + 0.14 * deep, d );
		float hatch = deep * ( 1.0 - step( 0.2, fract( ( px.x - px.y ) / 4.5 ) ) );
		#ifdef WORLD_TONE
			outgoingLight *= 1.0 - 0.5 * mid * dotMask - 0.4 * hatch;
		#else
			outgoingLight *= 1.0 - 0.3 * mid * dotMask - 0.25 * hatch;
		#endif
	}
#endif
` + C.opaque_fragment;
  // A car's underside is always the same flat dark colour, whatever lights it (sun, shade,
  // the ground's bounce light, a tunnel's lamps) and through the haze: the lowest few
  // centimetres of the body (car space: the ground is y = 0) and every face turned to the
  // road. The same colour as the shadow under the car (blob.js). Car body materials get
  // CAR_UNDERSIDE defined (index.html), toon or not; it's set last, after the fog.
  C.common = C.common + `
#ifdef CAR_UNDERSIDE
	varying float vCarY;
#endif
`;
  C.begin_vertex = C.begin_vertex + `
#ifdef CAR_UNDERSIDE
	vCarY = position.y;
#endif
`;
  C.opaque_fragment = `#ifdef CAR_UNDERSIDE
	vec3 carWn = inverseTransformDirection( normal, viewMatrix );
	float carUnder = max( step( carWn.y, -0.3 ), step( vCarY, ${UNDER_Y.toFixed(2)} ) );
#endif
` + C.opaque_fragment;
  // Distance drawn the way a painter lays in haze: a few flat steps (near, middle, far,
  // gone), not a smooth gradient. Each step's edge is soft by about a pixel.
  C.fog_fragment = C.fog_fragment.replace('float fogFactor = smoothstep( fogNear, fogFar, vFogDepth );',
    `float fogFactor = smoothstep( fogNear, fogFar, vFogDepth );
		float fogX = fogFactor * 4.0, fogW = fwidth( fogX ) + 0.04;
		fogFactor = ( floor( fogX ) + smoothstep( 0.5 - fogW, 0.5 + fogW, fract( fogX ) ) ) * 0.25;`) + `
#ifdef CAR_UNDERSIDE
	if ( carUnder > 0.5 ) gl_FragColor.rgb = linearToOutputTexel( vec4( ${UNDER_LINEAR.map((v) => v.toFixed(6)).join(', ')}, 1.0 ) ).rgb;
	#ifdef OPAQUE
		gl_FragColor.a = 4.0; // marks a car's pixels for the ink pass (lens.js), which leaves them alone; the screen clamps it to 1
	#endif
#endif
`;
})();

// Each slot has a realistic and a cel version; kit meshes name their slot in userData.slot.
function pair(color, { metalness = 0.2, roughness = 0.5, side = THREE.FrontSide, emissive } = {}) {
  const standard = new THREE.MeshStandardMaterial({ color, metalness, roughness, side, flatShading: true });
  const toon = new THREE.MeshToonMaterial({ color, gradientMap: GRADIENT, side });
  if (emissive) {
    standard.emissive.set(emissive);
    toon.emissive.set(emissive);
  }
  return { standard, toon };
}

export function createKitMaterials() {
  return {
    paint: pair(0x6e0f1f, { metalness: 0.3, roughness: 0.45 }),
    carbon: pair(0x1b1d20, { metalness: 0.4, roughness: 0.35 }),
    rim: pair(0x8a8d91, { metalness: 0.7, roughness: 0.3 }),
    rimInner: pair(0x111214, { roughness: 0.9, side: THREE.DoubleSide }),
    chrome: pair(0xd0d4d8, { metalness: 0.9, roughness: 0.2 }),
    disc: pair(0x5c5f63, { metalness: 0.6, roughness: 0.45 }),
    light: pair(0x550000, { emissive: 0xff1a1a }),
  };
}

// Points every kit mesh under `root` at the right material for the current look.
// The 'aero' slot resolves to paint or carbon depending on the chosen finish.
export function assignKitMaterials(root, mats, { cel, aeroFinish }) {
  const mode = cel ? 'toon' : 'standard';
  root.traverse((o) => {
    if (!o.isMesh || !o.userData.slot) return;
    let slot = o.userData.slot;
    if (slot === 'aero') slot = aeroFinish === 'paint' ? 'paint' : 'carbon';
    o.material = mats[slot][mode];
  });
}

export function setKitColours(mats, { paint, rims }) {
  for (const m of Object.values(mats.paint)) m.color.set(paint);
  for (const m of Object.values(mats.rim)) m.color.set(rims);
}
