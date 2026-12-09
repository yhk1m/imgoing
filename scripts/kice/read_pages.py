# © 2026 김용현
"""PDF 한 개를 쪽별 글줄 목록으로 읽는다."""
import re

import fitz

# 한글 문서 글꼴의 사용자 영역 글자 가운데 뜻이 분명한 것만 바꾼다 (겹낫표)
# 2026-12-03 국어: 네모 숫자 문단 번호, 네모 예, 표의 화살표, 불파음 기호, 큰 괄호 조각, ○○ 이름 가림(결합 동그라미)
GLYPH_FIX = str.maketrans({"󰡔": "『", "󰡕": "』",
                           **{chr(0xF02B1 + i): f"[{i + 1}] " for i in range(9)},
                           "󰃚": "[예] ", "󰠚": "→", "󰠈": "̚",
                           "󰀈": "", "󰀊": "", "󰀖": "", "⃝": "○"})
import numpy as np
import pytesseract
from PIL import Image

PUA_RE = re.compile("[-]")


def fix_old_hangul(text):
    """한글 프로그램의 옛 한글(한양 사용자 영역 글자, 「ᄒᆞ」 등)을 표준 옛 한글 자모로 바꾼다 (2026-12-03 국어).
    사용자 영역 글자 뒤에 붙는 폭 없는 공백도 지운다. hypua2jamo 가 없으면 그대로 둔다."""
    if not PUA_RE.search(text):
        return text
    try:
        import hypua2jamo
    except ImportError:
        return text
    return hypua2jamo.translate(text, composed=True).replace("​", "")


SPACE_GAP = 0.15        # 글자 사이가 글자 크기의 이만큼보다 벌어지면 띄어 쓴 자리로 본다
NO_SPACE_MIN = 20       # 띄어쓰기 글자가 하나도 없는 줄이 이만큼 길면 띄어쓰기를 되살린다


def _line_text(line):
    """rawdict 줄의 글. 2013 국어 2차처럼 띄어쓰기 글자 없이 양쪽 맞춤으로 찍힌 긴 줄은
    글자 사이 간격으로 띄어쓰기를 되살리고, 「.」 「,」 뒤에 한글이 바로 오면 한 칸 띄운다 (2026-12-03)."""
    chars = [c for span in line["spans"] for c in span["chars"]]
    text = "".join(c["c"] for c in chars)
    if " " in text or len(text) < NO_SPACE_MIN:
        return text
    size = max(span["size"] for span in line["spans"])
    out = []
    for prev, c in zip([None] + chars[:-1], chars):
        if prev is not None and (c["bbox"][0] - prev["bbox"][2] > size * SPACE_GAP
                                 or (prev["c"] in ".," and re.match(r"[가-힣]", c["c"]))):
            out.append(" ")
        out.append(c["c"])
    return "".join(out)


def read_text_pdf(path):
    """글자 층이 있는 PDF 용.
    [{index, width, height, lines:[{x0,y0,x1,y1,text,size}], hrules:[y]}] 를 돌려준다.
    hrules 는 쪽 너비의 60% 를 넘는 가로줄의 y 값이다(머리 줄, 제목 상자 아래 줄, 꼬리 줄)."""
    pages = []
    doc = fitz.open(path)
    for index, page in enumerate(doc):
        lines = []
        for block in page.get_text("rawdict")["blocks"]:
            if block["type"] != 0:
                continue
            for line in block["lines"]:
                text = _line_text(line).translate(GLYPH_FIX)
                text = fix_old_hangul(text).replace("→→", "→").strip()
                if not text:
                    continue
                x0, y0, x1, y1 = line["bbox"]
                lines.append({"x0": x0, "y0": y0, "x1": x1, "y1": y1, "text": text,
                              "size": max(span["size"] for span in line["spans"])})
        hrules = sorted(d["rect"].y0 for d in page.get_drawings()
                        if d["rect"].height < 2 and d["rect"].width > page.rect.width * 0.6)
        # boxes: 쪽 너비 40% 를 넘는 상자와 표의 테두리. 2차 문항을 마지막 글줄에서 자를 때 빈 칸만 남은 표 아랫부분까지 살린다 (2026-12-04 물리)
        boxes = [tuple(d["rect"]) for d in page.get_drawings()
                 if d["rect"].width > page.rect.width * 0.4 and d["rect"].height > 20]
        # images: 쪽에 박힌 그림의 테두리. 글줄 아래에 그림만 있는 2차 문항(2013 화학 2차 4번 V도)을 살린다 (2026-12-04)
        images = [tuple(b["bbox"]) for b in page.get_text("dict")["blocks"]
                  if b["type"] == 1 and b["bbox"][3] - b["bbox"][1] < page.rect.height * 0.6]
        pages.append({"index": index, "width": page.rect.width, "height": page.rect.height,
                      "lines": lines, "hrules": hrules, "boxes": boxes, "images": images})
    return pages



pytesseract.pytesseract.tesseract_cmd = r"C:\Program Files\Tesseract-OCR\tesseract.exe"
TESSDATA = r"C:\Users\Public\tessdata"
SCAN_DPI = 200
SCAN_LINE_SIZE = 13.2    # OCR 은 글자 크기를 모르므로 모든 줄을 번호 닻이 될 수 있는 크기로 둔다


def words_to_lines(words, scale):
    """Tesseract 낱말 목록을 줄로 묶고 좌표를 pt 로 바꾼다."""
    groups = {}
    for w in words:
        if not w["text"].strip():
            continue
        groups.setdefault((w["block"], w["par"], w["line"]), []).append(w)
    lines = []
    for items in groups.values():
        items.sort(key=lambda w: w["left"])
        x0 = min(w["left"] for w in items) * scale
        y0 = min(w["top"] for w in items) * scale
        x1 = max(w["left"] + w["width"] for w in items) * scale
        y1 = max(w["top"] + w["height"] for w in items) * scale
        lines.append({"x0": x0, "y0": y0, "x1": x1, "y1": y1,
                      "text": " ".join(w["text"] for w in items), "size": SCAN_LINE_SIZE})
    return lines


