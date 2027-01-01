#!/usr/bin/env node
/**
 * Cấu hình dự án Android sau khi chạy `npx cap add android`:
 * 1. Thiết lập minSdkVersion = 31 (Android 12+), compileSdkVersion = 34, targetSdkVersion = 34
 * 2. Đồng bộ versionName & versionCode từ version.json
 * 3. Đặt tên file APK đầu ra đúng chuẩn: HocTuVung_v<versionName>.apk
 * 4. Sao chép bộ icon đồng nhất (Adaptive Icon Android 12+) từ android-config/res/
 * 5. Bổ sung <queries> cho TTS & trình duyệt trong AndroidManifest.xml (bắt buộc trên Android 12+)
 */
const fs = require("fs");
const path = require("path");

const root = path.resolve(__dirname, "..");
const androidDir = path.join(root, "android");

if (!fs.existsSync(androidDir)) {
  console.error("Chưa thấy thư mục android/. Hãy chạy: npx cap add android");
  process.exit(1);
}

const versionInfo = JSON.parse(fs.readFileSync(path.join(root, "version.json"), "utf8"));
const { versionName, versionCode } = versionInfo;

// 1. Patch android/variables.gradle -> minSdkVersion = 31 (Android 12+)
const varsPath = path.join(androidDir, "variables.gradle");
if (fs.existsSync(varsPath)) {
  let vars = fs.readFileSync(varsPath, "utf8");
  vars = vars.replace(/minSdkVersion\s*=\s*\d+/, "minSdkVersion = 31");
  vars = vars.replace(/compileSdkVersion\s*=\s*\d+/, "compileSdkVersion = 34");
  vars = vars.replace(/targetSdkVersion\s*=\s*\d+/, "targetSdkVersion = 34");
  fs.writeFileSync(varsPath, vars, "utf8");
  console.log("[OK] Đã cấu hình minSdkVersion = 31 (Android 12+).");
}

// 2. Patch android/app/build.gradle -> version & HocTuVung_v<version>.apk output name
const appGradlePath = path.join(androidDir, "app/build.gradle");
if (fs.existsSync(appGradlePath)) {
  let gradle = fs.readFileSync(appGradlePath, "utf8");
  gradle = gradle.replace(/versionCode\s+\d+/, `versionCode ${versionCode}`);
  gradle = gradle.replace(/versionName\s+"[^"]+"/, `versionName "${versionName}"`);

  const marker = "// HOCTUVUNG_APK_NAMING";
  if (!gradle.includes(marker)) {
    const namingBlock = `
    ${marker}
    applicationVariants.all { variant ->
        variant.outputs.all { output ->
            outputFileName = "HocTuVung_v\${variant.versionName}.apk"
        }
    }
`;
    gradle = gradle.replace(/buildTypes\s*\{/, `${namingBlock}\n    buildTypes {`);
  }
  fs.writeFileSync(appGradlePath, gradle, "utf8");
  console.log(`[OK] Đã đặt tên APK đầu ra: HocTuVung_v${versionName}.apk (versionCode=${versionCode}).`);
}

// 3. Copy unified adaptive icons from android-config/res into android/app/src/main/res
function copyRecursive(src, dest) {
  if (!fs.existsSync(src)) return;
  fs.mkdirSync(dest, { recursive: true });
  for (const entry of fs.readdirSync(src, { withFileTypes: true })) {
    const srcPath = path.join(src, entry.name);
    const destPath = path.join(dest, entry.name);
    if (entry.isDirectory()) {
      copyRecursive(srcPath, destPath);
    } else {
      fs.copyFileSync(srcPath, destPath);
    }
  }
}

copyRecursive(
  path.join(root, "android-config/res"),
  path.join(androidDir, "app/src/main/res")
);
console.log("[OK] Đã đồng bộ bộ icon Adaptive Android 12+.");

// 4. Patch AndroidManifest.xml for Android 12+ TTS & external links
const manifestPath = path.join(androidDir, "app/src/main/AndroidManifest.xml");
if (fs.existsSync(manifestPath)) {
  let manifest = fs.readFileSync(manifestPath, "utf8");
  if (!manifest.includes("ACCESS_NETWORK_STATE")) {
    manifest = manifest.replace(
      "<application",
      '    <uses-permission android:name="android.permission.ACCESS_NETWORK_STATE" />\n\n    <application'
    );
  }
  if (!manifest.includes("android.intent.action.TTS_SERVICE")) {
    const queriesBlock = `    <queries>
        <intent>
            <action android:name="android.intent.action.TTS_SERVICE" />
        </intent>
        <intent>
            <action android:name="android.intent.action.VIEW" />
            <data android:scheme="https" />
        </intent>
        <intent>
            <action android:name="android.support.customtabs.action.CustomTabsService" />
        </intent>
    </queries>

`;
    manifest = manifest.replace("<application", `${queriesBlock}    <application`);
  }
  fs.writeFileSync(manifestPath, manifest, "utf8");
  console.log("[OK] Đã bổ sung quyền mạng và <queries> TTS cho Android 12+.");
}

// 5. Tránh thanh trạng thái (Status bar / tai thỏ) đè lên hàng nút Thêm / Dữ liệu / Cài đặt trên Android 12–15
const stylesPath = path.join(androidDir, "app/src/main/res/values/styles.xml");
if (fs.existsSync(stylesPath)) {
  let stylesXml = fs.readFileSync(stylesPath, "utf8");
  if (!stylesXml.includes("android:fitsSystemWindows")) {
    stylesXml = stylesXml.replace(
      /<style name="AppTheme\.NoActionBar"[^>]*>/,
      `$&
        <item name="android:fitsSystemWindows">true</item>
        <item name="android:statusBarColor">#1B6B5A</item>`
    );
    fs.writeFileSync(stylesPath, stylesXml, "utf8");
    console.log("[OK] Đã bật fitsSystemWindows=true để thanh trạng thái không che nút trên cùng.");
  }
}
