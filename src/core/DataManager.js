// © 2026 김용현
// DataManager: JSON 데이터 받기와 조건 선택지
import { CATEGORY_ORDER, TYPE_ORDER, subjectLabel } from '../config.js';
import { SUBJECT_NAMES, subAreasOf } from '../data/categories.js';

const SUBJECTS = [
  { id: '지리', label: '지리', group: '사회과' },
  { id: '역사', label: '역사', group: '사회과' },
  { id: '일반사회', label: '일반사회', group: '사회과' },
  { id: '도덕윤리', label: subjectLabel('도덕윤리'), group: '사회과' },
  { id: '국어', label: '국어', group: '국어' },
  { id: '한문', label: '한문', group: '한문' },
  { id: '영어', label: '영어', group: '외국어' },
  { id: '중국어', label: '중국어', group: '외국어' },
  { id: '일본어', label: '일본어', group: '외국어' },
  { id: '프랑스어', label: '프랑스어', group: '외국어' },
  { id: '독일어', label: '독일어', group: '외국어' },
  { id: '스페인어', label: '스페인어', group: '외국어' },
  { id: '러시아어', label: '러시아어', group: '외국어' },
  { id: '아랍어', label: '아랍어', group: '외국어' },
  { id: '수학', label: '수학', group: '수학' },
  { id: '물리', label: '물리', group: '과학과' },
  { id: '화학', label: '화학', group: '과학과' },
  { id: '생물', label: '생물', group: '과학과' },
  { id: '지구과학', label: '지구과학', group: '과학과' },
  { id: '정보컴퓨터', label: '정보컴퓨터', group: '정보' },
  { id: '체육', label: '체육', group: '예체능' },
  { id: '미술', label: '미술', group: '예체능' },
  { id: '음악', label: '음악', group: '예체능' },
  { id: '기술', label: '기술', group: '기술가정' },
  { id: '가정', label: '가정', group: '기술가정' },
  { id: '전문상담', label: '전문상담', group: '비교과' },
  { id: '사서', label: '사서', group: '비교과' },
  { id: '보건', label: '보건', group: '비교과' },
  { id: '영양', label: '영양', group: '비교과' },
  // 특수는 중등, 유치원, 초등을 한 묶음으로 (2026-12-14 사용자 요청)
  { id: '특수', label: subjectLabel('특수'), group: '특수' },
  { id: '특수(유치원)', label: '특수(유치원)', group: '특수' },
  { id: '특수(초등)', label: '특수(초등)', group: '특수' },
  { id: '교육학', label: '교육학', group: '교육학' },
  { id: '유치원', label: '유치원', group: '유치원' },
  { id: '초등', label: '초등', group: '초등' }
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

  /** 문항이 1개 이상 있는 과목 목록 (모의고사 만들기에서 쓴다) */
  async getSubjectsWithData() {
    const result = [];
    for (const subj of SUBJECTS) {
      try {
        const data = await this.loadSubject(subj.id);
        if (data && data.length > 0) result.push(subj.id);
      } catch {
        // 데이터 없는 과목은 무시
      }
    }
    return result;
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
