import * as THREE from 'three';

// Speed lens: as the car picks up speed the picture stretches out from the car toward
// the edges of the screen (a wide lens being pulled), the far edges fringe red/blue and
// darken a touch, and the outer part of the picture smears a little along the lines out
// from the car (the car and the middle stay sharp). With the field of view widening too
// (index.html), the road seems to rush.
//
//
// The same pass draws the god rays: light streaming from the sun across the screen,
// cut into beams by whatever stands against the sky (trees, cliffs, a tunnel mouth).
// Each pixel looks along the line toward the sun on screen and counts how much of it is
// open sky (depth still at the far plane, and the sky dome's mark in alpha): through a gap in the leaves that's a lot, so
// a beam; behind a solid cliff, none. The rays need no geometry, so they come and go as
// the road turns the sun in and out of view.
//
//   const lens = createSpeedLens(renderer);
//   lens.render(() => outline.render(scene, camera), { amount, cx, cy, sunX, sunY, sunOn });
//     amount 0..1 the speed warp, (cx, cy) the car on screen, (sunX, sunY) the sun on
//     screen (0..1 uv, may be off screen), sunOn 0..1 how strongly the rays show
//     sketch 0..1: the start (index.html) — the picture drawn in in pencil on paper, stroke
//     by stroke from the car outward, the colour washed in close behind (run backwards:
//     rubbed out); camera: for depth; clear: the canvas is see-through (the car select),
//     so what's empty stays empty and the pencil goes on it alone
//   lens.setSize();                                    // on resize

