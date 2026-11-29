# 계획 1: 사이트 옮기기 (통사랑 코드 기반) Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** 복도로드(가칭)를 지금 통사랑 코드 위로 옮겨, 견본 문항 3개로 표, 조건, 문제 창, 모의고사 만들기가 통사랑과 같은 화면과 동작으로 도는 상태를 만든다.

**Architecture:** 통사랑(`../tongsarang`, 커밋 4071ba5b)의 `src`를 통째로 복사한 뒤, 임용에 없는 기능(성취기준 연결, 정답률, 난이도, GeoTester, 묶음 문항, 학년, 오류 제보 창)을 빼고 임용용 칸(유형, 작성방법, 과목, 세부과목, 정답개념, 일련)을 넣는다. 이름과 주소는 `src/config.js` 한 곳에 둔다.

**Tech Stack:** Vite 5, 바닐라 JS(ES 모듈), jsPDF, 당토 디자인 CSS(`tokens.css`, `controls.css`), 시험은 Node 내장 `node --test`.

**설계 문서:** `docs/superpowers/specs/2026-11-29-bokdoroad-rebuild-design.md` (먼저 읽을 것)

**이어지는 계획:** 계획 2(데이터 만들기), 계획 3(예시답안, 관리자 비밀번호, 3개년 표시, 모의고사 손보기, 새 시험 추가)

---

## 이 컴퓨터에서 꼭 지킬 것

- 프로젝트 경로에 한글(`C:\Users\김용현\...`)이 있다. Node의 `fs.cpSync`, `fs.rmSync` 재귀 호출과 로컬 `npm run build`는 죽을 수 있다. 폴더 복사와 삭제는 아래에 적힌 Bash `cp -r`, `rm -r` 명령으로 한다. 빌드 성공은 GitHub Actions에서 확인한다.
- 화면 확인은 `npm run dev`(Vite 개발 서버)로 한다.
- `git add -A`, `git add .`를 쓰지 않는다. 각 단계에 적힌 파일만 올린다.
- 파일을 새로 쓰면 전역 훅이 `// © 2026 김용현` 머리말을 자동으로 넣는다. 지우지 않는다.
- 화면에 보이는 글에 가운데 점, 긴 대시, 이모지를 쓰지 않는다. 아이콘은 `src/ui/icons.js`의 선 SVG만 쓴다. 말투는 통사랑처럼 「~해요」체.
- 커밋 메시지는 한국어로, 끝에 세션이 알려 주는 Co-Authored-By 줄을 붙인다.
- 푸시와 배포는 이 계획에 없다. 사용자가 시킬 때만 한다.

## 파일 구성 (이 계획이 끝났을 때)

| 파일 | 상태 | 하는 일 |
|---|---|---|
| `src/config.js` | 새로 | 이름, 한 줄 소개, 제보 주소, 과목 코드, 시험 코드 |
| `src/data/categories.js` | 새로 | 과목과 세부과목 목록 |
| `src/core/questionKey.js` | 다시 씀 | 문항 키, 그림 파일 이름, 문항 찾기 |
| `src/core/DataManager.js` | 다시 씀 | 데이터 받기, 조건 선택지, 통계 |
| `src/core/FilterManager.js` | 다시 씀 | 조건 적용, 정렬 |
| `src/core/EditStore.js` | 고침 | 저장 키 이름만 바꿈 |
| `src/core/concepts.js` | 새로 | 정답개념 값(배열 또는 쉼표 글)을 배열로 |
| `src/ui/App.js` | 고침 | 성취기준 연결, 제보 창, 학년 관련 제거 |
| `src/ui/DataTable.js` | 다시 씀 | 임용용 표 |
| `src/ui/FilterPanel.js` | 다시 씀 | 임용용 조건 |
| `src/ui/ImageModal.js` | 고침 | 일련 기준 그림 찾기 |
| `src/ui/Header.js`, `StatsBar.js`, `SubjectNav.js`, `DevToolbar.js` | 고침 | 이름, 카페 링크, 과목 하나일 때 숨김 |
| `src/ui/MockExamModal.js`, `MockExamPDF.js` | 고침 | 묶음, 성취기준, 난이도, 정답률 제거 |
| `src/ui/LinkerModal.js`, `src/ui/ReportModal.js`, `src/core/LinkerStore.js`, `src/core/ReportAPI.js`, `src/data/achievementStandards.js`, `src/styles/linker.css`, `src/styles/report.css` | 삭제 | |
| `scripts/merge-edits.js` | 고침 | 성취기준 매핑 부분 제거, 일련 키 |
| `tests/*.test.js` | 새로 | 순수 모듈 시험 |
| `public/data/지리.json` | 견본 3문항 | 계획 2에서 진짜 데이터로 바뀜 |

---

### Task 1: 4월 작업 보관

**Files:** 없음 (git만)

설계 문서와 계획서는 2026-11-29에 `rebuild` 가지에 이미 커밋되어 있다. 4월 작업 9개 파일은 커밋되지 않은 채 작업 폴더에 남아 있다.

- [ ] **Step 1: 지금 상태 확인**

Run: `git branch --show-current && git status --short`
Expected: 가지는 `rebuild`. `package.json`, `src/ui/UploadModal.js` 등 9개 파일이 ` M`, `public/fonts/에이투지체-*.woff2` 9개와 `에이투지체-woff2-v1.001/`이 `??`.

- [ ] **Step 2: 보관 가지에 4월 작업 커밋**

```bash
git switch master
git switch -c backup/upload-modal
git add package.json package-lock.json src/styles/main.css src/styles/table.css src/styles/upload.css src/ui/App.js src/ui/DataTable.js src/ui/FilterPanel.js src/ui/UploadModal.js
git commit -m "보관: 2026년 4월 업로드 창 3탭 작업 (master에서는 쓰지 않음)"
```

(`git switch`는 커밋되지 않은 수정을 그대로 들고 간다.)

- [ ] **Step 3: 작업 가지로 돌아오기**

```bash
git switch rebuild
git status --short
```

Expected: `??`만 남는다(에이투지체 파일들). 에이투지체 파일은 커밋하지 않고 그대로 둔다(지우지도 않는다. 사용자 파일이다).

---

### Task 2: 통사랑 소스 가져오기

**Files:**
- Delete: `src/` 전체
- Create: `src/` (통사랑에서 복사), `public/fonts/NanumGothic-*.ttf`, `public/fonts/PretendardVariable.woff2`, `public/404.html`
- Modify: `package.json`, `.gitignore`

- [ ] **Step 1: 옛 src 지우고 통사랑 src 복사**

```bash
rm -r src
cp -r ../tongsarang/src src
cp ../tongsarang/public/fonts/NanumGothic-Bold.ttf ../tongsarang/public/fonts/NanumGothic-Regular.ttf ../tongsarang/public/fonts/PretendardVariable.woff2 public/fonts/
cp ../tongsarang/public/404.html public/404.html
cp ../tongsarang/scripts/merge-edits.js scripts/merge-edits.js
ls src src/core src/ui src/styles
```

Expected: `src/core`에 `DataManager.js EditStore.js FilterManager.js LinkerStore.js ReportAPI.js VisitorCounter.js questionKey.js`, `src/ui`에 `icons.js` 포함 14개, `src/styles`에 `tokens.css controls.css` 포함 11개.

- [ ] **Step 2: 옛 스크립트 지우기**

```bash
rm scripts/crop_pages.py scripts/crop_questions.py scripts/organize_by_year.py scripts/crawl_kice.sh
```

`scripts/crawl_kice.py`는 남긴다.

- [ ] **Step 3: package.json 정리**

`package.json`을 다음으로 바꾼다.

```json
{
  "name": "bokdoroad",
  "version": "2.0.0",
  "description": "임용시험 지리 기출문제 검색",
  "type": "module",
  "scripts": {
    "dev": "vite",
    "build": "vite build",
    "preview": "vite preview",
    "test": "node --test tests/",
    "apply-edits": "node scripts/merge-edits.js"
  },
  "devDependencies": {
    "vite": "^5.4.0"
  },
  "dependencies": {
    "jspdf": "^4.1.0"
  }
}
```

Run: `npm install`
Expected: `tesseract.js`가 빠지고 오류 없이 끝난다. `package-lock.json`이 바뀐다.

- [ ] **Step 4: .gitignore에 줄 더하기**

`.gitignore` 끝에 덧붙인다.

```
# 관리자 비밀번호 메모 (절대 커밋하지 않음)
.admin-password.txt

# 데이터 만들기 중간 산출물
build/

# 쓰지 않는 글꼴 원본
에이투지체-woff2-v1.001/
public/fonts/에이투지체-*.woff2
```

- [ ] **Step 5: 커밋**

