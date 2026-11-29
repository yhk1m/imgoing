# 계획 3: 예시답안, 관리자 확인, 3개년 표시, 모의고사 손보기 Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** 예시답안 보기와 제보(이름 표시, 승인 뒤 게재), 코드에 비밀번호가 없는 관리자 확인, 방문자 수, 최근 3개년 답 개념 표시(표와 모의고사 만들기), 긴 문항의 PDF 배치를 넣는다.

**Architecture:** 복도로드 전용 구글 시트와 Apps Script 하나가 예시답안, 방문자 수, 관리자 비밀번호 확인을 맡는다. 사이트는 `src/core/api.js` 한 곳으로만 Apps Script와 말한다. 3개년 표시는 문항 목록과 기준 학년도를 받아 문항별 상태를 돌려주는 순수 함수(`RecencyManager.js`)가 계산하고, 표와 모의고사 만들기가 같이 쓴다.

**Tech Stack:** Google Apps Script(웹 앱), 바닐라 JS, jsPDF, `node --test`.

**설계 문서:** `docs/superpowers/specs/2026-11-29-bokdoroad-rebuild-design.md` 7, 8, 9절

**먼저 끝나 있어야 하는 것:** 계획 1(사이트), 계획 2(513문항과 정답개념 초안)

---

## 꼭 알고 시작할 것

- **사용자가 직접 해야 하는 일이 있다**: 구글 시트 만들기, Apps Script 붙여 넣고 배포하기, 관리자 비밀번호 정하기(Task 1). 이 단계에서는 멈추고 사용자에게 순서를 알려 준 뒤, 사용자가 웹 앱 주소를 알려 주면 이어 간다. Apps Script 코드는 아티팩트나 파일로 건네 붙여 넣기 쉽게 한다.
- 관리자 비밀번호는 코드, 커밋, 계획서, 대화 기록 어디에도 적지 않는다. 사용자가 Apps Script의 스크립트 속성과 `.admin-password.txt`(커밋 안 됨)에 직접 넣는다.
- 지금 복도로드 옛 코드에 적혀 있던 Apps Script 주소는 통사랑의 것이다. 쓰지 않는다.
- 예시답안과 이름은 이용자가 적은 글이다. 화면에 넣을 때는 반드시 `textContent`로 넣는다(`innerHTML` 금지).
- 화면 글 규칙: 가운데 점, 긴 대시, 이모지 금지. 「~해요」체. 아이콘은 `icons.js`의 선 SVG.
- `git add -A` 금지. 푸시와 배포는 사용자가 시킬 때만.
- 화면 확인은 `npm run dev`와 `?noview=1`.

## 파일 구성

| 파일 | 상태 | 하는 일 |
|---|---|---|
| `scripts/google-apps-script.js` | 새로 | Apps Script에 붙여 넣을 코드 (저장소에는 보관용) |
| `src/config.js` | 고침 | `API_URL` 채움 |
| `src/core/api.js` | 새로 | Apps Script 호출 한 곳 |
| `src/core/AdminAuth.js` | 새로 | 관리자 비밀번호 확인과 탭 동안 기억 |
| `src/core/AnswerStore.js` | 새로 | 승인된 예시답안 받아 문항 키로 묶기 |
| `src/core/RecencyManager.js` | 새로 | 3개년 상태 계산 (순수 함수) |
| `src/data/conceptAliases.js` | 새로 | 같은 개념의 다른 이름 짝 |
| `src/ui/AnswerPanel.js` | 새로 | 문제 창 아래 답안 목록과 제보 칸 |
| `src/ui/ImageModal.js` | 고침 | 정답 개념, 객관식 정답, 답안 패널 붙이기 |
| `src/ui/DataTable.js`, `FilterPanel.js`, `App.js` | 고침 | 3개년 꼬리표, 기준 학년도, 빼기 선택 |
| `src/ui/MockExamModal.js`, `MockExamPDF.js` | 고침 | 3개년 표시와 빼기, 긴 문항 배치 |
| `src/core/VisitorCounter.js` | 고침 | `api.js` 사용 |
| `src/styles/answer.css` | 새로 | 답안 패널 |
| `tests/RecencyManager.test.js`, `tests/AnswerStore.test.js` | 새로 | |

---

### Task 1: 구글 시트와 Apps Script (사용자와 함께)

**Files:**
- Create: `scripts/google-apps-script.js`
- Modify: `src/config.js`

- [ ] **Step 1: `scripts/google-apps-script.js` 쓰기**

```js
/**
 * 복도로드 Apps Script (예시답안, 방문자 수, 관리자 확인)
 *
 * 준비
 * 1. 구글 시트를 새로 만들고 탭 두 개를 만든다.
 *    - 「예시답안」: 첫 줄에 키, 이름, 내용, 날짜, 승인
 *    - 「방문자」: 첫 줄에 날짜, 수
 *    「예시답안」 탭의 E열(승인)은 2번째 줄부터 체크박스로 만든다(삽입 > 체크박스).
 * 2. 확장 프로그램 > Apps Script 에 이 파일 내용을 붙여 넣는다.
 * 3. 프로젝트 설정 > 스크립트 속성에 ADMIN_PASSWORD 를 더하고 관리자 비밀번호를 넣는다.
 * 4. 배포 > 새 배포 > 웹 앱. 실행: 나, 액세스: 모든 사용자. 나온 주소를 src/config.js 의 API_URL 에 넣는다.
 * 코드를 고치면 배포 관리 > 수정 > 새 버전으로 다시 배포해야 반영된다.
 */

const SHEET_ANSWERS = '예시답안';
const SHEET_VISITS = '방문자';
const MAX_NAME = 20;
const MAX_CONTENT = 2000;

function json(data) {
  return ContentService.createTextOutput(JSON.stringify(data)).setMimeType(ContentService.MimeType.JSON);
}

function isAdmin(password) {
  const saved = PropertiesService.getScriptProperties().getProperty('ADMIN_PASSWORD');
  return Boolean(saved) && String(password || '') === saved;
}

function today() {
  return Utilities.formatDate(new Date(), 'Asia/Seoul', 'yyyy-MM-dd');
}

function doGet(e) {
  const action = (e.parameter.action || '').toString();
  if (action === 'visit') return json(countVisit(e.parameter.peek === '1'));
  if (action === 'answers') return json({ ok: true, answers: approvedAnswers() });
  return json({ ok: false, error: 'unknown action' });
}

function doPost(e) {
  let body;
  try {
    body = JSON.parse(e.postData.contents);
  } catch (err) {
    return json({ ok: false, error: 'bad request' });
  }
  if (body.action === 'verify') return json({ ok: isAdmin(body.password) });
  if (body.action === 'submitAnswer') return json(addAnswer(body, false));
  if (body.action === 'adminAnswer') {
    if (!isAdmin(body.password)) return json({ ok: false, error: 'forbidden' });
    return json(addAnswer(body, true));
  }
  return json({ ok: false, error: 'unknown action' });
}

function approvedAnswers() {
  const sheet = SpreadsheetApp.getActive().getSheetByName(SHEET_ANSWERS);
  const rows = sheet.getDataRange().getValues().slice(1);
  return rows
    .filter(r => r[4] === true && r[0] && r[2])
    .map(r => ({
      key: String(r[0]),
      name: String(r[1] || '익명'),
      content: String(r[2]),
      date: r[3] instanceof Date ? Utilities.formatDate(r[3], 'Asia/Seoul', 'yyyy-MM-dd') : String(r[3])
    }));
}

function addAnswer(body, approved) {
  const key = String(body.key || '').trim();
  const name = String(body.name || '').trim().slice(0, MAX_NAME) || '익명';
  const content = String(body.content || '').trim();
  if (!/^\d{4}_(1차|2차|전공A|전공B)_\d{1,2}$/.test(key)) return { ok: false, error: 'bad key' };
  if (!content || content.length > MAX_CONTENT) return { ok: false, error: 'bad content' };

  const lock = LockService.getScriptLock();
  lock.waitLock(10000);
  try {
    const sheet = SpreadsheetApp.getActive().getSheetByName(SHEET_ANSWERS);
    // 수식으로 읽히지 않게 앞에 작은따옴표를 붙여 글자로 넣는다
    sheet.appendRow([key, "'" + name, "'" + content, today(), approved]);
    sheet.getRange(sheet.getLastRow(), 5).insertCheckboxes();
    if (approved) sheet.getRange(sheet.getLastRow(), 5).setValue(true);
  } finally {
    lock.releaseLock();
  }
  return { ok: true };
}

function countVisit(peekOnly) {
  const lock = LockService.getScriptLock();
  lock.waitLock(10000);
  try {
    const sheet = SpreadsheetApp.getActive().getSheetByName(SHEET_VISITS);
    const values = sheet.getDataRange().getValues().slice(1);
    const day = today();
    let rowIndex = -1;
    let total = 0;
    values.forEach((r, i) => {
      const d = r[0] instanceof Date ? Utilities.formatDate(r[0], 'Asia/Seoul', 'yyyy-MM-dd') : String(r[0]);
      total += Number(r[1]) || 0;
      if (d === day) rowIndex = i + 2;
    });
    let todayCount = rowIndex > 0 ? Number(sheet.getRange(rowIndex, 2).getValue()) || 0 : 0;
    if (!peekOnly) {
      todayCount += 1;
      total += 1;
      if (rowIndex > 0) sheet.getRange(rowIndex, 2).setValue(todayCount);
      else sheet.appendRow(["'" + day, 1]);
    }
    return { ok: true, today: todayCount, total: total };
  } finally {
    lock.releaseLock();
  }
}
```

