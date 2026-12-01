// كل الرسوم مرسومة هنا بكسل ببكسل: الشخصيات، المخلوقات، الأغراض، والأجسام.
import { C, mkCanvas, ctxOf, art, flipX, rect, px, oval, disc, rgba } from './gfx.js';

// ---------------------------------------------------------------- الشخصيات
// O حد  S جلد  s ظل الجلد  E عين  Q شعر  q ظل الشعر  H غطاء رأس  h ظله
// A لون مميز  G لحية  C قماش  c ظل القماش  P سروال  B حذاء
const HEADS = {
  short: {
    down: [
      '................', '.....OOOOOO.....', '....OQQQQQQO....', '...OQQQQQQQqO...',
      '...OQQQQQQQQO...', '...OQQSSSSQQO...', '...OQSESSESQO...', '...OSSESSESSO...',
      '....OsSSSSsO....'],
    up: [
      '................', '.....OOOOOO.....', '....OQQQQQQO....', '...OQQQQQQQQO...',
      '...OQQQQQQQQO...', '...OQQQQQQQQO...', '...OQqQQQQqQO...', '...OqQQQQQQqO...',
      '....OsSSSSsO....'],
    side: [
      '................', '.....OOOOOO.....', '....OQQQQQQO....', '...OQQQQQQQQO...',
      '...OQQQQQQQQO...', '...OSSQQQQQQO...', '...OSESQQQQqO...', '..OSSESSSQQqO...',
      '...OsSSSSSqO....'],
  },
  scarf: {
    down: [
      '................', '.....OOOOOO.....', '....OHHHHHHO....', '...OHHHHHHHHO...',
      '...OHHhhhhHHO...', '...OHhSSSShHO...', '...OHSESSESHO...', '...OHSESSESHO...',
      '...OHHsSSsHHO...', '..OHHHHHHHHHHO..'],
    up: [
      '................', '.....OOOOOO.....', '....OHHHHHHO....', '...OHHHHHHHHO...',
      '...OHHHHHHHHO...', '...OHHHHHHHHO...', '...OHhHHHHhHO...', '...OHHhHHhHHO...',
      '...OHHHHHHHHO...', '..OHhHHHHHHhHO..'],
    side: [
      '................', '.....OOOOOO.....', '....OHHHHHHO....', '...OHHHHHHHHO...',
      '...OHhHHHHHHO...', '...OSShHHHHHO...', '...OSESHHHHhO...', '..OSSESHHHHhO...',
      '...OSSSHHHHhO...', '...OHHHHHHHHHO..'],
  },
  turban: {
    down: [
      '................', '....OOOOOOOO....', '...OHHhHHhHHO...', '..OHhHHhHHhHHO..',
      '..OHHHHAAHHHHO..', '...OSSSSSSSSO...', '...OSSESSESSO...', '...OSSESSESSO...',
      '....OsSSSSsO....'],
    up: [
      '................', '....OOOOOOOO....', '...OHHhHHhHHO...', '..OHhHHhHHhHHO..',
      '..OHHhHHhHHhHO..', '...OQQQQQQQQO...', '...OQQQQQQQQO...', '...OqQQQQQQqO...',
      '....OsSSSSsO....'],
    side: [
      '................', '....OOOOOOOO....', '...OHHhHHhHHO...', '..OHHhHHhHHhHO..',
      '..OAHHHHhHHHHO..', '...OSSSQQQQQO...', '...OSESSQQQQO...', '..OSSESSSQQQO...',
      '...OsSSSSShO....'],
  },
  bandana: {
    down: [
      '................', '.....OOOOOO.....', '....OQQQQQQO....', '...OHHHHHHHHO...',
      '...OhHHHHHHhO...', '...OQQSSSSQQO...', '...OQSESSESQO...', '...OSSESSESSO...',
      '....OsSSSSsO....'],
    up: [
      '................', '.....OOOOOO.....', '....OQQQQQQO....', '...OHHHHHHHHO...',
      '...OHhHHHHhHO...', '...OQQQQQQQQO...', '...OQQqQQqQQO...', '...OQQQQQQQQO...',
      '....OQQQQQQO....', '......OQQO......', '......OqqO......'],
    side: [
      '................', '.....OOOOOO.....', '....OQQQQQQO....', '...OHHHHHHHHO...',
      '...OHHHHHhHHO...', '...OSSQQQQQQOO..', '...OSESQQQQQOqO.', '..OSSESSSQQQOqO.',
      '...OsSSSSSqO.OO.'],
  },
  hood: {
    down: [
      '................', '.....OOOOOO.....', '....OHHHHHHO....', '...OHHHHHHHHO...',
      '..OHHhhhhhhHHO..', '..OHhOOOOOOhHO..', '..OHhOEOOEOhHO..', '..OHhOOOOOOhHO..',
      '..OHHhOOOOhHHO..', '..OHHHHHHHHHHO..'],
    up: [
      '................', '.....OOOOOO.....', '....OHHHHHHO....', '...OHHHHHHHHO...',
      '..OHHHHHHHHHHO..', '..OHHhHHHHhHHO..', '..OHHHhHHhHHHO..', '..OHHHHHHHHHHO..',
      '..OhHHHHHHHHhO..', '..OHHHHHHHHHHO..'],
    side: [
      '................', '.....OOOOOO.....', '....OHHHHHHO....', '...OHHHHHHHHO...',
      '..OHhhhHHHHHHO..', '..OOOOhHHHHHHO..', '..OEOOhHHHHHhO..', '..OOOOhHHHHHhO..',
      '..OHhhHHHHHHhO..', '..OHHHHHHHHHHO..'],
  },
  cap: {
    down: [
      '................', '................', '.....OOOOOO.....', '....OHHHHHHO....',
      '...OHHHHHHHhO...', '...OSSSSSSSSO...', '...OSSESSESSO...', '...OGSSSSSSGO...',
      '....OGGGGGGO....', '.....OGGGGO.....'],
    up: [
      '................', '................', '.....OOOOOO.....', '....OHHHHHHO....',
      '...OHHHHHHHhO...', '...OQQQQQQQQO...', '...OQQQQQQQQO...', '...OGQQQQQQGO...',
      '....OsSSSSsO....'],
    side: [
      '................', '................', '.....OOOOOO.....', '....OHHHHHHO....',
      '...OHHHHHHHhO...', '...OSSSQQQQQO...', '...OSESSQQQQO...', '..OSSSSSSQQQO...',
      '...OGGGGSSQO....', '....OGGGO.......'],
  },
};
const BEARD = {
  down: { 8: '....OGGGGGGO....', 9: '.....OGGGGO.....' },
  side: { 8: '...OGGGGGhO.....', 9: '....OGGGO.......' },
  up: {},
};

