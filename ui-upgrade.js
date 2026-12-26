(function () {
  "use strict";

  var STORE_ACTIVITY = "vocab_activity_log_v1";
  var STORE_MASTERY = "vocab_word_mastery_v1";
  var SVG_NS = "http://www.w3.org/2000/svg";
  var applyingContrast = false;
  var audioManifestCache = null;

  function isEn() {
    var lang = (document.documentElement.getAttribute("lang") || "").toLowerCase();
    return lang.indexOf("en") === 0 || document.documentElement.dir === "ltr";
  }

  function t(ar, en) {
    return isEn() ? en : ar;
  }

  function el(tag, attrs, text) {
    var node = document.createElement(tag);
    if (attrs) {
      Object.keys(attrs).forEach(function (k) {
        if (attrs[k] !== null && attrs[k] !== undefined) {
          node.setAttribute(k, String(attrs[k]));
        }
      });
    }
    if (text !== undefined && text !== null) {
      node.textContent = String(text);
    }
    return node;
  }

  function svgEl(tag, attrs) {
    var node = document.createElementNS(SVG_NS, tag);
    if (attrs) {
      Object.keys(attrs).forEach(function (k) {
        if (attrs[k] !== null && attrs[k] !== undefined) {
          node.setAttribute(k, String(attrs[k]));
        }
      });
    }
    return node;
  }

  function parseHex(raw) {
    var h = String(raw || "").trim().replace(/^#/, "");
    if (/^[0-9a-fA-F]{3}$/.test(h)) {
      h = h[0] + h[0] + h[1] + h[1] + h[2] + h[2];
    }
    if (!/^[0-9a-fA-F]{6}$/.test(h)) return null;
    return "#" + h.toLowerCase();
  }

  function rgbToHex(rgbStr) {
    var m = String(rgbStr || "").match(/(\d+)\s*,\s*(\d+)\s*,\s*(\d+)/);
    if (!m) return null;
    function toHex(n) {
      var clamped = Math.max(0, Math.min(255, parseInt(n, 10) || 0));
      var s = clamped.toString(16);
      return s.length === 1 ? "0" + s : s;
    }
    return "#" + toHex(m[1]) + toHex(m[2]) + toHex(m[3]);
  }

  function relLuminance(hex) {
    var h = parseHex(hex);
    if (!h) return 0.5;
    var r = parseInt(h.slice(1, 3), 16) / 255;
    var g = parseInt(h.slice(3, 5), 16) / 255;
    var b = parseInt(h.slice(5, 7), 16) / 255;
    function lin(c) {
      return c <= 0.03928 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4);
    }
    return 0.2126 * lin(r) + 0.7152 * lin(g) + 0.0722 * lin(b);
  }

  function pickContrastFg(hex) {
    return relLuminance(hex) > 0.42 ? "#09090b" : "#ffffff";
  }

  function setStyleIfChanged(prop, value) {
    var root = document.documentElement.style;
    if (root.getPropertyValue(prop).trim().toLowerCase() !== String(value).trim().toLowerCase()) {
      root.setProperty(prop, value);
    }
  }

  function enforceAutoContrast() {
    if (applyingContrast) return;
    applyingContrast = true;
    try {
      var html = document.documentElement;
      var theme = html.getAttribute("data-theme") === "light" ? "light" : "dark";
      var cs = getComputedStyle(html);
      var pHex = parseHex(cs.getPropertyValue("--primary")) || rgbToHex(cs.getPropertyValue("--primary-rgb"));
      var sHex = parseHex(cs.getPropertyValue("--secondary")) || rgbToHex(cs.getPropertyValue("--secondary-rgb"));

      // الحفاظ على الألوان الدلالية ثابتة (أخضر للصح/التقدم، أحمر للغلط/التراجع)
      setStyleIfChanged("--ok", "#10b981");
      setStyleIfChanged("--ok-rgb", "16, 185, 129");
      setStyleIfChanged("--bad", "#ef4444");
      setStyleIfChanged("--bad-rgb", "239, 68, 68");

      if (pHex) {
        var pFg = pickContrastFg(pHex);
        setStyleIfChanged("--primary-fg", pFg);
        var pLum = relLuminance(pHex);
        // منع اختفاء الأزرار البيضاء على خلفية بيضاء أو السوداء على خلفية سوداء
        if (theme === "light" && pLum > 0.82) {
          setStyleIfChanged("--btn-primary-border", "#18181b");
        } else if (theme === "dark" && pLum < 0.08) {
          setStyleIfChanged("--btn-primary-border", "#f4f4f6");
        } else {
          setStyleIfChanged("--btn-primary-border", "transparent");
        }
      }
      if (sHex) {
        setStyleIfChanged("--secondary-fg", pickContrastFg(sHex));
      }
      document.body.classList.toggle("batch1-is-light", theme === "light");
      document.body.classList.toggle("batch1-is-dark", theme === "dark");
    } finally {
      applyingContrast = false;
    }
  }

  function localDateKey(d) {
    var yr = d.getFullYear();
    var mo = String(d.getMonth() + 1);
    var dy = String(d.getDate());
    if (mo.length < 2) mo = "0" + mo;
    if (dy.length < 2) dy = "0" + dy;
    return yr + "-" + mo + "-" + dy;
  }

  function readJsonStorage(key, fallback) {
    try {
      var raw = localStorage.getItem(key);
      if (!raw) return fallback;
      var parsed = JSON.parse(raw);
      if (Array.isArray(parsed) && !Array.isArray(fallback)) return fallback;
      return parsed && typeof parsed === "object" ? parsed : fallback;
    } catch (e) {
      return fallback;
    }
  }

  function writeJsonStorage(key, obj) {
    try {
      localStorage.setItem(key, JSON.stringify(obj));
    } catch (e) {}
  }

  var DATE_RE = /^\d{4}-\d{2}-\d{2}$/;

  // Unified shape for STORE_ACTIVITY: { events: [...], daily: { "YYYY-MM-DD": number } }
  function normalizeActivityStore(parsed) {
    var out = { events: [], daily: {} };
    if (!parsed || typeof parsed !== "object") return out;
    function mergeDay(k, v) {
      var n = Number(v);
      if (DATE_RE.test(k) && isFinite(n) && n > 0) out.daily[k] = Math.max(out.daily[k] || 0, n);
    }
    if (Array.isArray(parsed)) {
      out.events = parsed.filter(function (item) { return item && typeof item === "object"; });
      return out;
    }
    if (Array.isArray(parsed.events)) {
      out.events = parsed.events.filter(function (item) { return item && typeof item === "object"; });
    }
    if (parsed.daily && typeof parsed.daily === "object" && !Array.isArray(parsed.daily)) {
      Object.keys(parsed.daily).forEach(function (k) { mergeDay(k, parsed.daily[k]); });
    }
    Object.keys(parsed).forEach(function (k) { mergeDay(k, parsed[k]); });
    return out;
  }

  function readActivityStore() {
    var raw = null;
    var parsed = null;
    try {
      raw = localStorage.getItem(STORE_ACTIVITY);
      parsed = raw ? JSON.parse(raw) : null;
    } catch (e) {
      parsed = null;
    }
    var store = normalizeActivityStore(parsed);
    var isUnified = parsed && typeof parsed === "object" && !Array.isArray(parsed) &&
      Array.isArray(parsed.events) && parsed.daily && typeof parsed.daily === "object" && !Array.isArray(parsed.daily);
    if (raw && parsed && !isUnified) writeJsonStorage(STORE_ACTIVITY, store);
    return store;
  }

  function readActivityLog() {
    var base = readActivityStore().daily;
    var log = {};
    Object.keys(base).forEach(function (k) { log[k] = base[k]; });
    // قراءة أي سجل تواريخ موجود أصلاً في localStorage دون تعديله
    try {
      for (var i = 0; i < localStorage.length; i++) {
        var k = localStorage.key(i);
        if (!k || k === STORE_ACTIVITY || k === STORE_MASTERY) continue;
        if (!/vocab/i.test(k)) continue;
        var data = readJsonStorage(k, null);
        if (!data) continue;
        var hist = data.history || data.activity || data.dailyLog || data.daily;
        if (hist && typeof hist === "object" && !Array.isArray(hist)) {
          Object.keys(hist).forEach(function (dk) {
            if (/^\d{4}-\d{2}-\d{2}$/.test(dk)) {
              var v = Number(hist[dk]) || 0;
              if (v > (Number(log[dk]) || 0)) log[dk] = v;
            }
          });
        }
      }
    } catch (e) {}
    return log;
  }

  function recordActivity(amount) {
    var inc = Number(amount) || 1;
    var key = localDateKey(new Date());
    var store = readActivityStore();
    store.daily[key] = (Number(store.daily[key]) || 0) + inc;
    writeJsonStorage(STORE_ACTIVITY, { events: store.events, daily: store.daily });
    updateProgressHeaderTrend();
  }

  function readMasteryMap() {
    return readJsonStorage(STORE_MASTERY, {});
  }

  function recordWordAttempt(wordId, skill, isCorrect) {
    if (!wordId) return;
    var map = readMasteryMap();
    if (!map[wordId]) {
      map[wordId] = { skills: {}, correct: 0, wrong: 0, lastAt: "" };
    }
    var rec = map[wordId];
    if (!rec.skills) rec.skills = {};
    if (isCorrect) {
      rec.correct = (Number(rec.correct) || 0) + 1;
      if (skill) rec.skills[skill] = true;
    } else {
      rec.wrong = (Number(rec.wrong) || 0) + 1;
    }
    rec.lastAt = new Date().toISOString();
    writeJsonStorage(STORE_MASTERY, map);
    recordActivity(1);
  }

  function inspectExternalState() {
    var summary = {
      studiedCount: 0,
      masteredCount: 0,
      quizCorrect: 0,
      quizWrong: 0,
      streak: 0,
      topMissed: []
    };
    var mastery = readMasteryMap();
    var mIds = Object.keys(mastery);
    var missedArr = [];
    mIds.forEach(function (id) {
      var r = mastery[id];
      if (!r) return;
      summary.studiedCount += 1;
      var sCount = r.skills ? Object.keys(r.skills).length : 0;
      if (sCount >= 2 || ((Number(r.correct) || 0) >= 3 && (Number(r.correct) || 0) > (Number(r.wrong) || 0))) {
        summary.masteredCount += 1;
      }
      summary.quizCorrect += Number(r.correct) || 0;
      summary.quizWrong += Number(r.wrong) || 0;
      if ((Number(r.wrong) || 0) > 0) {
        missedArr.push({ id: id, wrong: Number(r.wrong) || 0 });
      }
    });

    // استخراج الإحصائيات من حالة التطبيق الحالية إن وُجدت
    try {
      for (var i = 0; i < localStorage.length; i++) {
        var k = localStorage.key(i);
        if (!k || k === STORE_ACTIVITY || k === STORE_MASTERY || !/vocab/i.test(k)) continue;
        var st = readJsonStorage(k, null);
        if (!st) continue;
        if (typeof st.streak === "number" && st.streak > summary.streak) summary.streak = st.streak;
        if (st.progress && typeof st.progress === "object") {
          var pKeys = Object.keys(st.progress);
          if (pKeys.length > summary.studiedCount) summary.studiedCount = pKeys.length;
        }
        if (st.wordStatus && typeof st.wordStatus === "object") {
          var wsKeys = Object.keys(st.wordStatus);
          if (wsKeys.length > summary.studiedCount) summary.studiedCount = wsKeys.length;
          if (mIds.length === 0) {
            var greenCount = 0;
            wsKeys.forEach(function (wk) {
              var val = String(st.wordStatus[wk] || "").toLowerCase();
              if (val === "mastered" || val === "green" || val === "known") greenCount += 1;
            });
            summary.masteredCount = Math.max(summary.masteredCount, greenCount);
          }
        }
        if (st.mistakes && typeof st.mistakes === "object" && missedArr.length === 0) {
          Object.keys(st.mistakes).forEach(function (mk) {
            var mv = st.mistakes[mk];
            var wc = typeof mv === "number" ? mv : (Number(mv && mv.count) || 1);
            missedArr.push({ id: mk, wrong: wc });
          });
        }
        if (st.stats && typeof st.stats === "object") {
          if (summary.quizCorrect === 0 && Number(st.stats.correct) > 0) summary.quizCorrect = Number(st.stats.correct);
          if (summary.quizWrong === 0 && Number(st.stats.wrong) > 0) summary.quizWrong = Number(st.stats.wrong);
        }
      }
    } catch (e) {}

    missedArr.sort(function (a, b) { return b.wrong - a.wrong; });
    summary.topMissed = missedArr.slice(0, 6);
    return summary;
  }

  function computeTrend() {
    var log = readActivityLog();
    var today = new Date();
    var last7 = 0;
    var prev7 = 0;
    var daysSinceLast = null;
    for (var i = 0; i < 14; i++) {
      var d = new Date(today.getFullYear(), today.getMonth(), today.getDate() - i);
      var cnt = Number(log[localDateKey(d)]) || 0;
      if (cnt > 0 && daysSinceLast === null) daysSinceLast = i;
      if (i < 7) last7 += cnt;
      else prev7 += cnt;
    }
    var status = "neutral";
    if (last7 === 0 && prev7 === 0) {
      status = "neutral";
    } else if (daysSinceLast !== null && daysSinceLast >= 2) {
      status = "down";
    } else if (last7 >= prev7 && last7 > 0) {
      status = "up";
    } else {
      status = "down";
    }
    return { status: status, last7: last7, prev7: prev7, daysSinceLast: daysSinceLast, log: log };
  }

  function setTrendIcon(svg, status) {
    if (!svg) return;
    while (svg.firstChild) svg.removeChild(svg.firstChild);
    if (status === "up") {
      svg.appendChild(svgEl("polyline", { points: "22 7 13.5 15.5 8.5 10.5 2 17" }));
      svg.appendChild(svgEl("polyline", { points: "16 7 22 7 22 13" }));
    } else if (status === "down") {
      svg.appendChild(svgEl("polyline", { points: "22 17 13.5 8.5 8.5 13.5 2 7" }));
      svg.appendChild(svgEl("polyline", { points: "16 17 22 17 22 11" }));
    } else {
      svg.appendChild(svgEl("line", { x1: "4", y1: "12", x2: "20", y2: "12" }));
      svg.appendChild(svgEl("polyline", { points: "15 7 20 12 15 17" }));
    }
  }

  function updateProgressHeaderTrend() {
    var btn = document.getElementById("openProgressBtn");
    if (!btn) return;
    var trend = computeTrend();
    btn.classList.remove("trend-up", "trend-down", "trend-neutral");
    btn.classList.add("trend-" + trend.status);
    var icon = document.getElementById("progressTrendIcon");
    setTrendIcon(icon, trend.status);
    var titleText = trend.status === "up"
      ? t("التقدم: أداء صاعد", "Progress: upward trend")
      : trend.status === "down"
        ? t("التقدم: تراجع عن الأسبوع الماضي", "Progress: downward trend")
        : t("التقدم والإحصائيات", "Progress & Statistics");
    btn.setAttribute("title", titleText);
    btn.setAttribute("aria-label", titleText);
  }

  function buildProgressModal() {
    if (document.getElementById("progressModal")) return document.getElementById("progressModal");

    var overlay = el("div", { id: "progressModal", class: "b1-modal-overlay", hidden: "hidden", role: "dialog", "aria-modal": "true", "aria-labelledby": "progressModalTitle" });
    var dialog = el("div", { class: "b1-modal-sheet" });

    var head = el("div", { class: "b1-modal-head" });
    var titleWrap = el("div", { class: "b1-title-wrap" });
    var badge = el("span", { id: "progressTrendBadge", class: "b1-trend-pill" });
    var title = el("h2", { id: "progressModalTitle" }, t("التقدم والإحصائيات", "Progress & Statistics"));
    titleWrap.appendChild(title);
    titleWrap.appendChild(badge);

    var closeBtn = el("button", { type: "button", class: "secondary icon-only b1-close-btn", id: "closeProgressModalBtn", "aria-label": t("إغلاق", "Close") });
    var closeSvg = svgEl("svg", { viewBox: "0 0 24 24", fill: "none", stroke: "currentColor", "stroke-width": "2.1", "stroke-linecap": "round", "stroke-linejoin": "round", "aria-hidden": "true" });
    closeSvg.appendChild(svgEl("line", { x1: "18", y1: "6", x2: "6", y2: "18" }));
    closeSvg.appendChild(svgEl("line", { x1: "6", y1: "6", x2: "18", y2: "18" }));
    closeBtn.appendChild(closeSvg);

    head.appendChild(titleWrap);
    head.appendChild(closeBtn);

    var body = el("div", { class: "b1-modal-body" });

    // حاوية البطاقات الأصلية المنقولة من الرئيسية (تحفظ نفس الـ IDs لتستمر التحديثات الحية)
    var liveStatsSection = el("section", { class: "b1-section" });
    liveStatsSection.appendChild(el("h3", { id: "b1SecLiveTitle", class: "b1-section-title" }, t("ملخص اليوم والهدف", "Daily Summary & Goal")));
    var statsHost = el("div", { id: "progressLiveStatsHost", class: "b1-live-stats-grid" });
    liveStatsSection.appendChild(statsHost);

    // مؤشر الكلمات المدروسة مقابل المتقنة فعلياً
    var masterySection = el("section", { class: "b1-section" });
    masterySection.appendChild(el("h3", { id: "b1SecMasteryTitle", class: "b1-section-title" }, t("حالة الكلمات والدقة", "Word Mastery & Accuracy")));
    var masteryGrid = el("div", { id: "progressMasteryCards", class: "b1-kpi-grid" });
    masterySection.appendChild(masteryGrid);

    // مخطط آخر 7 أيام (SVG)
    var chartSection = el("section", { class: "b1-section" });
    chartSection.appendChild(el("h3", { id: "b1SecChartTitle", class: "b1-section-title" }, t("نشاط آخر 7 أيام", "Last 7 Days Activity")));
    var chartHost = el("div", { id: "progressChartHost", class: "b1-chart-host" });
    chartSection.appendChild(chartHost);

    // خريطة النشاط 30 يوماً
    var heatSection = el("section", { class: "b1-section" });
    heatSection.appendChild(el("h3", { id: "b1SecHeatTitle", class: "b1-section-title" }, t("خريطة النشاط (آخر 30 يوماً)", "30-Day Activity Heatmap")));
    var heatHost = el("div", { id: "progressHeatmapHost", class: "b1-heatmap" });
    heatSection.appendChild(heatHost);

    // أكثر الكلمات خطأ
    var missedSection = el("section", { class: "b1-section", id: "progressMissedSection" });
    missedSection.appendChild(el("h3", { id: "b1SecMissedTitle", class: "b1-section-title" }, t("أكثر الكلمات خطأ", "Most Missed Words")));
    var missedHost = el("div", { id: "progressMissedHost", class: "b1-missed-list" });
    missedSection.appendChild(missedHost);

    // مكان اختياري قابل للطي لبطاقة أدوات المراجعة المنقولة من الرئيسية حتى لا تتعطل أزرارها
    var toolsDetails = el("details", { class: "b1-tools-details", id: "progressToolsDetails", hidden: "hidden" });
    toolsDetails.appendChild(el("summary", { id: "b1ToolsSummary", class: "b1-tools-summary" }, t("أدوات المراجعة والمجموعات", "Review & Collections Tools")));
    var toolsHost = el("div", { id: "progressToolsHost", class: "b1-tools-host" });
    toolsDetails.appendChild(toolsHost);

    body.appendChild(liveStatsSection);
    body.appendChild(masterySection);
    body.appendChild(chartSection);
    body.appendChild(heatSection);
    body.appendChild(missedSection);
    body.appendChild(toolsDetails);

    dialog.appendChild(head);
    dialog.appendChild(body);
    overlay.appendChild(dialog);
    document.body.appendChild(overlay);

    closeBtn.addEventListener("click", closeProgressModal);
    overlay.addEventListener("click", function (ev) {
      if (ev.target === overlay) closeProgressModal();
    });
    document.addEventListener("keydown", function (ev) {
      if (ev.key === "Escape" && !overlay.hidden) closeProgressModal();
    });

    return overlay;
  }

  function refreshProgressModalLabels() {
    var map = [
      ["progressModalTitle", "التقدم والإحصائيات", "Progress & Statistics"],
      ["b1SecLiveTitle", "ملخص اليوم والهدف", "Daily Summary & Goal"],
      ["b1SecMasteryTitle", "حالة الكلمات والدقة", "Word Mastery & Accuracy"],
      ["b1SecChartTitle", "نشاط آخر 7 أيام", "Last 7 Days Activity"],
      ["b1SecHeatTitle", "خريطة النشاط (آخر 30 يوماً)", "30-Day Activity Heatmap"],
      ["b1SecMissedTitle", "أكثر الكلمات خطأ", "Most Missed Words"],
      ["b1ToolsSummary", "أدوات المراجعة والمجموعات", "Review & Collections Tools"]
    ];
    map.forEach(function (item) {
      var n = document.getElementById(item[0]);
      if (n) n.textContent = t(item[1], item[2]);
    });
    var closeBtn = document.getElementById("closeProgressModalBtn");
    if (closeBtn) closeBtn.setAttribute("aria-label", t("إغلاق", "Close"));
  }

  function renderProgressModalContent() {
    refreshProgressModalLabels();
    var trend = computeTrend();
    var info = inspectExternalState();

    var badge = document.getElementById("progressTrendBadge");
    if (badge) {
      badge.className = "b1-trend-pill trend-" + trend.status;
      badge.textContent = trend.status === "up"
        ? t("أداء صاعد", "Trending Up")
        : trend.status === "down"
          ? t("يحتاج مراجعة", "Needs Review")
          : t("بداية جديدة", "Fresh Start");
    }

    var kpiHost = document.getElementById("progressMasteryCards");
    if (kpiHost) {
      while (kpiHost.firstChild) kpiHost.removeChild(kpiHost.firstChild);
      var totalAttempts = info.quizCorrect + info.quizWrong;
      var accuracy = totalAttempts > 0 ? Math.round((info.quizCorrect / totalAttempts) * 100) + "%" : "--";
      var cards = [
        { label: t("كلمات درستها", "Words Studied"), value: String(info.studiedCount), tone: "neutral" },
        { label: t("كلمات أتقنتها فعلياً", "Words Mastered"), value: String(info.masteredCount), tone: info.masteredCount > 0 ? "ok" : "neutral" },
        { label: t("دقة الاختبارات", "Quiz Accuracy"), value: accuracy, tone: totalAttempts > 0 ? ((info.quizCorrect / totalAttempts) >= 0.7 ? "ok" : "bad") : "neutral" },
        { label: t("مقارنة الأسبوع", "Weekly Delta"), value: trend.last7 + " / " + trend.prev7, tone: trend.status === "up" ? "ok" : (trend.status === "down" ? "bad" : "neutral") }
      ];
      cards.forEach(function (c) {
        var box = el("div", { class: "b1-kpi-card tone-" + c.tone });
        box.appendChild(el("div", { class: "b1-kpi-val" }, c.value));
        box.appendChild(el("div", { class: "b1-kpi-label" }, c.label));
        kpiHost.appendChild(box);
      });
    }

    // مخطط آخر 7 أيام SVG
    var chartHost = document.getElementById("progressChartHost");
    if (chartHost) {
      while (chartHost.firstChild) chartHost.removeChild(chartHost.firstChild);
      var today = new Date();
      var days = [];
      var maxVal = 1;
      for (var i = 6; i >= 0; i--) {
        var d = new Date(today.getFullYear(), today.getMonth(), today.getDate() - i);
        var dk = localDateKey(d);
        var val = Number(trend.log[dk]) || 0;
        if (val > maxVal) maxVal = val;
        days.push({ label: dk.slice(5), value: val });
      }
      var svgW = 360;
      var svgH = 128;
      var barW = 32;
      var gap = 16;
      var startX = 20;
      var chartSvg = svgEl("svg", { viewBox: "0 0 " + svgW + " " + svgH, class: "b1-bar-svg", role: "img", "aria-label": t("مخطط آخر 7 أيام", "7-day activity chart") });
      days.forEach(function (item, idx) {
        var x = startX + idx * (barW + gap);
        var maxBarH = 78;
        var h = item.value > 0 ? Math.max(8, Math.round((item.value / maxVal) * maxBarH)) : 4;
        var y = 96 - h;
        var fill = item.value > 0 ? "var(--secondary, #3b82f6)" : "var(--border-strong)";
        chartSvg.appendChild(svgEl("rect", { x: String(x), y: String(y), width: String(barW), height: String(h), rx: "6", fill: fill }));
        var valTxt = svgEl("text", { x: String(x + barW / 2), y: String(y - 6), "text-anchor": "middle", class: "b1-svg-val" });
        valTxt.textContent = String(item.value);
        chartSvg.appendChild(valTxt);
        var lblTxt = svgEl("text", { x: String(x + barW / 2), y: "116", "text-anchor": "middle", class: "b1-svg-label" });
        lblTxt.textContent = item.label;
        chartSvg.appendChild(lblTxt);
      });
      chartHost.appendChild(chartSvg);
    }

    // خريطة 30 يوماً
    var heatHost = document.getElementById("progressHeatmapHost");
    if (heatHost) {
      while (heatHost.firstChild) heatHost.removeChild(heatHost.firstChild);
      var now = new Date();
      var maxHeat = 1;
      var cells = [];
      for (var j = 29; j >= 0; j--) {
        var dj = new Date(now.getFullYear(), now.getMonth(), now.getDate() - j);
        var keyj = localDateKey(dj);
        var cv = Number(trend.log[keyj]) || 0;
        if (cv > maxHeat) maxHeat = cv;
        cells.push({ key: keyj, val: cv });
      }
      cells.forEach(function (cell) {
        var lvl = 0;
        if (cell.val > 0) {
          var ratio = cell.val / maxHeat;
          lvl = ratio > 0.75 ? 4 : ratio > 0.5 ? 3 : ratio > 0.25 ? 2 : 1;
        }
        var box = el("div", { class: "b1-heat-cell lvl-" + lvl, title: cell.key + ": " + cell.val });
        heatHost.appendChild(box);
      });
    }

    // أكثر الكلمات خطأ
    var missedHost = document.getElementById("progressMissedHost");
    if (missedHost) {
      while (missedHost.firstChild) missedHost.removeChild(missedHost.firstChild);
      if (info.topMissed.length === 0) {
        missedHost.appendChild(el("div", { class: "b1-empty-note" }, t("لا توجد أخطاء مسجلة بعد.", "No missed words recorded yet.")));
      } else {
        info.topMissed.forEach(function (m) {
          var row = el("div", { class: "b1-missed-row" });
          row.appendChild(el("span", { class: "b1-missed-word" }, m.id));
          row.appendChild(el("span", { class: "b1-missed-count" }, String(m.wrong) + "x"));
          missedHost.appendChild(row);
        });
      }
    }
  }

  function openProgressModal() {
    var modal = buildProgressModal();
    renderProgressModalContent();
    modal.hidden = false;
    document.body.classList.add("b1-modal-open");
  }

  function closeProgressModal() {
    var modal = document.getElementById("progressModal");
    if (modal) modal.hidden = true;
    document.body.classList.remove("b1-modal-open");
  }

  function cleanHomeAndRelocate() {
    var home = document.getElementById("homeView");
    if (!home || home.dataset.b1Cleaned === "1") return;
    home.dataset.b1Cleaned = "1";
    buildProgressModal();
    var statsHost = document.getElementById("progressLiveStatsHost");

    // نقل بطاقات الإحصائيات (.stat-card) فقط إلى نافذة التقدم، وإبقاء .collections-card و#dailyFiveList و#levelsGrid في الرئيسية
    var heroGrid = home.querySelector(".hero-grid");
    if (heroGrid && statsHost) {
      var children = Array.prototype.slice.call(heroGrid.children);
      children.forEach(function (card) {
        var hasKeep = card.querySelector("#continueBlock, #dailyFiveList, #levelsGrid");
        if (!hasKeep && card.classList.contains("stat-card")) {
          statsHost.appendChild(card);
        }
      });
      if (heroGrid.children.length === 0) {
        heroGrid.hidden = true;
      } else if (heroGrid.children.length === 1) {
        heroGrid.classList.add("b1-hero-single");
      }
    }
  }

  function collapseAdvancedColorControls() {
    var pHex = document.getElementById("primaryHexInput");
    var sHex = document.getElementById("secondaryHexInput");
    if (!pHex || !sHex) return;
    if (document.getElementById("b1AdvancedColorsWrap")) return;

    // البحث عن أصغر أب مشترك يحتوي فقط على حقول الألوان بدون الهدف اليومي أو عناصر الصفحة الأخرى
    var node = pHex.parentElement;
    var target = null;
    while (node && node !== document.body) {
      if (node.contains(sHex)) {
        var hasUnrelated = node.querySelector("#dailyGoalSelect, #fontSizeSelect, #perfSelect, #themeToggleBtn");
        if (!hasUnrelated) {
          target = node;
        }
        break;
      }
      node = node.parentElement;
    }
    if (!target || !target.parentElement) return;

    var wrap = el("div", { id: "b1AdvancedColorsWrap", class: "b1-adv-colors" });
    var toggle = el("button", { type: "button", class: "secondary b1-adv-toggle", "aria-expanded": "false" }, t("تخصيص متقدم للألوان (Hex / RGB)", "Advanced Color Customization (Hex / RGB)"));
    var inner = el("div", { class: "b1-adv-body", hidden: "hidden" });

    target.parentElement.insertBefore(wrap, target);
    inner.appendChild(target);
    wrap.appendChild(toggle);
    wrap.appendChild(inner);

    toggle.addEventListener("click", function () {
      var willOpen = inner.hidden;
      inner.hidden = !willOpen;
      toggle.setAttribute("aria-expanded", willOpen ? "true" : "false");
    });
  }

  function slugifyWord(word) {
    return String(word || "")
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-|-$/g, "")
      .slice(0, 48);
  }

  function loadAudioManifest() {
    if (audioManifestCache) return Promise.resolve(audioManifestCache);
    return fetch("./audio/manifest.json", { cache: "no-store" })
      .then(function (res) { return res.ok ? res.json() : null; })
      .then(function (data) {
        audioManifestCache = data || { enabled: false, files: {} };
        return audioManifestCache;
      })
      .catch(function () {
        audioManifestCache = { enabled: false, files: {} };
        return audioManifestCache;
      });
  }

  // واجهة جاهزة لربط ملفات MP3 لاحقاً بدون كسر صوت المتصفح الحالي
  window.VocabMediaSlots = {
    getAudioPath: function (word, accent, gender) {
      var acc = accent === "en-GB" ? "en-GB" : "en-US";
      var gen = gender === "male" ? "male" : "female";
      return "./audio/" + acc + "/" + gen + "/" + slugifyWord(word) + ".mp3";
    },
    playWordOrFallback: function (word, opts, fallbackFn) {
      opts = opts || {};
      loadAudioManifest().then(function (manifest) {
        if (!manifest || !manifest.enabled) {
          if (typeof fallbackFn === "function") fallbackFn();
          return;
        }
        var acc = opts.accent === "en-GB" ? "en-GB" : "en-US";
        var gen = opts.gender === "male" ? "male" : "female";
        var slug = slugifyWord(word);
        var rel = acc + "/" + gen + "/" + slug + ".mp3";
        var hasListed = manifest.files && (manifest.files[rel] === true || Array.isArray(manifest.files) && manifest.files.indexOf(rel) !== -1);
        if (!hasListed) {
          if (typeof fallbackFn === "function") fallbackFn();
          return;
        }
        var player = new Audio("./audio/" + rel);
        player.play().catch(function () {
          if (typeof fallbackFn === "function") fallbackFn();
        });
      });
    },
    recordActivity: recordActivity,
    recordWordAttempt: recordWordAttempt,
    refreshProgress: function () {
      updateProgressHeaderTrend();
      var modal = document.getElementById("progressModal");
      if (modal && !modal.hidden) renderProgressModalContent();
    }
  };

  function init() {
    enforceAutoContrast();
    cleanHomeAndRelocate();
    collapseAdvancedColorControls();
    updateProgressHeaderTrend();

    var openBtn = document.getElementById("openProgressBtn");
    if (openBtn && !openBtn.dataset.b1Bound) {
      openBtn.dataset.b1Bound = "1";
      openBtn.addEventListener("click", openProgressModal);
    }

    // مراقبة تغيّر الثيم أو الألوان لإعادة ضبط التباين تلقائياً
    var mo = new MutationObserver(function () {
      enforceAutoContrast();
      var advToggle = document.querySelector("#b1AdvancedColorsWrap .b1-adv-toggle");
      if (advToggle) advToggle.textContent = t("تخصيص متقدم للألوان (Hex / RGB)", "Advanced Color Customization (Hex / RGB)");
      refreshProgressModalLabels();
      updateProgressHeaderTrend();
    });
    mo.observe(document.documentElement, { attributes: true, attributeFilter: ["data-theme", "style", "lang", "dir"] });
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", init);
  } else {
    init();
  }
})();
