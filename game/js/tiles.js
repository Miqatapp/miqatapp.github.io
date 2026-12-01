// رسم الخرائط: كل خانة ترسم نفسها مع مراعاة جيرانها، والنتيجة طبقتان جاهزتان (أرض + أعلى).
import { TILE, C, mkCanvas, ctxOf, hash, px, rect, disc, oval } from './gfx.js';

export const GROUND = new Set(['.', ',', '"', ':', 's', '_', '=', '-', ';', '%', '+']);
export const SOLID = new Set(['~', 'T', 'P', 'Y', '#', 'o', 'B', 'W', 'R', 'D', 'F', 'C', 'X', 'I', 'w', 'c', '^']);
// ما يوقف المقذوفات (الماء لا يوقفها)
export const BLOCKS_SHOTS = new Set(['T', 'P', 'Y', '#', 'o', 'W', 'R', 'D', 'C', 'X', 'I', 'w', 'c', '^', 'F', 'B']);

// ---------------------------------------------------------------- الأرضيات
function speckle(g, x0, y0, X, Y, cols, n, s) {
  for (let i = 0; i < n; i++) {
    const x = Math.floor(hash(X, Y, s + i * 3) * 16), y = Math.floor(hash(X, Y, s + i * 3 + 1) * 16);
    px(g, x0 + x, y0 + y, cols[Math.floor(hash(X, Y, s + i * 3 + 2) * cols.length)]);
  }
}
const ground = {
  '.': (g, x, y, X, Y) => {
    rect(g, x, y, 16, 16, C.g2);
    speckle(g, x, y, X, Y, [C.g1, C.g3, C.g1], 14, 1);
    for (let i = 0; i < 3; i++) {
      const bx = Math.floor(hash(X, Y, 50 + i) * 14) + 1, by = Math.floor(hash(X, Y, 60 + i) * 13) + 2;
      px(g, x + bx, y + by, C.g3); px(g, x + bx, y + by - 1, C.g4); px(g, x + bx + 1, y + by, C.g1);
    }
  },
  ',': (g, x, y, X, Y) => {
    ground['.'](g, x, y, X, Y);
    const cols = [[C.red2, '#fff0a0'], [C.white, C.gold], ['#9fb7ff', C.white], [C.gold2, C.f1]];
    for (let i = 0; i < 3; i++) {
      const fx = 2 + Math.floor(hash(X, Y, 70 + i) * 11), fy = 2 + Math.floor(hash(X, Y, 80 + i) * 11);
      const [p, c] = cols[Math.floor(hash(X, Y, 90 + i) * cols.length)];
      px(g, x + fx, y + fy + 1, C.g1);
      px(g, x + fx - 1, y + fy, p); px(g, x + fx + 1, y + fy, p); px(g, x + fx, y + fy - 1, p); px(g, x + fx, y + fy + 1, p);
      px(g, x + fx, y + fy, c);
    }
  },
  '"': (g, x, y, X, Y) => {
    ground['.'](g, x, y, X, Y);
    for (let i = 0; i < 6; i++) {
      const bx = 1 + Math.floor(hash(X, Y, 100 + i) * 13), by = 5 + Math.floor(hash(X, Y, 110 + i) * 10);
      rect(g, x + bx, y + by - 3, 1, 4, C.g1); px(g, x + bx, y + by - 4, C.g3);
      rect(g, x + bx + 1, y + by - 2, 1, 3, C.g3); px(g, x + bx + 1, y + by - 3, C.g4);
    }
  },
  ':': (g, x, y, X, Y) => {
    rect(g, x, y, 16, 16, C.d2);
    speckle(g, x, y, X, Y, [C.d1, C.d3, C.d1, C.d3], 16, 2);
    if (hash(X, Y, 9) < 0.4) { const sx = Math.floor(hash(X, Y, 10) * 12) + 2, sy = Math.floor(hash(X, Y, 11) * 12) + 2; px(g, x + sx, y + sy, C.t3); px(g, x + sx + 1, y + sy, C.t2); px(g, x + sx, y + sy + 1, C.d0); }
  },
  's': (g, x, y, X, Y) => {
    rect(g, x, y, 16, 16, C.s2);
    speckle(g, x, y, X, Y, [C.s1, C.s3, C.s1], 14, 3);
    if (hash(X, Y, 12) < 0.25) { const sx = Math.floor(hash(X, Y, 13) * 10) + 2, sy = Math.floor(hash(X, Y, 14) * 12) + 2; rect(g, x + sx, y + sy, 4, 1, C.s3); rect(g, x + sx + 1, y + sy + 1, 4, 1, C.s1); }
  },
  '_': (g, x, y, X, Y) => {
    rect(g, x, y, 16, 16, '#c8b494');
    for (let j = 0; j < 2; j++) for (let i = 0; i < 2; i++) {
      const o = (j + Y) % 2 ? 4 : 0;
      const sx = x + ((i * 8 + o) % 16), sy = y + j * 8;
      rect(g, sx, sy, 8, 1, '#a8977a'); rect(g, sx, sy, 1, 8, '#a8977a');
      px(g, sx + 1, sy + 1, '#dcc9a8');
      if (hash(X * 2 + i, Y * 2 + j, 4) < 0.3) px(g, sx + 3 + Math.floor(hash(X, Y, i + j) * 3), sy + 4, '#b5a283');
    }
  },
  '=': (g, x, y, X, Y, n) => {
    const horiz = n(0, -1) === '~' || n(0, 1) === '~';
    rect(g, x, y, 16, 16, C.o2);
    if (horiz) {
      for (let i = 0; i < 16; i += 4) { rect(g, x + i, y, 1, 16, C.o1); rect(g, x + i + 1, y, 1, 16, C.o3); }
      if (n(0, -1) === '~') { rect(g, x, y, 16, 2, C.o0); rect(g, x, y + 1, 16, 1, C.o1); }
      if (n(0, 1) === '~') { rect(g, x, y + 14, 16, 2, C.o0); }
    } else {
      for (let i = 0; i < 16; i += 4) { rect(g, x, y + i, 16, 1, C.o1); rect(g, x, y + i + 1, 16, 1, C.o3); }
      if (n(-1, 0) === '~') rect(g, x, y, 2, 16, C.o0);
      if (n(1, 0) === '~') rect(g, x + 14, y, 2, 16, C.o0);
    }
  },
  '-': (g, x, y, X, Y) => {
    rect(g, x, y, 16, 16, C.c2);
    speckle(g, x, y, X, Y, [C.c1, C.c3, C.c1], 12, 5);
    if (hash(X, Y, 15) < 0.3) { const sx = Math.floor(hash(X, Y, 16) * 11) + 2, sy = Math.floor(hash(X, Y, 17) * 11) + 2; rect(g, x + sx, y + sy, 2, 2, C.c3); px(g, x + sx, y + sy, C.c4); px(g, x + sx + 1, y + sy + 2, C.c1); }
  },
  ';': (g, x, y, X, Y) => {
    rect(g, x, y, 16, 16, C.r2);
    rect(g, x, y, 16, 1, C.r1); rect(g, x, y, 1, 16, C.r1);
    rect(g, x + 1, y + 1, 14, 1, C.r3);
    if (hash(X, Y, 18) < 0.35) { const sx = Math.floor(hash(X, Y, 19) * 10) + 3; for (let i = 0; i < 5; i++) px(g, x + sx + (i % 2), y + 4 + i * 2, C.r1); }
    speckle(g, x, y, X, Y, [C.r1, C.r3], 6, 6);
  },
  '%': (g, x, y, X, Y, n) => {
    ground[';'](g, x, y, X, Y, n);
    for (let i = 0; i < 7; i++) {
      const sx = Math.floor(hash(X, Y, 120 + i) * 13), sy = Math.floor(hash(X, Y, 130 + i) * 13);
      rect(g, x + sx, y + sy, 3, 2, i % 2 ? C.moss : C.moss2);
    }
  },
  '+': (g, x, y, X, Y) => {
    rect(g, x, y, 16, 16, C.g1);
    speckle(g, x, y, X, Y, [C.g0, C.o2, C.l2, C.g2], 18, 7);
  },
};

