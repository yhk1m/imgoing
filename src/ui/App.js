import { renderHeader, renderFooter } from './Header.js';
import { renderSubjectNav, renderSubjectMenuButton, renderSubjectSheet, bindSubjectNav, setActiveSubject } from './SubjectNav.js';
import { renderFilterPanel, populateFilterOptions, bindFilterEvents, getFilterValues, resetFilterValues, updateSubAreaOptions, populateBaseYear, getBaseYear, updateFavoriteCount } from './FilterPanel.js';
import { FavoriteStore } from '../core/FavoriteStore.js';
import { syncFavoriteButtons } from './favoriteButton.js';
import { defaultBaseYear, computeRecency, keysToExclude } from '../core/RecencyManager.js';
import { CONCEPT_ALIASES } from '../data/conceptAliases.js';
import { renderStatsBar, updateStats, updateResultCount } from './StatsBar.js';
import { renderTableShell, renderTableRows, showLoading, bindTableEvents, updateSortIndicators, COLUMN_COUNT } from './DataTable.js';
import { renderModal, bindModalEvents, showImage, setNavList, setAnswerContext, setRecencyLookup, setFavoriteContext } from './ImageModal.js';
import { AnswerStore } from '../core/AnswerStore.js';
import { apiGet } from '../core/api.js';
import { renderMockExamModal, bindMockExamEvents, openMockExam } from './MockExamModal.js';
import { Pagination } from './Pagination.js';
import { DataManager } from '../core/DataManager.js';
import { FilterManager } from '../core/FilterManager.js';
import { findQuestion, keyOf, questionKey } from '../core/questionKey.js';
import { EditStore } from '../core/EditStore.js';
import { renderDevToolbar, bindDevToolbarEvents, updateDevEditCount } from './DevToolbar.js';
import { trackVisit } from '../core/VisitorCounter.js';
import { isAdminSession, verifyAdmin } from '../core/AdminAuth.js';

function escapeHtmlForTextarea(str) {
  if (!str) return '';
  return str.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
}

export class App {
  constructor(root) {
    this.root = root;
    this.dm = new DataManager();
    this.fm = new FilterManager();
    this.pagination = new Pagination();
    this.editStore = new EditStore();
    this.currentSubject = '지리';
    this.allData = [];
    this.filteredData = [];
    this.adminMode = false;
    this.answerStore = new AnswerStore(() => apiGet({ action: 'answers' }));
    this.recency = new Map();
    this.favoriteStore = new FavoriteStore('imgoing_favorites');
    // 즐겨찾기 키는 과목까지 붙여 다른 과목 문항과 섞이지 않게 한다
    this.favorites = {
      keyOf: item => `${this.currentSubject}|${questionKey(item)}`,
      has: item => this.favoriteStore.has(this.favorites.keyOf(item)),
      toggle: key => this.favoriteStore.toggle(key)
    };
  }

  /** 지금 과목의 즐겨찾기 문항 키(questionKey) */
  _favoriteQuestionKeys() {
    const prefix = `${this.currentSubject}|`;
    return new Set([...this.favoriteStore.keys].filter(k => k.startsWith(prefix)).map(k => k.slice(prefix.length)));
  }

  _onFavoriteChange(key, on) {
    syncFavoriteButtons(key, on);
    updateFavoriteCount(this._favoriteQuestionKeys().size);
    // 즐겨찾기만 보는 중에 표에서 별을 끄면 목록에서도 뺀다 (문제 창에서 끈 것은 창을 닫은 뒤 다음 조건 바꿀 때)
    if (!on && getFilterValues().즐겨찾기만 && document.getElementById('imageModal').style.display !== 'block') {
      const page = this.pagination.currentPage;
      this.applyFilters();
      this.pagination.currentPage = Math.min(page, this.pagination.totalPages);
      this.renderData();
    }
  }

  _updateRecency() {
    this.recency = computeRecency(this.allData, getBaseYear(), CONCEPT_ALIASES);
  }

