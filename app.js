const SVG_NS = "http://www.w3.org/2000/svg";

function createSvgElement(tag, attrs = {}) {
  const el = document.createElementNS(SVG_NS, tag);
  for (const [k, v] of Object.entries(attrs)) {
    el.setAttribute(k, String(v));
  }
  return el;
}

function createStatusIcon(type) {
  const svg = createSvgElement("svg", {
    viewBox: "0 0 24 24",
    fill: "none",
    stroke: "currentColor",
    "stroke-width": "1.9",
    "stroke-linecap": "round",
    "stroke-linejoin": "round",
    "aria-hidden": "true"
  });

  if (type === "success") {
    svg.appendChild(createSvgElement("circle", { cx: 12, cy: 12, r: 9 }));
    svg.appendChild(createSvgElement("polyline", { points: "8.5 12.5 11 15 16 9.5" }));
  } else if (type === "warning") {
    svg.appendChild(createSvgElement("path", { d: "M10.29 3.86 1.82 18a2 2 0 0 0 1.71 3h16.94a2 2 0 0 0 1.71-3L13.71 3.86a2 2 0 0 0-3.42 0Z" }));
    svg.appendChild(createSvgElement("line", { x1: 12, y1: 9, x2: 12, y2: 13 }));
    svg.appendChild(createSvgElement("line", { x1: 12, y1: 17, x2: 12.01, y2: 17 }));
  } else if (type === "error") {
    svg.appendChild(createSvgElement("circle", { cx: 12, cy: 12, r: 9 }));
    svg.appendChild(createSvgElement("line", { x1: 15, y1: 9, x2: 9, y2: 15 }));
    svg.appendChild(createSvgElement("line", { x1: 9, y1: 9, x2: 15, y2: 15 }));
  } else if (type === "check") {
    svg.appendChild(createSvgElement("polyline", { points: "20 6 9 17 4 12" }));
  } else {
    svg.appendChild(createSvgElement("circle", { cx: 12, cy: 12, r: 9 }));
    svg.appendChild(createSvgElement("line", { x1: 12, y1: 16, x2: 12, y2: 12 }));
    svg.appendChild(createSvgElement("line", { x1: 12, y1: 8, x2: 12.01, y2: 8 }));
  }
  return svg;
}

function setStatus(el, type, text) {
  if (!el) return;
  el.replaceChildren();
  el.className = "status-msg" + (type ? ` is-${type}` : "");
  if (!text) return;
  el.appendChild(createStatusIcon(type || "info"));
  const span = document.createElement("span");
  span.textContent = text;
  el.appendChild(span);
}

function formatAuthError(err) {
  const msg = err && err.message ? String(err.message) : "";
  if (/invalid login credentials/i.test(msg)) return "اسم المستخدم أو كلمة المرور غير صحيحة.";
  if (/user already registered/i.test(msg)) return "اسم المستخدم هذا مسجل مسبقاً.";
  if (/email not confirmed/i.test(msg)) return "يرجى تفعيل البريد الإلكتروني من Supabase Auth أو إغلاق خيار التأكيد.";
  if (/rate limit/i.test(msg)) return "محاولات كثيرة متتالية — انتظر قليلاً ثم أعد المحاولة.";
  return msg || "تعذر إتمام العملية الآن.";
}

let voiceDropdownReady = false;