const TORSO = {
  down: ['...OOCCCCCCOO...', '..OCCCCAACCCCO..', '..OSOCCAACCOSO..', '...OOAAAAAAOO...'],
  up: ['...OOCCCCCCOO...', '..OCCCCCCCCCCO..', '..OSOCCCCCCOSO..', '...OOAAAAAAOO...'],
  side: ['....OOCCCCOO....', '....OCCCCCCO....', '....OCSSCCCO....', '....OAAAAAAO....'],
};
const TORSO_ROBE = {
  down: ['...OOCCCCCCOO...', '..OCCCCAACCCCO..', '..OSOCCAACCOSO..', '...OCCCAACCCO...'],
  up: ['...OOCCCCCCOO...', '..OCCCCCCCCCCO..', '..OSOCCCCCCOSO..', '...OCCCCCCCCO...'],
  side: ['....OOCCCCOO....', '....OCCCCCCO....', '....OCSSCCCO....', '....OCCCCCCO....'],
};
const LEGS = {
  down: [
    ['....OPPPPPPO....', '....OPPOOPPO....', '....OBBOOBBO....'],
    ['....OPPPPPPO....', '....OBBOOPPO....', '.....OO.OBBO....'],
    ['....OPPPPPPO....', '....OPPOOBBO....', '....OBBO.OO.....'],
  ],
  side: [
    ['....OPPPPPPO....', '.....OPPPPO.....', '.....OBBBBO.....'],
    ['....OPPPPPPO....', '....OPPOOPPO....', '...OBBO..OBBO...'],
    ['....OPPPPPPO....', '.....OPPOPO.....', '....OBBOOBO.....'],
  ],
};
LEGS.up = LEGS.down;
const LEGS_ROBE = {
  down: [
    ['...OCCCCCCCCO...', '...OcCCCCCCcO...', '....OOBOOBOO....'],
    ['...OCCCCCCCCO...', '...OcCCCCCCcO...', '....OBOOOOOO....'],
    ['...OCCCCCCCCO...', '...OcCCCCCCcO...', '....OOOOOOBO....'],
  ],
  side: [
    ['...OCCCCCCCO....', '...OcCCCCCCO....', '....OBOOOOO.....'],
    ['...OCCCCCCCO....', '..OcCCCCCCCO....', '...OBOOOOOO.....'],
    ['...OCCCCCCCO....', '...OcCCCCCCO....', '....OOOOOBO.....'],
  ],
};
LEGS_ROBE.up = LEGS_ROBE.down;

function stamp(g, rows, colors, oy) {
  for (let y = 0; y < rows.length; y++) {
    const r = rows[y];
    if (!r) continue;
    for (let x = 0; x < r.length; x++) {
      const col = colors[r[x]];
      if (col) { g.fillStyle = col; g.fillRect(x, y + oy, 1, 1); }
    }
  }
}

export function buildChar(look) {
  const colors = {
    O: look.outline || C.ink, E: look.eye || C.ink,
    S: look.skin, s: look.skin2, Q: look.hair, q: look.hair2,
    H: look.hat, h: look.hat2, A: look.accent, G: look.beard,
    C: look.cloth, c: look.cloth2, P: look.pants || look.cloth2, B: look.boots || C.o0,
  };
  const head = HEADS[look.head];
  const torso = look.robe ? TORSO_ROBE : TORSO;
  const legs = look.robe ? LEGS_ROBE : LEGS;
  const out = {};
  for (const dir of ['down', 'up', 'side']) {
    out[dir] = [0, 1, 2].map(f => {
      const c = mkCanvas(16, 16), g = ctxOf(c);
      const dy = look.small ? 2 : 0;
      const lg = legs[dir][f];
      if (look.small) stamp(g, [lg[2]], colors, 15);
      else stamp(g, lg, colors, 13);
      stamp(g, torso[dir], colors, 9 + dy);
      stamp(g, head[dir], colors, dy);
      if (look.beard && look.head !== 'cap') {
        const b = BEARD[dir];
        for (const k in b) stamp(g, [b[k]], colors, +k + dy);
      }
      return c;
    });
  }
  return { down: out.down, up: out.up, left: out.side, right: out.side.map(flipX) };
}

