// الكيانات: اللاعب، الشخصيات، الأعداء، الأجسام، والمقذوفات.
import { TILE, C, oval, rect, px, silhouette, rgba } from './gfx.js';
import { SPR, lanternTower } from './art.js';
import { input } from './input.js';
import { sound } from './audio.js';
import { overlap } from './world.js';

const shadow = (g, x, y, w = 6) => oval(g, Math.round(x), Math.round(y), w, 2, 'rgba(0,0,0,.28)');
const DIRV = { down: [0, 1], up: [0, -1], left: [-1, 0], right: [1, 0] };
const flashCache = new WeakMap();
function white(img) { let w = flashCache.get(img); if (!w) { w = silhouette(img); flashCache.set(img, w); } return w; }

function pline(g, x0, y0, x1, y1, col, s = 1) {
  x0 = Math.round(x0); y0 = Math.round(y0); x1 = Math.round(x1); y1 = Math.round(y1);
  const dx = Math.abs(x1 - x0), dy = -Math.abs(y1 - y0), sx = x0 < x1 ? 1 : -1, sy = y0 < y1 ? 1 : -1;
  let err = dx + dy;
  g.fillStyle = col;
  for (let i = 0; i < 64; i++) {
    g.fillRect(x0, y0, s, s);
    if (x0 === x1 && y0 === y1) break;
    const e2 = 2 * err;
    if (e2 >= dy) { err += dy; x0 += sx; }
    if (e2 <= dx) { err += dx; y0 += sy; }
  }
}

export class Ent {
  constructor(x = 0, y = 0, w = 12, h = 8) {
    Object.assign(this, { x, y, w, h, dead: false, solid: false, t: 0, id: null, dir: 'down', moving: false, path: null });
  }
  get cx() { return this.x + this.w / 2; }
  get cy() { return this.y + this.h / 2; }
  get G() { return this.world.game; }
  at(tx, ty) { this.x = tx * TILE + 8 - this.w / 2; this.y = ty * TILE + 14 - this.h; return this; }
  face(dx, dy) { if (Math.abs(dx) > Math.abs(dy)) this.dir = dx < 0 ? 'left' : 'right'; else if (dy) this.dir = dy < 0 ? 'up' : 'down'; }
  faceTo(e) { this.face(e.cx - this.cx, e.cy - this.cy); }
  goTo(x, y, speed = 50) { return new Promise(r => { this.path = { x, y, speed, resolve: r }; }); }
  goTile(tx, ty, speed) { return this.goTo(tx * TILE + 8 - this.w / 2, ty * TILE + 14 - this.h, speed); }
  followPath(dt) {
    const p = this.path, dx = p.x - this.x, dy = p.y - this.y, d = Math.hypot(dx, dy), s = p.speed * dt;
    if (d <= s || d < 0.5) { this.x = p.x; this.y = p.y; this.path = null; this.moving = false; p.resolve(); return; }
    this.x += dx / d * s; this.y += dy / d * s; this.moving = true; this.face(dx, dy);
  }
  update(dt) { this.t += dt; if (this.path) this.followPath(dt); }
  draw() {}
}

// ------------------------------------------------------------------ رسم البشر
function drawHuman(e, g, ox, oy, sprites, frame) {
  const sx = Math.round(e.cx + ox - 8), sy = Math.round(e.y + e.h + oy - 15);
  shadow(g, e.cx + ox, e.y + e.h + oy, 5);
  const img = sprites[e.dir][frame];
  g.drawImage(e.flash > 0 ? white(img) : img, sx, sy);
  return [sx, sy];
}

