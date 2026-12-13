# © 2026 김용현
"""시험 한 회를 잘라 과목 자료(public/data/<과목>.json)와 그림을 만든다.

  python scripts/build_exam.py 2026 전공A                 지리 (과목을 안 적으면 지리)
  python scripts/build_exam.py 2027 전공A --subject 역사
  python scripts/build_exam.py --all [--subject 역사]
  python scripts/build_exam.py 2026 전공A --retext     글 칸도 새로 뽑은 것으로 덮어쓴다
"""
import argparse
import json
import re
import os
import sys

import fitz

sys.path.insert(0, os.path.dirname(__file__))
from kice import store                                           # noqa: E402
from kice.check import check_exam, contact_sheet                 # noqa: E402
from kice.parse_text import parse_question, join_lines                     # noqa: E402
from kice.read_pages import read_text_pdf, read_scan_pdf         # noqa: E402
from kice.render import attach_plate, stack_images, render_question, save_webp, trim_leading_rule, trim_trailing_bits               # noqa: E402
from kice.split_questions import split_questions, lines_in, body_rect_of, unglue_anchors, set_col_bounds, use_layout, BASE_W   # noqa: E402
import kice.split_questions as sq                                 # noqa: E402

sys.stdout.reconfigure(encoding="utf-8")

EXAM_CODE = {"1차": "p1", "2차": "p2", "전공A": "a", "전공B": "b", "전공A 상반기": "sa", "전공B 상반기": "sb", "2차 추가": "p2x",
             # 유치원, 초등 (2026-12-12). 2013~ 교직논술, 교육과정A, B 와 추가 시험, 2009~2012 2차는 셋으로 나뉜다
             "교직논술": "k", "교육과정A": "ca", "교육과정B": "cb",
             "교직논술 추가": "kx", "교육과정A 추가": "cax", "교육과정B 추가": "cbx",
             "2차 교직논술": "p2k", "2차 교육과정A": "p2a", "2차 교육과정B": "p2b",
             # 중등 교육학 논술 2014~ 와 2014, 2015 상반기 시험 (2026-12-13)
             "논술": "e", "논술 상반기": "es"}
DEFAULT_SUBJECT = "지리"
CHECK_DIR = "build/check"


def pdf_path(exam, index=0):
    return f"kice_organized/{exam['year']}/{subject_of(exam)}/{exam['files'][index]}"


def subject_of(exam):
    return exam.get("subject", DEFAULT_SUBJECT)


def add_anchors(pages, anchors):
    """add_anchors: 스캔본 OCR 이 번호를 못 읽은 문항 [[쪽, 단, y], ...] 에 번호 줄을 넣는다. 번호는 뒤에서 다시 매긴다
    (2026-12-12 음악 2009 1차 3번)."""
    for page_index, col, y in anchors or []:
        page = pages[page_index]
        x = sq.ANCHOR_X[col] * page["width"] / BASE_W
        page["lines"].append({"x0": x, "y0": y, "x1": x + 20, "y1": y + 13, "text": "0.", "size": 13.2})


