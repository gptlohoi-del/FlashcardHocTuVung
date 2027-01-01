# HOCTUVUNG — Ứng dụng Học Từ Vựng Tiếng Anh (Web PWA + Android 12+ APK + OTA)

Ứng dụng học từ vựng dùng chung **một mã nguồn duy nhất** cho cả **Web (GitHub Pages / PWA)** và **Android 12+ APK (`minSdkVersion = 31`)**, tối ưu giao diện 1 màn hình (One-View) với chữ lớn, màu nền dịu mắt cho người cao tuổi, nay tích hợp **Cập nhật OTA trực tiếp từ GitHub**.

---

## 1. Tính năng chính đã tích hợp

- **Nền tảng & phân phối**
  - Dùng chung thư mục `web/` cho GitHub Pages (PWA chạy offline) và Capacitor Android 12+ (`minSdkVersion = 31`).
  - Quy ước đổi phiên bản chuẩn (`npm run version:set -- 1.1.1`) giúp file APK luôn xuất đúng tên `HocTuVung_v<phiên_bản>.apk` (ví dụ `HocTuVung_v1.2.0.apk`).
  - Một ảnh vuông gốc độ phân giải cao `assets/icon-master.png` dùng chung cho Web/PWA và Adaptive Icon Android 12+.
- **Cập nhật OTA (Từ vựng mới & phần Cài đặt — không cần cài lại APK)**
  - Tự động tải bộ từ gốc mới (`web/data/base-words.json`) và cấu hình Cài đặt (`web/data/ota-config.json`) từ GitHub qua mạng.
  - Cập nhật được các mức cỡ chữ (`fontScales`), màu nền (`themes`), tốc độ đọc chậm (`slowRates`), mẫu đường dẫn 3 trang nghe (`contextLinks`), gợi ý cài đặt mặc định (`defaults`) và thông báo hiển thị trong mục Cài đặt (`notice`).
  - **An toàn dữ liệu cá nhân:** OTA không bao giờ xóa từ người dùng tự thêm, không làm mất trạng thái Đã thuộc/Chưa thuộc và không tự ý ghi đè cỡ chữ/màu nền đang dùng (có nút riêng **Áp dụng cài đặt gợi ý mới**).
  - Hỗ trợ kiểm tra tự động khi mở app, bấm cập nhật thủ công, dán trực tiếp link kho GitHub và nút **Khôi phục về bản gốc cài đặt**.
- **Giao diện One-View cho người cao tuổi**
  - Bố cục 1 màn hình, thẻ từ ở giữa, cụm nút ngón cái kích thước lớn, khoảng cách rộng ở nửa dưới (`Nghe 1x`, `Chậm 0.7x`, `Lật thẻ`, `Từ trước`, `Từ tiếp theo`).
  - Cỡ chữ áp dụng tức thì kèm **Khung xem trước**; 3 chế độ nền giảm chói (Kem dịu mắt, Trắng rõ nét, Tối dịu mắt); công tắc lọc nhanh **Chưa thuộc**.
- **Nghe & ngữ cảnh**
  - Đọc trực tiếp trên máy (Android Native TTS + Web Speech API) với tốc độ `1x` và chậm `~0.7x`.
  - 3 liên kết nghe bản xứ chuẩn mẫu URL (**PlayPhrase**, **Forvo**, **YouGlish**) mở ngay dạng cửa sổ phủ trong ứng dụng (Chrome Custom Tabs trên Android có nút **✕** đóng nhanh quay lại thẻ từ, và cửa sổ pop-up nổi trên máy tính), kèm cảnh báo nhẹ khi mạng yếu/ngoại tuyến.
- **Dữ liệu & đồng bộ**
  - Thêm từ mới chống trùng tức thì, sửa/xóa nhanh, tách biệt Từ gốc / Từ tự thêm, xuất riêng từ thêm, xuất gộp `base-words.json` cho GitHub và nhập/khôi phục từ `.json`, `.csv`, `.txt`.

---

## 2. Đưa dự án lên GitHub, bật Web Pages & tạo APK v1.2.0

