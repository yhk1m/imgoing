// © 2026 김용현
import { generateMockExamPDF } from './MockExamPDF.js';
import { imageFileNameOf, questionKey } from '../core/questionKey.js';
import { keysToExclude } from '../core/RecencyManager.js';
import { recencyBadgeHtml } from './recencyBadge.js';
import { conceptsOf } from '../core/concepts.js';
import { CATEGORY_ORDER, TYPE_ORDER, SUBJECT_DIR, subjectLabel } from '../config.js';
import { SUBJECT_NAMES, subAreasOf } from '../data/categories.js';
import { icon } from './icons.js';
import { pageWindow } from '../core/pageWindow.js';

/*
  모의고사 만들기: 한 화면에서 과목을 오가며 문항을 고르고 PDF로 만든다.
  - 과목은 칩으로 한 번에 바꾼다. 고른 문항은 과목을 바꿔도, 창을 닫았다 열어도 남는다.
  - 조건 칸의 목록은 "자기 칸을 뺀 나머지 조건"으로 좁힌다. 그래서 고른 값을 다른 값으로
    바로 바꿀 수 있고, 다른 조건과 겹치는 문항이 없는 값은 목록에 나오지 않는다.
  - 다른 조건을 바꿔서 고른 값이 목록에서 사라지면 그 조건은 저절로 풀린다.
*/

const PAGE_SIZE = 20;

// 조건 칸: key 는 state.filters 의 이름, get 은 문항에서 값을 꺼내는 방법
const FIELDS = [
  { key: 'year', label: '학년도', get: q => String(q.학년도 || ''), sort: (a, b) => b.localeCompare(a, 'ko', { numeric: true }) },
  { key: 'category', label: '분류', get: q => q.분류 || '', sort: (a, b) => rank(CATEGORY_ORDER, a) - rank(CATEGORY_ORDER, b) },
  { key: 'type', label: '유형', get: q => q.유형 || '', sort: (a, b) => rank(TYPE_ORDER, a) - rank(TYPE_ORDER, b) },
  { key: 'subjectName', label: '과목', get: q => q.과목 || '', sort: (a, b) => rank(SUBJECT_NAMES, a) - rank(SUBJECT_NAMES, b) },
  { key: 'subArea', label: '세부과목', get: q => q.세부과목 || '', sort: (a, b) => rank(subAreasOf(''), a) - rank(subAreasOf(''), b) },
];

function rank(list, v) {
  const i = list.indexOf(v);
  return i < 0 ? list.length : i;
}

// 문항 전체와 고른 문항은 창을 닫아도 남겨 둔다
let ALL = [];
let SUBJECTS = [];
let SUBJECT_GROUP = {}; // 과목 id → 교과군 (과목 목록 묶음)
const checked = new Set(); // ALL 의 _idx. 넣은 순서가 곧 PDF 순서다 (Set 은 넣은 순서를 지킨다)
let sourceMode = 'end';     // 출처: 'end' 문제지 끝 표, 'each' 문항마다

// 3개년 표시: config 의 EXAM_YEAR(다음 시험) 기준. 그 과목 문항에만 붙인다(문항 키에 과목이 없어서).
let recencyMap = new Map();
let recencySubject = '';
let recencyBase = null;
let excludeRecent = false;

// 즐겨찾기: 본 화면과 같은 저장소. 키는 「과목|문항 키」
let favoriteStore = null;

function isFavorite(q) {
  return !!favoriteStore && favoriteStore.has(`${q._subject}|${questionKey(q)}`);
}

function recencyOf(q) {
  return q._subject === recencySubject ? recencyMap.get(questionKey(q)) : null;
}

let state = {
  subject: '',   // '' = 모든 과목
  filters: {},   // year, category, type, subjectName, subArea, keyword, favorite('only')
  page: 1,
  view: [],      // 지금 조건에 맞는 문항
};

export function renderMockExamModal() {
  return `
    <div id="mockExamModal" class="mockexam-modal">
      <div class="mockexam-wizard" role="dialog" aria-modal="true" aria-labelledby="meTitle">
        <div class="me-header">
          <h2 id="meTitle">모의고사 만들기</h2>
          <span class="me-base-year num" id="meBaseYear"></span>
          <button class="me-close" id="meClose" aria-label="닫기">${icon.close(20)}</button>
        </div>
        <div class="me-body" id="meBody"></div>
        <div class="me-preview" id="mePreview"></div>
        <div class="me-footer" id="meFooter"></div>
        <div class="me-subject-backdrop" id="meSubjectBackdrop" hidden></div>
        <aside class="me-subject-panel" id="meSubjectPanel" aria-label="과목 고르기" hidden></aside>
      </div>
    </div>
  `;
}

