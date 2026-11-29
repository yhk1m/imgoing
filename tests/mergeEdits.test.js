// © 2026 김용현
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { applyEdits } from '../scripts/lib/applyEdits.js';

const rows = () => [
  { 학년도: '2026', 분류: '전공A', 번호: '3', 일련: 3, 발문: '옛 발문', 정답개념: ['이류 안개'], 개념검수: false },
  { 학년도: '2026', 분류: '전공A', 번호: '9', 일련: 9, 발문: '그대로', 정답개념: [], 개념검수: false }
];

test('글 칸은 그대로 덮어쓴다', () => {
  const data = rows();
  const n = applyEdits(data, { '2026_전공A_3': { 발문: '새 발문' } });
  assert.equal(n, 1);
  assert.equal(data[0].발문, '새 발문');
  assert.equal(data[1].발문, '그대로');
});

test('정답개념은 쉼표 글을 배열로 바꾸고 검수 완료로 표시한다', () => {
  const data = rows();
  applyEdits(data, { '2026_전공A_9': { 정답개념: '도해력, 차별화 수업' } });
  assert.deepEqual(data[1].정답개념, ['도해력', '차별화 수업']);
  assert.equal(data[1].개념검수, true);
});

test('없는 키는 세지 않는다', () => {
  assert.equal(applyEdits(rows(), { '1999_전공A_1': { 발문: 'x' } }), 0);
});
