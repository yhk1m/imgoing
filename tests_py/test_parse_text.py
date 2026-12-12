# © 2026 김용현
from kice.parse_text import parse_question


def L(x, y, text, size=11.2):
    return {"x0": x, "y0": y, "x1": x + 300, "y1": y + 12, "text": text, "size": size}


def test_fill_in_question():
    lines = [L(88, 143, "3. 다음은 안개에 관한 설명이다. 괄호 안의 ㉠과 ㉡에 해당하는", 13.2),
             L(99, 163, "용어를 순서대로 쓰시오. [2점]"),
             L(116, 200, "안개가 발생하는 과정 중 하나는"), L(106, 219, "냉각되어 응결 현상이 일어나는 것이다.")]
    r = parse_question(lines, "전공A")
    assert r["발문"] == "다음은 안개에 관한 설명이다. 괄호 안의 ㉠과 ㉡에 해당하는 용어를 순서대로 쓰시오."
    assert r["배점"] == "2" and r["유형"] == "기입형"
    assert r["문항내용"].startswith("안개가 발생하는") and r["작성방법"] == ""


def test_essay_with_writing_instructions():
    lines = [L(88, 143, "9. 다음은 지리 수업 설계에 관한 자료이다. <작성 방법>에 따라", 13.2),
             L(99, 163, "서술하시오. [4점]"),
             L(160, 197, "<자료 1> 교사의 수업 일지"), L(116, 240, "지리교육의 목적은"),
             L(568, 146, "<작성 방법>"),
             L(440, 180, "◦괄호 안의 ㉠에 들어갈 단어를 쓰고,"), L(450, 199, "제시할 것."),
             L(440, 218, "◦밑줄 친 ㉢과 같이 판단하게 된 근거를 서술할 것.")]
    r = parse_question(lines, "전공A")
    assert r["발문"] == "다음은 지리 수업 설계에 관한 자료이다. <작성 방법>에 따라 서술하시오."
    assert r["배점"] == "4" and r["유형"] == "서술형"
    assert "<자료 1>" in r["문항내용"] and "작성 방법" not in r["문항내용"]
    assert r["작성방법"].split("\n") == ["◦괄호 안의 ㉠에 들어갈 단어를 쓰고, 제시할 것.",
                                       "◦밑줄 친 ㉢과 같이 판단하게 된 근거를 서술할 것."]


def test_two_point_question_that_says_describe_is_essay():
    lines = [L(88, 143, "5. 다음을 읽고 ㉠의 까닭을 서술하시오. [2점]", 13.2)]
    assert parse_question(lines, "전공B")["유형"] == "서술형"


def test_ten_points_is_long_essay():
    lines = [L(88, 143, "8. 다음을 읽고 논하시오. [10점]", 13.2)]
    assert parse_question(lines, "전공B")["유형"] == "논술형"


def test_section_wins_over_score():
    lines = [L(88, 143, "1. (가)는 글이고 이유를 설명하시오. [5점]", 13.2)]
    assert parse_question(lines, "전공B", section="서술형")["유형"] == "서술형"


def test_objective_question_with_number_on_its_own_line():
    lines = [L(434, 708, "16.", 13.2), L(460, 710, "그림은 매스 무브먼트를 유형별로 분류한 것이다. A～D에"),
             L(445, 730, "대한 설명으로 옳지 않은 것은?"),
             L(445, 958, "①A는 급경사의 사면에서"), L(445, 996, "②B는 건조지역 산지에서")]
    r = parse_question(lines, "1차", default_score=2)
    assert r["발문"] == "그림은 매스 무브먼트를 유형별로 분류한 것이다. A～D에 대한 설명으로 옳지 않은 것은?"
    assert r["배점"] == "2" and r["유형"] == "객관식"
    assert r["문항내용"].startswith("①A는")


def test_objective_question_with_explicit_score():
    lines = [L(88, 364, "1.", 13.2), L(114, 366, "다음 중 옳은"), L(99, 385, "것은? [2.5점]"), L(99, 420, "①가")]
    r = parse_question(lines, "1차", default_score=2)
    assert r["배점"] == "2.5" and r["발문"] == "다음 중 옳은 것은?"