// ------------------------------------------------------------------ اللاعب
export class Player extends Ent {
  constructor() {
    super(0, 0, 10, 7);
    this.id = 'player'; this.collideEnts = true; this.speed = 74;
    this.anim = 0; this.atk = 0; this.inv = 0; this.kbT = 0; this.kx = 0; this.ky = 0; this.trail = [];
    this.alwaysUpdate = true; this.stepT = 0;
  }
  get canControl() { return !this.G.locked && !this.path && this.kbT <= 0 && this.G.mode === 'play'; }
  update(dt) {
    this.t += dt;
    this.inv = Math.max(0, this.inv - dt);
    const G = this.G, W = this.world;
    const px0 = this.x, py0 = this.y;
    if (this.path) { this.followPath(dt); this.anim += dt * 8; this.pushTrail(); return; }
    if (this.kbT > 0) { this.kbT -= dt; W.move(this, this.kx * dt, this.ky * dt); }
    if (this.atk > 0) {
      this.atk -= dt;
      const p = 1 - this.atk / 0.26;
      if (p > 0.15 && p < 0.85) this.swordHits();
    }
    this.moving = false;
    if (this.canControl) {
      const ax = input.ax, ay = input.ay;
      if (ax || ay) {
        const sp = this.speed * (this.atk > 0 ? 0.35 : 1);
        W.move(this, ax * sp * dt, ay * sp * dt, true);
        if (this.atk <= 0) this.face(ax, ay);
        this.moving = Math.abs(this.x - px0) + Math.abs(this.y - py0) > 0.01;
      }
      if (input.hit('attack') && this.atk <= 0) {
        if (G.state.sword > 0) { this.atk = 0.26; this.hitSet = new Set(); sound.sfx('swing'); }
        else G.tryInteract(true);
      }
      if (input.hit('act')) G.tryInteract(false);
      if (input.hit('potion')) G.quickHeal();
    }
    if (this.moving) {
      this.anim += dt * 9;
      this.stepT -= dt;
      if (this.stepT <= 0) { this.stepT = 0.3; }
    } else this.anim = 0;
    this.pushTrail();
  }
  pushTrail() {
    const l = this.trail[this.trail.length - 1];
    if (!l || Math.hypot(l.x - this.x, l.y - this.y) > 2) {
      this.trail.push({ x: this.x, y: this.y, dir: this.dir });
      if (this.trail.length > 80) this.trail.shift();
    }
  }
  resetTrail() { this.trail = [{ x: this.x, y: this.y }]; }
  swordBox() {
    const cx = this.cx, by = this.y + this.h;
    switch (this.dir) {
      case 'down': return { x: cx - 10, y: by - 4, w: 20, h: 17 };
      case 'up': return { x: cx - 10, y: by - 26, w: 20, h: 18 };
      case 'left': return { x: this.x - 15, y: by - 16, w: 17, h: 18 };
      default: return { x: this.x + this.w - 2, y: by - 16, w: 17, h: 18 };
    }
  }
  swordHits() {
    const box = this.swordBox(), dmg = this.G.state.sword;
    for (const e of this.world.query(box, e => e.hurtable)) {
      if (this.hitSet.has(e)) continue;
      this.hitSet.add(e);
      e.takeHit(dmg, this.cx, this.cy);
    }
  }
  hurt(dmg, fx, fy) {
    if (this.inv > 0 || this.G.godMode || this.G.locked) return;
    const S = this.G.state;
    S.hp = Math.max(0, S.hp - dmg);
    this.inv = 1.1;
    const dx = this.cx - fx, dy = this.cy - fy, d = Math.hypot(dx, dy) || 1;
    this.kx = dx / d * 150; this.ky = dy / d * 150; this.kbT = 0.14;
    this.atk = 0;
    sound.sfx('hurt');
    this.world.cam.shake = 5;
    this.world.burst(this.cx, this.cy - 6, 8, { color: [C.red2, C.white], speed: 50, life: 0.35 });
    if (navigator.vibrate) try { navigator.vibrate(40); } catch (_) { /* ignore */ }
    this.G.ui.hud(S);
    if (S.hp <= 0) this.G.onDeath();
  }
  light() {
    const G = this.G;
    if (G.state.inv.lantern && this.world.map.def.dark) return { x: this.cx, y: this.cy - 6, r: 82, color: C.f2, flick: true, glowA: 0.16 };
    if (this.world.map.def.dark) return { x: this.cx, y: this.cy - 6, r: 22, a: 0.7 };
    return { x: this.cx, y: this.cy - 6, r: 26, a: 0.35 };
  }
  draw(g, ox, oy) {
    if (this.inv > 0 && Math.floor(this.inv * 14) % 2 === 0) return;
    const frame = this.atk > 0 ? 1 : this.moving || this.path ? [0, 1, 0, 2][Math.floor(this.anim) % 4] : 0;
    const spr = SPR.chars.yazan;
    // السيف خلف اللاعب لما يضرب لفوق
    if (this.atk > 0 && this.dir === 'up') this.drawSwing(g, ox, oy);
    drawHuman(this, g, ox, oy, spr, frame);
    if (this.atk > 0 && this.dir !== 'up') this.drawSwing(g, ox, oy);
    if (this.G.state.inv.lantern && this.world.map.def.dark && this.atk <= 0) {
      const hx = Math.round(this.cx + ox + (this.dir === 'left' ? -6 : this.dir === 'right' ? 5 : 5)), hy = Math.round(this.y + this.h + oy - 6);
      rect(g, hx, hy, 3, 4, C.gold); px(g, hx + 1, hy + 1, C.f3); px(g, hx + 1, hy + 2, C.f4);
    }
  }
  drawSwing(g, ox, oy) {
    const p = 1 - this.atk / 0.26;
    const base = { down: Math.PI / 2, up: -Math.PI / 2, left: Math.PI, right: 0 }[this.dir];
    const sweep = this.dir === 'left' || this.dir === 'up' ? -1 : 1;
    const a = base + sweep * (-1.3 + 2.6 * Math.min(1, p * 1.4));
    const cx = this.cx + ox, cy = this.y + this.h + oy - 7;
    const meteor = this.G.state.sword >= 2;
    const blade = meteor ? '#e4dcff' : '#f6c08a', edge = meteor ? '#8a6ae8' : '#c8713a';
    for (let k = 1; k <= 3; k++) {
      const aa = a - sweep * k * 0.32;
      g.globalAlpha = 0.5 - k * 0.13;
      pline(g, cx + Math.cos(aa) * 8, cy + Math.sin(aa) * 8, cx + Math.cos(aa) * 15, cy + Math.sin(aa) * 15, meteor ? '#b89cff' : '#ffe2b0');
    }
    g.globalAlpha = 1;
    pline(g, cx + Math.cos(a) * 4, cy + Math.sin(a) * 4, cx + Math.cos(a) * 16, cy + Math.sin(a) * 16, edge, 2);
    pline(g, cx + Math.cos(a) * 5, cy + Math.sin(a) * 5, cx + Math.cos(a) * 15, cy + Math.sin(a) * 15, blade);
    pline(g, cx + Math.cos(a) * 2, cy + Math.sin(a) * 2, cx + Math.cos(a) * 4, cy + Math.sin(a) * 4, C.o1, 2);
  }
}

