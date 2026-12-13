#!/usr/bin/env python3
"""Prépare le logo actif du site à partir des fichiers d'origine (design/logos/originals).

Usage :  python3 design/logos/process.py 3        # 1=orbite, 2=globe, 3=flèche, 4=client
Produit dans apps/web/public/brand et apps/admin/public/brand :
  full.png / full.webp   logo complet (emblème + nom + slogan), fond transparent, recadré
  icon.png               emblème seul
  wordmark.png           nom « YODINA » seul
  favicon-32/192/512.png, apple-touch-icon.png (fond blanc), og-image.png (1200x630, fond blanc)
ATTENTION : fichiers sources en JPEG (pixels). Pour l'impression et les très grands formats,
faire vectoriser le logo choisi (SVG) par un graphiste.
"""
import sys
from collections import deque
from pathlib import Path

import numpy as np
from PIL import Image

ROOT = Path(__file__).resolve().parents[2]
ORIG = ROOT / 'design' / 'logos' / 'originals'
NAMES = {1: 'logo-1-orbite', 2: 'logo-2-globe', 3: 'logo-3-fleche', 4: 'logo-4-client'}
OUT_DIRS = [ROOT / 'apps' / 'web' / 'public' / 'brand', ROOT / 'apps' / 'admin' / 'public' / 'brand']


def remove_white_background(img: Image.Image, tol: int = 232) -> Image.Image:
    """Rend transparent le fond blanc relié aux bords (conserve les blancs intérieurs)."""
    rgb = np.asarray(img.convert('RGB')).astype(np.int16)
    h, w, _ = rgb.shape
    near_white = rgb.min(axis=2) >= tol
    bg = np.zeros((h, w), dtype=bool)
    q = deque()
    for x in range(w):
        for y in (0, h - 1):
            if near_white[y, x] and not bg[y, x]:
                bg[y, x] = True; q.append((y, x))
    for y in range(h):
        for x in (0, w - 1):
            if near_white[y, x] and not bg[y, x]:
                bg[y, x] = True; q.append((y, x))
    while q:
        y, x = q.popleft()
        for dy, dx in ((1, 0), (-1, 0), (0, 1), (0, -1)):
            ny, nx = y + dy, x + dx
            if 0 <= ny < h and 0 <= nx < w and near_white[ny, nx] and not bg[ny, nx]:
                bg[ny, nx] = True; q.append((ny, nx))
    # Bord adouci : pixels clairs voisins du fond = semi-transparents (évite le liseré blanc).
    alpha = np.where(bg, 0, 255).astype(np.uint8)
    edge = (~bg) & (rgb.min(axis=2) >= 200)
    near_bg = np.zeros_like(bg)
    near_bg[1:, :] |= bg[:-1, :]; near_bg[:-1, :] |= bg[1:, :]; near_bg[:, 1:] |= bg[:, :-1]; near_bg[:, :-1] |= bg[:, 1:]
    soft = edge & near_bg
    alpha[soft] = 140
    out = np.dstack([rgb.astype(np.uint8), alpha])
    return Image.fromarray(out, 'RGBA')


def trim(img: Image.Image, pad: int = 0) -> Image.Image:
    bbox = img.getchannel('A').point(lambda a: 255 if a > 20 else 0).getbbox()
    c = img.crop(bbox)
    if pad:
        canvas = Image.new('RGBA', (c.width + 2 * pad, c.height + 2 * pad), (0, 0, 0, 0))
        canvas.paste(c, (pad, pad))
        return canvas
    return c


def row_segments(img: Image.Image, min_gap: int = 6):
    """Bandes horizontales de contenu séparées par des lignes vides : emblème / nom / slogan."""
    a = np.asarray(img.getchannel('A')) > 20
    rows = a.any(axis=1)
    segs, start, gap = [], None, 0
    for y, has in enumerate(rows):
        if has:
            if start is None:
                start = y
            gap = 0
            end = y
        elif start is not None:
            gap += 1
            if gap >= min_gap:
                segs.append((start, end)); start = None
    if start is not None:
        segs.append((start, end))
    return segs


def square(img: Image.Image, size: int, bg=None, pad_ratio: float = 0.08) -> Image.Image:
    inner = int(size * (1 - 2 * pad_ratio))
    c = img.copy(); c.thumbnail((inner, inner), Image.LANCZOS)
    canvas = Image.new('RGBA', (size, size), bg or (0, 0, 0, 0))
    canvas.alpha_composite(c, ((size - c.width) // 2, (size - c.height) // 2))
    return canvas


def main(pick: int):
    src = Image.open(ORIG / f'{NAMES[pick]}.jpg')
    full = trim(remove_white_background(src))
    segs = row_segments(full)
    print(f'logo {pick} ({NAMES[pick]}) {full.size}, bandes: {segs}')
    if len(segs) < 3:
        sys.exit('Impossible de séparer emblème / nom / slogan automatiquement.')
    emblem = trim(full.crop((0, segs[0][0], full.width, segs[0][1] + 1)))
    word = trim(full.crop((0, segs[1][0], full.width, segs[1][1] + 1)))

    for out in OUT_DIRS:
        out.mkdir(parents=True, exist_ok=True)
        for old in out.glob('*'):
            old.unlink()
        f = full.copy(); f.thumbnail((900, 900), Image.LANCZOS)
        f.save(out / 'full.png', optimize=True); f.save(out / 'full.webp', quality=92, method=6)
        e = emblem.copy(); e.thumbnail((512, 512), Image.LANCZOS); e.save(out / 'icon.png', optimize=True)
        w = word.copy(); w.thumbnail((700, 200), Image.LANCZOS); w.save(out / 'wordmark.png', optimize=True)
        for s in (32, 192, 512):
            square(emblem, s).save(out / f'favicon-{s}.png', optimize=True)
        white = Image.new('RGBA', (180, 180), (255, 255, 255, 255))
        white.alpha_composite(square(emblem, 180, pad_ratio=0.14))
        white.convert('RGB').save(out / 'apple-touch-icon.png', optimize=True)
        og = Image.new('RGBA', (1200, 630), (255, 255, 255, 255))
        lg = full.copy(); lg.thumbnail((560, 560), Image.LANCZOS)
        og.alpha_composite(lg, ((1200 - lg.width) // 2, (630 - lg.height) // 2))
        og.convert('RGB').save(out / 'og-image.png', optimize=True)
    print('OK →', ', '.join(str(o.relative_to(ROOT)) for o in OUT_DIRS))


if __name__ == '__main__':
    main(int(sys.argv[1]) if len(sys.argv) > 1 else 3)
