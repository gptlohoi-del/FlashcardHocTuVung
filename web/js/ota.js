(function (global) {
  "use strict";

  const Storage = global.HocTuVungStorage;
  const FETCH_TIMEOUT_MS = 12000;

  function isNativeCapacitor() {
    return Boolean(
      global.Capacitor &&
      typeof global.Capacitor.isNativePlatform === "function" &&
      global.Capacitor.isNativePlatform()
    );
  }

  // Cho phép người dùng dán link repo GitHub bình thường -> tự đổi sang raw .../web/data
  function normalizeOtaBaseUrl(rawUrl) {
    let url = String(rawUrl || "").trim();
    if (!url) return "";

    // Hỗ trợ dán trực tiếp link repo: https://github.com/user/repo
    const ghMatch = url.match(/^https?:\/\/github\.com\/([^/]+)\/([^/]+?)(?:\.git)?(?:\/.*)?$/i);
    if (ghMatch) {
      return `https://raw.githubusercontent.com/${ghMatch[1]}/${ghMatch[2]}/main/web/data`;
    }

    url = url.replace(/\/+$/, "");
    // Nếu người dùng dán nhầm tên file json ở cuối, cắt bỏ để lấy thư mục data
    url = url.replace(/\/(ota-manifest|ota-config|base-words)\.json$/i, "");
    return url;
  }

  function resolveOtaBaseUrl(userSettings, bundledConfig) {
    const customUrl = normalizeOtaBaseUrl(userSettings && userSettings.otaSourceUrl);
    if (customUrl) {
      return { url: customUrl, sourceType: "custom" };
    }
    const builtInUrl = normalizeOtaBaseUrl(bundledConfig && bundledConfig.otaBaseUrl);
    if (builtInUrl) {
      return { url: builtInUrl, sourceType: "github" };
    }
    // Trên Web (GitHub Pages / localhost web) có thể đọc trực tiếp ./data trên cùng máy chủ
    if (!isNativeCapacitor() && (location.protocol === "https:" || location.protocol === "http:")) {
      return { url: "./data", sourceType: "same-origin" };
    }
    return { url: "", sourceType: "unconfigured" };
  }

  function fnv1aHash(str) {
    let h = 0x811c9dc5;
    for (let i = 0; i < str.length; i++) {
      h ^= str.charCodeAt(i);
      h = Math.imul(h, 0x01000193);
    }
    return (h >>> 0).toString(16).padStart(8, "0");
  }

  function fingerprintWords(wordList) {
    const canonical = (wordList || [])
      .map((w) => `${Storage.normalizeKey(w.word)}|${Storage.cleanText(w.meaning)}|${String(w.note || "").trim()}`)
      .sort()
      .join("\n");
    return `${(wordList || []).length}:${fnv1aHash(canonical)}`;
  }

  function fingerprintSettings(cfg) {
    if (!cfg) return "";
    const clone = {
      settingsVersion: cfg.settingsVersion,
      defaults: cfg.defaults,
      fontScales: cfg.fontScales,
      themes: cfg.themes,
      slowRates: cfg.slowRates,
      contextLinks: cfg.contextLinks,
      notice: cfg.notice || ""
    };
    return fnv1aHash(JSON.stringify(clone));
  }

  function compareSemver(a, b) {
    const pa = String(a || "0.0.0").split(".").map((n) => parseInt(n, 10) || 0);
    const pb = String(b || "0.0.0").split(".").map((n) => parseInt(n, 10) || 0);
    for (let i = 0; i < 3; i++) {
      if ((pa[i] || 0) > (pb[i] || 0)) return 1;
      if ((pa[i] || 0) < (pb[i] || 0)) return -1;
    }
    return 0;
  }

  async function fetchJsonWithTimeout(url) {
    const sep = url.includes("?") ? "&" : "?";
    const bustUrl = `${url}${sep}t=${Date.now()}`;
    const controller = typeof AbortController !== "undefined" ? new AbortController() : null;
    const timer = controller ? setTimeout(() => controller.abort(), FETCH_TIMEOUT_MS) : null;

    try {
      const res = await fetch(bustUrl, {
        cache: "no-store",
        signal: controller ? controller.signal : undefined
      });
      if (!res.ok) {
        throw new Error(`HTTP ${res.status}`);
      }
      return await res.json();
    } finally {
      if (timer) clearTimeout(timer);
    }
  }

  function computeWordDiff(oldWords, newWords) {
    const oldMap = new Map();
    (oldWords || []).forEach((w) => {
      oldMap.set(Storage.normalizeKey(w.word), w);
    });
    const newKeys = new Set();
    let added = 0;
    let updated = 0;

    (newWords || []).forEach((w) => {
      const k = Storage.normalizeKey(w.word);
      newKeys.add(k);
      const prev = oldMap.get(k);
      if (!prev) {
        added++;
      } else if (
        Storage.cleanText(prev.meaning) !== Storage.cleanText(w.meaning) ||
        String(prev.note || "").trim() !== String(w.note || "").trim()
      ) {
        updated++;
      }
    });

    let removed = 0;
    oldMap.forEach((_, k) => {
      if (!newKeys.has(k)) removed++;
    });

    return { added, updated, removed, total: (newWords || []).length };
  }

  async function checkAndUpdate({ currentBaseWords, currentConfig, bundledConfig, userSettings }) {
    if (typeof navigator !== "undefined" && !navigator.onLine) {
      return {
        ok: false,
        offline: true,
        message: "Thiết bị đang không có mạng. Hãy bật Wi-Fi hoặc 4G rồi thử cập nhật OTA lại."
      };
    }

    const resolved = resolveOtaBaseUrl(userSettings, bundledConfig);
    if (!resolved.url) {
      return {
        ok: false,
        unconfigured: true,
        message: "Chưa có địa chỉ nguồn OTA (GitHub). Hãy dán link kho GitHub của bạn vào mục Nguồn OTA nâng cao bên dưới."
      };
    }

    const baseUrl = resolved.url;
    const nowIso = new Date().toISOString();

    // 1. Tải ota-manifest.json (không bắt buộc phải có nếu người dùng chỉ đẩy base-words.json)
    let remoteManifest = null;
    try {
      remoteManifest = await fetchJsonWithTimeout(`${baseUrl}/ota-manifest.json`);
    } catch (_) {
      remoteManifest = null;
    }

    const wordsFile = (remoteManifest && remoteManifest.wordsFile) || "base-words.json";
    const settingsFile = (remoteManifest && remoteManifest.settingsFile) || "ota-config.json";

    // 2. Tải song song từ vựng mới và cấu hình Cài đặt mới
    let remoteWordsData = null;
    let remoteSettingsData = null;
    let wordsError = null;

    const [wordsRes, settingsRes] = await Promise.allSettled([
      fetchJsonWithTimeout(`${baseUrl}/${wordsFile}`),
      fetchJsonWithTimeout(`${baseUrl}/${settingsFile}`)
    ]);

    if (wordsRes.status === "fulfilled") {
      remoteWordsData = wordsRes.value;
    } else {
      wordsError = wordsRes.reason;
    }

    if (settingsRes.status === "fulfilled") {
      remoteSettingsData = settingsRes.value;
    }

    if (!remoteWordsData && !remoteSettingsData) {
      return {
        ok: false,
        message: `Không tải được dữ liệu OTA từ ${baseUrl}. Hãy kiểm tra kết nối mạng hoặc đường dẫn GitHub (${wordsError ? wordsError.message : "lỗi kết nối"}).`
      };
    }

    // 3. Kiểm tra & chuẩn hóa danh sách từ gốc mới
    let nextBaseWords = currentBaseWords;
    let wordDiff = { added: 0, updated: 0, removed: 0, total: currentBaseWords.length };
    let wordsChanged = false;

    if (remoteWordsData) {
      const rawList = Array.isArray(remoteWordsData)
        ? remoteWordsData
        : (Array.isArray(remoteWordsData.words) ? remoteWordsData.words : []);
      const cleanRemoteWords = Storage.sanitizeWordList(rawList);
      if (cleanRemoteWords.length > 0) {
        const oldFp = fingerprintWords(currentBaseWords);
        const newFp = fingerprintWords(cleanRemoteWords);
        if (oldFp !== newFp) {
          wordsChanged = true;
          wordDiff = computeWordDiff(currentBaseWords, cleanRemoteWords);
          nextBaseWords = cleanRemoteWords;
        }
      }
    }

    // 4. Kiểm tra & chuẩn hóa cấu hình Cài đặt mới
    let nextConfig = currentConfig;
    let settingsChanged = false;

    if (remoteSettingsData) {
      const cleanRemoteCfg = Storage.sanitizeOtaConfig(remoteSettingsData);
      if (!cleanRemoteCfg.otaBaseUrl && bundledConfig && bundledConfig.otaBaseUrl) {
        cleanRemoteCfg.otaBaseUrl = bundledConfig.otaBaseUrl;
      }
      const oldCfgFp = fingerprintSettings(currentConfig);
      const newCfgFp = fingerprintSettings(cleanRemoteCfg);
      if (oldCfgFp !== newCfgFp) {
        settingsChanged = true;
        nextConfig = cleanRemoteCfg;
      }
    }

    // 5. Lưu bộ nhớ đệm OTA (luôn cập nhật lastCheckedAt)
    const prevCache = Storage.loadOtaCache() || {};
    const contentVersion =
      (remoteManifest && remoteManifest.contentVersion) ||
      (remoteWordsData && remoteWordsData.version) ||
      prevCache.contentVersion ||
      global.HOCTUVUNG_VERSION ||
      "1.1.0";

    const settingsVersion =
      (remoteManifest && remoteManifest.settingsVersion) ||
      (nextConfig && nextConfig.settingsVersion) ||
      prevCache.settingsVersion ||
      global.HOCTUVUNG_VERSION ||
      "1.1.0";

    const latestApkVersion = (remoteManifest && remoteManifest.latestApkVersion) || "";
    const apkReleaseUrl = (remoteManifest && remoteManifest.apkReleaseUrl) || "";
    const releaseNotes = (remoteManifest && remoteManifest.releaseNotes) || "";

    const updatedCache = {
      baseWords: nextBaseWords,
      settingsConfig: nextConfig,
      contentVersion,
      settingsVersion,
      releaseNotes,
      latestApkVersion,
      apkReleaseUrl,
      wordsFingerprint: fingerprintWords(nextBaseWords),
      settingsFingerprint: fingerprintSettings(nextConfig),
      lastCheckedAt: nowIso,
      lastUpdatedAt: (wordsChanged || settingsChanged) ? nowIso : (prevCache.lastUpdatedAt || null),
      sourceUrl: baseUrl
    };

    Storage.saveOtaCache(updatedCache);

    const hasNewerApk = Boolean(
      latestApkVersion &&
      compareSemver(latestApkVersion, global.HOCTUVUNG_VERSION || "1.1.0") > 0
    );

    const changed = wordsChanged || settingsChanged;
    const summaryParts = [];
    if (wordsChanged) {
      const detail = [];
      if (wordDiff.added > 0) detail.push(`+${wordDiff.added} từ mới`);
      if (wordDiff.updated > 0) detail.push(`${wordDiff.updated} từ sửa nghĩa`);
      if (wordDiff.removed > 0) detail.push(`-${wordDiff.removed} từ đã gỡ`);
      summaryParts.push(`Từ vựng: ${detail.length ? detail.join(", ") : `tổng ${wordDiff.total} từ`}`);
    }
    if (settingsChanged) {
      summaryParts.push(`Cài đặt đã cập nhật (${settingsVersion})`);
    }

    return {
      ok: true,
      changed,
      wordsChanged,
      settingsChanged,
      wordDiff,
      hasNewerApk,
      latestApkVersion,
      apkReleaseUrl,
      baseWords: nextBaseWords,
      settingsConfig: nextConfig,
      cache: updatedCache,
      message: changed
        ? `Cập nhật OTA thành công! ${summaryParts.join(" • ")}.`
        : "Dữ liệu từ vựng và Cài đặt đã là bản mới nhất."
    };
  }

  function formatTimeVi(isoStr) {
    if (!isoStr) return "Chưa kiểm tra";
    try {
      const d = new Date(isoStr);
      const hh = String(d.getHours()).padStart(2, "0");
      const mm = String(d.getMinutes()).padStart(2, "0");
      const dd = String(d.getDate()).padStart(2, "0");
      const mo = String(d.getMonth() + 1).padStart(2, "0");
      const yyyy = d.getFullYear();
      return `${hh}:${mm} ngày ${dd}/${mo}/${yyyy}`;
    } catch (_) {
      return isoStr;
    }
  }

  global.HocTuVungOTA = {
    isNativeCapacitor,
    normalizeOtaBaseUrl,
    resolveOtaBaseUrl,
    compareSemver,
    checkAndUpdate,
    formatTimeVi
  };
})(window);
