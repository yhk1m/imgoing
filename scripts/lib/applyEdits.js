// © 2026 김용현
/**
 * 관리자 모드에서 고친 값을 문항 목록에 합친다. 고친 칸 수를 돌려준다.
 * edits: { '2026_전공A_3': { 발문: '...', 정답개념: 'a, b' }, ... }
 * 정답개념을 사람이 고쳤으면 검수한 것으로 본다.
 */
export function applyEdits(rows, edits) {
  let count = 0;
  for (const row of rows) {
    const key = `${row.학년도}_${row.분류}_${row.일련}`;
    const fields = edits[key];
    if (!fields) continue;
    for (const [field, value] of Object.entries(fields)) {
      if (field === '정답개념') {
        row.정답개념 = String(value).split(',').map(v => v.trim()).filter(Boolean);
        row.개념검수 = true;
      } else {
        row[field] = value;
      }
      count++;
    }
  }
  return count;
}
