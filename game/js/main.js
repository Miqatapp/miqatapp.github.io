// آخر القناديل: المحرك الرئيسي (الحلقة، الحالات، التحميل، الحفظ).
import { TILE, C } from './gfx.js';
import { buildAll } from './art.js';
import { MAPS } from './maps.js';
import { GameMap, World, overlap } from './world.js';
import { input, initInput } from './input.js';
import { sound } from './audio.js';
import { UI } from './ui.js';
import { Story } from './story.js';
import * as E from './entities.js';

const SAVE_KEY = 'akhir-alqanadeel-save-v1';
const SET_KEY = 'akhir-alqanadeel-settings';
const DEBUG = /[?&]debug/.test(location.search);

const PROLOGUE = [
  'في البدء، كان ليل أرض نُوران طويلاً لا ينتهي. تسكنه العتمة، وما يولد منها.',
  'ثم صعد الحرّاس السبعة إلى قمّة الجبل، فالتقطوا من نجم سُهيل سبع جمرات، ووضعوا كل جمرة في قنديل.',
  'ألف عام والقناديل السبعة تحرس الأرض. ما دام القنديل مشتعلاً، لا تقترب العتمة.',
  'لكن في السنوات الأخيرة بدأت القناديل تنطفئ، واحداً بعد الآخر... ولم يعرف أحد السبب.',
  'حتى لم يبقَ مشتعلاً إلا قنديل واحد، في واحة الرّيم، أقصى الجنوب.',
  'تحرسه الجدّة رقيّة. ومعها تلميذها: يزن.',
];

function freshState() {
  return { map: 'village', entry: 'start', hp: 6, maxHp: 6, coins: 0, sword: 0, inv: {}, flags: {}, quests: {}, stats: { kills: 0, time: 0 } };
}

class Game {
  constructor() {
    this.canvas = document.getElementById('screen');
    this.g = this.canvas.getContext('2d');
    this.state = freshState();
    this.maps = {}; this.lockN = 0; this.timers = []; this.mode = 'boot';
    this.ui = new UI(); this.story = new Story(this);
    this.godMode = false;
  }
  get locked() { return this.lockN > 0; }

  // ------------------------------------------------ التشغيل
  boot() {
    buildAll();
    this.ui.initIcons();
    initInput();
    this.resize();
    addEventListener('resize', () => this.resize());
    addEventListener('orientationchange', () => setTimeout(() => this.resize(), 200));
    document.addEventListener('visibilitychange', () => {
      if (!sound.ctx) return;
      if (document.hidden) sound.ctx.suspend(); else sound.ctx.resume();
    });
    this.loadSettings();
    this.setupScreens();
    this.showTitle();
    requestAnimationFrame(t => this.frame(t));
    if (DEBUG) this.debugKeys();
  }
  resize() {
    const dpr = Math.min(window.devicePixelRatio || 1, 3), W = window.innerWidth, H = window.innerHeight;
    const s = Math.max(1, Math.round(Math.min(W, H) * dpr / (TILE * 12)));
    this.vw = Math.ceil(W * dpr / s); this.vh = Math.ceil(H * dpr / s);
    this.canvas.width = this.vw; this.canvas.height = this.vh;
    this.canvas.style.width = W + 'px'; this.canvas.style.height = H + 'px';
    this.g.imageSmoothingEnabled = false;
    if (this.world) this.world.updateCam(0, this.vw, this.vh, true);
    document.body.classList.toggle('portrait', H > W);
  }

  // ------------------------------------------------ السكربتات
  async script(fn) {
    this.lockN++;
    try { await fn(); } catch (e) { console.error(e); }
    finally {
      this.lockN--;
      if (this.lockN === 0) this.ui.closeDialog();
    }
  }
  wait(s) { return new Promise(r => this.timers.push({ t: s, r })); }

