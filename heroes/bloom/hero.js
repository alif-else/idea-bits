(() => {
  const mount = (container) => {
    container.innerHTML = `
      <section class="hero-bloom">
        <canvas class="hero-bloom__canvas" aria-hidden="true"></canvas>
        <div class="hero-bloom__copy">
          <p class="hero-bloom__eyebrow">Living walls, grown slowly</p>
          <h1>Bloom slowly, then all at once.</h1>
          <p class="hero-bloom__sub">Plant once and watch the wall fill in, one vine and one bloom at a time.</p>
          <div class="hero-bloom__actions">
            <a class="hero-bloom__btn hero-bloom__btn--primary" href="#">Start planting</a>
            <a class="hero-bloom__btn hero-bloom__btn--ghost" href="#">See the colors</a>
          </div>
        </div>
      </section>
    `;

    const hero = container.querySelector('.hero-bloom');
    const copy = container.querySelector('.hero-bloom__copy');
    const cv = container.querySelector('.hero-bloom__canvas');
    const ctx = cv.getContext('2d');
    const DPR = Math.min(window.devicePixelRatio || 1, 2);
    const CALM = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const STEP = 5, S_L = 70, S_F = 60, S_B = 66;
    const GREENS = ['#2e6b3d', '#3d8a4a', '#4f9b5a', '#23583a', '#6aa84f', '#8cbf5b', '#1f4d35', '#5a9c78'];
    const VINES = ['#2b5a39', '#3a6d3e', '#244a38'];
    const FLOWERS = [['#e8237f', '#ffd166'], ['#c2185b', '#fff1c1'], ['#ff6b4a', '#ffe066'], ['#ffb703', '#c1121f'], ['#8f4fe0', '#ffe57f'], ['#3a86ff', '#fff3b0'], ['#e63946', '#ffe8a3'], ['#ff8fb1', '#7a1f4f'], ['#fff8ef', '#f4a300'], ['#ff9e5e', '#8c2f39']];
    const BRACTS = ['#e4168a', '#b5179e', '#ff4d6d', '#f72585', '#9d4edd', '#ff7f3f', '#ffa41b'];
    const FK = ['daisy', 'rose', 'bell', 'star', 'cluster'];
    const LK = ['ovate', 'ovate', 'lance', 'round'];
    const SP = {};
    let seed = 7;
    const rnd = () => { seed = (seed + 0x6d2b79f5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
    const R = (a, b) => a + (b - a) * rnd();
    const pick = (arr) => arr[(rnd() * arr.length) | 0];
    const clamp = (x) => Math.max(0, Math.min(1, x));
    const easeOut = (x) => 1 - Math.pow(1 - x, 3);
    const easeBack = (x) => 1 + 2.45 * Math.pow(x - 1, 3) + 1.45 * Math.pow(x - 1, 2);
    const wrap = (d) => Math.atan2(Math.sin(d), Math.cos(d));
    const turn = (a, b, k) => a + k * wrap(b - a);

    const mk = (size, draw) => {
      const c = document.createElement('canvas');
      c.width = c.height = Math.ceil(size * DPR);
      const g = c.getContext('2d');
      g.setTransform(DPR, 0, 0, DPR, size * DPR / 2, size * DPR / 2);
      draw(g);
      return c;
    };
    const petal = (g, ang, dist, rx, ry, col) => {
      g.beginPath();
      g.ellipse(Math.sin(ang) * dist, -Math.cos(ang) * dist, rx, ry, ang, 0, Math.PI * 2);
      g.fillStyle = col; g.fill();
    };
    const disc = (g, r, col) => { g.beginPath(); g.arc(0, 0, r, 0, Math.PI * 2); g.fillStyle = col; g.fill(); };

    const leafSprite = (kind, gi) => {
      const key = 'l' + kind + gi;
      if (SP[key]) return SP[key];
      const L = 56, hw = kind === 'lance' ? 9 : kind === 'round' ? 18 : 20;
      const tip = (g) => {
        g.beginPath();
        if (kind === 'round') g.ellipse(0, 0, L / 2, hw, 0, Math.PI, 0);
        else { g.moveTo(-L / 2, 0); g.bezierCurveTo(-L * 0.22, -hw, L * 0.2, -hw * 0.85, L / 2, 0); g.closePath(); }
      };
      return (SP[key] = mk(S_L, (g) => {
        g.beginPath();
        if (kind === 'round') g.ellipse(0, 0, L / 2, hw, 0, 0, Math.PI * 2);
        else { g.moveTo(-L / 2, 0); g.bezierCurveTo(-L * 0.22, -hw, L * 0.2, -hw * 0.85, L / 2, 0); g.bezierCurveTo(L * 0.2, hw * 0.85, -L * 0.22, hw, -L / 2, 0); g.closePath(); }
        g.fillStyle = GREENS[gi]; g.fill();
        tip(g); g.fillStyle = 'rgba(255,255,255,0.14)'; g.fill();
        g.strokeStyle = 'rgba(12,38,18,0.35)'; g.lineWidth = 1;
        g.beginPath(); g.moveTo(-L * 0.42, 0); g.lineTo(L * 0.44, 0);
        for (const s of [-1, 1]) for (const k of [-0.16, 0.08, 0.3]) { g.moveTo(k * L, 0); g.lineTo((k + 0.14) * L, s * hw * 0.7); }
        g.stroke();
      }));
    };

    const flowerSprite = (kind, ci) => {
      const key = 'f' + kind + ci;
      if (SP[key]) return SP[key];
      const pc = FLOWERS[ci][0], cc = FLOWERS[ci][1], r = 24;
      return (SP[key] = mk(S_F, (g) => {
        if (kind === 'daisy') { for (let k = 0; k < 12; k++) petal(g, k * Math.PI / 6, r * 0.5, r * 0.16, r * 0.5, pc); disc(g, r * 0.27, cc); }
        else if (kind === 'rose') { for (let k = 0; k < 5; k++) petal(g, k * 1.2566, r * 0.46, r * 0.44, r * 0.44, pc); for (let k = 0; k < 5; k++) petal(g, k * 1.2566 + 0.63, r * 0.26, r * 0.26, r * 0.26, 'rgba(60,0,25,0.18)'); disc(g, r * 0.18, cc); }
        else if (kind === 'bell') { for (let k = 0; k < 5; k++) petal(g, k * 1.2566, r * 0.52, r * 0.46, r * 0.24, pc); disc(g, r * 0.2, cc); }
        else if (kind === 'star') { for (let k = 0; k < 5; k++) petal(g, k * 1.2566, r * 0.55, r * 0.13, r * 0.55, pc); disc(g, r * 0.13, cc); }
        else { for (let k = 0; k < 9; k++) petal(g, k * 0.698, r * 0.6, r * 0.24, r * 0.24, pc); disc(g, r * 0.2, cc); }
      }));
    };

    const bractSprite = (ci) => {
      const key = 'br' + ci;
      if (SP[key]) return SP[key];
      const bc = BRACTS[ci], r = 26;
      return (SP[key] = mk(S_B, (g) => {
        for (let k = 0; k < 3; k++) petal(g, k * 2.0944 + 0.2, r * 0.5, r * 0.5, r * 0.46, bc);
        for (let k = 0; k < 3; k++) petal(g, k * 2.0944 + 0.2, r * 0.36, r * 0.26, r * 0.22, 'rgba(255,255,255,0.2)');
        disc(g, r * 0.1, '#fff7e6');
      }));
    };

    const budSprite = (ci) => {
      const key = 'bu' + ci;
      if (SP[key]) return SP[key];
      const pc = FLOWERS[ci][0], r = 24;
      return (SP[key] = mk(S_F, (g) => {
        g.beginPath(); g.ellipse(0, -r * 0.05, r * 0.22, r * 0.36, 0, 0, Math.PI * 2); g.fillStyle = pc; g.fill();
        g.beginPath(); g.moveTo(-r * 0.16, r * 0.14); g.lineTo(0, r * 0.46); g.lineTo(r * 0.16, r * 0.14); g.closePath(); g.fillStyle = '#3c7a3a'; g.fill();
      }));
    };

    const place = (g, x, y, a, s) => g.setTransform(DPR * s * Math.cos(a), DPR * s * Math.sin(a), -DPR * s * Math.sin(a), DPR * s * Math.cos(a), DPR * x, DPR * y);

    const paintLeaf = (g, it, T) => {
      const p = clamp((T - it.s) / it.d);
      if (p <= 0) return;
      place(g, it.x, it.y, it.a + Math.sin(T * 0.7 + it.ph) * 0.05, it.L / 56 * (0.25 + 0.75 * easeBack(p)));
      g.globalAlpha = Math.min(1, p * 1.6);
      g.drawImage(it.sp, -S_L / 2, -S_L / 2, S_L, S_L);
      g.globalAlpha = 1;
    };

    const paintFlower = (g, it, T) => {
      const sw = Math.sin(T * 0.6 + it.ph) * 0.03;
      const pb = clamp((T - it.tb) / 1.4), pl = clamp((T - it.tl) / 3.4), eo = easeOut(pl);
      if (it.bud && pb > 0 && pl < 1) {
        place(g, it.x, it.y, it.a + sw, it.k * (0.4 + 0.6 * pb));
        g.globalAlpha = pb * (1 - pl);
        g.drawImage(it.bud, -S_F / 2, -S_F / 2, S_F, S_F);
      }
      if (pl > 0) {
        place(g, it.x, it.y, it.a + sw + (1 - eo) * 0.7, it.k * (0.2 + 0.8 * eo));
        g.globalAlpha = Math.min(1, pl * 1.8);
        g.drawImage(it.sp, -it.z / 2, -it.z / 2, it.z, it.z);
      }
      g.globalAlpha = 1;
    };

    const drawVine = (v, T) => {
      const d = Math.min(v.L, (T - v.t0) * v.vs);
      if (d <= 0) return;
      const P = v.p, f = d / STEP, n = Math.floor(f);
      ctx.beginPath();
      ctx.moveTo(P[0].x, P[0].y);
      for (let i = 1; i <= n; i++) ctx.lineTo(P[i].x, P[i].y);
      if (n < P.length - 1) {
        const q = P[n], w = P[n + 1], k = f - n;
        ctx.lineTo(q.x + (w.x - q.x) * k, q.y + (w.y - q.y) * k);
      }
      ctx.lineWidth = v.w; ctx.strokeStyle = v.c; ctx.lineCap = 'round'; ctx.lineJoin = 'round';
      ctx.stroke();
    };

    let W = 0, H = 0, C = null, vines = [], leaves = [], flos = [];
    let t0 = 0, rz = null, rafId = null, alive = true;

    const build = () => {
      const cx = (C.x0 + C.x1) / 2, cy = (C.y0 + C.y1) / 2;
      const inC = (x, y, m) => x > C.x0 - m && x < C.x1 + m && y > C.y0 - m && y < C.y1 + m;
      const onScreen = (x, y) => x > -10 && x < W + 10 && y > -10 && y < H + 10;
      vines = []; leaves = []; flos = []; seed = 7;

      const leaf = (x, y, a, t, sc) => {
        const la = a + (rnd() < 0.5 ? -1 : 1) * R(0.6, 1.2) + R(-0.2, 0.2), L = R(30, 46) * sc, s = t + R(0.3, 0.9), d = R(2, 3);
        leaves.push({ x: x + Math.cos(la) * L / 2, y: y + Math.sin(la) * L / 2, a: la, L, s, d, end: s + d, ph: R(0, 6.28), sp: leafSprite(pick(LK), (rnd() * GREENS.length) | 0) });
      };
      const flower = (x, y, a, t, sc) => {
        const ci = (rnd() * FLOWERS.length) | 0, fa = a + (rnd() < 0.5 ? -1 : 1) * 1.1, r = R(13, 19) * sc, tb = t + R(1.5, 4), tl = tb + R(2.5, 4.5);
        flos.push({ x: x + Math.cos(fa) * r * 0.6, y: y + Math.sin(fa) * r * 0.6, a: R(0, 6.28), k: r / 24, z: S_F, ph: R(0, 6.28), s: tb, tb, tl, end: tl + 3.4, bud: budSprite(ci), sp: flowerSprite(pick(FK), ci) });
      };
      const bract = (x, y, a, t, sc) => {
        const ci = (rnd() * BRACTS.length) | 0, ba = a + (rnd() < 0.5 ? -1 : 1) * R(0.7, 1.3), r = R(19, 25) * sc, s = t + R(1.5, 3.5);
        flos.push({ x: x + Math.cos(ba) * r * 0.7, y: y + Math.sin(ba) * r * 0.7, a: R(0, 6.28), k: r / 26, z: S_B, ph: R(0, 6.28), s, tb: Infinity, tl: s, end: s + 3.6, bud: null, sp: bractSprite(ci) });
      };
      const decorate = (x, y, a, t, depth) => {
        const sc = depth ? 0.8 : 1;
        if (rnd() < 0.16) leaf(x, y, a, t, sc);
        if (rnd() < 0.08) leaf(x, y, a, t, sc);
        if (rnd() < 0.07) flower(x, y, a, t, sc);
        if (rnd() < 0.035) bract(x, y, a, t, sc);
      };
      const grow = (x, y, a, ts, vs, depth, nodes, w) => {
        const a0 = a, P = [{ x, y }], v = { p: P, t0: ts, vs, w, c: pick(VINES), L: 0 };
        vines.push(v);
        for (let i = 0; i < nodes; i++) {
          a = turn(a, a0, 0.02) + (rnd() - 0.5) * 0.26;
          if (inC(x, y, 46)) {
            const ra = Math.atan2(y - cy, x - cx), p1 = ra + Math.PI / 2, p2 = ra - Math.PI / 2;
            a = turn(a, Math.abs(wrap(p1 - a)) < Math.abs(wrap(p2 - a)) ? p1 : p2, 0.3);
          }
          const nx = x + Math.cos(a) * STEP, ny = y + Math.sin(a) * STEP;
          if (inC(nx, ny, 0) || nx < -70 || nx > W + 70 || ny < -70 || ny > H + 70) break;
          x = nx; y = ny; P.push({ x, y });
          const t = ts + (P.length - 1) * STEP / vs;
          if (onScreen(x, y) && !inC(x, y, 26)) decorate(x, y, a, t, depth);
          if (depth < 2 && i > 8 && rnd() < 0.009) grow(x, y, a + (rnd() < 0.5 ? -1 : 1) * R(0.45, 1.05), t, vs * R(0.9, 1.1), depth + 1, Math.round((nodes - i) * 0.55), w * 0.8);
        }
        v.L = (P.length - 1) * STEP;
      };

      const nb = Math.max(5, Math.round(W / 110));
      for (let i = 0; i < nb; i++) grow((i + 0.5) * W / nb + R(-30, 30), H + 6, -Math.PI / 2 + R(-0.45, 0.45), R(0.2, 4), R(26, 36), 0, 170 + ((rnd() * 40) | 0), R(3, 3.6));
      const ns = Math.max(4, Math.round(H / 110));
      for (let i = 0; i < ns; i++) {
        const y = (i + 0.5) * H / ns + R(-30, 30);
        grow(-6, y, R(-0.5, 0.5), R(0.5, 6), R(24, 34), 0, 130 + ((rnd() * 40) | 0), R(2.8, 3.4));
        grow(W + 6, y, Math.PI + R(-0.5, 0.5), R(0.5, 6), R(24, 34), 0, 130 + ((rnd() * 40) | 0), R(2.8, 3.4));
      }
      const nt = Math.max(2, Math.round(W / 320));
      for (let i = 0; i < nt; i++) grow(R(0, W), -6, Math.PI / 2 + R(-0.4, 0.4), R(1, 7), R(22, 30), 0, 100 + ((rnd() * 40) | 0), R(2.4, 3));
      const ni = Math.round(W * H / 85000);
      for (let i = 0, tries = 0; i < ni && tries < 400; tries++) {
        const x = R(0, W), y = R(0, H);
        if (inC(x, y, 30)) continue;
        grow(x, y, R(0, 6.28), R(2, 14), R(24, 32), 1, 90 + ((rnd() * 50) | 0), R(2.4, 3));
        i++;
      }
      leaves.sort((p, q) => p.end - q.end);
      flos.sort((p, q) => p.end - q.end);
    };

    const resize = () => {
      if (!alive) return;
      const hr = hero.getBoundingClientRect(), cr = copy.getBoundingClientRect();
      W = hr.width; H = hr.height;
      cv.width = Math.round(W * DPR); cv.height = Math.round(H * DPR);
      cv.style.width = W + 'px'; cv.style.height = H + 'px';
      C = { x0: cr.left - hr.left, y0: cr.top - hr.top, x1: cr.right - hr.left, y1: cr.bottom - hr.top };
      build();
      t0 = performance.now();
    };

    const frame = (now) => {
      if (!alive) return;
      const T = CALM ? 1e3 : (now - t0) / 1000;
      ctx.setTransform(DPR, 0, 0, DPR, 0, 0);
      ctx.clearRect(0, 0, W, H);
      for (const v of vines) drawVine(v, T);
      for (const it of leaves) paintLeaf(ctx, it, T);
      for (const it of flos) paintFlower(ctx, it, T);
      rafId = requestAnimationFrame(frame);
    };

    const onResize = () => {
      clearTimeout(rz);
      rz = window.setTimeout(resize, 150);
    };

    window.addEventListener('resize', onResize);
    resize();
    rafId = requestAnimationFrame(frame);

    return () => {
      alive = false;
      clearTimeout(rz);
      if (rafId !== null) cancelAnimationFrame(rafId);
      window.removeEventListener('resize', onResize);
    };
  };

  window.registerHero({
    id: 'bloom',
    name: 'Bloom',
    title: 'Bloom — idea-bits',
    info: 'Claude Haiku',
    mount
  });
})();
