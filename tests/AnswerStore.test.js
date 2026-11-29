// © 2026 김용현
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { AnswerStore, normalizeDate } from '../src/core/AnswerStore.js';

const rows = [
  { key: '2026_전공A_3', name: '김용현', content: '㉠ 이류 안개', date: '2026-12-03' },
  { key: '2026_전공A_3', name: '익명', content: '다른 답', date: '2026-12-01' },
  { key: '2026_전공A_9', name: '지리쌤', content: '㉠ 내재적', date: '2026-12-02' }
];

test('받기 전에는 상태가 idle 이고 답안이 없다', () => {
  const store = new AnswerStore(async () => ({ ok: true, answers: rows }));
  assert.equal(store.status, 'idle');
  assert.deepEqual(store.answersFor('2026_전공A_3'), []);
  assert.equal(store.countFor('2026_전공A_3'), 0);
});

test('받으면 문항 키로 묶이고 오래된 답안이 먼저 온다', async () => {
  const store = new AnswerStore(async () => ({ ok: true, answers: rows }));
  await store.load();
  assert.equal(store.status, 'ready');
  assert.deepEqual(store.answersFor('2026_전공A_3').map(a => a.name), ['익명', '김용현']);
  assert.equal(store.countFor('2026_전공A_9'), 1);
  assert.equal(store.countFor('없는키'), 0);
});

test('실패하면 상태가 error 이고 다시 받을 수 있다', async () => {
  let fail = true;
  const store = new AnswerStore(async () => {
    if (fail) throw new Error('끊김');
    return { ok: true, answers: rows };
  });
  await store.load();
  assert.equal(store.status, 'error');
  fail = false;
  await store.load();
  assert.equal(store.status, 'ready');
});

test('동시에 여러 번 불러도 요청은 한 번', async () => {
  let calls = 0;
  const store = new AnswerStore(async () => { calls++; return { ok: true, answers: rows }; });
  await Promise.all([store.load(), store.load(), store.load()]);
  assert.equal(calls, 1);
});

test('시트가 날짜로 바꾼 값도 yyyy-MM-dd 로 맞춘다', () => {
  assert.equal(normalizeDate('2026-12-03'), '2026-12-03');
  assert.equal(normalizeDate('Mon Nov 30 2026 00:00:00 GMT+0900 (한국 표준시)'), '2026-11-30');
  assert.equal(normalizeDate('2026-11-29T15:00:00.000Z'), '2026-11-30');
  assert.equal(normalizeDate(''), '');
});
