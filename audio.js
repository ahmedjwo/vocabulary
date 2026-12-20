window.VocabAudio = {
  MIN_RATE: 0.5,
  MAX_RATE: 1.5,
  DEFAULT_RATE: 1.0,
  MIN_PITCH: 0.6,
  MAX_PITCH: 1.4,
  DEFAULT_PITCH: 1.0,

  readStorage(key, fallback) {
    try {
      const value = localStorage.getItem(key);
      return value === null ? fallback : value;
    } catch {
      return fallback;
    }
  },

  writeStorage(key, value) {
    try {
      localStorage.setItem(key, value);
    } catch {
      // ignore storage quota or privacy mode errors
    }
  },

  removeStorage(key) {
    try {
      localStorage.removeItem(key);
    } catch {
      // ignore storage errors
    }
  },

  clamp(value, min, max, fallback) {
    const num = Number.parseFloat(value);
    if (!Number.isFinite(num)) return fallback;
    return Math.min(max, Math.max(min, Math.round(num * 100) / 100));
  },

  init() {
    this.selectedVoiceURI = this.readStorage("vocab_voice_uri", "");
    this.rate = this.clamp(this.readStorage("vocab_rate", "1.0"), this.MIN_RATE, this.MAX_RATE, this.DEFAULT_RATE);
    this.pitch = this.clamp(this.readStorage("vocab_pitch", "1.0"), this.MIN_PITCH, this.MAX_PITCH, this.DEFAULT_PITCH);
  },

  getEnglishVoices() {
    if (!("speechSynthesis" in window)) return [];
    const voices = window.speechSynthesis
      .getVoices()
      .filter((v) => /^en(-|_)/i.test(v.lang));
    return voices.sort((a, b) => {
      const aUs = /^en(-|_)US$/i.test(a.lang) ? 0 : 1;
      const bUs = /^en(-|_)US$/i.test(b.lang) ? 0 : 1;
      if (aUs !== bUs) return aUs - bUs;
      return a.name.localeCompare(b.name);
    });
  },

  getPreferredVoice(voices) {
    const list = Array.isArray(voices) ? voices : this.getEnglishVoices();
    if (!list.length) return null;

    if (this.selectedVoiceURI) {
      const saved = list.find((v) => v.voiceURI === this.selectedVoiceURI);
      if (saved) return saved;
    }

    const usVoices = list.filter((v) => /^en(-|_)US$/i.test(v.lang));
    const femaleHint = /female|zira|aria|jenny|ava|emma|samantha|susan|michelle|allison|victoria|karen|moira|tessa|google us english/i;
    const preferredUsFemale = usVoices.find((v) => femaleHint.test(v.name));
    if (preferredUsFemale) return preferredUsFemale;
    if (usVoices.length) return usVoices[0];

    return list[0];
  },

  setVoice(uri) {
    this.selectedVoiceURI = typeof uri === "string" ? uri : "";
    this.writeStorage("vocab_voice_uri", this.selectedVoiceURI);
  },

  setRate(rate) {
    this.rate = this.clamp(rate, this.MIN_RATE, this.MAX_RATE, this.DEFAULT_RATE);
    this.writeStorage("vocab_rate", String(this.rate));
    return this.rate;
  },

  setPitch(pitch) {
    this.pitch = this.clamp(pitch, this.MIN_PITCH, this.MAX_PITCH, this.DEFAULT_PITCH);
    this.writeStorage("vocab_pitch", String(this.pitch));
    return this.pitch;
  },

  resetSettings() {
    this.selectedVoiceURI = "";
    this.rate = this.DEFAULT_RATE;
    this.pitch = this.DEFAULT_PITCH;
    this.removeStorage("vocab_voice_uri");
    this.writeStorage("vocab_rate", String(this.rate));
    this.writeStorage("vocab_pitch", String(this.pitch));
  },

  speak(text) {
    if (!("speechSynthesis" in window) || !text) return;
    window.speechSynthesis.cancel();
    const utter = new SpeechSynthesisUtterance(String(text));
    utter.rate = this.rate;
    utter.pitch = this.pitch;
    const chosen = this.getPreferredVoice(this.getEnglishVoices());
    if (chosen) {
      utter.voice = chosen;
      utter.lang = chosen.lang;
    } else {
      utter.lang = "en-US";
    }
    window.speechSynthesis.speak(utter);
  }
};

window.VocabAudio.init();