export function portrait(sprites, bg) {
  const src = sprites.down[0];
  const s = 6, c = mkCanvas(12 * s, 13 * s), g = ctxOf(c);
  if (bg) { g.fillStyle = bg; g.fillRect(0, 0, c.width, c.height); }
  g.drawImage(src, 2, 0, 12, 13, 0, 0, 12 * s, 13 * s);
  return c;
}

export const LOOKS = {
  yazan: { head: 'short', skin: '#e8b48a', skin2: '#c98d64', hair: '#4a2e1f', hair2: '#2f1d14', cloth: C.teal, cloth2: '#1f6b66', accent: C.gold, pants: '#5e3a22', boots: C.o0 },
  ruqayya: { head: 'scarf', robe: true, skin: '#d9a27b', skin2: '#b07c58', hat: '#ebe3d2', hat2: '#bdb3a0', cloth: C.indigo, cloth2: '#2b3a70', accent: C.gold, boots: C.o0 },
  salma: { head: 'bandana', skin: '#c98d64', skin2: '#a06a48', hair: '#2a1a12', hair2: '#160d08', hat: C.red, hat2: '#8e2a2a', cloth: '#8a5a33', cloth2: '#5e3a22', accent: '#3a3646', pants: '#3a4766', boots: C.o0 },
  badran: { head: 'turban', robe: true, skin: '#d9a27b', skin2: '#b07c58', hair: '#1a100b', hair2: '#0d0805', hat: '#4b8f3a', hat2: '#2f6a33', accent: '#e8615a', beard: '#2a1a12', cloth: '#a8323e', cloth2: '#7a2430', boots: C.o0 },
  tamim: { head: 'short', small: true, skin: '#f1c9a5', skin2: '#d9a27b', hair: '#6b4226', hair2: '#4a2e1a', cloth: C.gold, cloth2: '#b8862a', accent: '#835330', pants: '#5e6b8a', boots: C.o0 },
  abusalem: { head: 'cap', robe: true, skin: '#b07c58', skin2: '#8a5c3d', hat: '#f4efe6', hat2: '#cfc6b6', hair: '#9c98a3', hair2: '#76727f', beard: '#dcd7cf', cloth: '#5e7f8f', cloth2: '#44606e', accent: '#c2bec8', boots: C.o0 },
  wadha: { head: 'scarf', robe: true, skin: '#e8b48a', skin2: '#c98d64', hat: '#a8323e', hat2: '#7a2430', cloth: '#6b7a3a', cloth2: '#4f5a2a', accent: C.gold, boots: C.o0 },
  nassar: { head: 'hood', robe: true, outline: C.x0, eye: C.x5, skin: '#9c7a8a', skin2: '#7a5a6a', hat: C.x1, hat2: C.x2, cloth: C.x1, cloth2: '#120a1e', accent: C.x3, boots: C.x0 },
};

// ---------------------------------------------------------------- المخلوقات
const FOX_COL = { O: C.ink, Y: '#e8a33a', y: '#b9772a', W: '#f6e7c6', I: '#f3a3a0', N: C.ink, E: C.ink, K: '#5a3820' };
const FOX = [
  ['................', '................', '.O...O..........', 'OIO.OIO.........', 'OIYOYIO.........',
   'OYYYYYYO........', 'OYEYYYYO.....OOO', 'NYYYYYYYO..OOKKO', '.OWWYYYYYOOYYYyO', '..OWYYYYYYYYYyO.',
   '...OYYYYYYYYYO..', '...OYYYYYYYYO...', '...OYYOOOYYO....', '...OYO..OYO.....', '...OO...OO......', '................'],
  ['................', '................', '.O...O..........', 'OIO.OIO.........', 'OIYOYIO.........',
   'OYYYYYYO........', 'OYEYYYYO.....OOO', 'NYYYYYYYO..OOKKO', '.OWWYYYYYOOYYYyO', '..OWYYYYYYYYYyO.',
   '...OYYYYYYYYYO..', '...OYYYYYYYYO...', '...OYYOOOYYO....', '..OYO....OYO....', '..OO......OO....', '................'],
];
const GOAT_COL = { O: C.ink, W: '#efe6d8', w: '#c9bca8', K: '#8a5a33', H: '#c9b89a', E: C.ink, N: '#e8a0a0' };
const GOAT = [
  ['................', '...O.O..........', '..OHOHO.........', '.OWWWWWO........', 'OWEWWWWO........',
   'OWWWWWWO.OOOOO..', 'ONWWWKWOOWWWWWOO', '.OOWWWWWWWKKWWWO', '..OWWWWWWKKKWWWO', '..OWWWWWWWWWWWO.',
   '..OwWWWWWWWWWwO.', '...OwOOOOOOOwO..', '...OWO....OWO...', '...OKO....OKO...', '...OO.....OO....', '................'],
  ['................', '...O.O..........', '..OHOHO.........', '.OWWWWWO........', 'OWEWWWWO........',
   'OWWWWWWO.OOOOO..', 'ONWWWKWOOWWWWWOO', '.OOWWWWWWWKKWWWO', '..OWWWWWWKKKWWWO', '..OWWWWWWWWWWWO.',
   '..OwWWWWWWWWWwO.', '...OwOOOOOOOwO..', '..OWO......OWO..', '..OKO......OKO..', '..OO.......OO...', '................'],
];
const BLOB_COL = { O: C.x0, D: C.x2, d: C.x1, L: C.x3, E: C.x5 };
const BLOB = [
  ['................', '................', '................', '................', '................',
   '.......O........', '......OLO.......', '.....OOLDOO.....', '....ODDLDDDO....', '...ODLDDDDDDO...',
   '..ODDDDDDDDDDO..', '..ODDEEDDEEDDO..', '..ODDEEDDEEDDO..', '..OdDDDDDDDDdO..', '...OddddddddO...', '....OOOOOOOO....'],
  ['................', '................', '................', '................', '................',
   '................', '................', '......OO........', '.....OLDO.......', '....OOLDDOO.....',
   '..OODLDDDDDOO...', '.ODDDDDDDDDDDDO.', '.ODDEEDDDDEEDDO.', '.ODDEEDDDDEEDDO.', '.OddDDDDDDDDddO.', '..OOOOOOOOOOOO..'],
];
const BAT_COL = { O: C.x0, D: C.x2, E: C.x5 };
const BAT = [
  ['................', '................', 'OO............OO', 'ODO..........ODO', 'ODDO..O..O..ODDO',
   'ODDDOODDDDOODDDO', '.ODDDDEDDEDDDDO.', '..ODDDDDDDDDDO..', '...OO.ODDO.OO...', '......OOOO......', '................', '................'],
  ['................', '................', '................', '................', '......O..O......',
   '.....ODDDDO.....', '.OOOODEDDEDOOOO.', 'ODDDDDDDDDDDDDDO', 'ODDO.ODDDDO.ODDO', 'OO....OOOO....OO', '................', '................'],
];
const WOLF_COL = { O: C.x0, D: C.x1, L: C.x3, E: C.x5 };
const WOLF = [
  ['................', '................', '................', '.O.O............', 'ODOD............',
   'ODDDO...........', 'OEDDDOOOOOOO....', 'ODDDDDLLLLDDOO..', '.OOODDDDDDDDDDOO', '...ODDDDDDDDDDDO',
   '...ODDDDDDDDDO.O', '...ODDOOOODDO...', '...ODO...ODO....', '...OO....OO.....', '................', '................'],
  ['................', '................', '................', '.O.O............', 'ODOD............',
   'ODDDO...........', 'OEDDDOOOOOOO....', 'ODDDDDLLLLDDOO..', '.OOODDDDDDDDDDOO', '...ODDDDDDDDDDDO',
   '...ODDDDDDDDDO.O', '...ODDOOOODDO...', '..ODO.....ODO...', '..OO......OO....', '................', '................'],
];

