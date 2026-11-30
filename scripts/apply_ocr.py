# © 2026 김용현
"""그림 속 글(대화, 표, 문서, 스캔본 본문)을 옮겨 적은 문항내용(scripts/ocr_bodies.json)을 지리.json 에 넣는다.

  python scripts/apply_ocr.py

PDF 글자 층에서 뽑을 수 없는 글을 그림을 보고 옮겨 적은 것이다(2026-11-30).
키는 「학년도|분류|번호#일련」 (2014, 2015학년도는 기입형과 서술형 번호가 겹쳐 일련으로 가린다). build_exam.py --retext 로 글 칸을 다시 뽑으면 이 스크립트를 다시 돌린다.
"""
import json
import sys

sys.stdout.reconfigure(encoding="utf-8")
DATA = "public/data/지리.json"

bodies = json.load(open("scripts/ocr_bodies.json", encoding="utf-8"))
rows = json.load(open(DATA, encoding="utf-8"))

by_key = {f"{r['학년도']}|{r['분류']}|{r['번호']}#{r['일련']}": r for r in rows}
missing = [k for k in bodies if k not in by_key]
done = 0
for key, text in bodies.items():
    row = by_key.get(key)
    if row is None:
        continue
    row["문항내용"] = text.strip()
    done += 1

with open(DATA, "w", encoding="utf-8", newline="\n") as f:
    json.dump(rows, f, ensure_ascii=False, indent=1)
    f.write("\n")

print(f"문항내용 {done}문항을 넣었어요.")
for key in missing:
    print("  지리.json 에 없는 키:", key)