// ------------------------------------------------------------------ الشخصيات
export class NPC extends Ent {
  constructor(id, opts = {}) {
    super(0, 0, 12, 8);
    this.id = id; this.solid = true; this.sprites = SPR.chars[opts.look || id];
    this.homeDir = opts.dir || 'down'; this.dir = this.homeDir;
    this.turnT = 2 + Math.random() * 3; this.prompt = 'تحدّث';
    this.wander = opts.wander || 0; this.anim = 0;
  }
  init() { this.hx = this.x; this.hy = this.y; }
  update(dt) {
    this.t += dt;
    if (this.path) { this.followPath(dt); this.anim += dt * 8; return; }
    this.moving = false;
    const pl = this.G.player;
    if (pl && Math.hypot(pl.cx - this.cx, pl.cy - this.cy) < 34) { this.faceTo(pl); return; }
    this.turnT -= dt;
    if (this.turnT <= 0) {
      this.turnT = 2 + Math.random() * 4;
      if (this.wander && Math.random() < 0.5) {
        const tx = this.hx + (Math.random() - .5) * 2 * this.wander * TILE, ty = this.hy + (Math.random() - .5) * this.wander * TILE;
        const test = { x: tx, y: ty, w: this.w, h: this.h };
        if (!this.world.hitsTile(test) && !overlap(test, pl)) this.goTo(tx, ty, 26);
      } else this.dir = Math.random() < 0.6 ? this.homeDir : ['down', 'left', 'right', 'up'][Math.floor(Math.random() * 4)];
    }
  }
  news() { return this.G.story.news(this.id); }
  interact() { this.faceTo(this.G.player); return this.G.story.talk(this.id, this); }
  draw(g, ox, oy) {
    const frame = this.moving ? [0, 1, 0, 2][Math.floor(this.anim) % 4] : 0;
    const [sx, sy] = drawHuman(this, g, ox, oy, this.sprites, frame);
    this.drawBubble(g, sx + 8, sy - 3);
  }
  drawBubble(g, x, y) {
    if (this.G.locked || !this.news()) return;
    const b = Math.round(Math.sin(this.t * 5) * 1.5);
    rect(g, x - 3, y - 9 + b, 7, 9, C.ink); rect(g, x - 2, y - 8 + b, 5, 7, C.gold2);
    rect(g, x, y - 7 + b, 1, 3, C.ink); px(g, x, y - 3 + b, C.ink);
  }
}

// زعفران والعنزة (يتبعون اللاعب)
export class Critter extends Ent {
  constructor(kind, opts = {}) {
    super(0, 0, 10, 6);
    this.kind = kind; this.id = opts.id || kind; this.sprites = SPR[kind];
    this.follow = !!opts.follow; this.lag = opts.lag || 10; this.side = 'left';
    this.solid = !this.follow; this.anim = 0; this.prompt = 'تحدّث';
    this.alwaysUpdate = true;
  }
  update(dt) {
    this.t += dt;
    const x0 = this.x;
    if (this.path) this.followPath(dt);
    else if (this.follow && this.G.player) {
      const pl = this.G.player, tr = pl.trail;
      const target = tr[Math.max(0, tr.length - 1 - this.lag)] || pl;
      const dx = target.x - this.x, dy = target.y - this.y, d = Math.hypot(dx, dy);
      if (d > 120) { this.x = target.x; this.y = target.y; }
      else if (d > 1) { const s = Math.min(d, 90 * dt); this.x += dx / d * s; this.y += dy / d * s; }
      this.moving = d > 1.5;
    } else this.moving = false;
    if (this.x - x0 < -0.05) this.side = 'left'; else if (this.x - x0 > 0.05) this.side = 'right';
    if (this.moving || this.path) this.anim += dt * 8;
  }
  news() { return this.G.story.news(this.id); }
  interact() { return this.G.story.talk(this.id, this); }
  draw(g, ox, oy) {
    const img = this.sprites[this.side][Math.floor(this.anim) % 2];
    shadow(g, this.cx + ox, this.y + this.h + oy, 5);
    const bob = this.moving ? 0 : Math.round(Math.sin(this.t * 2) * 0.5);
    g.drawImage(img, Math.round(this.cx + ox - 8), Math.round(this.y + this.h + oy - 15 + bob));
    NPC.prototype.drawBubble.call(this, g, Math.round(this.cx + ox), Math.round(this.y + oy - 8));
  }
}

// الحارس الحجري
export class Golem extends Ent {
  constructor() { super(0, 0, 16, 10); this.id = 'golem'; this.solid = true; this.prompt = 'تحدّث'; this.awake = 0; }
  update(dt) { super.update(dt); this.awake = Math.max(0, this.awake - dt); }
  news() { return this.G.story.news('golem'); }
  interact() { return this.G.story.talk('golem', this); }
  light() { return { x: this.cx, y: this.y - 14, r: 34, color: '#5fe0e8', glowA: 0.18 }; }
  draw(g, ox, oy) {
    const awake = this.G.state.flags.golem_awake || this.awake > 0;
    const img = SPR.golem[awake ? 1 : 0];
    g.drawImage(img, Math.round(this.cx + ox - 16), Math.round(this.y + this.h + oy - 30));
  }
}

