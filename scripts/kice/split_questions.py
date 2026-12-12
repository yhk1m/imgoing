# © 2026 김용현
"""쪽별 글줄에서 문항별 조각(쪽, 영역) 목록을 만든다. 좌표와 글만 받는 순수 함수."""
import re

# 842 x 1191pt 쪽 기준 값. 쪽 크기가 다르면 비율로 맞춘다.
BASE_W, BASE_H = 842.0, 1191.0
BODY_TOP, BODY_BOTTOM = 130.0, 1082.0
COL_X = [(84.0, 419.0), (423.0, 758.0)]
ANCHOR_X = [88.0, 433.8]
# 쪽 배치 묶음. 유치원, 초등 시험지(729 x 1032pt)는 단이 쪽 끝 가까이 붙어 번호가 x 43, 377 에 있다 (2026-12-12).
# exams.json 의 layout 에 이름이나 {col_x, anchor_x, body_top, body_bottom} 을 주면 그 회만 바꾼다.
LAYOUTS = {
    "secondary": {"col_x": [(84.0, 419.0), (423.0, 758.0)], "anchor_x": [88.0, 433.8], "body_top": 130.0, "body_bottom": 1082.0,
                  "min_size": 12.0, "loose": False},
    # 2013, 2014 유치원, 초등은 번호와 글이 붙어 있고(「2.(가)」, 「11.2009개정」), 2022 유치원 B 1번은 11.2pt 다.
    # 첫 쪽 유의 사항 번호는 10pt 라 11pt 아래로 거른다.
    # 둘째 쪽부터는 머리글 없이 y 75pt 에서 글이 시작한다(body_top 85 = 73.6pt)
    "elementary": {"col_x": [(44.0, 418.0), (430.0, 804.0)], "anchor_x": [49.7, 435.4], "body_top": 85.0, "body_bottom": 1110.0,
                   "min_size": 11.0, "loose": True, "title_max": 198.0},
}
# title_max: 첫 쪽 제목 상자 밑줄로 볼 가로줄의 한계(BASE 단위). 없으면 쪽 높이 30%.
# 유치원, 초등은 첫 문항이 176pt 에서 시작해 그 아래 가로줄은 자료 상자다(2026-12-12 특수(초등) 2015 A 6번 오른단 위가 잘림)
TITLE_MAX = None


def use_layout(layout=None):
    """쪽 배치 값을 바꾼다. None 이면 중등 기본값으로 되돌린다."""
    global COL_X, ANCHOR_X, BODY_TOP, BODY_BOTTOM, ANCHOR_MIN_SIZE, ANCHOR_LOOSE, TITLE_MAX
    spec = dict(LAYOUTS["secondary"])
    if isinstance(layout, str):
        spec.update(LAYOUTS[layout])
    elif layout:
        # {"base": "elementary", "body_bottom": 1080}: 정해진 배치에서 몇 값만 바꾼다 (2026-12-12 2009 2차 스캔본 꼬리말)
        spec.update(LAYOUTS[layout.get("base", "secondary")])
        spec.update({k: v for k, v in layout.items() if k != "base"})
    COL_X = [tuple(c) for c in spec["col_x"]]
    ANCHOR_X = list(spec["anchor_x"])
    BODY_TOP, BODY_BOTTOM = spec["body_top"], spec["body_bottom"]
    ANCHOR_MIN_SIZE, ANCHOR_LOOSE = spec["min_size"], spec["loose"]
    TITLE_MAX = spec.get("title_max")


ANCHOR_TOL = 4.0
ANCHOR_MIN_SIZE = 12.0
ANCHOR_LOOSE = False
LOOSE_RE = re.compile(r"^(\d{1,2})\.")
PAD = 5.0
# 상자 테두리는 오른쪽 단에서 단 왼쪽 끝 22pt 안쪽(445), 왼쪽 단에서 15pt 안쪽(99)에 있다. 왼쪽 단을 7pt 넓혀 잘라
# 두 단의 조각을 이어 붙여도 상자 세로줄이 한 줄로 맞게 한다. 왼쪽 끝 82pt 에서 시작하는 【1~3】, [A] 도 덜 잘린다 (2026-12-03 국어).
CLIP_WIDEN = (7.0, 0.0)

