# © 2026 김용현
"""2차 문항을 마지막 글줄에서 자를 때 그 글줄을 품은 표는 아래 테두리까지 남긴다 (2026-12-04 물리)."""
import os
import sys

sys.path.insert(0, os.path.join(os.path.dirname(__file__), "..", "scripts"))
from build_exam import _trim_to_text  # noqa: E402


def _pages(boxes):
    lines = [{"x0": 80, "y0": 820, "x1": 120, "y1": 840, "text": "정 리", "size": 11}]
    return [[{"index": 0, "width": 729, "height": 1032, "lines": lines, "hrules": [], "boxes": boxes}]]


def test_table_holding_last_line_keeps_its_bottom_border():
    frag = {"file": 0, "page": 0, "rect": (40, 72, 690, 960)}
    out = _trim_to_text(frag, _pages([(70, 236, 671, 936)]), margin=8)
    assert out["rect"][3] == 944


def test_page_border_is_not_a_table():
    frag = {"file": 0, "page": 0, "rect": (40, 72, 690, 960)}
    out = _trim_to_text(frag, _pages([(57, 71, 672, 958)]), margin=8)
    assert out["rect"][3] == 848


def test_picture_below_last_line_is_kept():
    """2013 화학 2차 4번: 마지막 글줄 아래의 V도 그림까지 남기고, 쪽 맨 아래 평가원 로고는 뺀다."""
    frag = {"file": 0, "page": 0, "rect": (40, 72, 690, 960)}
    pages = _pages([])
    pages[0][0]["images"] = [(196, 850, 546, 900), (57, 968, 175, 995)]
    out = _trim_to_text(frag, pages, margin=8)
    assert out["rect"][3] == 908
