#!/usr/bin/env node
/**
 * Thiết lập địa chỉ nguồn OTA cố định trong web/data/ota-config.json:
 *   npm run ota:set-url -- https://github.com/<tai-khoan>/<ten-repo>
 * hoặc:
 *   npm run ota:set-url -- https://raw.githubusercontent.com/<tai-khoan>/<ten-repo>/main/web/data
 */
const fs = require("fs");
const path = require("path");

let rawUrl = (process.argv[2] || "").trim();
if (!rawUrl) {
  console.error("Cách dùng: npm run ota:set-url -- <URL kho GitHub hoặc thư mục /web/data>");
  process.exit(1);
}

const ghMatch = rawUrl.match(/^https?:\/\/github\.com\/([^/]+)\/([^/]+?)(?:\.git)?(?:\/.*)?$/i);
if (ghMatch) {
  rawUrl = `https://raw.githubusercontent.com/${ghMatch[1]}/${ghMatch[2]}/main/web/data`;
}
rawUrl = rawUrl.replace(/\/+$/, "");

const root = path.resolve(__dirname, "..");
const configPath = path.join(root, "web/data/ota-config.json");
const cfg = JSON.parse(fs.readFileSync(configPath, "utf8"));
cfg.otaBaseUrl = rawUrl;
fs.writeFileSync(configPath, JSON.stringify(cfg, null, 2) + "\n", "utf8");

console.log(`[OK] Đã cấu hình nguồn OTA: ${rawUrl}`);
