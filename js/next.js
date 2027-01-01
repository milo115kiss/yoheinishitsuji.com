/* Behaviour for the new design (loaded after shader.js, stage.js and site.js).
   site.js still does the old site's effects: particle titles, trail, portrait hue,
   page peel, glitch, "I am you", the never-fading waves, the universe, search. */
(() => {
  const root = document.documentElement;
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const W = window.SHADER_WORKS || {};
  const S = window.Stage || { set() {}, veil() {}, pause() {}, paused: () => false, ok: false };
  const ja = root.lang === 'ja';
  // the newest works from X (js/latest.js keeps them in the order they were sent, which decides which one drops
  // out); shown newest post first. Post ids on X grow with time, so they sort by when each was posted
  const byPosted = (a, b) => b.id.length - a.id.length || (b.id > a.id ? 1 : b.id < a.id ? -1 : 0);
  const LATEST = [].concat(window.SHADER_LATEST || []).filter(e => e && W['x' + e.id]).sort(byPosted);
  const still = k => 'url(' + (root.dataset.root || '') + 'img/still/' + k + '.webp)';

  /* ---------- header turns solid once you scroll ---------- */
  const bar = document.querySelector('.top');
  const onScroll = () => bar && bar.classList.toggle('solid', scrollY > 24);
  addEventListener('scroll', onScroll, { passive: true }); onScroll();


  /* ---------- the five ways in: one question at a time ----------
     Choosing a way in never touches the live piece. Instead the question decodes into
     the new one in that world's colour, the world's name rises huge and faint behind
     it, and the chosen dot sends out a ring. On a phone the first tap shows, the second
     goes in. */
  const ask = document.querySelector('[data-ask]');
  if (ask) {
    const topics = [...document.querySelectorAll('.topics a')];
    const asks = ask.closest('.asks');
    const ghost = document.createElement('div'); ghost.className = 'ghost-word'; ghost.setAttribute('aria-hidden', 'true');
    if (asks) asks.prepend(ghost);
    const GL = ja ? 'アイウエオカキクケコ01ΣΔ∞' : '01<>/\\|=+*#ΣΔ∞{}';
    let i = 0, hold = false, armed = null, touchy = false, run = 0;
    const scramble = (el, text) => {
      const id = ++run, chars = [...text], n = chars.length, t0 = performance.now(), dur = Math.min(360, 160 + n * 8);
      el.setAttribute('aria-label', text);
      const step = now => {
        if (id !== run) return;
        const k = Math.min(1, (now - t0) / dur), fixed = Math.floor(k * n);
        el.textContent = chars.map((c, j) => j < fixed || c === ' ' ? c : GL[(Math.random() * GL.length) | 0]).join('');
        if (k < 1) requestAnimationFrame(step); else el.textContent = text;
      };
      requestAnimationFrame(step);
    };
    const show = (j, instant) => {
      i = (j + topics.length) % topics.length;
      const t = topics[i];
      topics.forEach(x => x.toggleAttribute('aria-current', x === t));
      const kind = [...t.classList].find(c => c !== 'topic') || '';
      if (asks) asks.dataset.kind = kind;
      ghost.textContent = t.textContent.trim();
      ghost.classList.remove('in'); void ghost.offsetWidth; ghost.classList.add('in');
      ask.href = t.hash;
      if (instant || reduce) { ask.textContent = t.dataset.q; return; }
      scramble(ask, t.dataset.q);
      t.classList.remove('ping'); void t.offsetWidth; t.classList.add('ping');
    };
    addEventListener('pointerdown', e => { touchy = e.pointerType === 'touch'; }, { passive: true, capture: true });
    topics.forEach((t, j) => {
      t.addEventListener('mouseenter', () => { hold = true; if (i !== j) show(j); });
      t.addEventListener('focus', () => { hold = true; if (i !== j) show(j); });
      t.addEventListener('mouseleave', () => { hold = false; });
      t.addEventListener('click', e => {
        if (!touchy || armed === t) return;          // second tap (or a mouse click) goes in
        e.preventDefault(); armed = t; hold = true; root.classList.add('touch-peek'); show(j);
      });
    });
    show(0, true);
    // (no automatic rotation: the question changes when a topic is pointed at, focused or tapped)
  }

  /* ---------- which piece the stage shows, and how veiled, follows the section in view ---------- */
  const zones = [...document.querySelectorAll('[data-stage], [data-veil]')];
  let zoneVeil = 1, zoneKey = null, zoneEl = null;
  if (zones.length) {
    var current = null;
    var apply = el => {
      if (!el || el === current) return;
      if (root.classList.contains('in-proj')) { current = el; return; }
      current = el;
      if (el.dataset.stage) {
        if (el.classList.contains('screen') && S.mount) S.mount(el);
        S.set(el.dataset.stage); S.veil(el.dataset.veil !== undefined ? el.dataset.veil : 0);
      } else if (el.dataset.veil !== undefined) S.veil(el.dataset.veil);
      zoneVeil = el.dataset.veil !== undefined ? +el.dataset.veil : zoneVeil; zoneKey = el.dataset.stage || zoneKey; zoneEl = el;
      root.classList.remove('peek');
      document.querySelectorAll('.rail a').forEach(a => a.toggleAttribute('aria-current', a.hash === '#' + el.id));
      if (typeof screensFade === 'function') screensFade();
    };
    const io = new IntersectionObserver(es => {
      // the zone crossing the middle of the screen wins
      const mid = es.filter(e => e.isIntersecting).sort((a, b) => b.intersectionRatio - a.intersectionRatio)[0];
      if (mid) apply(mid.target);
    }, { rootMargin: '-45% 0px -45% 0px', threshold: [0, 0.01] });
    zones.forEach(z => io.observe(z));
    apply(zones[0]);
  }

  /* ---------- the chapters: one projection fixed behind them all. It fades in as the
     first chapter arrives and out as the last one leaves, following the scroll, and
     between chapters the pieces cross-fade rather than cut. ---------- */
  const chapters = [...document.querySelectorAll('.chapter[data-proj]')], proj = document.querySelector('.proj .screen');
  if (chapters.length && proj && S.mount) {
    const narrow = () => innerWidth < 761, PEAK = () => narrow() ? 0.32 : 0.42;
    let on = false, tick = 0;
    const sm = x => { x = Math.max(0, Math.min(1, x)); return x * x * (3 - 2 * x); };
    const update = () => {
      tick = 0;
      const vh = innerHeight, mid = vh / 2, a = chapters[0].getBoundingClientRect(), b = chapters[chapters.length - 1].getBoundingClientRect();
      const f = sm((vh * 0.9 - a.top) / (vh * 0.4)) * sm((b.bottom - vh * 0.7) / (vh * 0.3));
      if (f <= 0.001) {
        if (on) { on = false; root.classList.remove('in-proj'); if (current && current.dataset) { const el = current; current = null; apply(el); } else S.veil(1); }
        return;
      }
      const ch = chapters.find(c => { const r = c.getBoundingClientRect(); return r.top <= mid && r.bottom > mid; })
        || (a.top > mid ? chapters[0] : chapters[chapters.length - 1]);
      const r = ch.getBoundingClientRect();
      // between two chapters the piece dims to almost nothing, is swapped there, and comes back
      const g = 0.08 + 0.92 * sm(Math.min(mid - r.top, r.bottom - mid) / (vh * 0.22));
      if (!on) { on = true; root.classList.add('in-proj'); S.mount(proj); }
      if (proj !== document.getElementById('stage').parentElement) S.mount(proj);
      // the piece sits on the side away from the text
      const t = ch.querySelector('.ch-in, .band'), tr = t && t.getBoundingClientRect();
      const side = narrow() ? 'top' : (tr && tr.left + tr.width / 2 > innerWidth / 2 ? 'left' : 'right');
      if (g < 0.2 || !proj.dataset.side) proj.dataset.side = side;
      if (g < 0.2 || !S.key) S.set(ch.dataset.proj);
      S.veil(1 - f * g * PEAK() / 0.94);
      document.querySelectorAll('.rail a').forEach(x => x.toggleAttribute('aria-current', x.hash === '#' + ch.id));
    };
    addEventListener('scroll', () => { if (!tick) tick = requestAnimationFrame(update); }, { passive: true });
    addEventListener('resize', () => { if (!tick) tick = requestAnimationFrame(update); });
    update();
  }

  /* ---------- the in-page screens (the theatre, the closing piece) fade with the scroll
     instead of cutting when the next section reaches the middle ---------- */
  const screens = [...document.querySelectorAll('.screen[data-stage]:not(.bg)')];
  if (screens.length && S.mount) {
    const sm = x => { x = Math.max(0, Math.min(1, x)); return x * x * (3 - 2 * x); };
    let tk = 0;
    var screensFade = () => {
      tk = 0;
      if (root.classList.contains('in-proj')) return;
      const vh = innerHeight;
      let best = null, be = 0;
      screens.forEach(s => {
        // a sticky screen stays put while its section scrolls on, so clip it to the section
        const r = s.getBoundingClientRect(), q = (s.closest('section') || s).getBoundingClientRect();
        const top = Math.max(r.top, q.top), bot = Math.min(r.bottom, q.bottom);
        const e = sm(Math.min(s.hasAttribute('data-last') ? bot / (vh * 0.3) : (bot - vh * 0.2) / (vh * 0.3), (vh * 0.75 - top) / (vh * 0.35))); if (e > be) { be = e; best = s; }
      });
      if (!best || be <= 0.001) { if (screens.includes(document.getElementById('stage').parentElement)) S.veil(1); return; }
      if (document.getElementById('stage').parentElement !== best) S.mount(best);
      if (S.key !== best.dataset.stage) S.set(best.dataset.stage);
      S.veil(1 - be);
    };
    addEventListener('scroll', () => { if (!tk) tk = requestAnimationFrame(screensFade); }, { passive: true });
    screensFade();
  }

  /* ---------- statements (.verse): dim grains, like the menu's, rise out of the words when the
     statement comes into view, then a slow trickle keeps drifting off them while it stays ---------- */
  const verseDust = [...document.querySelectorAll('.verse')];
  if (verseDust.length && !reduce && !window.LOWPOWER) verseDust.forEach(v => {
    const cv = document.createElement('canvas'); cv.className = 'vdust'; cv.setAttribute('aria-hidden', 'true'); v.prepend(cv);
    const cx = cv.getContext('2d'); let P = [], raf = 0, seen = false, W = 0, H = 0, lines = [], px = -1e4, py = -1e4, born = -1e9;
    const fit = () => {
      const d = Math.min(2, devicePixelRatio || 1), r = v.getBoundingClientRect(); W = r.width; H = r.height + 80;
      cv.width = W * d; cv.height = H * d; cx.setTransform(d, 0, 0, d, 0, 0);
      lines = [...v.querySelectorAll('p')].map(p => { const g = document.createRange(); g.selectNodeContents(p); const q = g.getBoundingClientRect(); return { x: q.left - r.left, y: q.top - r.top + 40, w: q.width, h: q.height }; });
    };
    const grain = (burst) => {
      const L = lines[(Math.random() * lines.length) | 0]; if (!L) return null;
      const x = L.x + Math.random() * L.w, y = L.y + L.h * (.25 + Math.random() * .6), a = Math.random() * Math.PI * 2, s = burst ? .4 + Math.random() * 1.8 : .08 + Math.random() * .3;
      return { x, y, vx: Math.cos(a) * s, vy: Math.sin(a) * s * .6 - (burst ? .2 : .25), w: (Math.random() - .5) * .016, s: Math.random() < .15 ? 1.8 : 1.1, a: .2 + Math.random() * .35, life: burst ? 5200 + Math.random() * 2600 : 3000 + Math.random() * 2400, t: 0 };
    };
    let last = 0;
    const tick = now => {
      raf = 0; const dt = last ? Math.min(50, now - last) : 16; last = now;
      if (seen && P.length < 340) { const g = grain(false); if (g) P.push(g); }
      cx.clearRect(0, 0, W, H);
      const r = v.getBoundingClientRect(), mx = px - r.left, my = py - r.top + 40;
      P = P.filter(q => {
        q.t += dt; if (q.t > q.life) return false;
        const c = Math.cos(q.w), sn = Math.sin(q.w), vx = q.vx * c - q.vy * sn; q.vy = q.vx * sn + q.vy * c; q.vx = vx;
        const dx = q.x - mx, dy = q.y - my, d2 = dx * dx + dy * dy;
        if (d2 < 6400) { const f = (1 - d2 / 6400) * .6 / Math.sqrt(d2 + 1); q.vx += dx * f; q.vy += dy * f; }
        q.vx *= .985; q.vy *= .985; q.x += q.vx; q.y += q.vy;
        const k = q.t / q.life, fade = Math.min(1, k * 6) * (1 - k);
        cx.fillStyle = `rgba(150, 225, 255, ${(q.a * fade).toFixed(3)})`; cx.fillRect(q.x, q.y, q.s, q.s);
        return true;
      });
      if (seen || P.length) raf = requestAnimationFrame(tick);
    };
    new IntersectionObserver(es => {
      seen = es[0].isIntersecting;
      if (seen) {
        fit();
        if (performance.now() - born > 8000) { born = performance.now(); for (let i = 0; i < 420; i++) { const g = grain(true); if (g) P.push(g); } }
        last = 0; if (!raf) raf = requestAnimationFrame(tick);
      }
    }, { threshold: 0.5 }).observe(v);
    v.addEventListener('pointermove', e => { px = e.clientX; py = e.clientY; });
    v.addEventListener('pointerleave', () => { px = py = -1e4; });
    addEventListener('resize', () => { if (seen) fit(); });
  });

  /* ---------- the portrait beside the bio fades in and out with the scroll, from grey to its colours ---------- */
  const whoPhoto = document.querySelector('.who-photo');
  if (whoPhoto && !reduce) {
    const sm = x => { x = Math.max(0, Math.min(1, x)); return x * x * (3 - 2 * x); };
    let tk = 0;
    const fadePhoto = () => {
      tk = 0;
      const vh = innerHeight, r = whoPhoto.getBoundingClientRect();
      const e = scrollY < 2 ? 1 : sm(Math.min((r.bottom - vh * 0.02) / (vh * 0.6), (vh * 0.98 - r.top) / (vh * 0.6))); // shown until the first scroll: a search renderer never scrolls
      whoPhoto.style.opacity = (0.8 * e).toFixed(3);
      whoPhoto.style.transform = `translateY(${((1 - e) * 18).toFixed(1)}px)`;
      if (!window.LOWPOWER) whoPhoto.style.filter = `grayscale(${(1 - e).toFixed(2)}) brightness(${(0.7 + 0.3 * e).toFixed(2)})`;
    };
    addEventListener('scroll', () => { if (!tk) tk = requestAnimationFrame(fadePhoto); }, { passive: true });
    addEventListener('resize', fadePhoto); fadePhoto();
  }

  /* ---------- the closing "I am you": the words stay, and two kinds of grain live around them.
     Grains drawn from the letters keep a home on the glyphs, wander, and now and then lift off
     like breath. A swarm of free grains circles the words on a slow vortex. A finger or the
     pointer pulls the swarm into a whirl around it and pushes the letter grains aside; a tap
     sends a shock ring through both. While nobody touches it, an unseen hand drifts across the
     words now and then, so the grains visibly answer, and a small "touch" hint breathes below. ---------- */
  const iayDust = document.querySelector('[data-iay]');
  if (iayDust && !reduce) {
    const cv = iayDust.querySelector('canvas'), cx = cv.getContext('2d'), txt = iayDust.querySelector('.iay-text');
    const hint = document.createElement('p'); hint.className = 'iay-hint mono'; hint.setAttribute('aria-hidden', 'true'); hint.textContent = ja ? '触れてみて' : 'touch it';
    iayDust.append(hint);
    let P = [], F = [], W = 0, H = 0, raf = 0, seen = false, px = -1e4, py = -1e4, touched = false, lastIn = 0, shocks = [], t0 = performance.now(), cxm = 0, cym = 0;
    const phone = innerWidth < 761;
    const fit = () => {
      const d = Math.min(2, devicePixelRatio || 1), r = iayDust.getBoundingClientRect(); W = r.width; H = r.height;
      cv.width = W * d; cv.height = H * d; cx.setTransform(d, 0, 0, d, 0, 0);
      const tr = txt.getBoundingClientRect(), cs = getComputedStyle(txt);
      cxm = tr.left - r.left + tr.width / 2; cym = tr.top - r.top + tr.height / 2;
      const off = document.createElement('canvas'); off.width = Math.ceil(W); off.height = Math.ceil(H);
      const o = off.getContext('2d'); o.fillStyle = '#fff'; o.textBaseline = 'middle'; o.textAlign = 'center';
      o.font = `${cs.fontWeight} ${cs.fontSize} ${cs.fontFamily}`; o.fillText(txt.textContent, cxm, cym);
      const data = o.getImageData(0, 0, off.width, off.height).data, homes = [], step = Math.max(2, Math.round(parseFloat(cs.fontSize) / 34));
      for (let y = 0; y < off.height; y += step) for (let x = 0; x < off.width; x += step) if (data[(y * off.width + x) * 4 + 3] > 128) homes.push([x, y]);
      const n = Math.min(phone ? 800 : 1500, homes.length);
      P = Array.from({ length: n }, () => { const h = homes[(Math.random() * homes.length) | 0];
        return { hx: h[0], hy: h[1], x: h[0] + (Math.random() - .5) * W * .6, y: h[1] + (Math.random() - .5) * H, vx: 0, vy: 0, s: Math.random() < .2 ? 1.8 : 1.2, a: .35 + Math.random() * .5, ph: Math.random() * 6.28, lift: 0 }; });
      // the free swarm: rings around the words, wider than they are tall
      const m = phone ? 420 : 900, rx = Math.max(tr.width * .62, W * .3), ry = Math.max(tr.height * 1.3, H * .36);
      F = Array.from({ length: m }, () => { const ang = Math.random() * 6.283, k = .55 + Math.random() * .75;
        return { ang, k, rx, ry, w: (.05 + Math.random() * .16) * (Math.random() < .5 ? 1 : -1) * (1 / k), x: cxm + Math.cos(ang) * rx * k, y: cym + Math.sin(ang) * ry * k, vx: 0, vy: 0,
          s: Math.random() < .1 ? 2 : Math.random() < .5 ? 1.3 : .9, a: .18 + Math.random() * .5, ph: Math.random() * 6.28, warm: Math.random() < .08 }; });
    };
    const tick = now => {
      raf = 0; const t = (now - t0) / 1000, dt = 1 / 60; cx.clearRect(0, 0, W, H);
      const r = iayDust.getBoundingClientRect();
      let mx = px - r.left, my = py - r.top, real = px > -1e3;
      // nobody here: an unseen hand drifts over the words every few seconds
      if (!real && now - lastIn > 2500) {
        const g = (t % 9) / 9;
        if (g < .5) { const u = g / .5; mx = cxm + Math.sin(u * Math.PI * 2 - Math.PI / 2) * W * .34; my = cym + Math.sin(u * Math.PI * 4) * H * .14; }
      }
      const live = mx > -1e3;
      shocks = shocks.filter(k => now - k.t < 1400);
      cx.globalCompositeOperation = 'lighter';
      for (const q of F) {
        q.ang += q.w * dt;
        let tx = cxm + Math.cos(q.ang) * q.rx * q.k + Math.sin(t * .5 + q.ph) * 10, ty = cym + Math.sin(q.ang) * q.ry * q.k + Math.cos(t * .4 + q.ph) * 8;
        if (live) {   // a whirl around the hand
          const dx = q.x - mx, dy = q.y - my, d2 = dx * dx + dy * dy;
          if (d2 < 26000) { const f = 1 - d2 / 26000, l = Math.sqrt(d2) + 1; q.vx += (-dy / l * 2.2 - dx / l * .55) * f; q.vy += (dx / l * 2.2 - dy / l * .55) * f; }
        }
        for (const k of shocks) { const rr = (now - k.t) * .45, dx = q.x - k.x, dy = q.y - k.y, l = Math.hypot(dx, dy) + 1; if (Math.abs(l - rr) < 30) { q.vx += dx / l * 3; q.vy += dy / l * 3; } }
        q.vx += (tx - q.x) * .006; q.vy += (ty - q.y) * .006; q.vx *= .93; q.vy *= .93; q.x += q.vx; q.y += q.vy;
        const sp = Math.min(1, Math.hypot(q.vx, q.vy) / 4), tw = .55 + .45 * Math.sin(t * 1.7 + q.ph * 5);
        cx.fillStyle = q.warm ? `rgba(255, 205, 150, ${(q.a * tw + sp * .4).toFixed(3)})` : `rgba(140, 215, 255, ${(q.a * tw + sp * .45).toFixed(3)})`;
        cx.fillRect(q.x, q.y, q.s + sp, q.s + sp);
      }
      for (const q of P) {
        if (!q.lift && Math.random() < .0015) q.lift = 1;
        const wx = Math.sin(t * .7 + q.ph + q.hy * .02) * 3, wy = Math.cos(t * .6 + q.ph + q.hx * .015) * 3;
        let tx = q.hx + wx, ty = q.hy + wy;
        if (q.lift) { q.lift += .012; if (q.lift >= Math.PI) q.lift = 0; else { ty -= Math.sin(q.lift) * 60; tx += Math.sin(q.lift) * Math.sin(q.ph + q.lift * 2) * 14; } }
        q.vx += (tx - q.x) * .012; q.vy += (ty - q.y) * .012;
        if (live) { const dx = q.x - mx, dy = q.y - my, d2 = dx * dx + dy * dy, R = real ? 12000 : 7000;
          if (d2 < R) { const f = (1 - d2 / R) * (real ? 2 : 1.1) / Math.sqrt(d2 + 1); q.vx += dx * f; q.vy += dy * f; } }
        for (const k of shocks) { const rr = (now - k.t) * .45, dx = q.x - k.x, dy = q.y - k.y, l = Math.hypot(dx, dy) + 1; if (Math.abs(l - rr) < 24) { q.vx += dx / l * 4; q.vy += dy / l * 4; } }
        q.vx *= .9; q.vy *= .9; q.x += q.vx; q.y += q.vy;
        const tw = .6 + .4 * Math.sin(t * 2 + q.ph * 3);
        cx.fillStyle = `rgba(170, 230, 255, ${(q.a * tw * (1 - .75 * Math.sin(Math.min(q.lift, Math.PI)))).toFixed(3)})`; cx.fillRect(q.x, q.y, q.s, q.s);
      }
      // the shock rings themselves, faint
      for (const k of shocks) { const age = now - k.t, rr = age * .45; cx.strokeStyle = `rgba(150, 220, 255, ${(.35 * (1 - age / 1400)).toFixed(3)})`; cx.lineWidth = 1; cx.beginPath(); cx.arc(k.x, k.y, rr, 0, 6.283); cx.stroke(); }
      cx.globalCompositeOperation = 'source-over';
      if (seen) raf = requestAnimationFrame(tick);
    };
    const start = () => { if (!P.length) fit(); if (!raf) raf = requestAnimationFrame(tick); };
    new IntersectionObserver(es => { seen = es[0].isIntersecting; if (seen) (document.fonts ? document.fonts.ready : Promise.resolve()).then(start); }).observe(iayDust);
    const first = () => { if (!touched) { touched = true; iayDust.classList.add('touched'); } };
    iayDust.addEventListener('pointermove', e => { px = e.clientX; py = e.clientY; lastIn = performance.now(); if (e.pointerType === 'mouse') first(); });
    iayDust.addEventListener('pointerdown', e => { px = e.clientX; py = e.clientY; lastIn = performance.now(); first();
      const r = iayDust.getBoundingClientRect(); shocks.push({ x: e.clientX - r.left, y: e.clientY - r.top, t: performance.now() }); });
    const out = () => { px = py = -1e4; lastIn = performance.now(); };
    iayDust.addEventListener('pointerleave', out); iayDust.addEventListener('pointercancel', out);
    iayDust.addEventListener('pointerup', e => { if (e.pointerType !== 'mouse') out(); });
    let rt = 0; addEventListener('resize', () => { clearTimeout(rt); rt = setTimeout(() => { if (P.length) fit(); }, 200); });
  }

  /* ---------- the code of each work: shown from the very string that runs ---------- */
  document.querySelectorAll('[data-src]').forEach(el => {
    const w = W[el.dataset.src]; if (!w) return;
    el.textContent = w.code;
  });
  document.querySelectorAll('[data-count]').forEach(el => {
    const w = W[el.dataset.count]; if (!w) return;
    const n = [...w.code].length;
    if (reduce || !('IntersectionObserver' in window)) { el.textContent = n; return; }
    el.textContent = '0';
    const io = new IntersectionObserver(es => {
      if (!es[0].isIntersecting) return;
      io.disconnect();
      const t0 = performance.now();
      const step = now => { const k = Math.min(1, (now - t0) / 900); el.textContent = Math.round(n * (1 - Math.pow(1 - k, 3))); if (k < 1) requestAnimationFrame(step); };
      requestAnimationFrame(step);
    });
    io.observe(el);
  });
  document.querySelectorAll('button[data-copy]').forEach(b => {
    const label = b.textContent;
    b.addEventListener('click', async () => {
      const w = W[b.dataset.copy];
      try { await navigator.clipboard.writeText(w.code); b.textContent = ja ? 'コピーしました' : 'Copied'; }
      catch { b.textContent = ja ? 'コピーできませんでした' : 'Copy failed'; }
      setTimeout(() => { b.textContent = label; }, 1600);
    });
  });
  // "view code" toggles reveal the code by typing it out once
  document.querySelectorAll('details.src').forEach(d => {
    const pre = d.querySelector('pre'); let done = false;
    d.addEventListener('toggle', () => {
      if (!d.open || done || reduce) return;
      done = true;
      const full = pre.textContent; let i = 0;
      pre.textContent = '';
      const step = () => { i = Math.min(full.length, i + 6); pre.textContent = full.slice(0, i); if (i < full.length) requestAnimationFrame(step); };
      requestAnimationFrame(step);
    });
  });

  /* ---------- the theatre: pick a work (or let them play); the stage shows it ---------- */
  const th = document.querySelector('[data-theatre]');
  // the code arrives as if received: characters resolve from left to right
  let typeRun = 0;
  const typeCode = (el, code) => {
    if (reduce) { el.textContent = code; return; }
    const id = ++typeRun, chars = [...code], n = chars.length, t0 = performance.now(), dur = 900, G = '01<>{}[]/*+=;';
    const step = now => {
      if (id !== typeRun) return;
      const k = Math.min(1, (now - t0) / dur), fixed = Math.floor(k * n);
      el.textContent = chars.slice(0, fixed).join('') + (k < 1 ? chars.slice(fixed, fixed + 24).map(() => G[(Math.random() * G.length) | 0]).join('') : '');
      if (k < 1) requestAnimationFrame(step);
    };
    requestAnimationFrame(step);
  };
  // the newest posts on X go first in the list, the newest post at the top (最新), the others 新作; the theatre opens on it
  const thList = th && th.querySelector('.th-list');
  if (LATEST.length && thList && !thList.querySelector('.latest')) {
    const nowEl = document.querySelector('[data-now]');
    [...LATEST].reverse().forEach(e => {
      const k = 'x' + e.id, top = e === LATEST[0];
      const n = [...e.code].length, d = new Date(e.date + 'T00:00:00');
      const day = isNaN(d) ? '' : ja ? `${d.getFullYear()}年${d.getMonth() + 1}月${d.getDate()}日` : d.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
      // posts are usually the code alone, so an untitled one goes by its date
      const title = e.title && e.title !== 'untitled' ? e.title : day || (ja ? '無題' : 'untitled');
      const li = document.createElement('li'), b = document.createElement('button');
      b.type = 'button'; b.className = 'latest'; b.dataset.pick = k; b.setAttribute('aria-pressed', 'false');
      b.dataset.new = top ? (ja ? '最新' : 'New') : (ja ? '新作' : 'Recent');
      b.dataset.cap = ja ? `${top ? 'いちばん新しい作品' : '新しい作品'}．${day ? day + 'にXに投稿．' : ''}${n}文字．`
        : `${top ? 'The newest' : 'A recent work'}, posted on X${day ? ' on ' + day : ''}. ${n} characters.`;
      const sp = (cls, text) => { const x = document.createElement(cls ? 'span' : 'b'); if (cls) x.className = cls; x.textContent = text; return x; };
      const tb = sp('', title); tb.dataset.new = b.dataset.new;
      b.append(sp('mono i', b.dataset.new), tb, sp('mono n', String(n)));
      li.append(b); thList.prepend(li);
      if (nowEl) nowEl.dataset['t_' + k] = title;
    });
  }
  // works picker 2026-12-21: how many works there are, the newest included
  { const pk = th && th.querySelector('[data-th-pick]'), nb = th ? th.querySelectorAll('[data-pick]').length : 0;
    if (pk && nb) pk.textContent = ja ? `${nb}作品 · 選ぶと切り替わります` : `${nb} works · pick one to switch`; }
  if (th) {
    const btns = [...th.querySelectorAll('[data-pick]')];
    const q = s => th.querySelector(s);
    const cap = q('[data-th-cap]'), cnt = q('[data-th-count]'), src = q('[data-th-src]'), post = q('[data-th-post]'), copy = q('[data-th-copy]'), auto = q('[data-th-auto]');
    let idx = 0, timer = 0, seen = false;
    const stop = () => { clearInterval(timer); timer = 0; };
    const start = () => { if (!timer && seen && auto && auto.checked && !reduce && S.ok && !S.paused()) timer = setInterval(() => show(idx + 1), 9000); };
    const show = (i, user) => {
      idx = (i + btns.length) % btns.length;
      const b = btns[idx], k = b.dataset.pick, w = W[k];
      if (!w) return;
      btns.forEach(x => x.setAttribute('aria-pressed', String(x === b)));
      const scr = th.querySelector('[data-th-screen]'); if (scr) { scr.dataset.stage = k; if (!S.ok) scr.style.backgroundImage = still(k); }
      if (seen) S.set(k);
      cap.textContent = b.dataset.cap; cnt.textContent = [...w.code].length; post.href = w.post;
      const tt = q('[data-th-title]'); if (tt) tt.textContent = b.querySelector('b') ? b.querySelector('b').textContent : k;
      typeCode(src, w.code);
      if (user) { if (auto) auto.checked = false; stop(); }
    };
    btns.forEach((b, i) => b.addEventListener('click', () => show(i, true)));
    if (auto) auto.addEventListener('change', () => auto.checked ? start() : stop());
    if (!S.ok && auto) auto.closest('label').hidden = true;
    copy && copy.addEventListener('click', async () => {
      const w = W[btns[idx].dataset.pick], label = copy.textContent;
      try { await navigator.clipboard.writeText(w.code); copy.textContent = ja ? 'コピーしました' : 'Copied'; } catch { copy.textContent = ja ? 'コピーできませんでした' : 'Copy failed'; }
      setTimeout(() => { copy.textContent = label; }, 1600);
    });
    new IntersectionObserver(es => { seen = es[0].isIntersecting; root.classList.toggle('in-theatre', seen); if (seen) { S.set(btns[idx].dataset.pick); start(); } else stop(); }, { threshold: 0.35 }).observe(th);
    // works band 2026-12-21: on phones a strip of thumbnails sits over the bottom of the picture, the current work lit
    // and named; a sideways swipe on the picture moves to the next or the previous work, and dots under it show where you are
    const scrB = th.querySelector('[data-th-screen]'), listB = th.querySelector('.th-list');
    if (scrB && listB && !th.querySelector('.th-band')) {
      const band = document.createElement('div'); band.className = 'th-band';
      const bn = document.createElement('p'), bnT = document.createElement('b'), bnN = document.createElement('span'); bn.className = 'bn'; bn.append(bnT, bnN);
      const ol = document.createElement('ol'); ol.setAttribute('aria-label', ja ? '作品を選ぶ' : 'Choose a work');
      const dots = document.createElement('p'); dots.className = 'th-dots'; dots.setAttribute('aria-hidden', 'true');
      const base = (root.dataset.root || '') + 'img/';
      const tb = btns.map((b, i) => {
        const li = document.createElement('li'), t = document.createElement('button'), k = b.dataset.pick;
        t.type = 'button'; t.setAttribute('aria-label', (b.querySelector('b') || b).textContent);
        t.dataset.src = /^x\d+$/.test(k) ? still(k).slice(4, -1) : base + 'thumb/' + k + '.webp?v=f11c2afd';
        t.addEventListener('click', () => show(i, true));
        li.append(t); ol.append(li); dots.append(document.createElement('i')); return t;
      });
      band.append(bn, ol); scrB.append(band); scrB.after(dots);
      // the thumbnails load only where the strip shows, once the figure comes near
      const load = () => { if (getComputedStyle(band).display === 'none') return false;
        tb.forEach(t => { if (t.dataset.src) { t.style.backgroundImage = `url("${t.dataset.src}")`; delete t.dataset.src; } }); return true; };
      let nearB = false;
      if ('IntersectionObserver' in window) { const io = new IntersectionObserver(es => { if (es[0].isIntersecting) { nearB = true; if (load()) io.disconnect(); } }, { rootMargin: '400px 0px' }); io.observe(scrB); } else load();
      addEventListener('resize', () => { if (nearB) load(); });
      const mark = () => {
        tb.forEach((t, i) => t.setAttribute('aria-current', String(i === idx)));
        [...dots.children].forEach((d, i) => d.classList.toggle('on', i === idx));
        bnT.textContent = (btns[idx].querySelector('b') || btns[idx]).textContent; bnN.textContent = `${idx + 1} / ${btns.length}`;
        const t = tb[idx], r = ol.getBoundingClientRect(), tr = t.getBoundingClientRect();
        if (r.width && (tr.left < r.left + 8 || tr.right > r.right - 8)) ol.scrollBy({ left: tr.left - r.left - (r.width - tr.width) / 2, behavior: reduce ? 'auto' : 'smooth' });
      };
      new MutationObserver(mark).observe(listB, { attributes: true, subtree: true, attributeFilter: ['aria-pressed'] });
      // a sideways swipe on the picture: to the left the next work, to the right the previous one
      let x0 = 0, y0 = 0, on0 = false;
      scrB.addEventListener('touchstart', e => { on0 = e.touches.length === 1 && !band.contains(e.target); if (on0) { x0 = e.touches[0].clientX; y0 = e.touches[0].clientY; } }, { passive: true });
      scrB.addEventListener('touchend', e => {
        if (!on0) return; on0 = false;
        const t = e.changedTouches[0], dx = t.clientX - x0, dy = t.clientY - y0;
        if (Math.abs(dx) > 45 && Math.abs(dx) > Math.abs(dy) * 1.5) show(idx + (dx < 0 ? 1 : -1), true);
      }, { passive: true });
    }
    // code overlay 2026-12-21: a button on the picture lays the work's code over it, see-through; closed at first.
    // The code follows the work shown; on phones it stops above the strip of thumbnails, and a sideways swipe still changes the work
    const scrC = th.querySelector('[data-th-screen]'), srcC = th.querySelector('[data-th-src]');
    if (scrC && srcC && !th.querySelector('.th-ov')) {
      const ov = document.createElement('pre'); ov.className = 'th-ov'; ov.hidden = true; ov.setAttribute('aria-hidden', 'true');
      const tg = document.createElement('button'); tg.type = 'button'; tg.className = 'th-ovb mono'; tg.setAttribute('aria-pressed', 'false');
      const lab = o => { tg.textContent = o ? (ja ? '閉じる' : 'Hide') : '</> ' + (ja ? 'コード' : 'Code'); tg.setAttribute('aria-label', o ? (ja ? 'コードの重ね表示を閉じる' : 'Hide the code') : (ja ? '作品の上にコードを重ねる' : 'Show the code over the work')); };
      const sync = () => { if (!ov.hidden) ov.textContent = srcC.textContent; };
      new MutationObserver(sync).observe(srcC, { childList: true, characterData: true, subtree: true });
      tg.addEventListener('click', e => { e.stopPropagation(); const o = ov.hidden; ov.hidden = !o; tg.setAttribute('aria-pressed', String(o)); scrC.classList.toggle('ov-on', o); lab(o); sync(); });
      ['pointerdown', 'pointerup', 'click'].forEach(t => ov.addEventListener(t, e => e.stopPropagation()));
      lab(false); scrC.append(ov, tg);
    }
    show(0);
  }

  /* ---------- the hero line names the piece on stage and its real length ---------- */
  const now = document.querySelector('[data-now]');
  if (now) document.addEventListener('stage', e => {
    const k = e.detail, w = W[k]; if (!w) return;
    const t = now.querySelector('[data-now-title]'), n = now.querySelector('[data-now-count]'), x = now.querySelector('[data-now-post]');
    if (t) t.textContent = now.dataset['t_' + k] || k;
    if (n) n.textContent = [...w.code].length;
    if (x) x.href = w.post;
  });

  /* ---------- telemetry: t (the shader's own time), resolution, frame rate ---------- */
  const tele = document.querySelector('[data-tele]');
  if (tele) document.addEventListener('stage-stats', e => {
    const d = e.detail;
    tele.textContent = `t=${d.t.toFixed(1)}s · ${d.w}×${d.h}` + (d.fps >= 10 ? ` · ${d.fps}fps` : '');
  });

  /* ---------- headings decode into place, like a signal locking on ---------- */
  if (!reduce && 'IntersectionObserver' in window) {
    const glyphs = ja ? 'アイウエオカキクケコ01ΣΔ∞/\\|<>' : '01<>/\\|=+*#ΣΔ∞{}';
    const decode = el => {
      const full = el.textContent; if (!full.trim()) return;
      el.setAttribute('aria-label', full);
      const n = [...full].length, t0 = performance.now(), dur = Math.min(900, 300 + n * 18);
      const chars = [...full];
      const step = now => {
        const k = Math.min(1, (now - t0) / dur), fixed = Math.floor(k * n);
        el.textContent = chars.map((c, i) => i < fixed || c === ' ' ? c : glyphs[(Math.random() * glyphs.length) | 0]).join('');
        if (k < 1) requestAnimationFrame(step); else el.textContent = full;
      };
      requestAnimationFrame(step);
    };
    const io = new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) { io.unobserve(e.target); decode(e.target); } }), { threshold: 0.6 });
    document.querySelectorAll('.hook, .th-head h2, .who .big, .essay-hero h1, .next-essay b').forEach(el => { if (!el.children.length) io.observe(el); });
  }

  /* ---------- without the live stage (reduced motion, Save-Data, no WebGL2): every screen shows
     its own piece as a still, and the chapters show theirs on the side away from the text ---------- */
  const stillMode = () => {
    document.querySelectorAll('.screen[data-stage]').forEach(s => { s.style.backgroundImage = still(s.dataset.stage); });
    const chs = [...document.querySelectorAll('.chapter[data-proj]')], pj = document.querySelector('.proj .screen');
    if (chs.length && pj && 'IntersectionObserver' in window) {
      const on = new Set();
      const io2 = new IntersectionObserver(es => {
        es.forEach(e => e.isIntersecting ? on.add(e.target) : on.delete(e.target));
        const ch = chs.find(c => on.has(c));
        root.classList.toggle('still-proj', !!ch);
        if (!ch) return;
        const t = ch.querySelector('.ch-in, .band'), tr = t && t.getBoundingClientRect();
        pj.dataset.side = innerWidth < 761 ? 'top' : (tr && tr.left + tr.width / 2 > innerWidth / 2 ? 'left' : 'right');
        pj.style.backgroundImage = still(ch.dataset.proj);
      }, { rootMargin: '-35% 0px -35% 0px' });
      chs.forEach(c => io2.observe(c));
    }
  };
  if (!S.ok) stillMode(); else document.addEventListener('lowpower', stillMode, { once: true });

  /* ---------- weak phones (loops 2026-12-21): where the live pieces are off, each still becomes a short
     seamless loop of the same piece (6 s, rendered from its code), played only while it is in view ---------- */
  const loops = () => {
    const sd = navigator.connection && navigator.connection.saveData;
    if (reduce || sd || root.dataset.loops || !('IntersectionObserver' in window)) return;
    root.dataset.loops = '1';
    const base = (root.dataset.root || '') + 'img/loop/';
    const url = k => base + k + '.mp4';
    const keyOf = el => { const m = /img\/still\/([\w-]+)\.webp/.exec(el.style.backgroundImage || ''); return m ? m[1] : null; };
    const sync = v => { if (v._in && !document.hidden && v._k) { const p = v.play(); if (p) p.catch(() => {}); } else if (!v.paused) v.pause(); };
    const vio = new IntersectionObserver(es => es.forEach(e => { e.target._in = e.isIntersecting; sync(e.target); }), { rootMargin: '120px 0px' });
    const attach = (host, key) => {
      let v = [...host.children].find(x => x.matches('video.loop'));
      if (!key || !W[key]) { if (v) { vio.unobserve(v); v.remove(); } return; }
      if (!v) {
        v = document.createElement('video'); v.className = 'loop';
        v.muted = true; v.defaultMuted = true; v.loop = true; v.playsInline = true; v.preload = 'none';
        v.setAttribute('muted', ''); v.setAttribute('playsinline', ''); v.setAttribute('aria-hidden', 'true'); v.disablePictureInPicture = true;
        v.addEventListener('playing', () => v.classList.add('on'));
        v.addEventListener('error', () => { vio.unobserve(v); v.remove(); });
        host.prepend(v); vio.observe(v);
      }
      if (v._k === key) return;
      v._k = key; v.classList.remove('on');
      v.poster = still(key).slice(4, -1); v.src = url(key);
      sync(v);
    };
    const hosts = [...document.querySelectorAll('.screen[data-stage], .proj .screen')];
    const mo = new MutationObserver(ms => ms.forEach(m => attach(m.target, keyOf(m.target))));
    hosts.forEach(h => { attach(h, keyOf(h)); mo.observe(h, { attributes: true, attributeFilter: ['style'] }); });
    document.querySelectorAll('canvas[data-shader]').forEach(c => { if (c.parentElement) attach(c.parentElement, c.dataset.shader); });
    document.addEventListener('visibilitychange', () => document.querySelectorAll('video.loop').forEach(sync));
  };
  if (!S.ok) loops(); else document.addEventListener('lowpower', () => setTimeout(loops, 0), { once: true });
  /* honest labels 2026-12-21: where the live stage is off, the pieces play as short recordings (or stills),
     so the words that say "live" or "not videos" say what this device is really showing */
  const honest = () => {
    if (root.dataset.honest) return; root.dataset.honest = '1';
    const rec = root.dataset.loops === '1';
    const lead = document.querySelector('.th-head > p:not(.eyebrow)');
    if (lead) lead.textContent = ja
      ? (rec ? 'この端末では動きを軽くするため，短い録画で流しています．' : 'この端末では静止画で表示しています．') + '多くのスマホやパソコンでは，あなたが見ているコードがその場で可視化されます．フラクタルとその無限性を眺めてください．'
      : (rec ? 'On this device the pieces play as short recordings, to keep the page light. ' : 'On this device the pieces are shown as stills. ') + 'On most phones and computers, the code you are looking at is made visible live, in your browser. Watch the fractals and their infinity.';
    const eb = document.querySelector('.th-head .eyebrow'); if (eb) eb.textContent = eb.textContent.replace(/\s*·\s*live\s*$/i, '');
    document.querySelectorAll('p.live').forEach(p => { p.textContent = p.textContent.replace(/\s*·\s*live\s*$/i, ''); });
    document.querySelectorAll('figure.shader > figcaption').forEach(c => { c.textContent = rec ? (ja ? '録画' : 'Recording') : (ja ? '静止画' : 'Still'); });
  };
  if (!S.ok) honest(); else document.addEventListener('lowpower', () => setTimeout(honest, 0), { once: true });
  /* honest lede 2026-12-21: the opening line says the pieces are computed in your browser; where the live
     stage is off it says what this device shows instead */
  const honestLede = () => {
    const p = document.querySelector('.lede'); if (!p || p.dataset.honest) return; p.dataset.honest = '1';
    const rec = root.dataset.loops === '1';
    p.textContent = p.textContent
      .replace('ここにある作品は，どれも数百文字の僕のコードで，いまあなたのブラウザで計算されています．',
        'ここにある作品は，どれも数百文字の僕のコードです．多くの端末ではあなたのブラウザでその場で計算されますが，この端末では' + (rec ? '短い録画で流しています．' : '静止画で表示しています．'))
      .replace('Every piece here is a few hundred characters of my code, computed right now in your browser.',
        'Every piece here is a few hundred characters of my code. On most devices each one is computed live in your browser; on this one ' + (rec ? 'it plays as a short recording.' : 'it is shown as a still.'));
  };
  if (!S.ok) honestLede(); else document.addEventListener('lowpower', () => setTimeout(honestLede, 0), { once: true });
  /* gap pictures 2026-12-21: where the live stage is off, the places where it would show a piece behind the page
     (the short line after the works, and the five ways in) show that piece as a short recording, or a still */
  const gapPics = () => {
    if (root.dataset.gaps) return; root.dataset.gaps = '1';
    const sd = navigator.connection && navigator.connection.saveData, rec = !reduce && !sd && root.dataset.loops === '1';
    const keyOf = id => { const c = id && document.getElementById(id); return c ? c.dataset.proj : null; };
    const base = (root.dataset.root || '') + 'img/loop/';
    const make = (host, k) => {
      if (!host || !k) return null;
      const g = document.createElement('div'); g.className = 'gapbg'; g.setAttribute('aria-hidden', 'true'); host.prepend(g);
      let v = null;
      if (rec) {
        v = document.createElement('video'); v.muted = true; v.defaultMuted = true; v.loop = true; v.playsInline = true; v.preload = 'none';
        v.setAttribute('muted', ''); v.setAttribute('playsinline', ''); v.disablePictureInPicture = true;
        v.addEventListener('playing', () => v.classList.add('on')); v.addEventListener('error', () => { v.remove(); v = null; });
        g.append(v);
      }
      const sync = () => { if (!v) return; if (g._in && !document.hidden) { const p = v.play(); if (p) p.catch(() => {}); } else if (!v.paused) v.pause(); };
      const set = key => {
        g.style.backgroundImage = still(key);
        if (v && v._k !== key) { v._k = key; v.classList.remove('on'); v.poster = still(key).slice(4, -1); v.src = base + key + '.mp4'; sync(); }
      };
      set(k);
      if ('IntersectionObserver' in window) new IntersectionObserver(es => { g._in = es[0].isIntersecting; sync(); }, { rootMargin: '120px 0px' }).observe(g);
      document.addEventListener('visibilitychange', sync);
      return set;
    };
    const asks = document.querySelector('.asks');
    const setA = make(asks, keyOf((asks && asks.dataset.kind) || 'art'));
    if (setA) new MutationObserver(() => { const k = keyOf(asks.dataset.kind); if (k) setA(k); }).observe(asks, { attributes: true, attributeFilter: ['data-kind'] });
    make(document.querySelector('.pause'), keyOf('abhidharma'));
  };
  if (!S.ok) gapPics(); else document.addEventListener('lowpower', () => setTimeout(gapPics, 0), { once: true });

  /* ---------- without the live stage (reduced motion, Save-Data, no WebGL2): every screen shows
     its own piece as a still, and the chapters show theirs on the side away from the text ---------- */
  if (!S.ok) {
    document.querySelectorAll('.screen[data-stage]').forEach(s => { s.style.backgroundImage = still(s.dataset.stage); });
    const chs = [...document.querySelectorAll('.chapter[data-proj]')], pj = document.querySelector('.proj .screen');
    if (chs.length && pj && 'IntersectionObserver' in window) {
      const on = new Set();
      const io2 = new IntersectionObserver(es => {
        es.forEach(e => e.isIntersecting ? on.add(e.target) : on.delete(e.target));
        const ch = chs.find(c => on.has(c));
        root.classList.toggle('still-proj', !!ch);
        if (!ch) return;
        const t = ch.querySelector('.ch-in, .band'), tr = t && t.getBoundingClientRect();
        pj.dataset.side = innerWidth < 761 ? 'top' : (tr && tr.left + tr.width / 2 > innerWidth / 2 ? 'left' : 'right');
        pj.style.backgroundImage = still(ch.dataset.proj);
      }, { rootMargin: '-35% 0px -35% 0px' });
      chs.forEach(c => io2.observe(c));
    }
  }

  /* ---------- pause motion (kept for the next visit) ---------- */
  document.querySelectorAll('[data-motion]').forEach(b => {
    const sync = () => {
      const off = S.paused();
      b.setAttribute('aria-pressed', String(off));
      b.querySelector('span').textContent = off ? b.dataset.on : b.dataset.off;
    };
    b.addEventListener('click', () => { S.pause(!S.paused()); sync(); });
    if (!S.ok) b.hidden = true; else sync();
  });

  /* ---------- ⌘K / Ctrl+K or "/" opens search ---------- */
  addEventListener('keydown', e => {
    const typing = /input|textarea|select/i.test(document.activeElement?.tagName || '');
    if (((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') || (e.key === '/' && !typing)) {
      e.preventDefault(); document.querySelector('[data-search]')?.click();
    }
  });

  /* ---------- podcast: Spotify's player loads only when asked (desktop 2026-12-21) ---------- */
  document.querySelectorAll('iframe.spot').forEach(f => {
    const src = f.getAttribute('src'); if (!src) return;
    const t = (f.title || '').replace(/\s*\(Spotify\)\s*$/, '');
    const b = document.createElement('button'); b.type = 'button'; b.className = 'spot spot-ph';
    b.setAttribute('aria-label', (ja ? 'Spotifyのプレーヤーを開く：' : 'Open the Spotify player: ') + t);
    b.innerHTML = '<span class="spot-i" aria-hidden="true"></span><span class="spot-t"></span><span class="spot-k mono"></span>';
    b.querySelector('.spot-t').textContent = t;
    b.querySelector('.spot-k').textContent = ja ? 'Spotifyで聴く' : 'Listen on Spotify';
    b.addEventListener('click', () => { b.replaceWith(f); }, { once: true });
    f.replaceWith(b);
  });

  /* ---------- video: a still image first; the player opens in a dialog on click ---------- */
  const vdlg = document.querySelector('dialog.video');
  document.querySelectorAll('[data-yt]').forEach(b => b.addEventListener('click', () => {
    if (!vdlg) { open('https://www.youtube.com/watch?v=' + b.dataset.yt, '_blank', 'noopener'); return; }
    const f = document.createElement('iframe');
    f.src = `https://www.youtube-nocookie.com/embed/${b.dataset.yt}?autoplay=1&rel=0&playsinline=1`;
    f.title = b.dataset.title || 'YouTube'; f.allow = 'autoplay; encrypted-media; picture-in-picture; fullscreen'; f.allowFullscreen = true;
    vdlg.querySelector('.frame').replaceChildren(f);
    vdlg.showModal();
  }));
  if (vdlg) {
    vdlg.addEventListener('close', () => vdlg.querySelector('.frame').replaceChildren());
    vdlg.addEventListener('click', e => { if (e.target === vdlg) vdlg.close(); });
  }

  /* ---------- things rise in as they arrive ---------- */
  if (!reduce && 'IntersectionObserver' in window) {
    const io = new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target); } }),
      { rootMargin: '0px 0px -8% 0px' });
    document.querySelectorAll('[data-rise]').forEach(el => { el.classList.add('rise'); io.observe(el); });
  }

  /* ---------- the pointer lights the card under it ---------- */
  if (matchMedia('(hover: hover)').matches) {
    document.querySelectorAll('.glow').forEach(c => c.addEventListener('pointermove', e => {
      const r = c.getBoundingClientRect();
      c.style.setProperty('--mx', (e.clientX - r.left) + 'px'); c.style.setProperty('--my', (e.clientY - r.top) + 'px');
    }));
  }

  /* ---------- essay contents: built from the headings, follows your reading ---------- */
  const toc = document.querySelector('.toc ol');
  const essay = document.querySelector('.essay');
  if (toc && essay) {
    const hs = [...essay.querySelectorAll('h2[id]')];
    hs.forEach((h, i) => {
      h.dataset.n = String(i + 1).padStart(2, '0');
      const li = document.createElement('li');
      const a = document.createElement('a'); a.href = '#' + h.id; a.textContent = h.textContent;
      li.append(a); toc.append(li);
    });
    if (!hs.length) toc.closest('.toc').remove();
    const links = [...toc.querySelectorAll('a')];
    const io = new IntersectionObserver(es => es.forEach(e => {
      if (e.isIntersecting) links.forEach(a => a.toggleAttribute('aria-current', a.hash === '#' + e.target.id));
    }), { rootMargin: '0px 0px -70% 0px' });
    hs.forEach(h => io.observe(h));
  }

  /* ---------- the awards list opens fully on request ---------- */
  document.querySelectorAll('[data-more]').forEach(b => b.addEventListener('click', () => {
    document.getElementById(b.dataset.more)?.classList.add('all'); b.remove();
  }));

  /* ---------- award statements 2026-12-23: a mouse over an award picture, or a finger on it, brings up what the work says.
     The work itself always stays in view: with room beside the picture the words float up at its right, like a label on a
     museum wall; without room they open under it, and on a phone the picture stays at the top while you read.
     Mouse: open while you are on the picture or the words. Touch: tap or hold; tap the picture again to close (beside the
     picture also the cross or a tap elsewhere). Keyboard: Enter opens and closes, Esc closes. ---------- */
  (() => {
    const all = [...document.querySelectorAll('.aw')]; if (!all.length) return;
    let cur = null, inT = 0, outT = 0;
    const room = f => document.documentElement.clientWidth - f.getBoundingClientRect().right - 28;
    const beside = f => room(f) >= 250;
    // opening or closing words above the page's reading point must not move what you are looking at
    const steady = (el, fn) => { const y = el.getBoundingClientRect().top; fn(); const d = el.getBoundingClientRect().top - y; if (Math.abs(d) > 1) scrollBy({ top: d, behavior: 'instant' }); };
    const shut = () => {
      clearTimeout(inT); clearTimeout(outT); if (!cur) return;
      cur.classList.remove('open'); cur.querySelector('.aw-pic').setAttribute('aria-expanded', 'false'); cur = null;
    };
    const close = () => { if (cur && !cur.classList.contains('side')) steady(cur.querySelector('.aw-pic'), shut); else shut(); };
    const open = (f, mouse) => {                                      // mouse: without room beside, the words float under the picture
      clearTimeout(inT); clearTimeout(outT); if (cur === f) return;
      const pic = f.querySelector('.aw-pic'), st = f.querySelector('.aw-st'), words = f.querySelector('.aw-in');
      steady(pic, () => {
        shut(); cur = f;
        const side = beside(f), under = !side && !!mouse; f.classList.toggle('side', side || under); f.classList.toggle('under', under);
        if (side || under) {
          st.style.setProperty('--w', side ? Math.min(420, room(f)) + 'px' : '100%'); words.scrollTop = 0;
          const b = f.getBoundingClientRect(), h = st.offsetHeight;              // keep the words inside the window
          st.style.setProperty('--dy', (side ? Math.max(76 - b.top, Math.min(0, innerHeight - 16 - h - b.top))
            : b.bottom + 14 + h > innerHeight && b.top - 14 - h > 70 ? -14 - h : b.height + 14) + 'px');
        }
        f.classList.add('open'); pic.setAttribute('aria-expanded', 'true');
      });
    };
    all.forEach(f => {
      const pic = f.querySelector('.aw-pic');
      let type = '', holdT = 0, held = false;
      f.addEventListener('pointerenter', e => { if (e.pointerType !== 'mouse') return; clearTimeout(outT); clearTimeout(inT); inT = setTimeout(() => open(f, true), 140); });
      f.addEventListener('pointerleave', e => { if (e.pointerType !== 'mouse') return; clearTimeout(inT); if (cur === f && f.classList.contains('side')) outT = setTimeout(close, 380); });
      pic.addEventListener('pointerdown', e => {
        type = e.pointerType; held = false; clearTimeout(holdT);
        if (type !== 'mouse' && cur !== f) holdT = setTimeout(() => { held = true; open(f); }, 260);
      });
      ['pointerup', 'pointercancel'].forEach(n => pic.addEventListener(n, () => clearTimeout(holdT)));
      pic.addEventListener('contextmenu', e => { if (type && type !== 'mouse') e.preventDefault(); });
      pic.addEventListener('click', e => {
        if (held) { held = false; return; }                          // the finger that held it open has just lifted
        if (e.detail && type === 'mouse') { open(f, true); return; }
        if (cur === f) close(); else open(f);
      });
      f.querySelector('.aw-x').addEventListener('click', e => { close(); if (!e.detail) pic.focus(); });
      f.addEventListener('focusout', e => { if (cur === f && f.classList.contains('side') && e.relatedTarget && !f.contains(e.relatedTarget)) close(); });
    });
    // a light passes over the button of the picture that has come into view: one button at a time, then it rests
    if ('IntersectionObserver' in window && !matchMedia('(prefers-reduced-motion: reduce)').matches) {
      const seen = new Set(); let lit = null;
      const next = () => {
        if (lit || document.documentElement.classList.contains('motion-off')) return;
        const c = [...seen].pop(); if (!c) return;
        seen.delete(c); if (cur && cur.contains(c)) return next();
        lit = c; c.classList.add('lit'); setTimeout(() => { c.classList.remove('lit'); lit = null; next(); }, 3100);
      };
      const io = new IntersectionObserver(es => { es.forEach(e => { if (e.isIntersecting) seen.add(e.target); else seen.delete(e.target); }); next(); }, { rootMargin: '-25% 0px -12% 0px', threshold: 1 });
      all.forEach(f => io.observe(f.querySelector('.aw-cue.on')));
    }
    let dx = 0, dy = 0, vw = innerWidth;                              // beside the picture, a tap elsewhere closes; scrolling does not
    addEventListener('pointerdown', e => { dx = e.clientX; dy = e.clientY; });
    addEventListener('pointerup', e => { if (cur && cur.classList.contains('side') && !cur.contains(e.target) && Math.hypot(e.clientX - dx, e.clientY - dy) < 10) close(); });
    addEventListener('resize', () => { if (innerWidth !== vw) { vw = innerWidth; close(); } });
    addEventListener('keydown', e => { if (e.key === 'Escape' && cur) { const p = cur.querySelector('.aw-pic'), back = cur.contains(document.activeElement); close(); if (back) p.focus({ preventScroll: true }); } });
  })();

  /* ---------- essay pictures: each materialises line by line as it scrolls in.
     A diagram carries a magnifier (move over it, or hold a finger on it) so its small
     print can be read; the Abhidharma circle is rebuilt from its own pixels and scatters
     where you touch it, then slowly returns. ---------- */
  document.querySelectorAll('[data-holo]').forEach((f, n) => {
    const z = f.querySelector('.hz'), img = z.querySelector('img'), meta = f.querySelector('[data-meta]');
    if (!img) return;
    const label = () => {};
    if ('IntersectionObserver' in window) {
      const io = new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) { f.classList.add('in'); io.disconnect(); } }), { threshold: 0.3 });
      io.observe(f);
    } else f.classList.add('in');
    if (f.hasAttribute('data-loupe')) loupe(f, z, img);
    if (f.hasAttribute('data-dust')) abhiDiagram(f, z, img);   // earlier versions: dust3d (points in 3D), then dust (flat)
  });

  function loupe(f, z, img) {
    const L = document.createElement('div'); L.className = 'lens'; L.setAttribute('aria-hidden', 'true');
    L.innerHTML = '<i></i><b class="mono"></b>'; z.append(L);
    const read = L.querySelector('b');
    const ZOOM = 1.5;
    let on = false, px = -1, py = -1;
    // the lens is always centred on the very point it magnifies: under the mouse, or where a finger tapped
    const show = (cx, cy) => {
      const r = z.getBoundingClientRect(), x = cx - r.left, y = cy - r.top;
      if (x < 0 || y < 0 || x > r.width || y > r.height) { hide(); return; }
      if (!on) { on = true; L.style.backgroundImage = `url("${img.currentSrc || img.src}")`; f.classList.add('zoom'); }
      const rr = L.offsetWidth / 2;
      L.style.transform = `translate(${x - rr}px, ${y - rr}px)`;
      L.style.backgroundSize = `${r.width * ZOOM}px ${r.height * ZOOM}px`;
      L.style.backgroundPosition = `${rr - x * ZOOM}px ${rr - y * ZOOM}px`;
      read.textContent = `×${ZOOM.toFixed(1)}  ${(x / r.width).toFixed(3)} ${(y / r.height).toFixed(3)}`;
      px = cx; py = cy;
    };
    const hide = () => { on = false; f.classList.remove('zoom'); };
    // mouse and pen: follow the pointer
    z.addEventListener('pointermove', e => { if (e.pointerType !== 'touch') show(e.clientX, e.clientY); });
    z.addEventListener('pointerleave', e => { if (e.pointerType !== 'touch') hide(); });
    // touch: a tap puts the lens there and it stays (the finger is no longer in the way);
    // tap elsewhere to move it, tap its centre again or scroll away to put it away
    // touch: a tap puts the lens there and it stays (the finger is no longer in the way);
    // drag to slide it (the page does not scroll while the lens is out), tap its centre to put it away
    let down = null;
    z.addEventListener('pointerdown', e => {
      if (e.pointerType !== 'touch') return;
      down = { x: e.clientX, y: e.clientY, drag: false, grab: on };
      if (on) { try { z.setPointerCapture(e.pointerId); } catch {} }
    });
    z.addEventListener('pointermove', e => {
      if (e.pointerType !== 'touch' || !down) return;
      if (!down.drag && Math.hypot(e.clientX - down.x, e.clientY - down.y) > 6) down.drag = true;
      if (down.drag && (down.grab || on)) show(e.clientX, e.clientY);
    });
    z.addEventListener('pointerup', e => {
      if (e.pointerType !== 'touch' || !down) return;
      const d = down; down = null;
      if (d.drag) return;
      if (on && Math.hypot(e.clientX - px, e.clientY - py) < 36) hide(); else show(e.clientX, e.clientY);
    });
    z.addEventListener('pointercancel', () => { down = null; });
    addEventListener('scroll', () => { if (on && px >= 0) { const r = z.getBoundingClientRect(); if (r.bottom < 0 || r.top > innerHeight) hide(); } }, { passive: true });
  }

  /* ---------- abhi diagram 2026-12-22: the Abhidharma circle drawn again as a diagram of its words (Yohei: the
     composition of the words is what matters). The same words in the same places as the picture: karma & kilesa,
     sasrava and anicca dukkha anatman inside the circle, anasrava on its four sides outside it. Inside is warm gold,
     outside a clear pale blue. A thin light runs slowly round the circle and the four anasrava travel slowly round
     it on their own path; every word stays upright and the words inside do not move. Plain SVG, no WebGL, so every
     device shows the same diagram; with reduced motion, or with motion paused, it stands still. The picture stays
     in the page underneath (its alt text describes it); the earlier versions (dust, dust3d) are kept below. */
  function abhiDiagram(f, z, img) {
    const NS = 'http://www.w3.org/2000/svg', CX = 700, CY = 461, RX = 540, RY = 405, RC = 342, ARC = 2 * Math.PI * RC;
    const mk = (tag, at, parent) => { const e = document.createElementNS(NS, tag); for (const k in at) e.setAttribute(k, at[k]); if (parent) parent.append(e); return e; };
    const svg = mk('svg', { class: 'abhi-svg', viewBox: '0 0 1400 922', preserveAspectRatio: 'xMidYMid meet', 'aria-hidden': 'true', focusable: 'false' });
    const defs = mk('defs', {}, svg);
    const g1 = mk('radialGradient', { id: 'abhiIn', cx: '50%', cy: '50%', r: '50%' }, defs);
    mk('stop', { offset: '0', 'stop-color': '#f3c77a', 'stop-opacity': '.20' }, g1); mk('stop', { offset: '.7', 'stop-color': '#c98e3c', 'stop-opacity': '.07' }, g1);
    mk('stop', { offset: '1', 'stop-color': '#c98e3c', 'stop-opacity': '0' }, g1);
    const g2 = mk('radialGradient', { id: 'abhiOut', cx: '50%', cy: '50%', r: '50%' }, defs);
    mk('stop', { offset: '.55', 'stop-color': '#9fd8ff', 'stop-opacity': '0' }, g2); mk('stop', { offset: '.8', 'stop-color': '#9fd8ff', 'stop-opacity': '.07' }, g2);
    mk('stop', { offset: '1', 'stop-color': '#9fd8ff', 'stop-opacity': '0' }, g2);
    // outside: a faint blue haze and the path the four anasrava travel
    mk('ellipse', { cx: CX, cy: CY, rx: RX + 120, ry: RY + 90, fill: 'url(#abhiOut)' }, svg);
    mk('ellipse', { class: 'orbit', cx: CX, cy: CY, rx: RX, ry: RY, fill: 'none' }, svg);
    // inside: a warm glow, the circle, and a thin light running round it
    mk('circle', { cx: CX, cy: CY, r: RC + 40, fill: 'url(#abhiIn)' }, svg);
    mk('circle', { class: 'ring', cx: CX, cy: CY, r: RC, fill: 'none' }, svg);
    mk('circle', { class: 'ring2', cx: CX, cy: CY, r: RC - 14, fill: 'none' }, svg);
    const run = mk('g', {}, svg);
    mk('circle', { class: 'run-wide', cx: CX, cy: CY, r: RC, fill: 'none', 'stroke-dasharray': `${ARC * 0.16} ${ARC}` }, run);
    mk('circle', { class: 'run', cx: CX, cy: CY, r: RC, fill: 'none', 'stroke-dasharray': `${ARC * 0.12} ${ARC}` }, run);
    // the words: inside fixed where the picture has them, outside on the travelling path
    // the Japanese page shows the words as its own text writes them (業と煩悩 as in its alt text; 有漏, 無漏, 無常・苦・無我)
    const ja = (document.documentElement.lang || '').startsWith('ja');
    if (ja) svg.classList.add('ja');
    (ja ? [['業と煩悩', 365], ['有漏', 455], ['無常・苦・無我', 545]] : [['karma & kilesa', 365], ['sasrava', 455], ['anicca dukkha anatman', 545]]).forEach(([t, y]) => {
      mk('text', { class: 'in', x: CX, y, 'text-anchor': 'middle', 'dominant-baseline': 'central' }, svg).textContent = t;
    });
    const outs = [0, 1, 2, 3].map(() => { const e = mk('text', { class: 'out', 'text-anchor': 'middle', 'dominant-baseline': 'central' }, svg); e.textContent = ja ? '無漏' : 'anasrava'; return e; });
    z.append(svg); f.classList.add('diag');
    const hint = f.querySelector('.hint');
    // the words start where the picture has them: anasrava above, right, below and left
    let a = -Math.PI / 2, rot = 0, last = 0, raf = 0, seen = false;
    const draw = () => {
      outs.forEach((e, k) => { const t = a + k * Math.PI / 2; e.setAttribute('x', (CX + RX * Math.cos(t)).toFixed(1)); e.setAttribute('y', (CY + RY * Math.sin(t)).toFixed(1)); });
      run.setAttribute('transform', `rotate(${(rot * 180 / Math.PI).toFixed(2)} ${CX} ${CY})`);
    };
    const stopped = () => reduce || S.paused() || root.classList.contains('motion-off');
    const low = !!window.LOWPOWER;
    const frame = now => {
      raf = 0;
      const dt = last ? Math.min(0.1, (now - last) / 1000) : 0;
      if (low && dt && dt < 1 / 31) { raf = requestAnimationFrame(frame); return; }   // a weak phone: about 30 frames a second
      last = now;
      a += dt * 2 * Math.PI / 120; rot += dt * 2 * Math.PI / 28;   // the anasrava go round in two minutes, the light in half a minute
      draw();
      if (seen && !document.hidden && !stopped()) raf = requestAnimationFrame(frame); else last = 0;
    };
    const go = () => { if (!raf && seen && !stopped()) raf = requestAnimationFrame(frame); };
    draw();
    if (hint) hint.textContent = stopped() ? '' : (ja ? '外側の無漏が，円のまわりをゆっくり巡ります' : 'The four anasrava slowly circle the ring');
    if ('IntersectionObserver' in window) new IntersectionObserver(es => { seen = es[0].isIntersecting; go(); }, { rootMargin: '80px 0px' }).observe(f);
    else { seen = true; go(); }
    document.addEventListener('visibilitychange', go);
    new MutationObserver(go).observe(root, { attributes: true, attributeFilter: ['class'] });
    return true;
  }

  /* ---------- abhi 3d 2026-12-21 (v2 2026-12-22: the words are real text, not points) ----------
     The Abhidharma circle in space. The cyan circle is a globe of points carrying the picture's own pattern, with
     its white relief raised and the white wings beside it; the words of the diagram are crisp text that always faces
     you and sits where the picture has it (the four anasrava frames set back, the three lines in front of the globe:
     karma & kilesa deepest, then sasrava, the three marks nearest). Drag to turn it (sideways on a phone, so the page
     still scrolls); it settles back to the front by itself. A touch scatters the points around it, then they return.
     One WebGL draw; fewer points on a weak phone; without WebGL2 or with reduced motion the old flat version (or the
     picture itself) stays. */
  function dust3d(f, z, img) {
    const cv = document.createElement('canvas'); cv.className = 'dust3'; cv.setAttribute('aria-hidden', 'true');
    const gl = cv.getContext('webgl2', { antialias: false, alpha: false, powerPreference: 'low-power' });
    if (!gl) return false;
    const low = !!window.LOWPOWER, coarse = matchMedia('(pointer: coarse)').matches;
    const IW = 1400, IH = 922, CX = 700, CY = 461, U = 461, R = 354, RZ = 0.7, A = IW / 2 / U, D = 4.2;
    const STEP = low ? 7 : (coarse ? 5 : 4);
    const VS = `#version 300 es
precision highp float;
in vec3 p; in vec3 c; in vec4 r;   // p: place (front view = the picture), c: colour, r: xyz a random direction, w 0..1
uniform vec2 Rot; uniform float Asp, Sz, B, T, Ps; uniform vec2 Pp; uniform vec4 Sh[3];
out vec3 vc; out float va;
vec3 turn(vec3 q, vec2 a) {
  float cy = cos(a.x), sy = sin(a.x), cx = cos(a.y), sx = sin(a.y);
  q = vec3(cy * q.x + sy * q.z, q.y, -sy * q.x + cy * q.z);
  return vec3(q.x, cx * q.y - sx * q.z, sx * q.y + cx * q.z);
}
void main() {
  vec3 q = turn(p, Rot);
  float w = (${D.toFixed(1)} - q.z) / ${D.toFixed(1)};
  vec2 s = vec2(q.x / ${A.toFixed(4)}, q.y) / w;               // where it lands now (x, y in -1..1)
  vec2 sa = vec2(s.x * Asp, s.y);
  // a hand over it: the points nearby lift off toward you and spread
  vec2 dp = sa - vec2(Pp.x * Asp, Pp.y); float d = length(dp);
  float kk = Ps * smoothstep(0.32, 0.0, d);
  vec3 off = (normalize(vec3(dp / max(d, 1e-3), 0.9) + r.xyz * 0.8)) * kk * (0.25 + 0.35 * r.w);
  // taps: a burst that flies out and falls back
  for (int i = 0; i < 3; i++) {
    float a = T - Sh[i].z; if (a < 0.0 || a > 3.0) continue;
    vec2 e = sa - vec2(Sh[i].x * Asp, Sh[i].y); float de = length(e);
    float m = smoothstep(0.55, 0.0, de) * sin(min(a * 5.0, 1.5708)) * exp(-a * 1.7);
    off += (r.xyz + vec3(e / max(de, 1e-3) * 0.6, 0.5)) * m * (0.3 + 0.4 * r.w);
  }
  // first sight: every point falls in from a spiral, the middle first
  float dl = min(0.55, length(p.xy) * 0.3), u = clamp((B - dl) / (1.0 - dl), 0.0, 1.0), e3 = 1.0 - pow(1.0 - u, 3.0);
  float th = r.w * 18.85, rr = 0.15 * exp(0.18 * th) + 0.3;
  vec3 st = vec3(cos(th) * rr, sin(th) * rr * 0.7, r.z * 1.5);
  q = mix(st, q, e3) + off * e3;
  w = (${D.toFixed(1)} - q.z) / ${D.toFixed(1)};
  gl_Position = vec4(q.x / ${A.toFixed(4)}, q.y, -q.z / 3.0 * w, w);
  gl_PointSize = Sz * (${D.toFixed(1)} - p.z) / ${D.toFixed(1)} / w * (1.0 + 0.6 * length(off));
  vc = c; va = e3;
}`;
    const FS = `#version 300 es
precision mediump float;
in vec3 vc; in float va; out vec4 o;
void main() { vec2 q = gl_PointCoord * 2.0 - 1.0; if (dot(q, q) > 1.0) discard; o = vec4(vc * (0.35 + 0.65 * va), 1.0); }`;
    const sh = (t, s) => { const x = gl.createShader(t); gl.shaderSource(x, s); gl.compileShader(x); return x; };
    const pr = gl.createProgram(); gl.attachShader(pr, sh(gl.VERTEX_SHADER, VS)); gl.attachShader(pr, sh(gl.FRAGMENT_SHADER, FS)); gl.linkProgram(pr);
    if (!gl.getProgramParameter(pr, gl.LINK_STATUS)) return false;
    const L = n => gl.getUniformLocation(pr, n);
    const uRot = L('Rot'), uAsp = L('Asp'), uSz = L('Sz'), uB = L('B'), uT = L('T'), uPs = L('Ps'), uPp = L('Pp'), uSh = L('Sh');
    let N = 0, ready = false, seen = false, raf = 0, dead = false, W = 0, H = 0, cw = 0, ch = 0, dpr = 1;
    let yaw = 0, pitch = 0, vy = 0, vp = 0, drag = null, lastMove = 0, build = -1, sway0 = -1, ps = 0, psT = 0, px = 0, py = 0;
    const shocks = [[0, 0, -9, 0], [0, 0, -9, 0], [0, 0, -9, 0]]; let sk = 0;
    const t0 = performance.now(), now = () => (performance.now() - t0) / 1000;
    const hint = f.querySelector('.hint'), oldHint = hint ? hint.textContent : '';
    const inBox = (x, y, b) => x >= b[0] && x <= b[2] && y >= b[1] && y <= b[3], lum3 = (a, b, c) => (a + b + c) / 3;
    // the words of the diagram, where the picture has them (1400 x 922), and how deep they sit
    const WORDS = [
      ['anasrava', [551, 9, 849, 97], -0.42, 1], ['anasrava', [551, 821, 849, 908], -0.42, 1],
      ['anasrava', [12, 410, 305, 500], -0.42, 1], ['anasrava', [1092, 410, 1385, 500], -0.42, 1],
      ['karma & kilesa', [306, 320, 1091, 409], 0.86, 0], ['sasrava', [306, 410, 1091, 499], 1.02, 0],
      ['anicca dukkha anatman', [306, 500, 1091, 590], 1.18, 0]];
    const dome = (dr, lum, sat) => RZ * Math.sqrt(1 - dr * dr) + 0.14 * (lum > 150 && sat < 40 ? (lum - 150) / 105 : 0);
    function setup() {
      const o = document.createElement('canvas'); o.width = IW; o.height = IH;
      const oc = o.getContext('2d'); oc.drawImage(img, 0, 0, IW, IH);
      let px8; try { px8 = oc.getImageData(0, 0, IW, IH).data; } catch { return false; }
      const cols = Math.floor(IW / STEP), rows = Math.floor(IH / STEP), cap = cols * rows * 2;
      const P = new Float32Array(cap * 3), C = new Uint8Array(cap * 3), Rn = new Float32Array(cap * 4);
      let k = 0;
      const add = (x, y, zz, r8, g8, b8) => {
        const w = (D - zz) / D;
        P[k * 3] = (x - CX) / U * w; P[k * 3 + 1] = -(y - CY) / U * w; P[k * 3 + 2] = zz;
        C[k * 3] = r8; C[k * 3 + 1] = g8; C[k * 3 + 2] = b8;
        const a = Math.random() * 6.2832, b = Math.acos(Math.random() * 2 - 1);
        Rn[k * 4] = Math.sin(b) * Math.cos(a); Rn[k * 4 + 1] = Math.sin(b) * Math.sin(a); Rn[k * 4 + 2] = Math.cos(b); Rn[k * 4 + 3] = Math.random();
        k++;
      };
      const at = (x, y) => { const q = ((Math.max(0, Math.min(IH - 1, y)) | 0) * IW + (Math.max(0, Math.min(IW - 1, x)) | 0)) * 4; return [px8[q], px8[q + 1], px8[q + 2]]; };
      const un = (v, g) => Math.max(0, Math.min(255, (v - 0.42 * g) / 0.58));   // the grey of a word's band taken back out
      for (let j = 0; j < rows; j++) for (let i = 0; i < cols; i++) {
        // a little jitter inside each cell, so the globe shows no stripes when turned
        const x = (i + 0.5 + (Math.random() - .5) * 0.8) * STEP, y = (j + 0.5 + (Math.random() - .5) * 0.8) * STEP;
        let [r8, g8, b8] = at(x, y);
        const word = WORDS.findIndex(wd => inBox(x, y, wd[1]));
        const dr = Math.hypot(x - CX, y - CY) / R, jz = (Math.random() - .5) * 0.02;
        if (dr < 1) {
          if (word >= 4) {   // under the three lines the globe goes on: its pattern there, without the band's grey and letters
            if (lum3(r8, g8, b8) < 95) [r8, g8, b8] = at(x - 9, y);
            if (lum3(r8, g8, b8) < 95) [r8, g8, b8] = at(x, y < 455 ? 312 : 598);
            r8 = un(r8, 150); g8 = un(g8, 147); b8 = un(b8, 150);
          }
          add(x, y, dome(dr, lum3(r8, g8, b8), Math.max(r8, g8, b8) - Math.min(r8, g8, b8)) + jz, r8, g8, b8);
          if ((i + j) % 2 === 0) add(x, y, -RZ * Math.sqrt(1 - dr * dr) - 0.02, 64, 98, 104);   // the far half of the globe
        } else if (word < 0) {
          const lum = lum3(r8, g8, b8), sat = Math.max(r8, g8, b8) - Math.min(r8, g8, b8);
          if (lum > 105 && sat < 30) add(x, y, -0.2 + 0.4 * Math.min(1, (lum - 100) / 150) + jz, r8, g8, b8);   // the white wings beside it
        }
      }
      N = k;
      const vao = gl.createVertexArray(); gl.bindVertexArray(vao);
      const put = (name, data, n, type, norm) => {
        const b = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, b); gl.bufferData(gl.ARRAY_BUFFER, data, gl.STATIC_DRAW);
        const l = gl.getAttribLocation(pr, name); gl.enableVertexAttribArray(l); gl.vertexAttribPointer(l, n, type, norm, 0, 0);
      };
      put('p', P.subarray(0, N * 3), 3, gl.FLOAT, false); put('c', C.subarray(0, N * 3), 3, gl.UNSIGNED_BYTE, true); put('r', Rn.subarray(0, N * 4), 4, gl.FLOAT, false);
      gl.useProgram(pr); gl.enable(gl.DEPTH_TEST); gl.depthFunc(gl.LEQUAL);
      return true;
    }
    // the words: real text over the points, always facing you
    const lab = document.createElement('div'); lab.className = 'abhi-lab'; lab.setAttribute('aria-hidden', 'true');
    const tags = WORDS.map(wd => {
      const s = document.createElement('span'); s.textContent = wd[0]; if (wd[3]) s.className = 'ana'; lab.append(s);
      const b = wd[1], cx = (b[0] + b[2]) / 2, cy = (b[1] + b[3]) / 2, w = (D - wd[2]) / D;
      return { s, x: (cx - CX) / U * w, y: -(cy - CY) / U * w, z: wd[2], ana: !!wd[3], w: 0, h: 0 };
    });
    const turn = (q, a) => {
      const cy = Math.cos(a[0]), sy = Math.sin(a[0]), cx = Math.cos(a[1]), sx = Math.sin(a[1]);
      const x = cy * q[0] + sy * q[2], z1 = -sy * q[0] + cy * q[2];
      return [x, cx * q[1] - sx * z1, sx * q[1] + cx * z1];
    };
    function measure() {
      const fs = Math.max(11, Math.min(24, cw * 0.03));
      lab.style.setProperty('--fs', fs.toFixed(1) + 'px');
      tags.forEach(t => { t.w = t.s.offsetWidth; t.h = t.s.offsetHeight; });
    }
    function place(rot) {
      const out = tags.map(t => {
        const q = turn([t.x, t.y, t.z], rot), w = (D - q[2]) / D;
        return { t, x: (q[0] / A / w + 1) / 2 * cw, y: (1 - q[1] / w) / 2 * ch, z: q[2], k: Math.max(0.85, Math.min(1.15, (D - t.z) / D / w)) };   // 1 at the front
      });
      // keep each word inside the frame, and push apart any two that would sit on each other
      const clampIn = o => { const hw = o.t.w * o.k / 2 + 4, hh = o.t.h * o.k / 2 + 4; o.x = Math.max(hw, Math.min(cw - hw, o.x)); o.y = Math.max(hh, Math.min(ch - hh, o.y)); };
      const over = (a, b) => [(a.t.w * a.k + b.t.w * b.k) / 2 + 6 - Math.abs(a.x - b.x), (a.t.h * a.k + b.t.h * b.k) / 2 + 2 - Math.abs(a.y - b.y)];
      out.forEach(clampIn);
      for (let pass = 0; pass < 6; pass++) for (let i = 0; i < out.length; i++) for (let j = i + 1; j < out.length; j++) {
        const a = out[i], b = out[j], [ox, oy] = over(a, b);
        if (ox > 0 && oy > 0) {   // the one further back steps aside, the short way
          const back = a.z < b.z ? a : b, other = back === a ? b : a;
          if (ox < oy) back.x += (back.x >= other.x ? 1 : -1) * ox; else back.y += (back.y >= other.y ? 1 : -1) * oy;
          clampIn(back);
        }
      }
      const turned = Math.min(1, (Math.abs(rot[0]) + Math.abs(rot[1])) / 0.35);
      out.forEach(o => {
        // a word further back that still sits under a nearer one fades, so the nearer one reads
        o.hid = out.some(b => b !== o && b.z > o.z && (([ox, oy]) => ox > 8 && oy > o.t.h * 0.3)(over(o, b)));
        o.t.s.style.transform = `translate(${o.x.toFixed(1)}px, ${o.y.toFixed(1)}px) translate(-50%, -50%) scale(${o.k.toFixed(3)})`;
        o.t.s.style.zIndex = String(Math.round((o.z + 2) * 100));
        o.t.s.style.setProperty('--o', o.hid ? '0.15' : o.t.ana ? (1 - 0.25 * turned).toFixed(2) : '1');
      });
    }
    function size() {
      const r = z.getBoundingClientRect(); dpr = Math.min(devicePixelRatio || 1, low ? 1.25 : 2);
      cw = r.width; ch = r.height;
      W = Math.max(1, Math.round(r.width * dpr)); H = Math.max(1, Math.round(r.height * dpr));
      if (cv.width !== W || cv.height !== H) { cv.width = W; cv.height = H; }
      gl.viewport(0, 0, W, H); measure();
    }
    function frame() {
      raf = 0; if (dead) return;
      const t = now();
      const bt = build < 0 ? 0 : Math.min(1, (t - build) / 2.4);
      // after a turn it settles back to the front by itself
      if (!drag) {
        if (t - lastMove > 0.25) { vy *= 0.9; vp *= 0.9; }
        yaw += vy; pitch += vp;
        if (t - lastMove > 1.2) { yaw *= 0.94; pitch *= 0.94; }
      }
      let sway = 0;
      if (sway0 >= 0) { const a = t - sway0; if (a < 4.2) sway = 0.32 * Math.sin(a * 1.5) * Math.sin(Math.PI * a / 4.2); else sway0 = -1; }
      ps += ((t < psT ? 1 : 0) - ps) * 0.12; if (ps < 0.002) ps = 0;
      gl.clearColor(0.02, 0.027, 0.047, 1); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
      gl.uniform2f(uRot, yaw + sway, pitch); gl.uniform1f(uAsp, W / H); gl.uniform1f(uSz, Math.max(1.5, W / (IW / STEP) * 1.5));
      gl.uniform1f(uB, bt); gl.uniform1f(uT, t); gl.uniform1f(uPs, ps); gl.uniform2f(uPp, px, py);
      gl.uniform4fv(uSh, new Float32Array(shocks.flat()));
      gl.drawArrays(gl.POINTS, 0, N);
      place([yaw + sway, pitch]);
      if (bt >= 1 && !f.classList.contains('built')) { f.classList.add('built'); sway0 = t; }
      const busy = bt < 1 || drag || sway0 >= 0 || ps > 0 || Math.abs(yaw) + Math.abs(pitch) > 0.002 || Math.abs(vy) + Math.abs(vp) > 1e-4
        || shocks.some(s => t - s[2] < 3);
      if (busy && seen) raf = requestAnimationFrame(frame);
      else if (!busy) { yaw = pitch = 0; }
    }
    const go = () => { if (!raf && !dead) raf = requestAnimationFrame(frame); };
    const off = () => {   // a lost context: back to the picture itself
      if (dead) return; dead = true; if (raf) cancelAnimationFrame(raf); raf = 0;
      cv.remove(); lab.remove(); f.classList.remove('d3', 'dusting'); f.classList.add('built'); if (hint) hint.textContent = oldHint;
    };
    cv.addEventListener('webglcontextlost', off);
    z.append(cv, lab); f.classList.add('d3');
    if (hint) hint.textContent = (document.documentElement.lang || '').startsWith('ja')
      ? (coarse ? '横になぞると回ります．触れると散り，また戻ります' : 'ドラッグで回ります．触れると散り，また戻ります')
      : (coarse ? 'Swipe sideways to turn it. Touch it and it scatters, then returns' : 'Drag to turn it. Touch it and it scatters, then returns');
    const start = () => {
      if (ready || dead) return;
      if (!setup()) { off(); return; }
      ready = true; size(); f.classList.add('dusting'); build = now(); go();
    };
    const io = new IntersectionObserver(es => {
      seen = es[0].isIntersecting;
      if (seen) { if (img.complete && img.naturalWidth) start(); else img.addEventListener('load', start, { once: true }); go(); }
    }, { threshold: 0.3 });
    io.observe(f);
    addEventListener('resize', () => { if (ready) { size(); go(); } });
    // pointer: drag turns it (a finger only sideways, so the page still scrolls); a hand over it, or a tap, scatters
    const at = e => { const r = z.getBoundingClientRect(); px = ((e.clientX - r.left) / r.width) * 2 - 1; py = 1 - ((e.clientY - r.top) / r.height) * 2; };
    z.addEventListener('pointerdown', e => {
      if (!ready) return; at(e);
      drag = { x: e.clientX, y: e.clientY, lx: e.clientX, ly: e.clientY, moved: 0, id: e.pointerId, touch: e.pointerType === 'touch' };
      if (!drag.touch) { try { z.setPointerCapture(e.pointerId); } catch {} }
      vy = vp = 0; go();
    });
    z.addEventListener('pointermove', e => {
      if (!ready) return; at(e);
      if (drag && drag.id === e.pointerId) {
        const dx = e.clientX - drag.lx, dy = e.clientY - drag.ly; drag.lx = e.clientX; drag.ly = e.clientY;
        drag.moved += Math.abs(dx) + Math.abs(dy);
        const k = 3.2 / Math.max(240, z.clientWidth);
        vy = dx * k; yaw = Math.max(-1.2, Math.min(1.2, yaw + vy));
        if (!drag.touch) { vp = dy * k; pitch = Math.max(-0.8, Math.min(0.8, pitch + vp)); }
        lastMove = now();
      } else if (e.pointerType !== 'touch') { psT = now() + 0.25; }   // a mouse passing over it
      go();
    });
    const end = e => {
      if (!drag || drag.id !== e.pointerId) return;
      const d = drag; drag = null; lastMove = now();
      if (e.type === 'pointerup' && d.moved < 8) { at(e); shocks[sk] = [px, py, now(), 0]; sk = (sk + 1) % 3; }
      go();
    };
    z.addEventListener('pointerup', end); z.addEventListener('pointercancel', end);
    z.addEventListener('pointerleave', e => { if (e.pointerType !== 'touch') psT = 0; go(); });
    return true;
  }

  function dust(f, z, img, label) {
    const cv = document.createElement('canvas'); cv.className = 'dust'; cv.setAttribute('aria-hidden', 'true'); z.append(cv);
    const ctx = cv.getContext('2d');
    let W = 0, H = 0, P = null, home = null, col = null, off = null, N = 0, buf = null, raf = 0;
    let mx = -1e4, my = -1e4, active = false, build = 0, built = false, seen = false;
    const STEP = 3, RAD = 90;
    function setup() {
      const r = z.getBoundingClientRect(); W = Math.round(r.width); H = Math.round(r.height);
      if (!W || !H || !img.naturalWidth) return false;
      cv.width = W; cv.height = H;
      const o = document.createElement('canvas'); o.width = W; o.height = H;
      const oc = o.getContext('2d'); oc.drawImage(img, 0, 0, W, H);
      let px; try { px = oc.getImageData(0, 0, W, H).data; } catch { return false; }
      const pts = [];
      for (let y = 0; y < H; y += STEP) for (let x = 0; x < W; x += STEP) { const i = (y * W + x) * 4; pts.push(x, y, px[i], px[i + 1], px[i + 2]); }
      N = pts.length / 5; home = new Float32Array(N * 2); col = new Uint8Array(N * 3); P = new Float32Array(N * 2); off = new Float32Array(N * 2);
      const cx = W / 2, cy = H / 2;
      for (let k = 0; k < N; k++) {
        home[k * 2] = pts[k * 5]; home[k * 2 + 1] = pts[k * 5 + 1];
        col[k * 3] = pts[k * 5 + 2]; col[k * 3 + 1] = pts[k * 5 + 3]; col[k * 3 + 2] = pts[k * 5 + 4];
        // each grain starts on a logarithmic spiral around the centre, far out, and falls home
        const th = Math.random() * 6.283 * 3, rr = 6 * Math.exp(0.18 * th) + Math.random() * 30;
        P[k * 2] = cx + Math.cos(th) * rr - home[k * 2]; P[k * 2 + 1] = cy + Math.sin(th) * rr * 0.7 - home[k * 2 + 1];
      }
      buf = ctx.createImageData(W, H);
      
      return true;
    }
    function draw(now) {
      raf = 0;
      const d = buf.data; d.fill(0);
      let moving = false;
      const t = Math.min(1, (now - build) / 2600);
      for (let k = 0; k < N; k++) {
        const hx = home[k * 2], hy = home[k * 2 + 1];
        let ox, oy;
        if (!built) {
          // assemble: grains nearer the centre arrive first
          const delay = Math.min(0.55, Math.hypot(hx - W / 2, hy - H / 2) / Math.max(W, H));
          const u = Math.max(0, Math.min(1, (t - delay) / (1 - delay))), e = 1 - Math.pow(1 - u, 3);
          ox = P[k * 2] * (1 - e); oy = P[k * 2 + 1] * (1 - e);
        } else {
          // scatter around the pointer, spring back home
          const dx = hx + off[k * 2] - mx, dy = hy + off[k * 2 + 1] - my, dd = dx * dx + dy * dy;
          let fx = -off[k * 2] * 0.035, fy = -off[k * 2 + 1] * 0.035;
          if (dd < RAD * RAD) { const dl = Math.sqrt(dd) || 1, s = (RAD - dl) / RAD * 2.2; fx += dx / dl * s + (Math.random() - .5) * .6; fy += dy / dl * s + (Math.random() - .5) * .6; }
          P[k * 2] = (P[k * 2] + fx) * 0.9; P[k * 2 + 1] = (P[k * 2 + 1] + fy) * 0.9;
          off[k * 2] += P[k * 2]; off[k * 2 + 1] += P[k * 2 + 1];
          ox = off[k * 2]; oy = off[k * 2 + 1];
          const far = Math.abs(ox) + Math.abs(oy) > 0.6;
          if (far) moving = true;
          const near = (hx - mx) * (hx - mx) + (hy - my) * (hy - my) < (RAD + 30) * (RAD + 30);
          if (!far && !near) continue;   // the picture itself shows there
        }
        const x = (hx + ox) | 0, y = (hy + oy) | 0;
        if (x < 0 || y < 0 || x >= W - 1 || y >= H - 1) continue;
        const c = k * 3;
        for (let j = 0; j < 2; j++) { const i = ((y + j) * W + x) * 4; d[i] = col[c]; d[i + 1] = col[c + 1]; d[i + 2] = col[c + 2]; d[i + 3] = 255; d[i + 4] = col[c]; d[i + 5] = col[c + 1]; d[i + 6] = col[c + 2]; d[i + 7] = 255; }
      }
      ctx.putImageData(buf, 0, 0);
      if (!built) {
        if (t >= 1) { built = true; f.classList.add('built'); }
        raf = requestAnimationFrame(draw); return;
      }
      if (moving || active) raf = requestAnimationFrame(draw);
    }
    const go = () => { if (!raf) raf = requestAnimationFrame(draw); };
    const start = () => {
      if (seen) return; seen = true;
      if (!setup()) { f.classList.add('built'); return; }
      f.classList.add('dusting'); build = performance.now(); go();
    };
    const io = new IntersectionObserver(es => { if (es[0].isIntersecting) { if (img.complete) start(); else img.addEventListener('load', start, { once: true }); } }, { threshold: 0.45 });
    io.observe(f);
    const at = e => { const r = z.getBoundingClientRect(); mx = (e.clientX - r.left) * W / r.width; my = (e.clientY - r.top) * H / r.height;
      z.style.setProperty('--mx', (e.clientX - r.left) + 'px'); z.style.setProperty('--my', (e.clientY - r.top) + 'px'); };
    z.addEventListener('pointermove', e => { if (!built) return; at(e); active = true; f.classList.add('touching'); go(); });
    z.addEventListener('pointerdown', e => { if (!built) return; at(e); active = true; f.classList.add('touching'); go(); });
    const leave = () => { active = false; mx = my = -1e4; f.classList.remove('touching'); go(); };
    ['pointerleave', 'pointercancel', 'pointerup'].forEach(t => z.addEventListener(t, e => { if (t !== 'pointerup' || e.pointerType === 'touch') leave(); }));
  }

  /* ---------- the name: his old "text made of spikes" (each pixel of the letters is a
     short line pushed around by planets on Lissajous orbits, one of them the pointer),
     drawn as a field around the letters; a letter glitches when touched; and "& an alien"
     melts into "I am you" through the old threshold filter while the pointer is on the name. ---------- */
  (() => {
    const h1 = document.querySelector('[data-field]'); if (!h1) return;
    const target = h1.querySelector('.reveal') || h1;
    if (!target.querySelector('.ch')) {
      const txt = target.textContent; target.textContent = '';
      [...txt].forEach(c => { if (/\s/.test(c)) { target.append(c); return; } const s = document.createElement('span'); s.className = 'ch nf'; s.textContent = c; target.append(s); });
    }
    // touch a letter: it glitches for a moment
    if (!reduce) target.querySelectorAll('.ch').forEach(ch => ch.addEventListener('pointerenter', () => {
      if (!ch.animate) return;
      ch.animate([{ translate: '0 0', textShadow: 'none' }, { translate: '-.04em 0', textShadow: '.06em 0 rgba(255,60,90,.8), -.06em 0 rgba(60,220,255,.8)' },
        { translate: '.03em -.02em', textShadow: '-.04em 0 rgba(255,60,90,.7), .05em 0 rgba(60,220,255,.7)' }, { translate: '0 0', textShadow: 'none' }],
        { duration: 360, easing: 'steps(4)' });
    }));
    // "& an alien" ⇄ "I am you": the words come apart into grains, the grains fly along curved
    // paths (left to right, like a wave passing) and settle into the other words, which then
    // decode out of noise. It runs on its own every few seconds while the name is in view, and
    // at once when the pointer comes onto the name or it is tapped.
    const mo = document.querySelector('.alias .morph');
    if (mo && !reduce) {
      const alias = mo.parentElement, s1 = mo.children[0], A = ['& an alien', 'I am you'], PADX = 70, PADY = 44;
      const fx = document.createElement('canvas'); fx.className = 'alias-fx'; fx.setAttribute('aria-hidden', 'true'); alias.append(fx);
      const fc = fx.getContext('2d');
      let have = 0, busy = false, inView = false, last = performance.now();
      const sample = str => {
        const cs = getComputedStyle(s1), S = 4, fs = parseFloat(cs.fontSize);
        const o = document.createElement('canvas'), oc = o.getContext('2d');
        oc.font = `${cs.fontWeight} ${fs * S}px ${cs.fontFamily}`;
        const w = Math.ceil(oc.measureText(str).width) + 8, h = Math.ceil(fs * S * 1.5);
        o.width = w; o.height = h; oc.font = `${cs.fontWeight} ${fs * S}px ${cs.fontFamily}`; oc.letterSpacing = cs.letterSpacing && cs.letterSpacing !== 'normal' ? (parseFloat(cs.letterSpacing) * S) + 'px' : '0px';
        oc.fillStyle = '#fff'; oc.textBaseline = 'middle'; oc.fillText(str, 0, h / 2);
        const d = oc.getImageData(0, 0, w, h).data, out = [];
        for (let y = 0; y < h; y += 2) for (let x = 0; x < w; x += 2) if (d[(y * w + x) * 4 + 3] > 120) out.push([x / S, y / S - fs * .75 + s1.offsetHeight / 2]);
        out.sort((p, q) => p[0] - q[0]);
        return out;
      };
      const GL = '█▓▒░/\\|<>*+#01';
      const decode = str => { let f = 0; const n = str.length + 6;
        const st = () => { f++; s1.textContent = [...str].map((c, k) => k < f - 4 ? c : (c === ' ' ? ' ' : GL[(Math.random() * GL.length) | 0])).join(''); if (f < n) setTimeout(st, 38); else s1.textContent = str; }; st(); };
      const to = i => {
        if (busy || i === have) return; busy = true; last = performance.now();
        const a = sample(A[have]), b = sample(A[i]), N = Math.min(420, Math.max(a.length, b.length));
        const ar = s1.getBoundingClientRect(), al = alias.getBoundingClientRect();
        const ox = ar.left - al.left + PADX, oy = ar.top - al.top + PADY;
        const W = Math.ceil(al.width + PADX * 2 + 80), H = Math.ceil(al.height + PADY * 2), d = Math.min(2, devicePixelRatio || 1);
        Object.assign(fx.style, { left: -PADX + 'px', top: -PADY + 'px', width: W + 'px', height: H + 'px' });
        fx.width = W * d; fx.height = H * d; fc.setTransform(d, 0, 0, d, 0, 0);
        const span = Math.max(a[a.length - 1] ? a[a.length - 1][0] : 1, 1);
        const G = Array.from({ length: N }, (_, j) => { const p = a[Math.floor(j * a.length / N)] || [0, 0], q = b[Math.floor(j * b.length / N)] || [0, 0];
          const lift = (Math.random() - .5) * 2.2, swirl = (Math.random() - .5) * 130;
          return { x0: p[0] + ox, y0: p[1] + oy, x1: q[0] + ox, y1: q[1] + oy, cx: (p[0] + q[0]) / 2 + ox + swirl, cy: (p[1] + q[1]) / 2 + oy + lift * (PADY - 6),
            dl: (p[0] / span) * .38 + Math.random() * .08, warm: Math.random() < .1 }; });
        mo.classList.add('gone');
        const t0 = performance.now(), DUR = 1500;
        const ease = x => x < .5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2;
        const fr = now => {
          const k = (now - t0) / DUR; fc.clearRect(0, 0, W, H); fc.globalCompositeOperation = 'lighter';
          for (const g of G) {
            const u = Math.max(0, Math.min(1, (k - g.dl) / .55)), e = ease(u), v = 1 - e;
            const x = v * v * g.x0 + 2 * v * e * g.cx + e * e * g.x1, y = v * v * g.y0 + 2 * v * e * g.cy + e * e * g.y1;
            const fly = Math.sin(u * Math.PI), al2 = .55 + .45 * fly;
            fc.fillStyle = g.warm ? `rgba(255, 200, 140, ${al2})` : `rgba(120, 225, 255, ${al2})`;
            const sz = .9 + fly * 1.1; fc.fillRect(x - sz / 2, y - sz / 2, sz, sz);
          }
          fc.globalCompositeOperation = 'source-over';
          if (k < 1) requestAnimationFrame(fr);
          else { have = i; mo.classList.remove('gone'); decode(A[i]); setTimeout(() => fc.clearRect(0, 0, W, H), 60); setTimeout(() => (busy = false), 400); }
        };
        requestAnimationFrame(fr);
      };
      h1.addEventListener('pointerenter', () => to(1)); h1.addEventListener('pointerleave', () => to(0));
      h1.addEventListener('click', () => to(have ? 0 : 1));
      new IntersectionObserver(es => { inView = es[0].isIntersecting; }).observe(alias);
      setInterval(() => { if (inView && !document.hidden && performance.now() - last > 4200) to(have ? 0 : 1); }, 600);
    }
    if (reduce) return;
    const cv = document.createElement('canvas'); cv.className = 'namefield'; cv.setAttribute('aria-hidden', 'true');
    h1.parentElement.insertBefore(cv, h1);
    const ctx = cv.getContext('2d');
    const DPR = Math.min(2, window.devicePixelRatio || 1), PAD = 48;
    let W = 0, H = 0, ox = 0, oy = 0, pts = null, vel = null, N = 0, L = 10, run = false, raf = 0, T = 0;
    const planets = [{ x: -1e4, y: -1e4, g: 3000, me: true }, { g: 500 }, { g: 500 }, { g: 500 }];
    const a = Math.round(Math.random() + 2), b = Math.round(Math.random() + 2);
    function setup() {
      const pr = h1.parentElement.getBoundingClientRect(), r = target.getBoundingClientRect();
      ox = r.left - pr.left - PAD; oy = r.top - pr.top - PAD; W = Math.round(r.width + PAD * 2); H = Math.round(r.height + PAD * 2);
      Object.assign(cv.style, { left: ox + 'px', top: oy + 'px', width: W + 'px', height: H + 'px' });
      cv.width = Math.round(W * DPR); cv.height = Math.round(H * DPR);
      const cs = getComputedStyle(target), fs = parseFloat(cs.fontSize); L = Math.max(4, fs * 0.085);
      const o = document.createElement('canvas'); o.width = W; o.height = H; const oc = o.getContext('2d');
      oc.font = `${cs.fontWeight} ${cs.fontSize} ${cs.fontFamily}`; oc.strokeStyle = '#fff'; oc.lineWidth = 1; oc.textBaseline = 'alphabetic';
      target.querySelectorAll('.ch').forEach(ch => {
        const q = ch.getBoundingClientRect(), mt = oc.measureText(ch.textContent);
        const asc = mt.fontBoundingBoxAscent || fs * .8, desc = mt.fontBoundingBoxDescent || fs * .2;
        const base = q.top + (q.height - (asc + desc)) / 2 + asc;
        oc.strokeText(ch.textContent, q.left - r.left + PAD, base - r.top + PAD);
      });
      const d = oc.getImageData(0, 0, W, H).data, all = [];
      for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) if (d[(y * W + x) * 4 + 3] > 100) all.push(x, y);
      const keep = Math.max(1, Math.round(all.length / 2 / 2600));
      pts = []; for (let i = 0; i < all.length; i += 2 * keep) pts.push(all[i], all[i + 1]);
      N = pts.length / 2; pts = Float32Array.from(pts); vel = new Float32Array(N * 2);
      for (let k = 0; k < N; k++) vel[k * 2 + 1] = L;
    }
    function frame(now) {
      raf = 0; if (!run) return;
      T = now / 50;
      ctx.setTransform(DPR, 0, 0, DPR, 0, 0); ctx.clearRect(0, 0, W, H);
      for (let i = 1; i < planets.length; i++) {
        const ang = Math.PI * 2 / (planets.length - 1) * i;
        planets[i].x = (W / 2.2) * Math.sin(a * T / 100 + ang) + W / 2; planets[i].y = (H / 2.2) * Math.sin(b * T / 100 + ang) + H / 2;
      }
      const hue = 198 + Math.sin(now / 2400) * 20;
      ctx.strokeStyle = `hsla(${hue}, 55%, 74%, .42)`; ctx.lineWidth = 1 / DPR * 1.4; ctx.beginPath();
      for (let k = 0; k < N; k++) {
        const x = pts[k * 2], y = pts[k * 2 + 1];
        let vx = vel[k * 2], vy = vel[k * 2 + 1];
        for (const p of planets) { const dx = x - p.x, dy = y - p.y, l = Math.hypot(dx, dy) || 1, g = Math.min(p.g / l, 40); vx += dx / l * g; vy += dy / l * g; }
        const vl = Math.hypot(vx, vy) || 1; if (vl > L) { vx = vx / vl * L; vy = vy / vl * L; }
        vel[k * 2] = vx; vel[k * 2 + 1] = vy;
        ctx.moveTo(x, y); ctx.lineTo(x + vx, y + vy);
      }
      ctx.stroke();
      ctx.fillStyle = 'rgba(219,219,219,.9)';
      for (let i = 1; i < planets.length; i++) { ctx.beginPath(); ctx.arc(planets[i].x, planets[i].y, 2.4, 0, 6.283); ctx.fill(); }
      raf = requestAnimationFrame(frame);
    }
    const hero = h1.closest('section') || document.body;
    hero.addEventListener('pointermove', e => { const r = cv.getBoundingClientRect(); planets[0].x = e.clientX - r.left; planets[0].y = e.clientY - r.top; });
    hero.addEventListener('pointerleave', () => { planets[0].x = planets[0].y = -1e4; });
    const begin = () => { try { setup(); } catch { return; } cv.classList.add('on');
      new IntersectionObserver(es => { run = es[0].isIntersecting && !document.hidden; if (run && !raf) raf = requestAnimationFrame(frame); }).observe(cv); };
    // wait for the web font and for the letters to settle, so the field matches them
    const chs = target.querySelectorAll('.ch'), lastCh = chs[chs.length - 1];
    let begun = false; const once = () => { if (!begun) { begun = true; begin(); } };
    (document.fonts ? document.fonts.ready : Promise.resolve()).then(() => {
      if (lastCh && getComputedStyle(lastCh).animationName === 'settle') { lastCh.addEventListener('animationend', () => setTimeout(once, 60), { once: true }); setTimeout(once, 3200); }
      else setTimeout(once, 200);
    });
    let rt = 0; addEventListener('resize', () => { clearTimeout(rt); rt = setTimeout(() => { try { setup(); } catch {} }, 200); });
    document.addEventListener('visibilitychange', () => { run = !document.hidden && cv.classList.contains('on'); if (run && !raf) raf = requestAnimationFrame(frame); });
  })();

  /* ---------- the Moon in the hero: a faint torch. Where the pointer (or a finger) is, a soft
     warm circle brightens the lunar surface a little, as if a flashlight were held to it. It is
     a brighter copy of the same picture, shown only inside a circle, so dark sky stays dark. ---------- */
  (() => {
    const moon = document.querySelector('.hero .moon'), img = moon && moon.querySelector('img');
    if (!img || reduce) return;
    const hero = moon.closest('.hero') || moon.parentElement;
    const lit = document.createElement('img'); lit.className = 'moon-lit'; lit.alt = ''; lit.setAttribute('aria-hidden', 'true'); lit.decoding = 'async';
    const copy = () => { const u = img.currentSrc || img.getAttribute('src'); if (u && lit.src !== u) lit.src = u; };
    if (img.complete) copy(); img.addEventListener('load', copy);
    // on the night side the picture is black, so a faint warm wash, kept inside the Moon's disc,
    // shows the beam there too
    const glow = document.createElement('div'); glow.className = 'moon-glow'; glow.setAttribute('aria-hidden', 'true');
    img.after(lit, glow);
    let tx = -999, ty = -999, x = -999, y = -999, raf = 0, on = false, off = 0;
    const frame = () => {
      raf = 0;
      if (x < -900) { x = tx; y = ty; } else { x += (tx - x) * .18; y += (ty - y) * .18; }
      moon.style.setProperty('--tx', x.toFixed(1) + 'px'); moon.style.setProperty('--ty', y.toFixed(1) + 'px');
      if (on && (Math.abs(tx - x) > .3 || Math.abs(ty - y) > .3)) raf = requestAnimationFrame(frame);
    };
    const aim = e => {
      copy(); const r = lit.getBoundingClientRect();
      tx = e.clientX - r.left; ty = e.clientY - r.top;
      if (!on) { on = true; moon.classList.add('torch'); }
      clearTimeout(off); if (!raf) raf = requestAnimationFrame(frame);
    };
    const dim = delay => { clearTimeout(off); off = setTimeout(() => { on = false; moon.classList.remove('torch'); x = -999; }, delay); };
    hero.addEventListener('pointermove', aim);
    hero.addEventListener('pointerdown', aim);
    hero.addEventListener('pointerleave', () => dim(0));
    hero.addEventListener('pointerup', e => { if (e.pointerType !== 'mouse') dim(1400); });
    hero.addEventListener('pointercancel', () => dim(600));
  })();

  /* ---------- the fusion programme's thumbnail: when it scrolls into view, a plasma front
     sweeps across it from left to right, like a confined current lighting up, and leaves
     the picture behind it. A faint filament crosses again on hover. The video itself still
     loads only when it is played. ---------- */
  document.querySelectorAll('.vthumb').forEach(b => {
    const cv = b.querySelector('canvas.plasma'); if (!cv) return;
    if (reduce) { cv.remove(); b.classList.add('lit'); return; }
    const ctx = cv.getContext('2d');
    let W = 0, H = 0, raf = 0, start = 0, mode = 0, dur = 1;   // mode 1: the first sweep, 2: a faint pass on hover
    const size = () => { const d = Math.min(devicePixelRatio || 1, 2); W = b.clientWidth; H = b.clientHeight; cv.width = Math.round(W * d); cv.height = Math.round(H * d); ctx.setTransform(d, 0, 0, d, 0, 0); };
    const ease = x => x < .5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2;
    const run = (m, ms) => { mode = m; dur = ms; start = performance.now(); size(); if (!raf) raf = requestAnimationFrame(frame); };
    const frame = now => {
      raf = 0;
      const k = Math.min(1, (now - start) / dur), e = ease(k), fx = -0.12 * W + e * 1.3 * W, t = now / 1000;
      ctx.clearRect(0, 0, W, H);
      if (mode === 1) {
        // ahead of the front: still dark, crossed by faint field lines
        ctx.fillStyle = 'rgba(2, 5, 11, .9)'; ctx.fillRect(Math.max(0, fx), 0, W, H);
        ctx.strokeStyle = 'rgba(66, 192, 226, .16)'; ctx.lineWidth = 1;
        for (let j = 1; j < 9; j++) {
          const y0 = H * j / 9; ctx.beginPath();
          for (let x = Math.max(0, fx); x <= W; x += 8) ctx.lineTo(x, y0 + Math.sin(x * .03 + j + t * 2) * 3);
          ctx.stroke();
        }
      }
      // the front itself: many thin filaments, brighter at the core, added light on light
      ctx.globalCompositeOperation = 'lighter';
      const strength = mode === 1 ? 1 : .45, wide = mode === 1 ? 26 : 14;
      for (let i = 0; i < (mode === 1 ? 70 : 34); i++) {
        const ph = i * 1.7, x0 = fx + Math.sin(ph + t * 3) * wide * .6;
        ctx.beginPath();
        for (let y = 0; y <= H; y += 6) ctx.lineTo(x0 + Math.sin(y * .045 + ph + t * 7) * wide * .5 + Math.sin(y * .13 + ph * 2 - t * 11) * 3, y);
        const a = (.05 + .06 * Math.random()) * strength;
        ctx.strokeStyle = i % 9 === 0 ? `rgba(255, 196, 120, ${a * 1.6})` : `rgba(120, 220, 255, ${a})`;
        ctx.lineWidth = i % 5 === 0 ? 2 : 1; ctx.stroke();
      }
      const g = ctx.createLinearGradient(fx - wide * 2, 0, fx + wide * 2, 0);
      g.addColorStop(0, 'rgba(66,192,226,0)'); g.addColorStop(.5, `rgba(200,240,255,${.35 * strength})`); g.addColorStop(1, 'rgba(66,192,226,0)');
      ctx.fillStyle = g; ctx.fillRect(fx - wide * 2, 0, wide * 4, H);
      ctx.globalCompositeOperation = 'source-over';
      if (mode === 1 && e > .45) b.classList.add('lit');
      if (k < 1) raf = requestAnimationFrame(frame); else { ctx.clearRect(0, 0, W, H); mode = 0; }
    };
    b.classList.add('arm'); size(); ctx.fillStyle = 'rgba(2, 5, 11, .9)'; ctx.fillRect(0, 0, W, H);   // dark until the front reaches it
    const io = new IntersectionObserver(es => { if (es[0].isIntersecting) { io.disconnect(); run(1, 1900); } }, { threshold: .45 });
    io.observe(b);
    b.addEventListener('pointerenter', e => { if (e.pointerType === 'mouse' && b.classList.contains('lit') && !mode) run(2, 1100); });
  });

  /* ---------- waves that never fade (the text just before: in the quantum vacuum nothing
     attenuates, so a wave would exist forever and past, present and future overlap).
     A field of points; every touch starts a circular wave whose height never weakens.
     Old waves are never removed (beyond a cap the oldest one folds into the newest), so the
     field keeps the interference of everything that has happened in it. ---------- */
  /* ---------- the wave figure as moon to earth (2026-12-21): the Earth near and the Moon far off, both drawn as
     points on a grid like a display (the Earth's land lit; the Moon's highlands lit, its maria dark, its big craters
     as rings, its near side to us). Dotted meridians and parallels; the far side shows faintly through; a few
     satellites on dotted orbits. A tap sends a bright ring across the near globe, and from that spot its points come
     loose and stream away to gather again small and far off, while the far Moon's points fly in and gather near:
     a trip to the Moon. The next tap goes home. One colour (cyan) with a faint magenta in flight. Drag sideways (or
     with a mouse, any way) to turn the near globe. Two WebGL draws of points (the far body uses few of them); fewer
     points on a phone and fewer again on a weak one. Reduced motion gets one still frame. ---------- */
  const globeStart = fig => {
    const cv = fig.querySelector('canvas'); if (!cv) return false;
    const gl = cv.getContext('webgl2', { antialias: false, alpha: false, powerPreference: 'low-power' });
    if (!gl) return false;
    const VS = `#version 300 es
precision highp float;
in vec4 a;                 // xyz: direction on the sphere, w: 0..1 random (2..3 = a grid line, 4..5 = a star,
                           // 6..7 = a satellite: x its orbit, y where on it, z 1 for the satellite itself and 0 for its path)
uniform mat3 Rm;           // turn of this body
uniform vec2 Asp;          // x scale, y scale (clip space per unit of the near Earth's radius)
uniform float T, Px, Mt, Ls, B, First;   // Mt: when the trip began; Ls: the last tap; B: this body (0 the Moon, 1 the Earth); First: the first draw (stars)
uniform vec3 P0, P1;       // this body's place before and after the trip: x, y (in Earth radii), size
uniform vec3 Mo;           // where the trip started (the tap)
uniform int N;
uniform vec4 S[8];         // waves: direction xyz, born (s)
uniform float Sb[8];       // the body each wave is on
uniform sampler2D Tg;      // r: the Moon's brightness, g: its crater rims, b: the Earth's land
out vec3 col; out float al;
const float PI = 3.14159265;
float h1(float x) { return fract(sin(x * 91.3458) * 47453.5453); }
void main() {
  float w = a.w, kind = floor(w * 0.5); float rnd = fract(w);
  col = vec3(0.0); al = 0.0; gl_PointSize = 0.0; gl_Position = vec4(2.0, 2.0, 0.0, 1.0);
  float rb = B > 0.5 ? 1.0 : 0.78;
  if (kind >= 3.0) {          // satellites: a bright point on an inclined orbit with a dotted trail behind it,
    int o = int(a.x + 0.5);     // hidden behind its body; the Moon has two (one polar), the Earth four (three low, one high)
    if ((o < 2 ? 0.0 : 1.0) != B) return;
    float qg = clamp((T - Mt) / 2.6, 0.0, 1.0), qgs = smoothstep(0.15, 0.85, qg);
    float on = 1.0 - smoothstep(0.0, 0.2, qg) * (1.0 - smoothstep(0.75, 1.0, qg));   // they fade on the way and come back
    vec2 ctr = mix(P0.xy, P1.xy, qgs); float sc = exp(mix(log(P0.z), log(P1.z), qgs));
    float OR[6] = float[6](1.25, 1.5, 1.12, 1.17, 1.32, 1.78), OI[6] = float[6](1.53, 0.5, 0.9, 1.71, 0.49, 0.14);
    float ON[6] = float[6](0.35, 1.9, 0.0, 1.05, 3.5, 5.2), OSp[6] = float[6](0.33, -0.21, 0.52, 0.47, 0.36, 0.15);
    float th0 = a.y * 6.2831853, thh = T * OSp[o] + float(o) * 1.7;
    float ang = a.z > 0.5 ? thh : th0, si = sin(OI[o]), ci = cos(OI[o]), sn = sin(ON[o]), cn = cos(ON[o]);
    vec3 v = vec3(cos(ang), 0.0, sin(ang)); v = vec3(v.x, v.z * si, v.z * ci); v = vec3(v.x * cn + v.z * sn, v.y, -v.x * sn + v.z * cn);
    vec3 wl = Rm * (v * OR[o] * rb) * sc;
    float persp = 6.0 / (6.0 - wl.z);
    gl_Position = vec4((ctr.x + wl.x * persp) * Asp.x, (ctr.y + wl.y * persp) * Asp.y, 0.0, 1.0);
    float behind = wl.z < 0.0 && length(wl.xy) < rb * sc * 0.99 ? 1.0 : 0.0;
    float dt = mod((thh - th0) * sign(OSp[o]), 6.2831853) / 6.2831853, trail = dt < 0.3 ? pow(1.0 - dt / 0.3, 2.0) : 0.0;
    float b = a.z > 0.5 ? 2.4 : 0.1 + 0.9 * trail;
    col = (a.z > 0.5 ? vec3(0.75, 1.0, 1.0) : vec3(0.25, 0.8, 1.0)) * b * on;
    float ps = Px * (a.z > 0.5 ? 1.7 : 0.5 + 0.3 * trail) * persp * max(sc, 0.35);
    gl_PointSize = (on < 0.02 || behind > 0.5 || (a.z < 0.5 && sc < 0.3)) ? 0.0 : max(ps, 1.0);
    return;
  }
  if (kind >= 2.0) {          // a faint star behind
    if (First < 0.5) return;
    vec2 qd = a.xy / Asp;
    gl_Position = vec4(a.x, a.y, 0.0, 1.0); gl_PointSize = dot(qd, qd) < 1.1 ? 0.0 : Px * (0.5 + 0.6 * rnd);
    col = vec3(0.35, 0.6, 0.7) * (0.12 + 0.3 * rnd * rnd) * (0.8 + 0.2 * sin(T * (0.5 + rnd) + rnd * 40.0)); al = 1.0; return;
  }
  vec3 n = normalize(a.xyz);
  bool line = kind >= 1.0;
  // the trip: starting where it was tapped, each point comes loose on its own path, streams along with the others
  // toward the body's new place, and gathers there again (about 2.6 s in all)
  float th = acos(clamp(dot(n, Mo), -1.0, 1.0));
  float q = clamp(((T - Mt) - th * 0.12 - rnd * 0.4) / 2.0, 0.0, 1.0);
  float env = smoothstep(0.0, 0.3, q) * (1.0 - smoothstep(0.6, 1.0, q));
  float qs = smoothstep(0.15, 0.85, q);
  vec2 ctr = mix(P0.xy, P1.xy, qs); float sc = exp(mix(log(P0.z), log(P1.z), qs));
  // the far body is small: it shows only some of its points, each a little larger
  float keep = clamp(sc * 1.6, 0.22, 1.0);
  if (rnd > keep || (line && sc < 0.3)) return;
  vec3 off = vec3(0.0);
  if (env > 0.0) {
    vec3 rv = normalize(vec3(h1(rnd * 31.7 + a.x * 3.1), h1(rnd * 57.3 + a.y * 5.7), h1(rnd * 12.9 + a.z * 7.3)) * 2.0 - 1.0 + n * 0.7);
    float far = 0.12 + 0.8 * pow(h1(rnd * 91.7 + a.x + a.z), 2.5);   // most stay near, a few fly far
    vec3 cax = normalize(cross(rv, n) + vec3(1e-4));
    float cang = env * (h1(rnd * 7.7 + a.y) - 0.5) * 2.4;            // a little curl in flight
    off = rv * far * env * max(P0.z, P1.z);
    off = off * cos(cang) + cross(cax, off) * sin(cang) + cax * dot(cax, off) * (1.0 - cos(cang));
    vec2 way = P1.xy - P0.xy;   // and a streak along the way, so the cloud reads as a stream
    off.xy += way * (h1(rnd * 17.3 + a.z) - 0.5) * 0.4 * env;
  }
  // the waves on this body: from each tap a bright ring runs out across the grid to the far side and back,
  // again and again, fading to a faint ring that stays; near the ring a few cells flicker like data
  float ring = 0.0, near = 0.0;
  for (int i = 0; i < 8; i++) {
    if (i >= N) break;
    if (abs(Sb[i] - B) > 0.5) continue;
    float s = acos(clamp(dot(n, S[i].xyz), -1.0, 1.0)), age = T - S[i].w;
    if (age < 0.0) continue;
    float p = mod(age * 0.42, 2.0 * PI), s0 = p < PI ? p : 2.0 * PI - p;
    float dd = (s - s0) / 0.045, g = exp(-dd * dd) * (0.3 + 0.7 * exp(-age / 7.0));
    ring += g; near += exp(-abs(s - s0) / 0.12) * exp(-age / 5.0);
  }
  vec3 wl = (Rm * (n * rb) + off) * sc, N3 = Rm * n;
  float persp = 6.0 / (6.0 - wl.z);
  gl_Position = vec4((ctr.x + wl.x * persp) * Asp.x, (ctr.y + wl.y * persp) * Asp.y, 0.0, 1.0);
  vec2 uv = vec2(atan(n.x, n.z) / (2.0 * PI) + 0.5, 0.5 - asin(n.y) / PI);
  vec3 m = textureLod(Tg, uv, 0.0).rgb;
  float e = B;
  // what each cell shows: the Moon by its brightness and crater rims, the Earth by its land and coast
  float hl = smoothstep(0.25, 0.5, m.r), bm = mix(0.03, 0.5 + 0.45 * (m.r - 0.6), hl) * (1.0 - m.g) + 1.7 * m.g * m.g, sm = mix(0.5, 0.85, hl) + 0.5 * m.g;
  float coast = 1.0 - abs(m.b * 2.0 - 1.0);
  float be = mix(0.07, 0.8, smoothstep(0.35, 0.65, m.b)) + 0.3 * coast, se = mix(0.45, 1.0, smoothstep(0.3, 0.6, m.b));
  float b = mix(bm, be, e), sz = mix(sm, se, e);
  vec3 hue = mix(mix(vec3(0.4, 0.75, 1.0), vec3(0.6, 1.0, 1.0), m.g), vec3(0.2, 0.95, 1.0), e);   // the crater rims a little paler
  if (line) { b = mix(0.13, 0.2, e) * smoothstep(0.3, 0.6, sc); sz = 0.55; hue = vec3(0.25, 0.7, 1.0); }
  // a soft light from the upper left and a glow at the edge, so it reads as round; the far side shows faintly through
  vec3 sun = normalize(vec3(-0.55, 0.35, 0.75));
  float lam = dot(N3, sun), facing = N3.z;
  float back = env < 0.25 && facing < 0.0 ? 1.0 : 0.0;
  float lit = mix(0.3 + 0.7 * smoothstep(-0.3, 0.55, lam), 0.35 + 0.65 * smoothstep(-0.35, 0.7, lam), e);   // on the Moon a hint of the line between day and night
  vec3 c = hue * b * lit;
  c += vec3(0.2, 0.75, 1.0) * pow(1.0 - abs(facing), 5.0) * 0.18 * (line ? 0.6 : 1.0);   // the edge
  float city = step(0.965, h1(rnd * 113.0 + a.x * 7.0)) * step(0.6, m.b) * e * (line ? 0.0 : 1.0);
  c = mix(c, vec3(1.0, 0.3, 0.75) * 0.55 * lit, city * 0.7);   // a few cells on the land in the accent colour
  float fl = step(0.82, h1(floor(T * 14.0) + rnd * 37.0)) * min(near, 1.0);   // data flicker near a ring
  c *= 1.0 + fl * (h1(rnd * 5.1 + floor(T * 14.0)) > 0.5 ? 0.9 : -0.6);
  c += vec3(0.5, 1.0, 1.0) * min(ring, 1.2) * 1.4;   // the ring itself
  // after a tap, one scan line runs down the picture
  float sa = (T - Ls) / 1.3, sy = 1.0 - 2.0 * sa, sl = (sa > 0.0 && sa < 1.0) ? exp(-pow(((ctr.y + wl.y * persp) * Asp.y - sy) / 0.03, 2.0)) : 0.0;
  c *= 1.0 + 0.8 * sl;
  c = mix(c, vec3(0.85, 0.3, 0.8) * (0.12 + 0.5 * b) * (0.5 + rnd), env * 0.5 * step(0.55, rnd));   // some points turn magenta in flight
  if (back > 0.5) { c *= line ? 0.3 : 0.05; sz *= 0.8; }
  col = c; al = (back > 0.5 || line) ? 0.0 : 1.0;   // the far side and the grid lines only add light
  gl_PointSize = max(1.0, Px * sz * (1.0 + env * 0.6 * rnd + 0.6 * min(ring, 1.0)) * persp * rb * sc / sqrt(keep));
}`;

    const FS = `#version 300 es
precision mediump float;
in vec3 col; in float al; out vec4 o;
void main() { vec2 p = gl_PointCoord * 2.0 - 1.0; float d = dot(p, p); if (d > 1.0) discard;
  float k = 1.0 - smoothstep(0.4, 1.0, d); vec3 c = col / (1.0 + col * 0.6); o = vec4(pow(c, vec3(1.0 / 2.2)) * k, k * al); }`;
    const sh = (t, s) => { const x = gl.createShader(t); gl.shaderSource(x, s); gl.compileShader(x); if (!gl.getShaderParameter(x, gl.COMPILE_STATUS)) { console.warn(gl.getShaderInfoLog(x)); return null; } return x; };
    const vs = sh(gl.VERTEX_SHADER, VS), fs = sh(gl.FRAGMENT_SHADER, FS);
    if (!vs || !fs) return false;
    const pr = gl.createProgram(); gl.attachShader(pr, vs); gl.attachShader(pr, fs); gl.bindAttribLocation(pr, 0, 'a'); gl.linkProgram(pr);
    if (!gl.getProgramParameter(pr, gl.LINK_STATUS)) return false;
    gl.useProgram(pr);
    const U = {}; ['Rm', 'Asp', 'T', 'Px', 'Mt', 'Ls', 'B', 'First', 'P0', 'P1', 'Mo', 'N', 'S', 'Sb', 'Tg'].forEach(k => U[k] = gl.getUniformLocation(pr, k));

    const small = matchMedia('(pointer: coarse)').matches || innerWidth < 761, low = !!window.LOWPOWER, still = reduce;
    // the grid: cells every GS degrees (rings of latitude, each with as many cells as fit), and dotted
    // meridians and parallels every GL degrees
    const GS = low ? 3.4 : small ? 2.2 : 1.5, GL = low ? 30 : 15, GD = GS * (low ? 0.7 : 0.55), NS = low ? 100 : 300;
    const pts = [];
    const put = (la, lo, w) => { const p = la * Math.PI / 180, l = lo * Math.PI / 180; pts.push(Math.cos(p) * Math.sin(l), Math.sin(p), Math.cos(p) * Math.cos(l), w); };
    for (let i = 0; i < NS; i++) pts.push(Math.random() * 2 - 1, Math.random() * 2 - 1, 0, 4 + Math.random() * 0.999);   // stars first, behind
    for (let la = -90 + GS / 2; la < 90; la += GS) {
      const n = Math.max(1, Math.round(360 * Math.cos(la * Math.PI / 180) / GS));
      for (let j = 0; j < n; j++) put(la, (j + 0.5) * 360 / n - 180, Math.random() * 0.999);
    }
    for (let lo = -180; lo < 180; lo += GL) for (let la = -90 + GD; la < 90; la += GD) put(la, lo, 2 + Math.random() * 0.999);
    for (let la = -90 + GL; la < 90; la += GL) { const n = Math.round(360 * Math.cos(la * Math.PI / 180) / GD); for (let j = 0; j < n; j++) put(la, j * 360 / n, 2 + Math.random() * 0.999); }
    // satellites: six orbits (the shader knows each one), a dotted path of points and the satellite itself
    for (let o = 0; o < 6; o++) { const n = low ? 40 : 90; for (let j = 0; j < n; j++) pts.push(o, j / n, 0, 6 + Math.random() * 0.999); pts.push(o, 0, 1, 6.5); }
    const NT = pts.length / 4, data = new Float32Array(pts);
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, data, gl.STATIC_DRAW);
    gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 4, gl.FLOAT, false, 0, 0);
    gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);

    // the data map (512x256): until it arrives every cell shows dim
    {
      const t = gl.createTexture(); gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, t);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, 1, 1, 0, gl.RGBA, gl.UNSIGNED_BYTE, new Uint8Array([60, 0, 0, 255]));
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.REPEAT); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
      const im = new Image(); im.decoding = 'async';
      im.onload = () => { gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, t); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, im); kick(); };
      im.src = (root.dataset.root || '') + 'img/globe-grid.webp?v=8c18c92c';   // the map's version, so a changed map is fetched anew
    }
    gl.uniform1i(U.Tg, 0);

    const nOut = fig.querySelector('[data-wv-n]'), hint = fig.querySelector('.hint');
    const CAP = 8, TRIP = 2.6;
    let W = 0, H = 0, dpr = 1, raf = 0, visible = false, auto = true, total = 0, t0 = performance.now(), last = 0;
    // state: the body that is near (1 the Earth, as at the start; 0 the Moon); from: the one that was near before the trip
    let state = 1, from = 1, mT = -99, mO = [0, 0, 1], lsT = -99;
    let yaw = 0, pitch = 0.12, vy = 0, vp = 0, spinE = 0, spinM = 0;
    const S = [];   // { d: [x,y,z], t, b }
    const NAMES = ja ? ['月', '地球'] : ['the Moon', 'the Earth'];
    // where each body sits: near in the middle, or small and far off to the upper right (x, y in Earth radii, size)
    const PLACE = (body, isNear) => isNear ? [0, 0, body ? 1.0 : 1.1] : [1.42, 0.72, body ? 0.2 : 0.13];
    let bodyEl = fig.querySelector('.gl-body');
    if (!bodyEl && nOut && nOut.parentElement) { bodyEl = document.createElement('span'); bodyEl.className = 'gl-body'; nOut.parentElement.insertBefore(bodyEl, hint || null); }
    const label = () => {
      const now = NAMES[state];
      if (bodyEl) bodyEl.textContent = ja ? now : now.replace(/^the /, '').replace(/^./, c => c.toUpperCase());
      if (hint) hint.textContent = ja ? (state ? 'タップすると波が生まれ，月へ向かう' : 'タップすると波が生まれ，地球へ帰る')
        : (state ? 'Tap: a wave, and off to the Moon' : 'Tap: a wave, and back to the Earth');
    };
    cv.setAttribute('aria-label', ja ? '格子の上の点で描いた地球と，遠くの月．触れると光の輪が走り，地球の点がほどけて遠ざかり，月の点が飛んできて近くに集まる．もう一度触れると地球へ帰る．'
      : 'The Earth drawn as points on a grid, and the Moon far off. A touch sends a ring of light across it; the Earth\'s points come loose and draw away while the Moon\'s fly in and gather near. Another touch goes home.');
    label();
    const size = () => {
      dpr = Math.min(devicePixelRatio || 1, small ? 1.5 : 1.5) * (low ? 0.8 : 1);
      W = cv.clientWidth; H = Math.round(W * 0.62);
      cv.width = Math.max(1, Math.round(W * dpr)); cv.height = Math.max(1, Math.round(H * dpr)); gl.viewport(0, 0, cv.width, cv.height);
    };
    const now = () => (performance.now() - t0) / 1000;
    const R = () => 0.40;   // the near Earth's radius as a share of the frame's height
    const mul = (A, B) => { const C = new Array(9); for (let c = 0; c < 3; c++) for (let r = 0; r < 3; r++) C[c * 3 + r] = A[r] * B[c * 3] + A[3 + r] * B[c * 3 + 1] + A[6 + r] * B[c * 3 + 2]; return C; };
    const rot = (ay, tl) => {   // a body's turn: spin about its tilted axis, then the viewer's pitch (column-major)
      const cy = Math.cos(ay), sy = Math.sin(ay), ct = Math.cos(tl), st = Math.sin(tl), cp = Math.cos(pitch), sp = Math.sin(pitch);
      return mul([1, 0, 0, 0, cp, sp, 0, -sp, cp], mul([ct, st, 0, -st, ct, 0, 0, 0, 1], [cy, 0, -sy, 0, 1, 0, sy, 0, cy]));
    };
    // the Earth turns on its tilted axis; the Moon, as it does, keeps the same face to us, upright, rocking a little
    const rotOf = body => body ? rot(spinE + yaw, 0.41) : rot(spinM + yaw, 0.05);
    const sv = new Float32Array(CAP * 4), sb = new Float32Array(CAP);
    const draw = nowMs => {
      raf = 0;
      if (low && last && nowMs - last < 32) { if (visible && !still) raf = requestAnimationFrame(draw); return; }
      const dt = last ? Math.min(0.1, (nowMs - last) / 1000) : 0.016; last = nowMs;
      const t = still ? 0 : now();
      if (!drag) { yaw += vy * dt; pitch += vp * dt; vy *= Math.pow(0.04, dt); vp *= Math.pow(0.04, dt); }
      pitch = Math.max(-1.1, Math.min(1.1, pitch));
      spinE += dt * 0.07;
      const k = 1 - Math.exp(-dt * 0.9), cur = spinM + yaw, tgt = Math.round(cur / (2 * Math.PI)) * 2 * Math.PI + 0.12 * Math.sin(t * 0.21);
      if (!drag || state === 1) spinM += (tgt - cur) * k;
      if (!drag && state === 0) pitch += (0.12 + 0.05 * Math.sin(t * 0.17) - pitch) * k * 0.6;
      const r = R(), sy = 2 * r, sx = sy * H / W;
      gl.clearColor(0, 0, 0, 1); gl.clear(gl.COLOR_BUFFER_BIT);
      gl.uniform2f(U.Asp, sx, sy); gl.uniform1f(U.T, t);
      // the dots take a little over half the grid's step, so the grid shows
      gl.uniform1f(U.Px, Math.max(1.2, Math.min(4.2, GS * Math.PI / 180 * r * H * 0.62)) * dpr);
      gl.uniform1f(U.Mt, mT); gl.uniform3fv(U.Mo, mO); gl.uniform1f(U.Ls, lsT);
      S.forEach((q, i) => { sv.set([q.d[0], q.d[1], q.d[2], q.t], i * 4); sb[i] = q.b; });
      gl.uniform1i(U.N, S.length); gl.uniform4fv(U.S, sv); gl.uniform1fv(U.Sb, sb);
      // the far body first, then the near one over it; half way through the trip they change places
      const half = t - mT < TRIP * 0.5;
      const order = (half ? from : state) ? [0, 1] : [1, 0];
      order.forEach((body, i) => {
        gl.uniform1f(U.B, body); gl.uniform1f(U.First, i === 0 ? 1 : 0);
        gl.uniform3fv(U.P0, PLACE(body, from === body)); gl.uniform3fv(U.P1, PLACE(body, state === body));
        gl.uniformMatrix3fv(U.Rm, false, rotOf(body));
        gl.drawArrays(gl.POINTS, 0, NT);
      });
      if (visible && !still && !document.hidden) raf = requestAnimationFrame(draw);
    };
    const kick = () => { if (!raf && (visible || still)) raf = requestAnimationFrame(draw); };
    // the point of the near body under a point of the picture (or the nearest point on its edge)
    const onSphere = (cx, cy) => {
      const rad = (state ? 1.0 : 0.78 * 1.1) * R() * H;
      let x = (cx - W / 2) / rad, y = (H / 2 - cy) / rad; const l = Math.hypot(x, y); if (l > 0.999) { x /= l * 1.001; y /= l * 1.001; }
      const z = Math.sqrt(Math.max(0, 1 - x * x - y * y)), M = rotOf(state);
      // inverse of the turn (its transpose), column-major
      return [M[0] * x + M[1] * y + M[2] * z, M[3] * x + M[4] * y + M[5] * z, M[6] * x + M[7] * y + M[8] * z];
    };
    const tap = (cx, cy, trip = true) => {
      const d = onSphere(cx, cy), t = still ? 0 : now();
      total++;
      if (S.length >= CAP) S.shift();
      S.push({ d, t, b: state }); lsT = t;
      if (nOut) nOut.textContent = ja ? `波 ${total}` : `${total} wave${total === 1 ? '' : 's'}`;
      if (trip && still) { state = 1 - state; from = state; label(); }
      else if (trip && t - mT > TRIP + 0.4) { from = state; state = 1 - state; mT = t; mO = d; label(); }
      kick();
    };
    // a tap starts a wave (and the trip); a drag turns the near globe. On a touch screen only sideways drags turn it, so the page still scrolls
    let drag = false, sx0 = 0, sy0 = 0, px = 0, py = 0, moved = 0, downT = 0;
    cv.style.touchAction = 'pan-y';
    cv.addEventListener('pointerdown', e => { drag = true; moved = 0; downT = performance.now(); sx0 = px = e.clientX; sy0 = py = e.clientY; vy = vp = 0; try { cv.setPointerCapture(e.pointerId); } catch {} });
    cv.addEventListener('pointermove', e => {
      if (!drag) return;
      const dx = e.clientX - px, dy = e.clientY - py; px = e.clientX; py = e.clientY;
      moved = Math.max(moved, Math.hypot(e.clientX - sx0, e.clientY - sy0));
      if (moved < 5) return;
      const k = 3.2 / Math.max(200, W);
      yaw += dx * k; vy = dx * k * 60;
      if (e.pointerType !== 'touch') { pitch += dy * k; vp = dy * k * 60; }
      auto = false; kick();
    });
    const up = e => {
      if (!drag) return; drag = false;
      if (e.type === 'pointerup' && moved < 6 && performance.now() - downT < 600) { const r = cv.getBoundingClientRect(); auto = false; tap(e.clientX - r.left, e.clientY - r.top); }
    };
    cv.addEventListener('pointerup', up); cv.addEventListener('pointercancel', up);
    // until someone touches it, the Earth turns by itself and, a little later, goes to the Moon and back
    let seen = 0;
    setInterval(() => {
      if (!auto || !visible || still) return;
      seen++;
      if (seen === 2 || seen === 4) tap(W * (0.4 + 0.2 * Math.random()), H * (0.4 + 0.2 * Math.random()), false);
      if (seen === 3 || seen === 7 || seen === 11) tap(W * 0.45, H * 0.45, true);
    }, 2500);
    new IntersectionObserver(es => { visible = es[0].isIntersecting; if (visible) { last = 0; kick(); } }).observe(cv);
    document.addEventListener('visibilitychange', () => { if (!document.hidden) { last = 0; kick(); } });
    let rt = 0; addEventListener('resize', () => { clearTimeout(rt); rt = setTimeout(() => { size(); kick(); }, 150); });
    size();
    fig.classList.add('globe');
    return true;
  };
  // the globe's WebGL context is made only as the figure comes near, so the page holds one context fewer
  // until then; where none can be made, the flat field of points takes its place
  const globeWave = (fig, flat) => {
    const cv = fig.querySelector('canvas');
    if (!cv || !('WebGL2RenderingContext' in window) || !('IntersectionObserver' in window)) return false;
    const io = new IntersectionObserver(es => {
      if (!es[0].isIntersecting) return;
      io.disconnect();
      if (!globeStart(fig) && flat) flat(fig);
    }, { rootMargin: '300px 0px' });
    io.observe(cv);
    return true;
  };

  const flatWave = fig => {
    const cv = fig.querySelector('canvas'), ctx = cv.getContext('2d');
    const nOut = fig.querySelector('[data-wv-n]');
    const CAP = 14, K = 0.065, OMEGA = 3.6, C = OMEGA / K;   // wave number per px, rad/s, so speed C px/s
    let W = 0, H = 0, d = 1, pts = null, raf = 0, visible = false, auto = true, total = 0, t0 = performance.now();
    const S = [];   // sources: { x, y, t (born, s), ph }
    const size = () => {
      d = Math.min(devicePixelRatio || 1, 2); W = cv.clientWidth; H = Math.round(W * 0.62);
      cv.width = Math.round(W * d); cv.height = Math.round(H * d); ctx.setTransform(d, 0, 0, d, 0, 0);
      const gap = W < 520 ? 5 : 7, cols = Math.floor(W / gap), rows = Math.floor(H / gap);
      pts = []; for (let j = 0; j <= rows; j++) for (let i = 0; i <= cols; i++) pts.push((i + .5) * (W / (cols + 1)), (j + .5) * (H / (rows + 1)));
      pts = Float32Array.from(pts);
    };
    const now = () => (performance.now() - t0) / 1000;
    const add = (x, y) => {
      total++;
      if (S.length >= CAP) S.shift();   // the field already holds it in its pattern; keep the cost bounded
      S.push({ x, y, t: now(), ph: Math.random() * 6.283 });
      nOut.textContent = ja ? `波 ${total}` : `${total} wave${total === 1 ? '' : 's'}`;
      kick();
    };
    const draw = () => {
      raf = 0;
      const t = reduce ? 6 : now();
      ctx.clearRect(0, 0, W, H);
      ctx.globalCompositeOperation = 'lighter';
      const n = S.length, amp = n ? 1 / Math.sqrt(n) : 0;
      for (let p = 0; p < pts.length; p += 2) {
        const x = pts[p], y = pts[p + 1];
        let h = 0, front = 0;
        for (let s = 0; s < n; s++) {
          const q = S[s], dx = x - q.x, dy = y - q.y, r = Math.sqrt(dx * dx + dy * dy), age = t - q.t, reach = age * C - r;
          if (reach < 0) continue;
          const e = reach < 40 ? reach / 40 : 1;               // the wave front arrives softly, then stays at full height
          h += e * Math.sin(K * r - OMEGA * age + q.ph);
          if (reach < 14) front += 1 - reach / 14;
        }
        h *= amp;                                               // -1..1 roughly
        const lift = h * 3.6, a = 0.16 + 0.7 * Math.max(0, h) + 0.4 * Math.min(1, front);
        const sz = 1 + 1.3 * Math.max(0, h);
        // crests glow cyan to white; where many waves add up the point turns warm
        ctx.fillStyle = h > 0.82 ? `rgba(255,214,150,${Math.min(1, a).toFixed(3)})` : `rgba(${130 + 110 * Math.max(0, h) | 0},${210 + 40 * Math.max(0, h) | 0},255,${Math.min(1, a).toFixed(3)})`;
        ctx.fillRect(x - sz / 2, y - lift - sz / 2, sz, sz);
      }
      ctx.globalCompositeOperation = 'source-over';
      if (visible && !reduce) raf = requestAnimationFrame(draw);
    };
    const kick = () => { if (!raf) raf = requestAnimationFrame(draw); };
    cv.addEventListener('pointerdown', e => { const r = cv.getBoundingClientRect(); auto = false; add(e.clientX - r.left, e.clientY - r.top); });
    // until someone touches it, a few waves start on their own
    const seed = () => { if (!auto || !visible || S.length >= 5) return; add(W * (0.2 + 0.6 * Math.random()), H * (0.25 + 0.5 * Math.random())); };
    setInterval(seed, 2600);
    new IntersectionObserver(es => { visible = es[0].isIntersecting; if (visible) { if (!S.length) seed(); kick(); } }).observe(cv);
    let rt = 0; addEventListener('resize', () => { clearTimeout(rt); rt = setTimeout(() => { size(); kick(); }, 150); });
    size();
    if (reduce) { add(W * .3, H * .4); add(W * .68, H * .58); add(W * .5, H * .25); S.forEach(q => (q.t = 0)); draw(); }
  };
  document.querySelectorAll('[data-wave]').forEach(fig => { if (!globeWave(fig, flatWave)) flatWave(fig); });

  /* ---------- the phone menu: the three lines open a portal. A circle grows out of the
     button over the page, rings ripple outwards from it, and the destinations decode in
     one after another. (It lives outside the header, which would otherwise clip it.) ---------- */
  (() => {
    const btn = document.querySelector('.burger'), nav = document.getElementById('menu');
    if (!btn || !nav) return;
    const ov = document.createElement('div'); ov.className = 'mnav'; ov.id = 'mnav'; ov.setAttribute('aria-hidden', 'true');
    const links = [...nav.querySelectorAll('a')];
    ov.innerHTML = '<canvas class="dust" aria-hidden="true"></canvas><div class="mnav-in"><p class="mono mhead"></p><ol></ol><div class="mfoot mono"></div></div>';
    const ol = ov.querySelector('ol');
    links.forEach((a, i) => {
      const li = document.createElement('li'), c = a.cloneNode(true);
      c.removeAttribute('class'); c.innerHTML = `<span class="mono i">${String(i + 1).padStart(2, '0')}</span><b>${a.textContent}</b><span class="mono arr" aria-hidden="true">→</span>`;
      c.style.setProperty('--d', (0.12 + i * 0.06) + 's'); li.append(c); ol.append(li);
    });
    ov.querySelector('.mhead').textContent = `INDEX · ${String(links.length).padStart(2, '0')}`;
    document.body.append(ov);
    btn.setAttribute('aria-controls', 'mnav');
    const GL = '█▓▒░<>/\\\\|=+*#01';
    const decode = el => {
      const txt = el.dataset.t || (el.dataset.t = el.textContent); if (reduce) { el.textContent = txt; return; }
      let f = 0; const n = txt.length + 10;
      const step = () => { f++; el.textContent = [...txt].map((ch, k) => k < f - 6 ? ch : (ch === ' ' ? ' ' : GL[(Math.random() * GL.length) | 0])).join(''); if (f < n) requestAnimationFrame(step); else el.textContent = txt; };
      step();
    };
    const place = () => { const r = btn.getBoundingClientRect(); ov.style.setProperty('--cx', (r.left + r.width / 2) + 'px'); ov.style.setProperty('--cy', (r.top + r.height / 2) + 'px'); };
    // dim grains stream out of the button along slow spirals and drift away
    const cv = ov.querySelector('canvas'), cx2 = cv.getContext('2d');
    let P = [], praf = 0, t0 = 0;
    const burst = () => {
      const r = btn.getBoundingClientRect(), ox = r.left + r.width / 2, oy = r.top + r.height / 2, d = Math.min(2, devicePixelRatio || 1);
      cv.width = innerWidth * d; cv.height = innerHeight * d; cv.style.width = innerWidth + 'px'; cv.style.height = innerHeight + 'px';
      cx2.setTransform(d, 0, 0, d, 0, 0);
      P = Array.from({ length: 420 }, (_, k) => { const a = Math.PI * (0.5 + Math.random() * 0.6), v = 0.6 + Math.random() * 2.6;
        return { x: ox, y: oy, vx: Math.cos(a) * v, vy: -Math.sin(a) * v * -1, s: Math.random() < .12 ? 1.6 : 0.9, a: .12 + Math.random() * .26, w: (Math.random() - .5) * .02, born: k * 4 }; });
      t0 = performance.now(); if (!praf) praf = requestAnimationFrame(tickP);
    };
    const tickP = now => {
      praf = 0; if (!ov.classList.contains('open')) { cx2.clearRect(0, 0, cv.width, cv.height); return; }
      const t = now - t0; cx2.clearRect(0, 0, innerWidth, innerHeight);
      for (const q of P) {
        if (t < q.born) continue;
        const c = Math.cos(q.w), sn = Math.sin(q.w), vx = q.vx * c - q.vy * sn; q.vy = q.vx * sn + q.vy * c; q.vx = vx;
        q.vx *= .992; q.vy *= .992; q.x += q.vx; q.y += q.vy + 0.05;
        const fade = Math.max(0, 1 - (t - q.born) / 9000);
        cx2.fillStyle = `rgba(150, 225, 255, ${(q.a * fade).toFixed(3)})`; cx2.fillRect(q.x, q.y, q.s, q.s);
      }
      if (t < 9500) praf = requestAnimationFrame(tickP);
    };
    const set = open => {
      place();
      ov.classList.toggle('open', open); root.classList.toggle('menu-open', open);
      btn.setAttribute('aria-expanded', String(open)); ov.setAttribute('aria-hidden', String(!open));
      if (open) { ol.querySelectorAll('b').forEach((b, i) => setTimeout(() => decode(b), 140 + i * 60)); if (!reduce) burst(); }
    };
    btn.addEventListener('click', e => { e.preventDefault(); set(!ov.classList.contains('open')); });
    ov.addEventListener('click', e => { if (e.target.closest('a') || e.target === ov) set(false); });
    addEventListener('keydown', e => { if (e.key === 'Escape' && ov.classList.contains('open')) { set(false); btn.focus(); } });
    addEventListener('resize', () => { if (innerWidth > 980 && ov.classList.contains('open')) set(false); });
  })();
})();