  // ------------------------------------------------ الخرائط
  loadMap(id, entryId) {
    const S = this.state, F = S.flags;
    const map = this.maps[id] || (this.maps[id] = new GameMap(id, MAPS[id]));
    const W = new World(this, map);
    this.world = W;
    const P = this.player || (this.player = new E.Player());
    Object.assign(P, { dead: false, path: null, atk: 0, kbT: 0, inv: 0, visible: true });
    W.add(P);
    this.spawn(W);
    const ent = map.entry(entryId);
    P.at(ent.x, ent.y);
    if (ent.x < 3) P.dir = 'right'; else if (ent.x > map.w - 4) P.dir = 'left'; else if (ent.y > map.h - 4) P.dir = 'up'; else if (ent.y < 4) P.dir = 'down';
    P.resetTrail();
    if (F.fox_joined) { const f = W.add(new E.Critter('fox', { id: 'zafaran', follow: true, lag: 9 })); f.x = P.x; f.y = P.y; }
    if (F.goat_follow && !F.goat_home) { const g = W.add(new E.Critter('goat', { id: 'goat', follow: true, lag: 18 })); g.x = P.x; g.y = P.y; }
    W.cam.follow = P;
    W.updateCam(0, this.vw, this.vh, true);
    S.map = id; S.entry = ent.spec.id;
    if (F.intro_done) {
      if (this.curMap !== id) this.ui.banner(map.def.name);
      sound.play(map.def.music);
    }
    this.curMap = id;
    this.ui.boss(null);
    this.refreshObjective();
    this.save();
    return W;
  }
  spawn(W) {
    const F = this.state.flags, mid = W.map.id;
    for (const m of W.map.marks) {
      const s = m.spec;
      let e = null;
      if (s.t === 'npc') {
        switch (s.id) {
          case 'ruqayya': if (F.intro_done) e = new E.NPC('ruqayya'); break;
          case 'zafaran': if (!F.fox_joined) e = new E.Critter('fox', { id: 'zafaran' }); break;
          case 'goat': if (!F.goat_follow) e = new E.Critter('goat', { id: 'goat' }); break;
          case 'golem': e = new E.Golem(); if (F.golem_done) { e.at(32, 4); W.add(e); e = null; } break;
          case 'nassar': if (!F.boss_done) { e = new E.NPC('nassar'); e.id = 'stranger'; e.solid = false; } break;
          case 'tamim': e = new E.NPC('tamim', { wander: 1 }); break;
          case 'badran': e = new E.NPC('badran', { dir: 'left' }); break;
          default: e = new E.NPC(s.id);
        }
      } else if (s.t === 'obj') {
        switch (s.kind) {
          case 'lantern': e = new E.LanternTower(); break;
          case 'tent': e = new E.Tent(); break;
          case 'anvil': e = new E.Anvil(); break;
          case 'sign': e = new E.Sign(s.id, mid === 'ruins'); break;
          case 'chest': e = new E.Chest(s); break;
          case 'bush': e = new E.Cuttable('bush'); break;
          case 'bramble': {
            if (s.group === 'fox' && F.fox_joined) break;
            const key = `br_${mid}_${m.x}_${m.y}`;
            if (!s.group && F[key]) break;
            e = new E.Cuttable('bramble', { group: s.group || null });
            if (!s.group) e.persist = key;
            break;
          }
          case 'mushroom': e = new E.Mushroom(); break;
          case 'brazier': e = new E.Brazier(); break;
          case 'altar': e = new E.Altar(); break;
          case 'portal': if (F.portal_on) e = new E.Portal(); break;
        }
      } else if (s.t === 'enemy') {
        e = s.kind === 'blob' ? new E.Blob() : s.kind === 'bat' ? new E.Bat() : new E.Wolf();
      } else if (s.t === 'trigger') {
        if (s.id === 'boss' ? !F.boss_done : !F['trg_' + s.id]) e = new E.Trigger(s.id);
      }
      if (e) { e.at(m.x, m.y); W.add(e); }
    }
    if (mid === 'village' && F.goat_home) { const g = new E.Critter('goat', { id: 'goat' }); g.at(37, 15); W.add(g); }
  }
  spawnBoss(tx, ty) {
    const g = new E.Ghoul();
    g.at(tx, ty);
    this.world.add(g);
    return g;
  }

