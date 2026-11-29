# 계획 2: 데이터 만들기 (자르기, 글 뽑기, 꼬리표) Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** 지리 2009~2026학년도 임용 기출 PDF에서 문항 그림과 글을 뽑아 `public/data/지리.json`과 `public/images/지리/*.jpg`를 만들고, 과목, 세부과목, 정답개념 초안까지 붙인다.

**Architecture:** PDF의 글자 좌표로 문항 시작(번호 닻)을 찾아 문항별 조각(쪽, 영역) 목록을 만들고, 조각을 잘라 위아래로 이어 붙여 그림 한 장으로 만든다. 글도 같은 조각 안의 글줄에서 뽑는다. 스캔본은 OCR로 같은 모양의 글줄 목록을 만들어 같은 길을 탄다. 2차 논술 20문항은 영역을 손으로 적는다.

**Tech Stack:** Python 3.12, PyMuPDF(fitz) 1.27, Pillow, numpy, pytesseract(Tesseract 5.4), pytest 9.

**설계 문서:** `docs/superpowers/specs/2026-11-29-bokdoroad-rebuild-design.md` 5, 6, 10절

**먼저 끝나 있어야 하는 것:** 계획 1 (`rebuild` 가지, `src/core/questionKey.js`가 일련 키를 씀)

---

## 꼭 알고 시작할 것

- **이 계획의 핵심 코드(`read_pages.py`, `split_questions.py`, `parse_text.py`, `render.py`)는 2026-11-29에 실제 시험지 29개(2010, 2011, 2013 1차와 2014~2026 전공A, 전공B)에 돌려 문항 수와 배점 합이 모두 맞는 것을 확인한 코드다.** 그대로 옮겨 적고, 고칠 때는 시험(`pytest`)이 계속 통과하는지 본다.
- 원본 PDF는 `kice_organized/{학년도}/지리/`에 있다. 이 폴더는 `.gitignore`에 있어 저장소에 없다. 이 컴퓨터에서만 돌릴 수 있다.
- `kice_images/` 폴더(옛 쪽 그림과 옛 크롭)는 쓰지 않는다. 지우지도 않는다.
- 중간 산출물은 `build/`에 둔다(`.gitignore`에 넣었다).
- Tesseract: `C:\Program Files\Tesseract-OCR\tesseract.exe`, 한국어 데이터는 `C:\Users\Public\tessdata`(한글 경로에 두면 안 됨). `pytesseract.get_languages()`는 부르지 않는다(죽는다).
- 추가 요금이 드는 API를 쓰지 않는다. 꼬리표 붙이기(Task 10)는 Claude Code 세션이 그림과 글을 직접 읽어서 한다.
- 파이썬 스크립트는 저장소 뿌리에서 `python scripts/...`로 돌린다. 출력은 UTF-8로 맞춘다(`sys.stdout.reconfigure(encoding="utf-8")`).
- `git add -A`를 쓰지 않는다.

## 확인된 사실

| 항목 | 값 |
|---|---|
| 쪽 크기 (1차, 전공A, 전공B) | 842 x 1191 pt |
| 쪽 크기 (2차) | 729 x 1032 pt, 한 단 |
| 왼쪽 단 번호 x / 오른쪽 단 번호 x | 88 / 433.8 pt |
| 번호 글자 크기 / 본문 글자 크기 | 13.2 / 11.2 pt |
| 발문 둘째 줄 들여쓰기 | 번호 x + 11 pt (자료 상자 안 글은 + 18 pt 이상) |
| 머리 줄 y / 꼬리 줄 y / 단 사이 줄 x | 128 / 1084 / 421 pt |
| 첫 쪽 제목 상자 아래 줄 y | 244~274 pt (해마다 다름. 가로줄에서 읽는다) |
| 구획 제목 | `기입형【1~15】`, `서술형【1~5】`, `논술형【1~2】` (2014, 2015만) |
| 한 단을 안 쓰는 쪽 | 2015 전공B 논술형 (쪽 너비 전체) |
| 그림 안에 든 다른 시험 문항 | 2026 전공B 10번 (9.3pt, `[3점]` 포함) |

시험별 기대값:

| 학년도 | 분류 | 파일 | 방식 | 문항 수 | 배점 합 |
|---|---|---|---|---|---|
| 2009 | 1차 | `09년중등임용1차시험_지리.pdf` | ocr | 40 | 80 |
| 2010 | 1차 | `지리-최종.pdf` | text | 40 | 80 |
| 2011 | 1차 | `2011년중등임용1차-지리.pdf` | text | 40 | 80 |
| 2012 | 1차 | `2012학년도중등임용(1차)-지리.pdf` | ocr | 40 | 80 |
| 2013 | 1차 | `2013 중등1차-지리.pdf` | text | 40 | 80 |
| 2009~2013 | 2차 | 1교시, 2교시 PDF 두 개 | manual | 4 | 표지에서 확인 |
| 2014 | 전공A / 전공B | | text | 20 / 4 | 50 / 30 |
| 2015 | 전공A / 전공B | | text | 14 / 6 | 40 / 40 |
| 2016~2019 | 전공A / 전공B | | text | 14 / 8 | 40 / 40 |
| 2020~2026 | 전공A / 전공B | | text | 12 / 11 | 40 / 40 |

## 파일 구성

| 파일 | 하는 일 |
|---|---|
| `scripts/exams.json` | 시험 목록표 (파일, 방식, 기대 문항 수와 배점 합, 손 지정 영역) |
| `scripts/kice/__init__.py` | 빈 파일 |
| `scripts/kice/read_pages.py` | PDF를 쪽별 글줄 목록으로 (글자 층 또는 OCR) |
| `scripts/kice/split_questions.py` | 글줄에서 문항별 조각 목록 (순수 함수) |
| `scripts/kice/parse_text.py` | 발문, 문항내용, 작성방법, 배점, 유형 (순수 함수) |
| `scripts/kice/render.py` | 조각을 잘라 이어 붙인 그림 |
| `scripts/kice/check.py` | 검사와 점검표 그림 |
| `scripts/kice/store.py` | `지리.json` 읽고 쓰기, 기존 꼬리표 지키며 합치기 |
| `scripts/build_exam.py` | 명령. `python scripts/build_exam.py 2026 전공A` 또는 `--all` |
| `scripts/apply_tags.py` | 꼬리표 초안 파일을 `지리.json`에 넣기 |
| `scripts/answers_1cha.json` | 1차 객관식 정답 (학년도별 40개) |
| `tests_py/` | pytest 시험 |

---

### Task 1: 시험 목록표와 폴더

**Files:**
- Create: `scripts/exams.json`, `scripts/kice/__init__.py`, `tests_py/__init__.py`, `pytest.ini`

- [ ] **Step 1: 정리된 PDF 목록 확인**

Run: `for y in $(seq 2009 2026); do echo "$y: $(ls kice_organized/$y/지리 | tr '\n' '|')"; done`
Expected: 해마다 2~3개 파일. 2020은 `중등1차_지리_전공A.pdf`, `중등1차_지리_전공B.pdf`(연도 없음). 2019는 `2019_중등1차_지리A.pdf`, `2019_중등1차_지리B.pdf`.

- [ ] **Step 2: `scripts/exams.json` 쓰기**

아래 모양으로 36줄을 쓴다(2014~2026 전공A와 전공B 26줄, 2009~2013 1차 5줄, 2차 5줄). 아래는 그 가운데 일곱 줄만 보인 것이다. `file` 값은 Step 1에서 본 실제 파일 이름을 그대로 적는다. `count`와 `total`은 위 「시험별 기대값」 표를 따른다.

```json
[
  {"year": 2026, "category": "전공A", "mode": "text", "files": ["2026_중등1차_지리_전공A.pdf"], "count": 12, "total": 40},
  {"year": 2026, "category": "전공B", "mode": "text", "files": ["2026_중등1차_지리_전공B.pdf"], "count": 11, "total": 40},
  {"year": 2014, "category": "전공A", "mode": "text", "files": ["2014 중등1차-2교시-지리-전공A-문제지-최종.pdf"], "count": 20, "total": 50},
  {"year": 2014, "category": "전공B", "mode": "text", "files": ["2014 중등1차-3교시-지리-전공B-문제지-최종.pdf"], "count": 4, "total": 30},
  {"year": 2013, "category": "1차", "mode": "text", "files": ["2013 중등1차-지리.pdf"], "count": 40, "total": 80, "default_score": 2},
  {"year": 2012, "category": "1차", "mode": "ocr", "files": ["2012학년도중등임용(1차)-지리.pdf"], "count": 40, "total": 80, "default_score": 2},
  {"year": 2013, "category": "2차", "mode": "manual", "files": ["2013학년중등임용2차-지리(1교시).pdf", "2013학년중등임용2차-지리(2교시).pdf"], "count": 4, "total": null, "questions": []}
]
```

- `default_score`: 배점 표기가 없는 문항의 배점(1차는 2).
- `total`이 `null`이면 배점 합 검사를 건너뛴다. 2차는 Task 8에서 표지를 보고 채운다.
- `questions`(manual 방식)와 `overrides`(자동 결과를 문항 하나만 손으로 바꿀 때)는 Task 7, 8에서 쓴다. 모양:

```json
"questions": [
  {"number": 1, "score": "25", "fragments": [{"file": 0, "page": 1, "rect": null}]}
],
"overrides": {"7": [{"file": 0, "page": 3, "rect": [84, 130, 419, 700]}]}
```

`rect`가 `null`이면 그 쪽의 본문 전체(머리 줄 아래부터 꼬리 줄 위까지)다. `overrides`의 키는 일련 번호다.

- [ ] **Step 3: 빈 꾸러미 파일과 pytest 설정**

```bash
mkdir -p scripts/kice tests_py build
printf '' > scripts/kice/__init__.py
printf '' > tests_py/__init__.py
printf '[pytest]\ntestpaths = tests_py\npythonpath = scripts\n' > pytest.ini
```

- [ ] **Step 4: 목록표가 실제 파일과 맞는지 확인**

