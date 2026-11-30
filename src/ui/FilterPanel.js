// © 2026 김용현
import { icon } from './icons.js';
import { FAVORITE_NOTE } from './favoriteButton.js';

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
        <div class="filter-group">
          <label for="recencyBaseYear">준비하는 시험</label>
          <select id="recencyBaseYear"></select>
        </div>
        <div class="filter-group filter-group-wide filter-group-check">
          <div class="filter-check-row">
            <label class="filter-check" for="recencyExclude">
              <input type="checkbox" id="recencyExclude">
              <span>최근 3개년 답 개념 빼기</span>
            </label>
            ${infoButton('recencyHelp', '3개년 답 개념 안내')}
          </div>
          <span class="filter-help filter-pop" id="recencyHelp" role="note" hidden></span>
        </div>
        <div class="filter-group filter-group-wide filter-group-check">
          <div class="filter-check-row">
            <label class="filter-check" for="favoriteOnly">
              <input type="checkbox" id="favoriteOnly">
              <span>즐겨찾기만 보기 (<span class="num" id="favoriteCount">0</span>문항)</span>
            </label>
            ${infoButton('favoriteHelp', '즐겨찾기 저장 안내')}
          </div>
          <span class="filter-help filter-pop" id="favoriteHelp" role="note" hidden>${FAVORITE_NOTE}</span>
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

/** 준비하는 시험(기준 학년도) 선택지를 채운다. 데이터의 학년도 범위에서 고를 수 있다. */
export function populateBaseYear(defaultYear, minYear) {
  const sel = document.getElementById('recencyBaseYear');
  sel.textContent = '';
  if (!defaultYear) return;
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
  help.textContent = y ? `${y - 3}~${y - 1}학년도에 답으로 나온 개념은 다음 시험의 답으로 나오지 않을 가능성이 높아요.` : '';
}

export function getFilterValues() {
  return {
    학년도: document.getElementById('filterYear').value,
    분류: document.getElementById('filterCategory').value,
    유형: document.getElementById('filterType').value,
    과목: document.getElementById('filterSubject').value,
    세부과목: document.getElementById('filterSubArea').value,
    키워드: document.getElementById('searchKeyword').value,
    최근제외: document.getElementById('recencyExclude').checked,
    즐겨찾기만: document.getElementById('favoriteOnly').checked
  };
}

export function resetFilterValues() {
  SELECT_IDS.forEach(id => { document.getElementById(id).value = ''; });
  document.getElementById('searchKeyword').value = '';
  document.getElementById('recencyExclude').checked = false;
  document.getElementById('favoriteOnly').checked = false;
  updateFilterCount();
}

/** 안내 글을 여닫는 ⓘ 단추 */
function infoButton(target, label) {
  return `<button type="button" class="filter-info" aria-label="${label}" aria-expanded="false" aria-controls="${target}">${icon.info(18)}</button>`;
}

/** ⓘ 단추: 누르면 안내 말풍선을 열고, 바깥을 누르거나 Esc 를 누르면 닫는다 */
function bindInfoButtons() {
  const buttons = [...document.querySelectorAll('.filter-info')];
  const setOpen = (btn, open) => {
    btn.setAttribute('aria-expanded', String(open));
    document.getElementById(btn.getAttribute('aria-controls')).hidden = !open;
  };
  buttons.forEach(btn => btn.addEventListener('click', () => {
    const open = btn.getAttribute('aria-expanded') !== 'true';
    buttons.forEach(b => setOpen(b, false));
    setOpen(btn, open);
  }));
  document.addEventListener('click', e => {
    if (!e.target.closest('.filter-info, .filter-pop')) buttons.forEach(b => setOpen(b, false));
  });
  document.addEventListener('keydown', e => {
    if (e.key !== 'Escape') return;
    const opened = buttons.find(b => b.getAttribute('aria-expanded') === 'true');
    if (opened) { setOpen(opened, false); opened.focus(); }
  });
}

export function bindFilterEvents({ onApply: apply, onReset: reset, onSubjectChange, onBaseYearChange }) {
  const onApply = () => { apply(); updateFilterCount(); };
  const onReset = () => { reset(); updateFilterCount(); };
  bindInfoButtons();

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

  document.getElementById('recencyExclude').addEventListener('change', onApply);
  document.getElementById('favoriteOnly').addEventListener('change', onApply);
  document.getElementById('recencyBaseYear').addEventListener('change', () => {
    updateRecencyHelp();
    if (onBaseYearChange) onBaseYearChange();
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
  const n = SELECT_IDS.filter(id => document.getElementById(id)?.value).length
    + (document.getElementById('recencyExclude')?.checked ? 1 : 0)
    + (document.getElementById('favoriteOnly')?.checked ? 1 : 0);
  const el = document.getElementById('filterCount');
  if (!el) return;
  el.hidden = n === 0;
  el.textContent = `${n}개`;
}

/** 「즐겨찾기만 보기」 옆 문항 수 */
export function updateFavoriteCount(n) {
  const el = document.getElementById('favoriteCount');
  if (el) el.textContent = String(n);
}
