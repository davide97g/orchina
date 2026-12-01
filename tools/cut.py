# Cuts the Codex sprite sheets into transparent PNGs: flood-removes the near-white background
# connected to the cell border, crops to the drawing, scales to 256 px.
import sys, numpy as np
from PIL import Image
from scipy import ndimage

def cut_sheet(src, cols, rows, names, out_dir, size=256):
    im = Image.open(src).convert('RGBA')
    a = np.asarray(im).astype(np.int16)
    W, H = im.size
    for i, name in enumerate(names):
        c, r = i % cols, i // cols
        x0, x1 = W * c // cols, W * (c + 1) // cols
        y0, y1 = H * r // rows, H * (r + 1) // rows
        cell = a[y0:y1, x0:x1].copy()
        rgb = cell[..., :3]
        light = (rgb.min(axis=2) > 228) & (rgb.max(axis=2) - rgb.min(axis=2) < 18)
        lab, _ = ndimage.label(light)
        border = set(np.unique(np.concatenate([lab[0], lab[-1], lab[:, 0], lab[:, -1]]))) - {0}
        bg = np.isin(lab, list(border))
        # soften the edge: 1 px feather on the background boundary
        alpha = np.where(bg, 0, 255).astype(np.uint8)
        alpha = np.asarray(Image.fromarray(alpha).filter(__import__('PIL.ImageFilter', fromlist=['x']).GaussianBlur(0.6)))
        cell[..., 3] = alpha
        img = Image.fromarray(cell.astype(np.uint8), 'RGBA')
        bbox = img.getchannel('A').point(lambda v: 255 if v > 24 else 0).getbbox()
        img = img.crop(bbox)
        w, h = img.size
        side = int(max(w, h) * 1.06)
        sq = Image.new('RGBA', (side, side), (0, 0, 0, 0))
        sq.paste(img, ((side - w) // 2, (side - h) // 2))
        sq = sq.resize((size, size), Image.LANCZOS)
        sq.save(f'{out_dir}/{name}.png', optimize=True)
        print(name, bbox)

moods = ['hungry', 'content', 'panic', 'sleep']
cut_sheet('art/raw2/orca-claude.png', 2, 2, [f'claude-{m}' for m in moods], 'assets')
cut_sheet('art/raw2/orca-codex.png', 2, 2, [f'codex-{m}' for m in moods], 'assets')
cut_sheet('art/raw2/pod.png', 3, 2, [f'pod-{i}' for i in range(6)], 'assets', size=160)
cut_sheet('art/raw5/orca-cursor.png', 2, 2, [f'cursor-{m}' for m in moods], 'assets')
