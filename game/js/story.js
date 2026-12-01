// القصة: الأغراض، المهام، الحوارات، والمشاهد. كل شي مكتوب هنا كسكربتات async.
import { TILE, C } from './gfx.js';
import { sound } from './audio.js';
import { NPC, Critter, Cuttable, Portal } from './entities.js';

export const ITEMS = {
  honey: { name: 'عسل السِّدر', desc: 'قارورة عسل صافٍ من شجر السدر. تعيد قلبين.', heal: 4, icon: 'honey' },
  bread: { name: 'رغيف الخالة وضحى', desc: 'خبز حارّ من تنّور الواحة. يعيد قلباً واحداً.', heal: 2, icon: 'bread' },
  lantern: { name: 'فانوس نحاسي', desc: 'فانوس صغير من بضاعة بدران. ينير الأماكن المظلمة.', icon: 'lantern' },
  shard: { name: 'شظية نيزك', desc: 'حجر داكن تلمع في داخله نقطة ضوء، كأن نجمة سقطت فيه.', icon: 'shard' },
  ember: { name: 'جمرة سُهيل', desc: 'جمرة من نجم سهيل. دافئة، ولا تحرق اليد التي تحملها.', icon: 'ember' },
};
export const SWORDS = {
  1: { name: 'سيف النحاس', desc: 'صنعته سلمى في ليلة واحدة. خفيف، وحادّ بما يكفي.', icon: 'sword1' },
  2: { name: 'سيف النيزك', desc: 'سيف من حديد سقط من السماء. أخفّ من الريشة، وضربته ضعف النحاس.', icon: 'sword2' },
};
export const QUESTS = {
  main: {
    title: 'الجمرة المسروقة', steps: [
      'تحدّث إلى الجدّة رقيّة عند القنديل.',
      'اذهب إلى سلمى في الحدادة، شمال شرق الساحة.',
      'اعبر غابة النخيل الهامس، شرق الواحة.',
      'ادخل كهف الصدى شمال الغابة. ستحتاج فانوساً.',
      'اجتز الحارس الحجري في أعماق الكهف.',
      'استعد الجمرة من أطلال سُهيل.',
      'عد إلى الواحة وأشعل القنديل.',
      'تمّ: عاد النور إلى واحة الرّيم.',
    ],
  },
  goat: { title: 'بسبوسة الضائعة', steps: ['ابحث عن عنزة تميم في الغابة.', 'أعد بسبوسة إلى تميم في الواحة.', 'تمّ: عادت بسبوسة إلى البيت.'] },
  shard: { title: 'حجر من السماء', steps: ['ابحث في كهف الصدى عن حجر يلمع كأن فيه نجمة.', 'أعطِ شظية النيزك لسلمى.', 'تمّ: صار معك سيف النيزك.'] },
};

const SIGNS = {
  v_plaza: 'قنديل واحة الرّيم. أُشعل قبل ألف عام، ولم ينطفئ ليلةً واحدة.',
  v_gate: 'شرقاً: غابة النخيل الهامس. احذر الظلال بعد المغيب.',
  f_enter: 'غابة النخيل الهامس. يقال إن النخيل هنا يهمس بأسماء من يمرّ بها. لا تردّ عليه.',
  f_cave: 'كهف الصدى، شمالاً. لا تدخله إن كنت تحب صوتك، فسيعيده إليك مئة مرة.',
  r_tablet1: 'هنا صنع الحرّاس السبعة القناديل. ومن هنا يُعاد إشعالها، إن انطفأت.',
  r_tablet2: 'العتمة لا تموت، إنها تنام. والقنديل ليس سيفاً... بل تهويدة. (حارس الجنوب الأول)',
};

const RIDDLES = [
  { q: 'شيءٌ... كلّما أخذتَ منه... كَبُر. ما هو؟', a: ['الحفرة', 'الظلّ', 'العُمر'], ok: 0 },
  { q: 'له أسنان... ولا يعضّ. ما هو؟', a: ['الذئب العجوز', 'المِشط', 'الجبل'], ok: 1 },
  { q: 'يمشي بلا قدمين... ويبكي بلا عينين. ما هو؟', a: ['الريح', 'النهر', 'السحاب'], ok: 2 },
];

export class Story {
  constructor(G) { this.G = G; this.ITEMS = ITEMS; this.QUESTS = QUESTS; this.SWORDS = SWORDS; this.newsRot = {}; }
  get S() { return this.G.state; }
  get F() { return this.G.state.flags; }
  get W() { return this.G.world; }
  get P() { return this.G.player; }

  // ------------------------------------------------ أدوات
  say(who, text) { return this.G.ui.say(who, text); }
  ask(who, text, opts) { return this.G.ui.ask(who, text, opts); }
  wait(s) { return this.G.wait(s); }
  has(id) { return (this.S.inv[id] || 0) > 0; }
  give(id, n = 1) {
    this.S.inv[id] = (this.S.inv[id] || 0) + n;
    sound.sfx('item');
    this.G.ui.toast(ITEMS[id].icon, `حصلت على: ${ITEMS[id].name}${n > 1 ? ' ×' + n : ''}`);
    this.G.ui.hud(this.S);
  }
  take(id, n = 1) { this.S.inv[id] = Math.max(0, (this.S.inv[id] || 0) - n); this.G.ui.hud(this.S); }
  coins(n) { this.S.coins += n; sound.sfx('coin'); this.G.ui.toast('coin', `+${n} درهماً`); this.G.ui.hud(this.S); }
  quest(id, stage) {
    const isNew = this.S.quests[id] === undefined;
    if (!isNew && this.S.quests[id] >= stage) return;
    this.S.quests[id] = stage;
    if (isNew && id !== 'main') this.G.ui.toast(null, `مهمة جديدة: ${QUESTS[id].title}`);
    this.G.refreshObjective();
    this.G.save();
  }
  main() { return this.S.quests.main ?? 0; }
  rot(key, lines) { const i = this.newsRot[key] = ((this.newsRot[key] ?? -1) + 1) % lines.length; return lines[i]; }
  run(name, arg) { if (this[name]) this.G.script(() => this[name](arg)); }
  freeze(v) { this.W.frozen = v; }

