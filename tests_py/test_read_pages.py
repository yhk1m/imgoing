# © 2026 김용현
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


def test_old_hangul_pua_becomes_jamo():
    from kice.read_pages import fix_old_hangul
    assert fix_old_hangul("이슷\uf537\u200b요") == "이슷ᄒᆞ요"
    assert fix_old_hangul("보통 글") == "보통 글"
