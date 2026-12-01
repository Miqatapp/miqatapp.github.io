// الصوت: مؤثرات مولّدة، وموسيقى على مقامات عربية بأرباع التون الحقيقية.
const MAQAM = {
  bayati: [0, 150, 300, 500, 700, 800, 1000],
  hijaz: [0, 100, 400, 500, 700, 800, 1000],
  saba: [0, 150, 300, 400, 700, 800, 1000],
  kurd: [0, 100, 300, 500, 700, 800, 1000],
  rast: [0, 200, 350, 500, 700, 900, 1050],
};
const D3 = 146.83, C3 = 130.81;

// تدوين: رقم = درجة المقام، _ تحت بأوكتاف، ^ فوق، - تمديد، . سكوت
const TRACKS = {
  title: {
    bpm: 76, maqam: 'rast', root: C3 * 2, lead: 'ney', bass: true, drums: 'soft',
    melody: '1 . 2 3 4 . 3 2 | 3 . . . 1 . . . | 5 . 4 3 4 . 5 6 | 5 . . . . . . . | 8 . 7 6 5 . 4 3 | 4 . 5 4 3 . 2 . | 3 . 2 1 2 . 7_ . | 1 . . . . . . .',
    bassline: '1 . . . 1 . . . | 4_ . . . 4_ . . . | 1 . . . 5_ . . . | 1 . . . 5_ . . .',
    rhythm: 'D . . T . . T . | D . . T . . . .',
  },
  village: {
    bpm: 92, maqam: 'bayati', root: D3 * 2, lead: 'ney', bass: true, drums: 'maqsum',
    melody: '5 - 4 3 4 - 3 2 | 3 - 2 1 2 - - . | 1 2 3 4 5 - 6 5 | 4 3 2 3 1 - - . | 8 - 7 6 5 - 6 5 | 4 - 5 4 3 - - . | 3 4 5 4 3 2 3 2 | 1 - - - . . . .',
    bassline: '1 . . 1 5_ . . . | 4_ . . 4_ 1 . . . | 1 . . 1 5_ . . . | 4_ . 5_ . 1 . . .',
    rhythm: 'D T . T D . T . ',
  },
  forest: {
    bpm: 80, maqam: 'kurd', root: D3 * 2, lead: 'pluck', bass: true, drums: 'sparse',
    melody: '1 . 2 . 3 . 2 1 | 7_ . . . 1 . . . | 3 . 4 . 5 . 4 3 | 2 . . . . . . . | 5 . 6 . 5 4 3 . | 4 . 3 2 1 . . . | 2 3 4 3 2 1 7_ 1 | 1 . . . . . . .',
    bassline: '1 . . . . . . . | 7__ . . . . . . . | 3_ . . . . . . . | 5__ . . . . . . .',
    rhythm: 'D . . . . . T . | D . . T . . T .',
  },
  cave: {
    bpm: 58, maqam: 'saba', root: D3 * 2, lead: 'ney', bass: true, drums: null, echo: true,
    melody: '1 . . . 2 . 3 . | 4 . . . 3 . . . | 2 . 1 . . . . . | . . . . . . . . | 3 . 4 . 5 . 4 . | 3 . 2 . 3 . . . | 2 . . 1 . . . . | . . . . . . . .',
    bassline: '1 - - - - - - - | 1 - - - - - - - | 5__ - - - - - - - | 1 - - - - - - -',
    rhythm: '',
  },
  ruins: {
    bpm: 84, maqam: 'hijaz', root: D3 * 2, lead: 'ney', bass: true, drums: 'sparse', echo: true,
    melody: '1 2 3 . 4 . 3 2 | 3 . . . . . . . | 5 4 3 2 3 . 2 1 | 2 . . . . . . . | 5 . 6 5 4 3 4 . | 5 . . . 4 3 2 . | 3 2 1 2 3 . 2 . | 1 . . . . . . .',
    bassline: '1 . . . . . . . | 1 . . . 7__ . . . | 1 . . . . . . . | 5__ . . . 1 . . .',
    rhythm: 'D . . . T . . . | D . . T . . . .',
  },
  boss: {
    bpm: 150, maqam: 'hijaz', root: D3 * 2, lead: 'pluck', bass: true, drums: 'boss',
    melody: '1 1 2 3 4 3 2 1 | 2 2 3 4 5 4 3 2 | 5 5 6 5 4 3 2 3 | 1 . 1 . 2 . 3 . | 8 7 6 5 6 5 4 3 | 4 3 2 3 4 5 6 5 | 4 3 2 1 2 3 2 1 | 1 . . . 5_ . 1 .',
    bassline: '1 . 1 . 1 . 1 . | 2 . 2 . 2 . 2 . | 5_ . 5_ . 5_ . 5_ . | 1 . 1 . 1 . 1 .',
    rhythm: 'D D T D . T T . ',
  },
  ending: {
    bpm: 72, maqam: 'rast', root: C3 * 2, lead: 'ney', bass: true, drums: 'soft',
    melody: '5 . 4 3 4 . 5 . | 6 . 5 4 3 . . . | 4 . 3 2 3 . 4 . | 5 . . . . . . . | 8 . 7 6 5 . 6 . | 5 . 4 3 4 . . . | 3 . 2 1 2 . 7_ . | 1 . . . . . . .',
    bassline: '1 . . . 5_ . . . | 4_ . . . 1 . . . | 4_ . . . 5_ . . . | 1 . . . . . . .',
    rhythm: 'D . . T . . T . ',
  },
};

