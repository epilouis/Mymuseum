"""
(Re)generates soft, warm gradient placeholder photos into
src/assets/memories/, in case you want a clean slate before dropping in
your own photos.

Usage: python3 scripts/generate_placeholders.py [count]
Output: src/assets/memories/memory-01.jpg ... memory-NN.jpg

These are picked up automatically — no code changes needed. To use your
own photos, just add/replace files in that folder (any filename, any
common image format).
"""
import os
import random
import sys
from PIL import Image, ImageDraw, ImageFilter, ImageFont

OUT_DIR = os.path.join(os.path.dirname(__file__), "..", "src", "assets", "memories")
os.makedirs(OUT_DIR, exist_ok=True)

W, H = 1200, 860
COUNT = int(sys.argv[1]) if len(sys.argv) > 1 else 7

PALETTE_PAIRS = [
    ((70, 55, 60), (25, 20, 24)),
    ((80, 60, 45), (28, 22, 20)),
    ((60, 65, 75), (20, 22, 28)),
    ((85, 55, 55), (30, 18, 20)),
    ((55, 60, 55), (18, 22, 20)),
    ((75, 65, 50), (26, 22, 18)),
    ((65, 50, 60), (22, 18, 24)),
]

def lerp(a, b, t):
    return tuple(int(a[i] + (b[i] - a[i]) * t) for i in range(3))

def make_image(idx, top, bottom, label):
    img = Image.new("RGB", (W, H), top)
    px = img.load()
    for y in range(H):
        t = y / H
        color = lerp(top, bottom, t)
        for x in range(0, W, 4):
            for dx in range(4):
                if x + dx < W:
                    px[x + dx, y] = color

    vignette = Image.new("L", (W, H), 0)
    vd = ImageDraw.Draw(vignette)
    vd.ellipse([-W * 0.3, -H * 0.3, W * 1.3, H * 1.3], fill=255)
    vignette = vignette.filter(ImageFilter.GaussianBlur(180))
    dark = Image.new("RGB", (W, H), (5, 4, 6))
    img = Image.composite(img, dark, vignette)

    random.seed(idx)
    grain = Image.effect_noise((W, H), 18).convert("L")
    img = Image.blend(img, Image.merge("RGB", (grain, grain, grain)), 0.035)

    draw = ImageDraw.Draw(img)
    try:
        font = ImageFont.truetype("/usr/share/fonts/truetype/dejavu/DejaVuSerif-Italic.ttf", 40)
    except OSError:
        font = ImageFont.load_default()
    text = f"— {label} —"
    bbox = draw.textbbox((0, 0), text, font=font)
    tw, th = bbox[2] - bbox[0], bbox[3] - bbox[1]
    draw.text(((W - tw) / 2, (H - th) / 2 - 10), text, font=font, fill=(220, 205, 180, 255))

    sub = "replace this file with your own photo"
    try:
        font2 = ImageFont.truetype("/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf", 18)
    except OSError:
        font2 = ImageFont.load_default()
    bbox2 = draw.textbbox((0, 0), sub, font=font2)
    tw2 = bbox2[2] - bbox2[0]
    draw.text(((W - tw2) / 2, (H + th) / 2 + 18), sub, font=font2, fill=(150, 140, 125))

    img = img.filter(ImageFilter.GaussianBlur(0.6))
    img.save(os.path.join(OUT_DIR, f"memory-{idx:02d}.jpg"), quality=88)

for i in range(1, COUNT + 1):
    top, bottom = PALETTE_PAIRS[(i - 1) % len(PALETTE_PAIRS)]
    make_image(i, top, bottom, f"memory {i:02d}")

print(f"Wrote {COUNT} placeholder images to {OUT_DIR}")
