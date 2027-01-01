(function (global) {
  "use strict";

  const DEFAULT_TEMPLATES = {
    playphrase: "https://www.playphrase.me/#/search?q={plus}&pos=1&language=en",
    forvo: "https://forvo.com/search/{encoded}/",
    youglish: "https://youglish.com/pronounce/{underscore}/english"
  };

  let activeTemplates = { ...DEFAULT_TEMPLATES };

  function setTemplates(customTemplates) {
    if (!customTemplates || typeof customTemplates !== "object") return;
    activeTemplates = {
      playphrase: typeof customTemplates.playphrase === "string" && customTemplates.playphrase.startsWith("https://")
        ? customTemplates.playphrase
        : DEFAULT_TEMPLATES.playphrase,
      forvo: typeof customTemplates.forvo === "string" && customTemplates.forvo.startsWith("https://")
        ? customTemplates.forvo
        : DEFAULT_TEMPLATES.forvo,
      youglish: typeof customTemplates.youglish === "string" && customTemplates.youglish.startsWith("https://")
        ? customTemplates.youglish
        : DEFAULT_TEMPLATES.youglish
    };
  }

  function cleanPhrase(phrase) {
    return String(phrase || "").trim().replace(/\s+/g, " ");
  }

  function fillTemplate(template, phrase) {
    const cleaned = cleanPhrase(phrase);
    const plusJoined = cleaned.split(" ").map(encodeURIComponent).join("+");
    const underscoreJoined = cleaned.split(" ").map(encodeURIComponent).join("_");
    const encoded = encodeURIComponent(cleaned);
    return template
      .replace(/\{plus\}/g, plusJoined)
      .replace(/\{underscore\}/g, underscoreJoined)
      .replace(/\{encoded\}/g, encoded);
  }

  // PlayPhrase: https://www.playphrase.me/#/search?q=<tu_noi_dau_cong>&pos=1&language=en
  function buildPlayPhraseUrl(phrase) {
    return fillTemplate(activeTemplates.playphrase, phrase);
  }

  // Forvo: https://forvo.com/search/<tu_ma_hoa_url>/
  function buildForvoUrl(phrase) {
    return fillTemplate(activeTemplates.forvo, phrase);
  }

  // YouGlish: https://youglish.com/pronounce/<tu_noi_gach_duoi>/english
  function buildYouGlishUrl(phrase) {
    return fillTemplate(activeTemplates.youglish, phrase);
  }

  function buildAllLinks(phrase) {
    return {
      playphrase: buildPlayPhraseUrl(phrase),
      forvo: buildForvoUrl(phrase),
      youglish: buildYouGlishUrl(phrase)
    };
  }

  function getNetworkStatus() {
    if (typeof navigator === "undefined") {
      return { state: "ok", message: "" };
    }
    if (!navigator.onLine) {
      return {
        state: "offline",
        message: "Đang ngoại tuyến (không có mạng): 3 trang nghe thực tế cần có Internet. Bạn vẫn dùng nút Nghe (1x) / Đọc chậm (0.7x) trên máy bình thường."
      };
    }
    const conn = navigator.connection || navigator.mozConnection || navigator.webkitConnection;
    if (conn) {
      const slowTypes = ["slow-2g", "2g", "3g"];
      const isSlow = slowTypes.includes(conn.effectiveType) || conn.saveData === true || (typeof conn.downlink === "number" && conn.downlink > 0 && conn.downlink < 1.2);
      if (isSlow) {
        return {
          state: "weak",
          message: "Mạng đang yếu: các trang nghe thực tế có thể tải chậm. Nút Nghe trên máy luôn phản hồi ngay lập tức."
        };
      }
    }
    return {
      state: "ok",
      message: "Cần kết nối mạng để mở PlayPhrase, Forvo, YouGlish (nếu mạng yếu có thể tải hơi chậm)."
    };
  }

  global.HocTuVungLinks = {
    setTemplates,
    buildPlayPhraseUrl,
    buildForvoUrl,
    buildYouGlishUrl,
    buildAllLinks,
    getNetworkStatus
  };
})(window);
