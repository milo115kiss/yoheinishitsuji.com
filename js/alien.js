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
  const waits = [];
  const loadEye = done => {
    if (EYE.px) { done && done(); return; } if (done) waits.push(done);
    if (EYE.asked) return; EYE.asked = true;
    const s = document.createElement('script'); s.src = src.replace(/alien\.js/, 'alien0.js');
    s.onload = () => { const im = new Image(); im.onload = () => {
      const o = document.createElement('canvas'); o.width = im.width; o.height = im.height; const x = o.getContext('2d', { willReadFrequently: true });
      x.drawImage(im, 0, 0); EYE.px = x.getImageData(0, 0, im.width, im.height).data; liftEye(im); waits.splice(0).forEach(f => f()); }; im.src = window.AlienEye; };
    document.head.append(s);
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
    const t = (o.t || 0) * A.beat, sway = Math.sin(t * 1.1) * .008, look = o.look || [0, 0], X = v => x + v * s, Y = v => y - (v + sway) * s, fy = y - A.foot * s, px = Math.max(.62, s / 62);
    c.save();
    // the shadow: darkest under the feet, then long and thin over the ground, away from the Sun
    c.save(); c.translate(x, fy - s * .02);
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

  /* ---------- ID 0 peeks out from behind the name: small, over the "s" of "tsu". The antenna shows
     first, then the eye pops up, looks about and slips down again; it comes back now and then
     while the name is in view. The drawing lies behind the letters and stops at the edge of the
     "s", so nothing shows through the gaps. The heading's own text is left as it is. ---------- */
  (() => {
    const h1 = document.querySelector('.hero h1[data-field]'), name = h1 && h1.querySelector('.reveal'); if (!name) return;
    const root = document.documentElement, reduce = matchMedia('(prefers-reduced-motion: reduce)').matches, still = () => reduce || root.classList.contains('motion-off');
    const cv = document.createElement('canvas'); cv.className = 'alien-peek'; cv.setAttribute('aria-hidden', 'true');
    const c = cv.getContext('2d'), Z = make('0'); let Q = null, raf = 0, t0 = 0, next = 0, seen = false, ready = false;
    const place = () => {
      const all = [...name.querySelectorAll('.ch')], ch = all[all.length - 4]; // ...t [s] u j i
      if (!ch || ch.textContent !== 's') return;
      const cs = getComputedStyle(name), em = parseFloat(cs.fontSize), q = ch.getBoundingClientRect(), H = h1.parentElement.getBoundingClientRect(), d = Math.min(2, devicePixelRatio || 1);
      const D = em * (em < 60 ? .52 : .44), W = Math.ceil(D * 2.6), up = Math.ceil(D * 1.35), Hh = up + Math.ceil(em * .3);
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
      go();
    };
    const rise = a => 1 + 2.4 * (a - 1) ** 3 + 1.4 * (a - 1) ** 2; // up fast, a little too far, and back
    // how far out it is (0 hidden, 1 out), and where it looks, u seconds into one visit
    const pose = u => {
      if (u < .9) return [.02 + .3 * Math.min(1, u / .28) - (u > .62 ? .12 * Math.min(1, (u - .62) / .28) : 0), 0, 0];
      if (u < 1.35) return [.2 + .8 * rise((u - .9) / .45), 0, 0];
      if (u < 4.9) { const e = u - 1.35, g = (a, b) => Math.max(0, Math.min(1, (e - a) / (b - a))), w = v => v * v * (3 - 2 * v); return [1 + .02 * Math.sin(e * 5), -w(g(.5, .75)) + 2 * w(g(1.5, 1.8)) - w(g(2.7, 2.95)), .15]; }
      return [Math.max(0, 1 - ((u - 4.9) / .3) ** 2), 0, 0];
    };
    const paint = (o, lx, ly, t, hold) => {
      const { W, H, d, s, D } = Q; c.setTransform(d, 0, 0, d, 0, 0); c.clearRect(0, 0, W, H); if (o <= .001) return;
      // out: the eye's centre stands a good quarter of its height above the edge; hidden: even the antenna is below it
      const cy = Q.y + D * (1.02 - 1.33 * o), e = Q.edge, drop = Q.em * .05;
      c.save(); c.beginPath(); c.moveTo(0, 0); c.lineTo(W, 0); c.lineTo(W, e[e.length - 1][1] + drop); for (let i = e.length - 1; i >= 0; i--) c.lineTo(e[i][0], e[i][1] + drop); c.lineTo(0, e[0][1] + drop); c.closePath(); c.clip();
      c.fillStyle = 'rgba(0,0,0,.92)'; c.beginPath(); c.arc(Q.x, cy, D / 2 + .5, 0, 6.2832); c.fill();
      draw(c, Z, Q.x, cy + Z.eye.y * s, s, { t, still: hold, noeye: 1, a: 1 });
      smallEye(c, Q.x, cy, D - 1, hold ? 1.2 : t, lx, ly);
      c.restore();
    };
    const go = () => { if (Q && ready && seen && !raf) raf = requestAnimationFrame(frame); };
    let wake = 0;
    function frame(now) {
      raf = 0; if (!Q) return;
      if (still()) { paint(1, 0, 0, 0, true); return; }
      if (!t0) { if (!next) next = now + 1600; if (now < next) { paint(0); clearTimeout(wake); wake = setTimeout(go, next - now + 20); return; } t0 = now; }
      const u = (now - t0) / 1000, [o, lx, ly] = pose(u); paint(o, lx, ly, u + 3.7);
      if (u > 5.25) { t0 = 0; next = now + 13000 + Math.random() * 12000; paint(0); clearTimeout(wake); wake = setTimeout(go, next - now); return; }
      if (seen) raf = requestAnimationFrame(frame);
    }
    new IntersectionObserver(es => { const v = es[0].isIntersecting; if (seen && !v) { t0 = 0; next = 0; } seen = v; go(); }).observe(h1);
    let was = still(); new MutationObserver(() => { if (still() === was) return; was = !was; t0 = 0; next = 0; go(); }).observe(root, { attributes: true, attributeFilter: ['class'] });
    let rs = 0; const again = () => { clearTimeout(rs); rs = setTimeout(place, 220); }; addEventListener('resize', again); new ResizeObserver(again).observe(h1);
    // after the web font has come and the letters have settled
    const start = () => setTimeout(() => loadEye(() => { ready = true; place(); }), reduce ? 200 : 2600);
    (document.fonts ? document.fonts.ready : Promise.resolve()).then(start);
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
  const meet = n => { A = make(n); if (n === '0') loadEye(() => wake()); };
  const words = () => A.name === '0' ? [ja ? 'おかえり，宇宙人' : 'Welcome home, alien', 'ID 0'] : ja ? [back ? 'また会えた，宇宙人' : 'あなたも，宇宙人', 'ID ' + A.name] : [back ? 'Hello again, alien' : 'You too, an alien', 'ID ' + A.name];

  const cv = document.createElement('canvas'); cv.className = 'alien-cv'; cv.setAttribute('aria-hidden', 'true');
  const night = document.createElement('div'); night.className = 'moon-night'; night.setAttribute('aria-hidden', 'true');
  const b = document.createElement('button'); b.type = 'button'; b.className = 'alien-light'; b.setAttribute('aria-expanded', 'false');
  b.setAttribute('aria-label', ja ? '月の夜の側にある小さな灯り' : 'A small light on the dark side of the Moon');
  b.append(document.createElement('i'));
  const say = document.createElement('p'); say.className = 'alien-say'; say.setAttribute('role', 'status');
  moon.append(night, cv); hero.append(b, say);
  const c = cv.getContext('2d');
  if (A.name === '0') meet('0');
  // the real ground of the night side (moon-night.webp), fetched once the page has settled
  const ground = () => { night.style.backgroundImage = `url(${pic.getAttribute('src').replace(/moon\.webp.*$/, 'moon-night.webp')})`; };
  if (document.readyState === 'complete') setTimeout(ground, 900); else addEventListener('load', () => setTimeout(ground, 900));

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
    P = best; b.hidden = !P; cv.hidden = !P; if (!P) return;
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
  let tx = -1e4, ty = -1e4, hx = 0, hy = 0, finger = false, inside = false, held = false, pin = 0, until = 0, raf = 0, last = 0, clock = 0, seen = true;
  const calm = () => reduce || root.classList.contains('motion-off');
  const wake = () => { if (!raf && P && seen) { last = 0; raf = requestAnimationFrame(frame); } };
  function frame(now) {
    raf = 0; if (!P) return;
    if (last && now - last < 30) { raf = requestAnimationFrame(frame); return; }
    const dt = last ? Math.min(.08, (now - last) / 1000) : .03; last = now; clock += calm() ? 0 : dt;
    if (held && pin && now > pin) close();
    const lit = held || inside; if (lit) until = now + 1800;
    b.classList.toggle('near', held || inside && Math.hypot(tx - P.x, ty - P.y) < P.R * .62); // the little light gives way to the figure
    // a held light slides from the finger to where it takes in the figure and the words
    if (held && finger && !calm()) { hx += (P.cx - hx) * .1; hy += (P.cy - hy) * .1; beamAt(hx, hy); }
    const lx = Math.max(-1, Math.min(1, (tx - P.x) / 90)), ly = Math.max(-1, Math.min(1, (ty - P.y) / 90)), m = words();
    c.clearRect(0, 0, P.W, P.H);
    stand(c, A, P.ox, P.oy, P.s, { t: clock, still: calm(), look: held && !inside ? [0, 0] : [lx, ly] });
    const f = getComputedStyle(root), jp = f.getPropertyValue('--sans') || 'sans-serif', mono = f.getPropertyValue('--mono') || 'monospace';
    c.textAlign = P.side ? 'right' : 'center'; c.textBaseline = 'middle'; c.shadowColor = 'rgba(0,0,0,.9)'; c.shadowBlur = 5;
    const X = P.side ? P.ox - P.s / 2 - 9 : P.ox, Y = P.side ? P.oy - 7 : P.oy + P.s / 2 + 15;
    c.fillStyle = 'rgba(218,220,222,.96)'; c.font = `400 11px ${jp}`; c.fillText(m[0], X, Y);
    c.fillStyle = 'rgba(150,200,214,1)'; c.font = `400 11px ${mono}`; c.fillText(m[1], X, Y + 16); c.shadowBlur = 0;
    if (seen && (now < until && !calm() || held && pin)) raf = requestAnimationFrame(frame);
  }
  const beamAt = (x, y) => { moon.style.setProperty('--tx', x - pic.offsetLeft + 'px'); moon.style.setProperty('--ty', y - pic.offsetTop + 'px'); };
  const open = () => {
    if (!P) return; held = true; pin = reduce ? 0 : performance.now() + 9000; b.setAttribute('aria-expanded', 'true'); say.textContent = words().join(' ');
    if (inside && finger) { hx = tx; hy = ty; } else if (!inside || reduce) { hx = P.cx; hy = P.cy; beamAt(hx, hy); }
    moon.classList.add('held'); wake(); };
  function close() { held = false; pin = 0; b.setAttribute('aria-expanded', 'false'); say.textContent = ''; moon.classList.remove('held'); wake(); }
  b.addEventListener('click', () => (held ? close() : open()));
  b.addEventListener('blur', () => { if (held && reduce) close(); });
  b.addEventListener('keydown', e => { if (e.key === 'Escape' && held) close(); });
  let off = 0;
  const aim = e => { if (reduce) return; const H = hero.getBoundingClientRect(); tx = e.clientX - H.left; ty = e.clientY - H.top; finger = e.pointerType !== 'mouse'; clearTimeout(off); inside = true; wake(); };
  const away = ms => { clearTimeout(off); off = setTimeout(() => { inside = false; }, ms); };
  hero.addEventListener('pointermove', aim); hero.addEventListener('pointerdown', aim);
  hero.addEventListener('pointerleave', e => away(e.pointerType === 'mouse' ? 0 : 1400));
  hero.addEventListener('pointerup', e => { if (e.pointerType !== 'mouse') away(1400); });
  hero.addEventListener('pointercancel', () => away(600));
  new IntersectionObserver(es => { seen = es[0].isIntersecting; b.classList.toggle('on', seen); wake(); }).observe(hero);
  let rs = 0; const again = () => { clearTimeout(rs); rs = setTimeout(place, 160); };
  addEventListener('resize', again); new ResizeObserver(again).observe(hero.querySelector('.hero-in') || hero);
  (document.fonts ? document.fonts.ready : Promise.resolve()).then(place); if (!pic.complete) pic.addEventListener('load', place);
  if (came) setTimeout(() => open(), 2800);
  addEventListener('hashchange', () => { if (zero()) { meet('0'); scrollTo(0, 0); open(); } });
})();