```bash
git add src scripts public/404.html public/fonts/NanumGothic-Bold.ttf public/fonts/NanumGothic-Regular.ttf public/fonts/PretendardVariable.woff2 package.json package-lock.json .gitignore
git commit -m "통사랑 소스(4071ba5b)를 가져와 바탕으로 삼음"
```

이 시점에는 화면이 깨져 있어도 된다(데이터 모양이 다름). 다음 작업들에서 맞춘다.

---

### Task 3: config.js와 categories.js

**Files:**
- Create: `src/config.js`, `src/data/categories.js`

- [ ] **Step 1: `src/config.js` 쓰기**

```js
// 이름, 주소처럼 나중에 바뀔 수 있는 값을 한곳에 모은다.
// 프로그램 이름을 바꿀 때는 이 파일, index.html 의 <title>, public/CNAME, public/favicon.svg 만 고친다.

export const SITE = {
  name: '복도로드',
  sub: '임용 지리 기출문제',
  maker: '양정고등학교 지리교사 김용현',
  email: 'bgnlkim@gmail.com'
};

/** 오류 제보 단추가 여는 주소. 카페에 오류 제보 게시판을 만들면 그 게시판 주소로 바꾼다. */
export const REPORT_URL = 'https://cafe.naver.com/panoramageoedu';

/** 예시답안, 방문자 수, 관리자 확인을 맡는 Apps Script 주소. 계획 3에서 채운다. 비어 있으면 그 기능은 조용히 꺼진다. */
export const API_URL = '';

/** 과목 → 그림 폴더 이름 (public/images/{폴더}) */
export const SUBJECT_DIR = { '지리': '지리' };

/** 분류 → 그림 파일 이름에 쓰는 시험 코드 */
export const EXAM_CODE = { '1차': 'p1', '2차': 'p2', '전공A': 'a', '전공B': 'b' };

/** 분류를 늘어놓는 순서 */
export const CATEGORY_ORDER = ['전공A', '전공B', '1차', '2차'];

/** 유형을 늘어놓는 순서 */
export const TYPE_ORDER = ['기입형', '서술형', '논술형', '객관식'];
```

- [ ] **Step 2: `src/data/categories.js` 쓰기**

```js
// 과목과 세부과목 목록 (2026-11-29 확정). 문항 하나에 과목 하나, 세부과목 하나.
export const CATEGORIES = [
  { 과목: '지리교육론', 세부과목: ['교육과정', '교수 학습', '평가', '지리교육 사조'] },
  { 과목: '자연지리', 세부과목: ['지형', '기후', '식생 토양'] },
  { 과목: '인문지리', 세부과목: ['도시', '경제', '인구', '문화 사회', '정치', '촌락'] },
  { 과목: '지역지리', 세부과목: ['한국지리', '세계지리'] },
  { 과목: '지도 GIS', 세부과목: ['지도학', 'GIS 원격탐사', '통계 계량'] }
];

export const SUBJECT_NAMES = CATEGORIES.map(c => c.과목);

export function subAreasOf(subjectName) {
  const found = CATEGORIES.find(c => c.과목 === subjectName);
  return found ? found.세부과목 : CATEGORIES.flatMap(c => c.세부과목);
}
```

- [ ] **Step 3: 커밋**

```bash
git add src/config.js src/data/categories.js
git commit -m "config.js(이름, 주소)와 과목 목록 추가"
```

---

### Task 4: questionKey.js와 concepts.js (시험 먼저)

**Files:**
- Create: `tests/questionKey.test.js`, `tests/concepts.test.js`, `src/core/concepts.js`
- Rewrite: `src/core/questionKey.js`

- [ ] **Step 1: 실패하는 시험 쓰기**

`tests/questionKey.test.js`:

```js
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { keyOf, questionKey, imageFileNameOf, findQuestion } from '../src/core/questionKey.js';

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
});

test('findQuestion 은 글자와 숫자를 가리지 않고 찾는다', () => {
  const data = [q, q2014];
  assert.equal(findQuestion(data, '2014', '전공A', '16'), q2014);
  assert.equal(findQuestion(data, 2026, '전공A', 9), q);
  assert.equal(findQuestion(data, '2026', '전공B', 9), undefined);
});
```

`tests/concepts.test.js`:

```js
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
```

- [ ] **Step 2: 실패 확인**

Run: `npm test`
Expected: FAIL. `keyOf('2026','전공A',9)`가 옛 구현이라 값이 다르고, `concepts.js`는 없다는 오류.

- [ ] **Step 3: 구현**

`src/core/questionKey.js` 전체를 다음으로 바꾼다.

```js
// 문항 식별 키와 그림 파일 이름 규칙을 한곳에 모은다.
// 키는 {학년도}_{분류}_{일련}. 일련은 시험지 안에서 읽는 순서로 매긴 번호다.
// 2014, 2015학년도는 인쇄된 번호가 유형마다 1부터 다시 시작해서 번호만으로는 구분되지 않는다.

import { EXAM_CODE } from '../config.js';

export function keyOf(year, category, seq) {
  return `${year}_${category}_${seq}`;
}

export function questionKey(item) {
  return keyOf(item.학년도, item.분류, item.일련);
}

/** 확장자를 뺀 그림 파일 이름 (예: 2026_a_09) */
export function imageFileName(year, category, seq) {
  const code = EXAM_CODE[category] || 'x';
  return `${year}_${code}_${String(seq).padStart(2, '0')}`;
}

export function imageFileNameOf(item) {
  return imageFileName(item.학년도, item.분류, item.일련);
}

/** 표와 문제 창에서 넘어온 (학년도, 분류, 일련)으로 원본 문항을 찾는다. */
export function findQuestion(data, year, category, seq) {
  return data.find(i =>
    String(i.학년도) === String(year) &&
    String(i.분류) === String(category) &&
    String(i.일련) === String(seq)
  );
}
```

`src/core/concepts.js`:

```js
/** 정답개념 값을 배열로 맞춘다. 데이터에서는 배열이고, 관리자 모드에서 고친 값은 쉼표로 이은 글이다. */
export function conceptsOf(value) {
  if (Array.isArray(value)) return value.map(v => String(v).trim()).filter(Boolean);
  if (!value) return [];
  return String(value).split(',').map(v => v.trim()).filter(Boolean);
}
```

- [ ] **Step 4: 통과 확인**

Run: `npm test`
Expected: PASS, 6개 시험.

- [ ] **Step 5: 커밋**

```bash
git add tests/questionKey.test.js tests/concepts.test.js src/core/questionKey.js src/core/concepts.js
git commit -m "문항 키를 학년도_분류_일련으로, 정답개념 다듬기 함수 추가"
```

---

### Task 5: DataManager와 FilterManager (시험 먼저)

**Files:**
- Create: `tests/FilterManager.test.js`, `tests/fixtures.js`
- Rewrite: `src/core/DataManager.js`, `src/core/FilterManager.js`

- [ ] **Step 1: 견본 데이터와 실패하는 시험 쓰기**

`tests/fixtures.js`:

```js
export const SAMPLE = [
  { 순번: 1, 학년도: '2026', 분류: '전공A', 번호: '3', 일련: 3, 유형: '기입형', 배점: '2',
    과목: '자연지리', 세부과목: '기후', 발문: '다음은 안개에 관한 설명이다.', 문항내용: '이류 안개 설명',
    작성방법: '', 답: '', 정답개념: ['이류 안개', '이슬점'], 개념검수: true },
  { 순번: 2, 학년도: '2026', 분류: '전공A', 번호: '9', 일련: 9, 유형: '서술형', 배점: '4',
    과목: '지리교육론', 세부과목: '교수 학습', 발문: '다음은 지리 수업 설계에 관한 자료이다.', 문항내용: '수업 일지',
    작성방법: '○ 밸친이 제시한 의사소통 능력을 쓸 것.', 답: '', 정답개념: ['도해력'], 개념검수: false },
  { 순번: 3, 학년도: '2012', 분류: '1차', 번호: '5', 일련: 5, 유형: '객관식', 배점: '1.5',
    과목: '지리교육론', 세부과목: '교수 학습', 발문: '야외조사 접근 방법', 문항내용: '① 자료 제공자',
    작성방법: '', 답: '3', 정답개념: ['야외조사'], 개념검수: false }
];
```

`tests/FilterManager.test.js`:

```js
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
```

- [ ] **Step 2: 실패 확인**

Run: `npm test`
Expected: FAIL (옛 `FilterManager`는 `DataManager`의 `isGeoTesterLoaded`를 가져오고 유형, 과목 조건이 없다).

- [ ] **Step 3: `src/core/FilterManager.js` 전체 바꾸기**