export function bindMockExamEvents() {
  const modal = document.getElementById('mockExamModal');
  document.getElementById('meClose').addEventListener('click', closeMockExam);
  modal.addEventListener('click', e => {
    if (e.target === modal) closeMockExam();
  });
  document.addEventListener('keydown', e => {
    if (e.key !== 'Escape' || !modal.classList.contains('open')) return;
    // 과목 목록이 열려 있으면 목록만 닫는다
    if (!document.getElementById('meSubjectPanel').hidden) closeSubjectPanel();
    else closeMockExam();
  });
  document.querySelector('.mockexam-wizard').addEventListener('click', e => e.stopPropagation());

  document.getElementById('meSubjectBackdrop').addEventListener('click', closeSubjectPanel);
  document.getElementById('meSubjectPanel').addEventListener('click', e => {
    if (e.target.closest('#meSubjectPanelClose')) { closeSubjectPanel(); return; }
    const toggle = e.target.closest('.subject-group-toggle');
    if (toggle) {
      const open = toggle.getAttribute('aria-expanded') !== 'true';
      toggle.setAttribute('aria-expanded', String(open));
      document.getElementById(toggle.getAttribute('aria-controls')).hidden = !open;
      return;
    }
    const item = e.target.closest('.subject-item');
    if (!item) return;
    closeSubjectPanel();
    if (item.dataset.subject === state.subject) return;
    state.subject = item.dataset.subject;
    applyFilters();
    refresh();
  });
}

// ── 과목 목록 (2026-12-14 사용자 요청: 칩 대신 햄버거 단추, 오른쪽에서 나오는 목록) ──

function openSubjectPanel() {
  const panel = document.getElementById('meSubjectPanel');
  panel.hidden = false;
  document.getElementById('meSubjectBackdrop').hidden = false;
  document.getElementById('meSubjectBtn')?.setAttribute('aria-expanded', 'true');
  (panel.querySelector('.subject-item.active') || panel.querySelector('.subject-item'))?.focus();
}

function closeSubjectPanel() {
  const panel = document.getElementById('meSubjectPanel');
  if (panel.hidden) return;
  panel.hidden = true;
  document.getElementById('meSubjectBackdrop').hidden = true;
  const btn = document.getElementById('meSubjectBtn');
  btn?.setAttribute('aria-expanded', 'false');
  btn?.focus();
}

export async function openMockExam(currentSubject, dm, recency = new Map(), baseYear = null, favorites = null) {
  favoriteStore = favorites;
  recencyMap = recency;
  recencySubject = currentSubject;
  recencyBase = baseYear;
  document.getElementById('mockExamModal').classList.add('open');
  document.body.style.overflow = 'hidden';

  const body = document.getElementById('meBody');
  body.innerHTML = '<div class="me-progress-overlay"><div class="spinner"></div><div class="me-progress-text">문항을 불러오고 있어요</div></div>';
  document.getElementById('meFooter').innerHTML = '';
  document.getElementById('mePreview').innerHTML = '';

  try {
    if (ALL.length === 0) {
      SUBJECTS = await dm.getSubjectsWithData();
      SUBJECT_GROUP = Object.fromEntries(dm.getSubjects().map(s => [s.id, s.group]));
      for (const subj of SUBJECTS) {
        const data = await dm.loadSubject(subj);
        for (const q of data) {
          ALL.push({ ...q, _subject: subj, _idx: ALL.length });
        }
      }
    }
  } catch {
    body.innerHTML = '<div class="me-no-data"><strong>문항을 불러오지 못했어요</strong><span>인터넷 연결을 확인하고 창을 닫았다가 다시 열어 주세요.</span></div>';
    return;
  }

  // 조건은 처음으로, 과목은 본 화면에서 보던 과목으로. 고른 문항은 그대로 둔다.
  state = {
    subject: SUBJECTS.includes(currentSubject) ? currentSubject : '',
    filters: {},
    page: 1,
    view: [],
  };
  document.getElementById('meBaseYear').textContent = recencyBase ? `${recencyBase}학년도 시험 기준` : '';
  renderPicker();
}

function closeMockExam() {
  closeSubjectPanel();
  document.getElementById('mockExamModal').classList.remove('open');
  document.body.style.overflow = '';
}

