/* The visitor's own alien. ID 0 is Yohei: a browser keeps it once the page has been
   opened there with #id0 at the end of its address (a playful way in, not a protected one). A visitor gets an ID such as 7KQ2-M9XT-4B (50 random
   bits, so two people practically never share one), and everything about the figure (outline,
   limbs, antennae, eyes, tint, the way it moves) is worked out from the whole ID. It is made on
   the first visit and kept only in this browser; nothing is counted and nothing is sent. */
(() => {
  if (!window.crypto || !crypto.getRandomValues) return;
  const KEY = 'alien', AZ = '0123456789ABCDEFGHJKMNPQRSTVWXYZ'; // no I, L, O or U, which are easy to misread
  const ok = s => /^[0-9A-HJKMNP-TV-Z]{4}-[0-9A-HJKMNP-TV-Z]{4}-[0-9A-HJKMNP-TV-Z]{2}$/.test(s || '') || s === '0';
  const fresh = () => [...crypto.getRandomValues(new Uint8Array(10))].map(v => AZ[v & 31]).join('').replace(/^(.{4})(.{4})/, '$1-$2-');
  let mine = null;
  const keep = s => { mine = s; try { localStorage.setItem(KEY, s); } catch {} return s; };
  // the same browser meets the same alien; where storage is blocked it lasts for this page only
  const id = () => {
    if (mine) return mine;
    try { const s = localStorage.getItem(KEY); if (ok(s)) return (mine = s); } catch {}
    return keep(fresh());
  };

  const seeded = s => { // cyrb128 into sfc32: 128 bits of state, so no two IDs are folded together
    let a = 1779033703, b = 3144134277, c = 1013904242, d = 2773480762;
    for (const ch of s) { const k = ch.charCodeAt(0); a = b ^ Math.imul(a ^ k, 597399067); b = c ^ Math.imul(b ^ k, 2869860233); c = d ^ Math.imul(c ^ k, 951274213); d = a ^ Math.imul(d ^ k, 2716044179); }
    const r = () => { a |= 0; b |= 0; c |= 0; d |= 0; const t = (a + b | 0) + d | 0; d = d + 1 | 0; a = b ^ b >>> 9; b = c + (c << 3) | 0; c = c << 21 | c >>> 11; c = c + t | 0; return (t >>> 0) / 4294967296; };
    for (let i = 0; i < 20; i++) r();
    return r;
  };

  /* ID 0 has the site's own eye (the logo at the top left) for a body: the grains take their light
     from 36 stills of one turn of it (js/alien0.js, loaded only in a browser that is ID 0). */
  const src = document.currentScript && document.currentScript.src, EYE = { px: null, asked: false, n: 64 };
  const loadEye = done => {
    if (EYE.asked) return; EYE.asked = true;
    const s = document.createElement('script'); s.src = src.replace(/alien\.js/, 'alien0.js');
    s.onload = () => { const im = new Image(); im.onload = () => {
      const o = document.createElement('canvas'); o.width = im.width; o.height = im.height; const x = o.getContext('2d', { willReadFrequently: true });
      x.drawImage(im, 0, 0); EYE.px = x.getImageData(0, 0, im.width, im.height).data; done && done(); }; im.src = window.AlienEye; };
    document.head.append(s);
  };
  // light of the eye at (x, y) in -1..1, y up, at the moment f of its turn (0..36)
  const eyeAt = (x, y, f) => {
    const n = EYE.n, W = n * 6, X = Math.max(0, Math.min(n - 1.01, (x + 1) / 2 * n - .5)), Y = Math.max(0, Math.min(n - 1.01, (1 - y) / 2 * n - .5));
    const i = X | 0, j = Y | 0, u = X - i, v = Y - j, a = f | 0, w = f - a;
    const at = q => { q %= 36; const o = ((q / 6 | 0) * n + j) * W + q % 6 * n + i, g = k => EYE.px[k * 4]; return (g(o) * (1 - u) + g(o + 1) * u) * (1 - v) + (g(o + W) * (1 - u) + g(o + W + 1) * u) * v; };
    return (at(a) * (1 - w) + at(a + 1) * w) / 255;
  };

  // y points up; the body sits around (0, 0) with a size of about 1
  const make = name => {
    const zero = name === '0', R = seeded(name), u = (a, b) => a + (b - a) * R(), n = (a, b) => Math.floor(u(a, b + 1)), pick = l => l[n(0, l.length - 1)];
    const m = zero ? 0 : 1, sx = zero ? 1.1 : u(.62, 1.12), sy = zero ? 1.1 : u(.62, 1.08), c1 = m * u(-.16, .22), c2 = m * u(-.2, .22), c3 = m * u(-.13, .13), k4 = pick([0, 0, 5, 6, 7, 9]), c4 = m && k4 ? u(.03, .08) : 0;
    const rad = a => .5 * (1 + c1 * Math.cos(a) + c2 * Math.cos(2 * a) + c3 * Math.cos(3 * a) + c4 * Math.cos(k4 * a)); // a = 0 is up; cosines keep left and right alike
    const edge = (a, k = 1) => [Math.sin(a) * rad(a) * sx * k, Math.cos(a) * rad(a) * sy * k];
    const G = []; // x, y, light, limb phase, sway, warm
    const both = (x, y, l, p = 0, s = 0, w = 0) => { G.push([x, y, l, p, s, w], [-x, y, l, p, -s, w]); };

    // eyes, kept clear of grains
    const plan = pick([1, 1, 2, 2, 2, 2, 3, 3, 4, 5]), er = plan === 1 ? u(.13, .19) : plan === 2 ? u(.075, .125) : u(.05, .078), ey = u(.02, .16) * sy, gap = Math.max(er * 1.25, u(.13, .22) * sx), eyes = [];
    if (!zero) {
    if (plan % 2) eyes.push([0, plan === 1 ? ey : ey + er * 1.9, er]);
    if (plan > 1) eyes.push([gap, ey, er], [-gap, ey, er]);
    if (plan > 3) { const g = gap * .62, d = er * 2.4; eyes.push([g, ey - d, er * .72], [-g, ey - d, er * .72]); }
    }

    // the body: grains lie thick on the outline and in folds inside it
    const f1 = u(5, 17), f2 = n(1, 5), f3 = u(0, 6.28), warm = u(.03, .14);
    for (let i = 0, m = zero ? 105 : 150; i < m; i++) { const [x, y] = edge(Math.PI * (i + R()) / m, 1 - R() * R() * .07); both(x, y, u(.65, 1)); }
    const E = []; // the eye's grains: even over the disc, and closer together at the iris
    if (zero) for (let i = 0; i < 2600; i++) { const a = i * 2.399963, q = i < 1500 ? Math.sqrt((i + .5) / 1500) * .98 : Math.sqrt((i - 1499.5) / 1100) * .42; E.push([Math.cos(a) * q, Math.sin(a) * q]); }
    else for (let i = 0; i < 780; i++) {
      const a = Math.PI * R(), k = Math.sqrt(R()) * .95, fold = .5 + .5 * Math.sin(f1 * k + f2 * 2 * Math.cos(a) + f3), [x, y] = edge(a, k);
      const near = Math.min(...eyes.map(e => Math.hypot(x - e[0], y - e[1]) / e[2]));
      if (near > 1.3 && R() < .1 + .9 * fold ** 3) both(x, y, .24 + .62 * fold * k, 0, 0, R() < warm ? 1 : 0);
    }
    // limbs below and antennae above: curves that sway more toward the tip
    const curve = (a0, len, bend, wav, m, tip, amp, put = both) => {
      const [x0, y0] = edge(a0, .97), ph = u(0, 6.28); let x = x0, y = y0, d = a0;
      for (let i = 0; i < m; i++) {
        const k = i / m; d = a0 + bend * k + wav * Math.sin(k * 7 + ph);
        x += Math.sin(d) * len / m; y += Math.cos(d) * len / m;
        put(x + u(-.008, .008), y + u(-.008, .008), .85 - .5 * k * (tip ? .4 : 1), ph + k * 3, amp * k * k);
      }
      if (tip) for (let i = 0; i < 26; i++) { const a = u(0, 6.28), r = tip * Math.sqrt(R()); put(x + Math.cos(a) * r, y + Math.sin(a) * r, 1, ph + 3, amp, 1); }
    };
    if (zero) {
      for (let i = 0; i < 4; i++) curve(Math.PI - .2 - i * .31, .3 + .035 * (i % 2), -.12 - .3 * i, .42, 46, .024, .06);
      // one antenna, straight up from the middle of the head
      curve(0, .4, 0, .13, 80, .042, .1, (x, y, l, p = 0, s = 0, w = 0) => G.push([x, y, l, p, s, w]));
    } else {
      const legs = n(1, 4), len = u(.25, .72), bend = u(-.5, 1.1), wav = u(0, .55), foot = R() < .35 ? u(.02, .035) : 0;
      for (let i = 0; i < legs; i++) curve(Math.PI - .16 - (i / legs) * u(.9, 1.15), len * u(.82, 1.05), bend * -1 * (i / legs + .15), wav, 46, foot, .06);
      if (R() < .4) curve(u(1.35, 1.75), u(.25, .5), u(-1.5, 1.2), wav * .6, 40, R() < .4 ? .03 : 0, .08);
      const ant = pick([0, 1, 1, 1, 2]);
      for (let i = 0; i < ant; i++) curve(.24 + i * .42 + u(0, .14), u(.2, .48), u(-.5, 1.3), wav * .4, 34, R() < .65 ? u(.025, .042) : 0, .07);
      if (R() < .22) { const rx = u(.8, 1), ry = u(.1, .2), yy = u(-.1, .1); for (let i = 0; i < 90; i++) { const a = Math.PI * R() - Math.PI / 2; const x = Math.cos(a) * rx, y = yy + Math.sin(a) * ry; if (y < yy || Math.abs(x) > .56 * sx) both(x, y, .5); } }

    }

    // fit into a square with sides of 1
    let x1 = 0, y0 = 9, y1 = -9; for (const g of G) { x1 = Math.max(x1, Math.abs(g[0])); y0 = Math.min(y0, g[1]); y1 = Math.max(y1, g[1]); }
    const k = .94 / Math.max(2 * x1, y1 - y0), cy = (y0 + y1) / 2;
    for (const g of G) { g[0] *= k; g[1] = (g[1] - cy) * k; g[4] *= k; }
    for (const e of eyes) { e[0] *= k; e[1] = (e[1] - cy) * k; e[2] *= k; }
    const eye = zero ? { E, x: 0, y: -cy * k, r: .55 * k } : null;
    return { name, G, eyes, eye, hue: zero ? 196 : pick([188, 192, 196, 204, 172, 228, 262]), beat: u(.7, 1.3), blink: u(3.4, 6.5) };
  };

  /* draw at (x, y), size s, in CSS px. o.t seconds, o.a strength 0..1, o.in 0..1 grains gathering,
     o.look [-1..1, -1..1] where the eyes turn */
  const draw = (c, A, x, y, s, o = {}) => {
    const t = (o.t || 0) * A.beat, a = o.a ?? 1, near = o.in ?? 1, look = o.look || [0, 0], far = (1 - near) ** 2;
    const lift = Math.sin(t * 1.1) * .012, breath = 1 + Math.sin(t * 1.1 + 1) * .012, step = s < 60 ? 2 : 1, px = Math.max(.75, Math.min(1.2, s / 125));
    c.save(); c.globalCompositeOperation = 'lighter';
    const lights = [[], [], [], [], []];
    for (let i = 0; i < A.G.length; i += 1) {
      const g = A.G[i]; if (step > 1 && (i >> 1) % step) continue;
      const sw = Math.sin(t * 1.7 + g[3]) * g[4], q = i * 2.399963, w = far * (.35 + (i * .618 % 1) * .9);
      const X = x + (g[0] * breath + sw + Math.cos(q) * w) * s, Y = y - (g[1] * breath + lift + Math.abs(sw) * .3 + Math.sin(q) * w) * s;
      const l = Math.min(3, Math.floor(g[2] * 4)); lights[g[5] ? 4 : l].push(X, Y);
    }
    lights.forEach((L, l) => {
      c.fillStyle = l === 4 ? `rgba(255,206,150,${.85 * a * near})` : `hsla(${A.hue},${88 - l * 8}%,${58 + l * 8}%,${(.26 + l * .22) * a * near})`;
      for (let i = 0; i < L.length; i += 2) c.fillRect(L[i] - px / 2, L[i + 1] - px / 2, px, px);
    });
    if (A.eye && EYE.px) { // the turn takes six seconds, like the logo's; it stands at one moment where motion is reduced
      const { E, x: ex, y: ey, r } = A.eye, f = o.still ? 9 : ((o.t || 0) * 6 + 4) % 36, z = Math.max(.75, Math.min(1.5, s / 105)), T = 12;
      // where the grains lie closer than their own size, each gives less, so the iris keeps its lines
      const thin = [1500 / (3.14 * .96), 1100 / (3.14 * .176) + 1500 / (3.14 * .96)].map(d => Math.min(1, 1.25 * (r * s) ** 2 / (d * z * z)));
      const B = Array.from({ length: T * 2 }, () => []);
      for (let i = 0; i < E.length; i++) {
        const g = E[i], g2 = g[0] * g[0] + g[1] * g[1], q = Math.max(0, 1 - g2), l = Math.max(.06, eyeAt(g[0] - look[0] * .09 * q, g[1] + look[1] * .09 * q, f));
        const w = far * (.35 + (i * .618 % 1) * .9), h = i * 2.399963;
        B[(g2 < .176 ? T : 0) + Math.min(T - 1, l * 15 | 0)].push(x + ((ex + g[0] * r) * breath + Math.cos(h) * w) * s, y - ((ey + g[1] * r) * breath + lift + Math.sin(h) * w) * s);
      }
      B.forEach((L, i) => { const l = i % T / (T - 1), v = Math.min(1, i < T ? .07 + 2.1 * l : .02 + 1.5 * l ** 1.1) * thin[i / T | 0]; c.fillStyle = `rgba(${210 + l * 40 | 0},${230 + l * 20 | 0},244,${v * a * near})`; for (let i = 0; i < L.length; i += 2) c.fillRect(L[i] - z / 2, L[i + 1] - z / 2, z, z); });
    }
    // eyes: a thin ring and a light that looks around; they close for a moment now and then
    const b = (o.t || 0) % A.blink, open = o.still ? 1 : b < .16 ? Math.abs(b - .08) / .08 : 1, ea = a * near * near;
    for (const e of A.eyes) {
      const ex = x + e[0] * s, eyy = y - (e[1] + lift) * s, r = e[2] * s;
      c.strokeStyle = `hsla(${A.hue},80%,80%,${.62 * ea})`; c.lineWidth = Math.max(.6, s * .006);
      c.beginPath(); c.ellipse(ex, eyy, r, Math.max(.3, r * open), 0, 0, 6.2832); c.stroke();
      if (open > .5) { c.fillStyle = `rgba(255,255,255,${.95 * ea})`; c.beginPath(); c.arc(ex + look[0] * r * .42, eyy + look[1] * r * .42, Math.max(.8, r * .3), 0, 6.2832); c.fill(); }
    }
    c.restore();
  };

  /* ---------- where it lives: the dark side of the Moon in the opening. One small light
     twinkles there. The Moon's torch (next.js) shows the alien and its words only inside the
     beam; touching the light, or Enter on it, holds the beam there for a while. ---------- */
  const hero = document.querySelector('.hero'), moon = hero && hero.querySelector('.moon'), pic = moon && moon.querySelector('img');
  if (!pic) return;
  const root = document.documentElement, ja = root.lang === 'ja', reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  let back = false; try { back = ok(localStorage.getItem(KEY)); } catch {}
  const zero = () => { if (location.hash !== '#id0') return false; keep('0'); try { history.replaceState(null, '', location.pathname + location.search); } catch {} return true; };
  const came = zero();
  let A = make(id());
  const meet = n => { A = make(n); if (n === '0') loadEye(() => wake()); };
  const words = () => A.name === '0' ? [ja ? 'おかえり，宇宙人' : 'Welcome home, alien', 'ID 0'] : ja ? [back ? 'また会えた，宇宙人' : 'あなたも，宇宙人', 'ID ' + A.name] : [back ? 'Hello again, alien' : 'You too, an alien', 'ID ' + A.name];

  const cv = document.createElement('canvas'); cv.className = 'alien-cv'; cv.setAttribute('aria-hidden', 'true');
  const b = document.createElement('button'); b.type = 'button'; b.className = 'alien-light'; b.setAttribute('aria-expanded', 'false');
  b.setAttribute('aria-label', ja ? '月の夜の側にある小さな灯り' : 'A small light on the dark side of the Moon');
  const say = document.createElement('p'); say.className = 'alien-say'; say.setAttribute('role', 'status');
  hero.append(cv, b, say);
  const c = cv.getContext('2d');
  if (A.name === '0') meet('0');

  // the Moon's day side ends along this line (x at a height y, as parts of the picture)
  const dusk = y => y < .105 ? .455 : y < .21 ? .455 - (y - .105) * 1.38 : Math.max(.24, .31 - (y - .21) * .29);
  let P = null; // { x, y, s, side, R } in the hero's own px
  const place = () => {
    const H = hero.getBoundingClientRect(), w = pic.offsetWidth, mx = pic.offsetLeft, my = pic.offsetTop, phone = innerWidth <= 760;
    if (!w) return;
    const busy = [...hero.querySelectorAll('.eyebrow, .name .reveal, .name .ja, .alias .morph, .lede, .cta .btn')].map(e => {
      const r = document.createRange(); r.selectNodeContents(e); const q = e.matches('.btn') ? e.getBoundingClientRect() : r.getBoundingClientRect();
      return [q.left - H.left, q.top - H.top, q.right - H.left, q.bottom - H.top]; });
    busy.push([0, 0, H.width, 62]);
    let best = null;
    // a tall block (words under the figure) where there is room, else a flat one (words beside it);
    // on a very small phone, as a last resort, further down
    for (const [side, s, low] of phone ? [[1, 62], [1, 54], [1, 48], [1, 54, 1]] : [[0, 124], [0, 104], [0, 88], [1, 62], [1, 50]]) {
      const L = side ? s / 2 + 132 : Math.max(s / 2, 80), Rr = side ? s / 2 : L, T = s / 2, B = side ? s / 2 : s / 2 + 50, pad = side ? 3 : 22;
      for (let fy = .1; fy < (low ? .95 : .5); fy += .01) for (let fx = dusk(fy) + (side ? .01 : .05); fx < .8; fx += .01) {
        const x = mx + fx * w, y = my + fy * w;
        if (x + Rr > Math.min(H.width, innerWidth) - 14 || x - L < 8 || y + B > H.height - 20 || y + B > innerHeight - 16) continue;
        if (busy.some(r => x - L - pad < r[2] && x + Rr + pad > r[0] && y - T - pad < r[3] && y + B + pad > r[1])) continue;
        const d = Math.hypot(fx - .37, fy - .3);
        if (!best || d < best.d) best = { x, y, s, side, d };
      }
      if (best) break;
    }
    P = best; b.hidden = !P; cv.hidden = !P; if (!P) return;
    P.R = phone ? innerWidth * .34 : Math.min(190, innerWidth * .26);
    const l = P.side ? P.s / 2 + 150 : 130, W = P.side ? l + P.s / 2 + 30 : 260, T = P.s / 2 + 34, Hh = T + P.s / 2 + (P.side ? 34 : 66), d = Math.min(2, devicePixelRatio || 1);
    P.ox = l; P.oy = T; P.W = W; P.H = Hh;
    Object.assign(cv.style, { left: P.x - l + 'px', top: P.y - T + 'px', width: W + 'px', height: Hh + 'px' });
    cv.width = Math.round(W * d); cv.height = Math.round(Hh * d); c.setTransform(d, 0, 0, d, 0, 0);
    b.style.left = P.x + 'px'; b.style.top = P.y + 'px'; b.style.setProperty('--s', P.s + 'px');
    wake();
  };

  let tx = -1e4, ty = -1e4, bx = -1e4, by = -1e4, inside = false, pin = 0, held = false, k = 0, beam = 0, raf = 0, last = 0, clock = 0, seen = true;
  const calm = () => reduce || root.classList.contains('motion-off');
  const wake = () => { if (!raf && P && seen) { last = 0; raf = requestAnimationFrame(frame); } };
  function frame(now) {
    raf = 0; if (!P) return;
    const dt = last ? Math.min(.05, (now - last) / 1000) : .016; last = now; clock += calm() ? 0 : dt;
    if (held && pin && now > pin) close();
    const hx0 = P.x - (P.side ? 58 : 0), hy0 = P.y + (P.side ? 0 : 22), gx = held ? hx0 : tx, gy = held ? hy0 : ty, lit = held || inside;
    if (bx < -9e3 || calm()) { bx = gx; by = gy; } else if (lit) { bx += (gx - bx) * .18; by += (gy - by) * .18; }
    beam += ((lit ? 1 : 0) - beam) * (calm() ? 1 : .09);
    const near = lit && Math.hypot(bx - P.x, by - P.y) < P.R * .95 ? 1 : 0;
    k = calm() ? near : Math.max(0, Math.min(1, k + (near ? dt / .9 : -dt / .7)));
    if (held && !inside && !reduce) { moon.classList.add('torch'); moon.style.setProperty('--tx', hx0 - pic.offsetLeft + 'px'); moon.style.setProperty('--ty', hy0 - pic.offsetTop + 'px'); }
    const e = k * k * (3 - 2 * k); b.style.setProperty('--k', (e * beam).toFixed(3));
    c.clearRect(0, 0, P.W, P.H);
    if (k > 0 && beam > .01) {
      const lx = Math.max(-1, Math.min(1, (tx - P.x) / 90)), ly = Math.max(-1, Math.min(1, (ty - P.y) / 90));
      draw(c, A, P.ox, P.oy, P.s, { t: clock, in: e, a: .82, still: calm(), look: held && !inside ? [0, 0] : [lx, ly] });
      const m = words(), q = Math.max(0, (e - .45) / .55), f = getComputedStyle(root), jp = f.getPropertyValue('--sans') || 'sans-serif', mono = f.getPropertyValue('--mono') || 'monospace';
      c.save(); c.textAlign = P.side ? 'right' : 'center'; c.textBaseline = 'middle';
      const X = P.side ? P.ox - P.s / 2 - 10 : P.ox, Y = P.side ? P.oy - 9 : P.oy + P.s / 2 + 18;
      c.fillStyle = `rgba(226,226,226,${.92 * q})`; c.font = `400 ${P.side ? 12 : 13}px ${jp}`; c.fillText(m[0], X, Y);
      c.fillStyle = `rgba(66,192,226,${q})`; c.font = `400 ${P.side ? 12 : 13}px ${mono}`; c.fillText(m[1], X, Y + (P.side ? 18 : 21));
      // keep only what the beam falls on
      const hx = bx - P.x + P.ox, hy = by - P.y + P.oy, g = c.createRadialGradient(hx, hy, 0, hx, hy, P.R);
      g.addColorStop(0, `rgba(0,0,0,${beam})`); g.addColorStop(.62, `rgba(0,0,0,${beam})`); g.addColorStop(1, 'rgba(0,0,0,0)');
      c.globalCompositeOperation = 'destination-in'; c.fillStyle = g; c.fillRect(0, 0, P.W, P.H); c.restore();
    }
    const rest = !lit && beam < .01 || calm() && !(held && pin) || (lit && !near && k === 0 && Math.hypot(gx - bx, gy - by) < .5);
    if (!rest && seen) raf = requestAnimationFrame(frame);
  }
  const open = () => { if (!P) return; held = true; pin = reduce ? 0 : performance.now() + 9000; b.setAttribute('aria-expanded', 'true'); say.textContent = words().join(' '); wake(); };
  function close() { held = false; pin = 0; b.setAttribute('aria-expanded', 'false'); say.textContent = ''; if (!inside) moon.classList.remove('torch'); wake(); }
  b.addEventListener('click', () => (held ? close() : open()));
  b.addEventListener('blur', () => { if (held && reduce) close(); });
  b.addEventListener('keydown', e => { if (e.key === 'Escape' && held) close(); });
  let off = 0;
  const aim = e => { if (reduce) return; const H = hero.getBoundingClientRect(); tx = e.clientX - H.left; ty = e.clientY - H.top; clearTimeout(off);
    if (!inside) { inside = true; if (beam < .02) { bx = tx; by = ty; } } wake(); };
  const away = ms => { clearTimeout(off); off = setTimeout(() => { inside = false; wake(); }, ms); };
  hero.addEventListener('pointermove', aim); hero.addEventListener('pointerdown', aim);
  hero.addEventListener('pointerleave', e => away(e.pointerType === 'mouse' ? 0 : 1400));
  hero.addEventListener('pointerup', e => { if (e.pointerType !== 'mouse') away(1400); });
  hero.addEventListener('pointercancel', () => away(600));
  new IntersectionObserver(es => { seen = es[0].isIntersecting; b.classList.toggle('on', seen); wake(); }).observe(hero);
  let rs = 0; const again = () => { clearTimeout(rs); rs = setTimeout(place, 160); };
  addEventListener('resize', again); new ResizeObserver(again).observe(hero.querySelector('.hero-in') || hero);
  (document.fonts ? document.fonts.ready : Promise.resolve()).then(place); if (!pic.complete) pic.addEventListener('load', place);
  if (came) setTimeout(() => open(), 2800);
  addEventListener('hashchange', () => { if (zero()) { meet('0'); k = 0; scrollTo(0, 0); open(); } });
})();
