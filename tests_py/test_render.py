# © 2026 김용현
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
    assert q1.width == q9.width == 951     # 왼쪽 단은 7pt 넓혀 자른다
    assert 1000 < q1.height < 1400
    assert q9.height > 2400


def test_blank_fragments_give_none():
    doc = fitz.open()
    doc.new_page(width=842, height=1191)
    assert render_question(doc, [{"page": 0, "rect": (84, 130, 419, 600)}]) is None