// ── 거르기 ──

function matches(q, skipKey) {
  const f = state.filters;
  if (skipKey !== 'subject' && state.subject && q._subject !== state.subject) return false;
  for (const fd of FIELDS) {
    if (fd.key === skipKey || !f[fd.key]) continue;
    if (fd.get(q) !== f[fd.key]) return false;
  }
  if (skipKey !== 'favorite' && f.favorite === 'only' && !isFavorite(q)) return false;
  if (skipKey !== 'keyword' && f.keyword) {
    const text = [q.발문, q.문항내용, q.작성방법, conceptsOf(q.정답개념).join(' ')].filter(Boolean).join(' ').toLowerCase();
    if (!text.includes(f.keyword.toLowerCase())) return false;
  }
  return true;
}

/** 칸마다 고를 수 있는 값. 자기 칸을 뺀 나머지 조건으로 좁힌다. */
function facetOptions(fd) {
  const set = new Set();
  for (const q of ALL) {
    if (!matches(q, fd.key)) continue;
    const v = fd.get(q);
    if (v) set.add(v);
  }
  return Array.from(set).sort(fd.sort);
}

// 과목마다 값이 다른 조건 (과목을 바꾸면 맞지 않을 수 있다)
const SUBJECT_BOUND = [];

/** 과목 칩 옆 숫자: 과목에 딸리지 않은 조건에 맞는 문항 수.
    과목에 딸린 조건은 과목을 바꾸면 풀리므로 세지 않는다. 칩은 잠그지 않는다. */
function subjectCounts() {
  const saved = state.filters;
  state.filters = Object.fromEntries(Object.entries(saved).filter(([k]) => !SUBJECT_BOUND.includes(k)));
  const counts = Object.fromEntries(SUBJECTS.map(s => [s, 0]));
  let total = 0;
  for (const q of ALL) {
    if (!matches(q, 'subject')) continue;
    counts[q._subject]++;
    total++;
  }
  state.filters = saved;
  return { counts, total };
}

function applyFilters() {
  // 다른 조건이 바뀌어 고른 값이 목록에서 사라지면 그 조건을 푼다.
  // 과목에 딸린 조건(SUBJECT_BOUND)이 있으면 그것을 먼저 푼다.
  for (let round = 0; round <= FIELDS.length; round++) {
    const invalid = FIELDS.filter(fd => {
      const v = state.filters[fd.key];
      return v && !facetOptions(fd).includes(v);
    });
    if (invalid.length === 0) break;
    const bound = invalid.filter(fd => SUBJECT_BOUND.includes(fd.key));
    for (const fd of (bound.length ? bound : invalid)) delete state.filters[fd.key];
  }
  state.view = ALL.filter(q => matches(q));
  if (excludeRecent) {
    // 이미 고른 문항은 목록에 남긴다
    const drop = keysToExclude(recencyMap);
    state.view = state.view.filter(q => checked.has(q._idx) || q._subject !== recencySubject || !drop.has(questionKey(q)));
  }
  state.page = 1;
}

// ── 그리기 ──

function renderPicker() {
  applyFilters();
  const body = document.getElementById('meBody');
  body.innerHTML = `
    <div class="me-subject-chips" id="meSubjectChips"></div>
    <div class="me-filter-bar" id="meFilterBar"></div>
    <div class="me-list-head" id="meListHead"></div>
    <div class="me-table-wrap">
      <table class="me-question-table" id="meTable"></table>
    </div>
    <div class="me-pagination" id="mePagination"></div>
  `;
  bindPickerEvents();
  refresh();
}

/** 조건이 바뀔 때마다 칩, 조건 칸, 표, 쪽 번호를 다시 그린다 (입력 칸은 그대로 둔다) */
function refresh() {
  renderChips();
  renderFilterBar();
  renderTable();
  renderFooter();
  renderPreview();
}

