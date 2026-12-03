# © 2026 김용현
"""쪽별 글줄에서 문항별 조각(쪽, 영역) 목록을 만든다. 좌표와 글만 받는 순수 함수."""
import re

# 842 x 1191pt 쪽 기준 값. 쪽 크기가 다르면 비율로 맞춘다.
BASE_W, BASE_H = 842.0, 1191.0
BODY_TOP, BODY_BOTTOM = 130.0, 1082.0
COL_X = [(84.0, 419.0), (423.0, 758.0)]
ANCHOR_X = [88.0, 433.8]
ANCHOR_TOL = 4.0
ANCHOR_MIN_SIZE = 12.0
PAD = 5.0

ANCHOR_RE = re.compile(r"^(\d{1,2})\.(\s|$)")
SECTION_RE = re.compile(r"(기입형|서술형|논술형)\s*【")
STOP_RE = re.compile(r"수\s*고\s*하\s*셨\s*습\s*니\s*다|이\s*면은\s*여백입니다")   # 2010 1차는 글자 사이를 띄웠다


def is_wide(page):
    """단을 나누지 않고 쪽 너비를 다 쓰는 쪽인가. 본문 줄 셋 이상이 가운데를 가로지르면 그렇게 본다."""
    mid = page["width"] / 2
    sy = page["height"] / BASE_H
    crossing = [l for l in page["lines"]
                if BODY_TOP * sy < l["y0"] < BODY_BOTTOM * sy and l["x0"] < mid - 20 and l["x1"] > mid + 20]
    return len(crossing) >= 3


def _col_of(line, page):
    if is_wide(page):
        return 0
    return 0 if line["x0"] < page["width"] / 2 else 1


def find_marks(pages, anchor_tol=ANCHOR_TOL):
    """읽는 순서대로 닻(문항 시작), 구획 제목, 멈춤 줄을 모은다.
    돌려주는 값: [{kind:'anchor'|'section'|'stop', page, col, y, number?, section?}]"""
    marks = []
    for page in pages:
        sx = page["width"] / BASE_W
        for col in (0, 1):
            col_lines = sorted((l for l in page["lines"] if _col_of(l, page) == col), key=lambda l: l["y0"])
            for line in col_lines:
                text = line["text"]
                m = ANCHOR_RE.match(text)
                if m and line["size"] >= ANCHOR_MIN_SIZE and abs(line["x0"] - ANCHOR_X[col] * sx) <= anchor_tol:
                    marks.append({"kind": "anchor", "page": page["index"], "col": col, "y": line["y0"], "number": int(m.group(1))})
                    continue
                s = SECTION_RE.search(text)
                if s:
                    marks.append({"kind": "section", "page": page["index"], "col": col, "y": line["y0"], "section": s.group(1)})
                elif STOP_RE.search(text):
                    marks.append({"kind": "stop", "page": page["index"], "col": col, "y": line["y0"]})
    return marks


def body_top_of(page):
    """본문이 시작하는 y. 첫 쪽처럼 위에 제목 상자가 있으면 그 아래 줄까지 내린다."""
    sy = page["height"] / BASE_H
    upper = [y for y in page.get("hrules", []) if y < page["height"] * 0.3]
    return (max(upper) + 2.0) if upper else BODY_TOP * sy


def body_rect_of(page):
    """그 쪽의 본문 전체 영역 (손 지정에서 rect 가 null 일 때 쓴다)."""
    sx, sy = page["width"] / BASE_W, page["height"] / BASE_H
    return (COL_X[0][0] * sx, body_top_of(page), COL_X[1][1] * sx, BODY_BOTTOM * sy)


def _slot_rect(page, col, y_top, y_bottom):
    sx = page["width"] / BASE_W
    if is_wide(page):
        return (COL_X[0][0] * sx, y_top, COL_X[1][1] * sx, y_bottom)
    return (COL_X[col][0] * sx, y_top, COL_X[col][1] * sx, y_bottom)


def split_questions(pages, anchor_tol=ANCHOR_TOL, pad=PAD):
    """[{seq, number, section, fragments:[{page, rect:(x0,y0,x1,y1)}]}] 를 돌려준다.
    한 문항은 닻에서 다음 닻, 구획 제목, 멈춤 줄 가운데 먼저 오는 것 바로 앞까지다.
    그 사이에 단이나 쪽이 바뀌면 조각이 여러 개가 된다."""
    marks = find_marks(pages, anchor_tol)
    by_index = {p["index"]: p for p in pages}
    last_page = max(by_index)
    questions, section = [], None
    for i, mark in enumerate(marks):
        if mark["kind"] == "section":
            section = mark["section"]
            continue
        if mark["kind"] != "anchor":
            continue
        end = marks[i + 1] if i + 1 < len(marks) else None
        fragments = []
        slot = (mark["page"], mark["col"])
        # pad: 번호 줄 위로 남기는 여백. 수학은 첫 줄 분수, 행렬이 번호보다 위로 솟아 exams.json 의 anchor_pad 로 넓힌다
        y_top = mark["y"] - pad
        while True:
            page = by_index[slot[0]]
            sy = page["height"] / BASE_H
            body_top, body_bottom = body_top_of(page), BODY_BOTTOM * sy
            if end and (end["page"], end["col"]) == slot:
                y_bottom = end["y"] - pad
                done = True
            else:
                y_bottom = body_bottom
                done = False
            top = max(y_top, body_top) if fragments else y_top
            if y_bottom - top > 2 * PAD:
                fragments.append({"page": slot[0], "rect": _slot_rect(page, slot[1], top, y_bottom)})
            if done:
                break
            slot = (slot[0], 1) if slot[1] == 0 and not is_wide(page) else (slot[0] + 1, 0)
            if slot[0] > last_page:
                break
            y_top = body_top_of(by_index[slot[0]])
        questions.append({"seq": len(questions) + 1, "number": mark["number"], "section": section, "fragments": fragments})
    return questions


def lines_in(pages, fragments):
    """조각들 안에 든 글줄을 읽는 순서대로 돌려준다."""
    by_index = {p["index"]: p for p in pages}
    out = []
    for frag in fragments:
        x0, y0, x1, y1 = frag["rect"]
        inside = [l for l in by_index[frag["page"]]["lines"]
                  if x0 - 2 <= l["x0"] <= x1 and y0 - 1 <= l["y0"] < y1]
        out.extend(sorted(inside, key=lambda l: (round(l["y0"] / 3), l["x0"])))
    return out