  async init() {
    await this._checkAdminMode();
    this.render();
    this.bindEvents();
    setAnswerContext(this.answerStore, this.adminMode);
    setRecencyLookup(item => this.recency.get(questionKey(item)));
    setFavoriteContext(this.favorites);
    this.favoriteStore.onChange((key, on) => this._onFavoriteChange(key, on));
    this.answerStore.load().then(() => this.renderData());
    await this.loadSubject(this.currentSubject);
    trackVisit();
  }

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

  render() {
    const subjects = this.dm.getSubjects();

    this.root.innerHTML = `
      <div class="topbar">
        ${renderHeader(renderSubjectMenuButton(subjects, this.currentSubject))}
        ${renderSubjectNav(subjects, this.currentSubject)}
      </div>
      <main class="content">
        ${this.adminMode ? renderDevToolbar() : ''}
        ${renderFilterPanel()}
        <section class="table-container" aria-label="문항 목록">
          ${renderStatsBar()}
          <div id="tableShellContainer">${renderTableShell()}</div>
          <div id="paginationContainer"></div>
        </section>
      </main>
      ${renderFooter()}
      ${renderSubjectSheet(subjects, this.currentSubject)}
      ${renderModal()}
      ${renderMockExamModal()}
    `;
  }

  bindEvents() {
    bindSubjectNav(subject => this.switchSubject(subject));

    bindFilterEvents({
      onApply: () => this.applyFilters(),
      onReset: () => this.resetFilters(),
      onBaseYearChange: () => this._updateRecency(),
      onSubjectChange: () => {
        const subjectName = document.getElementById('filterSubject').value;
        updateSubAreaOptions(this.dm.getSubAreaOptions(this.allData, subjectName));
      }
    });

    this.bindTableDelegation();
    bindModalEvents();
    bindMockExamEvents();

    document.getElementById('btnMockExam').addEventListener('click', () => {
      openMockExam(this.currentSubject, this.dm, this.recency, getBaseYear(), this.favoriteStore);
    });

    if (this.adminMode) {
      bindDevToolbarEvents(this.editStore, () => {
        this.applyFilters();
        updateDevEditCount(this.editStore, this.currentSubject);
      }, () => this.currentSubject);
    }
  }

  bindTableDelegation() {
    bindTableEvents({
      onSort: col => this.handleSort(col),
      onViewQuestion: ref => {
        const sorted = this.fm.applySorting(this.filteredData);
        setNavList(this.currentSubject, sorted);
        showImage(this.currentSubject, ref.year, ref.cat, ref.seq);
      },
      onEditField: this.adminMode ? (ref, field) => this._handleEditField(ref, field) : null,
      onResetField: this.adminMode ? (ref, field) => this._handleResetField(ref, field) : null,
      onToggleFavorite: key => this.favoriteStore.toggle(key)
    });
  }

