# HOCTUVUNG — Ứng dụng Học Từ Vựng Tiếng Anh (Web PWA + Android 12+ APK)

Ứng dụng học từ vựng dùng chung **một mã nguồn duy nhất** cho cả **Web (GitHub Pages / PWA)** và **Android 12+ APK (`minSdkVersion = 31`)**, tối ưu giao diện 1 màn hình (One-View) với chữ lớn, màu nền dịu mắt cho người cao tuổi.

---

## 1. Tính năng chính đã tích hợp

- **Nền tảng & phân phối**
  - Dùng chung thư mục `web/` cho GitHub Pages (PWA cài ra màn hình chính, chạy offline) và Capacitor Android 12+ (`minSdkVersion = 31`).
  - Quy ước đổi phiên bản chuẩn (`npm run version:set -- 1.0.1`) giúp file APK luôn xuất đúng tên `HocTuVung_v<phiên_bản>.apk` (ví dụ `HocTuVung_v1.0.0.apk`).
  - Một ảnh vuông gốc độ phân giải cao `assets/icon-master.png` dùng chung cho Web/PWA và Adaptive Icon của Android 12+.
- **Giao diện One-View cho người cao tuổi**
  - Bố cục 1 màn hình cố định, thẻ từ ở giữa, cụm nút thao tác bằng ngón cái kích thước lớn, khoảng cách rộng ở nửa dưới (`Nghe 1x`, `Chậm 0.7x`, `Lật thẻ`, `Từ trước`, `Từ tiếp theo`).
  - 5 mức cỡ chữ trong **Cài đặt**, áp dụng tức thì lên giao diện kèm **Khung xem trước**.
  - 3 chế độ nền giảm chói: **Kem dịu mắt**, **Trắng rõ nét (tương phản cao)**, **Tối dịu mắt**.
  - Công tắc lọc nhanh **Chỉ xem Chưa thuộc** và nút đánh dấu **Đã thuộc / Chưa thuộc** ngay trên thẻ.
- **Nghe & ngữ cảnh**
  - Đọc trực tiếp trên máy (Android Native TTS qua Capacitor + Web Speech API trên trình duyệt) với 2 tốc độ: **1x** và **Chậm (~0.7x)**.
  - 3 liên kết nghe bản xứ chuẩn mẫu URL cho từng từ/cụm từ: **PlayPhrase**, **Forvo**, **YouGlish** kèm cảnh báo nhẹ khi mạng yếu/ngoại tuyến.
- **Dữ liệu & đồng bộ**
  - Thêm từ mới kèm kiểm tra trùng theo thời gian thực; sửa/xóa nhanh.
  - Tách biệt **Từ gốc** (`web/data/base-words.json`) và **Từ tự thêm** (lưu trên máy).
  - Hỗ trợ xuất riêng phần từ thêm mới (JSON/CSV), xuất gộp file chuẩn `base-words.json` cập nhật lên GitHub, xuất sao lưu đầy đủ và nhập/khôi phục từ file `.json`, `.csv`, `.txt` hoặc dán nhanh hàng loạt.

---

## 2. Đưa dự án lên GitHub & bật Web (GitHub Pages)

1. Giải nén file ZIP để có thư mục `hoctuvung/`.
2. Tạo kho lưu trữ (Repository) mới trên GitHub (ví dụ đặt tên là `hoctuvung`).
3. Đẩy toàn bộ nội dung bên trong thư mục `hoctuvung/` lên nhánh `main`:
   ```bash
   cd hoctuvung
   git init
   git add .
   git commit -m "Khoi tao du an HocTuVung v1.0.0"
   git branch -M main
   git remote add origin https://github.com/<ten-tai-khoan>/hoctuvung.git
   git push -u origin main
   ```
4. Bật GitHub Pages:
   - Vào **Settings → Pages → Build and deployment → Source**, chọn **GitHub Actions**.
   - Vào tab **Actions → Deploy Web PWA to GitHub Pages → Run workflow**. Sau khoảng 1 phút, bạn sẽ có đường dẫn web chạy trực tiếp trên điện thoại và máy tính.

---

## 3. Tự động tạo file APK Android 12+ ngay trên GitHub (không cần cài Android Studio)

1. Vào tab **Actions** trên GitHub → chọn workflow **Build Android 12+ APK (HocTuVung)**.
2. Bấm **Run workflow** → chờ khoảng 3–5 phút.
3. Khi chạy xong, bấm vào lượt chạy đó, kéo xuống mục **Artifacts** để tải file `HocTuVung_v1.0.0.apk` về cài lên điện thoại Android 12+.

### Quy ước tăng phiên bản trước mỗi lần build APK mới (tránh cài đè nhầm)
Trước khi build bản mới, bạn chạy 1 lệnh duy nhất:
```bash
npm run version:set -- 1.0.1
git add .
git commit -m "Cap nhat phien ban v1.0.1"
git tag v1.0.1
git push origin main --tags
```
Khi đẩy tag `v1.0.1`, GitHub Actions sẽ tự động build ra **`HocTuVung_v1.0.1.apk`** và đính kèm sẵn trong mục **Releases** của kho GitHub.

---

## 4. Cách thay đổi bộ icon đồng nhất

Nếu muốn thay biểu tượng ứng dụng:
1. Thay ảnh vuông 1024×1024 của bạn vào đường dẫn `assets/icon-master.png`.
2. Chạy lệnh:
   ```bash
   python3 scripts/generate-icons.py
   ```
3. Đẩy lên GitHub để cập nhật đồng loạt cả Web/PWA lẫn icon thích ứng Android 12+.

---

## 5. Cách nạp từ mới hàng loạt & cập nhật lên GitHub

- **Cách 1 (trên điện thoại/Web):** Mở file mẫu `mau_tu_vung_hoctuvung.csv` (hoặc `templates/mau_tu_vung.txt`), dán danh sách `từ mới + nghĩa + ghi chú` vào → mở app **HocTuVung → Dữ liệu → Nhập / Khôi phục** để chọn file hoặc dán trực tiếp.
- **Cách 2 (cập nhật bộ từ gốc cho mọi người dùng trên GitHub):** Trong app bấm **Dữ liệu → Xuất file → Tải `base-words.json` chuẩn GitHub**, sau đó thay file này vào `web/data/base-words.json` trên kho GitHub rồi đẩy (commit) lên.