```js
// FilterManager: 조건 적용, 검색, 정렬
import { questionKey } from './questionKey.js';
import { conceptsOf } from './concepts.js';

export class FilterManager {
  constructor() {
    this.sortColumn = null;
    this.sortOrder = null; // 'asc' | 'desc' | null
  }

  /**
   * filters: { 학년도, 분류, 유형, 과목, 세부과목, 키워드, excludeKeys }
   * excludeKeys 는 목록에서 뺄 문항 키의 Set (3개년 표시에서 쓴다. 없으면 무시)
   */
  applyFilters(data, filters) {
    const kw = (filters.키워드 || '').toLowerCase().trim();
    return data.filter(item => {
      if (filters.학년도 && String(item.학년도) !== String(filters.학년도)) return false;
      if (filters.분류 && item.분류 !== filters.분류) return false;
      if (filters.유형 && item.유형 !== filters.유형) return false;
      if (filters.과목 && item.과목 !== filters.과목) return false;
      if (filters.세부과목 && item.세부과목 !== filters.세부과목) return false;
      if (filters.excludeKeys && filters.excludeKeys.has(questionKey(item))) return false;

      if (kw) {
        const hay = [item.발문, item.문항내용, item.작성방법, conceptsOf(item.정답개념).join(' ')]
          .filter(Boolean).join('\n').toLowerCase();
        if (!hay.includes(kw)) return false;
      }
      return true;
    });
  }

  toggleSort(column) {
    if (this.sortColumn === column) {
      if (this.sortOrder === 'asc') {
        this.sortOrder = 'desc';
      } else if (this.sortOrder === 'desc') {
        this.sortOrder = null;
        this.sortColumn = null;
      } else {
        this.sortOrder = 'asc';
      }
    } else {
      this.sortColumn = column;
      this.sortOrder = 'asc';
    }
  }

  resetSort() {
    this.sortColumn = null;
    this.sortOrder = null;
  }

  applySorting(data) {
    if (!this.sortColumn || !this.sortOrder) return data;
    const dir = this.sortOrder === 'asc' ? 1 : -1;
    return [...data].sort((a, b) => {
      const aRaw = a[this.sortColumn];
      const bRaw = b[this.sortColumn];
      const aNum = parseFloat(aRaw);
      const bNum = parseFloat(bRaw);
      if (!isNaN(aNum) || !isNaN(bNum)) {
        return dir * ((isNaN(aNum) ? -1 : aNum) - (isNaN(bNum) ? -1 : bNum));
      }
      return dir * String(aRaw ?? '').localeCompare(String(bRaw ?? ''), 'ko');
    });
  }
}
```

- [ ] **Step 4: `src/core/DataManager.js` 전체 바꾸기**

```js
// DataManager: JSON 데이터 받기와 조건 선택지
import { CATEGORY_ORDER, TYPE_ORDER } from '../config.js';
import { SUBJECT_NAMES, subAreasOf } from '../data/categories.js';

const SUBJECTS = [
  { id: '지리', label: '지리', group: '지리' }
];

function byOrder(order) {
  const rank = v => { const i = order.indexOf(v); return i === -1 ? order.length : i; };
  return (a, b) => rank(a) - rank(b) || String(a).localeCompare(String(b), 'ko');
}

export class DataManager {
  constructor() {
    this.cache = {};
    this.currentSubject = null;
  }

  getSubjects() {
    return SUBJECTS;
  }

  async loadSubject(subjectId) {
    if (this.cache[subjectId]) {
      this.currentSubject = subjectId;
      return this.cache[subjectId];
    }
    const url = `${import.meta.env.BASE_URL}data/${encodeURIComponent(subjectId)}.json`;
    const res = await fetch(url);
    if (!res.ok) throw new Error(`데이터 로드 실패: ${subjectId}`);
    const data = await res.json();
    this.cache[subjectId] = data;
    this.currentSubject = subjectId;
    return data;
  }

  getFilterOptions(data) {
    const uniq = field => [...new Set(data.map(d => d[field]).filter(Boolean))];
    return {
      학년도: uniq('학년도').sort((a, b) => b - a),
      분류: uniq('분류').sort(byOrder(CATEGORY_ORDER)),
      유형: uniq('유형').sort(byOrder(TYPE_ORDER)),
      과목: uniq('과목').sort(byOrder(SUBJECT_NAMES)),
      세부과목: uniq('세부과목').sort(byOrder(subAreasOf('')))
    };
  }

  /** 고른 과목에 딸린 세부과목만 (데이터에 실제로 있는 것) */
  getSubAreaOptions(data, subjectName) {
    const rows = subjectName ? data.filter(d => d.과목 === subjectName) : data;
    return [...new Set(rows.map(d => d.세부과목).filter(Boolean))].sort(byOrder(subAreasOf(subjectName)));
  }

  getStats(data) {
    return { 총문제수: data.length };
  }
}
```

- [ ] **Step 5: 통과 확인**

Run: `npm test`
Expected: PASS, 11개 시험.

- [ ] **Step 6: 커밋**

```bash
git add tests/fixtures.js tests/FilterManager.test.js src/core/FilterManager.js src/core/DataManager.js
git commit -m "조건과 선택지를 임용 문항 모양(유형, 과목, 세부과목)으로"
```

---

### Task 6: 견본 데이터와 견본 그림

화면을 확인할 수 있게 견본 3문항과 그림을 넣는다. 계획 2에서 진짜 데이터가 이 파일을 덮어쓴다.

**Files:**
- Modify: `public/data/지리.json`
- Create: `public/images/지리/2026_a_03.jpg`, `2026_a_09.jpg`, `2012_p1_05.jpg`
- Delete: `public/images/전공지리/` (빈 폴더)

- [ ] **Step 1: 견본 JSON 쓰기**

`public/data/지리.json`에 `tests/fixtures.js`의 `SAMPLE` 배열과 같은 내용을 JSON으로 적는다(키와 값 그대로, 3문항).

- [ ] **Step 2: 견본 그림 만들기**

```bash
mkdir -p public/images/지리 build
python - <<'EOF'
import fitz
def clip(pdf, page, rect, out):
    d = fitz.open(pdf)
    pix = d[page].get_pixmap(clip=fitz.Rect(*rect), dpi=200)
    pix.pil_save(out, format="JPEG", quality=80)
base = "kice_organized/2026/지리/2026_중등1차_지리_전공A.pdf"
clip(base, 1, (84, 132, 419, 500), "public/images/지리/2026_a_03.jpg")
clip(base, 4, (84, 132, 419, 1000), "public/images/지리/2026_a_09.jpg")
clip("kice_organized/2012/지리/2012학년도중등임용(1차)-지리.pdf", 1, (84, 620, 419, 1080), "public/images/지리/2012_p1_05.jpg")
print("ok")
EOF
rmdir public/images/전공지리
ls public/images/지리
```

Expected: `ok`와 그림 파일 3개. 견본이라 영역이 대충 맞으면 된다.

- [ ] **Step 3: 커밋**

```bash
git add public/data/지리.json public/images/지리
git commit -m "화면 확인용 견본 문항 3개"
```

---

### Task 7: 쓰지 않는 모듈 지우기와 App.js 정리

**Files:**
- Delete: `src/ui/LinkerModal.js`, `src/ui/ReportModal.js`, `src/core/LinkerStore.js`, `src/core/ReportAPI.js`, `src/data/achievementStandards.js`, `src/styles/linker.css`, `src/styles/report.css`
- Modify: `src/main.js`, `src/ui/App.js`, `src/ui/DevToolbar.js`, `src/core/EditStore.js`, `src/core/VisitorCounter.js`

- [ ] **Step 1: 파일 지우기**

```bash
rm src/ui/LinkerModal.js src/ui/ReportModal.js src/core/LinkerStore.js src/core/ReportAPI.js src/data/achievementStandards.js src/styles/linker.css src/styles/report.css
```

- [ ] **Step 2: `src/main.js`에서 CSS 두 줄 빼기**

`import './styles/linker.css';`와 `import './styles/report.css';` 두 줄을 지운다.

- [ ] **Step 3: `src/ui/App.js` 고치기**

다음을 차례로 한다. 끝난 뒤 파일에 `linker`, `Linker`, `Report`, `GEOTESTER`, `GRADED`, `grade`, `SubChapter`, `rs21`이라는 글자가 하나도 없어야 한다.

1. import 줄을 다음으로 바꾼다(파일 맨 위 `escapeHtmlForTextarea` 함수 전까지).

