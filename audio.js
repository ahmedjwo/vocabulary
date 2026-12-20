window.VocabAudio = {
  selectedVoiceURI: localStorage.getItem("vocab_voice_uri") || "",
  rate: parseFloat(localStorage.getItem("vocab_rate") || "1.0"),

  getEnglishVoices() {
    if (!("speechSynthesis" in window)) return [];
    return window.speechSynthesis
      .getVoices()
      .filter((v) => /^en(-|_)/i.test(v.lang));
  },

  setVoice(uri) {
    this.selectedVoiceURI = uri;
    localStorage.setItem("vocab_voice_uri", uri);
  },

  setRate(rate) {
    this.rate = rate;
    localStorage.setItem("vocab_rate", String(rate));
  },

  speak(text) {
    if (!("speechSynthesis" in window) || !text) return;
    window.speechSynthesis.cancel();
    const utter = new SpeechSynthesisUtterance(text);
    utter.rate = this.rate;
    const voices = this.getEnglishVoices();
    const chosen = voices.find((v) => v.voiceURI === this.selectedVoiceURI) || voices[0];
    if (chosen) {
      utter.voice = chosen;
      utter.lang = chosen.lang;
    } else {
      utter.lang = "en-US";
    }
    window.speechSynthesis.speak(utter);
  }
};
