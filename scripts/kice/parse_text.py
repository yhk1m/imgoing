# © 2026 김용현
"""문항 글줄을 발문, 문항내용, 작성방법, 배점, 유형으로 나눈다. 순수 함수."""
import re

STEM_MAX_LINES = 8
STEM_INDENT = 14.0      # 발문 둘째 줄부터의 들여쓰기 한도 (번호 x 기준)
STEM_LINE_GAP = 23.5    # 발문 줄 사이 간격 한도 (발문 안 줄 간격 19~22, 자료 시작은 24 이상)
SCORE_SCAN_LINES = 12
SCORE_MIN_SIZE = 10.5   # 자료 그림 안의 작은 글자(다른 시험 문항)는 배점으로 읽지 않는다
# [2점], (총 10점), 영어 전공의 【2 points】 (2026-12-02)
# 제2외국어의 [2分], [2点], [2 points], [2 Punkte], 【2 puntos】 (2026-12-13)
SCORE_RE = re.compile(r"[\[\(]\s*(?:총\s*)?(\d+(?:\.\d+)?)\s*점\s*[\]\)]|【\s*(\d+(?:\.\d+)?)\s*points?\s*】"
                      r"|[\[【［〔]\s*(\d+(?:\.\d+)?)\s*(?:分|点|points?|Punkte?|puntos?|балл\w*)\s*[\]】］〕]")
BODY_START_RE = re.compile(r"^(①|<\s*보\s*기\s*>\s*$|ㄱ\.)")   # 「<보기>에서 고른 것은?」 줄은 발문이다
WRITE_RE = re.compile(r"^<\s*작성\s*방법\s*>$")
NUMBER_RE = re.compile(r"^\d{1,2}\.\s*")


def _join(lines):
    """글줄을 이어 붙인다. 띄어쓰기는 한 칸으로 맞춘다."""
    return re.sub(r"[ \t]+", " ", " ".join(l["text"] for l in lines)).strip()


def _join_keep_lines(lines):
    return "\n".join(re.sub(r"[ \t]+", " ", l["text"]).strip() for l in lines).strip()


def parse_question(lines, category, section=None, default_score=None):
    """lines: 읽는 순서의 글줄. 돌려주는 값: {발문, 문항내용, 작성방법, 배점, 유형}"""
    # 발문: 번호 줄과 같은 줄에 있거나, 번호 x 에서 조금만 들여쓴 줄이 촘촘히 이어지는 동안.
    # 자료 상자 안의 글은 더 깊이 들여쓰여 있고, 선지와 <보기>는 간격이 벌어지거나 ①, ㄱ. 으로 시작한다.
    stem_end = 1 if lines else 0
    for i in range(1, min(len(lines), STEM_MAX_LINES)):
        line, prev, first = lines[i], lines[i - 1], lines[0]
        # 같은 줄: 번호 줄이나 바로 앞 줄과 높이가 같다 (괄호 빈칸 때문에 한 줄이 둘로 나뉜 경우)
        same_row = abs(line["y0"] - first["y0"]) < 6 or abs(line["y0"] - prev["y0"]) < 6
        close = line["x0"] <= first["x0"] + STEM_INDENT and 0 <= line["y0"] - prev["y0"] < STEM_LINE_GAP
        if not same_row and (not close or BODY_START_RE.match(line["text"].strip())):
            break
        stem_end = i + 1
    stem_lines, rest = lines[:stem_end], lines[stem_end:]
    stem = NUMBER_RE.sub("", _join(stem_lines))

    score = None
    m = SCORE_RE.search(stem)
    if m:
        score = next(g for g in m.groups() if g)
        stem = SCORE_RE.sub("", stem).strip()
    else:
        head = _join([l for l in lines[:SCORE_SCAN_LINES] if l["size"] >= SCORE_MIN_SIZE])
        m = SCORE_RE.search(head)
        # 수학 전공은 수식 조각이 줄마다 갈라져 배점이 앞 12줄 밖에 있다. 기본 배점이 없는 시험만 문항 전체에서 찾는다 (2026-12-03).
        # 1차는 선지나 자료 속 「[3점]」 같은 글을 잘못 잡을 수 있어 기본 배점을 쓴다.
        if not m and default_score is None:
            m = SCORE_RE.search(_join([l for l in lines if l["size"] >= SCORE_MIN_SIZE]))
        if m:
            score = next(g for g in m.groups() if g)
        elif default_score is not None:
            score = str(default_score)

    write_at = next((i for i, l in enumerate(rest) if WRITE_RE.search(l["text"].strip())), None)
    if write_at is None:
        body, write = rest, []
    else:
        body, write = rest[:write_at], rest[write_at + 1:]
    # 발문 끝의 배점이 줄을 넘어가 본문 첫 줄(「[4점]」)로 떨어진 경우 본문에서 뺀다
    if body and SCORE_RE.fullmatch(body[0]["text"].strip()):
        body = body[1:]

    return {"발문": stem, "문항내용": _join_keep_lines(body), "작성방법": _join_write(write),
            "배점": score or "", "유형": _kind(category, section, stem, score)}


def _join_write(lines):
    """작성 방법은 ○ 항목마다 한 줄로 만든다."""
    text = _join(lines)
    return "\n".join(part.strip() for part in re.split(r"(?=[○◦])", text) if part.strip())


def _kind(category, section, stem, score):
    if section:
        return section
    if category.startswith("2차"):   # 「2차 추가」(2012 전문상담교사)도
        return "논술형"
    if category == "1차":
        return "객관식"
    value = float(score) if score else 0.0
    if value >= 10:
        return "논술형"
    if value <= 2 and "서술" not in stem:
        return "기입형"
    return "서술형"


# 공통 지문처럼 발문 없이 줄만 이어 적을 때 (build_exam)
join_lines = _join_keep_lines
