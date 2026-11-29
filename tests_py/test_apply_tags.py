# © 2026 김용현
import pytest
from apply_tags import apply_tags, validate

ROW = {"학년도": "2026", "분류": "전공A", "번호": "3", "일련": 3, "과목": "", "세부과목": "", "정답개념": [], "개념검수": False}
TAG = {"학년도": "2026", "분류": "전공A", "일련": 3, "과목": "자연지리", "세부과목": "기후", "정답개념": ["이류 안개", "이슬점"]}


def test_tags_fill_empty_row_as_unverified():
    rows = [dict(ROW)]
    assert apply_tags(rows, [TAG]) == 1
    assert rows[0]["과목"] == "자연지리" and rows[0]["정답개념"] == ["이류 안개", "이슬점"] and rows[0]["개념검수"] is False


def test_verified_row_is_not_touched():
    rows = [dict(ROW, 과목="인문지리", 세부과목="도시", 정답개념=["세계도시"], 개념검수=True)]
    assert apply_tags(rows, [TAG]) == 0
    assert rows[0]["과목"] == "인문지리"


def test_validate_rejects_unknown_category_and_too_many_concepts():
    with pytest.raises(ValueError):
        validate(dict(TAG, 세부과목="도시"))          # 자연지리에 도시는 없다
    with pytest.raises(ValueError):
        validate(dict(TAG, 정답개념=["a", "b", "c", "d", "e"]))
    with pytest.raises(ValueError):
        validate(dict(TAG, 정답개념=[]))