```js
import { renderHeader, renderFooter } from './Header.js';
import { renderSubjectNav, renderSubjectMenuButton, renderSubjectSheet, bindSubjectNav, setActiveSubject } from './SubjectNav.js';
import { renderFilterPanel, populateFilterOptions, bindFilterEvents, getFilterValues, resetFilterValues, updateSubAreaOptions } from './FilterPanel.js';
import { renderStatsBar, updateStats, updateResultCount } from './StatsBar.js';
import { renderTableShell, renderTableRows, showLoading, bindTableEvents, updateSortIndicators, COLUMN_COUNT } from './DataTable.js';
import { renderModal, bindModalEvents, showImage, setNavList } from './ImageModal.js';
import { renderMockExamModal, bindMockExamEvents, openMockExam } from './MockExamModal.js';
import { Pagination } from './Pagination.js';
import { DataManager } from '../core/DataManager.js';
import { FilterManager } from '../core/FilterManager.js';
import { findQuestion, keyOf } from '../core/questionKey.js';
import { EditStore } from '../core/EditStore.js';
import { renderDevToolbar, bindDevToolbarEvents, updateDevEditCount } from './DevToolbar.js';
import { trackVisit } from '../core/VisitorCounter.js';
```

2. 생성자에서 `this.linkerStore = new LinkerStore();` 줄을 지우고 `this.currentSubject = '통합사회';`를 `this.currentSubject = '지리';`로 바꾼다.

3. `init()`에서 `await this.linkerStore.loadDefaults();` 줄을 지운다.

4. `_checkAdminMode()` 전체를 다음으로 바꾼다. 비밀번호를 코드에 적지 않는다. 계획 3에서 Apps Script 확인으로 바뀌기 전까지는 내 컴퓨터의 개발 서버에서만 관리자 모드가 열린다.

```js
  _checkAdminMode() {
    const params = new URLSearchParams(window.location.search);
    const asked = params.get('mode') === 'admin' || params.get('p') === 'admin';
    const local = ['localhost', '127.0.0.1'].includes(window.location.hostname);
    this.adminMode = asked && local;
  }
```

5. `render()`에서 `${renderLinkerModal()}`와 `${renderReportModal()}` 두 줄을 지운다.

6. `bindEvents()`를 다음으로 바꾼다.

```js
  bindEvents() {
    bindSubjectNav(subject => this.switchSubject(subject));

    bindFilterEvents({
      onApply: () => this.applyFilters(),
      onReset: () => this.resetFilters(),
      onSubjectChange: () => {
        const subjectName = document.getElementById('filterSubject').value;
        updateSubAreaOptions(this.dm.getSubAreaOptions(this.allData, subjectName));
      }
    });

    this.bindTableDelegation();
    bindModalEvents();
    bindMockExamEvents();

    document.getElementById('btnMockExam').addEventListener('click', () => {
      openMockExam(this.currentSubject, this.dm);
    });

    if (this.adminMode) {
      bindDevToolbarEvents(this.editStore, () => {
        this.applyFilters();
        updateDevEditCount(this.editStore, this.currentSubject);
      }, () => this.currentSubject);
    }
  }
```

7. `bindTableDelegation()`을 다음으로 바꾼다.

```js
  bindTableDelegation() {
    bindTableEvents({
      onSort: col => this.handleSort(col),
      onViewQuestion: ref => {
        const sorted = this.fm.applySorting(this.filteredData);
        setNavList(this.currentSubject, sorted);
        showImage(this.currentSubject, ref.year, ref.cat, ref.seq);
      },
      onEditField: this.adminMode ? (ref, field) => this._handleEditField(ref, field) : null,
      onResetField: this.adminMode ? (ref, field) => this._handleResetField(ref, field) : null
    });
  }
```

8. `_handleEditField`와 `_handleResetField`에서 `findQuestion(this.allData, ref.year, ref.cat, ref.num, ref.grade)`를 `findQuestion(this.allData, ref.year, ref.cat, ref.seq)`로, `keyOf(ref.year, ref.cat, ref.num, ref.grade)`를 `keyOf(ref.year, ref.cat, ref.seq)`로 바꾼다. `const isShortField = field === '배점' || field === '답';`을 다음으로 바꾼다.

```js
    const isShortField = ['배점', '답', '과목', '세부과목', '유형', '정답개념'].includes(field);
```

`updateDevEditCount(this.editStore, this.linkerStore, this.currentSubject)`는 모두 `updateDevEditCount(this.editStore, this.currentSubject)`로 바꾼다. `_handleEditField`에서 `currentValue`를 구한 바로 다음 줄에 배열 값을 글로 바꾸는 줄을 넣는다.

```js
    const shownValue = Array.isArray(currentValue) ? currentValue.join(', ') : currentValue;
```

그리고 그 아래 `value="${escapeHtmlForTextarea(String(currentValue))}"`와 `${escapeHtmlForTextarea(currentValue)}`의 `currentValue`를 `shownValue`로 바꾼다.

9. `switchSubject()`를 다음으로 바꾼다.

```js
  async switchSubject(subject) {
    this.currentSubject = subject;
    this.fm.resetSort();
    const subj = this.dm.getSubjects().find(s => s.id === subject);
    setActiveSubject(subject, subj?.label);
    document.getElementById('tableShellContainer').innerHTML = renderTableShell();
    this.bindTableDelegation();
    resetFilterValues();
    await this.loadSubject(subject);
  }
```

10. `loadSubject()`를 다음으로 바꾼다.

```js
  async loadSubject(subject) {
    showLoading();
    try {
      this.allData = await this.dm.loadSubject(subject);
      this.filteredData = this.allData;
      populateFilterOptions(this.dm.getFilterOptions(this.allData));
      updateStats(this.dm.getStats(this.allData));
      this.pagination.reset(this.filteredData.length);
      this.renderData();
    } catch (err) {
      document.getElementById('tableBody').innerHTML =
        `<tr><td colspan="${COLUMN_COUNT}" class="no-data"><strong>문항을 불러오지 못했어요</strong><span>인터넷 연결을 확인하고 새로 고침해 주세요.</span></td></tr>`;
    }
  }
```

11. `applyFilters()`, `resetFilters()`를 다음으로 바꾸고 `onLinkerClose()` 함수는 통째로 지운다.

```js
  applyFilters() {
    const filters = getFilterValues();
    this.filteredData = this.fm.applyFilters(this.allData, filters);
    this.pagination.reset(this.filteredData.length);
    this.renderData();
  }

  resetFilters() {
    resetFilterValues();
    this.fm.resetSort();
    updateSortIndicators(null, null);
    updateSubAreaOptions(this.dm.getSubAreaOptions(this.allData, ''));
    this.filteredData = this.allData;
    this.pagination.reset(this.filteredData.length);
    this.renderData();
  }
```

12. `render()` 안의 `renderTableShell(this.currentSubject)`를 `renderTableShell()`로, `renderData()` 안의 `renderTableRows(pageData, this.currentSubject, this.linkerStore, this.adminMode, this.editStore)`를 `renderTableRows(pageData, this.currentSubject, this.adminMode, this.editStore)`로 바꾼다.

- [ ] **Step 4: `src/ui/DevToolbar.js` 고치기**

`linkerStore`를 받는 자리를 모두 없앤다.

- `updateDevEditCount(editStore, linkerStore, currentSubject)` → `updateDevEditCount(editStore, currentSubject)`. 함수 안에서 매핑 개수를 세는 부분을 지우고 글 고친 개수만 보인다.
- `bindDevToolbarEvents(editStore, linkerStore, onImport, getCurrentSubject)` → `bindDevToolbarEvents(editStore, onImport, getCurrentSubject)`.
- 내보내기에서 `mappings: JSON.parse(linkerStore.exportJSON())` 줄을 지운다. 가져오기에서 `data.mappings`를 다루는 `if` 블록을 지운다.
- 내려받는 파일 이름에 `tongsarang`이 있으면 `bokdoroad`로 바꾼다.

Run: `grep -n "linker\|mapping\|tongsarang" src/ui/DevToolbar.js`
Expected: 출력 없음.

- [ ] **Step 5: `src/core/EditStore.js` 저장 키 바꾸기**

`const STORAGE_KEY = 'tongsarang_field_edits';`를 `const STORAGE_KEY = 'bokdoroad_field_edits';`로 바꾼다.

- [ ] **Step 6: `src/core/VisitorCounter.js` 주소를 config로**

파일 전체를 다음으로 바꾼다. 통사랑의 방문자 수 주소를 그대로 쓰면 통사랑 숫자가 올라가므로 반드시 바꾼다.

```js
// 방문자 수. API_URL 이 비어 있으면 세지 않는다.
import { API_URL } from '../config.js';

export async function trackVisit() {
  if (!API_URL) return;
  // 화면 확인용으로 열 때는 세지 않는다 (?noview=1)
  if (new URLSearchParams(location.search).has('noview')) return;
  try {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 8000);
    const res = await fetch(`${API_URL}?action=visit`, { signal: controller.signal });
    clearTimeout(timer);
    const data = await res.json();
    const today = document.getElementById('vcToday');
    const total = document.getElementById('vcTotal');
    if (today && data.today != null) today.textContent = Number(data.today).toLocaleString();
    if (total && data.total != null) total.textContent = Number(data.total).toLocaleString();
  } catch {
    // 방문자 수는 못 받아도 화면에 영향이 없다
  }
}
```

