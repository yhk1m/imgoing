// © 2026 김용현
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