  // ------------------------------------------------ علامة "!" فوق الشخصيات
  news(id) {
    const F = this.F, m = this.main();
    switch (id) {
      case 'ruqayya': return m === 6;
      case 'salma': return m === 1 || (this.has('shard') && this.S.sword < 2);
      case 'tamim': return this.S.quests.goat === undefined || (F.goat_follow && !F.goat_home);
      case 'badran': return !F.met_badran;
      case 'wadha': return !F.got_bread;
      case 'abusalem': return !F.met_abusalem;
      case 'zafaran': return !F.fox_joined;
      case 'golem': return !F.golem_done;
      case 'goat': return !F.goat_follow;
      default: return false;
    }
  }

  // ------------------------------------------------ الكلام
  async talk(id, ent) {
    const fn = this['talk_' + id];
    if (fn) return fn.call(this, ent);
    return this.say(null, '...');
  }
  async sign(id) {
    await this.say(null, SIGNS[id]);
    if (id === 'v_plaza' && this.F.intro_done && !this.F.lit) await this.say('yazan', '...حتى الليلة.');
  }

  // ================================================================ المقدمة
  async intro() {
    const { G } = this, W = this.W, P = this.P;
    const lan = W.find('lantern');
    G.ui.showHud(false);
    W.cam.tx = lan.cx; W.cam.ty = lan.y - 6; W.cam.speed = 2;
    W.updateCam(0, G.vw, G.vh, true);
    P.dir = 'down';
    G.ui.fade(1, 0);
    sound.play('title');
    await this.wait(0.3);
    await G.ui.fade(0, 2.2);
    await this.wait(0.6);
    await this.say('yazan', '(يتثاءب) ليلة هادئة أخرى...');
    await this.say('yazan', 'الجدّة تقول إن حارس القنديل لا ينام أبداً. لكنها لم تقل شيئاً عن النعاس.');
    sound.play('cave');
    for (let i = 0; i < 5; i++) { lan.flick = 0.09; await this.wait(0.12); lan.flick = 0; await this.wait(0.2 + Math.random() * 0.2); }
    P.dir = 'up';
    await this.say('yazan', 'اللهب يرتجف؟ لكن لا توجد ريح...');
    // يظهر الغريب
    const n = W.add(new NPC('nassar', { dir: 'left' }));
    n.at(23, 11); n.solid = false; n.id = 'stranger';
    W.burst(n.cx, n.cy - 6, 30, { color: [C.x0, C.x2, C.x3, C.x5], speed: 60, life: 0.8 });
    sound.sfx('whoosh');
    W.cam.tx = (lan.cx + n.cx) / 2;
    await this.wait(0.8);
    P.dir = 'right';
    await this.say('stranger', 'ألف عام... وما زلتم تظنّون أن الضوء يحميكم.');
    await this.say('yazan', 'من أنت؟! ابتعد عن القنديل!');
    await this.say('stranger', 'هذه الجمرة لم تكن لكم يوماً.');
    // سحب الجمرة
    sound.sfx('drain');
    const t0 = W.t;
    while (W.t - t0 < 2.2) {
      const k = (W.t - t0) / 2.2;
      lan.dim = 1 - k * 0.8;
      for (let i = 0; i < 3; i++) {
        const sx = lan.cx + (Math.random() - .5) * 8, sy = lan.y - 36 + (Math.random() - .5) * 8;
        const dx = n.cx - sx, dy = n.cy - 10 - sy;
        W.part({ x: sx, y: sy, vx: dx * 1.6, vy: dy * 1.6, life: 0.6, max: 0.6, color: Math.random() < 0.5 ? C.f3 : C.f2, glow: 6 });
      }
      W.cam.shake = 2;
      await this.wait(0.03);
    }
    this.F.intro_lantern_out = true; lan.dim = 1;
    W.flash = 0.7; W.cam.shake = 8; sound.sfx('slam');
    await this.wait(0.6);
    await this.say('stranger', 'نَم يا صغير. الليل الطويل عائد، ولن يوقظك منه أحد.');
    W.burst(n.cx, n.cy - 6, 40, { color: [C.x0, C.x2, C.x3, C.x5], speed: 80, life: 1 });
    for (let i = 0; i < 25; i++) W.part({ x: n.cx, y: n.cy - 8 + (Math.random() - .5) * 10, vx: 220 + Math.random() * 80, vy: (Math.random() - .5) * 30, life: 1.4, max: 1.4, color: C.x3, size: 2 });
    n.dead = true;
    sound.sfx('whoosh');
    await this.wait(0.5);
    sound.sfx('hurt');
    W.flash = 1;
    await G.ui.fade(1, 1.4);
    sound.stopMusic();
    // الصحوة
    P.at(20, 13); P.dir = 'up';
    const r = W.add(new NPC('ruqayya', { dir: 'left' }));
    r.at(21, 13); r.dir = 'left';
    W.cam.tx = null; W.cam.follow = P;
    W.updateCam(0, G.vw, G.vh, true);
    this.F.intro_done = true;
    await this.wait(0.8);
    await G.ui.fade(0, 1.2);
    sound.play('village');
    await this.say('ruqayya', 'يزن! يزن، افتح عينيك!');
    P.dir = 'right';
    await this.say('yazan', 'الجدّة... القنديل... رجل بعباءة سوداء أخذ الجمرة!');
    r.dir = 'up';
    await this.wait(0.8);
    await this.say('ruqayya', '...');
    await this.say('ruqayya', 'إذن وصل إلينا أخيراً.');
    r.dir = 'left';
    await this.say('yazan', 'تعرفينه؟');
    await this.say('ruqayya', 'أعرف ما يكفي لأخاف منه. اسمعني جيداً يا يزن.');
    await this.say('ruqayya', 'بدون الجمرة ستزحف العتمة على الواحة خلال أيام. وهذا القنديل... آخر قنديل ما زال مشتعلاً في أرض نُوران كلها. كان آخرها.');
    await this.say('ruqayya', 'رأيته يتجه شرقاً. هناك غابة النخيل الهامس، وخلفها كهف الصدى، وفي آخر الكهف أطلال سُهيل... حيث صُنعت القناديل أول مرة.');
    await this.say('ruqayya', 'من أراد أن يخفي جمرة من نجم سهيل، فلن يجد مكاناً أنسب من هناك. وأنا... ركبتاي لم تعودا تحملانني أبعد من البئر.');
    const c = await this.ask('yazan', '...', ['سأذهب أنا.', 'أنا؟ لكني لم أحمل سيفاً في حياتي!']);
    if (c === 0) await this.say('ruqayya', 'كنت أعرف أنك ستقولها. قلبك أكبر من عقلك... وهذا بالضبط ما نحتاجه الليلة.');
    else await this.say('ruqayya', 'لهذا ستمرّ على سلمى قبل أن تخرج. وإن كان هذا يواسيك، فأنا أوقعت أول سيف حملته على قدمي.');
    await this.say('ruqayya', 'اذهب إلى سلمى في الحدادة، شمال شرق الساحة. وخذ هاتين معك.');
    this.give('honey', 2);
    await this.say('ruqayya', 'وإن وصلت إلى الكهف فاشترِ فانوساً من بدران. الظلام هناك لا يرحم.');
    G.ui.showHud(true);
    this.quest('main', 1);
    G.ui.hud(this.S);
    G.ui.banner('واحة الرّيم');
    await this.say(null, 'حرّك يزن بالعصا يسار الشاشة، وتحدّث مع الناس بالزر الأصغر. (على الكيبورد: الأسهم، وE للتحدّث)');
    r.goTile(22, 12, 30).then(() => { r.dir = 'down'; r.homeDir = 'down'; r.init(); });
    G.save();
  }

