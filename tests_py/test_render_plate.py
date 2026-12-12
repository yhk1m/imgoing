# © 2026 김용현
from PIL import Image
from kice.render import attach_plate


def test_attach_plate_shrinks_wide_plate_to_question_width():
    question = Image.new("RGB", (900, 400), "white")
    plate = Image.new("RGB", (1800, 600), "black")
    out = attach_plate(question, plate)
    assert out.width == 900
    assert out.height > 400 + 300 - 1        # 도판은 반으로 줄어 300px


def test_attach_plate_keeps_narrow_plate():
    question = Image.new("RGB", (900, 400), "white")
    plate = Image.new("RGB", (600, 200), "black")
    out = attach_plate(question, plate)
    assert out.width == 900 and out.height > 600


def test_attach_plate_without_plate_returns_question():
    question = Image.new("RGB", (900, 400), "white")
    assert attach_plate(question, None) is question


def test_add_anchors_puts_number_line_in_column():
    # 스캔본 OCR 이 못 읽은 번호를 exams.json add_anchors 로 넣는다 (2026-12-12 음악 2009 1차)
    import build_exam
    pages = [{"index": 0, "width": 842.0, "height": 1190.0, "lines": []}]
    build_exam.add_anchors(pages, [[0, 1, 250]])
    line = pages[0]["lines"][0]
    assert line["text"] == "0." and round(line["x0"], 1) == 433.8 and line["y0"] == 250