function pair(rowsList, colors) {
  const left = rowsList.map(r => art(r, colors));
  return { left, right: left.map(flipX) };
}

function golem(frame) {
  const c = mkCanvas(32, 32), g = ctxOf(c);
  const eye = frame ? '#8ff8ff' : '#2a6b70';
  // ظل
  oval(g, 16, 30, 13, 2, 'rgba(0,0,0,.35)');
  // أذرع
  oval(g, 4, 20, 4, 8, C.ink); oval(g, 28, 20, 4, 8, C.ink);
  oval(g, 4, 20, 3, 7, C.t1); oval(g, 28, 20, 3, 7, C.t1);
  oval(g, 4, 18, 2, 4, C.t2); oval(g, 28, 18, 2, 4, C.t2);
  // جسم
  oval(g, 16, 21, 12, 9, C.ink);
  oval(g, 16, 21, 11, 8, C.t2);
  oval(g, 16, 24, 10, 5, C.t1);
  oval(g, 14, 18, 6, 3, C.t3);
  // رأس
  rect(g, 9, 3, 14, 12, C.ink); rect(g, 10, 2, 12, 1, C.ink);
  rect(g, 10, 4, 12, 10, C.t2); rect(g, 10, 4, 12, 2, C.t3);
  rect(g, 10, 12, 12, 2, C.t1);
  // عيون
  rect(g, 12, 8, 3, 2, eye); rect(g, 17, 8, 3, 2, eye);
  // نقوش
  const rune = frame ? '#5fe0e8' : '#2a5a60';
  rect(g, 15, 19, 2, 6, rune); rect(g, 12, 21, 8, 1, rune); px(g, 13, 23, rune); px(g, 18, 23, rune);
  // طحلب
  for (const [x, y] of [[10, 4], [11, 4], [12, 3], [19, 4], [20, 4], [21, 5], [6, 13], [7, 12], [25, 13], [26, 12], [8, 15]]) px(g, x, y, C.moss2);
  for (const [x, y] of [[13, 3], [11, 5], [20, 5], [7, 14], [24, 14]]) px(g, x, y, C.moss);
  // أقدام
  rect(g, 8, 28, 6, 3, C.ink); rect(g, 18, 28, 6, 3, C.ink);
  rect(g, 9, 28, 4, 2, C.t1); rect(g, 19, 28, 4, 2, C.t1);
  return c;
}