  // ================================================================ الجدّة رقيّة
  async talk_ruqayya() {
    const m = this.main();
    if (m === 6 && this.has('ember')) return this.ending();
    if (m >= 7) return this.say('ruqayya', this.rot('ru7', ['القنديل لم يشتعل هكذا منذ سنين. كأنه يعرف أنك أنت من أعاده.', 'نَم الليلة يا يزن. غداً تبدأ الرحلة الطويلة.', 'ستة قناديل... كنت أظن أني سأموت قبل أن أرى أحداً يحاول.']));
    if (m <= 1) return this.say('ruqayya', 'سلمى في الحدادة، شمال شرق الساحة. لا تخرج من الواحة قبل أن تمرّ عليها.');
    const c = await this.ask('ruqayya', this.rot('ru', ['الغابة شرقاً. ابقَ على الدرب، ولا تثق بظلٍّ يتحرك وحده.', 'العتمة تقترب من سور الواحة كل ساعة. أسرع، لكن لا تتهوّر.']), ['من كان ذلك الرجل؟', 'كيف أصل إلى الأطلال؟', 'سأذهب الآن.']);
    if (c === 0) await this.say('ruqayya', '...ليس الآن يا يزن. أعد الجمرة أولاً، ثم سأخبرك بكل شيء. أعدك.');
    if (c === 1) {
      await this.say('ruqayya', 'الغابة شرق الواحة، والكهف في شمال الغابة خلف الجرف. والأطلال في آخر الكهف، خلف حارسٍ لا يتكلّم إلا بالألغاز.');
      if (!this.has('lantern')) await this.say('ruqayya', 'ولا تنسَ الفانوس. بدران خيمته عند البوابة الشرقية.');
    }
  }

  // ================================================================ سلمى
  async talk_salma() {
    const m = this.main(), S = this.S;
    if (!S.sword) {
      if (m < 1) return this.say('salma', 'الوقت متأخر. الحدادة مقفلة.');
      await this.say('salma', 'سمعت صراخاً في الليل. ظننتها قطة أبو سالم مرة أخرى.');
      await this.say('yazan', 'الجدّة أرسلتني. أحتاج سلاحاً، سأخرج إلى الغابة.');
      await this.say('salma', 'أنت؟ إلى الغابة؟ في هذه العتمة؟');
      await this.say('salma', '...');
      await this.say('salma', 'حسناً. على الأقل ستموت ومعك سيف من صنعي. هذا إعلان جيد للحدادة.');
      await this.say('yazan', 'شكراً... على ما أظن.');
      S.sword = 1;
      sound.sfx('item');
      this.G.ui.toast('sword1', 'حصلت على: سيف النحاس');
      this.G.ui.hud(S);
      await this.say(null, 'اضغط زر السيف للهجوم. (على الكيبورد: المسافة أو J)');
      await this.say('salma', 'جرّبه على تلك الشجيرات قبل أن تجرّبه على وحش.');
      await this.say('salma', 'وشيء آخر. إن وجدت في الكهف حجراً يلمع كأن في داخله نجمة، أحضره لي. أبي كان يقول إن حديد النيازك لا ينكسر. أريد أن أعرف إن كان يكذب.');
      this.quest('shard', this.has('shard') ? 1 : 0);
      this.quest('main', 2);
      return;
    }
    if (this.has('shard') && S.sword < 2) {
      await this.say('salma', 'هذا هو! حجر من السماء... انظر إلى الضوء في داخله.');
      await this.say('salma', 'أعطني سيفك، ودقيقة واحدة. لا تلمس شيئاً.');
      await this.G.ui.fade(1, 0.5);
      for (let i = 0; i < 3; i++) { sound.sfx('hit'); await this.wait(0.35); }
      sound.sfx('magic');
      await this.G.ui.fade(0, 0.5);
      this.take('shard');
      S.sword = 2;
      sound.sfx('item');
      this.G.ui.toast('sword2', 'حصلت على: سيف النيزك');
      this.quest('shard', 2);
      await this.say('salma', 'سيف النيزك. أخفّ من الريشة، وأقسى من رأسك.');
      await this.say('salma', 'أبي كان صادقاً إذن. لا تخبره، سيصبح مغروراً.');
      return;
    }
    if (m >= 7) return this.say('salma', this.rot('sa7', ['سمعت أنك أشعلته. ... لا تنظر إليّ هكذا، لست متأثرة. الدخان في عينيّ فقط.', 'إن كنت ستشعل ستة قناديل أخرى فستحتاج سيوفاً أكثر. أنا جاهزة.']));
    const lines = ['أبي مريض منذ انطفأ قنديل الشمال. يقول إن البرد دخل عظامه ولم يخرج.', 'إن انكسر السيف فلا ترجع تشتكي. ارجع فقط، هذا يكفي.'];
    if (S.quests.shard === 0) lines.push('تذكّر: حجر يلمع كأن فيه نجمة. في كهف الصدى.');
    return this.say('salma', this.rot('sa', lines));
  }