- [ ] **Step 2: 사용자에게 순서 알리고 주소 받기**

여기서 멈추고 사용자에게 다음을 부탁한다(코드는 아티팩트로 건넨다).

1. 구글 시트 새로 만들기. 탭 이름 「예시답안」(첫 줄: 키, 이름, 내용, 날짜, 승인), 「방문자」(첫 줄: 날짜, 수).
2. 확장 프로그램 > Apps Script에 `scripts/google-apps-script.js` 내용 붙여 넣기.
3. 프로젝트 설정 > 스크립트 속성에 `ADMIN_PASSWORD`를 더하고 새 비밀번호 넣기. 4월에 코드에 적혔던 옛 비밀번호 두 개는 GitHub 기록에 남아 있으니 쓰지 않기.
4. 같은 비밀번호를 프로젝트 폴더의 `.admin-password.txt`에 적어 두기(잊지 않게. 이 파일은 커밋되지 않는다).
5. 배포 > 새 배포 > 웹 앱(실행: 나, 액세스: 모든 사용자) 하고 웹 앱 주소 알려 주기.

- [ ] **Step 3: 주소 넣고 동작 확인**

`src/config.js`의 `export const API_URL = '';`에 받은 주소를 넣는다.

```bash
API="받은 주소"
curl -sL "$API?action=visit&peek=1"
curl -sL "$API?action=answers"
curl -sL -X POST -H "Content-Type: text/plain" --data '{"action":"verify","password":"틀린값"}' "$API"
curl -sL -X POST -H "Content-Type: text/plain" --data '{"action":"submitAnswer","key":"2026_전공A_3","name":"시험","content":"시험 답안"}' "$API"
```

Expected: 차례로 `{"ok":true,"today":0,"total":0}`, `{"ok":true,"answers":[]}`, `{"ok":false}`, `{"ok":true}`. 시트 「예시답안」 탭에 줄이 하나 생기고 승인 칸이 빈 체크박스다. 확인 뒤 그 줄은 시트에서 지운다.

`.gitignore`에 `.admin-password.txt`가 있는지 확인한다: `git check-ignore .admin-password.txt` → 파일 이름이 나와야 한다.

- [ ] **Step 4: 커밋**

```bash
git add scripts/google-apps-script.js src/config.js
git commit -m "복도로드 전용 Apps Script(예시답안, 방문자 수, 관리자 확인)와 주소"
```

(웹 앱 주소는 사이트 코드에 들어가므로 공개된다. 비밀이 아니다. 비밀번호만 비밀이다.)

---

### Task 2: api.js, 방문자 수, 관리자 확인

**Files:**
- Create: `src/core/api.js`, `src/core/AdminAuth.js`
- Modify: `src/core/VisitorCounter.js`, `src/ui/App.js`

- [ ] **Step 1: `src/core/api.js` 쓰기**

```js
// Apps Script 와 말하는 곳은 여기 하나다. API_URL 이 비어 있으면 모든 호출이 실패로 끝난다(화면은 그대로 돈다).
import { API_URL } from '../config.js';

const TIMEOUT_MS = 10000;

async function request(url, options) {
  if (!API_URL) throw new Error('API_URL 이 비어 있어요');
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), TIMEOUT_MS);
  try {
    const res = await fetch(url, { ...options, signal: controller.signal });
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    return await res.json();
  } finally {
    clearTimeout(timer);
  }
}

export function apiGet(params) {
  return request(`${API_URL}?${new URLSearchParams(params)}`);
}

/** Apps Script 는 사전 요청(preflight)을 받지 못하므로 text/plain 으로 보낸다. */
export function apiPost(body) {
  return request(API_URL, {
    method: 'POST',
    headers: { 'Content-Type': 'text/plain;charset=utf-8' },
    body: JSON.stringify(body)
  });
}
```

- [ ] **Step 2: `src/core/VisitorCounter.js`를 api.js로**

```js
// 방문자 수. 못 받아도 화면에 영향이 없다.
import { apiGet } from './api.js';

export async function trackVisit() {
  // 화면 확인용으로 열 때는 세지 않고 보기만 한다 (?noview=1)
  const peek = new URLSearchParams(location.search).has('noview');
  try {
    const data = await apiGet(peek ? { action: 'visit', peek: '1' } : { action: 'visit' });
    const today = document.getElementById('vcToday');
    const total = document.getElementById('vcTotal');
    if (today && data.today != null) today.textContent = Number(data.today).toLocaleString();
    if (total && data.total != null) total.textContent = Number(data.total).toLocaleString();
  } catch {
    // 조용히 넘어간다
  }
}
```

- [ ] **Step 3: `src/core/AdminAuth.js` 쓰기**

```js
// 관리자 확인. 비밀번호는 코드에 없다. Apps Script 가 맞는지 알려 주고,
// 맞으면 이 탭이 열려 있는 동안만 기억한다(시트에 쓰는 요청마다 함께 보내야 해서).
import { apiPost } from './api.js';

const KEY = 'bokdoroad_admin_pw';

export function savedPassword() {
  try {
    return sessionStorage.getItem(KEY) || '';
  } catch {
    return '';
  }
}

export function isAdminSession() {
  return savedPassword() !== '';
}

/** 맞으면 true. 통신이 안 되면 오류를 던진다. */
export async function verifyAdmin(password) {
  const res = await apiPost({ action: 'verify', password });
  if (res.ok) sessionStorage.setItem(KEY, password);
  return Boolean(res.ok);
}

export function signOutAdmin() {
  sessionStorage.removeItem(KEY);
}
```

- [ ] **Step 4: `src/ui/App.js`의 관리자 확인 바꾸기**

import에 `import { isAdminSession, verifyAdmin } from '../core/AdminAuth.js';`를 더한다. `_checkAdminMode()`를 다음으로 바꾸고, `init()`의 첫 줄 `this._checkAdminMode();`를 `await this._checkAdminMode();`로 바꾼다.

```js
  async _checkAdminMode() {
    const params = new URLSearchParams(window.location.search);
    const asked = params.get('mode') === 'admin' || params.get('p') === 'admin';
    if (!asked) return;
    if (isAdminSession()) {
      this.adminMode = true;
      return;
    }
    const pw = prompt('관리자 비밀번호를 적어 주세요');
    if (pw === null) return;
    try {
      this.adminMode = await verifyAdmin(pw);
      if (!this.adminMode) alert('비밀번호가 맞지 않아요. 일반 화면으로 열게요.');
    } catch {
      alert('비밀번호를 확인하지 못했어요. 인터넷 연결을 확인하고 다시 열어 주세요.');
    }
  }
```