export function createSpeedLens(renderer, { samples = 2 } = {}) {
  const size = renderer.getDrawingBufferSize(new THREE.Vector2());
  const target = new THREE.WebGLRenderTarget(size.x, size.y, { samples, type: THREE.HalfFloatType });
  target.depthTexture = new THREE.DepthTexture(size.x, size.y);

  const material = new THREE.ShaderMaterial({
    uniforms: {
      tex: { value: target.texture },
      depth: { value: target.depthTexture },
      amount: { value: 0 },
      sun: { value: new THREE.Vector2(0.5, 0.8) },
      sunOn: { value: 0 },
      rayColor: { value: new THREE.Color(0xffb35c) },
      centre: { value: new THREE.Vector2(0.5, 0.5) },
      aspect: { value: size.x / size.y },
      sketch: { value: 1 },
      clear: { value: 0 },
      near: { value: 0.1 },
      far: { value: 1000 },
      texel: { value: new THREE.Vector2(1 / size.x, 1 / size.y) },
      px: { value: Math.max(1, size.y / 720) },
    },
    vertexShader: /* glsl */ `
      varying vec2 vUv;
      void main() { vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }
    `,
    fragmentShader: /* glsl */ `
      #include <packing>
      uniform sampler2D tex, depth;
      uniform float amount, aspect, sunOn, sketch, near, far, px, clear;
      uniform vec2 centre, sun, texel;
      uniform vec3 rayColor;
      // Open sky at q? (nothing drawn there: depth still at the far plane; off screen: no)
      float sky(vec2 q) {
        if (q.x < 0.0 || q.x > 1.0 || q.y < 0.0 || q.y > 1.0) return 0.0;
        if (texture2D(depth, q).x < 0.9999995) return 0.0;  // (something drawn: skip the colour read)
        return step(1.5, texture2D(tex, q).a);
      }
      // Interleaved gradient noise: an even, fine-grained jitter (much less visible than white noise).
      float ign(vec2 p) { return fract(52.9829189 * fract(dot(p, vec2(0.06711056, 0.00583715)))); }
      varying vec2 vUv;
      float hash(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
      float vnoise(vec2 p) {
        vec2 i = floor(p), f = fract(p);
        f = f * f * (3.0 - 2.0 * f);
        return mix(mix(hash(i), hash(i + vec2(1, 0)), f.x), mix(hash(i + vec2(0, 1)), hash(i + vec2(1, 1)), f.x), f.y);
      }
      // 1/distance at q (0 for open sky): even across any flat surface on screen.
      float invZ(vec2 q) {
        float z = texture2D(depth, q).x;
        return z > 0.9999995 ? 0.0 : -1.0 / perspectiveDepthToViewZ(z, near, far);
      }
      float luma(vec2 q) { return dot(texture2D(tex, q).rgb, vec3(0.299, 0.587, 0.114)); }
      // The start's sketch: graphite on paper where the frame has an edge (depth breaking
      // or bending, or a sharp change of tone), hatching in its darker parts.
      vec3 drawing(vec2 q, float shade, out float ink) {
        float w0 = invZ(q), e = 0.0, t = 0.0;
        for (int i = 0; i < 4; i++) {
          vec2 o = (i == 0 ? vec2(1, 0) : i == 1 ? vec2(0, 1) : i == 2 ? vec2(0.7071, 0.7071) : vec2(0.7071, -0.7071)) * texel * 1.5 * px;
          float wa = invZ(q + o), wb = invZ(q - o);
          e = max(e, abs(wa + wb - 2.0 * w0) / max(max(w0, wa), max(wb, 1e-4)));
          t = max(t, abs(luma(q + o) - luma(q - o)));
        }
        float line = max(smoothstep(0.05, 0.12, e), smoothstep(0.08, 0.2, t) * 0.7);
        vec2 f = gl_FragCoord.xy / px;
        float dark = 1.0 - smoothstep(0.12, 0.42, shade); // (shade: as on screen)
        float hatch = step(0.62, fract((f.x + f.y) / 5.0)) * smoothstep(0.0, 0.3, dark)
                    + step(0.62, fract((f.x - f.y) / 5.0)) * smoothstep(0.35, 0.7, dark);
        ink = clamp(line + 0.45 * hatch, 0.0, 1.0) * (0.75 + 0.25 * vnoise(f * 0.7));
        return vec3(0.955, 0.935, 0.885); // the paper
      }
      // Where to read for a pixel: nearer the centre the further out it is, so what's at
      // the edges is drawn stretched outward. The centre (the car) stays as it is.
      vec2 warp(vec2 d, float r2, float k) { return centre + d * (1.0 - k * r2); }
      void main() {
        vec2 d = vUv - centre;
        vec2 da = vec2(d.x * aspect, d.y);
        float r2 = dot(da, da);
        float k = 0.55 * amount;
        float fringe = 0.06 * amount;
        // Edge blur: a short smear along the line out from the car, nothing near the
        // centre, growing toward the edges (with r2) and with speed.
        float smear = 0.05 * amount * smoothstep(0.03, 0.35, r2);
        // Four taps along the smear, full colour; the red/blue fringe from one extra pair
        // of reads at the outermost tap (6 reads a pixel instead of 24).
        vec3 c = vec3(0.0);
        for (int i = 0; i < 4; i++) {
          float s = 1.0 - smear * float(i) / 3.0;
          c += texture2D(tex, warp(d * s, r2 * s * s, k)).rgb;
        }
        c *= 0.25;
        float fr = texture2D(tex, warp(d, r2, k * (1.0 + fringe))).r;
        float fb = texture2D(tex, warp(d, r2, k * (1.0 - fringe))).b;
        float fw = min(1.0, r2 * 3.0);
        c.r = mix(c.r, fr, fw);
        c.b = mix(c.b, fb, fw);
        c *= 1.0 - 0.35 * amount * min(1.0, r2 * 1.4);

        // God rays: march from this pixel toward the sun, summing open sky, the samples
        // nearer the sun counting more. Jittered per pixel so the steps don't band.
        if (sunOn > 0.001) {
          vec2 uvw = warp(d, r2, k);
          vec2 toSun = sun - uvw;
          const int N = 24;
          vec2 stepUv = toSun / float(N);
          vec2 q = uvw + stepUv * ign(gl_FragCoord.xy);
          float lit = 0.0, w = 0.0;
          for (int i = 0; i < N; i++) {
            float wi = 0.35 + 0.65 * float(i) / float(N);
            lit += sky(q) * wi;
            w += wi;
            q += stepUv;
          }
          lit /= w;
          vec2 off = vec2(toSun.x * aspect, toSun.y);
          float near = exp(-length(off) * 2.8);              // strongest close to the sun
          float self = sky(uvw);                             // sky itself glows less (it already has the sun's glow)
          float rays = lit * near * (1.0 - 0.8 * self);
          c += rayColor * rays * sunOn * 0.6;
        }
        vec4 o = linearToOutputTexel(vec4(c, 1.0));
        if (sketch < 0.999) {
          // One sweep out from the car (each spot's turn: mostly how far out, a little by
          // chance): the pencil front first, the colour close behind it.
          vec2 dc = vec2((vUv.x - centre.x) * aspect, vUv.y - centre.y);
          float r = clamp(length(dc) / 1.1, 0.0, 1.0);
          float P = sketch * 1.55; // (enough that the farthest blot is coloured by the end)
          float turn = 0.62 * r + 0.38 * vnoise(vUv * vec2(aspect, 1.0) * 6.0);
          // Pencil: long thin streaks (noise stretched along one slant, as a hand's strokes
          // go, wavering a little) that grow lengthwise as the front reaches them: lines
          // extending as strokes do, not appearing whole.
          vec2 f = gl_FragCoord.xy / px;
          float a = 0.75 + 0.35 * (vnoise(f * 0.002 + 11.0) - 0.5);
          vec2 g = vec2(cos(a) * f.x + sin(a) * f.y, cos(a) * f.y - sin(a) * f.x);
          float streak = vnoise(vec2(g.x * 0.009, g.y * 0.45));
          float drawn = smoothstep(0.0, 0.06, (P - turn) / 0.3 - streak);
          float ink;
          vec3 paper = drawing(vUv, dot(o.rgb, vec3(0.299, 0.587, 0.114)), ink);
          vec3 pencil = mix(paper, vec3(0.22, 0.21, 0.23), ink * drawn);
          // Colour: washed in in soft blots behind the pencil; the pencil lines show through
          // it till the very end.
          float blot = 0.62 * r + 0.38 * vnoise(vUv * vec2(aspect, 1.0) * 4.0 + 3.0);
          float wash = smoothstep(-0.06, 0.06, P - 0.4 - blot);
          float keep = 1.0 - smoothstep(0.85, 1.0, sketch);
          vec3 coloured = o.rgb * (1.0 - 0.6 * ink * drawn * keep);
          if (clear > 0.5) {
            // see-through: graphite alone over nothing, the scene's own cover once washed (premultiplied)
            float a0 = min(1.0, texture2D(tex, vUv).a), pa = ink * drawn;
            o = vec4(mix(vec3(0.22, 0.21, 0.23) * pa, coloured * a0, wash), mix(pa, a0, wash));
          } else o.rgb = mix(pencil, coloured, wash);
        }
        gl_FragColor = o;
      }
    `,
    depthTest: false,
    depthWrite: false,
  });
  const quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), material);
  quad.frustumCulled = false;
  const scene = new THREE.Scene();
  scene.add(quad);
  const camera = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);

  return {
    render(draw, { amount = 0, cx = 0.5, cy = 0.5, sunX = 0.5, sunY = 0.8, sunOn = 0, rayColor = null, sketch = 1, camera, clear = false } = {}) {
      // Slow, no sun in view, no sketch: straight to the screen.
      if (amount < 0.003 && sunOn < 0.001 && sketch >= 0.999) { draw(); return; }
      const u = material.uniforms;
      u.sketch.value = camera ? sketch : 1;
      u.clear.value = clear ? 1 : 0;
      if (camera) { u.near.value = camera.near; u.far.value = camera.far; }
      u.amount.value = amount;
      u.centre.value.set(cx, cy);
      u.sun.value.set(sunX, sunY);
      u.sunOn.value = sunOn; if (rayColor) u.rayColor.value.copy(rayColor);
      renderer.setRenderTarget(target);
      draw();
      renderer.setRenderTarget(null);
      renderer.render(scene, camera);
    },
    // Multisampling of the picture (2 smooths the edges; 0 is cheaper, for LOW quality).
    setSamples(n) { if (target.samples !== n) { target.samples = n; target.dispose(); } },
    setSize() {
      renderer.getDrawingBufferSize(size);
      target.setSize(size.x, size.y);
      material.uniforms.aspect.value = size.x / size.y;
      material.uniforms.texel.value.set(1 / size.x, 1 / size.y);
      material.uniforms.px.value = Math.max(1, size.y / 720);
    },
  };
}