  // ================================================================ بدران التاجر
  async talk_badran() {
    const F = this.F, S = this.S;
    if (!F.met_badran) {
      F.met_badran = true;
      await this.say('badran', 'أهلاً وسهلاً! بدران، تاجر الأراضي السبع... أو ما بقي منها مضيئاً. يعني أرضاً واحدة.');
      await this.say('badran', 'بضاعتي كلها أصلية، إلا المقلّد منها.');
    }
    for (;;) {
      const opts = [], acts = [];
      opts.push('عسل السدر: 8 دراهم'); acts.push('honey');
      if (!this.has('lantern')) { opts.push('فانوس نحاسي: 20 درهماً'); acts.push('lantern'); }
      opts.push('ما الأخبار؟'); acts.push('news');
      opts.push('لا شيء، شكراً.'); acts.push('bye');
      const c = await this.ask('badran', `ماذا تحتاج يا حارس القنديل الصغير؟ (معك ${S.coins} درهماً)`, opts);
      const a = acts[c];
      if (a === 'bye') return this.say('badran', 'عُد متى شئت. وإن وجدت كنزاً، تذكّر صديقك بدران.');
      if (a === 'news') {
        await this.say('badran', this.rot('bn', [
          'يقولون إن قنديل مدينة البحر انطفأ قبل ثلاث سنوات، ومن يومها لا يخرج الصيادون ليلاً. أنا شخصياً لا أخرج ليلاً من قبلها، لأسباب صحية.',
          'في الشمال، عند قنديل الجبل، صار الثلج أسود. لا تسألني كيف. أنا تاجر، لست شاعراً.',
          'رجل بعباءة سوداء؟ اشترى مني مرة حبلاً ولم يساوم. والرجل الذي لا يساوم... لا يُؤتمن.',
        ]));
        continue;
      }
      const price = a === 'honey' ? 8 : 20;
      if (S.coins < price) { sound.sfx('error'); await this.say('badran', 'الكرم صفة نبيلة يا بني، لكنها صفتي أنا، لا صفة بضاعتي. اجمع بعض الدراهم وعُد.'); continue; }
      S.coins -= price;
      this.G.ui.hud(S);
      this.give(a);
      if (a === 'lantern') await this.say('badran', 'اختيار حكيم! هذا الفانوس رافق ثلاثة ملوك... أو ثلاثة لصوص، لا أذكر. المهم أنه يضيء.');
      else await this.say('badran', 'عسل من سدر الجنوب. لو كان أحلى من هذا لبعته بضعف السعر.');
    }
  }

  // ================================================================ تميم وبسبوسة
  async talk_tamim() {
    const F = this.F, Q = this.S.quests;
    if (F.goat_follow && !F.goat_home) {
      const goat = this.W.find('goat');
      await this.say('tamim', 'بسبوسة!!');
      if (goat) {
        goat.follow = false;
        await goat.goTile(37, 15, 50);
        goat.solid = true;
      }
      sound.sfx('goat');
      await this.say('goat', 'ماااء!');
      await this.say('tamim', 'شكراً يا يزن! خذ، هذا كل ما في حصّالتي. ولا تخبر أمي.');
      this.coins(10);
      this.give('honey');
      F.goat_home = true;
      this.quest('goat', 2);
      return;
    }
    if (Q.goat === undefined) {
      await this.say('tamim', 'بسبوسة هربت! عنزتي... ركضت نحو الغابة لما انطفأ القنديل. وأمي لا تسمح لي بالخروج من الواحة.');
      const c = await this.ask('yazan', '...', ['سأبحث عنها.', 'عنزة؟ عندي مشاكل أكبر الآن.']);
      if (c === 1) {
        await this.say('tamim', '(يبكي بصوت أعلى)');
        await this.say('yazan', '...حسناً، حسناً! سأبحث عنها.');
      }
      await this.say('tamim', 'حقاً؟! هي بيضاء، وفيها بقعة بنية، وتحب أن تأكل كل شيء. حتى الأحذية!');
      this.quest('goat', F.goat_follow ? 1 : 0);
      return;
    }
    if (F.goat_home) return this.say('tamim', this.rot('tm', ['بسبوسة أكلت حزام أبي! أحبها كثيراً.', 'لما أكبر سأصير حارس قناديل مثلك. أو تاجر مثل بدران. لم أقرر بعد.']));
    return this.say('tamim', 'هل وجدت بسبوسة؟ إنها تحب الأماكن التي فيها عشب كثير.');
  }
  async talk_goat(ent) {
    const F = this.F;
    sound.sfx('goat');
    if (F.goat_home) return this.say('goat', 'ماااء.');
    if (F.goat_follow) return this.say('goat', 'ماااء؟');
    await this.say('goat', 'ماااء!');
    await this.say('yazan', 'بسبوسة؟ بقعة بنية... وتمضغ شيئاً لا أريد أن أعرف ما هو. أنتِ هي بالتأكيد.');
    await this.say('yazan', 'تعالي، تميم ينتظرك.');
    F.goat_follow = true;
    ent.follow = true; ent.solid = false; ent.lag = 18;
    if (this.S.quests.goat !== undefined) this.quest('goat', 1);
    await this.say(null, 'بسبوسة تتبعك الآن.');
  }