function renderChips() {
  const { counts, total } = subjectCounts();
  const curLabel = state.subject ? subjectLabel(state.subject) : '모든 과목';
  const curCount = state.subject ? counts[state.subject] : total;
  document.getElementById('meSubjectChips').innerHTML = `
    <button type="button" class="me-subject-btn" id="meSubjectBtn" aria-haspopup="dialog" aria-expanded="false" aria-controls="meSubjectPanel">
      ${icon.menu(18)}<span>${escHtml(curLabel)}</span><span class="me-chip-count num">${curCount.toLocaleString()}</span>
    </button>`;
  document.getElementById('meSubjectBtn').addEventListener('click', openSubjectPanel);

  // 과목 목록: 본 화면 목록과 같은 묶음, 묶음은 처음에 접어 둔다
  const item = (value, label, count, nested) => {
    const on = state.subject === value;
    return `
      <button type="button" class="subject-item${nested ? ' nested' : ''}${on ? ' active' : ''}" data-subject="${escHtml(value)}" aria-current="${on}">
        <span>${escHtml(label)}</span><span class="me-chip-count num">${count.toLocaleString()}</span>${icon.check(18)}
      </button>`;
  };
  const groups = [];
  for (const s of SUBJECTS) {
    const name = SUBJECT_GROUP[s] || s;
    let g = groups.find(x => x.name === name);
    if (!g) groups.push(g = { name, items: [] });
    g.items.push(s);
  }
  const body = groups.map((g, i) => {
    if (g.items.length === 1) return item(g.items[0], subjectLabel(g.items[0]), counts[g.items[0]], false);
    const id = `meSubjectGroup${i}`;
    const sum = g.items.reduce((n, s) => n + counts[s], 0);
    return `
      <div class="subject-group">
        <button type="button" class="subject-item subject-group-toggle" aria-expanded="false" aria-controls="${id}">
          <span>${escHtml(g.name)}</span><span class="me-chip-count num">${sum.toLocaleString()}</span>${icon.chevronDown(18)}
        </button>
        <div class="subject-group-items" id="${id}" hidden>${g.items.map(s => item(s, subjectLabel(s), counts[s], true)).join('')}
        </div>
      </div>`;
  }).join('');
  document.getElementById('meSubjectPanel').innerHTML = `
    <div class="subject-sheet-head">
      <h2>과목 고르기</h2>
      <button type="button" class="subject-sheet-close" id="meSubjectPanelClose" aria-label="닫기">${icon.close(20)}</button>
    </div>
    <div class="subject-sheet-body">${item('', '모든 과목', total, false)}${body}
    </div>`;
}

function renderFilterBar() {
  const bar = document.getElementById('meFilterBar');
  const keywordEl = document.getElementById('meFilterKeyword');
  const keepKeyword = keywordEl && document.activeElement === keywordEl;

  const selects = FIELDS.map(fd => {
    const opts = facetOptions(fd);
    const cur = state.filters[fd.key] || '';
    // 지금 데이터에 값이 없는 칸은 숨긴다
    if (opts.length === 0 && !cur) return '';
    return `<label class="me-field${cur ? ' is-set' : ''}">
      <span class="me-field-label">${fd.label}</span>
      <select data-key="${fd.key}">
        <option value="">전체</option>
        ${opts.map(o => `<option value="${escHtml(o)}"${o === cur ? ' selected' : ''}>${escHtml(o)}</option>`).join('')}
      </select>
    </label>`;
  }).join('');

  // 즐겨찾기: 전체 / 즐겨찾기만. 다른 조건에 맞는 즐겨찾기 문항 수를 같이 보여 준다.
  const favCount = ALL.reduce((n, q) => n + (matches(q, 'favorite') && isFavorite(q) ? 1 : 0), 0);
  const favOn = state.filters.favorite === 'only';
  const favoriteSelect = `<label class="me-field${favOn ? ' is-set' : ''}">
      <span class="me-field-label">즐겨찾기</span>
      <select data-key="favorite">
        <option value="">전체</option>
        <option value="only"${favOn ? ' selected' : ''}>즐겨찾기만 (${favCount}문항)</option>
      </select>
    </label>`;

  const active = Object.values(state.filters).filter(Boolean).length;

  if (keepKeyword) {
    // 검색어를 치는 중에는 입력 칸을 다시 만들지 않는다 (글자, 커서가 날아가지 않게)
    bar.querySelectorAll('.me-field').forEach(el => el.remove());
    bar.querySelector('.me-filter-reset')?.remove();
    bar.querySelector('.me-recency-check')?.remove();
    bar.querySelector('.me-search').insertAdjacentHTML('afterend', selects + favoriteSelect + recencyCheck() + resetButton(active));
    return;
  }

  bar.innerHTML = `
    <div class="me-search">
      ${icon.search(16)}
      <input id="meFilterKeyword" type="search" placeholder="발문, 내용, 작성 방법, 정답 개념으로 찾기" aria-label="발문, 내용, 작성 방법, 정답 개념으로 찾기" value="${escHtml(state.filters.keyword || '')}">
    </div>
    ${selects}${favoriteSelect}${recencyCheck()}${resetButton(active)}
  `;
}