```bash
python - <<'EOF'
import json, os, sys
sys.stdout.reconfigure(encoding="utf-8")
exams = json.load(open("scripts/exams.json", encoding="utf-8"))
missing = [(e["year"], e["category"], f) for e in exams for f in e["files"]
           if not os.path.exists(f"kice_organized/{e['year']}/지리/{f}")]
print(len(exams), "시험,", "없는 파일:", missing)
EOF
```

Expected: `36 시험, 없는 파일: []`

- [ ] **Step 5: 커밋**

```bash
git add scripts/exams.json scripts/kice/__init__.py tests_py/__init__.py pytest.ini
git commit -m "시험 목록표(exams.json)와 데이터 만들기 폴더"
```

---

### Task 2: 쪽 읽기 (글자 층)

**Files:**
- Create: `scripts/kice/read_pages.py`, `tests_py/test_read_pages.py`

- [ ] **Step 1: 실패하는 시험 쓰기**

`tests_py/test_read_pages.py`:

```python
import os
import pytest
from kice.read_pages import read_text_pdf

PDF = "kice_organized/2026/지리/2026_중등1차_지리_전공A.pdf"
needs_pdf = pytest.mark.skipif(not os.path.exists(PDF), reason="원본 PDF가 이 컴퓨터에 없음")


@needs_pdf
def test_pages_and_lines():
    pages = read_text_pdf(PDF)
    assert len(pages) == 7
    first = pages[0]
    assert round(first["width"]) == 842 and round(first["height"]) == 1191
    texts = [l["text"] for l in first["lines"]]
    assert any(t.startswith("1. 다음은 세계도시체계") for t in texts)


@needs_pdf
def test_title_rule_on_first_page_only():
    pages = read_text_pdf(PDF)
    upper = lambda p: [y for y in p["hrules"] if y < p["height"] * 0.3]
    assert max(upper(pages[0])) > 250      # 제목 상자 아래 줄
    assert max(upper(pages[1])) < 140      # 둘째 쪽은 머리 줄뿐
```

- [ ] **Step 2: 실패 확인**

Run: `python -m pytest tests_py/test_read_pages.py -q`
Expected: FAIL, `ModuleNotFoundError: No module named 'kice.read_pages'`

- [ ] **Step 3: 구현**

`scripts/kice/read_pages.py`:

```python
"""PDF 한 개를 쪽별 글줄 목록으로 읽는다."""
import fitz


def read_text_pdf(path):
    """글자 층이 있는 PDF 용.
    [{index, width, height, lines:[{x0,y0,x1,y1,text,size}], hrules:[y]}] 를 돌려준다.
    hrules 는 쪽 너비의 60% 를 넘는 가로줄의 y 값이다(머리 줄, 제목 상자 아래 줄, 꼬리 줄)."""
    pages = []
    doc = fitz.open(path)
    for index, page in enumerate(doc):
        lines = []
        for block in page.get_text("dict")["blocks"]:
            if block["type"] != 0:
                continue
            for line in block["lines"]:
                text = "".join(span["text"] for span in line["spans"]).strip()
                if not text:
                    continue
                x0, y0, x1, y1 = line["bbox"]
                lines.append({"x0": x0, "y0": y0, "x1": x1, "y1": y1, "text": text,
                              "size": max(span["size"] for span in line["spans"])})
        hrules = sorted(d["rect"].y0 for d in page.get_drawings()
                        if d["rect"].height < 2 and d["rect"].width > page.rect.width * 0.6)
        pages.append({"index": index, "width": page.rect.width, "height": page.rect.height,
                      "lines": lines, "hrules": hrules})
    return pages
```

- [ ] **Step 4: 통과 확인**

Run: `python -m pytest tests_py/test_read_pages.py -q`
Expected: `2 passed`

- [ ] **Step 5: 커밋**

```bash
git add scripts/kice/read_pages.py tests_py/test_read_pages.py
git commit -m "PDF 글자 층을 쪽별 글줄 목록으로 읽기"
```

---

### Task 3: 문항 나누기

**Files:**
- Create: `scripts/kice/split_questions.py`, `tests_py/test_split_questions.py`

- [ ] **Step 1: 실패하는 시험 쓰기**

지어낸 작은 쪽으로 규칙 하나하나를 시험한다. `tests_py/test_split_questions.py`:

```python
from kice.split_questions import split_questions, find_marks, lines_in


def line(x, y, text, size=11.2, x1=None):
    return {"x0": x, "y0": y, "x1": x1 if x1 is not None else x + 300, "y1": y + 12, "text": text, "size": size}


def page(index, lines, hrules=(128.0, 1084.0)):
    return {"index": index, "width": 842.0, "height": 1191.0, "lines": lines, "hrules": list(hrules)}


def test_two_questions_in_one_column():
    pages = [page(0, [line(88, 143, "1. 다음은", 13.2), line(88, 600, "2. 다음은", 13.2)])]
    qs = split_questions(pages)
    assert [q["number"] for q in qs] == [1, 2]
    assert len(qs[0]["fragments"]) == 1
    x0, y0, x1, y1 = qs[0]["fragments"][0]["rect"]
    assert (round(x0), round(x1)) == (84, 419)
    assert y0 < 143 < y1 < 600


def test_question_continues_into_next_column_and_page():
    pages = [
        page(0, [line(88, 143, "1. 다음은", 13.2), line(434, 500, "본문 계속")]),
        page(1, [line(434, 300, "2. 다음은", 13.2)]),
    ]
    q1 = split_questions(pages)[0]
    slots = [(f["page"], round(f["rect"][0])) for f in q1["fragments"]]
    # 첫 쪽 왼쪽 단, 첫 쪽 오른쪽 단, 둘째 쪽 왼쪽 단, 둘째 쪽 오른쪽 단의 2번 위
    assert slots == [(0, 84), (0, 423), (1, 84), (1, 423)]
    assert q1["fragments"][-1]["rect"][3] < 300


def test_numbered_list_inside_passage_is_not_an_anchor():
    pages = [page(0, [line(88, 143, "1. 다음은", 13.2), line(104, 300, "1. 입지와 교통"), line(88, 600, "2. 다음은", 13.2)])]
    assert [q["number"] for q in split_questions(pages)] == [1, 2]


def test_small_print_question_inside_figure_is_not_an_anchor():
    pages = [page(0, [line(88, 143, "10. 다음은", 13.2), line(88, 354, "1. 표는 지도에", 9.3)])]
    assert [q["number"] for q in split_questions(pages)] == [10]


def test_section_title_resets_numbers_and_sets_section():
    pages = [page(0, [
        line(96, 135, "기입형【1~2】"), line(88, 160, "1. 가", 13.2), line(88, 400, "2. 나", 13.2),
        line(96, 700, "서술형【1~1】"), line(88, 730, "1. 다", 13.2),
    ])]
    qs = split_questions(pages)
    assert [(q["seq"], q["number"], q["section"]) for q in qs] == [(1, 1, "기입형"), (2, 2, "기입형"), (3, 1, "서술형")]
    # 2번은 구획 제목 바로 위에서 끝난다
    assert qs[1]["fragments"][-1]["rect"][3] < 700


def test_stop_line_ends_the_last_question():
    pages = [page(0, [line(88, 143, "1. 가", 13.2), line(533, 1046, "<수고하셨습니다.>")])]
    q = split_questions(pages)[0]
    assert q["fragments"][-1]["rect"][3] < 1046


def test_first_page_body_starts_below_title_rule():
    pages = [page(0, [line(88, 341, "1. 가", 13.2), line(434, 283, "2. 나", 13.2)], hrules=(128.0, 221.0, 274.0, 1084.0)),
             page(1, [line(88, 143, "3. 다", 13.2)])]
    q2 = split_questions(pages)[1]
    # 2번은 오른쪽 단에서 시작해 다음 쪽 3번 앞에서 끝난다. 제목 상자(274 위)는 어느 조각에도 없다.
    assert all(f["rect"][1] >= 274 for f in q2["fragments"] if f["page"] == 0)


def test_wide_page_uses_full_width():
    wide = [line(88, 178, "1. 온대 기후", 13.2, x1=750)] + [line(99, 500 + 19 * i, "긴 줄", x1=750) for i in range(4)]
    q = split_questions([page(0, wide)])[0]
    x0, _, x1, _ = q["fragments"][0]["rect"]
    assert (round(x0), round(x1)) == (84, 758)


def test_lines_in_returns_reading_order():
    pages = [page(0, [line(88, 143, "1. 가", 13.2), line(99, 163, "둘째 줄"), line(434, 150, "오른쪽 단")])]
    q = split_questions(pages)[0]
    assert [l["text"] for l in lines_in(pages, q["fragments"])] == ["1. 가", "둘째 줄", "오른쪽 단"]
```

- [ ] **Step 2: 실패 확인**

Run: `python -m pytest tests_py/test_split_questions.py -q`
Expected: FAIL, `No module named 'kice.split_questions'`

- [ ] **Step 3: 구현**

`scripts/kice/split_questions.py`:

```python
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


def split_questions(pages, anchor_tol=ANCHOR_TOL):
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
        y_top = mark["y"] - PAD
        while True:
            page = by_index[slot[0]]
            sy = page["height"] / BASE_H
            body_top, body_bottom = body_top_of(page), BODY_BOTTOM * sy
            if end and (end["page"], end["col"]) == slot:
                y_bottom = end["y"] - PAD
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
```

조각 가운데에는 잉크가 없는 빈 영역도 있다(예: 다음 문항이 다음 단 맨 위에서 시작할 때의 꼬리 조각). 빈 조각은 그림을 만들 때(Task 5) 버린다.

- [ ] **Step 4: 통과 확인**

Run: `python -m pytest tests_py/test_split_questions.py -q`
Expected: `9 passed`

- [ ] **Step 5: 커밋**

```bash
git add scripts/kice/split_questions.py tests_py/test_split_questions.py
git commit -m "번호 닻과 단 경계로 문항별 조각 나누기"
```

---

### Task 4: 글 나누기

**Files:**
- Create: `scripts/kice/parse_text.py`, `tests_py/test_parse_text.py`

- [ ] **Step 1: 실패하는 시험 쓰기**

`tests_py/test_parse_text.py`:

```python
from kice.parse_text import parse_question


def L(x, y, text, size=11.2):
    return {"x0": x, "y0": y, "x1": x + 300, "y1": y + 12, "text": text, "size": size}


def test_fill_in_question():
    lines = [L(88, 143, "3. 다음은 안개에 관한 설명이다. 괄호 안의 ㉠과 ㉡에 해당하는", 13.2),
             L(99, 163, "용어를 순서대로 쓰시오. [2점]"),
             L(116, 200, "안개가 발생하는 과정 중 하나는"), L(106, 219, "냉각되어 응결 현상이 일어나는 것이다.")]
    r = parse_question(lines, "전공A")
    assert r["발문"] == "다음은 안개에 관한 설명이다. 괄호 안의 ㉠과 ㉡에 해당하는 용어를 순서대로 쓰시오."
    assert r["배점"] == "2" and r["유형"] == "기입형"
    assert r["문항내용"].startswith("안개가 발생하는") and r["작성방법"] == ""


def test_essay_with_writing_instructions():
    lines = [L(88, 143, "9. 다음은 지리 수업 설계에 관한 자료이다. <작성 방법>에 따라", 13.2),
             L(99, 163, "서술하시오. [4점]"),
             L(160, 197, "<자료 1> 교사의 수업 일지"), L(116, 240, "지리교육의 목적은"),
             L(568, 146, "<작성 방법>"),
             L(440, 180, "◦괄호 안의 ㉠에 들어갈 단어를 쓰고,"), L(450, 199, "제시할 것."),
             L(440, 218, "◦밑줄 친 ㉢과 같이 판단하게 된 근거를 서술할 것.")]
    r = parse_question(lines, "전공A")
    assert r["발문"] == "다음은 지리 수업 설계에 관한 자료이다. <작성 방법>에 따라 서술하시오."
    assert r["배점"] == "4" and r["유형"] == "서술형"
    assert "<자료 1>" in r["문항내용"] and "작성 방법" not in r["문항내용"]
    assert r["작성방법"].split("\n") == ["◦괄호 안의 ㉠에 들어갈 단어를 쓰고, 제시할 것.",
                                       "◦밑줄 친 ㉢과 같이 판단하게 된 근거를 서술할 것."]


def test_two_point_question_that_says_describe_is_essay():
    lines = [L(88, 143, "5. 다음을 읽고 ㉠의 까닭을 서술하시오. [2점]", 13.2)]
    assert parse_question(lines, "전공B")["유형"] == "서술형"


def test_ten_points_is_long_essay():
    lines = [L(88, 143, "8. 다음을 읽고 논하시오. [10점]", 13.2)]
    assert parse_question(lines, "전공B")["유형"] == "논술형"


def test_section_wins_over_score():
    lines = [L(88, 143, "1. (가)는 글이고 이유를 설명하시오. [5점]", 13.2)]
    assert parse_question(lines, "전공B", section="서술형")["유형"] == "서술형"


def test_objective_question_with_number_on_its_own_line():
    lines = [L(434, 708, "16.", 13.2), L(460, 710, "그림은 매스 무브먼트를 유형별로 분류한 것이다. A～D에"),
             L(445, 730, "대한 설명으로 옳지 않은 것은?"),
             L(445, 958, "①A는 급경사의 사면에서"), L(445, 996, "②B는 건조지역 산지에서")]
    r = parse_question(lines, "1차", default_score=2)
    assert r["발문"] == "그림은 매스 무브먼트를 유형별로 분류한 것이다. A～D에 대한 설명으로 옳지 않은 것은?"
    assert r["배점"] == "2" and r["유형"] == "객관식"
    assert r["문항내용"].startswith("①A는")


def test_objective_question_with_explicit_score():
    lines = [L(88, 364, "1.", 13.2), L(114, 366, "다음 중 옳은"), L(99, 404, "것은? [2.5점]"), L(99, 440, "①가")]
    r = parse_question(lines, "1차", default_score=2)
    assert r["배점"] == "2.5" and r["발문"] == "다음 중 옳은 것은?"


def test_score_inside_small_print_figure_is_ignored():
    lines = [L(88, 143, "10. 다음은 평가 협의회 자료이다. <작성 방법>에 따라", 13.2), L(99, 163, "서술하시오. [4점]"),
             L(104, 354, "1. 표는 지도에 표시된 세 지역의", 9.3), L(114, 370, "옳은 것은? [3점]", 9.3)]
    assert parse_question(lines, "전공B")["배점"] == "4"


def test_score_split_from_stem_is_still_found():
    lines = [L(88, 178, "1. 온대 기후 지역을 흐르는 자연 하천의 모식도를 보고 물음에 답하시오.", 13.2),
             L(107, 502, "강우 시 (가) 지역의 산지 사면에서"), L(99, 559, "특징을 설명하시오. [10점]")]
    r = parse_question(lines, "전공B", section="논술형")
    assert r["배점"] == "10" and r["발문"].endswith("물음에 답하시오.")
```

- [ ] **Step 2: 실패 확인**

Run: `python -m pytest tests_py/test_parse_text.py -q`
Expected: FAIL, `No module named 'kice.parse_text'`

- [ ] **Step 3: 구현**

`scripts/kice/parse_text.py`:

```python
"""문항 글줄을 발문, 문항내용, 작성방법, 배점, 유형으로 나눈다. 순수 함수."""
import re

STEM_MAX_LINES = 8
STEM_INDENT = 14.0      # 발문 둘째 줄부터의 들여쓰기 한도 (번호 x 기준)
STEM_LINE_GAP = 28.0    # 발문 줄 사이 간격 한도
SCORE_SCAN_LINES = 12
SCORE_MIN_SIZE = 10.5   # 자료 그림 안의 작은 글자(다른 시험 문항)는 배점으로 읽지 않는다
SCORE_RE = re.compile(r"[\[\(]\s*(?:총\s*)?(\d+(?:\.\d+)?)\s*점\s*[\]\)]")
BODY_START_RE = re.compile(r"^(①|<\s*보\s*기\s*>|ㄱ\.)")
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
        same_row = abs(line["y0"] - first["y0"]) < 6
        close = line["x0"] <= first["x0"] + STEM_INDENT and 0 <= line["y0"] - prev["y0"] < STEM_LINE_GAP
        if not same_row and (not close or BODY_START_RE.match(line["text"].strip())):
            break
        stem_end = i + 1
    stem_lines, rest = lines[:stem_end], lines[stem_end:]
    stem = NUMBER_RE.sub("", _join(stem_lines))

    score = None
    m = SCORE_RE.search(stem)
    if m:
        score = m.group(1)
        stem = SCORE_RE.sub("", stem).strip()
    else:
        head = _join([l for l in lines[:SCORE_SCAN_LINES] if l["size"] >= SCORE_MIN_SIZE])
        m = SCORE_RE.search(head)
        if m:
            score = m.group(1)
        elif default_score is not None:
            score = str(default_score)

    write_at = next((i for i, l in enumerate(rest) if WRITE_RE.search(l["text"].strip())), None)
    if write_at is None:
        body, write = rest, []
    else:
        body, write = rest[:write_at], rest[write_at + 1:]

    return {"발문": stem, "문항내용": _join_keep_lines(body), "작성방법": _join_write(write),
            "배점": score or "", "유형": _kind(category, section, stem, score)}


def _join_write(lines):
    """작성 방법은 ○ 항목마다 한 줄로 만든다."""
    text = _join(lines)
    return "\n".join(part.strip() for part in re.split(r"(?=[○◦])", text) if part.strip())


def _kind(category, section, stem, score):
    if section:
        return section
    if category == "2차":
        return "논술형"
    if category == "1차":
        return "객관식"
    value = float(score) if score else 0.0
    if value >= 10:
        return "논술형"
    if value <= 2 and "서술" not in stem:
        return "기입형"
    return "서술형"
```

참고: 1차 객관식의 배점은 2점이 기본이고 1.5점, 2.5점짜리에만 표기가 있다. 「배점 표기가 선지 뒤 먼 줄에 있는」 문항은 없었다.

- [ ] **Step 4: 통과 확인**

Run: `python -m pytest tests_py/test_parse_text.py -q`
Expected: `9 passed`

- [ ] **Step 5: 실제 시험지 전체로 확인하는 시험 더하기**

`tests_py/test_real_exams.py`:

```python
"""실제 시험지에서 문항 수와 배점 합이 목록표와 맞는지 본다. PDF가 없으면 건너뛴다."""
import json
import os
import pytest
from kice.read_pages import read_text_pdf
from kice.split_questions import split_questions, lines_in
from kice.parse_text import parse_question

EXAMS = [e for e in json.load(open("scripts/exams.json", encoding="utf-8")) if e["mode"] == "text"]


def _path(exam):
    return f"kice_organized/{exam['year']}/지리/{exam['files'][0]}"


@pytest.mark.parametrize("exam", EXAMS, ids=lambda e: f"{e['year']}_{e['category']}")
def test_count_and_total(exam):
    if not os.path.exists(_path(exam)):
        pytest.skip("원본 PDF가 이 컴퓨터에 없음")
    pages = read_text_pdf(_path(exam))
    questions = split_questions(pages)
    rows = [parse_question(lines_in(pages, q["fragments"]), exam["category"], q["section"], exam.get("default_score"))
            for q in questions]
    assert len(rows) == exam["count"]
    assert all(r["발문"] and r["배점"] for r in rows)
    assert sum(float(r["배점"]) for r in rows) == exam["total"]


def test_types_2026():
    exam = next(e for e in EXAMS if e["year"] == 2026 and e["category"] == "전공A")
    if not os.path.exists(_path(exam)):
        pytest.skip("원본 PDF가 이 컴퓨터에 없음")
    pages = read_text_pdf(_path(exam))
    kinds = [parse_question(lines_in(pages, q["fragments"]), "전공A", q["section"])["유형"] for q in split_questions(pages)]
    assert kinds == ["기입형"] * 4 + ["서술형"] * 8
```

Run: `python -m pytest tests_py -q`
Expected: 모두 통과(text 방식 29개 시험 + 앞의 시험들). 실패하는 시험이 있으면 그 시험지의 그 문항 글줄을 찍어 보고(`lines_in` 결과의 x0, y0, size, text) 규칙을 고친다. 시험 기대값을 고치지 않는다.

- [ ] **Step 6: 커밋**