// ---------------------------------------------------------------- الماء
function water(g, x, y, X, Y, n) {
  rect(g, x, y, 16, 16, C.w1);
  speckle(g, x, y, X, Y, [C.w2, C.w0], 6, 8);
  const land = (dx, dy) => { const t = n(dx, dy); return t !== '~' && t !== null && t !== '='; };
  if (land(0, -1)) { rect(g, x, y, 16, 3, C.w0); rect(g, x, y + 3, 16, 1, C.w2); }
  if (land(0, 1)) { rect(g, x, y + 14, 16, 2, C.w3); px(g, x + 3, y + 13, C.w4); px(g, x + 10, y + 13, C.w4); }
  if (land(-1, 0)) { rect(g, x, y, 2, 16, C.w0); }
  if (land(1, 0)) { rect(g, x + 14, y, 2, 16, C.w2); }
}

// ---------------------------------------------------------------- الأشجار (رسمة كاملة تنقسم بين الطبقتين)
const treeCache = {};
function palmSprite(v) {
  const key = 'palm' + v;
  if (treeCache[key]) return treeCache[key];
  const c = mkCanvas(36, 48), g = ctxOf(c);
  const lean = v % 3 - 1;
  // جذع
  for (let i = 0; i < 26; i++) {
    const tx = 17 + Math.round(lean * i / 10), ty = 46 - i;
    rect(g, tx - 2, ty, 5, 1, C.ink);
    rect(g, tx - 1, ty, 3, 1, i % 3 === 0 ? C.o1 : C.o2);
    px(g, tx - 1, ty, i % 3 === 0 ? C.o2 : C.o3);
  }
  const cx = 17 + Math.round(lean * 26 / 10), cy = 20;
  // سعف
  const fronds = [[-1, -0.35], [1, -0.35], [-1, 0.35], [1, 0.35], [-0.3, -1], [0.3, -1], [-0.85, 0.85], [0.85, 0.85]];
  for (let pass = 0; pass < 2; pass++) {
    for (const [dx, dy] of fronds) {
      for (let i = 0; i < 15; i++) {
        const droop = i * i * 0.04;
        const fx = Math.round(cx + dx * i), fy = Math.round(cy + dy * i * 0.7 + droop);
        if (pass === 0) rect(g, fx - 1, fy - 1, 3, 3, C.ink);
        else { px(g, fx, fy, i < 4 ? C.p1 : C.p2); if (i % 2) px(g, fx, fy + 1, C.p1); if (i % 3 === 0) px(g, fx, fy - 1, C.p3); }
      }
    }
  }
  disc(g, cx, cy, 3, C.ink); disc(g, cx, cy, 2, C.p1); px(g, cx - 1, cy - 1, C.p3);
  // تمر
  for (const [dx, dy] of [[-2, 3], [0, 4], [2, 3]]) { px(g, cx + dx, cy + dy, C.f1); px(g, cx + dx, cy + dy + 1, C.f0); }
  treeCache[key] = c;
  return c;
}
function sidrSprite(v, dead) {
  const key = (dead ? 'dead' : 'sidr') + v;
  if (treeCache[key]) return treeCache[key];
  const c = mkCanvas(32, 40), g = ctxOf(c);
  // جذع
  rect(g, 13, 26, 6, 13, C.ink); rect(g, 14, 26, 4, 12, dead ? C.x1 : C.o1); rect(g, 14, 26, 1, 12, dead ? C.x2 : C.o2);
  rect(g, 12, 37, 8, 2, C.ink);
  if (dead) {
    const br = [[16, 26, 6, 12], [16, 24, 24, 14], [16, 22, 12, 8], [18, 18, 22, 6], [15, 20, 9, 16]];
    for (const [x0, y0, x1, y1] of br) {
      const n = 12;
      for (let i = 0; i <= n; i++) { const x = Math.round(x0 + (x1 - x0) * i / n), y = Math.round(y0 + (y1 - y0) * i / n); rect(g, x - 1, y - 1, 3, 3, C.ink); }
      for (let i = 0; i <= n; i++) { const x = Math.round(x0 + (x1 - x0) * i / n), y = Math.round(y0 + (y1 - y0) * i / n); px(g, x, y, C.x2); }
    }
    px(g, 6, 12, C.x5); px(g, 24, 14, C.x5); px(g, 22, 6, C.x4);
  } else {
    const blobs = [[16, 16, 11], [9, 20, 7], [23, 20, 7], [12, 10, 7], [20, 10, 7], [16, 22, 8]];
    for (const [x, y, r] of blobs) disc(g, x, y, r + 1, C.ink);
    for (const [x, y, r] of blobs) disc(g, x, y, r, C.l1);
    for (const [x, y, r] of blobs) disc(g, x - 1, y - 2, r - 2, C.l2);
    for (const [x, y, r] of blobs) disc(g, x - 2, y - 3, Math.max(1, r - 5), C.l3);
    for (let i = 0; i < 10; i++) px(g, 6 + Math.floor(hash(v, i, 3) * 20), 6 + Math.floor(hash(v, i, 4) * 16), C.l4);
    for (let i = 0; i < 4; i++) px(g, 8 + Math.floor(hash(v, i, 5) * 16), 12 + Math.floor(hash(v, i, 6) * 12), C.red2);
  }
  treeCache[key] = c;
  return c;
}
function stalagmite(v) {
  const key = 'stal' + v;
  if (treeCache[key]) return treeCache[key];
  const c = mkCanvas(16, 28), g = ctxOf(c);
  oval(g, 8, 26, 7, 2, 'rgba(0,0,0,.4)');
  const h = 18 + (v % 3) * 3;
  for (let i = 0; i < h; i++) {
    const w = Math.max(1, Math.round((i / h) * 6));
    const y = 26 - h + i;
    rect(g, 8 - w - 1, y, w * 2 + 2, 1, C.ink);
    rect(g, 8 - w, y, w * 2, 1, C.c3);
    px(g, 8 - w, y, C.c4);
    if (w > 1) px(g, 8 + w - 1, y, C.c2);
  }
  treeCache[key] = c;
  return c;
}
function pillarSprite(broken) {
  const key = 'pillar' + broken;
  if (treeCache[key]) return treeCache[key];
  const c = mkCanvas(16, 36), g = ctxOf(c);
  const top = broken ? 12 : 2;
  rect(g, 2, 30, 12, 6, C.ink); rect(g, 3, 30, 10, 5, C.r2); rect(g, 3, 30, 10, 1, C.r3);
  rect(g, 4, top, 8, 30 - top, C.ink); rect(g, 5, top, 6, 30 - top, C.r3);
  rect(g, 5, top, 1, 30 - top, C.r4); rect(g, 10, top, 1, 30 - top, C.r1); rect(g, 8, top, 1, 30 - top, C.r2);
  if (!broken) { rect(g, 2, 0, 12, 4, C.ink); rect(g, 3, 1, 10, 2, C.r3); rect(g, 3, 1, 10, 1, C.r4); }
  else { px(g, 5, top, C.ink); px(g, 7, top + 1, C.ink); rect(g, 8, top, 3, 1, C.ink); }
  for (let y = top + 4; y < 28; y += 7) px(g, 6, y, C.moss2);
  treeCache[key] = c;
  return c;
}
function wellSprite() {
  if (treeCache.well) return treeCache.well;
  const c = mkCanvas(16, 28), g = ctxOf(c);
  oval(g, 8, 25, 8, 3, 'rgba(0,0,0,.3)');
  // عمودان وسقف
  rect(g, 1, 4, 2, 18, C.ink); rect(g, 13, 4, 2, 18, C.ink);
  px(g, 1, 5, C.o2); rect(g, 13, 5, 1, 16, C.o2);
  rect(g, 0, 2, 16, 3, C.ink); rect(g, 1, 2, 14, 2, C.o2); rect(g, 1, 2, 14, 1, C.o3);
  rect(g, 7, 5, 1, 9, '#c9b89a');
  rect(g, 6, 13, 3, 3, C.o1);
  // الحوض
  oval(g, 8, 21, 8, 5, C.ink); oval(g, 8, 21, 7, 4, C.t2); oval(g, 8, 20, 5, 2, C.w0); rect(g, 1, 21, 14, 3, C.t2);
  for (let x = 2; x < 15; x += 3) px(g, x, 22, C.t1);
  rect(g, 1, 20, 14, 1, C.t3);
  treeCache.well = c;
  return c;
}

