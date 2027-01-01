#!/usr/bin/env python3
"""
Tạo lại toàn bộ bộ icon Web/PWA và Adaptive Icon Android 12+ từ 1 ảnh vuông gốc:
  assets/icon-master.png (khuyên dùng 1024x1024px)

Cách chạy:
  python3 scripts/generate-icons.py
"""
import os
from PIL import Image, ImageDraw

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
MASTER = os.path.join(ROOT, "assets", "icon-master.png")
WEB_ICONS = os.path.join(ROOT, "web", "icons")
ANDROID_RES = os.path.join(ROOT, "android-config", "res")

if not os.path.exists(MASTER):
    raise SystemExit("Không tìm thấy assets/icon-master.png")

img = Image.open(MASTER).convert("RGBA")
if img.width != img.height:
    side = min(img.width, img.height)
    left = (img.width - side) // 2
    top = (img.height - side) // 2
    img = img.crop((left, top, left + side, top + side))

os.makedirs(WEB_ICONS, exist_ok=True)
for fname, sz in [
    ("icon-192.png", 192),
    ("icon-512.png", 512),
    ("icon-maskable-512.png", 512),
    ("apple-touch-icon.png", 180),
    ("favicon.png", 64),
]:
    img.resize((sz, sz), Image.LANCZOS).save(os.path.join(WEB_ICONS, fname), "PNG")

def make_circle(sq):
    sz = sq.size[0]
    mask = Image.new("L", (sz, sz), 0)
    ImageDraw.Draw(mask).ellipse([0, 0, sz - 1, sz - 1], fill=255)
    out = Image.new("RGBA", (sz, sz), (0, 0, 0, 0))
    out.paste(sq, (0, 0), mask)
    return out

def make_adaptive_foreground(src, fg_sz):
    # Đặt ảnh vào vùng an toàn 66% để Android 12+ bo tròn/vuông không bị cắt mất nội dung
    canvas = Image.new("RGBA", (fg_sz, fg_sz), (0, 0, 0, 0))
    inner = int(fg_sz * 0.68)
    resized = src.resize((inner, inner), Image.LANCZOS)
    offset = (fg_sz - inner) // 2
    canvas.paste(resized, (offset, offset), resized)
    return canvas

for density, (legacy_sz, fg_sz) in {
    "mdpi": (48, 108),
    "hdpi": (72, 162),
    "xhdpi": (96, 216),
    "xxhdpi": (144, 324),
    "xxxhdpi": (192, 432),
}.items():
    out_dir = os.path.join(ANDROID_RES, f"mipmap-{density}")
    os.makedirs(out_dir, exist_ok=True)
    sq = img.resize((legacy_sz, legacy_sz), Image.LANCZOS)
    sq.save(os.path.join(out_dir, "ic_launcher.png"), "PNG")
    make_circle(sq).save(os.path.join(out_dir, "ic_launcher_round.png"), "PNG")
    make_adaptive_foreground(img, fg_sz).save(os.path.join(out_dir, "ic_launcher_foreground.png"), "PNG")

print("Đã tạo lại đầy đủ icon Web/PWA và Android 12+ từ assets/icon-master.png!")