```bash
git add scripts/kice/parse_text.py tests_py/test_parse_text.py tests_py/test_real_exams.py
git commit -m "문항 글을 발문, 문항내용, 작성방법, 배점, 유형으로 나누기"
```

---

### Task 5: 그림 만들기

**Files:**
- Create: `scripts/kice/render.py`, `tests_py/test_render.py`

- [ ] **Step 1: 실패하는 시험 쓰기**

`tests_py/test_render.py`:

```python
import os
import fitz
import pytest
from kice.read_pages import read_text_pdf
from kice.split_questions import split_questions
from kice.render import render_question

PDF = "kice_organized/2026/지리/2026_중등1차_지리_전공A.pdf"
needs_pdf = pytest.mark.skipif(not os.path.exists(PDF), reason="원본 PDF가 이 컴퓨터에 없음")


@needs_pdf
def test_single_and_stitched_questions():
    pages = read_text_pdf(PDF)
    qs = split_questions(pages)
    doc = fitz.open(PDF)
    q1 = render_question(doc, qs[0]["fragments"])     # 한 조각 (오른쪽 단 위쪽 빈 조각은 버려진다)
    q9 = render_question(doc, qs[8]["fragments"])     # 왼쪽 단 + 오른쪽 단의 작성 방법
    assert q1.width == q9.width == 931
    assert 1000 < q1.height < 1400
    assert q9.height > 2400


def test_blank_fragments_give_none():
    doc = fitz.open()
    doc.new_page(width=842, height=1191)
    assert render_question(doc, [{"page": 0, "rect": (84, 130, 419, 600)}]) is None
```

- [ ] **Step 2: 실패 확인**

Run: `python -m pytest tests_py/test_render.py -q`
Expected: FAIL, `No module named 'kice.render'`

- [ ] **Step 3: 구현**

`scripts/kice/render.py`:

```python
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
```

- [ ] **Step 4: 통과 확인**

Run: `python -m pytest tests_py/test_render.py -q`
Expected: `2 passed`

- [ ] **Step 5: 커밋**

```bash
git add scripts/kice/render.py tests_py/test_render.py
git commit -m "문항 조각을 이어 붙여 그림 한 장으로"
```

---

### Task 6: 저장, 검사, 명령 (2014~2026과 2010, 2011, 2013 1차)

**Files:**
- Create: `scripts/kice/store.py`, `scripts/kice/check.py`, `scripts/build_exam.py`, `tests_py/test_store.py`

- [ ] **Step 1: 저장 모듈의 실패하는 시험 쓰기**

`tests_py/test_store.py`:

```python
from kice.store import merge_rows, sort_and_number

AUTO = {"학년도": "2026", "분류": "전공A", "번호": "3", "일련": 3, "유형": "기입형", "배점": "2",
        "발문": "새 발문", "문항내용": "새 내용", "작성방법": ""}


def test_new_row_gets_empty_tags():
    rows = merge_rows([], [AUTO])
    assert rows[0]["과목"] == "" and rows[0]["정답개념"] == [] and rows[0]["개념검수"] is False and rows[0]["답"] == ""


def test_existing_row_keeps_tags_and_text():
    old = dict(AUTO, 발문="사람이 고친 발문", 과목="자연지리", 세부과목="기후", 정답개념=["이류 안개"], 개념검수=True, 답="")
    rows = merge_rows([old], [AUTO])
    assert rows[0]["발문"] == "사람이 고친 발문"
    assert rows[0]["과목"] == "자연지리" and rows[0]["정답개념"] == ["이류 안개"] and rows[0]["개념검수"] is True


def test_retext_overwrites_text_but_not_tags():
    old = dict(AUTO, 발문="옛 발문", 과목="자연지리", 세부과목="기후", 정답개념=["이류 안개"], 개념검수=True, 답="")
    rows = merge_rows([old], [AUTO], retext=True)
    assert rows[0]["발문"] == "새 발문" and rows[0]["과목"] == "자연지리"


def test_other_exams_are_untouched():
    other = dict(AUTO, 학년도="2025", 발문="다른 시험")
    assert len(merge_rows([other], [AUTO])) == 2


def test_sort_newest_first_and_number():
    a = dict(AUTO, 학년도="2025", 분류="전공B", 일련=1)
    b = dict(AUTO, 학년도="2026", 분류="전공B", 일련=2)
    c = dict(AUTO, 학년도="2026", 분류="전공A", 일련=12)
    rows = sort_and_number([a, b, c])
    assert [(r["학년도"], r["분류"], r["일련"], r["순번"]) for r in rows] == [
        ("2026", "전공A", 12, 1), ("2026", "전공B", 2, 2), ("2025", "전공B", 1, 3)]
```

- [ ] **Step 2: 실패 확인**

Run: `python -m pytest tests_py/test_store.py -q`
Expected: FAIL, `No module named 'kice.store'`

- [ ] **Step 3: `scripts/kice/store.py` 구현**

```python
"""지리.json 읽고 쓰기. 다시 만들 때 사람이 붙인 꼬리표와 고친 글을 지킨다."""
import json
import os

DATA_PATH = "public/data/지리.json"
CATEGORY_ORDER = ["전공A", "전공B", "1차", "2차"]
TEXT_FIELDS = ["발문", "문항내용", "작성방법", "배점", "유형"]
TAG_DEFAULTS = {"과목": "", "세부과목": "", "답": "", "정답개념": [], "개념검수": False}
FIELD_ORDER = ["순번", "학년도", "분류", "번호", "일련", "유형", "배점", "과목", "세부과목",
               "발문", "문항내용", "작성방법", "답", "정답개념", "개념검수"]


def key_of(row):
    return (str(row["학년도"]), row["분류"], int(row["일련"]))


def load(path=DATA_PATH):
    if not os.path.exists(path):
        return []
    with open(path, encoding="utf-8") as f:
        return json.load(f)


def merge_rows(existing, new_rows, retext=False):
    """new_rows(자동으로 뽑은 줄)를 existing 에 합친다.
    이미 있는 문항은 꼬리표를 그대로 두고, 글 칸도 retext 가 아니면 그대로 둔다."""
    by_key = {key_of(r): r for r in existing}
    for new in new_rows:
        old = by_key.get(key_of(new))
        if old is None:
            row = dict(new)
            for field, default in TAG_DEFAULTS.items():
                row.setdefault(field, list(default) if isinstance(default, list) else default)
            by_key[key_of(new)] = row
        else:
            old["번호"] = new["번호"]
            if retext:
                for field in TEXT_FIELDS:
                    old[field] = new[field]
    return list(by_key.values())


def sort_and_number(rows):
    """최근 학년도 먼저, 분류 순서, 일련 순서로 늘어놓고 순번을 다시 매긴다."""
    rows = sorted(rows, key=lambda r: (-int(r["학년도"]), CATEGORY_ORDER.index(r["분류"]), int(r["일련"])))
    out = []
    for i, row in enumerate(rows, 1):
        row["순번"] = i
        out.append({field: row[field] for field in FIELD_ORDER if field in row})
    return out


def save(rows, path=DATA_PATH):
    with open(path, "w", encoding="utf-8", newline="\n") as f:
        json.dump(rows, f, ensure_ascii=False, indent=1)
        f.write("\n")
```

Run: `python -m pytest tests_py/test_store.py -q`
Expected: `5 passed`

- [ ] **Step 4: `scripts/kice/check.py` 쓰기**

```python
"""만든 문항을 검사하고, 시험 한 회의 그림을 한 장에 모은 점검표를 만든다."""
import re

from PIL import Image, ImageDraw

MIN_HEIGHT = 150
MAX_HEIGHT = 6600      # 200dpi 쪽 높이(약 3300px)의 두 배
SHEET_HEIGHT = 1500


def check_exam(exam, rows, images):
    """문제점을 글로 적은 목록을 돌려준다. 비어 있으면 통과."""
    problems = []
    if len(rows) != exam["count"]:
        problems.append(f"문항 수 {len(rows)} (기대 {exam['count']})")
    if exam.get("total") is not None:
        total = sum(float(r["배점"] or 0) for r in rows)
        if total != exam["total"]:
            problems.append(f"배점 합 {total:g} (기대 {exam['total']})")
    for row, img in zip(rows, images):
        name = f"일련 {row['일련']} ({row['번호']}번)"
        if img is None:
            problems.append(f"{name}: 그림이 비어 있음")
            continue
        if img.height < MIN_HEIGHT or img.height > MAX_HEIGHT:
            problems.append(f"{name}: 그림 높이 {img.height}px")
        if not row["발문"]:
            problems.append(f"{name}: 발문 없음")
        if not row["배점"]:
            problems.append(f"{name}: 배점 없음")
        problems.extend(f"{name}: {msg}" for msg in completeness_problems(row))
    return problems


def completeness_problems(row):
    """문항이 끝까지 잘려 들어왔는지 글로 확인한다 (2026-11-30 사용자 요청: 작성 방법까지 온전히).
    그림과 글은 같은 조각에서 나오므로, 글이 끝까지 있으면 그림도 끝까지 있다."""
    out = []
    write = row.get("작성방법", "")
    if re.search(r"<\s*작성\s*방법\s*>", row["발문"]) and not write:
        out.append("발문은 <작성 방법>을 말하는데 작성 방법이 없음 (아래가 잘렸을 수 있음)")
    if write:
        last = write.strip().split("\n")[-1].strip()
        if not last.endswith((".", ".)")):
            out.append(f"작성 방법 마지막 항목이 '것.'으로 끝나지 않음: {last[-20:]}")
    if row["유형"] == "객관식" and "⑤" not in row.get("문항내용", ""):
        out.append("객관식인데 ⑤ 선택지가 없음 (아래가 잘렸을 수 있음)")
    return out


def contact_sheet(rows, images, path):
    """그림을 같은 높이로 줄여 옆으로 늘어놓는다. 위에 일련, 번호, 유형, 배점을 적는다."""
    thumbs = []
    for row, img in zip(rows, images):
        if img is None:
            continue
        scale = min(1.0, (SHEET_HEIGHT - 30) / img.height)
        thumb = img.resize((max(1, int(img.width * scale)), max(1, int(img.height * scale))))
        thumbs.append((f"{row['일련']}: {row['번호']}  {row['배점']}", thumb))
    if not thumbs:
        return
    width = sum(t.width for _, t in thumbs) + 10 * (len(thumbs) + 1)
    sheet = Image.new("RGB", (width, SHEET_HEIGHT), (190, 30, 30))
    draw = ImageDraw.Draw(sheet)
    x = 10
    for label, thumb in thumbs:
        draw.rectangle((x, 0, x + thumb.width, 26), fill="white")
        draw.text((x + 4, 6), label, fill="black")
        sheet.paste(thumb, (x, 30))
        x += thumb.width + 10
    sheet.save(path, format="JPEG", quality=75)
```