- [ ] **Step 7: 커밋**

```bash
git add -u src
git commit -m "성취기준 연결과 오류 제보 창을 빼고 App.js 를 임용용으로 정리"
```

(`git add -u src`는 이미 추적 중인 `src` 안 파일의 변경과 삭제만 올린다. 다른 사람이 만든 새 파일은 올라가지 않는다.)

---

### Task 8: FilterPanel.js

**Files:**
- Rewrite: `src/ui/FilterPanel.js`

- [ ] **Step 1: 파일 전체를 다음으로 바꾸기**

```js
import { icon } from './icons.js';

const SELECT_IDS = ['filterYear', 'filterCategory', 'filterType', 'filterSubject', 'filterSubArea'];

export function renderFilterPanel() {
  return `
    <section class="filter-section" aria-label="문항 찾기">
      <div class="filter-top">
        <div class="filter-search">
          <span class="filter-search-icon">${icon.search(18)}</span>
          <input type="search" id="searchKeyword" placeholder="발문, 내용, 작성 방법, 정답 개념으로 찾기" aria-label="키워드로 찾기">
        </div>
        <button type="button" class="filter-toggle" id="filterToggle" aria-expanded="true" aria-controls="filterGrid">
          ${icon.filter(18)}<span>조건</span><span class="filter-count num" id="filterCount" hidden></span>
          <span class="filter-toggle-arrow">${icon.chevronDown(18)}</span>
        </button>
      </div>
      <div class="filter-grid" id="filterGrid">
        <div class="filter-group">
          <label for="filterYear">학년도</label>
          <select id="filterYear"><option value="">전체</option></select>
        </div>
        <div class="filter-group">
          <label for="filterCategory">분류</label>
          <select id="filterCategory"><option value="">전체</option></select>
        </div>
        <div class="filter-group">
          <label for="filterType">유형</label>
          <select id="filterType"><option value="">전체</option></select>
        </div>
        <div class="filter-group">
          <label for="filterSubject">과목</label>
          <select id="filterSubject"><option value="">전체</option></select>
        </div>
        <div class="filter-group">
          <label for="filterSubArea">세부과목</label>
          <select id="filterSubArea"><option value="">전체</option></select>
        </div>
        <div class="filter-group filter-group-action">
          <button type="button" class="btn btn-ghost" id="btnResetFilter">${icon.reset()}조건 지우기</button>
        </div>
      </div>
    </section>
  `;
}

export function populateFilterOptions(options) {
  fillSelect('filterYear', options.학년도);
  fillSelect('filterCategory', options.분류);
  fillSelect('filterType', options.유형);
  fillSelect('filterSubject', options.과목);
  fillSelect('filterSubArea', options.세부과목);
}

function fillSelect(id, values) {
  const sel = document.getElementById(id);
  while (sel.options.length > 1) sel.remove(1);
  values.forEach(v => sel.add(new Option(v, v)));
}

/** 과목을 바꾸면 세부과목 선택지를 그 과목 것으로 좁히고 선택을 푼다 */
export function updateSubAreaOptions(values) {
  fillSelect('filterSubArea', values);
  document.getElementById('filterSubArea').value = '';
}

export function getFilterValues() {
  return {
    학년도: document.getElementById('filterYear').value,
    분류: document.getElementById('filterCategory').value,
    유형: document.getElementById('filterType').value,
    과목: document.getElementById('filterSubject').value,
    세부과목: document.getElementById('filterSubArea').value,
    키워드: document.getElementById('searchKeyword').value
  };
}

export function resetFilterValues() {
  SELECT_IDS.forEach(id => { document.getElementById(id).value = ''; });
  document.getElementById('searchKeyword').value = '';
  updateFilterCount();
}

export function bindFilterEvents({ onApply: apply, onReset: reset, onSubjectChange }) {
  const onApply = () => { apply(); updateFilterCount(); };
  const onReset = () => { reset(); updateFilterCount(); };

  // 조건 접기: 휴대폰에서는 처음에 접어 둔다
  const toggle = document.getElementById('filterToggle');
  const setFiltersOpen = open => {
    document.getElementById('filterGrid').hidden = !open;
    toggle.setAttribute('aria-expanded', String(open));
    toggle.classList.toggle('open', open);
  };
  setFiltersOpen(!window.matchMedia('(max-width: 768px)').matches);
  toggle.addEventListener('click', () => setFiltersOpen(toggle.getAttribute('aria-expanded') !== 'true'));

  document.getElementById('btnResetFilter').addEventListener('click', onReset);

  // 고르는 즉시 결과에 반영한다
  ['filterYear', 'filterCategory', 'filterType', 'filterSubArea']
    .forEach(id => document.getElementById(id).addEventListener('change', onApply));
  document.getElementById('filterSubject').addEventListener('change', () => {
    onSubjectChange();
    onApply();
  });

  const keyword = document.getElementById('searchKeyword');
  let keywordTimer = null;
  keyword.addEventListener('input', () => {
    clearTimeout(keywordTimer);
    keywordTimer = setTimeout(onApply, 250);
  });
  keyword.addEventListener('keydown', e => {
    if (e.key === 'Enter') {
      e.preventDefault();
      clearTimeout(keywordTimer);
      onApply();
    }
  });
}

/** 고른 조건 수 (검색어 제외) */
export function updateFilterCount() {
  const n = SELECT_IDS.filter(id => document.getElementById(id)?.value).length;
  const el = document.getElementById('filterCount');
  if (!el) return;
  el.hidden = n === 0;
  el.textContent = `${n}개`;
}
```

- [ ] **Step 2: `src/styles/filter.css`에서 쓰지 않는 규칙 지우기**

Run: `grep -n "accuracy\|checkbox-group\|checkbox-item" src/styles/filter.css`
나온 선택자의 규칙 블록을 모두 지운다(정답률 펼침 목록용). 다시 돌려 출력이 없는지 확인한다.

- [ ] **Step 3: 커밋**

```bash
git add src/ui/FilterPanel.js src/styles/filter.css
git commit -m "조건 칸을 학년도, 분류, 유형, 과목, 세부과목으로"
```

---

### Task 9: DataTable.js

**Files:**
- Rewrite: `src/ui/DataTable.js`
- Modify: `src/styles/table.css`

- [ ] **Step 1: 파일 전체를 다음으로 바꾸기**

