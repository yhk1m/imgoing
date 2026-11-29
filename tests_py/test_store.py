# © 2026 김용현
from kice.store import merge_rows, sort_and_number

AUTO = {"학년도": "2026", "분류": "전공A", "번호": "3", "일련": 3, "유형": "기입형", "배점": "2",
        "발문": "새 발문", "문항내용": "새 내용", "작성방법": ""}


def test_new_row_gets_empty_tags():
    rows = merge_rows([], [AUTO])
    assert rows[0]["과목"] == "" and rows[0]["정답개념"] == [] and rows[0]["개념검수"] is False and rows[0]["답"] == ""


def test_existing_row_keeps_tags_and_text():
    old = dict(AUTO, 발문="사람이 고친 발문", 과목="자연지리", 세부과목="기후", 정답개념=["이류 안개"], 개념검수=True, 답="")
    rows = merge_rows([old], [AUTO])
    assert rows[0]["발문"] == "사람이 고친 발문"
    assert rows[0]["과목"] == "자연지리" and rows[0]["정답개념"] == ["이류 안개"] and rows[0]["개념검수"] is True


def test_retext_overwrites_text_but_not_tags():
    old = dict(AUTO, 발문="옛 발문", 과목="자연지리", 세부과목="기후", 정답개념=["이류 안개"], 개념검수=True, 답="")
    rows = merge_rows([old], [AUTO], retext=True)
    assert rows[0]["발문"] == "새 발문" and rows[0]["과목"] == "자연지리"


def test_other_exams_are_untouched():
    other = dict(AUTO, 학년도="2025", 발문="다른 시험")
    assert len(merge_rows([other], [AUTO])) == 2


def test_sort_newest_first_and_number():
    a = dict(AUTO, 학년도="2025", 분류="전공B", 일련=1)
    b = dict(AUTO, 학년도="2026", 분류="전공B", 일련=2)
    c = dict(AUTO, 학년도="2026", 분류="전공A", 일련=12)
    rows = sort_and_number([a, b, c])
    assert [(r["학년도"], r["분류"], r["일련"], r["순번"]) for r in rows] == [
        ("2026", "전공A", 12, 1), ("2026", "전공B", 2, 2), ("2025", "전공B", 1, 3)]


from kice.check import completeness_problems

BASE = {"발문": "다음은 자료이다. <작성 방법>에 따라 서술하시오.", "유형": "서술형", "문항내용": "자료"}


def test_complete_question_passes():
    assert completeness_problems(dict(BASE, 작성방법="○ ㉠을 쓸 것.\n○ 근거를 서술할 것.")) == []


def test_missing_write_section_is_caught():
    assert completeness_problems(dict(BASE, 작성방법=""))


def test_cut_write_section_is_caught():
    assert completeness_problems(dict(BASE, 작성방법="○ ㉠을 쓸 것.\n○ 밑줄 친 ㉡과 같이 판단하게 된"))


def test_cut_multiple_choice_is_caught():
    row = {"발문": "옳은 것은?", "유형": "객관식", "작성방법": "", "문항내용": "① 가 ② 나 ③ 다"}
    assert completeness_problems(row)
