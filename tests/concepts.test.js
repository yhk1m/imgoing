// © 2026 김용현
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { conceptsOf } from '../src/core/concepts.js';

test('배열은 그대로, 빈 값은 빈 배열', () => {
  assert.deepEqual(conceptsOf(['이류 안개', '복사 안개']), ['이류 안개', '복사 안개']);
  assert.deepEqual(conceptsOf(undefined), []);
  assert.deepEqual(conceptsOf(''), []);
});

test('쉼표 글은 잘라서 다듬는다', () => {
  assert.deepEqual(conceptsOf(' 경로 의존성 ,회복탄력성,, '), ['경로 의존성', '회복탄력성']);
});
