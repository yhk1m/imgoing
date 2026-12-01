// © 2026 김용현
// 문항 식별 키와 그림 파일 이름 규칙을 한곳에 모은다.
// 키는 {학년도}_{분류}_{일련}. 일련은 시험지 안에서 읽는 순서로 매긴 번호다.
// 2014, 2015학년도는 인쇄된 번호가 유형마다 1부터 다시 시작해서 번호만으로는 구분되지 않는다.

import { EXAM_CODE } from '../config.js';

export function keyOf(year, category, seq) {
  return `${year}_${category}_${seq}`;
}

export function questionKey(item) {
  return keyOf(item.학년도, item.분류, item.일련);
}

/**
 * 예시답안 시트에 쓰는 키. 지리는 처음부터 과목 없이 적어 왔으니 그대로 두고,
 * 다른 과목은 앞에 과목 이름을 붙여 지리 답안과 섞이지 않게 한다 (예: 역사_2027_전공A_1).
 */
export function answerKey(subject, item) {
  const key = questionKey(item);
  return !subject || subject === '지리' ? key : `${subject}_${key}`;
}

/** 확장자를 뺀 그림 파일 이름 (예: 2026_a_09) */
export function imageFileName(year, category, seq) {
  const code = EXAM_CODE[category] || 'x';
  return `${year}_${code}_${String(seq).padStart(2, '0')}`;
}

export function imageFileNameOf(item) {
  return imageFileName(item.학년도, item.분류, item.일련);
}

/** 표와 문제 창에서 넘어온 (학년도, 분류, 일련)으로 원본 문항을 찾는다. */
export function findQuestion(data, year, category, seq) {
  return data.find(i =>
    String(i.학년도) === String(year) &&
    String(i.분류) === String(category) &&
    String(i.일련) === String(seq)
  );
}
