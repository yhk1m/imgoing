// © 2026 김용현
// 승인된 예시답안으로 정답 개념을 확정한다.
// 시트에서 승인을 체크하면 검수한 것으로 본다(2026-12-02 사용자 결정).
// 기입형의 짧은 답은 정답 개념 칩으로 바로 보이고, 긴 답은 목록으로 둔다.
import { conceptsOf } from './concepts.js';

const MAX_PART = 30;   // 칩 하나에 넣을 수 있는 글자 수
const MAX_PARTS = 8;
const MARKER = /(?=[①-⑳㉠-㉭]|\([a-zA-Z가-하]\)\s|[ㄱ-ㅎ]\s*[:.)])/u;

/** 짧은 답을 칩 목록으로. 문장처럼 길면 null. */
export function splitShortAnswer(content) {
  const text = String(content || '').trim();
  if (!text) return null;
  const pieces = MARKER.test(text.slice(1)) ? text.split(MARKER) : text.split(/[\n,;]/);
  const parts = pieces.map(p => p.trim().replace(/[,;]+$/, '').trim()).filter(Boolean);
  if (parts.length === 0 || parts.length > MAX_PARTS) return null;
  if (parts.some(p => p.length > MAX_PART)) return null;
  return parts;
}

/**
 * 문항, 그 문항의 승인된 답안(날짜 오름차순), 초안 개념(관리자가 고친 값이면 그것)으로 보여 줄 모양을 정한다.
 * concepts: 정답 개념 칩, verified: 실선으로 보일지, by: 칩을 확정한 사람, showList: 답안 목록을 보일지
 */
export function confirmedView(item, answers, draft = conceptsOf(item.정답개념)) {
  if (!answers || answers.length === 0) {
    return { concepts: draft, verified: !!item.개념검수, by: null, showList: false };
  }
  if (item.유형 === '기입형') {
    const latest = answers[answers.length - 1];
    const parts = splitShortAnswer(latest.content);
    if (parts) return { concepts: parts, verified: true, by: latest.name || null, showList: false };
  }
  return { concepts: draft, verified: true, by: null, showList: true };
}