  // ------------------------------------------------ اللعب
  findInteract() {
    const P = this.player, W = this.world;
    if (!P || !W) return null;
    const [dx, dy] = E.DIRV[P.dir];
    const probe = { x: P.cx - 7 + dx * 11, y: P.cy - 7 + dy * 11, w: 14, h: 14 };
    let best = null, bd = 1e9;
    for (const e of W.ents) {
      if (e === P || e.dead || !e.prompt || !e.interact) continue;
      if (!overlap(probe, e)) continue;
      const d = Math.hypot(e.cx - P.cx, e.cy - P.cy);
      if (d < bd) { bd = d; best = e; }
    }
    return best;
  }
  tryInteract() {
    if (this.locked) return;
    const e = this.findInteract();
    if (e) this.script(() => e.interact());
  }
  checkExit() {
    const P = this.player, map = this.world.map;
    const spec = map.exits.get(Math.floor(P.cy / TILE) * map.w + Math.floor(P.cx / TILE));
    if (spec) this.useExit(spec);
  }
  useExit(spec) {
    const need = spec.need;
    if (need && !(need === 'sword' ? this.state.sword : this.story.has(need))) { this.script(() => this.story.blocked(need, spec)); return; }
    this.script(async () => {
      sound.sfx('door');
      await this.ui.fade(1, 0.35);
      this.loadMap(spec.to, spec.entry);
      await this.ui.fade(0, 0.35);
      await this.story.onEnter(spec.to);
    });
  }
  drop(kind, x, y) { this.world.add(new E.Pickup(kind, x, y)); }
  collect(kind) {
    const S = this.state;
    if (kind === 'coin') { S.coins++; sound.sfx('coin'); }
    else { S.hp = Math.min(S.maxHp, S.hp + 2); sound.sfx('heart'); }
    this.ui.hud(S);
  }
  useItem(id) {
    const S = this.state, it = this.story.ITEMS[id];
    if (!it || !it.heal || !S.inv[id]) return false;
    if (S.hp >= S.maxHp) { sound.sfx('error'); this.ui.toast(null, 'قلوبك ممتلئة'); return false; }
    S.inv[id]--;
    S.hp = Math.min(S.maxHp, S.hp + it.heal);
    sound.sfx('heal');
    const P = this.player;
    if (P && this.world) this.world.burst(P.cx, P.cy - 8, 14, { color: [C.red2, C.pink, C.white], speed: 30, life: 0.8, up: 30 });
    this.ui.hud(S);
    return true;
  }
  quickHeal() {
    const S = this.state;
    if (S.inv.bread) return this.useItem('bread');
    if (S.inv.honey) return this.useItem('honey');
    sound.sfx('error');
    return false;
  }
  refreshObjective() {
    const m = this.state.quests.main;
    this.ui.objective(m === undefined || m >= 7 ? '' : this.story.QUESTS.main.steps[m]);
  }
  onDeath() {
    if (this.dying) return;
    this.dying = true;
    this.script(async () => {
      const P = this.player, W = this.world;
      sound.stopMusic(); sound.sfx('die');
      W.burst(P.cx, P.cy - 6, 30, { color: [C.f2, C.f3, C.white], speed: 60, life: 1 });
      P.visible = false;
      await this.wait(1.2);
      await this.ui.fade(1, 0.6);
      this.ui.boss(null);
      await this.overlay('gameover');
      this.state.hp = this.state.maxHp;
      this.loadMap(this.state.map, this.state.entry);
      this.dying = false;
      this.ui.hud(this.state);
      await this.ui.fade(0, 0.6);
    });
  }

  // ------------------------------------------------ الحلقة
  frame(t) {
    const dt = Math.min(0.05, (t - (this.last ?? t)) / 1000);
    this.last = t;
    try { this.update(dt); this.render(); } catch (e) { console.error(e); }
    input.endFrame();
    requestAnimationFrame(tt => this.frame(tt));
  }
  update(dt) {
    if (this.mode !== 'menu' && this.timers.length) {
      const done = [];
      for (const tm of this.timers) { tm.t -= dt; if (tm.t <= 0) done.push(tm); }
      if (done.length) { this.timers = this.timers.filter(tm => tm.t > 0); done.forEach(tm => tm.r()); }
    }
    this.ui.update(dt);
    const W = this.world;
    if (this.mode === 'title') {
      if (W) {
        const k = W.t * 0.08;
        W.cam.tx = 320 + Math.sin(k) * 170; W.cam.ty = 190 + Math.sin(k * 0.7) * 50; W.cam.speed = 1;
        W.update(dt, this.vw, this.vh);
      }
      return;
    }
    if (this.mode === 'menu') { if (input.hit('menu')) this.closeMenu(); return; }
    if (this.mode !== 'play' || !W) return;
    if (input.hit('menu') && !this.locked) { this.openMenu(); return; }
    if (this.ui.dialogOpen && (input.hit('act') || input.hit('attack'))) this.ui.advance();
    W.frozen = this.locked;
    W.update(dt, this.vw, this.vh);
    if (!this.locked) this.checkExit();
    const it = this.locked ? null : this.findInteract();
    this.ui.actLabel(it ? it.prompt : null);
    this.state.stats.time += dt;
  }
  render() {
    if (this.world) this.world.draw(this.g, this.vw, this.vh);
  }