def build_auto(exam):
    """text, ocr 방식: 번호 닻으로 나눈다. (문항 목록, 쪽 목록) 을 돌려준다."""
    if exam["mode"] == "ocr":
        pages = read_scan_pdf(pdf_path(exam))
        if exam.get("anchors"):
            # anchors: OCR 이 번호를 반도 못 읽는 회는 OCR 번호 줄을 모두 버리고 손으로 적은 자리만 쓴다
            # (2026-12-12 유치원, 초등 2009 시험지는 글자 층 없는 그림)
            for page in pages:
                page["lines"] = [l for l in page["lines"] if not re.match(r"^\s*\d{1,2}\s*[.,]", l["text"])]
            add_anchors(pages, exam["anchors"])
        add_anchors(pages, exam.get("add_anchors"))
        questions = split_questions(pages, anchor_tol=12.0, pad=exam.get("anchor_pad", 5.0), sets=exam.get("shared_passages", False))
    else:
        pages = read_text_pdf(pdf_path(exam))
        if exam.get("anchor_glued"):
            unglue_anchors(pages)
        # 글자 층 없는 그림 쪽이 섞인 회 (2026-12-13 한문 2016 전공A 마지막 쪽)
        add_anchors(pages, exam.get("add_anchors"))
        # anchor_tol: 번호가 단 왼쪽 끝에서 안쪽으로 들어가 찍힌 회 (2026-12-04 화학 2021 전공B 6번, x 445pt)
        questions = split_questions(pages, anchor_tol=exam.get("anchor_tol", 4.0), pad=exam.get("anchor_pad", 5.0),
                                    sets=exam.get("shared_passages", False))
    # col_bounds: 단 테두리가 보통과 다른 회의 조각 넓히기 (2026-12-07 2014 정보컴퓨터)
    if exam.get("col_bounds"):
        set_col_bounds(pages, questions, exam["col_bounds"])
    for seq, fragments in (exam.get("overrides") or {}).items():
        target = next(q for q in questions if q["seq"] == int(seq))
        target["fragments"] = [_fragment(f, [pages]) for f in fragments]
    # 묶음 머리(「[14~15] 자료를 읽고」)를 문항 번호로 잘못 잡은 닻: 그 조각을 다음 문항 앞에 붙이고 지운다.
    # 일련은 다시 매기고, 1차처럼 번호가 이어지는 시험은 번호도 일련으로 맞춘다.
    # merge_prev: 단 넘김 같은 조각을 새 문항으로 잘못 잡은 닻. 그 조각을 앞 문항 뒤에 붙인다 (2026-12-03 수학 2012 1차)
    # set_anchors: 스캔본에서 공통 지문 머리(「[11~12] 다음 글을」)를 문항 번호로 잘못 잡은 닻 {"일련": [첫 번호, 끝 번호]}.
    # 그 조각을 뒤따르는 (끝-첫+1)개 문항의 공통 지문으로 단다 (2026-12-03 국어 2009, 2012 1차)
    # drop: 마지막 쪽 빈 단처럼 문항이 아닌 조각을 지운다 (2026-12-13 중국어 2009 1차)
    if exam.get("drop"):
        questions = [q for q in questions if q["seq"] not in set(exam["drop"])]
    set_anchors = {int(k): v for k, v in (exam.get("set_anchors") or {}).items()}
    if set_anchors:
        kept, pending = [], []
        for q in questions:
            if q["seq"] in set_anchors:
                first, last = set_anchors[q["seq"]]
                pending = [q["fragments"], last - first + 1]
                continue
            if pending and pending[1] > 0:
                q["passage"] = [dict(f) for f in pending[0]]
                pending[1] -= 1
            kept.append(q)
        questions = kept
    merge = set(exam.get("merge_next") or [])
    merge_prev = set(exam.get("merge_prev") or [])
    # renumber: 스캔본 OCR 이 번호를 잘못 읽은 회(5를 0으로)는 번호를 일련으로 다시 매긴다 (2026-12-12 유치원 2015 A)
    if merge or merge_prev or set_anchors or exam.get("add_anchors") or exam.get("anchors") or exam.get("renumber") or exam.get("drop"):
        kept = []
        carry = []
        for q in questions:
            if q["seq"] in merge:
                carry = q["fragments"]
                continue
            if q["seq"] in merge_prev and kept:
                kept[-1]["fragments"] += q["fragments"]
                continue
            q["fragments"] = carry + q["fragments"]
            carry = []
            kept.append(q)
        for i, q in enumerate(kept, 1):
            q["seq"] = i
            if exam["category"] == "1차" or exam.get("renumber") or exam.get("layout") == "elementary":
                q["number"] = i     # 유치원, 초등은 번호가 1부터 이어진다
        questions = kept
    return questions, [pages]