ANCHOR_RE = re.compile(r"^(\d{1,2})\.(\s|$)")
# 여러 문항이 함께 보는 지문의 머리: 「[4~5] (가)를 읽고」 (2026-12-03 국어)
SET_RE = re.compile(r"^\[\s*(\d{1,2})\s*[~～∼〜\-－–]\s*(\d{1,2})\s*\]")
SET_TOL = 8.0
GLUED_RE = re.compile(r"^(\d{1,2})\.(?=[^\d\s.])")


def unglue_anchors(pages):
    """번호와 글이 붙은 줄(「7.다음은」)을 「7. 다음은」으로 띄운다. 2014 정보컴퓨터처럼 글자 층에 띄어쓰기가
    빠진 회만 exams.json anchor_glued 로 켠다 (2026-12-07)."""
    for page in pages:
        for line in page["lines"]:
            line["text"] = GLUED_RE.sub(lambda m: m.group(1) + ". ", line["text"])
    return pages


def set_col_bounds(pages, questions, bounds):
    """단 테두리가 보통과 다른 회(2014 정보컴퓨터: 왼쪽 단 42pt 시작, 오른쪽 단 694pt 끝, 본문 975pt 까지)에서
    조각을 넓힌다. bounds = {left_x0, right_x1, bottom}: 왼쪽 단 조각의 왼쪽 끝, 오른쪽 단 조각의 오른쪽 끝,
    본문 아래 끝에서 멈춘 조각의 아래 끝. exams.json col_bounds 로 켠다 (2026-12-07)."""
    by_index = {p["index"]: p for p in pages}
    for q in questions:
        for f in q["fragments"]:
            x0, y0, x1, y1 = f["rect"]
            page = by_index[f["page"]]
            if x1 < page["width"] * 0.6:
                x0 = bounds.get("left_x0", x0)
            else:
                x1 = bounds.get("right_x1", x1)
            if "bottom" in bounds and abs(y1 - BODY_BOTTOM * page["height"] / BASE_H) < 1.0:
                # 「수고하셨습니다」 줄이 그 아래에 있으면 그 위에서 멈춘다
                stops = [l["y0"] for l in page["lines"]
                         if STOP_RE.search(l["text"]) and y0 < l["y0"] < bounds["bottom"] and x0 - 5 < l["x0"] < x1]
                y1 = min(stops) - 2.0 if stops else bounds["bottom"]
            f["rect"] = (x0, y0, x1, y1)
    return questions


SECTION_RE = re.compile(r"(기입형|서술형|논술형)\s*【")
STOP_RE = re.compile(r"수\s*고\s*하\s*셨\s*습\s*니\s*다|이\s*면은\s*여백입니다")   # 2010 1차는 글자 사이를 띄웠다


def is_stop_line(text):
    """시험지 끝 표시 줄인가. 그 말만 있는 짧은 줄만 친다. 대화 속 「선생님! 모두 수고하셨습니다.」(2019 기술 전공B 8번)는
    문항 글이다 (2026-12-09)."""
    return bool(STOP_RE.search(text)) and len(re.sub(r"\s", "", text)) <= 12


FORCE_WIDE = False   # exams.json "wide": 단을 나누지 않는 스캔본(OCR 줄이 짧아 가운데를 못 가로지름, 2026-12-12 유치원, 초등 2009 2차)


def is_wide(page):
    """단을 나누지 않고 쪽 너비를 다 쓰는 쪽인가. 본문 줄 셋 이상이 가운데를 가로지르면 그렇게 본다."""
    if FORCE_WIDE:
        return True
    mid = page["width"] / 2
    sy = page["height"] / BASE_H
    crossing = [l for l in page["lines"]
                if BODY_TOP * sy < l["y0"] < BODY_BOTTOM * sy and l["x0"] < mid - 20 and l["x1"] > mid + 20]
    return len(crossing) >= 3


def _col_of(line, page):
    if is_wide(page):
        return 0
    return 0 if line["x0"] < page["width"] / 2 else 1


