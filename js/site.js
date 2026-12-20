/* Small behaviours for the site. No libraries.
   Several pieces recreate the effects of the old Wraptas site:
   title particle text with orbiting "planets", the fly-in title, the cursor trail,
   the portrait hue, the image page-turn and glitch, and "I am you". */
{
  const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const fine = matchMedia('(hover: hover) and (pointer: fine)').matches;
  const ROOT = document.documentElement.dataset.root || '';

  /* ---------- language selector: remember the visitor's choice ---------- */
  document.querySelectorAll('.lang a[data-lang]').forEach(a => {
    a.addEventListener('click', () => { try { localStorage.setItem('lang', a.dataset.lang); } catch {} });
  });

  /* ---------- letters that settle in ---------- */
  document.querySelectorAll('.reveal').forEach(el => {
    if (still) return;
    el.setAttribute('aria-label', el.textContent.trim());
    let n = 0;
    const walk = node => {
      [...node.childNodes].forEach(c => {
        if (c.nodeType === 3) {
          const frag = document.createDocumentFragment();
          for (const ch of c.textContent) {
            if (/\s/.test(ch)) { frag.append(ch); continue; }
            const s = document.createElement('span');
            s.className = 'ch'; s.textContent = ch; s.setAttribute('aria-hidden', 'true');
            s.style.animationDelay = (0.25 + n++ * 0.045) + 's';
            frag.append(s);
          }
          c.replaceWith(frag);
        } else if (c.nodeType === 1) walk(c);
      });
    };
    walk(el);
  });

  /* ---------- fly-in: the big title that floats up and fades (old #fly-in) ---------- */
  const fly = document.querySelector('.flyin');
  if (fly) {
    if (still || !document.documentElement.classList.contains('arrive')) fly.remove();
    else {
      try { sessionStorage.setItem('fly:' + location.pathname, '1'); } catch {}
      fly.addEventListener('animationend', e => { if (e.target === fly) { fly.remove(); document.documentElement.classList.remove('arrive'); } });
    }
  }

  /* ---------- title particles: the page name drawn as spikes that
     orbiting "planets" and the pointer push around (old #canvas block) ---------- */
  class V {
    constructor(x = 0, y = 0) { this.x = x; this.y = y; }
    add(v) { return new V(this.x + v.x, this.y + v.y); }
    addTo(v) { this.x += v.x; this.y += v.y; }
    sub(v) { return new V(this.x - v.x, this.y - v.y); }
    len() { return Math.hypot(this.x, this.y); }
    setLen(l) { const a = Math.atan2(this.y, this.x); this.x = Math.cos(a) * l; this.y = Math.sin(a) * l; }
  }
  document.querySelectorAll('canvas.spikes').forEach(cv => {
    const ctx = cv.getContext('2d');
    const text = cv.dataset.text;
    const color = { opacity: 0.2, base: 198, range: 20, speed: 0.1, sat: 30 };
    let w, h, hue, parts = [], spike, planets = [], A, B, a, b, tick = 0, raf = 0, on = false;
    const font = cv.dataset.font || 'Courier, monospace';
    planets = Array.from({ length: Math.round(Math.random() * 3 + 3) }, (_, i) => ({ pos: new V(50 + i * 100, 340), g: i ? 500 : 3000 }));
    planets[0].pos = new V(-9999, -9999);
    const reset = () => {
      hue = color.base;
      const r = cv.getBoundingClientRect();
      w = cv.width = Math.max(200, Math.round(r.width));
      h = cv.height = Math.max(60, Math.round(r.height));
      spike = w * 0.04 * 0.5;
      A = w / 2.2; B = h / 2.2;
      a = Math.round(Math.random() + 2); b = Math.round(Math.random() + 2);
      ctx.clearRect(0, 0, w, h);
      ctx.save();
      let size = Math.min(w * 0.12 * (10 / Math.max(text.length, 6)), h * 0.8);
      ctx.font = size + 'px ' + font;
      ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      ctx.lineWidth = .5; ctx.strokeStyle = 'white';
      ctx.strokeText(text, w / 2, h / 2);
      ctx.restore();
      const d = ctx.getImageData(0, 0, w, h).data;
      parts = [];
      for (let x = 0; x < w; x++) for (let y = 0; y < h; y++) {
        const i = (x + w * y) * 4;
        if ((d[i] + d[i + 1] + d[i + 2] + d[i + 3]) / 4 > 100) parts.push({ pos: new V(x, y), vel: new V(0, spike) });
      }
      ctx.clearRect(0, 0, w, h);
    };
    const draw = now => {
      raf = 0;
      ctx.clearRect(0, 0, w, h);
      tick = now / 50;
      hue += color.speed;
      const hh = Math.sin(hue) * color.range + color.base;
      ctx.strokeStyle = `hsla(${hh}, ${color.sat}%, 50%, ${color.opacity})`;
      for (const p of parts) {
        for (const pl of planets) {
          const d = p.pos.sub(pl.pos);
          let g = pl.g / d.len(); if (g > 40) g = 40;
          d.setLen(g); p.vel.addTo(d);
          if (p.vel.len() > spike) p.vel.setLen(spike);
        }
        ctx.beginPath(); ctx.moveTo(p.pos.x, p.pos.y);
        const q = p.pos.add(p.vel); ctx.lineTo(q.x, q.y); ctx.stroke();
      }
      ctx.fillStyle = '#DBDBDB';
      for (let i = 1; i < planets.length; i++) {
        const ang = Math.PI * 2 / (planets.length - 1) * i;
        const pl = planets[i];
        pl.pos.x = A * Math.sin(a * tick / 100 + ang) + w / 2;
        pl.pos.y = B * Math.sin(b * tick / 100 + ang) + h / 2;
        ctx.beginPath(); ctx.arc(pl.pos.x, pl.pos.y, 3, 0, Math.PI * 2); ctx.fill();
      }
      if (on) raf = requestAnimationFrame(draw);
    };
    cv.addEventListener('pointermove', e => {
      const r = cv.getBoundingClientRect();
      planets[0].pos.x = (e.clientX - r.left) * w / r.width;
      planets[0].pos.y = (e.clientY - r.top) * h / r.height;
    });
    cv.addEventListener('pointerleave', () => { planets[0].pos = new V(-9999, -9999); });
    const go = () => { reset(); draw(performance.now()); };
    new ResizeObserver(() => { if (cv.getBoundingClientRect().width) go(); }).observe(cv);
    if (still) return;
    new IntersectionObserver(es => {
      on = es[0].isIntersecting && !document.hidden;
      if (on && !raf) raf = requestAnimationFrame(draw);
    }).observe(cv);
  });

  /* ---------- cursor / finger trail (old #trail-canvas) ---------- */
  if (!still) {
    const cv = document.createElement('canvas');
    cv.className = 'trail'; cv.setAttribute('aria-hidden', 'true');
    document.body.prepend(cv);
    const ctx = cv.getContext('2d');
    const dpr = Math.min(devicePixelRatio || 1, 2);
    let ps = [], last = null, raf = 0;
    const resize = () => { cv.width = innerWidth * dpr; cv.height = innerHeight * dpr; ctx.setTransform(dpr, 0, 0, dpr, 0, 0); };
    resize(); addEventListener('resize', resize);
    const emit = (x, y) => {
      let n = 2;
      if (last) n = Math.min(6, 1 + Math.round(Math.hypot(x - last.x, y - last.y) / 8));
      last = { x, y };
      for (let i = 0; i < n; i++) ps.push({
        x: x + (Math.random() - .5) * 8, y: y + (Math.random() - .5) * 8,
        vx: (Math.random() - .5) * .6, vy: (Math.random() - .5) * .6 - .15,
        life: 1, decay: .012 + Math.random() * .014, r: .6 + Math.random() * 1.6, hue: 188 + Math.random() * 22
      });
      if (ps.length > 400) ps.splice(0, ps.length - 400);
      if (!raf) raf = requestAnimationFrame(frame);
    };
    const frame = () => {
      raf = 0;
      ctx.clearRect(0, 0, innerWidth, innerHeight);
      for (let i = ps.length - 1; i >= 0; i--) {
        const p = ps[i];
        p.x += p.vx; p.y += p.vy; p.vy += .008; p.life -= p.decay;
        if (p.life <= 0) { ps.splice(i, 1); continue; }
        ctx.beginPath(); ctx.arc(p.x, p.y, p.r * p.life, 0, Math.PI * 2);
        ctx.fillStyle = `hsla(${p.hue}, 60%, 72%, ${p.life * .55})`; ctx.fill();
      }
      if (ps.length) raf = requestAnimationFrame(frame);
    };
    addEventListener('pointermove', e => emit(e.clientX, e.clientY), { passive: true });
    addEventListener('touchstart', () => { last = null; }, { passive: true });
  }

  /* ---------- portrait: grey until the pointer moves, then its left-right position
     sets the hue (old site: hue-rotate 0-360deg, 80% grey; 50% on touch) ---------- */
  const face = document.querySelector('.portrait');
  if (face && !still) {
    let hue = 0, queued = false;
    const paint = () => { queued = false; face.style.setProperty('--hue', hue + 'deg'); };
    const move = (x, touch) => {
      face.classList.add('live'); face.classList.toggle('touch', touch);
      hue = Math.round(x / innerWidth * 360);
      if (!queued) { queued = true; requestAnimationFrame(paint); }
    };
    addEventListener('mousemove', e => move(e.clientX, false), { passive: true });
    addEventListener('touchmove', e => move(e.touches[0].clientX, true), { passive: true });
  }

  /* ---------- page peel (old .smooth-page-effect, same numbers): the further right the
     pointer is over the picture, the more the front page turns (up to 30deg) and fades
     (down to 0.1) and the picture behind shows. Keyboard: Enter or Space peels it fully. ---------- */
  document.querySelectorAll('.turn').forEach(t => {
    const front = t.querySelector('.front'), back = t.querySelector('.rear');
    if (!front || !back) return;
    let k = 0, raf = 0, held = false;
    const draw = () => {
      raf = 0;
      front.style.transition = 'transform .1s ease, opacity .1s ease';
      front.style.transform = `perspective(600px) rotateY(-${k * 30}deg)`;
      front.style.opacity = Math.max(0.1, 1 - k * 0.9);
      back.style.opacity = Math.min(1, k); back.style.visibility = 'visible';
    };
    const at = x => {
      const r = t.getBoundingClientRect();
      const f = Math.max(0, Math.min(1, (x - r.left) / r.width));
      k = Math.max(0, (f - 0.2) / 0.8);
      if (!raf) raf = requestAnimationFrame(draw);
    };
    const reset = () => {
      cancelAnimationFrame(raf); raf = 0; k = 0; held = false;
      front.style.transition = 'transform .3s ease, opacity .3s ease';
      back.style.transition = 'opacity .3s ease, visibility .3s ease';
      front.style.transform = 'perspective(600px) rotateY(0deg)'; front.style.opacity = '1';
      back.style.opacity = '0'; back.style.visibility = 'hidden';
      t.setAttribute('aria-pressed', 'false');
      setTimeout(() => { front.style.transition = ''; back.style.transition = ''; }, 300);
    };
    t.addEventListener('mousemove', e => at(e.clientX));
    t.addEventListener('mouseleave', reset);
    // touch: drag sideways to peel; vertical scrolling still works
    t.style.touchAction = 'pan-y';
    t.addEventListener('touchmove', e => { if (e.touches.length) at(e.touches[0].clientX); }, { passive: true });
    t.addEventListener('touchend', reset); t.addEventListener('touchcancel', reset);
    t.addEventListener('keydown', e => {
      if (e.key !== 'Enter' && e.key !== ' ') return;
      e.preventDefault();
      if (held) reset(); else { held = true; k = 1; draw(); t.setAttribute('aria-pressed', 'true'); }
    });
    t.addEventListener('blur', () => { if (held) reset(); });
  });

  /* ---------- hover glitch on one picture (old .glitch-active) ---------- */
  document.querySelectorAll('.glitchy img').forEach(img => {
    if (still) return;
    img.addEventListener('mouseenter', () => img.classList.add('on'));
    img.addEventListener('mouseleave', () => img.classList.remove('on'));
    img.addEventListener('touchstart', () => img.classList.add('on'), { passive: true });
    img.addEventListener('touchend', () => img.classList.remove('on'));
  });

  /* ---------- Fibonacci spiral: with reduced motion, show it finished and still ---------- */
  document.querySelectorAll('svg.fib').forEach(svg => {
    if (!still) return;
    svg.querySelectorAll('animate').forEach(a => a.remove());
    svg.querySelectorAll('[stroke-dashoffset]').forEach(el => { el.setAttribute('stroke-dashoffset', '0'); el.setAttribute('stroke-opacity', '1'); });
  });

  /* ---------- the universe (three.js), loaded only when it comes near the screen ---------- */
  document.querySelectorAll('.cosmos').forEach(box => {
    const go = () => import(new URL(box.dataset.src, document.baseURI).href)
      .then(m => m.start(box, { dir: box.dataset.dir, files: (box.dataset.files || '').split(',').filter(Boolean), still }))
      .catch(() => box.classList.add('fail'));
    if (!('IntersectionObserver' in window)) return go();
    const io = new IntersectionObserver(es => { if (es[0].isIntersecting) { io.disconnect(); go(); } }, { rootMargin: '400px 0px' });
    io.observe(box);
  });

  /* ---------- verses fade in as they arrive (old .fadeIn) ---------- */
  if (!still && 'IntersectionObserver' in window) {
    const io = new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target); } }), { rootMargin: '0px 0px -10% 0px' });
    document.querySelectorAll('.verse, .fig:not(.fibf)').forEach(el => { el.classList.add('fade'); io.observe(el); });
  }

  /* ---------- YouTube: a light poster, the player loads only on click ---------- */
  document.querySelectorAll('button.yt').forEach(b => {
    const id = b.dataset.id;
    const img = b.querySelector('img');
    if (img) img.addEventListener('error', () => img.remove());
    b.addEventListener('click', () => {
      const f = document.createElement('iframe');
      f.src = `https://www.youtube-nocookie.com/embed/${id}?autoplay=1&mute=1&loop=1&playlist=${id}&playsinline=1&rel=0`;
      f.title = b.dataset.title || 'YouTube video';
      f.allow = 'autoplay; encrypted-media; picture-in-picture; fullscreen';
      f.allowFullscreen = true;
      b.replaceChildren(f);
      b.style.cursor = 'default';
    }, { once: true });
  });

  /* ---------- "I am you" ---------- */
  const box = document.querySelector('.iamyou');
  if (box) {
    const [a, b] = box.querySelectorAll('span');
    const words = ['I', 'am', 'you'];
    if (still) { box.classList.add('still'); a.textContent = 'I am you'; b.textContent = ''; }
    else {
      let idx = 2, morph = 0, cool = 0.5, last = 0, raf = 0;
      const set = f => {
        b.style.filter = `blur(${Math.min(8 / f - 8, 100)}px)`; b.style.opacity = Math.pow(f, .4) * 100 + '%';
        const g = 1 - f;
        a.style.filter = `blur(${Math.min(8 / g - 8, 100)}px)`; a.style.opacity = Math.pow(g, .4) * 100 + '%';
        a.textContent = words[idx % 3]; b.textContent = words[(idx + 1) % 3];
      };
      const tick = now => {
        raf = 0;
        const dt = last ? (now - last) / 1000 : 0; last = now;
        const inc = cool > 0;
        cool -= dt;
        if (cool <= 0) {
          if (inc) idx++;
          morph -= cool; cool = 0;
          let f = morph;
          if (f > 1) { cool = 0.5; f = 1; }
          set(f);
        } else { morph = 0; b.style.filter = ''; b.style.opacity = '100%'; a.style.filter = ''; a.style.opacity = '0%'; }
        raf = requestAnimationFrame(tick);
      };
      a.textContent = words[idx % 3]; b.textContent = words[(idx + 1) % 3];
      new IntersectionObserver(es => {
        if (es[0].isIntersecting && !raf) { last = 0; raf = requestAnimationFrame(tick); }
        else if (!es[0].isIntersecting && raf) { cancelAnimationFrame(raf); raf = 0; }
      }).observe(box);
    }
  }

  /* ---------- back to top ---------- */
  const top = document.querySelector('.totop');
  if (top) {
    const show = () => top.classList.toggle('show', scrollY > 900);
    addEventListener('scroll', show, { passive: true }); show();
  }

  /* ---------- search over every page, both languages ---------- */
  const dlg = document.querySelector('dialog.search');
  const open = document.querySelector('[data-search]');
  if (dlg && open) {
    const q = dlg.querySelector('input'), list = dlg.querySelector('ol');
    const lang = document.documentElement.lang;
    let index = null;
    const esc = s => s.replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
    const show = () => {
      const term = q.value.trim().toLowerCase();
      if (!index || !term) { list.innerHTML = ''; return; }
      const hits = [];
      for (const p of index) {
        const lo = p.text.toLowerCase();
        let at = lo.indexOf(term);
        if (at < 0 && !p.title.toLowerCase().includes(term)) continue;
        if (at < 0) at = 0;
        const from = Math.max(0, at - 60), snip = p.text.slice(from, at + term.length + 90);
        const i = snip.toLowerCase().indexOf(term);
        const html = i < 0 ? esc(snip) : esc(snip.slice(0, i)) + '<mark>' + esc(snip.slice(i, i + term.length)) + '</mark>' + esc(snip.slice(i + term.length));
        hits.push([p.lang === lang ? 0 : 1, `<li><a href="${esc(ROOT + p.url)}"><b>${esc(p.title)}</b><small>${from ? '…' : ''}${html}…</small></a></li>`]);
      }
      hits.sort((x, y) => x[0] - y[0]);
      list.innerHTML = hits.length ? hits.map(h => h[1]).join('') : `<li class="none">${lang === 'ja' ? '見つかりませんでした' : 'No match'}</li>`;
    };
    open.addEventListener('click', async () => {
      dlg.showModal(); q.focus();
      if (!index) {
        try { index = await (await fetch(ROOT + 'search.json')).json(); } catch { index = []; }
        show();
      }
    });
    q.addEventListener('input', show);
    dlg.querySelector('form').addEventListener('submit', e => { e.preventDefault(); list.querySelector('a')?.click(); });
    dlg.addEventListener('click', e => { if (e.target === dlg) dlg.close(); });
  }
}
