import { icon } from './icons.js';
import { pageWindow, PAGE_SLOTS } from '../core/pageWindow.js';

export class Pagination {
  constructor(defaultSize = 20) {
    this.currentPage = 1;
    this.totalItems = 0;
    this.pageSize = defaultSize;
  }

  get totalPages() {
    return Math.max(1, Math.ceil(this.totalItems / this.pageSize));
  }

  setPageSize(size) {
    this.pageSize = size;
    this.currentPage = 1;
  }

  reset(totalItems) {
    this.totalItems = totalItems;
    this.currentPage = 1;
  }

  getPageData(data) {
    this.totalItems = data.length;
    if (data.length <= this.pageSize) return data;
    const start = (this.currentPage - 1) * this.pageSize;
    return data.slice(start, start + this.pageSize);
  }

  /** 한 쪽에 보일 문항 수 고르기. 표 위(문항 수 옆)에 둔다 (2026-11-30, 아래보다 고르기 편하게) */
  renderSizeSelect() {
    const sizes = [10, 20, 50, 100];
    return `<select class="page-size-select" aria-label="한 쪽에 보일 문항 수">${
      sizes.map(s => `<option value="${s}" ${s === this.pageSize ? 'selected' : ''}>${s}개씩</option>`).join('')
    }</select>`;
  }

  bindSizeSelect(container, onChange) {
    const sel = container.querySelector('.page-size-select');
    if (!sel) return;
    sel.addEventListener('change', () => {
      this.setPageSize(parseInt(sel.value));
      onChange();
    });
  }

  /** 쪽 번호 단추 (한 쪽에 다 들어가면 아무것도 그리지 않는다) */
  render() {
    if (this.totalItems <= this.pageSize) return '';

    const pages = this.totalPages;
    let buttons = '';

    // 첫 쪽, 마지막 쪽: 화살표 대신 쪽 번호를 적은 단추. 쪽 창보다 쪽이 많을 때만, 늘 같은 자리에 (2026-12-03 사용자 요청)
    const ends = pages > PAGE_SLOTS;
    const endBtn = (n, label) => `<button class="page-btn page-end num" data-page="${n}" aria-label="${label} (${n}쪽)" ${this.currentPage === n ? 'disabled' : ''}>${n}</button>`;
    if (ends) buttons += endBtn(1, '첫 쪽');

    // Previous
    buttons += `<button class="page-btn" data-page="prev" aria-label="이전 쪽" ${this.currentPage === 1 ? 'disabled' : ''}>${icon.chevronLeft()}</button>`;

    for (const i of pageWindow(this.currentPage, pages)) {
      const on = i === this.currentPage;
      buttons += `<button class="page-btn${on ? ' active' : ''}" data-page="${i}"${on ? ' aria-current="page"' : ''}>${i}</button>`;
    }

    // Next
    buttons += `<button class="page-btn" data-page="next" aria-label="다음 쪽" ${this.currentPage === pages ? 'disabled' : ''}>${icon.chevronRight()}</button>`;
    if (ends) buttons += endBtn(pages, '마지막 쪽');

    return `<div class="pagination">${buttons}</div>`;
  }

  bind(container, onPageChange) {
    const pag = container.querySelector('.pagination');
    if (!pag) return;

    pag.addEventListener('click', e => {
      const btn = e.target.closest('.page-btn');
      if (!btn || btn.disabled) return;

      const page = btn.dataset.page;
      if (page === 'prev') {
        this.currentPage = Math.max(1, this.currentPage - 1);
      } else if (page === 'next') {
        this.currentPage = Math.min(this.totalPages, this.currentPage + 1);
      } else {
        this.currentPage = parseInt(page);
      }
      onPageChange();
    });
  }
}