```js
import { keyOf } from '../core/questionKey.js';
import { conceptsOf } from '../core/concepts.js';
import { icon } from './icons.js';

// 학년도, 분류, 번호, 유형, 배점, 과목, 세부과목, 발문, 문항 내용, 작성 방법, 정답 개념, 문제
export const COLUMN_COUNT = 12;

export function renderTableShell() {
  return `
    <div class="table-wrapper">
      <table id="dataTable" data-cols="${COLUMN_COUNT}">
        <thead>
          <tr>
            <th>학년도</th>
            <th>분류</th>
            <th>번호</th>
            <th>유형</th>
            <th class="sortable" data-sort="배점" aria-sort="none"><button type="button" class="th-sort">배점${icon.sort(14)}</button></th>
            <th>과목</th>
            <th>세부과목</th>
            <th>발문</th>
            <th>문항 내용</th>
            <th>작성 방법</th>
            <th>정답 개념</th>
            <th>문제</th>
          </tr>
        </thead>
        <tbody id="tableBody">
          <tr><td colspan="${COLUMN_COUNT}" class="loading">
            <div class="spinner"></div>
            문항을 불러오고 있어요
          </td></tr>
        </tbody>
      </table>
    </div>
  `;
}

export function renderTableRows(data, currentSubject, devMode, editStore) {
  const tbody = document.getElementById('tableBody');

  if (data.length === 0) {
    tbody.innerHTML = `<tr><td colspan="${COLUMN_COUNT}" class="no-data"><strong>조건에 맞는 문항이 없어요</strong><span>조건을 하나씩 빼 보거나 다른 낱말로 찾아보세요.</span></td></tr>`;
    return;
  }

  const valueOf = (item, field) => (editStore ? editStore.getFieldValue(currentSubject, item, field) : item[field]);
  const edited = (item, field) => Boolean(devMode && editStore && editStore.hasEdit(currentSubject, item, field));

  tbody.innerHTML = data.map(item => {
    const safeYear = escapeHtml(String(item.학년도));
    const safeCat = escapeHtml(item.분류);
    const safeSeq = escapeHtml(String(item.일련));
    const safeNum = escapeHtml(String(item.번호));
    const editKey = keyOf(safeYear, safeCat, safeSeq);
    const rowAttrs = `data-year="${safeYear}" data-cat="${safeCat}" data-seq="${safeSeq}"`;

    const editBtn = field => (devMode
      ? `<button class="btn-edit-field" ${rowAttrs} data-field="${field}" title="${field} 수정" aria-label="${field} 수정">${icon.edit(14)}</button>`
      : '');
    const resetBtn = field => (edited(item, field)
      ? `<button class="btn-reset-field" ${rowAttrs} data-field="${field}" title="원래대로" aria-label="원래대로">${icon.undo(14)}</button>`
      : '');
    const editedClass = field => (edited(item, field) ? ' cell-edited' : '');

    // 짧은 칸
    const shortCell = (field, inner) =>
      `<td class="${editedClass(field).trim()}" data-edit-key="${editKey}_${field}">${inner}${editBtn(field)}${resetBtn(field)}</td>`;
    // 긴 칸 (더보기로 편다)
    const longCell = field =>
      `<td class="cell-expandable${editedClass(field)}" data-edit-key="${editKey}_${field}"><div class="cell-text">${escapeHtml(valueOf(item, field))}</div>${editBtn(field)}${resetBtn(field)}<button class="btn-expand">더보기</button></td>`;

    const concepts = conceptsOf(valueOf(item, '정답개념'));
    const conceptChips = concepts.map(c => `<span class="concept-chip">${escapeHtml(c)}</span>`).join('');
    const unverified = item.개념검수 ? '' : ' concept-unverified';
    const typeValue = String(valueOf(item, '유형') || '');

    return `
      <tr class="q-row" ${rowAttrs}>
        <td class="num">${safeYear}</td>
        <td><span class="badge badge-${safeCat}">${safeCat}</span></td>
        <td class="num">${safeNum}</td>
        ${shortCell('유형', `<span class="badge badge-type-${escapeHtml(typeValue)}">${escapeHtml(typeValue)}</span>`)}
        ${shortCell('배점', `<strong class="num">${escapeHtml(String(valueOf(item, '배점') ?? ''))}</strong>`)}
        ${shortCell('과목', escapeHtml(valueOf(item, '과목')))}
        ${shortCell('세부과목', escapeHtml(valueOf(item, '세부과목')))}
        ${longCell('발문')}
        ${longCell('문항내용')}
        ${longCell('작성방법')}
        <td class="concept-cell${unverified}${editedClass('정답개념')}" data-edit-key="${editKey}_정답개념" ${item.개념검수 ? '' : 'title="아직 검수하지 않은 정답 개념이에요"'}>${conceptChips}${editBtn('정답개념')}${resetBtn('정답개념')}</td>
        <td><button class="btn-view" ${rowAttrs} aria-label="${safeYear} ${safeCat} ${safeNum}번 문제 보기">${icon.image()}보기</button></td>
      </tr>
    `;
  }).join('');

  initExpandButtons();
}

function initExpandButtons() {
  document.querySelectorAll('#dataTable .cell-expandable').forEach(td => {
    const textDiv = td.querySelector('.cell-text');
    const btn = td.querySelector('.btn-expand');
    if (!textDiv || !btn) return;
    if (textDiv.scrollHeight > textDiv.clientHeight + 1) btn.classList.add('visible');
  });
}

export function showLoading() {
  const tbody = document.getElementById('tableBody');
  if (tbody) {
    tbody.innerHTML = `<tr><td colspan="${COLUMN_COUNT}" class="loading"><div class="spinner"></div>문항을 불러오고 있어요</td></tr>`;
  }
}

/** 단추나 줄의 data-* 에서 문항 참조를 만든다. */
function refOf(el) {
  return { year: el.dataset.year, cat: el.dataset.cat, seq: el.dataset.seq };
}

export function bindTableEvents({ onSort, onViewQuestion, onEditField, onResetField }) {
  document.querySelector('#dataTable thead').addEventListener('click', e => {
    const th = e.target.closest('th.sortable');
    if (th) onSort(th.dataset.sort);
  });

  document.querySelector('#dataTable').addEventListener('click', e => {
    if (onResetField) {
      const resetBtn = e.target.closest('.btn-reset-field');
      if (resetBtn) { onResetField(refOf(resetBtn), resetBtn.dataset.field); return; }
    }
    if (onEditField) {
      const editBtn = e.target.closest('.btn-edit-field');
      if (editBtn) { onEditField(refOf(editBtn), editBtn.dataset.field); return; }
    }

    const btn = e.target.closest('.btn-view');
    if (btn) { onViewQuestion(refOf(btn)); return; }

    const expandBtn = e.target.closest('.btn-expand');
    if (expandBtn) {
      const td = expandBtn.closest('.cell-expandable');
      const isExpanded = td.classList.toggle('expanded');
      expandBtn.textContent = isExpanded ? '접기' : '더보기';
      return;
    }

    // 줄 아무 곳이나 누르면 문제를 연다 (글자를 고르는 중이거나 수정 칸이면 열지 않음)
    if (e.target.closest('button, input, textarea, select, a, .dev-edit-area')) return;
    if (window.getSelection && String(window.getSelection()).length > 0) return;
    const row = e.target.closest('tr.q-row');
    if (row) onViewQuestion(refOf(row));
  });
}

export function updateSortIndicators(column, order) {
  document.querySelectorAll('#dataTable thead th.sortable').forEach(th => {
    th.classList.remove('asc', 'desc');
    th.setAttribute('aria-sort', 'none');
    if (column && order && th.dataset.sort === column) {
      th.classList.add(order);
      th.setAttribute('aria-sort', order === 'asc' ? 'ascending' : 'descending');
    }
  });
}

function escapeHtml(str) {
  if (str === null || str === undefined) return '';
  return String(str).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;').replace(/'/g, '&#039;');
}
```

- [ ] **Step 2: `EditStore.getFieldValue`가 배열을 그대로 돌려주는지 확인**

Run: `grep -n "getFieldValue" -A 6 src/core/EditStore.js`
Expected: 고친 값이 있으면 그 값, 없으면 `item[field]`를 돌려준다. `?? ''`처럼 빈 글자로 바꾸는 부분이 있어도 `conceptsOf('')`가 `[]`를 주므로 괜찮다.

- [ ] **Step 3: `src/styles/table.css` 손보기**

1. 쓰지 않는 규칙 지우기. `grep -n "accuracy-\|difficulty-\|geotester\|std-detail\|btn-expand-std\|badge-grade\|badge-수능\|badge-9모\|badge-6모\|학평" src/styles/table.css`로 나온 규칙 블록을 지운다.
2. 파일 끝에 다음을 덧붙인다. 색은 `tokens.css`의 변수만 쓴다. 변수 이름은 `tokens.css`를 열어 실제 이름을 확인하고 맞춘다(아래 `--color-*` 이름이 없으면 같은 구실의 토큰으로 바꾼다).

```css
/* 분류와 유형 꼬리표: 색으로만 구분하지 않게 글자를 그대로 보인다 */
.badge-전공A, .badge-전공B, .badge-1차, .badge-2차 {
  background: var(--color-surface-2);
  color: var(--color-text);
}
[class*="badge-type-"] {
  background: transparent;
  border: 1px solid var(--color-border);
  color: var(--color-text-2);
}

/* 정답 개념 칩 */
.concept-cell { min-width: 140px; }
.concept-chip {
  display: inline-block;
  margin: 0 4px 4px 0;
  padding: 2px 8px;
  border: 1px solid var(--color-border);
  border-radius: var(--radius-sm);
  font-size: var(--font-size-sm);
  white-space: nowrap;
}
.concept-unverified .concept-chip {
  border-style: dashed;
  color: var(--color-text-3);
}
```

- [ ] **Step 4: 커밋**

```bash
git add src/ui/DataTable.js src/styles/table.css
git commit -m "표를 임용 문항 칸(유형, 작성 방법, 정답 개념)으로"
```

---

### Task 10: ImageModal, Header, StatsBar, SubjectNav

**Files:**
- Modify: `src/ui/ImageModal.js`, `src/ui/Header.js`, `src/ui/StatsBar.js`, `src/ui/SubjectNav.js`, `index.html`

- [ ] **Step 1: `src/ui/ImageModal.js`를 일련 기준으로**

1. 맨 위 import를 바꾼다.

```js
import { imageFileName } from '../core/questionKey.js';
import { SUBJECT_DIR } from '../config.js';
import { icon } from './icons.js';
```

2. `showImage`를 바꾼다.

```js
export function showImage(currentSubject, year, category, seq) {
  _navIndex = _navList.findIndex(item =>
    String(item.학년도) === String(year) &&
    String(item.분류) === String(category) &&
    String(item.일련) === String(seq)
  );
  _showCurrent(currentSubject, year, category, seq);
}
```

