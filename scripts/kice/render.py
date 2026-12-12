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
WEBP_QUALITY = 80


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
    return stack_images(parts)


def attach_plate(question, plate):
    """컬러 도판 조각을 문항 그림 아래에 붙인다. 도판이 문항보다 넓으면 문항 너비로 줄여
    모의고사 2단에 넣어도 문항 글자가 작아지지 않게 한다 (2026-12-12 미술)."""
    if plate is None:
        return question
    if question is None:
        return plate
    if plate.width > question.width:
        plate = plate.resize((question.width, round(plate.height * question.width / plate.width)), Image.LANCZOS)
    return stack_images([question, plate])


def stack_images(parts):
    """그림 조각을 GAP 을 두고 위아래로 이어 붙인다. 조각이 없으면 None."""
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


def trim_trailing_bits(img, min_gap=120, max_height=90):
    """스캔본 쪽 끝의 「수고하셨습니다」, 꼬리말, 쪽 번호처럼 큰 빈칸 뒤에 홀로 있는 짧은 덩어리를 떼어 낸다.
    잉크 줄을 덩어리로 묶고(사이 25px 미만이면 한 덩어리), 끝에서부터 앞 빈칸이 min_gap 이상이고
    높이가 max_height 이하인 덩어리를 지운다."""
    gray = np.asarray(img.convert("L"))
    rows = np.where((gray < INK_LEVEL).sum(axis=1) > 3)[0]
    if len(rows) == 0:
        return img
    blocks = [[int(rows[0]), int(rows[0])]]
    for r in rows[1:]:
        if r - blocks[-1][1] < 25:
            blocks[-1][1] = int(r)
        else:
            blocks.append([int(r), int(r)])
    # 쪽 아래 7% 안에서 시작하는 덩어리(꼬리 줄, 「역사 (3면 중 2면)」, 로고)는 먼저 뗀다
    while len(blocks) > 1 and blocks[-1][0] > img.height * 0.93:
        blocks.pop()
    while len(blocks) > 1:
        top, bottom = blocks[-1]
        if top - blocks[-2][1] >= min_gap and bottom - top <= max_height:
            blocks.pop()
        else:
            break
    end = min(blocks[-1][1] + MARGIN, img.height)
    return img.crop((0, 0, img.width, end))


def trim_leading_rule(img, limit=40, cover=0.5):
    """문항 위 여백에 딸려 온 가로줄(머리 구분선, 앞 상자 밑변)을 떼어 낸다.
    맨 위 limit 줄 안에 너비 cover 이상 덮는 어두운 줄이 있으면 그 줄과 이어진 잉크 아래에서 새로 시작한다."""
    gray = np.asarray(img.convert("L"))
    ink = gray < INK_LEVEL
    wide = np.where((gray[:limit] < 128).sum(axis=1) > img.width * cover)[0]
    if len(wide) == 0:
        return img
    y = int(wide[-1]) + 1
    while y < img.height and ink[y].any():      # 상자 둥근 모서리처럼 줄에 붙은 잉크
        y += 1
    rows = np.where(ink[y:].sum(axis=1) > 0)[0]
    if len(rows) == 0:
        return img
    top = max(y + int(rows[0]) - MARGIN, y)
    return img.crop((0, top, img.width, img.height))


def save_webp(img, path):
    img.convert("RGB").save(path, format="WEBP", quality=WEBP_QUALITY, method=6)
