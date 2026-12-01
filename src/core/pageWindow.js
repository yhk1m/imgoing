// © 2026 김용현
/**
 * 쪽 번호 단추에 늘어놓을 번호. null 은 생략(...) 자리.
 * 어느 쪽에 있든 자리 수가 7칸으로 같아서, 누를 때마다 줄 길이가 바뀌지 않는다 (2026-12-02 4, 5쪽에서 줄이 깨지던 문제).
 */
export function pageWindow(current, total) {
  if (total <= 7) return Array.from({ length: total }, (_, i) => i + 1);
  if (current <= 4) return [1, 2, 3, 4, 5, null, total];
  if (current >= total - 3) return [1, null, total - 4, total - 3, total - 2, total - 1, total];
  return [1, null, current - 1, current, current + 1, null, total];
}