3. `_showCurrent(subject, year, category, number, grade)`의 머리를 `_showCurrent(subject, year, category, seq)`로 바꾸고, 그 안의 `basePath`, `fileName`, `gradeLabel`, `label` 네 줄을 다음으로 바꾼다.

```js
  const basePath = `${import.meta.env.BASE_URL}images/${encodeURIComponent(SUBJECT_DIR[subject] || subject)}`;
  const fileName = imageFileName(year, category, seq);
  const item = _navList[_navIndex];
  const number = item ? item.번호 : seq;
  const typeLabel = item && item.유형 ? ` (${item.유형}, ${item.배점}점)` : '';
  const label = `${year}학년도 ${category} ${number}번${typeLabel}`;
```

4. `navigate()`의 마지막 줄을 바꾼다.

```js
  _showCurrent(_navSubject, item.학년도, item.분류, item.일련);
```

5. 그림이 없을 때의 안내 글 `<span>오류 제보로 알려 주시면 채워 넣을게요.</span>`는 그대로 둔다.

- [ ] **Step 2: 긴 그림이 창 안에서 세로로 스크롤되는지 확인하고 고치기**

Run: `grep -n "modal-content\|modal-image" -A 8 src/styles/modal.css`
`.modal-image`에 `max-height`가 걸려 있으면 임용의 긴 문항(한 쪽 전체)이 작게 줄어든다. `.modal-image`의 `max-height`를 지우고 `max-width: 100%; height: auto;`로 두며, `.modal-content`에 다음이 있게 한다.

```css
.modal-content {
  max-height: 92vh;
  overflow-y: auto;
}
```

- [ ] **Step 3: `src/ui/Header.js` 전체 바꾸기**

```js
import { icon } from './icons.js';
import { SITE, REPORT_URL } from '../config.js';

export function renderHeader(subjectMenuButton = '') {
  return `
    <header class="header">
      <div class="header-brand">
        <img src="${import.meta.env.BASE_URL}favicon.svg" alt="" class="header-logo">
        <h1>${SITE.name}</h1>
        <span class="header-sub">${SITE.sub}</span>
      </div>
      ${subjectMenuButton}
      <div class="header-buttons">
        <a class="btn btn-ghost" id="btnReport" href="${REPORT_URL}" target="_blank" rel="noopener">${icon.flag()}오류 제보</a>
        <button class="btn btn-primary" id="btnMockExam">${icon.doc()}모의고사 만들기</button>
      </div>
    </header>
  `;
}

export function renderFooter() {
  return `
    <footer class="site-footer">
      <span>만든 사람 ${SITE.maker}</span>
      <a href="mailto:${SITE.email}">${SITE.email}</a>
      <a href="${REPORT_URL}" target="_blank" rel="noopener">오류 제보</a>
      <span class="footer-line">
        <span class="visitor-counter" id="visitorCounter">오늘 <strong id="vcToday" class="num">-</strong>명, 전체 <strong id="vcTotal" class="num">-</strong>명</span>
        <div data-bgnl-family></div>
      </span>
    </footer>
  `;
}
```

`a.btn`이 `button.btn`과 같은 모양으로 보이는지 `controls.css`에서 확인한다(`.btn`에 `text-decoration: none; display: inline-flex;`가 없으면 `main.css`에 `a.btn { text-decoration: none; }`를 더한다).

- [ ] **Step 4: `src/ui/StatsBar.js` 전체 바꾸기**

```js
export function renderStatsBar() {
  return `
    <div class="table-header">
      <p class="table-summary">
        전체 <strong id="totalCount" class="num">-</strong>문항 중
        <strong id="resultCount" class="num">0</strong>문항을 보고 있어요
      </p>
    </div>
  `;
}

export function updateStats(stats) {
  document.getElementById('totalCount').textContent = stats.총문제수.toLocaleString();
}

export function updateResultCount(count) {
  document.getElementById('resultCount').textContent = count.toLocaleString();
}
```

- [ ] **Step 5: `src/ui/SubjectNav.js` 과목이 하나면 숨기기**

`renderSubjectNav`, `renderSubjectMenuButton`, `renderSubjectSheet` 세 함수의 첫 줄에 다음을 넣는다. 과목이 둘 이상이 되면 통사랑과 같은 탭이 저절로 나온다.

```js
  if (subjects.length < 2) return '';
```

`bindSubjectNav`와 `setActiveSubject`는 요소가 없을 때 죽지 않아야 한다. 두 함수 안에서 `document.getElementById(...)`나 `querySelector(...)`의 결과를 바로 쓰는 곳마다 `if (!el) return;` 또는 `?.`를 넣는다.

- [ ] **Step 6: `index.html` 바꾸기**

```html
<!DOCTYPE html>
<html lang="ko" data-density="compact">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>복도로드 임용 지리 기출문제</title>
  <meta name="description" content="임용시험 지리 기출문제 검색">
  <meta name="color-scheme" content="light">
  <meta name="theme-color" content="#f1f3f6">
  <link rel="icon" type="image/svg+xml" href="/favicon.svg">
</head>
<body>
  <div id="app"></div>
  <script type="module" src="/src/main.js"></script>
  <script src="https://bgnl.kr/family.js" defer></script>
</body>
</html>
```

- [ ] **Step 7: 커밋**

```bash
git add src/ui/ImageModal.js src/ui/Header.js src/ui/StatsBar.js src/ui/SubjectNav.js src/styles/modal.css src/styles/main.css index.html
git commit -m "문제 창, 머리말, 꼬리말을 임용용으로. 오류 제보는 카페 링크"
```

---

### Task 11: 모의고사 만들기에서 통사랑 전용 기능 빼기

통사랑의 모의고사 만들기는 묶음 문항, 성취기준, 난이도, 정답률, 학년, 여러 과목을 다룬다. 이 가운데 임용에 없는 것을 뺀다. 긴 문항 배치와 3개년 표시는 계획 3에서 한다.

**Files:**
- Modify: `src/ui/MockExamModal.js`, `src/ui/MockExamPDF.js`, `src/styles/mockexam.css`

- [ ] **Step 1: 두 파일을 처음부터 끝까지 읽기**

`MockExamModal.js`(약 570줄)와 `MockExamPDF.js`(약 550줄)를 다 읽고 구조를 파악한다. 손댈 곳:

| 자리 | 지금 | 바꿀 것 |
|---|---|---|
| `MockExamModal.js` 조건 칸 목록(27~32번째 줄 부근의 `{ key: 'year', ... }` 배열) | 학년도, 학년, 분류, 대단원, 성취기준, 난이도 | 학년도, 분류, 유형(`q.유형`), 과목(`q.과목`), 세부과목(`q.세부과목`). 정렬은 `config.js`의 `CATEGORY_ORDER`, `TYPE_ORDER`와 `categories.js` 순서 |
| `openMockExam(currentSubject, dm, linkerStore)` | 성취기준을 `q._std`에 붙임, `loadBundles()` 호출 | 인자를 `(currentSubject, dm)`로. `_std`와 묶음 관련 줄 제거 |
| `loadBundles()` 함수와 `bundles` 변수 | `data/bundles.json` 받기 | 함수째 제거 |
| 정답률 범위 조건(157번째 줄 부근 `parseFloat(q.정답률)`, 275번째 줄 부근 「정답률」 칸) | 최소, 최대 입력 | 제거 |
| 목록 표 머리와 줄(327~355번째 줄 부근) | 학년도, 학년, 분류, 번호, 대단원, 성취기준, 난이도, 정답률 | 학년도, 분류, 번호, 유형, 배점, 과목, 세부과목 |
| 문항 이름표(343, 426번째 줄 부근) | `${q.학년 ? ...}` 포함 | `${q.학년도} ${q.분류} ${q.번호}번` |
| `imageFileNameOf(q._subject, q)` (400번째 줄 부근) | 인자 둘 | `imageFileNameOf(q)`. 그림 주소의 폴더는 `SUBJECT_DIR[q._subject]` |
| 문항을 가리는 키 | `questionKey(q)` | 그대로(새 `questionKey`가 일련을 쓴다) |
| `MockExamPDF.js`의 `planBundles`, `examId`와 그것을 쓰는 곳 | 묶음 자료를 한 번만 넣기 | 제거. `loadAndProcessImage(question, newNumber, plan)`의 `plan`은 늘 `{ kind: 'normal' }` |
| `MockExamPDF.js` `imageFileNameOf(subject, question)` (280번째 줄 부근) | 인자 둘 | `imageFileNameOf(question)`, 폴더는 `SUBJECT_DIR` |
| `generateAnswerPDF` 정답표 | 번호, 정답, 배점, 과목, 출처 | 번호, 정답(객관식만, 나머지는 빈칸), 배점, 유형, 출처(`학년도 분류 번호번`) |
| PDF 머리말과 파일 이름의 `통사랑` 글자 | | `SITE.name` |

