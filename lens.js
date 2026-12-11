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
    },
    vertexShader: /* glsl */ `
      varying vec2 vUv;
      void main() { vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }
    `,
    fragmentShader: /* glsl */ `
      uniform sampler2D tex, depth;
      uniform float amount, aspect, sunOn;
      uniform vec2 centre, sun;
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
        gl_FragColor = linearToOutputTexel(vec4(c, 1.0));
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
    render(draw, { amount = 0, cx = 0.5, cy = 0.5, sunX = 0.5, sunY = 0.8, sunOn = 0 } = {}) {
      // Slow and no sun in view: straight to the screen.
      if (amount < 0.003 && sunOn < 0.001) { draw(); return; }
      const u = material.uniforms;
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
    },
  };
}