(점검표의 글자는 기본 글꼴이라 한글이 안 나온다. 그래서 숫자만 적는다.)

`completeness_problems`의 시험을 `tests_py/test_store.py` 끝에 덧붙인다.

```python
from kice.check import completeness_problems

BASE = {"발문": "다음은 자료이다. <작성 방법>에 따라 서술하시오.", "유형": "서술형", "문항내용": "자료"}


def test_complete_question_passes():
    assert completeness_problems(dict(BASE, 작성방법="○ ㉠을 쓸 것.\n○ 근거를 서술할 것.")) == []


def test_missing_write_section_is_caught():
    assert completeness_problems(dict(BASE, 작성방법=""))


def test_cut_write_section_is_caught():
    assert completeness_problems(dict(BASE, 작성방법="○ ㉠을 쓸 것.\n○ 밑줄 친 ㉡과 같이 판단하게 된"))


def test_cut_multiple_choice_is_caught():
    row = {"발문": "옳은 것은?", "유형": "객관식", "작성방법": "", "문항내용": "① 가 ② 나 ③ 다"}
    assert completeness_problems(row)
```

Run: `python -m pytest tests_py/test_store.py -q`
Expected: `9 passed`

검사에서 걸린 문항은 점검표 그림으로 눈으로 보고, 실제로 잘렸으면 `exams.json`의 `overrides`로 영역을 고친다. 작성 방법이 「것.」으로 끝나지 않는 문항이 원래 그런 것이면(예: 「~하시오.」) 그 문항만 점검 목록에 그렇다고 적고 넘어간다.

- [ ] **Step 5: `scripts/build_exam.py` 쓰기**

```python
"""시험 한 회를 잘라 지리.json 과 그림을 만든다.

  python scripts/build_exam.py 2026 전공A
  python scripts/build_exam.py --all
  python scripts/build_exam.py 2026 전공A --retext     글 칸도 새로 뽑은 것으로 덮어쓴다
"""
import argparse
import json
import os
import sys

import fitz

sys.path.insert(0, os.path.dirname(__file__))
from kice import store                                           # noqa: E402
from kice.check import check_exam, contact_sheet                 # noqa: E402
from kice.parse_text import parse_question                       # noqa: E402
from kice.read_pages import read_text_pdf, read_scan_pdf         # noqa: E402
from kice.render import render_question, save_jpeg               # noqa: E402
from kice.split_questions import split_questions, lines_in, body_rect_of   # noqa: E402

sys.stdout.reconfigure(encoding="utf-8")

EXAM_CODE = {"1차": "p1", "2차": "p2", "전공A": "a", "전공B": "b"}
IMAGE_DIR = "public/images/지리"
CHECK_DIR = "build/check"


def pdf_path(exam, index=0):
    return f"kice_organized/{exam['year']}/지리/{exam['files'][index]}"


def build_auto(exam):
    """text, ocr 방식: 번호 닻으로 나눈다. (문항 목록, 쪽 목록) 을 돌려준다."""
    if exam["mode"] == "ocr":
        pages = read_scan_pdf(pdf_path(exam))
        questions = split_questions(pages, anchor_tol=12.0)
    else:
        pages = read_text_pdf(pdf_path(exam))
        questions = split_questions(pages)
    for seq, fragments in (exam.get("overrides") or {}).items():
        target = next(q for q in questions if q["seq"] == int(seq))
        target["fragments"] = [_fragment(f, [pages]) for f in fragments]
    return questions, [pages]


def build_manual(exam):
    """manual 방식: exams.json 에 적힌 영역을 그대로 쓴다."""
    page_sets = [read_text_pdf(pdf_path(exam, i)) for i in range(len(exam["files"]))]
    questions = []
    for seq, q in enumerate(exam["questions"], 1):
        questions.append({"seq": seq, "number": q["number"], "section": None, "score": q.get("score"),
                          "fragments": [_fragment(f, page_sets) for f in q["fragments"]]})
    return questions, page_sets


def _fragment(spec, page_sets):
    file_index = spec.get("file", 0)
    page = page_sets[file_index][spec["page"]]
    rect = tuple(spec["rect"]) if spec.get("rect") else body_rect_of(page)
    return {"file": file_index, "page": spec["page"], "rect": rect}


def build(exam, retext=False):
    questions, page_sets = build_manual(exam) if exam["mode"] == "manual" else build_auto(exam)
    docs = [fitz.open(pdf_path(exam, i)) for i in range(len(exam["files"]))]
    os.makedirs(IMAGE_DIR, exist_ok=True)
    os.makedirs(CHECK_DIR, exist_ok=True)

    rows, images = [], []
    for q in questions:
        lines = []
        for frag in q["fragments"]:
            lines.extend(lines_in(page_sets[frag.get("file", 0)], [frag]))
        parsed = parse_question(lines, exam["category"], q["section"], exam.get("default_score"))
        if q.get("score"):
            parsed["배점"] = str(q["score"])
        rows.append({"학년도": str(exam["year"]), "분류": exam["category"], "번호": str(q["number"]), "일련": q["seq"], **parsed})
        images.append(render_question(docs, q["fragments"]))

    code = EXAM_CODE[exam["category"]]
    problems = check_exam(exam, rows, images)
    contact_sheet(rows, images, f"{CHECK_DIR}/{exam['year']}_{code}.jpg")
    label = f"{exam['year']} {exam['category']}"
    if problems:
        print(f"[실패] {label}: " + "; ".join(problems))
        return False

    for row, img in zip(rows, images):
        save_jpeg(img, f"{IMAGE_DIR}/{exam['year']}_{code}_{row['일련']:02d}.jpg")
    merged = store.merge_rows(store.load(), rows, retext=retext)
    store.save(store.sort_and_number(merged))
    print(f"[통과] {label}: {len(rows)}문항")
    return True


def main():
    parser = argparse.ArgumentParser()
    parser.add_argument("year", nargs="?", type=int)
    parser.add_argument("category", nargs="?")
    parser.add_argument("--all", action="store_true")
    parser.add_argument("--mode", help="--all 과 함께: text, ocr, manual 가운데 하나만")
    parser.add_argument("--retext", action="store_true")
    args = parser.parse_args()

    exams = json.load(open("scripts/exams.json", encoding="utf-8"))
    if args.all:
        chosen = [e for e in exams if not args.mode or e["mode"] == args.mode]
    else:
        chosen = [e for e in exams if e["year"] == args.year and e["category"] == args.category]
    if not chosen:
        sys.exit("맞는 시험이 exams.json 에 없어요")
    results = [build(e, args.retext) for e in chosen]
    sys.exit(0 if all(results) else 1)


if __name__ == "__main__":
    main()
```

`read_scan_pdf`는 Task 7에서 만든다. 이 단계에서는 `scripts/kice/read_pages.py` 끝에 임시로 다음을 넣어 import가 되게 한다.

```python
def read_scan_pdf(path):
    raise NotImplementedError("스캔본 읽기는 Task 7에서 만든다")
```

`render.py`의 `render_question`은 조각의 `file`을 보고 문서를 고르므로 자동 방식 조각(`file` 없음)은 첫 문서에서 잘린다.

- [ ] **Step 6: 견본 데이터 지우고 2026 전공A 한 회 돌리기**

계획 1에서 넣은 견본 3문항과 견본 그림을 지운다.

```bash
printf '[]\n' > public/data/지리.json
rm public/images/지리/*.jpg
python scripts/build_exam.py 2026 전공A
```

Expected: `[통과] 2026 전공A: 12문항`. `public/images/지리/2026_a_01.jpg`~`2026_a_12.jpg`와 `build/check/2026_a.jpg`가 생긴다.

- [ ] **Step 7: 점검표를 눈으로 보기**

`build/check/2026_a.jpg`를 Read 도구로 연다. 확인할 것:
- 12칸이 있고 칸마다 문항 하나가 온전히 들어 있다(옆 문항의 머리나 꼬리가 섞이지 않음).
- 9번(왼쪽 단 자료 + 오른쪽 단 작성 방법)과 12번(두 단)이 한 칸에 이어 붙어 있다.
- 시험 제목 상자, 쪽 번호, 평가원 로고, 「수고하셨습니다」가 없다.

`public/images/지리/2026_a_09.jpg`도 열어 글자가 또렷한지 본다.

- [ ] **Step 8: text 방식 전체 돌리기**

Run: `python scripts/build_exam.py --all --mode text`
Expected: 29줄 모두 `[통과]`. 문항 수 합은 40×3 + (20+4) + (14+6) + (14+8)×4 + (12+11)×7 = 120 + 24 + 20 + 88 + 161 = 413.

Run: `python -c "import json;d=json.load(open('public/data/지리.json',encoding='utf-8'));print(len(d))"; ls public/images/지리 | wc -l`
Expected: `413`과 `413`.

- [ ] **Step 9: 점검표 29장 훑어보기**

`build/check/`의 그림을 하나씩 Read 도구로 열어 Step 7과 같은 기준으로 본다. 특히:
- 2014, 2015 전공A와 전공B: 구획 제목(`기입형【1~15】` 등)이 어느 칸에도 없다. 2015 전공B 논술형 두 문항은 쪽 너비 전체다.
- 1차(2010, 2011, 2013): 칸마다 선지 ⑤까지 들어 있다. 오른쪽 단 맨 아래 문항과 쪽이 넘어가는 문항을 본다.
- 문항이 이상하면 `scripts/exams.json`의 그 시험에 `overrides`로 그 문항의 조각을 손으로 적고 다시 돌린다. 규칙 자체가 틀렸으면 `split_questions.py`를 고치고 `python -m pytest tests_py -q`를 다시 돌린다.