function recencyCheck() {
  if (!recencyBase) return '';
  return `<label class="me-recency-check" title="${recencyBase - 3}~${recencyBase - 1}학년도에 답으로 나온 개념은 다음 시험의 답으로 나오지 않을 가능성이 높아요">
    <input type="checkbox" id="meExcludeRecent" ${excludeRecent ? 'checked' : ''}>
    <span>최근 3개년 답 개념 빼기</span>
  </label>`;
}

function resetButton(active) {
  return active > 0
    ? `<button type="button" class="btn btn-ghost me-filter-reset" id="meFilterReset">${icon.reset()}조건 지우기</button>`
    : '';
}

function renderTable() {
  const view = state.view;
  const totalPages = Math.max(1, Math.ceil(view.length / PAGE_SIZE));
  if (state.page > totalPages) state.page = totalPages;
  const pageItems = view.slice((state.page - 1) * PAGE_SIZE, state.page * PAGE_SIZE);

  const showSubject = !state.subject;

  // 찾은 문항 중 몇 개를 골랐는지
  const pickedInView = view.reduce((n, q) => n + (checked.has(q._idx) ? 1 : 0), 0);
  document.getElementById('meListHead').innerHTML = `
    <span>찾은 문항 <strong class="num">${view.length.toLocaleString()}</strong>개${pickedInView ? `, 그중 <strong class="num">${pickedInView}</strong>개 고름` : ''}</span>
  `;

  const allOn = view.length > 0 && pickedInView === view.length;
  const someOn = pickedInView > 0 && !allOn;
  const head = `<thead><tr>
    <th><input type="checkbox" id="meSelectAll" aria-label="찾은 문항 ${view.length}개 모두 고르기" title="찾은 문항 모두 고르기" ${allOn ? 'checked' : ''}${view.length === 0 ? ' disabled' : ''}></th>
    ${showSubject ? '<th>과목</th>' : ''}
    <th>학년도</th>
    <th>분류</th>
    <th>번호</th>
    <th>유형</th>
    <th>배점</th>
    <th>과목</th>
    <th>세부과목</th>
    <th>발문</th>
    <th>3개년</th>
  </tr></thead>`;

  const colCount = 10 + (showSubject ? 1 : 0);
  const rows = pageItems.length === 0
    ? `<tr><td colspan="${colCount}" class="me-empty-row">조건에 맞는 문항이 없어요. 조건을 하나씩 빼 보세요.</td></tr>`
    : pageItems.map(q => {
      const on = checked.has(q._idx);
      const label = `${q.학년도} ${q.분류} ${q.번호}번`;
      return `<tr class="me-row${on ? ' is-checked' : ''}" data-idx="${q._idx}">
        <td class="me-c-check"><input type="checkbox" class="me-q-check" data-idx="${q._idx}" ${on ? 'checked' : ''} aria-label="${escHtml(label)} 고르기"></td>
        ${showSubject ? `<td class="me-c-exam">${escHtml(subjectLabel(q._subject))}</td>` : ''}
        <td class="me-c-year" data-meta="${escHtml(`학년도 ${q.분류 || ''} ${q.번호 || ''}번 ${q.유형 || ''} ${q.배점 || ''}점`)}">${escHtml(String(q.학년도 || ''))}</td>
        <td class="me-c-cat">${escHtml(q.분류 || '')}</td>
        <td class="me-c-num">${escHtml(String(q.번호 || ''))}</td>
        <td class="me-c-type">${escHtml(q.유형 || '')}</td>
        <td class="me-c-score">${escHtml(String(q.배점 || ''))}</td>
        <td class="me-c-subj">${escHtml(q.과목 || '')}</td>
        <td class="me-chapter-cell" title="${escHtml(q.세부과목 || '')}">${escHtml(q.세부과목 || '')}</td>
        <td class="me-balm-cell" title="${escHtml(q.발문 || '')}">${escHtml(q.발문 || '')}</td>
        <td class="me-c-recency">${recencyBadgeHtml(recencyOf(q))}</td>
      </tr>`;
    }).join('');

  const table = document.getElementById('meTable');
  table.innerHTML = head + `<tbody>${rows}</tbody>`;
  const selectAll = document.getElementById('meSelectAll');
  if (selectAll) selectAll.indeterminate = someOn;

  renderPagination(totalPages);
}

