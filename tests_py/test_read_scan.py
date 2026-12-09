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


def test_ink_anchors_scales_top_bound_on_a4_page():
    # A4(595x842pt) 쪽은 단 맨 위 번호가 97pt 에 찍힌다 (2009 가정 1차). B4 기준 120pt 경계로 버리면 안 된다
    import numpy as np
    from kice.read_pages import ink_anchors
    scale = 72 / 200
    dark = np.zeros((int(842 / scale), int(595 / scale)), dtype=bool)
    ax = 88.0 * 595 / 842
    y0 = int(97 / scale)
    dark[y0:y0 + 28, int(ax / scale):int(ax / scale) + 15] = True
    assert [round(y) for _, y, _ in ink_anchors(dark, 595, scale, 842)] == [97]
    assert ink_anchors(dark, 595, scale) == []   # 높이를 주지 않으면 B4 기준 그대로