// ------------------------------------------------------------------ الأجسام
export class Prop extends Ent {
  constructor(kind, opts = {}) {
    super(0, 0, opts.w || 14, opts.h || 8);
    Object.assign(this, opts);
    this.kind = kind; this.solid = opts.solid ?? true;
  }
  interact() { return this.onUse ? this.onUse(this) : null; }
}

export class Sign extends Prop {
  constructor(id, tablet) { super('sign', { w: 12, h: 6 }); this.signId = id; this.tablet = tablet; this.prompt = 'اقرأ'; }
  interact() { return this.G.story.sign(this.signId); }
  draw(g, ox, oy) {
    shadow(g, this.cx + ox, this.y + this.h + oy, 6);
    g.drawImage(this.tablet ? SPR.tablet : SPR.sign, Math.round(this.cx + ox - 8), Math.round(this.y + this.h + oy - 15));
  }
}

export class Chest extends Prop {
  constructor(spec) { super('chest', { w: 14, h: 8 }); this.spec = spec; this.prompt = 'افتح'; }
  get opened() { return !!this.G.state.flags['chest_' + this.spec.id]; }
  interact() {
    if (this.opened) return this.G.story.say(null, 'الصندوق فارغ.');
    return this.G.story.openChest(this);
  }
  draw(g, ox, oy) {
    g.drawImage(SPR.chest[this.opened ? 1 : 0], Math.round(this.cx + ox - 8), Math.round(this.y + this.h + oy - 13));
  }
  light() { return this.spec.item === 'shard' && !this.opened ? { x: this.cx, y: this.cy - 4, r: 26, color: '#9a7cff', glowA: 0.2 } : null; }
}

export class LanternTower extends Prop {
  constructor() { super('lantern', { w: 16, h: 8 }); this.id = 'lantern'; this.prompt = 'افحص'; this.layer = 0; this.flick = 0; }
  get lit() { const F = this.G.state.flags; return F.lit || !F.intro_lantern_out; }
  interact() { return this.G.story.talk('lantern', this); }
  update(dt) { super.update(dt); }
  draw(g, ox, oy) {
    const img = lanternTower(this.lit && this.flick <= 0, this.t);
    g.drawImage(img, Math.round(this.cx + ox - 12), Math.round(this.y + this.h + oy - 47));
  }
  light() {
    if (!this.lit || this.flick > 0) return null;
    const big = this.G.state.flags.lit ? 1.3 : 1;
    return { x: this.cx, y: this.y - 30, r: 92 * big * (this.dim ?? 1), color: C.f2, flick: true, glowA: 0.3 };
  }
}

export class Tent extends Prop {
  constructor() { super('tent', { w: 46, h: 12 }); }
  at(tx, ty) { this.x = tx * TILE + 8 - this.w / 2; this.y = ty * TILE + 16 - this.h; return this; }
  draw(g, ox, oy) { g.drawImage(SPR.tent, Math.round(this.cx + ox - 26), Math.round(this.y + this.h + oy - 36)); }
}

export class Anvil extends Prop {
  constructor() { super('anvil', { w: 12, h: 6 }); this.prompt = 'افحص'; }
  interact() { return this.G.story.say(null, 'سندان سلمى. ما زال دافئاً من طرق الصباح.'); }
  draw(g, ox, oy) { g.drawImage(SPR.anvil, Math.round(this.cx + ox - 8), Math.round(this.y + this.h + oy - 14)); }
}

export class Mushroom extends Prop {
  constructor() { super('mushroom', { w: 8, h: 4, solid: false }); this.ph = Math.random() * 6; }
  draw(g, ox, oy) { g.drawImage(SPR.mushroom, Math.round(this.cx + ox - 8), Math.round(this.y + this.h + oy - 13)); }
  light() { return { x: this.cx, y: this.y - 2, r: 30 + Math.sin(this.world.t * 2 + this.ph) * 3, color: '#4fe6d6', glowA: 0.22, a: 0.85 }; }
}

export class Brazier extends Prop {
  constructor() { super('brazier', { w: 12, h: 6 }); }
  draw(g, ox, oy) {
    const x = Math.round(this.cx + ox - 8), y = Math.round(this.y + this.h + oy - 18);
    g.drawImage(SPR.brazier, x, y + 9);
    const t = this.world.t * 9;
    for (let i = 0; i < 6; i++) {
      const h = 4 + ((Math.sin(t + i * 1.7) + 1) * 3) | 0, fx = x + 3 + i * 2;
      rect(g, fx, y + 10 - h, 2, h, i % 2 ? C.f1 : C.f2);
      rect(g, fx, y + 11 - Math.max(1, h >> 1), 1, Math.max(1, h >> 1), C.f3);
    }
    if (Math.random() < 0.15) this.world.part({ x: this.cx + (Math.random() - .5) * 6, y: this.y - 10, vy: -18, vx: (Math.random() - .5) * 6, life: 0.8, max: 0.8, color: C.f3 });
  }
  light() { return { x: this.cx, y: this.y - 6, r: 64, color: C.f2, flick: true, glowA: 0.25 }; }
}

