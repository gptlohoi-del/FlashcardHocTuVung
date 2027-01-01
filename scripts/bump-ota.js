#!/usr/bin/env node
/**
 * Tăng phiên bản dữ liệu OTA (từ vựng + Cài đặt) mà KHÔNG cần build lại APK:
 *   npm run ota:bump -- "Bổ sung 50 từ giao tiếp đi chợ"
 *
 * Tự động tăng số patch của contentVersion & settingsVersion và ghi thời gian cập nhật mới
 * vào web/data/ota-manifest.json, web/data/ota-config.json và web/data/base-words.json.
 */
const fs = require("fs");
const path = require("path");

const releaseNotes = process.argv.slice(2).join(" ").trim();
const root = path.resolve(__dirname, "..");

function bumpPatch(ver) {
  const parts = String(ver || "1.1.0").split(".").map((n) => parseInt(n, 10) || 0);
  return `${parts[0] || 1}.${parts[1] || 0}.${(parts[2] || 0) + 1}`;
}

const today = new Date().toISOString().slice(0, 10);
const nowIso = new Date().toISOString();

const manifestPath = path.join(root, "web/data/ota-manifest.json");
const configPath = path.join(root, "web/data/ota-config.json");
const wordsPath = path.join(root, "web/data/base-words.json");

const manifest = JSON.parse(fs.readFileSync(manifestPath, "utf8"));
const config = JSON.parse(fs.readFileSync(configPath, "utf8"));
const words = JSON.parse(fs.readFileSync(wordsPath, "utf8"));

const nextContentVer = bumpPatch(manifest.contentVersion);
const nextSettingsVer = bumpPatch(manifest.settingsVersion);

manifest.contentVersion = nextContentVer;
manifest.settingsVersion = nextSettingsVer;
manifest.updatedAt = nowIso;
if (releaseNotes) {
  manifest.releaseNotes = releaseNotes;
}

config.settingsVersion = nextSettingsVer;
config.updatedAt = today;

words.version = nextContentVer;
words.updatedAt = today;

fs.writeFileSync(manifestPath, JSON.stringify(manifest, null, 2) + "\n", "utf8");
fs.writeFileSync(configPath, JSON.stringify(config, null, 2) + "\n", "utf8");
fs.writeFileSync(wordsPath, JSON.stringify(words, null, 2) + "\n", "utf8");

console.log(`[OK] Đã tăng phiên bản OTA -> Từ vựng: v${nextContentVer} (${(words.words || []).length} từ), Cài đặt: v${nextSettingsVer}`);
console.log("Hãy đẩy (git push) lên nhánh main của GitHub để người dùng nhận cập nhật OTA ngay lập tức.");
