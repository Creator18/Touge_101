// The logo's sketch-in itself (splash.js): the predrive pencil-and-wash shader (render/lens.js)
// over a flat picture of the logo, on any canvas: the page's, or an OffscreenCanvas in
// splash-worker.js (there it keeps drawing however busy the page is with loading).
//
//   runSketch(canvas, logo, view, onDrawn, raf, alive) → false if it can't draw
//     view() → { w, h (drawing buffer px), cssW, cssH, dpr }; onDrawn(): once, drawn and held

const SKETCH_S = 3.0, HOLD = 600; // seconds to draw it in; ms on the finished logo

const FRAG = `
precision highp float;
uniform sampler2D tex;
uniform vec2 res;
uniform vec4 box;      // the logo on screen (uv): x, y, w, h
uniform float sketch, px;
float hash(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
float vnoise(vec2 p) {
  vec2 i = floor(p), f = fract(p);
  f = f * f * (3.0 - 2.0 * f);
  return mix(mix(hash(i), hash(i + vec2(1, 0)), f.x), mix(hash(i + vec2(0, 1)), hash(i + vec2(1, 1)), f.x), f.y);
}
const vec3 SHEET = vec3(0.953, 0.933, 0.886);
vec3 col(vec2 uv) {
  vec2 q = (uv - box.xy) / box.zw;
  if (q.x < 0.0 || q.x > 1.0 || q.y < 0.0 || q.y > 1.0) return SHEET;
  return texture2D(tex, vec2(q.x, 1.0 - q.y)).rgb;
}
float luma(vec3 c) { return dot(c, vec3(0.299, 0.587, 0.114)); }
void main() {
  vec2 uv = gl_FragCoord.xy / res;
  vec3 c = col(uv);
  float aspect = res.x / res.y;
  // Pencil where the colour changes sharply, hatching in the darker parts (as lens.js).
  float t = 0.0;
  for (int i = 0; i < 4; i++) {
    vec2 o = (i == 0 ? vec2(1, 0) : i == 1 ? vec2(0, 1) : i == 2 ? vec2(0.7071, 0.7071) : vec2(0.7071, -0.7071)) * 1.5 * px / res;
    vec3 a = col(uv + o), b = col(uv - o);
    t = max(t, max(abs(luma(a) - luma(b)), 0.6 * length(a - b)));
  }
  float line = smoothstep(0.08, 0.2, t);
  vec2 f = gl_FragCoord.xy / px;
  float dark = 1.0 - smoothstep(0.12, 0.42, luma(c));
  float hatch = step(0.62, fract((f.x + f.y) / 5.0)) * smoothstep(0.0, 0.3, dark)
              + step(0.62, fract((f.x - f.y) / 5.0)) * smoothstep(0.35, 0.7, dark);
  float ink = clamp(line + 0.45 * hatch, 0.0, 1.0) * (0.75 + 0.25 * vnoise(f * 0.7));
  // red pencil on the red, graphite elsewhere
  float redness = smoothstep(0.25, 0.5, c.r - c.g);
  vec3 lead = mix(vec3(0.22, 0.21, 0.23), vec3(0.80, 0.08, 0.12), redness);
  // One sweep out from the middle: the pencil front first, the colour close behind (lens.js).
  vec2 centre = box.xy + 0.5 * box.zw;
  vec2 dc = vec2((uv.x - centre.x) * aspect, uv.y - centre.y);
  float r = clamp(length(dc) / (0.62 * box.z * aspect), 0.0, 1.0);
  float P = sketch * 1.55;
  float turn = 0.62 * r + 0.38 * vnoise(uv * vec2(aspect, 1.0) * 6.0);
  float a = 0.75 + 0.35 * (vnoise(f * 0.002 + 11.0) - 0.5);
  vec2 g = vec2(cos(a) * f.x + sin(a) * f.y, cos(a) * f.y - sin(a) * f.x);
  float streak = vnoise(vec2(g.x * 0.009, g.y * 0.45));
  float drawn = smoothstep(0.0, 0.06, (P - turn) / 0.3 - streak);
  vec3 pencil = mix(SHEET, lead, ink * drawn);
  float blot = 0.62 * r + 0.38 * vnoise(uv * vec2(aspect, 1.0) * 4.0 + 3.0);
  float wash = smoothstep(-0.06, 0.06, P - 0.4 - blot);
  float keep = 1.0 - smoothstep(0.85, 1.0, sketch);
  gl_FragColor = vec4(mix(pencil, c * (1.0 - 0.6 * ink * drawn * keep), wash), 1.0);
}`;

export function runSketch(canvas, logo, view, onDrawn, raf, alive = () => true) {
  const gl = canvas.getContext('webgl', { antialias: false });
  if (!gl) return false;
  const sh = (type, src) => { const s = gl.createShader(type); gl.shaderSource(s, src); gl.compileShader(s); return s; };
  const prog = gl.createProgram();
  gl.attachShader(prog, sh(gl.VERTEX_SHADER, 'attribute vec2 p; void main() { gl_Position = vec4(p, 0.0, 1.0); }'));
  gl.attachShader(prog, sh(gl.FRAGMENT_SHADER, FRAG));
  gl.bindAttribLocation(prog, 0, 'p');
  gl.linkProgram(prog);
  if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) { console.warn('splash:', gl.getProgramInfoLog(prog)); return false; }
  gl.useProgram(prog);
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
  gl.enableVertexAttribArray(0);
  gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
  gl.bindTexture(gl.TEXTURE_2D, gl.createTexture());
  gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGB, gl.RGB, gl.UNSIGNED_BYTE, logo);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
  const u = (n) => gl.getUniformLocation(prog, n);
  const t0 = performance.now();
  let done = false;
  const frame = () => {
    if (!alive()) return;
    const v = view();
    if (canvas.width !== v.w || canvas.height !== v.h) { canvas.width = v.w; canvas.height = v.h; gl.viewport(0, 0, v.w, v.h); }
    // the logo across ~70% of the width (at most 1150 px), in the middle
    const lw = Math.min(v.cssW * 0.7, 1150) / v.cssW, lh = (lw * v.cssW * (logo.height / logo.width)) / v.cssH;
    gl.uniform2f(u('res'), v.w, v.h);
    gl.uniform4f(u('box'), 0.5 - lw / 2, 0.5 - lh / 2, lw, lh);
    gl.uniform1f(u('px'), v.dpr);
    const ms = performance.now() - t0, x = Math.min(1, ms / 1000 / SKETCH_S);
    gl.uniform1f(u('sketch'), x * x * (3 - 2 * x));
    gl.drawArrays(gl.TRIANGLES, 0, 3);
    if (!done && ms > SKETCH_S * 1000 + HOLD) { done = true; onDrawn(); }
    raf(frame);
  };
  frame();
  return true;
}
