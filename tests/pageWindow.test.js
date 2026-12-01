// © 2026 김용현
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { pageWindow } from '../src/core/pageWindow.js';

test('쪽이 5개 이하면 모두 보인다', () => {
  assert.deepEqual(pageWindow(1, 3), [1, 2, 3]);
  assert.deepEqual(pageWindow(4, 5), [1, 2, 3, 4, 5]);
});

test('어느 쪽에서든 5칸이고 생략이 없다', () => {
  for (let p = 1; p <= 27; p++) {
    const w = pageWindow(p, 27);
    assert.equal(w.length, 5, `쪽 ${p}`);
    assert.ok(w.includes(p) && !w.includes(null), `쪽 ${p}`);
  }
});

test('앞쪽은 1~5', () => {
  assert.deepEqual(pageWindow(1, 27), [1, 2, 3, 4, 5]);
  assert.deepEqual(pageWindow(3, 27), [1, 2, 3, 4, 5]);
});

test('가운데는 지금 쪽이 한가운데', () => {
  assert.deepEqual(pageWindow(4, 27), [2, 3, 4, 5, 6]);
  assert.deepEqual(pageWindow(14, 27), [12, 13, 14, 15, 16]);
});

test('뒤쪽은 마지막 5쪽', () => {
  assert.deepEqual(pageWindow(26, 27), [23, 24, 25, 26, 27]);
  assert.deepEqual(pageWindow(27, 27), [23, 24, 25, 26, 27]);
});