def find_marks(pages, anchor_tol=ANCHOR_TOL, sets=False):
    """읽는 순서대로 닻(문항 시작), 구획 제목, 멈춤 줄을 모은다. sets 면 공통 지문 머리(「[4~5]」)도.
    돌려주는 값: [{kind:'anchor'|'section'|'stop'|'set', page, col, y, number?, section?, first?, last?}]"""
    marks = []
    for page in pages:
        sx = page["width"] / BASE_W
        for col in (0, 1):
            col_lines = sorted((l for l in page["lines"] if _col_of(l, page) == col), key=lambda l: l["y0"])
            for line in col_lines:
                text = line["text"]
                m = (LOOSE_RE if ANCHOR_LOOSE else ANCHOR_RE).match(text)
                if m and line["size"] >= ANCHOR_MIN_SIZE and abs(line["x0"] - ANCHOR_X[col] * sx) <= anchor_tol:
                    marks.append({"kind": "anchor", "page": page["index"], "col": col, "y": line["y0"], "number": int(m.group(1))})
                    continue
                g = SET_RE.match(text) if sets else None
                if g and abs(line["x0"] - COL_X[col][0] * sx) <= SET_TOL + (ANCHOR_X[col] - COL_X[col][0]) * sx:
                    marks.append({"kind": "set", "page": page["index"], "col": col, "y": line["y0"],
                                  "first": int(g.group(1)), "last": int(g.group(2))})
                    continue
                s = SECTION_RE.search(text)
                if s:
                    marks.append({"kind": "section", "page": page["index"], "col": col, "y": line["y0"], "section": s.group(1)})
                elif is_stop_line(text):
                    marks.append({"kind": "stop", "page": page["index"], "col": col, "y": line["y0"]})
    return marks


def body_top_of(page):
    """본문이 시작하는 y. 첫 쪽처럼 위에 제목 상자가 있으면 그 아래 줄까지 내린다."""
    sy = page["height"] / BASE_H
    limit = TITLE_MAX * sy if TITLE_MAX else page["height"] * 0.3
    upper = [y for y in page.get("hrules", []) if y < limit]
    return (max(upper) + 2.0) if upper else BODY_TOP * sy


def body_rect_of(page):
    """그 쪽의 본문 전체 영역 (손 지정에서 rect 가 null 일 때 쓴다)."""
    sx, sy = page["width"] / BASE_W, page["height"] / BASE_H
    return (COL_X[0][0] * sx, body_top_of(page), COL_X[1][1] * sx, BODY_BOTTOM * sy)


def _slot_rect(page, col, y_top, y_bottom):
    sx = page["width"] / BASE_W
    if is_wide(page):
        return (COL_X[0][0] * sx, y_top, COL_X[1][1] * sx, y_bottom)
    return ((COL_X[col][0] - CLIP_WIDEN[col]) * sx, y_top, COL_X[col][1] * sx, y_bottom)


def _walk(mark, end, by_index, pad):
    """mark 에서 end 바로 앞까지 단과 쪽을 넘어가며 조각을 모은다."""
    last_page = max(by_index)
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
    return fragments


def split_questions(pages, anchor_tol=ANCHOR_TOL, pad=PAD, sets=False):
    """[{seq, number, section, fragments:[{page, rect:(x0,y0,x1,y1)}], passage?}] 를 돌려준다.
    한 문항은 닻에서 다음 닻, 구획 제목, 멈춤 줄, 공통 지문 머리 가운데 먼저 오는 것 바로 앞까지다.
    그 사이에 단이나 쪽이 바뀌면 조각이 여러 개가 된다.
    sets 면 「[4~5]」 머리에서 다음 닻까지를 공통 지문으로 떼어 4, 5번의 passage 로 단다."""
    marks = find_marks(pages, anchor_tol, sets)
    by_index = {p["index"]: p for p in pages}
    questions, section, passage = [], None, None
    for i, mark in enumerate(marks):
        if mark["kind"] == "section":
            section = mark["section"]
            continue
        end = marks[i + 1] if i + 1 < len(marks) else None
        if mark["kind"] == "set":
            passage = {"first": mark["first"], "last": mark["last"], "fragments": _walk(mark, end, by_index, pad)}
            continue
        if mark["kind"] != "anchor":
            continue
        q = {"seq": len(questions) + 1, "number": mark["number"], "section": section,
             "fragments": _walk(mark, end, by_index, pad)}
        if passage and passage["first"] <= mark["number"] <= passage["last"]:
            q["passage"] = [dict(f) for f in passage["fragments"]]
        questions.append(q)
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