- [ ] **Step 5: 확인**

`npm run dev`로 열어:
- `?noview=1`: 꼬리말에 방문자 수가 숫자로 나오고, 새로 고쳐도 늘지 않는다.
- `?mode=admin`: 비밀번호 창이 뜬다. 틀린 값이면 안내가 나오고 일반 화면. 맞는 값(사용자가 직접 넣어 확인)이면 수정 단추가 보이고, 새로 고쳐도 다시 묻지 않는다. 탭을 닫았다 열면 다시 묻는다.

Run: `grep -rn "rs21\|212121" src scripts`
Expected: 출력 없음.

- [ ] **Step 6: 커밋**

```bash
git add src/core/api.js src/core/AdminAuth.js src/core/VisitorCounter.js src/ui/App.js
git commit -m "관리자 비밀번호를 Apps Script 에서 확인 (코드에 비밀번호 없음), 방문자 수 연결"
```

---

### Task 3: 예시답안 받기 (AnswerStore)

**Files:**
- Create: `src/core/AnswerStore.js`, `tests/AnswerStore.test.js`

- [ ] **Step 1: 실패하는 시험 쓰기**

`tests/AnswerStore.test.js`:

```js
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { AnswerStore } from '../src/core/AnswerStore.js';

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
```

- [ ] **Step 2: 실패 확인**

Run: `npm test`
Expected: FAIL, `AnswerStore.js`를 찾을 수 없다.

- [ ] **Step 3: 구현**

`src/core/AnswerStore.js`:

```js
// 승인된 예시답안을 한 번 받아 문항 키로 묶어 둔다. 문항 데이터와 따로 받으므로 실패해도 표는 그대로 뜬다.

export class AnswerStore {
  /** fetchAnswers: () => Promise<{ ok, answers:[{key,name,content,date}] }>. 시험에서는 가짜를 넣는다. */
  constructor(fetchAnswers) {
    this.fetchAnswers = fetchAnswers;
    this.status = 'idle'; // 'idle' | 'loading' | 'ready' | 'error'
    this.byKey = new Map();
    this._pending = null;
    this._listeners = new Set();
  }

  /** 상태가 바뀔 때 부른다. 등록을 푸는 함수를 돌려준다. */
  onChange(listener) {
    this._listeners.add(listener);
    return () => this._listeners.delete(listener);
  }

  _setStatus(status) {
    this.status = status;
    this._listeners.forEach(fn => fn(status));
  }

  load() {
    if (this._pending) return this._pending;
    this._setStatus('loading');
    this._pending = (async () => {
      try {
        const res = await this.fetchAnswers();
        if (!res || !res.ok) throw new Error('답안 받기 실패');
        const byKey = new Map();
        for (const a of res.answers) {
          if (!byKey.has(a.key)) byKey.set(a.key, []);
          byKey.get(a.key).push(a);
        }
        byKey.forEach(list => list.sort((x, y) => String(x.date).localeCompare(String(y.date))));
        this.byKey = byKey;
        this._setStatus('ready');
      } catch {
        this._setStatus('error');
      } finally {
        this._pending = null;
      }
    })();
    return this._pending;
  }

  answersFor(key) {
    return this.byKey.get(key) || [];
  }

  countFor(key) {
    return this.answersFor(key).length;
  }
}
```

- [ ] **Step 4: 통과 확인**

Run: `npm test`
Expected: PASS (앞 계획의 14개 + 4개).

- [ ] **Step 5: 커밋**

```bash
git add src/core/AnswerStore.js tests/AnswerStore.test.js
git commit -m "승인된 예시답안을 받아 문항 키로 묶는 AnswerStore"
```

---

### Task 4: 문제 창의 답안 패널

문제 창의 그림 아래에 정답 개념, 객관식 정답(가렸다가 보기), 예시답안 목록, 답안 제보 칸을 둔다.

**Files:**
- Create: `src/ui/AnswerPanel.js`, `src/styles/answer.css`
- Modify: `src/ui/ImageModal.js`, `src/ui/App.js`, `src/main.js`, `src/ui/DataTable.js`

- [ ] **Step 1: `src/ui/AnswerPanel.js` 쓰기**

이용자가 적은 글은 모두 `textContent`로 넣는다.

```js
// 문제 창 아래의 답안 패널: 정답 개념, 객관식 정답, 예시답안 목록, 답안 제보
import { questionKey } from '../core/questionKey.js';
import { conceptsOf } from '../core/concepts.js';
import { apiPost } from '../core/api.js';
import { savedPassword } from '../core/AdminAuth.js';
import { SITE } from '../config.js';

const MAX_NAME = 20;
const MAX_CONTENT = 2000;

function el(tag, className, text) {
  const node = document.createElement(tag);
  if (className) node.className = className;
  if (text !== undefined) node.textContent = text;
  return node;
}

/**
 * item: 문항, answerStore: AnswerStore, adminMode: 관리자 모드인가
 * 돌려주는 값: 패널 요소. 문제 창이 그림 아래에 붙인다.
 */
export function createAnswerPanel(item, answerStore, adminMode) {
  const key = questionKey(item);
  const panel = el('section', 'answer-panel');

  // 정답 개념
  const concepts = conceptsOf(item.정답개념);
  if (concepts.length > 0) {
    const row = el('div', 'answer-row');
    row.appendChild(el('span', 'answer-label', '정답 개념'));
    const chips = el('span', item.개념검수 ? 'answer-chips' : 'answer-chips concept-unverified');
    concepts.forEach(c => chips.appendChild(el('span', 'concept-chip', c)));
    row.appendChild(chips);
    if (!item.개념검수) row.appendChild(el('span', 'answer-note', '아직 검수하지 않았어요'));
    panel.appendChild(row);
  }

  // 객관식 정답: 가렸다가 눌러서 본다
  if (item.답) {
    const row = el('div', 'answer-row');
    row.appendChild(el('span', 'answer-label', '정답'));
    const btn = el('button', 'btn btn-ghost answer-reveal', '정답 보기');
    btn.type = 'button';
    btn.addEventListener('click', () => {
      btn.replaceWith(el('strong', 'answer-key num', String(item.답)));
    });
    row.appendChild(btn);
    panel.appendChild(row);
  }

  // 예시답안 목록
  const listTitle = el('h3', 'answer-title', '예시답안');
  panel.appendChild(listTitle);
  const list = el('div', 'answer-list');
  panel.appendChild(list);

  const renderList = () => {
    list.textContent = '';
    if (answerStore.status === 'loading' || answerStore.status === 'idle') {
      list.appendChild(el('p', 'answer-empty', '답안을 불러오고 있어요'));
      return;
    }
    if (answerStore.status === 'error') {
      const box = el('p', 'answer-empty', '답안을 불러오지 못했어요 ');
      const retry = el('button', 'btn btn-ghost', '다시 시도');
      retry.type = 'button';
      retry.addEventListener('click', () => answerStore.load());
      box.appendChild(retry);
      list.appendChild(box);
      return;
    }
    const answers = answerStore.answersFor(key);
    if (answers.length === 0) {
      list.appendChild(el('p', 'answer-empty', '아직 올라온 예시답안이 없어요. 첫 답안을 제보해 보세요.'));
      return;
    }
    answers.forEach(a => {
      const card = el('article', 'answer-card');
      const head = el('header', 'answer-card-head');
      head.appendChild(el('strong', 'answer-name', a.name || '익명'));
      head.appendChild(el('span', 'answer-date num', a.date || ''));
      card.appendChild(head);
      card.appendChild(el('p', 'answer-content', a.content));
      list.appendChild(card);
    });
  };
  renderList();
  const off = answerStore.onChange(renderList);
  panel._dispose = off; // 문제 창이 닫히거나 넘어갈 때 부른다

  panel.appendChild(createForm(key, adminMode, answerStore));
  return panel;
}

function createForm(key, adminMode, answerStore) {
  const wrap = el('div', 'answer-form-wrap');
  const openBtn = el('button', 'btn btn-ghost', adminMode ? '답안 쓰기' : '답안 제보');
  openBtn.type = 'button';
  wrap.appendChild(openBtn);

  const form = el('form', 'answer-form');
  form.hidden = true;

  const nameLabel = el('label', 'answer-field');
  nameLabel.appendChild(el('span', 'answer-field-label', '이름 (비우면 익명으로 실려요)'));
  const nameInput = document.createElement('input');
  nameInput.type = 'text';
  nameInput.maxLength = MAX_NAME;
  nameInput.autocomplete = 'nickname';
  if (adminMode) nameInput.value = SITE.maker.split(' ').pop();
  nameLabel.appendChild(nameInput);

  const contentLabel = el('label', 'answer-field');
  contentLabel.appendChild(el('span', 'answer-field-label', '답안'));
  const textarea = document.createElement('textarea');
  textarea.rows = 6;
  textarea.maxLength = MAX_CONTENT;
  textarea.required = true;
  contentLabel.appendChild(textarea);

  const notice = el('p', 'answer-notice', adminMode
    ? '바로 사이트에 실려요.'
    : '보내 주신 답안은 확인을 거친 뒤 이름과 함께 실려요.');
  const status = el('p', 'answer-status');
  status.setAttribute('role', 'status');
  const submit = el('button', 'btn btn-primary', adminMode ? '올리기' : '보내기');
  submit.type = 'submit';

  form.append(nameLabel, contentLabel, notice, submit, status);
  wrap.appendChild(form);

  openBtn.addEventListener('click', () => {
    form.hidden = !form.hidden;
    if (!form.hidden) textarea.focus();
  });

  form.addEventListener('submit', async e => {
    e.preventDefault();
    const content = textarea.value.trim();
    if (!content) {
      status.textContent = '답안을 적어 주세요.';
      return;
    }
    submit.disabled = true;
    status.textContent = '보내고 있어요';
    try {
      const body = adminMode
        ? { action: 'adminAnswer', password: savedPassword(), key, name: nameInput.value, content }
        : { action: 'submitAnswer', key, name: nameInput.value, content };
      const res = await apiPost(body);
      if (!res.ok) throw new Error(res.error || 'failed');
      textarea.value = '';
      status.textContent = adminMode ? '올렸어요.' : '보냈어요. 확인한 뒤 실을게요. 고맙습니다.';
      if (adminMode) answerStore.load();
    } catch {
      status.textContent = '보내지 못했어요. 인터넷 연결을 확인하고 다시 눌러 주세요. 적은 내용은 그대로 있어요.';
    } finally {
      submit.disabled = false;
    }
  });

  return wrap;
}
```

