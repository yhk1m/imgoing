// © 2026 김용현
// 3개년 상태 꼬리표. 본 화면 표와 모의고사 만들기 목록이 같이 쓴다.

function esc(str) {
  return String(str).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
}

/** 3개년 상태 꼬리표의 HTML. 상태가 none 이면 빈 글자. */
export function recencyBadgeHtml(rec) {
  if (!rec || rec.state === 'none') return '';
  const dim = rec.unverified ? ' recency-unverified' : '';
  const dimTitle = rec.unverified ? ' (정답 개념을 아직 검수하지 않았어요)' : '';
  if (rec.state === 'recent') {
    return `<span class="recency-badge recency-recent${dim}" title="이 문항의 답 개념은 이번 시험에 답으로 나오지 않을 가능성이 높아요${dimTitle}">최근 3개년</span>`;
  }
  const detail = rec.overlaps.map(o => `${o.concept} (${o.years.join(', ')})`).join(', ');
  return `<span class="recency-badge recency-overlap${dim}" title="${esc(detail)}${dimTitle}">최근 답으로 나옴</span>`;
}
