(() => {
  /* The Rose is a painting, not a model. art.js holds its hand-cut layers. This file stirs them with one shared
     wind, lights them with a candle that is never drawn, and lets the petals fall. */
  const HERE = new URL('.', document.currentScript.src).href;
  const QUOTE = '“It is the time you have wasted for your rose that makes your rose so important.”';

  const clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v));
  const mix = (a, b, t) => a + (b - a) * t;
  const smooth = (a, b, v) => { const t = clamp((v - a) / (b - a)); return t * t * (3 - 2 * t); };
  const hash = (n) => { const s = Math.sin(n * 127.1 + 311.7) * 43758.5453; return s - Math.floor(s); };
  const noise = (t, k) => {
    const i = Math.floor(t), f = t - i, u = f * f * f * (f * (f * 6 - 15) + 10);
    return mix(hash(i + k * 57.31), hash(i + 1 + k * 57.31), u);
  };

  /* ---------------- The painting ---------------- */

  /* Where every layer sits, in painting units: x, y, width, height. */
  const RECT = {
    wall: [0, 0, 3300, 1240],
    sky: [134, 0, 448, 700],
    window: [0, 0, 860, 1180],
    curtain: [468, 0, 644, 1166],
    wood: [0, 1149, 1086, 387],
    desk: [260, 1020, 1120, 516],
    shadow: [1540, 1190, 504, 146],
    glass: [1984, 724, 380, 766],
    rest: [1796, 1258, 444, 172],
    rose: [1645, 305, 768, 640],
    loose: [1806, 652, 106, 130]
  };
  const MOUTH = [2168, 750];    // the stem bends from the mouth of the flask
  const NECK = [2006, 596];     // and the bloom nods on its neck
  const TABLE = 1151;           // back edge of the table

  /* Composes the same layers for the shape of the screen. Groups are [x, y, scale] from painting to scene units. */
  const compose = (aspect) => {
    if (aspect >= 1.12) {
      const h = aspect > 2.15 ? Math.max(1260, 3300 / aspect) : 1536;
      const w = h * aspect;
      const x = clamp((2720 - w) * 0.3, 0, 118), y = (1536 - h) * 0.4;
      const shift = clamp(x + w * 0.875 - 2340, -560, 260);
      return {
        view: [x, y, w, h],
        table: TABLE,
        candle: [x + w * 1.1, TABLE - 190],
        reach: [mix(1500, 1750, smooth(1.3, 2.2, aspect)), 1050],
        moon: [336, 198, 45.5],
        wall: [0, 0, 1],
        window: [0, 0, 1],
        wood: [0, 0, 1],
        desk: [0, 0, 1],
        rose: [shift, 0, 1],
        words: [
          { lines: 6, lead: 2.35, box: [1010, y + 100, 1668 + shift, y + 712], weight: 1.6 },
          { lines: 3, lead: 2.1, box: [880, y + 62, x + w - 90, 336], weight: 1 }
        ]
      };
    }
    const roomy = smooth(0.52, 0.72, aspect);
    const h = mix(2200, 1960, roomy), w = h * aspect, table = h - 405;
    const s = 0.98, win = mix(0.68, 0.8, roomy), axis = w * mix(0.7, 0.66, roomy);
    const top = table - 766 * s;
    return {
      view: [0, 0, w, h],
      table,
      candle: [w * 1.16, table - 190],
      reach: [mix(900, 1300, roomy), 1050],
      moon: [396, 408, 58],
      wall: [-900, -30, 1.5],
      window: [-100 * win, -170 * win, win],
      wood: [0, table - TABLE * 1.1, 1.1],
      desk: [axis - 330 - 1318 * 0.8, table - TABLE * 0.8, 0.8],
      rose: [axis - 2176 * s, table - TABLE * s, s],
      words: [
        { lines: 4, lead: 2.2, box: [w * 0.07, 981 * win + 36, w * 0.93, top - 34], weight: 1 },
        { lines: 6, lead: 2.35, box: [900 * win + 50, 96, w - 66, top - 44], weight: 1 }
      ]
    };
  };

  /* ---------------- Lettering ---------------- */

  /* Single pen strokes per letter: [width, stroke, stroke, …], each stroke x,y pairs in cap heights, y up. */
  const GLYPHS = {
    I: [0.13, [0.06, 0.74, 0.065, 0.36, 0.06, 0]],
    T: [0.72, [0, 1.17, 0.36, 1.16, 0.72, 1.1], [0.37, 1.15, 0.36, 0.55, 0.385, -0.04]],
    S: [0.66, [0.49, 0.86, 0.4, 0.92, 0.13, 0.85, 0.03, 0.7, 0.15, 0.55, 0.48, 0.42, 0.66, 0.27, 0.6, 0.11, 0.35, 0.02, 0.03, 0.07]],
    H: [0.79, [0.19, 1.03, 0.15, 0.48, 0.08, -0.11], [0.58, 0.97, 0.58, 0.42, 0.58, -0.06], [0, 0.48, 0.42, 0.53, 0.79, 0.535]],
    E: [1, [0.1, 0.97, 0.11, 0.5, 0.14, 0.02], [0, 0.95, 0.33, 0.99, 0.66, 1], [0.14, 0.51, 0.4, 0.525, 0.66, 0.535], [0.08, 0.05, 0.5, 0.07, 1, 0.14]],
    M: [0.97, [0.135, 1.05, 0.08, 0.52, 0, -0.02], [0.135, 1.03, 0.33, 0.68, 0.5, 0.47, 0.56, 0.44], [0.49, 0.47, 0.66, 0.8, 0.82, 1.02], [0.8, 1, 0.89, 0.45, 0.97, -0.14]],
    Y: [0.69, [0.01, 0.95, 0.2, 0.65, 0.4, 0.42], [0.69, 0.98, 0.53, 0.63, 0.4, 0.35, 0.325, 0]],
    O: [0.84, [0.7, 0.78, 0.6, 0.85, 0.42, 0.8, 0.2, 0.66, 0.05, 0.44, 0.02, 0.22, 0.12, 0.04, 0.33, -0.03, 0.58, 0.05, 0.77, 0.28, 0.84, 0.53, 0.77, 0.72, 0.6, 0.81, 0.52, 0.74]],
    U: [0.74, [0.04, 0.9, 0.01, 0.42, 0.12, 0.08, 0.3, -0.03, 0.5, 0.05, 0.68, 0.33, 0.73, 0.58, 0.68, 0.83, 0.52, 0.97]],
    A: [0.83, [0.42, 0.99, 0.225, 0.55, 0.01, 0], [0.41, 0.99, 0.61, 0.29, 0.825, -0.26], [0.2, 0.29, 0.48, 0.28, 0.72, 0.28]],
    V: [0.86, [0.02, 1, 0.25, 0.45, 0.475, -0.03], [0.86, 1.03, 0.67, 0.5, 0.475, -0.04]],
    W: [1.14, [0.02, 0.84, 0.15, 0.42, 0.28, -0.06], [0.28, -0.06, 0.39, 0.19, 0.5, 0.35], [0.5, 0.35, 0.62, 0.16, 0.73, 0], [0.73, 0, 0.92, 0.48, 1.135, 1]],
    D: [0.86, [0.17, 1.04, 0.16, 0.5, 0.18, -0.02], [0, 0.93, 0.24, 1, 0.55, 0.93, 0.8, 0.7, 0.84, 0.42, 0.68, 0.16, 0.42, 0.02, 0.1, 0.01]],
    F: [0.95, [0.03, 0.94, 0.1, 0.48, 0.14, -0.02], [0.01, 0.935, 0.45, 0.97, 0.95, 0.95], [0.1, 0.5, 0.39, 0.52, 0.72, 0.55]],
    R: [0.88, [0.22, 0.97, 0.25, 0.45, 0.27, -0.03], [0, 0.8, 0.22, 0.89, 0.52, 0.9, 0.8, 0.8, 0.88, 0.7, 0.8, 0.55, 0.52, 0.4, 0.12, 0.29], [0.36, 0.34, 0.62, 0.13, 0.88, -0.01]],
    K: [0.8, [0.07, 1, 0.06, 0.5, 0.09, -0.04], [0.7, 0.93, 0.42, 0.66, 0.12, 0.44], [0.26, 0.54, 0.5, 0.24, 0.8, -0.1]],
    P: [0.97, [0.21, 1.09, 0.2, 0.55, 0.195, -0.03], [0, 0.99, 0.2, 1.06, 0.45, 1.09, 0.75, 1.05, 0.94, 0.92, 0.97, 0.78, 0.85, 0.64, 0.6, 0.54, 0.27, 0.47]],
    N: [0.82, [0.045, 0.95, 0.045, 0.42, 0.065, -0.04], [0.09, 0.87, 0.4, 0.42, 0.71, 0.03], [0.82, 1.03, 0.77, 0.48, 0.72, -0.03]],
    '“': [0.3, [0.11, 1.2, 0.02, 1.07, 0.04, 0.95], [0.31, 1.22, 0.22, 1.09, 0.24, 0.97]],
    '”': [0.3, [0.07, 1.2, 0.1, 1.07, 0, 0.94], [0.27, 1.22, 0.3, 1.09, 0.2, 0.96]],
    '.': [0.1, [0.02, 0.03, 0.08, -0.02]]
  };
  const VERSES = {
    6: ['“IT IS THE TIME', 'YOU HAVE WASTED', 'FOR YOUR ROSE', 'THAT MAKES', 'YOUR ROSE', 'SO IMPORTANT.”'],
    4: ['“IT IS THE TIME', 'YOU HAVE WASTED FOR', 'YOUR ROSE THAT MAKES', 'YOUR ROSE SO IMPORTANT.”'],
    3: ['“IT IS THE TIME YOU HAVE WASTED', 'FOR YOUR ROSE THAT MAKES', 'YOUR ROSE SO IMPORTANT.”']
  };
  const GAP = 0.165, SPACE = 0.66;
  const measure = (line) => {
    let w = -GAP;
    for (const c of line) w += c === ' ' ? SPACE : GLYPHS[c][0] + GAP;
    return w;
  };

  /* Picks the verse that can be written largest, then lays its strokes out in scene units with the moment each is penned. */
  const writeOut = (options) => {
    const fitted = options.map((o) => {
      const [x0, y0, x1, y1] = o.box, verse = VERSES[o.lines];
      const cap = Math.min((x1 - x0) / Math.max(...verse.map(measure)), (y1 - y0) / (1.2 + (o.lines - 1) * o.lead), 46);
      return { ...o, verse, cap };
    }).sort((a, b) => b.cap * b.weight - a.cap * a.weight)[0];
    const { verse, cap, lead, box: [x0, y0, x1, y1] } = fitted;
    const tall = (1.2 + (verse.length - 1) * lead) * cap;
    const strokes = [];
    let clock = 0, n = 0;
    verse.forEach((line, row) => {
      let x = (x0 + x1 - measure(line) * cap) / 2 + (hash(row + 5) - 0.5) * cap * 0.9;
      const base = (y0 + y1 - tall) / 2 + (1.2 + row * lead) * cap;
      for (const c of line) {
        if (c === ' ') { x += SPACE * cap; clock += 0.5; continue; }
        const [width, ...pens] = GLYPHS[c];
        const tilt = (hash(++n) - 0.5) * 0.06, size = 1 + (hash(n + 40) - 0.5) * 0.07, drop = (hash(n + 80) - 0.5) * 0.07;
        for (const pen of pens) {
          const pts = [];
          for (let i = 0; i < pen.length; i += 2) {
            const px = pen[i] * size, py = pen[i + 1] * size;
            pts.push([x + (px - py * tilt) * cap, base - (py + px * tilt + drop) * cap]);
          }
          const line2 = curve(pts);
          let length = 0;
          for (let i = 1; i < line2.length; i++) length += Math.hypot(line2[i][0] - line2[i - 1][0], line2[i][1] - line2[i - 1][1]) / cap;
          strokes.push({ pts: line2, from: clock, to: clock += 0.12 + length });
          clock += 0.16;
        }
        x += (width + GAP) * cap;
      }
      clock += 1.1;
    });
    strokes.forEach((s) => { s.from /= clock; s.to /= clock; });
    const pad = cap * 0.7;
    return { strokes, cap, seconds: clock * 0.041, rect: [x0 - pad, y0 - pad, x1 - x0 + pad * 2, y1 - y0 + pad * 2] };
  };
  const curve = (p) => {
    if (p.length < 3) return p;
    const out = [p[0]], at = (i) => p[clamp(i, 0, p.length - 1)];
    for (let i = 0; i < p.length - 1; i++) {
      const [a, b, c, d] = [at(i - 1), at(i), at(i + 1), at(i + 2)];
      for (let k = 1; k <= 8; k++) {
        const t = k / 8, t2 = t * t, t3 = t2 * t;
        out.push([0, 1].map((j) => 0.5 * (2 * b[j] + (c[j] - a[j]) * t + (2 * a[j] - 5 * b[j] + 4 * c[j] - d[j]) * t2 + (3 * b[j] - a[j] - 3 * c[j] + d[j]) * t3)));
      }
    }
    return out;
  };

  /* Inks the strokes once. Red carries the moment the pen passes, so the shader can write them without redrawing. */
  const inkCanvas = (words, scale) => {
    const [x, y, w, h] = words.rect;
    const c = document.createElement('canvas');
    c.width = Math.ceil(w * scale);
    c.height = Math.ceil(h * scale);
    const g = c.getContext('2d');
    g.scale(scale, scale);
    g.translate(-x, -y);
    g.lineCap = 'round';
    g.globalCompositeOperation = 'destination-over';
    words.strokes.forEach(({ pts, from, to }, s) => {
      for (let i = 1; i < pts.length; i++) {
        const t = (i - 0.5) / (pts.length - 1);
        g.strokeStyle = `rgb(${Math.round(mix(from, to, t) * 250)} 255 255)`;
        g.lineWidth = words.cap * (0.098 + 0.022 * Math.sin(t * 3.1) + 0.02 * (noise(t * 5, s) - 0.5));
        g.beginPath();
        g.moveTo(...pts[i - 1]);
        g.lineTo(...pts[i]);
        g.stroke();
      }
    });
    return c;
  };

  /* ---------------- Air ---------------- */

  /* A gust about three times a minute, the first while the last words are being written. In between the air barely moves. */
  const gustAt = (i) => 8.5 + i * 20 + (hash(i + 3) - 0.5) * 7;
  const gusts = (t) => {
    const near = Math.round((t - 8.5) / 20);
    let g = 0;
    for (let i = Math.max(0, near - 1); i <= near + 1; i++) {
      const s = t - gustAt(i);
      g = Math.max(g, (0.6 + 0.4 * hash(i + 60)) * smooth(-2.6, 0.5, s) * (1 - smooth(0.5, 7.5, s)));
    }
    return g;
  };
  /* 0 is still, 1 the hardest gust. Everything in the room feels the same breath, each thing a little later. */
  const wind = (t) => clamp(0.1 + 0.26 * noise(t * 0.1, 1) + 0.12 * noise(t * 0.31, 2) + 0.52 * gusts(t));
  const CALM_AIR = 0.32;
  const DEG = Math.PI / 180;

  const airAt = (t) => {
    const stem = wind(t - 1.1), flame = wind(t - 1.6), gust = smooth(0.5, 0.92, flame);
    return {
      curtain: wind(t),
      pages: smooth(0.42, 0.95, wind(t - 0.5)) * (0.75 + 0.25 * Math.sin(t * 6.1)),
      lean: ((stem - CALM_AIR) * 3 + Math.sin(t * 1.27 + 0.6) * (0.16 + 0.55 * stem) + Math.sin(t * 2.63) * 0.12 * stem) * DEG,
      nod: ((stem - CALM_AIR) * 1.9 + Math.sin(t * 1.27 - 0.5) * (0.2 + 0.6 * stem)) * DEG,
      flame: 1 - 0.36 * gust - 0.17 * (noise(t * 0.45, 5) - 0.4) - 0.05 * (noise(t * 5.3, 6) - 0.5) - 0.035 * (noise(t * 11.7, 7) - 0.5),
      flameX: (flame - CALM_AIR) * 280 + (noise(t * 0.5, 8) - 0.5) * 150,
      flameY: gust * 80 + (noise(t * 0.6, 9) - 0.5) * 90
    };
  };

  const turn = ([x, y], [cx, cy], a) => {
    const s = Math.sin(a), c = Math.cos(a);
    return [cx + (x - cx) * c - (y - cy) * s, cy + (x - cx) * s + (y - cy) * c];
  };
  /* Same bend as sway() in the shader, so loose petals ride with the bloom. */
  const sway = (p, air) => {
    const up = smooth(0, 1, Math.hypot(p[0] - MOUTH[0], p[1] - MOUTH[1]) / 430);
    return turn(turn(p, NECK, air.nod * smooth(2030, 1960, p[0])), MOUTH, air.lean * up);
  };

  /* ---------------- Petals ---------------- */

  /* Rim of the bloom where petals hang half hidden before they let go: x, y, angle. */
  const RIM = [[1874, 676, 3.0], [1792, 652, 3.5], [1948, 668, 2.75], [1764, 590, 3.9], [1908, 690, 3.2]];
  const FACES = [7, 5, 0, 3, 6, 2, 4];
  const CLING = 9, LIE = 84, WITHER = 10;

  const makePetals = ([left, right, bottom]) => {
    const all = [];
    const add = () => {
      const i = all.length, r = (k) => hash(i * 9.7 + k * 3.31 + 2);
      const rim = RIM[(i + 4) % RIM.length];
      const start = i ? [rim[0] + (r(1) - 0.5) * 16, rim[1] + (r(2) - 0.5) * 10] : [1859, 717];
      let land = null, room = -1;
      for (let k = 0; k < 14; k++) {
        const x = mix(left, right, hash(i * 5.3 + k * 1.7)), y = mix(1348, bottom, hash(i * 2.9 + k * 4.1));
        if (Math.abs(x - start[0]) > 420) continue;
        const spare = Math.min(150, ...all.slice(-6).map((p) => Math.hypot(p.land[0] - x, (p.land[1] - y) * 1.6)), Math.hypot(x - 1930, (y - 1322) * 1.6), Math.hypot(x - 2128, (y - 1370) * 1.6));
        if (spare > room) { room = spare; land = [x, y]; }
      }
      all.push({
        face: i ? FACES[i % FACES.length] : -1,
        start,
        land: land || [start[0] - 60, 1420],
        angle: i ? rim[2] : 0,
        size: i ? mix(0.56, 0.72, r(3)) : 1,
        leave: gustAt(i) + 1.1 + r(4) * 0.9,                  // each gust takes one
        fall: mix(7.6, 9.8, r(5)),
        swing: mix(58, 104, r(6)) * (r(7) < 0.5 ? -1 : 1),
        beat: mix(1.7, 2.25, r(8)),
        spin: (r(9) - 0.5) * 3.4,
        flat: mix(0.98, 1.14, r(10)) * (r(11) < 0.5 ? -1 : 1),
        curl: mix(0.18, 0.42, r(12))
      });
    };
    return (t) => {
      while (!all.length || all[all.length - 1].leave < t + CLING) add();
      return all.filter((p) => t > p.leave - CLING && t < p.leave + p.fall + LIE + WITHER);
    };
  };

  /* Where a petal is at time t: hanging, falling in slowing swings, or lying on the table. */
  const posePetal = (p, t, air) => {
    const s = t - p.leave;
    const shake = smooth(-5, 0, s) * (0.5 + wind(t - 1)) * Math.sin(t * 5.2) * 0.075 + smooth(-2.5, 0, s) * 0.16;
    const slip = p.face < 0 ? 0 : smooth(-CLING, 0, s);
    const hang = [p.start[0], p.start[1] + slip * 34];
    if (s <= 0) return { at: sway(hang, air), turn: p.angle + air.lean + air.nod + shake, pitch: 0, roll: 0, curl: 0.1, near: 1, height: 1e4, alpha: 1, behind: true };
    const from = sway(hang, airAt(p.leave));
    const drop = p.land[1] - from[1];
    const lag = 0.9, run = (x) => x - lag * (1 - Math.exp(-x / lag));
    const left = 1 - run(s) / run(p.fall);
    const height = drop * Math.log1p(Math.exp(left * 34)) / 34;                 // settles instead of stopping dead
    const airborne = 1 - smooth(p.fall - 2.1, p.fall + 0.5, s);
    const ease = airborne * (1 - Math.exp(-s / 1.4));
    const phase = s * p.beat;
    const go = smooth(0, p.fall + 0.6, s);
    return {
      at: [mix(from[0], p.land[0], go) + p.swing * Math.sin(phase) * ease, p.land[1] - height - Math.abs(p.swing) * 0.2 * (1 - Math.cos(phase * 2)) * ease],
      turn: p.angle + 0.16 + p.spin * go + Math.cos(phase) * Math.sign(p.swing) * -0.42 * ease,
      pitch: mix(0.62 * Math.sin(phase * 0.8 + 0.4) * ease, p.flat, 1 - airborne),
      roll: 0.75 * Math.sin(phase) * Math.sign(p.swing) * ease,
      curl: mix(p.curl, p.curl * 0.8, go),
      near: mix(1, 1.24, go),                                                   // the front of the table is closer to us
      height,
      alpha: 1 - smooth(p.fall + LIE, p.fall + LIE + WITHER, s),
      behind: from[1] + drop - height < 842
    };
  };

  /* ---------------- Shaders ---------------- */

  const HEAD = `#version 300 es
    precision highp float;
    uniform vec4 uView;
    uniform vec2 uSway;
    const vec2 MOUTH = vec2(${MOUTH.map((v) => v.toFixed(1))}), NECK = vec2(${NECK.map((v) => v.toFixed(1))});
    float lum(vec3 c) { return dot(c, vec3(.299, .587, .114)); }
    vec2 turn(vec2 p, vec2 c, float a) { float s = sin(a), k = cos(a); p -= c; return c + vec2(p.x * k - p.y * s, p.x * s + p.y * k); }
    float bend(vec2 p) { return smoothstep(0., 1., distance(p, MOUTH) / 430.); }
    float bloom(vec2 p) { return smoothstep(2030., 1960., p.x); }
  `;

  const LAYER_VERT = `${HEAD}
    in vec2 aGrid;
    uniform vec4 uRect, uCrop;
    uniform vec3 uPlace;
    uniform int uMotion;
    uniform vec3 uAir;      // clock, wind on the curtain, lift of the pages
    uniform vec2 uLean;     // how far the flask's shadow stretches and tilts
    uniform vec3 uPetal;    // centre, cup
    uniform mat3 uPose;
    out vec2 vUv;
    out vec2 vAt;
    out float vShade;
    void main() {
      vec2 p = uRect.xy + aGrid * uRect.zw, g = aGrid;
      vShade = 1.;
      if (uMotion == 1) {                                 // curtain: pinned above, waves run down the cloth
        float t = uAir.x, w = uAir.y, hang = g.y * g.y * (3. - 2. * g.y);
        float a = g.y * 5.4 - t * 1.25 + g.x * 1.7, b = g.y * 10.6 - t * 2.1 + g.x * 3.3 + 1.3;
        p.x += hang * ((w - .36) * 150. + sin(a) * (9. + 40. * w) + sin(b) * (3. + 13. * w) * g.x);
        p.y -= hang * g.y * ((w - .36) * 62. + cos(a) * 9. * w) * (.35 + .9 * g.x);
        vShade += hang * (cos(a) * (.05 + .20 * w) + cos(b) * .07 * w);
      } else if (uMotion == 2) {                          // rose: bends from the flask, nods on its neck, leaves shiver
        p = turn(p, NECK, uSway.y * bloom(p));
        p = turn(p, MOUTH, uSway.x * bend(p));
        p.y += sin(uAir.x * 2.4 + p.x * .021) * 2.2 * uAir.y * smoothstep(2020., 2300., p.x);
      } else if (uMotion == 3) {                          // pages: only the loose corners know about the wind
        vec2 d = p - vec2(300., 1350.), e = p - vec2(1312., 1350.);
        p += vec2(10., -17.) * uAir.z * exp(-dot(d, d) / 8200.) + vec2(-4., -8.) * uAir.z * exp(-dot(e, e) / 4600.);
      } else if (uMotion == 4) {                          // petal: a cupped sheet turning in the air
        vec2 q = g * 2. - 1.;
        float size = min(uRect.z, uRect.w) * .5;
        vec3 l = uPose * vec3(q * uRect.zw * .5, uPetal.z * size * (dot(q * q, vec2(.65, .35)) - .3));
        vec3 n = uPose * normalize(vec3(-1.3 * uPetal.z * q.x, -.7 * uPetal.z * q.y, 1.));
        n *= sign(n.z);
        p = uPetal.xy + l.xy;
        vShade = .74 + .34 * clamp(dot(n, normalize(vec3(.62, -.28, .74))), 0., 1.);
      } else {
        float r = uRect.x + uRect.z - p.x;
        p += vec2(-r * uLean.x, r * uLean.y);
      }
      vAt = p;
      vUv = uCrop.xy + g * uCrop.zw;
      vec2 s = (p * uPlace.z + uPlace.xy - uView.xy) / uView.zw;
      gl_Position = vec4(s.x * 2. - 1., 1. - s.y * 2., 0., 1.);
    }`;

  /* Two targets: paint, and what kind of thing was painted (wall, self-lit, object; none of them is the table). */
  const LAYER_FRAG = `${HEAD}
    in vec2 vUv;
    in vec2 vAt;
    in float vShade;
    uniform sampler2D uTex;
    uniform vec3 uKind;
    uniform vec2 uInk;      // gain, opacity
    uniform float uBlur;    // above zero the layer is only the shadow it throws
    layout(location = 0) out vec4 oPaint;
    layout(location = 1) out vec4 oKind;
    void main() {
      if (uBlur > 0.) {
        oPaint = vec4(.035, .02, .03, 1.) * textureLod(uTex, vUv, uBlur).a * uInk.y;
        oKind = vec4(0.);
        return;
      }
      vec4 c = texture(uTex, vUv, -.6) * uInk.y;
      oPaint = vec4(c.rgb * uInk.x * vShade, c.a);
      oKind = vec4(uKind, 1.) * c.a;
    }`;

  const SKY_FRAG = `${HEAD}
    in vec2 vUv;
    in vec2 vAt;
    uniform sampler2D uTex, uMoonTex, uClouds;
    uniform vec3 uMoon;     // centre and radius
    uniform float uDrift, uMoonlight;
    layout(location = 0) out vec4 oPaint;
    layout(location = 1) out vec4 oKind;
    void main() {
      vec2 d = vAt - uMoon.xy;
      float r = length(d);
      vec3 c = texture(uTex, (d + vec2(202., 198.)) / vec2(448., 700.)).rgb * mix(.74, 1., uMoonlight);
      vec4 m = texture(uMoonTex, d / (uMoon.z * 2.4) + .5);
      c = c * (1. - m.a) + m.rgb;
      vec4 veil = texture(uClouds, vec2(vAt.x * -.55 + uDrift * -.4, (d.y + 60.) * .55 + 230.) / vec2(1536., 448.)) * .5;
      c = c * (1. - veil.a) + veil.rgb * (.62 + .5 * exp(-r / 120.));
      vec4 k = texture(uClouds, vec2(vAt.x + uDrift, d.y + 198.) / vec2(1536., 448.));
      c = c * (1. - k.a) + k.rgb * (.52 + 1.0 * exp(-r / 125.));
      c += vec3(.20, .205, .185) * exp(-r * r / (uMoon.z * uMoon.z * 4.5)) * (1. - .55 * k.a) * (1. - m.a);
      oPaint = vec4(c, 1.);
      oKind = vec4(0., 1., 0., 1.);
    }`;

  const WORDS_FRAG = `${HEAD}
    in vec2 vUv;
    in vec2 vAt;
    uniform sampler2D uTex, uCloth;
    uniform float uPen;
    layout(location = 0) out vec4 oPaint;
    layout(location = 1) out vec4 oKind;
    void main() {
      vec4 c = texture(uTex, vUv);
      float when = c.r / max(c.a, .004) * 1.02;
      float dry = texture(uCloth, gl_FragCoord.xy / 512.).g;
      float a = smoothstep(.10, .70, c.a - dry * .20 + .06) * smoothstep(when - .001, when + .005, uPen);
      oPaint = vec4(vec3(.93, .90, .855) * a, a) * .93;
      oKind = vec4(0., a, 0., a) * .93;
    }`;

  const LIGHT_VERT = `#version 300 es
    in vec2 aGrid;
    void main() { gl_Position = vec4(aGrid * 2. - 1., 0., 1.); }`;

  const LIGHT_FRAG = `${HEAD}
    uniform sampler2D uPaint, uKinds, uRose, uCloth;
    uniform vec4 uRoseRect;
    uniform vec3 uPlace;
    uniform vec3 uCandle;     // where the flame is, off the canvas, and how strong
    uniform vec2 uReach, uSize, uWindow;
    uniform float uTable, uMoonlight, uFade, uWeave;
    out vec4 oColor;
    void main() {
      vec2 uv = gl_FragCoord.xy / uSize, px = 1. / uSize;
      vec2 p = uView.xy + vec2(uv.x, 1. - uv.y) * uView.zw;
      vec3 paint = texture(uPaint, uv).rgb, kind = texture(uKinds, uv).rgb;
      float table = clamp(1. - kind.r - kind.g - kind.b, 0., 1.);
      vec3 cloth = texture(uCloth, gl_FragCoord.xy / 512.).rgb;

      /* How proud this spot of paint stands of its surroundings. Light catches the high strokes first, so its edge
         breaks up over the brushwork instead of fading like a lamp in a render. */
      float here = lum(paint);
      float ridge = clamp(log2((here + .035) / (lum(textureLod(uPaint, uv, 5.).rgb) + .035)), -1., 1.) + (cloth.g - .5) * .35;

      /* Candle on the wall, with the shadow the rose throws across it. */
      vec2 d = (p - uCandle.xy) / uReach;
      float pool = exp(-1.2 * dot(d, d));
      pool = clamp(pool * (1. + 2.6 * ridge * pool * (1. - pool)), 0., 1.2);
      vec2 q = (mix(uCandle.xy, p, .80) - uPlace.xy) / uPlace.z;
      q = turn(q, MOUTH, -uSway.x * bend(q));
      q = turn(q, NECK, -uSway.y * bloom(q));
      float shade = smoothstep(.12, .85, textureLod(uRose, (q - uRoseRect.xy) / uRoseRect.zw, 4.4).a + ridge * .12);
      float glow = pool * uCandle.z * (1. - .74 * shade);
      vec3 wall = vec3(.285, .250, .300) + glow * vec3(.86, .74, .52);
      vec3 ochre = lum(paint) * vec3(1.42, .90, .56);                       // plum turns umber where the flame reaches it
      paint = mix(paint, ochre, kind.r * clamp(glow * .85, 0., .72));

      /* Candle low across the table, moonlight spilling in under the window. */
      vec2 e = vec2((p.x - uCandle.x) / (uReach.x * 1.35), (p.y - uTable - 170.) / 520.);
      float low = exp(-1.25 * dot(e, e));
      low = clamp(low * (1. + 1.8 * ridge * low * (1. - low)), 0., 1.2);
      vec2 f = (p - vec2(uWindow.x, uTable + 120.)) / vec2(uWindow.y, 210.);
      vec3 wood = vec3(.200, .190, .215) + low * uCandle.z * vec3(.80, .64, .45) + exp(-dot(f, f)) * uMoonlight * (1. + ridge * .5) * vec3(.13, .20, .27);

      /* Painted things already carry their own light and dark: warm paint answers the candle, cold paint the moon. */
      float warm = smoothstep(-.03, .20, (paint.r - paint.b) / (paint.r + paint.b + .05));
      float near = exp(-.42 * dot(d, d));
      vec3 thing = vec3(1.) + warm * mix(.25, .92, near) * (uCandle.z - 1.) * vec3(.92, 1., 1.12) + (1. - warm) * .6 * (uMoonlight - 1.);

      vec3 c = paint * (wall * kind.r + wood * table + thing * kind.b + vec3(1.) * kind.g);

      /* Canvas and ridges, faint: a raking glance from the candle side, and weave showing where the paint is thin. */
      float dx = lum(texture(uPaint, uv + vec2(px.x, 0.)).rgb) - lum(texture(uPaint, uv - vec2(px.x, 0.)).rgb);
      float dy = lum(texture(uPaint, uv + vec2(0., px.y)).rgb) - lum(texture(uPaint, uv - vec2(0., px.y)).rgb);
      c *= 1. + clamp((dy * .5 - dx) / (here + .16), -.5, .5) * .16;
      c *= 1. + (cloth.r - .5) * uWeave * mix(.19, .10, smoothstep(.02, .5, lum(c)));
      c += vec3(.010, .008, .010) * smoothstep(.62, 1., cloth.r * .6 + cloth.g * .5) * (1. - kind.g);

      vec2 v = (uv - vec2(.52, .5)) * vec2(1.06, 1.);
      c *= 1. - mix(.62, .26, kind.g) * smoothstep(.30, .84, length(v));
      c = c * uFade + (cloth.b - .5) / 255. * 1.6;
      oColor = vec4(c, 1.);
    }`;

  /* ---------------- WebGL plumbing ---------------- */

  const GRID = 40;

  const build = (gl, vert, frag) => {
    const prog = gl.createProgram();
    for (const [type, src] of [[gl.VERTEX_SHADER, vert], [gl.FRAGMENT_SHADER, frag]]) {
      const sh = gl.createShader(type);
      gl.shaderSource(sh, src);
      gl.compileShader(sh);
      gl.attachShader(prog, sh);
    }
    gl.bindAttribLocation(prog, 0, 'aGrid');
    gl.linkProgram(prog);
    if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) {
      throw new Error(gl.getProgramInfoLog(prog) || gl.getAttachedShaders(prog).map((s) => gl.getShaderInfoLog(s)).join('\n'));
    }
    const at = {};
    for (let i = 0; i < gl.getProgramParameter(prog, gl.ACTIVE_UNIFORMS); i++) {
      const { name, type } = gl.getActiveUniform(prog, i);
      at[name] = { type, where: gl.getUniformLocation(prog, name) };
    }
    const set = (values) => {
      for (const [name, v] of Object.entries(values)) {
        const u = at[name];
        if (!u) continue;
        if (u.type === gl.FLOAT) gl.uniform1f(u.where, v);
        else if (u.type === gl.FLOAT_VEC2) gl.uniform2fv(u.where, v);
        else if (u.type === gl.FLOAT_VEC3) gl.uniform3fv(u.where, v);
        else if (u.type === gl.FLOAT_VEC4) gl.uniform4fv(u.where, v);
        else if (u.type === gl.FLOAT_MAT3) gl.uniformMatrix3fv(u.where, false, v);
        else gl.uniform1i(u.where, v);
      }
    };
    return { use: (values) => { gl.useProgram(prog); set(values); }, set };
  };

  const texture = (gl, source, { wrapX = gl.CLAMP_TO_EDGE, wrapY = gl.CLAMP_TO_EDGE } = {}) => {
    const tex = gl.createTexture();
    gl.bindTexture(gl.TEXTURE_2D, tex);
    gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true);
    gl.pixelStorei(gl.UNPACK_COLORSPACE_CONVERSION_WEBGL, gl.NONE);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, source);
    gl.generateMipmap(gl.TEXTURE_2D);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, wrapX);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, wrapY);
    return tex;
  };

  /* Linen seen up close, one tile: weave in red, grain in green, dither in blue. Paint sits thicker in some places,
     so the weave comes and goes. */
  const linen = (thread) => {
    const n = 512, count = Math.max(2, Math.round(n / thread / 2) * 2), half = Math.PI / 2;
    const c = document.createElement('canvas');
    c.width = c.height = n;
    const g = c.getContext('2d'), img = g.createImageData(n, n);
    const wave = (a, b, k) => Math.sin((a * 3 + b * 2) * 2 * Math.PI / n + k) * Math.sin((a * -2 + b * 5) * 2 * Math.PI / n + k * 2.3);
    for (let y = 0; y < n; y++) {
      for (let x = 0; x < n; x++) {
        const u = (x / n) * count + wave(y, x, 1) * 0.35, v = (y / n) * count + wave(x, y, 4) * 0.35;
        const i = Math.floor(u), j = Math.floor(v), fu = (u - i) * 2 - 1, fv = (v - j) * 2 - 1;
        const bump = (i + j) & 1
          ? Math.cos(fu * half) * (1 - 0.35 * fv * fv) * (0.7 + 0.6 * hash(((i + count) % count) + 11))
          : Math.cos(fv * half) * (1 - 0.35 * fu * fu) * (0.7 + 0.6 * hash(((j + count) % count) + 97));
        const thin = 0.5 + 0.32 * wave(x, y, 2) + 0.18 * wave(y, x, 5), o = (y * n + x) * 4;
        img.data[o] = clamp(0.5 + (bump - 0.55) * 1.1 * thin + (Math.random() - 0.5) * 0.3) * 255;
        img.data[o + 1] = Math.random() * 255;
        img.data[o + 2] = Math.random() * 255;
        img.data[o + 3] = 255;
      }
    }
    g.putImageData(img, 0, 0);
    return c;
  };

  const loadArt = () => new Promise((resolve, reject) => {
    if (window.roseArt) return resolve(window.roseArt);
    const tag = document.createElement('script');
    tag.src = `${HERE}art.js`;
    tag.onload = () => resolve(window.roseArt);
    tag.onerror = reject;
    document.head.append(tag);
  }).then((art) => Promise.all(Object.entries(art).map(async ([name, src]) => {
    const img = new Image();
    img.src = src;
    await img.decode();
    return [name, img];
  }))).then(Object.fromEntries);

  /* How much of the moon each stretch of cloud hides, so moonlight can dim as it passes. */
  const readCover = (clouds, radius) => {
    const c = document.createElement('canvas'), k = 4;
    c.width = clouds.width / k;
    c.height = clouds.height / k;
    const g = c.getContext('2d', { willReadFrequently: true });
    g.drawImage(clouds, 0, 0, c.width, c.height);
    const { data } = g.getImageData(0, 0, c.width, c.height);
    const cy = Math.round(198 / k), r = Math.round(radius / k), cover = [];
    for (let x = 0; x < c.width; x++) {
      let sum = 0, n = 0;
      for (let y = cy - r; y <= cy + r; y++) for (let i = -r; i <= r; i++) { sum += data[(y * c.width + ((x + i + c.width) % c.width)) * 4 + 3]; n++; }
      cover.push(sum / n / 255);
    }
    return (x) => {
      const u = (((x / k) % c.width) + c.width) % c.width, i = Math.floor(u);
      return mix(cover[i], cover[(i + 1) % c.width], u - i);
    };
  };

  /* Turn in the picture plane, then tip away from the viewer, then roll. Column major. */
  const pose = (z, x, y) => {
    const [sz, cz, sx, cx, sy, cy] = [Math.sin(z), Math.cos(z), Math.sin(x), Math.cos(x), Math.sin(y), Math.cos(y)];
    return [
      cy * cz, cx * sz + sx * sy * cz, sx * sz - cx * sy * cz,
      -cy * sz, cx * cz - sx * sy * sz, sx * cz + cx * sy * sz,
      sy, -sx * cy, cx * cy
    ];
  };

  /* ---------------- The hero ---------------- */

  const mount = (container) => {
    container.innerHTML = `
      <section class="hero-rose" aria-label="A white rose in a glass flask, on a table by an open window at night">
        <canvas class="hero-rose__canvas" aria-hidden="true"></canvas>
        <p class="hero-rose__quote">${QUOTE}</p>
      </section>
    `;
    const root = container.querySelector('.hero-rose');
    const cv = container.querySelector('.hero-rose__canvas');
    const STILL = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    let raf = 0, gone = false, watcher = null;

    const gl = cv.getContext('webgl2', { alpha: false, antialias: false, depth: false, powerPreference: 'high-performance' });
    const stop = () => { cancelAnimationFrame(raf); watcher?.disconnect(); };
    const giveUp = () => { stop(); root.classList.add('is-still'); };
    const leave = () => {
      gone = true;
      stop();
      gl?.getExtension('WEBGL_lose_context')?.loseContext();
    };
    if (!gl) { giveUp(); return leave; }
    cv.addEventListener('webglcontextlost', () => { if (!gone) giveUp(); });

    const paint = (art) => {
      const layer = build(gl, LAYER_VERT, LAYER_FRAG);
      const sky = build(gl, LAYER_VERT, SKY_FRAG);
      const words = build(gl, LAYER_VERT, WORDS_FRAG);
      const light = build(gl, LIGHT_VERT, LIGHT_FRAG);
      const tex = {};
      for (const [name, img] of Object.entries(art)) {
        tex[name] = texture(gl, img, { wrapX: { wall: gl.MIRRORED_REPEAT, wood: gl.REPEAT, clouds: gl.REPEAT }[name] });
      }
      const cover = readCover(art.clouds, 34);

      const verts = [], tris = [];
      for (let y = 0; y <= GRID; y++) for (let x = 0; x <= GRID; x++) verts.push(x / GRID, y / GRID);
      for (let y = 0; y < GRID; y++) for (let x = 0; x < GRID; x++) {
        const i = y * (GRID + 1) + x;
        tris.push(i, i + 1, i + GRID + 1, i + 1, i + GRID + 2, i + GRID + 1);
      }
      gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
      gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(verts), gl.STATIC_DRAW);
      gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, gl.createBuffer());
      gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, new Uint16Array(tris), gl.STATIC_DRAW);
      gl.enableVertexAttribArray(0);
      gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
      gl.enable(gl.BLEND);
      gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);

      const bind = (unit, t) => { gl.activeTexture(gl.TEXTURE0 + unit); gl.bindTexture(gl.TEXTURE_2D, t); };
      const fill = () => gl.drawElements(gl.TRIANGLES, tris.length, gl.UNSIGNED_SHORT, 0);

      /* ---- size of the canvas, and everything that depends on it ---- */
      const fbo = gl.createFramebuffer();
      let targets = [], scene = null, verse = null, verseTex = null, petals = null, quality = 1, cloth = null, woven = 0, weave = 1;
      const resize = () => {
        const w = root.clientWidth, h = root.clientHeight;
        if (!w || !h) return;
        const dpr = Math.min(window.devicePixelRatio || 1, 2) * quality;
        const fit = Math.min(1, Math.sqrt(3.2e6 / (w * h * dpr * dpr)));
        cv.width = Math.max(1, Math.round(w * dpr * fit));
        cv.height = Math.max(1, Math.round(h * dpr * fit));

        targets.forEach((t) => gl.deleteTexture(t));
        gl.bindFramebuffer(gl.FRAMEBUFFER, fbo);
        targets = [0, 1].map((i) => {
          const t = gl.createTexture();
          bind(0, t);
          gl.texStorage2D(gl.TEXTURE_2D, i ? 1 : Math.floor(Math.log2(Math.max(cv.width, cv.height))) + 1, gl.RGBA8, cv.width, cv.height);
          gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, i ? gl.LINEAR : gl.LINEAR_MIPMAP_LINEAR);
          gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
          gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
          gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0 + i, gl.TEXTURE_2D, t, 0);
          return t;
        });
        gl.drawBuffers([gl.COLOR_ATTACHMENT0, gl.COLOR_ATTACHMENT1]);

        scene = compose(w / h);
        const [vx, vy, , vh] = scene.view;
        verse = writeOut(scene.words);
        if (verseTex) gl.deleteTexture(verseTex);
        verseTex = texture(gl, inkCanvas(verse, cv.height / vh));
        const thread = Math.max(4, Math.round(3.1 * dpr * fit * 4) / 4);
        if (thread !== woven) {
          if (cloth) gl.deleteTexture(cloth);
          cloth = texture(gl, linen(thread), { wrapX: gl.REPEAT, wrapY: gl.REPEAT });
          woven = thread;
        }
        weave = smooth(20, 9, thread * vh / cv.height);              // a coarse picture cannot hold the threads, so they fade
        const [rx, ry, rs] = scene.rose;
        petals = makePetals([Math.max(1490, (vx + 70 - rx) / rs), 1965, Math.min(1470, (vy + vh - ry) / rs - 55)]);       // left of the flask, clear of the switcher
      };

      const draw = (name, place, o = {}) => {
        bind(0, o.tex || tex[name]);
        layer.set({
          uRect: o.rect || RECT[name], uCrop: o.crop || [0, 0, 1, 1], uPlace: place, uMotion: o.motion || 0, uLean: o.lean || [0, 0],
          uKind: o.kind || [0, 0, 1], uInk: [o.gain || 1, o.alpha === undefined ? 1 : o.alpha], uBlur: o.blur || 0,
          uPetal: o.petal || [0, 0, 0], uPose: o.pose || [1, 0, 0, 0, 1, 0, 0, 0, 1]
        });
        fill();
      };

      const drawPetal = (p, at) => {
        const own = p.face < 0;
        const size = (own ? RECT.loose.slice(2) : [204 * p.size, 204 * p.size]).map((v) => v * at.near);
        const look = {
          tex: own ? tex.loose : tex.petals,
          crop: own ? [0, 0, 1, 1] : [(p.face % 3) / 3, Math.floor(p.face / 3) / 3, 1 / 3, 1 / 3],
          rect: [0, 0, ...size], motion: 4, pose: pose(at.turn, at.pitch, at.roll)
        };
        if (at.height < 300) {                                       // its shadow comes up to meet it
          const near = 1 - at.height / 300;
          draw('petals', scene.rose, { ...look, petal: [at.at[0] - 16 - at.height * 0.5, p.land[1] + 11, at.curl], pose: pose(at.turn, 1.12, 0), blur: 1.6 + at.height / 75, alpha: 0.72 * near * near * at.alpha });
        }
        draw('petals', scene.rose, { ...look, petal: [...at.at, at.curl], alpha: at.alpha, gain: own ? 1 : mix(0.8, 0.98, smooth(1500, 2200, at.at[0])) });
      };

      const render = (t) => {
        const air = airAt(t);
        const [vx, , vw] = scene.view, { rose, window: win, moon } = scene;
        const dusk = STILL ? 1 : smooth(0, 2.6, t), lit = STILL ? 1 : smooth(0.7, 4.4, t);
        const drift = 250 + t * 6.5;
        const moonlight = 1 - 0.62 * smooth(0.04, 0.8, cover(moon[0] + drift));
        const flame = [scene.candle[0] + air.flameX, scene.candle[1] + air.flameY, air.flame * lit];

        gl.bindFramebuffer(gl.FRAMEBUFFER, fbo);
        gl.viewport(0, 0, cv.width, cv.height);
        const shared = { uView: scene.view, uSway: [air.lean, air.nod], uAir: [t, air.curtain, air.pages], uTex: 0 };

        layer.use(shared);
        const wide = (r, [x, y, s]) => [(vx - x) / s, r[1], vw / s, r[3]];       // runs the full width, whatever it is
        const wallRect = wide(RECT.wall, scene.wall);
        draw('wall', scene.wall, { rect: wallRect, crop: [wallRect[0] / RECT.wall[2], 0, wallRect[2] / RECT.wall[2], 1], kind: [1, 0, 0] });

        words.use({ ...shared, uCloth: 1, uRect: verse.rect, uCrop: [0, 0, 1, 1], uPlace: [0, 0, 1], uMotion: 0, uLean: [0, 0], uPen: STILL ? 2 : (t - 2.4) / verse.seconds });
        bind(1, cloth);
        bind(0, verseTex);
        fill();

        sky.use({ ...shared, uMoonTex: 1, uClouds: 2, uRect: RECT.sky, uCrop: [0, 0, 1, 1], uPlace: win, uMotion: 0, uLean: [0, 0], uMoon: moon, uDrift: drift, uMoonlight: moonlight });
        bind(1, tex.moon);
        bind(2, tex.clouds);
        bind(0, tex.sky);
        fill();

        layer.use(shared);
        draw('window', win, { gain: 0.64 });
        draw('curtain', win, { motion: 1, gain: 0.9 });
        const woodRect = wide(RECT.wood, scene.wood);
        draw('wood', scene.wood, { rect: woodRect, crop: [woodRect[0] / RECT.wood[2], 0, woodRect[2] / RECT.wood[2], 1], kind: [0, 0, 0] });
        draw('desk', scene.desk, { motion: 3, gain: 0.66 });
        const slide = (flame[0] - scene.candle[0]) / 1000;
        draw('shadow', rose, { blur: 0.01, alpha: 0.92 * clamp(flame[2]), lean: [-slide * 0.9, (flame[1] - scene.candle[1]) / 1000 * 0.7] });
        draw('glass', rose);
        draw('rest', rose, { gain: 0.95 });

        const shed = petals(STILL ? 0 : t).map((p) => [p, posePetal(p, STILL ? 0 : t, air)]);
        shed.filter(([, at]) => at.behind).forEach((s) => drawPetal(...s));
        draw('rose', rose, { motion: 2, gain: 0.94 });
        shed.filter(([, at]) => !at.behind).sort((a, b) => a[0].land[1] - b[0].land[1]).forEach((s) => drawPetal(...s));

        bind(0, targets[0]);
        gl.generateMipmap(gl.TEXTURE_2D);
        gl.bindFramebuffer(gl.FRAMEBUFFER, null);
        gl.viewport(0, 0, cv.width, cv.height);
        light.use({
          uView: scene.view, uSway: [air.lean, air.nod], uPaint: 0, uKinds: 1, uRose: 2, uCloth: 3, uRoseRect: RECT.rose, uPlace: rose,
          uCandle: flame, uReach: scene.reach, uSize: [cv.width, cv.height], uTable: scene.table,
          uWindow: [win[0] + 520 * win[2], 760 * win[2]], uMoonlight: moonlight, uFade: dusk, uWeave: weave
        });
        bind(1, targets[1]);
        bind(2, tex.rose);
        bind(3, cloth);
        fill();
      };

      /* ---- clock ---- */
      let clock = 0, last = 0, slow = 0, seen = 0;
      const frame = (now) => {
        raf = requestAnimationFrame(frame);
        const dt = last ? Math.min(now - last, 100) : 0;
        last = now;
        clock += dt / 1000;
        if (dt && ++seen > 30) slow = mix(slow || dt, dt, 0.05);
        if (seen > 120 && slow > 26 && quality > 0.5) { quality *= 0.8; seen = 0; slow = 0; resize(); }      // smooth beats sharp
        render(clock);
      };
      watcher = new ResizeObserver(() => {                         // also fires once at the start
        resize();
        if (!scene) return;
        render(clock);                                             // resizing wiped the canvas
        if (!STILL && !raf) raf = requestAnimationFrame(frame);
      });
      watcher.observe(root);
    };

    loadArt().then((art) => { if (!gone && !gl.isContextLost()) paint(art); }).catch((err) => {
      if (gone) return;
      console.error('The Rose could not be painted:', err);
      giveUp();
    });
    return leave;
  };

  window.registerHero({
    id: 'rose',
    name: 'The Rose',
    title: 'The Rose — idea-bits',
    info: 'Claude Opus 5.6',
    mount
  });
})();