문항 번호를 그림에서 찾아 새 번호로 덮어쓰는 기능(`findToken`, `replaceToken`, `fallbackNumber`)은 그대로 둔다. 임용 문항도 `3.`처럼 번호로 시작한다.

- [ ] **Step 2: 고치기**

위 표대로 고친다. 끝난 뒤 확인:

Run: `grep -n "bundle\|Bundle\|정답률\|난이도\|성취기준\|_std\|학년\b\|linkerStore\|통사랑\|tongsarang" src/ui/MockExamModal.js src/ui/MockExamPDF.js`
Expected: `학년도`가 든 줄만 나온다(`\b` 때문에 `학년도`는 걸리지 않아야 하지만 걸리면 눈으로 확인). 나머지 낱말은 없어야 한다.

- [ ] **Step 3: `mockexam.css`에서 쓰지 않는 규칙 지우기**

Run: `grep -n "bundle\|accuracy\|rate" src/styles/mockexam.css`
나온 규칙 가운데 지운 화면 요소의 것만 지운다.

- [ ] **Step 4: 커밋**

```bash
git add src/ui/MockExamModal.js src/ui/MockExamPDF.js src/styles/mockexam.css
git commit -m "모의고사 만들기에서 묶음 문항, 성취기준, 난이도, 정답률 제거"
```

---

### Task 12: merge-edits.js

관리자 모드에서 내보낸 수정 파일을 `지리.json`에 합치는 스크립트. 성취기준 매핑 부분을 빼고 일련 키와 정답개념 배열을 다룬다.

**Files:**
- Rewrite: `scripts/merge-edits.js`
- Create: `tests/mergeEdits.test.js`, `scripts/lib/applyEdits.js`

- [ ] **Step 1: 실패하는 시험 쓰기**

`tests/mergeEdits.test.js`:

```js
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
```

- [ ] **Step 2: 실패 확인**

Run: `npm test`
Expected: FAIL, `scripts/lib/applyEdits.js`를 찾을 수 없다는 오류.

- [ ] **Step 3: 구현**

`scripts/lib/applyEdits.js`:

```js
/**
 * 관리자 모드에서 고친 값을 문항 목록에 합친다. 고친 칸 수를 돌려준다.
 * edits: { '2026_전공A_3': { 발문: '...', 정답개념: 'a, b' }, ... }
 * 정답개념을 사람이 고쳤으면 검수한 것으로 본다.
 */
export function applyEdits(rows, edits) {
  let count = 0;
  for (const row of rows) {
    const key = `${row.학년도}_${row.분류}_${row.일련}`;
    const fields = edits[key];
    if (!fields) continue;
    for (const [field, value] of Object.entries(fields)) {
      if (field === '정답개념') {
        row.정답개념 = String(value).split(',').map(v => v.trim()).filter(Boolean);
        row.개념검수 = true;
      } else {
        row[field] = value;
      }
      count++;
    }
  }
  return count;
}
```

`scripts/merge-edits.js` 전체:

```js
#!/usr/bin/env node
/**
 * 관리자 모드에서 내보낸 JSON을 public/data/{과목}.json 에 합친다.
 * 사용법: node scripts/merge-edits.js <내보낸 파일.json>
 */
import { readFileSync, writeFileSync, existsSync } from 'fs';
import { resolve, dirname } from 'path';
import { fileURLToPath } from 'url';
import { applyEdits } from './lib/applyEdits.js';

const DATA_DIR = resolve(dirname(fileURLToPath(import.meta.url)), '..', 'public', 'data');

const file = process.argv[2];
if (!file || !existsSync(resolve(file))) {
  console.error('사용법: node scripts/merge-edits.js <내보낸 파일.json>');
  process.exit(1);
}

const exported = JSON.parse(readFileSync(resolve(file), 'utf-8'));
let total = 0;
for (const [subject, edits] of Object.entries(exported.edits || {})) {
  const path = resolve(DATA_DIR, `${subject}.json`);
  if (!existsSync(path)) {
    console.warn(`건너뜀: ${subject}.json 이 없어요`);
    continue;
  }
  const rows = JSON.parse(readFileSync(path, 'utf-8'));
  const n = applyEdits(rows, edits);
  writeFileSync(path, JSON.stringify(rows, null, 1) + '\n', 'utf-8');
  console.log(`${subject}: ${n}칸 반영`);
  total += n;
}
console.log(`모두 ${total}칸을 반영했어요. 관리자 화면에서 「수정 지우기」를 눌러 브라우저에 남은 수정을 비워 주세요.`);
```

- [ ] **Step 4: 통과 확인**

Run: `npm test`
Expected: PASS, 14개 시험.

- [ ] **Step 5: 커밋**

```bash
git add scripts/merge-edits.js scripts/lib/applyEdits.js tests/mergeEdits.test.js
git commit -m "수정 합치기 스크립트를 일련 키와 정답개념 배열에 맞춤"
```

---

### Task 13: 화면 확인과 마무리

**Files:**
- Modify: 확인하다 나온 것만

- [ ] **Step 1: 남은 통사랑 흔적 찾기**

Run: `grep -rn "통사랑\|tongsarang\|GeoTester\|geotester\|정답률\|난이도\|성취기준\|대단원\|linker\|Linker\|bundles" src index.html --include=*.js --include=*.css --include=*.html`
Expected: 출력 없음. 나오면 그 자리를 고친다(주석 포함).

- [ ] **Step 2: 시험 돌리기**

Run: `npm test`
Expected: PASS, 14개 시험, 실패 0.

- [ ] **Step 3: 개발 서버로 화면 확인**

Run: `npm run dev` (백그라운드), 브라우저에서 `http://localhost:5173/?noview=1` 열기.

눈으로 확인할 것(하나라도 안 되면 고친 뒤 다시):

1. 콘솔에 오류가 없다.
2. 머리말에 「복도로드」와 「임용 지리 기출문제」가 보이고 과목 탭은 없다.
3. 표에 견본 3문항이 보이고 「전체 3문항 중 3문항을 보고 있어요」가 나온다.
4. 유형 조건에서 「서술형」을 고르면 바로 1문항만 남는다. 「조건 지우기」로 3문항이 돌아온다.
5. 과목에서 「자연지리」를 고르면 세부과목 선택지가 「기후」만 남는다.
6. 검색 칸에 `밸친`을 치면 2026 전공A 9번만 남는다(작성 방법 검색).
7. 줄을 누르면 문제 창에 그림과 `2026학년도 전공A 9번 (서술형, 4점)`이 보이고, 좌우 화살표와 키보드 방향키로 넘어간다. 긴 그림은 창 안에서 세로로 스크롤된다.
8. 「오류 제보」를 누르면 새 탭으로 네이버 카페가 열린다.
9. 「모의고사 만들기」에서 3문항을 골라 PDF를 만들면 문제지와 정답표가 내려받아진다.
10. `http://localhost:5173/?mode=admin&noview=1`에서 수정 단추(연필)가 보이고, 정답 개념을 고치면 칩이 바뀐다. 「내보내기」로 받은 파일을 `npm run apply-edits -- <파일>`에 넣으면 `지리.json`이 바뀐다(확인 뒤 `git checkout public/data/지리.json`으로 되돌린다).
11. 창 너비를 390px로 줄이면 조건이 접히고 표가 가로로 넘치지 않거나 표 안에서만 스크롤된다.

- [ ] **Step 4: 당토 디자인 점검**

`dangto-design` 스킬을 불러 그 스킬의 점검 절차로 바뀐 화면(표, 조건, 머리말)을 본다. 새로 넣은 칩과 꼬리표가 토큰만 쓰는지, 색만으로 뜻을 전하지 않는지 확인한다.

- [ ] **Step 5: 배포 설정 확인**

Run: `cat .github/workflows/*.yml | head -30; cat public/CNAME`
Expected: master에 push하면 `npm ci`, `npm run build`, Pages 배포. CNAME은 `bokdoroad.bgnl.kr`. 바꿀 것 없음.

- [ ] **Step 6: 커밋**

```bash
git add -u src
git commit -m "화면 확인에서 나온 것 정리"
```

(고친 것이 없으면 이 단계는 건너뛴다.)

---

## 끝났을 때 확인

- `npm test` 14개 통과.
- `rebuild` 가지에 커밋 12개 안팎, `master`는 그대로.
- 개발 서버에서 Task 13 Step 3의 11가지가 모두 된다.
- 푸시와 master 병합은 하지 않았다. 계획 2까지 끝나 진짜 데이터가 들어간 뒤 사용자에게 묻는다.
