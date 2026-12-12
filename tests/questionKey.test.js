// © 2026 김용현
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { keyOf, questionKey, answerKey, imageFileNameOf, findQuestion } from '../src/core/questionKey.js';

const q = { 학년도: '2026', 분류: '전공A', 번호: '9', 일련: 9 };
const q2014 = { 학년도: '2014', 분류: '전공A', 번호: '1', 일련: 16 };

test('키는 학년도_분류_일련', () => {
  assert.equal(keyOf('2026', '전공A', 9), '2026_전공A_9');
  assert.equal(questionKey(q), '2026_전공A_9');
});

test('번호가 다시 시작하는 해는 일련으로 구분된다', () => {
  assert.equal(questionKey(q2014), '2014_전공A_16');
});

test('그림 파일 이름은 학년도_시험코드_일련 두 자리', () => {
  assert.equal(imageFileNameOf(q), '2026_a_09');
  assert.equal(imageFileNameOf({ 학년도: '2012', 분류: '1차', 번호: '5', 일련: 5 }), '2012_p1_05');
  assert.equal(imageFileNameOf({ 학년도: '2011', 분류: '2차', 번호: '3', 일련: 3 }), '2011_p2_03');
  assert.equal(imageFileNameOf({ 학년도: '2015', 분류: '전공A 상반기', 번호: '4', 일련: 4 }), '2015_sa_04');
  assert.equal(imageFileNameOf({ 학년도: '2012', 분류: '2차 추가', 번호: '1', 일련: 1 }), '2012_p2x_01');
});

test('findQuestion 은 글자와 숫자를 가리지 않고 찾는다', () => {
  const data = [q, q2014];
  assert.equal(findQuestion(data, '2014', '전공A', '16'), q2014);
  assert.equal(findQuestion(data, 2026, '전공A', 9), q);
  assert.equal(findQuestion(data, '2026', '전공B', 9), undefined);
});

test('answerKey: 지리는 그대로, 다른 과목은 과목 이름을 앞에 붙인다', () => {
  const q = { 학년도: '2027', 분류: '전공A', 일련: 1 };
  assert.equal(answerKey('지리', q), '2027_전공A_1');
  assert.equal(answerKey('역사', q), '역사_2027_전공A_1');
});
