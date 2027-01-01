(function () {
  "use strict";

  const Storage = window.HocTuVungStorage;
  const TTS = window.HocTuVungTTS;
  const Links = window.HocTuVungLinks;

  // App runtime state
  let baseWords = [];
  let userState = Storage.loadUserState();
  let activeWords = [];
  let filteredWords = [];
  let currentIndex = 0;
  let isFlipped = false;
  let toastTimer = null;

  // DOM Elements
  const el = {
    cardCounter: document.getElementById("cardCounter"),
    unlearnedCount: document.getElementById("unlearnedCount"),
    toggleUnlearned: document.getElementById("toggleUnlearned"),
    cardSourceChip: document.getElementById("cardSourceChip"),
    flashcard: document.getElementById("flashcard"),
    cardFront: document.getElementById("cardFront"),
    cardBack: document.getElementById("cardBack"),
    cardEmpty: document.getElementById("cardEmpty"),
    wordFrontText: document.getElementById("wordFrontText"),
    wordBackRef: document.getElementById("wordBackRef"),
    meaningText: document.getElementById("meaningText"),
    noteText: document.getElementById("noteText"),
    btnQuickEdit: document.getElementById("btnQuickEdit"),
    btnToggleLearned: document.getElementById("btnToggleLearned"),
    learnedIcon: document.getElementById("learnedIcon"),
    learnedLabel: document.getElementById("learnedLabel"),
    linkPlayPhrase: document.getElementById("linkPlayPhrase"),
    linkForvo: document.getElementById("linkForvo"),
    linkYouGlish: document.getElementById("linkYouGlish"),
    networkNote: document.getElementById("networkNote"),
    btnResetFilter: document.getElementById("btnResetFilter"),

    // Thumb dock
    btnSpeakFast: document.getElementById("btnSpeakFast"),
    btnSpeakSlow: document.getElementById("btnSpeakSlow"),
    btnSlowLabel: document.getElementById("btnSlowLabel"),
    btnFlip: document.getElementById("btnFlip"),
    btnPrev: document.getElementById("btnPrev"),
    btnNext: document.getElementById("btnNext"),

    // Header modal triggers
    btnOpenAdd: document.getElementById("btnOpenAdd"),
    btnOpenData: document.getElementById("btnOpenData"),
    btnOpenSettings: document.getElementById("btnOpenSettings"),

    // Settings modal
    modalSettings: document.getElementById("modalSettings"),
    fontScaleOptions: document.getElementById("fontScaleOptions"),
    themeOptions: document.getElementById("themeOptions"),
    slowRateOptions: document.getElementById("slowRateOptions"),
    ttsEngineInfo: document.getElementById("ttsEngineInfo"),
    btnTestTTS: document.getElementById("btnTestTTS"),
    appVersionBadge: document.getElementById("appVersionBadge"),

    // Word form modal
    modalWordForm: document.getElementById("modalWordForm"),
    wordFormTitle: document.getElementById("wordFormTitle"),
    wordForm: document.getElementById("wordForm"),
    editWordId: document.getElementById("editWordId"),
    inputWord: document.getElementById("inputWord"),
    inputMeaning: document.getElementById("inputMeaning"),
    inputNote: document.getElementById("inputNote"),
    duplicateWarning: document.getElementById("duplicateWarning"),
    duplicateDetail: document.getElementById("duplicateDetail"),
    btnEditDuplicate: document.getElementById("btnEditDuplicate"),
    btnSaveWord: document.getElementById("btnSaveWord"),
    btnDeleteWord: document.getElementById("btnDeleteWord"),

    // Data modal
    modalData: document.getElementById("modalData"),
    statTotal: document.getElementById("statTotal"),
    statBase: document.getElementById("statBase"),
    statAdded: document.getElementById("statAdded"),
    statLearned: document.getElementById("statLearned"),
    searchWordInput: document.getElementById("searchWordInput"),
    filterSourceSelect: document.getElementById("filterSourceSelect"),
    wordListContainer: document.getElementById("wordListContainer"),
    btnExportAddedJson: document.getElementById("btnExportAddedJson"),
    btnExportAddedCsv: document.getElementById("btnExportAddedCsv"),
    btnExportMergedGitHub: document.getElementById("btnExportMergedGitHub"),
    btnExportFullBackup: document.getElementById("btnExportFullBackup"),
    importFileInput: document.getElementById("importFileInput"),
    bulkPasteInput: document.getElementById("bulkPasteInput"),
    btnImportBulkText: document.getElementById("btnImportBulkText"),
    importFeedback: document.getElementById("importFeedback"),

    toast: document.getElementById("toast")
  };

  function showToast(message) {
    el.toast.textContent = message;
    el.toast.classList.remove("hidden");
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => {
      el.toast.classList.add("hidden");
    }, 2800);
  }

  function applySettingsToUI() {
    const s = userState.settings;
    document.documentElement.style.setProperty("--font-scale", String(s.fontScale));
    document.documentElement.setAttribute("data-theme", s.theme);
    el.toggleUnlearned.checked = Boolean(s.filterUnlearned);
    el.btnSlowLabel.textContent = `Chậm ${s.slowRate}x`;

    // Sync active buttons inside Settings
    el.fontScaleOptions.querySelectorAll(".opt-btn").forEach((btn) => {
      btn.classList.toggle("active", Number(btn.dataset.scale) === Number(s.fontScale));
    });
    el.themeOptions.querySelectorAll(".opt-btn").forEach((btn) => {
      btn.classList.toggle("active", btn.dataset.theme === s.theme);
    });
    el.slowRateOptions.querySelectorAll(".opt-btn").forEach((btn) => {
      btn.classList.toggle("active", Number(btn.dataset.rate) === Number(s.slowRate));
    });
  }

  function rebuildWordLists(keepWordKey = null) {
    activeWords = Storage.buildActiveWords(baseWords, userState);
    const unlearned = activeWords.filter((w) => !w.learned);
    el.unlearnedCount.textContent = String(unlearned.length);

    filteredWords = userState.settings.filterUnlearned ? unlearned : activeWords;

    if (filteredWords.length === 0) {
      currentIndex = 0;
    } else {
      const targetKey = keepWordKey || userState.settings.lastWordKey;
      const foundIdx = targetKey ? filteredWords.findIndex((w) => w.key === targetKey) : -1;
      if (foundIdx >= 0) {
        currentIndex = foundIdx;
      } else if (currentIndex >= filteredWords.length) {
        currentIndex = filteredWords.length - 1;
      } else if (currentIndex < 0) {
        currentIndex = 0;
      }
    }

    renderCurrentCard();
    updateDataStats();
  }

  function getCurrentWord() {
    if (!filteredWords.length) return null;
    return filteredWords[currentIndex] || null;
  }

  function updateNetworkBanner() {
    const net = Links.getNetworkStatus();
    el.networkNote.textContent = net.message;
    el.networkNote.classList.toggle("is-warning", net.state !== "ok");
  }

  function renderCurrentCard() {
    const item = getCurrentWord();
    updateNetworkBanner();

    if (!item) {
      el.cardCounter.textContent = "0 / 0";
      el.cardSourceChip.textContent = "Trống";
      el.cardSourceChip.classList.remove("is-added");
      el.cardFront.classList.add("hidden");
      el.cardBack.classList.add("hidden");
      el.cardEmpty.classList.remove("hidden");
      el.btnQuickEdit.classList.add("hidden");
      el.btnToggleLearned.classList.add("hidden");

      const emptyTitle = document.getElementById("emptyTitle");
      const emptySubtitle = document.getElementById("emptySubtitle");
      if (userState.settings.filterUnlearned && activeWords.length > 0) {
        emptyTitle.textContent = "Tuyệt vời! Bạn đã thuộc hết các từ!";
        emptySubtitle.textContent = 'Tắt bộ lọc "Chưa thuộc" để ôn lại tất cả, hoặc bấm "+ Thêm" để nhập từ mới.';
        el.btnResetFilter.classList.remove("hidden");
      } else {
        emptyTitle.textContent = "Chưa có từ vựng nào";
        emptySubtitle.textContent = 'Bấm nút "+ Thêm" ở góc trên để thêm từ vựng đầu tiên.';
        el.btnResetFilter.classList.add("hidden");
      }
      return;
    }

    // Save current position
    userState.settings.lastWordKey = item.key;
    Storage.saveUserState(userState);

    el.cardEmpty.classList.add("hidden");
    el.btnQuickEdit.classList.remove("hidden");
    el.btnToggleLearned.classList.remove("hidden");

    el.cardCounter.textContent = `${currentIndex + 1} / ${filteredWords.length}`;
    el.cardSourceChip.textContent = item.source === "added" ? "Từ tự thêm" : (item.edited ? "Từ gốc (đã sửa)" : "Từ gốc");
    el.cardSourceChip.classList.toggle("is-added", item.source === "added");

    el.wordFrontText.textContent = item.word;
    el.wordBackRef.textContent = item.word;
    el.meaningText.textContent = item.meaning;

    if (item.note) {
      el.noteText.textContent = item.note;
      el.noteText.classList.remove("hidden");
    } else {
      el.noteText.classList.add("hidden");
    }

    // Learned toggle status
    el.btnToggleLearned.classList.toggle("is-learned", item.learned);
    el.btnToggleLearned.setAttribute("aria-pressed", String(item.learned));
    el.learnedIcon.textContent = item.learned ? "✓" : "○";
    el.learnedLabel.textContent = item.learned ? "Đã thuộc" : "Chưa thuộc";

    // Build exact 3 context URLs
    const urls = Links.buildAllLinks(item.word);
    el.linkPlayPhrase.href = urls.playphrase;
    el.linkForvo.href = urls.forvo;
    el.linkYouGlish.href = urls.youglish;

    // Front / Back visibility
    el.cardFront.classList.toggle("hidden", isFlipped);
    el.cardBack.classList.toggle("hidden", !isFlipped);
  }

  function flipCard() {
    if (!getCurrentWord()) return;
    isFlipped = !isFlipped;
    renderCurrentCard();
  }

  function goNext() {
    if (!filteredWords.length) return;
    TTS.stop();
    currentIndex = (currentIndex + 1) % filteredWords.length;
    isFlipped = false;
    renderCurrentCard();
  }

  function goPrev() {
    if (!filteredWords.length) return;
    TTS.stop();
    currentIndex = (currentIndex - 1 + filteredWords.length) % filteredWords.length;
    isFlipped = false;
    renderCurrentCard();
  }

  function speakCurrent(rate, btnEl) {
    const item = getCurrentWord();
    if (!item) return;
    el.btnSpeakFast.classList.remove("is-speaking");
    el.btnSpeakSlow.classList.remove("is-speaking");
    TTS.speak(item.word, rate, {
      onStart: () => btnEl.classList.add("is-speaking"),
      onEnd: () => btnEl.classList.remove("is-speaking"),
      onError: (msg) => {
        btnEl.classList.remove("is-speaking");
        showToast(msg);
      }
    });
  }

  function toggleLearnedCurrent() {
    const item = getCurrentWord();
    if (!item) return;
    const nextVal = !item.learned;
    if (nextVal) {
      userState.learnedMap[item.key] = true;
      showToast(`Đã đánh dấu thuộc: "${item.word}"`);
    } else {
      delete userState.learnedMap[item.key];
      showToast(`Đã chuyển về Chưa thuộc: "${item.word}"`);
    }
    Storage.saveUserState(userState);

    // If unlearned filter is ON and user just marked it learned, keep index moving naturally
    const keepKey = userState.settings.filterUnlearned && nextVal ? null : item.key;
    if (userState.settings.filterUnlearned && nextVal) {
      isFlipped = false;
    }
    rebuildWordLists(keepKey);
  }

  // ---- Modal Helpers ----
  function openModal(modalEl) {
    modalEl.classList.remove("hidden");
  }
  function closeModal(modalEl) {
    modalEl.classList.add("hidden");
  }

  // ---- Add / Edit Word Form + Live Duplicate Check ----
  let detectedDuplicate = null;

  function checkDuplicateLive() {
    const candidate = el.inputWord.value;
    const editingId = el.editWordId.value || null;
    const dup = Storage.findDuplicate(activeWords, candidate, editingId);
    detectedDuplicate = dup;

    if (dup) {
      const sourceText = dup.source === "added" ? "Từ tự thêm" : "Từ gốc";
      el.duplicateDetail.textContent = `"${dup.word}" — Nghĩa: "${dup.meaning}" (${sourceText})`;
      el.duplicateWarning.classList.remove("hidden");
      el.btnSaveWord.disabled = true;
      el.btnSaveWord.style.opacity = "0.55";
    } else {
      el.duplicateWarning.classList.add("hidden");
      el.btnSaveWord.disabled = false;
      el.btnSaveWord.style.opacity = "1";
    }
  }

  function openWordForm(wordItem = null) {
    el.wordForm.reset();
    detectedDuplicate = null;
    el.duplicateWarning.classList.add("hidden");
    el.btnSaveWord.disabled = false;
    el.btnSaveWord.style.opacity = "1";

    if (wordItem) {
      el.wordFormTitle.textContent = "✏️ Sửa từ vựng";
      el.editWordId.value = wordItem.id;
      el.inputWord.value = wordItem.word;
      el.inputMeaning.value = wordItem.meaning;
      el.inputNote.value = wordItem.note || "";
      el.btnSaveWord.textContent = "💾 Lưu thay đổi";
      el.btnDeleteWord.classList.remove("hidden");
    } else {
      el.wordFormTitle.textContent = "＋ Thêm từ mới";
      el.editWordId.value = "";
      el.btnSaveWord.textContent = "💾 Lưu từ mới";
      el.btnDeleteWord.classList.add("hidden");
    }
    openModal(el.modalWordForm);
    setTimeout(() => el.inputWord.focus(), 60);
  }

  function saveWordForm(e) {
    e.preventDefault();
    const word = Storage.cleanText(el.inputWord.value);
    const meaning = Storage.cleanText(el.inputMeaning.value);
    const note = String(el.inputNote.value || "").trim();
    const editId = el.editWordId.value || null;

    if (!word || !meaning) {
      showToast("Vui lòng nhập đầy đủ Từ tiếng Anh và Nghĩa tiếng Việt.");
      return;
    }

    const dup = Storage.findDuplicate(activeWords, word, editId);
    if (dup) {
      checkDuplicateLive();
      showToast("Từ này đã tồn tại — không thể thêm trùng.");
      return;
    }

    const newKey = Storage.normalizeKey(word);

    if (editId) {
      const existing = activeWords.find((w) => w.id === editId);
      if (existing) {
        // Carry over learned status if word text changed
        if (existing.key !== newKey && userState.learnedMap[existing.key]) {
          userState.learnedMap[newKey] = true;
          delete userState.learnedMap[existing.key];
        }
        if (existing.source === "added") {
          const target = userState.addedWords.find((a) => a.id === editId);
          if (target) {
            target.word = word;
            target.meaning = meaning;
            target.note = note;
            target.updatedAt = new Date().toISOString();
          }
        } else {
          userState.editedBaseWords[editId] = {
            word,
            meaning,
            note,
            updatedAt: new Date().toISOString()
          };
        }
      }
      showToast(`Đã cập nhật từ: "${word}"`);
    } else {
      userState.addedWords.push({
        id: Storage.generateId("added"),
        word,
        meaning,
        note,
        source: "added",
        createdAt: new Date().toISOString()
      });
      showToast(`Đã thêm từ mới: "${word}"`);
    }

    Storage.saveUserState(userState);
    isFlipped = false;
    rebuildWordLists(newKey);
    renderWordListTab();
    closeModal(el.modalWordForm);
  }

  function deleteWordById(id) {
    const existing = activeWords.find((w) => w.id === id);
    if (!existing) return;
    const ok = window.confirm(`Bạn có chắc muốn xóa từ "${existing.word}" không?`);
    if (!ok) return;

    if (existing.source === "added") {
      userState.addedWords = userState.addedWords.filter((a) => a.id !== id);
    } else {
      if (!userState.deletedBaseIds.includes(id)) {
        userState.deletedBaseIds.push(id);
      }
      delete userState.editedBaseWords[id];
    }
    delete userState.learnedMap[existing.key];

    Storage.saveUserState(userState);
    isFlipped = false;
    rebuildWordLists();
    renderWordListTab();
    closeModal(el.modalWordForm);
    showToast(`Đã xóa từ: "${existing.word}"`);
  }

  // ---- Data Modal (Stats, List, Export, Import) ----
  function updateDataStats() {
    const baseCount = activeWords.filter((w) => w.source === "base").length;
    const addedCount = activeWords.filter((w) => w.source === "added").length;
    const learnedCount = activeWords.filter((w) => w.learned).length;
    el.statTotal.textContent = String(activeWords.length);
    el.statBase.textContent = String(baseCount);
    el.statAdded.textContent = String(addedCount);
    el.statLearned.textContent = String(learnedCount);
  }

  function renderWordListTab() {
    const query = Storage.normalizeKey(el.searchWordInput.value);
    const filterVal = el.filterSourceSelect.value;

    const list = activeWords.filter((item) => {
      if (filterVal === "added" && item.source !== "added") return false;
      if (filterVal === "base" && item.source !== "base") return false;
      if (filterVal === "unlearned" && item.learned) return false;
      if (filterVal === "learned" && !item.learned) return false;
      if (query) {
        const hay = `${item.word} ${item.meaning} ${item.note}`.toLowerCase();
        if (!hay.includes(query)) return false;
      }
      return true;
    });

    el.wordListContainer.innerHTML = "";
    if (!list.length) {
      const p = document.createElement("p");
      p.className = "muted-text";
      p.textContent = "Không tìm thấy từ phù hợp.";
      el.wordListContainer.appendChild(p);
      return;
    }

    const frag = document.createDocumentFragment();
    list.forEach((item) => {
      const row = document.createElement("div");
      row.className = "word-row-item";

      const info = document.createElement("div");
      info.className = "word-row-info";

      const en = document.createElement("div");
      en.className = "word-row-en";
      en.textContent = item.word;

      const vi = document.createElement("div");
      vi.className = "word-row-vi";
      vi.textContent = item.meaning;

      const tags = document.createElement("div");
      tags.className = "word-row-tags";
      const tSource = document.createElement("span");
      tSource.className = "mini-tag" + (item.source === "added" ? " tag-added" : "");
      tSource.textContent = item.source === "added" ? "Tự thêm" : "Từ gốc";
      tags.appendChild(tSource);

      if (item.learned) {
        const tLearned = document.createElement("span");
        tLearned.className = "mini-tag tag-learned";
        tLearned.textContent = "✓ Đã thuộc";
        tags.appendChild(tLearned);
      }

      info.appendChild(en);
      info.appendChild(vi);
      info.appendChild(tags);

      const btns = document.createElement("div");
      btns.className = "word-row-btns";

      const btnView = document.createElement("button");
      btnView.type = "button";
      btnView.className = "small-action-btn";
      btnView.textContent = "Xem";
      btnView.addEventListener("click", () => {
        if (userState.settings.filterUnlearned && item.learned) {
          userState.settings.filterUnlearned = false;
          Storage.saveUserState(userState);
          applySettingsToUI();
        }
        isFlipped = false;
        rebuildWordLists(item.key);
        closeModal(el.modalData);
      });

      const btnEdit = document.createElement("button");
      btnEdit.type = "button";
      btnEdit.className = "small-action-btn";
      btnEdit.textContent = "Sửa";
      btnEdit.addEventListener("click", () => {
        closeModal(el.modalData);
        openWordForm(item);
      });

      btns.appendChild(btnView);
      btns.appendChild(btnEdit);

      row.appendChild(info);
      row.appendChild(btns);
      frag.appendChild(row);
    });

    el.wordListContainer.appendChild(frag);
  }

  // ---- Export Handlers ----
  function exportAddedWordsJson() {
    const addedOnly = activeWords.filter((w) => w.source === "added").map((w) => ({
      word: w.word,
      meaning: w.meaning,
      note: w.note || "",
      source: "added"
    }));
    if (!addedOnly.length) {
      showToast("Hiện chưa có từ tự thêm mới nào để xuất riêng.");
      return;
    }
    const payload = {
      format: "hoctuvung_added_only",
      exportedAt: new Date().toISOString(),
      count: addedOnly.length,
      words: addedOnly
    };
    Storage.downloadTextFile(
      `hoctuvung_tu_them_moi_${Storage.formatDateStamp()}.json`,
      JSON.stringify(payload, null, 2)
    );
    showToast(`Đã xuất ${addedOnly.length} từ thêm mới (JSON).`);
  }

  function exportAddedWordsCsv() {
    const addedOnly = activeWords.filter((w) => w.source === "added");
    if (!addedOnly.length) {
      showToast("Hiện chưa có từ tự thêm mới nào để xuất riêng.");
      return;
    }
    Storage.downloadTextFile(
      `hoctuvung_tu_them_moi_${Storage.formatDateStamp()}.csv`,
      Storage.toCsvString(addedOnly),
      "text/csv;charset=utf-8"
    );
    showToast(`Đã xuất ${addedOnly.length} từ thêm mới (CSV).`);
  }

  function exportMergedGitHubBase() {
    const merged = activeWords.map((w, idx) => ({
      id: `base_${String(idx + 1).padStart(4, "0")}`,
      word: w.word,
      meaning: w.meaning,
      note: w.note || "",
      source: "base"
    }));
    const payload = {
      format: "hoctuvung_base",
      version: window.HOCTUVUNG_VERSION || "1.0.0",
      updatedAt: new Date().toISOString().slice(0, 10),
      count: merged.length,
      words: merged
    };
    Storage.downloadTextFile("base-words.json", JSON.stringify(payload, null, 2));
    showToast(`Đã xuất file base-words.json (${merged.length} từ) sẵn sàng đưa lên GitHub.`);
  }

  function exportFullBackup() {
    const payload = {
      format: "hoctuvung_backup",
      appVersion: window.HOCTUVUNG_VERSION || "1.0.0",
      exportedAt: new Date().toISOString(),
      userState
    };
    Storage.downloadTextFile(
      `hoctuvung_backup_${Storage.formatDateStamp()}.json`,
      JSON.stringify(payload, null, 2)
    );
    showToast("Đã xuất bản sao lưu đầy đủ.");
  }

  // ---- Import / Restore Handler ----
  function showImportFeedback(msg, isError = false) {
    el.importFeedback.textContent = msg;
    el.importFeedback.classList.toggle("is-error", isError);
    el.importFeedback.classList.remove("hidden");
  }

  function processImportedContent(rawText) {
    const parsed = Storage.parseBulkText(rawText);
    if (parsed.kind === "empty") {
      showImportFeedback("Nội dung trống, không có dữ liệu để nạp.", true);
      return;
    }

    if (parsed.kind === "backup") {
      const backupState = parsed.data.userState;
      if (!backupState) {
        showImportFeedback("File sao lưu không hợp lệ.", true);
        return;
      }
      const replaceAll = window.confirm(
        "Đây là file SAO LƯU ĐẦY ĐỦ.
- Bấm OK để KHÔI PHỤC NGUYÊN BẢN (thay thế dữ liệu hiện tại trên máy).
- Bấm Hủy (Cancel) để chỉ GỘP THÊM các từ mới và tiến độ đã thuộc."
      );
      if (replaceAll) {
        userState = {
          addedWords: Array.isArray(backupState.addedWords) ? backupState.addedWords : [],
          editedBaseWords: backupState.editedBaseWords || {},
          deletedBaseIds: Array.isArray(backupState.deletedBaseIds) ? backupState.deletedBaseIds : [],
          learnedMap: backupState.learnedMap || {},
          settings: { ...Storage.DEFAULT_SETTINGS, ...(backupState.settings || {}) }
        };
      } else {
        // Merge backup non-destructively
        const existingKeys = new Set(activeWords.map((w) => w.key));
        (backupState.addedWords || []).forEach((aw) => {
          const k = Storage.normalizeKey(aw.word);
          if (k && !existingKeys.has(k)) {
            existingKeys.add(k);
            userState.addedWords.push({ ...aw, id: Storage.generateId("added"), source: "added" });
          }
        });
        Object.assign(userState.learnedMap, backupState.learnedMap || {});
      }
      Storage.saveUserState(userState);
      applySettingsToUI();
      rebuildWordLists();
      renderWordListTab();
      showImportFeedback("Khôi phục dữ liệu từ bản sao lưu thành công!");
      showToast("Đã khôi phục dữ liệu thành công.");
      return;
    }

    // Word list import (CSV / TXT / JSON) with duplicate prevention
    const entries = parsed.entries || [];
    if (!entries.length) {
      showImportFeedback("Không đọc được dòng từ vựng hợp lệ nào. Hãy dùng định dạng: từ | nghĩa | ghi chú (hoặc file CSV/JSON mẫu).", true);
      return;
    }

    const existingKeys = new Set(activeWords.map((w) => w.key));
    let addedCount = 0;
    let skippedCount = 0;

    for (const item of entries) {
      const key = Storage.normalizeKey(item.word);
      if (!key || existingKeys.has(key)) {
        skippedCount++;
        continue;
      }
      existingKeys.add(key);
      userState.addedWords.push({
        id: Storage.generateId("added"),
        word: item.word,
        meaning: item.meaning,
        note: item.note || "",
        source: "added",
        createdAt: new Date().toISOString()
      });
      addedCount++;
    }

    Storage.saveUserState(userState);
    rebuildWordLists();
    renderWordListTab();
    showImportFeedback(`Hoàn tất! Đã thêm ${addedCount} từ mới, bỏ qua ${skippedCount} từ đã trùng.`);
    showToast(`Đã nạp ${addedCount} từ mới.`);
  }

  // ---- Event Wiring ----
  function bindEvents() {
    // Card interactions (avoid flipping when clicking buttons/links inside card)
    el.flashcard.addEventListener("click", (e) => {
      if (e.target.closest("button, a")) return;
      flipCard();
    });

    el.btnQuickEdit.addEventListener("click", (e) => {
      e.stopPropagation();
      const item = getCurrentWord();
      if (item) openWordForm(item);
    });

    el.btnToggleLearned.addEventListener("click", (e) => {
      e.stopPropagation();
      toggleLearnedCurrent();
    });

    // External link gentle warning if offline
    [el.linkPlayPhrase, el.linkForvo, el.linkYouGlish].forEach((anchor) => {
      anchor.addEventListener("click", (e) => {
        e.stopPropagation();
        if (!navigator.onLine) {
          showToast("Thiết bị đang ngoại tuyến — trang nghe thực tế cần có Internet.");
        }
      });
    });

    // Touch swipe left/right on card
    let touchStartX = 0;
    let touchStartY = 0;
    el.flashcard.addEventListener("touchstart", (e) => {
      touchStartX = e.changedTouches[0].clientX;
      touchStartY = e.changedTouches[0].clientY;
    }, { passive: true });
    el.flashcard.addEventListener("touchend", (e) => {
      const dx = e.changedTouches[0].clientX - touchStartX;
      const dy = e.changedTouches[0].clientY - touchStartY;
      if (Math.abs(dx) > 65 && Math.abs(dx) > Math.abs(dy) * 1.4) {
        if (dx < 0) goNext();
        else goPrev();
      }
    }, { passive: true });

    // Bottom thumb controls
    el.btnFlip.addEventListener("click", flipCard);
    el.btnNext.addEventListener("click", goNext);
    el.btnPrev.addEventListener("click", goPrev);
    el.btnSpeakFast.addEventListener("click", () => speakCurrent(1.0, el.btnSpeakFast));
    el.btnSpeakSlow.addEventListener("click", () => speakCurrent(userState.settings.slowRate, el.btnSpeakSlow));

    // Unlearned quick toggle
    el.toggleUnlearned.addEventListener("change", () => {
      userState.settings.filterUnlearned = el.toggleUnlearned.checked;
      Storage.saveUserState(userState);
      isFlipped = false;
      rebuildWordLists();
    });

    el.btnResetFilter.addEventListener("click", () => {
      userState.settings.filterUnlearned = false;
      Storage.saveUserState(userState);
      applySettingsToUI();
      isFlipped = false;
      rebuildWordLists();
    });

    // Header modal buttons
    el.btnOpenSettings.addEventListener("click", () => {
      el.ttsEngineInfo.textContent = TTS.getEngineLabel();
      el.appVersionBadge.textContent = `v${window.HOCTUVUNG_VERSION || "1.0.0"}`;
      openModal(el.modalSettings);
    });
    el.btnOpenAdd.addEventListener("click", () => openWordForm(null));
    el.btnOpenData.addEventListener("click", () => {
      updateDataStats();
      renderWordListTab();
      el.importFeedback.classList.add("hidden");
      openModal(el.modalData);
    });

    // Close modals
    document.querySelectorAll("[data-close]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const target = document.getElementById(btn.dataset.close);
        if (target) closeModal(target);
      });
    });
    [el.modalSettings, el.modalWordForm, el.modalData].forEach((backdrop) => {
      backdrop.addEventListener("click", (e) => {
        if (e.target === backdrop) closeModal(backdrop);
      });
    });

    // Instant Settings
    el.fontScaleOptions.addEventListener("click", (e) => {
      const btn = e.target.closest("[data-scale]");
      if (!btn) return;
      userState.settings.fontScale = Number(btn.dataset.scale);
      Storage.saveUserState(userState);
      applySettingsToUI();
    });

    el.themeOptions.addEventListener("click", (e) => {
      const btn = e.target.closest("[data-theme]");
      if (!btn) return;
      userState.settings.theme = btn.dataset.theme;
      Storage.saveUserState(userState);
      applySettingsToUI();
    });

    el.slowRateOptions.addEventListener("click", (e) => {
      const btn = e.target.closest("[data-rate]");
      if (!btn) return;
      userState.settings.slowRate = Number(btn.dataset.rate);
      Storage.saveUserState(userState);
      applySettingsToUI();
    });

    el.btnTestTTS.addEventListener("click", () => {
      TTS.speak("good morning", userState.settings.slowRate, {
        onError: (msg) => showToast(msg)
      });
    });

    // Word Form
    el.inputWord.addEventListener("input", checkDuplicateLive);
    el.wordForm.addEventListener("submit", saveWordForm);
    el.btnEditDuplicate.addEventListener("click", () => {
      if (detectedDuplicate) openWordForm(detectedDuplicate);
    });
    el.btnDeleteWord.addEventListener("click", () => {
      if (el.editWordId.value) deleteWordById(el.editWordId.value);
    });

    // Data modal tabs
    document.querySelectorAll(".tab-btn").forEach((btn) => {
      btn.addEventListener("click", () => {
        document.querySelectorAll(".tab-btn").forEach((b) => b.classList.remove("active"));
        document.querySelectorAll(".tab-panel").forEach((p) => p.classList.add("hidden"));
        btn.classList.add("active");
        document.getElementById(btn.dataset.tab).classList.remove("hidden");
      });
    });

    el.searchWordInput.addEventListener("input", renderWordListTab);
    el.filterSourceSelect.addEventListener("change", renderWordListTab);

    el.btnExportAddedJson.addEventListener("click", exportAddedWordsJson);
    el.btnExportAddedCsv.addEventListener("click", exportAddedWordsCsv);
    el.btnExportMergedGitHub.addEventListener("click", exportMergedGitHubBase);
    el.btnExportFullBackup.addEventListener("click", exportFullBackup);

    el.importFileInput.addEventListener("change", (e) => {
      const file = e.target.files && e.target.files[0];
      if (!file) return;
      const reader = new FileReader();
      reader.onload = () => {
        processImportedContent(String(reader.result || ""));
        el.importFileInput.value = "";
      };
      reader.onerror = () => showImportFeedback("Không đọc được file đã chọn.", true);
      reader.readAsText(file, "UTF-8");
    });

    el.btnImportBulkText.addEventListener("click", () => {
      processImportedContent(el.bulkPasteInput.value);
      el.bulkPasteInput.value = "";
    });

    // Network listeners
    window.addEventListener("online", updateNetworkBanner);
    window.addEventListener("offline", updateNetworkBanner);
    if (navigator.connection && navigator.connection.addEventListener) {
      navigator.connection.addEventListener("change", updateNetworkBanner);
    }

    // Keyboard shortcuts (Web desktop)
    window.addEventListener("keydown", (e) => {
      const modalOpen = [el.modalSettings, el.modalWordForm, el.modalData].some((m) => !m.classList.contains("hidden"));
      if (modalOpen) {
        if (e.key === "Escape") {
          [el.modalSettings, el.modalWordForm, el.modalData].forEach(closeModal);
        }
        return;
      }
      if (e.code === "Space" || e.key === "Enter") {
        e.preventDefault();
        flipCard();
      } else if (e.key === "ArrowRight") {
        goNext();
      } else if (e.key === "ArrowLeft") {
        goPrev();
      } else if (e.key.toLowerCase() === "s") {
        speakCurrent(1.0, el.btnSpeakFast);
      } else if (e.key.toLowerCase() === "d") {
        speakCurrent(userState.settings.slowRate, el.btnSpeakSlow);
      }
    });
  }

  // Register PWA Service Worker (when served via HTTP/HTTPS)
  function registerServiceWorker() {
    if ("serviceWorker" in navigator && (location.protocol === "https:" || location.hostname === "localhost")) {
      navigator.serviceWorker.register("./sw.js").catch(() => {});
    }
  }

  async function init() {
    applySettingsToUI();
    bindEvents();
    baseWords = await Storage.loadBaseWords();
    rebuildWordLists();
    registerServiceWorker();
  }

  init();
})();