/* gold sparks 2026-12-20: a few tiny sparks drift off "Read the essay" as its gold ring sweeps round */
(() => {
  if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  const last = new WeakMap();
  const burst = el => {
    const now = performance.now();
    if (now - (last.get(el) || 0) < 1500) return;
    last.set(el, now);
    const w = el.offsetWidth, h = el.offsetHeight, per = 2 * (w + h), n = 9 + Math.floor(Math.random() * 4);
    for (let i = 0; i < n; i++) {
      let d = Math.random() * per, x, y, nx, ny;
      if (d < w) { x = d; y = 0; nx = 0; ny = -1; }
      else if ((d -= w) < h) { x = w; y = d; nx = 1; ny = 0; }
      else if ((d -= h) < w) { x = w - d; y = h; nx = 0; ny = 1; }
      else { x = 0; y = h - (d - w); nx = -1; ny = 0; }
      const s = document.createElement('span');
      s.className = 'go-spark';
      const z = .6 + Math.random() * .9;
      s.style.left = (x - 1.5) + 'px'; s.style.top = (y - 1.5) + 'px';
      el.appendChild(s);
      const dist = 10 + Math.random() * 22, dx = nx * dist + (Math.random() - .5) * 14, dy = ny * dist + (Math.random() - .5) * 14 - 8;
      const a = s.animate([
        { transform: 'translate(0,0) scale(' + z + ')', opacity: 0 },
        { opacity: 1, offset: .2 },
        { transform: 'translate(' + dx + 'px,' + dy + 'px) scale(' + (z * .3) + ')', opacity: 0 }
      ], { duration: 700 + Math.random() * 600, delay: 120 + Math.random() * 520, easing: 'cubic-bezier(.2,.7,.3,1)', fill: 'both' });
      a.onfinish = () => s.remove();
    }
  };
  document.querySelectorAll('.go').forEach(el => {
    el.addEventListener('pointerenter', () => burst(el));
    el.addEventListener('focus', () => burst(el));
    el.addEventListener('touchstart', () => burst(el), { passive: true });
  });
})();

/* universe full width 2026-12-21: the essay column is off-centre, so the box is widened to the whole window from here */
(() => {
  const boxes = document.querySelectorAll('.cosmos');
  if (!boxes.length) return;
  const fit = () => boxes.forEach(b => {
    b.style.marginLeft = '0px'; b.style.width = '';
    const w = document.documentElement.clientWidth, l = b.getBoundingClientRect().left;
    b.style.width = w + 'px'; b.style.marginLeft = (-l) + 'px';
  });
  fit(); addEventListener('resize', fit);
})();