본 결과(문제 있던 시험과 고친 내용)를 `docs/작업기록.md`에 적는다.

- [ ] **Step 10: 사이트에서 확인**

Run: `npm run dev`, `http://localhost:5173/?noview=1`
Expected: 「전체 413문항」, 줄을 누르면 그림이 열린다. 유형 조건에 기입형, 서술형, 논술형, 객관식이 있다. 2014 전공A를 고르면 번호가 1~15, 1~5로 보이고 줄마다 다른 그림이 열린다.

- [ ] **Step 11: 커밋**

그림이 400장이 넘으므로 커밋을 둘로 나눈다.

```bash
git add scripts/kice/store.py scripts/kice/check.py scripts/kice/read_pages.py scripts/build_exam.py tests_py/test_store.py scripts/exams.json docs/작업기록.md
git commit -m "시험 한 회를 잘라 지리.json 과 그림을 만드는 명령"
git add public/data/지리.json public/images/지리
git commit -m "데이터: 2014~2026 전공A, 전공B와 2010, 2011, 2013 1차 (413문항)"
```

---

### Task 7: 스캔본 1차 (2009, 2012)

두 시험은 글자 층이 없다. 쪽을 그림으로 만들어 Tesseract로 낱말 위치를 얻고, 글자 층과 같은 모양의 글줄 목록을 만든다.

**Files:**
- Modify: `scripts/kice/read_pages.py`
- Create: `tests_py/test_read_scan.py`

- [ ] **Step 1: 실패하는 시험 쓰기**

`tests_py/test_read_scan.py`:

```python
import os
import pytest
from kice.read_pages import read_scan_pdf, words_to_lines

PDF = "kice_organized/2012/지리/2012학년도중등임용(1차)-지리.pdf"


def W(x, y, w, h, text, block=1, par=1, line=1):
    return {"left": x, "top": y, "width": w, "height": h, "text": text, "block": block, "par": par, "line": line}


def test_words_to_lines_scales_pixels_to_points():
    # 200dpi 그림의 픽셀을 pt 로 (72/200)
    words = [W(244, 1010, 40, 36, "4."), W(300, 1012, 200, 34, "다음은")]
    lines = words_to_lines(words, scale=72 / 200)
    assert len(lines) == 1
    assert lines[0]["text"] == "4. 다음은"
    assert round(lines[0]["x0"]) == 88 and round(lines[0]["y0"]) == 364
    assert lines[0]["size"] >= 12


@pytest.mark.skipif(not os.path.exists(PDF), reason="원본 PDF가 이 컴퓨터에 없음")
def test_scan_pdf_has_anchor_like_lines():
    pages = read_scan_pdf(PDF, last_page=2)
    assert len(pages) == 2
    starts = [l["text"][:3] for l in pages[1]["lines"] if l["text"][:1].isdigit()]
    assert any(s.startswith(("4.", "5.", "6.")) for s in starts)
```

- [ ] **Step 2: 실패 확인**

Run: `python -m pytest tests_py/test_read_scan.py -q`
Expected: FAIL, `cannot import name 'words_to_lines'`

- [ ] **Step 3: 구현**

`scripts/kice/read_pages.py`의 임시 `read_scan_pdf`를 지우고 다음을 넣는다. 파일 맨 위 import에 `from PIL import Image`와 `import pytesseract`를 더한다.

```python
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


def read_scan_pdf(path, last_page=None):
    """글자 층이 없는 PDF 용. 쪽을 그림으로 만들어 OCR 한다. read_text_pdf 와 같은 모양을 돌려준다."""
    pages = []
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
        pages.append({"index": index, "width": page.rect.width, "height": page.rect.height,
                      "lines": words_to_lines(words, 72 / SCAN_DPI), "hrules": []})
    return pages
```

스캔본에는 가로줄 정보가 없어 `hrules`가 비어 있다. 그래서 첫 쪽의 제목 상자를 걸러 내지 못한다. 첫 쪽 오른쪽 단에 문항이 이어지는 경우 제목 상자가 딸려 올 수 있으니 Step 5에서 본다.

- [ ] **Step 4: 통과 확인**

Run: `python -m pytest tests_py/test_read_scan.py -q`
Expected: `2 passed` (둘째 시험은 OCR 때문에 10초쯤 걸린다)

- [ ] **Step 5: 두 시험 돌리고 고치기**

Run: `python scripts/build_exam.py 2012 1차; python scripts/build_exam.py 2009 1차`

OCR은 번호를 놓치거나(`4.`를 `4,`나 `A.`로 읽음) 엉뚱한 줄을 번호로 볼 수 있다. `[실패]`가 나오면:

1. `build/check/2012_p1.jpg`를 열어 어느 번호가 빠졌거나 합쳐졌는지 본다.
2. 빠진 번호가 서너 개 이하면 `scripts/exams.json`의 그 시험을 `"mode": "manual"`로 바꾸지 말고, 번호 닻을 손으로 보태는 `anchors` 칸을 쓴다. `build_auto`에서 `read_scan_pdf` 다음에 아래를 넣어 지원한다.

```python
        for extra in exam.get("anchors") or []:
            # {"page": 3, "col": 1, "y": 512, "number": 14} 처럼 적는다. 번호 닻 줄을 하나 지어 넣는다.
            x = (88.0 if extra["col"] == 0 else 433.8) * pages[extra["page"]]["width"] / 842.0
            pages[extra["page"]]["lines"].append(
                {"x0": x, "y0": extra["y"], "x1": x + 20, "y1": extra["y"] + 13, "text": f"{extra['number']}.", "size": 13.2})
```

   y 값은 그 쪽 그림(`doc[page].get_pixmap(dpi=72)`로 만들면 픽셀이 곧 pt)에서 번호가 있는 높이를 읽어 적는다.
3. 엉뚱한 줄이 번호로 잡혔으면 `exams.json`에 `"ignore_anchors": [{"page": 2, "y": 640}]`을 적고, `build_auto`에서 그 쪽의 y가 ±8 안인 번호 모양 줄의 `size`를 0으로 바꿔 닻에서 빼는 코드를 넣는다.

```python
        for skip in exam.get("ignore_anchors") or []:
            for line in pages[skip["page"]]["lines"]:
                if abs(line["y0"] - skip["y"]) <= 8:
                    line["size"] = 0.0
```

4. 번호가 절반 넘게 틀리면 OCR 방식을 버리고 그 시험을 `manual`로 바꿔 40문항의 영역을 손으로 적는다(Task 8의 방법).

두 시험 모두 `[통과] ... 40문항`이 나올 때까지 되풀이한다. 배점 합이 80이 아니면 1.5점, 2.5점 표기를 OCR이 잘못 읽은 것이다. 이때는 Task 9의 정답표에 배점이 있는지 보고, 있으면 정답표 값으로 배점을 덮어쓴다(Task 9 Step 4).

- [ ] **Step 6: 글 다듬기**

OCR 글에는 오타가 있다. `public/data/지리.json`에서 2009, 2012 1차 80문항의 `발문`을 그림과 견주어 읽고 틀린 글자를 고친다. `문항내용`은 검색에만 쓰이므로 눈에 띄는 것만 고친다. 고친 뒤 `build_exam.py`를 `--retext` 없이 다시 돌려도 글이 지워지지 않는다(`merge_rows`가 지킨다).

- [ ] **Step 7: 점검표 확인과 커밋**

`build/check/2009_p1.jpg`, `build/check/2012_p1.jpg`를 열어 40칸이 모두 온전한지 본다.

```bash
git add scripts/kice/read_pages.py scripts/build_exam.py scripts/exams.json tests_py/test_read_scan.py
git commit -m "스캔본 시험지를 OCR 로 읽어 같은 길로 자르기"
git add public/data/지리.json public/images/지리
git commit -m "데이터: 2009, 2012 1차 객관식 (80문항)"
```

---

### Task 8: 2차 논술 (2009~2013, 20문항)

2차는 쪽 크기(729x1032pt)와 모양이 해마다 다르고 문항이 한 쪽 또는 여러 쪽을 통째로 쓴다. 영역을 손으로 적는다.

**Files:**
- Modify: `scripts/exams.json`

- [ ] **Step 1: 쪽을 그림으로 만들어 보기**

```bash
python - <<'EOF'
import fitz, glob, os, sys
sys.stdout.reconfigure(encoding="utf-8")
os.makedirs("build/pages2", exist_ok=True)
for year in range(2009, 2014):
    files = sorted(f for f in glob.glob(f"kice_organized/{year}/지리/*.pdf") if "교시" in f)
    for fi, path in enumerate(files):
        doc = fitz.open(path)
        for pi, page in enumerate(doc):
            page.get_pixmap(dpi=72).save(f"build/pages2/{year}_{fi}_{pi}.png")
        print(year, fi, os.path.basename(path), len(doc), "쪽")
EOF
```

72dpi로 만들었으므로 그림의 픽셀 좌표가 곧 pt 좌표다. `build/pages2/`의 그림을 Read 도구로 하나씩 연다.

- [ ] **Step 2: 시험마다 문항 영역 적기**

그림을 보고 `scripts/exams.json`의 2차 다섯 줄에 `questions`를 채운다. 규칙:

- 첫 쪽은 표지와 유의 사항이므로 뺀다. 「이 면은 여백입니다」, 초안 작성 용지도 뺀다.
- 한 쪽에 문항 하나면 `"rect": null`(본문 전체). 한 쪽에 문항 둘이면 문항 사이 빈 줄의 y를 읽어 `[x0, y0, x1, y1]`로 나눈다. x는 본문 왼쪽 끝과 오른쪽 끝(그림에서 읽는다. 대략 57~672).
- 문항이 여러 쪽에 걸치면 조각을 쪽 순서대로 여럿 적는다.
- `score`는 발문의 배점 표기(예: `[25점]`)를 읽어 적는다. `total`은 표지의 「2문항 50점」 두 교시를 더한 값이다.
- `number`는 인쇄된 번호. 2교시 번호가 3부터 이어지면 그대로 3, 4. 1부터 다시 시작하면 그것도 그대로 적는다(일련이 1~4로 따로 매겨지므로 겹쳐도 된다).

예 (2013):