function parse(seq) {
  const toks = seq.replace(/\|/g, ' ').trim().split(/\s+/).filter(Boolean);
  const ev = [];
  let cur = null;
  toks.forEach((t, i) => {
    if (t === '-') { if (cur) cur.len++; return; }
    cur = null;
    if (t === '.') return;
    let deg = parseInt(t, 10);
    for (const ch of t) { if (ch === '_') deg -= 7; if (ch === '^') deg += 7; }
    cur = { step: i, deg, len: 1 };
    ev.push(cur);
  });
  return { ev, steps: toks.length };
}

class Sound {
  constructor() { this.ctx = null; this.on = true; this.musicOn = true; this.track = null; this.timer = null; }

  init() {
    if (this.ctx) { if (this.ctx.state === 'suspended') this.ctx.resume(); return; }
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return;
    this.ctx = new AC();
    const c = this.ctx;
    this.master = c.createGain(); this.master.gain.value = 0.8; this.master.connect(c.destination);
    this.sfxBus = c.createGain(); this.sfxBus.gain.value = 0.55; this.sfxBus.connect(this.master);
    this.musicBus = c.createGain(); this.musicBus.gain.value = 0.32; this.musicBus.connect(this.master);
    // صدى للكهف والأطلال
    this.delay = c.createDelay(1); this.delay.delayTime.value = 0.32;
    this.fb = c.createGain(); this.fb.gain.value = 0.35;
    this.wet = c.createGain(); this.wet.gain.value = 0;
    this.delay.connect(this.fb); this.fb.connect(this.delay); this.delay.connect(this.wet); this.wet.connect(this.musicBus);
    const len = c.sampleRate;
    this.noise = c.createBuffer(1, len, c.sampleRate);
    const d = this.noise.getChannelData(0);
    for (let i = 0; i < len; i++) d[i] = Math.random() * 2 - 1;
  }

  setSfx(v) { this.on = v; }
  setMusic(v) {
    this.musicOn = v;
    if (!this.ctx) return;
    this.musicBus.gain.setTargetAtTime(v ? 0.32 : 0, this.ctx.currentTime, 0.1);
  }