// ---------------------------------------------------------------- أجسام بخانة واحدة
function boulder(g, x, y, X, Y) {
  oval(g, x + 8, y + 13, 7, 2, 'rgba(0,0,0,.3)');
  disc(g, x + 8, y + 9, 6, C.ink);
  disc(g, x + 8, y + 9, 5, C.t2);
  disc(g, x + 7, y + 7, 3, C.t3);
  px(g, x + 6, y + 6, C.t4); px(g, x + 10, y + 12, C.t1); px(g, x + 11, y + 11, C.t1);
  if (hash(X, Y, 20) < 0.5) { px(g, x + 9, y + 5, C.moss2); px(g, x + 10, y + 5, C.moss); }
}
function bushTile(g, x, y) {
  oval(g, x + 8, y + 14, 7, 2, 'rgba(0,0,0,.3)');
  disc(g, x + 8, y + 9, 7, C.ink); disc(g, x + 8, y + 9, 6, C.l1); disc(g, x + 7, y + 7, 4, C.l2); disc(g, x + 6, y + 6, 2, C.l3);
  px(g, x + 11, y + 9, C.l3); px(g, x + 5, y + 5, C.l4);
}
function crates(g, x, y, X, Y) {
  if (hash(X, Y, 21) < 0.5) {
    rect(g, x + 1, y + 2, 14, 13, C.ink); rect(g, x + 2, y + 3, 12, 11, C.o2);
    rect(g, x + 2, y + 3, 12, 1, C.o3); rect(g, x + 2, y + 8, 12, 1, C.o1); rect(g, x + 7, y + 3, 1, 11, C.o1);
  } else {
    oval(g, x + 8, y + 14, 6, 2, 'rgba(0,0,0,.3)');
    rect(g, x + 3, y + 1, 10, 14, C.ink); rect(g, x + 4, y + 1, 8, 13, C.o2); rect(g, x + 4, y + 1, 2, 13, C.o3);
    rect(g, x + 3, y + 4, 10, 1, C.t1); rect(g, x + 3, y + 11, 10, 1, C.t1); rect(g, x + 4, y + 1, 8, 1, C.o1);
  }
}
function fence(g, x, y, n) {
  const L =n(-1, 0) === 'F', R = n(1, 0) === 'F', U = n(0, -1) === 'F', D = n(0, 1) === 'F';
  if (L || R || (!U && !D)) {
    const x0 = L ? 0 : 6, x1 = R ? 16 : 10;
    rect(g, x + x0, y + 5, x1 - x0, 3, C.ink); rect(g, x + x0, y + 6, x1 - x0, 1, C.o3);
    rect(g, x + x0, y + 10, x1 - x0, 3, C.ink); rect(g, x + x0, y + 11, x1 - x0, 1, C.o2);
  }
  if (U || D) {
    const y0 = U ? 0 : 3, y1 = D ? 16 : 15;
    rect(g, x + 6, y + y0, 4, y1 - y0, C.ink); rect(g, x + 7, y + y0, 2, y1 - y0, C.o3);
  }
  rect(g, x + 6, y + 3, 4, 12, C.ink); rect(g, x + 7, y + 4, 2, 10, C.o3); px(g, x + 7, y + 4, C.o4);
}