def test_score_inside_small_print_figure_is_ignored():
    lines = [L(88, 143, "10. 다음은 평가 협의회 자료이다. <작성 방법>에 따라", 13.2), L(99, 163, "서술하시오. [4점]"),
             L(104, 354, "1. 표는 지도에 표시된 세 지역의", 9.3), L(114, 370, "옳은 것은? [3점]", 9.3)]
    assert parse_question(lines, "전공B")["배점"] == "4"


def test_score_split_from_stem_is_still_found():
    lines = [L(88, 178, "1. 온대 기후 지역을 흐르는 자연 하천의 모식도를 보고 물음에 답하시오.", 13.2),
             L(107, 502, "강우 시 (가) 지역의 산지 사면에서"), L(99, 559, "특징을 설명하시오. [10점]")]
    r = parse_question(lines, "전공B", section="논술형")
    assert r["배점"] == "10" and r["발문"].endswith("물음에 답하시오.")


def test_choose_from_box_line_stays_in_stem():
    lines = [L(88, 143, "7. 다음에 대한 설명으로 옳은 것만을", 13.2), L(99, 165, "<보기>에서 있는 대로 고른 것은?"),
             L(99, 190, "(가)"), L(130, 300, "<보 기>"), L(99, 320, "ㄱ. 가")]
    assert parse_question(lines, "1차", default_score=2)["발문"] == "다음에 대한 설명으로 옳은 것만을 <보기>에서 있는 대로 고른 것은?"


def test_line_split_by_blank_parenthesis_is_joined():
    lines = [L(88, 143, "13. 다음은 설명이다. (", 13.2), L(99, 164, "설명이다. ("), L(240, 164, ") 안에 들어갈 용어를 쓰시오. [2점]"),
             L(116, 197, "과거 지구 상의")]
    r = parse_question(lines, "전공A")
    assert r["발문"].endswith(") 안에 들어갈 용어를 쓰시오.") and r["배점"] == "2"


def test_passage_title_after_gap_is_not_stem():
    lines = [L(88, 143, "8. 다음은 자료이다. <작성 방법>에 따라 논하시오. [10점]", 13.2), L(99, 168, "(가) 수업지도안")]
    assert parse_question(lines, "전공B")["발문"] == "다음은 자료이다. <작성 방법>에 따라 논하시오."


def test_english_points_score():
    """영어 전공은 배점을 【2 points】로 적는다 (2026-12-02)"""
    lines = [L(88, 368, "1. Read the passage in <A> and the teacher’s note in <B>, and", 13.2),
             L(99, 386, "follow the directions.【2 points】", 12.0),
             L(241, 412, "<A>", 12.0), L(118, 433, "Mr. Kim is going to develop a new test.", 12.0)]
    r = parse_question(lines, "전공A")
    assert r["발문"] == "Read the passage in <A> and the teacher’s note in <B>, and follow the directions."
    assert r["배점"] == "2" and r["유형"] == "기입형"
    assert r["문항내용"].startswith("<A>")


def test_english_points_score_on_own_line():
    lines = [L(88, 143, "3. Read the excerpt from a short story and follow the directions.", 13.2),
             L(346, 163, "【4 points】", 11.5), L(118, 195, "WHEN THEY MET, fifteen years ago,", 12.0)]
    r = parse_question(lines, "전공B")
    assert r["배점"] == "4" and r["유형"] == "서술형"
    assert r["문항내용"] == "WHEN THEY MET, fifteen years ago,"


def test_score_after_many_formula_lines():
    # 수학: 수식 조각이 줄마다 갈라져 배점이 12줄 뒤에 나온다 (2026-12-03)
    lines = [L(88, 143, "3. 서로 독립인 두 연속확률변수 , 의 적률생성함수가", 13.2)]
    lines += [L(200, 170 + 20 * i, "", 12.0) for i in range(14)]
    lines += [L(88, 470, "이다. 기댓값과 분산의 값을 구하여 순서대로 쓰시오. [2점]", 13.2)]
    r = parse_question(lines, "전공A")
    assert r["배점"] == "2"


def test_extra_second_round_is_long_essay():
    # 2012 전문상담교사 2차처럼 따로 치른 2차 시험(「2차 추가」)도 논술형
    lines = [L(88, 143, "1. 다음 사례를 읽고 물음에 답하시오.【25점】", 13.2), L(106, 200, "민수는 중학교 1학년이다.")]
    assert parse_question(lines, "2차 추가")["유형"] == "논술형"