export class Altar extends Prop {
  constructor() { super('altar', { w: 30, h: 10 }); this.prompt = 'افحص'; }
  interact() { return this.G.story.say(null, 'مذبح حجري عليه نقش نجمة سهيل. الحجر دافئ تحت يدك.'); }
  draw(g, ox, oy) {
    g.drawImage(SPR.altar, Math.round(this.cx + ox - 16), Math.round(this.y + this.h + oy - 24));
    if (this.ember) {
      const x = Math.round(this.cx + ox - 6), y = Math.round(this.y + oy - 22 + Math.sin(this.world.t * 3) * 2);
      g.drawImage(SPR.icons.ember, x, y);
    }
  }
  light() { return this.ember ? { x: this.cx, y: this.y - 16, r: 50, color: C.f2, flick: true, glowA: 0.35 } : { x: this.cx, y: this.y - 4, r: 30, color: '#8fb0ff', glowA: 0.15 }; }
}

export class Portal extends Prop {
  constructor() { super('portal', { w: 16, h: 10, solid: false }); this.cool = 1; }
  update(dt) {
    super.update(dt);
    this.cool -= dt;
    const pl = this.G.player;
    if (this.cool <= 0 && pl && overlap(this, pl) && !this.G.locked) { this.cool = 3; this.G.story.run('portal'); }
    if (Math.random() < 0.3) this.world.part({ x: this.cx + (Math.random() - .5) * 20, y: this.cy + (Math.random() - .5) * 8, vy: -20 - Math.random() * 20, life: 1, max: 1, color: '#9fc0ff', glow: 6 });
  }
  drawUnder(g, ox, oy) {
    const x = this.cx + ox, y = this.cy + oy, t = this.world.t;
    for (let i = 3; i >= 0; i--) {
      const r = 6 + i * 4 + Math.sin(t * 3 + i) * 1.5;
      oval(g, x, y, Math.round(r * 1.3), Math.round(r * 0.5), i % 2 ? 'rgba(120,160,255,.35)' : 'rgba(200,220,255,.45)');
    }
  }
  light() { return { x: this.cx, y: this.cy - 4, r: 60, color: '#8fb0ff', glowA: 0.35 }; }
}

export class Trigger extends Ent {
  constructor(id) { super(0, 0, 16, 16); this.trigId = id; this.visible = false; this.alwaysUpdate = true; }
  at(tx, ty) { this.x = tx * TILE; this.y = ty * TILE; return this; }
  update() {
    const pl = this.G.player;
    if (!this.G.locked && pl && overlap(this, pl)) this.G.story.trigger(this.trigId, this);
  }
}

// ------------------------------------------------------------------ ما ينقطع بالسيف
export class Cuttable extends Prop {
  constructor(kind, opts = {}) { super(kind, { w: 14, h: 10, ...opts }); this.hurtable = true; this.hp = kind === 'bramble' ? 2 : 1; this.flash = 0; }
  update(dt) { super.update(dt); this.flash = Math.max(0, this.flash - dt); }
  takeHit(dmg) {
    this.hp -= dmg; this.flash = 0.1;
    sound.sfx('cut');
    const cols = this.kind === 'bramble' ? [C.x2, C.x4, C.x0] : [C.l2, C.l3, C.l4];
    this.world.burst(this.cx, this.cy - 4, this.hp > 0 ? 4 : 12, { color: cols, speed: 60, life: 0.5, grav: 120 });
    if (this.hp <= 0) {
      this.dead = true;
      if (this.persist) this.G.state.flags[this.persist] = true;
      if (this.kind === 'bush') {
        const r = Math.random();
        if (r < 0.35) this.G.drop('coin', this.cx, this.cy);
        else if (r < 0.5) this.G.drop('heart', this.cx, this.cy);
      }
      if (this.group) this.G.story.run('bramble_' + this.group);
    }
  }
  draw(g, ox, oy) {
    const img = this.kind === 'bramble' ? SPR.bramble[Math.floor(this.world.t * 2) % 2] : SPR.bush;
    g.drawImage(this.flash > 0 ? white(img) : img, Math.round(this.cx + ox - 8), Math.round(this.y + this.h + oy - 15));
  }
  light() { return this.kind === 'bramble' ? { x: this.cx, y: this.cy - 6, r: 14, color: C.x4, glowA: 0.12, a: 0.4 } : null; }
}

// ------------------------------------------------------------------ الغنائم
export class Pickup extends Ent {
  constructor(kind, x, y) {
    super(x - 4, y - 3, 8, 6);
    this.kind = kind; this.z = 0; this.vz = 70; this.vx = (Math.random() - .5) * 40; this.vy = (Math.random() - .5) * 30; this.life = 12;
  }
  update(dt) {
    this.t += dt; this.life -= dt;
    if (this.life <= 0) { this.dead = true; return; }
    this.vz -= 260 * dt; this.z += this.vz * dt;
    if (this.z < 0) { this.z = 0; this.vz = -this.vz * 0.4; if (Math.abs(this.vz) < 15) this.vz = 0; }
    this.vx *= 0.92; this.vy *= 0.92;
    this.world.move(this, this.vx * dt, this.vy * dt);
    const pl = this.G.player;
    if (!pl || this.t < 0.3) return;
    const dx = pl.cx - this.cx, dy = pl.cy - this.cy, d = Math.hypot(dx, dy);
    if (d < 26) { this.x += dx / d * 120 * dt; this.y += dy / d * 120 * dt; }
    if (d < 8) { this.dead = true; this.G.collect(this.kind); }
  }
  draw(g, ox, oy) {
    if (this.life < 3 && Math.floor(this.life * 10) % 2) return;
    shadow(g, this.cx + ox, this.y + this.h + oy, 3);
    const img = SPR.icons[this.kind === 'coin' ? 'coin' : 'heart'];
    g.drawImage(img, Math.round(this.cx + ox - 4), Math.round(this.y + oy - 3 - this.z));
  }
}

