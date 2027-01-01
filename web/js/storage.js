(function (global) {
  "use strict";

  const STORAGE_KEY = "hoctuvung_user_state_v1";

  const DEFAULT_SETTINGS = {
    fontScale: 1.18,       // Mặc định cỡ Lớn cho người cao tuổi
    theme: "cream",        // cream | high-contrast | soft-dark
    slowRate: 0.7,         // Đọc chậm ~0.7x
    filterUnlearned: false,
    lastWordKey: ""
  };

  const FALLBACK_BASE_WORDS = [{"id": "base_001", "word": "good morning", "meaning": "chào buổi sáng", "note": "Lời chào thân thiện vào buổi sáng", "source": "base"}, {"id": "base_002", "word": "thank you", "meaning": "cảm ơn", "note": "Dùng hằng ngày để bày tỏ sự biết ơn", "source": "base"}, {"id": "base_003", "word": "excuse me", "meaning": "xin lỗi / cho tôi hỏi nhờ", "note": "Dùng khi muốn nhờ ai hoặc xin đi qua", "source": "base"}, {"id": "base_004", "word": "how are you", "meaning": "bạn có khỏe không", "note": "Câu hỏi thăm sức khỏe phổ biến", "source": "base"}, {"id": "base_005", "word": "take care", "meaning": "giữ gìn sức khỏe nhé", "note": "Nói khi tạm biệt người thân, bạn bè", "source": "base"}, {"id": "base_006", "word": "family", "meaning": "gia đình", "note": "Ví dụ: I love my family.", "source": "base"}, {"id": "base_007", "word": "health", "meaning": "sức khỏe", "note": "Good health is very important.", "source": "base"}, {"id": "base_008", "word": "medicine", "meaning": "thuốc uống", "note": "Take your medicine after meals.", "source": "base"}, {"id": "base_009", "word": "doctor", "meaning": "bác sĩ", "note": "See a doctor if you feel tired.", "source": "base"}, {"id": "base_010", "word": "hospital", "meaning": "bệnh viện", "note": "Where is the nearest hospital?", "source": "base"}, {"id": "base_011", "word": "breakfast", "meaning": "bữa sáng", "note": "Have breakfast at 7 AM.", "source": "base"}, {"id": "base_012", "word": "water", "meaning": "nước uống", "note": "Drink warm water every morning.", "source": "base"}, {"id": "base_013", "word": "vegetable", "meaning": "rau củ", "note": "Fresh vegetables are good for you.", "source": "base"}, {"id": "base_014", "word": "market", "meaning": "chợ", "note": "Go to the market in the morning.", "source": "base"}, {"id": "base_015", "word": "weather", "meaning": "thời tiết", "note": "The weather is nice today.", "source": "base"}, {"id": "base_016", "word": "sunny", "meaning": "có nắng", "note": "It is a sunny day.", "source": "base"}, {"id": "base_017", "word": "rainy", "meaning": "có mưa", "note": "Bring an umbrella on a rainy day.", "source": "base"}, {"id": "base_018", "word": "exercise", "meaning": "tập thể dục", "note": "Morning exercise keeps you strong.", "source": "base"}, {"id": "base_019", "word": "walk", "meaning": "đi bộ", "note": "Go for a walk in the park.", "source": "base"}, {"id": "base_020", "word": "sleep well", "meaning": "ngủ ngon", "note": "Chúc ai đó có giấc ngủ sâu", "source": "base"}, {"id": "base_021", "word": "slow down", "meaning": "chậm lại", "note": "Please slow down, I am learning.", "source": "base"}, {"id": "base_022", "word": "repeat please", "meaning": "xin vui lòng nhắc lại", "note": "Dùng khi nghe chưa rõ", "source": "base"}, {"id": "base_023", "word": "understand", "meaning": "hiểu", "note": "I understand now.", "source": "base"}, {"id": "base_024", "word": "remember", "meaning": "nhớ", "note": "I remember this word.", "source": "base"}, {"id": "base_025", "word": "happy", "meaning": "vui vẻ, hạnh phúc", "note": "Stay happy every day.", "source": "base"}, {"id": "base_026", "word": "peaceful", "meaning": "bình yên", "note": "A peaceful morning.", "source": "base"}, {"id": "base_027", "word": "neighbor", "meaning": "hàng xóm", "note": "Friendly neighbors.", "source": "base"}, {"id": "base_028", "word": "airport", "meaning": "sân bay", "note": "Go to the airport.", "source": "base"}, {"id": "base_029", "word": "how much", "meaning": "bao nhiêu tiền", "note": "How much is this?", "source": "base"}, {"id": "base_030", "word": "see you again", "meaning": "hẹn gặp lại", "note": "Lời chào tạm biệt thân mật", "source": "base"}];

  function normalizeKey(word) {
    return String(word || "").trim().toLowerCase().replace(/\s+/g, " ");
  }

  function cleanText(text) {
    return String(text || "").trim().replace(/\s+/g, " ");
  }

  function generateId(prefix) {
    return `${prefix}_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 7)}`;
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

  async function loadBaseWords() {
    try {
      const res = await fetch("./data/base-words.json", { cache: "no-store" });
      if (!res.ok) throw new Error("HTTP " + res.status);
      const data = await res.json();
      const list = Array.isArray(data) ? data : (Array.isArray(data.words) ? data.words : []);
      if (!list.length) return FALLBACK_BASE_WORDS.map((w) => ({ ...w, source: "base" }));
      return list
        .filter((item) => item && cleanText(item.word) && cleanText(item.meaning))
        .map((item, idx) => ({
          id: item.id || `base_${String(idx + 1).padStart(3, "0")}`,
          word: cleanText(item.word),
          meaning: cleanText(item.meaning),
          note: String(item.note || "").trim(),
          source: "base"
        }));
    } catch (_) {
      // Fallback when opened directly via file:// or offline first launch
      return FALLBACK_BASE_WORDS.map((w) => ({ ...w, source: "base" }));
    }
  }

  function buildActiveWords(baseWords, userState) {
    const deletedSet = new Set(userState.deletedBaseIds || []);
    const active = [];
    const seenKeys = new Set();

    // 1. Base words (with local edits applied, minus deleted)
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

    // 2. User-added words (clearly marked source: "added")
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

  // ---- CSV / TXT / JSON Parsers ----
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

    // Try JSON first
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
      } catch (_) {
        // Fall through to text/csv parser
      }
    }

    // Parse CSV / TSV / Pipe-delimited lines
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

      // Skip header row automatically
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
    // Include UTF-8 BOM so Excel/Numbers display Vietnamese cleanly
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
    normalizeKey,
    cleanText,
    generateId,
    loadUserState,
    saveUserState,
    loadBaseWords,
    buildActiveWords,
    findDuplicate,
    parseBulkText,
    toCsvString,
    formatDateStamp,
    downloadTextFile
  };
})(window);
