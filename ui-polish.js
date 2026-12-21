(function () {
  "use strict";

  var SWIPE_KEY = "vocab_swipe_dir_v1";
  var LAST_POS_KEY = "vocab_last_pos_v1";
  var GOAL_DISMISS_KEY = "vocab_goal_dismiss_v1";
  var BANNER_CLOSED_KEY = "p_banner_closed_v9";

  var isMutating = false;
  var lastDataError = null;
  var undoTimer = null;
  var backToastTimer = null;
  var lastNavSig = "";
  var lastRestoredLessonKey = "";
  var lastGoalDoneDate = "";

  function isEn() {
    var l = (document.documentElement.getAttribute("lang") || "").toLowerCase();
    return l.indexOf("en") === 0 || document.documentElement.dir === "ltr";
  }

  function t(ar, en) {
    return isEn() ? en : ar;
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
    if (!el || el.hidden || el.classList.contains("p-clean-hidden")) return false;
    return el.offsetParent !== null || getComputedStyle(el).position === "fixed";
  }

  function safeSetTimeout(fn, ms) {
    return window.setTimeout(fn, ms);
  }

  function runDomWrite(fn) {
    if (isMutating) return;
    isMutating = true;
    try {
      fn();
    } catch (e) {}
    finally {
      isMutating = false;
    }
  }

  /* ============================================================
     1) مراقبة طلبات البيانات للتمييز الدقيق بين انقطاع النت و 404
     ============================================================ */
  function installFetchMonitor() {
    if (window.__pFetchWrapped || typeof window.fetch !== "function") return;
    window.__pFetchWrapped = true;
    var origFetch = window.fetch;

    window.fetch = function (input, init) {
      var url = "";
      try {
        url = typeof input === "string" ? input : (input && input.url ? input.url : "");
      } catch (e) {}
      var isDataJson = /\.json(\?|$)/i.test(url) && !/manifest\.json/i.test(url);

      return origFetch.apply(this, arguments).then(function (res) {
        if (isDataJson) {
          if (res && res.ok) {
            lastDataError = null;
          } else if (res) {
            var st = Number(res.status) || 0;
            if (st === 404 || st === 410) {
              lastDataError = { kind: "missing", status: st, at: Date.now() };
            } else {
              lastDataError = { kind: "network", status: st, at: Date.now() };
            }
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
     2) إشعار التراجع السريع (Undo Toast) وإشعار الرجوع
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
    var changed = [];
    var seen = {};
    Object.keys(before || {}).forEach(function (k) {
      seen[k] = true;
      if (before[k] !== (after ? after[k] : undefined)) changed.push(k);
    });
    Object.keys(after || {}).forEach(function (k) {
      if (!seen[k]) changed.push(k);
    });
    return changed;
  }

  function attachUndoInterceptor() {
    var lastSnap = null;
    var lastActionLabel = "";
    var actionPattern = /(تخطي|حذف|إزالة|مسح|نجمة|مفضل|محفوظ|متقن|إتقان|skip|delete|remove|bookmark|save|master)/i;

    document.addEventListener("pointerdown", function (ev) {
      var btn = ev.target && ev.target.closest ? ev.target.closest("button") : null;
      if (!btn) return;
      if (btn.closest("#pUndoToast, #pSettingsBox, .p-dd-wrap, .b2-overlay, .p-quiet-overlay, #homeView > #pHomeQuickTools")) return;
      var inStudyArea = Boolean(btn.closest(".flashcard, .word-card, #lessonView, #savedView, #bookmarksView, .word-list, .word-row"));
      if (!inStudyArea) return;
      var txt = (btn.textContent || "") + " " + (btn.getAttribute("aria-label") || "") + " " + (btn.getAttribute("title") || "");
      if (!actionPattern.test(txt)) return;
      if (/^(إغلاق|close|رجوع|back|التالي|السابق|next|prev)/i.test((btn.textContent || "").trim())) return;

      lastSnap = snapshotVocabStorage();
      lastActionLabel = (btn.textContent || btn.getAttribute("aria-label") || "").trim().slice(0, 28);
    }, true);

    document.addEventListener("click", function () {
      if (!lastSnap) return;
      var snapCopy = lastSnap;
      var labelCopy = lastActionLabel;
      lastSnap = null;
      lastActionLabel = "";

      safeSetTimeout(function () {
        var now = snapshotVocabStorage();
        var changed = diffStorageKeys(snapCopy, now).filter(function (k) {
          return k !== LAST_POS_KEY && k !== GOAL_DISMISS_KEY;
        });
        if (changed.length > 0) {
          showUndoToast(
            t("تم تحديث الحالة" + (labelCopy ? " (" + labelCopy + ")" : ""), "Updated" + (labelCopy ? " (" + labelCopy + ")" : "")),
            function () {
              restoreVocabStorage(snapCopy);
              changed.forEach(function (k) {
                if (!(k in snapCopy)) {
                  try { localStorage.removeItem(k); } catch (e) {}
                }
              });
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
     3) أيقونة الشمس / القمر + شريط انقطاع الإنترنت الصامت
     ============================================================ */
  function syncThemeIcons() {
    var theme = document.documentElement.getAttribute("data-theme") || "";
    var isDark = theme === "dark" || document.body.classList.contains("dark");
    var sun = document.getElementById("themeIconSun");
    var moon = document.getElementById("themeIconMoon");
    if (sun) {
      if (isDark) sun.removeAttribute("hidden");
      else sun.setAttribute("hidden", "hidden");
    }
    if (moon) {
      if (isDark) moon.setAttribute("hidden", "hidden");
      else moon.removeAttribute("hidden");
    }
  }

  function syncOfflineBar() {
    var bar = document.getElementById("pOfflineBar");
    if (!bar) {
      bar = document.createElement("div");
      bar.id = "pOfflineBar";
      bar.setAttribute("role", "status");
      bar.textContent = t("انقطع الاتصال بالإنترنت — ستظهر البيانات المحفوظة فقط حتى يعود الاتصال.", "You are offline — cached content remains available until connection returns.");
      document.body.insertBefore(bar, document.body.firstChild);
    }
    bar.hidden = navigator.onLine !== false;
  }

  /* ============================================================
     4) تنظيف الرئيسية + نقل البحث للأعلى + كلمة اليوم ومهمة اليوم جنب بعض
     ============================================================ */
  function findHomeRoot() {
    return document.getElementById("homeView") || document.querySelector("main");
  }

  function findHeadingCard(home, patterns, excludeNodes) {
    if (!home) return null;
    var candidates = home.querySelectorAll("h1, h2, h3, h4, strong, span, div, p, label");
    var bestCard = null;

    for (var i = 0; i < candidates.length; i++) {
      var node = candidates[i];
      if (node.closest("#levelsGrid, #lessonsGrid, #pHomeQuickTools, #pWelcomeBanner, #pGoalBanner, #pOfflineBar, .b2-overlay, .p-quiet-overlay")) continue;
      if (node.children.length > 2) continue;

      var txt = (node.textContent || "").trim();
      if (!txt || txt.length > 52) continue;

      var matched = false;
      for (var p = 0; p < patterns.length; p++) {
        if (patterns[p].test(txt)) { matched = true; break; }
      }
      if (!matched) continue;

      var cur = node;
      var chosen = null;
      while (cur && cur !== home && cur !== document.body && cur.tagName !== "MAIN") {
        if (excludeNodes && excludeNodes.indexOf(cur) !== -1) break;
        if (cur.id === "pHeroPair" || cur.id === "pHeroSlotWotd" || cur.id === "pHeroSlotDaily") break;
        if (cur.querySelector("#levelsGrid") || cur.querySelector("#lessonsGrid")) break;

        var tag = cur.tagName;
        var cls = String(cur.className || "");
        var isCardLike = tag === "SECTION" || tag === "ARTICLE" || /\b(card|panel|box|widget|search-wrap|search-box|hero)\b/i.test(cls);
        if (isCardLike) {
          chosen = cur;
        }
        if (cur.parentElement === home) {
          if (!chosen) chosen = cur;
          break;
        }
        cur = cur.parentElement;
      }

      if (chosen) {
        var cTxt = (chosen.textContent || "");
        if (cTxt.length < 900) {
          bestCard = chosen;
          break;
        }
      }
    }
    return bestCard;
  }

  function hasSearchInput(el) {
    return Boolean(el && el.querySelector('input[type="search"], input[placeholder*="بحث"], input[placeholder*="Search"], input[placeholder*="ابحث"]'));
  }

  function collapseEmptyContainers(home) {
    if (!home) return;
    var nodes = Array.prototype.slice.call(home.querySelectorAll("div, section"));
    nodes.forEach(function (box) {
      if (box === home || box.id === "levelsGrid" || box.id === "pHeroPair" || box.id === "pHeroSlotWotd" || box.id === "pHeroSlotDaily" || box.id === "pHomeQuickTools" || box.id === "pWelcomeBanner" || box.id === "pGoalBanner") return;
      if (box.closest("#levelsGrid, #lessonsGrid, #pHeroPair, #pHomeQuickTools")) return;

      var kids = Array.prototype.slice.call(box.children);
      if (!kids.length) return;

      var visibleKids = kids.filter(function (k) {
        return !k.classList.contains("p-clean-hidden") && !k.hidden;
      });
      var hadHidden = kids.some(function (k) {
        return k.classList.contains("p-clean-hidden") || k.hidden;
      });

      if (visibleKids.length === 0 && hadHidden && !hasSearchInput(box) && !(box.textContent || "").trim()) {
        box.classList.add("p-clean-hidden");
      } else if (visibleKids.length === 0 && (box.children.length === 0 || hadHidden) && (box.textContent || "").trim() === "") {
        var cs = getComputedStyle(box);
        if (cs.display === "grid" || cs.display === "flex" || parseFloat(cs.minHeight) > 40) {
          box.classList.add("p-clean-hidden");
        }
      } else if (visibleKids.length === 1 && hadHidden) {
        var style = getComputedStyle(box);
        if (style.display === "grid") {
          box.classList.add("p-collapse-grid");
          visibleKids[0].classList.add("p-hero-single");
        }
      }
    });
  }

  function cleanHome(protectedNodes) {
    var home = findHomeRoot();
    if (!home) return;
    var hideTargets = [
      "إكمال التعلّم", "إكمال التعلم", "كمل من اخر درس", "كمل من آخر درس",
      "ملخص آخر 7 أيام", "خريطة النشاط (30 يوم)", "دقة الاختبارات وأكثر الكلمات خطأ",
      "اختبار سريع", "تحدي السرعة (5ث)"
    ];

    Array.prototype.slice.call(home.querySelectorAll("section, .card, .panel, .quick-quiz-bar")).forEach(function (el) {
      if (el.id === "levelsGrid" || el.id === "pHeroPair" || el.id === "pHomeQuickTools" || el.id === "pWelcomeBanner" || el.id === "pGoalBanner") return;
      if (el.querySelector("#levelsGrid") || el.querySelector("#lessonsGrid") || hasSearchInput(el)) return;
      if (protectedNodes && protectedNodes.some(function (pn) { return pn && (pn === el || el.contains(pn) || pn.contains(el)); })) return;

      var txt = (el.textContent || "").trim();
      if (!txt || txt.length >= 420) return;
      if (txt.indexOf("كلمة اليوم") !== -1 || txt.indexOf("مهمة اليوم") !== -1 || txt.indexOf("بحث فوري") !== -1 || txt.indexOf("Word of the Day") !== -1 || txt.indexOf("Daily Task") !== -1) return;

      for (var i = 0; i < hideTargets.length; i++) {
        if (txt.indexOf(hideTargets[i]) !== -1) {
          el.classList.add("p-clean-hidden");
          break;
        }
      }
    });
  }

  function hideLegacyQuizBar() {
    var keys = ["اختبار سريع", "عربي - إنجليزي", "استماع فقط", "إكمال الفراغ", "المطابقة (30ث)", "إملاء صوتي", "تحدي السرعة (5ث)"];
    Array.prototype.slice.call(document.querySelectorAll("div, section, nav, .quick-quiz-bar, .filter-bar")).forEach(function (el) {
      if (el.id === "levelsGrid" || el.id === "homeView" || el.id === "levelView" || el.id === "lessonView" || el.id === "pHeroPair" || el.id === "pHomeQuickTools") return;
      if (el.tagName === "MAIN" || el.tagName === "BODY") return;
      if (el.querySelector("#levelsGrid") || el.querySelector("#lessonsGrid") || hasSearchInput(el)) return;
      var txt = (el.textContent || "").trim();
      if (!txt || txt.length > 380) return;
      var hits = 0;
      for (var i = 0; i < keys.length; i++) {
        if (txt.indexOf(keys[i]) !== -1) hits++;
      }
      if (hits >= 3) el.classList.add("p-clean-hidden");
    });
  }

  function collectHardWordsList() {
    var map = {};
    var out = [];
    var st = (window.VocabB2 && window.VocabB2.getState) ? window.VocabB2.getState() : null;
    var active = (window.VocabB2 && window.VocabB2.getActiveLevel) ? window.VocabB2.getActiveLevel() : null;
    var pool = [];

    if (active && active.lvl && active.lvl.lessons) {
      active.lvl.lessons.forEach(function (ls) {
        (ls.words || []).forEach(function (w) { pool.push(w); });
      });
    }
    if (window.VocabB2 && window.VocabB2.getAllWords) {
      try {
        var all = window.VocabB2.getAllWords();
        if (Array.isArray(all) && all.length) pool = all;
      } catch (e) {}
    }

    var mistakes = (st && st.mistakes) || {};
    var ratings = (st && st.ratings) || {};

    pool.forEach(function (w) {
      if (!w || !w.en) return;
      var key = String(w.id || w.en).toLowerCase();
      if (map[key]) return;
      var wid = w.id || "";
      var isHard = (wid && mistakes[wid] > 0) || (wid && (ratings[wid] === "red" || ratings[wid] === "yellow"));
      if (isHard) {
        map[key] = true;
        out.push(w.en + " = " + (w.ar || ""));
      }
    });
    return out;
  }

  function copyTextSafe(text) {
    if (navigator.clipboard && typeof navigator.clipboard.writeText === "function") {
      return navigator.clipboard.writeText(text).then(function () { return true; }, function () { return fallbackCopy(text); });
    }
    return Promise.resolve(fallbackCopy(text));
  }

  function fallbackCopy(text) {
    try {
      var ta = document.createElement("textarea");
      ta.value = text;
      ta.setAttribute("readonly", "readonly");
      ta.style.position = "fixed";
      ta.style.top = "-9999px";
      document.body.appendChild(ta);
      ta.select();
      var ok = document.execCommand("copy");
      ta.remove();
      return ok;
    } catch (e) {
      return false;
    }
  }

  function mountHomeQuickTools(home, insertAfterEl) {
    if (!home) return;
    var bar = document.getElementById("pHomeQuickTools");
    if (!bar) {
      bar = document.createElement("div");
      bar.id = "pHomeQuickTools";

      var quietBtn = document.createElement("button");
      quietBtn.type = "button";
      quietBtn.id = "pOpenQuietBtn";
      quietBtn.textContent = t("المراجعة الصامتة قبل النوم", "Quiet Bedtime Review");
      quietBtn.addEventListener("click", function () {
        if (window.VocabStudyEngine && typeof window.VocabStudyEngine.openQuietReview === "function") {
          window.VocabStudyEngine.openQuietReview();
        } else {
          showBackToast(t("افتح أي مستوى أولاً ثم أعد المحاولة", "Open a level first, then try again"));
        }
      });

      var copyBtn = document.createElement("button");
      copyBtn.type = "button";
      copyBtn.id = "pCopyHardBtn";
      copyBtn.textContent = t("نسخ الكلمات الصعبة", "Copy Hard Words");
      copyBtn.addEventListener("click", function () {
        var list = collectHardWordsList();
        if (!list.length) {
          showBackToast(t("لا توجد كلمات مسجلة كصعبة حالياً", "No hard words recorded yet"));
          return;
        }
        copyTextSafe(list.join("\n")).then(function (ok) {
          showBackToast(
            ok
              ? t("تم نسخ " + list.length + " كلمة إلى الحافظة", "Copied " + list.length + " words")
              : t("تعذر النسخ التلقائي", "Could not copy automatically")
          );
        });
      });

      bar.appendChild(quietBtn);
      bar.appendChild(copyBtn);
    }

    if (insertAfterEl && insertAfterEl.parentElement === home) {
      if (bar.previousElementSibling !== insertAfterEl) {
        home.insertBefore(bar, insertAfterEl.nextSibling);
      }
    } else if (bar.parentElement !== home) {
      home.appendChild(bar);
    }
  }

  function arrangeHomeLayout() {
    var home = findHomeRoot();
    if (!home) return;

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

    if (wotdCard && dailyCard && (wotdCard === dailyCard || wotdCard.contains(dailyCard))) {
      dailyCard = null;
    }

    cleanHome([searchCard, wotdCard, dailyCard]);
    hideLegacyQuizBar();

    /* وضع شريط الترحيب والهدف أولاً */
    var welcome = document.getElementById("pWelcomeBanner");
    var goal = document.getElementById("pGoalBanner");
    var topCursor = null;
    if (welcome && welcome.parentElement === home) topCursor = welcome;
    if (goal && goal.parentElement === home && !goal.hidden) topCursor = goal;

    /* 1) نقل البحث الفوري الشامل ليكون أول شيء أعلى الصفحة الرئيسية */
    if (searchCard && !searchCard.classList.contains("p-clean-hidden")) {
      searchCard.classList.add("p-search-top");
      if (topCursor) {
        if (searchCard.parentElement !== home || searchCard.previousElementSibling !== topCursor) {
          home.insertBefore(searchCard, topCursor.nextSibling);
        }
      } else if (searchCard.parentElement !== home || home.firstElementChild !== searchCard) {
        home.insertBefore(searchCard, home.firstElementChild);
      }
      topCursor = searchCard;
    }

    /* 2) دمج كلمة اليوم ومهمة اليوم السريعة جنب بعض في صف واحد دون أي فراغ */
    if (wotdCard || dailyCard) {
      var pair = document.getElementById("pHeroPair");
      var slotWotd = document.getElementById("pHeroSlotWotd");
      var slotDaily = document.getElementById("pHeroSlotDaily");

      if (!pair) {
        pair = document.createElement("div");
        pair.id = "pHeroPair";
        pair.className = "p-hero-pair";
        slotWotd = document.createElement("div");
        slotWotd.id = "pHeroSlotWotd";
        slotWotd.className = "p-hero-slot";
        slotDaily = document.createElement("div");
        slotDaily.id = "pHeroSlotDaily";
        slotDaily.className = "p-hero-slot";
        pair.appendChild(slotWotd);
        pair.appendChild(slotDaily);
      }

      if (topCursor) {
        if (pair.parentElement !== home || pair.previousElementSibling !== topCursor) {
          home.insertBefore(pair, topCursor.nextSibling);
        }
      } else if (pair.parentElement !== home) {
        home.insertBefore(pair, home.firstElementChild);
      }

      if (wotdCard && wotdCard.parentElement !== slotWotd) {
        var oldWotdParent = wotdCard.parentElement;
        wotdCard.classList.remove("p-clean-hidden");
        slotWotd.appendChild(wotdCard);
        if (oldWotdParent && oldWotdParent !== home && oldWotdParent !== pair) {
          var remainW = Array.prototype.slice.call(oldWotdParent.children).filter(function (c) {
            return !c.classList.contains("p-clean-hidden") && !c.hidden && (c.textContent || "").trim() !== "";
          });
          if (remainW.length === 0) oldWotdParent.classList.add("p-clean-hidden");
        }
      }

      if (dailyCard && dailyCard.parentElement !== slotDaily) {
        var oldDailyParent = dailyCard.parentElement;
        dailyCard.classList.remove("p-clean-hidden");
        slotDaily.appendChild(dailyCard);
        if (oldDailyParent && oldDailyParent !== home && oldDailyParent !== pair) {
          var remainD = Array.prototype.slice.call(oldDailyParent.children).filter(function (c) {
            return !c.classList.contains("p-clean-hidden") && !c.hidden && (c.textContent || "").trim() !== "";
          });
          if (remainD.length === 0) oldDailyParent.classList.add("p-clean-hidden");
        }
      }

      var hasW = slotWotd.children.length > 0;
      var hasD = slotDaily.children.length > 0;
      slotWotd.hidden = !hasW;
      slotDaily.hidden = !hasD;
      pair.classList.toggle("is-single", !(hasW && hasD));
      topCursor = pair;
    }

    mountHomeQuickTools(home, topCursor);
    collapseEmptyContainers(home);
  }

  /* ============================================================
     5) إخفاء مسارات الملفات الحقيقية + التفريق بين انقطاع النت و 404
     ============================================================ */
  function buildCleanErrorCard(kind) {
    var card = document.createElement("div");
    card.className = "p-error-card " + (kind === "network" ? "is-network" : "is-missing");
    card.setAttribute("data-p-err-clean", "1");

    var title = document.createElement("div");
    title.className = "p-error-title";
    var sub = document.createElement("div");
    sub.className = "p-error-sub";
    var acts = document.createElement("div");
    acts.className = "p-error-actions";

    if (kind === "network") {
      title.textContent = t("تعذر الاتصال، تأكد من الإنترنت", "Connection interrupted");
      sub.textContent = t("حدث خطأ مؤقت في الشبكة أثناء جلب المحتوى.", "Please check your internet connection and try again.");
      var retryBtn = document.createElement("button");
      retryBtn.type = "button";
      retryBtn.className = "p-error-retry-btn";
      retryBtn.textContent = t("إعادة المحاولة", "Retry");
      retryBtn.addEventListener("click", function () {
        lastDataError = null;
        location.reload();
      });
      acts.appendChild(retryBtn);
    } else {
      title.textContent = t("المحتوى غير متاح حالياً", "Content currently unavailable");
      sub.textContent = t("يرجى المحاولة لاحقاً أو العودة للرئيسية.", "Please try again later or return to the home screen.");
      var homeBtn = document.createElement("button");
      homeBtn.type = "button";
      homeBtn.className = "secondary";
      homeBtn.textContent = t("العودة للرئيسية", "Back to Home");
      homeBtn.addEventListener("click", function () {
        var b = document.getElementById("backToHomeBtn");
        if (b && isVisible(b)) b.click();
        else location.hash = "#home";
      });
      acts.appendChild(homeBtn);
    }

    card.appendChild(title);
    card.appendChild(sub);
    card.appendChild(acts);
    return card;
  }

  function sanitizeErrorMessages() {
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
      if (navigator.onLine === false) {
        kind = "network";
      } else if (lastDataError && (Date.now() - lastDataError.at) < 20000) {
        kind = lastDataError.kind === "network" ? "network" : "missing";
      } else if (/network|offline|انقطاع|شبك|اتصال/i.test(txt)) {
        kind = "network";
      }

      /* منع تكرار بطاقتين متجاورتين لنفس الخطأ */
      if (replacedAny && /تعذر تحميل ملف الدروس/.test(txt)) {
        el.classList.add("p-clean-hidden");
        el.setAttribute("data-p-err-clean", "1");
        continue;
      }

      el.setAttribute("data-p-err-clean", "1");
      if (el.tagName === "SPAN") {
        el.textContent = kind === "network"
          ? t("تعذر الاتصال، تأكد من الإنترنت.", "Connection interrupted.")
          : t("المحتوى غير متاح حالياً.", "Content unavailable.");
      } else {
        while (el.firstChild) el.removeChild(el.firstChild);
        el.appendChild(buildCleanErrorCard(kind));
      }
      replacedAny = true;
    }

    /* مسح أي مسار .json عارض داخل أي نص خطأ متبقٍ */
    var walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT, null);
    var n;
    var toClean = [];
    while ((n = walker.nextNode())) {
      if (!n.nodeValue || n.nodeValue.indexOf(".json") === -1) continue;
      var p = n.parentElement;
      if (!p || p.tagName === "SCRIPT" || p.tagName === "STYLE" || p.tagName === "INPUT" || p.tagName === "TEXTAREA") continue;
      if (/تعذر|خطأ|فشل|fail|error|missing|data\//i.test(n.nodeValue)) toClean.push(n);
    }
    toClean.forEach(function (tn) {
      tn.nodeValue = tn.nodeValue.replace(pathStripRe, t("المحتوى", "content"));
    });
  }

  /* ============================================================
     6) فرض الأرقام الإنجليزية (0-9) وإشعار إنجاز هدف اليوم الهادئ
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

    var numSelectors = ".b2-q-count, .b2-count-pill, .b2-method-num, .b2-skill-cnt, .b2-summary-score, .b2-smart-quiet-status, .p-ltr-num, .p-quiet-meta";
    document.querySelectorAll(numSelectors).forEach(function (el) {
      var walker = document.createTreeWalker(el, NodeFilter.SHOW_TEXT, null);
      var tn;
      while ((tn = walker.nextNode())) {
        if (tn.nodeValue && /[٠-٩۰-۹]/.test(tn.nodeValue)) {
          tn.nodeValue = toEnDigits(tn.nodeValue);
        }
      }
    });
  }

  function detectDailyGoalProgress() {
    var goalSel = document.getElementById("dailyGoalSelect");
    var target = goalSel ? (parseInt(goalSel.value, 10) || 0) : 0;
    var current = 0;

    var domCandidates = document.querySelectorAll("[id*='goal'], [class*='goal'], [id*='Goal'], [class*='Goal']");
    for (var i = 0; i < domCandidates.length; i++) {
      var txt = toEnDigits((domCandidates[i].textContent || "").trim());
      var m = txt.match(/\b(\d+)\s*\/\s*(\d+)\b/);
      if (m) {
        var a = parseInt(m[1], 10);
        var b = parseInt(m[2], 10);
        if (b >= 3 && b <= 300) {
          current = a;
          target = b;
          domCandidates[i].classList.toggle("p-goal-bar-done", current >= target);
          break;
        }
      }
    }

    if (target <= 0) {
      try {
        var st = window.VocabB2 && window.VocabB2.getState ? window.VocabB2.getState() : null;
        if (st && typeof st.todayCount === "number" && typeof st.dailyGoal === "number") {
          current = st.todayCount;
          target = st.dailyGoal;
        }
      } catch (e) {}
    }

    return { current: current, target: target };
  }

  function syncGoalBanner() {
    var home = findHomeRoot();
    if (!home) return;
    var today = todayKey();
    var dismissedToday = "";
    try { dismissedToday = localStorage.getItem(GOAL_DISMISS_KEY) || ""; } catch (e) {}

    var p = detectDailyGoalProgress();
    var banner = document.getElementById("pGoalBanner");

    if (p.target > 0 && p.current >= p.target && dismissedToday !== today) {
      if (!banner) {
        banner = document.createElement("div");
        banner.id = "pGoalBanner";
        var msg = document.createElement("span");
        msg.className = "p-goal-msg";
        var dismiss = document.createElement("button");
        dismiss.type = "button";
        dismiss.className = "secondary";
        dismiss.textContent = t("حسناً", "OK");
        dismiss.addEventListener("click", function () {
          try { localStorage.setItem(GOAL_DISMISS_KEY, todayKey()); } catch (e) {}
          banner.hidden = true;
        });
        banner.appendChild(msg);
        banner.appendChild(dismiss);
        home.insertBefore(banner, home.firstChild);
      }
      var msgEl = banner.querySelector(".p-goal-msg");
      if (msgEl) {
        msgEl.textContent = t(
          "أنجزت هدف اليوم (" + p.current + " / " + p.target + ") — كمل لو تحب أو خذ راحة.",
          "Daily goal complete (" + p.current + " / " + p.target + ") — keep going or take a break."
        );
      }
      banner.hidden = false;
      if (lastGoalDoneDate !== today) lastGoalDoneDate = today;
    } else if (banner) {
      banner.hidden = true;
    }
  }

  /* ============================================================
     7) حفظ واستعادة آخر كلمة وقفت عندها داخل الدرس تلقائياً
     ============================================================ */
  function currentLessonKey() {
    var h = document.getElementById("lessonTitle") || document.querySelector("#lessonView h2");
    return (location.hash || "lesson") + "::" + (h ? (h.textContent || "").trim() : "cur");
  }

  function readLastPosMap() {
    try {
      var raw = localStorage.getItem(LAST_POS_KEY);
      var parsed = raw ? JSON.parse(raw) : {};
      return parsed && typeof parsed === "object" ? parsed : {};
    } catch (e) {
      return {};
    }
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
    var counter = lv.querySelector("#cardCounter, .card-counter, .flashcard-counter, [id*='counter'], [class*='counter']");
    var idx = -1;
    if (counter) {
      var m = toEnDigits(counter.textContent || "").match(/(\d+)\s*\/\s*(\d+)/);
      if (m) idx = Math.max(0, parseInt(m[1], 10) - 1);
    }
    var wordEl = lv.querySelector(".flashcard .word-en, #flashcardEn, .word-en");
    var word = wordEl ? (wordEl.textContent || "").trim() : "";
    if (idx < 0) return null;
    return { idx: idx, word: word };
  }

  function bindLessonPositionTracking() {
    var lv = document.getElementById("lessonView");
    if (!lv || lv.dataset.pPosBound === "1") return;
    lv.dataset.pPosBound = "1";

    lv.addEventListener("click", function (ev) {
      var btn = ev.target && ev.target.closest ? ev.target.closest("button") : null;
      if (!btn) return;
      safeSetTimeout(function () {
        var pos = detectCardPosition();
        if (pos) saveLastPos(currentLessonKey(), pos.idx, pos.word);
      }, 100);
    });
  }

  function maybeRestoreLessonPosition() {
    var lv = document.getElementById("lessonView");
    if (!lv || !isVisible(lv)) {
      lastRestoredLessonKey = "";
      return;
    }
    bindLessonPositionTracking();

    var key = currentLessonKey();
    if (key === lastRestoredLessonKey) return;
    lastRestoredLessonKey = key;

    var map = readLastPosMap();
    var saved = map[key];
    if (!saved || !saved.idx || saved.idx <= 0) return;

    var pos = detectCardPosition();
    if (!pos || pos.idx !== 0) return;

    var nextBtn = lv.querySelector("#nextCardBtn, button[aria-label='التالي'], button[aria-label='Next']");
    if (!nextBtn) return;

    var steps = Math.min(saved.idx, 120);
    for (var i = 0; i < steps; i++) nextBtn.click();

    var oldBadge = document.getElementById("pResumeBadge");
    if (oldBadge) oldBadge.remove();

    var badge = document.createElement("div");
    badge.id = "pResumeBadge";
    var label = document.createElement("span");
    label.textContent = t(
      "تابعت من آخر كلمة وصلت لها (" + (saved.idx + 1) + ")",
      "Resumed from card " + (saved.idx + 1)
    );
    var restartBtn = document.createElement("button");
    restartBtn.type = "button";
    restartBtn.className = "p-undo-btn";
    restartBtn.textContent = t("من البداية", "Start over");
    restartBtn.addEventListener("click", function () {
      var prevBtn = lv.querySelector("#prevCardBtn, button[aria-label='السابق'], button[aria-label='Previous']");
      if (prevBtn) {
        for (var j = 0; j < steps; j++) prevBtn.click();
      }
      saveLastPos(key, 0, "");
      badge.remove();
    });
    badge.appendChild(label);
    badge.appendChild(restartBtn);
    lv.insertBefore(badge, lv.firstChild);
    safeSetTimeout(function () { if (badge.parentElement) badge.remove(); }, 6500);
  }

  /* ============================================================
     8) القوائم المنسدلة المخصّصة + السحب + شريط الترحيب + الإعدادات
     ============================================================ */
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

  function attachSwipe() {
    var startX = 0;
    var startY = 0;
    var tracking = false;

    document.addEventListener("touchstart", function (ev) {
      var card = ev.target.closest && ev.target.closest(".flashcard, .b2-smart-card, #flashcardWrap, .p-quiet-card");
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

      var nextBtn = document.querySelector("#nextCardBtn, .b2-smart-controls button[aria-label='التالي'], .b2-smart-controls button[aria-label='Next'], .p-quiet-next");
      var prevBtn = document.querySelector("#prevCardBtn, .b2-smart-controls button[aria-label='السابق'], .b2-smart-controls button[aria-label='Previous'], .p-quiet-prev");
      if (delta < 0 && nextBtn) nextBtn.click();
      else if (delta > 0 && prevBtn) prevBtn.click();
    }, { passive: true });
  }

  function mountWelcomeBanner() {
    if (document.getElementById("pWelcomeBanner")) return;
    if (sessionStorage.getItem(BANNER_CLOSED_KEY) === "1") return;
    var home = findHomeRoot();
    if (!home) return;

    var bar = document.createElement("div");
    bar.id = "pWelcomeBanner";
    var msg = document.createElement("span");
    msg.textContent = t("مرحباً! ركّز على هدفك اليومي بخطوات قصيرة ومريحة.", "Welcome! Keep your daily streak steady with short sessions.");
    var close = document.createElement("button");
    close.type = "button";
    close.textContent = t("إغلاق", "Dismiss");
    close.addEventListener("click", function () {
      sessionStorage.setItem(BANNER_CLOSED_KEY, "1");
      bar.remove();
    });
    bar.appendChild(msg);
    bar.appendChild(close);
    home.insertBefore(bar, home.firstChild);
  }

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
      if (!confirm(t("هل تريد تصفير أرقام التقدم والإحصائيات التجريبية والبدء من الصفر؟ (تبقى إعداداتك كما هي)", "Reset progress stats and start fresh? (Settings stay saved)"))) return;
      var backup = snapshotVocabStorage();
      var undone = false;
      try {
        Object.keys(backup).forEach(function (k) {
          if (k.indexOf("vocab_") === 0 && k !== SWIPE_KEY && k !== "vocab_study_methods_v1" && k !== "vocab_smart_repeat_v1") {
            localStorage.removeItem(k);
          }
        });
      } catch (e) {}

      showUndoToast(
        t("تم تصفير الإحصائيات التجريبية", "Test stats cleared"),
        function () {
          undone = true;
          restoreVocabStorage(backup);
        },
        4500
      );
      safeSetTimeout(function () {
        if (!undone) location.reload();
      }, 4800);
    });
    row2.appendChild(resetBtn);

    box.appendChild(row1);
    box.appendChild(row2);
    anchor.parentElement.insertBefore(box, anchor.nextSibling);
  }

  /* ============================================================
     9) دعم زر وسحب الرجوع (Android Back / Swipe-Back) عبر history
     ============================================================ */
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
    if (m.kind === "quiet") {
      var qb = m.el.querySelector(".p-quiet-close");
      if (qb) { qb.click(); return true; }
      m.el.remove();
      return true;
    }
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

  function pushGuard(stateObj) {
    try { history.pushState(stateObj, "", location.href); } catch (e) {}
  }

  function syncHistoryState() {
    var modal = findVisibleAppModal();
    var view = getActiveView();
    var sig = modal ? ("modal:" + (modal.el.id || modal.kind)) : ("view:" + view);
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

  /* واجهة عامة ليستخدمها study-engine.js */
  window.VocabUI = {
    showUndoToast: showUndoToast,
    showToast: showBackToast,
    toEnDigits: toEnDigits,
    copyText: copyTextSafe,
    snapshotStorage: snapshotVocabStorage,
    restoreStorage: restoreVocabStorage,
    sanitizeErrors: function () { runDomWrite(sanitizeErrorMessages); },
    refreshHome: function () { runDomWrite(arrangeHomeLayout); }
  };

  function runAllPasses() {
    runDomWrite(function () {
      syncThemeIcons();
      syncOfflineBar();
      mountWelcomeBanner();
      arrangeHomeLayout();
      sanitizeErrorMessages();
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
    attachSwipe();
    attachUndoInterceptor();
    initBackNavigation();

    window.addEventListener("online", function () { runDomWrite(syncOfflineBar); });
    window.addEventListener("offline", function () { runDomWrite(syncOfflineBar); });
    window.addEventListener("hashchange", function () { safeSetTimeout(runAllPasses, 140); });

    runAllPasses();

    var obsTimer = null;
    var mo = new MutationObserver(function () {
      if (isMutating) return;
      if (obsTimer) clearTimeout(obsTimer);
      obsTimer = safeSetTimeout(runAllPasses, 140);
    });
    mo.observe(document.documentElement, {
      attributes: true,
      attributeFilter: ["data-theme", "class", "hidden", "style"],
      childList: true,
      subtree: true
    });
  }

  installFetchMonitor();
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", boot);
  else boot();
})();