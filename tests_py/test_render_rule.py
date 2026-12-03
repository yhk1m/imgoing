# © 2026 김용현
from PIL import Image, ImageDraw

from kice.render import trim_leading_rule


def _sheet(rule_y=None):
    img = Image.new("RGB", (400, 200), "white")
    d = ImageDraw.Draw(img)
    if rule_y is not None:
        d.line((0, rule_y, 399, rule_y), fill="black", width=2)
    d.rectangle((20, 60, 200, 80), fill="black")   # 문항 글
    return img


def test_rule_above_question_is_removed():
    out = trim_leading_rule(_sheet(rule_y=8))
    assert out.height < 200
    assert min(out.convert("L").getpixel((x, 0)) for x in range(400)) > 200


def test_no_rule_keeps_image():
    img = _sheet()
    assert trim_leading_rule(img).size == img.size
