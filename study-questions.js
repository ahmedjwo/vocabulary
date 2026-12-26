(function () {
  "use strict";

  var SVG_NS = "http://www.w3.org/2000/svg";
  var activeTimer = null;
  var activeRecognition = null;
  var activeRecorder = null;
  var activeStream = null;
  var activeRecordUrl = null;
  var pendingTtsTimers = [];
  var cleanupGen = 0;

  function scheduleTts(fn, ms) {
    var tid = setTimeout(function () {
      var idx = pendingTtsTimers.indexOf(tid);
      if (idx !== -1) pendingTtsTimers.splice(idx, 1);
      fn();
    }, ms);
    pendingTtsTimers.push(tid);
    return tid;
  }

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
    if (text !== undefined && text !== null) node.textContent = String(text);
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

  function icon(name, size) {
    var s = String(size || 18);
    var svg = svgEl("svg", {
      viewBox: "0 0 24 24", width: s, height: s,
      fill: "none", stroke: "currentColor", "stroke-width": "2",
      "stroke-linecap": "round", "stroke-linejoin": "round", "aria-hidden": "true"
    });
    if (name === "close") {
      svg.appendChild(svgEl("line", { x1: "18", y1: "6", x2: "6", y2: "18" }));
      svg.appendChild(svgEl("line", { x1: "6", y1: "6", x2: "18", y2: "18" }));
    } else if (name === "help") {
      svg.appendChild(svgEl("circle", { cx: "12", cy: "12", r: "10" }));
      svg.appendChild(svgEl("path", { d: "M9.1 9a3 3 0 0 1 5.8 1c0 2-3 3-3 3" }));
      svg.appendChild(svgEl("line", { x1: "12", y1: "17", x2: "12.01", y2: "17" }));
    } else if (name === "speaker") {
      svg.appendChild(svgEl("polygon", { points: "11 5 6 9 2 9 2 15 6 15 11 19 11 5" }));
      svg.appendChild(svgEl("path", { d: "M15.54 8.46a5 5 0 0 1 0 7.07" }));
    } else if (name === "mic") {
      svg.appendChild(svgEl("rect", { x: "9", y: "2", width: "6", height: "11", rx: "3" }));
      svg.appendChild(svgEl("path", { d: "M19 10v2a7 7 0 0 1-14 0v-2" }));
      svg.appendChild(svgEl("line", { x1: "12", y1: "19", x2: "12", y2: "22" }));
    } else if (name === "play") {
      svg.appendChild(svgEl("polygon", { points: "6 4 20 12 6 20 6 4" }));
    } else if (name === "pause") {
      svg.appendChild(svgEl("rect", { x: "6", y: "4", width: "4", height: "16" }));
      svg.appendChild(svgEl("rect", { x: "14", y: "4", width: "4", height: "16" }));
    } else if (name === "prev") {
      svg.appendChild(svgEl("polyline", { points: "15 18 9 12 15 6" }));
    } else if (name === "next") {
      svg.appendChild(svgEl("polyline", { points: "9 18 15 12 9 6" }));
    } else if (name === "sliders") {
      svg.appendChild(svgEl("line", { x1: "4", y1: "21", x2: "4", y2: "14" }));
      svg.appendChild(svgEl("line", { x1: "4", y1: "10", x2: "4", y2: "3" }));
      svg.appendChild(svgEl("line", { x1: "12", y1: "21", x2: "12", y2: "12" }));
      svg.appendChild(svgEl("line", { x1: "12", y1: "8", x2: "12", y2: "3" }));
      svg.appendChild(svgEl("line", { x1: "20", y1: "21", x2: "20", y2: "16" }));
      svg.appendChild(svgEl("line", { x1: "20", y1: "12", x2: "20", y2: "3" }));
      svg.appendChild(svgEl("line", { x1: "1", y1: "14", x2: "7", y2: "14" }));
      svg.appendChild(svgEl("line", { x1: "9", y1: "8", x2: "15", y2: "8" }));
      svg.appendChild(svgEl("line", { x1: "17", y1: "16", x2: "23", y2: "16" }));
    } else if (name === "headphones") {
      svg.appendChild(svgEl("path", { d: "M3 18v-6a9 9 0 0 1 18 0v6" }));
      svg.appendChild(svgEl("path", { d: "M21 19a2 2 0 0 1-2 2h-1a2 2 0 0 1-2-2v-3a2 2 0 0 1 2-2h3z" }));
      svg.appendChild(svgEl("path", { d: "M3 19a2 2 0 0 0 2 2h1a2 2 0 0 0 2-2v-3a2 2 0 0 0-2-2H3z" }));
    } else if (name === "list") {
      svg.appendChild(svgEl("line", { x1: "8", y1: "6", x2: "21", y2: "6" }));
      svg.appendChild(svgEl("line", { x1: "8", y1: "12", x2: "21", y2: "12" }));
      svg.appendChild(svgEl("line", { x1: "8", y1: "18", x2: "21", y2: "18" }));
      svg.appendChild(svgEl("circle", { cx: "4", cy: "6", r: "1" }));
      svg.appendChild(svgEl("circle", { cx: "4", cy: "12", r: "1" }));
      svg.appendChild(svgEl("circle", { cx: "4", cy: "18", r: "1" }));
    }
    return svg;
  }

  function shuffle(arr) {
    var a = (arr || []).slice();
    for (var i = a.length - 1; i > 0; i--) {
      var j = Math.floor(Math.random() * (i + 1));
      var tmp = a[i];
      a[i] = a[j];
      a[j] = tmp;
    }
    return a;
  }

  function normText(s) {
    return String(s || "")
      .toLowerCase()
      .replace(/[.,!?;:"()[\]{}]/g, " ")
      .replace(/\s+/g, " ")
      .trim();
  }

  function wordSlug(word) {
    return String(word || "")
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-|-$/g, "")
      .slice(0, 48);
  }

  function ensureId(w) {
    return w ? (w.id || wordSlug(w.en)) : "";
  }

  function splitWords(sent) {
    return String(sent || "")
      .trim()
      .replace(/[.!?,;:]+$/g, "")
      .split(/\s+/)
      .map(function (tok) { return tok.replace(/^["'(\[]+|["')\],;:.!?]+$/g, ""); })
      .filter(Boolean);
  }

  function maskWord(sent, target) {
    var s = String(sent || "").trim();
    var w = String(target || "").trim();
    if (!s) return "______";
    if (!w) return s + " ______";
    var esc = w.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
    var re = new RegExp("\\b" + esc + "\\b", "i");
    if (re.test(s)) return s.replace(re, "______");
    var reLoose = new RegExp(esc, "i");
    if (reLoose.test(s)) return s.replace(reLoose, "______");
    return s + " (______ )";
  }

  function makeBlankLetters(word) {
    var chars = String(word || "").split("");
    if (chars.length <= 2) return chars.length === 2 ? chars[0] + " _" : "_";
    var hideCount = Math.max(1, Math.min(chars.length - 1, Math.ceil(chars.length * 0.42)));
    var idxs = [];
    for (var i = 1; i < chars.length; i++) idxs.push(i);
    shuffle(idxs).slice(0, hideCount).forEach(function (idx) { chars[idx] = "_"; });
    return chars.join(" ");
  }

  function makeTypo(word) {
    var raw = String(word || "").trim();
    if (raw.length <= 2) return raw + raw.slice(-1);
    var chars = raw.split("");
    for (var i = 1; i < chars.length - 1; i++) {
      if (chars[i].toLowerCase() !== chars[i + 1].toLowerCase()) {
        var tmp = chars[i];
        chars[i] = chars[i + 1];
        chars[i + 1] = tmp;
        return chars.join("");
      }
    }
    var swaps = { a: "e", e: "a", i: "e", o: "u", u: "o" };
    for (var j = 1; j < chars.length; j++) {
      var lo = chars[j].toLowerCase();
      if (swaps[lo]) {
        chars[j] = swaps[lo];
        return chars.join("");
      }
    }
    return raw.slice(0, 1) + raw.slice(1, 2) + raw.slice(1);
  }

  var POS_MAP = {
    noun: ["اسم (Noun)", "Noun"],
    verb: ["فعل (Verb)", "Verb"],
    adj: ["صفة (Adj)", "Adjective"],
    adv: ["ظرف (Adv)", "Adverb"],
    conj: ["رابط (Conj)", "Conjunction"],
    interj: ["تعجب/تحية (Interj)", "Interjection"],
    prep: ["حرف جر (Prep)", "Preposition"],
    pron: ["ضمير (Pron)", "Pronoun"]
  };

  function posLabel(pos) {
    var k = String(pos || "noun").toLowerCase();
    var pair = POS_MAP[k];
    if (!pair) return k;
    return isEn() ? pair[1] : pair[0];
  }

  function countSyllables(w) {
    var ph = String((w && w.phonetic) || "").replace(/[\/\[\]]/g, "");
    if (ph) {
      var gm = ph.match(/[aeiouəɪʊɔɑæɛɜɒʌ]+/gi);
      if (gm && gm.length > 0) return gm.length;
    }
    var clean = String((w && w.en) || "").toLowerCase().replace(/[^a-z]/g, "");
    if (clean.length <= 3) return 1;
    var trimmed = clean.replace(/(?:[^laeiouy]es|ed|[^laeiouy]e)$/, "").replace(/^y/, "");
    var m = trimmed.match(/[aeiouy]{1,2}/g);
    return m && m.length > 0 ? m.length : 1;
  }

  function stressedSyllableIndex(w, total) {
    if (total <= 1) return 1;
    var ph = String((w && w.phonetic) || "").replace(/[\/\[\]]/g, "");
    var mark = ph.indexOf("ˈ");
    if (mark === -1) return 1;
    var before = ph.slice(0, mark);
    var gm = before.match(/[aeiouəɪʊɔɑæɛɜɒʌ]+/gi);
    return Math.max(1, Math.min(total, (gm ? gm.length : 0) + 1));
  }

  function pickDistractors(target, pool, count) {
    var tid = ensureId(target);
    var others = (pool || []).filter(function (x) {
      return x && ensureId(x) !== tid && x.en !== target.en && x.ar !== target.ar;
    });
    return shuffle(others).slice(0, count);
  }

  function pickSimilar(target, pool, count) {
    var tid = ensureId(target);
    var others = (pool || []).filter(function (x) {
      return x && ensureId(x) !== tid && x.en !== target.en;
    });
    others.sort(function (a, b) {
      var aL = Math.abs((a.en || "").length - (target.en || "").length) + ((a.en || "")[0] === (target.en || "")[0] ? -2 : 0);
      var bL = Math.abs((b.en || "").length - (target.en || "").length) + ((b.en || "")[0] === (target.en || "")[0] ? -2 : 0);
      return aL - bL;
    });
    return shuffle(others.slice(0, Math.max(count + 2, 6))).slice(0, count);
  }

  function cleanup() {
    cleanupGen += 1;
    for (var ti = 0; ti < pendingTtsTimers.length; ti++) clearTimeout(pendingTtsTimers[ti]);
    pendingTtsTimers = [];
    if (activeTimer) { clearInterval(activeTimer); activeTimer = null; }
    if (activeRecognition) {
      try { activeRecognition.abort(); } catch (e) {}
      activeRecognition = null;
    }
    if (activeRecorder) {
      try {
        activeRecorder.ondataavailable = null;
        activeRecorder.onstop = null;
        if (activeRecorder.state !== "inactive") activeRecorder.stop();
      } catch (e) {}
      activeRecorder = null;
    }
    if (activeStream) {
      try { activeStream.getTracks().forEach(function (tr) { tr.stop(); }); } catch (e) {}
      activeStream = null;
    }
    if (activeRecordUrl) {
      try { URL.revokeObjectURL(activeRecordUrl); } catch (e) {}
      activeRecordUrl = null;
    }
    try { if ("speechSynthesis" in window) window.speechSynthesis.cancel(); } catch (e) {}
  }

  function render(ctx) {
    var stage = ctx.stage;
    var w = ctx.word;
    var m = ctx.method;
    var pool = ctx.pool || [];
    var finish = ctx.finish;
    var speak = ctx.speak;
    var isDone = ctx.isDone;

    function addAudioBtn(label, txt, rate) {
      var b = el("button", { type: "button", class: "secondary b2-audio-btn" });
      b.appendChild(icon("speaker", 18));
      b.appendChild(el("span", null, label));
      b.addEventListener("click", function () { speak(txt, rate || 1.0); });
      return b;
    }

    function renderMcq(promptNode, options, correctIdx, autoPlayText) {
      if (promptNode) stage.appendChild(promptNode);
      var grid = el("div", { class: "b2-options" });
      options.forEach(function (optText, oi) {
        var b = el("button", { type: "button", class: "secondary b2-opt-btn" }, optText);
        b.addEventListener("click", function () {
          if (isDone()) return;
          var ok = oi === correctIdx;
          b.classList.add(ok ? "is-ok" : "is-bad");
          if (!ok && grid.children[correctIdx]) grid.children[correctIdx].classList.add("is-ok");
          finish(ok, w.en + " = " + w.ar);
        });
        grid.appendChild(b);
      });
      stage.appendChild(grid);
      if (autoPlayText) scheduleTts(function () { if (!isDone()) speak(autoPlayText, 1.0); }, 180);
    }

    function renderTypeBox(placeholderText, expectedText, liveHighlight, timedSec) {
      var wrap = el("div", { class: "b2-type-wrap" });
      var inp = el("input", {
        type: "text", class: "b2-text-input", placeholder: placeholderText,
        autocomplete: "off", autocorrect: "off", spellcheck: "false", dir: "ltr"
      });
      var liveBar = liveHighlight ? el("div", { class: "b2-live-chars", dir: "ltr" }) : null;
      var submit = el("button", { type: "button", class: "b2-primary-btn" }, t("تحقق", "Check"));

      if (timedSec > 0) {
        var tWrap = el("div", { class: "b2-timer-wrap" });
        var tFill = el("div", { class: "b2-timer-fill", style: "width:100%" });
        var tTxt = el("span", { class: "b2-timer-txt" }, timedSec + "s");
        tWrap.appendChild(tFill);
        tWrap.appendChild(tTxt);
        stage.appendChild(tWrap);
        var start = Date.now();
        var totalMs = timedSec * 1000;
        activeTimer = setInterval(function () {
          if (isDone()) { clearInterval(activeTimer); activeTimer = null; return; }
          var left = Math.max(0, totalMs - (Date.now() - start));
          tFill.style.width = ((left / totalMs) * 100) + "%";
          tTxt.textContent = (left / 1000).toFixed(1) + "s";
          if (left <= 0) {
            clearInterval(activeTimer);
            activeTimer = null;
            inp.disabled = true;
            submit.disabled = true;
            finish(false, t("انتهى الوقت! الصحيح: ", "Time up! Correct: ") + expectedText);
          }
        }, 100);
      }

      if (liveBar) {
        inp.addEventListener("input", function () {
          while (liveBar.firstChild) liveBar.removeChild(liveBar.firstChild);
          var typed = inp.value;
          for (var i = 0; i < expectedText.length; i++) {
            var ch = typed[i];
            var cls = "b2-ch";
            if (ch !== undefined) cls += (ch.toLowerCase() === expectedText[i].toLowerCase() ? " is-ok" : " is-bad");
            liveBar.appendChild(el("span", { class: cls }, ch !== undefined ? ch : "·"));
          }
        });
      }

      function check() {
        if (isDone()) return;
        var ok = normText(inp.value) === normText(expectedText);
        inp.disabled = true;
        submit.disabled = true;
        finish(ok, t("الصحيح: ", "Correct: ") + expectedText + " (" + w.ar + ")");
      }

      submit.addEventListener("click", check);
      inp.addEventListener("keydown", function (ev) { if (ev.key === "Enter") check(); });
      wrap.appendChild(inp);
      if (liveBar) wrap.appendChild(liveBar);
      wrap.appendChild(submit);
      stage.appendChild(wrap);
      setTimeout(function () { try { inp.focus(); } catch (e) {} }, 120);
    }

    function renderWordBank(sentence, hintText, isListening) {
      var tokens = splitWords(sentence);
      if (tokens.length === 0) tokens = [w.en];
      var indexed = shuffle(tokens.map(function (tok, ti) { return { id: ti, tok: tok }; }));
      var chosen = [];
      if (hintText) stage.appendChild(el("div", { class: "b2-prompt-sub" }, hintText));
      if (isListening) {
        stage.appendChild(addAudioBtn(t("تشغيل الجملة", "Play Sentence"), sentence, 0.95));
        scheduleTts(function () { if (!isDone()) speak(sentence, 0.95); }, 180);
      }
      var ansZone = el("div", { class: "b2-tile-zone is-answer", dir: "ltr" });
      var bankZone = el("div", { class: "b2-tile-zone", dir: "ltr" });
      var checkBtn = el("button", { type: "button", class: "b2-primary-btn" }, t("تحقق من الترتيب", "Check Order"));

      function paint() {
        while (ansZone.firstChild) ansZone.removeChild(ansZone.firstChild);
        while (bankZone.firstChild) bankZone.removeChild(bankZone.firstChild);
        if (chosen.length === 0) ansZone.appendChild(el("span", { class: "b2-zone-placeholder" }, t("اضغط الكلمات بالترتيب هنا", "Tap words in order here")));
        chosen.forEach(function (obj) {
          var b = el("button", { type: "button", class: "secondary b2-tile-btn" }, obj.tok);
          b.addEventListener("click", function () {
            if (isDone()) return;
            chosen = chosen.filter(function (x) { return x.id !== obj.id; });
            paint();
          });
          ansZone.appendChild(b);
        });
        indexed.forEach(function (obj) {
          if (chosen.some(function (x) { return x.id === obj.id; })) return;
          var b = el("button", { type: "button", class: "secondary b2-tile-btn" }, obj.tok);
          b.addEventListener("click", function () {
            if (isDone()) return;
            chosen.push(obj);
            paint();
          });
          bankZone.appendChild(b);
        });
      }

      checkBtn.addEventListener("click", function () {
        if (isDone()) return;
        finish(normText(chosen.map(function (x) { return x.tok; }).join(" ")) === normText(tokens.join(" ")), sentence);
      });
      paint();
      stage.appendChild(ansZone);
      stage.appendChild(bankZone);
      stage.appendChild(checkBtn);
    }

    function renderMatch(audioMode) {
      var group = [w].concat(pickDistractors(w, pool, 3));
      var leftItems = shuffle(group);
      var rightItems = shuffle(group);
      var selLeft = null;
      var matched = {};
      var wrongTries = 0;

      stage.appendChild(el("div", { class: "b2-prompt-sub" },
        audioMode ? t("اضغط زر الصوت ثم معناه العربي المطابق:", "Tap an audio button then its matching Arabic meaning:") : t("طابق كل كلمة إنجليزية بمعناها العربي:", "Match each English word to its Arabic meaning:")));
      var grid = el("div", { class: "b2-match-grid" });
      var colL = el("div", { class: "b2-match-col" });
      var colR = el("div", { class: "b2-match-col" });
      var leftBtns = [];

      leftItems.forEach(function (it) {
        var wid = ensureId(it);
        var b = el("button", { type: "button", class: "secondary b2-match-btn" });
        if (audioMode) {
          b.appendChild(icon("speaker", 16));
          b.appendChild(el("span", null, t("صوت", "Audio")));
        } else {
          b.textContent = it.en;
          b.setAttribute("dir", "ltr");
        }
        b.addEventListener("click", function () {
          if (isDone() || matched[wid]) return;
          if (audioMode) speak(it.en, 1.0);
          leftBtns.forEach(function (x) { x.classList.remove("is-selected"); });
          selLeft = { wid: wid, btn: b };
          b.classList.add("is-selected");
        });
        colL.appendChild(b);
        leftBtns.push(b);
      });

      rightItems.forEach(function (it) {
        var wid = ensureId(it);
        var b = el("button", { type: "button", class: "secondary b2-match-btn" }, it.ar);
        b.addEventListener("click", function () {
          if (isDone() || matched[wid] || !selLeft) return;
          if (selLeft.wid === wid) {
            matched[wid] = true;
            selLeft.btn.classList.remove("is-selected");
            selLeft.btn.classList.add("is-ok");
            b.classList.add("is-ok");
            selLeft = null;
            if (Object.keys(matched).length === group.length) {
              finish(wrongTries <= 1, t("تمت المطابقة! أخطاء: ", "Matched! Mistakes: ") + wrongTries);
            }
          } else {
            wrongTries += 1;
            b.classList.add("is-bad");
            setTimeout(function () { b.classList.remove("is-bad"); }, 420);
          }
        });
        colR.appendChild(b);
      });

      grid.appendChild(colL);
      grid.appendChild(colR);
      stage.appendChild(grid);
    }

    function renderSpeak(promptNode, targetText, refAudioText, hideAuto) {
      if (promptNode) stage.appendChild(promptNode);
      var tools = el("div", { class: "b2-speak-tools" });
      var micBtn = el("button", { type: "button", class: "b2-primary-btn" });
      micBtn.appendChild(icon("mic", 18));
      micBtn.appendChild(el("span", null, t("اضغط وانطق", "Tap & Speak")));
      tools.appendChild(micBtn);
      if (refAudioText) {
        tools.appendChild(addAudioBtn(hideAuto ? t("اسمع وقارن", "Listen & Compare") : t("اسمع المرجع", "Play Reference"), refAudioText, 0.95));
      }
      var status = el("div", { class: "b2-mic-status" });
      var SR = window.SpeechRecognition || window.webkitSpeechRecognition;

      micBtn.addEventListener("click", function () {
        if (isDone()) return;
        if (!SR) {
          status.textContent = t("التعرف الصوتي غير متوفر في هذا المتصفح — استخدم التقييم الذاتي بالأسفل.", "Speech recognition unavailable — use self-check below.");
          return;
        }
        try {
          if (activeRecognition) { activeRecognition.abort(); activeRecognition = null; }
          var rec = new SR();
          activeRecognition = rec;
          var st = window.VocabB2 && window.VocabB2.getState ? window.VocabB2.getState() : null;
          rec.lang = (st && st.audio && st.audio.accent === "UK") ? "en-GB" : "en-US";
          rec.interimResults = false;
          rec.maxAlternatives = 3;
          status.textContent = t("أستمع الآن... انطق بوضوح", "Listening... speak clearly");
          rec.onresult = function (ev) {
            var alts = [];
            for (var i = 0; i < ev.results[0].length; i++) alts.push(ev.results[0][i].transcript);
            var tn = normText(targetText);
            var ok = alts.some(function (a) { var na = normText(a); return na === tn || na.indexOf(tn) !== -1; });
            status.textContent = t("المسموع: ", "Heard: ") + alts[0];
            finish(ok, w.en + " = " + w.ar);
          };
          rec.onerror = function () {
            status.textContent = t("تعذّر التقاط الصوت أو رُفض إذن المايك — قيّم نفسك بالأسفل.", "Mic unavailable or denied — use self-check below.");
          };
          rec.start();
        } catch (e) {
          status.textContent = t("تعذّر تشغيل المايك — استخدم التقييم الذاتي بالأسفل.", "Could not start mic — use self-check below.");
        }
      });

      var selfRow = el("div", { class: "b2-self-row" });
      var okBtn = el("button", { type: "button", class: "secondary b2-self-ok" }, t("نطقتها بشكل صحيح", "I said it right"));
      var badBtn = el("button", { type: "button", class: "secondary b2-self-bad" }, t("أحتاج إعادة", "Needs practice"));
      okBtn.addEventListener("click", function () { finish(true, w.en + " = " + w.ar); });
      badBtn.addEventListener("click", function () { finish(false, w.en + " = " + w.ar); });
      selfRow.appendChild(okBtn);
      selfRow.appendChild(badBtn);

      stage.appendChild(tools);
      stage.appendChild(status);
      stage.appendChild(selfRow);
      if (!hideAuto && refAudioText && m.id === "s2") {
        scheduleTts(function () { if (!isDone()) speak(refAudioText, 0.95); }, 180);
      }
    }

    var id = m.id;
    var dist3 = pickDistractors(w, pool, 3);
    var sim3 = pickSimilar(w, pool, 3);
    var card, opts, row;

    if (id === "r1") {
      opts = shuffle([w].concat(dist3));
      card = el("div", { class: "b2-prompt-card" });
      card.appendChild(el("div", { class: "b2-prompt-big", dir: "ltr" }, w.en));
      if (w.phonetic) card.appendChild(el("div", { class: "b2-prompt-ph", dir: "ltr" }, w.phonetic));
      renderMcq(card, opts.map(function (x) { return x.ar; }), opts.indexOf(w));
    } else if (id === "r2") {
      opts = shuffle([w].concat(dist3));
      card = el("div", { class: "b2-prompt-card" });
      card.appendChild(el("div", { class: "b2-prompt-big" }, w.ar));
      renderMcq(card, opts.map(function (x) { return x.en; }), opts.indexOf(w));
    } else if (id === "r3") {
      opts = shuffle([w].concat(dist3));
      card = el("div", { class: "b2-prompt-card" });
      card.appendChild(el("div", { class: "b2-prompt-sub" }, t("اختر الكلمة المناسبة لإكمال الفراغ:", "Choose the word to fill the blank:")));
      card.appendChild(el("div", { class: "b2-prompt-sent", dir: "ltr" }, maskWord(w.example, w.en)));
      renderMcq(card, opts.map(function (x) { return x.en; }), opts.indexOf(w));
    } else if (id === "r4") {
      var tr = Math.random() < 0.5 || dist3.length === 0;
      card = el("div", { class: "b2-prompt-card" });
      card.appendChild(el("div", { class: "b2-prompt-big", dir: "ltr" }, w.en));
      card.appendChild(el("div", { class: "b2-prompt-sub" }, t("هل معناها: ", "Does it mean: ") + (tr ? w.ar : dist3[0].ar) + " ؟"));
      renderMcq(card, [t("صح", "True"), t("خطأ", "False")], tr ? 0 : 1);
    } else if (id === "r5") {
      renderMatch(false);
    } else if (id === "r6") {
      var allPos = ["noun", "verb", "adj", "adv", "conj", "interj"];
      var cp = String(w.pos || "noun").toLowerCase();
      var posOpts = shuffle([cp].concat(shuffle(allPos.filter(function (x) { return x !== cp; })).slice(0, 3)));
      card = el("div", { class: "b2-prompt-card" });
      card.appendChild(el("div", { class: "b2-prompt-big", dir: "ltr" }, w.en));
      card.appendChild(el("div", { class: "b2-prompt-sub" }, t("ما نوع هذه الكلمة؟", "What part of speech is this word?")));
      renderMcq(card, posOpts.map(posLabel), posOpts.indexOf(cp));
    } else if (id === "r7") {
      opts = shuffle([w].concat(dist3));
      card = el("div", { class: "b2-prompt-card" });
      card.appendChild(el("div", { class: "b2-prompt-sub" }, t("اختر الكلمة المتوافقة مع هذا المعنى/السياق:", "Pick the word matching this usage clue:")));
      card.appendChild(el("div", { class: "b2-prompt-sent" }, w.synonym ? (t("مرادف: ", "Similar: ") + w.synonym) : (w.exampleAr || w.ar)));
      card.appendChild(el("div", { class: "b2-prompt-ph" }, posLabel(w.pos)));
      renderMcq(card, opts.map(function (x) { return x.en; }), opts.indexOf(w));
    } else if (id === "r8") {
      var tp = String(w.pos || "noun").toLowerCase();
      var sameP = pool.filter(function (x) { return x && ensureId(x) !== ensureId(w) && String(x.pos || "").toLowerCase() === tp; });
      var diffP = pool.filter(function (x) { return x && String(x.pos || "").toLowerCase() !== tp; });
      card = el("div", { class: "b2-prompt-card" });
      if (sameP.length >= 2 && diffP.length >= 1) {
        var odd = shuffle(diffP)[0];
        opts = shuffle([w].concat(shuffle(sameP).slice(0, 2)).concat([odd]));
        card.appendChild(el("div", { class: "b2-prompt-sub" }, t("اختر الكلمة الدخيلة المختلفة في نوعها عن البقية:", "Pick the odd word out by word class:")));
        renderMcq(card, opts.map(function (x) { return x.en + " (" + x.ar + ")"; }), opts.indexOf(odd));
      } else {
        opts = shuffle([w].concat(dist3));
        card.appendChild(el("div", { class: "b2-prompt-sub" }, t("اختر الكلمة من نوع: ", "Pick the word matching class: ") + posLabel(w.pos)));
        renderMcq(card, opts.map(function (x) { return x.en; }), opts.indexOf(w));
      }
    } else if (id === "r9") {
      opts = shuffle([w].concat(dist3));
      card = el("div", { class: "b2-prompt-card" });
      card.appendChild(el("div", { class: "b2-prompt-sub" }, t("ما معنى الكلمة بين الأقواس داخل الجملة؟", "What does the bracketed word mean in context?")));
      var esc = String(w.en || "").replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
      var shown = (w.example || w.en).replace(new RegExp("\\b" + esc + "\\b", "i"), "[ " + w.en + " ]");
      card.appendChild(el("div", { class: "b2-prompt-sent", dir: "ltr" }, shown));
      renderMcq(card, opts.map(function (x) { return x.ar; }), opts.indexOf(w));
    } else if (id === "r10") {
      card = el("div", { class: "b2-prompt-card" });
      card.appendChild(el("div", { class: "b2-prompt-big", dir: "ltr" }, w.en));
      if (w.phonetic) card.appendChild(el("div", { class: "b2-prompt-ph", dir: "ltr" }, w.phonetic));
      var ansBox = el("div", { class: "b2-reveal-box", hidden: "hidden" });
      ansBox.appendChild(el("div", { class: "b2-reveal-ar" }, w.ar));
      if (w.example) ansBox.appendChild(el("div", { class: "b2-prompt-sent", dir: "ltr" }, w.example));
      var revBtn = el("button", { type: "button", class: "b2-primary-btn" }, t("أظهر الإجابة", "Reveal Answer"));
      var gradeRow = el("div", { class: "b2-self-row", hidden: "hidden" });
      var know = el("button", { type: "button", class: "secondary b2-self-ok" }, t("عرفتها", "I knew it"));
      var miss = el("button", { type: "button", class: "secondary b2-self-bad" }, t("لم أعرفها", "Missed it"));
      revBtn.addEventListener("click", function () { revBtn.hidden = true; ansBox.hidden = false; gradeRow.hidden = false; });
      know.addEventListener("click", function () { finish(true, w.en + " = " + w.ar); });
      miss.addEventListener("click", function () { finish(false, w.en + " = " + w.ar); });
      gradeRow.appendChild(know);
      gradeRow.appendChild(miss);
      stage.appendChild(card);
      stage.appendChild(revBtn);
      stage.appendChild(ansBox);
      stage.appendChild(gradeRow);
    } else if (id === "l1") {
      opts = shuffle([w].concat(dist3));
      card = el("div", { class: "b2-prompt-card" });
      card.appendChild(el("div", { class: "b2-prompt-sub" }, t("اسمع الكلمة واختر معناها العربي:", "Listen and choose the Arabic meaning:")));
      card.appendChild(addAudioBtn(t("تشغيل الكلمة", "Play Word"), w.en, 1.0));
      renderMcq(card, opts.map(function (x) { return x.ar; }), opts.indexOf(w), w.en);
    } else if (id === "l2") {
      opts = shuffle([w].concat(sim3));
      card = el("div", { class: "b2-prompt-card" });
      card.appendChild(el("div", { class: "b2-prompt-sub" }, t("اسمع الكلمة واختر التهجئة الصحيحة:", "Listen and choose the matching word:")));
      card.appendChild(addAudioBtn(t("تشغيل الكلمة", "Play Word"), w.en, 1.0));
      renderMcq(card, opts.map(function (x) { return x.en; }), opts.indexOf(w), w.en);
    } else if (id === "l3") {
      opts = shuffle([w].concat(dist3));
      card = el("div", { class: "b2-prompt-card" });
      card.appendChild(el("div", { class: "b2-prompt-sub" }, t("اسمع الجملة وأكمل الفراغ:", "Listen to the sentence and fill the blank:")));
      card.appendChild(addAudioBtn(t("تشغيل الجملة", "Play Sentence"), w.example || w.en, 0.95));
      card.appendChild(el("div", { class: "b2-prompt-sent", dir: "ltr" }, maskWord(w.example || w.en, w.en)));
      renderMcq(card, opts.map(function (x) { return x.en; }), opts.indexOf(w), w.example || w.en);
    } else if (id === "l4") {
      var lt = Math.random() < 0.5 || dist3.length === 0;
      card = el("div", { class: "b2-prompt-card" });
      card.appendChild(el("div", { class: "b2-prompt-sub" }, t("اسمع الكلمة: هل المعنى المعروض مطابق؟", "Listen: does the meaning below match?")));
      card.appendChild(addAudioBtn(t("تشغيل الكلمة", "Play Word"), w.en, 1.0));
      card.appendChild(el("div", { class: "b2-prompt-big" }, lt ? w.ar : dist3[0].ar));
      renderMcq(card, [t("صح", "True"), t("خطأ", "False")], lt ? 0 : 1, w.en);
    } else if (id === "l5") {
      opts = shuffle([w].concat(sim3));
      card = el("div", { class: "b2-prompt-card" });
      card.appendChild(el("div", { class: "b2-prompt-sub" }, t("ميّز الكلمة المسموعة من بين كلمات متقاربة:", "Distinguish the spoken word among close options:")));
      card.appendChild(addAudioBtn(t("تشغيل الكلمة", "Play Word"), w.en, 1.0));
      renderMcq(card, opts.map(function (x) { return x.en; }), opts.indexOf(w), w.en);
    } else if (id === "l6") {
      opts = shuffle([w].concat(dist3));
      card = el("div", { class: "b2-prompt-card" });
      card.appendChild(el("div", { class: "b2-prompt-sub" }, t("اسمع بالبطيء ثم بالسرعة العادية واختر المعنى:", "Compare slow and normal playback, then pick:")));
      row = el("div", { class: "b2-btn-row" });
      row.appendChild(addAudioBtn(t("بطيء 0.65", "Slow 0.65x"), w.en, 0.65));
      row.appendChild(addAudioBtn(t("عادي 1.0", "Normal 1.0x"), w.en, 1.0));
      card.appendChild(row);
      renderMcq(card, opts.map(function (x) { return x.ar; }), opts.indexOf(w));
    } else if (id === "l7") {
      renderWordBank(w.example || w.en, t("اسمع الجملة ورتب الكلمات بالترتيب الذي سمعته:", "Listen and tap words in the order heard:"), true);
    } else if (id === "l8") {
      var cnt = 1 + Math.floor(Math.random() * 3);
      var seq = [];
      for (var ci = 0; ci < cnt; ci++) seq.push(w.en);
      seq.push(dist3.length > 0 ? dist3[0].en : "pause");
      if (dist3.length > 1) seq.push(dist3[1].en);
      var phrase = shuffle(seq).join(" ... ");
      card = el("div", { class: "b2-prompt-card" });
      card.appendChild(el("div", { class: "b2-prompt-sub" }, t("كم مرة سمعت كلمة: ", "How many times did you hear: ") + w.ar + " (" + w.en + ") ؟"));
      card.appendChild(addAudioBtn(t("تشغيل المقطع", "Play Clip"), phrase, 0.90));
      renderMcq(card, [t("مرة واحدة (1)", "1 time"), t("مرتان (2)", "2 times"), t("3 مرات (3)", "3 times")], cnt - 1, phrase);
    } else if (id === "l9") {
      renderMatch(true);
    } else if (id === "l10") {
      var aPosL = ["noun", "verb", "adj", "adv", "conj", "interj"];
      var cpL = String(w.pos || "noun").toLowerCase();
      var pOptsL = shuffle([cpL].concat(shuffle(aPosL.filter(function (x) { return x !== cpL; })).slice(0, 3)));
      card = el("div", { class: "b2-prompt-card" });
      card.appendChild(el("div", { class: "b2-prompt-sub" }, t("اسمع الكلمة بدون كتابة واختر نوعها:", "Hear the word and classify it:")));
      card.appendChild(addAudioBtn(t("تشغيل الكلمة", "Play Word"), w.en, 1.0));
      renderMcq(card, pOptsL.map(posLabel), pOptsL.indexOf(cpL), w.en);
    } else if (id === "w1") {
      card = el("div", { class: "b2-prompt-card" });
      card.appendChild(el("div", { class: "b2-prompt-sub" }, t("إملاء صوتي: اسمع الكلمة واكتب حروفها كاملة:", "Listen and type the word:")));
      row = el("div", { class: "b2-btn-row" });
      row.appendChild(addAudioBtn(t("تشغيل", "Play"), w.en, 1.0));
      row.appendChild(addAudioBtn(t("بطيء 0.65", "Slow 0.65x"), w.en, 0.65));
      card.appendChild(row);
      stage.appendChild(card);
      renderTypeBox(t("اكتب الكلمة بالإنجليزية...", "Type the English word..."), w.en, false, 0);
      scheduleTts(function () { if (!isDone()) speak(w.en, 1.0); }, 180);
    } else if (id === "w2") {
      card = el("div", { class: "b2-prompt-card" });
      card.appendChild(el("div", { class: "b2-prompt-sub" }, t("اكتب الكلمة الإنجليزية المطابقة لهذا المعنى:", "Type the English word for:")));
      card.appendChild(el("div", { class: "b2-prompt-big" }, w.ar));
      card.appendChild(el("div", { class: "b2-prompt-ph" }, posLabel(w.pos)));
      stage.appendChild(card);
      renderTypeBox(t("اكتب الكلمة...", "Type word..."), w.en, false, 0);
    } else if (id === "w3") {
      card = el("div", { class: "b2-prompt-card" });
      card.appendChild(el("div", { class: "b2-prompt-sub" }, t("أكمل الحروف الناقصة واكتب الكلمة كاملة:", "Fill missing letters and type the full word:")));
      card.appendChild(el("div", { class: "b2-prompt-big", dir: "ltr" }, makeBlankLetters(w.en)));
      card.appendChild(el("div", { class: "b2-prompt-ph" }, w.ar));
      stage.appendChild(card);
      renderTypeBox(t("اكتب الكلمة كاملة...", "Type full word..."), w.en, false, 0);
    } else if (id === "w4") {
      var letters = shuffle(String(w.en || "").split("").map(function (c, ci) { return { id: ci, c: c }; }));
      var picked = [];
      stage.appendChild(el("div", { class: "b2-prompt-sub" }, t("رتب الحروف لتكوين كلمة معناها: ", "Unscramble letters for: ") + w.ar));
      var ansL = el("div", { class: "b2-tile-zone is-answer", dir: "ltr" });
      var bankL = el("div", { class: "b2-tile-zone", dir: "ltr" });
      var chkL = el("button", { type: "button", class: "b2-primary-btn" }, t("تحقق", "Check"));
      function paintScr() {
        while (ansL.firstChild) ansL.removeChild(ansL.firstChild);
        while (bankL.firstChild) bankL.removeChild(bankL.firstChild);
        picked.forEach(function (it) {
          var b = el("button", { type: "button", class: "secondary b2-tile-btn" }, it.c);
          b.addEventListener("click", function () { if (!isDone()) { picked = picked.filter(function (x) { return x.id !== it.id; }); paintScr(); } });
          ansL.appendChild(b);
        });
        letters.forEach(function (it) {
          if (picked.some(function (x) { return x.id === it.id; })) return;
          var b = el("button", { type: "button", class: "secondary b2-tile-btn" }, it.c);
          b.addEventListener("click", function () { if (!isDone()) { picked.push(it); paintScr(); } });
          bankL.appendChild(b);
        });
      }
      chkL.addEventListener("click", function () {
        if (isDone()) return;
        finish(normText(picked.map(function (x) { return x.c; }).join("")) === normText(w.en), w.en + " = " + w.ar);
      });
      paintScr();
      stage.appendChild(ansL);
      stage.appendChild(bankL);
      stage.appendChild(chkL);
    } else if (id === "w5") {
      card = el("div", { class: "b2-prompt-card" });
      card.appendChild(el("div", { class: "b2-prompt-sub" }, t("اكتشف الخطأ الإملائي واكتب الكلمة الصحيحة:", "Fix the typo and type the correct spelling:")));
      card.appendChild(el("div", { class: "b2-prompt-big b2-typo-word", dir: "ltr" }, makeTypo(w.en)));
      card.appendChild(el("div", { class: "b2-prompt-ph" }, w.ar));
      stage.appendChild(card);
      renderTypeBox(t("التصحيح...", "Corrected spelling..."), w.en, false, 0);
    } else if (id === "w6") {
      card = el("div", { class: "b2-prompt-card" });
      card.appendChild(el("div", { class: "b2-prompt-sub" }, t("أكمل الجملة كتابةً:", "Type the missing word in the sentence:")));
      card.appendChild(el("div", { class: "b2-prompt-sent", dir: "ltr" }, maskWord(w.example || w.en, w.en)));
      if (w.exampleAr) card.appendChild(el("div", { class: "b2-prompt-ph" }, w.exampleAr));
      stage.appendChild(card);
      renderTypeBox(t("الكلمة الناقصة...", "Missing word..."), w.en, false, 0);
    } else if (id === "w7") {
      renderWordBank(w.example || w.en, t("كوّن الجملة من بنك الكلمات: ", "Build this sentence using the word bank: ") + (w.exampleAr || w.ar), false);
    } else if (id === "w8") {
      var frames = { noun: "a / the ______", verb: "to ______", adj: "very ______", adv: "do it ______" };
      var frame = frames[String(w.pos || "").toLowerCase()] || ("(" + String(w.pos || "word") + ") ______");
      card = el("div", { class: "b2-prompt-card" });
      card.appendChild(el("div", { class: "b2-prompt-sub" }, t("اكتب الكلمة المناسبة لهذا القالب والمعنى:", "Type the word fitting this pattern and meaning:")));
      card.appendChild(el("div", { class: "b2-prompt-big", dir: "ltr" }, frame));
      card.appendChild(el("div", { class: "b2-prompt-ph" }, w.ar));
      stage.appendChild(card);
      renderTypeBox(t("اكتب الكلمة...", "Type word..."), w.en, false, 0);
    } else if (id === "w9") {
      card = el("div", { class: "b2-prompt-card" });
      card.appendChild(el("div", { class: "b2-prompt-sub" }, t("تحدي السرعة: اكتب الكلمة خلال 5 ثوانٍ!", "Speed challenge: type within 5 seconds!")));
      card.appendChild(el("div", { class: "b2-prompt-big" }, w.ar));
      stage.appendChild(card);
      renderTypeBox(t("اكتب بسرعة...", "Type fast..."), w.en, false, 5);
    } else if (id === "w10") {
      card = el("div", { class: "b2-prompt-card" });
      card.appendChild(el("div", { class: "b2-prompt-sub" }, t("النسخ التفاعلي: اكتب الكلمة الظاهرة لتثبيت شكلها:", "Type the visible word with live letter feedback:")));
      card.appendChild(el("div", { class: "b2-prompt-big", dir: "ltr" }, w.en));
      if (w.phonetic) card.appendChild(el("div", { class: "b2-prompt-ph", dir: "ltr" }, w.phonetic + " — " + w.ar));
      stage.appendChild(card);
      renderTypeBox(w.en, w.en, true, 0);
    } else if (id === "s1") {
      card = el("div", { class: "b2-prompt-card" });
      card.appendChild(el("div", { class: "b2-prompt-sub" }, t("انطق هذه الكلمة بوضوح:", "Say this word aloud:")));
      card.appendChild(el("div", { class: "b2-prompt-big", dir: "ltr" }, w.en));
      if (w.phonetic) card.appendChild(el("div", { class: "b2-prompt-ph", dir: "ltr" }, w.phonetic));
      renderSpeak(card, w.en, w.en, false);
    } else if (id === "s2") {
      card = el("div", { class: "b2-prompt-card" });
      card.appendChild(el("div", { class: "b2-prompt-sub" }, t("اسمع الجملة وأعد نطقها بنفس الإيقاع:", "Listen and repeat the sentence:")));
      card.appendChild(el("div", { class: "b2-prompt-sent", dir: "ltr" }, w.example || w.en));
      renderSpeak(card, w.example || w.en, w.example || w.en, false);
    } else if (id === "s3") {
      card = el("div", { class: "b2-prompt-card" });
      card.appendChild(el("div", { class: "b2-prompt-sub" }, t("ترجم بصوتك: انطق الكلمة الإنجليزية لهذا المعنى:", "Say the English word for:")));
      card.appendChild(el("div", { class: "b2-prompt-big" }, w.ar));
      renderSpeak(card, w.en, w.en, true);
    } else if (id === "s4") {
      var totalSyl = countSyllables(w);
      card = el("div", { class: "b2-prompt-card" });
      card.appendChild(el("div", { class: "b2-prompt-big", dir: "ltr" }, w.en));
      if (w.phonetic) card.appendChild(el("div", { class: "b2-prompt-ph", dir: "ltr" }, w.phonetic));
      card.appendChild(addAudioBtn(t("تشغيل الكلمة", "Play Word"), w.en, 0.9));
      if (totalSyl === 1) {
        card.appendChild(el("div", { class: "b2-prompt-sub" }, t("كم مقطعاً صوتياً في هذه الكلمة؟", "How many syllables in this word?")));
        renderMcq(card, ["1", "2", "3"], 0, w.en);
      } else {
        var stIdx = stressedSyllableIndex(w, totalSyl);
        var sylOpts = [];
        for (var si = 1; si <= Math.min(3, totalSyl); si++) sylOpts.push(t("المقطع رقم ", "Syllable #") + si);
        card.appendChild(el("div", { class: "b2-prompt-sub" }, t("أي مقطع صوتي يحمل التشديد الأقوى؟ (عدد المقاطع: ", "Which syllable carries primary stress? (total: ") + totalSyl + ")"));
        renderMcq(card, sylOpts, Math.min(stIdx, sylOpts.length) - 1, w.en);
      }
    } else if (id === "s5") {
      opts = shuffle([w].concat(dist3));
      card = el("div", { class: "b2-prompt-card" });
      card.appendChild(el("div", { class: "b2-prompt-sub" }, t("اختر الكلمة المطابقة لهذا الرمز الصوتي:", "Pick the word matching this IPA:")));
      card.appendChild(el("div", { class: "b2-prompt-big", dir: "ltr" }, w.phonetic || ("/" + w.en + "/")));
      renderMcq(card, opts.map(function (x) { return x.en; }), opts.indexOf(w));
    } else if (id === "s6") {
      card = el("div", { class: "b2-prompt-card" });
      card.appendChild(el("div", { class: "b2-prompt-sub" }, t("انطقها أولاً من الكتابة دون سماع، ثم اضغط (اسمع وقارن):", "Speak first without audio, then listen and compare:")));
      card.appendChild(el("div", { class: "b2-prompt-big", dir: "ltr" }, w.en));
      renderSpeak(card, w.en, w.en, true);
    } else if (id === "s7") {
      card = el("div", { class: "b2-prompt-card" });
      card.appendChild(el("div", { class: "b2-prompt-sub" }, t("انطق الكلمة الناقصة لإكمال الجملة:", "Speak the missing word:")));
      card.appendChild(el("div", { class: "b2-prompt-sent", dir: "ltr" }, maskWord(w.example || w.en, w.en)));
      if (w.exampleAr) card.appendChild(el("div", { class: "b2-prompt-ph" }, w.exampleAr));
      renderSpeak(card, w.en, w.en, true);
    } else if (id === "s8") {
      var trio = [w].concat(pickDistractors(w, pool, 2));
      card = el("div", { class: "b2-prompt-card" });
      card.appendChild(el("div", { class: "b2-prompt-sub" }, t("انطق هذه الكلمات الثلاث متتالية بدون توقف:", "Pronounce these 3 words in sequence:")));
      var chips = el("div", { class: "b2-trio-chips", dir: "ltr" });
      trio.forEach(function (tw) { chips.appendChild(el("span", { class: "b2-word-chip" }, tw.en)); });
      card.appendChild(chips);
      renderSpeak(card, trio.map(function (x) { return x.en; }).join(" "), trio.map(function (x) { return x.en; }).join(", "), true);
    } else if (id === "s9") {
      card = el("div", { class: "b2-prompt-card" });
      card.appendChild(el("div", { class: "b2-prompt-sub" }, t("قراءة متدرجة: انطق ببطء أولاً ثم بالسرعة العادية:", "Speak slowly first, then at normal pace:")));
      card.appendChild(el("div", { class: "b2-prompt-big", dir: "ltr" }, w.en));
      row = el("div", { class: "b2-btn-row" });
      row.appendChild(addAudioBtn(t("مرجع بطيء 0.65", "Slow Ref 0.65x"), w.en, 0.65));
      row.appendChild(addAudioBtn(t("مرجع عادي 1.0", "Normal Ref 1.0x"), w.en, 1.0));
      card.appendChild(row);
      renderSpeak(card, w.en, "", true);
    } else if (id === "s10") {
      card = el("div", { class: "b2-prompt-card" });
      card.appendChild(el("div", { class: "b2-prompt-sub" }, t("سجّل نطقك محلياً ثم قارنه بالنطق المرجعي (لا يُرفع لأي مكان):", "Record locally and compare to reference (stays on device):")));
      card.appendChild(el("div", { class: "b2-prompt-big", dir: "ltr" }, w.en));
      stage.appendChild(card);

      var recBar = el("div", { class: "b2-speak-tools" });
      var recBtn = el("button", { type: "button", class: "b2-primary-btn" });
      recBtn.appendChild(icon("mic", 18));
      var recLbl = el("span", null, t("ابدأ التسجيل", "Start Recording"));
      recBtn.appendChild(recLbl);
      var playMyBtn = el("button", { type: "button", class: "secondary", disabled: "disabled" }, t("اسمع تسجيلي", "Play Mine"));
      var refBtn = addAudioBtn(t("اسمع المرجع", "Play Reference"), w.en, 0.95);
      var recNote = el("div", { class: "b2-mic-status" });
      var recording = false;

      recBtn.addEventListener("click", function () {
        if (!navigator.mediaDevices || !window.MediaRecorder) {
          recNote.textContent = t("التسجيل غير متوفر في هذا المتصفح — اسمع المرجع وقيّم نفسك بالأسفل.", "Recording unavailable — use reference and self-check.");
          return;
        }
        if (recording && activeRecorder) { activeRecorder.stop(); return; }
        var myGen = cleanupGen;
        navigator.mediaDevices.getUserMedia({ audio: true })
          .then(function (stream) {
            if (myGen !== cleanupGen || isDone() || !stage.isConnected) {
              try { stream.getTracks().forEach(function (tr) { tr.stop(); }); } catch (e) {}
              return;
            }
            activeStream = stream;
            var chunks = [];
            var mr = new MediaRecorder(stream);
            activeRecorder = mr;
            recording = true;
            recLbl.textContent = t("إيقاف التسجيل", "Stop Recording");
            recNote.textContent = t("جارٍ التسجيل...", "Recording...");
            mr.ondataavailable = function (ev) { if (ev.data && ev.data.size > 0) chunks.push(ev.data); };
            mr.onstop = function () {
              if (myGen !== cleanupGen || isDone()) {
                try { stream.getTracks().forEach(function (tr) { tr.stop(); }); } catch (e) {}
                return;
              }
              recording = false;
              recLbl.textContent = t("تسجيل جديد", "Record Again");
              if (activeRecordUrl) { try { URL.revokeObjectURL(activeRecordUrl); } catch (e) {} }
              activeRecordUrl = URL.createObjectURL(new Blob(chunks, { type: "audio/webm" }));
              playMyBtn.disabled = false;
              recNote.textContent = t("تم التسجيل! اضغط (اسمع تسجيلي) ثم (اسمع المرجع).", "Recorded! Play yours, then reference.");
              if (activeStream) { activeStream.getTracks().forEach(function (tr) { tr.stop(); }); activeStream = null; }
            };
            mr.start();
          })
          .catch(function () {
            recNote.textContent = t("رُفض إذن المايكروفون — استخدم المرجع والتقييم الذاتي.", "Microphone denied — use reference and self-check.");
          });
      });
      playMyBtn.addEventListener("click", function () {
        if (activeRecordUrl) new Audio(activeRecordUrl).play().catch(function () {});
      });
      recBar.appendChild(recBtn);
      recBar.appendChild(playMyBtn);
      recBar.appendChild(refBtn);
      stage.appendChild(recBar);
      stage.appendChild(recNote);

      var sr10 = el("div", { class: "b2-self-row" });
      var ok10 = el("button", { type: "button", class: "secondary b2-self-ok" }, t("نطقي قريب وممتاز", "Sounds good"));
      var bad10 = el("button", { type: "button", class: "secondary b2-self-bad" }, t("أحتاج تكراراً", "Needs retry"));
      ok10.addEventListener("click", function () { finish(true, w.en + " = " + w.ar); });
      bad10.addEventListener("click", function () { finish(false, w.en + " = " + w.ar); });
      sr10.appendChild(ok10);
      sr10.appendChild(bad10);
      stage.appendChild(sr10);
    } else {
      opts = shuffle([w].concat(dist3));
      renderMcq(el("div", { class: "b2-prompt-big", dir: "ltr" }, w.en), opts.map(function (x) { return x.ar; }), opts.indexOf(w));
    }
  }

  window.VocabQuestionRenderer = {
    isEn: isEn, t: t, el: el, icon: icon, shuffle: shuffle,
    wordSlug: wordSlug, ensureId: ensureId, cleanup: cleanup, render: render
  };
})();