function renderVoices() {
  const menu = document.getElementById("voiceMenu");
  const triggerLabel = document.getElementById("voiceTriggerLabel");
  if (!menu || !triggerLabel) return;

  const voices = VocabAudio.getEnglishVoices();
  const preferred = VocabAudio.getPreferredVoice(voices);
  menu.replaceChildren();

  if (!voices.length) {
    triggerLabel.textContent = "الصوت الافتراضي للجهاز";
    const empty = document.createElement("li");
    empty.className = "custom-select-option";
    empty.setAttribute("role", "option");
    empty.setAttribute("aria-selected", "true");
    empty.textContent = "الصوت الافتراضي للجهاز";
    menu.appendChild(empty);
    return;
  }

  triggerLabel.textContent = `${preferred.name} (${preferred.lang})`;

  voices.forEach((voice) => {
    const isSelected = voice.voiceURI === preferred.voiceURI;
    const item = document.createElement("li");
    item.className = "custom-select-option";
    item.setAttribute("role", "option");
    item.setAttribute("tabindex", "0");
    item.setAttribute("aria-selected", String(isSelected));
    item.dataset.uri = voice.voiceURI;

    const label = document.createElement("span");
    label.textContent = `${voice.name} (${voice.lang})`;
    item.appendChild(label);

    if (isSelected) {
      item.appendChild(createStatusIcon("check"));
    }

    const selectVoice = () => {
      VocabAudio.setVoice(voice.voiceURI);
      renderVoices();
      closeVoiceMenu(true);
    };

    item.addEventListener("click", selectVoice);
    item.addEventListener("keydown", (e) => {
      if (e.key === "Enter" || e.key === " ") {
        e.preventDefault();
        selectVoice();
      } else if (e.key === "ArrowDown") {
        e.preventDefault();
        const next = item.nextElementSibling || menu.firstElementChild;
        if (next) next.focus();
      } else if (e.key === "ArrowUp") {
        e.preventDefault();
        const prev = item.previousElementSibling || menu.lastElementChild;
        if (prev) prev.focus();
      } else if (e.key === "Escape") {
        e.preventDefault();
        closeVoiceMenu(true);
      }
    });

    menu.appendChild(item);
  });
}

function closeVoiceMenu(returnFocus = false) {
  const menu = document.getElementById("voiceMenu");
  const trigger = document.getElementById("voiceTrigger");
  if (!menu || !trigger) return;
  menu.hidden = true;
  trigger.setAttribute("aria-expanded", "false");
  if (returnFocus) trigger.focus();
}

function setupVoiceControls() {
  const trigger = document.getElementById("voiceTrigger");
  const menu = document.getElementById("voiceMenu");
  const dropdown = document.getElementById("voiceDropdown");
  const rateSlider = document.getElementById("rateSlider");
  const rateValue = document.getElementById("rateValue");
  const pitchSlider = document.getElementById("pitchSlider");
  const pitchValue = document.getElementById("pitchValue");
  const testVoiceBtn = document.getElementById("testVoiceBtn");
  const resetVoiceBtn = document.getElementById("resetVoiceBtn");

  syncAudioSliders();
  renderVoices();

  if (voiceDropdownReady) return;
  voiceDropdownReady = true;

  if ("speechSynthesis" in window) {
    window.speechSynthesis.addEventListener("voiceschanged", renderVoices);
  }

  if (trigger && menu) {
    trigger.addEventListener("click", () => {
      const willOpen = menu.hidden;
      menu.hidden = !willOpen;
      trigger.setAttribute("aria-expanded", String(willOpen));
      if (willOpen) {
        const active = menu.querySelector('[aria-selected="true"]') || menu.firstElementChild;
        if (active && typeof active.focus === "function") active.focus();
      }
    });

    trigger.addEventListener("keydown", (e) => {
      if (e.key === "ArrowDown" || e.key === "Enter" || e.key === " ") {
        if (menu.hidden) {
          e.preventDefault();
          trigger.click();
        }
      }
    });
  }

  document.addEventListener("click", (e) => {
    if (dropdown && !dropdown.contains(e.target)) {
      closeVoiceMenu(false);
    }
  });

  document.addEventListener("keydown", (e) => {
    if (e.key === "Escape" && menu && !menu.hidden) {
      closeVoiceMenu(true);
    }
  });

  if (rateSlider && rateValue) {
    rateSlider.addEventListener("input", (e) => {
      const val = VocabAudio.setRate(e.target.value);
      rateValue.textContent = `${val.toFixed(2)}x`;
    });
  }

  if (pitchSlider && pitchValue) {
    pitchSlider.addEventListener("input", (e) => {
      const val = VocabAudio.setPitch(e.target.value);
      pitchValue.textContent = val.toFixed(2);
    });
  }

  if (testVoiceBtn) {
    testVoiceBtn.addEventListener("click", () => {
      VocabAudio.speak("Welcome to vocabulary! Let us learn English together.");
    });
  }

  if (resetVoiceBtn) {
    resetVoiceBtn.addEventListener("click", () => {
      VocabAudio.resetSettings();
      syncAudioSliders();
      renderVoices();
    });
  }
}

