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

  /* 2) تنظيف الواجهة الرئيسية من الأقسام المكررة */
  function cleanHome() {
    var home = document.getElementById("homeView") || document.querySelector("main");
    if (!home) return;
    var targets = [
      "إكمال التعلّم", "إكمال التعلم", "كمل من اخر درس", "كمل من آخر درس",
      "ملخص آخر 7 أيام", "خريطة النشاط (30 يوم)", "دقة الاختبارات وأكثر الكلمات خطأ",
      "اختبار سريع", "تحدي السرعة (5ث)"
    ];
    Array.prototype.slice.call(home.querySelectorAll("section, .card, .panel, .quick-quiz-bar")).forEach(function (el) {
      if (el.id === "levelsGrid" || el.querySelector("#levelsGrid")) return;
      var txt = (el.textContent || "").trim();
      for (var i = 0; i < targets.length; i++) {
        if (txt.indexOf(targets[i]) !== -1 && txt.length < 420) {
          el.classList.add("p-clean-hidden");
          break;
        }
      }
    });
  }

  /* 3) تحويل القوائم المنسدلة (<select>) إلى قوائم مخصّصة بثيم الموقع */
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

  /* 5) شريط تذكير لطيف عند فتح التطبيق */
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

  /* 6) خيار اتجاه السحب + زر تصفير العداد التجريبي داخل الإعدادات */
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

  function boot() {
    syncThemeIcons();
    cleanHome();
    upgradeAllSelects();
    attachSwipe();
    mountWelcomeBanner();
    mountSettingsExtras();

    var mo = new MutationObserver(function () {
      syncThemeIcons();
      upgradeAllSelects();
      mountSettingsExtras();
    });
    mo.observe(document.documentElement, { attributes: true, attributeFilter: ["data-theme", "class"], childList: true, subtree: true });
  }

  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", boot);
  else boot();
})();