// © 2026 김용현
import { keyOf, questionKey, answerKey } from '../core/questionKey.js';
import { EXAM_CODE } from '../config.js';
import { conceptsOf } from '../core/concepts.js';
import { confirmedView } from '../core/confirmedAnswer.js';
import { icon } from './icons.js';
import { recencyBadgeHtml } from './recencyBadge.js';
import { favoriteButtonHtml } from './favoriteButton.js';

// 학년도, 분류, 번호, 유형, 배점, 과목, 세부과목, 발문, 문항 내용, 작성 방법, 정답 개념, 문제
export const COLUMN_COUNT = 13;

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
            <th>3개년</th>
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

export function renderTableRows(data, currentSubject, devMode, editStore, answerStore, recency, favorites) {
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
      `<td class="cell-expandable${editedClass(field)}" data-edit-key="${editKey}_${field}"><div class="cell-text">${keepBracket(escapeHtml(valueOf(item, field)))}</div>${editBtn(field)}${resetBtn(field)}<button class="btn-expand">더보기</button></td>`;

    const answers = answerStore && answerStore.status === 'ready' ? answerStore.answersFor(answerKey(currentSubject, item)) : [];
    const view = confirmedView(item, answers, conceptsOf(valueOf(item, '정답개념')));
    const rec = (recency && recency.get(questionKey(item))) || { state: 'none', overlaps: [], unverified: false };
    const overlapOf = new Map(view.by ? [] : rec.overlaps.map(o => [o.concept, o.years]));
    const conceptChips = view.concepts.map(c => {
      const years = overlapOf.get(c);
      return years
        ? `<span class="concept-chip concept-recent" title="${escapeHtml(years.join(', '))}학년도에 답으로 나왔어요">${escapeHtml(c)}</span>`
        : `<span class="concept-chip">${escapeHtml(c)}</span>`;
    }).join('');
    const recencyBadge = recencyBadgeHtml(rec);
    const unverified = view.verified ? '' : ' concept-unverified';
    const typeValue = String(valueOf(item, '유형') || '');
    const answerCount = answers.length;
    // 예시답안 수: 보기 단추 오른쪽 위의 작은 숫자 (기입형 답이 칩이 된 문항은 세지 않는다)
    const shownAnswers = view.showList ? answerCount : 0;
    const answerBadge = shownAnswers > 0
      ? `<span class="answer-count num" aria-hidden="true">${shownAnswers}</span>`
      : '';
    const viewLabel = `${safeYear} ${safeCat} ${safeNum}번 문제 보기${shownAnswers > 0 ? `, 예시답안 ${shownAnswers}개` : ''}`;

    return `
      <tr class="q-row" ${rowAttrs}>
        <td class="num">${safeYear}</td>
        <td><span class="badge badge-${EXAM_CODE[item.분류] || 'x'}">${safeCat}</span></td>
        <td class="num">${safeNum}</td>
        ${shortCell('유형', `<span class="badge badge-type-${escapeHtml(typeValue)}">${escapeHtml(typeValue)}</span>`)}
        ${shortCell('배점', `<strong class="num">${escapeHtml(String(valueOf(item, '배점') ?? ''))}</strong>`)}
        ${shortCell('과목', escapeHtml(valueOf(item, '과목')))}
        ${shortCell('세부과목', escapeHtml(valueOf(item, '세부과목')))}
        ${longCell('발문')}
        ${longCell('문항내용')}
        ${longCell('작성방법')}
        <td class="concept-cell${unverified}${editedClass('정답개념')}" data-edit-key="${editKey}_정답개념" ${view.verified ? '' : 'title="아직 검수하지 않은 정답 개념이에요"'}>${conceptChips}${editBtn('정답개념')}${resetBtn('정답개념')}</td>
        <td class="recency-cell">${recencyBadge}</td>
        <td class="view-cell">${favorites ? favoriteButtonHtml(favorites.keyOf(item), favorites.has(item)) : ''}<button class="btn-view" ${rowAttrs} aria-label="${viewLabel}"${shownAnswers > 0 ? ` title="예시답안 ${shownAnswers}개"` : ''}>${icon.image()}보기${answerBadge}</button></td>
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

export function bindTableEvents({ onSort, onViewQuestion, onEditField, onResetField, onToggleFavorite }) {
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

    const favBtn = e.target.closest('.btn-fav');
    if (favBtn) { if (onToggleFavorite) onToggleFavorite(favBtn.dataset.favKey); return; }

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

/** 「<작성 방법>」의 「<」가 줄 끝에 홀로 남지 않게, 「<」 뒤에 줄바꿈 막는 글자(U+2060)를 넣는다 */
function keepBracket(html) {
  return html.replace(/&lt;(?=\S)/g, '&lt;⁠');
}

function escapeHtml(str) {
  if (str === null || str === undefined) return '';
  return String(str).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;').replace(/'/g, '&#039;');
}