function syncAudioSliders() {
  const rateSlider = document.getElementById("rateSlider");
  const rateValue = document.getElementById("rateValue");
  const pitchSlider = document.getElementById("pitchSlider");
  const pitchValue = document.getElementById("pitchValue");

  if (rateSlider) rateSlider.value = String(VocabAudio.rate);
  if (rateValue) rateValue.textContent = `${VocabAudio.rate.toFixed(2)}x`;
  if (pitchSlider) pitchSlider.value = String(VocabAudio.pitch);
  if (pitchValue) pitchValue.textContent = VocabAudio.pitch.toFixed(2);
}

function updateAuthUI(session) {
  const signedInBox = document.getElementById("signedInBox");
  const signedInUser = document.getElementById("signedInUser");
  const authFormBox = document.getElementById("authFormBox");
  const statusText = document.getElementById("syncStatusText");

  if (session && session.user) {
    const email = session.user.email || "";
    const displayName = email.endsWith("@users.vocabulary.local")
      ? email.replace("@users.vocabulary.local", "")
      : email;
    if (signedInUser) signedInUser.textContent = displayName || "مستخدم مسجل";
    if (signedInBox) signedInBox.hidden = false;
    if (authFormBox) authFormBox.hidden = true;
    if (statusText) statusText.textContent = "حسابك متصل حالياً. يمكنك إدارة خيارات المزامنة أدناه.";
  } else {
    if (signedInBox) signedInBox.hidden = true;
    if (authFormBox) authFormBox.hidden = false;
    if (statusText) statusText.textContent = "أنت الآن في وضع الضيف (الحفظ محلي أوفلاين). سجّل دخولك لحفظ تقدمك ومزامنته:";
  }
}

async function handleUsernameSignIn() {
  const username = document.getElementById("usernameInput").value;
  const password = document.getElementById("passwordInput").value;
  const msg = document.getElementById("authMsg");
  const btn = document.getElementById("signInUsernameBtn");
  setStatus(msg, "info", "جارٍ تسجيل الدخول...");
  if (btn) btn.disabled = true;
  try {
    const { data, error } = await VocabSync.signInUsername(username, password);
    if (error) {
      setStatus(msg, "error", formatAuthError(error));
      return;
    }
    setStatus(msg, "success", "تم تسجيل الدخول بنجاح.");
    updateAuthUI(data.session);
    document.getElementById("passwordInput").value = "";
  } catch (err) {
    setStatus(msg, "error", formatAuthError(err));
  } finally {
    if (btn) btn.disabled = false;
  }
}

async function handleUsernameSignUp() {
  const username = document.getElementById("usernameInput").value;
  const password = document.getElementById("passwordInput").value;
  const msg = document.getElementById("authMsg");
  const btn = document.getElementById("signUpUsernameBtn");
  setStatus(msg, "info", "جارٍ إنشاء الحساب...");
  if (btn) btn.disabled = true;
  try {
    const { data, error } = await VocabSync.signUpUsername(username, password);
    if (error) {
      setStatus(msg, "error", formatAuthError(error));
      return;
    }
    if (data && data.session) {
      setStatus(msg, "success", "تم إنشاء الحساب وتسجيل الدخول بنجاح.");
      updateAuthUI(data.session);
    } else {
      setStatus(msg, "success", "تم إنشاء الحساب بنجاح. يمكنك تسجيل الدخول الآن.");
    }
    document.getElementById("passwordInput").value = "";
  } catch (err) {
    setStatus(msg, "error", formatAuthError(err));
  } finally {
    if (btn) btn.disabled = false;
  }
}

