/* A spiral galaxy seen from inside: you stand among its stars, the Milky Way
   band wraps the sky, and moving forward makes the nearby stars drift past.
   WebGL2 points, a fixed seed, no libraries. */

export const VS = `#version 300 es
precision highp float;
in vec3 p; in float s; in vec4 c;
uniform mat4 V, P; uniform vec3 cam; uniform vec2 nearF;
uniform vec2 wrap; uniform float proj, dpr, expo, maxPx, minPx;
out vec4 vc;
void main(){
  vec3 w = p; float fade = 1.0;
  if (s < 0.0) w = cam + p;
  else if (wrap.x > 0.0) {
    vec3 d = p - cam;
    d.xz = mod(d.xz + 0.5 * wrap.x, wrap.x) - 0.5 * wrap.x;
    if (wrap.y > 0.0) d.y = mod(d.y + 0.5 * wrap.y, wrap.y) - 0.5 * wrap.y;
    w = cam + d;
    float r = wrap.y > 0.0 ? length(d) : length(d.xz);
    fade = 1.0 - smoothstep(0.3 * wrap.x, 0.5 * wrap.x, r);
  }
  vec4 v = V * vec4(w, 1.0); gl_Position = P * v;
  float z = max(-v.z, 1e-5);
  float want = s > 0.0 ? s * proj / z : -s * dpr;
  float px = clamp(want, minPx * dpr, maxPx * dpr);
  float a = c.a * expo * fade * min(1.0, want / px);
  a *= smoothstep(nearF.x, nearF.y, z);
  if (maxPx > 100.0) { float q = want / (dpr * 170.0); a /= 1.0 + q * q; }
  if (maxPx > 100.0 && want > maxPx * dpr * 1.6) a = 0.0;   // a sprite far larger than the cap is faint anyway: skip it
  gl_PointSize = a < 1e-4 ? 0.0 : px; vc = vec4(c.rgb, a);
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
  const clumps = []; for (let k = 0; k < 900; k++) { const rad = diskR(); if (rad < 0.15) { k--; continue; } clumps.push([rad, armAngle(rad, arm()) + g() * 0.12, g() * 0.009, 0.3 + r()]); }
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
  const NG = n < 80000 ? 5000 : 9000, gk = 9000 / NG;   // fewer, brighter clouds on small screens
  for (let i = 0; i < NG; i++) {
    let x, y, z, col; const bul = r() < 0.10;
    if (bul) { const R = 0.075; x = g() * R; y = g() * R * 0.6; z = g() * R; col = mix(COL.M, COL.K, r()); }
    else {
      const rad = diskR(), th = r() < 0.75 ? armAngle(rad, arm()) + g() * (0.22 + 0.1 * rad) : r() * Math.PI * 2;
      x = Math.cos(th) * rad; z = Math.sin(th) * rad; y = g() * 0.022 * (1 + rad);
      col = rad < 0.3 ? mix(COL.K, COL.F, rad / 0.3) : mix(COL.F, COL.B, Math.min(1, (rad - 0.3) / 0.6) * 0.6);
    }
    const hr = Math.hypot(x, z), u = Math.min(1, Math.max(0, (hr - 0.05) / 0.4)), near = bul ? 0.9 : 0.08 + 0.92 * u * u * (3 - 2 * u); push(glow, x, y, z, 0.06 + r() * 0.08, col, (0.006 + 0.008 * r()) * near * gk);
  }
  // dust lanes on the inner (leading) edge of each arm
  for (let i = 0; i < Math.round(n * 0.20); i++) {
    const c = clumps[Math.floor(r() * clumps.length)], rad = Math.abs(c[0] + g() * 0.05), th = c[1] - 0.14 + g() * 0.10;
    const x = Math.cos(th) * rad, z = Math.sin(th) * rad, fade = Math.min(1, Math.max(0, (rad - 0.12) / 0.15));
    push(dust, x, c[2] + g() * 0.005, z, 0.012 + r() * 0.03, [0, 0, 0], (0.02 + 0.05 * r() * r()) * fade * c[3]);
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


/* the stars around you: a box of stars that repeats in every direction, so there is always a near field to fly through */
export const WRAP = 0.12;
export function buildLocal(n = 24000, seed = 11) {
  const { r } = rng(seed), out = [];
  for (let i = 0; i < n; i++) {
    const t = r(), col = t < 0.03 ? COL.B : t < 0.10 ? COL.A : t < 0.30 ? COL.F : t < 0.52 ? COL.G : t < 0.80 ? COL.K : COL.M;
    const lum = r(), big = lum > 0.985 ? 3.2 : lum > 0.9 ? 1.7 : 1;
    out.push(r() * WRAP, r() * WRAP, r() * WRAP, 0.00009 * big * (0.6 + r() * 0.8), col[0], col[1], col[2], (0.55 + 0.9 * r() * r()) * (t < 0.1 ? 1.4 : 1));
  }
  return new Float32Array(out);
}

/* the disk around you: stars, soft light and dust in a slab that repeats sideways,
   so the band of the galaxy runs all the way round the sky wherever you go */
export const BAND = 0.6;
export function buildBand(n = 40000, seed = 23) {
  const { r, g } = rng(seed), stars = [], glow = [], dust = [];
  const mix = (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];
  for (let i = 0; i < n; i++) {
    const t = r(), col = t < 0.08 ? COL.B : t < 0.2 ? COL.A : t < 0.45 ? COL.F : t < 0.7 ? COL.G : COL.K;
    stars.push(r() * BAND, g() * 0.016, r() * BAND, 0.0005 + r() * 0.0007, col[0], col[1], col[2], 0.35 + 0.8 * r() * r());
  }
  const NB = n < 30000 ? 2000 : 3500, bk = 3500 / NB;
  for (let i = 0; i < NB; i++) {
    const col = mix(COL.F, r() < 0.5 ? COL.K : COL.A, r() * 0.6);
    glow.push(r() * BAND, g() * 0.013, r() * BAND, 0.03 + r() * 0.05, col[0], col[1], col[2], (0.012 + 0.02 * r()) * bk);
  }
  const patches = Array.from({ length: 160 }, () => [r() * BAND, g() * 0.006, r() * BAND, 0.01 + r() * 0.03, 0.4 + r()]);
  for (let i = 0; i < Math.round(n * 0.12); i++) {
    const c = patches[Math.floor(r() * patches.length)];
    dust.push(c[0] + g() * c[3], c[1] + g() * 0.004, c[2] + g() * c[3], 0.006 + r() * 0.016, 0, 0, 0, (0.03 + 0.06 * r() * r()) * c[4]);
  }
  const f = a => new Float32Array(a);
  return { bandStars: f(stars), bandGlow: f(glow), bandDust: f(dust) };
}
export function bandDensity(x, y, z) { return Math.min(1, Math.exp(-(Math.hypot(x, z) - 0.75) / 0.45)); }
/* the galaxy's own dust lanes stack up when you look along the plane from inside it, so they are lighter there */
export function dustDensity(x, y, z) { return 0.4 + 0.6 * Math.min(1, Math.abs(y) / 0.08); }

/* how thick the near field is where you are: full in the disk, thinning above it and far out */
export function localDensity(x, y, z) {
  const rad = Math.hypot(x, z), hgt = 0.02 + 0.02 * rad;
  return Math.exp(-(y * y) / (2 * hgt * hgt)) * Math.min(1, Math.exp(-(rad - 0.7) / 0.5)) * 0.9 + 0.06;
}

/* draw settings shared with the offline renderer */
export const PASSES = [
  { key: 'far', mode: 0, soft: 3.0, minPx: 1.0, maxPx: 2.4, near: [0, 0], wrap: [0, 0] },
  { key: 'glow', mode: 0, soft: 2.0, minPx: 2.0, maxPx: 900, near: [0.02, 0.1], wrap: [0, 0] },
  { key: 'bandGlow', mode: 0, soft: 2.0, minPx: 2.0, maxPx: 900, near: [0.01, 0.05], wrap: [BAND, 0], dens: 'band' },
  { key: 'stars', mode: 0, soft: 3.5, minPx: 1.0, maxPx: 3.2, near: [0.002, 0.012], wrap: [0, 0] },
  { key: 'bandStars', mode: 0, soft: 3.4, minPx: 1.0, maxPx: 3.0, near: [0.002, 0.008], wrap: [BAND, 0], dens: 'band' },
  { key: 'local', mode: 0, soft: 3.2, minPx: 1.0, maxPx: 4.5, near: [0.0006, 0.002], wrap: [WRAP, WRAP], dens: 'local' },
  { key: 'dust', mode: 1, soft: 1.6, minPx: 1.5, maxPx: 900, near: [0.01, 0.06], wrap: [0, 0], dens: 'dust' },
  { key: 'bandDust', mode: 1, soft: 1.6, minPx: 1.5, maxPx: 900, near: [0.006, 0.03], wrap: [BAND, 0], dens: 'band' }
];

/* the head is tilted a little, so the band of the galaxy crosses the view on a slant */
export const ROLL = -0.32;

/* a camera that stands at pos and looks along yaw / pitch */
export function look(pos, yaw, pitch, aspect, fov = 1.15, roll = aspect < 1 ? ROLL * 3.2 : ROLL) {
  const cp = Math.cos(pitch), fx = cp * Math.sin(yaw), fy = Math.sin(pitch), fz = -cp * Math.cos(yaw);
  let sx = -fz, sy = 0, sz = fx; const sl = Math.hypot(sx, sz) || 1; sx /= sl; sz /= sl;
  let ux = sy * fz - sz * fy, uy = sz * fx - sx * fz, uz = sx * fy - sy * fx;
  { const cr = Math.cos(roll), sr = Math.sin(roll), a = [sx, sy, sz], b = [ux, uy, uz];
    [sx, sy, sz] = a.map((v, i) => v * cr + b[i] * sr); [ux, uy, uz] = b.map((v, i) => v * cr - a[i] * sr); }
  const [ex, ey, ez] = pos;
  const V = new Float32Array([sx, ux, -fx, 0, sy, uy, -fy, 0, sz, uz, -fz, 0,
    -(sx * ex + sy * ey + sz * ez), -(ux * ex + uy * ey + uz * ez), fx * ex + fy * ey + fz * ez, 1]);
  const vf = aspect < 1 ? 2 * Math.atan(Math.tan(fov / 2) / Math.max(0.5, aspect) * 0.8) : fov;
  const near = 0.0003, far = 200, t = 1 / Math.tan(vf / 2);
  const P = new Float32Array([t / aspect, 0, 0, 0, 0, t, 0, 0, 0, 0, (far + near) / (near - far), -1, 0, 0, 2 * far * near / (near - far), 0]);
  return { V, P, t, f: [fx, fy, fz], s: [sx, sy, sz], u: [ux, uy, uz] };
}

/* where you begin: in the disk, between two arms, looking toward the glow of the centre */
export const HOME = { pos: [0.5, 0.003, 0.34], yaw: 0, pitch: -0.04 };
HOME.yaw = Math.atan2(-HOME.pos[0], HOME.pos[2]) + 0.35;

export function start(box, { still = false } = {}) {
  const cv = document.createElement('canvas');
  const gl = cv.getContext('webgl2', { antialias: false, alpha: false, powerPreference: 'low-power' });
  if (!gl) throw new Error('no webgl2');
  box.appendChild(cv);
  const small = matchMedia('(max-width: 760px)').matches || (navigator.hardwareConcurrency || 8) <= 4;
  const low = !!globalThis.LOWPOWER;   // a weak phone: fewer stars and a lower resolution, the same view
  const G = build(low ? 25000 : small ? 40000 : 110000);
  G.local = buildLocal(low ? 5000 : small ? 7000 : 24000); Object.assign(G, buildBand(low ? 9000 : small ? 13000 : 40000));
  const sh = (t, src) => { const s = gl.createShader(t); gl.shaderSource(s, src); gl.compileShader(s); if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(s)); return s; };
  const prog = gl.createProgram(); gl.attachShader(prog, sh(gl.VERTEX_SHADER, VS)); gl.attachShader(prog, sh(gl.FRAGMENT_SHADER, FS)); gl.linkProgram(prog);
  if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(prog));
  gl.useProgram(prog);
  const U = {}; ['V', 'P', 'cam', 'nearF', 'proj', 'dpr', 'expo', 'maxPx', 'minPx', 'wrap', 'mode', 'soft'].forEach(k => U[k] = gl.getUniformLocation(prog, k));
  const L = { p: gl.getAttribLocation(prog, 'p'), s: gl.getAttribLocation(prog, 's'), c: gl.getAttribLocation(prog, 'c') };
  const vaos = {};
  for (const k of Object.keys(G)) {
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
  const full = document.createElement('button'); full.type = 'button'; full.className = 'gx-full'; full.textContent = ja ? '全画面' : 'Full screen';
  const ctl = document.createElement('div'); ctl.className = 'gx-ctl';
  const mk = (label, title) => { const x = document.createElement('button'); x.type = 'button'; x.textContent = label; x.title = title; x.setAttribute('aria-label', title); ctl.append(x); return x; };
  const bIn = mk('+', ja ? '奥へ進む' : 'Fly in'), bOut = mk('−', ja ? '手前へ引く' : 'Pull back'), bHome = mk('⟲', ja ? '最初の位置へ' : 'Back to the start');
  box.append(hint, ctl);
  if (document.fullscreenEnabled && box.requestFullscreen) box.append(full);
  const say = () => {
    hint.textContent = touch
      ? (ja ? '横になぞって見回す · ピンチで奥へ／手前へ · ダブルタップで奥へ' : 'Swipe sideways to look · pinch to go in or out · double-tap to fly in')
      : (ja ? 'ドラッグで見回す · ダブルクリックかピンチで奥へ · Shift+ダブルクリックで引く' : 'Drag to look · double-click or pinch to fly in · Shift+double-click to pull back');
  };

  const st = { pos: [...HOME.pos], yaw: HOME.yaw, pitch: HOME.pitch, vel: 0 };
  const goal = { yaw: st.yaw, pitch: st.pitch };
  const DRIFT = 0.004;
  let rs = 1, fAcc = 0, fN = 0, lastDraw = 0, homing = false, dirty = true, w = 1, h = 1, dpr = 1, last = 0, idle = 9, push = 0;
  const resize = () => {
    dpr = Math.min(devicePixelRatio || 1, small ? (low ? 0.8 : 1) : 1.5) * rs;
    w = box.clientWidth; h = box.clientHeight;
    cv.width = Math.round(w * dpr); cv.height = Math.round(h * dpr); gl.viewport(0, 0, cv.width, cv.height); dirty = true;
  };
  const draw = () => {
    const c = look(st.pos, st.yaw, st.pitch, w / h);
    gl.clearColor(0, 0, 0, 1); gl.clear(gl.COLOR_BUFFER_BIT);
    gl.uniformMatrix4fv(U.V, false, c.V); gl.uniformMatrix4fv(U.P, false, c.P);
    gl.uniform3f(U.cam, st.pos[0], st.pos[1], st.pos[2]);
    gl.uniform1f(U.proj, cv.height / 2 * c.t); gl.uniform1f(U.dpr, dpr);
    const D = { local: localDensity(...st.pos), band: bandDensity(...st.pos), dust: dustDensity(...st.pos) };
    for (const q of PASSES) {
      if (q.mode === 1) gl.blendFunc(gl.ZERO, gl.ONE_MINUS_SRC_ALPHA); else gl.blendFunc(gl.ONE, gl.ONE);
      gl.uniform1i(U.mode, q.mode); gl.uniform1f(U.soft, q.soft); gl.uniform1f(U.expo, q.dens ? D[q.dens] : 1);
      gl.uniform1f(U.maxPx, small && q.maxPx > 100 ? 320 : q.maxPx); gl.uniform1f(U.minPx, q.minPx); gl.uniform2f(U.wrap, q.wrap[0], q.wrap[1]); gl.uniform2f(U.nearF, q.near[0], q.near[1]);
      gl.bindVertexArray(vaos[q.key].vao); gl.drawArrays(gl.POINTS, 0, vaos[q.key].n);
    }
  };
  let raf = 0, seen = false;
  const loop = now => {
    raf = 0;
    const dt = Math.min(0.05, last ? (now - last) / 1000 : 0.016); last = now;
    idle += dt;
    const k = 1 - Math.exp(-dt * 4);
    if (!still && !drag && idle > 2) goal.yaw += dt * 0.006;
    for (const key of ['yaw', 'pitch']) { const d = goal[key] - st[key]; if (Math.abs(d) > 1e-5) { st[key] += d * k; dirty = true; } }
    if (homing) {
      const m = 1 - Math.exp(-dt * 2.2), p0 = st.pos; let far = 0;
      for (let i = 0; i < 3; i++) { p0[i] += (HOME.pos[i] - p0[i]) * m; far += Math.abs(HOME.pos[i] - p0[i]); }
      st.vel = 0; push = 0; dirty = true; if (far < 1e-4) homing = false;
    }
    // speed: what the visitor asked for, easing back to a slow drift
    const base = still ? 0 : DRIFT;
    st.vel += push; push = 0;
    st.vel = Math.max(-0.35, Math.min(0.35, st.vel));
    st.vel += (base - st.vel) * (1 - Math.exp(-dt * 0.9));
    const p = st.pos;
    if (Math.abs(st.vel) > 1e-5) {
      const c = Math.cos(st.pitch);
      p[0] += c * Math.sin(st.yaw) * st.vel * dt; p[1] += Math.sin(st.pitch) * st.vel * dt; p[2] += -c * Math.cos(st.yaw) * st.vel * dt;
      // pulling back also rises a little above the disk, so the spiral opens out below
      if (st.vel < -0.02) p[1] += -st.vel * dt * 0.45 * (p[1] < -0.01 ? -1 : 1);
      dirty = true;
    }
    // never lost: past the edge of the galaxy you drift back toward it
    const rr = Math.hypot(p[0], p[2]);
    if (rr > 1.7) { const m = Math.min(1, dt * 0.6 * (rr - 1.7)); p[0] -= p[0] / rr * m; p[2] -= p[2] / rr * m; dirty = true; }
    if (Math.abs(p[1]) > 0.7) { p[1] -= Math.sign(p[1]) * Math.min(Math.abs(p[1]) - 0.7, dt * 0.3); dirty = true; }
    if (rr > 2.3) { p[0] *= 2.3 / rr; p[2] *= 2.3 / rr; }
    p[1] = Math.max(-1, Math.min(1, p[1]));
    // phones: at most ~30 frames a second, and a lower resolution if the frames come slowly
    if (dirty && (!small || now - lastDraw > 30)) {
      if (lastDraw && now - lastDraw < 250) {
        fAcc += now - lastDraw; fN++;
        if (fN >= 20) {
          const avg = fAcc / fN; fAcc = fN = 0;
          const want = small ? 45 : 24;
          if (avg > want && rs > 0.55) { rs = Math.max(0.55, rs * 0.85); resize(); }
          else if (avg < want * 0.6 && rs < 1) { rs = Math.min(1, rs / 0.85); resize(); }
        }
      }
      lastDraw = now; draw(); dirty = false;
    }
    const busy = !still || Math.abs(st.vel) > 1e-4 || Math.abs(goal.yaw - st.yaw) > 1e-4 || Math.abs(goal.pitch - st.pitch) > 1e-4 || rr > 1.7 || Math.abs(p[1]) > 0.7 || homing || dirty;
    if (seen && !document.hidden && busy) raf = requestAnimationFrame(loop);
  };
  const kick = () => { if (seen && !raf) { last = 0; raf = requestAnimationFrame(loop); } };
  const travel = v => { homing = false; if (v * st.vel < 0) st.vel = 0; push += v; idle = 0; kick(); };
  // the direction through a point on the screen
  const ray = (cx, cy) => {
    const rect = cv.getBoundingClientRect(), a = w / h, c = look(st.pos, st.yaw, st.pitch, a);
    const nx = ((cx - rect.left) / rect.width) * 2 - 1, ny = 1 - ((cy - rect.top) / rect.height) * 2;
    const d = [0, 1, 2].map(i => c.f[i] + (nx * a / c.t) * c.s[i] + (ny / c.t) * c.u[i]);
    const l = Math.hypot(...d); return d.map(v => v / l);
  };
  const unwrap = (target, from) => from + Math.atan2(Math.sin(target - from), Math.cos(target - from));
  // fly in: turn toward the point and go; fly out: back away, rising and turning toward the centre
  const fly = (cx, cy, out) => {
    if (out) {
      const p = st.pos, toC = [-p[0], -p[1], -p[2]], l = Math.hypot(...toC) || 1;
      goal.yaw = unwrap(Math.atan2(toC[0] / l, -toC[2] / l), goal.yaw);
      goal.pitch = Math.asin(Math.max(-1, Math.min(1, toC[1] / l)));
      travel(-0.22);
    } else {
      const d = ray(cx, cy);
      goal.yaw = unwrap(Math.atan2(d[0], -d[2]), goal.yaw); goal.pitch = Math.asin(Math.max(-1, Math.min(1, d[1])));
      travel(0.2);
    }
  };

  let drag = null, pinch = null, lastTap = null, gScale = 1;
  const pts = new Map();
  // one finger: vertical swipes stay with the page; sideways swipes look around
  cv.style.touchAction = 'pan-y';
  const fovPerPx = () => 1.15 / Math.max(240, h);
  // a trackpad pinch arrives as a wheel event with ctrlKey; a plain wheel or two-finger scroll is left to the page
  cv.addEventListener('wheel', e => {
    const fs = document.fullscreenElement === box;
    if (!e.ctrlKey && !fs) return;
    e.preventDefault(); if (gesturing) return; travel(-e.deltaY * (e.ctrlKey ? 0.004 : 0.00035));
  }, { passive: false });
  // Safari's own pinch events
  let gesturing = false;
  cv.addEventListener('gesturestart', e => { e.preventDefault(); gesturing = true; gScale = e.scale || 1; }, { passive: false });
  cv.addEventListener('gestureend', () => { gesturing = false; });
  cv.addEventListener('gesturechange', e => { e.preventDefault(); const s = e.scale || 1; travel((s - gScale) * 0.35); gScale = s; }, { passive: false });
  cv.addEventListener('touchstart', e => { if (e.touches.length > 1) e.preventDefault(); }, { passive: false });
  cv.addEventListener('touchmove', e => { if (e.touches.length > 1) e.preventDefault(); }, { passive: false });
  cv.addEventListener('pointerdown', e => {
    pts.set(e.pointerId, [e.clientX, e.clientY]);
    if (pts.size === 1) { drag = { x: e.clientX, y: e.clientY, moved: 0 }; if (e.pointerType === 'mouse') try { cv.setPointerCapture(e.pointerId); } catch (_) {} }
    if (pts.size === 2) { const [a, b] = [...pts.values()]; pinch = Math.hypot(a[0] - b[0], a[1] - b[1]); drag = null; }
  });
  cv.addEventListener('pointermove', e => {
    if (!pts.has(e.pointerId)) return;
    pts.set(e.pointerId, [e.clientX, e.clientY]);
    if (pinch && pts.size === 2) {
      const [a, b] = [...pts.values()], d = Math.hypot(a[0] - b[0], a[1] - b[1]);
      travel((d - pinch) * 0.0016); pinch = d; return;
    }
    if (!drag) return;
    const dx = e.clientX - drag.x, dy = e.clientY - drag.y; drag.x = e.clientX; drag.y = e.clientY; drag.moved += Math.abs(dx) + Math.abs(dy);
    const f = fovPerPx();
    homing = false; goal.yaw -= dx * f; goal.pitch = Math.max(-1.5, Math.min(1.5, goal.pitch + dy * f)); idle = 0; kick();
  });
  const up = e => {
    const had = pts.has(e.pointerId); pts.delete(e.pointerId); if (pts.size < 2) pinch = null;
    if (had && e.type === 'pointerup' && pts.size === 0 && e.pointerType !== 'mouse' && (!drag || drag.moved < 8)) {
      // a second tap close in time and place flies there
      if (lastTap && e.timeStamp - lastTap.t < 320 && Math.hypot(e.clientX - lastTap.x, e.clientY - lastTap.y) < 40) { fly(e.clientX, e.clientY, false); lastTap = null; }
      else lastTap = { t: e.timeStamp, x: e.clientX, y: e.clientY };
    }
    if (pts.size === 0) drag = null;
  };
  cv.addEventListener('pointerup', up); cv.addEventListener('pointercancel', up);
  cv.addEventListener('dblclick', e => { e.preventDefault(); fly(e.clientX, e.clientY, e.shiftKey || e.altKey); });
  bIn.addEventListener('click', () => travel(0.2));
  bOut.addEventListener('click', () => fly(0, 0, true));
  bHome.addEventListener('click', () => { st.vel = 0; push = 0; goal.yaw = unwrap(HOME.yaw, goal.yaw); goal.pitch = HOME.pitch; homing = true; idle = 0; kick(); });
  addEventListener('keydown', e => { if (e.key === 'Escape' && document.fullscreenElement === box) document.exitFullscreen(); });
  full.addEventListener('click', () => {
    if (document.fullscreenElement) document.exitFullscreen();
    else box.requestFullscreen().catch(() => {});
  });
  document.addEventListener('fullscreenchange', () => {
    const on = document.fullscreenElement === box;
    full.textContent = on ? (ja ? '全画面を閉じる' : 'Exit full screen') : (ja ? '全画面' : 'Full screen');
  });

  new IntersectionObserver(es => { seen = es[0].isIntersecting; kick(); }).observe(box);
  document.addEventListener('visibilitychange', kick);
  new ResizeObserver(() => { resize(); draw(); }).observe(box);
  resize(); say(); draw(); box.classList.add('on');
  return { draw };
}
