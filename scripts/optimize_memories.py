"""
Downscales any source photo in src/assets/memories/ whose longest edge
exceeds MAX_EDGE. Each photo is mapped onto a fixed ~2.1 x 1.5 world-unit
plane in the museum — anything beyond ~1600px on the long edge is pixels
the GPU has to decode, upload, and build a mipmap chain for, that never
actually show up on screen. This is the root cause behind the "hitch
when moving past photo frames" fixed in TexturePreloader.jsx: the fix
there makes the upload happen at a better *time*, this script makes the
upload cheaper in the first place.

Run once, review the results, then commit:
    python3 scripts/optimize_memories.py

Originals are backed up alongside each file as <name>.orig<ext> the
first time a file is touched, so this is safe to re-run.
"""
import os
from PIL import Image

MEMORIES_DIR = os.path.join(os.path.dirname(__file__), "..", "src", "assets", "memories")
MAX_EDGE = 1600

def main():
    for filename in sorted(os.listdir(MEMORIES_DIR)):
        if not filename.lower().endswith((".jpg", ".jpeg", ".jfif", ".png", ".webp")):
            continue
        path = os.path.join(MEMORIES_DIR, filename)
        with Image.open(path) as im:
            w, h = im.size
            long_edge = max(w, h)
            if long_edge <= MAX_EDGE:
                print(f"skip  {filename} ({w}x{h}, already small enough)")
                continue

            scale = MAX_EDGE / long_edge
            new_size = (round(w * scale), round(h * scale))

            backup_path = path + ".orig"
            if not os.path.exists(backup_path):
                im.save(backup_path)

            resized = im.convert("RGBA" if im.mode == "RGBA" else "RGB")
            resized = resized.resize(new_size, Image.LANCZOS)
            save_kwargs = {"optimize": True}
            if filename.lower().endswith((".jpg", ".jpeg", ".jfif")):
                save_kwargs["quality"] = 85
            resized.save(path, **save_kwargs)
            print(f"resize {filename}: {w}x{h} -> {new_size[0]}x{new_size[1]}")

if __name__ == "__main__":
    main()