async function handleCheckSyncCode() {
  const code = document.getElementById("syncCodeInput").value;
  const msg = document.getElementById("syncCodeMsg");
  const btn = document.getElementById("checkSyncCodeBtn");
  setStatus(msg, "info", "جارٍ الفحص...");
  if (btn) btn.disabled = true;
  try {
    const exists = await VocabSync.checkSyncCodeExists(code);
    if (exists) {
      setStatus(msg, "warning", "هذا الرمز مستخدم مسبقاً. إذا كان لك اضغط حفظ / استعادة، وإلا اختر رمزاً آخر.");
    } else {
      setStatus(msg, "success", "هذا الرمز متاح ويمكنك استخدامه.");
    }
  } catch (err) {
    setStatus(msg, "error", err && err.message ? err.message : "تعذر الفحص الآن — تحقق من الإنترنت.");
  } finally {
    if (btn) btn.disabled = false;
  }
}

async function handleUseSyncCode() {
  const code = document.getElementById("syncCodeInput").value;
  const msg = document.getElementById("syncCodeMsg");
  const btn = document.getElementById("useSyncCodeBtn");
  setStatus(msg, "info", "جارٍ المزامنة...");
  if (btn) btn.disabled = true;
  try {
    const existing = await VocabSync.loadBySyncCode(code);
    if (existing) {
      const res = VocabSync.restoreBackupObject(existing);
      syncAudioSliders();
      renderVoices();
      const text = res.restoredCount > 0
        ? `تم استعادة بياناتك بنجاح (${res.restoredCount} عنصر).`
        : "تم ربط الرمز بنجاح. لا توجد إعدادات محفوظة مسبقاً بداخله.";
      setStatus(msg, "success", text);
    } else {
      await VocabSync.saveBySyncCode(code, VocabSync.collectLocalData());
      setStatus(msg, "success", "تم تسجيل الرمز وحفظ بياناتك بنجاح.");
    }
  } catch (err) {
    setStatus(msg, "error", err && err.message ? err.message : "حدث خطأ أثناء المزامنة.");
  } finally {
    if (btn) btn.disabled = false;
  }
}

async function handleMagicLink() {
  const email = document.getElementById("magicEmail").value;
  const msg = document.getElementById("magicMsg");
  const btn = document.getElementById("magicLinkBtn");
  setStatus(msg, "info", "جارٍ الإرسال...");
  if (btn) btn.disabled = true;
  try {
    const { error } = await VocabSync.signInMagicLink(email);
    if (error) {
      setStatus(msg, "error", `تعذر الإرسال: ${formatAuthError(error)}`);
    } else {
      setStatus(msg, "success", "تم إرسال رابط الدخول إلى بريدك الإلكتروني.");
    }
  } catch (err) {
    setStatus(msg, "error", err && err.message ? err.message : "حدث خطأ أثناء الإرسال.");
  } finally {
    if (btn) btn.disabled = false;
  }
}

async function loadLevels() {
  const headerStats = document.getElementById("headerStats");
  const grid = document.getElementById("levelsGrid");
  if (!grid || !headerStats) return;

  try {
    const res = await fetch("data/index.json");
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    const index = await res.json();

    headerStats.textContent = `${index.totalWords.toLocaleString("en-US")} كلمة • ${index.totalLessons} درساً • A1 إلى C2`;
    grid.replaceChildren();

    index.levels.forEach((lvl) => {
      const card = document.createElement("div");
      card.className = "card level-card";

      const title = document.createElement("h3");
      title.textContent = `${lvl.label} — ${lvl.title}`;

      const meta = document.createElement("p");
      meta.className = "muted";
      meta.textContent = `${lvl.lessons} درساً • ${lvl.words.toLocaleString("en-US")} كلمة`;

      const openBtn = document.createElement("button");
      openBtn.type = "button";
      openBtn.className = "secondary";
      openBtn.textContent = "فتح المستوى";
      openBtn.addEventListener("click", () => {
        alert(`سيتم ربط ملف ${lvl.file} في الخطوة القادمة`);
      });

      card.append(title, meta, openBtn);
      grid.appendChild(card);
    });
  } catch {
    headerStats.textContent = "تعذر تحميل خريطة المنهج الآن — تحقق من الاتصال.";
  }
}

