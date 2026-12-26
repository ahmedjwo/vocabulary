(function () {
  "use strict";

  var SWIPE_KEY = "vocab_swipe_dir_v1";
  var LAST_POS_KEY = "vocab_last_pos_v1";
  var GOAL_DISMISS_KEY = "vocab_goal_dismiss_v1";
  var BANNER_CLOSED_KEY = "p_banner_closed_v14";
  var SPEED_KEY = "vocab_global_speed_v10";
  var FILTER_KEY = "vocab_lesson_filter_v10";
  var COLORS_KEY = "vocab_custom_3colors_v14";

  var isMutating = false;
  var lastDataError = null;
  var undoTimer = null;
  var backToastTimer = null;
  var lastNavSig = "";
  var lastRestoredLessonKey = "";
  var brandClickAt = 0;
  var speedPopoverEl = null;
  var speedPopoverAnchor = null;
  var suppressNextClick = false;
  var lessonMoreOpen = false;
  var lastFilterSig = "";
  var nativeColorSynced = false;
  var homeLayoutLang = "";

  function isEn() {
    var l = (document.documentElement.getAttribute("lang") || "").toLowerCase();
    return l.indexOf("en") === 0 || document.documentElement.dir === "ltr";
  }

  function t(ar, en) {
    return isEn() ? en : ar;
  }

  function isLightMode() {
    var attr = (document.documentElement.getAttribute("data-theme") || "").toLowerCase();
    if (attr === "light") return true;
    if (attr === "dark") return false;
    return document.body && document.body.classList.contains("light");
  }

  function todayKey() {
    var d = new Date();
    var m = String(d.getMonth() + 1);
    var day = String(d.getDate());
    return d.getFullYear() + "-" + (m.length < 2 ? "0" + m : m) + "-" + (day.length < 2 ? "0" + day : day);
  }

  function toEnDigits(str) {
    return String(str == null ? "" : str)
      .replace(/[٠-٩]/g, function (c) { return String(c.charCodeAt(0) - 1632); })
      .replace(/[۰-۹]/g, function (c) { return String(c.charCodeAt(0) - 1776); });
  }

  function isVisible(el) {
    if (!el || el.hidden || el.classList.contains("p-clean-hidden") || el.classList.contains("p-moved-hidden")) return false;
    var cs = getComputedStyle(el);
    if (cs.display === "none" || cs.visibility === "hidden") return false;
    return el.offsetParent !== null || cs.position === "fixed";
  }

  function safeSetTimeout(fn, ms) {
    return window.setTimeout(fn, ms);
  }

  function runDomWrite(fn) {
    if (isMutating) return;
    isMutating = true;
    try { fn(); } catch (e) {}
    finally { isMutating = false; }
  }

  /* ============================================================
     1) نظام الألوان الثلاثي (خلفية + بطاقات/ظلال + لون تمييز متزامن مع --secondary)
     ============================================================ */
  function normHex(h) {
    var s = String(h || "").trim();
    if (/^#[0-9a-fA-F]{6}$/.test(s)) return s.toLowerCase();
    if (/^#[0-9a-fA-F]{3}$/.test(s)) {
      return ("#" + s[1] + s[1] + s[2] + s[2] + s[3] + s[3]).toLowerCase();
    }
    return "";
  }

  function hexToRgb(h) {
    var c = normHex(h);
    if (!c) return null;
    return {
      r: parseInt(c.slice(1, 3), 16),
      g: parseInt(c.slice(3, 5), 16),
      b: parseInt(c.slice(5, 7), 16)
    };
  }

  function rgbStrToHex(val) {
    var m = String(val || "").match(/(\d+)\s*,\s*(\d+)\s*,\s*(\d+)/);
    if (!m) return "";
    function hx(n) {
      var s = Math.max(0, Math.min(255, parseInt(n, 10) || 0)).toString(16);
      return s.length < 2 ? "0" + s : s;
    }
    return "#" + hx(m[1]) + hx(m[2]) + hx(m[3]);
  }

  function shiftRgb(rgb, targetVal, factor) {
    function ch(a) { return Math.max(0, Math.min(255, Math.round(a + (targetVal - a) * factor))); }
    function hx(n) { var s = n.toString(16); return s.length < 2 ? "0" + s : s; }
    return "#" + hx(ch(rgb.r)) + hx(ch(rgb.g)) + hx(ch(rgb.b));
  }

  function contrastFg(hex) {
    var rgb = hexToRgb(hex);
    if (!rgb) return "#ffffff";
    var lum = (0.299 * rgb.r + 0.587 * rgb.g + 0.114 * rgb.b) / 255;
    return lum > 0.60 ? "#111318" : "#ffffff";
  }

  function loadColorPrefs() {
    try {
      var raw = localStorage.getItem(COLORS_KEY);
      var parsed = raw ? JSON.parse(raw) : {};
      return (parsed && typeof parsed === "object") ? parsed : {};
    } catch (e) { return {}; }
  }

  function saveColorPrefs(obj) {
    try { localStorage.setItem(COLORS_KEY, JSON.stringify(obj)); } catch (e) {}
  }

  function modeKey() {
    return isLightMode() ? "light" : "dark";
  }

  function currentCssColor(varName, fallback) {
    try {
      var cs = getComputedStyle(document.documentElement);
      var v = (cs.getPropertyValue(varName) || "").trim();
      var h = normHex(v);
      if (h) return h;
      var rh = rgbStrToHex(v);
      if (rh) return rh;
    } catch (e) {}
    return fallback;
  }

  function applyCustomThreeColors() {
    var rootStyle = document.documentElement.style;
    var all = loadColorPrefs();
    var mk = modeKey();
    var cfg = (all && all[mk]) || {};

    var managed = ["--bg", "--surface", "--surface-2", "--surface-3", "--border", "--border-strong"];

    if (cfg.bg && normHex(cfg.bg)) {
      rootStyle.setProperty("--bg", normHex(cfg.bg));
    } else {
      rootStyle.removeProperty("--bg");
    }

    if (cfg.surface && normHex(cfg.surface)) {
      var sRgb = hexToRgb(cfg.surface);
      var stepTarget = mk === "light" ? 0 : 255;
      rootStyle.setProperty("--surface", normHex(cfg.surface));
      rootStyle.setProperty("--surface-2", shiftRgb(sRgb, stepTarget, mk === "light" ? 0.05 : 0.06));
      rootStyle.setProperty("--surface-3", shiftRgb(sRgb, stepTarget, mk === "light" ? 0.10 : 0.11));
      rootStyle.setProperty("--border", shiftRgb(sRgb, stepTarget, mk === "light" ? 0.16 : 0.18));
      rootStyle.setProperty("--border-strong", shiftRgb(sRgb, stepTarget, mk === "light" ? 0.27 : 0.28));
    } else {
      managed.slice(1).forEach(function (prop) { rootStyle.removeProperty(prop); });
    }

    if (cfg.accent && normHex(cfg.accent)) {
      var aHex = normHex(cfg.accent);
      var aRgb = hexToRgb(aHex);
      rootStyle.setProperty("--secondary", aHex);
      if (aRgb) rootStyle.setProperty("--secondary-rgb", aRgb.r + ", " + aRgb.g + ", " + aRgb.b);
      rootStyle.setProperty("--secondary-fg", contrastFg(aHex));
    }

    syncColorInputsUi();
  }

  function setCustomThreeColor(slot, hex) {
    var clean = normHex(hex);
    if (!clean) return;
    var all = loadColorPrefs();
    var mk = modeKey();
    if (!all[mk]) all[mk] = {};
    all[mk][slot] = clean;
    saveColorPrefs(all);
    applyCustomThreeColors();

    if (slot === "accent") {
      var natPick = document.getElementById("secondaryPicker");
      var natHex = document.getElementById("secondaryHexInput");
      if (natPick) natPick.value = clean;
      if (natHex) natHex.value = clean.toUpperCase();
    }
  }

  function resetCustomThreeColors() {
    var all = loadColorPrefs();
    delete all[modeKey()];
    saveColorPrefs(all);
    var rootStyle = document.documentElement.style;
    ["--bg", "--surface", "--surface-2", "--surface-3", "--border", "--border-strong", "--secondary", "--secondary-rgb", "--secondary-fg"].forEach(function (prop) {
      rootStyle.removeProperty(prop);
    });
    applyCustomThreeColors();
    showBackToast(t("تمت إعادة الألوان الافتراضية", "Default colors restored"));
  }

  function syncColorInputsUi() {
    var bgInp = document.getElementById("pColorBgInput");
    var sfInp = document.getElementById("pColorSurfaceInput");
    var acInp = document.getElementById("pColorAccentInput");
    if (!bgInp && !sfInp && !acInp) return;

    var mk = modeKey();
    var cfg = (loadColorPrefs()[mk]) || {};
    var defBg = mk === "light" ? "#f6f7f9" : "#000000";
    var defSf = mk === "light" ? "#ffffff" : "#0b0b0d";
    var defAc = currentCssColor("--secondary", "#3b82f6");

    if (bgInp) bgInp.value = normHex(cfg.bg) || currentCssColor("--bg", defBg);
    if (sfInp) sfInp.value = normHex(cfg.surface) || currentCssColor("--surface", defSf);
    if (acInp) acInp.value = normHex(cfg.accent) || defAc;
  }

  function hookNativeColorPickers() {
    if (nativeColorSynced) return;
    var natPick = document.getElementById("secondaryPicker");
    var natHex = document.getElementById("secondaryHexInput");
    if (!natPick && !natHex) return;
    nativeColorSynced = true;

    function onNativeAccentChange(rawVal) {
      var clean = normHex(rawVal);
      if (!clean) return;
      var all = loadColorPrefs();
      var mk = modeKey();
      if (!all[mk]) all[mk] = {};
      all[mk].accent = clean;
      saveColorPrefs(all);
      var aRgb = hexToRgb(clean);
      document.documentElement.style.setProperty("--secondary", clean);
      if (aRgb) document.documentElement.style.setProperty("--secondary-rgb", aRgb.r + ", " + aRgb.g + ", " + aRgb.b);
      document.documentElement.style.setProperty("--secondary-fg", contrastFg(clean));
      syncColorInputsUi();
    }

    if (natPick) natPick.addEventListener("input", function () { onNativeAccentChange(natPick.value); });
    if (natHex) natHex.addEventListener("change", function () { onNativeAccentChange(natHex.value); });
  }

  /* ============================================================
     2) إدارة سرعة النطق — مصدر حقيقة واحد (app.js: state.audio.rate)
     ============================================================ */
  function migrateLegacySpeed() {
    try {
      var raw = localStorage.getItem(SPEED_KEY);
      if (!raw) return;
      var v = Number(raw);
      localStorage.removeItem(SPEED_KEY);
      if (!isNaN(v) && v >= 0.4 && v <= 2 && window.VocabB2 && typeof window.VocabB2.getSpeechRate === "function" && typeof window.VocabB2.setSpeechRate === "function") {
        if (Math.abs(window.VocabB2.getSpeechRate() - 1.0) < 0.001) {
          window.VocabB2.setSpeechRate(v);
        }
      }
    } catch (e) {}
  }

  function getGlobalSpeed() {
    try {
      if (window.VocabB2 && typeof window.VocabB2.getSpeechRate === "function") {
        var r = Number(window.VocabB2.getSpeechRate());
        if (r >= 0.4 && r <= 2) return r;
      }
    } catch (e) {}
    return 1.0;
  }

  function formatSpeedLabel(v) {
    var num = Number(v);
    if (isNaN(num)) num = 1;
    return toEnDigits((Math.round(num * 100) / 100).toString() + "x");
  }

  function syncSpeedUi() {
    var v = getGlobalSpeed();
    runDomWrite(function () {
      if (speedPopoverEl) {
        speedPopoverEl.querySelectorAll(".p-spd-opt").forEach(function (b) {
          b.classList.toggle("is-active", Math.abs(Number(b.dataset.spd) - v) < 0.02);
        });
      }
      var setWrap = document.getElementById("pSettingsSpeedWrap");
      if (setWrap) {
        setWrap.querySelectorAll(".p-spd-opt").forEach(function (b) {
          b.classList.toggle("is-active", Math.abs(Number(b.dataset.spd) - v) < 0.02);
        });
      }
    });
  }

  function setGlobalSpeed(val) {
    var v = Number(val);
    if (isNaN(v) || v < 0.4 || v > 2) return;
    if (window.VocabB2 && typeof window.VocabB2.setSpeechRate === "function") {
      window.VocabB2.setSpeechRate(v);
    }
    syncSpeedUi();
    showBackToast(t("سرعة النطق: ", "Speech speed: ") + formatSpeedLabel(v));
  }

  function speakTestSample(text, rate) {
    if (!("speechSynthesis" in window)) return;
    try {
      window.speechSynthesis.cancel();
      var u = new SpeechSynthesisUtterance(String(text || "hello").trim());
      u.lang = "en-US";
      u.rate = rate;
      window.speechSynthesis.speak(u);
    } catch (e) {}
  }

  /* ============================================================
     3) منع رسالة «أوكي» المزعجة عند الضغط على الشعار
     ============================================================ */
  function installBrandOkSuppressor() {
    if (window.__pBrandGuardInstalled) return;
    window.__pBrandGuardInstalled = true;

    document.addEventListener("pointerdown", function (ev) {
      var target = ev.target && ev.target.closest ? ev.target.closest("header button, header a, .topbar button, .topbar a, #appHeader button, #appHeader a, .brand, .logo") : null;
      if (!target) return;
      var txt = (target.textContent || "").trim().toLowerCase();
      var aria = (target.getAttribute("aria-label") || "").trim().toLowerCase();
      if (/vocabulary|^vocab$|\bv\b/.test(txt) || /vocabulary|home|الرئيسية/.test(aria)) {
        brandClickAt = Date.now();
      }
    }, true);

    if (typeof window.alert === "function" && !window.__pOrigAlert) {
      window.__pOrigAlert = window.alert;
      window.alert = function (msg) {
        var s = String(msg == null ? "" : msg).trim();
        if ((Date.now() - brandClickAt) < 1500 && (!s || /^(ok|okay|أوكي|اوكي|حسناً|حسنا|تم|vocabulary)$/i.test(s))) {
          return;
        }
        return window.__pOrigAlert.call(window, msg);
      };
    }
  }

  function suppressTrivialBrandToast() {
    if ((Date.now() - brandClickAt) > 1500) return;
    var candidates = document.querySelectorAll(".toast, .snackbar, [role='status'], [role='alert'], .notification, #toast");
    for (var i = 0; i < candidates.length; i++) {
      var el = candidates[i];
      if (el.id === "pUndoToast" || el.id === "pBackToast" || el.id === "pOfflineBar") continue;
      if (/^(ok|okay|أوكي|اوكي|تم)$/i.test((el.textContent || "").trim())) {
        el.classList.add("p-clean-hidden");
      }
    }
  }

  /* ============================================================
     4) مراقبة طلبات البيانات للتمييز بين انقطاع النت و 404
     ============================================================ */
  function installFetchMonitor() {
    if (window.__pFetchWrapped || typeof window.fetch !== "function") return;
    window.__pFetchWrapped = true;
    var origFetch = window.fetch;

    window.fetch = function (input) {
      var url = "";
      try { url = typeof input === "string" ? input : (input && input.url ? input.url : ""); } catch (e) {}
      var isDataJson = /\.json(\?|$)/i.test(url) && !/manifest\.json/i.test(url);

      return origFetch.apply(this, arguments).then(function (res) {
        if (isDataJson) {
          if (res && res.ok) lastDataError = null;
          else if (res) {
            var st = Number(res.status) || 0;
            lastDataError = { kind: (st === 404 || st === 410) ? "missing" : "network", status: st, at: Date.now() };
            safeSetTimeout(function () { runDomWrite(sanitizeErrorMessages); }, 80);
          }
        }
        return res;
      }, function (err) {
        if (isDataJson) {
          lastDataError = { kind: "network", status: 0, at: Date.now() };
          safeSetTimeout(function () { runDomWrite(sanitizeErrorMessages); }, 80);
        }
        throw err;
      });
    };
  }

  /* ============================================================
     5) الشريط العلوي + سهم الإحصائيات (أخضر صاعد / أحمر نازل / محايد بدون محاولات)
     ============================================================ */
  function detectStatsTrend() {
    var okSum = 0;
    var badSum = 0;
    var recent = [];

    try {
      var local = JSON.parse(localStorage.getItem("vocab_word_stats_v1") || "{}");
      if (local && typeof local === "object") {
        Object.keys(local).forEach(function (k) {
          var rec = local[k];
          if (!rec || typeof rec !== "object") return;
          var ok = Math.max(0, Number(rec.ok) || 0);
          var bad = Math.max(0, Number(rec.bad) || 0);
          okSum += ok;
          badSum += bad;
          if (ok + bad > 0) recent.push({ at: Number(rec.at) || 0, lastOk: Boolean(rec.lastOk), ok: ok, bad: bad });
        });
      }
    } catch (e) {}

    if (okSum === 0 && badSum === 0) {
      try {
        var st = (window.VocabB2 && window.VocabB2.getState) ? window.VocabB2.getState() : null;
        if (st && st.mistakes && typeof st.mistakes === "object") {
          Object.keys(st.mistakes).forEach(function (k) { badSum += Math.max(0, Number(st.mistakes[k]) || 0); });
        }
      } catch (e2) {}
    }

    if (okSum + badSum === 0) return "neutral";

    recent.sort(function (a, b) { return b.at - a.at; });
    if (recent.length >= 2) {
      var slice = recent.slice(0, 6);
      var rOk = 0, rBad = 0;
      slice.forEach(function (x) { if (x.lastOk) rOk += 1; else rBad += 1; });
      if (rOk > rBad) return "up";
      if (rBad > rOk) return "down";
    }

    if (okSum > badSum) return "up";
    if (badSum > okSum) return "down";
    return "neutral";
  }

  function isHeaderStatsButton(btn) {
    if (!btn) return false;
    var txt = (btn.textContent || "").trim();
    var meta = ((btn.getAttribute("aria-label") || "") + " " + (btn.getAttribute("title") || "") + " " + (btn.id || "") + " " + (btn.className || "")).trim();

    if (btn.querySelector("#themeIconSun, #themeIconMoon")) return false;
    if (/^(en|ar|a|v|ع|عربي)$/i.test(txt)) return false;
    if (/vocabulary|vocab|الحساب|account|profile|إعداد|setting|lang|لغة|ctrl\+k|بحث|search|theme|dark|light|ثيم|داكن|فاتح|ليلي|audio|sound|صوت|استماع|مركز|font|خط/i.test(txt + " " + meta)) {
      return false;
    }
    if (/stats|progress|إحصائ|تقدم|analytics|chart|trend|نشاط|تقارير/i.test(meta + " " + txt)) {
      return true;
    }

    var svg = btn.querySelector("svg");
    if (svg) {
      if (svg.querySelector("polyline")) return true;
      var p = svg.querySelector("path");
      var d = p ? (p.getAttribute("d") || "") : "";
      if (/m\s*22\s*7|m\s*2\s*17|l\s*13\.5\s*15\.5|m\s*3\s*17/i.test(d)) return true;
    }
    return false;
  }

  function calmHeaderButtons() {
    var hdr = document.querySelector("header, .topbar, #appHeader");
    if (!hdr) return;
    var trend = detectStatsTrend();

    Array.prototype.slice.call(hdr.querySelectorAll("button")).forEach(function (btn) {
      btn.classList.remove("p-hdr-moved");
      if (isHeaderStatsButton(btn)) {
        btn.classList.add("p-hdr-stats-btn");
        btn.classList.toggle("is-trend-up", trend === "up");
        btn.classList.toggle("is-trend-down", trend === "down");
        btn.classList.remove("p-header-calm-active");
      } else {
        btn.classList.remove("p-hdr-stats-btn", "is-trend-up", "is-trend-down");
        if (btn.classList.contains("is-active") || btn.getAttribute("aria-pressed") === "true") {
          btn.classList.add("p-header-calm-active");
        } else {
          btn.classList.remove("p-header-calm-active");
        }
        if (btn.style && btn.style.borderColor && /10b981|16,\s*185|green|emerald|34d399|047857/i.test(btn.style.borderColor)) {
          btn.style.borderColor = "";
        }
      }
    });
  }

  /* ============================================================
     6) إشعار التراجع السريع وإشعارات النظام
     ============================================================ */
  function showUndoToast(message, onUndo, durationMs) {
    var el = document.getElementById("pUndoToast");
    if (!el) {
      el = document.createElement("div");
      el.id = "pUndoToast";
      el.setAttribute("role", "status");
      el.setAttribute("aria-live", "polite");
      document.body.appendChild(el);
    }
    while (el.firstChild) el.removeChild(el.firstChild);

    var span = document.createElement("span");
    span.textContent = toEnDigits(message);
    el.appendChild(span);

    if (typeof onUndo === "function") {
      var btn = document.createElement("button");
      btn.type = "button";
      btn.className = "p-undo-btn";
      btn.textContent = t("تراجع", "Undo");
      btn.addEventListener("click", function () {
        if (undoTimer) { clearTimeout(undoTimer); undoTimer = null; }
        el.classList.remove("is-show");
        try { onUndo(); } catch (e) {}
        showBackToast(t("تم التراجع", "Undone"));
      });
      el.appendChild(btn);
    }

    el.classList.add("is-show");
    if (undoTimer) clearTimeout(undoTimer);
    undoTimer = safeSetTimeout(function () {
      el.classList.remove("is-show");
      undoTimer = null;
    }, Math.max(1800, Number(durationMs) || 3200));
  }

  function showBackToast(msg) {
    var el = document.getElementById("pBackToast");
    if (!el) {
      el = document.createElement("div");
      el.id = "pBackToast";
      document.body.appendChild(el);
    }
    el.textContent = toEnDigits(msg);
    el.classList.add("is-show");
    if (backToastTimer) clearTimeout(backToastTimer);
    backToastTimer = safeSetTimeout(function () {
      el.classList.remove("is-show");
    }, 1800);
  }

  function snapshotVocabStorage() {
    var snap = {};
    try {
      for (var i = 0; i < localStorage.length; i++) {
        var k = localStorage.key(i);
        if (k && (k.indexOf("vocab_") === 0 || /progress|saved|bookmark|favorite|rating|mistake|master/i.test(k))) {
          snap[k] = localStorage.getItem(k);
        }
      }
    } catch (e) {}
    return snap;
  }

  function restoreVocabStorage(snap) {
    if (!snap || typeof snap !== "object") return;
    try {
      Object.keys(snap).forEach(function (k) {
        if (snap[k] === null || typeof snap[k] === "undefined") localStorage.removeItem(k);
        else localStorage.setItem(k, snap[k]);
      });
    } catch (e) {}
  }

  function diffStorageKeys(before, after) {
    var changed = [], seen = {};
    Object.keys(before || {}).forEach(function (k) {
      seen[k] = true;
      if (before[k] !== (after ? after[k] : undefined)) changed.push(k);
    });
    Object.keys(after || {}).forEach(function (k) { if (!seen[k]) changed.push(k); });
    return changed;
  }

  function attachUndoInterceptor() {
    var lastSnap = null, lastActionLabel = "";
    var actionPattern = /(تخطي|حذف|إزالة|مسح|نجمة|مفضل|محفوظ|متقن|إتقان|skip|delete|remove|bookmark|save|master)/i;

    document.addEventListener("pointerdown", function (ev) {
      var btn = ev.target && ev.target.closest ? ev.target.closest("button") : null;
      if (!btn) return;
      if (btn.closest("#pUndoToast, #pSettingsBox, .p-dd-wrap, .b2-overlay, .p-quiet-overlay, #pHomeQuickTools, .p-more-menu, .p-unified-filter, .p-speed-popover")) return;
      var inStudyArea = Boolean(btn.closest(".flashcard, .word-card, #lessonView, #savedView, #bookmarksView, .word-list, .word-row"));
      if (!inStudyArea) return;
      var txt = (btn.textContent || "") + " " + (btn.getAttribute("aria-label") || "") + " " + (btn.getAttribute("title") || "");
      if (!actionPattern.test(txt)) return;
      if (/^(إغلاق|close|رجوع|back|التالي|السابق|next|prev|الكل|الصعبة|الجديدة)/i.test((btn.textContent || "").trim())) return;

      lastSnap = snapshotVocabStorage();
      lastActionLabel = (btn.textContent || btn.getAttribute("aria-label") || "").trim().slice(0, 28);
    }, true);

    document.addEventListener("click", function () {
      if (!lastSnap) return;
      var snapCopy = lastSnap, labelCopy = lastActionLabel;
      lastSnap = null; lastActionLabel = "";

      safeSetTimeout(function () {
        var now = snapshotVocabStorage();
        var changed = diffStorageKeys(snapCopy, now).filter(function (k) {
          return k !== LAST_POS_KEY && k !== GOAL_DISMISS_KEY && k !== SPEED_KEY && k !== FILTER_KEY && k !== COLORS_KEY;
        });
        if (changed.length > 0) {
          showUndoToast(
            t("تم تحديث الحالة" + (labelCopy ? " (" + labelCopy + ")" : ""), "Updated" + (labelCopy ? " (" + labelCopy + ")" : "")),
            function () {
              restoreVocabStorage(snapCopy);
              changed.forEach(function (k) { if (!(k in snapCopy)) { try { localStorage.removeItem(k); } catch (e) {} } });
              window.dispatchEvent(new Event("storage"));
              location.reload();
            },
            3200
          );
        }
      }, 120);
    }, false);
  }

  /* ============================================================
     7) أيقونة الشمس / القمر + شريط انقطاع الإنترنت
     ============================================================ */
  function syncThemeIcons() {
    var isDark = !isLightMode();
    var sun = document.getElementById("themeIconSun");
    var moon = document.getElementById("themeIconMoon");
    if (sun) { if (isDark) sun.removeAttribute("hidden"); else sun.setAttribute("hidden", "hidden"); }
    if (moon) { if (isDark) moon.setAttribute("hidden", "hidden"); else moon.removeAttribute("hidden"); }
  }

  function syncOfflineBar() {
    var bar = document.getElementById("pOfflineBar");
    if (!bar) {
      bar = document.createElement("div");
      bar.id = "pOfflineBar";
      bar.setAttribute("role", "status");
      document.body.insertBefore(bar, document.body.firstChild);
    }
    bar.textContent = t("انقطع الاتصال بالإنترنت — ستظهر البيانات المحفوظة فقط حتى يعود الاتصال.", "You are offline — cached content remains available.");
    bar.hidden = navigator.onLine !== false;
  }

  /* ============================================================
     8) نقاط التقييم الدائرية + زر الصوت الذكي (يتبع اللون الثالث المختار)
     ============================================================ */
  function fixRatingDots() {
    var containers = document.querySelectorAll(".word-card, .flashcard, .word-item, .word-row, .flashcard-actions, .word-actions");
    containers.forEach(function (box) {
      box.querySelectorAll("button").forEach(function (btn) {
        if (btn.dataset.pDotFixed === "1") return;
        if (btn.classList.contains("p-audio-smart-btn") || btn.classList.contains("p-spd-opt") || btn.classList.contains("p-hide-speedometer")) return;

        var rawTxt = (btn.textContent || "").trim();
        var aria = (btn.getAttribute("aria-label") || "") + " " + (btn.getAttribute("title") || "") + " " + (btn.className || "");
        var hasDataRate = btn.hasAttribute("data-rating") || btn.hasAttribute("data-rate") || btn.hasAttribute("data-level-rate");
        var isDotLabel = /(تقييم|rating|rate|أخضر|أصفر|أحمر|متقن|مراجعة|صعب|سهل|متوسط|hard|easy|medium|green|yellow|red|known)/i.test(aria);
        var hasOneDotChild = btn.children.length === 1 && !btn.querySelector("svg") && rawTxt.length === 0;

        if (!hasDataRate && !(rawTxt.length <= 2 && isDotLabel) && !hasOneDotChild) return;
        if (/^(star|نجمة|fav|حفظ|مفضلة|copy|نسخ|example|مثال|speak|نطق|صوت|استمع|audio|listen|reset|إعادة)$/i.test(rawTxt) || /نطق|صوت|استمع|نجمة|حفظ|مثال|تحديث|إعادة|speak|listen|star|fav|refresh|reload|example/i.test(aria)) return;

        var inner = btn.children.length === 1 ? btn.firstElementChild : null;
        if (hasDataRate || hasOneDotChild || (inner && inner.tagName !== "SVG")) {
          if (inner) {
            var bg = getComputedStyle(inner).backgroundColor || "";
            var looksColored = bg && bg !== "rgba(0, 0, 0, 0)" && bg !== "transparent";
            if (!hasDataRate && !looksColored && !isDotLabel) return;
            inner.classList.add("p-rate-dot-el");
          }
          btn.classList.add("p-rate-dot-btn");
          btn.dataset.pDotFixed = "1";
        }
      });
    });
  }

  function hideSpeedPopover() {
    if (speedPopoverEl) speedPopoverEl.hidden = true;
    speedPopoverAnchor = null;
  }

  function ensureSpeedPopover() {
    if (speedPopoverEl) return speedPopoverEl;
    var pop = document.createElement("div");
    pop.className = "p-speed-popover";
    pop.hidden = true;
    pop.setAttribute("role", "menu");

    var ttl = document.createElement("div");
    ttl.className = "p-speed-pop-title";
    ttl.textContent = t("سرعة النطق", "Speech speed");
    pop.appendChild(ttl);

    var row = document.createElement("div");
    row.className = "p-speed-pop-row";

    [0.5, 0.75, 1.0].forEach(function (spd) {
      var b = document.createElement("button");
      b.type = "button";
      b.className = "p-spd-opt";
      b.dataset.spd = String(spd);
      b.textContent = formatSpeedLabel(spd);
      b.addEventListener("click", function (ev) {
        ev.stopPropagation();
        setGlobalSpeed(spd);
        var sampleText = "hello";
        if (speedPopoverAnchor) {
          var card = speedPopoverAnchor.closest(".word-card, .flashcard, #pHeroSlotWotd, .p-hero-slot, section, .card");
          if (card) {
            var wEl = card.querySelector(".word-en, #flashcardEn, #wotdWord, h2, h3, strong");
            if (wEl && /^[A-Za-z][A-Za-z'\- ]{0,40}$/.test((wEl.textContent || "").trim())) {
              sampleText = (wEl.textContent || "").trim();
            }
          }
          var aRef = speedPopoverAnchor;
          aRef.classList.add("is-tap-glow");
          safeSetTimeout(function () { aRef.classList.remove("is-tap-glow"); }, 650);
        }
        hideSpeedPopover();
        speakTestSample(sampleText, spd);
      });
      row.appendChild(b);
    });

    pop.appendChild(row);
    pop.addEventListener("click", function (ev) { ev.stopPropagation(); });
    document.body.appendChild(pop);
    speedPopoverEl = pop;
    return pop;
  }

  function openSpeedPopoverAt(btn) {
    var pop = ensureSpeedPopover();
    speedPopoverAnchor = btn;
    var cur = getGlobalSpeed();
    pop.querySelectorAll(".p-spd-opt").forEach(function (b) {
      b.classList.toggle("is-active", Math.abs(Number(b.dataset.spd) - cur) < 0.02);
    });
    pop.hidden = false;
    var r = btn.getBoundingClientRect();
    var popW = pop.offsetWidth || 180;
    var popH = pop.offsetHeight || 68;
    var left = Math.min(Math.max(8, r.left + r.width / 2 - popW / 2), window.innerWidth - popW - 8);
    var top = r.top - popH - 8;
    if (top < 8) top = Math.min(window.innerHeight - popH - 8, r.bottom + 8);
    pop.style.left = left + "px";
    pop.style.top = top + "px";
  }

  function upgradeAudioButtons() {
    var scope = document.querySelectorAll("#homeView button, #levelView button, #lessonView button, #savedView button, #bookmarksView button, .word-card button, .flashcard button");
    scope.forEach(function (btn) {
      if (btn.closest(".b2-overlay, .p-quiet-overlay, #audioModal, .p-audio-panel-fix, .p-audio-overlay-fix, #pHomeQuickTools, .p-more-menu, .p-lesson-clean-bar, .p-unified-filter, .p-speed-popover, header, nav.bottom-nav, #bottomNav")) return;

      var txt = toEnDigits((btn.textContent || "").trim());
      var aria = (btn.getAttribute("aria-label") || "") + " " + (btn.getAttribute("title") || "") + " " + (btn.className || "") + " " + (btn.getAttribute("data-action") || "");

      if (!btn.classList.contains("p-audio-smart-btn") && !btn.classList.contains("p-spd-opt")) {
        var isSpeedVal = /^0?\.\d+\s*x$/i.test(txt) || /^x\s*0?\.\d+$/i.test(txt);
        var isSlowIcon = /\b(slow|slow-btn|speed-btn)\b/i.test(aria) || (/نطق بطيء|سرعة بطيئة|بطيء|slow\s*audio|slow\s*speak/i.test(aria) && txt.length <= 8);
        if (isSpeedVal || isSlowIcon) {
          btn.classList.add("p-hide-speedometer");
          btn.setAttribute("aria-hidden", "true");
          return;
        }
      }

      btn.querySelectorAll(".p-audio-spd-tag").forEach(function (tag) { tag.remove(); });
      if (btn.dataset.pAudioUpgraded === "1") return;
      if (txt.length > 14) return;
      if (/تلقائي|للكل|all|auto|مراجعة|صامت|copy|نسخ|example|مثال|star|نجمة|refresh|إعادة/i.test(txt + " " + aria)) return;
      if (!btn.querySelector("svg") && !/نطق|صوت|اسمع|speak|pronounc|listen/i.test(aria)) return;
      if (!/نطق|استماع|صوت|اسمع|speak|pronounc|listen|play|audio|speaker/i.test(aria)) return;
      if (btn.classList.contains("p-rate-dot-btn") || btn.classList.contains("p-hide-speedometer")) return;

      btn.dataset.pAudioUpgraded = "1";
      btn.classList.add("p-audio-smart-btn");
      if (!txt) btn.classList.add("is-icon-only-audio");
      btn.setAttribute("title", t("ضغطة للنطق — ضغطة مطوّلة لضبط سرعة النطق", "Tap to speak — hold for speech speed"));

      var fill = document.createElement("span");
      fill.className = "p-audio-fill";
      fill.setAttribute("aria-hidden", "true");
      btn.insertBefore(fill, btn.firstChild);

      var holdTimer = null, holdMoved = false, startX = 0, startY = 0;
      function cancelHold() {
        if (holdTimer) { clearTimeout(holdTimer); holdTimer = null; }
        btn.classList.remove("is-holding");
      }

      btn.addEventListener("pointerdown", function (ev) {
        if (ev.button && ev.button !== 0) return;
        holdMoved = false; startX = ev.clientX || 0; startY = ev.clientY || 0;
        btn.classList.add("is-holding");
        if (holdTimer) clearTimeout(holdTimer);
        holdTimer = safeSetTimeout(function () {
          holdTimer = null;
          btn.classList.remove("is-holding");
          if (holdMoved) return;
          suppressNextClick = true;
          try { if (navigator.vibrate) navigator.vibrate(15); } catch (e) {}
          openSpeedPopoverAt(btn);
        }, 450);
      });
      btn.addEventListener("pointermove", function (ev) {
        if (!holdTimer) return;
        if (Math.abs((ev.clientX || 0) - startX) > 14 || Math.abs((ev.clientY || 0) - startY) > 14) {
          holdMoved = true; cancelHold();
        }
      });
      btn.addEventListener("pointerup", cancelHold);
      btn.addEventListener("pointercancel", cancelHold);
      btn.addEventListener("pointerleave", cancelHold);
      btn.addEventListener("contextmenu", function (ev) {
        if (btn.classList.contains("is-holding") || suppressNextClick) ev.preventDefault();
      });

      btn.addEventListener("click", function (ev) {
        if (suppressNextClick) {
          suppressNextClick = false;
          ev.preventDefault();
          ev.stopPropagation();
          return;
        }
        btn.classList.add("is-tap-glow");
        safeSetTimeout(function () { btn.classList.remove("is-tap-glow"); }, 650);
      }, true);
    });
  }

  /* ============================================================
     9) إصلاح #audioModal وزر #closeAudioModalBtn بدون كسر [hidden] أبداً
     ============================================================ */
  function fixAudioControlSheet() {
    var am = document.getElementById("audioModal");
    if (!am) return;

    am.classList.add("p-audio-overlay-fix");
    var panel = am.querySelector(".modal, .modal-card, .modal-content, .sheet") || am.firstElementChild;
    if (panel) {
      panel.classList.add("p-audio-panel-fix");
      var closeBtn = document.getElementById("closeAudioModalBtn");
      var headCand = panel.querySelector(".modal-header, .sheet-header, header");
      if (!headCand && closeBtn) {
        var cur = closeBtn.parentElement;
        while (cur && cur !== panel && cur.parentElement !== panel) {
          cur = cur.parentElement;
        }
        if (cur && cur !== panel) headCand = cur;
      }
      if (headCand) headCand.classList.add("p-audio-head-sticky");

      if (closeBtn && closeBtn.dataset.pCloseBound !== "1") {
        closeBtn.dataset.pCloseBound = "1";
        closeBtn.addEventListener("click", function () {
          document.querySelectorAll(".p-dd-menu").forEach(function (m) { m.hidden = true; });
          document.querySelectorAll(".p-dd-wrap").forEach(function (w) { w.classList.remove("is-open"); });
          am.hidden = true;
        });
      }

      if (am.dataset.pBackdropBound !== "1") {
        am.dataset.pBackdropBound = "1";
        am.addEventListener("click", function (ev) {
          if (ev.target === am) {
            document.querySelectorAll(".p-dd-menu").forEach(function (m) { m.hidden = true; });
            am.hidden = true;
          }
        });
      }

      if (am.hidden) {
        am.dataset.pWasHidden = "1";
      } else if (am.dataset.pWasHidden !== "0") {
        am.dataset.pWasHidden = "0";
        panel.scrollTop = 0;
        am.scrollTop = 0;
      }
    }
  }

  function shouldDropUp(wrapEl) {
    if (!wrapEl) return false;
    var r = wrapEl.getBoundingClientRect();
    var inAudioSheet = Boolean(wrapEl.closest("#audioModal, .p-audio-panel-fix"));
    var bottomNav = document.querySelector("nav.bottom-nav, #bottomNav, .bottom-nav, .audio-player-bar, .mini-player");
    var bottomReserve = bottomNav && isVisible(bottomNav) ? (bottomNav.getBoundingClientRect().height + 16) : 24;
    if (inAudioSheet) bottomReserve = Math.max(bottomReserve, 120);
    return (window.innerHeight - r.bottom - bottomReserve) < 230 && r.top > 180;
  }

  function upgradeSelect(sel) {
    if (!sel || !sel.parentElement || sel.dataset.pUpgraded === "1" || sel.multiple || sel.size > 1) return;
    sel.dataset.pUpgraded = "1";
    sel.style.display = "none";

    var wrap = document.createElement("div"); wrap.className = "p-dd-wrap";
    var btn = document.createElement("button"); btn.type = "button"; btn.className = "p-dd-btn"; btn.setAttribute("aria-expanded", "false");
    var lbl = document.createElement("span"), arrow = document.createElement("span");
    arrow.textContent = "▾";
    btn.appendChild(lbl); btn.appendChild(arrow);

    var menu = document.createElement("div"); menu.className = "p-dd-menu"; menu.hidden = true;

    function rebuild() {
      while (menu.firstChild) menu.removeChild(menu.firstChild);
      var cur = sel.options[sel.selectedIndex];
      lbl.textContent = cur ? toEnDigits(cur.textContent) : "";
      Array.prototype.slice.call(sel.options).forEach(function (opt, idx) {
        var it = document.createElement("button");
        it.type = "button";
        it.className = "p-dd-item" + (idx === sel.selectedIndex ? " is-selected" : "");
        it.textContent = toEnDigits(opt.textContent);
        it.addEventListener("click", function () {
          sel.selectedIndex = idx;
          sel.dispatchEvent(new Event("change", { bubbles: true }));
          rebuild();
          menu.hidden = true;
          wrap.classList.remove("is-open");
          btn.setAttribute("aria-expanded", "false");
        });
        menu.appendChild(it);
      });
    }

    btn.addEventListener("click", function (ev) {
      ev.stopPropagation();
      var willOpen = menu.hidden;
      document.querySelectorAll(".p-dd-menu").forEach(function (m) { m.hidden = true; });
      document.querySelectorAll(".p-dd-wrap").forEach(function (w) { w.classList.remove("is-open"); });
      document.querySelectorAll(".p-dd-btn").forEach(function (b) { b.setAttribute("aria-expanded", "false"); });
      if (willOpen) {
        rebuild();
        wrap.classList.toggle("is-dropup", shouldDropUp(wrap));
        wrap.classList.add("is-open");
        menu.hidden = false;
        btn.setAttribute("aria-expanded", "true");
      }
    });

    sel.parentElement.insertBefore(wrap, sel.nextSibling);
    wrap.appendChild(btn); wrap.appendChild(menu);
    sel._pRebuild = rebuild;
    rebuild();
    sel.addEventListener("change", rebuild);
  }

  function upgradeAllSelects() {
    document.querySelectorAll("select").forEach(function (sel) {
      if (sel.dataset.pUpgraded === "1") {
        if (typeof sel._pRebuild === "function") sel._pRebuild();
      } else {
        upgradeSelect(sel);
      }
    });
  }

  /* ============================================================
     10) الصفحة الرئيسية + مدخل صالة المراجعة الصامتة
     ============================================================ */
  function findHomeRoot() {
    return document.getElementById("homeView") || document.querySelector("main");
  }

  function hasSearchInput(el) {
    return Boolean(el && el.querySelector('input[type="search"], input[placeholder*="بحث"], input[placeholder*="Search"], input[placeholder*="ابحث"]'));
  }

  function countMistakenWords() {
    var seen = {};
    try {
      var st = (window.VocabB2 && window.VocabB2.getState) ? window.VocabB2.getState() : null;
      if (st && st.mistakes) {
        Object.keys(st.mistakes).forEach(function (k) { if (Number(st.mistakes[k]) > 0) seen[k] = true; });
      }
      var local = JSON.parse(localStorage.getItem("vocab_word_stats_v1") || "{}");
      if (local && typeof local === "object") {
        Object.keys(local).forEach(function (k) { if (local[k] && Number(local[k].bad) > 0) seen[k] = true; });
      }
    } catch (e) {}
    return Object.keys(seen).length;
  }

  function findHeadingCard(home, patterns, excludeNodes) {
    if (!home) return null;
    var candidates = home.querySelectorAll("h1, h2, h3, h4, strong, span, div, p, label");
    for (var i = 0; i < candidates.length; i++) {
      var node = candidates[i];
      if (node.closest("#levelsGrid, #lessonsGrid, #pHomeQuickTools, #pWelcomeBanner, #pGoalBanner, #pOfflineBar, .b2-overlay, .p-quiet-overlay")) continue;
      if (node.children.length > 2) continue;
      var txt = (node.textContent || "").trim();
      if (!txt || txt.length > 52) continue;
      var matched = false;
      for (var p = 0; p < patterns.length; p++) { if (patterns[p].test(txt)) { matched = true; break; } }
      if (!matched) continue;
      var cur = node, chosen = null;
      while (cur && cur !== home && cur !== document.body && cur.tagName !== "MAIN") {
        if (excludeNodes && excludeNodes.indexOf(cur) !== -1) break;
        if (cur.id === "pHeroPair" || cur.id === "pHeroSlotWotd" || cur.id === "pHeroSlotDaily") break;
        if (cur.querySelector("#levelsGrid") || cur.querySelector("#lessonsGrid")) break;
        var cls = String(cur.className || "");
        if (cur.tagName === "SECTION" || cur.tagName === "ARTICLE" || /\b(card|panel|box|widget|search-wrap|search-box|hero)\b/i.test(cls)) chosen = cur;
        if (cur.parentElement === home) { if (!chosen) chosen = cur; break; }
        cur = cur.parentElement;
      }
      if (chosen && (chosen.textContent || "").length < 900) return chosen;
    }
    return null;
  }

  function collapseEmptyContainers(home) {
    if (!home) return;
    Array.prototype.slice.call(home.querySelectorAll("div, section")).forEach(function (box) {
      if (box === home || box.id === "levelsGrid" || box.id === "pHeroPair" || box.id === "pHeroSlotWotd" || box.id === "pHeroSlotDaily" || box.id === "pHomeQuickTools" || box.id === "pWelcomeBanner" || box.id === "pGoalBanner") return;
      if (box.closest("#levelsGrid, #lessonsGrid, #pHeroPair, #pHomeQuickTools")) return;
      var kids = Array.prototype.slice.call(box.children);
      if (!kids.length) return;
      var visibleKids = kids.filter(function (k) { return !k.classList.contains("p-clean-hidden") && !k.hidden; });
      var hadHidden = kids.some(function (k) { return k.classList.contains("p-clean-hidden") || k.hidden; });
      if (visibleKids.length === 0 && hadHidden && !hasSearchInput(box) && !(box.textContent || "").trim()) box.classList.add("p-clean-hidden");
      else if (visibleKids.length === 1 && (hadHidden || box.classList.contains("two-col")) && getComputedStyle(box).display === "grid") {
        box.classList.add("p-collapse-grid");
        visibleKids[0].classList.add("p-hero-single");
      }
    });
  }

  function cleanHome(protectedNodes) {
    var home = findHomeRoot();
    if (!home) return;
    var hideTargets = [
      "ملخص آخر 7 أيام", "خريطة النشاط (30 يوم)", "دقة الاختبارات وأكثر الكلمات خطأ",
      "اختبار سريع", "تحدي السرعة (5ث)",
      "Last 7 Days", "Activity Heatmap (30d)", "Quiz Accuracy & Top Mistakes",
      "Quick Quiz", "Speed (5s)"
    ];
    Array.prototype.slice.call(home.querySelectorAll("section, .card, .panel, .quick-quiz-bar")).forEach(function (el) {
      if (el.id === "levelsGrid" || el.id === "pHeroPair" || el.id === "pHomeQuickTools" || el.id === "pWelcomeBanner" || el.id === "pGoalBanner") return;
      if (el.classList.contains("collections-card") || el.querySelector(".collections-card, #reviewQueueBtn, #quickAccessIntro")) {
        el.classList.remove("p-clean-hidden");
        return;
      }
      if (el.querySelector("#levelsGrid") || el.querySelector("#lessonsGrid") || hasSearchInput(el)) return;
      if (protectedNodes && protectedNodes.some(function (pn) { return pn && (pn === el || el.contains(pn) || pn.contains(el)); })) return;
      var txt = (el.textContent || "").trim();
      if (!txt || txt.length >= 420 || /كلمة اليوم|مهمة اليوم|بحث فوري|Word of the Day|Daily Task/i.test(txt)) return;
      for (var i = 0; i < hideTargets.length; i++) if (txt.indexOf(hideTargets[i]) !== -1) { el.classList.add("p-clean-hidden"); break; }
    });
  }

  function hideLegacyQuizBar() {
    var keys = [
      "اختبار سريع", "عربي - إنجليزي", "استماع فقط", "إكمال الفراغ", "المطابقة (30ث)", "إملاء صوتي", "تحدي السرعة (5ث)",
      "Quick Quiz", "Arabic - English", "Audio Only", "Fill Blank", "Match (30s)", "Dictation", "Speed (5s)"
    ];
    Array.prototype.slice.call(document.querySelectorAll("div, section, nav, .quick-quiz-bar, .filter-bar")).forEach(function (el) {
      if (el.id === "levelsGrid" || el.id === "homeView" || el.id === "levelView" || el.id === "lessonView" || el.id === "pHeroPair" || el.id === "pHomeQuickTools" || el.id === "audioModal") return;
      if (el.tagName === "MAIN" || el.tagName === "BODY") return;
      if (el.querySelector("#levelsGrid") || el.querySelector("#lessonsGrid") || hasSearchInput(el)) return;
      var txt = (el.textContent || "").trim();
      if (!txt || txt.length > 380) return;
      var hits = 0;
      for (var i = 0; i < keys.length; i++) if (txt.indexOf(keys[i]) !== -1) hits++;
      if (hits >= 3) el.classList.add("p-clean-hidden");
    });
  }

  function mountHomeQuickTools(home, insertAfterEl) {
    if (!home) return;
    var oldCopy = document.getElementById("pCopyHardBtn");
    if (oldCopy) oldCopy.remove();

    var bar = document.getElementById("pHomeQuickTools");
    if (!bar) {
      bar = document.createElement("div"); bar.id = "pHomeQuickTools";
      var quietBtn = document.createElement("button"); quietBtn.type = "button"; quietBtn.id = "pOpenQuietBtn";
      var textBox = document.createElement("span");
      var ttl = document.createElement("span"); ttl.className = "p-quiet-entry-title";
      var sub = document.createElement("span"); sub.className = "p-quiet-entry-sub";
      textBox.appendChild(ttl); textBox.appendChild(sub);
      var badge = document.createElement("span"); badge.id = "pQuietMistakeBadge"; badge.className = "p-quiet-entry-badge p-ltr-num";
      quietBtn.appendChild(textBox); quietBtn.appendChild(badge);
      quietBtn.addEventListener("click", function () {
        if (window.VocabStudyEngine && typeof window.VocabStudyEngine.openQuietReview === "function") {
          window.VocabStudyEngine.openQuietReview();
        } else {
          showBackToast(t("افتح أي مستوى أولاً ثم أعد المحاولة", "Open a level first, then try again"));
        }
      });
      bar.appendChild(quietBtn);
    }

    var qTtl = bar.querySelector(".p-quiet-entry-title");
    if (qTtl) qTtl.textContent = t("المراجعة الصامتة قبل النوم", "Quiet Bedtime Review");
    var qSub = bar.querySelector(".p-quiet-entry-sub");
    if (qSub) qSub.textContent = t("تعرّف على الكلمات التي أخطأت فيها وراجعها بهدوء", "Review the exact words you missed calmly");

    var bdg = bar.querySelector("#pQuietMistakeBadge");
    if (bdg) {
      var cnt = countMistakenWords();
      bdg.classList.toggle("is-clean", cnt === 0);
      bdg.textContent = cnt > 0 ? toEnDigits(cnt + t(" للمراجعة", " to review")) : t("سجلك نظيف", "All clear");
    }

    if (insertAfterEl && insertAfterEl.parentElement === home) {
      if (bar.previousElementSibling !== insertAfterEl) home.insertBefore(bar, insertAfterEl.nextSibling);
    } else if (bar.parentElement !== home) {
      home.appendChild(bar);
    }
  }

  function arrangeHomeLayout() {
    var home = findHomeRoot();
    if (!home || !isVisible(home)) return;
    var curLang = isEn() ? "en" : "ar";
    var existingPair = document.getElementById("pHeroPair");
    var existingQuick = document.getElementById("pHomeQuickTools");
    if (home.dataset.pHomeArranged === "1" && existingPair && existingPair.isConnected && existingQuick && existingQuick.isConnected && homeLayoutLang === curLang) {
      mountHomeQuickTools(home, existingPair);
      return;
    }

    var searchCard = document.querySelector(".p-search-top") || findHeadingCard(home, [/بحث فوري شامل/, /بحث فوري/, /Global Search/i, /Instant Search/i]);
    if (!searchCard) {
      var anySearch = home.querySelector('input[type="search"], input[placeholder*="بحث"], input[placeholder*="Search"], input[placeholder*="ابحث"]');
      if (anySearch && !anySearch.closest("#levelsGrid, #lessonsGrid, .b2-overlay")) {
        var sc = anySearch;
        while (sc && sc.parentElement && sc.parentElement !== home) {
          if (/\b(card|panel|search)\b/i.test(String(sc.className || "")) && (sc.textContent || "").length < 300) break;
          sc = sc.parentElement;
        }
        if (sc && sc !== home) searchCard = sc;
      }
    }

    var wotdCard = document.querySelector("#pHeroSlotWotd > *") || findHeadingCard(home, [/^كلمة اليوم/, /كلمة اليوم/, /Word of the Day/i], [searchCard]);
    var dailyCard = document.querySelector("#pHeroSlotDaily > *") || findHeadingCard(home, [/مهمة اليوم السريعة/, /مهمة اليوم/, /Quick Daily Task/i, /Daily Task/i], [searchCard, wotdCard]);
    if (wotdCard && dailyCard && (wotdCard === dailyCard || wotdCard.contains(dailyCard))) dailyCard = null;

    cleanHome([searchCard, wotdCard, dailyCard]);
    hideLegacyQuizBar();

    var welcome = document.getElementById("pWelcomeBanner");
    var goal = document.getElementById("pGoalBanner");
    var topCursor = null;
    if (welcome && welcome.parentElement === home) topCursor = welcome;
    if (goal && goal.parentElement === home && !goal.hidden) topCursor = goal;

    if (searchCard && !searchCard.classList.contains("p-clean-hidden")) {
      searchCard.classList.add("p-search-top");
      if (topCursor) {
        if (searchCard.parentElement !== home || searchCard.previousElementSibling !== topCursor) home.insertBefore(searchCard, topCursor.nextSibling);
      } else if (searchCard.parentElement !== home || home.firstElementChild !== searchCard) {
        home.insertBefore(searchCard, home.firstElementChild);
      }
      topCursor = searchCard;
    }

    if (wotdCard || dailyCard) {
      var pair = document.getElementById("pHeroPair");
      var slotWotd = document.getElementById("pHeroSlotWotd");
      var slotDaily = document.getElementById("pHeroSlotDaily");
      if (!pair) {
        pair = document.createElement("div"); pair.id = "pHeroPair"; pair.className = "p-hero-pair";
        slotWotd = document.createElement("div"); slotWotd.id = "pHeroSlotWotd"; slotWotd.className = "p-hero-slot";
        slotDaily = document.createElement("div"); slotDaily.id = "pHeroSlotDaily"; slotDaily.className = "p-hero-slot";
        pair.appendChild(slotWotd); pair.appendChild(slotDaily);
      }
      if (topCursor) {
        if (pair.parentElement !== home || pair.previousElementSibling !== topCursor) home.insertBefore(pair, topCursor.nextSibling);
      } else if (pair.parentElement !== home) {
        home.insertBefore(pair, home.firstElementChild);
      }

      if (wotdCard && wotdCard.parentElement !== slotWotd) {
        var oldWP = wotdCard.parentElement;
        wotdCard.classList.remove("p-clean-hidden");
        slotWotd.appendChild(wotdCard);
        if (oldWP && oldWP !== home && oldWP !== pair) {
          var remW = Array.prototype.slice.call(oldWP.children).filter(function (c) { return !c.classList.contains("p-clean-hidden") && !c.hidden && (c.textContent || "").trim() !== ""; });
          if (remW.length === 0) {
            oldWP.classList.add("p-clean-hidden");
          } else if (remW.length === 1) {
            oldWP.classList.remove("p-clean-hidden");
            oldWP.classList.add("p-collapse-grid");
            remW[0].classList.add("p-hero-single");
          }
        }
      }
      if (dailyCard && dailyCard.parentElement !== slotDaily) {
        var oldDP = dailyCard.parentElement;
        dailyCard.classList.remove("p-clean-hidden");
        slotDaily.appendChild(dailyCard);
        if (oldDP && oldDP !== home && oldDP !== pair) {
          var remD = Array.prototype.slice.call(oldDP.children).filter(function (c) { return !c.classList.contains("p-clean-hidden") && !c.hidden && (c.textContent || "").trim() !== ""; });
          if (remD.length === 0) oldDP.classList.add("p-clean-hidden");
        }
      }

      var hasW = slotWotd.children.length > 0;
      var hasD = slotDaily.children.length > 0;
      slotWotd.hidden = !hasW;
      slotDaily.hidden = !hasD;
      pair.classList.toggle("is-single", !(hasW && hasD));
      topCursor = pair;
    }
    home.dataset.pHomeArranged = "1";
    homeLayoutLang = curLang;

    mountHomeQuickTools(home, topCursor);
    collapseEmptyContainers(home);
  }

  /* ============================================================
     11) شريط الدرس + صف الفلاتر + الوضع المضغوط الموحّد بالأعمدة (.p-cg-ready)
     ============================================================ */
  function getSavedFilter() {
    try {
      var f = localStorage.getItem(FILTER_KEY) || "all";
      if (f === "hard" || f === "new" || f === "all") return f;
    } catch (e) {}
    return "all";
  }

  function setSavedFilter(val) {
    var f = (val === "hard" || val === "new") ? val : "all";
    try { localStorage.setItem(FILTER_KEY, f); } catch (e) {}
    lastFilterSig = "";
    runDomWrite(applyLessonUnifiedFilter);
  }

  function isCardViewActive(lv) {
    if (!lv) return false;
    var fc = lv.querySelector(".flashcard, #flashcardWrap");
    if (fc && isVisible(fc)) return true;
    var tabs = lv.querySelectorAll(".lesson-tab, [role='tab']");
    for (var i = 0; i < tabs.length; i++) {
      var txt = (tabs[i].textContent || "").trim();
      if (/بطاقات|flashcard/i.test(txt) && (tabs[i].classList.contains("is-active") || tabs[i].getAttribute("aria-selected") === "true")) return true;
    }
    return false;
  }

  function findLessonButtonByRegex(lv, re, excludeBar) {
    var btns = lv.querySelectorAll("button");
    for (var i = 0; i < btns.length; i++) {
      var b = btns[i];
      if (excludeBar && (b.closest(".p-lesson-clean-bar") || b.closest(".p-unified-filter") || b.closest(".word-card") || b.closest(".flashcard"))) continue;
      if (re.test((b.textContent || "").trim())) return b;
    }
    return null;
  }

  function fixFilterRowWrap(lv) {
    if (!lv) return;
    var groups = lv.querySelectorAll("div, nav, section");
    for (var i = 0; i < groups.length; i++) {
      var g = groups[i];
      if (g.id === "pLessonCleanBar" || g.id === "pUnifiedFilter" || g.id === "b2LessonBar") continue;
      if (g.querySelector(".word-card, .flashcard, #wordsList, #wordsGrid, input")) continue;
      var btns = Array.prototype.slice.call(g.children).filter(function (c) { return c.tagName === "BUTTON"; });
      if (btns.length < 4 || btns.length > 10) continue;
      var txt = g.textContent || "";
      if (/لم أدرسها|محفوظة|للمراجعة/.test(txt) || g.querySelector(".filter-pill")) {
        g.classList.add("p-filter-row-nowrap");
      }
    }
  }

  function markAncestorsUnwrap(card, target) {
    if (!target || target === card) return;
    var cur = target.parentElement;
    while (cur && cur !== card) {
      cur.classList.add("p-cg-unwrap");
      cur = cur.parentElement;
    }
  }

  function prepareCompactGridCards(lv) {
    if (!lv) return;
    var cards = lv.querySelectorAll(".word-card");
    cards.forEach(function (card) {
      if (card.dataset.pCgPrepared === "1") return;

      var wordEl = card.querySelector(".word-en");
      var arEl = card.querySelector(".word-ar");
      var posEl = card.querySelector("[class*='pos-tag'], [class*='pos-badge'], .pos, .word-pos");
      var audioBtn = card.querySelector(".p-audio-smart-btn");
      var starBtn = null;
      var exBtn = null;
      var dotBtns = [];

      var allEls = card.querySelectorAll("span, div, strong, h3, p, em, small");
      for (var i = 0; i < allEls.length; i++) {
        var e = allEls[i];
        if (e.closest("button")) continue;
        if (e.children.length > 0) continue;
        var tx = (e.textContent || "").trim();
        if (!tx) continue;

        if (!wordEl && /^[A-Za-z][A-Za-z'\- ]{0,40}$/.test(tx) && !/^(noun|verb|adj|adv|interj|prep|conj|pron|det|num|phrase|expr|n\.|v\.|adj\.|adv\.)$/i.test(tx)) {
          wordEl = e;
        } else if (!posEl && /^(noun|verb|adj|adv|interj|prep|conj|pron|det|num|phrase|expr|n\.|v\.|adj\.|adv\.)$/i.test(tx)) {
          posEl = e;
        } else if (!arEl && /[\u0600-\u06FF]/.test(tx) && !/^(مثال|متقنة|مراجعة|جديدة|حفظ|نسخ)$/.test(tx)) {
          arEl = e;
        }
      }

      card.querySelectorAll("button").forEach(function (btn) {
        if (btn.classList.contains("p-hide-speedometer")) return;
        var tx = (btn.textContent || "").trim();
        var meta = (btn.getAttribute("aria-label") || "") + " " + (btn.getAttribute("title") || "") + " " + (btn.className || "");

        if (btn.classList.contains("p-rate-dot-btn") || btn.hasAttribute("data-rating") || btn.hasAttribute("data-rate")) {
          dotBtns.push(btn);
          return;
        }
        if (!audioBtn && (btn.classList.contains("p-audio-smart-btn") || /نطق|صوت|اسمع|speak|listen|audio|pronounc/i.test(meta))) {
          audioBtn = btn;
          return;
        }
        if (!starBtn && (/نجمة|مفضلة|حفظ|star|fav|bookmark|save/i.test(meta) || /^[★☆]$/.test(tx) || Boolean(btn.querySelector("svg polygon")))) {
          starBtn = btn;
          return;
        }
        if (!exBtn && (/^مثال$|^example$/i.test(tx) || /مثال|example/i.test(meta))) {
          exBtn = btn;
          return;
        }
      });

      if (!wordEl || !arEl) return;

      /* جمع نقاط التقييم الثلاث في حاوية واحدة لعمود النقاط */
      var dotsWrap = null;
      if (dotBtns.length >= 2) {
        var commonParent = dotBtns[0].parentElement;
        var allSame = dotBtns.every(function (d) { return d.parentElement === commonParent; });
        if (allSame && commonParent && commonParent !== card) {
          var nonDotKids = Array.prototype.slice.call(commonParent.children).filter(function (c) {
            return dotBtns.indexOf(c) === -1 && !c.classList.contains("p-hide-speedometer");
          });
          if (nonDotKids.length === 0) {
            dotsWrap = commonParent;
          }
        }
        if (!dotsWrap && allSame && commonParent) {
          dotsWrap = document.createElement("span");
          commonParent.insertBefore(dotsWrap, dotBtns[0]);
          dotBtns.forEach(function (d) { dotsWrap.appendChild(d); });
        }
      }

      wordEl.classList.add("p-cg-word");
      arEl.classList.add("p-cg-ar");
      if (posEl) posEl.classList.add("p-cg-pos");
      if (audioBtn) audioBtn.classList.add("p-cg-audio");
      if (starBtn) starBtn.classList.add("p-cg-star");
      if (exBtn) exBtn.classList.add("p-cg-ex");
      if (dotsWrap) dotsWrap.classList.add("p-cg-dots");

      [wordEl, arEl, posEl, audioBtn, starBtn, exBtn, dotsWrap].forEach(function (slot) {
        markAncestorsUnwrap(card, slot);
      });

      /* إخفاء أي عنصر ثانوي خارج الأعمدة السبعة داخل الوضع المضغوط فقط لمنع اختلال المحاذاة */
      var allDesc = card.querySelectorAll("*");
      for (var dIdx = 0; dIdx < allDesc.length; dIdx++) {
        var node = allDesc[dIdx];
        if (node.closest(".p-cg-word, .p-cg-ar, .p-cg-pos, .p-cg-audio, .p-cg-star, .p-cg-ex, .p-cg-dots")) continue;
        if (node.classList.contains("p-cg-unwrap")) continue;
        node.classList.add("p-cg-hide");
      }

      card.classList.add("p-cg-ready");
      card.dataset.pCgPrepared = "1";
    });
  }

  function syncCompactMode() {
    var lv = document.getElementById("lessonView");
    if (!lv || !isVisible(lv) || isCardViewActive(lv)) {
      document.body.classList.remove("p-compact-mode");
      return;
    }
    var listEl = lv.querySelector("#wordsList, #wordsGrid, .words-list, .word-list");
    var hasCompactCls = Boolean(
      lv.classList.contains("compact") ||
      lv.classList.contains("is-compact") ||
      lv.classList.contains("compact-view") ||
      lv.getAttribute("data-compact") === "true" ||
      (listEl && (listEl.classList.contains("compact") || listEl.classList.contains("is-compact") || listEl.classList.contains("compact-view") || listEl.getAttribute("data-compact") === "true")) ||
      lv.querySelector(".word-card.compact, .word-card.is-compact")
    );
    var btnCompact = findLessonButtonByRegex(lv, /عرض مضغوط|عرض عادي|compact/i, true);
    if (btnCompact && btnCompact.dataset.pCompactHooked !== "1") {
      btnCompact.dataset.pCompactHooked = "1";
      btnCompact.addEventListener("click", function () {
        safeSetTimeout(function () { runDomWrite(syncCompactMode); }, 60);
      });
    }
    var btnPressed = Boolean(btnCompact && (btnCompact.classList.contains("is-active") || btnCompact.classList.contains("active") || btnCompact.getAttribute("aria-pressed") === "true" || /عرض عادي|normal view/i.test((btnCompact.textContent || "").trim())));
    var active = hasCompactCls || btnPressed;
    document.body.classList.toggle("p-compact-mode", active);
    if (active) prepareCompactGridCards(lv);
  }

  function organizeLessonToolbar() {
    var lv = document.getElementById("lessonView");
    if (!lv || !isVisible(lv)) {
      document.body.classList.remove("p-compact-mode");
      return;
    }

    var dedupeSel = "#focusModeBtn, #resetLessonBtn, #completeLessonBtn, #wordFilterPills, #peekToggleBtn, #compactToggleBtn, #exportLessonAnkiBtn, #printLessonBtn, #startListenBtn";
    lv.querySelectorAll(".p-moved-hidden").forEach(function (el) {
      if (el.id !== "b2LessonBar" && !el.matches(".lesson-tabs, .lesson-filters, .filter-bar") && !el.matches(dedupeSel)) {
        el.classList.remove("p-moved-hidden");
      }
    });

    var rawBar = document.getElementById("b2LessonBar");
    if (rawBar && !rawBar.classList.contains("p-moved-hidden")) rawBar.classList.add("p-moved-hidden");

    lv.querySelectorAll(dedupeSel).forEach(function (el) {
      el.classList.add("p-moved-hidden");
    });

    lv.querySelectorAll(".lesson-tabs, .lesson-filters, .filter-bar").forEach(function (el) {
      if (el.id === "pLessonCleanBar" || el.id === "pUnifiedFilter") return;
      if (el.querySelector(".word-card, .flashcard, #wordsList, #wordsGrid, #lessonTitle")) return;
      el.classList.add("p-moved-hidden");
    });

    fixFilterRowWrap(lv);
    syncCompactMode();

    var btnStartQuiz = findLessonButtonByRegex(lv, /ابدأ أسئلة|start quiz/i, true);
    var btnCardsTab = findLessonButtonByRegex(lv, /بطاقات سريعة|بطاقات|flashcard/i, true);
    var btnWordsTab = findLessonButtonByRegex(lv, /^الكلمات$|^words$/i, true);
    var btnSmartShuffle = findLessonButtonByRegex(lv, /خلط ذكي|smart shuffle/i, true);
    var btnSelectWords = findLessonButtonByRegex(lv, /تحديد كلمات|select words/i, true);
    var btnSkills40 = findLessonButtonByRegex(lv, /المهارات \(40\)|skills \(40\)/i, true);
    var btnAutoAudio = findLessonButtonByRegex(lv, /الاستماع التلقائي|استماع تلقائي|auto audio/i, true);
    var btnQuiet = findLessonButtonByRegex(lv, /مراجعة صامتة|quiet review/i, true);
    var btnRoleplay = findLessonButtonByRegex(lv, /أدوار ولعب|role/i, true);
    var btnDictation = findLessonButtonByRegex(lv, /إملاء المعاني|املاء المعاني|إخفاء المعاني|dictat/i, true);
    var btnCompact = findLessonButtonByRegex(lv, /عرض مضغوط|عرض عادي|compact/i, true);
    var btnListenAll = findLessonButtonByRegex(lv, /استماع الكل|استمع للكل|listen all/i, true);
    var btnExport = findLessonButtonByRegex(lv, /تصدير الدرس|Anki CSV|export/i, true);
    var btnPrint = findLessonButtonByRegex(lv, /طباعة|PDF/i, true);
    var btnResetLesson = findLessonButtonByRegex(lv, /تصفير الدرس|reset/i, true);
    var btnComplete = findLessonButtonByRegex(lv, /إتمام الدرس|complete/i, true);
    var btnNativeFocus = findLessonButtonByRegex(lv, /وضع التركيز|focus/i, true);

    var cardsActive = isCardViewActive(lv);

    var bar = document.getElementById("pLessonCleanBar");
    if (!bar) {
      bar = document.createElement("div"); bar.id = "pLessonCleanBar"; bar.className = "p-lesson-clean-bar";
      var quizB = document.createElement("button"); quizB.type = "button"; quizB.id = "pCleanQuizBtn"; quizB.className = "p-primary-soft";
      var modeB = document.createElement("button"); modeB.type = "button"; modeB.id = "pCleanCardsBtn";
      var moreWrap = document.createElement("div"); moreWrap.className = "p-more-wrap";
      var moreB = document.createElement("button"); moreB.type = "button"; moreB.id = "pCleanMoreBtn"; moreB.className = "p-more-btn";
      moreB.setAttribute("aria-expanded", "false"); moreB.textContent = t("المزيد ▾", "More ▾");
      var menu = document.createElement("div"); menu.id = "pCleanMoreMenu"; menu.className = "p-more-menu"; menu.hidden = true;
      moreB.addEventListener("click", function (ev) {
        ev.stopPropagation(); lessonMoreOpen = !lessonMoreOpen;
        menu.hidden = !lessonMoreOpen;
        moreB.setAttribute("aria-expanded", lessonMoreOpen ? "true" : "false");
      });
      moreWrap.appendChild(moreB); moreWrap.appendChild(menu);
      bar.appendChild(quizB); bar.appendChild(modeB); bar.appendChild(moreWrap);
    }

    var qBtn = bar.querySelector("#pCleanQuizBtn");
    qBtn.textContent = t("ابدأ أسئلة", "Start Quiz");
    var moreBtnEl = bar.querySelector("#pCleanMoreBtn");
    if (moreBtnEl) moreBtnEl.textContent = t("المزيد ▾", "More ▾");
    qBtn.onclick = function () {
      if (window.VocabStudyEngine && typeof window.VocabStudyEngine.openCountLaunchModal === "function") {
        window.VocabStudyEngine.openCountLaunchModal(null, t("تدريب الدرس (اختر العدد)", "Lesson Practice"), false);
      } else if (btnStartQuiz) btnStartQuiz.click();
    };

    var cBtn = bar.querySelector("#pCleanCardsBtn");
    cBtn.textContent = cardsActive ? t("الكلمات", "Words") : t("البطاقات", "Cards");
    cBtn.onclick = function () {
      if (cardsActive && btnWordsTab) btnWordsTab.click();
      else if (!cardsActive && btnCardsTab) btnCardsTab.click();
      safeSetTimeout(function () { runDomWrite(function () { organizeLessonToolbar(); syncFocusMode(); }); }, 90);
    };

    var menuEl = bar.querySelector("#pCleanMoreMenu");
    if (!lessonMoreOpen) menuEl.hidden = true;
    while (menuEl.firstChild) menuEl.removeChild(menuEl.firstChild);

    function addMenuEntry(label, onClick) {
      var it = document.createElement("button"); it.type = "button"; it.className = "p-more-item"; it.textContent = label;
      it.addEventListener("click", function (ev) {
        ev.stopPropagation(); lessonMoreOpen = false; menuEl.hidden = true;
        var mb = bar.querySelector("#pCleanMoreBtn"); if (mb) mb.setAttribute("aria-expanded", "false");
        onClick();
      });
      menuEl.appendChild(it);
    }
    function addSep() { var sep = document.createElement("div"); sep.className = "p-more-sep"; menuEl.appendChild(sep); }

    addMenuEntry(t("خلط ذكي (الأصعب أولاً)", "Smart Shuffle"), function () {
      if (btnSmartShuffle) btnSmartShuffle.click();
      else if (window.VocabStudyEngine && window.VocabStudyEngine.openCountLaunchModal) window.VocabStudyEngine.openCountLaunchModal(null, t("خلط ذكي", "Smart Shuffle"), true);
    });
    addMenuEntry(t("تحديد كلمات معيّنة", "Select Specific Words"), function () {
      if (btnSelectWords) btnSelectWords.click();
      else if (window.VocabStudyEngine && window.VocabStudyEngine.openWordPicker) window.VocabStudyEngine.openWordPicker();
    });
    addMenuEntry(t("المهارات وطرق الأسئلة (40)", "Skills & Methods (40)"), function () {
      if (btnSkills40) btnSkills40.click();
      else if (window.VocabStudyEngine && window.VocabStudyEngine.openMethodsManager) window.VocabStudyEngine.openMethodsManager();
    });
    addSep();
    addMenuEntry(t("الاستماع التلقائي والتكرار", "Auto Audio & Repeat"), function () {
      if (btnAutoAudio) btnAutoAudio.click();
      else if (window.VocabStudyEngine && window.VocabStudyEngine.openSmartReview) window.VocabStudyEngine.openSmartReview();
    });
    addMenuEntry(t("المراجعة الصامتة قبل النوم", "Quiet Bedtime Review"), function () {
      if (btnQuiet) btnQuiet.click();
      else if (window.VocabStudyEngine && window.VocabStudyEngine.openQuietReview) window.VocabStudyEngine.openQuietReview();
    });
    if (btnListenAll) addMenuEntry(t("استماع الكل", "Listen to All"), function () { btnListenAll.click(); });
    addSep();
    if (btnRoleplay) addMenuEntry(t("أدوار ولعب", "Roleplay"), function () { btnRoleplay.click(); });
    if (btnDictation) addMenuEntry(t("إخفاء / إملاء المعاني", "Hide / Dictate Meanings"), function () { btnDictation.click(); });
    if (btnCompact) addMenuEntry(t("عرض مضغوط / عادي", "Compact / Normal View"), function () {
      btnCompact.click();
      safeSetTimeout(function () { runDomWrite(syncCompactMode); }, 80);
    });
    if (btnNativeFocus) addMenuEntry(t("وضع التركيز", "Focus Mode"), function () { btnNativeFocus.click(); });
    if (btnExport) addMenuEntry(t("تصدير Anki CSV", "Export CSV"), function () { btnExport.click(); });
    if (btnPrint) addMenuEntry(t("طباعة / PDF", "Print / PDF"), function () { btnPrint.click(); });
    if (btnResetLesson) addMenuEntry(t("تصفير الدرس", "Reset Lesson"), function () { btnResetLesson.click(); });
    if (btnComplete) addMenuEntry(t("إتمام الدرس", "Mark Complete"), function () { btnComplete.click(); });

    var headerRow = null;
    var titleEl = document.getElementById("lessonTitle") || lv.querySelector("h2");
    if (titleEl) {
      headerRow = titleEl;
      while (headerRow.parentElement && headerRow.parentElement !== lv) headerRow = headerRow.parentElement;
    }
    if (headerRow && headerRow.parentElement === lv) {
      if (bar.parentElement !== lv || bar.previousElementSibling !== headerRow) lv.insertBefore(bar, headerRow.nextSibling);
    } else if (bar.parentElement !== lv) {
      lv.insertBefore(bar, lv.firstChild);
    }

    var uf = document.getElementById("pUnifiedFilter");
    if (!uf) {
      uf = document.createElement("div"); uf.id = "pUnifiedFilter"; uf.className = "p-unified-filter";
      [
        { id: "all", ar: "الكل", en: "All" },
        { id: "hard", ar: "الصعبة", en: "Hard" },
        { id: "new", ar: "الجديدة", en: "New" }
      ].forEach(function (opt) {
        var b = document.createElement("button"); b.type = "button"; b.className = "p-uf-btn"; b.dataset.uf = opt.id; b.textContent = t(opt.ar, opt.en);
        b.addEventListener("click", function () { setSavedFilter(opt.id); });
        uf.appendChild(b);
      });
    }
    uf.hidden = cardsActive;
    if (uf.parentElement !== lv || uf.previousElementSibling !== bar) lv.insertBefore(uf, bar.nextSibling);
    var ufLabels = { all: t("الكل", "All"), hard: t("الصعبة", "Hard"), new: t("الجديدة", "New") };
    var curF = getSavedFilter();
    uf.querySelectorAll(".p-uf-btn").forEach(function (b) {
      if (ufLabels[b.dataset.uf]) b.textContent = ufLabels[b.dataset.uf];
      b.classList.toggle("is-active", b.dataset.uf === curF);
    });

    applyLessonUnifiedFilter();
  }

  function applyLessonUnifiedFilter() {
    var lv = document.getElementById("lessonView");
    if (!lv || !isVisible(lv) || isCardViewActive(lv)) return;
    var f = getSavedFilter();
    var cards = lv.querySelectorAll(".word-card");
    if (!cards.length) return;
    var firstId = cards[0].getAttribute("data-word-id") || "";
    var sig = f + "::" + cards.length + "::" + firstId;
    if (sig === lastFilterSig) return;
    lastFilterSig = sig;

    var st = (window.VocabB2 && window.VocabB2.getState) ? window.VocabB2.getState() : null;
    var mistakes = (st && st.mistakes) || {};
    var ratings = (st && st.ratings) || {};
    var localStats = {};
    try { localStats = JSON.parse(localStorage.getItem("vocab_word_stats_v1") || "{}") || {}; } catch (e) {}

    var shownCount = 0;
    cards.forEach(function (card) {
      if (f === "all") { card.style.display = ""; shownCount += 1; return; }
      var wid = card.getAttribute("data-word-id") || "";
      var enEl = card.querySelector(".word-en, strong, h3");
      var wKey = wid || (enEl ? (enEl.textContent || "").trim().toLowerCase() : "");
      var r = (wid && ratings[wid]) || "";
      var m = (wid && Number(mistakes[wid])) || 0;
      var ls = (wid && localStats[wid]) || (wKey && localStats[wKey]) || null;
      var txt = (card.textContent || "");

      var isHard = (m > 0) || (r === "red" || r === "yellow") || (ls && Number(ls.bad) > 0) || /مراجعة|صعب|أخطأت/i.test(txt);
      var isNew = !r && m === 0 && (!ls || (Number(ls.ok) + Number(ls.bad)) === 0);
      var show = (f === "hard") ? isHard : isNew;
      card.style.display = show ? "" : "none";
      if (show) shownCount += 1;
    });

    var emptyMsg = document.getElementById("pEmptyFilterMsg");
    if (shownCount === 0 && f !== "all") {
      if (!emptyMsg) {
        emptyMsg = document.createElement("div"); emptyMsg.id = "pEmptyFilterMsg"; emptyMsg.className = "p-empty-filter-msg";
        var sp = document.createElement("span"); sp.textContent = t("لا توجد كلمات في هذا القسم حالياً.", "No words in this filter right now.");
        var showAllBtn = document.createElement("button"); showAllBtn.type = "button"; showAllBtn.className = "p-primary-soft";
        showAllBtn.textContent = t("اعرض الكل", "Show All");
        showAllBtn.addEventListener("click", function () { setSavedFilter("all"); });
        emptyMsg.appendChild(sp); emptyMsg.appendChild(showAllBtn);
        var uf = document.getElementById("pUnifiedFilter");
        if (uf && uf.parentElement === lv) lv.insertBefore(emptyMsg, uf.nextSibling);
        else lv.appendChild(emptyMsg);
      }
      var emSp = emptyMsg.querySelector("span");
      if (emSp) emSp.textContent = t("لا توجد كلمات في هذا القسم حالياً.", "No words in this filter right now.");
      var emBtn = emptyMsg.querySelector("button");
      if (emBtn) emBtn.textContent = t("اعرض الكل", "Show All");
      emptyMsg.hidden = false;
    } else if (emptyMsg) {
      emptyMsg.hidden = true;
    }
  }

  function syncFocusMode() {
    var hasQuizModal = Boolean(document.getElementById("b2QuizModal"));
    var shouldFocus = hasQuizModal;
    if (document.body.classList.contains("p-focus-mode") !== shouldFocus) {
      document.body.classList.toggle("p-focus-mode", shouldFocus);
    }
  }

  /* ============================================================
     12) رسالة «المحتوى غير متاح» + زر «العودة للرئيسية» النظيف
     ============================================================ */
  function navigateToHomeReal() {
    document.querySelectorAll(".p-error-card").forEach(function (c) { c.remove(); });
    lastDataError = null;

    var homeBtn = document.getElementById("backToHomeBtn") || document.querySelector('nav.bottom-nav button[data-view="home"], #bottomNav button[data-view="home"], [data-nav-tab="home"]');
    if (homeBtn) {
      try { homeBtn.click(); return; } catch (e) {}
    }

    var home = document.getElementById("homeView");
    var lvl = document.getElementById("levelView");
    var les = document.getElementById("lessonView");
    if (home) { home.hidden = false; home.style.display = ""; home.classList.remove("hidden", "p-clean-hidden"); }
    if (lvl) { lvl.hidden = true; lvl.style.display = "none"; }
    if (les) { les.hidden = true; les.style.display = "none"; }
  }

  function buildCleanErrorCard(kind) {
    var card = document.createElement("div");
    card.className = "p-error-card " + (kind === "network" ? "is-network" : "is-missing");
    card.setAttribute("data-p-err-clean", "1");

    var title = document.createElement("div"); title.className = "p-error-title";
    var sub = document.createElement("div"); sub.className = "p-error-sub";
    var acts = document.createElement("div"); acts.className = "p-error-actions";

    if (kind === "network") {
      title.textContent = t("تعذر الاتصال، تأكد من الإنترنت", "Connection interrupted");
      sub.textContent = t("حدث خطأ مؤقت في الشبكة أثناء جلب المحتوى.", "Please check your internet connection and try again.");
      var retryBtn = document.createElement("button");
      retryBtn.type = "button"; retryBtn.className = "p-error-retry-btn"; retryBtn.textContent = t("إعادة المحاولة", "Retry");
      retryBtn.addEventListener("click", function (ev) { ev.stopPropagation(); lastDataError = null; location.reload(); });
      acts.appendChild(retryBtn);
    } else {
      title.textContent = t("المحتوى غير متاح حالياً", "Content currently unavailable");
      sub.textContent = t("يرجى المحاولة لاحقاً أو العودة للرئيسية.", "Please try again later or return to the home screen.");
      var homeBtn = document.createElement("button");
      homeBtn.type = "button"; homeBtn.className = "p-error-home-btn"; homeBtn.textContent = t("العودة للرئيسية", "Back to Home");
      homeBtn.addEventListener("click", function (ev) {
        ev.preventDefault();
        ev.stopPropagation();
        navigateToHomeReal();
      });
      acts.appendChild(homeBtn);
    }

    card.appendChild(title); card.appendChild(sub); card.appendChild(acts);
    return card;
  }

  function sanitizeErrorMessages() {
    var home = document.getElementById("homeView");
    var lvl = document.getElementById("levelView");
    if (home && isVisible(home) && (!lvl || !isVisible(lvl))) {
      document.querySelectorAll(".p-error-card").forEach(function (c) { c.remove(); });
      return;
    }

    var errRe = /(تعذر تحميل ملف المستوى|تعذر تحميل ملف الدروس|تعذر تحميل بيانات|Failed to load .*\.json|data\/[a-zA-Z0-9_\/.-]+\.json)/i;
    var pathStripRe = /\b(?:data\/)?[a-zA-Z0-9_\/.-]+\.json\b/gi;
    var replacedAny = false;

    var blocks = document.querySelectorAll("div, p, span, section, li, [role='alert']");
    for (var i = 0; i < blocks.length; i++) {
      var el = blocks[i];
      if (el.getAttribute("data-p-err-clean") === "1" || el.closest("[data-p-err-clean='1']")) continue;
      if (el.tagName === "SCRIPT" || el.tagName === "STYLE" || el.tagName === "BODY" || el.tagName === "MAIN") continue;
      if (el.children.length > 3) continue;
      var txt = (el.textContent || "").trim();
      if (!txt || txt.length > 220 || !errRe.test(txt)) continue;

      var kind = "missing";
      if (navigator.onLine === false) kind = "network";
      else if (lastDataError && (Date.now() - lastDataError.at) < 20000) kind = lastDataError.kind === "network" ? "network" : "missing";
      else if (/network|offline|انقطاع|شبك|اتصال/i.test(txt)) kind = "network";

      if (replacedAny && /تعذر تحميل ملف الدروس/.test(txt)) {
        el.classList.add("p-clean-hidden");
        el.setAttribute("data-p-err-clean", "1");
        continue;
      }
      el.setAttribute("data-p-err-clean", "1");
      if (el.tagName === "SPAN") {
        el.textContent = kind === "network" ? t("تعذر الاتصال، تأكد من الإنترنت.", "Connection interrupted.") : t("المحتوى غير متاح حالياً.", "Content unavailable.");
      } else {
        while (el.firstChild) el.removeChild(el.firstChild);
        el.appendChild(buildCleanErrorCard(kind));
      }
      replacedAny = true;
    }

    var walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT, null);
    var n, toClean = [];
    while ((n = walker.nextNode())) {
      if (!n.nodeValue || n.nodeValue.indexOf(".json") === -1) continue;
      var p = n.parentElement;
      if (!p || p.tagName === "SCRIPT" || p.tagName === "STYLE" || p.tagName === "INPUT" || p.tagName === "TEXTAREA") continue;
      if (/تعذر|خطأ|فشل|fail|error|missing|data\//i.test(n.nodeValue)) toClean.push(n);
    }
    toClean.forEach(function (tn) { tn.nodeValue = tn.nodeValue.replace(pathStripRe, t("المحتوى", "content")); });
  }

  /* ============================================================
     13) تنظيف المعرّفات الخام (مثل a1_a1-l1_11_friend)
     ============================================================ */
  var RAW_WORD_ID_RE = /\b[a-z][0-9]_[a-z0-9-]+_\d+_([a-zA-Z0-9-]+)\b/g;

  function lookupArabicMeaning(enWord) {
    var key = String(enWord || "").toLowerCase().trim();
    if (!key) return "";
    try {
      if (window.VocabStudyEngine && typeof window.VocabStudyEngine.lookupArabic === "function") {
        var found = window.VocabStudyEngine.lookupArabic(key);
        if (found) return found;
      }
    } catch (e) {}
    return "";
  }

  function cleanRawWordIdsGlobal() {
    var walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT, null);
    var hits = [], n;
    while ((n = walker.nextNode())) {
      if (!n.nodeValue || n.nodeValue.indexOf("_") === -1) continue;
      var p = n.parentElement;
      if (!p || p.tagName === "SCRIPT" || p.tagName === "STYLE" || p.tagName === "INPUT" || p.tagName === "TEXTAREA") continue;
      RAW_WORD_ID_RE.lastIndex = 0;
      if (RAW_WORD_ID_RE.test(n.nodeValue)) hits.push(n);
    }
    hits.forEach(function (tn) {
      RAW_WORD_ID_RE.lastIndex = 0;
      tn.nodeValue = tn.nodeValue.replace(RAW_WORD_ID_RE, function (_, rawWord) {
        var cleanWord = String(rawWord || "").replace(/-/g, " ").trim();
        var ar = lookupArabicMeaning(cleanWord);
        return ar ? (cleanWord + " — " + ar) : cleanWord;
      });
    });
  }

  /* ============================================================
     14) الأرقام الإنجليزية + هدف اليوم + استعادة الموضع + الإعدادات (مع الألوان الثلاثية)
     ============================================================ */
  function enforceEnglishDigits() {
    document.querySelectorAll('input[type="number"], .b2-count-input').forEach(function (inp) {
      if (inp.getAttribute("lang") !== "en") inp.setAttribute("lang", "en");
      if (inp.getAttribute("dir") !== "ltr") inp.setAttribute("dir", "ltr");
      if (inp.dataset.pDigitBound !== "1") {
        inp.dataset.pDigitBound = "1";
        inp.addEventListener("input", function () {
          var clean = toEnDigits(inp.value);
          if (clean !== inp.value) inp.value = clean;
        });
      }
    });
    var numSel = ".b2-q-count, .b2-count-pill, .b2-method-num, .b2-skill-cnt, .b2-summary-score, .b2-smart-quiet-status, .p-ltr-num, .p-quiet-meta, .p-rec-dur";
    document.querySelectorAll(numSel).forEach(function (el) {
      var walker = document.createTreeWalker(el, NodeFilter.SHOW_TEXT, null);
      var tn;
      while ((tn = walker.nextNode())) {
        if (tn.nodeValue && /[٠-٩۰-۹]/.test(tn.nodeValue)) tn.nodeValue = toEnDigits(tn.nodeValue);
      }
    });
  }

  function detectDailyGoalProgress() {
    var goalSel = document.getElementById("dailyGoalSelect");
    var target = goalSel ? (parseInt(goalSel.value, 10) || 0) : 0;
    var current = 0;
    var domCands = document.querySelectorAll("[id*='goal'], [class*='goal'], [id*='Goal'], [class*='Goal']");
    for (var i = 0; i < domCands.length; i++) {
      var m = toEnDigits((domCands[i].textContent || "").trim()).match(/\b(\d+)\s*\/\s*(\d+)\b/);
      if (m) {
        var a = parseInt(m[1], 10), b = parseInt(m[2], 10);
        if (b >= 3 && b <= 300) {
          current = a; target = b;
          domCands[i].classList.toggle("p-goal-bar-done", current >= target);
          break;
        }
      }
    }
    return { current: current, target: target };
  }

  function syncGoalBanner() {
    var home = findHomeRoot();
    if (!home) return;
    var today = todayKey();
    var dismissed = "";
    try { dismissed = localStorage.getItem(GOAL_DISMISS_KEY) || ""; } catch (e) {}
    var p = detectDailyGoalProgress();
    var banner = document.getElementById("pGoalBanner");

    if (p.target > 0 && p.current >= p.target && dismissed !== today) {
      if (!banner) {
        banner = document.createElement("div"); banner.id = "pGoalBanner";
        var msg = document.createElement("span"); msg.className = "p-goal-msg";
        var dis = document.createElement("button"); dis.type = "button"; dis.className = "secondary"; dis.textContent = t("حسناً", "OK");
        dis.addEventListener("click", function () { try { localStorage.setItem(GOAL_DISMISS_KEY, todayKey()); } catch (e) {} banner.hidden = true; });
        banner.appendChild(msg); banner.appendChild(dis);
        home.insertBefore(banner, home.firstChild);
      }
      banner.querySelector(".p-goal-msg").textContent = t(
        "أنجزت هدف اليوم (" + p.current + " / " + p.target + ") — كمل لو تحب أو خذ راحة.",
        "Daily goal complete (" + p.current + " / " + p.target + ") — keep going or take a break."
      );
      banner.hidden = false;
    } else if (banner) {
      banner.hidden = true;
    }
  }

  function currentLessonKey() {
    var h = document.getElementById("lessonTitle") || document.querySelector("#lessonView h2");
    return (location.hash || "lesson") + "::" + (h ? (h.textContent || "").trim() : "cur");
  }

  function readLastPosMap() {
    try {
      var parsed = JSON.parse(localStorage.getItem(LAST_POS_KEY) || "{}");
      return parsed && typeof parsed === "object" ? parsed : {};
    } catch (e) { return {}; }
  }

  function saveLastPos(key, idx, wordText) {
    if (!key) return;
    var map = readLastPosMap();
    map[key] = { idx: Math.max(0, Number(idx) || 0), word: String(wordText || ""), at: Date.now() };
    try { localStorage.setItem(LAST_POS_KEY, JSON.stringify(map)); } catch (e) {}
  }

  function detectCardPosition() {
    var lv = document.getElementById("lessonView");
    if (!lv || !isVisible(lv)) return null;
    var fcTab = document.getElementById("tabFlashcards");
    if (!fcTab || fcTab.hidden || !isVisible(fcTab)) return null;
    var counter = fcTab.querySelector("#fcCounter");
    if (!counter) return null;
    var m = toEnDigits(counter.textContent || "").match(/(\d+)\s*\/\s*(\d+)/);
    if (!m) return null;
    var wordEl = fcTab.querySelector("#fcWord");
    return { idx: Math.max(0, parseInt(m[1], 10) - 1), word: wordEl ? (wordEl.textContent || "").trim() : "" };
  }

  function maybeRestoreLessonPosition() {
    var lv = document.getElementById("lessonView");
    if (!lv || !isVisible(lv)) { lastRestoredLessonKey = ""; return; }

    if (lv.dataset.pPosBound !== "1") {
      lv.dataset.pPosBound = "1";
      lv.addEventListener("click", function (ev) {
        var b = ev.target && ev.target.closest ? ev.target.closest("button") : null;
        if (!b) return;
        safeSetTimeout(function () {
          var pos = detectCardPosition();
          if (pos) saveLastPos(currentLessonKey(), pos.idx, pos.word);
        }, 100);
      });
    }

    var key = currentLessonKey();
    if (key === lastRestoredLessonKey) return;

    var pos = detectCardPosition();
    if (!pos) return;
    lastRestoredLessonKey = key;

    var saved = readLastPosMap()[key];
    if (!saved || !saved.idx || saved.idx <= 0 || pos.idx !== 0) return;

    var restored = false;
    if (window.VocabB2 && typeof window.VocabB2.setFlashcardIndex === "function") {
      restored = Boolean(window.VocabB2.setFlashcardIndex(saved.idx));
    }
    var steps = Math.min(saved.idx, 10);
    if (!restored) {
      var nextBtn = lv.querySelector("#fcNextBtn");
      if (!nextBtn || !isVisible(nextBtn)) return;
      for (var i = 0; i < steps; i++) nextBtn.click();
    }

    var oldBadge = document.getElementById("pResumeBadge");
    if (oldBadge) oldBadge.remove();

    var badge = document.createElement("div"); badge.id = "pResumeBadge";
    var lbl = document.createElement("span");
    lbl.textContent = t("تابعت من آخر كلمة وصلت لها (" + (saved.idx + 1) + ")", "Resumed from card " + (saved.idx + 1));
    var rst = document.createElement("button");
    rst.type = "button"; rst.className = "p-undo-btn"; rst.textContent = t("من البداية", "Start over");
    rst.addEventListener("click", function () {
      if (window.VocabB2 && typeof window.VocabB2.setFlashcardIndex === "function") {
        window.VocabB2.setFlashcardIndex(0);
      } else {
        var prevBtn = lv.querySelector("#fcPrevBtn");
        if (prevBtn && isVisible(prevBtn)) for (var j = 0; j < steps; j++) prevBtn.click();
      }
      saveLastPos(key, 0, "");
      badge.remove();
    });
    badge.appendChild(lbl); badge.appendChild(rst);
    lv.insertBefore(badge, lv.firstChild);
    safeSetTimeout(function () { if (badge.parentElement) badge.remove(); }, 6500);
  }

  function attachSwipe() {
    var startX = 0, startY = 0, tracking = false;
    document.addEventListener("touchstart", function (ev) {
      var card = ev.target.closest && ev.target.closest(".flashcard, .b2-smart-card, #flashcardWrap, .p-quiet-card");
      if (!card || !ev.touches || !ev.touches[0]) return;
      startX = ev.touches[0].clientX; startY = ev.touches[0].clientY; tracking = true;
    }, { passive: true });
    document.addEventListener("touchend", function (ev) {
      if (!tracking || !ev.changedTouches || !ev.changedTouches[0]) return;
      tracking = false;
      var dx = ev.changedTouches[0].clientX - startX;
      var dy = ev.changedTouches[0].clientY - startY;
      var mode = "horizontal";
      try { mode = localStorage.getItem(SWIPE_KEY) || "horizontal"; } catch (e) {}
      var delta = mode === "vertical" ? dy : dx;
      if (Math.abs(delta) < 55) return;
      var nextBtn = document.querySelector("#nextCardBtn, .b2-smart-controls button[aria-label='التالي'], .b2-smart-controls button[aria-label='Next'], .p-quiet-next");
      var prevBtn = document.querySelector("#prevCardBtn, .b2-smart-controls button[aria-label='السابق'], .b2-smart-controls button[aria-label='Previous'], .p-quiet-prev");
      if (delta < 0 && nextBtn) nextBtn.click();
      else if (delta > 0 && prevBtn) prevBtn.click();
    }, { passive: true });
  }

  function mountWelcomeBanner() {
    var existing = document.getElementById("pWelcomeBanner");
    if (existing) {
      var eMsg = existing.querySelector("span");
      if (eMsg) eMsg.textContent = t("مرحباً! ركّز على هدفك اليومي بخطوات قصيرة ومريحة.", "Welcome! Keep your daily streak steady with short sessions.");
      var eClose = existing.querySelector("button");
      if (eClose) eClose.textContent = t("إغلاق", "Dismiss");
      return;
    }
    try { if (sessionStorage.getItem(BANNER_CLOSED_KEY) === "1") return; } catch (e) {}
    var home = findHomeRoot();
    if (!home) return;
    var bar = document.createElement("div"); bar.id = "pWelcomeBanner";
    var msg = document.createElement("span");
    msg.textContent = t("مرحباً! ركّز على هدفك اليومي بخطوات قصيرة ومريحة.", "Welcome! Keep your daily streak steady with short sessions.");
    var close = document.createElement("button"); close.type = "button"; close.textContent = t("إغلاق", "Dismiss");
    close.addEventListener("click", function () { try { sessionStorage.setItem(BANNER_CLOSED_KEY, "1"); } catch (e) {} bar.remove(); });
    bar.appendChild(msg); bar.appendChild(close);
    home.insertBefore(bar, home.firstChild);
  }

  function buildColorSlot(id, label, onPick) {
    var slot = document.createElement("label");
    slot.className = "p-color-slot";
    var tx = document.createElement("span");
    tx.textContent = label;
    var inp = document.createElement("input");
    inp.type = "color";
    inp.id = id;
    inp.addEventListener("input", function () { onPick(inp.value); });
    slot.appendChild(tx);
    slot.appendChild(inp);
    return slot;
  }

  function mountSettingsExtras() {
    var legacyColorCard = document.getElementById("colorPresetsRow") && document.getElementById("colorPresetsRow").closest(".card");
    if (legacyColorCard) legacyColorCard.classList.add("p-clean-hidden");

    var curLang = isEn() ? "en" : "ar";
    var existingBox = document.getElementById("pSettingsBox");
    if (existingBox) {
      if (existingBox.dataset.lang === curLang) return;
      existingBox.remove();
    }
    var anchor = legacyColorCard || document.getElementById("b2SettingsStudyBox") || document.getElementById("dailyGoalSelect");
    if (!anchor || !anchor.parentElement) return;

    var box = document.createElement("div"); box.id = "pSettingsBox"; box.className = "p-settings-box"; box.dataset.lang = curLang;

    /* منتقي الألوان الثلاثي (الأساسي / الثاني الظلال والبطاقات / الثالث لون التمييز) */
    var colorLbl = document.createElement("div");
    colorLbl.className = "p-settings-row";
    var cTitle = document.createElement("strong");
    cTitle.textContent = t("تخصيص الألوان الثلاثة:", "Custom 3-Color Theme:");
    var cReset = document.createElement("button");
    cReset.type = "button"; cReset.className = "secondary";
    cReset.textContent = t("إعادة الافتراضي", "Reset Colors");
    cReset.addEventListener("click", resetCustomThreeColors);
    colorLbl.appendChild(cTitle);
    colorLbl.appendChild(cReset);

    var colorGrid = document.createElement("div");
    colorGrid.className = "p-color-grid";
    colorGrid.appendChild(buildColorSlot("pColorBgInput", t("1) الأساسي (الخلفية)", "1) Base (Background)"), function (v) { setCustomThreeColor("bg", v); }));
    colorGrid.appendChild(buildColorSlot("pColorSurfaceInput", t("2) الثاني (البطاقات والظلال)", "2) Cards & Shades"), function (v) { setCustomThreeColor("surface", v); }));
    colorGrid.appendChild(buildColorSlot("pColorAccentInput", t("3) الثالث (لون التمييز)", "3) Accent Color"), function (v) { setCustomThreeColor("accent", v); }));

    var rowSpd = document.createElement("div"); rowSpd.className = "p-settings-row";
    var spdLbl = document.createElement("span"); spdLbl.textContent = t("سرعة النطق:", "Speech speed:");
    var spdWrap = document.createElement("div"); spdWrap.id = "pSettingsSpeedWrap";
    spdWrap.style.display = "inline-flex"; spdWrap.style.gap = "5px";
    [0.5, 0.75, 1.0].forEach(function (sVal) {
      var b = document.createElement("button");
      b.type = "button";
      b.className = "p-spd-opt" + (Math.abs(getGlobalSpeed() - sVal) < 0.02 ? " is-active" : "");
      b.dataset.spd = String(sVal);
      b.textContent = formatSpeedLabel(sVal);
      b.addEventListener("click", function () { setGlobalSpeed(sVal); });
      spdWrap.appendChild(b);
    });
    rowSpd.appendChild(spdLbl); rowSpd.appendChild(spdWrap);

    var row1 = document.createElement("div"); row1.className = "p-settings-row";
    var lbl = document.createElement("span"); lbl.textContent = t("اتجاه سحب البطاقات:", "Card swipe direction:");
    var toggle = document.createElement("button"); toggle.type = "button"; toggle.className = "secondary";
    function paintSwipe() {
      var m = "horizontal";
      try { m = localStorage.getItem(SWIPE_KEY) || "horizontal"; } catch (e) {}
      toggle.textContent = m === "vertical" ? t("فوق / تحت", "Up / Down") : t("يمين / يسار", "Left / Right");
    }
    toggle.addEventListener("click", function () {
      var cur = "horizontal";
      try {
        cur = localStorage.getItem(SWIPE_KEY) || "horizontal";
        localStorage.setItem(SWIPE_KEY, cur === "horizontal" ? "vertical" : "horizontal");
      } catch (e) {}
      paintSwipe();
    });
    paintSwipe();
    row1.appendChild(lbl); row1.appendChild(toggle);

    var row2 = document.createElement("div"); row2.className = "p-settings-row";
    var resetBtn = document.createElement("button");
    resetBtn.type = "button"; resetBtn.className = "p-danger-btn";
    resetBtn.textContent = t("تصفير العداد والإحصائيات التجريبية", "Reset test stats & counters");
    resetBtn.addEventListener("click", function () {
      if (!confirm(t("هل تريد تصفير أرقام التقدم والإحصائيات التجريبية والبدء من الصفر؟ (تبقى إعداداتك كما هي)", "Reset progress stats and start fresh?"))) return;
      var backup = snapshotVocabStorage(), undone = false;
      var clearKeys = {
        vocab_word_stats_v1: true,
        vocab_activity_log_v1: true,
        vocab_quiz_count_v1: true
      };
      clearKeys[LAST_POS_KEY] = true;
      var keepKeys = {
        vocab_app_state_v2: true,
        vocab_app_session_v2: true,
        vocab_audio_settings_v2: true
      };
      try {
        Object.keys(backup).forEach(function (k) {
          if (keepKeys[k]) return;
          if (clearKeys[k] || k.indexOf("vocab_placement_done_") === 0) {
            localStorage.removeItem(k);
          }
        });
      } catch (e) {}
      var reloadTimer = safeSetTimeout(function () { if (!undone) location.reload(); }, 4800);
      showUndoToast(t("تم تصفير الإحصائيات التجريبية", "Test stats cleared"), function () {
        undone = true;
        if (reloadTimer) { clearTimeout(reloadTimer); reloadTimer = null; }
        restoreVocabStorage(backup);
      }, 4500);
    });
    row2.appendChild(resetBtn);

    box.appendChild(colorLbl);
    box.appendChild(colorGrid);
    box.appendChild(rowSpd);
    box.appendChild(row1);
    box.appendChild(row2);
    anchor.parentElement.insertBefore(box, anchor.nextSibling);
    syncColorInputsUi();
  }

  function getActiveView() {
    if (isVisible(document.getElementById("lessonView"))) return "lesson";
    if (isVisible(document.getElementById("levelView"))) return "level";
    if (isVisible(document.getElementById("homeView")) || isVisible(document.getElementById("levelsGrid"))) return "home";
    return "other";
  }

  function findVisibleAppModal() {
    var quiet = document.querySelectorAll(".p-quiet-overlay");
    if (quiet.length) return { kind: "quiet", el: quiet[quiet.length - 1] };
    var b2 = document.querySelectorAll(".b2-overlay");
    if (b2.length) return { kind: "b2", el: b2[b2.length - 1] };
    var am = document.getElementById("audioModal");
    if (am && !am.hidden && isVisible(am)) return { kind: "audio", el: am };
    var cands = document.querySelectorAll('.modal:not([hidden]), [role="dialog"]:not([hidden]), #settingsModal:not([hidden]), #statsModal:not([hidden])');
    for (var i = cands.length - 1; i >= 0; i--) if (isVisible(cands[i])) return { kind: "app", el: cands[i] };
    return null;
  }

  function clickBackIn(container) {
    if (!container) return false;
    var sels = ["#backToLevelBtn", "#backToHomeBtn", "#lessonBackBtn", "#levelBackBtn", "[data-back]", ".back-btn", "button.back"];
    for (var i = 0; i < sels.length; i++) {
      var b = container.querySelector(sels[i]);
      if (b && isVisible(b)) { b.click(); return true; }
    }
    var btns = Array.prototype.slice.call(container.querySelectorAll("button"));
    for (var j = 0; j < btns.length; j++) {
      var txt = (btns[j].textContent || "").trim();
      var aria = (btns[j].getAttribute("aria-label") || "").trim();
      if (/^(رجوع|عودة|back|←|→)$/i.test(txt) || /رجوع|عودة|back/i.test(aria)) {
        if (isVisible(btns[j])) { btns[j].click(); return true; }
      }
    }
    return false;
  }

  function closeModalNode(m) {
    if (!m || !m.el) return false;
    if (m.kind === "audio") {
      var ab = document.getElementById("closeAudioModalBtn");
      if (ab) { ab.click(); return true; }
      m.el.hidden = true;
      return true;
    }
    if (m.kind === "quiet") { var qb = m.el.querySelector(".p-quiet-close"); if (qb) { qb.click(); return true; } m.el.remove(); return true; }
    if (m.kind === "b2") { var cb = m.el.querySelector(".b2-head button"); if (cb) { cb.click(); return true; } m.el.remove(); return true; }
    var appClose = m.el.querySelector('[data-close], .modal-close, .close-btn, button[aria-label*="إغلاق"], button[aria-label*="Close"], button[aria-label*="close"]');
    if (appClose) { appClose.click(); return true; }
    return false;
  }

  function pushGuard(stateObj) {
    try { history.pushState(stateObj, "", location.href); } catch (e) {}
  }

  function syncHistoryState() {
    var modal = findVisibleAppModal();
    var view = getActiveView();
    var sig = modal ? ("modal:" + (modal.el.id || modal.kind)) : ("view:" + view);
    if (sig === lastNavSig) return;
    lastNavSig = sig;
    if (sig !== "view:home" && sig !== "view:other") pushGuard({ vnav: sig, t: Date.now() });
  }

  function initBackNavigation() {
    try {
      if (!history.state || !history.state.vnav) {
        history.replaceState({ vnav: "home-base" }, "", location.href);
        pushGuard({ vnav: "home-guard" });
      }
    } catch (e) {}
    lastNavSig = "view:" + getActiveView();

    window.addEventListener("popstate", function () {
      if (speedPopoverEl && !speedPopoverEl.hidden) { hideSpeedPopover(); pushGuard({ vnav: "spd-closed" }); return; }
      if (lessonMoreOpen) {
        lessonMoreOpen = false;
        var mm = document.getElementById("pCleanMoreMenu"); if (mm) mm.hidden = true;
        pushGuard({ vnav: "more-closed" }); return;
      }
      var openMenus = document.querySelectorAll(".p-dd-menu:not([hidden])");
      if (openMenus.length) {
        openMenus.forEach(function (m) { m.hidden = true; });
        document.querySelectorAll(".p-dd-wrap").forEach(function (w) { w.classList.remove("is-open"); });
        pushGuard({ vnav: "menu-closed" }); return;
      }
      var modal = findVisibleAppModal();
      if (modal && closeModalNode(modal)) { lastNavSig = "view:" + getActiveView(); return; }
      var view = getActiveView();
      if (view === "lesson" && clickBackIn(document.getElementById("lessonView"))) { lastNavSig = "view:level"; return; }
      if (view === "level" && clickBackIn(document.getElementById("levelView"))) { lastNavSig = "view:home"; return; }

      pushGuard({ vnav: "home-guard" });
      if ((Date.now() - brandClickAt) > 1500) {
        showBackToast(t("أنت في الصفحة الرئيسية", "You are on the home screen"));
      }
    });
  }

  document.addEventListener("click", function () {
    document.querySelectorAll(".p-dd-menu").forEach(function (m) { m.hidden = true; });
    document.querySelectorAll(".p-dd-wrap").forEach(function (w) { w.classList.remove("is-open"); });
    document.querySelectorAll(".p-dd-btn").forEach(function (b) { b.setAttribute("aria-expanded", "false"); });
    if (lessonMoreOpen) {
      lessonMoreOpen = false;
      var mm = document.getElementById("pCleanMoreMenu"); if (mm) mm.hidden = true;
      var mb = document.getElementById("pCleanMoreBtn"); if (mb) mb.setAttribute("aria-expanded", "false");
    }
    hideSpeedPopover();
  });

  window.addEventListener("scroll", hideSpeedPopover, { passive: true });
  window.addEventListener("resize", hideSpeedPopover, { passive: true });

  window.VocabUI = {
    showUndoToast: showUndoToast,
    showToast: showBackToast,
    toEnDigits: toEnDigits,
    snapshotStorage: snapshotVocabStorage,
    restoreStorage: restoreVocabStorage,
    getSpeed: getGlobalSpeed,
    setSpeed: setGlobalSpeed,
    syncSpeedUi: syncSpeedUi,
    getFilter: getSavedFilter,
    setFilter: setSavedFilter,
    goHome: navigateToHomeReal,
    refreshStatsTrend: function () { runDomWrite(calmHeaderButtons); },
    applyColors: function () { runDomWrite(applyCustomThreeColors); },
    sanitizeErrors: function () { runDomWrite(sanitizeErrorMessages); },
    refreshHome: function () { runDomWrite(arrangeHomeLayout); },
    refreshLessonBar: function () { runDomWrite(function () { organizeLessonToolbar(); syncFocusMode(); }); },
    setFocusMode: function (on) { document.body.classList.toggle("p-focus-mode", Boolean(on)); }
  };

  function runAllPasses() {
    runDomWrite(function () {
      syncThemeIcons();
      applyCustomThreeColors();
      hookNativeColorPickers();
      calmHeaderButtons();
      syncOfflineBar();
      suppressTrivialBrandToast();
      mountWelcomeBanner();
      arrangeHomeLayout();
      fixRatingDots();
      upgradeAudioButtons();
      fixAudioControlSheet();
      organizeLessonToolbar();
      syncFocusMode();
      sanitizeErrorMessages();
      cleanRawWordIdsGlobal();
      enforceEnglishDigits();
      syncGoalBanner();
      upgradeAllSelects();
      mountSettingsExtras();
      maybeRestoreLessonPosition();
      syncHistoryState();
    });
  }

  function boot() {
    installFetchMonitor();
    migrateLegacySpeed();
    installBrandOkSuppressor();
    attachSwipe();
    attachUndoInterceptor();
    initBackNavigation();

    window.addEventListener("online", function () { runDomWrite(syncOfflineBar); });
    window.addEventListener("offline", function () { runDomWrite(syncOfflineBar); });
    window.addEventListener("hashchange", function () {
      lastFilterSig = "";
      safeSetTimeout(runAllPasses, 140);
    });

    runAllPasses();

    var obsTimer = null;
    var mo = new MutationObserver(function () {
      if (isMutating) return;
      if (obsTimer) clearTimeout(obsTimer);
      obsTimer = safeSetTimeout(runAllPasses, 150);
    });
    mo.observe(document.documentElement, {
      attributes: true,
      attributeFilter: ["data-theme", "class", "hidden", "style", "lang"],
      childList: true,
      subtree: true
    });
  }

  installFetchMonitor();
  installBrandOkSuppressor();
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", boot);
  else boot();
})();