function ghoul(frame) {
  const W = 44, H = 44, c = mkCanvas(W, H), g = ctxOf(c);
  const wob = [0, 1, 0, -1][frame % 4];
  oval(g, 22, 41, 16, 3, 'rgba(0,0,0,.45)');
  // ذيول الظل
  for (let i = 0; i < 7; i++) {
    const x = 8 + i * 5, len = 6 + ((i + frame) % 3) * 2;
    rect(g, x, 32, 4, len, C.x0); rect(g, x + 1, 32, 2, len - 1, C.x1);
  }
  // أذرع ومخالب
  oval(g, 6, 24 + wob, 5, 9, C.x0); oval(g, 38, 24 - wob, 5, 9, C.x0);
  oval(g, 6, 24 + wob, 4, 8, C.x2); oval(g, 38, 24 - wob, 4, 8, C.x2);
  for (let i = 0; i < 3; i++) { rect(g, 3 + i * 2, 32 + wob, 1, 4, C.x4); rect(g, 35 + i * 2, 32 - wob, 1, 4, C.x4); }
  // جسم
  oval(g, 22, 24, 15, 13, C.x0);
  oval(g, 22, 24, 14, 12, C.x1);
  oval(g, 22, 27, 12, 8, C.x2);
  oval(g, 18, 18, 7, 4, C.x3);
  // قرون
  for (let i = 0; i < 8; i++) {
    rect(g, 9 + i, 12 - i - (i > 4 ? (i - 4) : 0), 2, 2, C.x0);
    rect(g, 33 - i, 12 - i - (i > 4 ? (i - 4) : 0), 2, 2, C.x0);
    px(g, 10 + i, 12 - i - (i > 4 ? (i - 4) : 0), C.x3);
    px(g, 33 - i, 12 - i - (i > 4 ? (i - 4) : 0), C.x3);
  }
  // عيون
  rect(g, 13, 17, 6, 3, C.x5); rect(g, 25, 17, 6, 3, C.x5);
  rect(g, 15, 18, 2, 1, '#ffffff'); rect(g, 27, 18, 2, 1, '#ffffff');
  px(g, 13, 17, C.x0); px(g, 30, 17, C.x0);
  // فم
  rect(g, 14, 24, 16, 4, C.x0);
  for (let i = 0; i < 6; i++) { px(g, 15 + i * 3, 24, '#d8cfe8'); px(g, 16 + i * 3, 27, '#d8cfe8'); }
  return c;
}

// ---------------------------------------------------------------- الأجسام
export function lanternTower(lit, t = 0) {
  const c = mkCanvas(24, 48), g = ctxOf(c);
  oval(g, 12, 46, 11, 2, 'rgba(0,0,0,.35)');
  // قاعدة حجرية
  rect(g, 1, 38, 22, 9, C.ink); rect(g, 2, 39, 20, 7, C.t2); rect(g, 2, 39, 20, 2, C.t3); rect(g, 2, 44, 20, 2, C.t1);
  rect(g, 4, 33, 16, 6, C.ink); rect(g, 5, 34, 14, 4, C.t3); rect(g, 5, 34, 14, 1, C.t4);
  for (let x = 4; x < 22; x += 5) px(g, x, 42, C.t1);
  // عمود
  rect(g, 9, 14, 6, 20, C.ink); rect(g, 10, 14, 4, 19, C.o2); rect(g, 10, 14, 1, 19, C.o3); rect(g, 13, 14, 1, 19, C.o1);
  rect(g, 9, 20, 6, 2, C.gold); rect(g, 9, 28, 6, 2, C.gold);
  // قفص القنديل
  rect(g, 5, 4, 14, 2, C.ink); rect(g, 7, 2, 10, 2, C.ink); rect(g, 10, 0, 4, 2, C.ink); px(g, 11, 0, C.gold); px(g, 12, 0, C.gold);
  rect(g, 8, 3, 8, 1, C.gold);
  rect(g, 6, 6, 12, 9, C.ink);
  const glass = lit ? C.f3 : '#2a2f40';
  rect(g, 7, 6, 10, 8, glass);
  if (lit) {
    const fl = Math.sin(t * 10) > 0 ? 1 : 0;
    rect(g, 9, 8 - fl, 6, 6 + fl, C.f2);
    rect(g, 10, 9 - fl, 4, 5 + fl, C.f3);
    rect(g, 11, 10, 2, 4, C.f4);
  } else {
    rect(g, 10, 11, 4, 3, '#1a1d28');
    px(g, 11, 10, '#3a4050');
  }
  rect(g, 11, 6, 2, 8, C.gold); rect(g, 7, 10, 10, 1, C.gold);
  rect(g, 6, 14, 12, 1, C.gold);
  return c;
}

function tent() {
  const c = mkCanvas(52, 38), g = ctxOf(c);
  oval(g, 26, 35, 25, 3, 'rgba(0,0,0,.35)');
  // أعمدة
  for (const x of [3, 25, 47]) { rect(g, x, 8, 2, 28, C.ink); rect(g, x, 8, 1, 27, C.o2); }
  // السقف (بيت شعر مخطط)
  g.fillStyle = C.ink;
  g.beginPath(); g.moveTo(0, 14); g.lineTo(8, 4); g.lineTo(44, 4); g.lineTo(52, 14); g.lineTo(52, 18); g.lineTo(0, 18); g.fill();
  const bands = ['#3a2a22', '#2a1d18', '#3a2a22', '#e8dcc0', '#3a2a22', '#2a1d18'];
  for (let y = 5; y < 18; y++) {
    const inset = Math.max(0, Math.round((14 - y) * 0.8));
    g.fillStyle = bands[Math.floor((y - 5) / 2) % bands.length];
    g.fillRect(1 + inset, y, 50 - inset * 2, 1);
  }
  // الجدار الأمامي والمدخل
  rect(g, 1, 18, 50, 16, C.ink);
  rect(g, 2, 18, 48, 15, '#4a362c');
  for (let x = 2; x < 50; x += 6) rect(g, x, 18, 1, 15, '#3a2a22');
  rect(g, 16, 20, 20, 13, '#1a100c');
  // سجادة حمراء
  rect(g, 18, 28, 16, 5, '#8e2a2a'); rect(g, 19, 29, 14, 3, '#c23b3b');
  for (let x = 20; x < 32; x += 3) px(g, x, 30, C.gold);
  // بضاعة
  rect(g, 6, 26, 6, 6, C.o2); rect(g, 7, 27, 4, 2, C.o3);
  oval(g, 42, 29, 4, 3, '#2a8c84'); px(g, 41, 27, '#5fd0c4');
  rect(g, 38, 24, 2, 6, C.gold);
  return c;
}

