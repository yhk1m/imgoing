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
