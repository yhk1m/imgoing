# © 2026 김용현
"""실제 시험지에서 문항 수와 배점 합이 목록표와 맞는지 본다. PDF가 없으면 건너뛴다."""
import json
import os
import pytest
from kice.read_pages import read_text_pdf
from kice import split_questions as sq
from kice.split_questions import split_questions, lines_in, unglue_anchors, set_col_bounds, use_layout
from kice.parse_text import parse_question

EXAMS = [e for e in json.load(open("scripts/exams.json", encoding="utf-8")) if e["mode"] == "text"]


def _path(exam):
    return f"kice_organized/{exam['year']}/{exam.get('subject', '지리')}/{exam['files'][0]}"


@pytest.mark.parametrize("exam", EXAMS, ids=lambda e: f"{e.get('subject', '지리')}_{e['year']}_{e['category']}")
def test_count_and_total(exam):
    if not os.path.exists(_path(exam)):
        pytest.skip("원본 PDF가 이 컴퓨터에 없음")
    if any(exam.get(k) for k in ("merge_next", "merge_prev", "set_anchors", "overrides", "add_anchors")):
        pytest.skip("문항 조각을 손으로 잇는 회는 build_exam.py 검사로 본다")
    # build_exam.py 처럼 회마다 쪽 배치(유치원, 초등은 elementary)와 한 단 쪽을 쓴다 (2026-12-12)
    use_layout(exam.get("layout"))
    sq.FORCE_WIDE = bool(exam.get("wide"))
    pages = read_text_pdf(_path(exam))
    if exam.get("anchor_glued"):
        unglue_anchors(pages)
    # build_exam.py 처럼 회마다 닻 허용 폭(화학 2021 전공B)과 위 여백(화학 2023 전공A 8번)을 쓴다
    questions = split_questions(pages, anchor_tol=exam.get("anchor_tol", 4.0), pad=exam.get("anchor_pad", 5.0),
                                sets=exam.get("shared_passages", False))
    use_layout(None)
    sq.FORCE_WIDE = False
    if exam.get("col_bounds"):
        set_col_bounds(pages, questions, exam["col_bounds"])
    rows = [parse_question(lines_in(pages, q["fragments"]), exam["category"], q["section"], exam.get("default_score"))
            for q in questions]
    # 정답표 배점으로 바로잡는 시험(score_overrides)은 build_exam.py 처럼 그 값을 쓴다
    for q, r in zip(questions, rows):
        r["배점"] = (exam.get("score_overrides") or {}).get(str(q["seq"]), r["배점"])
    assert len(rows) == exam["count"]
    assert all(r["발문"] and r["배점"] for r in rows)
    assert sum(float(r["배점"]) for r in rows) == exam["total"]


def test_types_2026():
    exam = next(e for e in EXAMS if e["year"] == 2026 and e["category"] == "전공A" and "subject" not in e)
    if not os.path.exists(_path(exam)):
        pytest.skip("원본 PDF가 이 컴퓨터에 없음")
    pages = read_text_pdf(_path(exam))
    kinds = [parse_question(lines_in(pages, q["fragments"]), "전공A", q["section"])["유형"] for q in split_questions(pages)]
    assert kinds == ["기입형"] * 4 + ["서술형"] * 8