function altar() {
  const c = mkCanvas(32, 26), g = ctxOf(c);
  oval(g, 16, 24, 15, 2, 'rgba(0,0,0,.35)');
  rect(g, 1, 12, 30, 12, C.ink); rect(g, 2, 13, 28, 10, C.r2); rect(g, 2, 13, 28, 2, C.r3); rect(g, 2, 21, 28, 2, C.r1);
  rect(g, 4, 6, 24, 7, C.ink); rect(g, 5, 7, 22, 5, C.r3); rect(g, 5, 7, 22, 1, C.r4);
  // نجمة سهيل منقوشة
  const s = '#8fb0ff';
  rect(g, 15, 15, 2, 6, s); rect(g, 13, 17, 6, 2, s); px(g, 14, 16, s); px(g, 17, 16, s); px(g, 14, 19, s); px(g, 17, 19, s);
  for (let x = 4; x < 28; x += 4) px(g, x, 22, C.r0);
  return c;
}

function cuttableBush(dark) {
  const c = mkCanvas(16, 16), g = ctxOf(c);
  const [a, b, d, e] = dark ? [C.x0, C.x2, C.x3, C.x4] : [C.ink, C.l2, C.l3, C.l4];
  oval(g, 8, 14, 7, 2, 'rgba(0,0,0,.3)');
  disc(g, 8, 9, 6, a);
  disc(g, 8, 9, 5, b);
  disc(g, 6, 7, 3, d);
  disc(g, 10, 10, 2, d);
  px(g, 5, 6, e); px(g, 6, 5, e); px(g, 10, 9, e); px(g, 9, 12, d);
  return c;
}

function bramble(frame) {
  const c = mkCanvas(16, 16), g = ctxOf(c);
  oval(g, 8, 14, 7, 2, 'rgba(0,0,0,.35)');
  const R = (frame ? 1 : 0);
  g.fillStyle = C.x0;
  const thorns = [[2, 4, 12, 13], [3, 12, 13, 3], [8, 1, 8, 14], [1, 8, 15, 9]];
  for (const [x0, y0, x1, y1] of thorns) {
    const n = 14;
    for (let i = 0; i <= n; i++) {
      const x = Math.round(x0 + (x1 - x0) * i / n), y = Math.round(y0 + (y1 - y0) * i / n);
      rect(g, x - 1, y - 1, 3, 3, C.x0);
    }
  }
  for (const [x0, y0, x1, y1] of thorns) {
    const n = 14;
    for (let i = 0; i <= n; i++) {
      const x = Math.round(x0 + (x1 - x0) * i / n), y = Math.round(y0 + (y1 - y0) * i / n);
      px(g, x, y, i % 4 === R ? C.x4 : C.x2);
    }
  }
  for (const [x, y] of [[4, 6], [11, 4], [12, 11], [5, 12], [8, 8]]) { px(g, x, y - 1, C.x3); px(g, x, y, C.x5); }
  return c;
}

function brazier() {
  return art([
    '..OOOOOOOOOOOO..', '.OLLLLLLLLLLLLO.', '.OMMMMMMMMMMMMO.', '..OMMMMMMMMMMO..', '...OOMMMMMMOO...',
    '.....OMMMMO.....', '.....OMMMMO.....', '....OMMMMMMO....', '...OOOOOOOOOO...',
  ], { O: C.ink, L: C.r4, M: C.r2 });
}

function signPost() {
  return art([
    '................', '................', '................', '..OOOOOOOOOOOO..', '.OWWWWWWWWWWWWO.',
    '.OWkkkkkkkkkWWO.', '.OWWWWWWWWWWWWO.', '.OWkkkkkkkWWWWO.', '.OwWWWWWWWWWWwO.', '..OOOOOwwOOOOO..',
    '......OwwO......', '......OwwO......', '......OwwO......', '.....OOwwOO.....', '................', '................',
  ], { O: C.ink, W: C.o3, w: C.o1, k: C.o1 });
}

function stoneTablet() {
  return art([
    '................', '................', '....OOOOOOOO....', '...OLLLLLLLLO...', '..OLMMMMMMMMLO..',
    '..OLMkkMkkkMLO..', '..OLMMMMMMMMLO..', '..OLMkkkMkkMLO..', '..OLMMMMMMMMLO..', '..OLMkkMkkkMLO..',
    '..OLMMMMMMMMLO..', '..OMMMMMMMMMMO..', '.OOOOOOOOOOOOOO.', '.OMMMMMMMMMMMMO.', '.OOOOOOOOOOOOOO.', '................',
  ], { O: C.ink, L: C.r4, M: C.r3, k: '#8fb0ff' });
}