  // ================================================================ أبو سالم والخالة وضحى
  async talk_abusalem() {
    const F = this.F;
    if (!F.met_abusalem) {
      F.met_abusalem = true;
      await this.say('abusalem', 'منذ انطفأ القنديل والسمك لا يقترب من السطح. حتى السمك يعرف ما نسيه الناس.');
      await this.say('yazan', 'رأيت الرجل الذي أخذ الجمرة، يا أبا سالم. عيناه... كانتا تلمعان.');
      await this.say('abusalem', '...');
      await this.say('abusalem', 'رقيّة كان لها أخ. لكن هذا حديث قديم، وأنا رجل عجوز ينسى. اسألها هي.');
      return;
    }
    if (this.F.lit) return this.say('abusalem', 'انظر يا بني! السمك عاد يلمع تحت الماء.');
    return this.say('abusalem', this.rot('as', ['الماء يتذكّر كل شيء يا بني. حتى الضوء الذي كان يسقط عليه.', 'في شبابي صدت سمكة بحجم بسبوسة. لا أحد يصدّقني، لكنها الحقيقة.']));
  }
  async talk_wadha() {
    const F = this.F;
    if (!F.got_bread) {
      F.got_bread = true;
      await this.say('wadha', 'يزن! تعال. خذ، خبز حارّ من التنّور.');
      this.give('bread', 2);
      await this.say('wadha', 'لا تخرج لتنقذ العالم وبطنك فارغة.');
      return;
    }
    if (!F.goat_home) return this.say('wadha', 'إن رأيت بسبوسة فأعدها قبل أن تأكل حديقتي مرة أخرى.');
    return this.say('wadha', 'التنّور لا يبرد أبداً في بيتي. حتى لو انطفأت كل قناديل الدنيا.');
  }

  // ================================================================ القنديل
  async talk_lantern() {
    const m = this.main();
    if (m === 6 && this.has('ember')) return this.ending();
    if (this.F.lit) return this.say(null, 'القنديل يشتعل بلهب ذهبي هادئ.');
    return this.say(null, 'القنديل مطفأ. زجاجه بارد، كأنه لم يشتعل قط.');
  }

  // ================================================================ الغابة
  async onEnter(id) {
    const F = this.F, fox = this.W.find('zafaran');
    if (id === 'forest' && !F.seen_forest) {
      F.seen_forest = true;
      this.quest('main', 3);
      await this.say('yazan', 'الغابة... لم تكن هادئة هكذا من قبل. حتى النخيل توقّف عن الهمس.');
    }
    if (id === 'cave' && !F.seen_cave) {
      F.seen_cave = true;
      this.quest('main', 4);
      if (fox && F.fox_joined) await this.say('zafaran', 'رطب... ومظلم... ويفوح برائحة الخفافيش. أحب هذا المكان. (هذه كذبة.)');
      else await this.say('yazan', 'كهف الصدى. ضوء الفانوس بالكاد يصل إلى الجدران.');
    }
    if (id === 'ruins' && !F.seen_ruins) {
      F.seen_ruins = true;
      await this.say('yazan', 'أطلال سُهيل... الجدّة كانت تحكيها لي كأنها حكاية قبل النوم. لم أظن أنها حقيقية.');
      if (F.fox_joined) await this.say('zafaran', 'النجوم هنا قريبة جداً. أستطيع أن أعدّها... واحد، اثنان... ذلك ليس نجماً. ذلك شيء يتحرك.');
    }
    if (id === 'village' && this.main() === 6 && !F.back_home) {
      F.back_home = true;
      if (F.fox_joined) {
        await this.say('zafaran', 'هذه هي الواحة؟ ... صغيرة. لكنها لطيفة. أين القنديل؟');
        await this.say('yazan', 'في الساحة. حان الوقت.');
      }
    }
  }
  async trigger(id, trg) {
    const F = this.F;
    if (id === 'boss' ? F.boss_done : F['trg_' + id]) { trg.dead = true; return; }
    if (id !== 'boss') F['trg_' + id] = true;
    trg.dead = true;
    await this.G.script(() => this['trg_' + id] ? this['trg_' + id](trg) : null);
  }
  async trg_forest_cry() {
    if (this.F.fox_joined) return;
    await this.say(null, 'صوت رفيع يأتي من الشمال: «النجدة! أحد ما! أي أحد!»');
    await this.say('yazan', 'من هناك؟');
  }
  async trg_fox_call() {
    if (this.F.fox_joined) return;
    await this.say('zafaran', 'هيه! أنت! نعم، أنت يا صاحب الوجه المرتبك! أخرجني من هذا الشوك!');
    await this.say('zafaran', 'اضرب الشوك بسيفك! الشوك! ليس أنا!');
  }
  async talk_zafaran() {
    const F = this.F, m = this.main(), Q = this.S.quests;
    if (!F.fox_joined) return this.say('zafaran', 'لا تقف هكذا تحدّق! الشوك! اضربه بالسيف!');
    if (Q.goat !== undefined && !F.goat_follow && !F.goat_home) return this.say('zafaran', 'شممت رائحة عنزة في جنوب شرق الغابة، عبر الجسر. رائحة عشب ممضوغ... وعناد.');
    if (m <= 3 && !this.has('lantern')) return this.say('zafaran', 'الكهف في الشمال، خلف الأشواك السوداء. لكن بدون فانوس سنمشي في الظلام ونصطدم بكل شيء... بدران في الواحة يبيع فوانيس.');
    if (m <= 3) return this.say('zafaran', 'كهف الصدى في الشمال، خلف الأشواك السوداء. اقطعها بسيفك، وأنا سأحمي ظهرك. من مسافة آمنة.');
    if (m === 4) return this.say('zafaran', 'الحارس الحجري؟ يقولون إنه يحب الألغاز أكثر من القتال. هذا جيد لك، لأنك... لا، لن أكون قاسياً.');
    if (m === 5) return this.say('zafaran', 'الأطلال في نهاية الممر الشمالي. أذناي تسمعان شيئاً يتنفّس هناك. شيئاً كبيراً.');
    if (m === 6) return this.say('zafaran', 'عُد إلى الواحة. القنديل ينتظر. وأنا أنتظر العشاء.');
    return this.say('zafaran', this.rot('zf', ['ذيلي يرتجف. هذا يعني إما خطراً، أو أنني جائع.', 'ستة قناديل؟ سأحتاج قيلولة أولاً.']));
  }
  async bramble_fox() {
    const W = this.W, F = this.F;
    if (F.fox_joined) return;
    for (const e of W.ents) if (e.group === 'fox' && !e.dead) { e.dead = true; W.burst(e.cx, e.cy - 4, 8, { color: [C.x2, C.x4, C.x0], speed: 50, life: 0.5 }); }
    sound.sfx('cut');
    const fox = W.find('zafaran');
    if (!fox) return;
    await this.wait(0.4);
    fox.side = this.P.cx < fox.cx ? 'left' : 'right';
    await this.say('zafaran', 'ها! كنت سأخرج وحدي طبعاً. لكني أردت أن أمنحك فرصة لتشعر بالبطولة.');
    await this.say('yazan', 'ثعلب... يتكلّم؟');
    await this.say('zafaran', 'فَنَك! فَنَك! انظر إلى أذنيّ، هل هاتان أذنا ثعلب عادي؟ اسمي زعفران، وأنا أعرف هذه الغابة كما أعرف ذيلي.');
    await this.say('yazan', 'هل رأيت رجلاً بعباءة سوداء؟');
    await this.say('zafaran', 'رأيته؟ هو من رماني في هذا الشوك! كان يحمل شيئاً يلمع مثل جمرة... واتجه نحو كهف الصدى، شمالاً، عبر الجسر.');
    await this.say('zafaran', 'سآتي معك. ليس لأني خائف أن أبقى وحدي في غابة مليئة بالظلال، أبداً. بل لأنك تحتاج دليلاً.');
    await this.say('zafaran', '...وأيضاً لأني خائف.');
    F.fox_joined = true;
    fox.follow = true; fox.solid = false; fox.lag = 9;
    sound.sfx('item');
    this.G.ui.toast(null, 'انضمّ زعفران إليك');
    await this.say(null, 'تحدّث مع زعفران متى احتجت تلميحاً.');
    this.G.save();
  }