function renderPagination(totalPages) {
  const el = document.getElementById('mePagination');
  if (totalPages <= 1) { el.innerHTML = ''; return; }
  const p = state.page;
  let html = `<button class="me-page-btn" data-page="${p - 1}" aria-label="이전 쪽" ${p === 1 ? 'disabled' : ''}>${icon.chevronLeft()}</button>`;
  for (const i of pageWindow(p, totalPages)) {
    html += `<button class="me-page-btn${i === p ? ' active' : ''}" data-page="${i}"${i === p ? ' aria-current="page"' : ''}>${i}</button>`;
  }
  html += `<button class="me-page-btn" data-page="${p + 1}" aria-label="다음 쪽" ${p === totalPages ? 'disabled' : ''}>${icon.chevronRight()}</button>`;
  el.innerHTML = html;
}

function renderFooter() {
  const n = checked.size;
  const subjectsPicked = new Set([...checked].map(i => ALL[i]._subject)).size;
  document.getElementById('meFooter').innerHTML = `
    <div class="me-footer-left">
      <span class="me-select-count">${n === 0
        ? '문항을 고르면 PDF를 만들 수 있어요'
        : `<strong class="num">${n}</strong>문항을 골랐어요${subjectsPicked > 1 ? ` (${subjectsPicked}과목)` : ''}`}</span>
      <div class="me-source">
        <span class="me-source-label" id="meSourceLabel">출처</span>
        <div class="dt-seg" role="radiogroup" aria-labelledby="meSourceLabel">
          <label><input type="radio" name="meSource" value="end" ${sourceMode === 'end' ? 'checked' : ''}><span>끝에 표로</span></label>
          <label><input type="radio" name="meSource" value="each" ${sourceMode === 'each' ? 'checked' : ''}><span>문항마다</span></label>
        </div>
      </div>
    </div>
    <div class="me-footer-right">
      ${n > 0 ? `<button class="btn btn-ghost" id="meClearAll">다 빼기</button>` : ''}
      <button class="btn btn-primary" id="meGenPDF" ${n === 0 ? 'disabled' : ''}>${icon.download()}${n === 0 ? 'PDF 만들기' : `${n}문항 PDF 만들기`}</button>
    </div>
  `;
}

function getQuestionImageUrl(q) {
  const fileName = imageFileNameOf(q);
  const dir = SUBJECT_DIR[q._subject] || q._subject;
  return `${import.meta.env.BASE_URL}images/${encodeURIComponent(dir)}/${fileName}.webp`;
}

/** 고른 문항을 PDF에 들어갈 순서대로 */
function pickedInOrder() {
  return [...checked].map(i => ALL[i]);
}

/** 고른 문항 순서를 통째로 바꾼다 */
function setOrder(idxs) {
  checked.clear();
  idxs.forEach(i => checked.add(i));
}

/** 자료 순서(과목, 학년도, 분류, 번호를 불러온 순서)와 같은지 */
function isNaturalOrder() {
  const list = [...checked];
  return list.every((v, i) => i === 0 || list[i - 1] < v);
}

/** 고른 문항 하나를 앞(-1)이나 뒤(+1)로 한 칸 옮긴다 */
function moveBy(idx, dir) {
  const list = [...checked];
  const i = list.indexOf(idx);
  const j = i + dir;
  if (i < 0 || j < 0 || j >= list.length) return;
  [list[i], list[j]] = [list[j], list[i]];
  setOrder(list);
}

/** 끌어 놓기: from 문항을 to 문항 자리로 (to 앞이나 뒤) */
function moveTo(from, to, after) {
  if (from === to) return;
  const list = [...checked].filter(i => i !== from);
  const k = list.indexOf(to);
  if (k < 0) return;
  list.splice(after ? k + 1 : k, 0, from);
  setOrder(list);
}

/** 순서만 바뀌었을 때: 미리보기만 다시 그리고 가로 스크롤은 그대로 */
function rerenderPreview() {
  const list = document.querySelector('#mePreview .me-preview-list');
  const x = list ? list.scrollLeft : 0;
  renderPreview();
  const next = document.querySelector('#mePreview .me-preview-list');
  if (next) next.scrollLeft = x;
}

