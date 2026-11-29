// © 2026 김용현
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { FilterManager } from '../src/core/FilterManager.js';
import { SAMPLE } from './fixtures.js';

const fm = new FilterManager();
const ids = list => list.map(q => q.순번);

test('조건이 없으면 전부', () => {
  assert.deepEqual(ids(fm.applyFilters(SAMPLE, {})), [1, 2, 3]);
});

test('학년도, 분류, 유형, 과목, 세부과목', () => {
  assert.deepEqual(ids(fm.applyFilters(SAMPLE, { 학년도: '2026' })), [1, 2]);
  assert.deepEqual(ids(fm.applyFilters(SAMPLE, { 분류: '1차' })), [3]);
  assert.deepEqual(ids(fm.applyFilters(SAMPLE, { 유형: '서술형' })), [2]);
  assert.deepEqual(ids(fm.applyFilters(SAMPLE, { 과목: '지리교육론' })), [2, 3]);
  assert.deepEqual(ids(fm.applyFilters(SAMPLE, { 과목: '지리교육론', 세부과목: '기후' })), []);
});

test('검색어는 발문, 문항내용, 작성방법, 정답개념을 함께 찾는다', () => {
  assert.deepEqual(ids(fm.applyFilters(SAMPLE, { 키워드: '안개' })), [1]);
  assert.deepEqual(ids(fm.applyFilters(SAMPLE, { 키워드: '밸친' })), [2]);
  assert.deepEqual(ids(fm.applyFilters(SAMPLE, { 키워드: '도해력' })), [2]);
  assert.deepEqual(ids(fm.applyFilters(SAMPLE, { 키워드: '자료 제공자' })), [3]);
});

test('숨길 키 모음(excludeKeys)에 든 문항은 빠진다', () => {
  const excludeKeys = new Set(['2026_전공A_3']);
  assert.deepEqual(ids(fm.applyFilters(SAMPLE, { excludeKeys })), [2, 3]);
});

test('배점 정렬은 숫자로', () => {
  fm.toggleSort('배점');
  assert.deepEqual(ids(fm.applySorting(SAMPLE)), [3, 1, 2]);
  fm.resetSort();
});