- [ ] **Step 2: `src/styles/answer.css` 쓰기**

`tokens.css`를 열어 실제 변수 이름을 확인하고 아래의 `--color-*`, `--space-*`, `--radius-*`, `--font-size-*`를 그 이름으로 맞춘다. 값을 직접 적지 않는다.

```css
.answer-panel {
  margin-top: var(--space-4);
  padding: var(--space-4);
  background: var(--color-surface);
  border-radius: var(--radius-md);
  text-align: left;
}
.answer-row {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: var(--space-2);
  margin-bottom: var(--space-3);
}
.answer-label {
  flex: none;
  min-width: 72px;
  color: var(--color-text-2);
  font-size: var(--font-size-sm);
}
.answer-note { color: var(--color-text-3); font-size: var(--font-size-sm); }
.answer-key { font-size: var(--font-size-lg); }
.answer-title { margin: var(--space-4) 0 var(--space-2); font-size: var(--font-size-md); }
.answer-empty { color: var(--color-text-3); }
.answer-card {
  padding: var(--space-3) 0;
  border-top: 1px solid var(--color-border);
}
.answer-card-head {
  display: flex;
  justify-content: space-between;
  gap: var(--space-2);
  margin-bottom: var(--space-1);
}
.answer-date { color: var(--color-text-3); font-size: var(--font-size-sm); }
.answer-content { margin: 0; white-space: pre-wrap; overflow-wrap: anywhere; line-height: 1.7; }
.answer-form-wrap { margin-top: var(--space-4); }
.answer-form { display: grid; gap: var(--space-3); margin-top: var(--space-3); }
.answer-field { display: grid; gap: var(--space-1); }
.answer-field-label { color: var(--color-text-2); font-size: var(--font-size-sm); }
.answer-field input, .answer-field textarea { width: 100%; font: inherit; }
.answer-notice, .answer-status { margin: 0; color: var(--color-text-2); font-size: var(--font-size-sm); }
```

`src/main.js`에 `import './styles/answer.css';`를 `modal.css` 다음 줄에 넣는다.

- [ ] **Step 3: `src/ui/ImageModal.js`에 패널 붙이기**

1. import 더하기: `import { createAnswerPanel } from './AnswerPanel.js';`
2. 모듈 변수 더하기와 설정 함수:

```js
let _answerStore = null;
let _adminMode = false;
let _panel = null;

/** App 이 한 번 부른다. */
export function setAnswerContext(answerStore, adminMode) {
  _answerStore = answerStore;
  _adminMode = adminMode;
}

function disposePanel() {
  if (_panel && _panel._dispose) _panel._dispose();
  _panel = null;
}
```

3. `_showCurrent` 맨 앞에 `disposePanel();`을 넣는다. 그림이 뜬 뒤 정보 줄을 붙이는 두 곳(`img.onload`와 `pngImg.onload`)에서 `body.appendChild(info)` 다음에 패널을 붙인다. 두 곳이 같은 일을 하므로 함수 하나로 묶는다.

```js
function appendInfoAndPanel(body, labelText, item) {
  const info = document.createElement('div');
  info.className = 'modal-info';
  info.textContent = labelText;
  body.appendChild(info);
  if (item && _answerStore) {
    _panel = createAnswerPanel(item, _answerStore, _adminMode);
    body.appendChild(_panel);
  }
}
```

`img.onload`는 `body.innerHTML = ''; body.appendChild(img); appendInfoAndPanel(body, label + counter, item);`이 되고 `pngImg.onload`도 같은 모양이 된다. `item`은 계획 1에서 넣은 `const item = _navList[_navIndex];`다.

4. `closeModal()` 맨 앞에 `disposePanel();`을 넣는다.

- [ ] **Step 4: `src/ui/App.js`에서 AnswerStore 만들기**

import 더하기:

```js
import { AnswerStore } from '../core/AnswerStore.js';
import { apiGet } from '../core/api.js';
import { setAnswerContext } from './ImageModal.js';
```

(`ImageModal.js`에서 가져오는 기존 import 줄에 `setAnswerContext`를 보태도 된다.)

생성자에 `this.answerStore = new AnswerStore(() => apiGet({ action: 'answers' }));`를 넣는다. `init()`에서 `this.bindEvents();` 다음에 다음 두 줄을 넣는다. 답안 받기는 기다리지 않는다.

```js
    setAnswerContext(this.answerStore, this.adminMode);
    this.answerStore.load().then(() => this.renderData());
```

`renderData()`의 `renderTableRows(...)` 호출에 다섯째 인자로 `this.answerStore`를 넘긴다.

- [ ] **Step 5: 표에 답안 개수 표시**

`src/ui/DataTable.js`의 `renderTableRows(data, currentSubject, devMode, editStore)`를 `renderTableRows(data, currentSubject, devMode, editStore, answerStore)`로 바꾼다. 줄을 만드는 곳에서 `import { questionKey } from '../core/questionKey.js';`를 더해(이미 `keyOf`를 가져오는 줄에 보탠다) 답안 수를 구하고, 「문제」 칸의 단추 뒤에 붙인다.

