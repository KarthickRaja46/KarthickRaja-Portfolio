"""Make the hero's transparent portrait cut-out from a studio photo with a plain backdrop.

Usage:
    python scripts/make-hero-cutout.py Karthick_LinkedIn.jpg
    (needs numpy, opencv-python, scipy, pillow)

Writes public/assets/karthick-raja-cutout.webp (720 x ~1100, transparent). The image is taller
than the 4:5 hero frame on purpose: the extra height lets the hair rise above the frame's top
edge (the "pop-out"). Steps:
  1. model the plain backdrop (with its gentle light fall-off) and build a soft matte from the
     colour distance to it;
  2. solidify the subject and drop stray specks;
  3. repaint semi-transparent edge pixels with the colour of the nearby solid subject, so no
     grey from the old backdrop shows as a pale outline on a dark page, and choke the faintest halo;
  4. crop around the face and resize.
"""
import sys
from pathlib import Path

import cv2
import numpy as np
from PIL import Image
from scipy import ndimage

ROOT = Path(__file__).resolve().parent.parent
OUT = ROOT / 'public' / 'assets' / 'karthick-raja-cutout.webp'
FACE_CX, CROP_W, OUT_W = 660, 820, 720   # face centre and crop width in the source photo; output width


def solid_or_near(solid):
    """The subject plus a small margin, so filling never spills into the backdrop."""
    return ndimage.binary_dilation(ndimage.binary_fill_holes(solid), iterations=3)


def matte(bgr):
    img = bgr.astype(np.float32) / 255.0
    lab = cv2.cvtColor(img, cv2.COLOR_BGR2LAB)
    border = np.concatenate([lab[:20].reshape(-1, 3), lab[:, :20].reshape(-1, 3), lab[:, -20:].reshape(-1, 3)])
    bg_ref = np.median(border, axis=0)
    rough_bg = np.linalg.norm(lab - bg_ref, axis=2) < 9
    lbl, _ = ndimage.label(rough_bg)                      # background connected to the edges only
    edge_labels = set(np.unique(np.concatenate([lbl[0], lbl[:, 0], lbl[:, -1]]))) - {0}
    bg_mask = np.isin(lbl, list(edge_labels))
    k = 151                                               # smooth per-pixel backdrop estimate
    wsum = cv2.GaussianBlur(bg_mask.astype(np.float32), (k, k), 0) + 1e-6
    bg_est = np.stack([cv2.GaussianBlur(lab[..., c] * bg_mask, (k, k), 0) / wsum for c in range(3)], axis=2)
    bg_est[wsum < 0.02] = bg_ref

    alpha = np.clip((np.linalg.norm(lab - bg_est, axis=2) - 4.0) / 12.0, 0, 1)
    solid = alpha > 0.5
    lbl, n = ndimage.label(solid)
    if n:
        sizes = ndimage.sum(solid, lbl, range(1, n + 1))
        solid = lbl == (1 + int(np.argmax(sizes)))
    # Make enclosed light areas opaque only where skin or shirt surrounds them (eye whites, teeth,
    # buttons). Gaps between curls are surrounded by hair: they stay see-through, so the page's
    # backdrop shows there instead of the old grey studio wall.
    L, A, B = lab[..., 0], lab[..., 1], lab[..., 2]
    skin = (A > 6) & (B > 8) & (L > 25)
    shirt = B < -6
    body = ndimage.binary_opening(skin | shirt, iterations=2)
    body = ndimage.binary_fill_holes(body) & solid_or_near(solid)
    alpha = np.where(ndimage.binary_erosion(body, iterations=2), 1.0, alpha)
    alpha = np.where(ndimage.binary_dilation(solid, iterations=25), alpha, 0.0)
    alpha = cv2.GaussianBlur(alpha.astype(np.float32), (3, 3), 0)
    return img, alpha


def clean_edges(img, alpha):
    """Edge pixels take the colour of the nearest solid subject; the faintest halo is choked away."""
    solid = (alpha > 0.97).astype(np.float32)
    rgb = img.copy()
    edge = alpha < 0.97
    filled = np.zeros(alpha.shape, bool)
    for sigma in (2, 5, 12, 30):                          # small radius first, wider for thin wisps
        w = cv2.GaussianBlur(solid, (0, 0), sigma)
        c = np.stack([cv2.GaussianBlur(img[..., i] * solid, (0, 0), sigma) for i in range(3)], axis=2)
        ok = edge & ~filled & (w > 1e-3)
        rgb[ok] = c[ok] / w[ok][:, None]
        filled |= ok
    alpha = np.clip((alpha - 0.08) / 0.92, 0, 1)
    return rgb, alpha


def main(src):
    bgr = cv2.imread(src, cv2.IMREAD_COLOR)
    if bgr is None:
        sys.exit(f'cannot read {src}')
    img, alpha = matte(bgr)
    rgb, alpha = clean_edges(img, alpha)
    rgba = np.dstack([rgb[..., ::-1], alpha])             # BGR -> RGB, add alpha
    im = Image.fromarray((np.clip(rgba, 0, 1) * 255).astype(np.uint8), 'RGBA')
    H = im.size[1]
    x0 = FACE_CX - CROP_W // 2
    im = im.crop((x0, 0, x0 + CROP_W, H)).resize((OUT_W, round(H * OUT_W / CROP_W)), Image.LANCZOS)
    im.save(OUT, 'WEBP', quality=82, method=6, alpha_quality=90)
    print(f'wrote {OUT.relative_to(ROOT)} {im.size}')


if __name__ == '__main__':
    main(sys.argv[1] if len(sys.argv) > 1 else str(ROOT / 'Karthick_LinkedIn.jpg'))