function renderPreview() {
  const container = document.getElementById('mePreview');
  if (checked.size === 0) { container.innerHTML = ''; return; }
  const items = pickedInOrder();
  const multi = new Set(items.map(q => q._subject)).size > 1;
  const recentPicked = items.filter(q => { const rc = recencyOf(q); return rc && rc.state !== 'none'; }).length;
  container.innerHTML = `
    <div class="me-preview-header">
      <div>고른 문항 ${items.length}개 <span>PDF에 이 순서로 들어가요. 끌거나 화살표로 순서를 바꿀 수 있어요.</span></div>
      ${items.length > 1 && !isNaturalOrder() ? `<button type="button" class="me-preview-sort" id="meSortNatural">자료 순서로 정렬</button>` : ''}
    </div>
    ${recentPicked ? `<p class="me-recency-note">고른 문항 가운데 <strong class="num">${recentPicked}</strong>문항은 답 개념이 최근 3개년에 나왔어요.</p>` : ''}
    <div class="me-preview-list">
      ${items.map((q, pos) => {
        const label = `${multi ? subjectLabel(q._subject) + ' ' : ''}${q.학년도} ${q.분류} ${q.번호}번`;
        return `<div class="me-preview-item" draggable="true" data-idx="${q._idx}">
          <div class="me-preview-item-header">
            <span class="me-preview-label" title="${escHtml(label)}">${escHtml(label)}</span>
            <button class="me-preview-remove" data-idx="${q._idx}" aria-label="${escHtml(label)} 빼기">${icon.close(14)}</button>
          </div>
          <img src="${getQuestionImageUrl(q)}" alt="${escHtml(label)}" loading="lazy" draggable="false">
          <div class="me-preview-order">
            <button type="button" class="me-preview-move" data-idx="${q._idx}" data-dir="-1" aria-label="${escHtml(label)} 앞으로" ${pos === 0 ? 'disabled' : ''}>${icon.chevronLeft(14)}</button>
            <span class="num">${pos + 1}</span>
            <button type="button" class="me-preview-move" data-idx="${q._idx}" data-dir="1" aria-label="${escHtml(label)} 뒤로" ${pos === items.length - 1 ? 'disabled' : ''}>${icon.chevronRight(14)}</button>
          </div>
        </div>`;
      }).join('')}
    </div>
  `;
}

// ── 이벤트 (한 번만 걸고, 안쪽 내용은 다시 그려도 그대로 동작) ──

function toggle(idx, on) {
  if (on) checked.add(idx); else checked.delete(idx);
}

/** 고르기만 바뀌었을 때: 표는 그 줄만, 머리, 바닥, 미리보기만 다시 */
function refreshSelection() {
  const body = document.getElementById('meBody');
  const keepScroll = body.scrollTop;
  renderTable();
  renderFooter();
  renderPreview();
  body.scrollTop = keepScroll;
}