# 스캔본 번호 찾기 (2026-11-30). OCR 은 번호를 자주 놓치거나 잘못 읽는다(2012: 40개 중 27개).
# 대신 그림에서 찾는다. 번호 줄만 단 왼쪽 끝(88, 433.8pt)에 딱 붙어 시작하고
# 발문 둘째 줄, 선택지, 자료는 99pt 이상 안쪽에서 시작한다.
INK_DARK = 140
ANCHOR_LEFT_TOL = 1.6     # pt
SCAN_BODY_SIZE = 11.2     # 번호가 아닌 줄의 글자 크기 (닻으로 잡히지 않게)
ANCHOR_SIZE = 13.2


def ink_anchors(dark, page_width, scale, page_height=1191.0):
    """dark: 쪽 그림의 잉크 여부(bool 배열). [(col, y_pt)] 를 위에서 아래로 돌려준다.
    본문 위아래 경계(120~1090pt)는 1191pt 높이 쪽 기준이라 쪽 높이에 비례해 줄인다.
    2009 가정 1차는 A4(842pt)라 단 맨 위 번호(97pt)를 놓쳤다 (2026-12-09)."""
    found = []
    sy = page_height / 1191.0 if page_height < 1100 else 1.0   # B4(1190~1191pt) 쪽은 그대로
    for col, base_x in ((0, 88.0), (1, 433.8)):
        ax = base_x * page_width / 842.0
        x_lo, x_hi = int((ax - 6) / scale), int((ax + 30) / scale)
        rows = np.where(dark[:, x_lo:x_hi].any(axis=1))[0]
        groups = []
        for r in rows:
            if groups and r - groups[-1][1] <= 3:
                groups[-1][1] = r
            else:
                groups.append([r, r])
        for g0, g1 in groups:
            height, top = (g1 - g0) * scale, g0 * scale
            if not (6 <= height <= 16) or not (120 * sy <= top <= 1090 * sy):
                continue
            xs = np.where(dark[g0:g1 + 1, x_lo:x_hi].any(axis=0))[0]
            if abs((x_lo + xs[0]) * scale - ax) <= ANCHOR_LEFT_TOL:
                found.append((col, top, ax))
    return found


def ink_hrules(dark, scale):
    """쪽 너비의 60% 를 넘는 가로줄의 y (pt). 글자 층의 hrules 와 같은 구실."""
    wide = np.where(dark.sum(axis=1) > dark.shape[1] * 0.6)[0]
    ys = []
    for r in wide:
        if not ys or r - ys[-1][1] > 2:
            ys.append([r, r])
        else:
            ys[-1][1] = r
    return [g[0] * scale for g in ys]


def read_scan_pdf(path, last_page=None):
    """글자 층이 없는 PDF 용. 쪽을 그림으로 만들어 OCR 한다. read_text_pdf 와 같은 모양을 돌려준다.
    번호 닻은 그림에서 찾고, 읽는 순서대로 1, 2, 3 ... 을 붙인다 (1차 객관식은 번호가 1부터 이어진다)."""
    pages = []
    number = 0
    scale = 72 / SCAN_DPI
    doc = fitz.open(path)
    for index, page in enumerate(doc):
        if last_page is not None and index >= last_page:
            break
        pix = page.get_pixmap(dpi=SCAN_DPI)
        img = Image.frombytes("RGB", (pix.width, pix.height), pix.samples)
        data = pytesseract.image_to_data(img, lang="kor", config=f"--tessdata-dir {TESSDATA} --psm 3",
                                         output_type=pytesseract.Output.DICT)
        words = [{"left": data["left"][i], "top": data["top"][i], "width": data["width"][i], "height": data["height"][i],
                  "text": data["text"][i], "block": data["block_num"][i], "par": data["par_num"][i], "line": data["line_num"][i]}
                 for i in range(len(data["text"]))]
        # OCR 은 두 단의 글을 한 줄로 합치기도 한다. 단을 나눠 묶어야 넓은 쪽으로 잘못 보지 않는다.
        mid_px = pix.width / 2
        for w in words:
            w["block"] = (w["block"], 0 if w["left"] + w["width"] / 2 < mid_px else 1)
        lines = words_to_lines(words, scale)
        for line in lines:
            line["size"] = SCAN_BODY_SIZE
        dark = np.asarray(img.convert("L")) < INK_DARK
        for col, y, ax in sorted(ink_anchors(dark, page.rect.width, scale, page.rect.height)):
            number += 1
            # 같은 높이의 OCR 줄이 있으면 그 줄 앞의 번호 글자를 바로잡고, 없으면 번호 줄을 새로 넣는다
            same = [l for l in lines if abs(l["y0"] - y) < 6 and abs(l["x0"] - ax) < 15]
            if same:
                line = same[0]
                line["text"] = f"{number}. " + re.sub(r"^\S{0,4}\s*[.,。]?\s*", "", line["text"], count=1)
                line["x0"], line["size"] = ax, ANCHOR_SIZE
            else:
                lines.append({"x0": ax, "y0": y, "x1": ax + 20, "y1": y + 13, "text": f"{number}.", "size": ANCHOR_SIZE})
        pages.append({"index": index, "width": page.rect.width, "height": page.rect.height,
                      "lines": lines, "hrules": ink_hrules(dark, scale)})
    return pages
