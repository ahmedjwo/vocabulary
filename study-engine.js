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
  var TWO_HOURS_MS = 2 * 60 * 60 * 1000;
  var selectedByLesson = {};
  var session = null;
  var smartTimer = null;
  var smartStop = false;
  var mp3Cache = { enabled: false, files: {} };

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

  function speakNow(text, rate, langOverride) {
    var clean = String(text || "").trim();
    if (!clean) return Promise.resolve();
    if (langOverride) {
      return new Promise(function (resolve) {
        if (!("speechSynthesis" in window)) { resolve(); return; }
        try {
          window.speechSynthesis.cancel();
          var u = new SpeechSynthesisUtterance(clean);
          u.lang = langOverride;
          u.rate = rate || 0.95;
          u.pitch = 1.0;
          u.onend = function () { resolve(); };
          u.onerror = function () { resolve(); };
          window.speechSynthesis.speak(u);
        } catch (e) { resolve(); }
      });
    }
    if (window.VocabB2 && window.VocabB2.speak) {
      return window.VocabB2.speak(clean, { rate: rate || 1.0 });
    }
    return new Promise(function (resolve) {
      if (!("speechSynthesis" in window)) { resolve(); return; }
      try {
        window.speechSynthesis.cancel();
        var u2 = new SpeechSynthesisUtterance(clean);
        u2.lang = "en-US";
        u2.rate = rate || 1.0;
        u2.pitch = 1.0;
        u2.onend = function () { resolve(); };
        u2.onerror = function () { resolve(); };
        window.speechSynthesis.speak(u2);
      } catch (e) { resolve(); }
    });
  }

  function stopAll() {
    Q.cleanup();
    smartStop = true;
    if (smartTimer) { clearTimeout(smartTimer); smartTimer = null; }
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
        new Audio("./audio/" + rel).play().catch(function () {});
        return true;
      } catch (e) { return false; }
    };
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
    head.appendChild(el("h2", { class: "b2-title" }, titleText));
    var closeBtn = el("button", { type: "button", class: "secondary icon-only", "aria-label": t("إغلاق", "Close") });
    closeBtn.appendChild(icon("close", 18));
    head.appendChild(closeBtn);
    var body = el("div", { class: "b2-body" });
    sheet.appendChild(head);
    sheet.appendChild(body);
    overlay.appendChild(sheet);
    document.body.appendChild(overlay);
    document.body.classList.add("b2-modal-open");

    function close() {
      stopAll();
      document.removeEventListener("keydown", onEsc);
      overlay.remove();
      if (!document.querySelector(".b2-overlay")) document.body.classList.remove("b2-modal-open");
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

  /* 1) مدير الـ 40 طريقة + القوالب الجاهزة */
  function openMethodsManager() {
    var prefs = loadPrefs();
    var activeSkill = "reading";
    var modal = createModal("b2MethodsModal", t("إدارة طرق الأسئلة (40 طريقة)", "Manage 40 Question Methods"));
    var muteBanner = el("div", { class: "b2-mute-banner", hidden: "hidden" });
    var presetWrap = el("div", { class: "b2-presets" });
    presetWrap.appendChild(el("div", { class: "b2-subhead" }, t("قوالب جاهزة:", "Quick Presets:")));
    var presetRow = el("div", { class: "b2-preset-row" });
    presetWrap.appendChild(presetRow);
    var tabsRow = el("div", { class: "b2-tabs" });
    var countNote = el("div", { class: "b2-count-note" });
    var listWrap = el("div", { class: "b2-method-list" });

    function refreshMute() {
      while (muteBanner.firstChild) muteBanner.removeChild(muteBanner.firstChild);
      var muted = [];
      if (isMuted(prefs, "listening")) muted.push(t("الاستماع", "Listening"));
      if (isMuted(prefs, "speaking")) muted.push(t("التحدث", "Speaking"));
      if (muted.length === 0) { muteBanner.hidden = true; return; }
      muteBanner.hidden = false;
      muteBanner.appendChild(el("span", null, t("تم تأجيل: ", "Temporarily skipped: ") + muted.join(" / ") + t(" (ساعتان).", " (2 hours).")));
      var resume = el("button", { type: "button", class: "secondary b2-mini-btn" }, t("إلغاء التأجيل", "Resume Now"));
      resume.addEventListener("click", function () {
        prefs.muteUntil.listening = 0;
        prefs.muteUntil.speaking = 0;
        savePrefs(prefs);
        refreshMute();
      });
      muteBanner.appendChild(resume);
    }

    function updateCount() {
      var on = METHODS.filter(function (m) { return Boolean(prefs.enabled[m.id]); }).length;
      countNote.textContent = t("المفعّل حالياً: ", "Enabled: ") + on + " / 40";
    }

    function renderList() {
      while (listWrap.firstChild) listWrap.removeChild(listWrap.firstChild);
      METHODS.filter(function (m) { return m.skill === activeSkill; }).forEach(function (m, idx) {
        var card = el("div", { class: "b2-method-card" + (prefs.enabled[m.id] ? " is-on" : "") });
        var top = el("div", { class: "b2-method-top" });
        var info = el("div", { class: "b2-method-info" });
        info.appendChild(el("span", { class: "b2-method-num" }, String(idx + 1)));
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
          if (cur && totalOn <= 1) return;
          prefs.enabled[m.id] = !cur;
          savePrefs(prefs);
          tog.classList.toggle("is-on", prefs.enabled[m.id]);
          tog.setAttribute("aria-pressed", prefs.enabled[m.id] ? "true" : "false");
          tog.textContent = prefs.enabled[m.id] ? t("مفعّل", "On") : t("موقف", "Off");
          card.classList.toggle("is-on", prefs.enabled[m.id]);
          updateCount();
        });

        acts.appendChild(help);
        acts.appendChild(tog);
        top.appendChild(info);
        top.appendChild(acts);
        card.appendChild(top);
        card.appendChild(exp);
        listWrap.appendChild(card);
      });
      updateCount();
    }

    Object.keys(PRESETS).forEach(function (pk) {
      var p = PRESETS[pk];
      var b = el("button", { type: "button", class: "secondary b2-preset-btn" }, isEn() ? p.en : p.ar);
      b.addEventListener("click", function () {
        if (p.disableSkills) {
          METHODS.forEach(function (m) {
            prefs.enabled[m.id] = p.disableSkills.indexOf(m.skill) === -1;
          });
        } else if (p.ids) {
          METHODS.forEach(function (m) { prefs.enabled[m.id] = p.ids.indexOf(m.id) !== -1; });
        }
        savePrefs(prefs);
        renderList();
      });
      presetRow.appendChild(b);
    });

    SKILLS.forEach(function (sk) {
      var tb = el("button", { type: "button", class: "secondary b2-tab-btn" + (sk.id === activeSkill ? " is-active" : "") }, isEn() ? sk.en : sk.ar);
      tb.addEventListener("click", function () {
        activeSkill = sk.id;
        Array.prototype.slice.call(tabsRow.children).forEach(function (n) { n.classList.remove("is-active"); });
        tb.classList.add("is-active");
        renderList();
      });
      tabsRow.appendChild(tb);
    });

    modal.body.appendChild(muteBanner);
    modal.body.appendChild(presetWrap);
    modal.body.appendChild(tabsRow);
    modal.body.appendChild(countNote);
    modal.body.appendChild(listWrap);
    refreshMute();
    renderList();
  }

  /* 2) تحديد كلمات معيّنة داخل الدرس */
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
    bar.appendChild(allBtn);
    bar.appendChild(clrBtn);
    bar.appendChild(hardBtn);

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

    var foot = el("div", { class: "b2-picker-foot" });
    var qBtn = el("button", { type: "button", class: "b2-primary-btn" }, t("اختبر المحددة الآن", "Quiz Selected"));
    var aBtn = el("button", { type: "button", class: "secondary" }, t("مراجعة ذكية ×2", "Smart Audio x2"));
    qBtn.addEventListener("click", function () {
      var pick = words.filter(function (w) { return chosenSet.has(Q.ensureId(w)); });
      var use = pick.length ? pick : words;
      modal.close();
      startSession({
        mode: "practice",
        title: pick.length ? t("جلسة الكلمات المحددة", "Selected Words Quiz") : t("جلسة الدرس (40 طريقة)", "Lesson Quiz"),
        words: use, allPool: getLevelPool(), count: Math.min(10, Math.max(5, use.length))
      });
    });
    aBtn.addEventListener("click", function () {
      var pick = words.filter(function (w) { return chosenSet.has(Q.ensureId(w)); });
      modal.close();
      openSmartReview(pick.length ? pick : words);
    });
    foot.appendChild(qBtn);
    foot.appendChild(aBtn);

    modal.body.appendChild(bar);
    modal.body.appendChild(grid);
    modal.body.appendChild(foot);
  }

  /* 3) وضع المراجعة الذكية المتواصلة ×2 */
  function openSmartReview(overrideWords) {
    var st = window.VocabB2 && window.VocabB2.getState ? window.VocabB2.getState() : { mistakes: {}, ratings: {} };
    var deck = [];
    if (overrideWords && overrideWords.length) {
      deck = overrideWords.slice();
    } else {
      var hard = getLevelPool().filter(function (w) {
        var wid = Q.ensureId(w);
        return (st.mistakes && st.mistakes[wid] > 0) || (st.ratings && st.ratings[wid] === "red");
      });
      deck = hard.length ? hard : getLessonWords();
    }
    if (!deck.length) return;

    var modal = createModal("b2SmartAudioModal", t("المراجعة الذكية (استماع متواصل ×2)", "Smart Audio Review (x2)"));
    var idx = 0, playing = false, includeAr = true, speed = 0.92;
    smartStop = false;

    var status = el("div", { class: "b2-smart-status" }, t("اضغط تشغيل لبدء التكرار التلقائي ×2", "Press Play for continuous x2 playback"));
    var card = el("div", { class: "b2-smart-card" });
    var enTxt = el("div", { class: "b2-smart-en", dir: "ltr" }, deck[0].en);
    var phTxt = el("div", { class: "b2-smart-ph", dir: "ltr" }, deck[0].phonetic || "");
    var arTxt = el("div", { class: "b2-smart-ar" }, deck[0].ar);
    card.appendChild(enTxt); card.appendChild(phTxt); card.appendChild(arTxt);

    var ctrls = el("div", { class: "b2-smart-controls" });
    var prevBtn = el("button", { type: "button", class: "secondary icon-only", "aria-label": t("السابق", "Previous") });
    prevBtn.appendChild(icon("prev", 20));
    var playBtn = el("button", { type: "button", class: "b2-primary-btn b2-play-big" });
    var nextBtn = el("button", { type: "button", class: "secondary icon-only", "aria-label": t("التالي", "Next") });
    nextBtn.appendChild(icon("next", 20));
    ctrls.appendChild(prevBtn); ctrls.appendChild(playBtn); ctrls.appendChild(nextBtn);

    var optsRow = el("div", { class: "b2-smart-opts" });
    var speedBtn = el("button", { type: "button", class: "secondary b2-mini-btn" }, t("السرعة: 0.92×", "Speed: 0.92x"));
    var arBtn = el("button", { type: "button", class: "secondary b2-mini-btn" }, t("المعنى العربي: مفعّل", "Arabic Audio: On"));
    optsRow.appendChild(speedBtn); optsRow.appendChild(arBtn);

    function showCard() {
      var w = deck[idx];
      enTxt.textContent = w.en;
      phTxt.textContent = w.phonetic || "";
      arTxt.textContent = w.ar;
      status.textContent = (idx + 1) + " / " + deck.length;
    }
    function setPlayUi(on) {
      playing = on;
      while (playBtn.firstChild) playBtn.removeChild(playBtn.firstChild);
      playBtn.appendChild(icon(on ? "pause" : "play", 20));
      playBtn.appendChild(el("span", null, on ? t("إيقاف مؤقت", "Pause") : t("تشغيل", "Play")));
    }
    function wait(ms) { return new Promise(function (res) { smartTimer = setTimeout(res, ms); }); }
    function loop() {
      if (!playing || smartStop) return;
      var w = deck[idx];
      showCard();
      speakNow(w.en, speed)
        .then(function () { return playing && !smartStop ? wait(600) : null; })
        .then(function () { return playing && !smartStop ? speakNow(w.en, speed) : null; })
        .then(function () { return playing && !smartStop ? wait(550) : null; })
        .then(function () { return playing && !smartStop && includeAr && w.ar ? speakNow(w.ar, 1.0, "ar-SA") : null; })
        .then(function () { return playing && !smartStop ? wait(850) : null; })
        .then(function () { if (playing && !smartStop) { idx = (idx + 1) % deck.length; loop(); } });
    }

    setPlayUi(false);
    playBtn.addEventListener("click", function () {
      if (playing) {
        setPlayUi(false);
        if (smartTimer) clearTimeout(smartTimer);
        try { if ("speechSynthesis" in window) window.speechSynthesis.cancel(); } catch (e) {}
      } else {
        smartStop = false;
        setPlayUi(true);
        loop();
      }
    });
    prevBtn.addEventListener("click", function () {
      idx = (idx - 1 + deck.length) % deck.length; showCard();
      if (playing) { if (smartTimer) clearTimeout(smartTimer); loop(); }
    });
    nextBtn.addEventListener("click", function () {
      idx = (idx + 1) % deck.length; showCard();
      if (playing) { if (smartTimer) clearTimeout(smartTimer); loop(); }
    });
    speedBtn.addEventListener("click", function () {
      speed = speed === 0.92 ? 0.72 : (speed === 0.72 ? 1.05 : 0.92);
      speedBtn.textContent = t("السرعة: ", "Speed: ") + speed + "×";
    });
    arBtn.addEventListener("click", function () {
      includeAr = !includeAr;
      arBtn.textContent = includeAr ? t("المعنى العربي: مفعّل", "Arabic Audio: On") : t("المعنى العربي: موقوف", "Arabic Audio: Off");
    });

    modal.body.appendChild(status);
    modal.body.appendChild(card);
    modal.body.appendChild(ctrls);
    modal.body.appendChild(optsRow);
  }

  /* 4) تشغيل جلسة الأسئلة */
  function startSession(opts) {
    var words = (opts && opts.words) || [];
    if (!words.length) return;
    var pool = (opts.allPool && opts.allPool.length >= 4) ? opts.allPool : words;
    var count = Math.max(1, Number(opts.count) || 5);
    var active = getActiveMethods();
    var shufW = shuffle(words);
    var queue = [];
    for (var i = 0; i < count; i++) {
      queue.push({ word: shufW[i % shufW.length], method: active[i % active.length] });
    }
    session = {
      mode: opts.mode || "practice",
      levelId: opts.levelId || null,
      lessonId: opts.lessonId || null,
      queue: queue, pool: pool, idx: 0, ok: 0, bad: 0, answered: false
    };
    var modal = createModal("b2QuizModal", opts.title || t("جلسة الأسئلة", "Quiz Session"));
    renderQuestion(modal);
  }

  function renderQuestion(modal) {
    Q.cleanup();
    while (modal.body.firstChild) modal.body.removeChild(modal.body.firstChild);
    if (session.idx >= session.queue.length) { renderSummary(modal); return; }

    var item = session.queue[session.idx];
    var w = item.word, m = item.method;
    session.answered = false;

    var top = el("div", { class: "b2-q-top" });
    var prog = el("div", { class: "b2-q-prog" });
    prog.appendChild(el("span", { class: "b2-q-count" }, (session.idx + 1) + " / " + session.queue.length));
    var sk = SKILLS.filter(function (s) { return s.id === m.skill; })[0];
    prog.appendChild(el("span", { class: "b2-skill-badge" }, (isEn() ? sk.en : sk.ar) + " • " + (isEn() ? m.nameEn : m.nameAr)));

    var topBtns = el("div", { class: "b2-q-top-btns" });
    var helpBtn = el("button", { type: "button", class: "secondary icon-only b2-mini-icon", title: t("شرح الطريقة", "Explain method"), "aria-label": t("شرح الطريقة", "Explain method") });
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

    top.appendChild(prog);
    top.appendChild(topBtns);

    var explain = el("div", { class: "b2-q-explain", hidden: "hidden" });
    explain.appendChild(buildExplain(m));
    helpBtn.addEventListener("click", function () { explain.hidden = !explain.hidden; });

    var bar = el("div", { class: "b2-bar-track" });
    bar.appendChild(el("div", { class: "b2-bar-fill", style: "width:" + Math.round((session.idx / session.queue.length) * 100) + "%" }));

    var stage = el("div", { class: "b2-q-stage" });
    var feedback = el("div", { class: "b2-feedback", hidden: "hidden" });
    var nextBtn = el("button", { type: "button", class: "b2-primary-btn b2-next-btn", hidden: "hidden" }, t("السؤال التالي", "Next Question"));
    nextBtn.addEventListener("click", function () { session.idx += 1; renderQuestion(modal); });

    Q.render({
      stage: stage, word: w, method: m, pool: session.pool,
      speak: function (txt, rate) { return speakNow(txt, rate); },
      isDone: function () { return session.answered; },
      finish: function (isOk, msg) {
        if (session.answered) return;
        session.answered = true;
        Q.cleanup();
        if (isOk) session.ok += 1; else session.bad += 1;
        if (window.VocabB2 && window.VocabB2.recordOutcome) {
          window.VocabB2.recordOutcome(w, isOk, m.skill);
        } else if (window.VocabMediaSlots && window.VocabMediaSlots.recordWordAttempt) {
          window.VocabMediaSlots.recordWordAttempt(Q.ensureId(w), m.skill, isOk);
        }
        feedback.hidden = false;
        feedback.className = "b2-feedback " + (isOk ? "is-ok" : "is-bad");
        feedback.textContent = (isOk ? t("إجابة صحيحة — ", "Correct — ") : t("إجابة خاطئة — ", "Incorrect — ")) + (msg || (w.en + " = " + w.ar));
        nextBtn.hidden = false;
      }
    });

    modal.body.appendChild(top);
    modal.body.appendChild(explain);
    modal.body.appendChild(bar);
    modal.body.appendChild(stage);
    modal.body.appendChild(feedback);
    modal.body.appendChild(nextBtn);
  }

  function renderSummary(modal) {
    var total = session.queue.length;
    var pct = total ? Math.round((session.ok / total) * 100) : 0;
    var passed = pct >= 80;
    var box = el("div", { class: "b2-summary-card" });
    box.appendChild(el("div", { class: "b2-summary-score " + (passed ? "is-ok" : "is-bad") }, session.ok + " / " + total + " (" + pct + "%)"));

    if (session.mode === "quick-test" && session.levelId && session.lessonId) {
      if (passed) {
        if (window.VocabB2 && window.VocabB2.completeLesson) window.VocabB2.completeLesson(session.levelId, session.lessonId);
        box.appendChild(el("div", { class: "b2-summary-msg is-ok" }, t("ممتاز! اجتزت الاختبار (80% فأعلى) وتم اعتماد الدرس كمكتمل.", "Passed (80%+)! Lesson marked complete.")));
      } else {
        box.appendChild(el("div", { class: "b2-summary-msg is-bad" }, t("تحتاج 4 من 5 (80%) لاعتماد الدرس مباشرة. يمكنك دخول الدرس أو إعادة الاختبار.", "Need 4/5 (80%) to pass directly. Open the lesson or retry.")));
      }
    } else {
      box.appendChild(el("div", { class: "b2-summary-msg " + (passed ? "is-ok" : "") }, t("اكتملت الجلسة وتم تحديث تقدمك ومؤشر الإتقان الفعلي.", "Session complete! Progress updated.")));
    }

    var btns = el("div", { class: "b2-summary-btns" });
    var done = el("button", { type: "button", class: "b2-primary-btn" }, t("إغلاق", "Done"));
    done.addEventListener("click", function () { modal.close(); });
    btns.appendChild(done);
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

  /* 5) أزرار «خذ الدرس» / «اختبر فقط (5)» داخل صفحة المستوى */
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
      acts.appendChild(take);
      acts.appendChild(test);
      slot.appendChild(acts);
    });
  }

  function mountLevelHeader() {
    var lv = document.getElementById("levelView");
    if (!lv || document.getElementById("b2LevelBar")) return;
    var bar = el("div", { id: "b2LevelBar", class: "b2-toolbar" });
    var b1 = el("button", { type: "button", class: "secondary b2-tb-btn" });
    b1.appendChild(icon("sliders", 16));
    b1.appendChild(el("span", null, t("إدارة طرق الأسئلة (40)", "Question Methods (40)")));
    b1.addEventListener("click", openMethodsManager);
    var b2 = el("button", { type: "button", class: "secondary b2-tb-btn" });
    b2.appendChild(icon("headphones", 16));
    b2.appendChild(el("span", null, t("مراجعة ذكية ×2", "Smart Audio x2")));
    b2.addEventListener("click", function () { openSmartReview(null); });
    bar.appendChild(b1);
    bar.appendChild(b2);
    var grid = document.getElementById("lessonsGrid");
    if (grid && grid.parentElement) grid.parentElement.insertBefore(bar, grid);
    else lv.appendChild(bar);
  }

  function mountLessonToolbar() {
    var lv = document.getElementById("lessonView");
    if (!lv || document.getElementById("b2LessonBar")) return;
    var bar = el("div", { id: "b2LessonBar", class: "b2-toolbar" });
    var bStart = el("button", { type: "button", class: "b2-primary-btn b2-tb-btn" });
    bStart.appendChild(icon("play", 15));
    bStart.appendChild(el("span", null, t("ابدأ أسئلة (40 طريقة)", "Start Quiz (40)")));
    bStart.addEventListener("click", function () {
      var words = getLessonWords();
      var sel = selectedByLesson[lessonKey()] || [];
      var pick = sel.length ? words.filter(function (w) { return sel.indexOf(Q.ensureId(w)) !== -1; }) : words;
      var use = pick.length ? pick : words;
      startSession({
        mode: "practice", title: t("تدريب الدرس (الطرق المفعّلة)", "Lesson Practice"),
        words: use, allPool: getLevelPool(), count: Math.min(10, Math.max(5, use.length))
      });
    });
    var bPick = el("button", { type: "button", class: "secondary b2-tb-btn" });
    bPick.appendChild(icon("list", 15));
    bPick.appendChild(el("span", null, t("تحديد كلمات", "Select Words")));
    bPick.addEventListener("click", openWordPicker);
    var bMeth = el("button", { type: "button", class: "secondary b2-tb-btn" });
    bMeth.appendChild(icon("sliders", 15));
    bMeth.appendChild(el("span", null, t("الطرق (40)", "Methods (40)")));
    bMeth.addEventListener("click", openMethodsManager);
    var bAudio = el("button", { type: "button", class: "secondary b2-tb-btn" });
    bAudio.appendChild(icon("headphones", 15));
    bAudio.appendChild(el("span", null, t("مراجعة ذكية ×2", "Smart Audio x2")));
    bAudio.addEventListener("click", function () {
      var words = getLessonWords();
      var sel = selectedByLesson[lessonKey()] || [];
      var pick = sel.length ? words.filter(function (w) { return sel.indexOf(Q.ensureId(w)) !== -1; }) : [];
      openSmartReview(pick.length ? pick : words);
    });
    bar.appendChild(bStart); bar.appendChild(bPick); bar.appendChild(bMeth); bar.appendChild(bAudio);
    var tabs = lv.querySelector(".lesson-tabs");
    if (tabs && tabs.parentElement === lv) lv.insertBefore(bar, tabs.nextSibling);
    else lv.insertBefore(bar, lv.firstChild);
  }

  function mountSettingsBtn() {
    if (document.getElementById("b2SettingsMethodsBtn")) return;
    var anchor = document.getElementById("b1AdvancedColorsWrap") || document.getElementById("dailyGoalSelect");
    if (!anchor || !anchor.parentElement) return;
    var btn = el("button", { type: "button", id: "b2SettingsMethodsBtn", class: "secondary b2-settings-btn" });
    btn.appendChild(icon("sliders", 16));
    btn.appendChild(el("span", null, t("إدارة طرق الأسئلة والمهارات (40 طريقة)", "Manage 40 Question Methods")));
    btn.addEventListener("click", openMethodsManager);
    anchor.parentElement.insertBefore(btn, anchor);
  }

  function init() {
    preloadManifest();
    attachMp3Slot();
    mountLevelHeader();
    mountLessonToolbar();
    mountSettingsBtn();
    var mo = new MutationObserver(function () {
      if (!document.getElementById("b2LevelBar") && document.getElementById("levelView")) mountLevelHeader();
      if (!document.getElementById("b2LessonBar") && document.getElementById("lessonView")) mountLessonToolbar();
      if (!document.getElementById("b2SettingsMethodsBtn")) mountSettingsBtn();
    });
    mo.observe(document.body, { childList: true, subtree: true });
  }

  window.VocabStudyEngine = {
    openMethodsManager: openMethodsManager,
    openWordPicker: openWordPicker,
    openSmartReview: openSmartReview,
    startSession: startSession,
    decorateLessonsGrid: decorateLessonsGrid,
    mountLevelHeader: mountLevelHeader
  };

  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", init);
  else init();
})();