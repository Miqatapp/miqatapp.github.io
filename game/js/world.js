// العالم: الخريطة الحالية، الكيانات، التصادم، الكاميرا، الجزيئات، والإضاءة.
import { TILE, mkCanvas, clamp, hexToRgb } from './gfx.js';
import { SOLID, BLOCKS_SHOTS, renderMap, drawWaterFx } from './tiles.js';

export class GameMap {
  constructor(id, def) {
    this.id = id; this.def = def;
    this.h = def.rows.length; this.w = def.rows[0].length;
    this.tiles = []; this.under = []; this.marks = [];
    this.exits = new Map();
    for (let y = 0; y < this.h; y++) {
      const row = [], und = [];
      for (let x = 0; x < this.w; x++) {
        const ch = def.rows[y][x];
        const spec = def.marks[ch];
        if (spec) {
          const g = spec.g || def.ground;
          row.push(g); und.push(g);
          this.marks.push({ ch, x, y, spec });
          if (spec.t === 'exit') this.exits.set(y * this.w + x, spec);
        } else { row.push(ch); und.push(def.ground); }
      }
      this.tiles.push(row); this.under.push(und);
    }
    const r = renderMap(this);
    this.base = r.base; this.top = r.top;
  }
  tile(tx, ty) { return (tx < 0 || ty < 0 || tx >= this.w || ty >= this.h) ? '#' : this.tiles[ty][tx]; }
  solid(tx, ty) { return SOLID.has(this.tile(tx, ty)); }
  blocksShot(tx, ty) { return BLOCKS_SHOTS.has(this.tile(tx, ty)); }
  entry(id) {
    const m = this.marks.find(m => m.spec.t === 'entry' && m.spec.id === id);
    return m || this.marks.find(m => m.spec.t === 'entry');
  }
}

export const overlap = (a, b) => a.x < b.x + b.w && a.x + a.w > b.x && a.y < b.y + b.h && a.y + a.h > b.y;

export class World {
  constructor(game, map) {
    this.game = game; this.map = map;
    this.ents = []; this.parts = []; this.t = 0;
    this.cam = { x: 0, y: 0, tx: null, ty: null, shake: 0, follow: null };
    this.frozen = false;
    this.flash = 0;
    this.lightC = null;
    this.ambientOverride = null;
  }
  add(e) { e.world = this; this.ents.push(e); if (e.init) e.init(); return e; }
  find(id) { return this.ents.find(e => e.id === id && !e.dead); }

  // ------------------------------------------------ التصادم
  hitsTile(e) {
    const x0 = Math.floor(e.x / TILE), x1 = Math.floor((e.x + e.w - 0.01) / TILE);
    const y0 = Math.floor(e.y / TILE), y1 = Math.floor((e.y + e.h - 0.01) / TILE);
    for (let ty = y0; ty <= y1; ty++) for (let tx = x0; tx <= x1; tx++) {
      if (e.flying ? this.map.blocksShot(tx, ty) : this.map.solid(tx, ty)) return true;
    }
    return false;
  }
  blocked(e) {
    if (this.hitsTile(e)) return true;
    if (e.ghost) return false;
    if (e.collideEnts) for (const o of this.ents) if (o !== e && o.solid && !o.dead && overlap(e, o)) return true;
    return false;
  }
  moveAxis(e, d, axis) {
    if (!d) return true;
    const steps = Math.ceil(Math.abs(d)), s = d / steps;
    for (let i = 0; i < steps; i++) {
      e[axis] += s;
      if (this.blocked(e)) { e[axis] -= s; return false; }
    }
    return true;
  }
  // حركة مع انزلاق على الزوايا
  move(e, dx, dy, nudge = false) {
    const okx = this.moveAxis(e, dx, 'x');
    const oky = this.moveAxis(e, dy, 'y');
    if (nudge) {
      if (!okx && Math.abs(dy) < 0.01 && dx) this.tryNudge(e, 'y', Math.sign(dx), 'x');
      if (!oky && Math.abs(dx) < 0.01 && dy) this.tryNudge(e, 'x', Math.sign(dy), 'y');
    }
    return okx && oky;
  }
  tryNudge(e, perp, dirSign, axis) {
    for (let k = 1; k <= 6; k++) for (const s of [-1, 1]) {
      const p0 = e[perp], a0 = e[axis];
      e[perp] = p0 + s * k; e[axis] = a0 + dirSign;
      const free = !this.blocked(e);
      e[perp] = p0; e[axis] = a0;
      if (free) { this.moveAxis(e, s * 0.75, perp); return; }
    }
  }
  query(box, pred) { return this.ents.filter(e => !e.dead && overlap(box, e) && (!pred || pred(e))); }
  lineClear(x0, y0, x1, y1) {
    const n = Math.ceil(Math.hypot(x1 - x0, y1 - y0) / 6);
    for (let i = 1; i < n; i++) {
      const x = x0 + (x1 - x0) * i / n, y = y0 + (y1 - y0) * i / n;
      if (this.map.blocksShot(Math.floor(x / TILE), Math.floor(y / TILE))) return false;
    }
    return true;
  }

