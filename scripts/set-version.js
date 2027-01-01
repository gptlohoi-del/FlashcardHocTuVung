#!/usr/bin/env node
/**
 * Quy ước đổi phiên bản trước mỗi lần build APK:
 *   npm run version:set -- 1.1.1
 *
 * Tự động cập nhật đồng bộ:
 * - version.json (versionName & versionCode)
 * - package.json
 * - web/js/version.js
 * - web/sw.js (CACHE_NAME)
 * - web/data/ota-manifest.json (latestApkVersion)
 * - android/app/build.gradle (nếu thư mục android/ đã tồn tại)
 */
const fs = require("fs");
const path = require("path");

const newVersion = process.argv[2];
if (!newVersion || !/^\d+\.\d+\.\d+$/.test(newVersion)) {
  console.error("Cách dùng: npm run version:set -- <MAJOR.MINOR.PATCH>");
  console.error("Ví dụ:     npm run version:set -- 1.1.1");
  process.exit(1);
}

const [major, minor, patch] = newVersion.split(".").map(Number);
const versionCode = major * 10000 + minor * 100 + patch;
const root = path.resolve(__dirname, "..");

// 1. version.json
fs.writeFileSync(
  path.join(root, "version.json"),
  JSON.stringify({ versionName: newVersion, versionCode }, null, 2) + "\n",
  "utf8"
);

// 2. package.json
const pkgPath = path.join(root, "package.json");
const pkg = JSON.parse(fs.readFileSync(pkgPath, "utf8"));
pkg.version = newVersion;
fs.writeFileSync(pkgPath, JSON.stringify(pkg, null, 2) + "\n", "utf8");

// 3. web/js/version.js
fs.writeFileSync(
  path.join(root, "web/js/version.js"),
  `// File này được tự động cập nhật bởi scripts/set-version.js\n` +
  `window.HOCTUVUNG_VERSION = "${newVersion}";\n` +
  `window.HOCTUVUNG_VERSION_CODE = ${versionCode};\n`,
  "utf8"
);

// 4. web/sw.js
const swPath = path.join(root, "web/sw.js");
if (fs.existsSync(swPath)) {
  let sw = fs.readFileSync(swPath, "utf8");
  sw = sw.replace(/hoctuvung-cache-v[^"]+/, `hoctuvung-cache-v${newVersion}`);
  fs.writeFileSync(swPath, sw, "utf8");
}

// 5. web/data/ota-manifest.json
const manifestPath = path.join(root, "web/data/ota-manifest.json");
if (fs.existsSync(manifestPath)) {
  const mf = JSON.parse(fs.readFileSync(manifestPath, "utf8"));
  mf.latestApkVersion = newVersion;
  mf.updatedAt = new Date().toISOString();
  fs.writeFileSync(manifestPath, JSON.stringify(mf, null, 2) + "\n", "utf8");
}

// 6. android/app/build.gradle if present
const gradlePath = path.join(root, "android/app/build.gradle");
if (fs.existsSync(gradlePath)) {
  let gradle = fs.readFileSync(gradlePath, "utf8");
  gradle = gradle.replace(/versionCode\s+\d+/, `versionCode ${versionCode}`);
  gradle = gradle.replace(/versionName\s+"[^"]+"/, `versionName "${newVersion}"`);
  fs.writeFileSync(gradlePath, gradle, "utf8");
}

console.log(`Đã cập nhật phiên bản thành công: v${newVersion} (versionCode=${versionCode})`);
console.log(`File APK đầu ra sẽ mang tên: HocTuVung_v${newVersion}.apk`);