```js
    const answerCount = answerStore ? answerStore.countFor(questionKey(item)) : 0;
    const answerBadge = answerCount > 0
      ? `<span class="answer-count" title="예시답안 ${answerCount}개">답안 <span class="num">${answerCount}</span></span>`
      : '';
```

마지막 칸을 `<td><button class="btn-view" ...>...</button>${answerBadge}</td>`로 바꾼다. `src/styles/table.css` 끝에 더한다.

```css
.answer-count {
  display: inline-block;
  margin-left: 6px;
  color: var(--color-text-2);
  font-size: var(--font-size-sm);
  white-space: nowrap;
}
```

- [ ] **Step 6: 화면 확인**

`npm run dev`, `?noview=1`:
1. 문항을 열면 그림 아래에 정답 개념 칩과 「예시답안」 제목, 「아직 올라온 예시답안이 없어요」가 보인다.
2. 1차 객관식 문항에서는 「정답 보기」를 눌러야 정답 번호가 나온다.
3. 「답안 제보」를 눌러 이름과 답안을 적고 보내면 「보냈어요」가 나온다. 시트에 줄이 생기고 승인 칸은 비어 있다. 사이트에는 아직 안 보인다.
4. 시트에서 그 줄의 승인을 체크하고 사이트를 새로 고치면 문제 창에 이름, 날짜, 내용이 보이고, 표의 그 줄에 「답안 1」이 붙는다.
5. 답안 내용에 `<b>굵게</b><script>alert(1)</script>`를 넣어 보낸 뒤 승인해도 글자 그대로 보이고 아무 일도 일어나지 않는다. 확인 뒤 시트에서 지운다.
6. 개발자 도구에서 네트워크를 끊고 새로 고치면 표는 뜨고 문제 창에는 「답안을 불러오지 못했어요」와 「다시 시도」가 나온다.
7. `?mode=admin`으로 들어가 「답안 쓰기」로 올리면 바로 목록에 보인다.
8. 좌우 화살표로 문항을 넘기면 답안 패널도 그 문항 것으로 바뀐다.

- [ ] **Step 7: 커밋**

```bash
git add src/ui/AnswerPanel.js src/styles/answer.css src/ui/ImageModal.js src/ui/App.js src/ui/DataTable.js src/styles/table.css src/main.js
git commit -m "문제 창에 예시답안 목록과 답안 제보 (이름 표시, 승인 뒤 게재)"
```

---

### Task 5: 3개년 상태 계산 (RecencyManager)

**Files:**
- Create: `src/core/RecencyManager.js`, `src/data/conceptAliases.js`, `tests/RecencyManager.test.js`

규칙(설계 문서 8절): 기준 학년도 바로 앞 세 학년도가 「최근 3개년」이다. 그 문항들의 정답개념을 모은 것이 「최근 답 개념 모음」이다. 최근 3개년 문항은 `recent`, 그보다 옛 문항인데 정답개념 하나라도 모음에 있으면 `overlap`, 나머지는 `none`.

- [ ] **Step 1: 실패하는 시험 쓰기**

`tests/RecencyManager.test.js`:

```js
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
```

- [ ] **Step 2: 실패 확인**

Run: `npm test`
Expected: FAIL, `RecencyManager.js`를 찾을 수 없다.

- [ ] **Step 3: 구현**

`src/data/conceptAliases.js`:

```js
// 같은 개념의 다른 이름 짝. 한 줄이 한 개념이다. 정답 개념을 검수하면서 채운다.
// 예: ['회복탄력성', '리질리언스']
export const CONCEPT_ALIASES = [];
```

`src/core/RecencyManager.js`:

```js
// 3개년 기출 표시. 임용시험은 최근 3개년에 답으로 나온 개념을 다시 답으로 내지 않는다.
// 문항 목록과 기준 학년도를 받아 문항 키별 상태를 돌려주는 순수 함수다. 표와 모의고사 만들기가 같이 쓴다.
import { questionKey } from './questionKey.js';
import { conceptsOf } from './concepts.js';

/** 기준 학년도 기본값: 데이터의 가장 최근 학년도 + 1. 데이터가 없으면 null. */
export function defaultBaseYear(data) {
  const years = data.map(d => Number(d.학년도)).filter(Number.isFinite);
  return years.length ? Math.max(...years) + 1 : null;
}

export function recentYears(baseYear) {
  return [baseYear - 3, baseYear - 2, baseYear - 1];
}

/** 띄어쓰기, 괄호 안 글, 대소문자를 무시한 견주기용 글자 */
export function normalizeConcept(text) {
  return String(text).replace(/\(.*?\)/g, '').replace(/\s+/g, '').toLowerCase();
}

function aliasMap(aliases) {
  const map = new Map();
  for (const group of aliases) {
    const head = normalizeConcept(group[0]);
    group.forEach(name => map.set(normalizeConcept(name), head));
  }
  return map;
}

/**
 * 돌려주는 값: Map<문항 키, { state, overlaps, unverified }>
 *  state: 'recent'(최근 3개년 문항) | 'overlap'(옛 문항인데 답 개념이 최근 3개년에 답으로 나옴) | 'none'
 *  overlaps: [{ concept: 이 문항에 적힌 개념 글자, years: [그 개념이 답으로 나온 최근 학년도] }]
 *  unverified: 이 판정의 근거에 검수하지 않은 정답 개념이 끼어 있는가
 */
export function computeRecency(data, baseYear, aliases = []) {
  const result = new Map();
  if (!baseYear) return result;
  const years = new Set(recentYears(baseYear));
  const alias = aliasMap(aliases);
  const idOf = concept => {
    const n = normalizeConcept(concept);
    return alias.get(n) || n;
  };

  // 최근 답 개념 모음: 개념 id → { years:Set, unverified:boolean }
  const recentConcepts = new Map();
  for (const item of data) {
    const year = Number(item.학년도);
    if (!years.has(year)) continue;
    for (const concept of conceptsOf(item.정답개념)) {
      const id = idOf(concept);
      if (!recentConcepts.has(id)) recentConcepts.set(id, { years: new Set(), unverified: false });
      const entry = recentConcepts.get(id);
      entry.years.add(year);
      if (!item.개념검수) entry.unverified = true;
    }
  }

  for (const item of data) {
    const year = Number(item.학년도);
    const key = questionKey(item);
    if (years.has(year)) {
      result.set(key, { state: 'recent', overlaps: [], unverified: !item.개념검수 });
      continue;
    }
    if (year >= baseYear) {
      result.set(key, { state: 'none', overlaps: [], unverified: false });
      continue;
    }
    const overlaps = [];
    let unverified = false;
    for (const concept of conceptsOf(item.정답개념)) {
      const entry = recentConcepts.get(idOf(concept));
      if (!entry) continue;
      overlaps.push({ concept, years: [...entry.years].sort((a, b) => a - b) });
      if (entry.unverified || !item.개념검수) unverified = true;
    }
    result.set(key, { state: overlaps.length ? 'overlap' : 'none', overlaps, unverified });
  }
  return result;
}

/** 「최근 3개년 답 개념 빼기」를 켰을 때 목록에서 뺄 문항 키 */
export function keysToExclude(recency) {
  const keys = new Set();
  recency.forEach((value, key) => {
    if (value.state !== 'none') keys.add(key);
  });
  return keys;
}
```

- [ ] **Step 4: 통과 확인**

Run: `npm test`
Expected: PASS (7개 더해짐).

- [ ] **Step 5: 커밋**

```bash
git add src/core/RecencyManager.js src/data/conceptAliases.js tests/RecencyManager.test.js
git commit -m "3개년 기출 상태 계산 (최근 3개년, 답 개념 겹침)"
```

---

### Task 6: 표와 조건에 3개년 표시

**Files:**
- Modify: `src/ui/FilterPanel.js`, `src/ui/DataTable.js`, `src/ui/App.js`, `src/styles/table.css`, `src/styles/filter.css`

