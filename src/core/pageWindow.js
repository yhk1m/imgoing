// © 2026 김용현
/**
 * 쪽 번호 단추에 늘어놓을 번호. 생략(...) 없이 늘 5개(쪽이 5개보다 적으면 모두).
 * 지금 쪽을 가운데에 두고, 앞뒤 끝에서는 처음 5쪽이나 마지막 5쪽을 보인다.
 * 자리 수가 같아서 쪽을 옮겨도 줄 길이가 바뀌지 않는다 (2026-12-02 사용자 요청: ... 없애고 5쪽씩).
 */
export const PAGE_SLOTS = 5;

export function pageWindow(current, total) {
  const n = Math.min(PAGE_SLOTS, total);
  const start = Math.min(Math.max(1, current - Math.floor(PAGE_SLOTS / 2)), total - n + 1);
  return Array.from({ length: n }, (_, i) => start + i);
}
