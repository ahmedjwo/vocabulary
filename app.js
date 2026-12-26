(function () {
  "use strict";

  const STORAGE_KEY = "vocab_app_state_v2";
  const SESSION_KEY = "vocab_app_session_v2";
  const SESSION_DURATION_MS = 60 * 60 * 1000;
  const SESSION_WARN_MS = 5 * 60 * 1000;
  const RING_CIRCUMFERENCE = 2 * Math.PI * 26;
  const DEFAULT_COLORS_DARK = { primary: "#FFFFFF", secondary: "#3B82F6" };
  const DEFAULT_COLORS_LIGHT = { primary: "#111318", secondary: "#3B82F6" };

  const COLOR_PRESETS = [
    { name: "Emerald", primary: "#FFFFFF", secondary: "#10B981" },
    { name: "Ocean", primary: "#FFFFFF", secondary: "#3B82F6" },
    { name: "Amber", primary: "#FFFFFF", secondary: "#F59E0B" },
    { name: "Rose", primary: "#FFFFFF", secondary: "#F43F5E" },
    { name: "Cyan", primary: "#FFFFFF", secondary: "#06B6D4" }
  ];

  const CONFUSING_WORDS = [
    {
      pair: "affect / effect",
      ar: "يؤثر على (فعل) / أثر أو نتيجة (اسم)",
      ex1: "Lack of sleep can affect your focus.",
      ex2: "The medicine had a quick effect."
    },
    {
      pair: "accept / except",
      ar: "يقبل / ما عدا أو باستثناء",
      ex1: "She decided to accept the job offer.",
      ex2: "Everyone came except Ali."
    },
    {
      pair: "advice / advise",
      ar: "نصيحة (اسم) / ينصح (فعل)",
      ex1: "Thank you for your good advice.",
      ex2: "I advise you to start early."
    },
    {
      pair: "lose / loose",
      ar: "يخسر أو يفقد / فضفاض أو غير محكم",
      ex1: "Try not to lose your keys.",
      ex2: "This jacket is a bit loose."
    },
    {
      pair: "principal / principle",
      ar: "مدير مدرسة أو رئيسي / مبدأ أو قاعدة",
      ex1: "The school principal gave a speech.",
      ex2: "Honesty is an important principle."
    },
    {
      pair: "their / there / they're",
      ar: "لهم (ملكية) / هناك (مكان) / هم يكونون",
      ex1: "Their car is parked over there.",
      ex2: "They're ready to start now."
    },
    {
      pair: "its / it's",
      ar: "له أو لها لغير العاقل (ملكية) / إنه يكون",
      ex1: "The dog wagged its tail.",
      ex2: "It's going to rain today."
    },
    {
      pair: "complement / compliment",
      ar: "يكمّل أو يتمّم / مجاملة أو مديح",
      ex1: "The colors complement each other well.",
      ex2: "He gave her a kind compliment."
    },
    {
      pair: "weather / whether",
      ar: "الطقس / سواء أو ما إذا",
      ex1: "The weather is sunny today.",
      ex2: "I am unsure whether to go."
    },
    {
      pair: "stationary / stationery",
      ar: "ثابت أو ساكن / أدوات مكتبية وقرطاسية",
      ex1: "The car remained stationary.",
      ex2: "I bought pens from the stationery shop."
    }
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
      sessionWarn: "ستنتهي جلستك خلال أقل من 5 دقائق.",
      extendSession: "تمديد الجلسة ساعة إضافية",
      exitFocus: "إنهاء التركيز",
      account: "الحساب",
      dailyGoalTitle: "الهدف اليومي",
      streakTitle: "السلسلة اليومية",
      daysUnit: "يوم",
      levelProgressTitle: "المستوى والتقدم",
      wotdTitle: "كلمة اليوم",
      speakExShort: "مثال",
      continueTitle: "إكمال التعلّم",
      continueAction: "كمّل من آخر درس",
      quickAccessTitle: "المراجعة والمجموعات",
      quickAccessSub: "ادخل مباشرة لمحفوظاتك، سجل الأخطاء، أو كلماتك المخصصة.",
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
      searchPlaceholder: "ابحث عن أي كلمة بالإنجليزية أو العربية أو وسم #...",
      quizFilterAll: "كل الكلمات",
      quizFilterHard: "الصعبة / غير المدروسة",
      dailyQuizBtn: "اختبار سريع",
      reverseQuizBtn: "عربي - إنجليزي",
      audioQuizBtn: "استماع فقط",
      fillQuizBtn: "إكمال الفراغ",
      matchGameBtn: "المطابقة (30ث)",
      spellGameBtn: "إملاء صوتي",
      speedRoundBtn: "تحدي السرعة (5ث)",
      levelsTitle: "المستويات (A1 - C2)",
      weeklyTitle: "ملخص آخر 7 أيام",
      heatmapTitle: "خريطة النشاط (30 يوم)",
      accuracyTitle: "دقة الاختبارات وأكثر الكلمات خطأ",
      backHome: "الرئيسية",
      compactView: "عرض مضغوط",
      shuffle: "خلط",
      autoListen: "استماع تلقائي",
      flashcardsTab: "بطاقات سريعة",
      printPdf: "طباعة / PDF",
      clearMistakes: "مسح السجل",
      customWordsTitle: "كلماتي المخصصة",
      cwEn: "الكلمة بالإنجليزية *",
      cwAr: "المعنى بالعربية *",
      cwPos: "نوع الكلمة",
      cwTag: "وسم اختياري",
      cwPhonetic: "النطق الصوتي",
      cwExample: "جملة مثال (EN)",
      cwExampleAr: "ترجمة المثال (AR)",
      cwAdd: "إضافة الكلمة",
      confusingTitle: "الكلمات المتشابهة (Confusing Words)",
      backLessons: "الدروس",
      focusMode: "وضع التركيز",
      resetLesson: "تصفير الدرس",
      markLessonDone: "إتمام الدرس",
      wordsTab: "الكلمات",
      listenTab: "الاستماع التلقائي",
      practiceTab: "اختبار وألعاب",
      filterAll: "الكل",
      filterUnlearned: "لم أدرسها",
      filterBookmarked: "محفوظة",
      filterReview: "للمراجعة",
      filterWordsPh: "تصفية كلمات الدرس...",
      peekMode: "إخفاء المعاني",
      startListen: "استماع الكل",
      autoSpeakCard: "نطق تلقائي",
      tapToFlip: "اضغط أو Enter لقلب البطاقة",
      flipBtn: "اقلب",
      kbHint: "اختصارات: Space نطق | Enter قلب | الأسهم تنقل",
      playBtn: "تشغيل",
      pauseBtn: "إيقاف مؤقت",
      stopBtn: "إيقاف",
      showMeaningListen: "إظهار المعنى أثناء الاستماع",
      onlyUnlearnedListen: "الصعبة / غير المدروسة فقط",
      speechRate: "سرعة النطق",
      pauseInterval: "الفاصل بين الكلمات",
      volumeLabel: "مستوى الصوت",
      repeatLabel: "تكرار الكلمة",
      smartSeq: "نمط القراءة",
      sleepTimer: "مؤقت الإغلاق",
      accentLabel: "اللهجة",
      quiz5: "اختبار (5)",
      quiz10: "اختبار (10)",
      navHome: "الرئيسية",
      navLessons: "الدروس",
      navSaved: "المحفوظات",
      navAudio: "الصوت",
      audioHubTitle: "مركز التحكم بالصوت والاستماع",
      voiceLabel: "الصوت المعتمد",
      pitchLabel: "نبرة الصوت",
      autoplayCardLabel: "تشغيل الصوت تلقائياً عند فتح البطاقة",
      testVoice: "تجربة الصوت",
      resetVoice: "إعادة الضبط",
      settingsTitle: "التخصيص والألوان والأداء",
      perfLabel: "الوضع الخفيف (Lite Mode)",
      fontSizeLabel: "حجم الخط",
      colorsTitle: "تخصيص الألوان (RGB و Hex)",
      resetColors: "افتراضي",
      primaryColor: "اللون الأساسي",
      secondaryColor: "اللون الثانوي",
      cardVisTitle: "عناصر البطاقة الظاهرة",
      reminderLabel: "تذكير يومي في المتصفح (أثناء فتح التطبيق)",
      saveBtn: "حفظ",
      activityLogBtn: "سجل النشاط",
      shareTitle: "بطاقة مشاركة الإنجاز",
      downloadCard: "تحميل PNG",
      shareCardBtn: "مشاركة",
      syncTitle: "الحساب والمزامنة",
      extendBtn: "تمديد ساعة",
      profileTitle: "تخصيص الاسم والرمز (للبطاقة)",
      signedInAs: "مسجل الدخول بالحساب:",
      signOut: "تسجيل الخروج",
      syncCodeTitle: "رمز المزامنة الخاص (Sync Code)",
      checkBtn: "فحص",
      saveRestoreBtn: "حفظ / استعادة",
      backupTitle: "النسخ الاحتياطي والتصدير",
      exportBtn: "تصدير JSON",
      importBtn: "استيراد JSON",
      cmdTitle: "لوحة الأوامر والبحث السريع (Ctrl+K)",
      activityLogTitle: "سجل النشاط المحلي",
      allTags: "كل الوسوم",
      rateHard: "صعبة",
      rateMedium: "متوسطة",
      rateMastered: "متقنة",
      hex6Label: "Hex (6 خانات)",
      visPhonetic: "النطق الصوتي",
      visExample: "المثال (EN)",
      visExampleAr: "ترجمة المثال",
      visPos: "نوع الكلمة",
      visRoot: "الجذر / اللاحقة",
      visMnemonic: "الربط الذهني",
      exportAllAnki: "تصدير المحفوظات Anki CSV",
      cwArPh: "مرن / قوي أمام الصعاب",
      cwTagPh: "#سفر #عمل",
      cwExampleArPh: "هي مرنة تحت الضغط.",
      profileNamePh: "الاسم المعروض",
      profileAvatarPh: "أ",
      cmdInputPh: "اكتب اسم كلمة أو أمر (A1, Dark, Light, SRS, Lite)..."
    },
    en: {
      authWelcome: "Sign In",
      gateSub: "Sign in to sync progress, or continue offline as guest. Sessions expire after 1 hour.",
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
      sessionWarn: "Your session expires in under 5 minutes.",
      extendSession: "Extend 1 hour",
      exitFocus: "Exit Focus",
      account: "Account",
      dailyGoalTitle: "Daily Goal",
      streakTitle: "Daily Streak",
      daysUnit: "days",
      levelProgressTitle: "Level & Progress",
      wotdTitle: "Word of the Day",
      speakExShort: "Example",
      continueTitle: "Resume Learning",
      continueAction: "Resume last lesson",
      quickAccessTitle: "Review & Collections",
      quickAccessSub: "Jump straight to bookmarks, mistakes log, or custom words.",
      srsQueue: "Review (SRS)",
      quickMinute: "1 Minute (3)",
      bookmarksBtn: "Bookmarks",
      mistakesBtn: "Mistakes",
      confusingBtn: "Confusing",
      customWordsBtn: "My Words",
      dailyFiveTitle: "Today's Quick 5",
      practiceNow: "Practice now",
      searchTitle: "Instant Search",
      clear: "Clear",
      searchPlaceholder: "Search English, Arabic, or #tag...",
      quizFilterAll: "All Words",
      quizFilterHard: "Hard / Unlearned",
      dailyQuizBtn: "Quick Quiz",
      reverseQuizBtn: "Arabic - English",
      audioQuizBtn: "Audio Only",
      fillQuizBtn: "Fill Blank",
      matchGameBtn: "Match (30s)",
      spellGameBtn: "Dictation",
      speedRoundBtn: "Speed (5s)",
      levelsTitle: "Levels (A1 - C2)",
      weeklyTitle: "Last 7 Days",
      heatmapTitle: "Activity Heatmap (30d)",
      accuracyTitle: "Quiz Accuracy & Top Mistakes",
      backHome: "Home",
      compactView: "Compact",
      shuffle: "Shuffle",
      autoListen: "Auto Listen",
      flashcardsTab: "Flashcards",
      printPdf: "Print / PDF",
      clearMistakes: "Clear Log",
      customWordsTitle: "My Custom Words",
      cwEn: "English Word *",
      cwAr: "Arabic Meaning *",
      cwPos: "Part of Speech",
      cwTag: "Optional Tag",
      cwPhonetic: "Phonetic",
      cwExample: "Example (EN)",
      cwExampleAr: "Example (AR)",
      cwAdd: "Add Word",
      confusingTitle: "Confusing Words",
      backLessons: "Lessons",
      focusMode: "Focus Mode",
      resetLesson: "Reset Lesson",
      markLessonDone: "Complete Lesson",
      wordsTab: "Words",
      listenTab: "Auto Listen",
      practiceTab: "Quiz & Games",
      filterAll: "All",
      filterUnlearned: "Unlearned",
      filterBookmarked: "Saved",
      filterReview: "Due Review",
      filterWordsPh: "Filter lesson words...",
      peekMode: "Hide Meanings",
      startListen: "Listen All",
      autoSpeakCard: "Auto speak",
      tapToFlip: "Click or press Enter to flip",
      flipBtn: "Flip",
      kbHint: "Shortcuts: Space speak | Enter flip | Arrows navigate",
      playBtn: "Play",
      pauseBtn: "Pause",
      stopBtn: "Stop",
      showMeaningListen: "Show meaning while listening",
      onlyUnlearnedListen: "Hard / unlearned only",
      speechRate: "Speech Rate",
      pauseInterval: "Interval",
      volumeLabel: "Volume",
      repeatLabel: "Repeat",
      smartSeq: "Sequence",
      sleepTimer: "Sleep Timer",
      accentLabel: "Accent",
      quiz5: "Quiz (5)",
      quiz10: "Quiz (10)",
      navHome: "Home",
      navLessons: "Lessons",
      navSaved: "Saved",
      navAudio: "Audio",
      audioHubTitle: "Audio & Listening Hub",
      voiceLabel: "Voice",
      pitchLabel: "Pitch",
      autoplayCardLabel: "Auto-speak when opening card",
      testVoice: "Test Voice",
      resetVoice: "Reset",
      settingsTitle: "Settings, Colors & Performance",
      perfLabel: "Lite Mode",
      fontSizeLabel: "Font Size",
      colorsTitle: "Custom Colors (RGB & Hex)",
      resetColors: "Default",
      primaryColor: "Primary Color",
      secondaryColor: "Secondary Color",
      cardVisTitle: "Visible Card Fields",
      reminderLabel: "Daily browser reminder (while app is open)",
      saveBtn: "Save",
      activityLogBtn: "Activity Log",
      shareTitle: "Achievement Share Card",
      downloadCard: "Download PNG",
      shareCardBtn: "Share",
      syncTitle: "Account & Sync",
      extendBtn: "Extend 1h",
      profileTitle: "Display Name & Avatar",
      signedInAs: "Signed in as:",
      signOut: "Sign Out",
      syncCodeTitle: "Private Sync Code",
      checkBtn: "Check",
      saveRestoreBtn: "Save / Restore",
      backupTitle: "Backup & Export",
      exportBtn: "Export JSON",
      importBtn: "Import JSON",
      cmdTitle: "Command Palette (Ctrl+K)",
      activityLogTitle: "Local Activity Log",
      allTags: "All Tags",
      rateHard: "Hard",
      rateMedium: "Medium",
      rateMastered: "Mastered",
      hex6Label: "Hex (6 digits)",
      visPhonetic: "Phonetic",
      visExample: "Example (EN)",
      visExampleAr: "Example Translation",
      visPos: "Part of Speech",
      visRoot: "Root / Affix",
      visMnemonic: "Mnemonic",
      exportAllAnki: "Export Bookmarks Anki CSV",
      cwArPh: "e.g. resilient / strong",
      cwTagPh: "#travel #work",
      cwExampleArPh: "Arabic translation of example",
      profileNamePh: "Display name",
      profileAvatarPh: "A",
      cmdInputPh: "Type a word or command (A1, Dark, Light, SRS, Lite)..."
    }
  };

  function defaultState() {
    return {
      lang: "ar",
      theme: "dark",
      perf: "balanced",
      fontSize: "md",
      dailyGoal: 20,
      colors: { primary: "#FFFFFF", secondary: "#3B82F6" },
      colorsCustom: false,
      profile: { displayName: "Learner", avatarLetter: "U" },
      audio: {
        accent: "ALL",
        voiceURI: "",
        rate: 1.0,
        interval: 2.0,
        pitch: 1.0,
        volume: 1.0,
        repeat: 1,
        seq: "word",
        sleep: 0,
        autoplay: true,
        showMeaning: true,
        onlyUnlearned: false
      },
      vis: {
        phonetic: true,
        example: true,
        exampleAr: true,
        pos: true,
        root: true,
        mnemonic: true
      },
      reminder: { enabled: false, time: "20:00", lastSentDate: "" },
      ratings: {},
      srs: {},
      bookmarks: {},
      mistakes: {},
      completedLessons: {},
      dailyLog: {},
      dailyFiveDate: "",
      dailyFiveIds: [],
      wotdDate: "",
      wotdId: "",
      lastLesson: null,
      quizStats: { correct: 0, total: 0 },
      streak: { count: 0, lastDate: "" },
      customWords: [],
      activityLog: [],
      syncCode: ""
    };
  }

  function loadState() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) return defaultState();
      const parsed = JSON.parse(raw);
      const base = defaultState();
      return {
        ...base,
        ...parsed,
        colors: { ...base.colors, ...(parsed.colors || {}) },
        profile: { ...base.profile, ...(parsed.profile || {}) },
        audio: { ...base.audio, ...(parsed.audio || {}) },
        vis: { ...base.vis, ...(parsed.vis || {}) },
        reminder: { ...base.reminder, ...(parsed.reminder || {}) },
        quizStats: { ...base.quizStats, ...(parsed.quizStats || {}) },
        streak: { ...base.streak, ...(parsed.streak || {}) },
        customWords: Array.isArray(parsed.customWords) ? parsed.customWords : [],
        activityLog: Array.isArray(parsed.activityLog) ? parsed.activityLog : [],
        dailyFiveIds: Array.isArray(parsed.dailyFiveIds) ? parsed.dailyFiveIds : []
      };
    } catch {
      return defaultState();
    }
  }

  let state = loadState();
  let session = loadSession();
  let catalog = { appName: "vocabulary", totalWords: 0, totalLessons: 0, levels: [], packs: [] };
  let loadedLevels = {};
  let loadErrorMsg = "";
  let allWordsFlat = [];
  let wordMap = {};
  let voicesList = [];

  let currentView = "home";
  let currentLevelId = null;
  let currentLessonId = null;
  let currentLessonWords = [];
  let currentWordFilter = "all";
  let currentTagFilter = "";
  let isPeekMode = false;
  let isCompactMode = false;
  let currentCollectionType = null;
  let currentCollectionWords = [];
  let currentCollectionCompact = false;
  let currentCollectionTag = "";

  let fcDeck = [];
  let fcIndex = 0;
  let fcFlipped = false;

  let listenDeck = [];
  let listenIndex = 0;
  let listenPlaying = false;
  let listenPaused = false;
  let listenTimerId = null;
  let listenWaitResolve = null;
  let listenSleepEnd = 0;
  let listenSleepTickId = null;
  let listenRunToken = 0;

  let studyTimerSec = 0;
  let studyTimerRunning = false;
  let studyTimerPomodoro = false;
  let studyTimerId = null;

  let activeGameTimerId = null;
  let activeGameIntervalId = null;
  let authMode = "login";
  let sessionCheckId = null;
  let reminderCheckId = null;

  function saveState() {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch {
      // Storage quota fallback silently skipped
    }
  }

  function loadSession() {
    try {
      const raw = localStorage.getItem(SESSION_KEY);
      if (!raw) return null;
      const parsed = JSON.parse(raw);
      if (!parsed || !parsed.expiresAt || parsed.expiresAt <= Date.now()) {
        localStorage.removeItem(SESSION_KEY);
        return null;
      }
      return parsed;
    } catch {
      return null;
    }
  }

  function saveSession(sess) {
    session = sess;
    try {
      if (!sess) {
        localStorage.removeItem(SESSION_KEY);
      } else {
        localStorage.setItem(SESSION_KEY, JSON.stringify(sess));
      }
    } catch {}
  }

  function $(id) {
    return document.getElementById(id);
  }

  function el(tag, attrs, children) {
    const node = document.createElement(tag);
    if (attrs) {
      for (const [k, v] of Object.entries(attrs)) {
        if (v === undefined || v === null || v === false) continue;
        if (k === "class") node.className = v;
        else if (k === "text") node.textContent = String(v);
        else if (k === "style" && typeof v === "string") node.setAttribute("style", v);
        else if (k === "hidden") node.hidden = Boolean(v);
        else if (k === "disabled") node.disabled = Boolean(v);
        else if (k.startsWith("on") && typeof v === "function") {
          node.addEventListener(k.slice(2).toLowerCase(), v);
        } else {
          node.setAttribute(k, String(v));
        }
      }
    }
    if (children !== undefined && children !== null) {
      const arr = Array.isArray(children) ? children : [children];
      for (const child of arr) {
        if (child === null || child === undefined || child === false) continue;
        if (typeof child === "string" || typeof child === "number") {
          node.appendChild(document.createTextNode(String(child)));
        } else {
          node.appendChild(child);
        }
      }
    }
    return node;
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
    for (const p of paths) {
      const n = document.createElementNS(ns, p.tag);
      for (const [k, v] of Object.entries(p.attrs)) n.setAttribute(k, String(v));
      s.appendChild(n);
    }
    return s;
  }

  function iconSpeaker(filled) {
    return svgEl([
      { tag: "polygon", attrs: { points: "11 5 6 9 2 9 2 15 6 15 11 19 11 5", fill: filled ? "currentColor" : "none" } },
      { tag: "path", attrs: { d: "M15.54 8.46a5 5 0 0 1 0 7.07" } }
    ], 16);
  }

  function iconStar(filled) {
    return svgEl([
      { tag: "polygon", attrs: { points: "12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2", fill: filled ? "currentColor" : "none" } }
    ], 16);
  }

  function iconSlow() {
    return svgEl([
      { tag: "path", attrs: { d: "M12 14l-3.5-3.5" } },
      { tag: "path", attrs: { d: "M3.34 19a10 10 0 1 1 17.32 0" } }
    ], 15);
  }

  function iconTrash() {
    return svgEl([
      { tag: "polyline", attrs: { points: "3 6 5 6 21 6" } },
      { tag: "path", attrs: { d: "M19 6l-1 14a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2L5 6" } },
      { tag: "path", attrs: { d: "M10 11v6M14 11v6" } }
    ], 15);
  }

  function todayStr(offsetDays) {
    const d = new Date();
    if (offsetDays) d.setDate(d.getDate() + offsetDays);
    const y = d.getFullYear();
    const m = String(d.getMonth() + 1).padStart(2, "0");
    const day = String(d.getDate()).padStart(2, "0");
    return y + "-" + m + "-" + day;
  }

  function logActivity(text) {
    const now = new Date();
    const ts = todayStr(0) + " " + String(now.getHours()).padStart(2, "0") + ":" + String(now.getMinutes()).padStart(2, "0");
    state.activityLog.unshift({ ts, text });
    if (state.activityLog.length > 80) state.activityLog.length = 80;
    saveState();
  }

  function showToast(msg, type) {
    const box = $("toastContainer");
    if (!box) return;
    const node = el("div", { class: "toast" + (type ? " " + type : ""), text: msg });
    box.appendChild(node);
    setTimeout(() => {
      node.remove();
    }, 3200);
  }

  function launchConfetti() {
    if (state.perf === "lite") return;
    const layer = $("confettiLayer");
    if (!layer) return;
    const palette = [state.colors.secondary, state.colors.primary, "#3b82f6", "#f59e0b"];
    for (let i = 0; i < 24; i++) {
      const piece = el("div", {
        class: "confetti-piece",
        style:
          "left:" + Math.round(Math.random() * 100) + "%;" +
          "background:" + palette[i % palette.length] + ";" +
          "animation-delay:" + (Math.random() * 0.5).toFixed(2) + "s;"
      });
      layer.appendChild(piece);
      setTimeout(() => piece.remove(), 2400);
    }
  }


  function t(key) {
    const pack = I18N[state.lang] || I18N.ar;
    return pack[key] || I18N.ar[key] || key;
  }


  /* I18N_EXTRAS_V1 */
  function applyI18nExtras(isAr) {
    const titleById = {
      openProgressBtn: isAr ? "التقدم والإحصائيات" : "Progress & stats",
      openAudioBtn: isAr ? "الصوت" : "Audio",
      openSettingsBtn: isAr ? "الإعدادات" : "Settings",
      themeToggleBtn: isAr ? "تغيير الثيم" : "Toggle theme",
      wotdSpeakBtn: isAr ? "نطق" : "Speak",
      wotdTurtleBtn: isAr ? "نطق بطيء 0.6x" : "Slow 0.6x",
      wotdSpeakExBtn: isAr ? "نطق المثال" : "Speak example",
      wotdBookmarkBtn: isAr ? "حفظ" : "Bookmark",
      wotdRefreshBtn: isAr ? "تغيير" : "Refresh",
      timerToggleBtn: isAr ? "تشغيل/إيقاف المؤقت" : "Toggle timer",
      timerPomodoroBtn: isAr ? "بومودورو 25 دقيقة" : "Pomodoro 25 min",
      fcSpeakBtn: isAr ? "نطق" : "Speak",
      fcTurtleBtn: isAr ? "نطق بطيء 0.6x" : "Slow 0.6x",
      fcBookmarkBtn: isAr ? "حفظ" : "Bookmark"
    };

    const ariaById = new Set([
      "openProgressBtn",
      "openAudioBtn",
      "openSettingsBtn",
      "themeToggleBtn",
      "wotdSpeakBtn",
      "wotdTurtleBtn",
      "wotdBookmarkBtn",
      "wotdRefreshBtn",
      "timerToggleBtn",
      "fcSpeakBtn",
      "fcTurtleBtn",
      "fcBookmarkBtn"
    ]);

    Object.entries(titleById).forEach(([id, val]) => {
      const el = document.getElementById(id);
      if (el) {
        el.setAttribute("title", val);
        if (ariaById.has(id)) el.setAttribute("aria-label", val);
      }
    });

    const pillLabels = { red: t("rateHard"), yellow: t("rateMedium"), green: t("rateMastered") };
    Object.entries(pillLabels).forEach(([f, label]) => {
      const pill = document.querySelector(`#wordFilterPills .filter-pill[data-filter="${f}"]`);
      if (pill) pill.setAttribute("aria-label", label);
    });

    const allTagOpt = document.querySelector('#lessonTagFilter option[value=""]');
    if (allTagOpt) allTagOpt.textContent = t("allTags");

    const optsBySelectId = {
      cwPosInput: {
        noun: isAr ? "اسم (noun)" : "Noun",
        verb: isAr ? "فعل (verb)" : "Verb",
        adj: isAr ? "صفة (adj)" : "Adjective",
        adv: isAr ? "ظرف (adv)" : "Adverb"
      },
      listenSeqSelect: {
        word: isAr ? "الكلمة فقط" : "Word only",
        "word-example": isAr ? "كلمة ثم وقفة ثم مثال" : "Word, pause, then example"
      },
      audioSeqSelect: {
        word: isAr ? "الكلمة فقط" : "Word only",
        "word-example": isAr ? "كلمة ثم وقفة ثم مثال" : "Word, pause, then example"
      },
      listenSleepSelect: {
        "0": isAr ? "إيقاف المؤقت" : "Timer off",
        "10": isAr ? "10 دقائق" : "10 minutes",
        "15": isAr ? "15 دقيقة" : "15 minutes",
        "30": isAr ? "30 دقيقة" : "30 minutes"
      },
      dailyGoalSelect: {
        "10": isAr ? "10 كلمات / يوم" : "10 words / day",
        "20": isAr ? "20 كلمة / يوم" : "20 words / day",
        "50": isAr ? "50 كلمة / يوم" : "50 words / day"
      },
      listenAccentSelect: {
        ALL: isAr ? "الكل (All)" : "All",
        US: isAr ? "الأمريكية (US)" : "American (US)",
        UK: isAr ? "البريطانية (UK)" : "British (UK)"
      },
      audioAccentSelect: {
        ALL: isAr ? "الكل (All English)" : "All English",
        US: isAr ? "الأمريكية (US)" : "American (US)",
        UK: isAr ? "البريطانية (UK)" : "British (UK)"
      },
      perfModeSelect: {
        full: isAr ? "كامل (كل الأنيميشن والمؤثرات)" : "Full (all animations & effects)",
        balanced: isAr ? "متوازن (انتقالات خفيفة بدون بلور)" : "Balanced (light transitions, no blur)",
        lite: isAr ? "خفيف جداً (بدون أي مؤثرات أو أنيميشن)" : "Lite (no effects or animations)"
      },
      fontSizeSelect: {
        sm: isAr ? "صغير (Small)" : "Small",
        md: isAr ? "عادي (Medium)" : "Medium",
        lg: isAr ? "كبير (Large)" : "Large"
      }
    };

    Object.entries(optsBySelectId).forEach(([selId, map]) => {
      const sel = document.getElementById(selId);
      if (!sel) return;
      sel.querySelectorAll("option").forEach((opt) => {
        if (opt.hasAttribute("data-i18n")) return;
        if (opt.value in map) {
          opt.textContent = map[opt.value];
        }
      });
    });

    const quietBadge = document.getElementById("pQuietMistakeBadge");
    if (quietBadge && quietBadge.classList.contains("is-clean")) {
      quietBadge.textContent = isAr ? "سجلك نظيف" : "All clear";
    }

    const contSub = document.getElementById("continueSub");
    if (contSub && contSub.textContent.trim()) {
      contSub.textContent = isAr ? "اضغط للمتابعة من حيث توقفت." : "Click to continue where you left off.";
    }
  }

  function applyI18n() {
    const isAr = state.lang === "ar";
    document.documentElement.lang = isAr ? "ar" : "en";
    document.documentElement.dir = isAr ? "rtl" : "ltr";
    document.querySelectorAll("[data-i18n]").forEach((node) => {
      const k = node.getAttribute("data-i18n");
      if (k) node.textContent = t(k);
    });
    document.querySelectorAll("[data-i18n-ph]").forEach((node) => {
      const k = node.getAttribute("data-i18n-ph");
      if (k) node.setAttribute("placeholder", t(k));
    });
    const langBtn = $("langToggleBtn");
    const authLangBtn = $("authLangBtn");
    if (langBtn) langBtn.textContent = isAr ? "EN" : "AR";
    if (authLangBtn) authLangBtn.textContent = isAr ? "EN" : "AR";
    applyI18nExtras(isAr);
  }

  /* Colors Helpers */
  function normalizeHex(val) {
    if (!val) return null;
    let s = String(val).trim().replace(/[^0-9a-fA-F]/g, "");
    if (s.length === 3) s = s.split("").map((c) => c + c).join("");
    if (s.length !== 6) return null;
    return "#" + s.toUpperCase();
  }

  function hexToRgb(hex) {
    const h = normalizeHex(hex);
    if (!h) return { r: 255, g: 255, b: 255 };
    return {
      r: parseInt(h.slice(1, 3), 16),
      g: parseInt(h.slice(3, 5), 16),
      b: parseInt(h.slice(5, 7), 16)
    };
  }

  function rgbToHex(r, g, b) {
    const clamp = (n) => Math.max(0, Math.min(255, parseInt(n, 10) || 0));
    return (
      "#" +
      clamp(r).toString(16).padStart(2, "0") +
      clamp(g).toString(16).padStart(2, "0") +
      clamp(b).toString(16).padStart(2, "0")
    ).toUpperCase();
  }

  function contrastFg(hex) {
    const { r, g, b } = hexToRgb(hex);
    const lum = (0.299 * r + 0.587 * g + 0.114 * b) / 255;
    return lum > 0.62 ? "#09090B" : "#FFFFFF";
  }

  function applyThemeAndColors() {
    document.documentElement.setAttribute("data-theme", state.theme);
    document.documentElement.setAttribute("data-perf", state.perf);
    document.body.classList.remove("font-sm", "font-md", "font-lg");
    document.body.classList.add("font-" + (state.fontSize || "md"));

    const isDark = state.theme === "dark";
    ["themeIconSun", "authThemeIconSun"].forEach((id) => { if ($(id)) $(id).hidden = !isDark; });
    ["themeIconMoon", "authThemeIconMoon"].forEach((id) => { if ($(id)) $(id).hidden = isDark; });

    const defaults = isDark ? DEFAULT_COLORS_DARK : DEFAULT_COLORS_LIGHT;
    const pHex = normalizeHex(state.colorsCustom ? state.colors.primary : defaults.primary) || defaults.primary;
    const sHex = normalizeHex(state.colorsCustom ? state.colors.secondary : defaults.secondary) || defaults.secondary;
    const pRgb = hexToRgb(pHex);
    const sRgb = hexToRgb(sHex);

    const root = document.documentElement.style;
    root.setProperty("--primary", pHex);
    root.setProperty("--primary-rgb", pRgb.r + ", " + pRgb.g + ", " + pRgb.b);
    root.setProperty("--primary-fg", contrastFg(pHex));
    root.setProperty("--secondary", sHex);
    root.setProperty("--secondary-rgb", sRgb.r + ", " + sRgb.g + ", " + sRgb.b);
    root.setProperty("--secondary-fg", contrastFg(sHex));

    syncColorInputsUI("primary", pHex);
    syncColorInputsUI("secondary", sHex);
  }

  function syncColorInputsUI(prefix, hex) {
    const rgb = hexToRgb(hex);
    if ($(prefix + "Swatch")) $(prefix + "Swatch").style.background = hex;
    if ($(prefix + "Picker")) $(prefix + "Picker").value = hex;
    if ($(prefix + "HexInput")) $(prefix + "HexInput").value = hex;
    if ($(prefix + "RInput")) $(prefix + "RInput").value = String(rgb.r);
    if ($(prefix + "GInput")) $(prefix + "GInput").value = String(rgb.g);
    if ($(prefix + "BInput")) $(prefix + "BInput").value = String(rgb.b);
  }

  function setCustomColor(kind, hex) {
    const norm = normalizeHex(hex);
    if (!norm) return;
    state.colorsCustom = true;
    state.colors[kind] = norm;
    saveState();
    applyThemeAndColors();
    renderShareCard();
  }

  /* Data Normalization & Loading */
  function slugify(str) {
    return String(str || "")
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-|-$/g, "")
      .slice(0, 32) || "w";
  }

  function normalizeWord(raw, levelId, lessonId, idx) {
    if (!raw) return null;
    if (typeof raw === "string") {
      return {
        id: levelId + "_" + lessonId + "_" + idx + "_" + slugify(raw),
        en: raw.trim(),
        ar: "",
        phonetic: "",
        pos: "",
        example: "",
        exampleAr: "",
        root: "",
        mnemonic: "",
        tags: [],
        levelId,
        lessonId
      };
    }
    const en = String(raw.en || raw.word || raw.term || raw.english || raw.text || "").trim();
    if (!en) return null;
    const ar = String(raw.ar || raw.meaning || raw.translation || raw.arabic || raw.def || "").trim();
    const tagsRaw = raw.tags || raw.tag || [];
    const tags = Array.isArray(tagsRaw)
      ? tagsRaw.map((x) => String(x).trim()).filter(Boolean)
      : String(tagsRaw).split(/[\s,]+/).map((x) => x.trim()).filter(Boolean);
    return {
      id: raw.id ? String(raw.id) : (levelId + "_" + lessonId + "_" + idx + "_" + slugify(en)),
      en,
      ar,
      phonetic: String(raw.phonetic || raw.ipa || raw.pronunciation || "").trim(),
      pos: String(raw.pos || raw.partOfSpeech || raw.type || "").trim(),
      example: String(raw.example || raw.ex || raw.sentence || "").trim(),
      exampleAr: String(raw.exampleAr || raw.example_ar || raw.exAr || raw.translationEx || "").trim(),
      root: String(raw.root || raw.stem || raw.affix || "").trim(),
      mnemonic: String(raw.mnemonic || raw.hint || raw.note || "").trim(),
      tags,
      levelId,
      lessonId
    };
  }

  function parseLevelPayload(payload, levelMeta) {
    const levelId = levelMeta.id;
    const lessons = [];

    function chunkFlatWords(arr) {
      const normalized = arr
        .map((w, i) => normalizeWord(w, levelId, "auto", i))
        .filter(Boolean);
      const chunkSize = 20;
      const totalChunks = Math.ceil(normalized.length / chunkSize);
      for (let c = 0; c < totalChunks; c++) {
        const lid = levelId + "-l" + (c + 1);
        const slice = normalized.slice(c * chunkSize, (c + 1) * chunkSize).map((w) => ({
          ...w,
          lessonId: lid
        }));
        lessons.push({
          id: lid,
          title: state.lang === "ar" ? "الدرس " + (c + 1) : "Lesson " + (c + 1),
          titleAr: "الدرس " + (c + 1),
          titleEn: "Lesson " + (c + 1),
          words: slice
        });
      }
    }

    if (Array.isArray(payload)) {
      if (payload.length > 0 && Array.isArray(payload[0].words || payload[0].items || payload[0].cards)) {
        payload.forEach((les, i) => {
          const lid = les.id ? String(les.id) : (levelId + "-l" + (i + 1));
          const list = les.words || les.items || les.cards || [];
          lessons.push({
            id: lid,
            titleAr: String(les.titleAr || les.title || "الدرس " + (i + 1)),
            titleEn: String(les.titleEn || les.title || "Lesson " + (i + 1)),
            title: String(les.title || "الدرس " + (i + 1)),
            words: list.map((w, wi) => normalizeWord(w, levelId, lid, wi)).filter(Boolean)
          });
        });
      } else {
        chunkFlatWords(payload);
      }
    } else if (payload && typeof payload === "object") {
      const lessonArr = payload.lessons || payload.units || payload.modules;
      if (Array.isArray(lessonArr)) {
        lessonArr.forEach((les, i) => {
          const lid = les.id ? String(les.id) : (levelId + "-l" + (i + 1));
          const list = les.words || les.items || les.cards || les.vocab || [];
          lessons.push({
            id: lid,
            titleAr: String(les.titleAr || les.title || "الدرس " + (i + 1)),
            titleEn: String(les.titleEn || les.title || "Lesson " + (i + 1)),
            title: String(les.title || "الدرس " + (i + 1)),
            words: list.map((w, wi) => normalizeWord(w, levelId, lid, wi)).filter(Boolean)
          });
        });
      } else {
        const flatArr = payload.words || payload.items || payload.entries || payload.vocab || payload.data || payload.list || [];
        if (Array.isArray(flatArr)) chunkFlatWords(flatArr);
      }
    }

    const words = [];
    for (const l of lessons) {
      for (const w of l.words) words.push(w);
    }

    return {
      id: levelId,
      label: levelMeta.label || levelId.toUpperCase(),
      title: levelMeta.title || levelId.toUpperCase(),
      file: levelMeta.file || "",
      lessons,
      words
    };
  }

  function rebuildWordIndex() {
    allWordsFlat = [];
    wordMap = {};
    for (const lvl of Object.values(loadedLevels)) {
      for (const w of lvl.words) {
        allWordsFlat.push(w);
        wordMap[w.id] = w;
      }
    }
    for (const cw of state.customWords) {
      const nw = normalizeWord(cw, "custom", "custom", 0);
      if (nw) {
        nw.id = cw.id || nw.id;
        allWordsFlat.push(nw);
        wordMap[nw.id] = nw;
      }
    }
  }

  async function loadCatalog() {
    loadErrorMsg = "";
    try {
      const res = await fetch("data/index.json", { cache: "no-cache" });
      if (!res.ok) throw new Error("HTTP " + res.status);
      const data = await res.json();

      if (data && Array.isArray(data.levels)) {
        catalog = {
          appName: data.appName || "vocabulary",
          totalWords: Number(data.totalWords) || 0,
          totalLessons: Number(data.totalLessons) || 0,
          levels: data.levels.map((lv) => ({
            id: String(lv.id || "").toLowerCase(),
            label: String(lv.label || lv.id || "").toUpperCase(),
            title: String(lv.title || lv.label || ""),
            titleEn: String(lv.titleEn || lv.label || ""),
            lessons: Number(lv.lessons) || 0,
            words: Number(lv.words) || 0,
            file: String(lv.file || ""),
            available: lv.available !== false
          })),
          packs: Array.isArray(data.packs) ? data.packs : []
        };
      } else if (data && data.levels && typeof data.levels === "object") {
        // Legacy object fallback
        const lvArr = [];
        for (const [k, v] of Object.entries(data.levels)) {
          const meta = { id: k.toLowerCase(), label: k.toUpperCase(), title: v.title || k.toUpperCase(), lessons: 0, words: 0, file: "" };
          const parsed = parseLevelPayload(v, meta);
          meta.lessons = parsed.lessons.length;
          meta.words = parsed.words.length;
          loadedLevels[meta.id] = parsed;
          lvArr.push(meta);
        }
        catalog.levels = lvArr;
        rebuildWordIndex();
      } else {
        throw new Error("Invalid catalog format");
      }

      // Eagerly load first available level (A1) so Word of the Day, Daily 5, Audio & Quick Games work immediately
      if (catalog.levels.length > 0 && Object.keys(loadedLevels).length === 0) {
        const firstAvail = catalog.levels.find((l) => l.available !== false) || catalog.levels[0];
        const savedId = state.lastLesson && String(state.lastLesson.levelId || "").toLowerCase();
        const savedMeta = savedId ? catalog.levels.find((l) => l.id === savedId) : null;
        const targetId = (savedMeta && savedMeta.available !== false) ? savedMeta.id : firstAvail.id;
        await ensureLevelLoaded(targetId);
      }
      renderAll();
    } catch (err) {
      loadErrorMsg = err && err.message ? err.message : "Content currently unavailable";
      renderAll();
    }
  }

  async function ensureLevelLoaded(levelId) {
    const id = String(levelId || "").toLowerCase();
    if (loadedLevels[id]) return loadedLevels[id];
    const meta = catalog.levels.find((l) => l.id === id) || catalog.packs.find((p) => String(p.id).toLowerCase() === id);
    if (!meta || meta.available === false || !meta.file) return null;
    try {
      const res = await fetch(meta.file, { cache: "no-cache" });
      if (!res.ok) throw new Error("HTTP " + res.status);
      const payload = await res.json();
      const parsed = parseLevelPayload(payload, meta);
      loadedLevels[id] = parsed;
      rebuildWordIndex();
      return parsed;
    } catch (err) {
      showToast(
        (state.lang === "ar" ? "المحتوى غير متاح حالياً" : "Content currently unavailable"),
        "error"
      );
      return null;
    }
  }

  function getLessonKey(levelId, lessonId) {
    return levelId + "::" + lessonId;
  }

  function getLevelStats(meta) {
    const loaded = loadedLevels[meta.id];
    const totalWords = loaded ? loaded.words.length : (meta.words || 0);
    const totalLessons = loaded ? loaded.lessons.length : (meta.lessons || 0);
    let doneLessons = 0;
    let learnedWords = 0;

    if (loaded) {
      for (const les of loaded.lessons) {
        const isDone = Boolean(state.completedLessons[getLessonKey(meta.id, les.id)]);
        if (isDone) doneLessons++;
        for (const w of les.words) {
          if (isDone || state.ratings[w.id] === "green") learnedWords++;
        }
      }
    } else {
      const prefix = meta.id + "::";
      for (const k of Object.keys(state.completedLessons)) {
        if (k.startsWith(prefix) && state.completedLessons[k]) doneLessons++;
      }
      const wPrefix = meta.id + "_";
      for (const [wid, rating] of Object.entries(state.ratings)) {
        if (wid.startsWith(wPrefix) && rating === "green") learnedWords++;
      }
      if (doneLessons > 0 && totalLessons > 0) {
        const est = Math.round((doneLessons / totalLessons) * totalWords);
        if (est > learnedWords) learnedWords = est;
      }
    }

    const pct = totalWords > 0 ? Math.min(100, Math.round((learnedWords / totalWords) * 100)) : 0;
    return { totalWords, totalLessons, doneLessons, learnedWords, pct, remainingWords: Math.max(0, totalWords - learnedWords) };
  }

  function getCurrentLevelProgress() {
    if (catalog.levels.length === 0) {
      return { currentLabel: "A1", nextLabel: "A2", pct: 0, remaining: 0, daysLeft: 0, allDone: false };
    }
    for (let i = 0; i < catalog.levels.length; i++) {
      const meta = catalog.levels[i];
      const st = getLevelStats(meta);
      if (st.pct < 100) {
        const nextMeta = catalog.levels[i + 1];
        const days = state.dailyGoal > 0 ? Math.ceil(st.remainingWords / state.dailyGoal) : 0;
        return {
          currentLabel: meta.label,
          nextLabel: nextMeta ? nextMeta.label : "",
          pct: st.pct,
          remaining: st.remainingWords,
          daysLeft: days,
          allDone: false
        };
      }
    }
    const last = catalog.levels[catalog.levels.length - 1];
    return { currentLabel: last.label, nextLabel: "", pct: 100, remaining: 0, daysLeft: 0, allDone: true };
  }

  function getTotalLearnedWords() {
    let count = 0;
    const seen = new Set();
    for (const [wid, r] of Object.entries(state.ratings)) {
      if (r === "green") {
        seen.add(wid);
        count++;
      }
    }
    for (const lvl of Object.values(loadedLevels)) {
      for (const les of lvl.lessons) {
        if (state.completedLessons[getLessonKey(lvl.id, les.id)]) {
          for (const w of les.words) {
            if (!seen.has(w.id)) {
              seen.add(w.id);
              count++;
            }
          }
        }
      }
    }
    return count;
  }

  /* Daily Progress & Streak */
  function bumpDailyActivity(amount) {
    const today = todayStr(0);
    state.dailyLog[today] = (state.dailyLog[today] || 0) + (amount || 1);

    if (state.streak.lastDate !== today) {
      const yesterday = todayStr(-1);
      if (state.streak.lastDate === yesterday) {
        state.streak.count = (state.streak.count || 0) + 1;
      } else {
        state.streak.count = 1;
      }
      state.streak.lastDate = today;
    }
    saveState();
  }

  function getActiveStreak() {
    const today = todayStr(0);
    const yesterday = todayStr(-1);
    if (state.streak.lastDate === today || state.streak.lastDate === yesterday) {
      return state.streak.count || 0;
    }
    return 0;
  }

  /* SRS Rating */
  function rateWord(wordId, rating) {
    state.ratings[wordId] = rating;
    const now = Date.now();
    const prev = state.srs[wordId] || { interval: 0, reps: 0 };
    if (rating === "red") {
      state.srs[wordId] = { interval: 0, reps: 0, dueAt: now };
    } else if (rating === "yellow") {
      state.srs[wordId] = { interval: 1, reps: Math.max(1, prev.reps), dueAt: now + 86400000 };
    } else {
      const nextDays = prev.interval <= 0 ? 3 : prev.interval <= 3 ? 7 : prev.interval <= 7 ? 14 : 30;
      state.srs[wordId] = { interval: nextDays, reps: (prev.reps || 0) + 1, dueAt: now + nextDays * 86400000 };
    }
    bumpDailyActivity(1);
    saveState();
    renderStats();
    renderShareCard();
  }

  function toggleBookmark(wordId) {
    if (state.bookmarks[wordId]) {
      delete state.bookmarks[wordId];
      showToast(state.lang === "ar" ? "أزيلت من المحفوظات" : "Removed from bookmarks");
    } else {
      state.bookmarks[wordId] = true;
      showToast(state.lang === "ar" ? "حُفظت الكلمة" : "Bookmarked");
    }
    saveState();
  }

  /* Speech Synthesis Engine */
  function refreshVoices() {
    if (!("speechSynthesis" in window)) return;
    const all = window.speechSynthesis.getVoices() || [];
    const accent = state.audio.accent || "ALL";
    let filtered = all.filter((v) => String(v.lang || "").toLowerCase().startsWith("en"));
    if (accent === "US") {
      const us = filtered.filter((v) => /en[-_]us/i.test(v.lang));
      if (us.length) filtered = us;
    } else if (accent === "UK") {
      const uk = filtered.filter((v) => /en[-_]gb/i.test(v.lang));
      if (uk.length) filtered = uk;
    }
    voicesList = filtered.length ? filtered : all;
    renderVoiceDropdown();
  }

  function pickSelectedVoice() {
    if (!voicesList.length) refreshVoices();
    if (state.audio.voiceURI) {
      const match = voicesList.find((v) => v.voiceURI === state.audio.voiceURI);
      if (match) return match;
    }
    const accent = state.audio.accent || "ALL";
    if (accent === "US") {
      const us = voicesList.find((v) => /en[-_]us/i.test(v.lang));
      if (us) return us;
    }
    if (accent === "UK") {
      const uk = voicesList.find((v) => /en[-_]gb/i.test(v.lang));
      if (uk) return uk;
    }
    return voicesList[0] || null;
  }

  async function speakText(text, opts) {
    const clean = String(text || "").trim();
    if (!clean || clean === "-") return;
    const o = opts || {};
    const mp3Acc = state.audio.accent === "UK" ? "en-GB" : "en-US";
    const mp3Gen = (state.audio && state.audio.gender) || "female";
    if (window.VocabMediaSlots && typeof window.VocabMediaSlots.tryPlay === "function") {
      try {
        const played = await window.VocabMediaSlots.tryPlay(clean, mp3Acc, mp3Gen, { rate: o.rate });
        if (played) return;
      } catch {}
    } else if (window.VocabMediaSlots && window.VocabMediaSlots.tryPlaySync) {
      if (window.VocabMediaSlots.tryPlaySync(clean, mp3Acc, mp3Gen, { rate: o.rate })) return;
    }
    if (!("speechSynthesis" in window)) {
      showToast(state.lang === "ar" ? "المتصفح لا يدعم النطق الصوتي" : "Speech not supported", "warning");
      return;
    }
    if (!o.keepQueue) {
      try { window.speechSynthesis.cancel(); } catch {}
    }
    return new Promise((resolve) => {
      let settled = false;
      let fallbackTimer = null;
      const done = () => {
        if (settled) return;
        settled = true;
        if (fallbackTimer) { clearTimeout(fallbackTimer); fallbackTimer = null; }
        resolve();
      };
      try {
        const u = new SpeechSynthesisUtterance(clean);
        u.lang = mp3Acc;
        const voice = pickSelectedVoice();
        if (voice) u.voice = voice;
        u.rate = Math.max(0.4, Math.min(2, Number(o.rate || state.audio.rate || 1)));
        u.pitch = Math.max(0.5, Math.min(1.5, Number(state.audio.pitch || 1)));
        u.volume = Math.max(0.05, Math.min(1, Number(state.audio.volume || 1)));
        u.onend = done;
        u.onerror = done;
        window.speechSynthesis.speak(u);
        fallbackTimer = setTimeout(done, Math.max(5000, clean.length * 140));
      } catch {
        done();
      }
    });
  }

  function renderVoiceDropdown() {
    const triggerLabel = $("voiceTriggerLabel");
    const menu = $("voiceMenu");
    if (!triggerLabel || !menu) return;
    menu.replaceChildren();
    const sel = pickSelectedVoice();
    triggerLabel.textContent = sel ? (sel.name + " (" + sel.lang + ")") : (state.lang === "ar" ? "الصوت الافتراضي" : "Default voice");

    voicesList.forEach((v) => {
      const li = el("li", {
        class: "custom-select-option" + (sel && v.voiceURI === sel.voiceURI ? " is-selected" : ""),
        role: "option",
        text: v.name + " (" + v.lang + ")",
        onClick: () => {
          state.audio.voiceURI = v.voiceURI;
          saveState();
          renderVoiceDropdown();
          menu.hidden = true;
          $("voiceTrigger").setAttribute("aria-expanded", "false");
        }
      });
      menu.appendChild(li);
    });
  }

  /* Views & Hash Routing */
  function showView(name, skipHash) {
    currentView = name;
    stopActiveGames();
    const views = {
      home: "homeView",
      level: "levelView",
      lesson: "lessonView",
      collection: "collectionView",
      custom: "customWordsView",
      confusing: "confusingView"
    };
    for (const [k, id] of Object.entries(views)) {
      if ($(id)) $(id).hidden = k !== name;
    }

    document.querySelectorAll("#bottomNav button").forEach((btn) => {
      const nav = btn.getAttribute("data-nav");
      btn.classList.toggle(
        "is-active",
        (nav === "home" && name === "home") ||
        (nav === "levels" && (name === "level" || name === "lesson")) ||
        (nav === "bookmarks" && name === "collection" && currentCollectionType === "bookmarks")
      );
    });

    if (!skipHash) {
      let hash = "#home";
      if (name === "level" && currentLevelId) hash = "#level/" + currentLevelId;
      else if (name === "lesson" && currentLevelId && currentLessonId) hash = "#lesson/" + currentLevelId + "/" + currentLessonId;
      else if (name === "collection" && currentCollectionType) hash = "#collection/" + currentCollectionType;
      else if (name === "custom") hash = "#custom";
      else if (name === "confusing") hash = "#confusing";
      if (location.hash !== hash) history.replaceState(null, "", hash);
    }

    window.scrollTo({ top: 0, behavior: state.perf === "lite" ? "auto" : "smooth" });
  }

  async function routeFromHash() {
    const h = (location.hash || "").replace(/^#/, "");
    if (!h || h === "home" || h.includes("access_token=") || h.includes("refresh_token=")) {
      showView("home", true);
      return;
    }
    const parts = h.split("/");
    if (parts[0] === "level" && parts[1]) {
      await openLevel(parts[1], true);
    } else if (parts[0] === "lesson" && parts[1] && parts[2]) {
      await openLesson(parts[1], parts[2], true);
    } else if (parts[0] === "collection" && parts[1]) {
      openCollection(parts[1], true);
    } else if (parts[0] === "custom") {
      openCustomWords(true);
    } else if (parts[0] === "confusing") {
      openConfusingWords(true);
    } else {
      showView("home", true);
    }
  }

  /* Render Home & Dashboard */
  function renderAll() {
    applyI18n();
    applyThemeAndColors();
    syncSettingsUI();
    renderStats();
    renderWotd();
    renderResumeCard();
    renderDailyFive();
    renderLevelsGrid();
    if (currentView === "level" && currentLevelId) {
      const meta = catalog.levels.find((l) => l.id === currentLevelId) || catalog.packs.find((p) => String(p.id).toLowerCase() === currentLevelId);
      if (meta) {
        $("levelViewTitle").textContent = getLevelTitle(meta) + " (" + meta.label + ")";
        if (loadedLevels[currentLevelId]) {
          renderLevelView(meta, loadedLevels[currentLevelId]);
        } else if (meta.available === false) {
          $("lessonsGrid").replaceChildren(el("div", {
            class: "card muted small",
            text: state.lang === "ar" ? "المحتوى غير متاح حالياً" : "Content currently unavailable"
          }));
        }
      }
    }
    renderAnalytics();
    renderShareCard();
    if ($("headerAvatarText")) {
      const av = (state.profile.avatarLetter || state.profile.displayName || "U").trim().slice(0, 2).toUpperCase();
      $("headerAvatarText").textContent = av || "U";
    }
  }

  function renderStats() {
    const today = todayStr(0);
    const todayCount = state.dailyLog[today] || 0;
    const goal = Number(state.dailyGoal) || 20;
    const pct = Math.min(100, Math.round((todayCount / goal) * 100));

    if ($("goalRingText")) $("goalRingText").textContent = pct + "%";
    if ($("goalRingFg")) {
      const offset = RING_CIRCUMFERENCE - (pct / 100) * RING_CIRCUMFERENCE;
      $("goalRingFg").setAttribute("stroke-dashoffset", String(offset.toFixed(2)));
    }
    if ($("goalSubText")) $("goalSubText").textContent = todayCount + " / " + goal;

    const eta = $("etaText");
    if (eta) {
      if (allWordsFlat.length === 0) {
        eta.textContent = loadErrorMsg
          ? (state.lang === "ar" ? "المحتوى غير متاح حالياً" : "Content currently unavailable")
          : (state.lang === "ar" ? "جاري تحميل الدروس..." : "Loading lessons...");
      } else if (todayCount >= goal) {
        eta.textContent = state.lang === "ar" ? "اكتمل هدف اليوم" : "Daily goal reached";
      } else {
        const rem = goal - todayCount;
        eta.textContent = state.lang === "ar" ? ("متبقي " + rem + " كلمة اليوم") : (rem + " words left today");
      }
    }

    const streak = getActiveStreak();
    if ($("dailyStreakCount")) $("dailyStreakCount").textContent = String(streak);
    if ($("weekCompareText")) {
      let thisWeek = 0;
      let prevWeek = 0;
      for (let i = 0; i < 7; i++) thisWeek += state.dailyLog[todayStr(-i)] || 0;
      for (let i = 7; i < 14; i++) prevWeek += state.dailyLog[todayStr(-i)] || 0;
      const diff = thisWeek - prevWeek;
      const sign = diff >= 0 ? "+" : "";
      $("weekCompareText").textContent = state.lang === "ar"
        ? (sign + diff + " عن الأسبوع الماضي")
        : (sign + diff + " vs last week");
    }

    const lp = getCurrentLevelProgress();
    if ($("currentLevelText")) {
      $("currentLevelText").textContent = lp.currentLabel + " (" + lp.pct + "%)";
    }
    if ($("nextLevelProgressFill")) {
      $("nextLevelProgressFill").style.width = lp.pct + "%";
    }
    if ($("nextLevelMetaText")) {
      if (allWordsFlat.length === 0 && catalog.levels.length === 0) {
        $("nextLevelMetaText").textContent = state.lang === "ar" ? "ابدأ بتحميل المستويات" : "Load a level to begin";
      } else if (lp.allDone) {
        $("nextLevelMetaText").textContent = state.lang === "ar" ? "أتممت كل المستويات" : "All levels completed";
      } else if (lp.nextLabel) {
        $("nextLevelMetaText").textContent = state.lang === "ar"
          ? ("متبقي " + lp.remaining + " كلمة لـ " + lp.nextLabel + " (~" + lp.daysLeft + " يوم)")
          : (lp.remaining + " words to " + lp.nextLabel + " (~" + lp.daysLeft + " days)");
      } else {
        $("nextLevelMetaText").textContent = state.lang === "ar"
          ? ("متبقي " + lp.remaining + " كلمة لإتمام " + lp.currentLabel)
          : (lp.remaining + " words left in " + lp.currentLabel);
      }
    }
  }

  function pickWotd(forceNew) {
    const today = todayStr(0);
    if (!forceNew && state.wotdDate === today && state.wotdId && wordMap[state.wotdId]) {
      return wordMap[state.wotdId];
    }
    if (!allWordsFlat.length) return null;
    const pool = allWordsFlat;
    const seed = forceNew
      ? Math.floor(Math.random() * pool.length)
      : (today.replace(/-/g, "") * 13) % pool.length;
    const chosen = pool[seed];
    state.wotdDate = today;
    state.wotdId = chosen.id;
    saveState();
    return chosen;
  }

  function renderWotd(forceNew) {
    const w = pickWotd(forceNew);
    const wordEl = $("wotdWord");
    const phonEl = $("wotdPhonetic");
    const meanEl = $("wotdMeaning");
    const exEl = $("wotdExample");
    const bmBtn = $("wotdBookmarkBtn");

    if (!w) {
      if (wordEl) wordEl.textContent = "-";
      if (phonEl) phonEl.textContent = "";
      if (meanEl) meanEl.textContent = loadErrorMsg
        ? (state.lang === "ar" ? "المحتوى غير متاح حالياً" : "Content currently unavailable")
        : "";
      if (exEl) exEl.textContent = "";
      return;
    }

    if (wordEl) wordEl.textContent = w.en;
    if (phonEl) phonEl.textContent = w.phonetic || "";
    if (meanEl) meanEl.textContent = w.ar || "";
    if (exEl) exEl.textContent = w.example || "";
    if (bmBtn) {
      bmBtn.replaceChildren(iconStar(Boolean(state.bookmarks[w.id])));
      bmBtn.classList.toggle("is-active-mark", Boolean(state.bookmarks[w.id]));
    }
  }

  function renderResumeCard() {
    const cont = $("continueBlock");
    const intro = $("quickAccessIntro");
    if (!cont || !intro) return;

    const hasLast = state.lastLesson && state.lastLesson.levelId && state.lastLesson.lessonId;
    if (!hasLast) {
      cont.hidden = true;
      intro.hidden = false;
      return;
    }
    cont.hidden = false;
    intro.hidden = true;
    const lvLabel = (state.lastLesson.levelLabel || state.lastLesson.levelId).toUpperCase();
    $("continueText").textContent = lvLabel + " - " + (state.lastLesson.lessonTitle || state.lastLesson.lessonId);
    $("continueSub").textContent = state.lang === "ar" ? "اضغط للمتابعة من حيث توقفت." : "Click to continue where you left off.";
  }

  function renderDailyFive() {
    const box = $("dailyFiveList");
    if (!box) return;
    box.replaceChildren();
    if (!allWordsFlat.length) {
      box.appendChild(el("div", {
        class: "muted small",
        text: state.lang === "ar"
          ? "اختر مستوى من الأسفل أو أضف كلماتك للبدء."
          : "Choose a level below or add custom words to start."
      }));
      return;
    }

    const today = todayStr(0);
    let ids = state.dailyFiveDate === today ? state.dailyFiveIds.filter((id) => Boolean(wordMap[id])) : [];
    if (ids.length < 5) {
      let pool = allWordsFlat.filter((w) => {
        const lk = w.levelId && w.lessonId ? getLessonKey(w.levelId, w.lessonId) : "";
        return (lk && state.completedLessons && state.completedLessons[lk]) ||
               (state.ratings && state.ratings[w.id]) ||
               (state.srs && state.srs[w.id]);
      });
      if (pool.length < 5) {
        const firstLesson = allWordsFlat.slice(0, Math.min(allWordsFlat.length, 30));
        const seen = new Set(pool.map((w) => w.id));
        firstLesson.forEach((w) => { if (!seen.has(w.id)) pool.push(w); });
      }
      const shuffled = [...pool].sort(() => Math.random() - 0.5).slice(0, 5);
      ids = shuffled.map((w) => w.id);
      state.dailyFiveDate = today;
      state.dailyFiveIds = ids;
      saveState();
    }

    ids.forEach((id) => {
      const w = wordMap[id];
      if (!w) return;
      const chip = el("button", {
        type: "button",
        class: "daily-five-chip",
        onClick: () => speakText(w.en)
      }, [
        el("strong", { dir: "ltr", text: w.en }),
        el("span", { class: "muted small", text: w.ar || "" })
      ]);
      box.appendChild(chip);
    });
  }

  function getLevelTitle(meta) {
    return state.lang === "ar" ? (meta.title || meta.label) : (meta.titleEn || meta.title || meta.label);
  }

  function renderLevelsGrid() {
    const grid = $("levelsGrid");
    if (!grid) return;
    grid.replaceChildren();

    const items = [...catalog.levels, ...catalog.packs];
    if (!items.length) {
      grid.appendChild(el("div", {
        class: "card muted small",
        text: loadErrorMsg
          ? ("Error: " + loadErrorMsg)
          : (state.lang === "ar" ? "لا توجد مستويات متاحة حالياً." : "No levels found.")
      }));
      return;
    }

    items.forEach((meta) => {
      const st = getLevelStats(meta);
      const isLoaded = Boolean(loadedLevels[meta.id]);
      const isUnavailable = meta.available === false;
      const card = el("button", {
        type: "button",
        class: "level-card" + (isUnavailable ? " is-unavailable" : ""),
        onClick: () => openLevel(meta.id)
      }, [
        el("div", { class: "level-card-head" }, [
          el("span", { class: "level-pill" + (st.pct >= 100 ? " sec" : ""), dir: "ltr", text: meta.label }),
          el("span", {
            class: isUnavailable ? "level-pill muted small" : "muted small",
            dir: isUnavailable ? (state.lang === "ar" ? "rtl" : "ltr") : "ltr",
            text: isUnavailable ? (state.lang === "ar" ? "قريباً" : "Coming soon") : (st.pct + "%")
          })
        ]),
        el("div", { class: "level-card-title", text: getLevelTitle(meta) + " (" + meta.label + ")" }),
        el("div", { class: "progress-track" }, [
          el("div", { class: "progress-fill", style: "width:" + st.pct + "%;" })
        ]),
        el("div", { class: "level-card-meta" }, [
          el("span", { text: isLoaded ? (st.doneLessons + " / " + st.totalLessons + (state.lang === "ar" ? " درس" : " lessons")) : (meta.lessons + (state.lang === "ar" ? " درس" : " lessons")) }),
          el("span", { dir: "ltr", text: st.learnedWords + " / " + st.totalWords })
        ])
      ]);
      grid.appendChild(card);
    });
  }

  function renderAnalytics() {
    const wc = $("weeklyChart");
    if (wc) {
      wc.replaceChildren();
      let maxVal = 1;
      const days = [];
      for (let i = 6; i >= 0; i--) {
        const key = todayStr(-i);
        const val = state.dailyLog[key] || 0;
        if (val > maxVal) maxVal = val;
        days.push({ label: key.slice(8), val });
      }
      days.forEach((d) => {
        const h = d.val > 0 ? Math.max(8, Math.round((d.val / maxVal) * 100)) : 0;
        wc.appendChild(el("div", { class: "weekly-bar-col", title: d.val + " words" }, [
          el("div", { class: "weekly-bar-track" }, [
            el("div", { class: "weekly-bar-fill", style: "height:" + h + "%;" })
          ]),
          el("span", { class: "weekly-bar-label", dir: "ltr", text: d.label })
        ]));
      });
    }

    const hm = $("activityHeatmap");
    if (hm) {
      hm.replaceChildren();
      for (let i = 29; i >= 0; i--) {
        const key = todayStr(-i);
        const val = state.dailyLog[key] || 0;
        let cls = "heat-cell";
        if (val >= 20) cls += " l4";
        else if (val >= 10) cls += " l3";
        else if (val >= 4) cls += " l2";
        else if (val >= 1) cls += " l1";
        hm.appendChild(el("div", { class: cls, title: key + ": " + val }));
      }
    }

    const acc = $("quizAccuracySummary");
    if (acc) {
      if (state.quizStats.total > 0) {
        const pct = Math.round((state.quizStats.correct / state.quizStats.total) * 100);
        acc.textContent = pct + "% (" + state.quizStats.correct + "/" + state.quizStats.total + ")";
      } else {
        acc.textContent = state.lang === "ar" ? "لا يوجد بعد" : "No data";
      }
    }

    const tm = $("topMistakesList");
    if (tm) {
      tm.replaceChildren();
      const sorted = Object.entries(state.mistakes)
        .filter(([, count]) => count > 0)
        .sort((a, b) => b[1] - a[1])
        .slice(0, 8);
      if (!sorted.length) {
        tm.appendChild(el("span", {
          class: "muted small",
          text: state.lang === "ar" ? "لا توجد أخطاء مسجلة." : "No mistakes recorded."
        }));
      } else {
        sorted.forEach(([wid, count]) => {
          const w = wordMap[wid];
          if (!w) return;
          tm.appendChild(el("button", {
            type: "button",
            class: "badge-chip",
            onClick: () => speakText(w.en)
          }, [
            el("span", { dir: "ltr", text: w.en }),
            el("span", { class: "muted", dir: "ltr", text: "(" + count + ")" })
          ]));
        });
      }
    }
  }

  /* Level & Lesson Views */
  async function openLevel(levelId, skipHash) {
    const id = String(levelId || "").toLowerCase();
    const meta = catalog.levels.find((l) => l.id === id) || catalog.packs.find((p) => String(p.id).toLowerCase() === id);
    if (!meta) return;
    currentLevelId = id;
    $("levelViewTitle").textContent = getLevelTitle(meta) + " (" + meta.label + ")";
    const lvlProgCard = $("levelViewProgressFill") && $("levelViewProgressFill").closest(".card");
    const b2Bar = document.getElementById("b2LevelBar");
    if (meta.available === false) {
      window.__b2ActiveLevel = null;
      if (lvlProgCard) lvlProgCard.hidden = true;
      if (b2Bar) b2Bar.hidden = true;
    }
    $("lessonsGrid").replaceChildren(el("div", {
      class: "card muted small",
      text: state.lang === "ar" ? "جاري تحميل دروس المستوى..." : "Loading lessons..."
    }));
    showView("level", skipHash);

    const lvl = await ensureLevelLoaded(id);
    if (!lvl) {
      window.__b2ActiveLevel = null;
      if (lvlProgCard) lvlProgCard.hidden = true;
      if (b2Bar) b2Bar.hidden = true;
      $("lessonsGrid").replaceChildren(el("div", {
        class: "card muted small",
        text: state.lang === "ar" ? "المحتوى غير متاح حالياً" : "Content currently unavailable"
      }));
      return;
    }
    renderLevelView(meta, lvl);
  }

  function renderLevelView(meta, lvl) {
    window.__b2ActiveLevel = { meta, lvl };
    const lvlProgCard = $("levelViewProgressFill") && $("levelViewProgressFill").closest(".card");
    if (lvlProgCard) lvlProgCard.hidden = false;
    if (window.VocabStudyEngine && window.VocabStudyEngine.mountLevelHeader) window.VocabStudyEngine.mountLevelHeader();
    const b2Bar = document.getElementById("b2LevelBar");
    if (b2Bar) b2Bar.hidden = false;
    const st = getLevelStats(meta);
    $("levelViewProgressFill").style.width = st.pct + "%";
    $("levelViewMeta").textContent = state.lang === "ar"
      ? (st.doneLessons + " / " + st.totalLessons + " درس | " + st.learnedWords + " / " + st.totalWords + " كلمة (" + st.pct + "%)")
      : (st.doneLessons + " / " + st.totalLessons + " lessons | " + st.learnedWords + " / " + st.totalWords + " words (" + st.pct + "%)");
    const days = state.dailyGoal > 0 ? Math.ceil(st.remainingWords / state.dailyGoal) : 0;
    $("levelEtaMeta").textContent = st.remainingWords > 0
      ? (state.lang === "ar" ? ("~" + days + " يوم متبقي") : ("~" + days + " days left"))
      : (state.lang === "ar" ? "مكتمل" : "Complete");

    const grid = $("lessonsGrid");
    grid.replaceChildren();
    lvl.lessons.forEach((les, idx) => {
      const done = Boolean(state.completedLessons[getLessonKey(lvl.id, les.id)]);
      const learnedInLesson = les.words.filter((w) => done || state.ratings[w.id] === "green").length;
      const pct = les.words.length ? Math.round((learnedInLesson / les.words.length) * 100) : 0;
      const title = state.lang === "ar" ? (les.titleAr || les.title) : (les.titleEn || les.title);

      grid.appendChild(el("button", {
        type: "button",
        class: "lesson-card" + (done ? " is-done" : ""), "data-level-id": lvl.id, "data-lesson-id": les.id,
        onClick: () => openLesson(lvl.id, les.id)
      }, [
        el("div", { class: "level-card-head" }, [
          el("span", { class: "level-pill" + (done ? " sec" : ""), dir: "ltr", text: "#" + (idx + 1) }),
          el("span", { class: "muted small", dir: "ltr", text: pct + "%" })
        ]),
        el("div", { class: "level-card-title", text: title }),
        el("div", { class: "progress-track" }, [
          el("div", { class: "progress-fill", style: "width:" + pct + "%;" })
        ]),
        el("div", { class: "level-card-meta" }, [
          el("span", { text: done ? (state.lang === "ar" ? "مكتمل" : "Done") : (state.lang === "ar" ? "قيد الدراسة" : "Open") }),
          el("span", { dir: "ltr", text: learnedInLesson + " / " + les.words.length })
        ])
      ]));
    });
    if (window.VocabStudyEngine && window.VocabStudyEngine.decorateLessonsGrid) window.VocabStudyEngine.decorateLessonsGrid(lvl, meta);
  }

  async function openLesson(levelId, lessonId, skipHash) {
    const lvl = await ensureLevelLoaded(levelId);
    if (!lvl) return;
    const les = lvl.lessons.find((l) => l.id === lessonId);
    if (!les) return;

    currentLevelId = lvl.id;
    currentLessonId = les.id;
    currentLessonWords = [...les.words];
    currentWordFilter = "all";
    currentTagFilter = "";

    const title = state.lang === "ar" ? (les.titleAr || les.title) : (les.titleEn || les.title);
    state.lastLesson = { levelId: lvl.id, levelLabel: lvl.label, lessonId: les.id, lessonTitle: title };
    saveState();
    logActivity((state.lang === "ar" ? "فتح الدرس: " : "Opened lesson: ") + lvl.label + " - " + title);

    $("lessonViewTitle").textContent = lvl.label + " - " + title;
    $("lessonViewSubtitle").textContent = les.words.length + (state.lang === "ar" ? " كلمة في هذا الدرس" : " words in this lesson");
    updateLessonStrengthBadge();
    populateLessonTags();
    setLessonTab("words");
    renderLessonWords();
    renderResumeCard();
    resetStudyTimer();
    showView("lesson", skipHash);
  }

  function updateLessonStrengthBadge() {
    const badge = $("lessonMemoryStrength");
    if (!badge) return;
    const total = currentLessonWords.length || 1;
    const greens = currentLessonWords.filter((w) => state.ratings[w.id] === "green").length;
    const pct = Math.round((greens / total) * 100);
    badge.textContent = (state.lang === "ar" ? "إتقان: " : "Mastery: ") + pct + "%";
  }

  function populateLessonTags() {
    const sel = $("lessonTagFilter");
    if (!sel) return;
    sel.replaceChildren(el("option", { value: "", text: state.lang === "ar" ? "كل الوسوم" : "All Tags" }));
    const tags = new Set();
    currentLessonWords.forEach((w) => (w.tags || []).forEach((tg) => tags.add(tg)));
    tags.forEach((tg) => sel.appendChild(el("option", { value: tg, text: tg })));
  }

  function setLessonTab(tabName) {
    document.querySelectorAll("#lessonView .lesson-tab").forEach((b) => {
      b.classList.toggle("is-active", b.getAttribute("data-tab") === tabName);
    });
    $("tabWords").hidden = tabName !== "words";
    $("tabFlashcards").hidden = tabName !== "flashcards";
    $("tabListen").hidden = tabName !== "listen";
    $("tabPractice").hidden = tabName !== "practice";

    if (tabName === "flashcards") {
      fcDeck = [...currentLessonWords];
      fcIndex = 0;
      fcFlipped = false;
      renderFlashcard();
    } else if (tabName === "listen") {
      prepareListenDeck(getFilteredListenWords(currentLessonWords));
    }
  }

  function buildWordCardNode(w, opts) {
    const o = opts || {};
    const rating = state.ratings[w.id] || "";
    const bm = Boolean(state.bookmarks[w.id]);

    const card = el("div", {
      class: "word-card",
      "data-word-id": w.id,
      onClick: (e) => {
        if (e.target.closest("button")) return;
        if (o.peekable) card.classList.toggle("revealed");
      }
    });

    const isAr = state.lang === "ar";
    const bmLabel = isAr ? "حفظ" : "Bookmark";
    const speakLabel = isAr ? "نطق" : "Speak";
    const slowLabel = isAr ? "نطق بطيء 0.6x" : "Slow 0.6x";
    const delLabel = isAr ? "حذف" : "Delete";
    const rateLabel = { red: t("rateHard"), yellow: t("rateMedium"), green: t("rateMastered") };

    const bmBtn = el("button", {
      type: "button",
      class: "secondary icon-only" + (bm ? " is-active-mark" : ""),
      title: bmLabel,
      "aria-label": bmLabel,
      onClick: () => {
        toggleBookmark(w.id);
        bmBtn.replaceChildren(iconStar(Boolean(state.bookmarks[w.id])));
        bmBtn.classList.toggle("is-active-mark", Boolean(state.bookmarks[w.id]));
      }
    }, iconStar(bm));

    const top = el("div", { class: "word-top" }, [
      el("div", {}, [
        el("div", { class: "word-en", dir: "ltr", text: w.en }),
        state.vis.phonetic && w.phonetic ? el("div", { class: "word-phonetic", dir: "ltr", text: w.phonetic }) : null
      ]),
      el("div", { class: "btn-row", style: "gap:4px;" }, [
        el("button", {
          type: "button",
          class: "secondary icon-only",
          title: speakLabel,
          "aria-label": speakLabel,
          onClick: () => speakText(w.en)
        }, iconSpeaker(false)),
        el("button", {
          type: "button",
          class: "secondary icon-only",
          title: slowLabel,
          "aria-label": slowLabel,
          onClick: () => speakText(w.en, { rate: 0.6 })
        }, iconSlow()),
        bmBtn
      ])
    ]);

    card.appendChild(top);
    if (state.vis.pos && w.pos) card.appendChild(el("span", { class: "word-pos", dir: "ltr", text: w.pos }));
    card.appendChild(el("div", { class: "word-ar", text: w.ar || "-" }));
    if (state.vis.example && w.example) card.appendChild(el("div", { class: "word-example", dir: "ltr", text: w.example }));
    if (state.vis.exampleAr && w.exampleAr) card.appendChild(el("div", { class: "word-example-ar", text: w.exampleAr }));
    if (state.vis.root && w.root) card.appendChild(el("div", { class: "word-meta", text: (state.lang === "ar" ? "الجذر: " : "Root: ") + w.root }));
    if (state.vis.mnemonic && w.mnemonic) card.appendChild(el("div", { class: "word-meta", text: w.mnemonic }));

    if (w.tags && w.tags.length) {
      card.appendChild(el("div", { class: "word-tags" }, w.tags.map((tg) => el("span", { class: "tag-chip", text: tg }))));
    }

    const actions = el("div", { class: "word-actions" });
    ["red", "yellow", "green"].forEach((col) => {
      const lbl = rateLabel[col] || col;
      const btn = el("button", {
        type: "button",
        class: "dot-btn dot-" + col + (rating === col ? " is-selected" : ""),
        title: lbl,
        "aria-label": lbl,
        onClick: () => {
          rateWord(w.id, col);
          actions.querySelectorAll(".dot-btn").forEach((b) => b.classList.remove("is-selected"));
          btn.classList.add("is-selected");
          updateLessonStrengthBadge();
        }
      });
      actions.appendChild(btn);
    });

    if (w.example) {
      actions.appendChild(el("button", {
        type: "button",
        class: "secondary small-btn",
        text: t("speakExShort"),
        onClick: () => speakText(w.example)
      }));
    }

    if (o.onDelete) {
      actions.appendChild(el("button", {
        type: "button",
        class: "danger icon-only",
        title: delLabel,
        "aria-label": delLabel,
        onClick: o.onDelete
      }, iconTrash()));
    }

    card.appendChild(actions);
    return card;
  }

  function renderLessonWords() {
    const list = $("wordsList");
    if (!list) return;
    list.classList.toggle("is-compact", isCompactMode);
    list.classList.toggle("is-peek", isPeekMode);
    list.replaceChildren();

    const q = ($("lessonWordsSearch").value || "").trim().toLowerCase();
    const filtered = currentLessonWords.filter((w) => {
      if (currentTagFilter && !(w.tags || []).includes(currentTagFilter)) return false;
      if (currentWordFilter === "unlearned" && state.ratings[w.id]) return false;
      if (currentWordFilter === "bookmarked" && !state.bookmarks[w.id]) return false;
      if (currentWordFilter === "review") {
        const s = state.srs[w.id];
        if (!s || s.dueAt > Date.now()) return false;
      }
      if (["red", "yellow", "green"].includes(currentWordFilter) && state.ratings[w.id] !== currentWordFilter) return false;
      if (q) {
        const hay = (w.en + " " + w.ar + " " + (w.tags || []).join(" ")).toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });

    if (!filtered.length) {
      list.appendChild(el("div", {
        class: "card muted small",
        text: state.lang === "ar" ? "لا توجد كلمات مطابقة للتصفية." : "No matching words."
      }));
      return;
    }

    filtered.forEach((w) => list.appendChild(buildWordCardNode(w, { peekable: isPeekMode })));
  }

  /* Flashcards */
  function renderFlashcard() {
    const fc = $("flashcardEl");
    if (!fc) return;
    fc.classList.toggle("is-flipped", fcFlipped);

    if (!fcDeck.length) {
      $("fcCounter").textContent = "0 / 0";
      $("fcWord").textContent = "-";
      $("fcMeaning").textContent = "-";
      return;
    }
    if (fcIndex < 0) fcIndex = fcDeck.length - 1;
    if (fcIndex >= fcDeck.length) fcIndex = 0;

    const w = fcDeck[fcIndex];
    $("fcCounter").textContent = (fcIndex + 1) + " / " + fcDeck.length;
    $("fcWord").textContent = w.en;
    $("fcPhonetic").textContent = state.vis.phonetic ? (w.phonetic || "") : "";
    const posEl = $("fcPos");
    if (posEl) {
      posEl.hidden = !(state.vis.pos && w.pos);
      posEl.textContent = w.pos || "";
    }
    $("fcMeaning").textContent = w.ar || "-";
    $("fcExample").textContent = state.vis.example ? (w.example || "") : "";
    $("fcExampleAr").textContent = state.vis.exampleAr ? (w.exampleAr || "") : "";
    $("fcMnemonic").textContent = state.vis.mnemonic ? (w.mnemonic || "") : "";

    const bmBtn = $("fcBookmarkBtn");
    bmBtn.replaceChildren(iconStar(Boolean(state.bookmarks[w.id])));
    bmBtn.classList.toggle("is-active-mark", Boolean(state.bookmarks[w.id]));

    if ($("fcAutoSpeakCheck").checked && state.audio.autoplay && !fcFlipped) {
      speakText(w.en);
    }
  }

  /* Listening Engine */
  function getFilteredListenWords(words) {
    if (!state.audio.onlyUnlearned) return [...words];
    const sub = words.filter((w) => !state.ratings[w.id] || state.ratings[w.id] === "red" || state.ratings[w.id] === "yellow");
    return sub.length ? sub : [...words];
  }

  function prepareListenDeck(words) {
    listenDeck = [...words];
    listenIndex = 0;
    renderListenStage();
  }

  function renderListenStage() {
    const hasWords = listenDeck.length > 0;
    $("listenCounter").textContent = hasWords ? ((listenIndex + 1) + " / " + listenDeck.length) : "0 / 0";
    const w = hasWords ? listenDeck[listenIndex] : null;
    $("listenWord").textContent = w ? w.en : "-";
    $("listenPhonetic").textContent = w && state.vis.phonetic ? (w.phonetic || "") : "";
    $("listenMeaning").textContent = w && state.audio.showMeaning ? (w.ar || "") : "";
    $("listenExample").textContent = w && state.vis.example ? (w.example || "") : "";

    $("listenPlayIcon").hidden = listenPlaying && !listenPaused;
    $("listenPauseIcon").hidden = !(listenPlaying && !listenPaused);
    $("listenPlayLabel").textContent = (listenPlaying && !listenPaused) ? t("pauseBtn") : t("playBtn");

    $("miniPlayIcon").hidden = listenPlaying && !listenPaused;
    $("miniPauseIcon").hidden = !(listenPlaying && !listenPaused);
    $("miniPlayerWord").textContent = w ? w.en : "-";
    $("miniPlayerMeta").textContent = Number(state.audio.rate).toFixed(2) + "x | " + Number(state.audio.interval).toFixed(1) + "s";
    $("miniPlayer").hidden = !listenPlaying;
  }

  function clearListenTimers() {
    if (listenTimerId) {
      clearTimeout(listenTimerId);
      listenTimerId = null;
    }
    if (listenWaitResolve) {
      const resolve = listenWaitResolve;
      listenWaitResolve = null;
      resolve();
    }
  }

  function waitListen(ms) {
    return new Promise((res) => {
      listenWaitResolve = res;
      listenTimerId = setTimeout(() => {
        listenTimerId = null;
        if (listenWaitResolve === res) listenWaitResolve = null;
        res();
      }, ms);
    });
  }

  function stopListening() {
    listenRunToken++;
    listenPlaying = false;
    listenPaused = false;
    clearListenTimers();
    if (listenSleepTickId) {
      clearInterval(listenSleepTickId);
      listenSleepTickId = null;
    }
    listenSleepEnd = 0;
    if ($("listenSleepLeft")) $("listenSleepLeft").hidden = true;
    if ("speechSynthesis" in window) window.speechSynthesis.cancel();
    renderListenStage();
  }

  async function runListenStep(token) {
    if (token !== listenRunToken || !listenPlaying || listenPaused || !listenDeck.length) return;
    if (listenSleepEnd && Date.now() >= listenSleepEnd) {
      stopListening();
      showToast(state.lang === "ar" ? "توقف الاستماع بانتهاء مؤقت الإغلاق" : "Sleep timer finished");
      return;
    }
    const w = listenDeck[listenIndex];
    renderListenStage();

    const reps = Number(state.audio.repeat) || 1;
    for (let r = 0; r < reps; r++) {
      if (token !== listenRunToken || !listenPlaying || listenPaused) return;
      await speakText(w.en);
      if (r < reps - 1) await waitListen(450);
    }
    if (token !== listenRunToken || !listenPlaying || listenPaused) return;

    if (state.audio.seq === "word-example" && w.example) {
      await waitListen(650);
      if (token !== listenRunToken || !listenPlaying || listenPaused) return;
      await speakText(w.example);
    }

    if (token !== listenRunToken || !listenPlaying || listenPaused) return;
    const waitMs = Math.max(800, Number(state.audio.interval || 2) * 1000);
    listenTimerId = setTimeout(() => {
      if (token !== listenRunToken || !listenPlaying || listenPaused) return;
      listenIndex = (listenIndex + 1) % listenDeck.length;
      runListenStep(token);
    }, waitMs);
  }

  function startOrToggleListening() {
    if (!listenDeck.length) {
      showToast(state.lang === "ar" ? "لا توجد كلمات للاستماع" : "No words to play", "warning");
      return;
    }
    if (listenPlaying && !listenPaused) {
      listenPaused = true;
      listenRunToken++;
      clearListenTimers();
      if ("speechSynthesis" in window) window.speechSynthesis.cancel();
      renderListenStage();
      return;
    }
    listenPlaying = true;
    listenPaused = false;
    const sleepMin = Number(state.audio.sleep) || 0;
    if (sleepMin > 0 && !listenSleepEnd) {
      listenSleepEnd = Date.now() + sleepMin * 60000;
      if (listenSleepTickId) clearInterval(listenSleepTickId);
      listenSleepTickId = setInterval(() => {
        const left = Math.max(0, listenSleepEnd - Date.now());
        if (left <= 0) { stopListening(); return; }
        const badge = $("listenSleepLeft");
        if (badge) {
          badge.hidden = false;
          const m = Math.floor(left / 60000);
          const s = Math.floor((left % 60000) / 1000);
          badge.textContent = String(m).padStart(2, "0") + ":" + String(s).padStart(2, "0");
        }
      }, 1000);
    }
    listenRunToken++;
    runListenStep(listenRunToken);
  }

  /* Collections, Custom Words & Confusing Words */
  function getCollectionSource(type) {
    if (type === "bookmarks") {
      return {
        title: state.lang === "ar" ? "المحفوظات" : "Bookmarks",
        sub: state.lang === "ar" ? "كل الكلمات التي وضعت عليها نجمة." : "All bookmarked words.",
        words: Object.keys(state.bookmarks).map((id) => wordMap[id]).filter(Boolean)
      };
    }
    if (type === "mistakes") {
      return {
        title: state.lang === "ar" ? "سجل الأخطاء" : "Mistakes Log",
        sub: state.lang === "ar" ? "الكلمات التي أخطأت فيها أثناء الاختبارات." : "Words missed during quizzes.",
        words: Object.entries(state.mistakes)
          .filter(([, c]) => c > 0)
          .sort((a, b) => b[1] - a[1])
          .map(([id]) => wordMap[id])
          .filter(Boolean)
      };
    }
    if (type === "srs") {
      const now = Date.now();
      return {
        title: state.lang === "ar" ? "مراجعة (SRS)" : "SRS Review Queue",
        sub: state.lang === "ar" ? "كلمات حان موعد مراجعتها اليوم." : "Words due for review now.",
        words: Object.entries(state.srs)
          .filter(([, s]) => s && s.dueAt <= now)
          .map(([id]) => wordMap[id])
          .filter(Boolean)
      };
    }
    return { title: "", sub: "", words: [] };
  }

  function openCollection(type, skipHash) {
    currentCollectionType = type;
    currentCollectionTag = "";
    const src = getCollectionSource(type);
    currentCollectionWords = src.words;
    $("collectionTitle").textContent = src.title;
    $("collectionSub").textContent = src.sub + " (" + src.words.length + ")";
    $("collectionClearMistakesBtn").hidden = type !== "mistakes";
    renderCollectionWords();
    showView("collection", skipHash);
  }

  function renderCollectionWords() {
    const tagsRow = $("collectionTagsRow");
    const list = $("collectionWordsList");
    tagsRow.replaceChildren();
    list.replaceChildren();
    list.classList.toggle("is-compact", currentCollectionCompact);

    const tags = new Set();
    currentCollectionWords.forEach((w) => (w.tags || []).forEach((tg) => tags.add(tg)));
    if (tags.size) {
      tagsRow.appendChild(el("button", {
        type: "button",
        class: "filter-pill" + (!currentCollectionTag ? " is-active" : ""),
        text: t("filterAll"),
        onClick: () => { currentCollectionTag = ""; renderCollectionWords(); }
      }));
      tags.forEach((tg) => {
        tagsRow.appendChild(el("button", {
          type: "button",
          class: "filter-pill" + (currentCollectionTag === tg ? " is-active" : ""),
          text: tg,
          onClick: () => { currentCollectionTag = tg; renderCollectionWords(); }
        }));
      });
    }

    const filtered = currentCollectionTag
      ? currentCollectionWords.filter((w) => (w.tags || []).includes(currentCollectionTag))
      : currentCollectionWords;

    if (!filtered.length) {
      list.appendChild(el("div", {
        class: "card muted small",
        text: state.lang === "ar" ? "القائمة فارغة حالياً." : "This list is empty."
      }));
      return;
    }
    filtered.forEach((w) => list.appendChild(buildWordCardNode(w)));
  }

  function openCustomWords(skipHash) {
    renderCustomWordsList();
    showView("custom", skipHash);
  }

  function renderCustomWordsList() {
    const list = $("cwList");
    if (!list) return;
    list.replaceChildren();
    if (!state.customWords.length) {
      list.appendChild(el("div", {
        class: "card muted small",
        text: state.lang === "ar" ? "لم تضف أي كلمة مخصصة بعد." : "No custom words added yet."
      }));
      return;
    }
    state.customWords.forEach((cw, idx) => {
      list.appendChild(buildWordCardNode(cw, {
        onDelete: () => {
          state.customWords.splice(idx, 1);
          saveState();
          rebuildWordIndex();
          renderCustomWordsList();
          renderStats();
        }
      }));
    });
  }

  function openConfusingWords(skipHash) {
    const grid = $("confusingList");
    grid.replaceChildren();
    CONFUSING_WORDS.forEach((item) => {
      const parts = item.pair.split("/").map((p) => p.trim());
      grid.appendChild(el("div", { class: "card" }, [
        el("div", { class: "section-head", style: "margin-bottom:6px;" }, [
          el("strong", { dir: "ltr", text: item.pair }),
          el("div", { class: "btn-row", style: "gap:4px;" }, parts.map((p) => el("button", {
            type: "button",
            class: "secondary small-btn",
            text: p,
            onClick: () => speakText(p)
          })))
        ]),
        el("div", { style: "color:var(--secondary); font-weight:700; margin-bottom:6px;", text: item.ar }),
        el("div", { class: "muted small", dir: "ltr", text: item.ex1 }),
        el("div", { class: "muted small", dir: "ltr", text: item.ex2 })
      ]));
    });
    showView("confusing", skipHash);
  }

  /* Mini-Games & Quizzes */
  function stopActiveGames() {
    if (activeGameTimerId) { clearTimeout(activeGameTimerId); activeGameTimerId = null; }
    if (activeGameIntervalId) { clearInterval(activeGameIntervalId); activeGameIntervalId = null; }
  }

  function getGamePool(baseWords, filterVal) {
    const valid = baseWords.filter((w) => w && w.en && w.ar);
    if (filterVal === "hard") {
      const hard = valid.filter((w) => !state.ratings[w.id] || state.ratings[w.id] === "red" || state.ratings[w.id] === "yellow");
      if (hard.length >= 2) return hard;
    }
    return valid;
  }

  function shuffleArr(arr) {
    const copy = [...arr];
    for (let i = copy.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [copy[i], copy[j]] = [copy[j], copy[i]];
    }
    return copy;
  }

  function recordQuizOutcome(word, isCorrect, skill) {
    state.quizStats.total++;
    if (isCorrect) {
      state.quizStats.correct++;
      (function () {
        try {
          const _d = new Date();
          const _dk = _d.getFullYear() + "-" + String(_d.getMonth() + 1).padStart(2, "0") + "-" + String(_d.getDate()).padStart(2, "0");
          const _wk = String((word && (word.id || word.en)) || "").trim().toLowerCase();
          if (_wk) {
            let _map = JSON.parse(localStorage.getItem("vocab_daily_unique_v1") || "{}");
            if (!_map || typeof _map !== "object" || !_map[_dk]) { _map = {}; _map[_dk] = {}; }
            if (!_map[_dk][_wk]) {
              _map[_dk][_wk] = 1;
              localStorage.setItem("vocab_daily_unique_v1", JSON.stringify(_map));
              bumpDailyActivity(1);
            }
          } else { bumpDailyActivity(1); }
        } catch (_e) { bumpDailyActivity(1); }
      })();
    } else {
      state.mistakes[word.id] = (state.mistakes[word.id] || 0) + 1;
      state.srs[word.id] = { interval: 0, reps: 0, dueAt: Date.now() };
    }
    if (window.VocabStudyEngine && typeof window.VocabStudyEngine.recordWordStat === "function") {
      window.VocabStudyEngine.recordWordStat((word && (word.id || word.en)) || "", Boolean(isCorrect));
    }
    if (window.VocabMediaSlots && window.VocabMediaSlots.recordWordAttempt) {
      window.VocabMediaSlots.recordWordAttempt((word && (word.id || word.en)) || "", skill || "quiz", Boolean(isCorrect));
    }
    saveState();
    renderStats();
    renderAnalytics();
    renderShareCard();
  }
  window.VocabB2 = {
    getState: () => state,
    getAllWords: () => allWordsFlat.slice(),
    getLessonWords: () => (Array.isArray(currentLessonWords) ? currentLessonWords.slice() : []),
    getActiveLevel: () => window.__b2ActiveLevel || null,
    openLesson: (levelId, lessonId) => openLesson(levelId, lessonId),
    completeLesson: (levelId, lessonId) => {
      state.completedLessons[getLessonKey(levelId, lessonId)] = true;
      saveState();
      renderStats();
      renderAnalytics();
      renderLevelsGrid();
      if (window.__b2ActiveLevel && window.__b2ActiveLevel.lvl && window.__b2ActiveLevel.lvl.id === levelId) {
        renderLevelView(window.__b2ActiveLevel.meta, window.__b2ActiveLevel.lvl);
      }
    },
    speak: (txt, opts) => speakText(txt, opts),
    getSpeechRate: () => Number(state.audio.rate) || 1.0,
    setSpeechRate: (val) => {
      const v = Math.max(0.4, Math.min(2, Number(val) || 1));
      state.audio.rate = v;
      saveState();
      syncSettingsUI();
      renderListenStage();
      if (window.VocabUI && typeof window.VocabUI.syncSpeedUi === "function") window.VocabUI.syncSpeedUi();
      return v;
    },
    recordOutcome: (wordObj, isCorrect, skill) => recordQuizOutcome(wordObj, isCorrect, skill),
    setFlashcardIndex: (idx) => {
      if (!fcDeck.length) return false;
      fcIndex = Math.max(0, Math.min(fcDeck.length - 1, Number(idx) || 0));
      fcFlipped = false;
      renderFlashcard();
      return true;
    }
  };

  function startGame(arenaId, words, mode, count) {
    stopActiveGames();
    const arena = $(arenaId);
    if (!arena) return;
    arena.replaceChildren();

    const pool = words.filter((w) => w && w.en && w.ar);
    if (pool.length < 2) {
      arena.appendChild(el("div", {
        class: "game-card muted small",
        text: state.lang === "ar" ? "تحتاج كلمتين على الأقل لبدء الاختبار." : "Need at least 2 words to start."
      }));
      return;
    }

    if (mode === "match") {
      renderMatchGame(arena, pool);
      return;
    }

    const totalQ = Math.min(count || 5, pool.length);
    const questions = shuffleArr(pool).slice(0, totalQ);
    let idx = 0;
    let score = 0;

    function finishGame() {
      stopActiveGames();
      const pct = Math.round((score / totalQ) * 100);
      if (pct >= 80) launchConfetti();
      arena.replaceChildren(el("div", { class: "game-card", style: "text-align:center;" }, [
        el("h3", { text: state.lang === "ar" ? "انتهى التدريب" : "Practice Complete" }),
        el("div", { style: "font-size:2rem; font-weight:800; color:var(--secondary); margin:8px 0;", dir: "ltr", text: score + " / " + totalQ + " (" + pct + "%)" }),
        el("div", { class: "btn-row", style: "justify-content:center;" }, [
          el("button", { type: "button", class: "accent small-btn", text: state.lang === "ar" ? "إعادة" : "Retry", onClick: () => startGame(arenaId, words, mode, count) }),
          el("button", { type: "button", class: "secondary small-btn", text: state.lang === "ar" ? "إغلاق" : "Close", onClick: () => arena.replaceChildren() })
        ])
      ]));
    }

    function renderQuestion() {
      stopActiveGames();
      if (idx >= questions.length) { finishGame(); return; }
      const target = questions[idx];
      let answered = false;

      const card = el("div", { class: "game-card" });
      card.appendChild(el("div", { class: "section-head", style: "margin-bottom:8px;" }, [
        el("span", { class: "level-pill", dir: "ltr", text: (idx + 1) + " / " + totalQ }),
        el("button", { type: "button", class: "ghost small-btn", text: state.lang === "ar" ? "إغلاق" : "Close", onClick: () => { stopActiveGames(); arena.replaceChildren(); } })
      ]));

      let speedFill = null;
      if (mode === "speed") {
        speedFill = el("div", { style: "width:100%;" });
        card.appendChild(el("div", { class: "speed-bar" }, [speedFill]));
        let leftMs = 5000;
        activeGameIntervalId = setInterval(() => {
          leftMs -= 100;
          if (speedFill) speedFill.style.width = Math.max(0, (leftMs / 5000) * 100) + "%";
          if (leftMs <= 0 && !answered) {
            answered = true;
            stopActiveGames();
            recordQuizOutcome(target, false);
            idx++;
            activeGameTimerId = setTimeout(renderQuestion, 600);
          }
        }, 100);
      }

      if (mode === "spell") {
        card.appendChild(el("div", { class: "muted small", text: state.lang === "ar" ? "استمع واكتب الكلمة الإنجليزية:" : "Listen and type the English word:" }));
        card.appendChild(el("div", { class: "btn-row", style: "margin:8px 0;" }, [
          el("button", { type: "button", class: "accent small-btn", text: state.lang === "ar" ? "تشغيل الصوت" : "Play Audio", onClick: () => speakText(target.en) }),
          el("button", { type: "button", class: "secondary small-btn", text: "0.6x", onClick: () => speakText(target.en, { rate: 0.6 }) }),
          el("span", { class: "muted small", text: target.ar })
        ]));
        const input = el("input", { type: "text", dir: "ltr", placeholder: state.lang === "ar" ? "اكتب الكلمة هنا..." : "Type here..." });
        const msg = el("div", { class: "status-msg" });
        const checkBtn = el("button", {
          type: "button",
          class: "small-btn",
          style: "margin-top:8px;",
          text: state.lang === "ar" ? "تحقق" : "Check",
          onClick: () => {
            if (answered) return;
            answered = true;
            const ok = input.value.trim().toLowerCase() === target.en.toLowerCase();
            recordQuizOutcome(target, ok);
            if (ok) { score++; msg.className = "status-msg ok"; msg.textContent = state.lang === "ar" ? "إجابة صحيحة" : "Correct"; }
            else { msg.className = "status-msg error"; msg.textContent = (state.lang === "ar" ? "الصواب: " : "Answer: ") + target.en; }
            idx++;
            activeGameTimerId = setTimeout(renderQuestion, 1100);
          }
        });
        input.addEventListener("keydown", (e) => { if (e.key === "Enter") checkBtn.click(); });
        card.appendChild(input);
        card.appendChild(checkBtn);
        card.appendChild(msg);
        arena.replaceChildren(card);
        speakText(target.en);
        setTimeout(() => input.focus(), 50);
        return;
      }

      if (mode === "audio") {
        card.appendChild(el("div", { class: "btn-row", style: "margin-bottom:8px;" }, [
          el("button", { type: "button", class: "accent small-btn", text: state.lang === "ar" ? "إعادة النطق" : "Replay Audio", onClick: () => speakText(target.en) }),
          el("button", { type: "button", class: "secondary small-btn", text: "0.6x", onClick: () => speakText(target.en, { rate: 0.6 }) })
        ]));
        speakText(target.en);
      } else if (mode === "reverse") {
        card.appendChild(el("h3", { style: "color:var(--secondary); margin:6px 0;", text: target.ar }));
      } else if (mode === "fill" && target.example) {
        const rx = new RegExp("\\b" + target.en.replace(/[.*+?^${}()|[\]\\]/g, "\\$&") + "\\b", "ig");
        const replaced = target.example.replace(rx, "______");
        const masked = replaced !== target.example ? replaced : (target.example + " (______ )");
        card.appendChild(el("div", { dir: "ltr", style: "font-size:1.12rem; font-weight:700; margin:6px 0;", text: masked }));
        if (target.ar) card.appendChild(el("div", { class: "muted small", text: target.ar }));
      } else {
        card.appendChild(el("div", { class: "btn-row", style: "margin:4px 0;" }, [
          el("h3", { dir: "ltr", style: "margin:0; font-size:1.5rem;", text: target.en }),
          el("button", { type: "button", class: "secondary icon-only", "aria-label": "Speak", onClick: () => speakText(target.en) }, iconSpeaker(false))
        ]));
      }

      const distractors = shuffleArr(pool.filter((w) => w.id !== target.id)).slice(0, 3);
      const options = shuffleArr([target, ...distractors]);
      const useEnOpts = mode === "reverse" || mode === "fill";
      const optsWrap = el("div", { class: "quiz-options" });

      options.forEach((opt) => {
        const btn = el("button", {
          type: "button",
          class: "quiz-opt",
          dir: useEnOpts ? "ltr" : "auto",
          text: useEnOpts ? opt.en : opt.ar,
          onClick: () => {
            if (answered) return;
            answered = true;
            stopActiveGames();
            const ok = opt.id === target.id;
            recordQuizOutcome(target, ok);
            if (ok) { score++; btn.classList.add("is-correct"); }
            else {
              btn.classList.add("is-wrong");
              optsWrap.querySelectorAll(".quiz-opt").forEach((b) => {
                if (b.textContent === (useEnOpts ? target.en : target.ar)) b.classList.add("is-correct");
              });
            }
            optsWrap.querySelectorAll(".quiz-opt").forEach((b) => { b.disabled = true; });
            idx++;
            activeGameTimerId = setTimeout(renderQuestion, 850);
          }
        });
        optsWrap.appendChild(btn);
      });
      card.appendChild(optsWrap);
      arena.replaceChildren(card);
    }

    renderQuestion();
  }

  function renderMatchGame(arena, pool) {
    const sample = shuffleArr(pool).slice(0, Math.min(4, pool.length));
    let timeLeft = 30;
    let matched = 0;
    let firstSel = null;

    const timerPill = el("span", { class: "level-pill sec", dir: "ltr", text: timeLeft + "s" });
    const grid = el("div", { class: "match-grid" });

    const leftTiles = shuffleArr(sample.map((w) => ({ id: w.id, text: w.en, side: "en" })));
    const rightTiles = shuffleArr(sample.map((w) => ({ id: w.id, text: w.ar, side: "ar" })));
    const combined = [];
    for (let i = 0; i < sample.length; i++) {
      combined.push(leftTiles[i], rightTiles[i]);
    }

    const doneView = (won) => {
      stopActiveGames();
      if (won) launchConfetti();
      arena.replaceChildren(el("div", { class: "game-card", style: "text-align:center;" }, [
        el("h3", { text: won ? (state.lang === "ar" ? "أحسنت، طابقت الكل" : "All matched") : (state.lang === "ar" ? "انتهى الوقت" : "Time up") }),
        el("button", { type: "button", class: "accent small-btn", text: state.lang === "ar" ? "إلعب مجدداً" : "Play again", onClick: () => renderMatchGame(arena, pool) })
      ]));
    };

    combined.forEach((tile) => {
      const btn = el("button", {
        type: "button",
        class: "match-tile",
        dir: tile.side === "en" ? "ltr" : "auto",
        text: tile.text,
        onClick: () => {
          if (btn.classList.contains("is-matched")) return;
          if (tile.side === "en") speakText(tile.text);
          if (!firstSel) {
            firstSel = { tile, btn };
            btn.classList.add("is-selected");
            return;
          }
          if (firstSel.btn === btn) {
            btn.classList.remove("is-selected");
            firstSel = null;
            return;
          }
          if (firstSel.tile.id === tile.id && firstSel.tile.side !== tile.side) {
            firstSel.btn.classList.remove("is-selected");
            firstSel.btn.classList.add("is-matched");
            btn.classList.add("is-matched");
            firstSel = null;
            matched++;
            bumpDailyActivity(1);
            if (matched === sample.length) doneView(true);
          } else {
            const prevBtn = firstSel.btn;
            prevBtn.classList.remove("is-selected");
            prevBtn.classList.add("is-wrong");
            btn.classList.add("is-wrong");
            firstSel = null;
            setTimeout(() => {
              prevBtn.classList.remove("is-wrong");
              btn.classList.remove("is-wrong");
            }, 380);
          }
        }
      });
      grid.appendChild(btn);
    });

    arena.replaceChildren(el("div", { class: "game-card" }, [
      el("div", { class: "section-head" }, [
        el("strong", { text: state.lang === "ar" ? "طابق كل كلمة بمعناها" : "Match pairs" }),
        el("div", { class: "btn-row" }, [
          timerPill,
          el("button", { type: "button", class: "ghost small-btn", text: state.lang === "ar" ? "إغلاق" : "Close", onClick: () => { stopActiveGames(); arena.replaceChildren(); } })
        ])
      ]),
      grid
    ]));

    activeGameIntervalId = setInterval(() => {
      timeLeft--;
      timerPill.textContent = timeLeft + "s";
      if (timeLeft <= 0) doneView(false);
    }, 1000);
  }

  /* Study Timer / Pomodoro */
  function formatSec(s) {
    const m = Math.floor(s / 60);
    const r = s % 60;
    return String(m).padStart(2, "0") + ":" + String(r).padStart(2, "0");
  }

  function resetStudyTimer() {
    if (studyTimerId) { clearInterval(studyTimerId); studyTimerId = null; }
    studyTimerRunning = false;
    studyTimerPomodoro = false;
    studyTimerSec = 0;
    $("studyTimerDisplay").textContent = "00:00";
    $("timerPlayIcon").hidden = false;
    $("timerPauseIcon").hidden = true;
  }

  function toggleStudyTimer() {
    if (studyTimerRunning) {
      studyTimerRunning = false;
      clearInterval(studyTimerId);
      studyTimerId = null;
    } else {
      studyTimerRunning = true;
      studyTimerId = setInterval(() => {
        if (studyTimerPomodoro) {
          studyTimerSec = Math.max(0, studyTimerSec - 1);
          if (studyTimerSec === 0) {
            toggleStudyTimer();
            showToast(state.lang === "ar" ? "انتهت جلسة البومودورو" : "Pomodoro finished");
          }
        } else {
          studyTimerSec++;
        }
        $("studyTimerDisplay").textContent = formatSec(studyTimerSec);
      }, 1000);
    }
    $("timerPlayIcon").hidden = studyTimerRunning;
    $("timerPauseIcon").hidden = !studyTimerRunning;
  }

  /* Share Card Canvas (FIXED LTR DIRECTION) */
  function drawRoundedRect(ctx, x, y, w, h, r) {
    ctx.beginPath();
    ctx.moveTo(x + r, y);
    ctx.lineTo(x + w - r, y);
    ctx.quadraticCurveTo(x + w, y, x + w, y + r);
    ctx.lineTo(x + w, y + h - r);
    ctx.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
    ctx.lineTo(x + r, y + h);
    ctx.quadraticCurveTo(x, y + h, x, y + h - r);
    ctx.lineTo(x, y + r);
    ctx.quadraticCurveTo(x, y, x + r, y);
    ctx.closePath();
  }

  function renderShareCard() {
    const canvas = $("shareCanvas");
    if (!canvas || !canvas.getContext) return;
    const ctx = canvas.getContext("2d");
    const W = canvas.width;
    const H = canvas.height;
    const accent = normalizeHex(state.colors.secondary) || "#3B82F6";
    const lp = getCurrentLevelProgress();
    const learned = getTotalLearnedWords();
    const streak = getActiveStreak();
    const acc = state.quizStats.total > 0 ? Math.round((state.quizStats.correct / state.quizStats.total) * 100) + "%" : "-";

    ctx.save();
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    // Explicitly enforce LTR so English metrics are never clipped in RTL pages
    ctx.direction = "ltr";
    ctx.textAlign = "left";
    ctx.textBaseline = "alphabetic";

    ctx.fillStyle = "#09090B";
    ctx.fillRect(0, 0, W, H);

    // Outer accent frame
    drawRoundedRect(ctx, 22, 22, W - 44, H - 44, 22);
    ctx.strokeStyle = accent;
    ctx.lineWidth = 4;
    ctx.stroke();

    // Brand badge
    drawRoundedRect(ctx, 64, 58, 48, 48, 12);
    ctx.fillStyle = accent;
    ctx.fill();
    ctx.fillStyle = "#042116";
    ctx.font = "bold 28px system-ui, Arial, sans-serif";
    ctx.textAlign = "center";
    ctx.fillText("V", 88, 92);

    ctx.textAlign = "left";
    ctx.fillStyle = "#FFFFFF";
    ctx.font = "bold 36px system-ui, Arial, sans-serif";
    ctx.fillText("vocabulary", 128, 90);

    ctx.fillStyle = "#A1A1AA";
    ctx.font = "600 20px system-ui, Arial, sans-serif";
    const dispName = String(state.profile.displayName || "Learner").slice(0, 28);
    ctx.fillText(dispName, 128, 118);

    // Metric cards
    const cards = [
      { label: "CURRENT LEVEL", val: lp.currentLabel },
      { label: "DAILY STREAK", val: streak + " days" },
      { label: "LEARNED WORDS", val: String(learned) }
    ];
    const cw = 244;
    const gap = 20;
    cards.forEach((c, i) => {
      const cx = 64 + i * (cw + gap);
      drawRoundedRect(ctx, cx, 166, cw, 114, 14);
      ctx.fillStyle = "#141418";
      ctx.fill();
      ctx.strokeStyle = "#27272A";
      ctx.lineWidth = 1.5;
      ctx.stroke();

      ctx.fillStyle = "#9898A6";
      ctx.font = "700 14px system-ui, Arial, sans-serif";
      ctx.fillText(c.label, cx + 22, 204);

      ctx.fillStyle = i === 0 ? accent : "#FFFFFF";
      ctx.font = "800 38px system-ui, Arial, sans-serif";
      ctx.fillText(c.val, cx + 22, 254);
    });

    // Level progress bar
    ctx.fillStyle = "#D4D4D8";
    ctx.font = "700 18px system-ui, Arial, sans-serif";
    const progLabel = lp.nextLabel ? (lp.currentLabel + " -> " + lp.nextLabel + " Progress") : (lp.currentLabel + " Progress");
    ctx.fillText(progLabel, 64, 328);

    ctx.textAlign = "right";
    ctx.fillStyle = accent;
    ctx.fillText(lp.pct + "%", W - 64, 328);

    ctx.textAlign = "left";
    drawRoundedRect(ctx, 64, 344, W - 128, 18, 9);
    ctx.fillStyle = "#27272A";
    ctx.fill();

    if (lp.pct > 0) {
      const fillW = Math.max(18, Math.round(((W - 128) * lp.pct) / 100));
      drawRoundedRect(ctx, 64, 344, fillW, 18, 9);
      ctx.fillStyle = accent;
      ctx.fill();
    }

    // Footer
    ctx.fillStyle = "#A1A1AA";
    ctx.font = "600 17px system-ui, Arial, sans-serif";
    ctx.fillText("Quiz Accuracy: " + acc, 64, 408);

    ctx.textAlign = "right";
    ctx.fillText(todayStr(0), W - 64, 408);

    ctx.restore();
  }

  /* Export Helpers (Anki CSV & JSON) */
  function downloadFile(filename, content, mime) {
    const blob = new Blob([content], { type: mime });
    const url = URL.createObjectURL(blob);
    const a = el("a", { href: url, download: filename });
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  }

  function exportAnkiCsv(filename, words) {
    const esc = (s) => '"' + String(s || "").replace(/"/g, '""') + '"';
    const rows = words.map((w) => [esc(w.en), esc(w.ar), esc(w.example), esc(w.phonetic)].join(","));
    downloadFile(filename, "\uFEFF" + rows.join("\r\n"), "text/csv;charset=utf-8");
    showToast(state.lang === "ar" ? "تم تصدير ملف Anki CSV" : "Exported Anki CSV");
  }

  /* Settings UI Sync */
  function syncSettingsUI() {
    if ($("perfModeSelect")) $("perfModeSelect").value = state.perf;
    if ($("dailyGoalSelect")) $("dailyGoalSelect").value = String(state.dailyGoal);
    if ($("fontSizeSelect")) $("fontSizeSelect").value = state.fontSize;
    if ($("visPhoneticCheck")) $("visPhoneticCheck").checked = state.vis.phonetic;
    if ($("visExampleCheck")) $("visExampleCheck").checked = state.vis.example;
    if ($("visExampleArCheck")) $("visExampleArCheck").checked = state.vis.exampleAr;
    if ($("visPosCheck")) $("visPosCheck").checked = state.vis.pos;
    if ($("visRootCheck")) $("visRootCheck").checked = state.vis.root;
    if ($("visMnemonicCheck")) $("visMnemonicCheck").checked = state.vis.mnemonic;
    if ($("reminderEnableCheck")) $("reminderEnableCheck").checked = state.reminder.enabled;
    if ($("reminderTimeInput")) $("reminderTimeInput").value = state.reminder.time || "20:00";
    if ($("profileDisplayName")) $("profileDisplayName").value = state.profile.displayName || "";
    if ($("profileAvatarLetter")) $("profileAvatarLetter").value = state.profile.avatarLetter || "";
    if ($("syncCodeInput")) $("syncCodeInput").value = state.syncCode || "";

    // Audio controls sync (modal + listen tab)
    const a = state.audio;
    if ($("audioAccentSelect")) $("audioAccentSelect").value = a.accent;
    if ($("listenAccentSelect")) $("listenAccentSelect").value = a.accent;
    if ($("rateSlider")) $("rateSlider").value = String(a.rate);
    if ($("listenRateSlider")) $("listenRateSlider").value = String(a.rate);
    if ($("rateValue")) $("rateValue").textContent = Number(a.rate).toFixed(2) + "x";
    if ($("listenRateVal")) $("listenRateVal").textContent = Number(a.rate).toFixed(2) + "x";
    if ($("intervalSlider")) $("intervalSlider").value = String(a.interval);
    if ($("listenIntervalSlider")) $("listenIntervalSlider").value = String(a.interval);
    if ($("intervalValue")) $("intervalValue").textContent = Number(a.interval).toFixed(1) + "s";
    if ($("listenIntervalVal")) $("listenIntervalVal").textContent = Number(a.interval).toFixed(1) + "s";
    if ($("pitchSlider")) $("pitchSlider").value = String(a.pitch);
    if ($("pitchValue")) $("pitchValue").textContent = Number(a.pitch).toFixed(2);
    if ($("volumeSlider")) $("volumeSlider").value = String(a.volume);
    if ($("listenVolSlider")) $("listenVolSlider").value = String(a.volume);
    if ($("volumeValue")) $("volumeValue").textContent = Math.round(a.volume * 100) + "%";
    if ($("listenVolVal")) $("listenVolVal").textContent = Math.round(a.volume * 100) + "%";
    if ($("repeatSelect")) $("repeatSelect").value = String(a.repeat);
    if ($("listenRepeatSelect")) $("listenRepeatSelect").value = String(a.repeat);
    if ($("audioSeqSelect")) $("audioSeqSelect").value = a.seq;
    if ($("listenSeqSelect")) $("listenSeqSelect").value = a.seq;
    if ($("listenSleepSelect")) $("listenSleepSelect").value = String(a.sleep || 0);
    if ($("autoplayCheck")) $("autoplayCheck").checked = a.autoplay;
    if ($("listenShowMeaningCheck")) $("listenShowMeaningCheck").checked = a.showMeaning;
    if ($("listenOnlyUnlearnedCheck")) $("listenOnlyUnlearnedCheck").checked = a.onlyUnlearned;

    // Color presets
    const prow = $("colorPresetsRow");
    if (prow && prow.children.length === 0) {
      COLOR_PRESETS.forEach((p) => {
        prow.appendChild(el("button", {
          type: "button",
          class: "preset-btn",
          text: p.name,
          onClick: () => {
            state.colorsCustom = true;
            state.colors.primary = p.primary;
            state.colors.secondary = p.secondary;
            saveState();
            applyThemeAndColors();
            renderShareCard();
          }
        }));
      });
    }
  }

  /* Auth & Session Handling */
  function mergeRestoredState(parsed) {
    const sync = getSyncAdapter();
    const safe = (sync && typeof sync.sanitizeObject === "function") ? sync.sanitizeObject(parsed) : (parsed && typeof parsed === "object" ? parsed : {});
    const base = defaultState();
    return {
      ...base,
      ...safe,
      colors: { ...base.colors, ...(safe.colors || {}) },
      profile: { ...base.profile, ...(safe.profile || {}) },
      audio: { ...base.audio, ...(safe.audio || {}) },
      vis: { ...base.vis, ...(safe.vis || {}) },
      reminder: { ...base.reminder, ...(safe.reminder || {}) },
      quizStats: { ...base.quizStats, ...(safe.quizStats || {}) },
      streak: { ...base.streak, ...(safe.streak || {}) },
      customWords: Array.isArray(safe.customWords) ? safe.customWords : [],
      activityLog: Array.isArray(safe.activityLog) ? safe.activityLog : [],
      dailyFiveIds: Array.isArray(safe.dailyFiveIds) ? safe.dailyFiveIds : []
    };
  }

  function cleanupSessionRuntime() {
    if (sessionCheckId) { clearInterval(sessionCheckId); sessionCheckId = null; }
    stopListening();
    stopActiveGames();
    resetStudyTimer();
    document.body.classList.remove("focus-mode");
    if ($("exitFocusBtn")) $("exitFocusBtn").hidden = true;
    document.querySelectorAll(".overlay").forEach((ov) => { ov.hidden = true; });
  }

  function startSessionMonitor() {
    if (sessionCheckId) clearInterval(sessionCheckId);
    sessionCheckId = setInterval(() => {
      if (!session) return;
      const left = session.expiresAt - Date.now();
      if (left <= 0) {
        const sync = getSyncAdapter();
        cleanupSessionRuntime();
        if (sync && typeof sync.signOut === "function") {
          Promise.resolve(sync.signOut("expired")).catch(() => {});
        }
        saveSession(null);
        enterAuthScreen();
        showToast(state.lang === "ar" ? "انتهت الجلسة تلقائياً بعد ساعة" : "Session expired after 1 hour", "warning");
        return;
      }
      if ($("sessionWarningBanner")) $("sessionWarningBanner").hidden = left > SESSION_WARN_MS;
      if ($("sessionLeftText")) {
        const mins = Math.ceil(left / 60000);
        $("sessionLeftText").hidden = false;
        $("sessionLeftText").textContent = mins + "m";
      }
      if ($("syncExtendSessionBtn")) $("syncExtendSessionBtn").hidden = false;
    }, 15000);
  }

  function enterAuthScreen() {
    document.body.classList.add("auth-active");
    $("authView").hidden = false;
    $("appShell").hidden = true;
  }

  function enterAppShell() {
    document.body.classList.remove("auth-active");
    $("authView").hidden = true;
    $("appShell").hidden = false;
    updateSyncStatusUI();
    startSessionMonitor();
    if (!catalog.levels.length) loadCatalog().then(() => routeFromHash());
    else routeFromHash();
  }

  function updateSyncStatusUI() {
    const isSignedIn = session && session.mode === "account";
    if ($("signedInBox")) $("signedInBox").hidden = !isSignedIn;
    if ($("authFormBox")) $("authFormBox").hidden = Boolean(isSignedIn);
    if ($("signedInUser")) $("signedInUser").textContent = session ? (session.user || session.email || "") : "";
    if ($("syncStatusText")) {
      $("syncStatusText").textContent = isSignedIn
        ? (state.lang === "ar" ? "الحساب متصل. يتم حفظ التقدم محلياً وسحابياً." : "Signed in. Progress saved locally and synced.")
        : (state.lang === "ar" ? "وضع الضيف (أوفلاين): البيانات محفوظة على جهازك فقط." : "Guest (Offline): data stored on this device only.");
    }
  }

  function extendCurrentSession() {
    if (!session) return;
    session.expiresAt = Date.now() + SESSION_DURATION_MS;
    saveSession(session);
    const sync = getSyncAdapter();
    if (sync && typeof sync.extendSession === "function") sync.extendSession();
    if ($("sessionWarningBanner")) $("sessionWarningBanner").hidden = true;
    showToast(state.lang === "ar" ? "تم تمديد الجلسة ساعة إضافية" : "Session extended by 1 hour");
  }

  function getSyncAdapter() {
    return window.VocabSync || window.Sync || null;
  }

  async function handleGoogleAuth() {
    const sync = getSyncAdapter();
    if (!sync || typeof sync.signInWithGoogle !== "function") {
      showToast(state.lang === "ar" ? "Google OAuth غير مفعّل محلياً" : "Google OAuth unavailable", "warning");
      return;
    }
    try {
      const res = await sync.signInWithGoogle();
      if (res && res.error) {
        showToast(res.error.message || String(res.error), "error");
      }
    } catch (err) {
      showToast((err && err.message) || (state.lang === "ar" ? "فشل الدخول عبر Google." : "Google sign-in failed."), "error");
    }
  }

  async function handleMagicLink(emailVal, msgEl) {
    const sync = getSyncAdapter();
    if (!sync || typeof sync.sendMagicLink !== "function") {
      if (msgEl) {
        msgEl.className = "status-msg error";
        msgEl.textContent = state.lang === "ar" ? "الخدمة غير مفعّلة حالياً" : "Service unavailable";
      }
      return;
    }
    try {
      const res = await sync.sendMagicLink(emailVal);
      if (res && res.error) {
        if (msgEl) {
          msgEl.className = "status-msg error";
          msgEl.textContent = res.error.message || String(res.error);
        }
        return;
      }
      if (msgEl) {
        msgEl.className = "status-msg ok";
        msgEl.textContent = state.lang === "ar" ? "تم إرسال الرابط" : "Link sent";
      }
    } catch (err) {
      if (msgEl) {
        msgEl.className = "status-msg error";
        msgEl.textContent = (err && err.message) || (state.lang === "ar" ? "تعذر إرسال الرابط." : "Failed to send link.");
      }
    }
  }

  async function handleAccountAuth(identity, password, isSignup, msgEl) {
    const idClean = String(identity || "").trim();
    const pwClean = String(password || "");
    if (!idClean || !pwClean) {
      if (msgEl) { msgEl.className = "status-msg error"; msgEl.textContent = state.lang === "ar" ? "أدخل الاسم/البريد وكلمة المرور" : "Enter identity and password"; }
      return;
    }
    const sync = getSyncAdapter();
    try {
      let res = null;
      if (sync && typeof (isSignup ? sync.signUp : sync.signIn) === "function") {
        res = await (isSignup ? sync.signUp(idClean, pwClean) : sync.signIn(idClean, pwClean));
        if (res && res.error) throw new Error(res.error.message || String(res.error));
      } else {
        throw new Error(state.lang === "ar" ? "خدمة الحساب السحابي غير مفعّلة حالياً، يمكنك المتابعة كضيف." : "Cloud auth unavailable. Continue as guest.");
      }
      if (isSignup && res && res.user && !res.session) {
        if (msgEl) {
          msgEl.className = "status-msg ok";
          msgEl.textContent = state.lang === "ar" ? "تم إنشاء الحساب — تحقق من بريدك الإلكتروني لتأكيد الدخول" : "Account created — check your email to confirm.";
        }
        return;
      }
      const userEmail = (res && res.user && res.user.email) || "";
      saveSession({ mode: "account", user: idClean, email: userEmail, expiresAt: Date.now() + SESSION_DURATION_MS });
      if (msgEl) { msgEl.className = "status-msg ok"; msgEl.textContent = state.lang === "ar" ? "تم تسجيل الدخول بنجاح" : "Signed in"; }
      enterAppShell();
    } catch (err) {
      if (msgEl) { msgEl.className = "status-msg error"; msgEl.textContent = err && err.message ? err.message : "Auth error"; }
    }
  }

  /* Command Palette */
  function renderCommandPalette(query) {
    const box = $("cmdResults");
    if (!box) return;
    box.replaceChildren();
    const q = String(query || "").trim().toLowerCase();

    const commands = [
      { label: state.lang === "ar" ? "الصفحة الرئيسية" : "Go Home", run: () => showView("home") },
      { label: state.lang === "ar" ? "تبديل الثيم (داكن / فاتح)" : "Toggle Theme", run: () => $("themeToggleBtn").click() },
      { label: state.lang === "ar" ? "تبديل اللغة (AR / EN)" : "Toggle Language", run: () => $("langToggleBtn").click() },
      { label: state.lang === "ar" ? "مراجعة (SRS)" : "Open SRS Review", run: () => openCollection("srs") },
      { label: state.lang === "ar" ? "المحفوظات" : "Open Bookmarks", run: () => openCollection("bookmarks") },
      { label: state.lang === "ar" ? "تفعيل الوضع الخفيف (Lite)" : "Enable Lite Mode", run: () => { state.perf = "lite"; saveState(); applyThemeAndColors(); syncSettingsUI(); } }
    ];
    catalog.levels.forEach((lv) => {
      commands.push({ label: "Level " + lv.label + " - " + getLevelTitle(lv), run: () => openLevel(lv.id) });
    });

    const matchedCmds = commands.filter((c) => !q || c.label.toLowerCase().includes(q));
    matchedCmds.slice(0, 8).forEach((c) => {
      box.appendChild(el("button", {
        type: "button",
        class: "cmd-item",
        text: c.label,
        onClick: () => { $("cmdPaletteModal").hidden = true; c.run(); }
      }));
    });

    if (q) {
      const words = allWordsFlat.filter((w) => (w.en + " " + w.ar).toLowerCase().includes(q)).slice(0, 8);
      words.forEach((w) => {
        box.appendChild(el("button", {
          type: "button",
          class: "cmd-item",
          onClick: () => speakText(w.en)
        }, [
          el("strong", { dir: "ltr", text: w.en }),
          el("span", { class: "muted small", text: w.ar })
        ]));
      });
    }
  }

  /* Reminder Timer */
  function startReminderMonitor() {
    if (reminderCheckId) clearInterval(reminderCheckId);
    reminderCheckId = setInterval(() => {
      if (!state.reminder.enabled) return;
      const now = new Date();
      const hhmm = String(now.getHours()).padStart(2, "0") + ":" + String(now.getMinutes()).padStart(2, "0");
      const today = todayStr(0);
      if (hhmm === state.reminder.time && state.reminder.lastSentDate !== today) {
        state.reminder.lastSentDate = today;
        saveState();
        showToast(state.lang === "ar" ? "حان وقت مراجعة كلماتك اليومية" : "Time for your daily vocabulary review");
      }
    }, 30000);
  }

  /* Wire Events */
  function bindEvents() {
    // Theme & Lang toggles
    const toggleTheme = () => {
      state.theme = state.theme === "dark" ? "light" : "dark";
      saveState();
      applyThemeAndColors();
      renderShareCard();
    };
    const toggleLang = () => {
      state.lang = state.lang === "ar" ? "en" : "ar";
      saveState();
      renderAll();
    };
    $("themeToggleBtn").addEventListener("click", toggleTheme);
    $("authThemeBtn").addEventListener("click", toggleTheme);
    $("langToggleBtn").addEventListener("click", toggleLang);
    $("authLangBtn").addEventListener("click", toggleLang);

    // Auth view
    $("authTabLogin").addEventListener("click", () => {
      authMode = "login";
      $("authTabLogin").classList.add("is-active");
      $("authTabSignup").classList.remove("is-active");
      $("authSubmitBtn").textContent = t("signIn");
    });
    $("authTabSignup").addEventListener("click", () => {
      authMode = "signup";
      $("authTabSignup").classList.add("is-active");
      $("authTabLogin").classList.remove("is-active");
      $("authSubmitBtn").textContent = t("signUp");
    });
    $("authSubmitBtn").addEventListener("click", () => {
      handleAccountAuth($("authIdentityInput").value, $("authPasswordInput").value, authMode === "signup", $("authMsg"));
    });
    $("authGuestBtn").addEventListener("click", () => {
      const sync = getSyncAdapter();
      if (sync && typeof sync.setGuestMode === "function") sync.setGuestMode(true);
      saveSession({ mode: "guest", user: "guest", expiresAt: Date.now() + SESSION_DURATION_MS });
      enterAppShell();
    });
    $("authToggleOtherBtn").addEventListener("click", () => {
      $("authOtherOptions").hidden = !$("authOtherOptions").hidden;
    });
    $("authGoogleBtn").addEventListener("click", handleGoogleAuth);
    $("authMagicBtn").addEventListener("click", () => handleMagicLink($("authMagicEmail").value, $("authMagicMsg")));

    // Session banners
    $("extendSessionBtn").addEventListener("click", extendCurrentSession);
    $("syncExtendSessionBtn").addEventListener("click", extendCurrentSession);

    // Header & Nav
    $("brandHomeBtn").addEventListener("click", () => showView("home"));
    $("backToHomeBtn").addEventListener("click", () => { renderLevelsGrid(); showView("home"); });
    $("backFromCollectionBtn").addEventListener("click", () => showView("home"));
    $("backFromCustomBtn").addEventListener("click", () => showView("home"));
    $("backFromConfusingBtn").addEventListener("click", () => showView("home"));
    $("backToLevelBtn").addEventListener("click", () => {
      if (currentLevelId) openLevel(currentLevelId);
      else showView("home");
    });

    $("bottomNav").addEventListener("click", (e) => {
      const btn = e.target.closest("button[data-nav]");
      if (!btn) return;
      const nav = btn.getAttribute("data-nav");
      if (nav === "home") showView("home");
      else if (nav === "levels") {
        showView("home");
        const sec = $("levelsSection");
        if (sec) sec.scrollIntoView({ behavior: state.perf === "lite" ? "auto" : "smooth" });
      } else if (nav === "bookmarks") openCollection("bookmarks");
      else if (nav === "audio") { renderVoiceDropdown(); $("audioModal").hidden = false; }
    });

    // Modals open/close
    $("openAudioBtn").addEventListener("click", () => { renderVoiceDropdown(); $("audioModal").hidden = false; });
    $("closeAudioModalBtn").addEventListener("click", () => { $("audioModal").hidden = true; });
    $("openSettingsBtn").addEventListener("click", () => { syncSettingsUI(); renderShareCard(); $("settingsModal").hidden = false; });
    $("closeSettingsModalBtn").addEventListener("click", () => { $("settingsModal").hidden = true; });
    $("openSyncBtn").addEventListener("click", () => { updateSyncStatusUI(); $("syncModal").hidden = false; });
    $("closeSyncModalBtn").addEventListener("click", () => { $("syncModal").hidden = true; });
    $("openCmdBtn").addEventListener("click", () => { $("cmdPaletteModal").hidden = false; renderCommandPalette(""); $("cmdInput").focus(); });
    $("closeCmdModalBtn").addEventListener("click", () => { $("cmdPaletteModal").hidden = true; });
    $("openActivityLogBtn").addEventListener("click", () => {
      const list = $("activityLogList");
      list.replaceChildren();
      if (!state.activityLog.length) {
        list.appendChild(el("div", { class: "muted small", text: state.lang === "ar" ? "لا يوجد نشاط مسجل بعد." : "No activity yet." }));
      } else {
        state.activityLog.forEach((item) => {
          list.appendChild(el("div", { class: "log-item" }, [
            el("span", { text: item.text }),
            el("span", { class: "muted small", dir: "ltr", text: item.ts })
          ]));
        });
      }
      $("activityLogModal").hidden = false;
    });
    $("closeActivityLogBtn").addEventListener("click", () => { $("activityLogModal").hidden = true; });
    $("clearActivityLogBtn").addEventListener("click", () => {
      state.activityLog = [];
      saveState();
      $("activityLogList").replaceChildren(el("div", { class: "muted small", text: state.lang === "ar" ? "تم مسح السجل." : "Log cleared." }));
    });

    // Click outside overlay to close
    document.querySelectorAll(".overlay").forEach((ov) => {
      ov.addEventListener("click", (e) => {
        if (e.target === ov) ov.hidden = true;
      });
    });

    // WOTD
    $("wotdSpeakBtn").addEventListener("click", () => { const w = wordMap[state.wotdId]; if (w) speakText(w.en); });
    $("wotdTurtleBtn").addEventListener("click", () => { const w = wordMap[state.wotdId]; if (w) speakText(w.en, { rate: 0.6 }); });
    $("wotdSpeakExBtn").addEventListener("click", () => { const w = wordMap[state.wotdId]; if (w && w.example) speakText(w.example); });
    $("wotdBookmarkBtn").addEventListener("click", () => { if (state.wotdId) { toggleBookmark(state.wotdId); renderWotd(false); } });
    $("wotdRefreshBtn").addEventListener("click", () => renderWotd(true));

    // Resume & Collections
    $("continueBtn").addEventListener("click", () => {
      if (state.lastLesson) openLesson(state.lastLesson.levelId, state.lastLesson.lessonId);
    });
    $("reviewQueueBtn").addEventListener("click", () => openCollection("srs"));
    $("quickMinuteBtn").addEventListener("click", () => {
      const pool = shuffleArr(allWordsFlat).slice(0, 3);
      startGame("homeGameArena", pool, "quiz", 3);
    });
    $("bookmarksHomeBtn").addEventListener("click", () => openCollection("bookmarks"));
    $("mistakesHomeBtn").addEventListener("click", () => openCollection("mistakes"));
    $("confusingHomeBtn").addEventListener("click", () => openConfusingWords());
    $("customWordsHomeBtn").addEventListener("click", () => openCustomWords());

    // Daily 5 practice
    $("dailyFivePracticeBtn").addEventListener("click", () => {
      const words = state.dailyFiveIds.map((id) => wordMap[id]).filter(Boolean);
      startGame("homeGameArena", words, "quiz", 5);
    });

    // Global Search
    const runGlobalSearch = () => {
      const q = ($("globalSearchInput").value || "").trim().toLowerCase();
      $("clearSearchBtn").hidden = !q;
      const box = $("globalSearchResults");
      box.replaceChildren();
      if (!q) return;
      const matches = allWordsFlat.filter((w) => {
        const hay = (w.en + " " + w.ar + " " + (w.tags || []).join(" ")).toLowerCase();
        return hay.includes(q);
      }).slice(0, 20);

      if (!matches.length) {
        box.appendChild(el("div", { class: "muted small", text: state.lang === "ar" ? "لا توجد نتائج مطابقة." : "No matching results." }));
        return;
      }
      matches.forEach((w) => {
        box.appendChild(el("div", {
          class: "search-item",
          onClick: () => speakText(w.en)
        }, [
          el("div", {}, [
            el("strong", { dir: "ltr", text: w.en }),
            el("div", { class: "muted small", text: w.ar || "" })
          ]),
          el("span", { class: "level-pill", dir: "ltr", text: (w.levelId || "").toUpperCase() })
        ]));
      });
    };
    $("globalSearchInput").addEventListener("input", runGlobalSearch);
    $("clearSearchBtn").addEventListener("click", () => { $("globalSearchInput").value = ""; runGlobalSearch(); });

    // Home Quick Games
    const homeGame = (mode, count) => {
      const pool = getGamePool(allWordsFlat, $("homeGameFilter").value);
      startGame("homeGameArena", pool, mode, count);
    };
    $("quickQuizHomeBtn").addEventListener("click", () => homeGame("quiz", 5));
    $("quickReverseHomeBtn").addEventListener("click", () => homeGame("reverse", 5));
    $("quickAudioQuizHomeBtn").addEventListener("click", () => homeGame("audio", 5));
    $("quickFillHomeBtn").addEventListener("click", () => homeGame("fill", 5));
    $("quickMatchHomeBtn").addEventListener("click", () => homeGame("match", 4));
    $("quickSpellHomeBtn").addEventListener("click", () => homeGame("spell", 5));
    $("quickSpeedHomeBtn").addEventListener("click", () => homeGame("speed", 5));

    // Collection toolbar
    $("collectionCompactBtn").addEventListener("click", () => { currentCollectionCompact = !currentCollectionCompact; renderCollectionWords(); });
    $("collectionShuffleBtn").addEventListener("click", () => { currentCollectionWords = shuffleArr(currentCollectionWords); renderCollectionWords(); });
    $("collectionListenBtn").addEventListener("click", () => {
      prepareListenDeck(currentCollectionWords);
      startOrToggleListening();
    });
    $("collectionCardsBtn").addEventListener("click", () => {
      if (!currentCollectionWords.length) return;
      currentLevelId = null;
      currentLessonId = null;
      currentLessonWords = [...currentCollectionWords];
      $("lessonViewTitle").textContent = $("collectionTitle").textContent;
      $("lessonViewSubtitle").textContent = currentLessonWords.length + (state.lang === "ar" ? " كلمة" : " words");
      setLessonTab("flashcards");
      showView("lesson", true);
    });
    $("collectionAnkiBtn").addEventListener("click", () => exportAnkiCsv("vocabulary-" + (currentCollectionType || "list") + ".csv", currentCollectionWords));
    $("collectionPrintBtn").addEventListener("click", () => window.print());
    $("collectionClearMistakesBtn").addEventListener("click", () => {
      state.mistakes = {};
      saveState();
      if (window.VocabStudyEngine && typeof window.VocabStudyEngine.clearWordStats === "function") {
        window.VocabStudyEngine.clearWordStats(null, true);
      }
      openCollection("mistakes");
      renderAnalytics();
    });

    // Custom words
    $("cwAddBtn").addEventListener("click", () => {
      const en = ($("cwEnInput").value || "").trim();
      const ar = ($("cwArInput").value || "").trim();
      const msg = $("cwMsg");
      if (!en || !ar) {
        msg.className = "status-msg error";
        msg.textContent = state.lang === "ar" ? "أدخل الكلمة والمعنى العربي" : "Enter both English word and Arabic meaning";
        return;
      }
      const tags = ($("cwTagInput").value || "").trim().split(/[\s,]+/).filter(Boolean);
      const item = {
        id: "cw_" + Date.now() + "_" + slugify(en),
        en,
        ar,
        pos: $("cwPosInput").value,
        phonetic: ($("cwPhoneticInput").value || "").trim(),
        example: ($("cwExampleInput").value || "").trim(),
        exampleAr: ($("cwExampleArInput").value || "").trim(),
        tags,
        levelId: "custom",
        lessonId: "custom"
      };
      state.customWords.unshift(item);
      saveState();
      rebuildWordIndex();
      renderCustomWordsList();
      renderStats();
      ["cwEnInput", "cwArInput", "cwTagInput", "cwPhoneticInput", "cwExampleInput", "cwExampleArInput"].forEach((id) => { $(id).value = ""; });
      $("cwPosInput").value = "";
      msg.className = "status-msg ok";
      msg.textContent = state.lang === "ar" ? "تمت إضافة الكلمة" : "Word added";
    });

    // Lesson Study View
    document.querySelectorAll("#lessonView .lesson-tab").forEach((btn) => {
      btn.addEventListener("click", () => setLessonTab(btn.getAttribute("data-tab")));
    });
    $("timerToggleBtn").addEventListener("click", toggleStudyTimer);
    $("timerPomodoroBtn").addEventListener("click", () => {
      if (studyTimerId) clearInterval(studyTimerId);
      studyTimerPomodoro = true;
      studyTimerRunning = false;
      studyTimerSec = 25 * 60;
      $("studyTimerDisplay").textContent = "25:00";
      toggleStudyTimer();
    });
    $("focusModeBtn").addEventListener("click", () => {
      document.body.classList.add("focus-mode");
      $("exitFocusBtn").hidden = false;
    });
    $("exitFocusBtn").addEventListener("click", () => {
      document.body.classList.remove("focus-mode");
      $("exitFocusBtn").hidden = true;
    });
    $("resetLessonBtn").addEventListener("click", () => {
      if (!currentLevelId || !currentLessonId) return;
      delete state.completedLessons[getLessonKey(currentLevelId, currentLessonId)];
      currentLessonWords.forEach((w) => { delete state.ratings[w.id]; delete state.srs[w.id]; });
      saveState();
      if (window.VocabStudyEngine && typeof window.VocabStudyEngine.clearWordStats === "function") {
        window.VocabStudyEngine.clearWordStats(currentLessonWords.map((w) => w.id), false);
      }
      updateLessonStrengthBadge();
      renderLessonWords();
      renderStats();
      renderLevelsGrid();
      showToast(state.lang === "ar" ? "تم تصفير الدرس" : "Lesson reset");
    });
    $("completeLessonBtn").addEventListener("click", () => {
      if (!currentLevelId || !currentLessonId) return;
      state.completedLessons[getLessonKey(currentLevelId, currentLessonId)] = true;
      currentLessonWords.forEach((w) => { if (!state.ratings[w.id]) state.ratings[w.id] = "green"; });
      bumpDailyActivity(currentLessonWords.length || 1);
      logActivity((state.lang === "ar" ? "إتمام الدرس: " : "Completed lesson: ") + $("lessonViewTitle").textContent);
      saveState();
      updateLessonStrengthBadge();
      renderLessonWords();
      renderStats();
      renderLevelsGrid();
      renderShareCard();
      launchConfetti();
      showToast(state.lang === "ar" ? "تم إتمام الدرس بنجاح" : "Lesson completed");
    });

    // Lesson word filters
    $("wordFilterPills").addEventListener("click", (e) => {
      const btn = e.target.closest("button[data-filter]");
      if (!btn) return;
      currentWordFilter = btn.getAttribute("data-filter");
      $("wordFilterPills").querySelectorAll(".filter-pill").forEach((b) => b.classList.remove("is-active"));
      btn.classList.add("is-active");
      renderLessonWords();
    });
    $("lessonWordsSearch").addEventListener("input", renderLessonWords);
    $("lessonTagFilter").addEventListener("change", () => { currentTagFilter = $("lessonTagFilter").value; renderLessonWords(); });
    $("peekToggleBtn").addEventListener("click", () => { isPeekMode = !isPeekMode; renderLessonWords(); });
    $("compactToggleBtn").addEventListener("click", () => { isCompactMode = !isCompactMode; renderLessonWords(); });
    $("exportLessonAnkiBtn").addEventListener("click", () => exportAnkiCsv("lesson-" + (currentLessonId || "words") + ".csv", currentLessonWords));
    $("printLessonBtn").addEventListener("click", () => window.print());
    $("startListenBtn").addEventListener("click", () => {
      setLessonTab("listen");
      prepareListenDeck(getFilteredListenWords(currentLessonWords));
      startOrToggleListening();
    });

    // Flashcards
    $("flashcardEl").addEventListener("click", (e) => {
      if (e.target.closest("button")) return;
      fcFlipped = !fcFlipped;
      $("flashcardEl").classList.toggle("is-flipped", fcFlipped);
    });
    $("fcFlipBtn").addEventListener("click", () => { fcFlipped = !fcFlipped; $("flashcardEl").classList.toggle("is-flipped", fcFlipped); });
    $("fcPrevBtn").addEventListener("click", () => { fcIndex--; fcFlipped = false; renderFlashcard(); });
    $("fcNextBtn").addEventListener("click", () => { fcIndex++; fcFlipped = false; renderFlashcard(); });
    $("fcShuffleBtn").addEventListener("click", () => { fcDeck = shuffleArr(fcDeck); fcIndex = 0; fcFlipped = false; renderFlashcard(); });
    $("fcSpeakBtn").addEventListener("click", (e) => { e.stopPropagation(); if (fcDeck[fcIndex]) speakText(fcDeck[fcIndex].en); });
    $("fcTurtleBtn").addEventListener("click", (e) => { e.stopPropagation(); if (fcDeck[fcIndex]) speakText(fcDeck[fcIndex].en, { rate: 0.6 }); });
    $("fcSpeakExBtn").addEventListener("click", (e) => { e.stopPropagation(); if (fcDeck[fcIndex] && fcDeck[fcIndex].example) speakText(fcDeck[fcIndex].example); });
    $("fcBookmarkBtn").addEventListener("click", (e) => { e.stopPropagation(); if (fcDeck[fcIndex]) { toggleBookmark(fcDeck[fcIndex].id); renderFlashcard(); } });
    const fcRate = (col) => {
      if (!fcDeck[fcIndex]) return;
      rateWord(fcDeck[fcIndex].id, col);
      updateLessonStrengthBadge();
      fcIndex++;
      fcFlipped = false;
      renderFlashcard();
    };
    $("fcRateRedBtn").addEventListener("click", () => fcRate("red"));
    $("fcRateYellowBtn").addEventListener("click", () => fcRate("yellow"));
    $("fcRateGreenBtn").addEventListener("click", () => fcRate("green"));

    // Listen tab & mini player
    $("listenPlayPauseBtn").addEventListener("click", startOrToggleListening);
    $("miniToggleBtn").addEventListener("click", startOrToggleListening);
    $("listenStopBtn").addEventListener("click", stopListening);
    $("miniStopBtn").addEventListener("click", stopListening);
    const stepListen = (delta) => {
      if (!listenDeck.length) return;
      listenIndex = (listenIndex + delta + listenDeck.length) % listenDeck.length;
      if (listenPlaying && !listenPaused) {
        listenRunToken++;
        clearListenTimers();
        if ("speechSynthesis" in window) window.speechSynthesis.cancel();
        runListenStep(listenRunToken);
      } else {
        renderListenStage();
      }
    };
    $("listenPrevBtn").addEventListener("click", () => stepListen(-1));
    $("miniPrevBtn").addEventListener("click", () => stepListen(-1));
    $("listenNextBtn").addEventListener("click", () => stepListen(1));
    $("miniNextBtn").addEventListener("click", () => stepListen(1));
    $("listenTurtleBtn").addEventListener("click", () => { if (listenDeck[listenIndex]) speakText(listenDeck[listenIndex].en, { rate: 0.6 }); });
    $("listenShuffleBtn").addEventListener("click", () => { listenDeck = shuffleArr(listenDeck); listenIndex = 0; renderListenStage(); });
    $("listenShowMeaningCheck").addEventListener("change", () => { state.audio.showMeaning = $("listenShowMeaningCheck").checked; saveState(); renderListenStage(); });
    $("listenOnlyUnlearnedCheck").addEventListener("change", () => {
      state.audio.onlyUnlearned = $("listenOnlyUnlearnedCheck").checked;
      saveState();
      prepareListenDeck(getFilteredListenWords(currentLessonWords));
    });

    // Audio controls sync (modal + listen tab)
    const updateAudio = (patch) => {
      Object.assign(state.audio, patch);
      saveState();
      syncSettingsUI();
      refreshVoices();
      renderListenStage();
      if (patch && "rate" in patch && window.VocabUI && typeof window.VocabUI.syncSpeedUi === "function") {
        window.VocabUI.syncSpeedUi();
      }
    };
    $("audioAccentSelect").addEventListener("change", () => updateAudio({ accent: $("audioAccentSelect").value }));
    $("listenAccentSelect").addEventListener("change", () => updateAudio({ accent: $("listenAccentSelect").value }));
    $("rateSlider").addEventListener("input", () => updateAudio({ rate: Number($("rateSlider").value) }));
    $("listenRateSlider").addEventListener("input", () => updateAudio({ rate: Number($("listenRateSlider").value) }));
    $("intervalSlider").addEventListener("input", () => updateAudio({ interval: Number($("intervalSlider").value) }));
    $("listenIntervalSlider").addEventListener("input", () => updateAudio({ interval: Number($("listenIntervalSlider").value) }));
    $("pitchSlider").addEventListener("input", () => updateAudio({ pitch: Number($("pitchSlider").value) }));
    $("volumeSlider").addEventListener("input", () => updateAudio({ volume: Number($("volumeSlider").value) }));
    $("listenVolSlider").addEventListener("input", () => updateAudio({ volume: Number($("listenVolSlider").value) }));
    $("repeatSelect").addEventListener("change", () => updateAudio({ repeat: Number($("repeatSelect").value) }));
    $("listenRepeatSelect").addEventListener("change", () => updateAudio({ repeat: Number($("listenRepeatSelect").value) }));
    $("audioSeqSelect").addEventListener("change", () => updateAudio({ seq: $("audioSeqSelect").value }));
    $("listenSeqSelect").addEventListener("change", () => updateAudio({ seq: $("listenSeqSelect").value }));
    $("listenSleepSelect").addEventListener("change", () => { listenSleepEnd = 0; updateAudio({ sleep: Number($("listenSleepSelect").value) }); });
    $("autoplayCheck").addEventListener("change", () => updateAudio({ autoplay: $("autoplayCheck").checked }));
    $("testVoiceBtn").addEventListener("click", () => speakText("Hello, welcome to vocabulary practice."));
    $("resetVoiceBtn").addEventListener("click", () => updateAudio({ accent: "ALL", voiceURI: "", rate: 1, interval: 2, pitch: 1, volume: 1, repeat: 1, seq: "word", autoplay: true }));

    // Custom voice dropdown
    $("voiceTrigger").addEventListener("click", () => {
      const m = $("voiceMenu");
      const open = m.hidden;
      m.hidden = !open;
      $("voiceTrigger").setAttribute("aria-expanded", String(open));
    });
    document.addEventListener("click", (e) => {
      if (!e.target.closest("#voiceDropdown")) {
        $("voiceMenu").hidden = true;
        $("voiceTrigger").setAttribute("aria-expanded", "false");
      }
    });

    // Practice tab games
    const pracGame = (mode, count) => {
      const pool = getGamePool(currentLessonWords, $("practiceFilterSelect").value);
      startGame("gameArena", pool, mode, count);
    };
    $("practiceQuiz5Btn").addEventListener("click", () => pracGame("quiz", 5));
    $("practiceQuiz10Btn").addEventListener("click", () => pracGame("quiz", 10));
    $("practiceReverseBtn").addEventListener("click", () => pracGame("reverse", 5));
    $("practiceAudioQuizBtn").addEventListener("click", () => pracGame("audio", 5));
    $("practiceFillBtn").addEventListener("click", () => pracGame("fill", 5));
    $("practiceMatchBtn").addEventListener("click", () => pracGame("match", 4));
    $("practiceSpellBtn").addEventListener("click", () => pracGame("spell", 5));
    $("practiceSpeedBtn").addEventListener("click", () => pracGame("speed", 5));

    // Settings modal
    $("perfModeSelect").addEventListener("change", () => { state.perf = $("perfModeSelect").value; saveState(); applyThemeAndColors(); });
    $("dailyGoalSelect").addEventListener("change", () => { state.dailyGoal = Number($("dailyGoalSelect").value) || 20; saveState(); renderStats(); renderShareCard(); });
    $("fontSizeSelect").addEventListener("change", () => { state.fontSize = $("fontSizeSelect").value; saveState(); applyThemeAndColors(); });

    ["primary", "secondary"].forEach((kind) => {
      $(kind + "Picker").addEventListener("input", () => setCustomColor(kind, $(kind + "Picker").value));
      $(kind + "HexInput").addEventListener("change", () => setCustomColor(kind, $(kind + "HexInput").value));
      [kind + "RInput", kind + "GInput", kind + "BInput"].forEach((id) => {
        $(id).addEventListener("input", () => {
          const hex = rgbToHex($(kind + "RInput").value, $(kind + "GInput").value, $(kind + "BInput").value);
          setCustomColor(kind, hex);
        });
      });
    });
    $("resetColorsBtn").addEventListener("click", () => {
      state.colorsCustom = false;
      state.colors = { ...DEFAULT_COLORS_DARK };
      saveState();
      applyThemeAndColors();
      renderShareCard();
    });

    const visBindings = [
      ["visPhoneticCheck", "phonetic"],
      ["visExampleCheck", "example"],
      ["visExampleArCheck", "exampleAr"],
      ["visPosCheck", "pos"],
      ["visRootCheck", "root"],
      ["visMnemonicCheck", "mnemonic"]
    ];
    visBindings.forEach(([id, key]) => {
      $(id).addEventListener("change", () => { state.vis[key] = $(id).checked; saveState(); renderLessonWords(); renderFlashcard(); });
    });

    $("saveReminderBtn").addEventListener("click", () => {
      state.reminder.enabled = $("reminderEnableCheck").checked;
      state.reminder.time = $("reminderTimeInput").value || "20:00";
      saveState();
      showToast(state.lang === "ar" ? "تم حفظ التذكير" : "Reminder saved");
    });

    // Share card actions
    $("downloadShareBtn").addEventListener("click", () => {
      renderShareCard();
      const canvas = $("shareCanvas");
      canvas.toBlob((blob) => {
        if (!blob) return;
        const url = URL.createObjectURL(blob);
        const a = el("a", { href: url, download: "vocabulary-progress.png" });
        document.body.appendChild(a);
        a.click();
        a.remove();
        setTimeout(() => URL.revokeObjectURL(url), 1000);
      });
    });
    $("nativeShareBtn").addEventListener("click", () => {
      renderShareCard();
      const canvas = $("shareCanvas");
      canvas.toBlob(async (blob) => {
        if (!blob) return;
        const file = new File([blob], "vocabulary-progress.png", { type: "image/png" });
        if (navigator.canShare && navigator.canShare({ files: [file] })) {
          try { await navigator.share({ title: "vocabulary", files: [file] }); } catch {}
        } else {
          showToast(state.lang === "ar" ? "استخدم زر تحميل PNG" : "Use Download PNG button");
        }
      });
    });

    // Sync Modal
    $("saveProfileBtn").addEventListener("click", () => {
      state.profile.displayName = ($("profileDisplayName").value || "Learner").trim();
      state.profile.avatarLetter = ($("profileAvatarLetter").value || state.profile.displayName.slice(0, 1) || "U").trim().slice(0, 2);
      saveState();
      $("headerAvatarText").textContent = state.profile.avatarLetter.toUpperCase();
      renderShareCard();
      $("profileMsg").className = "status-msg ok";
      $("profileMsg").textContent = state.lang === "ar" ? "تم حفظ الاسم والرمز" : "Profile saved";
    });
    $("signInUsernameBtn").addEventListener("click", () => handleAccountAuth($("usernameInput").value, $("passwordInput").value, false, $("modalAuthMsg")));
    $("signUpUsernameBtn").addEventListener("click", () => handleAccountAuth($("usernameInput").value, $("passwordInput").value, true, $("modalAuthMsg")));
    $("signOutBtn").addEventListener("click", async () => {
      const sync = getSyncAdapter();
      cleanupSessionRuntime();
      if (sync && typeof sync.signOut === "function") {
        try { await sync.signOut("manual"); } catch {}
      }
      saveSession(null);
      enterAuthScreen();
    });
    $("googleSignInBtn").addEventListener("click", handleGoogleAuth);
    $("magicLinkBtn").addEventListener("click", () => handleMagicLink($("magicEmail").value, $("magicMsg")));
    $("checkSyncCodeBtn").addEventListener("click", async () => {
      const msgEl = $("syncCodeMsg");
      const code = ($("syncCodeInput").value || "").trim();
      if (!code) {
        if (msgEl) { msgEl.className = "status-msg error"; msgEl.textContent = state.lang === "ar" ? "أدخل رمز مزامنة أولاً" : "Enter a sync code first"; }
        return;
      }
      const sync = getSyncAdapter();
      if (!sync || typeof sync.checkSyncCode !== "function") {
        if (msgEl) { msgEl.className = "status-msg error"; msgEl.textContent = state.lang === "ar" ? "خدمة المزامنة غير متاحة حالياً." : "Sync service unavailable."; }
        return;
      }
      try {
        const res = await sync.checkSyncCode(code);
        if (res && res.error) {
          if (msgEl) { msgEl.className = "status-msg error"; msgEl.textContent = res.error.message || String(res.error); }
          return;
        }
        if (msgEl) {
          msgEl.className = "status-msg ok";
          msgEl.textContent = res && res.exists
            ? (state.lang === "ar" ? "الرمز موجود في السحابة." : "Code exists in the cloud.")
            : (state.lang === "ar" ? "الرمز متاح وجاهز للحفظ." : "Code is available to save.");
        }
      } catch (err) {
        if (msgEl) { msgEl.className = "status-msg error"; msgEl.textContent = (err && err.message) || (state.lang === "ar" ? "فشل فحص الرمز." : "Failed to check code."); }
      }
    });
    $("useSyncCodeBtn").addEventListener("click", async () => {
      const msgEl = $("syncCodeMsg");
      const code = ($("syncCodeInput").value || "").trim();
      if (!code) {
        if (msgEl) { msgEl.className = "status-msg error"; msgEl.textContent = state.lang === "ar" ? "أدخل رمز مزامنة أولاً" : "Enter a sync code first"; }
        return;
      }
      const sync = getSyncAdapter();
      if (!sync || typeof sync.saveSyncCode !== "function") {
        if (msgEl) { msgEl.className = "status-msg error"; msgEl.textContent = state.lang === "ar" ? "خدمة المزامنة غير متاحة حالياً." : "Sync service unavailable."; }
        return;
      }
      try {
        if (typeof sync.checkSyncCode === "function") {
          const chk = await sync.checkSyncCode(code);
          if (chk && chk.error) {
            if (msgEl) { msgEl.className = "status-msg error"; msgEl.textContent = chk.error.message || String(chk.error); }
            return;
          }
          if (chk && chk.exists && state.syncCode !== code && typeof sync.loadSyncCode === "function") {
            const wantRestore = confirm(state.lang === "ar"
              ? "يوجد حفظ سحابي لهذا الرمز. هل تريد استعادة البيانات بدلاً من استبدالها؟"
              : "Saved cloud data exists for this code. Restore it instead of overwriting?");
            if (wantRestore) {
              const loaded = await sync.loadSyncCode(code);
              if (loaded && loaded.error) {
                if (msgEl) { msgEl.className = "status-msg error"; msgEl.textContent = loaded.error.message || String(loaded.error); }
                return;
              }
              if (loaded && loaded.data) {
                state = mergeRestoredState(loaded.data);
                state.syncCode = code;
                saveState();
                rebuildWordIndex();
                renderAll();
                if (msgEl) { msgEl.className = "status-msg ok"; msgEl.textContent = state.lang === "ar" ? "تمت استعادة البيانات من السحابة." : "Data restored from cloud."; }
                return;
              }
            }
          }
        }
        const saved = await sync.saveSyncCode(code, state);
        if (saved && saved.error) {
          if (msgEl) { msgEl.className = "status-msg error"; msgEl.textContent = saved.error.message || String(saved.error); }
          return;
        }
        state.syncCode = code;
        saveState();
        if (msgEl) { msgEl.className = "status-msg ok"; msgEl.textContent = state.lang === "ar" ? "تم حفظ ومزامنة البيانات." : "Data saved and synced."; }
      } catch (err) {
        if (msgEl) { msgEl.className = "status-msg error"; msgEl.textContent = (err && err.message) || (state.lang === "ar" ? "فشلت المزامنة." : "Sync failed."); }
      }
    });
    $("exportJsonBtn").addEventListener("click", () => downloadFile("vocabulary-backup-" + todayStr(0) + ".json", JSON.stringify(state, null, 2), "application/json"));
    $("importJsonBtn").addEventListener("click", () => $("importJsonInput").click());
    $("importJsonInput").addEventListener("change", (e) => {
      const file = e.target.files && e.target.files[0];
      if (!file) return;
      const reader = new FileReader();
      reader.onload = () => {
        try {
          const parsed = JSON.parse(String(reader.result));
          state = mergeRestoredState(parsed);
          saveState();
          rebuildWordIndex();
          renderAll();
          $("backupMsg").className = "status-msg ok";
          $("backupMsg").textContent = state.lang === "ar" ? "تم استيراد النسخة الاحتياطية" : "Backup imported";
        } catch {
          $("backupMsg").className = "status-msg error";
          $("backupMsg").textContent = state.lang === "ar" ? "ملف JSON غير صالح" : "Invalid JSON file";
        } finally {
          e.target.value = "";
        }
      };
      reader.readAsText(file);
    });
    $("exportAllAnkiBtn").addEventListener("click", () => {
      const bm = Object.keys(state.bookmarks).map((id) => wordMap[id]).filter(Boolean);
      exportAnkiCsv("vocabulary-bookmarks.csv", bm);
    });

    // Command palette input
    $("cmdInput").addEventListener("input", () => renderCommandPalette($("cmdInput").value));

    // Global Keyboard Shortcuts
    document.addEventListener("keydown", (e) => {
      const tag = (e.target && e.target.tagName || "").toLowerCase();
      const inInput = tag === "input" || tag === "textarea" || tag === "select";

      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        if (!$("appShell").hidden) {
          $("cmdPaletteModal").hidden = false;
          renderCommandPalette("");
          $("cmdInput").focus();
        }
        return;
      }
      if (e.key === "Escape") {
        document.querySelectorAll(".overlay").forEach((ov) => { ov.hidden = true; });
        if (document.body.classList.contains("focus-mode")) {
          document.body.classList.remove("focus-mode");
          $("exitFocusBtn").hidden = true;
        }
        return;
      }
      if (inInput || currentView !== "lesson" || $("tabFlashcards").hidden) return;
      if (e.key === " ") {
        e.preventDefault();
        if (fcDeck[fcIndex]) speakText(fcDeck[fcIndex].en);
      } else if (e.key === "Enter") {
        e.preventDefault();
        fcFlipped = !fcFlipped;
        $("flashcardEl").classList.toggle("is-flipped", fcFlipped);
      } else if (e.key === "ArrowRight") {
        fcIndex += state.lang === "ar" ? -1 : 1;
        fcFlipped = false;
        renderFlashcard();
      } else if (e.key === "ArrowLeft") {
        fcIndex += state.lang === "ar" ? 1 : -1;
        fcFlipped = false;
        renderFlashcard();
      }
    });

    window.addEventListener("hashchange", routeFromHash);
  }

  /* Init */
  async function init() {
    applyI18n();
    applyThemeAndColors();
    bindEvents();
    startReminderMonitor();
    if ("speechSynthesis" in window) {
      refreshVoices();
      if (typeof window.speechSynthesis.addEventListener === "function") {
        window.speechSynthesis.addEventListener("voiceschanged", refreshVoices);
      } else {
        window.speechSynthesis.onvoiceschanged = refreshVoices;
      }
    }
    if ("serviceWorker" in navigator) {
      navigator.serviceWorker.register("sw.js").catch(() => {});
    }

    if (!session) {
      const sync = getSyncAdapter();
      if (sync && typeof sync.getSession === "function") {
        try {
          const sbSess = await sync.getSession();
          if (sbSess && sbSess.user) {
            saveSession({
              mode: "account",
              user: sbSess.user.email || sbSess.user.id || "account",
              email: sbSess.user.email || "",
              expiresAt: Date.now() + SESSION_DURATION_MS
            });
            if (typeof sync.markSessionStart === "function") sync.markSessionStart();
            if (location.hash && (location.hash.includes("access_token=") || location.hash.includes("refresh_token="))) {
              history.replaceState(null, "", "#home");
            }
          }
        } catch {}
      }
    }

    if (session) {
      enterAppShell();
    } else {
      enterAuthScreen();
    }
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", () => { init().catch(() => {}); });
  } else {
    init().catch(() => {});
  }
})();