  // ================================================================ الأبواب المقفلة
  async blocked(need, spec) {
    const F = this.F;
    if (need === 'sword') await this.say('yazan', 'الجدّة قالت أن أمرّ على سلمى أولاً. لن أخرج إلى الغابة بيدين فارغتين.');
    if (need === 'lantern') {
      if (F.fox_joined) {
        await this.say('zafaran', 'توقّف! الكهف أسود كقلب غراب. بدون فانوس سنتخبّط في الظلام ونصطدم بكل شيء... بما فيه أشياء تعضّ.');
        await this.say('zafaran', 'بدران في الواحة يبيع فوانيس. نعم، سنمشي كل الطريق من جديد. لا تنظر إليّ هكذا.');
      } else await this.say('yazan', 'لا أرى شيئاً في الداخل... أحتاج فانوساً. ربما عند بدران في الواحة.');
    }
    const P = this.P, [dx, dy] = { down: [0, 1], up: [0, -1], left: [-1, 0], right: [1, 0] }[P.dir];
    await P.goTo(P.x - dx * 14, P.y - dy * 14, 60);
  }

  // ================================================================ الصناديق
  async openChest(ch) {
    const sp = ch.spec;
    this.F['chest_' + sp.id] = true;
    sound.sfx('chest');
    this.W.burst(ch.cx, ch.cy - 6, 12, { color: [C.gold2, C.white], speed: 40, life: 0.5, up: 20 });
    await this.wait(0.3);
    if (sp.item === 'coins') { this.coins(sp.n); return this.say(null, `وجدت ${sp.n} دراهم داخل الصندوق.`); }
    this.give(sp.item, sp.n);
    if (sp.item === 'shard') {
      await this.say('yazan', 'حجر يلمع كأن في داخله نجمة... هذا ما طلبته سلمى.');
      if (this.S.quests.shard !== undefined) this.quest('shard', 1);
    }
    this.G.save();
  }

  // ================================================================ الكهف
  async trg_cave_echo() {
    await this.say('yazan', 'مرحبا؟');
    await this.say(null, '...حبا... حبا... با...');
    if (this.F.fox_joined) await this.say('zafaran', 'لا تتكلّم! ستوقظ كل الخفافيش! ... أظن أنك أيقظتها.');
  }
  async talk_golem(g) {
    const F = this.F, S = this.S, P = this.P;
    if (F.golem_done) return this.say('golem', 'الطريق... مفتوح. سُهيل... ينتظر.');
    g.awake = 999;
    if (!F.golem_met) {
      F.golem_met = true;
      sound.sfx('slam'); this.W.cam.shake = 4;
      await this.say('golem', '(صوت كالصخر يتشقّق) قِف... أيها... الصغير.');
      await this.say('golem', 'أنا... حارس الطريق... إلى سُهيل. منذ ألف عام... لم يعبر... إلا من يملك... عقلاً مضيئاً.');
      await this.say('yazan', 'رجل بعباءة سوداء، هل عبر من هنا؟');
      await this.say('golem', 'عبر... ولم يُجب. أطفأ عينيّ... لحظة. لكن قوانين الطريق... لا تتغيّر.');
      await this.say('golem', 'أجب... عن ثلاثة ألغاز.');
    } else await this.say('golem', 'عُدت... فلنُكمل.');
    for (let i = F.golem_q || 0; i < RIDDLES.length; i++) {
      const R = RIDDLES[i];
      for (;;) {
        const c = await this.ask('golem', R.q, R.a);
        if (c === R.ok) { sound.sfx('select'); await this.say('golem', i < 2 ? 'صحيح... التالي.' : 'صحيح.'); F.golem_q = i + 1; break; }
        sound.sfx('slam'); this.W.cam.shake = 6; this.W.flash = 0.3;
        S.hp = Math.max(1, S.hp - 1); sound.sfx('hurt'); this.G.ui.hud(S);
        const again = await this.ask('golem', 'خطأ... فكّر... مرة أخرى.', ['أحاول من جديد.', 'سأعود لاحقاً.']);
        if (again === 1) { g.awake = 1; return; }
      }
    }
    await this.say('golem', 'عقلٌ... مضيء. اعبُر.');
    await this.say('golem', 'وخذ هذا... قلبٌ من حجر الجبل... سيحمل عنك... بعض الألم.');
    S.maxHp += 2; S.hp = S.maxHp;
    sound.sfx('heal');
    this.G.ui.toast('heartstone', 'قلب الحجر: زادت قلوبك واحداً');
    this.G.ui.hud(S);
    await this.say('golem', 'وحين ترى الرجل... ذا العباءة... انظر إلى عينيه. رأيتهما... من قبل. على وجهٍ... أطيب.');
    F.golem_done = true;
    g.solid = false;
    await g.goTile(32, 4, 14);
    g.solid = true;
    this.quest('main', 5);
    if (F.fox_joined) await this.say('zafaran', 'كنت أعرف الإجابات كلها، بالمناسبة. أردت فقط أن أرى إن كنت تعرفها أنت.');
  }

