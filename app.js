async function bootApp() {
  VocabSync.init();

  if ("serviceWorker" in navigator) {
    navigator.serviceWorker.register("./sw.js").catch(() => {});
  }

  // تعبئة قائمة الأصوات
  const voiceSelect = document.getElementById("voiceSelect");
  function loadVoices() {
    const voices = VocabAudio.getEnglishVoices();
    voiceSelect.innerHTML = "";
    if (!voices.length) {
      const opt = document.createElement("option");
      opt.textContent = "الصوت الافتراضي للجهاز";
      voiceSelect.appendChild(opt);
      return;
    }
    voices.forEach((v) => {
      const opt = document.createElement("option");
      opt.value = v.voiceURI;
      opt.textContent = `${v.name} (${v.lang})`;
      if (v.voiceURI === VocabAudio.selectedVoiceURI) opt.selected = true;
      voiceSelect.appendChild(opt);
    });
  }
  loadVoices();
  if ("speechSynthesis" in window) {
    window.speechSynthesis.onvoiceschanged = loadVoices;
  }
  voiceSelect.addEventListener("change", (e) => VocabAudio.setVoice(e.target.value));

  // فتح/إغلاق لوحة المزامنة
  document.getElementById("openSyncBtn").addEventListener("click", () => {
    const panel = document.getElementById("syncPanel");
    panel.style.display = panel.style.display === "none" ? "block" : "none";
  });

  // تحميل خريطة المستويات ديناميكياً
  const res = await fetch("data/index.json");
  const index = await res.json();
  document.getElementById("headerStats").textContent =
    `${index.totalWords.toLocaleString("en-US")} كلمة • ${index.totalLessons} درساً • A1 إلى C2`;

  const grid = document.getElementById("levelsGrid");
  grid.innerHTML = index.levels.map((lvl) => `
    <div class="card">
      <h3>${lvl.label} — ${lvl.title}</h3>
      <p class="muted">${lvl.lessons} درساً • ${lvl.words.toLocaleString("en-US")} كلمة</p>
      <button class="secondary" style="margin-top:10px;" onclick="alert('سيتم ربط ملف ${lvl.file} في الخطوة القادمة')">
        فتح المستوى
      </button>
    </div>
  `).join("");
}

async function handleCheckSyncCode() {
  const code = document.getElementById("syncCodeInput").value.trim();
  const msg = document.getElementById("syncCodeMsg");
  if (code.length < 4) { msg.textContent = "اختر رمزاً من 4 أحرف/أرقام على الأقل."; return; }
  msg.textContent = "جارٍ الفحص...";
  try {
    const exists = await VocabSync.checkSyncCodeExists(code);
    msg.textContent = exists
      ? "⚠️ هذا الرمز مستخدم مسبقاً! إذا كان لك اضغط حفظ/استعادة، وإلا اختر رمزاً آخر."
      : "✅ هذا الرمز متاح ويمكنك استخدامه.";
  } catch (e) {
    msg.textContent = "تعذر الفحص الآن — تحقق من الإنترنت.";
  }
}

async function handleUseSyncCode() {
  const code = document.getElementById("syncCodeInput").value.trim();
  const msg = document.getElementById("syncCodeMsg");
  if (code.length < 4) { msg.textContent = "اختر رمزاً من 4 أحرف/أرقام على الأقل."; return; }
  msg.textContent = "جارٍ المزامنة...";
  try {
    const data = await VocabSync.loadBySyncCode(code);
    if (data) {
      msg.textContent = "✅ تم استعادة بياناتك بنجاح.";
    } else {
      await VocabSync.saveBySyncCode(code, { createdAt: new Date().toISOString() });
      msg.textContent = "✅ تم تسجيل الرمز وحفظ بياناتك بنجاح.";
    }
  } catch (e) {
    msg.textContent = "حدث خطأ أثناء المزامنة.";
  }
}

async function handleMagicLink() {
  const email = document.getElementById("magicEmail").value.trim();
  const msg = document.getElementById("magicMsg");
  if (!email) { msg.textContent = "اكتب إيميلك أولاً."; return; }
  msg.textContent = "جارٍ الإرسال...";
  try {
    const { error } = await VocabSync.signInMagicLink(email);
    msg.textContent = error ? "تعذر الإرسال: " + error.message : "✅ تم إرسال الرابط السحري إلى إيميلك.";
  } catch (e) {
    msg.textContent = "حدث خطأ أثناء الإرسال.";
  }
}

bootApp();
