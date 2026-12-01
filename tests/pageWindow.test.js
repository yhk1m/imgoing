// © 2026 김용현
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { pageWindow } from '../src/core/pageWindow.js';

test('쪽이 7개 이하면 모두 보인다', () => {
  assert.deepEqual(pageWindow(1, 5), [1, 2, 3, 4, 5]);
  assert.deepEqual(pageWindow(4, 7), [1, 2, 3, 4, 5, 6, 7]);
});

test('앞쪽, 가운데, 뒤쪽 어디서든 자리는 7칸이다', () => {
  for (let p = 1; p <= 27; p++) assert.equal(pageWindow(p, 27).length, 7, `쪽 ${p}`);
});

test('앞쪽은 1~5 뒤에 생략과 끝 쪽', () => {
  assert.deepEqual(pageWindow(1, 27), [1, 2, 3, 4, 5, null, 27]);
  assert.deepEqual(pageWindow(4, 27), [1, 2, 3, 4, 5, null, 27]);
});

test('가운데는 앞뒤 한 쪽씩', () => {
  assert.deepEqual(pageWindow(5, 27), [1, null, 4, 5, 6, null, 27]);
  assert.deepEqual(pageWindow(14, 27), [1, null, 13, 14, 15, null, 27]);
});

test('뒤쪽은 첫 쪽, 생략, 끝 다섯 쪽', () => {
  assert.deepEqual(pageWindow(24, 27), [1, null, 23, 24, 25, 26, 27]);
  assert.deepEqual(pageWindow(27, 27), [1, null, 23, 24, 25, 26, 27]);
});