```json
{"year": 2013, "category": "2차", "mode": "manual",
 "files": ["2013학년중등임용2차-지리(1교시).pdf", "2013학년중등임용2차-지리(2교시).pdf"],
 "count": 4, "total": 100,
 "questions": [
   {"number": 1, "score": "25", "fragments": [{"file": 0, "page": 1, "rect": null}]},
   {"number": 2, "score": "25", "fragments": [{"file": 0, "page": 2, "rect": null}, {"file": 0, "page": 3, "rect": null}]},
   {"number": 3, "score": "25", "fragments": [{"file": 1, "page": 1, "rect": null}]},
   {"number": 4, "score": "25", "fragments": [{"file": 1, "page": 2, "rect": null}]}
 ]}
```

(위 쪽 번호와 배점은 모양을 보이는 예다. 실제 값은 그림을 보고 적는다.)

2차 쪽은 842pt 기준 비율로 본문 영역을 잡으면(`body_rect_of`) 머리 줄과 꼬리 줄이 조금 어긋날 수 있다. `rect: null`로 만든 그림에 쪽 번호나 로고가 들어가면 `rect`를 숫자로 적는다.

- [ ] **Step 3: 돌리고 확인**

Run: `python scripts/build_exam.py --all --mode manual`
Expected: 5줄 모두 `[통과] ... 4문항`.

`build/check/{2009..2013}_p2.jpg`를 열어 문항마다 발문부터 끝까지 들어 있는지, 표지나 여백 쪽이 없는지 본다.

- [ ] **Step 4: 글 채우기**

글자 층이 있는 해(2010, 2011, 2013)는 `발문`과 `문항내용`이 자동으로 들어간다. 2013은 띄어쓰기가 빠져 나오므로(`지 리(4면중2면) 1.(가)와(나)는김교사가...`) 그림을 보고 `발문`의 띄어쓰기를 고친다. 글자 층이 없는 해(2009, 2012)는 `발문`이 비어 검사에서 걸린다. 이 경우 `build_manual`이 OCR을 쓰도록 `exams.json`의 그 줄에 `"scan": true`를 적고 `build_manual`의 첫 줄을 다음으로 바꾼다.

```python
    reader = read_scan_pdf if exam.get("scan") else read_text_pdf
    page_sets = [reader(pdf_path(exam, i)) for i in range(len(exam["files"]))]
```

그래도 발문이 엉망이면 20문항뿐이므로 `지리.json`에 손으로 적는다.

- [ ] **Step 5: 전체 확인과 커밋**

Run: `python scripts/build_exam.py --all`
Expected: 36줄 모두 `[통과]`. 문항 수는 413 + 80 + 20 = 513.

Run: `python -m pytest tests_py -q`
Expected: 모두 통과.

```bash
git add scripts/exams.json scripts/build_exam.py
git commit -m "2차 논술은 영역을 손으로 적어 자르기"
git add public/data/지리.json public/images/지리
git commit -m "데이터: 2009~2013 2차 논술 (20문항). 지리 2009~2026 모두 513문항"
```

---

### Task 9: 1차 객관식 정답

**Files:**
- Modify: `scripts/crawl_kice.py`
- Create: `scripts/answers_1cha.json`, `scripts/apply_answers.py`

- [ ] **Step 1: 정답표 PDF 받기**

평가원 임용 기출 게시판(boardID 1500212)의 다음 게시물에 정답표가 붙어 있다(2026-11-29 확인).

| 학년도 | boardSeq | 정답표 파일 |
|---|---|---|
| 2009 | 2114415 | `09정답표(1차시험)_지리.pdf` |
| 2010 | 2114186 | `정답표_지리.pdf` |
| 2011 | 2114208 | `정답표_지리.pdf` |
| 2012 | 2114317 | `정답표-지리.pdf` |
| 2013 | 2127631 | `정답표_지리.pdf` |

`scripts/crawl_kice.py`를 읽어 게시물 하나의 첨부를 받는 함수(`get_files_from_post`와 내려받는 부분)를 찾는다. 그 함수를 써서 위 다섯 게시물의 첨부 가운데 이름에 `정답`이 든 파일만 `kice_organized/{학년도}/지리/정답표.pdf`로 받는 `--answers` 선택지를 더한다. 요청 사이에 0.5초 쉰다. User-Agent는 일반 브라우저 값을 쓰고 개인 정보를 넣지 않는다.

Run: `python scripts/crawl_kice.py --answers; ls kice_organized/20{09,10,11,12,13}/지리/정답표.pdf`
Expected: 파일 5개.

- [ ] **Step 2: 정답표 읽기**

```bash
python - <<'EOF'
import fitz, sys
sys.stdout.reconfigure(encoding="utf-8")
for year in range(2009, 2014):
    doc = fitz.open(f"kice_organized/{year}/지리/정답표.pdf")
    text = doc[0].get_text()
    print("=====", year, len(doc), "쪽, 글자", len(text))
    print(text[:600])
    doc[0].get_pixmap(dpi=110).save(f"build/answer_{year}.png")
EOF
```

글자가 나오는 해는 글에서, 안 나오는 해는 `build/answer_{year}.png`를 Read 도구로 열어 눈으로 읽는다. 정답표에 문항별 배점이 함께 있으면 그것도 읽는다.

- [ ] **Step 3: `scripts/answers_1cha.json` 쓰기**

```json
{
  "2009": {"answers": [3, 1, 5], "scores": [2, 1.5, 2.5]},
  "2010": {"answers": [], "scores": null}
}
```

`answers`는 1번부터 40번까지 정답 번호 40개(위는 모양만 보인 것이다. 실제로는 40개를 다 적는다). `scores`는 정답표에 배점이 있으면 40개, 없으면 `null`. 정답이 둘 이상이거나 「모두 정답」인 문항은 숫자 대신 글자로 적는다(예: `"2, 4"`, `"모두 정답"`).

- [ ] **Step 4: `scripts/apply_answers.py` 쓰기**

```python
"""1차 객관식 정답(과 정답표의 배점)을 지리.json 에 넣는다."""
import json
import os
import sys

sys.path.insert(0, os.path.dirname(__file__))
from kice import store   # noqa: E402

sys.stdout.reconfigure(encoding="utf-8")

keys = json.load(open("scripts/answers_1cha.json", encoding="utf-8"))
rows = store.load()
filled = 0
for year, entry in keys.items():
    answers, scores = entry["answers"], entry.get("scores")
    if len(answers) != 40 or (scores and len(scores) != 40):
        sys.exit(f"{year}: 정답이나 배점이 40개가 아니에요")
    if scores and sum(scores) != 80:
        sys.exit(f"{year}: 정답표 배점 합이 {sum(scores)} 이에요 (80 이어야 함)")
    for row in rows:
        if row["학년도"] == year and row["분류"] == "1차":
            n = int(row["번호"])
            row["답"] = str(answers[n - 1])
            if scores:
                row["배점"] = f"{scores[n - 1]:g}"
            filled += 1
store.save(store.sort_and_number(rows))
print(f"{filled}문항에 정답을 넣었어요")
```

Run: `python scripts/apply_answers.py`
Expected: `200문항에 정답을 넣었어요`

- [ ] **Step 5: 확인**

```bash
python - <<'EOF'
import json, collections, sys
sys.stdout.reconfigure(encoding="utf-8")
d = json.load(open("public/data/지리.json", encoding="utf-8"))
one = [r for r in d if r["분류"] == "1차"]
print(len(one), collections.Counter(r["답"] for r in one).most_common(6))
for y in ("2009", "2010", "2011", "2012", "2013"):
    print(y, sum(float(r["배점"]) for r in one if r["학년도"] == y))
print("객관식이 아닌데 답이 있는 문항:", sum(1 for r in d if r["분류"] != "1차" and r["답"]))
EOF
```

Expected: 200문항, 정답 ①~⑤가 고르게(각 30~50개), 해마다 배점 합 80.0, 마지막 줄 0.

- [ ] **Step 6: 커밋**

```bash
git add scripts/crawl_kice.py scripts/answers_1cha.json scripts/apply_answers.py public/data/지리.json
git commit -m "1차 객관식 정답 200문항 (평가원 정답표)"
```

---

### Task 10: 과목, 세부과목, 정답개념 초안

Claude Code 세션이 문항 그림과 글을 직접 읽고 꼬리표를 붙인다. 외부 API를 부르지 않는다.

**Files:**
- Create: `scripts/apply_tags.py`, `tests_py/test_apply_tags.py`, `build/tags/*.json`(커밋하지 않음)

- [ ] **Step 1: 실패하는 시험 쓰기**

`tests_py/test_apply_tags.py`:

```python
import pytest
from apply_tags import apply_tags, validate

ROW = {"학년도": "2026", "분류": "전공A", "번호": "3", "일련": 3, "과목": "", "세부과목": "", "정답개념": [], "개념검수": False}
TAG = {"학년도": "2026", "분류": "전공A", "일련": 3, "과목": "자연지리", "세부과목": "기후", "정답개념": ["이류 안개", "이슬점"]}


def test_tags_fill_empty_row_as_unverified():
    rows = [dict(ROW)]
    assert apply_tags(rows, [TAG]) == 1
    assert rows[0]["과목"] == "자연지리" and rows[0]["정답개념"] == ["이류 안개", "이슬점"] and rows[0]["개념검수"] is False


def test_verified_row_is_not_touched():
    rows = [dict(ROW, 과목="인문지리", 세부과목="도시", 정답개념=["세계도시"], 개념검수=True)]
    assert apply_tags(rows, [TAG]) == 0
    assert rows[0]["과목"] == "인문지리"


def test_validate_rejects_unknown_category_and_too_many_concepts():
    with pytest.raises(ValueError):
        validate(dict(TAG, 세부과목="도시"))          # 자연지리에 도시는 없다
    with pytest.raises(ValueError):
        validate(dict(TAG, 정답개념=["a", "b", "c", "d", "e"]))
    with pytest.raises(ValueError):
        validate(dict(TAG, 정답개념=[]))
```

- [ ] **Step 2: 실패 확인**

Run: `python -m pytest tests_py/test_apply_tags.py -q`
Expected: FAIL, `No module named 'apply_tags'`

- [ ] **Step 3: `scripts/apply_tags.py` 구현**