- [ ] **Step 1: 조건에 기준 학년도와 빼기 선택 넣기**

`src/ui/FilterPanel.js`의 `renderFilterPanel()`에서 「조건 지우기」 칸(`filter-group-action`) 바로 앞에 넣는다.

```html
        <div class="filter-group">
          <label for="recencyBaseYear">준비하는 시험</label>
          <select id="recencyBaseYear" aria-describedby="recencyHelp"></select>
        </div>
        <div class="filter-group filter-group-check">
          <label class="checkbox-item" for="recencyExclude">
            <input type="checkbox" id="recencyExclude">
            <span>최근 3개년 답 개념 빼기</span>
          </label>
          <span class="filter-help" id="recencyHelp"></span>
        </div>
```

같은 파일에 함수를 더한다.

```js
/** 준비하는 시험(기준 학년도) 선택지를 채운다. 데이터의 학년도 범위에서 고를 수 있다. */
export function populateBaseYear(defaultYear, minYear) {
  const sel = document.getElementById('recencyBaseYear');
  sel.textContent = '';
  for (let y = defaultYear; y >= minYear + 3; y--) sel.add(new Option(`${y}학년도`, String(y)));
  sel.value = String(defaultYear);
  updateRecencyHelp();
}

export function getBaseYear() {
  return Number(document.getElementById('recencyBaseYear').value) || null;
}

export function updateRecencyHelp() {
  const y = getBaseYear();
  const help = document.getElementById('recencyHelp');
  help.textContent = y ? `${y - 3}~${y - 1}학년도에 답으로 나온 개념은 답으로 다시 나오지 않아요.` : '';
}
```

`getFilterValues()`의 돌려주는 값에 `최근제외: document.getElementById('recencyExclude').checked`를 더한다. `resetFilterValues()`에 `document.getElementById('recencyExclude').checked = false;`를 더한다(기준 학년도는 지우지 않는다). `bindFilterEvents`의 인자에 `onBaseYearChange`를 더하고 다음을 넣는다.

```js
  document.getElementById('recencyExclude').addEventListener('change', onApply);
  document.getElementById('recencyBaseYear').addEventListener('change', () => {
    updateRecencyHelp();
    onBaseYearChange();
    onApply();
  });
```

`updateFilterCount()`에서 `recencyExclude`가 체크돼 있으면 개수에 1을 더한다.

`src/styles/filter.css`에 더한다(토큰 이름은 `tokens.css`에 맞춘다).

```css
.filter-group-check { align-self: end; }
.filter-help { display: block; margin-top: 2px; color: var(--color-text-3); font-size: var(--font-size-sm); }
```

체크박스 모양은 `controls.css`의 `.checkbox-item`을 그대로 쓴다(계획 1에서 정답률용 `.checkbox-item` 규칙을 `filter.css`에서 지웠어도 `controls.css`의 것은 남아 있다. 없으면 `controls.css`의 체크박스 부품 클래스 이름을 확인해 그 이름을 쓴다).

- [ ] **Step 2: App.js에서 계산하고 넘기기**

import 더하기:

```js
import { defaultBaseYear, computeRecency, keysToExclude } from '../core/RecencyManager.js';
import { CONCEPT_ALIASES } from '../data/conceptAliases.js';
```

`FilterPanel.js`에서 가져오는 줄에 `populateBaseYear, getBaseYear`를 보탠다. 생성자에 `this.recency = new Map();`을 넣는다. 메서드를 더한다.

```js
  _updateRecency() {
    this.recency = computeRecency(this.allData, getBaseYear(), CONCEPT_ALIASES);
  }
```

`loadSubject()`에서 `populateFilterOptions(...)` 다음에:

```js
      const years = this.allData.map(d => Number(d.학년도));
      populateBaseYear(defaultBaseYear(this.allData), Math.min(...years));
      this._updateRecency();
```

`bindFilterEvents({...})`에 `onBaseYearChange: () => this._updateRecency(),`를 더한다.

`applyFilters()`를 바꾼다.

```js
  applyFilters() {
    const filters = getFilterValues();
    if (filters.최근제외) filters.excludeKeys = keysToExclude(this.recency);
    this.filteredData = this.fm.applyFilters(this.allData, filters);
    this.pagination.reset(this.filteredData.length);
    this.renderData();
  }
```

`renderData()`의 `renderTableRows(...)` 호출에 여섯째 인자로 `this.recency`를 넘긴다.

- [ ] **Step 3: 표에 꼬리표 칸 넣기**

`src/ui/DataTable.js`:

1. `COLUMN_COUNT`를 13으로 바꾸고 주석의 칸 목록에 「3개년」을 「정답 개념」 다음에 더한다. 머리 줄의 `<th>정답 개념</th>` 다음에 `<th>3개년</th>`를 넣는다.
2. `renderTableRows`의 인자 끝에 `recency`를 더한다(`data, currentSubject, devMode, editStore, answerStore, recency`).
3. 줄을 만드는 곳에서 상태를 읽어 꼬리표와 칩 강조를 만든다. `questionKey(item)`는 Task 4에서 이미 구했다면 그 값을 쓴다.

```js
    const rec = (recency && recency.get(questionKey(item))) || { state: 'none', overlaps: [], unverified: false };
    const overlapOf = new Map(rec.overlaps.map(o => [o.concept, o.years]));
    const conceptChips = concepts.map(c => {
      const years = overlapOf.get(c);
      return years
        ? `<span class="concept-chip concept-recent" title="${escapeHtml(years.join(', '))}학년도에 답으로 나왔어요">${escapeHtml(c)}</span>`
        : `<span class="concept-chip">${escapeHtml(c)}</span>`;
    }).join('');
    const dim = rec.unverified ? ' recency-unverified' : '';
    const dimTitle = rec.unverified ? ' (정답 개념을 아직 검수하지 않았어요)' : '';
    let recencyBadge = '';
    if (rec.state === 'recent') {
      recencyBadge = `<span class="recency-badge recency-recent${dim}" title="이 문항의 답 개념은 이번 시험에 답으로 나오지 않아요${dimTitle}">최근 3개년</span>`;
    } else if (rec.state === 'overlap') {
      const detail = rec.overlaps.map(o => `${o.concept} (${o.years.join(', ')})`).join(', ');
      recencyBadge = `<span class="recency-badge recency-overlap${dim}" title="${escapeHtml(detail)}${dimTitle}">최근 답으로 나옴</span>`;
    }
```

기존의 `const conceptChips = ...` 줄은 위 것으로 바꾼다. 정답 개념 칸 다음에 `<td class="recency-cell">${recencyBadge}</td>`를 넣는다.

4. `src/styles/table.css` 끝에 더한다. 두 꼬리표는 색만이 아니라 글자와 테두리 모양으로도 구분된다.

```css
/* 3개년 표시 */
.recency-badge {
  display: inline-block;
  padding: 2px 8px;
  border-radius: var(--radius-sm);
  font-size: var(--font-size-sm);
  white-space: nowrap;
}
.recency-recent {
  background: var(--color-text);
  color: var(--color-bg);
}
.recency-overlap {
  border: 1px solid var(--color-text);
  color: var(--color-text);
}
.recency-unverified { opacity: 0.55; }
.concept-recent {
  text-decoration: line-through;
  color: var(--color-text-3);
}
```

- [ ] **Step 4: 문제 창에도 표시**

`src/ui/AnswerPanel.js`의 `createAnswerPanel(item, answerStore, adminMode)`에 넷째 인자 `rec`을 더한다. 정답 개념 줄 아래에, 상태가 `none`이 아니면 한 줄을 넣는다.

```js
  if (rec && rec.state !== 'none') {
    const text = rec.state === 'recent'
      ? '최근 3개년 문항이에요. 이 문항의 답 개념은 이번 시험에 답으로 나오지 않아요.'
      : `최근 답으로 나온 개념이 있어요: ${rec.overlaps.map(o => `${o.concept} (${o.years.join(', ')}학년도)`).join(', ')}`;
    panel.appendChild(el('p', 'answer-note', text));
  }
```