// ------------------------------------------------------------------ الأعداء
export class Enemy extends Ent {
  constructor(kind, hp, dmg) {
    super(0, 0, 10, 7);
    Object.assign(this, { kind, hp, maxHp: hp, dmg, hurtable: true, enemy: true, flash: 0, kbT: 0, kx: 0, ky: 0, anim: 0 });
    this.drop = 0.6;
  }
  init() { this.hx = this.x; this.hy = this.y; }
  get player() { return this.G.player; }
  distP() { const p = this.player; return p ? Math.hypot(p.cx - this.cx, p.cy - this.cy) : 1e9; }
  update(dt) {
    this.t += dt; this.anim += dt;
    this.flash = Math.max(0, this.flash - dt);
    if (this.kbT > 0) { this.kbT -= dt; this.world.move(this, this.kx * dt, this.ky * dt); return; }
    this.ai(dt);
    const p = this.player;
    if (p && overlap(this, p)) p.hurt(this.dmg, this.cx, this.cy);
  }
  ai() {}
  takeHit(dmg, fx, fy) {
    if (this.flash > 0.05) return;
    this.hp -= dmg; this.flash = 0.18;
    const dx = this.cx - fx, dy = this.cy - fy, d = Math.hypot(dx, dy) || 1;
    this.kx = dx / d * (this.kbPow || 160); this.ky = dy / d * (this.kbPow || 160); this.kbT = 0.16;
    sound.sfx('hit');
    this.world.burst(this.cx, this.cy - 4, 6, { color: [C.x4, C.x5, C.white], speed: 70, life: 0.3 });
    if (this.hp <= 0) this.die();
  }
  die() {
    this.dead = true;
    sound.sfx('die');
    this.world.burst(this.cx, this.cy - 4, 18, { color: [C.x2, C.x3, C.x0, C.x5], speed: 50, life: 0.7, up: 20 });
    this.G.state.stats.kills++;
    if (Math.random() < this.drop) this.G.drop(Math.random() < 0.72 ? 'coin' : 'heart', this.cx, this.cy);
    if (this.kind === 'wolf' || this.kind === 'blob') if (Math.random() < 0.4) this.G.drop('coin', this.cx, this.cy);
  }
  light() { return { x: this.cx, y: this.cy - 5, r: 12, color: C.x5, glowA: 0.15, a: 0.5 }; }
  img(i) { return i; }
}

export class Blob extends Enemy {
  constructor() { super('blob', 2, 1); this.hop = 0; this.wait = Math.random() * 1.5; this.vx = 0; this.vy = 0; }
  ai(dt) {
    const p = this.player;
    if (this.hop > 0) {
      this.hop -= dt;
      this.world.move(this, this.vx * dt, this.vy * dt);
      return;
    }
    this.wait -= dt;
    if (this.wait > 0) return;
    const d = this.distP();
    let dx, dy;
    if (p && d < 96 && !this.G.locked) { dx = p.cx - this.cx; dy = p.cy - this.cy; this.wait = 0.55 + Math.random() * 0.3; }
    else {
      dx = this.hx - this.x + (Math.random() - .5) * 60; dy = this.hy - this.y + (Math.random() - .5) * 60; this.wait = 1 + Math.random() * 1.5;
    }
    const n = Math.hypot(dx, dy) || 1;
    const sp = d < 96 ? 85 : 40;
    this.vx = dx / n * sp; this.vy = dy / n * sp; this.hop = 0.28;
  }
  draw(g, ox, oy) {
    const fr = this.hop > 0 ? 0 : 1;
    const img = SPR.blob[fr];
    shadow(g, this.cx + ox, this.y + this.h + oy, 6);
    const lift = this.hop > 0 ? Math.round(Math.sin((0.28 - this.hop) / 0.28 * Math.PI) * 4) : 0;
    g.drawImage(this.flash > 0 ? white(img) : img, Math.round(this.cx + ox - 8), Math.round(this.y + this.h + oy - 15 - lift));
  }
}

export class Bat extends Enemy {
  constructor() { super('bat', 1, 1); this.flying = true; this.ph = Math.random() * 6; this.drop = 0.45; this.kbPow = 120; }
  ai(dt) {
    const p = this.player, d = this.distP();
    let tx, ty, sp;
    if (p && d < 110 && !this.G.locked) { tx = p.cx + Math.cos(this.t * 3 + this.ph) * 14; ty = p.cy - 4 + Math.sin(this.t * 4 + this.ph) * 10; sp = 62; }
    else { tx = this.hx + 5 + Math.cos(this.t * 1.3 + this.ph) * 20; ty = this.hy + Math.sin(this.t * 2.1 + this.ph) * 12; sp = 35; }
    const dx = tx - this.cx, dy = ty - this.cy, n = Math.hypot(dx, dy) || 1;
    this.world.move(this, dx / n * sp * dt, dy / n * sp * dt);
  }
  draw(g, ox, oy) {
    const img = SPR.bat[Math.floor(this.t * 10) % 2];
    shadow(g, this.cx + ox, this.y + this.h + oy + 6, 4);
    g.drawImage(this.flash > 0 ? white(img) : img, Math.round(this.cx + ox - 8), Math.round(this.y + oy - 12 + Math.sin(this.t * 6) * 2));
  }
}

