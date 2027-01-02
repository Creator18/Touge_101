import * as THREE from 'three';

// The picture's height in pixels, for the scenery's pen strokes (index.html sets it each frame).
export const TONE = new Float32Array([720]);

// How far the scenery's colours lean to anime cel painting (design/anime-colour.md): 0 as mixed, 1 full.
export const ANIME = new Float32Array([1]);

// The scenery's shading by strokes (design/manga-lines/stroke-shading.md): how much of the light a stroke takes (0 none), its width in px at
// 720 lines in the lightest shade and in the darkest, the least room between two, m from the eye where they start to go and are gone.
export const HATCH = { ink: 0.66, thin: 1.7, thick: 3.4, gap: 10, near: 90, far: 260 };
const HATCH_U = [new Float32Array(3), new Float32Array(3)]; // (what the shaders read: plain arrays, three.js would copy vectors for each material)
export function setHatch(o = {}) { Object.assign(HATCH, o); HATCH_U[0].set([HATCH.ink, HATCH.thin, HATCH.thick]); HATCH_U[1].set([HATCH.near, HATCH.far, HATCH.gap]); }
setHatch();

// Roofs of rock over the road (the red gorge's ribs), for their shade beyond the reach of the sun's shadow map: how many, then for each
// [ax, az, ux, uz, long, from, to, its underside's y]: a box on the ground plan, u along it, from..to across it (m). world.js keeps it.
export const ROOFS = 8, ROOF = new Float32Array(1 + ROOFS * 8);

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
    `#if UNROLLED_LOOP_INDEX == 0
	sunFade = 0.0;
	#if NUM_DIR_LIGHT_SHADOWS > 1
	float sunShade = receiveShadow ? sunShadow( sunFade ) : 1.0;
	#else
	float sunShade = ( directLight.visible && receiveShadow ) ? getShadow( directionalShadowMap[ 0 ], directionalLightShadow.shadowMapSize, directionalLightShadow.shadowIntensity, directionalLightShadow.shadowBias, directionalLightShadow.shadowRadius, vDirectionalShadowCoord[ 0 ] ) : 1.0;
	#endif
	#ifdef TOON
	toonShadow = sunShade;
	#else
	directLight.color *= mix( sunShade, 1.0, sunFade );
	#endif
#endif
#ifdef TOON\n#if defined( INKED )\n\ttoonShadow = min( toonShadow, rockShade( directLight.direction ) );\n#endif\n#endif`);
  // The sun's two maps as one (render/farshadow.js): the near one goes over into the far one before its border, the far one thins out before its own.
  C.common = C.common + '\nfloat sunFade = 0.0;\n'; // (how far a shadow has faded with distance, 0 … 1)
  C.shadowmap_pars_fragment = C.shadowmap_pars_fragment + `
#if defined( USE_SHADOWMAP ) && NUM_DIR_LIGHT_SHADOWS > 1
	float sunEdge( vec4 c ) { vec2 q = abs( c.xy / c.w - 0.5 ) * 2.0; return max( q.x, q.y ); } // (0 in the map's middle, 1 at its border)
	float sunShadow( out float fade ) {
		DirectionalLightShadow s0 = directionalLightShadows[ 0 ], s1 = directionalLightShadows[ 1 ];
		float e0 = sunEdge( vDirectionalShadowCoord[ 0 ] ), e1 = sunEdge( vDirectionalShadowCoord[ 1 ] ), w = smoothstep( 0.8, 0.97, e0 ), a = 1.0, b = 1.0;
		fade = smoothstep( 0.55, 0.97, e1 ) * w;
		if ( w < 1.0 ) a = getShadow( directionalShadowMap[ 0 ], s0.shadowMapSize, s0.shadowIntensity, s0.shadowBias, s0.shadowRadius, vDirectionalShadowCoord[ 0 ] );
		if ( w > 0.0 && fade < 1.0 ) b = getShadow( directionalShadowMap[ 1 ], s1.shadowMapSize, s1.shadowIntensity, s1.shadowBias, s1.shadowRadius, vDirectionalShadowCoord[ 1 ] );
		return mix( a, b, w );
	}
#endif
`;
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
	if ( directLight.color.r + directLight.color.g + directLight.color.b <= 0.0 ) { toonShadow = 1.0; return; } // (the far map's sun has no light of its own)
	float open = dot( geometryNormal, directLight.direction ) * 0.5 + 0.5, lit = mix( min( open, 0.2 ), open, smoothstep( 0.42, 0.58, toonShadow ) ), thin = lit < open ? sunFade : 0.0;
	toonShadow = 1.0;
	mangaLit = max( mangaLit, mix( lit, open, thin ) * min( 1.0, 6.0 * max( directLight.color.r, max( directLight.color.g, directLight.color.b ) ) ) ); // (the tone follows whichever light really lights it)
	#ifdef USE_GRADIENTMAP
		vec3 irradiance = vec3( mix( texture2D( gradientMap, vec2( lit, 0.0 ) ).r, texture2D( gradientMap, vec2( open, 0.0 ) ).r, thin ) ) * directLight.color; // (thin: a far shadow fading, its colour and not its edge)
	#else
		vec3 irradiance = mix( vec3( 0.7 ), vec3( 1.0 ), step( 0.5, lit ) ) * directLight.color;
	#endif`);
  // Scenery (INKED: world/track.js toon): pen strokes in the shade, down the slope of each facet and turned a little
  // from one to the next. They lie on the thing itself, so they never slide as the camera moves; every other stroke
  // fades out as they close up with distance, so they stay about as far apart on the screen and as wide. Half shade is
  // struck in bundles with gaps, thickened with a second layer in deep shade and cast shadows, crossed in patches in the darkest (HATCH). Lit faces stay clean.
  // INKED 1: buildings and things, faint. 2: no marks (water). 3: rock and earth, a few ticks on its lit faces too. 4: leaves.
  THREE.ShaderLib.toon.uniforms.uInkH = { value: TONE }; THREE.ShaderLib.toon.uniforms.uAnime = { value: ANIME }; THREE.ShaderLib.toon.uniforms.uHatchA = { value: HATCH_U[0] }; THREE.ShaderLib.toon.uniforms.uHatchB = { value: HATCH_U[1] };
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
  THREE.ShaderLib.toon.uniforms.uRoof = { value: ROOF };
  C.lights_toon_pars_fragment = C.lights_toon_pars_fragment + `
#if defined( INKED )
	uniform float uRoof[ ${1 + ROOFS * 8} ];
	float rockShade( vec3 toSun ) { // 0: the ray to the sun goes up into a roof of rock
		if ( uRoof[ 0 ] < 0.5 ) return 1.0;
		vec3 L = inverseTransformDirection( toSun, viewMatrix ); if ( L.y < 0.05 ) return 1.0;
		for ( int k = 0; k < ${ROOFS}; k ++ ) { if ( float( k ) + 0.5 > uRoof[ 0 ] ) break;
			int o = 1 + k * 8; float up = uRoof[ o + 7 ] - vInkW.y; if ( up < 0.0 || up > 60.0 ) continue;
			vec2 q = vInkW.xz + L.xz * up / L.y - vec2( uRoof[ o ], uRoof[ o + 1 ] ), u = vec2( uRoof[ o + 2 ], uRoof[ o + 3 ] ); float a = dot( q, u ), b = q.x * u.y - q.y * u.x;
			if ( a > 0.0 && a < uRoof[ o + 4 ] && b > uRoof[ o + 5 ] && b < uRoof[ o + 6 ] ) return 0.0; }
		return 1.0;
	}
#endif`;
  C.lights_toon_pars_fragment = C.lights_toon_pars_fragment + `
#if defined( INKED ) && INKED != 2
	uniform float uInkH[ 1 ], uAnime[ 1 ]; uniform float uHatchA[ 3 ], uHatchB[ 3 ];
	#define uHatch vec3( uHatchA[ 0 ], uHatchA[ 1 ], uHatchA[ 2 ] )
	#define uHatchFar vec3( uHatchB[ 0 ], uHatchB[ 1 ], uHatchB[ 2 ] )
	// Anime cel colour: hues cleaner (mud turns to green or ochre, true greys stay grey), light a little brighter, and shade a
	// colour of its own, cooler and as rich as the light, never only darker.
	vec3 animeTone( vec3 c, float lit ) {
		float l = dot( c, vec3( 0.2126, 0.7152, 0.0722 ) ), top = max( c.r, max( c.g, c.b ) ), sat = ( top - min( c.r, min( c.g, c.b ) ) ) / max( top, 1e-4 );
		float gr = c.g / max( c.r, 1e-4 ), rich = smoothstep( 0.25, 0.6, sat ), leaf = rich * smoothstep( 0.78, 1.14, gr ) * step( c.b, c.g ); // (greens, and the mud between green and brown)
		vec3 q = c * mix( vec3( 1.0 ), vec3( 0.78, 1.03, 1.5 ), leaf );
		float m = dot( q, vec3( 0.2126, 0.7152, 0.0722 ) ); q = max( vec3( 0.0 ), mix( vec3( m ), q, 1.0 + 0.22 * smoothstep( 0.04, 0.2, sat ) * ( 1.0 - smoothstep( 0.72, 0.95, sat ) ) ) );
		float shade = lit > 0.6667 ? 0.0 : lit > 0.3333 ? 0.5 : 1.0;
		q *= mix( vec3( 1.08 ), vec3( 0.9, 1.04, 1.5 ), shade );
		return mix( c, q, uAnime[ 0 ] );
	}
	float inkHash( float a, float b ) { return fract( sin( mod( a, 719.0 ) * 12.9898 + mod( b, 523.0 ) * 78.233 ) * 43758.5453 ); }
	float inkPatch( vec2 p ) { vec2 i = floor( p ), f = p - i; f = f * f * ( 3.0 - 2.0 * f ); return mix( mix( inkHash( i.x, i.y ), inkHash( i.x + 1.0, i.y ), f.x ), mix( inkHash( i.x, i.y + 1.0 ), inkHash( i.x + 1.0, i.y + 1.0 ), f.x ), f.y ); }
	// One layer of strokes along v, set across u (both m); mpp: m to a pixel across them; wpx: their width, px; cover: how much of
	// the place they fill (bundles with bare gaps between, ends that do not line up); seed: another layer, other strokes.
	float inkStrokes( float u, float v, float mpp, float S, float wpx, float cover, float seed ) {
		const float base = 0.02; float k = ceil( log2( max( uHatchFar.z * S * mpp / base, 1.0 ) ) ), sp = base * exp2( k ), px = sp / mpp, i = floor( u / sp + 0.5 );
		float id = i * exp2( k ) + seed * 57.0, h1 = inkHash( id, 3.0 ), long1 = sp * ( 11.0 + 15.0 * inkHash( id, 11.0 ) ), at = v / long1 + h1 * 7.0, q = fract( at ), n = floor( at );
		float keep = mix( 1.0, smoothstep( uHatchFar.z * S, uHatchFar.z * 1.7 * S, px ), step( 0.5, mod( i, 2.0 ) ) );
		float there = smoothstep( 0.0, 0.12, cover - ( 0.72 * inkPatch( vec2( u / ( sp * 9.0 ) + seed * 13.0, v / ( sp * 21.0 ) ) ) + 0.28 * inkHash( id, n + 5.0 ) ) );
		float wide = 0.5 * wpx * S * ( 0.75 + 0.5 * inkHash( id, n ) ) * smoothstep( 0.0, 0.07, q ) * smoothstep( 1.0, 0.55, q ) * keep * there;
		return clamp( wide + 0.5 - abs( u / sp - i + ( inkHash( n, id ) - 0.5 ) * 0.3 ) * px, 0.0, 1.0 ) * min( 1.0, wide * 3.0 );
	}
#endif
`;
  // Cars: manga screentone, printed in screen pixels like real tone: the middle band of the ramp
  // gets a fine 45° dot screen, the darkest band (and cast shadows) bigger dots crossed with
  // diagonal hatching. Fully lit faces stay clean paper-white colour.
  C.opaque_fragment = `#if defined( TOON ) && defined( INKED ) && INKED != 2
	{
		outgoingLight = animeTone( outgoingLight, mangaLit );
		vec3 inkN = inverseTransformDirection( normal, viewMatrix ); float inkD = distance( vInkW, cameraPosition ), S = max( uInkH[ 0 ] / 720.0, 0.6 );
		vec3 run = inkN.y > 0.93 ? vec3( 0.0, 0.0, 1.0 ) : normalize( vec3( 0.0, -1.0, 0.0 ) + inkN * inkN.y ), across = normalize( cross( inkN, run ) );
		float turn = ( inkN.y > 0.93 ? 0.12 : 0.34 ) * sin( dot( inkN, vec3( 31.0, 17.0, 23.0 ) ) ), u0 = dot( vInkW, across ), v0 = dot( vInkW, run );
		float near = 1.0 - smoothstep( uHatchFar.x, uHatchFar.y, inkD ), tone = clamp( ( 0.6667 - mangaLit ) / 0.5, 0.0, 1.0 ), flat1 = smoothstep( 0.9, 0.96, inkN.y ), ink = uHatch.x * near * ( INKED == 1 ? 0.7 : 1.0 ) * mix( 1.0, 0.62, flat1 ); // (level ground, the road above all, stays calm: one way across, fewer, paler. tone: 0 where the shade begins, 1 in the darkest)
		if ( ink > 0.01 ) {
			float a = 0.0; vec2 w = uHatch.yz;
			// as a pen builds tone: one way across leads, in all shade, fuller and thicker the deeper; more strokes nearly along it, in patches, thicken it;
			// only in the darkest a few patches cross it. (Two ways across all over read as wire netting.)
			for ( int L = 0; L < 3; L ++ ) {
				float from = L == 0 ? 0.0 : L == 1 ? 0.25 : 0.55, d = clamp( ( tone - from ) / ( 1.0 - from ), 0.0, 1.0 ), lit = step( 0.6667, mangaLit );
				#if INKED == 3
				if ( ( L > 0 && tone <= from ) || inkN.y > 0.8 && lit > 0.5 ) continue;
				#else
				if ( tone <= from ) continue;
				#endif
				if ( L == 2 && flat1 > 0.5 ) continue;
				float t = turn + ( L == 0 ? 0.0 : L == 1 ? 0.13 : 0.66 ), c = cos( t ), s = sin( t ), u = u0 * c + v0 * s, v = v0 * c - u0 * s, mpp = max( length( vec2( dFdx( u ), dFdy( u ) ) ), 1e-4 );
				if ( mpp > 0.8 ) continue;
				a = 1.0 - ( 1.0 - a ) * ( 1.0 - inkStrokes( u, v, mpp, S, mix( w.x, w.y, tone ) * ( L == 0 ? 1.0 : 0.7 ), lit > 0.5 ? 0.3 : L == 0 ? mix( 0.66 + 0.55 * d, 0.1 + 0.55 * d, flat1 ) : L == 1 ? mix( 0.42 + 0.3 * d, 0.3 * d, flat1 ) : 0.3 + 0.2 * d, float( L ) ) );
			}
			outgoingLight *= ( 1.0 + 0.07 * step( 0.001, tone ) * near ) * ( 1.0 - ink * a ); // (the shade's own colour a little lighter: the strokes carry the dark)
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
