(function () {
  "use strict";

  const STORAGE_KEY = "vocab_audio_settings_v2";
  const DEFAULTS = {
    accent: "ALL",
    voiceURI: "",
    rate: 1.0,
    pitch: 1.0,
    volume: 1.0,
    interval: 2.0,
    repeat: 1,
    seq: "word",
    autoplay: true
  };

  let settings = loadSettings();
  let voices = [];
  let queue = [];
  let currentIndex = 0;
  let playing = false;
  let paused = false;
  let timerId = null;
  let sleepEndAt = 0;
  let sleepTickId = null;
  let listeners = [];

  function loadSettings() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) return Object.assign({}, DEFAULTS);
      const parsed = JSON.parse(raw);
      return Object.assign({}, DEFAULTS, parsed && typeof parsed === "object" ? parsed : {});
    } catch (_) {
      return Object.assign({}, DEFAULTS);
    }
  }

  function saveSettings() {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(settings));
    } catch (_) {}
    emit();
  }

  function emit() {
    const state = getState();
    listeners.forEach((fn) => {
      try { fn(state); } catch (_) {}
    });
  }

  function refreshVoices() {
    if (!("speechSynthesis" in window)) return [];
    const all = window.speechSynthesis.getVoices() || [];
    voices = all.filter((v) => v && v.lang && v.lang.toLowerCase().startsWith("en"));
    return voices;
  }

  if ("speechSynthesis" in window) {
    refreshVoices();
    window.speechSynthesis.onvoiceschanged = () => {
      refreshVoices();
      emit();
    };
  }

  function getFilteredVoices(accent) {
    const a = (accent || settings.accent || "ALL").toUpperCase();
    const list = voices.length ? voices : refreshVoices();
    if (a === "US") return list.filter((v) => v.lang.toLowerCase().includes("us"));
    if (a === "UK") return list.filter((v) => v.lang.toLowerCase().includes("gb"));
    return list;
  }

  function pickVoice() {
    const list = voices.length ? voices : refreshVoices();
    if (settings.voiceURI) {
      const found = list.find((v) => v.voiceURI === settings.voiceURI);
      if (found) return found;
    }
    const filtered = getFilteredVoices(settings.accent);
    return filtered[0] || list[0] || null;
  }

  function stopSpeech() {
    if ("speechSynthesis" in window) {
      try { window.speechSynthesis.cancel(); } catch (_) {}
    }
  }

  function speakText(text, overrideRate, onDone) {
    if (!text || !("speechSynthesis" in window)) {
      if (typeof onDone === "function") onDone();
      return;
    }
    stopSpeech();
    const u = new SpeechSynthesisUtterance(String(text));
    const v = pickVoice();
    if (v) {
      u.voice = v;
      u.lang = v.lang;
    } else {
      u.lang = settings.accent === "UK" ? "en-GB" : "en-US";
    }
    u.rate = Math.min(2, Math.max(0.4, Number(overrideRate != null ? overrideRate : settings.rate) || 1));
    u.pitch = Math.min(1.6, Math.max(0.5, Number(settings.pitch) || 1));
    u.volume = Math.min(1, Math.max(0.05, Number(settings.volume) || 1));
    u.onend = () => { if (typeof onDone === "function") onDone(); };
    u.onerror = () => { if (typeof onDone === "function") onDone(); };
    try {
      window.speechSynthesis.speak(u);
    } catch (_) {
      if (typeof onDone === "function") onDone();
    }
  }

  function speakWord(word, opts) {
    if (!word) return;
    const o = opts || {};
    const text = o.example ? (word.example || word.en) : (word.en || "");
    const rate = o.slow ? 0.6 : settings.rate;
    speakText(text, rate, o.onDone);
  }

  function clearTimers() {
    if (timerId) {
      clearTimeout(timerId);
      timerId = null;
    }
  }

  function setSleepMinutes(mins) {
    if (sleepTickId) {
      clearInterval(sleepTickId);
      sleepTickId = null;
    }
    const m = Number(mins) || 0;
    if (m <= 0) {
      sleepEndAt = 0;
      emit();
      return;
    }
    sleepEndAt = Date.now() + m * 60 * 1000;
    sleepTickId = setInterval(() => {
      if (sleepEndAt && Date.now() >= sleepEndAt) {
        stopQueue();
        sleepEndAt = 0;
        clearInterval(sleepTickId);
        sleepTickId = null;
      }
      emit();
    }, 1000);
    emit();
  }

  function runCurrentItem() {
    if (!playing || paused || !queue.length) return;
    if (currentIndex >= queue.length) {
      currentIndex = 0;
    }
    const item = queue[currentIndex];
    emit();

    const reps = Math.max(1, Math.min(3, Number(settings.repeat) || 1));
    let count = 0;

    function nextRep() {
      if (!playing || paused) return;
      if (count < reps) {
        count += 1;
        speakText(item.en || "", settings.rate, () => {
          if (!playing || paused) return;
          if (count < reps) {
            timerId = setTimeout(nextRep, 450);
          } else if (settings.seq === "word-example" && item.example) {
            timerId = setTimeout(() => {
              if (!playing || paused) return;
              speakText(item.example, settings.rate, () => {
                scheduleNext();
              });
            }, 650);
          } else {
            scheduleNext();
          }
        });
      } else {
        scheduleNext();
      }
    }

    function scheduleNext() {
      if (!playing || paused) return;
      const waitMs = Math.max(800, (Number(settings.interval) || 2) * 1000);
      timerId = setTimeout(() => {
        if (!playing || paused) return;
        currentIndex = (currentIndex + 1) % queue.length;
        runCurrentItem();
      }, waitMs);
    }

    nextRep();
  }

  function startQueue(items, startIdx) {
    if (!Array.isArray(items) || !items.length) return;
    queue = items.slice();
    currentIndex = Math.max(0, Math.min(queue.length - 1, Number(startIdx) || 0));
    playing = true;
    paused = false;
    clearTimers();
    runCurrentItem();
  }

  function togglePause() {
    if (!playing) {
      if (queue.length) {
        playing = true;
        paused = false;
        runCurrentItem();
      }
      return;
    }
    paused = !paused;
    clearTimers();
    if (paused) {
      stopSpeech();
    } else {
      runCurrentItem();
    }
    emit();
  }

  function stopQueue() {
    playing = false;
    paused = false;
    clearTimers();
    stopSpeech();
    emit();
  }

  function step(delta) {
    if (!queue.length) return;
    clearTimers();
    stopSpeech();
    currentIndex = (currentIndex + delta + queue.length) % queue.length;
    if (playing && !paused) {
      runCurrentItem();
    } else {
      emit();
    }
  }

  function updateSettings(patch) {
    settings = Object.assign({}, settings, patch || {});
    saveSettings();
  }

  function resetSettings() {
    settings = Object.assign({}, DEFAULTS);
    saveSettings();
  }

  function getState() {
    return {
      settings: Object.assign({}, settings),
      playing: playing,
      paused: paused,
      queueLength: queue.length,
      currentIndex: currentIndex,
      currentItem: queue[currentIndex] || null,
      sleepLeftSec: sleepEndAt ? Math.max(0, Math.ceil((sleepEndAt - Date.now()) / 1000)) : 0
    };
  }

  function onChange(fn) {
    if (typeof fn === "function") listeners.push(fn);
  }

  window.VocabAudio = {
    refreshVoices,
    getFilteredVoices,
    speakText,
    speakWord,
    startQueue,
    togglePause,
    stopQueue,
    next: () => step(1),
    prev: () => step(-1),
    setSleepMinutes,
    updateSettings,
    resetSettings,
    getSettings: () => Object.assign({}, settings),
    getState,
    onChange
  };
})();
