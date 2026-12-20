(function () {
  "use strict";
  var SWIPE_KEY = "vocab_swipe_dir_v1";

  function isEn() {
    var l = (document.documentElement.getAttribute("lang") || "").toLowerCase();
    return l.indexOf("en") === 0 || document.documentElement.dir === "ltr";
  }
  function t(ar, en) { return isEn() ? en : ar; }

  /* 1) إصلاح أيقونة الشمس/القمر */
  function syncThemeIcons() {
    var theme = document.documentElement.getAttribute("data-theme") || "";
    var isDark = theme === "dark" || document.body.classList.contains("dark");
    var sun = document.getElementById("themeIconSun");
    var moon = document.getElementById("themeIconMoon");
    if (sun) {
      if (isDark) sun.removeAttribute("hidden"); else sun.setAttribute("hidden", "hidden");
    }
    if (moon) {
      if (isDark) moon.setAttribute("hidden", "hidden"); else moon.removeAttribute("hidden");
    }
  }

  /* 2) تنظيف الرئيسية + إخفاء شريط الاختبارات السريعة القديم بالكامل */
  function cleanHome() {
    var home = document.getElementById("homeView") || document.querySelector("main");
    if (!home) return;
    var targets = [
      "إكمال التعلّم", "إكمال التعلم", "كمل من اخر درس", "كمل من آخر درس",
      "ملخص آخر 7 أيام", "خريطة النشاط (30 يوم)", "دقة الاختبارات وأكثر الكلمات خطأ",
      "اختبار سريع", "تحدي السرعة (5ث)"
    ];
    Array.prototype.slice.call(home.querySelectorAll("section, .card, .panel, .quick-quiz-bar")).forEach(function (el) {
      if (el.id === "levelsGrid" || el.querySelector("#levelsGrid") || el.querySelector("#lessonsGrid")) return;
      var txt = (el.textContent || "").trim();
      if (!txt || txt.length >= 420) return;
      if (txt.indexOf("كلمة اليوم") !== -1 || txt.indexOf("مهمة اليوم") !== -1) return;
      for (var i = 0; i < targets.length; i++) {
        if (txt.indexOf(targets[i]) !== -1) {
          el.classList.add("p-clean-hidden");
          break;
        }
      }
    });
  }

  function hideLegacyQuizBar() {
    var keys = ["اختبار سريع", "عربي - إنجليزي", "استماع فقط", "إكمال الفراغ", "المطابقة (30ث)", "إملاء صوتي", "تحدي السرعة (5ث)"];
    Array.prototype.slice.call(document.querySelectorAll("div, section, nav, .quick-quiz-bar, .filter-bar")).forEach(function (el) {
      if (el.id === "levelsGrid" || el.id === "homeView" || el.id === "levelView" || el.id === "lessonView") return;
      if (el.tagName === "MAIN" || el.tagName === "BODY") return;
      if (el.querySelector("#levelsGrid") || el.querySelector("#lessonsGrid")) return;
      var txt = (el.textContent || "").trim();
      if (!txt || txt.length > 380) return;
      var hits = 0;
      for (var i = 0; i < keys.length; i++) {
        if (txt.indexOf(keys[i]) !== -1) hits++;
      }
      if (hits >= 3) el.classList.add("p-clean-hidden");
    });
  }

  /* 3) تحويل القوائم المنسدلة (<select>) إلى قوائم بثيم الموقع */
  function upgradeSelect(sel) {
    if (!sel || sel.dataset.pUpgraded === "1") return;
    if (sel.multiple || sel.size > 1) return;
    sel.dataset.pUpgraded = "1";
    sel.style.display = "none";

    var wrap = document.createElement("div");
    wrap.className = "p-dd-wrap";
    var btn = document.createElement("button");
    btn.type = "button";
    btn.className = "p-dd-btn";
    btn.setAttribute("aria-expanded", "false");

    var lbl = document.createElement("span");
    var arrow = document.createElement("span");
    arrow.textContent = "▾";
    btn.appendChild(lbl);
    btn.appendChild(arrow);

    var menu = document.createElement("div");
    menu.className = "p-dd-menu";
    menu.hidden = true;

    function rebuild() {
      while (menu.firstChild) menu.removeChild(menu.firstChild);
      var cur = sel.options[sel.selectedIndex];
      lbl.textContent = cur ? cur.textContent : "";
      Array.prototype.slice.call(sel.options).forEach(function (opt, idx) {
        var it = document.createElement("button");
        it.type = "button";
        it.className = "p-dd-item" + (idx === sel.selectedIndex ? " is-selected" : "");
        it.textContent = opt.textContent;
        it.addEventListener("click", function () {
          sel.selectedIndex = idx;
          sel.dispatchEvent(new Event("change", { bubbles: true }));
          rebuild();
          menu.hidden = true;
          btn.setAttribute("aria-expanded", "false");
        });
        menu.appendChild(it);
      });
    }

    btn.addEventListener("click", function (ev) {
      ev.stopPropagation();
      var open = !menu.hidden;
      document.querySelectorAll(".p-dd-menu").forEach(function (m) { m.hidden = true; });
      menu.hidden = open;
      btn.setAttribute("aria-expanded", open ? "false" : "true");
    });

    sel.parentElement.insertBefore(wrap, sel.nextSibling);
    wrap.appendChild(btn);
    wrap.appendChild(menu);
    rebuild();
  }

  function upgradeAllSelects() {
    document.querySelectorAll("select").forEach(upgradeSelect);
  }

  document.addEventListener("click", function () {
    document.querySelectorAll(".p-dd-menu").forEach(function (m) { m.hidden = true; });
    document.querySelectorAll(".p-dd-btn").forEach(function (b) { b.setAttribute("aria-expanded", "false"); });
  });

  /* 4) دعم تقليب البطاقات بالسحب باللمس (يمين/يسار أو فوق/تحت) */
  function attachSwipe() {
    var startX = 0, startY = 0, tracking = false;
    document.addEventListener("touchstart", function (ev) {
      var card = ev.target.closest && ev.target.closest(".flashcard, .b2-smart-card, #flashcardWrap");
      if (!card || !ev.touches || !ev.touches[0]) return;
      startX = ev.touches[0].clientX;
      startY = ev.touches[0].clientY;
      tracking = true;
    }, { passive: true });

    document.addEventListener("touchend", function (ev) {
      if (!tracking || !ev.changedTouches || !ev.changedTouches[0]) return;
      tracking = false;
      var dx = ev.changedTouches[0].clientX - startX;
      var dy = ev.changedTouches[0].clientY - startY;
      var mode = localStorage.getItem(SWIPE_KEY) || "horizontal";
      var delta = mode === "vertical" ? dy : dx;
      if (Math.abs(delta) < 55) return;

      var nextBtn = document.querySelector("#nextCardBtn, .b2-smart-controls button[aria-label='التالي'], .b2-smart-controls button[aria-label='Next']");
      var prevBtn = document.querySelector("#prevCardBtn, .b2-smart-controls button[aria-label='السابق'], .b2-smart-controls button[aria-label='Previous']");
      if (delta < 0 && nextBtn) nextBtn.click();
      else if (delta > 0 && prevBtn) prevBtn.click();
    }, { passive: true });
  }

  /* 5) شريط تذكير لطيف */
  function mountWelcomeBanner() {
    if (document.getElementById("pWelcomeBanner")) return;
    if (sessionStorage.getItem("p_banner_closed") === "1") return;
    var main = document.querySelector("main") || document.body;
    var bar = document.createElement("div");
    bar.id = "pWelcomeBanner";
    var msg = document.createElement("span");
    msg.textContent = t("مرحباً! ركّز على هدفك اليومي بخطوات قصيرة ومريحة.", "Welcome! Keep your daily streak steady with short sessions.");
    var close = document.createElement("button");
    close.type = "button";
    close.textContent = t("إغلاق", "Dismiss");
    close.addEventListener("click", function () {
      sessionStorage.setItem("p_banner_closed", "1");
      bar.remove();
    });
    bar.appendChild(msg);
    bar.appendChild(close);
    main.insertBefore(bar, main.firstChild);
  }

  /* 6) خيار اتجاه السحب + تصفير العداد التجريبي */
  function mountSettingsExtras() {
    if (document.getElementById("pSettingsBox")) return;
    var anchor = document.getElementById("b2SettingsMethodsBtn") || document.getElementById("dailyGoalSelect");
    if (!anchor || !anchor.parentElement) return;

    var box = document.createElement("div");
    box.id = "pSettingsBox";
    box.className = "p-settings-box";

    var row1 = document.createElement("div");
    row1.className = "p-settings-row";
    var lbl = document.createElement("span");
    lbl.textContent = t("اتجاه سحب البطاقات:", "Card swipe direction:");
    var toggle = document.createElement("button");
    toggle.type = "button";
    function paintSwipe() {
      var m = localStorage.getItem(SWIPE_KEY) || "horizontal";
      toggle.textContent = m === "vertical" ? t("فوق / تحت", "Up / Down") : t("يمين / يسار", "Left / Right");
    }
    toggle.addEventListener("click", function () {
      var cur = localStorage.getItem(SWIPE_KEY) || "horizontal";
      localStorage.setItem(SWIPE_KEY, cur === "horizontal" ? "vertical" : "horizontal");
      paintSwipe();
    });
    paintSwipe();
    row1.appendChild(lbl);
    row1.appendChild(toggle);

    var row2 = document.createElement("div");
    row2.className = "p-settings-row";
    var resetBtn = document.createElement("button");
    resetBtn.type = "button";
    resetBtn.className = "p-danger-btn";
    resetBtn.textContent = t("تصفير العداد والإحصائيات التجريبية", "Reset test stats & counters");
    resetBtn.addEventListener("click", function () {
      if (!confirm(t("هل تريد تصفير أرقام التقدم والإحصائيات التجريبية والبدء من الصفر؟ (تبقى إعداداتك وثيمك كما هي)", "Reset progress stats and start fresh? (Settings stay saved)"))) return;
      try {
        Object.keys(localStorage).forEach(function (k) {
          if (k.indexOf("vocab_") === 0 && k !== SWIPE_KEY && k !== "vocab_study_methods_v1") {
            localStorage.removeItem(k);
          }
        });
      } catch (e) {}
      location.reload();
    });
    row2.appendChild(resetBtn);

    box.appendChild(row1);
    box.appendChild(row2);
    anchor.parentElement.insertBefore(box, anchor.nextSibling);
  }

  /* 7) دعم زر وسحب الرجوع (Android Back / Swipe-Back) عبر history حتى لا يخرج من الموقع */
  var toastTimer = null;
  function showBackToast(msg) {
    var el = document.getElementById("pBackToast");
    if (!el) {
      el = document.createElement("div");
      el.id = "pBackToast";
      document.body.appendChild(el);
    }
    el.textContent = msg;
    el.classList.add("is-show");
    if (toastTimer) clearTimeout(toastTimer);
    toastTimer = setTimeout(function () { el.classList.remove("is-show"); }, 1800);
  }

  function isVisible(el) {
    return Boolean(el && !el.hidden && el.offsetParent !== null);
  }

  function getActiveView() {
    if (isVisible(document.getElementById("lessonView"))) return "lesson";
    if (isVisible(document.getElementById("levelView"))) return "level";
    if (isVisible(document.getElementById("homeView")) || isVisible(document.getElementById("levelsGrid"))) return "home";
    return "other";
  }

  function findVisibleAppModal() {
    var b2 = document.querySelectorAll(".b2-overlay");
    if (b2.length) return { kind: "b2", el: b2[b2.length - 1] };
    var candidates = document.querySelectorAll('.modal:not([hidden]), [role="dialog"]:not([hidden]), #settingsModal:not([hidden]), #statsModal:not([hidden])');
    for (var i = candidates.length - 1; i >= 0; i--) {
      if (isVisible(candidates[i])) return { kind: "app", el: candidates[i] };
    }
    return null;
  }

  function clickBackIn(container) {
    if (!container) return false;
    var selectors = [
      "#backToLevelBtn", "#backToHomeBtn", "#lessonBackBtn", "#levelBackBtn",
      "[data-back]", ".back-btn", "button.back"
    ];
    for (var i = 0; i < selectors.length; i++) {
      var b = container.querySelector(selectors[i]);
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
    if (m.kind === "b2") {
      var cb = m.el.querySelector(".b2-head button");
      if (cb) { cb.click(); return true; }
      m.el.remove();
      return true;
    }
    var appClose = m.el.querySelector('[data-close], .modal-close, .close-btn, button[aria-label*="إغلاق"], button[aria-label*="Close"], button[aria-label*="close"]');
    if (appClose) { appClose.click(); return true; }
    return false;
  }

  var lastNavSig = "";
  function pushGuard(stateObj) {
    try { history.pushState(stateObj, "", location.href); } catch (e) {}
  }

  function syncHistoryState() {
    var modal = findVisibleAppModal();
    var view = getActiveView();
    var sig = modal ? ("modal:" + (modal.el.id || "dlg")) : ("view:" + view);
    if (sig === lastNavSig) return;
    lastNavSig = sig;
    if (sig !== "view:home" && sig !== "view:other") {
      pushGuard({ vnav: sig, t: Date.now() });
    }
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
      var openMenus = document.querySelectorAll(".p-dd-menu:not([hidden])");
      if (openMenus.length) {
        openMenus.forEach(function (m) { m.hidden = true; });
        pushGuard({ vnav: "menu-closed" });
        return;
      }

      var modal = findVisibleAppModal();
      if (modal && closeModalNode(modal)) {
        lastNavSig = "view:" + getActiveView();
        return;
      }

      var view = getActiveView();
      if (view === "lesson" && clickBackIn(document.getElementById("lessonView"))) {
        lastNavSig = "view:level";
        return;
      }
      if (view === "level" && clickBackIn(document.getElementById("levelView"))) {
        lastNavSig = "view:home";
        return;
      }

      pushGuard({ vnav: "home-guard" });
      showBackToast(t("أنت في الصفحة الرئيسية", "You are on the home screen"));
    });
  }

  function boot() {
    syncThemeIcons();
    cleanHome();
    hideLegacyQuizBar();
    upgradeAllSelects();
    attachSwipe();
    mountWelcomeBanner();
    mountSettingsExtras();
    initBackNavigation();

    var obsTimer = null;
    var mo = new MutationObserver(function () {
      if (obsTimer) clearTimeout(obsTimer);
      obsTimer = setTimeout(function () {
        syncThemeIcons();
        cleanHome();
        hideLegacyQuizBar();
        upgradeAllSelects();
        mountSettingsExtras();
        syncHistoryState();
      }, 90);
    });
    mo.observe(document.documentElement, { attributes: true, attributeFilter: ["data-theme", "class", "hidden", "style"], childList: true, subtree: true });
  }

  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", boot);
  else boot();
})();