// ---------------------------------------------------------------- الجدران (جرف / كهف / أطلال)
function wallBlock(g, x, y, X, Y, n, self, pal) {
  const below = n(0, 1), above = n(0, -1);
  const face = below !== self && below !== null;
  const [k, a, b, c, d] = pal;
  if (!face) {
    // سطح الجدار من فوق
    rect(g, x, y, 16, 16, a);
    speckle(g, x, y, X, Y, [b, k], 10, 30);
    if (n(-1, 0) !== self && n(-1, 0) !== null) rect(g, x, y, 2, 16, k);
    if (n(1, 0) !== self && n(1, 0) !== null) rect(g, x + 14, y, 2, 16, k);
    if (above !== self && above !== null) { rect(g, x, y, 16, 2, k); rect(g, x, y + 2, 16, 1, c); }
  } else {
    // واجهة الجدار
    rect(g, x, y, 16, 16, b);
    if (self === 'X') {
      for (let j = 0; j < 4; j++) {
        const o = (j + X) % 2 ? 4 : 0;
        rect(g, x, y + j * 4, 16, 1, a);
        for (let i = o; i < 16; i += 8) rect(g, x + i, y + j * 4, 1, 4, a);
        rect(g, x, y + j * 4 + 1, 16, 1, c);
      }
    } else {
      for (let j = 0; j < 5; j++) {
        const yy = 2 + j * 3 + Math.floor(hash(X, Y, j) * 2);
        rect(g, x, y + yy, 16, 1, a);
        rect(g, x + Math.floor(hash(X, Y, j + 9) * 12), y + yy - 1, 3, 1, c);
      }
    }
    rect(g, x, y + 14, 16, 2, k);
    if (above !== self) { rect(g, x, y, 16, 2, k); rect(g, x, y + 2, 16, 1, d); }
    else rect(g, x, y, 16, 1, d);
    if (n(-1, 0) !== self && n(-1, 0) !== null) rect(g, x, y, 1, 16, k);
    if (n(1, 0) !== self && n(1, 0) !== null) rect(g, x + 15, y, 1, 16, k);
    if (self === '#' && hash(X, Y, 40) < 0.4) { px(g, x + 4, y + 3, C.moss2); px(g, x + 5, y + 3, C.moss); px(g, x + 11, y + 8, C.moss2); }
  }
}
const PAL_CLIFF = [C.ink, C.t1, C.t2, C.t3, C.t4];
const PAL_CAVE = [C.c0, C.c1, C.c3, C.c4, '#7a6c96'];
const PAL_RUIN = [C.ink, C.r1, C.r2, C.r3, C.r4];
const PAL_CAVE_TOP = [C.c0, C.c0, C.c1, C.c2, C.c3];