export class Wolf extends Enemy {
  constructor() { super('wolf', 3, 2); this.w = 12; this.state = 'prowl'; this.st = 1; this.side = 'left'; this.drop = 0.8; }
  ai(dt) {
    const p = this.player, d = this.distP();
    this.st -= dt;
    if (this.state === 'prowl') {
      if (p && d < 100 && !this.G.locked && this.world.lineClear(this.cx, this.cy, p.cx, p.cy)) { this.state = 'aim'; this.st = 0.55; this.side = p.cx < this.cx ? 'left' : 'right'; return; }
      if (this.st <= 0) { this.st = 1.5 + Math.random(); this.tx = this.hx + (Math.random() - .5) * 50; this.ty = this.hy + (Math.random() - .5) * 30; }
      if (this.tx !== undefined) {
        const dx = this.tx - this.x, dy = this.ty - this.y, n = Math.hypot(dx, dy);
        if (n > 2) { this.world.move(this, dx / n * 30 * dt, dy / n * 30 * dt); this.side = dx < 0 ? 'left' : 'right'; }
      }
    } else if (this.state === 'aim') {
      if (this.st <= 0 && p) {
        const dx = p.cx - this.cx, dy = p.cy - this.cy, n = Math.hypot(dx, dy) || 1;
        this.vx = dx / n * 190; this.vy = dy / n * 190; this.state = 'dash'; this.st = 0.42;
        this.side = dx < 0 ? 'left' : 'right';
        sound.sfx('whoosh');
      }
    } else if (this.state === 'dash') {
      const ok = this.world.move(this, this.vx * dt, this.vy * dt);
      if (Math.random() < 0.5) this.world.part({ x: this.cx, y: this.cy, life: 0.3, max: 0.3, color: C.x2 });
      if (this.st <= 0 || !ok) { this.state = 'rest'; this.st = 0.9; }
    } else if (this.state === 'rest') { if (this.st <= 0) { this.state = 'prowl'; this.st = 0.5; } }
  }
  draw(g, ox, oy) {
    const fr = this.state === 'dash' || (this.state === 'prowl' && this.tx !== undefined && Math.floor(this.t * 6) % 2) ? 1 : 0;
    const img = SPR.wolf[this.side][fr];
    shadow(g, this.cx + ox, this.y + this.h + oy, 7);
    const shake = this.state === 'aim' ? Math.round(Math.sin(this.t * 60)) : 0;
    g.drawImage(this.flash > 0 || (this.state === 'aim' && Math.floor(this.t * 16) % 2) ? white(img) : img, Math.round(this.cx + ox - 8 + shake), Math.round(this.y + this.h + oy - 14));
  }
}

export class Orb extends Ent {
  constructor(x, y, vx, vy) { super(x - 3, y - 3, 6, 6); this.vx = vx; this.vy = vy; this.life = 4; this.alwaysUpdate = false; }
  update(dt) {
    this.t += dt; this.life -= dt;
    this.x += this.vx * dt; this.y += this.vy * dt;
    const W = this.world;
    if (this.life <= 0 || W.map.blocksShot(Math.floor(this.cx / TILE), Math.floor(this.cy / TILE))) { this.dead = true; W.burst(this.cx, this.cy, 5, { color: [C.x4, C.x5], speed: 30, life: 0.25 }); return; }
    const p = this.G.player;
    if (p && overlap(this, p)) { p.hurt(1, this.cx - this.vx, this.cy - this.vy); this.dead = true; }
    if (Math.random() < 0.4) W.part({ x: this.cx, y: this.cy, life: 0.3, max: 0.3, color: C.x3 });
  }
  draw(g, ox, oy) {
    const x = Math.round(this.cx + ox), y = Math.round(this.cy + oy - 6);
    rect(g, x - 3, y - 2, 6, 4, C.x0); rect(g, x - 2, y - 3, 4, 6, C.x0);
    rect(g, x - 2, y - 2, 4, 4, C.x4); px(g, x - 1, y - 1, C.white);
  }
  light() { return { x: this.cx, y: this.cy - 6, r: 16, color: C.x4, glowA: 0.3, a: 0.6 }; }
}