def build_manual(exam):
    """manual 방식: exams.json 에 적힌 영역을 그대로 쓴다."""
    reader = read_scan_pdf if exam.get("scan") else read_text_pdf   # 2009, 2012 2차는 글자 층이 없다
    page_sets = [reader(pdf_path(exam, i)) for i in range(len(exam["files"]))]
    questions = []
    for seq, q in enumerate(exam["questions"], 1):
        fragments = [_fragment(f, page_sets) for f in q["fragments"]]
        if exam.get("trim_to_text") and not exam.get("scan"):   # 스캔본은 OCR 글줄이 모자라 그림으로 뗀다(아래 build)
            # keep: 그림으로만 된 상자(2011 가정 2차 3번 실험 노트)가 글줄 아래로 이어지는 조각은 다듬지 않는다 (2026-12-09)
            fragments = [f if spec.get("keep") else _trim_to_text(f, page_sets, exam.get("trim_margin", 8))
                         for f, spec in zip(fragments, q["fragments"])]
        questions.append({"seq": seq, "number": q["number"], "section": None, "score": q.get("score"),
                          "fragments": fragments})
    return questions, page_sets


FOOTER_RE = re.compile(r"수\s*고\s*하\s*셨|면\s*중|평\s*가\s*원")


def _trim_to_text(frag, page_sets, margin=8):
    """쪽 하나를 통째로 지정한 2차 문항: 마지막 글줄 아래에서 자른다.
    「수고하셨습니다」, 쪽 꼬리말, 쪽 아래쪽 8% 안의 줄은 글줄로 치지 않는다."""
    page = page_sets[frag.get("file", 0)][frag["page"]]
    x0, y0, x1, y1 = frag["rect"]
    limit = page["height"] * 0.92
    ys = [l["y1"] for l in lines_in(page_sets[frag.get("file", 0)], [frag])
          if l["y0"] < limit and not FOOTER_RE.search(l["text"])]
    if not ys:
        return frag
    # 마지막 글줄을 품은 표나 상자는 아래 테두리까지 (2010 물리 2차: 빈 「정리」 칸이 글줄 아래로 100pt 남는다)
    bottom = max(ys)
    for bx0, by0, bx1, by1 in page.get("boxes", []):
        if by0 < bottom < by1 < limit and bx0 >= x0 - 2 and bx1 <= x1 + 2:
            ys.append(by1)
    # 마지막 글줄 아래에 붙은 그림(V도, 그래프)도 아래 끝까지. 쪽 아래쪽 8% 안의 그림(평가원 로고)은 뺀다
    for ix0, iy0, ix1, iy1 in page.get("images", []):
        if bottom - 5 < iy0 and iy1 < limit:
            ys.append(iy1)
    # margin: 마지막 글줄 아래로 남기는 여백. 글 상자 아래 테두리가 잘리면 exams.json 의 trim_margin 으로 늘린다
    return {**frag, "rect": (x0, y0, x1, min(y1, max(ys) + margin))}


def _fragment(spec, page_sets):
    file_index = spec.get("file", 0)
    page = page_sets[file_index][spec["page"]]
    rect = tuple(spec["rect"]) if spec.get("rect") else body_rect_of(page)
    frag = {"file": file_index, "page": spec["page"], "rect": rect}
    if spec.get("keep"):
        frag["keep"] = True     # 스캔본에서도 trim_trailing_bits 로 다듬지 않는다 (2026-12-12 음악 2차)
    return frag


OCR_SCORE_FIX = {"15": "1.5", "25": "2.5", "1,5": "1.5", "2,5": "2.5"}


def fix_ocr_score(score, exam):
    """OCR 은 [2.5점] 을 [25점] 처럼 읽기도 한다. 1차 배점은 1.5, 2, 2.5 뿐이다."""
    score = OCR_SCORE_FIX.get(score, score)
    return score if score in ("1.5", "2", "2.5") else str(exam.get("default_score", 2))