// ---------------------------------------------------------------- البيوت (طين وسطوح مستوية)
function roof(g, x, y, X, Y, n) {
  rect(g, x, y, 16, 16, '#b98457');
  speckle(g, x, y, X, Y, [C.m1, '#c99466', '#a8764c'], 12, 40);
  const edge = (dx, dy) => n(dx, dy) !== 'R';
  // حافة السطح (دروة) فاتحة ومرفوعة
  if (edge(0, -1)) { rect(g, x, y, 16, 4, C.m4); rect(g, x, y, 16, 1, C.ink); rect(g, x, y + 4, 16, 1, C.m0); for (let i = 1; i < 16; i += 5) rect(g, x + i, y + 1, 2, 1, C.m3); }
  if (edge(-1, 0)) { rect(g, x, y, 4, 16, C.m4); rect(g, x, y, 1, 16, C.ink); rect(g, x + 4, y + (edge(0, -1) ? 4 : 0), 1, 16, C.m0); }
  if (edge(1, 0)) { rect(g, x + 12, y, 4, 16, C.m3); rect(g, x + 15, y, 1, 16, C.ink); rect(g, x + 11, y + (edge(0, -1) ? 4 : 0), 1, 16, '#a8764c'); }
  if (edge(0, 1)) { rect(g, x, y + 12, 16, 4, C.m4); rect(g, x, y + 11, 16, 1, '#a8764c'); }
  const inner = !edge(0, -1) && !edge(0, 1) && !edge(-1, 0) && !edge(1, 0);
  const k = hash(X, Y, 41);
  if (k < 0.18) { rect(g, x + 4, y + 5, 7, 5, C.m0); rect(g, x + 5, y + 5, 5, 4, C.o2); px(g, x + 5, y + 5, C.o3); }
  else if (k < 0.32) { oval(g, x + 8, y + 9, 3, 3, C.ink); oval(g, x + 8, y + 9, 2, 2, '#c8703a'); px(g, x + 7, y + 7, '#e8a070'); }
  else if (k < 0.42 && inner) { rect(g, x + 2, y + 3, 12, 9, '#8e2a2a'); rect(g, x + 3, y + 4, 10, 7, '#c23b3b'); for (let i = 4; i < 12; i += 3) px(g, x + i, y + 7, C.gold); }
}
function wallTile(g, x, y, X, Y, n, door) {
  rect(g, x, y, 16, 16, C.m2);
  for (let j = 0; j < 4; j++) {
    const o = (j % 2) * 4;
    rect(g, x, y + j * 4 + 3, 16, 1, C.m1);
    for (let i = o; i < 16; i += 8) rect(g, x + i, y + j * 4, 1, 3, C.m1);
  }
  rect(g, x, y, 16, 2, C.m0);
  rect(g, x, y + 15, 16, 1, C.ink);
  if (n(-1, 0) !== 'W' && n(-1, 0) !== 'D') rect(g, x, y, 1, 16, C.ink);
  if (n(1, 0) !== 'W' && n(1, 0) !== 'D') rect(g, x + 15, y, 1, 16, C.ink);
  if (door) {
    rect(g, x + 3, y + 3, 10, 13, C.ink);
    rect(g, x + 4, y + 5, 8, 11, C.o2);
    rect(g, x + 5, y + 4, 6, 1, C.o2);
    rect(g, x + 7, y + 5, 1, 11, C.o1); rect(g, x + 4, y + 9, 8, 1, C.o1);
    px(g, x + 9, y + 11, C.gold);
    rect(g, x + 2, y + 14, 12, 2, C.t3);
  } else if (hash(X, Y, 42) < 0.45) {
    rect(g, x + 5, y + 5, 6, 6, C.ink);
    rect(g, x + 6, y + 6, 4, 4, '#2a1d30');
    rect(g, x + 8, y + 6, 1, 4, C.o2); rect(g, x + 6, y + 8, 4, 1, C.o2);
    rect(g, x + 5, y + 11, 6, 1, C.m4);
  }
}

