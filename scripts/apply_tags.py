# © 2026 김용현
"""꼬리표 초안(build/tags/*.json)을 지리.json 에 넣는다. 검수가 끝난 문항은 건드리지 않는다.

  python scripts/apply_tags.py build/tags/2026.json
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
    rows = store.load()
    total = 0
    for path in sys.argv[1:]:
        total += apply_tags(rows, json.load(open(path, encoding="utf-8")))
    store.save(store.sort_and_number(rows))
    print(f"{total}문항에 꼬리표 초안을 넣었어요")
