/* The stage: one canvas that runs Yohei's own shaders exactly as posted (code and
   twigl environment from shader.js), shown in a fixed 16:9 screen (.screen) like the
   videos he posts. The page moves the one canvas into whichever screen is in view.

   Stage.mount(el)     put the canvas (and its soft glow) into a .screen element
   Stage.set('sky')    switch the piece (a short fade between them)
   Stage.veil(v)       0 = shown, 1 = gone (and not rendering, so it costs nothing)

   Resolution: always 16:9. The drawing buffer is the screen's CSS width x the pixel
   ratio (up to 3), within 1920x1080 on a computer and 1280x720 on a phone. It is lowered only
   when measured frames are slower than ~28 fps on average, never below 0.75 of that.
   With reduced motion, Save-Data, or no WebGL2, nothing runs. */
(() => {
  const root = document.documentElement;
  const W = window.SHADER_WORKS || {}, wrap = window.SHADER_WRAP;
  const canvas = document.getElementById('stage');
  const veilEl = document.querySelector('.veil');
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const saveData = navigator.connection && navigator.connection.saveData;
  let paused = false;
  try { paused = localStorage.getItem('motion') === 'off'; } catch {}

  let lastO = null, amb = null;
  let dim = false; // behind text (a heavy veil) the piece runs at a lower frame rate to save battery
  let hidden = false; // fully veiled: stop drawing
  const api = { key: null, ok: false, set() {}, paused: () => paused,
    pause(v) { paused = v; root.classList.toggle('motion-off', v); try { localStorage.setItem('motion', v ? 'off' : 'on'); } catch {} },
    veil(v) {
      v = +v; if (veilEl) veilEl.style.opacity = 0;
      const o = String(Math.round(Math.max(0, 1 - v) * 1000) / 1000);   // desktop 2026-12-21: set on the picture only, and only when it changes
      if (o !== lastO) { lastO = o; for (const el of [canvas, amb]) if (el) el.style.setProperty('--o', o); }
      const was = hidden; hidden = v >= 0.98; dim = false;
      if (was && !hidden && api.kick) api.kick();
    } };
  window.Stage = api;
  const gl = (!reduce && !saveData && !window.LOWPOWER && canvas && wrap) ? canvas.getContext('webgl2', { antialias: false, alpha: true, premultipliedAlpha: true, powerPreference: 'high-performance' }) : null;
  if (!gl) { root.classList.add('stage-off'); root.classList.toggle('motion-off', paused); return; }

  const VERT = '#version 300 es\nin vec2 a;void main(){gl_Position=vec4(a,0,1);}';
  const buf = gl.createBuffer();
  gl.bindBuffer(gl.ARRAY_BUFFER, buf);
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
  const sh = (type, src) => { const s = gl.createShader(type); gl.shaderSource(s, src); gl.compileShader(s); return s; };
  const vs = sh(gl.VERTEX_SHADER, VERT);
  const progs = {};
  function prog(key) {
    if (progs[key] !== undefined) return progs[key];
    const w = W[key]; if (!w) return (progs[key] = null);
    const p = gl.createProgram();
    // the background projection fades out toward its edges and is a touch less saturated. That used
    // to be a CSS mask, filter and transform on the canvas's box, and browsers (Safari above all)
    // composite such a box at a lower resolution, which made the faint projection look coarse.
    // It is now done here, in the same pass, so the canvas is shown pixel for pixel.
    const src = wrap(w.code).replace('out vec4 outColor;', 'uniform vec2 zzVg;\nout vec4 outColor;')
      .replace('outColor=vec4(o.rgb,1);', 'vec3 zzC=clamp(o.rgb,0.,1.);float zzK=1.;'
        + 'if(zzVg.x>.5){vec2 zzQ=gl_FragCoord.xy/r*2.-1.;zzK=1.-smoothstep(.6,1.,length(zzQ));zzC=mix(vec3(dot(zzC,vec3(.299,.587,.114))),zzC,zzVg.y);}'
        + 'outColor=vec4(zzC*zzK,zzK);');
    gl.attachShader(p, vs); gl.attachShader(p, sh(gl.FRAGMENT_SHADER, src));
    gl.bindAttribLocation(p, 0, 'a'); gl.linkProgram(p);
    if (!gl.getProgramParameter(p, gl.LINK_STATUS)) { console.warn('stage: could not compile', key); return (progs[key] = null); }
    return (progs[key] = { p, r: gl.getUniformLocation(p, 'r'), t: gl.getUniformLocation(p, 't'), vg: gl.getUniformLocation(p, 'zzVg'), clock: 0 });
  }
  gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);

  const coarse = matchMedia('(pointer: coarse)').matches;
  const DPR = () => Math.min(window.devicePixelRatio || 1, 3);
  // phones and weak devices: a smaller drawing buffer, a lower floor, and at most ~30 frames a second (phones 2026-12-21)
  const small = coarse || matchMedia('(max-width: 760px)').matches;
  const BASE = small ? 720 : 1920;
  // a computer aims for a steady 60 fps: below ~45 fps the drawing buffer steps down (desktop 2026-12-21)
  const FLOOR = small ? 0.5 : 0.6, SLOW = small ? 45 : 22, FAST = small ? 28 : 18.5;   // ms per frame
  let scale = 1, cur = null, raf = 0, last = 0, acc = 0, n = 0, visible = !document.hidden;

  // each piece keeps the frame it was made in (most of the highlights are square); the screen
  // stays 16:9 and the picture sits centred in it, never stretched
  const AR = window.SHADER_AR || {};
  const ratio = k => AR[k] || 16 / 9;
  function place() {
    const box = canvas.parentElement; if (!box) return;
    const ar = ratio(api.key);
    box.dataset.ar = ar > 1.7 ? 'wide' : ar > 1.05 ? 'mid' : 'square';
    const bw = box.clientWidth, bh = box.clientHeight || bw * 9 / 16, cover = box.classList.contains('cover');
    let w = bw, h = bw / ar;
    if (cover ? h < bh : h > bh) { h = bh; w = bh * ar; }   // a background projection fills its box, a screen fits in it
    w = Math.round(w); h = Math.round(h);   // whole pixels, so the picture is never resampled by half a pixel
    canvas.style.width = w + 'px'; canvas.style.height = h + 'px';
    // the background projection's box can sit at a fractional position (92vw, 4vw...): shift the
    // canvas so its own edge lands on a whole device pixel
    let fx = 0, fy = 0;
    if (box.classList.contains('bg')) { const br = box.getBoundingClientRect(), d = DPR(); fx = Math.round(br.left * d) / d - br.left; fy = Math.round(br.top * d) / d - br.top; }
    canvas.style.left = (Math.round((bw - w) / 2) + fx) + 'px'; canvas.style.top = (Math.round((bh - h) / 2) + fy) + 'px';
  }
  function size() {
    place();
    const ar = ratio(api.key), css = canvas.clientWidth || 960;
    // same pixel budget as 1920x1080. The background projection used to run at a reduced size,
    // which looked coarse; it now gets the screen's full resolution (CSS size x DPR, DPR up to 3, within the budget)
    // like the other screens, and the frame-rate guard below still steps it down on a weak GPU
    // a computer: at most ~1.5M pixels a frame, pixel ratio 1 for the faint background projection and 1.5 for a screen (desktop 2026-12-21)
    const bgp = canvas.parentElement && canvas.parentElement.classList.contains('bg');
    const maxW = Math.min(Math.sqrt(BASE * BASE * 9 / 16 * ar), small ? 1e9 : Math.sqrt(1.5e6 * ar));
    const Wd = Math.max(160, Math.round(Math.min(maxW, css * (small ? DPR() : Math.min(DPR(), bgp ? 1 : 1.5))) * scale)), Hd = Math.round(Wd / ar);
    if (canvas.width !== Wd || canvas.height !== Hd) { canvas.width = Wd; canvas.height = Hd; gl.viewport(0, 0, Wd, Hd); }
  }
  // a soft glow around the screen: a 48x27 copy of the picture, blurred by CSS
  amb = document.createElement('canvas'); if (lastO !== null) amb.style.setProperty('--o', lastO);
  amb.width = 48; amb.height = 27; amb.className = 'amb'; amb.setAttribute('aria-hidden', 'true');
  const actx = amb.getContext('2d');
  let ambN = 0;
  api.mount = el => {
    if (!el || canvas.parentElement === el) return;
    el.append(amb, canvas); canvas.classList.add('mounted'); size(); kick();
  };
  let slowRun = 0;
  function adapt(dt) {
    // very slow frames (a weak GPU at full size): step down at once rather than wait for 30 of them
    if (dt > 120 && dt < 5000) { if (++slowRun >= 3 && scale > FLOOR) { scale = Math.max(FLOOR, scale * 0.8); slowRun = 0; } acc = n = 0; return; }
    slowRun = 0;
    if (dt > 400) { acc = n = 0; return; }
    acc += dt; n++;
    if (n < 30) return;
    const avg = acc / n; acc = n = 0;
    if (avg > SLOW && scale > FLOOR) scale = Math.max(FLOOR, scale * 0.9);
    else if (avg < FAST && scale < 1) scale = Math.min(1, scale / 0.9);
  }
  function frame(now) {
    raf = 0;
    if (!cur) return;
    if (hidden) { last = 0; return; }
    if (small && last && now - last < 30) { if (!paused && visible) raf = requestAnimationFrame(frame); return; }
    const dt = last ? now - last : 16; last = now;
    cur.clock += Math.min(dt, 100) / 1000;
    adapt(dt);
    size();
    gl.useProgram(cur.p);
    gl.uniform2f(cur.r, canvas.width, canvas.height); gl.uniform1f(cur.t, cur.clock);
    const bgp = canvas.parentElement && canvas.parentElement.classList.contains('bg');
    if (cur.vg) gl.uniform2f(cur.vg, bgp ? 1 : 0, bgp ? 0.9 : 1);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
    if (pending) { const k = pending; pending = null; swap(k); raf = requestAnimationFrame(frame); return; }
    if (actx && !bgp && (ambN++ % 20 === 0)) actx.drawImage(canvas, 0, 0, 48, 27);   // the glow changes slowly; the background projection shows none
    // live readout for the interface: the piece's own time uniform, resolution and frame rate
    frames++;
    if (now - statT > 500) {
      api.stats = { t: cur.clock, w: canvas.width, h: canvas.height, cssW: canvas.clientWidth, cssH: canvas.clientHeight,
        bufW: gl.drawingBufferWidth, bufH: gl.drawingBufferHeight, dpr: window.devicePixelRatio || 1, scale, fps: Math.round(frames * 1000 / (now - statT)) };
      frames = 0; statT = now;
      document.dispatchEvent(new CustomEvent('stage-stats', { detail: api.stats }));
    }
    if (!paused && visible) raf = requestAnimationFrame(frame);
  }
  let frames = 0, statT = 0;
  const kick = () => { if (!raf && cur && !hidden) { last = 0; raf = requestAnimationFrame(frame); } };
  api.kick = kick;

  // switching pieces is a cross-fade: the last frame of the old piece is copied to a
  // "ghost" canvas lying over the live one, which then dissolves while the new piece runs
  const ghost = document.createElement('canvas'); ghost.className = 'ghost'; ghost.setAttribute('aria-hidden', 'true');
  const gctx = ghost.getContext('2d');
  let pending = null, gt = 0;
  function swap(key) {
    const p = prog(key); if (!p) return;
    const live = cur && !hidden && canvas.parentElement && canvas.width > 0 && parseFloat(getComputedStyle(canvas).opacity) > 0.02;
    if (live) {
      ghost.width = canvas.width; ghost.height = canvas.height;
      try { gctx.drawImage(canvas, 0, 0); } catch {}
      for (const k of ['width', 'height', 'left', 'top']) ghost.style[k] = canvas.style[k];
      canvas.parentElement.insertBefore(ghost, canvas.nextSibling);
      ghost.style.transition = 'none'; ghost.style.opacity = getComputedStyle(canvas).opacity;
      clearTimeout(gt);
      requestAnimationFrame(() => { ghost.style.transition = 'opacity .45s ease'; ghost.style.opacity = '0'; });
      gt = setTimeout(() => ghost.remove(), 600);
    }
    api.key = key; cur = p; size();
    document.dispatchEvent(new CustomEvent('stage', { detail: key }));
  }
  api.set = key => {
    if (key === api.key || key === pending) return;
    if (!prog(key)) return;
    if (!cur || hidden || paused) { swap(key); kick(); if (paused) requestAnimationFrame(() => frame(performance.now())); return; }
    pending = key; kick();   // swapped right after the next frame of the old piece is drawn
  };
  api.pause = v => {
    paused = v; root.classList.toggle('motion-off', paused);
    try { localStorage.setItem('motion', paused ? 'off' : 'on'); } catch {}
    if (!paused) kick();
  };
  root.classList.toggle('motion-off', paused);
  document.addEventListener('visibilitychange', () => { visible = !document.hidden; if (visible) kick(); });
  addEventListener('resize', () => { size(); if (paused) frame(performance.now()); });
  api.ok = true;
  root.classList.add('stage-on');
  // a phone found to be slow (low-power) stops the shader here and shows the stills instead
  document.addEventListener('lowpower', () => { api.ok = false; hidden = true; paused = true; if (raf) cancelAnimationFrame(raf); raf = 0; root.classList.remove('stage-on'); root.classList.add('stage-off'); });
  // compile the other pieces ahead, one at a time when the browser is idle, so switching is smooth
  if (document.querySelector('[data-theatre], .chapter')) {
    const todo = Object.keys(W);
    const idle = window.requestIdleCallback || (f => setTimeout(f, 200));
    const next = () => { const k = todo.shift(); if (!k) return; prog(k); idle(next); };
    setTimeout(() => idle(next), 1500);
  }
  const first = canvas.dataset.key;
  if (first) api.set(first);
  // with motion paused, still draw one frame so the piece shows
  if (paused) requestAnimationFrame(() => { if (cur) { size(); frame(performance.now()); } });
})();
