# © 2026 김용현
from kice.split_questions import split_questions, find_marks, lines_in


def line(x, y, text, size=11.2, x1=None):
    return {"x0": x, "y0": y, "x1": x1 if x1 is not None else x + 300, "y1": y + 12, "text": text, "size": size}


def page(index, lines, hrules=(128.0, 1084.0)):
    return {"index": index, "width": 842.0, "height": 1191.0, "lines": lines, "hrules": list(hrules)}


def test_two_questions_in_one_column():
    pages = [page(0, [line(88, 143, "1. 다음은", 13.2), line(88, 600, "2. 다음은", 13.2)])]
    qs = split_questions(pages)
    assert [q["number"] for q in qs] == [1, 2]
    assert len(qs[0]["fragments"]) == 1
    x0, y0, x1, y1 = qs[0]["fragments"][0]["rect"]
    assert (round(x0), round(x1)) == (77, 419)
    assert y0 < 143 < y1 < 600


def test_question_continues_into_next_column_and_page():
    pages = [
        page(0, [line(88, 143, "1. 다음은", 13.2), line(434, 500, "본문 계속")]),
        page(1, [line(434, 300, "2. 다음은", 13.2)]),
    ]
    q1 = split_questions(pages)[0]
    slots = [(f["page"], round(f["rect"][0])) for f in q1["fragments"]]
    # 첫 쪽 왼쪽 단, 첫 쪽 오른쪽 단, 둘째 쪽 왼쪽 단, 둘째 쪽 오른쪽 단의 2번 위
    assert slots == [(0, 77), (0, 423), (1, 77), (1, 423)]
    assert q1["fragments"][-1]["rect"][3] < 300


def test_numbered_list_inside_passage_is_not_an_anchor():
    pages = [page(0, [line(88, 143, "1. 다음은", 13.2), line(104, 300, "1. 입지와 교통"), line(88, 600, "2. 다음은", 13.2)])]
    assert [q["number"] for q in split_questions(pages)] == [1, 2]


def test_small_print_question_inside_figure_is_not_an_anchor():
    pages = [page(0, [line(88, 143, "10. 다음은", 13.2), line(88, 354, "1. 표는 지도에", 9.3)])]
    assert [q["number"] for q in split_questions(pages)] == [10]


def test_section_title_resets_numbers_and_sets_section():
    pages = [page(0, [
        line(96, 135, "기입형【1~2】"), line(88, 160, "1. 가", 13.2), line(88, 400, "2. 나", 13.2),
        line(96, 700, "서술형【1~1】"), line(88, 730, "1. 다", 13.2),
    ])]
    qs = split_questions(pages)
    assert [(q["seq"], q["number"], q["section"]) for q in qs] == [(1, 1, "기입형"), (2, 2, "기입형"), (3, 1, "서술형")]
    # 2번은 구획 제목 바로 위에서 끝난다
    assert qs[1]["fragments"][-1]["rect"][3] < 700


def test_stop_line_ends_the_last_question():
    pages = [page(0, [line(88, 143, "1. 가", 13.2), line(533, 1046, "<수고하셨습니다.>")])]
    q = split_questions(pages)[0]
    assert q["fragments"][-1]["rect"][3] < 1046


def test_first_page_body_starts_below_title_rule():
    pages = [page(0, [line(88, 341, "1. 가", 13.2), line(434, 283, "2. 나", 13.2)], hrules=(128.0, 221.0, 274.0, 1084.0)),
             page(1, [line(88, 143, "3. 다", 13.2)])]
    q2 = split_questions(pages)[1]
    # 2번은 오른쪽 단에서 시작해 다음 쪽 3번 앞에서 끝난다. 제목 상자(274 위)는 어느 조각에도 없다.
    assert all(f["rect"][1] >= 274 for f in q2["fragments"] if f["page"] == 0)


def test_wide_page_uses_full_width():
    wide = [line(88, 178, "1. 온대 기후", 13.2, x1=750)] + [line(99, 500 + 19 * i, "긴 줄", x1=750) for i in range(4)]
    q = split_questions([page(0, wide)])[0]
    x0, _, x1, _ = q["fragments"][0]["rect"]
    assert (round(x0), round(x1)) == (84, 758)


def test_lines_in_returns_reading_order():
    pages = [page(0, [line(88, 143, "1. 가", 13.2), line(99, 163, "둘째 줄"), line(434, 150, "오른쪽 단")])]
    q = split_questions(pages)[0]
    assert [l["text"] for l in lines_in(pages, q["fragments"])] == ["1. 가", "둘째 줄", "오른쪽 단"]


def test_spaced_stop_line_ends_the_last_question():
    pages = [page(0, [line(88, 143, "1. 가", 13.2), line(500, 1000, "- 수 고 하 셨 습 니 다 -")])]
    q = split_questions(pages)[0]
    assert q["fragments"][-1]["rect"][3] < 1000


def test_shared_passage_goes_to_each_question_in_set():
    pages = [page(0, [line(88, 143, "3. 다음은", 13.2), line(85, 500, "[4~5] (가)를 읽고 물음에 답하시오."),
                      line(434, 300, "4. (가)의", 13.2), line(434, 700, "5. (가)에서", 13.2)])]
    qs = split_questions(pages, sets=True)
    assert [q["number"] for q in qs] == [3, 4, 5]
    assert "passage" not in qs[0]
    assert qs[0]["fragments"][-1]["rect"][3] < 500       # 3번은 지문 머리 앞에서 끝난다
    for q in qs[1:]:
        assert [round(f["rect"][1]) for f in q["passage"]] == [495, 130]   # 왼쪽 단 남은 곳과 오른쪽 단 4번 위


def test_shared_passage_header_ignored_without_sets():
    pages = [page(0, [line(88, 143, "3. 다음은", 13.2), line(85, 500, "[4~5] (가)를 읽고"), line(434, 300, "4. (가)의", 13.2)])]
    qs = split_questions(pages)
    assert "passage" not in qs[1] and qs[0]["fragments"][0]["rect"][3] > 900


def test_both_columns_keep_box_border_at_same_offset():
    # 상자 테두리: 왼쪽 단 99pt, 오른쪽 단 445pt. 자른 칸 왼쪽 끝에서 같은 거리여야 이어 붙여도 세로줄이 맞는다
    pages = [page(0, [line(88, 143, "1. 다음은", 13.2), line(434, 500, "본문 계속")])]
    left, right = split_questions(pages)[0]["fragments"][:2]
    assert 99 - left["rect"][0] == 445 - right["rect"][0]
