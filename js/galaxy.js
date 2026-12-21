/* A spiral galaxy you can turn and travel into (philosophy page, replaces the old "universe").
   No library: WebGL2 points. Stars, unresolved disk light, dust lanes and a far starfield are made
   from a fixed seed, so every visit shows the same galaxy. Drag turns it; click (or tap) to explore,
   then the wheel (or pinch) flies toward the point under the cursor. */
export const VS = `#version 300 es
precision highp float;
in vec3 p; in float s; in vec4 c;
uniform mat4 V, P; uniform float proj, dpr, expo, maxPx, minPx;
out vec4 vc;
void main(){
  vec4 v = V * vec4(p, 1.0); gl_Position = P * v;
  float z = max(-v.z, 1e-4);
  float want = s > 0.0 ? s * proj / z : -s * dpr;
  float px = clamp(want, minPx * dpr, maxPx * dpr);
  float a = c.a * expo * min(1.0, want / px);
  a *= smoothstep(0.004, 0.04, z);
  gl_PointSize = px; vc = vec4(c.rgb, a);
}`;
export const FS = `#version 300 es
precision mediump float;
in vec4 vc; uniform int mode; uniform float soft; out vec4 o;
void main(){
  vec2 q = gl_PointCoord * 2.0 - 1.0; float d = dot(q, q);
  if (d > 1.0) discard;
  float f = exp(-d * soft) * (1.0 - d);
  if (mode == 1) o = vec4(0.0, 0.0, 0.0, vc.a * f);
  else o = vec4(vc.rgb * vc.a * f, 1.0);
}`;

function rng(seed) {
  let a = seed >>> 0;
  const r = () => { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
  const g = () => { let u = 0, v = 0; while (u === 0) u = r(); v = r(); return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * v); };
  return { r, g };
}

/* star colours by type, a little desaturated so nothing looks like a cartoon */
const COL = {
  O: [0.62, 0.72, 1.0], B: [0.72, 0.80, 1.0], A: [0.88, 0.91, 1.0], F: [1.0, 0.97, 0.93],
  G: [1.0, 0.92, 0.80], K: [1.0, 0.80, 0.62], M: [1.0, 0.70, 0.52], H: [1.0, 0.52, 0.62]
};