def build(exam, retext=False):
    use_layout(exam.get("layout"))      # 유치원, 초등은 "elementary" (2026-12-12)
    sq.FORCE_WIDE = bool(exam.get("wide"))
    questions, page_sets = build_manual(exam) if exam["mode"] == "manual" else build_auto(exam)
    docs = [fitz.open(pdf_path(exam, i)) for i in range(len(exam["files"]))]
    subject = subject_of(exam)
    image_dir = f"public/images/{subject}"
    os.makedirs(image_dir, exist_ok=True)
    os.makedirs(CHECK_DIR, exist_ok=True)

    rows, images = [], []
    for q in questions:
        lines = []
        for frag in q["fragments"]:
            lines.extend(lines_in(page_sets[frag.get("file", 0)], [frag]))
        parsed = parse_question(lines, exam["category"], q["section"], exam.get("default_score"))
        # 공통 지문(「[4~5] …」)은 그림과 문항내용 앞에 붙인다. 발문과 배점은 문항 자신의 글에서 읽는다
        if q.get("passage"):
            shared = []
            for frag in q["passage"]:
                shared.extend(lines_in(page_sets[frag.get("file", 0)], [frag]))
            parsed["문항내용"] = "\n".join(x for x in (join_lines(shared), parsed["문항내용"]) if x)
        if q.get("score"):
            parsed["배점"] = str(q["score"])
        if exam["mode"] == "ocr":
            parsed["배점"] = fix_ocr_score(parsed["배점"], exam)
        # 자동으로 못 읽은 배점은 exams.json 의 score_overrides 에 {"일련": "배점"} 으로 적는다
        override = (exam.get("score_overrides") or {}).get(str(q["seq"]))
        if override:
            parsed["배점"] = str(override)
        rows.append({"학년도": str(exam["year"]), "분류": exam["category"], "번호": str(q["number"]), "일련": q["seq"], **parsed})
        if exam.get("trim_to_text") and exam.get("scan"):
            # 스캔본은 OCR 글로 꼬리말을 못 가려서 그림으로 뗀다. 두 쪽에 걸친 문항은 쪽마다 떼어
            # 가운데에 「물리 (4면 중 3면)」 꼬리말이 끼지 않게 한다 (2026-12-04)
            parts = [render_question(docs, [f]) for f in q["fragments"]]
            img = stack_images([x if f.get("keep") else trim_trailing_bits(x)
                                for f, x in zip(q["fragments"], parts) if x is not None])
        else:
            img = render_question(docs, q.get("passage", []) + q["fragments"])
        # no_rule_trim: 이어 쓰는 아랍 글씨 첫 줄이 가로줄처럼 진해 함께 잘려 나가는 회 (2026-12-13 아랍어 2011 1차)
        if exam.get("anchor_pad") and img is not None and not exam.get("no_rule_trim"):
            img = trim_leading_rule(img)    # 위 여백을 넓히면 머리 구분선이나 앞 상자 밑변이 딸려 온다
        # plates: 따로 된 컬러 도판 PDF(files 의 두 번째 파일)에서 문항 번호 칸을 잘라 그림 아래에 붙인다.
        # {"일련": [{"file": 1, "page": 0, "rect": [...]}]}. 도판 칸의 글(「(가)」 이름표)은 문항 글에 넣지 않는다 (2026-12-12 미술)
        plate = (exam.get("plates") or {}).get(str(q["seq"]))
        if plate:
            img = attach_plate(img, render_question(docs, plate))
        images.append(img)

    code = EXAM_CODE[exam["category"]]
    problems = check_exam(exam, rows, images)
    prefix = "" if subject == DEFAULT_SUBJECT else f"{subject}_"
    contact_sheet(rows, images, f"{CHECK_DIR}/{prefix}{exam['year']}_{code}.jpg")
    label = f"{subject} {exam['year']} {exam['category']}"
    if problems:
        print(f"[실패] {label}: " + "; ".join(problems))
        return False

    for row, img in zip(rows, images):
        save_webp(img, f"{image_dir}/{exam['year']}_{code}_{row['일련']:02d}.webp")
    path = store.data_path(subject)
    merged = store.merge_rows(store.load(path), rows, retext=retext)
    store.save(store.sort_and_number(merged), path)
    print(f"[통과] {label}: {len(rows)}문항")
    return True


def main():
    parser = argparse.ArgumentParser()
    parser.add_argument("year", nargs="?", type=int)
    parser.add_argument("category", nargs="?")
    parser.add_argument("--all", action="store_true")
    parser.add_argument("--mode", help="--all 과 함께: text, ocr, manual 가운데 하나만")
    parser.add_argument("--retext", action="store_true")
    parser.add_argument("--subject", default=DEFAULT_SUBJECT, help="과목 (기본 지리)")
    args = parser.parse_args()

    exams = [e for e in json.load(open("scripts/exams.json", encoding="utf-8")) if subject_of(e) == args.subject]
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
