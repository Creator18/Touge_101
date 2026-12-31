// Holes at the forks (fork.js), seen from straight above: default(course, go, { n, step }) → per fork, how many 4 cm-ish spots between the outer edges of its
// two arms, from the split to the tunnel mouths, show something more than a metre under the road. Bar: 0.
//   const O = await (await import('/.claude/skills/build-zone/scripts/other-road.js')).default(11); await (await import('.../fork-holes.js')).default(O.course, O.go)
export default async (course, go, { n = 2, HALF = 4.5 } = {}) => {
  const T = await import('three'), D = window.__dev, R = D.renderer, out = [], W = 1024, H = 1024;
  course.path.get(9000);
  for (const f of course.path.forks.slice(0, n)) {
    await go(f.F * 2 + 40);
    const rt = new T.WebGLRenderTarget(W, H), px = new Uint8Array(W * H * 4); let bad = 0, seen = 0; const at = [];
    for (let i = f.F - 6; i < f.a - 2; i += 10) {
      const mid = (w, j) => f.arms[w][Math.min(f.arms[w].length - 1, Math.max(0, j - f.F))], a = mid(0, i + 5), b = mid(1, i + 5), cx = (a.x + b.x) / 2, cz = a.z, y = course.ground(cx, cz).y, half = 21;
      const cam = new T.OrthographicCamera(-half, half, half, -half, 1, 200); cam.position.set(cx, y + 30, cz); cam.up.set(0, 0, 1); cam.lookAt(cx, y, cz); cam.updateMatrixWorld();
      const M = new T.ShaderMaterial({ side: T.DoubleSide, uniforms: { y0: { value: y } }, vertexShader: 'varying float vy; void main(){ vec4 p = modelMatrix * vec4(position,1.); vy = p.y; gl_Position = projectionMatrix * viewMatrix * p; }', fragmentShader: 'varying float vy; uniform float y0; void main(){ gl_FragColor = vy < y0 - 1.6 ? vec4(1.,0.,0.,1.) : vec4(0.,1.,0.,1.); }' });
      const S = D.scene, was = [S.overrideMaterial, S.background]; S.overrideMaterial = M; S.background = new T.Color(1, 0, 0); R.setRenderTarget(rt); R.clear(); (R.render.__orig ?? R.render).call(R, S, cam); R.readRenderTargetPixels(rt, 0, 0, W, H, px); R.setRenderTarget(null); [S.overrideMaterial, S.background] = was; M.dispose();
      const right = new T.Vector3().setFromMatrixColumn(cam.matrixWorld, 0);
      for (let v = 0; v < H; v += 1) { const z = cz + ((v + 0.5) / H * 2 - 1) * half; if (Math.abs(z - cz) > 10) continue; // (each strip is 20 m of road)
        const A = f.arms[0], B = f.arms[1]; let j = i - f.F; while (j < A.length - 1 && A[Math.max(0, j)].z < z) j++; if (j < 0) j = 0; const l = Math.max(0, j - 1), t = j > l ? Math.min(1, Math.max(0, (z - A[l].z) / (A[j].z - A[l].z))) : 0, xa = A[l].x + (A[j].x - A[l].x) * t, xb = B[l].x + (B[j].x - B[l].x) * t, x0 = Math.min(xa, xb) - HALF, x1 = Math.max(xa, xb) + HALF;
        for (let u = 0; u < W; u++) { const x = cx + ((u + 0.5) / W * 2 - 1) * half * right.x; if (x < x0 + 0.2 || x > x1 - 0.2) continue; seen++; if (px[(v * W + u) * 4] > 128) { bad++; if (at.length < 6) at.push([(z - f.arms[0][0].z).toFixed(1), (x - xa).toFixed(1)].join(' m along, ') + ' m across'); } } }
    }
    rt.dispose(); out.push(`fork at ${f.F * 2} m: ${bad} of ${seen} ${at.join(' | ')}`);
  }
  return out;
};
