(() => {
  const mount = (container) => {
    container.innerHTML = `
      <section class="hero-rose" aria-label="Moonlit room with a white rose in a glass vase">
        <canvas class="hero-rose__canvas" aria-hidden="true"></canvas>
        <blockquote class="hero-rose__quote hero-rose__quote-glow">
          <p>
            <span class="hero-rose__line">&ldquo;It is the <span class="hero-rose__drift">time</span></span>
            <span class="hero-rose__line">you have <span class="hero-rose__drift--down">wasted</span></span>
            <span class="hero-rose__line">for your rose</span>
            <span class="hero-rose__line">that makes your <span class="hero-rose__drift">rose</span></span>
            <span class="hero-rose__line">so important.&rdquo;</span>
          </p>
        </blockquote>
      </section>
    `;

    const root = container.querySelector('.hero-rose');
    const cv = container.querySelector('.hero-rose__canvas');
    const ctx = cv.getContext('2d');
    const DPR = Math.min(window.devicePixelRatio || 1, 2);
    const CALM = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    /* ---------------- Deterministic PRNG ---------------- */
    const makeRng = (seedStart) => {
      let s = seedStart | 0;
      return () => {
        s = (s + 0x6d2b79f5) | 0;
        let t = Math.imul(s ^ (s >>> 15), 1 | s);
        t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
        return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
      };
    };
    const clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v));
    const lerp = (a, b, t) => a + (b - a) * t;
    const easeOutCubic = (t) => 1 - Math.pow(1 - t, 3);

    /* ---------------- Hand-inked stroke helper ---------------- */
    const inkPolyline = (g, pts, opts = {}) => {
      const {
        color = '#1e1513',
        width = 1.4,
        alpha = 0.9,
        jitter = 0.9,
        seed = 11,
        closed = false,
        echo = true
      } = opts;
      if (pts.length < 2) return;
      const rng = makeRng(seed);
      const count = closed ? pts.length : pts.length - 1;
      g.save();
      g.lineCap = 'round';
      g.lineJoin = 'round';
      g.strokeStyle = color;

      const buildPass = (amp, passSeed) => {
        const pr = makeRng(passSeed);
        g.beginPath();
        g.moveTo(pts[0][0] + (pr() - 0.5) * amp, pts[0][1] + (pr() - 0.5) * amp);
        for (let i = 0; i < count; i++) {
          const a = pts[i];
          const b = pts[(i + 1) % pts.length];
          const dx = b[0] - a[0];
          const dy = b[1] - a[1];
          const len = Math.hypot(dx, dy) || 1;
          const nx = -dy / len;
          const ny = dx / len;
          const mx = (a[0] + b[0]) * 0.5 + nx * (pr() - 0.5) * amp * 1.15;
          const my = (a[1] + b[1]) * 0.5 + ny * (pr() - 0.5) * amp * 1.15;
          g.quadraticCurveTo(mx, my, b[0] + (pr() - 0.5) * amp * 0.65, b[1] + (pr() - 0.5) * amp * 0.65);
        }
        if (closed) g.closePath();
      };

      g.globalAlpha = alpha;
      g.lineWidth = width;
      buildPass(jitter, (rng() * 1e6) | 0);
      g.stroke();

      if (echo) {
        g.globalAlpha = alpha * 0.28;
        g.lineWidth = Math.max(0.55, width * 0.62);
        buildPass(jitter * 1.55, (rng() * 1e6) | 0);
        g.stroke();
      }
      g.restore();
    };

    const sampleCubic = (p0, p1, p2, p3, steps = 14) => {
      const out = [];
      for (let i = 0; i <= steps; i++) {
        const t = i / steps;
        const m = 1 - t;
        out.push([
          m * m * m * p0[0] + 3 * m * m * t * p1[0] + 3 * m * t * t * p2[0] + t * t * t * p3[0],
          m * m * m * p0[1] + 3 * m * m * t * p1[1] + 3 * m * t * t * p2[1] + t * t * t * p3[1]
        ]);
      }
      return out;
    };

    /* ---------------- Shared texture generators ---------------- */
    const buildGrainPattern = () => {
      const size = 220;
      const c = document.createElement('canvas');
      c.width = c.height = size;
      const g = c.getContext('2d');
      const img = g.createImageData(size, size);
      const rng = makeRng(40920);
      for (let i = 0; i < img.data.length; i += 4) {
        const n = rng();
        const v = n > 0.5 ? 236 : 16;
        const a = Math.abs(n - 0.5) * 34;
        img.data[i] = v;
        img.data[i + 1] = n > 0.5 ? 226 : 12;
        img.data[i + 2] = n > 0.5 ? 210 : 22;
        img.data[i + 3] = a;
      }
      g.putImageData(img, 0, 0);

      /* Subtle paper fibers and charcoal specks (4.09.18 / 4.09.21 vibe) */
      g.lineWidth = 0.6;
      for (let i = 0; i < 60; i++) {
        const x = rng() * size;
        const y = rng() * size;
        const ang = rng() * Math.PI * 2;
        const len = 4 + rng() * 14;
        g.strokeStyle = rng() < 0.55 ? 'rgba(235, 224, 205, 0.045)' : 'rgba(18, 12, 20, 0.065)';
        g.beginPath();
        g.moveTo(x, y);
        g.lineTo(x + Math.cos(ang) * len, y + Math.sin(ang) * len);
        g.stroke();
      }
      for (let i = 0; i < 36; i++) {
        g.fillStyle = rng() < 0.5 ? 'rgba(240, 232, 214, 0.06)' : 'rgba(8, 5, 10, 0.14)';
        g.beginPath();
        g.arc(rng() * size, rng() * size, 0.5 + rng() * 1.1, 0, Math.PI * 2);
        g.fill();
      }
      return c;
    };

    const buildMoonSprite = () => {
      const sz = 160;
      const c = document.createElement('canvas');
      c.width = c.height = sz * 2;
      const g = c.getContext('2d');
      g.scale(2, 2);
      const cx = sz / 2;
      const cy = sz / 2;
      const r = 30;
      const rng = makeRng(2026);

      /* Grimshaw soft misty halo */
      const h1 = g.createRadialGradient(cx, cy, r * 0.4, cx, cy, 78);
      h1.addColorStop(0, 'rgba(236, 234, 216, 0.72)');
      h1.addColorStop(0.32, 'rgba(186, 202, 192, 0.28)');
      h1.addColorStop(0.65, 'rgba(104, 128, 126, 0.11)');
      h1.addColorStop(1, 'rgba(60, 82, 86, 0)');
      g.fillStyle = h1;
      g.beginPath();
      g.arc(cx, cy, 78, 0, Math.PI * 2);
      g.fill();

      /* Moon body */
      g.save();
      g.beginPath();
      g.arc(cx, cy, r, 0, Math.PI * 2);
      g.clip();
      const mg = g.createRadialGradient(cx - 9, cy - 8, 2, cx, cy, r * 1.18);
      mg.addColorStop(0, '#f6f2e4');
      mg.addColorStop(0.55, '#e0dccb');
      mg.addColorStop(1, '#b1b8ad');
      g.fillStyle = mg;
      g.fillRect(cx - r - 2, cy - r - 2, r * 2 + 4, r * 2 + 4);

      /* Soft painterly lunar maria washes (avoiding hard cartoon circles) */
      const maria = [
        [-9, -7, 14, 10, -0.35, 0.11],
        [8, -11, 13, 9, 0.45, 0.09],
        [-2, 10, 16, 10, 0.2, 0.1],
        [12, 4, 10, 12, -0.4, 0.1],
        [-15, 4, 9, 10, 0.15, 0.08]
      ];
      for (const [dx, dy, rx, ry, rot, a] of maria) {
        const lg = g.createRadialGradient(cx + dx, cy + dy, 1, cx + dx, cy + dy, Math.max(rx, ry));
        lg.addColorStop(0, `rgba(98, 106, 98, ${a})`);
        lg.addColorStop(0.65, `rgba(116, 122, 114, ${a * 0.45})`);
        lg.addColorStop(1, 'rgba(116, 122, 114, 0)');
        g.fillStyle = lg;
        g.save();
        g.translate(cx + dx, cy + dy);
        g.rotate(rot);
        g.beginPath();
        g.ellipse(0, 0, rx, ry, 0, 0, Math.PI * 2);
        g.fill();
        g.restore();
      }
      for (let i = 0; i < 14; i++) {
        const a = rng() * Math.PI * 2;
        const d = rng() * r * 0.78;
        const cr = 3 + rng() * 6;
        const cg = g.createRadialGradient(cx + Math.cos(a) * d, cy + Math.sin(a) * d, 0, cx + Math.cos(a) * d, cy + Math.sin(a) * d, cr);
        cg.addColorStop(0, `rgba(104, 110, 102, ${0.06 + rng() * 0.05})`);
        cg.addColorStop(1, 'rgba(104, 110, 102, 0)');
        g.fillStyle = cg;
        g.beginPath();
        g.arc(cx + Math.cos(a) * d, cy + Math.sin(a) * d, cr, 0, Math.PI * 2);
        g.fill();
      }
      g.restore();

      /* Soft luminous rim wash */
      const rim = g.createRadialGradient(cx, cy, r * 0.82, cx, cy, r * 1.12);
      rim.addColorStop(0, 'rgba(244, 240, 224, 0)');
      rim.addColorStop(0.65, 'rgba(232, 234, 218, 0.25)');
      rim.addColorStop(1, 'rgba(180, 198, 188, 0)');
      g.fillStyle = rim;
      g.beginPath();
      g.arc(cx, cy, r * 1.12, 0, Math.PI * 2);
      g.fill();
      return c;
    };

    /* ---------------- Hand-inked watercolor White Rose sprites ---------------- */
    const drawCrossHatch = (g, x, y, w, h, angle, spacing, alpha, seed) => {
      const rng = makeRng(seed);
      g.save();
      g.translate(x, y);
      g.rotate(angle);
      g.strokeStyle = `rgba(54, 37, 30, ${alpha})`;
      g.lineWidth = 0.72;
      g.lineCap = 'round';
      for (let py = -h * 0.5; py <= h * 0.5; py += spacing) {
        if (rng() < 0.14) continue;
        const lx = -w * (0.38 + rng() * 0.16);
        const rx = w * (0.32 + rng() * 0.2);
        g.beginPath();
        g.moveTo(lx, py + (rng() - 0.5) * 0.9);
        g.quadraticCurveTo(0, py + (rng() - 0.5) * 2.1, rx, py + (rng() - 0.5) * 0.9);
        g.stroke();
      }
      g.restore();
    };

    const drawWatercolorPetal = (g, pathFn, opts) => {
      const {
        x0, y0, x1, y1,
        cLight = '#f0e7d6',
        cMid = '#e1d3bd',
        cBase = '#b79e8d',
        cEdgeShadow = 'rgba(104, 86, 80, 0.28)',
        hatch = null,
        outlinePts = null,
        lipHighlight = null,
        seed = 1,
        width = 1.25
      } = opts;

      g.save();
      pathFn(g);
      const grad = g.createLinearGradient(x0, y0, x1, y1);
      grad.addColorStop(0, cLight);
      grad.addColorStop(0.55, cMid);
      grad.addColorStop(1, cBase);
      g.fillStyle = grad;
      g.fill();

      /* Soft clipped washes + sepia cross-hatching inside petal */
      g.clip();
      const rng = makeRng(seed);
      for (let i = 0; i < 4; i++) {
        const bx = lerp(x0, x1, rng());
        const by = lerp(y0, y1, rng());
        const br = 12 + rng() * 22;
        const bg = g.createRadialGradient(bx, by, 0, bx, by, br);
        bg.addColorStop(0, i % 2 === 0 ? cEdgeShadow : 'rgba(255, 248, 232, 0.14)');
        bg.addColorStop(1, 'rgba(0, 0, 0, 0)');
        g.fillStyle = bg;
        g.beginPath();
        g.arc(bx, by, br, 0, Math.PI * 2);
        g.fill();
      }

      /* Delicate faint petal veins fanning from base */
      g.strokeStyle = 'rgba(116, 94, 82, 0.16)';
      g.lineWidth = 0.65;
      for (let i = -2; i <= 2; i++) {
        g.beginPath();
        g.moveTo(x1, y1);
        g.quadraticCurveTo(
          lerp(x1, x0, 0.5) + i * 7.5,
          lerp(y1, y0, 0.55),
          x0 + i * 11,
          y0 + Math.abs(i) * 4
        );
        g.stroke();
      }

      if (hatch) {
        drawCrossHatch(g, hatch.x, hatch.y, hatch.w, hatch.h, hatch.ang, hatch.spacing || 3.4, hatch.alpha || 0.22, seed + 55);
      }

      if (lipHighlight) {
        g.strokeStyle = 'rgba(255, 251, 240, 0.55)';
        g.lineWidth = 2.6;
        g.lineCap = 'round';
        g.beginPath();
        lipHighlight(g);
        g.stroke();
      }
      g.restore();

      if (outlinePts) {
        inkPolyline(g, outlinePts, { color: '#2b1e1a', width, alpha: 0.72, jitter: 0.85, seed: seed + 19, echo: true });
      } else {
        g.save();
        pathFn(g);
        g.strokeStyle = 'rgba(36, 25, 22, 0.86)';
        g.lineWidth = width;
        g.lineJoin = 'round';
        g.stroke();
        g.restore();
      }
    };

    /* Compound serrated rose leaflet matching 3.44.46 & 4.09.21 */
    const drawRoseLeaf = (g, length, halfW, bend, shade, seed) => {
      const rng = makeRng(seed);
      const upper = [];
      const lower = [];
      const steps = 11;
      for (let i = 0; i <= steps; i++) {
        const t = i / steps;
        const x = t * length;
        const profile = Math.sin(Math.pow(t, 0.72) * Math.PI);
        const tooth = i > 1 && i < steps ? (i % 2 === 0 ? 1.12 : 0.94) : 1;
        const w = halfW * profile * tooth;
        const cy = Math.sin(t * Math.PI) * bend;
        upper.push([x, cy - w]);
        lower.unshift([x, cy + w * 0.95]);
      }
      const poly = upper.concat(lower.slice(1));

      g.save();
      g.beginPath();
      g.moveTo(poly[0][0], poly[0][1]);
      for (let i = 1; i < poly.length; i++) g.lineTo(poly[i][0], poly[i][1]);
      g.closePath();

      const grad = g.createLinearGradient(0, -halfW, length, halfW);
      if (shade === 'dark') {
        grad.addColorStop(0, '#36442d');
        grad.addColorStop(0.55, '#253120');
        grad.addColorStop(1, '#171f15');
      } else {
        grad.addColorStop(0, '#4c5c3b');
        grad.addColorStop(0.52, '#34432a');
        grad.addColorStop(1, '#1f291c');
      }
      g.fillStyle = grad;
      g.fill();

      g.clip();
      /* Subtle upper-half leaf highlight wash */
      const hg = g.createLinearGradient(0, -halfW, 0, halfW * 0.35);
      hg.addColorStop(0, 'rgba(182, 194, 152, 0.16)');
      hg.addColorStop(1, 'rgba(182, 194, 152, 0)');
      g.fillStyle = hg;
      g.fillRect(0, -halfW * 1.4, length * 1.05, halfW * 1.8);

      /* Watercolor mottling */
      for (let i = 0; i < 4; i++) {
        const mx = rng() * length;
        const my = (rng() - 0.5) * halfW;
        g.fillStyle = rng() < 0.5 ? 'rgba(16, 22, 14, 0.2)' : 'rgba(140, 148, 110, 0.12)';
        g.beginPath();
        g.arc(mx, my, 6 + rng() * 10, 0, Math.PI * 2);
        g.fill();
      }

      /* Midrib and feather veins */
      g.strokeStyle = 'rgba(20, 24, 16, 0.72)';
      g.lineWidth = 1.05;
      g.beginPath();
      g.moveTo(0, 0);
      for (let i = 1; i <= steps; i++) {
        const t = i / steps;
        g.lineTo(t * length, Math.sin(t * Math.PI) * bend);
      }
      g.stroke();

      g.strokeStyle = 'rgba(130, 138, 102, 0.28)';
      g.lineWidth = 0.7;
      for (let i = 2; i < steps; i++) {
        const t = i / steps;
        const bx = t * length;
        const by = Math.sin(t * Math.PI) * bend;
        const span = halfW * Math.sin(Math.pow(t, 0.72) * Math.PI) * 0.85;
        g.beginPath();
        g.moveTo(bx, by);
        g.quadraticCurveTo(bx + length * 0.08, by - span * 0.55, bx + length * 0.14, by - span * 0.92);
        g.moveTo(bx, by);
        g.quadraticCurveTo(bx + length * 0.08, by + span * 0.55, bx + length * 0.14, by + span * 0.9);
        g.stroke();
      }
      g.restore();

      inkPolyline(g, poly, { color: '#161510', width: 1.25, alpha: 0.94, jitter: 0.55, seed: seed + 33, closed: true, echo: true });
    };

    /* Sculpted 3/4 ink-and-watercolor white garden rose bloom (inspired by 3.44.46 PM.jpeg) */
    const buildRoseBloomSprite = () => {
      const sz = 280;
      const c = document.createElement('canvas');
      c.width = c.height = sz * 2;
      const g = c.getContext('2d');
      g.scale(2, 2);
      const cx = sz / 2;
      const cy = sz / 2 + 12;

      /* Slight natural garden-rose cup angle tilting softly left */
      g.save();
      g.translate(cx, cy);
      g.rotate(-0.16);
      g.scale(1.16, 1.12);

      const drawCupPetal = (p0, c1, c2, p1, c3, c4, palette, hatchCfg, seed, w = 1.18) => {
        const top = sampleCubic(p0, c1, c2, p1, 14);
        const bot = sampleCubic(p1, c3, c4, p0, 12);
        const outline = top.concat(bot.slice(1, -1));
        drawWatercolorPetal(
          g,
          (ctx2) => {
            ctx2.beginPath();
            ctx2.moveTo(p0[0], p0[1]);
            ctx2.bezierCurveTo(c1[0], c1[1], c2[0], c2[1], p1[0], p1[1]);
            ctx2.bezierCurveTo(c3[0], c3[1], c4[0], c4[1], p0[0], p0[1]);
            ctx2.closePath();
          },
          {
            x0: palette.x0, y0: palette.y0, x1: palette.x1, y1: palette.y1,
            cLight: palette.l, cMid: palette.m, cBase: palette.b,
            cEdgeShadow: palette.sh || 'rgba(116, 94, 86, 0.24)',
            hatch: hatchCfg,
            outlinePts: outline,
            lipHighlight: (ctx2) => {
              ctx2.moveTo(p0[0] + (p1[0] - p0[0]) * 0.14, p0[1] + (p1[1] - p0[1]) * 0.14);
              ctx2.bezierCurveTo(c1[0], c1[1], c2[0], c2[1], p1[0] - (p1[0] - p0[0]) * 0.12, p1[1] - (p1[1] - p0[1]) * 0.12);
            },
            seed,
            width: w
          }
        );
      };

      /* --- Layer 1: Broad airy back guard petals (lush open silhouette like 3.44.46!) --- */
      drawCupPetal(
        [-42, 16], [-66, -24], [-40, -64], [-4, -56], [4, -22], [-10, 18],
        { x0: -40, y0: -56, x1: -10, y1: 14, l: '#ece5d9', m: '#d4c8ba', b: '#9f877b', sh: 'rgba(92,84,92,0.3)' },
        { x: -24, y: -14, w: 28, h: 32, ang: 0.42, spacing: 3.3, alpha: 0.25 },
        101, 1.08
      );
      drawCupPetal(
        [6, -54], [38, -68], [72, -38], [54, -2], [34, 18], [8, 12],
        { x0: 54, y0: -58, x1: 16, y1: 12, l: '#f4ead7', m: '#dcc9b3', b: '#9d7e6c', sh: 'rgba(122,82,66,0.28)' },
        { x: 30, y: -16, w: 32, h: 36, ang: -0.48, spacing: 3.1, alpha: 0.24 },
        102, 1.08
      );
      drawCupPetal(
        [-22, -50], [-4, -76], [30, -72], [36, -42], [18, -22], [-10, -24],
        { x0: 8, y0: -72, x1: 6, y1: -24, l: '#f5eedc', m: '#e0d2be', b: '#a68c7a', sh: 'rgba(110,88,80,0.24)' },
        null,
        103, 1.0
      );

      /* --- Layer 2: Ruffled sweeping outer skirt petals --- */
      drawCupPetal(
        [-14, 24], [-68, 22], [-86, -12], [-50, -30], [-30, -30], [-12, -2],
        { x0: -78, y0: -18, x1: -16, y1: 16, l: '#ece7dd', m: '#d6cbc0', b: '#9f8b81', sh: 'rgba(98,104,116,0.3)' },
        { x: -38, y: 2, w: 32, h: 24, ang: 0.24, spacing: 3.1, alpha: 0.26 },
        201, 1.22
      );
      drawCupPetal(
        [18, 24], [68, 16], [84, -18], [54, -36], [32, -30], [14, -4],
        { x0: 76, y0: -26, x1: 18, y1: 18, l: '#f6edd9', m: '#e2cfb4', b: '#a8856d', sh: 'rgba(128,84,62,0.28)' },
        { x: 42, y: -2, w: 30, h: 26, ang: -0.42, spacing: 3.2, alpha: 0.24 },
        202, 1.22
      );

      /* --- Layer 3: Sculpted inner spiral heart (warm sepia-blush hollow) --- */
      g.save();
      const throat = g.createRadialGradient(2, -16, 2, 2, -14, 31);
      throat.addColorStop(0, '#856452');
      throat.addColorStop(0.55, '#bd9f89');
      throat.addColorStop(1, '#e0d2bf');
      g.fillStyle = throat;
      g.beginPath();
      g.ellipse(2, -16, 30, 24, 0.08, 0, Math.PI * 2);
      g.fill();
      g.restore();

      const spiralPetals = [
        { p0: [-20, -14], c1: [-16, -40], c2: [20, -40], p1: [22, -14], c3: [8, -30], c4: [-6, -30], l: '#f6eee0', m: '#e2d0b7', b: '#a6856d', s: 301 },
        { p0: [-11, -22], c1: [-2, -34], c2: [16, -28], p1: [11, -10], c3: [2, -21], c4: [-4, -23], l: '#f8f0df', m: '#dfc9ae', b: '#9c785f', s: 302 },
        { p0: [-16, -6], c1: [-26, -26], c2: [4, -36], p1: [14, -17], c3: [0, -14], c4: [-9, -10], l: '#f1e7d5', m: '#d9c4aa', b: '#9d7c65', s: 303 },
        { p0: [-26, -2], c1: [-38, -34], c2: [-6, -46], p1: [7, -24], c3: [-2, -2], c4: [-14, 8], l: '#eee5d8', m: '#d7c8b6', b: '#9d816f', s: 304 },
        { p0: [26, -4], c1: [38, -36], c2: [8, -46], p1: [-8, -22], c3: [0, 0], c4: [16, 10], l: '#f6edd9', m: '#e1ccb1', b: '#a17f67', s: 305 },
        { p0: [-7, -9], c1: [-2, -19], c2: [11, -19], p1: [8, -7], c3: [3, -13], c4: [-1, -13], l: '#f9f2e1', m: '#e1ccb0', b: '#8b6852', s: 306 }
      ];
      for (const sp of spiralPetals) {
        drawCupPetal(
          sp.p0, sp.c1, sp.c2, sp.p1, sp.c3, sp.c4,
          { x0: 0, y0: -40, x1: 2, y1: -6, l: sp.l, m: sp.m, b: sp.b, sh: 'rgba(102,74,58,0.24)' },
          null,
          sp.s,
          0.98
        );
      }

      /* --- Layer 4: Broad cupped front petals lowered slightly so the spiral heart breathes --- */
      drawCupPetal(
        [-48, 0], [-52, -20], [-20, -20], [4, -4], [-2, 30], [-38, 28],
        { x0: -32, y0: -18, x1: -10, y1: 30, l: '#f3ece0', m: '#ded2c1', b: '#ab9585', sh: 'rgba(98,100,112,0.26)' },
        { x: -20, y: 15, w: 32, h: 19, ang: -0.18, spacing: 3.1, alpha: 0.24 },
        401, 1.05
      );
      drawCupPetal(
        [50, -2], [52, -24], [14, -22], [-6, -2], [0, 32], [38, 28],
        { x0: 34, y0: -18, x1: 12, y1: 30, l: '#f8efde', m: '#e5d3b8', b: '#b08d74', sh: 'rgba(130,84,60,0.24)' },
        { x: 22, y: 15, w: 30, h: 19, ang: 0.22, spacing: 3.1, alpha: 0.22 },
        402, 1.05
      );

      /* --- Layer 5: Flared curling lower apron petals --- */
      drawCupPetal(
        [-32, 12], [-66, 20], [-74, 46], [-32, 42], [-10, 40], [-6, 16],
        { x0: -58, y0: 26, x1: -12, y1: 26, l: '#eee6da', m: '#d4c8ba', b: '#9c877a', sh: 'rgba(88,92,102,0.34)' },
        { x: -34, y: 31, w: 34, h: 15, ang: 0.14, spacing: 2.8, alpha: 0.32 },
        501, 1.2
      );
      drawCupPetal(
        [32, 12], [66, 16], [72, 40], [32, 40], [8, 40], [4, 16],
        { x0: 56, y0: 24, x1: 12, y1: 26, l: '#f5ebd6', m: '#dbc5a9', b: '#9d7a62', sh: 'rgba(122,80,58,0.32)' },
        { x: 32, y: 30, w: 34, h: 15, ang: -0.15, spacing: 2.8, alpha: 0.29 },
        502, 1.2
      );
      drawCupPetal(
        [-24, 18], [-32, 38], [28, 42], [28, 18], [12, 48], [-10, 48],
        { x0: 0, y0: 18, x1: 0, y1: 46, l: '#f2e8d6', m: '#d7c6b0', b: '#997e6d', sh: 'rgba(84,64,56,0.3)' },
        { x: 0, y: 36, w: 38, h: 14, ang: 0.04, spacing: 2.9, alpha: 0.28 },
        503, 1.26
      );

      /* Softly shaded open rose heart swirl peeking clearly above front cup */
      g.save();
      g.strokeStyle = 'rgba(116, 86, 68, 0.56)';
      g.lineWidth = 1.15;
      g.lineCap = 'round';
      g.beginPath();
      g.moveTo(-4, -16);
      g.bezierCurveTo(-11, -24, 4, -31, 12, -22);
      g.bezierCurveTo(18, -14, 6, -5, -8, -10);
      g.stroke();
      g.beginPath();
      g.moveTo(0, -19);
      g.bezierCurveTo(-4, -23, 3, -26, 6, -21);
      g.stroke();
      g.restore();

      /* Delicate curling olive-charcoal calyx sepals underneath the bloom */
      const sepals = [
        [[-8, 38], [-28, 56], [-48, 52], [-20, 42], [-4, 44]],
        [[8, 38], [28, 56], [50, 48], [21, 41], [5, 44]],
        [[-3, 40], [-10, 64], [-2, 72], [4, 58], [4, 42]]
      ];
      for (let i = 0; i < sepals.length; i++) {
        const sp = sepals[i];
        g.save();
        g.beginPath();
        g.moveTo(sp[0][0], sp[0][1]);
        g.quadraticCurveTo(sp[1][0], sp[1][1], sp[2][0], sp[2][1]);
        g.quadraticCurveTo(sp[3][0], sp[3][1], sp[4][0], sp[4][1]);
        g.closePath();
        const sg = g.createLinearGradient(sp[0][0], sp[0][1], sp[2][0], sp[2][1]);
        sg.addColorStop(0, '#3a492e');
        sg.addColorStop(1, '#1a2316');
        g.fillStyle = sg;
        g.fill();
        g.restore();
        inkPolyline(g, sp, { color: '#15120f', width: 1.0, alpha: 0.92, jitter: 0.42, seed: 600 + i, closed: true, echo: false });
      }

      /* Plump rose hip receptacle directly under the calyx */
      const hip = [[-9, 40], [-11, 52], [-4, 63], [4, 63], [11, 52], [9, 40]];
      g.save();
      g.beginPath();
      g.moveTo(hip[0][0], hip[0][1]);
      for (let i = 1; i < hip.length; i++) g.lineTo(hip[i][0], hip[i][1]);
      g.closePath();
      const hg = g.createLinearGradient(-10, 42, 10, 58);
      hg.addColorStop(0, '#495838');
      hg.addColorStop(0.55, '#2f3c25');
      hg.addColorStop(1, '#192116');
      g.fillStyle = hg;
      g.fill();
      g.restore();
      inkPolyline(g, hip, { color: '#15120f', width: 1.05, alpha: 0.9, jitter: 0.35, seed: 615, closed: true, echo: false });

      g.restore();
      return c;
    };

    /* Individual sculpted falling/resting ivory petal sprites (smooth romantic curves) */
    const buildPetalSprite = (variant, underside) => {
      const sz = 48;
      const c = document.createElement('canvas');
      c.width = c.height = sz * 2;
      const g = c.getContext('2d');
      g.scale(2, 2);
      g.translate(sz / 2, sz / 2);

      const pathFn = (ctx2) => {
        ctx2.beginPath();
        if (variant === 0) {
          ctx2.moveTo(-1, 13);
          ctx2.bezierCurveTo(-15, 9, -18, -5, -7, -13);
          ctx2.bezierCurveTo(-2, -16, 4, -12, 8, -13);
          ctx2.bezierCurveTo(18, -9, 16, 7, -1, 13);
        } else {
          ctx2.moveTo(0, 14);
          ctx2.bezierCurveTo(-15, 8, -14, -9, -3, -14);
          ctx2.bezierCurveTo(6, -16, 17, -6, 13, 6);
          ctx2.bezierCurveTo(9, 12, 4, 13, 0, 14);
        }
        ctx2.closePath();
      };

      drawWatercolorPetal(g, pathFn, {
        x0: -6, y0: -13, x1: 2, y1: 13,
        cLight: underside ? '#dcd4c9' : '#f4ebdb',
        cMid: underside ? '#c6b8ac' : '#e3d4be',
        cBase: underside ? '#968278' : '#b29782',
        cEdgeShadow: underside ? 'rgba(92,86,98,0.28)' : 'rgba(128,94,76,0.2)',
        outlinePts: null,
        seed: 700 + variant * 17 + (underside ? 5 : 0),
        width: 0.85
      });
      return c;
    };

    /* Smooth flat-lying rose petal resting on wood/parchment (no jagged vertical squash) */
    const drawRestingPetal = (g, sp, alpha) => {
      g.save();
      g.translate(sp.x, sp.y);
      g.rotate(sp.rot);
      const w = 16 * sp.scale;
      const h = 7.4 * sp.scale;

      /* Soft ground shadow tucked tightly beneath resting petal */
      const sh = g.createRadialGradient(0, h * 0.42, 1, 0, h * 0.42, w * 1.15);
      sh.addColorStop(0, `rgba(9, 5, 10, ${0.46 * alpha})`);
      sh.addColorStop(1, 'rgba(9, 5, 10, 0)');
      g.fillStyle = sh;
      g.beginPath();
      g.ellipse(0, h * 0.42, w * 1.12, h * 0.9, 0, 0, Math.PI * 2);
      g.fill();

      /* Cupped curved rose petal lying gently on its back */
      g.globalAlpha = alpha;
      g.beginPath();
      g.moveTo(-w, h * 0.1);
      g.bezierCurveTo(-w * 0.72, -h * 0.95, w * 0.25, -h * 1.05, w * 0.98, -h * 0.18);
      g.bezierCurveTo(w * 0.78, h * 0.78, -w * 0.35, h * 1.05, -w, h * 0.1);
      g.closePath();

      const pg = g.createLinearGradient(-w, -h, w, h);
      if (sp.flip) {
        pg.addColorStop(0, '#cfc3b6');
        pg.addColorStop(0.55, '#e2d7c8');
        pg.addColorStop(1, '#9e887b');
      } else {
        pg.addColorStop(0, '#efe6d5');
        pg.addColorStop(0.62, '#dcd0bd');
        pg.addColorStop(1, '#a98d7a');
      }
      g.fillStyle = pg;
      g.fill();

      /* Soft upward curled rim highlight */
      g.strokeStyle = 'rgba(255, 250, 238, 0.45)';
      g.lineWidth = 1.0;
      g.beginPath();
      g.moveTo(-w * 0.8, -h * 0.05);
      g.quadraticCurveTo(0, -h * 0.88, w * 0.72, -h * 0.25);
      g.stroke();

      /* Subtle sepia ink contour */
      g.strokeStyle = 'rgba(38, 26, 22, 0.62)';
      g.lineWidth = 0.8;
      g.beginPath();
      g.moveTo(-w, h * 0.1);
      g.bezierCurveTo(-w * 0.72, -h * 0.95, w * 0.25, -h * 1.05, w * 0.98, -h * 0.18);
      g.bezierCurveTo(w * 0.78, h * 0.78, -w * 0.35, h * 1.05, -w, h * 0.1);
      g.stroke();
      g.restore();
    };

    /* ---------------- Scene State ---------------- */
    const grainCanvas = buildGrainPattern();
    const moonSprite = buildMoonSprite();
    const roseBloomSprite = buildRoseBloomSprite();
    const petalSprites = [
      [buildPetalSprite(0, false), buildPetalSprite(0, true)],
      [buildPetalSprite(1, false), buildPetalSprite(1, true)]
    ];

    let W = 0, H = 0, L = null;
    let wallLayer = null, tableLayer = null, grainPattern = null;
    let petals = [], settledPetals = [], dust = [], smoke = [], clouds = [];
    let nextPetalAt = 1.4;
    let startTime = 0, lastNow = 0, rafId = null, rzTimer = null, alive = true;

    /* ---------------- Responsive Layout Geometry ---------------- */
    const computeLayout = (w, h) => {
      const portrait = w < h * 0.85;
      const s = portrait
        ? clamp(Math.min(w / 520, h / 900), 0.62, 1.05)
        : clamp(Math.min(w / 1280, h / 800), 0.68, 1.32);

      const tableBackY = portrait ? h * 0.67 : h * 0.59;
      const winH = portrait ? Math.min(h * 0.25, 250) : Math.min(h * 0.37, 360);
      const winW = portrait ? Math.min(w * 0.44, winH * 0.82) : Math.min(w * 0.215, winH * 0.72);
      const winX = portrait ? w * 0.1 : Math.max(w * 0.19, w * 0.33 - winW * 0.5);
      const winY = portrait ? h * 0.08 : h * 0.13;

      const vaseX = portrait ? w * 0.68 : w * 0.742;
      const vaseY = portrait ? h * 0.805 : h * 0.785;

      const pagesX = portrait ? w * 0.31 : w * 0.445;
      const pagesY = portrait ? h * 0.79 : h * 0.745;

      const candleX = portrait ? w * 0.885 : w * 0.905;
      const candleY = portrait ? h * 0.735 : h * 0.685;

      /* Rose anchor at mouth of vase */
      const vaseH = 128 * s;
      const neckR = 16 * s;
      const baseR = 51 * s;
      const mouthY = vaseY - vaseH;
      const roseHeadRelX = -22 * s;
      const roseHeadRelY = -104 * s;

      return {
        portrait, s, tableBackY,
        winX, winY, winW, winH,
        vaseX, vaseY, vaseH, neckR, baseR, mouthY,
        roseHeadRelX, roseHeadRelY,
        pagesX, pagesY,
        candleX, candleY,
        flameBaseY: candleY - 46 * s
      };
    };

    /* ---------------- Pre-baked Painterly Wall Layer (4.09.20 PM.jpeg) ---------------- */
    const bakeWall = () => {
      const c = document.createElement('canvas');
      c.width = Math.ceil(W * DPR);
      c.height = Math.ceil(H * DPR);
      const g = c.getContext('2d');
      g.setTransform(DPR, 0, 0, DPR, 0, 0);
      const rng = makeRng(409200);

      /* Deep dusky aubergine-plum gouache base */
      const bg = g.createRadialGradient(
        L.winX + L.winW * 0.6, L.winY + L.winH * 0.5, 20,
        W * 0.5, H * 0.42, Math.max(W, H) * 0.85
      );
      bg.addColorStop(0, '#44304e');
      bg.addColorStop(0.42, '#2d1e36');
      bg.addColorStop(0.78, '#1e1325');
      bg.addColorStop(1, '#110b15');
      g.fillStyle = bg;
      g.fillRect(0, 0, W, H);

      /* Broad organic blended gouache clouds matching 4.09.20 PM.jpeg */
      const plumWashed = [
        [82, 54, 92, 0.11],
        [56, 35, 68, 0.14],
        [36, 22, 46, 0.18],
        [98, 66, 108, 0.08],
        [24, 14, 32, 0.2],
        [68, 48, 82, 0.1]
      ];
      g.save();
      for (let i = 0; i < 82; i++) {
        const bx = rng() * W;
        const by = rng() * (L.tableBackY + 40);
        const br = 70 + rng() * 190;
        const p = plumWashed[(rng() * plumWashed.length) | 0];
        const wg = g.createRadialGradient(bx, by, 8, bx, by, br);
        wg.addColorStop(0, `rgba(${p[0]}, ${p[1]}, ${p[2]}, ${p[3]})`);
        wg.addColorStop(1, `rgba(${p[0]}, ${p[1]}, ${p[2]}, 0)`);
        g.fillStyle = wg;
        g.save();
        g.translate(bx, by);
        g.rotate(-0.6 + (rng() - 0.5) * 0.9);
        g.scale(1.5 + rng() * 0.7, 0.65 + rng() * 0.35);
        g.beginPath();
        g.arc(0, 0, br, 0, Math.PI * 2);
        g.fill();
        g.restore();
      }
      g.restore();

      /* Subtle cool-sage moonlight wash grazing the plaster wall around the window */
      const moonWall = g.createRadialGradient(
        L.winX + L.winW * 0.55, L.winY + L.winH * 0.55, L.winW * 0.15,
        L.winX + L.winW * 0.65, L.winY + L.winH * 0.55, L.winW * 1.65
      );
      moonWall.addColorStop(0, 'rgba(154, 172, 168, 0.16)');
      moonWall.addColorStop(0.55, 'rgba(98, 96, 118, 0.06)');
      moonWall.addColorStop(1, 'rgba(0, 0, 0, 0)');
      g.fillStyle = moonWall;
      g.fillRect(0, 0, W, H);

      /* Subtle plaster baseboard/dado shadow just above the table */
      const baseShadow = g.createLinearGradient(0, L.tableBackY - 70, 0, L.tableBackY + 12);
      baseShadow.addColorStop(0, 'rgba(12, 7, 15, 0)');
      baseShadow.addColorStop(1, 'rgba(9, 5, 12, 0.65)');
      g.fillStyle = baseShadow;
      g.fillRect(0, L.tableBackY - 70, W, 82);

      /* Soft lower floor dark under the left side of the table */
      g.fillStyle = '#0f0913';
      g.fillRect(0, L.tableBackY, W, H - L.tableBackY);

      return c;
    };

    /* ---------------- Pre-baked Perspective Wooden Table ---------------- */
    const bakeTable = () => {
      const c = document.createElement('canvas');
      c.width = Math.ceil(W * DPR);
      c.height = Math.ceil(H * DPR);
      const g = c.getContext('2d');
      g.setTransform(DPR, 0, 0, DPR, 0, 0);
      const rng = makeRng(34446);
      const ty = L.tableBackY;

      /* Subtle oblique table trapezoid matching Sketch 2 */
      const backLeft = L.portrait ? -20 : W * 0.07;
      const backRight = W + 24;
      const frontLeft = L.portrait ? -30 : -W * 0.09;
      const frontRight = W + 40;
      const tableBottom = H + 20;

      const tableShape = [
        [backLeft, ty],
        [backRight, ty],
        [frontRight, tableBottom],
        [frontLeft, tableBottom]
      ];

      g.save();
      g.beginPath();
      g.moveTo(tableShape[0][0], tableShape[0][1]);
      for (let i = 1; i < tableShape.length; i++) g.lineTo(tableShape[i][0], tableShape[i][1]);
      g.closePath();
      g.clip();

      /* Aged walnut & sepia gouache base */
      const wg = g.createLinearGradient(0, ty, 0, H);
      wg.addColorStop(0, '#1f1617');
      wg.addColorStop(0.28, '#2d201c');
      wg.addColorStop(0.7, '#221716');
      wg.addColorStop(1, '#120b0c');
      g.fillStyle = wg;
      g.fillRect(0, ty, W, H - ty);

      /* Painterly plank brushstrokes running perspective-wise */
      for (let i = 0; i < 95; i++) {
        const y = ty + Math.pow(rng(), 0.85) * (H - ty + 20);
        const x0 = rng() * W - 80;
        const len = 100 + rng() * 340;
        g.strokeStyle = rng() < 0.48
          ? `rgba(74, 52, 41, ${0.08 + rng() * 0.12})`
          : `rgba(18, 12, 12, ${0.12 + rng() * 0.16})`;
        g.lineWidth = 4 + rng() * 18;
        g.beginPath();
        g.moveTo(x0, y);
        g.bezierCurveTo(x0 + len * 0.3, y + (rng() - 0.5) * 4, x0 + len * 0.7, y + (rng() - 0.5) * 4, x0 + len, y + (rng() - 0.5) * 3);
        g.stroke();
      }

      /* Plank seam lines converging gently */
      const seams = [0.16, 0.36, 0.62, 0.88];
      for (const frac of seams) {
        const sy = lerp(ty, H, frac);
        inkPolyline(g, [[frontLeft, sy + 2], [W * 0.5, sy - 1], [frontRight, sy + 3]], {
          color: '#120b0b', width: 1.2 + frac * 0.7, alpha: 0.42, jitter: 0.9, seed: (frac * 1000) | 0, echo: false
        });
      }

      /* Subtle fine wood-grain hairline streaks */
      g.strokeStyle = 'rgba(18, 12, 10, 0.25)';
      g.lineWidth = 0.85;
      for (let i = 0; i < 42; i++) {
        const y = ty + rng() * (H - ty);
        const x = rng() * W * 0.8;
        const len = 60 + rng() * 220;
        g.beginPath();
        g.moveTo(x, y);
        g.quadraticCurveTo(x + len * 0.5, y + (rng() - 0.5) * 6, x + len, y + (rng() - 0.5) * 3);
        g.stroke();
      }

      /* Faint dried inkwell ring stain beside the inkwell position */
      const ix = L.pagesX + 124 * L.s;
      const iy = L.pagesY - 12 * L.s;
      g.strokeStyle = 'rgba(10, 8, 10, 0.32)';
      g.lineWidth = 2.1;
      g.beginPath();
      g.ellipse(ix - 22 * L.s, iy + 24 * L.s, 17 * L.s, 7.5 * L.s, -0.06, 0, Math.PI * 2);
      g.stroke();

      /* Back table edge soft lip highlight (catches moonlight & candle glow) */
      const lip = g.createLinearGradient(0, ty, 0, ty + 14);
      lip.addColorStop(0, 'rgba(196, 184, 168, 0.14)');
      lip.addColorStop(1, 'rgba(196, 184, 168, 0)');
      g.fillStyle = lip;
      g.fillRect(backLeft, ty, backRight - backLeft, 14);

      g.restore();

      /* Hand-inked table perspective edges */
      inkPolyline(g, [[backLeft, ty], [W * 0.45, ty - 1], [backRight, ty + 1]], {
        color: '#120b0c', width: 2.1, alpha: 0.78, jitter: 0.9, seed: 3001
      });
      if (!L.portrait) {
        inkPolyline(g, [[backLeft, ty], [frontLeft, tableBottom]], {
          color: '#120b0c', width: 2.2, alpha: 0.85, jitter: 1.1, seed: 3002
        });
        /* Soft cast thickness on visible left edge */
        g.fillStyle = 'rgba(9, 5, 10, 0.58)';
        g.beginPath();
        g.moveTo(backLeft, ty);
        g.lineTo(backLeft - 14, ty + 16);
        g.lineTo(frontLeft - 18, tableBottom);
        g.lineTo(frontLeft, tableBottom);
        g.closePath();
        g.fill();
      }
      return c;
    };

    /* ---------------- Atmospheric Particles Setup ---------------- */
    const initParticles = () => {
      const rng = makeRng(1943);
      clouds = [];
      for (let i = 0; i < 6; i++) {
        clouds.push({
          x: rng() * 1.4 - 0.2,
          y: 0.12 + rng() * 0.58,
          rx: 0.28 + rng() * 0.32,
          ry: 0.08 + rng() * 0.12,
          speed: 0.008 + rng() * 0.014,
          alpha: 0.14 + rng() * 0.18
        });
      }

      dust = [];
      const dustCount = L.portrait ? 24 : 38;
      for (let i = 0; i < dustCount; i++) {
        dust.push({
          x: rng() * W,
          y: rng() * (H * 0.88),
          r: 0.8 + rng() * 1.8,
          vx: 3 + rng() * 8,
          vy: -2 + rng() * 6,
          ph: rng() * Math.PI * 2,
          a: 0.2 + rng() * 0.5
        });
      }

      smoke = [];

      /* Pre-settled fallen rose petals resting softly around the vase & parchment */
      settledPetals = [
        { x: L.vaseX - 78 * L.s, y: L.vaseY + 14 * L.s, rot: -0.45, scale: 0.92 * L.s, flip: 0, v: 0, alpha: 0.92, born: -999 },
        { x: L.vaseX - 38 * L.s, y: L.vaseY + 28 * L.s, rot: 0.62, scale: 0.86 * L.s, flip: 1, v: 1, alpha: 0.88, born: -999 },
        { x: L.pagesX + 44 * L.s, y: L.pagesY + 42 * L.s, rot: -0.82, scale: 0.8 * L.s, flip: 0, v: 1, alpha: 0.85, born: -999 },
        { x: L.vaseX + 56 * L.s, y: L.vaseY + 18 * L.s, rot: 0.3, scale: 0.82 * L.s, flip: 0, v: 0, alpha: 0.86, born: -999 }
      ];
      petals = [];
      nextPetalAt = CALM ? Infinity : 1.4;
    };

    /* ---------------- Shared Wind Physics ---------------- */
    const getWind = (t) => {
      if (CALM) return { gust: 0.32, sway: 0.08, flicker: 0.92 };
      const swell = 0.28 + 0.2 * Math.sin(t * 0.37) + 0.1 * Math.sin(t * 0.17 + 1.2);
      const wave = Math.sin(t * 0.34 + 0.5);
      const gustPulse = Math.pow(Math.max(0, wave), 3.0) * 0.78;
      const micro = 0.07 * Math.sin(t * 2.1) + 0.04 * Math.sin(t * 3.7 + 0.8);
      const gust = clamp(swell + gustPulse + micro * (0.6 + gustPulse), 0.06, 1.15);
      const sway = Math.sin(t * 0.68) * 0.35 + gustPulse * 0.95;
      const flicker = clamp(0.86 + Math.sin(t * 4.9) * 0.04 + Math.sin(t * 9.3 + 1.4) * 0.03 - gustPulse * 0.16 + Math.sin(t * 14.1) * gustPulse * 0.09, 0.58, 1.06);
      return { gust, sway, flicker };
    };

    /* ---------------- Drawing Layers ---------------- */
    const drawWindowAndSky = (t, wind) => {
      const { winX, winY, winW, winH } = L;

      /* Deep recessed exterior sky */
      ctx.save();
      ctx.beginPath();
      ctx.rect(winX, winY, winW, winH);
      ctx.clip();

      /* Grimshaw nocturnal green-slate-indigo sky (4.09.20 PM(1) & (2)) */
      const sky = ctx.createLinearGradient(winX, winY, winX, winY + winH);
      sky.addColorStop(0, '#0f171d');
      sky.addColorStop(0.45, '#1d2d31');
      sky.addColorStop(0.85, '#314445');
      sky.addColorStop(1, '#263335');
      ctx.fillStyle = sky;
      ctx.fillRect(winX, winY, winW, winH);

      /* Full moon nestled in upper-left glass area */
      const moonX = winX + winW * 0.36;
      const moonY = winY + winH * 0.27;
      const moonSize = Math.min(winW, winH) * 0.78;
      ctx.drawImage(moonSprite, moonX - moonSize / 2, moonY - moonSize / 2, moonSize, moonSize);

      /* Slow drifting translucent night haze / clouds across moon */
      let moonVeil = 0;
      for (const cl of clouds) {
        const cxNorm = ((cl.x + t * cl.speed) % 1.65) - 0.32;
        const cx = winX + cxNorm * winW;
        const cy = winY + cl.y * winH;
        const rx = cl.rx * winW;
        const ry = cl.ry * winH;
        const cg = ctx.createRadialGradient(cx, cy, 4, cx, cy, rx);
        cg.addColorStop(0, `rgba(40, 56, 60, ${cl.alpha})`);
        cg.addColorStop(0.6, `rgba(26, 36, 42, ${cl.alpha * 0.5})`);
        cg.addColorStop(1, 'rgba(20, 28, 34, 0)');
        ctx.fillStyle = cg;
        ctx.beginPath();
        ctx.ellipse(cx, cy, rx, ry, 0, 0, Math.PI * 2);
        ctx.fill();

        const dist = Math.hypot((cx - moonX) / rx, (cy - moonY) / (ry * 1.4));
        if (dist < 1) moonVeil += (1 - dist) * cl.alpha;
      }

      /* Faint bare tree twigs in bottom-right corner outside glass */
      const swayTwig = wind.sway * 3.2;
      ctx.save();
      ctx.strokeStyle = 'rgba(13, 17, 20, 0.72)';
      ctx.lineCap = 'round';
      ctx.lineWidth = 2.1;
      ctx.beginPath();
      ctx.moveTo(winX + winW + 8, winY + winH * 0.74);
      ctx.quadraticCurveTo(winX + winW * 0.72, winY + winH * 0.66, winX + winW * 0.48 + swayTwig, winY + winH * 0.57 - swayTwig * 0.25);
      ctx.stroke();

      ctx.lineWidth = 1.25;
      ctx.beginPath();
      ctx.moveTo(winX + winW * 0.76, winY + winH * 0.68);
      ctx.quadraticCurveTo(winX + winW * 0.7 + swayTwig * 0.4, winY + winH * 0.55, winX + winW * 0.64 + swayTwig * 0.8, winY + winH * 0.46);
      ctx.moveTo(winX + winW * 0.62, winY + winH * 0.62);
      ctx.quadraticCurveTo(winX + winW * 0.56 + swayTwig * 0.5, winY + winH * 0.66, winX + winW * 0.44 + swayTwig * 0.9, winY + winH * 0.69);
      ctx.stroke();
      ctx.restore();

      /* Misty glass sheen */
      const glassSheen = ctx.createLinearGradient(winX, winY, winX + winW, winY + winH);
      glassSheen.addColorStop(0, 'rgba(195, 212, 204, 0.08)');
      glassSheen.addColorStop(0.5, 'rgba(120, 142, 144, 0.02)');
      glassSheen.addColorStop(1, 'rgba(18, 22, 28, 0.14)');
      ctx.fillStyle = glassSheen;
      ctx.fillRect(winX, winY, winW, winH);

      /* Wooden mullions (2 cols × 3 rows for tall poetic casement) */
      ctx.fillStyle = '#191115';
      const mullW = Math.max(5, winW * 0.032);
      ctx.fillRect(winX + winW * 0.5 - mullW * 0.5, winY, mullW, winH);
      ctx.fillRect(winX, winY + winH * 0.44 - mullW * 0.5, winW, mullW);
      ctx.fillRect(winX, winY + winH * 0.74 - mullW * 0.5, winW, mullW * 0.85);

      /* Delicate moonlit rim on inner mullion edges */
      ctx.fillStyle = 'rgba(204, 216, 208, 0.2)';
      ctx.fillRect(winX + winW * 0.5 - mullW * 0.5, winY, 1.1, winH);
      ctx.fillRect(winX, winY + winH * 0.44 + mullW * 0.35, winW, 1.0);
      ctx.restore();

      /* Deep outer window frame & sill */
      const framePad = Math.max(8, winW * 0.045);
      ctx.fillStyle = '#171014';
      ctx.fillRect(winX - framePad, winY - framePad, winW + framePad * 2, framePad);
      ctx.fillRect(winX - framePad, winY, framePad, winH);
      ctx.fillRect(winX + winW, winY, framePad, winH);
      /* Projecting windowsill */
      ctx.fillStyle = '#201619';
      ctx.fillRect(winX - framePad * 1.55, winY + winH, winW + framePad * 3.1, framePad * 1.15);
      ctx.fillStyle = 'rgba(196, 208, 200, 0.16)';
      ctx.fillRect(winX - framePad * 1.45, winY + winH, winW + framePad * 2.9, 1.5);
      inkPolyline(ctx, [
        [winX - framePad, winY - framePad],
        [winX + winW + framePad, winY - framePad],
        [winX + winW + framePad, winY + winH],
        [winX - framePad, winY + winH]
      ], { color: '#0d080b', width: 1.5, alpha: 0.9, jitter: 0.7, seed: 4100, closed: true, echo: false });

      /* Curtain rod with understated wrought finials */
      const rodY = winY - framePad * 1.45;
      const rodL = winX - framePad * 2.6;
      const rodR = winX + winW + framePad * 2.6;
      ctx.strokeStyle = '#140e12';
      ctx.lineWidth = Math.max(2.6, 3.2 * L.s);
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(rodL, rodY);
      ctx.lineTo(rodR, rodY);
      ctx.stroke();
      ctx.strokeStyle = 'rgba(198, 204, 194, 0.22)';
      ctx.lineWidth = 0.9;
      ctx.beginPath();
      ctx.moveTo(rodL + 2, rodY - 1);
      ctx.lineTo(rodR - 2, rodY - 1);
      ctx.stroke();
      ctx.fillStyle = '#1b1316';
      ctx.beginPath();
      ctx.arc(rodL - 2, rodY, 3.5 * L.s, 0, Math.PI * 2);
      ctx.arc(rodR + 2, rodY, 3.5 * L.s, 0, Math.PI * 2);
      ctx.fill();

      return { moonPower: clamp(1 - moonVeil * 0.72, 0.55, 1), rodY, rodL, rodR };
    };

    /* Soft diagonal volumetric moonlight shaft falling onto the table & rose */
    const drawMoonlightShaft = (moonPower, wind) => {
      const { winX, winY, winW, winH, tableBackY } = L;
      const swayShift = wind.gust * 14 * L.s;
      const x1 = winX + winW * 0.08;
      const x2 = winX + winW * 0.94;
      const bx1 = x1 + winW * 0.32 + swayShift * 0.4;
      const bx2 = Math.min(W * 0.85, x2 + winW * 1.65 + swayShift);
      const beamBottom = Math.min(H * 0.94, tableBackY + H * 0.32);

      /* Soft feathered volumetric moonlight cone (no sharp polygon edges) */
      const cxBeam = (x1 + x2) * 0.5 + winW * 0.52 + swayShift * 0.55;
      const cyBeam = (winY + beamBottom) * 0.52;
      const rxBeam = winW * 1.45;
      const ryBeam = (beamBottom - winY) * 0.68;

      ctx.save();
      ctx.save();
      ctx.translate(cxBeam, cyBeam);
      ctx.rotate(-0.46);
      const beamGrad = ctx.createRadialGradient(0, -ryBeam * 0.25, winW * 0.12, 0, 0, Math.max(rxBeam, ryBeam));
      beamGrad.addColorStop(0, `rgba(200, 216, 208, ${0.15 * moonPower})`);
      beamGrad.addColorStop(0.42, `rgba(166, 186, 184, ${0.072 * moonPower})`);
      beamGrad.addColorStop(0.76, `rgba(128, 148, 154, ${0.02 * moonPower})`);
      beamGrad.addColorStop(1, 'rgba(110, 130, 138, 0)');
      ctx.fillStyle = beamGrad;
      ctx.beginPath();
      ctx.ellipse(0, 0, rxBeam * 0.85, ryBeam * 1.15, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();

      /* Soft cool pool resting seamlessly on the wooden table */
      const pool = ctx.createRadialGradient(
        winX + winW * 0.88 + swayShift * 0.3, tableBackY + (H - tableBackY) * 0.32, 12,
        winX + winW * 1.0, tableBackY + (H - tableBackY) * 0.36, winW * 1.65
      );
      pool.addColorStop(0, `rgba(186, 206, 202, ${0.16 * moonPower})`);
      pool.addColorStop(0.5, `rgba(142, 162, 168, ${0.068 * moonPower})`);
      pool.addColorStop(1, 'rgba(100, 120, 128, 0)');
      ctx.fillStyle = pool;
      ctx.fillRect(0, tableBackY - 12, W, H - tableBackY + 12);
      ctx.restore();
    };

    /* Thin translucent white window curtains billowing gracefully in wind */
    const drawSheerCurtains = (t, wind, rodY, moonPower) => {
      const { winX, winW, winH } = L;
      const curH = winH * 1.18;

      const drawPanel = (side) => {
        /* side = -1 (left panel) or +1 (right panel) */
        const topInner = side === -1 ? winX + winW * 0.25 : winX + winW * 0.75;
        const topOuter = side === -1 ? winX - winW * 0.14 : winX + winW * 1.14;
        const rows = 20;

        /* Multi-layered sheer strips for authentic gossamer depth */
        for (let layer = 0; layer < 2; layer++) {
          const innerEdge = [];
          const outerEdge = [];
          const foldOffset = layer === 0 ? 0 : side * winW * 0.055;
          const baseAlpha = layer === 0 ? 0.31 : 0.21;

          for (let r = 0; r <= rows; r++) {
            const v = r / rows;
            const y = rodY + v * curH;
            /* Wind lags smoothly down the hanging fabric */
            const lag = v * 1.35;
            const billowBase = Math.sin(t * 0.85 - lag + (side === 1 ? 0.45 : 0)) * (6 + wind.gust * 14);
            const flutter = Math.sin(t * 2.15 - v * 4.2 + layer) * (1.8 + wind.gust * 4.2);
            /* Both panels blow softly inward & rightward as draft sweeps in from window */
            const draftPush = (side === 1 ? 1.18 : 0.42) * wind.gust * winW * 0.27 * Math.pow(v, 1.32);
            const drape = Math.sin(v * Math.PI * 1.05) * winW * (side === 1 ? 0.06 : -0.02);

            const xIn = topInner + foldOffset + draftPush * 0.75 + (billowBase + flutter) * 0.72 * Math.pow(v, 0.9) + drape;
            const xOut = topOuter + foldOffset * 0.35 + draftPush * 1.05 + (billowBase * 0.9 + flutter * 1.1) * Math.pow(v, 1.1) + drape * 1.45;
            innerEdge.push([xIn, y]);
            outerEdge.push([xOut, y]);
          }

          ctx.save();
          ctx.beginPath();
          ctx.moveTo(innerEdge[0][0], innerEdge[0][1]);
          for (let i = 1; i < innerEdge.length; i++) ctx.lineTo(innerEdge[i][0], innerEdge[i][1]);
          /* Soft organically undulating bottom curtain hem */
          const hemSegs = 6;
          for (let h = 1; h < hemSegs; h++) {
            const hf = h / hemSegs;
            const hx = lerp(innerEdge[rows][0], outerEdge[rows][0], hf);
            const hy = innerEdge[rows][1] + Math.sin(hf * Math.PI * 2 + t * 0.8 + side) * (3.5 + wind.gust * 4.5);
            ctx.lineTo(hx, hy);
          }
          for (let i = outerEdge.length - 1; i >= 0; i--) ctx.lineTo(outerEdge[i][0], outerEdge[i][1]);
          ctx.closePath();

          /* Soft backlit ivory-white gradient fading into dusty plum in folds */
          const xMin = side === -1 ? topOuter : topInner;
          const xMax = side === -1 ? topInner + winW * 0.25 : topOuter + winW * 0.3;
          const cg = ctx.createLinearGradient(xMin, rodY, xMax, rodY + curH * 0.65);
          if (side === -1) {
            cg.addColorStop(0, `rgba(176, 168, 178, ${baseAlpha * 0.55})`);
            cg.addColorStop(0.58, `rgba(222, 224, 218, ${baseAlpha * (0.85 + moonPower * 0.3)})`);
            cg.addColorStop(1, `rgba(244, 240, 232, ${baseAlpha * (1.05 + moonPower * 0.32)})`);
          } else {
            cg.addColorStop(0, `rgba(244, 240, 232, ${baseAlpha * (1.08 + moonPower * 0.32)})`);
            cg.addColorStop(0.45, `rgba(224, 220, 214, ${baseAlpha * (0.82 + moonPower * 0.22)})`);
            cg.addColorStop(1, `rgba(168, 152, 166, ${baseAlpha * 0.45})`);
          }
          ctx.fillStyle = cg;
          ctx.fill();

          /* Soft vertical pleat crease highlights inside each sheer panel */
          ctx.clip();
          const pleats = layer === 0 ? 4 : 3;
          for (let p = 1; p <= pleats; p++) {
            const pf = p / (pleats + 1);
            ctx.beginPath();
            for (let r = 0; r <= rows; r++) {
              const px = lerp(innerEdge[r][0], outerEdge[r][0], pf) + Math.sin(r * 0.45 + t * 0.9 + p) * 2.5;
              const py = innerEdge[r][1];
              if (r === 0) ctx.moveTo(px, py);
              else ctx.lineTo(px, py);
            }
            ctx.strokeStyle = p % 2 === 0
              ? `rgba(248, 244, 236, ${0.18 * moonPower})`
              : 'rgba(66, 54, 74, 0.22)';
            ctx.lineWidth = Math.max(2, winW * 0.038);
            ctx.stroke();
          }
          ctx.restore();

          /* Delicate hand-inked hem edge on front veil */
          if (layer === 0) {
            ctx.save();
            ctx.beginPath();
            ctx.moveTo(innerEdge[0][0], innerEdge[0][1]);
            for (let i = 1; i < innerEdge.length; i++) ctx.lineTo(innerEdge[i][0], innerEdge[i][1]);
            ctx.strokeStyle = `rgba(244, 240, 232, ${0.34 * moonPower})`;
            ctx.lineWidth = 1.2;
            ctx.stroke();
            ctx.strokeStyle = 'rgba(32, 22, 34, 0.24)';
            ctx.lineWidth = 0.8;
            ctx.stroke();
            ctx.restore();
          }
        }
      };

      drawPanel(-1);
      drawPanel(1);
    };

    /* Dynamic moving shadows cast across the table opposite the flickering candle */
    const drawDynamicShadows = (wind, candleTipX) => {
      const { s, vaseX, vaseY, baseR, pagesX, pagesY } = L;
      const dxFactor = (candleTipX - L.candleX) * 1.45;
      const stretch = 1 + wind.gust * 0.09;

      ctx.save();
      /* Vase + rose long soft shadow sliding leftward across the table */
      const vg = ctx.createRadialGradient(
        vaseX - 58 * s + dxFactor, vaseY + 12 * s, 10 * s,
        vaseX - 88 * s + dxFactor * 1.2, vaseY + 14 * s, baseR * 2.55 * stretch
      );
      vg.addColorStop(0, 'rgba(9, 5, 11, 0.62)');
      vg.addColorStop(0.55, 'rgba(11, 7, 14, 0.26)');
      vg.addColorStop(1, 'rgba(11, 7, 14, 0)');
      ctx.fillStyle = vg;
      ctx.beginPath();
      ctx.ellipse(vaseX - 76 * s + dxFactor, vaseY + 12 * s, baseR * 2.4 * stretch, 18 * s, 0.08, 0, Math.PI * 2);
      ctx.fill();

      /* Soft ambient contact shadow directly underneath glass flask */
      ctx.fillStyle = 'rgba(8, 5, 9, 0.56)';
      ctx.beginPath();
      ctx.ellipse(vaseX, vaseY + 2 * s, baseR * 1.06, 13 * s, 0, 0, Math.PI * 2);
      ctx.fill();

      /* Soft feathered moving shadow directly underneath the angled pages & inkwell */
      const pgSh = ctx.createRadialGradient(
        pagesX - 10 * s + dxFactor * 0.45, pagesY + 12 * s, 12 * s,
        pagesX - 14 * s + dxFactor * 0.55, pagesY + 14 * s, 108 * s
      );
      pgSh.addColorStop(0, 'rgba(8, 5, 10, 0.52)');
      pgSh.addColorStop(0.62, 'rgba(9, 6, 12, 0.2)');
      pgSh.addColorStop(1, 'rgba(9, 6, 12, 0)');
      ctx.fillStyle = pgSh;
      ctx.beginPath();
      ctx.ellipse(pagesX - 6 * s + dxFactor * 0.45, pagesY + 14 * s, 102 * s, 30 * s, -0.05, 0, Math.PI * 2);
      ctx.fill();

      const ikSh = ctx.createRadialGradient(
        pagesX + 108 * s + dxFactor * 0.7, pagesY - 6 * s, 3 * s,
        pagesX + 104 * s + dxFactor * 0.8, pagesY - 5 * s, 32 * s
      );
      ikSh.addColorStop(0, 'rgba(8, 5, 10, 0.56)');
      ikSh.addColorStop(1, 'rgba(8, 5, 10, 0)');
      ctx.fillStyle = ikSh;
      ctx.beginPath();
      ctx.ellipse(pagesX + 106 * s + dxFactor * 0.75, pagesY - 5 * s, 32 * s, 10 * s, 0.05, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    };

    /* Aged parchment pages, fluttering corner, dark-glass inkwell, and dip pen/quill */
    const drawDeskItems = (t, wind) => {
      const { pagesX: px, pagesY: py, s } = L;

      /* Subtle fluttering lift on top sheet's upper-left corner */
      const lift = (2.5 + wind.gust * 9.5 + Math.sin(t * 2.6) * wind.gust * 2.2) * s;

      const drawSheet = (ox, oy, rot, w, h, seed, isTop) => {
        ctx.save();
        ctx.translate(px + ox * s, py + oy * s);
        ctx.rotate(rot);
        /* Perspective foreshortening: flatter depth */
        const hw = w * s * 0.5;
        const hh = h * s * 0.5;
        const skew = 22 * s;
        const cornerLift = isTop ? lift : 0;

        const pts = [
          [-hw + skew, -hh - cornerLift * 0.65],
          [hw + skew, -hh - cornerLift * 0.12],
          [hw - skew, hh],
          [-hw - skew, hh - cornerLift * 0.18]
        ];

        ctx.beginPath();
        ctx.moveTo(pts[0][0], pts[0][1]);
        ctx.quadraticCurveTo(
          (pts[0][0] + pts[1][0]) * 0.5,
          (pts[0][1] + pts[1][1]) * 0.5 - cornerLift * 0.18,
          pts[1][0], pts[1][1]
        );
        ctx.lineTo(pts[2][0], pts[2][1]);
        ctx.lineTo(pts[3][0], pts[3][1]);
        ctx.closePath();

        const pg = ctx.createLinearGradient(-hw, -hh, hw, hh);
        if (isTop) {
          pg.addColorStop(0, '#cfc3ae');
          pg.addColorStop(0.35, '#ddd0b9');
          pg.addColorStop(0.8, '#cbb99b');
          pg.addColorStop(1, '#a99377');
        } else {
          pg.addColorStop(0, '#b5a68e');
          pg.addColorStop(1, '#8c7a64');
        }
        ctx.fillStyle = pg;
        ctx.fill();

        if (isTop) {
          ctx.save();
          ctx.clip();
          /* Soft crease fold line echoing 3.44.46 PM.jpeg parchment */
          ctx.strokeStyle = 'rgba(112, 92, 68, 0.25)';
          ctx.lineWidth = 1.1;
          ctx.beginPath();
          ctx.moveTo(-hw * 0.9, -hh * 0.08);
          ctx.quadraticCurveTo(0, 2 * s, hw * 0.95, hh * 0.08);
          ctx.stroke();

          /* Faint unfinished sepia ink lines of writing */
          ctx.strokeStyle = 'rgba(54, 40, 32, 0.42)';
          ctx.lineWidth = Math.max(0.75, 0.9 * s);
          const rng = makeRng(seed + 90);
          for (let li = 0; li < 4; li++) {
            const ly = (-hh * 0.56 + li * hh * 0.34) - cornerLift * (0.28 - li * 0.06);
            const lx0 = -hw * 0.54 + skew * (0.45 - li * 0.22);
            const lineW = (0.42 + rng() * 0.48) * w * s;
            ctx.beginPath();
            ctx.moveTo(lx0, ly);
            const segs = 12;
            for (let k = 1; k <= segs; k++) {
              ctx.lineTo(lx0 + (k / segs) * lineW, ly + (rng() - 0.5) * 2.4 * s);
            }
            ctx.stroke();
          }

          /* Tiny stray sepia ink drop near corner */
          ctx.fillStyle = 'rgba(42, 30, 26, 0.36)';
          ctx.beginPath();
          ctx.arc(hw * 0.42, hh * 0.42, 2.2 * s, 0, Math.PI * 2);
          ctx.arc(hw * 0.48, hh * 0.35, 1.0 * s, 0, Math.PI * 2);
          ctx.fill();
          ctx.restore();
        }

        inkPolyline(ctx, pts, { color: '#2b2019', width: 1.05, alpha: 0.72, jitter: 0.7, seed, closed: true, echo: false });
        ctx.restore();
      };

      /* Small stack of 3 weathered parchment sheets */
      drawSheet(-12, 10, -0.09, 148, 72, 811, false);
      drawSheet(10, 5, 0.08, 144, 70, 822, false);
      drawSheet(0, -1, -0.04, 150, 74, 833, true);

      /* Faceted dark-glass inkwell right-above pages */
      const ix = px + 114 * s;
      const iy = py - 8 * s;
      ctx.save();
      ctx.translate(ix, iy);
      const bottle = [
        [-14 * s, 10 * s], [-16 * s, -6 * s], [-7 * s, -15 * s],
        [7 * s, -15 * s], [16 * s, -6 * s], [14 * s, 10 * s]
      ];
      ctx.beginPath();
      ctx.moveTo(bottle[0][0], bottle[0][1]);
      for (let i = 1; i < bottle.length; i++) ctx.lineTo(bottle[i][0], bottle[i][1]);
      ctx.closePath();
      const ig = ctx.createLinearGradient(-16 * s, -14 * s, 16 * s, 10 * s);
      ig.addColorStop(0, '#333b42');
      ig.addColorStop(0.42, '#17151b');
      ig.addColorStop(0.85, '#120e12');
      ig.addColorStop(1, '#4b311e');
      ctx.fillStyle = ig;
      ctx.fill();

      /* Bottle neck & rim catching moon & candle */
      ctx.fillStyle = '#181417';
      ctx.fillRect(-7.5 * s, -22 * s, 15 * s, 8 * s);
      ctx.fillStyle = '#0c090c';
      ctx.beginPath();
      ctx.ellipse(0, -22 * s, 8 * s, 3 * s, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = 'rgba(202, 214, 212, 0.35)';
      ctx.lineWidth = 1.1;
      ctx.beginPath();
      ctx.ellipse(0, -22 * s, 7.6 * s, 2.7 * s, 0, Math.PI * 0.9, Math.PI * 1.9);
      ctx.stroke();

      /* Tiny wet glints */
      ctx.fillStyle = 'rgba(210, 224, 220, 0.52)';
      ctx.beginPath();
      ctx.ellipse(-9 * s, -3 * s, 2.2 * s, 5.2 * s, -0.2, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = `rgba(255, 190, 106, ${0.42 * wind.flicker})`;
      ctx.beginPath();
      ctx.ellipse(9.5 * s, -2 * s, 1.8 * s, 4.5 * s, 0.15, 0, Math.PI * 2);
      ctx.fill();

      inkPolyline(ctx, bottle, { color: '#0d090a', width: 1.25, alpha: 0.9, jitter: 0.45, seed: 845, closed: true, echo: false });
      ctx.restore();

      /* Vintage wooden dip pen / feathered quill resting beside pages (Sketch 2) */
      ctx.save();
      ctx.translate(px + 84 * s, py + 24 * s);
      ctx.rotate(-0.62);

      /* Delicate soft cream-sepia feather vane at back end */
      const feather = [
        [28 * s, -1.5 * s], [46 * s, -8 * s], [72 * s, -9 * s],
        [92 * s, -3 * s], [98 * s, 0], [88 * s, 5 * s],
        [62 * s, 8 * s], [34 * s, 4.5 * s]
      ];
      ctx.beginPath();
      ctx.moveTo(feather[0][0], feather[0][1]);
      for (let i = 1; i < feather.length; i++) ctx.lineTo(feather[i][0], feather[i][1]);
      ctx.closePath();
      const fg = ctx.createLinearGradient(28 * s, -8 * s, 98 * s, 6 * s);
      fg.addColorStop(0, '#cfc1aa');
      fg.addColorStop(0.5, '#e6dac4');
      fg.addColorStop(1, '#b59f87');
      ctx.fillStyle = fg;
      ctx.fill();
      /* Subtle feather notch */
      ctx.strokeStyle = 'rgba(72, 54, 42, 0.32)';
      ctx.lineWidth = 0.7;
      for (let i = 0; i < 6; i++) {
        const fx = (38 + i * 9) * s;
        ctx.beginPath();
        ctx.moveTo(fx, 0);
        ctx.lineTo(fx + 5 * s, -7.2 * s);
        ctx.moveTo(fx, 0);
        ctx.lineTo(fx + 4 * s, 6.2 * s);
        ctx.stroke();
      }

      /* Nib holder shaft */
      ctx.strokeStyle = '#362318';
      ctx.lineWidth = 3.2 * s;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(-18 * s, 0);
      ctx.lineTo(92 * s, 0);
      ctx.stroke();

      /* Steel dip nib glinting softly */
      ctx.fillStyle = '#9aa1a4';
      ctx.beginPath();
      ctx.moveTo(-16 * s, -2.1 * s);
      ctx.lineTo(-34 * s, 0);
      ctx.lineTo(-16 * s, 2.1 * s);
      ctx.closePath();
      ctx.fill();
      ctx.strokeStyle = '#1d1816';
      ctx.lineWidth = 0.8;
      ctx.stroke();
      ctx.restore();
    };

    /* The white rose stem, leaves, swaying gracefully at the vase mouth */
    const drawRose = (t, wind, candleFlicker) => {
      const { s, vaseX, vaseY, mouthY, vaseH } = L;
      const swayRad = (-0.018 + wind.sway * 0.028 + Math.sin(t * 0.9) * 0.008) * (CALM ? 0.2 : 1);

      /* --- Submerged refracted stem inside the water --- */
      ctx.save();
      ctx.strokeStyle = 'rgba(26, 36, 24, 0.78)';
      ctx.lineWidth = Math.max(2.6, 3.6 * s);
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(vaseX + 2 * s, mouthY + 4 * s);
      ctx.quadraticCurveTo(vaseX + 9 * s, mouthY + vaseH * 0.44, vaseX + 14 * s, vaseY - vaseH * 0.4);
      ctx.stroke();
      /* Refracted slight offset segment underwater */
      ctx.strokeStyle = 'rgba(22, 34, 24, 0.68)';
      ctx.lineWidth = Math.max(2.8, 3.9 * s);
      ctx.beginPath();
      ctx.moveTo(vaseX + 17 * s, vaseY - vaseH * 0.39);
      ctx.quadraticCurveTo(vaseX + 22 * s, vaseY - vaseH * 0.2, vaseX + 25 * s, vaseY - 12 * s);
      ctx.stroke();
      ctx.restore();

      /* --- Above-water swaying stem, thorns, serrated leaves & lush white bloom --- */
      ctx.save();
      ctx.translate(vaseX + 1 * s, mouthY + 2 * s);
      ctx.rotate(swayRad);

      const topX = L.roseHeadRelX;
      const topY = L.roseHeadRelY;

      /* Curved woody olive-charcoal stem */
      const stemPts = sampleCubic([0, 0], [-4 * s, -34 * s], [-14 * s, -70 * s], [topX, topY + 20 * s], 14);
      ctx.save();
      ctx.lineCap = 'round';
      ctx.strokeStyle = '#2d3925';
      ctx.lineWidth = 4.4 * s;
      ctx.beginPath();
      ctx.moveTo(stemPts[0][0], stemPts[0][1]);
      for (let i = 1; i < stemPts.length; i++) ctx.lineTo(stemPts[i][0], stemPts[i][1]);
      ctx.stroke();

      /* Highlighted moonlit side of stem */
      ctx.strokeStyle = 'rgba(130, 148, 114, 0.42)';
      ctx.lineWidth = 1.4 * s;
      ctx.beginPath();
      ctx.moveTo(stemPts[0][0] - 1.5 * s, stemPts[0][1]);
      for (let i = 1; i < stemPts.length; i++) ctx.lineTo(stemPts[i][0] - 1.5 * s, stemPts[i][1]);
      ctx.stroke();
      ctx.restore();
      inkPolyline(ctx, stemPts, { color: '#14120e', width: 1.2 * s, alpha: 0.9, jitter: 0.35, seed: 901, echo: false });

      /* Small delicate thorns matching 4.09.21 PM(1).jpeg */
      const drawThorn = (x, y, side) => {
        ctx.fillStyle = '#222b1d';
        ctx.beginPath();
        ctx.moveTo(x, y - 3 * s);
        ctx.lineTo(x + side * 7 * s, y + 1 * s);
        ctx.lineTo(x, y + 4 * s);
        ctx.closePath();
        ctx.fill();
      };
      drawThorn(-3 * s, -22 * s, -1);
      drawThorn(-9 * s, -54 * s, 1);

      /* Compound serrated rose leaves fanning gracefully left & right */
      ctx.save();
      ctx.translate(-3 * s, -24 * s);
      ctx.rotate(-2.45 + Math.sin(t * 1.1) * 0.025);
      drawRoseLeaf(ctx, 56 * s, 19 * s, 5 * s, 'dark', 910);
      ctx.restore();

      ctx.save();
      ctx.translate(-1 * s, -16 * s);
      ctx.rotate(-0.62 - Math.sin(t * 1.05 + 0.7) * 0.025);
      drawRoseLeaf(ctx, 52 * s, 18 * s, -5 * s, 'lit', 920);
      ctx.restore();

      ctx.save();
      ctx.translate(-9 * s, -54 * s);
      ctx.rotate(-2.78 + Math.sin(t * 0.95 + 1.4) * 0.02);
      drawRoseLeaf(ctx, 40 * s, 14 * s, 4 * s, 'dark', 930);
      ctx.restore();

      ctx.save();
      ctx.translate(-8 * s, -58 * s);
      ctx.rotate(-0.34);
      drawRoseLeaf(ctx, 44 * s, 15 * s, -3 * s, 'lit', 940);
      ctx.restore();

      /* Lush pre-baked ink-and-watercolor white rose bloom head */
      const bloomSize = 146 * s;
      ctx.drawImage(
        roseBloomSprite,
        topX - bloomSize * 0.5,
        topY - bloomSize * 0.54,
        bloomSize,
        bloomSize
      );

      /* Dynamic warm candlelight rim kiss across right side of white petals */
      ctx.save();
      const cg = ctx.createRadialGradient(topX + 32 * s, topY + 2 * s, 4 * s, topX + 20 * s, topY + 2 * s, bloomSize * 0.52);
      cg.addColorStop(0, `rgba(255, 192, 112, ${0.28 * candleFlicker})`);
      cg.addColorStop(0.55, `rgba(244, 156, 78, ${0.1 * candleFlicker})`);
      cg.addColorStop(1, 'rgba(244, 156, 78, 0)');
      ctx.globalCompositeOperation = 'screen';
      ctx.fillStyle = cg;
      ctx.beginPath();
      ctx.arc(topX + 18 * s, topY, bloomSize * 0.48, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();

      ctx.restore();
    };

    /* Conical apothecary glass flask vase (matching Sketches 1 & 2) */
    const drawGlassVase = (t, moonPower, candleFlicker) => {
      const { vaseX, vaseY, vaseH, neckR, baseR, s } = L;
      const mouthY = vaseY - vaseH;
      const shoulderY = mouthY + 28 * s;

      const buildFlaskPath = () => {
        ctx.beginPath();
        ctx.moveTo(vaseX - neckR, mouthY);
        ctx.lineTo(vaseX - neckR, shoulderY);
        ctx.lineTo(vaseX - baseR, vaseY - 12 * s);
        ctx.quadraticCurveTo(vaseX - baseR - 2 * s, vaseY, vaseX - baseR + 14 * s, vaseY + 1 * s);
        ctx.lineTo(vaseX + baseR - 14 * s, vaseY + 1 * s);
        ctx.quadraticCurveTo(vaseX + baseR + 2 * s, vaseY, vaseX + baseR, vaseY - 12 * s);
        ctx.lineTo(vaseX + neckR, shoulderY);
        ctx.lineTo(vaseX + neckR, mouthY);
        ctx.closePath();
      };

      /* Subtle caustic glow refracted onto wood directly under vase */
      ctx.save();
      const caustic = ctx.createRadialGradient(vaseX - 10 * s, vaseY + 6 * s, 2 * s, vaseX - 4 * s, vaseY + 6 * s, baseR * 0.9);
      caustic.addColorStop(0, `rgba(196, 212, 206, ${0.14 * moonPower})`);
      caustic.addColorStop(0.6, `rgba(246, 178, 96, ${0.08 * candleFlicker})`);
      caustic.addColorStop(1, 'rgba(0, 0, 0, 0)');
      ctx.fillStyle = caustic;
      ctx.beginPath();
      ctx.ellipse(vaseX, vaseY + 6 * s, baseR * 0.95, 11 * s, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();

      /* Translucent glass body tinted cool on left, faintly warm on right */
      ctx.save();
      buildFlaskPath();
      const gg = ctx.createLinearGradient(vaseX - baseR, mouthY, vaseX + baseR, vaseY);
      gg.addColorStop(0, `rgba(194, 212, 210, ${0.2 * moonPower})`);
      gg.addColorStop(0.32, 'rgba(138, 152, 160, 0.09)');
      gg.addColorStop(0.68, 'rgba(110, 96, 108, 0.08)');
      gg.addColorStop(1, `rgba(242, 174, 98, ${0.2 * candleFlicker})`);
      ctx.fillStyle = gg;
      ctx.fill();

      /* Water fill inside lower ~40% of flask */
      ctx.clip();
      const waterY = vaseY - vaseH * 0.39;
      const wg = ctx.createLinearGradient(vaseX, waterY, vaseX, vaseY);
      wg.addColorStop(0, `rgba(164, 188, 186, ${0.22 * moonPower})`);
      wg.addColorStop(0.6, 'rgba(84, 106, 108, 0.24)');
      wg.addColorStop(1, 'rgba(32, 42, 44, 0.38)');
      ctx.fillStyle = wg;
      ctx.fillRect(vaseX - baseR - 6, waterY, baseR * 2 + 12, vaseY - waterY + 8);

      /* Water elliptical meniscus with subtle wind shimmer */
      const ripple = Math.sin(t * 2.1) * 0.9 * s;
      const waterR = lerp(neckR, baseR, (waterY - shoulderY) / (vaseY - shoulderY));
      ctx.fillStyle = `rgba(218, 228, 222, ${0.24 * moonPower})`;
      ctx.beginPath();
      ctx.ellipse(vaseX, waterY + ripple * 0.4, waterR, 5.2 * s, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = 'rgba(232, 236, 228, 0.42)';
      ctx.lineWidth = 1.0;
      ctx.stroke();

      /* Tiny delicate air bubbles clinging to submerged stem */
      ctx.fillStyle = 'rgba(230, 238, 234, 0.48)';
      for (const [bx, by, br] of [[15, -34, 1.4], [21, -24, 1.1], [19, -46, 0.9], [24, -18, 1.3]]) {
        ctx.beginPath();
        ctx.arc(vaseX + bx * s, vaseY + by * s, br * s, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();

      /* Crisp left moonlight glass specular stripe */
      ctx.save();
      ctx.strokeStyle = `rgba(230, 238, 234, ${0.42 * moonPower})`;
      ctx.lineWidth = 2.6 * s;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(vaseX - neckR * 0.85, shoulderY + 6 * s);
      ctx.lineTo(vaseX - baseR * 0.84, vaseY - 14 * s);
      ctx.stroke();

      /* Warm flickering amber candle rim reflection along right slope */
      ctx.strokeStyle = `rgba(255, 188, 108, ${0.48 * candleFlicker})`;
      ctx.lineWidth = 2.4 * s;
      ctx.beginPath();
      ctx.moveTo(vaseX + neckR * 0.88, shoulderY + 8 * s);
      ctx.lineTo(vaseX + baseR * 0.84, vaseY - 15 * s);
      ctx.stroke();

      /* Hand-inked flanged glass rim & subtle collar ring echoing user's sketch */
      ctx.fillStyle = 'rgba(182, 166, 146, 0.16)';
      ctx.beginPath();
      ctx.ellipse(vaseX, mouthY + 2 * s, neckR + 2.8 * s, 4.4 * s, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = 'rgba(22, 16, 16, 0.72)';
      ctx.lineWidth = 1.25 * s;
      ctx.stroke();
      ctx.strokeStyle = `rgba(228, 232, 224, ${0.42 * moonPower})`;
      ctx.lineWidth = 0.9 * s;
      ctx.beginPath();
      ctx.ellipse(vaseX, mouthY + 2 * s, neckR + 1.8 * s, 3.8 * s, 0, Math.PI * 0.85, Math.PI * 1.9);
      ctx.stroke();

      /* Glass bottom curvature thickness */
      ctx.strokeStyle = 'rgba(220, 224, 218, 0.28)';
      ctx.lineWidth = 2.2 * s;
      ctx.beginPath();
      ctx.moveTo(vaseX - baseR + 14 * s, vaseY - 3 * s);
      ctx.quadraticCurveTo(vaseX, vaseY + 2 * s, vaseX + baseR - 14 * s, vaseY - 3 * s);
      ctx.stroke();
      ctx.restore();

      /* Subtle hand-inked outer flask contour */
      const flaskOutline = [
        [vaseX - neckR - 1 * s, mouthY + 2 * s],
        [vaseX - neckR, shoulderY],
        [vaseX - baseR, vaseY - 12 * s],
        [vaseX - baseR + 12 * s, vaseY + 1 * s],
        [vaseX + baseR - 12 * s, vaseY + 1 * s],
        [vaseX + baseR, vaseY - 12 * s],
        [vaseX + neckR, shoulderY],
        [vaseX + neckR + 1 * s, mouthY + 2 * s]
      ];
      inkPolyline(ctx, flaskOutline, { color: '#171213', width: 1.35 * s, alpha: 0.76, jitter: 0.42, seed: 990, echo: true });
    };

    /* Small melted tallow candle in a tarnished brass saucer */
    const drawCandleAndLight = (t, wind, dt) => {
      const { candleX: cx, candleY: cy, s } = L;
      const lean = (wind.gust * 0.42 + Math.sin(t * 5.2) * 0.08 + Math.sin(t * 8.9) * 0.05) * (CALM ? 0.15 : 1);
      const flameH = (26 + Math.sin(t * 6.4) * 2.2 - wind.gust * 4.5) * s;
      const tipX = cx - lean * 24 * s;
      const tipY = cy - 42 * s - flameH;

      /* Subtle warm atmospheric pool painted over wall, vase, rose, and wood */
      ctx.save();
      const pulseR = (L.portrait ? 310 : 520) * s * (0.94 + wind.flicker * 0.08);
      const glow = ctx.createRadialGradient(
        cx - lean * 12 * s, cy - 46 * s, 8 * s,
        cx - 88 * s - lean * 18 * s, cy - 36 * s, pulseR
      );
      glow.addColorStop(0, `rgba(255, 198, 112, ${0.32 * wind.flicker})`);
      glow.addColorStop(0.28, `rgba(232, 146, 68, ${0.17 * wind.flicker})`);
      glow.addColorStop(0.62, `rgba(148, 76, 48, ${0.075 * wind.flicker})`);
      glow.addColorStop(1, 'rgba(0, 0, 0, 0)');
      ctx.globalCompositeOperation = 'screen';
      ctx.fillStyle = glow;
      ctx.fillRect(0, 0, W, H);
      ctx.restore();

      /* Soft feathered contact shadow under brass chamberstick */
      const csh = ctx.createRadialGradient(cx, cy + 4 * s, 4 * s, cx, cy + 4 * s, 34 * s);
      csh.addColorStop(0, 'rgba(8, 5, 9, 0.62)');
      csh.addColorStop(1, 'rgba(8, 5, 9, 0)');
      ctx.fillStyle = csh;
      ctx.beginPath();
      ctx.ellipse(cx, cy + 4 * s, 34 * s, 11 * s, 0, 0, Math.PI * 2);
      ctx.fill();

      /* Tarnished dark brass saucer with little curved chamberstick finger loop */
      ctx.save();
      ctx.strokeStyle = `rgba(196, 146, 82, ${0.42 * wind.flicker})`;
      ctx.lineWidth = 2.4 * s;
      ctx.beginPath();
      ctx.arc(cx + 25 * s, cy - 2 * s, 6.2 * s, -Math.PI * 0.6, Math.PI * 0.72);
      ctx.stroke();

      ctx.fillStyle = '#332418';
      ctx.beginPath();
      ctx.ellipse(cx, cy, 24 * s, 8 * s, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = `rgba(224, 174, 102, ${0.46 * wind.flicker})`;
      ctx.lineWidth = 1.2 * s;
      ctx.stroke();

      /* Wax body with organic melted drips */
      const wg = ctx.createLinearGradient(cx - 10 * s, cy - 38 * s, cx + 10 * s, cy);
      wg.addColorStop(0, '#c2ad91');
      wg.addColorStop(0.42, '#eadec8');
      wg.addColorStop(1, '#947e66');
      ctx.fillStyle = wg;
      ctx.beginPath();
      ctx.moveTo(cx - 10 * s, cy);
      ctx.lineTo(cx - 9.5 * s, cy - 36 * s);
      ctx.quadraticCurveTo(cx, cy - 41 * s, cx + 9.5 * s, cy - 33 * s);
      ctx.lineTo(cx + 10 * s, cy);
      ctx.closePath();
      ctx.fill();

      /* Warm translucent wax collar near top of candle */
      const topGlow = ctx.createRadialGradient(cx, cy - 35 * s, 1, cx, cy - 33 * s, 14 * s);
      topGlow.addColorStop(0, `rgba(255, 206, 128, ${0.72 * wind.flicker})`);
      topGlow.addColorStop(1, 'rgba(255, 160, 72, 0)');
      ctx.fillStyle = topGlow;
      ctx.beginPath();
      ctx.arc(cx, cy - 33 * s, 14 * s, 0, Math.PI * 2);
      ctx.fill();

      /* Wax drips down side */
      ctx.strokeStyle = '#dfd1b8';
      ctx.lineWidth = 2.2 * s;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(cx - 5 * s, cy - 35 * s);
      ctx.lineTo(cx - 5 * s, cy - 18 * s);
      ctx.moveTo(cx + 4 * s, cy - 32 * s);
      ctx.lineTo(cx + 4 * s, cy - 22 * s);
      ctx.stroke();

      /* Wick */
      ctx.strokeStyle = '#1b1412';
      ctx.lineWidth = 1.4 * s;
      ctx.beginPath();
      ctx.moveTo(cx, cy - 35 * s);
      ctx.quadraticCurveTo(cx - lean * 2 * s, cy - 40 * s, cx - lean * 5 * s, cy - 42 * s);
      ctx.stroke();

      /* Flame outer halo */
      const fgHalo = ctx.createRadialGradient(cx - lean * 9 * s, cy - 52 * s, 1, cx - lean * 9 * s, cy - 52 * s, 32 * s);
      fgHalo.addColorStop(0, `rgba(255, 214, 134, ${0.6 * wind.flicker})`);
      fgHalo.addColorStop(0.5, `rgba(246, 146, 56, ${0.24 * wind.flicker})`);
      fgHalo.addColorStop(1, 'rgba(246, 120, 42, 0)');
      ctx.fillStyle = fgHalo;
      ctx.beginPath();
      ctx.arc(cx - lean * 9 * s, cy - 52 * s, 32 * s, 0, Math.PI * 2);
      ctx.fill();

      /* Teardrop flame bending softly with the wind */
      ctx.beginPath();
      ctx.moveTo(cx - lean * 4 * s, cy - 41 * s);
      ctx.bezierCurveTo(
        cx - 8 * s - lean * 8 * s, cy - 48 * s,
        cx - 6 * s - lean * 18 * s, cy - 56 * s,
        tipX, tipY
      );
      ctx.bezierCurveTo(
        cx + 6 * s - lean * 14 * s, cy - 56 * s,
        cx + 8 * s - lean * 6 * s, cy - 48 * s,
        cx - lean * 4 * s, cy - 41 * s
      );
      const flGrad = ctx.createLinearGradient(cx, cy - 41 * s, tipX, tipY);
      flGrad.addColorStop(0, '#4c6588');
      flGrad.addColorStop(0.18, '#f08b32');
      flGrad.addColorStop(0.62, '#ffd884');
      flGrad.addColorStop(1, '#fff8de');
      ctx.fillStyle = flGrad;
      ctx.fill();
      ctx.restore();

      /* Delicate wisp of smoke when a strong gust leans the flame */
      if (!CALM && wind.gust > 0.62 && Math.random() < dt * 4.5 && smoke.length < 18) {
        smoke.push({ x: tipX, y: tipY, vx: -6 - wind.gust * 10, vy: -18 - Math.random() * 8, r: 2.4 * s, life: 0, max: 2.1 + Math.random() * 1.1 });
      }
      ctx.save();
      for (let i = smoke.length - 1; i >= 0; i--) {
        const sm = smoke[i];
        sm.life += dt;
        if (sm.life >= sm.max) { smoke.splice(i, 1); continue; }
        sm.x += (sm.vx - wind.gust * 8 + Math.sin(t * 2 + i) * 6) * dt;
        sm.y += sm.vy * dt;
        sm.r += dt * 4.2 * s;
        const p = sm.life / sm.max;
        ctx.fillStyle = `rgba(196, 186, 182, ${(1 - p) * 0.14})`;
        ctx.beginPath();
        ctx.arc(sm.x, sm.y, sm.r, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();

      return tipX;
    };

    /* Gracefully falling & settling rose petals */
    const spawnPetal = (nowSec) => {
      const { s, vaseX, mouthY, roseHeadRelX, roseHeadRelY, vaseY, pagesX, pagesY } = L;
      const startX = vaseX + roseHeadRelX + (Math.random() - 0.5) * 44 * s;
      const startY = mouthY + roseHeadRelY + 26 * s + Math.random() * 16 * s;
      const nearPages = Math.random() < 0.34;
      const landX = nearPages
        ? pagesX + (Math.random() - 0.3) * 140 * s
        : vaseX + (Math.random() - 0.62) * 170 * s;
      const landY = nearPages
        ? pagesY + 24 * s + Math.random() * 54 * s
        : vaseY + 4 * s + Math.random() * 56 * s;

      petals.push({
        x: startX,
        y: startY,
        landY: Math.min(H - 36 * s, landY),
        landXBias: (landX - startX) / Math.max(120, landY - startY),
        vy: (22 + Math.random() * 12) * s,
        driftPhase: Math.random() * Math.PI * 2,
        driftAmp: (18 + Math.random() * 18) * s,
        roll: Math.random() * Math.PI * 2,
        rollSpeed: 1.05 + Math.random() * 0.75,
        rot: Math.random() * Math.PI * 2,
        rotSpeed: (Math.random() - 0.5) * 0.7,
        scale: (0.76 + Math.random() * 0.28) * s,
        variant: Math.random() < 0.5 ? 0 : 1,
        born: nowSec
      });
    };

    const drawPetals = (t, dt, wind) => {
      /* Pre-settled and newly landed petals resting quietly on the table */
      for (let i = settledPetals.length - 1; i >= 0; i--) {
        const sp = settledPetals[i];
        let a = sp.alpha;
        if (sp.fadeOutStart !== undefined) {
          a *= clamp(1 - (t - sp.fadeOutStart) / 6.0);
          if (a <= 0.01) { settledPetals.splice(i, 1); continue; }
        }
        drawRestingPetal(ctx, sp, a);
      }

      if (CALM) return;

      if (t >= nextPetalAt && petals.length < 3) {
        spawnPetal(t);
        nextPetalAt = t + 4.8 + Math.random() * 3.0;
      }

      for (let i = petals.length - 1; i >= 0; i--) {
        const p = petals[i];
        const age = t - p.born;
        const speedEase = easeOutCubic(clamp(age / 1.1));
        const dy = p.vy * speedEase * dt;
        const sway = Math.cos(t * 1.35 + p.driftPhase) * p.driftAmp * dt;
        const gustDrift = wind.gust * 11 * L.s * dt;
        p.x += sway + dy * p.landXBias * 0.55 + gustDrift * 0.3;
        p.y += dy;
        p.roll += p.rollSpeed * dt;
        p.rot += p.rotSpeed * dt;

        const distLeft = Math.max(0, p.landY - p.y);
        const closeness = clamp(1 - distLeft / (160 * L.s));

        /* Faint soft shadow approaching the wood surface */
        if (closeness > 0.1) {
          ctx.save();
          ctx.fillStyle = `rgba(10, 6, 12, ${closeness * 0.34})`;
          ctx.beginPath();
          ctx.ellipse(p.x - 4 * (1 - closeness), p.landY + 2, (9 + closeness * 4) * p.scale, (3 + closeness * 2) * p.scale, 0, 0, Math.PI * 2);
          ctx.fill();
          ctx.restore();
        }

        const faceCos = Math.cos(p.roll);
        const underside = faceCos < 0 ? 1 : 0;
        const tiltY = Math.max(0.24, Math.abs(faceCos));

        ctx.save();
        ctx.translate(p.x, p.y);
        ctx.rotate(p.rot);
        ctx.scale(p.scale, p.scale * tiltY);
        ctx.globalAlpha = clamp(age / 0.75) * 0.94;
        ctx.drawImage(petalSprites[p.variant][underside], -22, -22, 44, 44);
        ctx.restore();

        if (p.y >= p.landY) {
          settledPetals.push({
            x: p.x, y: p.landY, rot: p.rot * 0.4, scale: p.scale,
            flip: underside, v: p.variant, alpha: 0.9, born: t
          });
          petals.splice(i, 1);
          /* Keep the table poetic and uncluttered by fading the oldest extra petals */
          const activeSettled = settledPetals.filter((sp) => sp.fadeOutStart === undefined);
          if (activeSettled.length > 10) {
            activeSettled[0].fadeOutStart = t;
          }
        }
      }
    };

    /* Subtle drifting dust motes caught inside moonlight & candlelight */
    const drawDustMotes = (t, dt, wind, moonPower) => {
      const { winX, winW, tableBackY, candleX, candleY } = L;
      ctx.save();
      for (const d of dust) {
        if (!CALM) {
          d.x += (d.vx * 0.35 + wind.gust * 9) * dt;
          d.y += (d.vy * 0.25 + Math.sin(t * 0.65 + d.ph) * 4) * dt;
          if (d.x > W + 12) d.x = -10;
          if (d.y < -12) d.y = H * 0.86;
          if (d.y > H * 0.92) d.y = 8;
        }
        const inMoon = clamp(1 - Math.abs(d.x - (winX + winW * 0.85)) / (winW * 1.45)) * clamp(1 - Math.max(0, d.y - tableBackY - 120) / 220) * moonPower;
        const distC = Math.hypot(d.x - candleX, d.y - (candleY - 40 * L.s));
        const inCandle = clamp(1 - distC / (280 * L.s)) * wind.flicker;
        const vis = Math.max(inMoon * 0.72, inCandle * 0.9, 0.04);
        if (vis < 0.05) continue;

        ctx.fillStyle = inCandle > inMoon
          ? `rgba(255, 214, 152, ${vis * d.a})`
          : `rgba(220, 232, 224, ${vis * d.a})`;
        ctx.beginPath();
        ctx.arc(d.x, d.y, d.r, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
    };

    /* Paper/charcoal texture grain & melancholic vignette tying the painting together */
    const drawAtmosphereOverlay = () => {
      if (!grainPattern) grainPattern = ctx.createPattern(grainCanvas, 'repeat');
      ctx.save();
      ctx.globalAlpha = 0.62;
      ctx.fillStyle = grainPattern;
      ctx.fillRect(0, 0, W, H);
      ctx.restore();

      const vig = ctx.createRadialGradient(
        W * 0.54, H * 0.46, Math.min(W, H) * 0.24,
        W * 0.5, H * 0.5, Math.max(W, H) * 0.76
      );
      vig.addColorStop(0, 'rgba(0, 0, 0, 0)');
      vig.addColorStop(0.68, 'rgba(12, 7, 15, 0.28)');
      vig.addColorStop(1, 'rgba(5, 3, 8, 0.72)');
      ctx.fillStyle = vig;
      ctx.fillRect(0, 0, W, H);
    };

    /* ---------------- Resize & Animation Loop ---------------- */
    const resize = () => {
      if (!alive) return;
      const rect = root.getBoundingClientRect();
      W = Math.max(1, rect.width);
      H = Math.max(1, rect.height);
      cv.width = Math.round(W * DPR);
      cv.height = Math.round(H * DPR);
      cv.style.width = `${W}px`;
      cv.style.height = `${H}px`;
      L = computeLayout(W, H);
      wallLayer = bakeWall();
      tableLayer = bakeTable();
      initParticles();
    };

    const renderFrame = (now) => {
      if (!alive) return;
      const t = CALM ? 0 : (now - startTime) / 1000;
      const dt = Math.min(0.05, Math.max(0.001, (now - lastNow) / 1000));
      lastNow = now;
      const wind = getWind(t);

      ctx.setTransform(DPR, 0, 0, DPR, 0, 0);
      ctx.clearRect(0, 0, W, H);

      /* 1. Painterly plum wall */
      ctx.drawImage(wallLayer, 0, 0, W, H);

      /* 2. Window, misty Grimshaw sky, full moon, clouds & twigs */
      const { moonPower, rodY } = drawWindowAndSky(t, wind);

      /* 3. Wooden writing table */
      ctx.drawImage(tableLayer, 0, 0, W, H);

      /* 4. Diagonal moonlight shaft & cool table pool */
      drawMoonlightShaft(moonPower, wind);

      /* 5. Billowing sheer translucent white curtains */
      drawSheerCurtains(t, wind, rodY, moonPower);

      /* 6. Candle light glow, flame leaning with wind & dynamic shadow x-offset */
      const flameTipX = L.candleX - (wind.gust * 0.42 + Math.sin(t * 5.2) * 0.08) * 24 * L.s;
      drawDynamicShadows(wind, flameTipX);

      /* 7. Aged parchment pages, dark glass inkwell & feather dip pen */
      drawDeskItems(t, wind);

      /* 8. White rose (submerged stem + swaying leaves & sculpted bloom) + glass flask */
      drawRose(t, wind, wind.flicker);
      drawGlassVase(t, moonPower, wind.flicker);

      /* 9. Candle body, saucer, flame, smoke wisps & warm chiaroscuro wash */
      drawCandleAndLight(t, wind, dt);

      /* 10. Fallen & gracefully drifting ivory rose petals */
      drawPetals(t, dt, wind);

      /* 11. Floating dust motes in moonbeam & candle halo */
      drawDustMotes(t, dt, wind, moonPower);

      /* 12. Unified painterly paper grain & deep vignette */
      drawAtmosphereOverlay();

      if (!CALM) {
        rafId = requestAnimationFrame(renderFrame);
      }
    };

    const onResize = () => {
      clearTimeout(rzTimer);
      rzTimer = window.setTimeout(() => {
        resize();
        if (CALM) renderFrame(performance.now());
      }, 150);
    };

    window.addEventListener('resize', onResize);
    resize();
    startTime = lastNow = performance.now();
    renderFrame(startTime);

    return () => {
      alive = false;
      clearTimeout(rzTimer);
      if (rafId !== null) cancelAnimationFrame(rafId);
      window.removeEventListener('resize', onResize);
    };
  };

  window.registerHero({
    id: 'rose',
    name: 'The Rose',
    title: 'The Rose — idea-bits',
    info: 'Gemini Helium',
    mount
  });
})();