  // ------------------------------------------------ أدوات بناء الأصوات
  env(gain, t, a, peak, dur, end = 0.0001) {
    gain.gain.setValueAtTime(0.0001, t);
    gain.gain.exponentialRampToValueAtTime(peak, t + a);
    gain.gain.exponentialRampToValueAtTime(end, t + dur);
  }
  osc(type, f, t, dur, peak, dest, a = 0.005) {
    const c = this.ctx, o = c.createOscillator(), g = c.createGain();
    o.type = type; o.frequency.setValueAtTime(f, t);
    this.env(g, t, a, peak, dur);
    o.connect(g); g.connect(dest);
    o.start(t); o.stop(t + dur + 0.05);
    return o;
  }
  noiseHit(t, dur, peak, freq, q, dest, type = 'bandpass') {
    const c = this.ctx, s = c.createBufferSource(), f = c.createBiquadFilter(), g = c.createGain();
    s.buffer = this.noise; f.type = type; f.frequency.value = freq; f.Q.value = q;
    this.env(g, t, 0.003, peak, dur);
    s.connect(f); f.connect(g); g.connect(dest);
    s.start(t, Math.random() * 0.5); s.stop(t + dur + 0.05);
    return f;
  }

  // ------------------------------------------------ المؤثرات
  sfx(name, arg) {
    if (!this.ctx || !this.on) return;
    const c = this.ctx, t = c.currentTime + 0.005, out = this.sfxBus;
    switch (name) {
      case 'swing': { const f = this.noiseHit(t, 0.12, 0.35, 1800, 1.2, out); f.frequency.exponentialRampToValueAtTime(600, t + 0.12); break; }
      case 'hit': { const o = this.osc('square', 320, t, 0.12, 0.25, out); o.frequency.exponentialRampToValueAtTime(90, t + 0.12); this.noiseHit(t, 0.06, 0.3, 3000, 1, out); break; }
      case 'cut': this.noiseHit(t, 0.15, 0.35, 2500, 0.8, out); this.osc('triangle', 600, t, 0.08, 0.15, out); break;
      case 'die': { const o = this.osc('sawtooth', 400, t, 0.4, 0.2, out); o.frequency.exponentialRampToValueAtTime(40, t + 0.4); this.noiseHit(t, 0.3, 0.25, 800, 0.7, out); break; }
      case 'hurt': { const o = this.osc('square', 220, t, 0.25, 0.3, out); o.frequency.exponentialRampToValueAtTime(70, t + 0.25); break; }
      case 'coin': this.osc('square', 988, t, 0.07, 0.15, out); this.osc('square', 1319, t + 0.07, 0.18, 0.15, out); break;
      case 'heart': this.osc('triangle', 660, t, 0.1, 0.25, out); this.osc('triangle', 880, t + 0.08, 0.2, 0.25, out); break;
      case 'heal': [523, 659, 784, 1046].forEach((f, i) => this.osc('triangle', f, t + i * 0.06, 0.25, 0.2, out)); break;
      case 'chest': [392, 494, 587, 784].forEach((f, i) => this.osc('square', f, t + i * 0.08, 0.2, 0.12, out)); break;
      case 'item': {
        const s = MAQAM.hijaz, r = 293.66;
        [0, 2, 4, 7].forEach((d, i) => { const f = r * Math.pow(2, (Math.floor(d / 7) * 1200 + s[d % 7]) / 1200); this.osc('triangle', f, t + i * 0.1, i === 3 ? 0.6 : 0.2, 0.25, out); this.osc('square', f * 2, t + i * 0.1, 0.12, 0.05, out); });
        break;
      }
      case 'blip': this.osc('square', arg || 440, t, 0.035, 0.05, out); break;
      case 'select': this.osc('square', 660, t, 0.05, 0.1, out); break;
      case 'error': this.osc('square', 140, t, 0.15, 0.2, out); this.osc('square', 110, t + 0.1, 0.15, 0.2, out); break;
      case 'door': this.noiseHit(t, 0.5, 0.2, 400, 0.5, out, 'lowpass'); break;
      case 'shot': { const o = this.osc('sawtooth', 700, t, 0.25, 0.12, out); o.frequency.exponentialRampToValueAtTime(200, t + 0.25); break; }
      case 'slam': { const o = this.osc('sine', 120, t, 0.5, 0.6, out); o.frequency.exponentialRampToValueAtTime(30, t + 0.5); this.noiseHit(t, 0.4, 0.4, 300, 0.5, out, 'lowpass'); break; }
      case 'roar': { const o = this.osc('sawtooth', 90, t, 1.2, 0.3, out, 0.1); o.frequency.linearRampToValueAtTime(60, t + 1.2); this.noiseHit(t, 1.2, 0.25, 500, 0.6, out, 'lowpass'); break; }
      case 'magic': [0, 4, 7, 11, 14].forEach((s, i) => this.osc('sine', 523 * Math.pow(2, s / 12), t + i * 0.07, 0.7, 0.15, out, 0.02)); break;
      case 'drain': { const o = this.osc('sawtooth', 600, t, 2.0, 0.12, out, 0.3); o.frequency.exponentialRampToValueAtTime(60, t + 2.0); break; }
      case 'whoosh': { const f = this.noiseHit(t, 0.6, 0.3, 200, 0.6, out); f.frequency.exponentialRampToValueAtTime(2500, t + 0.6); break; }
      case 'goat': { const o = this.osc('sawtooth', 380, t, 0.5, 0.12, out, 0.02); const l = c.createOscillator(), lg = c.createGain(); l.frequency.value = 18; lg.gain.value = 30; l.connect(lg); lg.connect(o.frequency); l.start(t); l.stop(t + 0.55); break; }
      case 'step': this.noiseHit(t, 0.04, 0.05, 900, 1, out); break;
    }
  }