`ImageModal.js`에 `let _recencyOf = () => null;`과 `export function setRecencyLookup(fn) { _recencyOf = fn; }`를 더하고, `createAnswerPanel(item, _answerStore, _adminMode)`를 `createAnswerPanel(item, _answerStore, _adminMode, _recencyOf(item))`로 바꾼다. `App.js`의 `init()`에서 `setRecencyLookup(item => this.recency.get(questionKey(item)));`를 부른다(`questionKey`를 import에 보탠다).

- [ ] **Step 5: 화면 확인**

`npm run dev`, `?noview=1`:
1. 「준비하는 시험」이 `2027학년도`로 잡혀 있고(데이터가 2026까지일 때) 도움말에 `2024~2026학년도에...`가 나온다.
2. 2024~2026 문항 줄에 「최근 3개년」, 그보다 옛 문항 가운데 일부에 「최근 답으로 나옴」이 보이고, 겹친 개념 칩에 줄이 그어져 있다. 꼬리표에 마우스를 올리면 개념과 학년도가 나온다.
3. 지금은 정답 개념이 모두 미검수라 꼬리표가 흐리게 보인다.
4. 「최근 3개년 답 개념 빼기」를 켜면 두 꼬리표가 붙은 줄이 모두 사라지고 문항 수가 줄어든다. 「조건 지우기」를 누르면 돌아온다.
5. 「준비하는 시험」을 `2024학년도`로 바꾸면 2021~2023 문항이 「최근 3개년」이 된다.
6. 문항 수 확인: 콘솔에서 꼬리표별 줄 수를 세어 `computeRecency` 결과와 같은지 본다.

- [ ] **Step 6: 커밋**

```bash
git add src/ui/FilterPanel.js src/ui/DataTable.js src/ui/App.js src/ui/AnswerPanel.js src/ui/ImageModal.js src/styles/table.css src/styles/filter.css
git commit -m "표와 문제 창에 3개년 기출 표시, 최근 3개년 답 개념 빼기 조건"
```

---

### Task 7: 모의고사 만들기에 3개년 표시와 긴 문항 배치

**Files:**
- Modify: `src/ui/MockExamModal.js`, `src/ui/MockExamPDF.js`, `src/ui/App.js`, `src/styles/mockexam.css`

- [ ] **Step 1: 지금 코드 읽기**

`MockExamModal.js`와 `MockExamPDF.js`를 처음부터 끝까지 읽는다. 찾을 것:
- 문항 목록 표를 그리는 곳과 조건을 적용하는 함수(계획 1에서 유형, 과목, 세부과목 조건으로 바꾼 곳).
- 고른 문항을 담는 자료 구조(문항 키의 모음).
- `MockExamPDF.js`의 `generateQuestionPDF`: 그림을 두 단으로 쌓는 방식, 한 단의 너비와 높이를 정하는 값, 그림이 단에 안 들어갈 때 다음 단으로 넘기는 판단.

- [ ] **Step 2: 3개년 상태를 모의고사 창에 넘기기**

`openMockExam(currentSubject, dm)`을 `openMockExam(currentSubject, dm, recency)`로 바꾸고, `App.js`에서 `openMockExam(this.currentSubject, this.dm, this.recency)`로 부른다. 창 안에서는 `recency.get(questionKey(q))`로 상태를 읽는다. 기준 학년도는 본 화면의 「준비하는 시험」 값을 그대로 따른다(창 안에 따로 고르는 칸을 두지 않는다). 창 머리에 `2028학년도 시험 기준` 같은 글을 한 줄 보인다.

- [ ] **Step 3: 목록에 꼬리표, 조건에 빼기**

1. 문항 목록 표에 「3개년」 칸을 더하고 `DataTable.js`와 같은 꼬리표(`recency-badge recency-recent`, `recency-overlap`, 미검수면 `recency-unverified`)를 넣는다. 꼬리표를 만드는 코드가 두 곳에 생기지 않도록 `DataTable.js`의 꼬리표 만드는 부분을 `src/ui/recencyBadge.js`의 `recencyBadgeHtml(rec)` 함수로 빼서 두 곳에서 같이 쓴다.

```js
// src/ui/recencyBadge.js
function esc(str) {
  return String(str).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
}

/** 3개년 상태 꼬리표의 HTML. 상태가 none 이면 빈 글자. */
export function recencyBadgeHtml(rec) {
  if (!rec || rec.state === 'none') return '';
  const dim = rec.unverified ? ' recency-unverified' : '';
  const dimTitle = rec.unverified ? ' (정답 개념을 아직 검수하지 않았어요)' : '';
  if (rec.state === 'recent') {
    return `<span class="recency-badge recency-recent${dim}" title="이 문항의 답 개념은 이번 시험에 답으로 나오지 않아요${dimTitle}">최근 3개년</span>`;
  }
  const detail = rec.overlaps.map(o => `${o.concept} (${o.years.join(', ')})`).join(', ');
  return `<span class="recency-badge recency-overlap${dim}" title="${esc(detail)}${dimTitle}">최근 답으로 나옴</span>`;
}
```

`DataTable.js`의 `recencyBadge`를 만드는 `let recencyBadge = ''; if ... else if ...` 덩어리를 `const recencyBadge = recencyBadgeHtml(rec);`로 바꾼다.

2. 모의고사 창의 조건 줄에 체크박스 「최근 3개년 답 개념 빼기」를 더한다. 켜면 상태가 `recent`나 `overlap`인 문항이 목록에서 빠진다(`keysToExclude(recency)`). 이미 고른 문항은 빠지지 않고 고른 목록에 남는다.

3. 고른 문항 가운데 상태가 `none`이 아닌 것이 있으면 고른 목록 위에 한 줄로 알린다: `고른 문항 가운데 3문항은 답 개념이 최근 3개년에 나왔어요.` 숫자는 실제 개수. 0이면 이 줄을 숨긴다.

- [ ] **Step 4: 긴 문항을 한 단 쪽에 넣기**

임용 문항 그림은 너비 931px(한 단) 또는 1873px(쪽 너비 전체)이고, 높이가 한 단 높이를 넘는 것이 있다. `generateQuestionPDF`를 다음 규칙으로 고친다.

- 그림을 한 단 너비에 맞춰 줄였을 때의 높이가 한 단의 쓸 수 있는 높이를 넘거나, 그림 너비가 1200px를 넘으면(쪽 너비 문항) 그 문항은 「넓은 문항」이다.
- 넓은 문항은 새 쪽에서 시작하고 쪽 너비 전체(두 단 너비 + 단 사이 간격)에 맞춰 넣는다. 그래도 높이가 한 쪽을 넘으면 높이에 맞춰 줄이고 가운데에 둔다.
- 넓은 문항 다음 문항은 새 쪽의 왼쪽 단에서 다시 시작한다. 넓은 문항이 있는 쪽에는 단 사이 세로줄을 그리지 않는다.
- 나머지 문항은 지금처럼 두 단에 차례로 쌓는다.

판단을 그리기와 떼어 시험할 수 있게 순수 함수로 뺀다. `MockExamPDF.js`에 더하고 `tests/mockLayout.test.js`로 시험한다.

