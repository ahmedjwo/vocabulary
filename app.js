(function () {
  "use strict";

  const STATE_KEY = "vocab_app_state_v3";
  const LEVELS = [
    { id: "A1", nameAr: "المبتدئ (A1)", nameEn: "Beginner (A1)" },
    { id: "A2", nameAr: "الأساسي (A2)", nameEn: "Elementary (A2)" },
    { id: "B1", nameAr: "المتوسط (B1)", nameEn: "Intermediate (B1)" },
    { id: "B2", nameAr: "فوق المتوسط (B2)", nameEn: "Upper-Int (B2)" },
    { id: "C1", nameAr: "المتقدم (C1)", nameEn: "Advanced (C1)" },
    { id: "C2", nameAr: "الإتقان (C2)", nameEn: "Mastery (C2)" }
  ];

  const COLOR_PRESETS = [
    { label: "أسود + أبيض", primary: "#ffffff", secondary: "#d4d4d4" },
    { label: "أسود + أخضر", primary: "#ffffff", secondary: "#10b981" },
    { label: "أسود + ذهبي", primary: "#ffffff", secondary: "#f59e0b" },
    { label: "أزرق هادئ", primary: "#e5e7eb", secondary: "#3b82f6" }
  ];

  const CONFUSING_PAIRS = [
    { pair: "affect / effect", noteAr: "affect فعل (يؤثر على) • effect اسم (تأثير / نتيجة).", ex: "The weather affects my mood. / The effect was clear." },
    { pair: "accept / except", noteAr: "accept فعل (يقبل) • except حرف (ما عدا).", ex: "I accept your offer. / Everyone came except Ali." },
    { pair: "lose / loose", noteAr: "lose فعل (يخسر / يضيع) • loose صفة (فضفاض).", ex: "Do not lose your keys. / This shirt is loose." },
    { pair: "borrow / lend", noteAr: "borrow (يستعير) • lend (يُقرض).", ex: "Can I borrow your pen? / I will lend you my book." },
    { pair: "remember / remind", noteAr: "remember (يتذكر بنفسه) • remind (يُذكّر غيره).", ex: "I remember that day. / Please remind me later." },
    { pair: "hear / listen", noteAr: "hear (يسمع بدون تركيز) • listen (يستمع بانتباه).", ex: "I hear a noise. / Listen to the teacher." }
  ];

  const I18N = {
    ar: {
      authWelcome: "تسجيل الدخول",
      gateSub: "سجّل دخولك لمزامنة تقدمك، أو تابع كضيف أوفلاين. تنتهي الجلسة تلقائياً بعد ساعة.",
      signIn: "تسجيل الدخول",
      signUp: "إنشاء حساب",
      userOrEmail: "اسم المستخدم أو البريد الإلكتروني",
      password: "كلمة المرور",
      or: "أو",
      continueGuest: "متابعة كضيف (أوفلاين)",
      otherAuth: "خيارات تسجيل الدخول الأخرى",
      googleBtn: "المتابعة عبر Google",
      magicLabel: "الرابط السحري (Magic Link)",
      sendLink: "إرسال",
      account: "الحساب",
      sessionWarn: "ستنتهي جلستك خلال أقل من 5 دقائق.",
      extendSession: "تمديد الجلسة ساعة إضافية",
      exitFocus: "إنهاء التركيز",
      dailyGoalTitle: "الهدف اليومي",
      streakTitle: "السلسلة اليومية",
      daysUnit: "يوم",
      xpTitle: "نقاط الخبرة (XP)",
      wotdTitle: "كلمة اليوم",
      speakExShort: "مثال",
      continueTitle: "إكمال التعلّم",
      continueEmpty: "ابدأ رحلتك باختيار مستوى من الأسفل.",
      continueAction: "كمّل من آخر درس",
      srsQueue: "مراجعة (SRS)",
      quickMinute: "دقيقة واحدة (3)",
      bookmarksBtn: "المحفوظات",
      mistakesBtn: "سجل الأخطاء",
      confusingBtn: "المتشابهات",
      customWordsBtn: "كلماتي",
      dailyFiveTitle: "مهمة اليوم السريعة (5 كلمات)",
      practiceNow: "درّبني عليها",
      searchTitle: "بحث فوري شامل",
      clear: "مسح",
      levelsTitle: "المستويات (A1 - C2)",
      weeklyTitle: "ملخص آخر 7 أيام",
      heatmapTitle: "خريطة النشاط (30 يوم)",
      accuracyTitle: "دقة الاختبارات وأكثر الكلمات خطأ",
      backHome: "الرئيسية",
      backLessons: "الدروس",
      wordsTab: "الكلمات",
      flashcardsTab: "بطاقات سريعة",
      listenTab: "الاستماع التلقائي",
      practiceTab: "اختبار وألعاب",
      focusMode: "وضع التركيز",
      resetLesson: "تصفير الدرس",
      markLessonDone: "إتمام الدرس",
      peekMode: "إخفاء المعاني",
      compactView: "عرض مضغوط",
      shuffle: "خلط",
      autoListen: "استماع تلقائي",
      printPdf: "طباعة / PDF",
      playBtn: "تشغيل",
      pauseBtn: "إيقاف مؤقت",
      stopBtn: "إيقاف",
      navHome: "الرئيسية",
      navLessons: "الدروس",
      navSaved: "المحفوظات",
      navAudio: "الصوت"
    },
    en: {
      authWelcome: "Sign In",
      gateSub: "Sign in to sync your progress, or continue offline as a guest. Sessions expire after 1 hour.",
      signIn: "Sign In",
      signUp: "Sign Up",
      userOrEmail: "Username or Email",
      password: "Password",
      or: "OR",
      continueGuest: "Continue as Guest (Offline)",
      otherAuth: "Other sign-in options",
      googleBtn: "Continue with Google",
      magicLabel: "Magic Link",
      sendLink: "Send",
      account: "Account",
      sessionWarn: "Your session will expire in less than 5 minutes.",
      extendSession: "Extend 1 hour",
      exitFocus: "Exit Focus",
      dailyGoalTitle: "Daily Goal",
      streakTitle: "Daily Streak",
      daysUnit: "days",
      xpTitle: "XP Points",
      wotdTitle: "Word of the Day",
      speakExShort: "Example",
      continueTitle: "Continue Learning",
      continueEmpty: "Start your journey by selecting a level below.",
      continueAction: "Resume Last Lesson",
      srsQueue: "Review (SRS)",
      quickMinute: "Quick Minute (3)",
      bookmarksBtn: "Bookmarks",
      mistakesBtn: "Mistakes Bank",
      confusingBtn: "Confusing Words",
      customWordsBtn: "My Words",
      dailyFiveTitle: "Daily 5 Words",
      practiceNow: "Practice",
      searchTitle: "Instant Global Search",
      clear: "Clear",
      levelsTitle: "Levels (A1 - C2)",
      weeklyTitle: "Last 7 Days",
      heatmapTitle: "Activity Heatmap (30 days)",
      accuracyTitle: "Quiz Accuracy & Top Mistakes",
      backHome: "Home",
      backLessons: "Lessons",
      wordsTab: "Words",
      flashcardsTab: "Flashcards",
      listenTab: "Auto-Listen",
      practiceTab: "Practice & Games",
      focusMode: "Focus Mode",
      resetLesson: "Reset Lesson",
      markLessonDone: "Complete Lesson",
      peekMode: "Peek Mode",
      compactView: "Compact View",
      shuffle: "Shuffle",
      autoListen: "Auto-Listen",
      printPdf: "Print / PDF",
      playBtn: "Play",
      pauseBtn: "Pause",
      stopBtn: "Stop",
      navHome: "Home",
      navLessons: "Lessons",
      navSaved: "Saved",
      navAudio: "Audio"
    }
  };

  function defaultState() {
    return {
      lang: "ar",
      theme: "dark",
      perfMode: "balanced",
      fontSize: "md",
      dailyGoal: 20,
      primaryColor: "#ffffff",
      secondaryColor: "#10b981",
      vis: { phonetic: true, example: true, exampleAr: true, pos: true, root: true, mnemonic: true },
      profile: { name: "", avatar: "U" },
      reminder: { enabled: false, time: "20:00", lastDate: "" },
      learned: {},
      ratings: {},
      bookmarks: {},
      notes: {},
      mnemonics: {},
      tags: {},
      srs: {},
      mistakes: {},
      completedLessons: {},
      lessonScroll: {},
      customWords: [],
      dailyLog: {},
      xp: 0,
      quizStats: { correct: 0, total: 0 },
      lastLesson: null
    };
  }

  let state = loadState();
  let catalog = { levels: {} };
  let allWordsFlat = [];
  let currentLevel = null;
  let currentLesson = null;
  let currentLessonWords = [];
  let collectionMode = "bookmarks";
  let collectionWords = [];
  let fcWords = [];
  let fcIndex = 0;
  let activeWordFilter = "all";
  let activeTagFilter = "";
  let compactMode = false;
  let peekMode = false;
  let authMode = "login";
  let currentUser = null;
  let wotd = null;
  let sessionTimerId = null;
  let studyTimerId = null;
  let studySeconds = 0;
  let studyTimerRunning = false;
  let matchTimerId = null;
  let speedTimerId = null;

  const $ = (id) => document.getElementById(id);

  function loadState() {
    try {
      const raw = localStorage.getItem(STATE_KEY);
      if (!raw) return defaultState();
      const parsed = JSON.parse(raw);
      const base = defaultState();
      return Object.assign({}, base, parsed, {
        vis: Object.assign({}, base.vis, parsed.vis || {}),
        profile: Object.assign({}, base.profile, parsed.profile || {}),
        reminder: Object.assign({}, base.reminder, parsed.reminder || {}),
        quizStats: Object.assign({}, base.quizStats, parsed.quizStats || {})
      });
    } catch (_) {
      return defaultState();
    }
  }

  function saveState() {
    try {
      localStorage.setItem(STATE_KEY, JSON.stringify(state));
    } catch (_) {}
  }

  function todayKey() {
    const d = new Date();
    const y = d.getFullYear();
    const m = String(d.getMonth() + 1).padStart(2, "0");
    const day = String(d.getDate()).padStart(2, "0");
    return y + "-" + m + "-" + day;
  }

  function addDailyActivity(amount) {
    const k = todayKey();
    state.dailyLog[k] = (Number(state.dailyLog[k]) || 0) + (Number(amount) || 1);
    saveState();
  }

  function addXp(amount) {
    state.xp = (Number(state.xp) || 0) + (Number(amount) || 0);
    saveState();
  }

  function svgEl(paths, size) {
    const ns = "http://www.w3.org/2000/svg";
    const s = document.createElementNS(ns, "svg");
    s.setAttribute("viewBox", "0 0 24 24");
    s.setAttribute("fill", "none");
    s.setAttribute("stroke", "currentColor");
    s.setAttribute("stroke-width", "1.9");
    s.setAttribute("stroke-linecap", "round");
    s.setAttribute("stroke-linejoin", "round");
    s.setAttribute("aria-hidden", "true");
    if (size) {
      s.style.width = size + "px";
      s.style.height = size + "px";
    }
    paths.forEach((p) => {
      const el = document.createElementNS(ns, p.tag || "path");
      Object.keys(p).forEach((k) => {
        if (k !== "tag") el.setAttribute(k, p[k]);
      });
      s.appendChild(el);
    });
    return s;
  }

  function iconSpeak() {
    return svgEl([
      { tag: "polygon", points: "11 5 6 9 2 9 2 15 6 15 11 19 11 5" },
      { d: "M15.54 8.46a5 5 0 0 1 0 7.07" }
    ], 16);
  }
  function iconStar(filled) {
    const s = svgEl([{ tag: "polygon", points: "12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2" }], 16);
    if (filled) s.setAttribute("fill", "currentColor");
    return s;
  }
  function iconCopy() {
    return svgEl([
      { tag: "rect", x: "9", y: "9", width: "13", height: "13", rx: "2" },
      { d: "M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1" }
    ], 15);
  }
  function iconSlow() {
    return svgEl([
      { d: "M12 14l-3.5-3.5" },
      { d: "M3.34 19a10 10 0 1 1 17.32 0" }
    ], 15);
  }
  function iconTrash() {
    return svgEl([
      { d: "M3 6h18" },
      { d: "M8 6V4h8v2" },
      { d: "M6 6l1 14h10l1-14" }
    ], 15);
  }

  function showToast(msg, type) {
    const box = $("toastContainer");
    if (!box) return;
    const t = document.createElement("div");
    t.className = "toast is-" + (type || "info");
    t.textContent = msg;
    box.appendChild(t);
    setTimeout(() => { t.remove(); }, 3400);
  }

  function setStatus(id, msg, type) {
    const el = $(id);
    if (!el) return;
    el.className = "status-msg" + (type ? " is-" + type : "");
    el.textContent = msg || "";
  }

  function hexToRgb(hex) {
    const h = String(hex || "").trim().replace("#", "");
    if (!/^[0-9a-fA-F]{6}$/.test(h)) return null;
    return {
      r: parseInt(h.slice(0, 2), 16),
      g: parseInt(h.slice(2, 4), 16),
      b: parseInt(h.slice(4, 6), 16)
    };
  }

  function rgbToHex(r, g, b) {
    const c = (n) => Math.max(0, Math.min(255, Math.round(Number(n) || 0))).toString(16).padStart(2, "0");
    return "#" + c(r) + c(g) + c(b);
  }

  function contrastFg(hex) {
    const rgb = hexToRgb(hex);
    if (!rgb) return "#000000";
    const lum = (0.299 * rgb.r + 0.587 * rgb.g + 0.114 * rgb.b) / 255;
    return lum > 0.55 ? "#000000" : "#ffffff";
  }

  function applyColors() {
    const root = document.documentElement;
    const p = hexToRgb(state.primaryColor) ? state.primaryColor : "#ffffff";
    const s = hexToRgb(state.secondaryColor) ? state.secondaryColor : "#10b981";
    const pr = hexToRgb(p);
    const sr = hexToRgb(s);
    root.style.setProperty("--primary", p);
    root.style.setProperty("--primary-fg", contrastFg(p));
    root.style.setProperty("--primary-soft", "rgba(" + pr.r + "," + pr.g + "," + pr.b + ",0.14)");
    root.style.setProperty("--secondary", s);
    root.style.setProperty("--secondary-fg", contrastFg(s));
    root.style.setProperty("--secondary-soft", "rgba(" + sr.r + "," + sr.g + "," + sr.b + ",0.15)");
    syncColorInputs("primary", p);
    syncColorInputs("secondary", s);
  }

  function syncColorInputs(prefix, hex) {
    const rgb = hexToRgb(hex);
    if (!rgb) return;
    const sw = $(prefix + "Swatch");
    const pk = $(prefix + "Picker");
    const hx = $(prefix + "HexInput");
    const rEl = $(prefix + "RInput");
    const gEl = $(prefix + "GInput");
    const bEl = $(prefix + "BInput");
    if (sw) sw.style.background = hex;
    if (pk) pk.value = hex;
    if (hx && document.activeElement !== hx) hx.value = hex.toUpperCase();
    if (rEl && document.activeElement !== rEl) rEl.value = rgb.r;
    if (gEl && document.activeElement !== gEl) gEl.value = rgb.g;
    if (bEl && document.activeElement !== bEl) bEl.value = rgb.b;
  }

  function applyThemeAndPrefs() {
    const root = document.documentElement;
    root.setAttribute("data-theme", state.theme);
    root.setAttribute("data-perf", state.perfMode);
    root.setAttribute("lang", state.lang);
    root.setAttribute("dir", state.lang === "ar" ? "rtl" : "ltr");
    document.body.classList.remove("font-sm", "font-md", "font-lg");
    document.body.classList.add("font-" + (state.fontSize || "md"));

    const sun = $("themeIconSun");
    const moon = $("themeIconMoon");
    const aSun = $("authThemeIconSun");
    const aMoon = $("authThemeIconMoon");
    const isLight = state.theme === "light";
    if (sun) sun.hidden = isLight;
    if (moon) moon.hidden = !isLight;
    if (aSun) aSun.hidden = isLight;
    if (aMoon) aMoon.hidden = !isLight;

    const lb = $("langToggleBtn");
    const alb = $("authLangBtn");
    if (lb) lb.textContent = state.lang === "ar" ? "EN" : "ع";
    if (alb) alb.textContent = state.lang === "ar" ? "EN" : "ع";

    const dict = I18N[state.lang] || I18N.ar;
    document.querySelectorAll("[data-i18n]").forEach((el) => {
      const key = el.getAttribute("data-i18n");
      if (dict[key]) el.textContent = dict[key];
    });

    const av = (state.profile.avatar || (state.profile.name ? state.profile.name.slice(0, 1) : "U")).toUpperCase();
    if ($("headerAvatarText")) $("headerAvatarText").textContent = av;

    applyColors();
    if ($("perfModeSelect")) $("perfModeSelect").value = state.perfMode;
    if ($("dailyGoalSelect")) $("dailyGoalSelect").value = String(state.dailyGoal);
    if ($("fontSizeSelect")) $("fontSizeSelect").value = state.fontSize;
    if ($("visPhoneticCheck")) $("visPhoneticCheck").checked = !!state.vis.phonetic;
    if ($("visExampleCheck")) $("visExampleCheck").checked = !!state.vis.example;
    if ($("visExampleArCheck")) $("visExampleArCheck").checked = !!state.vis.exampleAr;
    if ($("visPosCheck")) $("visPosCheck").checked = !!state.vis.pos;
    if ($("visRootCheck")) $("visRootCheck").checked = !!state.vis.root;
    if ($("visMnemonicCheck")) $("visMnemonicCheck").checked = !!state.vis.mnemonic;
  }

  function showAuthPage(show) {
    const authView = $("authView");
    const appShell = $("appShell");
    if (show) {
      if (authView) authView.hidden = false;
      if (appShell) appShell.hidden = true;
      document.body.classList.add("auth-active");
    } else {
      if (authView) authView.hidden = true;
      if (appShell) appShell.hidden = false;
      document.body.classList.remove("auth-active");
    }
  }

  function showSection(name) {
    ["homeView", "levelView", "collectionView", "customWordsView", "confusingView", "lessonView"].forEach((id) => {
      const el = $(id);
      if (el) el.hidden = id !== name;
    });
    document.querySelectorAll("#bottomNav button").forEach((b) => {
      const nav = b.getAttribute("data-nav");
      b.classList.toggle("is-active",
        (name === "homeView" && nav === "home") ||
        ((name === "levelView" || name === "lessonView") && nav === "levels") ||
        (name === "collectionView" && nav === "bookmarks")
      );
    });
    if (name === "homeView") renderHome();
    window.scrollTo({ top: 0, behavior: state.perfMode === "lite" ? "auto" : "smooth" });
  }

  function startSessionWatcher() {
    if (sessionTimerId) clearInterval(sessionTimerId);
    sessionTimerId = setInterval(async () => {
      if (!currentUser && !window.VocabSync.isGuestMode()) return;
      const info = window.VocabSync.getSessionInfo();
      const banner = $("sessionWarningBanner");
      const leftEl = $("sessionLeftText");
      const extBtn = $("syncExtendSessionBtn");
      if (info.expired) {
        if (banner) banner.hidden = true;
        await window.VocabSync.signOut("timeout_1h");
        currentUser = null;
        showAuthPage(true);
        showToast("انتهت الجلسة بعد مرور ساعة. سجّل دخولك مجدداً.", "warning");
        return;
      }
      if (banner) banner.hidden = !info.warning;
      if (leftEl && extBtn) {
        const mins = Math.max(1, Math.ceil(info.remainingMs / 60000));
        leftEl.hidden = false;
        leftEl.textContent = mins + " د متبقية";
        extBtn.hidden = false;
      }
    }, 15000);
  }

  function wordIdOf(w, fallbackIdx) {
    if (w && w.id) return String(w.id);
    return String((w && w.level) || "CW") + "_" + String((w && w.lesson) || "0") + "_" + String((w && w.en) || fallbackIdx);
  }

  function normalizeWord(raw, levelId, lessonId, idx) {
    const w = raw || {};
    const en = w.en || w.word || w.term || "";
    const ar = w.ar || w.meaning || w.translation || "";
    const phonetic = w.phonetic || w.ipa || "";
    const example = w.example || w.ex || "";
    const exampleAr = w.exampleAr || w.example_ar || w.exAr || "";
    const pos = w.pos || w.type || "";
    const root = w.root || w.roots || "";
    const obj = { en, ar, phonetic, example, exampleAr, pos, root, level: levelId, lesson: lessonId };
    obj.id = wordIdOf(obj, idx);
    return obj;
  }

  async function loadData() {
    allWordsFlat = [];
    try {
      const res = await fetch("data/index.json");
      if (!res.ok) throw new Error("fetch failed");
      const data = await res.json();
      catalog = data && typeof data === "object" ? data : { levels: {} };
    } catch (_) {
      catalog = { levels: {} };
    }
    Object.keys(catalog.levels || {}).forEach((lv) => {
      const lessons = Array.isArray(catalog.levels[lv]) ? catalog.levels[lv] : [];
      lessons.forEach((ls) => {
        if (Array.isArray(ls.words)) {
          ls.words.forEach((w, idx) => {
            allWordsFlat.push(normalizeWord(w, lv, ls.id || ls.title, idx));
          });
        }
      });
    });
    (state.customWords || []).forEach((w, idx) => {
      allWordsFlat.push(normalizeWord(w, "MY", "custom", idx));
    });
  }

  function getLessonWordList(levelId, lesson) {
    if (!lesson) return [];
    if (Array.isArray(lesson.words)) {
      return lesson.words.map((w, idx) => normalizeWord(w, levelId, lesson.id || lesson.title, idx));
    }
    return [];
  }

  function computeStreak() {
    let streak = 0;
    const d = new Date();
    for (let i = 0; i < 365; i++) {
      const y = d.getFullYear();
      const m = String(d.getMonth() + 1).padStart(2, "0");
      const day = String(d.getDate()).padStart(2, "0");
      const k = y + "-" + m + "-" + day;
      if ((Number(state.dailyLog[k]) || 0) > 0) {
        streak += 1;
      } else if (i > 0) {
        break;
      }
      d.setDate(d.getDate() - 1);
    }
    return streak;
  }

  function renderHome() {
    const tKey = todayKey();
    const todayCount = Number(state.dailyLog[tKey]) || 0;
    const goal = Number(state.dailyGoal) || 20;
    const pct = Math.min(100, Math.round((todayCount / goal) * 100));
    const circ = 163.36;
    if ($("goalRingFg")) $("goalRingFg").style.strokeDashoffset = String(circ * (1 - pct / 100));
    if ($("goalRingText")) $("goalRingText").textContent = pct + "%";
    if ($("goalSubText")) $("goalSubText").textContent = todayCount + " / " + goal;

    const remaining = Math.max(0, allWordsFlat.length - Object.keys(state.learned).length);
    if ($("etaText")) {
      $("etaText").textContent = remaining > 0 ? ("متبقي ~" + Math.ceil(remaining / goal) + " يوم") : "اكتملت الكلمات";
    }

    if ($("dailyStreakCount")) $("dailyStreakCount").textContent = String(computeStreak());
    if ($("xpCount")) $("xpCount").textContent = String(state.xp || 0);

    // Week compare
    let thisW = 0, lastW = 0;
    const now = new Date();
    for (let i = 0; i < 14; i++) {
      const d = new Date(now);
      d.setDate(now.getDate() - i);
      const k = d.getFullYear() + "-" + String(d.getMonth() + 1).padStart(2, "0") + "-" + String(d.getDate()).padStart(2, "0");
      const v = Number(state.dailyLog[k]) || 0;
      if (i < 7) thisW += v; else lastW += v;
    }
    if ($("weekCompareText")) {
      const diff = thisW - lastW;
      $("weekCompareText").textContent = (diff >= 0 ? "+" : "") + diff + " عن الأسبوع الماضي";
    }

    // Badges
    const bRow = $("badgesRow");
    if (bRow) {
      bRow.replaceChildren();
      [
        { label: "أول كلمة", ok: Object.keys(state.learned).length >= 1 },
        { label: "50 XP", ok: (state.xp || 0) >= 50 },
        { label: "سلسلة 3 أيام", ok: computeStreak() >= 3 }
      ].forEach((b) => {
        const s = document.createElement("span");
        s.className = "badge-chip" + (b.ok ? " unlocked" : "");
        s.textContent = b.label;
        bRow.appendChild(s);
      });
    }

    // Word of the day
    if (!wotd && allWordsFlat.length) wotd = allWordsFlat[Math.floor(Math.random() * allWordsFlat.length)];
    renderWotd();

    // Daily 5
    renderDailyFive();

    // Continue
    if (state.lastLesson && $("continueBtn")) {
      $("continueText").textContent = state.lastLesson.level + " - " + (state.lastLesson.title || state.lastLesson.id);
      $("continueBtn").hidden = false;
    }

    // Levels grid
    renderLevelsGrid();

    // Weekly chart
    const chart = $("weeklyChart");
    if (chart) {
      chart.replaceChildren();
      let maxV = 1;
      const days = [];
      for (let i = 6; i >= 0; i--) {
        const d = new Date(now);
        d.setDate(now.getDate() - i);
        const k = d.getFullYear() + "-" + String(d.getMonth() + 1).padStart(2, "0") + "-" + String(d.getDate()).padStart(2, "0");
        const v = Number(state.dailyLog[k]) || 0;
        if (v > maxV) maxV = v;
        days.push({ label: String(d.getDate()), val: v });
      }
      days.forEach((item) => {
        const col = document.createElement("div");
        col.className = "bar-col";
        const track = document.createElement("div");
        track.className = "bar-track";
        const fill = document.createElement("div");
        fill.className = "bar-fill";
        fill.style.height = Math.round((item.val / maxV) * 100) + "%";
        track.appendChild(fill);
        const lbl = document.createElement("span");
        lbl.className = "bar-label";
        lbl.textContent = item.label;
        col.appendChild(track);
        col.appendChild(lbl);
        chart.appendChild(col);
      });
    }

    // 30-day heatmap
    const hm = $("activityHeatmap");
    if (hm) {
      hm.replaceChildren();
      for (let i = 29; i >= 0; i--) {
        const d = new Date(now);
        d.setDate(now.getDate() - i);
        const k = d.getFullYear() + "-" + String(d.getMonth() + 1).padStart(2, "0") + "-" + String(d.getDate()).padStart(2, "0");
        const v = Number(state.dailyLog[k]) || 0;
        const cell = document.createElement("div");
        cell.className = "heat-cell" + (v >= 20 ? " heat-l4" : v >= 10 ? " heat-l3" : v >= 4 ? " heat-l2" : v >= 1 ? " heat-l1" : "");
        cell.title = k + ": " + v;
        hm.appendChild(cell);
      }
    }

    // Accuracy & mistakes
    const q = state.quizStats || { correct: 0, total: 0 };
    if ($("quizAccuracySummary")) {
      $("quizAccuracySummary").textContent = q.total ? (Math.round((q.correct / q.total) * 100) + "% (" + q.correct + "/" + q.total + ")") : "لا يوجد بعد";
    }
    const tm = $("topMistakesList");
    if (tm) {
      tm.replaceChildren();
      const entries = Object.keys(state.mistakes).sort((a, b) => state.mistakes[b] - state.mistakes[a]).slice(0, 10);
      if (!entries.length) {
        const s = document.createElement("span");
        s.className = "muted small";
        s.textContent = "لا توجد أخطاء مسجلة.";
        tm.appendChild(s);
      } else {
        entries.forEach((id) => {
          const w = allWordsFlat.find((x) => x.id === id);
          if (!w) return;
          const s = document.createElement("span");
          s.className = "badge-chip unlocked";
          s.textContent = w.en + " (" + state.mistakes[id] + ")";
          tm.appendChild(s);
        });
      }
    }
  }

  function renderWotd() {
    if (!wotd) return;
    if ($("wotdWord")) $("wotdWord").textContent = wotd.en;
    if ($("wotdPhonetic")) $("wotdPhonetic").textContent = wotd.phonetic || "";
    if ($("wotdMeaning")) $("wotdMeaning").textContent = wotd.ar;
    if ($("wotdExample")) $("wotdExample").textContent = wotd.example || "";
    const bm = $("wotdBookmarkBtn");
    if (bm) {
      bm.replaceChildren(iconStar(!!state.bookmarks[wotd.id]));
    }
  }

  function renderDailyFive() {
    const el = $("dailyFiveList");
    if (!el) return;
    el.replaceChildren();
    const list = allWordsFlat.slice(0, 5);
    if (!list.length) {
      const m = document.createElement("div");
      m.className = "muted small";
      m.textContent = "أضف كلمات أو افتح الموقع عبر استضافة لقراءة ملفات الدروس.";
      el.appendChild(m);
      return;
    }
    list.forEach((w) => {
      const row = document.createElement("div");
      row.className = "daily-five-item";
      const txt = document.createElement("div");
      const en = document.createElement("strong");
      en.textContent = w.en;
      const ar = document.createElement("div");
      ar.className = "muted small";
      ar.textContent = w.ar;
      txt.appendChild(en);
      txt.appendChild(ar);
      const sp = document.createElement("button");
      sp.type = "button";
      sp.className = "secondary icon-only";
      sp.appendChild(iconSpeak());
      sp.addEventListener("click", () => window.VocabAudio.speakWord(w));
      row.appendChild(txt);
      row.appendChild(sp);
      el.appendChild(row);
    });
  }

  function renderLevelsGrid() {
    const grid = $("levelsGrid");
    if (!grid) return;
    grid.replaceChildren();
    LEVELS.forEach((lv) => {
      const lessons = (catalog.levels && catalog.levels[lv.id]) || [];
      const done = lessons.filter((ls) => state.completedLessons[lv.id + "_" + (ls.id || ls.title)]).length;
      const pct = lessons.length ? Math.round((done / lessons.length) * 100) : 0;

      const card = document.createElement("div");
      card.className = "card card-interactive level-card";
      card.style.cursor = "pointer";

      const pill = document.createElement("span");
      pill.className = "level-pill";
      pill.textContent = lv.id;

      const h = document.createElement("h3");
      h.style.margin = "0";
      h.textContent = state.lang === "ar" ? lv.nameAr : lv.nameEn;

      const track = document.createElement("div");
      track.className = "progress-track";
      const fill = document.createElement("div");
      fill.className = "progress-fill";
      fill.style.width = pct + "%";
      track.appendChild(fill);

      const meta = document.createElement("div");
      meta.className = "muted small";
      meta.textContent = lessons.length ? (done + " / " + lessons.length + " دروس") : "جاهز";

      card.appendChild(pill);
      card.appendChild(h);
      card.appendChild(track);
      card.appendChild(meta);
      card.addEventListener("click", () => openLevel(lv.id));
      grid.appendChild(card);
    });
  }

  function openLevel(levelId) {
    currentLevel = levelId;
    const lv = LEVELS.find((x) => x.id === levelId) || { id: levelId, nameAr: levelId, nameEn: levelId };
    $("levelViewTitle").textContent = state.lang === "ar" ? lv.nameAr : lv.nameEn;
    const lessons = (catalog.levels && catalog.levels[levelId]) || [];
    const done = lessons.filter((ls) => state.completedLessons[levelId + "_" + (ls.id || ls.title)]).length;
    const pct = lessons.length ? Math.round((done / lessons.length) * 100) : 0;
    $("levelViewProgressFill").style.width = pct + "%";
    $("levelViewMeta").textContent = done + " / " + lessons.length + " دروس مكتملة (" + pct + "%)";
    const grid = $("lessonsGrid");
    grid.replaceChildren();
    if (!lessons.length) {
      const empty = document.createElement("div");
      empty.className = "card muted small";
      empty.textContent = "لا توجد دروس محمّلة لهذا المستوى حالياً. تأكد من فتح الموقع عبر رابط استضافة (https) أو تحقق من مجلد data.";
      grid.appendChild(empty);
    }
    lessons.forEach((ls, idx) => {
      const key = levelId + "_" + (ls.id || ls.title || idx);
      const isDone = !!state.completedLessons[key];
      const card = document.createElement("div");
      card.className = "card card-interactive level-card";
      card.style.cursor = "pointer";
      const badge = document.createElement("span");
      badge.className = "level-pill" + (isDone ? " sec" : "");
      badge.textContent = isDone ? "مكتمل" : ("درس " + (idx + 1));
      const h = document.createElement("h3");
      h.style.margin = "0";
      h.textContent = ls.title || ("Lesson " + (idx + 1));
      const count = document.createElement("div");
      count.className = "muted small";
      count.textContent = (Array.isArray(ls.words) ? ls.words.length : 0) + " كلمة";
      card.appendChild(badge);
      card.appendChild(h);
      card.appendChild(count);
      card.addEventListener("click", () => openLesson(levelId, ls));
      grid.appendChild(card);
    });
    showSection("levelView");
  }

  function openLesson(levelId, lesson) {
    currentLevel = levelId;
    currentLesson = lesson;
    currentLessonWords = getLessonWordList(levelId, lesson);
    state.lastLesson = { level: levelId, id: lesson.id || lesson.title, title: lesson.title };
    saveState();
    $("lessonViewTitle").textContent = levelId + " - " + (lesson.title || lesson.id);
    $("lessonViewSubtitle").textContent = currentLessonWords.length + " كلمة";
    const learnedCount = currentLessonWords.filter((w) => state.learned[w.id]).length;
    const memPct = currentLessonWords.length ? Math.round((learnedCount / currentLessonWords.length) * 100) : 0;
    $("lessonMemoryStrength").textContent = "قوة الذاكرة: " + memPct + "%";
    switchLessonTab("words");
    renderLessonWords();
    showSection("lessonView");
    location.hash = encodeURIComponent(levelId + "/" + (lesson.id || ""));
  }

  function switchLessonTab(tab) {
    document.querySelectorAll(".lesson-tab[data-tab]").forEach((b) => {
      b.classList.toggle("is-active", b.getAttribute("data-tab") === tab);
    });
    $("tabWords").hidden = tab !== "words";
    $("tabFlashcards").hidden = tab !== "flashcards";
    $("tabListen").hidden = tab !== "listen";
    $("tabPractice").hidden = tab !== "practice";
    if (tab === "flashcards") {
      fcWords = currentLessonWords.slice();
      fcIndex = 0;
      renderFlashcard();
    }
    if (tab === "listen") renderListenStage();
  }

  function createWordCard(w, onChanged) {
    const rating = state.ratings[w.id] || "";
    const card = document.createElement("div");
    card.className = "card word-card" + (rating ? " rate-" + rating : "");

    const head = document.createElement("div");
    head.className = "word-head";

    const left = document.createElement("div");
    const enRow = document.createElement("div");
    enRow.className = "word-en-row";
    const en = document.createElement("span");
    en.className = "word-en";
    en.textContent = w.en;
    enRow.appendChild(en);
    if (state.vis.pos && w.pos) {
      const pos = document.createElement("span");
      pos.className = "word-pos";
      pos.textContent = w.pos;
      enRow.appendChild(pos);
    }
    const ar = document.createElement("div");
    ar.className = "word-ar";
    ar.textContent = w.ar;
    ar.addEventListener("click", () => ar.classList.toggle("revealed"));
    left.appendChild(enRow);
    left.appendChild(ar);

    const actions = document.createElement("div");
    actions.className = "btn-row";

    const spBtn = document.createElement("button");
    spBtn.type = "button";
    spBtn.className = "secondary icon-only";
    spBtn.title = "نطق";
    spBtn.appendChild(iconSpeak());
    spBtn.addEventListener("click", () => window.VocabAudio.speakWord(w));

    const slBtn = document.createElement("button");
    slBtn.type = "button";
    slBtn.className = "secondary icon-only";
    slBtn.title = "0.6x";
    slBtn.appendChild(iconSlow());
    slBtn.addEventListener("click", () => window.VocabAudio.speakWord(w, { slow: true }));

    const bmBtn = document.createElement("button");
    bmBtn.type = "button";
    bmBtn.className = "secondary icon-only";
    bmBtn.title = "حفظ";
    bmBtn.appendChild(iconStar(!!state.bookmarks[w.id]));
    bmBtn.addEventListener("click", () => {
      if (state.bookmarks[w.id]) delete state.bookmarks[w.id]; else state.bookmarks[w.id] = 1;
      saveState();
      bmBtn.replaceChildren(iconStar(!!state.bookmarks[w.id]));
      if (onChanged) onChanged();
    });

    const cpBtn = document.createElement("button");
    cpBtn.type = "button";
    cpBtn.className = "secondary icon-only";
    cpBtn.title = "نسخ";
    cpBtn.appendChild(iconCopy());
    cpBtn.addEventListener("click", () => {
      const txt = w.en + " - " + w.ar + (w.example ? "\n" + w.example : "");
      if (navigator.clipboard) navigator.clipboard.writeText(txt).catch(() => {});
      showToast("تم نسخ الكلمة", "success");
    });

    // Traffic light rating
    const tl = document.createElement("div");
    tl.className = "tl-group";
    ["red", "yellow", "green"].forEach((c) => {
      const b = document.createElement("button");
      b.type = "button";
      b.className = "tl-btn tl-" + c + (rating === c ? " is-on" : "");
      b.title = c === "red" ? "صعبة" : c === "yellow" ? "متوسطة" : "متقنة";
      b.textContent = c === "red" ? "1" : c === "yellow" ? "2" : "3";
      b.addEventListener("click", () => {
        state.ratings[w.id] = c;
        state.learned[w.id] = 1;
        state.srs[w.id] = Date.now() + (c === "green" ? 3 : c === "yellow" ? 1 : 0.25) * 86400000;
        addDailyActivity(1);
        addXp(5);
        saveState();
        card.className = "card word-card rate-" + c;
        if (onChanged) onChanged();
      });
      tl.appendChild(b);
    });

    actions.appendChild(spBtn);
    actions.appendChild(slBtn);
    actions.appendChild(bmBtn);
    actions.appendChild(cpBtn);
    actions.appendChild(tl);
    head.appendChild(left);
    head.appendChild(actions);
    card.appendChild(head);

    const extra = document.createElement("div");
    extra.className = "word-extra-block";
    if (state.vis.phonetic && w.phonetic) {
      const ph = document.createElement("div");
      ph.className = "word-meta-extra";
      ph.textContent = w.phonetic;
      extra.appendChild(ph);
    }
    if (state.vis.example && w.example) {
      const exRow = document.createElement("div");
      exRow.className = "btn-row";
      const ex = document.createElement("span");
      ex.className = "small";
      ex.textContent = w.example;
      const exBtn = document.createElement("button");
      exBtn.type = "button";
      exBtn.className = "secondary small-btn";
      exBtn.textContent = "نطق المثال";
      exBtn.addEventListener("click", () => window.VocabAudio.speakWord(w, { example: true }));
      exRow.appendChild(ex);
      exRow.appendChild(exBtn);
      extra.appendChild(exRow);
    }
    if (state.vis.exampleAr && w.exampleAr) {
      const exAr = document.createElement("div");
      exAr.className = "muted small";
      exAr.textContent = w.exampleAr;
      extra.appendChild(exAr);
    }
    if (state.vis.root && w.root) {
      const rt = document.createElement("div");
      rt.className = "word-meta-extra";
      rt.textContent = "الجذر: " + w.root;
      extra.appendChild(rt);
    }
    if (state.vis.mnemonic && state.mnemonics[w.id]) {
      const mn = document.createElement("div");
      mn.className = "word-meta-extra";
      mn.textContent = "ربط ذهني: " + state.mnemonics[w.id];
      extra.appendChild(mn);
    }
    card.appendChild(extra);

    const noteBox = document.createElement("div");
    noteBox.className = "note-box";
    const noteInp = document.createElement("textarea");
    noteInp.placeholder = "ملاحظة شخصية أو رابط ذهني...";
    noteInp.value = state.notes[w.id] || "";
    noteInp.addEventListener("change", () => {
      state.notes[w.id] = noteInp.value.trim();
      saveState();
    });
    noteBox.appendChild(noteInp);
    card.appendChild(noteBox);

    return card;
  }

  function renderLessonWords() {
    const listEl = $("wordsList");
    if (!listEl) return;
    listEl.classList.toggle("is-compact", compactMode);
    listEl.replaceChildren();
    const q = ($("lessonWordsSearch") ? $("lessonWordsSearch").value : "").trim().toLowerCase();
    const filtered = currentLessonWords.filter((w) => {
      if (q && !(w.en.toLowerCase().includes(q) || w.ar.includes(q))) return false;
      if (activeTagFilter && (state.tags[w.id] || "") !== activeTagFilter) return false;
      if (activeWordFilter === "unlearned") return !state.learned[w.id];
      if (activeWordFilter === "bookmarked") return !!state.bookmarks[w.id];
      if (activeWordFilter === "review") return (state.srs[w.id] || 0) <= Date.now();
      if (activeWordFilter === "red" || activeWordFilter === "yellow" || activeWordFilter === "green") {
        return state.ratings[w.id] === activeWordFilter;
      }
      return true;
    });
    if (!filtered.length) {
      const empty = document.createElement("div");
      empty.className = "card muted small";
      empty.textContent = "لا توجد كلمات مطابقة للفلتر.";
      listEl.appendChild(empty);
      return;
    }
    filtered.forEach((w) => listEl.appendChild(createWordCard(w)));
  }

  function renderFlashcard() {
    const counter = $("fcCounter");
    if (!fcWords.length) {
      if (counter) counter.textContent = "0 / 0";
      return;
    }
    const w = fcWords[fcIndex];
    if (counter) counter.textContent = (fcIndex + 1) + " / " + fcWords.length;
    $("fcWord").textContent = w.en;
    $("fcPhonetic").textContent = w.phonetic || "";
    $("fcMeaning").textContent = w.ar;
    $("fcExample").textContent = w.example || "";
    $("fcExampleAr").textContent = w.exampleAr || "";
    $("fcMnemonic").textContent = state.mnemonics[w.id] || "";
    const pos = $("fcPos");
    if (pos) {
      pos.hidden = !w.pos;
      pos.textContent = w.pos || "";
    }
    $("flashcardEl").classList.remove("is-flipped");
    if ($("fcAutoSpeakCheck") && $("fcAutoSpeakCheck").checked) {
      window.VocabAudio.speakWord(w);
    }
  }

  function renderListenStage() {
    const st = window.VocabAudio.getState();
    const item = st.currentItem || currentLessonWords[0] || null;
    $("listenCounter").textContent = st.queueLength ? ((st.currentIndex + 1) + " / " + st.queueLength) : ("0 / " + currentLessonWords.length);
    $("listenWord").textContent = item ? item.en : "—";
    $("listenPhonetic").textContent = item ? (item.phonetic || "") : "";
    const showM = $("listenShowMeaningCheck") ? $("listenShowMeaningCheck").checked : true;
    $("listenMeaning").textContent = item && showM ? item.ar : "";
    $("listenExample").textContent = item ? (item.example || "") : "";

    const sl = $("listenSleepLeft");
    if (sl) {
      if (st.sleepLeftSec > 0) {
        const m = Math.floor(st.sleepLeftSec / 60);
        const s = String(st.sleepLeftSec % 60).padStart(2, "0");
        sl.hidden = false;
        sl.textContent = "المؤقت: " + m + ":" + s;
      } else {
        sl.hidden = true;
      }
    }

    const playIcon = $("listenPlayIcon");
    const pauseIcon = $("listenPauseIcon");
    const playLbl = $("listenPlayLabel");
    const active = st.playing && !st.paused;
    if (playIcon) playIcon.hidden = active;
    if (pauseIcon) pauseIcon.hidden = !active;
    if (playLbl) playLbl.textContent = active ? "إيقاف مؤقت" : "تشغيل";

    const mp = $("miniPlayer");
    if (mp) {
      mp.hidden = !st.playing;
      if (item) $("miniPlayerWord").textContent = item.en + " - " + item.ar;
      $("miniPlayerMeta").textContent = st.settings.rate.toFixed(2) + "x • " + st.settings.interval.toFixed(1) + "s";
      if ($("miniPlayIcon")) $("miniPlayIcon").hidden = active;
      if ($("miniPauseIcon")) $("miniPauseIcon").hidden = !active;
    }
  }

  function shuffleArr(arr) {
    const a = arr.slice();
    for (let i = a.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      const tmp = a[i]; a[i] = a[j]; a[j] = tmp;
    }
    return a;
  }

  function exportAnkiCsv(words, filename) {
    if (!words.length) {
      showToast("لا توجد كلمات للتصدير.", "warning");
      return;
    }
    const esc = (s) => '"' + String(s || "").replace(/"/g, '""') + '"';
    const rows = words.map((w) => [esc(w.en), esc(w.ar + (w.example ? "\n" + w.example : ""))].join(","));
    const blob = new Blob([rows.join("\n")], { type: "text/csv;charset=utf-8" });
    const a = document.createElement("a");
    a.href = URL.createObjectURL(blob);
    a.download = filename || "vocabulary-anki.csv";
    a.click();
    window.VocabSync.logActivity("export_anki", words.length + " words");
    showToast("تم تصدير ملف Anki CSV", "success");
  }

  function startQuiz(arenaId, words, count, mode) {
    const arena = $(arenaId);
    if (!arena) return;
    if (speedTimerId) { clearInterval(speedTimerId); speedTimerId = null; }
    if (matchTimerId) { clearInterval(matchTimerId); matchTimerId = null; }
    const pool = shuffleArr(words).slice(0, Math.max(1, count));
    if (pool.length < 2) {
      arena.replaceChildren();
      const c = document.createElement("div");
      c.className = "card muted small";
      c.textContent = "تحتاج كلمتين على الأقل لبدء الاختبار.";
      arena.appendChild(c);
      return;
    }
    let idx = 0, score = 0;

    function renderQ() {
      arena.replaceChildren();
      if (idx >= pool.length) {
        const done = document.createElement("div");
        done.className = "card";
        const h = document.createElement("h3");
        h.textContent = "انتهى الاختبار: " + score + " / " + pool.length;
        const b = document.createElement("button");
        b.type = "button";
        b.className = "accent small-btn";
        b.textContent = "إعادة";
        b.addEventListener("click", () => startQuiz(arenaId, words, count, mode));
        done.appendChild(h);
        done.appendChild(b);
        arena.appendChild(done);
        addXp(score * 10);
        return;
      }
      const w = pool[idx];
      const box = document.createElement("div");
      box.className = "card";
      const top = document.createElement("div");
      top.className = "section-head";
      const c = document.createElement("span");
      c.className = "level-pill";
      c.textContent = (idx + 1) + " / " + pool.length;
      top.appendChild(c);

      let tSpan = null;
      if (mode === "speed") {
        let left = 5;
        tSpan = document.createElement("span");
        tSpan.className = "level-pill sec";
        tSpan.textContent = left + "s";
        top.appendChild(tSpan);
        speedTimerId = setInterval(() => {
          left -= 1;
          if (tSpan) tSpan.textContent = left + "s";
          if (left <= 0) {
            clearInterval(speedTimerId);
            idx += 1;
            renderQ();
          }
        }, 1000);
      }

      const prompt = document.createElement("h2");
      prompt.style.margin = "8px 0";
      if (mode === "reverse") {
        prompt.textContent = w.ar;
      } else if (mode === "audio") {
        prompt.textContent = "استمع واختر المعنى الصحيح";
        window.VocabAudio.speakWord(w);
      } else if (mode === "fill" && w.example) {
        const re = new RegExp(w.en.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"), "ig");
        prompt.textContent = w.example.replace(re, "______");
      } else {
        prompt.textContent = w.en;
      }

      box.appendChild(top);
      box.appendChild(prompt);

      if (mode === "audio") {
        const sp = document.createElement("button");
        sp.type = "button";
        sp.className = "secondary small-btn";
        sp.textContent = "إعادة النطق";
        sp.addEventListener("click", () => window.VocabAudio.speakWord(w));
        box.appendChild(sp);
      }

      if (mode === "spell") {
        window.VocabAudio.speakWord(w);
        const inp = document.createElement("input");
        inp.type = "text";
        inp.placeholder = "اكتب الكلمة بالإنجليزية...";
        inp.style.marginTop = "10px";
        const chk = document.createElement("button");
        chk.type = "button";
        chk.className = "accent";
        chk.style.marginTop = "10px";
        chk.textContent = "تحقق";
        chk.addEventListener("click", () => {
          const ok = inp.value.trim().toLowerCase() === w.en.toLowerCase();
          state.quizStats.total += 1;
          if (ok) { score += 1; state.quizStats.correct += 1; showToast("إجابة صحيحة", "success"); }
          else { state.mistakes[w.id] = (state.mistakes[w.id] || 0) + 1; showToast("الصحيح: " + w.en, "error"); }
          saveState();
          idx += 1;
          setTimeout(renderQ, 650);
        });
        box.appendChild(inp);
        box.appendChild(chk);
      } else {
        const distractors = shuffleArr(words.filter((x) => x.id !== w.id)).slice(0, 3);
        const opts = shuffleArr([w].concat(distractors));
        const grid = document.createElement("div");
        grid.className = "quiz-options";
        opts.forEach((opt) => {
          const b = document.createElement("button");
          b.type = "button";
          b.className = "secondary quiz-opt";
          b.textContent = (mode === "reverse" || mode === "fill") ? opt.en : opt.ar;
          b.addEventListener("click", () => {
            if (speedTimerId) { clearInterval(speedTimerId); speedTimerId = null; }
            const ok = opt.id === w.id;
            state.quizStats.total += 1;
            if (ok) {
              score += 1;
              state.quizStats.correct += 1;
              b.classList.add("is-correct");
            } else {
              state.mistakes[w.id] = (state.mistakes[w.id] || 0) + 1;
              b.classList.add("is-wrong");
            }
            addDailyActivity(1);
            saveState();
            idx += 1;
            setTimeout(renderQ, 550);
          });
          grid.appendChild(b);
        });
        box.appendChild(grid);
      }
      arena.appendChild(box);
    }
    renderQ();
  }

  function startMatchGame(arenaId, words) {
    const arena = $(arenaId);
    if (!arena) return;
    if (matchTimerId) { clearInterval(matchTimerId); matchTimerId = null; }
    const pool = shuffleArr(words).slice(0, 4);
    if (pool.length < 2) return;
    const tiles = shuffleArr(
      pool.map((w) => ({ id: w.id, text: w.en, side: "en" }))
        .concat(pool.map((w) => ({ id: w.id, text: w.ar, side: "ar" })))
    );
    let selected = null, matched = 0, left = 30;
    arena.replaceChildren();
    const card = document.createElement("div");
    card.className = "card";
    const head = document.createElement("div");
    head.className = "section-head";
    const tm = document.createElement("span");
    tm.className = "level-pill sec";
    tm.textContent = left + "s";
    const title = document.createElement("strong");
    title.textContent = "لعبة المطابقة";
    head.appendChild(title);
    head.appendChild(tm);
    const grid = document.createElement("div");
    grid.className = "match-grid";
    matchTimerId = setInterval(() => {
      left -= 1;
      tm.textContent = left + "s";
      if (left <= 0) { clearInterval(matchTimerId); showToast("انتهى الوقت", "warning"); }
    }, 1000);
    tiles.forEach((tile) => {
      const b = document.createElement("button");
      b.type = "button";
      b.className = "match-tile";
      b.textContent = tile.text;
      b.addEventListener("click", () => {
        if (b.classList.contains("is-matched")) return;
        if (!selected) {
          selected = { tile, el: b };
          b.classList.add("is-selected");
        } else if (selected.el === b) {
          b.classList.remove("is-selected");
          selected = null;
        } else {
          if (selected.tile.id === tile.id && selected.tile.side !== tile.side) {
            b.classList.add("is-matched");
            selected.el.classList.add("is-matched");
            matched += 1;
            addXp(10);
            if (matched >= pool.length) {
              clearInterval(matchTimerId);
              showToast("ممتاز! أكملت المطابقة", "success");
            }
          } else {
            b.classList.add("is-error");
            const prev = selected.el;
            prev.classList.add("is-error");
            setTimeout(() => { b.classList.remove("is-error"); prev.classList.remove("is-error"); }, 350);
          }
          selected.el.classList.remove("is-selected");
          selected = null;
        }
      });
      grid.appendChild(b);
    });
    card.appendChild(head);
    card.appendChild(grid);
    arena.appendChild(card);
  }

  function openCollection(mode) {
    collectionMode = mode;
    if (mode === "bookmarks") {
      collectionWords = allWordsFlat.filter((w) => state.bookmarks[w.id]);
      $("collectionTitle").textContent = "المحفوظات";
      $("collectionClearMistakesBtn").hidden = true;
    } else if (mode === "srs") {
      collectionWords = allWordsFlat.filter((w) => (state.srs[w.id] || 0) <= Date.now()).slice(0, 30);
      $("collectionTitle").textContent = "مراجعة التكرار المتباعد (SRS)";
      $("collectionClearMistakesBtn").hidden = true;
    } else if (mode === "quick") {
      collectionWords = allWordsFlat.slice(0, 3);
      $("collectionTitle").textContent = "وضع الدقيقة الواحدة (3 كلمات)";
      $("collectionClearMistakesBtn").hidden = true;
    } else {
      collectionWords = allWordsFlat.filter((w) => (state.mistakes[w.id] || 0) > 0);
      $("collectionTitle").textContent = "سجل الأخطاء الذكي";
      $("collectionClearMistakesBtn").hidden = false;
    }
    $("collectionSub").textContent = collectionWords.length + " كلمة";
    renderCollectionList();
    showSection("collectionView");
  }

  function renderCollectionList() {
    const el = $("collectionWordsList");
    if (!el) return;
    el.classList.toggle("is-compact", compactMode);
    el.replaceChildren();
    if (!collectionWords.length) {
      const m = document.createElement("div");
      m.className = "card muted small";
      m.textContent = "القائمة فارغة حالياً.";
      el.appendChild(m);
      return;
    }
    collectionWords.forEach((w) => el.appendChild(createWordCard(w, renderCollectionList)));
  }

  function renderCustomWords() {
    const el = $("cwList");
    if (!el) return;
    el.replaceChildren();
    (state.customWords || []).forEach((w, idx) => {
      const card = createWordCard(normalizeWord(w, "MY", "custom", idx));
      const del = document.createElement("button");
      del.type = "button";
      del.className = "danger small-btn";
      del.appendChild(iconTrash());
      const sp = document.createElement("span");
      sp.textContent = "حذف";
      del.appendChild(sp);
      del.addEventListener("click", () => {
        state.customWords.splice(idx, 1);
        saveState();
        loadData().then(renderCustomWords);
      });
      card.appendChild(del);
      el.appendChild(card);
    });
  }

  function renderConfusing() {
    const el = $("confusingList");
    if (!el) return;
    el.replaceChildren();
    CONFUSING_PAIRS.forEach((c) => {
      const card = document.createElement("div");
      card.className = "card";
      const h = document.createElement("h3");
      h.style.margin = "0 0 6px";
      h.textContent = c.pair;
      const n = document.createElement("p");
      n.className = "small";
      n.style.margin = "0 0 6px";
      n.textContent = c.noteAr;
      const ex = document.createElement("div");
      ex.className = "muted small";
      ex.textContent = c.ex;
      card.appendChild(h);
      card.appendChild(n);
      card.appendChild(ex);
      el.appendChild(card);
    });
  }

  function renderShareCanvas() {
    const canvas = $("shareCanvas");
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;
    ctx.fillStyle = "#000000";
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    ctx.strokeStyle = state.secondaryColor || "#10b981";
    ctx.lineWidth = 6;
    ctx.strokeRect(24, 24, canvas.width - 48, canvas.height - 48);
    ctx.fillStyle = "#ffffff";
    ctx.font = "bold 46px system-ui, sans-serif";
    ctx.fillText("vocabulary", 64, 100);
    ctx.font = "28px system-ui, sans-serif";
    ctx.fillStyle = "#a3a3a3";
    ctx.fillText(state.profile.name || "Learner", 64, 152);
    ctx.fillStyle = state.secondaryColor || "#10b981";
    ctx.font = "bold 42px system-ui, sans-serif";
    ctx.fillText("Streak: " + computeStreak() + " days", 64, 245);
    ctx.fillText("XP: " + (state.xp || 0), 64, 305);
    ctx.fillText("Learned: " + Object.keys(state.learned).length + " words", 64, 365);
  }

  function renderActivityLog() {
    const el = $("activityLogList");
    if (!el) return;
    el.replaceChildren();
    const list = window.VocabSync.getActivityLog();
    if (!list.length) {
      const m = document.createElement("div");
      m.className = "muted small";
      m.textContent = "لا توجد أحداث مسجلة.";
      el.appendChild(m);
      return;
    }
    list.forEach((entry) => {
      const row = document.createElement("div");
      row.className = "log-row";
      const a = document.createElement("strong");
      a.textContent = entry.action + (entry.detail ? " - " + entry.detail : "");
      const t = document.createElement("span");
      t.className = "muted";
      t.textContent = new Date(entry.time).toLocaleString();
      row.appendChild(a);
      row.appendChild(t);
      el.appendChild(row);
    });
  }

  function bindColorControls(prefix, stateKey) {
    const pk = $(prefix + "Picker");
    const hx = $(prefix + "HexInput");
    const rEl = $(prefix + "RInput");
    const gEl = $(prefix + "GInput");
    const bEl = $(prefix + "BInput");
    if (pk) pk.addEventListener("input", () => { state[stateKey] = pk.value; saveState(); applyColors(); });
    if (hx) hx.addEventListener("input", () => {
      const v = hx.value.trim();
      const norm = v.startsWith("#") ? v : "#" + v;
      if (/^#[0-9a-fA-F]{6}$/.test(norm)) {
        state[stateKey] = norm.toLowerCase();
        saveState();
        applyColors();
      }
    });
    [rEl, gEl, bEl].forEach((inp) => {
      if (!inp) return;
      inp.addEventListener("input", () => {
        state[stateKey] = rgbToHex(rEl.value, gEl.value, bEl.value);
        saveState();
        applyColors();
      });
    });
  }

  function initColorPresets() {
    const row = $("colorPresetsRow");
    if (!row) return;
    row.replaceChildren();
    COLOR_PRESETS.forEach((p) => {
      const b = document.createElement("button");
      b.type = "button";
      b.className = "preset-btn";
      const dot = document.createElement("span");
      dot.className = "preset-dot";
      dot.style.background = p.secondary;
      const lbl = document.createElement("span");
      lbl.textContent = p.label;
      b.appendChild(dot);
      b.appendChild(lbl);
      b.addEventListener("click", () => {
        state.primaryColor = p.primary;
        state.secondaryColor = p.secondary;
        saveState();
        applyColors();
      });
      row.appendChild(b);
    });
  }

  function populateVoiceMenu() {
    const menu = $("voiceMenu");
    const triggerLabel = $("voiceTriggerLabel");
    if (!menu || !triggerLabel) return;
    const list = window.VocabAudio.getFilteredVoices();
    const cur = window.VocabAudio.getSettings().voiceURI;
    menu.replaceChildren();
    if (!list.length) {
      triggerLabel.textContent = "الصوت الافتراضي للمتصفح";
      return;
    }
    const sel = list.find((v) => v.voiceURI === cur) || list[0];
    triggerLabel.textContent = sel.name;
    list.forEach((v) => {
      const li = document.createElement("li");
      li.className = "custom-select-option";
      li.setAttribute("role", "option");
      li.tabIndex = 0;
      li.textContent = v.name + " (" + v.lang + ")";
      li.addEventListener("click", () => {
        window.VocabAudio.updateSettings({ voiceURI: v.voiceURI });
        triggerLabel.textContent = v.name;
        menu.hidden = true;
      });
      menu.appendChild(li);
    });
  }

  function openCmdPalette() {
    $("cmdPaletteModal").hidden = false;
    $("cmdInput").value = "";
    renderCmdResults("");
    $("cmdInput").focus();
  }

  function renderCmdResults(q) {
    const el = $("cmdResults");
    if (!el) return;
    el.replaceChildren();
    const query = String(q || "").trim().toLowerCase();
    const cmds = [
      { label: "الرئيسية", run: () => showSection("homeView") },
      { label: "الوضع الداكن (Dark)", run: () => { state.theme = "dark"; saveState(); applyThemeAndPrefs(); } },
      { label: "الوضع الفاتح (Light)", run: () => { state.theme = "light"; saveState(); applyThemeAndPrefs(); } },
      { label: "الوضع الخفيف جداً (Lite)", run: () => { state.perfMode = "lite"; saveState(); applyThemeAndPrefs(); } },
      { label: "مراجعة SRS", run: () => openCollection("srs") },
      { label: "المحفوظات", run: () => openCollection("bookmarks") },
      { label: "سجل الأخطاء", run: () => openCollection("mistakes") }
    ];
    LEVELS.forEach((lv) => cmds.push({ label: "المستوى " + lv.id, run: () => openLevel(lv.id) }));
    cmds.filter((c) => !query || c.label.toLowerCase().includes(query)).forEach((c) => {
      const b = document.createElement("button");
      b.type = "button";
      b.className = "cmd-item";
      b.textContent = c.label;
      b.addEventListener("click", () => {
        $("cmdPaletteModal").hidden = true;
        c.run();
      });
      el.appendChild(b);
    });
  }

  function bindEvents() {
    // Auth page controls
    const toggleTheme = () => {
      state.theme = state.theme === "dark" ? "light" : "dark";
      saveState();
      applyThemeAndPrefs();
    };
    const toggleLang = () => {
      state.lang = state.lang === "ar" ? "en" : "ar";
      saveState();
      applyThemeAndPrefs();
      renderHome();
    };
    $("authThemeBtn").addEventListener("click", toggleTheme);
    $("themeToggleBtn").addEventListener("click", toggleTheme);
    $("authLangBtn").addEventListener("click", toggleLang);
    $("langToggleBtn").addEventListener("click", toggleLang);

    $("authTabLogin").addEventListener("click", () => {
      authMode = "login";
      $("authTabLogin").classList.add("is-active");
      $("authTabSignup").classList.remove("is-active");
      $("authSubmitBtn").textContent = I18N[state.lang].signIn;
    });
    $("authTabSignup").addEventListener("click", () => {
      authMode = "signup";
      $("authTabSignup").classList.add("is-active");
      $("authTabLogin").classList.remove("is-active");
      $("authSubmitBtn").textContent = I18N[state.lang].signUp;
    });
    $("authSubmitBtn").addEventListener("click", async () => {
      const id = $("authIdentityInput").value.trim();
      const pw = $("authPasswordInput").value;
      setStatus("authMsg", "جاري التنفيذ...", "info");
      const res = authMode === "login"
        ? await window.VocabSync.signIn(id, pw)
        : await window.VocabSync.signUp(id, pw);
      if (res.error) return setStatus("authMsg", res.error, "error");
      currentUser = res.user;
      showAuthPage(false);
      startSessionWatcher();
      showToast("تم تسجيل الدخول بنجاح", "success");
    });
    $("authGuestBtn").addEventListener("click", () => {
      window.VocabSync.setGuestMode(true);
      showAuthPage(false);
      startSessionWatcher();
      showToast("تم الدخول كضيف أوفلاين", "info");
    });
    $("authToggleOtherBtn").addEventListener("click", () => {
      $("authOtherOptions").hidden = !$("authOtherOptions").hidden;
    });
    $("authGoogleBtn").addEventListener("click", async () => {
      const res = await window.VocabSync.signInWithGoogle();
      if (res.error) setStatus("authMsg", res.error, "error");
    });
    $("authMagicBtn").addEventListener("click", async () => {
      const res = await window.VocabSync.sendMagicLink($("authMagicEmail").value);
      setStatus("authMagicMsg", res.error || "تم إرسال الرابط إلى بريدك.", res.error ? "error" : "success");
    });

    // Session extend
    const doExtend = () => {
      window.VocabSync.extendSession();
      $("sessionWarningBanner").hidden = true;
      showToast("تم تمديد الجلسة ساعة إضافية", "success");
    };
    $("extendSessionBtn").addEventListener("click", doExtend);
    $("syncExtendSessionBtn").addEventListener("click", doExtend);

    // Header navigation
    $("brandHomeBtn").addEventListener("click", () => showSection("homeView"));
    $("openCmdBtn").addEventListener("click", openCmdPalette);
    $("closeCmdModalBtn").addEventListener("click", () => { $("cmdPaletteModal").hidden = true; });
    $("cmdInput").addEventListener("input", () => renderCmdResults($("cmdInput").value));
    $("openAudioBtn").addEventListener("click", () => { $("audioModal").hidden = false; populateVoiceMenu(); });
    $("closeAudioModalBtn").addEventListener("click", () => { $("audioModal").hidden = true; });
    $("openSettingsBtn").addEventListener("click", () => { $("settingsModal").hidden = false; renderShareCanvas(); });
    $("closeSettingsModalBtn").addEventListener("click", () => { $("settingsModal").hidden = true; });
    $("openSyncBtn").addEventListener("click", () => {
      $("syncModal").hidden = false;
      $("syncStatusText").textContent = currentUser ? ("متصل: " + currentUser.email) : "وضع الضيف (أوفلاين)";
      $("signedInBox").hidden = !currentUser;
      $("authFormBox").hidden = !!currentUser;
      if (currentUser) $("signedInUser").textContent = currentUser.email;
    });
    $("closeSyncModalBtn").addEventListener("click", () => { $("syncModal").hidden = true; });
    $("openActivityLogBtn").addEventListener("click", () => { $("activityLogModal").hidden = false; renderActivityLog(); });
    $("closeActivityLogBtn").addEventListener("click", () => { $("activityLogModal").hidden = true; });
    $("clearActivityLogBtn").addEventListener("click", () => { window.VocabSync.clearActivityLog(); renderActivityLog(); });

    // Home actions
    $("wotdSpeakBtn").addEventListener("click", () => wotd && window.VocabAudio.speakWord(wotd));
    $("wotdTurtleBtn").addEventListener("click", () => wotd && window.VocabAudio.speakWord(wotd, { slow: true }));
    $("wotdSpeakExBtn").addEventListener("click", () => wotd && window.VocabAudio.speakWord(wotd, { example: true }));
    $("wotdBookmarkBtn").addEventListener("click", () => {
      if (!wotd) return;
      if (state.bookmarks[wotd.id]) delete state.bookmarks[wotd.id]; else state.bookmarks[wotd.id] = 1;
      saveState();
      renderWotd();
    });
    $("wotdRefreshBtn").addEventListener("click", () => {
      if (allWordsFlat.length) wotd = allWordsFlat[Math.floor(Math.random() * allWordsFlat.length)];
      renderWotd();
    });
    $("reviewQueueBtn").addEventListener("click", () => openCollection("srs"));
    $("quickMinuteBtn").addEventListener("click", () => openCollection("quick"));
    $("bookmarksHomeBtn").addEventListener("click", () => openCollection("bookmarks"));
    $("mistakesHomeBtn").addEventListener("click", () => openCollection("mistakes"));
    $("confusingHomeBtn").addEventListener("click", () => { renderConfusing(); showSection("confusingView"); });
    $("customWordsHomeBtn").addEventListener("click", () => { renderCustomWords(); showSection("customWordsView"); });
    $("backToHomeBtn").addEventListener("click", () => showSection("homeView"));
    $("backFromCollectionBtn").addEventListener("click", () => showSection("homeView"));
    $("backFromCustomBtn").addEventListener("click", () => showSection("homeView"));
    $("backFromConfusingBtn").addEventListener("click", () => showSection("homeView"));
    $("backToLevelBtn").addEventListener("click", () => openLevel(currentLevel || "A1"));

    // Home games
    const getHomePool = () => {
      const f = $("homeGameFilter").value;
      return f === "hard" ? allWordsFlat.filter((w) => !state.learned[w.id] || state.ratings[w.id] === "red") : allWordsFlat;
    };
    $("quickQuizHomeBtn").addEventListener("click", () => startQuiz("homeGameArena", getHomePool(), 5, "normal"));
    $("quickReverseHomeBtn").addEventListener("click", () => startQuiz("homeGameArena", getHomePool(), 5, "reverse"));
    $("quickAudioQuizHomeBtn").addEventListener("click", () => startQuiz("homeGameArena", getHomePool(), 5, "audio"));
    $("quickFillHomeBtn").addEventListener("click", () => startQuiz("homeGameArena", getHomePool(), 5, "fill"));
    $("quickMatchHomeBtn").addEventListener("click", () => startMatchGame("homeGameArena", getHomePool()));
    $("quickSpellHomeBtn").addEventListener("click", () => startQuiz("homeGameArena", getHomePool(), 5, "spell"));
    $("quickSpeedHomeBtn").addEventListener("click", () => startQuiz("homeGameArena", getHomePool(), 5, "speed"));
    $("dailyFivePracticeBtn").addEventListener("click", () => startQuiz("homeGameArena", allWordsFlat.slice(0, 5), 5, "normal"));

    // Lesson practice games
    const getPracticePool = () => {
      const f = $("practiceFilterSelect").value;
      return f === "hard" ? currentLessonWords.filter((w) => !state.learned[w.id] || state.ratings[w.id] === "red") : currentLessonWords;
    };
    $("practiceQuiz5Btn").addEventListener("click", () => startQuiz("gameArena", getPracticePool(), 5, "normal"));
    $("practiceQuiz10Btn").addEventListener("click", () => startQuiz("gameArena", getPracticePool(), 10, "normal"));
    $("practiceReverseBtn").addEventListener("click", () => startQuiz("gameArena", getPracticePool(), 5, "reverse"));
    $("practiceAudioQuizBtn").addEventListener("click", () => startQuiz("gameArena", getPracticePool(), 5, "audio"));
    $("practiceFillBtn").addEventListener("click", () => startQuiz("gameArena", getPracticePool(), 5, "fill"));
    $("practiceMatchBtn").addEventListener("click", () => startMatchGame("gameArena", getPracticePool()));
    $("practiceSpellBtn").addEventListener("click", () => startQuiz("gameArena", getPracticePool(), 5, "spell"));
    $("practiceSpeedBtn").addEventListener("click", () => startQuiz("gameArena", getPracticePool(), 5, "speed"));

    // Global search
    $("globalSearchInput").addEventListener("input", () => {
      const q = $("globalSearchInput").value.trim().toLowerCase();
      $("clearSearchBtn").hidden = !q;
      const box = $("globalSearchResults");
      box.replaceChildren();
      if (!q) return;
      allWordsFlat.filter((w) => w.en.toLowerCase().includes(q) || w.ar.includes(q)).slice(0, 15).forEach((w) => {
        box.appendChild(createWordCard(w));
      });
    });
    $("clearSearchBtn").addEventListener("click", () => {
      $("globalSearchInput").value = "";
      $("clearSearchBtn").hidden = true;
      $("globalSearchResults").replaceChildren();
    });

    // Lesson tabs & tools
    document.querySelectorAll(".lesson-tab[data-tab]").forEach((b) => {
      b.addEventListener("click", () => switchLessonTab(b.getAttribute("data-tab")));
    });
    document.querySelectorAll("#wordFilterPills .filter-pill").forEach((b) => {
      b.addEventListener("click", () => {
        document.querySelectorAll("#wordFilterPills .filter-pill").forEach((x) => x.classList.remove("is-active"));
        b.classList.add("is-active");
        activeWordFilter = b.getAttribute("data-filter");
        renderLessonWords();
      });
    });
    $("lessonWordsSearch").addEventListener("input", renderLessonWords);
    $("peekToggleBtn").addEventListener("click", () => {
      peekMode = !peekMode;
      document.body.classList.toggle("peek-mode", peekMode);
    });
    $("compactToggleBtn").addEventListener("click", () => { compactMode = !compactMode; renderLessonWords(); });
    $("collectionCompactBtn").addEventListener("click", () => { compactMode = !compactMode; renderCollectionList(); });
    $("printLessonBtn").addEventListener("click", () => window.print());
    $("collectionPrintBtn").addEventListener("click", () => window.print());
    $("exportLessonAnkiBtn").addEventListener("click", () => exportAnkiCsv(currentLessonWords, "lesson-anki.csv"));
    $("collectionAnkiBtn").addEventListener("click", () => exportAnkiCsv(collectionWords, "collection-anki.csv"));
    $("exportAllAnkiBtn").addEventListener("click", () => exportAnkiCsv(allWordsFlat.filter((w) => state.bookmarks[w.id]), "bookmarks-anki.csv"));
    $("collectionShuffleBtn").addEventListener("click", () => { collectionWords = shuffleArr(collectionWords); renderCollectionList(); });
    $("collectionListenBtn").addEventListener("click", () => window.VocabAudio.startQueue(collectionWords, 0));
    $("collectionClearMistakesBtn").addEventListener("click", () => { state.mistakes = {}; saveState(); openCollection("mistakes"); });
    $("startListenBtn").addEventListener("click", () => { switchLessonTab("listen"); window.VocabAudio.startQueue(currentLessonWords, 0); });
    $("completeLessonBtn").addEventListener("click", () => {
      if (!currentLesson) return;
      state.completedLessons[currentLevel + "_" + (currentLesson.id || currentLesson.title)] = 1;
      addXp(25);
      addDailyActivity(5);
      saveState();
      showToast("تم إتمام الدرس (+25 XP)", "success");
    });
    $("resetLessonBtn").addEventListener("click", () => {
      currentLessonWords.forEach((w) => { delete state.learned[w.id]; delete state.ratings[w.id]; });
      if (currentLesson) delete state.completedLessons[currentLevel + "_" + (currentLesson.id || currentLesson.title)];
      saveState();
      renderLessonWords();
      showToast("تم تصفير تقدم هذا الدرس", "info");
    });

    // Focus mode & study timer
    $("focusModeBtn").addEventListener("click", () => { document.body.classList.add("focus-mode"); $("exitFocusBtn").hidden = false; });
    $("exitFocusBtn").addEventListener("click", () => { document.body.classList.remove("focus-mode"); $("exitFocusBtn").hidden = true; });
    const updateTimerUI = () => {
      const m = String(Math.floor(studySeconds / 60)).padStart(2, "0");
      const s = String(studySeconds % 60).padStart(2, "0");
      $("studyTimerDisplay").textContent = m + ":" + s;
    };
    $("timerToggleBtn").addEventListener("click", () => {
      studyTimerRunning = !studyTimerRunning;
      $("timerPlayIcon").hidden = studyTimerRunning;
      $("timerPauseIcon").hidden = !studyTimerRunning;
      if (studyTimerRunning) {
        studyTimerId = setInterval(() => { studySeconds += 1; updateTimerUI(); }, 1000);
      } else if (studyTimerId) {
        clearInterval(studyTimerId);
        studyTimerId = null;
      }
    });
    $("timerPomodoroBtn").addEventListener("click", () => {
      if (studyTimerId) clearInterval(studyTimerId);
      studySeconds = 25 * 60;
      studyTimerRunning = true;
      $("timerPlayIcon").hidden = true;
      $("timerPauseIcon").hidden = false;
      updateTimerUI();
      studyTimerId = setInterval(() => {
        studySeconds = Math.max(0, studySeconds - 1);
        updateTimerUI();
        if (studySeconds === 0) { clearInterval(studyTimerId); studyTimerRunning = false; showToast("انتهت جلسة البومودورو", "success"); }
      }, 1000);
    });

    // Flashcards
    $("flashcardEl").addEventListener("click", () => $("flashcardEl").classList.toggle("is-flipped"));
    $("fcFlipBtn").addEventListener("click", () => $("flashcardEl").classList.toggle("is-flipped"));
    $("fcPrevBtn").addEventListener("click", () => { if (!fcWords.length) return; fcIndex = (fcIndex - 1 + fcWords.length) % fcWords.length; renderFlashcard(); });
    $("fcNextBtn").addEventListener("click", () => { if (!fcWords.length) return; fcIndex = (fcIndex + 1) % fcWords.length; renderFlashcard(); });
    $("fcShuffleBtn").addEventListener("click", () => { fcWords = shuffleArr(fcWords); fcIndex = 0; renderFlashcard(); });
    $("fcSpeakBtn").addEventListener("click", (e) => { e.stopPropagation(); if (fcWords[fcIndex]) window.VocabAudio.speakWord(fcWords[fcIndex]); });
    $("fcTurtleBtn").addEventListener("click", (e) => { e.stopPropagation(); if (fcWords[fcIndex]) window.VocabAudio.speakWord(fcWords[fcIndex], { slow: true }); });
    $("fcSpeakExBtn").addEventListener("click", (e) => { e.stopPropagation(); if (fcWords[fcIndex]) window.VocabAudio.speakWord(fcWords[fcIndex], { example: true }); });

    // Listen controls
    $("listenPlayPauseBtn").addEventListener("click", () => {
      const st = window.VocabAudio.getState();
      if (!st.playing && !st.queueLength) {
        const onlyU = $("listenOnlyUnlearnedCheck").checked;
        const q = onlyU ? currentLessonWords.filter((w) => !state.learned[w.id] || state.ratings[w.id] === "red") : currentLessonWords;
        window.VocabAudio.startQueue(q, 0);
      } else {
        window.VocabAudio.togglePause();
      }
    });
    $("listenPrevBtn").addEventListener("click", () => window.VocabAudio.prev());
    $("listenNextBtn").addEventListener("click", () => window.VocabAudio.next());
    $("listenStopBtn").addEventListener("click", () => window.VocabAudio.stopQueue());
    $("listenTurtleBtn").addEventListener("click", () => {
      const item = window.VocabAudio.getState().currentItem || currentLessonWords[0];
      if (item) window.VocabAudio.speakWord(item, { slow: true });
    });
    $("listenShuffleBtn").addEventListener("click", () => {
      currentLessonWords = shuffleArr(currentLessonWords);
      window.VocabAudio.startQueue(currentLessonWords, 0);
    });
    $("listenRateSlider").addEventListener("input", (e) => {
      const v = Number(e.target.value);
      $("listenRateVal").textContent = v.toFixed(2) + "x";
      window.VocabAudio.updateSettings({ rate: v });
    });
    $("listenIntervalSlider").addEventListener("input", (e) => {
      const v = Number(e.target.value);
      $("listenIntervalVal").textContent = v.toFixed(1) + "s";
      window.VocabAudio.updateSettings({ interval: v });
    });
    $("listenVolSlider").addEventListener("input", (e) => {
      const v = Number(e.target.value);
      $("listenVolVal").textContent = Math.round(v * 100) + "%";
      window.VocabAudio.updateSettings({ volume: v });
    });
    $("listenRepeatSelect").addEventListener("change", (e) => window.VocabAudio.updateSettings({ repeat: Number(e.target.value) }));
    $("listenSeqSelect").addEventListener("change", (e) => window.VocabAudio.updateSettings({ seq: e.target.value }));
    $("listenSleepSelect").addEventListener("change", (e) => window.VocabAudio.setSleepMinutes(Number(e.target.value)));
    $("listenAccentSelect").addEventListener("change", (e) => window.VocabAudio.updateSettings({ accent: e.target.value }));

    // Mini player
    $("miniPrevBtn").addEventListener("click", () => window.VocabAudio.prev());
    $("miniNextBtn").addEventListener("click", () => window.VocabAudio.next());
    $("miniToggleBtn").addEventListener("click", () => window.VocabAudio.togglePause());
    $("miniStopBtn").addEventListener("click", () => window.VocabAudio.stopQueue());

    // Audio modal
    $("voiceTrigger").addEventListener("click", () => { $("voiceMenu").hidden = !$("voiceMenu").hidden; });
    $("audioAccentSelect").addEventListener("change", (e) => { window.VocabAudio.updateSettings({ accent: e.target.value }); populateVoiceMenu(); });
    $("rateSlider").addEventListener("input", (e) => { const v = Number(e.target.value); $("rateValue").textContent = v.toFixed(2) + "x"; window.VocabAudio.updateSettings({ rate: v }); });
    $("intervalSlider").addEventListener("input", (e) => { const v = Number(e.target.value); $("intervalValue").textContent = v.toFixed(1) + "s"; window.VocabAudio.updateSettings({ interval: v }); });
    $("pitchSlider").addEventListener("input", (e) => { const v = Number(e.target.value); $("pitchValue").textContent = v.toFixed(2); window.VocabAudio.updateSettings({ pitch: v }); });
    $("volumeSlider").addEventListener("input", (e) => { const v = Number(e.target.value); $("volumeValue").textContent = Math.round(v * 100) + "%"; window.VocabAudio.updateSettings({ volume: v }); });
    $("testVoiceBtn").addEventListener("click", () => window.VocabAudio.speakText("Hello, welcome to vocabulary."));
    $("resetVoiceBtn").addEventListener("click", () => { window.VocabAudio.resetSettings(); showToast("تمت إعادة ضبط إعدادات الصوت", "info"); });

    // Settings & Colors
    $("perfModeSelect").addEventListener("change", (e) => { state.perfMode = e.target.value; saveState(); applyThemeAndPrefs(); });
    $("dailyGoalSelect").addEventListener("change", (e) => { state.dailyGoal = Number(e.target.value); saveState(); renderHome(); });
    $("fontSizeSelect").addEventListener("change", (e) => { state.fontSize = e.target.value; saveState(); applyThemeAndPrefs(); });
    $("resetColorsBtn").addEventListener("click", () => { state.primaryColor = "#ffffff"; state.secondaryColor = "#10b981"; saveState(); applyColors(); });
    bindColorControls("primary", "primaryColor");
    bindColorControls("secondary", "secondaryColor");
    ["Phonetic", "Example", "ExampleAr", "Pos", "Root", "Mnemonic"].forEach((k) => {
      const el = $("vis" + k + "Check");
      if (el) el.addEventListener("change", () => {
        state.vis[k.charAt(0).toLowerCase() + k.slice(1)] = el.checked;
        saveState();
      });
    });
    $("downloadShareBtn").addEventListener("click", () => {
      renderShareCanvas();
      const a = document.createElement("a");
      a.download = "vocabulary-progress.png";
      a.href = $("shareCanvas").toDataURL("image/png");
      a.click();
    });

    // Custom words
    $("cwAddBtn").addEventListener("click", () => {
      const en = $("cwEnInput").value.trim();
      const ar = $("cwArInput").value.trim();
      if (!en || !ar) return setStatus("cwMsg", "أدخل الكلمة والمعنى.", "error");
      state.customWords.unshift({
        en, ar,
        pos: $("cwPosInput").value,
        phonetic: $("cwPhoneticInput").value.trim(),
        example: $("cwExampleInput").value.trim(),
        exampleAr: $("cwExampleArInput").value.trim()
      });
      saveState();
      $("cwEnInput").value = ""; $("cwArInput").value = "";
      setStatus("cwMsg", "تمت إضافة الكلمة بنجاح.", "success");
      loadData().then(renderCustomWords);
    });

    // Account modal
    $("saveProfileBtn").addEventListener("click", () => {
      state.profile.name = $("profileDisplayName").value.trim();
      state.profile.avatar = $("profileAvatarLetter").value.trim() || "U";
      saveState();
      applyThemeAndPrefs();
      setStatus("profileMsg", "تم حفظ الاسم.", "success");
    });
    $("signOutBtn").addEventListener("click", async () => {
      await window.VocabSync.signOut("manual");
      currentUser = null;
      $("syncModal").hidden = true;
      showAuthPage(true);
    });
    $("exportJsonBtn").addEventListener("click", () => {
      const blob = new Blob([JSON.stringify(state, null, 2)], { type: "application/json" });
      const a = document.createElement("a");
      a.href = URL.createObjectURL(blob);
      a.download = "vocabulary-backup.json";
      a.click();
      window.VocabSync.logActivity("export_json", "Backup downloaded");
    });
    $("importJsonBtn").addEventListener("click", () => $("importJsonInput").click());
    $("importJsonInput").addEventListener("change", (e) => {
      const f = e.target.files && e.target.files[0];
      if (!f || f.size > 5 * 1024 * 1024) return setStatus("backupMsg", "ملف غير صالح أو حجمه أكبر من 5MB.", "error");
      const r = new FileReader();
      r.onload = () => {
        try {
          const parsed = window.VocabSync.sanitizeObject(JSON.parse(String(r.result || "{}")));
          state = Object.assign(defaultState(), parsed);
          saveState();
          applyThemeAndPrefs();
          renderHome();
          setStatus("backupMsg", "تم استيراد النسخة الاحتياطية.", "success");
        } catch (_) {
          setStatus("backupMsg", "تعذر قراءة ملف JSON.", "error");
        }
      };
      r.readAsText(f);
    });

    // Bottom nav
    document.querySelectorAll("#bottomNav button").forEach((b) => {
      b.addEventListener("click", () => {
        const nav = b.getAttribute("data-nav");
        if (nav === "home") showSection("homeView");
        if (nav === "levels") { showSection("homeView"); $("levelsSection").scrollIntoView({ behavior: "smooth" }); }
        if (nav === "bookmarks") openCollection("bookmarks");
        if (nav === "audio") { $("audioModal").hidden = false; populateVoiceMenu(); }
      });
    });

    // Keyboard shortcuts
    document.addEventListener("keydown", (e) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        openCmdPalette();
      }
      if (e.key === "Escape") {
        ["audioModal", "settingsModal", "syncModal", "cmdPaletteModal", "activityLogModal"].forEach((id) => {
          const el = $(id);
          if (el) el.hidden = true;
        });
      }
    });

    window.VocabAudio.onChange(renderListenStage);
  }

  async function init() {
    initColorPresets();
    applyThemeAndPrefs();
    bindEvents();
    await loadData();

    const sess = await window.VocabSync.getSession();
    const info = window.VocabSync.getSessionInfo();
    if (sess && !info.expired) {
      currentUser = sess.user;
      if (!info.active) window.VocabSync.markSessionStart();
      showAuthPage(false);
      startSessionWatcher();
      renderHome();
    } else if (window.VocabSync.isGuestMode() && !info.expired) {
      showAuthPage(false);
      startSessionWatcher();
      renderHome();
    } else {
      if (info.expired) await window.VocabSync.signOut("timeout_1h");
      showAuthPage(true);
    }
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", init);
  } else {
    init();
  }
})();