```python
"""꼬리표 초안(build/tags/*.json)을 지리.json 에 넣는다. 검수가 끝난 문항은 건드리지 않는다.

  python scripts/apply_tags.py build/tags/2026.json
"""
import json
import os
import sys

sys.path.insert(0, os.path.dirname(__file__))
from kice import store   # noqa: E402

# src/data/categories.js 와 같아야 한다. 한쪽을 고치면 다른 쪽도 고친다.
CATEGORIES = {
    "지리교육론": ["교육과정", "교수 학습", "평가", "지리교육 사조"],
    "자연지리": ["지형", "기후", "식생 토양"],
    "인문지리": ["도시", "경제", "인구", "문화 사회", "정치", "촌락"],
    "지역지리": ["한국지리", "세계지리"],
    "지도 GIS": ["지도학", "GIS 원격탐사", "통계 계량"],
}


def validate(tag):
    if tag["과목"] not in CATEGORIES:
        raise ValueError(f"없는 과목: {tag['과목']}")
    if tag["세부과목"] not in CATEGORIES[tag["과목"]]:
        raise ValueError(f"{tag['과목']}에 없는 세부과목: {tag['세부과목']}")
    concepts = tag["정답개념"]
    if not 1 <= len(concepts) <= 4 or any(not str(c).strip() for c in concepts):
        raise ValueError(f"정답개념은 1~4개: {concepts}")


def apply_tags(rows, tags):
    by_key = {store.key_of(r): r for r in rows}
    count = 0
    for tag in tags:
        validate(tag)
        row = by_key.get((str(tag["학년도"]), tag["분류"], int(tag["일련"])))
        if row is None:
            raise ValueError(f"없는 문항: {tag['학년도']} {tag['분류']} {tag['일련']}")
        if row.get("개념검수"):
            continue
        row["과목"], row["세부과목"] = tag["과목"], tag["세부과목"]
        row["정답개념"] = [str(c).strip() for c in tag["정답개념"]]
        row["개념검수"] = False
        count += 1
    return count


if __name__ == "__main__":
    sys.stdout.reconfigure(encoding="utf-8")
    rows = store.load()
    total = 0
    for path in sys.argv[1:]:
        total += apply_tags(rows, json.load(open(path, encoding="utf-8")))
    store.save(store.sort_and_number(rows))
    print(f"{total}문항에 꼬리표 초안을 넣었어요")
```

Run: `python -m pytest tests_py/test_apply_tags.py -q`
Expected: `3 passed`

- [ ] **Step 4: 꼬리표 붙이는 기준 (이 기준으로 Step 5를 한다)**

- **과목과 세부과목**: 문항이 묻는 내용의 갈래 하나. 교과서나 수업 장면을 자료로 썼더라도 답으로 요구하는 것이 교육과정, 교수 학습, 평가 이론이면 `지리교육론`, 지리 내용 지식이면 그 내용의 갈래.
- **정답개념**: 답으로 써야 하는 용어만 적는다. 지문에만 나오는 개념은 적지 않는다(3개년 규칙은 답에만 해당).
  - 기입형: 빈칸 ㉠, ㉡에 들어갈 용어. 예: `["이류 안개", "이슬점"]`
  - 서술형, 논술형: 작성 방법의 ○ 항목이 쓰라고 한 용어와, 서술하라고 한 핵심 개념. 예: `["도해력", "교육과정 차별화"]`
  - 객관식: 정답 선지가 다루는 핵심 개념 한두 개.
  - 숫자나 지명이 답이면 그 값이 가리키는 개념으로 적는다. 예: 최난월 평균기온 10이 답이면 `수목한계선`.
  - 확신이 없으면 가장 그럴듯한 것 하나만 적는다. 어차피 미검수로 표시된다.
- 표기: 학계에서 쓰는 한국어 용어, 띄어쓰기 포함. 영문 병기는 넣지 않는다. 같은 개념은 모든 문항에서 같은 글자로 적는다(이미 쓴 표기를 `지리.json`에서 찾아 맞춘다).
- 한 문항에 1~4개.

- [ ] **Step 5: 시험 한 회씩 꼬리표 붙이기**

최근 학년도부터 한다(3개년 표시가 최근 4개년에 달려 있다). 학년도 하나마다:

1. `public/data/지리.json`에서 그 학년도 문항의 `일련`, `번호`, `유형`, `발문`, `문항내용`, `작성방법`, `답`을 읽는다.
2. 글만으로 답이 분명하지 않은 문항(그림, 지도, 그래프가 자료인 문항)은 `public/images/지리/{학년도}_{코드}_{일련}.jpg`를 Read 도구로 연다.
3. `build/tags/{학년도}.json`을 쓴다.

```json
[
  {"학년도": "2026", "분류": "전공A", "일련": 3, "과목": "자연지리", "세부과목": "기후", "정답개념": ["이류 안개", "이슬점"]}
]
```

4. `python scripts/apply_tags.py build/tags/{학년도}.json`을 돌린다. 오류가 나면 그 줄을 고친다.

18개 학년도(2026~2009)를 모두 한다. 학년도 하나가 23~44문항이라 한 번에 한두 학년도씩 한다. 서브에이전트에 나눠 맡길 때는 Step 4의 기준과 `scripts/apply_tags.py`의 `CATEGORIES`를 그대로 건네고, 각자 `build/tags/{학년도}.json`만 쓰게 한다(`지리.json`은 건드리지 않게 한다. 합치기는 한 곳에서 차례로 한다).

- [ ] **Step 6: 표기 맞추기**

```bash
python - <<'EOF'
import json, collections, re, sys
sys.stdout.reconfigure(encoding="utf-8")
d = json.load(open("public/data/지리.json", encoding="utf-8"))
print("꼬리표 없는 문항:", sum(1 for r in d if not r["과목"] or not r["정답개념"]))
norm = lambda s: re.sub(r"\s|\(.*?\)", "", s)
groups = collections.defaultdict(set)
for r in d:
    for c in r["정답개념"]:
        groups[norm(c)].add(c)
for variants in groups.values():
    if len(variants) > 1:
        print("표기가 갈림:", sorted(variants))
print(collections.Counter(r["과목"] for r in d))
EOF
```

Expected: `꼬리표 없는 문항: 0`. 「표기가 갈림」으로 나온 것은 한 표기로 통일한다(`build/tags` 파일을 고치고 다시 넣는다). 과목별 문항 수가 한쪽으로 지나치게 쏠리지 않았는지 본다.

- [ ] **Step 7: 사이트에서 확인하고 커밋**

`npm run dev`로 열어 과목, 세부과목 조건이 채워졌는지, 정답 개념 칩이 점선(미검수)으로 보이는지, 검색 칸에 정답 개념을 치면 그 문항이 나오는지 본다.

```bash
git add scripts/apply_tags.py tests_py/test_apply_tags.py public/data/지리.json
git commit -m "과목, 세부과목, 정답개념 초안 (513문항, 모두 미검수)"
```

---

### Task 11: 새 시험 추가 절차 문서

**Files:**
- Create: `docs/새시험_추가.md`

- [ ] **Step 1: 문서 쓰기**

`docs/새시험_추가.md`에 다음 내용을 적는다(2027학년도를 예로).

```markdown
# 새 시험 추가하기

평가원 임용 기출 게시판에 새 학년도 지리 문제가 올라오면 이 순서로 넣는다.
게시판: https://www.kice.re.kr/boardCnts/list.do?boardID=1500212&m=030306&s=kice (검색어 「지리」)

1. PDF 받기
   - `python scripts/crawl_kice.py` 를 돌리거나 게시물에서 전공A, 전공B PDF 를 손으로 받는다.
   - `kice_organized/2027/지리/` 에 둔다.
2. 목록표에 두 줄 더하기 (`scripts/exams.json`)
   - `{"year": 2027, "category": "전공A", "mode": "text", "files": ["받은 파일 이름"], "count": 12, "total": 40}`
   - 전공B 는 `"count": 11`. 문항 수와 배점 합은 시험지 첫 쪽에서 확인한다(형식이 바뀌면 달라진다).
3. 자르기
   - `python scripts/build_exam.py 2027 전공A`, `python scripts/build_exam.py 2027 전공B`
   - `[통과]` 가 나오면 `build/check/2027_a.jpg`, `2027_b.jpg` 를 열어 칸마다 문항이 온전한지 본다.
   - `[실패]` 면 적힌 까닭을 보고, 문항 하나만 이상하면 `exams.json` 의 `overrides` 로 그 문항 영역을 손으로 적는다.
4. 꼬리표 초안
   - Claude Code 세션에서 「2027학년도 꼬리표 초안 붙여 줘」 라고 한다. 기준은 계획 2 Task 10 Step 4.
   - `python scripts/apply_tags.py build/tags/2027.json`
5. 검수
   - `npm run dev` 로 열어 `?mode=admin` 에서 정답 개념을 확인하고 고친다.
   - 「내보내기」 로 받은 파일을 `npm run apply-edits -- 받은파일.json` 에 넣는다. 고친 문항은 검수 완료가 된다.
6. 배포
   - 고친 파일(`scripts/exams.json`, `public/data/지리.json`, `public/images/지리/2027_*.jpg`)만 커밋하고 올린다.
   - 사이트의 기준 학년도가 저절로 2028 이 되고, 2025~2027 이 「최근 3개년」 이 된다.
```

- [ ] **Step 2: 커밋**

```bash
git add docs/새시험_추가.md
git commit -m "docs: 새 시험 추가 절차"
```

---

## 끝났을 때 확인

- `python scripts/build_exam.py --all` → 36줄 모두 `[통과]`.
- `python -m pytest tests_py -q`와 `npm test` 모두 통과.
- `public/data/지리.json` 513문항, `public/images/지리/` 그림 513장.
- 1차 200문항에 정답, 모든 문항에 과목, 세부과목, 정답개념(미검수).
- 개발 서버에서 2009~2026 문항이 표에 나오고 그림이 열린다.
- 사용자에게 알릴 것: 문항 수, 점검표에서 손으로 고친 문항 목록(`docs/작업기록.md`), OCR 글을 다듬지 못한 범위, 정답 개념이 모두 미검수라는 점. 푸시와 배포는 사용자가 정한다.