// ---------------------------------------------------------------- بناء طبقتي الخريطة
export function renderMap(map) {
  const W = map.w * TILE, H = map.h * TILE;
  const base = mkCanvas(W, H), top = mkCanvas(W, H);
  const g = ctxOf(base), gt = ctxOf(top);
  const at = (x, y) => (x < 0 || y < 0 || x >= map.w || y >= map.h) ? null : map.tiles[y][x];
  const groundOf = (x, y) => {
    const t = at(x, y);
    if (t === null) return null;
    return GROUND.has(t) ? t : map.under[y][x];
  };
  // 1) الأرض
  for (let y = 0; y < map.h; y++) for (let x = 0; x < map.w; x++) {
    const t = at(x, y), n = (dx, dy) => at(x + dx, y + dy);
    const px0 = x * TILE, py0 = y * TILE;
    if (t === '~') water(g, px0, py0, x, y, n);
    else if (t === 'C' || t === 'X' || t === '#' || t === 'R' || t === 'W' || t === 'D') continue;
    else { const gr = groundOf(x, y); (ground[gr] || ground['.'])(g, px0, py0, x, y, n); }
  }
  // 2) حواف العشب فوق الرمل/التراب
  for (let y = 0; y < map.h; y++) for (let x = 0; x < map.w; x++) {
    const gr = groundOf(x, y);
    if (gr !== '.' && gr !== ',' && gr !== '"') continue;
    for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
      const ng = groundOf(x + dx, y + dy);
      if (ng !== 's' && ng !== ':' && ng !== '_') continue;
      for (let i = 0; i < 16; i += 2) {
        const len = 1 + Math.floor(hash(x * 3 + dx, y * 3 + dy, i) * 3);
        const col = hash(x, y, i + 200) < 0.5 ? C.g2 : C.g1;
        if (dx === 1) rect(g, (x + 1) * TILE, y * TILE + i, len, 2, col);
        if (dx === -1) rect(g, x * TILE - len, y * TILE + i, len, 2, col);
        if (dy === 1) rect(g, x * TILE + i, (y + 1) * TILE, 2, len, col);
        if (dy === -1) rect(g, x * TILE + i, y * TILE - len, 2, len, col);
      }
    }
  }
  // ظل البيوت على الأرض (الشمس من الغرب)
  const house = t => t === 'R' || t === 'W' || t === 'D';
  for (let y = 0; y < map.h; y++) for (let x = 0; x < map.w; x++) {
    if (house(at(x, y))) continue;
    g.fillStyle = 'rgba(40,20,10,.28)';
    if (house(at(x - 1, y))) g.fillRect(x * TILE, y * TILE + (house(at(x - 1, y - 1)) ? 0 : 6), 6, house(at(x - 1, y - 1)) ? 16 : 10);
    if (at(x, y - 1) === 'W' || at(x, y - 1) === 'D') g.fillRect(x * TILE, y * TILE, 16, 3);
  }
  // 3) الجدران والأجسام
  const isDark = !!map.def.dark;
  for (let y = 0; y < map.h; y++) for (let x = 0; x < map.w; x++) {
    const t = at(x, y), n = (dx, dy) => at(x + dx, y + dy);
    const X = x * TILE, Y = y * TILE;
    switch (t) {
      case '#': wallBlock(g, X, Y, x, y, n, '#', PAL_CLIFF); break;
      case 'C': wallBlock(g, X, Y, x, y, n, 'C', (n(0, 1) === 'C' || n(0, 1) === null) ? PAL_CAVE_TOP : PAL_CAVE); break;
      case 'X': wallBlock(g, X, Y, x, y, n, 'X', PAL_RUIN); break;
      case 'R': roof(g, X, Y, x, y, n); break;
      case 'W': wallTile(g, X, Y, x, y, n, false); break;
      case 'D': wallTile(g, X, Y, x, y, n, true); break;
      case 'o': boulder(g, X, Y, x, y); break;
      case 'B': bushTile(g, X, Y); break;
      case 'c': crates(g, X, Y, x, y); break;
      case 'F': fence(g, X, Y, n); break;
    }
  }
  // 4) الأجسام الطويلة (ترتيب من فوق لتحت حتى تتداخل صح)
  for (let y = 0; y < map.h; y++) for (let x = 0; x < map.w; x++) {
    const t = at(x, y);
    let spr = null;
    if (t === 'P') spr = palmSprite(Math.floor(hash(x, y, 300) * 6));
    else if (t === 'T') spr = sidrSprite(Math.floor(hash(x, y, 301) * 5), false);
    else if (t === 'Y') spr = sidrSprite(Math.floor(hash(x, y, 302) * 3), true);
    else if (t === '^') spr = stalagmite(Math.floor(hash(x, y, 303) * 3));
    else if (t === 'I') spr = pillarSprite(hash(x, y, 304) < 0.35);
    else if (t === 'w') spr = wellSprite();
    if (!spr) continue;
    const sx = x * TILE + 8 - (spr.width >> 1), sy = (y + 1) * TILE - spr.height;
    const split = spr.height - TILE; // الجزء السفلي على الأرض
    // ظل
    if (t === 'P' || t === 'T') oval(g, x * TILE + 8, y * TILE + 14, 7, 2, 'rgba(0,0,0,.28)');
    g.drawImage(spr, 0, split, spr.width, TILE, sx, sy + split, spr.width, TILE);
    gt.drawImage(spr, 0, 0, spr.width, split, sx, sy, spr.width, split);
  }
  // 5) زخارف خاصة (فوهة الكهف)
  for (const m of map.marks) {
    if (m.spec.t === 'exit' && m.spec.to === 'cave') {
      const X = m.x * TILE, Y = m.y * TILE;
      g.fillStyle = C.ink; g.fillRect(X - 3, Y - 10, 22, 26);
      g.fillStyle = '#05030a'; g.fillRect(X - 1, Y - 8, 18, 24);
      g.fillStyle = '#0e0a16'; g.fillRect(X + 1, Y - 6, 14, 22);
      rect(g, X - 3, Y - 12, 22, 3, C.t1); rect(g, X - 4, Y - 11, 2, 26, C.t1); rect(g, X + 18, Y - 11, 2, 26, C.t1);
    }
  }
  if (isDark) {
    // تعتيم خفيف لحواف الكهف
    g.fillStyle = 'rgba(0,0,0,0.12)'; g.fillRect(0, 0, W, H);
  }
  return { base, top };
}

// حركة الماء (تُرسم كل إطار للخانات الظاهرة فقط)
export function drawWaterFx(g, map, cam, t, vw, vh) {
  const x0 = Math.max(0, Math.floor(cam.x / TILE)), y0 = Math.max(0, Math.floor(cam.y / TILE));
  const x1 = Math.min(map.w - 1, Math.floor((cam.x + vw) / TILE)), y1 = Math.min(map.h - 1, Math.floor((cam.y + vh) / TILE));
  for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) {
    if (map.tiles[y][x] !== '~') continue;
    const ph = hash(x, y, 77) * 6.28;
    const k = Math.sin(t * 1.6 + ph);
    if (k > 0.2) {
      const sx = Math.round(x * TILE - cam.x + 3 + hash(x, y, 78) * 8 + k * 2), sy = Math.round(y * TILE - cam.y + 5 + hash(x, y, 79) * 7);
      g.fillStyle = k > 0.8 ? C.w4 : C.w3;
      g.fillRect(sx, sy, 3, 1);
    }
  }
}
