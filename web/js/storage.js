(function (global) {
  "use strict";

  const STORAGE_KEY = "hoctuvung_user_state_v1";
  const OTA_CACHE_KEY = "hoctuvung_ota_cache_v1";

  const DEFAULT_SETTINGS = {
    fontScale: 1.18,
    theme: "cream",
    slowRate: 0.7,
    filterUnlearned: false,
    lastWordKey: "",
    autoCheckOta: true,
    otaSourceUrl: ""
  };

  const FALLBACK_BASE_WORDS = [{"id": "base_001", "word": "good morning", "meaning": "chào buổi sáng", "note": "Lời chào thân thiện vào buổi sáng", "source": "base"}, {"id": "base_002", "word": "thank you", "meaning": "cảm ơn", "note": "Dùng hằng ngày để bày tỏ sự biết ơn", "source": "base"}, {"id": "base_003", "word": "excuse me", "meaning": "xin lỗi / cho tôi hỏi nhờ", "note": "Dùng khi muốn nhờ ai hoặc xin đi qua", "source": "base"}, {"id": "base_004", "word": "how are you", "meaning": "bạn có khỏe không", "note": "Câu hỏi thăm sức khỏe phổ biến", "source": "base"}, {"id": "base_005", "word": "take care", "meaning": "giữ gìn sức khỏe nhé", "note": "Nói khi tạm biệt người thân, bạn bè", "source": "base"}, {"id": "base_006", "word": "family", "meaning": "gia đình", "note": "Ví dụ: I love my family.", "source": "base"}, {"id": "base_007", "word": "health", "meaning": "sức khỏe", "note": "Good health is very important.", "source": "base"}, {"id": "base_008", "word": "medicine", "meaning": "thuốc uống", "note": "Take your medicine after meals.", "source": "base"}, {"id": "base_009", "word": "doctor", "meaning": "bác sĩ", "note": "See a doctor if you feel tired.", "source": "base"}, {"id": "base_010", "word": "hospital", "meaning": "bệnh viện", "note": "Where is the nearest hospital?", "source": "base"}, {"id": "base_011", "word": "breakfast", "meaning": "bữa sáng", "note": "Have breakfast at 7 AM.", "source": "base"}, {"id": "base_012", "word": "water", "meaning": "nước uống", "note": "Drink warm water every morning.", "source": "base"}, {"id": "base_013", "word": "vegetable", "meaning": "rau củ", "note": "Fresh vegetables are good for you.", "source": "base"}, {"id": "base_014", "word": "market", "meaning": "chợ", "note": "Go to the market in the morning.", "source": "base"}, {"id": "base_015", "word": "weather", "meaning": "thời tiết", "note": "The weather is nice today.", "source": "base"}, {"id": "base_016", "word": "sunny", "meaning": "có nắng", "note": "It is a sunny day.", "source": "base"}, {"id": "base_017", "word": "rainy", "meaning": "có mưa", "note": "Bring an umbrella on a rainy day.", "source": "base"}, {"id": "base_018", "word": "exercise", "meaning": "tập thể dục", "note": "Morning exercise keeps you strong.", "source": "base"}, {"id": "base_019", "word": "walk", "meaning": "đi bộ", "note": "Go for a walk in the park.", "source": "base"}, {"id": "base_020", "word": "sleep well", "meaning": "ngủ ngon", "note": "Chúc ai đó có giấc ngủ sâu", "source": "base"}, {"id": "base_021", "word": "slow down", "meaning": "chậm lại", "note": "Please slow down, I am learning.", "source": "base"}, {"id": "base_022", "word": "repeat please", "meaning": "xin vui lòng nhắc lại", "note": "Dùng khi nghe chưa rõ", "source": "base"}, {"id": "base_023", "word": "understand", "meaning": "hiểu", "note": "I understand now.", "source": "base"}, {"id": "base_024", "word": "remember", "meaning": "nhớ", "note": "I remember this word.", "source": "base"}, {"id": "base_025", "word": "happy", "meaning": "vui vẻ, hạnh phúc", "note": "Stay happy every day.", "source": "base"}, {"id": "base_026", "word": "peaceful", "meaning": "bình yên", "note": "A peaceful morning.", "source": "base"}, {"id": "base_027", "word": "neighbor", "meaning": "hàng xóm", "note": "Friendly neighbors.", "source": "base"}, {"id": "base_028", "word": "airport", "meaning": "sân bay", "note": "Go to the airport.", "source": "base"}, {"id": "base_029", "word": "how much", "meaning": "bao nhiêu tiền", "note": "How much is this?", "source": "base"}, {"id": "base_030", "word": "see you again", "meaning": "hẹn gặp lại", "note": "Lời chào tạm biệt thân mật", "source": "base"}];
  const FALLBACK_OTA_CONFIG = {"format": "hoctuvung_ota_settings", "settingsVersion": "1.1.0", "updatedAt": "2027-01-01", "otaBaseUrl": "", "defaults": {"fontScale": 1.18, "theme": "cream", "slowRate": 0.7, "autoCheckOta": true}, "fontScales": [{"label": "Nhỏ", "value": 0.85}, {"label": "Vừa", "value": 1.0}, {"label": "Lớn", "value": 1.18}, {"label": "Rất lớn", "value": 1.35}, {"label": "Cực lớn", "value": 1.55}], "themes": [{"id": "cream", "label": "Kem dịu mắt", "swatch": "#F5EFE0"}, {"id": "high-contrast", "label": "Trắng rõ nét", "swatch": "#FFFFFF"}, {"id": "soft-dark", "label": "Tối dịu mắt", "swatch": "#1E242B"}], "slowRates": [{"label": "0.6x (Rất chậm)", "value": 0.6}, {"label": "0.7x (Chuẩn)", "value": 0.7}, {"label": "0.8x (Vừa chậm)", "value": 0.8}], "contextLinks": {"playphrase": "https://www.playphrase.me/#/search?q={plus}&pos=1&language=en", "forvo": "https://forvo.com/search/{encoded}/", "youglish": "https://youglish.com/pronounce/{underscore}/english"}, "notice": ""};

  function normalizeKey(word) {
    return String(word || "").trim().toLowerCase().replace(/\s+/g, " ");
  }

  function cleanText(text) {
    return String(text || "").trim().replace(/\s+/g, " ");
  }

  function generateId(prefix) {
    return `${prefix}_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 7)}`;
  }

  function sanitizeWordList(rawList) {
    if (!Array.isArray(rawList)) return [];
    const seen = new Set();
    const out = [];
    for (let i = 0; i < rawList.length; i++) {
      const item = rawList[i];
      if (!item) continue;
      const word = cleanText(item.word || item.tu_vung);
      const meaning = cleanText(item.meaning || item.nghia);
      const note = String(item.note || item.ghi_chu || "").trim();
      const key = normalizeKey(word);
      if (!word || !meaning || !key || seen.has(key)) continue;
      seen.add(key);
      out.push({
        id: item.id || `base_${String(out.length + 1).padStart(4, "0")}`,
        word,
        meaning,
        note,
        source: "base"
      });
    }
    return out;
  }

  function sanitizeOtaConfig(rawCfg) {
    const base = JSON.parse(JSON.stringify(FALLBACK_OTA_CONFIG));
    if (!rawCfg || typeof rawCfg !== "object") return base;

    const merged = {
      ...base,
      settingsVersion: String(rawCfg.settingsVersion || base.settingsVersion),
      updatedAt: String(rawCfg.updatedAt || base.updatedAt),
      otaBaseUrl: typeof rawCfg.otaBaseUrl === "string" ? rawCfg.otaBaseUrl.trim() : base.otaBaseUrl,
      notice: typeof rawCfg.notice === "string" ? rawCfg.notice.trim() : "",
      defaults: {
        ...base.defaults,
        ...(rawCfg.defaults && typeof rawCfg.defaults === "object" ? rawCfg.defaults : {})
      },
      contextLinks: {
        ...base.contextLinks,
        ...(rawCfg.contextLinks && typeof rawCfg.contextLinks === "object" ? rawCfg.contextLinks : {})
      }
    };

    if (Array.isArray(rawCfg.fontScales) && rawCfg.fontScales.length >= 2) {
      const valid = rawCfg.fontScales
        .filter((x) => x && x.label && Number(x.value) >= 0.7 && Number(x.value) <= 2.2)
        .map((x) => ({ label: String(x.label), value: Number(x.value) }));
      if (valid.length >= 2) merged.fontScales = valid;
    }

    if (Array.isArray(rawCfg.themes) && rawCfg.themes.length >= 2) {
      const allowedIds = ["cream", "high-contrast", "soft-dark"];
      const valid = rawCfg.themes
        .filter((x) => x && allowedIds.includes(x.id) && x.label)
        .map((x) => ({ id: x.id, label: String(x.label), swatch: String(x.swatch || "#F5EFE0") }));
      if (valid.length >= 2) merged.themes = valid;
    }

    if (Array.isArray(rawCfg.slowRates) && rawCfg.slowRates.length >= 1) {
      const valid = rawCfg.slowRates
        .filter((x) => x && x.label && Number(x.value) >= 0.45 && Number(x.value) <= 1.0)
        .map((x) => ({ label: String(x.label), value: Number(x.value) }));
      if (valid.length >= 1) merged.slowRates = valid;
    }

    return merged;
  }

  function loadOtaCache() {
    try {
      const raw = localStorage.getItem(OTA_CACHE_KEY);
      if (!raw) return null;
      const parsed = JSON.parse(raw);
      return parsed && typeof parsed === "object" ? parsed : null;
    } catch (_) {
      return null;
    }
  }

  function saveOtaCache(cacheObj) {
    localStorage.setItem(OTA_CACHE_KEY, JSON.stringify(cacheObj));
  }

  function clearOtaCache() {
    localStorage.removeItem(OTA_CACHE_KEY);
  }

  function loadUserState() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) {
        return {
          addedWords: [],
          editedBaseWords: {},
          deletedBaseIds: [],
          learnedMap: {},
          settings: { ...DEFAULT_SETTINGS }
        };
      }
      const parsed = JSON.parse(raw);
      return {
        addedWords: Array.isArray(parsed.addedWords) ? parsed.addedWords : [],
        editedBaseWords: parsed.editedBaseWords && typeof parsed.editedBaseWords === "object" ? parsed.editedBaseWords : {},
        deletedBaseIds: Array.isArray(parsed.deletedBaseIds) ? parsed.deletedBaseIds : [],
        learnedMap: parsed.learnedMap && typeof parsed.learnedMap === "object" ? parsed.learnedMap : {},
        settings: { ...DEFAULT_SETTINGS, ...(parsed.settings || {}) }
      };
    } catch (err) {
      console.error("Lỗi đọc dữ liệu cục bộ:", err);
      return {
        addedWords: [],
        editedBaseWords: {},
        deletedBaseIds: [],
        learnedMap: {},
        settings: { ...DEFAULT_SETTINGS }
      };
    }
  }

  function saveUserState(state) {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  }

  async function loadBundledBaseWords() {
    try {
      const res = await fetch("./data/base-words.json", { cache: "no-store" });
      if (!res.ok) throw new Error("HTTP " + res.status);
      const data = await res.json();
      const list = Array.isArray(data) ? data : (Array.isArray(data.words) ? data.words : []);
      const clean = sanitizeWordList(list);
      if (clean.length) return clean;
    } catch (_) {}
    return sanitizeWordList(FALLBACK_BASE_WORDS);
  }

  async function loadBundledOtaConfig() {
    try {
      const res = await fetch("./data/ota-config.json", { cache: "no-store" });
      if (!res.ok) throw new Error("HTTP " + res.status);
      const data = await res.json();
      return sanitizeOtaConfig(data);
    } catch (_) {
      return sanitizeOtaConfig(FALLBACK_OTA_CONFIG);
    }
  }

  // Priority: OTA cached base words (instant offline) -> bundled base-words.json -> fallback
  async function loadBaseWords() {
    const ota = loadOtaCache();
    if (ota && Array.isArray(ota.baseWords) && ota.baseWords.length > 0) {
      return sanitizeWordList(ota.baseWords);
    }
    return loadBundledBaseWords();
  }

  async function loadEffectiveOtaConfig() {
    const bundled = await loadBundledOtaConfig();
    const ota = loadOtaCache();
    if (ota && ota.settingsConfig) {
      const cachedCfg = sanitizeOtaConfig(ota.settingsConfig);
      // Keep bundled otaBaseUrl if cached one is empty
      if (!cachedCfg.otaBaseUrl && bundled.otaBaseUrl) {
        cachedCfg.otaBaseUrl = bundled.otaBaseUrl;
      }
      return { config: cachedCfg, bundledConfig: bundled };
    }
    return { config: bundled, bundledConfig: bundled };
  }

  function buildActiveWords(baseWords, userState) {
    const deletedSet = new Set(userState.deletedBaseIds || []);
    const active = [];
    const seenKeys = new Set();

    for (const bw of baseWords) {
      if (deletedSet.has(bw.id)) continue;
      const edit = userState.editedBaseWords[bw.id];
      const word = cleanText(edit ? edit.word : bw.word);
      const meaning = cleanText(edit ? edit.meaning : bw.meaning);
      const note = String(edit ? edit.note : (bw.note || "")).trim();
      const key = normalizeKey(word);
      if (!key || seenKeys.has(key)) continue;
      seenKeys.add(key);
      active.push({
        id: bw.id,
        word,
        meaning,
        note,
        key,
        source: "base",
        edited: Boolean(edit),
        learned: Boolean(userState.learnedMap[key])
      });
    }

    for (const aw of userState.addedWords) {
      const word = cleanText(aw.word);
      const meaning = cleanText(aw.meaning);
      const note = String(aw.note || "").trim();
      const key = normalizeKey(word);
      if (!key || seenKeys.has(key)) continue;
      seenKeys.add(key);
      active.push({
        id: aw.id || generateId("added"),
        word,
        meaning,
        note,
        key,
        source: "added",
        createdAt: aw.createdAt || null,
        learned: Boolean(userState.learnedMap[key])
      });
    }

    return active;
  }

  function findDuplicate(activeWords, candidateWord, excludeId = null) {
    const targetKey = normalizeKey(candidateWord);
    if (!targetKey) return null;
    return activeWords.find((item) => item.key === targetKey && item.id !== excludeId) || null;
  }

  function parseCsvLine(line, delimiter = ",") {
    const out = [];
    let current = "";
    let inQuotes = false;
    for (let i = 0; i < line.length; i++) {
      const ch = line[i];
      if (ch === '"') {
        if (inQuotes && line[i + 1] === '"') {
          current += '"';
          i++;
        } else {
          inQuotes = !inQuotes;
        }
      } else if (ch === delimiter && !inQuotes) {
        out.push(current.trim());
        current = "";
      } else {
        current += ch;
      }
    }
    out.push(current.trim());
    return out;
  }

  function parseBulkText(rawText) {
    const cleaned = String(rawText || "").replace(/^\uFEFF/, "").trim();
    if (!cleaned) return { kind: "empty", entries: [] };

    if (cleaned.startsWith("{") || cleaned.startsWith("[")) {
      try {
        const parsed = JSON.parse(cleaned);
        if (parsed && parsed.format === "hoctuvung_backup") {
          return { kind: "backup", data: parsed };
        }
        const arr = Array.isArray(parsed) ? parsed : (Array.isArray(parsed.words) ? parsed.words : []);
        const entries = arr
          .filter((x) => x && cleanText(x.word || x.tu_vung) && cleanText(x.meaning || x.nghia))
          .map((x) => ({
            word: cleanText(x.word || x.tu_vung),
            meaning: cleanText(x.meaning || x.nghia),
            note: String(x.note || x.ghi_chu || "").trim()
          }));
        return { kind: "words", entries };
      } catch (_) {}
    }

    const lines = cleaned.split(/\r?\n/).map((l) => l.trim()).filter((l) => l && !l.startsWith("#"));
    const entries = [];
    for (let idx = 0; idx < lines.length; idx++) {
      const line = lines[idx];
      let cols;
      if (line.includes("\t")) {
        cols = line.split("\t").map((c) => c.trim());
      } else if (line.includes("|")) {
        cols = line.split("|").map((c) => c.trim());
      } else if (line.includes(";")) {
        cols = parseCsvLine(line, ";");
      } else {
        cols = parseCsvLine(line, ",");
      }

      if (cols.length < 2) continue;
      const w = cleanText(cols[0]);
      const m = cleanText(cols[1]);
      const n = String(cols[2] || "").trim();

      const wLow = w.toLowerCase();
      if (idx === 0 && ["word", "tu_vung", "từ vựng", "tu", "english", "từ tiếng anh"].includes(wLow)) {
        continue;
      }
      if (w && m) {
        entries.push({ word: w, meaning: m, note: n });
      }
    }

    return { kind: "words", entries };
  }

  function toCsvString(words) {
    const escapeCell = (val) => {
      const s = String(val || "");
      if (/[",\r\n]/.test(s)) return '"' + s.replace(/"/g, '""') + '"';
      return s;
    };
    const header = "tu_vung,nghia,ghi_chu";
    const rows = words.map((w) => [escapeCell(w.word), escapeCell(w.meaning), escapeCell(w.note || "")].join(","));
    return "\uFEFF" + [header, ...rows].join("\r\n") + "\r\n";
  }

  function formatDateStamp() {
    const d = new Date();
    const y = d.getFullYear();
    const m = String(d.getMonth() + 1).padStart(2, "0");
    const day = String(d.getDate()).padStart(2, "0");
    return `${y}${m}${day}`;
  }

  function downloadTextFile(filename, content, mime = "application/json;charset=utf-8") {
    const blob = new Blob([content], { type: mime });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    setTimeout(() => {
      document.body.removeChild(a);
      URL.revokeObjectURL(url);
    }, 150);
  }

  global.HocTuVungStorage = {
    DEFAULT_SETTINGS,
    FALLBACK_OTA_CONFIG,
    normalizeKey,
    cleanText,
    generateId,
    sanitizeWordList,
    sanitizeOtaConfig,
    loadOtaCache,
    saveOtaCache,
    clearOtaCache,
    loadUserState,
    saveUserState,
    loadBundledBaseWords,
    loadBundledOtaConfig,
    loadBaseWords,
    loadEffectiveOtaConfig,
    buildActiveWords,
    findDuplicate,
    parseBulkText,
    toCsvString,
    formatDateStamp,
    downloadTextFile
  };
})(window);
