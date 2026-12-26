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
  var STORE_QUIET_CFG = "vocab_quiet_cfg_v14";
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

  /* موارد المايك والتسجيل والتشغيل المحلي عبر AudioContext (يعمل من أول ضغطة على أندرويد) */
  var activeRec = null;
  var activeRecorder = null;
  var activeMicStream = null;
  var activeAudioCtx = null;
  var activeProcessor = null;
  var activeSourceNode = null;
  var activeZeroGain = null;
  var activeAnalyser = null;
  var activeMeterRaf = null;
  var activeMeterTimer = null;
  var activeAutoStop = null;
  var activeSrDelay = null;
  var pendingTtsTimer = null;
  var activeRecordedUrl = null;
  var activeRecordedBlob = null;
  var activeRecordedPcm = null;
  var activeRecordedRate = 44100;
  var activeRecordedPeak = 0;
  var activePreloadedAudio = null;
  var activePlayCtx = null;
  var activePlaySource = null;
  var activePlaybackAudio = null;
  var activePlaybackTimer = null;
  var compareSeqId = 0;

  var cleaningIds = false;
  var placementPromptChecked = false;

  var COMMON_AR_MAP = {
    hello: "مرحباً", hi: "أهلاً", hey: "أهلاً", bye: "مع السلامة", goodbye: "وداعاً",
    please: "من فضلك", thanks: "شكراً", "thank you": "شكراً لك", sorry: "آسف",
    yes: "نعم", no: "لا", ok: "حسناً", okay: "حسناً", welcome: "أهلاً بك",
    friend: "صديق", good: "جيد", bad: "سيئ", speak: "يتحدث", come: "يأتي",
    go: "يذهب", room: "غرفة", book: "كتاب", write: "يكتب", read: "يقرأ",
    chair: "كرسي", table: "طاولة", but: "لكن", and: "و", or: "أو",
    water: "ماء", food: "طعام", house: "منزل", home: "بيت", school: "مدرسة",
    family: "عائلة", work: "عمل", time: "وقت", day: "يوم", night: "ليل",
    morning: "صباح", evening: "مساء", eat: "يأكل", drink: "يشرب", sleep: "ينام",
    happy: "سعيد", sad: "حزين", big: "كبير", small: "صغير", new: "جديد",
    old: "قديم", help: "يساعد", learn: "يتعلم", listen: "يستمع", look: "ينظر",
    see: "يرى", hear: "يسمع", know: "يعرف", think: "يفكر", want: "يريد",
    need: "يحتاج", like: "يحب", love: "يحب", make: "يصنع", give: "يعطي",
    take: "يأخذ", find: "يجد", open: "يفتح", close: "يغلق", start: "يبدأ",
    stop: "يتوقف", play: "يلعب", run: "يجري", walk: "يمشي", sit: "يجلس",
    stand: "يقف", ask: "يسأل", answer: "يجيب", name: "اسم", number: "رقم",
    today: "اليوم", tomorrow: "غداً", yesterday: "أمس", now: "الآن", here: "هنا",
    there: "هناك", very: "جداً", much: "كثيراً", many: "كثير", easy: "سهل",
    hard: "صعب", right: "صحيح", wrong: "خطأ", man: "رجل", woman: "امرأة",
    child: "طفل", teacher: "معلم", student: "طالب", money: "مال", city: "مدينة",
    pen: "قلم"
  };

  var IRREG_VERBS = {
    be: ["was / were", "been", "being"], have: ["had", "had", "having"],
    do: ["did", "done", "doing"], go: ["went", "gone", "going"],
    eat: ["ate", "eaten", "eating"], drink: ["drank", "drunk", "drinking"],
    sleep: ["slept", "slept", "sleeping"], read: ["read", "read", "reading"],
    write: ["wrote", "written", "writing"], speak: ["spoke", "spoken", "speaking"],
    see: ["saw", "seen", "seeing"], take: ["took", "taken", "taking"],
    make: ["made", "made", "making"], come: ["came", "come", "coming"],
    buy: ["bought", "bought", "buying"], bring: ["brought", "brought", "bringing"],
    know: ["knew", "known", "knowing"], think: ["thought", "thought", "thinking"],
    find: ["found", "found", "finding"], give: ["gave", "given", "giving"],
    get: ["got", "gotten / got", "getting"], run: ["ran", "run", "running"],
    say: ["said", "said", "saying"], tell: ["told", "told", "telling"],
    leave: ["left", "left", "leaving"], meet: ["met", "met", "meeting"],
    feel: ["felt", "felt", "feeling"], keep: ["kept", "kept", "keeping"],
    put: ["put", "put", "putting"], begin: ["began", "begun", "beginning"],
    break: ["broke", "broken", "breaking"], choose: ["chose", "chosen", "choosing"],
    drive: ["drove", "driven", "driving"], fall: ["fell", "fallen", "falling"],
    forget: ["forgot", "forgotten", "forgetting"], hear: ["heard", "heard", "hearing"],
    hold: ["held", "held", "holding"], lose: ["lost", "lost", "losing"],
    pay: ["paid", "paid", "paying"], send: ["sent", "sent", "sending"],
    sit: ["sat", "sat", "sitting"], stand: ["stood", "stood", "standing"],
    teach: ["taught", "taught", "teaching"], understand: ["understood", "understood", "understanding"],
    win: ["won", "won", "winning"], wake: ["woke", "woken", "waking"],
    wear: ["wore", "worn", "wearing"], spend: ["spent", "spent", "spending"],
    build: ["built", "built", "building"], cut: ["cut", "cut", "cutting"],
    set: ["set", "set", "setting"], grow: ["grew", "grown", "growing"],
    draw: ["drew", "drawn", "drawing"], fly: ["flew", "flown", "flying"],
    sell: ["sold", "sold", "selling"], show: ["showed", "shown", "showing"]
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
    good: ["better", "best"], bad: ["worse", "worst"],
    far: ["farther / further", "farthest / furthest"],
    little: ["less", "least"], many: ["more", "most"], much: ["more", "most"]
  };

  var INTERJ_TIPS = {
    hello: { forms: "Hello! / Hello, how are you?", ar: "كلمة تحية ثابتة لا تُصرف ولا تُجمع؛ تُستخدم في المواقف الرسمية والودية." },
    hi: { forms: "Hi! / Hi there!", ar: "تحية غير رسمية سريعة تُستخدم بين الأصدقاء والمعارف ولا يتغير شكلها." },
    hey: { forms: "Hey! / Hey, how is it going?", ar: "تحية ودية وغير رسمية أو لجذب الانتباه." },
    bye: { forms: "Bye! / Bye for now!", ar: "وداع سريع وغير رسمي، ثابتة الشكل دائماً." },
    goodbye: { forms: "Goodbye! / Say goodbye to ...", ar: "عبارة وداع رسمية وواضحة؛ تُستخدم غالباً في نهاية اللقاء أو المكالمة." },
    please: { forms: "Please + verb  /  ..., please.", ar: "أداة تأدب ثابتة للطلب؛ توضع في بداية الجملة أو نهايتها." },
    thanks: { forms: "Thanks for + noun / V-ing", ar: "شكر غير رسمي؛ يأتي بعدها غالباً (for) متبوعة باسم أو فعل بصيغة (-ing)." },
    "thank you": { forms: "Thank you for + noun / V-ing", ar: "صيغة شكر رسمية ومهذبة؛ يتبعها غالباً (for) لتوضيح سبب الشكر." },
    sorry: { forms: "I'm sorry for + noun / V-ing  |  sorry to + verb", ar: "تُستخدم للاعتذار أو التعاطف؛ غالباً بعد فعل الكينونة (be) ويأتي بعدها (for) للسبب أو (to) للفعل." },
    yes: { forms: "Yes, I am. / Yes, I do.", ar: "أداة إثبات ثابتة؛ يُفضّل في الحديث المهذب إتباعها بفعل مساعد قصير." },
    no: { forms: "No, thank you. / No + noun", ar: "تُستخدم للنفي وتسبق الاسم أحياناً لنفي وجوده (no problem)." },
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

  var RAW_ID_EXACT_RE = /^[a-z][0-9]_[a-z0-9-]+_\d+_([a-zA-Z0-9-]+)$/i;
  var RAW_ID_GLOBAL_RE = /\b[a-z][0-9]_[a-z0-9-]+_\d+_([a-zA-Z0-9-]+)\b/gi;

  function toEnDigits(str) {
    if (window.VocabUI && window.VocabUI.toEnDigits) return window.VocabUI.toEnDigits(str);
    return String(str == null ? "" : str)
      .replace(/[٠-٩]/g, function (c) { return String(c.charCodeAt(0) - 1632); })
      .replace(/[۰-۹]/g, function (c) { return String(c.charCodeAt(0) - 1776); });
  }

  function extractCleanWordFromId(raw) {
    var s = String(raw || "").trim();
    var m = s.match(RAW_ID_EXACT_RE);
    if (m && m[1]) return m[1].replace(/-/g, " ").trim();
    return s;
  }

  function isSiteLightTheme() {
    var attr = (document.documentElement.getAttribute("data-theme") || "").toLowerCase();
    if (attr === "light") return true;
    if (attr === "dark") return false;
    return Boolean(document.body && document.body.classList.contains("light"));
  }

  function getGlobalSpeed() {
    try {
      if (window.VocabB2 && typeof window.VocabB2.getSpeechRate === "function") {
        var r = Number(window.VocabB2.getSpeechRate());
        if (r >= 0.4 && r <= 2) return r;
      }
      if (window.VocabUI && typeof window.VocabUI.getSpeed === "function") {
        var s = Number(window.VocabUI.getSpeed());
        if (s >= 0.4 && s <= 2) return s;
      }
    } catch (e) {}
    return 1.0;
  }

  function saveGlobalSpeed(val) {
    var v = Number(val);
    if (isNaN(v) || v < 0.4 || v > 2) return;
    if (window.VocabB2 && typeof window.VocabB2.setSpeechRate === "function") {
      window.VocabB2.setSpeechRate(v);
    } else if (window.VocabUI && typeof window.VocabUI.setSpeed === "function") {
      window.VocabUI.setSpeed(v);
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

  function paintSpeedBtn(btn, spd) {
    while (btn.firstChild) btn.removeChild(btn.firstChild);
    btn.appendChild(document.createTextNode(t("سرعة النطق: ", "Speed: ")));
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

  function notifyTrendUi() {
    try {
      if (window.VocabUI && typeof window.VocabUI.refreshStatsTrend === "function") {
        window.VocabUI.refreshStatsTrend();
      }
    } catch (e) {}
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
    notifyTrendUi();
  }

  function clearWordStats(wordIds, mistakesOnly) {
    var map = loadWordStats();
    if (mistakesOnly && !wordIds) {
      Object.keys(map).forEach(function (k) {
        if (map[k] && typeof map[k] === "object") {
          map[k].bad = 0;
          if (map[k].streak < 0) map[k].streak = 0;
        }
      });
    } else if (Array.isArray(wordIds)) {
      wordIds.forEach(function (wid) { if (wid && map[wid]) delete map[wid]; });
    }
    saveWordStats(map);
    notifyTrendUi();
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
    var out = { source: "hard", count: 10, repeats: 2, includeAr: true, speed: getGlobalSpeed(), lightMode: isSiteLightTheme() };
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

  /* ============================================================
     إدارة موارد الصوت والتسجيل + التشغيل الفوري عبر AudioContext
     ============================================================ */
  function ensurePlayCtx() {
    var AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return null;
    try {
      if (!activePlayCtx || activePlayCtx.state === "closed") {
        activePlayCtx = new AC();
      }
      if (activePlayCtx.state === "suspended") {
        activePlayCtx.resume().catch(function () {});
      }
      return activePlayCtx;
    } catch (e) {
      return null;
    }
  }

  function concatFloat32(chunks) {
    var totalLen = 0;
    for (var i = 0; i < chunks.length; i++) totalLen += chunks[i].length;
    if (totalLen === 0) return null;
    var out = new Float32Array(totalLen);
    var offset = 0;
    for (var c = 0; c < chunks.length; c++) {
      out.set(chunks[c], offset);
      offset += chunks[c].length;
    }
    return out;
  }

  function stopPlaybackOnly() {
    compareSeqId += 1;
    if (activePlaybackTimer) { clearInterval(activePlaybackTimer); activePlaybackTimer = null; }
    if (activePlaySource) {
      try { activePlaySource.onended = null; activePlaySource.stop(); activePlaySource.disconnect(); } catch (e) {}
      activePlaySource = null;
    }
    if (activePlaybackAudio) {
      try { activePlaybackAudio.onended = null; activePlaybackAudio.onerror = null; activePlaybackAudio.pause(); activePlaybackAudio.currentTime = 0; } catch (e) {}
      activePlaybackAudio = null;
    }
  }

  function stopMeterLoop() {
    if (activeMeterRaf) { cancelAnimationFrame(activeMeterRaf); activeMeterRaf = null; }
    if (activeMeterTimer) { clearInterval(activeMeterTimer); activeMeterTimer = null; }
  }

  function stopSpeechRecOnly() {
    if (activeSrDelay) { clearTimeout(activeSrDelay); activeSrDelay = null; }
    if (activeRec) {
      try { activeRec.onresult = null; activeRec.onerror = null; activeRec.onend = null; activeRec.abort(); } catch (e) {}
      activeRec = null;
    }
  }

  function stopAudioCaptureNodes() {
    if (activeProcessor) { try { activeProcessor.onaudioprocess = null; activeProcessor.disconnect(); } catch (e) {} activeProcessor = null; }
    if (activeSourceNode) { try { activeSourceNode.disconnect(); } catch (e) {} activeSourceNode = null; }
    if (activeZeroGain) { try { activeZeroGain.disconnect(); } catch (e) {} activeZeroGain = null; }
    if (activeAnalyser) { try { activeAnalyser.disconnect(); } catch (e) {} activeAnalyser = null; }
    if (activeAudioCtx) { try { if (activeAudioCtx.state !== "closed") activeAudioCtx.close(); } catch (e) {} activeAudioCtx = null; }
  }

  function stopMicStreamOnly() {
    if (activeMicStream) { try { activeMicStream.getTracks().forEach(function (tr) { tr.stop(); }); } catch (e) {} activeMicStream = null; }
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
    stopMeterLoop();
    stopAudioCaptureNodes();
    stopMicStreamOnly();
  }

  function revokeRecordedUrl() {
    stopPlaybackOnly();
    activePreloadedAudio = null;
    activeRecordedBlob = null;
    activeRecordedPcm = null;
    activeRecordedPeak = 0;
    if (activeRecordedUrl) { try { URL.revokeObjectURL(activeRecordedUrl); } catch (e) {} activeRecordedUrl = null; }
  }

  function cleanupSpeaking(keepPlayback) {
    if (activeAutoStop) { clearTimeout(activeAutoStop); activeAutoStop = null; }
    stopSpeechRecOnly();
    stopMediaRecOnly();
    if (!keepPlayback) revokeRecordedUrl();
  }

  function writeAscii(view, offset, str) {
    for (var i = 0; i < str.length; i++) view.setUint8(offset + i, str.charCodeAt(i));
  }

  function encodeWavBlob(floatChunks, sampleRate) {
    var totalLen = 0;
    for (var i = 0; i < floatChunks.length; i++) totalLen += floatChunks[i].length;
    if (totalLen === 0) return null;
    var sr = Math.max(8000, Math.round(sampleRate || 44100));
    var dataBytes = totalLen * 2;
    var buffer = new ArrayBuffer(44 + dataBytes);
    var view = new DataView(buffer);
    writeAscii(view, 0, "RIFF");
    view.setUint32(4, 36 + dataBytes, true);
    writeAscii(view, 8, "WAVE");
    writeAscii(view, 12, "fmt ");
    view.setUint32(16, 16, true);
    view.setUint16(20, 1, true);
    view.setUint16(22, 1, true);
    view.setUint32(24, sr, true);
    view.setUint32(28, sr * 2, true);
    view.setUint16(32, 2, true);
    view.setUint16(34, 16, true);
    writeAscii(view, 36, "data");
    view.setUint32(40, dataBytes, true);
    var off = 44;
    for (var c = 0; c < floatChunks.length; c++) {
      var arr = floatChunks[c];
      for (var j = 0; j < arr.length; j++) {
        var s = Math.max(-1, Math.min(1, arr[j]));
        view.setInt16(off, s < 0 ? s * 0x8000 : s * 0x7FFF, true);
        off += 2;
      }
    }
    return { blob: new Blob([buffer], { type: "audio/wav" }), durationSec: Math.max(0.1, totalLen / sr) };
  }

  function formatSec(sec) {
    var n = Math.max(0, Number(sec) || 0);
    return toEnDigits(n.toFixed(1) + "s");
  }

  function waitForTtsDone(maxWaitMs) {
    return new Promise(function (resolve) {
      if (!("speechSynthesis" in window)) { setTimeout(resolve, 250); return; }
      var start = Date.now();
      var sawSpeaking = false;
      function tick() {
        var elapsed = Date.now() - start;
        var busy = false;
        try { busy = Boolean(window.speechSynthesis.speaking || window.speechSynthesis.pending); } catch (e) {}
        if (busy) sawSpeaking = true;
        if ((!busy && (sawSpeaking || elapsed >= 420)) || elapsed >= maxWaitMs) {
          resolve();
          return;
        }
        setTimeout(tick, 90);
      }
      setTimeout(tick, 140);
    });
  }

  function speakNow(text, rate, langOverride) {
    var clean = String(text || "").trim();
    if (!clean) return Promise.resolve();
    var explicitRate = (typeof rate === "number" && !isNaN(rate));
    var targetRate = explicitRate ? rate : getGlobalSpeed();
    try { if ("speechSynthesis" in window) window.speechSynthesis.cancel(); } catch (e) {}

    return new Promise(function (resolve) {
      var settled = false;
      var safetyMs = Math.max(2400, Math.min(10000, clean.length * 180 + 1800));
      var timer = setTimeout(function () { done(); }, safetyMs);
      function done() {
        if (settled) return;
        settled = true;
        clearTimeout(timer);
        resolve();
      }

      if (langOverride) {
        if (!("speechSynthesis" in window)) { done(); return; }
        try {
          var u = new SpeechSynthesisUtterance(clean);
          u.lang = langOverride; u.rate = targetRate; u.pitch = 1.0;
          u.onend = done; u.onerror = done;
          window.speechSynthesis.speak(u);
        } catch (e) { done(); }
        return;
      }
      if (window.VocabB2 && window.VocabB2.speak) {
        try {
          Promise.resolve(window.VocabB2.speak(clean, { rate: targetRate })).then(function () {
            waitForTtsDone(safetyMs - 200).then(done);
          }, done);
          return;
        } catch (e) {}
      }
      if (!("speechSynthesis" in window)) { done(); return; }
      try {
        var u2 = new SpeechSynthesisUtterance(clean);
        u2.lang = "en-US"; u2.rate = targetRate; u2.pitch = 1.0;
        u2.onend = done; u2.onerror = done;
        window.speechSynthesis.speak(u2);
      } catch (e) { done(); }
    });
  }

  function stopAll() {
    if (pendingTtsTimer) { clearTimeout(pendingTtsTimer); pendingTtsTimer = null; }
    cleanupSpeaking(false);
    Q.cleanup();
    smartStop = true; smartRunId += 1;
    quietStop = true; quietRunId += 1;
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
      a.lvl.lessons.forEach(function (ls) { (ls.words || []).forEach(function (w) { pool.push(w); }); });
    }
    return pool.length > 0 ? pool : getLessonWords();
  }

  function getAllAvailableWords() {
    if (window.VocabB2 && window.VocabB2.getAllWords) {
      try { var all = window.VocabB2.getAllWords(); if (Array.isArray(all) && all.length) return all; } catch (e) {}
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

  function buildArabicMap() {
    var map = {};
    Object.keys(COMMON_AR_MAP).forEach(function (k) { map[k] = COMMON_AR_MAP[k]; });
    LEVEL_ORDER.forEach(function (code) { (PLACEMENT_BANK[code] || []).forEach(function (w) { map[w.en.toLowerCase()] = w.ar; }); });
    getAllAvailableWords().forEach(function (w) { if (w && w.en && w.ar) map[String(w.en).toLowerCase().trim()] = w.ar; });
    getLevelPool().forEach(function (w) { if (w && w.en && w.ar) map[String(w.en).toLowerCase().trim()] = w.ar; });
    return map;
  }

  function lookupArabic(enWord) {
    var key = String(enWord || "").toLowerCase().trim();
    if (!key) return "";
    var cleanKey = extractCleanWordFromId(key).toLowerCase();
    var map = buildArabicMap();
    return map[cleanKey] || map[key] || "";
  }

  function collectMistakeEntries() {
    var byWord = {};
    var arMap = buildArabicMap();
    var wordIndex = {};
    getAllAvailableWords().forEach(function (w) {
      if (w && w.en) wordIndex[String(w.en).toLowerCase().trim()] = w;
      if (w && w.id) wordIndex[String(w.id).toLowerCase().trim()] = w;
    });

    function addEntry(rawKey, countVal) {
      var cnt = Math.max(0, Number(countVal) || 0);
      if (cnt <= 0) return;
      var kStr = String(rawKey || "").trim();
      if (!kStr) return;
      var matched = wordIndex[kStr.toLowerCase()];
      var cleanEn = matched && matched.en ? matched.en : extractCleanWordFromId(kStr);
      if (!cleanEn || cleanEn.length > 48) return;
      var normKey = cleanEn.toLowerCase().trim();
      var ar = (matched && matched.ar) || arMap[normKey] || "";
      if (!byWord[normKey]) {
        byWord[normKey] = { en: cleanEn, ar: ar, count: cnt, wordObj: matched || { id: kStr, en: cleanEn, ar: ar } };
      } else {
        byWord[normKey].count = Math.max(byWord[normKey].count, cnt);
        if (!byWord[normKey].ar && ar) byWord[normKey].ar = ar;
      }
    }

    var st = window.VocabB2 && window.VocabB2.getState ? window.VocabB2.getState() : null;
    if (st && st.mistakes && typeof st.mistakes === "object") {
      Object.keys(st.mistakes).forEach(function (k) { addEntry(k, st.mistakes[k]); });
    }
    var local = loadWordStats();
    Object.keys(local).forEach(function (k) { if (local[k] && Number(local[k].bad) > 0) addEntry(k, local[k].bad); });
    return Object.keys(byWord).map(function (k) { return byWord[k]; }).sort(function (a, b) { return b.count - a.count; });
  }

  function lessonKey() {
    var a = window.VocabB2 && window.VocabB2.getActiveLevel ? window.VocabB2.getActiveLevel() : null;
    var h = document.getElementById("lessonTitle") || document.querySelector("#lessonView h2");
    return (a && a.lvl ? a.lvl.id : "lvl") + "::" + (h ? h.textContent.trim() : "cur");
  }

  function preloadManifest() {
    fetch("./audio/manifest.json", { cache: "no-store" })
      .then(function (r) { return r.ok ? r.json() : null; })
      .then(function (d) { if (d && typeof d === "object") { mp3Cache.enabled = Boolean(d.enabled); mp3Cache.files = d.files || {}; } })
      .catch(function () {});
  }

  function attachMp3Slot() {
    window.VocabMediaSlots = window.VocabMediaSlots || {};
    function mp3Rel(text, accent, gender) {
      if (!mp3Cache.enabled) return "";
      var acc = accent === "en-GB" ? "en-GB" : "en-US";
      var gen = gender === "male" ? "male" : "female";
      var rel = acc + "/" + gen + "/" + Q.wordSlug(text) + ".mp3";
      var ok = Array.isArray(mp3Cache.files) ? mp3Cache.files.indexOf(rel) !== -1 : Boolean(mp3Cache.files && mp3Cache.files[rel]);
      return ok ? rel : "";
    }
    function mp3Rate(opts) {
      var r = opts && Number(opts.rate);
      return (r >= 0.4 && r <= 2) ? r : getGlobalSpeed();
    }
    window.VocabMediaSlots.tryPlaySync = function (text, accent, gender, opts) {
      var rel = mp3Rel(text, accent, gender);
      if (!rel) return false;
      try { var aud = new Audio("./audio/" + rel); aud.playbackRate = mp3Rate(opts); aud.play().catch(function () {}); return true; } catch (e) { return false; }
    };
    /* Resolves true only if the MP3 actually played to the end; false lets callers fall back to speechSynthesis. */
    window.VocabMediaSlots.tryPlay = function (text, accent, gender, opts) {
      return new Promise(function (resolve) {
        var rel = mp3Rel(text, accent, gender);
        if (!rel) { resolve(false); return; }
        try {
          var aud = new Audio("./audio/" + rel);
          aud.playbackRate = mp3Rate(opts);
          aud.onended = function () { resolve(true); };
          aud.onerror = function () { resolve(false); };
          var p = aud.play();
          if (p && typeof p.catch === "function") p.catch(function () { resolve(false); });
        } catch (e) { resolve(false); }
      });
    };
  }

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
    if (w.grammarAr) return { title: t("قاعدة الكلمة", "Grammar Note"), forms: w.forms || "", rule: String(w.grammarAr) };
    var clean = String(w.en).toLowerCase().trim();
    if (INTERJ_TIPS[clean]) return { title: t("قاعدة الاستخدام والتعبير", "Usage & Grammar Tip"), forms: INTERJ_TIPS[clean].forms, rule: INTERJ_TIPS[clean].ar };
    if (clean.indexOf(" ") !== -1) {
      return { title: t("تلميح قواعدي (تعبير مركّب)", "Grammar Tip (Phrase)"), forms: "", rule: t("تُحفظ هذه العبارة كوحدة واحدة؛ راقب موقعها في المثال بالأسفل.", "Learn this phrase as a single chunk.") };
    }
    if (posInfo.code === "interj") return { title: t("قاعدة التعبير", "Expression Note"), forms: clean + "!", rule: t("عبارة تواصل ثابتة لا تُجمع ولا تُصرّف.", "Fixed expression.") };
    if (posInfo.code === "noun") {
      if (UNCOUNTABLE_NOUNS[clean]) return { title: t("قاعدة الاسم (غير معدود)", "Noun Rule (Uncountable)"), forms: "No plural: much / some " + clean, rule: t("يُعامل غالباً كاسم غير معدود.", "Typically uncountable.") };
      var plural = w.plural || makeRegularPlural(clean);
      var article = /^[aeiou]/.test(clean) ? "an " : "a ";
      return { title: t("قاعدة الاسم (المفرد والجمع)", "Noun Rule"), forms: article + clean + "  →  " + plural, rule: IRREG_NOUNS[clean] ? t("جمع شاذ/خاص يُحفظ كما هو.", "Irregular plural.") : t("للمفرد نستخدم (" + article.trim() + ") وللجمع نضيف النهاية الموضّحة أعلاه.", "Singular and plural forms.") };
    }
    if (posInfo.code === "verb") {
      var forms = (w.past && w.pp) ? [w.past, w.pp, makeRegularVerbForms(clean)[2]] : makeRegularVerbForms(clean);
      return { title: IRREG_VERBS[clean] ? t("تصريف الفعل (شاذ)", "Verb Forms (Irregular)") : t("تصريف الفعل", "Verb Forms"), forms: clean + "  →  " + forms[0] + "  →  " + forms[1] + "  (" + forms[2] + ")", rule: IRREG_VERBS[clean] ? t("من الأفعال غير المنتظمة.", "Irregular verb.") : t("مضارع ← ماضٍ بسيط ← تصريف ثالث ← صيغة مستمرة.", "Base → Past → PP → -ing.") };
    }
    if (posInfo.code === "adj") {
      var irr = IRREG_ADJ[clean];
      if (irr) return { title: t("قاعدة الصفة", "Adjective Rule"), forms: clean + "  →  " + irr[0] + "  →  the " + irr[1], rule: t("صفة شاذة في المقارنة والتفضيل.", "Irregular degrees.") };
      var isLong = clean.length >= 7;
      var comp = isLong ? ("more " + clean) : (clean.endsWith("y") ? (clean.slice(0, -1) + "ier") : (clean.endsWith("e") ? clean + "r" : clean + "er"));
      var sup = isLong ? ("the most " + clean) : (clean.endsWith("y") ? ("the " + clean.slice(0, -1) + "iest") : (clean.endsWith("e") ? "the " + clean + "st" : "the " + clean + "est"));
      return { title: t("قاعدة الصفة (المقارنة)", "Adjective Rule"), forms: clean + "  →  " + comp + "  →  the " + sup, rule: isLong ? t("للمقارنة (more) وللتفضيل (the most).", "Longer adjective.") : t("للمقارنة (-er) وللتفضيل (-est).", "Short adjective.") };
    }
    if (posInfo.code === "conj") return { title: t("قاعدة أداة الربط", "Conjunction Rule"), forms: "Clause A  +  " + clean + "  +  Clause B", rule: t("تربط بين كلمتين أو جملتين.", "Connects clauses.") };
    if (posInfo.code === "prep") return { title: t("قاعدة حرف الجر", "Preposition Rule"), forms: clean + "  +  noun / pronoun / verb-ing", rule: t("يأتي بعده اسم أو ضمير أو (-ing).", "Followed by noun/pronoun/-ing.") };
    if (posInfo.code === "adv") return { title: t("قاعدة الظرف", "Adverb Rule"), forms: "verb + " + clean + "  /  " + clean + " + adj", rule: t("يصف الفعل أو الصفة.", "Modifies a verb or adjective.") };
    return null;
  }

  function describeWordContext(w) {
    if (!w) return "";
    if (isEn()) {
      var explicitEn = w.usageEn || w.contextEn || w.noteEn || w.descEn || w.tipEn;
      if (explicitEn) return String(explicitEn).trim();
    } else {
      var explicit = w.usageAr || w.contextAr || w.noteAr || w.descAr || w.meaningNote || w.tipAr;
      if (explicit) return String(explicit).trim();
    }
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
      [/friend|relation|family|social|neighbor|love|people|صديق|صداق|علاق|أسر|عائل|جار|تعارف/, "تُستخدم لوصف الصداقة والعلاقات والتواصل بين الناس.", "Used to describe friendship, relationships, and connecting with people."],
      [/greet|hello|hi|bye|please|thank|sorry|تحي|ترحيب|وداع|اعتذار|شكر/, "عبارة أساسية في التواصل اليومي المهذب والتحيات والاعتذار.", "A core polite expression for greetings, thanks, or apologies."],
      [/food|drink|meal|kitchen|eat|water|coffee|restaurant|طعام|أكل|شراب|ماء|مطبخ|وجب/, "تُستخدم في سياق الطعام والشراب والمواقف اليومية حول الأكل.", "Used when talking about food, drinks, and everyday meals."],
      [/travel|airport|ticket|trip|hotel|train|car|journey|سفر|مطار|تذكر|رحل|فندق|تنقل/, "تُستخدم في مواقف السفر والتنقل والتخطيط للرحلات.", "Used in travel, commuting, and trip-planning situations."],
      [/work|job|career|business|office|meeting|contract|عمل|وظيف|مهن|شرك|اجتماع|مكتب/, "مرتبطة بالعمل والمجال المهني والتواصل في بيئة الوظيفة.", "Related to work, careers, and workplace communication."],
      [/study|school|university|learn|book|read|exam|teacher|دراس|مدرس|جامع|تعليم|كتاب|اختبار/, "تُستخدم في سياق الدراسة والتعليم واكتساب المعرفة.", "Used in study, education, and learning contexts."],
      [/health|body|medical|doctor|sleep|pain|hospital|صح|جسم|طب|دكتور|نوم|مستشف/, "مرتبطة بالصحة والجسم والعادات اليومية.", "Related to health, the body, and daily habits."],
      [/feel|happy|sad|angry|emotion|mood|fear|excited|مشاعر|شعور|سعيد|حزين|غاضب|عاطف/, "تُستخدم لوصف المشاعر والحالات النفسية والتفاعل مع المواقف.", "Used to describe feelings, moods, and emotional reactions."],
      [/home|house|room|door|bed|table|منزل|بيت|غرف|باب|أثاث/, "تُستخدم لوصف المنزل وتفاصيل المعيشة اليومية داخله.", "Used to describe the home and everyday living inside it."],
      [/time|day|morning|night|week|month|year|hour|early|late|وقت|يوم|صباح|مساء|أسبوع|ساع|زمن/, "تُستخدم للتعبير عن الوقت والفترات الزمنية والمواعيد.", "Used to talk about time, periods, and schedules."],
      [/weather|rain|sun|wind|cold|warm|nature|طقس|جو|مطر|شمس|طبيع/, "مرتبطة بالطقس والأجواء والطبيعة.", "Related to weather, atmosphere, and nature."],
      [/shop|buy|price|money|pay|cost|afford|store|تسوق|شراء|سعر|مال|دفع|تكلف/, "تُستخدم في سياق التسوق والمال والإنفاق.", "Used in shopping, money, and spending contexts."]
    ];
    for (var i = 0; i < topics.length; i++) if (topics[i][0].test(hay)) return isEn() ? topics[i][2] : topics[i][1];
    return isEn()
      ? ('Core meaning: "' + (w.ar || w.en || "") + '" — link it with the example and rule below to remember it.')
      : ("المعنى الأساسي للكلمة هو «" + (w.ar || "") + "» — اربطها بالجملة والقاعدة أدناه لتثبيتها.");
  }

  function buildWordContextBox(w, initiallyHidden) {
    var box = el("div", { class: "b2-word-ctx" });
    if (initiallyHidden) box.hidden = true;
    var posInfo = detectPosInfo(w);
    var head = el("div", { class: "b2-word-ctx-head" });
    head.appendChild(el("div", { class: "b2-word-ctx-title" }, t("عن هذه الكلمة (السياق والقواعد)", "About this word")));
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
    sheet.appendChild(head); sheet.appendChild(body);
    overlay.appendChild(sheet);
    document.body.appendChild(overlay);
    document.body.classList.add("b2-modal-open");
    if (id === "b2QuizModal" && window.VocabUI && window.VocabUI.setFocusMode) window.VocabUI.setFocusMode(true);

    function close() {
      stopAll();
      document.removeEventListener("keydown", onEsc);
      overlay.remove();
      if (!document.querySelector(".b2-overlay") && !document.querySelector(".p-quiet-overlay")) document.body.classList.remove("b2-modal-open");
      if (window.VocabUI && window.VocabUI.refreshLessonBar) window.VocabUI.refreshLessonBar();
      else if (window.VocabUI && window.VocabUI.setFocusMode) window.VocabUI.setFocusMode(false);
      notifyTrendUi();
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
    var target = normSpeech(targetRaw), heard = normSpeech(heardRaw);
    var wrap = el("div", { class: "p-pron-diff", dir: "ltr" });
    if (!target || !heard) return wrap;
    if (target.indexOf(" ") !== -1 || heard.indexOf(" ") !== -1) {
      var tWords = target.split(" "), hWords = heard.split(" ");
      tWords.forEach(function (tw) { wrap.appendChild(el("span", { class: hWords.indexOf(tw) !== -1 ? "p-pron-ok" : "p-pron-miss" }, tw)); });
      return wrap;
    }
    var m = target.length, n = heard.length, dp = [];
    for (var i = 0; i <= m; i++) { dp[i] = []; for (var j = 0; j <= n; j++) dp[i][j] = 0; }
    for (var a = m - 1; a >= 0; a--) {
      for (var b = n - 1; b >= 0; b--) {
        dp[a][b] = target[a] === heard[b] ? (1 + dp[a + 1][b + 1]) : Math.max(dp[a + 1][b], dp[a][b + 1]);
      }
    }
    var x = 0, y = 0;
    while (x < m && y < n) {
      if (target[x] === heard[y]) { wrap.appendChild(el("span", { class: "p-pron-ok" }, target[x])); x += 1; y += 1; }
      else if (dp[x + 1][y] >= dp[x][y + 1]) { wrap.appendChild(el("span", { class: "p-pron-miss" }, target[x])); x += 1; }
      else { wrap.appendChild(el("span", { class: "p-pron-extra" }, heard[y])); y += 1; }
    }
    while (x < m) { wrap.appendChild(el("span", { class: "p-pron-miss" }, target[x])); x += 1; }
    while (y < n) { wrap.appendChild(el("span", { class: "p-pron-extra" }, heard[y])); y += 1; }
    return wrap;
  }

  function checkServerMicPolicy() {
    try {
      var pol = document.permissionsPolicy || document.featurePolicy;
      if (pol && typeof pol.allowsFeature === "function" && !pol.allowsFeature("microphone")) return "BLOCKED_BY_PERMISSIONS_POLICY";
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
    if (code === "BLOCKED_BY_PERMISSIONS_POLICY") return t("سياسة الأمان تمنع المايكروفون.", "Server policy blocks microphone.");
    if (/NotAllowedError|PermissionDeniedError|not-allowed|service-not-allowed/.test(code)) return t("تم رفض إذن المايكروفون — فعّله من إعدادات المتصفح.", "Microphone permission denied.");
    if (/aborted/.test(code)) return t("انقطع التعرّف التلقائي — استخدم زر التسجيل أعلاه.", "Auto check interrupted.");
    if (/NotFoundError|audio-capture/.test(code)) return t("لم يتم العثور على مايكروفون متاح.", "No microphone detected.");
    if (/NotReadableError|TrackStartError/.test(code)) return t("المايكروفون مشغول في تطبيق آخر.", "Microphone busy.");
    if (/no-speech/.test(code)) return t("لم يُلتقط نص واضح — اقترب وتحدث بصوت أعلى قليلاً.", "No clear speech detected.");
    return t("اسمع الكلمة وقارن بنفسك أو أعد التسجيل.", "Listen & compare or retry.");
  }

  /* ============================================================
     محرّك التحدث v14:
     - التشغيل الأساسي عبر AudioContext + AudioBufferSourceNode من عينات PCM الخام
     - فتح/إنعاش AudioContext عند إيقاف التسجيل وعند الضغط على تشغيل أو مقارنة
     - «اسمع الكلمة وقارن بنفسك» يشغّل المرجع -> تسجيلك وراء بعض بسلاسة
     ============================================================ */
  function renderSpeakingQuestion(ctx) {
    cleanupSpeaking(false);
    var stage = ctx.stage, w = ctx.word, m = ctx.method;
    var isArPrompt = (m.id === "s3");
    var isCloze = (m.id === "s7");
    var isBlind = (m.id === "s6");
    var isShadow = (m.id === "s2");
    var isTrio = (m.id === "s8");
    var isGraded = (m.id === "s9");
    var hideAnswerInitially = (isArPrompt || isCloze);

    function maskTargetWord(sent, word) {
      var s = String(sent || "");
      var en = String(word || "").trim();
      if (!en) return s;
      var esc = en.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
      var re = new RegExp("\\b" + esc + "\\b", "i");
      if (re.test(s)) return s.replace(re, "______");
      return s.replace(new RegExp(esc, "i"), "______");
    }

    var trioWords = [w];
    if (isTrio && Array.isArray(ctx.pool)) {
      var usedIds = {};
      usedIds[Q.ensureId(w)] = true;
      var poolCopy = ctx.pool.filter(function (x) {
        var xid = x && Q.ensureId(x);
        return x && x.en && xid && !usedIds[xid];
      });
      while (trioWords.length < 3 && poolCopy.length > 0) {
        var pickIdx = Math.floor(Math.random() * poolCopy.length);
        var picked = poolCopy.splice(pickIdx, 1)[0];
        var pid = Q.ensureId(picked);
        if (!usedIds[pid]) {
          usedIds[pid] = true;
          trioWords.push(picked);
        }
      }
    }

    var refText = isTrio
      ? trioWords.map(function (x) { return x.en; }).join(", ")
      : (isShadow ? (w.example || w.en || "") : (w.en || ""));
    var srTarget = isTrio
      ? trioWords.map(function (x) { return x.en; }).join(" ")
      : (isShadow ? (w.example || w.en || "") : (w.en || ""));

    var promptMain = isArPrompt
      ? (w.ar || w.en)
      : (isCloze
        ? (w.example ? maskTargetWord(w.example, w.en) : (w.ar || ""))
        : (isTrio ? trioWords.map(function (x) { return x.en; }).join(" • ") : (w.en || "")));
    var promptSub = isArPrompt
      ? t("قل الكلمة الإنجليزية المقابلة بصوت واضح", "Say the matching English word aloud")
      : (isCloze
        ? t("انطق الكلمة الناقصة لإكمال الجملة", "Speak the missing word")
        : (isEn() ? (m.howEn || "Pronounce this word clearly") : ("انطق الكلمة بوضوح — " + (m.nameAr || ""))));

    var SR = window.SpeechRecognition || window.webkitSpeechRecognition;

    var card = el("div", { class: "b2-prompt-card" });
    card.appendChild(el("div", { class: "b2-prompt-sub" }, promptSub));
    card.appendChild(el("div", { class: "b2-prompt-big", dir: (isArPrompt || (isCloze && !w.example)) ? "rtl" : "ltr" }, promptMain));
    if (!isArPrompt && !isCloze && !isBlind && !isTrio && w.phonetic) card.appendChild(el("div", { class: "b2-prompt-ph", dir: "ltr" }, w.phonetic));
    if (isCloze && w.exampleAr) card.appendChild(el("div", { class: "b2-prompt-ph" }, w.exampleAr));
    if (isShadow && w.example) card.appendChild(el("div", { class: "b2-prompt-sent", dir: "ltr" }, w.example));
    card.appendChild(buildMasteryLine(w));

    var refRow = el("div", { class: "b2-speak-tools" });
    var listenBtn = el("button", { type: "button", class: "secondary b2-mini-btn" });
    listenBtn.appendChild(icon("headphones", 15));
    listenBtn.appendChild(el("span", null, isBlind ? t("اسمع وقارن", "Listen & Compare") : t("اسمع المرجع", "Reference")));
    listenBtn.addEventListener("click", function () { ctx.speak(refText, getGlobalSpeed()); });
    var slowRate = isGraded ? 0.65 : 0.5;
    var slowBtn = el("button", { type: "button", class: "secondary b2-mini-btn p-ltr-num" }, isGraded ? t("بطيء 0.65x", "Slow 0.65x") : t("بطيء 0.5x", "Slow 0.5x"));
    slowBtn.addEventListener("click", function () { ctx.speak(refText, slowRate); });
    refRow.appendChild(listenBtn); refRow.appendChild(slowBtn);
    card.appendChild(refRow);

    var micBtn = el("button", { type: "button", class: "b2-primary-btn b2-mic-btn" });
    micBtn.appendChild(micSvg(18));
    var micLbl = el("span", null, t("اضغط وسجّل نطقك", "Tap & Record"));
    micBtn.appendChild(micLbl);

    var meterWrap = el("div", { class: "p-mic-meter", hidden: "hidden" });
    var barsWrap = el("div", { class: "p-mic-bars" });
    var barNodes = [];
    for (var bi = 0; bi < 12; bi++) { var bn = el("span", { class: "p-mic-bar" }); barNodes.push(bn); barsWrap.appendChild(bn); }
    var timerEl = el("span", { class: "p-mic-timer p-ltr-num" }, "0.0s");
    meterWrap.appendChild(barsWrap); meterWrap.appendChild(timerEl);

    var statusEl = el("div", { class: "b2-mic-status" }, t("اضغط الزر وانطق الكلمة — سترى تفاعل صوتك مباشرة ثم تسمعه بمدته الحقيقية.", "Tap to record with a live voice meter."));

    var recPlayer = el("div", { class: "p-rec-player", hidden: "hidden" });
    recPlayer.appendChild(el("div", { class: "b2-subhead" }, t("تسجيلك للمقارنة مع النطق المرجعي:", "Your recording:")));
    var recRow = el("div", { class: "p-rec-row" });
    var recPlayBtn = el("button", { type: "button", class: "p-rec-play-btn" }, t("تشغيل ▶", "Play ▶"));
    var recTrack = el("div", { class: "p-rec-track" });
    var recFill = el("div", { class: "p-rec-fill" });
    recTrack.appendChild(recFill);
    var recDurEl = el("span", { class: "p-rec-dur p-ltr-num" }, "0.0s");
    recRow.appendChild(recPlayBtn); recRow.appendChild(recTrack); recRow.appendChild(recDurEl);
    recPlayer.appendChild(recRow);

    var helperRow = el("div", { class: "b2-mic-fallback-bar" });
    var srBtn = null;
    if (SR) {
      srBtn = el("button", { type: "button", class: "secondary b2-mini-btn" }, t("فحص النطق تلقائياً", "Auto Speech Check"));
      helperRow.appendChild(srBtn);
    }
    var compareListenBtn = el("button", { type: "button", class: "secondary b2-mini-btn" }, t("اسمع الكلمة وقارن بنفسك", "Listen & compare"));
    helperRow.appendChild(compareListenBtn);

    var rawErrEl = el("div", { class: "b2-mic-raw", hidden: "hidden" });
    var transcriptEl = el("div", { class: "b2-transcript-box", hidden: "hidden" });
    var diffHolder = el("div", { hidden: "hidden", style: "width:100%" });

    var revealBox = el("div", { class: "b2-reveal-box", hidden: "hidden" });
    revealBox.appendChild(el("div", { class: "b2-reveal-ar", dir: "ltr" }, w.en + " = " + w.ar));

    var selfRow = el("div", { class: "b2-self-row", hidden: "hidden" });
    var okBtn = el("button", { type: "button", class: "secondary b2-self-ok" }, t("نطقتها صحيح", "I said it right"));
    var badBtn = el("button", { type: "button", class: "secondary b2-self-bad" }, t("أحتاج تدريب", "Need practice"));
    okBtn.addEventListener("click", function () { if (!ctx.isDone()) ctx.finish(true, w.en + " = " + w.ar); });
    badBtn.addEventListener("click", function () { if (!ctx.isDone()) ctx.finish(false, w.en + " = " + w.ar); });
    selfRow.appendChild(okBtn); selfRow.appendChild(badBtn);

    var speakCtxBox = buildWordContextBox(w, hideAnswerInitially);
    var skipEval = el("button", { type: "button", class: "secondary b2-mini-btn" }, t("إظهار الكلمة وتقييم ذاتي", "Show answer & self-check"));
    skipEval.addEventListener("click", function () { revealBox.hidden = false; selfRow.hidden = false; speakCtxBox.hidden = false; });

    var modeActive = "none";
    var pcmChunks = [], pcmRate = 44100, mrChunks = [], mrMime = "";
    var recStartMs = 0, savedDurationSec = 0, peakSeen = 0, srBest = "", srErr = "";

    function hasRecordingReady() {
      return Boolean((activeRecordedPcm && activeRecordedPcm.length > 0) || activeRecordedUrl || activeRecordedBlob);
    }

    function showDiff(heardText) {
      while (diffHolder.firstChild) diffHolder.removeChild(diffHolder.firstChild);
      if (!heardText) { diffHolder.hidden = true; return; }
      diffHolder.appendChild(buildPronDiff(srTarget, heardText));
      diffHolder.hidden = false;
    }

    function updateUiState() {
      micBtn.classList.toggle("is-recording", modeActive === "rec");
      micLbl.textContent = modeActive === "rec" ? t("إيقاف التسجيل وحفظه", "Stop Recording") : t("اضغط وسجّل نطقك", "Tap & Record");
      if (srBtn) {
        srBtn.classList.toggle("is-recording", modeActive === "sr");
        srBtn.textContent = modeActive === "sr" ? t("إيقاف الفحص...", "Stop Check") : t("فحص النطق تلقائياً", "Auto Speech Check");
      }
      meterWrap.hidden = (modeActive !== "rec");
    }

    function showSelfCheck(noteText, rawText) {
      if (ctx.isDone()) return;
      if (noteText) statusEl.textContent = noteText;
      if (rawText) { rawErrEl.hidden = false; rawErrEl.textContent = rawText; }
      revealBox.hidden = false; selfRow.hidden = false; speakCtxBox.hidden = false;
    }

    function resetPlayUi() {
      stopPlaybackOnly();
      recFill.style.width = "0%";
      recDurEl.textContent = formatSec(savedDurationSec);
      recPlayBtn.textContent = t("تشغيل ▶", "Play ▶");
      compareListenBtn.classList.remove("is-playing-step");
      compareListenBtn.textContent = t("اسمع الكلمة وقارن بنفسك", "Listen & compare");
    }

    function setupCustomPlayer(blob, durSec, pcmData, sampleRate, peak) {
      revokeRecordedUrl();
      activeRecordedBlob = blob || null;
      activeRecordedPcm = pcmData || null;
      activeRecordedRate = sampleRate || 44100;
      activeRecordedPeak = Number(peak) || 0;
      savedDurationSec = Math.max(0.2, Number(durSec) || 0.2);

      if (blob) {
        activeRecordedUrl = URL.createObjectURL(blob);
        try {
          var pre = new Audio();
          pre.preload = "auto";
          pre.src = activeRecordedUrl;
          pre.load();
          activePreloadedAudio = pre;
        } catch (e) {}
      }

      recFill.style.width = "0%";
      recDurEl.textContent = formatSec(savedDurationSec);
      recPlayBtn.textContent = t("تشغيل ▶", "Play ▶");
      recPlayer.hidden = false;
    }

    function playViaHtmlAudio(onDone) {
      if (!activeRecordedUrl) {
        resetPlayUi();
        if (onDone) onDone();
        return;
      }
      var aud = activePreloadedAudio || new Audio(activeRecordedUrl);
      try { aud.currentTime = 0; } catch (e) {}
      activePlaybackAudio = aud;
      var playStart = Date.now();
      recPlayBtn.textContent = t("إيقاف ■", "Stop ■");

      function finishHtml() {
        stopPlaybackOnly();
        recFill.style.width = "0%";
        recDurEl.textContent = formatSec(savedDurationSec);
        recPlayBtn.textContent = t("تشغيل ▶", "Play ▶");
        if (onDone) onDone();
      }

      aud.onended = finishHtml;
      aud.onerror = function () {
        finishHtml();
        statusEl.textContent = t("تعذر تشغيل التسجيل على هذا الجهاز.", "Playback failed on this device.");
      };

      activePlaybackTimer = setInterval(function () {
        var total = (aud.duration && isFinite(aud.duration) && aud.duration > 0.1) ? aud.duration : savedDurationSec;
        var pos = (aud.currentTime && isFinite(aud.currentTime)) ? aud.currentTime : ((Date.now() - playStart) / 1000);
        recFill.style.width = Math.min(100, Math.max(0, (pos / total) * 100)) + "%";
        recDurEl.textContent = formatSec(Math.min(total, pos));
        if (pos >= total + 0.18 && aud.ended) finishHtml();
      }, 60);

      var p = aud.play();
      if (p && typeof p.catch === "function") {
        p.catch(function () {
          finishHtml();
          statusEl.textContent = t("تأكد من رفع مستوى صوت الجهاز ثم أعد المحاولة.", "Check device volume and tap Play again.");
        });
      }
    }

    function playAudioBufferOnCtx(pCtx, audioBuf, gainVal, onDone) {
      var src = pCtx.createBufferSource();
      src.buffer = audioBuf;
      var gainNode = pCtx.createGain();
      gainNode.gain.value = gainVal;
      src.connect(gainNode);
      gainNode.connect(pCtx.destination);
      activePlaySource = src;

      var dur = Math.max(0.15, Number(audioBuf.duration) || savedDurationSec);
      var playStart = Date.now();
      recPlayBtn.textContent = t("إيقاف ■", "Stop ■");

      var finished = false;
      function finishBuf() {
        if (finished) return;
        finished = true;
        if (activePlaybackTimer) { clearInterval(activePlaybackTimer); activePlaybackTimer = null; }
        try { src.onended = null; src.disconnect(); gainNode.disconnect(); } catch (e) {}
        activePlaySource = null;
        recFill.style.width = "0%";
        recDurEl.textContent = formatSec(savedDurationSec);
        recPlayBtn.textContent = t("تشغيل ▶", "Play ▶");
        if (onDone) onDone();
      }

      src.onended = finishBuf;
      activePlaybackTimer = setInterval(function () {
        var pos = (Date.now() - playStart) / 1000;
        recFill.style.width = Math.min(100, Math.max(0, (pos / dur) * 100)) + "%";
        recDurEl.textContent = formatSec(Math.min(dur, pos));
        if (pos >= dur + 0.25) finishBuf();
      }, 60);

      try {
        src.start(0);
      } catch (eStart) {
        finishBuf();
        playViaHtmlAudio(onDone);
      }
    }

    function playPcmBuffer(onDone) {
      var pCtx = ensurePlayCtx();
      if (!pCtx) { playViaHtmlAudio(onDone); return; }

      var pcm = activeRecordedPcm;
      var sr = Math.max(8000, Math.round(activeRecordedRate || pCtx.sampleRate || 44100));
      var peak = activeRecordedPeak || 0;
      var gainVal = (peak > 0.015 && peak < 0.35) ? Math.min(2.4, 0.55 / peak) : 1.0;

      function startNow() {
        try {
          var buf = pCtx.createBuffer(1, pcm.length, sr);
          var ch = buf.getChannelData(0);
          for (var i = 0; i < pcm.length; i++) ch[i] = pcm[i];
          playAudioBufferOnCtx(pCtx, buf, gainVal, onDone);
        } catch (eBuf) {
          playViaHtmlAudio(onDone);
        }
      }

      if (pCtx.state === "suspended") {
        pCtx.resume().then(startNow, function () { playViaHtmlAudio(onDone); });
      } else {
        startNow();
      }
    }

    function playUserRecording(onDone) {
      if (!hasRecordingReady()) { if (onDone) onDone(); return; }
      stopPlaybackOnly();
      try { if ("speechSynthesis" in window) window.speechSynthesis.cancel(); } catch (e) {}

      if (activeRecordedPcm && activeRecordedPcm.length > 0) {
        playPcmBuffer(onDone);
        return;
      }

      var pCtx = ensurePlayCtx();
      if (pCtx && activeRecordedBlob && typeof activeRecordedBlob.arrayBuffer === "function") {
        activeRecordedBlob.arrayBuffer().then(function (arrBuf) {
          return new Promise(function (resolve, reject) {
            try {
              var maybeP = pCtx.decodeAudioData(arrBuf, resolve, reject);
              if (maybeP && typeof maybeP.then === "function") maybeP.then(resolve, reject);
            } catch (eDec) { reject(eDec); }
          });
        }).then(function (decoded) {
          playAudioBufferOnCtx(pCtx, decoded, 1.0, onDone);
        }).catch(function () {
          playViaHtmlAudio(onDone);
        });
        return;
      }

      playViaHtmlAudio(onDone);
    }

    recPlayBtn.addEventListener("click", function () {
      if (!hasRecordingReady()) return;
      if (activePlaySource || (activePlaybackAudio && !activePlaybackAudio.paused)) {
        resetPlayUi();
        return;
      }
      playUserRecording(null);
    });

    compareListenBtn.addEventListener("click", function () {
      revealBox.hidden = false;
      selfRow.hidden = false;
      speakCtxBox.hidden = false;
      stopPlaybackOnly();
      ensurePlayCtx();
      var mySeq = ++compareSeqId;

      compareListenBtn.classList.add("is-playing-step");
      compareListenBtn.textContent = t("1) النطق المرجعي...", "1) Reference...");

      ctx.speak(refText, getGlobalSpeed()).then(function () {
        if (mySeq !== compareSeqId || ctx.isDone()) return;
        if (!hasRecordingReady()) {
          compareListenBtn.classList.remove("is-playing-step");
          compareListenBtn.textContent = t("اسمع الكلمة وقارن بنفسك", "Listen & compare");
          return;
        }
        compareListenBtn.textContent = t("2) تسجيلك الآن...", "2) Your voice...");
        setTimeout(function () {
          if (mySeq !== compareSeqId || ctx.isDone()) return;
          playUserRecording(function () {
            if (mySeq === compareSeqId) {
              compareListenBtn.classList.remove("is-playing-step");
              compareListenBtn.textContent = t("اسمع الكلمة وقارن بنفسك", "Listen & compare");
            }
          });
        }, 380);
      });
    });

    function finishLocalRecording() {
      ensurePlayCtx();
      if (activeAutoStop) { clearTimeout(activeAutoStop); activeAutoStop = null; }
      var elapsedSec = Math.max(0, (Date.now() - recStartMs) / 1000);
      var hadMr = Boolean(activeRecorder && activeRecorder.state !== "inactive");
      var savedChunks = pcmChunks.slice(), savedRate = pcmRate, savedPeak = peakSeen;
      stopMeterLoop(); stopAudioCaptureNodes();
      modeActive = "none"; updateUiState();

      var finalized = false;
      var onstopFallback = null;
      function finalizeFromData() {
        if (finalized) return;
        finalized = true;
        if (onstopFallback) { clearTimeout(onstopFallback); onstopFallback = null; }
        stopMicStreamOnly();
        var mergedPcm = concatFloat32(savedChunks);
        var wav = encodeWavBlob(savedChunks, savedRate);
        if (mergedPcm && mergedPcm.length > 500) {
          var dur = wav ? wav.durationSec : Math.max(0.2, mergedPcm.length / savedRate);
          setupCustomPlayer(wav ? wav.blob : null, dur, mergedPcm, savedRate, savedPeak);
          showSelfCheck(
            savedPeak < 0.015
              ? t("تم التسجيل (" + formatSec(dur) + ") لكن الصوت منخفض — قرّب المايك.", "Recorded (" + formatSec(dur) + ") — low volume.")
              : t("تم التسجيل (" + formatSec(dur) + ")! اضغط «تشغيل» أو «اسمع الكلمة وقارن بنفسك».", "Recorded (" + formatSec(dur) + ")! Tap Play or Compare.")
          );
          return;
        }
        if (mrChunks.length > 0) {
          var fbBlob = new Blob(mrChunks, { type: mrMime || "audio/webm" });
          if (fbBlob.size > 150) {
            setupCustomPlayer(fbBlob, Math.max(0.2, elapsedSec), null, savedRate, savedPeak);
            showSelfCheck(t("تم التسجيل (" + formatSec(Math.max(0.2, elapsedSec)) + ")!", "Recorded!"));
            return;
          }
        }
        showSelfCheck(elapsedSec < 0.6 ? t("التسجيل قصير جداً — تحدث لثانيتين تقريباً.", "Recording too short.") : t("لم يصل صوت من المايكروفون.", "No audio captured."));
      }

      if (hadMr && activeRecorder) {
        var mrRef = activeRecorder; activeRecorder = null;
        mrRef.onstop = function () { finalizeFromData(); };
        onstopFallback = setTimeout(function () { finalizeFromData(); }, 900);
        try { if (typeof mrRef.requestData === "function") mrRef.requestData(); } catch (e) {}
        try { mrRef.stop(); } catch (e) { finalizeFromData(); }
      } else {
        activeRecorder = null; finalizeFromData();
      }
    }

    function startLocalRecording() {
      stopSpeechRecOnly(); stopMediaRecOnly(); revokeRecordedUrl();
      recPlayer.hidden = true; rawErrEl.hidden = true;
      if (activeAutoStop) { clearTimeout(activeAutoStop); activeAutoStop = null; }
      if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
        showSelfCheck(t("واجهة المايكروفون غير متوفرة.", "Microphone API unavailable.")); return;
      }
      try { if ("speechSynthesis" in window) window.speechSynthesis.cancel(); } catch (e) {}
      statusEl.textContent = t("جاري فتح المايكروفون...", "Opening microphone...");

      navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: true, noiseSuppression: true, autoGainControl: true } })
        .then(function (stream) {
          if (ctx.isDone() || !stage.isConnected) { stream.getTracks().forEach(function (tr) { tr.stop(); }); return; }
          activeMicStream = stream; pcmChunks = []; mrChunks = []; peakSeen = 0; recStartMs = Date.now();
          modeActive = "rec"; updateUiState();
          statusEl.textContent = t("جاري التسجيل... انطق الكلمة وراقب حركة المؤشر، ثم اضغط إيقاف.", "Recording... speak now.");

          var AC = window.AudioContext || window.webkitAudioContext;
          if (AC) {
            try {
              var ac = new AC(); activeAudioCtx = ac;
              if (ac.state === "suspended") ac.resume().catch(function () {});
              pcmRate = ac.sampleRate || 44100;
              var src = ac.createMediaStreamSource(stream); activeSourceNode = src;
              var analyser = ac.createAnalyser(); analyser.fftSize = 64; analyser.smoothingTimeConstant = 0.72;
              activeAnalyser = analyser; src.connect(analyser);

              var proc = ac.createScriptProcessor(4096, 1, 1); activeProcessor = proc;
              proc.onaudioprocess = function (ev) {
                if (modeActive !== "rec") return;
                var inp = ev.inputBuffer.getChannelData(0), copy = new Float32Array(inp.length);
                for (var k = 0; k < inp.length; k++) { copy[k] = inp[k]; var ab = Math.abs(inp[k]); if (ab > peakSeen) peakSeen = ab; }
                pcmChunks.push(copy);
              };
              var zero = ac.createGain(); zero.gain.value = 0; activeZeroGain = zero;
              src.connect(proc); proc.connect(zero); zero.connect(ac.destination);

              var freqData = new Uint8Array(analyser.frequencyBinCount);
              function drawMeter() {
                if (modeActive !== "rec" || !activeAnalyser) return;
                analyser.getByteFrequencyData(freqData);
                for (var bi = 0; bi < barNodes.length; bi++) {
                  var val = freqData[bi % freqData.length] || 0;
                  barNodes[bi].style.height = Math.max(6, Math.min(28, 6 + Math.round((val / 255) * 22))) + "px";
                }
                activeMeterRaf = requestAnimationFrame(drawMeter);
              }
              drawMeter();
            } catch (eAc) {}
          }

          if (typeof MediaRecorder !== "undefined") {
            try {
              mrMime = pickRecorderMime();
              var rec = mrMime ? new MediaRecorder(stream, { mimeType: mrMime }) : new MediaRecorder(stream);
              activeRecorder = rec;
              rec.ondataavailable = function (ev) { if (ev.data && ev.data.size > 0) mrChunks.push(ev.data); };
              try { rec.start(250); } catch (eS) { rec.start(); }
            } catch (eMr) {}
          }

          activeMeterTimer = setInterval(function () { if (modeActive === "rec") timerEl.textContent = formatSec((Date.now() - recStartMs) / 1000); }, 100);
          activeAutoStop = setTimeout(function () { if (modeActive === "rec") finishLocalRecording(); }, 7000);
        })
        .catch(function (err) {
          modeActive = "none"; updateUiState();
          var en = (err && err.name) || "Error";
          showSelfCheck(explainMicHint(en), "RAW: " + en);
        });
    }

    function finishSrCheck() {
      if (activeAutoStop) { clearTimeout(activeAutoStop); activeAutoStop = null; }
      stopSpeechRecOnly(); modeActive = "none"; updateUiState();
      var target = normSpeech(srTarget), heard = normSpeech(srBest);
      if (heard) showDiff(srBest);
      if (heard && target && (heard === target || heard.indexOf(target) !== -1)) {
        revealBox.hidden = false; speakCtxBox.hidden = false; statusEl.textContent = t("ممتاز! تم التعرّف على نطقك: ", "Matched: ") + srBest;
        ctx.finish(true, w.en + " — " + w.ar); return;
      }
      if (srErr) showSelfCheck(explainMicHint(srErr));
      else if (heard) showSelfCheck(t("سمعت: «" + srBest + "»", "Heard: \"" + srBest + "\"."));
      else showSelfCheck(t("لم يُلتقط نص واضح — استخدم زر التسجيل أعلاه.", "No clear speech match."));
    }

    function startSrCheck() {
      if (!SR) return;
      stopMediaRecOnly(); stopSpeechRecOnly(); revokeRecordedUrl();
      recPlayer.hidden = true; rawErrEl.hidden = true; transcriptEl.hidden = true; transcriptEl.textContent = ""; diffHolder.hidden = true;
      srBest = ""; srErr = ""; modeActive = "sr"; updateUiState();
      statusEl.textContent = t("استمع الآن... انطق الكلمة بوضوح.", "Listening...");
      var wasSpeaking = false;
      try { if ("speechSynthesis" in window && (window.speechSynthesis.speaking || window.speechSynthesis.pending)) { wasSpeaking = true; window.speechSynthesis.cancel(); } } catch (e) {}
      activeSrDelay = setTimeout(function () {
        if (ctx.isDone() || modeActive !== "sr") return;
        try {
          var st = (window.VocabB2 && window.VocabB2.getState) ? window.VocabB2.getState() : null;
          var rec = new SR(); activeRec = rec; rec.lang = (st && st.audio && st.audio.accent === "UK") ? "en-GB" : "en-US"; rec.continuous = false; rec.interimResults = true; rec.maxAlternatives = 5;
          rec.onresult = function (ev) {
            var full = "";
            for (var i = 0; i < ev.results.length; i++) {
              for (var j = 0; j < ev.results[i].length; j++) {
                var cand = ev.results[i][j].transcript || "";
                if (normSpeech(cand).indexOf(normSpeech(srTarget)) !== -1) { full = cand; break; }
                if (!full) full = cand;
              }
            }
            if (full) {
              srBest = full.trim(); transcriptEl.hidden = false; transcriptEl.textContent = t("ما التقطه المتصفح: ", "Heard: ") + srBest; showDiff(srBest);
              if (normSpeech(srBest).indexOf(normSpeech(srTarget)) !== -1) finishSrCheck();
            }
          };
          rec.onerror = function (ev) { srErr = (ev && ev.error) || "unknown"; };
          rec.onend = function () { activeRec = null; if (modeActive === "sr") finishSrCheck(); };
          rec.start();
          activeAutoStop = setTimeout(function () { if (modeActive === "sr") finishSrCheck(); }, 6500);
        } catch (err) { srErr = (err && err.name) || "sr-start-failed"; finishSrCheck(); }
      }, wasSpeaking ? 240 : 80);
    }

    micBtn.addEventListener("click", function () { if (!ctx.isDone()) { if (modeActive === "rec") finishLocalRecording(); else startLocalRecording(); } });
    if (srBtn) srBtn.addEventListener("click", function () { if (!ctx.isDone()) { if (modeActive === "sr") finishSrCheck(); else startSrCheck(); } });

    var policyStatus = checkServerMicPolicy();
    if (policyStatus !== "OK") showSelfCheck(explainMicHint(policyStatus));

    stage.appendChild(card); stage.appendChild(speakCtxBox);
    stage.appendChild(micBtn); stage.appendChild(meterWrap); stage.appendChild(statusEl);
    stage.appendChild(recPlayer); stage.appendChild(helperRow); stage.appendChild(rawErrEl);
    stage.appendChild(transcriptEl); stage.appendChild(diffHolder); stage.appendChild(revealBox);
    stage.appendChild(selfRow); stage.appendChild(skipEval);
  }

  function openMethodsManager() {
    var prefs = loadPrefs(), activeSkill = "reading";
    var modal = createModal("b2MethodsModal", t("طرق السؤال", "Question Methods"));
    var warnEl = el("div", { class: "b2-mute-banner", hidden: "hidden" });
    var muteBanner = el("div", { class: "b2-mute-banner", hidden: "hidden" });
    var presetWrap = el("div", { class: "b2-presets" });
    presetWrap.appendChild(el("div", { class: "b2-subhead" }, t("قوالب جاهزة:", "Quick Presets:")));
    var presetRow = el("div", { class: "b2-preset-row" }); presetWrap.appendChild(presetRow);
    var skillHead = el("div", { class: "b2-subhead" }, t("التحكم الكامل بالفئات:", "Toggle entire skill groups:"));
    var skillGrid = el("div", { class: "b2-skill-grid" });
    var countNote = el("div", { class: "b2-count-note p-ltr-num" });
    var listWrap = el("div", { class: "b2-method-list" });

    function showWarn(txt) { warnEl.textContent = txt; warnEl.hidden = false; setTimeout(function () { warnEl.hidden = true; }, 3500); }
    function refreshMute() {
      while (muteBanner.firstChild) muteBanner.removeChild(muteBanner.firstChild);
      var muted = [];
      if (isMuted(prefs, "listening")) muted.push(t("الاستماع", "Listening"));
      if (isMuted(prefs, "speaking")) muted.push(t("التحدث", "Speaking"));
      if (!muted.length) { muteBanner.hidden = true; return; }
      muteBanner.hidden = false;
      muteBanner.appendChild(el("span", null, t("تم تأجيل: ", "Temporarily skipped: ") + muted.join(" / ") + t(" (2h).", " (2h).")));
      var resume = el("button", { type: "button", class: "secondary b2-mini-btn" }, t("إلغاء التأجيل", "Resume Now"));
      resume.addEventListener("click", function () { prefs.muteUntil.listening = 0; prefs.muteUntil.speaking = 0; savePrefs(prefs); refreshMute(); });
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
        var allOn = onCount === skMethods.length, allOff = onCount === 0;
        var card = el("div", { class: "b2-skill-card" + (sk.id === activeSkill ? " is-selected" : "") + (allOff ? " is-off" : "") });
        var openBtn = el("button", { type: "button", class: "b2-skill-open" });
        openBtn.appendChild(el("span", { class: "b2-skill-title" }, isEn() ? sk.en : sk.ar));
        openBtn.appendChild(el("span", { class: "b2-skill-cnt p-ltr-num" }, onCount + " / " + skMethods.length));
        openBtn.addEventListener("click", function () { activeSkill = sk.id; renderSkillGrid(); renderList(); });
        var catToggle = el("button", { type: "button", class: "b2-cat-toggle" + (allOn ? " is-on" : (allOff ? " is-off" : " is-partial")), "aria-pressed": allOff ? "false" : "true" }, allOn ? t("مفعّلة كاملة", "All On") : (allOff ? t("موقفة كاملة", "All Off") : t("جزئي", "Partial")));
        catToggle.addEventListener("click", function () {
          var turnOn = allOff || !allOn;
          if (!turnOn && METHODS.filter(function (m) { return m.skill !== sk.id && Boolean(prefs.enabled[m.id]); }).length === 0) { showWarn(t("لا يمكن إيقاف جميع المهارات الأربع معاً.", "Keep at least one skill enabled.")); return; }
          skMethods.forEach(function (m) { prefs.enabled[m.id] = turnOn; });
          savePrefs(prefs); renderSkillGrid(); renderList();
        });
        card.appendChild(openBtn); card.appendChild(catToggle); skillGrid.appendChild(card);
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
        var help = el("button", { type: "button", class: "secondary icon-only b2-mini-icon", title: t("شرح الطريقة", "Method info") });
        help.appendChild(icon("help", 16));
        var tog = el("button", { type: "button", class: "b2-toggle" + (prefs.enabled[m.id] ? " is-on" : ""), "aria-pressed": prefs.enabled[m.id] ? "true" : "false" }, prefs.enabled[m.id] ? t("مفعّل", "On") : t("موقف", "Off"));
        var exp = el("div", { class: "b2-method-explain", hidden: "hidden" }); exp.appendChild(buildExplain(m));
        help.addEventListener("click", function () { exp.hidden = !exp.hidden; });
        tog.addEventListener("click", function () {
          var cur = Boolean(prefs.enabled[m.id]);
          if (cur && METHODS.filter(function (x) { return Boolean(prefs.enabled[x.id]); }).length <= 1) { showWarn(t("لا يمكن إيقاف آخر طريقة.", "Keep at least one method.")); return; }
          prefs.enabled[m.id] = !cur; savePrefs(prefs); renderSkillGrid(); renderList();
        });
        acts.appendChild(help); acts.appendChild(tog); top.appendChild(info); top.appendChild(acts);
        card.appendChild(top); card.appendChild(exp); listWrap.appendChild(card);
      });
      updateCount();
    }
    Object.keys(PRESETS).forEach(function (pk) {
      var p = PRESETS[pk];
      var b = el("button", { type: "button", class: "secondary b2-preset-btn" }, isEn() ? p.en : p.ar);
      b.addEventListener("click", function () {
        if (p.disableSkills) METHODS.forEach(function (m) { prefs.enabled[m.id] = p.disableSkills.indexOf(m.skill) === -1; });
        else if (p.ids) METHODS.forEach(function (m) { prefs.enabled[m.id] = p.ids.indexOf(m.id) !== -1; });
        savePrefs(prefs); renderSkillGrid(); renderList();
      });
      presetRow.appendChild(b);
    });
    modal.body.appendChild(warnEl); modal.body.appendChild(muteBanner); modal.body.appendChild(presetWrap);
    modal.body.appendChild(skillHead); modal.body.appendChild(skillGrid); modal.body.appendChild(countNote); modal.body.appendChild(listWrap);
    refreshMute(); renderSkillGrid(); renderList();
  }

  function buildCountPicker(wordLen, onChange) {
    var wrap = el("div", { class: "b2-count-picker" });
    wrap.appendChild(el("div", { class: "b2-subhead" }, t("عدد أسئلة الجلسة:", "Number of questions:")));
    var row = el("div", { class: "b2-count-pills", dir: "ltr" });
    var cur = getSavedCountPref();
    var choices = [{ v: 5, label: "5" }, { v: 10, label: "10" }, { v: 15, label: "15" }, { v: 20, label: "20" }, { v: "all", label: t("الكل", "All") + " (" + wordLen + ")" }];
    var customInput = makeNumInput({ min: "1", max: "200", placeholder: t("مخصّص", "Custom"), value: (cur !== "all" && [5, 10, 15, 20].indexOf(cur) === -1) ? String(cur) : "" });
    function syncActive() {
      Array.prototype.slice.call(row.querySelectorAll("button")).forEach(function (b) {
        var bv = b.dataset.val === "all" ? "all" : parseInt(b.dataset.val, 10);
        b.classList.toggle("is-active", bv === cur);
      });
    }
    choices.forEach(function (ch) {
      var b = el("button", { type: "button", class: "secondary b2-count-pill p-ltr-num", "data-val": String(ch.v) }, ch.label);
      b.addEventListener("click", function () { cur = ch.v; customInput.value = ""; saveCountPref(cur); syncActive(); if (onChange) onChange(cur); });
      row.appendChild(b);
    });
    customInput.addEventListener("input", function () { var v = parseInt(toEnDigits(customInput.value), 10); if (v >= 1 && v <= 200) { cur = v; saveCountPref(cur); syncActive(); if (onChange) onChange(cur); } });
    syncActive(); row.appendChild(customInput); wrap.appendChild(row);
    return { el: wrap, getCount: function () { return resolveCount(cur, wordLen); } };
  }

  function openCountLaunchModal(words, title, useSmartShuffle) {
    var list = (words && words.length) ? words : null;
    if (!list) {
      var lw = getLessonWords();
      var sel = selectedByLesson[lessonKey()] || [];
      list = (!useSmartShuffle && sel.length) ? lw.filter(function (w) { return sel.indexOf(Q.ensureId(w)) !== -1; }) : lw;
      if (!list.length) list = lw;
    }
    if (!list || !list.length) {
      if (window.VocabUI && window.VocabUI.showToast) window.VocabUI.showToast(t("افتح درساً يحتوي كلمات أولاً", "Open a lesson with words first"));
      return;
    }
    var modal = createModal("b2CountModal", title || t("اختر عدد أسئلة الدرس", "Choose Quiz Length"));
    modal.body.appendChild(el("div", { class: "b2-count-note p-ltr-num" }, t("عدد كلمات الجلسة المتاحة: ", "Available words: ") + list.length));
    var picker = buildCountPicker(list.length, null);
    var goBtn = el("button", { type: "button", class: "b2-primary-btn b2-next-btn" }, t("ابدأ الجلسة الآن", "Start Session"));
    goBtn.addEventListener("click", function () {
      var n = picker.getCount(); modal.close();
      startSession({ mode: "practice", title: title || t("تدريب الدرس", "Lesson Practice"), words: useSmartShuffle ? smartShuffleWords(list) : list, smartOrder: Boolean(useSmartShuffle), allPool: getLevelPool(), count: n });
    });
    modal.body.appendChild(picker.el); modal.body.appendChild(goBtn);
  }

  function openWordPicker() {
    var words = getLessonWords();
    if (!words.length) return;
    var key = lessonKey(), chosenSet = new Set(selectedByLesson[key] || []);
    var st = window.VocabB2 && window.VocabB2.getState ? window.VocabB2.getState() : { ratings: {} };
    var modal = createModal("b2PickerModal", t("تحديد كلمات معيّنة", "Select Specific Words"));
    var bar = el("div", { class: "b2-picker-bar" });
    var allBtn = el("button", { type: "button", class: "secondary b2-mini-btn" }, t("تحديد الكل", "Select All"));
    var clrBtn = el("button", { type: "button", class: "secondary b2-mini-btn" }, t("مسح التحديد", "Clear"));
    var hardBtn = el("button", { type: "button", class: "secondary b2-mini-btn" }, t("الصعبة/الجديدة فقط", "Hard / New"));
    bar.appendChild(allBtn); bar.appendChild(clrBtn); bar.appendChild(hardBtn);
    var grid = el("div", { class: "b2-picker-grid" }), items = [];
    function sync() { selectedByLesson[key] = Array.from(chosenSet); }
    words.forEach(function (w) {
      var wid = Q.ensureId(w), lbl = el("label", { class: "b2-pick-item" }), cb = el("input", { type: "checkbox" });
      cb.checked = chosenSet.has(wid);
      cb.addEventListener("change", function () { if (cb.checked) chosenSet.add(wid); else chosenSet.delete(wid); sync(); });
      var rating = (st && st.ratings && st.ratings[wid]) || "";
      lbl.appendChild(cb); lbl.appendChild(el("span", { class: "b2-rating-dot r-" + (rating || "none") }));
      lbl.appendChild(el("span", { class: "b2-pick-en" }, w.en)); lbl.appendChild(el("span", { class: "b2-pick-ar" }, w.ar)); lbl.appendChild(buildTagBadge(w));
      grid.appendChild(lbl); items.push({ wid: wid, cb: cb, rating: rating });
    });
    allBtn.addEventListener("click", function () { items.forEach(function (x) { x.cb.checked = true; chosenSet.add(x.wid); }); sync(); });
    clrBtn.addEventListener("click", function () { items.forEach(function (x) { x.cb.checked = false; chosenSet.delete(x.wid); }); sync(); });
    hardBtn.addEventListener("click", function () { chosenSet.clear(); items.forEach(function (x) { var ok = x.rating !== "green"; x.cb.checked = ok; if (ok) chosenSet.add(x.wid); }); sync(); });
    var picker = buildCountPicker(words.length, null);
    var foot = el("div", { class: "b2-picker-foot" });
    var qBtn = el("button", { type: "button", class: "b2-primary-btn" }, t("اختبر المحددة الآن", "Quiz Selected"));
    var aBtn = el("button", { type: "button", class: "secondary" }, t("استماع تلقائي", "Smart Audio"));
    qBtn.addEventListener("click", function () {
      var pick = words.filter(function (w) { return chosenSet.has(Q.ensureId(w)); });
      var use = pick.length ? pick : words;
      modal.close();
      startSession({ mode: "practice", title: pick.length ? t("جلسة الكلمات المحددة", "Selected Words Quiz") : t("جلسة الدرس", "Lesson Quiz"), words: use, allPool: getLevelPool(), count: resolveCount(getSavedCountPref(), use.length) });
    });
    aBtn.addEventListener("click", function () { var pick = words.filter(function (w) { return chosenSet.has(Q.ensureId(w)); }); modal.close(); openSmartReview(pick.length ? pick : words); });
    foot.appendChild(qBtn); foot.appendChild(aBtn);
    modal.body.appendChild(bar); modal.body.appendChild(grid); modal.body.appendChild(picker.el); modal.body.appendChild(foot);
  }

  function openSmartReview(overrideWords) {
    var deck = (overrideWords && overrideWords.length) ? overrideWords.slice() : collectMistakeEntries().map(function (e) { return e.wordObj; });
    if (!deck.length) deck = getLessonWords();
    if (!deck.length) return;
    var modal = createModal("b2SmartAudioModal", t("الاستماع التلقائي والتكرار", "Smart Auto Audio"));
    var idx = 0, curRep = 0, playing = false, includeAr = true, speed = getGlobalSpeed(), repeatCount = getSavedRepeatPref(), sleepMode = "after_repeats";
    smartStop = false;

    var card = el("div", { class: "b2-smart-card" });
    var tagHolder = el("div"), enTxt = el("div", { class: "b2-smart-en", dir: "ltr" }, deck[0].en), phTxt = el("div", { class: "b2-smart-ph", dir: "ltr" }, deck[0].phonetic || ""), arTxt = el("div", { class: "b2-smart-ar" }, deck[0].ar), statHolder = el("div", { style: "width:100%" });
    card.appendChild(tagHolder); card.appendChild(enTxt); card.appendChild(phTxt); card.appendChild(arTxt); card.appendChild(statHolder);
    var ctxHolder = el("div", { style: "width:100%" });
    function paintCtxAndMeta() {
      while (tagHolder.firstChild) tagHolder.removeChild(tagHolder.firstChild); tagHolder.appendChild(buildTagBadge(deck[idx]));
      while (statHolder.firstChild) statHolder.removeChild(statHolder.firstChild); statHolder.appendChild(buildMasteryLine(deck[idx]));
      while (ctxHolder.firstChild) ctxHolder.removeChild(ctxHolder.firstChild); ctxHolder.appendChild(buildWordContextBox(deck[idx], false));
    }
    var quietStatus = el("div", { class: "b2-smart-quiet-status p-ltr-num", dir: "ltr" });
    var ctrls = el("div", { class: "b2-smart-controls" });
    var prevBtn = el("button", { type: "button", class: "secondary icon-only", "aria-label": t("السابق", "Previous") }); prevBtn.appendChild(icon("prev", 20));
    var playBtn = el("button", { type: "button", class: "b2-primary-btn b2-play-big" });
    var nextBtn = el("button", { type: "button", class: "secondary icon-only", "aria-label": t("التالي", "Next") }); nextBtn.appendChild(icon("next", 20));
    ctrls.appendChild(prevBtn); ctrls.appendChild(playBtn); ctrls.appendChild(nextBtn);
    var optsRow = el("div", { class: "b2-smart-opts" });
    var repeatOneBtn = el("button", { type: "button", class: "secondary b2-mini-btn p-repeat-word-btn" }, t("أعد الكلمة فقط", "Repeat word"));
    var speedBtn = el("button", { type: "button", class: "secondary b2-mini-btn" }); paintSpeedBtn(speedBtn, speed);
    var arBtn = el("button", { type: "button", class: "secondary b2-mini-btn" }, t("المعنى العربي: مفعّل", "Arabic Audio: On"));
    optsRow.appendChild(repeatOneBtn); optsRow.appendChild(speedBtn); optsRow.appendChild(arBtn);

    var repBox = el("div", { class: "b2-count-picker" }); repBox.appendChild(el("div", { class: "b2-subhead" }, t("عدد مرات تكرار كل كلمة:", "Repeats per word:")));
    var repRow = el("div", { class: "b2-count-pills", dir: "ltr" });
    var repInput = makeNumInput({ min: "1", max: "500", placeholder: t("مخصّص", "Custom"), value: [1, 2, 3, 5, 10].indexOf(repeatCount) === -1 ? String(repeatCount) : "" });
    function paintQuiet(extra) {
      var sleepLabel = sleepMode === "after_repeats" ? t("يغلق بعد الانتهاء", "stops after repeats") : (sleepMode === "off" ? t("بدون إغلاق", "no timer") : (sleepMode + " min"));
      quietStatus.textContent = toEnDigits((extra ? (extra + " — ") : "") + (idx + 1) + " / " + deck.length + "  •  " + (curRep > 0 ? ("Repeat " + curRep + "/" + repeatCount) : ("x" + repeatCount)) + "  •  " + sleepLabel);
    }
    function syncRepPills() { Array.prototype.slice.call(repRow.querySelectorAll("button")).forEach(function (b) { b.classList.toggle("is-active", parseInt(b.dataset.rep, 10) === repeatCount); }); paintQuiet(); }
    [1, 2, 3, 5, 10].forEach(function (n) {
      var b = el("button", { type: "button", class: "secondary b2-count-pill p-ltr-num", "data-rep": String(n) }, n + "x");
      b.addEventListener("click", function () { repeatCount = n; repInput.value = ""; saveRepeatPref(n); syncRepPills(); });
      repRow.appendChild(b);
    });
    repInput.addEventListener("input", function () { var v = parseInt(toEnDigits(repInput.value), 10); if (v >= 1 && v <= 500) { repeatCount = v; saveRepeatPref(v); syncRepPills(); } });
    repRow.appendChild(repInput); repBox.appendChild(repRow);

    var sleepBox = el("div", { class: "b2-count-picker" }); sleepBox.appendChild(el("div", { class: "b2-subhead" }, t("مؤقت الإغلاق:", "Sleep timer:")));
    var sleepRow = el("div", { class: "b2-count-pills", dir: "ltr" });
    function armSleepTimer() {
      if (smartSleepTimer) { clearTimeout(smartSleepTimer); smartSleepTimer = null; }
      if (playing && (sleepMode === "5" || sleepMode === "15" || sleepMode === "30")) smartSleepTimer = setTimeout(function () { stopPlayback(t("انتهى مؤقت الإغلاق", "Sleep timer finished")); }, parseInt(sleepMode, 10) * 60000);
    }
    function syncSleepPills() { Array.prototype.slice.call(sleepRow.querySelectorAll("button")).forEach(function (b) { b.classList.toggle("is-active", b.dataset.sl === sleepMode); }); paintQuiet(); }
    [{ id: "off", label: t("بدون إغلاق", "Off") }, { id: "after_repeats", label: t("بعد انتهاء التكرار", "After repeats") }, { id: "5", label: t("5 دقائق", "5 min") }, { id: "15", label: t("15 دقيقة", "15 min") }, { id: "30", label: t("30 دقيقة", "30 min") }].forEach(function (sc) {
      var b = el("button", { type: "button", class: "secondary b2-count-pill", "data-sl": sc.id }, sc.label);
      b.addEventListener("click", function () { sleepMode = sc.id; syncSleepPills(); armSleepTimer(); });
      sleepRow.appendChild(b);
    });
    sleepBox.appendChild(sleepRow);

    function showCard() { var w = deck[idx]; enTxt.textContent = w.en; phTxt.textContent = w.phonetic || ""; arTxt.textContent = w.ar; paintCtxAndMeta(); paintQuiet(); }
    function setPlayUi(on) { playing = on; while (playBtn.firstChild) playBtn.removeChild(playBtn.firstChild); playBtn.appendChild(icon(on ? "pause" : "play", 20)); playBtn.appendChild(el("span", null, on ? t("إيقاف مؤقت", "Pause") : t("تشغيل", "Play"))); }
    function stopPlayback(note) { smartRunId += 1; setPlayUi(false); curRep = 0; if (smartTimer) { clearTimeout(smartTimer); smartTimer = null; } if (smartSleepTimer) { clearTimeout(smartSleepTimer); smartSleepTimer = null; } try { if ("speechSynthesis" in window) window.speechSynthesis.cancel(); } catch (e) {} paintQuiet(note); }
    function wait(ms, runId) { return new Promise(function (res) { smartTimer = setTimeout(function () { res(runId === smartRunId && playing && !smartStop); }, ms); }); }
    function playDeckFromCurrent(runId, startRepNum) {
      if (runId !== smartRunId || !playing || smartStop) return;
      var w = deck[idx]; showCard();
      var chain = Promise.resolve(true);
      for (var r = Math.max(1, Math.min(repeatCount, startRepNum || 1)); r <= repeatCount; r++) {
        (function (repNum) {
          chain = chain.then(function (ok) { if (!ok || runId !== smartRunId || !playing || smartStop) return false; curRep = repNum; paintQuiet(); return speakNow(w.en, speed).then(function () { return wait(repNum < repeatCount ? 450 : 500, runId); }); });
        })(r);
      }
      chain.then(function (ok) {
        if (!ok || runId !== smartRunId || !playing || smartStop) return false;
        if (includeAr && w.ar) return speakNow(w.ar, 1.0, "ar-SA").then(function () { return wait(700, runId); });
        return wait(550, runId);
      }).then(function (ok) {
        if (!ok || runId !== smartRunId || !playing || smartStop) return;
        if (idx === deck.length - 1 && sleepMode === "after_repeats") { stopPlayback(t("اكتملت التكرارات — أُغلق تلقائياً", "Repeats complete")); return; }
        idx = (idx + 1) % deck.length; curRep = 0; playDeckFromCurrent(runId, 1);
      });
    }
    setPlayUi(false); paintCtxAndMeta(); syncRepPills(); syncSleepPills();
    enTxt.addEventListener("click", function (ev) { ev.stopPropagation(); speakNow(deck[idx].en, speed); });
    repeatOneBtn.addEventListener("click", function () {
      var savedRep = Math.max(1, curRep || 1);
      if (playing) { smartRunId += 1; var myId = smartRunId; speakNow(deck[idx].en, speed).then(function () { if (myId === smartRunId && playing && !smartStop) playDeckFromCurrent(myId, savedRep); }); }
      else speakNow(deck[idx].en, speed);
    });
    playBtn.addEventListener("click", function () { if (playing) stopPlayback(); else { smartStop = false; smartRunId += 1; setPlayUi(true); armSleepTimer(); playDeckFromCurrent(smartRunId, 1); } });
    prevBtn.addEventListener("click", function () { idx = (idx - 1 + deck.length) % deck.length; curRep = 0; showCard(); if (playing) { smartRunId += 1; playDeckFromCurrent(smartRunId, 1); } });
    nextBtn.addEventListener("click", function () { idx = (idx + 1) % deck.length; curRep = 0; showCard(); if (playing) { smartRunId += 1; playDeckFromCurrent(smartRunId, 1); } });
    speedBtn.addEventListener("click", function () { speed = nextSpeedStep(speed); saveGlobalSpeed(speed); paintSpeedBtn(speedBtn, speed); });
    arBtn.addEventListener("click", function () { includeAr = !includeAr; arBtn.textContent = includeAr ? t("المعنى العربي: مفعّل", "Arabic Audio: On") : t("المعنى العربي: موقوف", "Arabic Audio: Off"); });
    modal.body.appendChild(card); modal.body.appendChild(quietStatus); modal.body.appendChild(ctxHolder); modal.body.appendChild(ctrls); modal.body.appendChild(optsRow); modal.body.appendChild(repBox); modal.body.appendChild(sleepBox);
  }

  function openQuietReview(overrideWords) {
    var prev = document.getElementById("pQuietOverlay"); if (prev) prev.remove();
    stopAll(); quietStop = false;
    var cfg = loadQuietCfg();
    var overlay = el("div", { id: "pQuietOverlay", class: "p-quiet-overlay" + (cfg.lightMode ? " is-quiet-light" : ""), role: "dialog", "aria-modal": "true" });
    var head = el("div", { class: "p-quiet-head" });
    head.appendChild(el("div", { class: "p-quiet-title" }, t("المراجعة الصامتة — كلمات تحتاج مراجعة", "Quiet Review — Words to Review")));
    var headActs = el("div", { class: "p-quiet-head-acts" });
    var themeBtn = el("button", { type: "button", class: "secondary" }, cfg.lightMode ? t("وضع ليلي", "Dark") : t("وضع فاتح", "Light"));
    themeBtn.addEventListener("click", function () {
      cfg.lightMode = !cfg.lightMode; saveQuietCfg(cfg);
      overlay.classList.toggle("is-quiet-light", cfg.lightMode);
      themeBtn.textContent = cfg.lightMode ? t("وضع ليلي", "Dark") : t("وضع فاتح", "Light");
    });
    var closeBtn = el("button", { type: "button", class: "secondary p-quiet-close", "aria-label": t("إغلاق", "Close") }, t("إغلاق", "Close"));
    headActs.appendChild(themeBtn); headActs.appendChild(closeBtn); head.appendChild(headActs);
    var shell = el("div", { class: "p-quiet-shell" });
    overlay.appendChild(head); overlay.appendChild(shell);
    document.body.appendChild(overlay); document.body.classList.add("b2-modal-open");

    function close() {
      quietStop = true; quietRunId += 1;
      if (quietTimer) { clearTimeout(quietTimer); quietTimer = null; }
      try { if ("speechSynthesis" in window) window.speechSynthesis.cancel(); } catch (e) {}
      overlay.remove();
      if (!document.querySelector(".b2-overlay") && !document.querySelector(".p-quiet-overlay")) document.body.classList.remove("b2-modal-open");
      if (window.VocabUI && window.VocabUI.refreshLessonBar) window.VocabUI.refreshLessonBar();
    }
    closeBtn.addEventListener("click", close);

    function resolveDeck(mistakeEntries) {
      var lessonW = getLessonWords(), base;
      if (overrideWords && overrideWords.length && cfg.source === "lesson") base = overrideWords;
      else if (cfg.source === "hard") { base = mistakeEntries.map(function (e) { return e.wordObj; }); if (!base.length) base = lessonW.length ? lessonW : getAllAvailableWords(); }
      else if (cfg.source === "lesson" && lessonW.length) base = lessonW;
      else base = getAllAvailableWords();
      var n = cfg.count === "all" ? base.length : Math.min(base.length, Math.max(1, parseInt(toEnDigits(cfg.count), 10) || 10));
      return base.slice(0, n);
    }

    function renderSetup() {
      while (shell.firstChild) shell.removeChild(shell.firstChild);
      var box = el("div", { class: "p-quiet-setup" });
      var mistakeEntries = collectMistakeEntries();
      var mBox = el("div", { class: "p-quiet-mistakes-box" });
      mBox.appendChild(el("div", { class: "b2-subhead p-ltr-num" }, mistakeEntries.length > 0 ? toEnDigits(t("الكلمات التي أخطأت فيها (", "Words you missed (") + mistakeEntries.length + ")") : t("سجلك نظيف — لا توجد أخطاء مسجلة حالياً", "All clear")));
      if (mistakeEntries.length > 0) {
        var mList = el("div", { class: "p-quiet-mistakes-list" });
        mistakeEntries.forEach(function (entry) {
          var row = el("div", { class: "p-quiet-mistake-row", title: t("اضغط لسماع النطق", "Tap to hear") });
          var main = el("div", { class: "p-quiet-m-main" });
          main.appendChild(el("span", { class: "p-quiet-m-word", dir: "ltr" }, entry.en));
          if (entry.ar) main.appendChild(el("span", { class: "p-quiet-m-ar" }, entry.ar));
          row.appendChild(main); row.appendChild(el("span", { class: "p-quiet-m-cnt p-ltr-num" }, toEnDigits(entry.count + "x")));
          row.addEventListener("click", function () { row.classList.add("p-speaking-flash"); setTimeout(function () { row.classList.remove("p-speaking-flash"); }, 600); speakNow(entry.en, cfg.speed); });
          mList.appendChild(row);
        });
        mBox.appendChild(mList);
      }
      box.appendChild(mBox);

      var srcBox = el("div", { class: "b2-count-picker" }); srcBox.appendChild(el("div", { class: "b2-subhead" }, t("نطاق المراجعة:", "Review scope:")));
      var srcRow = el("div", { class: "b2-count-pills" }), sources = [{ id: "hard", label: t("الأخطاء فقط", "Mistakes Only") }];
      if (getLessonWords().length > 0) sources.push({ id: "lesson", label: t("الدرس الحالي", "Current Lesson") });
      sources.push({ id: "all", label: t("كل الكلمات المتاحة", "All Words") });
      function syncSrc() { Array.prototype.slice.call(srcRow.querySelectorAll("button")).forEach(function (b) { b.classList.toggle("is-active", b.dataset.src === cfg.source); }); }
      sources.forEach(function (sc) {
        var b = el("button", { type: "button", class: "secondary b2-count-pill", "data-src": sc.id }, sc.label);
        b.addEventListener("click", function () { cfg.source = sc.id; saveQuietCfg(cfg); syncSrc(); });
        srcRow.appendChild(b);
      });
      syncSrc(); srcBox.appendChild(srcRow);

      var cntBox = el("div", { class: "b2-count-picker" }); cntBox.appendChild(el("div", { class: "b2-subhead" }, t("عدد الكلمات:", "Word count:")));
      var cntRow = el("div", { class: "b2-count-pills", dir: "ltr" });
      var cntInp = makeNumInput({ min: "1", max: "500", placeholder: t("مخصّص", "Custom"), value: (cfg.count !== "all" && [5, 10, 15].indexOf(Number(cfg.count)) === -1) ? String(cfg.count) : "" });
      function syncCnt() { Array.prototype.slice.call(cntRow.querySelectorAll("button")).forEach(function (b) { var v = b.dataset.cnt === "all" ? "all" : parseInt(b.dataset.cnt, 10); b.classList.toggle("is-active", v === cfg.count); }); }
      [{ v: 5, l: "5" }, { v: 10, l: "10" }, { v: 15, l: "15" }, { v: "all", l: t("الكل", "All") }].forEach(function (ch) {
        var b = el("button", { type: "button", class: "secondary b2-count-pill p-ltr-num", "data-cnt": String(ch.v) }, ch.l);
        b.addEventListener("click", function () { cfg.count = ch.v; cntInp.value = ""; saveQuietCfg(cfg); syncCnt(); });
        cntRow.appendChild(b);
      });
      cntInp.addEventListener("input", function () { var v = parseInt(toEnDigits(cntInp.value), 10); if (v >= 1 && v <= 500) { cfg.count = v; saveQuietCfg(cfg); syncCnt(); } });
      syncCnt(); cntRow.appendChild(cntInp); cntBox.appendChild(cntRow);

      var repBox = el("div", { class: "b2-count-picker" }); repBox.appendChild(el("div", { class: "b2-subhead" }, t("عدد مرات تكرار كل كلمة:", "Repeats per word:")));
      var repRow = el("div", { class: "b2-count-pills", dir: "ltr" });
      var repInp = makeNumInput({ min: "1", max: "500", placeholder: t("مخصّص", "Custom"), value: [1, 2, 3, 5, 10].indexOf(Number(cfg.repeats)) === -1 ? String(cfg.repeats) : "" });
      function syncRep() { Array.prototype.slice.call(repRow.querySelectorAll("button")).forEach(function (b) { b.classList.toggle("is-active", parseInt(b.dataset.rep, 10) === Number(cfg.repeats)); }); }
      [1, 2, 3, 5, 10].forEach(function (n) {
        var b = el("button", { type: "button", class: "secondary b2-count-pill p-ltr-num", "data-rep": String(n) }, n + "x");
        b.addEventListener("click", function () { cfg.repeats = n; repInp.value = ""; saveQuietCfg(cfg); syncRep(); });
        repRow.appendChild(b);
      });
      repInp.addEventListener("input", function () { var v = parseInt(toEnDigits(repInp.value), 10); if (v >= 1 && v <= 500) { cfg.repeats = v; saveQuietCfg(cfg); syncRep(); } });
      syncRep(); repRow.appendChild(repInp); repBox.appendChild(repRow);

      var optRow = el("div", { class: "b2-smart-opts" });
      var spdBtn = el("button", { type: "button", class: "secondary b2-mini-btn" }); paintSpeedBtn(spdBtn, cfg.speed);
      spdBtn.addEventListener("click", function () { cfg.speed = nextSpeedStep(cfg.speed); saveQuietCfg(cfg); saveGlobalSpeed(cfg.speed); paintSpeedBtn(spdBtn, cfg.speed); });
      var arBtn = el("button", { type: "button", class: "secondary b2-mini-btn" }, cfg.includeAr ? t("الصوت العربي: مفعّل", "Arabic Audio: On") : t("الصوت العربي: موقوف", "Arabic Audio: Off"));
      arBtn.addEventListener("click", function () { cfg.includeAr = !cfg.includeAr; saveQuietCfg(cfg); arBtn.textContent = cfg.includeAr ? t("الصوت العربي: مفعّل", "Arabic Audio: On") : t("الصوت العربي: موقوف", "Arabic Audio: Off"); });
      optRow.appendChild(spdBtn); optRow.appendChild(arBtn);

      var startBtn = el("button", { type: "button", class: "b2-primary-btn b2-next-btn" }, t("بدء المراجعة الصامتة", "Start Quiet Review"));
      startBtn.addEventListener("click", function () {
        var deck = resolveDeck(mistakeEntries);
        if (!deck.length) { if (window.VocabUI && window.VocabUI.showToast) window.VocabUI.showToast(t("لا توجد كلمات متاحة حالياً", "No words available")); return; }
        renderPlayer(deck);
      });
      box.appendChild(srcBox); box.appendChild(cntBox); box.appendChild(repBox); box.appendChild(optRow); box.appendChild(startBtn);
      shell.appendChild(box);
    }

    function renderPlayer(deck) {
      while (shell.firstChild) shell.removeChild(shell.firstChild);
      var idx = 0, curRep = 0, autoOn = false;
      var meta = el("div", { class: "p-quiet-meta p-ltr-num", dir: "ltr" });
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
      var backSetupB = el("button", { type: "button" }, t("القائمة والإعدادات", "List & Options"));
      ctrls.appendChild(prevB); ctrls.appendChild(playB); ctrls.appendChild(repOneB); ctrls.appendChild(nextB); ctrls.appendChild(backSetupB);

      function paint() {
        var w = deck[idx];
        var rem = Math.max(0, deck.length - (idx + 1));
        enEl.textContent = w.en || ""; phEl.textContent = w.phonetic || ""; arEl.textContent = w.ar || lookupArabic(w.en) || "";
        meta.textContent = toEnDigits((idx + 1) + " / " + deck.length + "  •  " + t("متبقٍ " + rem, rem + " left") + "  •  Repeat " + (curRep || 0) + "/" + cfg.repeats);
        while (statEl.firstChild) statEl.removeChild(statEl.firstChild); statEl.appendChild(buildMasteryLine(w));
        while (ctxWrap.firstChild) ctxWrap.removeChild(ctxWrap.firstChild); ctxWrap.appendChild(buildWordContextBox(w, false));
      }
      function pauseQuiet() {
        quietRunId += 1; autoOn = false;
        if (quietTimer) { clearTimeout(quietTimer); quietTimer = null; }
        try { if ("speechSynthesis" in window) window.speechSynthesis.cancel(); } catch (e) {}
        playB.textContent = t("تشغيل تلقائي", "Auto Play");
      }
      function waitQ(ms, rid) { return new Promise(function (res) { quietTimer = setTimeout(function () { res(rid === quietRunId && autoOn && !quietStop); }, ms); }); }
      function runLoop(rid, startRep) {
        if (rid !== quietRunId || !autoOn || quietStop) return;
        var w = deck[idx]; paint();
        var chain = Promise.resolve(true);
        for (var r = Math.max(1, startRep || 1); r <= cfg.repeats; r++) {
          (function (rn) { chain = chain.then(function (ok) { if (!ok || rid !== quietRunId || !autoOn || quietStop) return false; curRep = rn; paint(); return speakNow(w.en, cfg.speed).then(function () { return waitQ(550, rid); }); }); })(r);
        }
        chain.then(function (ok) {
          if (!ok || rid !== quietRunId || !autoOn || quietStop) return false;
          var arWord = w.ar || lookupArabic(w.en);
          if (cfg.includeAr && arWord) return speakNow(arWord, 1.0, "ar-SA").then(function () { return waitQ(850, rid); });
          return waitQ(650, rid);
        }).then(function (ok) {
          if (!ok || rid !== quietRunId || !autoOn || quietStop) return;
          if (idx >= deck.length - 1) { pauseQuiet(); meta.textContent = toEnDigits(t("اكتملت المراجعة الصامتة", "Review complete") + "  •  " + deck.length + " / " + deck.length); return; }
          idx += 1; curRep = 0; runLoop(rid, 1);
        });
      }

      enEl.addEventListener("click", function (ev) { ev.stopPropagation(); speakNow(deck[idx].en, cfg.speed); });
      repOneB.addEventListener("click", function () {
        var keepRep = Math.max(1, curRep || 1);
        if (autoOn) { quietRunId += 1; var myId = quietRunId; speakNow(deck[idx].en, cfg.speed).then(function () { if (myId === quietRunId && autoOn && !quietStop) runLoop(myId, keepRep); }); }
        else speakNow(deck[idx].en, cfg.speed);
      });
      playB.addEventListener("click", function () { if (autoOn) pauseQuiet(); else { quietStop = false; autoOn = true; quietRunId += 1; playB.textContent = t("إيقاف مؤقت", "Pause"); runLoop(quietRunId, 1); } });
      prevB.addEventListener("click", function () { idx = (idx - 1 + deck.length) % deck.length; curRep = 0; paint(); if (autoOn) { quietRunId += 1; runLoop(quietRunId, 1); } });
      nextB.addEventListener("click", function () { idx = (idx + 1) % deck.length; curRep = 0; paint(); if (autoOn) { quietRunId += 1; runLoop(quietRunId, 1); } });
      backSetupB.addEventListener("click", function () { pauseQuiet(); renderSetup(); });
      paint(); shell.appendChild(card); shell.appendChild(ctxWrap); shell.appendChild(ctrls);
    }

    renderSetup();
  }

  function startSession(opts) {
    var words = (opts && opts.words) || [];
    if (!words.length) return;
    var pool = (opts.allPool && opts.allPool.length >= 4) ? opts.allPool : words;
    var count = Math.max(1, Number(opts.count) || resolveCount(getSavedCountPref(), words.length));
    var active = getActiveMethods();
    var orderedW = opts.smartOrder ? words.slice() : shuffle(words);
    var queue = [];
    for (var i = 0; i < count; i++) queue.push({ word: orderedW[i % orderedW.length], method: active[i % active.length] });
    session = { mode: opts.mode || "practice", title: opts.title || t("جلسة الأسئلة", "Quiz Session"), words: words, levelId: opts.levelId || null, lessonId: opts.lessonId || null, queue: queue, pool: pool, idx: 0, ok: 0, bad: 0, answered: false };
    var modal = createModal("b2QuizModal", session.title);
    renderQuestion(modal);
  }

  function renderQuestion(modal) {
    cleanupSpeaking(false); Q.cleanup();
    while (modal.body.firstChild) modal.body.removeChild(modal.body.firstChild);
    if (session.idx >= session.queue.length) { renderSummary(modal); return; }
    var item = session.queue[session.idx], w = item.word, m = item.method;
    session.answered = false;

    var top = el("div", { class: "b2-q-top" });
    var prog = el("div", { class: "b2-q-prog" });
    prog.appendChild(el("span", { class: "b2-q-count p-ltr-num" }, (session.idx + 1) + " / " + session.queue.length));
    var sk = SKILLS.filter(function (s) { return s.id === m.skill; })[0];
    prog.appendChild(el("span", { class: "b2-skill-badge" }, (isEn() ? sk.en : sk.ar) + " • " + (isEn() ? m.nameEn : m.nameAr)));
    prog.appendChild(buildTagBadge(w));
    var topBtns = el("div", { class: "b2-q-top-btns" });
    var helpBtn = el("button", { type: "button", class: "secondary icon-only b2-mini-icon", title: t("شرح طريقة السؤال", "Explain method") }); helpBtn.appendChild(icon("help", 16));
    topBtns.appendChild(helpBtn);
    if (m.skill === "listening" || m.skill === "speaking") {
      var skipBtn = el("button", { type: "button", class: "secondary b2-skip-btn" }, m.skill === "listening" ? t("ما أقدر أسمع الحين", "Can't listen now") : t("ما أقدر أتكلم الحين", "Can't speak now"));
      skipBtn.addEventListener("click", function () { var prefs = loadPrefs(); prefs.muteUntil[m.skill] = Date.now() + TWO_HOURS_MS; savePrefs(prefs); var alt = getNonAudioMethods(); item.method = alt[Math.floor(Math.random() * alt.length)]; renderQuestion(modal); });
      topBtns.appendChild(skipBtn);
    }
    top.appendChild(prog); top.appendChild(topBtns);
    var explain = el("div", { class: "b2-q-explain", hidden: "hidden" }); explain.appendChild(buildExplain(m));
    helpBtn.addEventListener("click", function () { explain.hidden = !explain.hidden; });
    var bar = el("div", { class: "b2-bar-track" }); bar.appendChild(el("div", { class: "b2-bar-fill", style: "width:" + Math.round((session.idx / session.queue.length) * 100) + "%" }));
    var stage = el("div", { class: "b2-q-stage" });
    var feedback = el("div", { class: "b2-feedback", hidden: "hidden" });
    var masterySlot = el("div", { hidden: "hidden", style: "width:100%" });
    var isMicSpeaking = (m.skill === "speaking" && m.id !== "s4" && m.id !== "s5");
    var wordCtx = !isMicSpeaking ? buildWordContextBox(w, true) : null;
    var nextBtn = el("button", { type: "button", class: "b2-primary-btn b2-next-btn", hidden: "hidden" }, t("السؤال التالي", "Next Question"));
    nextBtn.addEventListener("click", function () { session.idx += 1; renderQuestion(modal); });

    var ctx = {
      stage: stage, word: w, method: m, pool: session.pool,
      speak: function (txt, rate) { return speakNow(txt, rate); },
      isDone: function () { return session.answered; },
      finish: function (isOk, msg) {
        if (session.answered) return; session.answered = true;
        cleanupSpeaking(true); Q.cleanup();
        if (isOk) session.ok += 1; else session.bad += 1;
        if (window.VocabB2 && window.VocabB2.recordOutcome) {
          window.VocabB2.recordOutcome(w, isOk, m.skill);
        } else {
          recordWordStat(Q.ensureId(w), isOk);
          if (window.VocabMediaSlots && window.VocabMediaSlots.recordWordAttempt) window.VocabMediaSlots.recordWordAttempt(Q.ensureId(w), m.skill, isOk);
        }
        feedback.hidden = false; feedback.className = "b2-feedback " + (isOk ? "is-ok" : "is-bad");
        feedback.textContent = (isOk ? t("إجابة صحيحة — ", "Correct — ") : t("إجابة خاطئة — ", "Incorrect — ")) + (msg || (w.en + " = " + w.ar));
        while (masterySlot.firstChild) masterySlot.removeChild(masterySlot.firstChild);
        masterySlot.appendChild(buildMasteryLine(w)); masterySlot.hidden = false;
        if (wordCtx) wordCtx.hidden = false;
        nextBtn.hidden = false;
      }
    };
    if (isMicSpeaking) renderSpeakingQuestion(ctx); else Q.render(ctx);
    modal.body.appendChild(top); modal.body.appendChild(explain); modal.body.appendChild(bar); modal.body.appendChild(stage);
    modal.body.appendChild(feedback); modal.body.appendChild(masterySlot); if (wordCtx) modal.body.appendChild(wordCtx); modal.body.appendChild(nextBtn);
  }

  function renderSummary(modal) {
    cleanupSpeaking(false);
    var total = session.queue.length, pct = total ? Math.round((session.ok / total) * 100) : 0, passed = pct >= 80;
    var box = el("div", { class: "b2-summary-card" });
    box.appendChild(el("div", { class: "b2-summary-score p-ltr-num " + (passed ? "is-ok" : "is-bad") }, session.ok + " / " + total + " (" + pct + "%)"));
    if (session.mode === "quick-test" && session.levelId && session.lessonId) {
      if (passed) { if (window.VocabB2 && window.VocabB2.completeLesson) window.VocabB2.completeLesson(session.levelId, session.lessonId); box.appendChild(el("div", { class: "b2-summary-msg is-ok" }, t("ممتاز! اجتزت الاختبار (80% فأعلى).", "Passed (80%+)!"))); }
      else box.appendChild(el("div", { class: "b2-summary-msg is-bad" }, t("تحتاج 80% فأعلى لاعتماد الدرس مباشرة.", "Need 80%+ to pass directly.")));
    } else box.appendChild(el("div", { class: "b2-summary-msg " + (passed ? "is-ok" : "") }, t("اكتملت الجلسة وتم تحديث تقدمك.", "Session complete!")));
    var againPicker = buildCountPicker(session.words.length, null); box.appendChild(againPicker.el);
    var btns = el("div", { class: "b2-summary-btns" });
    var replay = el("button", { type: "button", class: "b2-primary-btn" }, t("جلسة جديدة بالعدد المختار", "New Session"));
    replay.addEventListener("click", function () { var ws = session.words, pool = session.pool, ttl = session.title, cnt = againPicker.getCount(); modal.close(); startSession({ mode: "practice", title: ttl, words: ws, allPool: pool, count: cnt }); });
    var done = el("button", { type: "button", class: "secondary" }, t("إغلاق", "Done")); done.addEventListener("click", function () { modal.close(); });
    btns.appendChild(replay); btns.appendChild(done);
    if (session.mode === "quick-test" && !passed && session.levelId && session.lessonId) {
      var openBtn = el("button", { type: "button", class: "secondary" }, t("خذ الدرس أولاً", "Open Lesson"));
      openBtn.addEventListener("click", function () { var lid = session.levelId, lsid = session.lessonId; modal.close(); if (window.VocabB2 && window.VocabB2.openLesson) window.VocabB2.openLesson(lid, lsid); });
      btns.appendChild(openBtn);
    }
    box.appendChild(btns); modal.body.appendChild(box);
    notifyTrendUi();
  }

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
              if (parsed && parsed.mode !== "guest") {
                var rawUser = parsed.email || parsed.username || parsed.user || parsed.uid || parsed.id;
                if (rawUser) return String(rawUser).toLowerCase().replace(/[^a-z0-9@._-]/g, "");
              }
            } catch (e2) {}
          }
        }
      }
    } catch (e) {}
    return "guest";
  }

  function placementStorageKey() { return STORE_PLACEMENT_PREFIX + getAccountKey(); }
  function savePlacementResult(lvl, score, total, skipped) {
    try { localStorage.setItem(placementStorageKey(), JSON.stringify({ done: true, level: lvl, score: score || 0, total: total || 0, skipped: Boolean(skipped), at: Date.now() })); } catch (e) {}
  }

  function openPlacementTest(forceStart) {
    var modal = createModal("b2PlacementModal", t("اختبار تحديد المستوى (18 سؤالاً)", "Adaptive Placement Test (18)"));
    function renderIntro() {
      while (modal.body.firstChild) modal.body.removeChild(modal.body.firstChild);
      var card = el("div", { class: "b2-place-intro" });
      card.appendChild(el("div", { class: "b2-prompt-big" }, t("اكتشف مستواك الفعلي قبل البدء", "Find your starting level")));
      card.appendChild(el("p", { class: "b2-summary-msg" }, t("18 سؤالاً تكيّفياً لتحديد أنسب نقطة بداية لك.", "18 adaptive questions.")));
      var btns = el("div", { class: "b2-summary-btns" });
      var startBtn = el("button", { type: "button", class: "b2-primary-btn" }, t("ابدأ الاختبار الآن", "Start Test"));
      var skipBtn = el("button", { type: "button", class: "secondary" }, t("تخطّي والبدء من البداية", "Skip"));
      startBtn.addEventListener("click", startRun);
      skipBtn.addEventListener("click", function () { savePlacementResult("A1", 0, 0, true); modal.close(); });
      btns.appendChild(startBtn); btns.appendChild(skipBtn); card.appendChild(btns); modal.body.appendChild(card);
    }
    function startRun() {
      var TOTAL_Q = 18, qIdx = 0, lvlIdx = 2, streakOk = 0, streakBad = 0, correctTotal = 0, levelVisits = [], usedWords = {}, muteListen = false;
      function pickWord(li) { var bank = PLACEMENT_BANK[LEVEL_ORDER[li]] || PLACEMENT_BANK.B1; var avail = bank.filter(function (item) { return !usedWords[item.en]; }); var src = avail.length ? avail : bank; var chosen = src[Math.floor(Math.random() * src.length)]; usedWords[chosen.en] = true; return chosen; }
      function pickDistractors(li, correctItem, useAr) {
        var pool = []; [li, li - 1, li + 1].forEach(function (x) { if (x >= 0 && x < LEVEL_ORDER.length) pool = pool.concat(PLACEMENT_BANK[LEVEL_ORDER[x]] || []); });
        var others = shuffle(pool.filter(function (x) { return x.en !== correctItem.en; })), out = [];
        for (var i = 0; i < others.length && out.length < 3; i++) { var v = useAr ? others[i].ar : others[i].en; if (out.indexOf(v) === -1 && v !== (useAr ? correctItem.ar : correctItem.en)) out.push(v); }
        return out;
      }
      function renderNext() {
        while (modal.body.firstChild) modal.body.removeChild(modal.body.firstChild);
        if (qIdx >= TOTAL_Q) {
          var recent = levelVisits.slice(-6), avg = recent.length ? recent.reduce(function (a, b) { return a + b; }, 0) / recent.length : lvlIdx;
          var finalCode = LEVEL_ORDER[Math.max(0, Math.min(5, Math.round(avg)))];
          savePlacementResult(finalCode, correctTotal, TOTAL_Q, false);
          var doneCard = el("div", { class: "b2-summary-card" });
          doneCard.appendChild(el("div", { class: "b2-prompt-sub" }, t("المستوى المقترح لك", "Recommended Level")));
          doneCard.appendChild(el("div", { class: "b2-summary-score is-ok p-ltr-num" }, finalCode));
          doneCard.appendChild(el("div", { class: "b2-summary-msg" }, toEnDigits(t("النتيجة: " + correctTotal + " / " + TOTAL_Q, "Score: " + correctTotal + " / " + TOTAL_Q))));
          var goBtn = el("button", { type: "button", class: "b2-primary-btn" }, t("الانتقال إلى " + finalCode, "Go to " + finalCode));
          goBtn.addEventListener("click", function () { modal.close(); var match = Array.prototype.slice.call(document.querySelectorAll(".level-card")).filter(function (c) { return (c.textContent || "").indexOf(finalCode) !== -1; })[0]; if (match) match.click(); });
          doneCard.appendChild(goBtn); modal.body.appendChild(doneCard); return;
        }
        var item = pickWord(lvlIdx); levelVisits.push(lvlIdx);
        var isListen = !muteListen && (qIdx === 4 || qIdx === 9 || qIdx === 13);
        var qKind = isListen ? "listen" : (qIdx % 3 === 1 ? "ctx" : (qIdx % 3 === 2 ? "ar2en" : "en2ar"));
        var answered = false, useArOpts = (qKind === "en2ar" || qKind === "listen"), correctVal = useArOpts ? item.ar : item.en;
        var top = el("div", { class: "b2-q-top" }); top.appendChild(el("span", { class: "b2-q-count p-ltr-num" }, (qIdx + 1) + " / " + TOTAL_Q));
        var bar = el("div", { class: "b2-bar-track" }); bar.appendChild(el("div", { class: "b2-bar-fill", style: "width:" + Math.round((qIdx / TOTAL_Q) * 100) + "%" }));
        var card = el("div", { class: "b2-prompt-card" });
        if (qKind === "listen") {
          card.appendChild(el("div", { class: "b2-prompt-sub" }, t("استمع للكلمة واختر معناها العربي:", "Listen and choose:")));
          var playB = el("button", { type: "button", class: "b2-primary-btn b2-audio-btn" }); playB.appendChild(icon("headphones", 16)); playB.appendChild(el("span", null, t("تشغيل الكلمة", "Play Audio")));
          playB.addEventListener("click", function () { speakNow(item.en, getGlobalSpeed()); }); card.appendChild(playB);
          if (pendingTtsTimer) clearTimeout(pendingTtsTimer);
          pendingTtsTimer = setTimeout(function () {
            pendingTtsTimer = null;
            if (modal.body.isConnected) speakNow(item.en, getGlobalSpeed());
          }, 180);
        } else if (qKind === "ctx") { card.appendChild(el("div", { class: "b2-prompt-sub" }, t("اختر الكلمة المناسبة:", "Complete:"))); card.appendChild(el("div", { class: "b2-prompt-sent", dir: "ltr" }, item.ctx)); }
        else if (qKind === "ar2en") { card.appendChild(el("div", { class: "b2-prompt-sub" }, t("اختر المقابل الإنجليزي:", "English word:"))); card.appendChild(el("div", { class: "b2-prompt-big" }, item.ar)); }
        else { card.appendChild(el("div", { class: "b2-prompt-sub" }, t("ما معنى هذه الكلمة؟", "Meaning:"))); card.appendChild(el("div", { class: "b2-prompt-big", dir: "ltr" }, item.en)); }
        var opts = shuffle([correctVal].concat(pickDistractors(lvlIdx, item, useArOpts))), optsGrid = el("div", { class: "b2-options" }), fb = el("div", { class: "b2-feedback", hidden: "hidden" }), nxt = el("button", { type: "button", class: "b2-primary-btn b2-next-btn", hidden: "hidden" }, t("التالي", "Next"));
        nxt.addEventListener("click", function () { qIdx += 1; renderNext(); });
        opts.forEach(function (val) {
          var ob = el("button", { type: "button", class: "secondary b2-opt-btn b2-place-opt", dir: useArOpts ? "rtl" : "ltr" }, val);
          ob.addEventListener("click", function () {
            if (answered) return; answered = true; var ok = (val === correctVal); ob.classList.add(ok ? "is-ok" : "is-bad");
            if (!ok) Array.prototype.slice.call(optsGrid.children).forEach(function (b2) { if (b2.textContent === correctVal) b2.classList.add("is-ok"); });
            if (ok) { correctTotal += 1; streakOk += 1; streakBad = 0; if (streakOk >= 2 && lvlIdx < 5) { lvlIdx += 1; streakOk = 0; } }
            else { streakBad += 1; streakOk = 0; if ((qIdx < 4 && streakBad >= 1) || streakBad >= 2) { if (lvlIdx > 0) lvlIdx -= 1; streakBad = 0; } }
            fb.hidden = false; fb.className = "b2-feedback " + (ok ? "is-ok" : "is-bad"); fb.textContent = (ok ? t("صحيح — ", "Correct — ") : t("خطأ — ", "Incorrect — ")) + item.en + " = " + item.ar; nxt.hidden = false;
          });
          optsGrid.appendChild(ob);
        });
        modal.body.appendChild(top); modal.body.appendChild(bar); modal.body.appendChild(card); modal.body.appendChild(optsGrid); modal.body.appendChild(fb); modal.body.appendChild(nxt);
      }
      renderNext();
    }
    if (forceStart) startRun(); else renderIntro();
  }

  function isLoginScreenVisible() {
    var ids = ["authView", "loginView", "authModal", "loginModal", "authOverlay"];
    for (var i = 0; i < ids.length; i++) { var n = document.getElementById(ids[i]); if (n && !n.hidden && n.offsetParent !== null) return true; }
    var lg = document.getElementById("levelsGrid");
    if (!lg || lg.offsetParent === null) return true;
    return false;
  }

  function maybeAutoPromptPlacement() {
    if (placementPromptChecked || isLoginScreenVisible()) return;
    var accKey = getAccountKey();
    if (!accKey || accKey === "guest" || accKey === "default") { placementPromptChecked = true; return; }
    try { if (localStorage.getItem(placementStorageKey())) { placementPromptChecked = true; return; } } catch (e) {}
    if (document.querySelector(".b2-overlay") || document.querySelector(".p-quiet-overlay")) return;
    var lessonView = document.getElementById("lessonView");
    if (lessonView && !lessonView.hidden && lessonView.offsetParent !== null) return;
    placementPromptChecked = true; openPlacementTest(false);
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
        if (!p || p.tagName === "SCRIPT" || p.tagName === "STYLE" || p.tagName === "INPUT" || p.tagName === "TEXTAREA" || p.closest(".p-stat-word-clean")) continue;
        RAW_ID_GLOBAL_RE.lastIndex = 0;
        if (RAW_ID_GLOBAL_RE.test(n.nodeValue)) nodes.push(n);
      }
      nodes.forEach(function (tn) {
        var rawTxt = (tn.nodeValue || "").trim();
        var exactMatch = rawTxt.match(RAW_ID_EXACT_RE);
        if (exactMatch && tn.parentNode) {
          var cleanEn = exactMatch[1].replace(/-/g, " ").trim();
          var ar = arMap[cleanEn.toLowerCase()] || "";
          var wrap = el("span", { class: "p-stat-word-clean" });
          wrap.appendChild(el("span", { class: "p-stat-word-en", dir: "ltr" }, cleanEn));
          if (ar) wrap.appendChild(el("span", { class: "p-stat-word-ar" }, "— " + ar));
          tn.parentNode.replaceChild(wrap, tn);
        } else {
          RAW_ID_GLOBAL_RE.lastIndex = 0;
          tn.nodeValue = tn.nodeValue.replace(RAW_ID_GLOBAL_RE, function (_, wPart) {
            var cEn = String(wPart || "").replace(/-/g, " ").trim();
            var ar2 = arMap[cEn.toLowerCase()] || "";
            return ar2 ? (cEn + " — " + ar2) : cEn;
          });
        }
      });
    } catch (e) {}
    cleaningIds = false;
  }

  function decorateLessonsGrid(lvl) {
    var grid = document.getElementById("lessonsGrid");
    if (!grid || !lvl || !lvl.lessons) return;
    var pool = []; lvl.lessons.forEach(function (ls) { (ls.words || []).forEach(function (w) { pool.push(w); }); });
    Array.prototype.slice.call(grid.querySelectorAll("button.lesson-card")).forEach(function (card, idx) {
      if (card.parentElement && card.parentElement.classList.contains("b2-lesson-slot")) return;
      var lesId = card.getAttribute("data-lesson-id");
      var les = lvl.lessons.filter(function (x) { return x.id === lesId; })[0] || lvl.lessons[idx];
      if (!les) return;
      var slot = el("div", { class: "b2-lesson-slot" }); card.parentElement.insertBefore(slot, card); slot.appendChild(card);
      var acts = el("div", { class: "b2-lesson-actions" });
      var take = el("button", { type: "button", class: "secondary" }, t("خذ الدرس", "Take Lesson"));
      var test = el("button", { type: "button", class: "b2-act-test" }, t("اختبر فقط (5)", "Test Only (5)"));
      take.addEventListener("click", function () { card.click(); });
      test.addEventListener("click", function () { startSession({ mode: "quick-test", levelId: lvl.id, lessonId: les.id, title: t("اختبار سريع: ", "Quick Test: ") + (isEn() ? (les.titleEn || les.title) : (les.titleAr || les.title)), words: les.words || [], allPool: pool, count: 5 }); });
      acts.appendChild(take); acts.appendChild(test); slot.appendChild(acts);
    });
  }

  function refreshStartQuizBtnLabel() {
    var sp = document.getElementById("b2StartQuizLabel"); if (!sp) return;
    var pref = getSavedCountPref();
    sp.textContent = toEnDigits(t("ابدأ أسئلة (", "Start Quiz (") + (pref === "all" ? t("الكل", "All") : pref) + ")");
  }

  function refreshMountedLabels() {
    var mLbl = document.querySelector("#b2LvlMethodsBtn span");
    if (mLbl) mLbl.textContent = t("طرق السؤال", "Question Methods");
    var aLbl = document.querySelector("#b2LvlAudioBtn span");
    if (aLbl) aLbl.textContent = t("استماع تلقائي", "Auto Audio");
    var qBtn = document.getElementById("b2LvlQuietBtn");
    if (qBtn) qBtn.textContent = t("مراجعة صامتة", "Quiet Review");
    var smLbl = document.querySelector("#b2SettingsMethodsBtn span");
    if (smLbl) smLbl.textContent = t("طرق السؤال", "Question Methods");
    var spLbl = document.querySelector("#b2RetakePlacementBtn span");
    if (spLbl) spLbl.textContent = t("إعادة اختبار تحديد المستوى (18 سؤالاً)", "Retake Placement Test (18)");
    refreshStartQuizBtnLabel();
  }

  function mountLevelHeader() {
    var lv = document.getElementById("levelView"); if (!lv || document.getElementById("b2LevelBar")) return;
    var bar = el("div", { id: "b2LevelBar", class: "b2-toolbar" });
    if (!window.__b2ActiveLevel) bar.hidden = true;
    var b1 = el("button", { type: "button", id: "b2LvlMethodsBtn", class: "secondary b2-tb-btn" }); b1.appendChild(icon("sliders", 16)); b1.appendChild(el("span", null, t("طرق السؤال", "Question Methods"))); b1.addEventListener("click", openMethodsManager);
    var b2 = el("button", { type: "button", id: "b2LvlAudioBtn", class: "secondary b2-tb-btn" }); b2.appendChild(icon("headphones", 16)); b2.appendChild(el("span", null, t("استماع تلقائي", "Auto Audio"))); b2.addEventListener("click", function () { openSmartReview(null); });
    var bQuiet = el("button", { type: "button", id: "b2LvlQuietBtn", class: "secondary b2-tb-btn" }, t("مراجعة صامتة", "Quiet Review")); bQuiet.addEventListener("click", function () { openQuietReview(getLevelPool()); });
    bar.appendChild(b1); bar.appendChild(b2); bar.appendChild(bQuiet);
    var grid = document.getElementById("lessonsGrid");
    if (grid && grid.parentElement) grid.parentElement.insertBefore(bar, grid); else lv.appendChild(bar);
  }

  function mountLessonToolbar() {
    var lv = document.getElementById("lessonView"); if (!lv || document.getElementById("b2LessonBar")) return;
    var bar = el("div", { id: "b2LessonBar", class: "b2-toolbar p-moved-hidden" });
    var bStart = el("button", { type: "button", class: "b2-primary-btn b2-tb-btn" }); bStart.appendChild(icon("play", 15)); bStart.appendChild(el("span", { id: "b2StartQuizLabel" }, "")); bStart.addEventListener("click", function () { openCountLaunchModal(null, t("تدريب الدرس (اختر العدد)", "Lesson Practice"), false); });
    var bSmart = el("button", { type: "button", class: "secondary b2-tb-btn" }, t("خلط ذكي", "Smart Shuffle")); bSmart.addEventListener("click", function () { openCountLaunchModal(null, t("خلط ذكي (الأصعب أولاً)", "Smart Shuffle"), true); });
    var bPick = el("button", { type: "button", class: "secondary b2-tb-btn" }); bPick.appendChild(icon("list", 15)); bPick.appendChild(el("span", null, t("تحديد كلمات", "Select Words"))); bPick.addEventListener("click", openWordPicker);
    var bMeth = el("button", { type: "button", class: "secondary b2-tb-btn" }); bMeth.appendChild(icon("sliders", 15)); bMeth.appendChild(el("span", null, t("طرق السؤال", "Question Methods"))); bMeth.addEventListener("click", openMethodsManager);
    var bAudio = el("button", { type: "button", class: "secondary b2-tb-btn" }); bAudio.appendChild(icon("headphones", 15)); bAudio.appendChild(el("span", null, t("استماع تلقائي", "Auto Audio"))); bAudio.addEventListener("click", function () { var words = getLessonWords(); var sel = selectedByLesson[lessonKey()] || []; var pick = sel.length ? words.filter(function (w) { return sel.indexOf(Q.ensureId(w)) !== -1; }) : []; openSmartReview(pick.length ? pick : words); });
    var bQuiet = el("button", { type: "button", class: "secondary b2-tb-btn" }, t("مراجعة صامتة", "Quiet Review")); bQuiet.addEventListener("click", function () { openQuietReview(getLessonWords()); });
    bar.appendChild(bStart); bar.appendChild(bSmart); bar.appendChild(bPick); bar.appendChild(bMeth); bar.appendChild(bAudio); bar.appendChild(bQuiet);
    var tabs = lv.querySelector(".lesson-tabs");
    if (tabs && tabs.parentElement === lv) lv.insertBefore(bar, tabs.nextSibling); else lv.insertBefore(bar, lv.firstChild);
    refreshStartQuizBtnLabel();
    if (window.VocabUI && window.VocabUI.refreshLessonBar) window.VocabUI.refreshLessonBar();
  }

  function mountSettingsBtn() {
    if (document.getElementById("b2SettingsMethodsBtn")) return;
    var remChk = document.getElementById("reminderEnableCheck");
    var remCard = remChk && remChk.closest ? remChk.closest(".card") : null;
    var anchor = remCard || document.getElementById("dailyGoalSelect");
    if (!anchor || !anchor.parentElement) return;
    var box = document.getElementById("b2SettingsStudyBox");
    if (!box) {
      box = el("div", { id: "b2SettingsStudyBox", class: "card", style: "padding:12px; margin-bottom:10px; display:flex; flex-direction:column; gap:8px;" });
      anchor.parentElement.insertBefore(box, anchor);
    }
    var btn = el("button", { type: "button", id: "b2SettingsMethodsBtn", class: "secondary b2-settings-btn" }); btn.appendChild(icon("sliders", 16)); btn.appendChild(el("span", null, t("طرق السؤال", "Question Methods"))); btn.addEventListener("click", openMethodsManager);
    var pBtn = el("button", { type: "button", id: "b2RetakePlacementBtn", class: "secondary b2-settings-btn" }); pBtn.appendChild(icon("play", 15)); pBtn.appendChild(el("span", null, t("إعادة اختبار تحديد المستوى (18 سؤالاً)", "Retake Placement Test (18)"))); pBtn.addEventListener("click", function () { openPlacementTest(false); });
    box.appendChild(btn);
    box.appendChild(pBtn);
  }

  function extractEnglishWordAtPoint(ev) {
    var txt = "";
    try {
      var range = null;
      if (document.caretRangeFromPoint) range = document.caretRangeFromPoint(ev.clientX, ev.clientY);
      else if (document.caretPositionFromPoint) { var pos = document.caretPositionFromPoint(ev.clientX, ev.clientY); if (pos && pos.offsetNode) { range = document.createRange(); range.setStart(pos.offsetNode, pos.offset); range.collapse(true); } }
      if (range && range.startContainer && range.startContainer.nodeType === 3) {
        var s = range.startContainer.nodeValue || "", i = Math.min(Math.max(0, range.startOffset), s.length), l = i, r = i;
        while (l > 0 && /[A-Za-z'\-]/.test(s[l - 1])) l--;
        while (r < s.length && /[A-Za-z'\-]/.test(s[r])) r++;
        var w = s.slice(l, r).replace(/^['\-]+|['\-]+$/g, "");
        if (/^[A-Za-z][A-Za-z'\-]{0,35}$/.test(w)) txt = w;
      }
    } catch (e) {}
    return txt;
  }

  (function pTapToSpeakInit() {
    var allowedSel = ".b2-prompt-big, .b2-prompt-sent, .b2-pick-en, .word-en, .word-example, .wotd-word, .listen-word, .fc-big, .p-stat-word-en";
    var blockedSel = "button, input, textarea, select, a, audio, header, nav, label, h1, h2, h3, h4, h5, h6, .app-header, .bottom-nav, .tabs-bar, .filter-pills, .level-pill, .tag-chip, .word-pos, .b2-skill-badge, .b2-ctx-pos-chip, .p-quiet-entry-badge, .p-unified-filter, .p-lesson-clean-bar, .p-settings-box, .b2-head, .b2-presets, .b2-skill-grid, .p-dd-wrap, .b2-mic-btn, .b2-opt-btn, .b2-word-ctx-ex, .p-quiet-en, .b2-smart-en, .p-speed-popover, .p-more-menu, .p-quiet-mistake-row, .p-rec-player";
    document.addEventListener("click", function (ev) {
      var tEl = ev.target; if (!tEl || !tEl.closest) return;
      if (tEl.closest(blockedSel)) return;
      var wordNode = tEl.closest(allowedSel);
      if (!wordNode) return;
      var isSpeaking = false;
      try { isSpeaking = Boolean("speechSynthesis" in window && window.speechSynthesis.speaking); } catch (e) {}
      if (isSpeaking || activePlaySource || (activePlaybackAudio && !activePlaybackAudio.paused)) return;
      var raw = (wordNode.textContent || "").trim();
      var spoken = "";
      if (/^[A-Za-z][A-Za-z'\- ]{0,45}$/.test(raw)) spoken = raw;
      else spoken = extractEnglishWordAtPoint(ev);
      if (spoken) { wordNode.classList.add("p-speaking-flash"); setTimeout(function () { wordNode.classList.remove("p-speaking-flash"); }, 650); speakNow(spoken, getGlobalSpeed()); }
    });
  })();

  function init() {
    preloadManifest(); attachMp3Slot(); mountLevelHeader(); mountLessonToolbar(); mountSettingsBtn(); cleanRawIdsInDom(); notifyTrendUi();
    var cleanTimer = null;
    var mo = new MutationObserver(function () {
      if (!document.getElementById("b2LevelBar") && document.getElementById("levelView")) mountLevelHeader();
      if (!document.getElementById("b2LessonBar") && document.getElementById("lessonView")) mountLessonToolbar();
      if (!document.getElementById("b2SettingsMethodsBtn")) mountSettingsBtn();
      if (cleanTimer) clearTimeout(cleanTimer);
      cleanTimer = setTimeout(function () { cleanRawIdsInDom(); maybeAutoPromptPlacement(); }, 180);
    });
    mo.observe(document.body, { childList: true, subtree: true, attributes: true, attributeFilter: ["hidden", "class", "style"] });
    var langMo = new MutationObserver(function () { refreshMountedLabels(); });
    langMo.observe(document.documentElement, { attributes: true, attributeFilter: ["lang", "dir"] });
    setTimeout(maybeAutoPromptPlacement, 900);
  }

  window.VocabStudyEngine = {
    openMethodsManager: openMethodsManager, openWordPicker: openWordPicker, openCountLaunchModal: openCountLaunchModal,
    openSmartReview: openSmartReview, openQuietReview: openQuietReview, openPlacementTest: openPlacementTest,
    smartShuffleWords: smartShuffleWords, startSession: startSession, decorateLessonsGrid: decorateLessonsGrid,
    mountLevelHeader: mountLevelHeader, lookupArabic: lookupArabic, collectMistakeEntries: collectMistakeEntries,
    recordWordStat: recordWordStat, clearWordStats: clearWordStats
  };

  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", init);
  else init();
})();