1. Giải nén file `HocTuVung_v1.2.0_project.zip` để có thư mục `hoctuvung/`.
2. Tạo kho lưu trữ (Repository) **Public** trên GitHub (ví dụ `hoctuvung`) — *lưu ý: chọn Public để điện thoại có thể tải OTA trực tiếp không cần đăng nhập*.
3. Đẩy mã nguồn lên nhánh `main`:
   ```bash
   cd hoctuvung
   git init
   git add .
   git commit -m "Khoi tao HocTuVung v1.2.0 ho tro OTA"
   git branch -M main
   git remote add origin https://github.com/<ten-tai-khoan>/hoctuvung.git
   git push -u origin main
   ```
4. **Bật Web (GitHub Pages):** Vào **Settings → Pages → Source** chọn **GitHub Actions**, sau đó chạy workflow **Deploy Web PWA to GitHub Pages**.
5. **Tạo file `HocTuVung_v1.2.0.apk`:** Vào tab **Actions → Build Android 12+ APK (HocTuVung) → Run workflow**.
   - Workflow sẽ **tự động gắn địa chỉ OTA** của chính kho GitHub bạn đang chạy vào bên trong file APK, nên cài APK xong là bấm cập nhật OTA được ngay mà không cần cấu hình thêm!

---

## 3. Cách phát hành cập nhật OTA (từ mới & Cài đặt) mà KHÔNG cần build lại APK

Khi đã cài `HocTuVung_v1.2.0.apk` lên điện thoại của người thân, sau này bạn chỉ cần cập nhật file trên GitHub:

1. **Cập nhật từ mới:**
   - Cách nhanh nhất: trên app chọn **Dữ liệu → Xuất file → Tải `base-words.json` chuẩn GitHub**, sau đó thay file này vào `web/data/base-words.json` trên GitHub.
   - Hoặc sửa trực tiếp file `web/data/base-words.json` ngay trên giao diện web của GitHub.
2. **Cập nhật phần Cài đặt (nếu muốn):**
   - Sửa file `web/data/ota-config.json` trên GitHub (ví dụ thêm cỡ chữ mới vào `fontScales`, đổi tốc độ chậm `slowRates`, chỉnh `defaults`, thêm thông báo vào `notice`, hoặc sửa mẫu URL `contextLinks`).
3. **(Khuyên dùng) Ghi số phiên bản & ghi chú cập nhật:**
   - Nếu thao tác trên máy tính, chạy:
     ```bash
     npm run ota:bump -- "Bổ sung 40 từ giao tiếp đi chợ"
     git add web/data/
     git commit -m "OTA: bo sung tu moi"
     git push origin main
     ```
   - Hoặc sửa trực tiếp `contentVersion` / `settingsVersion` / `releaseNotes` trong `web/data/ota-manifest.json` trên web GitHub. *(Kể cả khi bạn quên sửa `ota-manifest.json`, ứng dụng vẫn tự so sánh nội dung thực tế của `base-words.json` và `ota-config.json` để nhận biết và tải bản mới!)*
4. **Trên điện thoại / Web:**
   - Lần mở app tiếp theo (khi có Wi-Fi/4G), ứng dụng tự kiểm tra nền và cập nhật OTA trong vài giây; hoặc mở **⚙️ Cài đặt → 🔄 Kiểm tra & Cập nhật OTA ngay**.

---

## 4. Khi nào mới cần build lại file APK mới?

Chỉ khi bạn sửa giao diện lớn, đổi icon hoặc nâng cấp tính năng native (HTML/CSS/JS). Lúc đó bạn tăng phiên bản APK theo quy ước:
```bash
npm run version:set -- 1.2.0
git add .
git commit -m "Phat hanh APK v1.2.0"
git tag v1.2.0
git push origin main --tags
```
GitHub Actions sẽ tự động tạo `HocTuVung_v1.2.0.apk` kèm trong mục **Releases**, và các máy đang cài v1.2.0 cũng sẽ thấy thông báo nhẹ trong mục Cài đặt khi có APK mới hơn.
