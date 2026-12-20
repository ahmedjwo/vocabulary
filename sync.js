window.VocabSync = {
  client: null,
  MAX_BACKUP_BYTES: 5 * 1024 * 1024,
  MAX_BACKUP_KEYS: 200,
  MAX_VALUE_LENGTH: 500000,
  FORBIDDEN_KEYS: new Set(["__proto__", "constructor", "prototype"]),

  init() {
    if (
      window.supabase &&
      typeof window.SUPABASE_URL === "string" &&
      window.SUPABASE_URL.trim() &&
      typeof window.SUPABASE_ANON_KEY === "string" &&
      window.SUPABASE_ANON_KEY.trim()
    ) {
      this.client = window.supabase.createClient(window.SUPABASE_URL, window.SUPABASE_ANON_KEY);
    }
  },

  isSafeStorageKey(key) {
    return (
      typeof key === "string" &&
      key.startsWith("vocab_") &&
      key.length > 6 &&
      key.length <= 100 &&
      !this.FORBIDDEN_KEYS.has(key)
    );
  },

  validateUsername(username) {
    const clean = typeof username === "string" ? username.trim().toLowerCase() : "";
    if (clean.length < 3 || clean.length > 40) {
      return { ok: false, error: "اسم المستخدم يجب أن يكون بين 3 و 40 حرفاً." };
    }
    if (!/^[a-z0-9._-]+$/.test(clean)) {
      return { ok: false, error: "استخدم أحرفاً إنجليزية وأرقاماً أو ( . _ - ) فقط في اسم المستخدم." };
    }
    return { ok: true, value: clean };
  },

  validatePassword(password) {
    if (typeof password !== "string" || password.length < 6) {
      return { ok: false, error: "كلمة المرور يجب أن تكون 6 أحرف على الأقل." };
    }
    if (password.length > 128) {
      return { ok: false, error: "كلمة المرور طويلة جداً." };
    }
    return { ok: true, value: password };
  },

  validateSyncCode(code) {
    const clean = typeof code === "string" ? code.trim().toLowerCase() : "";
    if (clean.length < 4 || clean.length > 64) {
      return { ok: false, error: "اختر رمزاً بين 4 و 64 حرفاً أو رقماً." };
    }
    if (!/^[a-z0-9._-]+$/.test(clean)) {
      return { ok: false, error: "الرمز يقبل أحرفاً إنجليزية وأرقاماً أو ( . _ - ) فقط." };
    }
    return { ok: true, value: clean };
  },

  validateEmail(email) {
    const clean = typeof email === "string" ? email.trim() : "";
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(clean)) {
      return { ok: false, error: "اكتب بريداً إلكترونياً صحيحاً." };
    }
    return { ok: true, value: clean };
  },

  usernameToEmail(username) {
    const check = this.validateUsername(username);
    if (!check.ok) throw new Error(check.error);
    return `${check.value}@users.vocabulary.local`;
  },

  toggleOtherOptions() {
    const box = document.getElementById("otherAuthOptions");
    const btn = document.getElementById("toggleOtherAuthBtn");
    if (!box || !btn) return;
    const isHidden = box.hidden;
    box.hidden = !isHidden;
    btn.setAttribute("aria-expanded", String(isHidden));
  },

  async getSession() {
    if (!this.client) return null;
    const { data, error } = await this.client.auth.getSession();
    if (error) return null;
    return data && data.session ? data.session : null;
  },

  onAuthStateChange(callback) {
    if (!this.client || typeof callback !== "function") return;
    this.client.auth.onAuthStateChange((_event, session) => {
      callback(session);
    });
  },

  async signUpUsername(username, password) {
    if (!this.client) throw new Error("Supabase غير مهيأ");
    const u = this.validateUsername(username);
    if (!u.ok) throw new Error(u.error);
    const p = this.validatePassword(password);
    if (!p.ok) throw new Error(p.error);
    const email = `${u.value}@users.vocabulary.local`;
    return await this.client.auth.signUp({ email, password: p.value });
  },

  async signInUsername(username, password) {
    if (!this.client) throw new Error("Supabase غير مهيأ");
    const u = this.validateUsername(username);
    if (!u.ok) throw new Error(u.error);
    const p = this.validatePassword(password);
    if (!p.ok) throw new Error(p.error);
    const email = `${u.value}@users.vocabulary.local`;
    return await this.client.auth.signInWithPassword({ email, password: p.value });
  },

  async signInGoogle() {
    if (!this.client) throw new Error("Supabase غير مهيأ");
    return await this.client.auth.signInWithOAuth({
      provider: "google",
      options: { redirectTo: window.location.origin + window.location.pathname }
    });
  },

  async signInMagicLink(email) {
    if (!this.client) throw new Error("Supabase غير مهيأ");
    const check = this.validateEmail(email);
    if (!check.ok) throw new Error(check.error);
    return await this.client.auth.signInWithOtp({
      email: check.value,
      options: { emailRedirectTo: window.location.origin + window.location.pathname }
    });
  },

  async signOut() {
    if (this.client) await this.client.auth.signOut();
    try {
      localStorage.removeItem("vocab_sync_code");
    } catch {
      // ignore storage errors
    }
  },

  async checkSyncCodeExists(code) {
    if (!this.client) throw new Error("Supabase غير مهيأ");
    const check = this.validateSyncCode(code);
    if (!check.ok) throw new Error(check.error);
    const { data, error } = await this.client.rpc("check_sync_code_exists", { p_code: check.value });
    if (error) throw error;
    return !!data;
  },

  async saveBySyncCode(code, payload) {
    if (!this.client) throw new Error("Supabase غير مهيأ");
    const check = this.validateSyncCode(code);
    if (!check.ok) throw new Error(check.error);
    const { data, error } = await this.client.rpc("sync_code_upsert", { p_code: check.value, p_data: payload });
    if (error) throw error;
    try {
      localStorage.setItem("vocab_sync_code", check.value);
    } catch {
      // ignore storage errors
    }
    return data;
  },

  async loadBySyncCode(code) {
    if (!this.client) throw new Error("Supabase غير مهيأ");
    const check = this.validateSyncCode(code);
    if (!check.ok) throw new Error(check.error);
    const { data, error } = await this.client.rpc("sync_code_get", { p_code: check.value });
    if (error) throw error;
    if (data) {
      try {
        localStorage.setItem("vocab_sync_code", check.value);
      } catch {
        // ignore storage errors
      }
    }
    return data;
  },

  collectLocalData() {
    const data = {};
    try {
      for (let i = 0; i < localStorage.length; i++) {
        const key = localStorage.key(i);
        if (!this.isSafeStorageKey(key)) continue;
        const val = localStorage.getItem(key);
        if (typeof val === "string" && val.length <= this.MAX_VALUE_LENGTH) {
          data[key] = val;
        }
      }
    } catch {
      // ignore storage errors
    }
    const now = new Date().toISOString();
    return {
      app: "vocabulary",
      version: 1,
      createdAt: now,
      exportedAt: now,
      data
    };
  },

  isPlainObject(value) {
    return value !== null && typeof value === "object" && !Array.isArray(value);
  },

  restoreBackupObject(parsed) {
    if (!this.isPlainObject(parsed)) {
      throw new Error("صيغة البيانات غير صالحة.");
    }

    const source = this.isPlainObject(parsed.data) ? parsed.data : parsed;
    const keys = Object.keys(source);
    let restoredCount = 0;

    for (const key of keys) {
      if (restoredCount >= this.MAX_BACKUP_KEYS) break;
      if (!this.isSafeStorageKey(key)) continue;
      if (!Object.prototype.hasOwnProperty.call(source, key)) continue;

      const raw = source[key];
      let strValue = null;
      if (typeof raw === "string") {
        strValue = raw;
      } else if (typeof raw === "number" && Number.isFinite(raw)) {
        strValue = String(raw);
      } else if (typeof raw === "boolean") {
        strValue = String(raw);
      }
      if (strValue === null || strValue.length > this.MAX_VALUE_LENGTH) continue;

      if (key === "vocab_rate" && window.VocabAudio) {
        strValue = String(window.VocabAudio.clamp(strValue, window.VocabAudio.MIN_RATE, window.VocabAudio.MAX_RATE, window.VocabAudio.DEFAULT_RATE));
      } else if (key === "vocab_pitch" && window.VocabAudio) {
        strValue = String(window.VocabAudio.clamp(strValue, window.VocabAudio.MIN_PITCH, window.VocabAudio.MAX_PITCH, window.VocabAudio.DEFAULT_PITCH));
      }

      localStorage.setItem(key, strValue);
      restoredCount++;
    }

    if (window.VocabAudio && typeof window.VocabAudio.init === "function") {
      window.VocabAudio.init();
    }

    return { restoredCount };
  },

  exportJSON(payload) {
    const content = payload || this.collectLocalData();
    const blob = new Blob([JSON.stringify(content, null, 2)], { type: "application/json;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "vocabulary-backup.json";
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  },

  async importJSONFile(file) {
    if (!file) throw new Error("اختر ملفاً أولاً.");
    const name = (file.name || "").toLowerCase();
    if (!name.endsWith(".json")) {
      throw new Error("يُسمح باستيراد ملفات JSON فقط (.json).");
    }
    const allowedTypes = new Set(["", "application/json", "text/json", "text/plain"]);
    if (file.type && !allowedTypes.has(file.type.toLowerCase())) {
      throw new Error("نوع الملف غير مدعوم.");
    }
    if (file.size <= 0) {
      throw new Error("الملف فارغ.");
    }
    if (file.size > this.MAX_BACKUP_BYTES) {
      throw new Error("حجم الملف يتجاوز الحد المسموح (5 ميجابايت).");
    }

    const text = await file.text();
    let parsed;
    try {
      parsed = JSON.parse(text);
    } catch {
      throw new Error("تعذر قراءة الملف — تأكد أنه ملف JSON سليم.");
    }

    const result = this.restoreBackupObject(parsed);
    if (result.restoredCount === 0) {
      throw new Error("لم يتم العثور على بيانات تخص التطبيق داخل الملف.");
    }
    return result;
  }
};