// © 2026 김용현
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { planLayout, pieceRule, findCuts } from '../src/ui/mockLayout.js';

const col = { w: 90, h: 250 };
const short = { w: 931, h: 931 };          // 한 단에서 높이 90
const slightlyTall = { w: 931, h: 2700 };  // 한 단에서 높이 261 (250의 1.04배)
const veryTall = { w: 931, h: 4500 };      // 한 단에서 높이 435
const full = { w: 1873, h: 1119 };         // 쪽 너비 문항, 높이 113

const P = (size, more = {}) => ({ ...size, wide: size.w > 1200, cont: false, ...more });

test('짧은 문항은 왼쪽 단, 오른쪽 단, 다음 쪽 순서로 쌓인다', () => {
  const plan = planLayout([P(short), P(short), P(short), P(short), P(short)], col, 5, 10);
  assert.deepEqual(plan.map(p => [p.page, p.col]), [[0, 0], [0, 0], [0, 1], [0, 1], [1, 0]]);
  assert.equal(plan[1].y, 95);
});

test('조금 긴 문항은 자르지 않고 단 높이에 맞춰 줄인다', () => {
  assert.equal(pieceRule(slightlyTall, col, 10).maxPiecePx, 0);
  const plan = planLayout([P(short), P(slightlyTall)], col, 5, 10);
  assert.deepEqual(plan.map(p => [p.page, p.col]), [[0, 0], [0, 1]]);
  assert.equal(plan[1].h, 250);
  assert.ok(plan[1].w < 90 && plan[1].x > 0);
});

test('많이 긴 문항은 단 높이만큼씩 잘라 다음 단으로 잇는다', () => {
  const rule = pieceRule(veryTall, col, 10);
  assert.equal(rule.wide, false);
  assert.equal(rule.maxPiecePx, Math.floor(250 * 931 / 90));
  const pieces = [P(short), P({ w: 931, h: 2580 }), P({ w: 931, h: 1920 }, { cont: true }), P(short)];
  const plan = planLayout(pieces, col, 5, 10);
  assert.deepEqual(plan.map(p => [p.page, p.col]), [[0, 0], [0, 1], [1, 0], [1, 1]]);
  assert.equal(plan[2].y, 0);
});

test('쪽 너비 문항은 두 단 너비를 쓰고 단 문항과 한 쪽에 섞이지 않는다', () => {
  const plan = planLayout([P(short), P(full), P(full), P(short)], col, 5, 10);
  assert.deepEqual(plan.map(p => [p.page, p.col]), [[0, 0], [1, 'wide'], [1, 'wide'], [2, 0]]);
  assert.equal(plan[1].w, 190);
  assert.ok(Math.abs(plan[2].y - (190 * 1119 / 1873 + 5)) < 1e-9);
});

test('맨 앞이 쪽 너비 문항이면 빈 쪽을 만들지 않는다', () => {
  const plan = planLayout([P(full), P(short)], col, 5, 10);
  assert.deepEqual(plan.map(p => p.page), [0, 1]);
});

test('출처 줄 높이(extra)만큼 자리를 더 잡는다', () => {
  const plan = planLayout([P(short, { extra: 5 }), P(short, { extra: 5 })], col, 5, 10);
  assert.equal(plan[1].y, 100);
});

test('자를 줄은 글자 없는 줄에서 고르고, 없으면 한계에서 자른다', () => {
  const blank = new Set([700, 1500]);
  assert.deepEqual(findCuts(2000, 1000, y => blank.has(y)), [0, 700, 1500, 2000]);
  assert.deepEqual(findCuts(2000, 1000, () => false), [0, 1000, 2000]);
  assert.deepEqual(findCuts(900, 1000, () => true), [0, 900]);
});