  // ================================================================ الأطلال والزعيم
  async trg_boss() {
    const { G } = this, W = this.W, P = this.P, F = this.F;
    const spawn = G.world.map.entry('boss');
    const bx = spawn.x, by = spawn.y;
    const altar = W.ents.find(e => e.kind === 'altar');
    let n = W.find('stranger');
    // حاجز الشوك خلف اللاعب
    for (let x = 13; x <= 17; x++) {
      const b = W.add(new Cuttable('bramble'));
      b.at(x, 16); b.hurtable = false; b.id = 'barrier';
      W.burst(b.cx, b.cy, 6, { color: [C.x2, C.x4], speed: 40, life: 0.4 });
    }
    sound.sfx('cut');
    if (!F.boss_seen) {
      F.boss_seen = true;
      W.cam.tx = altar.cx; W.cam.ty = altar.cy + 30;
      await P.goTile(15, 12, 50);
      P.dir = 'up';
      await this.say('stranger', 'تبعتني إلى هنا؟ إما أنك شجاع... أو أنك لا تفهم. الاثنان متشابهان في عمرك.');
      await this.say('yazan', 'أعِد الجمرة!');
      await this.say('stranger', 'هل سألت نفسك يوماً لماذا تنطفئ القناديل؟ لماذا تزحف العتمة كلما ضعف الضوء؟');
      await this.say('stranger', 'العتمة ليست عدوّاً يا فتى. إنها جائعة. وأنتم حبستم طعامها ألف عام.');
      if (F.fox_joined) await this.say('zafaran', '(همساً) لم أفهم شيئاً، لكنه يبدو شريراً جداً. اضربه.');
      await this.say('stranger', 'لا وقت عندي للتلاميذ. ليعلّمك صديقي القديم.');
    } else {
      W.cam.tx = altar.cx; W.cam.ty = altar.cy + 30;
      await this.wait(0.6);
      await this.say('stranger', 'عُدت؟ صديقي ما زال جائعاً.');
    }
    // استدعاء الغول
    sound.sfx('drain');
    const t0 = W.t;
    const gx = bx * TILE + 8, gy = by * TILE + 8;
    while (W.t - t0 < 1.6) {
      for (let i = 0; i < 4; i++) {
        const a = Math.random() * 6.28, r = 50 + Math.random() * 20;
        W.part({ x: gx + Math.cos(a) * r, y: gy + Math.sin(a) * r * 0.6, vx: -Math.cos(a) * r * 1.4, vy: -Math.sin(a) * r * 0.84, life: 0.7, max: 0.7, color: Math.random() < 0.5 ? C.x3 : C.x5, size: 2 });
      }
      W.cam.shake = 3;
      await this.wait(0.03);
    }
    const ghoul = G.spawnBoss(bx, by);
    ghoul.phase = 'intro';
    W.flash = 0.8; W.cam.shake = 10;
    sound.sfx('roar');
    if (n) {
      for (let i = 0; i < 12; i++) W.part({ x: n.cx, y: n.cy - 10, vx: (ghoul.cx - n.cx) * 2, vy: (ghoul.cy - 14 - n.cy + 10) * 2, life: 0.5, max: 0.5, color: C.f2, glow: 8 });
      await this.wait(0.6);
      W.burst(n.cx, n.cy - 6, 40, { color: [C.x0, C.x2, C.x5], speed: 80, life: 0.9 });
      n.dead = true;
    }
    await this.wait(0.8);
    W.cam.tx = null;
    ghoul.phase = 'idle'; ghoul.st = 1.2;
    G.ui.boss(1);
    sound.play('boss');
  }
  async boss_dead(ghoul) {
    const { G } = this, W = this.W, F = this.F, P = this.P;
    F.boss_done = true;
    for (const e of W.ents) if (e.enemy) e.dead = true;
    sound.stopMusic();
    // الجمرة تطير إلى يزن
    const ex = ghoul.cx, ey = ghoul.cy - 14;
    for (let i = 0; i < 30; i++) W.part({ x: ex, y: ey, vx: (P.cx - ex) * 1.5 + (Math.random() - .5) * 40, vy: (P.cy - ey) * 1.5 + (Math.random() - .5) * 40, life: 0.6, max: 0.6, color: Math.random() < 0.5 ? C.f3 : C.f2, glow: 6 });
    await this.wait(0.8);
    this.give('ember');
    await this.wait(0.6);
    await this.say('yazan', 'الجمرة... ما زالت دافئة.');
    // يعود الغريب
    const n = W.add(new NPC('nassar', { dir: 'down' }));
    n.at(15, 5); n.solid = false; n.id = 'stranger';
    W.burst(n.cx, n.cy - 6, 30, { color: [C.x0, C.x2, C.x5], speed: 60, life: 0.8 });
    sound.sfx('whoosh');
    W.cam.tx = (n.cx + P.cx) / 2; W.cam.ty = (n.cy + P.cy) / 2;
    P.faceTo(n);
    await this.wait(0.6);
    await this.say('stranger', '...إذن هزمته. رقيّة علّمتك جيداً. علّمتك كل شيء... إلا الحقيقة.');
    await this.say('yazan', 'من أنت؟ كيف تعرف اسمها؟');
    await this.say('stranger', 'اسألها عن نصّار. اسألها عن الليلة التي احترقت فيها قرية الحرّاس.');
    await this.say('stranger', 'خذ جمرتك يا صغير، وأشعل قنديلك. ستة قناديل ما زالت مطفأة... ولن يكفيك العمر لإشعالها.');
    W.burst(n.cx, n.cy - 6, 40, { color: [C.x0, C.x2, C.x5], speed: 80, life: 1 });
    n.dead = true;
    sound.sfx('whoosh');
    await this.wait(0.7);
    if (F.fox_joined) await this.say('zafaran', 'نصّار... سمعت هذا الاسم من قبل. الطيور في الشمال تهمس به، ثم تسكت فجأة.');
    await this.say('yazan', 'علينا العودة. الواحة تنتظر.');
    for (const e of W.ents) if (e.id === 'barrier') { e.dead = true; W.burst(e.cx, e.cy, 6, { color: [C.x2, C.x4], speed: 40, life: 0.4 }); }
    F.portal_on = true;
    const spot = G.world.map.marks.find(m => m.spec.kind === 'portal');
    const p = W.add(new Portal()); p.at(spot.x, spot.y);
    sound.sfx('magic'); W.flash = 0.5;
    W.cam.tx = null;
    sound.play('ruins');
    await this.say(null, 'انفتحت دائرة من الضوء أمام المذبح. ستعيدك إلى الواحة.');
    this.quest('main', 6);
    G.save();
  }
  async portal() {
    const { G } = this;
    sound.sfx('magic');
    await G.ui.fade(1, 0.6);
    G.loadMap('village', 'start');
    await G.ui.fade(0, 0.6);
  }