export function build(n = 110000, seed = 7) {
  const { r, g } = rng(seed);
  const ARMS = 2, PITCH = 0.38, A0 = 0.13, K = 1 / Math.tan(PITCH);
  const armAngle = (rad, i) => K * Math.log(rad / A0) + i * Math.PI;
  const push = (arr, x, y, z, s, col, a) => arr.push(x, y, z, s, col[0], col[1], col[2], a);
  const mix = (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];
  const diskR = () => { for (;;) { const v = -0.42 * Math.log(1 - r()); if (v > 0.06 && v < 1.35) return v; } };
  const arm = () => { const t = r(); return t < 0.38 ? 0 : t < 0.76 ? 1 : t < 0.88 ? 0.5 : 1.5; };
  const clumps = []; for (let k = 0; k < 900; k++) { const rad = diskR(); if (rad < 0.15) { k--; continue; } clumps.push([rad, armAngle(rad, arm()) + g() * 0.12]); }
  const stars = [], glow = [], dust = [], far = [];

  // bulge: old, warm, a slightly flattened ball
  const nb = Math.round(n * 0.16);
  for (let i = 0; i < nb; i++) {
    const R = 0.075 + 0.0 * r(), x = g() * R, y = g() * R * 0.62, z = g() * R;
    const t = r(), col = t < 0.5 ? COL.K : t < 0.85 ? COL.G : COL.M;
    push(stars, x, y, z, 0.0016 + r() * 0.0016, col, 0.05 + 0.13 * r() * r());
  }
  // disk: an exponential disk with two logarithmic arms and some light between them
  const nd = n - nb;
  for (let i = 0; i < nd; i++) {
    const rad = diskR(), inArm = r() < 0.68;
    let th;
    let rr = rad;
    if (inArm && r() < 0.35) { const c = clumps[Math.floor(r() * clumps.length)]; rr = c[0] + g() * 0.018; th = c[1] + g() * 0.025 / c[0]; }
    else if (inArm) th = armAngle(rad, arm()) + g() * (0.16 + 0.10 * rad);
    else th = r() * Math.PI * 2;
    const h = g() * (0.010 + 0.016 * rr);
    const x = Math.cos(th) * rr, z = Math.sin(th) * rr;
    let col, a = 0.25 + 0.9 * r() * r(), s = 0.0014 + r() * 0.0014;
    const t = r();
    if (inArm && t < 0.22) { col = r() < 0.3 ? COL.O : COL.B; a *= 1.8; s *= 1.3; }
    else if (inArm && t < 0.40) col = COL.A;
    else if (t < 0.62) col = COL.F;
    else if (t < 0.85) col = COL.G;
    else col = COL.K;
    // the inner disk is older and warmer
    if (rad < 0.25) { col = mix(col, COL.K, (0.25 - rad) / 0.25 * 0.7); a *= 0.35 + 0.65 * rad / 0.25; }
    push(stars, x, h, z, s, col, a);
  }
  // star-forming knots along the arms, faint pink
  for (let k = 0; k < 260; k++) {
    const c = clumps[k * 3], rad = c[0], th = c[1];
    const cx = Math.cos(th) * rad, cz = Math.sin(th) * rad;
    for (let j = 0; j < 9; j++) push(stars, cx + g() * 0.007, g() * 0.004, cz + g() * 0.007, 0.0016, r() < 0.6 ? COL.H : COL.B, 0.10 + 0.12 * r());
  }
  // unresolved light: large faint clouds that follow the same structure
  for (let i = 0; i < 9000; i++) {
    let x, y, z, col; const bul = r() < 0.10;
    if (bul) { const R = 0.075; x = g() * R; y = g() * R * 0.6; z = g() * R; col = mix(COL.M, COL.K, r()); }
    else {
      const rad = diskR(), th = r() < 0.75 ? armAngle(rad, arm()) + g() * (0.22 + 0.1 * rad) : r() * Math.PI * 2;
      x = Math.cos(th) * rad; z = Math.sin(th) * rad; y = g() * 0.012 * (1 + rad);
      col = rad < 0.3 ? mix(COL.K, COL.F, rad / 0.3) : mix(COL.F, COL.B, Math.min(1, (rad - 0.3) / 0.6) * 0.6);
    }
    const hr = Math.hypot(x, z), u = Math.min(1, Math.max(0, (hr - 0.05) / 0.4)), near = bul ? 0.9 : 0.08 + 0.92 * u * u * (3 - 2 * u); push(glow, x, y, z, 0.06 + r() * 0.08, col, (0.006 + 0.008 * r()) * near);
  }
  // dust lanes on the inner (leading) edge of each arm
  for (let i = 0; i < Math.round(n * 0.20); i++) {
    const c = clumps[Math.floor(r() * clumps.length)], rad = Math.abs(c[0] + g() * 0.05), th = c[1] - 0.14 + g() * 0.10;
    const x = Math.cos(th) * rad, z = Math.sin(th) * rad, fade = Math.min(1, Math.max(0, (rad - 0.12) / 0.15));
    push(dust, x, g() * 0.005, z, 0.012 + r() * 0.03, [0, 0, 0], (0.02 + 0.05 * r() * r()) * fade);
  }
  // the far starfield
  for (let i = 0; i < 6000; i++) {
    const th = r() * Math.PI * 2, ph = Math.acos(2 * r() - 1), R = 40;
    const t = r(), col = t < 0.2 ? COL.B : t < 0.6 ? COL.F : t < 0.85 ? COL.G : COL.K;
    push(far, R * Math.sin(ph) * Math.cos(th), R * Math.cos(ph), R * Math.sin(ph) * Math.sin(th), -(1 + r() * 1.2), col, 0.15 + 0.5 * r() * r() * r());
  }
  // fewer stars on small screens: each one a little brighter, so the galaxy looks the same
  const dens = Math.min(3, 110000 / n);
  for (let i = 7; i < stars.length; i += 8) stars[i] *= dens;
  for (let i = 7; i < dust.length; i += 8) dust[i] *= dens;
  const f = a => new Float32Array(a);
  return { stars: f(stars), glow: f(glow), dust: f(dust), far: f(far) };
}

