# © 2026 김용현
"""만든 문항을 검사하고, 시험 한 회의 그림을 한 장에 모은 점검표를 만든다."""
import re

from PIL import Image, ImageDraw

MIN_HEIGHT = 150
MAX_HEIGHT = 6600      # 200dpi 쪽 높이(약 3300px)의 두 배
SHEET_HEIGHT = 1500


def check_exam(exam, rows, images):
    """문제점을 글로 적은 목록을 돌려준다. 비어 있으면 통과."""
    problems = []
    if len(rows) != exam["count"]:
        problems.append(f"문항 수 {len(rows)} (기대 {exam['count']})")
    if exam.get("total") is not None:
        total = sum(float(r["배점"] or 0) for r in rows)
        if total != exam["total"]:
            problems.append(f"배점 합 {total:g} (기대 {exam['total']})")
    for row, img in zip(rows, images):
        name = f"일련 {row['일련']} ({row['번호']}번)"
        if img is None:
            problems.append(f"{name}: 그림이 비어 있음")
            continue
        # 수학의 한 줄 문항(「극한값을 구하시오. [2점]」)은 150px보다 낮다. 그런 회는 exams.json 에 min_height 를 둔다
        # 국어처럼 두 쪽에 걸친 공통 지문을 단 문항은 exams.json 의 max_height 로 넓힌다
        if img.height < exam.get("min_height", MIN_HEIGHT) or img.height > exam.get("max_height", MAX_HEIGHT):
            problems.append(f"{name}: 그림 높이 {img.height}px")
        # 스캔본 발문은 그림을 보고 손으로 적는다. 글자 층 없는 그림 쪽 문항은 add_anchors 로 넣는다(한문 2016 전공A)
        image_page = row["일련"] in exam.get("no_text_ok", [])
        if not row["발문"] and exam.get("mode") != "ocr" and not image_page:
            problems.append(f"{name}: 발문 없음")
        if not row["배점"]:
            problems.append(f"{name}: 배점 없음")
        msgs = completeness_problems(row, ocr=exam.get("mode") == "ocr")
        # 원본 작성 방법이 마침표 없이 끝나는 문항(눈으로 확인함)은 exams.json 의 write_end_ok 에 일련을 둔다
        if row["일련"] in exam.get("write_end_ok", []):
            msgs = [m for m in msgs if not m.startswith("작성 방법 마지막")]
        # 선택지가 그림 안에 든 객관식(눈으로 확인함)은 choices_in_image 에 일련을 둔다 (2026-12-13 보건 2011 1차 5번)
        if row["일련"] in exam.get("choices_in_image", []):
            msgs = [m for m in msgs if not m.startswith("객관식인데")]
        problems.extend(f"{name}: {m}" for m in msgs)
    return problems


def completeness_problems(row, ocr=False):
    """문항이 끝까지 잘려 들어왔는지 글로 확인한다 (2026-11-30 사용자 요청: 작성 방법까지 온전히).
    그림과 글은 같은 조각에서 나오므로, 글이 끝까지 있으면 그림도 끝까지 있다."""
    out = []
    write = row.get("작성방법", "")
    if re.search(r"<\s*작성\s*방법\s*>", row["발문"]) and not write:
        out.append("발문은 <작성 방법>을 말하는데 작성 방법이 없음 (아래가 잘렸을 수 있음)")
    if write:
        last = write.strip().split("\n")[-1].strip()
        # 작성 방법 상자 아래의 주석(「* 2022 개정 사회과 교육과정(…고시 …)」)은 떼고 본다
        # 본문 속 「교육과정* 내용」처럼 낱말에 붙은 별표는 남기고, 띄어 쓴 별표부터를 주석으로 본다
        last = re.sub(r"\s+\*\s.*$", "", last) or last
        # 특수의 「[관련 법령(…)에 근거할 것.]」처럼 대괄호로 묶은 끝 항목도 있다 (2026-12-13)
        if not last.endswith((".", ".)", ".]")):
            out.append(f"작성 방법 마지막 항목이 '것.'으로 끝나지 않음: {last[-20:]}")
    # OCR 은 동그라미 숫자를 거의 못 읽는다. 스캔본은 점검표를 눈으로 본다.
    if row["유형"] == "객관식" and not ocr and "⑤" not in row.get("문항내용", ""):
        out.append("객관식인데 ⑤ 선택지가 없음 (아래가 잘렸을 수 있음)")
    return out


def contact_sheet(rows, images, path):
    """그림을 같은 높이로 줄여 옆으로 늘어놓는다. 위에 일련, 번호, 유형, 배점을 적는다."""
    thumbs = []
    for row, img in zip(rows, images):
        if img is None:
            continue
        scale = min(1.0, (SHEET_HEIGHT - 30) / img.height)
        thumb = img.resize((max(1, int(img.width * scale)), max(1, int(img.height * scale))))
        thumbs.append((f"{row['일련']}: {row['번호']}  {row['배점']}", thumb))
    if not thumbs:
        return
    width = sum(t.width for _, t in thumbs) + 10 * (len(thumbs) + 1)
    sheet = Image.new("RGB", (width, SHEET_HEIGHT), (190, 30, 30))
    draw = ImageDraw.Draw(sheet)
    x = 10
    for label, thumb in thumbs:
        draw.rectangle((x, 0, x + thumb.width, 26), fill="white")
        draw.text((x + 4, 6), label, fill="black")
        sheet.paste(thumb, (x, 30))
        x += thumb.width + 10
    sheet.save(path, format="JPEG", quality=75)