  // ------------------------------------------------ الموسيقى
  freq(tr, deg) {
    const s = MAQAM[tr.maqam], d = deg - 1;
    const oct = Math.floor(d / 7), idx = ((d % 7) + 7) % 7;
    return tr.root * Math.pow(2, oct + s[idx] / 1200);
  }
  play(name) {
    if (!this.ctx) { this.pending = name; return; }
    if (this.track && this.track.name === name) return;
    const c = this.ctx;
    this.stopMusic();
    const def = TRACKS[name];
    if (!def) return;
    const tr = { name, ...def, mel: parse(def.melody), bas: parse(def.bassline), rhy: def.rhythm ? def.rhythm.replace(/\|/g, ' ').trim().split(/\s+/) : [] };
    tr.stepDur = 60 / tr.bpm / 2;
    tr.next = c.currentTime + 0.15;
    tr.i = 0;
    this.wet.gain.setTargetAtTime(def.echo ? 0.5 : 0, c.currentTime, 0.2);
    this.track = tr;
    this.musicBus.gain.cancelScheduledValues(c.currentTime);
    this.musicBus.gain.setValueAtTime(0.0001, c.currentTime);
    this.musicBus.gain.exponentialRampToValueAtTime(this.musicOn ? 0.32 : 0.0001, c.currentTime + 1.2);
    this.timer = setInterval(() => this.tick(), 30);
    this.tick();
  }
  stopMusic() {
    if (this.timer) clearInterval(this.timer);
    this.timer = null;
    this.track = null;
  }
  tick() {
    const tr = this.track, c = this.ctx;
    if (!tr) return;
    while (tr.next < c.currentTime + 0.2) {
      this.step(tr, tr.i, tr.next);
      tr.i++;
      tr.next += tr.stepDur;
    }
  }
  step(tr, i, t) {
    const mi = i % tr.mel.steps;
    for (const e of tr.mel.ev) if (e.step === mi) this.note(tr, tr.lead, this.freq(tr, e.deg), t, e.len * tr.stepDur);
    if (tr.bass) {
      const bi = i % tr.bas.steps;
      for (const e of tr.bas.ev) if (e.step === bi) this.note(tr, 'bass', this.freq(tr, e.deg) / 2, t, e.len * tr.stepDur);
    }
    if (tr.rhy.length) {
      const r = tr.rhy[i % tr.rhy.length];
      if (r === 'D') this.dum(t, tr.drums === 'boss' ? 0.9 : 0.6);
      else if (r === 'T') this.tak(t, tr.drums === 'boss' ? 0.35 : 0.22);
      if (tr.drums === 'maqsum' || tr.drums === 'boss') if (r === '.' && i % 2 === 1) this.tak(t, 0.07);
    }
  }
  note(tr, kind, f, t, dur) {
    const c = this.ctx, bus = this.musicBus;
    const dest = c.createGain(); dest.gain.value = 1; dest.connect(bus);
    if (tr.echo) dest.connect(this.delay);
    if (kind === 'ney') {
      const o = c.createOscillator(), o2 = c.createOscillator(), g = c.createGain(), lfo = c.createOscillator(), lg = c.createGain();
      o.type = 'sine'; o2.type = 'triangle';
      o.frequency.value = f; o2.frequency.value = f;
      lfo.frequency.value = 5.2; lg.gain.value = f * 0.006;
      lfo.connect(lg); lg.connect(o.frequency); lg.connect(o2.frequency);
      const g2 = c.createGain(); g2.gain.value = 0.35;
      o.connect(g); o2.connect(g2); g2.connect(g); g.connect(dest);
      const d = Math.max(0.18, dur * 0.95);
      g.gain.setValueAtTime(0.0001, t);
      g.gain.exponentialRampToValueAtTime(0.32, t + 0.07);
      g.gain.setValueAtTime(0.28, t + d - 0.08);
      g.gain.exponentialRampToValueAtTime(0.0001, t + d + 0.12);
      for (const x of [o, o2, lfo]) { x.start(t); x.stop(t + d + 0.2); }
      // نفس الناي
      const n = c.createBufferSource(), nf = c.createBiquadFilter(), ng = c.createGain();
      n.buffer = this.noise; nf.type = 'bandpass'; nf.frequency.value = f * 2; nf.Q.value = 2;
      this.env(ng, t, 0.04, 0.05, 0.25);
      n.connect(nf); nf.connect(ng); ng.connect(dest); n.start(t, Math.random() * 0.5); n.stop(t + 0.3);
    } else if (kind === 'pluck') {
      const o = c.createOscillator(), f1 = c.createBiquadFilter(), g = c.createGain();
      o.type = 'sawtooth'; o.frequency.value = f;
      f1.type = 'lowpass'; f1.Q.value = 4;
      f1.frequency.setValueAtTime(f * 8, t); f1.frequency.exponentialRampToValueAtTime(f * 1.2, t + 0.25);
      this.env(g, t, 0.004, 0.22, Math.min(0.9, 0.25 + dur));
      o.connect(f1); f1.connect(g); g.connect(dest);
      o.start(t); o.stop(t + 1);
    } else if (kind === 'bass') {
      const o = c.createOscillator(), g = c.createGain();
      o.type = 'triangle'; o.frequency.value = f;
      const d = Math.max(0.2, dur);
      g.gain.setValueAtTime(0.0001, t);
      g.gain.exponentialRampToValueAtTime(0.35, t + 0.02);
      g.gain.exponentialRampToValueAtTime(0.0001, t + d + 0.1);
      o.connect(g); g.connect(dest);
      o.start(t); o.stop(t + d + 0.15);
    }
  }
  dum(t, v) {
    const c = this.ctx, o = c.createOscillator(), g = c.createGain();
    o.frequency.setValueAtTime(150, t); o.frequency.exponentialRampToValueAtTime(52, t + 0.18);
    this.env(g, t, 0.004, v, 0.32);
    o.connect(g); g.connect(this.musicBus); o.start(t); o.stop(t + 0.35);
  }
  tak(t, v) { this.noiseHit(t, 0.07, v, 3200, 1.4, this.musicBus); }
}

export const sound = new Sound();