/* draw settings shared with the offline renderer */
export const PASSES = [
  { key: 'far', mode: 0, soft: 3.0, minPx: 1.0, maxPx: 2.4, expo: 1.0 },
  { key: 'glow', mode: 0, soft: 2.0, minPx: 2.0, maxPx: 420, expo: 1.0 },
  { key: 'stars', mode: 0, soft: 3.5, minPx: 1.0, maxPx: 3.2, expo: 1.0 },
  { key: 'dust', mode: 1, soft: 1.6, minPx: 1.5, maxPx: 420, expo: 1.0 }
];

export function camera(yaw, pitch, dist, tx, ty, tz, aspect, fov = 0.95) {
  const cp = Math.cos(pitch), ex = tx + dist * cp * Math.sin(yaw), ey = ty + dist * Math.sin(pitch), ez = tz + dist * cp * Math.cos(yaw);
  let fx = tx - ex, fy = ty - ey, fz = tz - ez; const fl = Math.hypot(fx, fy, fz); fx /= fl; fy /= fl; fz /= fl;
  let sx = fy * 0 - fz * 1, sy = fz * 0 - fx * 0, sz = fx * 1 - fy * 0; const sl = Math.hypot(sx, sy, sz) || 1; sx /= sl; sy /= sl; sz /= sl;
  const ux = sy * fz - sz * fy, uy = sz * fx - sx * fz, uz = sx * fy - sy * fx;
  const V = new Float32Array([sx, ux, -fx, 0, sy, uy, -fy, 0, sz, uz, -fz, 0,
    -(sx * ex + sy * ey + sz * ez), -(ux * ex + uy * ey + uz * ez), fx * ex + fy * ey + fz * ez, 1]);
  const near = 0.002, far = 200, t = 1 / Math.tan(fov / 2);
  const P = new Float32Array([t / aspect, 0, 0, 0, 0, t, 0, 0, 0, 0, (far + near) / (near - far), -1, 0, 0, 2 * far * near / (near - far), 0]);
  return { V, P, eye: [ex, ey, ez], f: [fx, fy, fz], s: [sx, sy, sz], u: [ux, uy, uz], t };
}