  // ------------------------------------------------ الجزيئات
  burst(x, y, n, o = {}) {
    for (let i = 0; i < n; i++) {
      const a = Math.random() * Math.PI * 2, sp = (o.speed || 40) * (0.4 + Math.random() * 0.8);
      this.parts.push({
        x, y, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp - (o.up || 0),
        life: (o.life || 0.5) * (0.6 + Math.random() * 0.6), max: o.life || 0.5,
        size: o.size || 1, color: Array.isArray(o.color) ? o.color[i % o.color.length] : (o.color || '#fff'),
        grav: o.grav || 0, glow: o.glow || 0, drag: o.drag ?? 0.9, top: !!o.top,
      });
    }
  }
  part(p) { this.parts.push(Object.assign({ vx: 0, vy: 0, life: 1, max: 1, size: 1, color: '#fff', grav: 0, glow: 0, drag: 1 }, p)); }
  ambientFx(dt, vw, vh) {
    const fx = this.map.def.fx || (this.map.id === 'village' ? 'sand' : null);
    if (!fx) return;
    const cam = this.cam;
    const rate = { fireflies: 2.5, dust: 6, motes: 4, sand: 2 }[fx] || 0;
    if (Math.random() < rate * dt) {
      const x = cam.x + Math.random() * vw, y = cam.y + Math.random() * vh;
      if (fx === 'fireflies') this.part({ x, y, vx: (Math.random() - .5) * 10, vy: (Math.random() - .5) * 10, life: 4, max: 4, color: '#d8ff7a', glow: 10, wander: 1 });
      if (fx === 'dust') this.part({ x, y, vx: (Math.random() - .5) * 4, vy: 3 + Math.random() * 4, life: 3, max: 3, color: '#8a7fa0' });
      if (fx === 'motes') this.part({ x, y, vx: (Math.random() - .5) * 4, vy: -6 - Math.random() * 6, life: 3, max: 3, color: '#9fc0ff', glow: 6 });
      if (fx === 'sand') this.part({ x: cam.x - 4, y, vx: 30 + Math.random() * 20, vy: (Math.random() - .5) * 4, life: 6, max: 6, color: '#e8d1a0' });
    }
  }

  // ------------------------------------------------ التحديث
  update(dt, vw, vh) {
    this.t += dt;
    for (const e of this.ents) if (!e.dead && (!this.frozen || e.alwaysUpdate || e.path)) e.update(dt);
    this.ents = this.ents.filter(e => !e.dead);
    for (const p of this.parts) {
      p.life -= dt;
      if (p.wander) { p.vx += (Math.random() - .5) * 30 * dt; p.vy += (Math.random() - .5) * 30 * dt; }
      p.vy += p.grav * dt;
      const k = Math.pow(p.drag, dt * 60);
      p.vx *= k; p.vy *= k;
      p.x += p.vx * dt; p.y += p.vy * dt;
    }
    this.parts = this.parts.filter(p => p.life > 0);
    this.ambientFx(dt, vw, vh);
    this.updateCam(dt, vw, vh, false);
    if (this.cam.shake > 0) this.cam.shake = Math.max(0, this.cam.shake - dt * 18);
    if (this.flash > 0) this.flash = Math.max(0, this.flash - dt * 3);
  }
  updateCam(dt, vw, vh, snap) {
    const c = this.cam, f = c.follow;
    let tx, ty;
    if (c.tx !== null) { tx = c.tx - vw / 2; ty = c.ty - vh / 2; }
    else if (f) { tx = f.x + f.w / 2 - vw / 2; ty = f.y + f.h / 2 - vh / 2 - 6; }
    else return;
    const mw = this.map.w * TILE, mh = this.map.h * TILE;
    tx = mw <= vw ? (mw - vw) / 2 : clamp(tx, 0, mw - vw);
    ty = mh <= vh ? (mh - vh) / 2 : clamp(ty, 0, mh - vh);
    if (snap) { c.x = tx; c.y = ty; return; }
    const k = c.tx !== null ? (c.speed || 3) : 9;
    c.x += (tx - c.x) * Math.min(1, dt * k);
    c.y += (ty - c.y) * Math.min(1, dt * k);
  }