async function bootApp() {
  VocabSync.init();

  if ("serviceWorker" in navigator) {
    navigator.serviceWorker.register("./sw.js").catch(() => {});
  }

  setupVoiceControls();

  const openSyncBtn = document.getElementById("openSyncBtn");
  const syncPanel = document.getElementById("syncPanel");
  if (openSyncBtn && syncPanel) {
    openSyncBtn.addEventListener("click", () => {
      const willShow = syncPanel.hidden;
      syncPanel.hidden = !willShow;
      openSyncBtn.setAttribute("aria-expanded", String(willShow));
    });
  }

  document.getElementById("signInUsernameBtn")?.addEventListener("click", handleUsernameSignIn);
  document.getElementById("signUpUsernameBtn")?.addEventListener("click", handleUsernameSignUp);
  document.getElementById("passwordInput")?.addEventListener("keydown", (e) => {
    if (e.key === "Enter") handleUsernameSignIn();
  });

  document.getElementById("signOutBtn")?.addEventListener("click", async () => {
    await VocabSync.signOut();
    updateAuthUI(null);
    setStatus(document.getElementById("authMsg"), "info", "تم تسجيل الخروج.");
  });

  document.getElementById("toggleOtherAuthBtn")?.addEventListener("click", () => {
    VocabSync.toggleOtherOptions();
  });

  document.getElementById("googleSignInBtn")?.addEventListener("click", async () => {
    try {
      const { error } = await VocabSync.signInGoogle();
      if (error) setStatus(document.getElementById("authMsg"), "error", formatAuthError(error));
    } catch (err) {
      setStatus(document.getElementById("authMsg"), "error", formatAuthError(err));
    }
  });

  document.getElementById("checkSyncCodeBtn")?.addEventListener("click", handleCheckSyncCode);
  document.getElementById("useSyncCodeBtn")?.addEventListener("click", handleUseSyncCode);
  document.getElementById("magicLinkBtn")?.addEventListener("click", handleMagicLink);

  const backupMsg = document.getElementById("backupMsg");
  document.getElementById("exportJsonBtn")?.addEventListener("click", () => {
    VocabSync.exportJSON(VocabSync.collectLocalData());
    setStatus(backupMsg, "success", "تم تجهيز ملف النسخة الاحتياطية (vocabulary-backup.json).");
  });

  const importInput = document.getElementById("importJsonInput");
  document.getElementById("importJsonBtn")?.addEventListener("click", () => {
    importInput?.click();
  });

  importInput?.addEventListener("change", async (e) => {
    const file = e.target.files && e.target.files[0];
    if (!file) return;
    setStatus(backupMsg, "info", "جارٍ قراءة النسخة الاحتياطية...");
    try {
      const res = await VocabSync.importJSONFile(file);
      syncAudioSliders();
      renderVoices();
      setStatus(backupMsg, "success", `تم استيراد النسخة الاحتياطية بنجاح (${res.restoredCount} عنصر).`);
    } catch (err) {
      setStatus(backupMsg, "error", err && err.message ? err.message : "تعذر استيراد الملف.");
    } finally {
      e.target.value = "";
    }
  });

  const session = await VocabSync.getSession();
  updateAuthUI(session);
  VocabSync.onAuthStateChange(updateAuthUI);

  await loadLevels();
}

bootApp();