  _handleEditField(ref, field) {
    const item = findQuestion(this.allData, ref.year, ref.cat, ref.seq);
    if (!item) return;

    const key = keyOf(ref.year, ref.cat, ref.seq);
    const td = document.querySelector(`[data-edit-key="${key}_${field}"]`);
    if (!td || td.querySelector('.dev-edit-area')) return;

    const currentValue = this.editStore.getFieldValue(this.currentSubject, item, field);
    const shownValue = Array.isArray(currentValue) ? currentValue.join(', ') : currentValue;
    const isShortField = ['배점', '답', '과목', '세부과목', '유형', '정답개념'].includes(field);

    if (isShortField) {
      td.innerHTML = `
        <div class="dev-edit-area dev-edit-inline">
          <input type="text" class="dev-edit-input" value="${escapeHtmlForTextarea(String(shownValue ?? ''))}" />
          <div class="dev-edit-actions">
            <button class="dev-edit-save">저장</button>
            <button class="dev-edit-cancel">취소</button>
          </div>
        </div>
      `;

      const input = td.querySelector('.dev-edit-input');
      input.focus();
      input.select();

      input.addEventListener('keydown', (e) => {
        if (e.key === 'Enter') {
          e.preventDefault();
          td.querySelector('.dev-edit-save').click();
        } else if (e.key === 'Escape') {
          td.querySelector('.dev-edit-cancel').click();
        }
      });

      td.querySelector('.dev-edit-save').addEventListener('click', () => {
        const newValue = input.value.trim();
        this.editStore.setEdit(this.currentSubject, item, field, newValue);
        this.renderData();
        updateDevEditCount(this.editStore, this.currentSubject);
      });

      td.querySelector('.dev-edit-cancel').addEventListener('click', () => {
        this.renderData();
      });
    } else {
      td.innerHTML = `
        <div class="dev-edit-area">
          <textarea class="dev-edit-textarea">${escapeHtmlForTextarea(String(shownValue ?? ''))}</textarea>
          <div class="dev-edit-actions">
            <button class="dev-edit-save">저장</button>
            <button class="dev-edit-cancel">취소</button>
          </div>
        </div>
      `;

      const textarea = td.querySelector('.dev-edit-textarea');
      textarea.focus();

      td.querySelector('.dev-edit-save').addEventListener('click', () => {
        const newValue = textarea.value;
        this.editStore.setEdit(this.currentSubject, item, field, newValue);
        this.renderData();
        updateDevEditCount(this.editStore, this.currentSubject);
      });

      td.querySelector('.dev-edit-cancel').addEventListener('click', () => {
        this.renderData();
      });
    }
  }

  _handleResetField(ref, field) {
    const item = findQuestion(this.allData, ref.year, ref.cat, ref.seq);
    if (!item) return;
    this.editStore.removeEdit(this.currentSubject, item, field);
    this.renderData();
  }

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

  async loadSubject(subject) {
    showLoading();
    try {
      this.allData = await this.dm.loadSubject(subject);
      this.filteredData = this.allData;
      populateFilterOptions(this.dm.getFilterOptions(this.allData));
      const years = this.allData.map(d => Number(d.학년도));
      populateBaseYear(defaultBaseYear(this.allData), Math.min(...years));
      this._updateRecency();
      updateStats(this.dm.getStats(this.allData));
      this.pagination.reset(this.filteredData.length);
      this.renderData();
    } catch (err) {
      document.getElementById('tableBody').innerHTML =
        `<tr><td colspan="${COLUMN_COUNT}" class="no-data"><strong>문항을 불러오지 못했어요</strong><span>인터넷 연결을 확인하고 새로 고침해 주세요.</span></td></tr>`;
    }
  }

  applyFilters() {
    const filters = getFilterValues();
    if (filters.최근제외) filters.excludeKeys = keysToExclude(this.recency);
    if (filters.즐겨찾기만) filters.onlyKeys = this._favoriteQuestionKeys();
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

  handleSort(column) {
    this.fm.toggleSort(column);
    updateSortIndicators(this.fm.sortColumn, this.fm.sortOrder);
    this.renderData();
  }

  renderData() {
    const sorted = this.fm.applySorting(this.filteredData);
    const pageData = this.pagination.getPageData(sorted);

    renderTableRows(pageData, this.currentSubject, this.adminMode, this.editStore, this.answerStore, this.recency, this.favorites);
    updateFavoriteCount(this._favoriteQuestionKeys().size);
    updateResultCount(this.filteredData.length);

    if (this.adminMode) {
      updateDevEditCount(this.editStore, this.currentSubject);
    }

    // Pagination
    const pagContainer = document.getElementById('paginationContainer');
    pagContainer.innerHTML = this.pagination.render();
    this.pagination.bind(pagContainer, () => this.renderData());

    // 「100개씩」 고르기는 표 위에 둔다
    const sizeContainer = document.getElementById('pageSizeContainer');
    if (sizeContainer && !sizeContainer.firstChild) {
      sizeContainer.innerHTML = this.pagination.renderSizeSelect();
      this.pagination.bindSizeSelect(sizeContainer, () => this.renderData());
    }
  }
}
