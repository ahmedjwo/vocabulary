(function () {
  "use strict";

  var CAT = window.VocabMethodsCatalog;
  var Q = window.VocabQuestionRenderer;
  if (!CAT || !Q) return;

  var SKILLS = CAT.SKILLS;
  var METHODS = CAT.METHODS;
  var PRESETS = CAT.PRESETS;
  var el = Q.el, icon = Q.icon, t = Q.t, isEn = Q.isEn, shuffle = Q.shuffle;

  var STORE_PREFS = "vocab_study_methods_v1";
  var STORE_COUNT = "vocab_quiz_count_v1";
  var STORE_REPEAT = "vocab_smart_repeat_v1";
  var STORE_WORD_STATS = "vocab_word_stats_v1";
  var STORE_QUIET_CFG = "vocab_quiet_cfg_v1";
  var STORE_SPEED = "vocab_global_speed_v10";
  var STORE_PLACEMENT_PREFIX = "vocab_placement_done_";
  var TWO_HOURS_MS = 2 * 60 * 60 * 1000;
  var LEVEL_ORDER = ["A1", "A2", "B1", "B2", "C1", "C2"];
  var SPEED_STEPS = [0.5, 0.75, 1.0];

  var selectedByLesson = {};
  var session = null;
  var smartTimer = null;
  var smartSleepTimer = null;
  var smartStop = false;
  var smartRunId = 0;
  var quietTimer = null;
  var quietRunId = 0;
  var quietStop = false;
  var mp3Cache = { enabled: false, files: {} };

  var activeRec = null;
  var activeRecorder = null;
  var activeMicStream = null;
  var activeAutoStop = null;
  var activeSrDelay = null;
  var activeRecordedUrl = null;
  var cleaningIds = false;
  var placementPromptChecked = false;

  /* ============================================================
     قاموس قواعد مختصر للكلمات الشائعة (أفعال شاذة، جمع/معدود، صفات، تحيات)
     ============================================================ */
  var IRREG_VERBS = {
    be: ["was / were", "been", "being"],
    have: ["had", "had", "having"],
    do: ["did", "done", "doing"],
    go: ["went", "gone", "going"],
    eat: ["ate", "eaten", "eating"],
    drink: ["drank", "drunk", "drinking"],
    sleep: ["slept", "slept", "sleeping"],
    read: ["read", "read", "reading"],
    write: ["wrote", "written", "writing"],
    speak: ["spoke", "spoken", "speaking"],
    see: ["saw", "seen", "seeing"],
    take: ["took", "taken", "taking"],
    make: ["made", "made", "making"],
    come: ["came", "come", "coming"],
    buy: ["bought", "bought", "buying"],
    bring: ["brought", "brought", "bringing"],
    know: ["knew", "known", "knowing"],
    think: ["thought", "thought", "thinking"],
    find: ["found", "found", "finding"],
    give: ["gave", "given", "giving"],
    get: ["got", "gotten / got", "getting"],
    run: ["ran", "run", "running"],
    say: ["said", "said", "saying"],
    tell: ["told", "told", "telling"],
    leave: ["left", "left", "leaving"],
    meet: ["met", "met", "meeting"],
    feel: ["felt", "felt", "feeling"],
    keep: ["kept", "kept", "keeping"],
    put: ["put", "put", "putting"],
    begin: ["began", "begun", "beginning"],
    break: ["broke", "broken", "breaking"],
    choose: ["chose", "chosen", "choosing"],
    drive: ["drove", "driven", "driving"],
    fall: ["fell", "fallen", "falling"],
    forget: ["forgot", "forgotten", "forgetting"],
    hear: ["heard", "heard", "hearing"],
    hold: ["held", "held", "holding"],
    lose: ["lost", "lost", "losing"],
    pay: ["paid", "paid", "paying"],
    send: ["sent", "sent", "sending"],
    sit: ["sat", "sat", "sitting"],
    stand: ["stood", "stood", "standing"],
    teach: ["taught", "taught", "teaching"],
    understand: ["understood", "understood", "understanding"],
    win: ["won", "won", "winning"],
    wake: ["woke", "woken", "waking"],
    wear: ["wore", "worn", "wearing"],
    spend: ["spent", "spent", "spending"],
    build: ["built", "built", "building"],
    cut: ["cut", "cut", "cutting"],
    set: ["set", "set", "setting"],
    grow: ["grew", "grown", "growing"],
    draw: ["drew", "drawn", "drawing"],
    fly: ["flew", "flown", "flying"],
    sell: ["sold", "sold", "selling"],
    show: ["showed", "shown", "showing"]
  };

  var IRREG_NOUNS = {
    child: "children", person: "people", man: "men", woman: "women",
    tooth: "teeth", foot: "feet", mouse: "mice", goose: "geese",
    knife: "knives", life: "lives", wife: "wives", leaf: "leaves",
    half: "halves", wolf: "wolves", shelf: "shelves", thief: "thieves",
    city: "cities", family: "families", country: "countries", baby: "babies",
    story: "stories", party: "parties", library: "libraries",
    box: "boxes", bus: "buses", glass: "glasses", watch: "watches",
    class: "classes", dish: "dishes", brush: "brushes", match: "matches"
  };

  var UNCOUNTABLE_NOUNS = {
    water: 1, milk: 1, tea: 1, coffee: 1, bread: 1, rice: 1, sugar: 1, salt: 1,
    money: 1, advice: 1, information: 1, news: 1, furniture: 1, weather: 1,
    traffic: 1, homework: 1, music: 1, butter: 1, cheese: 1, honey: 1,
    knowledge: 1, baggage: 1, luggage: 1, equipment: 1, work: 1, fun: 1
  };

  var IRREG_ADJ = {
    good: ["better", "best"],
    bad: ["worse", "worst"],
    far: ["farther / further", "farthest / furthest"],
    little: ["less", "least"],
    many: ["more", "most"],
    much: ["more", "most"]
  };

  var INTERJ_TIPS = {
    hello: { forms: "Hello! / Hello, how are you?", ar: "كلمة تحية ثابتة لا تُصرف ولا تُجمع؛ تُستخدم في المواقف الرسمية والودية." },
    hi: { forms: "Hi! / Hi there!", ar: "تحية غير رسمية سريعة تُستخدم بين الأصدقاء والمعارف ولا يتغير شكلها." },
    hey: { forms: "Hey! / Hey, how is it going?", ar: "تحية ودية وغير رسمية أو لجذب الانتباه." },
    bye: { forms: "Bye! / Bye for now!", ar: "وداع سريع وغير رسمي، ثابتة الشكل دائماً." },
    goodbye: { forms: "Goodbye! / Say goodbye to ...", ar: "عبارة وداع رسمية وواضحة؛ تُستخدم غالباً في نهاية اللقاء أو المكالمة." },
    please: { forms: "Please + verb  /  ..., please.", ar: "أداة تأدب ثابتة للطلب؛ توضع في بداية الجملة أو نهايتها (مع فاصلة قبلها في النهاية)." },
    thanks: { forms: "Thanks for + noun / V-ing", ar: "شكر غير رسمي؛ يأتي بعدها غالباً (for) متبوعة باسم أو فعل بصيغة (-ing)." },
    "thank you": { forms: "Thank you for + noun / V-ing", ar: "صيغة شكر رسمية ومهذبة؛ يتبعها غالباً (for) لتوضيح سبب الشكر." },
    sorry: { forms: "I'm sorry for + noun / V-ing  |  sorry to + verb", ar: "تُستخدم للاعتذار أو التعاطف؛ غالباً بعد فعل الكينونة (be) ويأتي بعدها (for) للسبب أو (to) للفعل أو (that) لجملة كاملة." },
    yes: { forms: "Yes, I am. / Yes, I do.", ar: "أداة إثبات ثابتة؛ يُفضّل في الحديث المهذب إتباعها بفعل مساعد قصير." },
    no: { forms: "No, thank you. / No + noun", ar: "تُستخدم للنفي وتسبق الاسم أحياناً لنفي وجوده (no problem / no time)." },
    ok: { forms: "OK / Okay — Is that OK?", ar: "تعبير موافقة أو تأكيد شائع في الحديث اليومي." },
    okay: { forms: "OK / Okay — Is that okay?", ar: "تعبير موافقة أو تأكيد شائع في الحديث اليومي." },
    welcome: { forms: "Welcome to + place  |  You're welcome.", ar: "للترحيب يأتي بعدها (to) ثم المكان، وتُستخدم (You're welcome) للرد على الشكر." },
    "excuse me": { forms: "Excuse me, could you ...?", ar: "تُستخدم قبل مقاطعة شخص أو عند طلب الإذن أو السؤال بأدب." }
  };

  var PLACEMENT_BANK = {
    A1: [
      { en: "hello", ar: "مرحباً", ctx: "____! How are you today?" },
      { en: "water", ar: "ماء", ctx: "I drink cold ____ every morning." },
      { en: "house", ar: "منزل", ctx: "My family lives in a small ____." },
      { en: "book", ar: "كتاب", ctx: "She reads a ____ before sleeping." },
      { en: "friend", ar: "صديق", ctx: "Ali is my best ____ at school." },
      { en: "eat", ar: "يأكل", ctx: "We ____ breakfast at seven o'clock." },
      { en: "sleep", ar: "ينام", ctx: "The baby needs to ____ now." },
      { en: "school", ar: "مدرسة", ctx: "The children walk to ____ together." },
      { en: "happy", ar: "سعيد", ctx: "He feels ____ because he passed the test." },
      { en: "morning", ar: "صباح", ctx: "The sun rises early in the ____." }
    ],
    A2: [
      { en: "airport", ar: "مطار", ctx: "We arrived at the ____ two hours early." },
      { en: "ticket", ar: "تذكرة", ctx: "Please show your train ____ at the gate." },
      { en: "borrow", ar: "يستعير", ctx: "Can I ____ your pen for a minute?" },
      { en: "weather", ar: "الطقس", ctx: "The ____ is warm and sunny today." },
      { en: "neighbor", ar: "جار", ctx: "Our ____ helped us carry the heavy boxes." },
      { en: "advice", ar: "نصيحة", ctx: "Thank you for your helpful ____." },
      { en: "explain", ar: "يشرح", ctx: "Could you ____ that question again?" },
      { en: "kitchen", ar: "مطبخ", ctx: "Dinner is cooking in the ____." },
      { en: "quiet", ar: "هادئ", ctx: "The library is very ____ during exams." },
      { en: "journey", ar: "رحلة", ctx: "The ____ across the desert took five hours." }
    ],
    B1: [
      { en: "achieve", ar: "يحقق", ctx: "She worked hard to ____ her career goals." },
      { en: "improve", ar: "يحسّن", ctx: "Daily practice will ____ your speaking skills." },
      { en: "opportunity", ar: "فرصة", ctx: "Studying abroad is a great ____." },
      { en: "reliable", ar: "موثوق", ctx: "We need a ____ car for long trips." },
      { en: "afford", ar: "يتحمل تكلفة", ctx: "I cannot ____ to buy a new laptop right now." },
      { en: "schedule", ar: "جدول زمني", ctx: "Let's check the meeting ____ for tomorrow." },
      { en: "solution", ar: "حل", ctx: "They finally found a practical ____ to the problem." },
      { en: "avoid", ar: "يتجنّب", ctx: "Try to ____ driving during rush hour." },
      { en: "effort", ar: "مجهود", ctx: "Finishing this report took a lot of ____." },
      { en: "encourage", ar: "يشجّع", ctx: "Good teachers ____ students to ask questions." }
    ],
    B2: [
      { en: "efficient", ar: "فعّال وكفء", ctx: "The new software makes our workflow much more ____." },
      { en: "consequence", ar: "نتيجة أو عاقبة", ctx: "Ignoring the warning could have a serious ____." },
      { en: "persuade", ar: "يقنع", ctx: "It was hard to ____ him to change his plan." },
      { en: "significant", ar: "مهم وملموس", ctx: "There has been a ____ drop in prices this year." },
      { en: "temporary", ar: "مؤقت", ctx: "This arrangement is only ____ until next month." },
      { en: "negotiate", ar: "يتفاوض", ctx: "Both teams met to ____ the terms of the contract." },
      { en: "maintain", ar: "يحافظ على", ctx: "It is vital to ____ high safety standards." },
      { en: "shortage", ar: "نقص", ctx: "The city is facing a ____ of skilled engineers." },
      { en: "accurate", ar: "دقيق", ctx: "Please make sure the figures in the table are ____." },
      { en: "hesitate", ar: "يتردد", ctx: "Do not ____ to contact us if you need help." }
    ],
    C1: [
      { en: "ambiguous", ar: "غامض يحتمل أكثر من معنى", ctx: "The wording of the clause was ____ and caused confusion." },
      { en: "inevitable", ar: "حتمي لا مفر منه", ctx: "With rapid growth, some delays are almost ____." },
      { en: "comprehensive", ar: "شامل ومفصّل", ctx: "They released a ____ review of the entire policy." },
      { en: "reluctant", ar: "متردد وغير راغب", ctx: "She was ____ to share details before verification." },
      { en: "deteriorate", ar: "يتدهور", ctx: "Without repairs, the road will quickly ____." },
      { en: "plausible", ar: "منطقي وقابل للتصديق", ctx: "He offered a ____ explanation for the missing file." },
      { en: "undermine", ar: "يقوّض أو يضعف", ctx: "Constant rumors can ____ trust within a team." },
      { en: "pragmatic", ar: "عملي وواقعي", ctx: "They chose a ____ approach rather than an ideal theory." },
      { en: "fluctuate", ar: "يتذبذب", ctx: "Fuel prices tend to ____ depending on global demand." },
      { en: "coherent", ar: "متماسك وواضح", ctx: "The essay presented a clear and ____ argument." }
    ],
    C2: [
      { en: "ubiquitous", ar: "منتشر في كل مكان", ctx: "Smartphones have become ____ in modern daily life." },
      { en: "ephemeral", ar: "زائل وسريع الاختفاء", ctx: "Online trends are often ____ and fade within days." },
      { en: "meticulous", ar: "شديد الدقة والعناية بالتفاصيل", ctx: "Her ____ research uncovered several hidden errors." },
      { en: "esoteric", ar: "معقّد لا يفهمه إلا المختصون", ctx: "The lecture was full of ____ references few people understood." },
      { en: "ameliorate", ar: "يحسّن أو يخفّف من سوء", ctx: "New reforms aim to ____ living conditions in the region." },
      { en: "equivocal", ar: "مبهم ومراوغ", ctx: "The spokesperson gave an ____ response to the question." },
      { en: "tenacious", ar: "مثابر وعنيد في هدفه", ctx: "Her ____ determination kept the project moving forward." },
      { en: "discrepancy", ar: "تباين أو تعارض", ctx: "Auditors noticed a ____ between the two accounts." },
      { en: "obfuscate", ar: "يعقّد ويخفي المعنى عمداً", ctx: "Heavy jargon tends to ____ the real message." },
      { en: "quintessential", ar: "النموذجي والأمثل", ctx: "He is the ____ example of a patient mentor." }
    ]
  };

  function toEnDigits(str) {
    if (window.VocabUI && window.VocabUI.toEnDigits) return window.VocabUI.toEnDigits(str);
    return String(str == null ? "" : str)
      .replace(/[٠-٩]/g, function (c) { return String(c.charCodeAt(0) - 1632); })
      .replace(/[۰-۹]/g, function (c) { return String(c.charCodeAt(0) - 1776); });
  }

  function getGlobalSpeed() {
    try {
      if (window.VocabUI && typeof window.VocabUI.getSpeed === "function") {
        var s = Number(window.VocabUI.getSpeed());
        if (s >= 0.4 && s <= 1.6) return s;
      }
      var raw = localStorage.getItem(STORE_SPEED);
      if (raw) {
        var v = Number(raw);
        if (v >= 0.4 && v <= 1.6) return v;
      }
    } catch (e) {}
    return 1.0;
  }

  function saveGlobalSpeed(val) {
    var v = Number(val);
    if (isNaN(v) || v < 0.4 || v > 1.6) return;
    if (window.VocabUI && typeof window.VocabUI.setSpeed === "function") {
      window.VocabUI.setSpeed(v);
    } else {
      try { localStorage.setItem(STORE_SPEED, String(v)); } catch (e) {}
    }
  }

  function nextSpeedStep(cur) {
    var bestIdx = 0, bestDiff = 999;
    for (var i = 0; i < SPEED_STEPS.length; i++) {
      var d = Math.abs(SPEED_STEPS[i] - Number(cur));
      if (d < bestDiff) { bestDiff = d; bestIdx = i; }
    }
    return SPEED_STEPS[(bestIdx + 1) % SPEED_STEPS.length];
  }

  function formatSpd(v) {
    return toEnDigits((Math.round(Number(v) * 100) / 100).toString() + "x");
  }

  /* ضبط نص زر السرعة مع بقاء رقم السرعة و x باتجاه LTR داخل الجملة العربية */
  function paintSpeedBtn(btn, spd) {
    while (btn.firstChild) btn.removeChild(btn.firstChild);
    btn.appendChild(document.createTextNode(t("السرعة: ", "Speed: ")));
    btn.appendChild(el("span", { dir: "ltr", class: "p-ltr-num" }, formatSpd(spd)));
  }

  function makeNumInput(attrs) {
    var inp = el("input", Object.assign({
      type: "number",
      lang: "en",
      dir: "ltr",
      inputmode: "numeric",
      class: "b2-count-input"
    }, attrs || {}));
    inp.addEventListener("input", function () {
      var clean = toEnDigits(inp.value);
      if (clean !== inp.value) inp.value = clean;
    });
    return inp;
  }

  /* ============================================================
     تخزين التفضيلات وإحصائيات الإتقان لكل كلمة
     ============================================================ */
  function defaultPrefs() {
    var enabled = {};
    METHODS.forEach(function (m) { enabled[m.id] = true; });
    return { enabled: enabled, muteUntil: { listening: 0, speaking: 0 } };
  }

  function loadPrefs() {
    var out = defaultPrefs();
    try {
      var raw = localStorage.getItem(STORE_PREFS);
      if (!raw) return out;
      var p = JSON.parse(raw);
      if (p && p.enabled && typeof p.enabled === "object") {
        METHODS.forEach(function (m) {
          if (typeof p.enabled[m.id] === "boolean") out.enabled[m.id] = p.enabled[m.id];
        });
      }
      if (p && p.muteUntil) {
        out.muteUntil.listening = Number(p.muteUntil.listening) || 0;
        out.muteUntil.speaking = Number(p.muteUntil.speaking) || 0;
      }
    } catch (e) {}
    return out;
  }

  function savePrefs(p) {
    try { localStorage.setItem(STORE_PREFS, JSON.stringify(p)); } catch (e) {}
  }

  function loadWordStats() {
    try {
      var raw = localStorage.getItem(STORE_WORD_STATS);
      var obj = raw ? JSON.parse(raw) : {};
      return obj && typeof obj === "object" ? obj : {};
    } catch (e) { return {}; }
  }

  function saveWordStats(obj) {
    try { localStorage.setItem(STORE_WORD_STATS, JSON.stringify(obj)); } catch (e) {}
  }

  function recordWordStat(wid, isOk) {
    if (!wid) return;
    var map = loadWordStats();
    var rec = map[wid] || { ok: 0, bad: 0, streak: 0, lastOk: false, at: 0 };
    if (isOk) {
      rec.ok += 1;
      rec.streak = (rec.streak > 0 ? rec.streak : 0) + 1;
      rec.lastOk = true;
    } else {
      rec.bad += 1;
      rec.streak = (rec.streak < 0 ? rec.streak : 0) - 1;
      rec.lastOk = false;
    }
    rec.at = Date.now();
    map[wid] = rec;
    saveWordStats(map);
  }

  function getWordStat(w) {
    var wid = Q.ensureId(w);
    var map = loadWordStats();
    var local = map[wid] || { ok: 0, bad: 0, streak: 0, lastOk: false, at: 0 };
    var st = window.VocabB2 && window.VocabB2.getState ? window.VocabB2.getState() : null;
    var extMistakes = (st && st.mistakes && Number(st.mistakes[wid])) || 0;
    var rating = (st && st.ratings && st.ratings[wid]) || "";
    return {
      wid: wid,
      ok: local.ok,
      bad: Math.max(local.bad, extMistakes),
      streak: local.streak,
      attempts: local.ok + Math.max(local.bad, extMistakes),
      rating: rating
    };
  }

  function getWordTag(w) {
    var s = getWordStat(w);
    if (s.rating === "green" || s.streak >= 3) return { cls: "p-tag-mastered", label: t("متقنة", "Mastered") };
    if (s.bad > 0 || s.rating === "red" || s.rating === "yellow" || s.attempts > 0) return { cls: "p-tag-review", label: t("مراجعة", "Review") };
    return { cls: "p-tag-new", label: t("جديدة", "New") };
  }

  function buildTagBadge(w) {
    var info = getWordTag(w);
    return el("span", { class: "p-tag-badge " + info.cls }, info.label);
  }

  function buildMasteryLine(w) {
    var s = getWordStat(w);
    var line = el("div", { class: "p-mastery-line" });
    if (s.attempts === 0 && !s.rating) {
      line.textContent = t("كلمة جديدة — لم تُختبر بعد.", "New word — not tested yet.");
      return line;
    }
    if (s.streak >= 2) {
      line.classList.add("is-strong");
      line.textContent = toEnDigits(t("أصبت فيها " + s.streak + " مرات متتالية.", "Got it right " + s.streak + " times in a row."));
      return line;
    }
    if (s.bad > 0 && s.streak <= 0) {
      line.classList.add("is-weak");
      var errTxt = s.bad === 1 ? t("مرة واحدة", "once") : (s.bad === 2 ? t("مرتين", "twice") : (s.bad + t(" مرات", " times")));
      line.textContent = toEnDigits(t("أخطأت فيها " + errTxt + " — ركّز عليها.", "Missed " + errTxt + " — focus here."));
      return line;
    }
    line.textContent = toEnDigits(t("إصابات: " + s.ok + " • أخطاء: " + s.bad, "Correct: " + s.ok + " • Missed: " + s.bad));
    return line;
  }

  function smartShuffleWords(words) {
    if (!words || !words.length) return [];
    var decorated = words.map(function (w) {
      var s = getWordStat(w);
      var priority = s.bad * 12;
      if (s.rating === "red") priority += 20;
      else if (s.rating === "yellow") priority += 8;
      else if (s.rating === "green") priority -= 15;
      if (s.attempts === 0) priority += 5;
      priority -= Math.min(s.streak, 5) * 3;
      return { w: w, score: priority + Math.random() * 2.5 };
    });
    decorated.sort(function (a, b) { return b.score - a.score; });
    return decorated.map(function (d) { return d.w; });
  }

  function getSavedCountPref() {
    try {
      var raw = toEnDigits(localStorage.getItem(STORE_COUNT) || "");
      if (raw === "all") return "all";
      var n = parseInt(raw, 10);
      if (n >= 1 && n <= 200) return n;
    } catch (e) {}
    return 10;
  }

  function saveCountPref(val) {
    try { localStorage.setItem(STORE_COUNT, val === "all" ? "all" : toEnDigits(val)); } catch (e) {}
    refreshStartQuizBtnLabel();
  }

  function resolveCount(pref, wordLen) {
    var maxLen = Math.max(1, wordLen || 1);
    if (pref === "all") return maxLen;
    var n = parseInt(toEnDigits(pref), 10);
    if (!n || n < 1) return Math.min(10, maxLen);
    return Math.min(200, n);
  }

  function getSavedRepeatPref() {
    try {
      var n = parseInt(toEnDigits(localStorage.getItem(STORE_REPEAT) || "2"), 10);
      if (n >= 1 && n <= 500) return n;
    } catch (e) {}
    return 2;
  }

  function saveRepeatPref(n) {
    try { localStorage.setItem(STORE_REPEAT, String(Math.max(1, Math.min(500, parseInt(toEnDigits(n), 10) || 2)))); } catch (e) {}
  }

  function loadQuietCfg() {
    var out = { source: "hard", count: 5, repeats: 2, includeAr: true, speed: getGlobalSpeed(), lightMode: false };
    try {
      var raw = localStorage.getItem(STORE_QUIET_CFG);
      if (raw) {
        var p = JSON.parse(raw);
        if (p.source) out.source = p.source;
        if (p.count === "all" || (Number(p.count) >= 1 && Number(p.count) <= 500)) out.count = p.count;
        if (Number(p.repeats) >= 1 && Number(p.repeats) <= 500) out.repeats = Number(p.repeats);
        if (typeof p.includeAr === "boolean") out.includeAr = p.includeAr;
        if (typeof p.lightMode === "boolean") out.lightMode = p.lightMode;
      }
    } catch (e) {}
    out.speed = getGlobalSpeed();
    return out;
  }

  function saveQuietCfg(cfg) {
    try { localStorage.setItem(STORE_QUIET_CFG, JSON.stringify(cfg)); } catch (e) {}
  }

  function isMuted(prefs, skill) {
    return (Number(prefs && prefs.muteUntil && prefs.muteUntil[skill]) || 0) > Date.now();
  }

  function getActiveMethods() {
    var prefs = loadPrefs();
    var list = METHODS.filter(function (m) {
      if (!prefs.enabled[m.id]) return false;
      if ((m.skill === "listening" || m.skill === "speaking") && isMuted(prefs, m.skill)) return false;
      return true;
    });
    return list.length > 0 ? list : [METHODS[0], METHODS[1], METHODS[9]];
  }

  function getNonAudioMethods() {
    var prefs = loadPrefs();
    var list = METHODS.filter(function (m) {
      return (m.skill === "reading" || m.skill === "writing") && prefs.enabled[m.id];
    });
    return list.length > 0 ? list : [METHODS[0], METHODS[1], METHODS[2]];
  }

  function micSvg(size) {
    var ns = "http://www.w3.org/2000/svg";
    var s = document.createElementNS(ns, "svg");
    s.setAttribute("width", String(size || 18));
    s.setAttribute("height", String(size || 18));
    s.setAttribute("viewBox", "0 0 24 24");
    s.setAttribute("fill", "none");
    s.setAttribute("stroke", "currentColor");
    s.setAttribute("stroke-width", "2");
    s.setAttribute("stroke-linecap", "round");
    s.setAttribute("stroke-linejoin", "round");
    var r = document.createElementNS(ns, "rect");
    r.setAttribute("x", "9"); r.setAttribute("y", "2"); r.setAttribute("width", "6"); r.setAttribute("height", "12"); r.setAttribute("rx", "3");
    var p = document.createElementNS(ns, "path");
    p.setAttribute("d", "M5 10v2a7 7 0 0 0 14 0v-2M12 19v3M8 22h8");
    s.appendChild(r); s.appendChild(p);
    return s;
  }

  function stopSpeechRecOnly() {
    if (activeSrDelay) { clearTimeout(activeSrDelay); activeSrDelay = null; }
    if (activeRec) {
      try { activeRec.onresult = null; activeRec.onerror = null; activeRec.onend = null; activeRec.abort(); } catch (e) {}
      activeRec = null;
    }
  }

  function stopMicStreamOnly() {
    if (activeMicStream) {
      try { activeMicStream.getTracks().forEach(function (tr) { tr.stop(); }); } catch (e) {}
      activeMicStream = null;
    }
  }

  function stopMediaRecOnly() {
    if (activeRecorder) {
      try {
        activeRecorder.ondataavailable = null;
        activeRecorder.onstop = null;
        if (activeRecorder.state !== "inactive") activeRecorder.stop();
      } catch (e) {}
      activeRecorder = null;
    }
    stopMicStreamOnly();
  }

  function revokeRecordedUrl() {
    if (activeRecordedUrl) {
      try { URL.revokeObjectURL(activeRecordedUrl); } catch (e) {}
      activeRecordedUrl = null;
    }
  }

  function cleanupSpeaking(keepPlayback) {
    if (activeAutoStop) { clearTimeout(activeAutoStop); activeAutoStop = null; }
    stopSpeechRecOnly();
    stopMediaRecOnly();
    if (!keepPlayback) revokeRecordedUrl();
  }

  function speakNow(text, rate, langOverride) {
    var clean = String(text || "").trim();
    if (!clean) return Promise.resolve();
    var targetRate = (typeof rate === "number" && !isNaN(rate)) ? rate : getGlobalSpeed();
    try { if ("speechSynthesis" in window) window.speechSynthesis.cancel(); } catch (e) {}

    return new Promise(function (resolve) {
      if (langOverride) {
        if (!("speechSynthesis" in window)) { resolve(); return; }
        try {
          var u = new SpeechSynthesisUtterance(clean);
          u.lang = langOverride;
          u.rate = targetRate;
          u.pitch = 1.0;
          u.onend = function () { resolve(); };
          u.onerror = function () { resolve(); };
          window.speechSynthesis.speak(u);
        } catch (e) { resolve(); }
        return;
      }

      if (window.VocabB2 && window.VocabB2.speak) {
        try {
          Promise.resolve(window.VocabB2.speak(clean, { rate: targetRate })).then(resolve, resolve);
          return;
        } catch (e) {}
      }

      if (!("speechSynthesis" in window)) { resolve(); return; }
      try {
        var u2 = new SpeechSynthesisUtterance(clean);
        u2.lang = "en-US";
        u2.rate = targetRate;
        u2.pitch = 1.0;
        u2.__pBypassSpeed = true;
        u2.onend = function () { resolve(); };
        u2.onerror = function () { resolve(); };
        window.speechSynthesis.speak(u2);
      } catch (e) { resolve(); }
    });
  }

  function stopAll() {
    cleanupSpeaking(false);
    Q.cleanup();
    smartStop = true;
    smartRunId += 1;
    quietStop = true;
    quietRunId += 1;
    if (smartTimer) { clearTimeout(smartTimer); smartTimer = null; }
    if (smartSleepTimer) { clearTimeout(smartSleepTimer); smartSleepTimer = null; }
    if (quietTimer) { clearTimeout(quietTimer); quietTimer = null; }
    try { if ("speechSynthesis" in window) window.speechSynthesis.cancel(); } catch (e) {}
  }

  function getLessonWords() {
    if (window.VocabB2 && window.VocabB2.getLessonWords) {
      var arr = window.VocabB2.getLessonWords();
      if (arr && arr.length > 0) return arr;
    }
    var a = window.VocabB2 && window.VocabB2.getActiveLevel ? window.VocabB2.getActiveLevel() : null;
    return (a && a.lvl && a.lvl.lessons && a.lvl.lessons[0] && a.lvl.lessons[0].words) || [];
  }

  function getLevelPool() {
    var a = window.VocabB2 && window.VocabB2.getActiveLevel ? window.VocabB2.getActiveLevel() : null;
    var pool = [];
    if (a && a.lvl && a.lvl.lessons) {
      a.lvl.lessons.forEach(function (ls) {
        (ls.words || []).forEach(function (w) { pool.push(w); });
      });
    }
    return pool.length > 0 ? pool : getLessonWords();
  }

  function getAllAvailableWords() {
    if (window.VocabB2 && window.VocabB2.getAllWords) {
      try {
        var all = window.VocabB2.getAllWords();
        if (Array.isArray(all) && all.length) return all;
      } catch (e) {}
    }
    var pool = getLevelPool();
    if (pool.length) return pool;
    var fallback = [];
    LEVEL_ORDER.slice(0, 3).forEach(function (lv) {
      (PLACEMENT_BANK[lv] || []).forEach(function (x) {
        fallback.push({ id: "q_" + x.en, en: x.en, ar: x.ar, example: x.ctx.replace("____", x.en) });
      });
    });
    return fallback;
  }

  function copyHardWordsAction(sourceWords) {
    var listWords = sourceWords && sourceWords.length ? sourceWords : getAllAvailableWords();
    var seen = {}, lines = [];
    listWords.forEach(function (w) {
      if (!w || !w.en) return;
      var k = String(w.en).toLowerCase();
      if (seen[k]) return;
      var s = getWordStat(w);
      if (s.bad > 0 || s.rating === "red" || s.rating === "yellow") {
        seen[k] = true;
        lines.push(w.en + " = " + (w.ar || ""));
      }
    });
    if (!lines.length) {
      if (window.VocabUI && window.VocabUI.showToast) window.VocabUI.showToast(t("لا توجد كلمات مسجلة كصعبة حالياً", "No hard words recorded yet"));
      return;
    }
    var text = lines.join("\n");
    var doCopy = (window.VocabUI && window.VocabUI.copyText)
      ? window.VocabUI.copyText(text)
      : (navigator.clipboard && navigator.clipboard.writeText ? navigator.clipboard.writeText(text).then(function () { return true; }, function () { return false; }) : Promise.resolve(false));

    doCopy.then(function (ok) {
      if (window.VocabUI && window.VocabUI.showToast) {
        window.VocabUI.showToast(ok ? t("تم نسخ " + lines.length + " كلمة صعبة", "Copied " + lines.length + " hard words") : t("تعذر النسخ التلقائي", "Could not copy automatically"));
      }
    });
  }

  function lessonKey() {
    var a = window.VocabB2 && window.VocabB2.getActiveLevel ? window.VocabB2.getActiveLevel() : null;
    var h = document.getElementById("lessonTitle") || document.querySelector("#lessonView h2");
    return (a && a.lvl ? a.lvl.id : "lvl") + "::" + (h ? h.textContent.trim() : "cur");
  }

  function preloadManifest() {
    fetch("./audio/manifest.json", { cache: "no-store" })
      .then(function (r) { return r.ok ? r.json() : null; })
      .then(function (d) {
        if (d && typeof d === "object") {
          mp3Cache.enabled = Boolean(d.enabled);
          mp3Cache.files = d.files || {};
        }
      })
      .catch(function () {});
  }

  function attachMp3Slot() {
    window.VocabMediaSlots = window.VocabMediaSlots || {};
    window.VocabMediaSlots.tryPlaySync = function (text, accent, gender) {
      if (!mp3Cache.enabled) return false;
      var acc = accent === "en-GB" ? "en-GB" : "en-US";
      var gen = gender === "male" ? "male" : "female";
      var rel = acc + "/" + gen + "/" + Q.wordSlug(text) + ".mp3";
      var ok = Array.isArray(mp3Cache.files)
        ? mp3Cache.files.indexOf(rel) !== -1
        : Boolean(mp3Cache.files && mp3Cache.files[rel]);
      if (!ok) return false;
      try {
        var aud = new Audio("./audio/" + rel);
        aud.playbackRate = getGlobalSpeed();
        aud.play().catch(function () {});
        return true;
      } catch (e) { return false; }
    };
  }

  /* ============================================================
     بطاقة شرح السياق المطوّرة + لمسة دروس القواعد الدقيقة
     ============================================================ */
  function detectPosInfo(w) {
    var raw = String((w && (w.pos || w.partOfSpeech)) || "").toLowerCase().trim();
    var en = String((w && w.en) || "").toLowerCase().trim();
    var ar = String((w && w.ar) || "").trim();

    if (INTERJ_TIPS[en]) return { code: "interj", label: t("تعبير / تحية", "Expression"), exact: true };
    if (/interj|تعجب|تحي/.test(raw)) return { code: "interj", label: t("تعبير / تحية", "Expression"), exact: true };
    if (/^n|noun|اسم/.test(raw)) return { code: "noun", label: t("اسم (Noun)", "Noun"), exact: true };
    if (/^v|verb|فعل/.test(raw)) return { code: "verb", label: t("فعل (Verb)", "Verb"), exact: true };
    if (/^adj|adjective|صفة/.test(raw)) return { code: "adj", label: t("صفة (Adjective)", "Adjective"), exact: true };
    if (/^adv|adverb|ظرف|حال/.test(raw)) return { code: "adv", label: t("ظرف (Adverb)", "Adverb"), exact: true };
    if (/^conj|conjunction|ربط/.test(raw)) return { code: "conj", label: t("أداة ربط", "Conjunction"), exact: true };
    if (/^prep|preposition|جر/.test(raw)) return { code: "prep", label: t("حرف جر", "Preposition"), exact: true };

    if (IRREG_VERBS[en]) return { code: "verb", label: t("فعل (Verb)", "Verb"), exact: true };
    if (IRREG_NOUNS[en] || UNCOUNTABLE_NOUNS[en]) return { code: "noun", label: t("اسم (Noun)", "Noun"), exact: true };
    if (IRREG_ADJ[en]) return { code: "adj", label: t("صفة (Adjective)", "Adjective"), exact: true };
    if (/^(and|but|or|because|although|however|so|yet)$/.test(en)) return { code: "conj", label: t("أداة ربط", "Conjunction"), exact: false };
    if (/^(in|on|at|with|from|to|for|by|under|over|between|among|about)$/.test(en)) return { code: "prep", label: t("حرف جر", "Preposition"), exact: false };
    if (/ly$/.test(en) && en.length > 4) return { code: "adv", label: t("ظرف (Adverb)", "Adverb"), exact: false };
    if (/(tion|sion|ment|ness|ity|ship|ence|ance)$/.test(en)) return { code: "noun", label: t("اسم (Noun)", "Noun"), exact: false };
    if (/(ful|ous|able|ible|ive|less|ical)$/.test(en)) return { code: "adj", label: t("صفة (Adjective)", "Adjective"), exact: false };
    if (/^ي[\u0600-\u06FF]{2,}/.test(ar) && en.indexOf(" ") === -1) return { code: "verb", label: t("فعل (تلميح)", "Verb (hint)"), exact: false };
    return { code: "other", label: "", exact: false };
  }

  function makeRegularPlural(word) {
    if (IRREG_NOUNS[word]) return IRREG_NOUNS[word];
    if (/(s|x|z|ch|sh)$/.test(word)) return word + "es";
    if (/[^aeiou]y$/.test(word)) return word.slice(0, -1) + "ies";
    return word + "s";
  }

  function makeRegularVerbForms(word) {
    if (IRREG_VERBS[word]) return IRREG_VERBS[word];
    var past = word.endsWith("e") ? (word + "d") : (/[^aeiou]y$/.test(word) ? (word.slice(0, -1) + "ied") : (word + "ed"));
    var ing = word.endsWith("e") && !word.endsWith("ee") ? (word.slice(0, -1) + "ing") : (word + "ing");
    return [past, past, ing];
  }

  function describeGrammarInfo(w, posInfo) {
    if (!w || !w.en) return null;
    if (w.grammarAr) {
      return { title: t("قاعدة الكلمة", "Grammar Note"), forms: w.forms || "", rule: String(w.grammarAr) };
    }
    var clean = String(w.en).toLowerCase().trim();
    if (INTERJ_TIPS[clean]) {
      return {
        title: t("قاعدة الاستخدام والتعبير", "Usage & Grammar Tip"),
        forms: INTERJ_TIPS[clean].forms,
        rule: INTERJ_TIPS[clean].ar
      };
    }
    if (clean.indexOf(" ") !== -1) {
      return {
        title: t("تلميح قواعدي (تعبير مركّب)", "Grammar Tip (Phrase)"),
        forms: "",
        rule: t("تُحفظ هذه العبارة كوحدة واحدة؛ راقب موقعها في المثال بالأسفل لتثبيت تركيبها الصحيح.", "Learn this phrase as a single chunk; notice its position in the example below.")
      };
    }
    if (posInfo.code === "interj") {
      return {
        title: t("قاعدة التعبير", "Expression Note"),
        forms: clean + "!",
        rule: t("عبارة تواصل ثابتة لا تُجمع ولا تُصرّف، وتأتي عادةً في بداية الجملة أو وحدها.", "A fixed expression that does not change form.")
      };
    }
    if (posInfo.code === "noun") {
      if (UNCOUNTABLE_NOUNS[clean]) {
        return {
          title: t("قاعدة الاسم (غير معدود)", "Noun Rule (Uncountable)"),
          forms: "No plural: much / some " + clean,
          rule: t("يُعامل غالباً كاسم غير معدود؛ لا نضع قبله (a/an) ولا يُجمع بـ (s)، ونستخدم معه (some / much / a little).", "Typically uncountable: avoid 'a/an' or '-s'; pair with 'some / much / a little'.")
        };
      }
      var plural = w.plural || makeRegularPlural(clean);
      var article = /^[aeiou]/.test(clean) ? "an " : "a ";
      return {
        title: t("قاعدة الاسم (المفرد والجمع)", "Noun Rule (Singular & Plural)"),
        forms: article + clean + "  →  " + plural,
        rule: IRREG_NOUNS[clean]
          ? t("جمع شاذ/خاص يُحفظ كما هو. للمفرد نستخدم (" + article.trim() + ") عند الإشارة لواحد غير محدد.", "Special/irregular plural form; use '" + article.trim() + "' for a single unspecified item.")
          : t("للمفرد نستخدم (" + article.trim() + ") وللجمع نضيف النهاية الموضّحة أعلاه.", "Use '" + article.trim() + "' for singular and the form shown above for plural.")
      };
    }
    if (posInfo.code === "verb") {
      var forms = (w.past && w.pp) ? [w.past, w.pp, makeRegularVerbForms(clean)[2]] : makeRegularVerbForms(clean);
      return {
        title: IRREG_VERBS[clean] ? t("تصريف الفعل (شاذ)", "Verb Forms (Irregular)") : t("تصريف الفعل (القاعدة السريعة)", "Verb Forms (Quick Rule)"),
        forms: clean + "  →  " + forms[0] + "  →  " + forms[1] + "  (" + forms[2] + ")",
        rule: IRREG_VERBS[clean]
          ? t("من الأفعال غير المنتظمة؛ احفظ الماضي والتصريف الثالث لاستخدامهما في الماضي والمضارع التام.", "Irregular verb — memorize past and past participle forms.")
          : t("مضارع ← ماضٍ بسيط ← تصريف ثالث ← صيغة مستمرة (مع تذكّر إضافة s مع he/she/it في المضارع البسيط).", "Base → Past → Past Participle → -ing (add -s for he/she/it in present simple).")
      };
    }
    if (posInfo.code === "adj") {
      var irr = IRREG_ADJ[clean];
      if (irr) {
        return {
          title: t("قاعدة الصفة (المقارنة والتفضيل)", "Adjective Rule (Degrees)"),
          forms: clean + "  →  " + irr[0] + "  →  the " + irr[1],
          rule: t("صفة شاذة في المقارنة والتفضيل وتسبق عادةً الاسم الموصوف أو تأتي بعد (be).", "Irregular comparative and superlative forms.")
        };
      }
      var isLong = clean.length >= 7;
      var comp = isLong ? ("more " + clean) : (clean.endsWith("y") ? (clean.slice(0, -1) + "ier") : (clean.endsWith("e") ? clean + "r" : clean + "er"));
      var sup = isLong ? ("the most " + clean) : (clean.endsWith("y") ? ("the " + clean.slice(0, -1) + "iest") : (clean.endsWith("e") ? "the " + clean + "st" : "the " + clean + "est"));
      return {
        title: t("قاعدة الصفة (المقارنة)", "Adjective Rule (Comparison)"),
        forms: clean + "  →  " + comp + "  →  " + sup,
        rule: isLong
          ? t("صفة طويلة غالباً: للمقارنة نضع (more) قبلها وللتفضيل (the most)، ولا تُجمع أبداً.", "Longer adjectives usually take 'more' and 'the most' and never pluralize.")
          : t("صفة قصيرة غالباً: للمقارنة نضيف (-er) وللتفضيل (-est)، وتأتي قبل الاسم أو بعد فعل الكينونة (be).", "Short adjectives usually take '-er' and '-est', before nouns or after 'be'.")
      };
    }
    if (posInfo.code === "conj") {
      return {
        title: t("قاعدة أداة الربط", "Conjunction Rule"),
        forms: "Clause A  +  " + clean + "  +  Clause B",
        rule: t("تربط بين كلمتين أو جملتين لتوضيح العلاقة (عطف، تعارض، أو خيار).", "Connects words or clauses (addition, contrast, or choice).")
      };
    }
    if (posInfo.code === "prep") {
      return {
        title: t("قاعدة حرف الجر", "Preposition Rule"),
        forms: clean + "  +  noun / pronoun / verb-ing",
        rule: t("يأتي غالباً بعده اسم أو ضمير أو فعل بصيغة (-ing)، ويحدّد الزمان أو المكان أو الاتجاه.", "Usually followed by a noun, pronoun, or gerund (-ing).")
      };
    }
    if (posInfo.code === "adv") {
      return {
        title: t("قاعدة الظرف", "Adverb Rule"),
        forms: "verb + " + clean + "  /  " + clean + " + adj",
        rule: t("يصف الفعل أو الصفة أو ظرفاً آخر (كيف أو متى أو كم مرة يحدث الفعل).", "Modifies a verb, adjective, or another adverb.")
      };
    }
    return null;
  }

  function describeWordContext(w) {
    if (!w) return "";
    var explicit = w.usageAr || w.contextAr || w.noteAr || w.descAr || w.meaningNote || w.tipAr;
    if (explicit) return String(explicit).trim();

    var tagsRaw = "";
    if (Array.isArray(w.tags)) tagsRaw += " " + w.tags.join(" ");
    else if (w.tags) tagsRaw += " " + String(w.tags);
    if (w.tag) tagsRaw += " " + String(w.tag);
    if (w.category) tagsRaw += " " + String(w.category);
    if (w.topic) tagsRaw += " " + String(w.topic);
    var lt = document.getElementById("lessonTitle");
    if (lt) tagsRaw += " " + (lt.textContent || "");
    var hay = (tagsRaw + " " + (w.en || "") + " " + (w.ar || "")).toLowerCase();

    var topics = [
      [/friend|relation|family|social|neighbor|love|people|صديق|صداق|علاق|أسر|عائل|جار|تعارف/, "تُستخدم لوصف الصداقة والعلاقات والتواصل بين الناس."],
      [/greet|hello|hi|bye|please|thank|sorry|تحي|ترحيب|وداع|اعتذار|شكر/, "عبارة أساسية في التواصل اليومي المهذب والتحيات والاعتذار."],
      [/food|drink|meal|kitchen|eat|water|coffee|restaurant|طعام|أكل|شراب|ماء|مطبخ|وجب/, "تُستخدم في سياق الطعام والشراب والمواقف اليومية حول الأكل."],
      [/travel|airport|ticket|trip|hotel|train|car|journey|سفر|مطار|تذكر|رحل|فندق|تنقل/, "تُستخدم في مواقف السفر والتنقل والتخطيط للرحلات."],
      [/work|job|career|business|office|meeting|contract|عمل|وظيف|مهن|شرك|اجتماع|مكتب/, "مرتبطة بالعمل والمجال المهني والتواصل في بيئة الوظيفة."],
      [/study|school|university|learn|book|read|exam|teacher|دراس|مدرس|جامع|تعليم|كتاب|اختبار/, "تُستخدم في سياق الدراسة والتعليم واكتساب المعرفة."],
      [/health|body|medical|doctor|sleep|pain|hospital|صح|جسم|طب|دكتور|نوم|مستشف/, "مرتبطة بالصحة والجسم والعادات اليومية."],
      [/feel|happy|sad|angry|emotion|mood|fear|excited|مشاعر|شعور|سعيد|حزين|غاضب|عاطف/, "تُستخدم لوصف المشاعر والحالات النفسية والتفاعل مع المواقف."],
      [/home|house|room|door|bed|table|منزل|بيت|غرف|باب|أثاث/, "تُستخدم لوصف المنزل وتفاصيل المعيشة اليومية داخله."],
      [/time|day|morning|night|week|month|year|hour|early|late|وقت|يوم|صباح|مساء|أسبوع|ساع|زمن/, "تُستخدم للتعبير عن الوقت والفترات الزمنية والمواعيد."],
      [/weather|rain|sun|wind|cold|warm|nature|طقس|جو|مطر|شمس|طبيع/, "مرتبطة بالطقس والأجواء والطبيعة."],
      [/shop|buy|price|money|pay|cost|afford|store|تسوق|شراء|سعر|مال|دفع|تكلف/, "تُستخدم في سياق التسوق والمال والإنفاق."]
    ];

    for (var i = 0; i < topics.length; i++) {
      if (topics[i][0].test(hay)) return topics[i][1];
    }
    return "المعنى الأساسي للكلمة هو «" + (w.ar || "") + "» — تأكد من ربطها بالجملة والقاعدة أدناه لتثبيتها في ذاكرتك.";
  }

  function buildWordContextBox(w, initiallyHidden) {
    var box = el("div", { class: "b2-word-ctx" });
    if (initiallyHidden) box.hidden = true;
    var posInfo = detectPosInfo(w);

    var head = el("div", { class: "b2-word-ctx-head" });
    head.appendChild(el("div", { class: "b2-word-ctx-title" }, t("عن هذه الكلمة (السياق والقواعد)", "About this word (Context & Grammar)")));
    if (posInfo.label) head.appendChild(el("span", { class: "b2-ctx-pos-chip" }, posInfo.label));
    box.appendChild(head);
    box.appendChild(el("div", null, describeWordContext(w)));

    var g = describeGrammarInfo(w, posInfo);
    if (g) {
      var gBox = el("div", { class: "b2-grammar-box" });
      gBox.appendChild(el("div", { class: "b2-grammar-title" }, g.title));
      if (g.forms) gBox.appendChild(el("div", { class: "b2-grammar-forms", dir: "ltr" }, g.forms));
      gBox.appendChild(el("div", null, g.rule));
      box.appendChild(gBox);
    }

    if (w && w.example) {
      var ex = el("div", { class: "b2-word-ctx-ex", dir: "ltr", title: t("اضغط لسماع المثال", "Tap to hear example") }, w.example);
      ex.addEventListener("click", function (ev) {
        ev.stopPropagation();
        ex.classList.add("p-speaking-flash");
        setTimeout(function () { ex.classList.remove("p-speaking-flash"); }, 650);
        speakNow(w.example, getGlobalSpeed());
      });
      box.appendChild(ex);
    }
    return box;
  }

  function buildExplain(m) {
    var box = el("div", { class: "b2-explain-card" });
    [
      [t("ليش تُستخدم؟", "Why it is used"), isEn() ? m.whyEn : m.whyAr],
      [t("كيف تُستخدم؟", "How to use it"), isEn() ? m.howEn : m.howAr],
      [t("متى تناسبك؟", "When it helps most"), isEn() ? m.whenEn : m.whenAr],
      [t("متى تتجنّبها؟", "When to avoid it"), isEn() ? m.avoidEn : m.avoidAr]
    ].forEach(function (pair) {
      var row = el("div", { class: "b2-explain-row" });
      row.appendChild(el("strong", null, pair[0]));
      row.appendChild(el("span", null, pair[1]));
      box.appendChild(row);
    });
    return box;
  }

  function createModal(id, titleText) {
    var prev = document.getElementById(id);
    if (prev) prev.remove();
    var overlay = el("div", { id: id, class: "b2-overlay", role: "dialog", "aria-modal": "true" });
    var sheet = el("div", { class: "b2-sheet" });
    var head = el("div", { class: "b2-head" });
    head.appendChild(el("h2", { class: "b2-title" }, toEnDigits(titleText)));
    var closeBtn = el("button", { type: "button", class: "secondary icon-only", "aria-label": t("إغلاق", "Close") });
    closeBtn.appendChild(icon("close", 18));
    head.appendChild(closeBtn);
    var body = el("div", { class: "b2-body" });
    sheet.appendChild(head);
    sheet.appendChild(body);
    overlay.appendChild(sheet);
    document.body.appendChild(overlay);
    document.body.classList.add("b2-modal-open");
    if (id === "b2QuizModal" && window.VocabUI && window.VocabUI.setFocusMode) {
      window.VocabUI.setFocusMode(true);
    }

    function close() {
      stopAll();
      document.removeEventListener("keydown", onEsc);
      overlay.remove();
      if (!document.querySelector(".b2-overlay") && !document.querySelector(".p-quiet-overlay")) {
        document.body.classList.remove("b2-modal-open");
      }
      if (window.VocabUI && window.VocabUI.refreshLessonBar) {
        window.VocabUI.refreshLessonBar();
      } else if (window.VocabUI && window.VocabUI.setFocusMode) {
        window.VocabUI.setFocusMode(false);
      }
    }
    function onEsc(ev) {
      if (ev.key === "Escape") {
        var all = document.querySelectorAll(".b2-overlay");
        if (all.length && all[all.length - 1] === overlay) close();
      }
    }
    closeBtn.addEventListener("click", close);
    overlay.addEventListener("click", function (ev) { if (ev.target === overlay) close(); });
    document.addEventListener("keydown", onEsc);
    return { body: body, close: close };
  }

  function normSpeech(s) {
    return String(s || "").toLowerCase().replace(/[^a-z0-9\s']/g, " ").replace(/\s+/g, " ").trim();
  }

  function buildPronDiff(targetRaw, heardRaw) {
    var target = normSpeech(targetRaw);
    var heard = normSpeech(heardRaw);
    var wrap = el("div", { class: "p-pron-diff", dir: "ltr" });
    if (!target || !heard) return wrap;

    if (target.indexOf(" ") !== -1 || heard.indexOf(" ") !== -1) {
      var tWords = target.split(" ");
      var hWords = heard.split(" ");
      tWords.forEach(function (tw) {
        wrap.appendChild(el("span", { class: hWords.indexOf(tw) !== -1 ? "p-pron-ok" : "p-pron-miss" }, tw));
      });
      return wrap;
    }

    var m = target.length, n = heard.length;
    var dp = [];
    for (var i = 0; i <= m; i++) {
      dp[i] = [];
      for (var j = 0; j <= n; j++) dp[i][j] = 0;
    }
    for (var a = m - 1; a >= 0; a--) {
      for (var b = n - 1; b >= 0; b--) {
        if (target[a] === heard[b]) dp[a][b] = 1 + dp[a + 1][b + 1];
        else dp[a][b] = Math.max(dp[a + 1][b], dp[a][b + 1]);
      }
    }
    var x = 0, y = 0;
    while (x < m && y < n) {
      if (target[x] === heard[y]) {
        wrap.appendChild(el("span", { class: "p-pron-ok" }, target[x])); x += 1; y += 1;
      } else if (dp[x + 1][y] >= dp[x][y + 1]) {
        wrap.appendChild(el("span", { class: "p-pron-miss" }, target[x])); x += 1;
      } else {
        wrap.appendChild(el("span", { class: "p-pron-extra" }, heard[y])); y += 1;
      }
    }
    while (x < m) { wrap.appendChild(el("span", { class: "p-pron-miss" }, target[x])); x += 1; }
    while (y < n) { wrap.appendChild(el("span", { class: "p-pron-extra" }, heard[y])); y += 1; }
    return wrap;
  }

  function checkServerMicPolicy() {
    try {
      var pol = document.permissionsPolicy || document.featurePolicy;
      if (pol && typeof pol.allowsFeature === "function" && !pol.allowsFeature("microphone")) {
        return "BLOCKED_BY_PERMISSIONS_POLICY";
      }
    } catch (e) {}
    return "OK";
  }

  function pickRecorderMime() {
    if (typeof MediaRecorder === "undefined" || typeof MediaRecorder.isTypeSupported !== "function") return "";
    var cands = ["audio/webm;codecs=opus", "audio/webm", "audio/mp4", "audio/ogg;codecs=opus"];
    for (var i = 0; i < cands.length; i++) {
      try { if (MediaRecorder.isTypeSupported(cands[i])) return cands[i]; } catch (e) {}
    }
    return "";
  }

  function explainMicHint(rawCode) {
    var code = String(rawCode || "");
    if (code === "BLOCKED_BY_PERMISSIONS_POLICY") {
      return t("إعدادات الأمان على السيرفر تمنع المايكروفون — جرّب «اسمع الكلمة وقارن بنفسك» بالأسفل.", "Server policy blocks microphone.");
    }
    if (/NotAllowedError|PermissionDeniedError|not-allowed|service-not-allowed/.test(code)) {
      return t("تم رفض إذن المايكروفون. فعّله من إعدادات المتصفح أو اضغط «اسمع الكلمة وقارن بنفسك».", "Microphone permission denied.");
    }
    if (/aborted/.test(code)) {
      return t("انقطع التعرّف الصوتي مؤقتاً على الجوال. أعد المحاولة أو استخدم زر «تسجيل صوتي للمقارنة» المستقل.", "Speech recognition interrupted. Retry or use standalone voice recording.");
    }
    if (/NotFoundError|audio-capture/.test(code)) {
      return t("لم يتم العثور على مايكروفون متاح.", "No available microphone detected.");
    }
    if (/NotReadableError|TrackStartError/.test(code)) {
      return t("المايكروفون مستخدم من تطبيق آخر حالياً.", "Microphone busy in another app.");
    }
    if (/network/.test(code)) {
      return t("تعذر الاتصال بخدمة التعرّف الصوتي — استخدم التسجيل المحلي أو المقارنة السمعية.", "Speech service network error.");
    }
    if (/no-speech/.test(code)) {
      return t("لم يُلتقط صوت واضح — اقترب قليلاً وأعد المحاولة.", "No clear speech detected.");
    }
    return t("اسمع الكلمة وقارن بنفسك أو استخدم التسجيل المحلي بالأسفل.", "Listen to reference and compare yourself below.");
  }

  /* ============================================================
     محرّك التحدث (v10): فصل كامل بين SpeechRecognition و MediaRecorder
     لمنع تعارض أندرويد (RAW: aborted / 0:00) + زر بديل واضح ومستقر
     ============================================================ */
  function renderSpeakingQuestion(ctx) {
    cleanupSpeaking(false);
    var stage = ctx.stage, w = ctx.word, m = ctx.method;
    var isArPrompt = (m.id === "s4" || m.id === "s6" || m.id === "s7");
    var promptMain = isArPrompt ? (w.ar || w.en) : (w.en || "");
    var promptSub = isArPrompt
      ? t("قل الكلمة الإنجليزية المقابلة بصوت واضح", "Say the matching English word aloud")
      : (isEn() ? (m.howEn || "Pronounce this word clearly") : ("انطق الكلمة بوضوح — " + (m.nameAr || "")));

    var SR = window.SpeechRecognition || window.webkitSpeechRecognition;

    var card = el("div", { class: "b2-prompt-card" });
    card.appendChild(el("div", { class: "b2-prompt-sub" }, promptSub));
    card.appendChild(el("div", { class: "b2-prompt-big", dir: isArPrompt ? "rtl" : "ltr" }, promptMain));
    if (!isArPrompt && w.phonetic) card.appendChild(el("div", { class: "b2-prompt-ph", dir: "ltr" }, w.phonetic));
    if (m.id === "s2" && w.example) card.appendChild(el("div", { class: "b2-prompt-sent", dir: "ltr" }, w.example));
    card.appendChild(buildMasteryLine(w));

    var refRow = el("div", { class: "b2-speak-tools" });
    var listenBtn = el("button", { type: "button", class: "secondary b2-mini-btn" });
    listenBtn.appendChild(icon("headphones", 15));
    listenBtn.appendChild(el("span", null, t("اسمع المرجع", "Reference")));
    listenBtn.addEventListener("click", function () { ctx.speak(w.en, getGlobalSpeed()); });
    var slowBtn = el("button", { type: "button", class: "secondary b2-mini-btn p-ltr-num" }, t("بطيء 0.5x", "Slow 0.5x"));
    slowBtn.addEventListener("click", function () { ctx.speak(w.en, 0.5); });
    refRow.appendChild(listenBtn);
    refRow.appendChild(slowBtn);
    card.appendChild(refRow);

    /* زر 1: تعرّف صوتي مستقل (SpeechRecognition فقط بدون getUserMedia) */
    var srBtn = el("button", { type: "button", class: "b2-primary-btn b2-mic-btn" });
    srBtn.appendChild(micSvg(18));
    var srLbl = el("span", null, SR ? t("اضغط وتحدث (تقييم تلقائي)", "Tap & Speak (Auto Check)") : t("التعرّف غير مدعوم — سجّل صوتك", "Auto-check unavailable"));
    srBtn.appendChild(srLbl);

    /* زر 2: تسجيل محلي مستقل (MediaRecorder فقط بدون SpeechRecognition) */
    var localRecBtn = el("button", { type: "button", class: "secondary b2-mic-btn" });
    localRecBtn.appendChild(micSvg(16));
    var localLbl = el("span", null, t("تسجيل صوتي للمقارنة (مستقل)", "Record Voice Only (Compare)"));
    localRecBtn.appendChild(localLbl);

    var statusEl = el("div", { class: "b2-mic-status" },
      SR
        ? t("اضغط للتقييم الصوتي التلقائي، أو استخدم التسجيل المستقل لمقارنة صوتك.", "Tap for auto check, or record locally to compare.")
        : t("استخدم التسجيل المحلي أو اسمع الكلمة وقارن بنفسك.", "Use local recording or listen & compare."));
    var rawErrEl = el("div", { class: "b2-mic-raw", hidden: "hidden" });

    var fallbackBar = el("div", { class: "b2-mic-fallback-bar", hidden: "hidden" });
    var compareListenBtn = el("button", { type: "button", class: "secondary b2-mini-btn" }, t("اسمع الكلمة وقارن بنفسك", "Listen & compare yourself"));
    compareListenBtn.addEventListener("click", function () {
      ctx.speak(w.en, 0.75);
      revealBox.hidden = false;
      selfRow.hidden = false;
    });
    fallbackBar.appendChild(compareListenBtn);

    var transcriptEl = el("div", { class: "b2-transcript-box", hidden: "hidden" });
    var diffHolder = el("div", { hidden: "hidden", style: "width:100%" });
    var playbackWrap = el("div", { class: "b2-playback-wrap", hidden: "hidden" });
    var audioEl = document.createElement("audio");
    audioEl.controls = true;
    audioEl.preload = "metadata";
    audioEl.className = "b2-audio-player";
    playbackWrap.appendChild(el("div", { class: "b2-subhead" }, t("تسجيلك للمقارنة مع النطق المرجعي:", "Your recording to compare:")));
    playbackWrap.appendChild(audioEl);

    var revealBox = el("div", { class: "b2-reveal-box", hidden: "hidden" });
    revealBox.appendChild(el("div", { class: "b2-reveal-ar", dir: "ltr" }, w.en + " = " + w.ar));

    var selfRow = el("div", { class: "b2-self-row", hidden: "hidden" });
    var okBtn = el("button", { type: "button", class: "secondary b2-self-ok" }, t("نطقتها صحيح", "I said it right"));
    var badBtn = el("button", { type: "button", class: "secondary b2-self-bad" }, t("أحتاج تدريب", "Need practice"));
    okBtn.addEventListener("click", function () { if (!ctx.isDone()) ctx.finish(true, w.en + " = " + w.ar); });
    badBtn.addEventListener("click", function () { if (!ctx.isDone()) ctx.finish(false, w.en + " = " + w.ar); });
    selfRow.appendChild(okBtn);
    selfRow.appendChild(badBtn);

    var skipEval = el("button", { type: "button", class: "secondary b2-mini-btn" }, t("إظهار الكلمة وتقييم ذاتي", "Show answer & self-check"));
    skipEval.addEventListener("click", function () {
      revealBox.hidden = false;
      selfRow.hidden = false;
    });

    var modeActive = "none"; // "none" | "sr" | "local"
    var srBest = "";
    var srErr = "";
    var localChunks = [];
    var localStartMs = 0;

    function showRawError(label, detail) {
      rawErrEl.hidden = false;
      rawErrEl.textContent = "RAW: " + label + (detail ? " | " + detail : "");
    }

    function showDiff(heardText) {
      while (diffHolder.firstChild) diffHolder.removeChild(diffHolder.firstChild);
      if (!heardText) { diffHolder.hidden = true; return; }
      diffHolder.appendChild(buildPronDiff(w.en, heardText));
      diffHolder.hidden = false;
    }

    function updateBtns() {
      srBtn.classList.toggle("is-recording", modeActive === "sr");
      localRecBtn.classList.toggle("is-recording", modeActive === "local");
      if (SR) {
        srLbl.textContent = modeActive === "sr" ? t("إيقاف الاستماع...", "Stop Listening") : t("اضغط وتحدث (تقييم تلقائي)", "Tap & Speak (Auto Check)");
      }
      localLbl.textContent = modeActive === "local" ? t("إيقاف التسجيل", "Stop Recording") : t("تسجيل صوتي للمقارنة (مستقل)", "Record Voice Only (Compare)");
    }

    function showCalmFallback(noteText, rawLabel, rawDetail) {
      if (ctx.isDone()) return;
      if (noteText) statusEl.textContent = noteText;
      if (rawLabel) showRawError(rawLabel, rawDetail);
      fallbackBar.hidden = false;
      revealBox.hidden = false;
      selfRow.hidden = false;
    }

    var policyStatus = checkServerMicPolicy();
    if (policyStatus !== "OK") {
      showCalmFallback(explainMicHint(policyStatus), policyStatus, "blocked by Permissions-Policy");
    }

    /* إنهاء التعرّف الصوتي (الوضع المستقل الأول) */
    function finishSrMode() {
      if (activeAutoStop) { clearTimeout(activeAutoStop); activeAutoStop = null; }
      stopSpeechRecOnly();
      modeActive = "none";
      updateBtns();

      var target = normSpeech(w.en);
      var heard = normSpeech(srBest);
      if (heard) showDiff(srBest);

      if (heard && target && (heard === target || heard.indexOf(target) !== -1)) {
        revealBox.hidden = false;
        statusEl.textContent = t("ممتاز! تم التعرّف على نطقك: ", "Matched: ") + srBest;
        ctx.finish(true, w.en + " — " + w.ar);
        return;
      }
      if (srErr) {
        showCalmFallback(explainMicHint(srErr), srErr, "standalone-sr");
      } else if (heard) {
        showCalmFallback(t("سمعت: «" + srBest + "» — راجع الحروف الملوّنة أو اسمع المرجع.", "Heard: \"" + srBest + "\" — check diff below."));
      } else {
        showCalmFallback(t("لم يُلتقط نص واضح — أعد المحاولة أو جرّب «تسجيل صوتي للمقارنة».", "No clear match — retry or record locally."));
      }
    }

    /* بدء التعرّف الصوتي وحده دون لمس MediaRecorder لتفادي Abort */
    function startSrMode() {
      if (!SR) { startLocalMode(); return; }
      stopMediaRecOnly();
      stopSpeechRecOnly();
      if (activeAutoStop) { clearTimeout(activeAutoStop); activeAutoStop = null; }

      srBest = ""; srErr = "";
      rawErrEl.hidden = true;
      transcriptEl.hidden = true; transcriptEl.textContent = "";
      diffHolder.hidden = true;
      fallbackBar.hidden = true;
      modeActive = "sr";
      updateBtns();
      statusEl.textContent = t("جاري فتح التعرّف الصوتي... انطق الكلمة بعد لحظة.", "Opening speech recognition...");

      var launch = function () {
        if (ctx.isDone() || modeActive !== "sr") return;
        try {
          var rec = new SR();
          activeRec = rec;
          rec.lang = "en-US";
          rec.continuous = false;
          rec.interimResults = true;
          rec.maxAlternatives = 3;

          rec.onstart = function () {
            if (modeActive === "sr") {
              statusEl.textContent = t("استمع الآن... انطق الكلمة بوضوح.", "Listening... speak now.");
            }
          };

          rec.onresult = function (ev) {
            var full = "";
            for (var i = 0; i < ev.results.length; i++) {
              for (var j = 0; j < ev.results[i].length; j++) {
                var cand = ev.results[i][j].transcript || "";
                if (normSpeech(cand).indexOf(normSpeech(w.en)) !== -1) { full = cand; break; }
                if (!full) full = cand;
              }
            }
            if (full) {
              srBest = full.trim();
              transcriptEl.hidden = false;
              transcriptEl.textContent = t("ما التقطه المتصفح: ", "Heard: ") + srBest;
              showDiff(srBest);
              if (normSpeech(srBest).indexOf(normSpeech(w.en)) !== -1) {
                finishSrMode();
              }
            }
          };

          rec.onerror = function (ev) {
            var eName = (ev && ev.error) || "unknown";
            var eMsg = (ev && ev.message) || "";
            srErr = eName + (eMsg ? ": " + eMsg : "");
          };

          rec.onend = function () {
            activeRec = null;
            if (modeActive === "sr") finishSrMode();
          };

          rec.start();
          activeAutoStop = setTimeout(function () { if (modeActive === "sr") finishSrMode(); }, 6500);
        } catch (err) {
          srErr = (err && err.name ? err.name : "sr-start-failed") + (err && err.message ? ": " + err.message : "");
          finishSrMode();
        }
      };

      /* تفريغ قناة الصوت قبل بدء SpeechRecognition لتفادي abort في Android Chrome */
      var wasSpeaking = false;
      try {
        if ("speechSynthesis" in window && (window.speechSynthesis.speaking || window.speechSynthesis.pending)) {
          wasSpeaking = true;
          window.speechSynthesis.cancel();
        }
      } catch (e) {}
      activeSrDelay = setTimeout(launch, wasSpeaking ? 220 : 80);
    }

    /* بدء التسجيل الصوتي المحلي وحده (MediaRecorder فقط بدون SpeechRecognition) */
    function stopLocalMode() {
      if (activeAutoStop) { clearTimeout(activeAutoStop); activeAutoStop = null; }
      if (activeRecorder && activeRecorder.state !== "inactive") {
        try { if (typeof activeRecorder.requestData === "function") activeRecorder.requestData(); } catch (e) {}
        try { activeRecorder.stop(); } catch (e) { stopMicStreamOnly(); }
      } else {
        stopMicStreamOnly();
      }
      modeActive = "none";
      updateBtns();
    }

    function startLocalMode() {
      stopSpeechRecOnly();
      stopMediaRecOnly();
      if (activeAutoStop) { clearTimeout(activeAutoStop); activeAutoStop = null; }

      if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia || typeof MediaRecorder === "undefined") {
        showCalmFallback(t("التسجيل المحلي غير مدعوم في هذا المتصفح — اضغط «اسمع الكلمة وقارن بنفسك».", "Local recording unavailable."), "NoMediaRecorder", "");
        return;
      }

      localChunks = [];
      rawErrEl.hidden = true;
      fallbackBar.hidden = true;
      revokeRecordedUrl();
      playbackWrap.hidden = true;
      statusEl.textContent = t("جاري طلب المايكروفون للتسجيل المحلي...", "Requesting microphone...");

      try {
        if ("speechSynthesis" in window) window.speechSynthesis.cancel();
      } catch (e) {}

      navigator.mediaDevices.getUserMedia({ audio: true })
        .then(function (stream) {
          if (ctx.isDone()) {
            stream.getTracks().forEach(function (tr) { tr.stop(); });
            return;
          }
          activeMicStream = stream;
          var mime = pickRecorderMime();
          var recorder = mime ? new MediaRecorder(stream, { mimeType: mime }) : new MediaRecorder(stream);
          activeRecorder = recorder;
          localStartMs = Date.now();
          modeActive = "local";
          updateBtns();
          statusEl.textContent = t("جاري التسجيل... انطق الكلمة ثم اضغط «إيقاف التسجيل».", "Recording... speak then tap Stop.");

          recorder.ondataavailable = function (ev) {
            if (ev.data && ev.data.size > 0) localChunks.push(ev.data);
          };

          recorder.onstop = function () {
            var elapsed = Date.now() - localStartMs;
            stopMicStreamOnly();
            activeRecorder = null;
            modeActive = "none";
            updateBtns();

            var blobType = (recorder && recorder.mimeType) || mime || "audio/webm";
            var blob = new Blob(localChunks, { type: blobType });
            if (blob.size > 100 && !ctx.isDone()) {
              revokeRecordedUrl();
              activeRecordedUrl = URL.createObjectURL(blob);
              audioEl.src = activeRecordedUrl;
              playbackWrap.hidden = false;
              try { audioEl.load(); } catch (e) {}
              showCalmFallback(t("تم التسجيل! استمع لنطقك بالأسفل وقارنه مع المرجع ثم قيّم نفسك.", "Recorded! Play below and compare with reference."));
            } else {
              var shortHint = elapsed < 600
                ? t("التسجيل قصير جداً — تحدث لمدة ثانيتين على الأقل ثم أوقف.", "Recording was too short — speak for ~2 seconds.")
                : t("لم يُحفظ صوت في التسجيل — اسمع الكلمة وقارن بنفسك.", "No audio captured — listen & compare yourself.");
              showCalmFallback(shortHint);
            }
          };

          try { recorder.start(250); } catch (eStart) { recorder.start(); }
          activeAutoStop = setTimeout(function () { if (modeActive === "local") stopLocalMode(); }, 8000);
        })
        .catch(function (err) {
          modeActive = "none";
          updateBtns();
          var en = (err && err.name) || "Error";
          var em = (err && err.message) || String(err || "");
          showCalmFallback(explainMicHint(en), en + ": " + em, "standalone-recorder");
        });
    }

    srBtn.addEventListener("click", function () {
      if (ctx.isDone()) return;
      if (modeActive === "sr") finishSrMode();
      else startSrMode();
    });

    localRecBtn.addEventListener("click", function () {
      if (ctx.isDone()) return;
      if (modeActive === "local") stopLocalMode();
      else startLocalMode();
    });

    stage.appendChild(card);
    stage.appendChild(buildWordContextBox(w, false));
    stage.appendChild(srBtn);
    stage.appendChild(localRecBtn);
    stage.appendChild(statusEl);
    stage.appendChild(fallbackBar);
    stage.appendChild(rawErrEl);
    stage.appendChild(transcriptEl);
    stage.appendChild(diffHolder);
    stage.appendChild(playbackWrap);
    stage.appendChild(revealBox);
    stage.appendChild(selfRow);
    stage.appendChild(skipEval);
  }

  /* ============================================================
     1) مدير الـ 40 طريقة + مفتاح تفعيل/إيقاف فئة كاملة
     ============================================================ */
  function openMethodsManager() {
    var prefs = loadPrefs();
    var activeSkill = "reading";
    var modal = createModal("b2MethodsModal", t("إدارة المهارات وطرق الأسئلة (40)", "Manage Skills & 40 Methods"));
    var warnEl = el("div", { class: "b2-mute-banner", hidden: "hidden" });
    var muteBanner = el("div", { class: "b2-mute-banner", hidden: "hidden" });

    var presetWrap = el("div", { class: "b2-presets" });
    presetWrap.appendChild(el("div", { class: "b2-subhead" }, t("قوالب جاهزة:", "Quick Presets:")));
    var presetRow = el("div", { class: "b2-preset-row" });
    presetWrap.appendChild(presetRow);

    var skillHead = el("div", { class: "b2-subhead" }, t("التحكم الكامل بالفئات:", "Toggle entire skill groups:"));
    var skillGrid = el("div", { class: "b2-skill-grid" });
    var countNote = el("div", { class: "b2-count-note p-ltr-num" });
    var listWrap = el("div", { class: "b2-method-list" });

    function showWarn(txt) {
      warnEl.textContent = txt;
      warnEl.hidden = false;
      setTimeout(function () { warnEl.hidden = true; }, 3500);
    }

    function refreshMute() {
      while (muteBanner.firstChild) muteBanner.removeChild(muteBanner.firstChild);
      var muted = [];
      if (isMuted(prefs, "listening")) muted.push(t("الاستماع", "Listening"));
      if (isMuted(prefs, "speaking")) muted.push(t("التحدث", "Speaking"));
      if (muted.length === 0) { muteBanner.hidden = true; return; }
      muteBanner.hidden = false;
      muteBanner.appendChild(el("span", null, t("تم تأجيل: ", "Temporarily skipped: ") + muted.join(" / ") + t(" (2h).", " (2h).")));
      var resume = el("button", { type: "button", class: "secondary b2-mini-btn" }, t("إلغاء التأجيل", "Resume Now"));
      resume.addEventListener("click", function () {
        prefs.muteUntil.listening = 0; prefs.muteUntil.speaking = 0;
        savePrefs(prefs); refreshMute();
      });
      muteBanner.appendChild(resume);
    }

    function updateCount() {
      var on = METHODS.filter(function (m) { return Boolean(prefs.enabled[m.id]); }).length;
      countNote.textContent = toEnDigits(t("المفعّل حالياً: ", "Enabled: ") + on + " / " + METHODS.length);
    }

    function renderSkillGrid() {
      while (skillGrid.firstChild) skillGrid.removeChild(skillGrid.firstChild);
      SKILLS.forEach(function (sk) {
        var skMethods = METHODS.filter(function (m) { return m.skill === sk.id; });
        var onCount = skMethods.filter(function (m) { return Boolean(prefs.enabled[m.id]); }).length;
        var allOn = onCount === skMethods.length;
        var allOff = onCount === 0;

        var card = el("div", { class: "b2-skill-card" + (sk.id === activeSkill ? " is-selected" : "") + (allOff ? " is-off" : "") });
        var openBtn = el("button", { type: "button", class: "b2-skill-open" });
        openBtn.appendChild(el("span", { class: "b2-skill-title" }, isEn() ? sk.en : sk.ar));
        openBtn.appendChild(el("span", { class: "b2-skill-cnt p-ltr-num" }, onCount + " / " + skMethods.length));
        openBtn.addEventListener("click", function () { activeSkill = sk.id; renderSkillGrid(); renderList(); });

        var catToggle = el("button", {
          type: "button",
          class: "b2-cat-toggle" + (allOn ? " is-on" : (allOff ? " is-off" : " is-partial")),
          "aria-pressed": allOff ? "false" : "true"
        }, allOn ? t("مفعّلة كاملة", "All On") : (allOff ? t("موقفة كاملة", "All Off") : t("جزئي", "Partial")));

        catToggle.addEventListener("click", function () {
          var turnOn = allOff || !allOn;
          if (!turnOn) {
            var outsideOn = METHODS.filter(function (m) { return m.skill !== sk.id && Boolean(prefs.enabled[m.id]); }).length;
            if (outsideOn === 0) {
              showWarn(t("لا يمكن إيقاف جميع المهارات الأربع معاً.", "Keep at least one skill enabled."));
              return;
            }
          }
          skMethods.forEach(function (m) { prefs.enabled[m.id] = turnOn; });
          savePrefs(prefs); renderSkillGrid(); renderList();
        });

        card.appendChild(openBtn);
        card.appendChild(catToggle);
        skillGrid.appendChild(card);
      });
    }

    function renderList() {
      while (listWrap.firstChild) listWrap.removeChild(listWrap.firstChild);
      METHODS.filter(function (m) { return m.skill === activeSkill; }).forEach(function (m, idx) {
        var card = el("div", { class: "b2-method-card" + (prefs.enabled[m.id] ? " is-on" : "") });
        var top = el("div", { class: "b2-method-top" });
        var info = el("div", { class: "b2-method-info" });
        info.appendChild(el("span", { class: "b2-method-num p-ltr-num" }, String(idx + 1)));
        info.appendChild(el("span", { class: "b2-method-name" }, isEn() ? m.nameEn : m.nameAr));

        var acts = el("div", { class: "b2-method-actions" });
        var help = el("button", { type: "button", class: "secondary icon-only b2-mini-icon", title: t("شرح الطريقة", "Method info"), "aria-label": t("شرح الطريقة", "Method info") });
        help.appendChild(icon("help", 16));
        var tog = el("button", {
          type: "button",
          class: "b2-toggle" + (prefs.enabled[m.id] ? " is-on" : ""),
          "aria-pressed": prefs.enabled[m.id] ? "true" : "false"
        }, prefs.enabled[m.id] ? t("مفعّل", "On") : t("موقف", "Off"));
        var exp = el("div", { class: "b2-method-explain", hidden: "hidden" });
        exp.appendChild(buildExplain(m));

        help.addEventListener("click", function () { exp.hidden = !exp.hidden; });
        tog.addEventListener("click", function () {
          var cur = Boolean(prefs.enabled[m.id]);
          var totalOn = METHODS.filter(function (x) { return Boolean(prefs.enabled[x.id]); }).length;
          if (cur && totalOn <= 1) {
            showWarn(t("لا يمكن إيقاف آخر طريقة متبقية.", "At least one method must remain enabled."));
            return;
          }
          prefs.enabled[m.id] = !cur;
          savePrefs(prefs); renderSkillGrid(); renderList();
        });

        acts.appendChild(help); acts.appendChild(tog);
        top.appendChild(info); top.appendChild(acts);
        card.appendChild(top); card.appendChild(exp);
        listWrap.appendChild(card);
      });
      updateCount();
    }

    Object.keys(PRESETS).forEach(function (pk) {
      var p = PRESETS[pk];
      var b = el("button", { type: "button", class: "secondary b2-preset-btn" }, isEn() ? p.en : p.ar);
      b.addEventListener("click", function () {
        if (p.disableSkills) {
          METHODS.forEach(function (m) { prefs.enabled[m.id] = p.disableSkills.indexOf(m.skill) === -1; });
        } else if (p.ids) {
          METHODS.forEach(function (m) { prefs.enabled[m.id] = p.ids.indexOf(m.id) !== -1; });
        }
        savePrefs(prefs); renderSkillGrid(); renderList();
      });
      presetRow.appendChild(b);
    });

    modal.body.appendChild(warnEl);
    modal.body.appendChild(muteBanner);
    modal.body.appendChild(presetWrap);
    modal.body.appendChild(skillHead);
    modal.body.appendChild(skillGrid);
    modal.body.appendChild(countNote);
    modal.body.appendChild(listWrap);
    refreshMute(); renderSkillGrid(); renderList();
  }

  function buildCountPicker(wordLen, onChange) {
    var wrap = el("div", { class: "b2-count-picker" });
    wrap.appendChild(el("div", { class: "b2-subhead" }, t("عدد أسئلة الجلسة:", "Number of questions:")));
    var row = el("div", { class: "b2-count-pills", dir: "ltr" });
    var cur = getSavedCountPref();
    var choices = [
      { v: 5, label: "5" }, { v: 10, label: "10" },
      { v: 15, label: "15" }, { v: 20, label: "20" },
      { v: "all", label: t("الكل", "All") + " (" + wordLen + ")" }
    ];
    var customInput = makeNumInput({
      min: "1", max: "200",
      placeholder: t("مخصّص", "Custom"),
      value: (cur !== "all" && [5, 10, 15, 20].indexOf(cur) === -1) ? String(cur) : ""
    });

    function syncActive() {
      Array.prototype.slice.call(row.querySelectorAll("button")).forEach(function (b) {
        var bv = b.dataset.val === "all" ? "all" : parseInt(b.dataset.val, 10);
        b.classList.toggle("is-active", bv === cur);
      });
    }
    choices.forEach(function (ch) {
      var b = el("button", { type: "button", class: "secondary b2-count-pill p-ltr-num", "data-val": String(ch.v) }, ch.label);
      b.addEventListener("click", function () {
        cur = ch.v; customInput.value = ""; saveCountPref(cur); syncActive();
        if (onChange) onChange(cur);
      });
      row.appendChild(b);
    });
    customInput.addEventListener("input", function () {
      var v = parseInt(toEnDigits(customInput.value), 10);
      if (v >= 1 && v <= 200) {
        cur = v; saveCountPref(cur); syncActive();
        if (onChange) onChange(cur);
      }
    });
    syncActive();
    row.appendChild(customInput);
    wrap.appendChild(row);
    return { el: wrap, getCount: function () { return resolveCount(cur, wordLen); } };
  }

  function openCountLaunchModal(words, title, useSmartShuffle) {
    var list = (words && words.length) ? words : getLessonWords();
    if (!list || !list.length) return;
    var modal = createModal("b2CountModal", title || t("اختر عدد أسئلة الدرس", "Choose Quiz Length"));
    modal.body.appendChild(el("div", { class: "b2-count-note p-ltr-num" }, t("عدد كلمات الجلسة المتاحة: ", "Available words: ") + list.length));
    var picker = buildCountPicker(list.length, null);
    var goBtn = el("button", { type: "button", class: "b2-primary-btn b2-next-btn" }, t("ابدأ الجلسة الآن", "Start Session"));
    goBtn.addEventListener("click", function () {
      var n = picker.getCount();
      modal.close();
      startSession({
        mode: "practice",
        title: title || t("تدريب الدرس", "Lesson Practice"),
        words: useSmartShuffle ? smartShuffleWords(list) : list,
        smartOrder: Boolean(useSmartShuffle),
        allPool: getLevelPool(),
        count: n
      });
    });
    modal.body.appendChild(picker.el);
    modal.body.appendChild(goBtn);
  }

  function openWordPicker() {
    var words = getLessonWords();
    if (!words.length) return;
    var key = lessonKey();
    var chosenSet = new Set(selectedByLesson[key] || []);
    var st = window.VocabB2 && window.VocabB2.getState ? window.VocabB2.getState() : { ratings: {} };
    var modal = createModal("b2PickerModal", t("تحديد كلمات معيّنة", "Select Specific Words"));

    var bar = el("div", { class: "b2-picker-bar" });
    var allBtn = el("button", { type: "button", class: "secondary b2-mini-btn" }, t("تحديد الكل", "Select All"));
    var clrBtn = el("button", { type: "button", class: "secondary b2-mini-btn" }, t("مسح التحديد", "Clear"));
    var hardBtn = el("button", { type: "button", class: "secondary b2-mini-btn" }, t("الصعبة/الجديدة فقط", "Hard / New"));
    bar.appendChild(allBtn); bar.appendChild(clrBtn); bar.appendChild(hardBtn);

    var grid = el("div", { class: "b2-picker-grid" });
    var items = [];
    function sync() { selectedByLesson[key] = Array.from(chosenSet); }

    words.forEach(function (w) {
      var wid = Q.ensureId(w);
      var lbl = el("label", { class: "b2-pick-item" });
      var cb = el("input", { type: "checkbox" });
      cb.checked = chosenSet.has(wid);
      cb.addEventListener("change", function () {
        if (cb.checked) chosenSet.add(wid); else chosenSet.delete(wid);
        sync();
      });
      var rating = (st && st.ratings && st.ratings[wid]) || "";
      lbl.appendChild(cb);
      lbl.appendChild(el("span", { class: "b2-rating-dot r-" + (rating || "none") }));
      lbl.appendChild(el("span", { class: "b2-pick-en" }, w.en));
      lbl.appendChild(el("span", { class: "b2-pick-ar" }, w.ar));
      lbl.appendChild(buildTagBadge(w));
      grid.appendChild(lbl);
      items.push({ wid: wid, cb: cb, rating: rating });
    });

    allBtn.addEventListener("click", function () { items.forEach(function (x) { x.cb.checked = true; chosenSet.add(x.wid); }); sync(); });
    clrBtn.addEventListener("click", function () { items.forEach(function (x) { x.cb.checked = false; chosenSet.delete(x.wid); }); sync(); });
    hardBtn.addEventListener("click", function () {
      chosenSet.clear();
      items.forEach(function (x) { var ok = x.rating !== "green"; x.cb.checked = ok; if (ok) chosenSet.add(x.wid); });
      sync();
    });

    var picker = buildCountPicker(words.length, null);
    var foot = el("div", { class: "b2-picker-foot" });
    var qBtn = el("button", { type: "button", class: "b2-primary-btn" }, t("اختبر المحددة الآن", "Quiz Selected"));
    var aBtn = el("button", { type: "button", class: "secondary" }, t("استماع تلقائي", "Smart Audio"));
    qBtn.addEventListener("click", function () {
      var pick = words.filter(function (w) { return chosenSet.has(Q.ensureId(w)); });
      var use = pick.length ? pick : words;
      var cnt = resolveCount(getSavedCountPref(), use.length);
      modal.close();
      startSession({
        mode: "practice",
        title: pick.length ? t("جلسة الكلمات المحددة", "Selected Words Quiz") : t("جلسة الدرس", "Lesson Quiz"),
        words: use, allPool: getLevelPool(), count: cnt
      });
    });
    aBtn.addEventListener("click", function () {
      var pick = words.filter(function (w) { return chosenSet.has(Q.ensureId(w)); });
      modal.close();
      openSmartReview(pick.length ? pick : words);
    });
    foot.appendChild(qBtn); foot.appendChild(aBtn);

    modal.body.appendChild(bar);
    modal.body.appendChild(grid);
    modal.body.appendChild(picker.el);
    modal.body.appendChild(foot);
  }

  /* 3) وضع الاستماع التلقائي والتكرار — متزامن مع السرعة العالمية المحفوظة */
  function openSmartReview(overrideWords) {
    var deck = [];
    if (overrideWords && overrideWords.length) {
      deck = overrideWords.slice();
    } else {
      var pool = getLevelPool();
      var hard = pool.filter(function (w) {
        var s = getWordStat(w);
        return s.bad > 0 || s.rating === "red";
      });
      deck = hard.length ? hard : getLessonWords();
    }
    if (!deck.length) return;

    var modal = createModal("b2SmartAudioModal", t("الاستماع التلقائي والتكرار", "Smart Auto Audio"));
    var idx = 0, curRep = 0, playing = false, includeAr = true;
    var speed = getGlobalSpeed();
    var repeatCount = getSavedRepeatPref();
    var sleepMode = "after_repeats";
    smartStop = false;

    var card = el("div", { class: "b2-smart-card" });
    var tagHolder = el("div");
    var enTxt = el("div", { class: "b2-smart-en", dir: "ltr" }, deck[0].en);
    var phTxt = el("div", { class: "b2-smart-ph", dir: "ltr" }, deck[0].phonetic || "");
    var arTxt = el("div", { class: "b2-smart-ar" }, deck[0].ar);
    var statHolder = el("div", { style: "width:100%" });
    card.appendChild(tagHolder); card.appendChild(enTxt); card.appendChild(phTxt); card.appendChild(arTxt); card.appendChild(statHolder);

    var ctxHolder = el("div", { style: "width:100%" });
    function paintCtxAndMeta() {
      while (tagHolder.firstChild) tagHolder.removeChild(tagHolder.firstChild);
      tagHolder.appendChild(buildTagBadge(deck[idx]));
      while (statHolder.firstChild) statHolder.removeChild(statHolder.firstChild);
      statHolder.appendChild(buildMasteryLine(deck[idx]));
      while (ctxHolder.firstChild) ctxHolder.removeChild(ctxHolder.firstChild);
      ctxHolder.appendChild(buildWordContextBox(deck[idx], false));
    }

    var quietStatus = el("div", { class: "b2-smart-quiet-status p-ltr-num", dir: "ltr" });

    var ctrls = el("div", { class: "b2-smart-controls" });
    var prevBtn = el("button", { type: "button", class: "secondary icon-only", "aria-label": t("السابق", "Previous") });
    prevBtn.appendChild(icon("prev", 20));
    var playBtn = el("button", { type: "button", class: "b2-primary-btn b2-play-big" });
    var nextBtn = el("button", { type: "button", class: "secondary icon-only", "aria-label": t("التالي", "Next") });
    nextBtn.appendChild(icon("next", 20));
    ctrls.appendChild(prevBtn); ctrls.appendChild(playBtn); ctrls.appendChild(nextBtn);

    var optsRow = el("div", { class: "b2-smart-opts" });
    var repeatOneBtn = el("button", { type: "button", class: "secondary b2-mini-btn p-repeat-word-btn" }, t("أعد الكلمة فقط", "Repeat word"));
    var speedBtn = el("button", { type: "button", class: "secondary b2-mini-btn" });
    paintSpeedBtn(speedBtn, speed);
    var arBtn = el("button", { type: "button", class: "secondary b2-mini-btn" }, t("المعنى العربي: مفعّل", "Arabic Audio: On"));
    optsRow.appendChild(repeatOneBtn); optsRow.appendChild(speedBtn); optsRow.appendChild(arBtn);

    var repBox = el("div", { class: "b2-count-picker" });
    repBox.appendChild(el("div", { class: "b2-subhead" }, t("عدد مرات تكرار كل كلمة:", "Repeats per word:")));
    var repRow = el("div", { class: "b2-count-pills", dir: "ltr" });
    var repInput = makeNumInput({
      min: "1", max: "500",
      placeholder: t("مخصّص", "Custom"),
      value: [1, 2, 3, 5, 10].indexOf(repeatCount) === -1 ? String(repeatCount) : ""
    });

    function paintQuiet(extra) {
      var sleepLabel = sleepMode === "after_repeats"
        ? t("يغلق بعد الانتهاء", "stops after repeats")
        : (sleepMode === "off" ? t("بدون إغلاق", "no timer") : (sleepMode + " min"));
      var repText = curRep > 0 ? ("Repeat " + curRep + "/" + repeatCount) : ("x" + repeatCount);
      quietStatus.textContent = toEnDigits((extra ? (extra + " — ") : "") + (idx + 1) + " / " + deck.length + "  •  " + repText + "  •  " + sleepLabel);
    }

    function syncRepPills() {
      Array.prototype.slice.call(repRow.querySelectorAll("button")).forEach(function (b) {
        b.classList.toggle("is-active", parseInt(b.dataset.rep, 10) === repeatCount);
      });
      paintQuiet();
    }

    [1, 2, 3, 5, 10].forEach(function (n) {
      var b = el("button", { type: "button", class: "secondary b2-count-pill p-ltr-num", "data-rep": String(n) }, n + "x");
      b.addEventListener("click", function () {
        repeatCount = n; repInput.value = ""; saveRepeatPref(n); syncRepPills();
      });
      repRow.appendChild(b);
    });
    repInput.addEventListener("input", function () {
      var v = parseInt(toEnDigits(repInput.value), 10);
      if (v >= 1 && v <= 500) { repeatCount = v; saveRepeatPref(v); syncRepPills(); }
    });
    repRow.appendChild(repInput);
    repBox.appendChild(repRow);

    var sleepBox = el("div", { class: "b2-count-picker" });
    sleepBox.appendChild(el("div", { class: "b2-subhead" }, t("مؤقت الإغلاق:", "Sleep timer:")));
    var sleepRow = el("div", { class: "b2-count-pills", dir: "ltr" });
    var sleepChoices = [
      { id: "off", label: t("بدون إغلاق", "Off") },
      { id: "after_repeats", label: t("بعد انتهاء التكرار", "After repeats") },
      { id: "5", label: t("5 دقائق", "5 min") },
      { id: "15", label: t("15 دقيقة", "15 min") },
      { id: "30", label: t("30 دقيقة", "30 min") }
    ];

    function armSleepTimer() {
      if (smartSleepTimer) { clearTimeout(smartSleepTimer); smartSleepTimer = null; }
      if (!playing) return;
      if (sleepMode === "5" || sleepMode === "15" || sleepMode === "30") {
        smartSleepTimer = setTimeout(function () {
          stopPlayback(t("انتهى مؤقت الإغلاق", "Sleep timer finished"));
        }, parseInt(sleepMode, 10) * 60000);
      }
    }

    function syncSleepPills() {
      Array.prototype.slice.call(sleepRow.querySelectorAll("button")).forEach(function (b) {
        b.classList.toggle("is-active", b.dataset.sl === sleepMode);
      });
      paintQuiet();
    }

    sleepChoices.forEach(function (sc) {
      var b = el("button", { type: "button", class: "secondary b2-count-pill", "data-sl": sc.id }, sc.label);
      b.addEventListener("click", function () { sleepMode = sc.id; syncSleepPills(); armSleepTimer(); });
      sleepRow.appendChild(b);
    });
    sleepBox.appendChild(sleepRow);

    function showCard() {
      var w = deck[idx];
      enTxt.textContent = w.en; phTxt.textContent = w.phonetic || ""; arTxt.textContent = w.ar;
      paintCtxAndMeta(); paintQuiet();
    }

    function setPlayUi(on) {
      playing = on;
      while (playBtn.firstChild) playBtn.removeChild(playBtn.firstChild);
      playBtn.appendChild(icon(on ? "pause" : "play", 20));
      playBtn.appendChild(el("span", null, on ? t("إيقاف مؤقت", "Pause") : t("تشغيل", "Play")));
    }

    function stopPlayback(note) {
      smartRunId += 1;
      setPlayUi(false);
      curRep = 0;
      if (smartTimer) { clearTimeout(smartTimer); smartTimer = null; }
      if (smartSleepTimer) { clearTimeout(smartSleepTimer); smartSleepTimer = null; }
      try { if ("speechSynthesis" in window) window.speechSynthesis.cancel(); } catch (e) {}
      paintQuiet(note);
    }

    function wait(ms, runId) {
      return new Promise(function (res) {
        smartTimer = setTimeout(function () { res(runId === smartRunId && playing && !smartStop); }, ms);
      });
    }

    function playDeckFromCurrent(runId, startRepNum) {
      if (runId !== smartRunId || !playing || smartStop) return;
      var w = deck[idx];
      showCard();

      var chain = Promise.resolve(true);
      var targetReps = repeatCount;
      var firstRep = Math.max(1, Math.min(targetReps, startRepNum || 1));
      for (var r = firstRep; r <= targetReps; r++) {
        (function (repNum) {
          chain = chain.then(function (ok) {
            if (!ok || runId !== smartRunId || !playing || smartStop) return false;
            curRep = repNum;
            paintQuiet();
            return speakNow(w.en, speed).then(function () { return wait(repNum < targetReps ? 450 : 500, runId); });
          });
        })(r);
      }

      chain.then(function (ok) {
        if (!ok || runId !== smartRunId || !playing || smartStop) return false;
        if (includeAr && w.ar) {
          return speakNow(w.ar, 1.0, "ar-SA").then(function () { return wait(700, runId); });
        }
        return wait(550, runId);
      }).then(function (ok) {
        if (!ok || runId !== smartRunId || !playing || smartStop) return;
        if (idx === deck.length - 1 && sleepMode === "after_repeats") {
          stopPlayback(t("اكتملت التكرارات — أُغلق تلقائياً", "Repeats complete — stopped"));
          return;
        }
        idx = (idx + 1) % deck.length; curRep = 0;
        playDeckFromCurrent(runId, 1);
      });
    }

    setPlayUi(false);
    paintCtxAndMeta();
    syncRepPills();
    syncSleepPills();

    enTxt.addEventListener("click", function (ev) {
      ev.stopPropagation();
      enTxt.classList.add("p-speaking-flash");
      setTimeout(function () { enTxt.classList.remove("p-speaking-flash"); }, 650);
      speakNow(deck[idx].en, speed);
    });

    repeatOneBtn.addEventListener("click", function () {
      var savedRep = Math.max(1, curRep || 1);
      enTxt.classList.add("p-speaking-flash");
      setTimeout(function () { enTxt.classList.remove("p-speaking-flash"); }, 650);
      if (playing) {
        smartRunId += 1;
        var myId = smartRunId;
        speakNow(deck[idx].en, speed).then(function () {
          if (myId === smartRunId && playing && !smartStop) playDeckFromCurrent(myId, savedRep);
        });
      } else {
        speakNow(deck[idx].en, speed);
      }
    });

    playBtn.addEventListener("click", function () {
      if (playing) stopPlayback();
      else { smartStop = false; smartRunId += 1; setPlayUi(true); armSleepTimer(); playDeckFromCurrent(smartRunId, 1); }
    });
    prevBtn.addEventListener("click", function () {
      idx = (idx - 1 + deck.length) % deck.length; curRep = 0; showCard();
      if (playing) { smartRunId += 1; playDeckFromCurrent(smartRunId, 1); }
    });
    nextBtn.addEventListener("click", function () {
      idx = (idx + 1) % deck.length; curRep = 0; showCard();
      if (playing) { smartRunId += 1; playDeckFromCurrent(smartRunId, 1); }
    });
    speedBtn.addEventListener("click", function () {
      speed = nextSpeedStep(speed);
      saveGlobalSpeed(speed);
      paintSpeedBtn(speedBtn, speed);
    });
    arBtn.addEventListener("click", function () {
      includeAr = !includeAr;
      arBtn.textContent = includeAr ? t("المعنى العربي: مفعّل", "Arabic Audio: On") : t("المعنى العربي: موقوف", "Arabic Audio: Off");
    });

    modal.body.appendChild(card);
    modal.body.appendChild(quietStatus);
    modal.body.appendChild(ctxHolder);
    modal.body.appendChild(ctrls);
    modal.body.appendChild(optsRow);
    modal.body.appendChild(repBox);
    modal.body.appendChild(sleepBox);
  }

  /* ============================================================
     4) المراجعة الصامتة المخصّصة قبل النوم (OLED موحّد + خيار تبديل فاتح/ليلي)
     ============================================================ */
  function openQuietReview(overrideWords) {
    var prev = document.getElementById("pQuietOverlay");
    if (prev) prev.remove();
    stopAll();
    quietStop = false;

    var cfg = loadQuietCfg();
    var overlay = el("div", {
      id: "pQuietOverlay",
      class: "p-quiet-overlay" + (cfg.lightMode ? " is-quiet-light" : ""),
      role: "dialog",
      "aria-modal": "true"
    });
    var head = el("div", { class: "p-quiet-head" });
    head.appendChild(el("div", { class: "p-quiet-title" }, t("المراجعة الصامتة قبل النوم", "Quiet Bedtime Review")));

    var headActs = el("div", { class: "p-quiet-head-acts" });
    var themeBtn = el("button", { type: "button", class: "secondary" }, cfg.lightMode ? t("وضع ليلي", "Dark") : t("وضع فاتح", "Light"));
    themeBtn.addEventListener("click", function () {
      cfg.lightMode = !cfg.lightMode;
      saveQuietCfg(cfg);
      overlay.classList.toggle("is-quiet-light", cfg.lightMode);
      themeBtn.textContent = cfg.lightMode ? t("وضع ليلي", "Dark") : t("وضع فاتح", "Light");
    });
    var closeBtn = el("button", { type: "button", class: "secondary p-quiet-close", "aria-label": t("إغلاق", "Close") }, t("إغلاق", "Close"));
    headActs.appendChild(themeBtn);
    headActs.appendChild(closeBtn);
    head.appendChild(headActs);

    var shell = el("div", { class: "p-quiet-shell" });
    overlay.appendChild(head);
    overlay.appendChild(shell);
    document.body.appendChild(overlay);
    document.body.classList.add("b2-modal-open");

    function close() {
      quietStop = true;
      quietRunId += 1;
      if (quietTimer) { clearTimeout(quietTimer); quietTimer = null; }
      try { if ("speechSynthesis" in window) window.speechSynthesis.cancel(); } catch (e) {}
      overlay.remove();
      if (!document.querySelector(".b2-overlay") && !document.querySelector(".p-quiet-overlay")) {
        document.body.classList.remove("b2-modal-open");
      }
      if (window.VocabUI && window.VocabUI.refreshLessonBar) window.VocabUI.refreshLessonBar();
    }
    closeBtn.addEventListener("click", close);

    function resolveDeck() {
      var lessonW = getLessonWords();
      var base = (overrideWords && overrideWords.length) ? overrideWords : getAllAvailableWords();
      if (cfg.source === "lesson" && lessonW.length) base = lessonW;
      var filtered = base;
      if (cfg.source === "hard") {
        var hard = base.filter(function (w) {
          var s = getWordStat(w);
          return s.bad > 0 || s.rating === "red" || s.rating === "yellow";
        });
        filtered = hard.length ? hard : base;
      }
      var n = cfg.count === "all" ? filtered.length : Math.min(filtered.length, Math.max(1, parseInt(toEnDigits(cfg.count), 10) || 5));
      return filtered.slice(0, n);
    }

    function renderSetup() {
      while (shell.firstChild) shell.removeChild(shell.firstChild);
      var box = el("div", { class: "p-quiet-setup" });

      var srcBox = el("div", { class: "b2-count-picker" });
      srcBox.appendChild(el("div", { class: "b2-subhead" }, t("الكلمات المعروضة:", "Words to review:")));
      var srcRow = el("div", { class: "b2-count-pills" });
      var sources = [
        { id: "hard", label: t("الأخطاء والصعبة فقط", "Hard / Mistakes") },
        { id: "all", label: t("كل الكلمات المتاحة", "All words") }
      ];
      if (getLessonWords().length > 0) sources.push({ id: "lesson", label: t("الدرس الحالي", "Current lesson") });
      function syncSrc() {
        Array.prototype.slice.call(srcRow.querySelectorAll("button")).forEach(function (b) {
          b.classList.toggle("is-active", b.dataset.src === cfg.source);
        });
      }
      sources.forEach(function (sc) {
        var b = el("button", { type: "button", class: "secondary b2-count-pill", "data-src": sc.id }, sc.label);
        b.addEventListener("click", function () { cfg.source = sc.id; saveQuietCfg(cfg); syncSrc(); });
        srcRow.appendChild(b);
      });
      syncSrc();
      srcBox.appendChild(srcRow);

      var cntBox = el("div", { class: "b2-count-picker" });
      cntBox.appendChild(el("div", { class: "b2-subhead" }, t("عدد الكلمات:", "Word count:")));
      var cntRow = el("div", { class: "b2-count-pills", dir: "ltr" });
      var cntInp = makeNumInput({
        min: "1", max: "500",
        placeholder: t("مخصّص", "Custom"),
        value: (cfg.count !== "all" && [5, 10, 15].indexOf(Number(cfg.count)) === -1) ? String(cfg.count) : ""
      });
      function syncCnt() {
        Array.prototype.slice.call(cntRow.querySelectorAll("button")).forEach(function (b) {
          var v = b.dataset.cnt === "all" ? "all" : parseInt(b.dataset.cnt, 10);
          b.classList.toggle("is-active", v === cfg.count);
        });
      }
      [{ v: 5, l: "5" }, { v: 10, l: "10" }, { v: 15, l: "15" }, { v: "all", l: t("الكل", "All") }].forEach(function (ch) {
        var b = el("button", { type: "button", class: "secondary b2-count-pill p-ltr-num", "data-cnt": String(ch.v) }, ch.l);
        b.addEventListener("click", function () { cfg.count = ch.v; cntInp.value = ""; saveQuietCfg(cfg); syncCnt(); });
        cntRow.appendChild(b);
      });
      cntInp.addEventListener("input", function () {
        var v = parseInt(toEnDigits(cntInp.value), 10);
        if (v >= 1 && v <= 500) { cfg.count = v; saveQuietCfg(cfg); syncCnt(); }
      });
      syncCnt();
      cntRow.appendChild(cntInp);
      cntBox.appendChild(cntRow);

      var repBox = el("div", { class: "b2-count-picker" });
      repBox.appendChild(el("div", { class: "b2-subhead" }, t("عدد مرات تكرار كل كلمة:", "Repeats per word:")));
      var repRow = el("div", { class: "b2-count-pills", dir: "ltr" });
      var repInp = makeNumInput({
        min: "1", max: "500",
        placeholder: t("مخصّص", "Custom"),
        value: [1, 2, 3, 5, 10].indexOf(Number(cfg.repeats)) === -1 ? String(cfg.repeats) : ""
      });
      function syncRep() {
        Array.prototype.slice.call(repRow.querySelectorAll("button")).forEach(function (b) {
          b.classList.toggle("is-active", parseInt(b.dataset.rep, 10) === Number(cfg.repeats));
        });
      }
      [1, 2, 3, 5, 10].forEach(function (n) {
        var b = el("button", { type: "button", class: "secondary b2-count-pill p-ltr-num", "data-rep": String(n) }, n + "x");
        b.addEventListener("click", function () { cfg.repeats = n; repInp.value = ""; saveQuietCfg(cfg); syncRep(); });
        repRow.appendChild(b);
      });
      repInp.addEventListener("input", function () {
        var v = parseInt(toEnDigits(repInp.value), 10);
        if (v >= 1 && v <= 500) { cfg.repeats = v; saveQuietCfg(cfg); syncRep(); }
      });
      syncRep();
      repRow.appendChild(repInp);
      repBox.appendChild(repRow);

      var optRow = el("div", { class: "b2-smart-opts" });
      var spdBtn = el("button", { type: "button", class: "secondary b2-mini-btn" });
      paintSpeedBtn(spdBtn, cfg.speed);
      spdBtn.addEventListener("click", function () {
        cfg.speed = nextSpeedStep(cfg.speed);
        saveQuietCfg(cfg);
        saveGlobalSpeed(cfg.speed);
        paintSpeedBtn(spdBtn, cfg.speed);
      });
      var arBtn = el("button", { type: "button", class: "secondary b2-mini-btn" }, cfg.includeAr ? t("الصوت العربي: مفعّل", "Arabic Audio: On") : t("الصوت العربي: موقوف", "Arabic Audio: Off"));
      arBtn.addEventListener("click", function () {
        cfg.includeAr = !cfg.includeAr;
        saveQuietCfg(cfg);
        arBtn.textContent = cfg.includeAr ? t("الصوت العربي: مفعّل", "Arabic Audio: On") : t("الصوت العربي: موقوف", "Arabic Audio: Off");
      });
      optRow.appendChild(spdBtn); optRow.appendChild(arBtn);

      var startBtn = el("button", { type: "button", class: "b2-primary-btn b2-next-btn" }, t("بدء المراجعة الصامتة", "Start Quiet Review"));
      startBtn.addEventListener("click", function () {
        var deck = resolveDeck();
        if (!deck.length) {
          if (window.VocabUI && window.VocabUI.showToast) window.VocabUI.showToast(t("لا توجد كلمات متاحة حالياً", "No words available right now"));
          return;
        }
        renderPlayer(deck);
      });

      box.appendChild(srcBox);
      box.appendChild(cntBox);
      box.appendChild(repBox);
      box.appendChild(optRow);
      box.appendChild(startBtn);
      shell.appendChild(box);
    }

    function renderPlayer(deck) {
      while (shell.firstChild) shell.removeChild(shell.firstChild);
      var idx = 0, curRep = 0, autoOn = false;

      var meta = el("div", { class: "p-quiet-meta", dir: "ltr" });
      var card = el("div", { class: "p-quiet-card" });
      var enEl = el("div", { class: "p-quiet-en", dir: "ltr" });
      var phEl = el("div", { class: "p-quiet-ph", dir: "ltr" });
      var arEl = el("div", { class: "p-quiet-ar" });
      var statEl = el("div", { style: "width:100%" });
      card.appendChild(meta); card.appendChild(enEl); card.appendChild(phEl); card.appendChild(arEl); card.appendChild(statEl);

      var ctxWrap = el("div", { style: "width:100%" });

      var ctrls = el("div", { class: "p-quiet-controls" });
      var prevB = el("button", { type: "button", class: "p-quiet-prev" }, t("السابق", "Prev"));
      var playB = el("button", { type: "button", class: "b2-primary-btn" }, t("تشغيل تلقائي", "Auto Play"));
      var repOneB = el("button", { type: "button", class: "p-repeat-word-btn" }, t("أعد الكلمة فقط", "Repeat word"));
      var nextB = el("button", { type: "button", class: "p-quiet-next" }, t("التالي", "Next"));
      var backSetupB = el("button", { type: "button" }, t("تغيير الإعدادات", "Options"));
      ctrls.appendChild(prevB); ctrls.appendChild(playB); ctrls.appendChild(repOneB); ctrls.appendChild(nextB); ctrls.appendChild(backSetupB);

      function paint() {
        var w = deck[idx];
        enEl.textContent = w.en || ""; phEl.textContent = w.phonetic || ""; arEl.textContent = w.ar || "";
        meta.textContent = toEnDigits((idx + 1) + " / " + deck.length + "  •  Repeat " + (curRep || 0) + "/" + cfg.repeats);
        while (statEl.firstChild) statEl.removeChild(statEl.firstChild);
        statEl.appendChild(buildMasteryLine(w));
        while (ctxWrap.firstChild) ctxWrap.removeChild(ctxWrap.firstChild);
        ctxWrap.appendChild(buildWordContextBox(w, false));
      }

      function pauseQuiet() {
        quietRunId += 1; autoOn = false;
        if (quietTimer) { clearTimeout(quietTimer); quietTimer = null; }
        try { if ("speechSynthesis" in window) window.speechSynthesis.cancel(); } catch (e) {}
        playB.textContent = t("تشغيل تلقائي", "Auto Play");
      }

      function waitQ(ms, rid) {
        return new Promise(function (res) {
          quietTimer = setTimeout(function () { res(rid === quietRunId && autoOn && !quietStop); }, ms);
        });
      }

      function runLoop(rid, startRep) {
        if (rid !== quietRunId || !autoOn || quietStop) return;
        var w = deck[idx];
        paint();
        var chain = Promise.resolve(true);
        for (var r = Math.max(1, startRep || 1); r <= cfg.repeats; r++) {
          (function (rn) {
            chain = chain.then(function (ok) {
              if (!ok || rid !== quietRunId || !autoOn || quietStop) return false;
              curRep = rn; paint();
              return speakNow(w.en, cfg.speed).then(function () { return waitQ(550, rid); });
            });
          })(r);
        }
        chain.then(function (ok) {
          if (!ok || rid !== quietRunId || !autoOn || quietStop) return false;
          if (cfg.includeAr && w.ar) return speakNow(w.ar, 1.0, "ar-SA").then(function () { return waitQ(850, rid); });
          return waitQ(650, rid);
        }).then(function (ok) {
          if (!ok || rid !== quietRunId || !autoOn || quietStop) return;
          if (idx >= deck.length - 1) {
            pauseQuiet();
            meta.textContent = toEnDigits(t("اكتملت المراجعة الصامتة", "Review complete") + "  •  " + deck.length + " / " + deck.length);
            return;
          }
          idx += 1; curRep = 0; runLoop(rid, 1);
        });
      }

      enEl.addEventListener("click", function (ev) { ev.stopPropagation(); speakNow(deck[idx].en, cfg.speed); });
      repOneB.addEventListener("click", function () {
        var keepRep = Math.max(1, curRep || 1);
        if (autoOn) {
          quietRunId += 1; var myId = quietRunId;
          speakNow(deck[idx].en, cfg.speed).then(function () {
            if (myId === quietRunId && autoOn && !quietStop) runLoop(myId, keepRep);
          });
        } else { speakNow(deck[idx].en, cfg.speed); }
      });
      playB.addEventListener("click", function () {
        if (autoOn) pauseQuiet();
        else { quietStop = false; autoOn = true; quietRunId += 1; playB.textContent = t("إيقاف مؤقت", "Pause"); runLoop(quietRunId, 1); }
      });
      prevB.addEventListener("click", function () { idx = (idx - 1 + deck.length) % deck.length; curRep = 0; paint(); if (autoOn) { quietRunId += 1; runLoop(quietRunId, 1); } });
      nextB.addEventListener("click", function () { idx = (idx + 1) % deck.length; curRep = 0; paint(); if (autoOn) { quietRunId += 1; runLoop(quietRunId, 1); } });
      backSetupB.addEventListener("click", function () { pauseQuiet(); renderSetup(); });

      paint();
      shell.appendChild(card);
      shell.appendChild(ctxWrap);
      shell.appendChild(ctrls);
    }

    renderSetup();
  }

  /* 5) تشغيل جلسة الأسئلة */
  function startSession(opts) {
    var words = (opts && opts.words) || [];
    if (!words.length) return;
    var pool = (opts.allPool && opts.allPool.length >= 4) ? opts.allPool : words;
    var count = Math.max(1, Number(opts.count) || resolveCount(getSavedCountPref(), words.length));
    var active = getActiveMethods();
    var orderedW = opts.smartOrder ? words.slice() : shuffle(words);
    var queue = [];
    for (var i = 0; i < count; i++) {
      queue.push({ word: orderedW[i % orderedW.length], method: active[i % active.length] });
    }
    session = {
      mode: opts.mode || "practice",
      title: opts.title || t("جلسة الأسئلة", "Quiz Session"),
      words: words,
      levelId: opts.levelId || null,
      lessonId: opts.lessonId || null,
      queue: queue, pool: pool, idx: 0, ok: 0, bad: 0, answered: false
    };
    var modal = createModal("b2QuizModal", session.title);
    renderQuestion(modal);
  }

  function renderQuestion(modal) {
    cleanupSpeaking(false);
    Q.cleanup();
    while (modal.body.firstChild) modal.body.removeChild(modal.body.firstChild);
    if (session.idx >= session.queue.length) { renderSummary(modal); return; }

    var item = session.queue[session.idx];
    var w = item.word, m = item.method;
    session.answered = false;

    var top = el("div", { class: "b2-q-top" });
    var prog = el("div", { class: "b2-q-prog" });
    prog.appendChild(el("span", { class: "b2-q-count p-ltr-num" }, (session.idx + 1) + " / " + session.queue.length));
    var sk = SKILLS.filter(function (s) { return s.id === m.skill; })[0];
    prog.appendChild(el("span", { class: "b2-skill-badge" }, (isEn() ? sk.en : sk.ar) + " • " + (isEn() ? m.nameEn : m.nameAr)));
    prog.appendChild(buildTagBadge(w));

    var topBtns = el("div", { class: "b2-q-top-btns" });
    var helpBtn = el("button", { type: "button", class: "secondary icon-only b2-mini-icon", title: t("شرح طريقة السؤال", "Explain method"), "aria-label": t("شرح طريقة السؤال", "Explain method") });
    helpBtn.appendChild(icon("help", 16));
    topBtns.appendChild(helpBtn);

    if (m.skill === "listening" || m.skill === "speaking") {
      var skipBtn = el("button", { type: "button", class: "secondary b2-skip-btn" },
        m.skill === "listening" ? t("ما أقدر أسمع الحين", "Can't listen now") : t("ما أقدر أتكلم الحين", "Can't speak now"));
      skipBtn.addEventListener("click", function () {
        var prefs = loadPrefs();
        prefs.muteUntil[m.skill] = Date.now() + TWO_HOURS_MS;
        savePrefs(prefs);
        var alt = getNonAudioMethods();
        item.method = alt[Math.floor(Math.random() * alt.length)];
        renderQuestion(modal);
      });
      topBtns.appendChild(skipBtn);
    }

    top.appendChild(prog); top.appendChild(topBtns);

    var explain = el("div", { class: "b2-q-explain", hidden: "hidden" });
    explain.appendChild(buildExplain(m));
    helpBtn.addEventListener("click", function () { explain.hidden = !explain.hidden; });

    var bar = el("div", { class: "b2-bar-track" });
    bar.appendChild(el("div", { class: "b2-bar-fill", style: "width:" + Math.round((session.idx / session.queue.length) * 100) + "%" }));

    var stage = el("div", { class: "b2-q-stage" });
    var feedback = el("div", { class: "b2-feedback", hidden: "hidden" });
    var masterySlot = el("div", { hidden: "hidden", style: "width:100%" });
    var wordCtx = (m.skill !== "speaking") ? buildWordContextBox(w, true) : null;
    var nextBtn = el("button", { type: "button", class: "b2-primary-btn b2-next-btn", hidden: "hidden" }, t("السؤال التالي", "Next Question"));
    nextBtn.addEventListener("click", function () { session.idx += 1; renderQuestion(modal); });

    var ctx = {
      stage: stage, word: w, method: m, pool: session.pool,
      speak: function (txt, rate) { return speakNow(txt, rate); },
      isDone: function () { return session.answered; },
      finish: function (isOk, msg) {
        if (session.answered) return;
        session.answered = true;
        cleanupSpeaking(true);
        Q.cleanup();
        if (isOk) session.ok += 1; else session.bad += 1;
        recordWordStat(Q.ensureId(w), isOk);
        if (window.VocabB2 && window.VocabB2.recordOutcome) {
          window.VocabB2.recordOutcome(w, isOk, m.skill);
        } else if (window.VocabMediaSlots && window.VocabMediaSlots.recordWordAttempt) {
          window.VocabMediaSlots.recordWordAttempt(Q.ensureId(w), m.skill, isOk);
        }
        feedback.hidden = false;
        feedback.className = "b2-feedback " + (isOk ? "is-ok" : "is-bad");
        feedback.textContent = (isOk ? t("إجابة صحيحة — ", "Correct — ") : t("إجابة خاطئة — ", "Incorrect — ")) + (msg || (w.en + " = " + w.ar));
        while (masterySlot.firstChild) masterySlot.removeChild(masterySlot.firstChild);
        masterySlot.appendChild(buildMasteryLine(w));
        masterySlot.hidden = false;
        if (wordCtx) wordCtx.hidden = false;
        nextBtn.hidden = false;
      }
    };

    if (m.skill === "speaking") renderSpeakingQuestion(ctx);
    else Q.render(ctx);

    modal.body.appendChild(top);
    modal.body.appendChild(explain);
    modal.body.appendChild(bar);
    modal.body.appendChild(stage);
    modal.body.appendChild(feedback);
    modal.body.appendChild(masterySlot);
    if (wordCtx) modal.body.appendChild(wordCtx);
    modal.body.appendChild(nextBtn);
  }

  function renderSummary(modal) {
    cleanupSpeaking(false);
    var total = session.queue.length;
    var pct = total ? Math.round((session.ok / total) * 100) : 0;
    var passed = pct >= 80;
    var box = el("div", { class: "b2-summary-card" });
    box.appendChild(el("div", { class: "b2-summary-score p-ltr-num " + (passed ? "is-ok" : "is-bad") }, session.ok + " / " + total + " (" + pct + "%)"));

    if (session.mode === "quick-test" && session.levelId && session.lessonId) {
      if (passed) {
        if (window.VocabB2 && window.VocabB2.completeLesson) window.VocabB2.completeLesson(session.levelId, session.lessonId);
        box.appendChild(el("div", { class: "b2-summary-msg is-ok" }, t("ممتاز! اجتزت الاختبار (80% فأعلى) وتم اعتماد الدرس كمكتمل.", "Passed (80%+)! Lesson marked complete.")));
      } else {
        box.appendChild(el("div", { class: "b2-summary-msg is-bad" }, t("تحتاج 80% فأعلى لاعتماد الدرس مباشرة.", "Need 80%+ to pass directly.")));
      }
    } else {
      box.appendChild(el("div", { class: "b2-summary-msg " + (passed ? "is-ok" : "") }, t("اكتملت الجلسة وتم تحديث تقدمك.", "Session complete! Progress updated.")));
    }

    var againPicker = buildCountPicker(session.words.length, null);
    box.appendChild(againPicker.el);

    var btns = el("div", { class: "b2-summary-btns" });
    var replay = el("button", { type: "button", class: "b2-primary-btn" }, t("جلسة جديدة بالعدد المختار", "New Session"));
    replay.addEventListener("click", function () {
      var ws = session.words, pool = session.pool, ttl = session.title;
      var cnt = againPicker.getCount();
      modal.close();
      startSession({ mode: "practice", title: ttl, words: ws, allPool: pool, count: cnt });
    });
    var done = el("button", { type: "button", class: "secondary" }, t("إغلاق", "Done"));
    done.addEventListener("click", function () { modal.close(); });
    btns.appendChild(replay); btns.appendChild(done);
    if (session.mode === "quick-test" && !passed && session.levelId && session.lessonId) {
      var openBtn = el("button", { type: "button", class: "secondary" }, t("خذ الدرس أولاً", "Open Lesson"));
      openBtn.addEventListener("click", function () {
        var lid = session.levelId, lsid = session.lessonId;
        modal.close();
        if (window.VocabB2 && window.VocabB2.openLesson) window.VocabB2.openLesson(lid, lsid);
      });
      btns.appendChild(openBtn);
    }
    box.appendChild(btns);
    modal.body.appendChild(box);
  }

  /* 6) اختبار تحديد المستوى التكيفي (18 سؤالاً بدون كشف الرمز أثناء الاختبار) */
  function getAccountKey() {
    try {
      var rawKeys = Object.keys(localStorage);
      for (var i = 0; i < rawKeys.length; i++) {
        var k = rawKeys[i];
        if (/auth|user|account|session/i.test(k)) {
          var val = localStorage.getItem(k);
          if (val && val.length < 300) {
            try {
              var parsed = JSON.parse(val);
              if (parsed && (parsed.email || parsed.username || parsed.uid || parsed.id)) {
                return String(parsed.email || parsed.username || parsed.uid || parsed.id).toLowerCase().replace(/[^a-z0-9@._-]/g, "");
              }
            } catch (e2) {}
          }
        }
      }
    } catch (e) {}
    return "guest";
  }

  function placementStorageKey() {
    return STORE_PLACEMENT_PREFIX + getAccountKey();
  }

  function savePlacementResult(lvl, score, total, skipped) {
    try {
      localStorage.setItem(placementStorageKey(), JSON.stringify({
        done: true, level: lvl, score: score || 0, total: total || 0,
        skipped: Boolean(skipped), at: Date.now()
      }));
    } catch (e) {}
  }

  function openPlacementTest(forceStart) {
    var modal = createModal("b2PlacementModal", t("اختبار تحديد المستوى (18 سؤالاً)", "Adaptive Placement Test (18)"));

    function renderIntro() {
      while (modal.body.firstChild) modal.body.removeChild(modal.body.firstChild);
      var card = el("div", { class: "b2-place-intro" });
      card.appendChild(el("div", { class: "b2-prompt-big" }, t("اكتشف مستواك الفعلي قبل البدء", "Find your starting level")));
      card.appendChild(el("p", { class: "b2-summary-msg" },
        t("18 سؤالاً تكيّفياً تبدأ بمستوى صعوبة متوسط وترتفع أو تقل تدريجياً حسب إجاباتك لتحديد أنسب نقطة بداية لك. تستغرق قرابة 3 دقائق فقط.",
          "18 adaptive questions starting at medium difficulty and adjusting up or down based on your answers. Takes ~3 minutes.")));
      var btns = el("div", { class: "b2-summary-btns" });
      var startBtn = el("button", { type: "button", class: "b2-primary-btn" }, t("ابدأ الاختبار الآن", "Start Test"));
      var skipBtn = el("button", { type: "button", class: "secondary" }, t("تخطّي والبدء من البداية", "Skip & Start Fresh"));
      startBtn.addEventListener("click", startRun);
      skipBtn.addEventListener("click", function () { savePlacementResult("A1", 0, 0, true); modal.close(); });
      btns.appendChild(startBtn); btns.appendChild(skipBtn);
      card.appendChild(btns);
      modal.body.appendChild(card);
    }

    function difficultyLabel(li) {
      if (li <= 1) return t("صعوبة: أساسية", "Difficulty: Basic");
      if (li <= 3) return t("صعوبة: متوسطة", "Difficulty: Medium");
      return t("صعوبة: متقدمة", "Difficulty: Advanced");
    }

    function startRun() {
      var TOTAL_Q = 18;
      var qIdx = 0, lvlIdx = 2, streakOk = 0, streakBad = 0, correctTotal = 0;
      var levelVisits = [], usedWords = {}, muteListen = false;

      function pickWord(li) {
        var bank = PLACEMENT_BANK[LEVEL_ORDER[li]] || PLACEMENT_BANK.B1;
        var avail = bank.filter(function (item) { return !usedWords[item.en]; });
        var source = avail.length ? avail : bank;
        var chosen = source[Math.floor(Math.random() * source.length)];
        usedWords[chosen.en] = true;
        return chosen;
      }

      function pickDistractors(li, correctItem, useAr) {
        var pool = [];
        [li, li - 1, li + 1].forEach(function (x) {
          if (x >= 0 && x < LEVEL_ORDER.length) pool = pool.concat(PLACEMENT_BANK[LEVEL_ORDER[x]] || []);
        });
        var others = shuffle(pool.filter(function (x) { return x.en !== correctItem.en; }));
        var out = [];
        for (var i = 0; i < others.length && out.length < 3; i++) {
          var v = useAr ? others[i].ar : others[i].en;
          if (out.indexOf(v) === -1 && v !== (useAr ? correctItem.ar : correctItem.en)) out.push(v);
        }
        return out;
      }

      function renderNext() {
        while (modal.body.firstChild) modal.body.removeChild(modal.body.firstChild);
        if (qIdx >= TOTAL_Q) {
          var recent = levelVisits.slice(-6);
          var avg = recent.length ? recent.reduce(function (a, b) { return a + b; }, 0) / recent.length : lvlIdx;
          var finalCode = LEVEL_ORDER[Math.max(0, Math.min(5, Math.round(avg)))];
          savePlacementResult(finalCode, correctTotal, TOTAL_Q, false);

          var doneCard = el("div", { class: "b2-summary-card" });
          doneCard.appendChild(el("div", { class: "b2-prompt-sub" }, t("المستوى المقترح لك", "Recommended Level")));
          doneCard.appendChild(el("div", { class: "b2-summary-score is-ok p-ltr-num" }, finalCode));
          doneCard.appendChild(el("div", { class: "b2-summary-msg" },
            toEnDigits(t("النتيجة: " + correctTotal + " / " + TOTAL_Q + ". يمكنك تغييره يدوياً أو إعادة الاختبار من الإعدادات في أي وقت.",
              "Score: " + correctTotal + " / " + TOTAL_Q + ". Retake anytime in Settings."))));
          var goBtn = el("button", { type: "button", class: "b2-primary-btn" }, t("الانتقال إلى " + finalCode, "Go to " + finalCode));
          goBtn.addEventListener("click", function () {
            modal.close();
            var allCards = Array.prototype.slice.call(document.querySelectorAll(".level-card"));
            var match = allCards.filter(function (c) { return (c.textContent || "").indexOf(finalCode) !== -1; })[0];
            if (match) match.click();
          });
          doneCard.appendChild(goBtn);
          modal.body.appendChild(doneCard);
          return;
        }

        var item = pickWord(lvlIdx);
        levelVisits.push(lvlIdx);
        var isListen = !muteListen && (qIdx === 4 || qIdx === 9 || qIdx === 13);
        var qKind = isListen ? "listen" : (qIdx % 3 === 1 ? "ctx" : (qIdx % 3 === 2 ? "ar2en" : "en2ar"));
        var answered = false;

        var top = el("div", { class: "b2-q-top" });
        top.appendChild(el("span", { class: "b2-q-count p-ltr-num" }, (qIdx + 1) + " / " + TOTAL_Q));
        top.appendChild(el("span", { class: "b2-skill-badge" }, difficultyLabel(lvlIdx)));
        if (isListen) {
          var noAud = el("button", { type: "button", class: "secondary b2-skip-btn" }, t("ما أقدر أسمع الحين", "Can't listen now"));
          noAud.addEventListener("click", function () { muteListen = true; renderNext(); });
          top.appendChild(noAud);
        }

        var bar = el("div", { class: "b2-bar-track" });
        bar.appendChild(el("div", { class: "b2-bar-fill", style: "width:" + Math.round((qIdx / TOTAL_Q) * 100) + "%" }));

        var card = el("div", { class: "b2-prompt-card" });
        var useArOpts = (qKind === "en2ar" || qKind === "listen");
        var correctVal = useArOpts ? item.ar : item.en;

        if (qKind === "listen") {
          card.appendChild(el("div", { class: "b2-prompt-sub" }, t("استمع للكلمة واختر معناها العربي:", "Listen and choose the Arabic meaning:")));
          var playB = el("button", { type: "button", class: "b2-primary-btn b2-audio-btn" });
          playB.appendChild(icon("headphones", 16));
          playB.appendChild(el("span", null, t("تشغيل الكلمة", "Play Audio")));
          playB.addEventListener("click", function () { speakNow(item.en, getGlobalSpeed()); });
          card.appendChild(playB);
          setTimeout(function () { speakNow(item.en, getGlobalSpeed()); }, 180);
        } else if (qKind === "ctx") {
          card.appendChild(el("div", { class: "b2-prompt-sub" }, t("اختر الكلمة المناسبة لإكمال الجملة:", "Choose the word that completes the sentence:")));
          card.appendChild(el("div", { class: "b2-prompt-sent", dir: "ltr" }, item.ctx));
        } else if (qKind === "ar2en") {
          card.appendChild(el("div", { class: "b2-prompt-sub" }, t("اختر المقابل الإنجليزي:", "Choose the English word:")));
          card.appendChild(el("div", { class: "b2-prompt-big" }, item.ar));
        } else {
          card.appendChild(el("div", { class: "b2-prompt-sub" }, t("ما معنى هذه الكلمة؟", "What does this word mean?")));
          card.appendChild(el("div", { class: "b2-prompt-big", dir: "ltr" }, item.en));
        }

        var opts = shuffle([correctVal].concat(pickDistractors(lvlIdx, item, useArOpts)));
        var optsGrid = el("div", { class: "b2-options" });
        var fb = el("div", { class: "b2-feedback", hidden: "hidden" });
        var nxt = el("button", { type: "button", class: "b2-primary-btn b2-next-btn", hidden: "hidden" }, t("التالي", "Next"));
        nxt.addEventListener("click", function () { qIdx += 1; renderNext(); });

        opts.forEach(function (val) {
          var ob = el("button", { type: "button", class: "secondary b2-opt-btn b2-place-opt", dir: useArOpts ? "rtl" : "ltr" }, val);
          ob.addEventListener("click", function () {
            if (answered) return;
            answered = true;
            var ok = (val === correctVal);
            ob.classList.add(ok ? "is-ok" : "is-bad");
            if (!ok) {
              Array.prototype.slice.call(optsGrid.children).forEach(function (b2) {
                if (b2.textContent === correctVal) b2.classList.add("is-ok");
              });
            }
            if (ok) {
              correctTotal += 1; streakOk += 1; streakBad = 0;
              if (streakOk >= 2 && lvlIdx < 5) { lvlIdx += 1; streakOk = 0; }
            } else {
              streakBad += 1; streakOk = 0;
              if ((qIdx < 4 && streakBad >= 1) || streakBad >= 2) {
                if (lvlIdx > 0) lvlIdx -= 1;
                streakBad = 0;
              }
            }
            fb.hidden = false;
            fb.className = "b2-feedback " + (ok ? "is-ok" : "is-bad");
            fb.textContent = (ok ? t("صحيح — ", "Correct — ") : t("خطأ — ", "Incorrect — ")) + item.en + " = " + item.ar;
            nxt.hidden = false;
          });
          optsGrid.appendChild(ob);
        });

        modal.body.appendChild(top);
        modal.body.appendChild(bar);
        modal.body.appendChild(card);
        modal.body.appendChild(optsGrid);
        modal.body.appendChild(fb);
        modal.body.appendChild(nxt);
      }
      renderNext();
    }

    if (forceStart) startRun();
    else renderIntro();
  }

  function isLoginScreenVisible() {
    var ids = ["authView", "loginView", "authModal", "loginModal", "authOverlay"];
    for (var i = 0; i < ids.length; i++) {
      var n = document.getElementById(ids[i]);
      if (n && !n.hidden && n.offsetParent !== null) return true;
    }
    var lg = document.getElementById("levelsGrid");
    if (!lg || lg.offsetParent === null) return true;
    var bodyTxt = (document.body && document.body.innerText) || "";
    if (bodyTxt.indexOf("متابعة كضيف") !== -1 && lg.offsetParent === null) return true;
    return false;
  }

  function maybeAutoPromptPlacement() {
    if (placementPromptChecked) return;
    if (isLoginScreenVisible()) return;
    var accKey = getAccountKey();
    if (!accKey || accKey === "guest" || accKey === "default") { placementPromptChecked = true; return; }
    try { if (localStorage.getItem(placementStorageKey())) { placementPromptChecked = true; return; } } catch (e) {}
    if (document.querySelector(".b2-overlay") || document.querySelector(".p-quiet-overlay")) return;
    var lessonView = document.getElementById("lessonView");
    if (lessonView && !lessonView.hidden && lessonView.offsetParent !== null) return;
    placementPromptChecked = true;
    openPlacementTest(false);
  }

  /* 7) تنظيف المعرفات الخام */
  var rawIdRe = /\b([a-z][0-9])_([a-z0-9-]+)_(\d+)_([a-zA-Z-]+)\b/g;
  function buildArabicMap() {
    var map = {};
    getLevelPool().forEach(function (w) { if (w && w.en && w.ar) map[String(w.en).toLowerCase()] = w.ar; });
    LEVEL_ORDER.forEach(function (code) {
      (PLACEMENT_BANK[code] || []).forEach(function (w) { if (!map[w.en.toLowerCase()]) map[w.en.toLowerCase()] = w.ar; });
    });
    return map;
  }

  function cleanRawIdsInDom() {
    if (cleaningIds) return;
    cleaningIds = true;
    try {
      var arMap = buildArabicMap();
      var walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT, null);
      var nodes = [], n;
      while ((n = walker.nextNode())) {
        if (!n.nodeValue || n.nodeValue.indexOf("_") === -1) continue;
        var p = n.parentElement;
        if (!p || p.tagName === "SCRIPT" || p.tagName === "STYLE" || p.tagName === "INPUT" || p.tagName === "TEXTAREA") continue;
        rawIdRe.lastIndex = 0;
        if (rawIdRe.test(n.nodeValue)) nodes.push(n);
      }
      nodes.forEach(function (tn) {
        rawIdRe.lastIndex = 0;
        tn.nodeValue = tn.nodeValue.replace(rawIdRe, function (_, _l, _ls, _i, word) {
          var ar = arMap[String(word).toLowerCase()];
          return ar ? (word + " — " + ar) : word;
        });
      });
    } catch (e) {}
    cleaningIds = false;
  }

  /* 8) أزرار المستويات والدروس (مرآة مخفية في #b2LessonBar يجمعها #pLessonCleanBar داخل «المزيد ▾») */
  function decorateLessonsGrid(lvl) {
    var grid = document.getElementById("lessonsGrid");
    if (!grid || !lvl || !lvl.lessons) return;
    var pool = [];
    lvl.lessons.forEach(function (ls) { (ls.words || []).forEach(function (w) { pool.push(w); }); });
    Array.prototype.slice.call(grid.querySelectorAll("button.lesson-card")).forEach(function (card, idx) {
      if (card.parentElement && card.parentElement.classList.contains("b2-lesson-slot")) return;
      var lesId = card.getAttribute("data-lesson-id");
      var les = lvl.lessons.filter(function (x) { return x.id === lesId; })[0] || lvl.lessons[idx];
      if (!les) return;
      var slot = el("div", { class: "b2-lesson-slot" });
      card.parentElement.insertBefore(slot, card);
      slot.appendChild(card);

      var acts = el("div", { class: "b2-lesson-actions" });
      var take = el("button", { type: "button", class: "secondary" }, t("خذ الدرس", "Take Lesson"));
      var test = el("button", { type: "button", class: "b2-act-test" }, t("اختبر فقط (5)", "Test Only (5)"));
      take.addEventListener("click", function () { card.click(); });
      test.addEventListener("click", function () {
        startSession({
          mode: "quick-test", levelId: lvl.id, lessonId: les.id,
          title: t("اختبار سريع: ", "Quick Test: ") + (isEn() ? (les.titleEn || les.title) : (les.titleAr || les.title)),
          words: les.words || [], allPool: pool, count: 5
        });
      });
      acts.appendChild(take); acts.appendChild(test);
      slot.appendChild(acts);
    });
  }

  function refreshStartQuizBtnLabel() {
    var sp = document.getElementById("b2StartQuizLabel");
    if (!sp) return;
    var pref = getSavedCountPref();
    sp.textContent = toEnDigits(t("ابدأ أسئلة (", "Start Quiz (") + (pref === "all" ? t("الكل", "All") : pref) + ")");
  }

  function mountLevelHeader() {
    var lv = document.getElementById("levelView");
    if (!lv || document.getElementById("b2LevelBar")) return;
    var bar = el("div", { id: "b2LevelBar", class: "b2-toolbar" });
    var b1 = el("button", { type: "button", class: "secondary b2-tb-btn" });
    b1.appendChild(icon("sliders", 16));
    b1.appendChild(el("span", null, t("المهارات (40)", "Skills (40)")));
    b1.addEventListener("click", openMethodsManager);
    var b2 = el("button", { type: "button", class: "secondary b2-tb-btn" });
    b2.appendChild(icon("headphones", 16));
    b2.appendChild(el("span", null, t("استماع تلقائي", "Auto Audio")));
    b2.addEventListener("click", function () { openSmartReview(null); });
    var bQuiet = el("button", { type: "button", class: "secondary b2-tb-btn" }, t("مراجعة صامتة", "Quiet Review"));
    bQuiet.addEventListener("click", function () { openQuietReview(getLevelPool()); });
    var bCopy = el("button", { type: "button", class: "secondary b2-tb-btn" }, t("نسخ الصعبة", "Copy Hard"));
    bCopy.addEventListener("click", function () { copyHardWordsAction(getLevelPool()); });

    bar.appendChild(b1); bar.appendChild(b2); bar.appendChild(bQuiet); bar.appendChild(bCopy);
    var grid = document.getElementById("lessonsGrid");
    if (grid && grid.parentElement) grid.parentElement.insertBefore(bar, grid);
    else lv.appendChild(bar);
  }

  function mountLessonToolbar() {
    var lv = document.getElementById("lessonView");
    if (!lv || document.getElementById("b2LessonBar")) return;
    /* يُخفى الشريط الخام فور تركيبه عند وجود ui-polish.js v10 الذي يعرضه منظماً في «المزيد ▾» */
    var bar = el("div", { id: "b2LessonBar", class: "b2-toolbar p-moved-hidden" });
    var bStart = el("button", { type: "button", class: "b2-primary-btn b2-tb-btn" });
    bStart.appendChild(icon("play", 15));
    bStart.appendChild(el("span", { id: "b2StartQuizLabel" }, ""));
    bStart.addEventListener("click", function () {
      var words = getLessonWords();
      var sel = selectedByLesson[lessonKey()] || [];
      var pick = sel.length ? words.filter(function (w) { return sel.indexOf(Q.ensureId(w)) !== -1; }) : words;
      openCountLaunchModal(pick.length ? pick : words, t("تدريب الدرس (اختر العدد)", "Lesson Practice"), false);
    });
    var bSmart = el("button", { type: "button", class: "secondary b2-tb-btn" }, t("خلط ذكي", "Smart Shuffle"));
    bSmart.addEventListener("click", function () {
      var words = getLessonWords();
      if (!words.length) return;
      openCountLaunchModal(smartShuffleWords(words), t("خلط ذكي (الأصعب أولاً)", "Smart Shuffle (Hardest First)"), true);
    });
    var bPick = el("button", { type: "button", class: "secondary b2-tb-btn" });
    bPick.appendChild(icon("list", 15));
    bPick.appendChild(el("span", null, t("تحديد كلمات", "Select Words")));
    bPick.addEventListener("click", openWordPicker);
    var bMeth = el("button", { type: "button", class: "secondary b2-tb-btn" });
    bMeth.appendChild(icon("sliders", 15));
    bMeth.appendChild(el("span", null, t("المهارات (40)", "Skills (40)")));
    bMeth.addEventListener("click", openMethodsManager);
    var bAudio = el("button", { type: "button", class: "secondary b2-tb-btn" });
    bAudio.appendChild(icon("headphones", 15));
    bAudio.appendChild(el("span", null, t("استماع تلقائي", "Auto Audio")));
    bAudio.addEventListener("click", function () {
      var words = getLessonWords();
      var sel = selectedByLesson[lessonKey()] || [];
      var pick = sel.length ? words.filter(function (w) { return sel.indexOf(Q.ensureId(w)) !== -1; }) : [];
      openSmartReview(pick.length ? pick : words);
    });
    var bQuiet = el("button", { type: "button", class: "secondary b2-tb-btn" }, t("مراجعة صامتة", "Quiet Review"));
    bQuiet.addEventListener("click", function () { openQuietReview(getLessonWords()); });
    var bCopy = el("button", { type: "button", class: "secondary b2-tb-btn" }, t("نسخ الصعبة", "Copy Hard"));
    bCopy.addEventListener("click", function () { copyHardWordsAction(getLessonWords()); });

    bar.appendChild(bStart); bar.appendChild(bSmart); bar.appendChild(bPick);
    bar.appendChild(bMeth); bar.appendChild(bAudio); bar.appendChild(bQuiet); bar.appendChild(bCopy);

    var tabs = lv.querySelector(".lesson-tabs");
    if (tabs && tabs.parentElement === lv) lv.insertBefore(bar, tabs.nextSibling);
    else lv.insertBefore(bar, lv.firstChild);
    refreshStartQuizBtnLabel();
    if (window.VocabUI && window.VocabUI.refreshLessonBar) window.VocabUI.refreshLessonBar();
  }

  function mountSettingsBtn() {
    if (document.getElementById("b2SettingsMethodsBtn")) return;
    var anchor = document.getElementById("b1AdvancedColorsWrap") || document.getElementById("dailyGoalSelect");
    if (!anchor || !anchor.parentElement) return;
    var btn = el("button", { type: "button", id: "b2SettingsMethodsBtn", class: "secondary b2-settings-btn" });
    btn.appendChild(icon("sliders", 16));
    btn.appendChild(el("span", null, t("إدارة المهارات وطرق الأسئلة (40 طريقة)", "Manage Skills & 40 Methods")));
    btn.addEventListener("click", openMethodsManager);
    anchor.parentElement.insertBefore(btn, anchor);

    var pBtn = el("button", { type: "button", id: "b2RetakePlacementBtn", class: "secondary b2-settings-btn" });
    pBtn.appendChild(icon("play", 15));
    pBtn.appendChild(el("span", null, t("إعادة اختبار تحديد المستوى (18 سؤالاً)", "Retake Placement Test (18)")));
    pBtn.addEventListener("click", function () { openPlacementTest(false); });
    anchor.parentElement.insertBefore(pBtn, btn.nextSibling);
  }

  function extractEnglishWordAtPoint(ev) {
    var txt = "";
    try {
      var range = null;
      if (document.caretRangeFromPoint) range = document.caretRangeFromPoint(ev.clientX, ev.clientY);
      else if (document.caretPositionFromPoint) {
        var pos = document.caretPositionFromPoint(ev.clientX, ev.clientY);
        if (pos && pos.offsetNode) {
          range = document.createRange();
          range.setStart(pos.offsetNode, pos.offset);
          range.collapse(true);
        }
      }
      if (range && range.startContainer && range.startContainer.nodeType === 3) {
        var s = range.startContainer.nodeValue || "";
        var i = Math.min(Math.max(0, range.startOffset), s.length);
        var l = i, r = i;
        while (l > 0 && /[A-Za-z'\-]/.test(s[l - 1])) l--;
        while (r < s.length && /[A-Za-z'\-]/.test(s[r])) r++;
        var w = s.slice(l, r).replace(/^['\-]+|['\-]+$/g, "");
        if (/^[A-Za-z][A-Za-z'\-]{0,35}$/.test(w)) txt = w;
      }
    } catch (e) {}
    return txt;
  }

  (function pTapToSpeakInit() {
    document.addEventListener("click", function (ev) {
      var tEl = ev.target;
      if (!tEl || !tEl.closest) return;
      if (tEl.closest("button, input, textarea, select, a, audio, .p-dd-wrap, .b2-mic-btn, .b2-opt-btn, .b2-word-ctx-ex, .p-quiet-en, .b2-smart-en, .p-speed-popover, .p-more-menu")) return;

      var spoken = "";
      var raw = (tEl.textContent || "").trim();
      if (tEl.classList && (tEl.classList.contains("b2-prompt-big") || tEl.classList.contains("b2-pick-en") || tEl.classList.contains("word-en"))) {
        if (/^[A-Za-z][A-Za-z'\- ]{0,45}$/.test(raw)) spoken = raw;
      } else if (/^[A-Za-z][A-Za-z'\- ]{0,45}$/.test(raw)) {
        spoken = raw;
      } else {
        spoken = extractEnglishWordAtPoint(ev);
      }

      if (spoken) {
        tEl.classList.add("p-speaking-flash");
        setTimeout(function () { tEl.classList.remove("p-speaking-flash"); }, 650);
        speakNow(spoken, getGlobalSpeed());
      }
    });
  })();

  function init() {
    preloadManifest();
    attachMp3Slot();
    mountLevelHeader();
    mountLessonToolbar();
    mountSettingsBtn();
    cleanRawIdsInDom();

    var cleanTimer = null;
    var mo = new MutationObserver(function () {
      if (!document.getElementById("b2LevelBar") && document.getElementById("levelView")) mountLevelHeader();
      if (!document.getElementById("b2LessonBar") && document.getElementById("lessonView")) mountLessonToolbar();
      if (!document.getElementById("b2SettingsMethodsBtn")) mountSettingsBtn();
      if (cleanTimer) clearTimeout(cleanTimer);
      cleanTimer = setTimeout(function () {
        cleanRawIdsInDom();
        maybeAutoPromptPlacement();
      }, 180);
    });
    mo.observe(document.body, { childList: true, subtree: true, attributes: true, attributeFilter: ["hidden", "class", "style"] });

    setTimeout(maybeAutoPromptPlacement, 900);
  }

  window.VocabStudyEngine = {
    openMethodsManager: openMethodsManager,
    openWordPicker: openWordPicker,
    openCountLaunchModal: openCountLaunchModal,
    openSmartReview: openSmartReview,
    openQuietReview: openQuietReview,
    openPlacementTest: openPlacementTest,
    copyHardWords: copyHardWordsAction,
    smartShuffleWords: smartShuffleWords,
    startSession: startSession,
    decorateLessonsGrid: decorateLessonsGrid,
    mountLevelHeader: mountLevelHeader
  };

  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", init);
  else init();
})();