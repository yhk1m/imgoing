// © 2026 김용현
/** 정답개념 값을 배열로 맞춘다. 데이터에서는 배열이고, 관리자 모드에서 고친 값은 쉼표로 이은 글이다. */
export function conceptsOf(value) {
  if (Array.isArray(value)) return value.map(v => String(v).trim()).filter(Boolean);
  if (!value) return [];
  return String(value).split(',').map(v => v.trim()).filter(Boolean);
}