// غول العتمة (الزعيم)
export class Ghoul extends Enemy {
  constructor() {
    super('ghoul', 16, 2);
    this.w = 26; this.h = 12; this.kbPow = 20; this.drop = 0;
    this.phase = 'idle'; this.st = 1.5; this.attacks = 0; this.side = 1;
    this.alwaysUpdate = false;
  }
  takeHit(dmg, fx, fy) {
    if (this.phase === 'intro' || this.phase === 'dying') return;
    super.takeHit(dmg, fx, fy);
    this.G.ui.boss(this.hp / this.maxHp);
  }
  die() {
    this.phase = 'dying'; this.hp = 0; this.hurtable = false; this.st = 2.2;
    this.G.state.stats.kills++;
    sound.sfx('roar');
    this.world.cam.shake = 8;
    this.G.ui.boss(null);
  }
  ai(dt) {
    const p = this.player, W = this.world;
    this.st -= dt;
    if (this.phase === 'dying') {
      if (Math.random() < 0.8) W.burst(this.cx + (Math.random() - .5) * 30, this.cy - 14 + (Math.random() - .5) * 26, 3, { color: [C.x2, C.x3, C.x5], speed: 40, life: 0.8, up: 30 });
      if (this.st <= 0) { this.dead = true; this.G.story.run('boss_dead', this); }
      return;
    }
    if (!p || this.G.locked) return;
    const enraged = this.hp <= this.maxHp / 2;
    if (this.phase === 'idle') {
      // يتحرك نحو اللاعب ببطء
      const dx = p.cx - this.cx, dy = p.cy - this.cy, n = Math.hypot(dx, dy) || 1;
      W.move(this, dx / n * (enraged ? 30 : 20) * dt, dy / n * (enraged ? 30 : 20) * dt);
      if (this.st <= 0) {
        const r = this.attacks % 3;
        this.attacks++;
        if (r === 0) { this.phase = 'ring'; this.st = 0.7; }
        else if (r === 1) { this.phase = 'leap'; this.st = 0.6; this.lx = p.cx; this.ly = p.cy; }
        else { this.phase = 'summon'; this.st = 0.8; }
      }
    } else if (this.phase === 'ring') {
      if (this.st <= 0) {
        const n = enraged ? 12 : 8, off = Math.random();
        for (let i = 0; i < n; i++) {
          const a = (i + off) / n * Math.PI * 2;
          W.add(new Orb(this.cx, this.cy - 4, Math.cos(a) * 70, Math.sin(a) * 70));
        }
        sound.sfx('shot');
        if (enraged && !this.second) { this.second = true; this.st = 0.5; return; }
        this.second = false;
        this.phase = 'idle'; this.st = enraged ? 1.4 : 2;
      }
    } else if (this.phase === 'leap') {
      if (this.st <= 0) {
        this.phase = 'air'; this.st = 0.55;
        this.sx0 = this.x; this.sy0 = this.y;
        this.tx = this.lx - this.w / 2; this.ty = this.ly - this.h / 2;
        sound.sfx('whoosh');
      }
    } else if (this.phase === 'air') {
      const k = 1 - Math.max(0, this.st) / 0.55;
      const tx = this.sx0 + (this.tx - this.sx0) * k, ty = this.sy0 + (this.ty - this.sy0) * k;
      W.move(this, tx - this.x, ty - this.y);
      this.z = Math.sin(k * Math.PI) * 26;
      if (this.st <= 0) {
        this.z = 0; this.phase = 'land'; this.st = 0.8;
        sound.sfx('slam'); W.cam.shake = 7;
        W.burst(this.cx, this.cy, 20, { color: [C.x2, C.x3, C.t2], speed: 90, life: 0.5 });
        if (Math.hypot(p.cx - this.cx, p.cy - this.cy) < 34) p.hurt(2, this.cx, this.cy);
        if (enraged) for (let i = 0; i < 6; i++) { const a = i / 6 * Math.PI * 2; W.add(new Orb(this.cx, this.cy - 4, Math.cos(a) * 55, Math.sin(a) * 55)); }
      }
    } else if (this.phase === 'land') {
      if (this.st <= 0) { this.phase = 'idle'; this.st = enraged ? 1.3 : 1.9; }
    } else if (this.phase === 'summon') {
      if (this.st <= 0) {
        const blobs = W.ents.filter(e => e.kind === 'blob' && !e.dead).length;
        for (let i = 0; i < (blobs < 3 ? 2 : 0); i++) {
          const b = W.add(new Blob());
          b.x = this.cx + (i ? 20 : -30); b.y = this.cy + 6;
          if (W.hitsTile(b)) { b.x = this.cx - 5; b.y = this.cy; }
          b.hx = b.x; b.hy = b.y; b.drop = 0.5;
          W.burst(b.cx, b.cy, 10, { color: [C.x2, C.x4], speed: 40, life: 0.4 });
        }
        sound.sfx('drain');
        this.phase = 'idle'; this.st = enraged ? 1.5 : 2.2;
      }
    }
  }
  update(dt) {
    if (this.phase === 'dying') { this.t += dt; this.ai(dt); return; }
    super.update(dt);
  }
  light() { return [{ x: this.cx, y: this.cy - 20 - (this.z || 0), r: 70, color: C.x4, glowA: 0.25 }, { x: this.cx, y: this.cy - 14 - (this.z || 0), r: 26, color: C.f2, glowA: 0.4 }]; }
  draw(g, ox, oy) {
    const fr = Math.floor(this.t * 6) % 4;
    const img = SPR.ghoul[fr];
    const z = Math.round(this.z || 0);
    oval(g, Math.round(this.cx + ox), Math.round(this.y + this.h + oy), 16 - z / 4, 4, 'rgba(0,0,0,.4)');
    let x = Math.round(this.cx + ox - 22), y = Math.round(this.y + this.h + oy - 42 - z);
    if (this.phase === 'ring' || this.phase === 'leap' || this.phase === 'summon') x += Math.round(Math.sin(this.t * 50));
    if (this.phase === 'dying') { g.globalAlpha = Math.max(0, this.st / 2.2); y += Math.round((2.2 - this.st) * 4); }
    g.drawImage(this.flash > 0 ? white(img) : img, x, y);
    // الجمرة في صدره
    const ex = x + 22, ey = y + 30;
    rect(g, ex - 2, ey - 2, 5, 5, C.f1); rect(g, ex - 1, ey - 1, 3, 3, C.f3); px(g, ex, ey, C.f4);
    g.globalAlpha = 1;
  }
}

export { DIRV, rgba };
