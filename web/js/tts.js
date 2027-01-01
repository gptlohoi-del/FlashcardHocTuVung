(function (global) {
  "use strict";

  let cachedVoice = null;
  let speakingNow = false;

  function getCapacitorTTS() {
    if (
      global.Capacitor &&
      global.Capacitor.Plugins &&
      global.Capacitor.Plugins.TextToSpeech
    ) {
      return global.Capacitor.Plugins.TextToSpeech;
    }
    return null;
  }

  function pickEnglishVoice() {
    if (!("speechSynthesis" in global)) return null;
    const voices = global.speechSynthesis.getVoices() || [];
    if (!voices.length) return null;

    const preferred = [
      (v) => /^en[-_]US$/i.test(v.lang) && /google|samantha|natural|enhanced/i.test(v.name),
      (v) => /^en[-_]US$/i.test(v.lang),
      (v) => /^en[-_]GB$/i.test(v.lang),
      (v) => /^en/i.test(v.lang)
    ];
    for (const test of preferred) {
      const found = voices.find(test);
      if (found) return found;
    }
    return voices[0] || null;
  }

  if ("speechSynthesis" in global) {
    cachedVoice = pickEnglishVoice();
    global.speechSynthesis.onvoiceschanged = () => {
      cachedVoice = pickEnglishVoice();
    };
  }

  function getEngineLabel() {
    if (getCapacitorTTS()) return "Giọng đọc trực tiếp Android (TTS gốc)";
    if ("speechSynthesis" in global) return "Giọng đọc trực tiếp trên trình duyệt (Web TTS)";
    return "Thiết bị chưa bật giọng đọc (TTS)";
  }

  async function stop() {
    speakingNow = false;
    const nativeTTS = getCapacitorTTS();
    if (nativeTTS) {
      try {
        await nativeTTS.stop();
      } catch (_) {}
    }
    if ("speechSynthesis" in global) {
      try {
        global.speechSynthesis.cancel();
      } catch (_) {}
    }
  }

  async function speak(text, rate = 1.0, callbacks = {}) {
    const cleanText = String(text || "").trim();
    if (!cleanText) return;

    await stop();
    const safeRate = Math.max(0.5, Math.min(1.5, Number(rate) || 1.0));
    const nativeTTS = getCapacitorTTS();

    if (nativeTTS) {
      try {
        speakingNow = true;
        if (callbacks.onStart) callbacks.onStart();
        await nativeTTS.speak({
          text: cleanText,
          lang: "en-US",
          rate: safeRate,
          pitch: 1.0,
          volume: 1.0,
          category: "ambient"
        });
        speakingNow = false;
        if (callbacks.onEnd) callbacks.onEnd();
        return;
      } catch (err) {
        speakingNow = false;
        // Fallback to Web Speech API if native plugin throws
        console.warn("Capacitor TTS fallback:", err);
      }
    }

    if (!("speechSynthesis" in global)) {
      if (callbacks.onError) {
        callbacks.onError("Thiết bị này chưa hỗ trợ đọc trực tiếp (TTS). Bạn có thể dùng 3 nút nghe thực tế ở mặt sau thẻ.");
      }
      return;
    }

    try {
      const utter = new SpeechSynthesisUtterance(cleanText);
      utter.lang = "en-US";
      utter.rate = safeRate;
      utter.pitch = 1.0;
      const voice = cachedVoice || pickEnglishVoice();
      if (voice) utter.voice = voice;

      utter.onstart = () => {
        speakingNow = true;
        if (callbacks.onStart) callbacks.onStart();
      };
      utter.onend = () => {
        speakingNow = false;
        if (callbacks.onEnd) callbacks.onEnd();
      };
      utter.onerror = () => {
        speakingNow = false;
        if (callbacks.onError) {
          callbacks.onError("Không đọc được bằng giọng trên máy. Hãy kiểm tra âm lượng hoặc cài gói giọng tiếng Anh (Google TTS).");
        }
      };
      global.speechSynthesis.speak(utter);
    } catch (e) {
      speakingNow = false;
      if (callbacks.onError) {
        callbacks.onError("Lỗi phát âm thanh TTS trên thiết bị.");
      }
    }
  }

  global.HocTuVungTTS = {
    speak,
    stop,
    getEngineLabel,
    isSpeaking: () => speakingNow
  };
})(window);