function bindPickerEvents() {
  const body = document.getElementById('meBody');

  const bar = body.querySelector('#meFilterBar');
  bar.addEventListener('change', e => {
    if (e.target.id === 'meExcludeRecent') {
      excludeRecent = e.target.checked;
      applyFilters();
      refresh();
      return;
    }
    const sel = e.target.closest('select[data-key]');
    if (!sel) return;
    if (sel.value) state.filters[sel.dataset.key] = sel.value;
    else delete state.filters[sel.dataset.key];
    applyFilters();
    refresh();
  });

  let timer = null;
  bar.addEventListener('input', e => {
    if (e.target.id !== 'meFilterKeyword') return;
    clearTimeout(timer);
    timer = setTimeout(() => {
      const v = e.target.value.trim();
      if (v) state.filters.keyword = v; else delete state.filters.keyword;
      applyFilters();
      refresh();
    }, 250);
  });

  bar.addEventListener('click', e => {
    if (!e.target.closest('#meFilterReset')) return;
    state.filters = {};
    applyFilters();
    refresh();
  });

  // 줄 아무 곳이나 누르면 고르기/빼기
  body.querySelector('#meTable').addEventListener('click', e => {
    if (e.target.id === 'meSelectAll') {
      const on = e.target.checked;
      for (const q of state.view) toggle(q._idx, on);
      refreshSelection();
      return;
    }
    const row = e.target.closest('tr.me-row');
    if (!row) return;
    const idx = Number(row.dataset.idx);
    const cb = row.querySelector('.me-q-check');
    const on = e.target === cb ? cb.checked : !checked.has(idx);
    toggle(idx, on);
    refreshSelection();
  });

  body.querySelector('#mePagination').addEventListener('click', e => {
    const btn = e.target.closest('.me-page-btn');
    if (!btn || btn.disabled) return;
    state.page = Number(btn.dataset.page);
    renderTable();
    document.getElementById('meListHead')?.scrollIntoView({ block: 'nearest' });
  });

  // 바닥과 미리보기는 renderPicker 바깥에 있어서 한 번만 건다
  const footer = document.getElementById('meFooter');
  if (!footer.dataset.bound) {
    footer.dataset.bound = '1';
    footer.addEventListener('change', e => {
      if (e.target.name === 'meSource') sourceMode = e.target.value;
    });
    footer.addEventListener('click', e => {
      if (e.target.closest('#meClearAll')) {
        checked.clear();
        refreshSelection();
      } else if (e.target.closest('#meGenPDF')) {
        if (checked.size > 0) startPDFGeneration(pickedInOrder());
      }
    });
    const preview = document.getElementById('mePreview');
    preview.addEventListener('click', e => {
      const move = e.target.closest('.me-preview-move');
      if (move) {
        moveBy(Number(move.dataset.idx), Number(move.dataset.dir));
        rerenderPreview();
        return;
      }
      if (e.target.closest('#meSortNatural')) {
        setOrder([...checked].sort((a, b) => a - b));
        rerenderPreview();
        return;
      }
      const btn = e.target.closest('.me-preview-remove');
      if (!btn) return;
      checked.delete(Number(btn.dataset.idx));
      refreshSelection();
    });

    // 끌어서 순서 바꾸기: 놓을 카드의 왼쪽 반이면 그 앞, 오른쪽 반이면 그 뒤
    let dragIdx = null;
    const clearMarks = () => preview.querySelectorAll('.drop-before, .drop-after').forEach(el => el.classList.remove('drop-before', 'drop-after'));
    preview.addEventListener('dragstart', e => {
      const item = e.target.closest('.me-preview-item');
      if (!item) return;
      dragIdx = Number(item.dataset.idx);
      item.classList.add('dragging');
      e.dataTransfer.effectAllowed = 'move';
      e.dataTransfer.setData('text/plain', item.dataset.idx);
    });
    preview.addEventListener('dragover', e => {
      const item = e.target.closest('.me-preview-item');
      if (dragIdx === null || !item) return;
      e.preventDefault();
      const rect = item.getBoundingClientRect();
      const after = e.clientX > rect.left + rect.width / 2;
      clearMarks();
      if (Number(item.dataset.idx) !== dragIdx) item.classList.add(after ? 'drop-after' : 'drop-before');
    });
    preview.addEventListener('drop', e => {
      const item = e.target.closest('.me-preview-item');
      if (dragIdx === null || !item) return;
      e.preventDefault();
      const rect = item.getBoundingClientRect();
      moveTo(dragIdx, Number(item.dataset.idx), e.clientX > rect.left + rect.width / 2);
      dragIdx = null;
      rerenderPreview();
    });
    preview.addEventListener('dragend', () => {
      dragIdx = null;
      clearMarks();
      preview.querySelector('.dragging')?.classList.remove('dragging');
    });
  }
}

async function startPDFGeneration(questions) {
  const body = document.getElementById('meBody');
  body.innerHTML = `<div class="me-progress-overlay">
    <div class="me-progress-text">PDF를 만들고 있어요</div>
    <div class="me-progress-bar"><div class="me-progress-fill" id="mePdfBar"></div></div>
    <div class="me-progress-count num" id="mePdfProgress">0 / ${questions.length}</div>
  </div>`;
  document.getElementById('meFooter').innerHTML = '';
  document.getElementById('mePreview').innerHTML = '';

  try {
    await generateMockExamPDF(questions, (done, total) => {
      const el = document.getElementById('mePdfProgress');
      if (el) el.textContent = `${done} / ${total}`;
      const bar = document.getElementById('mePdfBar');
      if (bar) bar.style.width = `${Math.round((done / total) * 100)}%`;
    }, { sourceMode });
    // 다 만들었으면 고른 문항을 비우고 닫는다
    checked.clear();
    closeMockExam();
  } catch (err) {
    body.innerHTML = `<div class="me-no-data"><strong>PDF를 만들지 못했어요</strong><span>고른 문항은 그대로 있어요. 문항 고르기로 돌아가 다시 만들어 주세요.</span><small>${escHtml(err.message)}</small><button type="button" class="btn btn-secondary" id="meBackToPicker">문항 고르기로 돌아가기</button></div>`;
    document.getElementById('meBackToPicker').addEventListener('click', renderPicker);
  }
}

function escHtml(str) {
  if (str === null || str === undefined || str === '') return '';
  return String(str).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;').replace(/'/g, '&#039;');
}
