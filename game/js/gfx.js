// أدوات الرسم الأساسية: الألوان، اللوحات، والعشوائية الثابتة.
export const TILE = 16;

export const C = {
  ink: '#1a1423', night: '#120b1f', white: '#f4efe6', black: '#08060c',
  g0: '#22452b', g1: '#2f6236', g2: '#47833c', g3: '#65a44a', g4: '#94c86a',
  s0: '#9a774b', s1: '#bf9c66', s2: '#d6b880', s3: '#e8d1a0',
  d0: '#6a4b33', d1: '#8c6744', d2: '#ad875a', d3: '#c7a372',
  w0: '#1b3a66', w1: '#26578c', w2: '#3a7db3', w3: '#6fb9d8', w4: '#c4ecf4',
  t0: '#34303f', t1: '#4f4b5a', t2: '#716d7b', t3: '#9894a0', t4: '#c2bec8',
  r0: '#232c45', r1: '#364262', r2: '#4f5f84', r3: '#7083a6', r4: '#a3b2cc',
  c0: '#120e1a', c1: '#1f1a2a', c2: '#2e273b', c3: '#433a54', c4: '#5c5173',
  m0: '#6e4831', m1: '#966944', m2: '#bd8d5e', m3: '#d8b27f', m4: '#ecd3a5',
  o0: '#3b2416', o1: '#5a3820', o2: '#7f512e', o3: '#a6723e', o4: '#c9955a',
  f0: '#a3301d', f1: '#de5c28', f2: '#ff9c2c', f3: '#ffd25a', f4: '#fff4b8',
  x0: '#0b0612', x1: '#1c0f2e', x2: '#33174d', x3: '#582a83', x4: '#9a5cff', x5: '#e27cff',
  l0: '#173322', l1: '#244d2e', l2: '#36703a', l3: '#559844', l4: '#86c05a',
  p0: '#1e4028', p1: '#2c6431', p2: '#46893a', p3: '#73b548',
  red: '#c23b3b', red2: '#e8615a', pink: '#f3a3a0', gold: '#e8b13a', gold2: '#ffd970',
  teal: '#2a8c84', indigo: '#3b4c8f', moss: '#5b7a39', moss2: '#7d9c4a',
};

export function mkCanvas(w, h) {
  const c = document.createElement('canvas');
  c.width = Math.max(1, w | 0); c.height = Math.max(1, h | 0);
  return c;
}
export function ctxOf(c) {
  const g = c.getContext('2d');
  g.imageSmoothingEnabled = false;
  return g;
}

// عشوائية ثابتة حسب الإحداثيات (نفس الخانة = نفس الشكل دائماً)
export function hash(x, y, s = 0) {
  let h = Math.imul(x | 0, 374761393) ^ Math.imul(y | 0, 668265263) ^ Math.imul(s | 0, 1274126177);
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  h ^= h >>> 16;
  return (h >>> 0) / 4294967296;
}
export function rng(seed) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6D2B79F5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function px(g, x, y, c) { g.fillStyle = c; g.fillRect(x, y, 1, 1); }
export function rect(g, x, y, w, h, c) { g.fillStyle = c; g.fillRect(x, y, w, h); }
export function disc(g, cx, cy, r, c) {
  g.fillStyle = c;
  for (let y = -r; y <= r; y++) {
    const w = Math.floor(Math.sqrt(r * r - y * y + r * 0.6));
    g.fillRect(Math.round(cx - w), Math.round(cy + y), w * 2 + 1, 1);
  }
}
export function oval(g, cx, cy, rx, ry, c) {
  g.fillStyle = c;
  for (let y = -ry; y <= ry; y++) {
    const w = Math.round(rx * Math.sqrt(Math.max(0, 1 - (y * y) / (ry * ry + 0.5))));
    g.fillRect(Math.round(cx - w), Math.round(cy + y), w * 2, 1);
  }
}

// رسم من نص: كل حرف لون حسب القاموس، والنقطة شفافة
export function art(rows, colors) {
  const h = rows.length, w = Math.max(...rows.map(r => r.length));
  const c = mkCanvas(w, h), g = ctxOf(c);
  for (let y = 0; y < h; y++) {
    const r = rows[y];
    for (let x = 0; x < r.length; x++) {
      const col = colors[r[x]];
      if (col) { g.fillStyle = col; g.fillRect(x, y, 1, 1); }
    }
  }
  return c;
}

export function flipX(src) {
  const c = mkCanvas(src.width, src.height), g = ctxOf(c);
  g.translate(src.width, 0); g.scale(-1, 1); g.drawImage(src, 0, 0);
  return c;
}

// نسخة بيضاء من الرسمة (وميض الإصابة)
export function silhouette(src, color = '#ffffff') {
  const c = mkCanvas(src.width, src.height), g = ctxOf(c);
  g.drawImage(src, 0, 0);
  g.globalCompositeOperation = 'source-in';
  g.fillStyle = color; g.fillRect(0, 0, c.width, c.height);
  return c;
}

export function scaled(src, s) {
  const c = mkCanvas(src.width * s, src.height * s), g = ctxOf(c);
  g.drawImage(src, 0, 0, c.width, c.height);
  return c;
}

export function hexToRgb(hex) {
  const n = parseInt(hex.slice(1), 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}
export function rgba(hex, a) {
  const [r, g, b] = hexToRgb(hex);
  return `rgba(${r},${g},${b},${a})`;
}
export const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
export const lerp = (a, b, t) => a + (b - a) * t;
