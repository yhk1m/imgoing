# © 2026 김용현
"""꼬리표 초안(build/tags/*.json)을 과목 자료에 넣는다. 검수가 끝난 문항은 건드리지 않는다.

  python scripts/apply_tags.py build/tags/2026.json                       지리
  python scripts/apply_tags.py --subject 역사 build/tags/역사_2027.json
"""
import json
import os
import sys

sys.path.insert(0, os.path.dirname(__file__))
from kice import store   # noqa: E402

# src/data/categories.js 와 같아야 한다. 한쪽을 고치면 다른 쪽도 고친다.
CATEGORIES = {
    "지리교육론": ["교육과정", "교수 학습", "평가", "지리교육 사조"],
    "자연지리": ["지형", "기후", "식생 토양"],
    "인문지리": ["도시", "경제", "인구", "문화 사회", "정치", "촌락"],
    "지역지리": ["한국지리", "세계지리"],
    "지도 GIS": ["지도학", "GIS 원격탐사", "통계 계량"],

    "역사교육론": ["역사 교육과정", "역사 교수 학습", "역사 평가", "역사 이론"],
    "한국사": ["선사 고대", "고려", "조선", "개항기", "일제 강점기", "광복 이후"],
    "동양사": ["중국사", "일본사", "그 밖의 아시아"],
    "서양사": ["서양 고대 중세", "서양 근대", "서양 현대"],

    "일반사회교육론": ["사회과 교육과정", "사회과 교수 학습", "사회과 평가", "사회과 교육 이론"],
    "정치": ["정치 이론", "정치 과정과 제도", "국제 정치"],
    "법": ["헌법", "민사법", "형사법", "그 밖의 법"],
    "경제": ["미시 경제", "거시 경제", "국제 경제"],
    "사회 문화": ["사회학 이론과 방법", "사회 구조와 불평등", "문화", "사회 변동"],

    "도덕교육론": ["도덕과 교육과정", "도덕과 교수 학습", "도덕과 평가", "도덕 심리와 발달"],
    "동양 윤리": ["유교 윤리", "불교와 도가 윤리", "한국 윤리 사상"],
    "서양 윤리": ["고대 중세 윤리", "근대 윤리", "현대 윤리와 메타 윤리"],
    "사회 사상": ["정의와 국가", "민주주의와 시민", "그 밖의 사회 사상"],
    "응용 윤리": ["생명과 과학 윤리", "사회와 환경 윤리", "평화와 통일"],

    "영어교육론": ["영어 교수법", "제2언어 습득", "영어 평가", "영어과 교육과정", "영어 작문"],
    "영어학": ["음성학 음운론", "형태론 통사론", "의미론 화용론", "사회언어학 담화"],
    "영미문학": ["영미 시", "영미 소설", "영미 희곡", "문학 비평"],
    "수학교육론": ["수학 교수 학습", "수학과 교육과정", "수학 평가", "수학사"],
    "대수학": ["군론", "환론과 체론", "선형대수학", "정수론"],
    "해석학": ["실해석학", "복소해석학", "미분방정식"],
    "기하학": ["위상수학", "미분기하학", "유클리드 기하"],
    "확률과 통계": ["확률론", "통계학"],
    "이산수학": ["그래프 이론", "조합론"],
    "국어교육론": ["화법 교육", "작문 교육", "독서 교육", "문법 교육", "문학 교육", "국어과 교육과정 평가"],
    "국어학": ["음운론", "형태론", "통사론", "의미론 화용론", "국어사", "국어 규범"],
    "현대문학": ["현대시", "현대소설", "극 수필", "문학 이론 비평"],
    "고전문학": ["고전시가", "고전산문", "구비문학"],
    "물리교육론": ["물리 교수 학습", "물리 탐구와 평가", "물리 교육과정", "과학철학"],
    "역학": ["고전역학", "해석역학", "상대성 이론"],
    "전자기학": ["정전기와 정자기", "전자기 유도와 회로", "전자기파"],
    "열 통계물리": ["열역학", "통계역학"],
    "양자 현대물리": ["양자역학", "원자 핵 입자", "고체물리"],
    "파동 광학": ["파동", "광학"],
}


def validate(tag):
    if tag["과목"] not in CATEGORIES:
        raise ValueError(f"없는 과목: {tag['과목']}")
    if tag["세부과목"] not in CATEGORIES[tag["과목"]]:
        raise ValueError(f"{tag['과목']}에 없는 세부과목: {tag['세부과목']}")
    concepts = tag["정답개념"]
    if not 1 <= len(concepts) <= 4 or any(not str(c).strip() for c in concepts):
        raise ValueError(f"정답개념은 1~4개: {concepts}")


def apply_tags(rows, tags):
    by_key = {store.key_of(r): r for r in rows}
    count = 0
    for tag in tags:
        validate(tag)
        row = by_key.get((str(tag["학년도"]), tag["분류"], int(tag["일련"])))
        if row is None:
            raise ValueError(f"없는 문항: {tag['학년도']} {tag['분류']} {tag['일련']}")
        if row.get("개념검수"):
            continue
        row["과목"], row["세부과목"] = tag["과목"], tag["세부과목"]
        row["정답개념"] = [str(c).strip() for c in tag["정답개념"]]
        row["개념검수"] = False
        count += 1
    return count


if __name__ == "__main__":
    sys.stdout.reconfigure(encoding="utf-8")
    args = sys.argv[1:]
    subject = "지리"
    if args[:1] == ["--subject"]:
        subject, args = args[1], args[2:]
    path_data = store.data_path(subject)
    rows = store.load(path_data)
    total = 0
    for path in args:
        total += apply_tags(rows, json.load(open(path, encoding="utf-8")))
    store.save(store.sort_and_number(rows), path_data)
    print(f"{total}문항에 꼬리표 초안을 넣었어요")