function chest(open) {
  const cols = { O: C.ink, W: C.o3, w: C.o2, Y: C.gold, G: C.gold2, g: C.o0, K: '#120a06' };
  return art(open ? [
    '................', '..OOOOOOOOOOOO..', '.OwwwwwwwwwwwwO.', '.OWWWWWWWWWWWWO.', '.OOOOOOOOOOOOOO.',
    '.OKKKKKKKKKKKKO.', '.OKKKKKKKKKKKKO.', '.OwYwwwwwwwwYwO.', '.OwYwwwwwwwwYwO.', '.OwYwwwwwwwwYwO.',
    '.OwYwwwwwwwwYwO.', '.OOOOOOOOOOOOOO.', '................', '................', '................', '................',
  ] : [
    '................', '................', '..OOOOOOOOOOOO..', '.OWwWWWWWWWWwWO.', '.OWwWWWWWWWWwWO.',
    '.OWwWWWWWWWWwWO.', '.OOOOOOGGOOOOOO.', '.OwYwwwGgwwwYwO.', '.OwYwwwGGwwwYwO.', '.OwYwwwwwwwwYwO.',
    '.OwYwwwwwwwwYwO.', '.OOOOOOOOOOOOOO.', '................', '................', '................', '................',
  ], cols);
}

function anvil() {
  return art([
    '................', '................', '................', '................', '................',
    '...OOOOOOOOOO...', '.OOLLLLLLLLLLO..', 'OLLMMMMMMMMMMO..', '.OOOOMMMMMOOO...', '....OMMMMMO.....',
    '...OMMMMMMMO....', '..OwwwwwwwwwO...', '..OwWWWWWWWwO...', '..OOOOOOOOOOO...', '................', '................',
  ], { O: C.ink, L: C.t4, M: C.t2, w: C.o1, W: C.o2 });
}

function mushroom() {
  return art([
    '................', '................', '................', '................', '................', '................',
    '.....OOO........', '....OTTTO...OO..', '...OTtTtTO.OTTO.', '...OOOOOOO.OOOO.', '.....OWO....OWO.',
    '.....OWO....OWO.', '.....OOO....OOO.', '................', '................', '................',
  ], { O: '#0e1a22', T: '#4fe6d6', t: '#c0fff7', W: '#cfd8e0' });
}

// ---------------------------------------------------------------- الأيقونات
export const ICON_ART = {
  coin: [['..OOOO..', '.OggGGO.', 'OgGGGGyO', 'OgGyyGyO', 'OgGyyGyO', 'OGGGGyyO', '.OGyyyO.', '..OOOO..'],
    { O: '#5a3a10', G: C.gold, g: C.gold2, y: '#b07a1a' }],
  heart: [['.OO..OO.', 'OLROORRO', 'OLRRRRRO', 'ORRRRRrO', '.ORRRrO.', '..ORrO..', '...OO...', '........'],
    { O: '#3a0d12', L: C.pink, R: C.red2, r: C.red }],
  heartHalf: [['.OO..OO.', 'OLROOeeO', 'OLRReeeO', 'ORRReeeO', '.ORReeO.', '..OReO..', '...OO...', '........'],
    { O: '#3a0d12', L: C.pink, R: C.red2, r: C.red, e: '#3a2a3a' }],
  heartEmpty: [['.OO..OO.', 'OeeOOeeO', 'OeeeeeeO', 'OeeeeeeO', '.OeeeeO.', '..OeeO..', '...OO...', '........'],
    { O: '#3a0d12', e: '#3a2a3a' }],
  heartstone: [['.OO..OO.', 'OLMOOMMO', 'OLMMMMMO', 'OMMgMMmO', '.OMMMmO.', '..OMmO..', '...OO...', '........'],
    { O: C.ink, L: C.t4, M: C.t3, m: C.t2, g: '#8ff8ff' }],
  honey: [['....OOOO....', '....OccO....', '...OOOOOO...', '..OWyyyyyO..', '.OWyHHHHHyO.', '.OWHHHHHHHO.',
    '.OyHHHHHHHO.', '.OyHHHHHHhO.', '.OyHHHHHHhO.', '..OyHHHHhO..', '...OOOOOO...', '............'],
    { O: C.ink, c: C.o2, W: '#fffbe8', y: '#d8c8a0', H: C.gold, h: '#b07a1a' }],
  bread: [['............', '............', '...OOOOOO...', '..OBBbBBBO..', '.OBbBBBbBBO.', '.OBBBBBBBBO.',
    '.OBBbBBbBBO.', '..OBBBBBBO..', '...OOOOOO...', '............', '............', '............'],
    { O: '#4a2a12', B: '#d8a060', b: '#9a5a2a' }],
  lantern: [['.....OO.....', '....O..O....', '...OOOOOO...', '...OMMMMO...', '..OMOyyOMO..', '..OMyFFyMO..',
    '..OMyFfyMO..', '..OMyyyyMO..', '..OMOOOOMO..', '...OMMMMO...', '....OOOO....', '............'],
    { O: C.ink, M: C.gold, y: '#ffe9a8', F: C.f2, f: C.f4 }],
  shard: [['.....O......', '....OKO.....', '...OKkKO....', '...OKkKKO...', '..OKKLKKKO..', '..OKkLLKKO..',
    '.OKKkLKKkKO.', '.OKKKkKKKO..', '..OKKkKKO...', '...OKKKO....', '....OOO.....', '............'],
    { O: C.ink, K: '#3a3058', k: '#6a5a98', L: '#fff4b8' }],
  ember: [['.....O......', '....OFO.....', '...OFfFO....', '...OfYfO....', '..OFfYYfFO..', '..OfYWWYfO..',
    '..OfYWWYfO..', '..OFfYYfFO..', '...OFffFO...', '....OOOO....', '............', '............'],
    { O: '#4a1208', F: C.f1, f: C.f2, Y: C.f3, W: C.f4 }],
  sword1: [['..........OO', '.........OLO', '........OLMO', '.......OLMO.', '......OLMO..', '..OO.OLMO...',
    '..OGOLMO....', '...OGMO.....', '..OHOGGO....', '.OHO..OO....', 'OHO.........', 'OO..........'],
    { O: C.ink, L: '#f6c08a', M: '#c8713a', G: C.gold, H: C.o2 }],
  sword2: [['..........OO', '.........OLO', '........OLMO', '.......OLMO.', '......OLMO..', '..OO.OLMO...',
    '..OGOLMO....', '...OGMO.....', '..OHOGGO....', '.OHO..OO....', 'OHO.........', 'OO..........'],
    { O: C.ink, L: '#e4dcff', M: '#7a5ad8', G: '#8ff8ff', H: '#3a3058' }],
  goat: [['............', '..O.O.......', '.OHOHO......', 'OWWWWWO.....', 'OWEWWWOOOOO.', 'ONWWWWWWWKWO',
    '.OOWWWWWKKWO', '..OWWWWWWWO.', '..OWOOOOOWO.', '..OO....OO..', '............', '............'],
    { O: C.ink, W: '#efe6d8', H: '#c9b89a', E: C.ink, N: '#e8a0a0', K: '#8a5a33' }],
};