  // ================================================================ النهاية
  async ending() {
    const { G } = this, W = this.W, P = this.P, F = this.F;
    const lan = W.find('lantern');
    G.ui.showHud(false);
    await P.goTile(20, 13, 50);
    P.dir = 'up';
    W.cam.tx = lan.cx; W.cam.ty = lan.y + 4;
    sound.stopMusic();
    await this.wait(0.6);
    await this.say('yazan', 'ارجعي إلى بيتك.');
    this.take('ember');
    sound.sfx('magic');
    const t0 = W.t;
    while (W.t - t0 < 1.4) {
      const k = (W.t - t0) / 1.4;
      const x = P.cx + (lan.cx - P.cx) * k, y = P.cy - 10 + (lan.y - 36 - P.cy + 10) * k;
      W.part({ x, y, vx: (Math.random() - .5) * 20, vy: (Math.random() - .5) * 20, life: 0.6, max: 0.6, color: Math.random() < 0.5 ? C.f3 : C.f4, glow: 8 });
      await this.wait(0.02);
    }
    F.lit = true;
    W.flash = 1; W.cam.shake = 8;
    sound.sfx('slam'); sound.sfx('heal');
    for (let i = 0; i < 60; i++) { const a = Math.random() * 6.28, s = 40 + Math.random() * 80; W.part({ x: lan.cx, y: lan.y - 36, vx: Math.cos(a) * s, vy: Math.sin(a) * s, life: 1.4, max: 1.4, color: Math.random() < 0.5 ? C.f3 : C.gold2, glow: 6, drag: 0.94 }); }
    await this.wait(0.8);
    sound.play('ending');
    // أهل الواحة يجتمعون
    const spots = { salma: [17, 12], badran: [24, 13], tamim: [18, 14], wadha: [22, 14], abusalem: [24, 11] };
    for (const id in spots) { const e = W.find(id); if (e) { e.solid = false; e.goTile(spots[id][0], spots[id][1], 45).then(() => e.faceTo(P)); } }
    const goat = W.find('goat');
    if (goat && F.goat_home) goat.goTile(17, 14, 45);
    const r = W.find('ruqayya');
    if (r) { r.solid = false; await r.goTile(21, 13, 40); r.dir = 'left'; }
    P.dir = 'right';
    await this.wait(0.4);
    await this.say('ruqayya', '...أشعلته. أشعلته يا يزن.');
    await this.say('salma', 'هه. لم يمت. السيف أدّى عمله إذن.');
    await this.say('tamim', F.goat_home ? 'يزن أشعل القنديل! بسبوسة، انظري!' : 'يزن أشعل القنديل!');
    await this.say('badran', 'سأرفع سعر الفوانيس غداً. أقصد... سأخفّضه. الطلب على الضوء سيقلّ.');
    await this.say('yazan', 'الجدّة... من هو نصّار؟');
    await this.say('ruqayya', '......');
    await this.say('ruqayya', 'أخي.');
    await this.say('ruqayya', 'كان حارساً مثلي. ومثلك. وفي ليلة واحدة فقد كل شيء. ومنذ تلك الليلة وهو يظن أن الضوء هو من خانه.');
    await this.say('ruqayya', 'ستة قناديل مطفأة يا يزن. إن لم تُشعل قبل أن يكتمل القمر الأسود، سيعود الليل الطويل. ولن يكفي قنديل واحد لحمايتنا.');
    await this.say('yazan', 'إذن سأشعلها. كلها.');
    if (F.fox_joined) await this.say('zafaran', 'سنُشعلها! أنا أيضاً هنا. (أتمنى ألا يكون في الشمال ثلج.)');
    await this.say('ruqayya', '...سنتحدث عند الفجر. الليلة، دع الواحة تنام في الضوء.');
    this.quest('main', 7);
    for (const id in spots) { const e = W.find(id); if (e) e.solid = true; }
    if (r) r.solid = true;
    W.cam.tx = null;
    G.save();
    await this.wait(0.8);
    await G.showEnding();
    G.ui.showHud(true);
  }
}