```js
/**
 * 문항 그림 크기 목록으로 쪽 배치를 정한다.
 * sizes: [{ w, h }] (px), col: { w, h } 한 단의 쓸 수 있는 크기(mm), gap: 문항 사이 간격(mm), gutter: 단 사이 간격(mm)
 * 돌려주는 값: [{ page, col: 0|1|'wide', x, y, w, h }] (mm, x 는 단의 왼쪽 끝에서 잰 값)
 */
export function planLayout(sizes, col, gap, gutter) {
  const WIDE_PX = 1200;
  const out = [];
  let page = 0;
  let column = 0;
  let y = 0;
  let pageUsed = false;
  const newPage = () => { page += 1; column = 0; y = 0; pageUsed = false; };

  sizes.forEach(size => {
    const hInCol = col.w * size.h / size.w;
    const wide = size.w > WIDE_PX || hInCol > col.h;
    if (wide) {
      if (pageUsed) newPage();
      const fullW = col.w * 2 + gutter;
      let w = fullW;
      let h = fullW * size.h / size.w;
      if (h > col.h) { h = col.h; w = h * size.w / size.h; }
      out.push({ page, col: 'wide', x: (fullW - w) / 2, y: 0, w, h });
      pageUsed = true;
      newPage();
      return;
    }
    if (y > 0 && y + hInCol > col.h) {
      if (column === 0) { column = 1; y = 0; } else { newPage(); }
    }
    out.push({ page, col: column, x: 0, y, w: col.w, h: hInCol });
    y += hInCol + gap;
    pageUsed = true;
  });
  return out;
}
```

`tests/mockLayout.test.js`:

```js
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { planLayout } from '../src/ui/MockExamPDF.js';

const col = { w: 90, h: 250 };
const short = { w: 931, h: 931 };     // 한 단에서 높이 90
const tall = { w: 931, h: 3300 };     // 한 단에서 높이 319 → 넓은 문항
const full = { w: 1873, h: 1119 };    // 쪽 너비 문항

test('짧은 문항은 왼쪽 단, 오른쪽 단, 다음 쪽 순서로 쌓인다', () => {
  const plan = planLayout([short, short, short, short, short], col, 5, 10);
  assert.deepEqual(plan.map(p => [p.page, p.col]), [[0, 0], [0, 0], [0, 1], [0, 1], [1, 0]]);
  assert.equal(plan[1].y, 95);
});

test('긴 문항은 새 쪽을 통째로 쓰고 다음 문항은 그다음 쪽에서 시작한다', () => {
  const plan = planLayout([short, tall, short], col, 5, 10);
  assert.deepEqual(plan.map(p => [p.page, p.col]), [[0, 0], [1, 'wide'], [2, 0]]);
  assert.ok(plan[1].h <= col.h);
});

test('쪽 너비 문항은 두 단 너비를 다 쓴다', () => {
  const plan = planLayout([full], col, 5, 10);
  assert.equal(plan[0].col, 'wide');
  assert.equal(plan[0].w, 190);
});

test('맨 앞이 긴 문항이면 빈 쪽을 만들지 않는다', () => {
  const plan = planLayout([tall, short], col, 5, 10);
  assert.deepEqual(plan.map(p => p.page), [0, 1]);
});
```

`MockExamPDF.js`가 `jspdf`를 import하므로 Node 시험에서 불러오면 실패할 수 있다. 그 경우 `planLayout`을 `src/ui/mockLayout.js`로 빼서 `MockExamPDF.js`가 가져다 쓰게 하고, 시험의 import 경로도 `../src/ui/mockLayout.js`로 바꾼다.

`generateQuestionPDF`는 먼저 모든 그림의 크기로 `planLayout`을 부르고, 돌려받은 자리대로 `doc.addImage`를 한다(쪽 번호가 바뀌면 `doc.addPage()`와 쪽 머리말 그리기). 단의 왼쪽 끝 x는 지금 코드의 값을 그대로 쓴다.

Run: `npm test`
Expected: PASS (4개 더해짐).

- [ ] **Step 5: 화면 확인**

`npm run dev`, `?noview=1`, 「모의고사 만들기」:
1. 목록에 「3개년」 칸과 꼬리표가 보이고 창 머리에 기준 학년도가 보인다.
2. 「최근 3개년 답 개념 빼기」를 켜면 꼬리표 붙은 문항이 목록에서 빠진다.
3. 꼬리표 붙은 문항 2개와 안 붙은 문항 1개를 고르면 알림 줄에 `2문항`이 나온다.
4. 2026 전공A 3번(짧음), 9번(긴 문항), 2015 전공B 논술형 1번(쪽 너비), 2012 1차 5번을 골라 PDF를 만든다. PDF를 열어 9번과 논술형이 한 쪽씩 통째로 쓰고 잘리지 않는지, 다른 문항은 두 단에 놓이는지, 문항 번호가 1, 2, 3, 4로 다시 매겨졌는지 본다.
5. 정답표 PDF에 객관식 문항만 정답이 있고 나머지는 빈칸이다.

- [ ] **Step 6: 커밋**

```bash
git add src/ui/MockExamModal.js src/ui/MockExamPDF.js src/ui/recencyBadge.js src/ui/DataTable.js src/ui/App.js src/styles/mockexam.css tests/mockLayout.test.js
git commit -m "모의고사 만들기에 3개년 표시와 빼기, 긴 문항은 한 쪽 통째로"
```

(`mockLayout.js`로 뺐으면 그 파일도 올린다.)

---

### Task 8: 마무리 점검

**Files:**
- Modify: 점검에서 나온 것만

- [ ] **Step 1: 시험 전체**

Run: `npm test && python -m pytest tests_py -q`
Expected: 모두 통과.

- [ ] **Step 2: 남은 흔적 찾기**

Run: `grep -rn "rs21\|212121\|tongsarang\|통사랑" src scripts/*.js index.html`
Expected: 출력 없음(`scripts/merge-edits.js` 주석 포함).

Run: `grep -rn "innerHTML" src/ui/AnswerPanel.js`
Expected: 출력 없음.

- [ ] **Step 3: 당토 디자인 점검**

`dangto-design` 스킬을 불러 그 스킬의 점검 절차로 새 화면(답안 패널, 3개년 꼬리표, 조건의 새 칸, 모의고사 창)을 본다. 휴대폰 너비(390px)에서 답안 제보 칸과 꼬리표가 넘치지 않는지 본다.

- [ ] **Step 4: 사용자에게 넘길 것 정리**

`docs/작업기록.md`에 적는다.
- 끝난 것과 문항 수.
- 사용자가 할 일: 정답 개념 검수(최근 4개년부터, `?mode=admin`에서 고치고 내보내기 → `npm run apply-edits`), `src/data/conceptAliases.js`에 같은 개념의 다른 이름 채우기, 카페에 오류 제보 게시판을 만든 뒤 `src/config.js`의 `REPORT_URL` 바꾸기, 프로그램 이름 정하기(정해지면 `src/config.js`의 `SITE`, `index.html`의 제목, `public/CNAME`, `public/favicon.svg`).
- 2027학년도 추가는 `docs/새시험_추가.md`.

- [ ] **Step 5: 병합과 배포는 사용자에게 묻기**

`rebuild` 가지를 `master`에 합치고 올리면 GitHub Actions가 bokdoroad.bgnl.kr에 배포한다. 합치기 전에 사용자에게 다음을 알리고 승인을 받는다.
- 4월의 업로드 창 작업은 `backup/upload-modal` 가지에 남아 있고 사이트에서는 빠진다.
- 그림 513장이 저장소에 들어간다.
- 정답 개념이 모두 미검수 상태로 공개된다(흐리게 표시됨).
- 로컬 `npm run build`는 한글 경로 때문에 죽을 수 있어 빌드 성공은 Actions에서 확인한다.

배포 뒤 `https://bokdoroad.bgnl.kr/?noview=1`을 열어 문항, 그림, 답안 패널, 방문자 수를 확인한다.

---

## 끝났을 때 확인

- `npm test`, `python -m pytest tests_py -q` 모두 통과.
- 코드와 커밋 어디에도 관리자 비밀번호가 없다.
- 문제 창에서 예시답안을 보고 제보할 수 있고, 시트에서 승인한 답안만 이름과 함께 보인다.
- 표와 모의고사 만들기에 같은 3개년 꼬리표가 붙고, 빼기 선택이 같은 결과를 낸다.
- 긴 문항과 쪽 너비 문항이 PDF에서 잘리지 않는다.
- 「오류 제보」는 네이버 카페로 가는 링크다.
