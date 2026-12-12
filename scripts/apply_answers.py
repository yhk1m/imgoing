# © 2026 김용현
"""1차 객관식 공식 정답과 배점(scripts/answers_1cha.json, 다른 과목은 answers_1cha_<과목>.json)을 과목 자료에 넣는다.

  python scripts/apply_answers.py               지리
  python scripts/apply_answers.py 역사

정답표는 평가원 게시판에서 받았다(python scripts/crawl_kice.py --answers).
배점은 정답표 값이 공식이므로, 자동으로 읽은 값과 다르면 정답표 값으로 바꾸고 알려 준다.
"""
import json
import sys

sys.stdout.reconfigure(encoding="utf-8")
SUBJECT = sys.argv[1] if len(sys.argv) > 1 else "지리"
DATA = f"public/data/{SUBJECT}.json"
ANSWERS = "scripts/answers_1cha.json" if SUBJECT == "지리" else f"scripts/answers_1cha_{SUBJECT}.json"

answers = json.load(open(ANSWERS, encoding="utf-8"))
rows = json.load(open(DATA, encoding="utf-8"))

done, fixed = 0, []
for row in rows:
    if row["분류"] != "1차":
        continue
    official = answers.get(row["학년도"], {}).get(str(row["번호"]))
    if not official:
        continue
    row["답"] = official["답"]
    # 유치원, 초등 2009~2012 정답표에는 배점 칸이 없다 (2026-12-12)
    if "배점" in official and str(row["배점"]) != official["배점"]:
        fixed.append(f"{row['학년도']} 1차 {row['번호']}번 배점 {row['배점']} -> {official['배점']}")
        row["배점"] = official["배점"]
    done += 1

with open(DATA, "w", encoding="utf-8", newline="\n") as f:
    json.dump(rows, f, ensure_ascii=False, indent=1)
    f.write("\n")

print(f"정답 {done}문항을 넣었어요.")
for line in fixed:
    print("  배점 고침:", line)
