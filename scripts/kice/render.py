# © 2026 김용현
"""문항 조각을 잘라 위아래로 이어 붙인 그림 한 장을 만든다."""
import fitz
import numpy as np
from PIL import Image

DPI = 200
INK_LEVEL = 235      # 이보다 어두우면 잉크로 본다
MIN_INK_ROWS = 6     # 잉크가 든 줄이 이보다 적은 조각은 빈 조각으로 버린다
MARGIN = 16          # 위아래에 남기는 흰 여백(px)
GAP = 14             # 조각 사이 여백(px)
JPEG_QUALITY = 80


def _trim_rows(img):
    """위아래 흰 여백을 잘라 낸다. 잉크가 없으면 None."""
    gray = np.asarray(img.convert("L"))
    rows = np.where((gray < INK_LEVEL).sum(axis=1) > 0)[0]
    if len(rows) < MIN_INK_ROWS:
        return None
    top = max(int(rows[0]) - MARGIN, 0)
    bottom = min(int(rows[-1]) + MARGIN, img.height)
    return img.crop((0, top, img.width, bottom))


def render_question(doc, fragments):
    """doc: fitz.Document 하나, 또는 조각의 file 번호로 고르는 문서 목록.
    fragments: [{page, rect, file?}]. PIL 그림을 돌려준다(조각이 모두 비면 None)."""
    docs = doc if isinstance(doc, (list, tuple)) else [doc]
    parts = []
    for frag in fragments:
        page = docs[frag.get("file", 0)][frag["page"]]
        pix = page.get_pixmap(clip=fitz.Rect(*frag["rect"]), dpi=DPI)
        img = _trim_rows(Image.frombytes("RGB", (pix.width, pix.height), pix.samples))
        if img is not None:
            parts.append(img)
    if not parts:
        return None
    width = max(p.width for p in parts)
    height = sum(p.height for p in parts) + GAP * (len(parts) - 1)
    sheet = Image.new("RGB", (width, height), "white")
    y = 0
    for part in parts:
        sheet.paste(part, (0, y))
        y += part.height + GAP
    return sheet


def save_jpeg(img, path):
    img.save(path, format="JPEG", quality=JPEG_QUALITY, optimize=True)
