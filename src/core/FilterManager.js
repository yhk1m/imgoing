// © 2026 김용현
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
   * onlyKeys 는 이 키만 남기는 Set (즐겨찾기만 보기. 없으면 무시)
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
      if (filters.onlyKeys && !filters.onlyKeys.has(questionKey(item))) return false;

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
