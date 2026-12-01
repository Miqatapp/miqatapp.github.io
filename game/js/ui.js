// الواجهة: كل النصوص بالعربي تُعرض في DOM فوق اللعبة (أوضح من الرسم على الكانفس).
import { SPR, dataURL } from './art.js';
import { sound } from './audio.js';
import { input } from './input.js';

export const NAMES = {
  yazan: 'يزن', ruqayya: 'الجدّة رقيّة', salma: 'سلمى', badran: 'بدران', tamim: 'تميم',
  abusalem: 'أبو سالم', wadha: 'الخالة وضحى', zafaran: 'زعفران', golem: 'الحارس الحجري',
  nassar: 'نصّار', stranger: 'الغريب', goat: 'بسبوسة', ghoul: 'غول العتمة',
};
const VOICE = { yazan: 520, ruqayya: 380, salma: 600, badran: 300, tamim: 760, abusalem: 280, wadha: 470, zafaran: 860, golem: 140, nassar: 200, stranger: 200, goat: 900, ghoul: 90 };

const $ = id => document.getElementById(id);

export class UI {
  constructor() {
    this.q = null; this.toasts = []; this.toastT = 0;
    this.el = {
      hud: $('hud'), hearts: $('hearts'), coins: $('coins'), objective: $('objective'), banner: $('banner'),
      controls: $('controls'), act: $('btn-act'), potion: $('btn-potion'),
      dialog: $('dialog'), portrait: $('dlg-portrait'), name: $('dlg-name'), text: $('dlg-text'), choices: $('dlg-choices'), next: $('dlg-next'),
      toast: $('toast'), fade: $('fade'), boss: $('bossbar'), bossFill: $('bossbar-fill'),
      menu: $('menu'), bag: $('bag'), bagInfo: $('bag-info'), quests: $('quests'),
      title: $('title'), story: $('story'), over: $('gameover'), end: $('ending'),
    };
    this.el.dialog.addEventListener('pointerdown', e => {
      if (e.target.closest('button')) return;
      e.preventDefault();
      this.advance();
    });
  }

  initIcons() {
    const I = SPR.icons;
    this.img = {
      heart: dataURL(I.heart, 4), half: dataURL(I.heartHalf, 4), empty: dataURL(I.heartEmpty, 4),
      coin: dataURL(I.coin, 4),
    };
    document.documentElement.style.setProperty('--ico-sword', `url(${dataURL(I.sword1, 4)})`);
    document.documentElement.style.setProperty('--ico-honey', `url(${dataURL(I.honey, 4)})`);
    document.documentElement.style.setProperty('--ico-coin', `url(${this.img.coin})`);
  }

  // ------------------------------------------------ HUD
  showHud(v) { this.el.hud.hidden = !v; this.el.controls.hidden = !v; }
  hud(S) {
    const n = Math.ceil(S.maxHp / 2);
    let h = '';
    for (let i = 0; i < n; i++) {
      const v = S.hp - i * 2;
      h += `<img src="${v >= 2 ? this.img.heart : v === 1 ? this.img.half : this.img.empty}" alt="">`;
    }
    if (this._hearts !== h) { this.el.hearts.innerHTML = h; this._hearts = h; }
    this.el.coins.querySelector('span').textContent = S.coins;
    const pots = (S.inv.honey || 0) + (S.inv.bread || 0);
    this.el.potion.querySelector('span').textContent = pots;
    this.el.potion.classList.toggle('empty', pots === 0);
    document.getElementById('btn-attack').classList.toggle('nosword', !S.sword);
  }
  objective(text) {
    if (this._obj === text) return;
    this._obj = text;
    this.el.objective.textContent = text || '';
    this.el.objective.classList.toggle('on', !!text);
    if (text) { this.el.objective.classList.remove('pulse'); void this.el.objective.offsetWidth; this.el.objective.classList.add('pulse'); }
  }
  banner(text) {
    const b = this.el.banner;
    b.textContent = text;
    b.classList.remove('show'); void b.offsetWidth; b.classList.add('show');
  }
  actLabel(text) {
    if (this._act === text) return;
    this._act = text;
    this.el.act.textContent = text || '';
    this.el.act.classList.toggle('ready', !!text);
  }
  boss(frac) {
    if (frac === null || frac === undefined) { this.el.boss.hidden = true; return; }
    this.el.boss.hidden = false;
    this.el.bossFill.style.width = Math.max(0, frac * 100) + '%';
  }