  // ------------------------------------------------ الرسم
  ambient() {
    if (this.ambientOverride) return this.ambientOverride;
    if (this.map.id === 'village') {
      const F = this.game.state.flags;
      if (F.lit) return [60, 30, 10, 0.06];
      if (!F.intro_done) return [6, 4, 22, 0.78];
      return [22, 14, 62, 0.56];
    }
    return this.map.def.ambient || null;
  }
  draw(g, vw, vh) {
    const c = this.cam;
    let ox = Math.round(c.x), oy = Math.round(c.y);
    if (c.shake > 0) { ox += Math.round((Math.random() - .5) * c.shake); oy += Math.round((Math.random() - .5) * c.shake); }
    g.fillStyle = '#05030a'; g.fillRect(0, 0, vw, vh);
    g.drawImage(this.map.base, -ox, -oy);
    drawWaterFx(g, this.map, { x: ox, y: oy }, this.t, vw, vh);
    // الكيانات مرتبة حسب العمق
    const vis = this.ents.filter(e => e.visible !== false && e.x + e.w > ox - 48 && e.x < ox + vw + 48 && e.y + e.h > oy - 64 && e.y < oy + vh + 64);
    for (const e of vis) if (e.drawUnder) e.drawUnder(g, -ox, -oy);
    vis.sort((a, b) => (a.layer || 0) - (b.layer || 0) || (a.y + a.h) - (b.y + b.h));
    for (const e of vis) e.draw(g, -ox, -oy);
    g.drawImage(this.map.top, -ox, -oy);
    for (const e of vis) if (e.drawOver) e.drawOver(g, -ox, -oy);
    // جزيئات
    for (const p of this.parts) {
      const a = Math.min(1, p.life / (p.max * 0.4));
      g.globalAlpha = a;
      g.fillStyle = p.color;
      g.fillRect(Math.round(p.x - ox), Math.round(p.y - oy), p.size, p.size);
    }
    g.globalAlpha = 1;
    this.drawLights(g, vw, vh, ox, oy);
    if (this.flash > 0) { g.fillStyle = `rgba(255,255,255,${this.flash})`; g.fillRect(0, 0, vw, vh); }
  }
  drawLights(g, vw, vh, ox, oy) {
    const amb = this.ambient();
    if (!amb || amb[3] <= 0) return;
    if (!this.lightC || this.lightC.width !== vw || this.lightC.height !== vh) { this.lightC = mkCanvas(vw, vh); this.lightG = this.lightC.getContext('2d'); }
    const lg = this.lightG;
    lg.globalCompositeOperation = 'source-over';
    lg.clearRect(0, 0, vw, vh);
    lg.fillStyle = `rgba(${amb[0]},${amb[1]},${amb[2]},${amb[3]})`;
    lg.fillRect(0, 0, vw, vh);
    lg.globalCompositeOperation = 'destination-out';
    const lights = [];
    for (const e of this.ents) if (!e.dead && e.light) { const l = e.light(); if (l) (Array.isArray(l) ? lights.push(...l) : lights.push(l)); }
    for (const p of this.parts) if (p.glow) lights.push({ x: p.x, y: p.y, r: p.glow * Math.min(1, p.life), color: p.color, a: 0.6 });
    for (const l of lights) {
      const x = l.x - ox, y = l.y - oy, r = l.r * (l.flick ? 1 + Math.sin(this.t * 13 + l.x) * 0.04 + Math.sin(this.t * 7.3) * 0.03 : 1);
      if (x < -r || y < -r || x > vw + r || y > vh + r) continue;
      const gr = lg.createRadialGradient(x, y, 0, x, y, r);
      gr.addColorStop(0, `rgba(0,0,0,${l.a ?? 1})`);
      gr.addColorStop(0.55, `rgba(0,0,0,${(l.a ?? 1) * 0.75})`);
      gr.addColorStop(1, 'rgba(0,0,0,0)');
      lg.fillStyle = gr;
      lg.fillRect(x - r, y - r, r * 2, r * 2);
    }
    g.drawImage(this.lightC, 0, 0);
    g.globalCompositeOperation = 'lighter';
    for (const l of lights) {
      if (!l.color || l.glowA === 0) continue;
      const x = l.x - ox, y = l.y - oy, r = l.r * 0.8;
      if (x < -r || y < -r || x > vw + r || y > vh + r) continue;
      const [cr, cg, cb] = hexToRgb(l.color);
      const gr = g.createRadialGradient(x, y, 0, x, y, r);
      gr.addColorStop(0, `rgba(${cr},${cg},${cb},${l.glowA ?? 0.22})`);
      gr.addColorStop(1, `rgba(${cr},${cg},${cb},0)`);
      g.fillStyle = gr;
      g.fillRect(x - r, y - r, r * 2, r * 2);
    }
    g.globalCompositeOperation = 'source-over';
  }
}
