(function () {
  "use strict";

  const SESSION_START_KEY = "vocab_session_started_at";
  const GUEST_KEY = "vocab_guest_mode";
  const SYNC_CODE_KEY = "vocab_sync_code";
  const LOG_KEY = "vocab_activity_log_v1";
  const SESSION_MAX_MS = 60 * 60 * 1000;
  const SESSION_WARN_MS = 5 * 60 * 1000;
  const MAX_LOG = 60;

  let client = null;

  function initClient() {
    if (client) return client;
    try {
      const cfg = window.SUPABASE_CONFIG || {};
      const url = String(cfg.url || window.SUPABASE_URL || "").trim();
      const key = String(cfg.anonKey || window.SUPABASE_ANON_KEY || "").trim();
      if (window.supabase && typeof window.supabase.createClient === "function" && url && key) {
        client = window.supabase.createClient(url, key, {
          auth: { persistSession: true, autoRefreshToken: true, detectSessionInUrl: true }
        });
      }
    } catch (_) {
      client = null;
    }
    return client;
  }

  const lastActionByKey = {};

  function rateLimitOk(cooldownMs, actionKey) {
    const k = actionKey || "default";
    const now = Date.now();
    if (now - (lastActionByKey[k] || 0) < (cooldownMs || 800)) return false;
    lastActionByKey[k] = now;
    return true;
  }

  function redirectUrl() {
    try {
      if (window.location && window.location.origin && window.location.origin !== "null") {
        return window.location.origin + window.location.pathname;
      }
    } catch (_) {}
    return "";
  }

  function toEmail(identity) {
    const s = String(identity || "").trim();
    if (!s) return "";
    if (s.includes("@")) return s.toLowerCase();
    const local = s.toLowerCase().replace(/[^a-z0-9._-]/g, "");
    return local ? local + "@vocab.app" : "";
  }

  // Unified shape for LOG_KEY: { events: [...], daily: { "YYYY-MM-DD": number } }
  // Migrates legacy Array (events only) and legacy flat date map (daily only).
  const DATE_RE = /^\d{4}-\d{2}-\d{2}$/;

  function normalizeActivityStore(parsed) {
    const out = { events: [], daily: {} };
    if (!parsed || typeof parsed !== "object") return out;
    function mergeDay(k, v) {
      const n = Number(v);
      if (DATE_RE.test(k) && isFinite(n) && n > 0) out.daily[k] = Math.max(out.daily[k] || 0, n);
    }
    if (Array.isArray(parsed)) {
      out.events = parsed.filter((item) => item && typeof item === "object");
      return out;
    }
    if (Array.isArray(parsed.events)) {
      out.events = parsed.events.filter((item) => item && typeof item === "object");
    }
    if (parsed.daily && typeof parsed.daily === "object" && !Array.isArray(parsed.daily)) {
      Object.keys(parsed.daily).forEach((k) => mergeDay(k, parsed.daily[k]));
    }
    Object.keys(parsed).forEach((k) => mergeDay(k, parsed[k]));
    return out;
  }

  function readActivityStore() {
    try {
      const raw = localStorage.getItem(LOG_KEY);
      return normalizeActivityStore(raw ? JSON.parse(raw) : null);
    } catch (_) {
      return { events: [], daily: {} };
    }
  }

  function writeActivityStore(store) {
    try {
      localStorage.setItem(LOG_KEY, JSON.stringify({ events: store.events, daily: store.daily }));
    } catch (_) {}
  }

  function logActivity(action, detail) {
    try {
      const store = readActivityStore();
      store.events.unshift({
        time: new Date().toISOString(),
        action: String(action || "event"),
        detail: String(detail || "")
      });
      store.events = store.events.slice(0, MAX_LOG);
      writeActivityStore(store);
    } catch (_) {}
  }

  function getActivityLog() {
    return readActivityStore().events;
  }

  function clearActivityLog() {
    try {
      const store = readActivityStore();
      if (Object.keys(store.daily).length > 0) {
        writeActivityStore({ events: [], daily: store.daily });
      } else {
        localStorage.removeItem(LOG_KEY);
      }
    } catch (_) {}
  }

  function markSessionStart() {
    try { localStorage.setItem(SESSION_START_KEY, String(Date.now())); } catch (_) {}
  }

  function clearSessionStart() {
    try { localStorage.removeItem(SESSION_START_KEY); } catch (_) {}
  }

  function getSessionInfo() {
    let start = 0;
    try { start = Number(localStorage.getItem(SESSION_START_KEY) || "0"); } catch (_) {}
    if (!start) return { active: false, expired: false, warning: false, remainingMs: 0 };
    const elapsed = Date.now() - start;
    const remainingMs = Math.max(0, SESSION_MAX_MS - elapsed);
    return {
      active: remainingMs > 0,
      expired: elapsed >= SESSION_MAX_MS,
      warning: remainingMs > 0 && remainingMs <= SESSION_WARN_MS,
      remainingMs: remainingMs
    };
  }

  function extendSession() {
    markSessionStart();
    logActivity("session_extend", "Session extended by 1 hour");
  }

  function setGuestMode(flag) {
    try {
      if (flag) {
        localStorage.setItem(GUEST_KEY, "1");
        markSessionStart();
        logActivity("guest_enter", "Offline guest mode started");
      } else {
        localStorage.removeItem(GUEST_KEY);
      }
    } catch (_) {}
  }

  function isGuestMode() {
    try { return localStorage.getItem(GUEST_KEY) === "1"; } catch (_) { return false; }
  }

  async function getSession() {
    const sb = initClient();
    if (!sb) return null;
    try {
      const { data } = await sb.auth.getSession();
      return data && data.session ? data.session : null;
    } catch (_) {
      return null;
    }
  }

  async function signIn(identity, password) {
    if (!rateLimitOk(900, "sign_in")) return { error: "يرجى الانتظار لحظة قبل المحاولة مجدداً." };
    const sb = initClient();
    if (!sb) return { error: "تعذر الاتصال بخدمة الحسابات. يمكنك المتابعة كضيف أوفلاين." };
    const email = toEmail(identity);
    if (!email || !password) return { error: "أدخل اسم المستخدم (حروف إنجليزية وأرقام) أو الإيميل، وكلمة المرور." };
    try {
      const { data, error } = await sb.auth.signInWithPassword({ email, password });
      if (error) return { error: error.message };
      setGuestMode(false);
      markSessionStart();
      logActivity("sign_in", email);
      return { user: data.user, session: data.session };
    } catch (e) {
      return { error: (e && e.message) || "فشل تسجيل الدخول." };
    }
  }

  async function signUp(identity, password) {
    if (!rateLimitOk(1200, "sign_up")) return { error: "يرجى الانتظار لحظة قبل المحاولة مجدداً." };
    const sb = initClient();
    if (!sb) return { error: "تعذر الاتصال بخدمة الحسابات." };
    const email = toEmail(identity);
    if (!email || !password || String(password).length < 6) {
      return { error: "أدخل اسم مستخدم/إيميل وكلمة مرور (6 أحرف على الأقل)." };
    }
    try {
      const { data, error } = await sb.auth.signUp({ email, password });
      if (error) return { error: error.message };
      setGuestMode(false);
      markSessionStart();
      logActivity("sign_up", email);
      return { user: data.user, session: data.session };
    } catch (e) {
      return { error: (e && e.message) || "فشل إنشاء الحساب." };
    }
  }

  async function signInWithGoogle() {
    if (!rateLimitOk(1000, "oauth_google")) return { error: "يرجى الانتظار لحظة." };
    const sb = initClient();
    if (!sb) return { error: "تعذر الاتصال بخدمة الحسابات." };
    try {
      markSessionStart();
      const redirect = redirectUrl();
      const { error } = await sb.auth.signInWithOAuth({
        provider: "google",
        options: redirect ? { redirectTo: redirect } : {}
      });
      if (error) return { error: error.message };
      logActivity("oauth_google", "Redirect started");
      return { ok: true };
    } catch (e) {
      return { error: (e && e.message) || "فشل الدخول عبر Google." };
    }
  }

  async function sendMagicLink(email) {
    if (!rateLimitOk(2500, "magic_link")) return { error: "يرجى الانتظار قبل إعادة الإرسال." };
    const sb = initClient();
    if (!sb) return { error: "تعذر الاتصال بخدمة الحسابات." };
    const e = String(email || "").trim().toLowerCase();
    if (!e || !e.includes("@")) return { error: "أدخل بريداً إلكترونياً صحيحاً." };
    try {
      const redirect = redirectUrl();
      const { error } = await sb.auth.signInWithOtp({
        email: e,
        options: redirect ? { emailRedirectTo: redirect } : {}
      });
      if (error) return { error: error.message };
      logActivity("magic_link", e);
      return { ok: true };
    } catch (err) {
      return { error: (err && err.message) || "تعذر إرسال الرابط." };
    }
  }

  async function signOut(reason) {
    const sb = initClient();
    try {
      if (sb) await sb.auth.signOut();
    } catch (_) {}
    setGuestMode(false);
    clearSessionStart();
    logActivity("sign_out", reason || "manual");
  }

  function sanitizeObject(obj) {
    if (!obj || typeof obj !== "object") return {};
    const out = {};
    Object.keys(obj).forEach((k) => {
      if (k === "__proto__" || k === "constructor" || k === "prototype") return;
      const v = obj[k];
      if (v && typeof v === "object" && !Array.isArray(v)) {
        out[k] = sanitizeObject(v);
      } else {
        out[k] = v;
      }
    });
    return out;
  }

  async function checkSyncCode(code) {
    const c = String(code || "").trim();
    if (!c) return { error: "أدخل رمز المزامنة." };
    const sb = initClient();
    if (!sb) return { error: "Supabase غير متصل حالياً." };
    try {
      const { data, error } = await sb.from("sync_codes").select("code, updated_at").eq("code", c).maybeSingle();
      if (error) return { error: error.message };
      return data ? { exists: true, updatedAt: data.updated_at } : { exists: false };
    } catch (e) {
      return { error: (e && e.message) || "فشل فحص الرمز." };
    }
  }

  async function saveSyncCode(code, stateObj) {
    const c = String(code || "").trim();
    if (!c) return { error: "أدخل رمز المزامنة." };
    const sb = initClient();
    if (!sb) return { error: "Supabase غير متصل حالياً." };
    try {
      const payload = { code: c, data: sanitizeObject(stateObj), updated_at: new Date().toISOString() };
      const { error } = await sb.from("sync_codes").upsert(payload, { onConflict: "code" });
      if (error) return { error: error.message };
      try { localStorage.setItem(SYNC_CODE_KEY, c); } catch (_) {}
      logActivity("sync_code_save", c);
      return { ok: true };
    } catch (e) {
      return { error: (e && e.message) || "فشل حفظ رمز المزامنة." };
    }
  }

  async function loadSyncCode(code) {
    const c = String(code || "").trim();
    if (!c) return { error: "أدخل رمز المزامنة." };
    const sb = initClient();
    if (!sb) return { error: "Supabase غير متصل حالياً." };
    try {
      const { data, error } = await sb.from("sync_codes").select("data").eq("code", c).maybeSingle();
      if (error) return { error: error.message };
      if (!data || !data.data) return { error: "لا توجد بيانات محفوظة لهذا الرمز." };
      try { localStorage.setItem(SYNC_CODE_KEY, c); } catch (_) {}
      logActivity("sync_code_load", c);
      return { data: sanitizeObject(data.data) };
    } catch (e) {
      return { error: (e && e.message) || "فشل تحميل البيانات." };
    }
  }

  window.VocabSync = {
    initClient,
    getSession,
    getSessionInfo,
    markSessionStart,
    extendSession,
    setGuestMode,
    isGuestMode,
    signIn,
    signUp,
    signInWithGoogle,
    sendMagicLink,
    signOut,
    checkSyncCode,
    saveSyncCode,
    loadSyncCode,
    sanitizeObject,
    logActivity,
    getActivityLog,
    clearActivityLog,
    getSavedSyncCode: () => { try { return localStorage.getItem(SYNC_CODE_KEY) || ""; } catch (_) { return ""; } }
  };
})();