  // ------------------------------------------------ الحفظ والإعدادات
  save() {
    if (!this.state.flags.intro_done) return;
    try { localStorage.setItem(SAVE_KEY, JSON.stringify(this.state)); } catch (_) { /* التخزين غير متاح */ }
  }
  loadSave() {
    if (this.hotState) return this.hotState;
    try { const s = JSON.parse(localStorage.getItem(SAVE_KEY) || 'null'); return s && s.flags && s.flags.intro_done ? s : null; } catch (_) { return null; }
  }
  loadSettings() {
    let s = {};
    try { s = JSON.parse(localStorage.getItem(SET_KEY) || '{}'); } catch (_) { /* ignore */ }
    this.settings = { music: s.music !== false, sfx: s.sfx !== false };
    sound.setMusic(this.settings.music); sound.setSfx(this.settings.sfx);
  }
  saveSettings() { try { localStorage.setItem(SET_KEY, JSON.stringify(this.settings)); } catch (_) { /* ignore */ } }

  // ------------------------------------------------ الشاشات
  setupScreens() {
    const $ = id => document.getElementById(id);
    const bn = $('btn-new');
    bn.addEventListener('click', () => {
      // تأكيد داخل الصفحة (نوافذ confirm ممنوعة في بعض البيئات)
      if (this.loadSave() && !bn.dataset.sure) {
        bn.dataset.sure = '1'; bn.textContent = 'اضغط مرة أخرى: سيُمسح الحفظ الحالي';
        setTimeout(() => { delete bn.dataset.sure; bn.textContent = 'رحلة جديدة'; }, 4000);
        return;
      }
      this.newGame();
    });
    $('btn-continue').addEventListener('click', () => this.continueGame());
    $('btn-menu').addEventListener('click', () => { if (this.mode === 'play' && !this.locked) this.openMenu(); });
    for (const b of document.querySelectorAll('#menu [data-tab]')) b.addEventListener('click', () => this.ui.tab(b.dataset.tab));
    $('menu-close').addEventListener('click', () => this.closeMenu());
    const mus = $('opt-music'), sfx = $('opt-sfx');
    mus.checked = this.settings.music; sfx.checked = this.settings.sfx;
    mus.addEventListener('change', () => { this.settings.music = mus.checked; sound.setMusic(mus.checked); this.saveSettings(); });
    sfx.addEventListener('change', () => { this.settings.sfx = sfx.checked; sound.setSfx(sfx.checked); this.saveSettings(); });
    $('opt-title').addEventListener('click', () => { this.save(); location.reload(); });
    $('opt-full').addEventListener('click', () => this.fullscreen());
  }
  showTitle() {
    this.state = freshState();
    this.loadMap('village', 'start');
    this.player.visible = false;
    this.mode = 'title';
    this.ui.el.title.hidden = false;
    document.getElementById('btn-continue').hidden = !this.loadSave();
    const ua = navigator.userAgent;
    const apk = document.getElementById('apk-link');
    if (apk) apk.hidden = !/Android/i.test(ua) || /; wv\)/.test(ua);
  }
  fullscreen() {
    const d = document.documentElement;
    try {
      const p = d.requestFullscreen ? d.requestFullscreen({ navigationUI: 'hide' }) : null;
      if (p && p.then) p.then(() => { try { screen.orientation.lock('landscape').catch(() => {}); } catch (_) { /* ignore */ } }).catch(() => {});
    } catch (_) { /* غير مدعوم */ }
  }
  async newGame() {
    sound.init();
    if (/Android|iPhone|iPad/i.test(navigator.userAgent)) this.fullscreen();
    this.hotState = null;
    try { localStorage.removeItem(SAVE_KEY); } catch (_) { /* ignore */ }
    this.ui.el.title.hidden = true;
    this.mode = 'story';
    sound.play('title');
    await this.prologue();
    this.state = freshState();
    this.curMap = null;
    this.loadMap('village', 'start');
    this.mode = 'play';
    this.script(() => this.story.intro());
  }
  continueGame() {
    sound.init();
    if (/Android|iPhone|iPad/i.test(navigator.userAgent)) this.fullscreen();
    const s = this.loadSave();
    if (!s) return;
    this.state = Object.assign(freshState(), s);
    this.ui.el.title.hidden = true;
    this.curMap = null;
    this.loadMap(s.map, s.entry);
    this.mode = 'play';
    this.ui.showHud(true);
    this.ui.hud(this.state);
    this.ui.fade(1, 0);
    this.ui.fade(0, 0.8);
  }
  prologue() {
    const el = this.ui.el.story, txt = el.querySelector('.story-text'), skip = el.querySelector('.story-skip');
    el.hidden = false;
    return new Promise(done => {
      let i = -1, busy = false, finished = false;
      const end = () => {
        if (finished) return;
        finished = true;
        el.removeEventListener('pointerdown', next); removeEventListener('keydown', key); skip.removeEventListener('click', onSkip);
        el.classList.remove('on');
        setTimeout(() => { el.hidden = true; done(); }, 600);
      };
      const next = e => {
        if (e && e.target === skip) return;
        if (busy) return;
        i++;
        if (i >= PROLOGUE.length) return end();
        busy = true;
        txt.classList.remove('show');
        setTimeout(() => { txt.textContent = PROLOGUE[i]; txt.classList.add('show'); busy = false; }, i === 0 ? 50 : 450);
      };
      const key = e => { if (e.code === 'Enter' || e.code === 'Space' || e.code === 'KeyE') next(); if (e.code === 'Escape') end(); };
      const onSkip = e => { e.stopPropagation(); end(); };
      el.addEventListener('pointerdown', next); addEventListener('keydown', key); skip.addEventListener('click', onSkip);
      requestAnimationFrame(() => el.classList.add('on'));
      next();
    });
  }
  overlay(id) {
    const el = this.ui.el[id === 'gameover' ? 'over' : 'end'];
    el.hidden = false;
    return new Promise(res => {
      const btns = el.querySelectorAll('button');
      const h = e => { btns.forEach(b => b.removeEventListener('click', h)); el.hidden = true; res(e.currentTarget.dataset.v); };
      btns.forEach(b => b.addEventListener('click', h));
    });
  }
  async showEnding() {
    const S = this.state, el = this.ui.el.end;
    const m = Math.floor(S.stats.time / 60), s = Math.floor(S.stats.time % 60);
    el.querySelector('.end-stats').innerHTML =
      `<div><b>${m}:${String(s).padStart(2, '0')}</b><span>مدة الرحلة</span></div>` +
      `<div><b>${S.stats.kills}</b><span>ظلال هُزمت</span></div>` +
      `<div><b>${S.coins}</b><span>درهماً</span></div>`;
    await this.ui.fade(1, 1);
    const v = await this.overlay('ending');
    if (v === 'title') { location.reload(); return; }
    await this.ui.fade(0, 0.8);
  }
  openMenu() { this.mode = 'menu'; this.ui.openMenu(this); }
  closeMenu() { this.ui.closeMenu(); this.mode = 'play'; }

  debugKeys() {
    window.game = this;
    addEventListener('keydown', e => {
      if (this.mode !== 'play' || this.locked) return;
      const maps = { Digit1: 'village', Digit2: 'forest', Digit3: 'cave', Digit4: 'ruins' };
      if (maps[e.code]) this.loadMap(maps[e.code], null);
      if (e.code === 'KeyG') { this.godMode = !this.godMode; this.ui.toast(null, 'god ' + this.godMode); }
    });
  }
}

const game = new Game();
window.__game = game;
// لو انعادت الصفحة وهي مفتوحة، ترجع الرحلة من حيث وقفت
const hot = window.claude && window.claude.hot;
if (hot && hot.snapshot) hot.snapshot(() => (game.state.flags.intro_done ? { state: game.state } : {}));
const start = data => {
  if (data && data.state && data.state.flags && data.state.flags.intro_done) game.hotState = data.state;
  game.boot();
};
// يستدعيها تطبيق الأندرويد لما يطلع اللاعب منه أو يرجع
window.__pauseAudio = p => { if (sound.ctx) (p ? sound.ctx.suspend() : sound.ctx.resume()); };
if (hot && hot.ready) hot.ready(start); else start((hot && hot.data) || {});
