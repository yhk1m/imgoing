// © 2026 김용현
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { defaultBaseYear, recentYears, normalizeConcept, computeRecency } from '../src/core/RecencyManager.js';

const q = (year, seq, concepts, verified = true) => ({
  학년도: String(year), 분류: '전공A', 번호: String(seq), 일련: seq, 정답개념: concepts, 개념검수: verified
});

const DATA = [
  q(2027, 1, ['회복탄력성']),
  q(2026, 3, ['이류 안개', '이슬점']),
  q(2025, 2, ['경로 의존성'], false),
  q(2024, 5, ['이류안개']),               // 띄어쓰기만 다름 → 겹침
  q(2023, 7, ['리질리언스']),             // 다른 이름 → 짝 목록으로 겹침
  q(2022, 4, ['선상지']),                 // 겹치지 않음
  q(2021, 6, ['경로 의존성 (path dependence)', '선상지'])
];
const ALIASES = [['회복탄력성', '리질리언스']];

test('기준 학년도 기본값은 가장 최근 학년도 + 1', () => {
  assert.equal(defaultBaseYear(DATA), 2028);
  assert.equal(defaultBaseYear([]), null);
});

test('최근 3개년은 기준 바로 앞 세 학년도', () => {
  assert.deepEqual(recentYears(2028), [2025, 2026, 2027]);
});

test('개념 견주기는 띄어쓰기, 괄호 안, 대소문자를 무시한다', () => {
  assert.equal(normalizeConcept('경로 의존성 (path dependence)'), normalizeConcept('경로의존성'));
  assert.equal(normalizeConcept(' GIS '), 'gis');
});

test('문항별 상태', () => {
  const r = computeRecency(DATA, 2028, ALIASES);
  assert.equal(r.get('2027_전공A_1').state, 'recent');
  assert.equal(r.get('2026_전공A_3').state, 'recent');
  assert.equal(r.get('2024_전공A_5').state, 'overlap');
  assert.equal(r.get('2023_전공A_7').state, 'overlap');
  assert.equal(r.get('2022_전공A_4').state, 'none');
  assert.equal(r.get('2021_전공A_6').state, 'overlap');
});

test('겹친 개념과 그 개념이 답으로 나온 학년도를 알려 준다', () => {
  const r = computeRecency(DATA, 2028, ALIASES);
  assert.deepEqual(r.get('2024_전공A_5').overlaps, [{ concept: '이류안개', years: [2026] }]);
  assert.deepEqual(r.get('2021_전공A_6').overlaps, [{ concept: '경로 의존성 (path dependence)', years: [2025] }]);
  assert.deepEqual(r.get('2023_전공A_7').overlaps, [{ concept: '리질리언스', years: [2027] }]);
});

test('미검수 개념이 근거에 끼면 unverified 가 true', () => {
  const r = computeRecency(DATA, 2028, ALIASES);
  assert.equal(r.get('2021_전공A_6').unverified, true);   // 2025 문항이 미검수
  assert.equal(r.get('2024_전공A_5').unverified, false);
  assert.equal(r.get('2025_전공A_2').unverified, true);   // 자기 자신이 미검수
});

test('기준 학년도를 바꾸면 결과가 달라진다', () => {
  const r = computeRecency(DATA, 2026, ALIASES);           // 최근 3개년 = 2023, 2024, 2025
  assert.equal(r.get('2026_전공A_3').state, 'none');        // 기준과 같거나 뒤의 문항
  assert.equal(r.get('2024_전공A_5').state, 'recent');
  assert.equal(r.get('2021_전공A_6').state, 'overlap');     // 경로 의존성 (2025)
});
