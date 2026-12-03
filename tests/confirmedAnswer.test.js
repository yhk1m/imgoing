// © 2026 김용현
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { splitShortAnswer, confirmedView } from '../src/core/confirmedAnswer.js';

test('번호 표시마다 나눈다', () => {
  assert.deepEqual(splitShortAnswer('① washback ② validity'), ['① washback', '② validity']);
  assert.deepEqual(splitShortAnswer('㉠ 열섬 현상, ㉡ 도시 홍수'), ['㉠ 열섬 현상', '㉡ 도시 홍수']);
  assert.deepEqual(splitShortAnswer('(a) relative clause (b) passive'), ['(a) relative clause', '(b) passive']);
});

test('번호가 없으면 줄, 쉼표로 나눈다', () => {
  assert.deepEqual(splitShortAnswer('하안 단구'), ['하안 단구']);
  assert.deepEqual(splitShortAnswer('편서풍, 계절풍\n해류'), ['편서풍', '계절풍', '해류']);
});

test('긴 글은 칩으로 나누지 않는다', () => {
  assert.equal(splitShortAnswer('이 지역은 여름철 강수가 집중되어 하천 유량의 계절 변화가 크기 때문이다. 따라서 홍수 위험이 높다.'), null);
  assert.equal(splitShortAnswer(''), null);
});

const short = { 유형: '기입형', 정답개념: ['초안'], 개념검수: false };
const essay = { 유형: '서술형', 정답개념: ['초안'], 개념검수: false };
const a = (content, name = '김용현', date = '2026-12-01') => ({ content, name, date });

test('승인된 답이 없으면 초안 그대로', () => {
  assert.deepEqual(confirmedView(short, []), { concepts: ['초안'], verified: false, by: null, showList: false });
  assert.deepEqual(confirmedView({ ...short, 개념검수: true }, []), { concepts: ['초안'], verified: true, by: null, showList: false });
});

test('기입형은 가장 최근 승인 답을 정답 개념으로', () => {
  const v = confirmedView(short, [a('① 옛 답', '가', '2026-11-01'), a('① washback ② validity', '김용현', '2026-12-01')]);
  assert.deepEqual(v, { concepts: ['① washback', '② validity'], verified: true, by: '김용현', showList: false });
});

test('기입형이어도 답이 길면 초안 칩은 실선, 답은 목록으로', () => {
  const long = a('이 지역은 여름철 강수가 집중되어 하천 유량의 계절 변화가 크기 때문이다. 따라서 홍수 위험이 높다.');
  assert.deepEqual(confirmedView(short, [long]), { concepts: ['초안'], verified: true, by: null, showList: true });
});

test('서술형은 칩을 실선으로 하고 답은 목록으로', () => {
  assert.deepEqual(confirmedView(essay, [a('① washback')]), { concepts: ['초안'], verified: true, by: null, showList: true });
});

test('ㄱ, ㄴ 표시도 나눈다', () => {
  assert.deepEqual(splitShortAnswer('ㄱ: 양동\nㄴ: 비보풍수'), ['ㄱ: 양동', 'ㄴ: 비보풍수']);
  assert.deepEqual(splitShortAnswer('ㄱ. 양동 ㄴ. 비보풍수'), ['ㄱ. 양동', 'ㄴ. 비보풍수']);
});
