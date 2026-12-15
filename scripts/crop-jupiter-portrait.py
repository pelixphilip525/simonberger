"""Crop gray wall from Jupiter_web.jpg; keep black framed portrait only."""
from pathlib import Path

import numpy as np
from PIL import Image

src = Path(r"E:\Share Work\SimonBerger\images\WORKS\Jupiter_web.jpg")
dst = Path(r"E:\Share Work\SimonBerger\images\WORKS\Jupiter_portrait_crop.jpg")

im = Image.open(src).convert("RGB")
arr = np.asarray(im)
h, w = arr.shape[:2]
gray = arr.mean(axis=2)

# Wall is flat light gray; artwork has dark frame + high local variance.
dark = gray < 90
row_dark = dark.sum(axis=1)
col_dark = dark.sum(axis=0)
row_thresh = max(30, int(0.015 * w))
col_thresh = max(30, int(0.015 * h))
rows = np.where(row_dark > row_thresh)[0]
cols = np.where(col_dark > col_thresh)[0]

top, bottom = int(rows[0]), int(rows[-1])
left, right = int(cols[0]), int(cols[-1])

# Small inset so we stay on the frame edge, not the cast shadow fringe.
pad = 4
top = max(0, top + pad)
left = max(0, left + pad)
bottom = min(h - 1, bottom - pad)
right = min(w - 1, right - pad)

cropped = im.crop((left, top, right + 1, bottom + 1))
cropped.save(dst, quality=92, optimize=True)
print(f"source={w}x{h}")
print(f"crop=({left},{top})-({right},{bottom}) -> {cropped.size[0]}x{cropped.size[1]}")
print(f"wrote {dst}")
