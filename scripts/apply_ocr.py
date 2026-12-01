# © 2026 김용현
"""그림 속 글(대화, 표, 문서, 스캔본 본문)을 옮겨 적은 문항내용(scripts/ocr_bodies.json)을 지리.json 에 넣는다.

  python scripts/apply_ocr.py          지리 (scripts/ocr_bodies.json)
  python scripts/apply_ocr.py 역사     역사 (scripts/ocr_bodies_역사.json)

PDF 글자 층에서 뽑을 수 없는 글을 그림을 보고 옮겨 적은 것이다(2026-11-30).
키는 「학년도|분류|번호#일련」 (2014, 2015학년도는 기입형과 서술형 번호가 겹쳐 일련으로 가린다). build_exam.py --retext 로 글 칸을 다시 뽑으면 이 스크립트를 다시 돌린다.
"""
import json
import sys

sys.stdout.reconfigure(encoding="utf-8")
SUBJECT = sys.argv[1] if len(sys.argv) > 1 else "지리"
DATA = f"public/data/{SUBJECT}.json"
BODIES = "scripts/ocr_bodies.json" if SUBJECT == "지리" else f"scripts/ocr_bodies_{SUBJECT}.json"

bodies = json.load(open(BODIES, encoding="utf-8"))
rows = json.load(open(DATA, encoding="utf-8"))

by_key = {f"{r['학년도']}|{r['분류']}|{r['번호']}#{r['일련']}": r for r in rows}
missing = [k for k in bodies if k not in by_key]
done = 0
for key, text in bodies.items():
    row = by_key.get(key)
    if row is None:
        continue
    # 값이 글이면 문항내용만, {발문, 문항내용, 작성방법} 이면 적힌 칸을 모두 바꾼다 (스캔본)
    fields = text if isinstance(text, dict) else {"문항내용": text}
    for field, value in fields.items():
        row[field] = value.strip()
    done += 1

with open(DATA, "w", encoding="utf-8", newline="\n") as f:
    json.dump(rows, f, ensure_ascii=False, indent=1)
    f.write("\n")

print(f"문항내용 {done}문항을 넣었어요.")
for key in missing:
    print("  지리.json 에 없는 키:", key)
