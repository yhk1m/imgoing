# © 2026 김용현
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
