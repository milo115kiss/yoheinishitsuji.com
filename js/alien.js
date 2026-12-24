/* The visitor's own alien. ID 0 is Yohei: a browser keeps it once the page has been
   opened there with #id0 at the end of its address (a playful way in, not a protected one). A visitor gets an ID such as 7KQ2-M9XT-4B (50 random
   bits, so two people practically never share one), and everything about the figure (outline,
   limbs, antennae, eyes, tint, the way it moves) is worked out from the whole ID. It is made on
   the first visit and kept only in this browser; nothing is counted and nothing is sent. */
(() => {
  if (!window.crypto || !crypto.getRandomValues) return;
  const KEY = 'alien', AZ = '0123456789ABCDEFGHJKMNPQRSTVWXYZ'; // no I, L, O or U, which are easy to misread
  const ok = s => /^[0-9A-HJKMNP-TV-Z]{4}-[0-9A-HJKMNP-TV-Z]{4}-[0-9A-HJKMNP-TV-Z]{2}$/.test(s || '') || s === '0';
  let met = false; try { met = !!localStorage.getItem('alien-met'); } catch {} // has this browser's alien been seen in the light yet?
  const meeting = () => { if (!met) { met = true; try { localStorage.setItem('alien-met', '1'); } catch {} } };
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
  const waits = [];
  const loadEye = done => {
    if (EYE.px) { done && done(); return; } if (done) waits.push(done);
    if (EYE.asked) return; EYE.asked = true;
    const got = () => { const im = new Image(); im.onload = () => {
      const o = document.createElement('canvas'); o.width = im.width; o.height = im.height; const x = o.getContext('2d', { willReadFrequently: true });
      x.drawImage(im, 0, 0); EYE.px = x.getImageData(0, 0, im.width, im.height).data; liftEye(im); waits.splice(0).forEach(f => f()); }; im.src = window.AlienEye; };
    if (window.AlienEye) { got(); return; } // the page asks for it along with this file
    const s = document.createElement('script'); s.src = src.replace(/alien\.js/, 'alien0.js'); s.onload = got; document.head.append(s);
  };
  /* At a small size the logo's own greys sink into the dark, and for half of the turn the iris is in
     shadow. So the small figures use two lifted copies: the whole disc with the light sweeping round
     it, and the iris alone, larger and always lit, with its bright spot moving over the pupil. */
  const liftEye = im => {
    const n = EYE.n, mk = (f, keep) => {
      const o = document.createElement('canvas'); o.width = im.width; o.height = im.height; const x = o.getContext('2d'), d = x.createImageData(im.width, im.height);
      for (let i = 0; i < im.width * im.height; i++) {
        const X = i % im.width % n, Y = (i / im.width | 0) % n, R = Math.hypot(X - n / 2 + .5, Y - n / 2 + .5) / (n / 2), v = f(EYE.px[i * 4] / 255, R);
        d.data[i * 4] = v * 250; d.data[i * 4 + 1] = v * 253; d.data[i * 4 + 2] = Math.min(255, v * 262); d.data[i * 4 + 3] = 255 * keep(R);
      }
      x.putImageData(d, 0, 0); return o; };
    EYE.disc = mk(l => .1 + .75 * Math.min(1, l * 1.9) ** .85, R => Math.max(0, Math.min(1, (1 - R) * 14)));
    EYE.iris = mk(l => Math.min(1, Math.max(0, l - .07) * 1.75) ** .82, R => Math.max(0, Math.min(1, (.4 - R) * 9)));
  };
  // the eye as a small picture: centre (x, y), width D, turn t in seconds, look -1..1
  const smallEye = (c, x, y, D, t, lx = 0, ly = 0, a = 1) => {
    if (!EYE.disc) return; const n = EYE.n, cut = (im, f, X, Y, S, al) => { const i = Math.floor(f), w = f - i;
      for (const [q, k] of [[i, 1], [i + 1, w]]) if (k > .01) { const m = (q % 36 + 36) % 36; c.globalAlpha = al * k; c.drawImage(im, m % 6 * n, (m / 6 | 0) * n, n, n, X - S / 2, Y - S / 2, S, S); } };
    c.save(); c.imageSmoothingQuality = 'high'; c.beginPath(); c.arc(x, y, D / 2, 0, 6.2832); c.clip(); c.fillStyle = `rgba(16,18,20,${a})`; c.fillRect(x - D, y - D, D * 2, D * 2);
    cut(EYE.disc, (t * 6 + 4) % 36, x, y, D, .62 * a);
    const S = D * 1.62, X = x + lx * D * .13, Y = y + ly * D * .1; // the iris, a little larger than life
    c.globalAlpha = a; const g = c.createRadialGradient(X, Y, 0, X, Y, S * .2); g.addColorStop(0, 'rgba(8,9,11,1)'); g.addColorStop(.8, 'rgba(8,9,11,.95)'); g.addColorStop(1, 'rgba(8,9,11,0)'); c.fillStyle = g; c.fillRect(x - D, y - D, D * 2, D * 2);
    cut(EYE.iris, 6.4 + 4.6 * Math.sin(t * 1.05), X, Y, S, a);
    c.restore();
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
    const O = []; for (let i = 0; i <= 40; i++) O.push(edge(Math.PI * i / 40));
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
    for (const p of O) { p[0] *= k; p[1] = (p[1] - cy) * k; }
    for (const e of eyes) { e[0] *= k; e[1] = (e[1] - cy) * k; e[2] *= k; }
    const eye = zero ? { E, x: 0, y: -cy * k, r: .55 * k } : null;
    return { name, G, O, foot: (y0 - cy) * k, eyes, eye, hue: zero ? 196 : pick([188, 192, 196, 204, 172, 228, 262]), beat: u(.7, 1.3), blink: u(3.4, 6.5) };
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
    if (A.eye && EYE.px && !o.noeye) { // the turn takes six seconds, like the logo's; it stands at one moment where motion is reduced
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
  /* The same figure standing on the Moon: small, in the Moon's own greys with only a breath of its
     tint, lit from the left as the picture is, with a shadow on the ground to the right. */
  const stand = (c, A, x, y, s, o = {}) => {
    const up = o.up || 0, t = (o.t || 0) * A.beat + (o.legs || 0), sway = Math.sin(t * 1.1) * .008, look = o.look || [0, 0], X = v => x + v * s, Y = v => y - up - (v + sway) * s, fy = y - A.foot * s, px = Math.max(.62, s / 62);
    c.save();
    // the shadow: darkest under the feet, then long and thin over the ground, away from the Sun
    c.save(); c.translate(x + up * .9, fy - s * .02); c.globalAlpha = 1 / (1 + up * .12);
    for (const [w, h, dx, a] of [[.3, .05, .04, .7], [.44, .075, .24, .42], [.62, .1, .46, .26]]) {
      c.save(); c.translate(dx * s, dx * s * .1); c.rotate(.1); c.scale(w * s, h * s); const g = c.createRadialGradient(0, 0, 0, 0, 0, 1); g.addColorStop(0, `rgba(0,0,0,${a})`); g.addColorStop(.55, `rgba(0,0,0,${a * .7})`); g.addColorStop(1, 'rgba(0,0,0,0)'); c.fillStyle = g; c.fillRect(-1, -1, 2, 2); c.restore();
    }
    c.restore();
    // the body: matt, bright on the side of the Sun; the ground shows through a little
    if (!A.eye) {
      c.beginPath(); A.O.forEach((p, i) => (i ? c.lineTo(X(p[0]), Y(p[1])) : c.moveTo(X(p[0]), Y(p[1])))); for (let i = A.O.length - 1; i >= 0; i--) c.lineTo(X(-A.O[i][0]), Y(A.O[i][1])); c.closePath();
      const g = c.createLinearGradient(x - s * .34, y - s * .12, x + s * .34, y + s * .12); g.addColorStop(0, `hsla(${A.hue},7%,58%,.8)`); g.addColorStop(.42, `hsla(${A.hue},8%,33%,.82)`); g.addColorStop(1, `hsla(${A.hue},9%,9%,.88)`); c.fillStyle = g; c.fill();
    }
    const B = Array.from({ length: 5 }, () => []);
    for (let i = 0; i < A.G.length; i++) {
      const g = A.G[i]; if (g[2] < .34 && !g[5]) continue;
      const limb = g[4] || g[3], sw = Math.sin(t * 1.7 + g[3]) * g[4], side = Math.max(0, Math.min(1, .5 - g[0] * 1.15)), l = (.3 + .7 * side) * (limb ? 1 : .35 + .65 * g[2]);
      B[Math.min(4, l * 5 | 0)].push(X(g[0] + sw), Y(g[1]));
    }
    B.forEach((L, l) => { c.fillStyle = `hsla(${A.hue},12%,${24 + l * 13}%,${.42 + l * .09})`; for (let i = 0; i < L.length; i += 2) c.fillRect(L[i] - px / 2, L[i + 1] - px / 2, px, px); });
    if (A.eye) {
      const D = A.eye.r * 2 * s, ex = X(A.eye.x), ey = Y(A.eye.y); smallEye(c, ex, ey, D, o.still ? 1.2 : o.t || 0, look[0], look[1], .92);
      const g = c.createLinearGradient(ex - D / 2, ey, ex + D / 2, ey); g.addColorStop(0, 'rgba(205,210,214,.2)'); g.addColorStop(.45, 'rgba(0,0,0,0)'); g.addColorStop(1, 'rgba(0,0,0,.42)'); c.fillStyle = g; c.beginPath(); c.arc(ex, ey, D / 2, 0, 6.2832); c.fill();
    }
    const b = (o.t || 0) % A.blink, open = o.still ? 1 : b < .16 ? Math.abs(b - .08) / .08 : 1;
    for (const e of A.eyes) {
      const ex = X(e[0]), ey = Y(e[1]), R = Math.max(1.5, e[2] * s * 1.12);
      c.fillStyle = 'rgba(7,8,10,.92)'; c.beginPath(); c.ellipse(ex, ey, R, Math.max(.35, R * open), 0, 0, 6.2832); c.fill();
      if (open > .5) { c.fillStyle = 'rgba(214,220,224,.9)'; c.beginPath(); c.arc(ex + look[0] * R * .4 - R * .12, ey + look[1] * R * .4 - R * .12, Math.max(.6, R * .36), 0, 6.2832); c.fill(); }
    }
    c.restore();
  };

  /* ID 0 is one being, so it is only ever in one place: at the name, on the Moon, or on its way
     between them as grains. The peek below and the journeys at the end share this. */
  const trip = { loc: 'name', fly: null, name: null, lit: false };

  /* ---------- ID 0 lives behind the name: small, over the "s" of "tsu". It comes with the letters
     as the page opens and rests there, looking about. From there it bobs, slips down and pops up
     again, and sets out for the Moon; those are short, and it always comes back here. The drawing
     lies behind the letters and stops at the edge of the "s", so nothing shows through the gaps.
     The heading's own text is left as it is. ---------- */
  (() => {
    const h1 = document.querySelector('.hero h1[data-field]'), name = h1 && h1.querySelector('.reveal'); if (!name) return;
    const root = document.documentElement, reduce = matchMedia('(prefers-reduced-motion: reduce)').matches, still = () => reduce || root.classList.contains('motion-off');
    const cv = document.createElement('canvas'); cv.className = 'alien-peek'; if (!still()) cv.style.opacity = 0; cv.setAttribute('aria-hidden', 'true');
    const Z = make('0'); let Q = null, S1 = null, raf = 0, last = 0, seen = false, ready = false, shown = false, out = 0;
    // what it does next: soon after it is first seen, or seen again, a bob and then the Moon
    const FIRST = ['bob', 'go'], ROUND = ['bob', 'hide', 'bob', 'go']; let plan = FIRST.slice(), act = null, due = 0;
    const place = () => {
      const all = [...name.querySelectorAll('.ch')], ch = all[all.length - 4]; // ...t [s] u j i
      if (!ch || ch.textContent !== 's') return;
      const cs = getComputedStyle(name), em = parseFloat(cs.fontSize), q0 = ch.getBoundingClientRect(), H = h1.parentElement.getBoundingClientRect(), d = Math.min(2, devicePixelRatio || 1);
      // where the letter will be once it has settled: it slides in from a little lower
      const lag = new DOMMatrixReadOnly(getComputedStyle(ch).transform).m42 || 0, q = { left: q0.left, width: q0.width, height: q0.height, top: q0.top - lag }; S1 = ch;
      let D = em * (em < 60 ? .52 : .44);
      // the antenna stays clear of the line above the name
      const head = q.top + q.height * .32, half = D * .6; for (const e of document.querySelectorAll('.hero .eyebrow span')) for (const b of e.getClientRects()) if (b.left < q.left + q.width / 2 + half && b.right > q.left + q.width / 2 - half && b.top < head) D = Math.max(em * .3, Math.min(D, (head - b.bottom - 4) / 1.27));
      const W = Math.ceil(D * 2.6), up = Math.ceil(D * 1.35), Hh = up + Math.ceil(em * .3);
      // the top edge of this very "s", column by column
      const o = document.createElement('canvas'), k = 2; o.width = Math.ceil(q.width * k) + 8; o.height = Math.ceil(em * k * 1.6); const x = o.getContext('2d', { willReadFrequently: true });
      x.font = `${cs.fontWeight} ${em * k}px ${cs.fontFamily}`; const m = x.measureText('s'), asc = m.fontBoundingBoxAscent || em * k * .8, dsc = m.fontBoundingBoxDescent || em * k * .2, by = em * k;
      x.fillText('s', 4, by);
      const px = x.getImageData(0, 0, o.width, o.height).data, top = [];
      for (let i = 0; i < o.width; i++) { let y = -1; for (let j = 0; j < o.height; j++) if (px[(j * o.width + i) * 4 + 3] > 127) { y = j; break; } top.push(y); }
      const base = q.top - H.top + (q.height - (asc + dsc) / k) / 2 + asc / k, at = i => base + (top[i] - by) / k;
      const ink = top.map((y, i) => [i, y]).filter(p => p[1] >= 0 && p[1] < by - em * k * .36); if (!ink.length) return; // the upper bow only
      const peak = ink.reduce((a, p) => (p[1] < a[1] ? p : a)), left = q.left - H.left - 4 / k, mid = left + (ink[0][0] + ink[ink.length - 1][0]) / 2 / k, ty = at(peak[0]);
      const ox = mid - W / 2, oy = ty - up;
      Q = { em, D, W, H: Hh, d, s: D / (2 * Z.eye.r), x: W / 2, y: up, edge: ink.map(([i]) => [left + i / k - ox, at(i) - oy]) };
      Object.assign(cv.style, { left: ox + 'px', top: oy + 'px', width: W + 'px', height: Hh + 'px' });
      cv.width = Math.round(W * d); cv.height = Math.round(Hh * d);
      if (!cv.isConnected) h1.before(cv);
      if (ready && trip.loc === 'name') rest(); go(); if (trip.aim) trip.aim();
    };
    const rise = a => 1 + 2.4 * (a - 1) ** 3 + 1.4 * (a - 1) ** 2; // up fast, a little too far, and back
    // how far out it is (0 hidden, 1 out), and where it looks, u seconds into one visit
    const pose = u => {
      if (u < .9) return [.02 + .3 * Math.min(1, u / .28) - (u > .62 ? .12 * Math.min(1, (u - .62) / .28) : 0), 0, 0];
      if (u < 1.35) return [.2 + .8 * rise((u - .9) / .45), 0, 0];
      return [1, 0, 0];
    };
    const sm = v => (v = Math.max(0, Math.min(1, v))) * v * (3 - 2 * v);
    // at rest: a slow breath, and a look to one side, the other, and ahead
    const idle = t => { const c = t % 9; return [1 + .012 * Math.sin(t * 2.2), -sm((c - 2) / .3) + 2 * sm((c - 3.6) / .35) - sm((c - 5.4) / .3), .1]; };
    const MOVES = {
      bob: { d: 1.5, at: u => { const v = u % .75 / .75, k = v < .34 ? sm(v / .34) : v < .46 ? 1 : 1 - rise((v - .46) / .54); return [1 - .62 * k, 0, .1]; } },
      hide: { d: 2.15, at: u => (u < .3 ? [1 - (u / .3) ** 2, 0, 0] : u < .8 ? [0, 0, 0] : pose(u - .8)) },
      go: { d: .7, at: u => [1, sm(u / .35), .1] }, // a look at the Moon before it leaves
    };
    const paint = (o, lx, ly, t, hold, c = cv.getContext('2d')) => {
      const { W, H, d, s, D } = Q; if (c.canvas === cv) out = o; c.setTransform(d, 0, 0, d, 0, 0); c.clearRect(0, 0, W, H); if (o <= .001) return;
      // out: the eye's centre stands a good quarter of its height above the edge; hidden: even the antenna is below it
      const cy = Q.y + D * (1.02 - 1.33 * o), e = Q.edge, drop = Q.em * .05;
      c.save(); c.beginPath(); c.moveTo(0, 0); c.lineTo(W, 0); c.lineTo(W, e[e.length - 1][1] + drop); for (let i = e.length - 1; i >= 0; i--) c.lineTo(e[i][0], e[i][1] + drop); c.lineTo(0, e[0][1] + drop); c.closePath(); c.clip();
      c.fillStyle = 'rgba(0,0,0,.92)'; c.beginPath(); c.arc(Q.x, cy, D / 2 + .5, 0, 6.2832); c.fill();
      draw(c, Z, Q.x, cy + Z.eye.y * s, s, { t, still: hold, noeye: 1, a: 1 });
      smallEye(c, Q.x, cy, D - 1, hold ? 1.2 : t, lx, ly);
      c.restore();
    };
    const go = () => { if (Q && ready && seen && !raf) raf = requestAnimationFrame(frame); };
    const clear = () => { if (Q) { paint(0); cv.style.opacity = ''; } }, now0 = () => performance.now();
    const rest = () => { if (!Q) return; const [o, x, y] = idle(0); if (shown || still()) cv.style.opacity = ''; paint(still() && (trip.lit || trip.loc === 'sun') ? 0 : 1, still() ? 0 : x, still() ? 0 : y, still() ? 0 : 3.7, still()); };
    const begin = ms => { act = null; plan = FIRST.slice(); due = now0() + ms; };
    trip.name = {
      // the eye's centre and width, and the edge it looks over, in the hero's px
      at: () => { if (!Q) return null; const H = cv.closest('.hero').getBoundingClientRect(), q = cv.getBoundingClientRect(), y = q.top - H.top + Q.y; return { x: q.left - H.left + Q.x, y: y - Q.D * .31, D: Q.D, b: y }; }, here: () => shown || still(),
      go, off: clear, fade: a => { cv.style.opacity = a >= 1 ? '' : a; },
      // the figure as it is now (or, when it is hidden, as it would stand), with its place in the hero
      sheet: (coming) => { if (!Q) return null; const H = cv.closest('.hero').getBoundingClientRect(), q = cv.getBoundingClientRect(), hidden = !coming && out < .1;
        const o = document.createElement('canvas'); o.width = cv.width; o.height = cv.height; const x = o.getContext('2d', { willReadFrequently: true });
        if (coming || hidden) { paint(1, 0, .1, 6.8, false, x); if (coming) { cv.style.opacity = 0; paint(1, 0, .1, 6.8); } } else x.drawImage(cv, 0, 0);
        return { im: o, d: Q.d, x: q.left - H.left, y: q.top - H.top, dark: hidden }; },
      // back at the name, where it stays for a good while
      land: () => { cv.style.opacity = ''; act = null; plan = ROUND.slice(); due = now0() + 2600; go(); },
      rest: ms => { begin(ms); rest(); go(); },
    };
    function frame(now) {
      raf = 0; if (!Q) return;
      if (still()) { cv.style.opacity = ''; shown = true; paint(trip.lit || trip.loc === 'sun' ? 0 : 1, 0, 0, 0, true); return; }
      if (trip.loc !== 'name') return;
      if (!act && shown && now - last < 38) { raf = requestAnimationFrame(frame); return; } last = now; // at rest it needs few frames
      if (!shown) { // it comes out of the blur together with its letter
        const a = +getComputedStyle(S1).opacity; cv.style.opacity = a; if (a > .98) { shown = true; cv.style.opacity = ''; due = now + 700; }
      } else if (!act && now >= due) { let k = plan.shift() || 'bob'; if (k === 'go' && !(trip.fly && trip.can())) k = 'bob'; if (!plan.length) plan = ROUND.slice(); act = { k, t0: now }; }
      const t = now / 1000; let p = idle(t);
      if (act) { const m = MOVES[act.k], u = (now - act.t0) / 1000;
        if (u < m.d) p = m.at(u); else { const k = act.k; act = null; due = now + (k === 'bob' && plan[0] === 'go' && plan.length === 1 ? 2000 : 4200 + Math.random() * 1600); if (k === 'go') { paint(1, 1, .1, t); trip.fly('sun'); return; } } }
      paint(p[0], p[1], p[2], t);
      if (seen) raf = requestAnimationFrame(frame);
    }
    // out of view it simply waits at the name, so it is there when the title comes back
    new IntersectionObserver(es => { const v = es[0].isIntersecting; if (v !== seen && ready && trip.loc === 'name') { begin(700); if (!v && shown) rest(); } seen = v; go(); }).observe(h1);
    let was = still(); new MutationObserver(() => { if (still() === was) return; was = !was; begin(1200); go(); }).observe(root, { attributes: true, attributeFilter: ['class'] });
    let rs = 0; const again = () => { clearTimeout(rs); rs = setTimeout(place, 160); }; addEventListener('resize', again); new ResizeObserver(again).observe(h1);
    loadEye(() => { ready = true; place(); if (Q && trip.ready) trip.ready(); go(); });
    if (document.fonts) document.fonts.ready.then(() => { if (ready) place(); });
  })();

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
  const meet = n => { A = make(n); if (n === '0') loadEye(() => wake()); else if (trip.loc === 'home' && trip.reset) trip.reset(); };
  const words = () => A.name === '0' ? [ja ? 'おかえり，宇宙人' : 'Welcome home, alien', 'ID 0'] : ja ? [back ? 'また会えた，宇宙人' : 'あなたも，宇宙人', 'ID ' + A.name] : [back ? 'Hello again, alien' : 'You too, an alien', 'ID ' + A.name];

  const cv = document.createElement('canvas'); cv.className = 'alien-cv'; cv.setAttribute('aria-hidden', 'true');
  const night = document.createElement('div'); night.className = 'moon-night'; night.setAttribute('aria-hidden', 'true');
  const b = document.createElement('button'); b.type = 'button'; b.className = 'alien-light'; b.setAttribute('aria-expanded', 'false');
  b.setAttribute('aria-label', ja ? '月の夜の側にある小さな灯り' : 'A small light on the dark side of the Moon');
  b.append(document.createElement('i'));
  const say = document.createElement('p'); say.className = 'alien-say'; say.setAttribute('role', 'status');
  moon.append(night, cv); hero.append(b, say);
  const c = cv.getContext('2d');
  let homeA = 0; if (A.name === '0') { trip.loc = 'home'; homeA = 1; meet('0'); }
  // the real ground of the night side (moon-night.webp), fetched once the page has settled
  const soil = new Image(), ground = () => { soil.src = pic.getAttribute('src').replace(/moon\.webp.*$/, 'moon-night.webp'); night.style.backgroundImage = `url(${soil.src})`; };
  if (document.readyState === 'complete') setTimeout(ground, 900); else addEventListener('load', () => setTimeout(ground, 900));

  // the Moon's day side ends along this line (x at a height y, as parts of the picture)
  const dusk = y => y < .105 ? .455 : y < .21 ? .455 - (y - .105) * 1.38 : Math.max(.24, .31 - (y - .21) * .29);
  let P = null, S = null, N = null; // { x, y, s, side, R } in the hero's own px; S is where ID 0 lands on the sunlit side, N beside the hidden alien
  // ID 0 on a sheet of its own, 2.4 times its size, so that it can fade as a whole
  const Z = A.name === '0' ? A : make('0'), leaf = document.createElement('canvas');
  const figure = (s, o, k = Math.min(2, devicePixelRatio || 1)) => { const n = Math.ceil(s * 2.4 * k); if (leaf.width !== n) leaf.width = leaf.height = n; const x = leaf.getContext('2d', { willReadFrequently: true });
    x.setTransform(k, 0, 0, k, 0, 0); x.clearRect(0, 0, n, n); stand(x, Z, s * 1.2, s * 1.2, s, o); return leaf; };
  const place = () => {
    const H = hero.getBoundingClientRect(), w = pic.offsetWidth, mx = pic.offsetLeft, my = pic.offsetTop, phone = innerWidth <= 760;
    if (!w) return;
    const busy = [...hero.querySelectorAll('.eyebrow, .name .reveal, .name .ja, .alias .morph, .lede, .cta .btn')].map(e => {
      const r = document.createRange(); r.selectNodeContents(e); const q = e.matches('.btn') ? e.getBoundingClientRect() : r.getBoundingClientRect();
      return [q.left - H.left, q.top - H.top, q.right - H.left, q.bottom - H.top]; });
    busy.push([0, 0, H.width, 62]);
    let best = null;
    // the words stand under the figure where there is room, else beside it; on a very small phone,
    // as a last resort, further down
    for (const [side, s, low] of phone ? [[1, 38], [1, 33], [1, 38, 1]] : [[0, 46], [0, 40], [1, 38]]) {
      const L = side ? s / 2 + 118 : 62, Rr = side ? s * .8 : 62, T = s / 2, B = side ? s / 2 : s / 2 + 40, pad = side ? 4 : 22;
      for (let fy = .1; fy < (low ? .95 : .5); fy += .01) for (let fx = dusk(fy) + (side ? .01 : .05); fx < .8; fx += .01) {
        const x = mx + fx * w, y = my + fy * w;
        if (x + Rr > Math.min(H.width, innerWidth) - 14 || x - L < 8 || y + B > H.height - 20 || y + B > innerHeight - 16) continue;
        if (busy.some(r => x - L - pad < r[2] && x + Rr + pad > r[0] && y - T - pad < r[3] && y + B + pad > r[1])) continue;
        const d = Math.hypot(fx - .49, fy - .305);
        if (!best || d < best.d) best = { x, y, s, side, d };
      }
      if (best) break;
    }
    P = best; b.hidden = !P; cv.hidden = !P;
    // On the Moon ID 0 is as small as it can be and still read as the eye, there and at home alike
    const small = phone ? 20 : 24; if (P) { P.z = small; P.zy = P.side ? 0 : -Z.foot * (P.s - small); }
    // beside the hidden alien, on the same ground, on the side the Sun comes from
    N = P && { x: P.x - (phone ? 42 : 54), y: P.y - (P.s - small) * Z.foot + 2, s: small };
    if (N) { const words = busy.slice(), h = small * .55, n = N, w = phone ? 15 : 30; N.ok = (x, y) => x > n.x - w && x < n.x + 3 && y > n.y - 4 && y < n.y + 3 && !words.some(r => x - h < r[2] && x + small * .8 > r[0] && y - h < r[3] && y + h > r[1]); }
    // ID 0's own landing place: in the sunlight, clear of the text and of the visitor's alien
    if (P) busy.push(P.side ? [P.x - P.s / 2 - 118, P.y - P.s / 2, P.x + P.s * .8, P.y + P.s / 2] : [P.x - 70, P.y - P.s / 2, P.x + 70, P.y + P.s / 2 + 40]);
    S = null;
    for (const s of [small, small - 3]) {
      const h = s * .55, pad = phone ? 6 : 24, right = Math.min(H.width, innerWidth) - 6, low = innerHeight - 20;
      const ok = (x, y) => { const fx = (x - mx) / w, fy = (y - my) / w; return fx > .02 && fx < dusk(fy) - .03 && Math.hypot(fx - .5, fy - .5) <= .455 && x + s <= right && y + h <= low && !busy.some(r => x - h - pad < r[2] && x + s * .8 + pad > r[0] && y - h - pad < r[3] && y + h + pad > r[1]); };
      let top = 1e9;
      for (let fy = .06; fy < .5; fy += .01) for (let fx = .02; fx < dusk(fy) - .03; fx += .01) {
        const x = mx + fx * w, y = my + fy * w; if (!ok(x, y)) continue;
        const d = Math.hypot(fx - .24, fy - .24); if (d < top) { top = d; S = { x, y, s, ok }; }
      }
      if (S) break;
    }
    if (trip.sized) trip.sized(H.width);
    if (!P) return;
    P.R = phone ? innerWidth * .34 : Math.min(190, innerWidth * .26);
    const l = P.side ? P.s / 2 + 132 : 84, W = P.side ? l + P.s * 1.3 : 168, T = P.s / 2 + 12, Hh = T + P.s / 2 + (P.side ? 14 : 54), d = Math.min(2, devicePixelRatio || 1);
    Object.assign(P, { ox: l, oy: T, W, H: Hh, cx: P.x - (P.side ? 58 : 0), cy: P.y + (P.side ? 0 : 14) });
    Object.assign(cv.style, { left: P.x - l + 'px', top: P.y - T + 'px', width: W + 'px', height: Hh + 'px' });
    // the canvas is lit by the same beam as the Moon, measured from the Moon picture's corner
    cv.style.setProperty('--ox', P.x - l - mx + 'px'); cv.style.setProperty('--oy', P.y - T - my + 'px');
    cv.width = Math.round(W * d); cv.height = Math.round(Hh * d); c.setTransform(d, 0, 0, d, 0, 0);
    b.style.left = P.x + 'px'; b.style.top = P.y - P.s * .1 + 'px'; b.style.setProperty('--s', P.s + 26 + 'px');
    wake();
  };

  /* How much is seen is left to the beam: the mask in alien.css has the torch's own fall-off, so the
     figure, its words and the ground all come out of the dark together, point by point. */
  let tx = -1e4, ty = -1e4, hx = 0, hy = 0, finger = false, inside = false, held = false, close0 = 0, pin = 0, until = 0, raf = 0, last = 0, clock = 0, seen = true;
  const calm = () => reduce || root.classList.contains('motion-off');
  const wake = () => { if (!raf && P && seen) { last = 0; raf = requestAnimationFrame(frame); } };
  function frame(now) {
    raf = 0; if (!P) return;
    if (last && now - last < 30) { raf = requestAnimationFrame(frame); return; }
    const dt = last ? Math.min(.08, (now - last) / 1000) : .03; last = now; clock += calm() ? 0 : dt;
    if (held && pin && now > pin) close();
    const lit = held || inside; if (lit) until = now + 1800;
    const by = held || inside && Math.hypot(tx - P.x, ty - P.y) < P.R * .62; b.classList.toggle('near', by); // the little light gives way to the figure
    if (!by) close0 = 0; else if ((close0 += dt) > .7) meeting();
    // a held light slides from the finger to where it takes in the figure and the words
    if (held && finger && !calm()) { hx += (P.cx - hx) * .1; hy += (P.cy - hy) * .1; beamAt(hx, hy); }
    const lx = Math.max(-1, Math.min(1, (tx - P.x) / 90)), ly = Math.max(-1, Math.min(1, (ty - P.y) / 90)), m = words();
    c.clearRect(0, 0, P.W, P.H);
    const o = { t: clock, still: calm(), look: held && !inside ? [0, 0] : [lx, ly] };
    if (A.name !== '0') stand(c, A, P.ox, P.oy, P.s, o);
    else { // ID 0 comes when it is called, so here it may be on its way, or away
      const at = inside && Math.hypot(tx - P.x, ty - P.y) < P.R * .9, near = held || at && !trip.shy && !(trip.on && trip.on(tx, ty)); if (!at || trip.shy.x && Math.hypot(tx - trip.shy.x, ty - trip.shy.y) > 60) trip.shy = false; if (trip.call) trip.call(near);
      const a = calm() ? 1 : homeA, s = P.z; if (a > .01) { c.globalAlpha = a; c.drawImage(figure(s, o), P.ox - s * 1.2, P.oy + P.zy - s * 1.2, s * 2.4, s * 2.4); c.globalAlpha = 1; }
    }
    const f = getComputedStyle(root), jp = f.getPropertyValue('--sans') || 'sans-serif', mono = f.getPropertyValue('--mono') || 'monospace';
    c.textAlign = P.side ? 'right' : 'center'; c.textBaseline = 'middle'; c.shadowColor = 'rgba(0,0,0,.9)'; c.shadowBlur = 5;
    const X = P.side ? P.ox - (A.name === '0' ? P.z : P.s) / 2 - 9 : P.ox, Y = P.side ? P.oy - 7 : P.oy + P.s / 2 + 15;
    c.fillStyle = 'rgba(218,220,222,.96)'; c.font = `400 11px ${jp}`; c.fillText(m[0], X, Y);
    c.fillStyle = 'rgba(150,200,214,1)'; c.font = `400 11px ${mono}`; c.fillText(m[1], X, Y + 16); c.shadowBlur = 0;
    if (seen && (now < until && !calm() || held && pin)) raf = requestAnimationFrame(frame);
  }
  const beamAt = (x, y) => { moon.style.setProperty('--tx', x - pic.offsetLeft + 'px'); moon.style.setProperty('--ty', y - pic.offsetTop + 'px'); };
  const open = () => {
    if (!P) return; held = true; meeting(); pin = reduce ? 0 : performance.now() + 9000; b.setAttribute('aria-expanded', 'true'); say.textContent = words().join(' ');
    if (inside && finger) { hx = tx; hy = ty; } else if (!inside || reduce) { hx = P.cx; hy = P.cy; beamAt(hx, hy); }
    moon.classList.add('held'); wake(); };
  function close() { held = false; pin = 0; b.setAttribute('aria-expanded', 'false'); say.textContent = ''; moon.classList.remove('held'); wake(); }
  b.addEventListener('click', () => { if (trip.back && trip.back()) return; if (held) close(); else open(); });
  b.addEventListener('blur', () => { if (held && reduce) close(); });
  b.addEventListener('keydown', e => { if (e.key === 'Escape' && held) close(); });
  let off = 0;
  const aim = e => { if (reduce) return; const H = hero.getBoundingClientRect(); tx = e.clientX - H.left; ty = e.clientY - H.top; finger = e.pointerType !== 'mouse'; clearTimeout(off); inside = true; trip.moved = performance.now(); wake(); };
  const away = ms => { clearTimeout(off); off = setTimeout(() => { inside = false; wake(); }, ms); };
  hero.addEventListener('pointermove', aim); hero.addEventListener('pointerdown', aim);
  hero.addEventListener('pointerleave', e => away(e.pointerType === 'mouse' ? 0 : 1400));
  hero.addEventListener('pointerup', e => { if (e.pointerType !== 'mouse') away(1400); });
  hero.addEventListener('pointercancel', () => away(600));
  new IntersectionObserver(es => { seen = es[0].isIntersecting; b.classList.toggle('on', seen); if (!seen && trip.reset) trip.reset(); wake(); }).observe(hero);
  let rs = 0; const again = () => { clearTimeout(rs); rs = setTimeout(place, 160); };
  addEventListener('resize', again); new ResizeObserver(again).observe(hero.querySelector('.hero-in') || hero);
  (document.fonts ? document.fonts.ready : Promise.resolve()).then(place); if (!pic.complete) pic.addEventListener('load', place);
  if (came) setTimeout(() => open(), 2800);
  addEventListener('hashchange', () => { if (zero()) { meet('0'); scrollTo(0, 0); open(); } });

  /* ---------- ID 0's journeys. At the end of a peek it comes apart into grains, crosses over
     behind the text, and gathers again on the sunlit side of the Moon; a little later it goes back
     the same way. Each grain is a point of the figure that leaves and becomes a point of the one
     that arrives. The dark side stays the visitor's own. In a browser that is ID 0 the alien there
     is this same one: it comes when the light is touched, and leaves when it is dark again. Where
     motion is reduced nothing flies; it is then either at the name or, while held, on the Moon. */
  (() => {
    if (!trip.name) return;
    const air = document.createElement('canvas'); air.className = 'alien-air'; air.setAttribute('aria-hidden', 'true');
    const x = air.getContext('2d'), sm = v => (v = Math.max(0, Math.min(1, v))) * v * (3 - 2 * v), mix = (a, b, k) => a + (b - a) * k, T = 2.5;
    let box = null, width = 0, F = null, raf = 0, last = 0, sunA = 0, since = 0, litA = 0, near = false, seenLit = 0, timer = 0, ready = false, tick0 = 0, nook = false, glow = 0, shape = 0, sent = false, stay = 0;
    /* Until a visitor has met their own alien, ID 0 lands right beside its hiding place and gives a
       hint: its eye lights the ground a little, it looks over there and back at you, and against the
       lit ground a shape stands out for a moment, and blinks. Nothing more is shown, and no ID.
       Afterwards ID 0 goes to its own place in the sunlight. */
    const hint = document.createElement('canvas'), hc = hint.getContext('2d'), HINT = 8800; hint.className = 'alien-hint'; hint.setAttribute('aria-hidden', 'true'); moon.append(hint);
    const tells = () => !met && A.name !== '0' && !!N && soil.complete && soil.naturalWidth > 0, base = () => (nook && N ? N : S), spot = () => { const q = base(); return q && { x: q.x + roam.x, y: q.y + roam.y, s: q.s }; };
    /* On the Moon it does not stand like a statue: it waits a while, looks about, shuffles or skips a
       little way, or jumps once, slowly, as things fall there. Chance picks what, where to and when,
       always close to where it landed and clear of the words and the Moon's edge. With the pointer
       just come to it, it stops and looks up, so that it is easy to catch. */
    const roam = { x: 0, y: 0, h: 0, legs: 0, gx: 0, gy: 0, look: [0, 0], leg: null, more: [], wait: 0 }, any = (a, b) => a + (b - a) * Math.random();
    const still = () => Object.assign(roam, { x: 0, y: 0, h: 0, legs: 0, gx: 0, gy: 0, look: [0, 0], leg: null, more: [], wait: any(.7, 1.6), ax: 0, ay: 0 });
    const stroll = (u, dt, left) => {
      const q = base(), g = roam; if (!q) return; const d = inside ? Math.hypot(tx - q.x - g.x, ty - q.y - g.y) : 1e4, told = nook && u < 5.4, hold = told || d < 46 && performance.now() - trip.moved < 2500;
      if (g.leg) {
        const l = g.leg, k = Math.min(1, l.k += dt / l.d), e = l.h ? k : sm(k); g.x = mix(l.x0, l.x1, e); g.y = mix(l.y0, l.y1, e); g.h = l.h * 4 * k * (1 - k); g.legs += dt * l.q;
        if (k >= 1 || hold && !l.h) { g.h = 0; g.leg = !hold && g.more.shift() || null; if (!g.leg) { g.more = []; g.wait = u + any(.5, 2.4); g.look = [any(-.5, .5), any(-.1, .15)]; } }
      } else if (!hold && u > g.wait && left > 1.6) {
        const c = Math.random(), wide = innerWidth <= 760 ? 15 : 32, leg = (x0, y0, x1, y1, d, h, q) => ({ x0, y0, x1, y1, d, h, q, k: 0 });
        if (c < .14) g.leg = leg(g.x, g.y, g.x, g.y, .95, q.s * .27, 2); // one slow jump
        else if (c < .3) { g.look = [any(-1, 1), any(-.3, .2)]; g.wait = u + any(.7, 1.6); } // only a look
        else for (let i = 0; i < 14 && !g.leg; i++) {
          const x = any(-wide, wide), y = any(-wide * .3, wide * .3), D = Math.hypot(x - g.x, y - g.y); if (D < 7 || D > wide * 1.1 || !q.ok(q.x + x, q.y + y) || !q.ok(q.x + (x + g.x) / 2, q.y + (y + g.y) / 2)) continue;
          const n = c < .62 ? 1 : Math.max(1, Math.round(D / 8)), way = Array.from({ length: n }, (_, j) => leg(mix(g.x, x, j / n), mix(g.y, y, j / n), mix(g.x, x, (j + 1) / n), mix(g.y, y, (j + 1) / n), n === 1 ? D / 13 : .52, n === 1 ? 0 : q.s * .12, 9));
          g.look = [Math.sign(x - g.x) * .85, .1]; g.leg = way.shift(); g.more = way; // a shuffle, or a few skips
        }
      }
      // where it looks: at the light and at you while it gives the hint, at the pointer when that is near, else as it goes
      const over = sm((u - .5) / .3) - sm((u - 1.9) / .3) + sm((u - 3) / .3) - sm((u - 5) / .35), a = told ? [over, -.12 * over] : d < 400 ? [Math.max(-1, Math.min(1, (tx - q.x - g.x) / 90)), Math.max(-1, Math.min(1, (ty - q.y - g.y) / 90))] : g.look, f = Math.min(1, dt * 9);
      g.gx += (a[0] - g.gx) * f; g.gy += (a[1] - g.gy) * f;
      if (told && u > .7 && u < 1.1) g.h = 4 * Math.sin(Math.PI * (u - .7) / .4); else if (!g.leg) g.h = 0;
      if (Math.hypot(g.x - g.ax, g.y - g.ay) > 2) { g.ax = g.x; g.ay = g.y; trip.aim(); } // the button goes along
    };
    /* A click (or a tap, or Enter) on ID 0 sends it to the Moon, and one on the Moon brings it back.
       It is one button that is always where ID 0 is, or where it is about to land; while it flies
       there is nothing to press. Sent by hand it stays longer, so that there is time to call it back. */
    const tap = document.createElement('button'), STAY = 20000; tap.type = 'button'; tap.className = 'alien-tap'; tap.hidden = true; b.before(tap);
    trip.aim = () => {
      const to = F ? F.to : calm() && trip.lit ? 'home' : trip.loc, n = to === 'name' && trip.name.at(), q = to === 'sun' && spot(), big = innerWidth <= 760 || matchMedia('(pointer: coarse)').matches; tap.classList.toggle('flying', !!F); if (F) tap.setAttribute('aria-disabled', 'true'); else tap.removeAttribute('aria-disabled');
      if (tap.hidden = !ready || !(n && (S || N) || q)) return;
      let l, t, r, e; // the figure, and on a phone room for a finger
      if (n) { const w = Math.max(big ? 44 : 32, n.D * 1.5) / 2; l = n.x - w; r = n.x + w; t = n.y - n.D; e = Math.max(n.b + 2, big ? t + 44 : 0); } else { const h = big || !nook ? 22 : 19; l = q.x - h - (nook ? 4 : 0); r = q.x + h - (nook ? 4 : 0); t = q.y - 23; e = q.y + 21; }
      // never over a link or another button: the side that costs least gives way
      const H = hero.getBoundingClientRect(); for (const o of hero.querySelectorAll('a, .btn, .alien-light')) { if (o === b && (to !== 'sun' || b.hidden)) continue; for (const g of o.getClientRects()) {
        const L = g.left - H.left, T = g.top - H.top, R = g.right - H.left, B = g.bottom - H.top; if (L >= r || R <= l || T >= e || B <= t) continue;
        const c = [R - l, r - L, B - t, e - T], k = c.indexOf(Math.min(...c)); if (k === 0) l = R; else if (k === 1) r = L; else if (k === 2) t = B; else e = T; } }
      Object.assign(tap.style, { left: l + 'px', top: t + 'px', width: r - l + 'px', height: e - t + 'px' });
      tap.setAttribute('aria-label', n ? ja ? 'ID 0 を月へ行かせる' : 'Send ID 0 to the Moon' : ja ? 'ID 0 を名前のところへ戻す' : 'Bring ID 0 back to the name');
    };
    tap.addEventListener('click', () => {
      if (F || !ready) return; const to = trip.loc === 'sun' ? 'name' : 'sun'; if (to === 'sun' && (trip.loc !== 'name' || !trip.name.here())) return;
      if (!calm()) { sent = to === 'sun'; if (!sent && inside) trip.shy = { x: tx, y: ty }; trip.fly(to); return; }
      if (to === 'sun' && !S) return; // where nothing moves it is simply there, or here
      nook = false; still(); trip.loc = to; sunA = to === 'sun' ? 1 : 0; if (to === 'sun') trip.name.off(); else { x.setTransform(1, 0, 0, 1, 0, 0); x.clearRect(0, 0, air.width, air.height); trip.name.rest(700); } spin(); trip.aim();
    });
    // a finger or a pointer on ID 0 is meant for ID 0, not for the torch or the little light
    trip.on = (x, y) => { const q = trip.loc === 'sun' && spot(); return !!q && Math.hypot(x - q.x, y - q.y) < 46; };
    for (const k of ['pointerdown', 'pointermove', 'pointerup']) tap.addEventListener(k, e => { if (e.pointerType !== 'mouse') e.stopPropagation(); });
    trip.back = () => { if (A.name !== '0' || trip.loc !== 'home' || F || !ready || calm()) return false; trip.shy = true; if (held) close(); near = false; clearTimeout(timer); trip.fly('name'); return true; };
    trip.sized = w => {
      if (width && Math.abs(w - width) > 2 && ready) trip.reset();
      width = w; const d = Math.min(2, devicePixelRatio || 1), h = Math.min(hero.offsetHeight, Math.max(S ? S.y : 0, P ? P.y : 0, 260) + 260);
      box = { w, h, d }; air.width = Math.round(w * d); air.height = Math.round(h * d); air.style.width = w + 'px'; air.style.height = h + 'px'; if (!air.isConnected) hero.append(air); if (trip.loc === 'sun' && base() && !base().ok(spot().x, spot().y)) still(); spin(); trip.aim();
    };
    trip.can = () => ready && (!!S || tells()) && !calm() && !F;
    // where a figure is, and its lit points in the hero's px
    const put = (loc, coming) => {
      if (loc === 'name') return trip.name.sheet(coming);
      const q = loc === 'sun' ? spot() : P && { x: P.x, y: P.y + P.zy, s: P.z }; if (!q) return null;
      const d = Math.min(2, devicePixelRatio || 1), f = figure(q.s, loc === 'sun' ? { t: tick0, look: [roam.gx, roam.gy], up: roam.h, legs: roam.legs } : { t: clock, look: [0, 0] }, d); return { im: f, d, x: q.x - q.s * 1.2, y: q.y - q.s * 1.2 };
    };
    const points = (q, n, ux, uy) => {
      const { width: w, height: h } = q.im, px = q.im.getContext('2d', { willReadFrequently: true }).getImageData(0, 0, w, h).data, all = [];
      for (let i = 0; i < w * h; i++) { const a = px[i * 4 + 3]; if (a < 30) continue; const l = (px[i * 4] + px[i * 4 + 1] + px[i * 4 + 2]) / 765 * a / 255; if (l > .09 && Math.random() < l * 1.5) all.push([q.x + (i % w + .5) / q.d, q.y + ((i / w | 0) + .5) / q.d, l]); }
      if (!all.length) return null;
      for (let i = all.length - 1; i > 0; i--) { const j = Math.random() * (i + 1) | 0; [all[i], all[j]] = [all[j], all[i]]; }
      const L = Array.from({ length: n }, (_, i) => all[i % all.length]); L.area = all.length / q.d / q.d; return L.sort((a, b) => (b[0] - a[0]) * ux + (b[1] - a[1]) * uy); // the side that faces the way comes first
    };
    const mid = L => L.reduce((a, p) => [a[0] + p[0] / L.length, a[1] + p[1] / L.length], [0, 0]);
    trip.fly = to => {
      if (F || !ready || calm() || trip.loc === to) return;
      if (to === 'sun') { nook = tells(); still(); }
      const from = trip.loc, a = put(from, false); if (!a) return; const a2 = { ...a, im: copy(a.im) }, b = put(to, true); if (!b) return;
      const dx = b.x - a.x, dy = b.y - a.y, D = Math.hypot(dx, dy) || 1, n = innerWidth <= 760 ? 620 : 950, A1 = points(a2, n, dx / D, dy / D), B1 = points(b, n, dx / D, dy / D); if (!A1 || !B1) return;
      const m = mid(A1), e = mid(B1), lift = Math.min(150, D * .3), g = () => (Math.random() + Math.random() + Math.random() - 1.5) / 1.5;
      F = { from, to, t0: 0, m, e, c: [(m[0] + e[0]) / 2, Math.max(24, Math.min(m[1], e[1]) - lift)], dark: !!a.dark, za: from === 'name' ? 1 : .7, zb: to === 'name' ? 1 : .7,
        // where grains lie over one another each gives less, so a figure is never brighter in grains than it is whole
        ta: Math.min(1, 1.5 * A1.area / n / (from === 'name' ? 1 : .5)), tb: Math.min(1, 1.5 * B1.area / n / (to === 'name' ? 1 : .5)), wide: Math.min(26, 8 + D * .035),
        L: A1.map((p, i) => ({ p, q: B1[i], w: .55 * i / n + .22 * Math.random(), s: g(), v: g(), f: Math.random() * 6.28, z: .8 + Math.random() * .5 })) };
      trip.loc = 'air'; spin(); trip.aim();
    };
    const copy = im => { const o = document.createElement('canvas'); o.width = im.width; o.height = im.height; o.getContext('2d', { willReadFrequently: true }).drawImage(im, 0, 0); return o; };
    const show = (loc, a) => { if (loc === 'name') trip.name.fade(a); else if (loc === 'sun') sunA = a; else { homeA = a; wake(); } };
    const strength = loc => loc === 'name' ? 1 : loc === 'sun' ? (nook ? .92 : .8) : .86 * litA;
    const spin = () => { if (!raf && box && (F || trip.loc === 'sun' || sunA > 0)) { last = 0; raf = requestAnimationFrame(tick); } };
    function land(to) {
      F = null; trip.loc = to; trip.aim();
      if (to === 'name') { sent = false; trip.name.land(); if (near) trip.fly('home'); }
      else if (to === 'sun') { since = performance.now(); stay = sent ? STAY : (nook ? HINT : 8000) + any(0, 2500); }
      else { seenLit = performance.now(); clearTimeout(timer); timer = setTimeout(dusky, 1000); }
    }
    // the dark side again unlit for a while: ID 0 goes back to the name
    const dusky = () => { clearTimeout(timer); if (trip.loc !== 'home' || calm()) return; if (near) seenLit = performance.now(); if (performance.now() - seenLit > 4000) trip.fly('name'); else timer = setTimeout(dusky, 1000); };
    function tick(now) {
      raf = 0; if (!box) return; if (calm()) { if (F || trip.loc !== 'sun') { trip.reset(); return; } x.setTransform(box.d, 0, 0, box.d, 0, 0); x.clearRect(0, 0, box.w, box.h); sunny(); return; }
      if (!F && last && now - last < 30) { raf = requestAnimationFrame(tick); return; }
      const dt = last ? Math.min(.08, (now - last) / 1000) : .016; last = now; tick0 += dt; litA += ((near ? 1 : 0) - litA) * Math.min(1, dt * 3);
      x.setTransform(box.d, 0, 0, box.d, 0, 0); x.clearRect(0, 0, box.w, box.h);
      if (F) {
        if (!F.t0) F.t0 = now; const u = (now - F.t0) / 1000; show(F.from, F.dark ? 0 : 1 - sm(u / .55)); show(F.to, sm((u - T + .5) / .8));
        lamp(F.to === 'sun' && u > T - .3 ? 0 : -1, dt); if (sunA > .01) sunny();
        const sa = F.dark ? 0 : strength(F.from), ea = strength(F.to), B = Array.from({ length: 48 }, () => []), { m, e, c: k } = F, px = -(e[1] - m[1]), py = e[0] - m[0], pl = Math.hypot(px, py) || 1, end = 1 - sm((u - T + .15) / .6), start = sm(u / .3);
        for (const g of F.L) {
          const v = Math.max(0, Math.min(1, (u - g.w) / (T - .85))), t = v < .5 ? 4 * v * v * v : 1 - (2 - 2 * v) ** 3 / 2, h = Math.sin(Math.PI * t), i = 1 - t;
          const bx = i * i * m[0] + 2 * i * t * k[0] + t * t * e[0], by = i * i * m[1] + 2 * i * t * k[1] + t * t * e[1], loose = 1 - .45 * h, z = mix(F.za, F.zb, t), side = h * z * (g.s * F.wide + 3 * Math.sin(t * 8 + g.f)), along = h * z * g.v * F.wide * 1.6;
          const X = bx + mix(g.p[0] - m[0], g.q[0] - e[0], t) * loose + (px * side + py * along) / pl, Y = by + mix(g.p[1] - m[1], g.q[1] - e[1], t) * loose + (py * side - px * along) / pl;
          const l = mix(g.p[2] * sa * mix(1, F.ta, (1 - h) ** 2), g.q[2] * ea * mix(1, F.tb, (1 - h) ** 2), t) * (1 - .25 * h) + .2 * h; if (l > .006) B[Math.min(47, l * 48 | 0)].push(X, Y, g.z * z);
        }
        const cool = 1 - sm(F.to === 'name' ? 1 - u / T : u / T); // blue-white at the name, the Moon's grey over there
        x.save(); x.globalCompositeOperation = 'lighter';
        B.forEach((L, l) => { const a = Math.min(1, (l + .5) / 46) * start * end; x.fillStyle = `rgba(${mix(214, 176, cool) | 0},${mix(216, 226, cool) | 0},${mix(216, 238, cool) | 0},${a})`; for (let i = 0; i < L.length; i += 3) x.fillRect(L[i] - L[i + 2] / 2, L[i + 1] - L[i + 2] / 2, L[i + 2], L[i + 2]); });
        x.restore();
        if (u > T + .5) { const { from, to } = F; show(from, from === 'name' ? 1 : 0); if (from === 'name') trip.name.off(); show(to, 1); land(to); }
      } else if (trip.loc === 'sun') {
        const u = (now - since) / 1000; stroll(u, dt, stay / 1000 - u); lamp(u, dt, stay / 1000 - 1.7); sunny(); if (near) trip.fly('home'); else if (now - since > stay && !(roam.leg && roam.h) || nook && held && P.side) trip.fly('name'); // on a phone the words need its place
      } else lamp(-1, dt); // back at the name: whatever is left of the hint still fades
      if (F || trip.loc === 'sun' || glow > 0) raf = requestAnimationFrame(tick);
    }
    // in the sunlight: the same greys as the ground, a little clearer where the torch passes
    const sunny = () => {
      const q = spot(); if (!q) return; const near = Math.max(0, 1 - (inside ? Math.hypot(tx - q.x, ty - q.y) : 1e4) / 170), n = q.s * 2.4;
      const f = figure(q.s, { t: tick0, look: [roam.gx, roam.gy], up: roam.h, legs: roam.legs, still: calm() }); x.save(); x.globalAlpha = sunA * (nook ? .95 : .8 + .2 * near); x.drawImage(f, q.x - n / 2, q.y - n / 2, n, n); x.restore();
    };
    // the hint: u seconds after landing (below 0: not there, and what is left of it fades)
    const form = document.createElement('canvas'), ease = (v, on, up, down, dt) => Math.max(0, Math.min(1, v + (on ? dt / up : -dt / down)));
    const lamp = (u, dt, till = 4.6) => {
      const on = nook && u >= 0 && !b.classList.contains('near') && !!P && !!N, was = glow;
      glow = ease(glow, on && u < till, 1.3, 1.5, dt); shape = ease(shape, on && u > 1.2 && u < 3.9, 1.5, 1.3, dt); b.classList.toggle('hint', on && u > .5 && u < 4.9); b.classList.toggle('eyes', on && u > 1.7 && u < 3.7);
      if (glow <= 0) { if (was > 0) hc.clearRect(0, 0, hint.width, hint.height); return; } if (!P || !N) return;
      const d = Math.min(2, devicePixelRatio || 1), w = 340, h = 200, L = P.x - 200, Tt = P.y - 88, mx = pic.offsetLeft, my = pic.offsetTop, mw = pic.offsetWidth, W = Math.round(w * d), Hh = Math.round(h * d), g = sm(glow), k = sm(shape);
      if (hint.width !== W) { hint.width = W; hint.height = Hh; hint.style.width = w + 'px'; hint.style.height = h + 'px'; } hint.style.left = L + 'px'; hint.style.top = Tt + 'px';
      const px = P.x - L, py = P.y - Tt, nx = spot().x - L, ny = spot().y - Tt, q = soil.naturalWidth / mw; hc.setTransform(d, 0, 0, d, 0, 0); hc.globalCompositeOperation = 'copy';
      hc.drawImage(soil, (L - mx) * q, (Tt - my) * q, w * q, h * q, 0, 0, w, h);
      // the shape: only where no light comes back, with a little of its own grey on the lit side
      if (k > 0) {
        const n = P.s * 2.4, m = Math.ceil(n * d), look = [-.5, 0]; if (form.width !== m) form.width = form.height = m; const y = form.getContext('2d');
        y.setTransform(d, 0, 0, d, 0, 0); y.globalCompositeOperation = 'source-over'; y.clearRect(0, 0, n, n); stand(y, A, n / 2, n / 2, P.s, { t: clock, still: true, look });
        hc.globalCompositeOperation = 'source-over'; y.globalCompositeOperation = 'source-atop'; const s = y.createLinearGradient(n / 2 - P.s * .42, 0, n / 2 + P.s * .1, 0); s.addColorStop(0, 'rgba(0,0,0,.35)'); s.addColorStop(1, 'rgba(0,0,0,.95)'); y.fillStyle = s; y.fillRect(0, 0, n, n);
        hc.globalAlpha = k; hc.drawImage(form, px - n / 2, py - n / 2, n, n); hc.globalAlpha = 1;
      }
      // the light: from ID 0's eye, and on towards the one it looks at
      hc.globalCompositeOperation = 'destination-in'; const cx = nx + (px - nx) * .62 * k, R = (innerWidth <= 760 ? 74 : 92) + 28 * k, v = hc.createRadialGradient(0, 0, 0, 0, 0, R); // a pool of light on the ground, so wider than it is high
      for (const [o, a] of [[0, 1], [.25, .86], [.45, .6], [.65, .3], [.82, .1], [1, 0]]) v.addColorStop(o, `rgba(0,0,0,${a * g})`); hc.fillStyle = v; hc.save(); hc.translate(cx, ny - 6); hc.scale(1, .74); hc.fillRect(-w * 2, -h * 2, w * 4, h * 4); hc.restore();
      // and once the little light gives way to its eyes: open for a moment, a blink, and gone
      const e = on ? sm((u - 2.2) / .35) * (1 - sm((u - 3.8) / .35)) * (u > 3 && u < 3.14 ? 0 : 1) : 0; hc.globalCompositeOperation = 'source-over';
      if (e > 0) for (const i of A.eyes) { const r = Math.max(.9, i[2] * P.s * .4); hc.fillStyle = `rgba(196,232,244,${.85 * e})`; hc.beginPath(); hc.arc(px + i[0] * P.s - r * .5, py - i[1] * P.s, r, 0, 6.2832); hc.fill(); }
    };
    // the light on the dark side, in a browser that is ID 0
    trip.call = v => {
      near = v; if (v) seenLit = performance.now();
      if (calm()) { clearTimeout(timer); if (v !== trip.lit) { if (v) { if (trip.loc === 'sun') { trip.loc = 'name'; sunA = 0; x.setTransform(1, 0, 0, 1, 0, 0); x.clearRect(0, 0, air.width, air.height); } trip.lit = true; trip.name.go(); trip.aim(); } else timer = setTimeout(() => { if (near) return; trip.lit = false; if (trip.loc === 'home') trip.loc = 'name'; trip.name.go(); trip.aim(); }, 1400); } return; }
      if (v && ready && !F && trip.loc !== 'home') trip.fly('home');
    };
    // hidden behind the name, with nothing in the air
    trip.reset = () => {
      F = null; sunA = 0; sent = false; still(); glow = shape = 0; b.classList.remove('hint', 'eyes'); hc.clearRect(0, 0, hint.width, hint.height); near = near && A.name === '0'; clearTimeout(timer); cancelAnimationFrame(raf); raf = 0; if (box) { x.setTransform(1, 0, 0, 1, 0, 0); x.clearRect(0, 0, air.width, air.height); }
      const was = trip.loc; trip.loc = near && ready ? 'home' : 'name'; homeA = trip.loc === 'home' ? 1 : 0; if (trip.loc !== 'name') trip.name.off(); else if (was !== 'name') trip.name.rest(700); if (trip.loc !== 'name') timer = setTimeout(dusky, 1000); trip.aim();
    };
    trip.ready = () => { ready = true; if (A.name === '0' && near && !calm()) { trip.loc = 'home'; homeA = 1; seenLit = performance.now(); timer = setTimeout(dusky, 1000); } else { trip.loc = 'name'; homeA = 0; if (calm()) trip.lit = near && A.name === '0'; } trip.aim(); };
    let was = calm(); new MutationObserver(() => { if (calm() === was) return; was = !was; trip.lit = was && near; trip.reset(); trip.name.go(); wake(); }).observe(root, { attributes: true, attributeFilter: ['class'] });
    place();
  })();
})();
