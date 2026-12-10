"""Cut the generated 5x5 asset grid into the 25 files the site uses.

Usage:
    pip install pillow numpy scipy
    python tools/slice_assets.py path/to/grid.png

Writes the pieces into the assets/ folder next to this tools/ folder.
White backgrounds are made transparent, except for the two textures (cells 24 and 25).
"""
import json
import sys
from pathlib import Path

import numpy as np
from PIL import Image
from scipy import ndimage

ROOT = Path(__file__).resolve().parent.parent
ASSETS = ROOT / "assets"
PROMPT = ASSETS / "asset-grid-prompt.json"

# How close to pure white a pixel must be to become transparent (0-255).
WHITE_CUTOFF = 238
# Trim this fraction off each cell edge, in case the grid isn't perfectly even.
INSET = 0.02


def knock_out_white(img: Image.Image) -> Image.Image:
    img = img.convert("RGBA")
    px = img.load()
    w, h = img.size
    for y in range(h):
        for x in range(w):
            r, g, b, a = px[x, y]
            lo = min(r, g, b)
            if lo >= WHITE_CUTOFF:
                px[x, y] = (r, g, b, 0)
            elif lo >= WHITE_CUTOFF - 25:  # soft edge
                fade = int(255 * (WHITE_CUTOFF - lo) / 25)
                px[x, y] = (r, g, b, min(a, fade))
    # keep the main object plus anything close to it; drop slivers of neighbouring cells
    a = np.array(img)
    mask = a[:, :, 3] > 40
    grown = ndimage.binary_dilation(mask, iterations=6)
    labels, n = ndimage.label(grown)
    if n > 1:
        sizes = ndimage.sum(mask, labels, range(1, n + 1))
        keep = labels == (int(np.argmax(sizes)) + 1)
        a[~keep, 3] = 0
        img = Image.fromarray(a)
    bbox = img.getbbox()
    return img.crop(bbox) if bbox else img


def trim_white(img: Image.Image) -> Image.Image:
    """Cut away rows/columns at the edges that are mostly white."""
    a = np.array(img.convert("RGB")).min(axis=2) > 225
    rows = np.where(a.mean(axis=1) < 0.3)[0]
    cols = np.where(a.mean(axis=0) < 0.3)[0]
    if len(rows) and len(cols):
        img = img.crop((cols[0], rows[0], cols[-1] + 1, rows[-1] + 1))
    w, h = img.size
    return img.crop((int(w * .04), int(h * .04), int(w * .96), int(h * .96)))


def main() -> None:
    if len(sys.argv) != 2:
        sys.exit(__doc__)
    grid = Image.open(sys.argv[1]).convert("RGB")
    cells = json.loads(PROMPT.read_text(encoding="utf-8"))["cells"]
    W, H = grid.size
    cw, ch = W / 5, H / 5
    ASSETS.mkdir(exist_ok=True)
    for c in cells:
        col, row = c["col"] - 1, c["row"] - 1
        box = (
            round(col * cw + cw * INSET),
            round(row * ch + ch * INSET),
            round((col + 1) * cw - cw * INSET),
            round((row + 1) * ch - ch * INSET),
        )
        piece = grid.crop(box)
        if c["file"].startswith("texture-"):
            piece = trim_white(piece)
            piece = piece.resize((512, 512), Image.LANCZOS)
        else:
            piece = knock_out_white(piece)
            piece.thumbnail((512, 512), Image.LANCZOS)
        piece.save(ASSETS / c["file"], optimize=True)
        print("wrote", c["file"])


if __name__ == "__main__":
    main()
