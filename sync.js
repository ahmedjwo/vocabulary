window.VocabSync = {
  client: null,

  init() {
    if (window.supabase && window.SUPABASE_URL && window.SUPABASE_ANON_KEY) {
      this.client = window.supabase.createClient(window.SUPABASE_URL, window.SUPABASE_ANON_KEY);
    }
  },

  // تحويل اسم المستخدم لإيميل داخلي آمن ليعمل مع Supabase Auth بدون إيميل حقيقي
  usernameToEmail(username) {
    return `${username.trim().toLowerCase().replace(/[^a-z0-9._-]/g, "")}@users.vocabulary.local`;
  },

  async signUpUsername(username, password) {
    if (!this.client) throw new Error("Supabase غير مهيأ");
    const email = this.usernameToEmail(username);
    return await this.client.auth.signUp({ email, password });
  },

  async signInUsername(username, password) {
    if (!this.client) throw new Error("Supabase غير مهيأ");
    const email = this.usernameToEmail(username);
    return await this.client.auth.signInWithPassword({ email, password });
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
    return await this.client.auth.signInWithOtp({
      email: email.trim(),
      options: { emailRedirectTo: window.location.origin + window.location.pathname }
    });
  },

  async signOut() {
    if (this.client) await this.client.auth.signOut();
    localStorage.removeItem("vocab_sync_code");
  },

  // فحص هل رمز المزامنة مستخدم مسبقاً أم متاح
  async checkSyncCodeExists(code) {
    if (!this.client) return false;
    const { data, error } = await this.client.rpc("check_sync_code_exists", { p_code: code });
    if (error) throw error;
    return !!data;
  },

  async saveBySyncCode(code, payload) {
    if (!this.client) return null;
    const { data, error } = await this.client.rpc("sync_code_upsert", { p_code: code, p_data: payload });
    if (error) throw error;
    localStorage.setItem("vocab_sync_code", code.trim().toLowerCase());
    return data;
  },

  async loadBySyncCode(code) {
    if (!this.client) return null;
    const { data, error } = await this.client.rpc("sync_code_get", { p_code: code });
    if (error) throw error;
    if (data) localStorage.setItem("vocab_sync_code", code.trim().toLowerCase());
    return data;
  },

  exportJSON(payload) {
    const blob = new Blob([JSON.stringify(payload, null, 2)], { type: "application/json" });
    const a = document.createElement("a");
    a.href = URL.createObjectURL(blob);
    a.download = "vocabulary-backup.json";
    a.click();
    URL.revokeObjectURL(a.href);
  }
};