  // ------------------------------------------------ الحوار
  get dialogOpen() { return !!this.q; }
  open(who, text) {
    const d = this.el.dialog;
    d.hidden = false; d.classList.toggle('narration', !who);
    this.pendingClose = false;
    const p = who && SPR.portraits[who];
    this.el.portrait.hidden = !p;
    if (p) {
      const c = this.el.portrait, g = c.getContext('2d');
      c.width = p.width; c.height = p.height;
      g.imageSmoothingEnabled = false; g.drawImage(p, 0, 0);
    }
    this.el.name.textContent = who ? NAMES[who] || who : '';
    this.el.name.hidden = !who;
    this.el.text.textContent = '';
    this.el.choices.innerHTML = '';
    this.el.next.hidden = true;
    this.q = { who, text, shown: 0, acc: 0, choices: null, sel: 0, res: null };
  }
  say(who, text) {
    return new Promise(res => { this.open(who, text); this.q.res = res; });
  }
  ask(who, text, options) {
    return new Promise(res => { this.open(who, text); this.q.choices = options; this.q.res = res; });
  }
  update(dt) {
    if (this.pendingClose) { this.pendingClose = false; if (!this.q) this.el.dialog.hidden = true; }
    const q = this.q;
    if (q && q.shown < q.text.length) {
      q.acc += dt * 48;
      const n = Math.min(q.text.length, Math.floor(q.acc));
      if (n !== q.shown) {
        if (Math.floor(n / 3) !== Math.floor(q.shown / 3) && q.text[n - 1] !== ' ') sound.sfx('blip', (VOICE[q.who] || 420) * (0.94 + Math.random() * 0.12));
        q.shown = n;
        this.el.text.textContent = q.text.slice(0, n);
        if (n >= q.text.length) this.finishText();
      }
    }
    if (q && q.choices && q.shown >= q.text.length) {
      if (input.hit('navUp')) this.select(q.sel - 1);
      if (input.hit('navDown')) this.select(q.sel + 1);
    }
    // التنبيهات
    if (this.toastT > 0) {
      this.toastT -= dt;
      if (this.toastT <= 0) { this.el.toast.classList.remove('show'); this.toastGap = 0.35; }
    } else if (this.toasts.length) {
      this.toastGap = (this.toastGap || 0) - dt;
      if (this.toastGap <= 0) this.showToast(this.toasts.shift());
    }
  }
  finishText() {
    const q = this.q;
    q.shown = q.text.length;
    this.el.text.textContent = q.text;
    if (q.choices) {
      this.el.choices.innerHTML = '';
      q.choices.forEach((c, i) => {
        const b = document.createElement('button');
        b.textContent = c;
        b.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); this.choose(i); });
        this.el.choices.appendChild(b);
      });
      this.select(0);
    } else this.el.next.hidden = false;
  }
  select(i) {
    const q = this.q, n = q.choices.length;
    q.sel = (i + n) % n;
    [...this.el.choices.children].forEach((b, k) => b.classList.toggle('sel', k === q.sel));
  }
  choose(i) {
    const q = this.q;
    if (!q || !q.choices) return;
    sound.sfx('select');
    this.q = null;
    this.pendingClose = true;
    q.res(i);
  }
  advance() {
    const q = this.q;
    if (!q) return;
    if (q.shown < q.text.length) { this.finishText(); return; }
    if (q.choices) { this.choose(q.sel); return; }
    this.q = null;
    this.pendingClose = true;
    q.res();
  }
  closeDialog() { this.q = null; this.el.dialog.hidden = true; }

  // ------------------------------------------------ تنبيهات الأغراض
  toast(iconId, text) { this.toasts.push({ iconId, text }); }
  showToast({ iconId, text }) {
    const t = this.el.toast;
    t.innerHTML = '';
    if (iconId && SPR.icons[iconId]) { const i = document.createElement('img'); i.src = dataURL(SPR.icons[iconId], 4); t.appendChild(i); }
    const s = document.createElement('span'); s.textContent = text; t.appendChild(s);
    t.classList.add('show');
    this.toastT = 2.4;
  }

  // ------------------------------------------------ الانتقالات
  fade(to, dur = 0.4) {
    const f = this.el.fade;
    f.style.transitionDuration = dur + 's';
    f.style.opacity = to;
    return new Promise(r => setTimeout(r, dur * 1000 + 30));
  }

  // ------------------------------------------------ القائمة
  openMenu(G) {
    this.el.menu.hidden = false;
    this.renderBag(G);
    this.renderQuests(G);
    this.tab(this._tab || 'bag');
  }
  closeMenu() { this.el.menu.hidden = true; }
  get menuOpen() { return !this.el.menu.hidden; }
  tab(name) {
    this._tab = name;
    for (const b of this.el.menu.querySelectorAll('[data-tab]')) b.classList.toggle('on', b.dataset.tab === name);
    for (const p of this.el.menu.querySelectorAll('.pane')) p.hidden = p.dataset.pane !== name;
  }
  renderBag(G) {
    const S = G.state, items = G.story.ITEMS, list = [];
    if (S.sword) list.push({ id: S.sword >= 2 ? 'sword2' : 'sword1', n: 1, ...G.story.SWORDS[S.sword] });
    for (const id in S.inv) if (S.inv[id] > 0 && items[id]) list.push({ id, n: S.inv[id], ...items[id] });
    const bag = this.el.bag;
    bag.innerHTML = '';
    if (!list.length) { bag.innerHTML = '<p class="empty">الحقيبة فارغة.</p>'; this.el.bagInfo.innerHTML = ''; return; }
    list.forEach((it, i) => {
      const b = document.createElement('button');
      b.className = 'slot';
      b.innerHTML = `<img src="${dataURL(SPR.icons[it.icon || it.id], 4)}" alt="">` + (it.n > 1 ? `<b>${it.n}</b>` : '');
      b.addEventListener('click', () => this.showItem(G, it, b));
      bag.appendChild(b);
      if (i === 0) this.showItem(G, it, b);
    });
  }
  showItem(G, it, btn) {
    for (const s of this.el.bag.children) s.classList.toggle('sel', s === btn);
    const info = this.el.bagInfo;
    info.innerHTML = `<h3></h3><p></p>`;
    info.querySelector('h3').textContent = it.name + (it.n > 1 ? ` ×${it.n}` : '');
    info.querySelector('p').textContent = it.desc;
    if (it.heal) {
      const u = document.createElement('button');
      u.className = 'use'; u.textContent = 'استخدم';
      u.addEventListener('click', () => { if (G.useItem(it.id)) { this.renderBag(G); } });
      info.appendChild(u);
    }
  }
  renderQuests(G) {
    const S = G.state, Q = G.story.QUESTS, el = this.el.quests;
    el.innerHTML = '';
    const ids = Object.keys(Q).filter(id => S.quests[id] !== undefined);
    if (!ids.length) { el.innerHTML = '<p class="empty">لا مهام بعد.</p>'; return; }
    for (const id of ids) {
      const q = Q[id], st = S.quests[id], done = st >= q.steps.length - 1;
      const d = document.createElement('div');
      d.className = 'quest' + (done ? ' done' : '') + (id === 'main' ? ' main' : '');
      d.innerHTML = '<h3></h3><p></p>';
      d.querySelector('h3').textContent = q.title;
      d.querySelector('p').textContent = q.steps[Math.min(st, q.steps.length - 1)];
      el.appendChild(d);
    }
  }
}
