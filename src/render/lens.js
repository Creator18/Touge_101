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
// It also inks the world: a line wherever the depth breaks (an object's edge against what's
// behind it) or bends (a crease: rock, kerb, a tree clump, a window frame), read from the
// depth buffer so every angle gets the same hand. Measured on 1/depth, which runs evenly
// across any flat surface on screen, so a road seen at a grazing angle draws no false
// line. Thicker near, thinner and fainter far off; a slight wobble and the odd gap, re-
// drawn ten times a second (the line boils a little, as hand-inked frames do).
//
//   const lens = createSpeedLens(renderer);
//   lens.render(() => outline.render(scene, camera), { amount, cx, cy, sunX, sunY, sunOn, ink, camera, time });
//     ink 0..1 the ink lines (camera: for its near/far; time: s, for the boil)
//     paper 0..1 the page: warm whites, fewer inks, paper grain
//     amount 0..1 the speed warp, (cx, cy) the car on screen, (sunX, sunY) the sun on
//     screen (0..1 uv, may be off screen), sunOn 0..1 how strongly the rays show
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
      ink: { value: 0 },
      paper: { value: 0 },
      near: { value: 0.1 },
      far: { value: 1000 },
      tick: { value: 0 },
      texel: { value: new THREE.Vector2(1 / size.x, 1 / size.y) },
      linePx: { value: Math.max(1, size.y / 720) },
    },
    vertexShader: /* glsl */ `
      varying vec2 vUv;
      void main() { vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }
    `,
    fragmentShader: /* glsl */ `
      #include <packing>
      uniform sampler2D tex, depth;
      uniform float amount, aspect, sunOn, ink, paper, near, far, tick, linePx;
      uniform vec2 centre, sun, texel;
      uniform vec3 rayColor;
      // 1/distance at q (0 for open sky): even across any flat surface on screen.
      float invZ(vec2 q) {
        float d = texture2D(depth, q).x;
        if (d > 0.9999995) return 0.0;
        return -1.0 / perspectiveDepthToViewZ(d, near, far);
      }
      float hash(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
      float vnoise(vec2 p) {
        vec2 i = floor(p), f = fract(p);
        f = f * f * (3.0 - 2.0 * f);
        return mix(mix(hash(i), hash(i + vec2(1, 0)), f.x), mix(hash(i + vec2(0, 1)), hash(i + vec2(1, 1)), f.x), f.y);
      }
      // How strongly a line is drawn at q (0..1).
      float inkLine(vec2 q) {
        vec2 a = vec2(aspect, 1.0);
        // The hand's wobble: the whole drawing nudged by a slow noise, re-drawn each tick.
        vec2 wob = vec2(vnoise(q * a * 7.0 + tick * 3.1), vnoise(q * a * 7.0 + 17.0 + tick * 5.3)) - 0.5;
        q += wob * texel * 1.6 * linePx;
        float w0 = invZ(q);
        if (w0 <= 0.0) return 0.0;                         // sky: its edge is drawn from the land's side
        // Cars mark their pixels (alpha 4, kit/materials.js): they have their own drawn lines
        // and outline, so the ink leaves them, and the land right at their edge, alone.
        if (texture2D(tex, q).a > 2.25) return 0.0;
        float car = 0.0;
        float z = 1.0 / w0;
        float r = mix(2.2, 1.0, smoothstep(8.0, 90.0, z)) * linePx;   // thicker near
        float e = 0.0;
        for (int i = 0; i < 4; i++) {
          vec2 o = (i == 0 ? vec2(1, 0) : i == 1 ? vec2(0, 1) : i == 2 ? vec2(0.7071, 0.7071) : vec2(0.7071, -0.7071)) * texel * r;
          float wa = invZ(q + o), wb = invZ(q - o);
          car = max(car, step(2.25, max(texture2D(tex, q + o).a, texture2D(tex, q - o).a)));
          e = max(e, abs(wa + wb - 2.0 * w0) / max(max(w0, wa), wb));
        }
        float line = smoothstep(0.06, 0.14, e) * (1.0 - car);
        // Pen lifts: short gaps along the lines, and the weight swells and thins a little.
        float g = vnoise(q * a * 28.0 + tick * 7.3);
        line *= smoothstep(0.08, 0.18, g) * (0.75 + 0.25 * g);
        return line * (1.0 - smoothstep(140.0, 420.0, z));  // far off, lighter
      }
      // Open sky at q? (nothing drawn there: depth still at the far plane; off screen: no)
      float sky(vec2 q) {
        if (q.x < 0.0 || q.x > 1.0 || q.y < 0.0 || q.y > 1.0) return 0.0;
        if (texture2D(depth, q).x < 0.9999995) return 0.0;  // (something drawn: skip the colour read)
        return step(1.5, texture2D(tex, q).a);
      }
      // Interleaved gradient noise: an even, fine-grained jitter (much less visible than white noise).
      float ign(vec2 p) { return fract(52.9829189 * fract(dot(p, vec2(0.06711056, 0.00583715)))); }
      varying vec2 vUv;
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
        if (ink > 0.001) c = mix(c, vec3(0.012, 0.012, 0.018), ink * inkLine(warp(d, r2, k)));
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
        // Paper: the frame printed on one page. Whites are the paper's warm off-white, colour
        // a little less saturated (a printer's few inks), and the paper's grain shows
        // through the lighter parts. The grain is fixed to the page, it doesn't crawl.
        if (paper > 0.001) {
          float l = dot(o.rgb, vec3(0.299, 0.587, 0.114));
          vec3 p = mix(o.rgb, vec3(l), 0.12) * vec3(0.975, 0.955, 0.905);
          vec2 g = gl_FragCoord.xy / linePx;
          float fibre = vnoise(g * vec2(0.9, 0.22)) * 0.6 + vnoise(g * 0.45 + 31.0) * 0.4;
          p *= 1.0 - 0.07 * smoothstep(0.25, 0.9, l) * fibre;
          o.rgb = mix(o.rgb, p, paper);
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
    render(draw, { amount = 0, cx = 0.5, cy = 0.5, sunX = 0.5, sunY = 0.8, sunOn = 0, ink = 0, paper = 0, camera, time = 0 } = {}) {
      // Slow, no sun in view, no ink: straight to the screen.
      if (amount < 0.003 && sunOn < 0.001 && ink < 0.001 && paper < 0.001) { draw(); return; }
      const u = material.uniforms;
      u.ink.value = camera ? ink : 0;
      u.paper.value = paper;
      if (camera) { u.near.value = camera.near; u.far.value = camera.far; }
      u.tick.value = Math.floor(time * 10) % 64;
      u.amount.value = amount;
      u.centre.value.set(cx, cy);
      u.sun.value.set(sunX, sunY);
      u.sunOn.value = sunOn;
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
      material.uniforms.linePx.value = Math.max(1, size.y / 720);
    },
  };
}
