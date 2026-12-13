# © 2026 김용현
"""과목별 자료(public/data/<과목>.json) 읽고 쓰기. 다시 만들 때 사람이 붙인 꼬리표와 고친 글을 지킨다."""
import json
import os

DATA_PATH = "public/data/지리.json"


def data_path(subject="지리"):
    return f"public/data/{subject}.json"
CATEGORY_ORDER = ["전공A", "전공B", "전공A 상반기", "전공B 상반기", "1차", "2차", "2차 추가",
                  "교직논술", "교육과정A", "교육과정B", "교직논술 추가", "교육과정A 추가", "교육과정B 추가", "2차 교직논술", "2차 교육과정A", "2차 교육과정B",
                  "논술", "논술 상반기"]
TEXT_FIELDS = ["발문", "문항내용", "작성방법", "배점", "유형"]
TAG_DEFAULTS = {"과목": "", "세부과목": "", "답": "", "정답개념": [], "개념검수": False}
FIELD_ORDER = ["순번", "학년도", "분류", "번호", "일련", "유형", "배점", "과목", "세부과목",
               "발문", "문항내용", "작성방법", "답", "정답개념", "개념검수"]


def key_of(row):
    return (str(row["학년도"]), row["분류"], int(row["일련"]))


def load(path=DATA_PATH):
    if not os.path.exists(path):
        return []
    with open(path, encoding="utf-8") as f:
        return json.load(f)


def merge_rows(existing, new_rows, retext=False):
    """new_rows(자동으로 뽑은 줄)를 existing 에 합친다.
    이미 있는 문항은 꼬리표를 그대로 두고, 글 칸도 retext 가 아니면 그대로 둔다."""
    by_key = {key_of(r): r for r in existing}
    for new in new_rows:
        old = by_key.get(key_of(new))
        if old is None:
            row = dict(new)
            for field, default in TAG_DEFAULTS.items():
                row.setdefault(field, list(default) if isinstance(default, list) else default)
            by_key[key_of(new)] = row
        else:
            old["번호"] = new["번호"]
            if retext:
                for field in TEXT_FIELDS:
                    old[field] = new[field]
    return list(by_key.values())


def sort_and_number(rows):
    """최근 학년도 먼저, 분류 순서, 일련 순서로 늘어놓고 순번을 다시 매긴다."""
    rows = sorted(rows, key=lambda r: (-int(r["학년도"]), CATEGORY_ORDER.index(r["분류"]), int(r["일련"])))
    out = []
    for i, row in enumerate(rows, 1):
        row["순번"] = i
        out.append({field: row[field] for field in FIELD_ORDER if field in row})
    return out


def save(rows, path=DATA_PATH):
    with open(path, "w", encoding="utf-8", newline="\n") as f:
        json.dump(rows, f, ensure_ascii=False, indent=1)
        f.write("\n")