export function icon(id) {
  const [rows, cols] = ICON_ART[id];
  return art(rows, cols);
}

// ---------------------------------------------------------------- بناء كل شي مرة وحدة
export const SPR = {};
export function buildAll() {
  SPR.chars = {};
  SPR.portraits = {};
  const BG = { yazan: '#1f4a48', ruqayya: '#26305a', salma: '#4a2420', badran: '#3a2a18', tamim: '#4a3a18', abusalem: '#22384a', wadha: '#33381c', nassar: '#14081f' };
  for (const id in LOOKS) {
    SPR.chars[id] = buildChar(LOOKS[id]);
    SPR.portraits[id] = portrait(SPR.chars[id], BG[id]);
  }
  SPR.fox = pair(FOX, FOX_COL);
  SPR.goat = pair(GOAT, GOAT_COL);
  SPR.blob = BLOB.map(r => art(r, BLOB_COL));
  SPR.bat = BAT.map(r => art(r, BAT_COL));
  SPR.wolf = pair(WOLF, WOLF_COL);
  SPR.golem = [golem(0), golem(1)];
  SPR.ghoul = [0, 1, 2, 3].map(ghoul);
  SPR.tent = tent();
  SPR.altar = altar();
  SPR.bush = cuttableBush(false);
  SPR.bramble = [bramble(0), bramble(1)];
  SPR.brazier = brazier();
  SPR.sign = signPost();
  SPR.tablet = stoneTablet();
  SPR.chest = [chest(false), chest(true)];
  SPR.anvil = anvil();
  SPR.mushroom = mushroom();
  SPR.icons = {};
  for (const id in ICON_ART) SPR.icons[id] = icon(id);
  // صور الشخصيات الخاصة (زعفران، الحارس، العنزة، الغول) للحوار
  const big = (src, sx, sy, w, h, s, bg) => {
    const c = mkCanvas(w * s, h * s), g = ctxOf(c);
    g.fillStyle = bg; g.fillRect(0, 0, c.width, c.height);
    g.drawImage(src, sx, sy, w, h, 0, 0, w * s, h * s);
    return c;
  };
  SPR.portraits.zafaran = big(SPR.fox.right[0], 4, 1, 12, 13, 6, '#4a3418');
  SPR.portraits.goat = big(SPR.goat.right[0], 4, 1, 12, 13, 6, '#2a3a20');
  SPR.portraits.golem = big(SPR.golem[1], 6, 0, 20, 22, 4, '#1a2a2e');
  SPR.portraits.ghoul = big(SPR.ghoul[0], 6, 2, 32, 32, 2, '#0b0612');
  SPR.portraits.stranger = SPR.portraits.nassar;
}

export function dataURL(canvas, scale = 1) {
  if (scale === 1) return canvas.toDataURL();
  const c = mkCanvas(canvas.width * scale, canvas.height * scale), g = ctxOf(c);
  g.drawImage(canvas, 0, 0, c.width, c.height);
  return c.toDataURL();
}

// فحص سريع لعرض القوالب
export function checkTemplates() {
  const bad = [];
  const chk = (name, rows, w) => rows.forEach((r, i) => { if (r.length !== w) bad.push(`${name}[${i}]=${r.length}`); });
  for (const s in HEADS) for (const d in HEADS[s]) chk(`head.${s}.${d}`, HEADS[s][d], 16);
  for (const d in TORSO) { chk('torso.' + d, TORSO[d], 16); chk('robe.' + d, TORSO_ROBE[d], 16); }
  for (const d of ['down', 'side']) for (let f = 0; f < 3; f++) { chk(`legs.${d}${f}`, LEGS[d][f], 16); chk(`rlegs.${d}${f}`, LEGS_ROBE[d][f], 16); }
  FOX.forEach((f, i) => chk('fox' + i, f, 16)); GOAT.forEach((f, i) => chk('goat' + i, f, 16));
  BLOB.forEach((f, i) => chk('blob' + i, f, 16)); BAT.forEach((f, i) => chk('bat' + i, f, 16)); WOLF.forEach((f, i) => chk('wolf' + i, f, 16));
  for (const k in ICON_ART) { const rows = ICON_ART[k][0]; chk('icon.' + k, rows, rows[0].length); }
  return bad;
}
export { rgba };
