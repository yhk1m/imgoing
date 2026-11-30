// © 2026 김용현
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
      <div class="header-meta">
        <span class="visitor-counter" id="visitorCounter">오늘 <strong id="vcToday" class="num">-</strong>명, 전체 <strong id="vcTotal" class="num">-</strong>명</span>
        <div data-bgnl-family></div>
      </div>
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
      <a href="https://www.kice.re.kr/boardCnts/list.do?boardID=1500212&amp;searchStr=&amp;m=030306&amp;s=kice" target="_blank" rel="noopener">출처 : 한국교육과정평가원</a>
      <span>ⓒ 2026. ${SITE.maker}</span>
      <a href="mailto:${SITE.email}">${SITE.email}</a>
      <a href="${REPORT_URL}" target="_blank" rel="noopener">오류 제보</a>
    </footer>
  `;
}
