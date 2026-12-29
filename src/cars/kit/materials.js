import * as THREE from 'three';

// The picture's height in pixels, for the scenery's pen strokes (index.html sets it each frame).
export const TONE = new Float32Array([720]);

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
  // A lamp that is off costs nothing: its whole block is stepped over (the number of lights never changes, or every
  // program would be compiled again). For all lit materials.
  for (const k of ['point', 'spot']) {
    const K = k[0].toUpperCase() + k.slice(1), from = C.lights_fragment_begin.indexOf(`get${K}LightInfo( `), re = 'RE_Direct( directLight, geometryPosition, geometryNormal, geometryViewDir, geometryClearcoatNormal, material, reflectedLight );', to = C.lights_fragment_begin.indexOf(re, from);
    if (from < 0 || to < 0) continue;
    C.lights_fragment_begin = `${C.lights_fragment_begin.slice(0, from)}if ( ${k}Light.color.r + ${k}Light.color.g + ${k}Light.color.b > 0.0 ) {\n${C.lights_fragment_begin.slice(from, to + re.length)}\n}${C.lights_fragment_begin.slice(to + re.length)}`;
  }
  C.lights_toon_pars_fragment = C.lights_toon_pars_fragment
    .replace('struct ToonMaterial', 'float toonShadow = 1.0;\nfloat mangaLit = 0.0;\nstruct ToonMaterial')
    .replace('vec3 irradiance = getGradientIrradiance( geometryNormal, directLight.direction ) * directLight.color;',
      `if ( ! directLight.visible ) return; // (a lamp that is off, or out of reach: twelve of them by day)
	float lit = dot( geometryNormal, directLight.direction ) * 0.5 + 0.5;
	lit = mix( min( lit, 0.2 ), lit, smoothstep( 0.42, 0.58, toonShadow ) );
	toonShadow = 1.0;
	mangaLit = max( mangaLit, lit * min( 1.0, 6.0 * max( directLight.color.r, max( directLight.color.g, directLight.color.b ) ) ) ); // (the tone follows whichever light really lights it)
	#ifdef USE_GRADIENTMAP
		vec3 irradiance = vec3( texture2D( gradientMap, vec2( lit, 0.0 ) ).r ) * directLight.color;
	#else
		vec3 irradiance = mix( vec3( 0.7 ), vec3( 1.0 ), step( 0.5, lit ) ) * directLight.color;
	#endif`);
  // Scenery (INKED: world/track.js toon): pen strokes in the shade, down the slope of each facet and turned a little
  // from one to the next. They lie on the thing itself, so they never slide as the camera moves; every other stroke
  // fades out as they close up with distance, so they stay about as far apart on the screen and as wide. Half shade is
  // struck in patches, deep shade and cast shadows all over, a second way across in places. Lit faces stay clean.
  // INKED 1: buildings and things, faint. 2: no marks (water). 3: rock and earth, a few ticks on its lit faces too. 4: leaves.
  THREE.ShaderLib.toon.uniforms.uInkH = { value: TONE };
  C.project_vertex = C.project_vertex + `
#if defined( INKED )
	vInkW = ( modelMatrix * vec4( transformed, 1.0 ) ).xyz;
#endif
`;
  C.common = C.common + `
#if defined( INKED )
	varying vec3 vInkW;
#endif
`;
  C.lights_toon_pars_fragment = C.lights_toon_pars_fragment + `
#if defined( INKED ) && INKED != 2
	uniform float uInkH[ 1 ];
	float inkHash( float a, float b ) { return fract( sin( mod( a, 719.0 ) * 12.9898 + mod( b, 523.0 ) * 78.233 ) * 43758.5453 ); }
	float inkPatch( vec2 p ) { vec2 i = floor( p ), f = p - i; f = f * f * ( 3.0 - 2.0 * f ); return mix( mix( inkHash( i.x, i.y ), inkHash( i.x + 1.0, i.y ), f.x ), mix( inkHash( i.x, i.y + 1.0 ), inkHash( i.x + 1.0, i.y + 1.0 ), f.x ), f.y ); }
	// Strokes along v, set across u (both m); mpp: m to a pixel across them.
	float inkStrokes( float u, float v, float mpp, float S ) {
		const float base = 0.02; float k = ceil( log2( max( 6.5 * S * mpp / base, 1.0 ) ) ), sp = base * exp2( k ), px = sp / mpp, i = floor( u / sp + 0.5 );
		float id = i * exp2( k ), h1 = inkHash( id, 3.0 ), len = 1.1 + 1.5 * inkHash( id, 11.0 ), at = v / len + h1 * 7.0, q = fract( at ), n = floor( at );
		float keep = mix( 1.0, smoothstep( 6.5 * S, 10.5 * S, px ), step( 0.5, mod( i, 2.0 ) ) );
		float wide = 0.62 * S * ( 0.7 + 0.6 * inkHash( id, n ) ) * smoothstep( 0.0, 0.1, q ) * smoothstep( 1.0, 0.72, q ) * keep;
		return clamp( wide + 0.5 - abs( u / sp - i + ( inkHash( n, id ) - 0.5 ) * 0.22 ) * px, 0.0, 1.0 ) * min( 1.0, wide * 3.0 );
	}
#endif
`;
  // Cars: manga screentone, printed in screen pixels like real tone: the middle band of the ramp
  // gets a fine 45° dot screen, the darkest band (and cast shadows) bigger dots crossed with
  // diagonal hatching. Fully lit faces stay clean paper-white colour.
  C.opaque_fragment = `#if defined( TOON ) && defined( INKED ) && INKED != 2
	{
		vec3 inkN = inverseTransformDirection( normal, viewMatrix ); float inkD = distance( vInkW, cameraPosition ), S = max( uInkH[ 0 ] / 720.0, 0.6 );
		vec3 run = inkN.y > 0.93 ? vec3( 0.0, 0.0, 1.0 ) : normalize( vec3( 0.0, -1.0, 0.0 ) + inkN * inkN.y ), across = normalize( cross( inkN, run ) );
		float turn = ( inkN.y > 0.93 ? 0.12 : 0.34 ) * sin( dot( inkN, vec3( 31.0, 17.0, 23.0 ) ) ), c = cos( turn ), s = sin( turn );
		float u0 = dot( vInkW, across ), v0 = dot( vInkW, run ), u = u0 * c + v0 * s, v = v0 * c - u0 * s, mpp = max( length( vec2( dFdx( u ), dFdy( u ) ) ), 1e-4 );
		float half0 = 1.0 - step( 0.6667, mangaLit ), deep = 1.0 - step( 0.3333, mangaLit ), near = 1.0 - smoothstep( 45.0, 150.0, inkD );
		#if INKED == 3
		if ( half0 < 0.5 && inkN.y < 0.75 && near > 0.01 && mpp < 0.6 ) outgoingLight *= 1.0 - 0.36 * near * smoothstep( 0.68, 0.76, inkPatch( vec2( u0, v0 ) * 0.6 + 40.0 ) ) * inkStrokes( u, v, mpp, S );
		#endif
		if ( half0 * near > 0.01 && mpp < 0.6 ) {
			float spot = smoothstep( 0.46, 0.6, inkPatch( vec2( u0, v0 ) * 0.45 ) ), a = inkStrokes( u, v, mpp, S ) * mix( 0.8 * spot, 1.0, deep );
			if ( deep > 0.5 && spot > 0.0 ) { float u2 = u0 * cos( turn + 0.7 ) + v0 * sin( turn + 0.7 ), v2 = v0 * cos( turn + 0.7 ) - u0 * sin( turn + 0.7 ); a = max( a, inkStrokes( u2 + 0.37, v2, mpp, S ) * spot ); }
			outgoingLight *= 1.0 - ( INKED == 1 ? 0.24 : 0.42 ) * a * near; // (plaster, boards and concrete stay nearly blank; rock and leaves take the full stroke)
		}
	}
#endif
#if defined( TOON ) && ! defined( INKED )
	{
		vec2 px = gl_FragCoord.xy;
		vec2 q = vec2( px.x + px.y, px.x - px.y ) * ( 0.7071 / 5.0 );
		float d = length( fract( q ) - 0.5 );
		float mid = 1.0 - step( 0.6667, mangaLit );
		float deep = 1.0 - step( 0.3333, mangaLit );
		float dotMask = 1.0 - step( 0.24 + 0.14 * deep, d );
		float hatch = deep * ( 1.0 - step( 0.2, fract( ( px.x - px.y ) / 4.5 ) ) );
		outgoingLight *= 1.0 - 0.3 * mid * dotMask - 0.25 * hatch;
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
  C.fog_fragment = C.fog_fragment + `
#ifdef CAR_UNDERSIDE
	if ( carUnder > 0.5 ) gl_FragColor.rgb = linearToOutputTexel( vec4( ${UNDER_LINEAR.map((v) => v.toFixed(6)).join(', ')}, 1.0 ) ).rgb;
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
