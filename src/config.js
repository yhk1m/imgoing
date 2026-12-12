// © 2026 김용현
// 이름, 주소처럼 나중에 바뀔 수 있는 값을 한곳에 모은다.
// 프로그램 이름을 바꿀 때는 이 파일, index.html 의 <title>, public/CNAME, public/favicon.svg 만 고친다.
// 2026-11-30 복도로드에서 IMGOing (임고잉)으로 바꿈.

export const SITE = {
  name: 'IMGOing (임고잉)',
  short: 'IMGOing',        // 파일 이름처럼 괄호를 피해야 하는 곳
  sub: '임용시험 기출문제',
  maker: '양정고등학교 지리교사 김용현',
  email: 'bgnlkim@gmail.com'
};

// 3개년 표시 기준: 다음에 볼 임용시험 학년도. 해마다 시험이 끝나면 1 올린다.
// 2028 이면 2025~2027학년도 답 개념이 「최근 3개년」이다.
export const EXAM_YEAR = 2028;

/** 오류 제보 단추가 여는 주소: 임고잉 네이버 카페. */
export const REPORT_URL = 'https://cafe.naver.com/imgoingbgnlkr';

/** 예시답안, 방문자 수, 관리자 확인을 맡는 Apps Script 주소. 계획 3에서 채운다. 비어 있으면 그 기능은 조용히 꺼진다. */
export const API_URL = 'https://script.google.com/macros/s/AKfycbzWWtSoxj4GDc0-CJxiQTx3q43ztYT9EB0q7Dk3XQ22jCExeZr3l-vkNKTcH_ST9pRC/exec';

/** 관리자 모드 위 막대의 「스프레드시트」 단추가 여는 주소(예시답안 시트). 비어 있으면 단추를 숨긴다.
 *  시트는 공유를 끈 채(소유자만) 둔다. 주소가 사이트 코드에 보여도 남은 열 수 없다. */
export const SHEET_URL = 'https://docs.google.com/spreadsheets/d/1d320Ek3j_OkwFnnbYsFNMHfU_UcEGelQEYyeIkFxzi8/edit';

/** 과목 → 그림 폴더 이름 (public/images/{폴더}) */
export const SUBJECT_DIR = { '지리': '지리', '역사': '역사', '일반사회': '일반사회', '도덕윤리': '도덕윤리', '영어': '영어', '수학': '수학', '국어': '국어', '물리': '물리', '화학': '화학', '생물': '생물', '지구과학': '지구과학', '정보컴퓨터': '정보컴퓨터', '체육': '체육', '가정': '가정', '기술': '기술', '미술': '미술', '전문상담': '전문상담', '사서': '사서', '음악': '음악', '유치원': '유치원', '초등': '초등', '특수(유치원)': '특수(유치원)', '특수(초등)': '특수(초등)' };

/** 과목 → 화면에 보이는 이름. id(파일, 폴더, 예시답안 키)와 다를 때만 적는다. 정식 과목명은 「도덕·윤리」(2026-12-02 사용자 요청) */
export const SUBJECT_LABEL = { '도덕윤리': '도덕·윤리' };
export const subjectLabel = id => SUBJECT_LABEL[id] || id;

/** 분류 → 그림 파일 이름에 쓰는 시험 코드 */
// 따로 치른 시험(2015 전문상담 상반기, 2012 전문상담교사 2차)은 분류를 따로 둔다 (2026-12-12)
export const EXAM_CODE = { '1차': 'p1', '2차': 'p2', '전공A': 'a', '전공B': 'b', '전공A 상반기': 'sa', '전공B 상반기': 'sb', '2차 추가': 'p2x',
  // 유치원, 초등 (2026-12-12)
  '교직논술': 'k', '교육과정A': 'ca', '교육과정B': 'cb', '교직논술 추가': 'kx', '교육과정A 추가': 'cax', '교육과정B 추가': 'cbx', '2차 교직논술': 'p2k', '2차 교육과정A': 'p2a', '2차 교육과정B': 'p2b' };

/** 분류를 늘어놓는 순서 */
export const CATEGORY_ORDER = ['전공A', '전공B', '전공A 상반기', '전공B 상반기', '1차', '2차', '2차 추가',
  '교직논술', '교육과정A', '교육과정B', '교직논술 추가', '교육과정A 추가', '교육과정B 추가', '2차 교직논술', '2차 교육과정A', '2차 교육과정B'];

/** 유형을 늘어놓는 순서 */
export const TYPE_ORDER = ['기입형', '서술형', '논술형', '객관식'];