export function start(box, { still = false } = {}) {
  const cv = document.createElement('canvas');
  const gl = cv.getContext('webgl2', { antialias: false, alpha: false, powerPreference: 'low-power' });
  if (!gl) throw new Error('no webgl2');
  box.appendChild(cv);
  const small = matchMedia('(max-width: 760px)').matches || (navigator.hardwareConcurrency || 8) <= 4;
  const G = build(small ? 50000 : 110000);
  const sh = (t, src) => { const s = gl.createShader(t); gl.shaderSource(s, src); gl.compileShader(s); if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(s)); return s; };
  const prog = gl.createProgram(); gl.attachShader(prog, sh(gl.VERTEX_SHADER, VS)); gl.attachShader(prog, sh(gl.FRAGMENT_SHADER, FS)); gl.linkProgram(prog);
  if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(prog));
  gl.useProgram(prog);
  const U = {}; ['V', 'P', 'proj', 'dpr', 'expo', 'maxPx', 'minPx', 'mode', 'soft'].forEach(k => U[k] = gl.getUniformLocation(prog, k));
  const L = { p: gl.getAttribLocation(prog, 'p'), s: gl.getAttribLocation(prog, 's'), c: gl.getAttribLocation(prog, 'c') };
  const vaos = {};
  for (const k of ['far', 'glow', 'stars', 'dust']) {
    const vao = gl.createVertexArray(); gl.bindVertexArray(vao);
    const b = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, b); gl.bufferData(gl.ARRAY_BUFFER, G[k], gl.STATIC_DRAW);
    gl.enableVertexAttribArray(L.p); gl.vertexAttribPointer(L.p, 3, gl.FLOAT, false, 32, 0);
    gl.enableVertexAttribArray(L.s); gl.vertexAttribPointer(L.s, 1, gl.FLOAT, false, 32, 12);
    gl.enableVertexAttribArray(L.c); gl.vertexAttribPointer(L.c, 4, gl.FLOAT, false, 32, 16);
    vaos[k] = { vao, n: G[k].length / 8 };
  }
  gl.bindVertexArray(null); gl.disable(gl.DEPTH_TEST); gl.enable(gl.BLEND);

  const ja = document.documentElement.lang === 'ja';
  const touch = !matchMedia('(pointer: fine)').matches;
  const hint = document.createElement('div'); hint.className = 'gx-hint';
  const close = document.createElement('button'); close.type = 'button'; close.className = 'gx-close'; close.textContent = ja ? '探索を終える' : 'Done';
  box.append(hint, close);
  const say = () => {
    hint.textContent = active
      ? (touch ? (ja ? '指で回す · ピンチで近づく' : 'Drag to turn · pinch to travel') : (ja ? 'ドラッグで回す · スクロールで近づく · Escで終了' : 'Drag to turn · scroll to travel · Esc to stop'))
      : (touch ? (ja ? 'タップして銀河を旅する' : 'Tap to travel the galaxy') : (ja ? 'ドラッグで回す · クリックしてスクロールで旅する' : 'Drag to turn · click, then scroll to travel'));
  };

  const st = { yaw: 0.7, pitch: 0.55, dist: 1.5, tx: 0, ty: 0, tz: 0 };
  const goal = { ...st };
  let first = true, active = false, dirty = true, w = 1, h = 1, dpr = 1, last = 0, idle = 0, cam;
  const resize = () => {
    dpr = Math.min(devicePixelRatio || 1, small ? 1.25 : 1.5);
    w = box.clientWidth; h = box.clientHeight;
    cv.width = Math.round(w * dpr); cv.height = Math.round(h * dpr); gl.viewport(0, 0, cv.width, cv.height); dirty = true;
    if (first) { first = false; if (w / h < 1) st.dist = goal.dist = Math.min(2.6, 1.5 / Math.max(0.55, w / h) * 0.75); }
  };
  const draw = () => {
    cam = camera(st.yaw, st.pitch, st.dist, st.tx, st.ty, st.tz, w / h);
    gl.clearColor(0, 0, 0, 1); gl.clear(gl.COLOR_BUFFER_BIT);
    gl.uniformMatrix4fv(U.V, false, cam.V); gl.uniformMatrix4fv(U.P, false, cam.P);
    gl.uniform1f(U.proj, cv.height / 2 * cam.t); gl.uniform1f(U.dpr, dpr);
    for (const q of PASSES) {
      if (q.mode === 1) gl.blendFunc(gl.ZERO, gl.ONE_MINUS_SRC_ALPHA); else gl.blendFunc(gl.ONE, gl.ONE);
      gl.uniform1i(U.mode, q.mode); gl.uniform1f(U.soft, q.soft); gl.uniform1f(U.expo, q.expo); gl.uniform1f(U.maxPx, q.maxPx); gl.uniform1f(U.minPx, q.minPx);
      gl.bindVertexArray(vaos[q.key].vao); gl.drawArrays(gl.POINTS, 0, vaos[q.key].n);
    }
  };
  let raf = 0, seen = false;
  const loop = now => {
    raf = 0;
    const dt = Math.min(0.05, last ? (now - last) / 1000 : 0.016); last = now;
    if (!still && !drag && (idle += dt) > 1.5) goal.yaw += dt * 0.035;
    const k = 1 - Math.exp(-dt * 6);
    for (const key of ['yaw', 'pitch', 'dist', 'tx', 'ty', 'tz']) {
      const d = goal[key] - st[key];
      if (Math.abs(d) > 1e-5) { st[key] += still ? d : d * k; dirty = true; }
    }
    if (dirty) { draw(); dirty = false; }
    if (seen && !document.hidden && (!still || moving())) raf = requestAnimationFrame(loop);
  };
  const moving = () => ['yaw', 'pitch', 'dist', 'tx', 'ty', 'tz'].some(k => Math.abs(goal[k] - st[k]) > 1e-4);
  const kick = () => { if (seen && !raf) { last = 0; raf = requestAnimationFrame(loop); } };

  // a ray through the screen point, met with the galaxy's plane (y = 0)
  const hit = (cx, cy) => {
    const rect = cv.getBoundingClientRect();
    const nx = ((cx - rect.left) / rect.width) * 2 - 1, ny = 1 - ((cy - rect.top) / rect.height) * 2;
    const c = cam || camera(st.yaw, st.pitch, st.dist, st.tx, st.ty, st.tz, w / h);
    const a = w / h, dx = c.f[0] + (nx * a / c.t) * c.s[0] + (ny / c.t) * c.u[0], dy = c.f[1] + (nx * a / c.t) * c.s[1] + (ny / c.t) * c.u[1], dz = c.f[2] + (nx * a / c.t) * c.s[2] + (ny / c.t) * c.u[2];
    if (Math.abs(dy) < 1e-4) return null;
    const t = -c.eye[1] / dy; if (t <= 0) return null;
    return [c.eye[0] + dx * t, 0, c.eye[2] + dz * t];
  };
  const zoom = (factor, cx, cy) => {
    const nd = Math.min(4.5, Math.max(0.06, goal.dist * factor));
    const p = factor < 1 && cx != null ? hit(cx, cy) : null;
    if (p) {
      const m = 1 - nd / goal.dist;
      goal.tx += (p[0] - goal.tx) * m; goal.tz += (p[2] - goal.tz) * m;
      const rr = Math.hypot(goal.tx, goal.tz); if (rr > 1.2) { goal.tx *= 1.2 / rr; goal.tz *= 1.2 / rr; }
    } else if (factor > 1) { const m = Math.min(1, (nd - goal.dist) / 3); goal.tx *= 1 - m; goal.tz *= 1 - m; }
    goal.dist = nd; idle = 0; kick();
  };
  const setActive = v => { active = v; box.classList.toggle('exploring', v); cv.style.touchAction = v ? 'none' : 'pan-y'; say(); };

  let drag = null, pinch = null;
  const pts = new Map();
  cv.style.touchAction = 'pan-y';
  cv.addEventListener('pointerdown', e => {
    if (e.pointerType !== 'mouse' && !active) return;
    pts.set(e.pointerId, [e.clientX, e.clientY]);
    if (pts.size === 1) { drag = { x: e.clientX, y: e.clientY, moved: 0 }; cv.setPointerCapture(e.pointerId); }
    if (pts.size === 2) { const [a, b] = [...pts.values()]; pinch = Math.hypot(a[0] - b[0], a[1] - b[1]); drag = null; }
  });
  cv.addEventListener('pointermove', e => {
    if (!pts.has(e.pointerId)) return;
    pts.set(e.pointerId, [e.clientX, e.clientY]);
    if (pinch && pts.size === 2) {
      const [a, b] = [...pts.values()], d = Math.hypot(a[0] - b[0], a[1] - b[1]);
      zoom(pinch / d, (a[0] + b[0]) / 2, (a[1] + b[1]) / 2); pinch = d; return;
    }
    if (!drag) return;
    const dx = e.clientX - drag.x, dy = e.clientY - drag.y; drag.x = e.clientX; drag.y = e.clientY; drag.moved += Math.abs(dx) + Math.abs(dy);
    goal.yaw -= dx * 0.005; goal.pitch = Math.max(-1.45, Math.min(1.45, goal.pitch + dy * 0.004)); idle = 0; kick();
  });
  const up = e => {
    pts.delete(e.pointerId); if (pts.size < 2) pinch = null;
    if (drag && drag.moved < 6 && e.pointerType === 'mouse' && !active) setActive(true);
    if (pts.size === 0) drag = null;
  };
  cv.addEventListener('pointerup', up); cv.addEventListener('pointercancel', up);
  cv.addEventListener('click', e => { if (e.pointerType !== 'mouse' && !active) setActive(true); });
  cv.addEventListener('wheel', e => { if (!active) return; e.preventDefault(); zoom(Math.exp(e.deltaY * 0.0012), e.clientX, e.clientY); }, { passive: false });
  cv.addEventListener('dblclick', e => { if (active) zoom(0.55, e.clientX, e.clientY); });
  box.addEventListener('pointerleave', e => { if (e.pointerType === 'mouse' && active) setActive(false); });
  addEventListener('keydown', e => { if (e.key === 'Escape' && active) setActive(false); });
  close.addEventListener('click', () => setActive(false));

  new IntersectionObserver(es => { seen = es[0].isIntersecting; if (!seen && active) setActive(false); kick(); }).observe(box);
  document.addEventListener('visibilitychange', kick);
  new ResizeObserver(() => { resize(); draw(); }).observe(box);
  resize(); say(); draw(); box.classList.add('on');
  return { draw };
}
